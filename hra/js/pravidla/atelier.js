"use strict";

/**
 * R13 · Výtvarný ateliér — čisté pravidlá bez DOM pre uloženie v7 (<= 350 B JSON).
 * - Mestský erb a vejúca vlajka na 2K ostrove (Dom 06, STD, prístav) + hlavička Kroniky.
 * - Zarámované vektorové obrazy v Obývačke Domu 06 (až 3 uložené diela v galérii).
 * - Prirodzené odomykanie motívov praxou bez mincí + 16 bezpokutových výtvarných výziev.
 */
const AtelierRules = (() => {
  const MAX_GALLERY = 3;
  const GALLERY_SLOTS = Object.freeze(["a1", "a2", "a3"]);
  const ART_HOUSE_ID = "26";

  const COLORS = Object.freeze([
    Object.freeze({ id: "teal", hex: "#1f7a6e", tier: 1 }),
    Object.freeze({ id: "gold", hex: "#e5a93b", tier: 1 }),
    Object.freeze({ id: "coral", hex: "#dc6954", tier: 1 }),
    Object.freeze({ id: "sky", hex: "#4a93c9", tier: 1 }),
    Object.freeze({ id: "meadow", hex: "#5a9a52", tier: 1 }),
    Object.freeze({ id: "berry", hex: "#b84f78", tier: 1 }),
    Object.freeze({ id: "royal", hex: "#3553a8", tier: 2 }),
    Object.freeze({ id: "amber", hex: "#d97a2b", tier: 2 }),
    Object.freeze({ id: "mint", hex: "#53b4a0", tier: 2 }),
    Object.freeze({ id: "ivory", hex: "#f7efdc", tier: 3 }),
    Object.freeze({ id: "plum", hex: "#6f4685", tier: 3 }),
  ]);

  const COLOR_MAP = Object.freeze(Object.fromEntries(COLORS.map((c) => [c.id, c.hex])));

  const SHAPES = Object.freeze([
    Object.freeze({ id: "shield", tier: 1 }),
    Object.freeze({ id: "round", tier: 1 }),
    Object.freeze({ id: "banner", tier: 1 }),
    Object.freeze({ id: "diamond", tier: 1 }),
  ]);

  const PATTERNS = Object.freeze([
    Object.freeze({ id: "solid", tier: 1 }),
    Object.freeze({ id: "stripe_v", tier: 1 }),
    Object.freeze({ id: "stripe_h", tier: 1 }),
    Object.freeze({ id: "diag", tier: 1 }),
    Object.freeze({ id: "quarters", tier: 2 }),
    Object.freeze({ id: "chevron", tier: 2 }),
  ]);

  const SYMBOLS = Object.freeze([
    Object.freeze({ id: "star", icon: "★", tier: 1 }),
    Object.freeze({ id: "sun", icon: "☀", tier: 1 }),
    Object.freeze({ id: "tree", icon: "🌳", tier: 1 }),
    Object.freeze({ id: "book", icon: "📖", tier: 1 }),
    Object.freeze({ id: "note", icon: "♪", tier: 1 }),
    Object.freeze({ id: "heart", icon: "♥", tier: 1 }),
    Object.freeze({ id: "anchor", icon: "⚓", tier: 2 }),
    Object.freeze({ id: "compass", icon: "🧭", tier: 2 }),
    Object.freeze({ id: "crown", icon: "♛", tier: 2 }),
    Object.freeze({ id: "rocket", icon: "🚀", tier: 3 }),
    Object.freeze({ id: "owl", icon: "🦉", tier: 3 }),
    Object.freeze({ id: "palette", icon: "🎨", tier: 3 }),
  ]);

  const BORDERS = Object.freeze([
    Object.freeze({ id: "plain", stroke: "#d9c293", width: 2.5, tier: 1 }),
    Object.freeze({ id: "gold", stroke: "#d79e31", width: 3.5, tier: 1 }),
    Object.freeze({ id: "double", stroke: "#b97f21", width: 4.5, tier: 2 }),
  ]);

  const SKIES = Object.freeze([
    Object.freeze({ id: "sunny", top: "#66b6ea", bottom: "#dff2fc", tier: 1 }),
    Object.freeze({ id: "sunset", top: "#df6e5d", bottom: "#f9cf7e", tier: 1 }),
    Object.freeze({ id: "night", top: "#1e325c", bottom: "#466497", tier: 1 }),
    Object.freeze({ id: "dawn", top: "#8da2db", bottom: "#fce0c5", tier: 1 }),
  ]);

  const LANDS = Object.freeze([
    Object.freeze({ id: "hills", tier: 1 }),
    Object.freeze({ id: "sea", tier: 1 }),
    Object.freeze({ id: "meadow", tier: 1 }),
    Object.freeze({ id: "mountains", tier: 1 }),
  ]);

  const MOTIFS = Object.freeze([
    Object.freeze({ id: "house", tier: 1 }),
    Object.freeze({ id: "tree", tier: 1 }),
    Object.freeze({ id: "boat", tier: 1 }),
    Object.freeze({ id: "flower", tier: 1 }),
    Object.freeze({ id: "castle", tier: 1 }),
    Object.freeze({ id: "balloon", tier: 1 }),
    Object.freeze({ id: "lighthouse", tier: 2 }),
    Object.freeze({ id: "rainbow", tier: 2 }),
    Object.freeze({ id: "planet", tier: 3 }),
    Object.freeze({ id: "island", tier: 3 }),
  ]);

  const EXTRAS = Object.freeze([
    Object.freeze({ id: "sun", tier: 1 }),
    Object.freeze({ id: "clouds", tier: 1 }),
    Object.freeze({ id: "birds", tier: 1 }),
    Object.freeze({ id: "stars", tier: 1 }),
    Object.freeze({ id: "moon", tier: 2 }),
    Object.freeze({ id: "butterflies", tier: 2 }),
  ]);

  const FRAMES = Object.freeze([
    Object.freeze({ id: "wood", outer: "#7c5130", inner: "#c89b67", tier: 1 }),
    Object.freeze({ id: "gold", outer: "#a87419", inner: "#e9bf58", tier: 1 }),
    Object.freeze({ id: "teal", outer: "#19524c", inner: "#4aa095", tier: 1 }),
    Object.freeze({ id: "carved", outer: "#613d25", inner: "#e2bc6b", tier: 2 }),
    Object.freeze({ id: "royal", outer: "#2f275c", inner: "#ecc867", tier: 3 }),
  ]);

  const DEFAULT_CREST = Object.freeze({
    shape: "shield",
    pattern: "stripe_v",
    c1: "teal",
    c2: "gold",
    sym: "star",
    border: "gold",
  });

  const DEFAULT_ART = Object.freeze({
    id: "a1",
    sky: "sunny",
    land: "hills",
    motif: "house",
    extra: "sun",
    c1: "coral",
    c2: "gold",
    frame: "wood",
  });

  const BAKER_SHAPES = Object.freeze(["round", "shield", "banner"]);
  const BAKER_COLORS = Object.freeze(["coral", "gold", "teal", "sky", "meadow", "berry"]);
  const BAKER_MOTIFS = Object.freeze([
    Object.freeze({ id: "bread", icon: "🥖" }),
    Object.freeze({ id: "pretzel", icon: "🥨" }),
    Object.freeze({ id: "croissant", icon: "🥐" }),
    Object.freeze({ id: "wheat", icon: "🌾" }),
    Object.freeze({ id: "cake", icon: "🧁" }),
  ]);
  const BAKER_MOTIF_IDS = Object.freeze(BAKER_MOTIFS.map((m) => m.id));
  const DEFAULT_BAKER_SIGN = Object.freeze({
    shape: "round",
    c1: "gold",
    c2: "coral",
    motif: "bread",
  });

  // 16 visual zero-penalty challenges across 4 educational categories
  const CHALLENGES = Object.freeze([
    { id: "mix_orange", type: "mix", a: "#e0483e", b: "#f5c83d", options: ["#ef8528", "#4f8ed8", "#50a353"], correct: 0 },
    { id: "mix_green", type: "mix", a: "#3c7fd6", b: "#f5d040", options: ["#8e52b5", "#4ca35a", "#e87838"], correct: 1 },
    { id: "mix_purple", type: "mix", a: "#de4957", b: "#3c74cf", options: ["#ef9a30", "#65b36a", "#8e51b3"], correct: 2 },
    { id: "mix_pink", type: "mix", a: "#de4452", b: "#f8f4ec", options: ["#f29bb2", "#787c84", "#46a3a0"], correct: 0 },

    { id: "temp_warm", type: "temp", target: "warm", options: ["#4a93c9", "#ef7a36", "#3b667a"], correct: 1 },
    { id: "temp_cool", type: "temp", target: "cool", options: ["#dc6954", "#e5a93b", "#3988c9"], correct: 2 },
    { id: "temp_sun", type: "temp", target: "warm", options: ["#e8b33b", "#3d5fa8", "#488f9e"], correct: 0 },
    { id: "temp_sea", type: "temp", target: "cool", options: ["#d95742", "#2b8b9c", "#cf8c32"], correct: 1 },

    { id: "sym_heart", type: "symmetry", motif: "heart", options: ["heart", "boat", "flag"], correct: 0 },
    { id: "sym_star", type: "symmetry", motif: "star", options: ["cloud", "star", "bird"], correct: 1 },
    { id: "sym_house", type: "symmetry", motif: "house", options: ["wave", "flag", "house"], correct: 2 },
    { id: "sym_leaf", type: "symmetry", motif: "leaf", options: ["leaf", "spiral", "note"], correct: 0 },

    { id: "pat_ab", type: "pattern", seq: ["coral", "sky", "coral", "sky"], options: ["coral", "meadow", "gold"], correct: 0 },
    { id: "pat_aab", type: "pattern", seq: ["gold", "gold", "teal", "gold", "gold"], options: ["gold", "teal", "coral"], correct: 1 },
    { id: "pat_abc", type: "pattern", seq: ["berry", "sky", "meadow", "berry", "sky"], options: ["sky", "berry", "meadow"], correct: 2 },
    { id: "pat_alt", type: "pattern", seq: ["teal", "gold", "teal", "gold"], options: ["teal", "plum", "coral"], correct: 0 },
  ]);

  function colorHex(id, fallback = "#1f7a6e") {
    return COLOR_MAP[id] || fallback;
  }

  function hasEarlyAccess(priebeh) {
    return Boolean(priebeh && priebeh.prvyDom == null);
  }

  function hasArtHouse(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return false;
    if ((Number(priebeh.vystavba?.levels?.[ART_HOUSE_ID]) || 0) > 0) return true;
    if ((Number(priebeh.vystavba?.steps?.domy) || 0) >= 25) return true;
    if (Array.isArray(priebeh.postaveneDomy) && priebeh.postaveneDomy.includes(ART_HOUSE_ID)) return true;
    if (Array.isArray(priebeh.mesto?.postaveneObjekty) && priebeh.mesto.postaveneObjekty.includes(ART_HOUSE_ID)) return true;
    if ((Number(priebeh.mesto?.urovneObjektov?.[ART_HOUSE_ID]) || 0) > 0) return true;
    return false;
  }

  function hasBakeryBuilt(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return false;
    if (Number.isInteger(priebeh.prvyDom) && priebeh.prvyDom < 10) return false;
    if (typeof MestoStavba !== "undefined" && typeof MestoStavba.view === "function") {
      return (Number(MestoStavba.view(priebeh)?.urovneObjektov?.["07"]) || 0) > 0;
    }
    if ((Number(priebeh.vystavba?.steps?.domy) || 0) >= 6) return true;
    if ((Number(priebeh.vystavba?.levels?.["07"]) || 0) > 0) return true;
    if (Array.isArray(priebeh.postaveneDomy) && priebeh.postaveneDomy.includes("07")) return true;
    if ((Number(priebeh.mesto?.urovneObjektov?.["07"]) || 0) > 0) return true;
    return false;
  }

  function builtHouseCount(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return 0;
    const fromArr = Array.isArray(priebeh.postaveneDomy) ? priebeh.postaveneDomy.length : 0;
    const fromSteps = (Number(priebeh.vystavba?.steps?.domy) || 0) + (priebeh.prvyDom == null ? 1 : 0);
    return Math.max(fromArr, fromSteps);
  }

  function unlockTier(priebeh) {
    const done = Number(priebeh?.atelier?.challengesDone) || 0;
    const houses = builtHouseCount(priebeh);
    const hasHouse = hasArtHouse(priebeh);
    if (done >= 5 || houses >= 15 || hasHouse) return 3;
    if (done >= 2 || houses >= 5) return 2;
    return 1;
  }

  function allowed(list, tier) {
    return list.filter((it) => it.tier <= tier);
  }

  function sanitizePick(list, id, tier, fallback) {
    const ok = allowed(list, tier);
    if (typeof id === "string" && ok.some((it) => it.id === id)) return id;
    if (ok.some((it) => it.id === fallback)) return fallback;
    return ok[0].id;
  }

  function normalizeCrest(raw, tier = 3) {
    const s = raw && typeof raw === "object" ? raw : {};
    return {
      shape: sanitizePick(SHAPES, s.shape, tier, DEFAULT_CREST.shape),
      pattern: sanitizePick(PATTERNS, s.pattern, tier, DEFAULT_CREST.pattern),
      c1: sanitizePick(COLORS, s.c1, tier, DEFAULT_CREST.c1),
      c2: sanitizePick(COLORS, s.c2, tier, DEFAULT_CREST.c2),
      sym: sanitizePick(SYMBOLS, s.sym, tier, DEFAULT_CREST.sym),
      border: sanitizePick(BORDERS, s.border, tier, DEFAULT_CREST.border),
    };
  }

  function normalizeArt(raw, fallbackId = "a1", tier = 3) {
    const s = raw && typeof raw === "object" ? raw : {};
    const id = typeof s.id === "string" && GALLERY_SLOTS.includes(s.id) ? s.id : fallbackId;
    return {
      id,
      sky: sanitizePick(SKIES, s.sky, tier, DEFAULT_ART.sky),
      land: sanitizePick(LANDS, s.land, tier, DEFAULT_ART.land),
      motif: sanitizePick(MOTIFS, s.motif, tier, DEFAULT_ART.motif),
      extra: sanitizePick(EXTRAS, s.extra, tier, DEFAULT_ART.extra),
      c1: sanitizePick(COLORS, s.c1, tier, DEFAULT_ART.c1),
      c2: sanitizePick(COLORS, s.c2, tier, DEFAULT_ART.c2),
      frame: sanitizePick(FRAMES, s.frame, tier, DEFAULT_ART.frame),
    };
  }

  function unpackCrest(raw) {
    if (typeof raw === "string") {
      const [shape, pattern, c1, c2, sym, border] = raw.split("|");
      return { shape, pattern, c1, c2, sym, border };
    }
    return raw;
  }

  function packCrest(c) {
    return [c.shape, c.pattern, c.c1, c.c2, c.sym, c.border].join("|");
  }

  function unpackArt(raw) {
    if (typeof raw === "string") {
      const [id, sky, land, motif, extra, c1, c2, frame] = raw.split("|");
      return { id, sky, land, motif, extra, c1, c2, frame };
    }
    return raw;
  }

  function packArt(a) {
    return [a.id, a.sky, a.land, a.motif, a.extra, a.c1, a.c2, a.frame].join("|");
  }

  function hasBakerStoryDone(stateOrPriebeh) {
    const p = stateOrPriebeh && typeof stateOrPriebeh === "object" && stateOrPriebeh.priebeh && typeof stateOrPriebeh.priebeh === "object"
      ? stateOrPriebeh.priebeh
      : stateOrPriebeh;
    if (!p || typeof p !== "object") return false;
    const u = p.ulohyObyvatelov;
    if (u && typeof u === "object") {
      if ((Number(u.hotove?.pekar) || 0) > 0) return true;
      if (u.pekar === true) return true;
    }
    const m = p.kronika?.milniky;
    if (Array.isArray(m) && m.some((e) => e && e.k === "story:pekar")) return true;
    if (m && !Array.isArray(m) && typeof m === "object" && m["story:pekar"]) return true;
    return false;
  }

  function normalizeBakerSign(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    const shape = BAKER_SHAPES.includes(s.shape) ? s.shape : DEFAULT_BAKER_SIGN.shape;
    const c1 = BAKER_COLORS.includes(s.c1) ? s.c1 : DEFAULT_BAKER_SIGN.c1;
    const c2 = BAKER_COLORS.includes(s.c2) ? s.c2 : DEFAULT_BAKER_SIGN.c2;
    const motif = BAKER_MOTIF_IDS.includes(s.motif) ? s.motif : DEFAULT_BAKER_SIGN.motif;
    return { shape, c1, c2, motif };
  }

  function unpackBakerSign(raw) {
    if (!raw) return null;
    if (typeof raw === "string") {
      const parts = raw.split("|");
      if (parts.length !== 4) return null;
      const [shape, c1, c2, motif] = parts;
      if (!BAKER_SHAPES.includes(shape) || !BAKER_COLORS.includes(c1) || !BAKER_COLORS.includes(c2) || !BAKER_MOTIF_IDS.includes(motif)) {
        return null;
      }
      return { shape, c1, c2, motif };
    }
    if (typeof raw === "object") {
      if (!BAKER_SHAPES.includes(raw.shape) || !BAKER_COLORS.includes(raw.c1) || !BAKER_COLORS.includes(raw.c2) || !BAKER_MOTIF_IDS.includes(raw.motif)) {
        return null;
      }
      return { shape: raw.shape, c1: raw.c1, c2: raw.c2, motif: raw.motif };
    }
    return null;
  }

  function packBakerSign(sign) {
    const s = normalizeBakerSign(sign);
    return [s.shape, s.c1, s.c2, s.motif].join("|");
  }

  function readState(priebeh) {
    const tier = unlockTier(priebeh);
    const raw = priebeh?.atelier && typeof priebeh.atelier === "object" ? priebeh.atelier : null;
    const rawGallery = Array.isArray(raw?.gallery) ? raw.gallery : [];
    const seen = new Set();
    const gallery = [];
    for (let i = 0; i < rawGallery.length && gallery.length < MAX_GALLERY; i++) {
      const slot = normalizeArt(unpackArt(rawGallery[i]), GALLERY_SLOTS[gallery.length], tier);
      if (seen.has(slot.id)) continue;
      seen.add(slot.id);
      gallery.push(slot);
    }
    if (!gallery.length) gallery.push(normalizeArt(DEFAULT_ART, "a1", tier));
    const activeArtId = typeof raw?.activeArtId === "string" && gallery.some((g) => g.id === raw.activeArtId)
      ? raw.activeArtId
      : gallery[0].id;
    const solvedTypes = Array.isArray(raw?.solvedTypes)
      ? [...new Set(raw.solvedTypes.filter((x) => typeof x === "string" && ["mix", "temp", "symmetry", "pattern"].includes(x)))]
      : [];
    const challengesDone = Math.max(0, Math.min(999, Math.floor(Number(raw?.challengesDone) || 0)));
    const rawNext = raw?.c;
    const nextChallengeIdx = Number.isInteger(rawNext) && rawNext >= 0 && rawNext < CHALLENGES.length
      ? rawNext
      : (challengesDone % CHALLENGES.length);
    return {
      v: 1,
      tier,
      crest: normalizeCrest(unpackCrest(raw?.crest), tier),
      crestSaved: Boolean(raw?.crestSaved),
      activeArtId,
      hangInHome: Boolean(raw?.hangInHome),
      gallery,
      challengesDone,
      nextChallengeIdx,
      solvedTypes,
      bakerSign: unpackBakerSign(raw?.b ?? raw?.bakerSign),
    };
  }

  function packForSave(st) {
    const out = {
      v: 1,
      crest: packCrest(st.crest),
      crestSaved: Boolean(st.crestSaved),
      activeArtId: st.activeArtId,
      hangInHome: Boolean(st.hangInHome),
      gallery: st.gallery.slice(0, MAX_GALLERY).map(packArt),
      challengesDone: st.challengesDone,
      solvedTypes: st.solvedTypes.slice(0, 4),
    };
    const nextIdx = Number.isInteger(st.nextChallengeIdx) && st.nextChallengeIdx >= 0 && st.nextChallengeIdx < CHALLENGES.length
      ? st.nextChallengeIdx
      : 0;
    if (out.challengesDone > 0 || nextIdx > 0) out.c = nextIdx;
    if (st.bakerSign) out.b = packBakerSign(st.bakerSign);
    return out;
  }

  function readBakerSign(stateOrPriebeh) {
    const p = stateOrPriebeh && typeof stateOrPriebeh === "object" && stateOrPriebeh.priebeh && typeof stateOrPriebeh.priebeh === "object"
      ? stateOrPriebeh.priebeh
      : stateOrPriebeh;
    if (!p || typeof p !== "object") return null;
    const raw = p.atelier && typeof p.atelier === "object" ? p.atelier : null;
    return unpackBakerSign(raw?.b ?? raw?.bakerSign);
  }

  function saveBakerSign(priebeh, raw) {
    if (!priebeh || typeof priebeh !== "object" || priebeh.prvyDom != null || !hasBakerStoryDone(priebeh)) {
      return false;
    }
    const st = ensure(priebeh);
    st.bakerSign = normalizeBakerSign(raw);
    priebeh.atelier = packForSave(st);
    return true;
  }

  function ensure(priebeh) {
    const st = readState(priebeh);
    priebeh.atelier = packForSave(st);
    return st;
  }

  function hasSavedCrest(priebeh) {
    return Boolean(priebeh?.atelier?.crestSaved);
  }

  function activeIslandCrest(priebeh) {
    if (!hasSavedCrest(priebeh)) return null;
    const st = readState(priebeh);
    return st.crest;
  }

  function crestSignature(priebeh) {
    const c = activeIslandCrest(priebeh);
    if (!c) return "";
    return [c.shape, c.pattern, c.c1, c.c2, c.sym, c.border].join(":");
  }

  function activePicture(priebeh) {
    const st = readState(priebeh);
    return st.gallery.find((g) => g.id === st.activeArtId) || st.gallery[0];
  }

  function homePictureSignature(priebeh) {
    const st = readState(priebeh);
    if (!st.hangInHome) return "empty";
    const a = st.gallery.find((g) => g.id === st.activeArtId) || st.gallery[0];
    return [a.id, a.sky, a.land, a.motif, a.extra, a.c1, a.c2, a.frame].join(":");
  }

  function saveCrest(priebeh, patch) {
    if (!priebeh || priebeh.prvyDom != null) return false;
    const st = ensure(priebeh);
    st.crest = normalizeCrest({ ...st.crest, ...(patch || {}) }, st.tier);
    st.crestSaved = true;
    priebeh.atelier = packForSave(st);
    if (typeof MestoKronika !== "undefined" && typeof MestoKronika.recordMilestone === "function") {
      MestoKronika.recordMilestone(priebeh, "art:crest");
    } else {
      const d = new Date();
      const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (!priebeh.kronika || typeof priebeh.kronika !== "object" || Array.isArray(priebeh.kronika)) {
        priebeh.kronika = { milniky: [], pokorene: [], karty: [] };
      }
      if (!Array.isArray(priebeh.kronika.milniky)) priebeh.kronika.milniky = [];
      if (!priebeh.kronika.milniky.some((e) => e && e.k === "art:crest")) {
        priebeh.kronika.milniky.push({ k: "art:crest", d: stamp });
      }
    }
    return true;
  }

  function savePicture(priebeh, patch, hang = true) {
    if (!priebeh || priebeh.prvyDom != null) return false;
    if (patch?.id !== undefined && !GALLERY_SLOTS.includes(patch.id)) return false;
    const st = ensure(priebeh);
    const id = patch?.id !== undefined ? patch.id : st.activeArtId;
    const existingIdx = st.gallery.findIndex((g) => g.id === id);
    const base = existingIdx >= 0 ? st.gallery[existingIdx] : { ...DEFAULT_ART, id };
    const next = normalizeArt({ ...base, ...(patch || {}), id }, id, st.tier);
    if (existingIdx >= 0) st.gallery[existingIdx] = next;
    else if (st.gallery.length < MAX_GALLERY) st.gallery.push(next);
    else return false;
    st.activeArtId = id;
    st.hangInHome = Boolean(hang);
    priebeh.atelier = packForSave(st);
    return true;
  }

  function selectPicture(priebeh, slotId) {
    if (!priebeh || !GALLERY_SLOTS.includes(slotId)) return false;
    const st = ensure(priebeh);
    if (!st.gallery.some((g) => g.id === slotId)) {
      if (st.gallery.length < MAX_GALLERY) {
        st.gallery.push(normalizeArt({ ...DEFAULT_ART, id: slotId }, slotId, st.tier));
      } else {
        return false;
      }
    }
    st.activeArtId = slotId;
    priebeh.atelier = packForSave(st);
    return true;
  }

  function setHangInHome(priebeh, hang) {
    if (!priebeh || priebeh.prvyDom != null) return false;
    const st = ensure(priebeh);
    st.hangInHome = Boolean(hang);
    priebeh.atelier = packForSave(st);
    return true;
  }

  function recordChallengeWin(priebeh, type, challengeIdx) {
    if (!priebeh || priebeh.prvyDom != null) return { saved: false, unlockedTier: 1 };
    const beforeTier = unlockTier(priebeh);
    const st = ensure(priebeh);
    st.challengesDone = Math.min(999, st.challengesDone + 1);
    const baseIdx = Number.isInteger(challengeIdx) && challengeIdx >= 0 && challengeIdx < CHALLENGES.length
      ? challengeIdx
      : st.nextChallengeIdx;
    const len = CHALLENGES.length;
    const dist = (baseIdx - st.nextChallengeIdx + len) % len;
    if (dist < Math.floor(len / 2)) {
      st.nextChallengeIdx = (baseIdx + 1) % len;
    }
    if (["mix", "temp", "symmetry", "pattern"].includes(type) && !st.solvedTypes.includes(type)) {
      st.solvedTypes.push(type);
    }
    priebeh.atelier = packForSave(st);
    const afterTier = unlockTier(priebeh);
    return {
      saved: true,
      challengesDone: st.challengesDone,
      nextChallengeIdx: st.nextChallengeIdx,
      tier: afterTier,
      leveledUp: afterTier > beforeTier,
    };
  }

  function nextUnlockInfo(priebeh) {
    const tier = unlockTier(priebeh);
    const done = Number(priebeh?.atelier?.challengesDone) || 0;
    if (tier === 1) return { tier: 1, nextTier: 2, have: done, need: 2 };
    if (tier === 2) return { tier: 2, nextTier: 3, have: done, need: 5 };
    return { tier: 3, nextTier: 3, have: done, need: 5 };
  }

  // ---- Vector SVG Renderers (100% offline, crisp at any DPR) ----
  function shapePath(shape) {
    if (shape === "round") return "M50,8 A42,42 0 1,0 50,92 A42,42 0 1,0 50,8 Z";
    if (shape === "banner") return "M16,10 H84 V78 L50,94 L16,78 Z";
    if (shape === "diamond") return "M50,6 L92,50 L50,94 L8,50 Z";
    return "M14,12 H86 V48 C86,74 68,87 50,94 C32,87 14,74 14,48 Z";
  }

  function symbolSvg(sym, cx, cy, size, fill = "#fff9ec") {
    const s = size / 40;
    const tr = `translate(${cx},${cy}) scale(${s.toFixed(3)})`;
    switch (sym) {
      case "sun":
        return `<g transform="${tr}" fill="${fill}" stroke="${fill}" stroke-width="2.4" stroke-linecap="round"><circle cx="0" cy="0" r="8"/><path d="M0-17v5M0 12v5M-17 0h5M12 0h5M-12-12l3.5 3.5M8.5 8.5L12 12M12-12l-3.5 3.5M-8.5 8.5L-12 12"/></g>`;
      case "tree":
        return `<g transform="${tr}"><rect x="-3.5" y="4" width="7" height="12" rx="1.5" fill="#7c5130"/><circle cx="0" cy="-4" r="10.5" fill="#4f9b53"/><circle cx="-7" cy="1" r="7" fill="#5fb05d"/><circle cx="7" cy="1" r="7" fill="#468e4d"/></g>`;
      case "book":
        return `<g transform="${tr}" fill="${fill}" stroke="#173c39" stroke-width="1.4"><path d="M0-8c-6-4-12-3-16 0v18c4-3 10-4 16 0z"/><path d="M0-8c6-4 12-3 16 0v18c-4-3-10-4-16 0z"/></g>`;
      case "note":
        return `<g transform="${tr}" fill="${fill}"><circle cx="-5" cy="9" r="5.5"/><circle cx="10" cy="5" r="5.5"/><path d="M0 9V-12L15-16V5H11V-11L4-9V9z"/></g>`;
      case "heart":
        return `<path transform="${tr}" fill="${fill}" d="M0 14C-16 3-17-12-7-13C-2-13 0-9 0-7C0-9 2-13 7-13C17-12 16 3 0 14Z"/>`;
      case "anchor":
        return `<g transform="${tr}" fill="none" stroke="${fill}" stroke-width="3.2" stroke-linecap="round"><circle cx="0" cy="-11" r="3.5"/><path d="M0-7v21M-8-3h16M-12 5c0 7 6 10 12 10s12-3 12-10"/></g>`;
      case "compass":
        return `<g transform="${tr}"><circle cx="0" cy="0" r="14" fill="none" stroke="${fill}" stroke-width="2.6"/><polygon points="0,-11 4,0 0,3 -4,0" fill="#e8584a"/><polygon points="0,11 4,0 0,-3 -4,0" fill="${fill}"/></g>`;
      case "crown":
        return `<path transform="${tr}" fill="${fill}" stroke="#926311" stroke-width="1.3" d="M-15 10L-17-7L-7 2L0-12L7 2L17-7L15 10Z"/>`;
      case "rocket":
        return `<g transform="${tr}"><path d="M0-16C7-8 9 1 7 10H-7C-9 1-7-8 0-16Z" fill="${fill}"/><circle cx="0" cy="-2" r="3.6" fill="#4a93c9"/><path d="M-7 5L-13 11L-6 11Z M7 5L13 11L6 11Z" fill="#e05c45"/><path d="M-4 10L0 17L4 10Z" fill="#f5b83d"/></g>`;
      case "owl":
        return `<g transform="${tr}"><ellipse cx="0" cy="2" rx="11" ry="12" fill="#8b6645"/><circle cx="-4.5" cy="-2" r="4" fill="${fill}"/><circle cx="4.5" cy="-2" r="4" fill="${fill}"/><circle cx="-4.5" cy="-2" r="1.8" fill="#173c39"/><circle cx="4.5" cy="-2" r="1.8" fill="#173c39"/><polygon points="0,1 -2.5,5 2.5,5" fill="#e5a93b"/><path d="M-9-8L-4-12L-1-8Z M9-8L4-12L1-8Z" fill="#6d4c31"/></g>`;
      case "palette":
        return `<g transform="${tr}"><ellipse cx="0" cy="1" rx="15" ry="11.5" fill="${fill}"/><circle cx="-7" cy="-2" r="2.6" fill="#dc6954"/><circle cx="0" cy="-5" r="2.6" fill="#e5a93b"/><circle cx="7" cy="-1" r="2.6" fill="#4a93c9"/><circle cx="-4" cy="5" r="2.6" fill="#5a9a52"/><circle cx="6" cy="6" r="2.8" fill="#173c39"/></g>`;
      case "star":
      default:
        return `<polygon transform="${tr}" fill="${fill}" points="0,-16 4.4,-5.4 15.8,-4.5 7,3 9.7,14.2 0,8.2 -9.7,14.2 -7,3 -15.8,-4.5 -4.4,-5.4"/>`;
    }
  }

  function patternSvg(pattern, c1, c2) {
    const h1 = colorHex(c1, "#1f7a6e");
    const h2 = colorHex(c2, "#e5a93b");
    if (pattern === "stripe_v") return `<rect width="100" height="100" fill="${h1}"/><rect x="50" width="50" height="100" fill="${h2}"/>`;
    if (pattern === "stripe_h") return `<rect width="100" height="100" fill="${h1}"/><rect y="50" width="100" height="50" fill="${h2}"/>`;
    if (pattern === "diag") return `<rect width="100" height="100" fill="${h1}"/><polygon points="0,100 100,0 100,100" fill="${h2}"/>`;
    if (pattern === "quarters") return `<rect width="100" height="100" fill="${h1}"/><rect x="50" width="50" height="50" fill="${h2}"/><rect y="50" width="50" height="50" fill="${h2}"/>`;
    if (pattern === "chevron") return `<rect width="100" height="100" fill="${h1}"/><polygon points="0,72 50,36 100,72 100,100 50,64 0,100" fill="${h2}"/>`;
    return `<rect width="100" height="100" fill="${h1}"/>`;
  }

  let svgUid = 0;

  function crestSvg(rawCrest, size = 120) {
    const c = normalizeCrest(rawCrest, 3);
    const br = BORDERS.find((b) => b.id === c.border) || BORDERS[0];
    const p = shapePath(c.shape);
    const clipId = `erb_${c.shape}_${c.pattern}_${c.c1}_${c.c2}_${++svgUid}`;
    const symFill = (c.c1 === "ivory" || c.c2 === "ivory") ? "#173c39" : "#fff9ec";
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" class="atelier-erb-svg">` +
      `<defs><clipPath id="${clipId}"><path d="${p}"/></clipPath></defs>` +
      `<g clip-path="url(#${clipId})">${patternSvg(c.pattern, c.c1, c.c2)}</g>` +
      `<path d="${p}" fill="none" stroke="${br.stroke}" stroke-width="${br.width}" stroke-linejoin="round"/>` +
      (br.id === "double" ? `<path d="${p}" fill="none" stroke="#fff4d8" stroke-width="1.2" transform="translate(50,50) scale(0.88) translate(-50,-50)"/>` : "") +
      symbolSvg(c.sym, 50, 48, 42, symFill) +
      `</svg>`;
  }

  function pictureSvg(rawArt, w = 240, h = 180) {
    const a = normalizeArt(rawArt, "a1", 3);
    const sky = SKIES.find((s) => s.id === a.sky) || SKIES[0];
    const fr = FRAMES.find((f) => f.id === a.frame) || FRAMES[0];
    const col1 = colorHex(a.c1, "#dc6954");
    const col2 = colorHex(a.c2, "#e5a93b");
    const gid = `asky_${a.sky}_${a.id}`;
    let extra = "";
    if (a.extra === "sun") extra = `<circle cx="192" cy="44" r="18" fill="#ffe17c"/><circle cx="192" cy="44" r="24" fill="rgba(255,225,124,0.28)"/>`;
    else if (a.extra === "moon") extra = `<path d="M196 28a16 16 0 1 0 14 23a12 12 0 1 1 -14-23z" fill="#fff2c2"/>`;
    else if (a.extra === "clouds") extra = `<g fill="rgba(255,253,246,0.92)"><ellipse cx="64" cy="42" rx="22" ry="11"/><ellipse cx="82" cy="46" rx="18" ry="9"/><ellipse cx="176" cy="48" rx="20" ry="10"/><ellipse cx="192" cy="44" rx="16" ry="8"/></g>`;
    else if (a.extra === "birds") extra = `<g fill="none" stroke="#1f3b45" stroke-width="2" stroke-linecap="round"><path d="M52 44q6-6 12 0q6-6 12 0"/><path d="M168 38q5-5 10 0q5-5 10 0"/><path d="M188 56q4-4 8 0q4-4 8 0"/></g>`;
    else if (a.extra === "stars") extra = `<g fill="#fff6c7"><circle cx="44" cy="34" r="2.2"/><circle cx="88" cy="28" r="1.8"/><circle cx="136" cy="40" r="2.4"/><circle cx="196" cy="34" r="2"/><circle cx="168" cy="58" r="1.6"/><circle cx="62" cy="60" r="1.6"/></g>`;
    else if (a.extra === "butterflies") extra = `<g><ellipse cx="64" cy="66" rx="6" ry="4" fill="${col2}" transform="rotate(-20 64 66)"/><ellipse cx="72" cy="66" rx="6" ry="4" fill="${col1}" transform="rotate(20 72 66)"/><ellipse cx="182" cy="70" rx="5" ry="3.5" fill="${col1}" transform="rotate(-20 182 70)"/><ellipse cx="189" cy="70" rx="5" ry="3.5" fill="${col2}" transform="rotate(20 189 70)"/></g>`;

    let land = "";
    if (a.land === "sea") {
      land = `<rect x="12" y="114" width="216" height="54" fill="#2c84b4"/><path d="M12 126q24-6 48 0t48 0t48 0t48 0t24 0" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.5"/><path d="M12 146q30-5 60 0t60 0t60 0t36 0" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="2"/>`;
    } else if (a.land === "mountains") {
      land = `<polygon points="12,168 68,82 128,168" fill="#5e7c94"/><polygon points="52,107 68,82 84,107 75,103 68,109 61,103" fill="#f4f1ea"/><polygon points="94,168 164,74 228,168" fill="#4f6c82"/><polygon points="145,100 164,74 183,100 174,95 164,102 154,95" fill="#f4f1ea"/><rect x="12" y="138" width="216" height="30" fill="#5d9454"/>`;
    } else if (a.land === "meadow") {
      land = `<path d="M12 118Q120 104 228 118V168H12Z" fill="#6bab57"/><path d="M12 140Q120 128 228 140V168H12Z" fill="#579348"/><circle cx="44" cy="148" r="3" fill="${col2}"/><circle cx="192" cy="144" r="3" fill="${col1}"/><circle cx="166" cy="154" r="2.6" fill="#fff8dc"/>`;
    } else {
      land = `<path d="M12 124Q72 92 140 126T228 118V168H12Z" fill="#6ca058"/><path d="M12 138Q108 112 228 136V168H12Z" fill="#518445"/>`;
    }

    let motif = "";
    if (a.motif === "house") {
      motif = `<rect x="92" y="98" width="56" height="44" fill="#f6ead0" stroke="#7c5c3e" stroke-width="2"/><polygon points="84,100 120,66 156,100" fill="${col1}"/><rect x="112" y="118" width="16" height="24" rx="2" fill="#7c5130"/><rect x="100" y="106" width="10" height="10" fill="${col2}"/><rect x="130" y="106" width="10" height="10" fill="${col2}"/>`;
    } else if (a.motif === "tree") {
      motif = `<rect x="113" y="104" width="14" height="40" rx="3" fill="#7a4f2d"/><circle cx="120" cy="84" r="26" fill="#468f4c"/><circle cx="98" cy="96" r="18" fill="${col2}" opacity="0.22"/><circle cx="101" cy="94" r="18" fill="#58a556"/><circle cx="139" cy="94" r="18" fill="#3e8246"/><circle cx="114" cy="78" r="4" fill="${col1}"/><circle cx="132" cy="88" r="4" fill="${col1}"/>`;
    } else if (a.motif === "boat") {
      motif = `<path d="M84 126h72l-10 20H94z" fill="${col1}"/><rect x="118" y="70" width="4" height="56" fill="#6b4426"/><polygon points="122,74 122,120 154,120" fill="#fffaf0"/><polygon points="118,80 118,118 92,118" fill="${col2}"/>`;
    } else if (a.motif === "flower") {
      motif = `<rect x="117" y="102" width="6" height="46" rx="3" fill="#3c7f3f"/><ellipse cx="106" cy="128" rx="12" ry="6" fill="#5ca454" transform="rotate(-24 106 128)"/><ellipse cx="134" cy="124" rx="12" ry="6" fill="#4b9246" transform="rotate(24 134 124)"/>` +
        `<circle cx="120" cy="76" r="12" fill="${col1}"/><circle cx="138" cy="88" r="12" fill="${col1}"/><circle cx="132" cy="108" r="12" fill="${col1}"/><circle cx="108" cy="108" r="12" fill="${col1}"/><circle cx="102" cy="88" r="12" fill="${col1}"/><circle cx="120" cy="93" r="12" fill="${col2}"/>`;
    } else if (a.motif === "castle") {
      motif = `<rect x="86" y="88" width="68" height="56" fill="#eee1c4" stroke="#80694c" stroke-width="2"/><rect x="78" y="72" width="22" height="72" fill="#e6d6b4"/><rect x="140" y="72" width="22" height="72" fill="#e6d6b4"/><polygon points="75,72 89,52 103,72" fill="${col1}"/><polygon points="137,72 151,52 165,72" fill="${col1}"/><path d="M111 144v-20a9 9 0 0 1 18 0v20z" fill="#6b4426"/><rect x="114" y="96" width="12" height="12" fill="${col2}"/>`;
    } else if (a.motif === "balloon") {
      motif = `<path d="M112 114h16v14h-16z" fill="#916036"/><line x1="114" y1="100" x2="115" y2="114" stroke="#6b4426" stroke-width="1.5"/><line x1="126" y1="100" x2="125" y2="114" stroke="#6b4426" stroke-width="1.5"/><ellipse cx="120" cy="76" rx="26" ry="29" fill="${col1}"/><path d="M120 47c-10 12-10 46 0 58c10-12 10-46 0-58z" fill="${col2}"/>`;
    } else if (a.motif === "lighthouse") {
      motif = `<polygon points="104,142 112,72 128,72 136,142" fill="#fffaf0"/><polygon points="107,118 133,118 131,102 109,102" fill="${col1}"/><polygon points="110,90 130,90 128,76 112,76" fill="${col1}"/><rect x="112" y="62" width="16" height="11" fill="${col2}"/><polygon points="108,62 120,48 132,62" fill="${col1}"/>`;
    } else if (a.motif === "rainbow") {
      motif = `<path d="M56 132A64 64 0 0 1 184 132" fill="none" stroke="${col1}" stroke-width="10"/><path d="M68 132A52 52 0 0 1 172 132" fill="none" stroke="${col2}" stroke-width="10"/><path d="M80 132A40 40 0 0 1 160 132" fill="none" stroke="#4da3d4" stroke-width="10"/><path d="M92 132A28 28 0 0 1 148 132" fill="none" stroke="#68ad59" stroke-width="10"/>`;
    } else if (a.motif === "planet") {
      motif = `<ellipse cx="120" cy="94" rx="44" ry="11" fill="none" stroke="${col2}" stroke-width="6" transform="rotate(-14 120 94)"/><circle cx="120" cy="92" r="24" fill="${col1}"/><path d="M82 103A44 11 -14 0 0 158 84" fill="none" stroke="${col2}" stroke-width="6"/>`;
    } else if (a.motif === "island") {
      motif = `<ellipse cx="120" cy="134" rx="54" ry="18" fill="#ebd399"/><rect x="116" y="88" width="7" height="40" rx="3" fill="#825632"/><path d="M120 88q-20-12-30 2M120 88q22-14 32 0M120 88q-10-20-26-16M120 88q12-20 28-14" fill="none" stroke="#4b964c" stroke-width="6" stroke-linecap="round"/><circle cx="102" cy="126" r="8" fill="${col1}"/>`;
    }

    return `<svg viewBox="0 0 240 180" width="${w}" height="${h}" aria-hidden="true" class="atelier-obraz-svg">` +
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${sky.top}"/><stop offset="100%" stop-color="${sky.bottom}"/></linearGradient></defs>` +
      `<rect x="0" y="0" width="240" height="180" rx="8" fill="${fr.outer}"/>` +
      `<rect x="7" y="7" width="226" height="166" rx="4" fill="${fr.inner}"/>` +
      (fr.id === "carved" || fr.id === "royal" ? `<rect x="4" y="4" width="232" height="172" rx="6" fill="none" stroke="#fff0b8" stroke-width="1.4" stroke-dasharray="6 4"/>` : "") +
      `<rect x="12" y="12" width="216" height="156" fill="url(#${gid})"/>` +
      `${extra}${land}${motif}` +
      `<rect x="12" y="12" width="216" height="156" fill="none" stroke="rgba(23,60,57,0.18)" stroke-width="1.5"/>` +
      `</svg>`;
  }

  // ---- Canvas2D Renderers (pre-baked into tiny offscreen caches) ----
  function drawFlagCanvas(ctx, rawCrest, x, y, w, h, wavePhase = 0) {
    const c = normalizeCrest(rawCrest, 3);
    const h1 = colorHex(c.c1, "#1f7a6e");
    const h2 = colorHex(c.c2, "#e5a93b");
    const symObj = SYMBOLS.find((s) => s.id === c.sym) || SYMBOLS[0];
    const poleX = x + 4;
    const topY = y + 3;
    const botY = y + h;
    ctx.save();
    // Pole shadow + wooden pole + golden finial
    ctx.strokeStyle = "rgba(18,36,34,0.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(poleX + 1.2, botY);
    ctx.lineTo(poleX + 1.2, topY + 2);
    ctx.stroke();

    ctx.strokeStyle = "#6e4c2e";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(poleX, botY);
    ctx.lineTo(poleX, topY + 2);
    ctx.stroke();

    ctx.fillStyle = "#e8b94d";
    ctx.beginPath();
    ctx.arc(poleX, topY + 1.2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Waving flag cloth
    const fw = Math.max(18, w - 7);
    const fh = 15;
    const fy = topY + 3.5;
    const dy1 = Math.sin(wavePhase) * 2.2;
    const dy2 = Math.cos(wavePhase + 0.8) * 2.6;
    ctx.beginPath();
    ctx.moveTo(poleX + 1, fy);
    ctx.bezierCurveTo(poleX + fw * 0.45, fy - dy1, poleX + fw * 0.72, fy + dy2, poleX + fw, fy + dy1 * 0.6);
    ctx.lineTo(poleX + fw, fy + fh + dy1 * 0.6);
    ctx.bezierCurveTo(poleX + fw * 0.72, fy + fh + dy2, poleX + fw * 0.45, fy + fh - dy1, poleX + 1, fy + fh);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = h1;
    ctx.fillRect(poleX, fy - 5, fw + 4, fh + 10);
    ctx.fillStyle = h2;
    if (c.pattern === "stripe_v") {
      ctx.fillRect(poleX + fw * 0.5, fy - 5, fw * 0.6, fh + 10);
    } else if (c.pattern === "diag") {
      ctx.beginPath();
      ctx.moveTo(poleX - 1, fy + fh + 5);
      ctx.lineTo(poleX - 1, fy + fh);
      ctx.lineTo(poleX, fy + fh);
      ctx.lineTo(poleX + fw, fy);
      ctx.lineTo(poleX + fw + 4, fy - 5);
      ctx.lineTo(poleX + fw + 4, fy + fh + 5);
      ctx.closePath();
      ctx.fill();
    } else if (c.pattern === "stripe_h") {
      ctx.fillRect(poleX, fy + fh * 0.5, fw + 4, fh * 0.8);
    } else if (c.pattern === "quarters") {
      ctx.fillRect(poleX + fw * 0.5, fy - 5, fw * 0.6, fh * 0.5 + 5);
      ctx.fillRect(poleX, fy + fh * 0.5, fw * 0.5, fh * 0.8);
    } else if (c.pattern === "chevron") {
      ctx.beginPath();
      ctx.moveTo(poleX, fy + fh);
      ctx.lineTo(poleX + fw * 0.5, fy + fh * 0.35);
      ctx.lineTo(poleX + fw, fy + fh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = c.border === "plain" ? "#efe2c0" : "#d99e2d";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Crisp symbol mark in center
    ctx.fillStyle = (c.c1 === "ivory" || c.c2 === "ivory") ? "#173c39" : "#fff9ec";
    ctx.font = "bold 9px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symObj.icon === "🌳" ? "♣" : (symObj.icon === "🚀" ? "▲" : (symObj.icon === "🦉" ? "◆" : (symObj.icon === "🎨" ? "●" : (symObj.icon === "⚓" ? "†" : (symObj.icon === "🧭" ? "✦" : symObj.icon))))), poleX + fw * 0.52, fy + fh * 0.52 + dy2 * 0.25);
    ctx.restore();
  }

  function traceBakerShape(ctx, shape, bx, by, bw, bh) {
    const cx = bx + bw / 2;
    const cy = by + bh / 2;
    ctx.beginPath();
    if (shape === "round") {
      ctx.arc(cx, cy, Math.min(bw, bh) * 0.48, 0, Math.PI * 2);
    } else if (shape === "banner") {
      ctx.moveTo(bx + bw * 0.08, by + bh * 0.04);
      ctx.lineTo(bx + bw * 0.92, by + bh * 0.04);
      ctx.lineTo(bx + bw * 0.92, by + bh * 0.72);
      ctx.lineTo(cx, by + bh * 0.96);
      ctx.lineTo(bx + bw * 0.08, by + bh * 0.72);
      ctx.closePath();
    } else {
      // shield
      ctx.moveTo(cx, by + bh * 0.04);
      ctx.lineTo(bx + bw * 0.92, by + bh * 0.14);
      ctx.lineTo(bx + bw * 0.88, by + bh * 0.56);
      ctx.quadraticCurveTo(bx + bw * 0.8, by + bh * 0.86, cx, by + bh * 0.96);
      ctx.quadraticCurveTo(bx + bw * 0.2, by + bh * 0.86, bx + bw * 0.12, by + bh * 0.56);
      ctx.lineTo(bx + bw * 0.08, by + bh * 0.14);
      ctx.closePath();
    }
  }

  function drawBakerMotifCanvas(ctx, motifId, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    const s = r / 12;
    ctx.scale(s, s);
    if (motifId === "pretzel") {
      ctx.strokeStyle = "#8f511c";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-7.2, -1.5);
      ctx.bezierCurveTo(-9, -8.5, -1.6, -9, 0, -2.5);
      ctx.bezierCurveTo(1.6, -9, 9, -8.5, 7.2, -1.5);
      ctx.bezierCurveTo(5.5, 4.2, -3.4, 7.5, -7.2, -1.5);
      ctx.closePath();
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = "#6e390e";
      ctx.beginPath();
      ctx.moveTo(-5.5, 4.5);
      ctx.lineTo(5.5, -2.2);
      ctx.moveTo(5.5, 4.5);
      ctx.lineTo(-5.5, -2.2);
      ctx.stroke();
      ctx.fillStyle = "#fff8e8";
      for (const [dx, dy] of [[-3.3, -4], [3.3, -4], [0, 2.2]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (motifId === "croissant") {
      ctx.fillStyle = "#d98b34";
      ctx.strokeStyle = "#7f4615";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-8.8, 3);
      ctx.quadraticCurveTo(-8.2, -6.5, 0, -7);
      ctx.quadraticCurveTo(8.2, -6.5, 8.8, 3);
      ctx.quadraticCurveTo(6.2, 1.4, 4.2, 4.8);
      ctx.quadraticCurveTo(0, 2, -4.2, 4.8);
      ctx.quadraticCurveTo(-6.2, 1.4, -8.8, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#9c581c";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-3.2, -5.6); ctx.lineTo(-3.6, 3.2);
      ctx.moveTo(0, -6.8); ctx.lineTo(0, 2.6);
      ctx.moveTo(3.2, -5.6); ctx.lineTo(3.6, 3.2);
      ctx.stroke();
    } else if (motifId === "wheat") {
      ctx.strokeStyle = "#7f5112";
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 8.5);
      ctx.lineTo(0, -7.2);
      ctx.stroke();
      ctx.fillStyle = "#e8b84b";
      for (const [gx, gy, ang] of [
        [-3.4, 3, -0.62], [3.4, 3, 0.62],
        [-3.1, -1.8, -0.56], [3.1, -1.8, 0.56],
        [0, -6.2, 0],
      ]) {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.1, 3.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (motifId === "cake") {
      ctx.fillStyle = "#c97d42";
      ctx.strokeStyle = "#73421c";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-5.8, 1); ctx.lineTo(5.8, 1); ctx.lineTo(4.2, 8); ctx.lineTo(-4.2, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f28fa3";
      ctx.strokeStyle = "#9e4358";
      ctx.beginPath();
      ctx.moveTo(-6.8, 1.2);
      ctx.quadraticCurveTo(-6.4, -4.5, 0, -5.4);
      ctx.quadraticCurveTo(6.4, -4.5, 6.8, 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d94444";
      ctx.strokeStyle = "#7c1d1d";
      ctx.beginPath();
      ctx.arc(0, -6.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // bread loaf
      ctx.fillStyle = "#d88f3b";
      ctx.strokeStyle = "#7f4818";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-8.4, 3.2);
      ctx.quadraticCurveTo(-8.2, -6.2, 0, -6.2);
      ctx.quadraticCurveTo(8.2, -6.2, 8.4, 3.2);
      ctx.quadraticCurveTo(8.2, 7.2, 0, 7.2);
      ctx.quadraticCurveTo(-8.2, 7.2, -8.4, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#f8d89c";
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.4, -4.2); ctx.lineTo(-2.8, -0.5);
      ctx.moveTo(-0.4, -4.8); ctx.lineTo(1.1, -0.5);
      ctx.moveTo(3.5, -4.2); ctx.lineTo(4.9, -0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBakerSignCanvas(ctx, rawSign, x, y, w, h) {
    const s = normalizeBakerSign(rawSign);
    const h1 = colorHex(s.c1, "#e5a93b");
    const h2 = colorHex(s.c2, "#dc6954");
    const bx = x + 5;
    const by = y + 7;
    const bw = Math.max(14, w - 7);
    const bh = Math.max(16, h - 9);
    const cx = bx + bw / 2;
    const cy = by + bh * 0.48;
    ctx.save();
    // Wrought-iron wall mount bracket on left facade edge
    ctx.strokeStyle = "rgba(18,28,28,0.34)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + 2.8, y + 3.2);
    ctx.lineTo(x + w - 2.2, y + 4.4);
    ctx.stroke();

    ctx.fillStyle = "#3c352f";
    ctx.fillRect(x + 1, y + 1.5, 3, Math.max(11, h * 0.42));
    ctx.strokeStyle = "#4d433b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 2.5, y + 4);
    ctx.lineTo(x + w - 2, y + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 2.5, y + Math.max(10, h * 0.34));
    ctx.quadraticCurveTo(x + 6, y + 6, x + Math.max(10, w * 0.36), y + 4);
    ctx.stroke();

    // Two tiny golden hanging rings
    ctx.strokeStyle = "#d9a23b";
    ctx.lineWidth = 1.4;
    for (const rx of [bx + bw * 0.28, bx + bw * 0.72]) {
      ctx.beginPath();
      ctx.moveTo(rx, y + 4);
      ctx.lineTo(rx, by + 2.5);
      ctx.stroke();
    }

    // Soft drop shadow behind hanging signboard
    ctx.save();
    ctx.translate(1.2, 1.8);
    traceBakerShape(ctx, s.shape, bx, by, bw, bh);
    ctx.fillStyle = "rgba(18,28,28,0.3)";
    ctx.fill();
    ctx.restore();

    // Painted signboard clipped to chosen shape
    ctx.save();
    traceBakerShape(ctx, s.shape, bx, by, bw, bh);
    ctx.clip();
    ctx.fillStyle = h1;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = h2;
    ctx.fillRect(bx, by + bh * 0.62, bw, bh * 0.42);
    const cr = Math.min(bw, bh) * 0.29;
    ctx.fillStyle = "#fff8e7";
    ctx.strokeStyle = h2;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Golden carved frame border + inner cream highlight
    traceBakerShape(ctx, s.shape, bx, by, bw, bh);
    ctx.strokeStyle = "#b97f21";
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";
    ctx.stroke();

    drawBakerMotifCanvas(ctx, s.motif, cx, cy, Math.min(bw, bh) * 0.22);
    ctx.restore();
  }

  function drawPictureCanvas(ctx, rawArt, x, y, w, h, isEmpty = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 240, h / 180);
    if (isEmpty) {
      // Empty warm wooden frame inviting the child to hang their own art
      ctx.fillStyle = "rgba(30,24,18,0.22)";
      ctx.fillRect(4, 6, 240, 180);
      ctx.fillStyle = "#8a5c37";
      ctx.fillRect(0, 0, 240, 180);
      ctx.fillStyle = "#d5aa72";
      ctx.fillRect(7, 7, 226, 166);
      ctx.fillStyle = "#f4ebd7";
      ctx.fillRect(14, 14, 212, 152);
      ctx.strokeStyle = "rgba(138,92,55,0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(24, 24, 192, 132);
      ctx.setLineDash([]);
      ctx.font = "44px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🎨", 120, 92);
      ctx.restore();
      return;
    }

    const a = normalizeArt(rawArt, "a1", 3);
    const sky = SKIES.find((s) => s.id === a.sky) || SKIES[0];
    const fr = FRAMES.find((f) => f.id === a.frame) || FRAMES[0];
    const col1 = colorHex(a.c1, "#dc6954");
    const col2 = colorHex(a.c2, "#e5a93b");

    // Soft wall drop shadow
    ctx.fillStyle = "rgba(24, 20, 16, 0.25)";
    ctx.fillRect(4, 6, 240, 180);
    ctx.fillStyle = fr.outer;
    ctx.fillRect(0, 0, 240, 180);
    ctx.fillStyle = fr.inner;
    ctx.fillRect(7, 7, 226, 166);

    ctx.save();
    ctx.beginPath();
    ctx.rect(12, 12, 216, 156);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 12, 0, 168);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(1, sky.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(12, 12, 216, 156);

    // Extra sky details
    if (a.extra === "sun") {
      ctx.fillStyle = "rgba(255,225,124,0.28)";
      ctx.beginPath(); ctx.arc(192, 44, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe17c";
      ctx.beginPath(); ctx.arc(192, 44, 18, 0, Math.PI * 2); ctx.fill();
    } else if (a.extra === "moon") {
      ctx.fillStyle = "#fff2c2";
      ctx.beginPath(); ctx.arc(192, 44, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = sky.top;
      ctx.beginPath(); ctx.arc(199, 39, 13, 0, Math.PI * 2); ctx.fill();
    } else if (a.extra === "clouds") {
      ctx.fillStyle = "rgba(255,253,246,0.92)";
      ctx.beginPath(); ctx.ellipse(64, 42, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(82, 46, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(178, 46, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
    } else if (a.extra === "stars") {
      ctx.fillStyle = "#fff6c7";
      for (const [sx, sy, sr] of [[44, 34, 2.2], [88, 28, 1.8], [136, 40, 2.4], [196, 34, 2], [168, 58, 1.6], [62, 60, 1.6]]) {
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
    } else if (a.extra === "birds") {
      ctx.strokeStyle = "#1f3b45"; ctx.lineWidth = 2; ctx.lineCap = "round";
      for (const [bx, by, bw] of [[52, 44, 6], [168, 38, 5], [188, 56, 4]]) {
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + bw, by - bw, bx + 2 * bw, by); ctx.quadraticCurveTo(bx + 3 * bw, by - bw, bx + 4 * bw, by); ctx.stroke();
      }
    } else if (a.extra === "butterflies") {
      ctx.fillStyle = col2; ctx.beginPath(); ctx.ellipse(64, 66, 6, 4, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col1; ctx.beginPath(); ctx.ellipse(72, 66, 6, 4, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col1; ctx.beginPath(); ctx.ellipse(182, 70, 5, 3.5, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col2; ctx.beginPath(); ctx.ellipse(189, 70, 5, 3.5, 0.3, 0, Math.PI * 2); ctx.fill();
    }

    // Land
    if (a.land === "sea") {
      ctx.fillStyle = "#2c84b4"; ctx.fillRect(12, 114, 216, 54);
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(12, 128); ctx.bezierCurveTo(60, 120, 120, 136, 228, 126); ctx.stroke();
    } else if (a.land === "mountains") {
      ctx.fillStyle = "#5e7c94"; ctx.beginPath(); ctx.moveTo(12, 168); ctx.lineTo(68, 82); ctx.lineTo(128, 168); ctx.fill();
      ctx.fillStyle = "#f4f1ea"; ctx.beginPath(); ctx.moveTo(52, 107); ctx.lineTo(68, 82); ctx.lineTo(84, 107); ctx.fill();
      ctx.fillStyle = "#4f6c82"; ctx.beginPath(); ctx.moveTo(94, 168); ctx.lineTo(164, 74); ctx.lineTo(228, 168); ctx.fill();
      ctx.fillStyle = "#f4f1ea"; ctx.beginPath(); ctx.moveTo(145, 100); ctx.lineTo(164, 74); ctx.lineTo(183, 100); ctx.fill();
      ctx.fillStyle = "#5d9454"; ctx.fillRect(12, 138, 216, 30);
    } else if (a.land === "meadow") {
      ctx.fillStyle = "#6bab57"; ctx.fillRect(12, 114, 216, 54);
      ctx.fillStyle = "#579348"; ctx.fillRect(12, 138, 216, 30);
      ctx.fillStyle = col2; ctx.beginPath(); ctx.arc(44, 148, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col1; ctx.beginPath(); ctx.arc(192, 144, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#6ca058"; ctx.beginPath(); ctx.moveTo(12, 124); ctx.quadraticCurveTo(72, 92, 140, 126); ctx.lineTo(228, 116); ctx.lineTo(228, 168); ctx.lineTo(12, 168); ctx.fill();
      ctx.fillStyle = "#518445"; ctx.beginPath(); ctx.moveTo(12, 138); ctx.quadraticCurveTo(108, 112, 228, 136); ctx.lineTo(228, 168); ctx.lineTo(12, 168); ctx.fill();
    }

    // Motif
    if (a.motif === "house") {
      ctx.fillStyle = "#f6ead0"; ctx.fillRect(92, 98, 56, 44);
      ctx.strokeStyle = "#7c5c3e"; ctx.lineWidth = 2; ctx.strokeRect(92, 98, 56, 44);
      ctx.fillStyle = col1; ctx.beginPath(); ctx.moveTo(84, 100); ctx.lineTo(120, 66); ctx.lineTo(156, 100); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#7c5130"; ctx.fillRect(112, 118, 16, 24);
      ctx.fillStyle = col2; ctx.fillRect(100, 106, 10, 10); ctx.fillRect(130, 106, 10, 10);
    } else if (a.motif === "tree") {
      ctx.fillStyle = "#7a4f2d"; ctx.fillRect(113, 104, 14, 40);
      ctx.fillStyle = "#468f4c"; ctx.beginPath(); ctx.arc(120, 84, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#58a556"; ctx.beginPath(); ctx.arc(101, 94, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3e8246"; ctx.beginPath(); ctx.arc(139, 94, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col1; ctx.beginPath(); ctx.arc(114, 78, 4, 0, Math.PI * 2); ctx.arc(132, 88, 4, 0, Math.PI * 2); ctx.fill();
    } else if (a.motif === "boat") {
      ctx.fillStyle = col1; ctx.beginPath(); ctx.moveTo(84, 126); ctx.lineTo(156, 126); ctx.lineTo(146, 146); ctx.lineTo(94, 146); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#6b4426"; ctx.fillRect(118, 70, 4, 56);
      ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.moveTo(122, 74); ctx.lineTo(122, 120); ctx.lineTo(154, 120); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col2; ctx.beginPath(); ctx.moveTo(118, 80); ctx.lineTo(118, 118); ctx.lineTo(92, 118); ctx.closePath(); ctx.fill();
    } else if (a.motif === "flower") {
      ctx.fillStyle = "#3c7f3f"; ctx.fillRect(117, 102, 6, 46);
      ctx.fillStyle = col1;
      for (const [px, py] of [[120, 76], [138, 88], [132, 108], [108, 108], [102, 88]]) {
        ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = col2; ctx.beginPath(); ctx.arc(120, 93, 12, 0, Math.PI * 2); ctx.fill();
    } else if (a.motif === "castle") {
      ctx.fillStyle = "#eee1c4"; ctx.fillRect(86, 88, 68, 56);
      ctx.fillStyle = "#e6d6b4"; ctx.fillRect(78, 72, 22, 72); ctx.fillRect(140, 72, 22, 72);
      ctx.fillStyle = col1;
      ctx.beginPath(); ctx.moveTo(75, 72); ctx.lineTo(89, 52); ctx.lineTo(103, 72); ctx.fill();
      ctx.beginPath(); ctx.moveTo(137, 72); ctx.lineTo(151, 52); ctx.lineTo(165, 72); ctx.fill();
      ctx.fillStyle = "#6b4426"; ctx.fillRect(111, 120, 18, 24);
      ctx.fillStyle = col2; ctx.fillRect(114, 96, 12, 12);
    } else if (a.motif === "balloon") {
      ctx.fillStyle = "#916036"; ctx.fillRect(112, 114, 16, 14);
      ctx.fillStyle = col1; ctx.beginPath(); ctx.ellipse(120, 76, 26, 29, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col2; ctx.beginPath(); ctx.ellipse(120, 76, 10, 29, 0, 0, Math.PI * 2); ctx.fill();
    } else if (a.motif === "lighthouse") {
      ctx.fillStyle = "#fffaf0"; ctx.beginPath(); ctx.moveTo(104, 142); ctx.lineTo(112, 72); ctx.lineTo(128, 72); ctx.lineTo(136, 142); ctx.fill();
      ctx.fillStyle = col1; ctx.fillRect(107, 102, 26, 16); ctx.fillRect(110, 76, 20, 14);
      ctx.fillStyle = col2; ctx.fillRect(112, 62, 16, 11);
      ctx.fillStyle = col1; ctx.beginPath(); ctx.moveTo(108, 62); ctx.lineTo(120, 48); ctx.lineTo(132, 62); ctx.fill();
    } else if (a.motif === "rainbow") {
      ctx.lineWidth = 10;
      for (const [rad, col] of [[64, col1], [52, col2], [40, "#4da3d4"], [28, "#68ad59"]]) {
        ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(120, 132, rad, Math.PI, 0); ctx.stroke();
      }
    } else if (a.motif === "planet") {
      ctx.strokeStyle = col2; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(120, 94, 44, 11, -0.24, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col1; ctx.beginPath(); ctx.arc(120, 92, 24, 0, Math.PI * 2); ctx.fill();
    } else if (a.motif === "island") {
      ctx.fillStyle = "#ebd399"; ctx.beginPath(); ctx.ellipse(120, 134, 54, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#825632"; ctx.fillRect(116, 88, 7, 40);
      ctx.strokeStyle = "#4b964c"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(120, 88); ctx.quadraticCurveTo(100, 76, 90, 90); ctx.moveTo(120, 88); ctx.quadraticCurveTo(142, 74, 152, 88); ctx.stroke();
      ctx.fillStyle = col1; ctx.beginPath(); ctx.arc(102, 126, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(23,60,57,0.18)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, 216, 156);
    ctx.restore();
  }

  function patternMiniSvg(patternId, c1 = "teal", c2 = "gold", size = 22) {
    const col1 = colorHex(c1, "#1f7a6e");
    const col2 = colorHex(c2, "#e5a93b");
    let body = `<rect width="24" height="24" rx="4" fill="${col1}"/>`;
    if (patternId === "stripe_v") {
      body = `<rect width="12" height="24" fill="${col1}"/><rect x="12" width="12" height="24" fill="${col2}"/>`;
    } else if (patternId === "stripe_h") {
      body = `<rect width="24" height="12" fill="${col1}"/><rect y="12" width="24" height="12" fill="${col2}"/>`;
    } else if (patternId === "diag") {
      body = `<rect width="24" height="24" fill="${col1}"/><polygon points="0,24 24,0 24,24" fill="${col2}"/>`;
    } else if (patternId === "quarters") {
      body = `<rect width="12" height="12" fill="${col1}"/><rect x="12" width="12" height="12" fill="${col2}"/><rect y="12" width="12" height="12" fill="${col2}"/><rect x="12" y="12" width="12" height="12" fill="${col1}"/>`;
    } else if (patternId === "chevron") {
      body = `<rect width="24" height="24" fill="${col1}"/><polygon points="0,16 12,5 24,16 24,23 12,12 0,23" fill="${col2}"/>`;
    }
    const cid = "pm_" + String(patternId).replace(/[^a-z0-9_]/gi, "");
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" style="flex:0 0 auto;border-radius:4px;"><defs><clipPath id="${cid}"><rect width="24" height="24" rx="4"/></clipPath></defs><g clip-path="url(#${cid})">${body}</g><rect x="0.75" y="0.75" width="22.5" height="22.5" rx="3.5" fill="none" stroke="rgba(23,60,57,0.4)" stroke-width="1.2"/></svg>`;
  }

  function shapeMiniSvg(shapeId, size = 20) {
    const d = shapePath(shapeId);
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" style="flex:0 0 auto;"><path d="${d}" fill="#e5a93b" stroke="#173c39" stroke-width="7" stroke-linejoin="round"/></svg>`;
  }

  function bakerMotifSvg(motifId, cx = 50, cy = 50, size = 40) {
    const s = size / 40;
    const tr = `translate(${cx},${cy}) scale(${s.toFixed(3)})`;
    switch (motifId) {
      case "pretzel":
        return `<g transform="${tr}" fill="none" stroke="#9b5c24" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">` +
          `<path d="M-13-4C-16-14-3-16 0-5C3-16 16-14 13-4C10 6-6 12-13-4Z"/>` +
          `<path d="M-10 8L10-4M10 8L-10-4" stroke="#7e4515" stroke-width="3.2"/>` +
          `<circle cx="-6" cy="-7" r="1.1" fill="#fff6df" stroke="none"/><circle cx="6" cy="-7" r="1.1" fill="#fff6df" stroke="none"/><circle cx="0" cy="4" r="1.1" fill="#fff6df" stroke="none"/></g>`;
      case "croissant":
        return `<g transform="${tr}">` +
          `<path d="M-16 5C-15-9-5-13 0-13C5-13 15-9 16 5C12 2 9 4 7 9C4 5-4 5-7 9C-9 4-12 2-16 5Z" fill="#d98b34" stroke="#7f4615" stroke-width="1.8" stroke-linejoin="round"/>` +
          `<path d="M-6-10L-7 6M0-13V5M6-10L7 6" stroke="#9c581c" stroke-width="1.6" stroke-linecap="round"/>` +
          `<path d="M-10-5C-6-9 6-9 10-5" fill="none" stroke="#f7cf86" stroke-width="1.8" stroke-linecap="round"/></g>`;
      case "wheat":
        return `<g transform="${tr}" stroke="#8f5d14" stroke-width="1.8" stroke-linecap="round">` +
          `<path d="M0 16V-14" fill="none" stroke="#7f5112" stroke-width="2.2"/>` +
          `<ellipse cx="-6" cy="5" rx="3.4" ry="5.5" transform="rotate(-36 -6 5)" fill="#e8b84b"/>` +
          `<ellipse cx="6" cy="5" rx="3.4" ry="5.5" transform="rotate(36 6 5)" fill="#e8b84b"/>` +
          `<ellipse cx="-5.5" cy="-4" rx="3.2" ry="5.2" transform="rotate(-32 -5.5 -4)" fill="#f0c75e"/>` +
          `<ellipse cx="5.5" cy="-4" rx="3.2" ry="5.2" transform="rotate(32 5.5 -4)" fill="#f0c75e"/>` +
          `<ellipse cx="0" cy="-12" rx="3" ry="5.4" fill="#f6d67a"/></g>`;
      case "cake":
        return `<g transform="${tr}">` +
          `<polygon points="-10,2 10,2 7.5,14 -7.5,14" fill="#c97d42" stroke="#73421c" stroke-width="1.6" stroke-linejoin="round"/>` +
          `<path d="M-12 2C-13-5-6-7-4-9C-2-13 2-13 4-9C6-7 13-5 12 2Z" fill="#f28fa3" stroke="#9e4358" stroke-width="1.6"/>` +
          `<circle cx="0" cy="-11" r="3.4" fill="#d94444" stroke="#7c1d1d" stroke-width="1.1"/>` +
          `<path d="M-4 4V12M0 4V12M4 4V12" stroke="#9e5c2c" stroke-width="1.2"/></g>`;
      case "bread":
      default:
        return `<g transform="${tr}">` +
          `<path d="M-15 6C-15-8-9-11 0-11C9-11 15-8 15 6C15 11 11 13 0 13C-11 13-15 11-15 6Z" fill="#d88f3b" stroke="#7f4818" stroke-width="1.8" stroke-linejoin="round"/>` +
          `<path d="M-8-8L-5-2M-1-9L1.5-2M6-8L8.5-2" stroke="#f8d89c" stroke-width="2.1" stroke-linecap="round"/>` +
          `<path d="M-10 8H10" stroke="#a66220" stroke-width="1.4" stroke-linecap="round"/></g>`;
    }
  }

  function bakerSignSvg(rawSign, size = 84) {
    const s = normalizeBakerSign(rawSign);
    const p = shapePath(s.shape);
    const h1 = colorHex(s.c1, "#e5a93b");
    const h2 = colorHex(s.c2, "#dc6954");
    const clipId = `bsign_${s.shape}_${s.c1}_${s.c2}_${s.motif}_${++svgUid}`;
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" class="atelier-erb-svg atelier-pekar-svg">` +
      `<defs><clipPath id="${clipId}"><path d="${p}"/></clipPath></defs>` +
      `<g clip-path="url(#${clipId})">` +
      `<rect width="100" height="100" fill="${h1}"/>` +
      `<rect y="64" width="100" height="36" fill="${h2}" opacity="0.88"/>` +
      `<circle cx="50" cy="48" r="28" fill="#fff8e7" stroke="${h2}" stroke-width="3.2"/>` +
      `</g>` +
      `<path d="${p}" fill="none" stroke="#b97f21" stroke-width="4" stroke-linejoin="round"/>` +
      `<path d="${p}" fill="none" stroke="#fff4d8" stroke-width="1.2" transform="translate(50,50) scale(0.89) translate(-50,-50)"/>` +
      bakerMotifSvg(s.motif, 50, 49, 36) +
      `</svg>`;
  }

  return Object.freeze({
    MAX_GALLERY,
    GALLERY_SLOTS,
    ART_HOUSE_ID,
    COLORS,
    SHAPES,
    PATTERNS,
    SYMBOLS,
    BORDERS,
    SKIES,
    LANDS,
    MOTIFS,
    EXTRAS,
    FRAMES,
    DEFAULT_CREST,
    DEFAULT_ART,
    BAKER_SHAPES,
    BAKER_COLORS,
    BAKER_MOTIFS,
    DEFAULT_BAKER_SIGN,
    CHALLENGES,
    colorHex,
    hasEarlyAccess,
    hasArtHouse,
    hasBakeryBuilt,
    hasBakerStoryDone,
    unlockTier,
    nextUnlockInfo,
    allowed,
    normalizeCrest,
    normalizeArt,
    normalizeBakerSign,
    readState,
    ensure,
    hasSavedCrest,
    activeIslandCrest,
    crestSignature,
    activePicture,
    homePictureSignature,
    readBakerSign,
    saveBakerSign,
    saveCrest,
    savePicture,
    selectPicture,
    setHangInHome,
    recordChallengeWin,
    crestSvg,
    pictureSvg,
    patternMiniSvg,
    shapeMiniSvg,
    bakerMotifSvg,
    bakerSignSvg,
    drawFlagCanvas,
    drawBakerSignCanvas,
    drawPictureCanvas,
  });
})();

if (typeof globalThis !== "undefined") globalThis.AtelierRules = AtelierRules;
