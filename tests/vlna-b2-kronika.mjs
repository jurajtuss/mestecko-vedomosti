import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('hra/js/kronika.js', 'utf8');
const ctx = vm.createContext({
  console,
  Date,
  Math,
  Number,
  Object,
  Set,
  Map,
  Array,
  Boolean,
  String,
  JSON,
  miestnyDatum: () => '2026-07-14',
});
vm.runInContext(src + '\n;this.MestoKronika = MestoKronika;', ctx);
const K = ctx.MestoKronika;

assert.equal(K.MAX_MILESTONES, 80);
assert.equal(K.MAX_CONQUERED, 30);
assert.equal(K.MAX_CARDS, 48);

// 1. Unlock rules
assert.equal(K.isUnlocked({ prvyDom: 5, postaveneDomy: [] }), false);
assert.equal(K.isUnlocked({ prvyDom: 9, postaveneDomy: ['01'] }), false);
assert.equal(K.isUnlocked({ prvyDom: null, postaveneDomy: ['06'] }), false);
assert.equal(K.isUnlocked({ prvyDom: null, postaveneDomy: ['06', '01'] }), true);
assert.equal(K.isUnlocked({ priebeh: { prvyDom: null, vystavba: { steps: { domy: 1 } } } }), true);
assert.equal(K.isUnlocked({ postaveneDomy: ['06', '01'] }), true, 'scena.js current snapshot must work');

// 2. Retroactive timeline for legacy v7 save without priebeh.kronika (zero fake dates)
const legacySave = {
  nastavenia: { jazyk: 'sk', jazykRozhrania: 'sk', vek: 9 },
  priebeh: {
    prvyDom: null,
    hviezdy: 85,
    postaveneDomy: ['06', '01', '04', '10'],
    vystavba: {
      steps: { domy: 10, tovarne: 3, stadion: 5, auto: 2, draha: 10 },
      district: { sever: 2 },
      levels: { F1: 2 },
      land: [{ id: 'pristav', progress: 12, paid: true }, { id: 'breh', progress: 4, paid: true }],
      tasks: { fixes: 7, badges: ['matematika/1', 'logika/1'] },
    },
    ulohyObyvatelov: { hotove: { pekar: 2 } },
  },
};
const legacyKeys = K.buildTimeline(legacySave);
for (const expected of ['06', '01', 'F1', '04', 'STD', 'GAR', 'TR', '10', 'land:pristav', 'upg:sever:2', 'upg:F1:2', 'story:pekar']) {
  assert.ok(legacyKeys.some((e) => e.key === expected), `Missing legacy milestone: ${expected}`);
}
assert.equal(legacyKeys.some((e) => e.key === 'land:breh'), false, 'Unfinished plot must not appear as completed milestone');
assert.ok(legacyKeys.every((e) => e.legacy === true && e.date === null), 'Legacy milestones must never fabricate fake dates');
const summary = K.summaryCounts(legacySave);
assert.equal(summary.houses, 4);
assert.equal(summary.stars, 85);
assert.equal(summary.fixes, 7);
assert.equal(summary.badges, 2);
assert.equal(summary.conquered, 0);
assert.equal(summary.cards, 0);

// 3. Record answers, dedupe, trim, caps, milestones and earliest date preservation
const p = { prvyDom: null, postaveneDomy: ['06', '01'] };
const longText = 'x '.repeat(140).trim();
assert.equal(K.recordAnswer(p, {
  id: 'mat-1',
  subject: 'matematika',
  prompt: longText,
  answer: 'a'.repeat(120),
  why: 'w '.repeat(150).trim(),
  lang: 'sk',
  day: '2026-07-14',
  fixed: true,
  result: { nastahovanie: true, dom: '01', stavba: { id: 'F1', faza: 3, celkom: 3 }, parcelaHotovo: true, parcela: 'breh' },
}), true);

// A1: overlong prompt/answer must NOT enter karty or pokorene, while milestones above still record
assert.equal(p.kronika.karty.length, 0);
assert.equal(p.kronika.pokorene.length, 0);

// Complete standalone card with overlong explanation IS stored with why trimmed <= 200 chars
assert.equal(K.recordAnswer(p, {
  id: 'mat-1b',
  subject: 'matematika',
  prompt: 'Koľko je 7 × 8?',
  answer: '56',
  why: 'w '.repeat(150).trim(),
  lang: 'sk',
  day: '2026-07-14',
  fixed: true,
}), true);
assert.equal(p.kronika.karty.length, 1);
assert.equal(p.kronika.pokorene.length, 1);
assert.equal(p.kronika.karty[0].q, 'Koľko je 7 × 8?');
assert.equal(p.kronika.karty[0].a, '56');
assert.ok(p.kronika.karty[0].w.length <= 200 && p.kronika.karty[0].w.endsWith('…'));

// Duplicate milestone preserves earliest date
assert.equal(K.recordMilestone(p, '01', '2026-08-01'), false);
assert.equal(p.kronika.milniky.find((e) => e.k === '01').d, '2026-07-14');

// Upgrade milestone & unfinished building ignored
K.recordAnswer(p, {
  id: 'mat-2', subject: 'logika', prompt: 'Q2', answer: 'A2', why: 'W2', lang: 'sk', day: '2026-07-15',
  result: {
    stavba: { id: 'F2', faza: 1, celkom: 3 },
  },
});
assert.equal(p.kronika.milniky.some((e) => e.k === 'F2'), false, 'Unfinished facility must not create milestone');
K.recordAnswer(p, {
  id: 'mat-3', subject: 'logika', prompt: 'Q3', answer: 'A3', why: 'W3', lang: 'sk', day: '2026-07-16',
  result: {
    stavba: { id: '01', faza: 10, celkom: 10, prestavba: { district: 'sever', from: 1, to: 2, hotovo: true } },
  },
});
assert.ok(p.kronika.milniky.some((e) => e.k === 'upg:sever:2' && e.d === '2026-07-16'));

// Caps & dedup (newest first)
for (let i = 0; i < 60; i++) {
  K.recordAnswer(p, {
    id: `q-${i}`, subject: 'matematika', prompt: `P${i}`, answer: `A${i}`, why: `W${i}`,
    lang: 'sk', day: '2026-07-17', fixed: i < 45,
  });
}
assert.equal(p.kronika.karty.length, 48);
assert.equal(p.kronika.karty[0].id, 'q-59');
assert.equal(p.kronika.pokorene.length, 30);
assert.equal(p.kronika.pokorene[0].id, 'q-44');
// Re-answering q-0 moves it to the top without growing past cap
K.recordAnswer(p, { id: 'q-0', subject: 'matematika', prompt: 'P0-new', answer: 'A0', why: 'W0', lang: 'sk', day: '2026-07-18', fixed: true });
assert.equal(p.kronika.karty.length, 48);
assert.equal(p.kronika.karty[0].id, 'q-0');
assert.equal(p.kronika.pokorene.length, 30);
assert.equal(p.kronika.pokorene[0].id, 'q-0');

// Ensure pure JSON with no undefined / NaN
const roundtrip = JSON.parse(JSON.stringify(p));
assert.equal(JSON.stringify(roundtrip.kronika), JSON.stringify(p.kronika));

// 4. All 7 languages complete with zero EN/SK leaks
const LANGS = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi'];
const REQUIRED_KEYS = [
  'title', 'mapTitle', 'openBtn', 'bannerSub', 'close', 'back',
  'tabTimeline', 'tabConquered', 'tabKnowledge',
  'statHouses', 'statStars', 'statFixes', 'statBadges',
  'timelineIntro', 'timelineEmpty', 'legacyTag',
  'conqueredIntro', 'conqueredFixesNote', 'conqueredEmpty',
  'knowledgeIntro', 'knowledgeEmpty', 'filterAll',
  'quizToggleOn', 'quizToggleOff', 'quizHint',
  'revealBtn', 'hideBtn', 'answerLabel', 'whyLabel',
  'upgTitle', 'upgDesc',
];
const SUBJECTS = ['matematika', 'slovencina', 'anglictina', 'prirodoveda', 'fyzika', 'chemia', 'logika'];
const MS_KEYS = [
  '06', '01', '04', '10', '20', '30', 'F1', 'F2', 'F3', 'F4', 'STD', 'GAR', 'TR',
  'P1', 'P2', 'P3', 'land:breh', 'land:pristav', 'land:okruh', 'land:trening',
  'story:pekar', 'story:kapitan', 'story:babka', 'story:dievca', 'art:crest', 'lab:first',
];
const en = K.textFor('en');
const sk = K.textFor('sk');
for (const code of LANGS) {
  const t = K.textFor(code);
  for (const k of REQUIRED_KEYS) {
    assert.ok(typeof t[k] === 'string' && t[k].trim().length > 0, `Missing ${code}.${k}`);
  }
  for (const s of SUBJECTS) {
    assert.ok(typeof t.subjects?.[s] === 'string' && t.subjects[s].trim().length > 0, `Missing ${code}.subjects.${s}`);
  }
  for (const mk of MS_KEYS) {
    const pair = t.milestones?.[mk];
    assert.ok(Array.isArray(pair) && pair.length === 2 && pair[0] && pair[1], `Missing ${code}.milestones.${mk}`);
  }
  if (code !== 'en') {
    assert.notEqual(t.title, en.title, `${code}.title leaked EN`);
    assert.notEqual(t.mapTitle, en.mapTitle, `${code}.mapTitle leaked EN`);
    assert.notEqual(t.openBtn, en.openBtn, `${code}.openBtn leaked EN`);
    assert.notEqual(t.tabTimeline, en.tabTimeline, `${code}.tabTimeline leaked EN`);
    assert.notEqual(t.tabConquered, en.tabConquered, `${code}.tabConquered leaked EN`);
    assert.notEqual(t.tabKnowledge, en.tabKnowledge, `${code}.tabKnowledge leaked EN`);
    assert.notEqual(t.subjects.matematika, en.subjects.matematika, `${code}.subjects.matematika leaked EN`);
    assert.notEqual(t.subjects.slovencina, en.subjects.slovencina, `${code}.subjects.slovencina leaked EN`);
  }
  if (code !== 'sk') {
    assert.notEqual(t.title, sk.title, `${code}.title leaked SK`);
    assert.notEqual(t.mapTitle, sk.mapTitle, `${code}.mapTitle leaked SK`);
  }
}

console.log('VLNA-B2 KRONIKA PRAVIDLA PASS');
