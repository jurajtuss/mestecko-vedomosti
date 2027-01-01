import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const textSrc = fs.readFileSync(path.join(ROOT, "hra/js/pravidla/sviatky-texty.js"), "utf8");
const src = fs.readFileSync(path.join(ROOT, "hra/js/pravidla/sviatky-sveta.js"), "utf8");
const ctx = vm.createContext({ console, Date, Math, Intl, Map, Set, Object, Array, String, Number, Boolean, RegExp, JSON });
vm.runInContext(textSrc, ctx, { filename: "sviatky-texty.js" });
vm.runInContext(src, ctx, { filename: "sviatky-sveta.js" });
const S = ctx.MestoSviatky;
const T = ctx.MestoSviatkyTexty;

assert.ok(T, "MestoSviatkyTexty global exported");
assert.ok(S, "MestoSviatky global exported");
assert.equal(S.COUNTRIES.length, 7, "7 countries");
assert.equal(S.HOLIDAYS.length, 84, "84 holidays (12 per country)");
assert.equal(S.MIN_GAP_DAYS, 3, "MIN_GAP_DAYS is 3");

const ids = new Set(S.HOLIDAYS.map((h) => h.id));
assert.equal(ids.size, 84, "unique holiday IDs");

// 12 catalog holidays per country
for (const cc of S.COUNTRIES) {
  assert.equal(S.HOLIDAYS.filter((h) => h.country === cc).length, 12, `12 catalog holidays for ${cc}`);
}

const diffDays = (a, b) => Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 86400000);

// Collision-free strictly balanced (±1) schedule across 2026..2035
const seenIds = new Set();
const majorFreq = Object.fromEntries(
  ["hi_holi", "hi_diwali", "zh_spring_festival", "hi_republic_day", "de_tag_einheit", "sk_vianoce", "ru_novyj_god", "en_thanksgiving", "ja_kodomo_no_hi"].map((id) => [id, 0]),
);

for (let y = 2026; y <= 2035; y++) {
  const raw = S.rawForYear(y);
  assert.equal(raw.length, 84, `84 raw holidays in ${y}`);
  const list = S.allForYear(y);
  const deferred = S.deferredForYear(y);
  assert.equal(list.length + deferred.length, 84, `scheduled + deferred == 84 in ${y}`);
  assert.ok(list.length >= 61 && list.length <= 69, `61..69 scheduled in ${y}, got ${list.length}`);

  const months = new Set(list.map((h) => h.date.slice(5, 7)));
  assert.equal(months.size, 12, `All 12 months covered in ${y}: ${[...months].sort().join(",")}`);

  for (let i = 1; i < list.length; i++) {
    assert.ok(list[i - 1].date <= list[i].date, `sorted chronologically in ${y}`);
    const gap = diffDays(list[i - 1].date, list[i].date);
    assert.ok(gap >= 3, `gap >= 3d in ${y}: ${list[i - 1].date} ${list[i - 1].id} vs ${list[i].date} ${list[i].id} (gap=${gap})`);
  }

  for (const h of list) {
    seenIds.add(h.id);
    if (Object.hasOwn(majorFreq, h.id)) majorFreq[h.id] += 1;
  }

  // Strict ±1 country balance: every country gets 8..10 events (max - min <= 1)
  const counts = S.COUNTRIES.map((cc) => S.forCountry(cc, y).length);
  const minC = Math.min(...counts);
  const maxC = Math.max(...counts);
  assert.ok(minC >= 8 && maxC <= 10 && maxC - minC <= 1, `balanced ±1 (8..10) per country in ${y}: ${JSON.stringify(counts)}`);

  if (y < 2035) {
    const nextList = S.allForYear(y + 1);
    const crossGap = diffDays(list[list.length - 1].date, nextList[0].date);
    assert.ok(crossGap >= 3, `cross-year gap ${y}->${y + 1} >= 3d (got ${crossGap})`);
  }
}

assert.equal(seenIds.size, 84, `all 84 holidays appear at least once in 2026..2035 (got ${seenIds.size})`);
for (const [mid, freq] of Object.entries(majorFreq)) {
  const minExpected = mid === "en_thanksgiving" ? 8 : 9;
  assert.ok(freq >= minExpected, `MAJOR_ID ${mid} expected >=${minExpected}/10 yrs in 2026..2035, got ${freq}`);
}

// 300-year stress test (1900..2199) for DP solver + strict ±1 balance + gap >= 3d
let prevLast = null;
for (let y = 1900; y <= 2199; y++) {
  const list = S.allForYear(y);
  const deferred = S.deferredForYear(y);
  assert.equal(list.length + deferred.length, 84, `total 84 in ${y}`);
  assert.ok(list.length >= 60 && list.length <= 71, `reasonable count in ${y}: ${list.length}`);
  const months = new Set(list.map((h) => h.date.slice(5, 7)));
  assert.equal(months.size, 12, `12/12 months in ${y}`);
  for (let i = 1; i < list.length; i++) {
    assert.ok(diffDays(list[i - 1].date, list[i].date) >= 3, `gap >= 3d in ${y}`);
  }
  const counts = S.COUNTRIES.map((cc) => S.forCountry(cc, y).length);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `strict ±1 in ${y}: ${JSON.stringify(counts)}`);
  if (prevLast) {
    assert.ok(diffDays(prevLast, list[0].date) >= 3, `cross-year gap ${y - 1}->${y} >= 3d`);
  }
  prevLast = list[list.length - 1].date;
}

// Verify all 15 movable tables 2026..2035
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
  zh_laba: {
    2026: "2026-01-26", 2027: "2027-01-15", 2028: "2028-01-04", 2029: "2029-01-22", 2030: "2030-01-11",
    2031: "2031-01-01", 2032: "2032-01-20", 2033: "2033-01-08", 2034: "2034-01-27", 2035: "2035-01-16",
  },
  zh_qixi: {
    2026: "2026-08-19", 2027: "2027-08-08", 2028: "2028-08-26", 2029: "2029-08-16", 2030: "2030-08-05",
    2031: "2031-08-24", 2032: "2032-08-12", 2033: "2033-08-01", 2034: "2034-08-20", 2035: "2035-08-10",
  },
  ja_setsubun: {
    2026: "2026-02-03", 2027: "2027-02-03", 2028: "2028-02-03", 2029: "2029-02-02", 2030: "2030-02-03",
    2031: "2031-02-03", 2032: "2032-02-03", 2033: "2033-02-02", 2034: "2034-02-03", 2035: "2035-02-03",
  },
  ja_shunbun_no_hi: {
    2026: "2026-03-20", 2027: "2027-03-21", 2028: "2028-03-20", 2029: "2029-03-20", 2030: "2030-03-20",
    2031: "2031-03-21", 2032: "2032-03-20", 2033: "2033-03-20", 2034: "2034-03-20", 2035: "2035-03-21",
  },
  hi_vasant_panchami: {
    2026: "2026-01-23", 2027: "2027-02-11", 2028: "2028-01-31", 2029: "2029-01-19", 2030: "2030-02-07",
    2031: "2031-01-27", 2032: "2032-02-15", 2033: "2033-02-04", 2034: "2034-01-24", 2035: "2035-02-13",
  },
  hi_holi: {
    2026: "2026-03-04", 2027: "2027-03-22", 2028: "2028-03-11", 2029: "2029-03-01", 2030: "2030-03-20",
    2031: "2031-03-09", 2032: "2032-03-27", 2033: "2033-03-16", 2034: "2034-03-05", 2035: "2035-03-24",
  },
  hi_mahavir_jayanti: {
    2026: "2026-03-31", 2027: "2027-04-19", 2028: "2028-04-07", 2029: "2029-04-26", 2030: "2030-04-16",
    2031: "2031-04-05", 2032: "2032-04-23", 2033: "2033-04-12", 2034: "2034-04-01", 2035: "2035-04-20",
  },
  hi_ganesh_chaturthi: {
    2026: "2026-09-14", 2027: "2027-09-04", 2028: "2028-08-23", 2029: "2029-09-11", 2030: "2030-09-01",
    2031: "2031-09-20", 2032: "2032-09-08", 2033: "2033-08-28", 2034: "2034-09-16", 2035: "2035-09-05",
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
  const paDate = new Date(S.dateForYear("ru_pasha", y) + "T00:00:00Z");
  assert.equal(paDate.getUTCDay(), 0, `Pasha Sunday ${y}`);
  assert.equal(diffDays(S.dateForYear("ru_maslenica", y), S.dateForYear("ru_pasha", y)), 49, `Maslenica->Pasha 49d ${y}`);

  const em = new Date(S.dateForYear("sk_velkonocny_pondelok", y) + "T00:00:00Z");
  assert.equal(em.getUTCDay(), 1, `Easter Monday ${y}`);
  const fa = new Date(S.dateForYear("sk_fasiangy", y) + "T00:00:00Z");
  assert.equal(fa.getUTCDay(), 2, `Fasiangy Tuesday ${y}`);
  assert.equal(diffDays(S.dateForYear("sk_fasiangy", y), S.dateForYear("sk_velkonocny_pondelok", y)), 48, `Fasiangy->Easter Monday 48d ${y}`);
  const ch = new Date(S.dateForYear("de_christi_himmelfahrt", y) + "T00:00:00Z");
  assert.equal(ch.getUTCDay(), 4, `Ascension Thursday ${y}`);
  assert.equal(diffDays(S.dateForYear("sk_velkonocny_pondelok", y), S.dateForYear("de_christi_himmelfahrt", y)), 38, `EM->Ascension 38d ${y}`);
  const pf = new Date(S.dateForYear("de_pfingstmontag", y) + "T00:00:00Z");
  assert.equal(pf.getUTCDay(), 1, `Whit Monday ${y}`);
  assert.equal(diffDays(S.dateForYear("sk_velkonocny_pondelok", y), S.dateForYear("de_pfingstmontag", y)), 49, `EM->Whit Monday 49d ${y}`);

  const dm = new Date(S.dateForYear("sk_den_matiek", y) + "T00:00:00Z");
  assert.equal(dm.getUTCMonth(), 4);
  assert.equal(dm.getUTCDay(), 0);
  assert.ok(dm.getUTCDate() >= 8 && dm.getUTCDate() <= 14, `2nd Sun May ${y}`);

  const mlk = new Date(S.dateForYear("en_mlk_day", y) + "T00:00:00Z");
  assert.equal(mlk.getUTCMonth(), 0);
  assert.equal(mlk.getUTCDay(), 1);
  assert.ok(mlk.getUTCDate() >= 15 && mlk.getUTCDate() <= 21, `3rd Mon Jan ${y}`);

  const sbh = new Date(S.dateForYear("en_summer_bank_scot", y) + "T00:00:00Z");
  assert.equal(sbh.getUTCMonth(), 7);
  assert.equal(sbh.getUTCDay(), 1);
  assert.ok(sbh.getUTCDate() >= 1 && sbh.getUTCDate() <= 7, `1st Mon Aug ${y}`);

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
  const dAdv = diffDays(S.dateForYear("de_erster_advent", y), `${y}-12-25`);
  assert.ok(dAdv >= 22 && dAdv <= 28, `First Advent distance ${y}: ${dAdv}`);
}

assert.equal(S.dateForYear("sk_velkonocny_pondelok", 2026), "2026-04-06");
assert.equal(S.dateForYear("sk_velkonocny_pondelok", 2027), "2027-03-29");
assert.equal(S.dateForYear("ru_pasha", 2026), "2026-04-12");
assert.equal(S.dateForYear("ru_pasha", 2027), "2027-05-02");
assert.equal(S.dateForYear("ru_maslenica", 2026), "2026-02-22");
assert.equal(S.dateForYear("ru_maslenica", 2027), "2027-03-14");
assert.equal(S.dateForYear("en_thanksgiving", 2026), "2026-11-26");
assert.equal(S.dateForYear("de_erster_advent", 2026), "2026-11-29");

// Year-boundary upcoming() and D-1/0/D+1 activeFestival() + non-festival fixture days
assert.equal(S.activeFestival("2026-07-14", 1), null, "2026-07-14 clean non-festival fixture");
assert.equal(S.activeFestival("2026-12-15", 1), null, "2026-12-15 clean non-festival winter fixture");
assert.equal(S.holidaysOn("2026-11-08")[0]?.id, "hi_diwali");
assert.equal(S.activeFestival("2026-11-09", 1)?.id, "hi_diwali");
assert.equal(S.activeFestival("2026-11-09", 1)?.dayOffset, 1);
assert.equal(S.activeFestival("2026-05-02", 1)?.id, "de_maifeiertag");
assert.equal(S.activeFestival("2026-05-03", 1), null);
const afterVianoce = S.upcoming("2026-12-26", 3);
assert.equal(afterVianoce[0].id, "ru_novyj_god");
assert.equal(afterVianoce[0].date, "2027-01-01");
assert.equal(afterVianoce[0].daysUntil, 6);
assert.equal(S.upcoming("2026-01-02", 84).length, 84, "upcoming clamp supports full 84");
assert.equal(S.HOLIDAYS.find((h) => h.id === "de_grundgesetz")?.kind, "cultural");

// Graceful null when MestoSviatkyTexty is absent
const minCtx = vm.createContext({ console, Date, Math, Intl, Map, Set, Object, Array, String, Number, Boolean, RegExp, JSON });
vm.runInContext(src, minCtx, { filename: "sviatky-sveta.js" });
assert.equal(minCtx.MestoSviatky.describe("hi_diwali", "sk"), null, "describe returns null without MestoSviatkyTexty");

// All 588 localized entries (7 languages x 84 holidays) + UI keys + no leaks
const SK_LEAKS = ["Sviatky sveta", "Najbližší sviatok", "Dnes je sviatok!", "Sviatky tejto krajiny", "Otvoriť kalendár sviatkov", "Slávnosť ešte trvá na pláži!"];
const EN_LEAKS = ["World Holidays", "World holidays", "Next holiday", "Festival today!", "Holidays in this country", "Open holiday calendar", "Beach festival still open!"];
const expectedCanada = { sk: "Kanada", en: "Canada", de: "Kanada", ru: "Канада", "zh-Hans": "加拿大", ja: "カナダ", hi: "कनाडा" };
const expectedIreland = { sk: "Írsko", en: "Ireland", de: "Irland", ru: "Ирландия", "zh-Hans": "爱尔兰", ja: "アイルランド", hi: "आयरलैंड" };
const expectedUsa = { sk: "USA", en: "United States", de: "USA", ru: "США", "zh-Hans": "美国", ja: "アメリカ", hi: "अमेरिका" };
let totalEntries = 0;
for (const lang of S.COUNTRIES) {
  const ui = S.uiText(lang);
  assert.ok(ui.title && ui.intro && ui.todayBadge && ui.beachOpenBadge && ui.progressActive && ui.openBtn && ui.beachNote, `UI keys ${lang}`);
  assert.equal(Object.keys(ui.countries).length, 7, `country labels ${lang}`);
  assert.equal(ui.origins.ca, expectedCanada[lang], `localized Canada in ${lang}`);
  assert.equal(ui.origins.ie, expectedIreland[lang], `localized Ireland in ${lang}`);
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

  const ie = S.describe("en_st_patricks_day", lang);
  assert.equal(ie.origin, "ie");
  assert.equal(ie.flag, "🇮🇪");
  assert.equal(ie.countryName, expectedIreland[lang]);

  const tg = S.describe("en_thanksgiving", lang);
  assert.equal(tg.origin, "us");
  assert.equal(tg.flag, "🇺🇸");
  assert.equal(tg.countryName, expectedUsa[lang]);

  const ed = S.describe("en_earth_day", lang);
  assert.equal(ed.origin, "world");
  assert.equal(ed.flag, "🌍");
}
assert.equal(totalEntries, 588);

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
assert.equal(S.activeFestival("2026-05-05")?.beachSet, "jar");
assert.equal(S.activeFestival("2026-04-12")?.beachSet, "tradicia");
assert.equal(S.activeFestival("2026-12-06")?.beachSet, "zima");

// P2-2: ORIGINS, forOrigin, originFlag, and 7-lang filterAll/origins.world labels
assert.ok(Array.isArray(S.ORIGINS) && S.ORIGINS.length === 11, "11 distinct ORIGINS");
assert.deepEqual([...S.ORIGINS], ["sk", "uk", "us", "ca", "ie", "de", "ru", "zh-Hans", "ja", "hi", "world"]);
assert.equal(S.originFlag("ca"), "🇨🇦");
assert.equal(S.originFlag("ie"), "🇮🇪");
assert.equal(S.originFlag("world"), "🌍");
for (let y = 2026; y <= 2035; y++) {
  const sum = S.ORIGINS.reduce((acc, orig) => acc + S.forOrigin(orig, y).length, 0);
  assert.equal(sum, S.allForYear(y).length, `forOrigin sum equals allForYear in ${y}`);
}
const expectedAll = {
  sk: "Všetky sviatky", en: "All holidays", de: "Alle Feste", ru: "Все праздники",
  "zh-Hans": "全部节日", ja: "すべての祝日", hi: "सभी त्योहार",
};
const expectedWorld = {
  sk: "Svetové dni", en: "World days", de: "Welttage", ru: "Всемирные дни",
  "zh-Hans": "世界日", ja: "世界デー", hi: "विश्व दिवस",
};
for (const lang of S.COUNTRIES) {
  const ui = S.uiText(lang);
  assert.equal(ui.filterAll, expectedAll[lang], `filterAll in ${lang}`);
  assert.equal(ui.origins.world, expectedWorld[lang], `origins.world in ${lang}`);
  assert.ok(!/7\s*(krajín|countries|ländern|стран|个国家|つの国|देश)/i.test(ui.intro), `intro should not claim 7 countries only in ${lang}: ${ui.intro}`);
}

console.log(`PASS tests/vlna-d1a-sviatky.mjs (84 holidays x 7 langs = ${totalEntries} entries, 11 ORIGINS, 15 tables, 1900-2199 DP minGap>=3d & strict ±1 verified)`);
