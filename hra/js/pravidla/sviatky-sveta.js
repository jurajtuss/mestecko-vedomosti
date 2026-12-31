"use strict";

/**
 * R11a · Svetový kalendár štátnych a kultúrnych sviatkov 7 krajín.
 * - R11a + R11b · 100 % offline, +0,00 MiB trvalej bitmapovej RAM (lazy-load 1 plážového spritu).
 * - 21 sviatkov (3 pre každú zo 7 jazykových krajín: SK, EN, DE, RU, zh-Hans, JA, HI).
 * - Pokrýva všetkých 12 mesiacov každého roka vrátane tabuliek 2026–2035 a algoritmov
 *   (Deň vďakyvzdania, Maslenica, Sviatok lampiónov) a 7-jazyčných opisov pre deti.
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
    world: "🌍",
    de: "🇩🇪",
    ru: "🇷🇺",
    "zh-Hans": "🇨🇳",
    ja: "🇯🇵",
    hi: "🇮🇳",
  });

  const FESTIVAL_SPAN_DAYS = 1;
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
    zh_mid_autumn: Object.freeze({
      2026: "09-25", 2027: "09-15", 2028: "10-03", 2029: "09-22", 2030: "09-12",
      2031: "10-01", 2032: "09-19", 2033: "09-08", 2034: "09-27", 2035: "09-16",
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
    Object.freeze({ id: "hi_republic_day", country: "hi", origin: "hi", kind: "state", icon: "🦚", theme: "heritage", rule: "fixed", md: "01-26" }),
    Object.freeze({ id: "zh_spring_festival", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🐉", theme: "lantern", rule: "table", table: "zh_spring_festival", fallbackMd: "02-10" }),
    Object.freeze({ id: "ru_maslenica", country: "ru", origin: "ru", kind: "cultural", icon: "🥞", theme: "sun", rule: "maslenica" }),
    Object.freeze({ id: "zh_lantern_festival", country: "zh-Hans", origin: "zh-Hans", kind: "cultural", icon: "🏮", theme: "lantern", rule: "offset", baseId: "zh_spring_festival", offsetDays: 14 }),
    Object.freeze({ id: "hi_holi", country: "hi", origin: "hi", kind: "state", icon: "🌈", theme: "spring", rule: "table", table: "hi_holi", fallbackMd: "03-14" }),
    Object.freeze({ id: "ru_kozmonautika", country: "ru", origin: "ru", kind: "state", icon: "🚀", theme: "space", rule: "fixed", md: "04-12" }),
    Object.freeze({ id: "en_earth_day", country: "en", origin: "world", kind: "cultural", icon: "🌍", theme: "nature", rule: "fixed", md: "04-22" }),
    Object.freeze({ id: "de_maifeiertag", country: "de", origin: "de", kind: "state", icon: "🌿", theme: "spring", rule: "fixed", md: "05-01" }),
    Object.freeze({ id: "ja_kodomo_no_hi", country: "ja", origin: "ja", kind: "state", icon: "🎏", theme: "joy", rule: "fixed", md: "05-05" }),
    Object.freeze({ id: "sk_den_deti", country: "sk", origin: "sk", kind: "cultural", icon: "🎈", theme: "joy", rule: "fixed", md: "06-01" }),
    Object.freeze({ id: "sk_cyril_metod", country: "sk", origin: "sk", kind: "state", icon: "📜", theme: "heritage", rule: "fixed", md: "07-05" }),
    Object.freeze({ id: "ja_tanabata", country: "ja", origin: "ja", kind: "cultural", icon: "🎋", theme: "stars", rule: "fixed", md: "07-07" }),
    Object.freeze({ id: "ja_yama_no_hi", country: "ja", origin: "ja", kind: "state", icon: "⛰️", theme: "nature", rule: "fixed", md: "08-11" }),
    Object.freeze({ id: "ru_den_znaniy", country: "ru", origin: "ru", kind: "state", icon: "🔔", theme: "school", rule: "fixed", md: "09-01" }),
    Object.freeze({ id: "zh_mid_autumn", country: "zh-Hans", origin: "zh-Hans", kind: "state", icon: "🥮", theme: "moon", rule: "table", table: "zh_mid_autumn", fallbackMd: "09-20" }),
    Object.freeze({ id: "de_tag_einheit", country: "de", origin: "de", kind: "state", icon: "🕊️", theme: "heritage", rule: "fixed", md: "10-03" }),
    Object.freeze({ id: "hi_diwali", country: "hi", origin: "hi", kind: "state", icon: "🪔", theme: "lights", rule: "table", table: "hi_diwali", fallbackMd: "11-01" }),
    Object.freeze({ id: "en_bonfire_night", country: "en", origin: "uk", kind: "cultural", icon: "🎆", theme: "lights", rule: "fixed", md: "11-05" }),
    Object.freeze({ id: "de_laternenfest", country: "de", origin: "de", kind: "cultural", icon: "🏮", theme: "lantern", rule: "fixed", md: "11-11" }),
    Object.freeze({ id: "en_thanksgiving", country: "en", origin: "us", kind: "state", icon: "🥧", theme: "harvest", rule: "thanksgiving" }),
    Object.freeze({ id: "sk_mikulas", country: "sk", origin: "sk", kind: "cultural", icon: "🎄", theme: "winter", rule: "fixed", md: "12-06" }),
  ]);

  const HOLIDAY_MAP = new Map(HOLIDAYS.map((h) => [h.id, h]));

  const UI_COPY = Object.freeze({
    sk: Object.freeze({
      tabHolidays: "Sviatky sveta",
      title: "Sviatky sveta",
      intro: "Spoznaj sviatky všetkých 7 krajín našej hry. Zisti, čo oslavujú deti v Indii, Japonsku, Číne, Nemecku aj doma!",
      todayBadge: "Dnes je sviatok!",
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
      progressUpcoming: "Najbližší: {flag} {name} ({date})",
      globeHolidaysTitle: "Sviatky tejto krajiny",
      globeHolidaysBtn: "Otvoriť kalendár sviatkov",
      beachNote: "Počas každého sviatku (deň vopred, deň sviatku aj deň po) vyrastú na voľnej pláži pod hlavnými schodami dočasné maľované stánky a po sviatku zas zmiznú.",
      countries: Object.freeze({
        sk: "Slovensko", en: "Británia a USA", de: "Nemecko", ru: "Rusko",
        "zh-Hans": "Čína", ja: "Japonsko", hi: "India",
      }),
      origins: Object.freeze({
        sk: "Slovensko", uk: "Spojené kráľovstvo", us: "USA", world: "Svet",
        de: "Nemecko", ru: "Rusko", "zh-Hans": "Čína", ja: "Japonsko", hi: "India",
      }),
    }),
    en: Object.freeze({
      tabHolidays: "World holidays",
      title: "World Holidays",
      intro: "Explore holidays from all 7 countries in the game and see how children celebrate around the globe!",
      todayBadge: "Festival today!",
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
      progressUpcoming: "Next: {flag} {name} ({date})",
      globeHolidaysTitle: "Holidays in this country",
      globeHolidaysBtn: "Open holiday calendar",
      beachNote: "For every holiday (the day before, the holiday itself, and the day after), temporary painted stalls appear on the open beach under the main stairs and disappear afterward.",
      countries: Object.freeze({
        sk: "Slovakia", en: "UK & USA", de: "Germany", ru: "Russia",
        "zh-Hans": "China", ja: "Japan", hi: "India",
      }),
      origins: Object.freeze({
        sk: "Slovakia", uk: "United Kingdom", us: "United States", world: "Worldwide",
        de: "Germany", ru: "Russia", "zh-Hans": "China", ja: "Japan", hi: "India",
      }),
    }),
    de: Object.freeze({
      tabHolidays: "Weltfeiertage",
      title: "Weltfeiertage",
      intro: "Entdecke Feste aus allen 7 Ländern unseres Spiels und erfahre, wie Kinder weltweit feiern!",
      todayBadge: "Heute ist Feiertag!",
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
      progressUpcoming: "Bald: {flag} {name} ({date})",
      globeHolidaysTitle: "Feste dieses Landes",
      globeHolidaysBtn: "Festkalender öffnen",
      beachNote: "Bei jedem Fest (am Vortag, am Festtag und am Tag danach) entstehen am freien Strand unter der Haupttreppe temporäre bemalte Stände und verschwinden danach wieder.",
      countries: Object.freeze({
        sk: "Slowakei", en: "UK & USA", de: "Deutschland", ru: "Russland",
        "zh-Hans": "China", ja: "Japan", hi: "Indien",
      }),
      origins: Object.freeze({
        sk: "Slowakei", uk: "Vereinigtes Königreich", us: "USA", world: "Weltweit",
        de: "Deutschland", ru: "Russland", "zh-Hans": "China", ja: "Japan", hi: "Indien",
      }),
    }),
    ru: Object.freeze({
      tabHolidays: "Праздники мира",
      title: "Праздники мира",
      intro: "Познакомься с праздниками всех 7 стран нашей игры и узнай, как отмечают их дети по всему миру!",
      todayBadge: "Сегодня праздник!",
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
      progressUpcoming: "Скоро: {flag} {name} ({date})",
      globeHolidaysTitle: "Праздники этой страны",
      globeHolidaysBtn: "Открыть календарь праздников",
      beachNote: "Во время каждого праздника (за день до него, в сам праздник и на следующий день) на свободном пляже под главной лестницей появляются временные расписные палатки, а потом исчезают.",
      countries: Object.freeze({
        sk: "Словакия", en: "Британия и США", de: "Германия", ru: "Россия",
        "zh-Hans": "Китай", ja: "Япония", hi: "Индия",
      }),
      origins: Object.freeze({
        sk: "Словакия", uk: "Великобритания", us: "США", world: "Весь мир",
        de: "Германия", ru: "Россия", "zh-Hans": "Китай", ja: "Япония", hi: "Индия",
      }),
    }),
    "zh-Hans": Object.freeze({
      tabHolidays: "世界节日",
      title: "世界节日",
      intro: "了解游戏中 7 个国家的特色节日，看看世界各地的小朋友怎样欢庆佳节！",
      todayBadge: "今天是节日！",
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
      progressUpcoming: "下个：{flag} {name}（{date}）",
      globeHolidaysTitle: "这个国家的节日",
      globeHolidaysBtn: "打开节日日历",
      beachNote: "每个节日（前一天、当天和后一天），主楼梯下方的海滩会临时搭起手绘节日小摊，节后自动收起。",
      countries: Object.freeze({
        sk: "斯洛伐克", en: "英美国家", de: "德国", ru: "俄罗斯",
        "zh-Hans": "中国", ja: "日本", hi: "印度",
      }),
      origins: Object.freeze({
        sk: "斯洛伐克", uk: "英国", us: "美国", world: "全球",
        de: "德国", ru: "俄罗斯", "zh-Hans": "中国", ja: "日本", hi: "印度",
      }),
    }),
    ja: Object.freeze({
      tabHolidays: "世界の祝日",
      title: "世界の祝日",
      intro: "ゲームの7つの国の祝日やまつりを知って、せかいの子どもたちのお祝いをのぞいてみよう！",
      todayBadge: "きょうは祝日！",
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
      progressUpcoming: "つぎ：{flag} {name}（{date}）",
      globeHolidaysTitle: "この国の祝日・まつり",
      globeHolidaysBtn: "祝日カレンダーをひらく",
      beachNote: "祝日やまつりの前後3日間（前日・当日・翌日）、大階段の下の砂浜にかわいい屋台が登場し、終わるときれいに消えます。",
      countries: Object.freeze({
        sk: "スロバキア", en: "イギリス・アメリカ", de: "ドイツ", ru: "ロシア",
        "zh-Hans": "中国", ja: "日本", hi: "インド",
      }),
      origins: Object.freeze({
        sk: "スロバキア", uk: "イギリス", us: "アメリカ", world: "世界",
        de: "ドイツ", ru: "ロシア", "zh-Hans": "中国", ja: "日本", hi: "インド",
      }),
    }),
    hi: Object.freeze({
      tabHolidays: "विश्व के त्योहार",
      title: "विश्व के त्योहार",
      intro: "खेल के सभी 7 देशों के त्योहार जानो और देखो कि दुनिया भर के बच्चे कैसे खुशियाँ मनाते हैं!",
      todayBadge: "आज त्योहार है!",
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
      progressUpcoming: "अगला: {flag} {name} ({date})",
      globeHolidaysTitle: "इस देश के त्योहार",
      globeHolidaysBtn: "त्योहार कैलेंडर खोलें",
      beachNote: "हर त्योहार के दौरान (एक दिन पहले, त्योहार के दिन और अगले दिन) मुख्य सीढ़ियों के नीचे खुले तट पर अस्थायी सजे हुए स्टॉल लगते हैं और फिर गायब हो जाते हैं।",
      countries: Object.freeze({
        sk: "स्लोवाकिया", en: "ब्रिटेन और अमेरिका", de: "जर्मनी", ru: "रूस",
        "zh-Hans": "चीन", ja: "जापान", hi: "भारत",
      }),
      origins: Object.freeze({
        sk: "स्लोवाकिया", uk: "यूनाइटेड किंगडम", us: "अमेरिका", world: "विश्व",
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

  function allForYear(year) {
    const y = Math.floor(Number(year));
    return HOLIDAYS
      .map((h) => ({ ...h, date: dateForYear(h, y), flag: originFlag(h.origin, h.country) }))
      .filter((h) => Boolean(h.date))
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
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
    const limit = Math.max(1, Math.min(21, Math.floor(Number(count) || 4)));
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
    BEACH_SETS,
    beachSetFor,
    beachSpriteFile,
    countryFlag,
    dateForYear,
    allForYear,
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
