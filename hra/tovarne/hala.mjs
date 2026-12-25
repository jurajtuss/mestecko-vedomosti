// Fixed Mediterranean 3D factory architecture strictly outside all 40 editable tiles (x ∈ [-4,4], z ∈ [-2.5,2.5]).
export function hall({ T, base, id, level = 5, season = "leto", box, orb, cyl, mesh, geometry, rod, group, brass, cream, iron, product }) {
  const tier = level <= 2 ? 1 : level <= 4 ? 2 : 3;
  const isWinter = season === "zima", isAutumn = season === "jesen", isSpring = season === "jar";
  const terracotta = 0xc35331, terracottaLt = 0xda7446, terracottaDk = 0x993d24;
  const ivory = 0xfdf0d0, stone = 0xd6bfa0, stoneDk = 0xb59b78, wood = 0x8e5630;
  const navy = 0x1e4c58, slateBlue = 0x52829c, skyBlue = 0x62a0b4, mint = 0x4f968b;
  const rose = 0xd95668, roseLt = 0xee8594, honey = 0xe8b664, brick = 0xc8744a;
  const accent = { F1: 0xb64b2e, F2: 0xc2486c, F3: 0x147b71, F4: 0x265c8c }[id];

  // Dedicated reusable materials (disposed in dispose()).
  const glass = new T.MeshBasicMaterial();
  const lamp = new T.MeshBasicMaterial();
  const copper = new T.MeshStandardMaterial({ color: 0xd0783c, metalness: 0.42, roughness: 0.36 });
  const gold = new T.MeshStandardMaterial({ color: 0xe6b54c, metalness: 0.45, roughness: 0.34 });
  const domeGlass = new T.MeshStandardMaterial({
    color: 0x42a8a4, roughness: 0.22, metalness: 0.16, transparent: true, opacity: 0.87,
    emissive: new T.Color(0x165e62), emissiveIntensity: 0.16,
  });
  const cyanGlow = new T.MeshBasicMaterial({ color: 0x76efff });
  const allMats = [glass, lamp, copper, gold, domeGlass, cyanGlow];

  const leaf = geometry("leaf", () => new T.IcosahedronGeometry(0.5, 0));
  const arch = geometry("arch", () => {
    const s = new T.Shape();
    s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 0.62); s.absellipse(0, 0.62, 0.5, 0.38, 0, Math.PI, false);
    return new T.ShapeGeometry(s, 10);
  });
  const domeGeo = geometry("dome", () => new T.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const spireGeo = geometry("spire", () => new T.ConeGeometry(1, 1, 14));
  const vaultGeo = geometry("vault", () => new T.CylinderGeometry(1, 1, 1, 18, 1, false, 0, Math.PI));
  const cubeGeo = geometry("cube", () => new T.BoxGeometry(1, 1, 1));
  const tubeGeo = geometry("tube", () => new T.CylinderGeometry(0.5, 0.5, 1, 16));
  const ballGeo = geometry("ball", () => new T.SphereGeometry(0.5, 14, 10));
  const starGeo = geometry("star5", () => {
    const sh = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.56 : 0.24;
      const a = i * Math.PI / 5 + Math.PI / 2;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) sh.moveTo(px, py); else sh.lineTo(px, py);
    }
    sh.closePath();
    return new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false });
  });

  function special(parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    parent.add(m); return m;
  }
  function specialRod(parent, mat, a, b, r = 0.05) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), v = to.clone().sub(from);
    const m = special(parent, tubeGeo, mat, 0, 0, 0, r * 2, v.length(), r * 2);
    m.position.copy(from).lerp(to, 0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
    return m;
  }

  // Seasonal courtyard vegetation palette
  const hedgeCols = isWinter ? [0xdce6ee, 0x4d6b66]
    : isAutumn ? [0xb56d2a, 0xd19434]
      : isSpring ? [0x4c9342, 0x7cb548]
        : [0x3d7c3f, 0x739c3b];
  const flowerCols = isWinter ? [0xf2f7fc, 0xd6e6f2, 0xe8eff5]
    : isAutumn ? [0xe87c2c, 0xf2b844, 0xc44830]
      : isSpring ? [0xf7a8c4, 0xfff4d6, 0xef7aa2]
        : [0xf57e2c, 0xfff2a6, 0xe63f5b];
  const cypressCols = isWinter ? [0x3d5c58, 0x516e68, 0xe6eef4]
    : isAutumn ? [0x615e32, 0x8f662b, 0xb88635]
      : [0x286344, 0x417d40, 0x79a440];

  // Shared helper: warm striped Mediterranean awning over an opening/bay
  function awning(x, y, z, w, colA, colB, n = 6, depth = 0.54) {
    const g = group(base, x, y, z);
    g.rotation.x = 0.42;
    const sw = w / n;
    for (let i = 0; i < n; i++) {
      box(g, i % 2 ? colB : colA, -w / 2 + (i + 0.5) * sw, 0, depth * 0.5, sw + 0.004, 0.06, depth);
      box(g, i % 2 ? colB : colA, -w / 2 + (i + 0.5) * sw, -0.055, depth, sw + 0.004, 0.11, 0.05);
    }
  }

  // Shared helper: golden clock medallion on central gable with stone pediment backing
  function clockFace(x, y, z, r = 0.36) {
    mesh(base, arch, ivory, x, y - r * 1.15, z - 0.08, r * 3.15, r * 2.55, 1);
    box(base, ivory, x, y - r * 0.45, z - 0.14, r * 2.9, r * 1.55, 0.22);
    special(base, tubeGeo, gold, x, y, z, r * 2.28, 0.11, r * 2.28).rotation.x = Math.PI / 2;
    cyl(base, 0xfff8e6, x, y, z + 0.04, r * 1.9, 0.07).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      box(base, navy, x + Math.sin(a) * r * 0.72, y + Math.cos(a) * r * 0.72, z + 0.085, 0.035, 0.075, 0.02).rotation.z = -a;
    }
    box(base, navy, x, y + r * 0.24, z + 0.095, 0.034, r * 0.52, 0.025);
    box(base, accent, x + r * 0.17, y - r * 0.02, z + 0.1, r * 0.38, 0.03, 0.025).rotation.z = -0.18;
    special(base, ballGeo, gold, x, y, z + 0.105, 0.07, 0.07, 0.05);
  }

  // Shared helper: colorful curved bunting pennants between two points
  function bunting(a, b, n = 7, sag = 0.34, cols = [rose, 0xffd046, skyBlue, 0x6ac47e]) {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t);
      const z = a[2] + (b[2] - a[2]) * t;
      if (i < n) {
        const t2 = (i + 1) / n;
        const x2 = a[0] + (b[0] - a[0]) * t2;
        const y2 = a[1] + (b[1] - a[1]) * t2 - sag * 4 * t2 * (1 - t2);
        const z2 = a[2] + (b[2] - a[2]) * t2;
        rod(base, ivory, [x, y, z], [x2, y2, z2], 0.014);
        const flag = mesh(base, spireGeo, cols[i % cols.length], (x + x2) / 2, (y + y2) / 2 - 0.11, (z + z2) / 2, 0.12, 0.22, 0.035);
        flag.rotation.z = Math.PI;
      }
    }
  }

  // Shared helper: arched window with stone frame, sill, mullions & optional flower box
  function archedWindow(x, y, z, w = 1.24, h = 1.18, frameCol = ivory, trimCol = navy, flowers = false) {
    for (const [ww, hh, dz, col] of [[w + 0.14, h + 0.1, 0, frameCol], [w, h, 0.018, trimCol], [w - 0.12, h - 0.1, 0.034, trimCol]]) {
      const o = mesh(base, arch, col, x, y, z + dz, ww, hh, 1);
      if (dz > 0.03) o.material = glass;
    }
    for (const dx of [-w * 0.16, w * 0.16]) box(base, trimCol, x + dx, y + h * 0.45, z + 0.044, 0.042, h * 0.86, 0.03);
    box(base, trimCol, x, y + h * 0.56, z + 0.05, w * 0.9, 0.048, 0.034);
    box(base, ivory, x, y - 0.01, z + 0.06, w + 0.24, 0.1, 0.18);
    if (flowers) {
      box(base, terracottaDk, x, y - 0.09, z + 0.15, w * 0.82, 0.14, 0.18);
      for (let i = -2; i <= 2; i++) {
        mesh(base, leaf, hedgeCols[Math.abs(i) % 2], x + i * 0.18, y + 0.02, z + 0.16, 0.22, 0.16, 0.18);
        mesh(base, leaf, flowerCols[(i + 4) % 3], x + i * 0.17, y + 0.08, z + 0.2, 0.1, 0.1, 0.1);
      }
    }
  }

  // Shared helper: warm travertine stone parapet / balustrade
  function parapet(x0, x1, y, z, col = ivory) {
    box(base, col, (x0 + x1) / 2, y + 0.18, z, x1 - x0, 0.065, 0.14);
    box(base, stone, (x0 + x1) / 2, y, z, x1 - x0, 0.055, 0.12);
    const span = x1 - x0, n = Math.max(2, Math.round(span / 0.28));
    for (let i = 0; i <= n; i++) {
      box(base, col, x0 + span * i / n, y + 0.09, z, 0.065, 0.16, 0.065);
    }
  }

  // Shared helper: chimney with brick/stone body & flared cap
  function chimney(x, yBase, z, h, r = 0.22, bodyCol = terracotta, capMat = copper) {
    cyl(base, bodyCol, x, yBase + h / 2, z, r * 2, h);
    special(base, tubeGeo, capMat, x, yBase + h * 0.72, z, r * 2.18, 0.08, r * 2.18);
    special(base, tubeGeo, capMat, x, yBase + h - 0.04, z, r * 2.38, 0.12, r * 2.38);
    cyl(base, 0x4b3532, x, yBase + h + 0.03, z, r * 1.48, 0.05);
  }

  // Shared helper: Italian cypress in terracotta planter
  function cypressPlanter(x, z, h = 1.65) {
    cyl(base, terracotta, x, 0.13, z, 0.6, 0.44);
    cyl(base, 0xf2b578, x, 0.33, z, 0.68, 0.09);
    for (let j = 0; j < 4; j++) {
      const a = 0.78 - 0.14 * j;
      mesh(base, leaf, cypressCols[Math.min(cypressCols.length - 1, j)], x, 0.56 + j * h * 0.21, z, a, h * 0.36, a);
    }
  }

  // Shared helper: terracotta flower pot
  function flowerPot(x, z) {
    box(base, terracotta, x, 0.13, z, 0.56, 0.42, 0.54);
    box(base, 0xf2be82, x, 0.35, z, 0.62, 0.06, 0.6);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.35, xx = x + 0.24 * Math.cos(a), zz = z + 0.22 * Math.sin(a);
      mesh(base, leaf, hedgeCols[i % 2], xx, 0.42, zz, 0.3, 0.28, 0.29);
      mesh(base, leaf, flowerCols[i % 3], xx, 0.54, zz, 0.14, 0.15, 0.14);
    }
  }

  // Shared helper: roof tile band across the main rear hall
  function tiledRoof(x0, x1, y, z, depth, colors, tilt = -0.25) {
    const span = x1 - x0, n = Math.max(8, Math.round(span / 0.21));
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * (span / n);
      const tile = cyl(base, colors[i % colors.length], x, y, z, 0.215, depth);
      tile.rotation.x = Math.PI / 2 + tilt;
    }
    rod(base, colors[0], [x0 - 0.06, y + depth * 0.13, z - depth * 0.42], [x1 + 0.06, y + depth * 0.13, z - depth * 0.42], 0.07);
  }

  // Shared helper: small pitched dormer window on upper roof
  function dormer(x, y, z, bodyCol = ivory, roofCol = terracotta) {
    box(base, bodyCol, x, y, z, 0.56, 0.52, 0.48);
    const w = mesh(base, arch, navy, x, y - 0.1, z + 0.246, 0.3, 0.34, 1);
    const gl = mesh(base, arch, navy, x, y - 0.1, z + 0.256, 0.22, 0.26, 1);
    gl.material = glass;
    void w;
    for (const d of [-1, 1]) {
      const rf = box(base, roofCol, x + d * 0.18, y + 0.32, z, 0.44, 0.08, 0.58);
      rf.rotation.z = -d * 0.56;
    }
  }

  // --- 1. WARM MEDITERRANEAN COURTYARD, SIDE APRONS & DELIVERY ROAD ---
  const roadCol = isWinter ? 0x7c8690 : 0x6f7578;
  box(base, roadCol, 0, -0.27, 0.85, 38, 0.22, 10.36);
  box(base, stoneDk, 0, -0.13, 0, 8.54, 0.21, 5.5);
  box(base, isWinter ? 0xd9e1e8 : 0xd2bc97, 0, -0.089, 0, 8.2, 0.142, 5.18);

  // Warm travertine sidewalks & curb stones
  for (const z of [-3.75, 3.12]) {
    box(base, stoneDk, 0, -0.118, z, 38, 0.111, 0.96);
    for (let i = -20; i <= 20; i++) {
      const slabCol = isWinter ? (i % 2 ? 0xdce4ec : 0xecf2f7) : (i % 2 ? 0xe4cda5 : 0xf0dfc0);
      box(base, slabCol, i * 0.95, -0.066, z, 0.94, 0.044, 0.88);
      box(base, isWinter ? 0xf2f7fb : ivory, i * 0.95, -0.073, z + 0.5, 0.94, 0.069, 0.14);
    }
  }
  // Delivery bay stripes & warm side plazas
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      box(base, 0xfff5dc, d * (1.85 + i * 0.78), -0.15, 4.37, 0.055, 0.01, 1.08).rotation.y = -0.43;
    }
    for (let i = 0; i < 10; i++) {
      const c = isWinter ? (i % 2 ? 0xe2e9f0 : 0xedf2f6) : (i % 2 ? 0xeddab8 : 0xe3cb9f);
      box(base, c, d * (5.6 + i * 0.94), -0.1, -0.28, 0.92, 0.097, 5.13);
      box(base, stoneDk, d * (5.6 + i * 0.94), -0.105, 2.4, 0.93, 0.1, 0.19);
    }
  }
  for (let i = -16; i <= 16; i++) box(base, ivory, i * 1.25, -0.149, 5.49, 0.62, 0.01, 0.055);
  for (let i = -3; i <= 3; i++) box(base, isWinter ? 0xe6edf4 : 0xffe8c0, i * 0.47, -0.004, 2.65, 0.462, 0.056, 0.34);

  // Low Mediterranean stone garden wall & glowing gate bollards flanking the entrance
  for (const d of [-1, 1]) {
    const x = d * 3.06;
    box(base, isWinter ? 0xb8c0c8 : 0xc29e76, x, 0.03, 3.29, 2.6, 0.24, 0.42);
    box(base, isWinter ? 0xf2f7fb : ivory, x, 0.173, 3.29, 2.66, 0.072, 0.48);
    for (let i = 0; i < 10; i++) {
      const dx = x + (i - 4.5) * 0.24;
      mesh(base, leaf, hedgeCols[i % 2], dx, 0.255, 3.29, 0.44, 0.32, 0.4);
      mesh(base, leaf, flowerCols[i % 3], dx, 0.38, 3.37, 0.12, 0.14, 0.12);
    }
    for (const dx of [1.73, 4.33]) {
      box(base, accent, d * dx, 0.194, 3.31, 0.3, 0.55, 0.32);
      box(base, isWinter ? 0xf4f8fc : ivory, d * dx, 0.492, 3.31, 0.36, 0.088, 0.39);
      if (dx === 1.73) {
        cyl(base, navy, d * dx, 0.595, 3.31, 0.17, 0.2);
        const globeMat = (id === "F4" && tier === 3) ? cyanGlow : lamp;
        special(base, ballGeo, globeMat, d * dx, 0.757, 3.31, 0.27, 0.27, 0.27);
        cyl(base, navy, d * dx, 0.877, 3.31, 0.28, 0.055);
      }
    }
  }

  // Side service curbs, cypresses, flower pots & wooden delivery crates
  for (const d of [-1, 1]) {
    const x = d * 4.135;
    box(base, accent, x, 0.052, 0, 0.205, 0.16, 5.1);
    box(base, isWinter ? 0xf2f6fa : ivory, x, 0.15, 0, 0.215, 0.047, 5.1);
    for (const z of [-2.32, -1.05, 0.26, 1.58, 2.33]) {
      box(base, navy, x, 0.16, z, 0.22, 0.32, 0.215);
      special(base, cubeGeo, gold, x, 0.333, z, 0.228, 0.056, 0.225);
    }
    box(base, stone, d * 4.74, -0.154, 0, 1.12, 0.14, 5.44);
    for (let i = 0; i < 15; i++) {
      const c = isWinter ? (i % 2 ? 0xe6edf4 : 0xd3dde6) : (i % 2 ? 0xefdcbb : 0xd9c19c);
      box(base, c, d * 4.74, -0.072, -2.52 + i * 0.36, 1.07, 0.05, 0.35);
    }
    for (const z of [-2.18, 1.68]) cypressPlanter(d * 4.72, z, z < 0 ? 1.72 : 1.38);
    for (const z of [-1.22, 0.9]) flowerPot(d * 4.65, z);
    for (const z of [-0.48, 0.18]) {
      const cx = d * 4.76;
      box(base, 0xbc7544, cx, 0.23, z, 0.7, 0.62, 0.62);
      for (const ofs of [-0.25, 0.25]) {
        box(base, 0x794833, cx, 0.23, z + ofs, 0.72, 0.68, 0.054);
        box(base, 0xe2a05c, cx + ofs, 0.23, z, 0.06, 0.65, 0.63);
      }
      box(base, 0xf5c379, cx, 0.56, z, 0.69, 0.038, 0.079).rotation.y = 0.74;
    }
  }

  // --- 2. DISTINCTIVE REAR FACADE & ROOF ARCHITECTURE PER FACTORY (F1–F4) & LEVEL TIER ---
  const xwall = -2.565;
  const wallBase = id === "F1" ? (tier === 1 ? 0xf2dbb2 : 0xd6895a)
    : id === "F2" ? (tier === 1 ? 0x7db3c4 : 0xf9e9c8)
      : id === "F3" ? (tier === 3 ? 0xf1e1c2 : 0x62a89c)
        : (tier === 1 ? 0xf5e5c4 : 0xf6ebd2);
  const trimBase = id === "F1" ? 0x8b4428
    : id === "F2" ? 0x437b8e
      : id === "F3" ? 0x1b6d67
        : 0x2c618c;

  // Main rear stucco wall + plinth + cornice
  box(base, wallBase, 0, 0.92, -2.76, 8.52, 1.96, 0.34);
  box(base, trimBase, 0, 0.15, -2.58, 8.58, 0.29, 0.13);
  box(base, accent, 0, 0.335, -2.57, 8.6, 0.095, 0.15);
  box(base, ivory, 0, 1.83, -2.49, 8.72, 0.1, 0.17);
  box(base, stoneDk, 0, 1.92, -2.74, 8.82, 0.12, 0.62);

  // Corner & bay pilasters with gold caps + wall lanterns
  for (const x of [-4.16, -2.5, -0.88, 0.88, 2.5, 4.16]) {
    box(base, id === "F3" && tier === 3 ? ivory : trimBase, x, 0.94, -2.56, 0.15, 1.88, 0.2);
    for (const y of [0.23, 1.65]) special(base, cubeGeo, gold, x, y, -2.525, 0.22, 0.13, 0.24);
    if (Math.abs(x) !== 2.5) continue;
    rod(base, iron, [x, 1.86, -2.5], [x, 1.86, -2.14], 0.04);
    cyl(base, iron, x, 1.76, -2.14, 0.095, 0.2);
    special(base, tubeGeo, gold, x, 1.625, -2.14, 0.29, 0.1, 0.29);
    cyl(base, navy, x, 1.57, -2.14, 0.4, 0.06);
    orb(base, cream, x, 1.506, -2.14, 0.32, 0.16, 0.32).material = lamp;
  }

  // Bay windows (F2 has colorful left/right accents on L3+)
  for (const x of [-3.3, -1.68, 1.68, 3.3]) {
    const winFrame = (id === "F2" && tier >= 2) ? (x < 0 ? 0xf2fbff : 0xfff5d8) : ivory;
    const winTrim = id === "F4" ? 0x1e6b73 : trimBase;
    archedWindow(x, 0.5, xwall, 1.24, 1.18, winFrame, winTrim, tier >= 2 && !(id === "F4" && tier === 3));
  }

  // Central architectural pediment + distinctive product medallion
  box(base, accent, 0, 1.06, -2.54, 1.58, 1.48, 0.14);
  for (const dx of [-0.71, 0.71]) special(base, cubeGeo, gold, dx, 1.06, -2.455, 0.045, 1.38, 0.04);
  for (const [s, z, col] of [[1.38, -2.43, 0x713b27], [1.3, -2.4, 0xffc64b], [1.1, -2.37, navy]]) {
    cyl(base, col, 0, 1.22, z, s, 0.065).rotation.x = Math.PI / 2;
  }
  const sample = product(base, { F1: "wrap", F2: "bow", F3: "rollers", F4: "track" }[id], "#f23e39");
  sample.scale.setScalar({ F1: 2.05, F2: 1.52, F3: 1.12, F4: 1.48 }[id]);
  const medallion = group(base, 0, 1.32, -2.1);
  medallion.add(sample);
  sample.position.set(0, -({ F1: 0.12, F2: 0.28, F3: 0.25, F4: 0.26 }[id]) * sample.scale.x, 0);
  sample.rotation.x = 0; medallion.rotation.x = -0.48;
  if (id === "F1") medallion.rotation.set(0.27, 0, 0.27);

  // Subtle winter snow trim along main cornice
  if (isWinter) box(base, 0xf2f7fc, 0, 1.99, -2.58, 8.76, 0.09, 0.34);

  // === FACTORY-SPECIFIC 3D SILHOUETTES ===
  if (id === "F1") {
    // ČOKOLÁDOVŇA — terracotta pitched roof, striped orange awnings, copper dome, steam pipes, twin chimneys
    const f1Roof = isWinter ? [0xe8eff5, 0xd8e2ec, 0xf0f5fa, 0xc8d6e2] : [terracotta, terracottaLt, 0xbe4c28, 0xe07e4e];
    awning(-2.5, 1.68, -2.45, 2.9, 0xd9632c, 0xfff4dc, 8, 0.44);
    awning(2.5, 1.68, -2.45, 2.9, 0xd9632c, 0xfff4dc, 8, 0.44);
    tiledRoof(-4.35, 4.35, 2.02, -2.84, 0.88, f1Roof, -0.26);

    if (tier === 1) {
      // Cozy L1–L2 chocolate bakery with single chimney & rustic cocoa sacks
      chimney(3.05, 1.95, -3.12, 1.18, 0.22, brick, copper);
      for (const sx of [-3.6, 3.6]) box(base, wood, sx, 1.88, -2.48, 1.1, 0.08, 0.14);
    } else if (tier === 2) {
      // L3–L4 brick manor: central copper dome on drum, clock face, symmetric chimneys & dormers
      clockFace(0, 2.22, -2.44, 0.30);
      cyl(base, ivory, 0, 2.16, -3.52, 1.56, 0.56);
      for (let i = 0; i < 6; i++) {
        const a = -0.95 + i * 0.38;
        box(base, navy, Math.sin(a) * 0.77, 2.18, -3.52 + Math.cos(a) * 0.77, 0.14, 0.25, 0.05).rotation.y = a;
      }
      special(base, domeGeo, copper, 0, 2.42, -3.52, 0.84, 0.70, 0.84);
      for (let i = 0; i < 8; i++) {
        const rib = special(base, domeGeo, gold, 0, 2.42, -3.52, 0.86, 0.72, 0.055);
        rib.rotation.y = i * Math.PI / 4;
      }
      special(base, tubeGeo, gold, 0, 3.12, -3.52, 0.13, 0.20, 0.13);
      special(base, ballGeo, gold, 0, 3.24, -3.52, 0.18, 0.18, 0.18);
      chimney(-3.08, 1.95, -3.35, 1.18, 0.2, brick, copper);
      chimney(3.08, 1.95, -3.35, 1.18, 0.2, brick, copper);
      dormer(-1.82, 2.22, -2.86, ivory, terracotta);
      dormer(1.82, 2.22, -2.86, ivory, terracotta);
    } else {
      // L5 Grand Chocolate Palace: large ribbed copper dome, curved copper steam pipes & boiler, twin tall chimneys
      clockFace(0, 2.24, -2.42, 0.34);
      cyl(base, ivory, 0, 2.18, -3.54, 1.92, 0.62);
      special(base, tubeGeo, gold, 0, 2.48, -3.54, 2.0, 0.075, 2.0);
      for (let i = 0; i < 8; i++) {
        const a = -1.2 + i * 0.34;
        box(base, navy, Math.sin(a) * 0.94, 2.2, -3.54 + Math.cos(a) * 0.94, 0.15, 0.28, 0.06).rotation.y = a;
      }
      special(base, domeGeo, copper, 0, 2.46, -3.54, 1.02, 0.86, 1.02);
      for (let i = 0; i < 8; i++) {
        const rib = special(base, domeGeo, gold, 0, 2.46, -3.54, 1.05, 0.89, 0.065);
        rib.rotation.y = i * Math.PI / 4;
      }
      special(base, tubeGeo, gold, 0, 3.32, -3.54, 0.15, 0.20, 0.15);
      special(base, ballGeo, gold, 0, 3.45, -3.54, 0.22, 0.22, 0.22);

      // Curved copper boiler & steam pipes on the left roof
      special(base, tubeGeo, copper, -2.12, 2.38, -3.48, 0.76, 0.64, 0.76);
      special(base, domeGeo, copper, -2.12, 2.68, -3.48, 0.39, 0.26, 0.39);
      specialRod(base, copper, [-2.12, 2.82, -3.48], [-1.25, 2.82, -3.48], 0.115);
      specialRod(base, copper, [-1.25, 2.82, -3.48], [-0.95, 2.35, -3.48], 0.115);
      specialRod(base, copper, [-2.74, 2.26, -3.48], [-2.74, 2.86, -3.48], 0.125);
      specialRod(base, copper, [-2.74, 2.86, -3.48], [-2.12, 2.86, -3.48], 0.125);
      specialRod(base, copper, [-3.38, 2.18, -3.48], [-3.38, 2.64, -3.48], 0.105);
      specialRod(base, copper, [-3.38, 2.64, -3.48], [-2.74, 2.64, -3.48], 0.105);
      for (const px of [-2.74, -3.38]) special(base, ballGeo, gold, px, 2.86 - (px === -3.38 ? 0.22 : 0), -3.48, 0.27, 0.27, 0.27);

      // Twin tall copper chimneys on the right side
      chimney(2.68, 1.98, -3.42, 1.54, 0.24, brick, copper);
      chimney(3.42, 1.98, -3.42, 1.24, 0.21, brick, copper);
      dormer(-3.3, 2.15, -2.84, ivory, terracotta);
      dormer(1.72, 2.15, -2.84, ivory, terracotta);
    }
  } else if (id === "F2") {
    // HRAČKÁREŇ — fairytale pastel palette, carousel circus dome, golden star, twin turrets & bunting
    const blueRoof = isWinter ? [0xe8eff5, 0xd4e0eb, 0xf2f7fb, 0xc4d4e2] : [skyBlue, 0x76b2c6, 0x4c8ca0, 0x6ca9bd];
    awning(-2.5, 1.66, -2.44, 2.86, rose, 0xfff5e0, 8, 0.44);
    awning(2.5, 1.66, -2.44, 2.86, rose, 0xfff5e0, 8, 0.44);

    if (tier === 1) {
      // L1–L2 cozy blue-cream gable workshop with upright 5-point golden star
      tiledRoof(-4.3, 4.3, 2.02, -2.84, 0.92, isWinter ? blueRoof : [terracotta, 0xc84a3b, terracottaLt, 0xb83e32], -0.32);
      special(base, starGeo, gold, 0, 2.52, -2.66, 0.56, 0.56, 1.0);
    } else if (tier === 2) {
      // L3–L4 dual pastel wings + central red-and-cream striped carousel pavilion
      box(base, skyBlue, -2.75, 1.0, -2.78, 2.75, 1.98, 0.36);
      box(base, honey, 2.75, 1.0, -2.78, 2.75, 1.98, 0.36);
      tiledRoof(-4.3, -1.2, 2.02, -2.84, 0.86, isWinter ? blueRoof : [terracotta, terracottaLt, 0xc64f33, 0xe07b4d], -0.28);
      tiledRoof(1.2, 4.3, 2.02, -2.84, 0.86, isWinter ? blueRoof : [terracotta, terracottaLt, 0xc64f33, 0xe07b4d], -0.28);
      cyl(base, ivory, 0, 2.16, -3.50, 1.68, 0.52);
      mesh(base, domeGeo, rose, 0, 2.38, -3.50, 0.90, 0.72, 0.90);
      for (let i = 0; i < 8; i++) {
        const rib = mesh(base, domeGeo, i % 2 ? ivory : rose, 0, 2.38, -3.50, 0.92, 0.74, 0.22);
        rib.rotation.y = i * Math.PI / 4;
      }
      special(base, tubeGeo, gold, 0, 3.16, -3.50, 0.08, 0.24, 0.08);
      special(base, starGeo, gold, 0, 3.38, -3.58, 0.54, 0.54, 1.0);
      bunting([-3.9, 2.24, -2.64], [0, 3.0, -2.72], 7, 0.28);
      bunting([0, 3.0, -2.72], [3.9, 2.24, -2.64], 7, 0.28);
    } else {
      // L5 Grand Toy Palace: slate-blue mansard roof, pink-cream striped dome, 5-point golden star, 2 turrets, bunting
      tiledRoof(-4.2, 4.2, 2.02, -2.84, 0.92, blueRoof, -0.3);
      clockFace(0, 2.24, -2.42, 0.34);
      for (const dx of [-2.95, -1.68, 1.68, 2.95]) dormer(dx, 2.22, -2.84, ivory, skyBlue);

      // Central pink-and-cream striped fairytale dome grounded firmly on roof ridge
      cyl(base, ivory, 0, 2.18, -3.54, 1.98, 0.58);
      special(base, tubeGeo, gold, 0, 2.46, -3.54, 2.06, 0.07, 2.06);
      mesh(base, domeGeo, roseLt, 0, 2.44, -3.54, 1.04, 0.84, 1.04);
      for (let i = 0; i < 8; i++) {
        const rib = mesh(base, domeGeo, i % 2 ? ivory : rose, 0, 2.44, -3.54, 1.06, 0.85, 0.24);
        rib.rotation.y = i * Math.PI / 4;
      }
      special(base, tubeGeo, gold, 0, 3.3, -3.54, 0.09, 0.28, 0.09);
      special(base, starGeo, gold, 0, 3.55, -3.62, 0.64, 0.64, 1.05);

      // Twin fairytale corner turrets with blue conical spires & pennants
      for (const d of [-1, 1]) {
        const tx = d * 3.96;
        cyl(base, ivory, tx, 1.38, -3.14, 1.02, 2.48);
        cyl(base, terracotta, tx, 2.15, -3.14, 1.14, 0.16);
        special(base, tubeGeo, gold, tx, 2.6, -3.14, 1.14, 0.08, 1.14);
        mesh(base, spireGeo, isWinter ? 0xdce6ee : skyBlue, tx, 3.1, -3.14, 0.62, 0.98, 0.62);
        special(base, tubeGeo, gold, tx, 3.6, -3.14, 0.05, 0.34, 0.05);
        box(base, rose, tx + d * 0.18, 3.7, -3.14, 0.32, 0.14, 0.03);
        mesh(base, arch, navy, tx, 1.72, -2.6, 0.28, 0.34, 1);
        const tg = mesh(base, arch, navy, tx, 1.72, -2.59, 0.2, 0.26, 1);
        tg.material = glass;
        // Festive bunting connecting turret to central dome
        bunting([tx - d * 0.45, 2.86, -2.86], [d * 0.92, 2.94, -3.02], 6, 0.34);
      }
    }
  } else if (id === "F3") {
    // BICYKLÁREŇ — Art-Nouveau mint & classical cream conservatory with arched turquoise glass vault & gold ribs
    const roofCols = isWinter ? [0xe8eff5, 0xd8e2ec, 0xf2f7fb, 0xcad6e2] : [terracotta, terracottaLt, 0xba502e, 0xd87446];
    if (tier === 1) {
      awning(-2.5, 1.66, -2.44, 2.82, mint, 0xfff6e0, 8, 0.44);
      awning(2.5, 1.66, -2.44, 2.82, mint, 0xfff6e0, 8, 0.44);
      tiledRoof(-4.35, 4.35, 2.02, -2.84, 0.9, roofCols, -0.26);
      chimney(-3.05, 1.95, -3.28, 0.96, 0.19, stone, gold);
    } else if (tier === 2) {
      tiledRoof(-4.35, 4.35, 2.02, -2.84, 0.92, roofCols, -0.26);
      // Signature tilted turquoise glass skylight panel on the roof
      const skyFrame = group(base, 0, 2.22, -3.06);
      skyFrame.rotation.x = -0.26;
      special(skyFrame, cubeGeo, gold, 0, 0, 0, 3.1, 0.08, 0.92);
      special(skyFrame, cubeGeo, domeGlass, 0, 0.04, 0, 2.94, 0.06, 0.8);
      for (let i = -3; i <= 3; i++) special(skyFrame, cubeGeo, gold, i * 0.46, 0.075, 0, 0.04, 0.05, 0.84);
      special(skyFrame, cubeGeo, gold, 0, 0.075, 0, 2.98, 0.05, 0.04);
      chimney(-3.3, 1.95, -3.3, 1.05, 0.2, stone, gold);
      chimney(3.3, 1.95, -3.3, 1.05, 0.2, stone, gold);
    } else {
      // L5 Monumental Art-Nouveau Glass Conservatory Hall set cleanly behind the white stone balustrade
      parapet(-4.2, -0.92, 1.98, -2.56, ivory);
      parapet(0.92, 4.2, 1.98, -2.56, ivory);
      // Ornate central crest arch above the bicycle medallion
      box(base, ivory, 0, 2.28, -2.54, 1.65, 0.65, 0.22);
      special(base, ballGeo, gold, 0, 2.66, -2.52, 0.34, 0.34, 0.2);

      // Sleek arched turquoise glass barrel-vault roof behind the balustrade
      const vault = special(base, vaultGeo, domeGlass, 0, 2.02, -3.58, 0.94, 7.05, 0.88);
      vault.rotation.z = Math.PI / 2;
      // 9 gleaming gold arch ribs framing the conservatory glass
      for (let i = -4; i <= 4; i++) {
        const rx = i * 0.86;
        const rib = special(base, vaultGeo, gold, rx, 2.02, -3.58, 0.97, 0.07, 0.91);
        rib.rotation.z = Math.PI / 2;
      }
      // Refined glass lantern ridge skylight crowning the conservatory
      special(base, cubeGeo, domeGlass, 0, 3.04, -3.58, 5.2, 0.16, 0.34);
      special(base, cubeGeo, gold, 0, 3.13, -3.58, 5.36, 0.055, 0.42);
      for (let i = -5; i <= 5; i++) special(base, cubeGeo, gold, i * 0.5, 3.04, -3.4, 0.04, 0.18, 0.04);
      // Golden crest finials along the front corners
      for (const tx of [-4.16, -0.88, 0.88, 4.16]) {
        box(base, ivory, tx, 2.22, -2.56, 0.28, 0.32, 0.28);
        special(base, ballGeo, gold, tx, 2.44, -2.56, 0.16, 0.16, 0.16);
      }
    }
  } else {
    // F4 ROBOTIKA — limestone + gold observatory palace, turquoise glass dome & flanking glass towers
    const roofCols = isWinter ? [0xe8eff5, 0xd8e2ec, 0xf2f7fb, 0xcad6e2] : [terracotta, terracottaLt, 0xbc4f2c, 0xdc7748];

    if (tier === 1) {
      // L1–L2 cozy inventor workshop with golden porthole & twin chimneys
      tiledRoof(-4.35, 4.35, 2.02, -2.84, 0.9, roofCols, -0.26);
      clockFace(0, 2.2, -2.44, 0.28);
      chimney(-2.95, 1.95, -3.28, 1.02, 0.2, stone, copper);
      chimney(2.95, 1.95, -3.28, 1.15, 0.18, stone, copper);
    } else if (tier === 2) {
      // L3–L4 limestone inventor hall with terracotta wings, brass pipes & central glass dome
      tiledRoof(-4.35, -1.25, 2.02, -2.84, 0.88, roofCols, -0.26);
      tiledRoof(1.25, 4.35, 2.02, -2.84, 0.88, roofCols, -0.26);
      clockFace(0, 2.22, -2.44, 0.31);
      cyl(base, ivory, 0, 2.16, -3.52, 1.78, 0.56);
      special(base, tubeGeo, gold, 0, 2.44, -3.52, 1.86, 0.075, 1.86);
      special(base, domeGeo, domeGlass, 0, 2.42, -3.52, 0.92, 0.76, 0.92);
      for (let i = 0; i < 8; i++) {
        const rib = special(base, domeGeo, gold, 0, 2.42, -3.52, 0.95, 0.78, 0.055);
        rib.rotation.y = i * Math.PI / 4;
      }
      special(base, ballGeo, gold, 0, 3.24, -3.52, 0.2, 0.2, 0.2);
      // Curved brass pipes on sides
      specialRod(base, gold, [-2.5, 2.25, -3.1], [-1.05, 2.42, -3.35], 0.09);
      specialRod(base, gold, [1.05, 2.42, -3.35], [2.5, 2.25, -3.1], 0.09);
      chimney(3.25, 1.95, -3.34, 1.15, 0.18, stone, gold);
    } else {
      // L5 Grand Robotics Observatory: central ribbed glass dome, 2 vaulted glass side wings, 2 glass cupola towers
      clockFace(0, 2.24, -2.42, 0.34);
      // Vaulted turquoise glass side wings behind stone balustrades
      for (const d of [-1, 1]) {
        const wing = special(base, vaultGeo, domeGlass, d * 2.55, 2.02, -3.48, 0.64, 2.42, 0.64);
        wing.rotation.z = Math.PI / 2;
        for (let i = -2; i <= 2; i++) {
          const rib = special(base, vaultGeo, gold, d * 2.55 + i * 0.56, 2.02, -3.48, 0.67, 0.055, 0.67);
          rib.rotation.z = Math.PI / 2;
        }
        parapet(d < 0 ? -3.45 : 1.35, d < 0 ? -1.35 : 3.45, 1.98, -2.56, ivory);
      }

      // Majestic central ribbed turquoise glass dome firmly grounded behind clock gable
      cyl(base, ivory, 0, 2.18, -3.54, 2.08, 0.62);
      special(base, tubeGeo, gold, 0, 2.48, -3.54, 2.16, 0.08, 2.16);
      special(base, domeGeo, domeGlass, 0, 2.46, -3.54, 1.08, 0.90, 1.08);
      for (let i = 0; i < 10; i++) {
        const rib = special(base, domeGeo, gold, 0, 2.46, -3.54, 1.11, 0.92, 0.055);
        rib.rotation.y = i * Math.PI / 5;
      }
      special(base, tubeGeo, gold, 0, 3.36, -3.54, 0.14, 0.18, 0.14);
      special(base, ballGeo, cyanGlow, 0, 3.5, -3.54, 0.22, 0.22, 0.22);

      // Twin flanking observatory towers with mini glass cupolas & gold spires
      for (const d of [-1, 1]) {
        const tx = d * 3.92;
        cyl(base, ivory, tx, 1.48, -3.12, 0.98, 2.62);
        special(base, tubeGeo, gold, tx, 2.28, -3.12, 1.08, 0.08, 1.08);
        special(base, tubeGeo, gold, tx, 2.74, -3.12, 1.1, 0.08, 1.1);
        special(base, domeGeo, domeGlass, tx, 2.74, -3.12, 0.50, 0.50, 0.50);
        for (let i = 0; i < 4; i++) {
          const r = special(base, domeGeo, gold, tx, 2.74, -3.12, 0.52, 0.52, 0.045);
          r.rotation.y = i * Math.PI / 4;
        }
        special(base, tubeGeo, gold, tx, 3.24, -3.12, 0.06, 0.22, 0.06);
        special(base, ballGeo, cyanGlow, tx, 3.38, -3.12, 0.14, 0.14, 0.14);
        mesh(base, arch, 0x1c656c, tx, 1.85, -2.6, 0.28, 0.34, 1);
        const tg = mesh(base, arch, 0x1c656c, tx, 1.85, -2.59, 0.2, 0.26, 1);
        tg.material = glass;
      }
    }
  }

  return {
    light(dark) {
      glass.color.set(isWinter ? 0xaad6e8 : 0xb4e4eb).lerp(new T.Color(0xffc25a), dark);
      lamp.color.set(0xfff4bc).lerp(new T.Color(0xffdf7c), dark);
      domeGlass.emissive.set(dark > 0.3 ? 0x3ec4ba : 0x165e62);
      domeGlass.emissiveIntensity = 0.14 + dark * 0.48;
      cyanGlow.color.set(0x62ebff).lerp(new T.Color(0xb2fbff), dark);
    },
    dispose() {
      for (const m of allMats) m.dispose();
    }
  };
}
