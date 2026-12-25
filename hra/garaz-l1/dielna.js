"use strict";
// 2K Mediterranean island backdrop and bespoke 3D garage shells matching GAR_L1..L5.webp.
// Distant scenery is painted once per viewport/season; no idle animation loop runs.
const Dielna = (() => {
  const SEASONS = new Set(["jar", "leto", "jesen", "zima"]);
  const ISLAND_IMGS = new Map();

  function rng(seed) {
    return () => (((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0)) / 4294967296);
  }
  function normSeason(s) {
    return SEASONS.has(s) ? s : "leto";
  }
  function seasonPick(s, jar, leto, jesen, zima) {
    return s === "zima" ? zima : s === "jesen" ? jesen : s === "jar" ? jar : leto;
  }
  function getIslandImg(season, onLoad) {
    const s = normSeason(season);
    if (!ISLAND_IMGS.has(s)) {
      const im = new Image();
      im.decoding = "async";
      const entry = { im, cbs: new Set() };
      im.onload = () => {
        const list = [...entry.cbs];
        entry.cbs.clear();
        for (const fn of list) fn();
      };
      im.onerror = () => { entry.cbs.clear(); };
      im.src = `../../assets2k/V0_start_${s}.webp`;
      ISLAND_IMGS.set(s, entry);
    }
    const entry = ISLAND_IMGS.get(s);
    if (entry.im.complete && entry.im.naturalWidth > 0) return entry.im;
    if (onLoad) entry.cbs.add(onLoad);
    return null;
  }

  function panorama(canvas, w, h, night, season, onImgReady) {
    const s = normSeason(season);
    const isWinter = s === "zima", isAutumn = s === "jesen", isSpring = s === "jar";
    const pick = (a, b, c2, d2) => seasonPick(s, a, b, c2, d2);
    const r = rng(4321), d = Math.min(devicePixelRatio || 1, 2), c = canvas.getContext("2d");
    canvas.width = Math.max(1, Math.round(w * d));
    canvas.height = Math.max(1, Math.round(h * d));
    c.setTransform(d, 0, 0, d, 0, 0);

    const color = (day, dark) => (night ? dark : day);
    const gradient = (a, b, ...colors) => {
      const g = c.createLinearGradient(0, a, 0, b);
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
      return g;
    };
    const rect = (x, y, a, b, col) => { c.fillStyle = col; c.fillRect(x, y, a, b); };
    const oval = (x, y, a, b, col) => {
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, Math.PI * 2); c.fill();
    };
    const poly = (col, ...pts) => {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.closePath(); c.fill();
    };

    const ridge = Math.min(0.24 * h, 0.39 * w + 26);
    const bandH = ridge + Math.max(20, h * 0.055);
    const meadowTop = color(pick("#9ac264", "#96b65e", "#b99c54", "#e1eaf2"), pick("#294136", "#2c4438", "#3a3330", "#33455d"));
    const meadowMid = color(pick("#7aa649", "#749843", "#927c3d", "#c7d6e4"), pick("#1f3536", "#213538", "#2a252a", "#233248"));
    const meadowBot = color(pick("#638d3e", "#61863a", "#746334", "#b2c5d8"), pick("#182a31", "#192b32", "#1e1d25", "#1a263a"));

    // 1. Seasonal meadow ground base
    rect(0, 0, w, h, gradient(ridge - 6, h, meadowTop, meadowMid, meadowBot));

    // 2. Authentic 2K island painted sky, clouds, sea & coastal limestone peaks
    const img = getIslandImg(s, onImgReady);
    if (img) {
      const sy = 0, sh = Math.round(img.naturalHeight * 0.45);
      const srcAspect = img.naturalWidth / Math.max(1, sh);
      const dstAspect = w / Math.max(1, bandH);
      let sx = 0, sw = img.naturalWidth;
      if (srcAspect > dstAspect) {
        sw = Math.round(sh * dstAspect);
        sx = Math.round((img.naturalWidth - sw) * 0.5);
      }
      c.drawImage(img, sx, sy, sw, sh, 0, 0, w, bandH);
    } else {
      rect(0, 0, w, bandH, night
        ? gradient(0, bandH, "#122543", "#365684", "#c58272")
        : gradient(0, bandH, pick("#72c3eb", "#5fb1e3", "#84b4d5", "#9dbad5"), pick("#bde9f2", "#aae1ed", "#d8d3c4", "#d6e4f0"), pick("#fff0cf", "#ffedc3", "#f5d4a6", "#e8f0f6")));
      const sunX = 0.72 * w, sunY = 0.36 * ridge, sr = Math.min(ridge * 0.14, w * 0.045);
      const halo = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, sr * 4.5);
      halo.addColorStop(0, color("#fffad9", "#fff1bb85"));
      halo.addColorStop(1, "#ffeeaf00");
      rect(0, 0, w, bandH, halo);
      oval(sunX, sunY, sr, sr, color("#fffce4", "#fff6d2"));
      for (let i = 0; i < 2; i++) {
        c.beginPath(); c.moveTo(0, bandH);
        for (let x = 0; x <= w + 4; x += 4) {
          const t = x / w, dx = (t - 0.24) * 5.0;
          c.lineTo(x, ridge * (0.76 + i * 0.10 - 0.17 * Math.exp(-(dx * dx)) + 0.04 * Math.sin(t * 14 + i)));
        }
        c.lineTo(w, bandH);
        c.fillStyle = color(i === 0 ? "#88afb0" : "#5d8f8b", i === 0 ? "#354a6c" : "#223850");
        c.fill();
      }
    }

    // 3. Twilight / night atmospheric grading, stars and moon
    if (night) {
      c.save();
      c.globalCompositeOperation = "multiply";
      c.globalAlpha = 0.80;
      rect(0, 0, w, bandH, isWinter ? "#243a68" : "#223462");
      c.restore();
      const dusk = c.createLinearGradient(0, ridge * 0.38, 0, bandH);
      dusk.addColorStop(0, "rgba(0,0,0,0)");
      dusk.addColorStop(1, "rgba(214,132,102,0.22)");
      rect(0, ridge * 0.38, w, bandH - ridge * 0.38, dusk);
      for (let i = 0; i < 82; i++) {
        const sx = r() * w, sy = r() * ridge * 0.72;
        oval(sx, sy, 0.45 + r() * 0.85, 0.45 + r() * 0.85, `rgba(255,249,216,${(0.45 + r() * 0.5).toFixed(2)})`);
      }
      const mx = w * 0.75, my = ridge * 0.33, mr = Math.min(ridge * 0.115, w * 0.036);
      const mGlow = c.createRadialGradient(mx, my, 0, mx, my, mr * 3.1);
      mGlow.addColorStop(0, "rgba(255,244,196,0.48)");
      mGlow.addColorStop(1, "rgba(255,244,196,0)");
      rect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4, mGlow);
      oval(mx, my, mr, mr, "#fff7d6");
    }

    // 4. Smooth feather from the painted 2K coastline into the seasonal meadow
    const feather = c.createLinearGradient(0, ridge - 18, 0, bandH + 4);
    feather.addColorStop(0, "rgba(0,0,0,0)");
    feather.addColorStop(0.55, meadowTop + "c4");
    feather.addColorStop(1, meadowTop + "ff");
    rect(0, ridge - 18, w, bandH - ridge + 22, feather);

    // Coordinate span for distant town, race bend and painterly Mediterranean trees
    const span = Math.max(380, 144 * w / (1.32 * ridge));
    c.save();
    c.scale(w / span, ridge / 144);

    // Subtle rolling hillside contours
    const hills = isWinter
      ? (night ? ["#354b66", "#2f435d", "#2b3e57"] : ["#bfd0e0", "#d0dde8", "#e1eaf2"])
      : isAutumn
        ? (night ? ["#39373a", "#322f33", "#2b2a2d"] : ["#868255", "#a4924c", "#b99c54"])
        : isSpring
          ? (night ? ["#254442", "#26463d", "#294136"] : ["#6ca166", "#81b257", "#9ac264"])
          : (night ? ["#2b4860", "#2b4952", "#2c4438"] : ["#6e956b", "#82a655", "#96b65e"]);
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(0, 210);
      for (let x = 0; x <= span + 2; x += 3) {
        c.lineTo(x, 128 + i * 11 + 6 * Math.sin(x * 0.02 + i * 2) + 4 * Math.sin(x * 0.048 - i));
      }
      c.lineTo(span, 210);
      c.fillStyle = hills[i];
      c.fill();
    }
    rect(0, 165, span, 1450, gradient(165, 320, meadowTop, meadowBot));

    // Distant painterly Mediterranean tree helpers
    const treeDark = color(pick("#2c5e3f", "#2d573b", "#75472b", "#3d5b56"), "#162d38");
    const treeMid = color(pick("#508e3e", "#4b8036", "#b77328", "#59776f"), "#224242");
    const treeHi = color(pick("#88b549", "#83a63e", "#dba033", "#e6eef5"), "#345447");
    const trunk = color("#7c5335", "#322d37");
    const blossom = isSpring ? color("#f5b6cc", "#7d5b6d") : null;

    function pine(x, y, k) {
      c.save(); c.translate(x, y); c.scale(k, k);
      oval(-2, 1, 10, 2.3, "#18272936");
      rect(-1.2, -12, 2.4, 12, trunk);
      oval(0, -13, 11, 7, treeDark);
      oval(-5, -16, 6.5, 5.5, treeMid);
      oval(5, -16.5, 7.5, 6, treeMid);
      oval(2, -19.5, 7.5, 4.5, treeHi);
      if (blossom) {
        oval(-4, -18, 3.8, 2.4, blossom);
        oval(4.5, -19, 3.4, 2.2, blossom);
      }
      c.restore();
    }
    function cypress(x, y, k) {
      c.save(); c.translate(x, y); c.scale(k, k);
      oval(-1, 1, 5, 1.8, "#18272930");
      rect(-1, -8, 2, 8, trunk);
      oval(0, -15, 3.8, 10, treeDark);
      oval(-0.8, -16.5, 2.5, 8, treeMid);
      if (isWinter) oval(-0.4, -23, 2.4, 2.5, color("#edf3f8", "#8da4be"));
      c.restore();
    }

    for (let i = 0; i < span * 0.28; i++) {
      const x = r() * span, y = 152 + 6 * Math.sin(x / 23) + r() * 14;
      if (r() > 0.72) cypress(x, y, 0.28 + r() * 0.34);
      else pine(x, y, 0.24 + r() * 0.34);
    }

    // 5. Right horizon: Mediterranean hillside villas & turquoise-domed chapel (NO Art-Deco skyscrapers!)
    c.save();
    c.translate(span - 380, 0);
    const plaster = color(pick("#f5e6c8", "#f3e1bd", "#ebd2ac", "#e3e8f0"), "#585c73");
    const shade = color(pick("#d5b78e", "#cfa87b", "#c59d6f", "#aec0d4"), "#3c425c");
    const roof = color(pick("#c7643b", "#c05b34", "#b2512f", "#dce5ee"), "#3d3544");
    const dome = color(pick("#4aa198", "#419a91", "#4b837e", "#c2d4e3"), "#294b58");
    const winCol = color("#426575", "#ffcf76");
    const villas = [
      [272, 22, 16, false],
      [292, 28, 22, false],
      [318, 24, 30, true],
      [340, 26, 20, false],
      [362, 20, 14, false],
    ];
    for (const [x, a, b, cupola] of villas) {
      const y = 176 - b;
      rect(x, y, a, b + 5, plaster);
      rect(x + a * 0.68, y, a * 0.32, b + 5, shade);
      poly(roof, x - 2, y + 1, x + a * 0.5, y - 9, x + a + 2, y + 1);
      if (isWinter) poly("#eef4f8", x - 1, y, x + a * 0.5, y - 8, x + a + 1, y, x + a * 0.5, y - 5);
      for (let j = 4; j < a - 3.5; j += 6) {
        rect(x + j, y + 4.5, 2.8, 4.5, night && r() > 0.25 ? "#ffd477" : winCol);
        if (b > 18) rect(x + j, y + 12, 2.8, 4.5, night && r() > 0.3 ? "#ffd477" : winCol);
      }
      if (cupola) {
        rect(x + a * 0.28, y - 15, a * 0.44, 8, plaster);
        c.beginPath();
        c.arc(x + a * 0.5, y - 15, a * 0.28, Math.PI, 0);
        c.fillStyle = dome;
        c.fill();
        rect(x + a * 0.5 - 0.8, y - 24.5, 1.6, 3.8, color("#e0b254", "#b59656"));
      }
    }
    cypress(268, 178, 0.72);
    cypress(344, 179, 0.62);
    cypress(376, 177, 0.55);
    c.restore();

    // Painterly ground speckles / blossoms / autumn leaves / snow
    for (let i = 0; i < span * 1.1; i++) {
      const col = isWinter
        ? color("#ffffff88", "#8ca4c444")
        : isAutumn
          ? color(i % 2 ? "#e8b34c54" : "#b85c2d40", "#7c683833")
          : isSpring
            ? color(i % 3 === 0 ? "#ffd9e76a" : "#fff19b58", "#6d8f5830")
            : color(i % 2 ? "#ffeb8a48" : "#3a68303e", "#81964d2b");
      oval(r() * span, 162 + r() * 170, 0.75 + 1.5 * r(), 0.62, col);
    }

    // 6. Harmonized softer glimpse of the neighbouring Mediterranean circuit bend on the left
    c.beginPath();
    c.moveTo(-14, 184);
    c.bezierCurveTo(32, 158, 138, 170, 140, 189);
    c.bezierCurveTo(143, 207, 68, 202, 58, 220);
    c.bezierCurveTo(48, 238, 142, 242, 98, 260);
    c.bezierCurveTo(48, 279, 24, 238, -21, 246);
    c.globalAlpha = 0.88;
    const verge = color(pick("#94a261", "#8d9a54", "#a98c4e", "#c9d7e3"), "#283e42");
    for (const [b, col, dash] of [
      [20, verge, []],
      [15, color("#efe0be", "#586073"), []],
      [15, color("#c95338", "#7d3e3b"), [9, 9]],
      [11, color("#687379", "#353b4e"), []],
    ]) {
      c.lineWidth = b; c.strokeStyle = col; c.setLineDash(dash); c.stroke();
    }
    c.setLineDash([]);
    c.globalAlpha = 1;
    // Miniature terracotta-roofed Mediterranean pit stalls
    for (let i = 0; i < 3; i++) {
      const x = 8 + 21 * i;
      rect(x, 191, 18, 10, color("#f5e2c0", "#616278"));
      rect(x + 2, 194, 14, 7, color("#395863", "#cc9560"));
      poly(color(i === 1 ? "#f2e7ce" : "#c75333", i === 1 ? "#777c8d" : "#6c3631"), x - 2.5, 192, x + 9, 183, x + 20.5, 192);
      if (isWinter) rect(x - 1, 189, 20, 2, "#edf3f8");
    }

    // 7. Framing foreground/midground cypresses & umbrella pines
    for (let i = 0; i < span * 0.075; i++) {
      const x = 175 + r() * (span - 175), y = 178 + r() * 26;
      if (r() > 0.72) cypress(x, y, 0.55 + r() * 0.45);
      else pine(x, y, 0.48 + r() * 0.52);
    }
    for (let i = 0; i < span * 0.12; i++) {
      const x = r() * span, y = 232 + 16 * Math.sin(i) + r() * 58;
      pine(x, x < 136 ? Math.max(y, 280 + 18 * r()) : y, 0.62 + 0.85 * r());
    }
    c.restore();
  }

  function build(T, scene, view, level, bays, onReady) {
    const backdrop = document.createElement("canvas");
    backdrop.className = "hills";
    backdrop.setAttribute("aria-hidden", "true");
    view.prepend(backdrop);

    let stamp = "", lastSize = null, activeSeason = "leto", activeNight = false;
    const r = rng(1041), pi = Math.PI, wide = level > 1;
    const half = [0, 2.6, 4.6, 6.33, 6.33, 6.33][level];
    const root = new T.Group(), inside = new T.Group(), outside = new T.Group();
    const marker = new T.Group(), snowGroup = new T.Group();
    scene.add(root);
    root.add(inside, outside, marker);
    outside.add(snowGroup);

    const tmp = new T.Object3D();
    const shapes = {
      block: new T.BoxGeometry(),
      cyl: new T.CylinderGeometry(1, 1, 1, 16),
      pot: new T.CylinderGeometry(1, 0.74, 1, 12),
      leaf: new T.IcosahedronGeometry(1, 1),
      bud: new T.IcosahedronGeometry(1, 0),
    };
    const batch = new Map();
    const matte = new T.MeshStandardMaterial({ roughness: 0.84, metalness: 0.02 });
    const metalMat = new T.MeshStandardMaterial({ roughness: 0.34, metalness: 0.72 });
    const foliageMat = new T.MeshStandardMaterial({ roughness: 0.88 });
    const bloomMat = new T.MeshStandardMaterial({ roughness: 0.82 });
    const litMat = new T.MeshBasicMaterial({ toneMapped: false });
    const snowMat = new T.MeshStandardMaterial({ color: "#edf3f8", roughness: 0.86 });
    const darkGlassMat = new T.MeshStandardMaterial({ color: "#2d4c5c", roughness: 0.16, metalness: 0.30, transparent: true, opacity: 0.34, emissive: new T.Color("#ffbe64"), emissiveIntensity: 0.0 });
    const goldGlassMat = new T.MeshStandardMaterial({ color: "#edd5a2", roughness: 0.16, metalness: 0.22, transparent: true, opacity: 0.44, emissive: new T.Color("#ffcf74"), emissiveIntensity: 0.20 });
    const nightLampMats = [];

    function makeLampMat(dayCol, nightCol, dayInt = 0.0, nightInt = 1.65) {
      const m = new T.MeshStandardMaterial({
        color: dayCol,
        emissive: new T.Color(nightCol),
        emissiveIntensity: dayInt,
        roughness: 0.35,
      });
      nightLampMats.push({ m, dayCol: new T.Color(dayCol), nightCol: new T.Color(nightCol), dayInt, nightInt });
      return m;
    }

    const lanternMat = makeLampMat("#fff1c8", "#ffbe52", 0.35, 2.2);
    const bayGlowMat = makeLampMat("#42362b", "#d9a25f", 0.08, 0.82);

    function add(host, shape, x, y, z, w, h, d, tint, rx = 0, ry = 0, rz = 0, role = "matte") {
      if (shape === "leaf" && w < 0.2) shape = "bud";
      const key = `${host.id}|${shape}|${role}`;
      if (!batch.has(key)) batch.set(key, { host, shape, role, items: [] });
      tmp.position.set(x, y, z);
      tmp.rotation.set(rx, ry, rz);
      tmp.scale.set(w, h, d);
      tmp.updateMatrix();
      batch.get(key).items.push([tmp.matrix.clone(), new T.Color(tint)]);
    }
    const block = (host, x, y, z, w, h, d, tint, ry = 0, role = "matte") =>
      add(host, "block", x, y, z, w, h, d, tint, 0, ry, 0, role);
    const rblock = (host, x, y, z, w, h, d, tint, rx = 0, ry = 0, rz = 0, role = "matte") =>
      add(host, "block", x, y, z, w, h, d, tint, rx, ry, rz, role);
    const leaf = (host, x, y, z, w, h, d, tint, ry = 0) =>
      add(host, "leaf", x, y, z, w, h, d, tint, 0, ry, 0, "foliage");
    const bloom = (host, x, y, z, w, h, d, tint) =>
      add(host, "bud", x, y, z, w, h, d, tint, 0, 0, 0, "bloom");
    const cyl = (host, x, y, z, rTop, h, tint, rx = 0, ry = 0, rz = 0, role = "matte") =>
      add(host, "cyl", x, y, z, rTop, h, rTop, tint, rx, ry, rz, role);
    const snow = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) =>
      add(snowGroup, "block", x, y, z, w, h, d, "#f0f5fa", rx, ry, rz, "snow");

    function plant(host, x, y, z, k) {
      add(host, "pot", x, y + 0.2 * k, z, 0.34 * k, 0.4 * k, 0.34 * k, "#ab5035");
      add(host, "pot", x, y + 0.405 * k, z, 0.385 * k, 0.095 * k, 0.385 * k, "#da784b");
      for (let i = 0; i < 10; i++) {
        const a = (2 * pi * i) / 10, u = x + 0.28 * k * Math.sin(a), v = z + 0.22 * k * Math.cos(a);
        leaf(host, u, y + k * (0.48 + r() * 0.13), v, k * 0.22, k * 0.18, k * 0.22, i % 2 ? "#426e38" : "#7b963a");
        bloom(host, u, y + k * (0.62 + r() * 0.16), v, k * 0.11, k * 0.10, k * 0.11, ["#f55a51", "#fff0ad", "#ce3761"][i % 3]);
      }
    }
    function cypress(host, x, z, h) {
      add(host, "pot", x, 0.46, z, 0.12, 1.15, 0.12, "#745037");
      for (let i = 0; i < 5; i++) {
        const a = (0.112 - 0.013 * i) * h;
        leaf(host, x + 0.03 * Math.sin(i), (0.3 + i * 0.125) * h, z, a, h * 0.21, a, ["#244b42", "#2e624c", "#42734c", "#527f47", "#71944a"][i]);
      }
    }
    function meshBox(host, x, y, z, w, h, d, mat, cast = true, recv = true) {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = recv;
      host.add(m);
      return m;
    }
    function lantern(host, x, y, z) {
      block(host, x, y + 0.18, z + 0.03, 0.10, 0.08, 0.06, "#2d3238", 0, "metal");
      block(host, x, y + 0.12, z + 0.11, 0.04, 0.04, 0.16, "#2d3238", 0, "metal");
      block(host, x, y + 0.04, z + 0.17, 0.20, 0.04, 0.20, "#2a2f36", 0, "metal");
      meshBox(host, x, y - 0.06, z + 0.17, 0.13, 0.17, 0.13, lanternMat, false, false);
      block(host, x, y - 0.16, z + 0.17, 0.17, 0.035, 0.17, "#2a2f36", 0, "metal");
    }
    function plane(host, w, h, x, y, z, paint, opacity = 1) {
      const c = document.createElement("canvas");
      c.width = Math.min(1280, Math.round(96 * w));
      c.height = Math.min(1280, Math.round(96 * h));
      const p = c.getContext("2d");
      p.scale(c.width / w, c.height / h);
      paint(p, w, h);
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const opts = { map, transparent: opacity < 1, opacity, depthWrite: opacity === 1 };
      const mesh = new T.Mesh(
        new T.PlaneGeometry(w, h),
        opacity === 1 ? new T.MeshStandardMaterial(opts) : new T.MeshBasicMaterial({ ...opts, toneMapped: false })
      );
      mesh.rotation.x = -pi / 2;
      mesh.position.set(x, y, z);
      mesh.receiveShadow = opacity === 1;
      host.add(mesh);
      return { mesh, c, p, map };
    }

    // -------------------------------------------------------------------------
    // Shared seasonal land, compass roundabout & roads (exact metre coordinates)
    // -------------------------------------------------------------------------
    const baseSlabMat = new T.MeshStandardMaterial({ color: "#82a147", roughness: 0.9 });
    const baseSlab = new T.Mesh(new T.BoxGeometry(136, 1.15, 79), baseSlabMat);
    baseSlab.position.set(0, -0.725, 34);
    baseSlab.receiveShadow = true;
    root.add(baseSlab);

    block(root, 0, -0.108, 5.61, 120, 0.066, 1.25, "#d7bc91");
    for (let i = -34; i <= 34; i++) {
      block(root, i * 1.12, -0.092, 6.11, 1.103, 0.094, 0.28, i % 2 ? "#e1c393" : "#f1d7ad");
    }

    const centre = 12.62;
    const meadow = [
      [-15.1, 24.6], [-10.8, 26.8], [10.5, 25.3], [15.2, 28.2], [-24, 32.6], [23, 31.8],
      [-16.7, 34.8], [1.6, 34.6], [-2.8, 37.3], [6.3, 36.8], [18.9, 39.3], [-32, 40.5],
      [9.6, 45.6], [-7.6, 48], [-2.1, 46.1], [-29, 48.2], [32.5, 46.4], [-41.5, 51], [1.7, 55.8],
    ];
    const groundC = document.createElement("canvas");
    groundC.width = 1280;
    groundC.height = 1280;
    const groundCtx = groundC.getContext("2d");
    const groundTex = new T.CanvasTexture(groundC);
    groundTex.colorSpace = T.SRGBColorSpace;
    groundTex.anisotropy = 4;
    const groundMesh = new T.Mesh(
      new T.PlaneGeometry(104, 96),
      new T.MeshStandardMaterial({ map: groundTex, roughness: 0.9 })
    );
    groundMesh.rotation.x = -pi / 2;
    groundMesh.position.set(0, -0.14, 42.5);
    groundMesh.receiveShadow = true;
    root.add(groundMesh);

    let paintedGroundSeason = "";
    function paintGround(season) {
      const s = normSeason(season);
      if (paintedGroundSeason === s) return;
      paintedGroundSeason = s;
      const isWinter = s === "zima", isAutumn = s === "jesen", isSpring = s === "jar";
      const grassBase = seasonPick(s, "#89ad4a", "#82a147", "#a58e4a", "#dce6f0");
      baseSlabMat.color.set(grassBase);
      const p = groundCtx, w = 104, h = 96;
      p.setTransform(groundC.width / w, 0, 0, groundC.height / h, 0, 0);
      p.translate(w / 2, centre + 5.5);
      p.fillStyle = grassBase;
      p.fillRect(-w / 2, -centre - 5.5, w, h);
      const rnd = rng(5212);
      const dotA = isWinter ? "#b8cada48" : isAutumn ? "#7d4f2836" : "#54793831";
      const dotB = isWinter ? "#ffffff72" : isSpring ? "#ffdde946" : isAutumn ? "#f2bf5842" : "#ffdf6930";
      for (let i = 0; i < 6500; i++) {
        p.fillStyle = i % 2 ? dotA : dotB;
        p.beginPath();
        p.ellipse((rnd() - 0.5) * w, rnd() * h - centre - 5.5, 0.09 + 0.34 * rnd(), 0.07 + 0.14 * rnd(), 0, 0, 2 * pi);
        p.fill();
      }
      function line(points, st, width, dash = []) {
        p.setLineDash(dash); p.strokeStyle = st; p.lineWidth = width; p.beginPath();
        for (let i = 0; i < points.length; i += 2) p.lineTo(points[i], points[i + 1]);
        p.stroke(); p.setLineDash([]);
      }
      function disc(radius, fill) {
        p.fillStyle = fill; p.beginPath(); p.arc(0, 0, radius, 0, 2 * pi); p.fill();
      }
      const cross = [-53, 0, 53, 0], exit = [0, 0, 0, 6, -3.6, 15, -9, 24, -22, 46, -46, 80];
      p.lineJoin = "round";
      for (const [col, rad, dw] of [
        ["#b39a79", 7.72, 7.35],
        ["#eed5b2", 7.59, 7.1],
        ["#a78e70", 6.77, 5.48],
        ["#ffedcb", 6.63, 5.24],
        [isWinter ? "#717c87" : "#69767d", 6.41, 4.87],
      ]) {
        disc(rad, col);
        line(cross, col, dw);
        line(exit, col, dw);
      }
      for (const side of [-1, 1]) line([side * 6, 0, side * 53, 0], "#fff4cf", 0.12, [1.34, 1.25]);
      line([0, 5.9, -3.6, 15, -9, 24, -22, 46, -46, 80], "#fff4cf", 0.12, [1.34, 1.25]);
      disc(3.84, "#554f47"); disc(3.74, "#f3d9ae"); disc(3.42, "#bd956c"); disc(3.34, "#e2ba82");
      for (let n = 0; n < 40; n++) {
        p.rotate(pi / 20); line([0, 2.25, 0, 3.39], "#ba916a", 0.046);
        if (!(n % 2)) line([0, 0.31, 0, 2.2], "#ba916a", 0.037);
      }
      for (const rad of [2.26, 1.65, 0.43]) {
        p.strokeStyle = "#bc8f5d"; p.lineWidth = 0.066; p.beginPath(); p.arc(0, 0, rad, 0, 2 * pi); p.stroke();
      }
      for (let i = 0; i < 8; i++) {
        p.rotate(pi / 4);
        p.fillStyle = i % 2 ? "#fff1c4" : "#c48f55";
        p.beginPath(); p.moveTo(-0.32, 0.42); p.lineTo(0, i % 2 ? 1.52 : 2.08); p.lineTo(0.32, 0.42); p.fill();
      }
      disc(0.42, "#fff1c4");
      for (const [x, z] of meadow) {
        p.fillStyle = "#25371240";
        p.beginPath(); p.ellipse(x - 0.48, z - centre - 0.92, 2.1, 1.55, -0.33, 0, 2 * pi); p.fill();
      }
      groundTex.needsUpdate = true;
    }
    paintGround("leto");

    // Foreground meadow trees & hedges
    const stone = ["#c89764", "#dfb685", "#e6c499", "#d6ae81", "#f1cd9b"];
    const garden = rng(423);
    for (const [x, z] of meadow) {
      add(root, "pot", x, 0.89, z, 0.164, 2.1, 0.164, "#795338");
      for (let j = 0; j < 6; j++) {
        const a = (pi * j) / 3;
        leaf(root, x + 0.87 * Math.cos(a), 1.96 + garden() * 0.52, z + 0.85 * Math.sin(a), 1.22, 0.84, 1.08, j % 2 ? "#659343" : "#397345");
      }
      leaf(root, x + 0.16, 2.96, z, 1.56, 0.84, 1.48, "#8eac45");
      for (let j = 0; j < 6; j++) {
        const u = x + garden() * 2.9 - 1.45, v = z + garden() * 0.81;
        leaf(root, u, 0.18, v, 0.45, 0.48, 0.46, "#59863e");
        bloom(root, u, 0.56, v, 0.15, 0.14, 0.14, j % 2 ? "#ffe695" : "#ff748b");
      }
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 24; i++) {
        const x = s * (4.4 + i * 0.85), z = centre + Math.max(4.29, Math.sqrt(Math.max(0, 8.35 * 8.35 - x * x)));
        leaf(root, x, 0.195, z, 0.57, 0.45, 0.53, i % 2 ? "#608539" : "#7d9e4e");
        for (let j = 0; j < 3; j++) bloom(root, x + garden() - 0.5, 0.49 + garden() * 0.18, z + garden() * 0.52 - 0.26, 0.11, 0.11, 0.09, j % 2 ? "#ed5349" : "#ffb853");
      }
      for (let i = 0; i < 18; i++) {
        const z = centre + 7 + i * 0.93, x = -0.44 * (z - centre - 6) + s * (4.7 + garden() * 0.8);
        leaf(root, x, 0.15, z, 0.76, 0.35 + garden() * 0.31, 0.81, i % 3 ? "#5e8837" : "#9ba63e");
        for (let j = 0; j < 3; j++) bloom(root, x + garden() - 0.5, 0.45 + garden() * 0.16, z + garden() * 0.7 - 0.35, 0.14, 0.12, 0.13, j % 2 ? "#ff8b89" : "#fff0ad");
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 18; i++) {
        const x = side * (half + 1.6 + i * 0.97);
        block(root, x, 0.22, -4.76, 0.963, 0.735, 0.46, stone[i % 5]);
        block(root, x, 0.628, -4.76, 0.967, 0.1, 0.57, "#eed0a6");
        snow(x, 0.70, -4.76, 0.97, 0.08, 0.58);
        if (i % 3 === 2) cypress(root, x, -3.94, 2.2 + 1.18 * r());
        for (const z of [-3.53, 4.54]) {
          const y = 0.18 + 0.22 * r();
          leaf(root, x, y, z, 0.72, y + 0.19, 0.68, i % 3 ? "#578140" : "#809746");
          for (let j = 0; j < 3; j++) bloom(root, x + r() - 0.5, 2 * y + 0.085, z + r() * 0.7 - 0.35, 0.11, 0.10, 0.11, j % 2 ? "#e44a6b" : "#ffa956");
        }
      }
      for (let i = 0; i < 3; i++) {
        const x = side * (half + 4.25 + i * 5.4), z = 1.3 - r() * 1.7;
        add(root, "pot", x, 1.21, z, 0.147, 2.68, 0.147, "#83603d");
        for (let j = 0; j < 8; j++) {
          const a = (j * pi) / 4;
          leaf(root, x + 1.07 * Math.sin(a), 2.65 + r() * 0.36, z + 0.97 * Math.cos(a), 1.22, 0.65, 1.15, j % 3 ? "#487546" : "#7e993a");
        }
        leaf(root, x, 3.54, z, 1.6, 0.67, 1.5, "#85a03d");
      }
    }

    // -------------------------------------------------------------------------
    // Level-specific painted forecourt aprons matching GAR_L1..GAR_L5.webp
    // -------------------------------------------------------------------------
    function paintPlaza(p, w, h) {
      if (level === 1) {
        // Rustic dirt & warm gravel yard framed by grass tufts
        p.fillStyle = "#7a9e43";
        p.fillRect(0, 0, w, h);
        p.fillStyle = "#bf996b";
        p.beginPath();
        p.ellipse(w / 2, h * 0.66, w * 0.44, h * 0.34, -0.06, 0, 2 * pi);
        p.fill();
        p.fillStyle = "#caa77a";
        p.fillRect(w * 0.24, 0, w * 0.52, h * 0.72);
        const rnd = rng(101);
        for (let i = 0; i < 240; i++) {
          p.fillStyle = i % 3 === 0 ? "#a9825644" : i % 3 === 1 ? "#e0c59755" : "#5e7f3433";
          p.beginPath();
          p.ellipse(rnd() * w, rnd() * h, 0.08 + rnd() * 0.26, 0.05 + rnd() * 0.12, 0, 0, 2 * pi);
          p.fill();
        }
      } else if (level === 2) {
        // Warm Tuscan sandstone cobblestones
        p.fillStyle = "#a67e59";
        p.fillRect(0, 0, w, h);
        const cw = 0.54, ch = 0.38;
        const pal = ["#dfb886", "#d4aa77", "#e8c596", "#c99a69", "#e1bc8c"];
        const rnd = rng(202);
        for (let row = 0; row * ch < h; row++) {
          const off = (row % 2) * (cw * 0.5);
          for (let col = -1; col * cw < w + cw; col++) {
            p.fillStyle = pal[Math.floor(rnd() * pal.length)];
            p.fillRect(col * cw + off + 0.025, row * ch + 0.025, cw - 0.05, ch - 0.05);
          }
        }
      } else if (level === 3) {
        // Cream-and-terracotta checkered Mediterranean courtyard
        const s2 = 0.62;
        const nX = Math.ceil(w / s2), nY = Math.ceil(h / s2);
        for (let ix = 0; ix < nX; ix++) {
          for (let iy = 0; iy < nY; iy++) {
            p.fillStyle = (ix + iy) % 2 === 0 ? "#f2dfc0" : "#d39562";
            p.fillRect(ix * s2, iy * s2, s2, s2);
            p.strokeStyle = "#b9845644";
            p.lineWidth = 0.03;
            p.strokeRect(ix * s2, iy * s2, s2, s2);
          }
        }
      } else if (level === 4) {
        // Grand sandstone plaza with framed diamond centre inlay
        p.fillStyle = "#c9a679";
        p.fillRect(0, 0, w, h);
        const s2 = 0.72;
        for (let ix = 0; ix * s2 < w; ix++) {
          for (let iy = 0; iy * s2 < h; iy++) {
            p.fillStyle = (ix + iy) % 2 === 0 ? "#ebd0a3" : "#e2c18f";
            p.fillRect(ix * s2 + 0.02, iy * s2 + 0.02, s2 - 0.04, s2 - 0.04);
          }
        }
        p.save();
        p.translate(w / 2, h * 0.78);
        p.strokeStyle = "#b88954";
        p.lineWidth = 0.14;
        p.beginPath(); p.moveTo(0, -1.55); p.lineTo(1.75, 0); p.lineTo(0, 1.55); p.lineTo(-1.75, 0); p.closePath(); p.stroke();
        p.fillStyle = "#f4dfb8"; p.fill();
        p.strokeStyle = "#c9975a";
        p.lineWidth = 0.08;
        p.beginPath(); p.moveTo(0, -0.82); p.lineTo(0.92, 0); p.lineTo(0, 0.82); p.lineTo(-0.92, 0); p.closePath(); p.stroke();
        p.restore();
      } else {
        // Luxury cream travertine flagstone plaza with warm gold inlay lines
        p.fillStyle = "#cab79a";
        p.fillRect(0, 0, w, h);
        const s2 = 0.85;
        const pal = ["#ece1cf", "#e5d7bf", "#f0e7d8", "#dfd0b6"];
        const rnd = rng(505);
        for (let ix = 0; ix * s2 < w; ix++) {
          for (let iy = 0; iy * s2 < h; iy++) {
            p.fillStyle = pal[Math.floor(rnd() * pal.length)];
            p.fillRect(ix * s2 + 0.02, iy * s2 + 0.02, s2 - 0.04, s2 - 0.04);
          }
        }
        p.strokeStyle = "#d9ae58";
        p.lineWidth = 0.07;
        p.strokeRect(0.35, 0.35, w - 0.7, h - 0.7);
      }
    }

    function forecourt(host, w, front) {
      const back = -4.5, length = front - back, mid = (front + back) / 2;
      block(host, 0, -0.155, mid, w * 2, 0.09, length, "#846855");
      block(host, 0, -0.175, mid, 2 * w + 0.04, 0.16, length + 0.04, level === 5 ? "#e9decb" : "#dfbe8b");
      plane(host, w * 2 - 0.2, length - 0.2, 0, -0.088, mid, paintPlaza);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const x = side * (w - 0.37), z = back + 0.54 + i * (length - 0.96) / 8;
          leaf(host, x, 0.04, z, 0.52, 0.24 + r() * 0.21, 0.64, i % 2 ? "#5c843a" : "#779239");
          for (let j = 0; j < 4; j++) {
            bloom(host, x + r() * 0.54 - 0.27, 0.34 + r() * 0.14, z + r() * 0.64 - 0.32, 0.09, 0.09, 0.08, j % 2 ? "#ffcd68" : "#e75d57");
          }
        }
        plant(host, side * (w - 0.73), -0.095, front - 0.53, 1.05);
      }
      for (let j = 0; j < Math.ceil(w * 2); j++) {
        const n = Math.ceil(w * 2);
        block(host, -w + ((j + 0.5) * w * 2) / n, -0.09, front - 0.14, (w * 2) / n - 0.014, 0.12, 0.34, level === 5 ? "#efe5d2" : "#f4d39c");
      }
    }

    forecourt(inside, half + 0.96, 4.98);
    // Keep L5 outside courtyard flush below GLB interior floor so open bays stay unobstructed.
    forecourt(outside, half + 1.49, 6.58);

    // -------------------------------------------------------------------------
    // Harmonized Interior Cutaway Walls & Coping per Level (inside group)
    // -------------------------------------------------------------------------
    const intCoping = ["#9c683c", "#bf5e37", "#3ea49d", "#c8a36e", "#e3b44c"][level - 1];
    const intPost = ["#7c522f", "#b65a36", "#3ea49d", "#d4b078", "#e5d9c3"][level - 1];
    const intAccent = ["#5e3b1f", "#8a4227", "#2c7c77", "#b88f54", "#dfb24f"][level - 1];
    for (const s of [-1, 1]) {
      cypress(root, s * (half + 0.26), -3.63, 4.52);
      cypress(root, s * (half - 0.48), -3.94, 3.83);
      if (!wide && s > 0) continue;
      block(inside, s * (half - 0.11), 3.14, 0, 0.29, 0.12, 6.62, intCoping);
      block(inside, s * (half - 0.11), 1.52, 3.21, 0.29, 3.07, 0.23, intPost);
      block(inside, s * (half - 0.11), 0.19, 3.22, 0.34, 0.38, 0.28, intAccent);
    }
    block(inside, 0, 3.14, -3.18, 2 * half, 0.14, 0.29, intCoping);
    block(inside, 0, 2.89, -3.035, 2 * half - 0.42, 0.28, 0.086, intAccent);
    if (level >= 4) block(inside, 0, 3.01, -2.985, 2 * half - 0.42, 0.034, 0.06, "#f8c159");

    // -------------------------------------------------------------------------
    // Bespoke 3D Procedural Exteriors matching GAR_L1..GAR_L5.webp
    // -------------------------------------------------------------------------
    function buildBayInterior(cx, bayW, bayH, depth, lift = false) {
      // True open-front 3D recessed alcove (NO solid front wall blocking depth!).
      const zBack = 3.30 - depth;
      const zMid = 3.30 - depth * 0.5;
      // Back wall, left/right side walls, dark ceiling, warm concrete/tiled floor
      meshBox(outside, cx, bayH * 0.5, zBack, bayW + 0.08, bayH, 0.14, bayGlowMat, false, true);
      meshBox(outside, cx - bayW * 0.5, bayH * 0.5, zMid, 0.12, bayH, depth, bayGlowMat, false, true);
      meshBox(outside, cx + bayW * 0.5, bayH * 0.5, zMid, 0.12, bayH, depth, bayGlowMat, false, true);
      block(outside, cx, bayH - 0.05, zMid, bayW + 0.08, 0.12, depth, "#322b25");
      block(outside, cx, -0.02, zMid, bayW + 0.08, 0.10, depth + 0.12, "#8f8370");
      // Glowing ceiling fluorescent light bar inside alcove
      block(outside, cx, bayH - 0.18, zMid + 0.18, bayW * 0.64, 0.07, 0.16, "#ffe9a8", 0, "lit");
      // Wooden workbench + pegboard + tools along back wall
      block(outside, cx, 0.44, zBack + 0.34, bayW * 0.72, 0.80, 0.44, "#7a5130");
      block(outside, cx, 0.87, zBack + 0.34, bayW * 0.76, 0.08, 0.48, "#b07f50");
      block(outside, cx, 1.40, zBack + 0.10, bayW * 0.64, 0.62, 0.05, "#4e5c62");
      block(outside, cx - bayW * 0.18, 1.40, zBack + 0.13, 0.28, 0.24, 0.04, "#c94332");
      block(outside, cx + bayW * 0.16, 1.42, zBack + 0.13, 0.34, 0.18, 0.04, "#e6b84c");
      if (lift) {
        // Yellow hydraulic ramp strips hinting at a car lift inside bay 0
        block(outside, cx - 0.56, 0.08, zMid + 0.05, 0.26, 0.10, depth * 0.78, "#dfa72c");
        block(outside, cx + 0.56, 0.08, zMid + 0.05, 0.26, 0.10, depth * 0.78, "#dfa72c");
        block(outside, cx - 0.90, 0.86, zMid - 0.12, 0.14, 1.65, 0.16, "#b83a2d");
      } else {
        // Red chest hint + spare tire inside secondary bays
        block(outside, cx + bayW * 0.25, 0.36, zBack + 0.72, 0.44, 0.68, 0.34, "#be3a2d");
        cyl(outside, cx - bayW * 0.28, 0.28, zBack + 0.76, 0.26, 0.18, "#262a2f", 0, 0, pi / 2);
      }
    }

    function tireStack(x, z, count) {
      for (let i = 0; i < count; i++) {
        cyl(outside, x, 0.13 + i * 0.23, z, 0.32, 0.22, i % 2 ? "#2a2d32" : "#353940");
        cyl(outside, x, 0.135 + i * 0.23, z, 0.16, 0.23, "#1b1d20");
      }
    }

    function buildL1() {
      // Rustic timber-plank workshop, corrugated silver/rust gable roof, chimney, open Z-doors
      const W = half * 2 + 0.16, H = 2.68, D = 6.66;
      const wood = ["#a26e41", "#926137", "#b07b4b", "#86572f"];
      // Left, right, back walls
      block(outside, -W / 2 + 0.12, H / 2, 0, 0.24, H, D, wood[0]);
      block(outside, W / 2 - 0.12, H / 2, 0, 0.24, H, D, wood[1]);
      block(outside, 0, H / 2, -D / 2 + 0.12, W, H, 0.24, wood[2]);
      // Front piers flanking open bay (x in [-1.45, +1.45])
      block(outside, -2.06, H / 2, D / 2 - 0.12, 1.24, H, 0.24, wood[1]);
      block(outside, 2.06, H / 2, D / 2 - 0.12, 1.24, H, 0.24, wood[0]);
      block(outside, 0, 2.48, D / 2 - 0.12, 3.0, 0.42, 0.24, wood[2]);
      // Vertical timber planks along side AND front walls
      for (let i = 0; i < 14; i++) {
        const z = -D / 2 + 0.26 + i * ((D - 0.52) / 13);
        block(outside, -W / 2 - 0.01, H / 2, z, 0.04, H, 0.42, wood[i % 4]);
        block(outside, W / 2 + 0.01, H / 2, z, 0.04, H, 0.42, wood[(i + 1) % 4]);
      }
      for (let i = 0; i < 3; i++) {
        block(outside, -2.42 + i * 0.36, H / 2, D / 2 + 0.01, 0.31, H, 0.04, wood[i % 4]);
        block(outside, 1.70 + i * 0.36, H / 2, D / 2 + 0.01, 0.31, H, 0.04, wood[(i + 2) % 4]);
      }
      // Corner timber posts + dark doorway frame
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        block(outside, sx * (W / 2 - 0.06), H / 2, sz * (D / 2 - 0.06), 0.26, H + 0.08, 0.26, "#664023");
      }
      block(outside, -1.45, 1.14, D / 2 + 0.02, 0.14, 2.28, 0.22, "#59351a");
      block(outside, 1.45, 1.14, D / 2 + 0.02, 0.14, 2.28, 0.22, "#59351a");
      block(outside, 0, 2.28, D / 2 + 0.02, 3.04, 0.16, 0.24, "#59351a");
      block(outside, 0, H, D / 2 + 0.02, W + 0.08, 0.12, 0.14, "#6c4425");
      // Gable triangles (front & back) + vertical gable slats
      const gShape = new T.Shape();
      gShape.moveTo(-W / 2, 0); gShape.lineTo(W / 2, 0); gShape.lineTo(0, 1.62); gShape.closePath();
      const gGeo = new T.ExtrudeGeometry(gShape, { depth: 0.22, bevelEnabled: false });
      const gMat = new T.MeshStandardMaterial({ color: "#9c683d", roughness: 0.88 });
      for (const z of [-D / 2, D / 2 - 0.22]) {
        const gm = new T.Mesh(gGeo, gMat);
        gm.position.set(0, H, z);
        gm.castShadow = true; gm.receiveShadow = true;
        outside.add(gm);
      }
      for (let i = -5; i <= 5; i++) {
        const px = i * 0.44;
        const ph = Math.max(0.18, 1.56 * (1 - Math.abs(px) / (W / 2)));
        block(outside, px, H + ph * 0.5, D / 2 + 0.01, 0.36, ph, 0.04, wood[(i + 6) % 4]);
      }
      // Pitched corrugated roof with alternating galvanized-silver & rust-terracotta panels
      const slopeAng = Math.atan2(1.68, W / 2 + 0.34);
      const slopeLen = Math.hypot(W / 2 + 0.34, 1.68) + 0.22;
      const roofCols = ["#b0bac0", "#c46b3e", "#9fa8ae", "#cf7843", "#b8c1c6", "#b86035"];
      const strips = 10, stripW = (D + 0.56) / strips;
      for (const side of [-1, 1]) {
        const rx = side * (W / 4 + 0.14), ry = H + 0.84;
        for (let i = 0; i < strips; i++) {
          const z = -D / 2 - 0.28 + (i + 0.5) * stripW;
          const col = roofCols[(i + (side > 0 ? 1 : 0)) % roofCols.length];
          rblock(outside, rx, ry, z, slopeLen, 0.11, stripW - 0.01, col, 0, 0, -side * slopeAng, "metal");
          snow(rx, ry + 0.08, z, slopeLen - 0.06, 0.09, stripW + 0.01, 0, 0, -side * slopeAng);
        }
      }
      block(outside, 0, H + 1.69, 0, 0.28, 0.16, D + 0.62, "#9a502d", 0, "metal");
      snow(0, H + 1.80, 0, 0.30, 0.08, D + 0.62);

      // Dark iron stove pipe chimney on left roof slope
      cyl(outside, -1.25, H + 1.56, -0.75, 0.17, 1.05, "#464b52", 0, 0, 0, "metal");
      cyl(outside, -1.25, H + 2.09, -0.75, 0.27, 0.08, "#33373d", 0, 0, 0, "metal");
      block(outside, -1.25, H + 1.05, -0.75, 0.56, 0.16, 0.56, "#8c4a2e");

      // Open bay recessed 3D workshop & swinging Z-braced wooden barn doors
      buildBayInterior(0, 2.86, 2.26, 2.2, true);
      for (const side of [-1, 1]) {
        const doorPivot = new T.Group();
        doorPivot.position.set(side * 1.44, 0, D / 2 + 0.04);
        doorPivot.rotation.y = side * 0.98;
        const dMat = new T.MeshStandardMaterial({ color: "#9c6438", roughness: 0.85 });
        const bMat = new T.MeshStandardMaterial({ color: "#683f20", roughness: 0.85 });
        meshBox(doorPivot, -side * 0.68, 1.13, 0, 1.36, 2.24, 0.10, dMat);
        meshBox(doorPivot, -side * 0.68, 2.15, 0.055, 1.34, 0.14, 0.05, bMat);
        meshBox(doorPivot, -side * 0.68, 0.14, 0.055, 1.34, 0.14, 0.05, bMat);
        const diag = new T.Mesh(new T.BoxGeometry(1.75, 0.13, 0.05), bMat);
        diag.position.set(-side * 0.68, 1.13, 0.055);
        diag.rotation.z = side * 0.92;
        doorPivot.add(diag);
        outside.add(doorPivot);
      }
      lantern(outside, 0, 2.52, D / 2 + 0.01);

      // Left window, leaning ladder, crates, stacked tires, right wooden barrel
      block(outside, -W / 2 - 0.06, 1.42, -0.35, 0.08, 0.96, 1.04, "#5c3920");
      meshBox(outside, -W / 2 - 0.08, 1.42, -0.35, 0.06, 0.78, 0.86, darkGlassMat, false, false);
      block(outside, -W / 2 - 0.10, 1.42, -0.35, 0.05, 0.82, 0.06, "#5c3920");
      block(outside, -W / 2 - 0.10, 1.42, -0.35, 0.05, 0.06, 0.90, "#5c3920");
      for (const dz of [-0.26, 0.26]) {
        rblock(outside, -W / 2 - 0.36, 1.08, 1.25 + dz, 0.07, 2.38, 0.07, "#9d6e42", 0, 0, -0.30);
      }
      for (let i = 0; i < 6; i++) {
        rblock(outside, -W / 2 - 0.60 + i * 0.095, 0.30 + i * 0.31, 1.25, 0.05, 0.05, 0.56, "#7e5330", 0, 0, -0.30);
      }
      block(outside, -W / 2 - 0.58, 0.30, 0.05, 0.72, 0.58, 0.82, "#b47f4a");
      block(outside, -W / 2 - 0.54, 0.82, -0.10, 0.62, 0.46, 0.66, "#9e6d3d");
      tireStack(-W / 2 - 0.62, -1.35, 4);
      // Right wooden barrel + small wooden crate
      cyl(outside, W / 2 + 0.52, 0.48, 2.45, 0.36, 0.94, "#7a4e2d");
      cyl(outside, W / 2 + 0.52, 0.72, 2.45, 0.375, 0.06, "#343940", 0, 0, 0, "metal");
      cyl(outside, W / 2 + 0.52, 0.24, 2.45, 0.375, 0.06, "#343940", 0, 0, 0, "metal");
      block(outside, W / 2 + 0.56, 0.28, 1.15, 0.62, 0.54, 0.66, "#b47f4a");
    }

    function buildTerracottaRoof(cx, cz, w, d, eaveY, peakY, ribs = 14) {
      const slopeAng = Math.atan2(peakY - eaveY, d / 2 + 0.32);
      const slopeLen = Math.hypot(d / 2 + 0.32, peakY - eaveY) + 0.16;
      const midY = (eaveY + peakY) / 2;
      const cols = ["#cc5a2c", "#d66835", "#bf5026", "#de723b"];
      for (const side of [-1, 1]) {
        const rz = cz + side * (d / 4 + 0.12);
        rblock(outside, cx, midY, rz, w + 0.52, 0.14, slopeLen, "#be5228", side * slopeAng);
        snow(cx, midY + 0.10, rz, w + 0.48, 0.09, slopeLen - 0.08, side * slopeAng);
        for (let i = 0; i < ribs; i++) {
          const rx = cx - w / 2 - 0.12 + ((i + 0.5) * (w + 0.24)) / ribs;
          rblock(outside, rx, midY + 0.09, rz, 0.18, 0.11, slopeLen + 0.04, cols[i % cols.length], side * slopeAng);
        }
      }
      block(outside, cx, peakY + 0.08, cz, w + 0.58, 0.18, 0.28, "#b04822");
      snow(cx, peakY + 0.20, cz, w + 0.56, 0.08, 0.30);
    }

    function buildArchBay(cx, zFront, bayW, bayH, brickCol, altCol = "#d98c62") {
      // Smooth continuous 17-voussoir masonry arch framing the open garage bay cleanly
      const rx = bayW / 2, ry = 0.56, baseY = bayH - ry * 0.58;
      const segs = 17;
      for (let i = 0; i < segs; i++) {
        const a = (pi * (i + 0.5)) / segs;
        const ax = cx - Math.cos(a) * (rx + 0.04);
        const ay = baseY + Math.sin(a) * ry;
        const tangent = Math.atan2(Math.cos(a) * ry, Math.sin(a) * rx);
        rblock(outside, ax, ay, zFront + 0.04, 0.22, 0.28, 0.26, i % 2 ? brickCol : altCol, 0, 0, tangent);
      }
      // Side brick/stone jamb pilasters grounding the arch
      block(outside, cx - rx - 0.10, baseY * 0.5, zFront + 0.04, 0.22, baseY, 0.24, brickCol);
      block(outside, cx + rx + 0.10, baseY * 0.5, zFront + 0.04, 0.22, baseY, 0.24, brickCol);
      // Central carved keystone
      block(outside, cx, baseY + ry + 0.03, zFront + 0.07, 0.26, 0.34, 0.28, "#ebd2a8");
    }

    function buildL2() {
      // Tuscan red-brick 2-bay garage, terracotta barrel-tile roof, red-and-white striped awning
      const W = half * 2 + 0.18, H = 3.36, D = 6.68;
      // Brick lower body (y=0..2.65) + cream stucco upper band (y=2.65..3.36)
      block(outside, -W / 2 + 0.14, 1.32, 0, 0.28, 2.65, D, "#bf5e39");
      block(outside, W / 2 - 0.14, 1.32, 0, 0.28, 2.65, D, "#b55633");
      block(outside, 0, 1.32, -D / 2 + 0.14, W, 2.65, 0.28, "#bf5e39");
      block(outside, -W / 2 + 0.14, 3.00, 0, 0.28, 0.72, D, "#f0ddb6");
      block(outside, W / 2 - 0.14, 3.00, 0, 0.28, 0.72, D, "#f0ddb6");
      block(outside, 0, 3.00, -D / 2 + 0.14, W, 0.72, 0.28, "#f0ddb6");
      // Front brick piers around 2 bays at x = -1.73, +1.73 (width 2.75 each)
      for (const [x1, x2] of [[-W / 2, -3.10], [-0.36, 0.36], [3.10, W / 2]]) {
        block(outside, (x1 + x2) / 2, 1.32, D / 2 - 0.14, x2 - x1, 2.65, 0.28, "#c2613b");
      }
      block(outside, 0, 2.50, D / 2 - 0.14, W, 0.62, 0.28, "#c96740");
      block(outside, 0, 3.06, D / 2 - 0.14, W, 0.62, 0.28, "#f3e0b8");
      // Subtle horizontal brick mortar accents across front piers
      for (let rIdx = 0; rIdx < 7; rIdx++) {
        const yB = 0.42 + rIdx * 0.31;
        for (const [cx, cw] of [[-3.94, 1.62], [0, 0.70], [3.94, 1.62]]) {
          block(outside, cx, yB, D / 2 + 0.005, cw, 0.04, 0.02, "#a24c2b");
        }
      }
      // Stone base plinth & corner quoins
      block(outside, 0, 0.16, 0, W + 0.12, 0.32, D + 0.10, "#d7be98");
      for (const sx of [-1, 1]) for (let q = 0; q < 6; q++) {
        block(outside, sx * (W / 2 + 0.02), 0.45 + q * 0.38, D / 2 - 0.06, 0.32, 0.22, 0.34, q % 2 ? "#e5c89e" : "#d7b487");
        block(outside, sx * (W / 2 + 0.02), 0.45 + q * 0.38, -D / 2 + 0.06, 0.32, 0.22, 0.34, q % 2 ? "#e5c89e" : "#d7b487");
      }
      // Side arched windows
      for (const wz of [-1.2, 1.2]) {
        block(outside, -W / 2 - 0.04, 1.38, wz, 0.12, 1.12, 0.96, "#ecd5ad");
        meshBox(outside, -W / 2 - 0.07, 1.38, wz, 0.08, 0.92, 0.72, darkGlassMat, false, false);
        block(outside, -W / 2 - 0.09, 0.84, wz, 0.16, 0.10, 1.06, "#dfc194");
      }
      // Gable cream walls
      const gShape = new T.Shape();
      gShape.moveTo(-D / 2, 0); gShape.lineTo(D / 2, 0); gShape.lineTo(0, 1.56); gShape.closePath();
      const gGeo = new T.ExtrudeGeometry(gShape, { depth: 0.28, bevelEnabled: false });
      const gMat = new T.MeshStandardMaterial({ color: "#f2dfba", roughness: 0.86 });
      for (const sx of [-1, 1]) {
        const gm = new T.Mesh(gGeo, gMat);
        gm.rotation.y = pi / 2;
        gm.position.set(sx < 0 ? -W / 2 : W / 2 - 0.28, H, 0);
        gm.castShadow = true; gm.receiveShadow = true;
        outside.add(gm);
      }
      // Terracotta barrel-tile roof + cream brick chimney on right ridge
      buildTerracottaRoof(0, 0, W, D, H, H + 1.58, 18);
      block(outside, 2.55, H + 1.62, -0.45, 0.62, 0.96, 0.62, "#f0ddb6");
      block(outside, 2.55, H + 2.12, -0.45, 0.74, 0.16, 0.74, "#c95f34");
      snow(2.55, H + 2.23, -0.45, 0.74, 0.07, 0.74);

      // Iconic red-and-white striped sloped awning raised slightly so arches breathe underneath!
      const awnW = W - 0.24, stripes = 18, sw = awnW / stripes;
      for (let i = 0; i < stripes; i++) {
        const ax = -awnW / 2 + (i + 0.5) * sw;
        const col = i % 2 === 0 ? "#d63b2c" : "#faf3e3";
        rblock(outside, ax, 2.90, D / 2 + 0.50, sw, 0.09, 1.12, col, 0.42);
        block(outside, ax, 2.60, D / 2 + 1.00, sw, 0.18, 0.06, col);
        snow(ax, 2.98, D / 2 + 0.50, sw + 0.01, 0.07, 1.04, 0.42);
      }
      // Two brick-arched open 3D bays + sconces
      bays.forEach((bx, idx) => {
        buildBayInterior(bx, 2.68, 2.18, 2.2, idx === 0);
        buildArchBay(bx, D / 2 - 0.06, 2.62, 2.26, "#b44d2a");
      });
      lantern(outside, -3.55, 1.88, D / 2);
      lantern(outside, 3.55, 1.88, D / 2);
      // Detailed red rolling tool chest with horizontal drawer faces, handles & casters
      block(outside, 0, 0.48, D / 2 + 0.28, 0.78, 0.84, 0.44, "#c43528");
      block(outside, 0, 0.92, D / 2 + 0.28, 0.82, 0.06, 0.48, "#33383e", 0, "metal");
      for (let d = 0; d < 4; d++) {
        block(outside, 0, 0.22 + d * 0.19, D / 2 + 0.51, 0.66, 0.13, 0.03, "#a82a20");
        block(outside, 0, 0.23 + d * 0.19, D / 2 + 0.53, 0.36, 0.03, 0.03, "#d8dee4", 0, "metal");
      }
      for (const sx of [-0.28, 0.28]) cyl(outside, sx, 0.06, D / 2 + 0.28, 0.07, 0.08, "#222529", pi / 2, 0, 0);
      plant(outside, -4.15, -0.09, D / 2 + 0.46, 1.05);
      plant(outside, 4.15, -0.09, D / 2 + 0.46, 1.05);
      // Tire rack on cobblestone forecourt with bright wheel rims
      block(outside, 2.35, 0.36, D / 2 + 2.2, 1.38, 0.06, 0.52, "#464b52", 0, "metal");
      block(outside, 2.35, 0.84, D / 2 + 2.2, 1.38, 0.06, 0.52, "#464b52", 0, "metal");
      for (const sx of [-0.66, 0.66]) block(outside, 2.35 + sx, 0.48, D / 2 + 2.2, 0.06, 0.96, 0.50, "#464b52", 0, "metal");
      for (let i = 0; i < 4; i++) {
        const tx = 1.92 + i * 0.28;
        cyl(outside, tx, 0.60, D / 2 + 2.2, 0.26, 0.21, "#2a2e34", 0, 0, pi / 2);
        cyl(outside, tx, 0.60, D / 2 + 2.2, 0.13, 0.23, "#a8b0b8", 0, 0, pi / 2, "metal");
      }
    }

    function buildL3() {
      // Mediterranean sandstone workshop, SINGLE stepped turquoise parapet gable, pergola, bougainvillea, pennant bunting, red fuel pump
      const W = half * 2 + 0.18, H = 3.16, D = 6.68;
      // Sandstone walls
      block(outside, -W / 2 + 0.14, H / 2, 0, 0.28, H, D, "#ecd8b2");
      block(outside, W / 2 - 0.14, H / 2, 0, 0.28, H, D, "#e4cda3");
      block(outside, 0, H / 2, -D / 2 + 0.14, W, H, 0.28, "#ecd8b2");
      // Front piers around 3 bays (-3.46, 0, +3.46)
      for (const [x1, x2] of [[-W / 2, -4.82], [-2.10, -1.36], [1.36, 2.10], [4.82, W / 2]]) {
        block(outside, (x1 + x2) / 2, H / 2, D / 2 - 0.14, x2 - x1, H, 0.28, "#eedbb7");
      }
      block(outside, 0, 2.74, D / 2 - 0.14, W, 0.88, 0.28, "#eedbb7");
      // Flat terracotta roof deck
      block(outside, 0, H + 0.08, 0, W, 0.20, D, "#d8c094");
      block(outside, 0, H + 0.24, -0.35, 3.6, 0.24, 2.8, "#c2693c");
      snow(0, H + 0.39, -0.35, 3.62, 0.08, 2.82);

      // Single crisp front stepped parapet with rounded turquoise crown (rear stays lower flat-stepped!)
      const teal = "#3ca39c", deepTeal = "#2a7f7a";
      const zFront = D / 2 - 0.16, zRear = -D / 2 + 0.16;
      // Rear parapet (flat, clean)
      block(outside, 0, H + 0.34, zRear, W + 0.04, 0.58, 0.32, "#e8d3ae");
      block(outside, 0, H + 0.68, zRear, W + 0.16, 0.14, 0.40, teal);
      snow(0, H + 0.78, zRear, W + 0.16, 0.07, 0.40);
      // Front stepped parapet + iconic rounded turquoise gable
      block(outside, 0, H + 0.36, zFront, W + 0.04, 0.62, 0.32, "#f0dfc0");
      block(outside, 0, H + 0.72, zFront, W + 0.18, 0.14, 0.42, teal);
      snow(0, H + 0.82, zFront, W + 0.18, 0.07, 0.42);
      block(outside, 0, H + 0.96, zFront, 6.0, 0.56, 0.34, "#f1e2c5");
      block(outside, 0, H + 1.28, zFront, 6.18, 0.14, 0.44, teal);
      block(outside, 0, H + 1.46, zFront, 3.2, 0.44, 0.36, "#f2e4c9");
      cyl(outside, 0, H + 1.48, zFront, 1.48, 0.36, "#f2e4c9", pi / 2, 0, 0);
      cyl(outside, 0, H + 1.48, zFront, 1.60, 0.22, teal, pi / 2, 0, 0);
      snow(0, H + 1.72, zFront, 3.22, 0.08, 0.44);

      for (const sx of [-1, 1]) {
        block(outside, sx * (W / 2 - 0.16), H + 0.36, 0, 0.32, 0.62, D, "#e6d0a6");
        block(outside, sx * (W / 2 - 0.16), H + 0.72, 0, 0.42, 0.14, D + 0.12, teal);
        snow(sx * (W / 2 - 0.16), H + 0.82, 0, 0.42, 0.07, D + 0.12);
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        block(outside, sx * (W / 2 - 0.14), H + 0.56, sz * (D / 2 - 0.14), 0.56, 1.02, 0.56, "#f0dfc0");
        block(outside, sx * (W / 2 - 0.14), H + 1.12, sz * (D / 2 - 0.14), 0.68, 0.16, 0.68, teal);
      }
      // Circular turquoise emblem medallion in front central gable
      cyl(outside, 0, H + 1.24, D / 2 + 0.04, 0.48, 0.12, deepTeal, pi / 2, 0, 0);
      cyl(outside, 0, H + 1.24, D / 2 + 0.09, 0.33, 0.08, "#f0dfc0", pi / 2, 0, 0);
      cyl(outside, 0, H + 1.24, D / 2 + 0.12, 0.16, 0.08, "#3ca39c", pi / 2, 0, 0);

      // Terracotta barrel-tile pent eave over the 3 turquoise-framed bays
      const eaveLen = W - 0.6;
      rblock(outside, 0, 2.58, D / 2 + 0.44, eaveLen, 0.14, 1.04, "#bf5228", 0.38);
      for (let i = 0; i < 24; i++) {
        const rx = -eaveLen / 2 + ((i + 0.5) * eaveLen) / 24;
        rblock(outside, rx, 2.66, D / 2 + 0.44, 0.18, 0.10, 1.08, i % 2 ? "#d66b38" : "#c4572c", 0.38);
      }
      snow(0, 2.74, D / 2 + 0.44, eaveLen, 0.08, 0.98, 0.38);

      bays.forEach((bx, idx) => {
        buildBayInterior(bx, 2.68, 2.18, 2.2, idx === 0);
        block(outside, bx - 1.38, 1.12, D / 2 + 0.02, 0.22, 2.26, 0.20, deepTeal);
        block(outside, bx + 1.38, 1.12, D / 2 + 0.02, 0.22, 2.26, 0.20, deepTeal);
        block(outside, bx, 2.22, D / 2 + 0.02, 2.98, 0.22, 0.22, teal);
      });
      lantern(outside, -5.45, 1.88, D / 2);
      lantern(outside, 5.45, 1.88, D / 2);

      // Wooden left side pergola
      for (const pz of [-2.4, 0.0, 2.4]) {
        block(outside, -W / 2 - 0.92, 1.24, pz, 0.14, 2.52, 0.14, "#8a5a32");
      }
      block(outside, -W / 2 - 0.92, 2.46, 0, 0.18, 0.16, 5.2, "#9a6639");
      for (let i = 0; i < 12; i++) {
        rblock(outside, -W / 2 - 0.56, 2.64, -2.5 + i * 0.46, 1.35, 0.09, 0.14, "#a67040", 0, 0, 0.20);
      }
      // Pink bougainvillea cascading over both corners
      const boug = ["#d63a78", "#ec669d", "#c42964"];
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 14; i++) {
          const bx = sx * (W / 2 - 0.05 + r() * 0.45), by = 2.15 + r() * 1.95, bz = D / 2 - 0.45 - r() * 2.2;
          leaf(outside, bx, by, bz, 0.34, 0.28, 0.34, "#4b7b3c");
          bloom(outside, bx + sx * 0.14, by + 0.06, bz + 0.10, 0.24, 0.20, 0.24, boug[i % 3]);
        }
      }
      // Triangular festive pennant bunting strung along a sagging cord + right corner mast
      cyl(outside, W / 2 + 0.58, 2.15, D / 2 + 0.08, 0.07, 4.45, "#875a35");
      const bCols = ["#e84836", "#f5be3e", "#3faea5", "#ef7c33", "#4c89d6"];
      const triShape = new T.Shape();
      triShape.moveTo(-0.18, 0); triShape.lineTo(0.18, 0); triShape.lineTo(0, -0.38); triShape.closePath();
      const triGeo = new T.ExtrudeGeometry(triShape, { depth: 0.03, bevelEnabled: false });
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const fx = -5.85 + t * 12.1;
        const fy = 3.88 - Math.sin(t * pi) * 0.42;
        if (i < 15) {
          const t2 = (i + 1) / 15;
          const fx2 = -5.85 + t2 * 12.1;
          const fy2 = 3.88 - Math.sin(t2 * pi) * 0.42;
          rblock(outside, (fx + fx2) / 2, (fy + fy2) / 2, D / 2 + 0.24, Math.hypot(fx2 - fx, fy2 - fy) + 0.04, 0.025, 0.025, "#59432d", 0, 0, Math.atan2(fy2 - fy, fx2 - fx));
        }
        const fm = new T.Mesh(triGeo, new T.MeshStandardMaterial({ color: bCols[i % bCols.length], roughness: 0.72 }));
        fm.position.set(fx, fy, D / 2 + 0.22);
        outside.add(fm);
      }
      // Vintage red fuel pump on left courtyard edge
      block(outside, -5.65, 0.72, D / 2 + 1.85, 0.58, 1.48, 0.46, "#c9352a");
      block(outside, -5.65, 1.18, D / 2 + 2.09, 0.40, 0.34, 0.06, "#f7e9cb");
      cyl(outside, -5.65, 1.62, D / 2 + 1.85, 0.20, 0.34, "#f7eed6", pi / 2, 0, 0);
      tireStack(-W / 2 - 0.55, 1.4, 3);
      plant(outside, -5.45, -0.09, D / 2 + 0.55, 1.0);
      plant(outside, 5.45, -0.09, D / 2 + 0.55, 1.0);
    }

    function buildMiniCar(x, y, z, bodyCol, yaw = 0, scale = 1) {
      const g = new T.Group();
      g.position.set(x, y, z);
      g.rotation.y = yaw;
      g.scale.setScalar(scale);
      const bMat = new T.MeshStandardMaterial({ color: bodyCol, roughness: 0.24, metalness: 0.38 });
      const winMat = new T.MeshStandardMaterial({ color: "#2d4352", roughness: 0.12, metalness: 0.60 });
      const wMat = new T.MeshStandardMaterial({ color: "#202327", roughness: 0.85 });
      const rimMat = new T.MeshStandardMaterial({ color: "#cfd6dc", roughness: 0.25, metalness: 0.8 });
      meshBox(g, 0, 0.24, 0, 1.24, 0.24, 2.30, bMat, false, false);
      meshBox(g, 0, 0.38, 0.35, 1.14, 0.10, 0.90, bMat, false, false);
      meshBox(g, 0, 0.48, -0.18, 0.94, 0.22, 1.06, winMat, false, false);
      meshBox(g, 0, 0.60, -0.22, 0.88, 0.05, 0.72, bMat, false, false);
      for (const sx of [-0.62, 0.62]) for (const sz of [-0.72, 0.72]) {
        const wh = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.12, 10), wMat);
        wh.rotation.z = pi / 2; wh.position.set(sx, 0.16, sz);
        g.add(wh);
        const rm = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.14, 8), rimMat);
        rm.rotation.z = pi / 2; rm.position.set(sx, 0.16, sz);
        g.add(rm);
      }
      outside.add(g);
    }

    function buildL4() {
      // 2-story sandstone Mediterranean villa, terracotta-roofed left tower, balustrade terrace & glass showroom pavilion
      const W = half * 2 + 0.18, H = 3.00, D = 6.68;
      // Ground floor dressed sandstone walls
      block(outside, -W / 2 + 0.14, H / 2, 0, 0.28, H, D, "#ebd4a9");
      block(outside, W / 2 - 0.14, H / 2, 0, 0.28, H, D, "#e3ca9c");
      block(outside, 0, H / 2, -D / 2 + 0.14, W, H, 0.28, "#ebd4a9");
      for (const [x1, x2] of [[-W / 2, -4.82], [-2.10, -1.36], [1.36, 2.10], [4.82, W / 2]]) {
        block(outside, (x1 + x2) / 2, H / 2, D / 2 - 0.14, x2 - x1, H, 0.28, "#eed8af");
      }
      block(outside, 0, 2.66, D / 2 - 0.14, W, 0.72, 0.28, "#eed8af");
      // Molded cornice & upper terrace floor slab
      block(outside, 0, H + 0.08, 0, W + 0.34, 0.22, D + 0.34, "#dfc292");
      bays.forEach((bx, idx) => {
        buildBayInterior(bx, 2.64, 2.18, 2.2, idx === 1);
        buildArchBay(bx, D / 2 - 0.06, 2.58, 2.24, "#cda672", "#e4c490");
      });
      for (const lx of [-5.25, -1.73, 1.73, 5.25]) lantern(outside, lx, 1.98, D / 2 + 0.02);

      // Left corner 2-story sandstone tower
      const tx = -4.92, tz = -0.90, tw = 3.22, td = 4.90, th = 1.92;
      block(outside, tx, H + th / 2 + 0.1, tz, tw, th, td, "#ecd5aa");
      block(outside, tx, H + th + 0.16, tz, tw + 0.28, 0.18, td + 0.28, "#d9ba88");
      for (const wx of [-5.80, -4.92, -4.04]) {
        meshBox(outside, wx, H + 1.15, tz + td / 2 + 0.04, 0.46, 0.78, 0.08, darkGlassMat, false, false);
        block(outside, wx, H + 0.72, tz + td / 2 + 0.10, 0.56, 0.14, 0.18, "#b9613b");
        bloom(outside, wx, H + 0.84, tz + td / 2 + 0.10, 0.22, 0.12, 0.12, "#e84f69");
      }
      // Hipped pyramidal terracotta roof on tower with crisp ribbed tile texture
      const tPeak = new T.Mesh(
        new T.ConeGeometry(2.96, 0.94, 4),
        new T.MeshStandardMaterial({ color: "#c95b2f", roughness: 0.8 })
      );
      tPeak.rotation.y = pi / 4;
      tPeak.scale.set(0.82, 1.0, 1.24);
      tPeak.position.set(tx, H + th + 0.70, tz);
      tPeak.castShadow = true;
      outside.add(tPeak);
      for (let i = -3; i <= 3; i++) {
        rblock(outside, tx + i * 0.42, H + th + 0.68, tz + 1.32, 0.09, 0.06, 2.1, i % 2 ? "#da6d38" : "#b84e25", 0.36);
      }
      const sPeak = new T.Mesh(new T.ConeGeometry(2.68, 0.45, 4), snowMat);
      sPeak.rotation.y = pi / 4;
      sPeak.scale.set(0.82, 1.0, 1.24);
      sPeak.position.set(tx, H + th + 1.00, tz);
      snowGroup.add(sPeak);

      // Upper terrace stone balustrade along front & sides
      block(outside, 0.65, H + 0.68, D / 2 - 0.02, 11.4, 0.12, 0.22, "#f0dcba");
      for (let x = -6.2; x <= 6.2; x += 0.56) {
        block(outside, x, H + 0.40, D / 2 - 0.02, 0.12, 0.48, 0.12, "#ebd4ac");
      }
      for (let z = 1.6; z <= D / 2 - 0.1; z += 0.56) {
        block(outside, -W / 2 + 0.12, H + 0.40, z, 0.12, 0.48, 0.12, "#ebd4ac");
      }

      // Sleek dark-framed glass car showroom conservatory on upper right deck
      const sx0 = -2.30, sx1 = 6.25, sz0 = -2.95, sz1 = 2.65;
      const scx = (sx0 + sx1) / 2, scz = (sz0 + sz1) / 2, sw = sx1 - sx0, sd = sz1 - sz0;
      const sh = 1.72, steel = "#2b3238";
      // Light showroom floor pad so colorful cars pop cleanly through the glass
      block(outside, scx, H + 0.19, scz, sw - 0.1, 0.06, sd - 0.1, "#dad2c4");
      meshBox(outside, scx, H + 0.19 + sh / 2, scz, sw - 0.08, sh, sd - 0.08, darkGlassMat, false, false);
      const roofP = new T.Mesh(new T.BoxGeometry(sw + 0.16, 0.08, sd + 0.16), darkGlassMat);
      roofP.position.set(scx, H + 0.19 + sh + 0.24, scz);
      roofP.rotation.x = 0.08;
      outside.add(roofP);
      for (let i = 0; i <= 6; i++) {
        const mx = sx0 + (i * sw) / 6;
        block(outside, mx, H + 0.19 + sh / 2, sz1, 0.11, sh + 0.10, 0.11, steel, 0, "metal");
        block(outside, mx, H + 0.19 + sh / 2, sz0, 0.11, sh + 0.48, 0.11, steel, 0, "metal");
        rblock(outside, mx, H + 0.19 + sh + 0.24, scz, 0.10, 0.11, sd + 0.22, steel, 0.08, 0, 0, "metal");
      }
      block(outside, scx, H + 0.24, sz1, sw + 0.16, 0.14, 0.14, steel, 0, "metal");
      block(outside, scx, H + 0.19 + sh, sz1, sw + 0.18, 0.14, 0.14, steel, 0, "metal");
      block(outside, scx, H + 0.19 + sh + 0.44, sz0, sw + 0.18, 0.14, 0.14, steel, 0, "metal");
      // 3 sleek miniature sports cars inside the upper showroom (yellow, red, turquoise)
      buildMiniCar(-0.55, H + 0.23, -0.35, "#f5c233", 0.35);
      buildMiniCar(1.95, H + 0.23, -0.35, "#e03d32", 0.25);
      buildMiniCar(4.45, H + 0.23, -0.35, "#2bc2b0", 0.22);
      // Yellow display car on the open left front terrace
      buildMiniCar(-4.65, H + 0.22, 2.38, "#f5c233", 1.15);

      // Vertical gold & azure banners nudged cleanly outside shrubs
      for (const [bx, bz, col] of [[-6.95, D / 2 + 1.55, "#e6ad34"], [-6.60, D / 2 + 2.35, "#3a87d2"]]) {
        cyl(outside, bx, 1.48, bz, 0.05, 3.0, "#3b4248", 0, 0, 0, "metal");
        block(outside, bx + 0.22, 2.05, bz, 0.42, 1.25, 0.04, col);
      }
      plant(outside, -5.25, -0.09, D / 2 + 0.55, 1.0);
      plant(outside, 5.25, -0.09, D / 2 + 0.55, 1.0);
    }

    function roundedSlab(w, d, rad, thickness, mat, yPos, zOff = 0) {
      const hw = w / 2, hd = d / 2, rr = Math.min(rad, hw, hd);
      const s = new T.Shape();
      s.moveTo(-hw + rr, -hd);
      s.lineTo(hw - rr, -hd);
      s.absarc(hw - rr, -hd + rr, rr, -pi / 2, 0, false);
      s.lineTo(hw, hd - rr);
      s.absarc(hw - rr, hd - rr, rr, 0, pi / 2, false);
      s.lineTo(-hw + rr, hd);
      s.absarc(-hw + rr, hd - rr, rr, pi / 2, pi, false);
      s.lineTo(-hw, -hd + rr);
      s.absarc(-hw + rr, -hd + rr, rr, pi, 1.5 * pi, false);
      const geo = new T.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false, curveSegments: 16 });
      const m = new T.Mesh(geo, mat);
      m.rotation.x = pi / 2;
      m.position.set(0, yPos + thickness, zOff);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    }

    function buildL5() {
      // Luxury curved white-and-gold modernist pavilion wrapping GARAZ_L5.glb.
      // CRITICAL: Ground-floor bays [-4.88..-2.04], [-1.42..+1.42], [+2.04..+4.88] STAY 100% OPEN!
      // Pier 3 [1.43, 2.04] x [0, 3.16] x [3.05, 3.42] is solid opaque to match tests/garaz.py occlusion.
      const ivory = new T.MeshStandardMaterial({ color: "#f6f0e4", roughness: 0.42, metalness: 0.04 });
      const deck = new T.MeshStandardMaterial({ color: "#dfd3be", roughness: 0.72, metalness: 0.02 });
      const stonePier = new T.MeshStandardMaterial({ color: "#f0e7d6", roughness: 0.62, metalness: 0.04 });
      const gold = new T.MeshStandardMaterial({ color: "#dfa942", roughness: 0.28, metalness: 0.80 });

      // Exterior back & side cladding just OUTSIDE GARAZ_L5.glb walls (zero overlap inside)
      meshBox(outside, 0, 1.58, -3.44, 13.0, 3.16, 0.20, ivory);
      meshBox(outside, -6.46, 1.58, 0, 0.22, 3.16, 6.84, ivory);
      meshBox(outside, 6.46, 1.58, 0, 0.22, 3.16, 6.84, ivory);

      // Exact front solid piers matching GARAZ_L5.glb coordinates
      const piers = [
        [-6.46, -4.89],
        [-2.04, -1.43],
        [1.43, 2.04],
        [4.89, 6.46],
      ];
      for (const [x1, x2] of piers) {
        meshBox(outside, (x1 + x2) / 2, 1.58, 3.235, x2 - x1, 3.16, 0.37, stonePier);
      }
      // Gold inner jamb trims right at pier edges
      for (const jx of [-4.89, -2.04, -1.43, 1.43, 2.04, 4.89]) {
        block(outside, jx, 1.16, 3.41, 0.06, 2.34, 0.06, "#dfa942", 0, "metal");
      }
      // Front lintel beam above all 3 bays (y = 2.34..3.18) with gold cornice strips
      meshBox(outside, 0, 2.76, 3.255, 13.12, 0.84, 0.41, ivory);
      meshBox(outside, 0, 2.34, 3.45, 13.14, 0.07, 0.08, gold, false, false);
      meshBox(outside, 0, 3.16, 3.46, 13.16, 0.08, 0.10, gold, false, false);
      for (const bx of bays) {
        meshBox(outside, bx, 2.30, 3.30, 1.9, 0.04, 0.12, lanternMat, false, false);
      }

      // Curved glass side showcase wings strictly OUTSIDE bay zone (|x| > 6.46)
      for (const side of [-1, 1]) {
        const wing = new T.Mesh(new T.CylinderGeometry(1.12, 1.12, 2.86, 18, 1, false, side > 0 ? 0 : pi, pi), goldGlassMat);
        wing.position.set(side * 6.46, 1.50, 0.55);
        outside.add(wing);
        const cap = new T.Mesh(new T.CylinderGeometry(1.22, 1.22, 0.22, 18, 1, false, side > 0 ? 0 : pi, pi), ivory);
        cap.position.set(side * 6.46, 3.04, 0.55);
        outside.add(cap);
        for (let a = 0.3; a < pi - 0.2; a += 0.65) {
          const ang = (side > 0 ? 0 : pi) + a;
          block(outside, side * 6.46 + Math.sin(ang) * 1.13, 1.50, 0.55 + Math.cos(ang) * 1.13, 0.07, 2.86, 0.07, "#dfa942", ang, "metal");
        }
      }

      // Level 2 sweeping curved pavilion slab (y = 3.18..3.40) + gold rim
      outside.add(roundedSlab(14.55, 7.65, 2.35, 0.22, ivory, 3.18, 0.08));
      outside.add(roundedSlab(14.68, 7.78, 2.40, 0.08, gold, 3.25, 0.08));
      // Luxury display car silhouettes peeking inside Level 2 curved glass gallery
      buildMiniCar(-3.2, 3.40, 0.6, "#c9382e", 0.25, 0.92);
      buildMiniCar(2.6, 3.40, 0.4, "#2ca89e", -0.22, 0.92);
      // Level 2 panoramic curved glass gallery (y = 3.40..4.28)
      const gal2 = roundedSlab(13.2, 6.45, 2.05, 0.88, goldGlassMat, 3.40, 0.0);
      gal2.castShadow = false;
      outside.add(gal2);
      for (let i = -5; i <= 5; i++) {
        block(outside, i * 1.18, 3.84, 3.24, 0.08, 0.88, 0.08, "#e3b24a", 0, "metal");
        block(outside, i * 1.18, 3.84, -3.24, 0.08, 0.88, 0.08, "#e3b24a", 0, "metal");
      }
      // Sculptural bold S-curve white wave ribbon connecting Level 2 and Level 3 (signature GAR_L5 silhouette!)
      const wave = new T.Shape();
      wave.moveTo(-6.2, -0.02);
      wave.bezierCurveTo(-2.5, -0.02, -0.5, 0.98, 3.8, 0.98);
      wave.lineTo(6.35, 0.98);
      wave.lineTo(6.35, 1.36);
      wave.bezierCurveTo(1.2, 1.36, -1.6, 0.36, -6.2, 0.36);
      wave.closePath();
      const waveMesh = new T.Mesh(new T.ExtrudeGeometry(wave, { depth: 0.30, bevelEnabled: false, curveSegments: 18 }), ivory);
      waveMesh.position.set(0, 3.16, 3.42);
      waveMesh.castShadow = true;
      outside.add(waveMesh);
      const waveGold = new T.Shape();
      waveGold.moveTo(-6.2, 0.36);
      waveGold.bezierCurveTo(-1.6, 0.36, 1.2, 1.36, 6.35, 1.36);
      waveGold.lineTo(6.35, 1.43);
      waveGold.bezierCurveTo(1.2, 1.43, -1.6, 0.43, -6.2, 0.43);
      waveGold.closePath();
      const wgMesh = new T.Mesh(new T.ExtrudeGeometry(waveGold, { depth: 0.32, bevelEnabled: false, curveSegments: 18 }), gold);
      wgMesh.position.set(0, 3.16, 3.42);
      outside.add(wgMesh);

      // Level 3 sculpted penthouse slab, golden balcony railings & glowing crown
      outside.add(roundedSlab(13.9, 7.1, 2.25, 0.20, ivory, 4.28, -0.10));
      outside.add(roundedSlab(14.02, 7.22, 2.30, 0.07, gold, 4.35, -0.10));
      for (let x = -5.6; x <= 5.6; x += 0.8) {
        block(outside, x, 4.62, 3.36, 0.05, 0.34, 0.05, "#e2b24b", 0, "metal");
      }
      block(outside, 0, 4.79, 3.36, 11.4, 0.05, 0.07, "#e8bc5c", 0, "metal");
      buildMiniCar(-1.8, 4.48, -0.1, "#e8b434", 0.18, 0.86);
      const gal3 = roundedSlab(10.6, 5.2, 1.75, 0.78, goldGlassMat, 4.48, -0.25);
      gal3.castShadow = false;
      outside.add(gal3);
      for (let i = -4; i <= 4; i++) {
        block(outside, i * 1.12, 4.87, 2.36, 0.07, 0.78, 0.07, "#e3b24a", 0, "metal");
      }
      // Smooth rounded top roof coping + recessed cream roof deck inset + snow cap
      outside.add(roundedSlab(11.3, 5.75, 1.95, 0.16, ivory, 5.22, -0.25));
      outside.add(roundedSlab(11.4, 5.85, 2.0, 0.06, gold, 5.27, -0.25));
      outside.add(roundedSlab(10.4, 4.95, 1.65, 0.04, deck, 5.36, -0.25));
      const sCap = roundedSlab(11.1, 5.55, 1.88, 0.07, snowMat, 5.40, -0.25);
      snowGroup.add(sCap);

      // Gleaming FLAT golden circular turntable display podium in right forecourt (raycast-safe: y <= 0.055!)
      cyl(outside, 3.35, -0.02, 5.10, 1.48, 0.075, "#e3b24a", 0, 0, 0, "metal");
      cyl(outside, 3.35, 0.005, 5.10, 1.24, 0.06, "#f4ede0");
      cyl(outside, 3.35, 0.015, 5.10, 1.16, 0.048, "#dfb04b", 0, 0, 0, "metal");
      cyl(outside, 3.35, 0.022, 5.10, 1.06, 0.045, "#f7f2e7");

      // Red-and-gold vertical pavilion banner nudged left of Pier 1 (zero ray occlusion)
      cyl(outside, -6.95, 1.42, 5.15, 0.05, 2.90, "#dfa942", 0, 0, 0, "metal");
      block(outside, -6.73, 2.02, 5.15, 0.40, 1.18, 0.04, "#c8332a");
      block(outside, -6.73, 1.42, 5.15, 0.42, 0.08, 0.05, "#e3b24a", 0, "metal");

      // Potted accents flanking the open bays (safely outside sightlines)
      plant(outside, -5.85, -0.09, 3.92, 0.88);
      plant(outside, 5.85, -0.09, 3.92, 0.88);
    }

    if (level === 1) buildL1();
    else if (level === 2) buildL2();
    else if (level === 3) buildL3();
    else if (level === 4) buildL4();
    else buildL5();

    // -------------------------------------------------------------------------
    // Interior floor tiles, bay contact shadows & yellow active-car marker
    // -------------------------------------------------------------------------
    function simplePad(p, mid) {
      p.fillStyle = "#9e937e"; p.fillRect(mid - 1.397, 0, 2.794, 5.69);
      p.fillStyle = "#b9ac92"; p.fillRect(mid - 1.33, 0.07, 2.66, 5.55);
      for (const side of [-1, 1]) {
        p.fillStyle = "#f8eed5"; p.fillRect(mid + side * 1.288 - 0.029, 0.16, 0.058, 5.3);
      }
    }
    const optionalPad = level === 2 ? plane(inside, 2.794, 5.69, bays[1], 0.008, 0.275, (p, w) => simplePad(p, w / 2)).mesh : null;
    plane(inside, half * 2 - 0.5, 6.30, 0, 0.003, 0.13, (p, w, h) => {
      const n = Math.round(w / 0.65), d = w / n;
      p.fillStyle = "#aa957f"; p.fillRect(0, 0, w, h);
      for (let i = 0; i < n; i++) for (let j = 0; j < 10; j++) {
        p.fillStyle = ["#d8cbb1", "#cebea4", "#d6c6aa", "#e0cfaf"][Math.floor(r() * 4)];
        p.fillRect(i * d + 0.008, j * 0.63 + 0.008, d - 0.016, 0.614);
      }
      for (const x of bays) {
        if (level < 4) {
          if (level !== 2 || x !== bays[1]) {
            p.save(); p.translate(0, 0.45); simplePad(p, w / 2 + x); p.restore();
          }
          continue;
        }
        p.fillStyle = "#255758"; p.fillRect(w / 2 + x - 1.397, 0.45, 2.794, 5.69);
        p.fillStyle = "#d5b078"; p.fillRect(w / 2 + x - 1.35, 0.49, 2.7, 5.61);
        p.fillStyle = "#617a79"; p.fillRect(w / 2 + x - 1.31, 0.53, 2.62, 5.53);
        if (level === 4) {
          p.fillStyle = "#d5b078"; p.fillRect(w / 2 + x - 1.15, 5.827, 2.3, 0.092);
          continue;
        }
        for (let i = 0; i < 12; i++) {
          p.fillStyle = i % 2 ? "#37535a" : "#efdfba";
          p.fillRect(w / 2 + x - 1.26 + i * 0.21, 5.775, 0.21, 0.211);
        }
      }
    });
    const pads = bays.map((x) => plane(root, 3.18, 5.51, x, 0.014, 0.23, (p, w, h) => {
      p.scale(w, h);
      const g = p.createRadialGradient(0.5, 0.5, 0.18, 0.5, 0.5, 0.5);
      g.addColorStop(0, "#091a23"); g.addColorStop(0.7, "#16212a98"); g.addColorStop(1, "#20263300");
      p.fillStyle = g; p.fillRect(0, 0, 1, 1);
    }, 0.66).mesh);
    for (const x of bays) {
      block(inside, x, 2.65, -2.95, 1.95, 0.16, 0.29, "#3b5556");
      block(inside, x, 2.62, -2.792, 1.72, 0.079, 0.047, "#ffe9a8", 0, "lit");
    }
    for (const side of [-1, 1]) for (const z of [-2.27, 2.71]) {
      block(marker, side * 1.382, 0.036, z, 0.095, 0.044, 0.76, "#ffc549", 0, "lit");
      block(marker, side * 1.092, 0.036, z + Math.sign(z) * 0.348, 0.67, 0.044, 0.1, "#ffc549", 0, "lit");
    }
    block(marker, 0, 0.058, 3.54, 1.48, 0.10, 0.46, "#184850");
    for (const s of [-1, 1]) {
      block(marker, s * 0.158, 0.12, 3.54, 0.399, 0.037, 0.106, "#ffda56", -s * 0.52, "lit");
    }

    // Flush instanced geometry batches by material role
    const matMap = {
      matte,
      metal: metalMat,
      foliage: foliageMat,
      bloom: bloomMat,
      lit: litMat,
      snow: snowMat,
    };
    const bloomMeshes = [];
    for (const { host, shape, items, role } of batch.values()) {
      const mesh = new T.InstancedMesh(shapes[shape], matMap[role] || matte, items.length);
      items.forEach(([m, k], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, k);
      });
      mesh.receiveShadow = role !== "lit";
      mesh.castShadow = role !== "lit" && role !== "snow" && shape !== "block";
      host.add(mesh);
      if (role === "bloom") bloomMeshes.push(mesh);
    }

    const light = new T.PointLight("#ffce8c", 0, 6.2, 1.7);
    root.add(light);

    function applySeason(season) {
      const s = normSeason(season);
      activeSeason = s;
      paintGround(s);
      foliageMat.color.set(seasonPick(s, "#a8c97a", "#ffffff", "#d9a252", "#8da6a8"));
      for (const bm of bloomMeshes) bm.visible = s !== "zima";
      snowGroup.visible = s === "zima";
    }

    function applyLighting(dark) {
      activeNight = !!dark;
      for (const entry of nightLampMats) {
        entry.m.emissiveIntensity = dark ? entry.nightInt : entry.dayInt;
      }
      darkGlassMat.emissiveIntensity = dark ? 0.85 : 0.0;
      darkGlassMat.opacity = dark ? 0.72 : 0.34;
      goldGlassMat.emissiveIntensity = dark ? 0.95 : 0.20;
      goldGlassMat.opacity = dark ? 0.76 : 0.44;
    }

    function repaintBackdrop() {
      if (!lastSize) return;
      const [w, h] = lastSize;
      const img = getIslandImg(activeSeason, () => {
        stamp = "";
        repaintBackdrop();
        onReady?.();
      });
      const key = [w, h, activeNight, activeSeason, img ? 1 : 0].join("/");
      if (stamp === key) return;
      stamp = key;
      panorama(backdrop, w, h, activeNight, activeSeason, () => {
        stamp = "";
        repaintBackdrop();
        onReady?.();
      });
    }

    function sync(plan, selected, out, dark, season = activeSeason) {
      applySeason(season);
      applyLighting(dark);
      const active = plan.find((car) => car.id === selected);
      inside.visible = !out;
      outside.visible = out;
      if (optionalPad) optionalPad.visible = plan.some((car) => car.slot === 1);
      marker.visible = !!active && (!out || level === 5);
      if (active) marker.position.set(bays[active.slot], 0, out ? 1.99 : 0);
      pads.forEach((pad, i) => (pad.visible = (!out || level === 5) && plan.some((car) => car.slot === i)));
      const facade = out && level < 5;
      light.position.set(marker.visible ? marker.position.x : 0, 3.05, facade ? 5.36 : 1);
      light.intensity = facade ? (dark ? 18 : 2) : dark ? 14 : 3;
      if (lastSize) repaintBackdrop();
    }

    function size(w, h, night, season = activeSeason) {
      lastSize = [w, h];
      activeNight = !!night;
      activeSeason = normSeason(season);
      repaintBackdrop();
    }

    return { sync, size };
  }

  return { build };
})();
