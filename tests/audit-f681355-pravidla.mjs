import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { runtime, config, read } from './vlna1-runtime.mjs';

// --- A4: Exact MestoMix.submit regression (SK grade 2, branch domy, 2026-12-31) ---
const rt = runtime(3982);
for (const f of [
  'hra/js/kronika.js',
  'hra/js/pravidla/laboratorium.js',
  'hra/js/pravidla/spolocny-kos.js',
]) {
  rt.run(read(f), f);
}
const MestoMix = vm.runInContext('MestoMix', rt.ctx);
const { LabRules, MestoKronika } = rt.ctx;

function correctValueFor(q) {
  if (!q) return '';
  if (q.kind === 'order' || q.kind === 'multi') return q.answers.slice();
  if (q.kind === 'mistake') return q.answers[0];
  return q.answers[0];
}

const s = {
  verzia: 7,
  nastavenia: config('sk', 2, 1, 6, 2),
  priebeh: {
    body: 0, mince: 0, hviezdy: 0, seria: 0, najlepsiaSeria: 0,
    postaveneDomy: ['06', '01', '02', '03', '04', '05', '07', '08', '09'],
    vystavba: {
      steps: { domy: 8, auto: 0, tovarne: 0, draha: 0, stadion: 0 },
      partial: { domy: 0 },
      district: {},
      levels: { '06': 1, '09': 1 },
      land: [],
      carUp: 0, permitsUsed: 0, vouchersUsed: 0, grade: 'lower',
      tasks: { math: 0, factory: 0, chemistry: 0, repeats: 0, fixes: 0, streak: 0, runs: 0, badges: [] },
      subjects: {},
    },
    spolocnyBonus: { pocet: 0 },
    ucivo: {},
    mix: { order: 0, last: null, repairs: [], feedback: null, easierNext: null },
  },
  cakajuce: { bezne: null, bonus: null, skuska: null },
  posledne: { otazka: null, bonus: null, skuska: null },
};
// Ensure mix structure via MestoMix.migrate
MestoMix.migrate(s);
assert.equal(LabRules.scienceAnswerCount(s.priebeh), 0);

const sciCounts = [];
const day = '2026-12-31';
for (let step = 0; step < 80 && sciCounts.length < 7; step++) {
  const opened = MestoMix.open(s, 'domy', s.priebeh.mix.feedback?.id ?? null, day);
  assert.equal(opened, true, `MestoMix.open failed at step ${step}`);
  const a = MestoMix.active(s);
  assert.ok(a, `MestoMix.active missing at step ${step}`);
  const q = MestoMix.question(s, a);
  const val = correctValueFor(q);
  const before = LabRules.scienceAnswerCount(s.priebeh);
  assert.equal(MestoMix.submit(s, 'domy', a.id, val, day), true, `submit failed at step ${step} (${a.subject})`);
  const after = LabRules.scienceAnswerCount(s.priebeh);
  if (['prirodoveda', 'fyzika', 'chemia'].includes(a.subject) && (a.kind === 'regular' || a.kind === 'bonus')) {
    sciCounts.push({ before, after, subject: a.subject, id: a.zadanie?.idOtazky, m: s.priebeh.lab?.m });
    assert.equal(after, before + 1, `A4 double-count detected on ${a.zadanie?.idOtazky}: ${before} -> ${after}`);
    assert.equal(s.priebeh.lab?.m, 1);
  }
}
assert.ok(sciCounts.length >= 6, `Expected at least 6 science answers, got ${sciCounts.length}`);
assert.deepEqual(sciCounts.slice(0, 6).map((x) => x.after), [1, 2, 3, 4, 5, 6]);
assert.ok(JSON.stringify(s.priebeh.lab).length <= 240);

// Legacy profile migration preserves prior unlocks without double-counting
const legacy = {
  prvyDom: null,
  postaveneDomy: ['06', '09'],
  vystavba: { steps: { domy: 8 } },
  kronika: { karty: [{ s: 'prirodoveda' }, { s: 'fyzika' }, { s: 'chemia' }], milniky: [], pokorene: [] },
  ucivo: { fyzika: { odznaky: ['sila'] } },
};
assert.equal(LabRules.scienceAnswerCount(legacy), 8, 'legacy readState stays 8');
assert.equal(legacy.lab, undefined, 'readState must stay non-mutating');
LabRules.migrateScienceCount(legacy);
legacy.kronika.karty.push({ s: 'fyzika' });
legacy.ucivo.fyzika.odznaky.push('energia');
LabRules.recordScienceAnswer(legacy);
assert.equal(LabRules.scienceAnswerCount(legacy), 9, 'legacy must step 8 -> 9, never double-count new card/badge');

// --- A5: Standalone cards across SK/2 + all 7 languages ---
for (const idx of [5, 27, 28, 37]) {
  const raw = rt.ctx.OTAZKY.slovencina.u2[idx];
  const [left, why] = raw.split('#');
  const parts = left.split('|');
  const prompt = parts[0].replace(/^\[[^\]]+\]\s*/, '');
  const answer = parts[1];
  assert.equal(MestoKronika.isStandaloneCard({ prompt, answer, why }), false, `SK u2/${idx} must NOT be standalone: ${prompt}`);
}

const MUST_REJECT = [
  { prompt: 'V ktorej skupine sú iba tvrdé spoluhlásky?', answer: 'd, t, n, l' },
  { prompt: 'Ktoré slová sú zoradené podľa abecedy?', answer: 'auto, dom, škola' },
  { prompt: 'Ktorý zápis slova pre chalúpku alebo izbu je správny?', answer: 'chyža' },
  { prompt: 'Ktoré písmeno označuje obojakú spoluhlásku?', answer: 'r' },
  { prompt: 'Ktoré slová patria k sebe?', answer: 'les, strom' },
  { prompt: 'Three cards show a matching pair. Which card does not belong?', answer: '★ ●' },
  { prompt: 'Which words are in alphabetical order?', answer: 'ant, bee, cat' },
  { prompt: 'In welcher Reihe stehen die Wörter richtig?', answer: 'a, b, c' },
  { prompt: 'На трёх карточках по два одинаковых знака. Какая карточка лишняя?', answer: '● ▲' },
  { prompt: '哪一组只用眼睛就能分辨？', answer: '颜色' },
  { prompt: 'どの組み合わせのカードで勝てる？', answer: '7と9' },
  { prompt: 'किस कार्ड पर तीनों निशान अलग हैं？', answer: '● ▲ ■' },
];
for (const item of MUST_REJECT) {
  assert.equal(MestoKronika.isStandaloneCard(item), false, `Must reject: ${item.prompt}`);
}

const MUST_ACCEPT = [
  { prompt: 'Ktorá planéta je najbližšie k Slnku?', answer: 'Merkúr' },
  { prompt: 'Koľko je 7 × 8?', answer: '56' },
  { prompt: 'Which planet is closest to the Sun?', answer: 'Mercury' },
  { prompt: 'Welche Hauptstadt hat Deutschland?', answer: 'Berlin' },
  { prompt: 'Какая планета ближе всего к Солнцу?', answer: 'Меркурий' },
  { prompt: '离太阳最近的行星是什么？', answer: '水星' },
  { prompt: '太陽にいちばん近い惑星は？', answer: '水星' },
  { prompt: 'सूर्य के सबसे नज़दीक कौन-सा ग्रह है?', answer: 'बुध' },
];
for (const item of MUST_ACCEPT) {
  assert.equal(MestoKronika.isStandaloneCard(item), true, `Must accept: ${item.prompt}`);
}

// Explicitly assert the 3 visual logic card-riddles are rejected in all 7 languages (P1-6)
const langs = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi'];
const logicIds = ['all-symbols-different', 'exactly-two-kinds', 'three-match-one-differs'];
let logicChecked = 0;

// Verify all 7 languages in garaz-kos retain > 50% standalone cards using real q.answers (T1)
const retention = {};
for (const lang of langs) {
  let total = 0, okCount = 0;
  const dir = `hra/garaz-kos/cells/${lang}`;
  for (const fn of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const c = JSON.parse(fs.readFileSync(`${dir}/${fn}`, 'utf8'));
    for (const q of c.items || []) {
      total++;
      const ans = Array.isArray(q.answers) && q.answers.length
        ? q.answers.join(' · ')
        : (q.answer || (Array.isArray(q.options) ? q.options[q.correct ?? 0] : ''));
      const accepted = MestoKronika.isStandaloneCard({ prompt: q.prompt, answer: ans, kind: q.kind, required: q.required });
      if (logicIds.some((lid) => String(q.id || '').includes(lid))) {
        logicChecked++;
        assert.equal(accepted, false, `${lang} logic card must be rejected: ${q.id} (${q.prompt})`);
      }
      if (accepted) okCount++;
    }
  }
  const pct = (100 * okCount) / total;
  assert.ok(pct >= 50, `${lang} standalone retention dropped below 50%: ${pct.toFixed(1)}%`);
  retention[lang] = `${okCount}/${total} (${pct.toFixed(1)}%)`;
}
assert.equal(logicChecked, langs.length * logicIds.length, `Expected ${langs.length * logicIds.length} logic cards checked, got ${logicChecked}`);

// Verify vyskusaj-rodica fails closed without MestoKronika
const vrCtx = vm.createContext({ globalThis: null, console });
vrCtx.globalThis = vrCtx;
vm.runInContext(read('hra/js/vyskusaj-rodica.js'), vrCtx);
const vrPool = vrCtx.MestoVyskusajRodica.poolFromState({
  priebeh: {
    kronika: {
      karty: [
        { id: '1', s: 'slovencina', q: 'Ktoré slová sú zoradené podľa abecedy?', a: 'auto, dom, škola' },
        { id: '2', s: 'matematika', q: 'Koľko je 2 + 2?', a: '4' },
      ],
      pokorene: [],
    },
  },
});
assert.equal(vrPool.length, 0, 'vyskusaj-rodica fallback must fail closed without MestoKronika');

// With MestoKronika loaded, real SK/2 leaky cards yield 0/3
const vrCtx2 = vm.createContext({ globalThis: null, console });
vrCtx2.globalThis = vrCtx2;
vm.runInContext(read('hra/js/kronika.js'), vrCtx2);
vm.runInContext(read('hra/js/vyskusaj-rodica.js'), vrCtx2);
const badPool = vrCtx2.MestoVyskusajRodica.poolFromState({
  priebeh: {
    kronika: {
      karty: [
        { id: 'slovencina/u2/5', s: 'slovencina', q: 'Ktoré slová sú zoradené podľa abecedy?', a: 'auto, dom, škola', w: 'abeceda' },
        { id: 'slovencina/u2/27', s: 'slovencina', q: 'V ktorej skupine sú iba tvrdé spoluhlásky?', a: 'd, t, n, l', w: 'tvrdé' },
        { id: 'slovencina/u2/28', s: 'slovencina', q: 'Ktoré písmeno označuje obojakú spoluhlásku?', a: 'r', w: 'obojaké' },
        { id: 'slovencina/u2/37', s: 'slovencina', q: 'Ktorý zápis slova pre chalúpku alebo izbu je správny?', a: 'chyža', w: 'y' },
      ],
      pokorene: [],
    },
  },
});
assert.equal(badPool.length, 0, 'SK/2 leaky cards must yield 0/3 in poolFromState');

console.log(`PASS tests/audit-f681355-pravidla.mjs (A4: ${sciCounts.slice(0, 6).map((x) => x.after).join('->')}, A5 retention: ${JSON.stringify(retention)})`);
