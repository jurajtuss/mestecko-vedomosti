import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { globalThis: null, console };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../hra/js/pravidla/atelier.js', import.meta.url), 'utf8'), ctx);
const { AtelierRules } = ctx;

// 1. Access gating & house 26 unlock
assert.equal(AtelierRules.hasEarlyAccess({ prvyDom: 4 }), false);
assert.equal(AtelierRules.hasEarlyAccess({ prvyDom: null }), true);
assert.equal(AtelierRules.hasArtHouse({ prvyDom: null, postaveneDomy: ['06', '01', '02'] }), false);
assert.equal(AtelierRules.hasArtHouse({ prvyDom: null, postaveneDomy: ['06', '26'] }), true);
assert.equal(AtelierRules.hasArtHouse({ prvyDom: null, vystavba: { levels: { '26': 1 } } }), true);
assert.equal(AtelierRules.hasArtHouse({ prvyDom: null, vystavba: { steps: { domy: 25 } } }), true);
assert.equal(AtelierRules.hasArtHouse({ prvyDom: null, vystavba: { steps: { domy: 24 } } }), false);
assert.equal(AtelierRules.hasArtHouse({ prvyDom: null, mesto: { postaveneObjekty: ['26'] } }), true);
assert.equal(AtelierRules.hasArtHouse({ prvyDom: null, mesto: { urovneObjektov: { '26': 1 } } }), true);

// 2. Non-mutating readState on legacy v7 profile
const legacy = { prvyDom: null, mince: 120, hviezdy: 8, postaveneDomy: ['06', '01'] };
const r0 = AtelierRules.readState(legacy);
assert.equal(r0.crestSaved, false);
assert.equal(r0.hangInHome, false);
assert.equal(r0.gallery.length, 1);
assert.equal(r0.tier, 1);
assert.equal(legacy.atelier, undefined, 'readState must never mutate save');
assert.equal(AtelierRules.activeIslandCrest(legacy), null);
assert.equal(AtelierRules.homePictureSignature(legacy), 'empty');

// 3. Tier unlocking without coins
assert.equal(AtelierRules.unlockTier(legacy), 1);
assert.equal(AtelierRules.allowed(AtelierRules.SYMBOLS, 1).length, 6);
assert.equal(AtelierRules.allowed(AtelierRules.SYMBOLS, 2).length, 9);
assert.equal(AtelierRules.allowed(AtelierRules.SYMBOLS, 3).length, 12);

// Saving locked tier-3 option at tier 1 clamps safely
const p1 = { prvyDom: null, mince: 100, hviezdy: 5, postaveneDomy: ['06', '01'] };
assert.equal(AtelierRules.saveCrest(p1, { shape: 'round', pattern: 'chevron', c1: 'royal', c2: 'gold', sym: 'rocket', border: 'double' }), true);
const s1 = AtelierRules.readState(p1);
assert.equal(s1.crestSaved, true);
assert.equal(s1.crest.shape, 'round');
assert.equal(s1.crest.pattern, 'stripe_v', 'tier-2 pattern clamped at tier 1');
assert.equal(s1.crest.sym, 'star', 'tier-3 symbol clamped at tier 1');
assert.equal(p1.mince, 100, 'saving crest must cost 0 coins');
assert.ok(Array.isArray(p1.kronika?.milniky) && p1.kronika.milniky.some((e) => e && e.k === 'art:crest'), 'saving crest records art:crest milestone');
assert.ok(AtelierRules.activeIslandCrest(p1) !== null);
assert.ok(AtelierRules.crestSignature(p1).startsWith('round:stripe_v:'));

// 4. Zero-penalty challenges unlock tier 2 (2 wins) and tier 3 (5 wins)
const coinsBefore = p1.mince;
const starsBefore = p1.hviezdy;
let res = AtelierRules.recordChallengeWin(p1, 'mix');
assert.equal(res.tier, 1);
res = AtelierRules.recordChallengeWin(p1, 'temp');
assert.equal(res.tier, 2);
assert.equal(res.leveledUp, true);
assert.equal(p1.mince, coinsBefore, 'challenges must not alter coins');
assert.equal(p1.hviezdy, starsBefore, 'challenges must not alter stars');
AtelierRules.recordChallengeWin(p1, 'symmetry');
AtelierRules.recordChallengeWin(p1, 'pattern');
res = AtelierRules.recordChallengeWin(p1, 'mix');
assert.equal(res.tier, 3);
assert.equal(res.leveledUp, true);

// Now tier-3 options are allowed
AtelierRules.saveCrest(p1, { shape: 'diamond', pattern: 'quarters', c1: 'plum', c2: 'ivory', sym: 'owl', border: 'double' });
assert.equal(AtelierRules.readState(p1).crest.sym, 'owl');
assert.equal(AtelierRules.readState(p1).crest.c1, 'plum');

// 5. Gallery up to 3 pictures + hang/take down + compact JSON <= 350 B
AtelierRules.savePicture(p1, { id: 'a1', sky: 'sunset', land: 'sea', motif: 'boat', extra: 'birds', c1: 'coral', c2: 'gold', frame: 'gold' }, true);
AtelierRules.savePicture(p1, { id: 'a2', sky: 'night', land: 'mountains', motif: 'planet', extra: 'stars', c1: 'royal', c2: 'ivory', frame: 'royal' }, true);
AtelierRules.savePicture(p1, { id: 'a3', sky: 'dawn', land: 'meadow', motif: 'rainbow', extra: 'butterflies', c1: 'berry', c2: 'mint', frame: 'carved' }, true);
assert.equal(AtelierRules.readState(p1).gallery.length, 3);
assert.equal(AtelierRules.readState(p1).activeArtId, 'a3');
assert.ok(AtelierRules.homePictureSignature(p1).startsWith('a3:dawn:meadow:rainbow'));

const size = JSON.stringify(p1.atelier).length;
assert.ok(size <= 350, `Expected compact atelier JSON <= 350 B, got ${size} B: ${JSON.stringify(p1.atelier)}`);

AtelierRules.setHangInHome(p1, false);
assert.equal(AtelierRules.homePictureSignature(p1), 'empty');
AtelierRules.setHangInHome(p1, true);
assert.ok(AtelierRules.homePictureSignature(p1).startsWith('a3:'));

// 6. SVG outputs & 16 challenges valid
const cSvg = AtelierRules.crestSvg(AtelierRules.readState(p1).crest, 120);
assert.ok(cSvg.includes('<svg') && cSvg.includes('</svg>') && cSvg.includes('clipPath'));
const pSvg = AtelierRules.pictureSvg(AtelierRules.activePicture(p1), 240, 180);
assert.ok(pSvg.includes('<svg') && pSvg.includes('</svg>') && pSvg.includes('linearGradient'));
assert.equal(AtelierRules.CHALLENGES.length, 16);
for (const ch of AtelierRules.CHALLENGES) {
  assert.ok(['mix', 'temp', 'symmetry', 'pattern'].includes(ch.type));
  assert.equal(ch.options.length, 3);
  assert.ok(ch.correct >= 0 && ch.correct < 3);
}

// 7. Blocked before house 06 finishes
const locked = { prvyDom: 3 };
assert.equal(AtelierRules.saveCrest(locked, { sym: 'star' }), false);
assert.equal(AtelierRules.savePicture(locked, { id: 'a1' }, true), false);
assert.equal(AtelierRules.recordChallengeWin(locked, 'mix').saved, false);

// 8. A7: Decoupled challenge cursor (c) & legacy fallback
const pCur = { prvyDom: null, mince: 50, hviezdy: 2, postaveneDomy: ['06', '01'] };
assert.equal(AtelierRules.readState(pCur).nextChallengeIdx, 0);
const w1 = AtelierRules.recordChallengeWin(pCur, 'mix', 1); // skipped 0, won 1
assert.equal(w1.challengesDone, 1);
assert.equal(w1.nextChallengeIdx, 2, 'cursor must advance past solved idx 1, not repeat idx 1');
assert.equal(AtelierRules.readState(pCur).nextChallengeIdx, 2);
assert.equal(AtelierRules.recordChallengeWin(pCur, 'mix', 0).nextChallengeIdx, 2, 'stale retry idx 0 must not rewind cursor from 2');
assert.equal(AtelierRules.recordChallengeWin(pCur, 'pattern', 15).nextChallengeIdx, 2, 'wrapped stale retry idx 15 must not rewind cursor from 2 to 0');
const pWrap = { prvyDom: null, mince: 50, hviezdy: 2, postaveneDomy: ['06', '01'], atelier: { v: 1, c: 15, d: 15 } };
const w2 = AtelierRules.recordChallengeWin(pWrap, 'pattern', 15);
assert.equal(w2.nextChallengeIdx, 0, 'cursor wraps cleanly from 15 to 0');
assert.equal(AtelierRules.readState({ prvyDom: null, atelier: { v: 1, challengesDone: 3 } }).nextChallengeIdx, 3, 'legacy save without c falls back to challengesDone % 16');
// Check worst-case compact JSON size with c: 15
const worst = JSON.parse(JSON.stringify(p1));
worst.atelier.c = 15;
const worstSize = JSON.stringify(worst.atelier).length;
assert.ok(worstSize <= 350, `Expected compact atelier JSON with c=15 <= 350 B, got ${worstSize} B`);

// 9. Profile isolation via JSON clone
const cloneA = JSON.parse(JSON.stringify(p1));
const cloneB = { prvyDom: null, mince: 50, hviezdy: 2, postaveneDomy: ['06'] };
AtelierRules.saveCrest(cloneB, { shape: 'banner', c1: 'coral', c2: 'sky', sym: 'heart' });
assert.equal(AtelierRules.readState(cloneA).crest.sym, 'owl');
assert.equal(AtelierRules.readState(cloneB).crest.sym, 'heart');

console.log(`PASS tests/vlna-e-atelier.mjs (16 challenges, A7 cursor, 3-slot gallery, SVG OK, compact JSON=${size} B / worst=${worstSize} B)`);
