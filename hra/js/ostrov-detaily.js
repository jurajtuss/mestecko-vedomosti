"use strict";
/**
 * Etapa C · Živé detaily sveta 2K ostrova (MestoDetaily).
 * - Spoločný vietor ostrova (synchronizuje vlajočky, šum lístia, dym domov/tovární/lode/rakety).
 * - Bójky na mori, vlajočky (STD, TR, prístav), tréningová formula na dráhe TR (L2+).
 * - Útulný dym z komínov terakotových domov (iba zima / jeseň / večer nf >= 0.35, nikdy zo sklenených mrakodrapov).
 * - Denné motýle (deň, mimo zimy, bez dažďa), čajky nad prístavom (prístav >= 7).
 * - Nočné svätojánske mušky (noc, jar/leto, bez dažďa) a občasná padajúca hviezda.
 * - Ultraľahké: <= 0.01 MiB RGBA (1× 32×32 glow sprite v bitmapMetrics()), 0 per-frame gradientov/clip/filter,
 *   100 % deterministické podľa `time` (reducedMotion => 0 px drift).
 */
const MestoDetaily = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  let fireflyGlowCanvas = null; // 32x32 (0.004 MiB RGBA)

  function bitmapMetrics() {
    if (!fireflyGlowCanvas || fireflyGlowCanvas.width <= 1) return { bytes: 0, list: [] };
    const b = fireflyGlowCanvas.width * fireflyGlowCanvas.height * 4;
    return {
      bytes: b,
      list: [{ name: "detaily:fireflyGlow", w: fireflyGlowCanvas.width, h: fireflyGlowCanvas.height, mib: Math.round((b / 1048576) * 100) / 100 }],
    };
  }

  function ensureFireflyGlow() {
    if (fireflyGlowCanvas) return fireflyGlowCanvas;
    const cv = document.createElement("canvas");
    cv.width = 32;
    cv.height = 32;
    const g = cv.getContext("2d");
    const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15);
    gr.addColorStop(0, "rgba(255, 255, 198, 0.96)");
    gr.addColorStop(0.35, "rgba(218, 246, 108, 0.54)");
    gr.addColorStop(1, "rgba(176, 224, 72, 0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    fireflyGlowCanvas = cv;
    return cv;
  }

  const isModalCovered = () =>
    Boolean(globalThis.document?.querySelector?.("#mesto-dialog[open], #rodic-dialog[open], #napoveda[open], #profil-dialog[open]"));

  function inViewBox(view, px, py, rx, ry = rx) {
    return !view || (px + rx >= view.left && px - rx <= view.right && py + ry >= view.top && py - ry <= view.bottom);
  }

  // Spoločný plynulý vektor vetra ostrova
  function wind(time, weather) {
    const base = weather?.windX ?? 0.18;
    const gust = 0.68 + 0.32 * Math.sin(time * 0.42) + 0.16 * Math.sin(time * 1.13);
    const x = base * gust;
    return {
      x: Math.round(x * 1000) / 1000,
      gust: Math.round(gust * 1000) / 1000,
      angle: Math.atan2(x * 0.72, 1),
    };
  }

  // A. Bobbing coastal sea channel buoys
  function drawBuoys(c, active, time, reducedMotion, view, nf) {
    const buoys = [
      [860, 1412, "#d84638", "#ff6852"],
      [1855, 1408, "#f0b634", "#ffe070"],
    ];
    if ((active.harbourProgress || 0) >= 7) {
      buoys.push([2505, 765, "#2f9c68", "#74f2b0"]);
    }
    c.save();
    for (let i = 0; i < buoys.length; i++) {
      const [bx, by, col, lightCol] = buoys[i];
      if (!inViewBox(view, bx, by, 22, 18)) continue;
      const bob = reducedMotion ? 0 : Math.sin(time * 1.9 + i * 2.1) * 1.8;
      const tilt = reducedMotion ? 0 : Math.sin(time * 1.4 + i) * 0.11;
      const rp = reducedMotion ? 0.35 : (time * 0.6 + i * 0.33) % 1;

      c.strokeStyle = nf > 0.4
        ? `rgba(182, 222, 248, ${((1 - rp) * 0.38).toFixed(3)})`
        : `rgba(240, 252, 255, ${((1 - rp) * 0.56).toFixed(3)})`;
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(bx, by + 2, 5 + rp * 9, 2 + rp * 3.4, 0, 0, TAU);
      c.stroke();

      c.save();
      c.translate(bx, by + bob);
      c.rotate(tilt);
      // Float base
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, 0, 4.8, 2.8, 0, 0, TAU);
      c.fill();
      c.fillStyle = "#f7f3e8";
      c.fillRect(-1.4, -7.2, 2.8, 7.2);
      c.fillStyle = col;
      c.fillRect(-1.4, -5.0, 2.8, 2.2);
      c.beginPath();
      c.arc(0, -8.0, 1.8, 0, TAU);
      c.fill();

      if (nf > 0.35) {
        const blink = 0.45 + 0.55 * Math.max(0, Math.sin(time * 3.2 + i * 2.1));
        c.fillStyle = lightCol;
        c.globalAlpha = blink * clamp((nf - 0.35) / 0.4, 0, 1);
        c.beginPath();
        c.arc(0, -8.2, 3.6, 0, TAU);
        c.fill();
      }
      c.restore();
    }
    c.restore();
  }

  // B. Fluttering landmark pennants synced to island wind
  function drawPennant(c, x, y, len, h, col, col2, windVal, time, seed, reducedMotion) {
    c.save();
    c.strokeStyle = "#3c352e";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x, y - 14);
    c.stroke();

    const wave = reducedMotion ? 0 : Math.sin(time * (4.6 + windVal * 10) + seed) * (1.8 + windVal * 6);
    const tipX = x + len * (0.76 + clamp(windVal * 1.1, 0, 0.55));
    const tipY = y - 12.2 + wave * 0.6;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y - 14);
    c.quadraticCurveTo(x + len * 0.42, y - 14 - wave * 0.45, tipX, tipY);
    c.quadraticCurveTo(x + len * 0.42, y - 14 + h - wave * 0.35, x, y - 14 + h);
    c.closePath();
    c.fill();
    if (col2) {
      c.fillStyle = col2;
      c.beginPath();
      c.moveTo(x, y - 14 + h * 0.46);
      c.quadraticCurveTo(x + len * 0.36, y - 14 + h * 0.46 - wave * 0.3, x + len * 0.58, tipY);
      c.lineTo(x, y - 14 + h);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function drawFlags(c, active, time, reducedMotion, view, wv) {
    const std = active.levels?.STD > 0 && active.facades?.get("STD");
    if (std && inViewBox(view, std.x + std.w * 0.5, std.y + std.h * 0.2, std.w * 0.55, 65)) {
      const specs = [
        [0.24, 0.18, "#e64c3c"],
        [0.42, 0.13, "#f4c238"],
        [0.58, 0.13, "#2f8fe0"],
        [0.76, 0.18, "#2ca87e"],
      ];
      for (let i = 0; i < specs.length; i++) {
        const [rx, ry, col] = specs[i];
        drawPennant(c, std.x + std.w * rx, std.y + std.h * ry, 13, 6.5, col, null, wv.x, time, i * 1.4, reducedMotion);
      }
    }
    const tr = active.levels?.TR > 0 && active.facades?.get("TR");
    if (tr && inViewBox(view, tr.x + tr.w * 0.5, tr.y + tr.h * 0.14, 120, 40)) {
      drawPennant(c, tr.x + tr.w * 0.395, tr.y + tr.h * 0.098, 12, 6, "#e04038", null, wv.x, time, 2.2, reducedMotion);
      drawPennant(c, tr.x + tr.w * 0.694, tr.y + tr.h * 0.098, 12, 6, "#f5f2e8", "#2d333b", wv.x, time, 3.5, reducedMotion);
    }
    if ((active.harbourProgress || 0) >= 7 && window.MESTO_DATA.extensions?.pristav?.stages?.s3) {
      const pr = window.MESTO_DATA.extensions.pristav.stages.s3;
      const fx = pr.x + pr.w * 0.36;
      const fy = pr.y + pr.h * 0.28;
      if (inViewBox(view, fx, fy, 40, 36)) {
        drawPennant(c, fx, fy, 15, 7, "#2a7cc7", "#f4ca44", wv.x, time, 4.9, reducedMotion);
      }
    }
  }

  // C. Miniature red training formula car running strictly along the measured asphalt centerline of TR (level >= 2)
  const TR_TRACK = [
    [178, 128], [215, 146], [242, 162], [248, 180], [228, 193],
    [194, 195], [162, 184], [132, 164], [100, 144], [72, 126],
    [55, 110], [62, 92], [88, 76], [84, 56], [104, 44],
    [148, 42], [202, 42], [250, 48], [268, 60], [252, 74],
    [214, 72], [172, 71], [138, 78], [130, 96], [148, 112],
  ];

  function drawFormulaLap(c, active, time, reducedMotion, view) {
    if (reducedMotion || (active.levels?.TR || 0) < 2) return;
    const tr = active.facades?.get("TR");
    if (!tr) return;
    const period = 14.0;
    const lapDur = 6.2;
    const local = ((time % period) + period) % period;
    if (local > lapDur) return;

    const cx = tr.x + tr.w * 0.50;
    const cy = tr.y + tr.h * 0.50;
    if (!inViewBox(view, cx, cy, tr.w * 0.52, tr.h * 0.52)) return;

    const n = TR_TRACK.length;
    const u = local / lapDur;
    const pos = u * n;
    const i0 = Math.floor(pos) % n;
    const i1 = (i0 + 1) % n;
    const f = pos - Math.floor(pos);
    const p0 = TR_TRACK[i0];
    const p1 = TR_TRACK[i1];
    const lx = p0[0] + (p1[0] - p0[0]) * f;
    const ly = p0[1] + (p1[1] - p0[1]) * f;

    // Duck naturally behind the foreground white VIP paddock roof
    if (lx >= 78 && lx <= 168 && ly >= 158) return;

    const px = tr.x + (lx / 324) * tr.w;
    const py = tr.y + (ly / 225) * tr.h;
    const heading = Math.atan2((p1[1] - p0[1]) * (tr.h / 225), (p1[0] - p0[0]) * (tr.w / 324));
    const fade = clamp(Math.min(u / 0.06, (1 - u) / 0.06), 0, 1);

    c.save();
    c.globalAlpha = fade;
    c.translate(px, py);
    c.rotate(heading);
    // Tiny exhaust sparkle
    c.fillStyle = "rgba(255, 248, 224, 0.72)";
    c.beginPath();
    c.arc(-6.4, 0, 1.5, 0, TAU);
    c.fill();
    // Sleek red formula silhouette (8 x 3.6 px)
    c.fillStyle = "rgba(20, 20, 26, 0.32)";
    c.beginPath();
    c.ellipse(0, 1.2, 4.6, 2.0, 0, 0, TAU);
    c.fill();
    c.fillStyle = "#dc362c";
    c.beginPath();
    c.roundRect(-4.0, -1.8, 8.0, 3.6, 1.5);
    c.fill();
    // Wings & wheels
    c.fillStyle = "#22262c";
    c.fillRect(-3.6, -2.6, 2.0, 1.0);
    c.fillRect(-3.6, 1.6, 2.0, 1.0);
    c.fillRect(1.8, -2.4, 2.0, 0.9);
    c.fillRect(1.8, 1.5, 2.0, 0.9);
    // Helmet dot
    c.fillStyle = "#fffdf6";
    c.beginPath();
    c.arc(-0.4, 0, 1.2, 0, TAU);
    c.fill();
    c.restore();
  }

  // D. Gentle wind-swayed tree crown leaf shimmer (ovocny_strom & built parks P1-P3)
  function drawTreeShimmer(c, active, time, reducedMotion, view, wv) {
    if (reducedMotion) return;
    const season = active.season || "leto";
    const spots = [];
    if (active.options?.items?.ovocny_strom && window.MESTO_DATA.shop?.ovocny_strom) {
      const ov = window.MESTO_DATA.shop.ovocny_strom;
      spots.push([ov.x + ov.w * 0.5, ov.y + ov.h * 0.42, 24, 14]);
    }
    for (const pid of ["P1", "P2", "P3"]) {
      if (active.parks?.[pid] > 0 && window.MESTO_DATA.parks?.[pid]?.anchor) {
        const [ax, ay] = window.MESTO_DATA.parks[pid].anchor;
        spots.push([ax, ay - 34, 34, 16]);
      }
    }
    if (!spots.length) return;
    const fillCol = season === "jesen"
      ? "rgba(244, 182, 74, 0.55)"
      : season === "zima"
        ? "rgba(232, 246, 255, 0.55)"
        : "rgba(176, 232, 112, 0.52)";
    c.save();
    c.fillStyle = fillCol;
    c.beginPath();
    let any = false;
    for (let sIdx = 0; sIdx < spots.length; sIdx++) {
      const [cx, cy, rx, ry] = spots[sIdx];
      if (!inViewBox(view, cx, cy, rx + 20, ry + 20)) continue;
      for (let i = 0; i < 3; i++) {
        const ph = (time * 0.52 + sIdx * 0.29 + i * 0.33) % 1;
        const lx = cx + Math.sin(i * 2.4 + sIdx) * rx * 0.65 + ph * (12 + wv.x * 26);
        const ly = cy + Math.cos(i * 1.9 + sIdx) * ry * 0.6 + ph * 10 + Math.sin(time * 3.1 + i) * 2.5;
        c.moveTo(lx + 1.8, ly);
        c.ellipse(lx, ly, 1.8, 1.0, ph * 2.2, 0, TAU);
        any = true;
      }
    }
    if (any) c.fill();
    c.restore();
  }

  // E. Cozy chimney smoke on built terracotta-roofed houses with a painted chimney
  // (exact per-level coordinates; ONLY winter / autumn / evening nf >= 0.35)
  const RESIDENTIAL_CHIMNEYS = [
    ["06", { 1: [0.47, 0.04], 2: [0.72, 0.03] }],
    ["01", { 1: [0.31, 0.04], 2: [0.67, 0.12] }],
    ["07", { 1: [0.66, 0.08], 2: [0.29, 0.08] }],
    ["15", { 1: [0.36, 0.05], 2: [0.69, 0.04] }],
    ["17", { 1: [0.58, 0.06], 3: [0.20, 0.10], 4: [0.19, 0.06] }],
    ["19", { 1: [0.75, 0.07], 2: [0.17, 0.06], 3: [0.16, 0.03], 4: [0.45, 0.04] }],
    ["21", { 1: [0.76, 0.05] }],
    ["26", { 1: [0.71, 0.04], 2: [0.44, 0.04] }],
    ["28", { 1: [0.71, 0.06] }],
  ];

  function drawChimneySmoke(c, active, time, reducedMotion, view, wv, nf) {
    if (reducedMotion || !active.facades) return;
    const season = active.season || "leto";
    if (season !== "zima" && season !== "jesen" && nf < 0.35) return;

    const chimneys = [];
    for (const [id, byLv] of RESIDENTIAL_CHIMNEYS) {
      const lv = active.levels?.[id] || 0;
      const pt = byLv[lv];
      if (!pt) continue;
      const it = active.facades.get(id);
      if (it) chimneys.push([it.x + it.w * pt[0], it.y + it.h * pt[1]]);
      if (chimneys.length >= 6) break;
    }
    if (!chimneys.length) return;

    const baseAl = season === "zima" ? 0.50 : (nf >= 0.35 ? 0.28 : 0.34);
    const rgb = season === "zima" ? "226, 232, 240" : (nf >= 0.35 ? "226, 232, 242" : "250, 246, 238");
    c.save();
    for (let idx = 0; idx < chimneys.length; idx++) {
      const [sx, sy] = chimneys[idx];
      if (!inViewBox(view, sx + 12, sy - 16, 40, 42)) continue;
      for (let i = 0; i < 3; i++) {
        const ph = (time * 0.28 + i / 3 + idx * 0.19) % 1;
        const al = Math.sin(ph * Math.PI) * baseAl;
        if (al < 0.02) continue;
        const px = sx + ph * (10 + wv.x * 38) + Math.sin(time * 1.15 + i + idx) * 2.2;
        const py = sy - ph * 30;
        c.fillStyle = `rgba(${rgb}, ${al.toFixed(3)})`;
        c.beginPath();
        c.arc(px, py, 2.8 + ph * 6.8, 0, TAU);
        c.fill();
      }
    }
    c.restore();
  }

  // F. Daytime butterflies (nf < 0.25, non-winter, dry)
  function drawButterflies(c, active, time, reducedMotion, view, weather, nf) {
    if (reducedMotion || nf >= 0.25 || (active.season || "leto") === "zima" || (weather?.rain || 0) >= 0.25) return;
    const spots = [];
    if (active.options?.items?.zahon && window.MESTO_DATA.shop?.zahon) {
      spots.push([1462, 826, "#f5b832"], [1474, 836, "#48b8f0"]);
    }
    if (active.options?.items?.ovocny_strom && window.MESTO_DATA.shop?.ovocny_strom) {
      spots.push([1174, 756, "#fff3c4"]);
    }
    if (active.parks?.P1 > 0) spots.push([950, 785, "#f0745a"], [966, 796, "#f5b832"]);
    if (active.parks?.P2 > 0) spots.push([1600, 790, "#48b8f0"]);
    if (active.parks?.P3 > 0) spots.push([1768, 774, "#f0745a"]);
    spots.push([1280, 742, "#fff3c4"]);

    c.save();
    const limit = Math.min(8, spots.length);
    for (let i = 0; i < limit; i++) {
      const [bx, by, col] = spots[i];
      if (!inViewBox(view, bx, by, 34, 24)) continue;
      const t = time * (1.25 + (i % 3) * 0.25) + i * 1.9;
      const px = bx + Math.sin(t) * 18;
      const py = by + Math.sin(t * 2) * 7 - Math.abs(Math.cos(t * 0.7)) * 6;
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(time * 13 + i * 2.1));

      c.fillStyle = col;
      c.beginPath();
      c.ellipse(px - 2.2 * flap, py, 2.8 * flap, 1.8, -0.45, 0, TAU);
      c.ellipse(px + 2.2 * flap, py, 2.8 * flap, 1.8, 0.45, 0, TAU);
      c.fill();
      c.fillStyle = "#3a2e26";
      c.fillRect(px - 0.4, py - 1.4, 0.8, 2.8);
    }
    c.restore();
  }

  // G. Circling harbour seagulls (pristav >= 7, day, light/no rain)
  function drawHarbourGulls(c, active, time, reducedMotion, view, weather, nf) {
    if (reducedMotion || (active.harbourProgress || 0) < 7 || nf >= 0.35 || (weather?.rain || 0) >= 0.45) return;
    const cx = 2245, cy = 625, rx = 92, ry = 26;
    if (!inViewBox(view, cx, cy, rx + 24, ry + 20)) return;
    c.save();
    c.strokeStyle = "rgba(255, 255, 255, 0.88)";
    c.lineWidth = 1.6;
    c.lineCap = "round";
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = time * (0.42 + i * 0.05) + i * 2.09;
      const gx = cx + Math.cos(a) * rx;
      const gy = cy + Math.sin(a) * ry;
      const flap = Math.sin(time * 5.2 + i * 2.3) * 2.6;
      const s = 5.2;
      c.moveTo(gx - s * 1.3, gy + flap);
      c.quadraticCurveTo(gx - s * 0.45, gy - 2.6, gx, gy);
      c.quadraticCurveTo(gx + s * 0.45, gy - 2.6, gx + s * 1.3, gy + flap);
    }
    c.stroke();
    c.restore();
  }

  // H. Nighttime fireflies (ONLY Spring/Summer nights nf >= 0.40, dry)
  const FIREFLY_ANCHORS = [
    [950, 788], [978, 800], [1012, 796], [1046, 782],
    [1592, 792], [1618, 782], [1752, 774], [1786, 782],
    [1462, 832], [1032, 1052], [595, 1138], [635, 1144],
    [955, 1136], [998, 1142], [1542, 1128], [1588, 1134],
  ];

  function drawFireflies(c, active, time, reducedMotion, view, weather, nf) {
    if (reducedMotion || nf < 0.40 || (weather?.rain || 0) >= 0.30) return;
    const season = active.season || "leto";
    if (season !== "leto" && season !== "jar") return;
    const glow = ensureFireflyGlow();
    const nAl = clamp((nf - 0.40) / 0.35, 0, 1);

    c.save();
    c.imageSmoothingQuality = "low";
    const prevAl = c.globalAlpha;
    for (let i = 0; i < FIREFLY_ANCHORS.length; i++) {
      const [ax, ay] = FIREFLY_ANCHORS[i];
      if (!inViewBox(view, ax, ay, 30, 24)) continue;
      const pulse = Math.pow(Math.max(0, 0.5 + 0.5 * Math.sin(time * (1.6 + (i % 4) * 0.32) + i * 2.13)), 2.2);
      if (pulse < 0.08) continue;
      const px = ax + Math.sin(time * 0.65 + i * 1.7) * 16;
      const py = ay + Math.cos(time * 0.82 + i * 2.3) * 8;
      const gr = 8 + pulse * 6;
      c.globalAlpha = prevAl * pulse * nAl * 0.85;
      c.drawImage(glow, px - gr, py - gr, gr * 2, gr * 2);
      c.globalAlpha = prevAl * pulse * nAl;
      c.fillStyle = "#f8ffbe";
      c.beginPath();
      c.arc(px, py, 1.35, 0, TAU);
      c.fill();
    }
    c.globalAlpha = prevAl;
    c.restore();
  }

  function drawWorldDetails(c, active, time, reducedMotion, view, weather) {
    if (isModalCovered()) return;
    const nf = active?.nightFraction ?? (active?.night ? 1 : 0);
    const wv = wind(time, weather);
    drawBuoys(c, active, time, reducedMotion, view, nf);
    drawFlags(c, active, time, reducedMotion, view, wv);
    drawFormulaLap(c, active, time, reducedMotion, view);
    drawTreeShimmer(c, active, time, reducedMotion, view, wv);
    drawChimneySmoke(c, active, time, reducedMotion, view, wv, nf);
    drawButterflies(c, active, time, reducedMotion, view, weather, nf);
    drawHarbourGulls(c, active, time, reducedMotion, view, weather, nf);
    drawFireflies(c, active, time, reducedMotion, view, weather, nf);
  }

  // Night sky shooting star every 18 s (clear/partly-cloudy sky, behind foreground clouds)
  const METEOR_PATHS = [
    [640, 32, 940, 128],
    [1820, 26, 2140, 118],
    [1180, 22, 1490, 112],
  ];

  function drawSkyDetails(c, active, time, reducedMotion, view, weather) {
    if (reducedMotion || isModalCovered()) return;
    const nf = active?.nightFraction ?? (active?.night ? 1 : 0);
    if (nf < 0.50 || (weather?.rain || 0) >= 0.25 || (weather?.snow || 0) >= 0.35) return;

    const period = 18.0;
    const dur = 1.05;
    const idx = Math.floor(time / period);
    const local = time - idx * period;
    if (local < 0 || local > dur) return;

    const [x0, y0, x1, y1] = METEOR_PATHS[((idx % METEOR_PATHS.length) + METEOR_PATHS.length) % METEOR_PATHS.length];
    if (!inViewBox(view, (x0 + x1) * 0.5, (y0 + y1) * 0.5, Math.abs(x1 - x0) * 0.6, Math.abs(y1 - y0) * 0.6 + 20)) return;

    const u = local / dur;
    const fade = Math.sin(u * Math.PI);
    const hx = x0 + (x1 - x0) * u;
    const hy = y0 + (y1 - y0) * u;
    const t0 = Math.max(0, u - 0.24);
    const tx = x0 + (x1 - x0) * t0;
    const ty = y0 + (y1 - y0) * t0;
    const mAl = clamp((nf - 0.50) / 0.35, 0, 1) * fade;

    c.save();
    c.lineCap = "round";
    c.strokeStyle = `rgba(218, 234, 255, ${(0.38 * mAl).toFixed(3)})`;
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(tx, ty);
    c.lineTo(hx, hy);
    c.stroke();

    c.strokeStyle = `rgba(255, 248, 214, ${(0.92 * mAl).toFixed(3)})`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo((tx + hx) * 0.5, (ty + hy) * 0.5);
    c.lineTo(hx, hy);
    c.stroke();

    c.fillStyle = `rgba(255, 254, 236, ${mAl.toFixed(3)})`;
    c.beginPath();
    c.arc(hx, hy, 2.2, 0, TAU);
    c.fill();
    c.restore();
  }

  return {
    wind,
    drawWorldDetails,
    drawSkyDetails,
    bitmapMetrics,
  };
})();
