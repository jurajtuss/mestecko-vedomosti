import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const ctx = vm.createContext({ console, Date, Math, Map, Set, Object, Array, String, Number, Boolean, RegExp, JSON });
vm.runInContext(fs.readFileSync(path.join(ROOT, "hra/js/kronika.js"), "utf8"), ctx, { filename: "kronika.js" });
vm.runInContext(fs.readFileSync(path.join(ROOT, "hra/js/vyskusaj-rodica.js"), "utf8"), ctx, { filename: "vyskusaj-rodica.js" });

const R = ctx.MestoVyskusajRodica;
const K = ctx.MestoKronika;
assert.ok(R && K, "globals exported");
assert.equal(R.QUIZ_SIZE, 3);
assert.equal(R.MILESTONE_KEY, "teacher:first");
assert.deepEqual([...R.GUEST_ROLES], ["parent", "sibling", "friend"]);

// 1. poolFromState deduplicates pokorene + karty and filters invalid rows (Choice 1.A)
const makeCard = (id, s, q, a, w = "Prečo test.") => ({ id, s, q, a, w, l: "sk", d: "2026-12-30" });
const st2 = {
  priebeh: {
    kronika: {
      milniky: [],
      pokorene: [makeCard("c1", "matematika", "2+2?", "4")],
      karty: [
        makeCard("c1", "matematika", "2+2?", "4"), // dup!
        makeCard("c2", "slovencina", "Opak slova deň?", "noc"),
        { id: "bad", s: "logika", q: "Chýba odpoveď", a: "" },
      ],
    },
  },
};
assert.equal(R.poolFromState(st2).length, 2, "deduplicated + filtered invalid");
assert.equal(R.canStart(st2), false, "2 cards < 3 -> cannot start (1.A)");
assert.equal(R.poolFromState(st2)[0].conquered, true, "pokorene flagged conquered");

const st6 = {
  priebeh: {
    mince: 345,
    hviezdy: 88,
    denneOdmeny: { datum: "2026-12-31", mince: 40, kroky: 3 },
    historiaOtazok: { n: 12 },
    vystavba: { steps: { domy: 2 }, tasks: { fixes: 4 } },
    kronika: {
      milniky: [{ k: "01", d: "2026-12-20" }],
      pokorene: [makeCard("p1", "matematika", "7×8?", "56", "Sedem osmičiek je 56.")],
      karty: [
        makeCard("k1", "slovencina", "Hlavné mesto SR?", "Bratislava", "Leží pri Dunaji."),
        makeCard("k2", "prirodoveda", "Ktorá planéta je najbližšie k Slnku?", "Merkúr", "Je prvá v slnečnej sústave."),
        makeCard("k3", "logika", "Čo je ťažšie: 1 kg peria alebo železa?", "Sú rovnako ťažké", "Obe majú 1 kilogram."),
        makeCard("k4", "anglictina", "Čo znamená cat?", "mačka", "Cat je po anglicky mačka."),
        makeCard("k5", "matematika", "15-6?", "9", "9+6=15."),
      ],
    },
  },
};
const pool = R.poolFromState(st6);
assert.equal(pool.length, 6);
assert.equal(R.canStart(st6), true);

// 2. pickRandom picks 3 unique cards prioritizing subject diversity
let seed = 0.17;
const rng = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
const picked = R.pickRandom(pool, 3, rng);
assert.equal(picked.length, 3);
assert.equal(new Set(picked.map((c) => c.id)).size, 3, "3 unique cards");
assert.equal(new Set(picked.map((c) => c.s)).size, 3, "3 distinct subjects when available");

// 3. applyFirstMilestone (Choice 2.B): writes ONLY teacher:first once, 0 coins/stars/fixes/history mutation
const beforeSnap = JSON.stringify(st6.priebeh);
const next = R.applyFirstMilestone(st6.priebeh, "2026-12-31");
assert.ok(next, "first completion writes milestone");
assert.equal(JSON.stringify(st6.priebeh), beforeSnap, "pure function does not mutate input");
assert.equal(next.mince, 345);
assert.equal(next.hviezdy, 88);
assert.equal(next.denneOdmeny.mince, 40);
assert.equal(next.denneOdmeny.kroky, 3);
assert.equal(next.historiaOtazok.n, 12);
assert.equal(next.vystavba.tasks.fixes, 4);
assert.ok(next.kronika.milniky.some((e) => e.k === "teacher:first" && e.d === "2026-12-31"));
assert.equal(next.kronika.milniky.length, 2);
// 2nd completion MUST return null (0 v7 writes!)
assert.equal(R.applyFirstMilestone(next, "2027-01-01"), null, "subsequent completion returns null");
// Timeline in Kronika includes teacher:first with 🎓 icon
const tl = K.buildTimeline({ priebeh: next });
const tm = tl.find((e) => e.key === "teacher:first");
assert.ok(tm && tm.icon === "🎓" && tm.date === "2026-12-31", `teacher:first timeline item: ${JSON.stringify(tm)}`);

// 4. All 7 languages complete with zero SK/EN leaks
const LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"];
const SK_LEAKS = ["Vyskúšaj rodiča", "Diplom malého učiteľa", "Malý učiteľ", "Vybrať 3 náhodne", "Späť do mesta"];
const EN_LEAKS = ["Quiz a parent", "Little Teacher Diploma", "Little Teacher", "Pick 3 randomly", "Back to town"];
for (const lang of LANGS) {
  const t = R.textFor(lang);
  assert.ok(t.title && t.cardTitle && t.openBtn && t.needMoreBtn && t.revealBtn && t.summaryTitle && t.milestoneBanner, `keys ${lang}`);
  assert.equal(Object.keys(t.guests).length, 3, `3 guests ${lang}`);
  assert.equal(Object.keys(t.subjects).length, 7, `7 subjects ${lang}`);
  const joined = JSON.stringify(t);
  if (lang !== "sk") for (const l of SK_LEAKS) assert.ok(!joined.includes(l), `SK leak ${l} in ${lang}`);
  if (lang !== "en") for (const l of EN_LEAKS) assert.ok(!joined.includes(l), `EN leak ${l} in ${lang}`);
  const kt = K.textFor(lang);
  assert.ok(Array.isArray(kt.milestones["teacher:first"]) && kt.milestones["teacher:first"].length === 2, `kronika milestone ${lang}`);
  const bNeed = R.bannerText(st2, lang);
  const bReady = R.bannerText(st6, lang);
  assert.ok(bNeed.includes("1") && bReady.includes("6"), `banner counts ${lang}: ${bNeed} / ${bReady}`);
}

console.log("PASS tests/vlna-d2-rodic-kviz.mjs (pool dedup, 1.A gate, 2.B single milestone, 3-subject pick, 7 languages verified)");
