"use strict";

/**
 * R14 · Vedecké laboratórium a Observatórium — čisté pravidlá bez DOM pre uloženie v7 (<= 240 B JSON).
 * - Odomknutie 1.B: striktne po postavení Veže s kupolou (dom 09, steps.domy >= 8).
 * - Bez plávajúcich špendlíkov na budove 09 (ostrov.js ostáva nedotknutý).
 * - 4 laboratórne oblasti: Elektrický obvod, Hustota + kuchynské zmesi,
 *   Observatórium (8 planét, 8 fáz Mesiaca, simulátor ročných období a dňa/noci) a Kniha objavov (12).
 */
const LabRules = (() => {
  const DOME_HOUSE_ID = "09";
  const DOME_STEPS_REQUIRED = 8;
  const MAX_DISCOVERIES = 12;
  const ALL_BITS_MASK = (1 << MAX_DISCOVERIES) - 1; // 4095
  const VALID_TABS = Object.freeze(["circuit", "density", "observatory", "book"]);
  const SCIENCE_SUBJECTS = Object.freeze(["prirodoveda", "fyzika", "chemia"]);

  const DISCOVERIES = Object.freeze([
    Object.freeze({ id: "cir_closed", bit: 0, area: "circuit", tab: "circuit", sub: null, sciNeed: 1, icon: "💡" }),
    Object.freeze({ id: "cir_conductor", bit: 1, area: "circuit", tab: "circuit", sub: null, sciNeed: 4, icon: "⚡" }),
    Object.freeze({ id: "cir_parallel", bit: 2, area: "circuit", tab: "circuit", sub: null, sciNeed: 9, icon: "🔆" }),

    Object.freeze({ id: "den_ice", bit: 3, area: "density", tab: "density", sub: "density", sciNeed: 2, icon: "🧊" }),
    Object.freeze({ id: "den_salt", bit: 4, area: "density", tab: "density", sub: "density", sciNeed: 6, icon: "🥚" }),
    Object.freeze({ id: "mix_reaction", bit: 5, area: "density", tab: "density", sub: "mixtures", sciNeed: 12, icon: "🧪" }),

    Object.freeze({ id: "obs_orbits", bit: 6, area: "observatory", tab: "observatory", sub: "planets", sciNeed: 3, icon: "🪐" }),
    Object.freeze({ id: "obs_gas", bit: 7, area: "observatory", tab: "observatory", sub: "planets", sciNeed: 8, icon: "🌌" }),
    Object.freeze({ id: "obs_moon", bit: 8, area: "observatory", tab: "observatory", sub: "moon", sciNeed: 15, icon: "🌕" }),

    Object.freeze({ id: "sea_daynight", bit: 9, area: "seasons", tab: "observatory", sub: "seasons", sciNeed: 5, icon: "🌓" }),
    Object.freeze({ id: "sea_tilt", bit: 10, area: "seasons", tab: "observatory", sub: "seasons", sciNeed: 11, icon: "🌍" }),
    Object.freeze({ id: "sea_daylen", bit: 11, area: "seasons", tab: "observatory", sub: "seasons", sciNeed: 18, icon: "☀️" }),
  ]);

  const DISCOVERY_BY_ID = Object.freeze(Object.fromEntries(DISCOVERIES.map((d) => [d.id, d])));

  const HYPOTHESES = Object.freeze([
    { id: "cir_closed", bit: 0, area: "circuit", optionsCount: 3, correct: 1 },
    { id: "cir_conductor", bit: 1, area: "circuit", optionsCount: 3, correct: 0 },
    { id: "cir_parallel", bit: 2, area: "circuit", optionsCount: 3, correct: 2 },
    { id: "den_ice", bit: 3, area: "density", optionsCount: 3, correct: 1 },
    { id: "den_salt", bit: 4, area: "density", optionsCount: 3, correct: 0 },
    { id: "mix_reaction", bit: 5, area: "density", optionsCount: 3, correct: 2 },
    { id: "obs_orbits", bit: 6, area: "observatory", optionsCount: 3, correct: 0 },
    { id: "obs_gas", bit: 7, area: "observatory", optionsCount: 3, correct: 1 },
    { id: "obs_moon", bit: 8, area: "observatory", optionsCount: 3, correct: 2 },
    { id: "sea_daynight", bit: 9, area: "seasons", optionsCount: 3, correct: 0 },
    { id: "sea_tilt", bit: 10, area: "seasons", optionsCount: 3, correct: 1 },
    { id: "sea_daylen", bit: 11, area: "seasons", optionsCount: 3, correct: 2 },
  ]);

  const MATERIALS = Object.freeze([
    Object.freeze({ id: "copper", conduct: 1.0, conductor: true, color: "#cf7a44", stroke: "#7a3f1a" }),
    Object.freeze({ id: "iron", conduct: 0.9, conductor: true, color: "#8d99a6", stroke: "#48525e" }),
    Object.freeze({ id: "graphite", conduct: 0.65, conductor: true, color: "#4d5259", stroke: "#23272b" }),
    Object.freeze({ id: "wood", conduct: 0, conductor: false, color: "#c2925b", stroke: "#6e4b26" }),
    Object.freeze({ id: "rubber", conduct: 0, conductor: false, color: "#df8898", stroke: "#8d3e4d" }),
    Object.freeze({ id: "plastic", conduct: 0, conductor: false, color: "#68b0e0", stroke: "#275d82" }),
  ]);

  const LIQUIDS = Object.freeze([
    Object.freeze({ id: "fresh", rho: 1.0, color: "#7ec8e8", deep: "#58a8cf" }),
    Object.freeze({ id: "salt", rho: 1.18, color: "#52b2a8", deep: "#2f8a82" }),
    Object.freeze({ id: "oil", rho: 0.88, color: "#edd06e", deep: "#d4b042" }),
  ]);

  const OBJECTS = Object.freeze([
    Object.freeze({ id: "cork", rho: 0.24, color: "#c79a65", stroke: "#78532a", shape: "cork" }),
    Object.freeze({ id: "wood", rho: 0.65, color: "#a8703b", stroke: "#5c3919", shape: "block" }),
    Object.freeze({ id: "ice", rho: 0.92, color: "#d8f3ff", stroke: "#6baed0", shape: "cube" }),
    Object.freeze({ id: "apple", rho: 0.95, color: "#d95046", stroke: "#7f231d", shape: "round" }),
    Object.freeze({ id: "egg", rho: 1.06, color: "#f6efe0", stroke: "#baa98b", shape: "oval" }),
    Object.freeze({ id: "iron", rho: 7.87, color: "#697684", stroke: "#323b44", shape: "bolt" }),
  ]);

  const MIXTURES = Object.freeze([
    Object.freeze({ id: "sugar", type: "solution" }),
    Object.freeze({ id: "oil_water", type: "layers" }),
    Object.freeze({ id: "soda_lemon", type: "reaction" }),
  ]);

  const PLANETS = Object.freeze([
    Object.freeze({ id: "mercury", orbitR: 34, r: 4.6, color: "#a89f97", angleDeg: 28, yearDays: 88, tempC: "−180…430 °C", rocky: true }),
    Object.freeze({ id: "venus", orbitR: 48, r: 6.4, color: "#e6c37b", angleDeg: 118, yearDays: 225, tempC: "+465 °C", rocky: true }),
    Object.freeze({ id: "earth", orbitR: 63, r: 6.8, color: "#3d8ee0", angleDeg: 206, yearDays: 365, tempC: "+15 °C", rocky: true }),
    Object.freeze({ id: "mars", orbitR: 78, r: 5.4, color: "#d46a4b", angleDeg: 308, yearDays: 687, tempC: "−65 °C", rocky: true }),
    Object.freeze({ id: "jupiter", orbitR: 98, r: 11.4, color: "#d8a87a", angleDeg: 52, yearDays: 4333, tempC: "−110 °C", rocky: false }),
    Object.freeze({ id: "saturn", orbitR: 119, r: 9.4, color: "#e2ca8a", angleDeg: 162, yearDays: 10759, tempC: "−140 °C", rocky: false, ring: true }),
    Object.freeze({ id: "uranus", orbitR: 137, r: 7.4, color: "#8cd5dc", angleDeg: 244, yearDays: 30687, tempC: "−195 °C", rocky: false }),
    Object.freeze({ id: "neptune", orbitR: 152, r: 7.2, color: "#4d78d8", angleDeg: 336, yearDays: 60190, tempC: "−200 °C", rocky: false }),
  ]);

  const MOON_PHASES = Object.freeze([
    Object.freeze({ idx: 0, id: "new", illumPct: 0, angleDeg: 0 }),
    Object.freeze({ idx: 1, id: "wax_crescent", illumPct: 15, angleDeg: 45 }),
    Object.freeze({ idx: 2, id: "first_quarter", illumPct: 50, angleDeg: 90 }),
    Object.freeze({ idx: 3, id: "wax_gibbous", illumPct: 85, angleDeg: 135 }),
    Object.freeze({ idx: 4, id: "full", illumPct: 100, angleDeg: 180 }),
    Object.freeze({ idx: 5, id: "wan_gibbous", illumPct: 85, angleDeg: 225 }),
    Object.freeze({ idx: 6, id: "last_quarter", illumPct: 50, angleDeg: 270 }),
    Object.freeze({ idx: 7, id: "wan_crescent", illumPct: 15, angleDeg: 315 }),
  ]);

  const SEASONS = Object.freeze([
    Object.freeze({ id: "spring", dayH: 12, nightH: 12, tiltSun: 0, month: 3, rayAngle: 45 }),
    Object.freeze({ id: "summer", dayH: 16, nightH: 8, tiltSun: 23.5, month: 6, rayAngle: 68 }),
    Object.freeze({ id: "autumn", dayH: 12, nightH: 12, tiltSun: 0, month: 9, rayAngle: 45 }),
    Object.freeze({ id: "winter", dayH: 8, nightH: 16, tiltSun: -23.5, month: 12, rayAngle: 22 }),
  ]);

  const DAY_SLOTS = Object.freeze([
    Object.freeze({ id: "noon", hour: 12, lit: true }),
    Object.freeze({ id: "dusk", hour: 18, lit: "twilight" }),
    Object.freeze({ id: "midnight", hour: 0, lit: false }),
    Object.freeze({ id: "dawn", hour: 6, lit: "twilight" }),
  ]);

  const HERB_KINDS = Object.freeze([
    Object.freeze({ id: "lavender", icon: "💜", color: "#9b7cc4" }),
    Object.freeze({ id: "rosemary", icon: "🌿", color: "#4f8f5c" }),
    Object.freeze({ id: "mint", icon: "🍃", color: "#3ea683" }),
    Object.freeze({ id: "chamomile", icon: "🌼", color: "#e5b63b" }),
  ]);
  const HERB_IDS = Object.freeze(HERB_KINDS.map((h) => h.id));
  const MIX_IDS = Object.freeze(MIXTURES.map((m) => m.id));
  const PLANET_IDS = Object.freeze(PLANETS.map((p) => p.id));

  function unwrapPriebeh(stateOrPriebeh) {
    if (!stateOrPriebeh || typeof stateOrPriebeh !== "object") return null;
    if (stateOrPriebeh.priebeh && typeof stateOrPriebeh.priebeh === "object") return stateOrPriebeh.priebeh;
    return stateOrPriebeh;
  }

  function hasDomeTower(stateOrPriebeh) {
    const p = unwrapPriebeh(stateOrPriebeh);
    if (!p || p.prvyDom != null) return false;
    if ((Number(p.vystavba?.levels?.[DOME_HOUSE_ID]) || 0) > 0) return true;
    if ((Number(p.vystavba?.steps?.domy) || 0) >= DOME_STEPS_REQUIRED) return true;
    if (Array.isArray(p.postaveneDomy) && p.postaveneDomy.includes(DOME_HOUSE_ID)) return true;
    if (Array.isArray(p.mesto?.postaveneObjekty) && p.mesto.postaveneObjekty.includes(DOME_HOUSE_ID)) return true;
    if ((Number(p.mesto?.urovneObjektov?.[DOME_HOUSE_ID]) || 0) > 0) return true;
    return false;
  }

  function isUnlocked(stateOrPriebeh) {
    return hasDomeTower(stateOrPriebeh);
  }

  function housesUntilDome(stateOrPriebeh) {
    const p = unwrapPriebeh(stateOrPriebeh);
    if (!p) return DOME_STEPS_REQUIRED + 1;
    if (p.prvyDom != null) return DOME_STEPS_REQUIRED + 1;
    if (hasDomeTower(p)) return 0;
    const fromArr = Array.isArray(p.postaveneDomy) ? p.postaveneDomy.filter((id) => id !== "06").length : 0;
    const fromSteps = Math.max(0, Math.floor(Number(p.vystavba?.steps?.domy) || 0));
    return Math.max(0, DOME_STEPS_REQUIRED - Math.max(fromArr, fromSteps));
  }

  function gradeTier(state) {
    const n = state?.nastavenia || state || {};
    const grade = Number(n.rocnik) || 0;
    const age = Number(n.vek) || 0;
    return grade >= 5 || age >= 11 ? "upper" : "lower";
  }

  function ageBand(state) {
    const n = state?.nastavenia || state || {};
    const grade = Number(n.rocnik) || 0;
    const age = Number(n.vek) || 0;
    if (grade > 0) {
      if (grade <= 3) return "young";
      if (grade <= 6) return "mid";
      return "older";
    }
    if (age > 0) {
      if (age <= 8) return "young";
      if (age <= 11) return "mid";
      return "older";
    }
    return "mid";
  }

  function legacyScienceCount(priebeh) {
    const p = unwrapPriebeh(priebeh);
    if (!p) return 0;
    const karty = Array.isArray(p.kronika?.karty) ? p.kronika.karty : [];
    const fromKronika = karty.filter((c) => c && SCIENCE_SUBJECTS.includes(c.s)).length;
    const fromChem = Math.max(0, Math.floor(Number(p.vystavba?.tasks?.chemistry) || 0));
    const fromBadges = SCIENCE_SUBJECTS.reduce((sum, s) => {
      const list = p.ucivo?.[s]?.odznaky;
      return sum + (Array.isArray(list) ? list.length * 5 : 0);
    }, 0);
    return Math.max(fromKronika + fromBadges, fromChem);
  }

  function isMigrated(priebeh) {
    const p = unwrapPriebeh(priebeh);
    return Boolean(p?.lab && typeof p.lab === "object" && p.lab.m === 1);
  }

  function scienceAnswerCount(priebeh) {
    const p = unwrapPriebeh(priebeh);
    if (!p) return 0;
    const saved = Math.max(0, Math.floor(Number(p.lab?.sci) || 0));
    if (isMigrated(p)) return saved;
    return Math.max(saved, legacyScienceCount(p));
  }

  function normalizeBitmask(raw) {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.floor(n) & ALL_BITS_MASK;
  }

  function hasStoryDone(stateOrPriebeh, role) {
    const p = unwrapPriebeh(stateOrPriebeh);
    if (!p || !role) return false;
    const u = p.ulohyObyvatelov;
    if (u && typeof u === "object") {
      if ((Number(u.hotove?.[role]) || 0) > 0) return true;
      if (u[role] === true) return true;
    }
    const m = p.kronika?.milniky;
    const key = "story:" + role;
    if (Array.isArray(m) && m.some((e) => e && e.k === key)) return true;
    if (m && !Array.isArray(m) && typeof m === "object" && m[key]) return true;
    return false;
  }

  function hasBabkaStoryDone(stateOrPriebeh) {
    return hasStoryDone(stateOrPriebeh, "babka");
  }

  function hasKapitanStoryDone(stateOrPriebeh) {
    return hasStoryDone(stateOrPriebeh, "kapitan");
  }

  function unpackGrandmaNote(raw) {
    if (!raw) return null;
    let herb;
    let mix;
    if (typeof raw === "string") {
      const parts = raw.split("|");
      if (parts.length !== 2) return null;
      [herb, mix] = parts;
    } else if (typeof raw === "object") {
      herb = raw.herb;
      mix = raw.mix;
    } else {
      return null;
    }
    if (!HERB_IDS.includes(herb) || !MIX_IDS.includes(mix)) return null;
    return { herb, mix };
  }

  function packGrandmaNote(note) {
    return `${note.herb}|${note.mix}`;
  }

  function unpackCaptainLog(raw) {
    if (!raw) return null;
    let moonRaw;
    let planetId;
    if (typeof raw === "string") {
      const parts = raw.split("|");
      if (parts.length !== 2) return null;
      if (!/^[0-7]$/.test(parts[0])) return null;
      moonRaw = Number(parts[0]);
      planetId = parts[1];
    } else if (typeof raw === "object") {
      moonRaw = raw.moonIdx;
      planetId = raw.planetId;
    } else {
      return null;
    }
    if (!Number.isInteger(moonRaw) || moonRaw < 0 || moonRaw > 7) return null;
    if (!PLANET_IDS.includes(planetId)) return null;
    return { moonIdx: moonRaw, planetId };
  }

  function packCaptainLog(log) {
    return `${log.moonIdx}|${log.planetId}`;
  }

  function readState(stateOrPriebeh) {
    const p = unwrapPriebeh(stateOrPriebeh);
    const raw = p?.lab && typeof p.lab === "object" ? p.lab : {};
    const d = normalizeBitmask(raw.d);
    const sci = Math.max(0, Math.floor(Number(raw.sci) || 0));
    const first = raw.first === 1 || raw.first === true ? 1 : 0;
    const tab = VALID_TABS.includes(raw.tab) ? raw.tab : "circuit";
    const scienceTotal = scienceAnswerCount(p);

    const discoveries = DISCOVERIES.map((item) => {
      const byLab = (d & (1 << item.bit)) !== 0;
      const bySchool = scienceTotal >= item.sciNeed;
      return {
        ...item,
        byLab,
        bySchool,
        unlocked: byLab || bySchool,
      };
    });
    const unlockedIds = discoveries.filter((item) => item.unlocked).map((item) => item.id);
    return {
      v: 1,
      d,
      sci,
      first,
      tab,
      scienceTotal,
      discoveries,
      unlockedIds,
      unlockedCount: unlockedIds.length,
      totalCount: MAX_DISCOVERIES,
      grandmaNote: unpackGrandmaNote(raw.g ?? raw.grandmaNote),
      captainLog: unpackCaptainLog(raw.c ?? raw.captainLog),
    };
  }

  function ensureLabRecord(priebeh) {
    const cur = priebeh.lab && typeof priebeh.lab === "object" ? priebeh.lab : {};
    const alreadyMigrated = cur.m === 1;
    const saved = Math.max(0, Math.floor(Number(cur.sci) || 0));
    const sci = alreadyMigrated ? saved : Math.max(saved, legacyScienceCount(priebeh));
    const next = {
      v: 1,
      d: normalizeBitmask(cur.d),
      sci,
      m: 1,
      first: cur.first === 1 || cur.first === true ? 1 : 0,
      tab: VALID_TABS.includes(cur.tab) ? cur.tab : "circuit",
    };
    const g = unpackGrandmaNote(cur.g ?? cur.grandmaNote);
    if (g) next.g = packGrandmaNote(g);
    const c = unpackCaptainLog(cur.c ?? cur.captainLog);
    if (c) next.c = packCaptainLog(c);
    priebeh.lab = next;
    return next;
  }

  function readGrandmaNote(stateOrPriebeh) {
    const p = unwrapPriebeh(stateOrPriebeh);
    if (!p || !p.lab || typeof p.lab !== "object") return null;
    return unpackGrandmaNote(p.lab.g ?? p.lab.grandmaNote);
  }

  function saveGrandmaNote(priebeh, raw) {
    if (!priebeh || typeof priebeh !== "object" || !hasDomeTower(priebeh) || !hasBabkaStoryDone(priebeh)) {
      return false;
    }
    const clean = unpackGrandmaNote(raw);
    if (!clean) return false;
    const rec = ensureLabRecord(priebeh);
    rec.g = packGrandmaNote(clean);
    return true;
  }

  function readCaptainLog(stateOrPriebeh) {
    const p = unwrapPriebeh(stateOrPriebeh);
    if (!p || !p.lab || typeof p.lab !== "object") return null;
    return unpackCaptainLog(p.lab.c ?? p.lab.captainLog);
  }

  function saveCaptainLog(priebeh, raw) {
    if (!priebeh || typeof priebeh !== "object" || !hasDomeTower(priebeh) || !hasKapitanStoryDone(priebeh)) {
      return false;
    }
    const clean = unpackCaptainLog(raw);
    if (!clean) return false;
    const rec = ensureLabRecord(priebeh);
    rec.c = packCaptainLog(clean);
    return true;
  }

  function migrateScienceCount(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return 0;
    return ensureLabRecord(priebeh).sci;
  }

  function recordScienceAnswer(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return false;
    const rec = ensureLabRecord(priebeh);
    rec.sci += 1;
    return true;
  }

  function safeDay(day) {
    if (typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
    if (typeof miestnyDatum === "function") return miestnyDatum();
    const now = new Date();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${m}-${d}`;
  }

  function recordLabMilestone(priebeh, day) {
    const stamp = safeDay(day);
    if (typeof MestoKronika !== "undefined" && typeof MestoKronika.recordMilestone === "function") {
      return Boolean(MestoKronika.recordMilestone(priebeh, "lab:first", stamp));
    }
    if (!priebeh.kronika || typeof priebeh.kronika !== "object") {
      priebeh.kronika = { milniky: [], pokorene: [], karty: [] };
    }
    if (!Array.isArray(priebeh.kronika.milniky)) priebeh.kronika.milniky = [];
    if (priebeh.kronika.milniky.some((e) => e && e.k === "lab:first")) return false;
    priebeh.kronika.milniky.push({ k: "lab:first", d: stamp });
    return true;
  }

  function recordDiscovery(priebeh, idOrBit, day) {
    if (!hasDomeTower(priebeh)) {
      return { saved: false, newlyUnlocked: false, milestoneAdded: false, unlockedCount: 0, totalCount: MAX_DISCOVERIES };
    }
    const bit = typeof idOrBit === "number" ? idOrBit : (DISCOVERY_BY_ID[idOrBit]?.bit ?? -1);
    if (!Number.isInteger(bit) || bit < 0 || bit >= MAX_DISCOVERIES) {
      return { saved: false, newlyUnlocked: false, milestoneAdded: false, unlockedCount: 0, totalCount: MAX_DISCOVERIES };
    }
    const rec = ensureLabRecord(priebeh);
    const mask = 1 << bit;
    const newlyUnlocked = (rec.d & mask) === 0;
    rec.d = (rec.d | mask) & ALL_BITS_MASK;
    let milestoneAdded = false;
    if (!rec.first) {
      rec.first = 1;
      milestoneAdded = recordLabMilestone(priebeh, day);
    }
    const snap = readState(priebeh);
    return {
      saved: true,
      newlyUnlocked,
      milestoneAdded,
      unlockedCount: snap.unlockedCount,
      totalCount: MAX_DISCOVERIES,
    };
  }

  function setLastTab(priebeh, tab) {
    if (!hasDomeTower(priebeh) || !VALID_TABS.includes(tab)) return false;
    const rec = ensureLabRecord(priebeh);
    if (rec.tab === tab) return false;
    rec.tab = tab;
    return true;
  }

  function findById(list, id) {
    return list.find((item) => item.id === id) || list[0];
  }

  function evaluateCircuit({ closed = true, mode = "single", material = "copper" } = {}) {
    const safeMode = mode === "series" || mode === "parallel" ? mode : "single";
    const mat = findById(MATERIALS, material);
    const lit = Boolean(closed && mat.conductor);
    let brightness = 0;
    if (lit) {
      const base = safeMode === "series" ? 0.56 : 1.0;
      brightness = Math.round(base * mat.conduct * 100) / 100;
    }
    const bulbsLit = lit ? (safeMode === "single" ? 1 : 2) : 0;
    return {
      closed: Boolean(closed),
      mode: safeMode,
      material: mat.id,
      conductor: mat.conductor,
      conduct: mat.conduct,
      lit,
      brightness,
      bulbsLit,
      currentFlow: lit,
    };
  }

  function evaluateDensity({ liquid = "fresh", object = "egg" } = {}) {
    const liq = findById(LIQUIDS, liquid);
    const obj = findById(OBJECTS, object);
    const floats = obj.rho < liq.rho;
    const submergedRatio = floats ? Math.max(0.22, Math.min(0.95, Math.round((obj.rho / liq.rho) * 100) / 100)) : 1;
    return {
      liquid: liq.id,
      object: obj.id,
      liqRho: liq.rho,
      objRho: obj.rho,
      floats,
      submergedRatio,
    };
  }

  function bulbSvg(cx, cy, lit, brightness) {
    const glowR = lit ? 24 + brightness * 18 : 0;
    const fill = lit
      ? (brightness > 0.75 ? "#fff199" : "#ffe28a")
      : "#e8ecef";
    const stroke = lit ? "#d49a1a" : "#7b8794";
    const filament = lit ? "#f59e0b" : "#9aa5b1";
    const halo = lit
      ? `<circle cx="${cx}" cy="${cy}" r="${glowR.toFixed(1)}" fill="rgba(255,222,95,${(0.22 + brightness * 0.28).toFixed(2)})" class="lab-bulb-halo"/>`
      : "";
    const rays = lit
      ? [0, 45, 90, 135, 180, 225, 270, 315]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = cx + Math.cos(rad) * 17;
          const y1 = cy + Math.sin(rad) * 17;
          const x2 = cx + Math.cos(rad) * (21 + brightness * 7);
          const y2 = cy + Math.sin(rad) * (21 + brightness * 7);
          return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#f0b429" stroke-width="2" stroke-linecap="round" opacity="${(0.45 + brightness * 0.5).toFixed(2)}"/>`;
        })
        .join("")
      : "";
    return `${halo}${rays}<circle cx="${cx}" cy="${cy}" r="14" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/><path d="M${cx - 5} ${cy + 4} Q${cx - 2} ${cy - 6} ${cx} ${cy} Q${cx + 2} ${cy - 6} ${cx + 5} ${cy + 4}" fill="none" stroke="${filament}" stroke-width="1.9" stroke-linecap="round"/><rect x="${cx - 6}" y="${cy + 12}" width="12" height="7" rx="2" fill="#7c8792" stroke="#48525c" stroke-width="1.3"/>`;
  }

  function circuitSvg(evalRes) {
    const res = evalRes && typeof evalRes.lit === "boolean" ? evalRes : evaluateCircuit(evalRes);
    const mat = findById(MATERIALS, res.material);
    const wireColor = res.lit ? "#e87a24" : "#9c7046";
    const flowClass = res.lit ? "lab-wire-flow" : "";
    const flowDash = res.lit ? ' stroke-dasharray="6 10"' : "";

    let bulbs = "";
    let branchWires = "";
    if (res.mode === "single") {
      branchWires = `<path d="M88 52 H232" fill="none" stroke="${wireColor}" stroke-width="4" stroke-linecap="round"/>`
        + (res.lit ? `<path d="M88 52 H232" fill="none" stroke="#fff099" stroke-width="2.2" class="${flowClass}"${flowDash}/>` : "");
      bulbs = bulbSvg(160, 44, res.lit, res.brightness);
    } else if (res.mode === "series") {
      branchWires = `<path d="M88 52 H232" fill="none" stroke="${wireColor}" stroke-width="4" stroke-linecap="round"/>`
        + (res.lit ? `<path d="M88 52 H232" fill="none" stroke="#fff099" stroke-width="2.2" class="${flowClass}"${flowDash}/>` : "");
      bulbs = bulbSvg(124, 44, res.lit, res.brightness) + bulbSvg(196, 44, res.lit, res.brightness);
    } else {
      const parallelPath = "M88 52 H116 M204 52 H232 M116 52 V24 H204 V52 M116 52 V82 H204 V52";
      branchWires = `<path d="${parallelPath}" fill="none" stroke="${wireColor}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`
        + (res.lit ? `<path d="${parallelPath}" fill="none" stroke="#fff099" stroke-width="2.1" class="${flowClass}"${flowDash}/>` : "")
        + `<circle cx="116" cy="52" r="3.6" fill="${wireColor}"/>`
        + `<circle cx="204" cy="52" r="3.6" fill="${wireColor}"/>`;
      bulbs = bulbSvg(160, 24, res.lit, res.brightness) + bulbSvg(160, 82, res.lit, res.brightness);
    }

    const outerPath = "M232 52 H268 V146 H204 M136 146 H52 V52 H88";
    const swLine = res.closed
      ? `<line x1="136" y1="146" x2="204" y2="146" stroke="${wireColor}" stroke-width="4.5" stroke-linecap="round"/>`
      : `<line x1="136" y1="146" x2="196" y2="121" stroke="#b95c4b" stroke-width="4.5" stroke-linecap="round"/>`;

    return `<svg viewBox="0 0 320 186" class="lab-svg lab-circuit-svg" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">`
      + `<rect x="4" y="4" width="312" height="178" rx="16" fill="#fcf7ea" stroke="#d5c097" stroke-width="2"/>`
      + `<path d="${outerPath}" fill="none" stroke="${wireColor}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`
      + (res.lit ? `<path d="${outerPath}" fill="none" stroke="#fff099" stroke-width="2.1" class="${flowClass}"${flowDash}/>` : "")
      + branchWires
      + `<!-- Battery on left -->`
      + `<rect x="34" y="78" width="36" height="50" rx="6" fill="#2a5d54" stroke="#183832" stroke-width="2"/>`
      + `<rect x="44" y="72" width="16" height="6" rx="2" fill="#e5a93b" stroke="#8a5a14" stroke-width="1.2"/>`
      + `<text x="52" y="100" text-anchor="middle" fill="#fff8e0" font-size="12" font-weight="800">+</text>`
      + `<text x="52" y="119" text-anchor="middle" fill="#d9ece8" font-size="12" font-weight="800">−</text>`
      + `<!-- Test material slot on right -->`
      + `<rect x="251" y="79" width="34" height="48" rx="6" fill="${mat.color}" stroke="${mat.stroke}" stroke-width="2.2"/>`
      + `<circle cx="268" cy="79" r="4" fill="#c9953e" stroke="#6d4c17" stroke-width="1.2"/>`
      + `<circle cx="268" cy="127" r="4" fill="#c9953e" stroke="#6d4c17" stroke-width="1.2"/>`
      + `<!-- Switch at bottom -->`
      + `<circle cx="136" cy="146" r="5" fill="#d9b25f" stroke="#6e4b16" stroke-width="1.6"/>`
      + `<circle cx="204" cy="146" r="5" fill="#d9b25f" stroke="#6e4b16" stroke-width="1.6"/>`
      + swLine
      + bulbs
      + `</svg>`;
  }

  function objectGraphicSvg(obj, cx, cy) {
    if (obj.shape === "oval") {
      return `<ellipse cx="${cx}" cy="${cy}" rx="17" ry="22" fill="${obj.color}" stroke="${obj.stroke}" stroke-width="2"/>`
        + `<ellipse cx="${cx - 5}" cy="${cy - 7}" rx="4" ry="7" fill="rgba(255,255,255,0.55)"/>`;
    }
    if (obj.shape === "cube") {
      return `<rect x="${cx - 17}" y="${cy - 17}" width="34" height="34" rx="7" fill="${obj.color}" stroke="${obj.stroke}" stroke-width="2" opacity="0.92"/>`
        + `<path d="M${cx - 10} ${cy - 9} L${cx + 4} ${cy - 9} M${cx - 10} ${cy - 2} L${cx - 2} ${cy - 2}" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    if (obj.shape === "round") {
      return `<circle cx="${cx}" cy="${cy + 2}" r="18" fill="${obj.color}" stroke="${obj.stroke}" stroke-width="2"/>`
        + `<path d="M${cx} ${cy - 15} Q${cx + 3} ${cy - 24} ${cx + 8} ${cy - 22}" fill="none" stroke="#5c3a1e" stroke-width="2.6" stroke-linecap="round"/>`
        + `<ellipse cx="${cx + 9}" cy="${cy - 17}" rx="6" ry="3.2" transform="rotate(-24 ${cx + 9} ${cy - 17})" fill="#4c9c4d"/>`;
    }
    if (obj.shape === "cork") {
      return `<path d="M${cx - 15} ${cy - 12} L${cx + 15} ${cy - 12} L${cx + 18} ${cy + 12} L${cx - 18} ${cy + 12} Z" fill="${obj.color}" stroke="${obj.stroke}" stroke-width="2" stroke-linejoin="round"/>`
        + `<circle cx="${cx - 6}" cy="${cy - 2}" r="1.8" fill="#8b6233"/><circle cx="${cx + 7}" cy="${cy + 4}" r="2" fill="#8b6233"/><circle cx="${cx + 1}" cy="${cy - 5}" r="1.4" fill="#8b6233"/>`;
    }
    if (obj.shape === "bolt") {
      return `<rect x="${cx - 22}" y="${cy - 9}" width="44" height="18" rx="4" fill="${obj.color}" stroke="${obj.stroke}" stroke-width="2"/>`
        + `<rect x="${cx - 12}" y="${cy - 16}" width="24" height="10" rx="2.5" fill="${obj.color}" stroke="${obj.stroke}" stroke-width="2"/>`
        + `<line x1="${cx - 14}" y1="${cy + 3}" x2="${cx + 14}" y2="${cy + 3}" stroke="#aab6c2" stroke-width="2" opacity="0.6"/>`;
    }
    return `<rect x="${cx - 22}" y="${cy - 12}" width="44" height="24" rx="4" fill="${obj.color}" stroke="${obj.stroke}" stroke-width="2"/>`
      + `<path d="M${cx - 16} ${cy - 3} Q${cx} ${cy - 6} ${cx + 16} ${cy - 2} M${cx - 14} ${cy + 5} Q${cx + 2} ${cy + 2} ${cx + 15} ${cy + 6}" fill="none" stroke="${obj.stroke}" stroke-width="1.2" opacity="0.5"/>`;
  }

  function beakerSvg({ mode = "density", densityRes = null, mixtureId = "sugar", mixed = false } = {}) {
    const surfaceY = 66;
    const bottomY = 164;
    const gradMarks = [86, 106, 126, 146]
      .map((y) => `<line x1="94" y1="${y}" x2="108" y2="${y}" stroke="rgba(45,62,72,0.42)" stroke-width="1.5"/>`)
      .join("");

    let liquidMarkup = "";
    let bodyMarkup = "";

    if (mode === "mixtures") {
      if (mixtureId === "oil_water") {
        liquidMarkup = mixed
          ? `<rect x="86" y="${surfaceY}" width="148" height="44" fill="#edd06e" opacity="0.9"/><rect x="86" y="${surfaceY + 44}" width="148" height="54" fill="#68b9de" opacity="0.86"/>`
          + `<circle cx="122" cy="108" r="5" fill="#edd06e" opacity="0.75"/><circle cx="186" cy="112" r="4" fill="#edd06e" opacity="0.75"/>`
          : `<rect x="86" y="${surfaceY + 14}" width="148" height="84" fill="#68b9de" opacity="0.84"/>`
          + `<rect x="86" y="${surfaceY}" width="148" height="16" fill="#edd06e" opacity="0.88"/>`;
      } else if (mixtureId === "soda_lemon") {
        liquidMarkup = `<rect x="86" y="${surfaceY}" width="148" height="${bottomY - surfaceY}" fill="${mixed ? "#f7e79c" : "#7ec8e8"}" opacity="0.82"/>`;
        if (mixed) {
          const bubbles = [[112, 146, 5], [134, 122, 6], [156, 138, 4.5], [174, 104, 6.5], [198, 132, 4], [144, 88, 5], [186, 82, 4.5], [124, 96, 3.5], [164, 152, 5.5]]
            .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,255,255,0.88)" stroke="#9ab5c2" stroke-width="1" class="lab-bubble"/>`)
            .join("");
          bodyMarkup = bubbles
            + `<ellipse cx="160" cy="64" rx="56" ry="8" fill="rgba(255,255,255,0.85)" class="lab-bubble"/>`;
        } else {
          bodyMarkup = `<path d="M126 158 L194 158 L184 146 L136 146 Z" fill="#f7f4eb" stroke="#bfb7a4" stroke-width="1.4"/>`;
        }
      } else {
        liquidMarkup = `<rect x="86" y="${surfaceY}" width="148" height="${bottomY - surfaceY}" fill="${mixed ? "#6cc4e2" : "#7ec8e8"}" opacity="0.78"/>`;
        if (mixed) {
          const sparkles = [[118, 92], [146, 118], [182, 98], [162, 142], [202, 128], [134, 144], [170, 82]]
            .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#ffffff" opacity="0.88"/>`)
            .join("");
          bodyMarkup = sparkles;
        } else {
          bodyMarkup = `<rect x="122" y="144" width="16" height="16" rx="2" fill="#ffffff" stroke="#c8d0d6" stroke-width="1.3"/>`
            + `<rect x="148" y="146" width="16" height="16" rx="2" fill="#ffffff" stroke="#c8d0d6" stroke-width="1.3"/>`
            + `<rect x="176" y="143" width="15" height="15" rx="2" fill="#ffffff" stroke="#c8d0d6" stroke-width="1.3"/>`;
        }
      }
    } else {
      const res = densityRes || evaluateDensity();
      const liq = findById(LIQUIDS, res.liquid);
      const obj = findById(OBJECTS, res.object);
      liquidMarkup = `<rect x="86" y="${surfaceY}" width="148" height="${bottomY - surfaceY}" fill="${liq.color}" opacity="0.82"/>`
        + `<ellipse cx="160" cy="${surfaceY}" rx="74" ry="7" fill="rgba(255,255,255,0.45)"/>`;
      // Compute vertical center accurately from submergedRatio
      const objHalfH = obj.shape === "oval" ? 22 : obj.shape === "cube" ? 17 : obj.shape === "round" ? 18 : 12;
      const cy = res.floats
        ? surfaceY + (2 * res.submergedRatio - 1) * objHalfH
        : bottomY - objHalfH - 2;
      bodyMarkup = objectGraphicSvg(obj, 160, Math.max(44, Math.min(bottomY - objHalfH - 1, cy)));
    }

    return `<svg viewBox="0 0 320 186" class="lab-svg lab-beaker-svg" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">`
      + `<rect x="4" y="4" width="312" height="178" rx="16" fill="#f3f9fb" stroke="#b9d1da" stroke-width="2"/>`
      + `<rect x="26" y="164" width="268" height="12" rx="6" fill="#d9c6a3"/>`
      + `<clipPath id="lab-beaker-clip"><rect x="86" y="34" width="148" height="130" rx="4"/></clipPath>`
      + `<g clip-path="url(#lab-beaker-clip)">${liquidMarkup}${bodyMarkup}</g>`
      + `<path d="M80 34 H86 V160 Q86 164 90 164 H230 Q234 164 234 160 V34 H240" fill="none" stroke="#456573" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`
      + gradMarks
      + `</svg>`;
  }

  function solarSystemSvg(selectedId = "earth") {
    const cx = 160;
    const cy = 96;
    const scaleY = 0.56;
    const stars = [[24, 24], [52, 42], [292, 28], [276, 68], [32, 152], [288, 156], [198, 22], [118, 20], [66, 168], [244, 170], [16, 94], [304, 102]]
      .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 1.8 : 1.1}" fill="#fff6cf" opacity="${i % 2 === 0 ? 0.85 : 0.55}"/>`)
      .join("");
    const orbits = PLANETS.map((pl) => {
      const sel = pl.id === selectedId;
      return `<ellipse cx="${cx}" cy="${cy}" rx="${pl.orbitR}" ry="${(pl.orbitR * scaleY).toFixed(1)}" fill="none" stroke="${sel ? "rgba(255,220,120,0.8)" : "rgba(180,205,235,0.28)"}" stroke-width="${sel ? 1.8 : 1}"/>`;
    }).join("");
    const planets = PLANETS.map((pl) => {
      const rad = (pl.angleDeg * Math.PI) / 180;
      const px = cx + Math.cos(rad) * pl.orbitR;
      const py = cy + Math.sin(rad) * pl.orbitR * scaleY;
      const sel = pl.id === selectedId;
      const ring = pl.ring
        ? `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${(pl.r * 1.95).toFixed(1)}" ry="${(pl.r * 0.62).toFixed(1)}" transform="rotate(-18 ${px.toFixed(1)} ${py.toFixed(1)})" fill="none" stroke="#e5d5a7" stroke-width="2.2"/>`
        : "";
      const highlight = sel
        ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(pl.r + 5.2).toFixed(1)}" fill="none" stroke="#ffe177" stroke-width="2"/>`
        : "";
      return `${ring}<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pl.r}" fill="${pl.color}" stroke="${sel ? "#fffbe0" : "rgba(10,18,40,0.5)"}" stroke-width="1.2"/>${highlight}`;
    }).join("");

    return `<svg viewBox="0 0 320 192" class="lab-svg lab-solar-svg" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">`
      + `<defs><radialGradient id="lab-sun-g" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff9cc"/><stop offset="65%" stop-color="#f5be3b"/><stop offset="100%" stop-color="#d96a1c"/></radialGradient></defs>`
      + `<rect x="4" y="4" width="312" height="184" rx="16" fill="#10203a" stroke="#36537a" stroke-width="2"/>`
      + stars + orbits
      + `<circle cx="${cx}" cy="${cy}" r="22" fill="rgba(255,205,75,0.22)"/>`
      + `<circle cx="${cx}" cy="${cy}" r="15" fill="url(#lab-sun-g)"/>`
      + planets
      + `</svg>`;
  }

  function moonPhaseSvg(phaseIdx = 4) {
    const idx = ((Math.floor(Number(phaseIdx) || 0) % 8) + 8) % 8;
    const phase = MOON_PHASES[idx];
    const theta = (idx * Math.PI) / 4;
    const cx = 224;
    const cy = 96;
    const r = 46;
    let litPath = "";
    if (idx === 4) {
      litPath = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f7eed0"/>`;
    } else if (idx === 0) {
      litPath = "";
    } else {
      const rx = Math.abs(Math.cos(theta)) * r;
      if (idx < 4) {
        const sweep = idx < 2 ? 0 : 1;
        litPath = idx === 2
          ? `<path d="M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} Z" fill="#f7eed0"/>`
          : `<path d="M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} A${rx.toFixed(1)} ${r} 0 0 ${sweep} ${cx} ${cy - r} Z" fill="#f7eed0"/>`;
      } else {
        const sweep = idx > 6 ? 1 : 0;
        litPath = idx === 6
          ? `<path d="M${cx} ${cy - r} A${r} ${r} 0 0 0 ${cx} ${cy + r} Z" fill="#f7eed0"/>`
          : `<path d="M${cx} ${cy - r} A${r} ${r} 0 0 0 ${cx} ${cy + r} A${rx.toFixed(1)} ${r} 0 0 ${sweep} ${cx} ${cy - r} Z" fill="#f7eed0"/>`;
      }
    }

    // Left mini orbital diagram: Sun on left, Earth in center, Moon orbiting
    const ox = 86;
    const oy = 96;
    const or = 44;
    const mAngle = Math.PI - theta;
    const mx = ox + Math.cos(mAngle) * or;
    const my = oy - Math.sin(mAngle) * or;

    return `<svg viewBox="0 0 320 192" class="lab-svg lab-moon-svg" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">`
      + `<rect x="4" y="4" width="312" height="184" rx="16" fill="#101f38" stroke="#36537a" stroke-width="2"/>`
      + `<circle cx="24" cy="28" r="1.4" fill="#fff5cc"/><circle cx="152" cy="36" r="1.5" fill="#fff5cc"/><circle cx="294" cy="40" r="1.6" fill="#fff5cc"/><circle cx="288" cy="154" r="1.3" fill="#fff5cc"/><circle cx="158" cy="160" r="1.2" fill="#fff5cc"/>`
      + `<!-- Sun glow from left -->`
      + `<circle cx="16" cy="${oy}" r="18" fill="#f5be3b" opacity="0.92"/>`
      + `<path d="M36 74 L46 74 M36 96 L46 96 M36 118 L46 118" stroke="#ffd86b" stroke-width="2" stroke-linecap="round"/>`
      + `<!-- Orbit & Earth -->`
      + `<circle cx="${ox}" cy="${oy}" r="${or}" fill="none" stroke="rgba(180,210,240,0.38)" stroke-width="1.4" stroke-dasharray="4 4"/>`
      + `<circle cx="${ox}" cy="${oy}" r="12" fill="#3b88d8" stroke="#a6d4ff" stroke-width="1.2"/>`
      + `<path d="M${ox} ${oy - 12} A12 12 0 0 1 ${ox} ${oy + 12} Z" fill="rgba(8,16,36,0.62)"/>`
      + `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="7" fill="#38475c" stroke="#ffe177" stroke-width="1.8"/>`
      + `<path d="M${mx.toFixed(1)} ${(my - 7).toFixed(1)} A7 7 0 0 0 ${mx.toFixed(1)} ${(my + 7).toFixed(1)} Z" fill="#f7eed0"/>`
      + `<!-- Divider -->`
      + `<line x1="152" y1="24" x2="152" y2="168" stroke="rgba(180,210,240,0.22)" stroke-width="1.2"/>`
      + `<!-- Large Earth-view Moon -->`
      + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#28354b" stroke="#6c82a3" stroke-width="2"/>`
      + litPath
      + `<circle cx="${cx - 14}" cy="${cy - 12}" r="7" fill="rgba(100,115,135,0.16)"/>`
      + `<circle cx="${cx + 16}" cy="${cy + 14}" r="9" fill="rgba(100,115,135,0.14)"/>`
      + `<text x="${cx}" y="168" text-anchor="middle" fill="#e9f2ff" font-size="13" font-weight="800">${phase.illumPct}%</text>`
      + `</svg>`;
  }

  function seasonsEarthSvg(seasonId = "summer", daySlotId = "noon") {
    const sea = findById(SEASONS, seasonId);
    const slot = findById(DAY_SLOTS, daySlotId);
    const ex = 216;
    const ey = 96;
    const er = 44;
    // Negative SVG rotate tilts top pole toward Sun on the left (summer in North)
    const axisDeg = -sea.tiltSun;

    // Day-length gauge bar at bottom
    const barW = 112;
    const dayW = Math.round((sea.dayH / 24) * barW);

    // City dot along northern hemisphere latitude line (y = -20 relative to Earth center)
    let cityX = ex - 22;
    let cityY = ey - 18;
    let cityGlow = "#ffe066";
    if (slot.id === "dusk") { cityX = ex - 2; cityY = ey - 18; cityGlow = "#ff9d57"; }
    else if (slot.id === "midnight") { cityX = ex + 24; cityY = ey - 18; cityGlow = "#8ab4ff"; }
    else if (slot.id === "dawn") { cityX = ex - 2; cityY = ey - 12; cityGlow = "#f7c27d"; }

    const rays = [58, 77, 96, 115, 134]
      .map((y) => `<line x1="68" y1="${y}" x2="162" y2="${y}" stroke="${sea.id === "summer" ? "#ffdb58" : sea.id === "winter" ? "#ffe99e" : "#ffd86b"}" stroke-width="${sea.id === "summer" ? 3 : 2.1}" stroke-linecap="round" opacity="${sea.id === "winter" ? 0.62 : 0.92}"/>`)
      .join("");

    return `<svg viewBox="0 0 320 192" class="lab-svg lab-seasons-svg" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">`
      + `<defs><radialGradient id="lab-s-sun" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff8c4"/><stop offset="70%" stop-color="#f5be3b"/><stop offset="100%" stop-color="#d96b1c"/></radialGradient>`
      + `<clipPath id="lab-earth-clip"><circle cx="${ex}" cy="${ey}" r="${er}"/></clipPath></defs>`
      + `<rect x="4" y="4" width="312" height="184" rx="16" fill="#0f1f3a" stroke="#36537a" stroke-width="2"/>`
      + `<!-- Sun on left -->`
      + `<circle cx="38" cy="${ey}" r="28" fill="rgba(255,205,70,0.2)"/>`
      + `<circle cx="38" cy="${ey}" r="21" fill="url(#lab-s-sun)"/>`
      + rays
      + `<!-- Tilted Earth axis behind/above -->`
      + `<g transform="rotate(${axisDeg} ${ex} ${ey})">`
      + `<line x1="${ex}" y1="${ey - er - 18}" x2="${ex}" y2="${ey + er + 18}" stroke="#ffe694" stroke-width="2.4" stroke-dasharray="5 3"/>`
      + `<text x="${ex}" y="${ey - er - 22}" text-anchor="middle" fill="#ffe694" font-size="11" font-weight="800">N</text>`
      + `<text x="${ex}" y="${ey + er + 30}" text-anchor="middle" fill="#ffe694" font-size="11" font-weight="800">S</text>`
      + `</g>`
      + `<!-- Earth body clipped -->`
      + `<g clip-path="url(#lab-earth-clip)">`
      + `<circle cx="${ex}" cy="${ey}" r="${er}" fill="#2f7fd0"/>`
      + `<path d="M${ex - 26} ${ey - 22} Q${ex - 8} ${ey - 30} ${ex + 10} ${ey - 12} Q${ex + 2} ${ey + 6} ${ex - 16} ${ey + 4} Z" fill="#52aa64"/>`
      + `<path d="M${ex + 8} ${ey + 6} Q${ex + 28} ${ey + 2} ${ex + 32} ${ey + 24} L${ex + 10} ${ey + 30} Z" fill="#469658"/>`
      + `<!-- Equator line rotated with axis -->`
      + `<line x1="${ex - er - 4}" y1="${ey}" x2="${ex + er + 4}" y2="${ey}" transform="rotate(${axisDeg} ${ex} ${ey})" stroke="rgba(255,255,255,0.68)" stroke-width="1.5" stroke-dasharray="3 3"/>`
      + `<!-- Night half (right of terminator) -->`
      + `<rect x="${ex}" y="${ey - er}" width="${er}" height="${er * 2}" fill="rgba(7,15,35,0.68)"/>`
      + `</g>`
      + `<circle cx="${ex}" cy="${ey}" r="${er}" fill="none" stroke="#9ac9f7" stroke-width="2"/>`
      + `<!-- City marker -->`
      + `<circle cx="${cityX}" cy="${cityY}" r="7.5" fill="rgba(255,255,255,0.28)"/>`
      + `<circle cx="${cityX}" cy="${cityY}" r="4.6" fill="${cityGlow}" stroke="#10203a" stroke-width="1.4"/>`
      + `<!-- Day/night length bar -->`
      + `<rect x="22" y="160" width="${barW}" height="12" rx="6" fill="#23375d" stroke="#5b7aa6" stroke-width="1.2"/>`
      + `<rect x="22" y="160" width="${dayW}" height="12" rx="6" fill="#f7c84b"/>`
      + `<text x="22" y="154" fill="#ffe694" font-size="11" font-weight="800">${sea.dayH}h / ${sea.nightH}h</text>`
      + `<text x="296" y="170" text-anchor="end" fill="#bcd5f7" font-size="11" font-weight="700">23.5°</text>`
      + `</svg>`;
  }

  return Object.freeze({
    DOME_HOUSE_ID,
    DOME_STEPS_REQUIRED,
    MAX_DISCOVERIES,
    ALL_BITS_MASK,
    VALID_TABS,
    SCIENCE_SUBJECTS,
    DISCOVERIES,
    HYPOTHESES,
    MATERIALS,
    LIQUIDS,
    OBJECTS,
    MIXTURES,
    PLANETS,
    MOON_PHASES,
    SEASONS,
    DAY_SLOTS,
    HERB_KINDS,
    HERB_IDS,
    MIX_IDS,
    PLANET_IDS,
    hasDomeTower,
    isUnlocked,
    housesUntilDome,
    gradeTier,
    ageBand,
    hasStoryDone,
    hasBabkaStoryDone,
    hasKapitanStoryDone,
    legacyScienceCount,
    scienceAnswerCount,
    migrateScienceCount,
    readState,
    readGrandmaNote,
    saveGrandmaNote,
    readCaptainLog,
    saveCaptainLog,
    recordScienceAnswer,
    recordDiscovery,
    setLastTab,
    evaluateCircuit,
    evaluateDensity,
    circuitSvg,
    beakerSvg,
    solarSystemSvg,
    moonPhaseSvg,
    seasonsEarthSvg,
  });
})();

if (typeof globalThis !== "undefined") globalThis.LabRules = LabRules;
