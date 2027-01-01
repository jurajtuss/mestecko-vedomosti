"use strict";

/**
 * R11a · Svetový kalendár štátnych a kultúrnych sviatkov 7 krajín.
 * - R11a + R11b · 100 % offline, +0,00 MiB trvalej bitmapovej RAM (lazy-load 1 plážového spritu).
 * - 49 sviatkov (7 pre každú zo 7 jazykových krajín: SK, EN, DE, RU, zh-Hans, JA, HI).
 * - Deterministický bezkolízny plánovač (minGap >= 3 dni, prednosť pre krajinu s menším počtom sviatkov v roku).
 * - Pokrýva všetkých 12 mesiacov každého roka vrátane tabuliek 2026–2035 a algoritmov
 *   (Deň vďakyvzdania, Maslenica, Sviatok lampiónov, Prvá adventná nedeľa, n-tý deň v týždni).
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
    hi_holi: Object.freeze({
      2026: "03-04", 2027: "03-22", 2028: "03-11", 2029: "03-01", 2030: "03-20",
      2031: "03-09", 2032: "03-27", 2033: "03-16", 2034: "03-05", 2035: "03-24",
    }),
    hi_diwali: Object.freeze({
      2026: "11-08", 2027: "10-29", 2028: "10-17", 2029: "11-05", 2030: "10-26",
      2031: "11-14", 2032: "11-02", 2033: "10-22", 2034: "11-10", 2035: "10-30",
    }),
  });

  const HOLIDAYS = Object.freeze([
    // Slovensko (7)
    Object.freeze({ id: "sk_traja_krali", country: "sk", origin: "sk", kind: "state", icon: "👑", theme: "winter", rule: "fixed", md: "01-06" }),
    Object.freeze({ id: "sk_den_deti", country: "sk", origin: "sk", kind: "cultural", icon: "🎈", theme: "joy", rule: "fixed", md: "06-01" }),
    Object.freeze({ id: "sk_svatojanska_noc", country: "sk", origin: "sk", kind: "cultural", icon: "🔥", theme: "lights", rule: "fixed", md: "06-24" }),
    Object.freeze({ id: "sk_cyril_metod", country: "sk", origin: "sk", kind: "state", icon: "📜", theme: "heritage", rule: "fixed", md: "07-05" }),
    Object.freeze({ id: "sk_den_snp", country: "sk", origin: "sk", kind: "state", icon: "🏔️", theme: "heritage", rule: "fixed", md: "08-29" }),
    Object.freeze({ id: "sk_mikulas", country: "sk", origin: "sk", kind: "cultural", icon: "🎄", theme: "winter", rule: "fixed", md: "12-06" }),
    Object.freeze({ id: "sk_vianoce", country: "sk", origin: "sk", kind: "state", icon: "🌟", theme: "winter", rule: "fixed", md: "12-25" }),
    // Anglicky hovoriaci svet a medzinárodné dni (7)
    Object.freeze({ id: "en_earth_day", country: "en", origin: "world", kind: "cultural", icon: "🌍", theme: "nature", rule: "fixed", md: "04-22" }),
    Object.freeze({ id: "en_world_bee_day", country: "en", origin: "world", kind: "cultural", icon: "🐝", theme: "nature", rule: "fixed", md: "05-20" }),
    Object.freeze({ id: "en_canada_day", country: "en", origin: "ca", kind: "state", icon: "🍁", theme: "heritage", rule: "fixed", md: "07-01" }),
    Object.freeze({ id: "en_friendship_day", country: "en", origin: "world", kind: "cultural", icon: "🤝", theme: "joy", rule: "fixed", md: "07-30" }),
    Object.freeze({ id: "en_bonfire_night", country: "en", origin: "uk", kind: "cultural", icon: "🎆", theme: "lights", rule: "fixed", md: "11-05" }),
    Object.freeze({ id: "en_thanksgiving", country: "en", origin: "us", kind: "state", icon: "🥧", theme: "harvest", rule: "thanksgiving" }),
    Object.freeze({ id: "en_nobel_day", country: "en", origin: "world", kind: "cultural", icon: "🏅", theme: "school", rule: "fixed", md: "12-10" }),
    // Nemecko (7)
    Object.freeze({ id: "de_maifeiertag", country: "de", origin: "de", kind: "state", icon: "🌿", theme: "spring", rule: "fixed", md: "05-01" }),
    Object.freeze({ id: "de_europatag", country: "de", origin: "de", kind: "cultural", icon: "⭐", theme: "heritage", rule: "fixed", md: "05-09" }),
    Object.freeze({ id: "de_grundgesetz", country: "de", origin: "de", kind: "cultural", icon: "⚖️", theme: "heritage", rule: "fixed", md: "05-23" }),
    Object.freeze({ id: "de_friedensfest", country: "de", origin: "de", kind: "state", icon: "🕊️", theme: "joy", rule: "fixed", md: "08-08" }),
    Object.freeze({ id: "de_tag_einheit", country: "de", origin: "de", kind: "state", icon: "🕊️", theme: "heritage", rule: "fixed", md: "10-03" }),
    Object.freeze({ id: "de_laternenfest", country: "de", origin: "de", kind: "cultural", icon: "🏮", theme: "lantern", rule: "fixed", md: "11-11" }),
    Object.freeze({ id: "de_erster_advent", country: "de", origin: "de", kind: "cultural", icon: "🕯️", theme: "winter", rule: "first_advent" }),
    // Rusko (7)
    Object.freeze({ id: "ru_novyj_god", country: "ru", origin: "ru", kind: "state", icon: "❄️", theme: "winter", rule: "fixed", md: "01-01" }),
    Object.freeze({ id: "ru_maslenica", country: "ru", origin: "ru", kind: "cultural", icon: "🥞", theme: "sun", rule: "maslenica" }),
    Object.freeze({ id: "ru_kozmonautika", country: "ru", origin: "ru", kind: "state", icon: "🚀", theme: "space", rule: "fixed", md: "04-12" }),
    Object.freeze({ id: "ru_pushkin_day", country: "ru", origin: "ru", kind: "cultural", icon: "📖", theme: "school", rule: "fixed", md: "06-06" }),
    Object.freeze({ id: "ru_den_geografa", country: "ru", origin: "ru", kind: "cultural", icon: "🧭", theme: "nature", rule: "fixed", md: "08-18" }),
    Object.freeze({ id: "ru_den_znaniy", country: "ru", origin: "ru", kind: "state", icon: "🔔", theme: "school", rule: "fixed", md: "09-01" }),
    Object.freeze({ id: "ru_ded_moroz", country: "ru", origin: "ru", kind: "cultural", icon: "⛄", theme: "winter", rule: "fixed", md: "11-18" }),
    // Čína (7)
    Object.freeze({ id: "zh_spring_festival", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🐉", theme: "lantern", rule: "table", table: "zh_spring_festival", fallbackMd: "02-10" }),
    Object.freeze({ id: "zh_lantern_festival", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🏮", theme: "lantern", rule: "offset", baseId: "zh_spring_festival", offsetDays: 14 }),
    Object.freeze({ id: "zh_qingming", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🌱", theme: "spring", rule: "table", table: "zh_qingming", fallbackMd: "04-05" }),
    Object.freeze({ id: "zh_dragon_boat", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🚣", theme: "joy", rule: "table", table: "zh_dragon_boat", fallbackMd: "06-10" }),
    Object.freeze({ id: "zh_mid_autumn", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🥮", theme: "moon", rule: "table", table: "zh_mid_autumn", fallbackMd: "09-20" }),
    Object.freeze({ id: "zh_double_ninth", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🌼", theme: "harvest", rule: "table", table: "zh_double_ninth", fallbackMd: "10-15" }),
    Object.freeze({ id: "zh_dongzhi", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🥟", theme: "winter", rule: "table", table: "zh_dongzhi", fallbackMd: "12-22" }),
    // Japonsko (7)
    Object.freeze({ id: "ja_sakura_no_hi", country: "ja", origin: "ja", kind: "cultural", icon: "🌸", theme: "spring", rule: "fixed", md: "03-27" }),
    Object.freeze({ id: "ja_kodomo_no_hi", country: "ja", origin: "ja", kind: "state", icon: "🎏", theme: "joy", rule: "fixed", md: "05-05" }),
    Object.freeze({ id: "ja_tanabata", country: "ja", origin: "ja", kind: "cultural", icon: "🎋", theme: "stars", rule: "fixed", md: "07-07" }),
    Object.freeze({ id: "ja_umi_no_hi", country: "ja", origin: "ja", kind: "state", icon: "🌊", theme: "nature", rule: "nth_weekday", month: 7, weekday: 1, nth: 3 }),
    Object.freeze({ id: "ja_yama_no_hi", country: "ja", origin: "ja", kind: "state", icon: "⛰️", theme: "nature", rule: "fixed", md: "08-11" }),
    Object.freeze({ id: "ja_sports_day", country: "ja", origin: "ja", kind: "state", icon: "🏅", theme: "joy", rule: "nth_weekday", month: 10, weekday: 1, nth: 2 }),
    Object.freeze({ id: "ja_shichi_go_san", country: "ja", origin: "ja", kind: "cultural", icon: "👘", theme: "heritage", rule: "fixed", md: "11-15" }),
    // India (7)
    Object.freeze({ id: "hi_makar_sankranti", country: "hi", origin: "hi", kind: "cultural", icon: "🪁", theme: "sun", rule: "fixed", md: "01-14" }),
    Object.freeze({ id: "hi_republic_day", country: "hi", origin: "hi", kind: "state", icon: "🦚", theme: "heritage", rule: "fixed", md: "01-26" }),
    Object.freeze({ id: "hi_holi", country: "hi", origin: "hi", kind: "state", icon: "🌈", theme: "spring", rule: "table", table: "hi_holi", fallbackMd: "03-14" }),
    Object.freeze({ id: "hi_independence_day", country: "hi", origin: "hi", kind: "state", icon: "🇮🇳", theme: "heritage", rule: "fixed", md: "08-15" }),
    Object.freeze({ id: "hi_space_day", country: "hi", origin: "hi", kind: "cultural", icon: "🛰️", theme: "space", rule: "fixed", md: "08-23" }),
    Object.freeze({ id: "hi_teachers_day", country: "hi", origin: "hi", kind: "cultural", icon: "📚", theme: "school", rule: "fixed", md: "09-05" }),
    Object.freeze({ id: "hi_diwali", country: "hi", origin: "hi", kind: "state", icon: "🪔", theme: "lights", rule: "table", table: "hi_diwali", fallbackMd: "11-01" }),
  ]);

  const HOLIDAY_MAP = new Map(HOLIDAYS.map((h) => [h.id, h]));

  const UI_COPY = Object.freeze({
    sk: Object.freeze({
      tabHolidays: "Sviatky sveta",
      title: "Sviatky sveta",
      intro: "Spoznaj sviatky všetkých 7 krajín našej hry. Zisti, čo oslavujú deti v Indii, Japonsku, Číne, Nemecku aj doma!",
      todayBadge: "Dnes je sviatok!",
      beachOpenBadge: "Slávnosť ešte trvá na pláži!",
      upcomingBadge: "Najbližší sviatok",
      tomorrowBadge: "Už zajtra!",
      inDays: "O {n} dní",
      filterAll: "Všetkých 7 krajín",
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
      beachNote: "Počas každého sviatku (deň vopred, deň sviatku aj deň po) vyrastú na voľnej pláži pod hlavnými schodami dočasné maľované stánky a po sviatku zas zmiznú.",
      countries: Object.freeze({
        sk: "Slovensko", en: "Británia a USA", de: "Nemecko", ru: "Rusko",
        "zh-Hans": "Čína", ja: "Japonsko", hi: "India",
      }),
      origins: Object.freeze({
        sk: "Slovensko", uk: "Spojené kráľovstvo", us: "USA", ca: "Kanada", world: "Svet",
        de: "Nemecko", ru: "Rusko", "zh-Hans": "Čína", ja: "Japonsko", hi: "India",
      }),
    }),
    en: Object.freeze({
      tabHolidays: "World holidays",
      title: "World Holidays",
      intro: "Explore holidays from all 7 countries in the game and see how children celebrate around the globe!",
      todayBadge: "Festival today!",
      beachOpenBadge: "Beach festival still open!",
      upcomingBadge: "Next holiday",
      tomorrowBadge: "Tomorrow!",
      inDays: "In {n} days",
      filterAll: "All 7 countries",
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
      beachNote: "For every holiday (the day before, the holiday itself, and the day after), temporary painted stalls appear on the open beach under the main stairs and disappear afterward.",
      countries: Object.freeze({
        sk: "Slovakia", en: "UK & USA", de: "Germany", ru: "Russia",
        "zh-Hans": "China", ja: "Japan", hi: "India",
      }),
      origins: Object.freeze({
        sk: "Slovakia", uk: "United Kingdom", us: "United States", ca: "Canada", world: "Worldwide",
        de: "Germany", ru: "Russia", "zh-Hans": "China", ja: "Japan", hi: "India",
      }),
    }),
    de: Object.freeze({
      tabHolidays: "Weltfeiertage",
      title: "Weltfeiertage",
      intro: "Entdecke Feste aus allen 7 Ländern unseres Spiels und erfahre, wie Kinder weltweit feiern!",
      todayBadge: "Heute ist Feiertag!",
      beachOpenBadge: "Strandfest läuft noch!",
      upcomingBadge: "Nächster Feiertag",
      tomorrowBadge: "Schon morgen!",
      inDays: "In {n} Tagen",
      filterAll: "Alle 7 Länder",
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
      beachNote: "Bei jedem Fest (am Vortag, am Festtag und am Tag danach) entstehen am freien Strand unter der Haupttreppe temporäre bemalte Stände und verschwinden danach wieder.",
      countries: Object.freeze({
        sk: "Slowakei", en: "UK & USA", de: "Deutschland", ru: "Russland",
        "zh-Hans": "China", ja: "Japan", hi: "Indien",
      }),
      origins: Object.freeze({
        sk: "Slowakei", uk: "Vereinigtes Königreich", us: "USA", ca: "Kanada", world: "Weltweit",
        de: "Deutschland", ru: "Russland", "zh-Hans": "China", ja: "Japan", hi: "Indien",
      }),
    }),
    ru: Object.freeze({
      tabHolidays: "Праздники мира",
      title: "Праздники мира",
      intro: "Познакомься с праздниками всех 7 стран нашей игры и узнай, как отмечают их дети по всему миру!",
      todayBadge: "Сегодня праздник!",
      beachOpenBadge: "Праздник ещё идёт на пляже!",
      upcomingBadge: "Ближайший праздник",
      tomorrowBadge: "Уже завтра!",
      inDays: "Через {n} дн.",
      filterAll: "Все 7 стран",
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
      beachNote: "Во время каждого праздника (за день до него, в сам праздник и на следующий день) на свободном пляже под главной лестницей появляются временные расписные палатки, а потом исчезают.",
      countries: Object.freeze({
        sk: "Словакия", en: "Британия и США", de: "Германия", ru: "Россия",
        "zh-Hans": "Китай", ja: "Япония", hi: "Индия",
      }),
      origins: Object.freeze({
        sk: "Словакия", uk: "Великобритания", us: "США", ca: "Канада", world: "Весь мир",
        de: "Германия", ru: "Россия", "zh-Hans": "Китай", ja: "Япония", hi: "Индия",
      }),
    }),
    "zh-Hans": Object.freeze({
      tabHolidays: "世界节日",
      title: "世界节日",
      intro: "了解游戏中 7 个国家的特色节日，看看世界各地的小朋友怎样欢庆佳节！",
      todayBadge: "今天是节日！",
      beachOpenBadge: "海滩节庆仍在进行！",
      upcomingBadge: "即将到来",
      tomorrowBadge: "就是明天！",
      inDays: "还有 {n} 天",
      filterAll: "全部 7 个国家",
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
      beachNote: "每个节日（前一天、当天和后一天），主楼梯下方的海滩会临时搭起手绘节日小摊，节后自动收起。",
      countries: Object.freeze({
        sk: "斯洛伐克", en: "英美国家", de: "德国", ru: "俄罗斯",
        "zh-Hans": "中国", ja: "日本", hi: "印度",
      }),
      origins: Object.freeze({
        sk: "斯洛伐克", uk: "英国", us: "美国", ca: "加拿大", world: "全球",
        de: "德国", ru: "俄罗斯", "zh-Hans": "中国", ja: "日本", hi: "印度",
      }),
    }),
    ja: Object.freeze({
      tabHolidays: "世界の祝日",
      title: "世界の祝日",
      intro: "ゲームの7つの国の祝日やまつりを知って、せかいの子どもたちのお祝いをのぞいてみよう！",
      todayBadge: "きょうは祝日！",
      beachOpenBadge: "ビーチのまつりはまだ開催中！",
      upcomingBadge: "つぎの祝日",
      tomorrowBadge: "いよいよ明日！",
      inDays: "あと {n} 日",
      filterAll: "7つの国すべて",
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
      beachNote: "祝日やまつりの前後3日間（前日・当日・翌日）、大階段の下の砂浜にかわいい屋台が登場し、終わるときれいに消えます。",
      countries: Object.freeze({
        sk: "スロバキア", en: "イギリス・アメリカ", de: "ドイツ", ru: "ロシア",
        "zh-Hans": "中国", ja: "日本", hi: "インド",
      }),
      origins: Object.freeze({
        sk: "スロバキア", uk: "イギリス", us: "アメリカ", ca: "カナダ", world: "世界",
        de: "ドイツ", ru: "ロシア", "zh-Hans": "中国", ja: "日本", hi: "インド",
      }),
    }),
    hi: Object.freeze({
      tabHolidays: "विश्व के त्योहार",
      title: "विश्व के त्योहार",
      intro: "खेल के सभी 7 देशों के त्योहार जानो और देखो कि दुनिया भर के बच्चे कैसे खुशियाँ मनाते हैं!",
      todayBadge: "आज त्योहार है!",
      beachOpenBadge: "समुद्र तट का उत्सव अभी जारी है!",
      upcomingBadge: "अगला त्योहार",
      tomorrowBadge: "बस कल ही!",
      inDays: "{n} दिन बाद",
      filterAll: "सभी 7 देश",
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
      beachNote: "हर त्योहार के दौरान (एक दिन पहले, त्योहार के दिन और अगले दिन) मुख्य सीढ़ियों के नीचे खुले तट पर अस्थायी सजे हुए स्टॉल लगते हैं और फिर गायब हो जाते हैं।",
      countries: Object.freeze({
        sk: "स्लोवाकिया", en: "ब्रिटेन और अमेरिका", de: "जर्मनी", ru: "रूस",
        "zh-Hans": "चीन", ja: "जापान", hi: "भारत",
      }),
      origins: Object.freeze({
        sk: "स्लोवाकिया", uk: "यूनाइटेड किंगडम", us: "अमेरिका", ca: "कनाडा", world: "विश्व",
        de: "जर्मनी", ru: "रूस", "zh-Hans": "चीन", ja: "जापान", hi: "भारत",
      }),
    }),
  });

  // Compact arrays per language: [name, summary, fact, greeting]
  const DETAILS = Object.freeze({
    sk: Object.freeze({
      sk_den_deti: ["Deň detí", "Veselý sviatok radosti, hier a spoločných výletov pre všetky deti.", "Na Slovensku sa oslavuje od polovice 20. storočia súťažami, divadlom a darčekmi.", "Krásny Deň detí!"],
      sk_cyril_metod: ["Deň sv. Cyrila a Metoda", "Pripomienka učencov, ktorí priniesli písmo hlaholiku a knihy.", "Ich príchod na Veľkú Moravu v roku 863 položil základy písomnej kultúry.", "Pekný sviatočný deň!"],
      sk_mikulas: ["Mikuláš", "Zimný večer, keď si deti čistia čižmičky a čakajú na malé dobroty.", "Podľa tradície sa odmeňuje láskavosť a pomoc druhým.", "Veselého Mikuláša!"],
      en_earth_day: ["Deň Zeme", "Celosvetový deň ochrany prírody, lesov, riek a čistého ovzdušia.", "Ľudia vysádzajú stromy, zbierajú odpadky a učia sa šetriť vodou.", "Chráňme našu Zem!"],
      en_bonfire_night: ["Noc ohňostrojov", "Jesenný večer v Británii plný svetielok, iskričiek a teplých pochúťok.", "Deti sledujú svetelné ohňostroje a spomínajú na historický príbeh z roku 1605.", "Žiarivý večer!"],
      en_thanksgiving: ["Deň vďakyvzdania", "Rodinný sviatok v USA plný vďačnosti za úrodu, domov a dobrých priateľov.", "Oslavuje sa vždy štvrtý novembrový štvrtok pri veľkej spoločnej večeri.", "Ďakujeme za všetko dobré!"],
      de_maifeiertag: ["Prvý máj", "Jarný sviatok práce, oddychu a vítania teplých slnečných dní.", "Na námestiach sa stavajú vysoké ozdobené máje so stuhami.", "Krásny prvý máj!"],
      de_tag_einheit: ["Deň nemeckej jednoty", "Štátny sviatok spojenia dvoch častí Nemecka do jednej krajiny.", "Dátum 3. október pripomína mierové zjednotenie v roku 1990.", "Želáme mier a priateľstvo!"],
      de_laternenfest: ["Sviatok lampiónov", "Rozprávkový večer svätého Martina s farebnými papierovými lampášmi.", "Deti kráčajú v sprievode, spievajú pesničky a delia sa o sladké pečivo.", "Nech svieti tvoj lampión!"],
      ru_maslenica: ["Maslenica", "Veselá rozlúčka so zimou a vítanie jari plné teplých palaciniek bliny.", "Okrúhla zlatistá palacinka symbolizuje teplé jarné slnko.", "Veselú Maslenicu!"],
      ru_kozmonautika: ["Deň kozmonautiky", "Oslava prvého letu človeka do vesmíru a odvahy vedcov i objaviteľov.", "12. apríla 1961 vzlietol Jurij Gagarin na obežnú dráhu okolo Zeme.", "Hor sa ku hviezdam!"],
      ru_den_znaniy: ["Deň vedomostí", "Slávnostný začiatok školského roka s kvetmi, zvončekom a radosťou z učenia.", "Prváčikovia nesú symbolický zvonček, ktorý otvára cestu za poznaním.", "Nech ťa baví učiť sa!"],
      zh_spring_festival: ["Jarný sviatok (Nový rok)", "Najväčší rodinný sviatok v Číne plný červených lampiónov a prianí šťastia.", "Dátum sa riadi mesačným kalendárom a každý rok patrí jednému zo 12 zvierat.", "Šťastný nový rok! (Xīnnián kuàilè)"],
      zh_lantern_festival: ["Sviatok lampiónov", "Kúzelný 15. deň nového roka, keď oblohu a ulice rozžiaria tisíce lampiónov.", "Ľudia hádajú veselé hádanky napísané na lampiónoch a jedia ryžové guľôčky.", "Jasný a radostný večer!"],
      zh_mid_autumn: ["Sviatok stredu jesene", "Rodinný večer pod jasným splnom Mesiaca s koláčikmi zvanými mooncakes.", "Patrí medzi najkrajšie príležitosti, ako si spolu vychutnať nočnú oblohu.", "Krásny mesačný sviatok!"],
      ja_kodomo_no_hi: ["Deň detí (Kodomo no hi)", "Sviatok zdravia, sily a šťastia detí s farebnými rybami z látky.", "Látkové kapry koinobori vejú vo vetre, lebo symbolizujú odvahu plávať proti prúdu.", "Veľa sily a radosti!"],
      ja_tanabata: ["Tanabata (Sviatok hviezd)", "Letný sviatok želaní pod hviezdami napísaných na farebných papierikoch.", "Deti vešajú svoje tajné želania na vetvičky zeleného bambusu.", "Nech sa ti splnia želania!"],
      ja_yama_no_hi: ["Deň hôr", "Deň poďakovania prírode, lesom a vysokým štítom po celom Japonsku.", "Mnoho rodín vyráža na bezpečné výlety do prírody a pozoruje výhľady.", "Uži si krásu hôr!"],
      hi_republic_day: ["Deň republiky", "Významný štátny sviatok Indie na počesť prijatia ústavy krajiny.", "26. januára sa v hlavnom meste koná pestrá prehliadka kultúr všetkých regiónov.", "Šťastný Deň republiky!"],
      hi_holi: ["Holi (Sviatok farieb)", "Jarná oslava radosti, priateľstva a konca zimy s farebnými práškami.", "Ľudia si posielajú úsmevy, spievajú a oslavujú príchod rozkvitnutej jari.", "Veselé a farebné Holi!"],
      hi_diwali: ["Diwali (Sviatok svetiel)", "Hrejivý sviatok víťazstva svetla nad tmou a dobra nad nepokojom.", "Rodiny rozsvecujú malé hlinené lampičky dija a maľujú pred domom vzory rangoli.", "Šťastné a žiarivé Diwali!"],
      sk_traja_krali: ["Traja králi", "Zimný sviatok mudrcov z Východu, ktorý uzatvára vianočné obdobie.", "Na dvere domov sa kriedou píše tradičný nápis s rokmi a požehnaním.", "Pokojný sviatok Troch kráľov!"],
      sk_svatojanska_noc: ["Svätojánska noc", "Čarovný začiatok leta pri ohňoch, speve a lúčnych kvetoch pod hviezdami.", "Ľudia na Slovensku spomínajú na tradíciu preskakovania jánskych ohňov a venčekov.", "Krásnu letnú noc!"],
      sk_den_snp: ["Deň SNP", "Štátny sviatok odvahy a spolupatričnosti ľudí na Slovensku v roku 1944.", "Pripomína historické povstanie v horách s centrom v Banskej Bystrici.", "Vážme si mier a slobodu!"],
      sk_vianoce: ["Vianoce", "Najkrajšie zimné sviatky rodiny, pokoja, kolied a rozžiareného stromčeka.", "V každom dome vonia ihličie, medovníky a deti sa tešia zo sviatočného dňa.", "Šťastné a veselé Vianoce!"],
      en_world_bee_day: ["Svetový deň včiel", "Medzinárodný deň včiel a opeľovačov, ktoré pomáhajú rásť kvetom a ovociu.", "Dátum 20. máj pripomína narodenie slávneho priekopníka včelárstva Antona Janšu.", "Chráňme usilovné včielky!"],
      en_canada_day: ["Deň Kanady", "Štátny sviatok Kanady oslavovaný pod červeno-bielym javorovým listom.", "Pripomína spojenie prvých provincií do spoločnej krajiny v roku 1867.", "Šťastný Deň Kanady!"],
      en_friendship_day: ["Deň priateľstva", "Medzinárodný deň láskavosti, dôvery a kamarátstva medzi deťmi na celom svete.", "OSN ho vyhlásila, aby nám pripomenul, že dobré priateľstvo spája kultúry.", "Ďakujem, že si môj kamarát!"],
      en_nobel_day: ["Deň Nobelových cien a objavov", "Celosvetový deň vedy, literatúry a mieru venovaný veľkým objavom ľudstva.", "10. decembra sa každoročne odovzdávajú slávne ceny v Štokholme a Osle.", "Nech ťa baví objavovať!"],
      de_europatag: ["Deň Európy", "Oslava mieru, priateľstva a spolupráce medzi európskymi krajinami.", "9. máj pripomína Schumanovu deklaráciu z roku 1950, ktorá spojila Európu.", "Spoločne v mieri a priateľstve!"],
      de_grundgesetz: ["Deň nemeckej ústavy", "Slávnostný deň prijatia nemeckej ústavy a pravidiel pre férovú spoločnosť.", "23. mája 1949 bol v Bonne podpísaný základný zákon Nemecka.", "Úcta, pravidlá a spolupráca!"],
      de_friedensfest: ["Augsburský sviatok mieru", "Jedinečný sviatok pokoja a vzájomnej úcty oslavovaný v meste Augsburg.", "Augsburg má ako jediné mesto v Nemecku vlastný miestny zákonný sviatok mieru.", "Želáme pokojný deň!"],
      de_erster_advent: ["Prvá adventná nedeľa", "Pokojný začiatok predvianočného času s prvou zapálenou sviečkou na venci.", "Deti sa tešia na adventný kalendár a vôňu perníkov na vianočných trhoch.", "Krásny začiatok adventu!"],
      ru_novyj_god: ["Nový rok", "Zimná oslava nového začiatku s ozdobenou jedličkou a mandarínkami.", "Rodiny sa stretávajú o polnoci a prajú si zdravie, úsmev a šťastný rok.", "Šťastný Nový rok!"],
      ru_pushkin_day: ["Puškinov deň rozprávok", "Deň básní, kníh a čarovných rozprávok Alexandra Sergejeviča Puškina.", "6. júna si deti čítajú príbehy o zlatej rybke a hovoriacom kocúrovi.", "Krásne čítanie rozprávok!"],
      ru_den_geografa: ["Deň geografov", "Oslava máp, kompasov, expedícií a zvedavého spoznávania našej planéty.", "Pripomína založenie Ruskej geografickej spoločnosti 18. augusta 1845.", "Objavuj svet na mape!"],
      ru_ded_moroz: ["Narodeniny Dedka Mráza", "Zimný rozprávkový deň v zasneženom mestečku Velikij Usťug.", "Práve 18. novembra tam podľa tradície prichádza prvá poriadna zima.", "Veselý zimný pozdrav!"],
      zh_qingming: ["Čching-ming (Jarný sviatok spomienok)", "Jarný deň úcty k predkom, prechádzok v zelenej prírode a púšťania šarkanov.", "Patrí medzi 24 slnečných období čínskeho kalendára a vždy padá na 4. alebo 5. apríla.", "Jasnú a pokojnú jar!"],
      zh_dragon_boat: ["Sviatok dračích lodí", "Živý letný sviatok pretekov maľovaných lodí za zvuku bubnov.", "Ľudia si pochutnávajú na ryžových balíčkoch zongzi zabalených v bambusových listoch.", "Veselý sviatok dračích lodí!"],
      zh_double_ninth: ["Sviatok dvojitej deviatky", "Jesenný sviatok úcty k starším ľuďom, túr na kopce a kvetov chryzantém.", "Oslavuje sa 9. deň 9. lunárneho mesiaca, pretože číslo deväť prináša dlhý život.", "Veľa zdravia starým rodičom!"],
      zh_dongzhi: ["Zimný slnovrat (Tung-č')", "Najkratší deň a najdlhšia noc roka s teplým rodinným obedom.", "Na severe Číny sa jedia knedličky jiaozi a na juhu sladké guľôčky tangyuan.", "Teplý a radostný slnovrat!"],
      ja_sakura_no_hi: ["Deň sakúr", "Jemná jarná oslava rozkvitnutých čerešňových kvetov v parkoch po celom Japonsku.", "Ľudia chodia na pokojné pikniky hanami pod ružovými vetvami čerešní.", "Uži si kvety sakury!"],
      ja_umi_no_hi: ["Deň mora", "Letný sviatok poďakovania oceánu, morským tvorom a bezpečným plavbám.", "Oslavuje sa tretí júlový pondelok výletmi k vode a učením sa o prírode.", "Chráňme čisté moria!"],
      ja_sports_day: ["Deň športu", "Veselý jesenný deň pohybu, hier a radosti zo zdravého tela.", "Pripomína olympijské hry v Tokiu z októbra 1964 a koná sa druhý októbrový pondelok.", "Do toho a veľa radosti z pohybu!"],
      ja_shichi_go_san: ["Šiči-go-san (7-5-3)", "Tradičný deň zdravia a rastu detí vo veku tri, päť a sedem rokov.", "Deti nosia slávnostné kimoná a dostávajú dlhé sladké cukríky chitose-ame.", "Rastite zdravo a šťastne!"],
      hi_makar_sankranti: ["Makar Sankranti", "Sviatok zimnej úrody a návratu slnka plný farebných šarkanov na oblohe.", "Ľudia si delia sladkosti zo sezamu a cukru ako znak priateľstva.", "Nech tvoj šarkan vyletí vysoko!"],
      hi_independence_day: ["Deň nezávislosti Indie", "Veľký štátny sviatok slobody Indie s vlajkami a školskými oslavami.", "15. augusta 1947 sa začala nová kapitola samostatnej Indie.", "Šťastný Deň nezávislosti!"],
      hi_space_day: ["Národný deň vesmíru Indie", "Oslava indických vedcov, rakiet a zvedavého skúmania Mesiaca.", "Pripomína úspešné pristátie modulu Čandraján-3 pri južnom póle Mesiaca v roku 2023.", "Snívaj o vesmíre!"],
      hi_teachers_day: ["Deň učiteľov", "Deň poďakovania učiteľom za trpezlivosť, povzbudenie a nové vedomosti.", "5. septembra sa deti na indických školách učiteľom poďakujú kvetom či básňou.", "Ďakujeme našim učiteľom!"],
    }),
    en: Object.freeze({
      sk_den_deti: ["Children's Day", "A cheerful Slovak celebration of play, curiosity and adventures for kids.", "Schools and towns host games, theatre and outdoor family fun on 1 June.", "Happy Children's Day!"],
      sk_cyril_metod: ["Ss. Cyril and Methodius Day", "A public holiday honouring the scholars who brought writing and books.", "Their arrival in 863 sparked early literacy and literature in Central Europe.", "Warm holiday wishes!"],
      sk_mikulas: ["St. Nicholas Day", "A cosy winter evening when children shine their boots for small treats.", "The tradition celebrates kindness, generosity and sharing with others.", "Happy St. Nicholas Day!"],
      en_earth_day: ["Earth Day", "A global day dedicated to protecting forests, oceans, wildlife and clean air.", "Communities plant trees, recycle and explore smart ways to save water.", "Let's care for our Earth!"],
      en_bonfire_night: ["Bonfire Night", "An autumn British evening brightened by fireworks, lanterns and warm snacks.", "People gather to watch sparkling night skies and remember a story from 1605.", "Have a sparkling evening!"],
      en_thanksgiving: ["Thanksgiving", "A family holiday in the United States for saying thank you for food, home and good friends.", "Celebrated on the fourth Thursday of November with a shared harvest meal.", "Happy Thanksgiving!"],
      de_maifeiertag: ["May Day", "A spring holiday welcoming sunshine, nature and rest after hard work.", "Many towns raise colourful Maypoles decorated with flowing ribbons.", "Happy May Day!"],
      de_tag_einheit: ["German Unity Day", "A national holiday marking the peaceful reuniting of Germany.", "Observed on 3 October to commemorate the historic unification of 1990.", "Peace and friendship to all!"],
      de_laternenfest: ["Lantern Festival (St. Martin)", "A magical autumn walk with glowing homemade paper lanterns.", "Children sing cheerful songs and share sweet bread rolls along the way.", "Let your lantern shine!"],
      ru_maslenica: ["Maslenitsa", "A joyful farewell to winter celebrated with golden round pancakes called blini.", "The warm round pancakes are shaped like the returning spring sun.", "Happy Maslenitsa!"],
      ru_kozmonautika: ["Cosmonautics Day", "A celebration of the first human flight into space and scientific discovery.", "On 12 April 1961, Yuri Gagarin orbited our planet aboard Vostok 1.", "Reach for the stars!"],
      ru_den_znaniy: ["Knowledge Day", "The festive opening of the school year with flowers and a bright first bell.", "First-graders ring a symbolic bell to welcome a new year of discovery.", "Happy learning journey!"],
      zh_spring_festival: ["Spring Festival (New Year)", "The biggest family reunion in China with red lanterns and warm wishes.", "It follows the lunar calendar and introduces one of twelve zodiac animals.", "Happy New Year! (Xīnnián kuàilè)"],
      zh_lantern_festival: ["Lantern Festival", "On day 15 of the lunar new year, glowing lanterns fill evening streets.", "Families solve fun lantern riddles and enjoy sweet round rice dumplings.", "Bright and joyful evening!"],
      zh_mid_autumn: ["Mid-Autumn Festival", "A peaceful evening under the brightest full moon with shared mooncakes.", "Friends and families admire the glowing autumn moon together.", "Happy Mid-Autumn Festival!"],
      ja_kodomo_no_hi: ["Children's Day (Kodomo no hi)", "A joyful Japanese holiday wishing every child health, courage and happiness.", "Colourful carp streamers called koinobori dance proudly in the May breeze.", "Grow strong and smile!"],
      ja_tanabata: ["Tanabata (Star Festival)", "A summer night celebration of stars, stories and handwritten wishes.", "Children tie colourful paper wish strips onto fresh green bamboo branches.", "May your wishes come true!"],
      ja_yama_no_hi: ["Mountain Day", "A day to appreciate mountains, fresh forest air and outdoor nature.", "Families enjoy scenic hikes and learn about Japan's famous peaks.", "Enjoy the mountains!"],
      hi_republic_day: ["Republic Day", "A proud national day celebrating the adoption of India's constitution.", "Every 26 January, colourful parades showcase cultures from across India.", "Happy Republic Day!"],
      hi_holi: ["Holi (Festival of Colours)", "A lively spring celebration of laughter, friendship and bright colour powders.", "People greet one another warmly as flowers bloom and winter ends.", "Happy colourful Holi!"],
      hi_diwali: ["Diwali (Festival of Lights)", "A glowing festival celebrating light over darkness and kindness over gloom.", "Homes shine with small clay lamps called diyas and colourful rangoli art.", "Happy glowing Diwali!"],
      sk_traja_krali: ["Three Kings' Day", "A winter Slovak holiday celebrating the Three Wise Men and closing the Christmas season.", "Families traditionally chalk a blessing over the front door for the new year.", "Peaceful Three Kings' Day!"],
      sk_svatojanska_noc: ["Midsummer Eve (St. John's Night)", "A bright summer-solstice evening of meadow flowers, songs and warm campfires.", "In Slovakia, people recall old legends of glowing bonfires and floating wreaths.", "Have a magical summer night!"],
      sk_den_snp: ["Slovak National Uprising Day", "A national holiday honouring courage, unity and peace in Slovakia in 1944.", "It remembers the historic mountain uprising centred in Banská Bystrica.", "Let's treasure peace and freedom!"],
      sk_vianoce: ["Christmas", "A warm winter celebration of family, carols, kindness and a lit evergreen tree.", "Homes smell of pine and gingerbread while families gather for Christmas Day.", "Merry and peaceful Christmas!"],
      en_world_bee_day: ["World Bee Day", "A global day celebrating bees and pollinators that help flowers and fruit grow.", "Observed on 20 May, the birthday of beekeeping pioneer Anton Janša.", "Let's protect our busy bees!"],
      en_canada_day: ["Canada Day", "Canada's national holiday celebrated beneath the red-and-white maple leaf flag.", "It marks the union of the first provinces into one country on 1 July 1867.", "Happy Canada Day!"],
      en_friendship_day: ["International Day of Friendship", "A worldwide day celebrating trust, kindness and friends across every culture.", "Created by the United Nations to remind us how friendship connects people.", "Thank you for being a friend!"],
      en_nobel_day: ["Nobel Prize & Discovery Day", "A global celebration of science, literature and peace inspired by great discoveries.", "Every 10 December, famous prizes are awarded in Stockholm and Oslo.", "Keep exploring and discovering!"],
      de_europatag: ["Europe Day", "A celebration of peace, friendship and cooperation among European countries.", "9 May marks the 1950 Schuman Declaration that began peaceful European unity.", "Together in peace and friendship!"],
      de_grundgesetz: ["Basic Law Day", "A German civic holiday celebrating fairness, rights and the country's constitution.", "Germany's Basic Law was signed in Bonn on 23 May 1949.", "Respect, fairness and teamwork!"],
      de_friedensfest: ["Augsburg Peace Festival", "A unique festival of peace and mutual respect celebrated in the city of Augsburg.", "Augsburg is the only city in Germany with its own municipal public holiday for peace.", "Wishing you a peaceful day!"],
      de_erster_advent: ["First Sunday of Advent", "A calm beginning to the pre-Christmas season with the first candle on the wreath.", "Children enjoy advent calendars and warm scents at winter town markets.", "Warm First Advent wishes!"],
      ru_novyj_god: ["New Year's Day", "A festive winter start filled with decorated fir trees, music and mandarins.", "Families gather at midnight to wish one another health and a bright year.", "Happy New Year!"],
      ru_pushkin_day: ["Pushkin Fairy-Tale Day", "A day celebrating poetry, books and magical stories by Alexander Pushkin.", "On 6 June, children read beloved tales like the Golden Fish.", "Enjoy a wonderful fairy tale!"],
      ru_den_geografa: ["Geographer's Day", "A celebration of maps, compasses, exploration and learning about our planet.", "It marks the founding of the Russian Geographical Society on 18 August 1845.", "Explore our amazing world!"],
      ru_ded_moroz: ["Ded Moroz's Birthday", "A snowy storybook holiday honouring Ded Moroz's home in Veliky Ustyug.", "Tradition says real winter first arrives there every 18 November.", "Cheerful winter greetings!"],
      zh_qingming: ["Qingming Festival", "A gentle spring day for remembering ancestors, walking outdoors and flying kites.", "It is one of 24 solar terms and always falls on 4 or 5 April.", "Clear skies and peaceful spring!"],
      zh_dragon_boat: ["Dragon Boat Festival", "A lively summer festival featuring painted dragon boat races and drumbeats.", "Families eat sticky-rice zongzi wrapped neatly in green bamboo leaves.", "Happy Dragon Boat Festival!"],
      zh_double_ninth: ["Double Ninth Festival", "An autumn day honouring grandparents, climbing hills and admiring chrysanthemums.", "Held on the 9th day of the 9th lunar month as a symbol of long life.", "Warm wishes to grandparents!"],
      zh_dongzhi: ["Dongzhi (Winter Solstice)", "The shortest day and longest night of the year shared with a warm family meal.", "Families enjoy dumplings in northern China and sweet tangyuan in the south.", "Warm and joyful solstice!"],
      ja_sakura_no_hi: ["Sakura Day (Cherry Blossom Day)", "A gentle spring celebration of blooming cherry blossoms across Japan.", "People enjoy calm hanami picnics beneath soft pink blossom branches.", "Enjoy the cherry blossoms!"],
      ja_umi_no_hi: ["Marine Day", "A summer holiday thanking the ocean, sea creatures and safe voyages.", "Celebrated on the third Monday of July with beach visits and nature learning.", "Let's keep our oceans clean!"],
      ja_sports_day: ["Sports Day", "A cheerful autumn holiday celebrating movement, games and healthy bodies.", "It honours the 1964 Tokyo Olympics on the second Monday of October.", "Have fun moving and playing!"],
      ja_shichi_go_san: ["Shichi-Go-San (7-5-3)", "A traditional day wishing health and growth to children aged three, five and seven.", "Children wear festive outfits and receive long sweet chitose-ame candies.", "Grow healthy and bright!"],
      hi_makar_sankranti: ["Makar Sankranti", "A sunny harvest festival marking longer days with bright kites filling the sky.", "People share sweet sesame treats as a symbol of warmth and friendship.", "May your kite soar high!"],
      hi_independence_day: ["India Independence Day", "India's proud national holiday of freedom celebrated with flags and songs.", "On 15 August 1947, India began a new chapter as an independent nation.", "Happy Independence Day!"],
      hi_space_day: ["National Space Day (India)", "A celebration of scientists, rockets and curious exploration of the Moon.", "It marks Chandrayaan-3's historic landing near the Moon's south pole in 2023.", "Dream big among the stars!"],
      hi_teachers_day: ["Teachers' Day (India)", "A heartfelt day thanking teachers for patience, encouragement and wisdom.", "On 5 September, students share poems, cards and smiles with their teachers.", "Thank you to all teachers!"],
    }),
    de: Object.freeze({
      sk_den_deti: ["Kindertag", "Ein fröhliches Fest mit Spielen, Musik und Ausflügen für alle Kinder.", "In der Slowakei feiern Schulen und Städte am 1. Juni gemeinsam im Freien.", "Schönen Kindertag!"],
      sk_cyril_metod: ["Tag der hl. Kyrill und Method", "Ein Feiertag zu Ehren der Gelehrten, die Schrift und Bücher brachten.", "Ihre Ankunft im Jahr 863 legte den Grundstein für die frühe Schriftsprache.", "Schönen Feiertag!"],
      sk_mikulas: ["Nikolaustag", "Ein gemütlicher Winterabend, an dem Kinder geputzte Stiefel vor die Tür stellen.", "Die Tradition feiert Freundlichkeit, Hilfsbereitschaft und Teilen.", "Schönen Nikolaustag!"],
      en_earth_day: ["Tag der Erde", "Ein weltweiter Tag für den Schutz von Wäldern, Meeren und sauberer Luft.", "Viele Kinder pflanzen Bäume und lernen, Wasser und Energie zu sparen.", "Schützen wir unsere Erde!"],
      en_bonfire_night: ["Feuerwerksnacht", "Ein herbstlicher Abend in Großbritannien voller Lichter und Funken.", "Familien bestaunen leuchtende Feuerwerke und hören die Geschichte von 1605.", "Funkelnden Abend!"],
      en_thanksgiving: ["Erntedankfest (Thanksgiving)", "Ein Familienfest in den USA als Dank für die Ernte, Heimat und gute Freunde.", "Gefeiert wird immer am vierten Donnerstag im November mit einem Festessen.", "Herzlichen Dank!"],
      de_maifeiertag: ["Tag der Arbeit (Erster Mai)", "Ein Frühlingsfeiertag für Erholung, Natur und sonnige Tage.", "Auf vielen Plätzen werden bunte Maibäume mit langen Bändern aufgestellt.", "Schönen ersten Mai!"],
      de_tag_einheit: ["Tag der Deutschen Einheit", "Unser Nationalfeiertag zur friedlichen Vereinigung Deutschlands.", "Am 3. Oktober erinnern wir uns an den gemeinsamen Neubeginn von 1990.", "Frieden und Freundschaft!"],
      de_laternenfest: ["Laternenfest (St. Martin)", "Ein zauberhafter Herbstabend mit selbst gebastelten Papierlaternen.", "Kinder ziehen singend durch die Straßen und teilen süßes Gebäck.", "Lass deine Laterne leuchten!"],
      ru_maslenica: ["Masleniza", "Ein fröhlicher Abschied vom Winter mit warmen goldenen Pfannkuchen.", "Die runden Blini erinnern an die zurückkehrende Frühlingssonne.", "Fröhliche Masleniza!"],
      ru_kozmonautika: ["Tag der Raumfahrt", "Ein Tag zu Ehren des ersten Menschenfluges ins All und kluger Forscher.", "Am 12. April 1961 umrundete Juri Gagarin erstmals unsere Erde.", "Auf zu den Sternen!"],
      ru_den_znaniy: ["Tag des Wissens", "Der festliche Schuljahresbeginn mit Blumen und einer hellen ersten Glocke.", "Erstklässler läuten symbolisch das neue Jahr voller Entdeckungen ein.", "Viel Freude beim Lernen!"],
      zh_spring_festival: ["Frühlingsfest (Neujahr)", "Das größte Familienfest in China mit roten Laternen und guten Wünschen.", "Es richtet sich nach dem Mondkalender und den zwölf Tierkreiszeichen.", "Frohes neues Jahr!"],
      zh_lantern_festival: ["Laternenfest", "Am 15. Tag des neuen Mondjahres erstrahlen tausende bunte Laternen.", "Familien lösen fröhliche Rätsel und essen süße Reisbällchen.", "Leuchtenden Abend!"],
      zh_mid_autumn: ["Mittherbstfest", "Ein ruhiger Abend unter dem hellen Vollmond mit köstlichen Mondkuchen.", "Gemeinsam schaut man in den klaren Nachthimmel und feiert die Familie.", "Schönes Mondfest!"],
      ja_kodomo_no_hi: ["Kindertag (Kodomo no hi)", "Ein japanischer Feiertag für Gesundheit, Mut und Glück aller Kinder.", "Bunte Karpfenfahnen (Koinobori) tanzen im warmen Maiwind.", "Bleib stark und fröhlich!"],
      ja_tanabata: ["Tanabata (Sternenfest)", "Eine Sommernacht voller Sternensagen und handgeschriebener Wünsche.", "Kinder hängen bunte Wunschzettel an frische Bambuszweige.", "Mögen deine Wünsche wahr werden!"],
      ja_yama_no_hi: ["Tag des Berges", "Ein Tag der Dankbarkeit für Berge, Wälder und die weite Natur.", "Viele Familien wandern gemeinsam und genießen die klare Aussicht.", "Viel Freude in den Bergen!"],
      hi_republic_day: ["Tag der Republik", "Ein großer indischer Feiertag zur Feier der Verfassung des Landes.", "Am 26. Januar zeigen bunte Paraden die Vielfalt aller Regionen Indiens.", "Schönen Tag der Republik!"],
      hi_holi: ["Holi (Fest der Farben)", "Ein fröhliches Frühlingsfest voller Musik, Freundschaft und bunter Farben.", "Menschen begrüßen die warme Jahreszeit mit Lachen und Blüten.", "Fröhliches buntes Holi!"],
      hi_diwali: ["Diwali (Lichterfest)", "Ein warmes Fest des Lichts über die Dunkelheit und der Güte.", "Häuser leuchten mit kleinen Tonlampen (Diyas) und bunten Bodenbildern.", "Strahlendes Diwali!"],
      sk_traja_krali: ["Dreikönigstag", "Ein slowakischer Winterfeiertag zu Ehren der Heiligen Drei Könige.", "Traditionell schreibt man mit Kreide einen Segenswunsch an die Haustür.", "Schönen Dreikönigstag!"],
      sk_svatojanska_noc: ["Johannisnacht (Mittsommer)", "Ein leuchtender Sommerabend voller Blumenkränze, Lieder und Lagerfeuer.", "In der Slowakei erinnert man sich an alte Legenden der kurzen Sommernacht.", "Zauberhafte Sommernacht!"],
      sk_den_snp: ["Tag des Slowakischen Nationalaufstands", "Ein Feiertag für Mut, Zusammenhalt und Frieden in der Slowakei im Jahr 1944.", "Er erinnert an die historischen Ereignisse rund um Banská Bystrica.", "Schützen wir Frieden und Freiheit!"],
      sk_vianoce: ["Weihnachten", "Das warme Familienfest voller Lieder, Ruhe und eines leuchtenden Baumes.", "Es duftet nach Tannengrün und Lebkuchen, während Familien zusammen feiern.", "Frohe und friedliche Weihnachten!"],
      en_world_bee_day: ["Weltbienentag", "Ein weltweiter Tag für Bienen und Bestäuber, die Blumen und Obst wachsen lassen.", "Der 20. Mai erinnert an den berühmten Imkerpionier Anton Janša.", "Schützen wir unsere Bienen!"],
      en_canada_day: ["Kanada-Tag (Canada Day)", "Der Nationalfeiertag von Kanada unter der rot-weißen Ahornblatt-Flagge.", "Er erinnert an den Zusammenschluss der ersten Provinzen am 1. Juli 1867.", "Alles Gute zum Kanada-Tag!"],
      en_friendship_day: ["Internationaler Tag der Freundschaft", "Ein weltweiter Tag für Vertrauen, Freundlichkeit und Freunde in aller Welt.", "Die Vereinten Nationen erinnern daran, wie Freundschaft Kulturen verbindet.", "Danke, dass du mein Freund bist!"],
      en_nobel_day: ["Tag der Nobelpreise und Entdeckungen", "Ein weltweiter Tag der Wissenschaft, Literatur und des Friedens.", "Jedes Jahr am 10. Dezember werden die Preise in Stockholm und Oslo verliehen.", "Bleib neugierig und forsche weiter!"],
      de_europatag: ["Europatag", "Ein Fest für Frieden, Freundschaft und Zusammenarbeit in ganz Europa.", "Der 9. Mai erinnert an die Schuman-Erklärung von 1950 für ein geeintes Europa.", "Gemeinsam in Frieden!"],
      de_grundgesetz: ["Tag des Grundgesetzes", "Ein deutscher Gedenktag für Fairness, Rechte und unsere Verfassung.", "Am 23. Mai 1949 wurde das Grundgesetz in Bonn feierlich unterzeichnet.", "Respekt und Fairness für alle!"],
      de_friedensfest: ["Augsburger Hohes Friedensfest", "Ein besonderes Fest des Friedens und Respekts in der Stadt Augsburg.", "Augsburg ist die einzige Stadt Deutschlands mit einem eigenen kommunalen Feiertag.", "Einen friedlichen Tag!"],
      de_erster_advent: ["Erster Advent", "Der ruhige Beginn der Vorweihnachtszeit mit der ersten Kerze am Kranz.", "Kinder freuen sich auf Adventskalender und den Duft von Lebkuchen.", "Schönen ersten Advent!"],
      ru_novyj_god: ["Neujahr", "Ein winterlicher Neubeginn mit geschmücktem Tannenbaum und Mandarinen.", "Familien feiern um Mitternacht und wünschen sich Gesundheit und Glück.", "Frohes neues Jahr!"],
      ru_pushkin_day: ["Puschkin-Märchentag", "Ein Tag voller Gedichte, Bücher und Märchen von Alexander Puschkin.", "Am 6. Juni lesen Kinder gern Geschichten wie das Märchen vom goldenen Fisch.", "Viel Freude beim Lesen!"],
      ru_den_geografa: ["Tag der Geografen", "Ein Fest für Karten, Kompasse, Reisen und das Entdecken unseres Planeten.", "Es erinnert an die Gründung der Russischen Geografischen Gesellschaft 1845.", "Entdecke die weite Welt!"],
      ru_ded_moroz: ["Geburtstag von Väterchen Frost", "Ein märchenhafter Wintertag im verschneiten Städtchen Weliki Ustjug.", "Nach alter Tradition beginnt dort am 18. November der echte Winter.", "Fröhliche Wintergrüße!"],
      zh_qingming: ["Qingming-Fest", "Ein ruhiger Frühlingstag zum Gedenken an Vorfahren, Wandern und Drachensteigen.", "Er gehört zu den 24 Jahresabschnitten und fällt stets auf den 4. oder 5. April.", "Einen klaren Frühlingstag!"],
      zh_dragon_boat: ["Drachenbootfest", "Ein lebendiges Sommerfest mit bunten Drachenboot-Rennen und Trommeln.", "Familien essen Zongzi-Reisklöße, die in grüne Bambusblätter gewickelt sind.", "Fröhliches Drachenbootfest!"],
      zh_double_ninth: ["Fest der doppelten Neun", "Ein Herbstfest für Großeltern, Bergwanderungen und leuchtende Chrysanthemen.", "Gefeiert am 9. Tag des 9. Mondmonats als Symbol für ein langes Leben.", "Alles Gute den Großeltern!"],
      zh_dongzhi: ["Dongzhi (Wintersonnenwende)", "Der kürzeste Tag und die längste Nacht des Jahres mit warmem Familienessen.", "Im Norden isst man Teigtaschen, im Süden süße runde Klebreisbällchen.", "Warme und frohe Sonnenwende!"],
      ja_sakura_no_hi: ["Tag der Kirschblüte (Sakura)", "Ein sanftes Frühlingsfest unter blühenden Kirschbäumen in ganz Japan.", "Viele Familien genießen ruhige Hanami-Picknicks im Park.", "Genieße die Kirschblüten!"],
      ja_umi_no_hi: ["Tag des Meeres", "Ein Sommerfeiertag aus Dank an den Ozean, Meerestiere und sichere Fahrten.", "Er findet am dritten Montag im Juli mit Ausflügen ans Wasser statt.", "Halten wir die Meere sauber!"],
      ja_sports_day: ["Tag des Sports", "Ein fröhlicher Herbsttag für Bewegung, Spiele und Gesundheit.", "Er erinnert an die Olympischen Spiele 1964 in Tokio am zweiten Oktobermontag.", "Viel Spaß beim Bewegen!"],
      ja_shichi_go_san: ["Shichi-Go-San (7-5-3)", "Ein traditioneller Tag für Gesundheit und Wachstum der Kinder mit 3, 5 und 7 Jahren.", "Kinder tragen festliche Kleidung und bekommen lange süße Glücksbonbons.", "Wachse gesund und fröhlich!"],
      hi_makar_sankranti: ["Makar Sankranti", "Ein sonniges Erntefest mit hunderten bunten Drachen am klaren Himmel.", "Man teilt süße Sesam-Leckereien als Zeichen von Wärme und Freundschaft.", "Lass deinen Drachen fliegen!"],
      hi_independence_day: ["Unabhängigkeitstag Indiens", "Indiens großer Feiertag der Freiheit mit Flaggen und fröhlichen Liedern.", "Am 15. August 1947 begann für Indien ein neues Kapitel als freies Land.", "Schönen Unabhängigkeitstag!"],
      hi_space_day: ["Nationaler Raumfahrttag Indiens", "Ein Tag zu Ehren mutiger Forscher, Raketen und der Mondforschung.", "Er erinnert an die erfolgreiche Mondlandung von Chandrayaan-3 im Jahr 2023.", "Träume von den Sternen!"],
      hi_teachers_day: ["Tag der Lehrer (Indien)", "Ein herzlicher Tag des Dankes an Lehrerinnen und Lehrer für Geduld und Wissen.", "Am 5. September schenken Schülerinnen und Schüler Gedichte und kleine Karten.", "Danke an alle Lehrkräfte!"],
    }),
    ru: Object.freeze({
      sk_den_deti: ["День детей", "Весёлый словацкий праздник игр, улыбок и прогулок для всех ребят.", "1 июня в городах проходят конкурсы, спектакли и семейные праздники.", "С Днём детей!"],
      sk_cyril_metod: ["День св. Кирилла и Мефодия", "Праздник в честь просветителей, принёсших письменность и книги.", "Их приход в 863 году положил начало ранней книжной культуре.", "Доброго праздника!"],
      sk_mikulas: ["День святого Николая", "Уютный зимний вечер, когда дети ждут маленькие угощения в сапожках.", "Традиция напоминает о доброте и заботе о других.", "Счастливого зимнего вечера!"],
      en_earth_day: ["День Земли", "Всемирный день бережного отношения к лесам, рекам и чистому воздуху.", "Люди сажают деревья и учатся беречь воду и природу.", "Берегите нашу Землю!"],
      en_bonfire_night: ["Ночь костров и фейерверков", "Осенний вечер в Британии с огнями фейерверков и тёплыми угощениями.", "Семьи любуются искрами в небе и вспоминают историю 1605 года.", "Яркого вечера!"],
      en_thanksgiving: ["День благодарения", "Семейный праздник в США в знак благодарности за урожай, дом и добрых друзей.", "Отмечается в четвёртый четверг ноября за большим общим столом.", "Спасибо за всё доброе!"],
      de_maifeiertag: ["Первое мая", "Весенний праздник труда, отдыха и тёплого солнца.", "На площадях ставят высокие майские деревья с яркими лентами.", "С первым мая!"],
      de_tag_einheit: ["День германского единства", "Государственный праздник мирного объединения Германии.", "3 октября напоминает об историческом событии 1990 года.", "Мира и дружбы!"],
      de_laternenfest: ["Праздник фонариков", "Сказочный осенний вечер святого Мартина с бумажными фонариками.", "Дети идут с песнями и делятся сладкой выпечкой.", "Пусть светит твой фонарик!"],
      ru_maslenica: ["Масленица", "Весёлые проводы зимы и встреча весны с румяными горячими блинами.", "Круглый золотистый блин похож на тёплое весеннее солнышко.", "С весёлой Масленицей!"],
      ru_kozmonautika: ["День космонавтики", "Праздник первого полёта человека в космос и смелых открытий.", "12 апреля 1961 года Юрий Гагарин облетел вокруг Земли.", "К звёздам и открытиям!"],
      ru_den_znaniy: ["День знаний", "Торжественное начало учебного года с цветами и первым звонком.", "Первоклассники открывают новый год интересных уроков и книг.", "С Днём знаний!"],
      zh_spring_festival: ["Праздник весны (Новый год)", "Главный семейный праздник Китая с красными фонарями и пожеланиями счастья.", "Дата определяется по лунному календарю и символу одного из 12 животных.", "С Новым годом!"],
      zh_lantern_festival: ["Праздник фонарей", "В 15-й день нового лунного года улицы освещают тысячи фонарей.", "Люди разгадывают загадки на фонарях и пробуют сладкие рисовые шарики.", "Светлого праздника!"],
      zh_mid_autumn: ["Праздник середины осени", "Тёплый вечер под яркой полной луной с вкусными лунными пряниками.", "Семьи вместе любуются осенним небом и благодарят за урожай.", "С праздником луны!"],
      ja_kodomo_no_hi: ["День детей (Кодомо-но хи)", "Японский праздник здоровья, смелости и радости всех детей.", "Яркие бумажные карпы коинобори развеваются на майском ветру.", "Расти сильным и весёлым!"],
      ja_tanabata: ["Танабата (Праздник звёзд)", "Летняя ночь желаний, написанных на цветных полосках бумаги.", "Дети привязывают свои мечты к зелёным ветвям бамбука.", "Пусть желания сбудутся!"],
      ja_yama_no_hi: ["День гор", "День любви к высоким горам, лесам и свежей природе.", "Многие семьи отправляются в безопасные прогулки на свежем воздухе.", "Прекрасных видов!"],
      hi_republic_day: ["День Республики", "Большой государственный праздник Индии в честь принятия конституции.", "26 января проходит красочный парад культур всех регионов страны.", "С Днём Республики!"],
      hi_holi: ["Холи (Праздник красок)", "Яркий весенний праздник дружбы, смеха и цветных порошков.", "Люди радуются расцвету природы и желают друг другу добра.", "Яркого и доброго Холи!"],
      hi_diwali: ["Дивали (Праздник огней)", "Светлый праздник победы добра и тепла над темнотой.", "Дома украшают глиняными лампадами дия и яркими узорами ранголи.", "Счастливого Дивали!"],
      sk_traja_krali: ["День трёх волхвов", "Зимний словацкий праздник, завершающий рождественское время.", "По традиции на дверях мелом пишут добрый знак и пожелание на год.", "Светлого зимнего праздника!"],
      sk_svatojanska_noc: ["Иванова ночь (Янская ночь)", "Волшебный вечер начала лета с венками из цветов, песнями и кострами.", "В Словакии вспоминают старинные сказки самой короткой летней ночи.", "Чудесной летней ночи!"],
      sk_den_snp: ["День Словацкого восстания", "Государственный праздник смелости и единства Словакии 1944 года.", "Он напоминает об исторических событиях в горах у Банска-Бистрицы.", "Берегите мир и свободу!"],
      sk_vianoce: ["Рождество", "Тёплый семейный праздник колядок, мира и нарядной ёлки.", "В домах пахнет хвоей и пряниками, а семьи собираются вместе.", "Счастливого и светлого Рождества!"],
      en_world_bee_day: ["Всемирный день пчёл", "Международный день пчёл и опылителей, помогающих расти цветам и фруктам.", "20 мая выбрано в честь рождения знаменитого пчеловода Антона Янши.", "Берегите трудолюбивых пчёл!"],
      en_canada_day: ["День Канады", "Государственный праздник Канады под флагом с красным кленовым листом.", "Он отмечает объединение первых провинций в одну страну 1 июля 1867 года.", "С Днём Канады!"],
      en_friendship_day: ["Международный день дружбы", "Праздник доверия, доброты и друзей из разных стран и культур.", "Учреждён ООН, чтобы напомнить: дружба объединяет весь мир.", "Спасибо, что ты мой друг!"],
      en_nobel_day: ["День Нобелевских премий и открытий", "Всемирный день науки, литературы и мира, посвящённый великим открытиям.", "Каждый год 10 декабря премии вручают в Стокгольме и Осло.", "Пусть открытия радуют тебя!"],
      de_europatag: ["День Европы", "Праздник мира, дружбы и сотрудничества между европейскими странами.", "9 мая напоминает о декларации Шумана 1950 года.", "Вместе в мире и дружбе!"],
      de_grundgesetz: ["День Конституции Германии", "Праздничный день принятия Основного закона и справедливых правил.", "23 мая 1949 года Основной закон Германии подписали в Бонне.", "Уважение и честные правила!"],
      de_friedensfest: ["Аугсбургский праздник мира", "Уникальный праздник согласия и уважения, отмечаемый в городе Аугсбург.", "Аугсбург — единственный город Германии с собственным днём мира.", "Желаем мирного дня!"],
      de_erster_advent: ["Первое воскресенье Адвента", "Спокойное начало предпраздничного времени с первой свечой на венке.", "Дети радуются адвент-календарям и аромату имбирных пряников.", "Тёплого начала зимы!"],
      ru_novyj_god: ["Новый год", "Любимый зимний праздник нового начала с пушистой ёлкой и мандаринами.", "Семьи встречаются в полночь и желают друг другу здоровья и радости.", "С Новым годом!"],
      ru_pushkin_day: ["Пушкинский день сказок", "День стихов, книг и волшебных сказок Александра Сергеевича Пушкина.", "6 июня ребята перечитывают истории о золотой рыбке и учёном коте.", "Приятного чтения сказок!"],
      ru_den_geografa: ["День географа", "Праздник карт, компасов, путешествий и знакомства с нашей планетой.", "Он посвящён основанию Русского географического общества 18 августа 1845 года.", "Исследуй наш удивительный мир!"],
      ru_ded_moroz: ["День рождения Деда Мороза", "Сказочный зимний праздник на родине Деда Мороза в Великом Устюге.", "По преданию, именно 18 ноября туда приходит настоящая зима.", "Весёлого зимнего настроения!"],
      zh_qingming: ["Цинмин (Весенний день памяти)", "Светлый весенний день памяти предков, прогулок и запуска воздушных змеев.", "Это один из 24 сезонов китайского календаря, всегда 4 или 5 апреля.", "Ясной и спокойной весны!"],
      zh_dragon_boat: ["Праздник драконьих лодок", "Яркий летний праздник гонок на расписных лодках под звон барабанов.", "Семьи угощаются рисовыми пирогами цзунцзы в бамбуковых листьях.", "С праздником драконьих лодок!"],
      zh_double_ninth: ["Праздник двойной девятки", "Осенний день уважения к бабушкам и дедушкам, прогулок в горах и хризантем.", "Отмечается в 9-й день 9-го лунного месяца как символ долгой жизни.", "Здоровья старшему поколению!"],
      zh_dongzhi: ["Дунчжи (Зимнее солнцестояние)", "Самый короткий день и самая длинная ночь года за тёплым семейным ужином.", "На севере Китая едят пельмени, а на юге сладкие рисовые шарики.", "Тёплого зимнего солнцестояния!"],
      ja_sakura_no_hi: ["День сакуры", "Нежный весенний праздник цветущей вишни в парках по всей Японии.", "Семьи устраивают спокойные пикники ханами под розовыми лепестками.", "Любуйся цветением сакуры!"],
      ja_umi_no_hi: ["День моря", "Летний праздник благодарности океану, морским животным и добрым плаваниям.", "Отмечается в третий понедельник июля прогулками у воды.", "Берегите чистоту морей!"],
      ja_sports_day: ["День спорта", "Весёлый осенний праздник движения, игр и крепкого здоровья.", "Во второй понедельник октября вспоминают Олимпиаду 1964 года в Токио.", "Радости от движения и игр!"],
      ja_shichi_go_san: ["Сити-го-сан (7-5-3)", "Традиционный день здоровья и роста детей в возрасте трёх, пяти и семи лет.", "Дети надевают нарядные кимоно и получают длинные сладкие конфеты.", "Растите здоровыми и смелыми!"],
      hi_makar_sankranti: ["Макар Санкранти", "Солнечный праздник урожая с сотнями цветных воздушных змеев в небе.", "Люди делятся сладким кунжутным угощением в знак дружбы.", "Пусть твой змей взлетит высоко!"],
      hi_independence_day: ["День независимости Индии", "Большой государственный праздник свободы Индии с флагами и песнями.", "15 августа 1947 года открылась новая глава независимой Индии.", "С Днём независимости!"],
      hi_space_day: ["Национальный день космоса Индии", "Праздник учёных, ракет и смелого изучения Луны.", "Он отмечает посадку станции «Чандраян-3» у южного полюса Луны в 2023 году.", "Мечтай о далёких звёздах!"],
      hi_teachers_day: ["День учителя (Индия)", "Тёплый день благодарности учителям за терпение, поддержку и знания.", "5 сентября ученики дарят учителям стихи, открытки и улыбки.", "Спасибо нашим учителям!"],
    }),
    "zh-Hans": Object.freeze({
      sk_den_deti: ["儿童节", "斯洛伐克充满游戏、笑容与郊游的快乐节日。", "每年 6 月 1 日，各地会举办趣味比赛和家庭活动。", "儿童节快乐！"],
      sk_cyril_metod: ["西里尔与美多德日", "纪念带来文字与书籍的两位学者的公共节日。", "他们在 863 年的到来开启了当地早期的书面文化。", "节日愉快！"],
      sk_mikulas: ["圣尼古拉斯节", "孩子们把靴子擦亮、期待冬日小礼物的温馨夜晚。", "这一传统鼓励善良、分享与关爱他人。", "祝你度过温暖的夜晚！"],
      en_earth_day: ["世界地球日", "提醒大家保护森林、河流、海洋与洁净空气的日子。", "许多人会种树、环保分类并学习节约用水。", "一起爱护地球！"],
      en_bonfire_night: ["篝火烟花夜", "英国秋夜里绽放烟花、点亮灯火与品尝热食的节日。", "大家一起仰望夜空，了解发生在 1605 年的历史故事。", "祝你拥有璀璨的夜晚！"],
      en_thanksgiving: ["感恩节", "美国感谢丰收、家人和好朋友的温暖团聚节日。", "每年十一月的第四个星期四，家人共进丰盛晚餐。", "感恩每一份美好！"],
      de_maifeiertag: ["五一劳动节", "迎接阳光、自然与春意，并享受休息的春季假日。", "许多城镇会竖起系着彩色丝带的高高五月柱。", "春日快乐！"],
      de_tag_einheit: ["德国统一日", "纪念德国和平统一的重要国家节日。", "10 月 3 日象征着 1990 年的和平团结与友谊。", "祝愿和平与友谊！"],
      de_laternenfest: ["圣马丁灯笼节", "孩子们提着手工纸灯笼唱着歌散步的梦幻秋夜。", "大家在温暖的灯光下分享香甜面包。", "愿你的灯笼闪闪发亮！"],
      ru_maslenica: ["谢肉节（送冬节）", "吃着金黄色圆薄饼欢送冬天、迎接春天的传统节日。", "圆圆的薄饼象征着温暖明亮的春日太阳。", "祝你欢度春日！"],
      ru_kozmonautika: ["宇航节", "纪念人类首次太空飞行以及勇敢科学探索者的节日。", "1961 年 4 月 12 日，尤里·加加林乘飞船绕地球飞行。", "向星辰出发！"],
      ru_den_znaniy: ["知识日", "带着鲜花与清脆铃声迎接新学年的喜庆日子。", "一年级新生摇响铃铛，开启探索知识的新旅程。", "祝你快乐学习！"],
      zh_spring_festival: ["春节", "中国最盛大的团圆节日，挂满红灯笼、互道新年祝福。", "日期按农历计算，每年对应十二生肖中的一种小动物。", "新年快乐！"],
      zh_lantern_festival: ["元宵节", "农历正月十五夜晚，街头巷尾挂满五彩缤纷的花灯。", "大家一起猜灯谜、吃香甜软糯的汤圆。", "元宵节快乐！"],
      zh_mid_autumn: ["中秋节", "在最圆最亮的秋月下与家人品尝月饼的团聚之夜。", "人们抬头赏月，感受温暖与平安。", "中秋快乐！"],
      ja_kodomo_no_hi: ["儿童节（端午）", "祝愿孩子们健康、勇敢与幸福成长的日本节日。", "彩色鲤鱼旗在五月微风中迎风飘扬。", "愿你健康又勇敢！"],
      ja_tanabata: ["七夕星祭", "在夏日星空下把心愿写在彩色纸条上的浪漫节日。", "小朋友会把愿望挂在翠绿的竹枝上。", "愿你的心愿成真！"],
      ja_yama_no_hi: ["山之日", "感谢群山、森林与大自然馈赠的美好假日。", "许多家庭会去安全徒步，欣赏清新的山景。", "享受山间美景！"],
      hi_republic_day: ["印度共和国日", "庆祝印度宪法正式生效的重要国家节日。", "每年 1 月 26 日都有展现各地多彩文化的盛大游行。", "共和国日快乐！"],
      hi_holi: ["洒红节（胡里节）", "用五颜六色的粉末迎接春天与友谊的欢乐节日。", "人们带着笑容互道祝福，告别寒冷冬天。", "胡里节色彩缤纷！"],
      hi_diwali: ["排灯节", "象征光明战胜黑暗、善良带来希望的温暖节日。", "家家户户点亮陶土油灯，并在门前绘出美丽图案。", "排灯节快乐！"],
      sk_traja_krali: ["三王节", "斯洛伐克告别圣诞季、纪念东方三博士的冬日节日。", "人们会在门楣上用粉笔写下新年祝福。", "祝你度过平安的三王节！"],
      sk_svatojanska_noc: ["圣约翰仲夏夜", "仲夏夜晚点起篝火、唱着歌谣编织花环的明亮夏夜。", "人们在星空下重温斯洛伐克古老的仲夏传说。", "祝你拥有神奇的夏夜！"],
      sk_den_snp: ["斯洛伐克民族起义纪念日", "纪念 1944 年斯洛伐克人民勇气、团结与和平的国家节日。", "人们铭记班斯卡-比斯特里察山区发生的历史故事。", "让我们珍惜和平与自由！"],
      sk_vianoce: ["圣诞节", "充满家人团聚、颂歌、姜饼香气与温暖灯光的冬日佳节。", "松树与彩灯点亮每个家庭的圣诞节。", "祝你圣诞快乐又平安！"],
      en_world_bee_day: ["世界蜜蜂日", "感谢勤劳蜜蜂与传粉小昆虫帮助花朵和水果生长的国际日。", "5 月 20 日纪念著名养蜂先驱安东·扬沙的诞辰。", "一起保护可爱的蜜蜂吧！"],
      en_canada_day: ["加拿大国庆日", "加拿大在红白枫叶旗下欢庆的盛大国家节日。", "纪念 1867 年 7 月 1 日最初的省份联合成加拿大。", "加拿大国庆日快乐！"],
      en_friendship_day: ["国际友谊日", "倡导信任、善意以及跨越不同文化的全球友谊日。", "联合国设立这一天，提醒大家友谊能够连接世界。", "谢谢你成为我的好朋友！"],
      en_nobel_day: ["诺贝尔奖与发现日", "致敬科学、文学与和平伟大发现的世界纪念日。", "每年 12 月 10 日在斯德哥尔摩和奥斯陆颁发诺贝尔奖。", "愿你永远爱探索和发现！"],
      de_europatag: ["欧洲日", "庆祝欧洲各国和平、友谊与团结合作的纪念日。", "5 月 9 日纪念 1950 年开启欧洲和平合作的舒曼宣言。", "愿和平与友谊长存！"],
      de_grundgesetz: ["德国基本法日", "纪念德国宪法确立公平规则与公民权利的重要日子。", "1949 年 5 月 23 日，德国基本法在波恩正式签署。", "尊重规则、彼此合作！"],
      de_friedensfest: ["奥格斯堡和平节", "德国奥格斯堡独有的城市和平与相互尊重节日。", "它是全德国唯一拥有专属城市法定和平假日的城市。", "祝你度过和平愉快的一天！"],
      de_erster_advent: ["将临期第一个主日", "点亮花环上的第一支蜡烛，开启温馨的圣诞前准备时光。", "小朋友会打开倒数日历，感受冬日市集的温暖气息。", "温暖开启冬日时光！"],
      ru_novyj_god: ["新年", "挂满装饰的冷杉树与橘子香气相伴的冬日新起点。", "一家人在午夜团聚，互祝健康、笑容与好运。", "新年快乐！"],
      ru_pushkin_day: ["普希金童话日", "纪念诗人普希金和众多奇幻诗歌童话的阅读节日。", "6 月 6 日，许多孩子会重温金鱼和神奇故事。", "祝你享受精彩的童话时光！"],
      ru_den_geografa: ["地理学家日", "致敬地图、指南针、探险精神和认识地球的节日。", "纪念 1845 年 8 月 18 日俄罗斯地理学会成立。", "去地图上探索精彩世界吧！"],
      ru_ded_moroz: ["严寒老人诞生日", "在白雪皑皑的大乌斯秋格庆祝冬日童话人物的节日。", "按照传统，11 月 18 日那里会迎来第一场真正的冬天。", "送上欢乐的冬日祝福！"],
      zh_qingming: ["清明节", "踏青赏春、缅怀先辈并放飞纸鸢的传统春日节日。", "清明属于二十四节气之一，通常落在公历 4 月 4 日或 5 日。", "愿你度过清朗的春日！"],
      zh_dragon_boat: ["端午节", "伴随着锣鼓声进行彩绘龙舟竞渡的活力夏节。", "家家户户品尝用竹叶包裹的香甜软糯粽子。", "端午安康！"],
      zh_double_ninth: ["重阳节", "敬老爱老、登高望远并欣赏金秋菊花的传统节日。", "农历九月初九因两个“九”寓意健康长寿。", "祝爷爷奶奶健康长寿！"],
      zh_dongzhi: ["冬至", "一年中白昼最短、黑夜最长的日子，也是团圆暖冬的节日。", "北方习惯吃热腾腾的饺子，南方喜欢吃甜甜的汤圆。", "冬至温暖又快乐！"],
      ja_sakura_no_hi: ["樱花日", "欣赏日本各地公园里粉色樱花盛开的温柔春日纪念日。", "人们会在樱花树下安安静静地享受赏花野餐。", "愿你欣赏到美丽的樱花！"],
      ja_umi_no_hi: ["海之日", "感谢蔚蓝大海、海洋生物以及平安航行的夏日国民假日。", "每年七月第三个星期一，大家会去海边认识自然。", "一起守护清澈的海洋！"],
      ja_sports_day: ["运动之日", "享受奔跑、游戏与健康活力的秋日欢乐假日。", "十月第二个星期一，纪念 1964 年东京奥运会。", "快乐运动，充满活力！"],
      ja_shichi_go_san: ["七五三节", "祝愿三岁、五岁和七岁孩子健康成长的日本传统节日。", "孩子们会穿上漂亮的和服，领到长长的千岁糖。", "愿你健康勇敢地长大！"],
      hi_makar_sankranti: ["马卡尔桑克兰蒂节", "迎接白昼变长、满天飞舞彩色风筝的印度丰收节日。", "大家会分享芝麻甜点，传递温暖与友谊。", "愿你的风筝越飞越高！"],
      hi_independence_day: ["印度独立日", "挥舞国旗、唱响欢歌纪念印度自由的重要国家节日。", "1947 年 8 月 15 日，印度开启了独立自主的新篇章。", "独立日快乐！"],
      hi_space_day: ["印度国家航天日", "致敬科学家、火箭以及勇敢探索月球的纪念日。", "纪念 2023 年“月船三号”在月球南极附近成功着陆。", "去追逐闪耀的星辰吧！"],
      hi_teachers_day: ["印度教师节", "感谢老师们耐心教导、鼓励与分享知识的温馨日子。", "9 月 5 日，学生们会送上诗歌、贺卡和真诚的笑容。", "谢谢敬爱的老师们！"],
    }),
    ja: Object.freeze({
      sk_den_deti: ["子どもの日（スロバキア）", "あそびやえがおがいっぱいの、子どもたちの楽しいお祝い。", "6月1日にはゲームやおしばいなど、家族で楽しむ催しが開かれます。", "楽しい子どもの日を！"],
      sk_cyril_metod: ["聖キリルとメトディウスの日", "文字と本を伝えた学者たちをおぼえるスロバキアの祝日。", "863年のできごとが、ことばと本の文化の土台になりました。", "よい祝日を！"],
      sk_mikulas: ["聖ニコラウスの日", "くつをみがいて、小さなおかしを楽しみに待つ冬の夜。", "やさしさや分かち合いを大切にする昔からの習慣です。", "たのしい冬の夜を！"],
      en_earth_day: ["アースデイ（地球の日）", "森や川、海、きれいな空気を大切に守る世界の日。", "木を植えたり、水を大切に使ったりする活動が広がります。", "地球を大切にしよう！"],
      en_bonfire_night: ["ボンファイアナイト", "イギリスの秋の夜を花火とあたたかい灯りで彩るお祭り。", "夜空の花火を見上げながら1605年の物語をふり返ります。", "きらめく夜を！"],
      en_thanksgiving: ["感謝祭（サンクスギビング）", "アメリカでみのりやおうち、友だちにありがとうを伝える家族の日。", "11月の第4木曜日にみんなで食卓をかこみます。", "いつもありがとう！"],
      de_maifeiertag: ["メーデー（5月1日）", "春の日ざしと自然をよろこび、体を休めるドイツの祝日。", "広場にはカラフルなリボンをかざった五月柱が立ちます。", "すてきな5月を！"],
      de_tag_einheit: ["ドイツ統一の日", "ドイツが平和にひとつになったことを祝う国民の祝日。", "10月3日は1990年の歴史的な日を記念しています。", "平和と友情を！"],
      de_laternenfest: ["ランタンまつり", "手づくりの紙ランタンをもって歩く、やさしい秋の夜。", "歌をうたいながらあたたかい灯りとパンを分かち合います。", "ランタンが明るく光りますように！"],
      ru_maslenica: ["マースレニツァ", "あたたかい丸いクレープで冬を見送り、春をむかえるお祭り。", "金色のまるいクレープは春の太陽をあらわしています。", "たのしい春むかえを！"],
      ru_kozmonautika: ["宇宙の日", "人類初の宇宙飛行と科学のチャレンジをお祝いする日。", "1961年4月12日にユーリー・ガガーリンが地球を周回しました。", "星をめざして！"],
      ru_den_znaniy: ["知識の日", "花と明るいベルの音で新しい学年をはじめる楽しい日。", "1年生がベルをならして学びの旅へ出発します。", "楽しく学ぼう！"],
      zh_spring_festival: ["春節（旧正月）", "赤いランタンをかざり家族が集まる中国最大の祝日。", "月のカレンダーできまり、12の動物（えと）がめぐります。", "あけましておめでとう！"],
      zh_lantern_festival: ["元宵節（ランタン節）", "旧正月の15日目の夜、たくさんの灯りが街を照らします。", "灯りのなぞなぞや甘いおだんごを家族で楽しみます。", "明るい夜を！"],
      zh_mid_autumn: ["中秋節", "まるい満月の下で月餅を分け合う静かな秋の夜。", "みんなで夜空を見上げて家族のしあわせを願います。", "すてきなお月見を！"],
      ja_kodomo_no_hi: ["こどもの日", "子どもたちの元気と勇気、しあわせを願う日本の祝日。", "5月の風にカラフルなこいのぼりが大きく泳ぎます。", "元気にすくすく育ってね！"],
      ja_tanabata: ["七夕（たなばた）", "夏の夜空と星に願いごとをおくるやさしいお祭り。", "色のついた短冊にねがいを書いて竹の枝にかざります。", "願いごとがかないますように！"],
      ja_yama_no_hi: ["山の日", "山や森、しぜんにありがとうを伝える日本の祝日。", "家族でハイキングをして景色を楽しむ人も多いです。", "山の自然を楽しもう！"],
      hi_republic_day: ["共和国記念日", "インドの憲法ができたことを祝う大切な国民の祝日。", "1月26日には各地の文化を紹介する華やかなパレードが行われます。", "よい共和国記念日を！"],
      hi_holi: ["ホーリー（色の祭り）", "カラフルな粉とえがおで春の訪れを祝う明るいお祭り。", "友だちや家族といっしょに冬の終わりを喜びます。", "カラフルなホーリーを！"],
      hi_diwali: ["ディワリ（光の祭り）", "光が暗やみに勝つことを祝うあたたかいインドのお祭り。", "小さな土のランプ（ディヤ）と美しい模様で家を飾ります。", "明るいディワリを！"],
      sk_traja_krali: ["三博士の日", "クリスマスのかざりをしまう、スロバキアの冬の祝日。", "家の入り口にチョークでしあわせのしるしを書く習慣があります。", "おだやかな冬の祝日を！"],
      sk_svatojanska_noc: ["聖ヨハネの仲夏祭", "たき火とうた、花のかんむりで夏の始まりを祝うやさしい夜。", "スロバキアではいちばん短い夏夜のむかし話を楽しみます。", "すてきな夏の夜を！"],
      sk_den_snp: ["スロバキア民族蜂起記念日", "1944年のスロバキアでの勇気と助け合いをおぼえる国民の祝日。", "山にかこまれたバンスカー・ビストリツァの歴史を伝えます。", "平和と自由を大切にしよう！"],
      sk_vianoce: ["クリスマス", "かぞくで歌やあかりを楽しむ、あたたかなスロバキアの冬の祝い。", "もみの木とジンジャーブレッドのいい香りが家に広がります。", "あたたかいクリスマスを！"],
      en_world_bee_day: ["世界ミツバチの日", "花やくだものを育てるミツバチと虫たちを守る世界の日。", "5月20日は養蜂を広めたアントン・ヤンシャの誕生日です。", "小さなミツバチを大切に！"],
      en_canada_day: ["カナダ・デー", "赤と白のカエデの旗のもとでお祝いするカナダの祝日。", "1867年7月1日に最初の州がひとつになった日を記念しています。", "ハッピー・カナダ・デー！"],
      en_friendship_day: ["国際フレンドシップ・デー", "国や文化をこえた信頼とやさしさ、友だちを大切にする世界の日。", "国連がつくった、友じょうが世界をつなぐことを思い出す日です。", "いつもなかよくしてくれてありがとう！"],
      en_nobel_day: ["ノーベル賞と発見の日", "科学・文学・平和の大きな発見をお祝いする世界の日。", "毎年12月10日にストックホルムとオスロで賞が贈られます。", "たくさん発見しよう！"],
      de_europatag: ["ヨーロッパ・デー", "ヨーロッパの国々の平和と友情、協力をよろこぶ日。", "5月9日は1950年のシューマン宣言を記念しています。", "平和と友情をいっしょに！"],
      de_grundgesetz: ["ドイツ基本法の日", "公平なルールとみんなの権利を定めたドイツの憲法をおぼえる日。", "1949年5月23日にボンで基本法が署名されました。", "思いやりとフェアな心を！"],
      de_friedensfest: ["アウクスブルク平和祭", "ドイツのアウクスブルク市だけで祝われる特別な平和のお祭り。", "市だけの法定の祝日があるのはドイツでここだけです。", "おだやかな平和の一日を！"],
      de_erster_advent: ["アドベント第1日曜日", "リースに1本目のキャンドルをともして冬じたくを始める日。", "カレンダーをめくりながら、あたたかなお菓子を楽しみます。", "やさしい冬の始まりを！"],
      ru_novyj_god: ["お正月（ロシアの新年）", "きれいなモミの木とみかんの香りで迎える冬の新しい一年。", "まよなかに家族が集まり、元気としあわせを願い合います。", "あけましておめでとう！"],
      ru_pushkin_day: ["プーシキン童話の日", "詩人プーシキンのふしぎな童話や詩に親しむ楽しい日。", "6月6日には「金のさかな」などのお話が広く読まれます。", "楽しいおはなしを読もう！"],
      ru_den_geografa: ["地理学者の日", "地図やコンパス、ぼうけん、地球のふしぎを祝う日。", "1845年8月18日のロシア地理学会の設立を記念しています。", "地図でせかいを旅しよう！"],
      ru_ded_moroz: ["ジェド・マロースの誕生日", "雪の町ヴェリキー・ウスチュグで祝う冬の童話の日。", "昔からのつたえでは、11月18日にほんものの冬がやってきます。", "たのしい冬のあいさつを！"],
      zh_qingming: ["清明節（せいめいせつ）", "ご先祖をおもい、春のさんぽやたこ揚げを楽しむ中国の祝日。", "二十四節気のひとつで、毎年4月4日か5日におとずれます。", "あかるい春の一日を！"],
      zh_dragon_boat: ["端午節（ドラゴンボート祭）", "たいこの音に合わせて色あざやかな竜舟が競争する夏の祭り。", "竹の葉でつつんだもち米のちまき（粽）を食べてお祝いします。", "楽しいドラゴンボート祭を！"],
      zh_double_ninth: ["重陽節（ちょうようせつ）", "おじいちゃん・おばあちゃんの健康を願い、山登りや菊の花を楽しむ日。", "旧暦9月9日で、9がかさなるおめでたい秋の祭りです。", "いつまでもお元気で！"],
      zh_dongzhi: ["冬至（とうじ）", "一年でいちばん昼が短く夜が長い日に、家族であたたかいごはんを食べる日。", "中国の北では水ぎょうざ、南では甘いおだんごを食べます。", "あたたかい冬至を！"],
      ja_sakura_no_hi: ["さくらの日", "日本じゅうに咲くピンクの桜をゆっくり楽しむ春のお祝い。", "公園で花見ピクニックをして、季節の美しさを感じます。", "きれいな桜を楽しもう！"],
      ja_umi_no_hi: ["海の日", "広い海と海の生きもの、安全な船の旅にありがとうを伝える祝日。", "7月の第3月曜日に、海辺で自然を学ぶ人もたくさんいます。", "きれいな海を守ろう！"],
      ja_sports_day: ["スポーツの日", "体を動かして、元気とえがおを育てる秋の国民の祝日。", "10月の第2月曜日に、1964年東京オリンピックを記念します。", "たのしく体を動かそう！"],
      ja_shichi_go_san: ["七五三（しちごさん）", "3歳・5歳・7歳の子どもたちの健康と成長をお祝いする日本の行事。", "きれいな着物で出かけ、長い「千歳あめ」を手に笑顔になります。", "すくすく元気に育ってね！"],
      hi_makar_sankranti: ["マカール・サンクランティ", "春に向かう太陽をよろこび、空いっぱいに色とりどりのたこを揚げる祭り。", "ごまの甘いお菓子を分け合って、なかよしを確かめ合います。", "たこが高く上がりますように！"],
      hi_independence_day: ["インド独立記念日", "国旗と明るい歌でインドの自由をお祝いする大切な国民の祝日。", "1947年8月15日に新しい歴史がはじまりました。", "よい独立記念日を！"],
      hi_space_day: ["インド宇宙の日", "科学者やロケット、そして月の大発見をお祝いする日。", "2023年のチャンドラヤーン3号の月面着陸を記念しています。", "宇宙のゆめを広げよう！"],
      hi_teachers_day: ["先生の日（インド）", "やさしく教えてくれる先生に「ありがとう」を伝える日。", "9月5日に、子どもたちが詩やカードで感謝の気持ちを贈ります。", "先生、いつもありがとう！"],
    }),
    hi: Object.freeze({
      sk_den_deti: ["बाल दिवस (स्लोवाकिया)", "बच्चों के लिए खेल, मुस्कान और सैर से भरा आनंदमय उत्सव।", "1 जून को शहरों में खेल प्रतियोगिताएँ और नाटक आयोजित होते हैं।", "बाल दिवस की शुभकामनाएँ!"],
      sk_cyril_metod: ["संत सिरिल और मेथोडियस दिवस", "लिपि और पुस्तकें लाने वाले विद्वानों को याद करने वाला दिवस।", "सन 863 में उनके आगमन से शुरुआती लेखन संस्कृति आगे बढ़ी।", "शुभ उत्सव दिवस!"],
      sk_mikulas: ["संत निकोलस दिवस", "सर्दियों की वह शाम जब बच्चे अपने जूते चमकाकर उपहार की राह देखते हैं।", "यह परंपरा दयालुता और सबके साथ बाँटने की सीख देती है।", "सुखद शीतकालीन शाम!"],
      en_earth_day: ["पृथ्वी दिवस", "वनों, नदियों, समुद्र और स्वच्छ हवा की रक्षा का विश्व दिवस।", "लोग पेड़ लगाते हैं और पानी व ऊर्जा बचाने के तरीके सीखते हैं।", "धरती को सुरक्षित रखें!"],
      en_bonfire_night: ["बोनफ़ायर और आतिशबाज़ी की रात", "ब्रिटेन में चमकदार रोशनी और गर्म व्यंजनों वाली पतझड़ की शाम।", "लोग आसमान में आतिशबाज़ी देखते हैं और 1605 की कहानी याद करते हैं।", "रोशन और खुशहाल शाम!"],
      en_thanksgiving: ["धन्यवाद दिवस", "अमेरिका में फसल, परिवार और अच्छे मित्रों के प्रति आभार जताने वाला त्योहार।", "यह हर साल नवंबर के चौथे गुरुवार को साथ भोजन करके मनाया जाता है।", "हर खुशी के लिए धन्यवाद!"],
      de_maifeiertag: ["प्रथम मई दिवस", "वसंत की धूप, प्रकृति और विश्राम का आनंद लेने वाला दिन।", "कई नगरों में रंग-बिरंगे रिबन से सजे ऊँचे खंभे खड़े किए जाते हैं।", "शुभ वसंत दिवस!"],
      de_tag_einheit: ["जर्मन एकता दिवस", "जर्मनी के शांतिपूर्ण एकीकरण को याद करने वाला राष्ट्रीय दिवस।", "3 अक्टूबर 1990 की ऐतिहासिक एकता का प्रतीक है।", "शांति और मित्रता बनी रहे!"],
      de_laternenfest: ["लालटेन उत्सव", "हाथ से बनी रंगीन कागज़ी लालटेनों के साथ पतझड़ की जादुई सैर।", "बच्चे गीत गाते हैं और मीठी रोटी आपस में बाँटते हैं।", "तुम्हारी लालटेन चमकती रहे!"],
      ru_maslenica: ["मास्लेनित्सा", "गर्म सुनहरे पैनकेक के साथ सर्दी को विदा कर वसंत का स्वागत करने वाला उत्सव।", "गोल सुनहरा पैनकेक लौटते वसंत के सूरज का प्रतीक है।", "खुशहाल वसंत उत्सव!"],
      ru_kozmonautika: ["अंतरिक्ष विज्ञान दिवस", "अंतरिक्ष में पहली मानव उड़ान और वैज्ञानिक खोजों का उत्सव।", "12 अप्रैल 1961 को यूरी गागरिन ने पृथ्वी की परिक्रमा की थी।", "तारों तक पहुँचो!"],
      ru_den_znaniy: ["ज्ञान दिवस", "फूलों और पहली घंटी के साथ नए स्कूल वर्ष का उत्सवमय आरंभ।", "छोटे विद्यार्थी सीखने की नई यात्रा की शुरुआत करते हैं।", "सीखने की खुशियाँ!"],
      zh_spring_festival: ["वसंत उत्सव (नव वर्ष)", "लाल लालटेनों और परिवार के मिलन वाला चीन का सबसे बड़ा त्योहार।", "यह चंद्र कैलेंडर से तय होता है और बारह राशि पशुओं से जुड़ा है।", "नए वर्ष की शुभकामनाएँ!"],
      zh_lantern_festival: ["लालटेन उत्सव", "चंद्र नव वर्ष के पंद्रहवें दिन गलियाँ रंग-बिरंगी लालटेनों से चमकती हैं।", "लोग पहेलियाँ बूझते हैं और मीठे चावल के लड्डू खाते हैं।", "उज्ज्वल और सुखद शाम!"],
      zh_mid_autumn: ["शरद पूर्णिमा उत्सव", "चमकते पूरे चाँद के नीचे परिवार संग मूनकेक बाँटने की शांत शाम।", "सभी मिलकर आकाश निहारते हैं और परिवार की खुशियाँ मनाते हैं।", "शुभ चंद्र उत्सव!"],
      ja_kodomo_no_hi: ["बाल दिवस (कोदोमो नो ही)", "बच्चों के स्वास्थ्य, साहस और खुशी के लिए जापानी त्योहार।", "मई की हवा में रंग-बिरंगी मछलीनुमा पताकाएँ लहराती हैं।", "स्वस्थ और प्रसन्न रहो!"],
      ja_tanabata: ["तानाबाता (तारों का उत्सव)", "गर्मियों की रात तारों और लिखी हुई इच्छाओं का सुंदर उत्सव।", "बच्चे रंगीन कागज़ पर इच्छाएँ लिखकर हरे बाँस की टहनी पर बाँधते हैं।", "तुम्हारी सभी इच्छाएँ पूरी हों!"],
      ja_yama_no_hi: ["पर्वत दिवस", "ऊँचे पर्वतों, जंगलों और प्रकृति का आभार मानने वाला दिवस।", "कई परिवार सुरक्षित सैर पर जाकर सुंदर दृश्यों का आनंद लेते हैं।", "प्रकृति का आनंद लो!"],
      hi_republic_day: ["गणतंत्र दिवस", "भारत के संविधान लागू होने की खुशी में मनाया जाने वाला राष्ट्रीय पर्व।", "26 जनवरी को विभिन्न राज्यों की संस्कृतियों की भव्य झांकी निकलती है।", "गणतंत्र दिवस की शुभकामनाएँ!"],
      hi_holi: ["होली (रंगों का त्योहार)", "रंग, संगीत, मित्रता और वसंत के आगमन का उल्लासपूर्ण उत्सव।", "सब लोग प्रेम से मिलते हैं और हँसी-खुशी नए मौसम का स्वागत करते हैं।", "होली की हार्दिक शुभकामनाएँ!"],
      hi_diwali: ["दीपावली (रोशनी का त्योहार)", "अंधेरे पर प्रकाश और बुराई पर अच्छाई की जीत का जगमगाता पर्व।", "घर छोटे मिट्टी के दीयों और रंगोली के सुंदर रंगों से सजते हैं।", "शुभ और जगमगाती दीपावली!"],
      sk_traja_krali: ["तीन राजा दिवस", "क्रिसमस मौसम का समापन करने वाला स्लोवाकिया का शीतकालीन पर्व।", "परिवार दरवाजे पर चॉक से नए साल के लिए शुभ संदेश लिखते हैं।", "शांतिपूर्ण तीन राजा दिवस!"],
      sk_svatojanska_noc: ["सेंट जॉन रात्रि (मध्य-ग्रीष्म उत्सव)", "फूलों की मालाओं, गीतों और अलाव के साथ गर्मियों के आगमन की जादुई शाम।", "स्लोवाकिया में इस सबसे छोटी गर्मी की रात की लोककथाएँ सुनाई जाती हैं।", "सुंदर गर्मी की रात की शुभकामनाएँ!"],
      sk_den_snp: ["स्लोवाक राष्ट्रीय विद्रोह दिवस", "1944 में स्लोवाकिया के साहस, एकता और शांति को याद करने वाला दिवस।", "यह बांस्का बिस्त्रिका के पर्वतीय इतिहास को सम्मान देता है।", "शांति और स्वतंत्रता का सम्मान करें!"],
      sk_vianoce: ["क्रिसमस", "परिवार, गीतों, शांति और सजे हुए पेड़ का प्यारा शीतकालीन त्योहार।", "हर घर में देवदार और अदरक के बिस्कुट की खुशबू फैल जाती है।", "शुभ और सुखद क्रिसमस!"],
      en_world_bee_day: ["विश्व मधुमक्खी दिवस", "फूलों और फलों को बढ़ाने वाली मधुमक्खियों की रक्षा का विश्व दिवस।", "20 मई मधुमक्खी पालन के अग्रणी एंतोन यांशा के जन्मदिन पर मनाया जाता है।", "मेहनती मधुमक्खियों को बचाएँ!"],
      en_canada_day: ["कनाडा दिवस", "लाल और सफेद मेपल पत्ती के झंडे के नीचे मनाया जाने वाला कनाडा का पर्व।", "यह 1 जुलाई 1867 को कनाडा के प्रांतों के एक होने की याद दिलाता है।", "कनाडा दिवस की शुभकामनाएँ!"],
      en_friendship_day: ["अंतर्राष्ट्रीय मित्रता दिवस", "दुनिया भर के मित्रों, भरोसे और दयालुता का जश्न मनाने वाला दिन।", "संयुक्त राष्ट्र ने इसे अलग-अलग संस्कृतियों को जोड़ने के लिए शुरू किया।", "मेरे सच्चे दोस्त बनने के लिए धन्यवाद!"],
      en_nobel_day: ["नोबेल पुरस्कार और खोज दिवस", "विज्ञान, साहित्य और शांति की महान खोजों को समर्पित विश्व दिवस।", "हर वर्ष 10 दिसंबर को स्टॉकहोम और ओस्लो में यह पुरस्कार दिए जाते हैं।", "नई खोजों का आनंद लो!"],
      de_europatag: ["यूरोप दिवस", "यूरोप के देशों के बीच शांति, मित्रता और सहयोग का उत्सव।", "9 मई 1950 के शूमन घोषणापत्र की याद में मनाया जाता है।", "सबके साथ शांति और मित्रता!"],
      de_grundgesetz: ["जर्मन संविधान दिवस", "निष्पक्ष नियमों और अधिकारों के सम्मान का जर्मन दिवस।", "23 मई 1949 को बॉन में जर्मनी का मूल कानून हस्ताक्षरित हुआ था।", "सम्मान और सहयोग बनाए रखें!"],
      de_friedensfest: ["ऑग्सबर्ग शांति उत्सव", "जर्मनी के ऑग्सबर्ग शहर में मनाया जाने वाला अनोखा शांति पर्व।", "ऑग्सबर्ग जर्मनी का अकेला शहर है जिसका अपना स्थानीय शांति अवकाश है।", "शांतिपूर्ण दिन की शुभकामनाएँ!"],
      de_erster_advent: ["प्रथम एडवेंट रविवार", "पहली मोमबत्ती जलाकर सर्दियों के त्योहारी समय की शांत शुरुआत।", "बच्चे एडवेंट कैलेंडर और गर्म मीठे व्यंजनों का आनंद लेते हैं।", "शुभ और गर्मजोशी भरी शुरुआत!"],
      ru_novyj_god: ["नया वर्ष", "सजे हुए देवदार के पेड़ और संतरों की खुशबू वाली सर्दियों की शुरुआत।", "परिवार आधी रात को मिलकर सेहत और खुशियों की दुआ करते हैं।", "नए साल की शुभकामनाएँ!"],
      ru_pushkin_day: ["पुश्किन परीकथा दिवस", "कवि अलेक्जेंडर पुश्किन की कविताओं और जादुई कहानियों का दिन।", "6 जून को बच्चे सुनहरी मछली जैसी प्यारी कहानियाँ पढ़ते हैं।", "कहानियों की दुनिया का आनंद लो!"],
      ru_den_geografa: ["भूगोलवेत्ता दिवस", "मानचित्र, कंपास, खोज यात्राओं और हमारी पृथ्वी को जानने का दिन।", "यह 18 अगस्त 1845 को रूसी भौगोलिक समाज की स्थापना की याद दिलाता है।", "नक्शे पर दुनिया खोजो!"],
      ru_ded_moroz: ["डेड मोरोज़ का जन्मदिन", "बर्फ से ढके वेलिकी उस्त्यूग शहर में मनाया जाने वाला सर्दियों का कहानी दिवस।", "परंपरा के अनुसार 18 नवंबर को वहाँ असली सर्दी की शुरुआत होती है।", "खुशहाल सर्दियों की बधाई!"],
      zh_qingming: ["चिंगमिंग पर्व", "पूर्वजों को याद करने, हरी प्रकृति में घूमने और पतंग उड़ाने का बसंत दिन।", "यह 24 सौर अवधियों में से एक है और हमेशा 4 या 5 अप्रैल को आता है।", "सुंदर और शांत बसंत की बधाई!"],
      zh_dragon_boat: ["ड्रैगन बोट उत्सव", "ढोल की थाप पर सजी हुई नावों की दौड़ वाला जीवंत ग्रीष्म पर्व।", "परिवार बाँस के पत्तों में लिपटे स्वादिष्ट चावल के ज़ोंगज़ी खाते हैं।", "ड्रैगन बोट उत्सव की बधाई!"],
      zh_double_ninth: ["डबल नाइंथ पर्व", "दादा-दादी के सम्मान, पहाड़ों की सैर और गुलदाउदी के फूलों का शरद पर्व।", "यह चंद्र कैलेंडर के नौवें महीने के नौवें दिन लंबे जीवन के लिए मनाया जाता है।", "बुज़ुर्गों को उत्तम स्वास्थ्य की बधाई!"],
      zh_dongzhi: ["डोंगझी (शीतकालीन अयनांत)", "साल के सबसे छोटे दिन और सबसे लंबी रात को परिवार संग भोजन करने का पर्व।", "चीन के उत्तर में डंपलिंग और दक्षिण में मीठी चावल की गोलियाँ खाई जाती हैं।", "शुभ और गर्मजोशी भरा पर्व!"],
      ja_sakura_no_hi: ["साकुरा (चेरी ब्लॉसम) दिवस", "जापान के बागों में खिलते गुलाबी चेरी फूलों का कोमल बसंत उत्सव।", "परिवार फूलों के नीचे शांत हानामी पिकनिक का आनंद लेते हैं।", "सुंदर फूलों का आनंद लो!"],
      ja_umi_no_hi: ["समुद्र दिवस", "महासागर, समुद्री जीवों और सुरक्षित यात्राओं के प्रति आभार का पर्व।", "यह जुलाई के तीसरे सोमवार को समुद्र तट की सैर के साथ मनाया जाता है।", "सागर को स्वच्छ रखें!"],
      ja_sports_day: ["खेल दिवस", "खेल, दौड़-धूप और स्वस्थ शरीर की खुशी का शरद अवकाश।", "अक्टूबर के दूसरे सोमवार को 1964 टोक्यो ओलंपिक को याद किया जाता है।", "खूब खेलो और खुश रहो!"],
      ja_shichi_go_san: ["शिची-गो-सान (7-5-3)", "तीन, पाँच और सात साल के बच्चों की सेहत और तरक्की के लिए पारंपरिक पर्व।", "बच्चे सुंदर पारंपरिक कपड़े पहनते हैं और लंबी मीठी मिठाई पाते हैं।", "स्वस्थ और प्रसन्न बढ़ो!"],
      hi_makar_sankranti: ["मकर संक्रांति", "सूर्य के उत्तरायण और फसल का उजला पर्व, जब आसमान रंगीन पतंगों से भर जाता है।", "सब लोग प्रेम से तिल-गुड़ की मिठाइयाँ आपस में बाँटते हैं।", "तुम्हारी पतंग खूब ऊँची उड़े!"],
      hi_independence_day: ["स्वतंत्रता दिवस (भारत)", "तिरंगे और देशभक्ति गीतों के साथ भारत की आज़ादी का गौरवपूर्ण पर्व।", "15 अगस्त 1947 को भारत ने एक स्वतंत्र राष्ट्र के रूप में नई शुरुआत की।", "स्वतंत्रता दिवस की शुभकामनाएँ!"],
      hi_space_day: ["राष्ट्रीय अंतरिक्ष दिवस (भारत)", "भारतीय वैज्ञानिकों, रॉकेट और चंद्रमा की रोमांचक खोज का उत्सव।", "यह 2023 में चंद्रयान-3 की चंद्रमा के दक्षिणी ध्रुव के पास सफल लैंडिंग की याद दिलाता है।", "सितारों तक बड़े सपने देखो!"],
      hi_teachers_day: ["शिक्षक दिवस (भारत)", "धैर्य, मार्गदर्शन और ज्ञान देने वाले शिक्षकों को धन्यवाद कहने का दिन।", "5 सितंबर को विद्यार्थी कविताएँ और कार्ड भेंटकर आभार जताते हैं।", "सभी शिक्षकों को सादर धन्यवाद!"],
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

  function orthodoxEasterUtc(year) {
    // Meeus Julian Easter algorithm -> Gregorian offset (+13 days for 1900–2099)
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

  function maxIndependentSubsets(cluster) {
    const n = cluster.length;
    let bestLen = 0;
    const subs = [];
    const total = 1 << n;
    for (let mask = 1; mask < total; mask++) {
      const sub = [];
      let valid = true;
      for (let i = 0; i < n; i++) {
        if (!((mask >> i) & 1)) continue;
        const curr = cluster[i];
        for (let k = 0; k < sub.length; k++) {
          if (Math.abs(diffDays(sub[k].date, curr.date)) < MIN_GAP_DAYS) {
            valid = false;
            break;
          }
        }
        if (!valid) break;
        sub.push(curr);
      }
      if (!valid) continue;
      if (sub.length > bestLen) {
        bestLen = sub.length;
        subs.length = 0;
        subs.push(sub);
      } else if (sub.length === bestLen) {
        subs.push(sub);
      }
    }
    return subs;
  }

  function compareNumArray(a, b) {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      if (a[i] !== b[i]) return a[i] - b[i];
    }
    return a.length - b.length;
  }

  const MAJOR_IDS = new Set([
    "hi_holi", "hi_diwali", "zh_spring_festival", "hi_republic_day",
    "de_tag_einheit", "sk_vianoce", "ru_novyj_god",
  ]);

  function scoreCombo(baseCounts, items, year) {
    const proj = COUNTRIES.map((c) => baseCounts[c] || 0);
    for (let i = 0; i < items.length; i++) {
      const idx = COUNTRIES.indexOf(items[i].country);
      if (idx >= 0) proj[idx] += 1;
    }
    const lex = proj.slice().sort((a, b) => a - b);
    let majorCount = 0;
    let stateCount = 0;
    for (let i = 0; i < items.length; i++) {
      if (MAJOR_IDS.has(items[i].id)) majorCount += 1;
      if (items[i].kind === "state") stateCount += 1;
    }
    const parity = items.map((it) => {
      const idx = COUNTRIES.indexOf(it.country);
      return -(year % 2 === 0 ? idx : (COUNTRIES.length - 1 - idx));
    });
    const idKey = items.map((it) => it.id).join(",");
    return { lex, majorCount, parity, stateCount, idKey };
  }

  function isBetterScore(cand, best) {
    if (!best) return true;
    const lexCmp = compareNumArray(cand.lex, best.lex);
    if (lexCmp !== 0) return lexCmp > 0;
    if (cand.majorCount !== best.majorCount) return cand.majorCount > best.majorCount;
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
    const baseCounts = Object.fromEntries(COUNTRIES.map((c) => [c, 0]));
    const multiOpts = [];
    for (let i = 0; i < clusters.length; i++) {
      const cl = clusters[i];
      if (cl.length === 1) {
        baseSelected.push(cl[0]);
        baseCounts[cl[0].country] = (baseCounts[cl[0].country] || 0) + 1;
      } else {
        multiOpts.push(maxIndependentSubsets(cl));
      }
    }

    let chosenMulti = [];
    if (multiOpts.length > 0) {
      let comboCount = 1;
      for (let i = 0; i < multiOpts.length; i++) {
        comboCount *= multiOpts[i].length;
        if (comboCount > 256) break;
      }
      if (comboCount <= 256) {
        let bestScore = null;
        let bestItems = [];
        const current = [];
        const dfs = (idx) => {
          if (idx === multiOpts.length) {
            const sc = scoreCombo(baseCounts, current, y);
            if (isBetterScore(sc, bestScore)) {
              bestScore = sc;
              bestItems = current.slice();
            }
            return;
          }
          const opts = multiOpts[idx];
          for (let j = 0; j < opts.length; j++) {
            const sub = opts[j];
            for (let k = 0; k < sub.length; k++) current.push(sub[k]);
            dfs(idx + 1);
            current.length -= sub.length;
          }
        };
        dfs(0);
        chosenMulti = bestItems;
      } else {
        const runningCounts = { ...baseCounts };
        for (let i = 0; i < multiOpts.length; i++) {
          const opts = multiOpts[i];
          let bestScore = null;
          let bestSub = opts[0];
          for (let j = 0; j < opts.length; j++) {
            const sc = scoreCombo(runningCounts, opts[j], y);
            if (isBetterScore(sc, bestScore)) {
              bestScore = sc;
              bestSub = opts[j];
            }
          }
          for (let k = 0; k < bestSub.length; k++) {
            chosenMulti.push(bestSub[k]);
            runningCounts[bestSub[k].country] = (runningCounts[bestSub[k].country] || 0) + 1;
          }
        }
      }
    }

    const scheduled = [...baseSelected, ...chosenMulti]
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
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

  function forCountry(countryCode, year) {
    return allForYear(year).filter((h) => h.country === countryCode);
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
    const langPack = DETAILS[langCode] || DETAILS.en;
    const row = langPack[id] || DETAILS.en[id];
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
    HOLIDAYS,
    FESTIVAL_SPAN_DAYS,
    MIN_GAP_DAYS,
    BEACH_SETS,
    beachSetFor,
    beachSpriteFile,
    countryFlag,
    dateForYear,
    rawForYear,
    allForYear,
    deferredForYear,
    forCountry,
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
