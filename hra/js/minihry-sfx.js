"use strict";

/**
 * Mestečko vedomostí · Ľahký Web Audio syntetizér zvukových efektov pre 3D minihry (D06).
 * 0 MiB bitmapovej RAM, žiadne externé súbory, lazy AudioContext až po používateľskom geste.
 */
const MestoMinihrySfx = (() => {
  let ctx = null;
  let noiseBuf = null;
  const NAMES = new Set([
    "whistle", "kick", "post", "goal",
    "raceStart", "engine", "nitro", "finish",
    "truck", "turntable", "crane", "shipHorn",
    "spray", "wrench",
    "machine", "dispatch", "fireworks",
    "rocketFire", "balloonBurner",
    "petDog", "petCat", "petHamster", "petParrot", "petFish",
  ]);

  function getCtx() {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function getNoise(c) {
    if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
      const len = Math.floor(c.sampleRate * 0.8);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function tone(c, t, dur, f0, f1, type = "sine", vol = 0.08) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(c, t, dur, freq, q, vol = 0.06, endFreq = 0) {
    const src = c.createBufferSource();
    src.buffer = getNoise(c);
    const flt = c.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(freq, t);
    if (endFreq > 0) flt.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    flt.Q.setValueAtTime(q, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function synth(c, name) {
    const t = c.currentTime + 0.005;
    switch (name) {
      case "whistle": {
        const lfo = c.createOscillator();
        const lg = c.createGain();
        const o1 = c.createOscillator();
        const o2 = c.createOscillator();
        const g = c.createGain();
        lfo.frequency.setValueAtTime(36, t);
        lg.gain.setValueAtTime(0.024, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.055, t + 0.02);
        g.gain.setValueAtTime(0.055, t + 0.22);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.31);
        lfo.connect(lg).connect(g.gain);
        o1.type = "sine"; o2.type = "sine";
        o1.frequency.setValueAtTime(2750, t);
        o2.frequency.setValueAtTime(3050, t);
        o1.connect(g); o2.connect(g); g.connect(c.destination);
        lfo.start(t); o1.start(t); o2.start(t);
        lfo.stop(t + 0.33); o1.stop(t + 0.33); o2.stop(t + 0.33);
        break;
      }
      case "kick":
        tone(c, t, 0.14, 145, 46, "sine", 0.13);
        noise(c, t, 0.055, 620, 1.4, 0.05);
        break;
      case "post":
        tone(c, t, 0.28, 820, 790, "triangle", 0.085);
        tone(c, t, 0.24, 1230, 1180, "sine", 0.055);
        break;
      case "goal":
        tone(c, t, 0.38, 523.25, 523.25, "triangle", 0.075);
        tone(c, t + 0.06, 0.40, 659.25, 659.25, "triangle", 0.075);
        tone(c, t + 0.12, 0.46, 783.99, 783.99, "triangle", 0.085);
        noise(c, t + 0.04, 0.62, 1150, 0.8, 0.055, 820);
        break;
      case "raceStart":
        tone(c, t, 0.11, 440, 440, "triangle", 0.07);
        tone(c, t + 0.16, 0.11, 554.37, 554.37, "triangle", 0.07);
        tone(c, t + 0.32, 0.22, 880, 880, "triangle", 0.085);
        break;
      case "engine":
        tone(c, t, 0.34, 115, 235, "sawtooth", 0.032);
        noise(c, t, 0.26, 260, 1.1, 0.025, 480);
        break;
      case "nitro":
        noise(c, t, 0.46, 420, 1.3, 0.08, 2200);
        tone(c, t, 0.40, 220, 620, "sawtooth", 0.035);
        break;
      case "finish":
        tone(c, t, 0.22, 523.25, 523.25, "triangle", 0.075);
        tone(c, t + 0.11, 0.24, 659.25, 659.25, "triangle", 0.075);
        tone(c, t + 0.22, 0.42, 1046.5, 1046.5, "triangle", 0.085);
        break;
      case "truck":
        tone(c, t, 0.20, 85, 118, "sawtooth", 0.032);
        tone(c, t + 0.02, 0.16, 62, 56, "triangle", 0.045);
        break;
      case "turntable":
        tone(c, t, 0.09, 260, 340, "triangle", 0.05);
        tone(c, t + 0.10, 0.12, 340, 410, "triangle", 0.045);
        break;
      case "crane":
        tone(c, t, 0.22, 220, 320, "sine", 0.045);
        tone(c, t + 0.24, 0.11, 130, 58, "triangle", 0.09);
        break;
      case "shipHorn":
        tone(c, t, 0.62, 130.81, 128, "sawtooth", 0.048);
        tone(c, t, 0.62, 164.81, 162, "triangle", 0.045);
        break;
      case "spray":
        noise(c, t, 0.36, 1600, 1.5, 0.06, 2100);
        break;
      case "wrench":
        tone(c, t, 0.07, 1380, 1020, "square", 0.035);
        tone(c, t + 0.08, 0.11, 1660, 1260, "triangle", 0.055);
        break;
      case "machine":
        tone(c, t, 0.07, 320, 180, "square", 0.028);
        noise(c, t, 0.04, 980, 2.0, 0.025);
        break;
      case "dispatch":
        tone(c, t, 0.18, 493.88, 493.88, "triangle", 0.07);
        tone(c, t + 0.13, 0.32, 739.99, 739.99, "triangle", 0.08);
        break;
      case "fireworks": {
        const pops = [0.08, 0.72, 1.48];
        for (let i = 0; i < pops.length; i++) {
          const p = t + pops[i];
          noise(c, p, 0.22, 920, 1.6, 0.02, 2200);
          tone(c, p + 0.22, 0.16, 118, 40, "sine", 0.06);
          noise(c, p + 0.23, 0.38, 2200 + i * 320, 1.1, 0.03, 1300);
        }
        break;
      }
      case "rocketFire":
        noise(c, t, 0.65, 140, 0.9, 0.04, 340);
        noise(c, t + 0.55, 1.25, 220, 0.7, 0.075, 520);
        tone(c, t + 0.55, 1.15, 75, 42, "triangle", 0.06);
        break;
      case "balloonBurner":
        noise(c, t, 0.65, 380, 1.0, 0.05, 920);
        tone(c, t, 0.55, 140, 185, "sine", 0.025);
        break;
      case "petDog":
        tone(c, t, 0.09, 420, 610, "triangle", 0.055);
        tone(c, t + 0.11, 0.10, 460, 670, "triangle", 0.055);
        break;
      case "petCat":
        tone(c, t, 0.24, 95, 112, "sine", 0.032);
        tone(c, t + 0.04, 0.14, 520, 690, "sine", 0.04);
        tone(c, t + 0.18, 0.14, 690, 560, "sine", 0.036);
        break;
      case "petHamster":
        tone(c, t, 0.055, 1580, 1920, "sine", 0.035);
        tone(c, t + 0.08, 0.06, 1660, 2040, "sine", 0.035);
        break;
      case "petParrot":
        tone(c, t, 0.09, 1240, 1860, "triangle", 0.05);
        tone(c, t + 0.11, 0.075, 1480, 2180, "triangle", 0.05);
        tone(c, t + 0.185, 0.055, 2180, 1650, "triangle", 0.042);
        break;
      case "petFish":
        tone(c, t, 0.055, 420, 720, "sine", 0.04);
        tone(c, t + 0.08, 0.055, 520, 880, "sine", 0.04);
        tone(c, t + 0.16, 0.055, 640, 1040, "sine", 0.04);
        break;
    }
  }

  function play(name) {
    if (!NAMES.has(name)) return;
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const c = getCtx();
      if (!c) return;
      synth(c, name);
    } catch { /* Audio never blocks gameplay. */ }
  }

  function dispose() {
    try { ctx?.close?.(); } catch { /* ignore */ }
    ctx = null;
    noiseBuf = null;
  }

  return Object.freeze({ play, names: NAMES, dispose });
})();
