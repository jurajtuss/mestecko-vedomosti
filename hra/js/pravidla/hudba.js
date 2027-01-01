"use strict";

/**
 * R09 + R10a + R10b · Umelecká škola vo zvonici (04) a Domáce štúdio (06) — čisté pravidlá pre uloženie v7.
 * Kompatibilné s prehliadačom aj Node.js (žiadne DOM/Audio závislosti).
 * Schéma v2 (100 % spätná migrácia z v1):
 *   - L1: 8 dôb, pentatonika C–D–E–G–A, Zvonkohra (bell), 1 skladba, zákazka Pekáreň
 *   - L2: 16 dôb (2×8 taktov), Pianíno (piano), 4 rytmické stopy, 2 skladby, výzvy na rytmus
 *   - L3: 8-tónové stupnice C-dur a a-mol, Flauta (flute), 3 skladby, výzvy dur/mol a krok/skok, zákazka Námestie
 *   - L4: dvojhlas (akordový sprievod I–IV–V–vi po taktoch), Harfa (harp), 4 skladby, výzvy na akordy, Koncert na námestí
 *   - L5: 32 dôb (A–B forma, 4×8), Marimba (marimba), 5 skladieb, výzvy na synkopy, Denná a Nočná melódia mesta
 */
const MusicRules = (() => {
  const VERSION = 2;
  const MAX_SHIPPED_LEVEL = 5;
  const STEPS = 8;
  const PAGE_STEPS = 8;
  const ALLOWED_LENGTHS = Object.freeze([8, 16, 32]);
  const SONG_SLOTS = Object.freeze(["s1", "s2", "s3", "s4", "s5"]);
  const MIN_BPM = 68;
  const MAX_BPM = 160;
  const DEFAULT_BPM = 108;

  const NOTES = Object.freeze([
    Object.freeze({ id: "C", freq: 523.25 }),
    Object.freeze({ id: "D", freq: 587.33 }),
    Object.freeze({ id: "E", freq: 659.25 }),
    Object.freeze({ id: "G", freq: 783.99 }),
    Object.freeze({ id: "A", freq: 880.00 }),
  ]);

  const MAJOR_NOTES = Object.freeze([
    Object.freeze({ id: "C", freq: 523.25 }),
    Object.freeze({ id: "D", freq: 587.33 }),
    Object.freeze({ id: "E", freq: 659.25 }),
    Object.freeze({ id: "F", freq: 698.46 }),
    Object.freeze({ id: "G", freq: 783.99 }),
    Object.freeze({ id: "A", freq: 880.00 }),
    Object.freeze({ id: "H", idEn: "B", freq: 987.77 }),
    Object.freeze({ id: "C'", freq: 1046.50 }),
  ]);

  const MINOR_NOTES = Object.freeze([
    Object.freeze({ id: "A", freq: 440.00 }),
    Object.freeze({ id: "H", idEn: "B", freq: 493.88 }),
    Object.freeze({ id: "C", freq: 523.25 }),
    Object.freeze({ id: "D", freq: 587.33 }),
    Object.freeze({ id: "E", freq: 659.25 }),
    Object.freeze({ id: "F", freq: 698.46 }),
    Object.freeze({ id: "G", freq: 783.99 }),
    Object.freeze({ id: "A'", freq: 880.00 }),
  ]);

  const SCALES = Object.freeze([
    Object.freeze({ id: "pentatonic", unlockLevel: 1, notes: NOTES }),
    Object.freeze({ id: "major", unlockLevel: 3, notes: MAJOR_NOTES }),
    Object.freeze({ id: "minor", unlockLevel: 3, notes: MINOR_NOTES }),
  ]);

  const RHYTHMS = Object.freeze([
    Object.freeze({ id: "none", unlockLevel: 1, pattern: Object.freeze([0, 0, 0, 0, 0, 0, 0, 0]) }),
    Object.freeze({ id: "pulse", unlockLevel: 2, pattern: Object.freeze([2, 0, 1, 0, 2, 0, 1, 0]) }),
    Object.freeze({ id: "march", unlockLevel: 2, pattern: Object.freeze([2, 1, 2, 1, 2, 1, 2, 1]) }),
    Object.freeze({ id: "bounce", unlockLevel: 2, pattern: Object.freeze([2, 0, 1, 2, 2, 0, 1, 0]) }),
  ]);

  const CHORDS = Object.freeze(["none", "I", "IV", "V", "vi"]);
  const CHORD_PRESETS = Object.freeze([
    Object.freeze({ id: "none", pattern: Object.freeze(["none", "none", "none", "none"]) }),
    Object.freeze({ id: "sunny", pattern: Object.freeze(["I", "IV", "V", "I"]) }),
    Object.freeze({ id: "story", pattern: Object.freeze(["I", "vi", "IV", "V"]) }),
  ]);

  const CHORD_FREQS_MAJOR = Object.freeze({
    I: Object.freeze([261.63, 329.63, 392.00]),
    IV: Object.freeze([174.61, 220.00, 261.63]),
    V: Object.freeze([196.00, 246.94, 293.66]),
    vi: Object.freeze([220.00, 261.63, 329.63]),
  });

  const CHORD_FREQS_MINOR = Object.freeze({
    I: Object.freeze([220.00, 261.63, 329.63]),
    IV: Object.freeze([146.83, 174.61, 220.00]),
    V: Object.freeze([164.81, 196.00, 246.94]),
    vi: Object.freeze([174.61, 220.00, 261.63]),
  });

  const CHORD_LABELS_MAJOR = Object.freeze({
    I: "C–E–G",
    IV: "F–A–C",
    V: "G–H–D",
    vi: "A–C–E",
  });

  const CHORD_LABELS_MINOR = Object.freeze({
    I: "A–C–E",
    IV: "D–F–A",
    V: "E–G–H",
    vi: "F–A–C",
  });

  const INSTRUMENTS = Object.freeze([
    Object.freeze({ id: "bell", unlockLevel: 1 }),
    Object.freeze({ id: "piano", unlockLevel: 2 }),
    Object.freeze({ id: "flute", unlockLevel: 3 }),
    Object.freeze({ id: "harp", unlockLevel: 4 }),
    Object.freeze({ id: "marimba", unlockLevel: 5 }),
  ]);

  const TEMPO_PRESETS = Object.freeze([
    Object.freeze({ id: "slow", bpm: 76 }),
    Object.freeze({ id: "medium", bpm: 108 }),
    Object.freeze({ id: "fast", bpm: 148 }),
  ]);

  const DEFAULT_STEPS = Object.freeze([0, -1, 2, 3, 4, -1, 2, 0]);
  const STARTER_SONGS = Object.freeze({
    s1: Object.freeze({ id: "s1", instrument: "bell", bpm: DEFAULT_BPM, scale: "pentatonic", rhythm: "none", chords: Object.freeze(["none"]), steps: DEFAULT_STEPS }),
    s2: Object.freeze({
      id: "s2", instrument: "piano", bpm: 112, scale: "pentatonic", rhythm: "pulse", chords: Object.freeze(["none", "none"]),
      steps: Object.freeze([0, 2, 3, 4, 3, 2, 1, 0, 0, 2, 4, 3, 2, 1, 2, 0]),
    }),
    s3: Object.freeze({
      id: "s3", instrument: "flute", bpm: 104, scale: "major", rhythm: "bounce", chords: Object.freeze(["none", "none"]),
      steps: Object.freeze([0, 2, 4, 5, 4, 3, 2, -1, 4, 5, 6, 7, 5, 4, 2, 0]),
    }),
    s4: Object.freeze({
      id: "s4", instrument: "harp", bpm: 92, scale: "minor", rhythm: "pulse", chords: Object.freeze(["I", "vi"]),
      steps: Object.freeze([0, 2, 4, 7, 6, 4, 2, -1, 5, 4, 3, 2, 1, 2, 0, -1]),
    }),
    s5: Object.freeze({
      id: "s5", instrument: "marimba", bpm: 116, scale: "major", rhythm: "bounce", chords: Object.freeze(["I", "IV", "V", "I"]),
      steps: Object.freeze([
        0, 2, 4, 2, 5, 4, 2, 0,
        3, 5, 7, 5, 4, 3, 2, -1,
        4, 6, 7, 6, 5, 4, 2, 4,
        0, 2, 4, 5, 4, 2, 0, -1,
      ]),
    }),
  });

  const GUIDED_PARTS = Object.freeze(["open", "build", "answer", "close"]);
  const MOTIFS_PER_PART = 5;
  const GUIDED_VARIATIONS_PER_MOOD = 625; // 5 ** 4
  const GUIDED_TOTAL_MELODIES = 3750; // 6 * 625
  const GUIDED_TOTAL_WITH_TEMPO = 11250; // 6 * 625 * 3
  const GUIDED_TOTAL_WITH_RHYTHM = 15000; // 6 * 625 * 4

  const freezeParts = (obj) => Object.freeze({
    open: Object.freeze(obj.open.map((p) => Object.freeze(p))),
    build: Object.freeze(obj.build.map((p) => Object.freeze(p))),
    answer: Object.freeze(obj.answer.map((p) => Object.freeze(p))),
    close: Object.freeze(obj.close.map((p) => Object.freeze(p))),
  });

  const GUIDED_TEMPLATES = Object.freeze([
    Object.freeze({
      id: "vesela",
      bpm: 118,
      bpms: Object.freeze([118, 112, 126]),
      tempoId: "medium",
      instrument: "bell",
      steps: Object.freeze([0, 2, 3, 4, 3, 2, 4, 0]),
      parts: freezeParts({
        open: [[0, 2], [0, 3], [2, 3], [0, 1], [1, 2]],
        build: [[3, 4], [2, 4], [3, 2], [4, 3], [2, 3]],
        answer: [[3, 2], [4, 2], [2, 4], [3, 4], [4, 3]],
        close: [[4, 0], [2, 0], [3, 0], [1, 0], [2, 4]],
      }),
    }),
    Object.freeze({
      id: "pomala",
      bpm: 76,
      bpms: Object.freeze([76, 70, 82]),
      tempoId: "slow",
      instrument: "bell",
      steps: Object.freeze([0, -1, 2, -1, 3, 2, 0, -1]),
      parts: freezeParts({
        open: [[0, -1], [1, -1], [-1, 0], [0, 1], [1, 0]],
        build: [[2, -1], [-1, 2], [2, 1], [1, 2], [2, 3]],
        answer: [[3, 2], [4, 3], [3, -1], [4, -1], [3, 4]],
        close: [[0, -1], [-1, 0], [1, -1], [2, -1], [-1, 1]],
      }),
    }),
    Object.freeze({
      id: "stredna",
      bpm: 100,
      bpms: Object.freeze([100, 96, 108]),
      tempoId: "medium",
      instrument: "bell",
      steps: Object.freeze([0, 1, 2, 1, 2, 3, 2, 0]),
      parts: freezeParts({
        open: [[0, 1], [1, 2], [0, 2], [2, 1], [1, 0]],
        build: [[2, 1], [2, 3], [1, 2], [3, 2], [2, -1]],
        answer: [[2, 3], [3, 2], [3, 4], [4, 3], [1, 3]],
        close: [[2, 0], [1, 0], [2, 1], [3, 0], [0, -1]],
      }),
    }),
    Object.freeze({
      id: "rychla",
      bpm: 144,
      bpms: Object.freeze([144, 138, 152]),
      tempoId: "fast",
      instrument: "bell",
      steps: Object.freeze([0, 2, 4, 2, 3, 1, 2, 4]),
      parts: freezeParts({
        open: [[0, 2], [0, 3], [1, 3], [2, 4], [1, 2]],
        build: [[4, 2], [4, 3], [3, 1], [4, 1], [3, 2]],
        answer: [[3, 1], [2, 0], [4, 2], [3, 0], [2, 1]],
        close: [[2, 4], [3, 4], [1, 4], [0, 4], [2, 3]],
      }),
    }),
    Object.freeze({
      id: "smutna",
      bpm: 72,
      bpms: Object.freeze([72, 68, 78]),
      tempoId: "slow",
      instrument: "bell",
      steps: Object.freeze([4, -1, 3, 2, 1, -1, 2, -1]),
      parts: freezeParts({
        open: [[4, -1], [4, 3], [-1, 4], [3, 4], [4, 2]],
        build: [[3, 2], [3, -1], [2, -1], [3, 1], [2, 1]],
        answer: [[1, -1], [2, 1], [1, 0], [-1, 1], [0, 1]],
        close: [[2, -1], [1, -1], [0, -1], [-1, 1], [-1, 2]],
      }),
    }),
    Object.freeze({
      id: "divoka",
      bpm: 156,
      bpms: Object.freeze([156, 148, 160]),
      tempoId: "fast",
      instrument: "bell",
      steps: Object.freeze([0, 4, 1, 4, 2, 0, 4, 3]),
      parts: freezeParts({
        open: [[0, 4], [1, 4], [0, 3], [4, 0], [4, 1]],
        build: [[1, 4], [0, 4], [2, 4], [4, 0], [3, 0]],
        answer: [[2, 0], [4, 1], [3, 0], [4, 2], [1, 4]],
        close: [[4, 3], [0, 4], [4, 0], [1, 4], [3, 4]],
      }),
    }),
  ]);

  const VALID_TEMPLATE_IDS = new Set(GUIDED_TEMPLATES.map((t) => t.id));
  const COMPARE_PAIRS = Object.freeze([
    Object.freeze([0, 3]),
    Object.freeze([4, 1]),
    Object.freeze([1, 4]),
    Object.freeze([3, 0]),
    Object.freeze([2, 4]),
    Object.freeze([3, 1]),
  ]);
  const ENDING_MOTIFS = Object.freeze([
    Object.freeze([0, 1, 2]),
    Object.freeze([4, 3, 2]),
    Object.freeze([0, 2, 3]),
    Object.freeze([2, 3, 4]),
    Object.freeze([3, 2, 1]),
  ]);
  const RHYTHM_CHALLENGE_IDS = Object.freeze(["pulse", "march", "bounce"]);
  const INTERVAL_PAIRS = Object.freeze([
    Object.freeze({ notes: Object.freeze([0, 1]), correct: "step" }),
    Object.freeze({ notes: Object.freeze([0, 4]), correct: "leap" }),
    Object.freeze({ notes: Object.freeze([2, 3]), correct: "step" }),
    Object.freeze({ notes: Object.freeze([2, 7]), correct: "leap" }),
    Object.freeze({ notes: Object.freeze([4, 5]), correct: "step" }),
    Object.freeze({ notes: Object.freeze([4, 0]), correct: "leap" }),
    Object.freeze({ notes: Object.freeze([6, 7]), correct: "step" }),
    Object.freeze({ notes: Object.freeze([1, 5]), correct: "leap" }),
  ]);
  const CHORD_CHALLENGES = Object.freeze([
    Object.freeze({ chord: "I", scale: "major", notes: Object.freeze([0, 2, 4]) }),
    Object.freeze({ chord: "IV", scale: "major", notes: Object.freeze([3, 5, 7]) }),
    Object.freeze({ chord: "V", scale: "major", notes: Object.freeze([4, 6, 1]) }),
    Object.freeze({ chord: "vi", scale: "major", notes: Object.freeze([5, 0, 2]) }),
  ]);
  const SYNC_CHALLENGES = Object.freeze([
    Object.freeze({ pattern: Object.freeze([2, 0, 1, 0, 2, 0, 1, 0]), correct: "straight" }),
    Object.freeze({ pattern: Object.freeze([0, 2, 0, 2, 0, 2, 0, 1]), correct: "syncopated" }),
    Object.freeze({ pattern: Object.freeze([2, 1, 2, 1, 2, 1, 2, 1]), correct: "straight" }),
    Object.freeze({ pattern: Object.freeze([2, 0, 0, 2, 0, 0, 2, 0]), correct: "syncopated" }),
  ]);

  const PENT_TO_MAJOR = Object.freeze([0, 1, 2, 4, 5]);
  const PENT_TO_MINOR = Object.freeze([2, 3, 4, 6, 7]);
  const MAJOR_TO_PENT = Object.freeze([0, 1, 2, 2, 3, 4, 4, 4]);
  const MINOR_TO_PENT = Object.freeze([0, 0, 0, 1, 2, 2, 3, 4]);

  function clampBpm(raw) {
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n)) return DEFAULT_BPM;
    return Math.max(MIN_BPM, Math.min(MAX_BPM, n));
  }

  function scaleEntry(scaleId) {
    return SCALES.find((s) => s.id === scaleId) || SCALES[0];
  }

  function scaleNotes(scaleId = "pentatonic") {
    return scaleEntry(scaleId).notes;
  }

  function noteFreq(noteIdx, scaleId = "pentatonic") {
    const arr = scaleNotes(scaleId);
    const n = Math.round(Number(noteIdx));
    if (!Number.isInteger(n) || n < 0 || n >= arr.length) return NOTES[0].freq;
    return arr[n].freq;
  }

  function noteLabel(noteIdx, scaleId = "pentatonic", lang = "sk") {
    const arr = scaleNotes(scaleId);
    const n = Math.round(Number(noteIdx));
    if (!Number.isInteger(n) || n < 0 || n >= arr.length) return "—";
    const entry = arr[n];
    if (entry.idEn && lang !== "sk" && lang !== "de") return entry.idEn;
    return entry.id;
  }

  function chordFreqs(chordId, scaleId = "pentatonic") {
    if (!chordId || chordId === "none") return [];
    const map = scaleId === "minor" ? CHORD_FREQS_MINOR : CHORD_FREQS_MAJOR;
    return map[chordId] ? map[chordId].slice() : [];
  }

  function chordNotesLabel(chordId, scaleId = "major", lang = "sk") {
    if (!chordId || chordId === "none") return "—";
    const map = scaleId === "minor" ? CHORD_LABELS_MINOR : CHORD_LABELS_MAJOR;
    const base = map[chordId] || "";
    return (lang !== "sk" && lang !== "de") ? base.replace("H", "B") : base;
  }

  function rhythmEntry(rhythmId) {
    return RHYTHMS.find((r) => r.id === rhythmId) || RHYTHMS[0];
  }

  function rhythmAt(rhythmId, beatIdx) {
    const pat = rhythmEntry(rhythmId).pattern;
    const i = ((Math.floor(Number(beatIdx) || 0) % pat.length) + pat.length) % pat.length;
    return pat[i];
  }

  function clampLevel(lv) {
    return Math.max(1, Math.min(MAX_SHIPPED_LEVEL, Math.floor(Number(lv) || 1)));
  }

  function unlockedLengths(level = 1) {
    const lv = clampLevel(level);
    if (lv >= 5) return [8, 16, 32];
    if (lv >= 2) return [8, 16];
    return [8];
  }

  function normalizeLength(raw, level = MAX_SHIPPED_LEVEL) {
    const n = Number(raw);
    const allowed = unlockedLengths(level);
    return allowed.includes(n) ? n : 8;
  }

  function sanitizeNote(val, scaleId = "pentatonic") {
    if (val === null || val === undefined || val === "") return -1;
    const n = Math.round(Number(val));
    const maxLen = scaleNotes(scaleId).length;
    if (!Number.isInteger(n) || n < 0 || n >= maxLen) return -1;
    return n;
  }

  function sanitizeSteps(arr, length = STEPS, scaleId = "pentatonic") {
    const len = length === 32 ? 32 : (length === 16 ? 16 : STEPS);
    const out = new Array(len).fill(-1);
    if (!Array.isArray(arr)) return out;
    for (let i = 0; i < len; i++) out[i] = sanitizeNote(arr[i], scaleId);
    return out;
  }

  function sanitizeChords(arr, barCount = 1, level = MAX_SHIPPED_LEVEL) {
    const count = barCount === 4 ? 4 : (barCount === 2 ? 2 : 1);
    const out = new Array(count).fill("none");
    if (clampLevel(level) < 4 || !Array.isArray(arr)) return out;
    for (let i = 0; i < count; i++) {
      const c = arr[i];
      out[i] = typeof c === "string" && CHORDS.includes(c) ? c : "none";
    }
    return out;
  }

  function countNotes(steps, scaleId = null) {
    if (!Array.isArray(steps)) return 0;
    const maxLen = scaleId ? scaleNotes(scaleId).length : 8;
    let total = 0;
    for (let i = 0; i < steps.length; i++) {
      const n = Number(steps[i]);
      if (Number.isInteger(n) && n >= 0 && n < maxLen) total++;
    }
    return total;
  }

  function distinctNotes(steps, scaleId = null) {
    if (!Array.isArray(steps)) return 0;
    const maxLen = scaleId ? scaleNotes(scaleId).length : 8;
    const seen = new Set();
    for (let i = 0; i < steps.length; i++) {
      const n = Number(steps[i]);
      if (Number.isInteger(n) && n >= 0 && n < maxLen) seen.add(n);
    }
    return seen.size;
  }

  function hasActiveChord(chords) {
    return Array.isArray(chords) && chords.some((c) => c && c !== "none");
  }

  function hasNorthDistrictL5(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return false;
    if ((Number(priebeh.vystavba?.district?.sever) || 0) >= 5) return true;
    if ((Number(priebeh.vystavba?.levels?.["02"]) || 0) >= 5) return true;
    if ((Number(priebeh.mesto?.urovneObjektov?.["02"]) || 0) >= 5) return true;
    if ((Number(priebeh.vystavba?.levels?.["04"]) || 0) >= 5) return true;
    if ((Number(priebeh.mesto?.urovneObjektov?.["04"]) || 0) >= 5) return true;
    return false;
  }

  function computeLevel(guidedCount, moodsCount, challengesDone, savedLevel = 1, northL5 = false) {
    const progress = (Number(guidedCount) || 0) + (Number(challengesDone) || 0);
    const moods = Number(moodsCount) || 0;
    let earned = 1;
    if ((progress >= 15 && moods >= 6) || Boolean(northL5)) earned = 5;
    else if (progress >= 10 && moods >= 4) earned = 4;
    else if (progress >= 6 && moods >= 3) earned = 3;
    else if (progress >= 3) earned = 2;
    return clampLevel(Math.max(earned, clampLevel(savedLevel)));
  }

  function maxSongs(level = 1) {
    return clampLevel(level);
  }

  function unlockedInstruments(level = 1) {
    const lv = clampLevel(level);
    return INSTRUMENTS.filter((item) => item.unlockLevel <= lv).map((item) => item.id);
  }

  function unlockedScales(level = 1) {
    const lv = clampLevel(level);
    return SCALES.filter((item) => item.unlockLevel <= lv).map((item) => item.id);
  }

  function unlockedRhythms(level = 1) {
    const lv = clampLevel(level);
    return RHYTHMS.filter((item) => item.unlockLevel <= lv).map((item) => item.id);
  }

  function unlockedChords(level = 1) {
    return clampLevel(level) >= 4 ? CHORDS.slice() : ["none"];
  }

  function sanitizeInstrument(id, level = 1) {
    const allowed = unlockedInstruments(level);
    return typeof id === "string" && allowed.includes(id) ? id : allowed[0];
  }

  function sanitizeScale(id, level = 1) {
    const allowed = unlockedScales(level);
    return typeof id === "string" && allowed.includes(id) ? id : allowed[0];
  }

  function sanitizeRhythm(id, level = 1) {
    const allowed = unlockedRhythms(level);
    return typeof id === "string" && allowed.includes(id) ? id : allowed[0];
  }

  function convertStepsScale(steps, fromScale, toScale) {
    if (!Array.isArray(steps)) return [];
    if (fromScale === toScale) return steps.slice();
    return steps.map((n) => {
      if (!Number.isInteger(n) || n < 0) return -1;
      if (fromScale === "pentatonic" && toScale === "major") return PENT_TO_MAJOR[n] ?? 0;
      if (fromScale === "pentatonic" && toScale === "minor") return PENT_TO_MINOR[n] ?? 2;
      if (fromScale === "major" && toScale === "pentatonic") return MAJOR_TO_PENT[n] ?? 0;
      if (fromScale === "minor" && toScale === "pentatonic") return MINOR_TO_PENT[n] ?? 0;
      return sanitizeNote(n, toScale);
    });
  }

  function resizeSteps(base, nextLen) {
    let out = base.slice();
    while (out.length < nextLen) out = out.concat(base);
    return out.slice(0, nextLen);
  }

  function hasEarlyAccess(priebeh) {
    return Boolean(priebeh && priebeh.prvyDom == null);
  }

  const STORY_DIEVCA_FOUND = Object.freeze([0, 2, 4]);

  function hasDievcaStoryDone(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return false;
    const u = priebeh.ulohyObyvatelov;
    if (u && typeof u === "object") {
      if ((Number(u.hotove?.dievca) || 0) >= 1) return true;
      if (u.dievca) return true;
    }
    if (priebeh.kronika?.milniky?.["story:dievca"]) return true;
    return false;
  }

  function sanitizeStoryMelody(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.steps)) return null;
    const steps = STORY_DIEVCA_FOUND.slice();
    let endingNotes = 0;
    for (let i = 3; i < 8; i++) {
      const v = raw.steps[i];
      const n = Number.isInteger(v) && v >= 0 && v < NOTES.length ? v : -1;
      steps.push(n);
      if (n >= 0) endingNotes++;
    }
    if (endingNotes < 1) return null;
    const inst = INSTRUMENTS.includes(raw.instrument) ? raw.instrument : "bell";
    const bpm = clampBpm(raw.bpm ?? 112);
    return { steps, instrument: inst, bpm };
  }

  function cloneStoryMelody(sm) {
    if (!sm) return null;
    return { steps: sm.steps.slice(), instrument: sm.instrument, bpm: sm.bpm };
  }

  function grantHomePianoIfEarned(priebeh) {
    if (!priebeh || priebeh.prvyDom != null) return false;
    if (readState(priebeh).level < 2) return false;
    const current = Array.isArray(priebeh.veci) ? priebeh.veci : [];
    if (current.includes("obyvacka-08")) return false;
    priebeh.veci = [...current, "obyvacka-08"];
    return true;
  }

  function hasHomeStudio(priebeh) {
    return Boolean(priebeh && priebeh.prvyDom == null && (
      (Array.isArray(priebeh.veci) && priebeh.veci.includes("obyvacka-08")) ||
      readState(priebeh).level >= 2
    ));
  }

  function hasBellTower(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return false;
    if ((Number(priebeh.vystavba?.levels?.["02"]) || 0) > 0) return true;
    if ((Number(priebeh.vystavba?.steps?.domy) || 0) >= 2) return true;
    if (Array.isArray(priebeh.postaveneDomy) && priebeh.postaveneDomy.includes("02")) return true;
    if (Array.isArray(priebeh.mesto?.postaveneObjekty) && priebeh.mesto.postaveneObjekty.includes("02")) return true;
    if ((Number(priebeh.mesto?.urovneObjektov?.["02"]) || 0) > 0) return true;
    // Spätná kompatibilita pre staršie uloženia so zvonicou 04
    if ((Number(priebeh.vystavba?.levels?.["04"]) || 0) > 0) return true;
    if (Array.isArray(priebeh.postaveneDomy) && priebeh.postaveneDomy.includes("04")) return true;
    if (Array.isArray(priebeh.mesto?.postaveneObjekty) && priebeh.mesto.postaveneObjekty.includes("04")) return true;
    if ((Number(priebeh.mesto?.urovneObjektov?.["04"]) || 0) > 0) return true;
    return false;
  }

  function canUseTownMusic(priebeh) {
    return hasBellTower(priebeh);
  }

  function normalizeSong(raw, level = 1, fallbackId = "s1") {
    const src = raw && typeof raw === "object" ? raw : {};
    const id = typeof src.id === "string" && SONG_SLOTS.includes(src.id) ? src.id : fallbackId;
    const scale = sanitizeScale(src.scale || "pentatonic", level);
    const rhythm = sanitizeRhythm(src.rhythm || "none", level);
    const desiredLen = Array.isArray(src.steps)
      ? (src.steps.length === 32 ? 32 : (src.steps.length === 16 ? 16 : 8))
      : 8;
    const len = normalizeLength(desiredLen, level);
    const steps = Array.isArray(src.steps)
      ? sanitizeSteps(src.steps, len, scale)
      : Array.from(DEFAULT_STEPS);
    const barCount = Math.max(1, Math.floor(len / PAGE_STEPS));
    const chords = sanitizeChords(src.chords, barCount, level);
    return {
      id,
      instrument: sanitizeInstrument(src.instrument, level),
      bpm: clampBpm(src.bpm ?? DEFAULT_BPM),
      scale,
      rhythm,
      chords,
      steps,
    };
  }

  function makeStarterSong(slotId, level = 1) {
    const tpl = STARTER_SONGS[slotId] || STARTER_SONGS.s1;
    const scale = sanitizeScale(tpl.scale, level);
    const len = normalizeLength(tpl.steps.length, level);
    const rawSteps = tpl.scale === scale ? tpl.steps : convertStepsScale(tpl.steps, tpl.scale, scale);
    const barCount = Math.max(1, Math.floor(len / PAGE_STEPS));
    return {
      id: slotId,
      instrument: sanitizeInstrument(tpl.instrument, level),
      bpm: tpl.bpm,
      scale,
      rhythm: sanitizeRhythm(tpl.rhythm, level),
      chords: sanitizeChords(tpl.chords, barCount, level),
      steps: sanitizeSteps(rawSteps, len, scale),
    };
  }

  function cloneSong(song, extra = null) {
    const out = {
      id: song.id,
      instrument: song.instrument,
      bpm: song.bpm,
      scale: song.scale,
      rhythm: song.rhythm,
      chords: Array.isArray(song.chords) ? song.chords.slice() : new Array(Math.max(1, Math.floor(song.steps.length / PAGE_STEPS))).fill("none"),
      steps: song.steps.slice(),
    };
    if (extra) Object.assign(out, extra);
    return out;
  }

  function serializeState(state) {
    const songs = state.songs.map((song) => {
      const out = {
        id: song.id,
        instrument: song.instrument,
        bpm: song.bpm,
        steps: song.steps.slice(),
      };
      if (song.scale && song.scale !== "pentatonic") out.scale = song.scale;
      if (song.rhythm && song.rhythm !== "none") out.rhythm = song.rhythm;
      if (hasActiveChord(song.chords)) out.chords = song.chords.slice();
      return out;
    });
    const out = {
      v: VERSION,
      level: state.level,
      useTown: state.useTown,
      activeId: state.activeId,
      songs,
      guidedDone: state.guidedDone.slice(),
      guidedCount: state.guidedCount,
      challengesDone: state.challengesDone,
      bakeryJingle: state.bakeryJingle,
    };
    if (state.squareJingle) out.squareJingle = true;
    if (state.concertJingle) out.concertJingle = true;
    if (state.daySongId) out.daySongId = state.daySongId;
    if (state.nightSongId) out.nightSongId = state.nightSongId;
    if (state.storyMelody) out.storyMelody = cloneStoryMelody(state.storyMelody);
    return out;
  }

  function readState(priebeh) {
    const raw = priebeh && typeof priebeh.hudba === "object" && priebeh.hudba !== null ? priebeh.hudba : {};
    const guidedDone = [];
    if (Array.isArray(raw.guidedDone)) {
      for (const tid of raw.guidedDone) {
        if (VALID_TEMPLATE_IDS.has(tid) && !guidedDone.includes(tid)) guidedDone.push(tid);
      }
    }
    const guidedCountRaw = Number(raw.guidedCount);
    const guidedCount = Number.isFinite(guidedCountRaw) && guidedCountRaw >= 0
      ? Math.min(9999, Math.max(guidedDone.length, Math.floor(guidedCountRaw)))
      : guidedDone.length;
    const challengesDone = Number.isFinite(Number(raw.challengesDone)) && Number(raw.challengesDone) > 0
      ? Math.min(9999, Math.floor(Number(raw.challengesDone)))
      : 0;
    const level = computeLevel(guidedCount, guidedDone.length, challengesDone, raw.level || 1, hasNorthDistrictL5(priebeh));
    const slotCap = maxSongs(level);
    const seenIds = new Set();
    const songs = [];
    if (Array.isArray(raw.songs) && raw.songs.length > 0) {
      for (const item of raw.songs) {
        if (songs.length >= slotCap) break;
        const norm = normalizeSong(item, level, SONG_SLOTS[songs.length] || "s1");
        if (seenIds.has(norm.id)) continue;
        seenIds.add(norm.id);
        songs.push(norm);
      }
    }
    if (songs.length === 0) songs.push(normalizeSong({}, level, "s1"));
    const activeId = songs.some((s) => s.id === raw.activeId) ? raw.activeId : songs[0].id;
    const song = songs.find((s) => s.id === activeId) || songs[0];
    const bakeryJingle = Boolean(raw.bakeryJingle);
    const squareJingle = Boolean(raw.squareJingle);
    const concertJingle = Boolean(raw.concertJingle);
    const daySongId = level >= 5 && typeof raw.daySongId === "string" && songs.some((s) => s.id === raw.daySongId) ? raw.daySongId : null;
    const nightSongId = level >= 5 && typeof raw.nightSongId === "string" && songs.some((s) => s.id === raw.nightSongId) ? raw.nightSongId : null;
    const storyMelody = sanitizeStoryMelody(raw.storyMelody);
    const useTown = Boolean(raw.useTown) && canUseTownMusic(priebeh) && hasPlayableTownSong({ level, songs, activeId, daySongId, nightSongId });
    return {
      v: VERSION,
      level,
      useTown,
      activeId,
      songs,
      guidedDone,
      guidedCount,
      challengesDone,
      bakeryJingle,
      squareJingle,
      concertJingle,
      daySongId,
      nightSongId,
      storyMelody,
    };
  }

  function hasPlayableTownSong(state) {
    if (!state || !Array.isArray(state.songs) || !state.songs.length) return false;
    if (state.level >= 5) {
      for (const sid of [state.daySongId, state.nightSongId]) {
        if (!sid) continue;
        const candidate = state.songs.find((s) => s.id === sid);
        if (candidate && countNotes(candidate.steps, candidate.scale) >= 2) return true;
      }
    }
    const active = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
    return Boolean(active && countNotes(active.steps, active.scale) >= 2);
  }

  function findFreeSlot(priebeh) {
    const state = readState(priebeh);
    const cap = maxSongs(state.level);
    for (let i = 0; i < cap; i++) {
      const sid = SONG_SLOTS[i];
      const existing = state.songs.find((s) => s.id === sid);
      if (!existing || countNotes(existing.steps, existing.scale) < 2) return sid;
    }
    return null;
  }

  function copyToSlot(priebeh, slotId, patch = {}) {
    const state = ensure(priebeh);
    const slotIdx = SONG_SLOTS.indexOf(slotId);
    if (slotIdx < 0 || slotIdx >= maxSongs(state.level)) return null;
    let song = state.songs.find((s) => s.id === slotId);
    if (!song) {
      song = makeStarterSong(slotId, state.level);
      state.songs.push(song);
    }
    const prevScale = song.scale;
    const nextScale = patch.scale !== undefined ? sanitizeScale(patch.scale, state.level) : prevScale;
    const inferredLen = Array.isArray(patch.steps)
      ? (patch.steps.length === 32 ? 32 : (patch.steps.length === 16 ? 16 : 8))
      : song.steps.length;
    const nextLen = patch.length !== undefined
      ? normalizeLength(patch.length, state.level)
      : normalizeLength(inferredLen, state.level);
    const barCount = Math.max(1, Math.floor(nextLen / PAGE_STEPS));

    song.scale = nextScale;
    if (patch.instrument !== undefined) song.instrument = sanitizeInstrument(patch.instrument, state.level);
    if (patch.rhythm !== undefined) song.rhythm = sanitizeRhythm(patch.rhythm, state.level);
    if (patch.bpm !== undefined) song.bpm = clampBpm(patch.bpm);
    if (Array.isArray(patch.steps)) {
      song.steps = sanitizeSteps(patch.steps, nextLen, nextScale);
    } else {
      let base = song.steps.slice();
      if (prevScale !== nextScale) base = convertStepsScale(base, prevScale, nextScale);
      base = resizeSteps(base, nextLen);
      song.steps = sanitizeSteps(base, nextLen, nextScale);
    }
    if (patch.chords !== undefined) {
      song.chords = sanitizeChords(patch.chords, barCount, state.level);
    } else {
      song.chords = sanitizeChords(resizeSteps(song.chords || ["none"], barCount), barCount, state.level);
    }
    // Keep activeId, daySongId, nightSongId and all other slots untouched.
    priebeh.hudba = serializeState(state);
    return cloneSong(song);
  }

  function ensure(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return readState(null);
    const state = readState(priebeh);
    priebeh.hudba = serializeState(state);
    return state;
  }

  function nextLevelInfo(priebeh) {
    const state = readState(priebeh);
    const progress = state.guidedCount + state.challengesDone;
    const moods = state.guidedDone.length;
    if (state.level === 1) {
      return { level: 1, maxLevel: MAX_SHIPPED_LEVEL, nextLevel: 2, progress, needProgress: 3, moods, needMoods: 0 };
    }
    if (state.level === 2) {
      return { level: 2, maxLevel: MAX_SHIPPED_LEVEL, nextLevel: 3, progress, needProgress: 6, moods, needMoods: 3 };
    }
    if (state.level === 3) {
      return { level: 3, maxLevel: MAX_SHIPPED_LEVEL, nextLevel: 4, progress, needProgress: 10, moods, needMoods: 4 };
    }
    if (state.level === 4) {
      return { level: 4, maxLevel: MAX_SHIPPED_LEVEL, nextLevel: 5, progress, needProgress: 15, moods, needMoods: 6 };
    }
    return { level: state.level, maxLevel: MAX_SHIPPED_LEVEL, nextLevel: null, progress, needProgress: 15, moods, needMoods: 6 };
  }

  function activeSong(priebeh) {
    const state = readState(priebeh);
    const song = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
    return cloneSong(song);
  }

  function selectSong(priebeh, songId) {
    const state = ensure(priebeh);
    const slotCap = maxSongs(state.level);
    const idx = SONG_SLOTS.indexOf(songId);
    if (idx < 0 || idx >= slotCap) return null;
    let song = state.songs.find((s) => s.id === songId);
    if (!song) {
      song = makeStarterSong(songId, state.level);
      state.songs.push(song);
    }
    state.activeId = song.id;
    if (!hasPlayableTownSong(state)) state.useTown = false;
    priebeh.hudba = serializeState(state);
    return cloneSong(song);
  }

  function slotPreview(priebeh, songId) {
    const state = readState(priebeh);
    const slotCap = maxSongs(state.level);
    const idx = SONG_SLOTS.indexOf(songId);
    if (idx < 0 || idx >= slotCap) return null;
    const existing = state.songs.find((s) => s.id === songId);
    return cloneSong(existing || makeStarterSong(songId, state.level));
  }

  function saveSong(priebeh, patch = {}) {
    const hasExplicitId = Boolean(patch && Object.prototype.hasOwnProperty.call(patch, "id") && patch.id !== undefined);
    if (hasExplicitId) {
      if (typeof patch.id !== "string") return null;
      const previewState = readState(priebeh);
      const explicitIdx = SONG_SLOTS.indexOf(patch.id);
      if (explicitIdx < 0 || explicitIdx >= maxSongs(previewState.level)) return null;
    }
    const state = ensure(priebeh);
    const targetId = hasExplicitId ? patch.id : state.activeId;
    let song = state.songs.find((s) => s.id === targetId);
    if (!song) {
      const slotIdx = SONG_SLOTS.indexOf(targetId);
      if (slotIdx >= 0 && slotIdx < maxSongs(state.level)) {
        song = makeStarterSong(targetId, state.level);
        state.songs.push(song);
        state.activeId = song.id;
      } else if (hasExplicitId) {
        return null;
      } else {
        song = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
      }
    }
    if (patch.activate === true && song && SONG_SLOTS.includes(song.id)) {
      state.activeId = song.id;
    }
    const prevScale = song.scale;
    const nextScale = patch.scale !== undefined ? sanitizeScale(patch.scale, state.level) : prevScale;
    const inferredLen = Array.isArray(patch.steps)
      ? (patch.steps.length === 32 ? 32 : (patch.steps.length === 16 ? 16 : 8))
      : song.steps.length;
    const nextLen = patch.length !== undefined
      ? normalizeLength(patch.length, state.level)
      : normalizeLength(inferredLen, state.level);
    const barCount = Math.max(1, Math.floor(nextLen / PAGE_STEPS));

    song.scale = nextScale;
    if (patch.instrument !== undefined) song.instrument = sanitizeInstrument(patch.instrument, state.level);
    if (patch.rhythm !== undefined) song.rhythm = sanitizeRhythm(patch.rhythm, state.level);
    if (patch.bpm !== undefined) song.bpm = clampBpm(patch.bpm);

    if (Array.isArray(patch.steps)) {
      song.steps = sanitizeSteps(patch.steps, nextLen, nextScale);
    } else {
      let base = song.steps.slice();
      if (prevScale !== nextScale) base = convertStepsScale(base, prevScale, nextScale);
      base = resizeSteps(base, nextLen);
      song.steps = sanitizeSteps(base, nextLen, nextScale);
    }

    if (patch.chords !== undefined) {
      song.chords = sanitizeChords(patch.chords, barCount, state.level);
    } else {
      song.chords = sanitizeChords(resizeSteps(song.chords || ["none"], barCount), barCount, state.level);
    }

    if (countNotes(song.steps, song.scale) < 2) {
      if (state.daySongId === song.id) state.daySongId = null;
      if (state.nightSongId === song.id) state.nightSongId = null;
      if (!hasPlayableTownSong(state)) state.useTown = false;
    }
    priebeh.hudba = serializeState(state);
    return cloneSong(song);
  }

  function setUseTown(priebeh, enabled) {
    const state = ensure(priebeh);
    if (!enabled) {
      state.useTown = false;
      priebeh.hudba = serializeState(state);
      return true;
    }
    if (!canUseTownMusic(priebeh) || !hasPlayableTownSong(state)) {
      state.useTown = false;
      priebeh.hudba = serializeState(state);
      return false;
    }
    state.useTown = true;
    priebeh.hudba = serializeState(state);
    return true;
  }

  function setTownSlot(priebeh, slot, songId) {
    if (slot !== "day" && slot !== "night") return false;
    if (!hasBellTower(priebeh)) return false;
    const state = ensure(priebeh);
    if (state.level < 5) return false;
    if (songId === null || songId === "") {
      if (slot === "day") state.daySongId = null;
      else state.nightSongId = null;
      priebeh.hudba = serializeState(state);
      return true;
    }
    const target = state.songs.find((s) => s.id === songId);
    if (!target || countNotes(target.steps, target.scale) < 2) return false;
    if (slot === "day") state.daySongId = target.id;
    else state.nightSongId = target.id;
    state.useTown = true;
    priebeh.hudba = serializeState(state);
    return true;
  }

  function guidedTemplate(id) {
    return GUIDED_TEMPLATES.find((t) => t.id === id) || GUIDED_TEMPLATES[0];
  }

  function normalizeParts(partsIdx) {
    const out = [0, 0, 0, 0];
    if (!Array.isArray(partsIdx)) return out;
    for (let i = 0; i < 4; i++) {
      const n = Math.floor(Number(partsIdx[i]) || 0);
      out[i] = ((n % MOTIFS_PER_PART) + MOTIFS_PER_PART) % MOTIFS_PER_PART;
    }
    return out;
  }

  function partsFromIndex(variantIndex) {
    let idx = ((Math.floor(Number(variantIndex) || 0) % GUIDED_VARIATIONS_PER_MOOD) + GUIDED_VARIATIONS_PER_MOOD) % GUIDED_VARIATIONS_PER_MOOD;
    const out = [0, 0, 0, 0];
    for (let i = 3; i >= 0; i--) {
      out[i] = idx % MOTIFS_PER_PART;
      idx = Math.floor(idx / MOTIFS_PER_PART);
    }
    return out;
  }

  function indexFromParts(partsIdx) {
    const parts = normalizeParts(partsIdx);
    return ((parts[0] * 5 + parts[1]) * 5 + parts[2]) * 5 + parts[3];
  }

  function nextVariationIndex(currentIndex, step = 137) {
    const cur = ((Math.floor(Number(currentIndex) || 0) % GUIDED_VARIATIONS_PER_MOOD) + GUIDED_VARIATIONS_PER_MOOD) % GUIDED_VARIATIONS_PER_MOOD;
    return (cur + step) % GUIDED_VARIATIONS_PER_MOOD;
  }

  function guidedBarSteps(tpl, parts) {
    const steps = [];
    for (let i = 0; i < GUIDED_PARTS.length; i++) {
      const pair = tpl.parts[GUIDED_PARTS[i]][parts[i]];
      steps.push(pair[0], pair[1]);
    }
    return steps;
  }

  function guidedVariation(templateId, partsIdx = [0, 0, 0, 0], tempoIdx = 0, opts = null) {
    const tpl = guidedTemplate(templateId);
    const parts = Array.isArray(partsIdx) ? normalizeParts(partsIdx) : partsFromIndex(partsIdx);
    const tIdx = ((Math.floor(Number(tempoIdx) || 0) % tpl.bpms.length) + tpl.bpms.length) % tpl.bpms.length;
    const level = opts && opts.level ? clampLevel(opts.level) : MAX_SHIPPED_LEVEL;
    const scale = opts && opts.scale ? sanitizeScale(opts.scale, level) : "pentatonic";
    const length = opts && (opts.length === 32 || opts.length === 16) ? normalizeLength(opts.length, level) : 8;
    const rhythm = opts && opts.rhythm ? sanitizeRhythm(opts.rhythm, level) : "none";
    const instrument = opts && opts.instrument ? sanitizeInstrument(opts.instrument, level) : tpl.instrument;
    const barCount = Math.max(1, Math.floor(length / PAGE_STEPS));
    const chords = opts && Array.isArray(opts.chords)
      ? sanitizeChords(opts.chords, barCount, level)
      : new Array(barCount).fill("none");

    let steps = guidedBarSteps(tpl, parts);
    if (length >= 16) {
      const answerParts = [
        (parts[0] + 1) % MOTIFS_PER_PART,
        (parts[1] + 2) % MOTIFS_PER_PART,
        (parts[2] + 1) % MOTIFS_PER_PART,
        parts[3],
      ];
      steps = steps.concat(guidedBarSteps(tpl, answerParts));
    }
    if (length === 32) {
      const b1Parts = [
        (parts[0] + 2) % MOTIFS_PER_PART,
        (parts[1] + 3) % MOTIFS_PER_PART,
        (parts[2] + 2) % MOTIFS_PER_PART,
        (parts[3] + 1) % MOTIFS_PER_PART,
      ];
      const b2Parts = [
        (parts[0] + 3) % MOTIFS_PER_PART,
        parts[1],
        (parts[2] + 4) % MOTIFS_PER_PART,
        parts[3],
      ];
      steps = steps.concat(guidedBarSteps(tpl, b1Parts), guidedBarSteps(tpl, b2Parts));
    }
    if (scale !== "pentatonic") {
      steps = convertStepsScale(steps, "pentatonic", scale);
      if (scale === "major" && steps[5] >= 0) steps[5] = steps[5] === 4 ? 3 : steps[5];
      if (scale === "minor" && steps[steps.length - 1] >= 0) steps[steps.length - 1] = 0;
    }

    const variantIndex = indexFromParts(parts);
    return {
      id: tpl.id,
      variantIndex,
      variantNumber: variantIndex + 1,
      parts,
      tempoIdx: tIdx,
      bpm: tpl.bpms[tIdx],
      tempoId: tpl.tempoId,
      instrument,
      scale,
      rhythm,
      chords,
      length,
      steps,
    };
  }

  function guidedNextBeat(draftSteps, confirmedRests, templateIdOrSteps, scaleId = "pentatonic") {
    const targetLen = Array.isArray(templateIdOrSteps)
      ? (templateIdOrSteps.length === 32 ? 32 : (templateIdOrSteps.length === 16 ? 16 : 8))
      : 8;
    const targetSteps = Array.isArray(templateIdOrSteps)
      ? sanitizeSteps(templateIdOrSteps, targetLen, scaleId)
      : guidedTemplate(templateIdOrSteps).steps;
    const total = targetSteps.length;
    const draft = sanitizeSteps(draftSteps, total, scaleId);
    let completed = 0;
    let nextBeat = -1;
    let expectedNote = -1;
    let isRest = false;
    for (let i = 0; i < total; i++) {
      const target = targetSteps[i];
      const ok = target === -1
        ? draft[i] === -1 && Boolean(confirmedRests?.[i])
        : draft[i] === target;
      if (ok) {
        completed++;
      } else if (nextBeat === -1) {
        nextBeat = i;
        expectedNote = target;
        isRest = target === -1;
      }
    }
    return {
      total,
      completed,
      nextBeat,
      expectedNote,
      isRest,
      done: completed === total,
    };
  }

  function markGuidedComplete(priebeh, templateId, applySong = false, variation = null) {
    if (!VALID_TEMPLATE_IDS.has(templateId)) return false;
    const state = ensure(priebeh);
    if (!state.guidedDone.includes(templateId)) state.guidedDone.push(templateId);
    state.guidedCount = Math.min(9999, Math.max(state.guidedDone.length, (state.guidedCount || 0) + 1));
    state.level = computeLevel(state.guidedCount, state.guidedDone.length, state.challengesDone, state.level, hasNorthDistrictL5(priebeh));
    if (applySong) {
      const tpl = guidedTemplate(templateId);
      const song = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
      const scale = sanitizeScale(variation?.scale || "pentatonic", state.level);
      const vLen = variation?.steps?.length === 32 ? 32 : (variation?.steps?.length === 16 ? 16 : 8);
      const len = normalizeLength(vLen, state.level);
      const barCount = Math.max(1, Math.floor(len / PAGE_STEPS));
      const steps = Array.isArray(variation?.steps) ? sanitizeSteps(variation.steps, len, scale) : tpl.steps.slice();
      const bpm = variation?.bpm !== undefined ? clampBpm(variation.bpm) : tpl.bpm;
      song.steps = steps;
      song.bpm = bpm;
      song.scale = scale;
      song.instrument = sanitizeInstrument(variation?.instrument || tpl.instrument, state.level);
      song.rhythm = sanitizeRhythm(variation?.rhythm || "none", state.level);
      song.chords = sanitizeChords(variation?.chords, barCount, state.level);
    }
    priebeh.hudba = serializeState(state);
    if (state.level >= 2) grantHomePianoIfEarned(priebeh);
    return true;
  }

  function isBakeryJingleReady(steps) {
    return countNotes(steps) >= 4 && distinctNotes(steps) >= 2;
  }

  function completeBakeryJingle(priebeh, candidateSteps) {
    if (!hasBellTower(priebeh)) return false;
    const state = ensure(priebeh);
    const song = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
    const len = Array.isArray(candidateSteps)
      ? (candidateSteps.length === 32 ? 32 : (candidateSteps.length === 16 ? 16 : 8))
      : song.steps.length;
    const steps = Array.isArray(candidateSteps)
      ? sanitizeSteps(candidateSteps, len, song.scale)
      : song.steps;
    if (!isBakeryJingleReady(steps)) return false;
    if (Array.isArray(candidateSteps)) song.steps = steps;
    state.bakeryJingle = true;
    priebeh.hudba = serializeState(state);
    return true;
  }

  function isSquareJingleReady(songOrSteps) {
    const isArr = Array.isArray(songOrSteps);
    const steps = isArr ? songOrSteps : (songOrSteps?.steps || []);
    const scale = isArr ? "pentatonic" : (songOrSteps?.scale || "pentatonic");
    const rhythm = isArr ? "none" : (songOrSteps?.rhythm || "none");
    const notes = countNotes(steps);
    const dist = distinctNotes(steps);
    return (notes >= 8 && dist >= 3) || (dist >= 4 && (steps.length >= 16 || scale !== "pentatonic" || rhythm !== "none"));
  }

  function completeSquareJingle(priebeh, candidateSong) {
    if (!hasBellTower(priebeh)) return false;
    const state = ensure(priebeh);
    if (state.level < 3) return false;
    const song = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
    if (!isSquareJingleReady(candidateSong || song)) return false;
    state.squareJingle = true;
    priebeh.hudba = serializeState(state);
    return true;
  }

  function isConcertJingleReady(songOrSteps) {
    const isArr = Array.isArray(songOrSteps);
    const steps = isArr ? songOrSteps : (songOrSteps?.steps || []);
    const chords = isArr ? [] : (songOrSteps?.chords || []);
    const notes = countNotes(steps);
    const dist = distinctNotes(steps);
    return (hasActiveChord(chords) && notes >= 6 && dist >= 3) || (steps.length >= 16 && notes >= 10 && dist >= 4);
  }

  function completeConcertJingle(priebeh, candidateSong) {
    if (!hasBellTower(priebeh)) return false;
    const state = ensure(priebeh);
    if (state.level < 4) return false;
    const song = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
    if (!isConcertJingleReady(candidateSong || song)) return false;
    state.concertJingle = true;
    priebeh.hudba = serializeState(state);
    return true;
  }

  function makeChallenge(seed = 0, level = 1) {
    const s = Math.abs(Math.floor(Number(seed) || 0));
    const lv = clampLevel(level);
    if (lv === 1) {
      if (s % 2 === 0) {
        const pair = COMPARE_PAIRS[Math.floor(s / 2) % COMPARE_PAIRS.length];
        return {
          type: "compare",
          notes: [pair[0], pair[1]],
          scale: "pentatonic",
          correct: pair[1] > pair[0] ? "higher" : "lower",
        };
      }
      const motif = ENDING_MOTIFS[Math.floor(s / 2) % ENDING_MOTIFS.length];
      return { type: "ending", notes: motif.slice(), scale: "pentatonic", correct: "any" };
    }

    if (lv === 2) {
      const cycle = ["compare", "rhythm", "ending", "rhythm"];
      const kind = cycle[s % cycle.length];
      if (kind === "rhythm") {
        const rid = RHYTHM_CHALLENGE_IDS[Math.floor(s / 2) % RHYTHM_CHALLENGE_IDS.length];
        return { type: "rhythm", rhythmId: rid, pattern: rhythmEntry(rid).pattern.slice(), options: RHYTHM_CHALLENGE_IDS.slice(), correct: rid };
      }
      if (kind === "compare") {
        const pair = COMPARE_PAIRS[Math.floor(s / 2) % COMPARE_PAIRS.length];
        return { type: "compare", notes: [pair[0], pair[1]], scale: "pentatonic", correct: pair[1] > pair[0] ? "higher" : "lower" };
      }
      const motif = ENDING_MOTIFS[Math.floor(s / 2) % ENDING_MOTIFS.length];
      return { type: "ending", notes: motif.slice(), scale: "pentatonic", correct: "any" };
    }

    if (lv === 3) {
      const cycle3 = ["mode", "interval", "rhythm", "compare", "ending"];
      const kind3 = cycle3[s % cycle3.length];
      if (kind3 === "mode") {
        const sc = Math.floor(s / cycle3.length) % 2 === 0 ? "major" : "minor";
        return { type: "mode", scale: sc, notes: [0, 2, 4, 7], correct: sc };
      }
      if (kind3 === "interval") {
        const item = INTERVAL_PAIRS[Math.floor(s / cycle3.length) % INTERVAL_PAIRS.length];
        return { type: "interval", scale: "major", notes: item.notes.slice(), correct: item.correct };
      }
      if (kind3 === "rhythm") {
        const rid = RHYTHM_CHALLENGE_IDS[Math.floor(s / cycle3.length) % RHYTHM_CHALLENGE_IDS.length];
        return { type: "rhythm", rhythmId: rid, pattern: rhythmEntry(rid).pattern.slice(), options: RHYTHM_CHALLENGE_IDS.slice(), correct: rid };
      }
      if (kind3 === "compare") {
        const pair = COMPARE_PAIRS[s % COMPARE_PAIRS.length];
        return { type: "compare", notes: [pair[0], pair[1]], scale: "pentatonic", correct: pair[1] > pair[0] ? "higher" : "lower" };
      }
      const motif = ENDING_MOTIFS[s % ENDING_MOTIFS.length];
      return { type: "ending", notes: motif.slice(), scale: "pentatonic", correct: "any" };
    }

    if (lv === 4) {
      const cycle4 = ["chord", "mode", "interval", "rhythm", "compare"];
      const kind4 = cycle4[s % cycle4.length];
      if (kind4 === "chord") {
        const item = CHORD_CHALLENGES[Math.floor(s / cycle4.length) % CHORD_CHALLENGES.length];
        return { type: "chord", chord: item.chord, scale: item.scale, notes: item.notes.slice(), options: ["I", "IV", "V", "vi"], correct: item.chord };
      }
      if (kind4 === "mode") {
        const sc = Math.floor(s / cycle4.length) % 2 === 0 ? "major" : "minor";
        return { type: "mode", scale: sc, notes: [0, 2, 4, 7], correct: sc };
      }
      if (kind4 === "interval") {
        const item = INTERVAL_PAIRS[s % INTERVAL_PAIRS.length];
        return { type: "interval", scale: "major", notes: item.notes.slice(), correct: item.correct };
      }
      if (kind4 === "rhythm") {
        const rid = RHYTHM_CHALLENGE_IDS[s % RHYTHM_CHALLENGE_IDS.length];
        return { type: "rhythm", rhythmId: rid, pattern: rhythmEntry(rid).pattern.slice(), options: RHYTHM_CHALLENGE_IDS.slice(), correct: rid };
      }
      const pair = COMPARE_PAIRS[s % COMPARE_PAIRS.length];
      return { type: "compare", notes: [pair[0], pair[1]], scale: "pentatonic", correct: pair[1] > pair[0] ? "higher" : "lower" };
    }

    // L5: syncopation, chord, mode, interval, rhythm
    const cycle5 = ["syncopation", "chord", "mode", "interval", "rhythm"];
    const kind5 = cycle5[s % cycle5.length];
    if (kind5 === "syncopation") {
      const item = SYNC_CHALLENGES[Math.floor(s / cycle5.length) % SYNC_CHALLENGES.length];
      return { type: "syncopation", pattern: item.pattern.slice(), correct: item.correct };
    }
    if (kind5 === "chord") {
      const item = CHORD_CHALLENGES[Math.floor(s / cycle5.length) % CHORD_CHALLENGES.length];
      return { type: "chord", chord: item.chord, scale: item.scale, notes: item.notes.slice(), options: ["I", "IV", "V", "vi"], correct: item.chord };
    }
    if (kind5 === "mode") {
      const sc = Math.floor(s / cycle5.length) % 2 === 0 ? "major" : "minor";
      return { type: "mode", scale: sc, notes: [0, 2, 4, 7], correct: sc };
    }
    if (kind5 === "interval") {
      const item = INTERVAL_PAIRS[s % INTERVAL_PAIRS.length];
      return { type: "interval", scale: "major", notes: item.notes.slice(), correct: item.correct };
    }
    const rid = RHYTHM_CHALLENGE_IDS[s % RHYTHM_CHALLENGE_IDS.length];
    return { type: "rhythm", rhythmId: rid, pattern: rhythmEntry(rid).pattern.slice(), options: RHYTHM_CHALLENGE_IDS.slice(), correct: rid };
  }

  function gradeChallenge(challenge, answer) {
    if (!challenge || typeof challenge !== "object") {
      return { ok: false, correct: null, type: "compare" };
    }
    if (challenge.type === "ending") {
      const n = Number(answer);
      const maxLen = scaleNotes(challenge.scale || "pentatonic").length;
      const ok = Number.isInteger(n) && n >= 0 && n < maxLen;
      return { ok, correct: ok ? n : 0, type: "ending" };
    }
    if (challenge.type === "rhythm") {
      const norm = RHYTHM_CHALLENGE_IDS.includes(answer) ? answer : "";
      return { ok: norm === challenge.correct, correct: challenge.correct, type: "rhythm" };
    }
    if (challenge.type === "mode") {
      const norm = answer === "major" || answer === "minor" ? answer : "";
      return { ok: norm === challenge.correct, correct: challenge.correct, type: "mode" };
    }
    if (challenge.type === "interval") {
      const norm = answer === "step" || answer === "leap" ? answer : "";
      return { ok: norm === challenge.correct, correct: challenge.correct, type: "interval" };
    }
    if (challenge.type === "chord") {
      const norm = ["I", "IV", "V", "vi"].includes(answer) ? answer : "";
      return { ok: norm === challenge.correct, correct: challenge.correct, type: "chord" };
    }
    if (challenge.type === "syncopation") {
      const norm = answer === "straight" || answer === "syncopated" ? answer : "";
      return { ok: norm === challenge.correct, correct: challenge.correct, type: "syncopation" };
    }
    const norm = answer === "higher" || answer === "lower" ? answer : "";
    return { ok: norm === challenge.correct, correct: challenge.correct, type: "compare" };
  }

  function readStoryMelody(priebeh) {
    return cloneStoryMelody(readState(priebeh).storyMelody);
  }

  function saveStoryMelody(priebeh, patch) {
    if (!hasDievcaStoryDone(priebeh)) return null;
    const clean = sanitizeStoryMelody(patch);
    if (!clean) return null;
    const state = ensure(priebeh);
    state.storyMelody = clean;
    priebeh.hudba = serializeState(state);
    return cloneStoryMelody(clean);
  }

  function recordChallengeWin(priebeh) {
    const state = ensure(priebeh);
    state.challengesDone = Math.min(9999, state.challengesDone + 1);
    state.level = computeLevel(state.guidedCount, state.guidedDone.length, state.challengesDone, state.level, hasNorthDistrictL5(priebeh));
    priebeh.hudba = serializeState(state);
    if (state.level >= 2) grantHomePianoIfEarned(priebeh);
    return state.challengesDone;
  }

  function activeTownSong(priebeh, isNight = false) {
    const state = readState(priebeh);
    if (!state.useTown) return null;
    let song = null;
    if (state.level >= 5) {
      const slotId = isNight ? state.nightSongId : state.daySongId;
      if (slotId) {
        const candidate = state.songs.find((s) => s.id === slotId);
        if (candidate && countNotes(candidate.steps, candidate.scale) >= 2) song = candidate;
      }
    }
    if (!song) song = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
    if (countNotes(song.steps, song.scale) < 2) return null;
    return cloneSong(song, { timeSlot: isNight ? "night" : "day" });
  }

  function townSignature(priebeh, isNight = false) {
    const song = activeTownSong(priebeh, isNight);
    if (!song) return "";
    const state = readState(priebeh);
    const hasDn = Boolean(state.level >= 5 && (state.daySongId || state.nightSongId));
    const hasCh = hasActiveChord(song.chords);
    if (song.scale === "pentatonic" && song.rhythm === "none" && !hasCh && !hasDn) {
      return `${song.instrument}:${song.bpm}:${song.steps.join(",")}`;
    }
    const base = `${song.instrument}:${song.bpm}:${song.scale}:${song.rhythm}:${song.steps.join(",")}`;
    if (!hasCh && !hasDn) return base;
    return `${song.id}:${song.timeSlot}:${base}:${song.chords.join("-")}`;
  }

  function byteSize(priebeh) {
    if (!priebeh || priebeh.hudba === undefined) return 0;
    return JSON.stringify(priebeh.hudba).length;
  }

  return Object.freeze({
    VERSION,
    MAX_SHIPPED_LEVEL,
    STEPS,
    PAGE_STEPS,
    ALLOWED_LENGTHS,
    SONG_SLOTS,
    MIN_BPM,
    MAX_BPM,
    DEFAULT_BPM,
    NOTES,
    MAJOR_NOTES,
    MINOR_NOTES,
    SCALES,
    RHYTHMS,
    CHORDS,
    CHORD_PRESETS,
    INSTRUMENTS,
    TEMPO_PRESETS,
    DEFAULT_STEPS,
    GUIDED_PARTS,
    MOTIFS_PER_PART,
    GUIDED_VARIATIONS_PER_MOOD,
    GUIDED_TOTAL_MELODIES,
    GUIDED_TOTAL_WITH_TEMPO,
    GUIDED_TOTAL_WITH_RHYTHM,
    GUIDED_TEMPLATES,
    clampBpm,
    scaleNotes,
    noteFreq,
    noteLabel,
    chordFreqs,
    chordNotesLabel,
    rhythmAt,
    sanitizeSteps,
    sanitizeChords,
    countNotes,
    distinctNotes,
    hasActiveChord,
    hasNorthDistrictL5,
    maxSongs,
    unlockedInstruments,
    unlockedScales,
    unlockedRhythms,
    unlockedLengths,
    unlockedChords,
    nextLevelInfo,
    STORY_DIEVCA_FOUND,
    hasEarlyAccess,
    grantHomePianoIfEarned,
    hasHomeStudio,
    hasDievcaStoryDone,
    readStoryMelody,
    saveStoryMelody,
    hasBellTower,
    canUseTownMusic,
    hasPlayableTownSong,
    findFreeSlot,
    copyToSlot,
    readState,
    ensure,
    activeSong,
    selectSong,
    slotPreview,
    saveSong,
    setUseTown,
    setTownSlot,
    guidedTemplate,
    partsFromIndex,
    indexFromParts,
    nextVariationIndex,
    guidedVariation,
    guidedNextBeat,
    markGuidedComplete,
    isBakeryJingleReady,
    completeBakeryJingle,
    isSquareJingleReady,
    completeSquareJingle,
    isConcertJingleReady,
    completeConcertJingle,
    makeChallenge,
    gradeChallenge,
    recordChallengeWin,
    activeTownSong,
    townSignature,
    byteSize,
  });
})();

if (typeof globalThis !== "undefined") globalThis.MusicRules = MusicRules;
