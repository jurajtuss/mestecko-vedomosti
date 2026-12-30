import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('hra/js/ostrov-ulohy.js', 'utf8');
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
  miestnyDatum: () => '2026-07-14',
  pravidlaOdmenMatematiky: () => ({ stropMinci: 800, stropKrokov: 12 }),
});
vm.runInContext(src + '\n;this.MestoUlohyObyvatelov = MestoUlohyObyvatelov;', ctx);
const U = ctx.MestoUlohyObyvatelov;

assert.deepEqual([...U.ROLES], ['pekar', 'kapitan', 'babka', 'dievca']);
assert.equal(U.STEPS_PER_STORY, 3);
assert.equal(U.DECORATIONS, undefined, 'No plaza decorations should be exported in clean B1');
assert.equal(U.applyDecoration, undefined, 'No plaza decoration mutator should be exported in clean B1');

const baseHouse06 = {
  prvyDom: null,
  postaveneDomy: ['06'],
  mince: 100,
  denneOdmeny: { datum: '2026-07-14', mince: 0, kroky: 0 },
  vystavba: { levels: { '06': 1 }, land: [] },
};

// Unlock rules
assert.deepEqual([...U.availableRoles({ nastavenia: { vek: 7 }, priebeh: baseHouse06 }, '2026-07-14')], ['pekar']);

const withBell = {
  ...baseHouse06,
  postaveneDomy: ['06', '04'],
  vystavba: { levels: { '06': 1, '04': 1 }, land: [] },
};
assert.deepEqual([...U.availableRoles({ nastavenia: { vek: 7 }, priebeh: withBell }, '2026-07-14')], ['pekar', 'dievca']);

const fullTown = {
  ...baseHouse06,
  postaveneDomy: Array.from({ length: 16 }, (_, i) => String(i + 1).padStart(2, '0')),
  vystavba: {
    levels: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [String(i + 1).padStart(2, '0'), 1])),
    land: [{ id: 'pristav', progress: 12, paid: true }],
  },
};
assert.deepEqual([...U.availableRoles({ nastavenia: { vek: 10 }, priebeh: fullTown }, '2026-07-14')], ['pekar', 'kapitan', 'babka', 'dievca']);

// 0/3 -> 1/3 on day 1, persists across midnight to day 2 -> 2/3 -> 3/3
const s1 = U.applyCompletion(baseHouse06, 'pekar', 1, '2026-07-14');
assert.equal(s1.paid, 15);
assert.equal(s1.step, 1);
assert.equal(s1.completed, false);
assert.equal(U.stepOf(s1.priebeh, 'pekar', '2026-07-14'), 1);
assert.equal(U.hasCompletedToday(s1.priebeh, 'pekar', '2026-07-14'), false);
assert.equal(U.stepOf(s1.priebeh, 'pekar', '2026-07-15'), 1, 'Unfinished story must persist to next day');

const s2 = U.applyCompletion(s1.priebeh, 'pekar', 0.5, '2026-07-15');
assert.equal(s2.paid, 8);
assert.equal(s2.step, 2);
assert.equal(s2.completed, false);
assert.equal(s2.priebeh.mince, 123);

const s3 = U.applyCompletion(s2.priebeh, 'pekar', 1, '2026-07-15');
assert.equal(s3.paid, 15);
assert.equal(s3.step, 3);
assert.equal(s3.completed, true);
assert.equal(s3.priebeh.mince, 138);
assert.equal(U.hasCompletedToday(s3.priebeh, 'pekar', '2026-07-15'), true);
assert.equal(U.storyCount(s3.priebeh, 'pekar'), 1);
assert.equal(s3.priebeh.ulohyObyvatelov.postup, undefined, 'Empty postup should be cleaned up');
assert.equal(s3.priebeh.ulohyObyvatelov.vyzdoba, undefined, 'No vyzdoba should be written');
assert.equal(U.applyCompletion(s3.priebeh, 'pekar', 1, '2026-07-15'), null, 'No double completion same day');

// Next day preserves hotove while allowing a new story
const nextDay = U.applyCompletion(s3.priebeh, 'pekar', 1, '2026-07-16');
assert.equal(nextDay.step, 1);
assert.equal(U.storyCount(nextDay.priebeh, 'pekar'), 1);

// Daily cap 800 & clock rollback
const capHit = U.applyCompletion({
  ...baseHouse06,
  denneOdmeny: { datum: '2026-07-14', mince: 792, kroky: 0 },
}, 'pekar', 1, '2026-07-14');
assert.equal(capHit.paid, 8);
assert.equal(capHit.hitCap, true);

assert.equal(U.applyCompletion({
  ...baseHouse06,
  ulohyObyvatelov: { datum: '2099-01-01', pekar: true },
}, 'pekar', 1, '2026-07-14'), null);

// 7-language completeness check (no missing keys, no EN leak outside en, no plaza decor strings)
const langs = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi'];
const enT = U.textFor('en');
for (const lang of langs) {
  const t = U.textFor(lang);
  assert.equal(t.decorNames, undefined, `${lang}.decorNames removed`);
  for (const role of U.ROLES) {
    for (const k of ['Name', 'Title', 'Intro', 'Done']) {
      const val = t[role + k];
      assert.ok(typeof val === 'string' && val.trim().length >= (k === 'Name' ? 2 : 3), `${lang}.${role}${k}`);
      if (lang !== 'en') assert.notEqual(val, enT[role + k], `EN leak in ${lang}.${role}${k}`);
    }
  }
}

console.log('VLNA-B1 PRAVIDLA PASS');
