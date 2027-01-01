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
assert.equal(S.HOLIDAYS.length, 49, "49 holidays (7 per country)");
assert.equal(S.MIN_GAP_DAYS, 3, "MIN_GAP_DAYS is 3");

const ids = new Set(S.HOLIDAYS.map((h) => h.id));
assert.equal(ids.size, 49, "unique holiday IDs");

// 7 catalog holidays per country
for (const cc of S.COUNTRIES) {
  assert.equal(S.HOLIDAYS.filter((h) => h.country === cc).length, 7, `7 catalog holidays for ${cc}`);
}

const diffDays = (a, b) => Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 86400000);

// Collision-free balanced schedule across 2026..2035 (incl. cross-year Dec -> Jan boundary)
for (let y = 2026; y <= 2035; y++) {
  const raw = S.rawForYear(y);
  assert.equal(raw.length, 49, `49 raw holidays in ${y}`);
  const list = S.allForYear(y);
  const deferred = S.deferredForYear(y);
  assert.equal(list.length + deferred.length, 49, `scheduled + deferred == 49 in ${y}`);
  assert.ok(list.length >= 45 && list.length <= 48, `45..48 scheduled in ${y}, got ${list.length}`);

  const months = new Set(list.map((h) => h.date.slice(5, 7)));
  assert.equal(months.size, 12, `All 12 months covered in ${y}: ${[...months].sort().join(",")}`);

  for (let i = 1; i < list.length; i++) {
    assert.ok(list[i - 1].date <= list[i].date, `sorted chronologically in ${y}`);
    const gap = diffDays(list[i - 1].date, list[i].date);
    assert.ok(gap >= 3, `gap >= 3d in ${y}: ${list[i - 1].date} ${list[i - 1].id} vs ${list[i].date} ${list[i].id} (gap=${gap})`);
  }

  // Country balance: every country gets 6 or 7 events (max - min <= 1)
  const counts = S.COUNTRIES.map((cc) => S.forCountry(cc, y).length);
  const minC = Math.min(...counts);
  const maxC = Math.max(...counts);
  assert.ok(minC >= 6 && maxC <= 7 && maxC - minC <= 1, `balanced 6-7 per country in ${y}: ${JSON.stringify(counts)}`);

  // Cross-year gap Dec (y) -> Jan (y+1)
  if (y < 2035) {
    const nextList = S.allForYear(y + 1);
    const crossGap = diffDays(list[list.length - 1].date, nextList[0].date);
    assert.ok(crossGap >= 3, `cross-year gap ${y}->${y + 1} >= 3d (got ${crossGap})`);
  }
}

// Exact verified movable tables 2026..2035 (all 8 tables)
const expected = {
  zh_spring_festival: {
    2026: "2026-02-17", 2027: "2027-02-06", 2028: "2028-01-26", 2029: "2029-02-13", 2030: "2030-02-03",
    2031: "2031-01-23", 2032: "2032-02-11", 2033: "2033-01-31", 2034: "2034-02-19", 2035: "2035-02-08",
  },
  zh_qingming: {
    2026: "2026-04-05", 2027: "2027-04-05", 2028: "2028-04-04", 2029: "2029-04-04", 2030: "2030-04-05",
    2031: "2031-04-05", 2032: "2032-04-04", 2033: "2033-04-04", 2034: "2034-04-05", 2035: "2035-04-05",
  },
  zh_dragon_boat: {
    2026: "2026-06-19", 2027: "2027-06-09", 2028: "2028-05-28", 2029: "2029-06-16", 2030: "2030-06-05",
    2031: "2031-06-24", 2032: "2032-06-12", 2033: "2033-06-01", 2034: "2034-06-20", 2035: "2035-06-10",
  },
  zh_mid_autumn: {
    2026: "2026-09-25", 2027: "2027-09-15", 2028: "2028-10-03", 2029: "2029-09-22", 2030: "2030-09-12",
    2031: "2031-10-01", 2032: "2032-09-19", 2033: "2033-09-08", 2034: "2034-09-27", 2035: "2035-09-16",
  },
  zh_double_ninth: {
    2026: "2026-10-18", 2027: "2027-10-08", 2028: "2028-10-26", 2029: "2029-10-16", 2030: "2030-10-05",
    2031: "2031-10-24", 2032: "2032-10-12", 2033: "2033-10-01", 2034: "2034-10-20", 2035: "2035-10-09",
  },
  zh_dongzhi: {
    2026: "2026-12-22", 2027: "2027-12-22", 2028: "2028-12-21", 2029: "2029-12-21", 2030: "2030-12-22",
    2031: "2031-12-22", 2032: "2032-12-21", 2033: "2033-12-21", 2034: "2034-12-22", 2035: "2035-12-22",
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

// Algorithmic dates 2026..2035
for (let y = 2026; y <= 2035; y++) {
  const cny = new Date(S.dateForYear("zh_spring_festival", y) + "T00:00:00Z");
  assert.equal(S.dateForYear("zh_lantern_festival", y), new Date(cny.getTime() + 14 * 86400000).toISOString().slice(0, 10), `Lantern ${y}`);

  const tgDate = new Date(S.dateForYear("en_thanksgiving", y) + "T00:00:00Z");
  assert.equal(tgDate.getUTCDay(), 4, `Thanksgiving Thursday ${y}`);
  assert.ok(tgDate.getUTCDate() >= 22 && tgDate.getUTCDate() <= 28, `4th Thursday ${y}`);

  const msDate = new Date(S.dateForYear("ru_maslenica", y) + "T00:00:00Z");
  assert.equal(msDate.getUTCDay(), 0, `Maslenica Sunday ${y}`);

  const umi = new Date(S.dateForYear("ja_umi_no_hi", y) + "T00:00:00Z");
  assert.equal(umi.getUTCMonth(), 6);
  assert.equal(umi.getUTCDay(), 1);
  assert.ok(umi.getUTCDate() >= 15 && umi.getUTCDate() <= 21, `3rd Mon Jul ${y}`);

  const sp = new Date(S.dateForYear("ja_sports_day", y) + "T00:00:00Z");
  assert.equal(sp.getUTCMonth(), 9);
  assert.equal(sp.getUTCDay(), 1);
  assert.ok(sp.getUTCDate() >= 8 && sp.getUTCDate() <= 14, `2nd Mon Oct ${y}`);

  const adv = new Date(S.dateForYear("de_erster_advent", y) + "T00:00:00Z");
  assert.equal(adv.getUTCDay(), 0, `First Advent Sunday ${y}`);
  const dec25 = new Date(`${y}-12-25T00:00:00Z`);
  const dAdv = Math.round((dec25 - adv) / 86400000);
  assert.ok(dAdv >= 22 && dAdv <= 28, `First Advent distance ${y}: ${dAdv}`);
}

assert.equal(S.dateForYear("ru_maslenica", 2026), "2026-02-22");
assert.equal(S.dateForYear("ru_maslenica", 2027), "2027-03-14");
assert.equal(S.dateForYear("en_thanksgiving", 2026), "2026-11-26");
assert.equal(S.dateForYear("en_thanksgiving", 2030), "2030-11-28");
assert.equal(S.dateForYear("de_erster_advent", 2026), "2026-11-29");
assert.equal(S.dateForYear("de_erster_advent", 2027), "2027-11-28");
assert.equal(S.dateForYear("de_erster_advent", 2028), "2028-12-03");

// Year-boundary upcoming() and D-1/0/D+1 activeFestival()
assert.equal(S.holidaysOn("2026-11-08")[0]?.id, "hi_diwali");
assert.equal(S.activeFestival("2026-11-09", 1)?.id, "hi_diwali");
assert.equal(S.activeFestival("2026-11-09", 1)?.dayOffset, 1);
assert.equal(S.activeFestival("2026-05-02", 1)?.id, "de_maifeiertag");
assert.equal(S.activeFestival("2026-05-03", 1), null);
const afterVianoce = S.upcoming("2026-12-26", 3);
assert.equal(afterVianoce[0].id, "ru_novyj_god");
assert.equal(afterVianoce[0].date, "2027-01-01");
assert.equal(afterVianoce[0].daysUntil, 6);
assert.equal(S.upcoming("2026-01-02", 49).length, 49, "upcoming clamp supports full 49");

// Ensure iconic major festivals stay scheduled across 2026..2035 (leximin country balance still wins first)
for (let y = 2026; y <= 2035; y++) {
  const scheduledIds = new Set(S.allForYear(y).map((h) => h.id));
  for (const majorId of ["hi_holi", "zh_spring_festival", "de_tag_einheit", "sk_vianoce", "ru_novyj_god"]) {
    assert.ok(scheduledIds.has(majorId), `Major festival ${majorId} must be scheduled in ${y}`);
  }
  if (y !== 2031) assert.ok(scheduledIds.has("hi_diwali"), `hi_diwali must be scheduled in ${y}`);
  if (y !== 2028) assert.ok(scheduledIds.has("hi_republic_day"), `hi_republic_day must be scheduled in ${y}`);
}
assert.equal(S.HOLIDAYS.find((h) => h.id === "de_grundgesetz")?.kind, "cultural", "de_grundgesetz is commemorative cultural day");

// Fallback outside 2026..2035
for (const yr of [2025, 2038]) {
  assert.equal(S.rawForYear(yr).length, 49, `raw fallback year ${yr}`);
  const list = S.allForYear(yr);
  assert.ok(list.length >= 44, `scheduled fallback year ${yr}`);
  for (let i = 1; i < list.length; i++) {
    assert.ok(diffDays(list[i - 1].date, list[i].date) >= 3, `fallback gap >= 3d in ${yr}`);
  }
}

// All 343 localized entries (7 languages x 49 holidays) + UI keys + no leaks
const SK_LEAKS = ["Sviatky sveta", "Najbližší sviatok", "Dnes je sviatok!", "Sviatky tejto krajiny", "Otvoriť kalendár sviatkov", "Slávnosť ešte trvá na pláži!"];
const EN_LEAKS = ["World Holidays", "World holidays", "Next holiday", "Festival today!", "Holidays in this country", "Open holiday calendar", "Beach festival still open!"];
const expectedCanada = { sk: "Kanada", en: "Canada", de: "Kanada", ru: "Канада", "zh-Hans": "加拿大", ja: "カナダ", hi: "कनाडा" };
const expectedUsa = { sk: "USA", en: "United States", de: "USA", ru: "США", "zh-Hans": "美国", ja: "アメリカ", hi: "अमेरिका" };
let totalEntries = 0;
for (const lang of S.COUNTRIES) {
  const ui = S.uiText(lang);
  assert.ok(ui.title && ui.intro && ui.todayBadge && ui.beachOpenBadge && ui.progressActive && ui.openBtn && ui.beachNote, `UI keys ${lang}`);
  assert.equal(Object.keys(ui.countries).length, 7, `country labels ${lang}`);
  assert.equal(ui.origins.ca, expectedCanada[lang], `localized Canada in ${lang}`);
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
  const ca = S.describe("en_canada_day", lang);
  assert.equal(ca.origin, "ca");
  assert.equal(ca.flag, "🇨🇦");
  assert.equal(ca.countryName, expectedCanada[lang]);
  const caStem = lang === "sk" ? "Kanad" : (lang === "ru" ? "Канад" : expectedCanada[lang]);
  assert.ok(ca.summary.includes(caStem), `Canada summary mentions Canada in ${lang}: ${ca.summary}`);

  const tg = S.describe("en_thanksgiving", lang);
  assert.equal(tg.origin, "us");
  assert.equal(tg.flag, "🇺🇸");
  assert.equal(tg.countryName, expectedUsa[lang]);
  assert.ok(tg.summary.includes(expectedUsa[lang]), `summary mentions USA in ${lang}: ${tg.summary}`);

  const bn = S.describe("en_bonfire_night", lang);
  assert.equal(bn.origin, "uk");
  assert.equal(bn.flag, "🇬🇧");

  const ed = S.describe("en_earth_day", lang);
  assert.equal(ed.origin, "world");
  assert.equal(ed.flag, "🌍");
}
assert.equal(totalEntries, 343);

// R11b beachSet mapping and 3-day window
assert.equal(S.FESTIVAL_SPAN_DAYS, 1);
assert.deepEqual([...S.BEACH_SETS], ["svetla", "jar", "tradicia", "zima"]);
for (const h of S.HOLIDAYS) {
  const bs = S.beachSetFor(h);
  assert.ok(S.BEACH_SETS.includes(bs), `valid beachSet for ${h.id}: ${bs}`);
  assert.equal(S.beachSpriteFile(h.id), `sviatky/plaz_${bs}.webp`);
}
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

console.log(`PASS tests/vlna-d1a-sviatky.mjs (49 holidays x 7 langs = ${totalEntries} entries, 2026-2035 collision-free minGap>=3d, 6-7/country verified)`);
