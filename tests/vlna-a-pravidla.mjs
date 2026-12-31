import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runtime, config, read } from "./vlna1-runtime.mjs";
import { createGarageLoader } from "../hra/js/garaz-kos.mjs";
import "../preteky/stav-otazok-kos.js";
import { project } from "../preteky/kos-preteky.mjs";

const { run } = runtime(3982);
run(read("hra/js/pravidla/spolocny-kos.js"));
const hasFactoryRules = run('typeof FactoryRules !== "undefined"');
if (!hasFactoryRules) {
  run(read("hra/tovarne/pravidla.js"));
}
const { mix, newGame, stavba, factory } = run(
  "({ mix: MestoMix, newGame: novyHernyStav, stavba: MestoStavba, factory: FactoryRules })"
);

function makeProfile(lang = "sk", grade = 4, day = "2026-12-22") {
  const s = newGame();
  Object.assign(s.nastavenia, config(lang, grade));
  s.priebeh = {
    mince: 200,
    hviezdy: 0,
    postaveneDomy: ["06"],
    denneOdmeny: { datum: day, mince: 0, kroky: 0 },
  };
  mix.migrate(s);
  s.priebeh.vystavba = stavba.city(s.priebeh);
  s.priebeh.vystavba.steps.domy = 6;
  s.priebeh.vystavba.steps.auto = 1;
  return s;
}

function openCard(s, branch = "domy", day = "2026-12-22") {
  mix.open(s, branch, s.priebeh.mix.feedback?.id ?? null, day);
  const a = mix.active(s);
  assert.ok(a, `expected active question (${branch}, ${day})`);
  const q = mix.question(s, a);
  assert.ok(q?.why, `missing why for ${a.zadanie.idOtazky}`);
  return { a, q };
}

function pickFor(q, correct) {
  if (correct) {
    return q.kind === "poskladaj"
      ? q.tokens
      : q.answers.length === 1
      ? q.answers[0]
      : q.answers;
  }
  if (q.kind === "chyba") return q.tokens.find((t) => !q.answers.includes(t));
  if (q.kind === "poskladaj") return [...q.tokens].reverse();
  if (q.kind === "slabiky") return q.tokens.join("");
  return q.options.find((x) => !q.answers.includes(x));
}

function answer(s, branch, correct, day) {
  const { a, q } = openCard(s, branch, day);
  const val = pickFor(q, correct);
  assert.ok(mix.submit(s, branch, a.id, val, day), `submit failed for ${a.zadanie.idOtazky}`);
  return { a, f: s.priebeh.mix.feedback };
}

// 1. R01: 50-question 4-stuck-card simulation across SK grades 2, 4, 7 (seeds 3982, 3984, 3987)
for (const [grade, seed] of [
  [2, 3982],
  [4, 3984],
  [7, 3987],
]) {
  run(`Math.random = nahodaSoSemienkom(${seed})`);
  const s = makeProfile("sk", grade, "2026-12-22");
  const stuck = new Set();
  const seen = new Map();
  let regularCount = 0;
  let returns = 0;
  let firstPenalties = 0;
  let repeatPenalties = 0;
  let warmUps = 0;
  while (regularCount < 50) {
    const { a } = openCard(s, "domy", "2026-12-22");
    if (a.kind !== "regular") {
      answer(s, "domy", true, "2026-12-22");
      continue;
    }
    const qid = a.zadanie.idOtazky;
    const isWarm = Boolean(a.zadanie.pomocnyKrok);
    if (isWarm) warmUps++;
    const isReturn = Boolean(a.zadanie.navrat);
    if (isReturn) returns++;
    if (!isWarm && stuck.size < 4) stuck.add(qid);
    const shouldMiss = !isWarm && stuck.has(qid);
    const { f } = answer(s, "domy", !shouldMiss, "2026-12-22");
    seen.set(qid, (seen.get(qid) || 0) + 1);
    if (shouldMiss) {
      if (!isReturn) {
        assert.equal(f.zmenaMinci, -2, `first miss should cost 2 coins (grade ${grade})`);
        firstPenalties++;
      } else {
        assert.equal(f.zmenaMinci, 0, `repeated miss must cost 0 coins (grade ${grade}, ${qid})`);
        repeatPenalties++;
      }
    }
    regularCount++;
  }
  assert.equal(stuck.size, 4);
  assert.ok(seen.size >= 36, `expected >=36 distinct out of 50 for grade ${grade}, got ${seen.size}`);
  assert.ok(returns <= 14, `expected <=14 returns out of 50 for grade ${grade}, got ${returns}`);
  assert.equal(firstPenalties, 4);
  assert.ok(repeatPenalties > 0, `expected repeated misses exercised for grade ${grade}`);
  assert.ok(warmUps >= 4, `expected easier warm-up cards after 2nd misses for grade ${grade}, got ${warmUps}`);
  for (const id of stuck) {
    assert.ok(
      s.priebeh.mix.repairs.some((r) => r.task.idOtazky === id),
      `stuck question ${id} missing from repairs`
    );
  }
}

// 2. R01: Detailed lifecycle of 1st miss -> 2nd miss (warm-up) -> 3rd miss (next day) -> next-day fix
{
  run("Math.random = nahodaSoSemienkom(1741)");
  const s = makeProfile("sk", 4, "2026-12-22");
  const { a: firstA, f: f1 } = answer(s, "domy", false, "2026-12-22");
  const hardId = firstA.zadanie.idOtazky;
  assert.equal(f1.zmenaMinci, -2);
  assert.equal(f1.chybyOtazky, 1);
  assert.equal(s.priebeh.mix.repairs[0].due, s.priebeh.mix.order + 3);
  assert.equal(s.priebeh.mix.easierNext, undefined);

  // Advance until hardId returns and miss it a 2nd time
  let f2 = null;
  for (let i = 0; i < 12; i++) {
    const { a } = openCard(s, "domy", "2026-12-22");
    if (a.kind !== "regular") {
      answer(s, "domy", true, "2026-12-22");
      continue;
    }
    const miss = a.zadanie.idOtazky === hardId;
    const res = answer(s, "domy", !miss, "2026-12-22");
    if (miss) {
      f2 = res.f;
      break;
    }
  }
  assert.ok(f2, "hardId should have returned for 2nd attempt");
  assert.equal(f2.zmenaMinci, 0);
  assert.equal(f2.chybyOtazky, 2);
  assert.ok(s.priebeh.mix.easierNext, "2nd miss must queue easierNext");
  const r2 = s.priebeh.mix.repairs.find((r) => r.task.idOtazky === hardId);
  assert.equal(r2.due, s.priebeh.mix.order + 7);
  assert.equal(r2.unfixed, true);

  // Next regular card must be the easier warm-up step
  const { a: warmA, f: warmF } = answer(s, "domy", true, "2026-12-22");
  assert.equal(warmA.zadanie.pomocnyKrok, true);
  assert.equal(warmF.pomocnyKrok, true);

  // Advance until hardId returns and miss it a 3rd time -> deferred to next day (no due)
  let f3 = null;
  for (let i = 0; i < 20; i++) {
    const { a } = openCard(s, "domy", "2026-12-22");
    if (a.kind !== "regular") {
      answer(s, "domy", true, "2026-12-22");
      continue;
    }
    const miss = a.zadanie.idOtazky === hardId;
    const res = answer(s, "domy", !miss, "2026-12-22");
    if (miss) {
      f3 = res.f;
      break;
    }
  }
  assert.ok(f3, "hardId should have returned for 3rd attempt");
  assert.equal(f3.zmenaMinci, 0);
  assert.equal(f3.chybyOtazky, 3);
  const r3 = s.priebeh.mix.repairs.find((r) => r.task.idOtazky === hardId);
  assert.ok(!("due" in r3), "3rd miss must wait until next day without same-day due");
  assert.equal(r3.unfixed, true);

  // Confirm hardId does NOT return again on the same day across 8 new questions
  for (let i = 0; i < 8; i++) {
    const { a } = openCard(s, "domy", "2026-12-22");
    assert.notEqual(a.zadanie.idOtazky, hardId, "3rd-miss card must rest until next day");
    answer(s, "domy", true, "2026-12-22");
  }

  // Next day: hardId returns and fixing it increments both tasks.repeats and tasks.fixes
  const beforeRep = s.priebeh.vystavba.tasks.repeats;
  const beforeFix = s.priebeh.vystavba.tasks.fixes;
  const { a: nextDayA } = answer(s, "domy", true, "2026-12-23");
  assert.equal(nextDayA.zadanie.idOtazky, hardId);
  assert.equal(s.priebeh.vystavba.tasks.repeats, beforeRep + 1);
  assert.equal(s.priebeh.vystavba.tasks.fixes, beforeFix + 1);
  assert.equal(s.priebeh.mix.repairs.length, 0);
}

// 3. R01: 7-day x 15-question stress profile (SK grade 2, 5 stuck cards)
{
  run("Math.random = nahodaSoSemienkom(1741)");
  const s = makeProfile("sk", 2, "2026-12-20");
  const stuck = new Set();
  let day7Returns = 0;
  let coinsStartDay7 = 0;
  let coinsEndDay7 = 0;
  for (let d = 0; d < 7; d++) {
    const day = `2026-12-${String(20 + d).padStart(2, "0")}`;
    if (d === 6) coinsStartDay7 = s.priebeh.mince;
    for (let qIdx = 0; qIdx < 15; qIdx++) {
      const { a } = openCard(s, "domy", day);
      if (a.kind !== "regular") {
        answer(s, "domy", true, day);
        continue;
      }
      const id = a.zadanie.idOtazky;
      const isWarm = Boolean(a.zadanie.pomocnyKrok);
      if (!isWarm && stuck.size < 5) stuck.add(id);
      if (d === 6 && a.zadanie.navrat) day7Returns++;
      answer(s, "domy", isWarm || !stuck.has(id), day);
    }
    if (d === 6) coinsEndDay7 = s.priebeh.mince;
  }
  assert.ok(day7Returns <= 4, `day 7 returns should be <= 4/15, got ${day7Returns}`);
  assert.ok(
    coinsEndDay7 >= coinsStartDay7,
    `coins should not drain on day 7 (${coinsStartDay7} -> ${coinsEndDay7})`
  );
}

// 4. R02: Direct upgrade targeting for facilities (F2 vs F1) and districts (juhozapad vs sever)
{
  const s = makeProfile("sk", 4, "2026-12-22");
  const allHouses = ["06", ...Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, "0")).filter((x) => x !== "06")];
  s.priebeh.mince = 10000;
  s.priebeh.postaveneDomy = allHouses;
  s.priebeh.vystavba.steps = { domy: 33, auto: 10, draha: 10, tovarne: 12, stadion: 5 };
  s.priebeh.vystavba.partial = { domy: 9, auto: 0, draha: 0, tovarne: 9, stadion: 0 };
  s.priebeh.tovarne3d = { F2: { active: { id: "x", startedAt: Date.now() - 10000, done: 0 } } };

  // Buy F2 first, then F1
  s.priebeh = stavba.buy(s.priebeh, { type: "upgrade", id: "F2", method: "coins", expected: 1 });
  assert.ok(s.priebeh);
  s.priebeh = stavba.buy(s.priebeh, { type: "upgrade", id: "F1", method: "coins", expected: 1 });
  assert.ok(s.priebeh);
  assert.equal(s.priebeh.vystavba.activeWork.tovarne, "F2");

  // Explicitly select F1, then switch back to F2
  const switchedF1 = stavba.selectWork(s.priebeh, "F1");
  assert.ok(switchedF1);
  s.priebeh = switchedF1;
  assert.equal(mix.route(s, "tovarne").ciel, "F1");

  const switchedF2 = stavba.selectWork(s.priebeh, "F2");
  assert.ok(switchedF2);
  s.priebeh = switchedF2;
  assert.equal(mix.route(s, "tovarne").ciel, "F2");

  // Answering at 9/10 advances F2 to 1/3, leaves F1 at 0/3
  const { f: fStep1 } = answer(s, "tovarne", true, "2026-12-22");
  assert.equal(fStep1.stavba.id, "F2");
  assert.equal(fStep1.stavba.faza, 1);
  assert.equal(s.priebeh.vystavba.facilityWork.F2.done, 1);
  assert.equal(s.priebeh.vystavba.facilityWork.F1.done, 0);

  // Finish F2 (2/3 and 3/3) -> settles F2, sets L2, clears activeWork.tovarne, shifts to F1
  for (const expDone of [2, 3]) {
    s.priebeh.vystavba.partial.tovarne = 9;
    s.priebeh.mix.feedback = null;
    const { f } = answer(s, "tovarne", true, "2026-12-22");
    assert.equal(f.stavba.id, "F2");
    assert.equal(f.stavba.faza, expDone);
    if (expDone === 3) {
      assert.equal(f.stavba.prestavba.hotovo, true);
      assert.equal(f.stavba.dalsi, "F1");
    }
  }
  assert.equal(s.priebeh.vystavba.levels.F2, 2);
  assert.equal(s.priebeh.vystavba.facilityWork.F2, undefined);
  assert.equal(s.priebeh.vystavba.activeWork?.tovarne, undefined);
  assert.equal(mix.route(s, "tovarne").ciel, "F1");

  // Districts: buy juhozapad then sever at 9/10 -> target house 11 (juhozapad), not 01 (sever)
  s.priebeh = stavba.buy(s.priebeh, { type: "upgrade", id: "juhozapad", method: "coins", expected: 1 });
  s.priebeh = stavba.buy(s.priebeh, { type: "upgrade", id: "sever", method: "coins", expected: 1 });
  assert.equal(s.priebeh.vystavba.activeWork.domy, "juhozapad");
  assert.equal(mix.route(s, "domy").ciel, "11");
  s.priebeh = stavba.selectWork(s.priebeh, "sever");
  assert.equal(mix.route(s, "domy").ciel, "01");
  s.priebeh = stavba.selectWork(s.priebeh, "juhozapad");
  assert.equal(mix.route(s, "domy").ciel, "11");
  s.priebeh.mix.feedback = null;
  const { f: dStep } = answer(s, "domy", true, "2026-12-22");
  assert.equal(dStep.stavba.id, "11");
  assert.equal(s.priebeh.vystavba.districtWork.juhozapad.done, 1);
  assert.equal(s.priebeh.vystavba.districtWork.sever.done, 0);
}

// 5. R04: SK/5 Preteky card restored (option sum <= 130)
{
  const loader = createGarageLoader((p) => readFile(new URL("../hra/garaz-kos/" + p, import.meta.url)));
  const bank = await loader.prepare({ jazyk: "sk", jazykRozhrania: "sk", rocnik: 5, zvolenyJazyk: true });
  const rows = project(bank);
  const moss = rows.find((q) => q.id === "rodny-sk/atlas-v1/g5/review-sk45-sk-g5-konspekt-skratka-vztah");
  assert.ok(moss, "SK/5 moss card must be accepted by Preteky project()");
  const sum = moss.options.reduce((a, b) => a + b.length, 0);
  assert.ok(sum <= 130, `expected option sum <= 130, got ${sum}`);
  assert.equal(moss.options[moss.correctIndex], "Presadiť mach medzi korene, aby pôda nevysychala.");
  assert.ok(rows.length >= 304, `expected >= 304 projected cards in SK/5, got ${rows.length}`);
}

// 6. Astra proposal (2866845): drawEasier diversity in SK grade 2 seed 1741 (26 helper steps) + small pool rotation
{
  run("Math.random = nahodaSoSemienkom(1741)");
  const s = makeProfile("sk", 2, "2026-12-22");
  // Drive slovencina/u2/79-style helper loop: trigger 26 easier helper steps by missing every 2nd-miss card
  const warmCounts = new Map();
  let warmTotal = 0;
  let safety = 0;
  const hardTargets = new Set();
  while (warmTotal < 26 && safety < 280) {
    safety++;
    // Explicitly queue easierNext across the profile's current subject mix to stress drawEasier directly
    const { a } = openCard(s, "domy", "2026-12-22");
    if (a.kind !== "regular") {
      answer(s, "domy", true, "2026-12-22");
      continue;
    }
    const qid = a.zadanie.idOtazky;
    if (a.zadanie.pomocnyKrok) {
      warmTotal++;
      warmCounts.set(qid, (warmCounts.get(qid) || 0) + 1);
      answer(s, "domy", true, "2026-12-22");
      continue;
    }
    // Simulate a stuck slovencina card so drawEasier draws from the exact SK/2 slovencina pool
    if (a.subject === "slovencina" && hardTargets.size < 6) {
      hardTargets.add(qid);
    }
    const miss = hardTargets.has(qid) || (a.subject === "slovencina" && !a.zadanie.navrat);
    answer(s, "domy", !miss, "2026-12-22");
    if (miss && !s.priebeh.mix.easierNext) {
      s.priebeh.mix.easierNext = {
        subject: "slovencina",
        excludeId: qid,
        preferLevel: Math.max(1, (s.priebeh.ucivo?.slovencina?.uroven || 1) - 1),
        family: run(`MestoHistoria.family(${JSON.stringify(a.zadanie)})`),
      };
    }
  }
  assert.equal(warmTotal, 26, `expected 26 warm-up helper steps, got ${warmTotal} (safety=${safety})`);
  const maxRep = Math.max(...warmCounts.values());
  assert.ok(warmCounts.size >= 18, `expected >= 18 distinct helper IDs in 26 steps, got ${warmCounts.size}: ${JSON.stringify([...warmCounts.entries()])}`);
  assert.ok(maxRep <= 2, `expected max single-ID repeat <= 2 in 26 helper steps, got ${maxRep}: ${JSON.stringify([...warmCounts.entries()])}`);

  // Small 4-card history rotation check: no immediate repeat until all 4 are seen
  const sSmall = makeProfile("sk", 2, "2026-12-22");
  const baseHist = { n: 0, ids: {}, text: {}, tail: [] };
  const four = [
    { idOtazky: "t/1", difficulty: 1, prompt: "a", family: "f1" },
    { idOtazky: "t/2", difficulty: 1, prompt: "aaaa", family: "f1" },
    { idOtazky: "t/3", difficulty: 1, prompt: "aaaaaaaa", family: "f1" },
    { idOtazky: "t/4", difficulty: 1, prompt: "aaaaaaaaaaaa", family: "f1" },
  ];
  const picks = [];
  for (let i = 0; i < 8; i++) {
    const ordered = run(`((items, hist) => {
      const ranked = MestoHistoria.order(items, hist, Math.random, false);
      const meta = new Map(ranked.map((q, idx) => { const u = MestoHistoria.usage(q, hist); return [q, { pos: idx, count: u.count, age: u.age, recent: u.age <= 6 ? 1 : 0 }]; }));
      ranked.sort((a, b) => { const ma = meta.get(a), mb = meta.get(b); const ageCmp = ma.age === mb.age ? 0 : (mb.age > ma.age ? 1 : -1); return ma.recent - mb.recent || ma.count - mb.count || ageCmp || ma.pos - mb.pos; });
      return ranked[0];
    })(${JSON.stringify(four)}, ${JSON.stringify(baseHist)})`);
    picks.push(ordered.idOtazky);
    baseHist.n++;
    baseHist.ids["/" + ordered.idOtazky] = [((baseHist.ids["/" + ordered.idOtazky]?.[0] || 0) + 1), baseHist.n];
    baseHist.tail.push({ id: ordered.idOtazky, family: "f1" });
    if (i > 0) assert.notEqual(picks[i], picks[i - 1], `no immediate repeat in 4-card pool: ${picks}`);
  }
  assert.equal(new Set(picks.slice(0, 4)).size, 4, `all 4 cards seen once before repeat: ${picks}`);
  assert.equal(new Set(picks.slice(4, 8)).size, 4, `all 4 cards rotate cleanly in round 2: ${picks}`);
}

console.log("VLNA-A PRAVIDLA PASS (R01 repetition/warm-up/no-penalty, R02 direct targeting, R04 SK/5 card, drawEasier diversity)");
