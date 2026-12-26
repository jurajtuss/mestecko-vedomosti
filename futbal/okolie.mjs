// Real 2K island geography around STD (SE peninsula):
//   North (-Z): Harbor Cove (pristav) cutting inward from the east sea + F3/F4/breh on northern cliff plateau
//   South (+Z): Open grassy headland with Training Pitch (trening) + golden-ochre sea cliffs (no south houses)
//   East  (+X): Rocky cape with umbrella stone pines, coastal shrubs, cliffs, surf & sailboats
//   West  (-X): Circular cobbled plaza + curved avenue + tight B1 Mediterranean villas (21-30) + distant NW towers (09/D05)

const SEASONS = Object.freeze({
  jar: {
    sky: 0xb6e4fa,
    nightSky: 0x162950,
    fog: 0xb6e4fa,
    sea: 0x1e8ec0,
    nightSea: 0x0d2f54,
    shallow: 0x4cc9cf,
    nightShallow: 0x1a5a7a,
    foam: 0xd4f9ee,
    nightFoam: 0x5c8ea8,
    ripple: 0x8be0e6,
    grass: [0x4ca85a, 0x3a964f, 0x3e9b53, 0x50ad5e],
    meadow: 0x82b859,
    meadowAlt: 0x8ec05e,
    hill: 0x679e4e,
    cliffGrass: 0x76aa52,
    sand: 0xeed8a4,
    road: 0xe3cca0,
    curb: 0xc2af8d,
    roofs: [0xbf5236, 0xc97636, 0xd4964c, 0xb04835],
    walls: [0xf7e8c4, 0xf0e4c8, 0xecb88d, 0xf4d8aa],
    leafSets: [
      [0x48914f, 0x67a84a, 0x9bc448, 0xb8d458],
      [0xe48eaa, 0xefaac0, 0xf6c3d3, 0xffd8e4],
    ],
    pine: [0x3d6e42, 0x4f8449, 0x689a4d],
    blossomChance: 0.42,
    cypress: [0x2e6b3d, 0x3a7b46],
    flowers: [0x4e9156, 0x73ab4e, 0xe89eb3, 0xa1c258],
    glMeadow: 0x7cb654,
    glLeaf: 0x68aa52,
    glFlower: 0xf4a8bc,
    glShell: 0xf5eedb,
    glStone: 0xe4cfa5,
    canopy: 0xfaf0d8,
    snow: 0,
    sunDay: 0xfff8ea,
    hemiTop: 0xfffaf0,
    hemiBot: 0xc4dce2,
  },
  leto: {
    sky: 0xa6dcf2,
    nightSky: 0x182b54,
    fog: 0xa6dcf2,
    sea: 0x1b85b8,
    nightSea: 0x0e2f52,
    shallow: 0x42c0c7,
    nightShallow: 0x1b5878,
    foam: 0xc7f3e4,
    nightFoam: 0x598ba6,
    ripple: 0x81d8df,
    grass: [0x47975c, 0x348952, 0x378c55, 0x499b60],
    meadow: 0x84aa56,
    meadowAlt: 0x8eb35c,
    hill: 0x629655,
    cliffGrass: 0x72a253,
    sand: 0xe9d29c,
    road: 0xe2c998,
    curb: 0xbca78a,
    roofs: [0xb94a30, 0xc87434, 0xd49446, 0xa84331],
    walls: [0xf7e3b6, 0xefe3c3, 0xe8b082, 0xf2d3a0],
    leafSets: [
      [0x428354, 0x639947, 0x98b740, 0xb5c952],
      [0xd87c96, 0xea98aa, 0xf1b0bf, 0xffc6d1],
    ],
    pine: [0x38643c, 0x4a7b44, 0x619149],
    blossomChance: 0.16,
    cypress: [0x285e37, 0x347142],
    flowers: [0x47835b, 0x6f9e49, 0x99b355, 0xdd8d96],
    glMeadow: 0x83a957,
    glLeaf: 0x5b964c,
    glFlower: 0xe8989e,
    glShell: 0xf6eedb,
    glStone: 0xe4cda0,
    canopy: 0xfbf2de,
    snow: 0,
    sunDay: 0xfffaf0,
    hemiTop: 0xfffaf0,
    hemiBot: 0xc7d7df,
  },
  jesen: {
    sky: 0xe0c5a2,
    nightSky: 0x1a2648,
    fog: 0xe0c5a2,
    sea: 0x206c8a,
    nightSea: 0x0d2945,
    shallow: 0x479ca6,
    nightShallow: 0x194d66,
    foam: 0xc9e2dc,
    nightFoam: 0x537c8d,
    ripple: 0x7cbcc4,
    grass: [0x4a9352, 0x388249, 0x3d874d, 0x4e9756],
    meadow: 0x9d9c52,
    meadowAlt: 0xa7a154,
    hill: 0x7e8046,
    cliffGrass: 0x8b8e4b,
    sand: 0xdcc48f,
    road: 0xd8be8d,
    curb: 0xb19a78,
    roofs: [0xa9422c, 0xbd652a, 0xc78137, 0x983b28],
    walls: [0xf1d9ae, 0xe8d8b6, 0xdfa779, 0xe7c694],
    leafSets: [
      [0xc9692d, 0xde8e32, 0xebb03d, 0xb34929],
      [0xd4a438, 0xbe522c, 0xe57c33, 0x8f6835],
    ],
    pine: [0x5d6d3b, 0x7c7f3c, 0x9a893f],
    blossomChance: 0.45,
    cypress: [0x2c5633, 0x3a643b],
    flowers: [0x6f8444, 0xc27a34, 0xd8a23d, 0x9b5a34],
    glMeadow: 0x9b9a50,
    glLeaf: 0xcf8034,
    glFlower: 0xe29a42,
    glShell: 0xf1e5cb,
    glStone: 0xdcbe8f,
    canopy: 0xf1e1c4,
    snow: 0,
    sunDay: 0xffdfab,
    hemiTop: 0xffe8c8,
    hemiBot: 0xbda88e,
  },
  zima: {
    sky: 0xc4ddf0,
    nightSky: 0x11213f,
    fog: 0xc4ddf0,
    sea: 0x1e5e86,
    nightSea: 0x0b2542,
    shallow: 0x4b99b8,
    nightShallow: 0x184866,
    foam: 0xe2f2fa,
    nightFoam: 0x628ea8,
    ripple: 0x9ed0e4,
    // Keep pitch turf crisp cool emerald so gameplay & G > R invariant stay crystal clear in day & night.
    grass: [0x3d8e58, 0x2e7d4c, 0x328150, 0x41925c],
    meadow: 0xd8e4ee,
    meadowAlt: 0xe2ecf4,
    hill: 0xc2d2e0,
    cliffGrass: 0xcddbe6,
    sand: 0xd6dee4,
    road: 0xd4dbe2,
    curb: 0xaab6c2,
    roofs: [0xdde6ee, 0xc8d7e4, 0xe6edf4, 0xbfd0de],
    walls: [0xeef2f5, 0xe4e9ee, 0xdae0e6, 0xebe6de],
    leafSets: [
      [0x395f5e, 0x4a7370, 0xcadbe6, 0xe2edf4],
      [0xb8cad8, 0xd4e2ec, 0xe6f0f7, 0x9fb3c4],
    ],
    pine: [0x335756, 0x466d6b, 0xc9dce8],
    blossomChance: 0.45,
    cypress: [0x2e5450, 0x3b6761],
    flowers: [0x466d66, 0xb8cddb, 0xd9e6f0, 0x61807a],
    glMeadow: 0xd7e3ed,
    glLeaf: 0x9eb8c4,
    glFlower: 0xe4eef6,
    glShell: 0xeaf1f7,
    glStone: 0xd4dce3,
    canopy: 0xe9f2f9,
    snow: 1,
    sunDay: 0xf0f6ff,
    hemiTop: 0xeaf3ff,
    hemiBot: 0xb7c7d6,
  },
});

function superellipsePoint(angle, rx, rz, p = 2.95) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const inv = 1 / p;
  return [
    Math.sign(c) * Math.pow(Math.abs(c), inv) * rx,
    Math.sign(s) * Math.pow(Math.abs(s), inv) * rz,
  ];
}

export function surroundings(T, scene, pitch, stadium, level, darkness, season = 'leto') {
  const pal = SEASONS[Object.hasOwn(SEASONS, season) ? season : 'leto'];
  const n = Math.max(0, Math.min(1, Number(darkness) || 0));
  const winter = pal.snow > 0.5;
  const color = (day, night) => new T.Color(day).lerp(new T.Color(night), n);

  scene.background = color(pal.sky, pal.nightSky);
  scene.fog = new T.FogExp2(scene.background, 0); // enabled only for the low camera

  const sky = new T.HemisphereLight(
    color(pal.hemiTop, 0x96bbff),
    color(pal.hemiBot, 0x7f7ca0),
    1.96 - 0.78 * n
  );
  const sun = new T.DirectionalLight(color(pal.sunDay, 0xc2daff), 2.3 - 1.38 * n);
  sun.position.set(6, 17, -11);
  scene.add(sky, sun);

  if (n > 0) {
    const flood = new T.SpotLight(0xfff6e8, 1220 * n, 60, 0.94, 0.42, 2);
    flood.position.set(0, 24, 1);
    scene.add(flood, flood.target);
  }

  // Seasonalize stadium GLB materials while preserving night-lamp emissives and red-seat fan sampling.
  const touchedMats = new Set();
  stadium.traverse(o => {
    const m = o.material;
    if (!m || touchedMats.has(m)) return;
    touchedMats.add(m);
    const name = m.name || '';
    if (name === 'Rast · bledé svetlá') {
      m.emissive.set(0xffe6b4);
      m.emissiveIntensity = n * 3;
      return;
    }
    if (name.startsWith('Rast · červené sedadlá')) return;
    if (name.startsWith('Okraj lúky')) {
      m.color.lerp(new T.Color(pal.glMeadow), winter ? 0.92 : season === 'leto' ? 0.0 : 0.68);
    } else if (name.startsWith('Lístie') || name.startsWith('Rast · lístie')) {
      m.color.lerp(new T.Color(pal.glLeaf), winter ? 0.72 : season === 'leto' ? 0.0 : 0.62);
    } else if (name.startsWith('Kvety')) {
      m.color.lerp(new T.Color(pal.glFlower), winter ? 0.85 : season === 'leto' ? 0.0 : 0.55);
    } else if (name.startsWith('Terakota')) {
      if (winter) m.color.lerp(new T.Color(0xe6eef4), 0.72);
    } else if (name.startsWith('Rast · plášť')) {
      if (level === 5) m.color.lerp(new T.Color(pal.glShell), winter ? 0.68 : 0.25);
      else if (winter) m.color.lerp(new T.Color(0xe7eff6), 0.58);
    } else if (name.startsWith('Rast · pieskovec') || name.startsWith('Vápenec')) {
      if (winter) m.color.lerp(new T.Color(pal.glStone), 0.42);
      else if (season === 'jesen') m.color.lerp(new T.Color(pal.glStone), 0.28);
    } else if (name.startsWith('Rast · piesok')) {
      if (winter) m.color.lerp(new T.Color(0xd9e3ec), 0.65);
    }
  });

  const nets = [];
  pitch.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.name.startsWith('Pruh trávy')) {
      m.color.set(pal.grass[Number(m.name.slice(-1))]);
      m.roughness = 1;
    } else if (m.name.includes('Teplá biela')) {
      m.color.set(0xfffdf0);
      m.emissive.set(0xfffffa).multiplyScalar(0.45);
    } else if (m.name === 'Krémová sieť') {
      const pos = o.geometry.attributes.position;
      nets.push({ pos, base: pos.array.slice(), direction: Math.sign(pos.getX(0)) });
    }
  });

  function net(d = 0, z = 0, push = 0) {
    for (const { pos, base, direction } of nets) {
      if (d !== 0 && direction !== d) continue;
      for (let i = 0; i < base.length; i += 3) {
        const flex = Math.max(0, Math.abs(base[i]) - 19) / 1.53;
        const radius = (base[i + 1] - 0.85) ** 2 + (base[i + 2] - z) ** 2;
        pos.array[i] = base[i] + push * d * flex * Math.exp(-radius * 1.35);
      }
      pos.needsUpdate = true;
    }
  }

  // Decoration has a private seed, independent of questions and the match RNG.
  let seed = 593;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(rand() * a.length)];

  const outside = new T.Group(), fans = new T.Group();
  scene.add(outside, fans);

  // Level-specific 2K Mediterranean stadium architecture attached directly to `stadium`
  // so it renders in intro + overview gameplay (cached in backdrop) and auto-disposes.
  const arena = new T.Group();
  arena.name = `stadium_arena_l${level}`;
  stadium.add(arena);

  const lambertCache = new Map();
  const lambert = (c, extra = null) => {
    if (!extra) {
      const k = typeof c === 'number' ? c : c.getHex();
      if (!lambertCache.has(k)) lambertCache.set(k, new T.MeshLambertMaterial({ color: c, flatShading: true }));
      return lambertCache.get(k);
    }
    return new T.MeshLambertMaterial({ color: c, flatShading: true, ...extra });
  };
  const basic = (c, extra = {}) => new T.MeshBasicMaterial({ color: c, ...extra });
  const unitBoxGeo = new T.BoxGeometry(1, 1, 1);
  const goldMat = new T.MeshStandardMaterial({
    color: winter ? 0xdec47c : 0xe4b94d,
    metalness: 0.72,
    roughness: 0.28,
  });
  const stoneHex = winter ? 0xd9e0e7 : season === 'jesen' ? 0xdec094 : 0xe8d4aa;
  const stoneDarkHex = winter ? 0xb4c0cc : 0xc2ab82;
  const creamHex = winter ? 0xeaf1f7 : pal.glShell;
  const roofTileHex = winter ? 0xe0e8f0 : pal.roofs[0];
  const woodHex = winter ? 0x7c6a5d : 0x865436;
  const poleHex = 0x47555e;
  const darkRecessHex = 0x28323a;
  const snowCapHex = 0xeef4fa;
  const winGlowCol = color(0x3a6173, 0xffcd6c);

  const stoneMat = lambert(stoneHex);
  const stoneDarkMat = lambert(stoneDarkHex);
  const creamMat = lambert(creamHex);
  const roofTileMat = lambert(roofTileHex);
  const woodMat = lambert(woodHex);
  const poleMat = lambert(poleHex);
  const lampGlowMat = basic(color(0xf4f0dc, 0xffe9b0), { toneMapped: n === 0 });
  const winGlowMat = basic(winGlowCol, { toneMapped: n === 0 });
  const darkRecessMat = lambert(darkRecessHex);
  const cypressMatA = lambert(pal.cypress[0]);
  const cypressMatB = lambert(pal.cypress[1]);
  const snowCapMat = lambert(snowCapHex);
  const domeTurqMat = new T.MeshStandardMaterial({
    color: winter ? 0x5ea6b2 : 0x2692a2,
    roughness: 0.42,
    metalness: 0.14,
  });
  const glassTealMat = new T.MeshStandardMaterial({
    color: winter ? 0xb6d0da : 0x63a6a8,
    roughness: 0.25,
    metalness: 0.18,
  });

  function addBox(parent, x, y, z, w, h, d, mat, rx = 0, ry = 0, rz = 0) {
    const m = new T.Mesh(unitBoxGeo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }

  function addCornerFlags(parent) {
    const flagMat = lambert(0xd94330, { side: T.DoubleSide });
    const shape = new T.Shape();
    shape.moveTo(0, 0.22);
    shape.lineTo(0.48, 0.08);
    shape.lineTo(0, -0.08);
    shape.closePath();
    const flagGeo = new T.ShapeGeometry(shape);
    const poleGeo = new T.CylinderGeometry(0.036, 0.045, 1.18, 6);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const g = new T.Group();
        g.position.set(sx * 19.2, 0.02, sz * 10.65);
        const pole = new T.Mesh(poleGeo, creamMat);
        pole.position.y = 0.59;
        const flag = new T.Mesh(flagGeo, flagMat);
        flag.position.set(0.02, 0.96, 0);
        flag.rotation.y = sx > 0 ? -0.35 : 0.25;
        g.add(pole, flag);
        parent.add(g);
      }
    }
  }

  function addRimFlag(parent, x, y, z, hex, h = 2.6, yaw = 0.25) {
    const g = new T.Group();
    g.position.set(x, y, z);
    const pole = new T.Mesh(new T.CylinderGeometry(0.055, 0.07, h, 6), goldMat);
    pole.position.y = h / 2;
    const finial = new T.Mesh(new T.SphereGeometry(0.11, 6, 6), goldMat);
    finial.position.y = h + 0.06;
    const s = new T.Shape();
    s.moveTo(0, 0.34);
    s.lineTo(1.25, 0.14);
    s.lineTo(0.95, -0.08);
    s.lineTo(1.18, -0.26);
    s.lineTo(0, -0.26);
    s.closePath();
    const pennant = new T.Mesh(new T.ShapeGeometry(s), lambert(hex, { side: T.DoubleSide }));
    pennant.position.set(0.04, h - 0.34, 0);
    pennant.rotation.y = yaw;
    g.add(pole, finial, pennant);
    parent.add(g);
  }

  function addFloodlightTower(parent, x, z, h, cols = 4, rows = 2, lookX = 0, lookZ = 0) {
    const g = new T.Group();
    g.position.set(x, -0.15, z);
    const plinth = new T.Mesh(new T.CylinderGeometry(0.58, 0.76, 0.9, 8), stoneDarkMat);
    plinth.position.y = 0.45;
    const mast = new T.Mesh(new T.CylinderGeometry(0.14, 0.28, h, 8), poleMat);
    mast.position.y = h / 2;
    const head = new T.Group();
    head.position.y = h;
    head.rotation.y = Math.atan2(lookX - x, lookZ - z);
    const hw = cols * 0.56 + 0.36;
    const hh = rows * 0.46 + 0.32;
    addBox(head, 0, 0, -0.16, hw, hh, 0.34, poleMat);
    addBox(head, 0, hh / 2 + 0.06, 0.02, hw + 0.18, 0.12, 0.5, darkRecessMat);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lx = (c - (cols - 1) / 2) * 0.54;
        const ly = (r - (rows - 1) / 2) * 0.44;
        addBox(head, lx, ly, 0.04, 0.38, 0.30, 0.10, lampGlowMat);
      }
    }
    head.rotation.x = 0.32;
    g.add(plinth, mast, head);
    parent.add(g);
    if (n > 0.25) {
      const halo = new T.Mesh(
        new T.SphereGeometry(hw * 0.42, 8, 6),
        basic(0xffe9b5, { transparent: true, opacity: 0.16 * n, depthWrite: false, toneMapped: false })
      );
      halo.position.set(x, h - 0.15, z);
      parent.add(halo);
    }
  }

  function addBunting(parent, p1, p2, segs = 12, colors = [0xd95036, 0xf2be42, 0x2f8eb0, 0x4ca66b]) {
    const a = new T.Vector3(...p1), b = new T.Vector3(...p2);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.72;
    const curve = new T.QuadraticBezierCurve3(a, mid, b);
    const rope = new T.Mesh(new T.TubeGeometry(curve, segs, 0.028, 4, false), darkRecessMat);
    parent.add(rope);
    const tri = new T.ConeGeometry(0.24, 0.46, 3);
    for (let i = 1; i < segs; i++) {
      const pt = curve.getPoint(i / segs);
      const pennant = new T.Mesh(tri, lambert(colors[i % colors.length]));
      pennant.position.set(pt.x, pt.y - 0.22, pt.z);
      pennant.rotation.z = Math.PI;
      pennant.rotation.y = Math.atan2(b.z - a.z, b.x - a.x);
      parent.add(pennant);
    }
  }

  function addScoreboard(parent, x, z, yaw, w = 8.4, h = 4.0, legH = 4.2) {
    const g = new T.Group();
    g.position.set(x, -0.1, z);
    g.rotation.y = yaw;

    for (const sx of [-1, 1]) {
      addBox(g, sx * w * 0.34, 0.45, 0, 1.15, 0.9, 1.15, stoneDarkMat);
      addBox(g, sx * w * 0.34, legH / 2, 0, 0.46, legH, 0.46, stoneMat);
    }
    const cy = legH + h / 2 - 0.2;
    addBox(g, 0, cy, 0, w + 0.75, h + 0.75, 0.72, stoneMat);
    addBox(g, 0, cy + h / 2 + 0.48, 0, w + 1.1, 0.28, 0.95, roofTileMat);
    if (winter) addBox(g, 0, cy + h / 2 + 0.66, 0, w + 1.0, 0.14, 0.85, snowCapMat);
    addBox(g, 0, cy - h / 2 - 0.42, 0, w + 0.95, 0.22, 0.86, goldMat);

    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#18242b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#e5b94c';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = '#1f323b';
    ctx.fillRect(28, 28, 456, 62);
    ctx.fillStyle = '#f8e6b4';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MESTEČKO   ARÉNA', 256, 60);
    ctx.fillStyle = '#223a3c';
    ctx.fillRect(36, 108, 178, 114);
    ctx.fillRect(298, 108, 178, 114);
    ctx.fillStyle = '#6ce0b8';
    ctx.font = 'bold 82px monospace';
    ctx.fillText('0', 125, 168);
    ctx.fillStyle = '#ffd562';
    ctx.fillText('0', 387, 168);
    ctx.fillStyle = '#f5eedc';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(':', 256, 162);
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    const scrMat = basic(0xffffff, { map: tex, toneMapped: false });
    const screen = new T.Mesh(new T.PlaneGeometry(w, h), scrMat);
    screen.position.set(0, cy, 0.38);
    g.add(screen);
    parent.add(g);
  }

  function addTriumphalGate(parent, x, z, yaw, scale = 1, withTrophy = false) {
    const g = new T.Group();
    g.position.set(x, -0.1, z);
    g.rotation.y = yaw;
    g.scale.setScalar(scale);

    addBox(g, -2.55, 2.35, 0, 2.2, 4.7, 2.1, stoneMat);
    addBox(g, 2.55, 2.35, 0, 2.2, 4.7, 2.1, stoneMat);
    addBox(g, 0, 4.15, 0, 3.3, 1.35, 2.0, stoneMat);
    addBox(g, 0, 1.85, -0.1, 2.9, 3.7, 1.4, darkRecessMat);
    const archTop = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 1.42, 16, 1, false, 0, Math.PI), darkRecessMat);
    archTop.rotation.z = Math.PI / 2;
    archTop.rotation.y = Math.PI / 2;
    archTop.position.set(0, 3.6, -0.1);
    g.add(archTop);

    for (const px of [-3.3, -1.65, 1.65, 3.3]) {
      addBox(g, px, 2.25, 1.05, 0.48, 4.5, 0.34, creamMat);
      addBox(g, px, 0.28, 1.08, 0.66, 0.56, 0.46, stoneDarkMat);
      addBox(g, px, 4.48, 1.08, 0.68, 0.34, 0.46, goldMat);
    }

    addBox(g, 0, 5.05, 0.05, 7.9, 0.68, 2.55, creamMat);
    addBox(g, 0, 4.74, 1.24, 8.1, 0.16, 0.34, goldMat);
    const pedShape = new T.Shape();
    pedShape.moveTo(-4.1, 0);
    pedShape.lineTo(4.1, 0);
    pedShape.lineTo(0, 1.75);
    pedShape.closePath();
    const pedGeo = new T.ExtrudeGeometry(pedShape, { depth: 2.35, bevelEnabled: false });
    pedGeo.translate(0, 0, -1.175);
    const ped = new T.Mesh(pedGeo, stoneMat);
    ped.position.set(0, 5.38, 0.05);
    g.add(ped);

    const slopeLen = Math.hypot(4.35, 1.85);
    const slopeAng = Math.atan2(1.85, 4.35);
    addBox(g, -2.18, 6.28, 0.05, slopeLen, 0.24, 2.8, roofTileMat, 0, 0, slopeAng);
    addBox(g, 2.18, 6.28, 0.05, slopeLen, 0.24, 2.8, roofTileMat, 0, 0, -slopeAng);
    if (winter) {
      addBox(g, -2.15, 6.46, 0.05, slopeLen * 0.96, 0.14, 2.65, snowCapMat, 0, 0, slopeAng);
      addBox(g, 2.15, 6.46, 0.05, slopeLen * 0.96, 0.14, 2.65, snowCapMat, 0, 0, -slopeAng);
    }

    if (withTrophy) {
      const tr = new T.Group();
      tr.position.set(0, 7.25, 0.2);
      addBox(tr, 0, 0.28, 0, 1.25, 0.56, 1.05, stoneDarkMat);
      const pts = [
        new T.Vector2(0.0, 0.0),
        new T.Vector2(0.45, 0.0),
        new T.Vector2(0.28, 0.25),
        new T.Vector2(0.20, 0.65),
        new T.Vector2(0.58, 1.05),
        new T.Vector2(0.84, 1.85),
        new T.Vector2(0.76, 1.92),
        new T.Vector2(0.48, 1.25),
        new T.Vector2(0.0, 1.22),
      ];
      const cup = new T.Mesh(new T.LatheGeometry(pts, 16), goldMat);
      cup.position.y = 0.56;
      const handleGeo = new T.TorusGeometry(0.40, 0.09, 8, 12, Math.PI * 1.15);
      for (const sx of [-1, 1]) {
        const h = new T.Mesh(handleGeo, goldMat);
        h.position.set(sx * 0.68, 1.96, 0);
        h.rotation.z = sx > 0 ? -Math.PI * 0.55 : Math.PI * 0.55;
        tr.add(h);
      }
      tr.add(cup);
      g.add(tr);
    }
    parent.add(g);
  }

  function addSweepingArch(parent, zAnchor, zCrown, peakY, halfSpan = 29.0) {
    // Strictly stays on the outer north/south stadium crowns -> ZERO occlusion of pitch in overview.
    const outerPts = [
      new T.Vector3(-halfSpan, 0.0, zAnchor),
      new T.Vector3(-halfSpan * 0.78, 6.7, zAnchor + (zCrown - zAnchor) * 0.74),
      new T.Vector3(0, peakY, zCrown),
      new T.Vector3(halfSpan * 0.78, 6.7, zAnchor + (zCrown - zAnchor) * 0.74),
      new T.Vector3(halfSpan, 0.0, zAnchor),
    ];
    const signZ = Math.sign(zCrown);
    const innerPts = outerPts.map((pt, i) =>
      new T.Vector3(pt.x, Math.max(0.2, pt.y - (i === 0 || i === 4 ? 0.0 : 1.32)), pt.z - signZ * (i === 0 || i === 4 ? 0.0 : 0.45))
    );
    const outerCurve = new T.CatmullRomCurve3(outerPts);
    const innerCurve = new T.CatmullRomCurve3(innerPts);

    const archMesh = new T.Mesh(new T.TubeGeometry(outerCurve, 44, 0.62, 10, false), creamMat);
    const chordMesh = new T.Mesh(new T.TubeGeometry(innerCurve, 36, 0.24, 8, false), stoneMat);
    parent.add(archMesh, chordMesh);

    const goldTop = new T.CatmullRomCurve3(outerPts.map((pt, i) => new T.Vector3(pt.x, pt.y + (i === 0 || i === 4 ? 0.35 : 0.60), pt.z)));
    parent.add(new T.Mesh(new T.TubeGeometry(goldTop, 40, 0.14, 6, false), goldMat));

    const strutCount = 16;
    for (let i = 1; i < strutCount; i++) {
      const a = outerCurve.getPoint(i / strutCount);
      const b = innerCurve.getPoint(i / strutCount);
      const mid = a.clone().lerp(b, 0.5);
      const len = a.distanceTo(b);
      const strut = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, len, 6), winter ? snowCapMat : goldMat);
      strut.position.copy(mid);
      strut.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      parent.add(strut);
    }

    for (const sx of [-1, 1]) {
      const bx = sx * halfSpan;
      addBox(parent, bx, 1.3, zAnchor, 3.0, 2.8, 2.7, stoneMat, 0, sx * signZ * 0.45, 0);
      addBox(parent, bx, 2.75, zAnchor, 3.3, 0.32, 3.0, goldMat, 0, sx * signZ * 0.45, 0);
    }
  }

  function addStadiumCypress(parent, x, z, h = 4.6) {
    const trunk = new T.Mesh(new T.CylinderGeometry(0.14, 0.19, 1.1, 6), woodMat);
    trunk.position.set(x, 0.45, z);
    const body = new T.Mesh(new T.ConeGeometry(0.68, h, 8), cypressMatA);
    body.position.set(x, 0.9 + h * 0.44, z);
    const tip = new T.Mesh(new T.ConeGeometry(0.42, h * 0.52, 7), cypressMatB);
    tip.position.set(x, 1.0 + h * 0.72, z);
    parent.add(trunk, body, tip);
    if (winter) {
      const cap = new T.Mesh(new T.ConeGeometry(0.38, h * 0.28, 7), snowCapMat);
      cap.position.set(x, 1.0 + h * 0.88, z);
      parent.add(cap);
    }
  }

  // ---- Build Level-Specific 2K Mediterranean Stadium Architecture ----
  addCornerFlags(arena);

  if (level === 1) {
    for (const [bx, bz, bw] of [[-7.2, -13.0, 3.4], [7.2, -13.0, 3.4]]) {
      addBox(arena, bx, 0.48, bz, bw, 0.16, 0.72, woodMat);
      addBox(arena, bx - bw * 0.38, 0.22, bz, 0.22, 0.44, 0.66, woodMat);
      addBox(arena, bx + bw * 0.38, 0.22, bz, 0.22, 0.44, 0.66, woodMat);
    }
    for (let r = 0; r < 3; r++) {
      addBox(arena, 0, 0.36 + r * 0.44, -12.9 - r * 0.66, 8.2, 0.22, 0.56, woodMat);
    }
    for (const sx of [-3.9, 0, 3.9]) {
      addBox(arena, sx, 0.72, -13.6, 0.24, 1.6, 1.9, woodMat);
    }
    for (let i = -2; i <= 2; i++) {
      addBox(arena, -22.2, 0.55, i * 4.2, 0.22, 1.1, 0.22, woodMat);
    }
    addBox(arena, -22.2, 0.78, 0, 0.10, 0.12, 17.0, woodMat);
    addBox(arena, -22.2, 0.42, 0, 0.10, 0.12, 17.0, woodMat);
  } else if (level === 2) {
    const poles = [[-22.6, -13.4], [22.6, -13.4], [-22.6, 15.8], [22.6, 15.8]];
    for (const [fx, fz] of poles) addFloodlightTower(arena, fx, fz, 7.6, 3, 2, 0, 0);
    addBunting(arena, [-22.6, 5.2, -13.4], [-7.5, 4.6, -14.8], 10);
    addBunting(arena, [7.5, 4.6, -14.8], [22.6, 5.2, -13.4], 10);
    addBunting(arena, [-22.6, 4.8, 15.8], [-5.0, 4.0, 16.4], 10);
    addBunting(arena, [5.0, 4.0, 16.4], [22.6, 4.8, 15.8], 10);
    for (const sz of [-2.8, 2.8]) {
      addBox(arena, -25.4, 1.35, sz, 1.1, 2.7, 1.1, stoneMat);
      addBox(arena, -25.4, 2.82, sz, 1.32, 0.28, 1.32, roofTileMat);
    }
    for (const px of [-5.1, -1.7, 1.7, 5.1]) {
      addBox(arena, px, 1.98, -12.5, 0.26, 3.95, 0.26, woodMat);
      addBox(arena, px, 2.22, -15.6, 0.26, 4.45, 0.26, woodMat);
    }
    addBox(arena, 0, 3.85, -12.55, 10.8, 0.24, 0.24, woodMat);
    for (let r = 0; r < 3; r++) {
      addBox(arena, 0, 0.4 + r * 0.48, -13.0 - r * 0.72, 10.2, 0.24, 0.62, woodMat);
    }
    addBox(arena, 0, 4.28, -14.1, 11.4, 0.26, 3.8, roofTileMat, 0.16, 0, 0);
    if (winter) addBox(arena, 0, 4.46, -14.1, 11.1, 0.14, 3.5, snowCapMat, 0.16, 0, 0);
  } else if (level === 3) {
    const masts = [[-25.4, -15.8], [26.2, -14.2], [-25.4, 18.0], [25.4, 18.0]];
    for (const [fx, fz] of masts) addFloodlightTower(arena, fx, fz, 10.6, 4, 2, 0, 0);
    addScoreboard(arena, 18.2, -16.8, -0.35, 7.2, 3.2, 3.6);
    const flagCols = [0xc94932, 0xf0be42, 0x2b89b0, 0xd96b30, 0x3b8f60];
    for (let i = -3; i <= 3; i++) {
      addRimFlag(arena, i * 4.5, 4.05, -14.6, flagCols[Math.abs(i) % flagCols.length], 2.5);
    }
    for (let i = -2; i <= 2; i++) {
      addRimFlag(arena, i * 5.2, 2.25, 16.5, flagCols[(Math.abs(i) + 2) % flagCols.length], 2.4);
    }
    for (const [cx, cz, ch] of [[-26.5, -6.5, 4.5], [-26.5, 6.5, 4.2], [-8.5, 19.2, 4.8], [8.5, 19.2, 4.8], [26.8, 12.2, 4.4]]) {
      addStadiumCypress(arena, cx, cz, ch);
    }
    for (const sz of [-3.4, 3.4]) {
      addBox(arena, -27.2, 1.85, sz, 1.2, 3.7, 1.2, stoneMat);
      addBox(arena, -27.2, 3.85, sz, 0.9, 0.55, 0.9, goldMat);
    }
  } else if (level === 4) {
    const masts = [[-27.0, -16.6], [28.2, -14.4], [-27.0, 18.8], [27.0, 18.8]];
    for (const [fx, fz] of masts) addFloodlightTower(arena, fx, fz, 12.2, 5, 3, 0, 0);
    addScoreboard(arena, 20.2, -17.8, -0.38, 8.6, 3.8, 4.2);
    addTriumphalGate(arena, 0, 18.2, 0, 1.0, false);
    addTriumphalGate(arena, -29.5, 0, -Math.PI / 2, 0.85, false);
    const flagCols = [0xc94932, 0x2b89b0, 0xf0be42, 0xc94932, 0x3b8f60];
    for (let i = -4; i <= 4; i++) {
      addRimFlag(arena, i * 4.2, 6.85, -16.6, flagCols[Math.abs(i) % flagCols.length], 2.7);
    }
    for (const sx of [-1, 1]) {
      for (let i = 1; i <= 2; i++) {
        addRimFlag(arena, sx * (7.5 + i * 5.2), 4.0, 16.5, flagCols[(i + 1) % flagCols.length], 2.6);
      }
    }
    for (const [cx, cz, ch] of [
      [-6.8, 19.6, 5.1], [6.8, 19.6, 5.1], [-14.0, 19.6, 4.6], [14.0, 19.6, 4.6],
      [-28.8, -6.2, 4.8], [-28.8, 6.2, 4.8], [27.8, 12.0, 4.5], [27.8, -11.5, 4.5],
    ]) addStadiumCypress(arena, cx, cz, ch);
  } else if (level === 5) {
    // STD_L5: dual sweeping cream-and-gold arches outside pitch, golden scalloped cornice,
    // golden champion trophy on the WEST gate facing the cobbled plaza (matching STD_L5.webp),
    // grand south pediment facing the training pitch, clear NE scoreboard & floodlight.
    addSweepingArch(arena, -10.5, -19.2, 12.2, 29.2);
    addSweepingArch(arena, 10.5, 20.4, 11.8, 29.2);

    const rimPts = [];
    const rimSegs = 64;
    for (let i = 0; i <= rimSegs; i++) {
      const a = (i / rimSegs) * Math.PI * 2;
      const [rx, rz] = superellipsePoint(a, 28.5, 18.2, 2.85);
      rimPts.push(new T.Vector3(rx, 6.72 + Math.abs(Math.sin(a * 16)) * 0.14, rz));
    }
    const rimCurve = new T.CatmullRomCurve3(rimPts, true);
    arena.add(new T.Mesh(new T.TubeGeometry(rimCurve, 96, 0.20, 6, true), winter ? snowCapMat : goldMat));

    const eavePts = [];
    for (let i = 0; i <= rimSegs; i++) {
      const a = (i / rimSegs) * Math.PI * 2;
      const [rx, rz] = superellipsePoint(a, 30.1, 19.7, 2.95);
      eavePts.push(new T.Vector3(rx, 6.18, rz));
    }
    const eaveCurve = new T.CatmullRomCurve3(eavePts, true);
    arena.add(new T.Mesh(new T.TubeGeometry(eaveCurve, 96, 0.16, 6, true), goldMat));

    const flagCols = [0xc94932, 0x2b89b0, 0xf0be42, 0x3b8f60];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.22;
      const [fx, fz] = superellipsePoint(a, 28.5, 18.2, 2.85);
      addRimFlag(arena, fx, 6.72, fz, flagCols[i % flagCols.length], 2.9, -a + 0.3);
    }

    // West triumphal pediment with Golden Champion Trophy facing the circular cobbled town plaza
    addTriumphalGate(arena, -31.8, 0, -Math.PI / 2, 1.05, true);
    // Grand south pediment gate facing the training pitch headland
    addTriumphalGate(arena, 0, 21.8, 0, 1.05, false);

    // 4 tall corner floodlights with NE mast clearly separated from scoreboard & north arch
    const masts = [[-29.2, -16.8], [32.2, -13.0], [-29.2, 19.4], [29.2, 19.4]];
    for (const [fx, fz] of masts) addFloodlightTower(arena, fx, fz, 13.0, 5, 3, 0, 0);

    addScoreboard(arena, 24.8, -17.6, -0.48, 8.4, 3.7, 4.5);

    for (const [cx, cz, ch] of [
      [-9.2, 22.8, 5.2], [9.2, 22.8, 5.2], [-18.2, 21.5, 4.8], [18.2, 21.5, 4.8],
      [-26.2, 17.6, 4.9], [26.2, 17.6, 4.9], [-32.4, -7.8, 5.0], [-32.4, 7.8, 5.0],
      [32.2, -6.5, 4.7], [32.2, 6.5, 4.7],
    ]) addStadiumCypress(arena, cx, cz, ch);
  }

  // ---- Instanced Fans ----
  const batches = new Map(), tmp = new T.Object3D();
  function add(shape, x, y, z, w, h, b, c, ry = 0, rx = 0, rz = 0) {
    if (!batches.has(shape)) batches.set(shape, []);
    tmp.position.set(x, y, z);
    tmp.rotation.set(rx, ry, rz);
    tmp.scale.set(w, h, b);
    tmp.updateMatrix();
    batches.get(shape).push([tmp.matrix.clone(), new T.Color(c)]);
  }
  const box = (...a) => add('box', ...a);
  const rock = (...a) => add('rock', ...a);
  const makeBatchAdder = (ox, oy, oz) => (x, y, z, w, h, d, hex, rx = 0, ry = 0, rz = 0, isLight = false) =>
    add(isLight ? 'light' : 'box', ox + x, oy + y, oz + z, w, h, d, hex, ry, rx, rz);
  const base = -0.34;

  const fan = (x, y, z) => {
    const shirt = pick([0x1465b0, 0xffb835, 0xe45337, 0x2888ad, 0x275163, 0xfff0d7, 0xf57b49, 0x60ab7d]);
    const k = 0.88 + rand() * 0.19;
    add('fan', x, y + 0.29 * k, z, 0.234, 0.32 * k, 0.24, shirt);
    add('fan', x, y + 0.65 * k, z, 0.18, 0.19 * k, 0.18, pick([0xdda67b, 0x9d6841, 0x734131, 0xeeb990]));
    add('fan', x, y + 0.76 * k, z, 0.185, 0.115, 0.182, pick([0x382a27, 0x743f18, 0x332220, 0x2b2627, 0xe7b45a, shirt]));
  };

  if (level === 5) {
    const rows = Array.from({ length: 5 }, () => []);
    stadium.traverse(o => {
      if (!o.material?.name?.startsWith('Rast · červené sedadlá')) return;
      const p = o.geometry.attributes.position, ix = o.geometry.index;
      for (let j = 0; j < ix.count; j += 3) {
        const a = ix.getX(j), b = ix.getX(j + 1), c = ix.getX(j + 2);
        const y = p.getY(a), i = Math.round((y - 0.54) / 0.86);
        if (!rows[i] || Math.abs(y - p.getY(b)) > 0.002 || Math.abs(y - p.getY(c)) > 0.002) continue;
        rows[i].push([p.getX(a), p.getZ(a)], [p.getX(b), p.getZ(b)], [p.getX(c), p.getZ(c)]);
      }
    });
    for (const [i, row] of rows.entries()) {
      const bins = new Map();
      for (const [x, z] of row) {
        const a = Math.round(Math.atan2(z / 16, x / 24) * 60);
        if (!bins.has(a)) bins.set(a, []);
        bins.get(a).push([x, z]);
      }
      const path = [...bins.keys()].sort((a, b) => a - b).map(k => {
        const pts = bins.get(k);
        return [0, 1].map(s => pts.reduce((a, p) => a + p[s], 0) / pts.length);
      });
      let distance = 0, j = 0;
      for (const [idx, [x, z]] of path.entries()) {
        const [u, v] = path[(idx + 1) % path.length], length = Math.hypot(u - x, v - z);
        for (; distance < length; distance += 0.565, j++) {
          const tx = x + (u - x) * distance / length, tz = z + (v - z) * distance / length;
          if (length > 5 || j % 16 === 0 || Math.abs(tz) < 0.57 || Math.abs(tx) < 0.6 || rand() < 0.055) continue;
          fan(tx, 0.547 + 0.86 * i, tz);
        }
        distance -= length;
      }
    }
  } else if (level === 4) {
    for (let i = 0; i < 5; i++) for (let j = -19; j <= 19; j++) {
      if (j % 10 && rand() > 0.16) fan(j * 0.586, 0.37 + 0.386 * i, -12.64 - i * 0.81);
    }
  }

  // ---- REAL 2K ISLAND SE PENINSULA GEOGRAPHY ----
  // 1. Open Turquoise Sea
  box(0, -4.55, 0, 560, 0.32, 540, color(pal.sea, pal.nightSea));

  // 2. Extruded C-shaped SE Peninsula & Northern Factory Plateau (top y = -0.34, bottom y = -4.64)
  // Shape (x, y) rotated +PI/2 around X -> world (x, -depth, y) so shape.y === world.z!
  const coastPts = [
    [-130, -95], [44, -95], [49, -64], [44, -48], [26, -43], [6, -41],
    [-12, -41], [-20, -35], [-16, -27], [-6, -24.5], [14, -24], [32, -22],
    [44, -12], [49, 2], [47, 18], [40, 33], [28, 43.5], [10, 46.5],
    [-14, 45.5], [-36, 41.5], [-62, 37.5], [-130, 37.5],
  ];
  const landShape = new T.Shape();
  landShape.moveTo(coastPts[0][0], coastPts[0][1]);
  for (let i = 1; i < coastPts.length; i++) landShape.lineTo(coastPts[i][0], coastPts[i][1]);
  landShape.closePath();
  const landGeo = new T.ExtrudeGeometry(landShape, { depth: 4.3, bevelEnabled: false });
  const landMesh = new T.Mesh(landGeo, lambert(pal.meadow));
  landMesh.rotation.x = Math.PI / 2;
  landMesh.position.y = -0.34;
  outside.add(landMesh);

  // Seamless extruded peninsula meadow (no rectangular overlay boxes)

  // 3. Golden-Ochre Limestone Sea Cliffs, Shallow Turquoise Shelf & White Surf Foam along coastlines
  const cliffColors = winter ? [0xb5c2cd, 0x9faeba, 0xcad6e0, 0x8ea0af] : [0xd4a978, 0xb88f64, 0xc99f72, 0x9c8266];
  function buildCliffChain(pts, step = 4.2, foamOut = 1.6) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const count = Math.max(2, Math.round(dist / step));
      // Outward normal (for clockwise points moving east->south->west, right-hand normal faces sea)
      const tx = (x2 - x1) / dist, tz = (z2 - z1) / dist;
      const nx = tz, nz = -tx;
      for (let j = 0; j < count; j++) {
        const f = j / count;
        const cx = x1 + (x2 - x1) * f;
        const cz = z1 + (z2 - z1) * f;
        // Shallow turquoise water shelf
        rock(cx + nx * 2.8, -4.38, cz + nz * 2.8, 5.2 + rand() * 2.2, 0.34, 5.2 + rand() * 1.8, color(pal.shallow, pal.nightShallow), rand());
        // Vertical ochre limestone cliff boulder
        const cw = 3.0 + rand() * 1.8, ch = 2.4 + rand() * 0.7;
        rock(cx + nx * 0.4, -2.55, cz + nz * 0.4, cw, ch, cw * 0.85, pick(cliffColors), rand());
        // Grassy / snow-dusted cliff cap overhanging slightly
        rock(cx - nx * 0.5, -0.45, cz - nz * 0.5, 2.8 + rand() * 1.2, 0.42, 2.6 + rand() * 1.0, winter ? 0xe4eef6 : pick([pal.cliffGrass, pal.meadowAlt, pal.hill]), rand());
        // White surf foam ribbon along base of cliff
        if (rand() > 0.15) {
          rock(cx + nx * (3.2 + foamOut), -4.16, cz + nz * (3.2 + foamOut), 2.1 + rand() * 1.4, 0.10, 1.3 + rand() * 0.7, color(pal.foam, pal.nightFoam), rand());
        }
      }
    }
  }
  // North rim of Harbor Cove (sea is south -> reverse order so outward normal points +Z into cove)
  buildCliffChain([[49, -64], [44, -48], [26, -43], [6, -41], [-12, -41]], 4.4, 1.0);
  // East Stadium Headland & South Cliff Rim (normal points east then south)
  buildCliffChain([[18, -24], [32, -22], [44, -12], [49, 2], [47, 18], [40, 33], [28, 43.5], [10, 46.5], [-14, 45.5], [-36, 41.5], [-62, 37.5], [-98, 37.5]], 4.2, 1.6);

  // Rocky sea-stacks off the east & south-east headlands
  for (const [rx, rz, rw, rh] of [
    [46, 26, 2.6, 2.2], [35, 48, 3.0, 2.0], [52, -4, 2.8, 2.4], [18, 51, 2.4, 1.7], [48, -44, 2.6, 2.0],
  ]) {
    rock(rx, -4.35, rz, rw * 2.2, 0.32, rw * 2.0, color(pal.shallow, pal.nightShallow));
    rock(rx, -3.4, rz, rw, rh, rw * 0.9, pick(cliffColors), rand());
    rock(rx, -4.18, rz, rw * 1.6, 0.10, rw * 1.4, color(pal.foam, pal.nightFoam), rand());
  }

  // Open sea ripples
  for (let i = 0; i < 160; i++) {
    const rx = 50 + rand() * 44, rz = rand() * 130 - 65;
    rock(rx, -4.34, rz, rand() * 1.8 + 0.4, 0.06, 0.18, color(pal.ripple, 0x3b7192));
  }
  for (let i = 0; i < 40; i++) {
    rock(-10 + rand() * 52, -4.34, 52 + rand() * 20, rand() * 1.9 + 0.4, 0.06, 0.18, color(pal.ripple, 0x3b7192));
  }

  // 4. Two Golden Sandy Beaches
  // (a) Harbor Cove Crescent Beach curving inside x ∈ [-16, +8], z ∈ [-24.5, -31.5]
  const coveBeachShape = new T.Shape();
  coveBeachShape.moveTo(-18, -32);
  coveBeachShape.quadraticCurveTo(-8, -22.5, 11, -24.5);
  coveBeachShape.quadraticCurveTo(4, -31.5, -18, -32);
  const coveBeach = new T.Mesh(new T.ShapeGeometry(coveBeachShape, 20), lambert(pal.sand));
  coveBeach.rotation.x = Math.PI / 2;
  coveBeach.position.y = -3.95;
  outside.add(coveBeach);
  // Shallow turquoise cove water glow & crescent surf foam
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const fx = -12 + t * 24, fz = -25.8 - Math.sin(t * Math.PI) * 3.8;
    rock(fx, -4.22, fz - 1.2, 4.4, 0.28, 3.8, color(pal.shallow, pal.nightShallow));
    rock(fx, -4.08, fz, 2.2, 0.09, 1.0, color(pal.foam, pal.nightFoam), rand());
  }
  // Low crescent sand bed below quay edge (keeps timber pier cleanly above water/beach)
  box(-10.0, -3.98, -29.2, 18, 0.85, 4.8, pal.sand);

  // (b) Main Southern Sandy Beach below SW cliffs (x ∈ [-92, -26], z ∈ [+39, +54])
  box(-59, -4.26, 46.5, 68, 0.45, 15.5, pal.sand);
  for (let i = 0; i < 14; i++) {
    const fx = -90 + i * 5;
    rock(fx, -4.18, 53.5 + Math.sin(i * 0.8) * 1.1, 3.2, 0.09, 1.3, color(pal.foam, pal.nightFoam), rand());
  }

  // ---- 5. NORTH HARBOR COVE (EXT:pristav) — Quay, Gantry Crane, Pier, Cargo Ship, Cottage ----
  const harbor = new T.Group();
  harbor.name = 'harbor_cove_pristav';
  const quayStoneHex = winter ? 0xcfd7df : 0xd5be98;
  const quayTopHex = winter ? 0xdde6ee : 0xe4d2b0;
  const craneBlueHex = 0x3b7496;
  const craneCabHex = 0xf2d282;
  const crateHex = 0xb5814b;
  const crateDarkHex = 0x8e5e32;
  const hullRedHex = 0xb44932;
  const hullCreamHex = 0xf4ead2;
  const timberPierHex = winter ? 0x9aa4ad : 0x8b623f;
  const craneBlue = lambert(craneBlueHex);
  const crateDark = lambert(crateDarkHex);
  const hullRed = lambert(hullRedHex);
  const hullCream = lambert(hullCreamHex);
  const crateMat = lambert(crateHex);

  const hb = makeBatchAdder(0, 0, 0);
  // Stone Harbor Quay
  hb(-12, -3.35, -34.6, 16.5, 2.3, 6.2, quayStoneHex);
  hb(-12, -2.14, -34.6, 17.0, 0.24, 6.6, quayTopHex);
  for (let s = 0; s < 5; s++) {
    hb(-14.5 + s * 0.5, -2.2 - s * 0.36, -30.9 + s * 0.32, 3.2, 0.38, 0.65, quayStoneHex);
  }
  for (const [cx, cy, cz, cs] of [
    [-17.2, -1.55, -35.8, 1.1], [-16.0, -1.55, -35.6, 1.0], [-16.6, -0.55, -35.7, 0.95],
    [-18.0, -1.6, -33.6, 0.9], [-7.2, -1.6, -33.2, 0.95], [-6.1, -1.6, -33.4, 0.85], [-6.6, -0.8, -33.3, 0.78],
  ]) hb(cx, cy, cz, cs, cs, cs, cs > 0.92 ? crateHex : crateDarkHex);

  // Blue-and-Cream Harbor Gantry Crane (batched axis-aligned parts + angled jib boom)
  const cb = makeBatchAdder(-10.5, -2.02, -34.2);
  for (const lx of [-1.25, 1.25]) for (const lz of [-1.1, 1.1]) {
    cb(lx, 1.75, lz, 0.36, 3.5, 0.36, craneBlueHex);
  }
  cb(0, 3.65, 0, 3.2, 0.55, 2.9, craneBlueHex);
  cb(-0.25, 4.95, 0, 2.4, 2.1, 2.2, craneCabHex);
  cb(0.9, 5.1, 0, 0.2, 0.9, 1.4, winGlowCol, 0, 0, 0, true);
  cb(3.4, 7.6, 0, 8.8, 0.52, 0.68, craneBlueHex, 0, 0, 0.62);
  cb(6.8, 6.4, 0, 0.08, 4.2, 0.08, darkRecessHex);
  cb(6.8, 3.9, 0, 1.5, 1.3, 1.3, crateHex);

  // Timber Pier extending east into cove water
  hb(9.5, -2.85, -34.2, 27.0, 0.38, 3.8, timberPierHex);
  if (winter) hb(9.5, -2.62, -34.2, 26.6, 0.12, 3.4, snowCapHex);
  const pileGeo = new T.CylinderGeometry(0.24, 0.28, 2.4, 7);
  for (let px = -2; px <= 22; px += 4) {
    for (const pz of [-32.7, -35.7]) {
      const pile = new T.Mesh(pileGeo, crateDark);
      pile.position.set(px, -3.9, pz);
      harbor.add(pile);
    }
    hb(px, -2.42, -32.65, 0.35, 0.52, 0.35, darkRecessHex);
  }
  hb(2.2, -2.25, -34.9, 1.1, 0.9, 1.0, crateHex);
  hb(18.2, -2.25, -33.2, 1.0, 0.85, 0.95, crateDarkHex);

  // Moored Coastal Cargo Ship beside the east pier (single angled group with shared unitBoxGeo)
  const ship = new T.Group();
  ship.position.set(23.5, -3.85, -31.0);
  ship.rotation.y = 0.05;
  addBox(ship, 0, 0.2, 0, 14.5, 1.35, 3.8, hullRed);
  addBox(ship, 0, 1.1, 0, 14.8, 0.72, 4.0, hullCream);
  const bow = new T.Mesh(new T.ConeGeometry(2.15, 3.6, 4), hullRed);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.position.set(8.6, 0.52, 0);
  ship.add(bow);
  addBox(ship, 2.2, 2.0, -0.5, 2.9, 1.3, 1.5, lambert(0x3a7ca5));
  addBox(ship, 2.2, 2.0, 0.95, 2.9, 1.3, 1.2, crateMat);
  addBox(ship, -1.0, 2.0, 0.1, 2.6, 1.3, 2.4, lambert(0xc4583c));
  addBox(ship, -4.6, 2.65, 0, 3.4, 2.4, 3.1, hullCream);
  addBox(ship, -4.6, 4.25, 0, 2.8, 1.1, 2.6, hullCream);
  addBox(ship, -3.18, 4.28, 0, 0.14, 0.55, 2.1, winGlowMat);
  addBox(ship, -4.6, 4.28, 1.34, 1.9, 0.55, 0.14, winGlowMat);
  const funnel = new T.Mesh(new T.CylinderGeometry(0.45, 0.52, 1.85, 8), hullCream);
  funnel.position.set(-5.3, 5.5, 0);
  const funnelBand = new T.Mesh(new T.CylinderGeometry(0.48, 0.49, 0.55, 8), hullRed);
  funnelBand.position.set(-5.3, 5.95, 0);
  ship.add(funnel, funnelBand);
  addBox(ship, 4.8, 3.2, 0, 0.18, 4.2, 0.18, crateDark);
  harbor.add(ship);

  // Small Terracotta Harbor Cottage above the quay NW slope (batched)
  const cot = makeBatchAdder(-25.0, -0.34, -36.0);
  cot(0, 1.55, 0, 5.2, 3.1, 4.2, creamHex);
  cot(0, 3.18, 0, 5.6, 0.25, 4.6, stoneHex);
  cot(0, 3.85, -1.1, 5.8, 0.24, 2.7, roofTileHex, 0.48);
  cot(0, 3.85, 1.1, 5.8, 0.24, 2.7, roofTileHex, -0.48);
  if (winter) {
    cot(0, 4.02, -1.1, 5.6, 0.14, 2.55, snowCapHex, 0.48);
    cot(0, 4.02, 1.1, 5.6, 0.14, 2.55, snowCapHex, -0.48);
  }
  cot(0.4, 1.0, 2.13, 0.95, 1.9, 0.14, woodHex);
  cot(-1.35, 1.65, 2.13, 1.0, 1.0, 0.14, winGlowCol, 0, 0, 0, true);
  cot(2.63, 1.65, 0.4, 0.14, 1.0, 1.0, winGlowCol, 0, 0, 0, true);
  cot(-3.2, 0.55, 1.4, 1.0, 1.1, 1.0, crateHex);
  outside.add(harbor);

  // ---- 6. NORTHERN CLIFF PLATEAU LANDMARKS (F3 glass conservatory, F4 turquoise-domed pavilion, breh terrace) ----
  const f3b = makeBatchAdder(-36, -0.34, -44.5);
  f3b(0, 2.2, 0, 12.2, 4.4, 7.6, creamHex);
  f3b(0, 4.55, 0, 12.7, 0.36, 8.1, stoneHex);
  for (let i = -2; i <= 2; i++) f3b(i * 2.3, 2.1, 3.84, 1.35, 2.5, 0.14, winGlowCol, 0, 0, 0, true);
  const f3Roof = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 11.4, 12, 1, false, 0, Math.PI), glassTealMat);
  f3Roof.rotation.z = Math.PI / 2;
  f3Roof.rotation.y = Math.PI / 2;
  f3Roof.scale.set(1, 0.65, 1);
  f3Roof.position.set(-36, -0.34 + 4.65, -44.5);
  outside.add(f3Roof);

  const f4b = makeBatchAdder(-18, -0.34, -44.5);
  f4b(0, 2.3, 0, 12.8, 4.6, 8.0, creamHex);
  f4b(0, 4.75, 0, 13.3, 0.38, 8.5, stoneHex);
  for (let i = -2; i <= 2; i++) f4b(i * 2.4, 2.15, 4.04, 1.4, 2.6, 0.14, winGlowCol, 0, 0, 0, true);
  const f4 = new T.Group();
  f4.position.set(-18, -0.34, -44.5);
  const mainDome = new T.Mesh(new T.SphereGeometry(2.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), domeTurqMat);
  mainDome.position.set(0, 4.85, 0);
  f4.add(mainDome);
  const finial = new T.Mesh(new T.ConeGeometry(0.32, 1.5, 6), goldMat);
  finial.position.set(0, 8.15, 0);
  f4.add(finial);
  const sideDomeGeo = new T.SphereGeometry(1.55, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  for (const sx of [-4.2, 4.2]) {
    const sideDome = new T.Mesh(sideDomeGeo, domeTurqMat);
    sideDome.position.set(sx, 4.85, 0.3);
    f4.add(sideDome);
  }
  outside.add(f4);

  const brehb = makeBatchAdder(20, -0.34, -46.0);
  brehb(0, 0.45, 0, 11.0, 0.9, 6.2, quayStoneHex);
  brehb(-2.5, 1.4, 0.6, 1.4, 1.2, 1.2, crateHex);
  brehb(-1.0, 1.4, 0.8, 1.2, 1.0, 1.2, crateDarkHex);
  brehb(3.0, 2.2, -0.5, 0.42, 3.6, 0.42, craneBlueHex);
  brehb(4.5, 4.4, 0.5, 4.5, 0.32, 0.38, craneBlueHex, 0, 0, 0.52);

  // ---- 7. SOUTH TRAINING PITCH (EXT:trening) on open southern headland ----
  const training = new T.Group();
  training.name = 'training_pitch';
  training.position.set(1.0, -0.25, 34.5);

  const tpCv = document.createElement('canvas');
  tpCv.width = 512;
  tpCv.height = 256;
  const tc = tpCv.getContext('2d');
  const stripes = winter ? ['#3e8458', '#33744d'] : season === 'jesen' ? ['#588c4b', '#497d3f'] : ['#5e9f4b', '#509040'];
  for (let i = 0; i < 10; i++) {
    tc.fillStyle = stripes[i % 2];
    tc.fillRect(i * 51.2, 0, 52, 256);
  }
  if (winter) {
    tc.strokeStyle = 'rgba(226, 238, 246, 0.65)';
    tc.lineWidth = 14;
    tc.strokeRect(4, 4, 504, 248);
  }
  tc.strokeStyle = 'rgba(255, 253, 240, 0.92)';
  tc.lineWidth = 5;
  tc.strokeRect(18, 16, 476, 224);
  tc.beginPath(); tc.moveTo(256, 16); tc.lineTo(256, 240); tc.stroke();
  tc.beginPath(); tc.arc(256, 128, 34, 0, Math.PI * 2); tc.stroke();
  tc.strokeRect(18, 66, 62, 124);
  tc.strokeRect(432, 66, 62, 124);
  tc.strokeRect(18, 96, 24, 64);
  tc.strokeRect(470, 96, 24, 64);
  const tpTex = new T.CanvasTexture(tpCv);
  tpTex.colorSpace = T.SRGBColorSpace;
  const tpPlane = new T.Mesh(new T.PlaneGeometry(24, 12.5), new T.MeshLambertMaterial({ map: tpTex }));
  tpPlane.rotation.x = -Math.PI / 2;
  tpPlane.position.y = 0.02;
  training.add(tpPlane);

  const tb = makeBatchAdder(1.0, -0.25, 34.5);
  const netMat = basic(0xf5f0e2, { transparent: true, opacity: 0.45 });
  for (const gx of [-11.3, 11.3]) {
    tb(gx, 0.65, -1.6, 0.14, 1.3, 0.14, 0xf6f4ee);
    tb(gx, 0.65, 1.6, 0.14, 1.3, 0.14, 0xf6f4ee);
    tb(gx, 1.28, 0, 0.14, 0.14, 3.3, 0xf6f4ee);
    addBox(training, gx + Math.sign(gx) * 0.65, 0.62, 0, 0.08, 1.24, 3.1, netMat);
  }
  for (const [px, pz] of [[-5.0, -2.5], [-5.0, 2.5]]) tb(px, 0.42, pz, 0.10, 0.84, 1.9, 0xf6f4ee);
  const coneGeo = new T.ConeGeometry(0.18, 0.42, 6);
  const coneMat = lambert(0xee6c2e);
  for (const [kx, kz] of [[-3.2, -3.1], [-2.2, 2.4], [0.8, 3.1], [3.5, -2.2], [4.6, -1.2], [5.8, -2.6], [4.2, 2.8], [6.4, 2.2]]) {
    const c = new T.Mesh(coneGeo, coneMat);
    c.position.set(kx, 0.22, kz);
    training.add(c);
  }
  const dugb = makeBatchAdder(1.0, -0.33, 34.5 - 7.2);
  dugb(0, 0.46, 0, 6.2, 0.22, 1.1, woodHex);
  for (const sx of [-2.8, 0, 2.8]) dugb(sx, 1.05, -0.5, 0.18, 2.1, 0.18, woodHex);
  for (const sx of [-2.8, 2.8]) dugb(sx, 0.92, 0.55, 0.16, 1.84, 0.16, woodHex);
  dugb(0, 2.02, 0.02, 6.6, 0.2, 1.65, roofTileHex, 0.18);
  if (winter) dugb(0, 2.16, 0.02, 6.4, 0.12, 1.5, snowCapHex, 0.18);
  for (let px = -12; px <= 12; px += 6) tb(px, 1.45, 6.8, 0.12, 2.9, 0.12, poleHex);
  tb(0, 2.85, 6.8, 24.2, 0.06, 0.06, poleHex);
  for (const pz of [-6, 0, 6.8]) tb(12.7, 1.45, pz, 0.12, 2.9, 0.12, poleHex);
  tb(12.7, 2.85, 0.4, 0.06, 0.06, 12.9, poleHex);
  outside.add(training);

  // ---- 8. WEST CIRCULAR COBBLED PLAZA, CURVED AVENUE & FOOTPATHS ----
  function segment(x, z, u, v, width, y, paint) {
    box((x + u) / 2, y, (z + v) / 2, Math.hypot(u - x, v - z) + 0.35, 0.08, width, paint, -Math.atan2(v - z, u - x));
  }
  const plazaDisc = new T.Mesh(new T.CylinderGeometry(6.2, 6.4, 0.12, 24), lambert(pal.road));
  plazaDisc.position.set(-36, -0.30, 0);
  const plazaRim = new T.Mesh(new T.RingGeometry(5.6, 6.4, 24), lambert(pal.curb));
  plazaRim.rotation.x = -Math.PI / 2;
  plazaRim.position.set(-36, -0.22, 0);
  outside.add(plazaDisc, plazaRim);
  segment(-36, 0, -29.5, 0, 5.2, -0.28, pal.road);
  segment(0, 20.5, 0, 27.0, 3.8, -0.28, pal.road);
  for (const [w, y, c] of [[5.2, -0.29, pal.road], [3.2, -0.24, pal.curb]]) {
    segment(-42, -28, -40, -6, w, y, c);
    segment(-40, -6, -41, 16, w, y, c);
    segment(-41, 16, -47, 29, w, y, c);
    segment(-47, 29, -88, 30.5, w, y, c);
    segment(-41, -16, -42, -33, w, y, c);
    segment(-42, -33, -39, -43, w, y, c);
    segment(-40, 5, -90, 5, w * 0.78, y, c);
  }
  segment(-40, -18, -31, -24, 2.2, -0.28, pal.sand);
  segment(-31, -24, -24, -32, 2.2, -0.28, pal.sand);

  // ---- 9. TIGHT B1 MEDITERRANEAN VILLAS (21-30) & FAR NW TOWERS (09/D05) ----
  const villaW = 8.4, villaD = 7.0;
  const gableTri = new T.Shape();
  gableTri.moveTo(-villaD / 2, 0); gableTri.lineTo(villaD / 2, 0); gableTri.lineTo(0, 1.65); gableTri.closePath();
  const sharedGableGeo = new T.ExtrudeGeometry(gableTri, { depth: 0.35, bevelEnabled: false });
  const sharedCupCylGeo = new T.CylinderGeometry(1.18, 1.22, 1.9, 8);
  const sharedCupCapGeo = new T.SphereGeometry(1.26, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);

  function medVilla(x, z, idx, hasAwning = null, hasCupola = false, hasPergola = false) {
    const vb = makeBatchAdder(x, -0.34, z);
    const w = villaW, d = villaD;
    const h = 4.6 + (idx % 2) * 1.4;
    const wallHex = pal.walls[idx % pal.walls.length];
    const rHex = pal.roofs[idx % pal.roofs.length];
    const wallMat = lambert(wallHex);

    vb(0, 0.08, 0, w + 1.4, 0.16, d + 1.4, winter ? 0xcad8e4 : pal.meadowAlt);
    vb(0, h / 2, 0, w, h, d, wallHex);
    vb(0, h + 0.12, 0, w + 0.55, 0.30, d + 0.55, stoneHex);

    const slopeAng = 0.42;
    vb(0, h + 1.0, -1.85, w + 0.8, 0.28, 4.3, rHex, slopeAng);
    vb(0, h + 1.0, 1.85, w + 0.8, 0.28, 4.3, rHex, -slopeAng);
    vb(0, h + 1.88, 0, w + 0.85, 0.24, 0.42, rHex);
    if (winter) {
      vb(0, h + 1.18, -1.85, w + 0.5, 0.14, 4.1, snowCapHex, slopeAng);
      vb(0, h + 1.18, 1.85, w + 0.5, 0.14, 4.1, snowCapHex, -slopeAng);
    }
    for (const sx of [-1, 1]) {
      const gm = new T.Mesh(sharedGableGeo, wallMat);
      gm.rotation.y = Math.PI / 2;
      gm.position.set(x + sx * (w / 2 - 0.18), -0.34 + h + 0.15, z);
      outside.add(gm);
    }
    vb(2.2, h + 1.85, -1.2, 0.72, 1.8, 0.72, stoneHex);

    for (const ox of [-2.4, 0, 2.4]) {
      vb(ox, 1.25, d / 2 + 0.06, 1.45, 2.15, 0.16, darkRecessHex);
      vb(ox, 1.25, -d / 2 - 0.06, 1.2, 1.5, 0.14, winGlowCol, 0, 0, 0, true);
      if (h > 5.2) vb(ox, 3.85, d / 2 + 0.06, 1.15, 1.45, 0.14, winGlowCol, 0, 0, 0, true);
      vb(ox, 3.35, d / 2 + 0.08, 1.45, 0.16, 0.28, stoneHex);
    }
    for (const oz of [-1.7, 1.7]) {
      vb(w / 2 + 0.06, 1.8, oz, 0.14, 1.4, 1.15, winGlowCol, 0, 0, 0, true);
      if (h > 5.2) vb(w / 2 + 0.06, 4.1, oz, 0.14, 1.35, 1.1, winGlowCol, 0, 0, 0, true);
    }

    if (hasAwning) {
      vb(0, 2.48, d / 2 + 0.85, w - 0.6, 0.14, 1.65, hasAwning, 0.34);
      vb(0, 2.44, d / 2 + 1.05, w - 0.6, 0.10, 0.45, creamHex, 0.34);
    }
    if (hasCupola) {
      const cup = new T.Mesh(sharedCupCylGeo, wallMat);
      cup.position.set(x + w / 2 - 0.9, -0.34 + h + 1.05, z + d / 2 - 0.9);
      const cap = new T.Mesh(sharedCupCapGeo, winter ? snowCapMat : lambert(idx === 0 ? 0x458074 : pal.roofs[0]));
      cap.position.set(x + w / 2 - 0.9, -0.34 + h + 2.0, z + d / 2 - 0.9);
      outside.add(cup, cap);
    }
    if (hasPergola) vb(0, h + 2.1, 0, 4.8, 0.18, 3.6, woodHex);
  }

  medVilla(-49, -5, 0, null, true, false);
  medVilla(-60, -5, 1, null, false, false);
  medVilla(-71, -5, 2, null, false, true);
  medVilla(-82, -5, 3, null, false, false);
  medVilla(-49, 15, 1, 0xe89eb3, true, false);
  medVilla(-60, 15, 0, 0xd8a23d, false, false);
  medVilla(-71, 15, 3, null, false, true);
  medVilla(-82, 15, 2, 0xf2c94c, false, false);

  const t09b = makeBatchAdder(-56, -0.34, -36);
  t09b(0, 6.2, 0, 9.2, 12.4, 8.2, creamHex);
  t09b(0, 12.6, 0, 9.8, 0.48, 8.8, stoneHex);
  for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c++) {
    t09b(c * 2.5, 2.6 + r * 3.4, 4.14, 1.35, 1.9, 0.14, winGlowCol, 0, 0, 0, true);
  }
  const t09Dome = new T.Mesh(new T.SphereGeometry(2.6, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), domeTurqMat);
  t09Dome.position.set(-56, -0.34 + 12.8, -36);
  outside.add(t09Dome);

  const d05b = makeBatchAdder(-68, -0.34, -34);
  d05b(0, 7.6, 0, 7.4, 15.2, 7.4, stoneHex);
  d05b(0, 15.3, 0, 8.0, 0.45, 8.0, creamHex);
  for (let r = 0; r < 4; r++) for (let c = -1; c <= 1; c += 2) {
    d05b(c * 1.8, 2.8 + r * 3.2, 3.74, 1.2, 1.8, 0.14, winGlowCol, 0, 0, 0, true);
  }


  // ---- 10. AUTHENTIC MEDITERRANEAN VEGETATION ----
  function stonePine(x, z, k = 1) {
    // Signature umbrella Mediterranean stone pine (V0_start_leto.webp)
    rock(x - 0.35, base, z + 0.35, 1.55 * k, 0.16, 1.25 * k, winter ? 0xb4c6d4 : pal.hill);
    const trunk = new T.Mesh(new T.CylinderGeometry(0.18 * k, 0.28 * k, 3.6 * k, 6), woodMat);
    trunk.position.set(x, base + 1.8 * k, z);
    outside.add(trunk);
    // Flat wide parasol canopy clusters
    for (let i = 0; i < 4; i++) {
      const ox = i === 0 ? 0 : Math.cos(i * 2.1) * 1.1 * k;
      const oz = i === 0 ? 0 : Math.sin(i * 2.1) * 0.9 * k;
      const cy = base + (3.6 + (i === 0 ? 0.32 : 0)) * k;
      rock(x + ox, cy, z + oz, (i === 0 ? 2.45 : 1.75) * k, 0.68 * k, (i === 0 ? 2.1 : 1.55) * k, pal.pine[i % pal.pine.length], i);
    }
    if (winter) rock(x, base + 4.3 * k, z, 2.1 * k, 0.26 * k, 1.8 * k, 0xeaf2f8);
  }

  function cypress(x, z, h = 4.4) {
    add('box', x, base + 0.55, z, 0.32, 1.1, 0.32, 0x764f33);
    add('cone', x, base + 0.9 + h * 0.44, z, 0.68, h, 0.68, pick(pal.cypress));
    if (winter) add('cone', x, base + 0.9 + h * 0.78, z, 0.40, h * 0.36, 0.40, 0xeaf2f8);
  }

  function shrubCluster(x, z, k = 1) {
    rock(x, base + 0.22 * k, z, 1.1 * k, 0.48 * k, 0.9 * k, pick(pal.flowers), rand());
    rock(x + 0.75 * k, base + 0.16 * k, z + 0.45 * k, 0.72 * k, 0.36 * k, 0.68 * k, pick(pal.flowers), rand());
  }

  // East cape umbrella stone pines (matching V0_start_leto.webp)
  stonePine(36, -10, 1.05);
  stonePine(42, 4, 1.15);
  stonePine(39, 22, 0.95);
  stonePine(28, 36, 1.08);
  // South cliff headland umbrella pines
  stonePine(18, 41, 0.95);
  stonePine(-20, 39, 1.0);
  stonePine(-36, 37, 0.92);
  // Northern plateau & cove rim pines
  stonePine(34, -46, 1.05);
  stonePine(10, -45, 0.88);
  stonePine(-28, -28, 0.85);
  // Small grove on the NW green lawn edge
  stonePine(-60, -24, 0.9);
  stonePine(-74, -22, 1.0);

  // Slim Italian cypresses framing stadium perimeter, cobbled plaza & harbor path
  for (const [cx, cz, ch] of [
    [-33.5, -13.5, 4.6], [-33.5, 13.5, 4.4], [-25, -21, 4.8], [26, -18, 5.2],
    [34, -14, 4.9], [-20, 26, 4.5], [-13, 25, 4.2], [-34, -26, 4.3],
    [34, 18, 4.6], [-44, -22, 4.4],
  ]) cypress(cx, cz, ch);

  // Compact organic coastal shrubs near cliffs, pines & villa gardens (no oval ring of pebbles!)
  for (const [sx, sz, sk] of [
    [35, -6, 1.0], [41, 10, 1.1], [37, 25, 1.0], [22, 40, 0.95], [14, 43, 0.9],
    [-16, 42, 1.05], [-26, 39, 1.1], [-18, -24, 0.85], [10, -22, 0.85], [24, -21, 0.9],
    [-45, 22, 0.85], [-45, -12, 0.8], [-55, 22, 0.85], [-66, 22, 0.9],
    [32, -45, 0.95], [-26, -42, 0.9],
  ]) shrubCluster(sx, sz, sk);

  // ---- 11. Mediterranean Sailboats on the Eastern & South-Eastern Open Sea ----
  for (const [x, z] of [[56, -8], [64, 16], [52, 42], [72, -22]]) {
    box(x, -4.03, z, 1.67, 0.66, 4.8, 0xb05538);
    box(x, -3.66, z, 1.54, 0.16, 4.64, 0xfff1cd);
    box(x, -1.33, z, 0.11, 4.68, 0.11, 0x875630);
    add('roof', x, -1.6, z, 0.29, 4.26, 1.87, 0xffefd4, 0.38);
  }

  for (const [shape, items] of batches) {
    const geo = shape === 'box' || shape === 'light'
      ? unitBoxGeo
      : shape === 'roof'
        ? new T.ConeGeometry(1, 1, 4)
        : shape === 'cone'
          ? new T.ConeGeometry(1, 1, 8)
          : new T.IcosahedronGeometry(1, shape === 'rock' ? 1 : 0);
    const mat = shape === 'light'
      ? new T.MeshBasicMaterial({ toneMapped: false })
      : new T.MeshLambertMaterial({ flatShading: true });
    const mesh = new T.InstancedMesh(geo, mat, items.length);
    items.forEach(([matrix, c], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, c);
    });
    (shape === 'fan' ? fans : outside).add(mesh);
  }

  return { fans, net, outside };
}
