import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = { globalThis: null, console };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../hra/js/pravidla/hudba.js', import.meta.url), 'utf8'), ctx);
const { MusicRules } = ctx;

// 1. All 6 guided templates exist and match expected moods/tempos
const ids = MusicRules.GUIDED_TEMPLATES.map((t) => t.id);
assert.equal(JSON.stringify(ids), JSON.stringify(['vesela', 'pomala', 'stredna', 'rychla', 'smutna', 'divoka']));
for (const tpl of MusicRules.GUIDED_TEMPLATES) {
  assert.equal(tpl.steps.length, 8);
  assert.equal(tpl.instrument, 'bell');
  assert.ok(tpl.bpm >= MusicRules.MIN_BPM && tpl.bpm <= MusicRules.MAX_BPM);
  assert.ok(MusicRules.countNotes(tpl.steps) >= 4);
}
assert.ok(MusicRules.guidedTemplate('pomala').steps.includes(-1), 'pomala should teach rests');
assert.ok(MusicRules.guidedTemplate('smutna').steps.includes(-1), 'smutna should teach rests');
assert.ok(MusicRules.guidedTemplate('rychla').bpm > MusicRules.guidedTemplate('stredna').bpm);
assert.ok(MusicRules.guidedTemplate('stredna').bpm > MusicRules.guidedTemplate('pomala').bpm);
assert.ok(MusicRules.guidedTemplate('divoka').bpm >= 150);

// 2. Access gating: 1 = A (early after house 06; town music + bakery only after bell tower 04)
assert.equal(MusicRules.hasEarlyAccess({ prvyDom: 5 }), false);
assert.equal(MusicRules.hasEarlyAccess({ prvyDom: null }), true);
assert.equal(MusicRules.hasHomeStudio({ prvyDom: 5, veci: ['obyvacka-08'] }), false);
assert.equal(MusicRules.hasHomeStudio({ prvyDom: null, veci: ['obyvacka-05'] }), false);
assert.equal(MusicRules.hasHomeStudio({ prvyDom: null, veci: ['obyvacka-08'] }), true);
assert.equal(MusicRules.hasBellTower({ prvyDom: null, postaveneDomy: ['06', '01'] }), false);
assert.equal(MusicRules.hasBellTower({ prvyDom: null, postaveneDomy: ['06', '01', '04'] }), true);
assert.equal(MusicRules.hasBellTower({ prvyDom: null, vystavba: { levels: { '04': 1 } } }), true);
assert.equal(MusicRules.hasBellTower({ prvyDom: null, vystavba: { steps: { domy: 4 } } }), true);

// 3. Town music & bakery blocked before bell tower 04
const early = { prvyDom: null, mince: 120, hviezdy: 10, postaveneDomy: ['06', '01'] };
assert.equal(MusicRules.setUseTown(early, true), false);
assert.equal(MusicRules.activeTownSong(early), null);
assert.equal(MusicRules.completeBakeryJingle(early, [0, 2, 3, 4, -1, -1, -1, -1]), false);

// 4. Guided step-by-step progression including explicit rest confirmations
const slowDraft = new Array(8).fill(-1);
const slowRests = new Array(8).fill(false);
let info = MusicRules.guidedNextBeat(slowDraft, slowRests, 'pomala');
assert.equal(info.nextBeat, 0);
assert.equal(info.expectedNote, 0);
assert.equal(info.isRest, false);
slowDraft[0] = 0;
info = MusicRules.guidedNextBeat(slowDraft, slowRests, 'pomala');
assert.equal(info.nextBeat, 1);
assert.equal(info.isRest, true, 'beat 1 of pomala must require explicit rest confirmation');
slowRests[1] = true;
for (let i = 2; i < 8; i++) {
  const target = MusicRules.guidedTemplate('pomala').steps[i];
  if (target === -1) slowRests[i] = true;
  else slowDraft[i] = target;
}
info = MusicRules.guidedNextBeat(slowDraft, slowRests, 'pomala');
assert.equal(info.done, true);
assert.equal(info.completed, 8);

assert.equal(MusicRules.markGuidedComplete(early, 'pomala', true), true);
assert.equal(MusicRules.readState(early).guidedDone.length, 1);
assert.equal(MusicRules.markGuidedComplete(early, 'pomala', true), true);
assert.equal(MusicRules.readState(early).guidedDone.length, 1, 'no duplicate guidedDone entries');
assert.equal(MusicRules.activeSong(early).bpm, 76);

// 5. Tower unlocked: saveSong clamping, auto-disabling useTown on < 2 notes, compact size < 350 B
const tower = {
  prvyDom: null,
  mince: 500,
  hviezdy: 60,
  denneOdmeny: { datum: '2026-12-30', mince: 20, kroky: 3 },
  postaveneDomy: ['06', '01', '04'],
  vystavba: { steps: { domy: 4 }, levels: { '04': 1 } },
};
MusicRules.saveSong(tower, { steps: [0, 2, 99, -5, 4, 3, 2, 1], bpm: 999, instrument: 'harp' });
const saved = MusicRules.activeSong(tower);
assert.equal(saved.bpm, 160);
assert.equal(saved.instrument, 'bell', 'L1 must restrict instrument to bell');
assert.equal(JSON.stringify(saved.steps), JSON.stringify([0, 2, -1, -1, 4, 3, 2, 1]));

assert.equal(MusicRules.setUseTown(tower, true), true);
assert.ok(MusicRules.activeTownSong(tower) !== null);
assert.ok(MusicRules.townSignature(tower).startsWith('bell:160:'));

// Too few notes disables useTown automatically
MusicRules.saveSong(tower, { steps: [0, -1, -1, -1, -1, -1, -1, -1] });
assert.equal(MusicRules.readState(tower).useTown, false);
assert.equal(MusicRules.activeTownSong(tower), null);
assert.equal(MusicRules.setUseTown(tower, true), false);

// Bakery jingle requires >= 4 notes and >= 2 distinct pitches
assert.equal(MusicRules.isBakeryJingleReady([0, 0, 0, 0, -1, -1, -1, -1]), false);
assert.equal(MusicRules.isBakeryJingleReady([0, 2, 3, -1, -1, -1, -1, -1]), false);
assert.equal(MusicRules.isBakeryJingleReady([0, 2, 3, 4, -1, -1, -1, -1]), true);
assert.equal(MusicRules.completeBakeryJingle(tower, [0, 2, 3, 4, -1, -1, -1, -1]), true);
assert.equal(MusicRules.readState(tower).bakeryJingle, true);

// 6. Challenge scoring never mutates coins/stars/daily limits
const ch0 = MusicRules.makeChallenge(0);
assert.equal(ch0.type, 'compare');
assert.equal(MusicRules.gradeChallenge(ch0, ch0.correct).ok, true);
assert.equal(MusicRules.gradeChallenge(ch0, ch0.correct === 'higher' ? 'lower' : 'higher').ok, false);
const ch1 = MusicRules.makeChallenge(1);
assert.equal(ch1.type, 'ending');
assert.equal(MusicRules.gradeChallenge(ch1, 2).ok, true);
assert.equal(MusicRules.gradeChallenge(ch1, 9).ok, false);
assert.equal(MusicRules.recordChallengeWin(tower), 1);
assert.equal(tower.mince, 500);
assert.equal(tower.hviezdy, 60);
assert.equal(tower.denneOdmeny.mince, 20);
assert.equal(tower.vystavba.steps.domy, 4);

// Mark all 6 templates done and confirm compact v7 size (< 350 B)
for (const tid of ids) MusicRules.markGuidedComplete(tower, tid, false);
const bytes = MusicRules.byteSize(tower);
assert.ok(bytes > 80 && bytes < 350, `Expected compact hudba JSON < 350 B, got ${bytes}`);

// 7. Backward compatibility for old v7 saves without priebeh.hudba
const legacy = { prvyDom: null, postaveneDomy: ['06'] };
const legacyState = MusicRules.readState(legacy);
assert.equal(legacyState.useTown, false);
assert.equal(legacyState.guidedDone.length, 0);
assert.equal(legacyState.songs[0].instrument, 'bell');
assert.equal(legacyState.songs[0].steps.length, 8);

console.log(`PASS tests/vlna-c-hudba.mjs (6 templates, compact=${bytes} B)`);
