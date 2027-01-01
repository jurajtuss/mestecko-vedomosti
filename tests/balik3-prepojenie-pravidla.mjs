import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = {
  globalThis: null,
  console,
  Set,
  Map,
  Date,
  Math,
  JSON,
  Object,
  Array,
  Number,
  String,
  Boolean,
  RegExp,
  window: { addEventListener() {}, removeEventListener() {}, innerWidth: 390 },
  document: {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    createElement: () => ({}),
    body: { append() {} },
  },
  Event: class Event { constructor(t) { this.type = t; } },
};
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const rel of [
  '../hra/js/pravidla/zapis-ochrana.js',
  '../hra/js/pravidla/atelier.js',
  '../hra/js/atelier.js',
  '../hra/js/pravidla/laboratorium.js',
  '../hra/js/laboratorium.js',
  '../hra/js/kronika.js',
  '../hra/js/dom-interakcie.js',
  '../hra/js/ostrov-ulohy.js',
]) {
  vm.runInContext(fs.readFileSync(new URL(rel, import.meta.url), 'utf8'), ctx, { filename: rel });
}
const {
  AtelierRules,
  MestoAtelier,
  LabRules,
  MestoLaboratorium,
  MestoKronika,
  MestoDomInterakcie,
  MestoUlohyObyvatelov,
} = vm.runInContext(
  '({ AtelierRules, MestoAtelier, LabRules, MestoLaboratorium, MestoKronika, MestoDomInterakcie, MestoUlohyObyvatelov })',
  ctx
);

// Helper to verify non-leak across all 7 languages
const LANGS = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi'];

// 1. Gating before house 06 / story completion / dome tower 09
const day1 = { prvyDom: 3, mince: 100, hviezdy: 5 };
assert.equal(AtelierRules.hasBakerStoryDone(day1), false);
assert.equal(AtelierRules.saveBakerSign(day1, { shape: 'round', c1: 'gold', c2: 'coral', motif: 'bread' }), false);

const builtNoStory = { prvyDom: null, mince: 200, hviezdy: 10, postaveneDomy: ['06', '01', '09'], vystavba: { steps: { domy: 8 } } };
assert.equal(AtelierRules.hasBakerStoryDone(builtNoStory), false);
assert.equal(AtelierRules.saveBakerSign(builtNoStory, { shape: 'shield', c1: 'teal', c2: 'gold', motif: 'pretzel' }), false);
assert.equal(LabRules.hasBabkaStoryDone(builtNoStory), false);
assert.equal(LabRules.hasKapitanStoryDone(builtNoStory), false);
assert.equal(LabRules.saveGrandmaNote(builtNoStory, { herb: 'mint', mix: 'soda_lemon' }), false);
assert.equal(LabRules.saveCaptainLog(builtNoStory, { moonIdx: 4, planetId: 'saturn' }), false);

const storyNoDome = {
  prvyDom: null,
  postaveneDomy: ['06'],
  ulohyObyvatelov: { hotove: { babka: 1, kapitan: 1 } },
};
assert.equal(LabRules.hasBabkaStoryDone(storyNoDome), true);
assert.equal(LabRules.hasKapitanStoryDone(storyNoDome), true);
assert.equal(LabRules.saveGrandmaNote(storyNoDome, { herb: 'mint', mix: 'sugar' }), false, 'requires dome 09');
assert.equal(LabRules.saveCaptainLog(storyNoDome, { moonIdx: 4, planetId: 'mars' }), false, 'requires dome 09');

// 2. Legacy story recognition: boolean flag, kronika.milniky array, and legacy object map
assert.equal(AtelierRules.hasBakerStoryDone({ ulohyObyvatelov: { pekar: true } }), true);
assert.equal(AtelierRules.hasBakerStoryDone({ kronika: { milniky: [{ k: 'story:pekar', d: '2026-12-30' }] } }), true);
assert.equal(AtelierRules.hasBakerStoryDone({ kronika: { milniky: { 'story:pekar': true } } }), true);
assert.equal(LabRules.hasBabkaStoryDone({ ulohyObyvatelov: { babka: true } }), true);
assert.equal(LabRules.hasKapitanStoryDone({ kronika: { milniky: [{ k: 'story:kapitan', d: '2026-12-30' }] } }), true);
assert.equal(LabRules.hasKapitanStoryDone({ kronika: { milniky: { 'story:kapitan': true } } }), true);

// 3. Baker sign saves cleanly without touching crest, gallery, coins, or stars; b omitted when null
const pAt = {
  prvyDom: null,
  mince: 321,
  hviezdy: 17,
  postaveneDomy: ['06', '01'],
  ulohyObyvatelov: { hotove: { pekar: 1 } },
};
AtelierRules.saveCrest(pAt, { shape: 'diamond', pattern: 'quarters', c1: 'teal', c2: 'gold', sym: 'crown', border: 'double' });
AtelierRules.savePicture(pAt, { id: 'a1', sky: 'sunset', land: 'sea', motif: 'boat', extra: 'sun', c1: 'coral', c2: 'gold', frame: 'gold' }, true);
AtelierRules.savePicture(pAt, { id: 'a2', sky: 'night', land: 'mountains', motif: 'castle', extra: 'stars', c1: 'sky', c2: 'gold', frame: 'teal' }, true);
AtelierRules.savePicture(pAt, { id: 'a3', sky: 'dawn', land: 'meadow', motif: 'flower', extra: 'birds', c1: 'berry', c2: 'gold', frame: 'wood' }, true);
AtelierRules.recordChallengeWin(pAt, 'mix', 15);
const crestBefore = JSON.stringify(AtelierRules.readState(pAt).crest);
const galleryBefore = JSON.stringify(AtelierRules.readState(pAt).gallery);
assert.equal('b' in pAt.atelier, false, 'b must be omitted when bakerSign is unset');
const baseAtelierSize = JSON.stringify(pAt.atelier).length;
assert.ok(baseAtelierSize <= 350, `Expected atelier JSON without b <= 350 B, got ${baseAtelierSize} B`);

assert.equal(AtelierRules.saveBakerSign(pAt, { shape: 'banner', c1: 'coral', c2: 'gold', motif: 'croissant' }), true);
assert.equal(pAt.atelier.b, 'banner|coral|gold|croissant');
assert.deepEqual({ ...AtelierRules.readBakerSign(pAt) }, { shape: 'banner', c1: 'coral', c2: 'gold', motif: 'croissant' });
assert.equal(JSON.stringify(AtelierRules.readState(pAt).crest), crestBefore, 'crest must stay untouched');
assert.equal(JSON.stringify(AtelierRules.readState(pAt).gallery), galleryBefore, 'gallery must stay untouched');
assert.equal(pAt.mince, 321);
assert.equal(pAt.hviezdy, 17);

// Other Atelier saves must preserve bakerSign!
AtelierRules.saveCrest(pAt, { sym: 'star' });
AtelierRules.savePicture(pAt, { id: 'a1', sky: 'sunny' }, true);
AtelierRules.recordChallengeWin(pAt, 'temp', 4);
assert.deepEqual({ ...AtelierRules.readBakerSign(pAt) }, { shape: 'banner', c1: 'coral', c2: 'gold', motif: 'croissant' });
const bakerBytesAdded = JSON.stringify({ b: pAt.atelier.b }).length;

// Bad tokens ignored
assert.equal(AtelierRules.readBakerSign({ atelier: { b: 'bad|coral|gold|bread' } }), null);
assert.equal(AtelierRules.readBakerSign({ atelier: { b: 'round|coral|gold|pizza' } }), null);

// All 3 shapes × 5 motifs render valid SVG
for (const shape of AtelierRules.BAKER_SHAPES) {
  for (const m of AtelierRules.BAKER_MOTIFS) {
    const svg = AtelierRules.bakerSignSvg({ shape, c1: 'teal', c2: 'gold', motif: m.id }, 64);
    assert.ok(svg.includes('<svg') && svg.includes('</svg>') && svg.includes('clipPath'), `bad SVG ${shape}/${m.id}`);
  }
}

// 4. Lab grandmaNote & captainLog save cleanly, validate inputs, survive all Lab writes, and fit <= 240 B
const pLab = {
  prvyDom: null,
  mince: 400,
  hviezdy: 22,
  postaveneDomy: ['06', '01', '09'],
  vystavba: { steps: { domy: 8 } },
  ulohyObyvatelov: { hotove: { babka: 1, kapitan: 1 } },
};
assert.equal(LabRules.saveGrandmaNote(pLab, { herb: 'garlic', mix: 'soda_lemon' }), false);
assert.equal(LabRules.saveGrandmaNote(pLab, { herb: 'lavender', mix: 'coffee' }), false);
assert.equal(LabRules.saveCaptainLog(pLab, { moonIdx: 8, planetId: 'saturn' }), false);
assert.equal(LabRules.saveCaptainLog(pLab, { moonIdx: 4, planetId: 'pluto' }), false);
assert.equal(LabRules.saveCaptainLog(pLab, { moonIdx: '4', planetId: 'saturn' }), false);

assert.equal(LabRules.saveGrandmaNote(pLab, { herb: 'lavender', mix: 'soda_lemon' }), true);
assert.equal(LabRules.saveCaptainLog(pLab, { moonIdx: 4, planetId: 'saturn' }), true);
assert.equal(pLab.lab.g, 'lavender|soda_lemon');
assert.equal(pLab.lab.c, '4|saturn');
assert.equal(pLab.mince, 400);
assert.equal(pLab.hviezdy, 22);

// All other Lab mutations MUST preserve g & c
for (let bit = 0; bit < 12; bit++) LabRules.recordDiscovery(pLab, bit, '2027-01-01');
LabRules.recordScienceAnswer(pLab);
LabRules.migrateScienceCount(pLab);
LabRules.setLastTab(pLab, 'observatory');
assert.deepEqual({ ...LabRules.readGrandmaNote(pLab) }, { herb: 'lavender', mix: 'soda_lemon' });
assert.deepEqual({ ...LabRules.readCaptainLog(pLab) }, { moonIdx: 4, planetId: 'saturn' });
const labSize = JSON.stringify(pLab.lab).length;
assert.ok(labSize <= 240, `Expected compact lab JSON <= 240 B with all 12 bits + g + c, got ${labSize} B: ${JSON.stringify(pLab.lab)}`);
const labStoryBytesAdded = JSON.stringify({ g: pLab.lab.g, c: pLab.lab.c }).length;
assert.ok(bakerBytesAdded + labStoryBytesAdded <= 120, `Expected total new bytes <= 120 B, got ${bakerBytesAdded + labStoryBytesAdded}`);

// Unset g/c omitted from new lab record
const pLabEmpty = { prvyDom: null, postaveneDomy: ['06', '09'], vystavba: { steps: { domy: 8 } } };
LabRules.recordDiscovery(pLabEmpty, 0, '2027-01-01');
assert.equal('g' in pLabEmpty.lab, false);
assert.equal('c' in pLabEmpty.lab, false);

// 5. 6-profile isolation
const profiles = Array.from({ length: 6 }, () => ({
  prvyDom: null,
  postaveneDomy: ['06', '01', '09'],
  vystavba: { steps: { domy: 8 } },
  ulohyObyvatelov: { hotove: { pekar: 1, babka: 1, kapitan: 1 } },
}));
AtelierRules.saveBakerSign(profiles[0], { shape: 'round', c1: 'teal', c2: 'gold', motif: 'wheat' });
LabRules.saveGrandmaNote(profiles[1], { herb: 'rosemary', mix: 'oil_water' });
LabRules.saveCaptainLog(profiles[2], { moonIdx: 0, planetId: 'venus' });
for (let i = 0; i < 6; i++) {
  assert.equal(Boolean(AtelierRules.readBakerSign(profiles[i])), i === 0);
  assert.equal(Boolean(LabRules.readGrandmaNote(profiles[i])), i === 1);
  assert.equal(Boolean(LabRules.readCaptainLog(profiles[i])), i === 2);
}

// 6. Complete 7-language check with zero EN/SK leaks across all 5 modules
function checkKeys(name, mod, keys) {
  const en = mod.textFor('en');
  const sk = mod.textFor('sk');
  for (const lang of LANGS) {
    const t = mod.textFor(lang);
    for (const k of keys) {
      assert.ok(typeof t[k] === 'string' && t[k].trim().length > 0, `Missing ${name}.${lang}.${k}`);
      if (lang !== 'en' && lang !== 'sk') {
        assert.notEqual(t[k], en[k], `EN leak at ${name}.${lang}.${k}`);
        assert.notEqual(t[k], sk[k], `SK leak at ${name}.${lang}.${k}`);
      }
    }
  }
}

checkKeys('ulohy', MestoUlohyObyvatelov, [
  'pekarOpenAtelier', 'pekarEditAtelier', 'pekarSavedNote',
  'babkaOpenLab', 'babkaEditLab', 'babkaSavedNote', 'babkaLabTeaser',
  'kapitanOpenLab', 'kapitanEditLab', 'kapitanSavedNote', 'kapitanLabTeaser',
]);
checkKeys('atelier', MestoAtelier, [
  'bakerTab', 'bakerIntro', 'bakerTarget', 'saveBaker', 'savedBaker', 'bakerKronikaBtn', 'bakerMotifLabel',
]);
checkKeys('lab', MestoLaboratorium, [
  'saveErrTarget', 'babkaTitle', 'babkaIntro', 'babkaHerbLabel', 'babkaMixSummary', 'babkaSaveBtn', 'babkaSavedMsg', 'babkaTarget',
  'kapitanTitle', 'kapitanIntro', 'kapitanSummary', 'kapitanPlanetLabel', 'kapitanSaveBtn', 'kapitanSavedMsg', 'kapitanTarget', 'storyKronikaBtn',
]);
checkKeys('kronika', MestoKronika, [
  'storyBakerSignNote', 'storyBakerAddBtn', 'storyBabkaNote', 'storyBabkaAddBtn', 'storyKapitanNote', 'storyKapitanAddBtn', 'storyLabLocked',
]);
checkKeys('dom', MestoDomInterakcie, [
  'bakerSignTitle', 'bakerSignEditBtn', 'bakerSignCreateBtn',
  'babkaNoteTitle', 'babkaNoteBody', 'babkaNoteBtn',
  'captainLogTitle', 'captainLogBody', 'captainLogBtn', 'captainLogCreateBtn',
]);
for (const lang of LANGS) {
  const at = MestoAtelier.textFor(lang);
  const lt = MestoLaboratorium.textFor(lang);
  for (const m of AtelierRules.BAKER_MOTIFS) {
    assert.ok(at.bakerMotifs?.[m.id], `Missing bakerMotifs.${lang}.${m.id}`);
    if (lang !== 'en' && lang !== 'sk') assert.notEqual(at.bakerMotifs[m.id], MestoAtelier.textFor('en').bakerMotifs[m.id]);
  }
  for (const h of LabRules.HERB_KINDS) {
    assert.ok(lt.herbs?.[h.id], `Missing herbs.${lang}.${h.id}`);
    if (lang !== 'en' && lang !== 'sk') assert.notEqual(lt.herbs[h.id], MestoLaboratorium.textFor('en').herbs[h.id]);
  }
}

// 7. P1-1: direction-neutral babkaIntro across all 7 languages
const DIR_ABOVE_TOKENS = ['vyššie', 'above', 'oben', 'выше', '上面', '上の', 'ऊपर'];
for (const lang of LANGS) {
  const intro = MestoLaboratorium.textFor(lang).babkaIntro.toLowerCase();
  for (const tok of DIR_ABOVE_TOKENS) {
    assert.ok(!intro.includes(tok), `Directional token "${tok}" leaked into lab.${lang}.babkaIntro: ${intro}`);
  }
}

// 8. P2-2: MestoKronika supports legacy plain-object p.kronika.milniky
const legacyState = { priebeh: { kronika: { milniky: { 'story:pekar': true, '01': '2026-12-20' } } } };
const legacyTimeline = MestoKronika.buildTimeline(legacyState);
const pekarItem = legacyTimeline.find((x) => x.key === 'story:pekar');
const house01Item = legacyTimeline.find((x) => x.key === '01');
assert.ok(pekarItem && pekarItem.date === null, 'Legacy object-map story:pekar must appear with null date');
assert.ok(house01Item && house01Item.date === '2026-12-20', 'Legacy object-map 01 must preserve date');
assert.equal(MestoKronika.recordMilestone(legacyState.priebeh, 'story:babka', '2027-01-01'), true);
assert.ok(Array.isArray(legacyState.priebeh.kronika.milniky));
assert.ok(legacyState.priebeh.kronika.milniky.some((e) => e.k === 'story:pekar'));
assert.ok(legacyState.priebeh.kronika.milniky.some((e) => e.k === '01' && e.d === '2026-12-20'));
assert.ok(legacyState.priebeh.kronika.milniky.some((e) => e.k === 'story:babka' && e.d === '2027-01-01'));

console.log(`PASS tests/balik3-prepojenie-pravidla.mjs (atelier=${baseAtelierSize} B without b, lab=${labSize} B with all 12 bits+g+c, storyDelta=${bakerBytesAdded + labStoryBytesAdded} B, 7/7 langs OK, 6-profile isolation OK)`);
