"use strict";

/**
 * Z06 · Reakcie na stavbu — Brief, joyful, strictly one-shot resident and
 * building celebration on live construction completion or upgrade.
 *
 * Invariants:
 *  - Zero new bitmap RAM (+0.00 MiB).
 *  - Zero save-format (v7) mutations.
 *  - Never fires on initial page load, reload, or return from minigames/screens.
 *  - Never replays after returning from a dialog/house/shop/minigame.
 *  - Never blocks or delays opening the next question or tapping the map.
 *  - Respects prefers-reduced-motion: reduce (0 motion, 0 bursts).
 */
const MestoReakcie = (() => {
  const DURATION = 2.2;
  const MAX_BURSTS = 2;
  const CHEER_RADIUS = 440;
  const PENDING_TTL_MS = 12000;

  function snapshotOf(levels, parks, growth) {
    const map = new Map();
    if (levels && typeof levels === "object") {
      for (const [id, raw] of Object.entries(levels)) {
        if (/^D\d+$/.test(id)) continue;
        const lv = Number(raw) || 0;
        if (lv > 0) map.set(id, lv);
      }
    }
    if (parks && typeof parks === "object") {
      for (const pid of ["P1", "P2", "P3"]) {
        const lv = Number(parks[pid]) || 0;
        if (lv > 0) map.set(pid, lv);
      }
    }
    if (Array.isArray(growth?.land)) {
      for (const plot of growth.land) {
        if (plot?.id && (Number(plot.progress) || 0) >= 7) {
          map.set("ext:" + plot.id, 1);
        }
      }
    }
    return map;
  }

  function pickRepresentative(candidates) {
    if (candidates.length <= MAX_BURSTS) return candidates;
    // Prefer primary landmark/house first (06, F1-F4, GAR, STD, 14), then well-spaced second target
    const priority = id => {
      if (id === "06") return 0;
      if (id === "14" || id === "GAR" || id === "STD") return 1;
      if (/^F\d$/.test(id)) return 2;
      if (/^P\d$/.test(id) || id.startsWith("ext:")) return 3;
      return 4;
    };
    const sorted = candidates.slice().sort((a, b) => priority(a.id) - priority(b.id) || a.id.localeCompare(b.id));
    const chosen = [sorted[0]];
    for (let i = 1; i < sorted.length && chosen.length < MAX_BURSTS; i++) {
      const c = sorted[i];
      if (chosen.every(o => Math.hypot(c.x - o.x, c.y - o.y) >= 160)) chosen.push(c);
    }
    return chosen;
  }

  function create() {
    let baselineReady = false;
    let prevSnapshot = new Map();
    const seen = new Set();
    let active = [];
    let pending = [];
    let totalTriggered = 0;
    let lastTriggeredKey = null;

    function markSeenUpTo(id, lv) {
      for (let l = 1; l <= lv; l++) seen.add(id + ":" + l);
    }

    function clearActive(crowd, playground) {
      if (active.length) {
        active = [];
        crowd?.clearCheer?.();
        playground?.clearCheer?.();
      }
    }

    function clearAll(crowd, playground) {
      pending = [];
      clearActive(crowd, playground);
    }

    function activate(bursts, crowd, playground) {
      if (!bursts.length) return;
      const nowActive = [];
      for (const b of bursts.slice(0, MAX_BURSTS)) {
        const cheerCount = crowd?.cheerAt ? crowd.cheerAt(b.x, b.y, b.duration, CHEER_RADIUS) : 0;
        if (b.id === "14" || Math.hypot(b.x - 1020, b.y - 945) < 220) {
          playground?.cheer?.(b.duration);
        }
        b.elapsed = 0;
        b.cheerCount = cheerCount;
        nowActive.push(b);
        totalTriggered++;
        lastTriggeredKey = b.key;
      }
      active = nowActive;
    }

    function observe(levels, parks, growth, opts = {}) {
      const cur = snapshotOf(levels, parks, growth);
      if (!baselineReady) {
        if (!opts.onMap) return [];
        for (const [id, lv] of cur) markSeenUpTo(id, lv);
        prevSnapshot = cur;
        baselineReady = true;
        return [];
      }

      const newlyCompleted = [];
      for (const [id, lv] of cur) {
        const prevLv = prevSnapshot.get(id) || 0;
        if (lv > prevLv && !seen.has(id + ":" + lv)) {
          newlyCompleted.push({ id, level: lv });
        }
        markSeenUpTo(id, lv);
      }
      prevSnapshot = cur;

      if (!newlyCompleted.length) return [];

      // Reduced motion or off-map builds: permanently marked seen, never animated or queued
      if (opts.reducedMotion || !opts.onMap) return [];

      const resolved = [];
      for (const item of newlyCompleted) {
        const target = opts.resolveTarget ? opts.resolveTarget(item.id) : null;
        if (!target) continue;
        const key = item.id + ":" + item.level;
        resolved.push({
          key,
          id: item.id,
          level: item.level,
          x: target.x,
          y: target.y,
          w: target.w || 120,
          h: target.h || 110,
          elapsed: 0,
          duration: DURATION,
          showBurst: !(opts.skipBurstIds && opts.skipBurstIds.has(key)),
          cheerCount: 0,
          queuedAt: performance.now(),
        });
      }
      if (!resolved.length) return [];

      const picked = pickRepresentative(resolved);
      if (opts.uiBusy) {
        // Keep only the latest build completion(s) while modal is open
        pending = picked.slice(0, MAX_BURSTS);
        return picked.map(b => b.key);
      }

      pending = [];
      activate(picked, opts.crowd, opts.playground);
      return picked.map(b => b.key);
    }

    function onMapVisibility(opts = {}) {
      const { onMap, uiBusy, reducedMotion, crowd, playground } = opts;
      if (reducedMotion || !onMap) {
        clearAll(crowd, playground);
        return;
      }
      if (uiBusy) {
        // Once a reaction already started playing on the open map and the user
        // opens a dialog (e.g. next question / shop), clear it so it never replays on close.
        clearActive(crowd, playground);
        return;
      }
      // Back on the unobstructed map: promote fresh pending completion once, then empty pending
      if (pending.length) {
        const now = performance.now();
        const fresh = pending.filter(b => now - b.queuedAt <= PENDING_TTL_MS);
        pending = [];
        if (fresh.length) activate(fresh, crowd, playground);
      }
    }

    function advance(dt, crowd, playground) {
      if (!active.length || !(dt > 0)) return;
      const step = Math.min(0.05, dt);
      let stillRunning = 0;
      for (let i = active.length - 1; i >= 0; i--) {
        const b = active[i];
        b.elapsed += step;
        if (b.elapsed >= b.duration) active.splice(i, 1);
        else stillRunning++;
      }
      if (!stillRunning) {
        crowd?.clearCheer?.();
        playground?.clearCheer?.();
      }
    }

    function settle(crowd, playground) {
      clearAll(crowd, playground);
    }

    function poses() {
      return active.map(b => ({
        key: b.key,
        id: b.id,
        level: b.level,
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        progress: Math.min(1, b.elapsed / b.duration),
        elapsed: b.elapsed,
        duration: b.duration,
        showBurst: b.showBurst,
        cheerCount: b.cheerCount,
      }));
    }

    function state() {
      return {
        baselineReady,
        activeCount: active.length,
        pendingCount: pending.length,
        totalTriggered,
        lastTriggeredKey,
        seenCount: seen.size,
        bursts: poses(),
      };
    }

    return {
      observe,
      onMapVisibility,
      advance,
      settle,
      poses,
      state,
      hasPending: () => pending.length > 0,
      hasActive: () => active.length > 0,
    };
  }

  return { create, snapshotOf, DURATION, MAX_BURSTS, CHEER_RADIUS };
})();
