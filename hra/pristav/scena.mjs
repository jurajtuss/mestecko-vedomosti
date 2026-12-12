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
const hulls = ['#156582', '#11815f', '#285bd1', '#b8363e', '#e09414'];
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
export function createScene(host, r, ship, active, night) {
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
  const key = new T.DirectionalLight(0xffefd8, 2.1 - night * 0.72);
  key.position.set(-5, 12, 5);
  scene.add(
    key,
    new T.HemisphereLight(
      new T.Color('#fffbef').lerp(new T.Color('#9ab7fa'), night),
      0xb3a38b,
      1.96 - night * 0.3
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
    sheet = geometry(new T.PlaneGeometry());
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
  const cream = '#fff5d8',
    metal = '#294754',
    honey = '#ffb722',
    red = '#e84c35',
    tire = '#1b2c39';
  const world = group(scene),
    water = new T.Color('#28bdc3').lerp(new T.Color('#114268'), night);
  scene.background = water;
  // Small patches of reflected light on the water. Their positions stay fixed
  // with reduced motion, just like the gulls and the breakwater.
  const seaSurface = flat({
    map: texture(ctx => {
      const f = ctx.createRadialGradient(64, 64, 26, 64, 64, 68);
      f.addColorStop(0, night > 0.55 ? '#316e85' : '#65dcd3');
      f.addColorStop(0.58, night > 0.55 ? '#164969' : '#24bfc7');
      f.addColorStop(1, night > 0.55 ? '#113555' : '#1085a3');
      ctx.fillStyle = f;
      ctx.fillRect(0, 0, 128, 128);
    }),
  });
  decal(world, seaSurface, c, -0.49, c - 1.6, 19, 19);
  const ripples = group(scene),
    birds = [];
  for (let i = 1; i <= 240; i++) {
    const x = ((i * 17.53) % 24) - 10,
      z = ((i * 12.69) % 21) - 10;
    box(ripples, i % 3 ? '#75e4dd' : '#2daeb9', x, -0.4, z, 0.15 + (i % 7) * 0.067, 0.014, 0.028);
  }
  box(world, '#467580', c, -0.39, c, n + 3.85, 0.56, n + 3.85);
  box(world, '#ead3ac', c, -0.17, c, n + 3.76, 0.29, n + 3.76);
  box(world, '#566e79', c, -0.067, c, n + 2.99, 0.1, n + 2.99);
  box(world, '#f1ddb3', c, -0.02, c, n + 0.31, 0.06, n + 0.31);
  for (let x = 0; x < n; x++)
    for (let z = 0; z < n; z++) {
      box(world, (x + z) % 2 ? '#a7c7c9' : '#b8d5d3', x, 0.012, z, 0.96, 0.04, 0.96);
      for (const i of [-1, 1]) box(world, cream, x + 0.405 * i, 0.034, z + 0.403, 0.095, 0.006, 0.034);
    }
  for (const s of [-1, 1]) {
    const end = s === -1 ? a : b;
    for (let i = -1; i <= n; i++) {
      box(world, '#ffd57d', i, 0, end, 0.39, 0.012, 0.046);
      box(world, '#ffd57d', end, 0, i, 0.046, 0.012, 0.39);
      for (const j of [0, 0.5]) {
        box(
          world,
          (i % 2 === 0) === (j === 0) ? cream : '#ed7a46',
          i - 0.25 + j,
          0.03,
          end + 0.49 * s,
          0.49,
          0.11,
          0.14
        );
        box(
          world,
          (i % 2 === 0) === (j === 0) ? cream : '#ed7a46',
          end + 0.49 * s,
          0.03,
          i - 0.25 + j,
          0.14,
          0.11,
          0.49
        );
      }
    }
    for (const x of [a, b]) cyl(world, metal, x, 0.09, end, 0.17, 0.25, 0.17);
    for (let i = 0; i < 5; i++) box(world, '#d7e5df', a + 0.19 * i, 0.006, end + 0.26, 0.09, 0.01, 0.34);
  }
  if (turn) {
    const x = turn[0] + 0.5,
      z = turn[1] + 0.5;
    cyl(world, metal, x, 0.049, z, 1.99, 0.034, 1.99);
    cyl(world, honey, x, 0.067, z, 1.86, 0.02, 1.86);
    cyl(world, '#526493', x, 0.081, z, 1.73, 0.02, 1.73);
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
    box(g, '#f4af1d', 0, 0.33, 0, 0.83, 0.08, 0.83);
    for (let j = -1; j < 2; j++) box(g, tire, j * 0.255, 0.38, 0, 0.136, 0.03, 0.77).rotation.y = 0.23;
    for (const x of [-0.35, 0.35])
      for (const z of [-0.35, 0.35]) cyl(g, metal, x, 0.395, z, 0.08, 0.04, 0.08);
  }
  // Quay, timber edging, warehouse doors, lanterns and lighthouse.
  box(world, '#b68b63', c, -0.26, -2.16, n + 4, 0.4, 0.7);
  for (let i = 0; i < (n + 4) * 3; i++) box(world, '#e1ba86', -1.83 + i / 3, -0.03, -2.16, 0.306, 0.06, 0.65);
  function warehouse(x, z, size) {
    const g = group(world, x, 0, z);
    g.scale.setScalar(size);
    box(g, cream, 0, 0.4, 0, 1.6, 0.89, 1.12);
    for (const j of [-1, 1]) {
      box(g, metal, 0.36 * j, 1.15, 0.095, 0.34, 0.19, 0.32);
      box(g, night > 0.44 ? lamp : '#7ab5bf', 0.36 * j, 1.25, 0.095, 0.29, 0.04, 0.27);
    }
    for (const s of [-1, 1]) {
      const roof = box(g, '#d75b3d', 0, 0.96, 0.33 * s, 1.77, 0.12, 0.756);
      roof.rotation.x = s * 0.38;
      for (let j = -3; j <= 3; j++)
        box(g, '#f4834e', j * 0.25, 1.03, 0.33 * s, 0.047, 0.05, 0.74).rotation.x = s * 0.38;
      box(g, '#2b7286', s * 0.4, 0.3, 0.575, 0.64, 0.65, 0.06);
      for (let i = 0; i < 4; i++) box(g, '#76b4bb', s * 0.4, 0.13 + i * 0.11, 0.613, 0.57, 0.03, 0.018);
      box(g, lamp, s * 0.4, 0.74, 0.592, 0.32, 0.115, 0.04);
    }
  }
  for (const x of [-2.86, b + 1.58]) {
    box(world, '#be9c77', x, -0.31, c, 2.45, 0.54, 4.7);
    for (let j = 0; j < 3; j++) warehouse(x, c + (j - 1) * 1.48, 1);
  }
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? 0.25 + b : a - 0.21,
      z = i % 2 === 0 ? b + 1.29 : b + 1.72;
    const rock = cyl(world, i % 2 ? '#81928a' : '#a2b3a5', x, -0.26, z, 1.01 - i * 0.09, 0.5, 0.75);
    rock.rotation.x = 0.14;
    rock.rotation.z = 0.085;
  }
  const tower = group(world, -1.23, -0.25, top);
  cyl(tower, '#927a60', 0, 0, 0, 1.44, 0.5, 1.44);
  for (let i = 0; i < 4; i++)
    cyl(tower, i % 2 ? red : cream, 0, 0.4 + i * 0.315, 0, 0.79 - i * 0.07, 0.32, 0.79 - i * 0.07);
  cyl(tower, metal, 0, 1.55, 0, 0.8, 0.08, 0.8);
  cyl(tower, lamp, 0, 1.78, 0, 0.43, 0.45, 0.43);
  mesh(tower, geometry(new T.ConeGeometry(0.42, 0.36, 12)), red, 0, 2.14, 0, 1, 1, 1);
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
  // All four sides of the road feed the striped gateway on the north side.
  const gate = n - 2.27,
    dock = n - 0.64;
  for (const z of [-1.86, -0.642]) {
    box(world, metal, gate, 0.55, z, 0.12, 1.13, 0.14);
    for (let j = 0; j < 4; j++) box(world, honey, gate, 0.15 + j * 0.26, z, 0.132, 0.138, 0.152);
    box(world, lamp, gate, 1.18, z, 0.19, 0.15, 0.19);
  }
  box(world, '#117660', gate, 1.17, a, 0.2, 0.14, 1.24);
  const gantry = group(scene),
    rail = -1.945;
  for (const x of [-0.34, n + 0.08]) {
    box(gantry, metal, x, 0.17, rail, 0.42, 0.3, 0.31);
    box(gantry, honey, x, 1.11, rail, 0.154, 1.9, 0.18);
    box(gantry, '#ff912a', x, 1.94, rail, 0.3, 0.24, 0.25);
  }
  box(gantry, honey, c + 0.35, 2.07, rail, n + 0.74, 0.14, 0.12);
  for (let i = 0; i <= n * 2; i++)
    box(gantry, '#e78321', i * 0.5, 2.16, rail, 0.07, 0.29, 0.08).rotation.z = (i % 2 ? 1 : -1) * 1.11;
  box(gantry, '#ffcc39', c + 0.35, 2.25, rail, n + 0.74, 0.09, 0.13);
  const crane = group(scene, n + 0.08, 0, rail),
    hoist = group(crane, 0, 0, a - rail);
  box(crane, metal, 0, 2.17, -0.55, 0.145, 0.12, 3.12);
  box(crane, honey, 0, 1.8, 0, 0.56, 0.46, 0.59);
  box(crane, '#165269', 0, 1.85, 0.31, 0.43, 0.22, 0.025);
  box(hoist, honey, 0, 2.14, 0, 0.35, 0.23, 0.27);
  const rope = cyl(hoist, metal, 0, 1.56, 0, 0.04, 1.2, 0.04);
  const hook = box(hoist, '#ff9732', 0, 1.35, 0, 0.61, 0.09, 0.19);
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
  box(deck, hulls[ship], cabin, ship === 2 ? 1.31 : 0.975, 0, 0.91, 0.091, 1.43);
  for (let j = 0; j < 1 + Number(ship >= 3); j++) {
    cyl(deck, red, cabin, 1.21, j * 0.55 - 0.28, 0.29, 0.51, 0.29);
    cyl(deck, metal, cabin, 1.46, j * 0.55 - 0.28, 0.31, 0.14, 0.31);
  }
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
