"use strict";
/**
 * ostrov.js — Čistý 2K vykresľovač ostrova (Fáza 3 · BOD 1 · R2)
 * Opravy troch P0 z posudku Astry BOD 1:
 *   - P0-1: Zjednotený 1-priechodový pick() presne v opačnom poradí kreslenia (drawnItems podľa footY),
 *           stojace budovy aj staveniská spolu (06=L2/L5 vpredu nikdy neotvorí zakryté 05=Site!).
 *   - P0-2: 1-bit dotykové masky z opravených bezšvových RGBA výrezov GAR/TR (0 medzery v y=677-690).
 *   - P0-3: Orezaná V1_roads_delta.webp (2008×840 = 6,43 MiB), pruhové 256 px skladanie ciest bez
 *           plného 2K scratch plátna (~2,76 MiB špička), uvoľňovanie neaktívnych WebP po zložení,
 *           0.5× 2K atlas postavičky (10,68 MiB) a presné meranie peakBitmapRamMiB vrátane
 *           zobrazovacieho plátna canvas, dočasných pruhov a aktívnych atlasov (< 65 MiB!).
 */
(() => {
  const data = window.MESTO_DATA;
  const { w, h, objects, parts, main } = data;
  const extensions = data.extensions || {};
  const shopItems = data.shop || {};
  const SQUARE_ITEMS = ["ovocny_strom", "socha", "lampa", "zahon", "lavicka"];
  const SHOP_STATIC_ORDER = ["raketa", "lanovka", "plaz", "fontana", ...SQUARE_ITEMS];
  const EXTRA_LAMP_SPECS = [
    // Always present when shop item "lampa" is active (flanking terrace & beach stairs)
    { id: "PL", footX: 1254, footY: 756, scale: 0.88, side: "L", foreground: false, seg: null },
    { id: "PR", footX: 1466, footY: 756, scale: 0.88, side: "R", foreground: false, seg: null },
    { id: "SL", footX: 1306, footY: 1114, scale: 0.78, side: "R", foreground: true, seg: null },
    { id: "SR", footX: 1414, footY: 1114, scale: 0.78, side: "L", foreground: true, seg: null },
    // Coastal promenade lamps gated on their revealed road segments
    { id: "SW1", footX: 916, footY: 1104, scale: 0.76, side: "L", foreground: true, seg: "sw_promenade" },
    { id: "SW2", footX: 1046, footY: 1107, scale: 0.76, side: "R", foreground: true, seg: "sw_promenade" },
    { id: "SW3", footX: 1176, footY: 1111, scale: 0.76, side: "L", foreground: true, seg: "sw_promenade" },
    { id: "SE1", footX: 1542, footY: 1110, scale: 0.76, side: "R", foreground: true, seg: "se_promenade" },
    { id: "SE2", footX: 1666, footY: 1106, scale: 0.76, side: "L", foreground: true, seg: "se_promenade" },
    { id: "SE3", footX: 1804, footY: 1103, scale: 0.76, side: "R", foreground: true, seg: "se_promenade" },
  ];
  function computeExtraLamps(itemsObj, revealed) {
    if (!itemsObj?.lampa) return [];
    const segSet = new Set((revealed?.segments || []).map(s => s.id));
    const out = [];
    for (const spec of EXTRA_LAMP_SPECS) {
      if (spec.seg && !segSet.has(spec.seg)) continue;
      const isLeft = spec.side === "L";
      const fx = isLeft ? 12 : 23;
      const sw = isLeft ? 44 : 52;
      const sx = isLeft ? 0 : 44;
      const sc = spec.scale;
      out.push({
        id: spec.id,
        footX: spec.footX,
        footY: spec.footY,
        scale: sc,
        side: spec.side,
        foreground: spec.foreground,
        sx, sw,
        dx: spec.footX - fx * sc,
        dy: spec.footY - 93 * sc,
        dw: sw * sc,
        dh: 102 * sc,
        lx: Math.round(spec.footX),
        ly: Math.round(spec.footY - 73 * sc),
        attachX: Math.round(spec.footX),
        attachY: Math.round(spec.footY - 64 * sc),
      });
    }
    return out;
  }
  function makeCleanLampSheet(rawLampImg) {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 102;
    const g = c.getContext("2d");
    g.drawImage(rawLampImg, 0, 0, 44, 102, 0, 0, 44, 102);
    g.clearRect(24, 88, 20, 14);
    g.drawImage(rawLampImg, 110, 0, 52, 102, 44, 0, 52, 102);
    g.clearRect(44 + 34, 88, 18, 14);
    return c;
  }
  function drawLampGroup(g, rawLampImg, it, season, extraLamps) {
    drawSeasonalSprite(g, rawLampImg, it.x, it.y, it.w, it.h, season, it);
    const bgLamps = (extraLamps || []).filter(lp => !lp.foreground);
    if (!bgLamps.length) return;
    const clean = makeCleanLampSheet(rawLampImg);
    const tmp = document.createElement("canvas");
    try {
      for (const lp of bgLamps) {
        g.save();
        g.fillStyle = "rgba(18, 24, 22, 0.24)";
        g.beginPath();
        g.ellipse(lp.footX, lp.footY, 11 * lp.scale, 3.8 * lp.scale, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
        tmp.width = lp.sw;
        tmp.height = 102;
        const tg = tmp.getContext("2d");
        tg.clearRect(0, 0, lp.sw, 102);
        tg.drawImage(clean, lp.sx, 0, lp.sw, 102, 0, 0, lp.sw, 102);
        drawSeasonalSprite(g, tmp, lp.dx, lp.dy, lp.dw, lp.dh, season, it);
      }
    } finally {
      clean.width = 1; clean.height = 1;
      tmp.width = 1; tmp.height = 1;
    }
  }
  function buildGradedLampPostSprites(rawLampImg, season, phase, effectiveNight) {
    const clean = makeCleanLampSheet(rawLampImg);
    const out = document.createElement("canvas");
    out.width = 96;
    out.height = 102;
    const og = out.getContext("2d", { willReadFrequently: true });
    try {
      drawSeasonalSprite(og, clean, 0, 0, 96, 102, season, { isShop: true, id: "lampa" });
    } finally {
      clean.width = 1; clean.height = 1;
    }
    if (effectiveNight > 0.01) {
      const isDawn = phase === "svitanie" && effectiveNight < 0.96;
      const isDusk = phase === "sumrak" && effectiveNight < 0.96;
      let sr, sg, sb, sa;
      if (isDawn) {
        sr = 114; sg = 112; sb = 152; sa = clamp(0.45 * effectiveNight, 0, 1);
      } else if (isDusk) {
        sr = 116; sg = 94; sb = 124; sa = clamp(0.50 * effectiveNight, 0, 1);
      } else if (season === "zima") {
        sr = 31; sg = 54; sb = 107; sa = clamp(0.61 * effectiveNight, 0, 1);
      } else {
        sr = 27; sg = 48; sb = 102; sa = clamp(0.65 * effectiveNight, 0, 1);
      }
      const im = og.getImageData(0, 0, 96, 102);
      const px = im.data;
      const kr = 1 - sa * (1 - sr / 255);
      const kg = 1 - sa * (1 - sg / 255);
      const kb = 1 - sa * (1 - sb / 255);
      for (let i = 0; i < px.length; i += 4) {
        if (!px[i + 3]) continue;
        px[i] = Math.round(px[i] * kr);
        px[i + 1] = Math.round(px[i + 1] * kg);
        px[i + 2] = Math.round(px[i + 2] * kb);
      }
      og.putImageData(im, 0, 0);
    }
    return out;
  }
  const pilotSet = new Set(data.pilotIds || ["06", "01", "05", "GAR", "TR"]);
  const orderedKeys = [...main, ...Object.keys(data.neighbor || {})];
  const publicNames = { fontana: "Fontána" };

  const art2k = new Map();
  const art2kLoaded = new Map(); // relPath -> decoded HTMLImageElement (for exact byte accounting & eviction)
  const tintedHomeCache = new Map();
  const masks = new Map();
  const sitePictures = new Map();
  const taskBadgeIcons = new Map();
  const LANDMARK_DEFS = [["02", "🔔"], ["01", "📖"], ["26", "🎨"]];
  const landmarkBadgeCache = new Map();
  let townFlagCache = { key: "", canvas: null };
  const EMPTY_ARR = Object.freeze([]);
  const taskBadgeLoading = new Set();
  const taskBadgeRetryAt = new Map();
  const trackSpans = new Map();
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function assetRoot2k() {
    const legacy = window.MESTO_ASSET_ROOT || "assets/";
    return legacy.endsWith("assets/") ? legacy.slice(0, -7) + "assets2k/" : "assets2k/";
  }

  function source2k(relPath) {
    const revisionId = data.parcelRevisions?.[relPath];
    if (revisionId) return assetRoot2k() + relPath + "?v=" + revisionId;
    const revision = /^parcels\/F[1-4]_Site\.webp$/.test(relPath) ? "?v=vlna2-v02" : "";
    return assetRoot2k() + relPath + revision;
  }

  function picture2k(relPath, keepInCache = true, src = source2k(relPath)) {
    if (keepInCache && art2k.has(relPath)) return art2k.get(relPath);
    const promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (keepInCache && art2k.get(relPath) === promise) art2kLoaded.set(relPath, img);
        resolve(img);
      };
      img.onerror = () => {
        if (art2k.get(relPath) === promise) release2k(relPath);
        reject(new Error("Nepodarilo sa načítať 2K kresbu " + relPath));
      };
      img.src = src;
    });
    if (keepInCache) art2k.set(relPath, promise);
    return promise;
  }

  function release2k(relPath) {
    art2k.delete(relPath);
    art2kLoaded.delete(relPath);
  }

  function evictTransient2k(keepSet = new Set()) {
    for (const rel of [...art2k.keys()]) {
      if (!rel.startsWith("chodec-") && !keepSet.has(rel)) {
        release2k(rel);
      }
    }
  }

  // Vivid luminance-preserving stucco tinting for the 8 shop colors of player's home 06 (L1-L5)
  function tintHome06(img, hexColor, useCache = true) {
    if (!hexColor || !/^#[0-9a-fA-F]{6}$/.test(hexColor)) return img;
    const cacheKey = (img.src || "06") + "|" + hexColor.toLowerCase();
    if (useCache && tintedHomeCache.has(cacheKey)) return tintedHomeCache.get(cacheKey);
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    try {
      const tr = parseInt(hexColor.slice(1, 3), 16);
      const tg = parseInt(hexColor.slice(3, 5), 16);
      const tb = parseInt(hexColor.slice(5, 7), 16);
      const tLum = 0.299 * tr + 0.587 * tg + 0.114 * tb;
      const satBoost = 1.45;
      const br = clamp(tLum + (tr - tLum) * satBoost, 0, 255);
      const bg = clamp(tLum + (tg - tLum) * satBoost, 0, 255);
      const bb = clamp(tLum + (tb - tLum) * satBoost, 0, 255);
      const bLum = Math.max(1, 0.299 * br + 0.587 * bg + 0.114 * bb);

      const im = g.getImageData(0, 0, c.width, c.height);
      const px = im.data;
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 40) continue;
        const r = px[i], gr = px[i + 1], b = px[i + 2];
        const mx = Math.max(r, gr, b), mn = Math.min(r, gr, b);
        const sat = (mx - mn) / Math.max(mx, 1);
        const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
        if (lum > 95 && sat < 0.36 && (r - gr) < 34 && gr <= r + 3 && b <= r + 10) {
          const wSat = clamp((0.36 - sat) / 0.14, 0, 1);
          const wRg = clamp((34 - Math.max(0, r - gr)) / 14, 0, 1);
          const wLum = clamp((lum - 95) / 35, 0, 1);
          const mix = 0.92 * wSat * wRg * wLum;
          const nr = Math.min(255, lum * (br / bLum));
          const ng = Math.min(255, lum * (bg / bLum));
          const nb = Math.min(255, lum * (bb / bLum));
          px[i] = Math.round(r * (1 - mix) + nr * mix);
          px[i + 1] = Math.round(gr * (1 - mix) + ng * mix);
          px[i + 2] = Math.round(b * (1 - mix) + nb * mix);
        }
      }
      g.putImageData(im, 0, 0);
    } catch (_e) {
      c.width = 1; c.height = 1;
      return img;
    }
    if (useCache) {
      tintedHomeCache.clear();
      tintedHomeCache.set(cacheKey, c);
    }
    return c;
  }

  // Exact D01-D17 level rule: min(parents[0], parents[1])
  function levelOf(id, levels) {
    if (data.neighborPairs && data.neighborPairs[id]) {
      const [p0, p1] = data.neighborPairs[id];
      return levels[p0] && levels[p1] ? Math.min(levels[p0], levels[p1]) : 0;
    }
    const owner = data.neighbor?.[id];
    if (!owner) return levels[id] || 0;
    return levels[owner] || 0;
  }

  function entries(levels, parks) {
    const front = [];
    for (const k of data.public || []) {
      if (parts[k]) front.push({ key: k, id: k, ...parts[k] });
    }
    for (const id of orderedKeys) {
      const level = levelOf(id, levels);
      if (!level) continue;
      const key = `${id}/${level}/body`;
      if (parts[key]) front.push({ key, id, level, ...parts[key] });
    }
    front.sort((a, b) => (a.footY || a.z || 0) - (b.footY || b.z || 0) || a.key.localeCompare(b.key));
    return { ground: [], front };
  }

  function hit(item, x, y) {
    const dx = Math.floor(x) - item.x;
    const dy = Math.floor(y) - item.y;
    if (dx < 0 || dy < 0 || dx >= item.w || dy >= item.h) return false;
    const i = dy * item.w + dx;
    if (item.hitMask) return !!(item.hitMask[i >> 3] & (128 >> (i & 7)));
    const raw = data.hits[item.key];
    if (!raw) return false;
    if (!masks.has(item.key)) masks.set(item.key, atob(raw));
    return !!(masks.get(item.key).charCodeAt(i >> 3) & (128 >> (i & 7)));
  }

  // Column-span fill inside TR oval after races unlock so tapping infield grass also opens TR
  function onTrack(level, wx, wy, pad) {
    const key = `TR/${level}/body`, part = parts[key];
    if (!part) return false;
    const dx = wx - part.x, dy = wy - part.y;
    if (dx < -pad || dx >= part.w + pad || dy < -pad || dy >= part.h + pad) return false;
    if (!trackSpans.has(key)) {
      const item = { ...part, key };
      trackSpans.set(key, Array.from({ length: part.w }, (_, i) => {
        const px = part.x + i;
        let top = 0, bottom = part.h;
        while (top < bottom && !hit(item, px, part.y + top)) top++;
        while (bottom > top && !hit(item, px, part.y + bottom - 1)) bottom--;
        return [top, bottom];
      }));
    }
    const spans = trackSpans.get(key);
    for (let i = Math.max(0, Math.floor(dx - pad)); i < part.w && i <= dx + pad; i++) {
      const [top, bottom] = spans[i];
      if (top < bottom && dy >= top - pad && dy < bottom + pad) return true;
    }
    return false;
  }

  const SITE_MEDALLION_FILES = {
    "06": "ikony/dok/dok_dom.webp?v=ikony-b2-20261227-1",
    P1: "ikony/dok/park.webp?v=ikony-b2-20261227-1",
    P2: "ikony/dok/park.webp?v=ikony-b2-20261227-1",
    P3: "ikony/dok/park.webp?v=ikony-b2-20261227-1",
    STD: "ikony/obchod/kat_stadion.webp?v=ikony-b1-20261227-1",
    GAR: "ikony/obchod/GAR.webp?v=ikony-b1-20261227-1",
    TR: "ikony/obchod/TR.webp?v=ikony-b1-20261227-1",
    F1: "ikony/obchod/F1.webp?v=ikony-b1-20261227-1",
    F2: "ikony/obchod/F2.webp?v=ikony-b1-20261227-1",
    F3: "ikony/obchod/F3.webp?v=ikony-b1-20261227-1",
    F4: "ikony/obchod/F4.webp?v=ikony-b1-20261227-1",
    breh: "ikony/obchod/breh.webp?v=ikony-b1-20261227-1",
    pristav: "ikony/obchod/pristav.webp?v=ikony-b1-20261227-1",
    okruh: "ikony/obchod/okruh.webp?v=ikony-b1-20261227-1",
    trening: "ikony/obchod/trening.webp?v=ikony-b1-20261227-1",
  };
  const TASK_BADGE_FILES = {
    pekar: "ikony/dok/uloha_pekar.webp?v=ikony-b2-20261227-1",
    kapitan: "ikony/dok/uloha_kapitan.webp?v=ikony-b2-20261227-1",
    babka: "ikony/dok/uloha_babka.webp?v=vlna-b1-20261230-1",
    dievca: "ikony/dok/uloha_dievca.webp?v=vlna-b1-20261230-1",
  };
  const FESTIVAL_BEACH = {
    x: 1280,
    y: 1182,
    w: 520,
    h: 170,
    footY: 1344,
    badgeAnchor: [1545, 1196],
  };
  function drawRoundPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }
  function zeroCanvasBorder(c, w, h) {
    c.clearRect(0, 0, w, 1);
    c.clearRect(0, h - 1, w, 1);
    c.clearRect(0, 0, 1, h);
    c.clearRect(w - 1, 0, 1, h);
  }
  function tightCropBounds(img) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    try {
      const k = Math.min(1, 192 / Math.max(iw, ih));
      const sw = Math.max(1, Math.round(iw * k));
      const sh = Math.max(1, Math.round(ih * k));
      const probe = document.createElement("canvas");
      probe.width = sw; probe.height = sh;
      const g = probe.getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0, sw, sh);
      const d = g.getImageData(0, 0, sw, sh).data;
      let minX = sw, minY = sh, maxX = -1, maxY = -1;
      for (let py = 0; py < sh; py++) {
        const row = py * sw * 4;
        for (let px = 0; px < sw; px++) {
          if (d[row + px * 4 + 3] > 24) {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
        }
      }
      probe.width = 1; probe.height = 1;
      if (maxX >= minX && maxY >= minY) {
        const pad = 2;
        const x0 = Math.max(0, Math.floor((minX - pad) / k));
        const y0 = Math.max(0, Math.floor((minY - pad) / k));
        const x1 = Math.min(iw, Math.ceil((maxX + 1 + pad) / k));
        const y1 = Math.min(ih, Math.ceil((maxY + 1 + pad) / k));
        if (x1 - x0 > 4 && y1 - y0 > 4) return [x0, y0, x1 - x0, y1 - y0];
      }
    } catch { /* fall back to full image bounds */ }
    return [0, 0, iw, ih];
  }
  function drawVariantBMedallion(img, sx, sy, sw, sh, fallbackDraw) {
    const w = 144, h = 96, sc = 0.5;
    const rx = 2, ry = 1, rw = 140, rh = 92, rad = 13;
    const icon = document.createElement("canvas");
    icon.width = w; icon.height = h;
    const c = icon.getContext("2d");
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.save();
    c.shadowColor = "rgba(42,30,14,.22)";
    c.shadowBlur = 2.2;
    c.shadowOffsetX = 0;
    c.shadowOffsetY = 1.5;
    drawRoundPath(c, rx, ry, rw, rh, rad);
    c.fillStyle = "#efe3c8";
    c.fill();
    c.restore();

    c.save();
    drawRoundPath(c, rx, ry, rw, rh, rad);
    c.clip();
    const sky = c.createLinearGradient(0, ry, 0, ry + rh * 0.56);
    sky.addColorStop(0, "#c9e4ee"); sky.addColorStop(1, "#eef0dc");
    c.fillStyle = sky; c.fillRect(rx, ry, rw, rh);
    c.fillStyle = "rgba(154,179,112,.55)";
    c.beginPath(); c.ellipse(rx + rw * 0.16, ry + rh * 0.44, rw * 0.50, rh * 0.22, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(138,168,96,.52)";
    c.beginPath(); c.ellipse(rx + rw * 0.84, ry + rh * 0.46, rw * 0.48, rh * 0.21, 0, 0, Math.PI * 2); c.fill();
    const meadow = c.createLinearGradient(0, ry + rh * 0.42, 0, ry + rh);
    meadow.addColorStop(0, "#aec46a"); meadow.addColorStop(0.55, "#96b252"); meadow.addColorStop(1, "#829f46");
    c.fillStyle = meadow;
    c.beginPath(); c.ellipse(rx + rw * 0.5, ry + rh * 0.92, rw * 0.95, rh * 0.56, 0, 0, Math.PI * 2); c.fill();

    if (img) {
      const innerPad = 2;
      const scale = Math.min((rw - innerPad * 2) / sw, (rh - innerPad * 2) / sh);
      const dw = scale * sw, dh = scale * sh;
      const tw = Math.max(1, Math.round(dw)), th = Math.max(1, Math.round(dh));
      const tmp = document.createElement("canvas");
      tmp.width = tw; tmp.height = th;
      const tg = tmp.getContext("2d");
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = "high";
      tg.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
      tg.save();
      tg.globalCompositeOperation = "destination-in";
      tg.translate(tw * 0.5, th * 0.44);
      tg.scale(tw * 0.52, th * 0.55);
      const radMask = tg.createRadialGradient(0, 0, 0.58, 0, 0, 1.0);
      radMask.addColorStop(0, "rgba(0,0,0,1)");
      radMask.addColorStop(1, "rgba(0,0,0,0)");
      tg.fillStyle = radMask;
      tg.fillRect(-1.2, -1.2, 2.4, 2.4);
      tg.restore();
      c.drawImage(tmp, rx + (rw - dw) / 2, ry + (rh - dh) / 2 + 1, dw, dh);
      tmp.width = 1; tmp.height = 1;
    } else if (fallbackDraw) {
      fallbackDraw(c, rx, ry, rw, rh);
    }
    c.restore();

    const borderOuter = 3.5 * sc, borderInner = 1.5 * sc;
    c.save();
    drawRoundPath(c, rx + borderOuter - sc * 0.5, ry + borderOuter - sc * 0.5, rw - (borderOuter - sc * 0.5) * 2, rh - (borderOuter - sc * 0.5) * 2, Math.max(1, rad - borderOuter + sc * 0.5));
    c.lineWidth = borderInner;
    c.strokeStyle = "rgba(255,249,234,.72)";
    c.stroke();
    const rim = c.createLinearGradient(0, ry, 0, ry + rh);
    rim.addColorStop(0, "#dfbe82"); rim.addColorStop(1, "#b38c52");
    drawRoundPath(c, rx + borderOuter / 2, ry + borderOuter / 2, rw - borderOuter, rh - borderOuter, Math.max(1, rad - borderOuter / 2));
    c.lineWidth = borderOuter;
    c.strokeStyle = rim;
    c.stroke();
    c.restore();
    zeroCanvasBorder(c, w, h);
    return icon;
  }

  function sitePicture(id) {
    if (!sitePictures.has(id)) {
      const medRel = SITE_MEDALLION_FILES[id];
      const p1 = parts[`${id}/1/body`];
      if (medRel) {
        sitePictures.set(id, picture2k(medRel, false, assetRoot2k() + medRel).then(img => {
          const icon = document.createElement("canvas");
          icon.width = 144; icon.height = 96;
          const c = icon.getContext("2d");
          c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
          c.drawImage(img, 0, 0, 144, 96);
          zeroCanvasBorder(c, 144, 96);
          return icon;
        }).catch(() => { sitePictures.delete(id); return null; }));
      } else if (p1?.file) {
        // Load transiently so thumbnails never keep full parcel sprites pinned in RAM!
        sitePictures.set(id, picture2k(p1.file, false).then(img => {
          const [sx, sy, sw, sh] = tightCropBounds(img);
          return drawVariantBMedallion(img, sx, sy, sw, sh);
        }).catch(() => { sitePictures.delete(id); return null; }));
      } else {
        const icon = drawVariantBMedallion(null, 0, 0, 1, 1, c => {
          c.fillStyle = "#efe5cf";
          c.strokeStyle = "#8a7250"; c.lineWidth = 2;
          c.beginPath(); c.roundRect(40, 38, 64, 38, 6); c.fill(); c.stroke();
          c.fillStyle = "#c96f40";
          c.beginPath(); c.moveTo(34, 42); c.lineTo(72, 18); c.lineTo(110, 42); c.closePath(); c.fill();
          c.fillStyle = "#3a6b6e";
          c.fillRect(65, 55, 14, 21);
        });
        sitePictures.set(id, Promise.resolve(icon));
      }
    }
    return sitePictures.get(id);
  }

  function siteAnchor(site) {
    return objects[site.id]?.anchor || data.parks?.[site.id]?.anchor || extensions[site.id]?.anchor || PODKLADY_STAVBY?.parky?.[site.id]?.kotva || [1360, 722];
  }

  function siteBounds(site) {
    const part = parts[`${site.id}/Site`];
    if (part) return { x: part.x, y: part.y, w: part.w, h: part.h };
    const [ax, ay] = siteAnchor(site);
    return { x: ax - 70, y: ay - 62, w: 140, h: 68 };
  }

  // Paint just the current construction sprite on the original site. The common
  // registration point is relative to the finished cottage, not the shorter site.
  const HOME_GROUND = "parcels/06_Ground.webp";
  function homeConstruction(site) {
    const n = site.postup, body = parts["06/1/body"];
    if (site.id !== "06" || !body || !Number.isInteger(n) || n < 1 || n > 9) return null;
    return { file: "parcels/06_B0" + n + ".webp", x: body.x + 41, y: body.y - 5, w: 108, h: 104 };
  }

  function drawHomeConstruction(g, site, images, season) {
    const frame = site.homeFrame;
    const sprite = images.get(frame.file);
    // Backfill the trench before laying the foundation. The sun casts a
    // progressively longer shadow to the right as the walls rise.
    drawSeasonalSprite(g, images.get(HOME_GROUND), site.x + 42, site.y + 35, 91, 70, season, { isGround: true });
    const reach = Math.min(30, 4 * site.site.postup);
    g.save();
    g.translate(frame.x, frame.y);
    g.beginPath();
    g.moveTo(9, 81); g.lineTo(39, 101); g.lineTo(98 + reach, 83);
    g.lineTo(98 + reach, 58); g.lineTo(72, 65); g.closePath();
    g.shadowColor = "rgba(55,34,13,.4)";
    g.shadowBlur = 3;
    g.fillStyle = "rgba(65,39,17,.26)";
    g.fill();
    g.restore();
    drawSeasonalSprite(g, sprite, frame.x, frame.y, frame.w, frame.h, season, site);
    // The roof may protrude above the site. Keep a 1-bit mask for this stage
    // only. Reuse the seasonal scratch surface and release the image as usual.
    if (season === "leto") {
      seasonBuf.width = frame.w;
      seasonBuf.height = frame.h;
      seasonBufCtx.drawImage(sprite, 0, 0);
    }
    const pixels = seasonBufCtx.getImageData(0, 0, frame.w, frame.h).data;
    frame.hitMask = alphaMask(pixels);
  }

  function siteMilestone(site) {
    if (!site || site.id === "06" || site.stoji) return 0;
    const total = Number(site.prah) || 10;
    const n = Number(site.postup) || 0;
    if (total < 10) return 0;
    if (n >= 7) return 2;
    if (n >= 3) return 1;
    return 0;
  }

  function drawSiteMilestone(g, it, kit, season) {
    const st = it.siteStage;
    if (!st || !kit) return;
    const winter = season === "zima";
    const x = it.x, y = it.y, w = it.w, h = it.h;
    const sc = clamp(Math.min(w / 194, h / 112), 0.72, 1.35);
    const tile = (idx, dx, dy, dw, dh, shade = true) => {
      if (shade) {
        g.fillStyle = winter ? "rgba(28,36,48,.22)" : "rgba(55,39,12,.25)";
        g.beginPath();
        g.ellipse(dx + dw * 0.54, dy + dh * 0.87, dw * 0.42, Math.max(1.5, dh * 0.11), -0.1, 0, Math.PI * 2);
        g.fill();
      }
      g.drawImage(kit, (idx % 4) * 96, Math.floor(idx / 4) * 96, 96, 96, dx, dy, dw, dh);
    };
    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    const bx = x + w * 0.41;
    const by = y + h * 0.53;
    const fw = 36 * sc, fh = 15 * sc;
    // Soft ground shadow under masonry
    g.fillStyle = winter ? "rgba(24,34,48,.24)" : "rgba(56,36,16,.24)";
    g.beginPath();
    g.moveTo(bx - fw * 0.9, by);
    g.lineTo(bx + fw * 0.15, by + fh * 1.15);
    g.lineTo(bx + fw * 1.15, by + fh * 0.1);
    g.lineTo(bx + fw * 0.05, by - fh * 0.9);
    g.closePath();
    g.fill();
    // Stage 1+: limestone foundation slab inside excavated trench
    const baseH = 9 * sc;
    g.fillStyle = winter ? "#b5bec4" : "#b8a88b";
    g.beginPath();
    g.moveTo(bx - fw * 0.88, by - baseH);
    g.lineTo(bx + fw * 0.02, by + fh * 0.85 - baseH);
    g.lineTo(bx + fw * 0.02, by + fh * 0.85);
    g.lineTo(bx - fw * 0.88, by);
    g.closePath();
    g.fill();
    g.fillStyle = winter ? "#949fa8" : "#96866a";
    g.beginPath();
    g.moveTo(bx + fw * 0.02, by + fh * 0.85 - baseH);
    g.lineTo(bx + fw * 0.88, by - baseH);
    g.lineTo(bx + fw * 0.88, by);
    g.lineTo(bx + fw * 0.02, by + fh * 0.85);
    g.closePath();
    g.fill();
    g.fillStyle = winter ? "#d6dde2" : "#d4c6a9";
    g.beginPath();
    g.moveTo(bx - fw * 0.88, by - baseH);
    g.lineTo(bx + fw * 0.02, by - fh * 0.72 - baseH);
    g.lineTo(bx + fw * 0.88, by - baseH);
    g.lineTo(bx + fw * 0.02, by + fh * 0.85 - baseH);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(68,54,36,.32)";
    g.lineWidth = Math.max(0.8, 0.9 * sc);
    g.stroke();
    // Subtle masonry course lines on top slab & side faces
    g.strokeStyle = winter ? "rgba(86,98,110,.26)" : "rgba(104,84,56,.26)";
    g.lineWidth = Math.max(0.65, 0.75 * sc);
    g.beginPath();
    g.moveTo(bx - fw * 0.44, by - fh * 0.36 - baseH); g.lineTo(bx + fw * 0.45, by + fh * 0.42 - baseH);
    g.moveTo(bx - fw * 0.44, by + fh * 0.42 - baseH); g.lineTo(bx + fw * 0.45, by - fh * 0.36 - baseH);
    g.moveTo(bx - fw * 0.88, by - baseH * 0.48); g.lineTo(bx + fw * 0.02, by + fh * 0.85 - baseH * 0.48);
    g.lineTo(bx + fw * 0.88, by - baseH * 0.48);
    g.stroke();

    if (st === 1) {
      // 3/10 – 6/10: brick/timber pallet & safety barricades from painted 2K kit
      tile(8, x + w * 0.08, y + h * 0.44, 42 * sc, 42 * sc);
      tile(11, x + w * 0.62, y + h * 0.48, 36 * sc, 36 * sc);
      g.restore();
      return;
    }
    // 7/10 – 9/10: rising Mediterranean plaster walls, window openings, roof rafters, mixer, bricks & red-white flag
    const wallH = 26 * sc;
    const wy = by - baseH;
    // Interior shaded wall depth
    g.fillStyle = winter ? "#747b82" : "#806d54";
    g.beginPath();
    g.moveTo(bx - fw * 0.72, wy - wallH);
    g.lineTo(bx + fw * 0.02, wy - fh * 0.56 - wallH);
    g.lineTo(bx + fw * 0.72, wy - wallH);
    g.lineTo(bx + fw * 0.02, wy + fh * 0.56 - wallH);
    g.closePath();
    g.fill();
    // Sunlit left plaster wall
    g.fillStyle = winter ? "#d3d8db" : "#e6d5b4";
    g.beginPath();
    g.moveTo(bx - fw * 0.82, wy - wallH);
    g.lineTo(bx + fw * 0.02, wy + fh * 0.78 - wallH);
    g.lineTo(bx + fw * 0.02, wy + fh * 0.78);
    g.lineTo(bx - fw * 0.82, wy);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(86,66,42,.35)";
    g.lineWidth = Math.max(0.8, 0.9 * sc);
    g.stroke();
    // Shaded right plaster wall
    g.fillStyle = winter ? "#b1bcc4" : "#c4ae86";
    g.beginPath();
    g.moveTo(bx + fw * 0.02, wy + fh * 0.78 - wallH);
    g.lineTo(bx + fw * 0.82, wy - wallH);
    g.lineTo(bx + fw * 0.82, wy);
    g.lineTo(bx + fw * 0.02, wy + fh * 0.78);
    g.closePath();
    g.fill();
    g.stroke();
    // Terracotta corner brick accents & warm plaster edge highlight
    g.fillStyle = winter ? "#8d9aa4" : "#b8744e";
    for (const dyOff of [0.22, 0.5, 0.78]) {
      g.fillRect(bx - 1.4 * sc, wy - wallH * dyOff + fh * 0.68, 2.8 * sc, 2.6 * sc);
    }
    // Dark window openings on left and right facades with warm wood lintels
    g.fillStyle = "#3f382e";
    g.beginPath();
    g.moveTo(bx - fw * 0.56, wy - wallH * 0.7);
    g.lineTo(bx - fw * 0.28, wy - wallH * 0.7 + fh * 0.26);
    g.lineTo(bx - fw * 0.28, wy - wallH * 0.28 + fh * 0.26);
    g.lineTo(bx - fw * 0.56, wy - wallH * 0.28);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(bx + fw * 0.24, wy - wallH * 0.68 + fh * 0.26);
    g.lineTo(bx + fw * 0.54, wy - wallH * 0.68);
    g.lineTo(bx + fw * 0.54, wy - wallH * 0.26);
    g.lineTo(bx + fw * 0.24, wy - wallH * 0.26 + fh * 0.26);
    g.closePath();
    g.fill();
    // Wooden roof joists / rafters spanning the unfinished top
    g.strokeStyle = "#7b5332";
    g.lineWidth = Math.max(1.8, 2.2 * sc);
    g.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const u = 0.14 + i * 0.23;
      const sx = bx - fw * 0.82 + fw * 0.84 * u;
      const sy = wy - wallH + fh * 0.78 * u;
      const ex = bx + fw * 0.02 + fw * 0.8 * u;
      const ey = wy - fh * 0.72 - wallH + fh * 0.72 * u;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo((sx + ex) / 2, (sy + ey) / 2 - 12 * sc);
      g.lineTo(ex, ey);
      g.stroke();
    }
    // Painted 2K kit props: brick pallet, concrete mixer, and topping-out red-white flag perched on ridge beam
    tile(8, x + w * 0.04, y + h * 0.45, 38 * sc, 38 * sc);
    tile(10, x + w * 0.62, y + h * 0.42, 42 * sc, 42 * sc);
    tile(3, bx + fw * 0.02, wy - wallH - 30 * sc, 24 * sc, 32 * sc, false);
    g.restore();
  }

  function alphaMask(pixels) {
    const mask = new Uint8Array(Math.ceil(pixels.length / 32));
    for (let i = 0; i < pixels.length / 4; i++) {
      if (pixels[4 * i + 3] >= 128) mask[i >> 3] |= (128 >> (i & 7));
    }
    return mask;
  }

  // V02. One painted kit supplements the real L1 footprint. Construction is
  // selected by the same step as the game, including the playable TR at 5/10.
  const BUILD_KIT = "parcels/vystavba.webp";
  const BUILD_LIMIT = { GAR: 10, TR: 10, STD: 5, F1: 3, F2: 3, F3: 3, F4: 3 };
  function facilityStep(id, level, n) {
    const total = BUILD_LIMIT[id];
    if (level !== 1 || !Number.isInteger(n) || !total || n < 1 || n > total) return 0;
    // The tenth car part moves the Roadster inside. Production clears the yard.
    return n === total && id !== "TR" && id !== "STD" ? 0 : n;
  }

  function buildDetails(ctx, it, atlas) {
    const n = it.buildStep;
    ctx.save();
    ctx.imageSmoothingQuality = "high";
    // Row-major 4 × 4 transparent tiles of 96 px each.
    const sprite = (index, x, y, w, h, shade = true) => {
      if (shade) {
        ctx.fillStyle = "rgba(55,39,12,.24)";
        ctx.beginPath();
        ctx.ellipse(x + w * .61, y + h * .86, w * .42, Math.max(1, h * .09), -.14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(atlas, (index % 4) * 96, Math.floor(index / 4) * 96, 96, 96, x, y, w, h);
    };
    const flag = (x, y) => sprite(3, x, y, 18, 30);
    const lamp = (x, y) => {
      sprite(2, x, y, 25, 38);
      (it.lamps ||= []).push([x + 12, y + 7]);
    };
    if (it.id === "TR") {
      // Curb paint follows the two bends of this particular L1 oval.
      if (n === 1) {
        // A continuous unpainted shoulder, confined to the four curb arcs.
        // Leave the flowers, gravel and tires outside those arcs untouched.
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(163, 28);
        ctx.bezierCurveTo(199, 4, 246, 8, 278, 31);
        ctx.bezierCurveTo(293, 41, 302, 53, 302, 65);
        ctx.moveTo(179, 51);
        ctx.bezierCurveTo(201, 34, 225, 35, 245, 50);
        ctx.bezierCurveTo(260, 61, 263, 73, 247, 86);
        ctx.moveTo(23, 143);
        ctx.bezierCurveTo(24, 164, 47, 182, 71, 190);
        ctx.bezierCurveTo(93, 198, 124, 201, 151, 190);
        ctx.moveTo(83, 112);
        ctx.bezierCurveTo(53, 130, 65, 156, 96, 164);
        ctx.bezierCurveTo(114, 168, 137, 163, 150, 153);
        ctx.lineCap = "round";
        ctx.strokeStyle = "#a49177"; ctx.lineWidth = 6.5; ctx.stroke();
        ctx.strokeStyle = "#81786d"; ctx.lineWidth = 4.5; ctx.stroke();
        ctx.restore();
        sprite(11, 126, 87, 30, 21);
      }
      if (n >= 3) sprite(0, 70, 18, 53, 38);
      if (n >= 4) sprite(1, 184, 85, 45, 59, false);
      if (n >= 5) { flag(54, 36); flag(113, 1); lamp(267, 124); }
      if (n >= 6) sprite(0, 35, 40, 48, 34);
      if (n >= 7) for (const [x, y] of [[15,68],[143,4],[283,16],[171,165],[51,160]]) lamp(x, y);
      if (n >= 8) {
        // Two banks of spectators sit on the sloping bench rows.
        const colours = ["#446388","#bb4730","#e6bd52","#eee5ce","#426444"];
        for (let i = 0; i < 27; i++) {
          const j = i % 14, k = Math.floor(j / 5);
          const x = (i < 14 ? 83 : 46) + (j % 5) * 5 + k * 2;
          const y = (i < 14 ? 39 : 59) - (j % 5) * 1.8 + k * 4;
          ctx.fillStyle = colours[(i * 3 + k) % colours.length];
          ctx.fillRect(x, y, 3, 3);
          ctx.fillStyle = i % 3 ? "#ebbb83" : "#915936";
          ctx.fillRect(x + .5, y - 2, 2, 2);
        }
      }
      if (n >= 9) for (let i = 0; i < 3; i++) sprite(6, 108 + 23 * i, 116 - 15 * i, 25, 23);
      if (n === 10) sprite(7, 208, 43, 35, 38);
    } else if (it.id === "STD") {
      if (n === 1) {
        // The stands already painted on L1 have not been built yet.
        ctx.save(); ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "#000";
        ctx.beginPath(); ctx.moveTo(132, 0); ctx.lineTo(256, 0);
        ctx.lineTo(259, 42); ctx.lineTo(129, 42); ctx.closePath(); ctx.fill();
        ctx.restore();
        sprite(11, 159, 19, 30, 22); sprite(8, 193, 15, 29, 26);
      }
      if (n >= 3) for (const [x, y] of [[76,4],[277,4],[75,122],[285,120]]) lamp(x, y);
      if (n >= 4) sprite(4, 234, 5, 37, 31);
      if (n === 5) { sprite(5, 109, 136, 49, 42); flag(120, 11); flag(266, 10); }
    } else if (it.id === "GAR") {
      // These steps assemble the car, not the garage building.
      if (n === 1) {
        ctx.save(); ctx.translate(132, 139); ctx.rotate(.55);
        ctx.strokeStyle = "#4a3828"; ctx.lineWidth = 3;
        ctx.strokeRect(-18, -6, 36, 12);
        for (const x of [-14, -5, 5, 14]) { ctx.fillStyle = "#877556"; ctx.fillRect(x, -6, 2, 12); }
        ctx.restore();
      } else {
        sprite(n === 2 ? 12 : n <= 4 ? 13 : n <= 6 ? 14 : 15, 108, 116, 49, 46);
        if (n === 4) sprite(9, 133, 136, 10, 10, false);
        if (n === 6) {
          ctx.fillStyle = "#ffda77";
          for (const [x,y] of [[139,149],[150,144]]) {ctx.beginPath(); ctx.arc(x,y,1.8,0,Math.PI*2); ctx.fill();}
        }
        if (n >= 8) {
          ctx.save(); ctx.translate(120, 126); ctx.rotate(-.43);
          ctx.fillStyle = "#48392f"; ctx.fillRect(-6, -1, 2, 4); ctx.fillRect(6, -1, 2, 4);
          ctx.fillStyle = "#9c3022"; ctx.fillRect(-10, -3, 21, 3); ctx.restore();
        }
        if (n === 9) {
          ctx.fillStyle = "#40464a";
          ctx.fillRect(109,131,5,2); ctx.fillRect(111,134,5,2);
        }
      }
    } else {
      // Hall, machinery installation, then production (the unmodified L1).
      const [x,y] = { F1: [25,72], F2: [97,66], F3: [32,64], F4: [24,80] }[it.id];
      sprite(n === 1 ? 8 : 9, x - 13, y - 24, 28, 26);
      if (n === 1) sprite(11, x + 9, y - 12, 17, 15);
    }
    ctx.restore();
  }

  function resolveParkLevel(pid, baseLv, levels) {
    const lv = Number.isInteger(baseLv) && baseLv >= 1 && baseLv <= 5 ? baseLv : 1;
    const refIds = pid === "P1" ? ["11", "01"] : ["22", "07"];
    const distLv = Math.max(1, ...refIds.map(id => Number(levels?.[id]) || 1));
    return clamp(Math.max(lv, distLv), 1, 5);
  }

  // Phase 5: Clean whole-stage painterly rendering for the 4 natural extensions (okruh, breh, pristav, trening)
  // Zero blurred half-cut wipes: every milestone renders a 100% crisp, geometry-locked stage matching vystavba.js!
  function resolveExtensionRender(id, rawProgress, shipModel) {
    const ext = extensions[id];
    if (!ext?.stages) return null;
    const progress = clamp(Number(rawProgress) || 0, 0, 12);
    const st = ext.stages;
    let stageKey;
    if (id === "pristav") {
      if (progress <= 3) stageKey = "s1";
      else if (progress <= 6) stageKey = "s2";
      else if (progress <= 9) stageKey = "s3";
      else stageKey = "s4";
    } else {
      if (progress <= 4) stageKey = "early";
      else if (progress <= 8) stageKey = "mid";
      else stageKey = "full";
    }
    const stage = st[stageKey];
    return {
      key: `ext/${id}/${stageKey}`,
      id,
      pickId: id,
      isSite: false,
      isExtension: true,
      progress,
      stageKey,
      shipModel: Number(shipModel) || 0,
      file: stage.file,
      baseFile: null,
      x: stage.x, y: stage.y, w: stage.w, h: stage.h,
      footY: ext.footY, z: ext.footY,
      anchor: ext.anchor,
    };
  }

  function drawExtensionItem(g, it, imgByFile, night, season = "leto") {
    if (it.progress === 0) {
      // Subtle painted wooden survey stakes & marking cord on newly acquired undeveloped plot
      const pad = 16;
      const x0 = it.x + pad, y0 = it.y + pad, x1 = it.x + it.w - pad, y1 = it.y + it.h - pad;
      g.save();
      g.strokeStyle = night ? "rgba(220,210,185,.65)" : season === "zima" ? "rgba(96,126,162,.82)" : "rgba(255,248,230,.82)";
      g.lineWidth = 1.6;
      g.setLineDash([6, 5]);
      g.strokeRect(x0, y0, Math.max(24, x1 - x0), Math.max(24, y1 - y0));
      g.setLineDash([]);
      const stakeCol = night ? "#7a5c3c" : "#a87440";
      for (const [sx, sy] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
        g.fillStyle = "rgba(20,16,10,.30)";
        g.beginPath(); g.ellipse(sx + 2, sy + 2, 4, 2, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = stakeCol;
        g.fillRect(sx - 1.5, sy - 9, 3, 10);
        g.fillStyle = "#e05030";
        g.fillRect(sx - 1.8, sy - 9, 3.6, 3);
      }
      g.restore();
      return;
    }

    const spr = imgByFile.get(it.file);
    if (spr) {
      if (it.id === "pristav" && it.progress >= 7 && it.shipModel >= 1 && it.shipModel <= 4) {
        const colors = ["", "#1e8c5d", "#2772cc", "#d8383b", "#e8ad26"];
        const hex = colors[clamp(it.shipModel, 1, 4)];
        const tr = parseInt(hex.slice(1, 3), 16);
        const tg = parseInt(hex.slice(3, 5), 16);
        const tb = parseInt(hex.slice(5, 7), 16);
        const tLum = Math.max(1, 0.299 * tr + 0.587 * tg + 0.114 * tb);
        const sw = Math.max(1, Math.round(it.w)), sh = Math.max(1, Math.round(it.h));
        const shipCanvas = document.createElement("canvas");
        shipCanvas.width = sw;
        shipCanvas.height = sh;
        const shipCtx = shipCanvas.getContext("2d", { willReadFrequently: true });
        shipCtx.drawImage(spr, 0, 0, sw, sh);
        try {
          const im = shipCtx.getImageData(0, 0, sw, sh);
          const px = im.data;
          const xMin = Math.max(0, 310), xMax = Math.min(sw, 464);
          const yMin = Math.max(0, 66), yMax = Math.min(sh, 124);
          for (let py = yMin; py < yMax; py++) {
            for (let x = xMin; x < xMax; x++) {
              const inFunnel = x >= 423 && x <= 440 && py >= 67 && py <= 79;
              const hullTop = x < 425 ? 85 + (x - 312) * 0.175 : 105 - (x - 425) * 0.25;
              const pierTop = 103 + (x - 300) * 0.128;
              const inHull = x >= 312 && x <= 462 && py >= hullTop && py <= pierTop;
              if (!inFunnel && !inHull) continue;
              const i = (py * sw + x) * 4;
              if (px[i + 3] < 24) continue;
              const r = px[i], gr = px[i + 1], b = px[i + 2];
              if (r > 110 && (r - gr) > 20 && (r - b) > 26) {
                const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
                const boost = it.shipModel === 4 ? 1.18 : 1.06;
                const nr = clamp(lum * (tr / tLum) * boost, 0, 255);
                const ng = clamp(lum * (tg / tLum) * boost, 0, 255);
                const nb = clamp(lum * (tb / tLum) * boost, 0, 255);
                const mix = clamp(((r - gr) - 18) / 18, 0, 1) * 0.92;
                px[i] = Math.round(r * (1 - mix) + nr * mix);
                px[i + 1] = Math.round(gr * (1 - mix) + ng * mix);
                px[i + 2] = Math.round(b * (1 - mix) + nb * mix);
              }
            }
          }
          shipCtx.putImageData(im, 0, 0);
          drawSeasonalSprite(g, shipCanvas, it.x, it.y, it.w, it.h, season, it);
        } finally {
          shipCanvas.width = 1;
          shipCanvas.height = 1;
        }
      } else {
        drawSeasonalSprite(g, spr, it.x, it.y, it.w, it.h, season, it);
      }
    }

    // Crisp golden masthead pennant for the Royal Gold ship (shipModel === 4)
    if (it.id === "pristav" && it.progress >= 7 && it.shipModel === 4) {
      const mx = it.x + 346, my = it.y + 43;
      g.save();
      g.fillStyle = "#f2b830";
      g.beginPath();
      g.moveTo(mx, my); g.lineTo(mx + 12, my + 2.5); g.lineTo(mx, my + 6); g.closePath();
      g.fill();
      g.strokeStyle = "rgba(255,248,214,.85)";
      g.lineWidth = 0.8;
      g.stroke();
      g.restore();
    }
  }

  // Phase 6: Active season resolution (Summer is always base; Spring/Autumn/Winter activate when purchased & in season)
  const VALID_SEASONS = new Set(["jar", "leto", "jesen", "zima"]);
  function resolveSeason(options) {
    if (options?.season && VALID_SEASONS.has(options.season)) return options.season;
    const it = options?.items || {};
    if (it.zima) return "zima";
    if (it.jesen) return "jesen";
    if (it.jar) return "jar";
    return "leto";
  }

  // Single reusable tiny offscreen buffer for per-sprite seasonal grading (reset to 1x1 after compose -> 0 MiB steady RAM!)
  const seasonBuf = document.createElement("canvas");
  seasonBuf.width = 1; seasonBuf.height = 1;
  const seasonBufCtx = seasonBuf.getContext("2d", { willReadFrequently: true });

  // Reusable 1x1 canvas for seamless edge palette sampling (0 MiB steady RAM, tiny GPU readback!)
  const edgeSampleCanvas = document.createElement("canvas");
  edgeSampleCanvas.width = 1; edgeSampleCanvas.height = 1;
  const edgeSampleCtx = edgeSampleCanvas.getContext("2d", { willReadFrequently: true });

  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t),
    ];
  }

  function sampleEdgePalette(scene, night, season) {
    const sample = (bx, by, bw, bh, fb) => {
      try {
        edgeSampleCtx.clearRect(0, 0, 1, 1);
        edgeSampleCtx.drawImage(scene, bx, by, bw, bh, 0, 0, 1, 1);
        const d = edgeSampleCtx.getImageData(0, 0, 1, 1).data;
        if (d[3] > 20) return [d[0], d[1], d[2]];
      } catch {}
      return fb;
    };
    const skyL = sample(40, 2, 520, 12, night ? [28, 48, 82] : [188, 218, 236]);
    const skyC = sample(820, 2, 1080, 12, night ? [22, 42, 74] : [108, 177, 226]);
    const skyR = sample(2120, 2, 560, 12, night ? [24, 44, 78] : [142, 186, 222]);
    const skyHorizL = sample(4, 240, 32, 48, night ? [28, 52, 86] : [192, 224, 240]);
    const skyHorizR = sample(2684, 240, 32, 48, night ? [26, 48, 82] : [144, 194, 228]);
    const seaHorizL = sample(4, 328, 32, 48, night ? [18, 44, 72] : [92, 166, 206]);
    const seaHorizR = sample(2684, 328, 32, 48, night ? [16, 40, 68] : [48, 134, 184]);
    const seaL = sample(20, 1510, 760, 20, night ? [10, 36, 56] : [16, 108, 120]);
    const seaC = sample(980, 1510, 760, 20, night ? [16, 54, 68] : [42, 151, 138]);
    const seaR = sample(1940, 1510, 760, 20, night ? [8, 32, 54] : [4, 103, 122]);
    const zenithTarget = night ? [11, 23, 46] : season === "zima" ? [118, 166, 206] : season === "jesen" ? [126, 156, 178] : [62, 138, 204];
    const skyZenith = mixRgb(skyC, zenithTarget, night ? 0.55 : 0.48);
    const skyMid = mixRgb(skyC, skyZenith, 0.35);
    const seaDeep = mixRgb(mixRgb(seaL, seaR, 0.5), night ? [8, 20, 38] : [6, 86, 110], night ? 0.50 : 0.42);
    return { skyL, skyC, skyR, skyMid, skyZenith, skyHorizL, skyHorizR, seaHorizL, seaHorizR, seaL, seaC, seaR, seaDeep };
  }

  function drawSeasonalSprite(dstCtx, spr, x, y, dw, dh, season, it, kit = null) {
    if (!spr) return;
    // Summer uses original crisp painted pixels directly (0 ms overhead); winter fruit tree already uses dedicated fruitless sprite
    if (!kit && !it?.coverFruit && (season === "leto" || it?.isFestival || (season === "zima" && it?.id === "ovocny_strom"))) {
      dstCtx.drawImage(spr, x, y, dw, dh);
      return;
    }
    const sw = Math.max(1, Math.round(dw)), sh = Math.max(1, Math.round(dh));
    if (seasonBuf.width !== sw || seasonBuf.height !== sh) {
      seasonBuf.width = sw;
      seasonBuf.height = sh;
    } else {
      seasonBufCtx.clearRect(0, 0, sw, sh);
    }
    seasonBufCtx.drawImage(spr, 0, 0, sw, sh);
    if (it?.coverFruit) {
      // Local winter without the snow theme. As in the shop, replace each
      // fruit with nearby leaves from this painting and preserve its silhouette.
      seasonBufCtx.save();
      seasonBufCtx.globalCompositeOperation = "source-atop";
      for (const [cx, cy, sx, sy] of [
        [34,16,25,15], [19,25,16,19], [49,24,42,17], [12,35,25,33],
        [33,34,38,24], [53,37,46,33], [21,44,28,42], [44,43,40,30]
      ]) {
        seasonBufCtx.save();
        seasonBufCtx.beginPath();
        seasonBufCtx.arc(cx + .5, cy + .5, 4.5, 0, Math.PI * 2);
        seasonBufCtx.clip();
        seasonBufCtx.drawImage(spr, sx - 4, sy - 4, 9, 9, cx - 4, cy - 4, 9, 9);
        seasonBufCtx.restore();
      }
      seasonBufCtx.restore();
      dstCtx.drawImage(seasonBuf, x, y, dw, dh);
      return;
    }
    if (kit) buildDetails(seasonBufCtx, it, kit);
    const imgData = seasonBufCtx.getImageData(0, 0, sw, sh);
    if (kit) {
      it.hitMask = alphaMask(imgData.data);
      if (season === "leto") {
        dstCtx.drawImage(seasonBuf, x, y, dw, dh);
        return;
      }
    }
    const d = imgData.data;

    if (season === "jar") {
      // Fresh vibrant spring greens & bright crisp sunlight
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const isGreen = g > r + 4 && g > b * 1.14;
        if (isGreen) {
          d[i] = clamp(r * 0.97 + 4, 0, 255);
          d[i + 1] = clamp(g * 1.07 + 6, 0, 255);
          d[i + 2] = clamp(b * 0.99 + 4, 0, 255);
        } else {
          d[i] = clamp(r * 1.01 + 2, 0, 255);
          d[i + 1] = clamp(g * 1.02 + 2, 0, 255);
          d[i + 2] = clamp(b * 1.03 + 3, 0, 255);
        }
      }
    } else if (season === "jesen") {
      // Golden Mediterranean autumn: lush green gardens/trees turn warm amber-ochre-gold; buildings get subtle golden sun
      const isPitch = it?.id === "STD" || it?.id === "trening";
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 8) continue;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (g > r - 2 && g > b * 1.14) {
          const wG = clamp((g - Math.max(r - 2, b * 1.10)) / 24, 0, 1);
          const k = isPitch ? wG * 0.42 : wG * 0.88;
          // Shift foliage/meadows from emerald green to warm sunlit autumn ochre/gold/amber
          const ar = clamp(g * 1.12 + 16, 0, 255);
          const ag = clamp(g * 0.92 + 4, 0, 255);
          const ab = clamp(b * 0.64, 0, 255);
          d[i] = clamp(r * (1 - k) + ar * k, 0, 255);
          d[i + 1] = clamp(g * (1 - k) + ag * k, 0, 255);
          d[i + 2] = clamp(b * (1 - k) + ab * k, 0, 255);
        } else {
          d[i] = clamp(r * 1.04 + 3, 0, 255);
          d[i + 1] = clamp(g * 0.99, 0, 255);
          d[i + 2] = clamp(b * 0.91, 0, 255);
        }
      }
    } else if (season === "zima") {
      // Crisp snowy winter:
      // 1) All grass/gardens/parks convert seamlessly to snowy white & powder-blue shadow (ZERO green seams on white snow!)
      // 2) Painted snow caps rest naturally on upper building roof edges & sunlit terracotta tiles
      // 3) Zero summer fruit/flowers on parks/planters!
      const isPitch = it?.id === "STD" || it?.id === "trening";
      const turf = sw === it?.w && (it.id === "06" || Object.hasOwn(BUILD_LIMIT, it.id) || it.isExtension);
      const isBuilding = !it?.isGround && !it?.isExtension && !it?.isPark && it?.id !== "lavicka" && it?.id !== "zahon" && it?.id !== "socha";
      // Track top opaque row per column for crisp top-ridge snow caps on buildings/towers/landmarks
      const topY = isBuilding ? new Int16Array(sw).fill(-1) : null;
      if (topY) {
        for (let px = 0; px < sw; px++) {
          for (let py = 0; py < sh; py++) {
            if (d[(py * sw + px) * 4 + 3] >= 120) { topY[px] = py; break; }
          }
        }
      }
      for (let py = 0; py < sh; py++) {
        for (let px = 0; px < sw; px++) {
          const i = (py * sw + px) * 4;
          const a = d[i + 3];
          if (a < 8) continue;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          // A. Grass / foliage / meadow transformation -> fresh sunlit winter snow with cool blue shadows
          // Sunlit grass has nearly equal red and green channels. Blend across
          // this transition on the parcel ground, leaving warm stone paths intact.
          const grass = turf && (py + y >= it.groundTop || it.id === "TR" || it.isExtension)
            ? clamp((g - r + 21) / 13, 0, 1) * clamp((g - b - .17 * g) / 20, 0, 1) : 0;
          if (grass || (g > r - 3 && g > b * 1.11)) {
            const wG = clamp((g - Math.max(r - 3, b * 1.08)) / 18, 0, 1);
            // Lighter grass -> crisp bright snow; deep shaded evergreen pine -> frost-dusted cool slate-pine
            const bright = clamp((lum - 52) / 108, 0, 1);
            const snowR = 148 + bright * 94;
            const snowG = 162 + bright * 84;
            const snowB = 182 + bright * 70;
            const k = Math.max(grass, wG * .94) * (isPitch ? .74 : 1);
            d[i] = clamp(r * (1 - k) + snowR * k, 0, 255);
            d[i + 1] = clamp(g * (1 - k) + snowG * k, 0, 255);
            d[i + 2] = clamp(b * (1 - k) + snowB * k, 0, 255);
            continue;
          }

          // B. Suppress bright summer flowers/berries in parks, flower planters, and pink bougainvillea on winter buildings!
          const isWarmFlower = (it?.isPark || it?.id === "zahon") && (r > g + 26 || (r > 180 && b > 140 && g < 130));
          const isPinkBougainvillea = isBuilding && r > 166 && b > 124 && g < r - 22 && (r + b) > (g * 2 + 46);
          if (isWarmFlower || isPinkBougainvillea) {
            const frost = isWarmFlower ? 0.78 : 0.72;
            d[i] = clamp(r * (1 - frost) + 226 * frost, 0, 255);
            d[i + 1] = clamp(g * (1 - frost) + 235 * frost, 0, 255);
            d[i + 2] = clamp(b * (1 - frost) + 247 * frost, 0, 255);
            continue;
          }

          // C. Soft snow caps along upper roof silhouettes and sunlit terracotta roofs on buildings
          let snowCap = 0;
          if (topY && topY[px] >= 0) {
            const distTop = py - topY[px];
            if (distTop >= 0 && distTop <= 5) {
              snowCap = Math.max(snowCap, (1 - distTop / 6) * (lum > 70 ? 0.76 : 0.42));
            }
          }
          // Upper-half sunlit terracotta/warm roofs get light frosted snow dusting
          if (isBuilding && it.id !== "GAR" && it.id !== "TR" && !isPitch && py < sh * 0.62 && r > g + 22 && r > b + 36 && lum > 102) {
            snowCap = Math.max(snowCap, 0.46);
          }

          // Cool crisp winter daylight balance on walls & stone
          let nr = r * 0.94 + lum * 0.04;
          let ng = g * 0.98 + lum * 0.03;
          let nb = b * 1.05 + 6;
          if (snowCap > 0) {
            nr = nr * (1 - snowCap) + 236 * snowCap;
            ng = ng * (1 - snowCap) + 243 * snowCap;
            nb = nb * (1 - snowCap) + 252 * snowCap;
          }
          d[i] = clamp(nr, 0, 255);
          d[i + 1] = clamp(ng, 0, 255);
          d[i + 2] = clamp(nb, 0, 255);
        }
      }
    }

    seasonBufCtx.putImageData(imgData, 0, 0);
    dstCtx.drawImage(seasonBuf, x, y, dw, dh);
  }

  function releaseSeasonBuf() {
    seasonBuf.width = 1;
    seasonBuf.height = 1;
  }

  // Phase 6: 4-phase Day/Night atmospheric grading (svitanie / den / sumrak / noc) + purchased festive night lights ("noc")
  function applyDayNightAtmosphere(g, phase, effectiveNight, drawnItems, revealed, festiveNight, season, extraLamps = []) {
    if (effectiveNight <= 0.02) return;
    const isDawn = phase === "svitanie" && effectiveNight < 0.96;
    const isDusk = phase === "sumrak" && effectiveNight < 0.96;
    const twilightPeak = Math.sin(clamp(effectiveNight, 0, 1) * Math.PI); // peaks at 0.5 during dawn/dusk

    // 1. Base atmospheric multiply pass tailored to dawn, dusk, or full Mediterranean night
    g.save();
    g.globalCompositeOperation = "multiply";
    if (isDawn) {
      // Soft rose-violet cool dawn shadow lifting into morning
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `rgba(196, 138, 168, ${(0.42 * twilightPeak + 0.34 * effectiveNight).toFixed(3)})`);
      grad.addColorStop(0.32, `rgba(218, 162, 152, ${(0.36 * twilightPeak + 0.28 * effectiveNight).toFixed(3)})`);
      grad.addColorStop(1, `rgba(74, 92, 152, ${(0.52 * effectiveNight).toFixed(3)})`);
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    } else if (isDusk) {
      // Rich golden-amber sunset sky & violet-blue twilight terrain
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `rgba(180, 96, 118, ${(0.48 * twilightPeak + 0.36 * effectiveNight).toFixed(3)})`);
      grad.addColorStop(0.28, `rgba(232, 146, 98, ${(0.42 * twilightPeak + 0.24 * effectiveNight).toFixed(3)})`);
      grad.addColorStop(1, `rgba(68, 72, 134, ${(0.56 * effectiveNight).toFixed(3)})`);
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    } else {
      // Deep crisp midnight blue (slightly crisper slate-indigo in winter)
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `rgba(16, 30, 74, ${(0.76 * effectiveNight).toFixed(3)})`);
      grad.addColorStop(0.26, `rgba(24, 44, 96, ${(0.68 * effectiveNight).toFixed(3)})`);
      grad.addColorStop(1, season === "zima"
        ? `rgba(34, 58, 112, ${(0.58 * effectiveNight).toFixed(3)})`
        : `rgba(28, 50, 104, ${(0.64 * effectiveNight).toFixed(3)})`);
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    }
    g.restore();

    // 2. Warm horizon glow band during dawn (peach-rose) or dusk (amber-coral)
    if ((isDawn || isDusk) && twilightPeak > 0.05) {
      g.save();
      g.globalCompositeOperation = "screen";
      const hy = isDawn ? 245 : 265;
      const hg = g.createLinearGradient(0, 0, 0, 560);
      if (isDawn) {
        hg.addColorStop(0, `rgba(255, 178, 152, ${(0.22 * twilightPeak).toFixed(3)})`);
        hg.addColorStop(0.48, `rgba(255, 208, 156, ${(0.34 * twilightPeak).toFixed(3)})`);
        hg.addColorStop(1, "rgba(255, 180, 130, 0)");
      } else {
        hg.addColorStop(0, `rgba(220, 110, 128, ${(0.18 * twilightPeak).toFixed(3)})`);
        hg.addColorStop(0.48, `rgba(255, 152, 86, ${(0.38 * twilightPeak).toFixed(3)})`);
        hg.addColorStop(1, "rgba(255, 130, 72, 0)");
      }
      g.fillStyle = hg;
      g.fillRect(0, 0, w, 560);
      // Warm sun reflection shimmer across horizon sea
      const sg = g.createRadialGradient(isDawn ? 2150 : 620, hy, 20, isDawn ? 2150 : 620, hy, 520);
      sg.addColorStop(0, isDawn ? `rgba(255, 228, 176, ${(0.32 * twilightPeak).toFixed(3)})` : `rgba(255, 182, 108, ${(0.36 * twilightPeak).toFixed(3)})`);
      sg.addColorStop(1, "rgba(255, 170, 90, 0)");
      g.fillStyle = sg;
      g.fillRect(0, 0, w, 560);
      g.restore();
    }

    // 3. Emissive warm lights STRICTLY on built structures, lamps, lighthouse, harbor & rocket (ZERO glow on empty land/sites!)
    const lampStrength = isDawn ? effectiveNight * 0.55 : isDusk ? Math.max(effectiveNight, 0.45) : effectiveNight;
    g.save();
    g.globalCompositeOperation = "screen";
    const glowPool = (lx, ly, lr, r, gr, b, al) => {
      const rad = g.createRadialGradient(lx, ly, Math.max(2, lr * 0.06), lx, ly, lr);
      rad.addColorStop(0, `rgba(${r},${gr},${b},${al.toFixed(3)})`);
      rad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
      g.fillStyle = rad;
      g.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
    };

    for (let layer = 0; layer < drawnItems.length; layer++) {
      const it = drawnItems[layer];
      if (it.isSite) continue;
      if (it.isShop && it.id === "lampa") {
        // Exact glass lantern positions in assets2k/shop/lampa.webp (162x102)
        for (const [lx, ly, bx] of [[it.x + 12, it.y + 20, it.x + 15], [it.x + 133, it.y + 20, it.x + 134]]) {
          glowPool(lx, ly, 28, 255, 214, 118, 0.72 * lampStrength);
          glowPool(lx, ly, 12, 255, 242, 186, 0.52 * lampStrength);
          glowPool(bx, it.y + 92, 22, 255, 198, 108, 0.24 * lampStrength);
        }
        continue;
      }
      if (it.isShop && it.id === "plaz") {
        // Exact lighthouse lantern chamber in assets2k/shop/plaz.webp (476x268)
        glowPool(it.x + 71, it.y + 31, 56, 255, 232, 148, 0.80 * lampStrength);
        glowPool(it.x + 71, it.y + 31, 16, 255, 248, 206, 0.72 * lampStrength);
        // Warm keeper's cottage windows
        if (effectiveNight > 0.22) {
          for (const [wx, wy, ww, wh] of [[it.x + 97, it.y + 108, 4, 6], [it.x + 114, it.y + 104, 4, 6]]) {
            glowPool(wx + ww * 0.5, wy + wh * 0.5, 13, 255, 198, 92, 0.42 * lampStrength);
            g.fillStyle = `rgba(255,232,148,${(0.68 * lampStrength).toFixed(3)})`;
            g.fillRect(wx, wy, ww, wh);
          }
          glowPool(it.x + 106, it.y + 111, 14, 255, 206, 110, 0.22 * lampStrength);
        }
        continue;
      }
      if (it.isShop && it.id === "lanovka") {
        // Upper mountain chalet warm windows
        if (effectiveNight > 0.22) {
          for (const [wx, wy] of [[it.x + 64, it.y + 24], [it.x + 89, it.y + 24]]) {
            glowPool(wx, wy, 16, 255, 206, 108, 0.58 * lampStrength);
            g.fillStyle = `rgba(255,234,156,${(0.72 * lampStrength).toFixed(3)})`;
            g.fillRect(wx - 2, wy - 2, 4, 4);
          }
        }
        // Lower station shelter warm lantern pools
        glowPool(it.x + 46, it.y + 253, 28, 255, 208, 114, 0.56 * lampStrength);
        glowPool(it.x + 28, it.y + 254, 18, 255, 202, 108, 0.42 * lampStrength);
        continue;
      }
      if (it.isShop && it.id === "raketa") {
        // Aviation red beacon at top of Mechazilla tower + warm launchpad & Starship uplighting
        glowPool(it.x + 80, it.y + 18, 22, 255, 92, 72, 0.68 * lampStrength);
        glowPool(it.x + 112, it.y + it.h - 32, 64, 255, 220, 152, 0.56 * lampStrength);
        glowPool(it.x + 118, it.y + 150, 56, 214, 232, 255, 0.28 * lampStrength);
        glowPool(it.x + 118, it.y + 82, 42, 214, 232, 255, 0.24 * lampStrength);
        continue;
      }
      if (it.isExtension && it.id === "pristav" && it.progress >= 2) {
        // Harbour office cottage warm windows (already built at progress >= 2)
        if (effectiveNight > 0.22) {
          for (const [wx, wy] of [[it.x + 45, it.y + 45], [it.x + 63, it.y + 47], [it.x + 72, it.y + 43]]) {
            glowPool(wx, wy, 15, 255, 206, 108, 0.52 * lampStrength);
            g.fillStyle = `rgba(255,232,150,${(0.62 * lampStrength).toFixed(3)})`;
            g.fillRect(wx - 2, wy - 2, 4, 4);
          }
        }
        // Crane cabin light (progress >= 4)
        if (it.progress >= 4) {
          glowPool(it.x + 152, it.y + 57, 24, 255, 214, 128, 0.55 * lampStrength);
        }
        // Moored cargo ship bridge, upper wheelhouse & front masthead light (progress >= 7)
        if (it.progress >= 7) {
          glowPool(it.x + 415, it.y + 76, 24, 255, 222, 138, 0.62 * lampStrength);
          glowPool(it.x + 428, it.y + 78, 24, 255, 216, 132, 0.52 * lampStrength);
          glowPool(it.x + 346, it.y + 56, 14, 255, 238, 174, 0.45 * lampStrength);
          glowPool(it.x + 425, it.y + 46, 12, 255, 212, 126, 0.48 * lampStrength);
        }
        continue;
      }
      if (it.isShop && it.id === "fontana") {
        // Scale the pool of light to the small basin by the football field.
        glowPool(it.x + it.w * .47, it.y + it.h * .57, it.w * .25, 118, 224, 255, .22 * lampStrength);
        continue;
      }
      if (it.id === "fontana") {
        // Subtle cool moonlit aqua water reflection strictly inside the central marble fountain basin (ZERO yellow window dots!)
        const fnt = data.fountain || { cx: it.x + it.w * 0.5, cy: it.y + it.h * 0.52 };
        glowPool(fnt.cx, fnt.cy - 2, 52, 118, 224, 255, 0.22 * lampStrength);
        continue;
      }
      if (it.isExtension || it.isPark || it.isShop) continue;

      if (it.lamps) {
        for (const [x, y] of it.lamps) glowPool(it.x + x, it.y + y, 20, 250, 243, 204, .62 * lampStrength);
      }
      // A playable pitch can exist before its floodlights are erected.
      if (it.id === "STD") {
        if (it.buildStep && it.buildStep < 3) continue;
        const sMul = festiveNight ? 0.58 : 0.34;
        glowPool(it.x + it.w * 0.24, it.y + it.h * 0.26, 46, 238, 246, 255, sMul * lampStrength);
        glowPool(it.x + it.w * 0.76, it.y + it.h * 0.26, 46, 238, 246, 255, sMul * lampStrength);
        continue;
      }
      if (it.id === "TR" || (it.buildStep && it.id.startsWith("F"))) continue;

      // Real painted window lighting strictly from verified data.windows[it.key] (ZERO dots on roofs, lawns, or walls!)
      if (effectiveNight > 0.22) {
        const wins = data.windows?.[it.key];
        if (wins && wins.length) {
          const coreAlpha = clamp((festiveNight ? 0.62 : 0.54) * lampStrength, 0, 0.70);
          const edgeAlpha = clamp((festiveNight ? 0.30 : 0.24) * lampStrength, 0, 0.38);
          const haloAlpha = clamp((festiveNight ? 0.30 : 0.22) * lampStrength, 0, 0.38);
          for (const [dx, dy, rw, rh] of wins) {
            const wx = it.x + dx;
            const wy = it.y + dy;
            const cx = wx + rw * 0.5;
            const cy = wy + rh * 0.5;
            // Windows of a rear building must never shine through a taller neighbour.
            let covered = false;
            for (let j = layer + 1; j < drawnItems.length && !covered; j++) {
              const front = drawnItems[j];
              if (front.x >= wx + rw || front.x + front.w <= wx || front.y >= wy + rh || front.y + front.h <= wy) continue;
              covered = hit(front, cx, cy) || hit(front, wx, wy) || hit(front, wx + rw - 1, wy) ||
                hit(front, wx, wy + rh - 1) || hit(front, wx + rw - 1, wy + rh - 1);
            }
            if (covered) continue;
            const rad = Math.max(9, Math.max(rw, rh) * 1.55);
            glowPool(cx, cy, rad, 255, 192, 86, haloAlpha);
            const pr = Math.max(2.5, Math.hypot(rw, rh) * 0.56);
            const wg = g.createRadialGradient(cx, cy, 0.5, cx, cy, pr);
            wg.addColorStop(0, `rgba(255, 236, 158, ${coreAlpha.toFixed(3)})`);
            wg.addColorStop(0.65, `rgba(255, 212, 118, ${(coreAlpha * 0.78).toFixed(3)})`);
            wg.addColorStop(1, `rgba(255, 186, 84, ${edgeAlpha.toFixed(3)})`);
            g.fillStyle = wg;
            if (g.roundRect) {
              g.beginPath();
              g.roundRect(wx, wy, rw, rh, Math.min(2, rw * 0.28, rh * 0.28));
              g.fill();
            } else {
              g.fillRect(wx, wy, rw, rh);
            }
          }
        }
      }
    }

    // 4. Purchased "noc" (Nočné osvetlenie z obchodu): clean plaza wash, turquoise-gold fountain basin & subtle edge kerbs
    // (Hanging garlands, stadium beams, harbour reflections & tower crowns render live in zive-mesto.js!)
    if (festiveNight && lampStrength > 0.12) {
      const fnt = data.fountain || { cx: 1360, cy: 826 };
      glowPool(fnt.cx, fnt.cy, 152, 255, 198, 102, 0.26 * lampStrength);
      glowPool(fnt.cx, fnt.cy + 2, 68, 76, 232, 214, 0.34 * lampStrength);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.2;
        const lx = fnt.cx + Math.cos(ang) * 122;
        const ly = fnt.cy + Math.sin(ang) * 74;
        glowPool(lx, ly, 24, 255, 214, 112, 0.50 * lampStrength);
        g.fillStyle = `rgba(255, 246, 208, ${(0.88 * lampStrength).toFixed(3)})`;
        g.beginPath(); g.arc(lx, ly, 2.0, 0, Math.PI * 2); g.fill();
      }
    }
    if (extraLamps.length > 0 && lampStrength > 0) {
      for (const lp of extraLamps) {
        if (!lp.foreground) {
          glowPool(lp.lx, lp.ly, 24, 255, 214, 118, 0.70 * lampStrength);
          glowPool(lp.lx, lp.ly, 10, 255, 242, 186, 0.50 * lampStrength);
          glowPool(lp.footX, lp.footY - 2, 20, 255, 198, 108, 0.24 * lampStrength);
        } else {
          glowPool(lp.footX, lp.footY - 2, 24, 255, 198, 108, (festiveNight ? 0.30 : 0.24) * lampStrength);
        }
      }
    }
    g.restore();
  }

  function drawPlannedParcelMarker(g, id, level, isSite, night) {
    const obj = objects[id];
    if (!obj?.poly) return;
    g.save();
    g.beginPath();
    obj.poly.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py));
    g.closePath();
    g.fillStyle = isSite
      ? (night ? "rgba(110,92,66,.52)" : "rgba(186,148,96,.48)")
      : (night ? "rgba(74,108,128,.55)" : "rgba(235,222,192,.62)");
    g.fill();
    g.strokeStyle = night ? "rgba(190,210,225,.75)" : "rgba(130,104,68,.75)";
    g.lineWidth = 2.5;
    g.stroke();
    g.restore();
  }

  function collectActiveRoadIds(levels, parks, growth, options) {
    const ids = new Set();
    for (const id of Object.keys(levels || {})) ids.add(id);
    for (const id of Object.keys(parks || {})) ids.add(id);
    for (const site of options?.staveniska || []) {
      if (site.id === "06") continue;
      if (site.stoji || site.postup > 0 || pilotSet.has(site.id)) ids.add(site.id);
    }
    for (const plot of growth?.land || []) ids.add(plot.id);
    const items = options?.items || {};
    if (items.lanovka) ids.add("SHOP:lanovka");
    if (items.raketa) ids.add("SHOP:raketa");
    if (items.plaz) ids.add("SHOP:plaz");
    return ids;
  }

  function resolveRevealedRoads(activeIds, garageBuilt) {
    const nonHome = [...activeIds].some(id => id !== "06");
    if (!nonHome) return { segments: [], plazas: [] };
    const roads = data.roads?.segments || [];
    const owned = part => part.owners.some(o => activeIds.has(o));
    const visible = new Set(roads.filter(owned).map(s => s.id));

    // Complete each branch back to the fountain along existing painted roads.
    // A connecting road must not activate its other owners or their side streets.
    if (visible.has("ne_factory_spine") || visible.has("ne_factory_upper_loop")) {
      visible.add("ne_factory_connector");
      visible.add("ne_harbor_drop");
    }
    if (visible.has("ne_harbor_drop")) visible.add("east_boulevard");
    if (visible.has("west_roundabout_to_north")) visible.add("west_boulevard");
    if (visible.has("north_link_01") || visible.has("north_mid_west")) visible.add("north_front_west");
    // The rear road of 03 meets the north-west crossing on the bend at 04.
    if (visible.has("north_skyline_03")) visible.add("north_skyline_04");
    if (visible.has("north_link_07") || visible.has("north_cross_ne")) visible.add("north_front_east");

    const segments = roads.filter(s => visible.has(s.id)).map(s => {
      if (s.id === "north_front_west") {
        const pts = s.pts.map(p => [...p]);
        pts[pts.length - 1] = [1360, 744];
        return { ...s, pts };
      }
      if (s.id === "north_front_east") {
        const pts = s.pts.map(p => [...p]);
        pts[0] = [1360, 744];
        return { ...s, pts };
      }
      if (s.id === "ne_factory_mid_cross") {
        if (!visible.has("ne_factory_lower_loop") && visible.has("ne_factory_upper_loop")) {
          return { ...s, pts: s.pts.slice(0, 2) };
        }
        if (!visible.has("ne_factory_upper_loop") && visible.has("ne_factory_lower_loop")) {
          return { ...s, pts: s.pts.slice(1) };
        }
      }
      return s;
    });
    // Connect NW corner [812, 718] -> north_mid_west [788, 636] without revealing the mountain road beyond D13.
    if (
      !visible.has("lanovka_mountain_road") &&
      (visible.has("north_mid_west") || visible.has("north_skyline_04")) &&
      (visible.has("west_roundabout_to_north") || visible.has("north_front_west"))
    ) {
      segments.push({
        id: "nw_mid_link",
        owners: ["02", "03", "04"],
        width: 17,
        pts: [[812, 718], [803, 676], [788, 636]],
      });
    }
    const plazas = (data.roads?.plazas || []).filter(p =>
      owned(p) || (p.id === "west_roundabout" && visible.has("west_roundabout_to_north"))
    );
    return { segments, plazas };
  }

  function create(canvas, onSelect = () => {}, fit = "contain") {
    const ctx = canvas.getContext("2d", { alpha: false });
    const pointers = new Map();
    const walker = fit === "cover" ? MestoChodza.create() : null;
    const companion = { species: null, x: 1344, y: 856, facing: 1, moving: false, pose: "idle", phase: 0, lift: 0, water: false, companion: true };
    function syncCompanion(dt, settleNow) {
      const sp = active?.options?.walkPet;
      const valid = (sp === "psik" || sp === "macka") ? sp : null;
      if (!valid || !walker) {
        companion.species = null;
        return;
      }
      const wp = walker.pose();
      const bx = wp.target ? -Math.sin(wp.heading || 0) * 16 : -16;
      const by = wp.target ? -Math.cos(wp.heading || 0) * 6 + 3 : 3;
      const tx = wp.x + bx;
      const ty = wp.y + by;
      if (companion.species !== valid || settleNow || motion.matches || Math.hypot(tx - companion.x, ty - companion.y) > 140) {
        companion.species = valid;
        companion.x = tx;
        companion.y = ty;
        companion.moving = false;
        companion.pose = "idle";
        companion.lift = 0;
        companion.phase = 0;
        companion.facing = wp.facing || 1;
        return;
      }
      if (dt <= 0) return;
      const dx = tx - companion.x;
      const dy = ty - companion.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4.5) {
        const speed = valid === "psik" ? 78 : 66;
        const step = Math.min(dist, speed * dt);
        companion.x += (dx / dist) * step;
        companion.y += (dy / dist) * step;
        companion.facing = dx >= 0 ? 1 : -1;
        companion.moving = true;
        companion.pose = "walk";
        companion.phase += dt * (valid === "psik" ? 9.5 : 7.8);
        companion.lift = -Math.abs(Math.sin(companion.phase)) * (valid === "psik" ? 2.1 : 1.0);
      } else {
        companion.moving = false;
        companion.pose = "idle";
        companion.lift = 0;
      }
    }
    const crowd = fit === "cover" && typeof MestoObyvatelia !== "undefined" ? MestoObyvatelia.create() : null;
    const animals = fit === "cover" && typeof MestoZvieratka !== "undefined" ? MestoZvieratka.create() : null;
    const cars = fit === "cover" && typeof MestoAuta !== "undefined" ? MestoAuta.create() : null;
    const doors = fit === "cover" && typeof MestoDvere !== "undefined" ? MestoDvere.create() : null;
    const playground = fit === "cover" && typeof MestoIhrisko !== "undefined" ? MestoIhrisko.create() : null;
    const reactions = fit === "cover" && typeof MestoReakcie !== "undefined" ? MestoReakcie.create() : null;
    const isUiBusy = () => document.body.classList.contains("math-open") || Boolean(document.querySelector("dialog[open]"));
    function resolveReactionTarget(id, model) {
      if (id.startsWith("ext:")) {
        const ext = extensions[id.slice(4)];
        const s3 = ext?.stages?.s3;
        if (s3) return { x: s3.x + s3.w * 0.5, y: s3.y + s3.h * 0.58, w: s3.w, h: s3.h };
        if (ext?.anchor) return { x: ext.anchor[0], y: ext.anchor[1], w: 150, h: 120 };
        return null;
      }
      const fac = model?.facades?.get(id);
      if (fac) return { x: fac.x + fac.w * 0.5, y: fac.y + fac.h * 0.62, w: fac.w, h: fac.h };
      const anchor = objects[id]?.anchor || data.parks?.[id]?.anchor;
      return anchor ? { x: anchor[0], y: anchor[1], w: 120, h: 110 } : null;
    }
    let lastAmbientKey = "";
    function syncAmbient(model = active) {
      if (fit !== "cover" || typeof MestoMiestneZvuky === "undefined") return;
      const onMapNow = (screen || document.body.dataset.pohlad) === "hra";
      const qOpen = Boolean(question?.open || document.querySelector("dialog.obyvatel-uloha[open]"));
      const night = Boolean(model?.night);
      const hasHarbour = Boolean((model?.harbourProgress || 0) > 0 || model?.growth?.land?.some(p => p?.id === "pristav"));
      const hasBeach = Boolean(model?.options?.items?.plaz);
      const wAudio = typeof MestoPocasie !== "undefined" ? MestoPocasie.sample(model, motion.matches ? 0 : clock, motion.matches) : null;
      const qR = wAudio ? Math.round(wAudio.rainAudio * 20) / 20 : 0;
      const qS = wAudio ? Math.round(wAudio.snowAudio * 20) / 20 : 0;
      const qF = wAudio ? Math.round(wAudio.fogAudio * 20) / 20 : 0;
      const key = `${Math.round(x / 6)}|${Math.round(y / 6)}|${Math.round(zoom * 20)}|${night ? 1 : 0}|${hasHarbour ? 1 : 0}|${hasBeach ? 1 : 0}|${onMapNow ? 1 : 0}|${qOpen ? 1 : 0}|${qR}|${qS}|${qF}`;
      if (key === lastAmbientKey) return;
      lastAmbientKey = key;
      MestoMiestneZvuky.updateLocation({ x, y, zoom, width: w, height: h, night, hasHarbour, hasBeach, onMap: onMapNow, questionOpen: qOpen, rainIntensity: qR, snowIntensity: qS, fogIntensity: qF });
    }
    let wasUiBusy = false;
    let streetCache = null, pressedCharacter = false, waveTimer;
    let version = 0, active = null, savedKey = "", pending;
    let zoom = 1, x = w / 2, y = h / 2, moved = false, pinch = null, initial = null, drag = null;
    let automaticView = true;
    let baking = false, homePatch = null;

    // Single reusable 2K scene canvas + tiny strip buffers (kept at 1x1 when idle -> 0 MiB!)
    const sceneCanvas = document.createElement("canvas");
    sceneCanvas.width = w; sceneCanvas.height = h;
    const sceneCtx = sceneCanvas.getContext("2d", { alpha: false });

    const roadMaskStrip = document.createElement("canvas");
    roadMaskStrip.width = 1; roadMaskStrip.height = 1;
    const roadMaskStripCtx = roadMaskStrip.getContext("2d");

    const roadStrip = document.createElement("canvas");
    roadStrip.width = 1; roadStrip.height = 1;
    const roadStripCtx = roadStrip.getContext("2d");

    // True peak bitmap RAM tracking across every compose() stage (including transient strips, viewport canvas & atlases!)
    let peakBytes = 0;
    let peakStage = "init";
    let peakBreakdown = [];
    let stageSnapshots = {};

    function snapshotBitmapRam(transientList = []) {
      const mib = b => Math.round((b / 1048576) * 100) / 100;
      const items = [];
      let total = 0;
      function add(name, bw, bh) {
        if (bw <= 1 && bh <= 1) return;
        const bytes = bw * bh * 4;
        total += bytes;
        items.push({ name, w: bw, h: bh, mib: mib(bytes) });
      }
      // 1. Composited 2K island canvas
      add("sceneCanvas", sceneCanvas.width, sceneCanvas.height);
      // 2. Visible viewport display canvas (e.g. 780x1688 = 5.02 MiB on mobile 390x844 DPR 2)
      add("displayCanvas", canvas.width, canvas.height);
      if (homePatch) {
        add("home:background", homePatch.base.width, homePatch.base.height);
        for (const { it, img } of homePatch.layers) add("home:" + it.id, img.width, img.height);
      }
      for (const node of document.querySelectorAll("#mesto-dialog canvas, #mesto-dialog img")) {
        add("shop:" + (node.className || node.localName), node.naturalWidth || node.width, node.naturalHeight || node.height);
      }
      // 3. Transient road strip & seasonal grading buffers (0 when released to 1x1)
      add("roadStrip", roadStrip.width, roadStrip.height);
      add("roadMaskStrip", roadMaskStrip.width, roadMaskStrip.height);
      add("seasonBuf", seasonBuf.width, seasonBuf.height);
      // 4. All cached decoded 2K images (actual naturalWidth x naturalHeight!)
      for (const [rel, img] of art2kLoaded.entries()) {
        // Avoid double-counting chodec-*.webp which is already accounted inside MestoKresba.bitmapMetrics()!
        if (rel.startsWith("chodec-")) continue;
        add("img2k:" + rel, img.naturalWidth || img.width, img.naturalHeight || img.height);
      }
      // 5. Transient images alive ONLY during current compose step (e.g. V1_roads_delta or V0)
      for (const tr of transientList) {
        if (!tr?.img) continue;
        add(tr.name, tr.img.naturalWidth || tr.img.width, tr.img.naturalHeight || tr.img.height);
      }
      // 6. Active tinted 06 house canvas cache & graded foreground lamp sprites
      for (const [k, c] of tintedHomeCache.entries()) {
        add("tinted06", c.width, c.height);
      }
      if (active?.lampPostSprites) {
        add("lampPostSprites", active.lampPostSprites.width, active.lampPostSprites.height);
      }
      // 7. Site thumbnail icons (144x96) and circular resident task medallions (64x64)
      if (sitePictures.size) {
        add("siteIcons(" + sitePictures.size + ")", 144 * sitePictures.size, 96);
      }
      if (taskBadgeIcons.size) {
        add("taskBadgeIcons(" + taskBadgeIcons.size + ")", 64 * taskBadgeIcons.size, 64);
      }
      for (const sp of landmarkBadgeCache.values()) {
        if (sp?.canvas) add("landmarkBadge:" + sp.id, sp.canvas.width, sp.canvas.height);
      }
      if (townFlagCache.canvas) {
        add("townFlagStrip", townFlagCache.canvas.width, townFlagCache.canvas.height);
      }
      // 8. Active atlases in MestoKresba (ozdoby, chodec-*, frameCache, tile cache)
      const km = typeof MestoKresba !== "undefined" && MestoKresba.bitmapMetrics ? MestoKresba.bitmapMetrics() : { bytes: 0, list: [] };
      total += km.bytes;
      for (const entry of km.list) items.push(entry);

      return { bytes: total, mib: mib(total), items };
    }

    function recordPeakRam(stage, transientList = []) {
      const snap = snapshotBitmapRam(transientList);
      stageSnapshots[stage] = snap.mib;
      if (snap.bytes > peakBytes) {
        peakBytes = snap.bytes;
        peakStage = stage;
        peakBreakdown = snap.items;
      }
      return snap;
    }

    const mobileView = matchMedia("(orientation:portrait) and (max-width:800px), (orientation:landscape) and (max-height:550px)");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let screen = document.body.dataset.pohlad;
    let portOpen = false;
    document.addEventListener("mesto:pristav", event => { portOpen = event.detail; resume(); });

    const fpsRing = [];
    function geometry() {
      const rect = canvas.getBoundingClientRect(), cw = rect.width, ch = rect.height;
      const base = Math.min(cw / w, ch / h);
      return { rect, cw, ch, base, s: base * zoom };
    }

    let frame = 0, previous = 0, clock = 0, lastPaintAt = 0, dirty = false, paintQueued = 0;
    function moving() {
      // Registration shows only the baked landscape, without live town layers.
      return !document.hidden && screen === "hra" && !motion.matches && !portOpen && Boolean(active);
    }

    function schedulePaint() {
      dirty = true;
      if (moving()) return;
      if (paintQueued) return;
      paintQueued = requestAnimationFrame(() => { paintQueued = 0; paint(); });
    }

    function clampView() {
      const { cw, ch, s } = geometry();
      if (!s) return;
      const halfX = Math.min(w / 2, cw / (2 * s)), halfY = Math.min(h / 2, ch / (2 * s));
      x = clamp(x, halfX, w - halfX);
      y = clamp(y, halfY, h - halfY);
    }

    function animate(now) {
      frame = 0;
      if (!moving()) {
        previous = 0;
        if (motion.matches && !document.hidden) onMotionChange();
        return;
      }
      if (!previous || now - previous >= 12) {
        const dt = previous ? Math.min(100, now - previous) / 1000 : 0;
        if (previous && now > previous) {
          fpsRing.push(1000 / (now - previous));
          if (fpsRing.length > 60) fpsRing.shift();
        }
        clock += dt; previous = now;
        const pose = walker?.pose();
        const uiBusy = isUiBusy();
        if (wasUiBusy && !uiBusy && screen === "hra") doors?.onReturn(motion.matches);
        if (reactions && (uiBusy !== wasUiBusy || (!uiBusy && screen === "hra" && reactions.hasPending()))) {
          reactions.onMapVisibility({ onMap: screen === "hra", uiBusy, reducedMotion: motion.matches, crowd, playground });
        }
        if (uiBusy !== wasUiBusy) syncAmbient();
        wasUiBusy = uiBusy;
        if (screen === "hra" && !uiBusy) {
          if (pose?.target || pose?.turning || pose?.wave != null) walker?.advance(dt);
          syncCompanion(dt, false);
          if (doors && active) doors.advance(dt, walker?.pose());
          if (crowd && active?.streets) crowd.advance(dt, Boolean(active.night));
          if (animals && active?.streets) animals.advance(dt, Boolean(active.night));
          if (playground && active) playground.advance(dt);
          if (reactions && active) reactions.advance(dt, crowd, playground);
          if (cars && active?.streets) {
            const peds = [];
            if (pose) peds.push(pose);
            if (crowd) for (const r of crowd.poses()) peds.push(r);
            cars.advance(dt, Boolean(active.night), peds);
          }
        }
        if (dirty || now - lastPaintAt >= 11) paint(now);
      }
      frame = requestAnimationFrame(animate);
    }

    function resume() {
      if (frame) cancelAnimationFrame(frame);
      if (paintQueued) { cancelAnimationFrame(paintQueued); paintQueued = 0; }
      frame = 0; previous = 0;
      if (motion.matches) { walker?.settle(); syncCompanion(0, true); crowd?.settle(); animals?.settle(); cars?.settle(); doors?.settle(); playground?.settle(); reactions?.settle(crowd, playground); stadiumFireworksAt = null; rocketFireAt = null; balloonFlareAt = null; if (active) { active.rocketFireAt = null; active.balloonFlareAt = null; } }
      if (moving()) frame = requestAnimationFrame(animate);
      else if (active) paint();
    }

    document.addEventListener("visibilitychange", resume);
    document.addEventListener("mestecko:stav", event => {
      const prev = screen;
      screen = event.detail.obrazovka;
      if (prev && prev !== "hra" && screen === "hra") doors?.onReturn(motion.matches);
      reactions?.onMapVisibility({ onMap: screen === "hra", uiBusy: isUiBusy(), reducedMotion: motion.matches, crowd, playground });
      syncAmbient();
      resume();
    });
    function finishWave() { clearTimeout(waveTimer); walker?.finishWave(); }
    const onMotionChange = () => { finishWave(); resume(); };
    if (motion.addEventListener) motion.addEventListener("change", onMotionChange);
    else if (motion.addListener) motion.addListener(onMotionChange);

    let houseFinishedAt = null;
    let stadiumFireworksAt = null;
    let rocketFireAt = null;
    let balloonFlareAt = null;
    function triggerRocketFire(playSound = true) {
      if (motion.matches || !active?.options?.items?.raketa) return false;
      rocketFireAt = clock;
      active.rocketFireAt = clock;
      if (playSound) document.dispatchEvent(new CustomEvent("mesto:zvuk", { detail: "rocketFire" }));
      if (moving() && !frame) frame = requestAnimationFrame(animate);
      paint();
      return true;
    }
    function triggerBalloonFlame(playSound = true) {
      if (motion.matches || !active?.options?.items?.balon) return false;
      balloonFlareAt = clock;
      active.balloonFlareAt = clock;
      if (playSound) document.dispatchEvent(new CustomEvent("mesto:zvuk", { detail: "balloonBurner" }));
      if (moving() && !frame) frame = requestAnimationFrame(animate);
      paint();
      return true;
    }
    function stadiumSkyTarget() {
      const a = objects["STD"]?.anchor || [2105, 960];
      return [a[0] + 140, a[1] + 20];
    }
    function triggerStadiumFireworks(playSound = false) {
      if (motion.matches || !active) return false;
      stadiumFireworksAt = clock;
      const [sx, sy] = stadiumSkyTarget();
      const { cw, ch, s } = geometry();
      if (s && (Math.abs(sx - x) * s > cw * 0.34 || Math.abs((sy - 70) - y) * s > ch * 0.32)) {
        automaticView = false;
        x = sx;
        y = sy - 70;
        clampView();
      }
      if (playSound && typeof MestoMinihrySfx !== "undefined" && typeof MestoMinihrySfx.play === "function") {
        MestoMinihrySfx.play("fireworks");
      }
      if (moving() && !frame) frame = requestAnimationFrame(animate);
      paint();
      return true;
    }
    document.addEventListener("mesto:stadion-ohnostroj", e => triggerStadiumFireworks(Boolean(e.detail?.sound)));
    const question = document.getElementById("otazkovy-dialog");
    const welcome = document.getElementById("uvitanie-dom");
    const dock = document.querySelector(".dok-pas .dok");
    const picker = document.getElementById("mapa-vyber");

    function houseFrame(rect, modal) {
      const cover = modal ? question : welcome;
      if (!cover || !cover.getClientRects().length) return null;
      const panel = cover.getBoundingClientRect();
      const side = panel.left - rect.left > rect.width * 0.31 && rect.right - panel.right < rect.width * 0.16;
      const freeWidth = side ? panel.left - rect.left : rect.width;
      const freeBottom = side ? rect.height : panel.top - rect.top;
      if (freeBottom <= 0 || freeWidth <= 0) return null;
      const [ax, ay] = objects["06"].anchor;
      if (modal) {
        // Keep the close-up of the construction phases behind a question.
        const scale = Math.min(freeWidth / 340, freeBottom / 230, 3.2);
        return { scale, midX: freeWidth / 2, midY: freeBottom * 0.52, ax, ay: ay - 36 };
      }

      // Frame the whole square in the space beside or above the welcome card.
      // The progress badge is in CSS pixels, the lot and the plaza in map pixels.
      const controls = dock?.getBoundingClientRect();
      const midX = freeWidth / 2;
      let top = controls && controls.left - rect.left < midX + 40 ? Math.max(0, controls.bottom - rect.top) : 0;
      if (picker && (canvas.matches(":focus-visible") || picker.matches(":focus-within"))) {
        top = Math.max(top, picker.getBoundingClientRect().bottom - rect.top);
      }
      const site = parts["06/Site"], fountain = data.fountain;
      const north = site.y, south = fountain.cy + fountain.outerRy + 12;
      const height = freeBottom - top;
      const margin = Math.min(24, Math.min(height, freeWidth) * 0.05);
      const badge = 38;
      const scale = Math.min((freeWidth - 2 * margin) / (2 * fountain.outerRx),
        (height - 2 * margin - badge) / (south - north), 2.2);
      return { scale, midX, midY: top + (height + badge) / 2, ax, ay: (north + south) / 2 };
    }

    if (fit === "cover" && question && welcome) {
      const layout = new ResizeObserver(() => {
        if (screen === "hra" && document.body.dataset.prvyDom) paint();
      });
      layout.observe(question); layout.observe(welcome);
      if (dock) layout.observe(dock);
      if (picker) {
        layout.observe(picker);
        canvas.parentElement.addEventListener("focusin", schedulePaint);
        canvas.parentElement.addEventListener("focusout", schedulePaint);
      }
    }

    const labelWidth = site => site.id === "06" ? 68 : site.postup ? 76 : 44;
    function siteLabel(site, cw, ch, s) {
      const [ax, ay] = siteAnchor(site);
      // The playable track extends above its original construction lot.
      const lv = active?.levels?.[site.id];
      const box = (lv && (site.id === "TR" || site.prestavba) && parts[`${site.id}/${lv}/body`]) || siteBounds(site);
      const topY = Math.min(box.y, ay - 60);
      const badge = { x: cw / 2 + (ax - x) * s, y: ch / 2 + (topY - y) * s - 22, w: labelWidth(site), h: 29, tip: 0 };
      if (s < 0.35 && badge.y >= 0) badge.y = Math.max(18, badge.y);
      // On a zoomed-out phone the garage label can cover the whole bend.
      // Place it beside the garage when there is no room above it.
      if (site.id === "GAR" && active?.levels.TR) {
        const track = parts[`TR/${active.levels.TR}/body`];
        const bottom = ch / 2 + (track.y + track.h - y) * s;
        if (badge.y - badge.h / 2 < bottom + 2) {
          const left = cw / 2 + (box.x - x) * s;
          const right = left + box.w * s;
          badge.side = left >= badge.w + 10 || right + badge.w + 10 > cw ? 1 : -1;
          badge.x = (badge.side === 1 ? left : right) - badge.side * (badge.w / 2 + 8);
          badge.y = ch / 2 + (box.y - y) * s;
        }
      }
      return badge;
    }

    function residentTaskTargets(dayArg) {
      const out = new Map();
      if (screen !== "hra" || !active?.options || document.body.dataset.prvyDom || typeof MestoUlohyObyvatelov === "undefined") {
        return out;
      }
      const day = dayArg || (typeof miestnyDatum === "function" ? miestnyDatum() : "");
      const roles = MestoUlohyObyvatelov.availableRoles(undefined, day);
      if (!roles.length) return out;
      const poses = crowd?.poses?.();
      for (let ri = 0; ri < roles.length; ri++) {
        const role = roles[ri];
        if (role === "kapitan") {
          if ((active.harbourProgress || 0) >= 12) out.set("uloha/kapitan", [...MestoUlohyObyvatelov.CAPTAIN_WORLD]);
        } else if (poses && poses.length) {
          let p = null;
          for (let pi = 0; pi < poses.length; pi++) {
            if (poses[pi].id === role && !poses[pi].goingHome) { p = poses[pi]; break; }
          }
          if (!p) continue;
          const sc = typeof MestoChodza !== "undefined" && MestoChodza.scaleAt ? MestoChodza.scaleAt(p.y) : 1;
          out.set("uloha/" + role, [p.x, p.y - 288 * sc]);
        }
      }
      return out;
    }

    function ensureTaskBadgeIcon(role) {
      if (taskBadgeIcons.has(role) || taskBadgeLoading.has(role)) return;
      if ((taskBadgeRetryAt.get(role) || 0) > Date.now()) return;
      const rel = TASK_BADGE_FILES[role];
      if (!rel) return;
      taskBadgeLoading.add(role);
      picture2k(rel, false, assetRoot2k() + rel).then(img => {
        const c = document.createElement("canvas");
        c.width = 64; c.height = 64;
        const g = c.getContext("2d");
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
        g.drawImage(img, 0, 0, 64, 64);
        zeroCanvasBorder(g, 64, 64);
        taskBadgeRetryAt.delete(role);
        taskBadgeIcons.set(role, c);
        schedulePaint();
      }).catch(() => {
        taskBadgeRetryAt.set(role, Date.now() + 30000);
      }).finally(() => {
        taskBadgeLoading.delete(role);
      });
    }

    function residentTaskBadges(cw, ch, s, cx = x, cy = y) {
      const list = [];
      const r = 14;
      const day = typeof miestnyDatum === "function" ? miestnyDatum() : "";
      const targets = residentTaskTargets(day);
      if (!targets.size) return list;
      const total = typeof MestoUlohyObyvatelov !== "undefined" ? (MestoUlohyObyvatelov.STEPS_PER_STORY || 3) : 3;
      for (const [id, pt] of targets) {
        const bx = cw / 2 + (pt[0] - cx) * s;
        // Lift bubble center strictly above the head/crates in screen pixels so the sprite stays 100% visible at any zoom.
        const by = ch / 2 + (pt[1] - cy) * s - (r + 9);
        if (bx < -28 || bx > cw + 28 || by < -28 || by > ch + 28) continue;
        const role = id.slice(6);
        ensureTaskBadgeIcon(role);
        const step = typeof MestoUlohyObyvatelov !== "undefined" && MestoUlohyObyvatelov.stepOf
          ? MestoUlohyObyvatelov.stepOf(undefined, role, day)
          : 0;
        list.push({ role, id, wx: pt[0], wy: pt[1], x: bx, y: by, r, step, total });
      }
      return list;
    }

    function drawResidentTaskBadge(b, idx, dpr) {
      const bob = motion.matches ? 0 : Math.sin(clock * 2.6 + idx * 1.9) * 2.0;
      const r = b.r;
      const rimCol = active?.night ? "#e8b85c" : "#c79645";
      const med = taskBadgeIcons.get(b.role);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(b.x, b.y + bob);
      // Soft ground shadow
      ctx.fillStyle = "rgba(18, 36, 34, 0.22)";
      ctx.beginPath();
      ctx.ellipse(0, r + 4.5, 8.0, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      if (active?.night) {
        const halo = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r + 6);
        halo.addColorStop(0, "rgba(255, 214, 128, 0.36)");
        halo.addColorStop(1, "rgba(255, 214, 128, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Seamless pointer tip below circle
      ctx.fillStyle = "#f5e7ca";
      ctx.beginPath();
      ctx.moveTo(-4.8, r - 2.5);
      ctx.lineTo(0, r + 5.0);
      ctx.lineTo(4.8, r - 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.65;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-4.6, r - 1.5);
      ctx.lineTo(0, r + 5.0);
      ctx.lineTo(4.6, r - 1.5);
      ctx.stroke();

      if (med) {
        // Painted circular Variant B medallion (64x64 downsampled with high smoothing)
        const d = (r + 1.5) * 2;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(med, -d / 2, -d / 2, d, d);
      } else {
        // Instant fallback while medallion WebP loads
        ctx.fillStyle = "#fff9eb";
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (b.role === "pekar") {
          ctx.fillStyle = "#d98b34";
          ctx.strokeStyle = "#8a4b14";
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.ellipse(-0.8, 1.3, 6.4, 4.0, -0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = "#f7cf86";
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(-3.8, 0); ctx.lineTo(-2.1, 2.6);
          ctx.moveTo(-0.8, -0.9); ctx.lineTo(0.8, 1.9);
          ctx.moveTo(2.1, -1.4); ctx.lineTo(3.6, 1.0);
          ctx.stroke();
          ctx.strokeStyle = "#17594b";
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          ctx.moveTo(4.0, -6.3); ctx.lineTo(4.0, -2.3);
          ctx.moveTo(2.0, -4.3); ctx.lineTo(6.0, -4.3);
          ctx.stroke();
        } else if (b.role === "babka") {
          ctx.strokeStyle = "#487447";
          ctx.lineWidth = 1.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-3, 5); ctx.quadraticCurveTo(0, -1, 3, -5);
          ctx.stroke();
          ctx.fillStyle = "#8b6cb2";
          for (const [lx, ly] of [[2, -5], [0, -2], [3.5, -2.5], [-1.5, 0.5]]) {
            ctx.beginPath(); ctx.arc(lx, ly, 1.9, 0, Math.PI * 2); ctx.fill();
          }
        } else if (b.role === "dievca") {
          ctx.fillStyle = "#b5852e";
          ctx.strokeStyle = "#7f5818";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(-2.0, 3.8, 3.0, 2.2, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(0.6, 3.2); ctx.lineTo(0.6, -5.5); ctx.quadraticCurveTo(5.0, -3.5, 4.0, 0.5);
          ctx.stroke();
        } else {
          ctx.strokeStyle = "#1c4e6b";
          ctx.lineWidth = 1.65;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.arc(0, -5.4, 1.9, 0, Math.PI * 2);
          ctx.moveTo(0, -3.5); ctx.lineTo(0, 5.4);
          ctx.moveTo(-4.0, -1.4); ctx.lineTo(4.0, -1.4);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 1.2, 4.7, 0.25 * Math.PI, 0.75 * Math.PI);
          ctx.stroke();
        }
      }
      if (b.step > 0 && b.step < (b.total || 3)) {
        const label = `${b.step}/${b.total || 3}`;
        ctx.fillStyle = "#fff4d2";
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(1, 3, 21, 12, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#17493e";
        ctx.font = "700 8.5px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, 11.5, 9.2);
      }
      ctx.restore();
    }

    function resolveActiveFestival(levels) {
      if (!levels || !levels["06"] || typeof MestoSviatky === "undefined") return null;
      const fest = MestoSviatky.activeFestival(MestoSviatky.todayDate(), MestoSviatky.FESTIVAL_SPAN_DAYS ?? 1);
      if (!fest) return null;
      const beachSet = fest.beachSet || MestoSviatky.beachSetFor?.(fest) || "tradicia";
      return {
        id: fest.id,
        date: fest.date,
        dayOffset: fest.dayOffset || 0,
        flag: fest.flag || "🌍",
        icon: fest.icon || "🎉",
        theme: fest.theme || "heritage",
        beachSet,
        file: `sviatky/plaz_${beachSet}.webp`,
        ...FESTIVAL_BEACH,
      };
    }

    function festivalBadge(cw, ch, s, cx = x, cy = y) {
      const f = active?.festival;
      if (screen !== "hra" || !f || document.body.dataset.prvyDom) return null;
      const [ax, ay] = f.badgeAnchor || [f.x + f.w * 0.5, f.y + 14];
      const bx = cw / 2 + (ax - cx) * s;
      const by = ch / 2 + (ay - cy) * s - 22;
      const r = 16;
      if (bx < -36 || bx > cw + 36 || by < -36 || by > ch + 36) return null;
      const done = Boolean(typeof MestoSlavnosti !== "undefined" && MestoSlavnosti.isDone?.(undefined, f));
      return { id: "slavnost", x: bx, y: by, r, icon: f.icon || "🎉", flag: f.flag || "", beachSet: f.beachSet, done };
    }

    function drawFestivalBadge(b, dpr) {
      const bob = motion.matches ? 0 : Math.sin(clock * 2.1 + 0.8) * 2.2;
      const r = b.r;
      const rimCol = active?.night ? "#f3c766" : "#c78e34";
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(b.x, b.y + bob);
      ctx.fillStyle = "rgba(18, 36, 34, 0.24)";
      ctx.beginPath();
      ctx.ellipse(0, r + 5, 9, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      if (active?.night) {
        const halo = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, r + 8);
        halo.addColorStop(0, "rgba(255, 210, 110, 0.44)");
        halo.addColorStop(1, "rgba(255, 210, 110, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f5e3be";
      ctx.beginPath();
      ctx.moveTo(-5, r - 2.5);
      ctx.lineTo(0, r + 5.5);
      ctx.lineTo(5, r - 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 1.7;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-4.8, r - 1.5);
      ctx.lineTo(0, r + 5.5);
      ctx.lineTo(4.8, r - 1.5);
      ctx.stroke();

      const bg = ctx.createRadialGradient(-3, -4, 2, 0, 0, r);
      bg.addColorStop(0, "#fffdf5");
      bg.addColorStop(1, b.beachSet === "zima" ? "#eaf2fa" : "#f7e3bb");
      ctx.fillStyle = bg;
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = "16px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.icon, 0, 1);

      if (b.done) {
        ctx.fillStyle = "#176b56";
        ctx.strokeStyle = "#fff9eb";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(r - 2, -r + 3, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 8.5px system-ui, sans-serif";
        ctx.fillText("✓", r - 2, -r + 3.5);
      }
      ctx.restore();
    }

    function landmarkAnchors() {
      if (screen !== "hra" || !active?.levels || document.body.dataset.prvyDom) return EMPTY_ARR;
      if (active._landmarkAnchors) return active._landmarkAnchors;
      const sites = active.options?.staveniska;
      const hasSites = Array.isArray(sites) && sites.length > 0;
      const out = [];
      for (let i = 0; i < LANDMARK_DEFS.length; i++) {
        const [id, icon] = LANDMARK_DEFS[i];
        const ready = id === "02" ? typeof MestoHudobnaSkola !== "undefined" : (id === "26" ? typeof MestoAtelier !== "undefined" : typeof MestoKronika !== "undefined");
        if (!ready) continue;
        const lv = Number(active.levels[id]) || 0;
        if (lv <= 0) continue;
        if (hasSites && sites.some(st => st.id === id)) continue;
        const p = parts[`${id}/${lv}/body`] || parts[`${id}/1/body`];
        if (!p) continue;
        out.push({ id, icon, ax: p.x + p.w * 0.5, ay: Math.max(p.y - 4, p.footY - 142), wy: p.footY, r: 14 });
      }
      active._landmarkAnchors = out.length ? out : EMPTY_ARR;
      return active._landmarkAnchors;
    }

    function landmarkBadges(cw, ch, s, cx = x, cy = y) {
      const anchors = landmarkAnchors();
      if (!anchors.length) return EMPTY_ARR;
      const out = [];
      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i];
        const bx = cw / 2 + (a.ax - cx) * s;
        const by = ch / 2 + (a.ay - cy) * s;
        if (bx < -36 || bx > cw + 36 || by < -36 || by > ch + 36) continue;
        out.push({ id: a.id, icon: a.icon, x: bx, y: by, r: a.r, wx: a.ax, wy: a.wy });
      }
      return out;
    }

    function getLandmarkBadgeSprite(id, icon, r, night, dpr) {
      const prev = landmarkBadgeCache.get(id);
      if (prev && prev.icon === icon && prev.r === r && prev.night === night && prev.dpr === dpr) {
        return prev;
      }
      const cw = 48, ch = 50, cx = 24, cy = 23;
      const c = prev?.canvas || document.createElement("canvas");
      const pw = Math.ceil(cw * dpr), ph = Math.ceil(ch * dpr);
      if (c.width !== pw) c.width = pw;
      if (c.height !== ph) c.height = ph;
      const g = c.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, pw, ph);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.translate(cx, cy);
      const rimCol = night ? "#f3c766" : "#c78e34";
      g.fillStyle = "rgba(18, 36, 34, 0.24)";
      g.beginPath();
      g.ellipse(0, r + 4.5, 8, 2.6, 0, 0, Math.PI * 2);
      g.fill();
      if (night) {
        const halo = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r + 7);
        halo.addColorStop(0, "rgba(255, 210, 110, 0.44)");
        halo.addColorStop(1, "rgba(255, 210, 110, 0)");
        g.fillStyle = halo;
        g.beginPath();
        g.arc(0, 0, r + 7, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#f5e3be";
      g.beginPath();
      g.moveTo(-4.5, r - 2.2);
      g.lineTo(0, r + 5);
      g.lineTo(4.5, r - 2.2);
      g.closePath();
      g.fill();
      g.strokeStyle = rimCol;
      g.lineWidth = 1.6;
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(-4.3, r - 1.3);
      g.lineTo(0, r + 5);
      g.lineTo(4.3, r - 1.3);
      g.stroke();

      const bg = g.createRadialGradient(-2.5, -3.5, 1.5, 0, 0, r);
      bg.addColorStop(0, "#fffdf5");
      bg.addColorStop(1, "#f7e3bb");
      g.fillStyle = bg;
      g.strokeStyle = rimCol;
      g.lineWidth = 1.9;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.font = "15px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(icon, 0, 0.8);
      const entry = { id, icon, r, night, dpr, cx, cy, canvas: c };
      landmarkBadgeCache.set(id, entry);
      return entry;
    }

    function drawLandmarkBadges(cw, ch, s, cx, cy, dpr) {
      const anchors = landmarkAnchors();
      if (!anchors.length) return;
      const night = Boolean(active?.night);
      let opened = false;
      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i];
        const bx = cw / 2 + (a.ax - cx) * s;
        const by = ch / 2 + (a.ay - cy) * s;
        if (bx < -36 || bx > cw + 36 || by < -36 || by > ch + 36) continue;
        const sp = getLandmarkBadgeSprite(a.id, a.icon, a.r, night, dpr);
        if (!opened) {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.imageSmoothingEnabled = false;
          opened = true;
        }
        ctx.drawImage(sp.canvas, Math.round((bx - sp.cx) * dpr), Math.round((by - sp.cy) * dpr));
      }
      if (opened) ctx.restore();
    }

    function townFlagSites() {
      if (screen !== "hra" || !active?.options?.townCrest || typeof AtelierRules === "undefined" || document.body.dataset.prvyDom) return EMPTY_ARR;
      if (active._flagSites) return active._flagSites;
      const sites = [];
      if ((Number(active.levels?.["06"]) || 0) > 0) sites.push({ id: "06", x: 1492, y: 730 });
      if ((Number(active.levels?.STD) || 0) > 0) sites.push({ id: "STD", x: 2088, y: 1044 });
      if ((Number(active.harbourProgress) || 0) >= 6) sites.push({ id: "pristav", x: 2165, y: 720 });
      active._flagSites = sites.length ? sites : EMPTY_ARR;
      return active._flagSites;
    }

    function getTownFlagStrip(crest, night) {
      const key = [crest.shape, crest.pattern, crest.c1, crest.c2, crest.sym, crest.border, night ? "n" : "d"].join(":");
      if (townFlagCache.key === key && townFlagCache.canvas) return townFlagCache.canvas;
      const c = townFlagCache.canvas || document.createElement("canvas");
      const fw = 32, fh = 46;
      c.width = fw * 4;
      c.height = fh;
      const g = c.getContext("2d");
      g.clearRect(0, 0, c.width, c.height);
      if (night) g.filter = "brightness(0.82)";
      for (let i = 0; i < 4; i++) {
        AtelierRules.drawFlagCanvas(g, crest, i * fw, 0, fw, fh, (i / 4) * Math.PI * 2);
      }
      g.filter = "none";
      townFlagCache = { key, canvas: c };
      return c;
    }

    function paint(at) {
      // The visible canvas already holds the last complete frame. Never copy a
      // half-baked terrain, even on a resize, a manual paint or a late load.
      if (baking) return;
      const { rect, cw, ch, base } = geometry();
      if (!base) return;
      dirty = false;
      lastPaintAt = typeof at === "number" ? at : performance.now();
      const cover = Math.max(cw / w, ch / h);
      if (automaticView) {
        if (fit === "cover" && (screen === "jazyk" || screen === "vek")) {
          // On phones, keep the eastern cove behind both forms. In a panorama
          // leave the public square to the right of the age and grade fields.
          const coast = mobileView.matches || cw <= ch;
          const scale = Math.max(cover, cw / (coast ? 1160 : w * 0.83));
          zoom = scale / base;
          x = coast ? w * 0.835 : w / 2 - cw * 0.1 / scale;
          y = h * (coast ? 0.46 : 0.52);
        } else if (fit === "cover" && mobileView.matches) {
          const scale = Math.max(cover, Math.min(cw / 960, ch / 1380));
          zoom = clamp(scale / base, 1, 5);
          x = 1360; y = 780;
        } else {
          zoom = fit === "cover" ? clamp(cover / base, 1, 5) : 1;
          x = w / 2; y = h / 2;
        }
      }
      const intro = fit === "cover" && screen === "hra" && document.body.dataset.prvyDom;
      const modal = intro === "stavba" && question?.open;
      const focus = intro && (modal || automaticView) && houseFrame(rect, modal);
      if (focus && !modal) {
        zoom = clamp(Math.max(cover, focus.scale) / base, 1, 5);
        x = focus.ax + (cw / 2 - focus.midX) / (base * zoom);
        y = focus.ay + (ch / 2 - focus.midY) / (base * zoom);
      }
      const s = modal && focus ? focus.scale : base * zoom;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      const halfX = Math.min(w / 2, cw / (2 * s)), halfY = Math.min(h / 2, ch / (2 * s));
      if (!modal) { x = clamp(x, halfX, w - halfX); y = clamp(y, halfY, h - halfY); }
      syncAmbient();
      const cx = modal && focus ? focus.ax + (cw / 2 - focus.midX) / s : x;
      const cy = modal && focus ? focus.ay + (ch / 2 - focus.midY) / s : y;
      if (typeof FactoryWorkshop !== "undefined") FactoryWorkshop.placeCrate({ cw, ch, s, x, y });

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (active) {
        const left = cw / 2 - cx * s, top = ch / 2 - cy * s;
        const right = left + w * s, bottom = top + h * s;
        const sx = clamp(-left / s, 0, w);
        const sy = clamp(-top / s, 0, h);
        const ex = clamp((cw - left) / s, 0, w);
        const ey = clamp((ch - top) / s, 0, h);
        const sw = ex - sx, sh = ey - sy;
        const dx = left + sx * s, dy = top + sy * s, dw = sw * s, dh = sh * s;
        const hasMargin = left > 0.5 || top > 0.5 || right < cw - 0.5 || bottom < ch - 0.5;
        const modalCovered = Boolean(document.querySelector("#mesto-dialog[open], #rodic-dialog[open], #napoveda[open], #profil-dialog[open]"));
        const wTime = motion.matches ? 0 : clock;
        const wNow = (!modalCovered && active.options && typeof MestoPocasie !== "undefined")
          ? MestoPocasie.sample(active, wTime, motion.matches)
          : null;
        if (hasMargin) {
          if (typeof MestoProstredie !== "undefined" && typeof MestoProstredie.drawSeamlessBackdrop === "function") {
            MestoProstredie.drawSeamlessBackdrop(ctx, active, { cw, ch, left, top, right, bottom, sx, sy, sw, sh, dx, dy, dw, dh, s, modalCovered }, wTime, motion.matches, wNow);
          } else {
            ctx.fillStyle = active.night ? "#11243b" : "#3a92ba";
            ctx.fillRect(0, 0, cw, ch);
          }
        }
        if (sw > 0 && sh > 0) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "medium";
          ctx.drawImage(active.scene, sx, sy, sw, sh, dx, dy, dw, dh);
        }

        if (active.options) {
          const view = { left: cx - halfX, right: cx + halfX, top: cy - halfY, bottom: cy + halfY, scale: s };
          ctx.save();
          ctx.translate(left, top);
          ctx.scale(s, s);
          syncCompanion(0, false);
          MestoKresba.draw(ctx, active, clock, motion.matches, walker?.pose(), 1, null, view, crowd?.poses(), animals?.poses(), cars?.poses(), doors?.poses(), playground?.poses(), reactions?.poses(), companion.species ? companion : null);
          ctx.restore();
          if (hasMargin && top > 20 && !modalCovered && typeof MestoProstredie !== "undefined" && typeof MestoProstredie.drawSeamlessSkyClouds === "function") {
            MestoProstredie.drawSeamlessSkyClouds(ctx, active, { cw, ch, left, top, right, bottom, s }, wTime, motion.matches, wNow);
          }
          if (typeof MestoPocasie !== "undefined" && !modalCovered && wNow) {
            MestoPocasie.drawScreenOverlay(ctx, active, wTime, motion.matches, cw, ch, wNow);
          }
        }
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, ch);
        bg.addColorStop(0, "#5ca9d6");
        bg.addColorStop(0.5, "#3a92ba");
        bg.addColorStop(1, "#177b93");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cw, ch);
      }

      if (modal) return;
      if (houseFinishedAt !== null && (motion.matches || clock - houseFinishedAt >= 1.85)) houseFinishedAt = null;
      if (houseFinishedAt !== null && intro === "bonus" && !question?.open) {
        ctx.save();
        ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cw / 2 - x * s), dpr * (ch / 2 - y * s));
        MestoUvodnyDom.celebrate(ctx, clock - houseFinishedAt, ...objects["06"].anchor);
        ctx.restore();
      }
      if (stadiumFireworksAt !== null && (motion.matches || clock - stadiumFireworksAt >= (globalThis.MestoOhnostroj?.ISLAND_DURATION || 6.0))) {
        stadiumFireworksAt = null;
      }
      if (rocketFireAt !== null && (motion.matches || clock - rocketFireAt >= 4.5 || !active?.options?.items?.raketa)) {
        rocketFireAt = null;
      }
      if (balloonFlareAt !== null && (motion.matches || clock - balloonFlareAt >= 2.2 || !active?.options?.items?.balon)) {
        balloonFlareAt = null;
      }
      if (active) {
        active.rocketFireAt = rocketFireAt;
        active.balloonFlareAt = balloonFlareAt;
      }
      if (stadiumFireworksAt !== null && active?.options && typeof MestoOhnostroj !== "undefined") {
        const [sx, sy] = stadiumSkyTarget();
        ctx.save();
        ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cw / 2 - x * s), dpr * (ch / 2 - y * s));
        MestoOhnostroj.draw(ctx, clock - stadiumFireworksAt, {
          cx: sx, cy: sy, spreadX: 185, spreadY: 112, scale: 1.32,
          night: Boolean(active.night || (active.nightFraction || 0) > 0.35),
          mode: "island",
        });
        ctx.restore();
      }

      const taskBadges = residentTaskBadges(cw, ch, s, cx, cy);
      for (let bi = 0; bi < taskBadges.length; bi++) {
        drawResidentTaskBadge(taskBadges[bi], bi, dpr);
      }
      const festBadge = festivalBadge(cw, ch, s, cx, cy);
      if (festBadge) drawFestivalBadge(festBadge, dpr);
      const flags = townFlagSites();
      if (flags.length) {
        const strip = getTownFlagStrip(active.options.townCrest, Boolean(active.night));
        const frameIdx = motion.matches ? 0 : (Math.floor(clock * 4.5) % 4);
        ctx.save();
        ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cw / 2 - cx * s), dpr * (ch / 2 - cy * s));
        for (let fi = 0; fi < flags.length; fi++) {
          const fl = flags[fi];
          ctx.drawImage(strip, frameIdx * 32, 0, 32, 46, fl.x - 6, fl.y - 44, 32, 46);
        }
        ctx.restore();
      }
      drawLandmarkBadges(cw, ch, s, cx, cy, dpr);

      for (const site of screen === "hra" ? active?.options?.staveniska || [] : []) {
        const badge = siteLabel(site, cw, ch, s);
        const rimCol = active?.night ? "#e8b85c" : "#c79645";
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(badge.x, badge.y);
        // Soft shadow under pill matching resident bubbles
        ctx.save();
        ctx.shadowColor = active?.night ? "rgba(8, 16, 28, 0.45)" : "rgba(18, 36, 34, 0.22)";
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 2;
        const bg = ctx.createLinearGradient(0, -badge.h / 2, 0, badge.h / 2);
        bg.addColorStop(0, "#fffcf4");
        bg.addColorStop(1, "#f5e7ca");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(-badge.w / 2, -badge.h / 2, badge.w, badge.h, 9);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.85;
        ctx.beginPath();
        ctx.roundRect(-badge.w / 2, -badge.h / 2, badge.w, badge.h, 9);
        ctx.stroke();
        // Seamless pointer tip matching the bottom parchment tone
        ctx.save();
        if (badge.side) ctx.rotate(-badge.side * Math.PI / 2);
        const edge = (badge.side ? badge.w : badge.h) / 2;
        ctx.fillStyle = "#f5e7ca";
        ctx.beginPath();
        ctx.moveTo(badge.tip - 5, edge - 2);
        ctx.lineTo(badge.tip, edge + 6);
        ctx.lineTo(badge.tip + 5, edge - 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.65;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(badge.tip - 4.8, edge - 0.5);
        ctx.lineTo(badge.tip, edge + 6);
        ctx.lineTo(badge.tip + 4.8, edge - 0.5);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "#17493e";
        ctx.font = "bold 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const icon = active.siteIcons?.get(site.id);
        if (icon) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          if (site.postup) {
            ctx.drawImage(icon, -badge.w / 2 + 4, -12, 36, 24);
            ctx.font = "bold 12px system-ui, sans-serif";
            ctx.fillText(site.postup + "/" + site.prah, 19.5, 0.5);
          } else {
            ctx.drawImage(icon, -18, -12, 36, 24);
          }
        } else {
          ctx.fillText(site.postup + " / " + site.prah, 0, 1);
        }
        ctx.restore();
      }
    }

    function world(cx, cy) {
      const { rect, cw, ch, s } = geometry();
      return [x + (cx - rect.left - cw / 2) / s, y + (cy - rect.top - ch / 2) / s];
    }
    function setZoom(f, cx, cy) {
      const { rect, cw, ch } = geometry();
      if (cx == null) cx = rect.left + cw / 2;
      if (cy == null) cy = rect.top + ch / 2;
      const before = world(cx, cy);
      automaticView = false;
      zoom = clamp(f, 1, 5);
      const after = world(cx, cy);
      x += before[0] - after[0];
      y += before[1] - after[1];
      clampView();
      schedulePaint();
    }

    const distinctGarage = (site, model) => site.id === "GAR" && site.stoji && [1, 2, 3, 4, 5].includes(model.levels?.GAR);

    // P0-1 FIX: Unified single reverse-draw-order pass across ALL visible buildings & sites together!
    // Front buildings (higher footY, e.g. 06=L2/L5) ALWAYS win over occluded rear sites (e.g. 05=Site)!
    function pick(wx, wy, model = active) {
      if (!model || wx < 0 || wy < 0 || wx >= w || wy >= h) return null;
      for (let i = model.drawnItems.length - 1; i >= 0; i--) {
        const it = model.drawnItems[i];
        if (it.isSite) {
          if (it.id === "GAR" && distinctGarage(it.site, model)) continue;
          if (it.pilot) {
            if (hit(it, wx, wy) || (it.homeFrame && hit(it.homeFrame, wx, wy))) return "stavba/" + it.id;
          } else {
            if (wx >= it.x && wx < it.x + it.w && wy >= it.y && wy < it.y + it.h) return "stavba/" + it.id;
          }
        } else if (it.isExtension) {
          if (it.progress === 0) {
            if (wx >= it.x && wx < it.x + it.w && wy >= it.y && wy < it.y + it.h) return it.pickId;
          } else if (hit(it, wx, wy)) {
            return it.pickId;
          }
        } else if (it.isFestival) {
          if (wx >= it.x + 8 && wx < it.x + it.w - 8 && wy >= it.y + 14 && wy < it.y + it.h - 4) return "slavnost";
        } else if (it.isShop) {
          if (hit(it, wx, wy)) return it.pickId;
        } else {
          if (it.isPark) continue;
          if (hit(it, wx, wy)) return it.pickId || it.id;
        }
      }
      if (model.options?.items?.balon && model.balonRect) {
        const b = model.balonRect;
        if (wx >= b.x && wx < b.x + b.w && wy >= b.y && wy < b.y + b.h) return "ozdoba/balon";
      }
      return null;
    }

    // Strip-based progressive road compositing (ZERO full 2K scratch canvas -> peaks at ~2.76 MiB!)
    function drawProgressiveRoadsStrips(v1Img, revealed, levels) {
      const [vx, vy, vw, vh] = data.roadsDeltaRect || [0, 0, w, h];
      const STRIP_H = 256;
      const PAD = 16;
      const MASK_SCALE = 0.5;

      // Pre-sample Catmull curves once for all strips (gar_spur uses its own
      // west cobblestone driveway join below instead of revealing the old SW V1 grass).
      const hasWestRoundabout = revealed.plazas.some(p => p.id === "west_roundabout");
      const segIds = new Set(revealed.segments.map(s => s.id));
      const hasGarSpur = segIds.has("gar_spur");
      const hasNW = segIds.has("north_front_west");
      const hasNE = segIds.has("north_front_east");
      const hasNorthMidEast = segIds.has("north_mid_east");
      const hasFactConn = segIds.has("ne_factory_connector");
      const hasHarborDrop = segIds.has("ne_harbor_drop");
      const hasFactSpine = segIds.has("ne_factory_spine");
      const hasUpperLoop = segIds.has("ne_factory_upper_loop");
      const hasLowerLoop = segIds.has("ne_factory_lower_loop");
      const clipPoly = pts => {
        roadMaskStripCtx.beginPath();
        roadMaskStripCtx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) roadMaskStripCtx.lineTo(pts[i][0], pts[i][1]);
        roadMaskStripCtx.closePath();
        roadMaskStripCtx.fill();
      };
      const sampledSegs = revealed.segments
        .filter(seg => seg.id !== "gar_spur")
        .map(seg => ({
          width: (seg.width || 18) + 22,
          pts: MestoChodza.catmullPoints(seg.pts, 14),
        }));

      for (let sy0 = vy; sy0 < vy + vh; sy0 += STRIP_H) {
        const sh = Math.min(STRIP_H, vy + vh - sy0);
        const padTop = Math.min(PAD, sy0 - vy);
        const padBot = Math.min(PAD, vy + vh - (sy0 + sh));
        const stripY = sy0 - padTop;
        const fullH = sh + padTop + padBot;

        const mw = Math.ceil(vw * MASK_SCALE);
        const mh = Math.ceil(fullH * MASK_SCALE);
        if (roadMaskStrip.width !== mw || roadMaskStrip.height !== mh) {
          roadMaskStrip.width = mw;
          roadMaskStrip.height = mh;
        }
        if (roadStrip.width !== vw || roadStrip.height !== fullH) {
          roadStrip.width = vw;
          roadStrip.height = fullH;
        }

        // 1. Render blurred road reveal mask strictly for this horizontal strip
        roadMaskStripCtx.clearRect(0, 0, mw, mh);
        roadMaskStripCtx.save();
        roadMaskStripCtx.scale(MASK_SCALE, MASK_SCALE);
        roadMaskStripCtx.translate(-vx, -stripY);
        roadMaskStripCtx.fillStyle = "#fff";
        roadMaskStripCtx.strokeStyle = "#fff";
        roadMaskStripCtx.lineCap = "round";
        roadMaskStripCtx.lineJoin = "round";
        roadMaskStripCtx.filter = "blur(4px)";

        for (const seg of sampledSegs) {
          roadMaskStripCtx.lineWidth = seg.width;
          roadMaskStripCtx.beginPath();
          roadMaskStripCtx.moveTo(seg.pts[0][0], seg.pts[0][1]);
          for (let i = 1; i < seg.pts.length; i++) roadMaskStripCtx.lineTo(seg.pts[i][0], seg.pts[i][1]);
          roadMaskStripCtx.stroke();
        }
        for (const pl of revealed.plazas) {
          roadMaskStripCtx.beginPath();
          roadMaskStripCtx.ellipse(pl.cx, pl.cy, pl.rx + 18, pl.ry + 14, 0, 0, Math.PI * 2);
          roadMaskStripCtx.fill();
        }
        // Protect inner fountain water basin strictly
        roadMaskStripCtx.filter = "none";
        roadMaskStripCtx.globalCompositeOperation = "destination-out";
        roadMaskStripCtx.beginPath();
        roadMaskStripCtx.ellipse(1360, 826, 90, 56, 0, 0, Math.PI * 2);
        roadMaskStripCtx.fill();
        // Hide the obsolete SW dead-end stub of west_roundabout (GAR now sits to the west)
        if (hasWestRoundabout) {
          roadMaskStripCtx.filter = "blur(2px)";
          clipPoly([[582, 956], [620, 962], [644, 976], [638, 1018], [576, 1004]]);
        }
        // Trim unrevealed T-junction stubs on the NE factory branch (P2-2)
        roadMaskStripCtx.filter = "blur(2px)";
        if ((hasFactConn || hasFactSpine || hasUpperLoop) && !hasNorthMidEast) {
          clipPoly([[1830, 526], [1946, 528], [1946, 548], [1944, 574], [1936, 596], [1830, 604]]);
        }
        if ((hasHarborDrop || hasFactConn) && !hasNE) {
          clipPoly([[1800, 646], [1906, 646], [1896, 668], [1893, 694], [1894, 718], [1800, 728]]);
        }
        if (hasFactConn && !hasLowerLoop) {
          clipPoly([[1980, 592], [2050, 592], [2050, 648], [1956, 644], [1960, 608], [1968, 592]]);
        }
        if (hasFactSpine && !hasLowerLoop) {
          clipPoly([[2144, 571], [2206, 571], [2206, 644], [2144, 644]]);
        }
        if (hasFactSpine && !hasUpperLoop) {
          clipPoly([[1940, 470], [2035, 470], [2035, 537], [1940, 539]]);
          clipPoly([[2144, 468], [2206, 468], [2206, 537], [2144, 537]]);
        }
        roadMaskStripCtx.restore();

        // 2. Mask cropped V1_roads_delta slice and blit ONLY the seamless inner core [padTop .. padTop+sh]
        roadStripCtx.clearRect(0, 0, vw, fullH);
        roadStripCtx.globalCompositeOperation = "source-over";
        roadStripCtx.drawImage(v1Img, 0, stripY - vy, vw, fullH, 0, 0, vw, fullH);
        roadStripCtx.globalCompositeOperation = "destination-in";
        roadStripCtx.drawImage(roadMaskStrip, 0, 0, vw, fullH);
        roadStripCtx.globalCompositeOperation = "source-over";

        if (sy0 === vy || (padTop === PAD && padBot === PAD && sy0 === vy + STRIP_H)) {
          recordPeakRam(padTop === PAD && padBot === PAD ? "compose:during-road-strip-inner-288" : "compose:during-road-strip", [
            { name: "transient:V1_roads_delta", img: v1Img },
          ]);
        }
        sceneCtx.drawImage(roadStrip, 0, padTop, vw, sh, vx, sy0, vw, sh);
      }

      // V1 has holes along the old cutouts. Keep only a tiny sample of
      // the current season's south lane, including its kerb, for the joins.
      roadStrip.width = 1; roadStrip.height = 1;
      roadMaskStrip.width = 1; roadMaskStrip.height = 1;
      if (hasNW || hasNE) {
        roadStrip.width = 56; roadStrip.height = 24;
        if (hasNW) {
          roadStripCtx.clearRect(0, 0, 56, 24);
          roadStripCtx.drawImage(v1Img, 1248 - vx, 735 - vy, 56, 23, 0, 0, 56, 23);
          // Bridge west kerb + street across the green notch into the central plaza tongue
          sceneCtx.drawImage(roadStrip, 6, 0, 34, 23, 1298, 735, 34, 23);
          // Smooth inner stone merge across the plaza vertical kerb (y = 736..752)
          sceneCtx.drawImage(roadStrip, 10, 1, 16, 16, 1324, 736, 16, 16);
          sceneCtx.save();
          sceneCtx.globalAlpha = 0.55;
          sceneCtx.drawImage(roadStrip, 24, 1, 8, 16, 1338, 736, 8, 16);
          sceneCtx.restore();
        }
        if (hasNE) {
          roadStripCtx.clearRect(0, 0, 56, 24);
          roadStripCtx.drawImage(v1Img, 1418 - vx, 735 - vy, 56, 23, 0, 0, 56, 23);
          // Bridge east kerb + street across the green notch into the central plaza tongue
          sceneCtx.drawImage(roadStrip, 14, 0, 34, 23, 1388, 735, 34, 23);
          // Smooth inner stone merge across the plaza vertical kerb (y = 736..752)
          sceneCtx.drawImage(roadStrip, 18, 1, 16, 16, 1380, 736, 16, 16);
          sceneCtx.save();
          sceneCtx.globalAlpha = 0.55;
          sceneCtx.drawImage(roadStrip, 12, 1, 8, 16, 1374, 736, 8, 16);
          sceneCtx.restore();
        }
        roadStrip.width = 1; roadStrip.height = 1;
      }
      if (hasWestRoundabout) {
        // Restore smooth SW outer curb arc of west_roundabout from its clean seasonal NW rim
        roadStrip.width = 30; roadStrip.height = 20;
        roadStripCtx.clearRect(0, 0, 30, 20);
        roadStripCtx.save();
        roadStripCtx.translate(0, 20);
        roadStripCtx.scale(1, -1);
        roadStripCtx.drawImage(v1Img, 615 - vx, 913 - vy, 30, 20, 0, 0, 30, 20);
        roadStripCtx.restore();
        roadStripCtx.globalCompositeOperation = "destination-in";
        const g = roadStripCtx.createRadialGradient(15, 10, 5, 15, 10, 14);
        g.addColorStop(0, "rgba(255,255,255,1)");
        g.addColorStop(0.68, "rgba(255,255,255,1)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        roadStripCtx.fillStyle = g;
        roadStripCtx.fillRect(0, 0, 30, 20);
        roadStripCtx.globalCompositeOperation = "source-over";
        sceneCtx.drawImage(roadStrip, 615, 960);
        roadStrip.width = 1; roadStrip.height = 1;
      }
      if (hasFactSpine && !hasLowerLoop) {
        // Close the south stone kerb of ne_factory_spine where the hidden lower cross branches off (P2-2)
        roadStrip.width = 46; roadStrip.height = 22;
        roadStripCtx.clearRect(0, 0, 46, 22);
        roadStripCtx.globalCompositeOperation = "source-over";
        roadStripCtx.drawImage(v1Img, 2096 - vx, 554 - vy, 46, 22, 0, 0, 46, 22);
        roadStripCtx.globalCompositeOperation = "destination-in";
        const g = roadStripCtx.createLinearGradient(0, 0, 46, 0);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.18, "rgba(255,255,255,1)");
        g.addColorStop(0.82, "rgba(255,255,255,1)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        roadStripCtx.fillStyle = g;
        roadStripCtx.fillRect(0, 0, 46, 22);
        roadStripCtx.globalCompositeOperation = "source-over";
        sceneCtx.drawImage(roadStrip, 2151, 553);
        roadStrip.width = 1; roadStrip.height = 1;
      }
      if (levels.TR || hasGarSpur) {
        roadStrip.width = 76; roadStrip.height = 24;
        roadStripCtx.drawImage(v1Img, 899 - vx, 971 - vy, 76, 24, 0, 0, 76, 24);
        if (levels.TR) joinPaving(692, 746, 0.55, 73, 52);
        if (hasGarSpur) {
          // Soften the west driveway entry so GAR's organic dirt apron flows cleanly into cobblestone paving
          roadStripCtx.save();
          roadStripCtx.globalCompositeOperation = "destination-in";
          const g = roadStripCtx.createLinearGradient(0, 0, 18, 0);
          g.addColorStop(0, "rgba(255,255,255,0)");
          g.addColorStop(1, "rgba(255,255,255,1)");
          roadStripCtx.fillStyle = g;
          roadStripCtx.fillRect(0, 0, 76, 24);
          roadStripCtx.restore();
          joinPaving(564, 949, -0.05, 62, 48);
          sceneCtx.save();
          sceneCtx.translate(564, 949);
          sceneCtx.rotate(-0.05);
          sceneCtx.globalAlpha = 0.55;
          sceneCtx.drawImage(roadStrip, 56, 6, 8, 16, 60, -10, 8, 20);
          sceneCtx.restore();
        }
        roadStrip.width = 1; roadStrip.height = 1;
      }
    }

    function joinPaving(x, y, angle, length, kerb) {
      sceneCtx.save();
      sceneCtx.translate(x, y);
      sceneCtx.rotate(angle);
      if (kerb) sceneCtx.drawImage(roadStrip, 0, 0, kerb, 24, 0, -12, kerb, 24);
      // Stop the raised kerb at the junction, leaving a continuous surface.
      if (kerb < length) sceneCtx.drawImage(roadStrip, kerb, 6, length - kerb, 16, kerb, -10, length - kerb, 20);
      sceneCtx.restore();
    }

    // Retain only the pixels behind 06 and the few sprites crossing its bounds.
    // Repainting from this base avoids cumulative tinting and preserves depth.
    function rememberHome(it, img) {
      if (it.id === "06" && !it.isSite) {
        const base = document.createElement("canvas");
        base.width = it.w; base.height = it.h;
        base.getContext("2d", { alpha: false }).drawImage(sceneCanvas, it.x, it.y, it.w, it.h, 0, 0, it.w, it.h);
        homePatch = { house: it, base, layers: [] };
      }
      if (!homePatch) return;
      const { house } = homePatch;
      if (it.x >= house.x + house.w || it.x + it.w <= house.x ||
          it.y >= house.y + house.h || it.y + it.h <= house.y) return;
      // Only regular painted sprites (today the statue and lamps) can be replayed.
      if (it.isExtension || it.homeFrame || it.buildStep || !img) homePatch = null;
      else homePatch.layers.push({ it, img });
    }

    function recolourHome(color) {
      const { base, house, layers } = homePatch;
      const original = layers[0].img, tinted = tintHome06(original, color, false);
      // One synchronous, clipped pass. Keep the original world coordinates for
      // gradient dithering and lights, including lights outside the house.
      sceneCtx.save();
      try {
        sceneCtx.beginPath();
        sceneCtx.rect(house.x, house.y, house.w, house.h);
        sceneCtx.clip();
        sceneCtx.drawImage(base, house.x, house.y);
        for (const { it, img } of layers) {
          if (it.isShop && it.id === "lampa") {
            drawLampGroup(sceneCtx, img, it, active.season, active.extraLamps);
          } else {
            drawSeasonalSprite(sceneCtx, it === house ? tinted : img, it.x, it.y, it.w, it.h, active.season, it);
          }
          if (it === house) recordPeakRam("shop:colour", tinted === original ? [] : [{ name: "home:tint", img: tinted }]);
        }
        applyDayNightAtmosphere(sceneCtx, active.phase, active.nightFraction, active.drawnItems,
          { segments: active.revealedSegments }, active.festiveNight, active.season, active.extraLamps);
      } finally {
        sceneCtx.restore();
        releaseSeasonBuf();
        if (tinted !== original) tinted.width = tinted.height = 1;
      }
    }

    function finishCompose() {
      paint();
      recordPeakRam("compose:complete");
      resume();
      canvas.removeAttribute("aria-busy");
      canvas.dispatchEvent(new Event("mesto:hotovo"));
    }

    function dress(gear) {
      return MestoKresba.dress(gear, incoming => recordPeakRam("shop:wardrobe",
        incoming.map(img => ({ name: "incoming:chodec", img }))));
    }

    async function compose(requested, light = "den", parks = {}, growth = null, options = null, fraction = 0, restoring = false) {
      const effectiveNight = light === "noc" ? 1 : light === "prechod" ? clamp(fraction || 0, 0, 1) : 0;
      const fest = resolveActiveFestival(requested);
      const festKey = fest ? `${fest.id}:${fest.beachSet}:${fest.dayOffset}` : "";
      const key = JSON.stringify([requested, light, Math.round(effectiveNight * 20), parks, growth, options, festKey]);
      if (key === savedKey) return pending;
      savedKey = key;
      const tick = ++version;
      canvas.setAttribute("aria-busy", "true");

      let lampPostSprites = null;
      pending = (async () => {
        const itemsObj = options?.items || {};
        const { kostym, tricko, ciapka, okuliare, ...mapItems } = itemsObj;
        const mapKey = JSON.stringify([requested, light, Math.round(effectiveNight * 20), parks, growth,
          options && { ...options, color: null, walkPet: null, items: mapItems }, festKey]);
        const colorChanged = options?.color !== active?.options?.color;
        if (!baking && walker && options && active?.mapKey === mapKey && (!colorChanged || homePatch)) {
          const ready = await dress(itemsObj);
          if (tick !== version) return;
          if (!ready) throw new Error("Nepodarilo sa načítať oblečenie postavičky.");
          if ((options.walkPet === "psik" || options.walkPet === "macka") && MestoKresba.loadAnimals) {
            await MestoKresba.loadAnimals();
            if (tick !== version) return;
          }
          if (colorChanged) recolourHome(options.color);
          active.options = options;
          finishCompose();
          return;
        }
        const season = resolveSeason(options);
        const phase = options?.phase || (effectiveNight >= 0.95 ? "noc" : effectiveNight <= 0.02 ? "den" : "sumrak");
        const festiveNight = Boolean(itemsObj.noc);
        const levels = { ...(requested || {}) };
        const sites = options?.staveniska || [];
        const activeIds = collectActiveRoadIds(levels, parks, growth, options);
        const revealed = resolveRevealedRoads(activeIds, levels.GAR);

        // Unified draw list (landmarks + buildings + parks + extensions + shop map items + sites) sorted by footY!
        const drawnItems = [];
        if (parts.fontana) drawnItems.push({ key: "fontana", id: "fontana", isSite: false, ...parts.fontana });

        const siteById = new Map(sites.map(s => [s.id, s]));
        const stages = options?.stages || growth?.stages;

        for (const site of sites) {
          if (!site.stoji && !levels[site.id] && !parks?.[site.id]) {
            const pKey = `${site.id}/Site`;
            if (parts[pKey]) {
              drawnItems.push({ key: pKey, id: site.id, isSite: true, site, ...parts[pKey], homeFrame: homeConstruction(site), siteStage: siteMilestone(site) });
            } else {
              const box = siteBounds(site);
              const fy = objects[site.id]?.footY || data.parks?.[site.id]?.footY || (box.y + box.h);
              drawnItems.push({ key: `${site.id}/Site`, id: site.id, isSite: true, pilot: false, site, x: box.x, y: box.y, w: box.w, h: box.h, footY: fy, z: fy, siteStage: siteMilestone(site) });
            }
          }
        }
        for (const id of orderedKeys) {
          const lv = levelOf(id, levels);
          if (!lv) continue;
          const pKey = `${id}/${lv}/body`;
          if (parts[pKey]) {
            const site = siteById.get(id);
            const buildStep = facilityStep(id, lv, stages?.[id] ?? site?.faza);
            const raceAvailable = id === "TR" && (options?.raceOpen ?? buildStep >= 5);
            // Once racing is available the body launches the track and its badge
            // still offers construction. A standing garage always opens the 3D room.
            const pickId = site && (Boolean(site?.prestavba?.district) || (buildStep && id !== "GAR" && !raceAvailable && buildStep < BUILD_LIMIT[id]))
              ? "stavba/" + id : id;
            drawnItems.push({ key: pKey, id, level: lv, isSite: false, ...parts[pKey], buildStep, pickId });
          }
        }
        for (const pid of ["P1", "P2", "P3"]) {
          if (!parks?.[pid]) continue;
          const plv = resolveParkLevel(pid, parks[pid], levels);
          const pKey = `${pid}/${plv}/body`;
          if (parts[pKey]) {
            drawnItems.push({ key: pKey, id: pid, level: plv, isSite: false, isPark: true, ...parts[pKey] });
          }
        }
        // Phase 5: 4 natural extensions (okruh, breh, pristav, trening) across steps 0..12
        let harbourProgress = 0;
        for (const plot of growth?.land || []) {
          if (plot.id === "pristav") harbourProgress = Number(plot.progress) || 0;
          const extItem = resolveExtensionRender(plot.id, plot.progress, growth?.ship);
          if (extItem) drawnItems.push(extItem);
        }
        // Phase 5+6: 9 static/Y-sorted shop map landmarks & plaza decorations (winter fruit tree uses 0-fruit sprite!)
        for (const sid of SHOP_STATIC_ORDER) {
          if (!itemsObj[sid] || !shopItems[sid]) continue;
          const sh = shopItems[sid];
          const spriteFile = (sid === "ovocny_strom" && season === "zima") ? "shop/ovocny_strom_zima.webp" : sh.file;
          drawnItems.push({
            key: `shop/${sid}`,
            coverFruit: sid === "ovocny_strom" && season === "leto" && options.winter,
            id: sid,
            pickId: sid === "plaz" ? "plaz" : `ozdoba/${sid}`,
            isSite: false,
            isShop: true,
            file: spriteFile,
            x: sh.x, y: sh.y, w: sh.w, h: sh.h,
            footY: sh.footY, z: sh.footY,
            anchor: sh.anchor,
          });
        }
        // R11b · Temporary painted 2K B1 festival stalls on the open beach under the main stairs
        if (fest) {
          drawnItems.push({
            key: `festival/${fest.beachSet}`,
            id: "slavnost",
            pickId: "slavnost",
            isSite: false,
            isFestival: true,
            file: fest.file,
            x: fest.x, y: fest.y, w: fest.w, h: fest.h,
            footY: fest.footY, z: fest.footY,
            anchor: [1360, 1230],
          });
        }
        // Strict back-to-front draw order by footY (ties broken deterministically: site behind standing building!)
        drawnItems.sort((a, b) => (a.footY || a.z || 0) - (b.footY || b.z || 0) || (b.isSite ? 1 : 0) - (a.isSite ? 1 : 0) || a.key.localeCompare(b.key));
        const extraLamps = computeExtraLamps(itemsObj, revealed);
        lampPostSprites = null;

        // 1. Sequential low-RAM Stage A: Paint seasonal V0 wild island base, then release V0 reference before roads/parcels!
        const needBalon = Boolean(itemsObj.balon && shopItems.balon?.file);
        const parcelFiles = [...new Set([
          ...drawnItems.map(it => it.file).filter(Boolean),
          ...drawnItems.map(it => it.baseFile).filter(Boolean),
          ...(needBalon ? [shopItems.balon.file] : []),
          ...drawnItems.flatMap(it => it.homeFrame ? [HOME_GROUND, it.homeFrame.file] : []),
          ...(drawnItems.some(it => it.buildStep || it.siteStage > 0) ? [BUILD_KIT] : []),
        ])];
        // Keep only compressed WebPs of the last successful scene, not another
        // decoded 2K canvas. A failed rebuild can then restore it even offline.
        const sources = new Map();
        async function sceneImage(file) {
          let blob = active?.sources.get(file);
          if (!blob) {
            const festMatch = /^sviatky\/plaz_(svetla|jar|tradicia|zima)\.webp$/.exec(file);
            const url = (festMatch && typeof MestoKresba !== "undefined" && MestoKresba.festivalSpriteUrl?.(festMatch[1])) || source2k(file);
            const response = await fetch(url);
            if (!response.ok) throw new Error("Nepodarilo sa načítať 2K kresbu " + file);
            blob = await response.blob();
          }
          sources.set(file, blob);
          const url = URL.createObjectURL(blob);
          try { return await picture2k(file, false, url); }
          finally { URL.revokeObjectURL(url); }
        }

        // A structural change supersedes any wardrobe-only request. Keep the
        // currently painted outfit until its replacement is complete.
        if (typeof MestoKresba !== "undefined") MestoKresba.evictUnusedOutfit(active?.options?.items || itemsObj, true);
        evictTransient2k(new Set(active?.balonImg ? [shopItems.balon.file] : []));
        tintedHomeCache.clear();
        const v0File = `V0_start_${season}.webp`;
        let v0Img = await sceneImage(v0File);
        if (tick !== version) return;
        baking = true;
        recordPeakRam("compose:before-V0", [{ name: "transient:" + v0File, img: v0Img }]);
        homePatch = null;
        sceneCtx.clearRect(0, 0, w, h);
        sceneCtx.drawImage(v0Img, 0, 0, w, h);
        recordPeakRam("compose:after-V0", [{ name: `transient:${v0File}`, img: v0Img }]);
        v0Img = null; // Release V0 before decoding V1 roads delta!

        // 2. Sequential low-RAM Stage B: Strip-composite cropped seasonal V1_roads_delta (6.43 MiB + 2.76 MiB strips!)
        const needRoads = revealed.segments.length > 0 || revealed.plazas.length > 0;
        if (needRoads) {
          const v1File = season === "leto" ? "V1_roads_delta.webp" : `V1_roads_delta_${season}.webp`;
          let v1Img = await sceneImage(v1File);
          if (tick !== version) return;
          drawProgressiveRoadsStrips(v1Img, revealed, levels);
          v1Img = null;
        }

        // 3. Draw non-pilot planned markers cleanly if present in a legacy v7 save
        for (const id of main) {
          if (pilotSet.has(id)) continue;
          if (levels[id]) drawPlannedParcelMarker(sceneCtx, id, levels[id], false, effectiveNight > 0.5);
          else if (siteById.has(id) && !siteById.get(id).stoji) drawPlannedParcelMarker(sceneCtx, id, 0, true, effectiveNight > 0.5);
        }

        // 4. Sequential low-RAM Stage C: Batch-load & bake static sprites transiently (8 items/batch -> < 2 MiB active!)
        // Keep only the small house patch needed for later colour changes.
        const homeColor = options?.color || null;
        const optionalFiles = new Set(drawnItems.filter(it => it.isFestival && it.file).map(it => it.file));
        let festivalLoaded = Boolean(fest);
        const BATCH_SIZE = 8;
        for (let bi = 0; bi < drawnItems.length; bi += BATCH_SIZE) {
          const batch = drawnItems.slice(bi, bi + BATCH_SIZE);
          const batchFiles = [...new Set(batch.flatMap(it => {
            const list = [];
            if (it.file) list.push(it.file);
            if (it.baseFile) list.push(it.baseFile);
            if (it.homeFrame) list.push(HOME_GROUND, it.homeFrame.file);
            if (it.buildStep || it.siteStage > 0) list.push(BUILD_KIT);
            return list;
          }))];
          const batchImgs = await Promise.all(batchFiles.map(f => optionalFiles.has(f) ? sceneImage(f).catch(() => null) : sceneImage(f)));
          if (tick !== version) return;
          const imgByFile = new Map(batchFiles.map((f, idx) => [f, batchImgs[idx]]));
          recordPeakRam("compose:during-parcels-batch", batchFiles.map((f, idx) => batchImgs[idx] ? { name: "transient:" + f, img: batchImgs[idx] } : null).filter(Boolean));

          for (const it of batch) {
            if (walker && options) rememberHome(it, imgByFile.get(it.file));
            if (it.isExtension) {
              drawExtensionItem(sceneCtx, it, imgByFile, effectiveNight > 0.5, season);
              continue;
            }
            if (!it.file) continue;
            let spr = imgByFile.get(it.file);
            if (!spr) {
              if (it.isFestival) festivalLoaded = false;
              continue;
            }
            if (it.isShop && it.id === "lampa") {
              drawLampGroup(sceneCtx, spr, it, season, extraLamps);
              if (extraLamps.some(lp => lp.foreground)) {
                if (lampPostSprites) { lampPostSprites.width = 1; lampPostSprites.height = 1; }
                lampPostSprites = buildGradedLampPostSprites(spr, season, phase, effectiveNight);
              }
              continue;
            }
            let tintedTmp = null;
            if (it.id === "06" && !it.isSite && homeColor) {
              spr = tintHome06(spr, homeColor, false);
              if (spr instanceof HTMLCanvasElement) tintedTmp = spr;
            }
            drawSeasonalSprite(sceneCtx, spr, it.x, it.y, it.w, it.h, season, it, it.buildStep ? imgByFile.get(BUILD_KIT) : null);
            if (tintedTmp) { tintedTmp.width = 1; tintedTmp.height = 1; }
            if (it.homeFrame) drawHomeConstruction(sceneCtx, it, imgByFile, season);
            if (it.isSite && it.siteStage > 0) drawSiteMilestone(sceneCtx, it, imgByFile.get(BUILD_KIT), season);
          }
        }
        const finalItems = festivalLoaded ? drawnItems : drawnItems.filter(it => !it.isFestival);
        const finalFest = festivalLoaded ? fest : null;
        roadStrip.width = 1; roadStrip.height = 1;
        releaseSeasonBuf();
        // Keep ONLY animated floating hot-air balloon cached live (0.05 MiB) when owned!
        const balonSrc = (typeof MestoKresba !== "undefined" && MestoKresba.balonUrl) ? MestoKresba.balonUrl() : source2k(shopItems.balon.file);
        const balonImg = needBalon ? await picture2k(shopItems.balon.file, true, balonSrc) : null;
        if (tick !== version) {
          if (lampPostSprites) { lampPostSprites.width = 1; lampPostSprites.height = 1; lampPostSprites = null; }
          return;
        }
        recordPeakRam("compose:after-parcels");

        // 5. Phase 6: 4-phase Day/Night atmospheric grading (svitanie / den / sumrak / noc) + festive night lights ("noc")
        applyDayNightAtmosphere(sceneCtx, phase, effectiveNight, finalItems, revealed, festiveNight, season, extraLamps);

        const siteIcons = new Map(await Promise.all(
          sites.filter(s => s.id !== "06").map(async s => [s.id, await sitePicture(s.id)])
        ));
        if (tick !== version) {
          if (lampPostSprites) { lampPostSprites.width = 1; lampPostSprites.height = 1; lampPostSprites = null; }
          return;
        }

        const facades = new Map();
        for (const it of finalItems) {
          if (!it.isSite && !it.isExtension && (it.isShop || it.id !== "fontana")) facades.set(it.pickId || it.id, it);
        }

        const model = {
          mapKey, sources, light, parks,
          scene: sceneCanvas,
          drawnItems: finalItems,
          front: finalItems.filter(it => !it.isSite),
          regions: [],
          levels,
          options,
          season,
          phase,
          festiveNight,
          night: effectiveNight > 0.5,
          nightFraction: effectiveNight,
          growth,
          harbourProgress,
          festival: finalFest,
          balonImg,
          extraLamps,
          lampPostSprites,
          usedWebPs: [...parcelFiles].filter(f => festivalLoaded || !optionalFiles.has(f)),
          revealedSegments: revealed.segments,
          revealedPlazas: revealed.plazas,
          siteIcons,
          facades,
          wallHit: hit,
          homeSiteStep: siteById.get("06") && !levels["06"] ? siteById.get("06").postup : null,
          siteStages: Object.fromEntries(finalItems.filter(it => it.isSite && it.siteStage > 0).map(it => [it.id, it.siteStage])),
        };

        // Use the very same enabled, painted items for depth, walking and
        // cache invalidation. An owned but switched-off item leaves no obstacle.
        const fixtures = finalItems.filter(it => it.isShop);
        const streetKey = walker && options
          ? JSON.stringify([revealed.segments.map(s => s.id), revealed.plazas.map(p => p.id), Object.keys(levels).sort(),
              fixtures.map(it => it.key),
              drawnItems.filter(it => it.buildStep).map(it => [it.id, it.buildStep])])
          : null;
        if (streetKey) {
          if (streetCache?.key === streetKey) {
            model.streets = streetCache.grid;
          } else {
            model.streets = MestoChodza.streets2K(
              revealed.segments, revealed.plazas, fixtures,
              (px, py) => pick(px, py, model)?.replace(/^stavba\//, ""), facades, hit
            );
            streetCache = { key: streetKey, grid: model.streets };
          }
          const gear = options.items || {};
          const ready = await dress(gear);
          if (tick !== version) return;
          if (!ready && active?.options) throw new Error("Nepodarilo sa načítať oblečenie postavičky.");
          walker.setStreets(model.streets, (px, py) => MestoKresba.visibleStop(model, px, py));
          if (doors) {
            doors.setContext(levels, parts, objects, motion.matches);
          }
          if (crowd) {
            const isDusk = phase === "sumrak" && effectiveNight >= 0.35;
            const curfew = Boolean(model.night || isDusk);
            const want = MestoObyvatelia.targetCount(levels, curfew);
            const walkHome = Boolean(curfew && active && crowd.count() > 0 && !motion.matches);
            if (want > 0 && MestoKresba.loadResidents) {
              await MestoKresba.loadResidents();
              if (tick !== version) return;
            }
            if (walkHome) {
              crowd.setStreets(model.streets, 0, (px, py) => MestoKresba.visibleStop(model, px, py), true, motion.matches, true);
              crowd.sendHome(doors?.homeDoors?.() || [], id => doors?.openDoor(id, "resident", false));
            } else {
              crowd.setStreets(model.streets, want, (px, py) => MestoKresba.visibleStop(model, px, py), curfew, motion.matches, false);
            }
          }
          if (animals) {
            const parkLevels = {
              P1: parks?.P1 ? resolveParkLevel("P1", parks.P1, levels) : 0,
              P2: parks?.P2 ? resolveParkLevel("P2", parks.P2, levels) : 0,
              P3: parks?.P3 ? resolveParkLevel("P3", parks.P3, levels) : 0,
            };
            const hasWalkPet = options?.walkPet === "psik" || options?.walkPet === "macka";
            if ((MestoZvieratka.hasAny(levels, parkLevels, model.night) || hasWalkPet) && MestoKresba.loadAnimals) {
              await MestoKresba.loadAnimals();
              if (tick !== version) return;
            }
            animals.setContext(model.streets, levels, parkLevels, model.night, motion.matches);
          }
          if (cars) {
            const hasSmallFountain = Boolean(options?.items?.fontana);
            if (MestoAuta.targetCount(revealed.segments, levels, model.night, hasSmallFountain) > 0 && MestoKresba.loadCars) {
              await MestoKresba.loadCars();
              if (tick !== version) return;
            }
            cars.setRoads(revealed.segments, levels, model.night, motion.matches, hasSmallFountain);
          }
          if (playground) {
            if (MestoIhrisko.hasAny(levels, model.night) && MestoKresba.loadPlayground) {
              await MestoKresba.loadPlayground();
              if (tick !== version) return;
            }
            playground.setContext(levels, model.night, motion.matches);
          }
          if (MestoKresba.loadEnvironment) {
            await MestoKresba.loadEnvironment();
            if (tick !== version) return;
          }
        }

        if (active?.homeSiteStep != null && levels["06"] === 1 && document.body.dataset.prvyDom === "bonus") {
          automaticView = true;
          houseFinishedAt = motion.matches ? null : clock;
        } else if (!document.body.dataset.prvyDom) {
          houseFinishedAt = null;
        }

        if (reactions) {
          const uiBusyNow = isUiBusy();
          const onMapNow = (screen || document.body.dataset.pohlad) === "hra";
          const skipBurstIds = houseFinishedAt !== null ? new Set(["06:1"]) : null;
          reactions.observe(levels, parks, growth, {
            reducedMotion: motion.matches,
            uiBusy: uiBusyNow,
            onMap: onMapNow,
            skipBurstIds,
            resolveTarget: id => resolveReactionTarget(id, model),
            crowd,
            playground,
          });
          if (uiBusyNow) wasUiBusy = true;
        }

        model.edgePalette = sampleEdgePalette(model.scene, model.night, model.season);
        const prevLampSprites = active?.lampPostSprites;
        active = model;
        if (prevLampSprites && prevLampSprites !== model.lampPostSprites) {
          prevLampSprites.width = 1;
          prevLampSprites.height = 1;
        }
        syncAmbient(model);
        if (!needBalon && shopItems.balon) release2k(shopItems.balon.file);
        baking = false;
        finishCompose();
      })().catch(async err => {
        if (lampPostSprites && lampPostSprites !== active?.lampPostSprites) {
          lampPostSprites.width = 1;
          lampPostSprites.height = 1;
          lampPostSprites = null;
        }
        if (version !== tick) return;
        roadStrip.width = 1; roadStrip.height = 1;
        roadMaskStrip.width = 1; roadMaskStrip.height = 1;
        releaseSeasonBuf();
        savedKey = "";
        if (baking && active && !restoring) {
          // Replay the last complete inputs once. Never expose the failed
          // partial bake or change the saved purchase during recovery.
          await compose(active.levels, active.light, active.parks, active.growth,
            active.options, active.nightFraction, true);
        } else {
          canvas.removeAttribute("aria-busy");
        }
        throw err;
      });
      return pending;
    }

    function objectTargets() {
      if (!active) return new Map();
      if (active.objectTargets) return active.objectTargets;
      const targets = new Map();
      function locate(id, left, top, width, height) {
        if (targets.has(id)) return;
        const right = Math.ceil(left + width), bottom = Math.ceil(top + height);
        const centreX = Math.floor(left + width / 2), centreY = Math.floor(top + height / 2);
        if (pick(centreX, centreY) === id) { targets.set(id, [centreX, centreY]); return; }
        for (const step of [12, 3, 1]) {
          for (let py = Math.floor(top); py < bottom; py += step) {
            for (let px = Math.floor(left); px < right; px += step) {
              if (pick(px, py) === id) { targets.set(id, [px, py]); return; }
            }
          }
        }
      }
      for (const site of active.options?.staveniska || []) {
        if (distinctGarage(site, active) || (site.id === "TR" && (active.options.raceOpen ?? site.faza >= 5)) || site.prestavba?.facility || site.parcela) {
          targets.set("stavba/" + site.id, siteAnchor(site));
        } else {
          const lv = active?.levels?.[site.id];
          const box = (lv && site.prestavba && parts[`${site.id}/${lv}/body`]) || siteBounds(site);
          locate("stavba/" + site.id, box.x, box.y, box.w, box.h);
        }
      }
      for (const it of active.front) {
        if (it.isPark) continue;
        locate(it.pickId || it.id, it.x, it.y, it.w, it.h);
      }
      active.objectTargets = targets;
      return targets;
    }

    function focusSite(id) {
      const site = active?.options?.staveniska?.find(item => item.id === id);
      if (!site) return;
      const [ax, ay] = siteAnchor(site), { cw, ch, s } = geometry();
      if (Math.abs(ax - x) * s > cw * 0.33 || Math.abs(ay - y) * s > ch * 0.30) {
        automaticView = false; x = ax; y = ay; paint();
      }
    }

    function isEnterable(id) {
      if (!id || id === "slavnost" || id.startsWith("stavba/") || id.startsWith("ozdoba/")) return false;
      if (id === "06" || id === "GAR" || id === "TR" || id === "STD" || id === "pristav") return true;
      if (["F1", "F2", "F3", "F4"].includes(id) && active?.options?.stages?.[id] === 3) return true;
      return false;
    }

    function selectOrEnter(wx, wy, id) {
      if (doors && isEnterable(id)) {
        if (doors.isLocked()) return;
        walkTo(wx, wy, id);
        doors.requestEntry(id, motion.matches, () => notifySelection(id));
        paint();
        return;
      }
      walkTo(wx, wy, id);
      notifySelection(id);
    }

    function selectObject(id) {
      if (id?.startsWith("uloha/")) {
        const pt = residentTaskTargets().get(id);
        if (!pt) return;
        const { cw, ch, s } = geometry();
        if (Math.abs(pt[0] - x) * s > cw * 0.45 || Math.abs(pt[1] - y) * s > ch * 0.45) {
          automaticView = false; [x, y] = pt; paint();
        }
        notifySelection(id);
        return;
      }
      const pt = objectTargets().get(id);
      if (!pt) return;
      const { cw, ch, s } = geometry();
      if (Math.abs(pt[0] - x) * s > cw * 0.45 || Math.abs(pt[1] - y) * s > ch * 0.45) {
        automaticView = false; [x, y] = pt; paint();
      }
      selectOrEnter(...pt, id);
    }

    function objectName(id) { if (id === "slavnost") return (typeof MestoSlavnosti !== "undefined" ? MestoSlavnosti.mapTitle("sk") : "Slávnosť na pláži"); return objects[id]?.name || publicNames[id]; }
    function notifySelection(id) {
      const level = id && active ? levelOf(id, active.levels) : 0;
      onSelect(id, id && objectName(id), { level });
    }

    function walkTo(wx, wy, id) {
      if (id === "ozdoba/balon" || id === "slavnost") return;
      if (!walker || !active?.streets || screen !== "hra") return;
      const cleanId = id?.startsWith("stavba/") ? id.slice(7) : id?.startsWith("ozdoba/") ? id.slice(7) : id;
      // The public basin and the garden decoration share a name, not a location.
      // Approach the tapped side of the basin on its own walkable ring.
      const square = id?.startsWith("ozdoba/") && SQUARE_ITEMS.includes(cleanId);
      const f = data.fountain;
      let anchor = id === "fontana" ? null : objects[cleanId]?.anchor || extensions[cleanId]?.anchor || shopItems[cleanId]?.anchor;
      // Both lamps share a sprite. Approach the one that was tapped.
      if (square && cleanId === "lampa" && wx < f.cx) anchor = [2 * f.cx - anchor[0], anchor[1]];
      const reach = cleanId === "trening" ? 210 : cleanId === "GAR" ? 120 : cleanId ? 95 : Math.min(34, Math.max(10, 14 / geometry().s));
      // Approach plaza decorations from the plaza, never across town on the
      // back street under the tree crown or behind the pedestal.
      const canStop = id ? (px, py) => (!square || ((px - f.cx) / f.outerRx) ** 2 + ((py - f.cy) / f.outerRy) ** 2 <= 1)
        && MestoKresba.visibleStop(active, px, py) : null;
      doors?.aimAt(id);
      if (walker.go(anchor?.[0] ?? wx, anchor?.[1] ?? wy, reach, canStop)) {
        finishWave();
        if (motion.matches) walker.settle();
        paint();
      }
    }

    function tapTarget(wx, wy, s) {
      const id = pick(wx, wy);
      if (!active?.options?.raceOpen || (id && id !== "stavba/TR")) return id;
      return onTrack(active.levels.TR, wx, wy, Math.min(14, 6 / s)) ? "TR" : id;
    }

    function characterAt(e) {
      if (!walker || !active?.streets || screen !== "hra") return false;
      const [wx, wy] = world(e.clientX, e.clientY);
      const { s } = geometry();
      // At island scale a fixed 52 px box swallowed both paths beside the
      // fountain. Cap its world radius while keeping a 24 px minimum target.
      const pad = e.pointerType === "touch" ? clamp(data.fountain.basinRx * s, 12, 26) : 8;
      return MestoKresba.hitPedestrian(active, walker.pose(), wx, wy, pad / s, tapTarget(wx, wy, s));
    }

    function wave() {
      clearTimeout(waveTimer); walker.greet(motion.matches);
      if (motion.matches) waveTimer = setTimeout(() => { walker.finishWave(); paint(); }, 1000);
      paint();
    }

    function activation(cx, cy) {
      const [wx, wy] = world(cx, cy);
      const { rect, cw, ch, s } = geometry();
      const id = tapTarget(wx, wy, s);
      // Floating site badges are drawn ABOVE the scene; match exact pill/tip geometry when overlapping a front building!
      for (const site of [...(active?.options?.staveniska || [])].reverse()) {
        const badge = siteLabel(site, cw, ch, s);
        const dx = Math.abs(cx - rect.left - badge.x), dy = cy - rect.top - badge.y;
        if (dx > badge.w / 2 + 6 || Math.abs(dy) > 22) continue;
        const bh = badge.h / 2, bw = badge.w / 2;
        const onPill = Math.hypot(Math.max(0, dx - bw + 9), Math.max(0, Math.abs(dy) - bh + 9)) <= 9.5;
        const tx = badge.side ? -badge.side * dy : cx - rect.left - badge.x;
        const ty = badge.side ? badge.side * (cx - rect.left - badge.x) - bw : dy - bh;
        const onTip = ty >= 0 && ty <= 6 && Math.abs(tx - badge.tip) <= 5 * (6 - ty) / 6;
        if (id && id !== "stavba/" + site.id && !onPill && !onTip) continue;
        walkTo(...siteAnchor(site), "stavba/" + site.id);
        notifySelection("stavba/" + site.id);
        return;
      }
      const blocksTask = Boolean(id && (id.startsWith("stavba/") || (isEnterable(id) && id !== "pristav")));
      if (!blocksTask) {
        for (const b of residentTaskBadges(cw, ch, s).reverse()) {
          if (Math.hypot(cx - rect.left - b.x, cy - rect.top - b.y) <= b.r + 6) {
            if (b.role !== "kapitan" && id === "pristav") continue;
            notifySelection(b.id);
            return;
          }
        }
      }
      const fbHit = festivalBadge(cw, ch, s);
      if (fbHit && Math.hypot(cx - rect.left - fbHit.x, cy - rect.top - fbHit.y) <= fbHit.r + 8) {
        notifySelection("slavnost");
        return;
      }
      for (const lb of landmarkBadges(cw, ch, s)) {
        if (Math.hypot(cx - rect.left - lb.x, cy - rect.top - lb.y) <= lb.r + 8) {
          walkTo(lb.wx, lb.wy, lb.id);
          notifySelection(lb.id);
          return;
        }
      }
      if (cars && (!id || (!id.startsWith("stavba/") && !isEnterable(id)))) {
        const hitCar = cars.tapAt(wx, wy, clamp(22 / s, 18, 34), motion.matches);
        if (hitCar) {
          paint();
          return;
        }
      }
      selectOrEnter(wx, wy, id);
    }

    function pair() {
      const [a, b] = pointers.values();
      return { d: Math.max(2, Math.hypot(a[0] - b[0], a[1] - b[1])), cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 };
    }

    canvas.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 1) { initial = [e.clientX, e.clientY]; drag = initial; moved = false; pressedCharacter = characterAt(e); }
      if (pointers.size === 2) { pinch = pair(); moved = true; }
    });
    canvas.addEventListener("pointermove", e => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2 && pinch) {
        const next = pair(); setZoom(zoom * next.d / pinch.d, pinch.cx, pinch.cy);
        const { s } = geometry(); x -= (next.cx - pinch.cx) / s; y -= (next.cy - pinch.cy) / s; pinch = next; clampView(); schedulePaint();
      } else if (pointers.size === 1 && drag) {
        if (!moved && Math.hypot(e.clientX - initial[0], e.clientY - initial[1]) > 5) moved = true;
        if (moved) { automaticView = false; const { s } = geometry(); x -= (e.clientX - drag[0]) / s; y -= (e.clientY - drag[1]) / s; drag = [e.clientX, e.clientY]; clampView(); schedulePaint(); }
      }
    });
    function finish(e, cancel) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (!cancel && !moved && pointers.size === 0) {
        if (pressedCharacter || characterAt(e)) wave();
        else activation(e.clientX, e.clientY);
      }
      pinch = pointers.size === 2 ? pair() : null;
      drag = pointers.size === 1 ? [...pointers.values()][0] : null;
    }
    canvas.addEventListener("pointerup", e => finish(e, false));
    canvas.addEventListener("pointercancel", e => finish(e, true));
    canvas.addEventListener("lostpointercapture", e => finish(e, true));
    canvas.addEventListener("wheel", e => { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY); }, { passive: false });
    function reset() { automaticView = true; paint(); }
    canvas.addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-", "=", "Home"].includes(e.key)) return;
      e.preventDefault();
      const unit = 90 / geometry().s;
      if (e.key === "Home") reset();
      else if (["+", "=", "-"].includes(e.key)) setZoom(zoom * (e.key === "-" ? 0.8 : 1.25));
      else { automaticView = false; x += ({ ArrowLeft: -unit, ArrowRight: unit }[e.key] || 0); y += ({ ArrowUp: -unit, ArrowDown: unit }[e.key] || 0); clampView(); schedulePaint(); }
    });
    new ResizeObserver(paint).observe(canvas);

    function resetPeakRam() {
      const cur = snapshotBitmapRam();
      peakBytes = cur.bytes;
      peakStage = "reset";
      peakBreakdown = cur.items;
      stageSnapshots = { reset: cur.mib };
    }

    function metrics() {
      const cur = snapshotBitmapRam();
      if (cur.bytes > peakBytes) {
        peakBytes = cur.bytes;
        peakStage = "current";
        peakBreakdown = cur.items;
      }
      const avgFps = fpsRing.length ? Math.round((fpsRing.reduce((a, b) => a + b, 0) / fpsRing.length) * 10) / 10 : null;
      const minFps = fpsRing.length ? Math.round(Math.min(...fpsRing) * 10) / 10 : null;
      return {
        v2k: true,
        canvasSize: [w, h],
        viewportCanvasPx: [canvas.width, canvas.height],
        season: active?.season || "leto",
        phase: active?.phase || "den",
        nightFraction: active?.nightFraction || 0,
        festiveNight: Boolean(active?.festiveNight),
        revealedRoads: active?.revealedSegments?.map(s => s.id) || [],
        revealedPlazas: active?.revealedPlazas?.map(p => p.id) || [],
        activeParcels: active?.drawnItems?.map(d => d.key) || [],
        loadedWebPs: [...art2kLoaded.keys()],
        usedWebPs: active?.usedWebPs || [],
        currentBitmapRamMiB: cur.mib,
        compressedSceneBytes: active ? [...active.sources.values()].reduce((n, blob) => n + blob.size, 0) : 0,
        peakBitmapRamMiB: Math.round((peakBytes / 1048576) * 100) / 100,
        peakStage,
        stageSnapshots: { ...stageSnapshots },
        currentBreakdown: cur.items,
        peakBreakdown,
        estimatedBitmapRamMiB: Math.round((peakBytes / 1048576) * 100) / 100,
        fpsSamples: fpsRing.length,
        avgFps,
        minFps,
        walkerPose: walker?.pose() || null,
        walkerPath: walker?.debugPath?.() || [],
        companionPose: companion.species ? { species: companion.species, x: companion.x, y: companion.y, moving: companion.moving, pose: companion.pose } : null,
        crowdPoses: crowd?.poses() || [],
        animalPoses: animals?.poses() || [],
        carPoses: cars?.poses() || [],
        doorPoses: doors?.poses() || [],
        doorsLocked: Boolean(doors?.isLocked()),
        playgroundPoses: playground?.poses() || [],
        reactionState: reactions?.state() || null,
        ambientAudio: typeof MestoMiestneZvuky !== "undefined" ? MestoMiestneZvuky.state() : null,
        weather: typeof MestoPocasie !== "undefined" ? MestoPocasie.sample(active, motion.matches ? 0 : clock, motion.matches) : null,
        residentTaskBadges: (() => {
          const { cw, ch, s } = geometry();
          return residentTaskBadges(cw, ch, s);
        })(),
        siteStages: active?.siteStages || {},
        activeFestival: active?.festival
          ? { id: active.festival.id, beachSet: active.festival.beachSet, date: active.festival.date, dayOffset: active.festival.dayOffset, rect: [active.festival.x, active.festival.y, active.festival.w, active.festival.h] }
          : null,
        festivalBadge: (() => {
          const { cw, ch, s } = geometry();
          const b = festivalBadge(cw, ch, s);
          return b ? { x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, r: b.r, done: b.done } : null;
        })(),
        landmarkBadges: (() => {
          const { cw, ch, s } = geometry();
          return landmarkBadges(cw, ch, s).map(b => ({ id: b.id, icon: b.icon, x: Math.round(b.x), y: Math.round(b.y), r: b.r }));
        })(),
        townFlags: townFlagSites().map(f => ({ id: f.id, x: f.x, y: f.y })),
      };
    }

    return {
      compose, pick, world, reset, paint, focusSite,
      selectableObjects: () => [
        ...Array.from(objectTargets().keys(), id => ({ id, name: objectName(id) })),
        ...Array.from(residentTaskTargets().keys(), id => ({ id, name: id })),
      ],
      selectObject,
      changeZoom: f => setZoom(zoom * f),
      panBy: (dxWorld, dyWorld) => { automaticView = false; x += dxWorld; y += dyWorld; clampView(); schedulePaint(); },
      snapshot: () => baking ? undefined : active?.scene,
      geometry: () => ({ x, y, zoom, ...geometry() }),
      metrics,
      resetPeakRam,
      walkTo,
      triggerStadiumFireworks,
      triggerRocketFire,
      triggerBalloonFlame,
      isWalkable: (px, py) => MestoChodza.isWalkable(active?.streets, px, py),
      animalInZone: (uid, px, py) => Boolean(animals?.inOwnZone(uid, px, py)),
      carOnRoad: (px, py) => Boolean(cars?.onRoad(px, py)),
      tapCar: (px, py, pad = 26) => { const h = cars?.tapAt(px, py, pad, motion.matches) || null; if (h) paint(); return h; },
      doorSpec: id => doors?.specFor(id) || null,
      playgroundInBounds: (px, py) => Boolean(playground?.inBounds(px, py)),
      playgroundInYard: (px, py) => Boolean(playground?.inYard(px, py)),
      siteLabelFor: id => {
        const site = active?.options?.staveniska?.find(s => s.id === id);
        if (!site) return null;
        const { cw, ch, s } = geometry();
        return siteLabel(site, cw, ch, s);
      },
    };
  }

  window.MestoOstrov = { create, entries, picture2k, release2k, tintHome06, sitePicture };
})();
