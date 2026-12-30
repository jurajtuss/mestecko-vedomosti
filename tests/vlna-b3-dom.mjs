import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const domRulesSrc = fs.readFileSync('hra/js/pravidla/dom.js', 'utf8');
const veciSrc = fs.readFileSync('hra/data/veci-l1.js', 'utf8');
const domConfigSrc = fs.readFileSync('hra/data/dom-config.js', 'utf8');
const interSrc = fs.readFileSync('hra/js/dom-interakcie.js', 'utf8');

const ctx = vm.createContext({
  console, Date, Math, Number, Object, Set, Map, Array, Boolean, String, JSON,
  vyberNahodne: (list, rand = Math.random) => list[Math.floor(rand() * list.length)],
});
vm.runInContext(veciSrc + '\n' + domConfigSrc + '\n' + domRulesSrc + '\n' + interSrc + '\n;this.HouseRules = HouseRules; this.MestoDomInterakcie = MestoDomInterakcie;', ctx);

const R = ctx.HouseRules;
const I = ctx.MestoDomInterakcie;

// 1. Activation gate stays intact
const locked = { dom06: { level: 1, activated: false, pets: [], firstPet: false }, veci: [] };
assert.equal(R.walkPet(locked), null);
assert.equal(R.setPetName(locked, 'psik', 'Rex'), null);
assert.equal(R.addTreatProgress(locked), false);
assert.equal(R.giveTreat(locked, 'psik'), null);
assert.equal(R.setWalkPet(locked, 'psik'), null);

// 2. Custom names, Unicode trim, 16-char cap, clear
const p = { dom06: { level: 1, activated: true, pets: ['psik', 'macka', 'papagaj'], firstPet: true }, veci: [], mince: 5000 };
assert.ok(R.setPetName(p, 'psik', '  Rex\u0007   Velky  '));
assert.equal(R.petName(p, 'psik'), 'Rex Velky');
assert.ok(R.setPetName(p, 'macka', '12345678901234567890'));
assert.equal(Array.from(R.petName(p, 'macka')).length, 16);
assert.ok(R.setPetName(p, 'psik', '   '));
assert.equal(R.petName(p, 'psik'), '');
assert.equal(R.setPetName(p, 'rybicky', 'Nemo'), null, 'Unowned pet cannot be named');

// Re-name psik for renovation persistence check
R.setPetName(p, 'psik', 'Rex');

// 3. Treats: +1 per 3 regular correct answers, capped at 15, zero decay
assert.equal(R.petTreats(p), 0);
assert.equal(R.petTreatStep(p), 0);
assert.equal(R.addTreatProgress(p), true);
assert.equal(R.petTreatStep(p), 1);
assert.equal(R.addTreatProgress(p), true);
assert.equal(R.petTreatStep(p), 2);
assert.equal(R.addTreatProgress(p), true);
assert.equal(R.petTreatStep(p), 0);
assert.equal(R.petTreats(p), 1);
assert.equal(R.giveTreat(p, 'psik') !== null, true);
assert.equal(R.petTreats(p), 0);
assert.equal(R.petCareCount(p, 'psik'), 1);
assert.equal(R.giveTreat(p, 'psik'), null, 'Cannot give treat at 0 treats');

for (let i = 0; i < 60; i++) R.addTreatProgress(p);
assert.equal(R.petTreats(p), R.MAX_TREATS, 'Treats capped at 15');

// 4. Island walk allowed ONLY for psik & macka (and only when owned)
assert.equal(R.setWalkPet(p, 'papagaj'), null);
assert.equal(R.setWalkPet(p, 'rybicky'), null);
assert.equal(R.setWalkPet(p, 'skrecok'), null);
assert.ok(R.setWalkPet(p, 'psik'));
assert.equal(R.walkPet(p), 'psik');
assert.ok(R.setWalkPet(p, 'macka'));
assert.equal(R.walkPet(p), 'macka');
assert.ok(R.setWalkPet(p, null));
assert.equal(R.walkPet(p), null);
assert.equal(R.setWalkPet(p, null), null);
assert.ok(R.setWalkPet(p, 'psik'));

// 5. Renovation L1 -> L5 preserves all pet care data
const allVeci = vm.runInContext('katalogVeciL1.map(x => x.id)', ctx);
for (let lv = 1; lv < 5; lv++) {
  p.veci = allVeci.slice(0, 31);
  p.mince = 5000;
  const res = R.renovate({ priebeh: p }, lv, vm.runInContext(`HOUSE_SETTINGS.renovation[${lv - 1}]`, ctx));
  assert.ok(res, `Renovation L${lv} -> L${lv + 1} should succeed`);
  assert.equal(R.home(p).level, lv + 1);
  assert.equal(R.petName(p, 'psik'), 'Rex');
  assert.equal(R.petTreats(p), R.MAX_TREATS);
  assert.equal(R.petCareCount(p, 'psik'), 1);
  assert.equal(R.walkPet(p), 'psik');
}

// 6. All 7 languages complete with zero EN/SK leaks
const LANGS = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi'];
const REQ = [
  'close', 'pianoIntro', 'pianoMelodiesLabel', 'pianoNoteLabel', 'pianoTeaser',
  'globeIntro', 'globeNext', 'globeGreeting', 'scopeIntro', 'recipesIntro',
  'recipeIngredients', 'recipeSteps', 'helpBaker',
  'petCareLabel', 'petPositiveHint', 'petNameLabel', 'petNamePlaceholder',
  'petSaveName', 'petNameSaved', 'petNameCleared', 'petTreatsLabel',
  'petTreatProgress', 'petGiveTreat', 'petNoTreats', 'petTrick',
  'petParrotSing', 'petWalkStart', 'petWalkStop', 'petWalkActive',
  'petWalkOnlyNote', 'parrotSongNote',
];
const PETS = ['rybicky', 'skrecok', 'macka', 'psik', 'papagaj'];
const en = I.textFor('en');
const sk = I.textFor('sk');
for (const code of LANGS) {
  const t = I.textFor(code);
  for (const k of REQ) assert.ok(typeof t[k] === 'string' && t[k].trim().length > 0, `Missing ${code}.${k}`);
  assert.equal(t.pianoMelodies.length, 3);
  assert.equal(t.recipes.length, 3);
  for (const itemId of I.INTERACTIVE_ITEMS) assert.ok(t.items[itemId]?.trim(), `Missing ${code}.items.${itemId}`);
  for (const pid of PETS) {
    assert.ok(t.pets[pid]?.trim(), `Missing ${code}.pets.${pid}`);
    assert.ok(t.petCareReactions[pid]?.trim(), `Missing ${code}.petCareReactions.${pid}`);
    assert.ok(t.petTreatReactions[pid]?.trim(), `Missing ${code}.petTreatReactions.${pid}`);
  }
  for (const cc of I.COUNTRY_CODES) {
    const pair = t.countries[cc];
    assert.ok(Array.isArray(pair) && pair[0] && pair[1], `Missing ${code}.countries.${cc}`);
  }
  for (const con of I.CONSTELLATIONS) {
    const pair = t.constellations[con.id];
    assert.ok(Array.isArray(pair) && pair[0] && pair[1], `Missing ${code}.constellations.${con.id}`);
  }
  if (code !== 'en') {
    assert.notEqual(t.items['obyvacka-08'], en.items['obyvacka-08'], `${code} piano leaked EN`);
    assert.notEqual(t.items['kuchyna-02'], en.items['kuchyna-02'], `${code} cookbook leaked EN`);
    assert.notEqual(t.petGiveTreat, en.petGiveTreat, `${code} petGiveTreat leaked EN`);
  }
  if (code !== 'sk') {
    assert.notEqual(t.items['detska-03'], sk.items['detska-03'], `${code} telescope leaked SK`);
    assert.notEqual(t.petGiveTreat, sk.petGiveTreat, `${code} petGiveTreat leaked SK`);
  }
}

console.log('VLNA-B3 DOM PRAVIDLA PASS');
