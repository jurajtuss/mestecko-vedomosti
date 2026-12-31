import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const src = fs.readFileSync(path.join(ROOT, "hra/js/pravidla/sviatky-sveta.js"), "utf8");
const ctx = vm.createContext({ console, Date, Math, Intl, Map, Set, Object, Array, String, Number, Boolean, RegExp, JSON });
vm.runInContext(src, ctx, { filename: "sviatky-sveta.js" });
const S = ctx.MestoSviatky;

assert.ok(S, "MestoSviatky global exported");
assert.equal(S.COUNTRIES.length, 7, "7 countries");
assert.equal(S.HOLIDAYS.length, 21, "21 holidays (3 per country)");

const ids = new Set(S.HOLIDAYS.map((h) => h.id));
assert.equal(ids.size, 21, "unique holiday IDs");

// 3 per country
for (const cc of S.COUNTRIES) {
  assert.equal(S.forCountry(cc, 2026).length, 3, `3 holidays for ${cc}`);
}

// All 12 months covered for every year 2026..2035
for (let y = 2026; y <= 2035; y++) {
  const list = S.allForYear(y);
  assert.equal(list.length, 21, `21 entries for ${y}`);
  const months = new Set(list.map((h) => h.date.slice(5, 7)));
  assert.equal(months.size, 12, `All 12 months covered in ${y}: ${[...months].sort().join(",")}`);
  for (let i = 1; i < list.length; i++) {
    assert.ok(list[i - 1].date <= list[i].date, `sorted chronologically in ${y}`);
  }
}

// Exact verified movable tables 2026..2035
const expected = {
  zh_spring_festival: {
    2026: "2026-02-17", 2027: "2027-02-06", 2028: "2028-01-26", 2029: "2029-02-13", 2030: "2030-02-03",
    2031: "2031-01-23", 2032: "2032-02-11", 2033: "2033-01-31", 2034: "2034-02-19", 2035: "2035-02-08",
  },
  zh_mid_autumn: {
    2026: "2026-09-25", 2027: "2027-09-15", 2028: "2028-10-03", 2029: "2029-09-22", 2030: "2030-09-12",
    2031: "2031-10-01", 2032: "2032-09-19", 2033: "2033-09-08", 2034: "2034-09-27", 2035: "2035-09-16",
  },
  hi_holi: {
    2026: "2026-03-04", 2027: "2027-03-22", 2028: "2028-03-11", 2029: "2029-03-01", 2030: "2030-03-20",
    2031: "2031-03-09", 2032: "2032-03-27", 2033: "2033-03-16", 2034: "2034-03-05", 2035: "2035-03-24",
  },
  hi_diwali: {
    2026: "2026-11-08", 2027: "2027-10-29", 2028: "2028-10-17", 2029: "2029-11-05", 2030: "2030-10-26",
    2031: "2031-11-14", 2032: "2032-11-02", 2033: "2033-10-22", 2034: "2034-11-10", 2035: "2035-10-30",
  },
};
for (const [id, map] of Object.entries(expected)) {
  for (const [yr, iso] of Object.entries(map)) {
    assert.equal(S.dateForYear(id, Number(yr)), iso, `${id} ${yr}`);
  }
}

// Lantern = CNY + 14 days
for (let y = 2026; y <= 2035; y++) {
  const cny = new Date(S.dateForYear("zh_spring_festival", y) + "T00:00:00Z");
  const expectedLantern = new Date(cny.getTime() + 14 * 86400000).toISOString().slice(0, 10);
  assert.equal(S.dateForYear("zh_lantern_festival", y), expectedLantern, `Lantern ${y}`);
}

// Thanksgiving = 4th Thursday in November; Maslenica = Sunday
for (let y = 2026; y <= 2035; y++) {
  const tg = S.dateForYear("en_thanksgiving", y);
  const tgDate = new Date(tg + "T00:00:00Z");
  assert.equal(tgDate.getUTCDay(), 4, `Thanksgiving Thursday ${y}: ${tg}`);
  assert.ok(tgDate.getUTCDate() >= 22 && tgDate.getUTCDate() <= 28, `4th Thursday ${y}: ${tg}`);

  const ms = S.dateForYear("ru_maslenica", y);
  const msDate = new Date(ms + "T00:00:00Z");
  assert.equal(msDate.getUTCDay(), 0, `Maslenica Sunday ${y}: ${ms}`);
}

// Spot-check exact Orthodox Maslenica & Thanksgiving years
assert.equal(S.dateForYear("ru_maslenica", 2026), "2026-02-22");
assert.equal(S.dateForYear("ru_maslenica", 2027), "2027-03-14");
assert.equal(S.dateForYear("en_thanksgiving", 2026), "2026-11-26");
assert.equal(S.dateForYear("en_thanksgiving", 2030), "2030-11-28");

// Year-boundary upcoming() and holidaysOn() and activeFestival()
assert.equal(S.holidaysOn("2026-11-08")[0]?.id, "hi_diwali");
assert.equal(S.activeFestival("2026-11-09", 1)?.id, "hi_diwali");
assert.equal(S.activeFestival("2026-05-02", 1)?.id, "de_maifeiertag");
assert.equal(S.activeFestival("2026-05-03", 1), null);
const afterMikulas = S.upcoming("2026-12-20", 2);
assert.equal(afterMikulas[0].id, "hi_republic_day");
assert.equal(afterMikulas[0].date, "2027-01-26");
assert.equal(afterMikulas[0].daysUntil, 37);

// Fallback outside 2026..2035
for (const yr of [2025, 2038]) {
  assert.equal(S.allForYear(yr).length, 21, `fallback year ${yr}`);
}

// All 147 localized entries (7 languages x 21 holidays) + UI keys + no leaks
const SK_LEAKS = ["Sviatky sveta", "Najbližší sviatok", "Dnes je sviatok!", "Sviatky tejto krajiny", "Otvoriť kalendár sviatkov"];
const EN_LEAKS = ["World Holidays", "World holidays", "Next holiday", "Festival today!", "Holidays in this country", "Open holiday calendar"];
let totalEntries = 0;
for (const lang of S.COUNTRIES) {
  const ui = S.uiText(lang);
  assert.ok(ui.title && ui.intro && ui.todayBadge && ui.openBtn && ui.beachNote, `UI keys ${lang}`);
  assert.equal(Object.keys(ui.countries).length, 7, `country labels ${lang}`);
  if (lang !== "sk") {
    const joined = JSON.stringify(ui);
    for (const leak of SK_LEAKS) assert.ok(!joined.includes(leak), `SK leak ${leak} in ${lang}`);
  }
  if (lang !== "en") {
    const joined = JSON.stringify(ui);
    for (const leak of EN_LEAKS) assert.ok(!joined.includes(leak), `EN leak ${leak} in ${lang}`);
  }
  for (const h of S.HOLIDAYS) {
    const d = S.describe(h.id, lang);
    assert.ok(d && d.name && d.summary && d.fact && d.greeting, `complete ${lang}/${h.id}`);
    assert.ok(!/\{[a-z]+\}|TODO|undefined/i.test(d.name + d.summary + d.fact + d.greeting), `placeholder in ${lang}/${h.id}`);
    const minLen = lang === "zh-Hans" || lang === "ja" ? 12 : 20;
    assert.ok(d.summary.length >= minLen && d.fact.length >= minLen, `meaningful length ${lang}/${h.id}`);
    totalEntries++;
  }
}
assert.equal(totalEntries, 147);

// === Astra audit 2866845 fix (P2): true holiday origin country vs language group ===
assert.equal(S.countryFlag("en"), "🇬🇧");
assert.equal(S.countryFlag("us"), "🇺🇸");
assert.equal(S.countryFlag("world"), "🌍");
assert.equal(S.dateForYear("en_thanksgiving", 2027), "2027-11-25");
const tg2027 = S.holidaysOn("2027-11-25");
assert.equal(tg2027[0]?.id, "en_thanksgiving");
assert.equal(tg2027[0]?.origin, "us");
assert.equal(tg2027[0]?.flag, "🇺🇸");
const expectedUsa = {
  sk: "USA", en: "United States", de: "USA", ru: "США", "zh-Hans": "美国", ja: "アメリカ", hi: "अमेरिका",
};
for (const lang of S.COUNTRIES) {
  const tg = S.describe("en_thanksgiving", lang);
  assert.equal(tg.origin, "us", `origin us for ${lang}`);
  assert.equal(tg.flag, "🇺🇸", `US flag for ${lang}`);
  assert.equal(tg.countryName, expectedUsa[lang], `localized USA for ${lang}`);
  assert.ok(tg.summary.includes(expectedUsa[lang]), `summary mentions USA in ${lang}: ${tg.summary}`);

  const bn = S.describe("en_bonfire_night", lang);
  assert.equal(bn.origin, "uk", `origin uk for ${lang}`);
  assert.equal(bn.flag, "🇬🇧", `UK flag for ${lang}`);

  const ed = S.describe("en_earth_day", lang);
  assert.equal(ed.origin, "world", `origin world for ${lang}`);
  assert.equal(ed.flag, "🌍", `world flag for ${lang}`);
}

// === R11b: beachSet mapping, 3-day window (dayOffset -1/0/+1) and updated beachNote ===
assert.equal(S.FESTIVAL_SPAN_DAYS, 1);
assert.deepEqual([...S.BEACH_SETS], ["svetla", "jar", "tradicia", "zima"]);
const beachCounts = { svetla: 0, jar: 0, tradicia: 0, zima: 0 };
for (const h of S.HOLIDAYS) {
  const bs = S.beachSetFor(h);
  assert.ok(S.BEACH_SETS.includes(bs), `valid beachSet for ${h.id}: ${bs}`);
  assert.equal(S.beachSetFor(h.id), bs);
  assert.equal(S.beachSetFor(h.theme), bs);
  assert.equal(S.beachSpriteFile(h.id), `sviatky/plaz_${bs}.webp`);
  beachCounts[bs]++;
}
assert.deepEqual(beachCounts, { svetla: 7, jar: 7, tradicia: 6, zima: 1 });
assert.equal(S.activeFestival("2026-05-30"), null);
assert.equal(S.activeFestival("2026-05-31")?.id, "sk_den_deti");
assert.equal(S.activeFestival("2026-05-31")?.dayOffset, -1);
assert.equal(S.activeFestival("2026-05-31")?.beachSet, "jar");
assert.equal(S.activeFestival("2026-06-01")?.dayOffset, 0);
assert.equal(S.activeFestival("2026-06-02")?.dayOffset, 1);
assert.equal(S.activeFestival("2026-06-03"), null);
assert.equal(S.activeFestival("2026-11-08")?.beachSet, "svetla");
assert.equal(S.activeFestival("2026-04-12")?.beachSet, "tradicia");
assert.equal(S.activeFestival("2026-12-06")?.beachSet, "zima");

const FUTURE_LEAKS = ["v ďalšej etape", "In the next update", "Im nächsten Schritt", "На следующем этапе", "下一步更新", "つぎの更新", "अगले चरण"];
for (const lang of S.COUNTRIES) {
  const bn = S.uiText(lang).beachNote;
  for (const fl of FUTURE_LEAKS) assert.ok(!bn.includes(fl), `Old future beachNote in ${lang}: ${fl}`);
}
console.log(`PASS tests/vlna-d1a-sviatky.mjs (21 holidays x 7 langs = ${totalEntries} entries, 2026-2035 tables + R11b beachSet & 3-day window verified)`);
