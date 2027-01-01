import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");

function loadScript(ctx, rel) {
  const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
  vm.runInContext(src, ctx, { filename: rel });
}

const ctx = {
  console,
  Date,
  Math,
  Number,
  String,
  Boolean,
  Array,
  Object,
  Set,
  Map,
  RegExp,
  JSON,
  Error,
  parseInt,
  parseFloat,
  isFinite,
  isNaN,
  miestnyDatum: () => "2026-11-08",
  pravidlaOdmenMatematiky: () => ({ stropMinci: 800 }),
};
ctx.globalThis = ctx;
vm.createContext(ctx);

loadScript(ctx, "hra/js/pravidla/sviatky-texty.js");
loadScript(ctx, "hra/js/pravidla/sviatky-sveta.js");
loadScript(ctx, "hra/js/pravidla/hudba.js");
loadScript(ctx, "hra/js/kronika.js");
loadScript(ctx, "hra/js/slavnosti.js");
loadScript(ctx, "hra/js/vyskusaj-rodica.js");

const { MestoKronika, MestoVyskusajRodica, MestoSlavnosti, MestoSviatky, MusicRules } = ctx;

// --- A1: Standalone card filtering (real grade-5 samples + 7 languages + legacy preservation) ---
assert.equal(
  MestoKronika.isStandaloneCard({ prompt: "Ktorá veta je napísaná správne?", answer: "Na výlet pôjde Eva, Ivan aj Juraj." }),
  false,
  "A1 must reject slovencina/g56/57"
);
assert.equal(
  MestoKronika.isStandaloneCard({ prompt: "Poskladaj vetu.", answer: "Keď prší, zostaneme doma.", kind: "poskladaj" }),
  false,
  "A1 must reject poskladaj kind"
);
assert.equal(
  MestoKronika.isStandaloneCard({ prompt: "Poskladaj vetu.", answer: "Keď prší, zostaneme doma." }),
  false,
  "A1 must reject poskladaj prompt even without kind"
);
assert.equal(
  MestoKronika.isStandaloneCard({
    prompt: "Kruhová ručička ide v poradí A → B → C → D → A. P ju posunie o miesto dopredu, V o miesto späť. S ju vráti na A bez ohľadu na stav. Znak — znamená prázdny stav. Kroky: V, V, V, P. Výsledok: C. Ktorý ponúknutý východiskový stav k nemu vedie?",
    answer: "A",
  }),
  false,
  "A1 must reject overlong cyclic prompt before truncation"
);
assert.equal(
  MestoKronika.isStandaloneCard({ prompt: "Kruhová ručička ide v poradí…", answer: "A" }),
  false,
  "A1 must reject truncated prompt ending with ellipsis"
);
assert.equal(
  MestoKronika.isStandaloneCard({ prompt: "Vyber dva tvary", answer: "a · b", required: 2 }),
  false,
  "A1 must reject required > 1"
);
for (const bad of [
  "Which sentence is correct?",
  "Welcher Satz ist richtig?",
  "Какое предложение написано правильно?",
  "哪一句是正确的？",
  "正しい文はどれですか。",
  "कौन सा वाक्य सही है?",
]) {
  assert.equal(MestoKronika.isStandaloneCard({ prompt: bad, answer: "x" }), false, `A1 must reject ${bad}`);
}
for (const good of [
  { prompt: "Koľko je 7 × 8?", answer: "56" },
  { prompt: "Ktorá planéta je najbližšie k Slnku?", answer: "Merkúr" },
  { prompt: "Aké je hlavné mesto Slovenska?", answer: "Bratislava" },
  { prompt: "Čo je ťažšie: 1 kg peria alebo 1 kg železa?", answer: "Rovnako ťažké" },
  { prompt: "Doplň: „I made the cake by ___.“ Použi zvratné zámeno pre I.", answer: "myself" },
]) {
  assert.equal(MestoKronika.isStandaloneCard(good), true, `A1 must keep ${good.prompt}`);
}

// Verify recordAnswer drops new incomplete cards while keeping milestones and legacy cards untouched
const legacyPriebeh = {
  prvyDom: null,
  kronika: {
    milniky: [],
    pokorene: [],
    karty: [
      { id: "old-bad", s: "slovencina", q: "Ktorá veta je napísaná správne?", a: "Eva, Ivan aj Juraj.", w: "čiarka", l: "sk", d: "2026-12-20" },
      { id: "good-1", s: "matematika", q: "Koľko je 7 × 8?", a: "56", w: "56", l: "sk", d: "2026-12-21" },
      { id: "good-2", s: "prirodoveda", q: "Ktorá planéta je najbližšie k Slnku?", a: "Merkúr", w: "prvá", l: "sk", d: "2026-12-21" },
    ],
  },
};
assert.equal(
  MestoKronika.recordAnswer(legacyPriebeh, {
    id: "new-bad", subject: "slovencina", prompt: "Poskladaj vetu.", answer: "Ocko číta.", why: "poradie",
    kind: "poskladaj", required: 1, lang: "sk", day: "2026-12-31", fixed: true, result: { dom: "04" },
  }),
  true,
  "Milestone on result should still record even when card is skipped"
);
assert.equal(legacyPriebeh.kronika.karty.some((c) => c.id === "new-bad"), false, "New incomplete card must not enter karty");
assert.equal(legacyPriebeh.kronika.pokorene.some((c) => c.id === "new-bad"), false, "New incomplete card must not enter pokorene");
assert.equal(legacyPriebeh.kronika.karty.some((c) => c.id === "old-bad"), true, "Legacy card must stay in Kronika");
assert.equal(legacyPriebeh.kronika.milniky.some((m) => m.k === "04"), true, "Milestone must still be saved");
assert.equal(MestoVyskusajRodica.poolFromState({ priebeh: legacyPriebeh }).length, 2, "R12 pool must count only 2 standalone cards");
assert.equal(MestoVyskusajRodica.canStart({ priebeh: legacyPriebeh }), false, "R12 must stay locked at 2/3");

// --- A4: pickMelody must ignore default template s1 and pick first non-empty 8-beat bar ---
const freshMelody = MestoSlavnosti.pickMelody({ prvyDom: null }, "svetla");
assert.equal(freshMelody.own, false, "Fresh profile without priebeh.hudba must use preset chime");

const bar2Priebeh = {
  prvyDom: null,
  hudba: {
    v: 2,
    level: 2,
    activeId: "s1",
    songs: [
      {
        id: "s1",
        instrument: "piano",
        bpm: 120,
        scale: "pentatonic",
        rhythm: "none",
        steps: [-1, -1, -1, -1, -1, -1, -1, -1, 0, 2, 4, -1, 2, 0, -1, -1],
      },
    ],
  },
};
const bar2Melody = MestoSlavnosti.pickMelody(bar2Priebeh, "svetla");
assert.equal(bar2Melody.own, true, "Saved 16-beat song must be recognized as own");
assert.deepEqual(Array.from(bar2Melody.steps), [0, 2, 4, -1, 2, 0, -1, -1], "Must slice bar 2 containing notes instead of 8 dashes");

// --- A6: teacher:first survives 85+ milestones without re-writing ---
let p6 = { prvyDom: null, kronika: { milniky: [], pokorene: [], karty: [] } };
p6 = MestoVyskusajRodica.applyFirstMilestone(p6, "2026-12-31");
assert.ok(p6 && p6.kronika.ucitelPrvy === true, "First completion sets ucitelPrvy=true");
assert.ok(p6.kronika.milniky.some((m) => m.k === "teacher:first"));

let countAdded = 0;
for (let y = 2027; y <= 2031; y++) {
  for (const h of MestoSviatky.allForYear(y)) {
    if (MestoKronika.recordMilestone(p6, `fest:${h.id}:${y}`, h.date)) countAdded++;
  }
}
assert.ok(countAdded > 85, `Expected >85 milestones added, got ${countAdded}`);
assert.equal(p6.kronika.milniky.length, MestoKronika.MAX_MILESTONES, "Milestones capped at MAX_MILESTONES (80)");
assert.equal(p6.kronika.milniky.some((m) => m.k === "teacher:first"), true, "teacher:first must not be evicted at 80");
assert.equal(MestoVyskusajRodica.applyFirstMilestone(p6, "2031-12-31"), null, "Repeat completion must still return null after >80 milestones");
assert.equal(MestoKronika.recordMilestone(p6, "teacher:first", "2031-12-31"), false, "recordMilestone must reject duplicate teacher:first");

// --- A7: Midnight rollover guard on festival completion ---
const diwali = { id: "hi_diwali", date: "2026-11-08", beachSet: "svetla", kind: "state" };
const laternen = { id: "de_laternenfest", date: "2026-11-11", beachSet: "svetla", kind: "cultural" };
assert.equal(MestoSlavnosti.sameFestivalWindow(diwali, { ...diwali, date: "2026-11-08" }), true);
assert.equal(MestoSlavnosti.sameFestivalWindow(diwali, laternen), false);
assert.equal(MestoSlavnosti.sameFestivalWindow(diwali, { ...diwali, date: "2027-10-29" }), false);
assert.equal(MestoSlavnosti.withinFestivalSpan("2026-11-08", "2026-11-07"), true);
assert.equal(MestoSlavnosti.withinFestivalSpan("2026-11-08", "2026-11-09"), true);
assert.equal(MestoSlavnosti.withinFestivalSpan("2026-11-08", "2026-11-10"), false);
assert.equal(MestoSlavnosti.applyCompletion({ prvyDom: null, mince: 250 }, diwali, 1, "2026-11-10"), null, "Expired day must return null");
assert.ok(MestoSlavnosti.applyCompletion({ prvyDom: null, mince: 250 }, diwali, 1, "2026-11-09"), "D+1 must still succeed");

// --- A8: MusicRules.STORY_DIEVCA_FOUND maps to C–E–A, not C–E–G ---
const found = MusicRules.STORY_DIEVCA_FOUND.map((n) => MusicRules.noteLabel(n, "pentatonic", "sk")).join("–");
assert.equal(found, "C–E–A", `Expected C–E–A from STORY_DIEVCA_FOUND, got ${found}`);
const skolaSrc = fs.readFileSync(path.join(ROOT, "hra/js/umelecka-skola.js"), "utf8");
assert.equal(skolaSrc.includes("C–E–G"), false, "umelecka-skola.js must not contain hardcoded C–E–G in story intro");
assert.equal((skolaSrc.match(/\{notes\}/g) || []).length >= 8, true, "All 7 languages + replace site must use {notes}");

// Verify 7 languages contain new A2/A7 copy keys
for (const lang of ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]) {
  const st = MestoSlavnosti.textFor(lang);
  assert.ok(st.saveFailed && st.retrySaveBtn && st.festivalEnded, `slavnosti missing keys for ${lang}`);
  const rt = MestoVyskusajRodica.textFor(lang);
  assert.ok(rt.saveMilestoneFailed, `vyskusaj-rodica missing saveMilestoneFailed for ${lang}`);
}

console.log("PASS tests/audit-5656011-opravy.mjs (A1, A4, A6, A7, A8 + 7-lang A2 copy verified)");
