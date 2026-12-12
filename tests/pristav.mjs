import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parking, choices, step, valid, intro, solve, tiles, vectors } from '../hra/pristav/pohyb.mjs';
import {
  fresh,
  play,
  generate,
  undo,
  start,
  finish,
  available,
  rank,
  chooseShip,
  update,
  quota,
} from '../hra/pristav/pravidla.mjs';
import { patterns } from '../hra/pristav/zaklady.mjs';

const clone = o => JSON.parse(JSON.stringify(o));
const grid = (...trucks) => parking(5, trucks);
const status = b => {
  const s = solve(b);
  return s.status !== 'ok'
    ? s.status
    : s.path.length === b.trucks.filter(Boolean).length
      ? 'trivial'
      : 'puzzle';
};
function run(b, path) {
  for (const a of path) {
    assert(choices(b, a.i).some(m => m.kind === a.kind && m.by === a.by));
    b = step(b, a);
    assert(b && valid(b));
  }
  assert(b.trucks.every(t => !t));
}

for (const [d, [dx, dy]] of vectors.entries()) {
  const b = grid([2, 2, d]);
  const moves = choices(b, 0);
  assert.deepEqual(
    moves.map(m => m.by),
    [1, 2, undefined, -1]
  );
  assert.deepEqual(tiles(b.trucks[0]), [18, 18 - dx - 8 * dy]);
  assert(!step(b, { kind: 'move', by: -2, i: 0 }));
  assert(!step(b, { kind: 'move', by: 3, i: 0 }));
  const block = parking(5, [[2, 2, d]], [[2 + dx, 2 + dy]]);
  assert(!step(block, { i: 0, kind: 'exit' }));
  assert.deepEqual(
    choices(block, 0).map(m => m.by),
    [-1]
  );
  const r = { board: b, initial: b, history: [], moves: 0, loaded: [] };
  assert(play(r, moves[1]));
  assert.equal(r.moves, 1);
  assert(undo(r));
  assert.deepEqual(r.board, b);
}
assert(!valid(grid([1, 0, 0], [0, 0, 2])));
assert(!valid(grid([4, 0, 2, 3])));
const turn = parking(6, [[2, 2, 0]], [[4, 2]], [1, 2]);
const rotate = { kind: 'turn', i: 0 };
assert.equal(solve(turn, { noTurn: true }).status, 'blocked');
assert.equal(solve(turn).path[0].kind, 'turn');
assert.deepEqual(step(turn, rotate).trucks[0], { x: 2, y: 3, d: 1, l: 2 });
assert(!step(parking(6, [[2, 2, 0, 3]], [], [1, 2]), rotate));
assert(
  !step(
    parking(
      6,
      [
        [2, 2, 0],
        [3, 3, 0],
      ],
      [],
      [1, 2]
    ),
    rotate
  )
);
assert.equal(solve(turn, { limit: 0 }).status, 'limit');
for (const [i, b] of intro.entries()) {
  const plan = solve(b).path;
  assert.equal(plan.length, [4, 6, 7][i]);
  run(b, plan);
}
assert.equal(solve(intro[1], { forwardOnly: true }).status, 'blocked');
// 30 controls with known classification, separate from the generator.
for (let i = 0; i < 5; i++) {
  assert.equal(status(grid([1, i, 0])), 'trivial');
  assert.equal(status(grid([i, 3, 3])), 'trivial');
  assert.equal(status(grid([1, i, 0], [3, i, 2])), 'blocked');
  assert.equal(status(grid([i, 1, 1], [i, 3, 3])), 'blocked');
  assert.equal(status(parking(6, [[i + 1, 2, 0]], [[i + 1, 1]], [i, 2])), 'trivial');
  const row = parking(6, [[2, i, 0]], [[4, i]], [1, i]);
  assert.equal(status(row), 'puzzle');
  assert.equal(solve(row, { noTurn: true }).status, 'blocked');
}
console.log('PASS 30 controls, collision/rotation, 3 tutorials');
for (const [level, bank] of patterns.entries()) {
  for (const [rows, blocks, pivot] of bank) {
    const board = parking(level ? 6 : 5, rows, blocks, pivot);
    const plan = solve(board, { limit: 600 });
    assert.equal(plan.status, 'ok');
    run(board, plan.path);
    assert(
      level < 2
        ? plan.path.length - rows.length === level + 1
        : plan.path.length - rows.length >= 3 && plan.path.some(m => m.kind === 'turn')
    );
  }
  const different = new Set();
  let fallback = 0,
    limits = 0,
    gen = 0,
    ms = 0,
    max = 0;
  const extras = new Set();
  for (let seed = 0; seed < 100; seed++) {
    const t = performance.now(),
      p = generate(level, seed),
      b = p.board;
    gen += performance.now() - t;
    fallback += Number(p.fallback);
    limits += p.limits;
    different.add(JSON.stringify(b));
    assert(valid(b));
    assert.equal(b.n, level ? 6 : 5);
    assert.equal(new Set(b.trucks.map(t => t.d)).size, 4);
    assert(b.trucks.length >= [4, 6, 8][level] && b.trucks.length <= [5, 7, 10][level]);
    assert(level !== 2 || (b.turn && b.blocks.length > 0));
    const before = performance.now(),
      solution = solve(b),
      dt = performance.now() - before;
    max = Math.max(max, dt);
    ms += dt;
    assert.equal(solution.path.length, p.min);
    run(b, solution.path);
    const extra = p.min - b.trucks.length;
    extras.add(extra);
    assert(
      level < 2 ? extra === level + 1 : extra >= 3 && extra <= 6 && solution.path.some(m => m.kind === 'turn')
    );
    if (!level && !seed) assert.deepEqual(generate(level, seed), p);
  }
  console.log('PASS 100 puzzles', level, {
    different: different.size,
    fallback,
    limits,
    extra: [...extras],
    avgGenerationMs: gen / 100,
    avgSolveMs: ms / 100,
    maxSolveMs: max,
  });
}
const profile = () => ({
  mince: 10,
  vystavba: { land: [{ id: 'pristav', progress: 12 }] },
  tovarne3d: {},
  prijemBudov: { same: true },
});
const addLines = (p, n) => {
  for (let i = 1; i <= 4; i++) p.tovarne3d['F' + i] = { stock: 976, time: 1000, active: i <= n ? {} : null };
};
assert(!available({}));
assert(!available({ vystavba: { land: [{ id: 'pristav', progress: 11 }] } }));
const old = { priebeh: profile() };
assert(update(old, 0, h => start(h, 0, 'one', 6)));
assert(!update(old, 0, h => play(h.round, solve(h.round.board).path[0])));
assert.deepEqual(clone(old), old);
for (const steps of [1, 2, 3, 4]) {
  const h = fresh();
  start(h, 0, 'D', 1);
  const r = h.round;
  while (r.board.trucks.filter(Boolean).length > steps) assert(play(r, solve(r.board).path[0]));
  const before = clone(r.board),
    count = r.moves;
  assert(play(r, null, true));
  assert.equal(r.moves - count, Math.min(3, steps));
  assert(!play(r, null, true));
  if (steps > 3) {
    assert(undo(r));
    assert.deepEqual(r.board, before);
    assert.equal(r.moves, count);
    assert(r.helped);
    assert(play(r, solve(r.board).path[0]));
    assert(undo(r, true));
    assert(r.helped);
    assert(!play(r, null, true));
  } else {
    assert(!undo(r));
    assert(finish(profile(), h, 'D', '2026-12-10'));
    assert(!h.receipt.anchor);
  }
}
function complete(p, h, level, id, day, plus = 0) {
  assert(start(h, level, id, 45));
  const r = h.round;
  const actions = solve(r.board).path;
  assert(!finish(p, h, id, day));
  for (const m of actions) {
    const before = clone(r);
    assert(play(r, m));
    if (r.board.trucks.some(Boolean)) {
      assert(undo(r));
      assert.deepEqual(r, before);
      assert(play(r, m));
    }
  }
  r.moves += plus;
  const prev = p.mince,
    stores = JSON.stringify([p.tovarne3d, p.prijemBudov]);
  assert(finish(p, h, id, day));
  assert(!finish(p, h, id, day));
  assert.equal(JSON.stringify([p.tovarne3d, p.prijemBudov]), stores);
  assert.equal(p.mince - prev, h.receipt.award);
  return h.receipt.award;
}
for (let n = 0; n <= 4; n++)
  for (const order of [
    [0, 0, 0],
    [1, 1, 1],
    [2, 2, 2],
    [0, 1, 2],
    [2, 1, 0],
  ]) {
    const h = fresh(),
      p = profile();
    h.count = 3;
    addLines(p, n);
    const today = '2026-12-12';
    for (let k = 0; k < 3; k++) {
      assert.equal(complete(p, h, order[k], 't' + k, today), 60 + 10 * order[k] + 5 * n);
      assert(h.receipt.anchor);
    }
    assert.equal(h.earned, 180 + 10 * order.reduce((a, b) => a + b) + 15 * n);
    assert(h.earned <= 300);
    assert.equal(complete(p, h, 2, 'training', today), 0);
    assert.equal(h.count, 7);
    assert.equal(complete(p, h, 1, 'past', '2026-12-11'), 0);
    assert.equal(quota(h, today), 0);
    addLines(p, 4 - n);
    assert.equal(complete(p, h, 0, 'tomorrow', '2026-12-13'), 60 + 5 * (4 - n));
  }
for (const level of [0, 1, 2]) {
  const h = fresh();
  h.count = 3;
  for (let extra = 2; extra <= 4; extra++) {
    complete(profile(), h, level, 'e' + extra, '2026-12-12', extra);
    assert.equal(h.receipt.anchor, extra <= (level ? 3 : 2));
  }
}
for (const [i, n] of [1, 5, 15, 35, 70].entries()) {
  const h = fresh();
  h.count = n - 1;
  assert.equal(rank(h.count), i);
  assert(!chooseShip(h, i));
  h.count++;
  assert.equal(rank(h.count), i + 1);
  assert(chooseShip(h, i));
  assert.equal(h.ship, i);
}
const text = vm.runInNewContext(
  readFileSync(new URL('../hra/pristav/texty.js', import.meta.url), 'utf8') + ';PortText'
);
for (const [k, v] of Object.entries(text.rows)) {
  assert.equal(v.split('|').length, 7, k);
  assert(
    v.split('|').every(x => x.trim()),
    k
  );
}
console.log('PASS dispatcher, economy, old profile, replay, anchors, 5 ships, 7 dictionaries');
