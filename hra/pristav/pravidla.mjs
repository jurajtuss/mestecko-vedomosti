import { parking, valid, choices, step, solve, intro } from './pohyb.mjs';
import { patterns } from './zaklady.mjs';

export const thresholds = [1, 5, 15, 35, 70];
export const bases = [60, 70, 80];
export const rank = count => thresholds.filter(n => count >= n).length;
export const available = p => p?.vystavba?.land?.some(a => a.id === 'pristav' && a.progress === 12) === true;
export const lines = p => ['F1', 'F2', 'F3', 'F4'].map(id => !!p.tovarne3d?.[id]?.active);
export const fresh = () => ({
  rev: 0,
  round: null,
  receipt: null,
  count: 0,
  anchors: 0,
  cargo: [0, 0, 0, 0, 0],
  ship: 0,
  day: '',
  paid: 0,
  earned: 0,
});
export function quota(h, day) {
  if (day < h.day) return 0; // Do not reopen an earlier paid day on clock rollback.
  return day === h.day ? 3 - h.paid : 3;
}
export function generate(level, seed) {
  const n = level ? 6 : 5,
    bank = patterns[level];
  const rand = k => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed * k) / 4294967296);
  };
  // Mix neighbouring seeds before choosing the base layout.
  seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  const base = bank[rand(bank.length)];
  let [rows, blocks, turn] = base;
  const rot = ([x, y]) => [n - 1 - y, x];
  for (let k = rand(4); k--;) {
    rows = rows.map(([x, y, d, l]) => [...rot([x, y]), (d + 1) % 4, l]);
    blocks = blocks.map(rot);
    if (turn) turn = [n - 2 - turn[1], turn[0]];
  }
  const b = parking(n, rows, blocks, turn);
  // Perturb parking positions, load lengths and orientations. Keep the
  // original rotated puzzle as a bounded fallback, verified by the same solver.
  let limits = 0;
  for (let attempt = 0; attempt <= 5; attempt++) {
    let trial = b;
    if (attempt < 5) {
      for (let j = 0; j < 3; j++) {
        const i = rand(rows.length),
          t = trial.trucks[i];
        const moves = choices(trial, i).filter(m => m.kind === 'move');
        if (moves.length && rand(2)) trial = step(trial, moves[rand(moves.length)]);
        else {
          const trucks = trial.trucks.slice();
          trucks[i] = { ...t, l: 5 - t.l };
          if (valid({ ...trial, trucks })) trial = { ...trial, trucks };
        }
      }
    }
    const plan = solve(trial, { limit: 600 });
    if (plan.status === 'limit') limits++;
    if (plan.status !== 'ok') continue;
    const extra = plan.path.length - rows.length;
    if (level < 2 ? extra !== level + 1 : extra < 3 || extra > 6 || !plan.path.some(m => m.kind === 'turn'))
      continue;
    return { board: trial, min: plan.path.length, fallback: attempt === 5, limits };
  }
  throw Error('Invalid harbour pattern');
}
export function start(h, level, id, seed) {
  if (h.round || !Number.isInteger(level) || !bases[level] || h.receipt?.id === id || !id) return false;
  const tutorial = h.count < 3 ? h.count : -1;
  if (tutorial >= 0) level = 0;
  const b = intro[tutorial],
    { board, min } = b ? { board: b, min: solve(b).path.length } : generate(level, seed);
  h.round = {
    id,
    level,
    tutorial,
    initial: board,
    board,
    min,
    history: [],
    loaded: [],
    moves: 0,
    helped: false,
  };
  h.receipt = null;
  return true;
}
export function play(r, move, dispatch = false) {
  if (!r?.board.trucks.some(Boolean) || (dispatch && r.helped)) return false;
  let board = r.board;
  const actions = dispatch ? solve(board).path?.slice(0, 3) : [move];
  if (!actions?.length) return false;
  const loaded = r.loaded.slice();
  for (const a of actions) {
    if (!a || !(board = step(board, a))) return false;
    if (a.kind === 'exit') loaded.push(a.i);
  }
  // One history entry for the dispatcher's entire intervention.
  r.history.push({ actions, before: r.board, count: r.loaded.length });
  r.moves += actions.length;
  r.loaded = loaded;
  r.board = board;
  if (dispatch) r.helped = true;
  return true;
}
export function undo(r, restart = false) {
  if (!r?.history.length || !r.board.trucks.some(Boolean)) return false;
  if (restart) {
    r.history = [];
    r.moves = 0;
    r.loaded = [];
    r.board = r.initial;
  } else {
    const prev = r.history.pop();
    r.board = prev.before;
    r.loaded.length = prev.count;
    r.moves -= prev.actions.length;
  }
  return true;
}
export function chooseShip(h, index) {
  if (!Number.isInteger(index) || index < 0 || index >= rank(h.count)) return false;
  h.ship = index;
  return true;
}
export function finish(p, h, id, day) {
  const r = h.round;
  if (
    !r ||
    id !== r.id ||
    h.receipt?.id === id ||
    r.board.trucks.some(Boolean) ||
    r.loaded.length !== r.initial.trucks.length ||
    new Set(r.loaded).size !== r.loaded.length
  )
    return false;
  const active = lines(p),
    paid = quota(h, day) > 0,
    base = paid ? bases[r.level] : 0;
  const bonus = paid ? active.filter(Boolean).length * 5 : 0;
  const award = base + bonus;
  if (paid && day === h.day && h.earned + award > 300) return false;
  const balance = (p.mince ?? 0) + award;
  if (!Number.isFinite(balance) || balance < 0 || balance > Number.MAX_SAFE_INTEGER) return false;
  if (day > h.day) {
    h.day = day;
    h.paid = 0;
    h.earned = 0;
  }
  if (paid) {
    h.paid++;
    h.earned += award;
    p.mince = (p.mince ?? 0) + award;
  }
  const anchor = !r.helped && r.moves <= r.min + (r.level === 0 ? 2 : 3);
  if (anchor) h.anchors++;
  h.count++;
  for (const i of r.loaded) h.cargo[active[i % 4] ? i % 4 : 4]++;
  h.receipt = {
    id,
    base,
    bonus,
    award,
    anchor,
    moves: r.moves,
    level: r.level,
    day,
    loaded: r.loaded.length,
  };
  h.round = null;
  return true;
}
// Run inside the town's locked read-modify-write operation, never on a UI snapshot.
export function update(profile, rev, action) {
  const p = profile.priebeh,
    h = p.pristav3d ?? fresh();
  if (!available(p) || h.rev !== rev || !action(h, p, profile)) return null;
  h.rev++;
  p.pristav3d = h;
  return p;
}
