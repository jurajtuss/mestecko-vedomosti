"use strict";

/**
 * R07 · Kníhkupectvo (01) — Mestská kronika a Kniha zvládnutých otázok.
 * - +0,00 MiB novej bitmapovej RAM (čisto HTML/CSS dialóg + SVG/emoji).
 * - Voliteľný kompaktný záznam `priebeh.kronika` v uložení v7 (spätne kompatibilné s 6 profilmi).
 * - Tri záložky: Časová os mesta (míľniky), Pokorené ťažké otázky a Kniha vedomostí
 *   s cvičným režimom „Zakryť a skúsiť si odpoveď“ (bez mincí a bez pokuty).
 */
const MestoKronika = (() => {
  const MAX_MILESTONES = 80;
  const MAX_CONQUERED = 30;
  const MAX_CARDS = 48;
  const HOUSE_MILESTONES = new Set(["01", "04", "10", "20", "30"]);
  const FACILITY_MILESTONES = new Set(["F1", "F2", "F3", "F4", "STD", "GAR", "TR", "P1", "P2", "P3"]);
  const DISTRICT_KEYS = Object.freeze(["sever", "juhozapad", "juhovychod"]);
  const FACILITY_KEYS = Object.freeze(["F1", "F2", "F3", "F4", "STD", "GAR", "TR"]);
  const STORY_KEYS = Object.freeze(["pekar", "kapitan", "babka", "dievca"]);
  const SUBJECT_ORDER = Object.freeze([
    "matematika", "slovencina", "anglictina", "prirodoveda", "fyzika", "chemia", "logika",
  ]);
  const MILESTONE_ORDER = Object.freeze([
    "06", "01", "F1", "04", "STD", "GAR", "TR", "F2", "10", "F3", "20", "F4", "30",
    "P1", "P2", "P3",
    "land:breh", "land:pristav", "land:okruh", "land:trening",
    "story:pekar", "story:kapitan", "story:babka", "story:dievca",
    "teacher:first",
    "art:crest",
    "lab:first",
  ]);
  const MILESTONE_ICONS = Object.freeze({
    "06": "🏠", "01": "📖", "04": "🎼", "10": "🏡", "20": "🏘️", "30": "🏙️",
    F1: "🏭", F2: "🏭", F3: "🏭", F4: "🏭", STD: "🏟️", GAR: "🚗", TR: "🏁",
    P1: "🌳", P2: "🌳", P3: "🌳",
    "land:breh": "🌊", "land:pristav": "⚓", "land:okruh": "🛣️", "land:trening": "⚽",
    "story:pekar": "🥖", "story:kapitan": "⚓", "story:babka": "🌿", "story:dievca": "🎵",
    "teacher:first": "🎓",
    "art:crest": "🎨",
    "lab:first": "🔬",
  });

  const COPY = {
    sk: {
      title: "Mestská kronika",
      mapTitle: "Kníhkupectvo · Kronika",
      openBtn: "Otvoriť Kroniku mesta",
      bannerSub: "Míľniky: {m} · Pokorené: {c} · Kartičky: {k}",
      close: "Zavrieť",
      back: "Späť do mesta",
      tabTimeline: "Časová os",
      tabConquered: "Už to viem",
      tabKnowledge: "Kniha vedomostí",
      statHouses: "Domy",
      statStars: "Hviezdy",
      statFixes: "Opravy",
      statBadges: "Odznaky",
      timelineIntro: "Príbeh toho, ako tvoje mestečko rástlo od prvého domu až po veľké projekty.",
      timelineEmpty: "Postav ďalšiu budovu alebo dokonči príbeh obyvateľa a pribudne sem prvý záznam.",
      legacyTag: "Z histórie mesta",
      storyPlayBtn: "▶ Prehrať melódiu",
      storyStopBtn: "⏹ Zastaviť",
      storyEditBtn: "✏ Upraviť",
      storyAddEndingBtn: "🎵 Pridať vlastný záver",
      storyMelodyNote: "Melódia príbehu:",
      storyBakerSignNote: "Pekárova výveska: {motif}",
      storyBakerAddBtn: "🥖 Vytvoriť pekárovu vývesku",
      storyBabkaNote: "Babkin pokus: {herb} · {mix}",
      storyBabkaAddBtn: "🌿 Pridať bylinkový pokus",
      storyKapitanNote: "Kapitánov záznam: {moon} · {planet}",
      storyKapitanAddBtn: "⚓ Zapísať nočný kurz",
      storyLabLocked: "Postav dom 09 (Veža s kupolou) a vyskúšaj to.",
      festMilestoneDesc: "Oslávil si plážovú slávnosť a zvládol slávnostnú výzvu.",
      conqueredIntro: "Ťažké otázky, ktoré si najskôr pomýlil a potom sám správne pokoril.",
      conqueredFixesNote: "Spolu opravených ťažkých otázok: {n}. Nové opravy sa sem ukladajú aj s vysvetlením.",
      conqueredEmpty: "Zatiaľ tu nie je žiadna opravená otázka. Keď sa k ťažkej otázke vrátiš a správne ju vyriešiš, pribudne sem!",
      knowledgeIntro: "Prelistuj si svoje zvládnuté kartičky s vysvetleniami podľa predmetu.",
      knowledgeEmpty: "Vyrieš ďalšiu otázku v meste a objaví sa tu tvoja prvá vedomostná kartička.",
      filterAll: "Všetky",
      quizToggleOn: "Zakryť a skúsiť si odpoveď",
      quizToggleOff: "Zobraziť všetky odpovede",
      quizHint: "Cvičné kartičky · bez mincí a bez pokuty",
      revealBtn: "Ukázať odpoveď",
      hideBtn: "Skryť odpoveď",
      answerLabel: "Odpoveď",
      whyLabel: "Prečo",
      upgTitle: "{name} · L{lv}",
      upgDesc: "Budova alebo štvrť vyrástla na úroveň {lv}.",
      subjects: {
        matematika: "Matematika",
        slovencina: "Slovenčina",
        anglictina: "Angličtina",
        prirodoveda: "Prírodoveda",
        fyzika: "Fyzika",
        chemia: "Chémia",
        logika: "Logika",
      },
      places: {
        sever: "Severná štvrť",
        juhozapad: "Juhozápadná štvrť",
        juhovychod: "Juhovýchodná štvrť",
        F1: "Prvá továreň",
        F2: "Druhá továreň",
        F3: "Tretia továreň",
        F4: "Štvrtá továreň",
        STD: "Štadión",
        GAR: "Garáž",
        TR: "Pretekárska dráha",
      },
      milestones: {
        "06": ["Prvý domov · Môj dom", "Postavil si svoj prvý domček na ostrove."],
        "01": ["Kníhkupectvo otvorené", "Prvá budova v meste — Kronika teraz uchováva tvoje úspechy."],
        "04": ["Veža so zvonicou", "Zvony zvonice sa ozývajú nad celým severným námestím."],
        "10": ["Desiaty dom v meste", "Štvrť ožíva a do mestečka prichádzajú noví susedia."],
        "20": ["Dvadsiaty dom v meste", "Z malého ostrova sa stáva rušné a útulné mestečko."],
        "30": ["Tridsiaty dom v meste", "Všetky obytné domy v meste už hrdo stoja!"],
        F1: ["Prvá továreň", "Mestečko rozbehlo prvú dielňu a výrobu."],
        F2: ["Druhá továreň", "Tvoja priemyselná časť mesta sa ďalej rozrástla."],
        F3: ["Tretia továreň", "Ďalšia dielňa pomáha zveľaďovať ostrov."],
        F4: ["Štvrtá továreň", "Všetky štyri továrne pracujú naplno."],
        STD: ["Štadión stojí", "Mesto má vlastné ihrisko pre veľké zápasy."],
        GAR: ["Garáž otvorená", "V garáži čaká tvoje prvé vlastné auto."],
        TR: ["Pretekárska dráha", "Rýchla okruhová dráha je pripravená na preteky."],
        P1: ["Prvý park", "Zeleň priniesla do mesta tieň a spev vtákov."],
        P2: ["Druhý park", "Ďalšie stromy a lavičky spríjemnili prechádzky."],
        P3: ["Tretí park", "Ostrov dýcha sviežou zeleňou."],
        "land:breh": ["Priemyselný breh", "Rozšírené pobrežie pre továrne je hotové (12/12)."],
        "land:pristav": ["Prístav", "Nové mólo a maják otvárajú cestu na more (12/12)."],
        "land:okruh": ["Testovací okruh", "Nový skúšobný okruh pre autá je dokončený (12/12)."],
        "land:trening": ["Tréningové centrum", "Športovci majú moderné ihrisko na tréning (12/12)."],
        "story:pekar": ["Pekárov príbeh", "Pomohol si pekárovi pripraviť slávnostné pečivo."],
        "story:kapitan": ["Kapitánova plavba", "Pomohol si kapitánovi nachystať loď na cestu."],
        "story:babka": ["Babkina záhrada", "Pomohol si babke nazbierať voňavé bylinky."],
        "story:dievca": ["Stratené tóny", "Pomohol si dievčaťu nájsť noty pre Hudobnú školu."],
        "teacher:first": ["Malý učiteľ", "Prvýkrát si vyskúšal rodiča alebo súrodenca zo svojich kartičiek."],
        "art:crest": ["Mestský umelec", "Vytvoril si vlastný mestský erb a vyvesil vlajku mesta."],
        "lab:first": ["Mladý vedec", "Zaznamenal si svoj prvý objav vo Vedeckom laboratóriu (dom 09)."],
      },
    },
    en: {
      title: "Town Chronicle",
      mapTitle: "Bookshop · Chronicle",
      openBtn: "Open Town Chronicle",
      bannerSub: "Milestones: {m} · Mastered: {c} · Cards: {k}",
      close: "Close",
      back: "Back to town",
      tabTimeline: "Timeline",
      tabConquered: "Mastered",
      tabKnowledge: "Knowledge book",
      statHouses: "Houses",
      statStars: "Stars",
      statFixes: "Fixes",
      statBadges: "Badges",
      timelineIntro: "The story of how your island town grew from its very first house.",
      timelineEmpty: "Build another landmark or finish a resident story to add your first entry.",
      legacyTag: "Town history",
      storyPlayBtn: "▶ Play melody",
      storyStopBtn: "⏹ Stop",
      storyEditBtn: "✏ Edit",
      storyAddEndingBtn: "🎵 Add your ending",
      storyMelodyNote: "Story melody:",
      storyBakerSignNote: "Baker's sign: {motif}",
      storyBakerAddBtn: "🥖 Craft baker's sign",
      storyBabkaNote: "Grandma's note: {herb} · {mix}",
      storyBabkaAddBtn: "🌿 Add herb experiment",
      storyKapitanNote: "Captain's log: {moon} · {planet}",
      storyKapitanAddBtn: "⚓ Plot night course",
      storyLabLocked: "Build house 09 (Domed Tower) to try this.",
      festMilestoneDesc: "You celebrated the beach festival and completed the festive challenge.",
      conqueredIntro: "Tricky questions you missed once and later solved on your own.",
      conqueredFixesNote: "Total tricky questions fixed: {n}. New fixes appear here with explanations.",
      conqueredEmpty: "No conquered questions yet. Return to a tricky question and solve it to save it here!",
      knowledgeIntro: "Browse your mastered knowledge cards and explanations by subject.",
      knowledgeEmpty: "Answer a question in town to add your first knowledge card.",
      filterAll: "All",
      quizToggleOn: "Hide & try answering",
      quizToggleOff: "Show all answers",
      quizHint: "Practice cards · no coins, no penalty",
      revealBtn: "Show answer",
      hideBtn: "Hide answer",
      answerLabel: "Answer",
      whyLabel: "Why",
      upgTitle: "{name} · L{lv}",
      upgDesc: "This building or district reached level {lv}.",
      subjects: {
        matematika: "Mathematics",
        slovencina: "English",
        anglictina: "English vocabulary",
        prirodoveda: "Science",
        fyzika: "Physics",
        chemia: "Chemistry",
        logika: "Logic",
      },
      places: {
        sever: "North district",
        juhozapad: "Southwest district",
        juhovychod: "Southeast district",
        F1: "First factory",
        F2: "Second factory",
        F3: "Third factory",
        F4: "Fourth factory",
        STD: "Stadium",
        GAR: "Garage",
        TR: "Race track",
      },
      milestones: {
        "06": ["First home · My house", "You built your very first house on the island."],
        "01": ["Bookshop opened", "The town's first building — the Chronicle keeps your story."],
        "04": ["Bell tower", "The tower bells ring warmly across the north square."],
        "10": ["Tenth house built", "The neighbourhood is lively and welcoming new friends."],
        "20": ["Twentieth house built", "Your small island is turning into a cosy town."],
        "30": ["Thirtieth house built", "All thirty town houses now stand proudly!"],
        F1: ["First factory", "Your town opened its first busy workshop."],
        F2: ["Second factory", "The industrial corner of the island expanded."],
        F3: ["Third factory", "Another workshop helps your town flourish."],
        F4: ["Fourth factory", "All four workshops are running smoothly."],
        STD: ["Stadium built", "The town now has its own arena for big matches."],
        GAR: ["Garage opened", "Your very first car awaits inside the garage."],
        TR: ["Race track", "The winding circuit is ready for friendly races."],
        P1: ["First park", "Trees brought cool shade and birdsong to town."],
        P2: ["Second park", "More greenery and benches line the paths."],
        P3: ["Third park", "The island feels bright and full of nature."],
        "land:breh": ["Industrial shore", "The expanded factory shore is complete (12/12)."],
        "land:pristav": ["Harbour", "The new pier and lighthouse open the sea (12/12)."],
        "land:okruh": ["Test circuit", "The proving circuit for cars is complete (12/12)."],
        "land:trening": ["Training centre", "Athletes now have a modern training ground (12/12)."],
        "story:pekar": ["Baker's story", "You helped the baker finish festive bread."],
        "story:kapitan": ["Captain's voyage", "You helped the captain prepare the ship."],
        "story:babka": ["Grandma's garden", "You helped Grandma gather fragrant herbs."],
        "story:dievca": ["Lost notes", "You helped the girl find notes for the Music School."],
        "teacher:first": ["Little Teacher", "You quizzed a parent or sibling using your own cards for the first time."],
        "art:crest": ["Town Artist", "You designed your own town crest and raised the town flag."],
        "lab:first": ["Young Scientist", "You recorded your first discovery in the Science Lab (house 09)."],
      },
    },
    de: {
      title: "Stadtchronik",
      mapTitle: "Buchhandlung · Chronik",
      openBtn: "Stadtchronik öffnen",
      bannerSub: "Meilensteine: {m} · Gemeistert: {c} · Karten: {k}",
      close: "Schließen",
      back: "Zurück in die Stadt",
      tabTimeline: "Zeitachse",
      tabConquered: "Kann ich schon",
      tabKnowledge: "Wissensbuch",
      statHouses: "Häuser",
      statStars: "Sterne",
      statFixes: "Korrekturen",
      statBadges: "Abzeichen",
      timelineIntro: "Die Geschichte deiner Inselstadt — vom ersten Haus bis zu großen Projekten.",
      timelineEmpty: "Baue ein weiteres Gebäude oder hilf einem Bewohner für den ersten Eintrag.",
      legacyTag: "Stadtgeschichte",
      storyPlayBtn: "▶ Melodie abspielen",
      storyStopBtn: "⏹ Stopp",
      storyEditBtn: "✏ Bearbeiten",
      storyAddEndingBtn: "🎵 Eigenes Ende ergänzen",
      storyMelodyNote: "Geschichtenmelodie:",
      storyBakerSignNote: "Bäckerschild: {motif}",
      storyBakerAddBtn: "🥖 Bäckerschild gestalten",
      storyBabkaNote: "Omas Versuch: {herb} · {mix}",
      storyBabkaAddBtn: "🌿 Kräuterversuch hinzufügen",
      storyKapitanNote: "Kurs des Kapitäns: {moon} · {planet}",
      storyKapitanAddBtn: "⚓ Nachtkurs eintragen",
      storyLabLocked: "Baue Haus 09 (Kuppelturm), um das auszuprobieren.",
      festMilestoneDesc: "Du hast das Strandfest gefeiert und die Fest-Herausforderung geschafft.",
      conqueredIntro: "Knifflige Fragen, die du zuerst verfehlt und später selbst gelöst hast.",
      conqueredFixesNote: "Insgesamt gemeisterte Fragen: {n}. Neue Erfolge werden hier mit Erklärung gespeichert.",
      conqueredEmpty: "Noch keine gemeisterte Frage. Löse eine knifflige Rückkehr-Frage, damit sie hier erscheint!",
      knowledgeIntro: "Blättere durch deine gemeisterten Wissenskarten nach Fach.",
      knowledgeEmpty: "Beantworte eine Frage in der Stadt für deine erste Wissenskarte.",
      filterAll: "Alle",
      quizToggleOn: "Verdecken und selbst testen",
      quizToggleOff: "Alle Antworten zeigen",
      quizHint: "Übungskarten · ohne Münzen und ohne Abzug",
      revealBtn: "Antwort zeigen",
      hideBtn: "Antwort verdecken",
      answerLabel: "Antwort",
      whyLabel: "Warum",
      upgTitle: "{name} · L{lv}",
      upgDesc: "Dieses Gebäude oder Viertel erreichte Stufe {lv}.",
      subjects: {
        matematika: "Mathematik",
        slovencina: "Deutsch",
        anglictina: "Englisch-Wortschatz",
        prirodoveda: "Sachkunde",
        fyzika: "Physik",
        chemia: "Chemie",
        logika: "Logik",
      },
      places: {
        sever: "Nordviertel",
        juhozapad: "Südwestviertel",
        juhovychod: "Südostviertel",
        F1: "Erste Fabrik",
        F2: "Zweite Fabrik",
        F3: "Dritte Fabrik",
        F4: "Vierte Fabrik",
        STD: "Stadion",
        GAR: "Garage",
        TR: "Rennstrecke",
      },
      milestones: {
        "06": ["Erstes Zuhause · Mein Haus", "Du hast dein erstes Haus auf der Insel gebaut."],
        "01": ["Buchhandlung eröffnet", "Das erste Gebäude — die Chronik bewahrt deine Erfolge."],
        "04": ["Glockenturm", "Die Glocken klingen warm über den Nordplatz."],
        "10": ["Zehntes Haus", "Das Viertel wird lebendig und gewinnt neue Nachbarn."],
        "20": ["Zwanzigstes Haus", "Deine Insel wird zur gemütlichen Stadt."],
        "30": ["Dreißigstes Haus", "Alle dreißig Wohnhäuser stehen stolz!"],
        F1: ["Erste Fabrik", "Die erste Werkstatt der Stadt wurde eröffnet."],
        F2: ["Zweite Fabrik", "Der Werkbereich am Ufer ist gewachsen."],
        F3: ["Dritte Fabrik", "Eine weitere Werkstatt hilft der Stadt."],
        F4: ["Vierte Fabrik", "Alle vier Fabriken laufen rund."],
        STD: ["Stadion gebaut", "Die Stadt hat ein eigenes Stadion für große Spiele."],
        GAR: ["Garage eröffnet", "Dein erstes Auto wartet in der Garage."],
        TR: ["Rennstrecke", "Die Strecke ist bereit für freundliche Rennen."],
        P1: ["Erster Park", "Bäume schenken Schatten und Vogelgesang."],
        P2: ["Zweiter Park", "Weitere Bänke und Grünflächen laden zum Spaziergang ein."],
        P3: ["Dritter Park", "Die Insel grünt und blüht."],
        "land:breh": ["Industrieufer", "Das ausgebaute Ufer ist fertig (12/12)."],
        "land:pristav": ["Hafen", "Neuer Steg und Leuchtturm öffnen das Meer (12/12)."],
        "land:okruh": ["Teststrecke", "Die Teststrecke für Autos ist fertig (12/12)."],
        "land:trening": ["Trainingszentrum", "Sportler haben einen modernen Platz (12/12)."],
        "story:pekar": ["Geschichte des Bäckers", "Du hast dem Bäcker beim Festgebäck geholfen."],
        "story:kapitan": ["Reise des Kapitäns", "Du hast das Schiff für die Fahrt vorbereitet."],
        "story:babka": ["Omas Kräutergarten", "Du hast Oma bei den duftenden Kräutern geholfen."],
        "story:dievca": ["Verlorene Töne", "Du hast die Noten für die Musikschule gefunden."],
        "teacher:first": ["Kleine Lehrkraft", "Du hast zum ersten Mal Eltern oder Geschwister mit deinen Karten geprüft."],
        "art:crest": ["Stadtkünstler", "Du hast dein eigenes Stadtwappen entworfen und gehisst."],
        "lab:first": ["Junger Forscher", "Du hast deine erste Entdeckung im Forschungslabor (Haus 09) gemacht."],
      },
    },
    ru: {
      title: "Городская хроника",
      mapTitle: "Книжный магазин · Хроника",
      openBtn: "Открыть хронику города",
      bannerSub: "Вехи: {m} · Покорено: {c} · Карточки: {k}",
      close: "Закрыть",
      back: "Назад в город",
      tabTimeline: "История",
      tabConquered: "Уже знаю",
      tabKnowledge: "Книга знаний",
      statHouses: "Дома",
      statStars: "Звёзды",
      statFixes: "Исправления",
      statBadges: "Значки",
      timelineIntro: "История того, как рос твой городок с самого первого дома.",
      timelineEmpty: "Построй ещё одно здание или закончи историю жителя для первой записи.",
      legacyTag: "Из истории города",
      storyPlayBtn: "▶ Сыграть мелодию",
      storyStopBtn: "⏹ Стоп",
      storyEditBtn: "✏ Изменить",
      storyAddEndingBtn: "🎵 Добавить свой финал",
      storyMelodyNote: "Мелодия истории:",
      storyBakerSignNote: "Вывеска пекаря: {motif}",
      storyBakerAddBtn: "🥖 Сделать вывеску пекаря",
      storyBabkaNote: "Опыт бабушки: {herb} · {mix}",
      storyBabkaAddBtn: "🌿 Добавить травяной опыт",
      storyKapitanNote: "Курс капитана: {moon} · {planet}",
      storyKapitanAddBtn: "⚓ Записать ночной курс",
      storyLabLocked: "Построй дом 09 (Башню с куполом), чтобы попробовать.",
      festMilestoneDesc: "Ты отметил праздник на пляже и прошёл праздничный квиз.",
      conqueredIntro: "Трудные вопросы, в которых ты сначала ошибся, а потом сам справился.",
      conqueredFixesNote: "Всего исправлено трудных вопросов: {n}. Новые победы сохраняются здесь с объяснением.",
      conqueredEmpty: "Пока нет покорённых вопросов. Вернись к трудному вопросу и реши его правильно!",
      knowledgeIntro: "Листай свои карточки знаний с объяснениями по предметам.",
      knowledgeEmpty: "Ответь на вопрос в городе, чтобы здесь появилась первая карточка.",
      filterAll: "Все",
      quizToggleOn: "Скрыть и проверить себя",
      quizToggleOff: "Показать все ответы",
      quizHint: "Карточки для тренировки · без монет и без штрафа",
      revealBtn: "Показать ответ",
      hideBtn: "Скрыть ответ",
      answerLabel: "Ответ",
      whyLabel: "Почему",
      upgTitle: "{name} · L{lv}",
      upgDesc: "Здание или район выросли до уровня {lv}.",
      subjects: {
        matematika: "Математика",
        slovencina: "Русский язык",
        anglictina: "Английские слова",
        prirodoveda: "Природоведение",
        fyzika: "Физика",
        chemia: "Химия",
        logika: "Логика",
      },
      places: {
        sever: "Северный район",
        juhozapad: "Юго-западный район",
        juhovychod: "Юго-восточный район",
        F1: "Первая фабрика",
        F2: "Вторая фабрика",
        F3: "Третья фабрика",
        F4: "Четвёртая фабрика",
        STD: "Стадион",
        GAR: "Гараж",
        TR: "Гоночная трасса",
      },
      milestones: {
        "06": ["Первый дом · Мой дом", "Ты построил свой первый дом на острове."],
        "01": ["Книжный магазин открыт", "Первое здание — хроника бережно хранит твои успехи."],
        "04": ["Колокольня", "Звон колоколов слышен над всей северной площадью."],
        "10": ["Десятый дом", "Район оживает и встречает новых соседей."],
        "20": ["Двадцатый дом", "Остров превращается в уютный городок."],
        "30": ["Тридцатый дом", "Все тридцать жилых домов уже построены!"],
        F1: ["Первая фабрика", "В городе открылась первая мастерская."],
        F2: ["Вторая фабрика", "Производственный берег вырос."],
        F3: ["Третья фабрика", "Ещё одна мастерская помогает городу."],
        F4: ["Четвёртая фабрика", "Все четыре фабрики работают полным ходом."],
        STD: ["Стадион построен", "У города есть собственная арена для матчей."],
        GAR: ["Гараж открыт", "В гараже ждёт твоя первая машина."],
        TR: ["Гоночная трасса", "Трасса готова к дружеским заездам."],
        P1: ["Первый парк", "Деревья принесли тень и пение птиц."],
        P2: ["Второй парк", "Больше зелени и скамеек для прогулок."],
        P3: ["Третий парк", "Весь остров утопает в зелени."],
        "land:breh": ["Промышленный берег", "Берег для фабрик полностью готов (12/12)."],
        "land:pristav": ["Порт", "Новый причал и маяк открывают путь в море (12/12)."],
        "land:okruh": ["Тестовый трек", "Трек для испытания машин готов (12/12)."],
        "land:trening": ["Тренировочный центр", "Спортсмены получили современную площадку (12/12)."],
        "story:pekar": ["История пекаря", "Ты помог пекарю приготовить праздничную выпечку."],
        "story:kapitan": ["Плавание капитана", "Ты помог капитану подготовить корабль."],
        "story:babka": ["Сад бабушки", "Ты помог бабушке собрать душистые травы."],
        "story:dievca": ["Потерянные ноты", "Ты нашёл ноты для музыкальной школы."],
        "teacher:first": ["Юный учитель", "Ты впервые проверил родителей или брата/сестру по своим карточкам."],
        "art:crest": ["Художник города", "Ты создал герб города и поднял его флаг."],
        "lab:first": ["Юный учёный", "Ты записал своё первое открытие в Научной лаборатории (дом 09)."],
      },
    },
    "zh-Hans": {
      title: "小镇编年史",
      mapTitle: "书店 · 编年史",
      openBtn: "打开小镇编年史",
      bannerSub: "里程碑：{m} · 攻克：{c} · 知识卡：{k}",
      close: "关闭",
      back: "返回小镇",
      tabTimeline: "大事记",
      tabConquered: "我学会了",
      tabKnowledge: "知识手册",
      statHouses: "房屋",
      statStars: "星星",
      statFixes: "订正",
      statBadges: "徽章",
      timelineIntro: "记录你的小岛从第一座房子一步步长大的故事。",
      timelineEmpty: "再建一座建筑或完成居民故事，这里就会出现第一条记录。",
      legacyTag: "小镇历史",
      storyPlayBtn: "▶ 播放旋律",
      storyStopBtn: "⏹ 停止",
      storyEditBtn: "✏ 修改",
      storyAddEndingBtn: "🎵 添加结尾旋律",
      storyMelodyNote: "故事旋律：",
      storyBakerSignNote: "面包师招牌：{motif}",
      storyBakerAddBtn: "🥖 制作面包师招牌",
      storyBabkaNote: "奶奶的实验：{herb} · {mix}",
      storyBabkaAddBtn: "🌿 添加香草实验",
      storyKapitanNote: "船长记录：{moon} · {planet}",
      storyKapitanAddBtn: "⚓ 记录夜间航线",
      storyLabLocked: "建好 09 号楼（圆顶塔）后即可体验。",
      festMilestoneDesc: "你参加了海滩庆典并完成了节日小挑战。",
      conqueredIntro: "这些难题你曾经答错，后来又靠自己成功答对了。",
      conqueredFixesNote: "累计订正难题：{n}。新的订正会连同解析一起保存在这里。",
      conqueredEmpty: "还没有已攻克的难题。下次答对曾做错的题目就会出现在这里！",
      knowledgeIntro: "按学科翻看你已掌握的知识卡片和解析。",
      knowledgeEmpty: "在小镇里答对一题，就会保存你的第一张知识卡。",
      filterAll: "全部",
      quizToggleOn: "遮住答案自测",
      quizToggleOff: "显示全部答案",
      quizHint: "练习卡片 · 不扣分也不计金币",
      revealBtn: "显示答案",
      hideBtn: "遮住答案",
      answerLabel: "答案",
      whyLabel: "解析",
      upgTitle: "{name} · L{lv}",
      upgDesc: "建筑或街区已升至 {lv} 级。",
      subjects: {
        matematika: "数学",
        slovencina: "中文",
        anglictina: "英语词汇",
        prirodoveda: "科学",
        fyzika: "物理",
        chemia: "化学",
        logika: "逻辑",
      },
      places: {
        sever: "北区",
        juhozapad: "西南区",
        juhovychod: "东南区",
        F1: "第一工厂",
        F2: "第二工厂",
        F3: "第三工厂",
        F4: "第四工厂",
        STD: "体育场",
        GAR: "车库",
        TR: "赛道",
      },
      milestones: {
        "06": ["第一个家 · 我的家", "你在小岛上建好了第一座房子。"],
        "01": ["书店开业", "小镇的第一座建筑，编年史开始记录你的成长。"],
        "04": ["钟楼", "温暖的钟声回荡在北广场上空。"],
        "10": ["第十座房子", "街区热闹起来，新邻居陆续搬入。"],
        "20": ["第二十座房子", "小岛正变成温馨繁荣的小镇。"],
        "30": ["第三十座房子", "小镇的全部三十座住宅已建成！"],
        F1: ["第一工厂", "小镇的第一座工坊开张了。"],
        F2: ["第二工厂", "海边的工坊区继续扩展。"],
        F3: ["第三工厂", "又一座工坊助力小镇成长。"],
        F4: ["第四工厂", "四座工坊全部顺利运转。"],
        STD: ["体育场落成", "小镇拥有了自己的比赛场地。"],
        GAR: ["车库启用", "你的第一辆小车正在车库里等你。"],
        TR: ["赛车场", "赛道已准备好迎接友谊赛。"],
        P1: ["第一座公园", "大树带来清凉树荫和鸟鸣。"],
        P2: ["第二座公园", "更多绿意和长椅点缀步道。"],
        P3: ["第三座公园", "小岛处处生机盎然。"],
        "land:breh": ["工业海岸", "扩展后的工坊海岸已完成（12/12）。"],
        "land:pristav": ["港口", "新码头和灯塔通向大海（12/12）。"],
        "land:okruh": ["测试赛道", "汽车测试环道已建成（12/12）。"],
        "land:trening": ["训练中心", "运动员有了现代化的训练场（12/12）。"],
        "story:pekar": ["面包师的故事", "你帮面包师做好了节日面包。"],
        "story:kapitan": ["船长的航行", "你帮船长准备好了远航货船。"],
        "story:babka": ["奶奶的香草园", "你帮奶奶收集了清香的草药。"],
        "story:dievca": ["遗失的音符", "你帮女孩找回了音乐学校的音符。"],
        "teacher:first": ["小老师", "你第一次用自己的卡片考了家人或朋友。"],
        "art:crest": ["小镇画家", "你设计了专属的小镇徽章并升起了旗帜。"],
        "lab:first": ["小小科学家", "你在科学实验室（09号楼）记录了第一个发现。"],
      },
    },
    ja: {
      title: "まちの年代記",
      mapTitle: "本屋 · 年代記",
      openBtn: "まちの年代記をひらく",
      bannerSub: "きろく: {m} · こくふく: {c} · カード: {k}",
      close: "とじる",
      back: "まちにもどる",
      tabTimeline: "れきし",
      tabConquered: "できたよ",
      tabKnowledge: "ちしき帳",
      statHouses: "いえ",
      statStars: "ほし",
      statFixes: "なおした",
      statBadges: "バッジ",
      timelineIntro: "さいしょの家から町が大きくなるまでのきろくです。",
      timelineEmpty: "たてものを建てるか、住人のお話をクリアするとさいしょの記録がふえます。",
      legacyTag: "これまでの記録",
      storyPlayBtn: "▶ メロディをきく",
      storyStopBtn: "⏹ とめる",
      storyEditBtn: "✏ かえる",
      storyAddEndingBtn: "🎵 じぶんのしめを足す",
      storyMelodyNote: "ものがたりのメロディ：",
      storyBakerSignNote: "パン屋の看板：{motif}",
      storyBakerAddBtn: "🥖 パン屋の看板を作る",
      storyBabkaNote: "おばあちゃんの実験：{herb} · {mix}",
      storyBabkaAddBtn: "🌿 ハーブ実験をのこす",
      storyKapitanNote: "船長の記録：{moon} · {planet}",
      storyKapitanAddBtn: "⚓ 夜の航路をのこす",
      storyLabLocked: "試すには09番の家（ドームの塔）を建ててね。",
      festMilestoneDesc: "砂浜のおまつりを楽しんでチャレンジを達成しました。",
      conqueredIntro: "いちどまちがえても、あとでじぶんの力でとけた問題です。",
      conqueredFixesNote: "これまでになおした問題: {n}。新しいきろくはかいせつ付きでのります。",
      conqueredEmpty: "まだありません。むずかしい問題に再チャレンジしてとけるとここにふえます！",
      knowledgeIntro: "教科ごとに、とけた問題カードとかいせつをみかえせます。",
      knowledgeEmpty: "町で問題にせいかいすると、さいしょのカードがここに入ります。",
      filterAll: "すべて",
      quizToggleOn: "こたえをかくしてれんしゅう",
      quizToggleOff: "ぜんぶのこたえをみる",
      quizHint: "れんしゅう用カード · コインや減点なし",
      revealBtn: "こたえをみる",
      hideBtn: "かくす",
      answerLabel: "こたえ",
      whyLabel: "りゆう",
      upgTitle: "{name} · L{lv}",
      upgDesc: "たてものや地区がレベル {lv} になりました。",
      subjects: {
        matematika: "算数・数学",
        slovencina: "日本語",
        anglictina: "えいごのことば",
        prirodoveda: "理科",
        fyzika: "物理",
        chemia: "化学",
        logika: "ろんり",
      },
      places: {
        sever: "北の地区",
        juhozapad: "南西の地区",
        juhovychod: "南東の地区",
        F1: "だい1こうじょう",
        F2: "だい2こうじょう",
        F3: "だい3こうじょう",
        F4: "だい4こうじょう",
        STD: "スタジアム",
        GAR: "ガレージ",
        TR: "サーキット",
      },
      milestones: {
        "06": ["はじめての家", "しまにさいしょのマイホームを建てました。"],
        "01": ["本屋オープン", "町でさいしょのたてもの。年代記がきろくをはじめます。"],
        "04": ["かねのとう", "北の広場にかねの音色がひびきます。"],
        "10": ["10けん目の家", "まちがにぎやかになってきました。"],
        "20": ["20けん目の家", "しまがたのしい町にそだっています。"],
        "30": ["30けん目の家", "30けんすべての家がそろいました！"],
        F1: ["だい1こうじょう", "さいしょの工房がうごきだしました。"],
        F2: ["だい2こうじょう", "海辺のこうじょうが広がりました。"],
        F3: ["だい3こうじょう", "あたらしい工房が町をささえます。"],
        F4: ["だい4こうじょう", "4つのこうじょうが元気にかどう中。"],
        STD: ["スタジアムかんせい", "大きな試合のためのスタジアムができました。"],
        GAR: ["ガレージオープン", "はじめてのクルマがガレージで待っています。"],
        TR: ["レースコース", "たのしいレースのコースができました。"],
        P1: ["1つ目の公園", "木かげと小鳥のこえがふえました。"],
        P2: ["2つ目の公園", "ベンチとみどりでさんぽがたのしいです。"],
        P3: ["3つ目の公園", "しま中がしぜんでいっぱいです。"],
        "land:breh": ["こうぎょうの海辺", "こうじょうの海辺がかんせい（12/12）。"],
        "land:pristav": ["みなと", "さんばしと灯台が海をひらきます（12/12）。"],
        "land:okruh": ["テストコース", "クルマのテストコースがかんせい（12/12）。"],
        "land:trening": ["トレーニング広場", "あたらしい練習場ができました（12/12）。"],
        "story:pekar": ["パンやさんのお話", "お祝いのパンづくりを手つだいました。"],
        "story:kapitan": ["せんちょうの航海", "ふねの準備を手つだいました。"],
        "story:babka": ["おばあちゃんの庭", "ハーブあつめを手つだいました。"],
        "story:dievca": ["きえた音符", "音楽学校の音符をみつけました。"],
        "teacher:first": ["ちいさな先生", "はじめて自分のカードでおうちの人にクイズを出しました。"],
        "art:crest": ["町の芸術家", "じぶんのエンブレムを作って旗をかかげました。"],
        "lab:first": ["わかい科学者", "かがく研究室（09番の家）で初めての発見を記録しました。"],
      },
    },
    hi: {
      title: "नगर कथा",
      mapTitle: "पुस्तक दुकान · नगर कथा",
      openBtn: "नगर कथा खोलें",
      bannerSub: "पड़ाव: {m} · जीते प्रश्न: {c} · कार्ड: {k}",
      close: "बंद करें",
      back: "नगर लौटें",
      tabTimeline: "समय-रेखा",
      tabConquered: "सीख लिया",
      tabKnowledge: "ज्ञान पुस्तक",
      statHouses: "घर",
      statStars: "तारे",
      statFixes: "सुधार",
      statBadges: "बैज",
      timelineIntro: "पहले घर से लेकर बड़े निर्माणों तक तुम्हारे नगर की पूरी कहानी।",
      timelineEmpty: "पहली झलक पाने के लिए एक और इमारत बनाओ या किसी निवासी की मदद करो।",
      legacyTag: "नगर के इतिहास से",
      storyPlayBtn: "▶ धुन सुनें",
      storyStopBtn: "⏹ रोकें",
      storyEditBtn: "✏ बदलें",
      storyAddEndingBtn: "🎵 अपना अंत जोड़ें",
      storyMelodyNote: "कहानी की धुन:",
      storyBakerSignNote: "नानबाई का चिह्न: {motif}",
      storyBakerAddBtn: "🥖 नानबाई का चिह्न बनाएँ",
      storyBabkaNote: "दादी का प्रयोग: {herb} · {mix}",
      storyBabkaAddBtn: "🌿 जड़ी-बूटी प्रयोग जोड़ें",
      storyKapitanNote: "कप्तान का लॉग: {moon} · {planet}",
      storyKapitanAddBtn: "⚓ रात्रि मार्ग दर्ज करें",
      storyLabLocked: "इसे आज़माने के लिए घर 09 (गुंबद वाली मीनार) बनाएँ।",
      festMilestoneDesc: "तुमने तट उत्सव मनाया और उत्सव चुनौती पूरी की।",
      conqueredIntro: "वे कठिन प्रश्न जो पहले गलत हुए थे और बाद में तुमने खुद सही हल कर लिए।",
      conqueredFixesNote: "कुल सुधारे गए कठिन प्रश्न: {n}। नए सुधार अब व्याख्या के साथ यहाँ दिखेंगे।",
      conqueredEmpty: "अभी कोई जीता हुआ कठिन प्रश्न नहीं है। कठिन प्रश्न सही हल करते ही यहाँ जुड़ जाएगा!",
      knowledgeIntro: "विषय के अनुसार अपने सीखे हुए ज्ञान कार्ड और उनकी व्याख्याएँ देखो।",
      knowledgeEmpty: "नगर में एक प्रश्न सही हल करो और तुम्हारा पहला ज्ञान कार्ड यहाँ जुड़ जाएगा।",
      filterAll: "सभी",
      quizToggleOn: "उत्तर छिपाकर अभ्यास करो",
      quizToggleOff: "सभी उत्तर दिखाओ",
      quizHint: "अभ्यास कार्ड · बिना सिक्के और बिना दंड",
      revealBtn: "उत्तर दिखाओ",
      hideBtn: "उत्तर छिपाओ",
      answerLabel: "उत्तर",
      whyLabel: "क्यों",
      upgTitle: "{name} · L{lv}",
      upgDesc: "यह इमारत या इलाका स्तर {lv} पर पहुँच गया।",
      subjects: {
        matematika: "गणित",
        slovencina: "हिन्दी",
        anglictina: "अंग्रेज़ी शब्दावली",
        prirodoveda: "विज्ञान",
        fyzika: "भौतिकी",
        chemia: "रसायन",
        logika: "तर्क",
      },
      places: {
        sever: "उत्तरी क्षेत्र",
        juhozapad: "दक्षिण-पश्चिम क्षेत्र",
        juhovychod: "दक्षिण-पूर्व क्षेत्र",
        F1: "पहला कारखाना",
        F2: "दूसरा कारखाना",
        F3: "तीसरा कारखाना",
        F4: "चौथा कारखाना",
        STD: "स्टेडियम",
        GAR: "गैरेज",
        TR: "रेस ट्रैक",
      },
      milestones: {
        "06": ["पहला घर · मेरा घर", "तुमने द्वीप पर अपना पहला घर बनाया।"],
        "01": ["पुस्तक दुकान खुली", "नगर की पहली इमारत — नगर कथा अब तुम्हारी उपलब्धियाँ सँजोती है।"],
        "04": ["घंटाघर", "उत्तरी चौक में घंटियों की मीठी आवाज़ गूँजती है।"],
        "10": ["दसवाँ घर", "मोहल्ला अब नए पड़ोसियों से चहक उठा है।"],
        "20": ["बीसवाँ घर", "तुम्हारा द्वीप एक प्यारे नगर में बदल रहा है।"],
        "30": ["तीसवाँ घर", "सभी तीस घर अब शान से खड़े हैं!"],
        F1: ["पहला कारखाना", "नगर की पहली कार्यशाला शुरू हुई।"],
        F2: ["दूसरा कारखाना", "समुद्र तट का कार्य क्षेत्र और बढ़ा।"],
        F3: ["तीसरा कारखाना", "एक और कार्यशाला नगर की मदद कर रही है।"],
        F4: ["चौथा कारखाना", "चारों कारखाने पूरी तरह काम कर रहे हैं।"],
        STD: ["स्टेडियम तैयार", "अब बड़े खेलों के लिए अपना मैदान है।"],
        GAR: ["गैरेज खुला", "तुम्हारी पहली कार गैरेज में तैयार है।"],
        TR: ["रेस ट्रैक", "दोस्ताना दौड़ के लिए ट्रैक तैयार है।"],
        P1: ["पहला उद्यान", "पेड़ों ने ठंडी छाया और चिड़ियों की चहचहाहट दी।"],
        P2: ["दूसरा उद्यान", "टहलने के लिए और हरियाली व बेंच जुड़े।"],
        P3: ["तीसरा उद्यान", "पूरा द्वीप हरियाली से महक रहा है।"],
        "land:breh": ["औद्योगिक तट", "कारखानों का बढ़ा हुआ तट पूरा हुआ (12/12)।"],
        "land:pristav": ["बंदरगाह", "नया घाट और प्रकाशस्तंभ समुद्र की राह खोलते हैं (12/12)।"],
        "land:okruh": ["परीक्षण पथ", "कारों का परीक्षण पथ तैयार हो गया (12/12)।"],
        "land:trening": ["प्रशिक्षण केंद्र", "खिलाड़ियों के लिए नया अभ्यास मैदान बना (12/12)।"],
        "story:pekar": ["नानबाई की कहानी", "तुमने उत्सव की रोटी बनाने में मदद की।"],
        "story:kapitan": ["कप्तान की यात्रा", "तुमने जहाज़ को यात्रा के लिए तैयार किया।"],
        "story:babka": ["दादी का बगीचा", "तुमने खुशबूदार जड़ी-बूटियाँ जुटाने में मदद की।"],
        "story:dievca": ["खोए सुर", "तुमने संगीत विद्यालय के लिए सुर ढूँढ़ लिए।"],
        "teacher:first": ["नन्हा शिक्षक", "तुमने पहली बार अपने कार्ड से परिवार का क्विज़ लिया।"],
        "art:crest": ["नगर कलाकार", "तुमने अपना नगर चिह्न बनाया और झंडा फहराया।"],
        "lab:first": ["नन्हा वैज्ञानिक", "तुमने विज्ञान प्रयोगशाला (घर 09) में अपनी पहली खोज दर्ज की।"],
      },
    },
  };

  let readState = null;
  let activeDialog = null;

  function textFor(code) {
    return COPY[code] || COPY.en;
  }

  function mapTitle(code) {
    return textFor(code).mapTitle;
  }

  function today() {
    return typeof miestnyDatum === "function" ? miestnyDatum() : "";
  }

  function validDay(raw) {
    return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : "";
  }

  const NON_STANDALONE_WIDGET_RE = /(poskladaj\s+vetu|zoraď\s+slová|zoraď\s+vety|nájdi\s+chybu|ťukni\s+na\s+chybu|označ\s+chybu|rozdeľ\s+na\s+slabiky|put\s+the\s+words\s+in\s+(?:the\s+)?(?:right\s+)?order|arrange\s+the\s+words|tap\s+the\s+mistake|find\s+the\s+mistake|split\s+into\s+syllables|bring\s+die\s+wörter\s+in\s+die\s+richtige\s+reihenfolge|tippe\s+auf\s+den\s+fehler|finde\s+den\s+fehler|составь\s+предложение|сложи\s+предложение|расставь\s+слова|найди\s+ошибку|нажми\s+на\s+ошибку|把词语连成句子|把词连成句子|排列成句子|找出错别字|点出错误|言葉を並べ替え|文を並べ替え|まちがいをタップ|間違いを見つけて|शब्दों\s+को\s+सही\s+क्रम|गलती\s+पर\s+टैप|गलती\s+खोजो)/i;
  const NON_STANDALONE_VISUAL_RE = /(na\s+(?:obrázku|nákrese|schéme|diagrame|kresbe|ilustrácii)|podľa\s+(?:obrázku|nákresu|schémy|diagramu|kresby)|\b(?:in|on|from)\s+the\s+(?:picture|image|diagram|figure|drawing|illustration|sketch)\b|\bshown\s+(?:above|below|here)\b|auf\s+dem\s+(?:bild|diagramm|schema)|in\s+der\s+(?:abbildung|zeichnung|skizze)|на\s+(?:рисунке|картинке|схеме|диаграмме|чертеже)|по\s+(?:рисунку|картинке|схеме|диаграмме)|看图|下图|上图|如图所示|图中所示|(?:^|[^地])図を?見|(?:下の|上の)図|イラストを見|दिए\s*गए\s*(?:चित्र|आरेख)|इस\s*(?:चित्र|आरेख)\s*में|चित्र\s*(?:को\s*)?देखकर)/i;
  const _L = '(?:^|[\\s„“"\'()—–:,.!?])';
  const _R = '(?=$|[\\s“”"\'.,!?:;—–()])';
  const NON_STANDALONE_CHOICE_RE = new RegExp([
    _L + 'v\\s+ktorej\\s+(?:skupin|dvojic|trojic|vet|rad|riadk|možnost|odpoved)',
    _L + 'v\\s+ktorom\\s+(?:riadk|rade|slove\\s+z|príklade|zápise)',
    _L + '(?:na|z)\\s+ktorom\\s+lístku',
    _L + 'na\\s+ktorej\\s+kart(?:e|ičke)',
    _L + 'ktor[áéýí]\\s+(?:veta|slovo|slová|tvrdenie|možnosť|odpoveď|tvar|dvojica|trojica|príklad|ponúknut[áéýí]|zápis|skupin\\S*|rad|riadok|lístok|kart\\S*|fráz\\S*|popis|nepatr\\S*|tam\\s+patr\\S*|patria\\s+k\\s+sebe|sa\\s+hodí|je\\s+osamel\\S*\\s+lístok|sú\\s+(?:zoraden|napísan|správn)\\S*|je\\s+(?:správn|chybn|pravdiv|nepravdiv)\\S*|nie\\s+je\\s+správn\\S*|z\\s+(?:nich|týchto|ponuky|uvedených)|zo\\s+(?:slov|viet|možností|uvedených))',
    _L + 'ktor[áéýí]\\s+(?:kód|číslo|počet|výraz|dvojica|trojica|pravidlo)\\s+(?:vyhovuje|platí|sedí|z\\s+ponuky)',
    _L + 'z\\s+(?:ponuky|možností|týchto|uvedených)' + _R,
    _L + '(?:čo|kto|ktoré\\s+číslo|ktorý\\s+obrázok|ktorá\\s+karta)\\s+nepatrí',
    'nepatrí\\s+(?:do\\s+(?:skupin|radu|série)|medzi|sem)',
    _L + 'vyber\\s+(?:správn[úéý]|vhodn[úéý]|možnosť|odpoveď|tvrdenie|vetu|slovo|tvar|lístok|skupinu|jeden\\s+pás|neurčitý|privlastňovacie)',
    _L + 'označ\\s+(?:správn|vhodn|pravdiv|nepravdiv|chybn)',
    _L + 'čo\\s+z\\s+(?:toho|ponuky|nasledujúcich|uvedených)',
    _L + 'ktorý\\s+ponúknutý',
    _L + 'nájdi\\s+(?:správn|vhodn|pravdiv|nepravdiv|chybn)[úéýí]?\\s+(?:vet|slov|tvrden|možnosť|odpoveď)',
    '\\bin\\s+which\\s+(?:group|row|list|set|line|pair|card|sentence|phrase)\\b',
    '\\bwhich\\s+(?:sentence|word|words|other\\s+word|numbers|statement|option|answer|choice|form|pair|pairs|trio|group|row|set|line|lines|list|card|cards|item|items|spelling|description|phrase|one|of\\s+these|of\\s+the\\s+following|offered|given)\\b',
    '\\bwhich\\s+(?:code|number|value|amount|count|rule|expression)\\s+(?:fits|works|matches|could|applies)\\b',
    '\\b(?:from|of)\\s+the\\s+(?:choices|options|list|offered|given)\\b',
    '\\bwhich\\s+(?:one\\s+)?is\\s+(?:it|correct|incorrect|true|false|wrong|spelled|spelt|different|odd)\\b',
    '\\b(?:does\\s+not\\s+belong|odd\\s+one\\s+out)\\b',
    '\\bchoose\\s+(?:the\\s+)?(?:correct|right|best|suitable|true|false|sentence|word|option|answer|form|statement|group)\\b',
    '\\b(?:pick|select)\\s+the\\s+(?:correct|right|best|true|false|one\\s+strip|strip|card)\\b',
    _L + '(?:in|auf)\\s+welcher\\s+(?:gruppe|reihe|zeile|karte|aussage)',
    _L + 'welcher\\s+zettel',
    _L + 'welch(?:e|er|es)\\s+(?:satz|wort|wörter|zahlen|aussage|antwort|option|form|möglichkeit|gruppe|reihe|zeile|karte|karten|schreibweise|paar|kombination|weg|beschreibung|davon|aussagen|der\\s+folgenden|dieser)' + _R,
    _L + 'welche\\s+(?:anzahl|zahl|code|kombination|regel)\\s+(?:passt|gilt|stimmt|kann)',
    _L + 'aus\\s+(?:der\\s+auswahl|den\\s+(?:optionen|antworten|vorschlägen))',
    _L + 'welche[rs]?\\s+passt\\s*\\?',
    _L + 'welche\\s+ist\\s+(?:es|das|die\\s+zweite|richtig|falsch)\\s*\\?',
    'passt\\s+nicht(?:\\s+dazu)?|gehört\\s+nicht\\s+dazu',
    _L + 'wähle\\s+(?:die\\s+gruppe|(?:den|die|das)\\s+(?:richtig|passend|wahr|falsch))',
    _L + '(?:в|на)\\s+какой\\s+(?:группе|строке|паре|карточке|фразе|записи)',
    _L + 'на\\s+каком\\s+билете',
    _L + 'в\\s+каком\\s+(?:ряду|слове|предложении|примере)',
    _L + '(?:какое|какая|какой|какие)\\s+(?:предложение|слово|слова|утверждение|ответ|вариант|форма|пара|группа|карточка|фраза|запись|строка|написание|выражение|ряд|способ|это\\s+карточка|из\\s+этих|из\\s+предложенных|из\\s+следующих)',
    _L + '(?:из\\s+(?:предложенных|вариантов|этих)|какой\\s+код\\s+(?:подходит|верный)|какое\\s+число\\s+подходит)',
    'лишн(?:ее|ий|яя|ие)\\b',
    _L + 'выбери(?:те)?\\s+(?:группу|правильн|верн|подходящ|нужн|ответ|вариант|предложение|слово)',
    '(哪一句|哪个句子|哪个词|哪一项|哪一个选项|哪一个说法|哪项说法|下列哪|选择正确|选出正确|选出最合适|选出合适|选出[^。]*一组|哪一组|哪组|哪一行|哪张卡片|哪张卡|哪张票|是哪张|哪张可以|哪张原来|另一张可能是哪张|哪些词|哪个写法|不属于|哪一个不同|哪项不同|选项中|选项里|从选项|哪个数量|哪个编号|哪个代码|哪一个符合|哪个符合)',
    '(どの文|どの言葉|どの選択肢|どれが正し|正しい文|正しいもの|正しい答えを選|適切なものを選|つぎのうち|次のうち|どのグループ|どの組|どの組み合わせ|組を選ぼう|どのカード|カードは\\s*どれ|カードは[？?]|一まいは[？?]|どれが\\s*入る|どれが違|仲間はずれ|どの書き方|どのならび|どの並び|選択肢の|選択肢から|どの数なら|どのコード|どれがあてはまる|どれが当てはまる)',
    '(कौन\\s*सा\\s*(?:वाक्य|शब्द|विकल्प|उत्तर|कथन|रूप)|कौन\\s*सी\\s*(?:बात|पंक्ति|जोड़ी)|सही\\s*(?:वाक्य|विकल्प|उत्तर|कथन|शब्द)\\s*चुन|वह\\s+समूह\\s+चुनो|निम्नलिखित\\s*में\\s*से|किस\\s*(?:समूह|कार्ड|पर्ची|पंक्ति|जोड़ी|वाक्य|विकल्प)|कौन[-\\s]*(?:सा|सी|से)\\s*(?:कार्ड|समूह|शब्द|वर्तनी|पंक्ति|जोड़ी|पूरा\\s*समूह|अलग)|कौन-सा[？?]|दूसरा\\s*कार्ड\\s*कौन|अलग\\s*है|मेल\\s*नहीं\\s*खाता|दिए\\s*गए\\s*विकल्पों|विकल्पों\\s*में|इनमें\\s*से\\s*कौन|कौन\\s*(?:सा|सी)\\s*(?:कोड|संख्या|मान)\\s*(?:सही|लागू|हो\\s*सकत))',
  ].join('|'), 'i');

  function hasUnlistedMultiTuple(prompt, answer) {
    const parts = answer.split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean);
    if (parts.length < 3) return false;
    const pLow = prompt.toLowerCase();
    const present = parts.filter((part) => pLow.includes(part.toLowerCase())).length;
    return present < 2;
  }

  function hasUnlistedLetterChoice(prompt, answer) {
    if (answer.length > 3 || prompt.includes(",")) return false;
    return /(ktoré\s+písmeno\s+(?:označuje|je\s+(?:mäkk|tvrd|obojak|samohlásk|spoluhlásk))|\bwhich\s+letter\s+(?:is|stands\s+for)\s+(?:a|an)\b)/i.test(prompt);
  }

  function hasUnlistedSymbols(prompt, answer) {
    const syms = answer.match(/[●▲■◆★○△□◇☆]/g);
    if (!syms || syms.length === 0) return false;
    return syms.some((sym) => !prompt.includes(sym));
  }

  function cleanOptions(raw) {
    if (!Array.isArray(raw) || raw.length < 2 || raw.length > 6) return null;
    const out = [];
    const seen = new Set();
    for (const item of raw) {
      if (typeof item !== "string" && typeof item !== "number") return null;
      const val = trimText(item, 80);
      if (!val || seen.has(val)) return null;
      seen.add(val);
      out.push(val);
    }
    return out.length >= 2 && out.length <= 6 ? out : null;
  }

  function isChoiceDependent(info) {
    if (!info || typeof info !== "object") return false;
    const rawPrompt = info.prompt ?? info.q;
    const rawAnswer = info.answer ?? info.a;
    const p = String(rawPrompt ?? "").replace(/\s+/g, " ").trim();
    const a = String(rawAnswer ?? "").replace(/\s+/g, " ").trim();
    if (!p || !a) return false;
    if (NON_STANDALONE_CHOICE_RE.test(p)) return true;
    if (/\bwhich\s+ticket\b/i.test(p) && !/\bA\s*:.*\bB\s*:/i.test(p)) return true;
    if (hasUnlistedMultiTuple(p, a)) return true;
    if (hasUnlistedLetterChoice(p, a)) return true;
    if (hasUnlistedSymbols(p, a)) return true;
    return false;
  }

  function isStandaloneCard(info) {
    if (!info || typeof info !== "object") return false;
    if (info.kind) return false;
    if (Number(info.required) > 1) return false;
    const rawPrompt = info.prompt ?? info.q;
    const rawAnswer = info.answer ?? info.a;
    const p = String(rawPrompt ?? "").replace(/\s+/g, " ").trim();
    const a = String(rawAnswer ?? "").replace(/\s+/g, " ").trim();
    if (!p || !a) return false;
    if (p.length > 140 || a.length > 80) return false;
    if (p.endsWith("…") || p.endsWith("...")) return false;
    if (NON_STANDALONE_WIDGET_RE.test(p)) return false;
    if (NON_STANDALONE_VISUAL_RE.test(p)) return false;
    if (isChoiceDependent(info)) {
      const opts = cleanOptions(info.options ?? info.o);
      return Boolean(opts && opts.includes(a));
    }
    return true;
  }

  function trimText(raw, limit) {
    const clean = String(raw ?? "").replace(/\s+/g, " ").trim();
    if (clean.length <= limit) return clean;
    return clean.slice(0, Math.max(1, limit - 1)).trimEnd() + "…";
  }

  function formatDate(day, code) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || "");
    if (!m) return "";
    const [, y, mo, d] = m;
    if (code === "zh-Hans" || code === "ja") return `${y}年${Number(mo)}月${Number(d)}日`;
    if (code === "en" || code === "hi") return `${Number(d)}/${Number(mo)}/${y}`;
    return `${Number(d)}. ${Number(mo)}. ${y}`;
  }

  function cityState(priebeh) {
    if (!priebeh || typeof priebeh !== "object") return { steps: {}, district: {}, levels: {}, land: [], tasks: {} };
    if (typeof MestoStavba !== "undefined" && MestoStavba.city) {
      return MestoStavba.city(priebeh);
    }
    return priebeh.vystavba && typeof priebeh.vystavba === "object"
      ? priebeh.vystavba
      : { steps: {}, district: {}, levels: {}, land: [], tasks: {} };
  }

  function isUnlocked(target) {
    if (!target || typeof target !== "object") return false;
    const p = target.priebeh && typeof target.priebeh === "object" ? target.priebeh : target;
    if (p.prvyDom != null) return false;
    if (Array.isArray(p.postaveneDomy) && p.postaveneDomy.includes("01")) return true;
    return (p.vystavba?.steps?.domy || 0) >= 1;
  }

  function normalizeCard(e) {
    const opts = cleanOptions(e.o);
    if (!opts) return e;
    return { ...e, o: opts };
  }

  function ensureStore(priebeh) {
    const cur = priebeh.kronika && typeof priebeh.kronika === "object" && !Array.isArray(priebeh.kronika)
      ? priebeh.kronika
      : {};
    const milniky = Array.isArray(cur.milniky)
      ? cur.milniky.filter((e) => e && typeof e.k === "string" && e.k)
      : (cur.milniky && typeof cur.milniky === "object"
        ? Object.entries(cur.milniky)
            .filter(([k, v]) => typeof k === "string" && k && Boolean(v))
            .map(([k, v]) => ({ k, d: validDay(v) }))
        : []);
    const pokorene = Array.isArray(cur.pokorene)
      ? cur.pokorene.filter((e) => e && typeof e.id === "string" && typeof e.q === "string").map(normalizeCard)
      : [];
    const karty = Array.isArray(cur.karty)
      ? cur.karty.filter((e) => e && typeof e.id === "string" && typeof e.q === "string").map(normalizeCard)
      : [];
    const next = { milniky, pokorene, karty };
    if (cur.ucitelPrvy === true || milniky.some((e) => e.k === "teacher:first")) {
      next.ucitelPrvy = true;
    }
    priebeh.kronika = next;
    return next;
  }

  function recordMilestone(priebeh, key, day) {
    if (!priebeh || typeof priebeh !== "object" || typeof key !== "string" || !key) return false;
    const store = ensureStore(priebeh);
    if (key === "teacher:first" && store.ucitelPrvy === true) return false;
    if (store.milniky.some((e) => e.k === key)) return false;
    const stamp = validDay(day) || validDay(today());
    if (key === "teacher:first") store.ucitelPrvy = true;
    store.milniky.push(stamp ? { k: key, d: stamp } : { k: key, d: "" });
    while (store.milniky.length > MAX_MILESTONES) {
      const dropIdx = store.milniky.findIndex((e) => e && e.k !== "teacher:first");
      store.milniky.splice(dropIdx >= 0 ? dropIdx : 0, 1);
    }
    return true;
  }

  function upsertCard(list, entry, max) {
    const idx = list.findIndex((e) => e.id === entry.id);
    if (idx >= 0) list.splice(idx, 1);
    list.unshift(entry);
    if (list.length > max) list.splice(max);
  }

  function recordAnswer(priebeh, info) {
    if (!priebeh || typeof priebeh !== "object" || !info || typeof info !== "object") return false;
    const store = ensureStore(priebeh);
    const stamp = validDay(info.day) || validDay(today());
    const id = typeof info.id === "string" ? info.id.trim() : "";
    const subject = typeof info.subject === "string" ? info.subject.trim() : "";
    const prompt = trimText(info.prompt, 140);
    const answer = trimText(info.answer, 80);
    const why = trimText(info.why, 200);
    const lang = typeof info.lang === "string" && info.lang ? info.lang : "sk";
    let changed = false;

    const standalone = isStandaloneCard(info);
    const opts = isChoiceDependent(info) ? cleanOptions(info.options ?? info.o) : null;
    const cardEntry = { id, s: subject, q: prompt, a: answer, w: why, l: lang, d: stamp };
    if (opts && opts.includes(answer)) cardEntry.o = opts;
    if (standalone && id && subject && prompt && answer && why) {
      upsertCard(store.karty, { ...cardEntry }, MAX_CARDS);
      changed = true;
    }
    if (standalone && info.fixed === true && id && subject && prompt && answer) {
      upsertCard(store.pokorene, { ...cardEntry }, MAX_CONQUERED);
      changed = true;
    }

    const r = info.result;
    if (r && typeof r === "object") {
      if (r.nastahovanie && recordMilestone(priebeh, "06", stamp)) changed = true;
      if (r.dom && HOUSE_MILESTONES.has(r.dom) && recordMilestone(priebeh, r.dom, stamp)) changed = true;
      if (r.stavba && typeof r.stavba === "object") {
        const p = r.stavba.prestavba;
        if (p?.hotovo) {
          if (p.district && recordMilestone(priebeh, "upg:" + p.district + ":" + p.to, stamp)) changed = true;
          if (p.facility && recordMilestone(priebeh, "upg:" + p.facility + ":" + p.to, stamp)) changed = true;
        } else if (!p && r.stavba.id) {
          const sid = r.stavba.id;
          if (HOUSE_MILESTONES.has(sid) && recordMilestone(priebeh, sid, stamp)) changed = true;
          else if (FACILITY_MILESTONES.has(sid) && Number(r.stavba.faza) >= Number(r.stavba.celkom || 1)) {
            if (recordMilestone(priebeh, sid, stamp)) changed = true;
          }
        }
      }
      if (r.parcelaHotovo && r.parcela && recordMilestone(priebeh, "land:" + r.parcela, stamp)) changed = true;
    }
    return changed;
  }

  function buildTimeline(state) {
    const p = state?.priebeh && typeof state.priebeh === "object" ? state.priebeh : (state || {});
    const s = cityState(p);
    const steps = s.steps || {};
    const dated = new Map();
    const rawMil = p.kronika?.milniky;
    if (Array.isArray(rawMil)) {
      for (const entry of rawMil) {
        if (entry && typeof entry.k === "string" && entry.k && !dated.has(entry.k)) {
          dated.set(entry.k, validDay(entry.d));
        }
      }
    } else if (rawMil && typeof rawMil === "object") {
      for (const [k, v] of Object.entries(rawMil)) {
        if (typeof k === "string" && k && Boolean(v) && !dated.has(k)) {
          dated.set(k, validDay(v));
        }
      }
    }

    const keys = [];
    const seen = new Set();
    const push = (k) => {
      if (!k || seen.has(k)) return;
      seen.add(k);
      keys.push(k);
    };

    const builtHouses = new Set(Array.isArray(p.postaveneDomy) ? p.postaveneDomy : []);
    const domySteps = Number(steps.domy) || 0;
    if (p.prvyDom == null) push("06");
    if (builtHouses.has("01") || domySteps >= 1) push("01");
    if (Math.floor((Number(steps.tovarne) || 0) / 3) >= 1) push("F1");
    if (builtHouses.has("04") || domySteps >= 4) push("04");
    if ((Number(steps.stadion) || 0) >= 5) push("STD");
    if ((Number(steps.auto) || 0) >= 1 || domySteps >= 30) push("GAR");
    if ((Number(steps.draha) || 0) >= 10) push("TR");
    if (Math.floor((Number(steps.tovarne) || 0) / 3) >= 2) push("F2");
    if (builtHouses.has("10") || domySteps >= 10) push("10");
    if (Math.floor((Number(steps.tovarne) || 0) / 3) >= 3) push("F3");
    if (builtHouses.has("20") || domySteps >= 20) push("20");
    if (Math.floor((Number(steps.tovarne) || 0) / 3) >= 4) push("F4");
    if (builtHouses.has("30") || domySteps >= 30) push("30");
    if (domySteps >= 31 || p.mesto?.parky?.P1) push("P1");
    if (domySteps >= 32 || p.mesto?.parky?.P2) push("P2");
    if (domySteps >= 33 || p.mesto?.parky?.P3) push("P3");

    for (const plot of Array.isArray(s.land) ? s.land : []) {
      if (plot && typeof plot.id === "string" && (Number(plot.progress) || 0) >= 12) {
        push("land:" + plot.id);
      }
    }
    for (const d of DISTRICT_KEYS) {
      const lv = Math.min(5, Math.floor(Number(s.district?.[d]) || 1));
      for (let i = 2; i <= lv; i++) push("upg:" + d + ":" + i);
    }
    for (const fid of FACILITY_KEYS) {
      const lv = Math.min(5, Math.floor(Number(s.levels?.[fid]) || 1));
      for (let i = 2; i <= lv; i++) push("upg:" + fid + ":" + i);
    }
    const uObyv = p.ulohyObyvatelov;
    if (uObyv && typeof uObyv === "object") {
      for (const role of STORY_KEYS) {
        if ((Number(uObyv.hotove?.[role]) || 0) > 0 || uObyv[role] === true) push("story:" + role);
      }
    }
    for (const k of dated.keys()) push(k);

    const canonicalIdx = (k) => {
      const idx = MILESTONE_ORDER.indexOf(k);
      return idx >= 0 ? idx : MILESTONE_ORDER.length + 1;
    };

    const items = keys.map((k, idx) => {
      const date = dated.get(k) || null;
      return {
        key: k,
        icon: MILESTONE_ICONS[k] || (k.startsWith("fest:") && typeof MestoSviatky !== "undefined" ? (MestoSviatky.describe(k.split(":")[1], "sk")?.icon || "🎉") : (k.startsWith("upg:") ? "✨" : "⭐")),
        date,
        legacy: !date,
        _ord: idx,
      };
    });

    items.sort((a, b) => {
      if (a.date && b.date) return b.date.localeCompare(a.date) || canonicalIdx(b.key) - canonicalIdx(a.key) || b._ord - a._ord;
      if (a.date) return -1;
      if (b.date) return 1;
      return canonicalIdx(b.key) - canonicalIdx(a.key) || b._ord - a._ord;
    });

    return items.map(({ _ord, ...rest }) => rest);
  }

  function summaryCounts(state) {
    const p = state?.priebeh && typeof state.priebeh === "object" ? state.priebeh : (state || {});
    const s = cityState(p);
    const domySteps = Number(s.steps?.domy) || 0;
    const houses = p.prvyDom != null
      ? 0
      : Array.isArray(p.postaveneDomy)
        ? p.postaveneDomy.length
        : 1 + Math.min(29, domySteps);
    const badges = (typeof MestoOdznaky !== "undefined" && MestoOdznaky.evaluate)
      ? MestoOdznaky.evaluate(state).earnedCount
      : Array.isArray(s.tasks?.badges) ? s.tasks.badges.length : 0;
    const conquered = Array.isArray(p.kronika?.pokorene) ? p.kronika.pokorene.length : 0;
    const cards = Array.isArray(p.kronika?.karty) ? p.kronika.karty.length : 0;
    return {
      houses,
      stars: Number(p.hviezdy) || 0,
      fixes: Number(s.tasks?.fixes) || 0,
      badges,
      milestones: buildTimeline(state).length,
      conquered,
      cards,
    };
  }

  function progressBannerText(state, code) {
    const t = textFor(code);
    const counts = summaryCounts(state);
    return t.bannerSub
      .replace("{m}", String(counts.milestones))
      .replace("{c}", String(counts.conquered))
      .replace("{k}", String(counts.cards));
  }

  function describeMilestone(key, t, code = "sk") {
    if (Object.hasOwn(t.milestones, key)) {
      const [title, desc] = t.milestones[key];
      return { title, desc };
    }
    const fest = /^fest:([^:]+):(\d{4})$/.exec(key);
    if (fest) {
      const info = typeof MestoSviatky !== "undefined" ? MestoSviatky.describe(fest[1], code) : null;
      return {
        title: info ? `${info.flag} ${info.name} (${fest[2]})` : `${fest[1]} (${fest[2]})`,
        desc: t.festMilestoneDesc || "",
      };
    }
    const upg = /^upg:([^:]+):(\d+)$/.exec(key);
    if (upg) {
      const name = t.places[upg[1]] || upg[1];
      return {
        title: t.upgTitle.replace("{name}", name).replace("{lv}", upg[2]),
        desc: t.upgDesc.replace("{lv}", upg[2]),
      };
    }
    return { title: key, desc: "" };
  }

  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function close() {
    if (activeDialog?.open) activeDialog.close();
  }

  function open(initialTab = "timeline", opts = null) {
    if (!readState || activeDialog?.open) return false;
    const state = readState();
    if (!state || state.nastavenia?.vek == null) return false;
    const unlocked = isUnlocked(state);
    const hasHolidays = typeof MestoSviatky !== "undefined";
    if (!unlocked && !(initialTab === "holidays" && hasHolidays)) return false;

    const conf = typeof MestoPredmety !== "undefined" ? MestoPredmety.settings(state) : state.nastavenia;
    const code = typeof kodRozhrania === "function" ? kodRozhrania(conf) : (conf.jazykRozhrania || conf.jazyk || "sk");
    const t = textFor(code);
    const hText = hasHolidays ? MestoSviatky.uiText(code) : null;

    const box = el("dialog", null, "predmet-trening kronika-dialog");
    box.dataset.kronika = "1";
    box.lang = code;
    box.setAttribute("aria-label", unlocked ? t.title : hText.title);

    const head = el("header", null, "obyvatel-hlava kronika-hlava");
    const icon = (typeof FactoryWorkshop !== "undefined" && typeof FactoryWorkshop.picture === "function")
      ? FactoryWorkshop.picture(unlocked ? "kronika" : "sviatky")
      : el("span", unlocked ? "📖" : "🌍", "obyvatel-znak");
    if (icon.classList.contains("fw-picture")) icon.classList.add("modul-hlava-ikona");
    icon.setAttribute("aria-hidden", "true");
    const heading = el("h2", unlocked ? t.title : hText.title);
    const closeX = el("button", "×", "zavri");
    closeX.type = "button";
    closeX.setAttribute("aria-label", t.close);
    if (typeof AtelierRules !== "undefined" && AtelierRules.hasSavedCrest(state.priebeh)) {
      const erbBadge = el("span", null, "kronika-erb-odznak");
      erbBadge.dataset.kronikaErb = "1";
      erbBadge.innerHTML = AtelierRules.crestSvg(AtelierRules.readState(state.priebeh).crest, 32);
      head.append(icon, heading, erbBadge, closeX);
    } else {
      head.append(icon, heading, closeX);
    }

    const tabNav = el("nav", null, "kronika-taby");
    tabNav.setAttribute("role", "tablist");
    const body = el("section", null, "kronika-telo");
    const foot = el("footer", null, "kronika-pata");
    const backBtn = el("button", t.back, "stavba-akcia hlavne");
    backBtn.type = "button";
    foot.append(backBtn);

    box.append(head, tabNav, body, foot);

    const validTabs = unlocked
      ? (hasHolidays ? ["timeline", "conquered", "knowledge", "holidays"] : ["timeline", "conquered", "knowledge"])
      : ["holidays"];
    let tab = validTabs.includes(initialTab) ? initialTab : validTabs[0];
    let subjectFilter = "all";
    let holidayCountry = hasHolidays && opts && typeof opts.country === "string" && MestoSviatky.COUNTRIES.includes(opts.country)
      ? opts.country
      : "all";
    let holidaysExpanded = holidayCountry !== "all";
    let quizMode = false;
    const revealed = new Set();

    let activeStoryPlayer = null;
    let playingStory = false;

    function stopStoryPlayback() {
      if (activeStoryPlayer) {
        activeStoryPlayer.stop();
        activeStoryPlayer = null;
      }
      playingStory = false;
      for (const n of box.querySelectorAll(".kronika-melodia-nota.hraje")) n.classList.remove("hraje");
      for (const b of box.querySelectorAll("[data-kronika-play-story-melody]")) b.textContent = t.storyPlayBtn;
    }

    function stopVoice() {
      stopStoryPlayback();
      if (typeof MestoHlas !== "undefined") MestoHlas.stop();
    }

    function renderTabs(counts) {
      const defs = unlocked ? [
        ["timeline", t.tabTimeline, counts.milestones, "🗓️"],
        ["conquered", t.tabConquered, counts.conquered, "💪"],
        ["knowledge", t.tabKnowledge, counts.cards, "📚"],
      ] : [];
      if (hasHolidays) {
        const tabYear = Number(String(MestoSviatky.todayDate() || "2026").slice(0, 4)) || 2026;
        defs.push(["holidays", hText.tabHolidays, MestoSviatky.allForYear(tabYear).length, "🌍"]);
      }
      tabNav.replaceChildren();
      for (const [id, label, count, ico] of defs) {
        const btn = el("button", null, "kronika-tab");
        btn.type = "button";
        btn.dataset.kronikaTab = id;
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(tab === id));
        btn.setAttribute("aria-pressed", String(tab === id));
        const ic = el("span", ico, "kronika-tab-ikona");
        ic.setAttribute("aria-hidden", "true");
        const pill = el("span", String(count), "kronika-tab-pocet");
        btn.append(ic, el("span", label), pill);
        btn.addEventListener("click", () => {
          if (tab === id) return;
          stopVoice();
          tab = id;
          revealed.clear();
          render();
        });
        tabNav.append(btn);
      }
    }

    function renderCard(entry, keyPrefix) {
      const cardKey = keyPrefix + ":" + entry.id;
      const card = el("article", null, "kronika-karta");
      card.dataset.kartaId = entry.id;
      const meta = el("div", null, "kronika-karta-meta");
      const subjName = t.subjects[entry.s] || entry.s;
      meta.append(el("span", subjName, "kronika-predmet-stitek"));
      if (entry.d) meta.append(el("small", formatDate(entry.d, code), "kronika-datum"));
      card.append(meta, el("h3", entry.q, "kronika-otazka"));

      const isHidden = quizMode && !revealed.has(cardKey);
      if (isHidden) {
        const btn = el("button", t.revealBtn, "stavba-akcia kronika-odhalit");
        btn.type = "button";
        btn.dataset.odhalitId = entry.id;
        btn.addEventListener("click", () => {
          revealed.add(cardKey);
          render();
        });
        card.append(btn);
      } else {
        const ans = el("p", null, "kronika-odpoved");
        ans.append(el("strong", t.answerLabel + ": "), document.createTextNode(entry.a));
        card.append(ans);
        if (entry.w) {
          const whyEl = el("p", `${t.whyLabel}: ${entry.w}`, "kronika-vysvetlenie");
          const whyNode = typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
            ? MestoHlas.attachExplanation(whyEl, entry.w, entry.l || code, code)
            : whyEl;
          card.append(whyNode);
        }
        if (quizMode) {
          const hideBtn = el("button", t.hideBtn, "stavba-akcia kronika-skryt");
          hideBtn.type = "button";
          hideBtn.addEventListener("click", () => {
            stopVoice();
            revealed.delete(cardKey);
            render();
          });
          card.append(hideBtn);
        }
      }
      return card;
    }

    function renderQuizBar(showToggle) {
      if (!showToggle) return null;
      const bar = el("div", null, "kronika-ovladanie");
      const toggle = el("button", quizMode ? t.quizToggleOff : t.quizToggleOn, "stavba-akcia kronika-kviz-btn");
      toggle.type = "button";
      toggle.dataset.kronikaKviz = quizMode ? "on" : "off";
      toggle.setAttribute("aria-pressed", String(quizMode));
      toggle.addEventListener("click", () => {
        stopVoice();
        quizMode = !quizMode;
        revealed.clear();
        render();
      });
      bar.append(toggle, el("small", t.quizHint, "kronika-poznamka"));
      return bar;
    }

    function render() {
      const cur = readState();
      if (!cur || !box.open) return;
      const p = cur.priebeh || {};
      const counts = summaryCounts(cur);
      box.dataset.tab = tab;
      renderTabs(counts);

      if (tab === "timeline") {
        const stats = el("div", null, "kronika-suhrn");
        for (const [label, val] of [
          [t.statHouses, counts.houses],
          [t.statStars, counts.stars],
          [t.statFixes, counts.fixes],
          [t.statBadges, counts.badges],
        ]) {
          const tile = el("div", null, "kronika-stat");
          tile.append(el("strong", String(val)), el("span", label));
          stats.append(tile);
        }
        const items = buildTimeline(cur);
        const nodes = [el("p", t.timelineIntro, "kronika-uvod"), stats];
        if (!items.length) {
          nodes.push(el("p", t.timelineEmpty, "kronika-prazdne"));
        } else {
          const list = el("ol", null, "kronika-os");
          for (const item of items) {
            const { title, desc } = describeMilestone(item.key, t, code);
            const li = el("li", null, "kronika-milnik");
            li.dataset.milnik = item.key;
            const ic = el("span", item.icon, "kronika-milnik-ikona");
            ic.setAttribute("aria-hidden", "true");
            const txt = el("div", null, "kronika-milnik-text");
            const top = el("div", null, "kronika-milnik-vrch");
            top.append(el("strong", title));
            const tagText = item.date ? formatDate(item.date, code) : t.legacyTag;
            top.append(el("small", tagText, item.date ? "kronika-datum" : "kronika-legacy"));
            txt.append(top);
            if (desc) txt.append(el("p", desc));
            if (item.key === "story:dievca") {
              const sm = typeof MusicRules !== "undefined" ? MusicRules.readStoryMelody(p) : null;
              const actRow = el("div", null, "kronika-melodia-akcie");
              if (sm) {
                const strip = el("div", null, "kronika-melodia-pas");
                strip.dataset.kronikaStoryStrip = "1";
                strip.setAttribute("aria-label", t.storyMelodyNote);
                sm.steps.forEach((nIdx, bi) => {
                  const lbl = nIdx >= 0 && typeof MusicRules !== "undefined"
                    ? MusicRules.noteLabel(nIdx, "pentatonic", code)
                    : "—";
                  const chip = el("span", lbl, "kronika-melodia-nota" + (nIdx >= 0 ? ` hudba-nota-${nIdx}` : " pauza"));
                  chip.dataset.kronikaBeat = String(bi);
                  strip.append(chip);
                });
                txt.append(strip);
                if (typeof MestoHudobnaSkola !== "undefined" && typeof MestoHudobnaSkola.playMelodyPreview === "function") {
                  const playBtn = el("button", playingStory ? t.storyStopBtn : t.storyPlayBtn, "stavba-akcia hlavne kronika-melodia-btn");
                  playBtn.type = "button";
                  playBtn.dataset.kronikaPlayStoryMelody = "1";
                  playBtn.addEventListener("click", () => {
                    if (playingStory) {
                      stopStoryPlayback();
                      return;
                    }
                    stopVoice();
                    playingStory = true;
                    playBtn.textContent = t.storyStopBtn;
                    activeStoryPlayer = MestoHudobnaSkola.playMelodyPreview(sm.steps, {
                      bpm: sm.bpm,
                      instrument: sm.instrument,
                      scale: "pentatonic",
                      onStep: (col) => {
                        for (const n of strip.querySelectorAll(".kronika-melodia-nota.hraje")) n.classList.remove("hraje");
                        const target = strip.querySelector(`[data-kronika-beat="${col}"]`);
                        if (target) target.classList.add("hraje");
                      },
                      onDone: () => {
                        activeStoryPlayer = null;
                        playingStory = false;
                        for (const n of strip.querySelectorAll(".kronika-melodia-nota.hraje")) n.classList.remove("hraje");
                        if (playBtn.isConnected) playBtn.textContent = t.storyPlayBtn;
                      },
                    });
                  });
                  actRow.append(playBtn);
                }
                if (typeof MestoHudobnaSkola !== "undefined") {
                  const editBtn = el("button", t.storyEditBtn, "stavba-akcia kronika-kviz-btn kronika-melodia-btn");
                  editBtn.type = "button";
                  editBtn.dataset.kronikaEditStoryMelody = "1";
                  editBtn.addEventListener("click", () => {
                    box.close();
                    MestoHudobnaSkola.open("story");
                  });
                  actRow.append(editBtn);
                }
              } else if (typeof MestoHudobnaSkola !== "undefined") {
                const addBtn = el("button", t.storyAddEndingBtn, "stavba-akcia kronika-kviz-btn kronika-melodia-btn");
                addBtn.type = "button";
                addBtn.dataset.kronikaEditStoryMelody = "1";
                addBtn.addEventListener("click", () => {
                  box.close();
                  MestoHudobnaSkola.open("story");
                });
                actRow.append(addBtn);
              }
              if (actRow.childNodes.length) txt.append(actRow);
            } else if (item.key === "story:pekar") {
              const sign = typeof AtelierRules !== "undefined" ? AtelierRules.readBakerSign(p) : null;
              const canAt = typeof MestoAtelier !== "undefined" && MestoAtelier.hasEarlyAccess(cur);
              if (sign) {
                const motifLbl = typeof MestoAtelier !== "undefined" ? (MestoAtelier.textFor(code)?.bakerMotifs?.[sign.motif] || sign.motif) : sign.motif;
                const strip = el("div", null, "kronika-melodia-akcie");
                strip.dataset.kronikaBakerSign = "1";
                strip.style.alignItems = "center";
                const ic = el("span", null);
                ic.innerHTML = AtelierRules.bakerSignSvg(sign, 54);
                ic.style.flex = "0 0 auto";
                const lbl = el("span", t.storyBakerSignNote.replace("{motif}", motifLbl), "kronika-poznamka");
                strip.append(ic, lbl);
                if (canAt) {
                  const editBtn = el("button", t.storyEditBtn, "stavba-akcia kronika-kviz-btn kronika-melodia-btn");
                  editBtn.type = "button";
                  editBtn.dataset.kronikaEditBaker = "1";
                  editBtn.addEventListener("click", () => {
                    box.close();
                    MestoAtelier.open("baker");
                  });
                  strip.append(editBtn);
                }
                txt.append(strip);
              } else if (canAt) {
                const actRow = el("div", null, "kronika-melodia-akcie");
                const addBtn = el("button", t.storyBakerAddBtn, "stavba-akcia kronika-kviz-btn kronika-melodia-btn");
                addBtn.type = "button";
                addBtn.dataset.kronikaEditBaker = "1";
                addBtn.addEventListener("click", () => {
                  box.close();
                  MestoAtelier.open("baker");
                });
                actRow.append(addBtn);
                txt.append(actRow);
              }
            } else if (item.key === "story:babka") {
              const gNote = typeof LabRules !== "undefined" ? LabRules.readGrandmaNote(p) : null;
              const labOpen = typeof MestoLaboratorium !== "undefined" && MestoLaboratorium.isUnlocked(cur);
              if (gNote) {
                const lt = typeof MestoLaboratorium !== "undefined" ? MestoLaboratorium.textFor(code) : null;
                const herbLbl = lt?.herbs?.[gNote.herb] || gNote.herb;
                const mixLbl = lt?.mixes?.[gNote.mix] || gNote.mix;
                const row = el("div", null, "kronika-melodia-akcie");
                row.dataset.kronikaBabkaNote = "1";
                row.style.alignItems = "center";
                row.append(el("span", "🌿 " + t.storyBabkaNote.replace("{herb}", herbLbl).replace("{mix}", mixLbl), "kronika-poznamka"));
                if (labOpen) {
                  const editBtn = el("button", t.storyEditBtn, "stavba-akcia kronika-kviz-btn kronika-melodia-btn");
                  editBtn.type = "button";
                  editBtn.dataset.kronikaEditBabka = "1";
                  editBtn.addEventListener("click", () => {
                    box.close();
                    MestoLaboratorium.open("density", "mixtures", "babka");
                  });
                  row.append(editBtn);
                }
                txt.append(row);
              } else if (labOpen) {
                const actRow = el("div", null, "kronika-melodia-akcie");
                const addBtn = el("button", t.storyBabkaAddBtn, "stavba-akcia kronika-kviz-btn kronika-melodia-btn");
                addBtn.type = "button";
                addBtn.dataset.kronikaEditBabka = "1";
                addBtn.addEventListener("click", () => {
                  box.close();
                  MestoLaboratorium.open("density", "mixtures", "babka");
                });
                actRow.append(addBtn);
                txt.append(actRow);
              } else {
                txt.append(el("p", t.storyLabLocked, "kronika-poznamka"));
              }
            } else if (item.key === "story:kapitan") {
              const capLog = typeof LabRules !== "undefined" ? LabRules.readCaptainLog(p) : null;
              const labOpen = typeof MestoLaboratorium !== "undefined" && MestoLaboratorium.isUnlocked(cur);
              if (capLog) {
                const lt = typeof MestoLaboratorium !== "undefined" ? MestoLaboratorium.textFor(code) : null;
                const moonLbl = lt?.moonPhases?.[capLog.moonIdx] || String(capLog.moonIdx);
                const planetLbl = lt?.planets?.[capLog.planetId]?.[0] || capLog.planetId;
                const row = el("div", null, "kronika-melodia-akcie");
                row.dataset.kronikaKapitanLog = "1";
                row.style.alignItems = "center";
                row.append(el("span", "⚓ " + t.storyKapitanNote.replace("{moon}", moonLbl).replace("{planet}", planetLbl), "kronika-poznamka"));
                if (labOpen) {
                  const editBtn = el("button", t.storyEditBtn, "stavba-akcia kronika-kviz-btn kronika-melodia-btn");
                  editBtn.type = "button";
                  editBtn.dataset.kronikaEditKapitan = "1";
                  editBtn.addEventListener("click", () => {
                    box.close();
                    MestoLaboratorium.open("observatory", "moon", "kapitan");
                  });
                  row.append(editBtn);
                }
                txt.append(row);
              } else if (labOpen) {
                const actRow = el("div", null, "kronika-melodia-akcie");
                const addBtn = el("button", t.storyKapitanAddBtn, "stavba-akcia kronika-kviz-btn kronika-melodia-btn");
                addBtn.type = "button";
                addBtn.dataset.kronikaEditKapitan = "1";
                addBtn.addEventListener("click", () => {
                  box.close();
                  MestoLaboratorium.open("observatory", "moon", "kapitan");
                });
                actRow.append(addBtn);
                txt.append(actRow);
              } else {
                txt.append(el("p", t.storyLabLocked, "kronika-poznamka"));
              }
            }
            li.append(ic, txt);
            list.append(li);
          }
          nodes.push(list);
        }
        body.replaceChildren(...nodes);
        return;
      }

      if (tab === "conquered") {
        const entries = Array.isArray(p.kronika?.pokorene) ? p.kronika.pokorene : [];
        const nodes = [el("p", t.conqueredIntro, "kronika-uvod")];
        if (counts.fixes > entries.length) {
          nodes.push(el("p", t.conqueredFixesNote.replace("{n}", String(counts.fixes)), "kronika-info"));
        }
        const bar = renderQuizBar(entries.length > 0);
        if (bar) nodes.push(bar);
        if (!entries.length) {
          nodes.push(el("p", t.conqueredEmpty, "kronika-prazdne"));
        } else {
          const list = el("div", null, "kronika-karty");
          for (const e of entries) list.append(renderCard(e, "c"));
          nodes.push(list);
        }
        body.replaceChildren(...nodes);
        return;
      }

      if (tab === "holidays" && hasHolidays) {
        const todayIso = MestoSviatky.todayDate();
        const year = Number(String(todayIso || "2026").slice(0, 4)) || 2026;
        const todayList = MestoSviatky.holidaysOn(todayIso);
        const todayIds = new Set(todayList.map((h) => h.id));
        const activeFest = typeof MestoSviatky.activeFestival === "function" ? MestoSviatky.activeFestival(todayIso) : null;
        const activeD1Id = !todayList.length && activeFest && activeFest.dayOffset === 1 ? activeFest.id : null;
        const nodes = [el("p", hText.intro, "kronika-uvod")];

        const makeHolidayCard = (item, extraCls = "", badgeText = "", showBeachCta = false) => {
          const info = MestoSviatky.describe(item.id, code);
          if (!info) return null;
          const card = el("article", null, "kronika-karta sviatok-karta" + (extraCls ? " " + extraCls : ""));
          card.dataset.sviatokId = item.id;
          if (extraCls === "sviatok-dnes") card.dataset.sviatokDnes = "1";
          if (activeD1Id && item.id === activeD1Id && extraCls === "sviatok-dnes") card.dataset.sviatokAktivny = "1";
          if (extraCls === "sviatok-najblizsi") card.dataset.sviatokNajblizsi = "1";

          const meta = el("div", null, "kronika-karta-meta sviatok-znacky");
          meta.append(el("span", `${info.flag} ${info.countryName}`, "kronika-predmet-stitek"));
          meta.append(el("span", info.kind === "state" ? hText.kindState : hText.kindCultural, "sviatok-stitek"));
          if (item.date) meta.append(el("small", MestoSviatky.formatDate(item.date, code), "kronika-datum"));
          if (badgeText) meta.append(el("span", badgeText, "sviatok-odznak"));

          const titleEl = el("h3", `${info.icon} ${info.name}`, "sviatok-hlava");
          const sumEl = el("p", info.summary, "sviatok-popis");
          const sumNode = typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
            ? MestoHlas.attachExplanation(sumEl, `${info.summary} ${info.fact}`, code, code)
            : sumEl;

          const factEl = el("p", null, "kronika-vysvetlenie");
          factEl.append(el("strong", hText.factLabel + ": "), document.createTextNode(info.fact));

          const greetEl = el("p", null, "sviatok-pozdrav");
          greetEl.append(el("strong", hText.greetingLabel + ": "), document.createTextNode(info.greeting));

          card.append(meta, titleEl, sumNode, factEl, greetEl);
          if (showBeachCta && p.prvyDom == null && typeof MestoSlavnosti !== "undefined" && hText.goToBeachBtn) {
            const beachBtn = el("button", hText.goToBeachBtn, "stavba-akcia hlavne sviatok-plaz-btn");
            beachBtn.type = "button";
            beachBtn.dataset.sviatokNaPlaz = "1";
            beachBtn.addEventListener("click", () => {
              stopVoice();
              box.close();
              window.aktivnyOstrov?.focusPoint?.(1280, 1182, 1.5);
              if (MestoSlavnosti.currentFestival?.()) MestoSlavnosti.open();
            });
            card.append(beachBtn);
          }
          return card;
        };

        if (todayList.length > 0) {
          for (const item of todayList) {
            const spot = makeHolidayCard(item, "sviatok-dnes", hText.todayBadge, Boolean(activeFest && item.id === activeFest.id));
            if (spot) nodes.push(spot);
          }
        } else if (activeD1Id && activeFest) {
          const spot = makeHolidayCard(activeFest, "sviatok-dnes", hText.beachOpenBadge || hText.todayBadge, true);
          if (spot) nodes.push(spot);
        } else {
          const nextItem = MestoSviatky.upcoming(todayIso, 1)[0];
          if (nextItem) {
            const distText = nextItem.daysUntil === 1
              ? hText.tomorrowBadge
              : hText.inDays.replace("{n}", String(nextItem.daysUntil));
            const spot = makeHolidayCard(nextItem, "sviatok-najblizsi", `${hText.upcomingBadge} · ${distText}`, Boolean(activeFest && nextItem.id === activeFest.id));
            if (spot) nodes.push(spot);
          }
        }

        const filters = el("div", null, "kronika-filtre");
        filters.setAttribute("role", "group");
        const originList = Array.isArray(MestoSviatky.ORIGINS) ? MestoSviatky.ORIGINS : MestoSviatky.COUNTRIES;
        const activeOrigins = originList.filter((orig) => (
          typeof MestoSviatky.forOrigin === "function"
            ? MestoSviatky.forOrigin(orig, year).length > 0
            : MestoSviatky.forCountry(orig, year).length > 0
        ));
        if (holidayCountry !== "all" && !activeOrigins.includes(holidayCountry)) {
          holidayCountry = "all";
        }
        const makeCountryPill = (val, label) => {
          const b = el("button", label, "kronika-filter");
          b.type = "button";
          b.dataset.sviatkyKrajina = val;
          b.dataset.sviatkyPovod = val;
          b.setAttribute("aria-pressed", String(holidayCountry === val));
          b.addEventListener("click", () => {
            stopVoice();
            holidayCountry = val;
            holidaysExpanded = true;
            render();
          });
          return b;
        };
        filters.append(makeCountryPill("all", hText.filterAll));
        for (const orig of activeOrigins) {
          const flag = typeof MestoSviatky.originFlag === "function"
            ? MestoSviatky.originFlag(orig)
            : (typeof MestoSviatky.countryFlag === "function" ? MestoSviatky.countryFlag(orig) : "🌍");
          const label = (hText.origins && hText.origins[orig]) || (hText.countries && hText.countries[orig]) || orig;
          filters.append(makeCountryPill(orig, `${flag} ${label}`));
        }
        nodes.push(filters);

        const shown = holidayCountry === "all"
          ? MestoSviatky.allForYear(year)
          : (typeof MestoSviatky.forOrigin === "function"
            ? MestoSviatky.forOrigin(holidayCountry, year)
            : MestoSviatky.forCountry(holidayCountry, year));
        const list = el("div", null, "kronika-karty");
        for (const item of shown) {
          const rowBadge = todayIds.has(item.id)
            ? hText.todayBadge
            : (activeD1Id && item.id === activeD1Id ? (hText.beachOpenBadge || hText.todayBadge) : "");
          const card = makeHolidayCard(item, "", rowBadge);
          if (card) list.append(card);
        }
        if (holidayCountry === "all" && !holidaysExpanded) {
          const expandLabels = {
            sk: "Zobraziť všetkých {n} sviatkov roka",
            en: "Show all {n} holidays this year",
            de: "Alle {n} Feste des Jahres zeigen",
            ru: "Показать все {n} праздников года",
            "zh-Hans": "展开全年全部 {n} 个节日",
            ja: "1年の {n} の祝日をすべて見る",
            hi: "साल के सभी {n} त्योहार देखें",
          };
          const det = el("details", null, "sviatky-vsetky-rozbal");
          det.dataset.sviatkyVsetky = "1";
          const sum = el("summary", (expandLabels[code] || expandLabels.en).replace("{n}", String(shown.length)), "sviatky-vsetky-sum");
          det.addEventListener("toggle", () => { if (det.open) holidaysExpanded = true; });
          det.append(sum, list);
          nodes.push(det, el("p", hText.beachNote, "kronika-poznamka"));
        } else {
          nodes.push(list, el("p", hText.beachNote, "kronika-poznamka"));
        }
        body.replaceChildren(...nodes);
        return;
      }

      // Knowledge book tab
      const allCards = Array.isArray(p.kronika?.karty) ? p.kronika.karty : [];
      const presentSubjects = SUBJECT_ORDER.filter((s) => allCards.some((c) => c.s === s));
      for (const c of allCards) {
        if (c.s && !presentSubjects.includes(c.s)) presentSubjects.push(c.s);
      }
      if (subjectFilter !== "all" && !presentSubjects.includes(subjectFilter)) subjectFilter = "all";

      const nodes = [el("p", t.knowledgeIntro, "kronika-uvod")];
      if (typeof MestoVyskusajRodica !== "undefined") {
        const rt = MestoVyskusajRodica.textFor(code);
        const ready = MestoVyskusajRodica.canStart(cur);
        const rCard = el("section", null, "pokrok-kronika-karta kronika-rodic-karta");
        rCard.dataset.kronikaRodicKviz = "1";
        const rInfo = el("div", null, "pokrok-kronika-text");
        const rIcon = (typeof FactoryWorkshop !== "undefined" && typeof FactoryWorkshop.picture === "function")
          ? FactoryWorkshop.picture("ucitel")
          : el("span", "🎓");
        rIcon.classList.add("pokrok-kronika-ikona");
        rIcon.setAttribute("aria-hidden", "true");
        const rBody = el("div");
        rBody.append(el("strong", rt.cardTitle), el("small", MestoVyskusajRodica.bannerText(cur, code)));
        rInfo.append(rIcon, rBody);
        const rBtn = el(
          "button",
          ready ? rt.openBtn : rt.needMoreBtn.replace("{have}", String(MestoVyskusajRodica.poolFromState(cur).length)),
          "stavba-akcia" + (ready ? " hlavne" : "") + " pokrok-rodic-btn"
        );
        rBtn.type = "button";
        rBtn.dataset.openRodicKviz = "1";
        rBtn.disabled = !ready;
        if (ready) {
          rBtn.addEventListener("click", () => {
            box.close();
            MestoVyskusajRodica.open();
          });
        }
        rCard.append(rInfo, rBtn);
        nodes.push(rCard);
      }
      if (presentSubjects.length > 0) {
        const filters = el("div", null, "kronika-filtre");
        filters.setAttribute("role", "group");
        const makePill = (val, label) => {
          const b = el("button", label, "kronika-filter");
          b.type = "button";
          b.dataset.kronikaPredmet = val;
          b.setAttribute("aria-pressed", String(subjectFilter === val));
          b.addEventListener("click", () => {
            stopVoice();
            subjectFilter = val;
            render();
          });
          return b;
        };
        filters.append(makePill("all", t.filterAll));
        for (const s of presentSubjects) filters.append(makePill(s, t.subjects[s] || s));
        nodes.push(filters);
      }

      const shown = subjectFilter === "all" ? allCards : allCards.filter((c) => c.s === subjectFilter);
      const bar = renderQuizBar(shown.length > 0);
      if (bar) nodes.push(bar);
      if (!shown.length) {
        nodes.push(el("p", t.knowledgeEmpty, "kronika-prazdne"));
      } else {
        const list = el("div", null, "kronika-karty");
        for (const e of shown) list.append(renderCard(e, "k"));
        nodes.push(list);
      }
      body.replaceChildren(...nodes);
    }

    closeX.addEventListener("click", () => box.close());
    backBtn.addEventListener("click", () => box.close());
    box.addEventListener("close", () => {
      stopVoice();
      if (activeDialog === box) activeDialog = null;
      box.remove();
    });

    document.body.append(box);
    activeDialog = box;
    box.showModal();
    render();
    closeX.focus({ preventScroll: true });
    return true;
  }

  return Object.freeze({
    MAX_MILESTONES,
    MAX_CONQUERED,
    MAX_CARDS,
    bind(fn) { readState = typeof fn === "function" ? fn : null; },
    isUnlocked,
    isStandaloneCard,
    isChoiceDependent,
    cleanOptions,
    recordMilestone,
    recordAnswer,
    buildTimeline,
    summaryCounts,
    progressBannerText,
    mapTitle,
    textFor,
    open,
    close,
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoKronika = MestoKronika;
