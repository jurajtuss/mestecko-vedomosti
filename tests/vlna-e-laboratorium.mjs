import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { globalThis: null, console };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../hra/js/pravidla/laboratorium.js', import.meta.url), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(new URL('../hra/js/laboratorium.js', import.meta.url), 'utf8'), ctx);
const { LabRules, MestoLaboratorium } = ctx;

// 1. 1.B Unlock gating strictly after dome tower 09
assert.equal(LabRules.isUnlocked({ prvyDom: 4, postaveneDomy: ['06', '09'] }), false);
assert.equal(LabRules.isUnlocked({ prvyDom: null, postaveneDomy: ['06', '01', '02', '03', '04', '05', '07', '08'] }), false);
assert.equal(LabRules.isUnlocked({ prvyDom: null, vystavba: { steps: { domy: 7 } } }), false);
assert.equal(LabRules.housesUntilDome({ prvyDom: null, vystavba: { steps: { domy: 7 } } }), 1);
assert.equal(LabRules.isUnlocked({ prvyDom: null, vystavba: { steps: { domy: 8 } } }), true);
assert.equal(LabRules.isUnlocked({ prvyDom: null, postaveneDomy: ['06', '09'] }), true);
assert.equal(LabRules.isUnlocked({ prvyDom: null, vystavba: { levels: { '09': 1 } } }), true);
assert.equal(LabRules.isUnlocked({ prvyDom: null, mesto: { postaveneObjekty: ['09'] } }), true);
assert.equal(LabRules.isUnlocked({ prvyDom: null, mesto: { urovneObjektov: { '09': 2 } } }), true);
assert.equal(LabRules.housesUntilDome({ prvyDom: null, postaveneDomy: ['06', '09'] }), 0);

// 2. Non-mutating readState & legacy science count
const legacy = {
  prvyDom: null,
  mince: 200,
  hviezdy: 10,
  postaveneDomy: ['06', '09'],
  kronika: {
    karty: [
      { s: 'prirodoveda' },
      { s: 'fyzika' },
      { s: 'chemia' },
      { s: 'matematika' },
    ],
  },
  ucivo: { fyzika: { odznaky: ['sila'] } },
  vystavba: { tasks: { chemistry: 2 }, steps: { domy: 8 } },
};
const r0 = LabRules.readState(legacy);
assert.equal(legacy.lab, undefined, 'readState must never mutate save');
assert.equal(r0.scienceTotal, 8, '3 kronika sci cards + 1*5 physics badge = 8');
assert.ok(r0.unlockedIds.includes('cir_closed') && r0.unlockedIds.includes('obs_gas'));
assert.ok(!r0.unlockedIds.includes('sea_daylen'));

// 3. Science answer counting works even before 09 is built
const early = { prvyDom: null, postaveneDomy: ['06', '01'], vystavba: { steps: { domy: 1 } } };
assert.equal(LabRules.isUnlocked(early), false);
assert.equal(LabRules.recordScienceAnswer(early), true);
assert.equal(LabRules.recordScienceAnswer(early), true);
assert.equal(LabRules.scienceAnswerCount(early), 2);
assert.equal(LabRules.recordDiscovery(early, 'cir_closed').saved, false, 'lab hypothesis blocked before 09');

// 4. Circuit physics model
const c1 = LabRules.evaluateCircuit({ closed: true, mode: 'single', material: 'copper' });
assert.equal(c1.lit, true);
assert.equal(c1.brightness, 1);
assert.equal(c1.bulbsLit, 1);

const cOpen = LabRules.evaluateCircuit({ closed: false, mode: 'single', material: 'copper' });
assert.equal(cOpen.lit, false);
assert.equal(cOpen.brightness, 0);

const cWood = LabRules.evaluateCircuit({ closed: true, mode: 'single', material: 'wood' });
assert.equal(cWood.lit, false);
assert.equal(cWood.conductor, false);

const cRubber = LabRules.evaluateCircuit({ closed: true, mode: 'parallel', material: 'rubber' });
const cPlastic = LabRules.evaluateCircuit({ closed: true, mode: 'parallel', material: 'plastic' });
assert.equal(cRubber.lit, false);
assert.equal(cPlastic.lit, false);

const cSeries = LabRules.evaluateCircuit({ closed: true, mode: 'series', material: 'copper' });
const cParallel = LabRules.evaluateCircuit({ closed: true, mode: 'parallel', material: 'copper' });
assert.ok(cParallel.brightness > cSeries.brightness, 'parallel bulbs shine brighter than series');
assert.equal(cSeries.bulbsLit, 2);
assert.equal(cParallel.bulbsLit, 2);
for (const m of ['copper', 'iron', 'graphite']) {
  assert.equal(LabRules.evaluateCircuit({ closed: true, mode: 'single', material: m }).conductor, true);
}

// 5. Density & floating + kitchen mixtures
assert.equal(LabRules.evaluateDensity({ liquid: 'fresh', object: 'egg' }).floats, false);
assert.equal(LabRules.evaluateDensity({ liquid: 'salt', object: 'egg' }).floats, true);
assert.equal(LabRules.evaluateDensity({ liquid: 'fresh', object: 'ice' }).floats, true);
assert.equal(LabRules.evaluateDensity({ liquid: 'oil', object: 'ice' }).floats, false);
for (const liq of ['fresh', 'salt', 'oil']) {
  assert.equal(LabRules.evaluateDensity({ liquid: liq, object: 'iron' }).floats, false);
  assert.equal(LabRules.evaluateDensity({ liquid: liq, object: 'cork' }).floats, true);
}
assert.equal(LabRules.MIXTURES.length, 3);

// 6. Observatory models (planets, moon phases, seasons & day/night)
assert.equal(LabRules.PLANETS.length, 8);
assert.equal(LabRules.MOON_PHASES.length, 8);
assert.equal(LabRules.SEASONS.length, 4);
assert.equal(LabRules.DAY_SLOTS.length, 4);
const summer = LabRules.SEASONS.find((s) => s.id === 'summer');
const winter = LabRules.SEASONS.find((s) => s.id === 'winter');
const spring = LabRules.SEASONS.find((s) => s.id === 'spring');
assert.equal(summer.tiltSun, 23.5);
assert.equal(winter.tiltSun, -23.5);
assert.equal(summer.dayH, 16);
assert.equal(winter.dayH, 8);
assert.equal(spring.dayH, 12);

// 7. All 5 SVG builders produce clean inline SVGs
for (const svg of [
  LabRules.circuitSvg(cParallel),
  LabRules.circuitSvg(cOpen),
  LabRules.beakerSvg({ mode: 'density', densityRes: LabRules.evaluateDensity({ liquid: 'salt', object: 'egg' }) }),
  LabRules.beakerSvg({ mode: 'mixtures', mixtureId: 'soda_lemon', mixed: true }),
  LabRules.solarSystemSvg('saturn'),
  LabRules.moonPhaseSvg(4),
  LabRules.moonPhaseSvg(1),
  LabRules.moonPhaseSvg(6),
  LabRules.seasonsEarthSvg('summer', 'noon'),
  LabRules.seasonsEarthSvg('winter', 'midnight'),
]) {
  assert.ok(svg.includes('<svg') && svg.includes('</svg>'), 'Invalid SVG output');
}

// 8. Discovery recording, lab:first ONCE, zero coin/star change, compact JSON <= 240 B, profile isolation
const pA = { prvyDom: null, mince: 300, hviezdy: 15, postaveneDomy: ['06', '09'], vystavba: { steps: { domy: 8 } } };
const firstRes = LabRules.recordDiscovery(pA, 'cir_closed', '2026-12-31');
assert.equal(firstRes.saved, true);
assert.equal(firstRes.newlyUnlocked, true);
assert.equal(firstRes.milestoneAdded, true);
assert.equal(pA.mince, 300, 'lab must cost/give 0 coins');
assert.equal(pA.hviezdy, 15, 'lab must not alter stars');
assert.ok(Array.isArray(pA.kronika?.milniky));
assert.equal(pA.kronika.milniky.filter((e) => e && e.k === 'lab:first').length, 1);

// Even if milniky gets cleared/trimmed, lab.first === 1 prevents re-adding
pA.kronika.milniky = [];
const secondRes = LabRules.recordDiscovery(pA, 'cir_conductor', '2026-12-31');
assert.equal(secondRes.newlyUnlocked, true);
assert.equal(secondRes.milestoneAdded, false);
assert.equal(pA.kronika.milniky.length, 0);

// Set all 12 bits and verify JSON <= 240 B
for (let bit = 0; bit < 12; bit++) LabRules.recordDiscovery(pA, bit, '2026-12-31');
assert.equal(LabRules.readState(pA).unlockedCount, 12);
LabRules.setLastTab(pA, 'observatory');
const jsonSize = JSON.stringify(pA.lab).length;
assert.ok(jsonSize <= 240, `Expected compact lab JSON <= 240 B, got ${jsonSize} B: ${JSON.stringify(pA.lab)}`);

// Isolation across 6 profiles
const profiles = Array.from({ length: 6 }, (_, i) => ({
  prvyDom: null,
  postaveneDomy: ['06', '09'],
  vystavba: { steps: { domy: 8 } },
  lab: i === 0 ? JSON.parse(JSON.stringify(pA.lab)) : undefined,
}));
LabRules.recordDiscovery(profiles[1], 3, '2026-12-31');
assert.equal(LabRules.readState(profiles[0]).d, 4095);
assert.equal(LabRules.readState(profiles[1]).d, 8);
assert.equal(LabRules.readState(profiles[2]).d, 0);

// 9. Complete 7-language check with zero EN/SK leaks
const LANGS = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi'];
const en = MestoLaboratorium.textFor('en');
const sk = MestoLaboratorium.textFor('sk');
const DISC_IDS = LabRules.DISCOVERIES.map((d) => d.id);
for (const code of LANGS) {
  const t = MestoLaboratorium.textFor(code);
  for (const k of ['title', 'mapTitle', 'openBtn', 'bannerSub', 'close', 'back', 'saveErr', 'retryBtn', 'cancelRetry', 'whyLabel', 'hypTitle', 'hypDone', 'hypOk', 'hypNo', 'hypSaveFail', 'alreadyDiscovered', 'firstMilestone', 'bookIntro', 'bookStat', 'srcLab', 'srcSchool', 'lockedHint', 'tryExpBtn', 'dayLenInfo']) {
    assert.ok(typeof t[k] === 'string' && t[k].trim().length > 0, `Missing ${code}.${k}`);
  }
  assert.equal(t.moonPhases.length, 8, `${code}.moonPhases`);
  for (const dId of DISC_IDS) {
    assert.equal(t.disc[dId]?.length, 3, `Missing ${code}.disc.${dId}`);
    assert.equal(t.hyps[dId]?.length, 2, `Missing ${code}.hyps.${dId}`);
    assert.equal(t.hyps[dId][1]?.length, 3, `Missing ${code}.hyps.${dId} options`);
  }
  if (code !== 'en' && code !== 'sk') {
    assert.notEqual(t.title, en.title, `${code}.title leaked EN`);
    assert.notEqual(t.title, sk.title, `${code}.title leaked SK`);
    assert.notEqual(t.mapTitle, en.mapTitle, `${code}.mapTitle leaked EN`);
    assert.notEqual(t.openBtn, en.openBtn, `${code}.openBtn leaked EN`);
    assert.notEqual(t.tabs.observatory, en.tabs.observatory, `${code}.tabs.observatory leaked EN`);
    assert.notEqual(t.seasons.summer, en.seasons.summer, `${code}.seasons.summer leaked EN`);
    assert.notEqual(t.disc.sea_tilt[0], en.disc.sea_tilt[0], `${code}.disc.sea_tilt leaked EN`);
  }
}

console.log(`PASS tests/vlna-e-laboratorium.mjs (1.B gating, 12 discoveries, 5 SVGs, 7 langs, compact JSON=${jsonSize} B)`);
