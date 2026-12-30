import assert from 'node:assert/strict';
import {runtime, config, read} from './vlna1-runtime.mjs';

const {run} = runtime(7331);
run(read('katalog.js'), 'katalog.js');
run(read('hra/tovarne/pravidla.js'), 'tovarne/pravidla.js');
run(read('hra/lang/prvy-dom.js'), 'lang/prvy-dom.js');

const {V, F, R, valid, msg, plotMsg, titleOf} = run(`({
  V: MestoStavba,
  F: FactoryRules,
  R: pravidlaOdmenMatematiky,
  valid: platnyHernyStav,
  msg: spravaStavby,
  plotMsg: spravaParcely,
  titleOf: nazovStavby,
})`);

const DAY = '2026-12-30';
const HOUR = 3600000;
const ALL_HOUSES = ['06', ...Array.from({length: 30}, (_, i) => String(i + 1).padStart(2, '0')).filter(id => id !== '06')];

function makeState({
  domy = 33,
  tovarne = 12,
  stadion = 5,
  draha = 10,
  auto = 10,
  levels = {},
  facilityWork = undefined,
  land = [],
  mince = 50000,
  tovarne3d = undefined,
} = {}) {
  const vystavba = {
    steps: {domy, auto, draha, tovarne, stadion},
    partial: {domy: 0, auto: 0, draha: 0, tovarne: 0, stadion: 0},
    district: {sever: 1, juhozapad: 1, juhovychod: 1},
    levels: {...levels},
    ...(facilityWork ? {facilityWork: JSON.parse(JSON.stringify(facilityWork))} : {}),
    land: JSON.parse(JSON.stringify(land)),
    carUp: 0,
    permitsUsed: 0,
    vouchersUsed: 0,
    grade: 'lower',
    tasks: {math: 100, factory: 100, chemistry: 100, repeats: 0, fixes: 0, streak: 0, runs: 0, badges: []},
    subjects: {},
  };
  return {
    verzia: 7,
    revizia: 1,
    nastavenia: {...config('sk', 4), zvuk: true},
    odpovedK02: null,
    cakajuce: {otazka: null, bonus: null, skuska: null, nakup: null},
    posledne: {otazka: null, bonus: null, skuska: null, nakup: null},
    priebeh: {
      mince,
      hviezdy: 100,
      prvyDom: null,
      postaveneDomy: ALL_HOUSES.slice(),
      dom06: {level: 1, pets: [], activated: false, firstPet: false, bought: {}, paint: {}},
      urovenDomu: 1,
      ozdoby: {},
      ...(tovarne3d ? {tovarne3d: JSON.parse(JSON.stringify(tovarne3d))} : {}),
      vystavba,
    },
  };
}

function advanceBranchStep(state, branch, subject = 'logika') {
  const r = R({uroven: 1, odmietnutePostupy: 0});
  state.priebeh.denneOdmeny = {datum: DAY, mince: 0, kroky: 0};
  state.priebeh.vystavba.partial[branch] = r.prahKroku - 1;
  const res = V.answer(state.priebeh, subject, branch, true, r, DAY);
  assert.ok(res.krok, `Expected step completion on branch ${branch}`);
  assert.ok(valid(state), 'State must remain valid v7');
  return res;
}

// 1. Factories F1-F4: blocked at steps.tovarne=11, progressive 3-step upgrades L1->L5 + settle on completion
{
  const s11 = makeState({tovarne: 11});
  assert.equal(V.upgrade(s11.priebeh.vystavba, 'F1').ready, false);
  assert.equal(V.buy(s11.priebeh, {type: 'upgrade', id: 'F1', method: 'coins', expected: 1, price: 300}), null);

  const now = Date.now();
  const activeF1 = {rev: 1, groups: 0, cells: {}, wires: [], color: 0, failures: 0, active: {ok: true}, stock: 0, time: now - 4 * HOUR};
  const st = makeState({tovarne: 12, mince: 50000, tovarne3d: {F1: activeF1}});
  const q1 = V.upgrade(st.priebeh.vystavba, 'F1');
  assert.equal(q1.ready, true);
  assert.equal(q1.progressive, true);
  assert.equal(q1.inProgress, false);

  const bought = V.buy(st.priebeh, {type: 'upgrade', id: 'F1', method: 'coins', expected: 1, price: 300});
  assert.ok(bought);
  st.priebeh = bought;
  assert.equal(st.priebeh.mince, 49700);
  assert.equal(st.priebeh.vystavba.levels.F1 || 1, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(st.priebeh.vystavba.facilityWork.F1)), {target: 2, done: 0});
  // Active factory production must NOT be settled until step 3/3 finishes
  assert.equal(st.priebeh.tovarne3d.F1.stock, 0);
  // Double-buy and premature L2->L3 must be rejected
  assert.equal(V.buy(st.priebeh, {type: 'upgrade', id: 'F1', method: 'coins', expected: 1, price: 300}), null);
  assert.equal(V.buy(st.priebeh, {type: 'upgrade', id: 'F1', method: 'coins', expected: 2, price: 600}), null);

  const g0 = V.ciele(st).find(g => g.vetva === 'tovarne');
  assert.equal(g0.id, 'F1');
  assert.equal(g0.faza, 0);
  assert.equal(g0.celkom, 3);
  assert.equal(g0.stoji, true);
  assert.deepEqual(JSON.parse(JSON.stringify(g0.prestavba)), {facility: 'F1', from: 1, to: 2});

  const r1 = advanceBranchStep(st, 'tovarne', 'anglictina');
  assert.equal(r1.stavba.id, 'F1');
  assert.equal(r1.stavba.faza, 1);
  assert.equal(r1.stavba.prestavba.hotovo, false);
  assert.equal(st.priebeh.vystavba.levels.F1 || 1, 1);
  assert.ok(msg(r1.stavba, st.nastavenia).includes('L2') && msg(r1.stavba, st.nastavenia).includes('1/3'));

  advanceBranchStep(st, 'tovarne', 'anglictina');
  assert.equal(st.priebeh.vystavba.levels.F1 || 1, 1);

  const r3 = advanceBranchStep(st, 'tovarne', 'anglictina');
  assert.equal(r3.stavba.prestavba.hotovo, true);
  assert.equal(st.priebeh.vystavba.levels.F1, 2);
  assert.equal(st.priebeh.vystavba.facilityWork, undefined);
  // Active factory stock MUST have settled at L1 rate (>= 4h * rate(F1, 1) = 4h * 4)
  assert.ok(st.priebeh.tovarne3d.F1.stock >= 4 * HOUR * F.rate('F1', 1) - 1000, `Unexpected stock: ${st.priebeh.tovarne3d.F1.stock}`);
  assert.ok(msg(r3.stavba, st.nastavenia).includes('Hotovo!') && msg(r3.stavba, st.nastavenia).includes('L2'));

  // F1 L2->L3 unlocks immediately, independent of F2-F4
  for (const [lvl, price] of [[2, 600], [3, 1000], [4, 1500]]) {
    const q = V.upgrade(st.priebeh.vystavba, 'F1');
    assert.equal(q.level, lvl);
    assert.equal(q.ready, true);
    st.priebeh = V.buy(st.priebeh, {type: 'upgrade', id: 'F1', method: 'coins', expected: lvl, price});
    for (let k = 0; k < 3; k++) advanceBranchStep(st, 'tovarne', 'anglictina');
    assert.equal(st.priebeh.vystavba.levels.F1, lvl + 1);
  }
  assert.equal(V.upgrade(st.priebeh.vystavba, 'F1'), null, 'F1 must stop at L5');
  assert.equal(V.upgrade(st.priebeh.vystavba, 'F2').level, 1, 'F2 stays independent at L1');
}

// 2. Stadium STD: blocked at 4, ready at 5, progressive 5-step upgrades L1->L5 & unlocks trening at 10
{
  const s4 = makeState({stadion: 4});
  assert.equal(V.upgrade(s4.priebeh.vystavba, 'STD').ready, false);

  const st = makeState({stadion: 5, mince: 50000});
  assert.equal(V.unlocked(st.priebeh.vystavba, {vetva: 'stadion', prah: 10}), false);
  for (const [lvl, price] of [[1, 1200], [2, 2000], [3, 3500], [4, 5500]]) {
    const q = V.upgrade(st.priebeh.vystavba, 'STD');
    assert.equal(q.level, lvl);
    assert.equal(q.cost, price);
    assert.equal(q.ready, true);
    st.priebeh = V.buy(st.priebeh, {type: 'upgrade', id: 'STD', method: 'coins', expected: lvl, price});
    assert.equal(st.priebeh.vystavba.levels.STD || 1, lvl);
    for (let k = 0; k < 5; k++) {
      const r = advanceBranchStep(st, 'stadion', 'logika');
      assert.equal(r.stavba.id, 'STD');
      assert.equal(r.stavba.celkom, 5);
      assert.equal(r.stavba.faza, k + 1);
      const txt = msg(r.stavba, st.nastavenia);
      assert.ok(txt.includes(`L${lvl + 1}`) && txt.includes(`${k + 1}/5`), txt);
    }
    assert.equal(st.priebeh.vystavba.levels.STD, lvl + 1);
    assert.equal(st.priebeh.vystavba.facilityWork, undefined);
    if (lvl === 1) {
      assert.equal(st.priebeh.vystavba.steps.stadion, 10);
      assert.equal(V.unlocked(st.priebeh.vystavba, {vetva: 'stadion', prah: 10}), true, 'trening must unlock at 10 steps');
    }
  }
  assert.equal(V.upgrade(st.priebeh.vystavba, 'STD'), null, 'STD must stop at L5');
}

// 3. Land plots: breh -> unlocks pristav, parallel facility+plot, okruh, trening
{
  const st = makeState({tovarne: 12, mince: 50000});
  st.priebeh = V.buy(st.priebeh, {type: 'land', id: 'breh', method: 'coins', price: 1500});
  assert.ok(st.priebeh);
  const gBreh = V.ciele(st).find(g => g.vetva === 'tovarne');
  assert.equal(gBreh.id, 'breh');
  assert.equal(gBreh.parcela, true);
  assert.equal(gBreh.faza, 0);
  assert.equal(gBreh.celkom, 12);
  assert.equal(titleOf('breh', st.nastavenia), 'Priemyselný breh');

  // Parallel: buy F1 L1->L2 while breh is 0/12 -> F1 takes priority, each step advances BOTH
  st.priebeh = V.buy(st.priebeh, {type: 'upgrade', id: 'F1', method: 'coins', expected: 1, price: 300});
  assert.equal(V.ciele(st).find(g => g.vetva === 'tovarne').id, 'F1');
  for (let i = 1; i <= 3; i++) {
    const r = advanceBranchStep(st, 'tovarne', 'anglictina');
    assert.equal(r.stavba.id, 'F1');
    assert.equal(r.parcela, 'breh');
    assert.equal(r.postupParcely, i);
  }
  assert.equal(st.priebeh.vystavba.levels.F1, 2);
  // Switches seamlessly back to breh at 3/12
  const gBack = V.ciele(st).find(g => g.vetva === 'tovarne');
  assert.equal(gBack.id, 'breh');
  assert.equal(gBack.parcela, true);
  assert.equal(gBack.faza, 3);

  // Step 4 -> steps.tovarne === 16 -> pristav unlocks!
  advanceBranchStep(st, 'tovarne', 'anglictina');
  assert.equal(st.priebeh.vystavba.steps.tovarne, 16);
  assert.equal(V.unlocked(st.priebeh.vystavba, {vetva: 'tovarne', prah: 16}), true);
  st.priebeh = V.buy(st.priebeh, {type: 'land', id: 'pristav', method: 'coins', price: 2500});
  assert.ok(st.priebeh);

  // Finish breh (4 -> 12) -> dalsiaParcela === 'pristav'
  let last = null;
  for (let i = 5; i <= 12; i++) last = advanceBranchStep(st, 'tovarne', 'anglictina');
  assert.equal(last.stavba, undefined, 'plot-only step must not emit bogus result.stavba');
  assert.equal(last.parcela, 'breh');
  assert.equal(last.postupParcely, 12);
  assert.equal(last.parcelaHotovo, true);
  assert.equal(last.dalsiaParcela, 'pristav');
  assert.ok(plotMsg(last, st.nastavenia).includes('Hotovo!') && plotMsg(last, st.nastavenia).includes('Prístav'));

  // Finish okruh and trening
  st.priebeh = V.buy(st.priebeh, {type: 'land', id: 'okruh', method: 'coins', price: 3500});
  assert.equal(V.ciele(st).find(g => g.vetva === 'draha').id, 'okruh');
  for (let i = 1; i <= 12; i++) last = advanceBranchStep(st, 'draha', 'prirodoveda');
  assert.equal(last.parcelaHotovo, true);
  assert.equal(V.ciele(st).find(g => g.vetva === 'draha'), undefined);

  st.priebeh.vystavba.steps.stadion = 10;
  st.priebeh = V.buy(st.priebeh, {type: 'land', id: 'trening', method: 'coins', price: 5000});
  assert.equal(V.ciele(st).find(g => g.vetva === 'stadion').id, 'trening');
  for (let i = 1; i <= 12; i++) last = advanceBranchStep(st, 'stadion', 'logika');
  assert.equal(last.parcelaHotovo, true);
  assert.equal(V.ciele(st).find(g => g.vetva === 'stadion'), undefined);
}

// 4. Backward compatibility, invalid facilityWork guard, and GAR/TR untouched
{
  const legacy5 = makeState({
    levels: {GAR: 5, TR: 5, F1: 5, F2: 5, F3: 5, F4: 5, STD: 5},
    land: ['breh', 'pristav', 'okruh', 'trening'].map(id => ({id, progress: 12, paid: true})),
  });
  for (const id of ['F1', 'F2', 'F3', 'F4', 'STD', 'GAR', 'TR']) assert.equal(V.upgrade(legacy5.priebeh.vystavba, id), null);
  assert.equal(V.ciele(legacy5).length, 0);

  const legacyF1L2 = makeState({tovarne: 12, levels: {F1: 2}});
  const qL2 = V.upgrade(legacyF1L2.priebeh.vystavba, 'F1');
  assert.equal(qL2.level, 2);
  assert.equal(qL2.target, 3);
  assert.equal(qL2.ready, true);

  for (const bad of [{target: 1, done: 0}, {target: 6, done: 0}, {target: 2, done: -1}, {target: 2, done: 3}, {target: 2, done: 0, _base: 2}]) {
    const sBad = makeState({tovarne: 12, levels: {F1: bad._base || 1}, facilityWork: {F1: {target: bad.target, done: bad.done}}});
    assert.equal(V.upgrade(sBad.priebeh.vystavba, 'F1').inProgress, false);
    assert.equal(V.ciele(sBad).find(g => g.vetva === 'tovarne'), undefined);
  }

  // GAR and TR remain non-progressive
  const garTr = makeState({auto: 12, draha: 12});
  assert.equal(V.upgrade(garTr.priebeh.vystavba, 'GAR').progressive, undefined);
  assert.equal(V.upgrade(garTr.priebeh.vystavba, 'GAR').ready, true);
  assert.equal(V.upgrade(garTr.priebeh.vystavba, 'TR').progressive, undefined);
  assert.equal(V.upgrade(garTr.priebeh.vystavba, 'TR').ready, true);
}

console.log('PASS tests/prevadzky-a-pozemky.mjs: F1-F4 settle+L1-L5, STD L1-L5+trening, breh+pristav parallel, okruh, legacy v7, invalid guard, GAR/TR intact');
