import assert from "node:assert/strict";
import vm from "node:vm";
import { runtime, config, read } from "./vlna1-runtime.mjs";

// Load pure rules modules in isolated VM for P1-8, P1-9, P2-4, P2-6
const pureCtx = { globalThis: null, console, document: { addEventListener() {} } };
pureCtx.globalThis = pureCtx;
vm.createContext(pureCtx);
vm.runInContext(read("hra/js/pravidla/laboratorium.js"), pureCtx, { filename: "pravidla/laboratorium.js" });
vm.runInContext(read("hra/js/laboratorium.js"), pureCtx, { filename: "laboratorium.js" });
vm.runInContext(read("hra/js/pravidla/atelier.js"), pureCtx, { filename: "pravidla/atelier.js" });
const { LabRules, MestoLaboratorium, AtelierRules } = pureCtx;

// ---- P1-8: parallel circuit SVG has no short-circuit wire bypassing bulbs ----
{
  const svgOn = LabRules.circuitSvg({ closed: true, mode: "parallel", material: "copper" });
  const svgOff = LabRules.circuitSvg({ closed: false, mode: "parallel", material: "copper" });
  assert.equal(svgOn.includes("M88 52 H232"), false, "P1-8: parallel SVG (on) must not draw direct short-circuit wire");
  assert.equal(svgOn.includes("M116 52 H204"), false, "P1-8: parallel SVG (on) must not draw inner bypass wire");
  assert.equal(svgOff.includes("M88 52 H232"), false, "P1-8: parallel SVG (off) must not draw direct short-circuit wire");
  assert.equal(svgOn.includes('d="M88 52 H116 M204 52 H232 M116 52 V24 H204 V52 M116 52 V82 H204 V52" fill="none" stroke="#fff099"'), true, "P1-8: lit flow overlay must cover split leads and both branches");
  assert.equal(svgOn.includes('cx="116" cy="52"') && svgOn.includes('cx="204" cy="52"'), true, "P1-8: parallel SVG must draw junction dots");
  // Single and series still have their straight bus wire across bulbs
  assert.equal(LabRules.circuitSvg({ closed: true, mode: "single", material: "copper" }).includes("M88 52 H232"), true);
  assert.equal(LabRules.circuitSvg({ closed: true, mode: "series", material: "copper" }).includes("M88 52 H232"), true);
}

// ---- P1-9: all 7 languages deepNotes.density match LabRules model values ----
{
  const oil = LabRules.LIQUIDS.find((l) => l.id === "oil").rho.toFixed(2);
  const fresh = LabRules.LIQUIDS.find((l) => l.id === "fresh").rho.toFixed(2);
  const salt = LabRules.LIQUIDS.find((l) => l.id === "salt").rho.toFixed(2);
  const cork = LabRules.OBJECTS.find((o) => o.id === "cork").rho.toFixed(2);
  const ice = LabRules.OBJECTS.find((o) => o.id === "ice").rho.toFixed(2);
  const egg = LabRules.OBJECTS.find((o) => o.id === "egg").rho.toFixed(2);
  const iron = LabRules.OBJECTS.find((o) => o.id === "iron").rho.toFixed(2);
  assert.deepEqual([oil, egg, salt], ["0.88", "1.06", "1.18"]);

  const langs = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"];
  for (const lang of langs) {
    const t = MestoLaboratorium.textFor(lang);
    const useComma = lang === "sk" || lang === "de" || lang === "ru";
    const fmt = (v) => (useComma ? v.replace(".", ",") : v);
    const note = t.deepNotes?.density || "";
    for (const v of [cork, oil, ice, fresh, egg, salt, iron]) {
      assert.ok(note.includes(fmt(v)), `${lang} deepNotes.density missing ${fmt(v)}: ${note}`);
    }
    for (const stale of ["0.90", "0,90", "1.03", "1,03", "1.12", "1,12"]) {
      assert.equal(note.includes(stale), false, `${lang} deepNotes.density still has stale value ${stale}: ${note}`);
    }
    // P2-2: hypNo & youngGoalHint must not tell child to look "above" or rely on dead picture click
    for (const bad of ["vyššie", "above", "oben", "выше", "上面", "上の", "ऊपर"]) {
      assert.equal((t.hypNo || "").includes(bad), false, `${lang} hypNo still points upwards (${bad}): ${t.hypNo}`);
    }
    for (const staleHint of ["klikni na obrázok", "tap the picture", "tippe auf das bild", "на картинке", "点一点画面", "えをさわって", "चित्र छूकर"]) {
      assert.equal((t.youngGoalHint || "").toLowerCase().includes(staleHint), false, `${lang} youngGoalHint still references inert picture (${staleHint}): ${t.youngGoalHint}`);
    }
    assert.ok((t.hypNo || "").length > 5 && (t.youngGoalHint || "").length > 5, `${lang} missing hypNo/youngGoalHint`);
  }
}

// ---- P2-4: Atelier challenge cursor persists c=0 after cycle wrap with mistakes ----
{
  const freshPriebeh = {};
  const fresh = AtelierRules.ensure(freshPriebeh);
  assert.equal(fresh.challengesDone, 0);
  assert.equal(fresh.nextChallengeIdx, 0);
  assert.equal("c" in freshPriebeh.atelier, false, "Fresh empty atelier save should omit c");

  const priebeh = { prvyDom: null };
  // Walk all 16 challenges, missing indices 0, 4, 5 (13 wins, cursor wraps to 0)
  const missed = new Set([0, 4, 5]);
  for (let i = 0; i < AtelierRules.CHALLENGES.length; i++) {
    if (missed.has(i)) continue;
    const ch = AtelierRules.CHALLENGES[i];
    const res = AtelierRules.recordChallengeWin(priebeh, ch.type, i);
    assert.equal(res.saved, true);
  }
  assert.equal(priebeh.atelier.challengesDone, 13);
  assert.equal(priebeh.atelier.c, 0, "P2-4: packForSave must persist c=0 after wrap with challengesDone>0");
  const reloaded = AtelierRules.readState(JSON.parse(JSON.stringify(priebeh)));
  assert.equal(reloaded.nextChallengeIdx, 0, "P2-4: reload must resume at challenge 0 (mix_orange), not 13 (pat_aab)");
  assert.equal(AtelierRules.CHALLENGES[reloaded.nextChallengeIdx].id, "mix_orange");

  // Worst-case JSON budget check (<= 350 B)
  const worstPriebeh = {
    atelier: {
      v: 1,
      crest: ["diamond", "quarters", "emerald", "terracotta", "butterfly", "double"],
      crestSaved: true,
      activeArtId: "a3",
      hangInHome: true,
      gallery: [1, 2, 3].map((i) => ({ id: "a" + i, s: "sunset", l: "mountains", m: "lighthouse", c1: "terracotta", c2: "turquoise", e: "butterflies", f: "carved" })),
      challengesDone: 999,
      c: 15,
      solvedTypes: ["mix", "temp", "symmetry", "pattern"],
    },
  };
  AtelierRules.ensure(worstPriebeh);
  const worst = JSON.stringify(worstPriebeh.atelier);
  assert.ok(worst.length <= 350, `Atelier worst-case save exceeded 350 B: ${worst.length}`);
}

// ---- P2-6: drawFlagCanvas renders stripe_v and diag differently with wave-bleed margin ----
{
  function captureFlagOps(pattern, wavePhase = 0) {
    const ops = [];
    const ctx = {
      save() { ops.push("save"); },
      restore() { ops.push("restore"); },
      beginPath() { ops.push("beginPath"); },
      closePath() { ops.push("closePath"); },
      moveTo(x, y) { ops.push(`moveTo:${x.toFixed(1)},${y.toFixed(1)}`); },
      lineTo(x, y) { ops.push(`lineTo:${x.toFixed(1)},${y.toFixed(1)}`); },
      bezierCurveTo() { ops.push("bezier"); },
      arc() { ops.push("arc"); },
      clip() { ops.push("clip"); },
      fill() { ops.push("fill"); },
      stroke() { ops.push("stroke"); },
      fillRect(x, y, w, h) { ops.push(`fillRect:${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)}`); },
      fillText() { ops.push("fillText"); },
      set fillStyle(v) { ops.push(`fillStyle:${v}`); },
      set strokeStyle(v) {},
      set lineWidth(v) {},
      set font(v) {},
      set textAlign(v) {},
      set textBaseline(v) {},
    };
    AtelierRules.drawFlagCanvas(ctx, { shape: "shield", pattern, c1: "teal", c2: "gold", sym: "star", border: "gold" }, 0, 0, 32, 36, wavePhase);
    return ops;
  }
  const opsV = captureFlagOps("stripe_v", Math.PI / 2);
  const opsD = captureFlagOps("diag", Math.PI / 2);
  assert.notDeepEqual(opsD, opsV, "P2-6: diag flag pattern must draw differently from stripe_v");
  assert.equal(opsD.includes("lineTo:4.0,21.5") && opsD.includes("lineTo:29.0,6.5"), true, "P2-6: diag flag must trace diagonal (poleX,fy+fh)->(poleX+fw,fy)");
  assert.equal(opsD.some((o) => o === "moveTo:3.0,26.5") && opsD.some((o) => o === "lineTo:33.0,26.5"), true, "P2-6: diag flag must extend below bottom wave clip");
}

// ---- P1-6: 1-unlisted-symbol & 12 missed cards rejected; 0-unlisted-symbol & EN gate-ticket accepted ----
{
  const symCtx = { globalThis: null, console };
  symCtx.globalThis = symCtx;
  vm.createContext(symCtx);
  vm.runInContext(read("hra/js/kronika.js"), symCtx, { filename: "kronika.js" });
  const MK = symCtx.MestoKronika;
  const mustReject = [
    { prompt: "V košíku sú iba ■, ● a ▲. Ktorá značka v ňom nie je?", answer: "◆" },
    { prompt: "Prijímač chce presne jeden znak z dvojice ○, △; iné si nevšíma. Ktorú dvojicu prijme?", answer: "○ □" },
    { prompt: "Na ktorej kartičke je po výmene miest číslic opäť to isté číslo?", answer: "44" },
    { prompt: "Na ktorej karte má číslica 6 hodnotu 600?", answer: "4612" },
    { prompt: "Wähle die Gruppe mit mehr ● als ▲.", answer: "●●▲" },
    { prompt: "Welcher Zettel enthält nur erlaubte Zeichen?", answer: "■●■" },
    { prompt: "Выбери группу, где больше ● чем ▲.", answer: "●●▲" },
    { prompt: "На каком билете лишь разрешённые знаки?", answer: "■●■" },
    { prompt: "选出 ● 比 ▲ 多的一组。", answer: "●●▲" },
    { prompt: "哪张票只有允许的符号？", answer: "■●■" },
    { prompt: "● が ▲ より多い組を選ぼう。", answer: "●●▲" },
    { prompt: "वह समूह चुनो जिसमें ● ज़्यादा हैं।", answer: "●●▲" },
    { prompt: "किस पर्ची पर केवल ये चिह्न हैं?", answer: "■●■" },
  ];
  for (const item of mustReject) {
    assert.equal(MK.isStandaloneCard(item), false, `Must reject: ${item.prompt}`);
  }
  const mustAccept = [
    { prompt: "V poradí ● ▲ ■ ◆ si prvá a tretia značka vymenia miesta. Aké bude nové poradie?", answer: "■▲●◆" },
    { prompt: "Marks on four tickets: A:●◆, B:◆▲, C:▲■, D:●▲. Which ticket does the gate admit? It must have ● or ◆, and must not have ▲.", answer: "A" },
  ];
  for (const item of mustAccept) {
    assert.equal(MK.isStandaloneCard(item), true, `Must accept: ${item.prompt}`);
  }
}

// ---- P1-3: math answer evicting oldest physics card preserves legacy science count (>=2) ----
{
  const rt = runtime(10);
  for (const f of [
    "hra/js/kronika.js",
    "hra/js/pravidla/laboratorium.js",
    "hra/js/pravidla/spolocny-kos.js",
  ]) {
    rt.run(read(f), f);
  }
  const MestoMix = vm.runInContext("MestoMix", rt.ctx);
  const { LabRules: RuntimeLab } = rt.ctx;

  function correctValueFor(q) {
    if (!q) return "";
    if (q.kind === "order" || q.kind === "multi") return q.answers.slice();
    return q.answers[0];
  }

  const s = {
    verzia: 7,
    nastavenia: config("sk", 2, 1, 6, 2),
    priebeh: {
      body: 0, mince: 0, hviezdy: 0, seria: 0, najlepsiaSeria: 0,
      postaveneDomy: ["06", "01", "02", "03", "04", "05", "07", "08", "09"],
      vystavba: {
        steps: { domy: 8, auto: 0, tovarne: 0, draha: 0, stadion: 0 },
        partial: { domy: 0 },
        district: {},
        levels: { "06": 1, "09": 1 },
        land: [],
        carUp: 0, permitsUsed: 0, vouchersUsed: 0, grade: "lower",
        tasks: { math: 0, factory: 0, chemistry: 0, repeats: 0, fixes: 0, streak: 0, runs: 0, badges: [] },
        subjects: {},
      },
      spolocnyBonus: { pocet: 0 },
      ucivo: {},
      mix: { order: 0, last: null, repairs: [], feedback: null, easierNext: null },
      kronika: {
        milniky: [],
        pokorene: [],
        karty: Array.from({ length: 48 }, (_, i) => ({
          id: i >= 46 ? "fyz-" + (47 - i) : "mat-" + i,
          s: i >= 46 ? "fyzika" : "matematika",
          q: "Q" + i,
          a: "A" + i,
          d: "2027-01-01",
        })),
      },
    },
    cakajuce: { bezne: null, bonus: null, skuska: null },
    posledne: { otazka: null, bonus: null, skuska: null },
  };
  MestoMix.migrate(s);
  assert.equal(s.priebeh.lab, undefined, "Legacy profile starts without lab record");

  const before = RuntimeLab.readState(s.priebeh);
  assert.equal(before.scienceTotal, 2, "Before eviction, legacy profile has 2 physics cards");
  assert.equal(before.discoveries.find((d) => d.id === "den_ice")?.unlocked, true);

  const day = "2027-01-01";
  let evictedByMath = false;
  for (let step = 0; step < 20; step++) {
    assert.equal(MestoMix.open(s, "domy", s.priebeh.mix.feedback?.id ?? null, day), true, `MestoMix.open failed at step ${step}`);
    const a = MestoMix.active(s);
    assert.ok(a, `MestoMix.active missing at step ${step}`);
    const q = MestoMix.question(s, a);
    const val = correctValueFor(q);
    assert.equal(MestoMix.submit(s, "domy", a.id, val, day), true, `MestoMix.submit failed at step ${step} (${a.subject})`);
    if (a.subject === "matematika") {
      evictedByMath = true;
      break;
    }
  }
  assert.equal(evictedByMath, true, "Expected a matematika answer to be submitted");
  const hasOldestFyz = s.priebeh.kronika.karty.some((c) => c.id === "fyz-0");
  assert.equal(hasOldestFyz, false, "Oldest physics card should have been evicted from the 48-card ring buffer");

  const after = RuntimeLab.readState(s.priebeh);
  assert.equal(after.scienceTotal, 2, `P1-3: scienceTotal must remain 2 after math evicted old physics card, got ${after.scienceTotal}`);
  assert.equal(after.discoveries.find((d) => d.id === "den_ice")?.unlocked, true, "P1-3: den_ice must remain unlocked");
  assert.equal(s.priebeh.lab?.m, 1, "P1-3: lab.m must be migrated to 1");
}

console.log("PASS audit-8847479-balik-b-pravidla (P1-3, P1-6, P1-8, P1-9, P2-2 strings, P2-4, P2-6)");
