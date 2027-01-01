import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { runtime, storage } from "./vlna1-runtime.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"];

// 1. MestoZapis: canonical, runStrictWrite("konflikt"), createRetryQueue conflict stop, 7-lang message
{
  const ctx = vm.createContext({ console, Map, Set, Object, Array, String, Number, Boolean, JSON, Promise });
  ctx.globalThis = ctx;
  vm.runInContext(read("hra/js/pravidla/zapis-ochrana.js"), ctx, { filename: "zapis-ochrana.js" });
  const Z = ctx.MestoZapis;

  assert.equal(
    Z.canonical({ b: 2, a: [1, { y: true, x: undefined, z: 3 }], c: undefined }),
    Z.canonical({ a: [1, { z: 3, y: true }], b: 2 }),
    "canonical() must ignore key order and undefined properties"
  );
  assert.notEqual(Z.canonical({ a: 1 }), Z.canonical({ a: 2 }));

  for (const lang of LANGS) {
    const msg = Z.errorMessage("conflict", lang);
    assert.ok(msg && msg.length >= 15, `conflict errorMessage missing for ${lang}`);
  }

  let calls = 0;
  const wr = await Z.runStrictWrite(async (_mut, opts) => {
    calls++;
    const res = _mut({ priebeh: { x: 1 } });
    assert.equal(res, "konflikt");
    if (opts?.out) Object.assign(opts.out, { vysledok: "konflikt", stav: { priebeh: { x: 99 } } });
    return false;
  }, () => "konflikt", "p1");
  assert.equal(calls, 1);
  assert.equal(wr.ok, false);
  assert.equal(wr.reason, "conflict");
  assert.equal(wr.detail?.stav?.priebeh?.x, 99);

  // Queue flush stops cleanly on conflict and preserves the entry for user decision
  const q = Z.createRetryQueue({ ownerProfileId: "p1" });
  let afterCalled = false;
  let successCalled = false;
  q.set({
    key: "song:s1",
    label: "S1",
    ownerProfileId: "p1",
    meta: { slotId: "s1" },
    apply: () => "konflikt",
    onSuccess: () => { successCalled = true; },
  });
  q.set({
    key: "song:s2",
    label: "S2",
    ownerProfileId: "p1",
    meta: { slotId: "s2" },
    apply: (st) => { afterCalled = true; return st.priebeh; },
  });
  const fRes = await q.flush(async (mut, opts) => {
    const out = mut({ priebeh: { v: 1 } });
    if (out === "konflikt") {
      if (opts?.out) Object.assign(opts.out, { vysledok: "konflikt", stav: { priebeh: { v: 2 } } });
      return false;
    }
    if (opts?.out) Object.assign(opts.out, { vysledok: "ulozene" });
    return true;
  }, { atomic: false });
  assert.equal(fRes.ok, false);
  assert.equal(fRes.reason, "conflict");
  assert.equal(fRes.conflictKey, "song:s1");
  assert.equal(q.has("song:s1"), true, "conflicted entry must stay in queue");
  assert.equal(q.get("song:s1")?.meta?.slotId, "s1");
  assert.equal(successCalled, false);
  assert.equal(afterCalled, false, "flush must stop at conflict before later queued entries");

  // Atomic conflict also keeps entries intact
  const aRes = await q.flush(async (mut, opts) => {
    const out = mut({ priebeh: { v: 1 } });
    if (out === "konflikt" && opts?.out) Object.assign(opts.out, { vysledok: "konflikt", stav: { priebeh: { v: 2 } } });
    return false;
  }, { atomic: true });
  assert.equal(aRes.ok, false);
  assert.equal(aRes.reason, "conflict");
  assert.equal(q.size(), 2);

  // Atomic & non-atomic noopKeys + onSuccess(info, entry) only for applied entries
  const q2 = Z.createRetryQueue({ ownerProfileId: "p1" });
  const atomicCalls = [];
  q2.set({
    key: "k:applied",
    label: "Applied",
    apply: () => ({ saved: 42 }),
    onSuccess: (info, entry) => atomicCalls.push({ info, key: entry?.key }),
  });
  q2.set({
    key: "k:noop",
    label: "Noop",
    apply: () => null,
    onSuccess: (info, entry) => atomicCalls.push({ info, key: entry?.key }),
  });
  const aMix = await q2.flush(async (mut, opts) => {
    mut({ priebeh: { v: 1 } });
    if (opts?.out) Object.assign(opts.out, { vysledok: "ulozene" });
    return true;
  }, { atomic: true });
  assert.equal(aMix.ok, true);
  assert.deepEqual(Array.from(aMix.savedKeys), ["k:applied"]);
  assert.deepEqual(Array.from(aMix.noopKeys), ["k:noop"]);
  assert.equal(atomicCalls.length, 1, "atomic onSuccess must NOT run for noop entries");
  assert.equal(atomicCalls[0].key, "k:applied");
  assert.equal(atomicCalls[0].info?.saved, 42);

  const q3 = Z.createRetryQueue({ ownerProfileId: "p1" });
  let noopSuccessCalled = false;
  q3.set({ key: "k:only-noop", label: "OnlyNoop", apply: () => null, onSuccess: () => { noopSuccessCalled = true; } });
  const nRes = await q3.flush(async (mut, opts) => {
    const out = mut({ priebeh: { v: 1 } });
    if (out === null && opts?.out) Object.assign(opts.out, { vysledok: "bezZmeny" });
    return false;
  }, { atomic: false });
  assert.equal(nRes.ok, true);
  assert.deepEqual(Array.from(nRes.savedKeys), []);
  assert.deepEqual(Array.from(nRes.noopKeys), ["k:only-noop"]);
  assert.equal(noopSuccessCalled, false);
}

// 2. ulozenie.js upravitPriebeh handles string "konflikt" without mutating state or bumping revizia
{
  const { ctx, run } = runtime(4242);
  const db = storage();
  const locks = { async request(_name, _opts, fn) { return await fn(); } };
  run("globalThis.__create = vytvoritUlozenieHry");
  const u = ctx.__create({ ziskatUlozisko: () => db, ziskatZamky: () => locks });
  await u.inicializovat();
  await u.nastavit({ zvolenyJazyk: true, jazyk: "sk", jazykRozhrania: "sk", vek: 9, rocnik: 3 });
  const seeded = await u.upravitPriebeh((navrh) => ({ ...navrh.priebeh, mince: 100 }));
  assert.equal(seeded.vysledok, "ulozene");
  const revBefore = seeded.stav.revizia;
  const out = {};
  const ok = await u.upravitPriebeh((navrh) => {
    navrh.priebeh.mince = 9999; // Mutating clone must NOT leak on "konflikt"
    return "konflikt";
  }, { out });
  assert.equal(ok.vysledok, "konflikt");
  assert.equal(ok.stav.revizia, revBefore, "revizia must NOT bump on konflikt");
  assert.equal(ok.stav.priebeh.mince, 100, "priebeh must NOT mutate on konflikt");
}

// 3. P1-2: a2-deduction-106-3 in all 7 langs rejected without options, accepted with options; visual rejected even with options
{
  const kCtx = vm.createContext({ console, Date, Math, Object, Array, String, Number, Boolean, JSON, Map, Set, RegExp });
  kCtx.globalThis = kCtx;
  vm.runInContext(read("hra/js/kronika.js"), kCtx, { filename: "kronika.js" });
  const MK = kCtx.MestoKronika;

  const logikaCtx = vm.createContext({ console, Object, Array });
  vm.runInContext(read("hra/data/logika-a-v1-otazky.js").replace(/^(?:const|let)\s+LOGIKA_A2\b/m, "var LOGIKA_A2"), logikaCtx);
  const g1 = logikaCtx.LOGIKA_A2.grades[1];
  const card106 = g1.find((q) => q.id === "a2-deduction-106-3");
  assert.ok(card106, "a2-deduction-106-3 must exist");

  for (const lang of LANGS) {
    const [prompt, options, why] = card106.texts[lang];
    const answer = options[0];
    assert.equal(MK.isChoiceDependent({ prompt, answer }), true, `106-3 choice-dependent in ${lang}`);
    assert.equal(MK.isStandaloneCard({ prompt, answer }), false, `106-3 rejected without options in ${lang}`);
    assert.equal(MK.isStandaloneCard({ prompt, answer, options }), true, `106-3 accepted with options in ${lang}`);

    const pr = {};
    MK.recordAnswer(pr, { id: "a2-deduction-106-3", subject: "logika", prompt, answer, why, options, lang, day: "2027-01-01" });
    assert.equal(pr.kronika.karty.length, 1, `106-3 saved with options in ${lang}`);
    assert.deepEqual(Array.from(pr.kronika.karty[0].o), Array.from(options), `106-3 stores o in ${lang}`);
  }

  // Open question must NOT store o even when options are provided
  const prOpen = {};
  MK.recordAnswer(prOpen, {
    id: "open-1", subject: "matematika", prompt: "Koľko je 7 × 8?", answer: "56", why: "7 × 8 = 56.",
    options: ["56", "54", "48", "64"], lang: "sk", day: "2027-01-01",
  });
  assert.equal(prOpen.kronika.karty.length, 1);
  assert.equal("o" in prOpen.kronika.karty[0], false, "open card must NOT leak options array into save");

  // Visual cards rejected even WITH options
  const visualSamples = [
    { prompt: "Podľa obrázku povedz, ktorá veta platí?", answer: "A", options: ["A", "B", "C"] },
    { prompt: "What can you tell from the picture alone?", answer: "Nothing", options: ["Nothing", "Speed", "Mass"] },
    { prompt: "Auf dem Diagramm siehst du zwei Kurven. Welche steigt?", answer: "A", options: ["A", "B"] },
    { prompt: "На рисунке показаны частицы газа. Какая быстрее?", answer: "A", options: ["A", "B"] },
    { prompt: "看图回答，哪一个是红色的？", answer: "甲", options: ["甲", "乙"] },
    { prompt: "図を見て、どれが大きいですか？", answer: "A", options: ["A", "B"] },
    { prompt: "दिए गए चित्र में कौन-सा आकार बड़ा है?", answer: "क", options: ["क", "ख"] },
  ];
  for (const s of visualSamples) {
    assert.equal(MK.isStandaloneCard(s), false, `visual card must be rejected even with options: ${s.prompt}`);
  }
}

// 4. P2-1: Atelier challenge cursor must NOT rewind on repeated/reopened lower index, while keeping forward skip & wrap-around
{
  const aCtx = vm.createContext({ console, Date, Math, Object, Array, String, Number, Boolean, JSON, Map, Set, RegExp });
  aCtx.globalThis = aCtx;
  vm.runInContext(read("hra/js/pravidla/atelier.js"), aCtx, { filename: "atelier-rules.js" });
  const AR = aCtx.AtelierRules;

  const p = {};
  const r1 = AR.recordChallengeWin(p, "mix", 0);
  assert.equal(r1.saved, true);
  assert.equal(AR.readState(p).nextChallengeIdx, 1);

  const r2 = AR.recordChallengeWin(p, "temp", 1);
  assert.equal(r2.saved, true);
  assert.equal(AR.readState(p).nextChallengeIdx, 2);

  // Replaying index 0 must NOT rewind nextChallengeIdx back to 1
  const rOld = AR.recordChallengeWin(p, "mix", 0);
  assert.equal(rOld.saved, true);
  assert.equal(AR.readState(p).nextChallengeIdx, 2, "cursor must not rewind when replaying older challenge index");

  // Forward skip (cur=0, solved=1 -> 2) must still advance
  const pSkip = {};
  AR.recordChallengeWin(pSkip, "mix", 1);
  assert.equal(AR.readState(pSkip).nextChallengeIdx, 2, "forward skip must advance past solved idx 1");

  // Wrap-around when advancing at the tail index
  const lastIdx = AR.CHALLENGES.length - 1;
  p.atelier.c = lastIdx;
  AR.recordChallengeWin(p, AR.CHALLENGES[lastIdx].type, lastIdx);
  assert.equal(AR.readState(p).nextChallengeIdx, 0, "cursor must wrap cleanly from last index to 0");

  // Wrapped multi-step: c = lastIdx, solve 0 -> 1, solve 1 -> 2, stale retry lastIdx -> stays 2
  const pWrap = { atelier: { v: 1, c: lastIdx, done: [], crestSaved: false, hang: false, gallery: [] } };
  AR.recordChallengeWin(pWrap, AR.CHALLENGES[0].type, 0);
  assert.equal(AR.readState(pWrap).nextChallengeIdx, 1, "wrapped solve 0 must advance to 1");
  AR.recordChallengeWin(pWrap, AR.CHALLENGES[1].type, 1);
  assert.equal(AR.readState(pWrap).nextChallengeIdx, 2, "wrapped solve 1 must advance to 2");
  AR.recordChallengeWin(pWrap, AR.CHALLENGES[lastIdx].type, lastIdx);
  assert.equal(AR.readState(pWrap).nextChallengeIdx, 2, "wrapped stale retry of lastIdx must stay at 2");
}

console.log("PASS tests/audit-v52-balik1.mjs (MestoZapis conflict/canonical/noopKeys, ulozenie konflikt, P1-2 7-lang options & visual reject, P2-1 cursor guard)");
