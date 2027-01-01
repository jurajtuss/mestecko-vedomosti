import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { runtime, read, storage } from "./vlna1-runtime.mjs";

// 1. Load MestoZapis & MusicRules in isolated VM
const pureCtx = { globalThis: null, console };
pureCtx.globalThis = pureCtx;
vm.createContext(pureCtx);
vm.runInContext(read("hra/js/pravidla/zapis-ochrana.js"), pureCtx, { filename: "zapis-ochrana.js" });
vm.runInContext(read("hra/js/pravidla/hudba.js"), pureCtx, { filename: "hudba.js" });
const { MestoZapis, MusicRules } = pureCtx;

// 1a. MestoZapis.deepFreeze immutability
const srcObj = { id: "s1", steps: [0, 2, 4, 2], nested: { a: [1, 2] } };
const frozen = MestoZapis.deepFreeze(srcObj);
assert.equal(Object.isFrozen(frozen), true);
assert.equal(Object.isFrozen(frozen.steps), true);
assert.equal(Object.isFrozen(frozen.nested), true);
assert.equal(Object.isFrozen(frozen.nested.a), true);
srcObj.steps[0] = 7;
srcObj.nested.a.push(99);
assert.equal(frozen.steps[0], 0);
assert.deepEqual(Array.from(frozen.nested.a), [1, 2]);
assert.throws(() => { frozen.steps[1] = 5; }, TypeError);

// 1b. MestoZapis.readActiveProfileId
const mockStore = (val) => ({ getItem: (k) => (k === MestoZapis.KLUC_INDEXU_PROFILOV ? val : null) });
assert.equal(MestoZapis.readActiveProfileId(mockStore(JSON.stringify({ aktivnyId: "p-mia" }))), "p-mia");
assert.equal(MestoZapis.readActiveProfileId(mockStore(JSON.stringify({ aktivnyId: "" }))), null);
assert.equal(MestoZapis.readActiveProfileId(mockStore("{corrupt")), null);
assert.equal(MestoZapis.readActiveProfileId(mockStore(null)), null);

// 1c. MestoZapis.runStrictWrite normalized reasons + boolean mock compatibility
{
  const rOk = await MestoZapis.runStrictWrite(async (_m, opts) => { opts.out.vysledok = "ulozene"; return true; }, () => ({}), "p1");
  assert.deepEqual({ ok: rOk.ok, reason: rOk.reason }, { ok: true, reason: "ok" });

  const rNoop = await MestoZapis.runStrictWrite(async (_m, opts) => { opts.out.vysledok = "bezZmeny"; return false; }, () => null, "p1");
  assert.deepEqual({ ok: rNoop.ok, reason: rNoop.reason }, { ok: false, reason: "noop" });

  const rQuota = await MestoZapis.runStrictWrite(async (_m, opts) => { opts.out.vysledok = "neulozene"; return false; }, () => ({}), "p1");
  assert.deepEqual({ ok: rQuota.ok, reason: rQuota.reason }, { ok: false, reason: "quota" });

  const rMismatch = await MestoZapis.runStrictWrite(async (_m, opts) => { opts.out.vysledok = "inyProfil"; return false; }, () => ({}), "p1");
  assert.deepEqual({ ok: rMismatch.ok, reason: rMismatch.reason }, { ok: false, reason: "profile_mismatch" });

  const rInvalid = await MestoZapis.runStrictWrite(async (_m, opts) => { opts.out.vysledok = "neplatny"; return false; }, () => ({}), "p1");
  assert.deepEqual({ ok: rInvalid.ok, reason: rInvalid.reason }, { ok: false, reason: "invalid" });

  const rBoolTrue = await MestoZapis.runStrictWrite(async () => true, () => ({}), "p1");
  assert.deepEqual({ ok: rBoolTrue.ok, reason: rBoolTrue.reason }, { ok: true, reason: "ok" });

  const rBoolFalse = await MestoZapis.runStrictWrite(async () => false, () => ({}), "p1");
  assert.deepEqual({ ok: rBoolFalse.ok, reason: rBoolFalse.reason }, { ok: false, reason: "quota" });

  const rThrow = await MestoZapis.runStrictWrite(async () => { throw new Error("QuotaExceededError"); }, () => ({}), "p1");
  assert.deepEqual({ ok: rThrow.ok, reason: rThrow.reason }, { ok: false, reason: "quota" });
}

// 1d. MestoZapis.createRetryQueue: multi-key retention, sequential flush, atomic flush, profile mismatch safety
{
  let active = "p1";
  const stStore = { getItem: (k) => (k === MestoZapis.KLUC_INDEXU_PROFILOV ? JSON.stringify({ aktivnyId: active }) : null) };
  const q = MestoZapis.createRetryQueue({ ownerProfileId: "p1" });
  const applied = [];
  q.set({ key: "art:a1", label: "Obraz 1", apply: (s) => { s.priebeh.a1 = "sunny"; return "ok1"; }, onSuccess: (i) => applied.push(i) });
  q.set({ key: "art:a2", label: "Obraz 2", apply: (s) => { s.priebeh.a2 = "night"; return "ok2"; }, onSuccess: (i) => applied.push(i) });
  assert.equal(q.size(), 2);
  assert.deepEqual(Array.from(q.labels()), ["Obraz 1", "Obraz 2"]);

  // Profile mismatch aborts without dropping queued entries
  active = "p2";
  const state = { priebeh: {} };
  const blocked = await q.flush(async (mut, opts) => {
    const res = mut(state);
    opts.out.vysledok = res ? "ulozene" : "bezZmeny";
    return Boolean(res);
  }, { atomic: false, storage: stStore });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "profile_mismatch");
  assert.equal(q.size(), 2);
  assert.deepEqual(state.priebeh, {});

  // Restore matching profile and flush sequentially
  active = "p1";
  let writes = 0;
  const okSeq = await q.flush(async (mut, opts) => {
    writes++;
    const res = mut(state);
    opts.out.vysledok = res ? "ulozene" : "bezZmeny";
    return Boolean(res);
  }, { atomic: false, storage: stStore });
  assert.equal(okSeq.ok, true);
  assert.equal(writes, 2);
  assert.equal(q.size(), 0);
  assert.deepEqual(state.priebeh, { a1: "sunny", a2: "night" });
  assert.deepEqual(applied, ["ok1", "ok2"]);

  // Atomic flush (Lab multi-discovery batch = 1 single write)
  const qa = MestoZapis.createRetryQueue({ ownerProfileId: "p1" });
  qa.set({ key: "d1", label: "D1", apply: (s) => { s.priebeh.d1 = true; return true; } });
  qa.set({ key: "d2", label: "D2", apply: (s) => { s.priebeh.d2 = true; return true; } });
  let atomicWrites = 0;
  const okAtomic = await qa.flush(async (mut, opts) => {
    atomicWrites++;
    const res = mut(state);
    opts.out.vysledok = res ? "ulozene" : "bezZmeny";
    return Boolean(res);
  }, { atomic: true, storage: stStore });
  assert.equal(okAtomic.ok, true);
  assert.equal(atomicWrites, 1);
  assert.equal(state.priebeh.d1, true);
  assert.equal(state.priebeh.d2, true);
}

// 2. vytvoritUlozenieHry: inyProfil, P1-1 strict restore + recovery, P1-2 cross-grade preserve, znovaOverit bezZmeny
{
  const { ctx, run } = runtime(4242);
  const baseDb = storage();
  let denyWrites = false;
  const db = {
    getItem: (k) => baseDb.getItem(k),
    setItem: (k, v) => {
      if (denyWrites && k.startsWith("mestecko-vedomosti-stav")) {
        const err = new Error("QuotaExceededError");
        err.name = "QuotaExceededError";
        throw err;
      }
      baseDb.setItem(k, v);
    },
    removeItem: (k) => baseDb.removeItem(k),
  };
  ctx.localStorage = db;
  const locks = {
    async request(_name, _opts, fn) {
      return await fn();
    },
  };
  run("globalThis.__create = vytvoritUlozenieHry");
  const create = ctx.__create;

  // Seed initial active profile p1 (Grade 2)
  db.setItem("mestecko-vedomosti-profily", JSON.stringify({ v: 1, aktivnyId: "p1", profily: [{ id: "p1" }, { id: "p2" }] }));
  const u = create({ ziskatUlozisko: () => db, ziskatZamky: () => locks });
  await u.inicializovat();
  u.nastavitVlastnikaProfilu("p1");
  const reg = await u.nastavit({ zvolenyJazyk: true, jazyk: "sk", jazykRozhrania: "sk", vek: 8, rocnik: 2 });
  assert.equal(reg.vysledok, "ulozene");
  const revAfterReg = reg.stav.revizia;

  // 2a. Switch active profile index to p2 -> writes from Tab A (owner p1) must return inyProfil without mutating storage
  db.setItem("mestecko-vedomosti-profily", JSON.stringify({ v: 1, aktivnyId: "p2", profily: [{ id: "p1" }, { id: "p2" }] }));
  const rawBefore = db.getItem("mestecko-vedomosti-stav");
  const mism = await u.upravitPriebeh((st) => ({ ...st.priebeh, mince: 9999 }), { lenTrvalo: true, znovaOverit: true });
  assert.equal(mism.vysledok, "inyProfil");
  assert.equal(mism.aktivnyProfilId, "p2");
  assert.equal(db.getItem("mestecko-vedomosti-stav"), rawBefore);
  assert.equal(mism.stav.revizia, revAfterReg);

  // Explicit override ocakavanyProfilId also blocked
  const mism2 = await u.obnovitZalohu(JSON.parse(rawBefore), { ocakavanyProfilId: "p1" });
  assert.equal(mism2.vysledok, "inyProfil");

  // Restore active profile index to p1
  db.setItem("mestecko-vedomosti-profily", JSON.stringify({ v: 1, aktivnyId: "p1", profily: [{ id: "p1" }, { id: "p2" }] }));

  // 2b. Prepare valid Grade 5 backup with explicit matematika counters and routes (P1-2)
  const backup = JSON.parse(rawBefore);
  backup.revizia += 10;
  backup.nastavenia = { ...backup.nastavenia, vek: 11, rocnik: 5 };
  backup.priebeh.matematika = {
    ...(backup.priebeh.matematika || {}),
    spravne: 17,
    vystavba: 9,
    naKrok: 3,
    uspesneSerie: 4,
    odpovedane: 21,
  };
  backup.priebeh.otvoreneMini = { ...(backup.priebeh.otvoreneMini || {}) };

  // P1-1: obnovitZalohu under quota failure returns "neulozene" (never "docasne" or "ulozene")
  denyWrites = true;
  const failRestore = await u.obnovitZalohu(backup);
  assert.equal(failRestore.vysledok, "neulozene");
  assert.equal(JSON.parse(db.getItem("mestecko-vedomosti-stav")).nastavenia.rocnik, 2);

  // Force stavUlozenia === "odmietnute" using a fresh instance that hits quota on init probe?
  // Or verify znovaOverit with bezZmeny while denied stays odmietnute!
  const u2 = create({ ziskatUlozisko: () => db, ziskatZamky: () => locks });
  await u2.inicializovat();
  u2.nastavitVlastnikaProfilu("p1");
  const initSt = await u2.nacitat();
  assert.equal(initSt.stavUlozenia, "odmietnute");

  // Free quota and run znovaOverit with a bezZmeny mutator -> MUST NOT falsely flip to dostupne!
  denyWrites = false;
  const noopRec = await u2.upravitPriebeh(() => null, { lenTrvalo: true, znovaOverit: true });
  assert.equal(noopRec.vysledok, "bezZmeny");
  assert.equal(noopRec.stavUlozenia, "odmietnute");

  // Now run genuine obnovitZalohu -> recovers to dostupne AND preserves Grade 5 counters (P1-1 + P1-2)
  const okRestore = await u2.obnovitZalohu(backup);
  assert.equal(okRestore.vysledok, "ulozene");
  assert.equal(okRestore.stavUlozenia, "dostupne");
  const savedAfter = JSON.parse(db.getItem("mestecko-vedomosti-stav"));
  assert.equal(savedAfter.nastavenia.rocnik, 5);
  assert.equal(savedAfter.priebeh.matematika.spravne, 17);
  assert.equal(savedAfter.priebeh.matematika.vystavba, 9);
  assert.equal(savedAfter.priebeh.matematika.naKrok, 3);
  assert.equal(savedAfter.priebeh.matematika.uspesneSerie, 4);
  assert.equal(savedAfter.priebeh.matematika.odpovedane, 21);
}

// 3. MusicRules.slotPreview (pure non-mutating) & saveSong({ activate: true })
{
  const priebeh = {
    prvyDom: null,
    postaveneDomy: ["06", "02"],
    hudba: {
      v: 2,
      level: 5,
      useTown: false,
      activeId: "s1",
      songs: [
        { id: "s1", steps: [0, 2, 4, 2, 0, -1, 2, 4], bpm: 112, instrument: "bell", scale: "pentatonic", rhythm: "none", chords: ["none"] },
      ],
    },
  };
  const before = JSON.stringify(priebeh);
  const p2 = MusicRules.slotPreview(priebeh, "s2");
  assert.ok(p2 && p2.id === "s2");
  assert.equal(JSON.stringify(priebeh), before, "slotPreview must never mutate priebeh");

  const p1 = MusicRules.slotPreview(priebeh, "s1");
  assert.deepEqual(Array.from(p1.steps), [0, 2, 4, 2, 0, -1, 2, 4]);
  p1.steps[0] = 9;
  assert.equal(priebeh.hudba.songs[0].steps[0], 0, "slotPreview must return cloned steps");

  // Locked slot at L1 returns null
  const l1 = { prvyDom: null, postaveneDomy: ["06"], hudba: { v: 2, level: 1, useTown: false, activeId: "s1", songs: [] } };
  assert.equal(MusicRules.slotPreview(l1, "s2"), null);

  // saveSong on existing slot without activate keeps activeId; saveSong with activate: true updates activeId
  priebeh.hudba.songs.push({ id: "s2", steps: [0, 0, 2, 2, 4, 4, 2, 0], bpm: 100, instrument: "bell", scale: "pentatonic", rhythm: "none", chords: ["none"] });
  MusicRules.saveSong(priebeh, { id: "s2", steps: [4, 2, 0, 2, 4, 2, 0, -1], bpm: 120, instrument: "piano", scale: "pentatonic", rhythm: "march", chords: ["none"], length: 8 });
  assert.equal(priebeh.hudba.activeId, "s1");
  MusicRules.saveSong(priebeh, { id: "s2", steps: [4, 2, 0, 2, 4, 2, 0, -1], bpm: 120, instrument: "piano", scale: "pentatonic", rhythm: "march", chords: ["none"], length: 8, activate: true });
  assert.equal(priebeh.hudba.activeId, "s2");
}

console.log("audit-8847479-balik-a-pravidla: PASS");
