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
assert.equal(legacyState.guidedCount, 0);
assert.equal(legacyState.songs[0].instrument, 'bell');
assert.equal(legacyState.songs[0].steps.length, 8);

// 8. Exhaustive combinatorial proof: 6 moods × 5⁴ = 3,750 unique melodies (11,250 with 3 tempos)
const allMelodies = new Set();
const allWithTempo = new Set();
for (const tpl of MusicRules.GUIDED_TEMPLATES) {
  const moodSet = new Set();
  assert.equal(tpl.bpms.length, 3);
  assert.equal(tpl.bpms[0], tpl.bpm);
  // [0,0,0,0] must equal canonical steps
  const baseVar = MusicRules.guidedVariation(tpl.id, [0, 0, 0, 0], 0);
  assert.equal(JSON.stringify(baseVar.steps), JSON.stringify(tpl.steps), `${tpl.id} base steps mismatch`);
  assert.equal(baseVar.variantNumber, 1);

  for (let idx = 0; idx < MusicRules.GUIDED_VARIATIONS_PER_MOOD; idx++) {
    const parts = MusicRules.partsFromIndex(idx);
    assert.equal(MusicRules.indexFromParts(parts), idx);
    for (let ti = 0; ti < tpl.bpms.length; ti++) {
      const v = MusicRules.guidedVariation(tpl.id, parts, ti);
      assert.equal(v.steps.length, 8);
      assert.ok(v.bpm >= MusicRules.MIN_BPM && v.bpm <= MusicRules.MAX_BPM);
      assert.ok(v.steps.every((n) => n === -1 || (Number.isInteger(n) && n >= 0 && n < 5)));
      assert.ok(MusicRules.countNotes(v.steps) >= 4, `${tpl.id}#${idx} has < 4 notes: ${v.steps}`);
      assert.ok(MusicRules.distinctNotes(v.steps) >= 2, `${tpl.id}#${idx} has < 2 pitches: ${v.steps}`);
      if (tpl.id === 'pomala' || tpl.id === 'smutna') {
        assert.ok(v.steps.includes(-1), `${tpl.id}#${idx} missing rest`);
      }
      if (ti === 0) moodSet.add(v.steps.join(','));
      allMelodies.add(`${tpl.id}:${v.steps.join(',')}`);
      allWithTempo.add(`${tpl.id}:${v.bpm}:${v.steps.join(',')}`);
    }
  }
  assert.equal(moodSet.size, 625, `${tpl.id} expected 625 unique melodies, got ${moodSet.size}`);
}
assert.equal(allMelodies.size, 3750);
assert.equal(allWithTempo.size, 11250);

// nextVariationIndex visits all 625 variations without repeating
const visited = new Set();
let curIdx = 0;
for (let k = 0; k < 625; k++) {
  visited.add(curIdx);
  curIdx = MusicRules.nextVariationIndex(curIdx);
}
assert.equal(visited.size, 625);
assert.equal(curIdx, 0);

// Completing 2 variations of the same mood increments guidedCount and stays < 350 B
const multi = { prvyDom: null, postaveneDomy: ['06', '01', '04'] };
const vA = MusicRules.guidedVariation('vesela', [0, 0, 0, 0], 0);
const vB = MusicRules.guidedVariation('vesela', [1, 2, 3, 4], 1);
assert.equal(MusicRules.markGuidedComplete(multi, 'vesela', true, vA), true);
assert.equal(MusicRules.markGuidedComplete(multi, 'vesela', true, vB), true);
const msMulti = MusicRules.readState(multi);
assert.equal(msMulti.guidedDone.length, 1);
assert.equal(msMulti.guidedCount, 2);
assert.equal(JSON.stringify(msMulti.songs[0].steps), JSON.stringify(vB.steps));
assert.equal(msMulti.songs[0].bpm, vB.bpm);
assert.ok(MusicRules.byteSize(multi) < 350);

// guidedNextBeat also accepts an explicit steps array
const nb = MusicRules.guidedNextBeat(new Array(8).fill(-1), new Array(8).fill(false), vB.steps);
assert.equal(nb.nextBeat, 0);
assert.equal(nb.expectedNote, vB.steps[0]);

// === R10a (L2-L3) tests ===
// 9. Backward migration v1 -> v2 preserves all fields
const v1Save = {
  prvyDom: null,
  postaveneDomy: ['06', '01', '04'],
  vystavba: { levels: { '04': 1 } },
  hudba: {
    v: 1, level: 1, useTown: true, activeId: 's1',
    songs: [{ id: 's1', instrument: 'bell', bpm: 120, steps: [0, 2, 3, 4, 3, 2, 1, 0] }],
    guidedDone: ['vesela'], challengesDone: 0, bakeryJingle: true,
  },
};
const mig = MusicRules.readState(v1Save);
assert.equal(mig.v, 2);
assert.equal(mig.level, 1);
assert.equal(mig.useTown, true);
assert.equal(mig.bakeryJingle, true);
assert.equal(mig.squareJingle, false);
assert.equal(mig.songs[0].scale, 'pentatonic');
assert.equal(mig.songs[0].rhythm, 'none');
assert.equal(mig.songs[0].bpm, 120);
assert.equal(MusicRules.byteSize(v1Save) < 350, true);

// 10. Natural practice level progression (1.A, zero coins): L1 -> L2 -> L3
const prog = { prvyDom: null, mince: 300, hviezdy: 50, postaveneDomy: ['06', '01', '04'], vystavba: { levels: { '04': 1 } } };
assert.equal(MusicRules.readState(prog).level, 1);
assert.equal(JSON.stringify(MusicRules.unlockedInstruments(1)), JSON.stringify(['bell']));
assert.equal(JSON.stringify(MusicRules.unlockedLengths(1)), JSON.stringify([8]));
assert.equal(MusicRules.selectSong(prog, 's2'), null, 's2 locked at L1');
MusicRules.markGuidedComplete(prog, 'vesela', true);
MusicRules.markGuidedComplete(prog, 'vesela', false);
assert.equal(MusicRules.readState(prog).level, 1);
MusicRules.recordChallengeWin(prog); // progress = 3 -> L2!
assert.equal(MusicRules.readState(prog).level, 2);
assert.equal(JSON.stringify(MusicRules.unlockedInstruments(2)), JSON.stringify(['bell', 'piano']));
assert.equal(JSON.stringify(MusicRules.unlockedLengths(2)), JSON.stringify([8, 16]));
assert.equal(JSON.stringify(MusicRules.unlockedRhythms(2)), JSON.stringify(['none', 'pulse', 'march', 'bounce']));
assert.equal(JSON.stringify(MusicRules.unlockedScales(2)), JSON.stringify(['pentatonic']));
assert.equal(MusicRules.maxSongs(2), 2);
assert.equal(MusicRules.selectSong(prog, 's3'), null, 's3 locked at L2');

// Still 1 mood after 6 progress -> stays L2 until >= 3 distinct moods!
MusicRules.recordChallengeWin(prog);
MusicRules.recordChallengeWin(prog);
MusicRules.recordChallengeWin(prog);
assert.equal(MusicRules.readState(prog).guidedCount + MusicRules.readState(prog).challengesDone, 6);
assert.equal(MusicRules.readState(prog).level, 2, 'must have >=3 distinct moods for L3');

// Add 2 more moods -> 3 moods & >=6 progress -> L3!
MusicRules.markGuidedComplete(prog, 'pomala', false);
MusicRules.markGuidedComplete(prog, 'stredna', false);
assert.equal(MusicRules.readState(prog).level, 3);
assert.equal(JSON.stringify(MusicRules.unlockedInstruments(3)), JSON.stringify(['bell', 'piano', 'flute']));
assert.equal(JSON.stringify(MusicRules.unlockedInstruments(4)), JSON.stringify(['bell', 'piano', 'flute', 'harp']));
assert.equal(JSON.stringify(MusicRules.unlockedInstruments(5)), JSON.stringify(['bell', 'piano', 'flute', 'harp', 'marimba']));
assert.equal(JSON.stringify(MusicRules.unlockedScales(3)), JSON.stringify(['pentatonic', 'major', 'minor']));
assert.equal(MusicRules.maxSongs(3), 3);
assert.equal(prog.mince, 300, 'natural progression costs 0 coins');
assert.equal(prog.hviezdy, 50, 'natural progression touches 0 stars');

// 11. L2/L3 16-beat variations + 4 rhythms (6 x 625 x 4 = 15,000) + major/minor scales
let rhythmCombos = 0;
for (const tpl of MusicRules.GUIDED_TEMPLATES) {
  for (let idx = 0; idx < MusicRules.GUIDED_VARIATIONS_PER_MOOD; idx++) {
    for (const r of MusicRules.RHYTHMS) {
      const v16 = MusicRules.guidedVariation(tpl.id, idx, 0, { level: 3, length: 16, rhythm: r.id, scale: 'major', instrument: 'flute' });
      assert.equal(v16.steps.length, 16);
      assert.equal(v16.scale, 'major');
      assert.equal(v16.rhythm, r.id);
      assert.equal(v16.instrument, 'flute');
      rhythmCombos++;
    }
  }
}
assert.equal(rhythmCombos, 15000);
assert.equal(MusicRules.noteLabel(6, 'major', 'sk'), 'H');
assert.equal(MusicRules.noteLabel(6, 'major', 'en'), 'B');
assert.equal(MusicRules.noteLabel(1, 'minor', 'sk'), 'H');
assert.equal(MusicRules.noteLabel(1, 'minor', 'en'), 'B');
assert.ok(MusicRules.noteFreq(7, 'major') > MusicRules.noteFreq(6, 'major'));
assert.ok(MusicRules.noteFreq(7, 'minor') === 880.0);

// 12. 3 song slots (s1, s2, s3), 16-beat major/minor/rhythm, compact JSON < 900 B
const s2 = MusicRules.selectSong(prog, 's2');
assert.equal(s2.id, 's2');
assert.equal(s2.instrument, 'piano');
assert.equal(s2.steps.length, 16);
const s3 = MusicRules.selectSong(prog, 's3');
assert.equal(s3.id, 's3');
assert.equal(s3.instrument, 'flute');
assert.equal(s3.scale, 'major');
assert.equal(s3.rhythm, 'bounce');
MusicRules.saveSong(prog, { id: 's3', steps: [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0], bpm: 108, instrument: 'flute', scale: 'major', rhythm: 'march' });
assert.equal(MusicRules.setUseTown(prog, true), true);
assert.ok(MusicRules.townSignature(prog).startsWith('flute:108:major:march:'));
assert.equal(MusicRules.completeSquareJingle(prog, MusicRules.activeSong(prog)), true);
assert.equal(MusicRules.readState(prog).squareJingle, true);
const l3Bytes = MusicRules.byteSize(prog);
assert.ok(l3Bytes < 900, `Expected L3 3-song JSON < 900 B, got ${l3Bytes}`);

// 13. L2/L3 challenge generation & grading
const chRhy = MusicRules.makeChallenge(1, 2);
assert.equal(chRhy.type, 'rhythm');
assert.equal(MusicRules.gradeChallenge(chRhy, chRhy.correct).ok, true);
assert.equal(MusicRules.gradeChallenge(chRhy, 'wrong').ok, false);
const chMode = MusicRules.makeChallenge(0, 3);
assert.equal(chMode.type, 'mode');
assert.equal(MusicRules.gradeChallenge(chMode, chMode.correct).ok, true);
const chInt = MusicRules.makeChallenge(1, 3);
assert.equal(chInt.type, 'interval');
assert.equal(MusicRules.gradeChallenge(chInt, chInt.correct).ok, true);

// Square jingle blocked at L2
const l2Only = { prvyDom: null, postaveneDomy: ['06', '01', '04'], vystavba: { levels: { '04': 1 } }, hudba: { v: 2, level: 2, guidedCount: 3, guidedDone: ['vesela'], challengesDone: 0, songs: [{ id: 's1', instrument: 'piano', bpm: 112, steps: [0, 1, 2, 3, 4, 3, 2, 1] }] } };
assert.equal(MusicRules.completeSquareJingle(l2Only, MusicRules.activeSong(l2Only)), false);

// Parrot/safe noteFreq fallback
assert.equal(MusicRules.noteFreq(7, 'major'), 1046.5);
assert.equal(MusicRules.noteFreq(99, 'major'), 523.25);

// === R10b (L4-L5) tests ===
// 14. L3 -> L4 (10 progress + 4 moods) -> L5 (15 progress + 6 moods)
assert.equal(MusicRules.selectSong(prog, 's4'), null, 's4 locked at L3');
MusicRules.markGuidedComplete(prog, 'rychla', false); // moods=4, progress=9 -> still L3
assert.equal(MusicRules.readState(prog).level, 3);
MusicRules.recordChallengeWin(prog); // progress=10, moods=4 -> L4!
assert.equal(MusicRules.readState(prog).level, 4);
assert.equal(MusicRules.maxSongs(4), 4);
assert.equal(JSON.stringify(MusicRules.unlockedLengths(4)), JSON.stringify([8, 16]));
assert.equal(JSON.stringify(MusicRules.unlockedChords(4)), JSON.stringify(['none', 'I', 'IV', 'V', 'vi']));
assert.equal(MusicRules.selectSong(prog, 's5'), null, 's5 locked at L4');

// North district L5 grants L5 immediately even with fewer tasks
const northSave = { prvyDom: null, postaveneDomy: ['06', '01', '04'], vystavba: { levels: { '04': 1 }, district: { sever: 5 } } };
assert.equal(MusicRules.hasNorthDistrictL5(northSave), true);
assert.equal(MusicRules.readState(northSave).level, 5);

// Natural practice unlock to L5 (15 progress + 6 moods)
MusicRules.markGuidedComplete(prog, 'smutna', false);
MusicRules.markGuidedComplete(prog, 'divoka', false); // moods=6, progress=12
assert.equal(MusicRules.readState(prog).level, 4);
MusicRules.recordChallengeWin(prog);
MusicRules.recordChallengeWin(prog);
MusicRules.recordChallengeWin(prog); // progress=15, moods=6 -> L5!
assert.equal(MusicRules.readState(prog).level, 5);
assert.equal(MusicRules.maxSongs(5), 5);
assert.equal(JSON.stringify(MusicRules.unlockedLengths(5)), JSON.stringify([8, 16, 32]));
assert.equal(prog.mince, 300);

// 15. s4 (harp/chords) & s5 (marimba/32-beat A-B/chords) + Concert commission + Day/Night slots
const s4 = MusicRules.selectSong(prog, 's4');
assert.equal(s4.instrument, 'harp');
assert.equal(JSON.stringify(s4.chords), JSON.stringify(['I', 'vi']));
assert.equal(MusicRules.completeConcertJingle(prog, s4), true);
assert.equal(MusicRules.readState(prog).concertJingle, true);

const s5 = MusicRules.selectSong(prog, 's5');
assert.equal(s5.instrument, 'marimba');
assert.equal(s5.steps.length, 32);
assert.equal(JSON.stringify(s5.chords), JSON.stringify(['I', 'IV', 'V', 'I']));
assert.equal(MusicRules.chordFreqs('I', 'major').length, 3);
assert.equal(MusicRules.chordNotesLabel('V', 'major', 'sk'), 'G–H–D');
assert.equal(MusicRules.chordNotesLabel('V', 'major', 'en'), 'G–B–D');

const v32 = MusicRules.guidedVariation('vesela', [0, 1, 2, 3], 0, { level: 5, length: 32, scale: 'major', rhythm: 'bounce', chords: ['I', 'IV', 'V', 'I'], instrument: 'marimba' });
assert.equal(v32.steps.length, 32);
assert.equal(v32.chords.length, 4);

// Day/Night automatic song selection & signature switching
assert.equal(MusicRules.setTownSlot(prog, 'day', 's3'), true);
assert.equal(MusicRules.setTownSlot(prog, 'night', 's5'), true);
const daySong = MusicRules.activeTownSong(prog, false);
const nightSong = MusicRules.activeTownSong(prog, true);
assert.equal(daySong.id, 's3');
assert.equal(daySong.timeSlot, 'day');
assert.equal(nightSong.id, 's5');
assert.equal(nightSong.timeSlot, 'night');
assert.notEqual(MusicRules.townSignature(prog, false), MusicRules.townSignature(prog, true));

const l5Bytes = MusicRules.byteSize(prog);
assert.ok(l5Bytes < 1500, `Expected full L5 5x32-beat JSON < 1500 B, got ${l5Bytes}`);

// 16. L4 chord challenge & L5 syncopation challenge
const chChord = MusicRules.makeChallenge(0, 4);
assert.equal(chChord.type, 'chord');
assert.equal(MusicRules.gradeChallenge(chChord, chChord.correct).ok, true);
assert.equal(MusicRules.gradeChallenge(chChord, 'bad').ok, false);
const chSync = MusicRules.makeChallenge(0, 5);
assert.equal(chSync.type, 'syncopation');
assert.equal(MusicRules.gradeChallenge(chSync, chSync.correct).ok, true);
assert.equal(MusicRules.gradeChallenge(chSync, chSync.correct === 'straight' ? 'syncopated' : 'straight').ok, false);

// Concert blocked at L3 & Day/Night blocked at L4
const l3Only = { prvyDom: null, postaveneDomy: ['06', '01', '04'], vystavba: { levels: { '04': 1 } }, hudba: { v: 2, level: 3, guidedCount: 4, guidedDone: ['vesela', 'pomala', 'stredna'], challengesDone: 2, songs: [{ id: 's1', instrument: 'flute', bpm: 108, steps: [0, 1, 2, 3, 4, 5, 6, 7] }] } };
assert.equal(MusicRules.completeConcertJingle(l3Only, MusicRules.activeSong(l3Only)), false);
assert.equal(MusicRules.setTownSlot(l3Only, 'night', 's1'), false);

// === Astra audit 2866845 fixes (P0 & P1-2) ===
// P0: markGuidedComplete defaults to applySong=false; findFreeSlot/copyToSlot never alter activeId/day/night
const auditP0 = { prvyDom: null, postaveneDomy: ['06', '01', '04'], vystavba: { levels: { '04': 1 }, district: { sever: 5 } } };
MusicRules.saveSong(auditP0, { id: 's1', bpm: 148, instrument: 'harp', scale: 'major', rhythm: 'march', chords: ['I', 'V'], steps: [7, 5, 3, 1, 0, 2, 4, 6, 7, 5, 3, 1, 0, 2, 4, 6] });
MusicRules.setTownSlot(auditP0, 'day', 's1');
const beforeP0 = JSON.stringify(MusicRules.activeSong(auditP0));
assert.equal(MusicRules.markGuidedComplete(auditP0, 'smutna'), true);
assert.equal(JSON.stringify(MusicRules.activeSong(auditP0)), beforeP0, 'guided default must NOT overwrite active song');
assert.equal(MusicRules.readState(auditP0).daySongId, 's1');
assert.equal(MusicRules.findFreeSlot(auditP0), 's2');
const copiedFree = MusicRules.copyToSlot(auditP0, 's2', { bpm: 92, instrument: 'bell', steps: [0, 2, 4, 2, 0, -1, 2, 0] });
assert.equal(copiedFree.id, 's2');
assert.equal(MusicRules.readState(auditP0).activeId, 's1', 'copyToSlot must keep activeId untouched');
assert.equal(JSON.stringify(MusicRules.activeSong(auditP0)), beforeP0);
assert.equal(MusicRules.readState(auditP0).daySongId, 's1');

// Full 5 slots -> findFreeSlot returns null; explicit copyToSlot replaces chosen slot only
for (const sid of ['s2', 's3', 's4', 's5']) {
  MusicRules.copyToSlot(auditP0, sid, { bpm: 100, instrument: 'bell', steps: [0, 2, 4, 3, 2, 1, 0, -1] });
}
assert.equal(MusicRules.findFreeSlot(auditP0), null);
MusicRules.copyToSlot(auditP0, 's3', { bpm: 132, instrument: 'flute', steps: [4, 3, 2, 1, 0, 1, 2, 3] });
assert.equal(MusicRules.readState(auditP0).songs.find((s) => s.id === 's3').bpm, 132);
assert.equal(JSON.stringify(MusicRules.activeSong(auditP0)), beforeP0, 's1 still intact');

// P1-2: Clearing unassigned s2 keeps useTown=true and Day(s1)/Night(s5); clearing assigned daySongId clears ONLY daySongId
MusicRules.setTownSlot(auditP0, 'night', 's5');
MusicRules.setUseTown(auditP0, true);
assert.equal(MusicRules.hasPlayableTownSong(MusicRules.readState(auditP0)), true);
MusicRules.selectSong(auditP0, 's2');
MusicRules.saveSong(auditP0, { id: 's2', steps: new Array(8).fill(-1) });
const afterClearS2 = MusicRules.readState(auditP0);
assert.equal(afterClearS2.useTown, true, 'clearing unassigned s2 must keep useTown=true');
assert.equal(afterClearS2.daySongId, 's1');
assert.equal(afterClearS2.nightSongId, 's5');
assert.equal(MusicRules.activeTownSong(auditP0, false).id, 's1');
assert.equal(MusicRules.activeTownSong(auditP0, true).id, 's5');

MusicRules.saveSong(auditP0, { id: 's1', steps: new Array(8).fill(-1) });
const afterClearS1 = MusicRules.readState(auditP0);
assert.equal(afterClearS1.daySongId, null, 'clearing assigned daySongId must clear daySongId');
assert.equal(afterClearS1.nightSongId, 's5', 'nightSongId must stay s5');
assert.equal(afterClearS1.useTown, true, 'useTown stays true because nightSongId s5 is still playable');

MusicRules.saveSong(auditP0, { id: 's5', steps: new Array(8).fill(-1) });
const afterClearS5 = MusicRules.readState(auditP0);
assert.equal(afterClearS5.nightSongId, null);
assert.equal(afterClearS5.useTown, false, 'useTown turns off once no playable town song remains');

// === Astra proposals (2866845): guaranteed L2 Piano (obyvacka-08) + Dievca story melody ===
const l1NoPiano = { prvyDom: null, postaveneDomy: ['06', '01', '04'], veci: [] };
assert.equal(MusicRules.hasHomeStudio(l1NoPiano), false, 'L1 without obyvacka-08 stays locked');
assert.equal(MusicRules.grantHomePianoIfEarned(l1NoPiano), false, 'L1 must not grant obyvacka-08 yet');
MusicRules.markGuidedComplete(l1NoPiano, 'vesela');
MusicRules.markGuidedComplete(l1NoPiano, 'pomala');
assert.equal(MusicRules.readState(l1NoPiano).level, 1);
assert.equal(l1NoPiano.veci.includes('obyvacka-08'), false);
MusicRules.recordChallengeWin(l1NoPiano); // progress = 3 -> L2!
assert.equal(MusicRules.readState(l1NoPiano).level, 2);
assert.equal(l1NoPiano.veci.includes('obyvacka-08'), true, 'reaching L2 grants obyvacka-08 automatically');
assert.equal(MusicRules.hasHomeStudio(l1NoPiano), true, 'Home Studio unlocked at L2');
assert.equal(MusicRules.grantHomePianoIfEarned(l1NoPiano), false, 'idempotent: no duplicate obyvacka-08');
// Even after House 06 renovation clears veci, L2+ retains studio access and can reclaim Piano
const postRenov = { prvyDom: null, postaveneDomy: ['06', '01', '04'], veci: [], hudba: l1NoPiano.hudba };
assert.equal(MusicRules.hasHomeStudio(postRenov), true);
assert.equal(MusicRules.grantHomePianoIfEarned(postRenov), true);
assert.equal(postRenov.veci.includes('obyvacka-08'), true);

// Dievca story melody: locked before story, enforces [0,2,4] start & >=1 ending note, never mutates town songs
assert.equal(JSON.stringify(MusicRules.STORY_DIEVCA_FOUND), JSON.stringify([0, 2, 4]));
const storySave = {
  prvyDom: null,
  postaveneDomy: ['06', '01', '04'],
  vystavba: { levels: { '04': 1 }, district: { sever: 5 } },
  ulohyObyvatelov: { datum: '2026-12-31', dievca: true, hotove: { dievca: 1 } },
};
MusicRules.saveSong(storySave, { id: 's1', bpm: 144, instrument: 'harp', scale: 'major', rhythm: 'march', chords: ['I'], steps: [0, 2, 4, 5, 4, 2, 1, 0] });
MusicRules.setTownSlot(storySave, 'day', 's1');
MusicRules.setUseTown(storySave, true);
const townBeforeStory = JSON.stringify(MusicRules.activeSong(storySave));

const noStorySave = { prvyDom: null, postaveneDomy: ['06', '01', '04'] };
assert.equal(MusicRules.hasDievcaStoryDone(noStorySave), false);
assert.equal(MusicRules.saveStoryMelody(noStorySave, { steps: [0, 2, 4, 3, 2, 1, 0, -1] }), null, 'blocked before dievca story done');
assert.equal(MusicRules.hasDievcaStoryDone(storySave), true);
assert.equal(MusicRules.saveStoryMelody(storySave, { steps: [0, 2, 4, -1, -1, -1, -1, -1] }), null, 'requires >=1 own note in beats 4-8');
const sm = MusicRules.saveStoryMelody(storySave, { steps: [4, 4, 4, 3, 2, -1, 4, 0], instrument: 'bell', bpm: 112 });
assert.equal(JSON.stringify(sm.steps), JSON.stringify([0, 2, 4, 3, 2, -1, 4, 0]), 'first 3 beats forced to [0,2,4]');
assert.equal(JSON.stringify(MusicRules.activeSong(storySave)), townBeforeStory, 'storyMelody must NOT touch s1');
assert.equal(MusicRules.readState(storySave).useTown, true);
assert.equal(MusicRules.readState(storySave).daySongId, 's1');
// Subsequent saveSong preserves storyMelody
MusicRules.saveSong(storySave, { id: 's1', bpm: 120 });
assert.equal(JSON.stringify(MusicRules.readStoryMelody(storySave).steps), JSON.stringify([0, 2, 4, 3, 2, -1, 4, 0]));

// House 02 primary Music School + legacy 04 save compatibility
assert.equal(MusicRules.hasBellTower({ prvyDom: null, postaveneDomy: ['06', '01'] }), false, '02 not built yet');
assert.equal(MusicRules.hasBellTower({ prvyDom: null, postaveneDomy: ['06', '01', '02'] }), true, 'house 02 unlocks');
assert.equal(MusicRules.hasBellTower({ prvyDom: null, vystavba: { levels: { '02': 1 } } }), true, 'levels.02 unlocks');
assert.equal(MusicRules.hasBellTower({ prvyDom: null, vystavba: { steps: { domy: 2 } } }), true, 'steps.domy=2 unlocks');
assert.equal(MusicRules.hasBellTower({ prvyDom: null, mesto: { postaveneObjekty: ['02'] } }), true, 'mesto.postaveneObjekty 02 unlocks');
assert.equal(MusicRules.hasBellTower({ prvyDom: null, mesto: { urovneObjektov: { '02': 1 } } }), true, 'mesto.urovneObjektov 02 unlocks');
assert.equal(MusicRules.hasBellTower({ prvyDom: null, vystavba: { steps: { domy: 1 } } }), false, 'steps.domy=1 stays locked');
assert.equal(MusicRules.hasBellTower({ prvyDom: null, postaveneDomy: ['06', '01', '04'] }), true, 'legacy 04 stays unlocked');
assert.equal(MusicRules.hasBellTower({ prvyDom: null, vystavba: { levels: { '04': 1 } } }), true, 'legacy levels.04 stays unlocked');
assert.equal(MusicRules.hasNorthDistrictL5({ vystavba: { levels: { '02': 5 } } }), true, '02 L5 unlocks north L5 bonus');
assert.equal(MusicRules.hasNorthDistrictL5({ vystavba: { levels: { '04': 5 } } }), true, 'legacy 04 L5 keeps north L5 bonus');
assert.equal(MusicRules.hasNorthDistrictL5({ vystavba: { levels: { '02': 4 } } }), false, '02 L4 alone does not unlock L5');

console.log(`PASS tests/vlna-c-hudba.mjs (6 moods x 625 = ${allMelodies.size} melodies, ${allWithTempo.size} w/tempo, ${rhythmCombos} w/rhythm, L1=${bytes} B, L3=${l3Bytes} B, L5=${l5Bytes} B)`);
