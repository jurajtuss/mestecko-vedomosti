"use strict";

/**
 * R09 · Umelecká škola vo zvonici (04) — čisté pravidlá pre uloženie v7.
 * Kompatibilné s prehliadačom aj Node.js (žiadne DOM/Audio závislosti).
 * Pripravené na budúce rozšírenie R10 (L2–L5: piano, flute, harp, marimba).
 */
const MusicRules = (() => {
  const VERSION = 1;
  const STEPS = 8;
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

  const GUIDED_PARTS = Object.freeze(["open", "build", "answer", "close"]);
  const MOTIFS_PER_PART = 5;
  const GUIDED_VARIATIONS_PER_MOOD = 625; // 5 ** 4
  const GUIDED_TOTAL_MELODIES = 3750; // 6 * 625
  const GUIDED_TOTAL_WITH_TEMPO = 11250; // 6 * 625 * 3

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

  function clampBpm(raw) {
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n)) return DEFAULT_BPM;
    return Math.max(MIN_BPM, Math.min(MAX_BPM, n));
  }

  function sanitizeNote(val) {
    if (val === null || val === undefined || val === "") return -1;
    const n = Math.round(Number(val));
    if (!Number.isInteger(n) || n < 0 || n >= NOTES.length) return -1;
    return n;
  }

  function sanitizeSteps(arr) {
    const out = new Array(STEPS).fill(-1);
    if (!Array.isArray(arr)) return out;
    for (let i = 0; i < STEPS; i++) out[i] = sanitizeNote(arr[i]);
    return out;
  }

  function countNotes(steps) {
    if (!Array.isArray(steps)) return 0;
    let total = 0;
    for (let i = 0; i < Math.min(STEPS, steps.length); i++) {
      const n = Number(steps[i]);
      if (Number.isInteger(n) && n >= 0 && n < NOTES.length) total++;
    }
    return total;
  }

  function distinctNotes(steps) {
    if (!Array.isArray(steps)) return 0;
    const seen = new Set();
    for (let i = 0; i < Math.min(STEPS, steps.length); i++) {
      const n = Number(steps[i]);
      if (Number.isInteger(n) && n >= 0 && n < NOTES.length) seen.add(n);
    }
    return seen.size;
  }

  function unlockedInstruments(level = 1) {
    const lv = Math.max(1, Math.min(5, Math.floor(Number(level) || 1)));
    return INSTRUMENTS.filter((item) => item.unlockLevel <= lv).map((item) => item.id);
  }

  function sanitizeInstrument(id, level = 1) {
    const allowed = unlockedInstruments(level);
    return typeof id === "string" && allowed.includes(id) ? id : allowed[0];
  }

  function hasEarlyAccess(priebeh) {
    return Boolean(priebeh && priebeh.prvyDom == null);
  }

  function hasHomeStudio(priebeh) {
    return Boolean(priebeh && priebeh.prvyDom == null && Array.isArray(priebeh.veci) && priebeh.veci.includes("obyvacka-08"));
  }

  function hasBellTower(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return false;
    if ((Number(priebeh.vystavba?.levels?.["04"]) || 0) > 0) return true;
    if ((Number(priebeh.vystavba?.steps?.domy) || 0) >= 4) return true;
    if (Array.isArray(priebeh.postaveneDomy) && priebeh.postaveneDomy.includes("04")) return true;
    if (Array.isArray(priebeh.mesto?.postaveneObjekty) && priebeh.mesto.postaveneObjekty.includes("04")) return true;
    if ((Number(priebeh.mesto?.urovneObjektov?.["04"]) || 0) > 0) return true;
    return false;
  }

  function canUseTownMusic(priebeh) {
    return hasBellTower(priebeh);
  }

  function normalizeSong(raw, level = 1) {
    const src = raw && typeof raw === "object" ? raw : {};
    const steps = Array.isArray(src.steps) ? sanitizeSteps(src.steps) : Array.from(DEFAULT_STEPS);
    return {
      id: typeof src.id === "string" && src.id.length > 0 && src.id.length <= 12 ? src.id : "s1",
      instrument: sanitizeInstrument(src.instrument, level),
      bpm: clampBpm(src.bpm ?? DEFAULT_BPM),
      steps,
    };
  }

  function readState(priebeh) {
    const raw = priebeh && typeof priebeh.hudba === "object" && priebeh.hudba !== null ? priebeh.hudba : {};
    const level = 1;
    const rawSongs = Array.isArray(raw.songs) && raw.songs.length > 0 ? raw.songs.slice(0, 1) : [{}];
    const songs = rawSongs.map((item) => normalizeSong(item, level));
    const activeId = songs.some((s) => s.id === raw.activeId) ? raw.activeId : songs[0].id;
    const song = songs.find((s) => s.id === activeId) || songs[0];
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
    const bakeryJingle = Boolean(raw.bakeryJingle);
    const useTown = Boolean(raw.useTown) && canUseTownMusic(priebeh) && countNotes(song.steps) >= 2;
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
    };
  }

  function ensure(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return readState(null);
    const state = readState(priebeh);
    priebeh.hudba = state;
    return state;
  }

  function activeSong(priebeh) {
    const state = readState(priebeh);
    const song = state.songs.find((s) => s.id === state.activeId) || state.songs[0];
    return { id: song.id, instrument: song.instrument, bpm: song.bpm, steps: song.steps.slice() };
  }

  function saveSong(priebeh, patch = {}) {
    const state = ensure(priebeh);
    const song = state.songs[0];
    if (Array.isArray(patch.steps)) song.steps = sanitizeSteps(patch.steps);
    if (patch.bpm !== undefined) song.bpm = clampBpm(patch.bpm);
    if (patch.instrument !== undefined) song.instrument = sanitizeInstrument(patch.instrument, state.level);
    if (countNotes(song.steps) < 2) state.useTown = false;
    priebeh.hudba = state;
    return { id: song.id, instrument: song.instrument, bpm: song.bpm, steps: song.steps.slice() };
  }

  function setUseTown(priebeh, enabled) {
    const state = ensure(priebeh);
    const song = state.songs[0];
    if (!enabled) {
      state.useTown = false;
      priebeh.hudba = state;
      return true;
    }
    if (!canUseTownMusic(priebeh) || countNotes(song.steps) < 2) {
      state.useTown = false;
      priebeh.hudba = state;
      return false;
    }
    state.useTown = true;
    priebeh.hudba = state;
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

  function guidedVariation(templateId, partsIdx = [0, 0, 0, 0], tempoIdx = 0) {
    const tpl = guidedTemplate(templateId);
    const parts = Array.isArray(partsIdx) ? normalizeParts(partsIdx) : partsFromIndex(partsIdx);
    const tIdx = ((Math.floor(Number(tempoIdx) || 0) % tpl.bpms.length) + tpl.bpms.length) % tpl.bpms.length;
    const steps = [];
    for (let i = 0; i < GUIDED_PARTS.length; i++) {
      const key = GUIDED_PARTS[i];
      const pair = tpl.parts[key][parts[i]];
      steps.push(pair[0], pair[1]);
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
      instrument: tpl.instrument,
      steps,
    };
  }

  function guidedNextBeat(draftSteps, confirmedRests, templateIdOrSteps) {
    const targetSteps = Array.isArray(templateIdOrSteps)
      ? sanitizeSteps(templateIdOrSteps)
      : guidedTemplate(templateIdOrSteps).steps;
    const draft = sanitizeSteps(draftSteps);
    let completed = 0;
    let nextBeat = -1;
    let expectedNote = -1;
    let isRest = false;
    for (let i = 0; i < STEPS; i++) {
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
      total: STEPS,
      completed,
      nextBeat,
      expectedNote,
      isRest,
      done: completed === STEPS,
    };
  }

  function markGuidedComplete(priebeh, templateId, applySong = true, variation = null) {
    if (!VALID_TEMPLATE_IDS.has(templateId)) return false;
    const state = ensure(priebeh);
    if (!state.guidedDone.includes(templateId)) state.guidedDone.push(templateId);
    state.guidedCount = Math.min(9999, Math.max(state.guidedDone.length, (state.guidedCount || 0) + 1));
    if (applySong) {
      const tpl = guidedTemplate(templateId);
      const steps = Array.isArray(variation?.steps) ? sanitizeSteps(variation.steps) : tpl.steps.slice();
      const bpm = variation?.bpm !== undefined ? clampBpm(variation.bpm) : tpl.bpm;
      state.songs[0].steps = steps;
      state.songs[0].bpm = bpm;
      state.songs[0].instrument = tpl.instrument;
    }
    priebeh.hudba = state;
    return true;
  }

  function isBakeryJingleReady(steps) {
    return countNotes(steps) >= 4 && distinctNotes(steps) >= 2;
  }

  function completeBakeryJingle(priebeh, candidateSteps) {
    if (!hasBellTower(priebeh)) return false;
    const state = ensure(priebeh);
    const steps = Array.isArray(candidateSteps) ? sanitizeSteps(candidateSteps) : state.songs[0].steps;
    if (!isBakeryJingleReady(steps)) return false;
    if (Array.isArray(candidateSteps)) state.songs[0].steps = steps;
    state.bakeryJingle = true;
    priebeh.hudba = state;
    return true;
  }

  function makeChallenge(seed = 0) {
    const s = Math.abs(Math.floor(Number(seed) || 0));
    if (s % 2 === 0) {
      const pair = COMPARE_PAIRS[Math.floor(s / 2) % COMPARE_PAIRS.length];
      return {
        type: "compare",
        notes: [pair[0], pair[1]],
        correct: pair[1] > pair[0] ? "higher" : "lower",
      };
    }
    const motif = ENDING_MOTIFS[Math.floor(s / 2) % ENDING_MOTIFS.length];
    return {
      type: "ending",
      notes: motif.slice(),
      correct: "any",
    };
  }

  function gradeChallenge(challenge, answer) {
    if (!challenge || typeof challenge !== "object") {
      return { ok: false, correct: null, type: "compare" };
    }
    if (challenge.type === "ending") {
      const n = Number(answer);
      const ok = Number.isInteger(n) && n >= 0 && n < NOTES.length;
      return { ok, correct: ok ? n : 0, type: "ending" };
    }
    const norm = answer === "higher" || answer === "lower" ? answer : "";
    return {
      ok: norm === challenge.correct,
      correct: challenge.correct,
      type: "compare",
    };
  }

  function recordChallengeWin(priebeh) {
    const state = ensure(priebeh);
    state.challengesDone = Math.min(9999, state.challengesDone + 1);
    priebeh.hudba = state;
    return state.challengesDone;
  }

  function activeTownSong(priebeh) {
    const state = readState(priebeh);
    if (!state.useTown) return null;
    const song = state.songs[0];
    if (countNotes(song.steps) < 2) return null;
    return { instrument: song.instrument, bpm: song.bpm, steps: song.steps.slice() };
  }

  function townSignature(priebeh) {
    const song = activeTownSong(priebeh);
    if (!song) return "";
    return `${song.instrument}:${song.bpm}:${song.steps.join(",")}`;
  }

  function byteSize(priebeh) {
    if (!priebeh || priebeh.hudba === undefined) return 0;
    return JSON.stringify(priebeh.hudba).length;
  }

  return Object.freeze({
    VERSION,
    STEPS,
    MIN_BPM,
    MAX_BPM,
    DEFAULT_BPM,
    NOTES,
    INSTRUMENTS,
    TEMPO_PRESETS,
    DEFAULT_STEPS,
    GUIDED_PARTS,
    MOTIFS_PER_PART,
    GUIDED_VARIATIONS_PER_MOOD,
    GUIDED_TOTAL_MELODIES,
    GUIDED_TOTAL_WITH_TEMPO,
    GUIDED_TEMPLATES,
    clampBpm,
    sanitizeSteps,
    countNotes,
    distinctNotes,
    unlockedInstruments,
    hasEarlyAccess,
    hasHomeStudio,
    hasBellTower,
    canUseTownMusic,
    readState,
    ensure,
    activeSong,
    saveSong,
    setUseTown,
    guidedTemplate,
    partsFromIndex,
    indexFromParts,
    nextVariationIndex,
    guidedVariation,
    guidedNextBeat,
    markGuidedComplete,
    isBakeryJingleReady,
    completeBakeryJingle,
    makeChallenge,
    gradeChallenge,
    recordChallengeWin,
    activeTownSong,
    townSignature,
    byteSize,
  });
})();

if (typeof globalThis !== "undefined") globalThis.MusicRules = MusicRules;
