import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

const ctx = {
  console,
  Math,
  Number,
  Object,
  Array,
  Set,
  Map,
  Boolean,
  String,
  Infinity,
  isFinite,
  window: {},
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);

for (const rel of [
  "katalog.js",
  "hra/js/chodza.js",
  "hra/js/obyvatelia.js",
  "hra/js/ostrov-auta.js",
]) {
  const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
  vm.runInContext(code, ctx, { filename: rel });
}
const { MestoObyvatelia, MestoAuta, MESTO_DATA } = vm.runInContext(
  "({ MestoObyvatelia, MestoAuta, MESTO_DATA: window.MESTO_DATA })",
  ctx,
);

const RES_30 = Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, "0"));
const FAC_7 = ["GAR", "TR", "F1", "F2", "F3", "F4", "STD"];

function makeLevels(resIds, facIds = [], lvl = 1) {
  const out = {};
  for (const id of resIds) out[id] = lvl;
  for (const id of facIds) out[id] = lvl;
  return out;
}

const segs = MESTO_DATA.roads.segments;
assert.ok(Array.isArray(segs) && segs.length >= 20, "expected island road segments");

// --- MestoAuta checks ---
assert.equal(MestoAuta.RESIDENTIAL_IDS.length, 30);
assert.deepEqual(Array.from(MestoAuta.RESIDENTIAL_IDS), RES_30);
assert.equal(MestoAuta.allResidentialBuilt(null), false);
assert.equal(MestoAuta.allResidentialBuilt({}), false);
assert.equal(MestoAuta.allResidentialBuilt(makeLevels(["06"])), false);
assert.equal(MestoAuta.allResidentialBuilt(makeLevels(RES_30.slice(0, 29), FAC_7)), false);
assert.equal(MestoAuta.allResidentialBuilt({ ...makeLevels(RES_30), "30": 0 }), false);
assert.equal(MestoAuta.allResidentialBuilt({ ...makeLevels(RES_30.slice(0, 29)), extra: 5 }), false);
assert.equal(MestoAuta.allResidentialBuilt(makeLevels(RES_30)), true);
assert.equal(MestoAuta.allResidentialBuilt(makeLevels(RES_30, FAC_7)), true);

assert.equal(MestoAuta.targetCount(segs, {}, false, true), 0, "Day 1 -> 0 cars");
assert.equal(MestoAuta.targetCount(segs, makeLevels(["06"]), false, true), 0, "1 house -> 0 cars");
assert.equal(
  MestoAuta.targetCount(segs, makeLevels(RES_30.slice(0, 15), ["GAR"]), false, true),
  0,
  "15 houses + GAR -> 0 cars",
);
assert.equal(
  MestoAuta.targetCount(segs, makeLevels(RES_30.slice(0, 29), FAC_7), false, true),
  0,
  "36 buildings missing 30 -> 0 cars",
);
assert.equal(
  MestoAuta.targetCount(segs, { ...makeLevels(RES_30), "30": 0 }, false, true),
  0,
  "residential 30 = 0 -> 0 cars",
);
assert.equal(
  MestoAuta.targetCount(segs, makeLevels(RES_30), false, true),
  4,
  "30 residential only (day) -> 4 cars",
);
assert.equal(
  MestoAuta.targetCount(segs, makeLevels(RES_30), true, true),
  2,
  "30 residential only (night) -> 2 cars",
);
assert.equal(
  MestoAuta.targetCount(segs, makeLevels(RES_30, FAC_7), false, true),
  4,
  "37/37 buildings (day) -> 4 cars",
);
assert.equal(
  MestoAuta.targetCount(segs, makeLevels(RES_30, FAC_7), true, true),
  2,
  "37/37 buildings (night) -> 2 cars",
);

// --- MestoObyvatelia checks ---
assert.equal(MestoObyvatelia.TOTAL_BUILDINGS, 37);
assert.deepEqual(
  Array.from(MestoObyvatelia.ROSTER, r => r.id),
  ["pekar", "dievca", "pan", "babka", "pani", "chlapec"],
  "ROSTER order matches story unlock order",
);

assert.equal(
  MestoObyvatelia.countBuildings({ "06": 1, GAR: 2, bogus: 5, "00": 1, "31": 1, "01": 0, "02": -1 }),
  2,
  "countBuildings counts only real 37 building IDs > 0",
);
assert.equal(MestoObyvatelia.targetCount(null, false), 0);
assert.equal(MestoObyvatelia.targetCount({}, false), 0, "Day 1 -> 0 residents");
assert.equal(MestoObyvatelia.targetCount(makeLevels(["01"]), false), 0, "Without 06 -> 0 residents");
assert.equal(MestoObyvatelia.targetCount(makeLevels(RES_30, FAC_7), true), 0, "Night -> 0 residents");

const noBellIds = ["06", ...RES_30.filter(id => id !== "06" && id !== "02" && id !== "04")];
const ordered37 = [...noBellIds, "02", "04", ...FAC_7];
const expectedByCount = [
  [1, 1],
  [2, 1],
  [3, 2],
  [9, 2],
  [10, 3],
  [15, 3],
  [16, 4],
  [23, 4],
  [24, 5],
  [36, 5],
  [37, 6],
];
for (const [n, want] of expectedByCount) {
  const lvl = {};
  for (const id of ordered37.slice(0, n)) lvl[id] = 1;
  assert.equal(MestoObyvatelia.countBuildings(lvl), n, `count == ${n}`);
  assert.equal(MestoObyvatelia.targetCount(lvl, false), want, `${n} buildings -> ${want} residents`);
  const active = Array.from(MestoObyvatelia.ROSTER.slice(0, want), r => r.id);
  if (n >= 1) assert.ok(active.includes("pekar"), `pekar active at ${n}`);
  if (n >= 16) assert.ok(active.includes("babka"), `babka active at ${n}`);
  if (n === 37) assert.ok(active.includes("chlapec"), "chlapec active at 37/37");
  if (n < 37) assert.ok(!active.includes("chlapec"), `chlapec not active yet at ${n}`);
}

// Missing "30" with all 7 facilities = 36 buildings -> 5 residents
const missing30 = makeLevels(RES_30.slice(0, 29), FAC_7);
assert.equal(MestoObyvatelia.countBuildings(missing30), 36);
assert.equal(MestoObyvatelia.targetCount(missing30, false), 5);

// Early bell tower (02 or legacy 04) guarantees dievca (count >= 2)
assert.equal(MestoObyvatelia.targetCount(makeLevels(["06", "02"]), false), 2, "06+02 -> 2 (pekar+dievca)");
assert.equal(MestoObyvatelia.targetCount(makeLevels(["06", "04"]), false), 2, "06+04 -> 2 (pekar+dievca)");

// Extra non-building keys must not inflate resident count
assert.equal(
  MestoObyvatelia.targetCount({ "06": 1, "01": 1, foo: 5, bar: 5, park: 5 }, false),
  1,
  "Extra keys do not inflate resident count",
);

console.log("HOTFIX AUTA + OBYVATELIA PRAVIDLA PASS");
