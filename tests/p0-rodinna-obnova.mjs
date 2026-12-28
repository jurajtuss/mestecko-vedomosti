import assert from "node:assert/strict";
import { runtime, config, storage, read } from "./vlna1-runtime.mjs";

const { run, ctx } = runtime(2026);
run(read("hra/lang/profily.js"), "hra/lang/profily.js");
run(read("hra/js/profily.js"), "hra/js/profily.js");

const { MestoProfily, novyHernyStav, KLUC_ULOZENIA_HRY, valid } = run(
  "({MestoProfily, novyHernyStav, KLUC_ULOZENIA_HRY, valid: platnyHernyStav})"
);
const INDEX_KEY = "mestecko-vedomosti-profily";
const PREFIX = "mestecko-vedomosti-profil-";

function makeTown(lang, grade, coins, houses, name) {
  const s = novyHernyStav();
  Object.assign(s.nastavenia, config(lang, grade));
  s.priebeh = {
    mince: coins,
    hviezdy: coins,
    postaveneDomy: houses,
    mesto: { meno: name },
    vystavba: {
      steps: { domy: Math.max(0, houses.length - 1), auto: 0, tovarne: 0, draha: 0, stadion: 0 },
      partial: {},
      district: {},
      levels: {},
      land: [],
      carUp: 0,
      permitsUsed: 0,
      vouchersUsed: 0,
      grade: grade >= 5 ? "upper" : "lower",
      tasks: { math: 0, factory: 0, chemistry: 0, repeats: 0, fixes: 0, streak: 0, runs: 0, badges: [] },
      subjects: {},
    },
  };
  assert.ok(valid(s, 7), "Fixture must be valid v7");
  return s;
}

function dump(db) {
  const out = {};
  for (let i = 0; i < db.length; i++) {
    const k = db.key(i);
    out[k] = db.getItem(k);
  }
  return Object.fromEntries(Object.entries(out).sort());
}

function makeDb(initial = {}) {
  const mem = new Map(Object.entries(initial));
  let quotaBytes = Infinity;
  let failOnWrite = null; // 1-based setItem counter
  let writeCount = 0;
  let verifyMismatchOn = null;
  const totalBytes = () => [...mem.entries()].reduce((acc, [k, v]) => acc + k.length + v.length, 0);
  const api = {
    get length() { return mem.size; },
    key(i) { return [...mem.keys()][i] ?? null; },
    getItem(k) { return mem.has(k) ? mem.get(k) : null; },
    removeItem(k) { mem.delete(String(k)); },
    setItem(k, v) {
      k = String(k);
      v = String(v);
      writeCount++;
      if (failOnWrite !== null && writeCount === failOnWrite) {
        const err = new Error("QuotaExceededError (forced write #" + writeCount + ")");
        err.name = "QuotaExceededError";
        throw err;
      }
      const prev = mem.has(k) ? mem.get(k).length : 0;
      const nextTotal = totalBytes() - prev + (mem.has(k) ? 0 : k.length) + v.length;
      if (nextTotal > quotaBytes) {
        const err = new Error("QuotaExceededError (byte limit)");
        err.name = "QuotaExceededError";
        throw err;
      }
      mem.set(k, verifyMismatchOn === writeCount ? v + "X" : v);
    },
    _resetCounters() { writeCount = 0; failOnWrite = null; verifyMismatchOn = null; quotaBytes = Infinity; },
    _setQuota(bytes) { quotaBytes = bytes; },
    _failWrite(n) { writeCount = 0; failOnWrite = n; },
    _mismatchWrite(n) { writeCount = 0; verifyMismatchOn = n; },
    _writes() { return writeCount; },
    _bytes: totalBytes,
  };
  return api;
}

function seedTwoTowns(db) {
  const s1 = makeTown("sk", 3, 250, ["06", "01", "02"], "Slnečné");
  const s2 = makeTown("en", 5, 640, ["06", "01", "02", "03", "04"], "Harbor");
  const idx = {
    verzia: 1,
    aktivnyId: "mesto-1",
    profily: [
      { id: "mesto-1", meno: "Anna", avatar: "🦊", vytvoreny: 1, naposledy: 1, rocnik: 3, mince: 250, domy: 3, jazyk: "sk" },
      { id: "mesto-2", meno: "Lukas", avatar: "🦉", vytvoreny: 2, naposledy: 2, rocnik: 5, mince: 640, domy: 5, jazyk: "en" },
    ],
  };
  db.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s1));
  db.setItem(PREFIX + "mesto-1", JSON.stringify(s1));
  db.setItem(PREFIX + "mesto-1-ui", JSON.stringify({ [KLUC_ULOZENIA_HRY + "-vyber"]: "red" }));
  db.setItem(KLUC_ULOZENIA_HRY + "-vyber", "red");
  db.setItem(PREFIX + "mesto-2", JSON.stringify(s2));
  db.setItem(PREFIX + "mesto-2-ui", JSON.stringify({ [KLUC_ULOZENIA_HRY + "-garaz-vyber"]: "car2" }));
  db.setItem(INDEX_KEY, JSON.stringify(idx));
  return { s1, s2 };
}

function makeBundle(entries, activeId) {
  return {
    typ: "mestecko-rodinna-zaloha",
    verzia: 1,
    exportovane: "2026-12-28T10:00:00.000Z",
    aktivnyId: activeId || entries[0].meta.id,
    profily: entries,
  };
}

const plain = (x) => JSON.parse(JSON.stringify(x));
{
  const db = makeDb();
  ctx.window.localStorage = db;
  seedTwoTowns(db);
  const beforeDump = dump(db);
  const beforeExport = MestoProfily.exportFamily();
  db._setQuota(db._bytes() + 50); // No room for a 3rd profile
  const s3 = makeTown("de", 4, 999, ["06", "01"], "Bergstadt");
  const bundle = makeBundle([{ meta: { id: "mesto-3", meno: "Maja", avatar: "🐼", naposledy: 3 }, stav: s3 }]);
  const res = await MestoProfily.importFamily(bundle);
  assert.deepEqual(plain(res), { ok: false, reason: "storage" });
  assert.deepEqual(dump(db), beforeDump, "Quota failure must leave localStorage untouched");
  db._resetCounters();
  assert.equal((await MestoProfily.selectProfile("mesto-2")).ok, true);
  assert.equal(JSON.parse(db.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince, 640);
  assert.equal((await MestoProfily.selectProfile("mesto-1")).ok, true);
  const afterExport = MestoProfily.exportFamily();
  assert.deepEqual(
    afterExport.profily.map((x) => [x.meta.id, x.stav.priebeh.mince, x.stav.priebeh.postaveneDomy]),
    beforeExport.profily.map((x) => [x.meta.id, x.stav.priebeh.mince, x.stav.priebeh.postaveneDomy])
  );
}

// Scenario B: Force failure of EVERY individual setItem call (non-colliding & colliding backups)
for (const mode of ["non-colliding", "colliding"]) {
  const probeDb = makeDb();
  ctx.window.localStorage = probeDb;
  seedTwoTowns(probeDb);
  const s3 = makeTown("de", 4, 999, ["06", "01"], "Bergstadt");
  const s1New = makeTown("sk", 4, 777, ["06", "01", "02", "03"], "NoveSlnecne");
  const bundle = mode === "non-colliding"
    ? makeBundle([{ meta: { id: "mesto-3", meno: "Maja", avatar: "🐼", naposledy: 3 }, stav: s3, ui: { [KLUC_ULOZENIA_HRY + "-vyber"]: "blue" } }])
    : makeBundle([
        { meta: { id: "mesto-1", meno: "AnnaNew", avatar: "🦁", naposledy: 4 }, stav: s1New, ui: { [KLUC_ULOZENIA_HRY + "-vyber"]: "green" } },
      ], "mesto-1");
  probeDb._resetCounters();
  const okProbe = await MestoProfily.importFamily(bundle);
  assert.equal(okProbe.ok, true, mode + " successful probe");
  const totalWrites = probeDb._writes();
  assert.ok(totalWrites >= 3, mode + " expected >=3 writes, got " + totalWrites);

  for (let failAt = 1; failAt <= totalWrites; failAt++) {
    const db = makeDb();
    ctx.window.localStorage = db;
    seedTwoTowns(db);
    const beforeDump = dump(db);
    const beforeExport = MestoProfily.exportFamily();
    db._failWrite(failAt);
    const res = await MestoProfily.importFamily(bundle);
    assert.deepEqual(plain(res), { ok: false, reason: "storage" }, `${mode} failAt=${failAt}`);
    db._resetCounters();
    assert.deepEqual(dump(db), beforeDump, `${mode} failAt=${failAt} must roll back byte-for-byte`);
    assert.equal((await MestoProfily.selectProfile("mesto-2")).ok, true, `${mode} failAt=${failAt} select mesto-2`);
    assert.equal(JSON.parse(db.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince, 640);
    assert.equal((await MestoProfily.selectProfile("mesto-1")).ok, true, `${mode} failAt=${failAt} select mesto-1`);
    assert.equal(JSON.parse(db.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince, 250);
    const afterExport = MestoProfily.exportFamily();
    assert.deepEqual(
      afterExport.profily.map((x) => [x.meta.id, x.meta.meno, x.stav.priebeh.mince, x.stav.priebeh.postaveneDomy]),
      beforeExport.profily.map((x) => [x.meta.id, x.meta.meno, x.stav.priebeh.mince, x.stav.priebeh.postaveneDomy]),
      `${mode} failAt=${failAt} exportFamily must match`
    );
  }
  console.log(`PASS p0-rodinna-obnova (${mode}): ${totalWrites}/${totalWrites} single-write failures rolled back cleanly`);
}

// Scenario C: Verification mismatch (silent partial write) also rolls back
{
  const db = makeDb();
  ctx.window.localStorage = db;
  seedTwoTowns(db);
  const beforeDump = dump(db);
  const s3 = makeTown("de", 4, 999, ["06", "01"], "Bergstadt");
  const bundle = makeBundle([{ meta: { id: "mesto-3", meno: "Maja", avatar: "🐼", naposledy: 3 }, stav: s3 }]);
  db._mismatchWrite(2);
  const res = await MestoProfily.importFamily(bundle);
  assert.deepEqual(plain(res), { ok: false, reason: "storage" });
  db._resetCounters();
  assert.deepEqual(dump(db), beforeDump);
}

// Scenario D: Successful full multi-town family import cleans up obsolete old profiles and temp keys
{
  const db = makeDb();
  ctx.window.localStorage = db;
  seedTwoTowns(db);
  const sA = makeTown("sk", 2, 111, ["06"], "A");
  const sB = makeTown("ja", 6, 888, ["06", "01", "02", "03"], "B");
  const res = await MestoProfily.importFamily(makeBundle([
    { meta: { id: "fam-a", meno: "Eva", avatar: "🐰", naposledy: 10 }, stav: sA, ui: { [KLUC_ULOZENIA_HRY + "-vyber"]: "gold" } },
    { meta: { id: "fam-b", meno: "Kenji", avatar: "🦁", naposledy: 20 }, stav: sB, ui: { [KLUC_ULOZENIA_HRY + "-garaz-vyber"]: "turbo" } },
  ], "fam-b"));
  assert.deepEqual(plain(res), { ok: true, count: 2, activeId: "fam-b" });
  const keys = Object.keys(dump(db));
  assert.ok(!keys.some((k) => k.includes("import-tmp-")), "No leftover staging keys");
  assert.ok(!keys.includes(PREFIX + "mesto-1") && !keys.includes(PREFIX + "mesto-2"), "Obsolete keys removed after commit");
  assert.equal(JSON.parse(db.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince, 888);
  assert.equal(db.getItem(KLUC_ULOZENIA_HRY + "-garaz-vyber"), "turbo");
  assert.equal((await MestoProfily.selectProfile("fam-a")).ok, true);
  assert.equal(JSON.parse(db.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince, 111);
  assert.equal(db.getItem(KLUC_ULOZENIA_HRY + "-vyber"), "gold");
}

console.log("ALL PASS p0-rodinna-obnova.mjs");
