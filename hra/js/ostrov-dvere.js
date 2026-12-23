"use strict";

/**
 * Z04 · Dvere — Exact per-(building, level L1–L5) 2K entrance doorways,
 * arrival-triggered open/close animation with zero facade shift (+0.00 MiB RAM),
 * and a strict single-entry guard preventing duplicate interior entries on double-tap.
 */
const MestoDvere = (() => {
  // Exact local sprite rects [lx, ly, lw, lh, kind, skewY?] relative to MESTO_DATA.parts["<id>/<lvl>/body"].
  // kind: "s"=single leaf, "d"=double leaves, "a"=arched single, "ad"=arched double, "sl"=glass sliding.
  const DOORS = {
    // 06 · Môj dom (L1–L5)
    "06/1": [88, 58, 17, 30, "s", -0.22],
    "06/2": [122, 134, 16, 29, "s"],
    "06/3": [112, 273, 27, 40, "d"],
    "06/4": [111, 368, 28, 36, "d"],
    "06/5": [119, 430, 16, 21, "d"],

    // F1–F4 · Továrne (L1–L5; F2/5 omitted where courtyard carousel sits in front of portal)
    "F1/1": [76, 49, 13, 20, "s", -0.16],
    "F1/2": [89, 51, 12, 18, "a"],
    "F1/3": [76, 68, 13, 17, "ad"],
    "F1/4": [82, 88, 13, 18, "ad"],
    "F1/5": [82, 103, 14, 19, "ad"],

    "F2/1": [29, 43, 8, 14, "s"],
    "F2/2": [76, 65, 11, 19, "a"],
    "F2/3": [76, 72, 12, 17, "ad"],
    "F2/4": [85, 94, 12, 19, "ad"],

    "F3/1": [93, 38, 9, 15, "s"],
    "F3/2": [87, 47, 13, 16, "d"],
    "F3/3": [84, 59, 12, 17, "a"],
    "F3/4": [85, 68, 12, 18, "ad"],
    "F3/5": [85, 76, 13, 19, "ad"],

    "F4/1": [78, 49, 10, 14, "s"],
    "F4/2": [55, 53, 15, 22, "a"],
    "F4/3": [79, 65, 11, 17, "a"],
    "F4/4": [83, 79, 12, 18, "ad"],
    "F4/5": [96, 86, 10, 16, "a"],

    // 01–10 · Sever a námestie (L1–L5)
    "01/1": [87, 68, 14, 27, "s", -0.16],
    "01/2": [79, 222, 25, 41, "d"],
    "01/3": [91, 364, 17, 34, "s"],
    "01/4": [84, 402, 24, 29, "d"],
    "01/5": [82, 432, 29, 27, "d"],

    "02/1": [102, 62, 14, 26, "s", 0.18],
    "02/2": [109, 113, 15, 30, "a"],
    "02/3": [68, 252, 20, 34, "ad"],
    "02/4": [82, 396, 21, 32, "ad"],
    "02/5": [80, 418, 24, 26, "d"],

    "03/1": [63, 58, 14, 26, "s", -0.10],
    "03/2": [50, 136, 17, 29, "s"],
    "03/3": [67, 189, 17, 28, "ad"],
    "03/4": [66, 338, 17, 28, "ad"],
    "03/5": [67, 354, 20, 29, "ad"],

    "04/1": [82, 72, 12, 23, "s", -0.15],
    "04/2": [76, 112, 14, 25, "a"],
    "04/3": [77, 195, 10, 22, "a"],
    "04/4": [72, 344, 22, 32, "ad"],
    "04/5": [70, 356, 20, 27, "ad"],

    "05/1": [95, 58, 16, 27, "s", -0.10],
    "05/2": [85, 132, 17, 31, "a"],
    "05/3": [117, 268, 21, 33, "ad"],
    "05/4": [91, 342, 26, 26, "sl"],
    "05/5": [94, 369, 22, 18, "sl"],

    "07/1": [73, 80, 15, 28, "s", 0.15],
    "07/2": [86, 154, 20, 36, "s"],
    "07/3": [83, 297, 23, 35, "d"],
    "07/4": [88, 420, 22, 26, "d"],
    "07/5": [89, 434, 22, 22, "d"],

    "08/1": [91, 51, 14, 26, "s", -0.12],
    "08/2": [116, 149, 18, 30, "d"],
    "08/3": [83, 189, 18, 30, "ad"],
    "08/4": [79, 322, 25, 24, "sl"],
    "08/5": [73, 337, 21, 24, "sl"],

    "09/1": [75, 89, 14, 28, "s", -0.22],
    "09/2": [66, 114, 14, 25, "a"],
    "09/3": [70, 188, 17, 26, "ad"],
    "09/4": [85, 396, 15, 25, "ad"],
    "09/5": [88, 396, 14, 22, "ad"],

    "10/1": [50, 54, 13, 21, "s", 0.14],
    "10/2": [51, 103, 15, 25, "s"],
    "10/3": [73, 220, 20, 31, "d"],
    "10/4": [77, 354, 24, 26, "sl"],
    "10/5": [74, 363, 24, 23, "sl"],

    // 21–30 · JV obchody a kaviarne (L1–L5)
    "21/1": [48, 56, 11, 20, "s"], "21/2": [52, 68, 12, 20, "a"], "21/3": [50, 74, 11, 18, "a"], "21/4": [48, 72, 12, 18, "a"], "21/5": [51, 76, 12, 19, "a"],
    "22/1": [59, 63, 11, 19, "s"], "22/2": [53, 76, 11, 18, "s"], "22/3": [54, 79, 12, 19, "a"], "22/4": [55, 83, 12, 19, "a"], "22/5": [54, 83, 12, 19, "a"],
    "23/1": [43, 62, 12, 20, "a"], "23/2": [44, 88, 12, 19, "a"], "23/3": [55, 99, 12, 20, "a"], "23/4": [57, 106, 12, 20, "a"], "23/5": [62, 121, 12, 20, "a"],
    "24/1": [51, 56, 11, 19, "s"], "24/2": [48, 78, 11, 19, "s"], "24/3": [59, 88, 13, 21, "a"], "24/4": [57, 100, 12, 20, "a"], "24/5": [74, 114, 11, 19, "a"],
    "25/1": [44, 54, 10, 17, "s"], "25/2": [43, 63, 11, 19, "s"], "25/3": [49, 75, 11, 19, "a"], "25/4": [45, 86, 12, 20, "a"], "25/5": [43, 102, 12, 20, "a"],
    "26/1": [46, 61, 10, 17, "a"], "26/2": [47, 80, 11, 18, "a"], "26/3": [49, 93, 12, 19, "a"], "26/4": [51, 105, 12, 19, "a"], "26/5": [53, 116, 12, 19, "a"],
    "27/1": [49, 61, 11, 20, "s"], "27/2": [53, 76, 11, 19, "s"], "27/3": [53, 88, 11, 19, "s"], "27/4": [55, 98, 12, 20, "a"], "27/5": [54, 110, 12, 19, "a"],
    "28/1": [38, 53, 11, 19, "s"], "28/2": [55, 74, 12, 19, "a"], "28/3": [55, 86, 12, 20, "a"], "28/4": [55, 98, 12, 19, "a"], "28/5": [57, 110, 12, 20, "a"],
    "29/1": [44, 63, 10, 18, "s"], "29/2": [45, 76, 11, 18, "a"], "29/3": [54, 92, 12, 19, "a"], "29/4": [55, 100, 12, 20, "a"], "29/5": [57, 113, 12, 20, "a"],
    "30/1": [57, 75, 11, 19, "a"], "30/2": [46, 78, 12, 19, "a"], "30/3": [45, 88, 11, 19, "a"], "30/4": [45, 100, 11, 19, "a"], "30/5": [45, 112, 11, 19, "a"],

    // 11–20 · JZ vily s viditeľným vchodom (ihrisko 14 L2–L5 a zakryté pergoly vynechané)
    "11/1": [72, 37, 9, 14, "s"], "11/2": [57, 45, 10, 16, "s"], "11/3": [53, 56, 10, 16, "a"], "11/4": [48, 63, 10, 16, "a"], "11/5": [53, 73, 10, 15, "a"],
    "12/1": [60, 50, 10, 17, "s"], "12/2": [61, 62, 10, 17, "s"], "12/4": [52, 83, 11, 17, "a"],
    "13/1": [66, 52, 10, 17, "s"], "13/2": [63, 61, 10, 16, "s"], "13/3": [57, 70, 11, 17, "a"], "13/4": [51, 85, 11, 17, "a"], "13/5": [53, 93, 11, 17, "a"],
    "15/1": [45, 47, 10, 16, "s"], "15/2": [55, 53, 10, 16, "s"], "15/3": [54, 59, 11, 17, "a"], "15/4": [55, 57, 10, 16, "a"], "15/5": [55, 57, 10, 16, "a"],
    "16/1": [53, 47, 10, 16, "s"],
    "17/1": [46, 51, 9, 16, "s"], "17/2": [57, 63, 11, 16, "s"], "17/3": [69, 73, 10, 17, "a"], "17/4": [69, 83, 10, 17, "a"],
    "18/1": [45, 47, 10, 16, "s"], "18/2": [45, 53, 10, 16, "s"], "18/3": [43, 61, 10, 16, "s"], "18/4": [43, 67, 10, 16, "a"], "18/5": [43, 77, 10, 16, "a"],
    "19/1": [41, 49, 10, 16, "s"], "19/2": [41, 57, 10, 16, "a"], "19/3": [39, 67, 10, 16, "a"], "19/4": [39, 75, 10, 16, "a"], "19/5": [40, 87, 10, 16, "a"],
    "20/1": [45, 43, 11, 17, "s"], "20/2": [45, 43, 11, 17, "s"], "20/3": [49, 51, 11, 17, "a"], "20/4": [49, 57, 10, 16, "a"], "20/5": [49, 67, 10, 16, "a"],
  };

  const OPEN_DUR = 0.26;
  const HOLD_DUR = 1.45;
  const CLOSE_DUR = 0.38;
  const ENTRY_BEAT_MS = 270;
  const ENTRY_DEBOUNCE_MS = 650;
  const ARRIVAL_DIST = 112;

  function easeInOut(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function rawSpec(id, level) {
    if (!id || !level) return null;
    return DOORS[`${id}/${level}`] || null;
  }

  function specFor(id, levels, parts) {
    const lvl = levels?.[id];
    if (!lvl) return null;
    const raw = rawSpec(id, lvl);
    const part = raw && parts?.[`${id}/${lvl}/body`];
    if (!raw || !part) return null;
    return {
      id,
      level: lvl,
      wx: part.x + raw[0],
      wy: part.y + raw[1],
      w: raw[2],
      h: raw[3],
      kind: raw[4],
      skewY: raw[5] || 0,
    };
  }

  function create() {
    let levels = {};
    let parts = {};
    let objects = {};
    const active = new Map(); // id -> { id, level, t, phase, hold, mode, spec }
    let aim = null;           // { id, opened }
    let entryLock = null;     // { id, timer, until, committed }
    let lastEnteredId = null;

    function setContext(nextLevels, nextParts, nextObjects, reducedMotion = false) {
      levels = nextLevels || {};
      parts = nextParts || {};
      objects = nextObjects || {};
      // Update specs or drop doors whose building disappeared / upgraded to a non-door level
      for (const [id, st] of active.entries()) {
        const sp = specFor(id, levels, parts);
        if (!sp || sp.level !== st.level) {
          active.delete(id);
        } else {
          st.spec = sp;
        }
      }
      if (reducedMotion) settle();
    }

    function openDoor(id, mode = "visit", reducedMotion = false) {
      const sp = specFor(id, levels, parts);
      if (!sp) return false;
      if (reducedMotion) {
        // Under reduced motion avoid continuous swing animation; snap closed cleanly.
        active.delete(id);
        return true;
      }
      const existing = active.get(id);
      if (existing) {
        existing.spec = sp;
        existing.mode = mode;
        existing.phase = existing.t >= 0.99 ? "hold" : "opening";
        existing.hold = mode === "enter" ? 1.2 : HOLD_DUR;
      } else {
        active.set(id, {
          id,
          level: sp.level,
          t: 0,
          phase: "opening",
          hold: mode === "enter" ? 1.2 : HOLD_DUR,
          mode,
          spec: sp,
        });
      }
      return true;
    }

    function closeDoor(id, immediate = false) {
      const st = active.get(id);
      if (!st) return;
      if (immediate) {
        active.delete(id);
      } else {
        st.phase = "closing";
        st.hold = 0;
      }
    }

    function aimAt(id) {
      const cleanId = id && !id.startsWith("stavba/") && !id.startsWith("ozdoba/") ? id : null;
      if (aim && aim.id && aim.id !== cleanId) {
        // Walking away from a previously visited door closes it cleanly
        const prev = active.get(aim.id);
        if (prev && prev.mode === "visit") prev.phase = "closing";
      }
      if (cleanId && specFor(cleanId, levels, parts)) {
        aim = { id: cleanId, opened: false };
      } else {
        aim = null;
      }
    }

    function cancelEntry() {
      if (entryLock?.timer) clearTimeout(entryLock.timer);
      entryLock = null;
    }

    /**
     * Guarded single-entry transition for enterable buildings (06, GAR, F1–F4 stage 3, STD, TR, pristav).
     * Blocks rapid double-taps so onSelect/interior entry NEVER fires twice.
     */
    function requestEntry(id, reducedMotion, commitFn) {
      const now = performance.now();
      if (entryLock && (!entryLock.committed || now < entryLock.until)) {
        return false;
      }
      cancelEntry();
      const sp = specFor(id, levels, parts);
      lastEnteredId = sp ? id : null;

      if (sp && !reducedMotion) {
        aim = { id, opened: true };
        openDoor(id, "enter", false);
        const lock = { id, timer: 0, until: now + ENTRY_BEAT_MS + ENTRY_DEBOUNCE_MS, committed: false };
        entryLock = lock;
        lock.timer = setTimeout(() => {
          if (entryLock !== lock) return;
          lock.committed = true;
          lock.until = performance.now() + ENTRY_DEBOUNCE_MS;
          commitFn();
        }, ENTRY_BEAT_MS);
        return true;
      }

      entryLock = { id, timer: 0, until: now + ENTRY_DEBOUNCE_MS, committed: true };
      commitFn();
      return true;
    }

    function onReturn(reducedMotion = false) {
      cancelEntry();
      const id = lastEnteredId;
      lastEnteredId = null;
      if (!id) return;
      const sp = specFor(id, levels, parts);
      if (!sp || reducedMotion) {
        active.delete(id);
        return;
      }
      // Gently close the door behind the player as they step back onto the island
      active.set(id, {
        id,
        level: sp.level,
        t: 0.85,
        phase: "closing",
        hold: 0,
        mode: "exit",
        spec: sp,
      });
    }

    function advance(dt, walkerPose) {
      // 1. Check arrival at the targeted building entrance (ONLY aim.id opens; passed-by buildings stay shut!)
      if (aim && !aim.opened && walkerPose && !walkerPose.target) {
        const anc = objects[aim.id]?.anchor;
        if (anc) {
          const dist = Math.hypot(walkerPose.x - anc[0], walkerPose.y - anc[1]);
          if (dist <= ARRIVAL_DIST) {
            aim.opened = true;
            openDoor(aim.id, "visit", false);
          }
        }
      }
      // If walker starts walking away from an open visited door, start closing smoothly
      if (walkerPose?.target) {
        for (const st of active.values()) {
          if (st.mode === "visit" && st.phase === "hold") {
            const anc = objects[st.id]?.anchor;
            if (!anc || Math.hypot(walkerPose.x - anc[0], walkerPose.y - anc[1]) > ARRIVAL_DIST + 14) {
              st.phase = "closing";
            }
          }
        }
      }

      if (!active.size || !(dt > 0)) return;
      const step = Math.min(0.05, dt);
      for (const [id, st] of active.entries()) {
        if (st.phase === "opening") {
          st.t = Math.min(1, st.t + step / OPEN_DUR);
          if (st.t >= 1) st.phase = "hold";
        } else if (st.phase === "hold") {
          st.hold -= step;
          if (st.hold <= 0) st.phase = "closing";
        } else if (st.phase === "closing") {
          st.t = Math.max(0, st.t - step / CLOSE_DUR);
          if (st.t <= 0) active.delete(id);
        }
      }
    }

    function settle() {
      active.clear();
      if (aim) aim.opened = true;
    }

    function poses() {
      if (!active.size) return [];
      const out = [];
      for (const st of active.values()) {
        const open = easeInOut(st.t);
        if (open <= 0.004) continue;
        out.push({
          id: st.id,
          level: st.level,
          wx: st.spec.wx,
          wy: st.spec.wy,
          w: st.spec.w,
          h: st.spec.h,
          kind: st.spec.kind,
          skewY: st.spec.skewY,
          open,
          phase: st.phase,
          mode: st.mode,
        });
      }
      return out;
    }

    function isLocked() {
      return Boolean(entryLock && (!entryLock.committed || performance.now() < entryLock.until));
    }

    function homeDoors() {
      const out = [];
      for (const [id, lv] of Object.entries(levels || {})) {
        if (!(lv > 0) || !/^\d{2}$/.test(id)) continue;
        const sp = specFor(id, levels, parts);
        if (!sp) continue;
        const dx = sp.wx + sp.w * 0.5;
        const dy = sp.wy + sp.h;
        const anc = objects[id]?.anchor;
        out.push({ id, x: dx, y: dy, stopX: anc ? anc[0] : dx, stopY: anc ? anc[1] : (dy + 10) });
      }
      return out;
    }

    return {
      setContext,
      specFor: id => specFor(id, levels, parts),
      openDoor,
      closeDoor,
      aimAt,
      requestEntry,
      cancelEntry,
      onReturn,
      advance,
      settle,
      poses,
      isLocked,
      homeDoors,
    };
  }

  return {
    create,
    specFor,
    rawSpec,
    hasDoor: (id, level) => Boolean(rawSpec(id, level)),
    count: () => Object.keys(DOORS).length,
    DOORS,
  };
})();
