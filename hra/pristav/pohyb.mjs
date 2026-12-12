// The front cell is the cab. x grows east, y grows south. A free exit is one move.
export const vectors = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
export const cell = (x, y) => y * 8 + x;
export function tiles(t) {
  const [dx, dy] = vectors[t.d];
  return Array.from({ length: t.l }, (_, j) => cell(t.x - j * dx, t.y - j * dy));
}
export function parking(n, rows, blocks = [], turn = null) {
  return {
    n,
    trucks: rows.map(([x, y, d, l = 2]) => ({ x, y, d, l })),
    blocks: blocks.map(([x, y]) => cell(x, y)),
    turn,
  };
}
export function valid(b) {
  const used = new Set(b.blocks);
  const inside = c => Number.isInteger(c) && c >= 0 && c % 8 < b.n && Math.floor(c / 8) < b.n;
  if (used.size !== b.blocks.length || b.blocks.some(c => !inside(c))) return false;
  if (b.turn) {
    const [x, y] = b.turn;
    if (x < 0 || y < 0 || x + 1 >= b.n || y + 1 >= b.n || [0, 1, 8, 9].some(i => used.has(cell(x, y) + i)))
      return false;
  }
  for (const t of b.trucks)
    if (t) {
      if (
        !vectors[t.d] ||
        ![2, 3].includes(t.l) ||
        !Number.isInteger(t.x) ||
        !Number.isInteger(t.y) ||
        t.x < 0 ||
        t.x >= b.n
      )
        return false;
      for (const c of tiles(t)) {
        if (!inside(c) || used.has(c)) return false;
        used.add(c);
      }
    }
  return true;
}
function occupied(b) {
  const a = new Uint8Array(64);
  for (const k of b.blocks) a[k] = 1;
  for (const t of b.trucks) if (t) for (const k of tiles(t)) a[k] = 1;
  return a;
}
export function choices(b, i, occ = occupied(b)) {
  const t = b.trucks[i],
    moves = [];
  if (!t) return moves;
  const { x, y, d, l } = t,
    [dx, dy] = vectors[d];
  for (const sign of [1, -1]) {
    for (let k = 1; ; k++) {
      const delta = sign === 1 ? k : 1 - l - k;
      const X = x + dx * delta,
        Y = y + dy * delta;
      if (X < 0 || Y < 0 || X >= b.n || Y >= b.n) {
        if (sign === 1) moves.push({ i, kind: 'exit', x: X, y: Y });
        break;
      }
      if (occ[cell(X, Y)]) break;
      moves.push({ i, kind: 'move', by: k * sign, x: X, y: Y });
    }
  }
  if (b.turn && l === 2) {
    const [a, c] = b.turn,
      near = (u, v) => u >= a && u <= a + 1 && v >= c && v <= c + 1;
    const k = cell(a, c);
    if (near(x, y) && near(x - dx, y - dy) && occ[k] + occ[k + 1] + occ[k + 8] + occ[k + 9] === 2)
      moves.push({ i, kind: 'turn', x: a + 1 - (y - c), y: c + (x - a) });
  }
  return moves;
}
function apply(b, m) {
  const trucks = b.trucks.slice(),
    t = trucks[m.i],
    [dx, dy] = vectors[t.d];
  trucks[m.i] =
    m.kind === 'exit'
      ? null
      : m.kind === 'turn'
        ? { ...t, x: m.x, y: m.y, d: (t.d + 1) % 4 }
        : { ...t, x: t.x + dx * m.by, y: t.y + dy * m.by };
  return { ...b, trucks };
}
export function step(b, m) {
  const allowed = choices(b, m.i).find(a => a.kind === m.kind && a.by === m.by);
  return allowed ? apply(b, allowed) : null;
}
// Any clear exit is safe to take immediately. Removing a vehicle only frees space.
// Each solution has a fixed number of exits, so breadth-first search on the
// remaining manoeuvres still gives the shortest total distance.
function clear(b, path) {
  let occ = occupied(b);
  for (;;) {
    let exit;
    for (let i = 0; i < b.trucks.length; i++) {
      const t = b.trucks[i];
      if (!t) continue;
      const [dx, dy] = vectors[t.d];
      let x = t.x + dx,
        y = t.y + dy;
      while (x >= 0 && x < b.n && y >= 0 && y < b.n && !occ[cell(x, y)]) {
        x += dx;
        y += dy;
      }
      if (x < 0 || x >= b.n || y < 0 || y >= b.n) {
        exit = { i, kind: 'exit', x, y };
        for (const k of tiles(t)) occ[k] = 0;
        path.push(exit);
        b = apply(b, exit);
        break;
      }
    }
    if (!exit) return b;
  }
}
function key(b) {
  return String.fromCharCode(...b.trucks.map(t => (t ? 1 + cell(t.x, t.y) * 4 + t.d : 0)));
}
export function solve(board, { limit = 12000, forwardOnly = false, noTurn = false } = {}) {
  const initial = [],
    start = clear(board, initial);
  const seen = new Set([key(start)]),
    queue = [[start, initial]];
  for (let head = 0; head < queue.length; head++) {
    if (head >= limit) return { status: 'limit' };
    const [b, path] = queue[head];
    if (!b.trucks.some(Boolean)) return { status: 'ok', path };
    const occ = occupied(b);
    for (let i = 0; i < b.trucks.length; i++)
      if (b.trucks[i]) {
        for (const m of choices(b, i, occ)) {
          if ((forwardOnly && m.by < 0) || (noTurn && m.kind === 'turn')) continue;
          const p = path.concat(m),
            next = clear(apply(b, m), p),
            k = key(next);
          if (seen.has(k)) continue;
          seen.add(k);
          if (!next.trucks.some(Boolean)) return { status: 'ok', path: p };
          queue.push([next, p]);
        }
      }
  }
  return { status: 'blocked' };
}
export const intro = [
  parking(5, [
    [3, 3, 0],
    [2, 2, 1],
    [0, 1, 2],
    [4, 2, 3],
  ]),
  parking(5, [
    [1, 4, 2, 3],
    [2, 2, 3],
    [1, 2, 0],
    [1, 1, 1],
    [2, 1, 2, 3],
  ]),
  parking(5, [
    [2, 3, 3],
    [1, 3, 3],
    [2, 1, 0],
    [3, 2, 1, 3],
    [3, 4, 2],
  ]),
];
