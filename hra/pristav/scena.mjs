import * as T from '../../futbal/three/three.module.mjs';
import { vectors, choices, tiles, step } from './pohyb.mjs';

const colors = [
  '#ed6929',
  '#f6bc24',
  '#2188de',
  '#26a179',
  '#dc4050',
  '#aa60e3',
  '#00adaf',
  '#d966ac',
  '#496ae1',
  '#95b333',
];
// ship=0 echoes pristav_s4.webp terracotta-red & cream coastal freighter; 1..4 distinct upgrades
const hulls = ['#c44b34', '#1b7c74', '#2962b8', '#b3383c', '#1e4b6e'];
const PI = Math.PI,
  clamp = x => Math.min(1, Math.max(0, x)),
  smooth = x => x * x * (3 - 2 * x);
const point = (x, z) => new T.Vector3(x, 0, z);
const mid = t => point(t.x - (vectors[t.d][0] * (t.l - 1)) / 2, t.y - (vectors[t.d][1] * (t.l - 1)) / 2);
const vector = d => point(...vectors[d]);
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function texture(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  draw(c.getContext('2d'));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
// Every static group shares a handful of draw calls, including the small harbour details.
function batch(g, solid) {
  const groups = new Map();
  g.updateMatrixWorld(true);
  const inverse = g.matrixWorld.clone().invert();
  g.traverse(o => {
    if (!o.isMesh || o.material.map || o.material.transparent || o.isInstancedMesh) return;
    const k = o.geometry;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  });
  for (const [shape, list] of groups) {
    if (list.length < 2) continue;
    const set = new T.InstancedMesh(shape, solid, list.length);
    list.forEach((o, i) => {
      set.setColorAt(i, o.material.color);
      set.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
      o.removeFromParent();
    });
    g.add(set);
  }
}
export function createScene(host, r, ship, active, night, season = 'leto') {
  const sKey = season === 'jar' || season === 'jesen' || season === 'zima' ? season : 'leto';
  const isWinter = sKey === 'zima',
    isAutumn = sKey === 'jesen',
    isSpring = sKey === 'jar';
  const pickS = (jar, leto, jesen, zima) => (isWinter ? zima : isAutumn ? jesen : isSpring ? jar : leto);
  const { n, turn, blocks, trucks } = r.initial,
    c = (n - 1) / 2,
    a = -1.24,
    b = n + 0.24,
    top = -3.67;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  host.prepend(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const key = new T.DirectionalLight(
    pickS(0xfff7e4, 0xffefd8, 0xffdfba, 0xebf3ff),
    pickS(2.18, 2.14, 2.04, 1.96) - night * (isWinter ? 0.56 : 0.72)
  );
  key.position.set(-5, 12, 5);
  scene.add(
    key,
    new T.HemisphereLight(
      new T.Color(pickS('#f6fff5', '#fffbef', '#fff0d8', '#dfecfc')).lerp(
        new T.Color('#8aaef5'),
        night
      ),
      pickS(0xb4b898, 0xc8b391, 0xb69874, 0xa4b4c6),
      (isWinter ? 2.02 : 1.96) - night * 0.3
    )
  );
  const palette = new Map(),
    shapes = new Set(),
    assets = new Set();
  const geometry = g => {
    shapes.add(g);
    return g;
  };
  const cube = geometry(new T.BoxGeometry()),
    drum = geometry(new T.CylinderGeometry(0.5, 0.5, 1, 16)),
    sheet = geometry(new T.PlaneGeometry()),
    cone = geometry(new T.ConeGeometry(0.5, 1, 10)),
    sphere = geometry(new T.SphereGeometry(0.5, 8, 6));
  function paint(value) {
    if (typeof value === 'object') return value;
    if (!palette.has(value)) palette.set(value, new T.MeshLambertMaterial({ color: value }));
    return palette.get(value);
  }
  const solid = paint('#ffffff');
  function flat(opts) {
    const material = new T.MeshBasicMaterial(opts);
    assets.add(material);
    if (opts.map) assets.add(opts.map);
    return material;
  }
  function mesh(p, shape, col, x, y, z, w, h, d) {
    const m = new T.Mesh(shape, paint(col));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    p.add(m);
    return m;
  }
  const box = (p, col, ...args) => mesh(p, cube, col, ...args);
  const cyl = (p, col, ...args) => mesh(p, drum, col, ...args);
  const coneM = (p, col, ...args) => mesh(p, cone, col, ...args);
  const ball = (p, col, ...args) => mesh(p, sphere, col, ...args);
  function decal(p, mat, x, y, z, w, d, rot = 0) {
    const m = mesh(p, sheet, mat, x, y, z, w, d, 1);
    m.rotation.order = 'YXZ';
    m.rotation.set(-PI / 2, -rot, 0);
    return m;
  }
  const shadow = flat({
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    map: texture(g => {
      const f = g.createRadialGradient(64, 64, 3, 64, 64, 64);
      f.addColorStop(0, '#000f22');
      f.addColorStop(0.65, '#031022cc');
      f.addColorStop(1, '#00163500');
      g.fillStyle = f;
      g.fillRect(0, 0, 128, 128);
    }),
  });
  const lamp = flat({ color: night > 0.35 ? 0xffdf7c : 0xfff6d1 });
  const cream = '#f6e7c6',
    stone = '#dfcaa3',
    sandWall = pickS('#a68b67', '#aa845b', '#9b7853', '#8494a4'),
    metal = '#294754',
    steel = '#4a7a9b',
    steelDark = '#365e79',
    steelLite = '#6797b8',
    honey = '#efc060',
    brass = '#e3a53a',
    red = '#cf4d34',
    roofCol = isWinter ? '#eef4fa' : pickS('#c95b34', '#c95731', '#ba4e28', '#eef4fa'),
    roofRib = isWinter ? '#d5e2ee' : pickS('#e27a48', '#e37743', '#d46c35', '#d5e2ee'),
    snow = '#f0f6fc',
    foamCol = isWinter ? '#d4e6f2' : '#eefaf8',
    wood = '#9c6e44',
    woodLite = '#c49866',
    woodDark = '#5d3e24',
    tire = '#1b2c39';
  const world = group(scene),
    water = new T.Color(pickS('#29b8be', '#22b1be', '#2b889c', '#3c7192')).lerp(
      new T.Color(isWinter ? '#0d2e4c' : '#103d62'),
      night
    );
  scene.background = water;
  // Seasonal Mediterranean sea surface gradient + sandy cove shoal near piers.
  const seaSurface = flat({
    map: texture(ctx => {
      const f = ctx.createRadialGradient(64, 64, 24, 64, 64, 68);
      f.addColorStop(0, night > 0.55 ? (isWinter ? '#2c5874' : '#316e85') : pickS('#6be1d2', '#64dcd2', '#52abb4', '#709cb8'));
      f.addColorStop(0.55, night > 0.55 ? (isWinter ? '#143b5c' : '#164969') : pickS('#28c1c3', '#22b8c3', '#2a8b9d', '#437799'));
      f.addColorStop(1, night > 0.55 ? (isWinter ? '#0d2945' : '#113555') : pickS('#138ea3', '#1082a0', '#1c637a', '#2c5474'));
      ctx.fillStyle = f;
      ctx.fillRect(0, 0, 128, 128);
    }),
  });
  decal(world, seaSurface, c, -0.49, c - 1.6, 19.5, 19.5);
  // Subtle golden sandy shoal & surf foam hugging the quay apron and jetty.
  const shoal = flat({
    transparent: true,
    opacity: isWinter ? 0.35 : 0.48,
    depthWrite: false,
    map: texture(ctx => {
      const f = ctx.createRadialGradient(64, 64, 18, 64, 64, 64);
      f.addColorStop(0, isWinter ? '#9fc0d4' : '#e6cf98');
      f.addColorStop(0.45, isWinter ? '#6c9cb6' : '#65d1c4');
      f.addColorStop(1, '#24bfc700');
      ctx.fillStyle = f;
      ctx.fillRect(0, 0, 128, 128);
    }),
  });
  decal(world, shoal, a - 0.85, -0.47, b + 1.15, 4.6, 4.0);
  decal(world, shoal, b + 0.85, -0.47, b + 1.15, 4.6, 4.0);
  decal(world, shoal, c, -0.47, -2.55, n + 4.8, 2.8);
  const ripples = group(scene),
    birds = [];
  for (let i = 1; i <= 240; i++) {
    const x = ((i * 17.53) % 24) - 10,
      z = ((i * 12.69) % 21) - 10;
    const rc = i % 3 ? pickS('#89ece0', '#7ee6dc', '#88cbd0', '#bcd6e6') : pickS('#30b5bc', '#2baab7', '#2f8294', '#5886a6');
    box(ripples, rc, x, -0.4, z, 0.16 + (i % 7) * 0.068, 0.014, 0.03);
  }
  // Soft staggered sea-foam patches hugging the outer sandstone seawall & jetty.
  const foamMat = flat({
    transparent: true,
    opacity: isWinter ? 0.42 : 0.6,
    depthWrite: false,
    map: texture(ctx => {
      const f = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
      f.addColorStop(0, foamCol);
      f.addColorStop(0.55, isWinter ? '#d4e6f299' : '#eefaf899');
      f.addColorStop(1, '#eefaf800');
      ctx.fillStyle = f;
      ctx.fillRect(0, 0, 128, 128);
    }),
  });
  for (let i = -2; i <= n + 2; i += 1.25) {
    decal(world, foamMat, i, -0.455, b + 2.02 + Math.sin(i * 1.9) * 0.08, 1.5, 0.72);
    decal(world, foamMat, i, -0.455, -2.62 + Math.cos(i * 1.7) * 0.06, 1.45, 0.62);
  }
  for (let i = -1; i <= n + 1; i += 1.35) {
    decal(world, foamMat, a - 1.18 + Math.sin(i * 1.5) * 0.06, -0.455, i, 0.78, 1.45);
    decal(world, foamMat, b + 1.18 + Math.cos(i * 1.5) * 0.06, -0.455, i, 0.78, 1.45);
  }

  // Warm Mediterranean dressed sandstone seawall, deck & high-contrast limestone grid.
  box(world, sandWall, c, -0.39, c, n + 3.95, 0.56, n + 3.95);
  box(world, pickS('#ead7b4', '#e5cca0', '#dfbe8e', '#dce5ee'), c, -0.17, c, n + 3.82, 0.29, n + 3.82);
  box(world, pickS('#667477', '#6a6e6a', '#686258', '#62707e'), c, -0.067, c, n + 2.99, 0.1, n + 2.99);
  box(world, pickS('#f1e2c0', '#f0dab1', '#e8cfa2', '#e4edf5'), c, -0.02, c, n + 0.33, 0.06, n + 0.33);
  // Subtle sandstone masonry bands on south seawall face
  for (let i = -1; i <= n + 1; i++) {
    box(world, i % 2 ? '#c9a67c' : '#b79268', i - 0.1, -0.29, b + 1.44, 0.88, 0.18, 0.06);
  }
  // Stepped sandstone quay stairs descending into the sandy cove (outside playable lanes).
  for (const s of [-1, 1]) {
    const sx = s < 0 ? a - 0.52 : b + 0.52;
    for (let st = 0; st < 4; st++) {
      box(
        world,
        isWinter && st === 0 ? snow : st % 2 ? '#e3c89b' : '#cfb082',
        sx,
        -0.09 - st * 0.09,
        b + 0.92 + st * 0.22,
        0.92,
        0.12,
        0.24
      );
    }
  }
  // High-contrast warm limestone grid tiles matching pristav_s4.webp stone deck
  const tileA = pickS('#cdd9ce', '#cbd8cd', '#dbd5bf', '#dae5ef'),
    tileB = pickS('#dce3d3', '#dde2d2', '#e6dfc9', '#e9f1f7');
  for (let x = 0; x < n; x++)
    for (let z = 0; z < n; z++) {
      box(world, (x + z) % 2 ? tileA : tileB, x, 0.012, z, 0.96, 0.04, 0.96);
      for (const i of [-1, 1]) box(world, cream, x + 0.405 * i, 0.034, z + 0.403, 0.095, 0.006, 0.034);
    }
  for (const s of [-1, 1]) {
    const end = s === -1 ? a : b;
    for (let i = -1; i <= n; i++) {
      box(world, '#ffd57d', i, 0, end, 0.39, 0.012, 0.046);
      box(world, '#ffd57d', end, 0, i, 0.046, 0.012, 0.39);
      for (const j of [0, 0.5]) {
        const curbCol =
          (i % 2 === 0) === (j === 0) ? (isWinter ? snow : cream) : '#cf6a42';
        box(world, curbCol, i - 0.25 + j, 0.03, end + 0.49 * s, 0.49, 0.11, 0.14);
        box(world, curbCol, end + 0.49 * s, 0.03, i - 0.25 + j, 0.14, 0.11, 0.49);
      }
    }
    // Dark cast-iron mooring bollards along the quay rim + weathered stone collar
    for (const x of [a, b]) {
      cyl(world, '#9a8368', x, -0.005, end, 0.24, 0.06, 0.24);
      cyl(world, metal, x, 0.1, end, 0.16, 0.24, 0.16);
      cyl(world, '#3d5866', x, 0.23, end, 0.2, 0.05, 0.2);
    }
    for (let i = 0; i < 5; i++) box(world, '#e4e8dc', a + 0.19 * i, 0.006, end + 0.26, 0.09, 0.01, 0.34);
  }
  if (turn) {
    const x = turn[0] + 0.5,
      z = turn[1] + 0.5;
    cyl(world, metal, x, 0.049, z, 1.99, 0.034, 1.99);
    cyl(world, honey, x, 0.067, z, 1.86, 0.02, 1.86);
    cyl(world, '#466a88', x, 0.081, z, 1.73, 0.02, 1.73);
    for (let i = 0; i < 4; i++) {
      const g = group(world, x, 0.1, z);
      g.rotation.y = (i * PI) / 2;
      box(g, cream, 0, 0, -0.55, 0.47, 0.02, 0.08);
      box(g, cream, 0.19, 0, -0.64, 0.27, 0.02, 0.08).rotation.y = -0.7;
      box(g, cream, 0.19, 0, -0.46, 0.27, 0.02, 0.08).rotation.y = 0.7;
    }
  }
  for (const k of blocks) {
    const g = group(world, k % 8, 0, k >> 3);
    box(g, metal, 0, 0.165, 0, 0.87, 0.29, 0.87);
    box(g, '#e8a832', 0, 0.33, 0, 0.83, 0.08, 0.83);
    for (let j = -1; j < 2; j++) box(g, tire, j * 0.255, 0.38, 0, 0.136, 0.03, 0.77).rotation.y = 0.23;
    for (const x of [-0.35, 0.35])
      for (const z of [-0.35, 0.35]) cyl(g, metal, x, 0.395, z, 0.08, 0.04, 0.08);
  }

  // Warm wooden plank jetty (z = -2.16) with dark pilings, X cross-bracing & sea foam.
  box(world, wood, c, -0.26, -2.16, n + 4.2, 0.36, 0.72);
  for (let i = 0; i < (n + 4) * 3; i++) {
    const px = -1.83 + i / 3;
    box(world, i % 2 ? woodLite : '#b88b59', px, -0.03, -2.16, 0.305, 0.06, 0.68);
  }
  if (isWinter) box(world, snow, c, 0.008, -2.47, n + 4.15, 0.022, 0.12);
  for (let px = -1.6; px <= n + 1.1; px += 1.05) {
    for (const pz of [-2.48, -1.84]) {
      cyl(world, woodDark, px, -0.26, pz, 0.16, 0.56, 0.16);
      cyl(world, wood, px, 0.04, pz, 0.145, 0.08, 0.145);
      if (pz === -2.48) decal(world, foamMat, px, -0.45, pz, 0.72, 0.72);
    }
    if (px + 1.05 <= n + 1.1) {
      for (const sgn of [-1, 1]) {
        const brace = box(world, '#6f4b2b', px + 0.525, -0.24, -2.48, 0.92, 0.055, 0.05);
        brace.rotation.z = sgn * 0.38;
      }
    }
  }

  // Small harbour cargo props: wooden crates, oak barrels with iron hoops & burlap sacks.
  function crate(parent, x, y, z, s = 0.28) {
    box(parent, '#c48647', x, y + s * 0.5, z, s, s, s);
    box(parent, '#dfab6e', x, y + s * 0.5, z, s * 1.04, s * 0.16, s * 1.04);
    box(parent, '#a66b32', x, y + s * 0.5, z, s * 0.16, s * 1.04, s * 1.04);
  }
  function barrel(parent, x, y, z, s = 0.24) {
    cyl(parent, '#8c5a32', x, y + s * 0.65, z, s * 0.85, s * 1.3, s * 0.85);
    for (const h of [0.3, 1.0]) cyl(parent, '#2d3b44', x, y + s * h, z, s * 0.89, s * 0.1, s * 0.89);
  }
  function medTree(x, z, h, tall = false) {
    const g = group(world, x, -0.02, z);
    cyl(g, '#744c2e', 0, h * 0.25, 0, 0.09, h * 0.52, 0.09);
    if (tall) {
      const cy = pickS('#2c7648', '#2a6646', '#5e6b36', '#3d6366');
      coneM(g, cy, 0, h * 0.72, 0, 0.42, h * 0.92, 0.42);
      if (isWinter) coneM(g, snow, 0, h * 1.02, 0, 0.26, h * 0.26, 0.26);
    } else {
      const leaf1 = pickS('#4d8f44', '#587f35', '#a8692c', '#4c6d70');
      const leaf2 = pickS('#7cb84c', '#88a63e', '#d99335', '#88a8b5');
      const leaf3 = isWinter ? snow : isSpring ? '#f3b2c4' : isAutumn ? '#ebb33d' : '#a8c24c';
      ball(g, leaf1, 0, h * 0.58, 0, 0.66, 0.42, 0.66);
      ball(g, leaf2, 0.14, h * 0.7, -0.08, 0.52, 0.34, 0.52);
      ball(g, leaf3, -0.1, h * 0.8, 0.1, 0.36, 0.24, 0.36);
    }
  }

  // Harbor Master's Cottage (top-left echo of pristav_s4.webp) + Mediterranean warehouses.
  function cottage(x, z) {
    const g = group(world, x, 0, z);
    box(g, '#b99b74', 0, 0.1, 0, 1.56, 0.24, 1.24);
    box(g, cream, 0, 0.52, 0, 1.46, 0.72, 1.14);
    for (const s of [-1, 1]) {
      const r = box(g, roofCol, 0, 1.02, 0.32 * s, 1.66, 0.12, 0.76);
      r.rotation.x = s * 0.38;
      for (let j = -3; j <= 3; j++)
        box(g, roofRib, j * 0.23, 1.09, 0.32 * s, 0.045, 0.045, 0.74).rotation.x = s * 0.38;
    }
    box(g, roofRib, 0, 1.16, 0, 1.68, 0.09, 0.12);
    // Warm plaster chimney
    box(g, '#ead9b8', -0.46, 1.28, -0.18, 0.22, 0.48, 0.22);
    box(g, '#b84b2e', -0.46, 1.54, -0.18, 0.28, 0.07, 0.28);
    if (isWinter) box(g, snow, -0.46, 1.59, -0.18, 0.27, 0.05, 0.27);
    // Oak door & warm shuttered windows
    box(g, '#8d5b34', 0.34, 0.34, 0.585, 0.32, 0.52, 0.05);
    box(g, night > 0.35 ? lamp : '#72a8b2', -0.26, 0.52, 0.585, 0.28, 0.26, 0.045);
    for (const d of [-1, 1]) box(g, '#2e7c86', -0.26 + d * 0.19, 0.52, 0.59, 0.1, 0.28, 0.04);
    box(g, night > 0.35 ? lamp : '#72a8b2', 0.745, 0.52, 0, 0.045, 0.26, 0.3);
    crate(g, 0.96, 0.04, 0.32, 0.26);
    barrel(g, 0.95, 0.04, -0.24, 0.22);
  }
  function warehouse(x, z, size, sideSign) {
    const g = group(world, x, 0, z);
    g.scale.setScalar(size);
    box(g, '#b99c77', 0, 0.08, 0, 1.66, 0.18, 1.18);
    box(g, cream, 0, 0.44, 0, 1.58, 0.84, 1.1);
    // Sandstone corner pilasters
    for (const px of [-0.77, 0.77])
      for (const pz of [-0.52, 0.52]) box(g, stone, px, 0.44, pz, 0.12, 0.86, 0.12);
    for (const j of [-1, 1]) {
      box(g, '#395566', 0.36 * j, 1.15, 0.095, 0.34, 0.19, 0.32);
      box(g, night > 0.44 ? lamp : '#7db8c2', 0.36 * j, 1.25, 0.095, 0.29, 0.04, 0.27);
    }
    for (const s of [-1, 1]) {
      const roof = box(g, roofCol, 0, 0.96, 0.33 * s, 1.77, 0.12, 0.756);
      roof.rotation.x = s * 0.38;
      for (let j = -3; j <= 3; j++)
        box(g, roofRib, j * 0.25, 1.03, 0.33 * s, 0.047, 0.05, 0.74).rotation.x = s * 0.38;
      box(g, '#2a7384', s * 0.4, 0.3, 0.57, 0.62, 0.62, 0.06);
      for (let i = 0; i < 4; i++) box(g, '#74b3bc', s * 0.4, 0.14 + i * 0.11, 0.608, 0.55, 0.03, 0.018);
      box(g, lamp, s * 0.4, 0.73, 0.59, 0.3, 0.11, 0.04);
    }
    box(g, roofRib, 0, 1.1, 0, 1.79, 0.09, 0.12);
    // Stacked cargo crates & barrels on the inner quay edge facing the harbor
    const ix = -sideSign * 0.96;
    crate(g, ix, 0.03, -0.28, 0.25);
    if (sideSign < 0) barrel(g, ix, 0.03, 0.28, 0.21);
    else crate(g, ix, 0.03, 0.26, 0.22);
  }
  for (const x of [-2.86, b + 1.58]) {
    const sideSign = x < 0 ? -1 : 1;
    box(world, '#c29f75', x, -0.31, c, 2.55, 0.54, 4.95);
    box(world, isWinter ? snow : '#e5cda1', x, -0.025, c, 2.48, 0.045, 4.88);
    for (let j = 0; j < 3; j++) {
      const wz = c + (j - 1) * 1.48;
      if (sideSign < 0 && j === 2) cottage(x, wz);
      else warehouse(x, wz, 1, sideSign);
    }
    // Visible harbour cargo crate & barrel cluster on north pier apron
    crate(world, x + sideSign * 0.28, -0.005, c - 2.22, 0.3);
    crate(world, x + sideSign * 0.54, -0.005, c - 2.26, 0.24);
    barrel(world, x - sideSign * 0.08, -0.005, c - 2.24, 0.23);
    // Mediterranean cypresses & olive/almond trees safely on outer pier corners
    medTree(x + sideSign * 0.95, c - 2.1, 1.35, true);
    medTree(x + sideSign * 0.92, c + 2.12, 1.05, false);
  }

  // Coastal layered limestone rocks with soft sea-foam collars.
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? 0.28 + b : a - 0.24,
      z = i % 2 === 0 ? b + 1.29 : b + 1.72;
    const rockCol = isWinter ? '#9db0ba' : i % 2 ? '#988872' : '#c0ac8d';
    const rock = cyl(world, rockCol, x, -0.26, z, 1.01 - i * 0.09, 0.5, 0.75);
    rock.rotation.x = 0.14;
    rock.rotation.z = 0.085;
    if (isWinter) cyl(world, snow, x, -0.02, z, 0.62 - i * 0.05, 0.08, 0.5);
    decal(world, foamMat, x, -0.45, z, 1.95 - i * 0.1, 1.55);
  }

  // Mediterranean stone lighthouse at north-west breakwater (exact coordinates kept).
  const tower = group(world, -1.23, -0.25, top);
  cyl(tower, '#b29874', 0, 0, 0, 1.48, 0.52, 1.48);
  decal(tower, foamMat, 0, -0.2, 0, 2.5, 2.5);
  for (let i = 0; i < 4; i++)
    cyl(
      tower,
      i % 2 ? red : cream,
      0,
      0.4 + i * 0.315,
      0,
      0.79 - i * 0.07,
      0.32,
      0.79 - i * 0.07
    );
  cyl(tower, metal, 0, 1.55, 0, 0.82, 0.08, 0.82);
  cyl(tower, lamp, 0, 1.78, 0, 0.43, 0.45, 0.43);
  mesh(tower, geometry(new T.ConeGeometry(0.42, 0.36, 12)), isWinter ? snow : red, 0, 2.14, 0, 1, 1, 1);
  for (let j = 0; j < 8; j++) {
    const theta = (j * PI) / 4;
    cyl(tower, metal, 0.345 * Math.sin(theta), 1.69, 0.345 * Math.cos(theta), 0.034, 0.23, 0.034);
  }
  const glow = flat({
    map: texture(ctx => {
      const f = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      f.addColorStop(0, '#fff6bb');
      f.addColorStop(0.32, '#ffd56d9c');
      f.addColorStop(1, '#ffb34e00');
      ctx.fillStyle = f;
      ctx.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    opacity: 0.83 * night,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  decal(tower, glow, 0, 2.38, 0.22, 1.95, 1.95);
  for (const x of [a, b])
    for (const z of [-0.5, b - 0.3]) {
      const px = x + (x === a ? -0.53 : 0.53);
      cyl(world, metal, px, 0.47, z, 0.072, 0.91, 0.072);
      cyl(world, lamp, px, 1, z, 0.2, 0.26, 0.2);
      cyl(world, metal, px, 1.16, z, 0.25, 0.08, 0.25);
      if (night > 0.05) decal(world, glow, px, 1.21, z, 1.7, 1.7);
    }
  for (let j = 0; j < 3; j++) {
    const bird = group(scene, 0, 1.4 + j * 0.12, -5.1 + j * 0.31);
    for (const s of [-1, 1]) box(bird, cream, s * 0.11, 0, 0, 0.24, 0.048, 0.075).rotation.z = s * 0.31;
    bird.position.x = 0.5 + j * 1.72;
    birds.push(bird);
  }

  // Mediterranean sandstone & teal harbor entry gate (exact coordinates kept).
  const gate = n - 2.27,
    dock = n - 0.64;
  for (const z of [-1.86, -0.642]) {
    box(world, '#d9bf94', gate, 0.55, z, 0.16, 1.13, 0.18);
    for (let j = 0; j < 4; j++) box(world, j % 2 ? '#2b7b86' : honey, gate, 0.15 + j * 0.26, z, 0.17, 0.12, 0.19);
    box(world, lamp, gate, 1.18, z, 0.19, 0.15, 0.19);
  }
  box(world, '#25767f', gate, 1.17, a, 0.22, 0.14, 1.24);

  // Steel-blue & warm-ochre portal crane matching pristav_s4.webp (exact rail & lift kept).
  const gantry = group(scene),
    rail = -1.945;
  for (const x of [-0.34, n + 0.08]) {
    box(gantry, '#284252', x, 0.17, rail, 0.44, 0.3, 0.33);
    box(gantry, steel, x, 1.11, rail, 0.16, 1.9, 0.19);
    box(gantry, steelDark, x, 1.94, rail, 0.32, 0.24, 0.27);
  }
  box(gantry, steel, c + 0.35, 2.07, rail, n + 0.74, 0.15, 0.14);
  for (let i = 0; i <= n * 2; i++)
    box(gantry, steelLite, i * 0.5, 2.16, rail, 0.072, 0.29, 0.085).rotation.z = (i % 2 ? 1 : -1) * 1.11;
  box(gantry, isWinter ? snow : steelDark, c + 0.35, 2.25, rail, n + 0.74, 0.09, 0.15);
  const crane = group(scene, n + 0.08, 0, rail),
    hoist = group(crane, 0, 0, a - rail);
  box(crane, steelDark, 0, 2.17, -0.55, 0.155, 0.125, 3.12);
  box(crane, honey, 0, 1.8, 0, 0.58, 0.46, 0.6);
  box(crane, night > 0.38 ? lamp : '#234b60', 0, 1.85, 0.315, 0.44, 0.22, 0.025);
  box(hoist, brass, 0, 2.14, 0, 0.36, 0.23, 0.28);
  const rope = cyl(hoist, metal, 0, 1.56, 0, 0.04, 1.2, 0.04);
  const hook = box(hoist, brass, 0, 1.35, 0, 0.62, 0.095, 0.2);
  function lift(x, z, y) {
    crane.position.x = x;
    hoist.position.z = z - rail;
    hook.position.y = y;
    rope.scale.y = 2.1 - y;
    rope.position.y = y + rope.scale.y / 2;
  }
  gantry.scale.y = 0.74;
  gantry.position.z = 0.07;
  batch(world, solid);
  batch(ripples, solid);
  batch(gantry, solid);

  // Mediterranean coastal freighter (ship=0..4; exact slots[] & deck geometry kept).
  const vessel = group(scene, c + 0.28, 0, top),
    deck = group(vessel);
  const half = (n + 0.25) / 2;
  for (let j = 0; j < 3; j++) {
    const length = half * 2 - 0.42 + j * 0.12,
      width = 1.38 + j * 0.115;
    const col = [metal, hulls[ship], cream][j];
    box(deck, col, 0, -0.26 + j * 0.207, 0, length, 0.218, width);
    for (const s of [-1, 1])
      cyl(deck, col, (length * 0.5 - 0.07) * s, -0.26 + j * 0.207, 0, 0.91, 0.217, width);
  }
  // Black rubber tire fenders hung along both hull sides (matching pristav_s4.webp)
  for (const s of [-1, 1]) {
    const fz = s * 0.78;
    for (let fx = -half + 1.05; fx <= half - 1.0; fx += 1.05) {
      cyl(deck, tire, fx, -0.02, fz, 0.26, 0.09, 0.26).rotation.x = PI / 2;
      cyl(deck, '#475560', fx, -0.02, fz + s * 0.04, 0.12, 0.03, 0.12).rotation.x = PI / 2;
    }
  }
  // Dark steel hold framed with warm timber deck coaming
  box(deck, '#8b613c', -0.32, 0.255, 0, n - 0.5, 0.06, 1.56);
  box(deck, metal, -0.32, 0.27, 0, n - 0.68, 0.07, 1.44);
  const cabin = half - 0.36;
  for (let j = 0; j < 2 + (ship === 2 ? 1 : 0); j++) {
    box(deck, cream, cabin, 0.43 + j * 0.34, 0, 0.78, 0.34, 1.33);
    for (const side of [-1, 1])
      for (let i = -1; i <= 1; i++)
        box(
          deck,
          night > 0.52 ? lamp : metal,
          cabin + i * 0.23,
          0.49 + j * 0.34,
          0.67 * side,
          0.16,
          0.13,
          0.024
        );
  }
  const bridgeTop = ship === 2 ? 1.31 : 0.975;
  box(deck, hulls[ship], cabin, bridgeTop, 0, 0.91, 0.091, 1.43);
  if (isWinter) box(deck, snow, cabin, bridgeTop + 0.055, 0, 0.88, 0.045, 1.38);
  for (let j = 0; j < 1 + Number(ship >= 3); j++) {
    cyl(deck, cream, cabin, 1.21, j * 0.55 - 0.28, 0.29, 0.51, 0.29);
    cyl(deck, hulls[ship], cabin, 1.28, j * 0.55 - 0.28, 0.3, 0.14, 0.3);
    cyl(deck, metal, cabin, 1.46, j * 0.55 - 0.28, 0.31, 0.14, 0.31);
  }
  // Wooden bow cargo derrick mast + angled bowsprit boom (clear of cargo slots)
  cyl(deck, wood, -half + 0.16, 0.72, 0, 0.068, 0.92, 0.068);
  const boom = box(deck, woodLite, -half - 0.12, 0.9, 0, 0.62, 0.048, 0.048);
  boom.rotation.z = -0.34;
  if (ship === 4) {
    cyl(deck, honey, -half, 1, 0, 0.046, 1.56, 0.046);
    box(deck, honey, -half + 0.25, 1.59, 0, 0.48, 0.28, 0.05);
  }
  if (ship === 1 || ship === 3) {
    for (let i = 0; i < ship; i++)
      box(deck, [red, honey, metal][i], cabin - 0.13, 1.08, 0.24 + i * 0.15, 0.45, 0.18, 0.13);
  }
  const slots = [],
    cols = Math.ceil(trucks.length / 2),
    slotW = (n - 0.84) / cols;
  for (let i = 0; i < trucks.length; i++) {
    const x = ((i % cols) - (cols - 1) / 2) * slotW - 0.33,
      z = i < cols ? -0.351 : 0.351;
    box(deck, '#6e939d', x, 0.313, z, slotW - 0.05, 0.032, 0.638);
    box(deck, '#adc7c8', x, 0.33, z, 0.093, 0.02, 0.28);
    box(deck, '#adc7c8', x, 0.33, z, 0.28, 0.02, 0.093);
    slots.push(new T.Vector3(x, 0.36, z));
  }
  for (let j = 0; j < 2; j++) {
    const z = (j === 0 ? -1 : 1) * 0.745;
    box(deck, hulls[ship], -0.32, 0.32, z, n - 0.6, 0.115, 0.057);
    for (let i = 0; i < n; i++) box(deck, cream, -half + 0.39 + i, 0.402, z, 0.066, 0.14, 0.09);
  }
  for (const z of [-0.53, 0.53]) box(deck, lamp, cabin + 0.29, 1.036, z, 0.14, 0.08, 0.19);
  cyl(deck, metal, -half + 0.02, 0.46, 0, 0.089, 0.37, 0.089);
  cyl(deck, cream, -half + 0.02, 0.65, 0, 0.122, 0.064, 0.122);
  batch(deck, solid);
  const arrow = flat({
    transparent: true,
    map: texture(g => {
      g.beginPath();
      g.moveTo(12, 48);
      g.lineTo(59, 48);
      g.lineTo(59, 16);
      g.lineTo(119, 64);
      g.lineTo(59, 112);
      g.lineTo(59, 80);
      g.lineTo(12, 80);
      g.closePath();
      g.lineWidth = 10;
      g.strokeStyle = '#142e43';
      g.stroke();
      g.fillStyle = 'white';
      g.fill();
    }),
  });
  const fleet = [],
    cargo = [],
    wheels = [];
  trucks.forEach((t, i) => {
    const g = group(scene),
      body = group(g),
      len = t.l,
      col = colors[i],
      cab = len / 2 - 0.421;
    fleet.push(g);
    wheels.push([]);
    decal(g, shadow, 0.03, 0.118, 0.043, len + 0.58, 1.27);
    box(body, tire, 0, 0.192, 0, len - 0.12, 0.15, 0.666);
    box(body, col, cab, 0.418, 0, 0.758, 0.492, 0.84);
    box(body, metal, cab + 0.024, 0.62, 0, 0.64, 0.31, 0.853);
    box(body, '#9bdef0', cab + 0.312, 0.63, 0, 0.14, 0.267, 0.75).rotation.z = 0.22;
    box(body, col, cab - 0.046, 0.79, 0, 0.59, 0.117, 0.883);
    box(body, cream, cab + 0.38, 0.274, 0, 0.07, 0.092, 0.818);
    decal(g, arrow, cab - 0.04, 0.853, 0, 0.57, 0.707);
    for (const s of [-1, 1]) {
      box(body, lamp, cab + 0.374, 0.418, 0.286 * s, 0.076, 0.109, 0.195);
      box(body, lamp, cab + 0.23, 0.854, 0.35 * s, 0.094, 0.035, 0.114);
      box(body, red, 0.042 - len / 2, 0.27, s * 0.27, 0.079, 0.119, 0.132);
      for (const x of [cab, 0.29 - len / 2, ...(len === 3 ? [0.69 - len / 2] : [])]) {
        const wheel = group(g, x, 0.203, s * 0.368);
        cyl(wheel, tire, 0, 0, 0, 0.353, 0.145, 0.353).rotation.x = PI / 2;
        cyl(wheel, cream, 0, 0, s * 0.081, 0.183, 0.027, 0.183).rotation.x = PI / 2;
        box(wheel, metal, 0, 0, s * 0.098, 0.115, 0.045, 0.02);
        wheels[i].push(wheel);
      }
    }
    const pack = group(g),
      size = len - 0.953,
      k = active[i % 4] ? i % 4 : 4,
      wood = k === 4;
    pack.position.set(-0.42, 0.288, 0);
    cargo.push(pack);
    box(pack, wood ? '#ba773d' : col, 0, 0.237, 0, size, 0.46, 0.802);
    for (const s of [-1, 1]) {
      box(pack, wood ? '#fee0a1' : cream, s * (size * 0.5 - 0.093), 0.261, 0, 0.076, 0.477, 0.832);
      for (let j = 0; j < len * 2 - 2; j++)
        box(
          pack,
          wood ? '#e59e55' : col,
          (j / (len * 2 - 3) - 0.5) * (size - 0.37),
          0.262,
          0.406 * s,
          0.065,
          0.388,
          0.043
        );
    }
    if (night > 0.1) decal(g, glow, cab + 0.485, 0.27, 0, 0.81, 0.82);
    if (wood) {
      for (const s of [-1, 1])
        box(pack, '#efd29a', 0, 0.497, 0, size - 0.1, 0.036, 0.08).rotation.y = (s * 0.62) / size;
    } else {
      box(pack, cream, 0, 0.475, 0, 0.77, 0.046, 0.74);
      const mark = group(pack, 0, 0.524, 0);
      if (k === 0) {
        for (let x = -1; x <= 1; x++)
          for (const z of [-1, 1]) box(mark, '#6f3726', x * 0.19, 0.01, 0.134 * z, 0.165, 0.075, 0.233);
        box(mark, red, -0.174, 0.058, 0, 0.29, 0.042, 0.55);
      } else if (k === 1) {
        for (const x of [-1, 1]) cyl(mark, '#87422a', x * 0.193, 0, -0.185, 0.202, 0.084, 0.202);
        cyl(mark, '#ce7639', 0, 0.034, 0, 0.485, 0.08, 0.485);
        for (const x of [-1, 1]) cyl(mark, tire, x * 0.087, 0.087, -0.044, 0.057, 0.036, 0.057);
        cyl(mark, '#f8cb85', 0, 0.083, 0.086, 0.2, 0.04, 0.2);
        cyl(mark, tire, 0, 0.116, 0.067, 0.074, 0.038, 0.074);
      } else if (k === 2) {
        for (const s of [-1, 1]) {
          cyl(mark, metal, s * 0.216, 0, 0.084, 0.269, 0.052, 0.269);
          cyl(mark, cream, s * 0.216, 0.03, 0.084, 0.166, 0.04, 0.166);
          box(mark, '#0086c7', s * 0.131, 0.058, 0, 0.081, 0.021, 0.34).rotation.y = s * 0.666;
        }
        box(mark, '#0086c7', 0, 0.061, -0.09, 0.27, 0.03, 0.064);
        box(mark, metal, 0.109, 0.082, -0.21, 0.16, 0.032, 0.047);
      } else {
        box(mark, '#366387', 0, 0.03, 0, 0.52, 0.064, 0.412);
        for (const s of [-1, 1]) box(mark, '#71ffec', s * 0.119, 0.074, 0, 0.097, 0.04, 0.144);
        box(mark, red, 0, 0, -0.255, 0.093, 0.072, 0.149);
      }
    }
    batch(body, solid);
    batch(pack, solid);
  });
  const targets = group(scene);
  const selectMat = flat({ color: 0xffec6b }),
    goalMat = flat({ color: 0x14ac69 }),
    moveMat = flat({ color: 0xf09820 });
  const marks = Array.from({ length: 10 }, () => {
    const g = group(targets);
    cyl(g, goalMat, 0, 0.14, 0, 0.875, 0.062, 0.875);
    decal(g, arrow, 0, 0.175, 0, 0.672, 0.684);
    return g;
  });
  const focus = group(targets);
  for (const s of [-1, 1]) {
    box(focus, selectMat, 0, 0.146, 0.47 * s, 1, 0.047, 0.061);
    box(focus, selectMat, 0.487 * s, 0.146, 0, 0.026, 0.047, 0.94);
  }
  function putOnDeck(i, k) {
    const pack = cargo[i];
    vessel.add(pack);
    pack.position.copy(slots[k]);
    pack.rotation.set(0, 0, 0);
    pack.scale.set(Math.min(1.48, (slotW - 0.078) / (trucks[i].l - 0.953)), 0.94, 0.729);
  }
  function show(board, loaded, selected = -1, hint = null) {
    focus.visible = false;
    marks.forEach(g => (g.visible = false));
    board.trucks.forEach((t, i) => {
      const g = fleet[i],
        pack = cargo[i];
      g.visible = !!t;
      if (!t) {
        putOnDeck(i, loaded.indexOf(i));
        return;
      }
      g.scale.setScalar(1);
      g.position.copy(mid(t));
      g.rotation.y = (-t.d * PI) / 2;
      g.add(pack);
      pack.position.set(-0.42, 0.288, 0);
      pack.rotation.set(0, 0, 0);
      pack.scale.setScalar(1);
      if (selected !== i) return;
      focus.visible = true;
      focus.position.copy(g.position);
      focus.rotation.y = g.rotation.y;
      focus.scale.x = t.l;
      const moves = hint ? [hint] : choices(board, i);
      moves.forEach((m, k) => {
        if (m.kind === 'turn') return;
        const mark = marks[k];
        mark.visible = true;
        mark.position.set(m.x, 0, m.y);
        mark.rotation.y = g.rotation.y + (m.by < 0 ? PI : 0);
        mark.children[0].material = m.kind === 'exit' ? goalMat : moveMat;
      });
    });
    draw();
  }
  function draw() {
    if (!dead) renderer.render(scene, camera);
  }
  let dead = false,
    animating = false,
    frame = 0,
    cancelTween,
    previous = 0;
  function tick(now) {
    if (dead || reduced) return;
    frame = requestAnimationFrame(tick);
    if (now - previous < 40) return;
    previous = now;
    ripples.position.x = 0.21 * Math.sin(now * 0.001);
    birds.forEach((g, i) => {
      g.position.x = ((now * 0.00057 + i * 3.3) % (n + 7)) - 3;
      g.position.y = 1 + 0.22 * Math.sin(now * 0.004 + i);
    });
    if (!animating) draw();
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h || dead) return;
    const centre = point(c, c - 1.42),
      angle = w / h > 1.05 ? 1.03 : 1.13;
    camera.position.copy(centre).add(new T.Vector3(0, 20 * Math.sin(angle), 20 * Math.cos(angle)));
    camera.lookAt(centre);
    camera.updateMatrixWorld();
    const extent = Math.max(((n + 4.18) * h) / w, (n + 6.6) * Math.sin(angle) + 0.48);
    camera.top = extent / 2;
    camera.bottom = -extent / 2;
    camera.right = (extent * w) / (2 * h);
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  tick(0);
  function project(x, z, y = 0) {
    const v = new T.Vector3(x, y, z).project(camera);
    return [((v.x + 1) * host.clientWidth) / 2, ((1 - v.y) * host.clientHeight) / 2];
  }
  function hit(px, py, board, selected, hint) {
    const [ox, oy] = project(0, 0),
      sx = project(1, 0)[0] - ox,
      sy = project(0, 1)[1] - oy;
    const x = (px - ox) / sx,
      z = (py - oy) / sy;
    const moves = hint ? [hint] : choices(board, selected);
    const target = moves.find(
      m => m.kind !== 'turn' && Math.abs(m.x - x) < 0.499 && Math.abs(m.y - z - 0.09) < 0.5
    );
    if (target) return { move: target };
    const i = board.trucks.findIndex(
      t => t && tiles(t).some(k => Math.abs((k % 8) - x) < 0.506 && Math.abs((k >> 3) - z - 0.27) < 0.518)
    );
    return { i, sx, sy };
  }
  function tween(ms, fn) {
    if (dead) return Promise.resolve();
    return new Promise(resolve => {
      let previousFrame = performance.now(),
        elapsed = 0,
        anim;
      cancelTween = () => {
        cancelAnimationFrame(anim);
        resolve();
      };
      function render(time) {
        // A slow frame or a background tab must not skip the entire crane lift.
        elapsed += Math.max(0, Math.min(85, time - previousFrame));
        previousFrame = time;
        const t = reduced ? 1 : clamp(elapsed / ms);
        if (!dead) {
          fn(t);
          draw();
        }
        if (dead || t === 1) {
          cancelTween = null;
          resolve();
        } else anim = requestAnimationFrame(render);
      }
      anim = requestAnimationFrame(render);
    });
  }

  function route(t) {
    const from = mid(t),
      p = from.clone();
    if (t.d % 2 === 0) p.x = t.d === 0 ? b : a;
    else p.z = t.d === 1 ? b : a;
    const stops = [from, p];
    const corners = [point(b, a), point(b, b), point(a, b), point(a, a)];
    const first = t.d === 3 ? (p.x > gate - 0.55 ? 0 : 4) : t.d + 1;
    stops.push(...corners.slice(first), point(dock + 0.32, a));
    // Replace each corner by a tangent arc so the cab leads through the bends.
    const curve = new T.CurvePath();
    let last = from;
    for (let i = 1; i < stops.length - 1; i++) {
      const v = stops[i],
        next = stops[i + 1];
      const radius = Math.min(0.59, v.distanceTo(last) * 0.49, v.distanceTo(next) * 0.49);
      const entry = v.clone().lerp(last, radius / v.distanceTo(last));
      const leave = v.clone().lerp(next, radius / v.distanceTo(next));
      curve.add(new T.LineCurve3(last, entry));
      curve.add(new T.QuadraticBezierCurve3(entry, v, leave));
      last = leave;
    }
    curve.add(new T.LineCurve3(last, stops.at(-1)));
    return curve;
  }
  async function animate(board, loaded, action) {
    const { i, kind } = action,
      t = board.trucks[i],
      g = fleet[i],
      start = mid(t),
      next = step(board, action);
    animating = true;
    show(board, loaded, i, action);
    if (!reduced) await tween(195, () => {});
    if (dead) return;
    targets.visible = false;
    const roll = dist => wheels[i].forEach(w => (w.rotation.z = -dist / 0.18));
    if (kind === 'turn') {
      const pivot = point(turn[0] + 0.5, turn[1] + 0.5),
        offset = start.clone().sub(pivot);
      await tween(650, k => {
        const angle = (smooth(k) * PI) / 2;
        // Keep the entire front and rear inside the four clear squares while turning.
        const fit = 1 / (Math.cos(angle) + Math.sin(angle));
        g.scale.setScalar(fit);
        g.rotation.y = (-t.d * PI) / 2 - angle;
        g.position
          .copy(offset)
          .multiplyScalar(fit)
          .applyAxisAngle(new T.Vector3(0, 1, 0), -angle)
          .add(pivot);
      });
    } else if (kind === 'move') {
      await tween(230 + 90 * Math.abs(action.by), k => {
        const dist = smooth(k) * action.by;
        g.position.copy(start).addScaledVector(vector(t.d), dist);
        roll(dist);
      });
    } else {
      const path = route(t),
        length = path.getLength();
      host.dataset.phase = 'drive';
      await tween(590 + length * 107, k => {
        const d = 0.6 * k + 0.4 * smooth(k),
          u = Math.min(1, d);
        g.position.copy(path.getPoint(u));
        const v = path.getTangent(u);
        g.rotation.y = -Math.atan2(v.z, v.x);
        roll(d * length);
        g.scale.setScalar(1 - 0.24 * clamp((d * length - 1) / 1.1));
      });
      if (dead) return;
      host.dataset.phase = 'lift';
      const pack = cargo[i];
      scene.attach(pack);
      const startPos = pack.position.clone(),
        end = slots[loaded.length].clone().add(vessel.position);
      const height = 0.548 * pack.scale.y,
        initialScale = pack.scale.clone();
      const finalScale = new T.Vector3(Math.min(1.48, (slotW - 0.078) / (t.l - 0.953)), 0.94, 0.729);
      await tween(260, k =>
        lift(
          n + 0.08 + (startPos.x - n - 0.08) * smooth(k),
          a,
          1.35 + (startPos.y + height - 1.35) * smooth(k)
        )
      );
      await tween(1160, k => {
        const travel = smooth(clamp((k - 0.23) / 0.51));
        const y =
          k < 0.5
            ? startPos.y + (1.37 - startPos.y) * smooth(clamp(k / 0.23))
            : 1.37 + (end.y - 1.37) * smooth(clamp((k - 0.74) / 0.26));
        pack.position.lerpVectors(startPos, end, travel);
        pack.position.y = y;
        pack.scale.lerpVectors(initialScale, finalScale, travel);
        lift(pack.position.x, pack.position.z, y + 0.548 * pack.scale.y);
        g.position.x = dock + 0.32 + smooth(clamp((k - 0.25) * 2)) * 2;
        if (k > 0.73) g.visible = false;
      });
      if (dead) return;
      putOnDeck(i, loaded.length);
      g.scale.setScalar(1);
      loaded.push(i);
      await tween(380, k => {
        const f = smooth(clamp((k - 0.23) / 0.77));
        lift(end.x + (n + 0.08 - end.x) * f, end.z + (a - end.z) * f, 0.88 + smooth(clamp(k * 3)) * 0.47);
      });
    }
    if (dead) return;
    targets.visible = true;
    animating = false;
    host.dataset.phase = 'ready';
    show(next, loaded);
    return next;
  }
  async function depart() {
    host.dataset.phase = 'sail';
    animating = true;
    await tween(1970, k => {
      vessel.position.z = top - smooth(clamp(k / 0.54)) * 2.17;
      vessel.position.x = c + 0.28 - (n + 5) * smooth(clamp((k - 0.38) / 0.62));
      vessel.rotation.y = -0.145 * Math.sin(k * PI);
    });
    animating = false;
  }
  function dispose() {
    dead = true;
    cancelTween?.();
    cancelAnimationFrame(frame);
    observer.disconnect();
    scene.traverse(m => {
      if (m.isInstancedMesh) m.dispose();
    });
    for (const a of [...shapes, ...assets, ...palette.values()]) a.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }
  return { show, hit, project, animate, depart, dispose };
}
