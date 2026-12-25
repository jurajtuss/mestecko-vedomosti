"use strict";
/**
 * Etapa B · Automatický systém počasia pre 2K ostrov (MestoPocasie).
 * - Bez ručnej ikonky v UI (prirodzené prekvapenie pre deti, 0 zásahov do uloženia v7).
 * - 12-minútový (720 s) cyklus s 15 s plynulými prechodmi (smoothstep), >= 65 % jasného/polooblačného času.
 * - 100 % deterministické podľa `time` (reducedMotion => pokojné slnečno, 0 px drift).
 * - Rýchla cesta pre 30+ FPS: imageSmoothingQuality="low", 0 per-frame gradientov/clip/filter,
 *   zoskupené stroke()/fill() volania, útlm pri otázke (30 %) a pauza pod plným modálom.
 */
const MestoPocasie = (() => {
  const TAU = Math.PI * 2;
  const CYCLE_SEC = 720;
  const FADE_SEC = 15;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const smooth = (x) => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };

  const VALID_MODES = new Set(["slnecno", "polooblacno", "dazd", "duha", "snezenie", "hmla"]);
  let overrideMode = null;

  // Lazy offscreen sprites (poctivo započítané v bitmapMetrics(), spolu <= 0.69 MiB RGBA)
  let mistCanvas = null;      // 256x96  (0.09 MiB)
  let nightMistCanvas = null; // 256x96  (0.09 MiB)
  let sunbeamCanvas = null;   // 128x256 (0.13 MiB)
  let rainbowCanvas = null;   // 512x192 (0.38 MiB)

  function bitmapMetrics() {
    const list = [];
    let bytes = 0;
    const add = (name, cv) => {
      if (!cv || cv.width <= 1) return;
      const b = cv.width * cv.height * 4;
      bytes += b;
      list.push({ name, w: cv.width, h: cv.height, mib: Math.round((b / 1048576) * 100) / 100 });
    };
    add("pocasie:mist", mistCanvas);
    add("pocasie:nightMist", nightMistCanvas);
    add("pocasie:sunbeam", sunbeamCanvas);
    add("pocasie:rainbow", rainbowCanvas);
    return { bytes, list };
  }

  const isModalCovered = () =>
    Boolean(globalThis.document?.querySelector?.("#mesto-dialog[open], #rodic-dialog[open], #napoveda[open], #profil-dialog[open]"));

  const isQuestionOpen = () =>
    Boolean(
      globalThis.document?.body?.classList?.contains("math-open") ||
      globalThis.document?.querySelector?.("#otazkovy-dialog[open], dialog.obyvatel-uloha[open]")
    );

  function setOverride(mode) {
    if (!mode || mode === "auto") {
      overrideMode = null;
    } else if (VALID_MODES.has(mode)) {
      overrideMode = mode;
    }
    return overrideMode;
  }

  function getOverride() {
    return overrideMode;
  }

  // Seasonal 720 s timeline slots: [start, end, state]
  const SLOTS_NORMAL = [
    [0, 90, "slnecno"],
    [90, 185, "polooblacno"],
    [185, 275, "dazd"],
    [275, 315, "duha"],
    [315, 465, "slnecno"],
    [465, 555, "polooblacno"],
    [555, 635, "hmla"],
    [635, 720, "slnecno"],
  ];

  const SLOTS_WINTER = [
    [0, 90, "slnecno"],
    [90, 185, "polooblacno"],
    [185, 285, "snezenie"],
    [285, 465, "slnecno"],
    [465, 555, "polooblacno"],
    [555, 630, "hmla"],
    [630, 720, "slnecno"],
  ];

  function slotAt(slots, sec) {
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (sec >= s[0] && sec < s[1]) return { idx: i, slot: s };
    }
    return { idx: 0, slot: slots[0] };
  }

  function resolveStateWeights(stateName, season, phase, nf) {
    const isWinter = season === "zima";
    const isDawn = phase === "svitanie";
    const isAutumn = season === "jesen";
    const night = nf >= 0.45;

    let sunny = 0;
    let cloudy = 0;
    let rain = 0;
    let snow = 0;
    let fog = 0;
    let rainbow = 0;

    if (stateName === "slnecno") {
      sunny = 1;
      if (isWinter) snow = 0.26;
    } else if (stateName === "polooblacno") {
      sunny = 0.35;
      cloudy = 1;
      if (isWinter) snow = 0.32;
    } else if (stateName === "dazd") {
      if (isWinter) {
        snow = 1;
        cloudy = 0.65;
      } else {
        rain = 1;
        cloudy = 0.78;
      }
    } else if (stateName === "duha") {
      if (isWinter) {
        sunny = 0.85;
        snow = 0.26;
      } else if (night) {
        // Po nočnom daždi vyjde jemná pobrežná hmla namiesto dennej dúhy
        fog = 0.88;
        cloudy = 0.32;
      } else {
        sunny = 0.82;
        cloudy = 0.32;
        rainbow = 1;
      }
    } else if (stateName === "snezenie") {
      snow = 1;
      cloudy = 0.68;
    } else if (stateName === "hmla") {
      fog = (isDawn || isAutumn || night || isWinter) ? 1 : 0.68;
      cloudy = 0.36;
      if (isWinter) snow = 0.35;
    }
    return { sunny, cloudy, rain, snow, fog, rainbow };
  }

  function finalizeSample(w, dominantState, questionDim) {
    const overcast = clamp(w.rain * 0.85 + w.snow * 0.58 + w.cloudy * 0.22 + w.fog * 0.14, 0, 1);
    const cloudMul = 1 + w.cloudy * 0.4 + w.rain * 0.45 + w.snow * 0.3;
    const shadowMul = clamp((1 + w.cloudy * 0.48 - w.rain * 0.72 - w.snow * 0.55 - w.fog * 0.35), 0.18, 1.55);
    const windX = 0.16 + w.rain * 0.14 + w.snow * 0.10 + w.cloudy * 0.05;
    return {
      state: dominantState,
      sunny: Math.round(w.sunny * 1000) / 1000,
      cloudy: Math.round(w.cloudy * 1000) / 1000,
      rain: Math.round(w.rain * 1000) / 1000,
      snow: Math.round(w.snow * 1000) / 1000,
      fog: Math.round(w.fog * 1000) / 1000,
      rainbow: Math.round(w.rainbow * 1000) / 1000,
      windX: Math.round(windX * 1000) / 1000,
      cloudMul: Math.round(cloudMul * 1000) / 1000,
      shadowMul: Math.round(shadowMul * 1000) / 1000,
      overcast: Math.round(overcast * 1000) / 1000,
      rainAudio: Math.round(w.rain * 1000) / 1000,
      snowAudio: Math.round(w.snow * 1000) / 1000,
      fogAudio: Math.round(w.fog * 1000) / 1000,
      questionDim,
    };
  }

  function sample(active, time, reducedMotion) {
    const season = active?.season || "leto";
    const phase = active?.phase || "den";
    const nf = active?.nightFraction ?? (active?.night ? 1 : 0);
    const qDim = isQuestionOpen() ? 0.32 : 1.0;

    if (overrideMode) {
      let w;
      if (overrideMode === "duha") {
        w = { sunny: 0.85, cloudy: 0.28, rain: 0.08, snow: 0, fog: 0.08, rainbow: nf < 0.5 ? 1 : 0 };
      } else if (overrideMode === "dazd") {
        w = { sunny: 0, cloudy: 0.75, rain: 1, snow: 0, fog: 0.14, rainbow: 0 };
      } else if (overrideMode === "snezenie") {
        w = { sunny: 0, cloudy: 0.65, rain: 0, snow: 1, fog: 0.12, rainbow: 0 };
      } else if (overrideMode === "hmla") {
        w = { sunny: 0, cloudy: 0.35, rain: 0, snow: 0, fog: 1, rainbow: 0 };
      } else if (overrideMode === "polooblacno") {
        w = { sunny: 0.35, cloudy: 1, rain: 0, snow: 0, fog: 0, rainbow: 0 };
      } else {
        w = { sunny: 1, cloudy: 0, rain: 0, snow: 0, fog: 0, rainbow: 0 };
      }
      return finalizeSample(w, overrideMode, qDim);
    }

    if (reducedMotion) {
      return finalizeSample({ sunny: 1, cloudy: 0, rain: 0, snow: 0, fog: 0, rainbow: 0 }, "slnecno", qDim);
    }

    const sec = ((Number(time) || 0) % CYCLE_SEC + CYCLE_SEC) % CYCLE_SEC;
    const slots = season === "zima" ? SLOTS_WINTER : SLOTS_NORMAL;
    const { idx, slot } = slotAt(slots, sec);
    const curState = slot[2];
    const curW = resolveStateWeights(curState, season, phase, nf);

    const prevSlot = slots[(idx - 1 + slots.length) % slots.length];
    const prevState = prevSlot[2];
    const elapsed = sec - slot[0];

    // Smooth 15 s crossfade from previous slot
    if (prevState !== curState && elapsed < FADE_SEC) {
      const prevW = resolveStateWeights(prevState, season, phase, nf);
      const u = smooth(elapsed / FADE_SEC);
      const mix = {
        sunny: prevW.sunny + (curW.sunny - prevW.sunny) * u,
        cloudy: prevW.cloudy + (curW.cloudy - prevW.cloudy) * u,
        rain: prevW.rain + (curW.rain - prevW.rain) * u,
        snow: prevW.snow + (curW.snow - prevW.snow) * u,
        fog: prevW.fog + (curW.fog - prevW.fog) * u,
        rainbow: prevW.rainbow + (curW.rainbow - prevW.rainbow) * u,
      };
      return finalizeSample(mix, u >= 0.5 ? curState : prevState, qDim);
    }

    // Dúha drží ~35 s v rámci 40 s okna a plynulo vyhasne počas posledných 10 s
    if (curState === "duha" && curW.rainbow > 0) {
      const rem = slot[1] - sec;
      if (rem < 10) {
        curW.rainbow *= smooth(rem / 10);
      }
      // Doznievajúca kvapka dažďa v prvých 15 s po daždi sa započítala vyššie (prevState === "dazd")
    }

    return finalizeSample(curW, curState, qDim);
  }

  // --- Lazy pre-rendered offscreen sprites ---

  function ensureMistSprite(isNight) {
    if (isNight && nightMistCanvas) return nightMistCanvas;
    if (!isNight && mistCanvas) return mistCanvas;
    const w = 256;
    const h = 96;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    const rgb = isNight ? "174, 200, 232" : "242, 248, 252";
    const lobes = [
      [128, 52, 92, 34, 0.52],
      [68, 58, 56, 26, 0.42],
      [188, 56, 58, 27, 0.40],
      [98, 38, 52, 26, 0.36],
      [158, 40, 50, 25, 0.34],
      [42, 62, 34, 18, 0.24],
      [216, 62, 34, 18, 0.24],
    ];
    for (const [bx, by, rx, ry, al] of lobes) {
      g.save();
      g.translate(bx, by);
      g.scale(rx, ry);
      const gr = g.createRadialGradient(0, 0, 0.06, 0, 0, 1);
      gr.addColorStop(0, `rgba(${rgb}, ${al})`);
      gr.addColorStop(0.58, `rgba(${rgb}, ${(al * 0.42).toFixed(3)})`);
      gr.addColorStop(1, `rgba(${rgb}, 0)`);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, 1, 0, TAU);
      g.fill();
      g.restore();
    }
    if (isNight) nightMistCanvas = cv;
    else mistCanvas = cv;
    return cv;
  }

  function ensureSunbeamSprite() {
    if (sunbeamCanvas) return sunbeamCanvas;
    const w = 128;
    const h = 256;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    // Soft horizontal bell profile
    const gradV = g.createLinearGradient(0, 0, 0, h);
    gradV.addColorStop(0, "rgba(255, 246, 206, 0.85)");
    gradV.addColorStop(0.42, "rgba(255, 242, 192, 0.50)");
    gradV.addColorStop(0.82, "rgba(255, 236, 178, 0.14)");
    gradV.addColorStop(1, "rgba(255, 232, 170, 0)");
    g.fillStyle = gradV;
    g.beginPath();
    g.moveTo(w * 0.30, 0);
    g.lineTo(w * 0.70, 0);
    g.lineTo(w * 0.96, h);
    g.lineTo(w * 0.04, h);
    g.closePath();
    g.fill();
    // Soft feathered edges via destination-in
    g.globalCompositeOperation = "destination-in";
    const gradH = g.createLinearGradient(0, 0, w, 0);
    gradH.addColorStop(0, "rgba(0,0,0,0)");
    gradH.addColorStop(0.24, "rgba(0,0,0,0.85)");
    gradH.addColorStop(0.5, "rgba(0,0,0,1)");
    gradH.addColorStop(0.76, "rgba(0,0,0,0.85)");
    gradH.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gradH;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "source-over";
    sunbeamCanvas = cv;
    return cv;
  }

  function ensureRainbowSprite() {
    if (rainbowCanvas) return rainbowCanvas;
    const w = 512;
    const h = 192;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    const cx = w * 0.5;
    const cy = h + 132;
    const baseR = 304;
    const bands = [
      ["255, 92, 92", 0.72, 10],
      ["255, 166, 78", 0.68, 9],
      ["255, 230, 96", 0.66, 9],
      ["108, 224, 134", 0.64, 9],
      ["94, 210, 248", 0.64, 9],
      ["98, 138, 248", 0.60, 8],
      ["178, 118, 242", 0.54, 9],
    ];
    // Soft outer glow halo
    g.lineCap = "round";
    g.strokeStyle = "rgba(255, 250, 236, 0.24)";
    g.lineWidth = 66;
    g.beginPath();
    g.arc(cx, cy, baseR - 22, Math.PI * 1.12, Math.PI * 1.88);
    g.stroke();

    let r = baseR;
    for (const [rgb, al, lw] of bands) {
      g.strokeStyle = `rgba(${rgb}, ${al})`;
      g.lineWidth = lw;
      g.beginPath();
      g.arc(cx, cy, r, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();
      r -= 7.2;
    }

    // Soft atmospheric fade toward sea horizon and side ends
    g.globalCompositeOperation = "destination-in";
    const vFade = g.createLinearGradient(0, 0, 0, h);
    vFade.addColorStop(0, "rgba(0,0,0,0)");
    vFade.addColorStop(0.18, "rgba(0,0,0,1)");
    vFade.addColorStop(0.68, "rgba(0,0,0,0.88)");
    vFade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = vFade;
    g.fillRect(0, 0, w, h);

    const hFade = g.createLinearGradient(0, 0, w, 0);
    hFade.addColorStop(0, "rgba(0,0,0,0)");
    hFade.addColorStop(0.14, "rgba(0,0,0,0.92)");
    hFade.addColorStop(0.5, "rgba(0,0,0,1)");
    hFade.addColorStop(0.86, "rgba(0,0,0,0.92)");
    hFade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = hFade;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "source-over";

    rainbowCanvas = cv;
    return cv;
  }

  function inViewBox(view, px, py, rx, ry = rx) {
    return !view || (px + rx >= view.left && px - rx <= view.right && py + ry >= view.top && py - ry <= view.bottom);
  }

  // Deterministic plaza & water splash anchor spots (plus dynamic revealed road points)
  const PLAZA_WATER_SPLASHES = [
    [1290, 818], [1312, 858], [1338, 796], [1368, 868], [1396, 804], [1428, 846],
    [1352, 916], [1374, 956], [1344, 1004], [1368, 1052], [1356, 1096], [1330, 882],
    [1404, 888], [1268, 838], [1452, 822], [1302, 774], [1418, 778], [1360, 766],
    [1080, 1412], [1210, 1428], [1340, 1418], [1485, 1408], [1625, 1402], [1740, 1416],
    [940, 1430], [720, 1445], [520, 1388], [1920, 1432], [2180, 1424], [2440, 1396],
    [2170, 760], [2255, 795], [2340, 768], [2425, 810], [2290, 845], [2485, 742],
  ];

  // Outer coastal/headland mist ribbons keeping central town (x=760..1960, y=520..1120) crisp & clear
  const MIST_RIBBONS = [
    { x: 185, y: 455, dw: 540, dh: 195, spd: 8.5, al: 0.56 },
    { x: 350, y: 1245, dw: 580, dh: 210, spd: 9.2, al: 0.58 },
    { x: 1080, y: 1385, dw: 620, dh: 185, spd: 7.4, al: 0.52 },
    { x: 1690, y: 1375, dw: 620, dh: 185, spd: 8.0, al: 0.50 },
    { x: 2380, y: 1245, dw: 560, dh: 205, spd: 9.6, al: 0.56 },
    { x: 2430, y: 785, dw: 520, dh: 190, spd: 7.8, al: 0.52 },
    { x: 2290, y: 435, dw: 560, dh: 185, spd: 8.8, al: 0.54 },
    { x: 520, y: 385, dw: 520, dh: 175, spd: 6.9, al: 0.46 },
  ];

  const UMBRELLA_COLORS = {
    dievca: "#e05248",
    pekar: "#e5a938",
    pan: "#3b6796",
    pani: "#2f9686",
    chlapec: "#3d8ad4",
    babka: "#9a4f7c",
    player: "#f0bd3a",
  };

  function drawGroundEffects(c, active, time, reducedMotion, view, weather) {
    if (!weather || reducedMotion || isModalCovered()) return;
    const nf = active?.nightFraction ?? (active?.night ? 1 : 0);
    const rain = weather.rain * weather.questionDim;

    // 1. Batched rain splash ripples on central plaza, roads & coastal sea (2 stroke calls total)
    if (rain > 0.06) {
      const outer = [];
      const inner = [];
      for (let i = 0; i < PLAZA_WATER_SPLASHES.length; i++) {
        const [bx, by] = PLAZA_WATER_SPLASHES[i];
        const ph = (time * (1.7 + (i % 5) * 0.25) + i * 0.37) % 1;
        const px = bx + Math.sin(i * 4.3 + Math.floor(time * 1.1 + i) * 2.1) * 14;
        const py = by + Math.cos(i * 3.1 + Math.floor(time * 1.1 + i) * 1.7) * 6;
        if (!inViewBox(view, px, py, 16, 8)) continue;
        const rad = 2.4 + ph * 8.5;
        if (ph < 0.72) outer.push([px, py, rad]);
        if (ph < 0.38) inner.push([px, py, 1.5 + ph * 4.2]);
      }

      // Add subtle splashes on active revealed road segments (up to 6 segments)
      const segs = active?.revealedSegments;
      if (segs && segs.length) {
        const step = Math.max(1, Math.floor(segs.length / 6));
        for (let i = 0; i < segs.length; i += step) {
          const s = segs[i];
          const x0 = (s.x ?? s.x1 ?? 0), y0 = (s.y ?? s.y1 ?? 0);
          if (s.w && s.h) {
            const px = x0 + s.w * 0.5, py = y0 + s.h * 0.5;
            if (!inViewBox(view, px, py, 18, 10)) continue;
            const ph = (time * 2.0 + i * 0.43) % 1;
            if (ph < 0.72) outer.push([px, py, 2.5 + ph * 8.0]);
          }
        }
      }

      c.save();
      c.lineCap = "round";
      if (outer.length) {
        c.strokeStyle = nf > 0.4
          ? `rgba(192, 224, 250, ${(0.36 * rain).toFixed(3)})`
          : `rgba(244, 252, 255, ${(0.56 * rain).toFixed(3)})`;
        c.lineWidth = 1.3;
        c.beginPath();
        for (const [px, py, r] of outer) {
          c.moveTo(px + r, py);
          c.ellipse(px, py, r, r * 0.38, 0, 0, TAU);
        }
        c.stroke();
      }
      if (inner.length) {
        c.strokeStyle = nf > 0.4
          ? `rgba(222, 240, 255, ${(0.44 * rain).toFixed(3)})`
          : `rgba(255, 255, 255, ${(0.70 * rain).toFixed(3)})`;
        c.lineWidth = 1.2;
        c.beginPath();
        for (const [px, py, r] of inner) {
          c.moveTo(px + r, py);
          c.ellipse(px, py, r, r * 0.4, 0, 0, TAU);
        }
        c.stroke();
      }
      c.restore();
    }

    // 2. Wet nighttime golden & cool lamp reflections on plaza & main boulevard (2 batched strokes)
    if (weather.rain > 0.14 && nf > 0.28 && inViewBox(view, 1360, 995, 190, 210)) {
      const wetAl = clamp((nf - 0.28) / 0.52, 0, 1) * weather.rain;
      c.save();
      c.lineCap = "round";
      c.strokeStyle = `rgba(255, 212, 128, ${(0.24 * wetAl).toFixed(3)})`;
      c.lineWidth = 2.2;
      c.beginPath();
      const lamps = [
        [1288, 868], [1432, 868], [1316, 944], [1402, 944],
        [1326, 1022], [1394, 1022], [1334, 1094], [1386, 1094],
      ];
      for (let i = 0; i < lamps.length; i++) {
        const [lx, ly] = lamps[i];
        const shim = 0.68 + 0.32 * Math.sin(time * 2.6 + i * 1.3);
        const len = 14 * shim + 9;
        c.moveTo(lx + Math.sin(time * 1.8 + i) * 1.4, ly);
        c.lineTo(lx - Math.sin(time * 1.8 + i) * 1.0, ly + len);
      }
      c.stroke();

      c.strokeStyle = `rgba(182, 224, 255, ${(0.20 * wetAl).toFixed(3)})`;
      c.lineWidth = 1.6;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const rx = 1320 + i * 16 + Math.sin(time * 1.5 + i * 1.7) * 3;
        const ry = 890 + (i % 3) * 62;
        c.moveTo(rx, ry);
        c.lineTo(rx, ry + 20);
      }
      c.stroke();
      c.restore();
    }
  }

  function drawRainbow(c, active, time, reducedMotion, view, weather) {
    if (!weather || weather.rainbow <= 0.02 || isModalCovered()) return;
    const nf = active?.nightFraction ?? (active?.night ? 1 : 0);
    if (nf >= 0.50) return;
    const dx = 1520, dy = 88, dw = 1040, dh = 390;
    if (!inViewBox(view, dx + dw * 0.5, dy + dh * 0.5, dw * 0.52, dh * 0.55)) return;

    const sp = ensureRainbowSprite();
    const fadeDay = clamp((0.50 - nf) / 0.35, 0, 1);
    const shimmer = reducedMotion ? 1 : (0.94 + 0.06 * Math.sin(time * 0.5));
    c.save();
    c.imageSmoothingQuality = "low";
    c.globalAlpha = 0.62 * weather.rainbow * fadeDay * shimmer;
    c.drawImage(sp, dx, dy, dw, dh);
    c.restore();
  }

  function drawWorldAtmosphere(c, active, time, reducedMotion, view, weather) {
    if (!weather || isModalCovered()) return;
    const nf = active?.nightFraction ?? (active?.night ? 1 : 0);

    // 1. Soft warm diagonal sunbeams from upper-left sky during daytime Sunny weather
    if (weather.sunny > 0.15 && nf < 0.28) {
      const sp = ensureSunbeamSprite();
      const dayFade = clamp((0.28 - nf) / 0.22, 0, 1);
      const beams = [
        { x: 140, y: -12, dw: 270, dh: 560, ph: 0.0, al: 0.22 },
        { x: 480, y: -20, dw: 310, dh: 640, ph: 1.7, al: 0.18 },
        { x: 860, y: -16, dw: 260, dh: 540, ph: 3.1, al: 0.16 },
      ];
      c.save();
      c.imageSmoothingQuality = "low";
      for (const b of beams) {
        if (!inViewBox(view, b.x + 120, b.y + 260, 280, 320)) continue;
        const pulse = reducedMotion ? 1 : (0.78 + 0.22 * Math.sin(time * 0.42 + b.ph));
        c.save();
        c.globalAlpha = b.al * weather.sunny * dayFade * pulse;
        c.translate(b.x, b.y);
        c.rotate(-0.34);
        c.drawImage(sp, -b.dw * 0.35, 0, b.dw, b.dh);
        c.restore();
      }
      c.restore();
    }

    // 2. Translucent coastal & morning mist ribbons strictly along outer island edges/coves
    if (weather.fog > 0.04) {
      const isNightTint = nf > 0.35;
      const sp = ensureMistSprite(isNightTint);
      const baseAl = weather.fog * (isNightTint ? 0.56 : 0.72);
      c.save();
      c.imageSmoothingQuality = "low";
      for (let i = 0; i < MIST_RIBBONS.length; i++) {
        const mb = MIST_RIBBONS[i];
        const drift = reducedMotion ? 0 : Math.sin(time * 0.08 + i * 1.45) * 44;
        const bob = reducedMotion ? 0 : Math.cos(time * 0.11 + i * 1.1) * 9;
        const px = mb.x + drift;
        const py = mb.y + bob;
        if (!inViewBox(view, px, py, mb.dw * 0.52, mb.dh * 0.55)) continue;
        c.globalAlpha = baseAl * mb.al;
        c.drawImage(sp, px - mb.dw * 0.5, py - mb.dh * 0.5, mb.dw, mb.dh);
      }
      c.restore();
    }
  }

  // Screen-space rain streaks & 3-depth-layer winter snowfall (crisp at every zoom level)
  function drawScreenOverlay(c, active, time, reducedMotion, cw, ch, weather) {
    if (!weather || reducedMotion || isModalCovered() || cw <= 0 || ch <= 0) return;
    const nf = active?.nightFraction ?? (active?.night ? 1 : 0);
    const dim = weather.questionDim;
    const hash = (n) => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
      return x - Math.floor(x);
    };

    // 1. Rain: soft cool overcast veil + 100 slanted crisp drops in ONLY 2 batched stroke() calls
    if (weather.rain > 0.04) {
      const rAl = weather.rain;
      c.save();
      c.fillStyle = `rgba(24, 44, 70, ${(0.12 * rAl).toFixed(3)})`;
      c.fillRect(0, 0, cw, ch);

      const windSlope = 0.22;
      const farCount = Math.max(8, Math.round(62 * (0.45 + 0.55 * dim)));
      const nearCount = Math.max(6, Math.round(38 * (0.45 + 0.55 * dim)));
      const wrapW = cw + 120;
      const wrapH = ch + 90;

      c.lineCap = "round";
      c.strokeStyle = nf > 0.4
        ? `rgba(196, 224, 252, ${(0.34 * rAl * dim).toFixed(3)})`
        : `rgba(220, 240, 255, ${(0.46 * rAl * dim).toFixed(3)})`;
      c.lineWidth = 1.1;
      c.beginPath();
      for (let i = 0; i < farCount; i++) {
        const speed = 560 + (i % 5) * 48;
        const len = 14 + (i % 4) * 3;
        const py = ((hash(i * 3.1 + 1.7) * wrapH + time * speed) % wrapH + wrapH) % wrapH - 40;
        const px = ((hash(i * 7.3 + 2.9) * wrapW + time * speed * windSlope) % wrapW + wrapW) % wrapW - 60;
        c.moveTo(px, py);
        c.lineTo(px + len * windSlope, py + len);
      }
      c.stroke();

      c.strokeStyle = nf > 0.4
        ? `rgba(218, 238, 255, ${(0.46 * rAl * dim).toFixed(3)})`
        : `rgba(244, 251, 255, ${(0.58 * rAl * dim).toFixed(3)})`;
      c.lineWidth = 1.45;
      c.beginPath();
      for (let i = 0; i < nearCount; i++) {
        const speed = 780 + (i % 4) * 65;
        const len = 20 + (i % 3) * 4;
        const py = ((hash(i * 11.7 + 9.2) * wrapH + time * speed) % wrapH + wrapH) % wrapH - 50;
        const px = ((hash(i * 5.9 + 14.3) * wrapW + time * speed * windSlope) % wrapW + wrapW) % wrapW - 60;
        c.moveTo(px, py);
        c.lineTo(px + len * windSlope, py + len);
      }
      c.stroke();
      c.restore();
    }

    // 2. Snow: subtle frosty atmosphere tint + 3 evenly distributed depth layers in ONLY 3 batched fill() calls
    if (weather.snow > 0.04) {
      const sAl = weather.snow;
      c.save();
      if (sAl > 0.45) {
        c.fillStyle = `rgba(218, 236, 255, ${(0.06 * sAl).toFixed(3)})`;
        c.fillRect(0, 0, cw, ch);
      }
      const scaleN = clamp(0.45 + 0.55 * sAl, 0, 1) * (0.45 + 0.55 * dim);
      const layers = [
        { count: Math.round(52 * scaleN), r: 1.25, spdY: 34, spdX: 15, sway: 14, al: nf > 0.4 ? 0.52 : 0.72 },
        { count: Math.round(38 * scaleN), r: 1.95, spdY: 54, spdX: 24, sway: 22, al: nf > 0.4 ? 0.66 : 0.84 },
        { count: Math.round(22 * scaleN), r: 2.85, spdY: 82, spdX: 36, sway: 30, al: nf > 0.4 ? 0.74 : 0.90 },
      ];
      const wrapW = cw + 40;
      const wrapH = ch + 40;
      for (let li = 0; li < layers.length; li++) {
        const L = layers[li];
        if (L.count <= 0) continue;
        c.fillStyle = nf > 0.4
          ? `rgba(220, 238, 255, ${(L.al * sAl * dim).toFixed(3)})`
          : `rgba(255, 255, 255, ${(L.al * sAl * dim).toFixed(3)})`;
        c.beginPath();
        for (let i = 0; i < L.count; i++) {
          const base = i * 17.3 + li * 101.7;
          const py = ((hash(base + 1.1) * wrapH + time * (L.spdY + (i % 4) * 6)) % wrapH + wrapH) % wrapH - 20;
          const px = ((hash(base + 4.7) * wrapW + time * (L.spdX + (i % 3) * 5) + Math.sin(time * (0.85 + (i % 3) * 0.25) + i * 1.9) * L.sway) % wrapW + wrapW) % wrapW - 20;
          c.moveTo(px + L.r, py);
          c.arc(px, py, L.r, 0, TAU);
        }
        c.fill();
      }
      c.restore();
    }
  }

  // Cheerful Mediterranean scalloped umbrella carried by daytime Z01 residents & player during rain
  function drawUmbrella(c, colorKey, scale = 1, sway = 0, night = false) {
    const col = UMBRELLA_COLORS[colorKey] || colorKey || "#e05248";
    const s = scale * 1.32;
    c.save();
    c.rotate(-0.06 + sway * 0.04);
    // Wooden handle + shaft
    c.strokeStyle = night ? "#3c2f24" : "#5e3e22";
    c.lineWidth = 1.6 * s;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(1.2 * s, 0);
    c.lineTo(1.2 * s, -15.5 * s);
    c.stroke();

    // Canopy shadow underside
    c.fillStyle = "rgba(18, 28, 42, 0.34)";
    c.beginPath();
    c.ellipse(1.2 * s, -13.2 * s, 12.2 * s, 3.2 * s, 0, 0, TAU);
    c.fill();

    // Scalloped curved dome canopy
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-11.4 * s, -13.0 * s);
    c.quadraticCurveTo(1.2 * s, -26.2 * s, 13.8 * s, -13.0 * s);
    c.quadraticCurveTo(9.6 * s, -15.0 * s, 5.4 * s, -13.0 * s);
    c.quadraticCurveTo(1.2 * s, -15.0 * s, -3.0 * s, -13.0 * s);
    c.quadraticCurveTo(-7.2 * s, -15.0 * s, -11.4 * s, -13.0 * s);
    c.closePath();
    c.fill();

    // Crisp rim outline + sunlit highlight rib + tiny top tip
    c.strokeStyle = "rgba(255, 255, 255, 0.50)";
    c.lineWidth = 1.15 * s;
    c.beginPath();
    c.moveTo(1.2 * s, -21.0 * s);
    c.quadraticCurveTo(-3.8 * s, -17.8 * s, -6.4 * s, -13.6 * s);
    c.moveTo(1.2 * s, -21.0 * s);
    c.quadraticCurveTo(5.2 * s, -17.8 * s, 7.0 * s, -13.6 * s);
    c.stroke();

    c.strokeStyle = "rgba(24, 24, 34, 0.45)";
    c.lineWidth = 1.0 * s;
    c.beginPath();
    c.moveTo(-11.4 * s, -13.0 * s);
    c.quadraticCurveTo(1.2 * s, -26.2 * s, 13.8 * s, -13.0 * s);
    c.stroke();

    c.fillStyle = "#5e3e22";
    c.beginPath();
    c.arc(1.2 * s, -21.8 * s, 1.35 * s, 0, TAU);
    c.fill();
    c.restore();
  }

  return {
    CYCLE_SEC,
    FADE_SEC,
    setOverride,
    getOverride,
    sample,
    drawGroundEffects,
    drawRainbow,
    drawWorldAtmosphere,
    drawScreenOverlay,
    drawUmbrella,
    bitmapMetrics,
  };
})();
