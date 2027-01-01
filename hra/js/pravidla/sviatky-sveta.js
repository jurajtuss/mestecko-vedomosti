"use strict";

/**
 * R11a · Svetový kalendár štátnych a kultúrnych sviatkov 7 jazykových krajín.
 * - R11a + R11b · 100 % offline, +0,00 MiB trvalej bitmapovej RAM (lazy-load 1 plážového spritu).
 * - 84 sviatkov (12 pre každú zo 7 jazykových krajín: SK, EN, DE, RU, zh-Hans, JA, HI).
 * - Lokalizované texty (588 záznamov) sú oddelené v sviatky-texty.js (MestoSviatkyTexty).
 * - Deterministický bezkolízny plánovač: DP solver clusterOptionsDP (bez bitmasky 1 << n) +
 *   2-fázová optimalizácia + prísny strop rovnováhy ±1 (minGap >= 3 dni, max - min <= 1 v 1900–2199).
 * - 15 overených tabuliek 2026–2035 a algoritmy (západná/pravoslávna Veľká noc, Deň vďakyvzdania,
 *   Maslenica, Sviatok lampiónov, Prvá adventná nedeľa, n-tý deň v týždni).
 */
const MestoSviatky = (() => {
  const COUNTRIES = Object.freeze(["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]);
  const FLAGS = Object.freeze({
    sk: "🇸🇰",
    en: "🇬🇧",
    de: "🇩🇪",
    ru: "🇷🇺",
    "zh-Hans": "🇨🇳",
    ja: "🇯🇵",
    hi: "🇮🇳",
  });
  const ORIGIN_FLAGS = Object.freeze({
    sk: "🇸🇰",
    uk: "🇬🇧",
    us: "🇺🇸",
    ca: "🇨🇦",
    ie: "🇮🇪",
    world: "🌍",
    de: "🇩🇪",
    ru: "🇷🇺",
    "zh-Hans": "🇨🇳",
    ja: "🇯🇵",
    hi: "🇮🇳",
  });

  const FESTIVAL_SPAN_DAYS = 1;
  const MIN_GAP_DAYS = 3;
  const BEACH_SETS = Object.freeze(["svetla", "jar", "tradicia", "zima"]);
  const THEME_TO_BEACH_SET = Object.freeze({
    lantern: "svetla",
    lights: "svetla",
    stars: "svetla",
    moon: "svetla",
    spring: "jar",
    joy: "jar",
    nature: "jar",
    sun: "jar",
    heritage: "tradicia",
    space: "tradicia",
    school: "tradicia",
    harvest: "tradicia",
    winter: "zima",
  });

  const MOVABLE_TABLES = Object.freeze({
    zh_spring_festival: Object.freeze({
      2026: "02-17", 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03",
      2031: "01-23", 2032: "02-11", 2033: "01-31", 2034: "02-19", 2035: "02-08",
    }),
    zh_qingming: Object.freeze({
      2026: "04-05", 2027: "04-05", 2028: "04-04", 2029: "04-04", 2030: "04-05",
      2031: "04-05", 2032: "04-04", 2033: "04-04", 2034: "04-05", 2035: "04-05",
    }),
    zh_dragon_boat: Object.freeze({
      2026: "06-19", 2027: "06-09", 2028: "05-28", 2029: "06-16", 2030: "06-05",
      2031: "06-24", 2032: "06-12", 2033: "06-01", 2034: "06-20", 2035: "06-10",
    }),
    zh_mid_autumn: Object.freeze({
      2026: "09-25", 2027: "09-15", 2028: "10-03", 2029: "09-22", 2030: "09-12",
      2031: "10-01", 2032: "09-19", 2033: "09-08", 2034: "09-27", 2035: "09-16",
    }),
    zh_double_ninth: Object.freeze({
      2026: "10-18", 2027: "10-08", 2028: "10-26", 2029: "10-16", 2030: "10-05",
      2031: "10-24", 2032: "10-12", 2033: "10-01", 2034: "10-20", 2035: "10-09",
    }),
    zh_dongzhi: Object.freeze({
      2026: "12-22", 2027: "12-22", 2028: "12-21", 2029: "12-21", 2030: "12-22",
      2031: "12-22", 2032: "12-21", 2033: "12-21", 2034: "12-22", 2035: "12-22",
    }),
    zh_laba: Object.freeze({
      2026: "01-26", 2027: "01-15", 2028: "01-04", 2029: "01-22", 2030: "01-11",
      2031: "01-01", 2032: "01-20", 2033: "01-08", 2034: "01-27", 2035: "01-16",
    }),
    zh_qixi: Object.freeze({
      2026: "08-19", 2027: "08-08", 2028: "08-26", 2029: "08-16", 2030: "08-05",
      2031: "08-24", 2032: "08-12", 2033: "08-01", 2034: "08-20", 2035: "08-10",
    }),
    ja_setsubun: Object.freeze({
      2026: "02-03", 2027: "02-03", 2028: "02-03", 2029: "02-02", 2030: "02-03",
      2031: "02-03", 2032: "02-03", 2033: "02-02", 2034: "02-03", 2035: "02-03",
    }),
    ja_shunbun_no_hi: Object.freeze({
      2026: "03-20", 2027: "03-21", 2028: "03-20", 2029: "03-20", 2030: "03-20",
      2031: "03-21", 2032: "03-20", 2033: "03-20", 2034: "03-20", 2035: "03-21",
    }),
    hi_vasant_panchami: Object.freeze({
      2026: "01-23", 2027: "02-11", 2028: "01-31", 2029: "01-19", 2030: "02-07",
      2031: "01-27", 2032: "02-15", 2033: "02-04", 2034: "01-24", 2035: "02-13",
    }),
    hi_holi: Object.freeze({
      2026: "03-04", 2027: "03-22", 2028: "03-11", 2029: "03-01", 2030: "03-20",
      2031: "03-09", 2032: "03-27", 2033: "03-16", 2034: "03-05", 2035: "03-24",
    }),
    hi_mahavir_jayanti: Object.freeze({
      2026: "03-31", 2027: "04-19", 2028: "04-07", 2029: "04-26", 2030: "04-16",
      2031: "04-05", 2032: "04-23", 2033: "04-12", 2034: "04-01", 2035: "04-20",
    }),
    hi_ganesh_chaturthi: Object.freeze({
      2026: "09-14", 2027: "09-04", 2028: "08-23", 2029: "09-11", 2030: "09-01",
      2031: "09-20", 2032: "09-08", 2033: "08-28", 2034: "09-16", 2035: "09-05",
    }),
    hi_diwali: Object.freeze({
      2026: "11-08", 2027: "10-29", 2028: "10-17", 2029: "11-05", 2030: "10-26",
      2031: "11-14", 2032: "11-02", 2033: "10-22", 2034: "11-10", 2035: "10-30",
    }),
  });

  const HOLIDAYS = Object.freeze([
    // Slovensko (12)
    Object.freeze({ id: "sk_traja_krali", country: "sk", origin: "sk", kind: "state", icon: "👑", theme: "winter", rule: "fixed", md: "01-06" }),
    Object.freeze({ id: "sk_fasiangy", country: "sk", origin: "sk", kind: "cultural", icon: "🎭", theme: "joy", rule: "western_easter_offset", offsetDays: -47 }),
    Object.freeze({ id: "sk_velkonocny_pondelok", country: "sk", origin: "sk", kind: "state", icon: "🥚", theme: "spring", rule: "western_easter_offset", offsetDays: 1 }),
    Object.freeze({ id: "sk_den_matiek", country: "sk", origin: "sk", kind: "cultural", icon: "💐", theme: "joy", rule: "nth_weekday", month: 5, weekday: 0, nth: 2 }),
    Object.freeze({ id: "sk_den_deti", country: "sk", origin: "sk", kind: "cultural", icon: "🎈", theme: "joy", rule: "fixed", md: "06-01" }),
    Object.freeze({ id: "sk_svatojanska_noc", country: "sk", origin: "sk", kind: "cultural", icon: "🔥", theme: "lights", rule: "fixed", md: "06-24" }),
    Object.freeze({ id: "sk_cyril_metod", country: "sk", origin: "sk", kind: "state", icon: "📜", theme: "heritage", rule: "fixed", md: "07-05" }),
    Object.freeze({ id: "sk_den_snp", country: "sk", origin: "sk", kind: "state", icon: "🏔️", theme: "heritage", rule: "fixed", md: "08-29" }),
    Object.freeze({ id: "sk_sedembolestna", country: "sk", origin: "sk", kind: "state", icon: "🔔", theme: "heritage", rule: "fixed", md: "09-15" }),
    Object.freeze({ id: "sk_vznik_csr", country: "sk", origin: "sk", kind: "state", icon: "🏛️", theme: "heritage", rule: "fixed", md: "10-28" }),
    Object.freeze({ id: "sk_mikulas", country: "sk", origin: "sk", kind: "cultural", icon: "🎄", theme: "winter", rule: "fixed", md: "12-06" }),
    Object.freeze({ id: "sk_vianoce", country: "sk", origin: "sk", kind: "state", icon: "🌟", theme: "winter", rule: "fixed", md: "12-25" }),
    // Anglicky hovoriaci svet a medzinárodné dni (12)
    Object.freeze({ id: "en_mlk_day", country: "en", origin: "us", kind: "state", icon: "🕊️", theme: "heritage", rule: "nth_weekday", month: 1, weekday: 1, nth: 3 }),
    Object.freeze({ id: "en_darwin_day", country: "en", origin: "world", kind: "cultural", icon: "🦕", theme: "nature", rule: "fixed", md: "02-12" }),
    Object.freeze({ id: "en_st_patricks_day", country: "en", origin: "ie", kind: "state", icon: "☘️", theme: "spring", rule: "fixed", md: "03-17" }),
    Object.freeze({ id: "en_earth_day", country: "en", origin: "world", kind: "cultural", icon: "🌍", theme: "nature", rule: "fixed", md: "04-22" }),
    Object.freeze({ id: "en_world_bee_day", country: "en", origin: "world", kind: "cultural", icon: "🐝", theme: "nature", rule: "fixed", md: "05-20" }),
    Object.freeze({ id: "en_magna_carta_day", country: "en", origin: "uk", kind: "cultural", icon: "📜", theme: "heritage", rule: "fixed", md: "06-15" }),
    Object.freeze({ id: "en_canada_day", country: "en", origin: "ca", kind: "state", icon: "🍁", theme: "heritage", rule: "fixed", md: "07-01" }),
    Object.freeze({ id: "en_friendship_day", country: "en", origin: "world", kind: "cultural", icon: "🤝", theme: "joy", rule: "fixed", md: "07-30" }),
    Object.freeze({ id: "en_summer_bank_scot", country: "en", origin: "uk", kind: "state", icon: "🌻", theme: "joy", rule: "nth_weekday", month: 8, weekday: 1, nth: 1 }),
    Object.freeze({ id: "en_bonfire_night", country: "en", origin: "uk", kind: "cultural", icon: "🎆", theme: "lights", rule: "fixed", md: "11-05" }),
    Object.freeze({ id: "en_thanksgiving", country: "en", origin: "us", kind: "state", icon: "🥧", theme: "harvest", rule: "thanksgiving" }),
    Object.freeze({ id: "en_nobel_day", country: "en", origin: "world", kind: "cultural", icon: "🏅", theme: "school", rule: "fixed", md: "12-10" }),
    // Nemecko (12)
    Object.freeze({ id: "de_frauentag", country: "de", origin: "de", kind: "state", icon: "🌷", theme: "spring", rule: "fixed", md: "03-08" }),
    Object.freeze({ id: "de_tag_des_baumes", country: "de", origin: "de", kind: "cultural", icon: "🌳", theme: "nature", rule: "fixed", md: "04-25" }),
    Object.freeze({ id: "de_maifeiertag", country: "de", origin: "de", kind: "state", icon: "🌿", theme: "spring", rule: "fixed", md: "05-01" }),
    Object.freeze({ id: "de_europatag", country: "de", origin: "de", kind: "cultural", icon: "⭐", theme: "heritage", rule: "fixed", md: "05-09" }),
    Object.freeze({ id: "de_christi_himmelfahrt", country: "de", origin: "de", kind: "state", icon: "🌤️", theme: "spring", rule: "western_easter_offset", offsetDays: 39 }),
    Object.freeze({ id: "de_grundgesetz", country: "de", origin: "de", kind: "cultural", icon: "⚖️", theme: "heritage", rule: "fixed", md: "05-23" }),
    Object.freeze({ id: "de_pfingstmontag", country: "de", origin: "de", kind: "state", icon: "🌿", theme: "spring", rule: "western_easter_offset", offsetDays: 50 }),
    Object.freeze({ id: "de_friedensfest", country: "de", origin: "de", kind: "state", icon: "🕊️", theme: "joy", rule: "fixed", md: "08-08" }),
    Object.freeze({ id: "de_weltkindertag", country: "de", origin: "de", kind: "state", icon: "🪁", theme: "joy", rule: "fixed", md: "09-20" }),
    Object.freeze({ id: "de_tag_einheit", country: "de", origin: "de", kind: "state", icon: "🕊️", theme: "heritage", rule: "fixed", md: "10-03" }),
    Object.freeze({ id: "de_laternenfest", country: "de", origin: "de", kind: "cultural", icon: "🏮", theme: "lantern", rule: "fixed", md: "11-11" }),
    Object.freeze({ id: "de_erster_advent", country: "de", origin: "de", kind: "cultural", icon: "🕯️", theme: "winter", rule: "first_advent" }),
    // Rusko (12)
    Object.freeze({ id: "ru_novyj_god", country: "ru", origin: "ru", kind: "state", icon: "❄️", theme: "winter", rule: "fixed", md: "01-01" }),
    Object.freeze({ id: "ru_den_zapovednikov", country: "ru", origin: "ru", kind: "cultural", icon: "🌲", theme: "nature", rule: "fixed", md: "01-11" }),
    Object.freeze({ id: "ru_den_nauki", country: "ru", origin: "ru", kind: "cultural", icon: "🔬", theme: "school", rule: "fixed", md: "02-08" }),
    Object.freeze({ id: "ru_maslenica", country: "ru", origin: "ru", kind: "cultural", icon: "🥞", theme: "sun", rule: "maslenica" }),
    Object.freeze({ id: "ru_kozmonautika", country: "ru", origin: "ru", kind: "state", icon: "🚀", theme: "space", rule: "fixed", md: "04-12" }),
    Object.freeze({ id: "ru_pasha", country: "ru", origin: "ru", kind: "cultural", icon: "🥚", theme: "spring", rule: "orthodox_easter_offset", offsetDays: 0 }),
    Object.freeze({ id: "ru_den_bibliotek", country: "ru", origin: "ru", kind: "cultural", icon: "📚", theme: "school", rule: "fixed", md: "05-27" }),
    Object.freeze({ id: "ru_pushkin_day", country: "ru", origin: "ru", kind: "cultural", icon: "📖", theme: "school", rule: "fixed", md: "06-06" }),
    Object.freeze({ id: "ru_den_rossii", country: "ru", origin: "ru", kind: "state", icon: "🎈", theme: "heritage", rule: "fixed", md: "06-12" }),
    Object.freeze({ id: "ru_den_geografa", country: "ru", origin: "ru", kind: "cultural", icon: "🧭", theme: "nature", rule: "fixed", md: "08-18" }),
    Object.freeze({ id: "ru_den_znaniy", country: "ru", origin: "ru", kind: "state", icon: "🔔", theme: "school", rule: "fixed", md: "09-01" }),
    Object.freeze({ id: "ru_ded_moroz", country: "ru", origin: "ru", kind: "cultural", icon: "⛄", theme: "winter", rule: "fixed", md: "11-18" }),
    // Čína (12)
    Object.freeze({ id: "zh_laba", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🥣", theme: "winter", rule: "table", table: "zh_laba", fallbackMd: "01-15" }),
    Object.freeze({ id: "zh_spring_festival", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🐉", theme: "lantern", rule: "table", table: "zh_spring_festival", fallbackMd: "02-10" }),
    Object.freeze({ id: "zh_lantern_festival", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🏮", theme: "lantern", rule: "offset", baseId: "zh_spring_festival", offsetDays: 14 }),
    Object.freeze({ id: "zh_arborday", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🌳", theme: "nature", rule: "fixed", md: "03-12" }),
    Object.freeze({ id: "zh_qingming", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🌱", theme: "spring", rule: "table", table: "zh_qingming", fallbackMd: "04-05" }),
    Object.freeze({ id: "zh_dragon_boat", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🚣", theme: "joy", rule: "table", table: "zh_dragon_boat", fallbackMd: "06-10" }),
    Object.freeze({ id: "zh_qixi", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "✨", theme: "stars", rule: "table", table: "zh_qixi", fallbackMd: "08-14" }),
    Object.freeze({ id: "zh_teachers_day", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "📚", theme: "school", rule: "fixed", md: "09-10" }),
    Object.freeze({ id: "zh_mid_autumn", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🥮", theme: "moon", rule: "table", table: "zh_mid_autumn", fallbackMd: "09-20" }),
    Object.freeze({ id: "zh_double_ninth", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🌼", theme: "harvest", rule: "table", table: "zh_double_ninth", fallbackMd: "10-15" }),
    Object.freeze({ id: "zh_shuangjiang", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🍁", theme: "harvest", rule: "fixed", md: "10-23" }),
    Object.freeze({ id: "zh_dongzhi", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🥟", theme: "winter", rule: "table", table: "zh_dongzhi", fallbackMd: "12-22" }),
    // Japonsko (12)
    Object.freeze({ id: "ja_setsubun", country: "ja", origin: "ja", kind: "cultural", icon: "🫘", theme: "spring", rule: "table", table: "ja_setsubun", fallbackMd: "02-03" }),
    Object.freeze({ id: "ja_tenno_tanjobi", country: "ja", origin: "ja", kind: "state", icon: "🏯", theme: "heritage", rule: "fixed", md: "02-23" }),
    Object.freeze({ id: "ja_hinamatsuri", country: "ja", origin: "ja", kind: "cultural", icon: "🎎", theme: "spring", rule: "fixed", md: "03-03" }),
    Object.freeze({ id: "ja_shunbun_no_hi", country: "ja", origin: "ja", kind: "state", icon: "🌱", theme: "spring", rule: "table", table: "ja_shunbun_no_hi", fallbackMd: "03-20" }),
    Object.freeze({ id: "ja_sakura_no_hi", country: "ja", origin: "ja", kind: "cultural", icon: "🌸", theme: "spring", rule: "fixed", md: "03-27" }),
    Object.freeze({ id: "ja_kodomo_no_hi", country: "ja", origin: "ja", kind: "state", icon: "🎏", theme: "joy", rule: "fixed", md: "05-05" }),
    Object.freeze({ id: "ja_tanabata", country: "ja", origin: "ja", kind: "cultural", icon: "🎋", theme: "stars", rule: "fixed", md: "07-07" }),
    Object.freeze({ id: "ja_umi_no_hi", country: "ja", origin: "ja", kind: "state", icon: "🌊", theme: "nature", rule: "nth_weekday", month: 7, weekday: 1, nth: 3 }),
    Object.freeze({ id: "ja_yama_no_hi", country: "ja", origin: "ja", kind: "state", icon: "⛰️", theme: "nature", rule: "fixed", md: "08-11" }),
    Object.freeze({ id: "ja_sports_day", country: "ja", origin: "ja", kind: "state", icon: "🏅", theme: "joy", rule: "nth_weekday", month: 10, weekday: 1, nth: 2 }),
    Object.freeze({ id: "ja_shichi_go_san", country: "ja", origin: "ja", kind: "cultural", icon: "👘", theme: "heritage", rule: "fixed", md: "11-15" }),
    Object.freeze({ id: "ja_kinro_kansha", country: "ja", origin: "ja", kind: "state", icon: "🌾", theme: "harvest", rule: "fixed", md: "11-23" }),
    // India (12)
    Object.freeze({ id: "hi_makar_sankranti", country: "hi", origin: "hi", kind: "cultural", icon: "🪁", theme: "sun", rule: "fixed", md: "01-14" }),
    Object.freeze({ id: "hi_vasant_panchami", country: "hi", origin: "hi", kind: "cultural", icon: "🌼", theme: "spring", rule: "table", table: "hi_vasant_panchami", fallbackMd: "01-30" }),
    Object.freeze({ id: "hi_republic_day", country: "hi", origin: "hi", kind: "state", icon: "🦚", theme: "heritage", rule: "fixed", md: "01-26" }),
    Object.freeze({ id: "hi_science_day", country: "hi", origin: "hi", kind: "cultural", icon: "🔬", theme: "school", rule: "fixed", md: "02-28" }),
    Object.freeze({ id: "hi_holi", country: "hi", origin: "hi", kind: "state", icon: "🌈", theme: "spring", rule: "table", table: "hi_holi", fallbackMd: "03-14" }),
    Object.freeze({ id: "hi_mahavir_jayanti", country: "hi", origin: "hi", kind: "state", icon: "🕊️", theme: "spring", rule: "table", table: "hi_mahavir_jayanti", fallbackMd: "04-08" }),
    Object.freeze({ id: "hi_yoga_day", country: "hi", origin: "hi", kind: "cultural", icon: "🧘", theme: "nature", rule: "fixed", md: "06-21" }),
    Object.freeze({ id: "hi_independence_day", country: "hi", origin: "hi", kind: "state", icon: "🇮🇳", theme: "heritage", rule: "fixed", md: "08-15" }),
    Object.freeze({ id: "hi_space_day", country: "hi", origin: "hi", kind: "cultural", icon: "🛰️", theme: "space", rule: "fixed", md: "08-23" }),
    Object.freeze({ id: "hi_teachers_day", country: "hi", origin: "hi", kind: "cultural", icon: "📚", theme: "school", rule: "fixed", md: "09-05" }),
    Object.freeze({ id: "hi_ganesh_chaturthi", country: "hi", origin: "hi", kind: "cultural", icon: "🐘", theme: "joy", rule: "table", table: "hi_ganesh_chaturthi", fallbackMd: "09-10" }),
    Object.freeze({ id: "hi_diwali", country: "hi", origin: "hi", kind: "state", icon: "🪔", theme: "lights", rule: "table", table: "hi_diwali", fallbackMd: "11-01" }),
  ]);

  const HOLIDAY_MAP = new Map(HOLIDAYS.map((h) => [h.id, h]));

  const UI_COPY = Object.freeze({
    sk: Object.freeze({
      tabHolidays: "Sviatky sveta",
      title: "Sviatky sveta",
      intro: "Spoznaj sviatky krajín sveta aj medzinárodné dni. Zisti, čo oslavujú deti v Indii, Japonsku, Číne, Kanade, Írsku aj doma!",
      todayBadge: "Dnes je sviatok!",
      beachOpenBadge: "Slávnosť ešte trvá na pláži!",
      upcomingBadge: "Najbližší sviatok",
      tomorrowBadge: "Už zajtra!",
      inDays: "O {n} dní",
      filterAll: "Všetky sviatky",
      kindState: "Štátny",
      kindCultural: "Kultúrny",
      greetingLabel: "Pozdrav",
      factLabel: "Zaujímavosť",
      openBtn: "Pozrieť sviatky sveta",
      progressToday: "Dnes: {flag} {name}",
      progressActive: "Na pláži: {flag} {name}",
      progressUpcoming: "Najbližší: {flag} {name} ({date})",
      globeHolidaysTitle: "Sviatky tejto krajiny",
      globeHolidaysBtn: "Otvoriť kalendár sviatkov",
      goToBeachBtn: "🏖️ Poď na pláž",
      beachNote: "Počas každého sviatku (deň vopred, deň sviatku aj deň po) vyrastú na voľnej pláži pod hlavnými schodami dočasné maľované stánky a po sviatku zas zmiznú.",
      countries: Object.freeze({
        sk: "Slovensko", en: "Británia a USA", de: "Nemecko", ru: "Rusko",
        "zh-Hans": "Čína", ja: "Japonsko", hi: "India",
      }),
      origins: Object.freeze({
        sk: "Slovensko", uk: "Spojené kráľovstvo", us: "USA", ca: "Kanada", ie: "Írsko", world: "Svetové dni",
        de: "Nemecko", ru: "Rusko", "zh-Hans": "Čína", ja: "Japonsko", hi: "India",
      }),
    }),
    en: Object.freeze({
      tabHolidays: "World holidays",
      title: "World Holidays",
      intro: "Explore holidays across countries and world days, and see how children celebrate around the globe!",
      todayBadge: "Festival today!",
      beachOpenBadge: "Beach festival still open!",
      upcomingBadge: "Next holiday",
      tomorrowBadge: "Tomorrow!",
      inDays: "In {n} days",
      filterAll: "All holidays",
      kindState: "Public",
      kindCultural: "Cultural",
      greetingLabel: "Greeting",
      factLabel: "Fun fact",
      openBtn: "View world holidays",
      progressToday: "Today: {flag} {name}",
      progressActive: "On the beach: {flag} {name}",
      progressUpcoming: "Next: {flag} {name} ({date})",
      globeHolidaysTitle: "Holidays in this country",
      globeHolidaysBtn: "Open holiday calendar",
      goToBeachBtn: "🏖️ Go to the beach",
      beachNote: "For every holiday (the day before, the holiday itself, and the day after), temporary painted stalls appear on the open beach under the main stairs and disappear afterward.",
      countries: Object.freeze({
        sk: "Slovakia", en: "UK & USA", de: "Germany", ru: "Russia",
        "zh-Hans": "China", ja: "Japan", hi: "India",
      }),
      origins: Object.freeze({
        sk: "Slovakia", uk: "United Kingdom", us: "United States", ca: "Canada", ie: "Ireland", world: "World days",
        de: "Germany", ru: "Russia", "zh-Hans": "China", ja: "Japan", hi: "India",
      }),
    }),
    de: Object.freeze({
      tabHolidays: "Weltfeiertage",
      title: "Weltfeiertage",
      intro: "Entdecke Feste aus verschiedenen Ländern und Welttage und erfahre, wie Kinder weltweit feiern!",
      todayBadge: "Heute ist Feiertag!",
      beachOpenBadge: "Strandfest läuft noch!",
      upcomingBadge: "Nächster Feiertag",
      tomorrowBadge: "Schon morgen!",
      inDays: "In {n} Tagen",
      filterAll: "Alle Feste",
      kindState: "Staatlich",
      kindCultural: "Kulturell",
      greetingLabel: "Gruß",
      factLabel: "Wissenswert",
      openBtn: "Weltfeiertage ansehen",
      progressToday: "Heute: {flag} {name}",
      progressActive: "Am Strand: {flag} {name}",
      progressUpcoming: "Bald: {flag} {name} ({date})",
      globeHolidaysTitle: "Feste dieses Landes",
      globeHolidaysBtn: "Festkalender öffnen",
      goToBeachBtn: "🏖️ Ab zum Strand",
      beachNote: "Bei jedem Fest (am Vortag, am Festtag und am Tag danach) entstehen am freien Strand unter der Haupttreppe temporäre bemalte Stände und verschwinden danach wieder.",
      countries: Object.freeze({
        sk: "Slowakei", en: "UK & USA", de: "Deutschland", ru: "Russland",
        "zh-Hans": "China", ja: "Japan", hi: "Indien",
      }),
      origins: Object.freeze({
        sk: "Slowakei", uk: "Vereinigtes Königreich", us: "USA", ca: "Kanada", ie: "Irland", world: "Welttage",
        de: "Deutschland", ru: "Russland", "zh-Hans": "China", ja: "Japan", hi: "Indien",
      }),
    }),
    ru: Object.freeze({
      tabHolidays: "Праздники мира",
      title: "Праздники мира",
      intro: "Познакомься с праздниками разных стран и всемирными днями и узнай, как отмечают их дети по всему миру!",
      todayBadge: "Сегодня праздник!",
      beachOpenBadge: "Праздник ещё идёт на пляже!",
      upcomingBadge: "Ближайший праздник",
      tomorrowBadge: "Уже завтра!",
      inDays: "Через {n} дн.",
      filterAll: "Все праздники",
      kindState: "Государственный",
      kindCultural: "Культурный",
      greetingLabel: "Поздравление",
      factLabel: "Интересный факт",
      openBtn: "Открыть праздники мира",
      progressToday: "Сегодня: {flag} {name}",
      progressActive: "На пляже: {flag} {name}",
      progressUpcoming: "Скоро: {flag} {name} ({date})",
      globeHolidaysTitle: "Праздники этой страны",
      globeHolidaysBtn: "Открыть календарь праздников",
      goToBeachBtn: "🏖️ Пойдём на пляж",
      beachNote: "Во время каждого праздника (за день до него, в сам праздник и на следующий день) на свободном пляже под главной лестницей появляются временные расписные палатки, а потом исчезают.",
      countries: Object.freeze({
        sk: "Словакия", en: "Британия и США", de: "Германия", ru: "Россия",
        "zh-Hans": "Китай", ja: "Япония", hi: "Индия",
      }),
      origins: Object.freeze({
        sk: "Словакия", uk: "Великобритания", us: "США", ca: "Канада", ie: "Ирландия", world: "Всемирные дни",
        de: "Германия", ru: "Россия", "zh-Hans": "Китай", ja: "Япония", hi: "Индия",
      }),
    }),
    "zh-Hans": Object.freeze({
      tabHolidays: "世界节日",
      title: "世界节日",
      intro: "了解不同国家和世界日的特色节日，看看世界各地的小朋友怎样欢庆佳节！",
      todayBadge: "今天是节日！",
      beachOpenBadge: "海滩节庆仍在进行！",
      upcomingBadge: "即将到来",
      tomorrowBadge: "就是明天！",
      inDays: "还有 {n} 天",
      filterAll: "全部节日",
      kindState: "法定",
      kindCultural: "文化",
      greetingLabel: "祝福语",
      factLabel: "小知识",
      openBtn: "查看世界节日",
      progressToday: "今日：{flag} {name}",
      progressActive: "海滩节庆：{flag} {name}",
      progressUpcoming: "下个：{flag} {name}（{date}）",
      globeHolidaysTitle: "这个国家的节日",
      globeHolidaysBtn: "打开节日日历",
      goToBeachBtn: "🏖️ 去海滩看看",
      beachNote: "每个节日（前一天、当天和后一天），主楼梯下方的海滩会临时搭起手绘节日小摊，节后自动收起。",
      countries: Object.freeze({
        sk: "斯洛伐克", en: "英美国家", de: "德国", ru: "俄罗斯",
        "zh-Hans": "中国", ja: "日本", hi: "印度",
      }),
      origins: Object.freeze({
        sk: "斯洛伐克", uk: "英国", us: "美国", ca: "加拿大", ie: "爱尔兰", world: "世界日",
        de: "德国", ru: "俄罗斯", "zh-Hans": "中国", ja: "日本", hi: "印度",
      }),
    }),
    ja: Object.freeze({
      tabHolidays: "世界の祝日",
      title: "世界の祝日",
      intro: "いろいろな国の祝日や世界デーを知って、せかいの子どもたちのお祝いをのぞいてみよう！",
      todayBadge: "きょうは祝日！",
      beachOpenBadge: "ビーチのまつりはまだ開催中！",
      upcomingBadge: "つぎの祝日",
      tomorrowBadge: "いよいよ明日！",
      inDays: "あと {n} 日",
      filterAll: "すべての祝日",
      kindState: "国民の祝日",
      kindCultural: "文化のまつり",
      greetingLabel: "あいさつ",
      factLabel: "まめちしき",
      openBtn: "世界の祝日を見る",
      progressToday: "きょう：{flag} {name}",
      progressActive: "ビーチで開催中：{flag} {name}",
      progressUpcoming: "つぎ：{flag} {name}（{date}）",
      globeHolidaysTitle: "この国の祝日・まつり",
      globeHolidaysBtn: "祝日カレンダーをひらく",
      goToBeachBtn: "🏖️ ビーチへ行こう",
      beachNote: "祝日やまつりの前後3日間（前日・当日・翌日）、大階段の下の砂浜にかわいい屋台が登場し、終わるときれいに消えます。",
      countries: Object.freeze({
        sk: "スロバキア", en: "イギリス・アメリカ", de: "ドイツ", ru: "ロシア",
        "zh-Hans": "中国", ja: "日本", hi: "インド",
      }),
      origins: Object.freeze({
        sk: "スロバキア", uk: "イギリス", us: "アメリカ", ca: "カナダ", ie: "アイルランド", world: "世界デー",
        de: "ドイツ", ru: "ロシア", "zh-Hans": "中国", ja: "日本", hi: "インド",
      }),
    }),
    hi: Object.freeze({
      tabHolidays: "विश्व के त्योहार",
      title: "विश्व के त्योहार",
      intro: "अलग-अलग देशों के त्योहार और विश्व दिवस जानो और देखो कि दुनिया भर के बच्चे कैसे खुशियाँ मनाते हैं!",
      todayBadge: "आज त्योहार है!",
      beachOpenBadge: "समुद्र तट का उत्सव अभी जारी है!",
      upcomingBadge: "अगला त्योहार",
      tomorrowBadge: "बस कल ही!",
      inDays: "{n} दिन बाद",
      filterAll: "सभी त्योहार",
      kindState: "राष्ट्रीय",
      kindCultural: "सांस्कृतिक",
      greetingLabel: "शुभकामना",
      factLabel: "रोचक तथ्य",
      openBtn: "विश्व के त्योहार देखें",
      progressToday: "आज: {flag} {name}",
      progressActive: "तट पर उत्सव: {flag} {name}",
      progressUpcoming: "अगला: {flag} {name} ({date})",
      globeHolidaysTitle: "इस देश के त्योहार",
      globeHolidaysBtn: "त्योहार कैलेंडर खोलें",
      goToBeachBtn: "🏖️ समुद्र तट पर चलो",
      beachNote: "हर त्योहार के दौरान (एक दिन पहले, त्योहार के दिन और अगले दिन) मुख्य सीढ़ियों के नीचे खुले तट पर अस्थायी सजे हुए स्टॉल लगते हैं और फिर गायब हो जाते हैं।",
      countries: Object.freeze({
        sk: "स्लोवाकिया", en: "ब्रिटेन और अमेरिका", de: "जर्मनी", ru: "रूस",
        "zh-Hans": "चीन", ja: "जापान", hi: "भारत",
      }),
      origins: Object.freeze({
        sk: "स्लोवाकिया", uk: "यूनाइटेड किंगडम", us: "अमेरिका", ca: "कनाडा", ie: "आयरलैंड", world: "विश्व दिवस",
        de: "जर्मनी", ru: "रूस", "zh-Hans": "चीन", ja: "जापान", hi: "भारत",
      }),
    }),
  });


  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function makeUtcDate(y, m, d) {
    return new Date(Date.UTC(y, m - 1, d));
  }

  function toIso(date) {
    return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
  }

  function parseIso(raw) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(raw || "").trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const dt = makeUtcDate(y, mo, d);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== mo || dt.getUTCDate() !== d) return null;
    return { y, m: mo, d, utc: dt, iso: `${m[1]}-${m[2]}-${m[3]}` };
  }

  function addDaysIso(iso, delta) {
    const parsed = parseIso(iso);
    if (!parsed) return "";
    parsed.utc.setUTCDate(parsed.utc.getUTCDate() + delta);
    return toIso(parsed.utc);
  }

  function diffDays(fromIso, toIsoStr) {
    const a = parseIso(fromIso);
    const b = parseIso(toIsoStr);
    if (!a || !b) return 0;
    return Math.round((b.utc.getTime() - a.utc.getTime()) / 86400000);
  }

  function westernEasterUtc(year) {
    // Meeus/Jones/Butcher Gregorian Easter algorithm
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return makeUtcDate(year, month, day);
  }

  function orthodoxEasterUtc(year) {
    // Meeus Julian Easter algorithm -> Gregorian offset (+13 days for 1900–2099, +14 for 2100–2199)
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31);
    const day = ((d + e + 114) % 31) + 1;
    const dt = makeUtcDate(year, month, day);
    const offset = year >= 2100 ? 14 : 13;
    dt.setUTCDate(dt.getUTCDate() + offset);
    return dt;
  }

  function thanksgivingIso(year) {
    const nov1 = makeUtcDate(year, 11, 1);
    const firstThuOffset = (4 - nov1.getUTCDay() + 7) % 7;
    return `${year}-11-${pad2(1 + firstThuOffset + 21)}`;
  }

  function nthWeekdayIso(year, month, weekday, nth) {
    const first = makeUtcDate(year, month, 1);
    const offset = (weekday - first.getUTCDay() + 7) % 7;
    const day = 1 + offset + (nth - 1) * 7;
    const dt = makeUtcDate(year, month, day);
    if (dt.getUTCMonth() + 1 !== month) return "";
    return toIso(dt);
  }

  function firstAdventIso(year) {
    const dec25 = makeUtcDate(year, 12, 25);
    const dow = dec25.getUTCDay();
    const daysBackTo4th = dow === 0 ? 7 : dow;
    dec25.setUTCDate(dec25.getUTCDate() - daysBackTo4th - 21);
    return toIso(dec25);
  }

  function dateForYear(holidayOrId, year) {
    const y = Math.floor(Number(year));
    if (!Number.isFinite(y) || y < 1900 || y > 2199) return "";
    const h = typeof holidayOrId === "string" ? HOLIDAY_MAP.get(holidayOrId) : holidayOrId;
    if (!h) return "";
    if (h.rule === "fixed") return `${y}-${h.md}`;
    if (h.rule === "table") {
      const tbl = MOVABLE_TABLES[h.table];
      const md = tbl && tbl[y] ? tbl[y] : h.fallbackMd;
      return `${y}-${md}`;
    }
    if (h.rule === "offset") {
      const base = dateForYear(h.baseId, y);
      return base ? addDaysIso(base, h.offsetDays || 0) : "";
    }
    if (h.rule === "thanksgiving") return thanksgivingIso(y);
    if (h.rule === "nth_weekday") return nthWeekdayIso(y, h.month, h.weekday, h.nth);
    if (h.rule === "first_advent") return firstAdventIso(y);
    if (h.rule === "western_easter_offset") {
      const easter = westernEasterUtc(y);
      easter.setUTCDate(easter.getUTCDate() + (h.offsetDays || 0));
      return toIso(easter);
    }
    if (h.rule === "orthodox_easter_offset") {
      const easter = orthodoxEasterUtc(y);
      easter.setUTCDate(easter.getUTCDate() + (h.offsetDays || 0));
      return toIso(easter);
    }
    if (h.rule === "maslenica") {
      const easter = orthodoxEasterUtc(y);
      easter.setUTCDate(easter.getUTCDate() - 49);
      return toIso(easter);
    }
    return "";
  }

  function countryFlag(countryCode) {
    return FLAGS[countryCode] || ORIGIN_FLAGS[countryCode] || "🌍";
  }

  function originFlag(originCode, fallbackCountry) {
    return ORIGIN_FLAGS[originCode] || FLAGS[fallbackCountry] || "🌍";
  }

  function rawForYear(year) {
    const y = Math.floor(Number(year));
    return HOLIDAYS
      .map((h) => ({ ...h, date: dateForYear(h, y), flag: originFlag(h.origin, h.country) }))
      .filter((h) => Boolean(h.date))
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  }

  const SCHEDULE_CACHE = new Map();

  const MAJOR_IDS = new Set([
    "hi_holi", "hi_diwali", "zh_spring_festival", "hi_republic_day",
    "de_tag_einheit", "sk_vianoce", "ru_novyj_god", "en_thanksgiving",
    "ja_kodomo_no_hi",
  ]);

  const PROTECTED_ANCHORS = new Set([
    "sk_den_deti", "ru_kozmonautika", "sk_mikulas", "de_maifeiertag",
    "en_canada_day",
    ...MAJOR_IDS,
  ]);

  // O(n^2) DP max-cardinality independent subsets (replaces 1 << n bitmask)
  function clusterOptionsDP(cluster, cap = 32) {
    const n = cluster.length;
    const prev = new Array(n).fill(-1);
    for (let i = 0; i < n; i++) {
      for (let j = i - 1; j >= 0; j--) {
        if (diffDays(cluster[j].date, cluster[i].date) >= MIN_GAP_DAYS) {
          prev[i] = j;
          break;
        }
      }
    }
    const dp = new Array(n + 1).fill(0);
    for (let i = 0; i < n; i++) {
      const take = 1 + dp[prev[i] + 1];
      const skip = dp[i];
      dp[i + 1] = take > skip ? take : skip;
    }
    const results = [];
    const cur = [];
    const bt = (idx) => {
      if (results.length >= cap) return;
      if (idx < 0) {
        results.push(cur.slice().reverse());
        return;
      }
      const take = 1 + dp[prev[idx] + 1];
      const skip = dp[idx];
      const best = dp[idx + 1];
      if (take === best) {
        cur.push(cluster[idx]);
        bt(prev[idx]);
        cur.pop();
      }
      if (skip === best) {
        bt(idx - 1);
      }
    };
    bt(n - 1);
    // Keep any iconic MAJOR_ID reachable even if sandwiched between two non-major holidays
    for (let i = 0; i < n; i++) {
      if (!MAJOR_IDS.has(cluster[i].id)) continue;
      if (results.some((r) => r.some((it) => it.id === cluster[i].id))) continue;
      const left = cluster.slice(0, i).filter((it) => diffDays(it.date, cluster[i].date) >= MIN_GAP_DAYS);
      const right = cluster.slice(i + 1).filter((it) => diffDays(cluster[i].date, it.date) >= MIN_GAP_DAYS);
      const lBest = left.length ? clusterOptionsDP(left, 4)[0] : [];
      const rBest = right.length ? clusterOptionsDP(right, 4)[0] : [];
      results.push([...lBest, cluster[i], ...rBest]);
    }
    return results;
  }

  function compareNumArray(a, b) {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      if (a[i] !== b[i]) return a[i] - b[i];
    }
    return a.length - b.length;
  }

  function scoreGlobal(countsObj, allItems, year) {
    const lex = COUNTRIES.map((c) => countsObj[c] || 0).sort((a, b) => a - b);
    const minC = lex[0];
    const maxC = lex[lex.length - 1];
    const balBand = -Math.max(1, maxC - minC);
    let majorCount = 0;
    let stateCount = 0;
    for (let i = 0; i < allItems.length; i++) {
      if (MAJOR_IDS.has(allItems[i].id)) majorCount += 1;
      if (allItems[i].kind === "state") stateCount += 1;
    }
    const total = allItems.length;
    const parity = allItems.map((it) => {
      const idx = COUNTRIES.indexOf(it.country);
      return -(year % 2 === 0 ? idx : (COUNTRIES.length - 1 - idx));
    });
    const idKey = allItems.map((it) => it.id).join(",");
    return { minC, balBand, majorCount, lex, total, parity, stateCount, idKey };
  }

  function isBetterScore(cand, best) {
    if (!best) return true;
    if (cand.minC !== best.minC) return cand.minC > best.minC;
    if (cand.balBand !== best.balBand) return cand.balBand > best.balBand;
    if (cand.majorCount !== best.majorCount) return cand.majorCount > best.majorCount;
    const lexCmp = compareNumArray(cand.lex, best.lex);
    if (lexCmp !== 0) return lexCmp > 0;
    if (cand.total !== best.total) return cand.total > best.total;
    const parCmp = compareNumArray(cand.parity, best.parity);
    if (parCmp !== 0) return parCmp > 0;
    if (cand.stateCount !== best.stateCount) return cand.stateCount > best.stateCount;
    return cand.idKey.localeCompare(best.idKey) < 0;
  }

  function scheduleYear(year) {
    const y = Math.floor(Number(year));
    if (!Number.isFinite(y) || y < 1900 || y > 2199) {
      return { scheduled: [], deferred: [] };
    }
    if (SCHEDULE_CACHE.has(y)) return SCHEDULE_CACHE.get(y);

    const items = rawForYear(y);
    const clusters = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!clusters.length) {
        clusters.push([it]);
      } else {
        const last = clusters[clusters.length - 1];
        if (diffDays(last[last.length - 1].date, it.date) < MIN_GAP_DAYS) {
          last.push(it);
        } else {
          clusters.push([it]);
        }
      }
    }

    const baseSelected = [];
    const counts = Object.fromEntries(COUNTRIES.map((c) => [c, 0]));
    const multiOpts = [];
    for (let i = 0; i < clusters.length; i++) {
      const cl = clusters[i];
      if (cl.length === 1) {
        baseSelected.push(cl[0]);
        counts[cl[0].country] = (counts[cl[0].country] || 0) + 1;
      } else {
        multiOpts.push(clusterOptionsDP(cl, 32));
      }
    }

    const chosen = multiOpts.map((opts) => opts[0]);
    const flattenChosen = () => {
      const out = [];
      for (let i = 0; i < chosen.length; i++) {
        const sub = chosen[i];
        for (let k = 0; k < sub.length; k++) out.push(sub[k]);
      }
      return out;
    };

    // Phase 1: greedy initialization from baseCounts
    for (let i = 0; i < multiOpts.length; i++) {
      const opts = multiOpts[i];
      const prefix = [...baseSelected];
      for (let p = 0; p < i; p++) {
        for (let k = 0; k < chosen[p].length; k++) prefix.push(chosen[p][k]);
      }
      let bestScore = null;
      let bestJ = 0;
      for (let j = 0; j < opts.length; j++) {
        const sub = opts[j];
        const candCounts = { ...counts };
        for (let k = 0; k < sub.length; k++) {
          candCounts[sub[k].country] = (candCounts[sub[k].country] || 0) + 1;
        }
        const sc = scoreGlobal(candCounts, [...prefix, ...sub], y);
        if (isBetterScore(sc, bestScore)) {
          bestScore = sc;
          bestJ = j;
        }
      }
      chosen[i] = opts[bestJ];
      for (let k = 0; k < chosen[i].length; k++) {
        counts[chosen[i][k].country] = (counts[chosen[i][k].country] || 0) + 1;
      }
    }

    // Phase 2: coordinate descent (up to 10 passes) + 2-cluster pair-swap if max - min > 1
    for (let pass = 0; pass < 10; pass++) {
      let improved = false;
      for (let i = 0; i < multiOpts.length; i++) {
        const opts = multiOpts[i];
        if (opts.length <= 1) continue;
        let bestScore = scoreGlobal(counts, [...baseSelected, ...flattenChosen()], y);
        let bestOpt = chosen[i];
        for (let k = 0; k < chosen[i].length; k++) {
          counts[chosen[i][k].country] -= 1;
        }
        const withoutI = [];
        for (let p = 0; p < chosen.length; p++) {
          if (p === i) continue;
          for (let k = 0; k < chosen[p].length; k++) withoutI.push(chosen[p][k]);
        }
        for (let j = 0; j < opts.length; j++) {
          const opt = opts[j];
          if (opt === chosen[i]) continue;
          const candCounts = { ...counts };
          for (let k = 0; k < opt.length; k++) {
            candCounts[opt[k].country] = (candCounts[opt[k].country] || 0) + 1;
          }
          const sc = scoreGlobal(candCounts, [...baseSelected, ...withoutI, ...opt], y);
          if (isBetterScore(sc, bestScore)) {
            bestScore = sc;
            bestOpt = opt;
            improved = true;
          }
        }
        chosen[i] = bestOpt;
        for (let k = 0; k < chosen[i].length; k++) {
          counts[chosen[i][k].country] += 1;
        }
      }
      const vals = COUNTRIES.map((c) => counts[c]);
      if (!improved && Math.max(...vals) - Math.min(...vals) > 1) {
        let swapped = false;
        for (let i = 0; i < multiOpts.length && !swapped; i++) {
          if (multiOpts[i].length <= 1) continue;
          for (let j = i + 1; j < multiOpts.length && !swapped; j++) {
            if (multiOpts[j].length <= 1) continue;
            const curSc = scoreGlobal(counts, [...baseSelected, ...flattenChosen()], y);
            for (let k = 0; k < chosen[i].length; k++) counts[chosen[i][k].country] -= 1;
            for (let k = 0; k < chosen[j].length; k++) counts[chosen[j][k].country] -= 1;
            const rest = [];
            for (let p = 0; p < chosen.length; p++) {
              if (p === i || p === j) continue;
              for (let k = 0; k < chosen[p].length; k++) rest.push(chosen[p][k]);
            }
            let bestPair = null;
            let bestPairSc = curSc;
            for (let a = 0; a < multiOpts[i].length; a++) {
              const oi = multiOpts[i][a];
              for (let b = 0; b < multiOpts[j].length; b++) {
                const oj = multiOpts[j][b];
                const cc = { ...counts };
                for (let k = 0; k < oi.length; k++) cc[oi[k].country] += 1;
                for (let k = 0; k < oj.length; k++) cc[oj[k].country] += 1;
                const sc = scoreGlobal(cc, [...baseSelected, ...rest, ...oi, ...oj], y);
                if (isBetterScore(sc, bestPairSc)) {
                  bestPairSc = sc;
                  bestPair = [oi, oj];
                }
              }
            }
            if (bestPair) {
              chosen[i] = bestPair[0];
              chosen[j] = bestPair[1];
              for (let k = 0; k < chosen[i].length; k++) counts[chosen[i][k].country] += 1;
              for (let k = 0; k < chosen[j].length; k++) counts[chosen[j][k].country] += 1;
              improved = true;
              swapped = true;
            } else {
              for (let k = 0; k < chosen[i].length; k++) counts[chosen[i][k].country] += 1;
              for (let k = 0; k < chosen[j].length; k++) counts[chosen[j][k].country] += 1;
            }
          }
        }
      }
      if (!improved) break;
    }

    // Phase 3: strict ±1 balance cap (defer excess unprotected cultural/rotating holidays)
    let scheduled = [...baseSelected, ...flattenChosen()];
    const minC = Math.min(...COUNTRIES.map((c) => counts[c]));
    const maxAllowed = minC + 1;
    for (let ci = 0; ci < COUNTRIES.length; ci++) {
      const cc = COUNTRIES[ci];
      if (counts[cc] <= maxAllowed) continue;
      const excess = counts[cc] - maxAllowed;
      const cands = scheduled
        .filter((it) => it.country === cc && !PROTECTED_ANCHORS.has(it.id))
        .sort((a, b) => {
          const kc = (a.kind === "cultural" ? 0 : 1) - (b.kind === "cultural" ? 0 : 1);
          if (kc !== 0) return kc;
          const ha = (a.id.charCodeAt(3) * 31 + y * 17 + a.id.length * 13) % 97;
          const hb = (b.id.charCodeAt(3) * 31 + y * 17 + b.id.length * 13) % 97;
          return ha - hb || a.id.localeCompare(b.id);
        });
      const dropIds = new Set(cands.slice(0, excess).map((it) => it.id));
      scheduled = scheduled.filter((it) => !dropIds.has(it.id));
      counts[cc] -= dropIds.size;
    }

    scheduled.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    const keptIds = new Set(scheduled.map((it) => it.id));
    const deferred = items
      .filter((it) => !keptIds.has(it.id))
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

    const entry = { scheduled, deferred };
    SCHEDULE_CACHE.set(y, entry);
    return entry;
  }

  function allForYear(year) {
    return scheduleYear(year).scheduled.map((h) => ({ ...h }));
  }

  function deferredForYear(year) {
    return scheduleYear(year).deferred.map((h) => ({ ...h }));
  }

  const ORIGINS = Object.freeze(["sk", "uk", "us", "ca", "ie", "de", "ru", "zh-Hans", "ja", "hi", "world"]);

  function forCountry(countryCode, year) {
    return allForYear(year).filter((h) => h.country === countryCode);
  }

  function forOrigin(originCode, year) {
    return allForYear(year).filter((h) => (h.origin || h.country) === originCode);
  }

  function todayDate() {
    if (typeof MestoCas !== "undefined" && typeof MestoCas.day === "function") {
      const d = MestoCas.day();
      if (parseIso(d)) return d;
    }
    if (typeof miestnyDatum === "function") {
      const d = miestnyDatum();
      if (parseIso(d)) return d;
    }
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }

  function holidaysOn(dateStr) {
    const parsed = parseIso(dateStr);
    if (!parsed) return [];
    return allForYear(parsed.y).filter((h) => h.date === parsed.iso);
  }

  function beachSetFor(holidayOrIdOrTheme) {
    if (!holidayOrIdOrTheme) return "tradicia";
    if (typeof holidayOrIdOrTheme === "object") {
      return THEME_TO_BEACH_SET[holidayOrIdOrTheme.theme] || "tradicia";
    }
    if (typeof holidayOrIdOrTheme === "string") {
      const h = HOLIDAY_MAP.get(holidayOrIdOrTheme);
      if (h) return THEME_TO_BEACH_SET[h.theme] || "tradicia";
      if (Object.hasOwn(THEME_TO_BEACH_SET, holidayOrIdOrTheme)) {
        return THEME_TO_BEACH_SET[holidayOrIdOrTheme];
      }
      if (BEACH_SETS.includes(holidayOrIdOrTheme)) return holidayOrIdOrTheme;
    }
    return "tradicia";
  }

  function beachSpriteFile(holidayOrId) {
    return `sviatky/plaz_${beachSetFor(holidayOrId)}.webp`;
  }

  function activeFestival(dateStr, spanDays = FESTIVAL_SPAN_DAYS) {
    const parsed = parseIso(dateStr);
    if (!parsed) return null;
    const span = Math.max(0, Math.floor(Number(spanDays) || 0));
    const candidates = [
      ...allForYear(parsed.y - 1),
      ...allForYear(parsed.y),
      ...allForYear(parsed.y + 1),
    ];
    let best = null;
    let bestDist = Infinity;
    for (const h of candidates) {
      const dist = Math.abs(diffDays(h.date, parsed.iso));
      if (dist <= span && dist < bestDist) {
        best = h;
        bestDist = dist;
      }
    }
    if (!best) return null;
    const beachSet = beachSetFor(best);
    return {
      ...best,
      beachSet,
      spriteFile: `sviatky/plaz_${beachSet}.webp`,
      dayOffset: diffDays(best.date, parsed.iso),
    };
  }

  function upcoming(dateStr, count = 4) {
    const parsed = parseIso(dateStr);
    if (!parsed) return [];
    const limit = Math.max(1, Math.min(HOLIDAYS.length, Math.floor(Number(count) || 4)));
    const pool = [...allForYear(parsed.y), ...allForYear(parsed.y + 1)]
      .filter((h) => h.date > parsed.iso)
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    return pool.slice(0, limit).map((h) => ({
      ...h,
      daysUntil: diffDays(parsed.iso, h.date),
    }));
  }

  function uiText(langCode) {
    return UI_COPY[langCode] || UI_COPY.en;
  }

  function describe(id, langCode) {
    const h = HOLIDAY_MAP.get(id);
    if (!h) return null;
    const details = (typeof globalThis !== "undefined" && globalThis.MestoSviatkyTexty)
      || (typeof MestoSviatkyTexty !== "undefined" ? MestoSviatkyTexty : null);
    if (!details) return null;
    const langPack = details[langCode] || details.en;
    const row = (langPack && langPack[id]) || (details.en && details.en[id]);
    const ui = uiText(langCode);
    if (!row) return null;
    const origin = h.origin || h.country;
    return {
      id: h.id,
      country: h.country,
      origin,
      groupName: ui.countries[h.country] || h.country,
      countryName: (ui.origins && ui.origins[origin]) || ui.countries[h.country] || origin,
      flag: originFlag(origin, h.country),
      kind: h.kind,
      icon: h.icon,
      theme: h.theme,
      name: row[0],
      summary: row[1],
      fact: row[2],
      greeting: row[3],
    };
  }

  function formatDate(dateStr, langCode) {
    const parsed = parseIso(dateStr);
    if (!parsed) return "";
    if (langCode === "zh-Hans" || langCode === "ja") {
      return `${parsed.m}月${parsed.d}日`;
    }
    if (langCode === "en" || langCode === "hi") {
      return `${parsed.d}/${parsed.m}/${parsed.y}`;
    }
    return `${parsed.d}. ${parsed.m}. ${parsed.y}`;
  }

  return Object.freeze({
    COUNTRIES,
    ORIGINS,
    HOLIDAYS,
    FESTIVAL_SPAN_DAYS,
    MIN_GAP_DAYS,
    BEACH_SETS,
    beachSetFor,
    beachSpriteFile,
    countryFlag,
    originFlag,
    dateForYear,
    rawForYear,
    allForYear,
    deferredForYear,
    forCountry,
    forOrigin,
    holidaysOn,
    activeFestival,
    upcoming,
    describe,
    uiText,
    formatDate,
    todayDate,
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoSviatky = MestoSviatky;
