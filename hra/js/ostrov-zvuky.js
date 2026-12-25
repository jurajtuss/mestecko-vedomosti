"use strict";

/**
 * Z07 · Miestne zvuky — Gentle, position-aware Mediterranean ambient soundscape
 * (sea surf, central square fountain & birds/crickets, eastern harbour cove)
 * synthesized via Web Audio API (+0.00 MiB bitmap RAM, 0 network requests,
 * 0 extra HTMLMediaElements).
 *
 * Guarantees:
 *  - Smoothly shifts mix as camera moves/zooms between square, harbour, and sea.
 *  - Ducks immediately (-22 dB) whenever answer feedback cues play and dims
 *    while the question modal is open so answer feedback is never masked.
 *  - Strictly respects mute (zvuk: false), tab visibility (document.hidden),
 *    off-map screens (e.g. house interior), and browser autoplay gesture gates.
 */
const MestoMiestneZvuky = (() => {
  const MASTER_MAX = 0.14;
  const DUCK_LEVEL = 0.08;
  const QUESTION_DIM = 0.22;
  const DEFAULT_DUCK_SEC = 1.35;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function computeWeights(loc) {
    if (!loc || !loc.onMap) return { sea: 0, square: 0, harbour: 0 };
    const x = Number.isFinite(loc.x) ? loc.x : 1360;
    const y = Number.isFinite(loc.y) ? loc.y : 826;
    const zoom = clamp(Number(loc.zoom) || 1, 0.5, 5);
    const zoomFocus = 0.78 + 0.22 * clamp((zoom - 1) / 2, 0, 1);

    const fnt = window.MESTO_DATA?.fountain || { cx: 1360, cy: 826 };
    const harb = window.MESTO_DATA?.extensions?.pristav?.anchor || [2165, 755];
    const plaz = window.MESTO_DATA?.shop?.plaz?.anchor || [980, 1210];

    // 1. Central square & fountain
    const dSq = Math.hypot((x - fnt.cx) / 520, (y - fnt.cy) / 340);
    const square = clamp(Math.max(0, 1 - dSq * dSq) * zoomFocus, 0, 1);

    // 2. Eastern harbour cove (only active once harbour plot is built/unlocked)
    let harbour = 0;
    if (loc.hasHarbour) {
      const dH = Math.hypot((x - harb[0]) / 480, (y - harb[1]) / 340);
      harbour = clamp(Math.max(0, 1 - dH * dH) * zoomFocus, 0, 1);
    }

    // 3. Surrounding Mediterranean sea & southern beach
    const dInland = Math.hypot((x - 1360) / 860, (y - 750) / 435);
    const coast = clamp((dInland - 0.42) / 0.58, 0, 1);
    const dBeach = Math.hypot((x - plaz[0]) / 460, (y - plaz[1]) / 290);
    const beachBoost = Math.max(0, 1 - dBeach * dBeach) * (loc.hasBeach ? 0.96 : 0.74);
    let sea = clamp(Math.max(coast, beachBoost, 0.06), 0, 1);
    if (harbour > 0.35) sea *= (1 - 0.42 * harbour);

    return {
      sea: Math.round(sea * 1000) / 1000,
      square: Math.round(square * 1000) / 1000,
      harbour: Math.round(harbour * 1000) / 1000,
    };
  }

  function makePinkNoiseBuffer(ctx, seconds = 3.0) {
    const rate = ctx.sampleRate || 44100;
    const len = Math.max(1024, Math.floor(rate * seconds));
    const buf = ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    // Deterministic seed for smooth, consistent sound texture
    let s = 0x7a07cafe;
    const rand = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
    };
    for (let i = 0; i < len; i++) {
      const white = rand();
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    // Seamless 40ms loop crossfade so noise never clicks on repeat
    const fade = Math.min(Math.floor(rate * 0.04), Math.floor(len / 8));
    for (let i = 0; i < fade; i++) {
      const u = i / fade;
      data[i] = data[i] * u + data[len - fade + i] * (1 - u);
    }
    return buf;
  }

  let activeInstance = null;
  let lastLocation = { x: 1360, y: 826, zoom: 1, night: false, hasHarbour: false, hasBeach: false, onMap: true, questionOpen: false };

  function create(enabledFn = () => false) {
    let ctx = null;
    let nodes = null;
    let permitted = false;
    let running = false;
    let duckUntil = 0;
    let duckTimer = 0;
    let suspendTimer = 0;
    let accentTimer = 0;
    let loc = { ...lastLocation };
    let weights = computeWeights(loc);
    let currentTargets = { master: 0, duck: 1, sea: 0, square: 0, harbour: 0, rain: 0, wind: 0 };

    function ensureGraph() {
      if (ctx) return true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        ctx = new AudioCtx();
      } catch {
        return false;
      }
      const noiseBuf = makePinkNoiseBuffer(ctx, 3.0);

      const masterGain = ctx.createGain();
      const duckGain = ctx.createGain();
      masterGain.gain.value = 0;
      duckGain.gain.value = 1;
      masterGain.connect(duckGain);
      duckGain.connect(ctx.destination);

      // Layer 1: Sea surf (warm low-pass pink noise with slow ocean-wave breath)
      const seaSrc = ctx.createBufferSource();
      seaSrc.buffer = noiseBuf;
      seaSrc.loop = true;
      const seaFilter = ctx.createBiquadFilter();
      seaFilter.type = "lowpass";
      seaFilter.frequency.value = 400;
      seaFilter.Q.value = 0.7;
      const seaLfo = ctx.createOscillator();
      seaLfo.frequency.value = 0.13;
      const seaLfoGain = ctx.createGain();
      seaLfoGain.gain.value = 135;
      seaLfo.connect(seaLfoGain);
      seaLfoGain.connect(seaFilter.frequency);
      const seaGain = ctx.createGain();
      seaGain.gain.value = 0;
      seaSrc.connect(seaFilter);
      seaFilter.connect(seaGain);
      seaGain.connect(masterGain);

      // Layer 2: Central square fountain water shimmer
      const sqSrc = ctx.createBufferSource();
      sqSrc.buffer = noiseBuf;
      sqSrc.loop = true;
      sqSrc.loopStart = 0.7;
      const sqFilter = ctx.createBiquadFilter();
      sqFilter.type = "bandpass";
      sqFilter.frequency.value = 1420;
      sqFilter.Q.value = 1.5;
      const sqLfo = ctx.createOscillator();
      sqLfo.frequency.value = 0.52;
      const sqLfoGain = ctx.createGain();
      sqLfoGain.gain.value = 180;
      sqLfo.connect(sqLfoGain);
      sqLfoGain.connect(sqFilter.frequency);
      const sqGain = ctx.createGain();
      sqGain.gain.value = 0;
      sqSrc.connect(sqFilter);
      sqFilter.connect(sqGain);
      sqGain.connect(masterGain);

      // Layer 3: Sheltered harbour cove lap
      const hbSrc = ctx.createBufferSource();
      hbSrc.buffer = noiseBuf;
      hbSrc.loop = true;
      hbSrc.loopStart = 1.45;
      const hbFilter = ctx.createBiquadFilter();
      hbFilter.type = "bandpass";
      hbFilter.frequency.value = 300;
      hbFilter.Q.value = 1.15;
      const hbLfo = ctx.createOscillator();
      hbLfo.frequency.value = 0.27;
      const hbLfoGain = ctx.createGain();
      hbLfoGain.gain.value = 70;
      hbLfo.connect(hbLfoGain);
      hbLfoGain.connect(hbFilter.frequency);
      const hbGain = ctx.createGain();
      hbGain.gain.value = 0;
      hbSrc.connect(hbFilter);
      hbFilter.connect(hbGain);
      hbGain.connect(masterGain);

      // Layer 4: Procedural soothing rain shower (highpass 950 Hz + lowpass 4200 Hz pink noise)
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      rainSrc.loopStart = 2.05;
      const rainHP = ctx.createBiquadFilter();
      rainHP.type = "highpass";
      rainHP.frequency.value = 950;
      const rainLP = ctx.createBiquadFilter();
      rainLP.type = "lowpass";
      rainLP.frequency.value = 4200;
      rainLP.Q.value = 0.6;
      const rainLfo = ctx.createOscillator();
      rainLfo.frequency.value = 0.18;
      const rainLfoGain = ctx.createGain();
      rainLfoGain.gain.value = 420;
      rainLfo.connect(rainLfoGain);
      rainLfoGain.connect(rainLP.frequency);
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainHP);
      rainHP.connect(rainLP);
      rainLP.connect(rainGain);
      rainGain.connect(masterGain);

      // Layer 5: Soft winter/mist breeze (bandpass 520 Hz pink noise with gentle gust LFO)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      windSrc.loopStart = 0.35;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 520;
      windFilter.Q.value = 1.6;
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.11;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 110;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windFilter.frequency);
      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);

      seaSrc.start(); seaLfo.start();
      sqSrc.start(); sqLfo.start();
      hbSrc.start(); hbLfo.start();
      rainSrc.start(); rainLfo.start();
      windSrc.start(); windLfo.start();

      nodes = { masterGain, duckGain, seaGain, sqGain, hbGain, rainGain, windGain };
      return true;
    }

    function playSoftAccent() {
      if (!ctx || !nodes || !running || ctx.state !== "running") return;
      if (performance.now() < duckUntil || loc.questionOpen) return;
      if ((loc.rainIntensity || 0) > 0.35) return;
      const now = ctx.currentTime;
      try {
        if (weights.harbour > 0.38 && !loc.night) {
          // Distant gentle seagull call over eastern harbour
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(1620, now);
          osc.frequency.exponentialRampToValueAtTime(1160, now + 0.24);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.022 * weights.harbour, now + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
          osc.connect(g); g.connect(nodes.masterGain);
          osc.start(now); osc.stop(now + 0.28);
        } else if (weights.square > 0.38) {
          // Soft daytime songbird chirp or gentle nighttime cricket pulse around square
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          if (!loc.night) {
            osc.frequency.setValueAtTime(2380, now);
            osc.frequency.exponentialRampToValueAtTime(2920, now + 0.08);
            osc.frequency.exponentialRampToValueAtTime(2520, now + 0.14);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.02 * weights.square, now + 0.025);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
            osc.connect(g); g.connect(nodes.masterGain);
            osc.start(now); osc.stop(now + 0.18);
          } else {
            osc.frequency.setValueAtTime(4050, now);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.012 * weights.square, now + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
            osc.connect(g); g.connect(nodes.masterGain);
            osc.start(now); osc.stop(now + 0.11);
          }
        }
      } catch { /* Non-critical ambient accent */ }
    }

    function stopAccents() {
      if (accentTimer) { clearInterval(accentTimer); accentTimer = 0; }
    }

    function ensureAccents() {
      if (!accentTimer) {
        accentTimer = setInterval(playSoftAccent, 6500);
      }
    }

    function shouldPlay() {
      return Boolean(permitted && enabledFn() && !document.hidden && loc.onMap);
    }

    function applyGains(fast = false) {
      const active = shouldPlay();
      const nowMs = performance.now();
      const ducked = nowMs < duckUntil;
      const duckVal = ducked ? DUCK_LEVEL : (loc.questionOpen ? QUESTION_DIM : 1.0);
      const nightScale = loc.night ? 0.76 : 1.0;
      const masterVal = active ? MASTER_MAX * nightScale : 0;

      const seaVal = active ? weights.sea * 0.85 : 0;
      const sqVal = active ? weights.square * 0.62 : 0;
      const hbVal = active ? weights.harbour * 0.92 : 0;
      const rainVal = active ? clamp(loc.rainIntensity || 0, 0, 1) * 0.82 : 0;
      const windVal = active ? clamp(Math.max((loc.snowIntensity || 0) * 0.55, (loc.fogIntensity || 0) * 0.32), 0, 0.65) : 0;

      currentTargets = {
        master: Math.round(masterVal * 10000) / 10000,
        duck: Math.round(duckVal * 1000) / 1000,
        sea: Math.round(seaVal * 1000) / 1000,
        square: Math.round(sqVal * 1000) / 1000,
        harbour: Math.round(hbVal * 1000) / 1000,
        rain: Math.round(rainVal * 1000) / 1000,
        wind: Math.round(windVal * 1000) / 1000,
      };

      if (!ctx || !nodes) {
        running = false;
        stopAccents();
        return;
      }

      const now = ctx.currentTime;
      const tc = fast ? 0.025 : 0.14;
      nodes.masterGain.gain.setTargetAtTime(masterVal, now, active ? 0.14 : 0.025);
      nodes.duckGain.gain.setTargetAtTime(duckVal, now, ducked ? 0.02 : 0.12);
      nodes.seaGain.gain.setTargetAtTime(seaVal, now, tc);
      nodes.sqGain.gain.setTargetAtTime(sqVal, now, tc);
      nodes.hbGain.gain.setTargetAtTime(hbVal, now, tc);
      nodes.rainGain.gain.setTargetAtTime(rainVal, now, tc);
      nodes.windGain.gain.setTargetAtTime(windVal, now, tc);

      if (active) {
        clearTimeout(suspendTimer);
        suspendTimer = 0;
        running = true;
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        ensureAccents();
      } else {
        running = false;
        stopAccents();
        if (ctx.state === "running" && !suspendTimer) {
          suspendTimer = setTimeout(() => {
            suspendTimer = 0;
            if (!shouldPlay() && ctx && ctx.state === "running") ctx.suspend().catch(() => {});
          }, 70);
        }
      }
    }

    function start() {
      permitted = true;
      if (!shouldPlay()) {
        applyGains(true);
        return;
      }
      if (!ensureGraph()) return;
      applyGains(false);
    }

    function stop() {
      running = false;
      stopAccents();
      clearTimeout(duckTimer);
      duckTimer = 0;
      applyGains(true);
    }

    function duck(seconds = DEFAULT_DUCK_SEC) {
      const durMs = Math.max(250, seconds * 1000);
      duckUntil = Math.max(duckUntil, performance.now() + durMs);
      applyGains(true);
      clearTimeout(duckTimer);
      duckTimer = setTimeout(() => {
        duckTimer = 0;
        duckUntil = 0;
        applyGains(false);
      }, Math.max(30, duckUntil - performance.now() + 10));
    }

    function setLocation(nextLoc) {
      if (!nextLoc) return;
      loc = { ...loc, ...nextLoc };
      lastLocation = { ...loc };
      weights = computeWeights(loc);
      if (shouldPlay() && !ctx) {
        ensureGraph();
      }
      applyGains(false);
    }

    function state() {
      const nowMs = performance.now();
      if (duckUntil && nowMs >= duckUntil) {
        clearTimeout(duckTimer);
        duckTimer = 0;
        duckUntil = 0;
        applyGains(false);
      }
      return {
        permitted,
        enabled: Boolean(enabledFn()),
        running,
        muted: !enabledFn(),
        hidden: Boolean(document.hidden),
        onMap: Boolean(loc.onMap),
        questionOpen: Boolean(loc.questionOpen),
        ducked: duckUntil > 0 && nowMs < duckUntil,
        contextState: ctx ? ctx.state : "uninitialized",
        location: { x: Math.round(loc.x), y: Math.round(loc.y), zoom: Math.round((loc.zoom || 1) * 100) / 100, night: Boolean(loc.night), hasHarbour: Boolean(loc.hasHarbour) },
        weights: { ...weights },
        gains: { ...currentTargets },
        weather: {
          rain: Math.round(clamp(loc.rainIntensity || 0, 0, 1) * 100) / 100,
          snow: Math.round(clamp(loc.snowIntensity || 0, 0, 1) * 100) / 100,
          fog: Math.round(clamp(loc.fogIntensity || 0, 0, 1) * 100) / 100,
        },
        effectiveGain: Math.round(currentTargets.master * currentTargets.duck * 10000) / 10000,
      };
    }

    const inst = { start, stop, duck, setLocation, state };
    activeInstance = inst;
    return inst;
  }

  function updateLocation(nextLoc) {
    if (!nextLoc) return;
    lastLocation = { ...lastLocation, ...nextLoc };
    if (activeInstance) activeInstance.setLocation(lastLocation);
  }

  function state() {
    return activeInstance ? activeInstance.state() : {
      permitted: false,
      enabled: false,
      running: false,
      muted: true,
      hidden: Boolean(document.hidden),
      onMap: Boolean(lastLocation.onMap),
      questionOpen: Boolean(lastLocation.questionOpen),
      ducked: false,
      contextState: "uninitialized",
      location: { x: Math.round(lastLocation.x), y: Math.round(lastLocation.y), zoom: Math.round((lastLocation.zoom || 1) * 100) / 100, night: Boolean(lastLocation.night), hasHarbour: Boolean(lastLocation.hasHarbour) },
      weights: computeWeights(lastLocation),
      gains: { master: 0, duck: 1, sea: 0, square: 0, harbour: 0, rain: 0, wind: 0 },
      weather: { rain: 0, snow: 0, fog: 0 },
      effectiveGain: 0,
    };
  }

  return { create, updateLocation, computeWeights, state, MASTER_MAX, DUCK_LEVEL, QUESTION_DIM };
})();
