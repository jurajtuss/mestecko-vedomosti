"use strict";
/**
 * Etapa A · Živé prostredie 2K ostrova (fontána, more, príboj, plachetničky, B1 mraky).
 * 100 % deterministické podľa parametra `time` (reducedMotion => time = 0, drift = 0 px).
 * Optimalizované pre 60/30+ FPS bez per-frame gradientov, bez c.clip(), bez ctx.filter a bez screen blendu.
 */
const MestoProstredie = (() => {
  const TAU = Math.PI * 2;
  const WORLD_W = 2720;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  // Lazy offscreen buffers (100 % započítané v bitmapMetrics())
  let glowCanvas = null;       // 128x64: [0..64] warm golden glow, [64..128] cool aqua-white glow
  let shadowCanvas = null;     // 192x96 soft cloud shadow sprite
  let cachedEnvImg = null;
  let cachedEnvMeta = null;
  let nightCloudCanvas = null; // <=1024x512 quantized dusk/night tinted clouds
  let nightCloudKey = "";
  let nightCloudSlots = null;
  let nightBoatCanvas = null;  // 480x216 quantized dusk/night tinted boats
  let nightBoatKey = "";
  let nightBoatSlots = null;
  let edgeKey = "";
  let edgeSkyCanvas = null;    // 512x128 feathered sky extension (0.25 MiB)
  let edgeSeaCanvas = null;    // 512x128 feathered sea extension (0.25 MiB)
  let edgeLeftCanvas = null;   // 64x256 feathered left margin (0.06 MiB)
  let edgeRightCanvas = null;  // 64x256 feathered right margin (0.06 MiB)
  let waterTileCanvas = null;  // 512x256 seamless painterly caustic/wave tile (0.50 MiB)
  let waveSwellCanvas = null;  // 256x64 soft feathered day/night watercolor swell sprite (0.06 MiB)
  let surfFoamCanvas = null;   // 512x128 soft-feathered painterly coastal surf sprite (0.25 MiB)

  function bitmapMetrics() {
    const list = [];
    let bytes = 0;
    const add = (name, cv) => {
      if (!cv || cv.width <= 1) return;
      const b = cv.width * cv.height * 4;
      bytes += b;
      list.push({ name, w: cv.width, h: cv.height, mib: Math.round((b / 1048576) * 100) / 100 });
    };
    add("prostredie:glow", glowCanvas);
    add("prostredie:shadow", shadowCanvas);
    add("prostredie:nightClouds", nightCloudCanvas);
    add("prostredie:nightBoats", nightBoatCanvas);
    add("prostredie:edgeSky", edgeSkyCanvas);
    add("prostredie:edgeSea", edgeSeaCanvas);
    add("prostredie:edgeLeft", edgeLeftCanvas);
    add("prostredie:edgeRight", edgeRightCanvas);
    add("prostredie:waterTile", waterTileCanvas);
    add("prostredie:waveSwell", waveSwellCanvas);
    add("prostredie:surfFoam", surfFoamCanvas);
    return { bytes, list };
  }

  // Helper: feathered elliptical radial gradient blob (alpha tapers smoothly to 0 at all edges)
  function softBlob(g, cx, cy, rx, ry, innerRgba, outerRgba, rot = 0) {
    g.save();
    g.translate(cx, cy);
    if (rot) g.rotate(rot);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0.06, 0, 0, 1);
    gr.addColorStop(0, innerRgba);
    gr.addColorStop(0.52, outerRgba);
    gr.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, 1, 0, TAU);
    g.fill();
    g.restore();
  }

  // Seamless 512x256 soft painterly watercolor water & caustic tile (wrapped on both axes, zero hard edges)
  function ensureWaterTile() {
    if (waterTileCanvas) return waterTileCanvas;
    const W = 512, H = 256;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const g = cv.getContext("2d");
    const wrappedBlob = (cx, cy, rx, ry, rot, inner, mid) => {
      for (const ox of [-W, 0, W]) {
        for (const oy of [-H, 0, H]) {
          if (cx + ox + rx < -4 || cx + ox - rx > W + 4 || cy + oy + ry < -4 || cy + oy - ry > H + 4) continue;
          softBlob(g, cx + ox, cy + oy, rx, ry, inner, mid, rot);
        }
      }
    };
    // Soft deep-teal wave trough dabs
    for (let i = 0; i < 26; i++) {
      const cx = (i * 113 + 31) % W;
      const cy = (i * 53 + 17) % H;
      const rx = 34 + (i % 5) * 9.5;
      const ry = 10 + (i % 4) * 3.3;
      const rot = Math.sin(i * 1.7) * 0.11;
      wrappedBlob(cx, cy, rx, ry, rot, "rgba(5, 62, 86, 0.26)", "rgba(5, 62, 86, 0.11)");
    }
    // Soft sunlit turquoise-aqua patches
    for (let i = 0; i < 30; i++) {
      const cx = (i * 89 + 59) % W;
      const cy = (i * 71 + 23) % H;
      const rx = 28 + (i % 5) * 9;
      const ry = 8 + (i % 4) * 2.6;
      const rot = Math.cos(i * 1.3) * 0.09;
      wrappedBlob(cx, cy, rx, ry, rot, "rgba(176, 248, 252, 0.28)", "rgba(140, 236, 242, 0.11)");
    }
    // Delicate dappled sunlit caustic flecks
    for (let i = 0; i < 24; i++) {
      const cx = (i * 137 + 19) % W;
      const cy = (i * 61 + 11) % H;
      const rx = 12 + (i % 4) * 4.6;
      const ry = 3.5 + (i % 3) * 1.7;
      wrappedBlob(cx, cy, rx, ry, 0, "rgba(236, 255, 255, 0.32)", "rgba(196, 250, 254, 0.12)");
    }
    waterTileCanvas = cv;
    return cv;
  }

  // Pre-rendered 256x64 feathered watercolor ocean swell sprite (top half: day, bottom half: night)
  function ensureWaveSwellSprite() {
    if (waveSwellCanvas) return waveSwellCanvas;
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 64;
    const g = cv.getContext("2d");
    const paintSwell = (yOff, troughIn, troughMid, bodyIn, bodyMid, crestIn, crestMid) => {
      // Lower soft dark-teal trough gently curved downward at ends
      const troughs = [
        [60, 22, 42, 6.0], [95, 23, 46, 6.5], [128, 22, 52, 7.0], [162, 23, 46, 6.5], [196, 22, 42, 6.0],
      ];
      for (const [bx, by, rx, ry] of troughs) softBlob(g, bx, yOff + by, rx, ry, troughIn, troughMid, 0);
      // Upper sunlit turquoise-aqua wave body gently arched in center
      const bodies = [
        [54, 17, 36, 5.2], [84, 15, 42, 5.8], [114, 13.5, 44, 6.2],
        [142, 13.5, 44, 6.2], [172, 15, 42, 5.8], [202, 17, 36, 5.2],
      ];
      for (const [bx, by, rx, ry] of bodies) softBlob(g, bx, yOff + by, rx, ry, bodyIn, bodyMid, 0);
      // Broken dappled sunlit highlight crest near central 60% (zero continuous wire!)
      const crests = [
        [82, 13, 20, 3.2], [108, 11.5, 24, 3.4], [131, 11, 22, 3.5], [156, 12, 23, 3.3], [178, 14, 18, 2.9],
      ];
      for (const [bx, by, rx, ry] of crests) softBlob(g, bx, yOff + by, rx, ry, crestIn, crestMid, 0);
    };
    paintSwell(
      0,
      "rgba(6, 62, 88, 0.28)", "rgba(6, 62, 88, 0.11)",
      "rgba(154, 242, 246, 0.34)", "rgba(122, 228, 236, 0.13)",
      "rgba(244, 254, 255, 0.44)", "rgba(218, 250, 254, 0.16)"
    );
    paintSwell(
      32,
      "rgba(4, 20, 44, 0.24)", "rgba(4, 20, 44, 0.09)",
      "rgba(116, 174, 224, 0.24)", "rgba(86, 142, 198, 0.09)",
      "rgba(202, 228, 255, 0.30)", "rgba(164, 204, 244, 0.11)"
    );
    waveSwellCanvas = cv;
    return cv;
  }

  // Cached 512x128 feathered painterly coastal surf sprite (pena_1 left, pena_2 right; top=day, bottom=night)
  function ensureSurfFoamSprite(envImg, envMeta) {
    if (surfFoamCanvas) return surfFoamCanvas;
    const sp1 = envMeta?.sprites?.pena_1;
    const sp2 = envMeta?.sprites?.pena_2;
    if (!envImg || !sp1 || !sp2) return null;

    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 128;
    const g = cv.getContext("2d");
    const tmp = document.createElement("canvas");
    tmp.width = 256;
    tmp.height = 64;
    const tg = tmp.getContext("2d");

    const bakeOne = (sp, dx, dy, tintRgba) => {
      const [sx, sy, sw, sh] = sp;
      tg.globalCompositeOperation = "source-over";
      tg.clearRect(0, 0, 256, 64);
      tg.save();
      tg.translate(0, 64);
      tg.scale(1, -1); // Scalloped bright foam crest faces top (shoreward)
      tg.imageSmoothingEnabled = true;
      tg.imageSmoothingQuality = "high";
      tg.drawImage(envImg, sx, sy, sw, sh, 0, 0, 256, 64);
      tg.restore();

      tg.globalCompositeOperation = "source-atop";
      tg.fillStyle = tintRgba;
      tg.fillRect(0, 0, 256, 64);

      tg.globalCompositeOperation = "destination-in";
      const mg = tg.createLinearGradient(0, 0, 256, 0);
      mg.addColorStop(0.0, "rgba(0,0,0,0)");
      mg.addColorStop(0.16, "rgba(0,0,0,1)");
      mg.addColorStop(0.84, "rgba(0,0,0,1)");
      mg.addColorStop(1.0, "rgba(0,0,0,0)");
      tg.fillStyle = mg;
      tg.fillRect(0, 0, 256, 64);

      tg.globalCompositeOperation = "source-over";
      g.drawImage(tmp, dx, dy);
    };

    bakeOne(sp1, 0, 0, "rgba(244, 253, 255, 0.36)");
    bakeOne(sp2, 256, 0, "rgba(244, 253, 255, 0.36)");
    bakeOne(sp1, 0, 64, "rgba(174, 214, 248, 0.56)");
    bakeOne(sp2, 256, 64, "rgba(174, 214, 248, 0.56)");

    tmp.width = 1;
    tmp.height = 1;
    surfFoamCanvas = cv;
    return cv;
  }

  // Strictly bounded tile blit (ZERO c.clip() -> 0 px leak outside [rx, ry, rw, rh])
  function drawWaterTileBand(c, tile, rx, ry, rw, rh, ox, oy, alpha, view, scaleX = 1, scaleY = 1) {
    if (alpha <= 0.01 || rw <= 0 || rh <= 0) return;
    if (view && !inViewBox(view, rx + rw * 0.5, ry + rh * 0.5, rw * 0.5, rh * 0.5)) return;
    const tw = tile.width;
    const th = tile.height;
    const prevAl = c.globalAlpha;
    c.globalAlpha = prevAl * alpha;
    let y = ry;
    const yEnd = ry + rh;
    const xEnd = rx + rw;
    while (y < yEnd - 0.1) {
      let sy = (((y - oy) / scaleY) % th + th) % th;
      if (th - sy < 0.5) sy = 0;
      const availH = Math.min(yEnd - y, (th - sy) * scaleY);
      const sh = availH / scaleY;
      if (availH <= 0.05 || sh <= 0.05) break;
      let x = rx;
      while (x < xEnd - 0.1) {
        let sx = (((x - ox) / scaleX) % tw + tw) % tw;
        if (tw - sx < 0.5) sx = 0;
        const availW = Math.min(xEnd - x, (tw - sx) * scaleX);
        const sw = availW / scaleX;
        if (availW <= 0.05 || sw <= 0.05) break;
        c.drawImage(tile, sx, sy, sw, sh, x, y, availW, availH);
        x += availW;
      }
      y += availH;
    }
    c.globalAlpha = prevAl;
  }

  function ensureGlowSprite() {
    if (glowCanvas) return glowCanvas;
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 64;
    const g = cv.getContext("2d");
    // Left half (0..64): warm golden lantern/fountain glow
    const wg = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    wg.addColorStop(0, "rgba(255, 242, 186, 0.96)");
    wg.addColorStop(0.38, "rgba(255, 206, 102, 0.48)");
    wg.addColorStop(1, "rgba(255, 168, 64, 0)");
    g.fillStyle = wg;
    g.fillRect(0, 0, 64, 64);
    // Right half (64..128): cool aqua-white water/fountain glow
    const cg = g.createRadialGradient(96, 32, 1, 96, 32, 31);
    cg.addColorStop(0, "rgba(214, 250, 255, 0.90)");
    cg.addColorStop(0.45, "rgba(116, 224, 238, 0.44)");
    cg.addColorStop(1, "rgba(80, 185, 210, 0)");
    g.fillStyle = cg;
    g.fillRect(64, 0, 64, 64);
    glowCanvas = cv;
    return cv;
  }

  function ensureShadowSprite() {
    if (shadowCanvas) return shadowCanvas;
    const w = 192;
    const h = 96;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    const blobs = [
      [96, 52, 68, 30, 0.72],
      [58, 56, 44, 22, 0.56],
      [134, 54, 46, 23, 0.56],
      [82, 38, 42, 24, 0.50],
      [114, 40, 38, 22, 0.45],
    ];
    for (const [bx, by, rx, ry, al] of blobs) {
      g.save();
      g.translate(bx, by);
      g.scale(rx, ry);
      const gr = g.createRadialGradient(0, 0, 0.08, 0, 0, 1);
      gr.addColorStop(0, `rgba(18, 36, 54, ${al})`);
      gr.addColorStop(0.55, `rgba(18, 36, 54, ${(al * 0.42).toFixed(3)})`);
      gr.addColorStop(1, "rgba(18, 36, 54, 0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, 1, 0, TAU);
      g.fill();
      g.restore();
    }
    shadowCanvas = cv;
    return cv;
  }

  function ensureTintedClouds(envImg, envMeta, nf, overcast = 0) {
    const q = Math.round(clamp(nf, 0, 1) * 10) / 10;
    const qo = Math.round(clamp(overcast, 0, 1) * 10) / 10;
    const key = `${q.toFixed(1)}:${qo.toFixed(1)}`;
    if (nightCloudCanvas && nightCloudKey === key && nightCloudSlots) {
      return { canvas: nightCloudCanvas, slots: nightCloudSlots };
    }
    const names = ["mrak_1", "mrak_2", "mrak_3", "mrak_4"].filter(n => envMeta?.sprites?.[n]);
    if (!names.length) return null;

    const sheetW = 1024;
    const sheetH = 512;
    if (!nightCloudCanvas) {
      nightCloudCanvas = document.createElement("canvas");
      nightCloudCanvas.width = sheetW;
      nightCloudCanvas.height = sheetH;
    }
    const g = nightCloudCanvas.getContext("2d");
    g.clearRect(0, 0, sheetW, sheetH);

    const isDayOvercast = q <= 0.15 && qo > 0.15;
    const isDusk = !isDayOvercast && q < 0.55;
    const duskT = clamp((q - 0.15) / 0.4, 0, 1);
    const deepT = clamp((q - 0.45) / 0.55, 0, 1);
    const slots = {};
    const cols = 2;
    const cellW = 504;
    const cellH = 248;

    names.forEach((name, idx) => {
      const [sx, sy, sw, sh] = envMeta.sprites[name];
      const sc = Math.min((cellW - 8) / sw, (cellH - 8) / sh, 1);
      const dw = Math.max(1, Math.round(sw * sc));
      const dh = Math.max(1, Math.round(sh * sc));
      const ox = (idx % cols) * (cellW + 8) + 4;
      const oy = Math.floor(idx / cols) * (cellH + 8) + 4;

      const tmp = document.createElement("canvas");
      tmp.width = dw;
      tmp.height = dh;
      const tg = tmp.getContext("2d");
      tg.drawImage(envImg, sx, sy, sw, sh, 0, 0, dw, dh);
      tg.globalCompositeOperation = "source-atop";

      const baseGrad = tg.createLinearGradient(0, 0, 0, dh);
      if (isDayOvercast) {
        const aTop = (0.28 + 0.34 * qo).toFixed(3);
        const aBot = (0.42 + 0.36 * qo).toFixed(3);
        baseGrad.addColorStop(0, `rgba(170, 184, 202, ${aTop})`);
        baseGrad.addColorStop(0.55, `rgba(128, 144, 166, ${aTop})`);
        baseGrad.addColorStop(1, `rgba(88, 104, 128, ${aBot})`);
      } else if (isDusk) {
        const aTop = (0.36 + 0.30 * duskT).toFixed(3);
        const aBot = (0.48 + 0.30 * duskT).toFixed(3);
        baseGrad.addColorStop(0, `rgba(248, 194, 152, ${aTop})`);
        baseGrad.addColorStop(0.55, `rgba(176, 134, 154, ${aTop})`);
        baseGrad.addColorStop(1, `rgba(82, 92, 134, ${aBot})`);
      } else {
        const rTop = Math.round(138 - 54 * deepT);
        const gTop = Math.round(162 - 58 * deepT);
        const bTop = Math.round(202 - 52 * deepT);
        const rBot = Math.round(62 - 30 * deepT);
        const gBot = Math.round(78 - 32 * deepT);
        const bBot = Math.round(118 - 36 * deepT);
        baseGrad.addColorStop(0, `rgba(${rTop}, ${gTop}, ${bTop}, 0.86)`);
        baseGrad.addColorStop(0.45, `rgba(${Math.round((rTop + rBot) * 0.52)}, ${Math.round((gTop + gBot) * 0.52)}, ${Math.round((bTop + bBot) * 0.52)}, 0.88)`);
        baseGrad.addColorStop(1, `rgba(${rBot}, ${gBot}, ${bBot}, 0.92)`);
      }
      tg.fillStyle = baseGrad;
      tg.fillRect(0, 0, dw, dh);

      if (!isDayOvercast && deepT > 0.05) {
        const rim = tg.createRadialGradient(dw * 0.32, dh * 0.16, 4, dw * 0.42, dh * 0.36, dw * 0.58);
        rim.addColorStop(0, `rgba(196, 222, 255, ${(0.40 * deepT).toFixed(3)})`);
        rim.addColorStop(0.5, `rgba(142, 174, 222, ${(0.14 * deepT).toFixed(3)})`);
        rim.addColorStop(1, "rgba(100, 130, 180, 0)");
        tg.fillStyle = rim;
        tg.fillRect(0, 0, dw, dh);
      }

      tg.globalCompositeOperation = "source-over";
      g.drawImage(tmp, ox, oy);
      tmp.width = 1;
      tmp.height = 1;
      slots[name] = [ox, oy, dw, dh];
    });

    nightCloudKey = key;
    nightCloudSlots = slots;
    return { canvas: nightCloudCanvas, slots };
  }

  function ensureTintedBoats(envImg, envMeta, nf) {
    const q = Math.round(clamp(nf, 0, 1) * 5) / 5;
    const key = q.toFixed(1);
    if (nightBoatCanvas && nightBoatKey === key && nightBoatSlots) {
      return { canvas: nightBoatCanvas, slots: nightBoatSlots };
    }
    const names = ["plachetnica_velka", "plachetnica_mala", "cln_rybarsky"].filter(n => envMeta?.sprites?.[n]);
    if (!names.length) return null;
    if (!nightBoatCanvas) {
      nightBoatCanvas = document.createElement("canvas");
      nightBoatCanvas.width = 480;
      nightBoatCanvas.height = 216;
    }
    const g = nightBoatCanvas.getContext("2d");
    g.clearRect(0, 0, 480, 216);
    const slots = {};
    let ox = 4;
    for (const name of names) {
      const [sx, sy, sw, sh] = envMeta.sprites[name];
      const tmp = document.createElement("canvas");
      tmp.width = sw;
      tmp.height = sh;
      const tg = tmp.getContext("2d");
      tg.drawImage(envImg, sx, sy, sw, sh, 0, 0, sw, sh);
      tg.globalCompositeOperation = "source-atop";
      const tintA = clamp(q * 0.56, 0, 0.56);
      tg.fillStyle = `rgba(18, 34, 62, ${tintA.toFixed(3)})`;
      tg.fillRect(0, 0, sw, sh);
      tg.globalCompositeOperation = "source-over";
      g.drawImage(tmp, ox, 4);
      tmp.width = 1;
      tmp.height = 1;
      slots[name] = [ox, 4, sw, sh];
      ox += sw + 8;
    }
    nightBoatKey = key;
    nightBoatSlots = slots;
    return { canvas: nightBoatCanvas, slots };
  }

  function inViewBox(view, px, py, rx, ry = rx) {
    return !view || (px + rx >= view.left && px - rx <= view.right && py + ry >= view.top && py - ry <= view.bottom);
  }

  // Painterly shoreline-normal-aligned coastal surf using feathered pena_1/pena_2 stamps (ZERO vector bars!)
  function drawPainterlyBeach(c, surf, swell, cfg, time, night) {
    const tex = surf || swell;
    if (!tex) return;
    const isSurf = Boolean(surf);
    const syOff = isSurf ? (night ? 64 : 0) : (night ? 32 : 0);
    const sh = isSurf ? 64 : 32;
    const baseAl = night ? cfg.nightAlpha : cfg.dayAlpha;
    const waves = cfg.waves || 2;
    const tx = -cfg.ny;
    const ty = cfg.nx;
    const prevAl = c.globalAlpha;

    for (let wIdx = 0; wIdx < waves; wIdx++) {
      const cyc = (((time / cfg.period) + wIdx / waves + cfg.phase) % 1 + 1) % 1;
      const rush = Math.pow(Math.sin(cyc * Math.PI), 0.85);
      if (rush < 0.04) continue;
      const prog = (1 - Math.cos(cyc * Math.PI * 1.12)) * 0.5;
      const off = (prog - 0.65) * cfg.travel;
      const sway = Math.sin(time * 0.85 + wIdx * 2.3 + cfg.phase * 6.0) * 2.5;
      const dx = cfg.nx * off + tx * sway;
      const dy = cfg.ny * off + ty * sway;
      const hScale = 0.82 + 0.24 * rush;
      c.globalAlpha = prevAl * baseAl * rush;

      for (let sIdx = 0; sIdx < cfg.stamps.length; sIdx++) {
        const st = cfg.stamps[sIdx];
        const sx = isSurf && st.variant === 2 ? 256 : 0;
        const dh = st.h * hScale;
        c.save();
        c.translate(st.x + dx, st.y + dy);
        if (st.ang) c.rotate(st.ang);
        if (st.flipY) c.scale(1, -1);
        c.drawImage(tex, sx, syOff, 256, sh, -st.w * 0.5, -dh * 0.5, st.w, dh);
        c.restore();
      }
    }
    c.globalAlpha = prevAl;
  }

  // Calm traveling painterly ocean swells gliding steadily shoreward (soft feathered sprites, ZERO white wires!)
  function drawTravelingSwells(c, time, night, nf, view) {
    const swell = ensureWaveSwellSprite();
    if (!swell) return;
    const t = time;
    const syOff = night ? 32 : 0;
    const lanes = [
      // South open sea (6 wide painterly swells rolling upward strictly over open water)
      { x0: 90,   x1: 420,  yStart: 1518, yEnd: 1446, period: 5.2, count: 2, ph: 0.0,  lw: 1.0,  nightDim: 0.85 },
      { x0: 460,  x1: 710,  yStart: 1518, yEnd: 1448, period: 5.5, count: 2, ph: 0.28, lw: 0.95, nightDim: 0.85 },
      { x0: 950,  x1: 1380, yStart: 1518, yEnd: 1428, period: 5.0, count: 3, ph: 0.14, lw: 1.15, nightDim: 0.85 },
      { x0: 1410, x1: 1840, yStart: 1518, yEnd: 1424, period: 5.3, count: 3, ph: 0.48, lw: 1.15, nightDim: 0.85 },
      { x0: 1890, x1: 2260, yStart: 1518, yEnd: 1436, period: 5.1, count: 2, ph: 0.33, lw: 1.05, nightDim: 0.85 },
      { x0: 2290, x1: 2640, yStart: 1518, yEnd: 1436, period: 5.6, count: 2, ph: 0.62, lw: 1.0,  nightDim: 0.85 },
      // SW & SE coves (pure water only)
      { x0: 475,  x1: 645,  yStart: 1416, yEnd: 1372, period: 5.2, count: 2, ph: 0.20, lw: 0.72, nightDim: 0.80 },
      { x0: 2050, x1: 2390, yStart: 1436, yEnd: 1404, period: 5.4, count: 2, ph: 0.45, lw: 0.76, nightDim: 0.80 },
      // NE & NW distant open sea (strictly clear of northern skyline and NW mountain peak!)
      { x0: 2070, x1: 2330, yStart: 392,  yEnd: 338,  period: 6.2, count: 2, ph: 0.15, lw: 0.55, nightDim: 0.72 },
      { x0: 2350, x1: 2630, yStart: 392,  yEnd: 340,  period: 6.0, count: 2, ph: 0.55, lw: 0.55, nightDim: 0.72 },
      { x0: 24,   x1: 255,  yStart: 382,  yEnd: 334,  period: 6.4, count: 2, ph: 0.35, lw: 0.50, nightDim: 0.0  },
    ];
    const prevAl = c.globalAlpha;
    for (const ln of lanes) {
      if (night && ln.nightDim <= 0.01) continue;
      if (!inViewBox(view, (ln.x0 + ln.x1) * 0.5, (ln.yStart + ln.yEnd) * 0.5, (ln.x1 - ln.x0) * 0.5 + 24, Math.abs(ln.yStart - ln.yEnd) * 0.5 + 24)) continue;
      for (let i = 0; i < ln.count; i++) {
        const p = (((t / ln.period) + i / ln.count + ln.ph) % 1 + 1) % 1;
        const fade = Math.pow(Math.sin(p * Math.PI), 0.9);
        if (fade < 0.05) continue;
        const y = ln.yStart + (ln.yEnd - ln.yStart) * p;
        const dw = (ln.x1 - ln.x0) * (0.78 + 0.22 * Math.sin(p * Math.PI));
        const dh = 22 + 10 * ln.lw;
        const cx = (ln.x0 + ln.x1) * 0.5 + Math.sin(t * 0.55 + ln.ph * 6.2 + i * 2.1) * 20;
        c.globalAlpha = prevAl * fade * (night ? 0.58 * ln.nightDim : 0.88);
        c.drawImage(swell, 0, syOff, 256, 32, cx - dw * 0.5, y - dh * 0.5, dw, dh);
      }
    }
    c.globalAlpha = prevAl;
  }

  // Deterministic static sea data arrays (verified 0 land/cliff/boulder hits across ±drift)
  const RIPPLES = [
    [2090, 338, 15], [2260, 355, 16], [2420, 360, 16], [2550, 380, 17], [110, 342, 15],
    [245, 395, 16], [2180, 336, 15], [2340, 340, 17],
    [2490, 336, 16], [2610, 355, 18], [160, 360, 15], [290, 342, 14],
    [90, 440, 18], [168, 470, 18], [82, 540, 19], [118, 930, 22], [85, 1020, 22],
    [152, 1090, 24], [2580, 470, 20], [2664, 560, 20], [2620, 690, 24], [2655, 810, 22],
    [2676, 945, 18], [2666, 1060, 20], [2655, 1175, 22], [2585, 1395, 24],
    [58, 1236, 18], [270, 1432, 26], [430, 1455, 32], [542, 1446, 26], [740, 1465, 32],
    [920, 1466, 28], [1080, 1462, 34], [1240, 1452, 32], [1390, 1472, 36], [1560, 1448, 34],
    [1730, 1468, 36], [1890, 1438, 30], [2060, 1460, 34], [2230, 1445, 32], [2410, 1458, 34],
    [2585, 1435, 32],
  ];

  function drawSurfAndSea(c, active, time, reducedMotion, view, envImg, envMeta, glow) {
    const m = active.options?.items || {};
    const night = Boolean(active.night);
    const nf = active.nightFraction ?? (night ? 1 : 0);
    const t = reducedMotion ? 0 : time;

    // 0. Counter-drifting seamless painterly caustic/wave texture strictly over open-sea bands
    const tile = ensureWaterTile();
    if (tile) {
      const a1 = night ? 0.16 : 0.34;
      const a2 = night ? 0.11 : 0.22;
      const ox1 = t * 18, oy1 = -t * 11;
      const ox2 = -t * 13, oy2 = -t * 6.5;
      // Strictly open-water rectangles verified against V0_start_leto.webp (0 overlap on NW mountain x>=280,
      // west cliffs y=520..920, SW headland rocks y<1436, SE headland y=950..1090, skyline, cape, and night moon path!)
      const southBands = [
        // Main south open sea with 2-step soft top feather (matches drawSeamlessBackdrop 100% at y=1530)
        [0, 1436, 2720, 18, 0.50],
        [0, 1454, 2720, 76, 1.00],
      ];
      for (const [rx, ry, rw, rh, mul] of southBands) {
        drawWaterTileBand(c, tile, rx, ry, rw, rh, ox1, oy1, a1 * mul, view, 1.15, 0.72);
        drawWaterTileBand(c, tile, rx, ry, rw, rh, ox2, oy2, a2 * mul, view, 0.88, 0.62);
      }
      // Auxiliary pure open-water pockets (single layer to save blit cost!)
      const auxBands = [
        [0,    1380, 165,  56,  0.85], // far SW open water
        [2560, 1380, 160,  56,  0.85], // far SE open water
        [2648, 650,  72,   290, 0.85], // east bay outer water
        [2450, 708,  198,  76,  0.78], // east bay open lagoon (clear of pristav_s4 x<=2438)
        [2642, 1148, 78,   232, 0.85], // SE outer water (clear of cliff foam)
        [2040, 330,  680,  70,  0.85], // NE open sea (east of skyline)
      ];
      if (!night) {
        auxBands.push([0, 330, 265, 52, 0.85]);  // NW open sea strictly west of mountain peak x<275
        auxBands.push([0, 382, 140, 125, 0.85]); // upper west open sea north of NW cliff
      }
      for (const [rx, ry, rw, rh, mul] of auxBands) {
        drawWaterTileBand(c, tile, rx, ry, rw, rh, ox1, oy1, a1 * mul, view, 1.15, 0.72);
      }
    }

    // 0b. Traveling painterly ocean swells gliding smoothly toward the island
    drawTravelingSwells(c, t, night, nf, view);

    // 1. Painterly shoreline-normal-aligned coastal surf (ZERO stroked white bars or rocky smiley arcs)
    const surf = ensureSurfFoamSprite(envImg, envMeta);
    const swell = ensureWaveSwellSprite();
    const beaches = [
      {
        box: [1385, 1378, 440, 62],
        nx: 0, ny: -1, travel: 17, period: 5.4, phase: 0.0, waves: 2, dayAlpha: 0.72, nightAlpha: 0.42,
        stamps: [
          { x: 1085, y: 1384, w: 230, h: 40, ang: -0.04, variant: 1 },
          { x: 1295, y: 1388, w: 245, h: 42, ang: -0.09, variant: 2 },
          { x: 1500, y: 1364, w: 250, h: 42, ang: -0.11, variant: 1 },
          { x: 1700, y: 1358, w: 235, h: 40, ang: 0.03, variant: 2 },
        ],
      },
      {
        box: [556, 1348, 92, 42],
        nx: 0.12, ny: -0.99, travel: 10, period: 5.8, phase: 0.25, waves: 2, dayAlpha: 0.54, nightAlpha: 0.30,
        stamps: [{ x: 556, y: 1348, w: 120, h: 28, ang: 0.12, variant: 1 }],
      },
      {
        box: [248, 958, 72, 72],
        nx: 0.78, ny: -0.62, travel: 9, period: 6.0, phase: 0.55, waves: 2, dayAlpha: 0.50, nightAlpha: 0.28,
        stamps: [{ x: 248, y: 958, w: 96, h: 26, ang: 0.88, variant: 1 }],
      },
    ];
    if ((active.harbourProgress || 0) === 0) {
      beaches.push({
        box: [2168, 798, 72, 62],
        nx: -0.66, ny: 0.75, travel: 8, period: 5.9, phase: 0.72, waves: 2, dayAlpha: 0.48, nightAlpha: 0.26,
        stamps: [{ x: 2168, y: 798, w: 104, h: 26, ang: 0.72, variant: 1, flipY: true }],
      });
    }
    for (const b of beaches) {
      if (inViewBox(view, b.box[0], b.box[1], b.box[2], b.box[3])) {
        drawPainterlyBeach(c, surf, swell, b, t, night);
      }
    }

    // 3. Soft drifting sunlit water sparkles — batched filled tapered ellipses (ZERO stroked arcs!)
    if (!reducedMotion) {
      const ripLo = [];
      const ripHi = [];
      for (let i = 0; i < RIPPLES.length; i++) {
        const [gx, gy, gw] = RIPPLES[i];
        if (!inViewBox(view, gx, gy, gw + 18, 10)) continue;
        const tw = Math.sin(t * (1.2 + (i % 5) * 0.24) + i * 1.73);
        if (tw < 0.08) continue;
        const driftX = Math.sin(t * 0.72 + i) * 14;
        const driftY = Math.cos(t * 0.85 + i * 1.3) * 3.5;
        (tw >= 0.56 ? ripHi : ripLo).push([gx + driftX, gy + driftY, gw * 0.44 * tw]);
      }
      if (ripLo.length || ripHi.length) {
        const groups = [
          [ripLo, night ? "rgba(182, 218, 250, 0.16)" : "rgba(255, 253, 238, 0.22)"],
          [ripHi, night ? "rgba(212, 236, 255, 0.26)" : "rgba(255, 253, 240, 0.34)"],
        ];
        for (const [list, col] of groups) {
          if (!list.length) continue;
          c.fillStyle = col;
          c.beginPath();
          for (const [x, y, hw] of list) {
            c.moveTo(x + hw, y);
            c.ellipse(x, y, hw, 1.0, 0, 0, TAU);
          }
          c.fill();
        }
      }
    }

    // 4. Shimmering sunny glints (day) vs Silvery moonlight path & warm reflections (night) — batched strokes!
    if (nf > 0.25) {
      const mAl = clamp((nf - 0.25) / 0.65, 0, 1);
      c.lineCap = "round";

      // Moonlight path strictly over open western sea aligned directly beneath crescent moon (moonX=156)
      const moonX = 156;
      if (inViewBox(view, moonX, 408, 95, 86)) {
        if (glow) {
          const prevAl = c.globalAlpha;
          c.globalAlpha = 0.20 * mAl;
          c.drawImage(glow, 64, 0, 64, 64, moonX - 38, 332, 76, 154);
          c.globalAlpha = prevAl;
        }
        const mpCore = [];
        const mpMid = [];
        const mpSoft = [];
        for (let i = 0; i < 22; i++) {
          const p = i / 21;
          const ry = 334 + p * 144;
          const wave = Math.sin(time * (1.25 + (i % 4) * 0.28) + i * 1.9);
          const span = (4 + p * 28) * (0.62 + 0.38 * (0.5 + 0.5 * wave));
          const drift = Math.sin(time * (0.78 + (i % 3) * 0.2) + i * 1.37) * (2.5 + p * 7.5);
          const stagger = Math.sin(i * 2.71) * (2 + p * 10);
          const cx0 = moonX + drift + stagger;
          if (wave > 0.32) {
            mpCore.push([cx0, ry, span * 0.72]);
          } else if (i % 2 === 0) {
            mpMid.push([cx0, ry, span]);
          } else {
            mpSoft.push([cx0, ry, span * 1.16]);
          }
        }
        if (mpSoft.length) {
          c.strokeStyle = `rgba(196, 224, 255, ${(mAl * 0.26).toFixed(3)})`;
          c.lineWidth = 2.6;
          c.beginPath();
          for (const [x, y, hw] of mpSoft) { c.moveTo(x - hw, y); c.lineTo(x + hw, y); }
          c.stroke();
        }
        if (mpMid.length) {
          c.strokeStyle = `rgba(218, 236, 255, ${(mAl * 0.38).toFixed(3)})`;
          c.lineWidth = 2.0;
          c.beginPath();
          for (const [x, y, hw] of mpMid) { c.moveTo(x - hw, y); c.lineTo(x + hw, y); }
          c.stroke();
        }
        if (mpCore.length) {
          c.strokeStyle = `rgba(242, 249, 255, ${(mAl * 0.54).toFixed(3)})`;
          c.lineWidth = 1.6;
          c.beginPath();
          for (const [x, y, hw] of mpCore) { c.moveTo(x - hw, y); c.lineTo(x + hw, y); }
          c.stroke();
        }
      }

      // Warm rippling reflection under docked cargo ship lights in harbour (1 batched stroke)
      if (active.harbourProgress >= 7 && inViewBox(view, 2340, 778, 70, 32)) {
        c.strokeStyle = `rgba(255, 208, 122, ${(mAl * 0.36).toFixed(3)})`;
        c.lineWidth = 2.0;
        c.beginPath();
        for (let i = 0; i < 7; i++) {
          const ry = 762 + i * 5;
          const wave = Math.sin(time * 2.2 + i * 1.4) * 5;
          const hw = (18 + (i % 3) * 8) * (0.72 + 0.28 * Math.sin(time * 2.8 + i * 1.9));
          c.moveTo(2340 + wave - hw, ry);
          c.lineTo(2340 + wave + hw, ry);
        }
        c.stroke();
      }

      // Warm rippling reflection under lighthouse (1 batched stroke)
      if (m.plaz && inViewBox(view, 850, 1392, 60, 36)) {
        c.strokeStyle = `rgba(255, 224, 142, ${(mAl * 0.34).toFixed(3)})`;
        c.lineWidth = 2.2;
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const ry = 1368 + i * 6.5;
          const wave = Math.sin(time * 1.9 + i * 1.3) * 6;
          const hw = (14 + i * 2.8) * (0.72 + 0.28 * Math.sin(time * 2.5 + i * 1.7));
          c.moveTo(850 + wave - hw, ry);
          c.lineTo(850 + wave + hw, ry);
        }
        c.stroke();
      }
    } else if (!reducedMotion && inViewBox(view, 1280, 1455, 420, 60)) {
      // Warm sunlit sea path glints on south-central sea during daylight (tapered filled ellipses)
      c.fillStyle = "rgba(255, 248, 214, 0.30)";
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const tw = Math.sin(t * 1.65 + i * 1.4);
        if (tw < 0.2) continue;
        const px = 980 + i * 62 + Math.sin(t * 0.6 + i * 1.9) * 14;
        const py = 1438 + (i % 3) * 18;
        const hw = 16 * tw;
        c.moveTo(px + hw, py);
        c.ellipse(px, py, hw, 1.0, 0, 0, TAU);
      }
      c.fill();
    }

    // 5. Three hand-painted 2K B1 boats cruising strictly in open sea (only once harbour is fully built: 12/12)
    if ((active.harbourProgress || 0) >= 12 && envImg && envMeta?.sprites) {
      const b1Span = 3000;
      const b1x = (((time * 14 + 1320) % b1Span) + b1Span) % b1Span - 140;
      const b1y = 1482 + Math.sin(time * 0.72) * 5.0;
      drawBoat(c, envImg, envMeta, "plachetnica_velka", b1x, b1y, 0.72, 1, Math.sin(time * 1.15) * 0.036, time, nf, view, glow);

      const b2p = 0.5 - 0.5 * Math.cos((time / 42) * TAU);
      const b2dir = Math.sin((time / 42) * TAU) >= 0 ? -1 : 1;
      const b2x = 2640 + Math.sin(time * 0.55) * 12;
      const b2y = 705 + b2p * 195;
      drawBoat(c, envImg, envMeta, "cln_rybarsky", b2x, b2y, 0.58, b2dir, Math.sin(time * 1.3 + 1.1) * 0.032, time, nf, view, glow);

      const b3ang = (time / 48) * TAU;
      const b3p = 0.5 - 0.5 * Math.cos(b3ang + 0.6);
      const b3flip = Math.sin(b3ang + 0.6) >= 0 ? 1 : -1;
      const b3x = 2140 + b3p * 390;
      const b3y = 342 + Math.sin(b3p * Math.PI) * 10;
      drawBoat(c, envImg, envMeta, "plachetnica_mala", b3x, b3y, 0.42, b3flip, Math.sin(time * 1.0 + 2.2) * 0.028, time, nf, view, glow);
    }

  }

  function drawBoat(c, envImg, envMeta, spriteName, x, y, sc, dir, rock, time, nf, view, glow) {
    const sp = envMeta.sprites[spriteName];
    if (!sp) return;
    const [sx, sy, sw, sh, ax, ay] = sp;
    if (!inViewBox(view, x, y - sh * sc * 0.3, sw * sc + 65, sh * sc + 26)) return;

    // 1. Subtle curved V-wake (batched into 1 stroke)
    const wakeLen = 46 * sc + 18;
    const wakeStartX = x - dir * (sw * sc * 0.32);
    const wakeAlpha = nf > 0.5 ? 0.24 : 0.44;
    c.strokeStyle = `rgba(236, 252, 255, ${wakeAlpha.toFixed(3)})`;
    c.lineWidth = 1.6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(wakeStartX, y + 2);
    c.quadraticCurveTo(wakeStartX - dir * (wakeLen * 0.5), y + 3 - (5.5 * sc + 2), wakeStartX - dir * wakeLen, y + 5 - (12 * sc + 3));
    c.moveTo(wakeStartX, y + 2);
    c.quadraticCurveTo(wakeStartX - dir * (wakeLen * 0.5), y + 3 + (5.5 * sc + 2), wakeStartX - dir * wakeLen, y + 5 + (12 * sc + 3));
    c.stroke();

    // 2. Soft water contact shadow under hull
    c.fillStyle = "rgba(8, 36, 48, 0.24)";
    c.beginPath();
    c.ellipse(x, y + 2, sw * sc * 0.40, 5.5 * sc + 2, 0, 0, TAU);
    c.fill();

    // 3. Painted boat sprite (cached night tint avoids slow ctx.filter!)
    const tintedBoat = nf > 0.2 ? ensureTintedBoats(envImg, envMeta, nf) : null;
    c.save();
    c.translate(x, y);
    c.scale(dir, 1);
    c.rotate(rock);
    if (tintedBoat && tintedBoat.slots[spriteName]) {
      const [bx, by, bw, bh] = tintedBoat.slots[spriteName];
      c.drawImage(tintedBoat.canvas, bx, by, bw, bh, -ax * sc, -ay * sc, sw * sc, sh * sc);
    } else {
      c.drawImage(envImg, sx, sy, sw, sh, -ax * sc, -ay * sc, sw * sc, sh * sc);
    }
    c.restore();

    // 4. Warm mast lantern + tiny water reflection using pre-rendered glow sprite (ZERO gradient alloc!)
    if (nf > 0.28 && glow) {
      const lAl = clamp((nf - 0.28) / 0.55, 0, 1);
      const pulse = 0.86 + 0.14 * Math.sin(time * 2.8 + x * 0.02);
      const lx = x + dir * (4 * sc);
      const ly = y - sh * sc * 0.56;
      const lr = 16 * sc + 6;
      const prevAl = c.globalAlpha;
      c.globalAlpha = 0.88 * lAl * pulse;
      c.drawImage(glow, 0, 0, 64, 64, lx - lr, ly - lr, lr * 2, lr * 2);
      c.globalAlpha = 0.44 * lAl * pulse;
      const rr = 14 * sc + 5;
      c.drawImage(glow, 0, 0, 64, 64, lx - rr, y + 6 - 5, rr * 2, 10);
      c.globalAlpha = prevAl;
    }
  }

  function drawCentralFountain(c, time, night, nf, view, envImg, envMeta, glow, festiveNight = false) {
    const fnt = window.MESTO_DATA.fountain || { cx: 1360, cy: 826 };
    const cx = fnt.cx;
    const cy = 829; // Exact lower basin water center on 2K V0 plate
    if (!inViewBox(view, cx, cy - 16, 72, 62)) return;
    const lit = Boolean(festiveNight && nf > 0.2);

    // 1. Night underwater glow strictly inside lower basin (pre-rendered sprite, ZERO c.clip()!)
    if (nf > 0.2 && glow) {
      const gAl = clamp((nf - 0.2) / 0.6, 0, 1);
      const pulse = lit ? (0.88 + 0.12 * Math.sin(time * 2.1)) : 1;
      const prevAl = c.globalAlpha;
      c.globalAlpha = (lit ? 0.78 : 0.48) * gAl * pulse;
      c.drawImage(glow, 64, 0, 64, 64, cx - (lit ? 48 : 38), cy - (lit ? 19 : 15), lit ? 96 : 76, lit ? 38 : 30);
      c.globalAlpha = (lit ? 0.48 : 0.26) * gAl * pulse;
      c.drawImage(glow, 0, 0, 64, 64, cx - (lit ? 36 : 28), cy - (lit ? 15 : 12), lit ? 72 : 56, lit ? 30 : 24);
      c.globalAlpha = prevAl;
    }

    // 2. Mathematically bounded water caustic shimmer inside lower basin (max reach: 18+9=27 < 44 rx, 7+3.5=10.5 < 18 ry!)
    c.strokeStyle = lit ? "rgba(182, 255, 238, 0.42)" : night ? "rgba(182, 240, 255, 0.26)" : "rgba(238, 254, 255, 0.30)";
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const ph = time * 1.15 + i * 1.05;
      const rx = cx + Math.cos(ph * 0.72 + i * 1.7) * 18;
      const ry = cy + Math.sin(ph * 0.92 + i * 1.3) * 7;
      const rw = 6 + 3 * Math.sin(ph * 1.4);
      const rh = rw * 0.35;
      c.moveTo(rx + rw, ry);
      c.ellipse(rx, ry, rw, rh, 0, 0, TAU);
    }
    c.stroke();

    // 3. Concentric expanding ripples strictly inside lower & middle basins (NO c.clip()!)
    c.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const p = (time * 0.56 + i / 3) % 1;
      const al = (1 - p) * (lit ? 0.62 : night ? 0.44 : 0.60);
      c.strokeStyle = lit ? `rgba(218, 255, 244, ${al.toFixed(3)})` : night ? `rgba(188, 236, 255, ${al.toFixed(3)})` : `rgba(255, 255, 255, ${al.toFixed(3)})`;
      c.beginPath();
      c.ellipse(cx, cy + 1, 14 + p * 26, 5.5 + p * 10.5, 0, 0, TAU);
      c.stroke();
    }
    const mp = (time * 0.72) % 1;
    c.strokeStyle = lit ? `rgba(218, 255, 244, ${((1 - mp) * 0.62).toFixed(3)})` : `rgba(244, 254, 255, ${((1 - mp) * (night ? 0.44 : 0.58)).toFixed(3)})`;
    c.lineWidth = 1.3;
    c.beginPath();
    c.ellipse(cx, 810, 5 + mp * 12, 2 + mp * 5, 0, 0, TAU);
    c.stroke();

    // 4. Six cascading overflow streams from middle basin (y=812 -> 830) — batched stroke + foamy crowns!
    c.lineCap = "round";
    const cascadeAngles = [-0.15, 0.35, 0.95, 2.18, 2.79, 3.29];
    const shim = 0.65 + 0.35 * Math.sin(time * 5.2);
    c.strokeStyle = lit ? `rgba(218, 255, 244, ${(shim * 0.76).toFixed(3)})` : `rgba(224, 250, 255, ${(shim * (night ? 0.54 : 0.78)).toFixed(3)})`;
    c.lineWidth = 2.0;
    c.beginPath();
    for (let i = 0; i < cascadeAngles.length; i++) {
      const a = cascadeAngles[i];
      const sx = cx + Math.cos(a) * 18;
      const sy = 812 + Math.sin(a) * 6;
      const ex = cx + Math.cos(a) * 23;
      const ey = 830 + Math.sin(a) * 7.5;
      c.moveTo(sx, sy);
      c.quadraticCurveTo((sx + ex) * 0.5 + Math.cos(a) * 4, sy + 6, ex, ey);
    }
    c.stroke();

    // Cascade foamy crowns & traveling highlights (batched fills)
    c.fillStyle = lit ? `rgba(232, 255, 244, ${(0.78 * shim).toFixed(3)})` : `rgba(248, 254, 255, ${(0.60 * shim).toFixed(3)})`;
    c.beginPath();
    for (let i = 0; i < cascadeAngles.length; i++) {
      const a = cascadeAngles[i];
      const ex = cx + Math.cos(a) * 23;
      const ey = 830 + Math.sin(a) * 7.5;
      const rSp = 2.6 + 1.2 * Math.sin(time * 6.0 + i * 2.1);
      c.moveTo(ex + rSp * 1.4, ey);
      c.ellipse(ex, ey, rSp * 1.4, rSp * 0.65, 0, 0, TAU);
      const sx = cx + Math.cos(a) * 18;
      const sy = 812 + Math.sin(a) * 6;
      const dp = (time * 2.2 + i * 0.29) % 1;
      const gx = sx + (ex - sx) * dp;
      const gy = sy + (ey - sy) * dp * dp;
      c.moveTo(gx + 1.4, gy);
      c.arc(gx, gy, 1.4, 0, TAU);
    }
    c.fill();

    // 5. Six outer parabolic jet arcs shooting inward from lower basin rim toward middle basin — batched!
    c.strokeStyle = lit ? "rgba(218, 255, 244, 0.58)" : night ? "rgba(218, 248, 255, 0.36)" : "rgba(232, 252, 255, 0.54)";
    c.lineWidth = 1.6;
    c.beginPath();
    const beads = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.22;
      const x0 = cx + Math.cos(a) * 39;
      const y0 = cy + Math.sin(a) * 15.5;
      const x1 = cx + Math.cos(a) * 15;
      const y1 = 808 + Math.sin(a) * 6;
      const ctrlX = (x0 + x1) * 0.5 + Math.cos(a) * 2;
      const ctrlY = Math.min(y0, y1) - 18 - (i % 2) * 2;
      c.moveTo(x0, y0);
      c.quadraticCurveTo(ctrlX, ctrlY, x1, y1);
      for (let d = 0; d < 2; d++) {
        const u = (time * 1.65 + i * 0.19 + d * 0.5) % 1;
        const mu = 1 - u;
        beads.push([
          mu * mu * x0 + 2 * mu * u * ctrlX + u * u * x1,
          mu * mu * y0 + 2 * mu * u * ctrlY + u * u * y1,
          1.25 + (1 - u) * 0.5,
        ]);
      }
    }
    c.stroke();
    c.fillStyle = lit ? "rgba(244, 255, 240, 0.90)" : night ? "rgba(255, 255, 255, 0.72)" : "rgba(255, 255, 255, 0.92)";
    c.beginPath();
    for (const [bx, by, br] of beads) {
      c.moveTo(bx + br, by);
      c.arc(bx, by, br, 0, TAU);
    }
    c.fill();

    // 6. Main central geyser plume (painted fontana_vejar + crisp core + falling droplets)
    const pulseH = 1 + 0.09 * Math.sin(time * 4.4);
    const spPlume = envMeta?.sprites?.fontana_vejar;
    if (envImg && spPlume) {
      const [sx, sy, sw, sh, ax, ay] = spPlume;
      const drawH = 30 * pulseH;
      const drawW = drawH * (sw / sh);
      const prevAl = c.globalAlpha;
      c.globalAlpha = lit ? 0.92 : night ? 0.74 : 0.90;
      c.drawImage(envImg, sx, sy, sw, sh, cx - drawW * (ax / sw), 792 - drawH * (ay / sh), drawW, drawH);
      c.globalAlpha = prevAl;
    }
    // Pre-rendered glow mist around geyser (no per-frame gradient!)
    if (glow) {
      const prevAl = c.globalAlpha;
      if (nf >= 0.25) {
        c.globalAlpha = (lit ? 0.62 : 0.42) * nf;
        c.drawImage(glow, 0, 0, 64, 64, cx - (lit ? 32 : 26), lit ? 752 : 758, lit ? 64 : 52, lit ? 64 : 52);
        c.globalAlpha = (lit ? 0.50 : 0.28) * nf;
        c.drawImage(glow, 64, 0, 64, 64, cx - (lit ? 26 : 20), lit ? 758 : 764, lit ? 52 : 40, lit ? 52 : 40);
      } else {
        c.globalAlpha = 0.30;
        c.drawImage(glow, 64, 0, 64, 64, cx - 18, 764, 36, 36);
      }
      c.globalAlpha = prevAl;
    }
    c.fillStyle = lit ? "rgba(232, 255, 246, 0.94)" : "rgba(255, 255, 255, 0.88)";
    c.beginPath();
    c.ellipse(cx, 779, 3.4, 12.0 * pulseH, 0, 0, TAU);
    c.fill();

    c.fillStyle = lit ? "rgba(218, 255, 244, 0.90)" : night ? "rgba(244, 253, 255, 0.68)" : "rgba(248, 254, 255, 0.90)";
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const ph = (time * 1.95 + i * 0.27) % 1;
      const dx = Math.sin(i * 2.1) * 16 * ph;
      const dy = -26 * Math.sin(ph * Math.PI) * pulseH;
      const r = 1.2 + (1 - ph) * 0.85;
      c.moveTo(cx + dx + r, 789 + dy);
      c.arc(cx + dx, 789 + dy, r, 0, TAU);
    }
    c.fill();

    // Subtle sunny rainbow mist arc over central geyser
    if (nf < 0.25) {
      c.lineWidth = 1.8;
      c.strokeStyle = "rgba(255, 214, 128, 0.20)";
      c.beginPath();
      c.arc(cx + 2, 784, 17, Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
      c.strokeStyle = "rgba(148, 224, 255, 0.18)";
      c.beginPath();
      c.arc(cx + 2, 784, 15, Math.PI * 1.12, Math.PI * 1.88);
      c.stroke();
    }
  }

  function drawGardenFountainAndPonds(c, active, time, night, view, animals) {
    const m = active.options?.items || {};
    if (m.fontana && window.MESTO_DATA.shop?.fontana) {
      const sf = window.MESTO_DATA.shop.fontana;
      const sx = sf.x + sf.w * 0.5;
      const sy = sf.y + sf.h * 0.44;
      if (inViewBox(view, sx, sy, 32, 26)) {
        const rp = (time * 0.85) % 1;
        c.strokeStyle = `rgba(232, 252, 255, ${((1 - rp) * (night ? 0.36 : 0.58)).toFixed(3)})`;
        c.lineWidth = 1.2;
        c.beginPath();
        c.ellipse(sx, sy + 2, 4 + rp * 11, 1.8 + rp * 4.5, 0, 0, TAU);
        c.stroke();
        c.fillStyle = "rgba(244, 253, 255, 0.84)";
        c.beginPath();
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * TAU + 0.4;
          const x1 = sx + Math.cos(ang) * 9;
          const y1 = sy + 2 + Math.sin(ang) * 4;
          const u = (time * 1.9 + i * 0.25) % 1;
          const bx = sx + (x1 - sx) * u;
          const by = sy - 7 * Math.sin(u * Math.PI) + (y1 - sy) * u;
          c.moveTo(bx + 1.15, by);
          c.arc(bx, by, 1.15, 0, TAU);
        }
        c.fill();
      }
    }

    if (typeof MestoZvieratka !== "undefined" && MestoZvieratka.PONDS) {
      const p1 = active.parks?.P1 || 0;
      const h18 = active.levels?.["18"] || 0;
      const activePonds = [];
      if (p1 === 4) activePonds.push(MestoZvieratka.PONDS.P1_L4_a, MestoZvieratka.PONDS.P1_L4_b);
      else if (p1 >= 5) activePonds.push(MestoZvieratka.PONDS.P1_L5_a, MestoZvieratka.PONDS.P1_L5_b);
      if (h18 > 0) {
        activePonds.push(h18 >= 5 ? MestoZvieratka.PONDS.H18_L5 : h18 === 4 ? MestoZvieratka.PONDS.H18_L4 : MestoZvieratka.PONDS.H18_low);
      }
      if (activePonds.length) {
        c.strokeStyle = "rgba(225, 250, 255, 0.36)";
        c.lineWidth = 1.0;
        c.beginPath();
        let any = false;
        for (let i = 0; i < activePonds.length; i++) {
          const pd = activePonds[i];
          if (!pd || !inViewBox(view, pd.cx, pd.cy, pd.rx + 8, pd.ry + 8)) continue;
          const ex = pd.cx + Math.sin(time * 0.8 + i) * 2.5;
          c.moveTo(ex + pd.rx * 0.62, pd.cy);
          c.ellipse(ex, pd.cy, pd.rx * 0.62, pd.ry * 0.56, 0, 0, TAU);
          any = true;
        }
        if (any) c.stroke();
      }
    }

    if (animals && animals.length) {
      c.strokeStyle = "rgba(240, 252, 255, 0.42)";
      c.lineWidth = 1.0;
      c.beginPath();
      let any = false;
      for (const an of animals) {
        if (!an.water || !inViewBox(view, an.x, an.y, 18, 12)) continue;
        const dir = an.flip ? -1 : 1;
        const rp = (time * 0.85 + an.x * 0.05) % 1;
        const rx = 5 + rp * 6;
        c.moveTo(an.x - dir * 3 + rx, an.y + 1);
        c.ellipse(an.x - dir * 3, an.y + 1, rx, 2 + rp * 2.4, 0, 0, TAU);
        any = true;
      }
      if (any) c.stroke();
    }
  }

  const isModalCovered = () =>
    Boolean(globalThis.document?.querySelector?.("#mesto-dialog[open], #rodic-dialog[open], #napoveda[open], #profil-dialog[open]"));

  function drawUnderActors(c, active, time, reducedMotion, view, envImg, envMeta, animals) {
    if (envImg && envMeta) { cachedEnvImg = envImg; cachedEnvMeta = envMeta; }
    const eImg = envImg || cachedEnvImg;
    const eMeta = envMeta || cachedEnvMeta;
    const night = Boolean(active.night);
    const nf = active.nightFraction ?? (night ? 1 : 0);
    const glow = ensureGlowSprite();
    if (isModalCovered()) {
      // Keep night caches allocated & honestly reported in bitmapMetrics(), while pausing hidden background draws
      if ((active.harbourProgress || 0) >= 12 && eImg && eMeta?.sprites && nf > 0.2) ensureTintedBoats(eImg, eMeta, nf);
      return;
    }
    c.save();
    c.imageSmoothingQuality = "low";
    drawSurfAndSea(c, active, time, reducedMotion, view, eImg, eMeta, glow);
    drawCentralFountain(c, time, night, nf, view, eImg, eMeta, glow, Boolean(active.festiveNight));
    drawGardenFountainAndPonds(c, active, time, night, view, animals);
    c.restore();
  }

  // Soft drifting cloud shadows over meadows, roofs & sea — skipped at night (nf >= 0.55) to save fillrate!
  function drawCloudShadows(c, active, time, reducedMotion, view, weather) {
    const nf = active.nightFraction ?? (active.night ? 1 : 0);
    if (reducedMotion || nf >= 0.55 || isModalCovered()) return;
    const scale = view?.scale || 0.5;
    const zoomFade = clamp((1.22 - scale) / 0.45, 0, 1);
    if (zoomFade <= 0.02) return;
    const alphaBase = (0.085 - 0.065 * nf) * zoomFade * (weather?.shadowMul ?? 1);
    if (alphaBase <= 0.006) return;

    const sh = ensureShadowSprite();
    const spanW = 3400;
    const tracks = [
      { ox: 320, y0: 560, vx: 13.5, vy: 2.6, sx: 2.0, sy: 1.25 },
      { ox: 1340, y0: 780, vx: 16.0, vy: 3.0, sx: 2.2, sy: 1.38 },
      { ox: 2290, y0: 660, vx: 12.2, vy: 2.4, sx: 1.9, sy: 1.20 },
    ];
    c.save();
    c.imageSmoothingQuality = "low";
    c.globalAlpha = clamp(alphaBase, 0, 0.22);
    for (const tr of tracks) {
      const px = (((tr.ox + time * tr.vx) % spanW) + spanW) % spanW - 340;
      const py = tr.y0 + Math.sin(time * 0.06 + tr.ox * 0.01) * 38 + ((time * tr.vy) % 56) - 28;
      const dw = sh.width * tr.sx;
      const dh = sh.height * tr.sy;
      if (!inViewBox(view, px, py, dw * 0.5, dh * 0.5)) continue;
      c.drawImage(sh, px - dw * 0.5, py - dh * 0.5, dw, dh);
    }
    c.restore();
  }

  // 5 layered parallax painted B1 sky clouds + 1 soft daytime edge wisp + 2 extra cloudy-weather clouds (axis-aligned SIMD blits)
  function drawSkyClouds(c, active, time, reducedMotion, view, envImg, envMeta, weather) {
    if (envImg && envMeta) { cachedEnvImg = envImg; cachedEnvMeta = envMeta; }
    if (!envImg || !envMeta?.sprites?.mrak_1) return;
    const nf = active.nightFraction ?? (active.night ? 1 : 0);
    const overcast = weather?.overcast || 0;
    const tinted = (nf > 0.15 || overcast > 0.15) ? ensureTintedClouds(envImg, envMeta, nf, overcast) : null;
    if (isModalCovered()) return;
    const zoomScale = view?.scale || 0.5;
    const edgeZoomFade = clamp(1.35 - zoomScale, 0.10, 1.0);
    const spanW = 3300;

    const skyClouds = [
      // Back distant layer (2 smaller, slower)
      { name: "mrak_2", ox: 240, y: 68, sc: 0.66, spd: 9.0, al: 0.72 },
      { name: "mrak_4", ox: 1580, y: 80, sc: 0.72, spd: 10.5, al: 0.74 },
      // Front fluffy cumulus layer (3 larger, closer)
      { name: "mrak_1", ox: 690, y: 126, sc: 0.96, spd: 16.0, al: 0.88 },
      { name: "mrak_3", ox: 1920, y: 112, sc: 0.90, spd: 18.2, al: 0.86 },
      { name: "mrak_2", ox: 2860, y: 144, sc: 0.96, spd: 15.0, al: 0.84 },
    ];
    if (!reducedMotion && nf < 0.55) {
      skyClouds.push({ name: "mrak_4", ox: 480, y: 270, sc: 0.80, spd: 20.5, al: 0.34 * edgeZoomFade });
    }
    const extraCloud = clamp(((weather?.cloudy || 0) - 0.25) / 0.55, 0, 1);
    if (extraCloud > 0.02) {
      skyClouds.push({ name: "mrak_3", ox: 1180, y: 98, sc: 0.94, spd: 13.8, al: 0.82 * extraCloud });
      skyClouds.push({ name: "mrak_1", ox: 2380, y: 92, sc: 0.88, spd: 14.5, al: 0.78 * extraCloud });
    }

    c.save();
    c.imageSmoothingQuality = "low";
    for (const cl of skyClouds) {
      const sp = envMeta.sprites[cl.name];
      if (!sp) continue;
      const [sx, sy, sw, sh, ax, ay] = sp;
      const drawW = sw * cl.sc;
      const drawH = sh * cl.sc;
      const px = (((cl.ox + time * cl.spd) % spanW) + spanW) % spanW - 290;
      if (!inViewBox(view, px, cl.y, drawW * 0.55, drawH * 0.65)) continue;
      const edgeFade = clamp(Math.min((px + 290) / 140, (WORLD_W + 290 - px) / 140), 0, 1);
      const al = cl.al * edgeFade;
      if (al < 0.02) continue;

      const dx = px - drawW * (ax / sw);
      const dy = cl.y - drawH * (ay / sh);
      c.globalAlpha = al;
      if (tinted && tinted.slots[cl.name]) {
        const [tx, ty, tw, th] = tinted.slots[cl.name];
        c.drawImage(tinted.canvas, tx, ty, tw, th, dx, dy, drawW, drawH);
      } else {
        c.drawImage(envImg, sx, sy, sw, sh, dx, dy, drawW, drawH);
      }
    }
    c.restore();
  }

  function rgb(arr, a = 1) {
    return a >= 0.999 ? `rgb(${arr[0]}, ${arr[1]}, ${arr[2]})` : `rgba(${arr[0]}, ${arr[1]}, ${arr[2]}, ${a.toFixed(3)})`;
  }

  function fallbackPalette(night, season) {
    if (night) {
      return {
        skyL: [28, 48, 82], skyC: [22, 42, 74], skyR: [24, 44, 78], skyMid: [18, 34, 62], skyZenith: [11, 23, 46],
        skyHorizL: [28, 52, 86], skyHorizR: [26, 48, 82], seaHorizL: [18, 44, 72], seaHorizR: [16, 40, 68],
        seaL: [10, 36, 56], seaC: [16, 54, 68], seaR: [8, 32, 54], seaDeep: [8, 22, 42],
      };
    }
    if (season === "zima") {
      return {
        skyL: [213, 229, 238], skyC: [142, 185, 221], skyR: [160, 192, 219], skyMid: [134, 178, 216], skyZenith: [118, 166, 206],
        skyHorizL: [204, 224, 238], skyHorizR: [166, 196, 222], seaHorizL: [98, 152, 186], seaHorizR: [62, 126, 168],
        seaL: [35, 92, 106], seaC: [64, 131, 125], seaR: [13, 87, 104], seaDeep: [16, 76, 98],
      };
    }
    if (season === "jesen") {
      return {
        skyL: [233, 225, 203], skyC: [152, 182, 195], skyR: [173, 186, 185], skyMid: [143, 173, 189], skyZenith: [126, 156, 178],
        skyHorizL: [222, 218, 206], skyHorizR: [174, 186, 190], seaHorizL: [98, 154, 178], seaHorizR: [58, 124, 158],
        seaL: [18, 102, 111], seaC: [46, 146, 130], seaR: [2, 98, 113], seaDeep: [8, 82, 102],
      };
    }
    return {
      skyL: [197, 223, 235], skyC: [108, 177, 226], skyR: [140, 186, 221], skyMid: [92, 163, 218], skyZenith: [62, 138, 204],
      skyHorizL: [192, 224, 240], skyHorizR: [144, 194, 228], seaHorizL: [92, 166, 206], seaHorizR: [48, 134, 184],
      seaL: [16, 107, 118], seaC: [42, 151, 138], seaR: [3, 103, 122], seaDeep: [6, 86, 110],
    };
  }

  // Build 4 small cached feathered edge textures once per map/season/night state (total 0.62 MiB, tracked in bitmapMetrics)
  function ensureEdgeTextures(active, p, nf) {
    if (!active?.scene) return false;
    const key = `${active.mapKey || ""}:${active.season || "leto"}:${Math.round(nf * 20)}`;
    if (edgeKey === key && edgeSkyCanvas && edgeSeaCanvas && edgeLeftCanvas && edgeRightCanvas) return true;

    const mk = (old, w, h) => {
      const cv = old || document.createElement("canvas");
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      return cv;
    };
    edgeSkyCanvas = mk(edgeSkyCanvas, 512, 128);
    edgeSeaCanvas = mk(edgeSeaCanvas, 512, 128);
    edgeLeftCanvas = mk(edgeLeftCanvas, 64, 256);
    edgeRightCanvas = mk(edgeRightCanvas, 64, 256);

    const blur = document.createElement("canvas");
    const tmp = document.createElement("canvas");

    // 1. edgeSkyCanvas (512x128; bottom y=128 touches seam b.top; pure smooth sky gradient + 22px native-aspect feather)
    {
      const g = edgeSkyCanvas.getContext("2d");
      g.clearRect(0, 0, 512, 128);
      const sg = g.createLinearGradient(0, 0, 0, 128);
      sg.addColorStop(0.0, rgb(p.skyZenith));
      sg.addColorStop(0.55, rgb(p.skyMid));
      sg.addColorStop(1.0, rgb(p.skyC));
      g.fillStyle = sg;
      g.fillRect(0, 0, 512, 128);

      tmp.width = 512; tmp.height = 22;
      const tg = tmp.getContext("2d");
      tg.clearRect(0, 0, 512, 22);
      tg.save();
      tg.translate(0, 22);
      tg.scale(1, -1);
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = "high";
      tg.drawImage(active.scene, 0, 0, 2720, 110, 0, 0, 512, 22);
      tg.restore();
      tg.globalCompositeOperation = "destination-in";
      const mg = tg.createLinearGradient(0, 0, 0, 22);
      mg.addColorStop(0.0, "rgba(0,0,0,0)");
      mg.addColorStop(0.32, "rgba(0,0,0,0.24)");
      mg.addColorStop(0.68, "rgba(0,0,0,0.72)");
      mg.addColorStop(1.0, "rgba(0,0,0,1)");
      tg.fillStyle = mg;
      tg.fillRect(0, 0, 512, 22);
      tg.globalCompositeOperation = "source-over";
      g.drawImage(tmp, 0, 106);
    }

    // 2. edgeSeaCanvas (512x128; top y=0 touches seam b.bottom; smooth sea gradient + soft painterly blotches + 18px native-aspect feather)
    {
      const g = edgeSeaCanvas.getContext("2d");
      g.clearRect(0, 0, 512, 128);
      const seaH = g.createLinearGradient(0, 0, 512, 0);
      seaH.addColorStop(0.0, rgb(p.seaL));
      seaH.addColorStop(0.5, rgb(p.seaC));
      seaH.addColorStop(1.0, rgb(p.seaR));
      g.fillStyle = seaH;
      g.fillRect(0, 0, 512, 128);

      const dg = g.createLinearGradient(0, 0, 0, 128);
      dg.addColorStop(0.0, rgb(p.seaDeep, 0));
      dg.addColorStop(0.45, rgb(p.seaDeep, 0.28));
      dg.addColorStop(1.0, rgb(p.seaDeep, nf > 0.4 ? 0.62 : 0.56));
      g.fillStyle = dg;
      g.fillRect(0, 0, 512, 128);

      // 26 very subtle deterministic painterly water color patches (zero full-width stripes)
      for (let i = 0; i < 26; i++) {
        const rx = 22 + ((i * 19 + 7) % 31);
        const ry = 2.5 + ((i * 7 + 3) % 26) / 10;
        const cx = ((i * 113 + 29) % 480) + 16;
        const cy = 20 + ((i * 47 + 11) % 102);
        g.fillStyle = i % 2 === 0
          ? (nf > 0.45 ? "rgba(116, 178, 214, 0.045)" : "rgba(140, 232, 236, 0.045)")
          : rgb(p.seaDeep, 0.055);
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
        g.fill();
      }

      tmp.width = 512; tmp.height = 18;
      const tg = tmp.getContext("2d");
      tg.clearRect(0, 0, 512, 18);
      tg.save();
      tg.translate(0, 18);
      tg.scale(1, -1);
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = "high";
      tg.drawImage(active.scene, 0, 1468, 2720, 62, 0, 0, 512, 18);
      tg.restore();
      tg.globalCompositeOperation = "destination-in";
      const mg = tg.createLinearGradient(0, 0, 0, 18);
      mg.addColorStop(0.0, "rgba(0,0,0,1)");
      mg.addColorStop(0.30, "rgba(0,0,0,0.72)");
      mg.addColorStop(0.68, "rgba(0,0,0,0.22)");
      mg.addColorStop(1.0, "rgba(0,0,0,0)");
      tg.fillStyle = mg;
      tg.fillRect(0, 0, 512, 18);
      tg.globalCompositeOperation = "source-over";
      g.drawImage(tmp, 0, 0);
    }

    // 3. edgeLeftCanvas (64x256; right edge x=64 touches b.left)
    {
      const g = edgeLeftCanvas.getContext("2d");
      g.clearRect(0, 0, 64, 256);
      blur.width = 4; blur.height = 128;
      const bg = blur.getContext("2d");
      bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = "high";
      bg.drawImage(active.scene, 0, 0, 6, 1530, 0, 0, 4, 128);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      g.drawImage(blur, 0, 0, 64, 256);

      tmp.width = 64; tmp.height = 256;
      const tg = tmp.getContext("2d");
      tg.clearRect(0, 0, 64, 256);
      tg.save();
      tg.translate(64, 0);
      tg.scale(-1, 1);
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = "high";
      tg.drawImage(active.scene, 0, 0, 36, 1530, 0, 0, 64, 256);
      tg.restore();
      tg.globalCompositeOperation = "destination-in";
      const mg = tg.createLinearGradient(0, 0, 64, 0);
      mg.addColorStop(0.0, "rgba(0,0,0,0)");
      mg.addColorStop(0.55, "rgba(0,0,0,0.35)");
      mg.addColorStop(1.0, "rgba(0,0,0,1)");
      tg.fillStyle = mg;
      tg.fillRect(0, 0, 64, 256);
      tg.globalCompositeOperation = "source-over";
      g.drawImage(tmp, 0, 0);
    }

    // 4. edgeRightCanvas (64x256; left edge x=0 touches b.right)
    {
      const g = edgeRightCanvas.getContext("2d");
      g.clearRect(0, 0, 64, 256);
      blur.width = 4; blur.height = 128;
      const bg = blur.getContext("2d");
      bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = "high";
      bg.drawImage(active.scene, 2714, 0, 6, 1530, 0, 0, 4, 128);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      g.drawImage(blur, 0, 0, 64, 256);

      tmp.width = 64; tmp.height = 256;
      const tg = tmp.getContext("2d");
      tg.clearRect(0, 0, 64, 256);
      tg.save();
      tg.translate(64, 0);
      tg.scale(-1, 1);
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = "high";
      tg.drawImage(active.scene, 2684, 0, 36, 1530, 0, 0, 64, 256);
      tg.restore();
      tg.globalCompositeOperation = "destination-in";
      const mg = tg.createLinearGradient(0, 0, 64, 0);
      mg.addColorStop(0.0, "rgba(0,0,0,1)");
      mg.addColorStop(0.45, "rgba(0,0,0,0.35)");
      mg.addColorStop(1.0, "rgba(0,0,0,0)");
      tg.fillStyle = mg;
      tg.fillRect(0, 0, 64, 256);
      tg.globalCompositeOperation = "source-over";
      g.drawImage(tmp, 0, 0);
    }

    blur.width = 1; blur.height = 1;
    tmp.width = 1; tmp.height = 1;
    edgeKey = key;
    return true;
  }

  // Seamless painted sky (top), turquoise sea (bottom) & horizon-aligned margins (left/right) around the 2K plate
  function drawSeamlessBackdrop(c, active, b, time, reducedMotion, weather) {
    const nf = active.nightFraction ?? (active.night ? 1 : 0);
    const p = active.edgePalette || fallbackPalette(Boolean(active.night), active.season || "leto");
    const t = reducedMotion ? 0 : time;
    const hasTex = ensureEdgeTextures(active, p, nf);

    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "medium";

    // A. Base full-surface sky-to-sea fill (covers corners smoothly)
    const baseG = c.createLinearGradient(0, 0, 0, b.ch);
    baseG.addColorStop(0, rgb(p.skyZenith));
    baseG.addColorStop(clamp(b.top / Math.max(1, b.ch), 0.01, 0.96), rgb(p.skyC));
    baseG.addColorStop(clamp(b.bottom / Math.max(1, b.ch), 0.02, 0.98), rgb(p.seaC));
    baseG.addColorStop(1, rgb(p.seaDeep));
    c.fillStyle = baseG;
    c.fillRect(0, 0, b.cw, b.ch);

    // B. Extended painted sky above the top edge of the 2K plate
    if (b.top > 0.5 && hasTex && b.sw > 0) {
      c.drawImage(edgeSkyCanvas, (b.sx / 2720) * 512, 0, (b.sw / 2720) * 512, 128, b.dx, 0, b.dw, b.top + 0.6);

      // 24 scattered twinkling stars across extended night sky (anti-collinear, clear of topSeam)
      if (nf >= 0.35 && !b.modalCovered && b.top > 14) {
        const sAl = clamp((nf - 0.35) / 0.45, 0, 1);
        const usableW = Math.max(10, b.cw - 20);
        const usableH = Math.max(6, b.top - 16);
        const tints = ["224, 240, 255", "255, 246, 224", "242, 248, 255"];
        const extStars = [
          [0.3825, 0.6461, 1.44, 0.73, 2.15, 1.51, 0], [0.8789, 0.8319, 0.97, 0.83, 1.10, 0.44, 0],
          [0.1985, 0.3945, 1.31, 0.50, 1.51, 1.61, 1], [0.6654, 0.2614, 0.78, 0.78, 1.04, 5.29, 0],
          [0.2202, 0.7694, 1.02, 0.72, 1.06, 2.64, 2], [0.5319, 0.5312, 0.99, 0.83, 1.29, 0.70, 1],
          [0.5788, 0.7734, 0.75, 0.82, 1.25, 1.51, 0], [0.3527, 0.3142, 0.77, 0.77, 1.32, 1.40, 2],
          [0.2250, 0.1303, 0.80, 0.88, 1.42, 6.10, 1], [0.5337, 0.2738, 0.85, 0.50, 2.06, 2.36, 1],
          [0.0550, 0.8173, 0.84, 0.83, 1.09, 5.17, 0], [0.1370, 0.6651, 1.11, 0.68, 1.72, 3.97, 0],
          [0.4238, 0.0951, 0.80, 0.74, 1.84, 6.25, 0], [0.8118, 0.6610, 1.44, 0.69, 2.39, 5.09, 1],
          [0.4317, 0.8276, 1.19, 0.54, 1.46, 3.31, 0], [0.0825, 0.1158, 0.85, 0.68, 1.33, 0.18, 0],
          [0.0499, 0.5331, 1.23, 0.83, 1.09, 0.58, 1], [0.2924, 0.5904, 0.78, 0.62, 1.58, 5.47, 0],
          [0.9241, 0.4927, 1.28, 0.62, 1.15, 2.75, 2], [0.3117, 0.0821, 0.90, 0.78, 1.42, 4.38, 0],
          [0.6801, 0.8884, 0.89, 0.45, 1.60, 2.96, 2], [0.1399, 0.8844, 1.13, 0.58, 1.09, 6.21, 0],
          [0.4529, 0.3624, 1.36, 0.64, 1.48, 0.33, 0], [0.6056, 0.4168, 0.75, 0.75, 1.24, 5.95, 1],
        ];
        for (let i = 0; i < extStars.length; i++) {
          const [nx, ny, r, br, spd, ph, tint] = extStars[i];
          const sx = 10 + nx * usableW;
          const sy = 6 + ny * usableH;
          const tw = 0.52 + 0.48 * Math.sin(t * spd + ph);
          const botFade = ny > 0.8 ? 0.75 : 1.0;
          c.fillStyle = `rgba(${tints[tint]}, ${(sAl * br * tw * botFade * 0.82).toFixed(3)})`;
          c.beginPath();
          c.arc(sx, sy, r, 0, TAU);
          c.fill();
        }
      }
    }

    // C. Extended turquoise sea below the bottom edge of the 2K plate (world-aligned moving water tile + soft swells + sparkles)
    if (b.bottom < b.ch - 0.5 && hasTex && b.sw > 0) {
      const extH = b.ch - b.bottom;
      const isNight = nf > 0.45;
      c.drawImage(edgeSeaCanvas, (b.sx / 2720) * 512, 0, (b.sw / 2720) * 512, 128, b.dx, b.bottom - 0.5, b.dw, extH + 1);

      if (!b.modalCovered && extH > 0.5) {
        c.imageSmoothingQuality = "low";
        // World-aligned counter-drifting watercolor caustic tile (zero phase step across b.bottom seam!)
        const tile = ensureWaterTile();
        if (tile && b.s > 0.05) {
          const a1 = isNight ? 0.16 : 0.34;
          const a2 = isNight ? 0.11 : 0.22;
          drawWaterTileBand(c, tile, 0, b.bottom, b.cw, extH, b.left + t * 18 * b.s, b.top - t * 11 * b.s, a1, null, 1.15 * b.s, 0.72 * b.s);
          drawWaterTileBand(c, tile, 0, b.bottom, b.cw, extH, b.left - t * 13 * b.s, b.top - t * 6.5 * b.s, a2, null, 0.88 * b.s, 0.62 * b.s);
        }

        // 4 well-spaced lanes (8 soft painterly swells) rising from bottom edge & fading before b.bottom seam
        const swell = extH > 32 ? ensureWaveSwellSprite() : null;
        if (swell) {
          const yStart = b.ch - 8;
          const yEnd = b.bottom + Math.min(20, extH * 0.22);
          const syOff = isNight ? 32 : 0;
          const lanesX = [0.22, 0.74, 0.42, 0.84];
          const prevAl = c.globalAlpha;
          for (let i = 0; i < lanesX.length; i++) {
            const period = 5.2 + (i % 3) * 0.4;
            const laneX = b.cw * lanesX[i];
            const baseW = b.cw * (0.36 + (i % 2) * 0.08);
            for (let k = 0; k < 2; k++) {
              const p = (((t / period) + k * 0.5 + i * 0.21) % 1 + 1) % 1;
              const fade = Math.pow(Math.sin(p * Math.PI), 0.9);
              if (fade < 0.05) continue;
              const sy = yStart + (yEnd - yStart) * p;
              const cx = laneX + Math.sin(t * 0.52 + i * 1.9 + k * 2.4) * 16;
              const dw = baseW * (0.78 + 0.22 * Math.sin(p * Math.PI));
              const dh = 22 + (1 - p) * 12;
              c.globalAlpha = prevAl * fade * (isNight ? 0.46 : 0.72);
              c.drawImage(swell, 0, syOff, 256, 32, cx - dw * 0.5, sy - dh * 0.5, dw, dh);
            }
          }
          c.globalAlpha = prevAl;
        }

        // 18 delicate sunlit water sparkles matching island RIPPLES style (batched filled tapered ellipses!)
        if (extH > 18) {
          const lo = [];
          const hi = [];
          for (let i = 0; i < 18; i++) {
            const f = ((i * 19 + 7) % 18) / 18 + 0.02;
            const row = ((i * 7 + 3) % 13) / 13;
            const gy = b.bottom + 10 + row * Math.max(8, extH - 18) + Math.cos(t * 0.8 + i * 1.4) * 2.2;
            const gx = ((f * b.cw + Math.sin(t * 0.68 + i * 1.9) * (10 + row * 12)) + b.cw) % b.cw;
            const tw = 0.5 + 0.5 * Math.sin(t * (1.25 + (i % 4) * 0.26) + i * 2.3);
            const hw = (4.5 + row * 8.5) * (0.64 + 0.44 * tw);
            (tw > 0.60 ? hi : lo).push([gx, gy, hw]);
          }
          const groups = [
            [lo, isNight ? "rgba(182, 218, 246, 0.14)" : "rgba(232, 253, 255, 0.18)"],
            [hi, isNight ? "rgba(212, 236, 255, 0.22)" : "rgba(250, 255, 255, 0.28)"],
          ];
          for (const [list, col] of groups) {
            if (!list.length) continue;
            c.fillStyle = col;
            c.beginPath();
            for (const [x, y, hw] of list) {
              c.moveTo(x + hw, y);
              c.ellipse(x, y, hw, 0.85, 0, 0, TAU);
            }
            c.fill();
          }
        }
      }
    }

    // D. Left & right seamless sky/sea margins (landscape / wide screens)
    const hy = clamp(b.top + 314 * b.s, 0, b.ch);
    if (hasTex && b.sh > 0) {
      if (b.left > 0.5) {
        c.drawImage(edgeLeftCanvas, 0, (b.sy / 1530) * 256, 64, (b.sh / 1530) * 256, 0, b.dy, b.left + 0.6, b.dh);
        if (!b.modalCovered && b.ch - hy > 20) {
          c.fillStyle = nf > 0.45 ? "rgba(192, 226, 252, 0.18)" : "rgba(238, 253, 255, 0.24)";
          c.beginPath();
          for (let i = 0; i < 6; i++) {
            const rf = (i + 0.5) / 6.2;
            const wy = hy + 14 + rf * Math.max(10, b.ch - hy - 22) + Math.cos(t * 0.72 + i * 1.4) * 2.0;
            const wx0 = b.left * (0.20 + ((i * 37) % 55) / 100);
            const drift = Math.sin(t * 0.70 + i * 2.1) * 10;
            const hw = 6.0 + rf * 9.0;
            c.moveTo(wx0 + drift + hw, wy);
            c.ellipse(wx0 + drift, wy, hw, 0.85, 0, 0, TAU);
          }
          c.fill();
        }
      }
      if (b.right < b.cw - 0.5) {
        const marginW = b.cw - b.right;
        c.drawImage(edgeRightCanvas, 0, (b.sy / 1530) * 256, 64, (b.sh / 1530) * 256, b.right - 0.6, b.dy, marginW + 0.6, b.dh);
        if (!b.modalCovered && b.ch - hy > 20) {
          c.fillStyle = nf > 0.45 ? "rgba(192, 226, 252, 0.18)" : "rgba(238, 253, 255, 0.24)";
          c.beginPath();
          for (let i = 0; i < 6; i++) {
            const rf = (i + 0.5) / 6.2;
            const wy = hy + 14 + rf * Math.max(10, b.ch - hy - 22) + Math.cos(t * 0.72 + i * 1.4 + 1.1) * 2.0;
            const wx0 = b.right + marginW * (0.20 + ((i * 37) % 55) / 100);
            const drift = Math.sin(t * 0.70 + i * 2.1 + 1.3) * 10;
            const hw = 6.0 + rf * 9.0;
            c.moveTo(wx0 + drift + hw, wy);
            c.ellipse(wx0 + drift, wy, hw, 0.85, 0, 0, TAU);
          }
          c.fill();
        }
      }
    }

    c.restore();
  }

  // Two gentle drifting bright B1 painted clouds in the extended upper sky (reuses cachedEnvImg & ensureTintedClouds!)
  function drawSeamlessSkyClouds(c, active, b, time, reducedMotion, weather) {
    if (!cachedEnvImg || !cachedEnvMeta?.sprites?.mrak_2 || b.top <= 22 || isModalCovered()) return;
    const nf = active.nightFraction ?? (active.night ? 1 : 0);
    const overcast = weather?.overcast || 0;
    const tinted = (nf > 0.15 || overcast > 0.15) ? ensureTintedClouds(cachedEnvImg, cachedEnvMeta, nf, overcast) : null;
    const t = reducedMotion ? 0 : time;
    const scBase = clamp(Math.max(b.s * 0.78, b.top / 265), 0.24, 0.54);
    const clouds = [
      { name: "mrak_2", ox: 0.22, y: b.top * 0.36, sc: scBase * 0.92, spd: 8.5, al: nf > 0.4 ? 0.58 : 0.82 },
      { name: "mrak_4", ox: 0.78, y: b.top * 0.62, sc: scBase * 0.84, spd: 11.2, al: nf > 0.4 ? 0.52 : 0.74 },
    ];
    c.save();
    c.imageSmoothingQuality = "low";
    const spanW = b.cw + 320;
    for (const cl of clouds) {
      const sp = cachedEnvMeta.sprites[cl.name];
      if (!sp) continue;
      const [sx, sy, sw, sh, ax, ay] = sp;
      const drawW = sw * cl.sc;
      const drawH = sh * cl.sc;
      const px = (((cl.ox * spanW + t * cl.spd) % spanW) + spanW) % spanW - 160;
      c.globalAlpha = cl.al;
      const dx = px - drawW * (ax / sw);
      const dy = cl.y - drawH * (ay / sh);
      if (tinted && tinted.slots[cl.name]) {
        const [tx, ty, tw, th] = tinted.slots[cl.name];
        c.drawImage(tinted.canvas, tx, ty, tw, th, dx, dy, drawW, drawH);
      } else {
        c.drawImage(cachedEnvImg, sx, sy, sw, sh, dx, dy, drawW, drawH);
      }
    }
    c.restore();
  }

  function drawOverScene(c, active, time, reducedMotion, view, envImg, envMeta, weather) {
    drawCloudShadows(c, active, time, reducedMotion, view, weather);
    drawSkyClouds(c, active, time, reducedMotion, view, envImg, envMeta, weather);
  }

  return {
    drawUnderActors,
    drawCloudShadows,
    drawSkyClouds,
    drawOverScene,
    drawSeamlessBackdrop,
    drawSeamlessSkyClouds,
    bitmapMetrics,
  };
})();
