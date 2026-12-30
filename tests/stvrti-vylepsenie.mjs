import assert from 'node:assert/strict';
import {runtime, config, read} from './vlna1-runtime.mjs';

const {run} = runtime(4242);
run(read('katalog.js'), 'katalog.js');
run(read('hra/lang/prvy-dom.js'), 'lang/prvy-dom.js');

const {V, H, R, valid, rules, msg, cityObj} = run(`({
  V: MestoStavba,
  H: HouseRules,
  R: pravidlaOdmenMatematiky,
  valid: platnyHernyStav,
  rules: typeof PODKLADY_STAVBY !== 'undefined' ? PODKLADY_STAVBY : null,
  msg: spravaStavby,
  cityObj: OBVODY,
})`);

const DAY = '2026-12-30';
const SEVER = ['01', '02', '03', '04', '05', '07', '08', '09', '10'];
const JZ = ['11', '12', '13', '14', '15', '16', '17', '18', '19', '20'];
const JV = ['21', '22', '23', '24', '25', '26', '27', '28', '29', '30'];
const ALL_HOUSES = [...SEVER, ...JZ, ...JV];

function makeState({domy = 33, tovarne = 3, district = {}, districtWork = undefined, mince = 50000, vouchers = 0, homeLevel = 1} = {}) {
  const vystavba = {
    steps: {domy, auto: 0, draha: 0, tovarne, stadion: 0},
    partial: {domy: 0, auto: 0, draha: 0, tovarne: 0, stadion: 0},
    district: {...district},
    ...(districtWork ? {districtWork: JSON.parse(JSON.stringify(districtWork))} : {}),
    levels: {},
    land: [],
    carUp: 0,
    permitsUsed: 0,
    vouchersUsed: 0,
    grade: 'lower',
    tasks: {
      math: vouchers >= 1 ? 300 : 0,
      factory: vouchers >= 2 ? 300 : 0,
      chemistry: vouchers >= 3 ? 150 : 0,
      repeats: 0,
      fixes: vouchers >= 4 ? 60 : 0,
      streak: 0,
      runs: 0,
      badges: vouchers >= 5 ? Array.from({length: 10}, (_, i) => 'b' + i) : [],
    },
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
      postaveneDomy: ['06', ...ALL_HOUSES.slice(0, Math.min(29, domy))],
      dom06: {level: homeLevel, pets: [], activated: false, firstPet: false, bought: {}, paint: {}},
      urovenDomu: homeLevel,
      ozdoby: {},
      vystavba,
    },
  };
}

function advanceOneStep(state, expectedHouse) {
  const rec = state.priebeh.matematika || {uroven: 1, odmietnutePostupy: 0};
  const r = R(rec);
  state.priebeh.denneOdmeny = {datum: DAY, mince: 0, kroky: 0};
  state.priebeh.vystavba.partial.domy = r.prahKroku - 1;
  const res = V.answer(state.priebeh, 'matematika', 'domy', true, r, DAY);
  assert.ok(res.krok, `Expected step completion for ${expectedHouse}`);
  assert.equal(res.stavba?.id, expectedHouse, `Expected house ${expectedHouse}`);
  assert.ok(valid(state), 'State must remain valid v7');
  return res;
}

// 1. L1 requires 33 steps + 1 factory before Sever L1->L2 is ready
{
  const s32 = makeState({domy: 32, tovarne: 3});
  const u32 = V.upgrade(s32.priebeh.vystavba, 'sever');
  assert.equal(u32.level, 1);
  assert.equal(u32.target, 2);
  assert.equal(u32.steps, 33);
  assert.equal(u32.ready, false);
  assert.equal(u32.inProgress, false);
  assert.equal(V.buy(s32.priebeh, {type: 'upgrade', id: 'sever', method: 'coins', expected: 1, price: 500}), null);

  const sNoFact = makeState({domy: 33, tovarne: 2});
  assert.equal(V.upgrade(sNoFact.priebeh.vystavba, 'sever').ready, false);
  assert.equal(V.buy(sNoFact.priebeh, {type: 'upgrade', id: 'sever', method: 'coins', expected: 1, price: 500}), null);

  const s33 = makeState({domy: 33, tovarne: 3});
  assert.equal(V.upgrade(s33.priebeh.vystavba, 'sever').ready, true);
}

// 2. Buying Sever L1->L2 (coins) and Juhozapad L1->L2 (voucher) stays progressive & guards double buy
{
  const st = makeState({domy: 33, tovarne: 3, mince: 1000, vouchers: 1, homeLevel: 3});
  const boughtSever = V.buy(st.priebeh, {type: 'upgrade', id: 'sever', method: 'coins', expected: 1, price: 500});
  assert.ok(boughtSever);
  st.priebeh = boughtSever;
  assert.equal(st.priebeh.mince, 500);
  assert.equal(st.priebeh.vystavba.district.sever || 1, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(st.priebeh.vystavba.districtWork.sever)), {target: 2, done: 0});
  assert.equal(V.upgrade(st.priebeh.vystavba, 'sever').inProgress, true);
  assert.equal(V.upgrade(st.priebeh.vystavba, 'sever').ready, false);
  assert.equal(V.upgrade(st.priebeh.vystavba, 'sever').nextHouse, '01');
  // Double-buy and premature L2->L3 must be rejected
  assert.equal(V.buy(st.priebeh, {type: 'upgrade', id: 'sever', method: 'coins', expected: 1, price: 500}), null);
  assert.equal(V.buy(st.priebeh, {type: 'upgrade', id: 'sever', method: 'coins', expected: 2, price: 800}), null);
  // Every Sever house is still L1; house 06 remains at its own homeLevel (3)
  const v0 = V.view(st.priebeh);
  for (const h of SEVER) assert.equal(v0.urovneObjektov[h], 1, `House ${h} should still be L1`);
  assert.equal(v0.urovneObjektov['06'], 3);
  assert.ok(valid(st));

  // Voucher purchase on Juhozapad
  const boughtJZ = V.buy(st.priebeh, {type: 'upgrade', id: 'juhozapad', method: 'voucher', expected: 1, price: 0});
  assert.ok(boughtJZ);
  st.priebeh = boughtJZ;
  assert.equal(st.priebeh.mince, 500);
  assert.equal(V.vouchers(st.priebeh.vystavba), 0);
  assert.deepEqual(JSON.parse(JSON.stringify(st.priebeh.vystavba.districtWork.juhozapad)), {target: 2, done: 0});

  // Check ciele() picks Sever 01 first, skipping 06 later
  const goals0 = V.ciele(st).filter(g => g.vetva === 'domy');
  assert.equal(goals0.length, 1);
  assert.equal(goals0[0].id, '01');
  assert.equal(goals0[0].celkom, 9);
  assert.equal(goals0[0].faza, 0);
  assert.equal(goals0[0].stoji, true);
  assert.deepEqual(JSON.parse(JSON.stringify(goals0[0].prestavba)), {district: 'sever', from: 1, to: 2});

  // Advance all 9 houses of Sever (01..05, 07..10)
  for (let i = 0; i < SEVER.length; i++) {
    const id = SEVER[i];
    const res = advanceOneStep(st, id);
    const view = V.view(st.priebeh);
    assert.equal(view.urovneObjektov[id], 2, `House ${id} should become L2`);
    assert.equal(view.urovneObjektov['06'], 3, 'House 06 must stay independent');
    for (let j = i + 1; j < SEVER.length; j++) {
      assert.equal(view.urovneObjektov[SEVER[j]], 1, `House ${SEVER[j]} should still be L1`);
    }
    const line = msg(res.stavba, st.nastavenia);
    assert.ok(line.includes('L2') && line.includes(`${i + 1}/9`), line);
    if (i < SEVER.length - 1) {
      assert.equal(res.stavba.prestavba.hotovo, false);
      assert.equal(res.stavba.dalsi, SEVER[i + 1]);
    } else {
      assert.equal(res.stavba.prestavba.hotovo, true);
      assert.ok(line.includes('Hotovo!') && line.includes('Sever'), line);
      assert.equal(st.priebeh.vystavba.district.sever, 2);
      assert.equal(st.priebeh.vystavba.districtWork.sever, undefined);
      // Next target automatically moves to Juhozapad house 11
      assert.equal(res.stavba.dalsi, '11');
    }
  }
}

// 3. Sever L2->L3 unlocks immediately once Sever finishes L2 (with >=2 factories), independent of JZ & JV
{
  const st = makeState({domy: 42, tovarne: 6, district: {sever: 2}, mince: 5000});
  const up = V.upgrade(st.priebeh.vystavba, 'sever');
  assert.equal(up.level, 2);
  assert.equal(up.target, 3);
  assert.equal(up.ready, true);
  assert.equal(V.upgrade(st.priebeh.vystavba, 'juhozapad').level, 1);
  assert.equal(V.upgrade(st.priebeh.vystavba, 'juhovychod').level, 1);
}

// 4. Full progression L1 -> L2 -> L3 -> L4 -> L5 for all 3 districts
{
  const st = makeState({domy: 33, tovarne: 12, mince: 50000});
  for (const [dist, list] of [['sever', SEVER], ['juhozapad', JZ], ['juhovychod', JV]]) {
    for (const [lvl, price] of [[1, 500], [2, 800], [3, 1300], [4, 2000]]) {
      const q = V.upgrade(st.priebeh.vystavba, dist);
      assert.equal(q.level, lvl);
      assert.equal(q.target, lvl + 1);
      assert.equal(q.cost, price);
      assert.equal(q.ready, true);
      st.priebeh = V.buy(st.priebeh, {type: 'upgrade', id: dist, method: 'coins', expected: lvl, price});
      assert.ok(st.priebeh);
      for (const h of list) advanceOneStep(st, h);
      assert.equal(st.priebeh.vystavba.district[dist], lvl + 1);
      assert.equal(st.priebeh.vystavba.districtWork, undefined);
      for (const h of list) assert.equal(V.view(st.priebeh).urovneObjektov[h], lvl + 1);
    }
    assert.equal(V.upgrade(st.priebeh.vystavba, dist), null, `${dist} must stop at L5`);
  }
  assert.equal(V.ciele(st).filter(g => g.vetva === 'domy').length, 0);
}

// 5. Backward compatibility: legacy L5 save & Juraj's live L2 save
{
  const legacy5 = makeState({domy: 33, tovarne: 12, district: {sever: 5, juhozapad: 5, juhovychod: 5}});
  for (const h of ALL_HOUSES) assert.equal(V.view(legacy5.priebeh).urovneObjektov[h], 5);
  for (const d of Object.keys(cityObj)) assert.equal(V.upgrade(legacy5.priebeh.vystavba, d), null);

  const jurajL2 = makeState({domy: 33, tovarne: 6, district: {sever: 2, juhozapad: 2, juhovychod: 2}, mince: 2000});
  for (const h of ALL_HOUSES) assert.equal(V.view(jurajL2.priebeh).urovneObjektov[h], 2);
  for (const d of Object.keys(cityObj)) {
    const u = V.upgrade(jurajL2.priebeh.vystavba, d);
    assert.equal(u.level, 2);
    assert.equal(u.target, 3);
    assert.equal(u.cost, 800);
    assert.equal(u.ready, true);
  }
  jurajL2.priebeh = V.buy(jurajL2.priebeh, {type: 'upgrade', id: 'sever', method: 'coins', expected: 2, price: 800});
  assert.ok(jurajL2.priebeh);
  assert.equal(V.ciele(jurajL2).find(g => g.vetva === 'domy').id, '01');
  advanceOneStep(jurajL2, '01');
  assert.equal(V.view(jurajL2.priebeh).urovneObjektov['01'], 3);
  assert.equal(V.view(jurajL2.priebeh).urovneObjektov['02'], 2);
}

// 6. Corrupted districtWork entries are safely ignored
{
  for (const bad of [{target: 1, done: 0}, {target: 6, done: 0}, {target: 2, done: -1}, {target: 2, done: 9}, {target: 2, done: 0, _base: 2}]) {
    const st = makeState({domy: 33, tovarne: 3, district: {sever: bad._base || 1}, districtWork: {sever: {target: bad.target, done: bad.done}}});
    assert.equal(V.upgrade(st.priebeh.vystavba, 'sever').inProgress, false);
    assert.equal(V.ciele(st).filter(g => g.vetva === 'domy').length, 0);
  }
}

console.log('PASS tests/stvrti-vylepsenie.mjs: L1 gate, progressive Sever/JZ/JV L1->L5, vouchers, legacy L2/L5, invalid districtWork guard');
