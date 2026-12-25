// 2K painted Mediterranean island horizon and seasonal green belt behind the factory road.
const SEASONS = new Set(["jar", "leto", "jesen", "zima"]);

export function grounds(T, scene, textures, onReady) {
  const cv = document.createElement("canvas"), c = cv.getContext("2d");
  const sky = new T.CanvasTexture(cv);
  sky.colorSpace = T.SRGBColorSpace; sky.generateMipmaps = false; sky.minFilter = T.LinearFilter;
  textures.push(sky); scene.background = sky;

  // Lazy per-season 2K canvas cache (reuses browser HTTP cache from the main island).
  const imgs = new Map();
  let key = "", alive = true, lastArgs = null;
  function getIsland(season) {
    const s = SEASONS.has(season) ? season : "leto";
    if (!imgs.has(s)) {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        if (!alive) return;
        key = "";
        if (lastArgs) update(...lastArgs);
        onReady?.();
      };
      im.onerror = () => {};
      im.src = new URL(`../../assets2k/V0_start_${s}.webp`, import.meta.url).href;
      imgs.set(s, im);
    }
    const im = imgs.get(s);
    return im.complete && im.naturalWidth > 0 ? im : null;
  }

  const update = function update(w, h, half, dark, season = "leto") {
    const s = SEASONS.has(season) ? season : "leto";
    if (w && h) lastArgs = [w, h, half, dark, s];
    const img = getIsland(s);
    const tag = [w, h, half, dark, s, img ? 1 : 0].join("/");
    if (!w || !h || tag === key) return;
    key = tag;
    const px = Math.min(2, Math.max(1, devicePixelRatio || 1));
    const width = Math.round(w * px), height = Math.round(h * px);
    if (cv.width !== width || cv.height !== height) sky.dispose();
    cv.width = width; cv.height = height;
    c.setTransform(px, 0, 0, px, 0, 0);

    const unit = h / (2 * half);
    // Keep the painted sky + coastal peak cleanly visible behind tall domes and spires.
    const horizon = Math.max(40, Math.min(h * 0.43, (h / 2 - 2.35 * unit) * 0.88 + h * 0.08));
    let seed = 187;
    const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const hue = (a, b) => "#" + new T.Color(a).lerp(new T.Color(b), dark).getHexString();
    const isWinter = s === "zima", isAutumn = s === "jesen", isSpring = s === "jar";
    const pick = (jar, leto, jesen, zima) => isWinter ? zima : isAutumn ? jesen : isSpring ? jar : leto;

    function rect(x, y, a, b, color) { c.fillStyle = color; c.fillRect(x, y, a, b); }
    function oval(x, y, a, b, color) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, Math.PI * 2); c.fillStyle = color; c.fill(); }
    function poly(color, ...pt) {
      c.beginPath(); for (let i = 0; i < pt.length; i += 2) c.lineTo(pt[i], pt[i + 1]);
      c.closePath(); c.fillStyle = color; c.fill();
    }
    function wash(y, end, ...cols) {
      const g = c.createLinearGradient(0, y, 0, end);
      cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v));
      rect(0, y, w, end - y, g);
    }

    // 1. Seasonal ground meadow base below horizon
    wash(
      horizon - 6, h,
      hue(pick(0x9fc86a, 0x99b963, 0xb99d56, 0xe2eaf2), pick(0x2d4838, 0x2f463a, 0x3b3532, 0x34465f)),
      hue(pick(0x7ca74c, 0x739642, 0x8f7d3d, 0xc7d6e4), pick(0x203538, 0x21343a, 0x2a262c, 0x223047)),
      hue(pick(0x638f3f, 0x618739, 0x726434, 0xb2c5d8), pick(0x182b33, 0x182c33, 0x1e1d26, 0x19253a))
    );

    // 2. Authentic 2K island sky, clouds, sea & coastal mountain headland
    const bandH = horizon + Math.max(24, h * 0.08);
    if (img) {
      const sy = 0, sh = Math.round(img.naturalHeight * 0.45);
      const srcAspect = img.naturalWidth / sh;
      const dstAspect = w / Math.max(1, bandH);
      let sx = 0, sw = img.naturalWidth;
      if (srcAspect > dstAspect) {
        sw = Math.round(sh * dstAspect);
        sx = Math.round((img.naturalWidth - sw) * 0.5);
      }
      c.drawImage(img, sx, sy, sw, sh, 0, 0, w, bandH);
    } else {
      wash(
        0, bandH,
        hue(pick(0x6fc2ec, 0x5caee2, 0x82b2d4, 0x9ab8d4), 0x10254b),
        hue(pick(0xbbe8f2, 0xa8e0ec, 0xd8d3c4, 0xd6e4f0), 0x35548b),
        hue(pick(0xfff0d0, 0xffecc2, 0xf5d4a6, 0xe8f0f6), 0xb87a85)
      );
      const nx = w * 0.72, r = Math.min(horizon * 0.16, w * 0.045);
      for (let i = 1; i <= 4; i++) oval(nx, 0.36 * horizon, r * i * 0.85, r * i * 0.85, "#fff4c122");
      oval(nx, 0.36 * horizon, r, r, hue(0xfffee6, 0xffedc2));
      for (let i = 0; i < 2; i++) {
        c.beginPath(); c.moveTo(0, bandH);
        for (let x = 0; x <= w + 4; x += 4) {
          const t = x / w;
          c.lineTo(x, horizon * (0.72 + i * 0.12 - 0.18 * Math.exp(-(((t - 0.22) * 5.2) ** 2)) + 0.05 * Math.sin(t * 14 + i)));
        }
        c.lineTo(w, bandH);
        c.fillStyle = hue(i === 0 ? 0x86aeb0 : 0x5b8e8c, i === 0 ? 0x34496d : 0x223850);
        c.fill();
      }
    }

    // 3. Smooth twilight / night grading over the painted sky band
    if (dark > 0.02) {
      c.save();
      const dusk = 4 * dark * (1 - dark);
      if (dusk > 0.05) {
        c.globalAlpha = dusk * 0.36;
        wash(0, bandH, "#55427c", "#cc7a5c", "#f5a86c");
      }
      c.globalCompositeOperation = "multiply";
      c.globalAlpha = Math.min(0.86, dark * 0.88);
      rect(0, 0, w, bandH, isWinter ? "#243a68" : "#223462");
      c.restore();

      if (dark > 0.42) {
        const starA = Math.min(1, (dark - 0.42) / 0.45);
        c.save();
        for (let i = 0; i < 72; i++) {
          const sx = random() * w, sy = random() * horizon * 0.78;
          const sr = 0.55 + random() * 0.95;
          c.globalAlpha = starA * (0.4 + 0.55 * random());
          oval(sx, sy, sr, sr, "#fff8d6");
        }
        const mx = w * 0.76, my = horizon * 0.32, mr = Math.min(horizon * 0.13, w * 0.036);
        c.globalAlpha = starA * 0.28;
        oval(mx, my, mr * 2.6, mr * 2.6, "#ffe9aa");
        c.globalAlpha = starA * 0.92;
        oval(mx, my, mr, mr, "#fff6d2");
        c.restore();
      }
    }

    // 4. Feather the 2K coastal ridge smoothly into the seasonal meadow
    const feather = c.createLinearGradient(0, horizon - 14, 0, bandH + 2);
    const meadowTop = hue(pick(0x9fc86a, 0x97b760, 0xb89c54, 0xe2eaf2), pick(0x2d4838, 0x2f463a, 0x3b3532, 0x34465f));
    feather.addColorStop(0, "rgba(0,0,0,0)");
    feather.addColorStop(0.55, meadowTop + "b8");
    feather.addColorStop(1, meadowTop + "ff");
    rect(0, horizon - 14, w, bandH - horizon + 18, feather);

    // 5. Soft distant Mediterranean villas & domed chapel silhouette (NO Art-Deco boxes!)
    const u = Math.min(w / 390, horizon / 52, 1.55);
    if (u > 0.14) {
      c.save(); c.translate(w * 0.03, horizon + 2); c.scale(u, u);
      const plaster = hue(pick(0xf4e4c4, 0xf3e0ba, 0xebd1aa, 0xe3e8f0), 0x565a70);
      const shade = hue(pick(0xd4b68c, 0xcfa97d, 0xc49c6e, 0xadc0d4), 0x3c415a);
      const roof = hue(pick(0xc66842, 0xc05e3a, 0xb25432, 0xd8e2ec), 0x3c3442);
      const domeCol = hue(pick(0x4c9e95, 0x4b9990, 0x4a827d, 0xc4d6e4), 0x2b4a58);
      const winCol = hue(0x426675, 0xffcd74);
      const villas = [
        [0, 18, 12, false], [17, 15, 16, true], [33, 22, 13, false], [56, 14, 10, false],
      ];
      for (const [x, a, b, cupola] of villas) {
        rect(x, -b, a, b + 4, plaster);
        rect(x + a * 0.68, -b, a * 0.32, b + 4, shade);
        poly(roof, x - 1.5, -b, x + a * 0.5, -b - 5.5, x + a + 1.5, -b);
        for (let i = 3; i < a - 2.5; i += 4.5) {
          rect(x + i, -b + 3.2, 2.0, 3.2, winCol);
          if (b > 12) rect(x + i, -b + 8.0, 2.0, 3.2, winCol);
        }
        if (cupola) {
          c.beginPath(); c.arc(x + a * 0.5, -b - 4.5, a * 0.34, Math.PI, 0);
          c.fillStyle = domeCol; c.fill();
        }
      }
      c.restore();
    }

    // 6. Layered painterly umbrella pines & slender cypresses matching the B1 island
    const scale = Math.max(0.35, unit / 38);
    const treeDark = hue(pick(0x2d5e3e, 0x2c563a, 0x74462a, 0x3b5954), 0x152b38);
    const treeMid = hue(pick(0x4f8e3d, 0x4b7f36, 0xb87228, 0x56746c), 0x224142);
    const treeHi = hue(pick(0x88b447, 0x7fa13b, 0xdca032, 0xe8eff5), 0x335345);
    const blossom = isSpring ? hue(0xf6b8cb, 0x7c5a6c) : null;
    const trunkCol = hue(0x7c4e30, 0x322b38);

    function cypress(x, y, k) {
      c.save(); c.translate(x, y); c.scale(k, k);
      oval(4, 1, 7, 2.5, "#1d342c33");
      rect(-1.2, -10, 2.4, 10, trunkCol);
      oval(0, -18, 4.2, 11.5, treeDark);
      oval(-0.9, -20, 2.9, 9.2, hue(pick(0x3f7546, 0x3e6d3d, 0x62733c, 0x4c6b60), 0x1d3a40));
      if (isWinter) oval(-0.4, -27, 2.5, 3.0, hue(0xecf2f7, 0x8ea4be));
      c.restore();
    }
    function pine(x, y, k) {
      c.save(); c.translate(x, y); c.scale(k, k);
      oval(5, 1, 14, 3.8, "#1e372e36");
      rect(-1.6, -18, 3.2, 18, trunkCol);
      oval(0, -17, 11.5, 7.6, treeDark);
      oval(-6, -19, 8.2, 5.8, treeMid);
      oval(6.5, -20, 8.6, 5.8, treeMid);
      oval(-1, -23.5, 9.5, 5.2, treeHi);
      if (blossom) {
        oval(-5, -22, 4.5, 3.0, blossom);
        oval(4.5, -23, 4.0, 2.8, blossom);
      }
      c.restore();
    }

    for (let i = 0; i < 62; i++) {
      const x = random() * w;
      const col = i % 3 === 0 ? treeDark : i % 3 === 1 ? treeMid : treeHi;
      oval(x, horizon + scale * 3, scale * (9 + random() * 8), scale * (3 + random() * 8), col);
    }
    for (let row = 0; row < 2; row++) {
      for (let x = -8; x < w + 24 * scale; x += (22 + random() * 28) * scale) {
        const y = horizon + scale * (11 + row * 17 + random() * 6);
        const k = scale * (0.48 + row * 0.28 + random() * 0.30);
        if (random() > 0.68) cypress(x, y, k * 1.1);
        else pine(x, y, k);
      }
    }
    // Subtle seasonal petals, leaves or snow speckles on the lower meadow
    for (let i = 0; i < 240; i++) {
      const x = random() * w, y = horizon + random() * (h - horizon);
      const col = isWinter ? "#ffffff80" : isAutumn ? ["#d87e2d7a", "#f0b9497a", "#a24d2666"][i % 3]
        : isSpring ? ["#ffd8e688", "#fff6c888", "#7fb55466"][i % 3]
        : ["#ffe9b670", "#d4b04e66", "#46703554"][i % 3];
      oval(x, y, scale * (0.9 + random() * 1.4), scale * 1.0, col);
    }
    for (let x = 0; x < w + unit; x += unit * 1.05) {
      pine(x, h / 2 + unit * (6.2 + 0.45 * random()), scale * (1.2 + random() * 0.65));
    }
    sky.needsUpdate = true;
  };
  update.dispose = () => { alive = false; };
  return update;
}

// Instancing keeps draw calls low while preserving metallic, glassy, and glowing accents.
export function batch(T, source, solid) {
  const result = new T.Group(), shapes = new Map();
  source.updateMatrixWorld(true);
  source.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    const m = o.material;
    const keepSingle = o.isSprite || !m || m.map || m.isMeshBasicMaterial || m.transparent ||
      (m.metalness || 0) > 0.05 || (m.emissiveIntensity || 0) > 0;
    if (keepSingle) {
      const single = o.clone();
      o.matrixWorld.decompose(single.position, single.quaternion, single.scale);
      result.add(single); return;
    }
    if (!shapes.has(o.geometry)) shapes.set(o.geometry, []);
    shapes.get(o.geometry).push(o);
  });
  for (const [geometry, items] of shapes) {
    const set = new T.InstancedMesh(geometry, solid, items.length);
    items.forEach((o, i) => { set.setMatrixAt(i, o.matrixWorld); set.setColorAt(i, o.material.color); });
    result.add(set);
  }
  return result;
}
export function clearBatch(group) {
  for (const child of group.children) if (child.isInstancedMesh) child.dispose();
  group.removeFromParent();
}

// A small baked light map gives each object a contact shadow without a second
// scene pass. It changes only on edits or when the time of day changes.
export function lightMap(T, scene, textures) {
  const cv = document.createElement("canvas"), c = cv.getContext("2d");
  cv.width = 640; cv.height = 400;
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; textures.push(tex);
  const surface = new T.Mesh(new T.PlaneGeometry(8, 5), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  surface.rotation.x = -Math.PI / 2; surface.position.y = 0.001; scene.add(surface);
  const shade = (x, y, w, h, near, far) => {
    c.save(); c.translate(x, y); c.scale(w, h);
    const g = c.createRadialGradient(0, 0, 0.03, 0, 0, 0.99); g.addColorStop(0, near); g.addColorStop(1, far);
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  };
  return {
    paint(f, id, dark) {
      c.clearRect(0, 0, 640, 400);
      for (const x of [0, 640]) {
        const edge = c.createLinearGradient(x, 0, x ? 596 : 44, 0);
        edge.addColorStop(0, "#61321962"); edge.addColorStop(1, "#61321900");
        c.fillStyle = edge; c.fillRect(x ? 596 : 0, 0, 44, 400);
      }
      const top = c.createLinearGradient(0, 0, 0, 58);
      top.addColorStop(0, "#4f2c166b"); top.addColorStop(1, "#4f2c1600");
      c.fillStyle = top; c.fillRect(0, 0, 640, 58);
      if (dark > 0) {
        c.globalAlpha = dark;
        for (const x of [120, 520]) shade(x, 38, 172, 212, "#ffdf89c7", "#ffb65c00");
        c.globalAlpha = 1;
      }
      for (let i = 0; i < 40; i++) {
        const part = f.cells[i]?.kind || FactoryRules.endpoints[id][i]; if (!part) continue;
        const x = i % 8 * 80 + 40, y = Math.floor(i / 8) * 80 + 40;
        shade(x + 5, y + 5, 57, 51, "#35170ebb", "#35170e00");
        if (part !== "belt") shade(x + 11, y - 6, 57, 40, "#391c1682", "#391c1600");
      }
      tex.needsUpdate = true;
    },
    dispose() { surface.geometry.dispose(); surface.material.dispose(); }
  };
}
