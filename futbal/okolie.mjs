// The mainland is west (-X), the town road north (-Z), the headland drops to the east (+X).
// Adapted for Etapa 5 to match painted 2K Mediterranean sprites (STD_L1-L5.webp) + 4 seasons.

const SEASONS = Object.freeze({
  jar: {
    sky: 0xb6e4fa,
    nightSky: 0x162950,
    fog: 0xb6e4fa,
    sea: 0x2292bf,
    nightSea: 0x0e3054,
    shallow: 0x52c8cf,
    nightShallow: 0x1b5878,
    foam: 0xd0f7eb,
    nightFoam: 0x5c8ea8,
    ripple: 0x8be0e6,
    grass: [0x4ca85a, 0x3a964f, 0x3e9b53, 0x50ad5e],
    meadow: 0x82b859,
    meadowAlt: 0x8fc05d,
    hill: 0x679e4e,
    cliffGrass: 0x76aa52,
    road: 0xe6d0a0,
    curb: 0xc2af8d,
    roofs: [0xbf5236, 0xc97636, 0xd4964c, 0xb04835],
    walls: [0xf7e8c4, 0xf0e4c8, 0xecb88d, 0xf4d8aa],
    leafSets: [
      [0x48914f, 0x67a84a, 0x9bc448, 0xb8d458],
      [0xe48eaa, 0xefaac0, 0xf6c3d3, 0xffd8e4],
    ],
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
    sea: 0x1f89b7,
    nightSea: 0x0e2f52,
    shallow: 0x47c0c7,
    nightShallow: 0x1b5878,
    foam: 0xbef0df,
    nightFoam: 0x598ba6,
    ripple: 0x81d8df,
    grass: [0x47975c, 0x348952, 0x378c55, 0x499b60],
    meadow: 0x83a957,
    meadowAlt: 0x8db25c,
    hill: 0x629655,
    cliffGrass: 0x709f54,
    road: 0xe4cc99,
    curb: 0xbca78a,
    roofs: [0xb94a30, 0xc87434, 0xd49446, 0xa84331],
    walls: [0xf7e3b6, 0xefe3c3, 0xe8b082, 0xf2d3a0],
    leafSets: [
      [0x428354, 0x639947, 0x98b740, 0xb5c952],
      [0xd87c96, 0xea98aa, 0xf1b0bf, 0xffc6d1],
    ],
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
    sea: 0x226d8a,
    nightSea: 0x0d2945,
    shallow: 0x479ca6,
    nightShallow: 0x194d66,
    foam: 0xc9e2dc,
    nightFoam: 0x537c8d,
    ripple: 0x7cbcc4,
    grass: [0x4a9352, 0x388249, 0x3d874d, 0x4e9756],
    meadow: 0x9c9b52,
    meadowAlt: 0xa6a054,
    hill: 0x7e8046,
    cliffGrass: 0x8b8e4b,
    road: 0xd9bf8d,
    curb: 0xb19a78,
    roofs: [0xa9422c, 0xbd652a, 0xc78137, 0x983b28],
    walls: [0xf1d9ae, 0xe8d8b6, 0xdfa779, 0xe7c694],
    leafSets: [
      [0xc9692d, 0xde8e32, 0xebb03d, 0xb34929],
      [0xd4a438, 0xbe522c, 0xe57c33, 0x8f6835],
    ],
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
    sea: 0x206088,
    nightSea: 0x0b2542,
    shallow: 0x4d9ab8,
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
    road: 0xd5dce2,
    curb: 0xaab6c2,
    roofs: [0xdde6ee, 0xc8d7e4, 0xe6edf4, 0xbfd0de],
    walls: [0xeef2f5, 0xe4e9ee, 0xdae0e6, 0xebe6de],
    leafSets: [
      [0x395f5e, 0x4a7370, 0xcadbe6, 0xe2edf4],
      [0xb8cad8, 0xd4e2ec, 0xe6f0f7, 0x9fb3c4],
    ],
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

  const lambert = (c, extra = {}) => new T.MeshLambertMaterial({ color: c, flatShading: true, ...extra });
  const basic = (c, extra = {}) => new T.MeshBasicMaterial({ color: c, ...extra });
  const goldMat = new T.MeshStandardMaterial({
    color: winter ? 0xdec47c : 0xe4b94d,
    metalness: 0.72,
    roughness: 0.28,
  });
  const stoneMat = lambert(winter ? 0xd9e0e7 : season === 'jesen' ? 0xdec094 : 0xe8d4aa);
  const stoneDarkMat = lambert(winter ? 0xb4c0cc : 0xc2ab82);
  const creamMat = lambert(winter ? 0xeaf1f7 : pal.glShell);
  const roofTileMat = lambert(winter ? 0xe0e8f0 : pal.roofs[0]);
  const woodMat = lambert(winter ? 0x7c6a5d : 0x865436);
  const poleMat = lambert(0x47555e);
  const lampGlowMat = basic(color(0xf4f0dc, 0xffe9b0), { toneMapped: n > 0 ? false : true });
  const darkRecessMat = lambert(0x28323a);
  const cypressMatA = lambert(pal.cypress[0]);
  const cypressMatB = lambert(pal.cypress[1]);
  const snowCapMat = lambert(0xeef4fa);

  function addBox(parent, x, y, z, w, h, d, mat, rx = 0, ry = 0, rz = 0) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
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
    const pennant = new T.Mesh(
      new T.ShapeGeometry(s),
      lambert(hex, { side: T.DoubleSide })
    );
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

    // Side piers & recessed dark arch opening
    addBox(g, -2.55, 2.35, 0, 2.2, 4.7, 2.1, stoneMat);
    addBox(g, 2.55, 2.35, 0, 2.2, 4.7, 2.1, stoneMat);
    addBox(g, 0, 4.15, 0, 3.3, 1.35, 2.0, stoneMat);
    addBox(g, 0, 1.85, -0.1, 2.9, 3.7, 1.4, darkRecessMat);
    const archTop = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 1.42, 16, 1, false, 0, Math.PI), darkRecessMat);
    archTop.rotation.z = Math.PI / 2;
    archTop.rotation.y = Math.PI / 2;
    archTop.position.set(0, 3.6, -0.1);
    g.add(archTop);

    // Pilasters & bases
    for (const px of [-3.3, -1.65, 1.65, 3.3]) {
      addBox(g, px, 2.25, 1.05, 0.48, 4.5, 0.34, creamMat);
      addBox(g, px, 0.28, 1.08, 0.66, 0.56, 0.46, stoneDarkMat);
      addBox(g, px, 4.48, 1.08, 0.68, 0.34, 0.46, goldMat);
    }

    // Entablature & pediment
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

    // Sloped terracotta / snow roof over pediment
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

    // Golden twin trim rails running along top crest
    const goldTop = new T.CatmullRomCurve3(outerPts.map((pt, i) => new T.Vector3(pt.x, pt.y + (i === 0 || i === 4 ? 0.35 : 0.60), pt.z)));
    parent.add(new T.Mesh(new T.TubeGeometry(goldTop, 40, 0.14, 6, false), goldMat));

    // Truss web struts connecting inner chord and main cream arch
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

    // Sturdy sandstone buttresses anchoring both ends into the plaza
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

  // ---- Build Level-Specific 2K Mediterranean Architecture ----
  addCornerFlags(arena);

  if (level === 1) {
    // Rustic wooden benches & Mediterranean split-rail accents framing the meadow pitch (STD_L1.webp).
    for (const [bx, bz, bw] of [[-7.2, -13.0, 3.4], [7.2, -13.0, 3.4]]) {
      addBox(arena, bx, 0.48, bz, bw, 0.16, 0.72, woodMat);
      addBox(arena, bx - bw * 0.38, 0.22, bz, 0.22, 0.44, 0.66, woodMat);
      addBox(arena, bx + bw * 0.38, 0.22, bz, 0.22, 0.44, 0.66, woodMat);
    }
    // Small north wooden supporter stand echo
    for (let r = 0; r < 3; r++) {
      addBox(arena, 0, 0.36 + r * 0.44, -12.9 - r * 0.66, 8.2, 0.22, 0.56, woodMat);
    }
    for (const sx of [-3.9, 0, 3.9]) {
      addBox(arena, sx, 0.72, -13.6, 0.24, 1.6, 1.9, woodMat);
    }
    // Timber fence posts along west edge
    for (let i = -2; i <= 2; i++) {
      addBox(arena, -22.2, 0.55, i * 4.2, 0.22, 1.1, 0.22, woodMat);
    }
    addBox(arena, -22.2, 0.78, 0, 0.10, 0.12, 17.0, woodMat);
    addBox(arena, -22.2, 0.42, 0, 0.10, 0.12, 17.0, woodMat);
  } else if (level === 2) {
    // STD_L2: 4 corner floodlights, festive bunting garlands, terracotta stall roofs & sandstone pillars.
    const poles = [[-22.6, -13.4], [22.6, -13.4], [-22.6, 15.8], [22.6, 15.8]];
    for (const [fx, fz] of poles) addFloodlightTower(arena, fx, fz, 7.6, 3, 2, 0, 0);
    addBunting(arena, [-22.6, 5.2, -13.4], [-7.5, 4.6, -14.8], 10);
    addBunting(arena, [7.5, 4.6, -14.8], [22.6, 5.2, -13.4], 10);
    addBunting(arena, [-22.6, 4.8, 15.8], [-5.0, 4.0, 16.4], 10);
    addBunting(arena, [5.0, 4.0, 16.4], [22.6, 4.8, 15.8], 10);
    // Warm sandstone gate pillars on west road approach
    for (const sz of [-2.8, 2.8]) {
      addBox(arena, -25.4, 1.35, sz, 1.1, 2.7, 1.1, stoneMat);
      addBox(arena, -25.4, 2.82, sz, 1.32, 0.28, 1.32, roofTileMat);
    }
    // Grounded timber cover & tiered benches over the north stand echo (STD_L2.webp)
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
    // STD_L3: 4 tall floodlights, NE scoreboard, cream shade sails + rim flags, cypresses.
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
    // Sandstone entrance caps flanking west & south gates
    for (const sz of [-3.4, 3.4]) {
      addBox(arena, -27.2, 1.85, sz, 1.2, 3.7, 1.2, stoneMat);
      addBox(arena, -27.2, 3.85, sz, 0.9, 0.55, 0.9, goldMat);
    }
  } else if (level === 4) {
    // STD_L4: monumental sandstone arched gates (south facing intro + west road), big NE LED scoreboard, 4 tall masts, flags, cypress courtyard.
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
    // STD_L5: Dual sweeping cream-and-gold arches outside the pitch, golden scalloped cornice,
    // grand south triumphal entrance with golden champion trophy, NE LED scoreboard, 4 floodlights, cypress parterre.
    addSweepingArch(arena, -10.5, -19.2, 12.2, 29.2);
    addSweepingArch(arena, 10.5, 20.4, 11.8, 29.2);

    // Golden scalloped cornice rim hugging the measured areal-l5.glb shell ridge (rx=28.5, rz=18.2, p=2.85)
    const rimPts = [];
    const rimSegs = 64;
    for (let i = 0; i <= rimSegs; i++) {
      const a = (i / rimSegs) * Math.PI * 2;
      const [rx, rz] = superellipsePoint(a, 28.5, 18.2, 2.85);
      rimPts.push(new T.Vector3(rx, 6.72 + Math.abs(Math.sin(a * 16)) * 0.14, rz));
    }
    const rimCurve = new T.CatmullRomCurve3(rimPts, true);
    arena.add(new T.Mesh(new T.TubeGeometry(rimCurve, 96, 0.20, 6, true), winter ? snowCapMat : goldMat));

    // Outer lower golden trim echoing STD_L5.webp scalloped eaves
    const eavePts = [];
    for (let i = 0; i <= rimSegs; i++) {
      const a = (i / rimSegs) * Math.PI * 2;
      const [rx, rz] = superellipsePoint(a, 30.1, 19.7, 2.95);
      eavePts.push(new T.Vector3(rx, 6.18, rz));
    }
    const eaveCurve = new T.CatmullRomCurve3(eavePts, true);
    arena.add(new T.Mesh(new T.TubeGeometry(eaveCurve, 96, 0.16, 6, true), goldMat));

    // 14 Mediterranean flags crowning the oval ridge
    const flagCols = [0xc94932, 0x2b89b0, 0xf0be42, 0x3b8f60];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.22;
      const [fx, fz] = superellipsePoint(a, 28.5, 18.2, 2.85);
      addRimFlag(arena, fx, 6.72, fz, flagCols[i % flagCols.length], 2.9, -a + 0.3);
    }

    // Grand south triumphal pediment entrance (facing intro camera) with golden champion trophy
    addTriumphalGate(arena, 0, 21.8, 0, 1.12, true);
    // Matching west road-facing pediment entrance
    addTriumphalGate(arena, -32.2, 0, -Math.PI / 2, 0.90, false);

    // 4 tall corner stadium floodlight masts (well outside overview pitch)
    const masts = [[-29.2, -16.8], [31.0, -14.8], [-29.2, 19.4], [29.2, 19.4]];
    for (const [fx, fz] of masts) addFloodlightTower(arena, fx, fz, 13.0, 5, 3, 0, 0);

    // NE LED Scoreboard angled toward the intro camera
    addScoreboard(arena, 21.0, -19.8, -0.38, 9.0, 4.0, 4.8);

    // Manicured cypress parterre ringing the south & flank terraces
    for (const [cx, cz, ch] of [
      [-9.2, 23.0, 5.4], [9.2, 23.0, 5.4], [-17.6, 22.0, 4.8], [17.6, 22.0, 4.8],
      [-26.2, 17.6, 4.9], [26.2, 17.6, 4.9], [-32.4, -7.2, 5.0], [-32.4, 7.2, 5.0],
      [32.0, -7.5, 4.7], [32.0, 7.5, 4.7],
    ]) addStadiumCypress(arena, cx, cz, ch);
  }

  // ---- Instanced World: Fans, Coastline, B1 Town, Chapel & Seasonal Foliage ----
  const batches = new Map(), tmp = new T.Object3D();
  function add(shape, x, y, z, w, h, b, c, rot = 0) {
    if (!batches.has(shape)) batches.set(shape, []);
    tmp.position.set(x, y, z);
    tmp.rotation.set(0, rot, 0);
    tmp.scale.set(w, h, b);
    tmp.updateMatrix();
    batches.get(shape).push([tmp.matrix.clone(), new T.Color(c)]);
  }

  const fan = (x, y, z) => {
    const shirt = pick([0x1465b0, 0xffb835, 0xe45337, 0x2888ad, 0x275163, 0xfff0d7, 0xf57b49, 0x60ab7d]);
    const k = 0.88 + rand() * 0.19;
    add('fan', x, y + 0.29 * k, z, 0.234, 0.32 * k, 0.24, shirt);
    add('fan', x, y + 0.65 * k, z, 0.18, 0.19 * k, 0.18, pick([0xdda67b, 0x9d6841, 0x734131, 0xeeb990]));
    add('fan', x, y + 0.76 * k, z, 0.185, 0.115, 0.182, pick([0x382a27, 0x743f18, 0x332220, 0x2b2627, 0xe7b45a, shirt]));
  };

  if (level === 5) {
    // Sample the top of each tread, leaving the access aisles clear.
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

  const box = (...a) => add('box', ...a), rock = (...a) => add('rock', ...a);
  const base = -0.32;

  // Sea & irregular limestone shoreline
  box(0, -4.55, 0, 560, 0.32, 540, color(pal.sea, pal.nightSea));
  box(-100, -2.61, 0, 227, 4.54, 390, pal.meadow);
  for (let i = -24; i <= 24; i++) {
    const z = i * 4;
    const edge = 36 + 2.6 * Math.cos(0.11 * z) + 1.5 * Math.sin(0.28 * z) - Math.max(0, Math.abs(z) - 28) * 0.27;
    box(edge - 17, -2.69, z, 34, 4.65, 4.02, pal.meadowAlt);
    rock(edge + 0.7, -4.38, z, 5 + rand() * 2, 0.36, 5, color(pal.shallow, pal.nightShallow));
    for (let j = 0; j < 4; j++) {
      const x = edge - 1.1 + rand() * 1.8;
      rock(x, -2.9, z + j - 1.5, 2.1 + rand(), 2.45 + rand() * 0.47, 2.45, pick([0xd4bb92, 0xb7a58d, 0xe5cc9d, 0x928e84]), rand());
      rock(x - 0.8, -0.52, z + j - 1.5, 2, 0.52, 1.9, winter ? pick([0xd8e4ee, 0xe6eff6, 0xb8cad8]) : pick([pal.cliffGrass, pal.meadow, pal.hill]), rand());
      rock(x + 3.1, -4.08, z + j - 1.5, 0.9, 0.09, 1.25, color(pal.foam, pal.nightFoam), rand());
    }
  }
  for (let i = 0; i < 190; i++) {
    rock(42 + rand() * 50, -4.34, rand() * 140 - 70, rand() * 1.7 + 0.3, 0.07, 0.17, color(pal.ripple, 0x3b7192));
  }

  function segment(x, z, u, v, width, y, paint) {
    box((x + u) / 2, y, (z + v) / 2, Math.hypot(u - x, v - z) + 0.19, 0.08, width, paint, -Math.atan2(v - z, u - x));
  }
  for (const [w, y, c] of [[5.3, -0.29, pal.road], [3.3, -0.235, pal.curb]]) {
    segment(-100, -25, -30, -25, w, y, c);
    segment(-30, -25, 19, -37, w, y, c);
    segment(-36, -25, -36, 38, w, y, c);
    segment(-36, 32, 14, 32, w, y, c);
    segment(-54, -25, -54, 56, w, y, c);
    segment(-78, 30, -36, 30, w, y, c);
    segment(-72, -8, -54, -8, w, y, c);
    segment(-54, 50, 12, 50, w, y, c);
  }
  segment(0, 18, 0, 31, 4.1, -0.28, pal.road);

  function tree(x, z, k = 1) {
    rock(x - 0.52, base, z + 0.5, k * 1.65, 0.18, k * 1.17, winter ? 0xb4c6d4 : pal.hill);
    box(x, base + 1 * k, z, 0.35 * k, 2.4 * k, 0.36 * k, winter ? 0x6b584d : 0x885735);
    const leaf = rand() < pal.blossomChance ? pal.leafSets[1] : pal.leafSets[0];
    for (let i = 0; i < 4; i++) {
      rock(x + 0.66 * k * Math.sin(2 * i), base + (1.77 + i * 0.38) * k, z + 0.5 * k * Math.cos(2 * i), 1.23 * k, 1.06 * k, 1.16 * k, leaf[i], i);
    }
  }

  function cypress(x, z, h = 4.4) {
    add('box', x, base + 0.55, z, 0.32, 1.1, 0.32, 0x764f33);
    add('cone', x, base + 0.9 + h * 0.44, z, 0.68, h, 0.68, pick(pal.cypress));
    if (winter) add('cone', x, base + 0.9 + h * 0.78, z, 0.40, h * 0.36, 0.40, 0xeaf2f8);
  }

  // Painted B1 Mediterranean coastal houses (zero purple roofs!)
  function house(x, z, i) {
    const h = 3.6 + 1.6 * (i % 2), c = pal.roofs[i % pal.roofs.length];
    box(x - 0.8, base, z + 0.3, 6.6, 0.15, 5.4, winter ? 0xcad8e4 : pal.meadowAlt);
    box(x, h / 2 + base, z, 5.3, h, 4.6, pick(pal.walls));
    box(x, h - 0.41, z, 5.85, 0.32, 5.06, winter ? 0xedf3f8 : 0xffedc4);
    add('roof', x, h + 0.63, z, 4.26, 2, 3.8, c, Math.PI / 4);
    box(x + 1.62, h + 0.83, z - 0.32, 0.6, 1.75, 0.71, winter ? 0xd9e1e8 : 0xeac498);
    box(x, 0.66, z + 2.31, 0.86, 1.94, 0.18, 0x763e36);
    for (const side of [-1, 1]) for (const offset of [-1.12, 1.12]) {
      add('light', x + side * 2.675, 1.38, z + offset, 0.12, 1.3, 0.96, color(0x37657a, 0xffcb69));
      box(x + side * 2.705, 0.68, z + offset, 0.23, 0.15, 1.18, 0xfff4c9);
    }
    for (let j = -1; j <= 1; j++) for (let l = 0; l <= i % 2; l++) {
      if (j === 0 && !l) continue;
      add('light', x + j * 1.67, 1.14 + 1.94 * l, z + 2.35, 0.86, 1.17, 0.13, color(0x37657a, 0xffcb69));
      box(x + j * 1.67, 0.51 + 1.94 * l, z + 2.36, 1.17, 0.19, 0.3, 0xfff4c9);
    }
  }

  for (let i = 0; i < 10; i++) {
    const x = 17 - 8 * i, z = -43 + Math.min(i * 2, 11);
    house(x, z, i);
    if (i % 3 === 1) cypress(x - 4.1, z + 1.2, 4.8);
    else tree(x - 4, z + 1, 0.9);
    if (i > 0) {
      house(x, 39, i + 1);
      if (i % 3 === 0) cypress(x - 3.1, 35.0, 4.4);
      else tree(x - 3, 35, 0.85);
    }
    if (i < 6) {
      house(-45, -19 + i * 8, i);
      if (i % 2 === 0) cypress(-41, -17 + i * 8, 4.5);
      else tree(-41, -17 + i * 8);
      segment(-42, -19 + i * 8, -37, -19 + i * 8, 1.55, -0.26, pal.road);
      segment(-48, -19 + i * 8, -53, -19 + i * 8, 1.35, -0.26, pal.curb);
    }
    if (i < 5) {
      house(-62, -3 + i * 7, i + 3);
      tree(-59, i * 7, 0.95);
      if (i < 4) {
        house(-62, -36 + i * 8, i);
        tree(-57, -37 + i * 8);
      }
      rock(-73, -1.7, -23 + 11 * i, 9, 6, 9, pal.hill);
    }
    segment(x, z + 2, x, z + 6.2, 1.5, -0.285, pal.road);
    if (i > 0) segment(x, 36.8, x, 33, 1.5, -0.285, pal.road);
    if (Math.hypot(x + 37, (z - 12) + 40.5) >= 11) {
      rock(x, -1.7, z - 12, 9, 4 + rand() * 5, 10, pal.hill);
    }
  }

  // Iconic turquoise-domed island chapel & belfry on the NW hillside behind the town (matches 2K island landmark).
  const chapel = new T.Group();
  chapel.name = 'island_chapel';
  chapel.position.set(-37, 0.2, -40.5);
  chapel.scale.setScalar(0.72);
  const chapelStone = lambert(winter ? 0xeaf0f6 : 0xf7ecd3);
  const chapelRoof = lambert(winter ? 0xdde7ef : pal.roofs[0]);
  const domeMat = new T.MeshStandardMaterial({
    color: winter ? 0x5ea6b2 : 0x2692a2,
    roughness: 0.42,
    metalness: 0.12,
  });
  addBox(chapel, 0, 0.8, 0, 12.5, 2.2, 9.2, stoneDarkMat); // terrace plinth
  addBox(chapel, 0, 4.1, 0, 8.8, 4.8, 6.2, chapelStone); // nave
  addBox(chapel, 0, 6.65, 0, 9.3, 0.4, 6.7, stoneMat);
  // Pitched nave roof
  addBox(chapel, 0, 7.6, -1.55, 9.2, 0.28, 3.8, chapelRoof, 0.48, 0, 0);
  addBox(chapel, 0, 7.6, 1.55, 9.2, 0.28, 3.8, chapelRoof, -0.48, 0, 0);
  // Bell tower
  addBox(chapel, -2.5, 7.2, -0.4, 3.2, 10.6, 3.2, chapelStone);
  addBox(chapel, -2.5, 12.6, -0.4, 3.6, 0.45, 3.6, stoneMat);
  // Glowing belfry arched windows
  const winGlow = basic(color(0x375d6e, 0xffd170), { toneMapped: n > 0 ? false : true });
  addBox(chapel, -2.5, 10.6, 1.24, 1.15, 1.75, 0.12, winGlow);
  addBox(chapel, -0.86, 10.6, -0.4, 0.12, 1.75, 1.15, winGlow);
  addBox(chapel, 1.8, 4.0, 3.15, 1.6, 2.6, 0.14, winGlow);
  // Turquoise dome & golden spire cross
  const dome = new T.Mesh(new T.SphereGeometry(2.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), domeMat);
  dome.position.set(1.6, 6.85, 0);
  chapel.add(dome);
  const bellCap = new T.Mesh(new T.ConeGeometry(2.15, 2.6, 8), domeMat);
  bellCap.position.set(-2.5, 14.0, -0.4);
  chapel.add(bellCap);
  const crossV = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 1.5, 6), goldMat);
  crossV.position.set(-2.5, 15.8, -0.4);
  const crossH = new T.Mesh(new T.BoxGeometry(0.85, 0.14, 0.14), goldMat);
  crossH.position.set(-2.5, 15.95, -0.4);
  chapel.add(crossV, crossH);
  // Cypress guards around chapel terrace
  for (const [cx, cz] of [[-5.2, 3.4], [5.4, 3.4], [-5.2, -3.4], [5.4, -3.4]]) {
    const t = new T.Mesh(new T.ConeGeometry(0.75, 5.2, 8), cypressMatA);
    t.position.set(cx, 4.4, cz);
    chapel.add(t);
  }
  outside.add(chapel);

  for (let i = -4; i <= 4; i++) {
    if (i % 2 === 0) cypress(i * 6, -21.5 - Math.max(0, i) * 1.3, 4.1 + rand() * 0.8);
    else tree(i * 6, -21 - Math.max(0, i) * 1.3, 0.73 + rand() * 0.5);
    if (i) tree(i * 6, 27.2, 0.82 + rand() * 0.38);
    if (Math.abs(i) < 4) tree(-32.8, i * 6, 0.83 + rand() * 0.47);
  }

  for (let i = 0; i < 75; i++) {
    const a = rand() * Math.PI * 2;
    rock(Math.cos(a) * 33, -0.12, Math.sin(a) * 24, 0.76, 0.42, 0.64, pick(pal.flowers));
  }

  for (let i = 0; i < 36; i++) {
    const a = 2 * Math.PI * i / 36, x = 34.3 * Math.cos(a), z = 25.3 * Math.sin(a);
    if (Math.abs(x) < 4 || Math.abs(z) > 23 || x < -32) continue;
    box(x, 0.71, z, 0.117, 2.1, 0.117, 0x354854);
    add('light', x, 1.89, z, 0.41, 0.53, 0.41, color(0xfaf1d9, 0xffdc7c));
    box(x, 2.22, z, 0.52, 0.13, 0.52, 0x314558);
  }

  for (let i = 0; i < 90; i++) {
    const x = -76 + rand() * 108, z = pick([-1, 1]) * (44 + rand() * 22);
    if (Math.abs(z - 50) < 3) continue;
    if (Math.hypot(x + 37, z + 40.5) < 11) continue; // keep chapel terrace clear
    rock(x, -0.56, z, 3 + rand() * 3, 0.58 + rand() * 0.31, 2, winter ? 0xc8d8e4 : pal.meadow);
    if (i % 3 === 0) tree(x, z, 0.87);
  }

  // Painted Mediterranean sailboats on the eastern sea
  for (const [x, z] of [[53, -7], [61, 18], [76, -16], [46, 42]]) {
    box(x, -4.03, z, 1.67, 0.66, 4.8, 0xb05538);
    box(x, -3.66, z, 1.54, 0.16, 4.64, 0xfff1cd);
    box(x, -1.33, z, 0.11, 4.68, 0.11, 0x875630);
    add('roof', x, -1.6, z, 0.29, 4.26, 1.87, 0xffefd4, 0.38);
  }

  for (const [shape, items] of batches) {
    const geo = shape === 'box' || shape === 'light'
      ? new T.BoxGeometry()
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
