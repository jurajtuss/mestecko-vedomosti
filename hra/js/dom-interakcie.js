"use strict";

/**
 * R08 · Živé interaktívne predmety v Dome 06 a čisto pozitívna starostlivosť o zvieratká.
 * - 4 živé predmety (+0,00 MiB bitmapovej RAM, dostupné po získaní predmetu bez nutnosti aktivácie zvieratiek):
 *     obyvacka-08 (Pianíno), obyvacka-05 (Glóbus), detska-03 (Ďalekohľad), kuchyna-02 (Kniha receptov).
 * - 5 zvieratiek (nikdy žiaden hlad, smútok ani pokuta za neprítomnosť):
 *     vlastné meno (max 16 znakov), maškrta za každé 3 správne odpovede (max 15),
 *     voľné pohladkanie/trik, spev papagája a prechádzka po ostrove pre Psíka a Mačičku.
 */
const MestoDomInterakcie = (() => {
  const INTERACTIVE_ITEMS = Object.freeze(["obyvacka-08", "obyvacka-05", "detska-03", "kuchyna-02", "detska-05"]);
  const ITEM_ICONS = Object.freeze({
    "obyvacka-08": "🎹",
    "obyvacka-05": "🌍",
    "detska-03": "🔭",
    "kuchyna-02": "📖",
    "detska-05": "🎨",
  });
  const PET_ICONS = Object.freeze({
    rybicky: "🐟",
    skrecok: "🐹",
    macka: "🐱",
    psik: "🐶",
    papagaj: "🦜",
  });
  const PET_SFX = Object.freeze({
    psik: "petDog",
    macka: "petCat",
    skrecok: "petHamster",
    papagaj: "petParrot",
    rybicky: "petFish",
  });
  const PIANO_NOTES = Object.freeze([
    { id: "C", freq: 523.25 },
    { id: "D", freq: 587.33 },
    { id: "E", freq: 659.25 },
    { id: "G", freq: 783.99 },
    { id: "A", freq: 880.00 },
  ]);
  const PIANO_MELODIES = Object.freeze([
    [0, 2, 3, 2],
    [0, 1, 2, 4],
    [4, 3, 2, 0],
  ]);
  const COUNTRY_CODES = Object.freeze(["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]);
  const COUNTRY_META = Object.freeze({
    sk: { flag: "🇸🇰", greet: "Ahoj!" },
    en: { flag: "🇬🇧", greet: "Hello!" },
    de: { flag: "🇩🇪", greet: "Hallo!" },
    ru: { flag: "🇷🇺", greet: "Привет!" },
    "zh-Hans": { flag: "🇨🇳", greet: "你好！" },
    ja: { flag: "🇯🇵", greet: "こんにちは！" },
    hi: { flag: "🇮🇳", greet: "नमस्ते!" },
  });
  const CONSTELLATIONS = Object.freeze([
    {
      id: "ursa_major",
      stars: [[36, 56], [78, 48], [116, 62], [148, 82], [156, 118], [216, 112], [224, 72]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
      bright: [0, 3, 6],
    },
    {
      id: "ursa_minor",
      stars: [[48, 40], [88, 54], [124, 68], [158, 84], [186, 110], [224, 102], [208, 72]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
      bright: [0],
    },
    {
      id: "orion",
      stars: [[92, 26], [184, 30], [118, 76], [140, 74], [162, 72], [100, 126], [182, 122]],
      edges: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1], [5, 6]],
      bright: [0, 6, 3],
    },
    {
      id: "cassiopeia",
      stars: [[42, 46], [92, 108], [140, 66], [190, 112], [238, 48]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
      bright: [0, 2, 4],
    },
    {
      id: "cygnus",
      stars: [[140, 22], [140, 66], [140, 128], [62, 70], [218, 70]],
      edges: [[0, 1], [1, 2], [3, 1], [1, 4]],
      bright: [0, 1],
    },
  ]);

  const COPY = {
    sk: {
      close: "Zavrieť",
      items: {
        "obyvacka-08": "Pianíno",
        "obyvacka-05": "Glóbus",
        "detska-03": "Ďalekohľad",
        "kuchyna-02": "Kniha receptov",
        "detska-05": "Kriedová tabuľa",
      },
      pets: {
        rybicky: "Rybičky v akváriu",
        skrecok: "Škrečok",
        macka: "Mačička",
        psik: "Psík",
        papagaj: "Papagáj",
      },
      pianoIntro: "Ťukni na farebné klávesy a vyskúšaj si prvé tóny.",
      pianoMelodiesLabel: "Krátke melódie:",
      pianoMelodies: ["Veselé zvonky", "Slnečný krok", "Večerná pesnička"],
      pianoNoteLabel: "Tón {n}",
      pianoTeaser: "Keď postavíš Hudobnú školu (dom 02), budeš si môcť skladať vlastnú hudbu mesta!",
      globeIntro: "Objav 7 krajín a pozdravov zo sveta.",
      globeNext: "Ďalšia krajina",
      globeGreeting: "Pozdrav",
      countries: {
        sk: ["Slovensko", "Na Slovensku sa vypínajú vysoké Tatry a pod zemou sa skrývajú ľadové aj kvapľové jaskyne."],
        en: ["Spojené kráľovstvo", "V Londýne stojí slávna hodinová veža Big Ben a po uliciach jazdia červené poschodové autobusy."],
        de: ["Nemecko", "V Nemecku nájdeš rozprávkové hrady na kopcoch aj hustý les Schwarzwald."],
        ru: ["Rusko", "Bajkalské jazero v Rusku je najhlbšie sladkovodné jazero na celej našej planéte."],
        "zh-Hans": ["Čína", "V horských bambusových lesoch Číny žijú obľúbené pandy veľké a nad krajinou sa vinie Veľký múr."],
        ja: ["Japonsko", "Na jar v Japonsku rozkvitajú ružové sakury a po ostrovoch jazdia superrýchle vlaky šinkansen."],
        hi: ["India", "V Indii stojí biely mramorový Tádž Mahal a ľudia oslavujú pestrý sviatok farieb Holi aj svetiel Diwali."],
      },
      scopeIntro: "Vyber súhvezdie a pozri sa na nočnú oblohu.",
      scopeLabBtn: "Otvoriť Observatórium",
      scopeLabTeaser: "Keď postavíš Vežu s kupolou (dom 09), otvorí sa ti Vedecké laboratórium a Observatórium!",
      constellations: {
        ursa_major: ["Veľký voz", "Sedem jasných hviezd tvorí tvar voza alebo naberačky — pomôže ti nájsť sever."],
        ursa_minor: ["Malý voz a Polárka", "Na konci oja svieti Polárka, ktorá ukazuje takmer presne na sever."],
        orion: ["Orión", "Poznáš ho podľa troch žiarivých hviezd v jednom rade — to je Oriónov opasok."],
        cassiopeia: ["Kasiopeja", "Na oblohe kreslí výrazné písmeno W alebo M podľa toho, ako je otočená."],
        cygnus: ["Labuť", "Pripomína veľký kríž s rozprestretými krídlami letiaci po Mliečnej ceste."],
      },
      recipesIntro: "Tri jednoduché a voňavé recepty z nášho ostrova.",
      recipeIngredients: "Suroviny:",
      recipeSteps: "Postup:",
      helpBaker: "Pomôcť pekárovi",
      recipes: [
        ["Slávnostný chlieb pekára", "Múka, teplá voda, droždie a štipka soli", "Spolu s rodičom vymiesite cesto, necháte ho nakysnúť a upečiete dozlatista."],
        ["Babkin bylinkový čaj", "Sušená mäta alebo medovka, horúca voda a lyžička medu", "Bylinky zalej horúcou vodou, počkaj 5 minút a vychutnaj si voňavý čaj."],
        ["Ovocný šalát z ostrova", "Jablko, pomaranč, hrozno a pár lístkov mäty", "Ovocie nakrájaj s pomocou dospelého na kúsky, premiešaj a hneď podávaj."],
      ],
      petCareLabel: "Starostlivosť · radosť",
      petPositiveHint: "Tvoje zvieratko je vždy spokojné a rado ťa vidí — žiadny hlad ani smútok!",
      petNameLabel: "Meno zvieratka",
      petNamePlaceholder: "Napr. Rex",
      petSaveName: "Uložiť meno",
      petNameSaved: "Meno je uložené!",
      petNameCleared: "Zvieratko má znova pôvodný názov.",
      petTreatsLabel: "Maškrty",
      petTreatProgress: "Ďalšia maškrta za {step}/3 správne odpovede",
      petGiveTreat: "Dať maškrtu",
      petNoTreats: "Získaj ďalšiu maškrtu za 3 správne odpovede v meste!",
      petTrick: "Pohladkať / Trik",
      petParrotSing: "Zaspievať melódiu",
      petWalkStart: "Vziať na prechádzku po ostrove",
      petWalkStop: "Nech zostane doma v izbe",
      petWalkActive: "Práve ťa sprevádza na prechádzke po ostrove!",
      petWalkOnlyNote: "Na prechádzku po ostrove chodia Psík a Mačička. Ostatné zvieratká odpočívajú v izbe.",
      petCareReactions: {
        psik: "Hav! Radostne vrtí chvostom a nadskakuje od šťastia!",
        macka: "Mňau! Pradie od radosti a túli sa k tebe!",
        skrecok: "Fúha! Škrečok spokojne krúti kolesom a zamáva labkou!",
        papagaj: "Ahoj! Papagáj roztiahne krídla a veselo zatrepotá!",
        rybicky: "Blub! Rybičky spravia veselé kolečko okolo kamienkov!",
      },
      petTreatReactions: {
        psik: "Mňam! Psík si pochutnal na maškrte a dal ti veselú labku.",
        macka: "Mňam! Mačička si spokojne oblízla fúziky a pradie.",
        skrecok: "Mňam! Škrečok si opatrne ukryl maškrtu do lícok.",
        papagaj: "Mňam! Papagáj veselo zahvízdal a poďakoval.",
        rybicky: "Mňam! Rybičky sa rýchlo zlietli k bublinkám.",
      },
      parrotSongNote: "Papagáj zaspieval veselú melódiu!",
      bakerSignTitle: "Pekárova slávnostná výveska",
      bakerSignEditBtn: "🎨 Upraviť v Ateliéri",
      bakerSignCreateBtn: "🥖 Vytvoriť pekárovu vývesku",
      babkaNoteTitle: "Babkina bylinková poznámka",
      babkaNoteBody: "Bylinka: {herb} · Zmes: {mix}",
      babkaNoteBtn: "🧪 Otvoriť v Laboratóriu",
      captainLogTitle: "Kapitánov nočný kurz",
      captainLogBody: "Mesiac: {moon} · Planéta: {planet}",
      captainLogBtn: "🔭 Otvoriť v Observatóriu",
      captainLogCreateBtn: "⚓ Zvoliť nočný kurz",
    },
    en: {
      close: "Close",
      items: {
        "obyvacka-08": "Piano",
        "obyvacka-05": "Globe",
        "detska-03": "Telescope",
        "kuchyna-02": "Cookbook",
        "detska-05": "Chalkboard",
      },
      pets: {
        rybicky: "Aquarium fish",
        skrecok: "Hamster",
        macka: "Cat",
        psik: "Dog",
        papagaj: "Parrot",
      },
      pianoIntro: "Tap the colourful keys to try out your first notes.",
      pianoMelodiesLabel: "Short tunes:",
      pianoMelodies: ["Happy bells", "Sunny step", "Evening song"],
      pianoNoteLabel: "Note {n}",
      pianoTeaser: "Once you build the Music School (house 02), you can compose your own town music!",
      globeIntro: "Discover 7 countries and greetings from around the world.",
      globeNext: "Next country",
      globeGreeting: "Greeting",
      countries: {
        sk: ["Slovakia", "Slovakia is home to the dramatic High Tatras and sparkling ice and limestone caves."],
        en: ["United Kingdom", "London is famous for the Big Ben clock tower and bright red double-decker buses."],
        de: ["Germany", "Germany has fairytale hilltop castles and the green hills of the Black Forest."],
        ru: ["Russia", "Lake Baikal in Russia is the deepest freshwater lake anywhere on Earth."],
        "zh-Hans": ["China", "Giant pandas munch bamboo in China's mountain forests along the ancient Great Wall."],
        ja: ["Japan", "Pink cherry blossoms fill Japan each spring, and sleek bullet trains connect the islands."],
        hi: ["India", "India is home to the marble Taj Mahal and joyful festivals like Holi and Diwali."],
      },
      scopeIntro: "Choose a constellation to explore the night sky.",
      scopeLabBtn: "Open Observatory",
      scopeLabTeaser: "Once you build the Domed Tower (house 09), the Science Lab and Observatory will unlock!",
      constellations: {
        ursa_major: ["Big Dipper", "Seven bright stars form a ladle shape that helps you spot the northern sky."],
        ursa_minor: ["Little Dipper & North Star", "At the tip of the handle shines Polaris, pointing almost straight north."],
        orion: ["Orion", "Spot Orion easily by the three bright stars lined up in his belt."],
        cassiopeia: ["Cassiopeia", "Traces a crisp W or M across the stars depending on the season."],
        cygnus: ["Cygnus the Swan", "Forms a graceful star cross flying along the Milky Way."],
      },
      recipesIntro: "Three cosy, simple recipes from our island.",
      recipeIngredients: "Ingredients:",
      recipeSteps: "Steps:",
      helpBaker: "Help the baker",
      recipes: [
        ["Baker's festive bread", "Flour, warm water, yeast and a pinch of salt", "With a grown-up, knead the dough, let it rise and bake until golden."],
        ["Grandma's herb tea", "Dried mint or lemon balm, hot water and honey", "Steep the herbs in warm water for 5 minutes and enjoy a cosy cup."],
        ["Island fruit salad", "Apple, orange, grapes and a few mint leaves", "With a grown-up's help, chop the fruit, toss gently and serve fresh."],
      ],
      petCareLabel: "Care · joy",
      petPositiveHint: "Your pet is always happy to see you — never hungry, never sad!",
      petNameLabel: "Pet's name",
      petNamePlaceholder: "e.g. Buddy",
      petSaveName: "Save name",
      petNameSaved: "Name saved!",
      petNameCleared: "Default name restored.",
      petTreatsLabel: "Treats",
      petTreatProgress: "Next treat in {step}/3 right answers",
      petGiveTreat: "Give a treat",
      petNoTreats: "Earn a treat for every 3 right answers in town!",
      petTrick: "Pet / Trick",
      petParrotSing: "Sing a melody",
      petWalkStart: "Take for a walk on the island",
      petWalkStop: "Let rest at home",
      petWalkActive: "Currently walking with you on the island!",
      petWalkOnlyNote: "Only the dog and cat walk along the island roads. Other pets relax at home.",
      petCareReactions: {
        psik: "Woof! Wagging its tail and bouncing with joy!",
        macka: "Meow! Purring softly and curling up happily!",
        skrecok: "Squeak! Doing a cheerful spin on the wheel!",
        papagaj: "Hello! Flapping bright wings with a happy chirp!",
        rybicky: "Blub! Swimming in a joyful loop around the pebbles!",
      },
      petTreatReactions: {
        psik: "Yum! Your dog loved the treat and offered a paw.",
        macka: "Yum! Your cat licked its whiskers and purred.",
        skrecok: "Yum! Your hamster tucked the treat snugly in its cheek.",
        papagaj: "Yum! Your parrot whistled a cheerful thank-you.",
        rybicky: "Yum! The fish darted happily to the bubbles.",
      },
      parrotSongNote: "Your parrot sang a joyful melody!",
      bakerSignTitle: "Baker's festive sign",
      bakerSignEditBtn: "🎨 Edit in Art Studio",
      bakerSignCreateBtn: "🥖 Craft baker's sign",
      babkaNoteTitle: "Grandma's herb note",
      babkaNoteBody: "Herb: {herb} · Mixture: {mix}",
      babkaNoteBtn: "🧪 Open in Science Lab",
      captainLogTitle: "Captain's night course",
      captainLogBody: "Moon: {moon} · Planet: {planet}",
      captainLogBtn: "🔭 Open in Observatory",
      captainLogCreateBtn: "⚓ Choose night course",
    },
    de: {
      close: "Schließen",
      items: {
        "obyvacka-08": "Klavier",
        "obyvacka-05": "Globus",
        "detska-03": "Teleskop",
        "kuchyna-02": "Kochbuch",
        "detska-05": "Tafel",
      },
      pets: {
        rybicky: "Aquarienfische",
        skrecok: "Hamster",
        macka: "Katze",
        psik: "Hund",
        papagaj: "Papagei",
      },
      pianoIntro: "Tippe auf die bunten Tasten und probiere deine ersten Töne aus.",
      pianoMelodiesLabel: "Kurze Melodien:",
      pianoMelodies: ["Frohe Glocken", "Sonnenschritt", "Abendlied"],
      pianoNoteLabel: "Ton {n}",
      pianoTeaser: "Sobald die Musikschule (Haus 02) steht, kannst du deine eigene Stadtmusik komponieren!",
      globeIntro: "Entdecke 7 Länder und Begrüßungen aus aller Welt.",
      globeNext: "Nächstes Land",
      globeGreeting: "Begrüßung",
      countries: {
        sk: ["Slowakei", "In der Slowakei ragen die Hohen Tatra empor und unter der Erde glitzern Eis- und Tropfsteinhöhlen."],
        en: ["Vereinigtes Königreich", "London ist bekannt für den Uhrenturm Big Ben und rote Doppeldeckerbusse."],
        de: ["Deutschland", "In Deutschland findest du Märchenschlösser auf Hügeln und den geheimnisvollen Schwarzwald."],
        ru: ["Russland", "Der Baikalsee in Russland ist der tiefste Süßwassersee der ganzen Erde."],
        "zh-Hans": ["China", "In Chinas Bambuswäldern leben Große Pandas entlang der Großen Mauer."],
        ja: ["Japan", "Im Frühling blühen in Japan rosa Kirschblüten und schnelle Shinkansen-Züge fahren durchs Land."],
        hi: ["Indien", "In Indien steht der weiße Taj Mahal und es werden bunte Feste wie Holi und Diwali gefeiert."],
      },
      scopeIntro: "Wähle ein Sternbild für deinen Blick in den Nachthimmel.",
      scopeLabBtn: "Sternwarte öffnen",
      scopeLabTeaser: "Sobald du den Kuppelturm (Haus 09) baust, öffnet sich das Forschungslabor!",
      constellations: {
        ursa_major: ["Großer Wagen", "Sieben helle Sterne formen eine Kelle und helfen dir, Norden zu finden."],
        ursa_minor: ["Kleiner Wagen & Polarstern", "An der Spitze der Deichsel leuchtet der Polarstern fast genau nach Norden."],
        orion: ["Orion", "Man erkennt ihn leicht an den drei hellen Gürtelsternen in einer Reihe."],
        cassiopeia: ["Kassiopeia", "Zeichnet ein deutliches W oder M an den Nachthimmel."],
        cygnus: ["Schwan", "Bildet ein elegantes Sternenkreuz entlang der Milchstraße."],
      },
      recipesIntro: "Drei gemütliche Rezepte von unserer Insel.",
      recipeIngredients: "Zutaten:",
      recipeSteps: "Zubereitung:",
      helpBaker: "Dem Bäcker helfen",
      recipes: [
        ["Festbrot des Bäckers", "Mehl, warmes Wasser, Hefe und eine Prise Salz", "Gemeinsam mit einem Erwachsenen kneten, gehen lassen und goldbraun backen."],
        ["Omas Kräutertee", "Getrocknete Minze oder Melisse, heißes Wasser und Honig", "Kräuter 5 Minuten ziehen lassen und gemütlich genießen."],
        ["Insel-Obstsalat", "Apfel, Orange, Trauben und frische Minze", "Mit Hilfe eines Erwachsenen klein schneiden, mischen und frisch servieren."],
      ],
      petCareLabel: "Pflege · Freude",
      petPositiveHint: "Dein Tier freut sich immer über dich — kein Hunger, keine Traurigkeit!",
      petNameLabel: "Name des Tieres",
      petNamePlaceholder: "z. B. Bello",
      petSaveName: "Namen speichern",
      petNameSaved: "Name gespeichert!",
      petNameCleared: "Standardname wiederhergestellt.",
      petTreatsLabel: "Leckerlis",
      petTreatProgress: "Nächstes Leckerli in {step}/3 richtigen Antworten",
      petGiveTreat: "Leckerli geben",
      petNoTreats: "Verdiene ein Leckerli für je 3 richtige Antworten in der Stadt!",
      petTrick: "Streicheln / Trick",
      petParrotSing: "Melodie singen",
      petWalkStart: "Mit auf die Insel nehmen",
      petWalkStop: "Zuhause ruhen lassen",
      petWalkActive: "Begleitet dich gerade auf deinem Spaziergang!",
      petWalkOnlyNote: "Hund und Katze spazieren über die Insel. Die anderen Tiere ruhen im Haus.",
      petCareReactions: {
        psik: "Wuff! Wedelt fröhlich mit dem Schwanz!",
        macka: "Miau! Schnurrt glücklich und kuschelt sich an!",
        skrecok: "Fiep! Dreht fröhlich eine Runde im Laufrad!",
        papagaj: "Hallo! Flattert vergnügt mit den bunten Flügeln!",
        rybicky: "Blub! Schwimmen eine fröhliche Runde um die Steine!",
      },
      petTreatReactions: {
        psik: "Mmhh! Dein Hund liebt das Leckerli und gibt Pfote.",
        macka: "Mmhh! Deine Katze schleckt sich zufrieden die Schnurrhaare.",
        skrecok: "Mmhh! Dein Hamster steckt es in die Backentasche.",
        papagaj: "Mmhh! Dein Papagei pfeift fröhlich danke.",
        rybicky: "Mmhh! Die Fische schwimmen vergnügt zu den Bläschen.",
      },
      parrotSongNote: "Dein Papagei hat eine frohe Melodie gesungen!",
      bakerSignTitle: "Festliches Bäckerschild",
      bakerSignEditBtn: "🎨 Im Atelier bearbeiten",
      bakerSignCreateBtn: "🥖 Bäckerschild gestalten",
      babkaNoteTitle: "Omas Kräuternotiz",
      babkaNoteBody: "Kraut: {herb} · Mischung: {mix}",
      babkaNoteBtn: "🧪 Im Labor öffnen",
      captainLogTitle: "Nachtkurs des Kapitäns",
      captainLogBody: "Mond: {moon} · Planet: {planet}",
      captainLogBtn: "🔭 In der Sternwarte öffnen",
      captainLogCreateBtn: "⚓ Nachtkurs wählen",
    },
    ru: {
      close: "Закрыть",
      items: {
        "obyvacka-08": "Пианино",
        "obyvacka-05": "Глобус",
        "detska-03": "Телескоп",
        "kuchyna-02": "Книга рецептов",
        "detska-05": "Меловая доска",
      },
      pets: {
        rybicky: "Аквариумные рыбки",
        skrecok: "Хомяк",
        macka: "Кошечка",
        psik: "Щенок",
        papagaj: "Попугай",
      },
      pianoIntro: "Нажимай на цветные клавиши и попробуй первые ноты.",
      pianoMelodiesLabel: "Короткие мелодии:",
      pianoMelodies: ["Весёлые звоночки", "Солнечный шаг", "Вечерняя песня"],
      pianoNoteLabel: "Нота {n}",
      pianoTeaser: "Когда построишь музыкальную школу (дом 02), сможешь сочинять собственную музыку города!",
      globeIntro: "Узнай 7 стран и приветствий со всего мира.",
      globeNext: "Следующая страна",
      globeGreeting: "Приветствие",
      countries: {
        sk: ["Словакия", "В Словакии поднимаются высокие Татры и прячутся ледяные и сталактитовые пещеры."],
        en: ["Великобритания", "Лондон знаменит часовой башней Биг-Бен и красными двухэтажными автобусами."],
        de: ["Германия", "В Германии много сказочных замков на холмах и густой лес Шварцвальд."],
        ru: ["Россия", "Озеро Байкал в России — самое глубокое пресноводное озеро на Земле."],
        "zh-Hans": ["Китай", "В бамбуковых лесах Китая живут большие панды, а по горам тянется Великая стена."],
        ja: ["Япония", "Весной в Японии цветёт розовая сакура, а по островам мчатся поезда синкансэн."],
        hi: ["Индия", "В Индии стоит белоснежный Тадж-Махал и отмечают яркие праздники Холи и Дивали."],
      },
      scopeIntro: "Выбери созвездие, чтобы заглянуть в ночное небо.",
      scopeLabBtn: "Открыть обсерваторию",
      scopeLabTeaser: "Когда построишь Башню с куполом (дом 09), откроется Научная лаборатория!",
      constellations: {
        ursa_major: ["Большая Медведица", "Семь ярких звёзд образуют ковш и помогают найти север."],
        ursa_minor: ["Малая Медведица и Полярная звезда", "На кончике ручки сияет Полярная звезда — почти точно на север."],
        orion: ["Орион", "Его легко узнать по трём ярким звёздам в поясе Ориона."],
        cassiopeia: ["Кассиопея", "Рисует на небе чёткую букву W или M."],
        cygnus: ["Лебедь", "Похож на большой крест, летящий вдоль Млечного Пути."],
      },
      recipesIntro: "Три простых и ароматных рецепта с нашего острова.",
      recipeIngredients: "Ингредиенты:",
      recipeSteps: "Приготовление:",
      helpBaker: "Помочь пекарю",
      recipes: [
        ["Праздничный хлеб пекаря", "Мука, тёплая вода, дрожжи и щепотка соли", "Вместе со взрослым замеси тесто, дай ему подняться и испеки до золотистого цвета."],
        ["Бабушкин травяной чай", "Сушёная мята или мелисса, горячая вода и мёд", "Залей травы тёплой водой на 5 минут и наслаждайся ароматом."],
        ["Островной фруктовый салат", "Яблоко, апельсин, виноград и немного мяты", "С помощью взрослого нарежь фрукты, аккуратно перемешай и подавай."],
      ],
      petCareLabel: "Забота · радость",
      petPositiveHint: "Твой питомец всегда счастлив тебя видеть — без голода и грусти!",
      petNameLabel: "Имя питомца",
      petNamePlaceholder: "Напр. Дружок",
      petSaveName: "Сохранить имя",
      petNameSaved: "Имя сохранено!",
      petNameCleared: "Возвращено обычное название.",
      petTreatsLabel: "Угощения",
      petTreatProgress: "Новое угощение через {step}/3 верных ответа",
      petGiveTreat: "Дать угощение",
      petNoTreats: "Получай угощение за каждые 3 верных ответа в городе!",
      petTrick: "Погладить / Трюк",
      petParrotSing: "Спеть мелодию",
      petWalkStart: "Взять на прогулку по острову",
      petWalkStop: "Оставить отдыхать дома",
      petWalkActive: "Сейчас гуляет рядом с тобой по острову!",
      petWalkOnlyNote: "На прогулку по острову ходят Щенок и Кошечка. Остальные питомцы отдыхают дома.",
      petCareReactions: {
        psik: "Гав! Радостно виляет хвостиком и подпрыгивает!",
        macka: "Мяу! Ласково мурлычет от радости!",
        skrecok: "Пи-пи! Весело крутится в колесе!",
        papagaj: "Привет! Радостно машет яркими крыльями!",
        rybicky: "Буль-буль! Рыбки делают весёлый круг!",
      },
      petTreatReactions: {
        psik: "Ням! Щенок доволен угощением и даёт лапку.",
        macka: "Ням! Кошечка облизала усики и замурлыкала.",
        skrecok: "Ням! Хомяк спрятал угощение за щёчку.",
        papagaj: "Ням! Попугай весело свистнул спасибо.",
        rybicky: "Ням! Рыбки радостно подплыли к пузырькам.",
      },
      parrotSongNote: "Попугай спел весёлую мелодию!",
      bakerSignTitle: "Праздничная вывеска пекаря",
      bakerSignEditBtn: "🎨 Изменить в мастерской",
      bakerSignCreateBtn: "🥖 Сделать вывеску пекаря",
      babkaNoteTitle: "Травяная заметка бабушки",
      babkaNoteBody: "Трава: {herb} · Смесь: {mix}",
      babkaNoteBtn: "🧪 Открыть в лаборатории",
      captainLogTitle: "Ночной курс капитана",
      captainLogBody: "Луна: {moon} · Планета: {planet}",
      captainLogBtn: "🔭 Открыть в обсерватории",
      captainLogCreateBtn: "⚓ Выбрать ночной курс",
    },
    "zh-Hans": {
      close: "关闭",
      items: {
        "obyvacka-08": "钢琴",
        "obyvacka-05": "地球仪",
        "detska-03": "望远镜",
        "kuchyna-02": "食谱书",
        "detska-05": "小黑板",
      },
      pets: {
        rybicky: "水族鱼",
        skrecok: "仓鼠",
        macka: "小猫",
        psik: "小狗",
        papagaj: "鹦鹉",
      },
      pianoIntro: "点一点彩色琴键，弹奏你的第一段旋律。",
      pianoMelodiesLabel: "小旋律：",
      pianoMelodies: ["快乐铃声", "阳光脚步", "晚安小曲"],
      pianoNoteLabel: "音符 {n}",
      pianoTeaser: "建好音乐学校（02号楼）后，你就能创作属于自己小镇的音乐！",
      globeIntro: "认识世界上的 7 个国家和问候语。",
      globeNext: "下一个国家",
      globeGreeting: "问候",
      countries: {
        sk: ["斯洛伐克", "斯洛伐克有高耸的塔特拉山脉，还有晶莹的冰洞和钟乳石洞。"],
        en: ["英国", "伦敦有闻名世界的大本钟和红色双层巴士。"],
        de: ["德国", "德国有山顶上的童话城堡和绿意盎然的黑森林。"],
        ru: ["俄罗斯", "俄罗斯的贝加尔湖是地球上最深的淡水湖。"],
        "zh-Hans": ["中国", "大熊猫生活在中国的竹林里，长城蜿蜒在群山之间。"],
        ja: ["日本", "春天日本盛开粉红樱花，高速新干线连接着各个岛屿。"],
        hi: ["印度", "印度有洁白的泰姬陵，还有热闹的洒红节和排灯节。"],
      },
      scopeIntro: "选一个星座，一起望向夜空。",
      scopeLabBtn: "打开天文台",
      scopeLabTeaser: "建成圆顶塔（09号楼）后，科学实验室和天文台就会解锁！",
      constellations: {
        ursa_major: ["北斗七星", "七颗亮星排成勺子形状，能帮我们辨认北方。"],
        ursa_minor: ["小熊座与北极星", "勺柄末端亮着北极星，几乎正指着北方。"],
        orion: ["猎户座", "最容易认出的是腰带上排成一线的三颗亮星。"],
        cassiopeia: ["仙后座", "在夜空里像一个醒目的 W 或 M。"],
        cygnus: ["天鹅座", "像一只沿着银河飞翔的优雅十字天鹅。"],
      },
      recipesIntro: "来自小岛的三道温暖小食谱。",
      recipeIngredients: "食材：",
      recipeSteps: "做法：",
      helpBaker: "去帮面包师",
      recipes: [
        ["面包师节日面包", "面粉、温水、酵母和少许盐", "和大人一起揉面、醒发，烤到金黄喷香。"],
        ["奶奶的香草茶", "干薄荷或香蜂草、热水和蜂蜜", "把香草泡在热水中 5 分钟，慢慢品尝。"],
        ["小岛水果沙拉", "苹果、橙子、葡萄和几片薄荷", "请大人帮忙切块，轻轻拌匀即可享用。"],
      ],
      petCareLabel: "关爱 · 快乐",
      petPositiveHint: "小宠物永远开心见到你——不会饿肚子，也不会难过！",
      petNameLabel: "宠物名字",
      petNamePlaceholder: "如：球球",
      petSaveName: "保存名字",
      petNameSaved: "名字已保存！",
      petNameCleared: "已恢复默认名字。",
      petTreatsLabel: "小零食",
      petTreatProgress: "再答对 {step}/3 题可得下一份零食",
      petGiveTreat: "喂小零食",
      petNoTreats: "在小镇每答对 3 题就能获得 1 份小零食！",
      petTrick: "摸摸 / 表演",
      petParrotSing: "唱一段旋律",
      petWalkStart: "带去小岛散步",
      petWalkStop: "留在家中休息",
      petWalkActive: "正在陪你在小岛上散步！",
      petWalkOnlyNote: "小狗和小猫可以陪你散步，其他宠物会在家里安心休息。",
      petCareReactions: {
        psik: "汪汪！小狗开心地摇着尾巴跳起来！",
        macka: "喵呜！小猫幸福地呼噜呼噜！",
        skrecok: "吱吱！仓鼠高兴地跑起了滚轮！",
        papagaj: "你好！鹦鹉开心地扑腾翅膀！",
        rybicky: "咕噜！小鱼围绕石子快乐转圈！",
      },
      petTreatReactions: {
        psik: "真香！小狗吃完零食还伸出小爪子。",
        macka: "真香！小猫满足地舔舔胡须。",
        skrecok: "真香！仓鼠把零食鼓鼓藏进颊囊。",
        papagaj: "真香！鹦鹉快乐地吹了声口哨。",
        rybicky: "真香！小鱼欢快游向小气泡。",
      },
      parrotSongNote: "鹦鹉唱了一段欢快的旋律！",
      bakerSignTitle: "面包师的庆典招牌",
      bakerSignEditBtn: "🎨 去工坊修改",
      bakerSignCreateBtn: "🥖 制作面包师招牌",
      babkaNoteTitle: "奶奶的香草实验记录",
      babkaNoteBody: "香草：{herb} · 实验：{mix}",
      babkaNoteBtn: "🧪 在实验室查看",
      captainLogTitle: "船长的夜间航线",
      captainLogBody: "月相：{moon} · 行星：{planet}",
      captainLogBtn: "🔭 在天文台查看",
      captainLogCreateBtn: "⚓ 选择夜间航线",
    },
    ja: {
      close: "とじる",
      items: {
        "obyvacka-08": "ピアノ",
        "obyvacka-05": "地球儀",
        "detska-03": "望遠鏡",
        "kuchyna-02": "レシピ帳",
        "detska-05": "こくばん",
      },
      pets: {
        rybicky: "すいそうの魚",
        skrecok: "ハムスター",
        macka: "ねこ",
        psik: "いぬ",
        papagaj: "オウム",
      },
      pianoIntro: "カラフルなけんばんをタッチして、さいしょの音を出してみよう。",
      pianoMelodiesLabel: "みじかいメロディ：",
      pianoMelodies: ["たのしいかね", "おひさまウォーク", "よるのうた"],
      pianoNoteLabel: "音 {n}",
      pianoTeaser: "音楽学校（02番の家）を建てると、じぶんだけの町の音楽がつくれるよ！",
      globeIntro: "世界の 7 つの国とあいさつをみてみよう。",
      globeNext: "つぎの国",
      globeGreeting: "あいさつ",
      countries: {
        sk: ["スロバキア", "たかいタトラ山脈と、ひんやり美しい氷やしょうにゅう石の洞くつがあります。"],
        en: ["イギリス", "ロンドンには有名なビッグベンと赤い二階建てバスが走っています。"],
        de: ["ドイツ", "おとぎ話のようなお城と、深い緑のシュヴァルツヴァルトの森があります。"],
        ru: ["ロシア", "バイカル湖は地球でいちばん深い淡水湖です。"],
        "zh-Hans": ["中国", "パンダが竹林にくらし、長い万里の長城が山々につづきます。"],
        ja: ["日本", "春には桜が咲きほこり、速い新幹線が島じまをむすんでいます。"],
        hi: ["インド", "白いタージ・マハルや、カラフルなホーリー祭・ディワリ祭が有名です。"],
      },
      scopeIntro: "星座をえらんで、夜空をのぞいてみよう。",
      scopeLabBtn: "天文台をひらく",
      scopeLabTeaser: "ドームの塔（09番の家）を建てると、かがく研究室と天文台がひらくよ！",
      constellations: {
        ursa_major: ["北斗七星", "7つの明るい星がひしゃくの形になり、北をさがす目印になります。"],
        ursa_minor: ["こぐま座と北極星", "えのさきに光る北極星は、ほぼまっすぐ北をさしています。"],
        orion: ["オリオン座", "ならんだ3つの明るい星（オリオンの帯）が目印です。"],
        cassiopeia: ["カシオペヤ座", "夜空にきれいな W や M の形をえがきます。"],
        cygnus: ["はくちょう座", "天の川の上を飛ぶ大きな十字の星です。"],
      },
      recipesIntro: "しまのあたたかい 3 つのレシピ。",
      recipeIngredients: "ざいりょう：",
      recipeSteps: "つくりかた：",
      helpBaker: "パンやさんをてつだう",
      recipes: [
        ["お祝いのパン", "小麦粉・あたたかい水・イースト・少しの塩", "おとなと生地をこねてふくらませ、こんがり焼きます。"],
        ["おばあちゃんのハーブティー", "ミントやレモンバーム・お湯・はちみつ", "お湯を注いで5分ほど待てば、いい香りです。"],
        ["しまのフルーツサラダ", "りんご・オレンジ・ぶどう・ミント", "おとなと果物を切ってやさしく混ぜましょう。"],
      ],
      petCareLabel: "なかよし · よろこび",
      petPositiveHint: "ペットはいつでも元気でうれしい気持ち！おなかがすいたり悲しんだりしません。",
      petNameLabel: "ペットのなまえ",
      petNamePlaceholder: "れい：ポチ",
      petSaveName: "なまえをほぞん",
      petNameSaved: "なまえをほぞんしたよ！",
      petNameCleared: "もとのなまえに戻ったよ。",
      petTreatsLabel: "おやつ",
      petTreatProgress: "つぎのおやつまで {step}/3 せいかい",
      petGiveTreat: "おやつをあげる",
      petNoTreats: "町で3問せいかいするとおやつが1こふえるよ！",
      petTrick: "なでる / とくぎ",
      petParrotSing: "うたをうたう",
      petWalkStart: "しまをおさんぽする",
      petWalkStop: "おうちでやすむ",
      petWalkActive: "いま、いっしょにしまをおさんぽ中！",
      petWalkOnlyNote: "おさんぽできるのは「いぬ」と「ねこ」です。ほかのペットはおうちで過ごします。",
      petCareReactions: {
        psik: "ワン！しっぽをブンブンふって大よろこび！",
        macka: "ニャア！うれしそうにゴロゴロしています！",
        skrecok: "チュッ！回し車を元気にくるくる！",
        papagaj: "こんにちは！羽をパタパタさせてたのしそう！",
        rybicky: "ぷくぷく！石のまわりをくるっと泳いだよ！",
      },
      petTreatReactions: {
        psik: "おいしい！お手をしてありがとう。",
        macka: "おいしい！ひげをなめてごきげん。",
        skrecok: "おいしい！ほっぺにしまったよ。",
        papagaj: "おいしい！うれしい口ぶえをふいたよ。",
        rybicky: "おいしい！あわの近くへ元気にあつまったよ。",
      },
      parrotSongNote: "オウムがたのしいメロディをうたったよ！",
      bakerSignTitle: "パン屋さんのお祝い看板",
      bakerSignEditBtn: "🎨 アート工房でかえる",
      bakerSignCreateBtn: "🥖 パン屋の看板を作る",
      babkaNoteTitle: "おばあちゃんのハーブメモ",
      babkaNoteBody: "ハーブ：{herb} · 実験：{mix}",
      babkaNoteBtn: "🧪 研究室でひらく",
      captainLogTitle: "船長の夜の航路",
      captainLogBody: "月：{moon} · わく星：{planet}",
      captainLogBtn: "🔭 天文台でひらく",
      captainLogCreateBtn: "⚓ 夜の航路をえらぶ",
    },
    hi: {
      close: "बंद करें",
      items: {
        "obyvacka-08": "पियानो",
        "obyvacka-05": "ग्लोब",
        "detska-03": "दूरबीन",
        "kuchyna-02": "व्यंजन पुस्तक",
        "detska-05": "चाकबोर्ड",
      },
      pets: {
        rybicky: "एक्वेरियम की मछलियाँ",
        skrecok: "हैम्स्टर",
        macka: "बिल्ली",
        psik: "कुत्ता",
        papagaj: "तोता",
      },
      pianoIntro: "रंगीन कुंजियों को छुओ और अपने पहले सुर बजाओ।",
      pianoMelodiesLabel: "छोटी धुनें:",
      pianoMelodies: ["खुश घंटियाँ", "धूप भरी चाल", "शाम का गीत"],
      pianoNoteLabel: "सुर {n}",
      pianoTeaser: "संगीत विद्यालय (घर 02) बनने के बाद तुम अपने नगर का संगीत भी बना सकोगे!",
      globeIntro: "दुनिया के 7 देश और उनके अभिवादन जानो।",
      globeNext: "अगला देश",
      globeGreeting: "अभिवादन",
      countries: {
        sk: ["स्लोवाकिया", "स्लोवाकिया में ऊँचे तात्रा पर्वत और बर्फीली व चूना पत्थर की गुफाएँ हैं।"],
        en: ["यूनाइटेड किंगडम", "लंदन अपने बिग बेन घंटाघर और लाल दो-मंज़िला बसों के लिए प्रसिद्ध है।"],
        de: ["जर्मनी", "जर्मनी में पहाड़ियों पर परियों जैसे किले और हरा-भरा ब्लैक फॉरेस्ट है।"],
        ru: ["रूस", "रूस की बैकाल झील पूरी धरती की सबसे गहरी मीठे पानी की झील है।"],
        "zh-Hans": ["चीन", "चीन के बाँस के जंगलों में विशाल पांडा रहते हैं और विशाल दीवार फैली है।"],
        ja: ["जापान", "वसंत में जापान में गुलाबी चेरी फूल खिलते हैं और तेज़ बुलेट ट्रेन चलती हैं।"],
        hi: ["भारत", "भारत में सफ़ेद ताजमहल है और होली व दिवाली जैसे रंग-बिरंगे त्योहार मनाए जाते हैं।"],
      },
      scopeIntro: "रात के आकाश को देखने के लिए कोई तारामंडल चुनो।",
      scopeLabBtn: "वेधशाला खोलो",
      scopeLabTeaser: "जब तुम गुंबद वाली मीनार (घर 09) बना लोगे, तो विज्ञान प्रयोगशाला खुल जाएगी!",
      constellations: {
        ursa_major: ["सप्तर्षि (बड़ा रथ)", "सात चमकते तारे करछुल जैसा आकार बनाकर उत्तर दिशा दिखाते हैं।"],
        ursa_minor: ["लघु सप्तर्षि व ध्रुव तारा", "हैंडल के सिरे पर ध्रुव तारा चमकता है, जो लगभग ठीक उत्तर की ओर है।"],
        orion: ["ओरायन", "एक सीध में चमकते तीन तारे (ओरायन की बेल्ट) इसे पहचानने में मदद करते हैं।"],
        cassiopeia: ["कैसियोपिया", "यह आसमान में साफ़ W या M जैसी आकृति बनाता है।"],
        cygnus: ["हंस (सिग्नस)", "आकाशगंगा के सहारे उड़ते हुए एक सुंदर क्रॉस जैसा दिखता है।"],
      },
      recipesIntro: "हमारे द्वीप की तीन सरल और स्वादिष्ट रेसिपी।",
      recipeIngredients: "सामग्री:",
      recipeSteps: "विधि:",
      helpBaker: "नानबाई की मदद करें",
      recipes: [
        ["नानबाई की उत्सव रोटी", "आटा, गुनगुना पानी, खमीर और चुटकी नमक", "बड़े के साथ आटा गूँथो, फूलने दो और सुनहरा सेंक लो।"],
        ["दादी की जड़ी-बूटी चाय", "सूखा पुदीना, गर्म पानी और शहद", "गर्म पानी में 5 मिनट भिगोकर खुशबूदार चाय का आनंद लो।"],
        ["द्वीप फल सलाद", "सेब, संतरा, अंगूर और पुदीने की पत्तियाँ", "बड़े की मदद से फल काटकर हल्के से मिलाओ और परोसो।"],
      ],
      petCareLabel: "देखभाल · खुशी",
      petPositiveHint: "तुम्हारा पालतू हमेशा खुश रहता है — न कभी भूख, न उदासी!",
      petNameLabel: "पालतू का नाम",
      petNamePlaceholder: "जैसे: मोती",
      petSaveName: "नाम सहेजें",
      petNameSaved: "नाम सहेजा गया!",
      petNameCleared: "पुराना नाम फिर से लग गया।",
      petTreatsLabel: "मिठाइयाँ",
      petTreatProgress: "अगली मिठाई {step}/3 सही उत्तर पर",
      petGiveTreat: "मिठाई दो",
      petNoTreats: "नगर में हर 3 सही उत्तर पर 1 मिठाई मिलती है!",
      petTrick: "दुलार / करतब",
      petParrotSing: "धुन गाओ",
      petWalkStart: "द्वीप की सैर पर ले चलो",
      petWalkStop: "घर में आराम करने दो",
      petWalkActive: "अभी तुम्हारे साथ द्वीप की सैर पर है!",
      petWalkOnlyNote: "केवल कुत्ता और बिल्ली द्वीप की सड़कों पर सैर करते हैं। बाकी घर में रहते हैं।",
      petCareReactions: {
        psik: "भौं! खुशी से पूँछ हिला रहा है!",
        macka: "म्याऊँ! प्यार से घरघरा रही है!",
        skrecok: "चूँ! पहिए पर खुशी से घूम रहा है!",
        papagaj: "नमस्ते! रंगीन पंख फड़फड़ा रहा है!",
        rybicky: "ब्लब! पत्थरों के चारों ओर खुश चक्कर लगा रही हैं!",
      },
      petTreatReactions: {
        psik: "यम्मी! कुत्ते को मिठाई बहुत पसंद आई और पंजा दिया।",
        macka: "यम्मी! बिल्ली मूँछें चाटकर खुश हुई।",
        skrecok: "यम्मी! हैम्स्टर ने मिठाई गाल में छिपा ली।",
        papagaj: "यम्मी! तोते ने खुशी से सीटी बजाई।",
        rybicky: "यम्मी! मछलियाँ बुलबुलों के पास जमा हो गईं।",
      },
      parrotSongNote: "तोते ने एक प्यारी धुन गाई!",
      bakerSignTitle: "नानबाई का उत्सव चिह्न",
      bakerSignEditBtn: "🎨 कला स्टूडियो में बदलें",
      bakerSignCreateBtn: "🥖 नानबाई का चिह्न बनाएँ",
      babkaNoteTitle: "दादी का जड़ी-बूटी नोट",
      babkaNoteBody: "जड़ी-बूटी: {herb} · मिश्रण: {mix}",
      babkaNoteBtn: "🧪 प्रयोगशाला में खोलें",
      captainLogTitle: "कप्तान का रात्रि मार्ग",
      captainLogBody: "चाँद: {moon} · ग्रह: {planet}",
      captainLogBtn: "🔭 वेधशाला में खोलें",
      captainLogCreateBtn: "⚓ रात्रि मार्ग चुनें",
    },
  };

  let deps = { read: null, write: null, goTown: null };
  let activeDialog = null;
  let audioCtx = null;

  function textFor(code) {
    return COPY[code] || COPY.en;
  }

  function itemLabel(id, code) {
    return textFor(code).items[id] || id;
  }

  function petLabel(id, code) {
    return textFor(code).pets[id] || id;
  }

  function isInteractive(id) {
    return INTERACTIVE_ITEMS.includes(id);
  }

  function uiCode(state) {
    const conf = typeof MestoPredmety !== "undefined" ? MestoPredmety.settings(state) : (state?.nastavenia || {});
    return typeof kodRozhrania === "function" ? kodRozhrania(conf) : (conf.jazykRozhrania || conf.jazyk || "sk");
  }

  function canSound() {
    const st = deps.read?.();
    if (!st || st.nastavenia?.zvuk === false) return false;
    if (typeof document !== "undefined" && document.hidden) return false;
    return true;
  }

  function playTone(freq, dur = 0.28, delay = 0, type = "triangle", vol = 0.08) {
    if (!canSound()) return;
    try {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx || audioCtx.state === "closed") audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume?.().catch(() => {});
      const t = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* Audio never blocks play. */ }
  }

  function playPetSfx(petId) {
    if (!canSound()) return;
    const sfx = PET_SFX[petId];
    if (sfx && typeof MestoMinihrySfx !== "undefined" && MestoMinihrySfx.play) {
      MestoMinihrySfx.play(sfx);
    }
  }

  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function stopVoice() {
    if (typeof MestoHlas !== "undefined") MestoHlas.stop();
  }

  function makeDialog(kind, icon, title, code, t) {
    if (activeDialog?.open) activeDialog.close();
    const box = el("dialog", null, "predmet-trening kronika-dialog dom-interakcia-dialog");
    box.dataset.domInterakcia = kind;
    box.lang = code;
    box.setAttribute("aria-label", title);

    const head = el("header", null, "kronika-hlava");
    const badge = el("span", icon, "obyvatel-znak");
    badge.setAttribute("aria-hidden", "true");
    const h2 = el("h2", title);
    const closeX = el("button", "×", "zavri");
    closeX.type = "button";
    closeX.setAttribute("aria-label", t.close);
    head.append(badge, h2, closeX);

    const body = el("section", null, "dom-interakcia-telo");
    const foot = el("footer", null, "kronika-pata");
    const doneBtn = el("button", t.close, "stavba-akcia hlavne");
    doneBtn.type = "button";
    foot.append(doneBtn);

    box.append(head, body, foot);
    const timers = [];
    box._timers = timers;

    closeX.addEventListener("click", () => box.close());
    doneBtn.addEventListener("click", () => box.close());
    box.addEventListener("close", () => {
      for (const id of timers) clearTimeout(id);
      stopVoice();
      if (activeDialog === box) activeDialog = null;
      box.remove();
    });

    document.body.append(box);
    activeDialog = box;
    box.showModal();
    closeX.focus({ preventScroll: true });
    return { box, body, h2, timers };
  }

  function buildConstellationSvg(c) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 280 150");
    svg.setAttribute("class", "dom-hvezdy-svg");
    svg.setAttribute("role", "img");

    const bg = document.createElementNS(ns, "rect");
    bg.setAttribute("width", "280");
    bg.setAttribute("height", "150");
    bg.setAttribute("rx", "12");
    bg.setAttribute("fill", "#132944");
    svg.append(bg);

    // Subtle decorative background stars (deterministic, 0 allocations at runtime)
    for (const [bx, by, br] of [[18, 22, 1], [62, 18, 1.3], [248, 26, 1.1], [262, 118, 1.3], [32, 128, 1.1], [118, 136, 0.9], [202, 20, 1], [24, 86, 0.9], [254, 78, 0.9]]) {
      const s = document.createElementNS(ns, "circle");
      s.setAttribute("cx", String(bx));
      s.setAttribute("cy", String(by));
      s.setAttribute("r", String(br));
      s.setAttribute("fill", "rgba(255,248,220,0.5)");
      svg.append(s);
    }

    for (const [a, b] of c.edges) {
      const [x1, y1] = c.stars[a];
      const [x2, y2] = c.stars[b];
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", String(x1));
      line.setAttribute("y1", String(y1));
      line.setAttribute("x2", String(x2));
      line.setAttribute("y2", String(y2));
      line.setAttribute("stroke", "#f2c45a");
      line.setAttribute("stroke-width", "2");
      line.setAttribute("stroke-opacity", "0.82");
      svg.append(line);
    }

    c.stars.forEach(([x, y], i) => {
      const isBright = c.bright.includes(i);
      if (isBright) {
        const halo = document.createElementNS(ns, "circle");
        halo.setAttribute("cx", String(x));
        halo.setAttribute("cy", String(y));
        halo.setAttribute("r", "8");
        halo.setAttribute("fill", "rgba(255,232,148,0.28)");
        svg.append(halo);
      }
      const dot = document.createElementNS(ns, "circle");
      dot.setAttribute("cx", String(x));
      dot.setAttribute("cy", String(y));
      dot.setAttribute("r", isBright ? "4.2" : "3");
      dot.setAttribute("fill", isBright ? "#fff7cf" : "#e8f3ff");
      svg.append(dot);
    });
    return svg;
  }

  function openItem(itemId) {
    if (!isInteractive(itemId) || !deps.read) return false;
    const state = deps.read();
    if (!state || !Array.isArray(state.priebeh?.veci) || !state.priebeh.veci.includes(itemId)) return false;

    if (itemId === "detska-05" && typeof MestoAtelier !== "undefined" && MestoAtelier.hasEarlyAccess(state)) {
      return MestoAtelier.open("picture");
    }
    const code = uiCode(state);
    const t = textFor(code);
    const { box, body, timers } = makeDialog("item:" + itemId, ITEM_ICONS[itemId], t.items[itemId], code, t);

    if (itemId === "obyvacka-08") {
      const statusRaw = el("p", t.pianoIntro, "kronika-uvod");
      const status = typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
        ? MestoHlas.attachExplanation(statusRaw, t.pianoIntro, code, code)
        : statusRaw;
      const lastNote = el("p", "", "dom-piano-stav");
      lastNote.setAttribute("aria-live", "polite");
      const board = el("div", null, "dom-piano-doska");
      const keyBtns = PIANO_NOTES.map((n, idx) => {
        const b = el("button", n.id, `dom-piano-klaves dom-klaves-${idx}`);
        b.type = "button";
        b.dataset.pianoNote = n.id;
        b.addEventListener("click", () => {
          playTone(n.freq, 0.36, 0, "triangle", 0.1);
          lastNote.textContent = t.pianoNoteLabel.replace("{n}", n.id);
          b.classList.add("hra");
          const tid = setTimeout(() => b.classList.remove("hra"), 240);
          timers.push(tid);
        });
        board.append(b);
        return b;
      });
      const melLabel = el("p", t.pianoMelodiesLabel, "dom-sekcia-nadpis");
      const melRow = el("div", null, "dom-pilulky");
      PIANO_MELODIES.forEach((seq, mIdx) => {
        const mb = el("button", "♪ " + t.pianoMelodies[mIdx], "kronika-filter");
        mb.type = "button";
        mb.dataset.pianoMelody = String(mIdx);
        mb.addEventListener("click", () => {
          const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
          seq.forEach((noteIdx, step) => {
            const n = PIANO_NOTES[noteIdx];
            playTone(n.freq, 0.28, step * 0.24, "triangle", 0.09);
            const tid = setTimeout(() => {
              if (!box.open) return;
              lastNote.textContent = t.pianoNoteLabel.replace("{n}", n.id);
              if (!reduced) {
                keyBtns[noteIdx].classList.add("hra");
                const offId = setTimeout(() => keyBtns[noteIdx].classList.remove("hra"), 200);
                timers.push(offId);
              }
            }, step * 240);
            timers.push(tid);
          });
        });
        melRow.append(mb);
      });
      body.append(status, board, lastNote, melLabel, melRow);
      if (typeof MestoHudobnaSkola !== "undefined" && MestoHudobnaSkola.hasEarlyAccess(state)) {
        const ht = MestoHudobnaSkola.textFor(code);
        if (typeof MusicRules !== "undefined" && ht.pianoLevelHint) {
          const ms = MusicRules.readState(state.priebeh);
          const lvHint = el("p", ht.pianoLevelHint.replace("{l}", String(ms.level)).replace("{s}", String(MusicRules.maxSongs(ms.level))), "kronika-poznamka");
          lvHint.dataset.pianoMusicLevel = String(ms.level);
          body.append(lvHint);
        }
        const btnRow = el("div", null, "hudba-akcie");
        if (MestoHudobnaSkola.hasHomeStudio && MestoHudobnaSkola.hasHomeStudio(state)) {
          const studioBtn = el("button", "🎹 " + ht.openStudioFromPiano, "stavba-akcia hlavne");
          studioBtn.type = "button";
          studioBtn.dataset.pianoOpenStudio = "1";
          studioBtn.addEventListener("click", () => {
            box.close();
            MestoHudobnaSkola.openStudio();
          });
          btnRow.append(studioBtn);
        }
        const schoolBtn = el("button", "🎓 " + ht.openSchoolFromPiano, "stavba-akcia kronika-kviz-btn");
        schoolBtn.type = "button";
        schoolBtn.dataset.pianoOpenSchool = "1";
        schoolBtn.addEventListener("click", () => {
          box.close();
          MestoHudobnaSkola.open("guided");
        });
        btnRow.append(schoolBtn);
        body.append(btnRow);
      } else {
        body.append(el("p", t.pianoTeaser, "kronika-poznamka"));
      }
      return true;
    }

    if (itemId === "obyvacka-05") {
      let current = COUNTRY_CODES.includes(code) ? code : "sk";
      const renderGlobe = () => {
        stopVoice();
        const meta = COUNTRY_META[current];
        const [cName, fact] = t.countries[current];
        const pills = el("div", null, "dom-pilulky");
        for (const cc of COUNTRY_CODES) {
          const b = el("button", `${COUNTRY_META[cc].flag} ${t.countries[cc][0]}`, "kronika-filter");
          b.type = "button";
          b.dataset.globusKrajina = cc;
          b.setAttribute("aria-pressed", String(cc === current));
          b.addEventListener("click", () => { current = cc; renderGlobe(); });
          pills.append(b);
        }
        const card = el("article", null, "dom-zaujimavost-karta");
        card.append(el("h3", `${meta.flag} ${cName}`));
        card.append(el("p", `${t.globeGreeting}: ${meta.greet}`, "dom-pozdrav"));
        const factEl = el("p", fact, "kronika-vysvetlenie");
        card.append(typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
          ? MestoHlas.attachExplanation(factEl, fact, code, code)
          : factEl);
        if (typeof MestoSviatky !== "undefined") {
          const st = MestoSviatky.uiText(code);
          const yr = Number(String(MestoSviatky.todayDate() || "2026").slice(0, 4)) || 2026;
          const items = MestoSviatky.forCountry(current, yr);
          if (items.length) {
            const listBox = el("div", null, "sviatok-globus-zoznam");
            listBox.append(el("span", st.globeHolidaysTitle, "dom-sekcia-nadpis"));
            for (const item of items) {
              const info = MestoSviatky.describe(item.id, code);
              if (!info) continue;
              const originNote = info.origin && info.origin !== current && !(current === "en" && info.origin === "uk")
                ? ` (${info.flag} ${info.countryName})`
                : "";
              const row = el("div", null, "sviatok-globus-riadok");
              row.append(
                el("strong", `${info.icon} ${info.name}${originNote} · ${MestoSviatky.formatDate(item.date, code)}`),
                el("small", info.summary, "sviatok-globus-popis")
              );
              listBox.append(row);
            }
            card.append(listBox);
          }
          if (typeof MestoKronika !== "undefined") {
            const openCal = el("button", "🌍 " + st.globeHolidaysBtn, "stavba-akcia kronika-kviz-btn");
            openCal.type = "button";
            openCal.dataset.globusSviatky = "1";
            openCal.addEventListener("click", () => {
              box.close();
              MestoKronika.open("holidays", { country: current });
            });
            card.append(openCal);
          }
        }
        const nextBtn = el("button", t.globeNext, "stavba-akcia kronika-kviz-btn");
        nextBtn.type = "button";
        nextBtn.dataset.globusDalsia = "1";
        nextBtn.addEventListener("click", () => {
          current = COUNTRY_CODES[(COUNTRY_CODES.indexOf(current) + 1) % COUNTRY_CODES.length];
          renderGlobe();
        });
        const globeNodes = [el("p", t.globeIntro, "kronika-uvod"), pills, card];
        const gState = deps.read();
        if (typeof LabRules !== "undefined" && typeof MestoLaboratorium !== "undefined") {
          const capLog = LabRules.readCaptainLog(gState?.priebeh);
          const labOpen = MestoLaboratorium.isUnlocked(gState);
          if (capLog) {
            const lt = MestoLaboratorium.textFor(code);
            const moonLbl = lt?.moonPhases?.[capLog.moonIdx] || String(capLog.moonIdx);
            const planetLbl = lt?.planets?.[capLog.planetId]?.[0] || capLog.planetId;
            const logCard = el("article", null, "dom-zaujimavost-karta hudba-pribeh-karta");
            logCard.dataset.domCaptainLog = "1";
            logCard.append(
              el("h3", "⚓ " + t.captainLogTitle),
              el("p", t.captainLogBody.replace("{moon}", moonLbl).replace("{planet}", planetLbl), "kronika-vysvetlenie")
            );
            if (labOpen) {
              const obBtn = el("button", t.captainLogBtn, "stavba-akcia kronika-kviz-btn");
              obBtn.type = "button";
              obBtn.dataset.domOpenKapitanLab = "1";
              obBtn.addEventListener("click", () => {
                box.close();
                MestoLaboratorium.open("observatory", "moon", "kapitan");
              });
              logCard.append(obBtn);
            }
            globeNodes.push(logCard);
          } else if (labOpen && LabRules.hasKapitanStoryDone(gState?.priebeh)) {
            const addLogBtn = el("button", t.captainLogCreateBtn, "stavba-akcia kronika-kviz-btn");
            addLogBtn.type = "button";
            addLogBtn.dataset.domOpenKapitanLab = "1";
            addLogBtn.addEventListener("click", () => {
              box.close();
              MestoLaboratorium.open("observatory", "moon", "kapitan");
            });
            globeNodes.push(addLogBtn);
          } else if (!labOpen && LabRules.hasKapitanStoryDone(gState?.priebeh)) {
            const teaser = el("p", t.scopeLabTeaser, "kronika-poznamka");
            teaser.dataset.kapitanLabTeaser = "1";
            globeNodes.push(teaser);
          }
        }
        globeNodes.push(nextBtn);
        body.replaceChildren(...globeNodes);
      };
      renderGlobe();
      return true;
    }

    if (itemId === "detska-03") {
      let idx = 0;
      const renderSky = () => {
        stopVoice();
        const c = CONSTELLATIONS[idx];
        const [sName, story] = t.constellations[c.id];
        const pills = el("div", null, "dom-pilulky");
        CONSTELLATIONS.forEach((entry, i) => {
          const b = el("button", t.constellations[entry.id][0], "kronika-filter");
          b.type = "button";
          b.dataset.suhvezdie = entry.id;
          b.setAttribute("aria-pressed", String(i === idx));
          b.addEventListener("click", () => { idx = i; renderSky(); });
          pills.append(b);
        });
        const card = el("article", null, "dom-zaujimavost-karta");
        card.append(buildConstellationSvg(c), el("h3", sName));
        const storyEl = el("p", story, "kronika-vysvetlenie");
        card.append(typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
          ? MestoHlas.attachExplanation(storyEl, story, code, code)
          : storyEl);
        const nodes = [el("p", t.scopeIntro, "kronika-uvod"), pills, card];
        const curState = deps.read();
        if (typeof MestoLaboratorium !== "undefined") {
          if (MestoLaboratorium.isUnlocked(curState)) {
            const labBtn = el("button", `🔭 ${t.scopeLabBtn}`, "stavba-akcia hlavne");
            labBtn.type = "button";
            labBtn.dataset.dalekohladLab = "1";
            labBtn.addEventListener("click", () => {
              box.close();
              MestoLaboratorium.open("observatory", "planets");
            });
            nodes.push(labBtn);
          } else {
            const teaser = el("p", t.scopeLabTeaser, "kronika-poznamka");
            teaser.dataset.dalekohladLabTeaser = "1";
            nodes.push(teaser);
          }
        }
        body.replaceChildren(...nodes);
      };
      renderSky();
      return true;
    }

    // kuchyna-02: Cookbook
    let rIdx = 0;
    const renderRecipe = () => {
      stopVoice();
      const curState = deps.read();
      const hasGrandmaNote = typeof LabRules !== "undefined" && Boolean(LabRules.readGrandmaNote(curState?.priebeh));
      const pills = el("div", null, "dom-pilulky");
      t.recipes.forEach(([rTitle], i) => {
        const b = el("button", i === 1 && hasGrandmaNote ? `${rTitle} 🌿` : rTitle, "kronika-filter");
        b.type = "button";
        b.dataset.recept = String(i);
        b.setAttribute("aria-pressed", String(i === rIdx));
        b.addEventListener("click", () => { rIdx = i; renderRecipe(); });
        pills.append(b);
      });
      const [rTitle, ing, steps] = t.recipes[rIdx];
      const card = el("article", null, "dom-zaujimavost-karta");
      card.append(el("h3", "🍽️ " + rTitle));
      card.append(el("p", `${t.recipeIngredients} ${ing}`, "dom-pozdrav"));
      const stepsEl = el("p", `${t.recipeSteps} ${steps}`, "kronika-vysvetlenie");
      card.append(typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
        ? MestoHlas.attachExplanation(stepsEl, `${ing}. ${steps}`, code, code)
        : stepsEl);
      const nodes = [el("p", t.recipesIntro, "kronika-uvod"), pills, card];
      if (rIdx === 0 && typeof AtelierRules !== "undefined" && typeof MestoAtelier !== "undefined") {
        const sign = AtelierRules.readBakerSign(curState?.priebeh);
        const canAt = MestoAtelier.hasEarlyAccess(curState);
        if (sign) {
          const motifLbl = MestoAtelier.textFor(code)?.bakerMotifs?.[sign.motif] || sign.motif;
          const bCard = el("article", null, "dom-zaujimavost-karta hudba-pribeh-karta");
          bCard.dataset.domBakerSign = "1";
          const row = el("div", null);
          row.style.display = "flex";
          row.style.alignItems = "center";
          row.style.gap = "0.7rem";
          const svgBox = el("span", null);
          svgBox.innerHTML = AtelierRules.bakerSignSvg(sign, 64);
          svgBox.style.flex = "0 0 auto";
          const infoCol = el("div", null);
          infoCol.style.minWidth = "0";
          infoCol.append(el("h3", "🥖 " + t.bakerSignTitle), el("p", motifLbl, "kronika-vysvetlenie"));
          row.append(svgBox, infoCol);
          bCard.append(row);
          if (canAt) {
            const editBtn = el("button", t.bakerSignEditBtn, "stavba-akcia kronika-kviz-btn");
            editBtn.type = "button";
            editBtn.dataset.domOpenBakerAtelier = "1";
            editBtn.addEventListener("click", () => {
              box.close();
              MestoAtelier.open("baker");
            });
            bCard.append(editBtn);
          }
          nodes.push(bCard);
        } else if (canAt && AtelierRules.hasBakerStoryDone(curState?.priebeh)) {
          const addBtn = el("button", t.bakerSignCreateBtn, "stavba-akcia kronika-kviz-btn");
          addBtn.type = "button";
          addBtn.dataset.domOpenBakerAtelier = "1";
          addBtn.addEventListener("click", () => {
            box.close();
            MestoAtelier.open("baker");
          });
          nodes.push(addBtn);
        }
      } else if (rIdx === 1 && typeof LabRules !== "undefined" && typeof MestoLaboratorium !== "undefined") {
        const gNote = LabRules.readGrandmaNote(curState?.priebeh);
        const labOpen = MestoLaboratorium.isUnlocked(curState);
        if (gNote) {
          const lt = MestoLaboratorium.textFor(code);
          const herbLbl = lt?.herbs?.[gNote.herb] || gNote.herb;
          const mixLbl = lt?.mixes?.[gNote.mix] || gNote.mix;
          const gCard = el("article", null, "dom-zaujimavost-karta hudba-pribeh-karta");
          gCard.dataset.domGrandmaNote = "1";
          gCard.append(
            el("h3", "🌿 " + t.babkaNoteTitle),
            el("p", t.babkaNoteBody.replace("{herb}", herbLbl).replace("{mix}", mixLbl), "kronika-vysvetlenie")
          );
          if (labOpen) {
            const labBtn = el("button", t.babkaNoteBtn, "stavba-akcia kronika-kviz-btn");
            labBtn.type = "button";
            labBtn.dataset.domOpenBabkaLab = "1";
            labBtn.addEventListener("click", () => {
              box.close();
              MestoLaboratorium.open("density", "mixtures", "babka");
            });
            gCard.append(labBtn);
          }
          nodes.push(gCard);
        } else if (labOpen && LabRules.hasBabkaStoryDone(curState?.priebeh)) {
          const addLabBtn = el("button", t.babkaNoteBtn, "stavba-akcia kronika-kviz-btn");
          addLabBtn.type = "button";
          addLabBtn.dataset.domOpenBabkaLab = "1";
          addLabBtn.addEventListener("click", () => {
            box.close();
            MestoLaboratorium.open("density", "mixtures", "babka");
          });
          nodes.push(addLabBtn);
        } else if (!labOpen && LabRules.hasBabkaStoryDone(curState?.priebeh)) {
          const teaser = el("p", t.scopeLabTeaser, "kronika-poznamka");
          teaser.dataset.babkaLabTeaser = "1";
          nodes.push(teaser);
        }
      }
      if (typeof MestoUlohyObyvatelov !== "undefined" && MestoUlohyObyvatelov.isAvailable?.("pekar", curState)) {
        const bakerBtn = el("button", "🥖 " + t.helpBaker, "stavba-akcia kronika-kviz-btn");
        bakerBtn.type = "button";
        bakerBtn.addEventListener("click", () => {
          box.close();
          deps.goTown?.();
          setTimeout(() => MestoUlohyObyvatelov.open("pekar"), 80);
        });
        nodes.push(bakerBtn);
      }
      body.replaceChildren(...nodes);
    };
    renderRecipe();
    return true;
  }

  function openPet(petId, onReact) {
    if (!deps.read || !deps.write || typeof HouseRules === "undefined") return false;
    const init = deps.read();
    const h0 = init ? HouseRules.home(init.priebeh) : null;
    if (!init || !h0?.activated || !h0.pets.includes(petId)) return false;

    const code = uiCode(init);
    const t = textFor(code);
    const baseName = t.pets[petId] || petId;
    const curName = HouseRules.petName(init.priebeh, petId);
    const { box, body, h2, timers } = makeDialog(
      "pet:" + petId,
      PET_ICONS[petId] || "🐾",
      curName ? `${baseName} · ${curName}` : baseName,
      code,
      t
    );
    let feedback = "";
    const ownerProfileId = typeof MestoZapis !== "undefined" ? MestoZapis.readTabProfileId() : null;
    const runPetWrite = async (mutator) => {
      if (typeof MestoZapis !== "undefined" && typeof MestoZapis.runStrictWrite === "function") {
        return MestoZapis.runStrictWrite(deps.write, mutator, ownerProfileId);
      }
      const ok = await deps.write(mutator).catch(() => false);
      if (ok) return { ok: true, reason: "ok" };
      const mismatch = typeof MestoZapis !== "undefined" && typeof MestoZapis.isTabProfileActive === "function" && !MestoZapis.isTabProfileActive();
      return { ok: false, reason: mismatch ? "profile_mismatch" : "quota" };
    };

    const renderPet = () => {
      const st = deps.read();
      if (!st || !box.open) return;
      const p = st.priebeh;
      const savedName = HouseRules.petName(p, petId);
      const treats = HouseRules.petTreats(p);
      const step = HouseRules.petTreatStep(p);
      const care = HouseRules.petCareCount(p, petId);
      const walking = HouseRules.walkPet(p) === petId;
      const canWalk = HouseRules.WALKABLE_PETS.includes(petId);
      h2.textContent = savedName ? `${baseName} · ${savedName}` : baseName;

      const stats = el("div", null, "kronika-suhrn");
      const s1 = el("div", null, "kronika-stat");
      s1.append(el("strong", `❤️ ${care}`), el("span", t.petCareLabel));
      const s2 = el("div", null, "kronika-stat");
      s2.append(el("strong", `🦴 ${treats}/${HouseRules.MAX_TREATS}`), el("span", t.petTreatsLabel));
      stats.append(s1, s2);

      const form = el("form", null, "dom-zviera-meno-form");
      const lbl = el("label", t.petNameLabel);
      lbl.htmlFor = "dom-pet-name-input";
      const input = el("input");
      input.id = "dom-pet-name-input";
      input.type = "text";
      input.maxLength = HouseRules.MAX_PET_NAME;
      input.autocomplete = "off";
      input.placeholder = t.petNamePlaceholder;
      input.value = savedName;
      input.dataset.petNameInput = petId;
      const saveBtn = el("button", t.petSaveName, "stavba-akcia kronika-kviz-btn");
      saveBtn.type = "submit";
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const raw = input.value;
        const wr = await runPetWrite((s) => HouseRules.setPetName(s.priebeh, petId, raw));
        if (!wr.ok) {
          if (wr.reason !== "noop") {
            feedback = (typeof MestoZapis !== "undefined" && MestoZapis.errorMessage)
              ? MestoZapis.errorMessage(wr.reason, code)
              : "";
          }
          renderPet();
          return;
        }
        feedback = HouseRules.petName(deps.read().priebeh, petId) ? t.petNameSaved : t.petNameCleared;
        renderPet();
      });
      const inputRow = el("div", null, "dom-zviera-riadok");
      inputRow.append(input, saveBtn);
      form.append(lbl, inputRow);

      const actions = el("div", null, "dom-zviera-akcie");
      const treatBtn = el("button", `🦴 ${t.petGiveTreat} (${treats})`, "stavba-akcia hlavne");
      treatBtn.type = "button";
      treatBtn.dataset.giveTreat = petId;
      treatBtn.disabled = treats < 1;
      treatBtn.addEventListener("click", async () => {
        const wr = await runPetWrite((s) => HouseRules.giveTreat(s.priebeh, petId));
        if (!wr.ok) {
          if (wr.reason !== "noop") {
            feedback = (typeof MestoZapis !== "undefined" && MestoZapis.errorMessage)
              ? MestoZapis.errorMessage(wr.reason, code)
              : "";
          }
          renderPet();
          return;
        }
        playPetSfx(petId);
        onReact?.();
        feedback = t.petTreatReactions[petId] || "";
        renderPet();
      });

      const trickBtn = el("button", `✨ ${t.petTrick}`, "stavba-akcia kronika-kviz-btn");
      trickBtn.type = "button";
      trickBtn.dataset.petTrick = petId;
      trickBtn.addEventListener("click", () => {
        playPetSfx(petId);
        onReact?.();
        feedback = t.petCareReactions[petId] || "";
        renderPet();
      });
      actions.append(treatBtn, trickBtn);

      const notes = el("p", "", "dom-papagaj-noty");
      notes.setAttribute("aria-live", "polite");
      if (petId === "papagaj") {
        const singBtn = el("button", `🎵 ${t.petParrotSing}`, "stavba-akcia kronika-kviz-btn");
        singBtn.type = "button";
        singBtn.dataset.parrotSing = "1";
        singBtn.addEventListener("click", () => {
          const ownSong = typeof MusicRules !== "undefined" ? MusicRules.activeSong(deps.read()?.priebeh) : null;
          const ownNotes = ownSong ? ownSong.steps.filter((n) => n >= 0) : [];
          const useOwn = ownNotes.length >= 2 && Boolean(deps.read()?.priebeh?.hudba);
          const seq = useOwn ? ownNotes.slice(0, 8) : [0, 2, 4, 3, 2];
          seq.forEach((nIdx, i) => {
            const freq = useOwn && typeof MusicRules !== "undefined" && MusicRules.noteFreq
              ? MusicRules.noteFreq(nIdx, ownSong.scale || "pentatonic")
              : (PIANO_NOTES[nIdx]?.freq || 523.25);
            playTone(freq * 1.25, 0.16, i * 0.14, "sine", 0.08);
          });
          onReact?.();
          const label = useOwn && typeof MestoHudobnaSkola !== "undefined"
            ? MestoHudobnaSkola.textFor(code).parrotOwn
            : t.parrotSongNote;
          notes.textContent = "♪ ♫ ♪ " + label;
          const tid = setTimeout(() => { if (box.open) notes.textContent = "♪ ♫ ♪"; }, 2200);
          timers.push(tid);
        });
        actions.append(singBtn);
      }

      const nodes = [
        (typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
          ? MestoHlas.attachExplanation(el("p", t.petPositiveHint, "kronika-uvod"), t.petPositiveHint, code, code)
          : el("p", t.petPositiveHint, "kronika-uvod")),
        stats,
        el("p", treats < 1 ? t.petNoTreats : t.petTreatProgress.replace("{step}", String(step)), "kronika-poznamka"),
        actions,
      ];
      if (petId === "papagaj") nodes.push(notes);
      if (feedback) nodes.push(el("p", feedback, "dom-zviera-sprava"));

      if (canWalk) {
        const walkBtn = el("button", walking ? `🏠 ${t.petWalkStop}` : `🚶 ${t.petWalkStart}`, "stavba-akcia kronika-kviz-btn");
        walkBtn.type = "button";
        walkBtn.dataset.walkToggle = petId;
        walkBtn.setAttribute("aria-pressed", String(walking));
        walkBtn.addEventListener("click", async () => {
          const wr = await runPetWrite((s) => HouseRules.setWalkPet(s.priebeh, walking ? null : petId));
          if (!wr.ok) {
            if (wr.reason !== "noop") {
              feedback = (typeof MestoZapis !== "undefined" && MestoZapis.errorMessage)
                ? MestoZapis.errorMessage(wr.reason, code)
                : "";
            }
            renderPet();
            return;
          }
          feedback = HouseRules.walkPet(deps.read().priebeh) === petId ? t.petWalkActive : "";
          renderPet();
        });
        nodes.push(walkBtn);
      } else {
        nodes.push(el("p", t.petWalkOnlyNote, "kronika-poznamka"));
      }
      nodes.push(form);
      body.replaceChildren(...nodes);
    };

    renderPet();
    return true;
  }

  const ACTION_VERBS = Object.freeze({
    sk: { "obyvacka-08": "Zahrať", "obyvacka-05": "Objaviť", "detska-03": "Hviezdy", "kuchyna-02": "Recepty", "detska-05": "Maľovať", pet: "Pohladkať" },
    en: { "obyvacka-08": "Play", "obyvacka-05": "Explore", "detska-03": "Stars", "kuchyna-02": "Recipes", "detska-05": "Paint", pet: "Pet" },
    de: { "obyvacka-08": "Spielen", "obyvacka-05": "Entdecken", "detska-03": "Sterne", "kuchyna-02": "Rezepte", "detska-05": "Malen", pet: "Streicheln" },
    ru: { "obyvacka-08": "Сыграть", "obyvacka-05": "Открыть", "detska-03": "Звёзды", "kuchyna-02": "Рецепты", "detska-05": "Рисовать", pet: "Погладить" },
    "zh-Hans": { "obyvacka-08": "弹一弹", "obyvacka-05": "探索", "detska-03": "看星星", "kuchyna-02": "看食谱", "detska-05": "创作", pet: "摸一摸" },
    ja: { "obyvacka-08": "ひく", "obyvacka-05": "みる", "detska-03": "ほし", "kuchyna-02": "レシピ", "detska-05": "えがく", pet: "なでる" },
    hi: { "obyvacka-08": "बजाओ", "obyvacka-05": "घूमो", "detska-03": "तारे", "kuchyna-02": "व्यंजन", "detska-05": "बनाओ", pet: "प्यार" },
  });
  function itemActionLabel(itemId, code) {
    const m = ACTION_VERBS[code] || ACTION_VERBS.en;
    return m[itemId] || "";
  }
  function petActionLabel(code) {
    const m = ACTION_VERBS[code] || ACTION_VERBS.en;
    return m.pet || "";
  }

  return Object.freeze({
    INTERACTIVE_ITEMS,
    ITEM_ICONS,
    PET_ICONS,
    PIANO_NOTES,
    COUNTRY_CODES,
    CONSTELLATIONS,
    isInteractive,
    itemLabel,
    petLabel,
    itemActionLabel,
    petActionLabel,
    textFor,
    bind(cfg) { deps = { ...deps, ...(cfg || {}) }; },
    openItem,
    openPet,
    close() { if (activeDialog?.open) activeDialog.close(); },
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoDomInterakcie = MestoDomInterakcie;
