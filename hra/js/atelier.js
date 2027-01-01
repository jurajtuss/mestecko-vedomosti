"use strict";

/**
 * R13 · Výtvarný ateliér — ľahký vektorový editor (7 jazykov, 100 % offline).
 * - 3 karty: Mestský erb (vlajka na ostrove + hlavička Kroniky), Obraz do domu (3 sloty v Obývačke Domu 06)
 *   a Farby a tvary (16 bezpokutových výtvarných minivýziev na prirodzené odomykanie motívov).
 * - Prísne trvalé uloženie s banerom chyby a tlačidlom „Skúsiť uložiť znova“.
 */
const MestoAtelier = (() => {
  const COPY = {
    sk: {
      title: "Výtvarný ateliér",
      mapTitle: "Výtvarný ateliér (dom 26)",
      openBtn: "Otvoriť Ateliér",
      bannerSub: "Erb: {crest} · Obrazy: {n}/3 · Úroveň {t}",
      crestReady: "hotový",
      crestNone: "zatiaľ bez",
      close: "Zavrieť",
      back: "Späť",
      tabs: { crest: "Mestský erb", picture: "Obraz do domu", challenge: "Farby a tvary" },
      crestIntro: "Vyber farby, vzor a symbol. Tvoja vlajka bude viať po celom meste!",
      picIntro: "Poskladaj si obraz a zaves ho na stenu v obývačke Domu 06.",
      chalIntro: "Uhádni farbu alebo tvar — bez pokuty! Správne odpovede odomykajú nové motívy.",
      saveCrest: "💾 Uložiť erb a vlajku",
      savedCrest: "Erb je uložený! Tvoja vlajka už veje v meste aj v Kronike.",
      savePic: "🖼️ Zavesiť v Dome 06",
      savedPic: "Obraz je zavesený na stene v obývačke!",
      takeDown: "Zvesiť obraz",
      takenDown: "Obraz je odložený v galérii.",
      random: "🎲 Náhodne",
      slot: "Obraz {n}",
      tierChip: "Úroveň · {t}/3",
      nextChip: "Do {n}: {h}/{k} výziev",
      maxChip: "Všetko odomknuté!",
      saveErr: "Nepodarilo sa uložiť. Úložisko môže byť plné.",
      saveErrTarget: "Nepodarilo sa uložiť ({target}). Úložisko môže byť plné.",
      retryBtn: "Skúsiť uložiť znova",
      cancelRetry: "Zrušiť pokus",
      profileErr: "V inej karte je aktívny iný hráč — zápis bol zastavený, tvoj rozpracovaný koncept zostal zachovaný.",
      crestTarget: "Mestský erb",
      crestSteps: { shape: "1. Tvar", pattern: "2. Vzor", colors: "3. Farby", symbol: "4. Symbol" },
      picSteps: { scene: "1. Obloha", motif: "2. Motív", colors: "3. Farby", frame: "4. Rámik" },
      nextStepBtn: "Ďalší krok →",
      chalColors: { "#ef8528": "Oranžová", "#4f8ed8": "Modrá", "#50a353": "Zelená", "#8e52b5": "Fialová", "#4ca35a": "Zelená", "#e87838": "Oranžová", "#ef9a30": "Oranžová", "#65b36a": "Zelená", "#8e51b3": "Fialová", "#f29bb2": "Ružová", "#787c84": "Sivá", "#46a3a0": "Tyrkysová", "#4a93c9": "Modrá", "#ef7a36": "Oranžová", "#3b667a": "Tmavomodrá", "#dc6954": "Červená", "#e5a93b": "Žltá", "#3988c9": "Modrá", "#e8b33b": "Žltá", "#3d5fa8": "Modrá", "#488f9e": "Tyrkysová", "#d95742": "Červená", "#2b8b9c": "Tyrkysová", "#cf8c32": "Hnedožltá" },
      chalShapes: { heart: "Srdce", star: "Hviezda", house: "Domček", leaf: "List", boat: "Loďka", flag: "Vlajka", cloud: "Oblak", bird: "Vtáčik", wave: "Vlna", spiral: "Špirála", note: "Nota" },
      flagLabel: "Vlajka v meste",
      labels: {
        shape: "Tvar štítu", pattern: "Vzor", c1: "Farba 1", c2: "Farba 2", sym: "Symbol", border: "Okraj",
        sky: "Obloha", land: "Krajina", motif: "Hlavný motív", extra: "Doplnok", frame: "Rámik",
      },
      shapes: { shield: "Štít", round: "Kruh", banner: "Zástava", diamond: "Kosoštvorec" },
      patterns: { solid: "Jednofarebný", stripe_v: "Zvislé", stripe_h: "Vodorovné", diag: "Šikmé", quarters: "Štvrtiny", chevron: "Krokva" },
      borders: { plain: "Jemný", gold: "Zlatý", double: "Dvojitý" },
      symbols: { star: "Hviezda", sun: "Slnko", tree: "Strom", book: "Kniha", note: "Nota", heart: "Srdce", anchor: "Kotva", compass: "Kompas", crown: "Koruna", rocket: "Raketa", owl: "Sova", palette: "Paleta" },
      skies: { sunny: "Slnečno", sunset: "Západ", night: "Noc", dawn: "Úsvit" },
      lands: { hills: "Kopce", sea: "More", meadow: "Lúka", mountains: "Hory" },
      motifs: { house: "Domček", tree: "Strom", boat: "Loďka", flower: "Kvet", castle: "Hrad", balloon: "Balón", lighthouse: "Maják", rainbow: "Dúha", planet: "Planéta", island: "Ostrov" },
      extras: { sun: "Slnko", clouds: "Oblaky", birds: "Vtáky", stars: "Hviezdy", moon: "Mesiac", butterflies: "Motýle" },
      frames: { wood: "Drevo", gold: "Zlato", teal: "Tyrkys", carved: "Vyrezávaný", royal: "Kráľovský" },
      colors: { teal: "Tyrkysová", gold: "Zlatá", coral: "Koralová", sky: "Nebeská", meadow: "Lúčna", berry: "Malinová", royal: "Kráľovská", amber: "Jantárová", mint: "Mätová", ivory: "Slonovinová", plum: "Slivková" },
      chal: {
        mix: "Aká farba vznikne, keď zmiešaš tieto dve?",
        tempWarm: "Ktorá farba je teplá (ako slnko a oheň)?",
        tempCool: "Ktorá farba je studená (ako voda a ľad)?",
        sym: "Ktorý obrázok je súmerný (ľavá a pravá strana sú rovnaké)?",
        pat: "Ktorá farba pokračuje vo vzore?",
        ok: "Výborne! Trafiť to bolo super.",
        no: "Nevadí, skús si to pozrieť — správna možnosť svieti zeleno.",
        next: "Ďalšia výzva",
        unlocked: "Odomkli sa ti nové farby, motívy a rámiky!",
        why: {
          mix_orange: "Červená + žltá dávajú veselú oranžovú.",
          mix_green: "Modrá + žltá vytvárajú sviežu zelenú.",
          mix_purple: "Červená + modrá spolu vytvoria fialovú.",
          mix_pink: "Červená s bielou zosvetlie na ružovú.",
          temp_warm: "Oranžová hreje ako západ slnka a oheň.",
          temp_cool: "Modrá chladí ako more, dážď alebo ľad.",
          temp_sun: "Žltá patrí medzi teplé slnečné farby.",
          temp_sea: "Tyrkysovo-modrá pripomína chladnú vodu.",
          sym_heart: "Srdce má rovnakú ľavú aj pravú polovicu.",
          sym_star: "Hviezda sa dá zložiť presne napoly.",
          sym_house: "Domček so strechou uprostred je súmerný.",
          sym_leaf: "List má uprostred žilku, obe strany sú rovnaké.",
          pat_ab: "Farby sa striedajú stále dokola: prvá, druhá, prvá, druhá.",
          pat_aab: "Vzor sa opakuje po trojiciach: dve zlaté a jedna tyrkysová.",
          pat_abc: "Striedajú sa tri farby stále v tom istom poradí.",
          pat_alt: "Po zlatej nasleduje znova tyrkysová.",
        },
      },
      wallAction: "Obraz",
      wallVerb: "Maľovať",
      bakerTab: "🥖 Pekár",
      bakerIntro: "Vďaka za pomoc pekárovi! Vytvor pre pekáreň slávnostnú vývesku — mestský erb a vlajka zostanú bez zmeny.",
      bakerTarget: "Pekárova výveska",
      saveBaker: "🥖 Uložiť vývesku pekára",
      savedBaker: "Výveska pekára je uložená! Už visí nad pekárňou a uvidíš ju aj v Knihe receptov a Kronike.",
      savedBakerNoBakery: "Výveska pekára je uložená! Uvidíš ju v Knihe receptov aj v Kronike.",
      bakerKronikaBtn: "📖 Pozrieť v Kronike",
      bakerMapBtn: "🥖 Pozrieť nad pekárňou",
      bakerMotifLabel: "Pekársky motív",
      bakerMotifs: { bread: "Chlieb", pretzel: "Praclík", croissant: "Maslový rožok", wheat: "Klas", cake: "Koláčik" },
    },
    en: {
      title: "Art Studio",
      mapTitle: "Art Studio (house 26)",
      openBtn: "Open Art Studio",
      bannerSub: "Crest: {crest} · Pictures: {n}/3 · Tier {t}",
      crestReady: "ready",
      crestNone: "not yet",
      close: "Close",
      back: "Back",
      tabs: { crest: "Town crest", picture: "Home picture", challenge: "Colours & shapes" },
      crestIntro: "Pick colours, a pattern, and a symbol. Your flag will wave across town!",
      picIntro: "Build a picture and hang it on the living room wall of House 06.",
      chalIntro: "Guess the colour or shape — zero penalty! Correct answers unlock more motifs.",
      saveCrest: "💾 Save crest & flag",
      savedCrest: "Crest saved! Your flag now waves across town and in the Chronicle.",
      savePic: "🖼️ Hang in House 06",
      savedPic: "Your picture is now hanging on the living room wall!",
      takeDown: "Take down",
      takenDown: "Picture tucked away in your gallery.",
      random: "🎲 Random",
      slot: "Picture {n}",
      tierChip: "Tier · {t}/3",
      nextChip: "Next {n}: {h}/{k}",
      maxChip: "All unlocked!",
      saveErr: "Could not save. Storage may be full.",
      saveErrTarget: "Could not save ({target}). Storage may be full.",
      retryBtn: "Try saving again",
      cancelRetry: "Cancel",
      profileErr: "Another player is active in another tab — saving was stopped, and your draft is still safe.",
      crestTarget: "Town crest",
      crestSteps: { shape: "1. Shape", pattern: "2. Pattern", colors: "3. Colours", symbol: "4. Symbol" },
      picSteps: { scene: "1. Sky", motif: "2. Motif", colors: "3. Colours", frame: "4. Frame" },
      nextStepBtn: "Next step →",
      chalColors: { "#ef8528": "Orange", "#4f8ed8": "Blue", "#50a353": "Green", "#8e52b5": "Purple", "#4ca35a": "Green", "#e87838": "Orange", "#ef9a30": "Orange", "#65b36a": "Green", "#8e51b3": "Purple", "#f29bb2": "Pink", "#787c84": "Grey", "#46a3a0": "Teal", "#4a93c9": "Blue", "#ef7a36": "Orange", "#3b667a": "Dark blue", "#dc6954": "Red", "#e5a93b": "Yellow", "#3988c9": "Blue", "#e8b33b": "Yellow", "#3d5fa8": "Blue", "#488f9e": "Teal", "#d95742": "Red", "#2b8b9c": "Teal", "#cf8c32": "Ochre" },
      chalShapes: { heart: "Heart", star: "Star", house: "House", leaf: "Leaf", boat: "Boat", flag: "Flag", cloud: "Cloud", bird: "Bird", wave: "Wave", spiral: "Spiral", note: "Note" },
      flagLabel: "Town flag",
      labels: {
        shape: "Shield shape", pattern: "Pattern", c1: "Colour 1", c2: "Colour 2", sym: "Symbol", border: "Border",
        sky: "Sky", land: "Landscape", motif: "Main motif", extra: "Detail", frame: "Frame",
      },
      shapes: { shield: "Shield", round: "Round", banner: "Banner", diamond: "Diamond" },
      patterns: { solid: "Solid", stripe_v: "Vertical", stripe_h: "Horizontal", diag: "Diagonal", quarters: "Quarters", chevron: "Chevron" },
      borders: { plain: "Soft", gold: "Gold", double: "Double" },
      symbols: { star: "Star", sun: "Sun", tree: "Tree", book: "Book", note: "Note", heart: "Heart", anchor: "Anchor", compass: "Compass", crown: "Crown", rocket: "Rocket", owl: "Owl", palette: "Palette" },
      skies: { sunny: "Sunny", sunset: "Sunset", night: "Night", dawn: "Dawn" },
      lands: { hills: "Hills", sea: "Sea", meadow: "Meadow", mountains: "Mountains" },
      motifs: { house: "House", tree: "Tree", boat: "Boat", flower: "Flower", castle: "Castle", balloon: "Balloon", lighthouse: "Lighthouse", rainbow: "Rainbow", planet: "Planet", island: "Island" },
      extras: { sun: "Sun", clouds: "Clouds", birds: "Birds", stars: "Stars", moon: "Moon", butterflies: "Butterflies" },
      frames: { wood: "Wood", gold: "Gold", teal: "Teal", carved: "Carved", royal: "Royal" },
      colors: { teal: "Teal", gold: "Gold", coral: "Coral", sky: "Sky", meadow: "Meadow", berry: "Berry", royal: "Royal", amber: "Amber", mint: "Mint", ivory: "Ivory", plum: "Plum" },
      chal: {
        mix: "Which colour do you get by mixing these two?",
        tempWarm: "Which colour feels warm (like sun and fire)?",
        tempCool: "Which colour feels cool (like water and ice)?",
        sym: "Which picture is symmetrical (same on left and right)?",
        pat: "Which colour comes next in the pattern?",
        ok: "Great job! You spotted it.",
        no: "No worries — look at the glowing green option.",
        next: "Next challenge",
        unlocked: "New colours, motifs, and frames unlocked!",
        why: {
          mix_orange: "Red + yellow mix into bright orange.",
          mix_green: "Blue + yellow make fresh green.",
          mix_purple: "Red + blue mix together into purple.",
          mix_pink: "Red + white soften into pink.",
          temp_warm: "Orange feels warm like sunset and fire.",
          temp_cool: "Blue feels cool like sea water or ice.",
          temp_sun: "Yellow is a warm sunny colour.",
          temp_sea: "Teal-blue reminds us of cool water.",
          sym_heart: "A heart matches on both left and right sides.",
          sym_star: "A star folds cleanly in half.",
          sym_house: "A house with a centred roof is symmetrical.",
          sym_leaf: "A leaf matches on both sides of its vein.",
          pat_ab: "The two colours alternate over and over.",
          pat_aab: "The pattern repeats: two gold, then one teal.",
          pat_abc: "Three colours repeat in the same order.",
          pat_alt: "After gold comes teal again.",
        },
      },
      wallAction: "Picture",
      wallVerb: "Paint",
      bakerTab: "🥖 Baker",
      bakerIntro: "Thanks for helping the baker! Craft a festive bakery sign — your town flag stays unchanged.",
      bakerTarget: "Baker's sign",
      saveBaker: "🥖 Save baker's sign",
      savedBaker: "Baker's sign saved! It now hangs above the bakery and appears in your Cookbook and Chronicle.",
      savedBakerNoBakery: "Baker's sign saved! You can now see it in the Cookbook and the Chronicle.",
      bakerKronikaBtn: "📖 Open Chronicle",
      bakerMapBtn: "🥖 See above the bakery",
      bakerMotifLabel: "Bakery motif",
      bakerMotifs: { bread: "Bread", pretzel: "Pretzel", croissant: "Croissant", wheat: "Wheat", cake: "Cupcake" },
    },
    de: {
      title: "Malatelier",
      mapTitle: "Malatelier (Haus 26)",
      openBtn: "Atelier öffnen",
      bannerSub: "Wappen: {crest} · Bilder: {n}/3 · Stufe {t}",
      crestReady: "fertig",
      crestNone: "noch offen",
      close: "Schließen",
      back: "Zurück",
      tabs: { crest: "Stadtwappen", picture: "Bild fürs Haus", challenge: "Farben & Formen" },
      crestIntro: "Wähle Farben, Muster und Symbol. Deine Flagge weht durch die Stadt!",
      picIntro: "Gestalte ein Bild und hänge es im Wohnzimmer von Haus 06 auf.",
      chalIntro: "Rate Farbe oder Form — ohne Strafe! Richtige Antworten schalten Motive frei.",
      saveCrest: "💾 Wappen speichern",
      savedCrest: "Wappen gespeichert! Deine Flagge weht nun in der Stadt.",
      savePic: "🖼️ In Haus 06 hängen",
      savedPic: "Dein Bild hängt jetzt im Wohnzimmer!",
      takeDown: "Abhängen",
      takenDown: "Bild in der Galerie aufbewahrt.",
      random: "🎲 Zufall",
      slot: "Bild {n}",
      tierChip: "Stufe · {t}/3",
      nextChip: "Bis {n}: {h}/{k}",
      maxChip: "Alles frei!",
      saveErr: "Speichern fehlgeschlagen. Der Speicher ist vielleicht voll.",
      saveErrTarget: "Speichern fehlgeschlagen ({target}). Der Speicher ist vielleicht voll.",
      retryBtn: "Erneut speichern",
      cancelRetry: "Abbrechen",
      profileErr: "In einem anderen Tab ist ein anderer Spieler aktiv — das Speichern wurde gestoppt, dein Entwurf bleibt erhalten.",
      crestTarget: "Stadtwappen",
      crestSteps: { shape: "1. Form", pattern: "2. Muster", colors: "3. Farben", symbol: "4. Symbol" },
      picSteps: { scene: "1. Himmel", motif: "2. Motiv", colors: "3. Farben", frame: "4. Rahmen" },
      nextStepBtn: "Nächster Schritt →",
      chalColors: { "#ef8528": "Orange", "#4f8ed8": "Blau", "#50a353": "Grün", "#8e52b5": "Lila", "#4ca35a": "Grün", "#e87838": "Orange", "#ef9a30": "Orange", "#65b36a": "Grün", "#8e51b3": "Lila", "#f29bb2": "Rosa", "#787c84": "Grau", "#46a3a0": "Türkis", "#4a93c9": "Blau", "#ef7a36": "Orange", "#3b667a": "Dunkelblau", "#dc6954": "Rot", "#e5a93b": "Gelb", "#3988c9": "Blau", "#e8b33b": "Gelb", "#3d5fa8": "Blau", "#488f9e": "Türkis", "#d95742": "Rot", "#2b8b9c": "Türkis", "#cf8c32": "Ocker" },
      chalShapes: { heart: "Herz", star: "Stern", house: "Haus", leaf: "Blatt", boat: "Boot", flag: "Flagge", cloud: "Wolke", bird: "Vogel", wave: "Welle", spiral: "Spirale", note: "Note" },
      flagLabel: "Stadtflagge",
      labels: {
        shape: "Schildform", pattern: "Muster", c1: "Farbe 1", c2: "Farbe 2", sym: "Symbol", border: "Rand",
        sky: "Himmel", land: "Landschaft", motif: "Hauptmotiv", extra: "Detail", frame: "Rahmen",
      },
      shapes: { shield: "Schild", round: "Rund", banner: "Banner", diamond: "Raute" },
      patterns: { solid: "Einfarbig", stripe_v: "Senkrecht", stripe_h: "Waagerecht", diag: "Diagonal", quarters: "Viertel", chevron: "Sparren" },
      borders: { plain: "Sanft", gold: "Gold", double: "Doppelt" },
      symbols: { star: "Stern", sun: "Sonne", tree: "Baum", book: "Buch", note: "Note", heart: "Herz", anchor: "Anker", compass: "Kompass", crown: "Krone", rocket: "Rakete", owl: "Eule", palette: "Palette" },
      skies: { sunny: "Sonnig", sunset: "Abendrot", night: "Nacht", dawn: "Morgen" },
      lands: { hills: "Hügel", sea: "Meer", meadow: "Wiese", mountains: "Berge" },
      motifs: { house: "Haus", tree: "Baum", boat: "Boot", flower: "Blume", castle: "Schloss", balloon: "Ballon", lighthouse: "Leuchtturm", rainbow: "Regenbogen", planet: "Planet", island: "Insel" },
      extras: { sun: "Sonne", clouds: "Wolken", birds: "Vögel", stars: "Sterne", moon: "Mond", butterflies: "Falter" },
      frames: { wood: "Holz", gold: "Gold", teal: "Türkis", carved: "Geschnitzt", royal: "Königlich" },
      colors: { teal: "Türkis", gold: "Gold", coral: "Koralle", sky: "Himmel", meadow: "Wiese", berry: "Beere", royal: "Königsblau", amber: "Bernstein", mint: "Minze", ivory: "Elfenbein", plum: "Pflaume" },
      chal: {
        mix: "Welche Farbe entsteht beim Mischen?",
        tempWarm: "Welche Farbe wirkt warm (wie Sonne und Feuer)?",
        tempCool: "Welche Farbe wirkt kalt (wie Wasser und Eis)?",
        sym: "Welches Bild ist symmetrisch?",
        pat: "Welche Farbe kommt als Nächstes?",
        ok: "Super! Genau richtig erkannt.",
        no: "Kein Problem — die richtige Farbe leuchtet grün.",
        next: "Nächste Aufgabe",
        unlocked: "Neue Farben, Motive und Rahmen freigeschaltet!",
        why: {
          mix_orange: "Rot + Gelb ergibt leuchtendes Orange.",
          mix_green: "Blau + Gelb ergibt frisches Grün.",
          mix_purple: "Rot + Blau ergibt Lila.",
          mix_pink: "Rot + Weiß wird zu Rosa.",
          temp_warm: "Orange wirkt warm wie ein Feuer.",
          temp_cool: "Blau wirkt kühl wie Meer und Eis.",
          temp_sun: "Gelb ist eine warme Sonnenfarbe.",
          temp_sea: "Blaugrün erinnert an kühles Wasser.",
          sym_heart: "Das Herz ist links und rechts gleich.",
          sym_star: "Der Stern lässt sich mittig falten.",
          sym_house: "Das Haus hat zwei gleiche Seiten.",
          sym_leaf: "Ein Blatt ist beidseitig gleich geformt.",
          pat_ab: "Beide Farben wechseln sich ab.",
          pat_aab: "Zwei Gold, dann ein Türkis.",
          pat_abc: "Drei Farben in fester Reihenfolge.",
          pat_alt: "Nach Gold folgt wieder Türkis.",
        },
      },
      wallAction: "Bild",
      wallVerb: "Malen",
      bakerTab: "🥖 Bäcker",
      bakerIntro: "Danke für deine Hilfe beim Bäcker! Gestalte ein Fest-Schild für die Bäckerei — die Stadtflagge bleibt gleich.",
      bakerTarget: "Bäckerschild",
      saveBaker: "🥖 Bäckerschild speichern",
      savedBaker: "Bäckerschild gespeichert! Es hängt jetzt über der Bäckerei und erscheint im Kochbuch und in der Chronik.",
      savedBakerNoBakery: "Bäckerschild gespeichert! Es erscheint jetzt im Kochbuch und in der Chronik.",
      bakerKronikaBtn: "📖 Zur Chronik",
      bakerMapBtn: "🥖 Über der Bäckerei ansehen",
      bakerMotifLabel: "Backmotiv",
      bakerMotifs: { bread: "Brot", pretzel: "Brezel", croissant: "Hörnchen", wheat: "Ähre", cake: "Küchlein" },
    },
    ru: {
      title: "Мастерская",
      mapTitle: "Мастерская (дом 26)",
      openBtn: "Открыть мастерскую",
      bannerSub: "Герб: {crest} · Картины: {n}/3 · Уровень {t}",
      crestReady: "готов",
      crestNone: "пока нет",
      close: "Закрыть",
      back: "Назад",
      tabs: { crest: "Герб города", picture: "Картина в дом", challenge: "Цвета и формы" },
      crestIntro: "Выбери цвета, узор и символ. Твой флаг будет развеваться в городе!",
      picIntro: "Собери картину и повесь её на стену гостиной в доме 06.",
      chalIntro: "Угадай цвет или форму — без штрафов! Верные ответы открывают новые мотивы.",
      saveCrest: "💾 Сохранить герб",
      savedCrest: "Герб сохранён! Флаг уже развевается в городе и в Хронике.",
      savePic: "🖼️ Повесить в доме 06",
      savedPic: "Картина уже висит на стене гостиной!",
      takeDown: "Снять картину",
      takenDown: "Картина сохранена в галерее.",
      random: "🎲 Случайно",
      slot: "Картина {n}",
      tierChip: "Уровень · {t}/3",
      nextChip: "До {n}: {h}/{k}",
      maxChip: "Всё открыто!",
      saveErr: "Не удалось сохранить. Память может быть заполнена.",
      saveErrTarget: "Не удалось сохранить ({target}). Память может быть заполнена.",
      retryBtn: "Повторить",
      cancelRetry: "Отмена",
      profileErr: "В другой вкладке активен другой игрок — запись остановлена, твой черновик сохранён.",
      crestTarget: "Герб города",
      crestSteps: { shape: "1. Форма", pattern: "2. Узор", colors: "3. Цвета", symbol: "4. Символ" },
      picSteps: { scene: "1. Небо", motif: "2. Образ", colors: "3. Цвета", frame: "4. Рама" },
      nextStepBtn: "Дальше →",
      chalColors: { "#ef8528": "Оранжевый", "#4f8ed8": "Синий", "#50a353": "Зелёный", "#8e52b5": "Фиолетовый", "#4ca35a": "Зелёный", "#e87838": "Оранжевый", "#ef9a30": "Оранжевый", "#65b36a": "Зелёный", "#8e51b3": "Фиолетовый", "#f29bb2": "Розовый", "#787c84": "Серый", "#46a3a0": "Бирюзовый", "#4a93c9": "Синий", "#ef7a36": "Оранжевый", "#3b667a": "Тёмно-синий", "#dc6954": "Красный", "#e5a93b": "Жёлтый", "#3988c9": "Синий", "#e8b33b": "Жёлтый", "#3d5fa8": "Синий", "#488f9e": "Бирюзовый", "#d95742": "Красный", "#2b8b9c": "Бирюзовый", "#cf8c32": "Охра" },
      chalShapes: { heart: "Сердце", star: "Звезда", house: "Домик", leaf: "Лист", boat: "Лодка", flag: "Флаг", cloud: "Облако", bird: "Птица", wave: "Волна", spiral: "Спираль", note: "Нота" },
      flagLabel: "Флаг города",
      labels: {
        shape: "Форма щита", pattern: "Узор", c1: "Цвет 1", c2: "Цвет 2", sym: "Символ", border: "Рамка",
        sky: "Небо", land: "Пейзаж", motif: "Главный образ", extra: "Деталь", frame: "Рама",
      },
      shapes: { shield: "Щит", round: "Круг", banner: "Знамя", diamond: "Ромб" },
      patterns: { solid: "Сплошной", stripe_v: "Вертик.", stripe_h: "Горизонт.", diag: "Косой", quarters: "Четверти", chevron: "Угол" },
      borders: { plain: "Мягкий", gold: "Золотой", double: "Двойной" },
      symbols: { star: "Звезда", sun: "Солнце", tree: "Дерево", book: "Книга", note: "Нота", heart: "Сердце", anchor: "Якорь", compass: "Компас", crown: "Корона", rocket: "Ракета", owl: "Сова", palette: "Палитра" },
      skies: { sunny: "Солнце", sunset: "Закат", night: "Ночь", dawn: "Рассвет" },
      lands: { hills: "Холмы", sea: "Море", meadow: "Луг", mountains: "Горы" },
      motifs: { house: "Домик", tree: "Дерево", boat: "Лодка", flower: "Цветок", castle: "Замок", balloon: "Шар", lighthouse: "Маяк", rainbow: "Радуга", planet: "Планета", island: "Остров" },
      extras: { sun: "Солнце", clouds: "Облака", birds: "Птицы", stars: "Звёзды", moon: "Луна", butterflies: "Бабочки" },
      frames: { wood: "Дерево", gold: "Золото", teal: "Бирюза", carved: "Резная", royal: "Царская" },
      colors: { teal: "Бирюзовый", gold: "Золотой", coral: "Коралл", sky: "Небесный", meadow: "Луговой", berry: "Ягодный", royal: "Синий", amber: "Янтарь", mint: "Мята", ivory: "Кремовый", plum: "Слива" },
      chal: {
        mix: "Какой цвет получится, если смешать эти два?",
        tempWarm: "Какой цвет тёплый (как солнце и огонь)?",
        tempCool: "Какой цвет холодный (как вода и лёд)?",
        sym: "Какой рисунок симметричен?",
        pat: "Какой цвет продолжит узор?",
        ok: "Отлично! Ты точно угадал.",
        no: "Ничего страшного — верный ответ горит зелёным.",
        next: "Следующая",
        unlocked: "Открылись новые цвета, мотивы и рамки!",
        why: {
          mix_orange: "Красный и жёлтый дают оранжевый.",
          mix_green: "Синий и жёлтый дают зелёный.",
          mix_purple: "Красный и синий дают фиолетовый.",
          mix_pink: "Красный с белым становится розовым.",
          temp_warm: "Оранжевый согревает, как огонь.",
          temp_cool: "Синий прохладный, как море и лёд.",
          temp_sun: "Жёлтый — тёплый солнечный цвет.",
          temp_sea: "Бирюзовый напоминает прохладную воду.",
          sym_heart: "Обе половинки сердца одинаковы.",
          sym_star: "Звезду можно сложить точно пополам.",
          sym_house: "Домик симметричен справа и слева.",
          sym_leaf: "Лист одинаков с обеих сторон.",
          pat_ab: "Два цвета чередуются по очереди.",
          pat_aab: "Повторяется: два золотых и бирюзовый.",
          pat_abc: "Три цвета идут в одном порядке.",
          pat_alt: "После золотого снова идёт бирюзовый.",
        },
      },
      wallAction: "Картина",
      wallVerb: "Рисовать",
      bakerTab: "🥖 Пекарь",
      bakerIntro: "Спасибо за помощь пекарю! Создай праздничную вывеску для пекарни — флаг города не изменится.",
      bakerTarget: "Вывеска пекаря",
      saveBaker: "🥖 Сохранить вывеску",
      savedBaker: "Вывеска сохранена! Она уже висит над пекарней и есть в Книге рецептов и в Хронике.",
      savedBakerNoBakery: "Вывеска сохранена! Теперь она есть в Книге рецептов и в Хронике.",
      bakerKronikaBtn: "📖 Открыть Хронику",
      bakerMapBtn: "🥖 Посмотреть над пекарней",
      bakerMotifLabel: "Знак пекарни",
      bakerMotifs: { bread: "Хлеб", pretzel: "Крендель", croissant: "Круассан", wheat: "Колос", cake: "Кекс" },
    },
    "zh-Hans": {
      title: "美术工坊",
      mapTitle: "美术工坊（26号楼）",
      openBtn: "打开工坊",
      bannerSub: "徽章：{crest} · 画作：{n}/3 · 等级 {t}",
      crestReady: "已完成",
      crestNone: "未制作",
      close: "关闭",
      back: "返回",
      tabs: { crest: "小镇徽章", picture: "小屋画作", challenge: "色彩与形状" },
      crestIntro: "选好颜色、花纹和图案，你的旗帜会在全镇迎风飘扬！",
      picIntro: "拼出一幅小画，挂在 06 号小屋客厅的墙上。",
      chalIntro: "猜一猜颜色和形状，答错不扣分！答对可解锁更多素材。",
      saveCrest: "💾 保存徽章和旗帜",
      savedCrest: "徽章已保存！旗帜已在小镇和编年史展示。",
      savePic: "🖼️ 挂到 06 号小屋",
      savedPic: "画作已经挂上客厅墙面啦！",
      takeDown: "取下画作",
      takenDown: "已收进你的画廊。",
      random: "🎲 随机",
      slot: "画作 {n}",
      tierChip: "等级 · {t}/3",
      nextChip: "下一级 {n}：{h}/{k}",
      maxChip: "全部已解锁！",
      saveErr: "未能保存，存储空间可能已满。",
      saveErrTarget: "未能保存（{target}），存储空间可能已满。",
      retryBtn: "重试保存",
      cancelRetry: "取消",
      profileErr: "另一个标签页中切换了其他玩家——已停止保存，你的草稿仍然保留。",
      crestTarget: "小镇徽章",
      crestSteps: { shape: "1. 盾形", pattern: "2. 花纹", colors: "3. 颜色", symbol: "4. 图案" },
      picSteps: { scene: "1. 天空", motif: "2. 主角", colors: "3. 颜色", frame: "4. 画框" },
      nextStepBtn: "下一步 →",
      chalColors: { "#ef8528": "橙色", "#4f8ed8": "蓝色", "#50a353": "绿色", "#8e52b5": "紫色", "#4ca35a": "绿色", "#e87838": "橙色", "#ef9a30": "橙色", "#65b36a": "绿色", "#8e51b3": "紫色", "#f29bb2": "粉色", "#787c84": "灰色", "#46a3a0": "青绿色", "#4a93c9": "蓝色", "#ef7a36": "橙色", "#3b667a": "深蓝色", "#dc6954": "红色", "#e5a93b": "黄色", "#3988c9": "蓝色", "#e8b33b": "黄色", "#3d5fa8": "蓝色", "#488f9e": "青绿色", "#d95742": "红色", "#2b8b9c": "青绿色", "#cf8c32": "赭黄色" },
      chalShapes: { heart: "爱心", star: "星星", house: "小屋", leaf: "树叶", boat: "小船", flag: "旗子", cloud: "云朵", bird: "小鸟", wave: "波浪", spiral: "螺旋", note: "音符" },
      flagLabel: "小镇旗帜",
      labels: {
        shape: "盾形", pattern: "花纹", c1: "颜色 1", c2: "颜色 2", sym: "图案", border: "边框",
        sky: "天空", land: "风景", motif: "主角", extra: "点缀", frame: "画框",
      },
      shapes: { shield: "盾牌", round: "圆形", banner: "旗帜", diamond: "菱形" },
      patterns: { solid: "纯色", stripe_v: "竖条", stripe_h: "横条", diag: "斜分", quarters: "四格", chevron: "山纹" },
      borders: { plain: "简洁", gold: "金边", double: "双边" },
      symbols: { star: "星星", sun: "太阳", tree: "大树", book: "书本", note: "音符", heart: "爱心", anchor: "船锚", compass: "指南针", crown: "皇冠", rocket: "火箭", owl: "猫头鹰", palette: "调色板" },
      skies: { sunny: "晴朗", sunset: "晚霞", night: "夜晚", dawn: "晨光" },
      lands: { hills: "山丘", sea: "大海", meadow: "草地", mountains: "雪山" },
      motifs: { house: "小屋", tree: "大树", boat: "小船", flower: "花朵", castle: "城堡", balloon: "热气球", lighthouse: "灯塔", rainbow: "彩虹", planet: "星球", island: "小岛" },
      extras: { sun: "太阳", clouds: "白云", birds: "飞鸟", stars: "星星", moon: "月亮", butterflies: "蝴蝶" },
      frames: { wood: "木框", gold: "金框", teal: "青框", carved: "雕花", royal: "皇家" },
      colors: { teal: "青绿", gold: "金色", coral: "珊瑚", sky: "天蓝", meadow: "草绿", berry: "莓粉", royal: "宝蓝", amber: "琥珀", mint: "薄荷", ivory: "象牙", plum: "梅紫" },
      chal: {
        mix: "这两种颜色混在一起会变成什么？",
        tempWarm: "哪种颜色让人感觉温暖（像阳光和火焰）？",
        tempCool: "哪种颜色让人感觉清凉（像海水和冰雪）？",
        sym: "哪一个图案是左右对称的？",
        pat: "下一个应该是什么颜色？",
        ok: "太棒了！你找对了。",
        no: "没关系，正确答案已亮起绿色。",
        next: "下一题",
        unlocked: "解锁了新的颜色、图案和画框！",
        why: {
          mix_orange: "红色 + 黄色 会调出橙色。",
          mix_green: "蓝色 + 黄色 会调出绿色。",
          mix_purple: "红色 + 蓝色 会调出紫色。",
          mix_pink: "红色 + 白色 会变成柔和的粉色。",
          temp_warm: "橙色像晚霞和火焰一样温暖。",
          temp_cool: "蓝色像大海和冰一样清凉。",
          temp_sun: "黄色是温暖的阳光色。",
          temp_sea: "青蓝色让人想到清凉的水。",
          sym_heart: "爱心左右两边一模一样。",
          sym_star: "星星可以整齐对折。",
          sym_house: "居中的小屋左右对称。",
          sym_leaf: "叶子中线两侧对称。",
          pat_ab: "两种颜色交替出现。",
          pat_aab: "按“金、金、青”循环。",
          pat_abc: "三种颜色按顺序重复。",
          pat_alt: "金色后面又是青绿色。",
        },
      },
      wallAction: "画作",
      wallVerb: "创作",
      bakerTab: "🥖 面包师",
      bakerIntro: "谢谢帮了面包师！为他的面包店做一块庆典招牌吧——不会改变小镇的旗帜。",
      bakerTarget: "面包师招牌",
      saveBaker: "🥖 保存面包师招牌",
      savedBaker: "招牌已保存！现已挂在面包店上方，并展示在食谱书和编年史中。",
      savedBakerNoBakery: "招牌已保存！已展示在食谱书和编年史中。",
      bakerKronikaBtn: "📖 查看编年史",
      bakerMapBtn: "🥖 去面包店上方看看",
      bakerMotifLabel: "烘焙图案",
      bakerMotifs: { bread: "面包", pretzel: "椒盐卷饼", croissant: "可颂", wheat: "麦穗", cake: "纸杯蛋糕" },
    },
    ja: {
      title: "アート工房",
      mapTitle: "アート工房（26番の家）",
      openBtn: "工房をひらく",
      bannerSub: "エンブレム：{crest} · 絵：{n}/3 · レベル {t}",
      crestReady: "できた",
      crestNone: "まだ",
      close: "とじる",
      back: "もどる",
      tabs: { crest: "町のエンブレム", picture: "おうちの絵", challenge: "色とかたち" },
      crestIntro: "色・もよう・マークをえらぼう。きみの旗が町じゅうではためくよ！",
      picIntro: "絵をかいて 06番のおうちのリビングのかべにかざろう。",
      chalIntro: "色やかたちをあてよう（ばつなし）。せいかいでパーツがふえるよ。",
      saveCrest: "💾 エンブレムをほぞん",
      savedCrest: "ほぞんできたよ！町とクロニクルに旗がでたよ。",
      savePic: "🖼️ おうちにかざる",
      savedPic: "リビングのかべにかざったよ！",
      takeDown: "はずす",
      takenDown: "ギャラリーにしまったよ。",
      random: "🎲 おまかせ",
      slot: "絵 {n}",
      tierChip: "レベル · {t}/3",
      nextChip: "つぎ {n}：{h}/{k}",
      maxChip: "ぜんぶひらいたよ！",
      saveErr: "ほぞんできませんでした。容量がいっぱいかもしれません。",
      saveErrTarget: "ほぞんできませんでした（{target}）。容量がいっぱいかもしれません。",
      retryBtn: "もういちど",
      cancelRetry: "やめる",
      profileErr: "べつのタブでちがうプレイヤーが開かれています。ほぞんをとめましたが、下書きは残っています。",
      crestTarget: "町のエンブレム",
      crestSteps: { shape: "1. かたち", pattern: "2. もよう", colors: "3. いろ", symbol: "4. マーク" },
      picSteps: { scene: "1. そら", motif: "2. しゅやく", colors: "3. いろ", frame: "4. わく" },
      nextStepBtn: "つぎへ →",
      chalColors: { "#ef8528": "オレンジ", "#4f8ed8": "あお", "#50a353": "みどり", "#8e52b5": "むらさき", "#4ca35a": "みどり", "#e87838": "オレンジ", "#ef9a30": "オレンジ", "#65b36a": "みどり", "#8e51b3": "むらさき", "#f29bb2": "ピンク", "#787c84": "はいいろ", "#46a3a0": "あおみどり", "#4a93c9": "あお", "#ef7a36": "オレンジ", "#3b667a": "こんいろ", "#dc6954": "あか", "#e5a93b": "きいろ", "#3988c9": "あお", "#e8b33b": "きいろ", "#3d5fa8": "あお", "#488f9e": "あおみどり", "#d95742": "あか", "#2b8b9c": "あおみどり", "#cf8c32": "おうどいろ" },
      chalShapes: { heart: "ハート", star: "ほし", house: "おうち", leaf: "はっぱ", boat: "ふね", flag: "はた", cloud: "くも", bird: "とり", wave: "なみ", spiral: "うずまき", note: "おんぷ" },
      flagLabel: "町の旗",
      labels: {
        shape: "たてのかたち", pattern: "もよう", c1: "色 1", c2: "色 2", sym: "マーク", border: "ふち",
        sky: "そら", land: "けしき", motif: "しゅやく", extra: "かざり", frame: "がくぶち",
      },
      shapes: { shield: "たて", round: "まる", banner: "はた", diamond: "ひし" },
      patterns: { solid: "むじ", stripe_v: "たてわけ", stripe_h: "よこわけ", diag: "ななめ", quarters: "よつわり", chevron: "やまがた" },
      borders: { plain: "シンプル", gold: "きんいろ", double: "ふたえ" },
      symbols: { star: "ほし", sun: "たいよう", tree: "き", book: "ほん", note: "おんぷ", heart: "ハート", anchor: "いかり", compass: "コンパス", crown: "おうかん", rocket: "ロケット", owl: "ふくろう", palette: "パレット" },
      skies: { sunny: "はれ", sunset: "ゆうやけ", night: "よる", dawn: "あさやけ" },
      lands: { hills: "おか", sea: "うみ", meadow: "そうげん", mountains: "やま" },
      motifs: { house: "おうち", tree: "き", boat: "ふね", flower: "はな", castle: "おしろ", balloon: "ききゅう", lighthouse: "とうだい", rainbow: "にじ", planet: "わくせい", island: "しま" },
      extras: { sun: "たいよう", clouds: "くも", birds: "とり", stars: "ほし", moon: "つき", butterflies: "ちょう" },
      frames: { wood: "き", gold: "きん", teal: "あおみどり", carved: "ちょうこく", royal: "おうけ" },
      colors: { teal: "あおみどり", gold: "きん", coral: "さんご", sky: "そら", meadow: "みどり", berry: "ベリー", royal: "あお", amber: "こはく", mint: "ミント", ivory: "クリーム", plum: "むらさき" },
      chal: {
        mix: "この2つの色をまぜると何色になるかな？",
        tempWarm: "あたたかく感じる色（太陽や火）はどれ？",
        tempCool: "すずしく感じる色（海や氷）はどれ？",
        sym: "左右がおなじかたち（たいしょう）はどれ？",
        pat: "つぎにならぶ色はどれかな？",
        ok: "すごい！大せいかい。",
        no: "だいじょうぶ。みどり色に光ったこたえを見てみよう。",
        next: "つぎのもんだい",
        unlocked: "あたらしい色・パーツ・がくぶちがふえたよ！",
        why: {
          mix_orange: "あか＋きいろ＝オレンジになるよ。",
          mix_green: "あお＋きいろ＝みどりになるよ。",
          mix_purple: "あか＋あお＝むらさきになるよ。",
          mix_pink: "あか＋しろ＝ピンクになるよ。",
          temp_warm: "オレンジは火のようにあたたかいよ。",
          temp_cool: "あおは海や氷のようにすずしいよ。",
          temp_sun: "きいろは太陽のようにあたたかい色。",
          temp_sea: "あおみどりは冷たい水を連想するよ。",
          sym_heart: "ハートは左右おなじかたちだよ。",
          sym_star: "ほしはまんなかでぴったりおれるよ。",
          sym_house: "まんなかのおうちは左右おなじだよ。",
          sym_leaf: "はっぱはすじの左右がおなじだよ。",
          pat_ab: "2つの色がこうごにならんでいるよ。",
          pat_aab: "きん・きん・あおみどりのくりかえし。",
          pat_abc: "3つの色が同じじゅんばんにならぶよ。",
          pat_alt: "きんのつぎはまたあおみどりだよ。",
        },
      },
      wallAction: "絵",
      wallVerb: "えがく",
      bakerTab: "🥖 パン屋",
      bakerIntro: "パン屋さんのお手伝いありがとう！お祝いの看板を作ろう。町の旗は変わりません。",
      bakerTarget: "パン屋の看板",
      saveBaker: "🥖 看板をほぞん",
      savedBaker: "ほぞんできたよ！パン屋の上にかかって、レシピ帳と年代記にものったよ。",
      savedBakerNoBakery: "ほぞんできたよ！レシピ帳と年代記にものったよ。",
      bakerKronikaBtn: "📖 年代記をみる",
      bakerMapBtn: "🥖 パン屋の上で見る",
      bakerMotifLabel: "パンのマーク",
      bakerMotifs: { bread: "パン", pretzel: "プレッツェル", croissant: "クロワッサン", wheat: "麦のほ", cake: "カップケーキ" },
    },
    hi: {
      title: "कला स्टूडियो",
      mapTitle: "कला स्टूडियो (घर 26)",
      openBtn: "स्टूडियो खोलो",
      bannerSub: "चिह्न: {crest} · चित्र: {n}/3 · स्तर {t}",
      crestReady: "तैयार",
      crestNone: "अभी नहीं",
      close: "बंद करें",
      back: "वापस",
      tabs: { crest: "नगर चिह्न", picture: "घर का चित्र", challenge: "रंग और आकार" },
      crestIntro: "रंग, डिज़ाइन और प्रतीक चुनो। तुम्हारा झंडा पूरे नगर में लहराएगा!",
      picIntro: "एक सुंदर चित्र बनाओ और घर 06 की बैठक की दीवार पर सजाओ।",
      chalIntro: "रंग या आकार पहचानो — कोई दंड नहीं! सही जवाब से नए डिज़ाइन खुलेंगे।",
      saveCrest: "💾 चिह्न व झंडा सहेजो",
      savedCrest: "चिह्न सहेजा गया! झंडा अब नगर और नगर कथा में दिख रहा है।",
      savePic: "🖼️ घर 06 में लगाओ",
      savedPic: "तुम्हारा चित्र बैठक की दीवार पर लग गया!",
      takeDown: "हटाओ",
      takenDown: "चित्र गैलरी में रख दिया गया।",
      random: "🎲 अपने आप",
      slot: "चित्र {n}",
      tierChip: "स्तर · {t}/3",
      nextChip: "अगला {n}: {h}/{k}",
      maxChip: "सब खुल गया!",
      saveErr: "सहेजा नहीं जा सका। जगह भरी हो सकती है।",
      saveErrTarget: "सहेजा नहीं जा सका ({target})। जगह भरी हो सकती है।",
      retryBtn: "फिर से सहेजो",
      cancelRetry: "रद्द करें",
      profileErr: "किसी दूसरे टैब में दूसरा खिलाड़ी सक्रिय है — सहेजना रोक दिया गया, तुम्हारा ड्राफ़्ट सुरक्षित है।",
      crestTarget: "नगर चिह्न",
      crestSteps: { shape: "1. आकार", pattern: "2. डिज़ाइन", colors: "3. रंग", symbol: "4. प्रतीक" },
      picSteps: { scene: "1. आसमान", motif: "2. चित्र", colors: "3. रंग", frame: "4. फ्रेम" },
      nextStepBtn: "अगला चरण →",
      chalColors: { "#ef8528": "नारंगी", "#4f8ed8": "नीला", "#50a353": "हरा", "#8e52b5": "बैंगनी", "#4ca35a": "हरा", "#e87838": "नारंगी", "#ef9a30": "नारंगी", "#65b36a": "हरा", "#8e51b3": "बैंगनी", "#f29bb2": "गुलाबी", "#787c84": "स्लेटी", "#46a3a0": "फ़िरोज़ी", "#4a93c9": "नीला", "#ef7a36": "नारंगी", "#3b667a": "गहरा नीला", "#dc6954": "लाल", "#e5a93b": "पीला", "#3988c9": "नीला", "#e8b33b": "पीला", "#3d5fa8": "नीला", "#488f9e": "फ़िरोज़ी", "#d95742": "लाल", "#2b8b9c": "फ़िरोज़ी", "#cf8c32": "गेरुआ" },
      chalShapes: { heart: "दिल", star: "तारा", house: "घर", leaf: "पत्ता", boat: "नाव", flag: "झंडा", cloud: "बादल", bird: "पक्षी", wave: "लहर", spiral: "चक्र", note: "स्वर" },
      flagLabel: "नगर का झंडा",
      labels: {
        shape: "ढाल आकार", pattern: "डिज़ाइन", c1: "रंग 1", c2: "रंग 2", sym: "प्रतीक", border: "किनारा",
        sky: "आसमान", land: "दृश्य", motif: "मुख्य चित्र", extra: "सजावट", frame: "फ्रेम",
      },
      shapes: { shield: "ढाल", round: "गोल", banner: "पताका", diamond: "हीरा" },
      patterns: { solid: "सादा", stripe_v: "खड़ी", stripe_h: "लेटी", diag: "तिरछी", quarters: "चार भाग", chevron: "तीर" },
      borders: { plain: "हल्का", gold: "सुनहरा", double: "दोहरा" },
      symbols: { star: "तारा", sun: "सूरज", tree: "पेड़", book: "किताब", note: "स्वर", heart: "दिल", anchor: "लंगर", compass: "दिशासूचक", crown: "ताज", rocket: "रॉकेट", owl: "उल्लू", palette: "रंग-पट्ट" },
      skies: { sunny: "धूप", sunset: "शाम", night: "रात", dawn: "सुबह" },
      lands: { hills: "पहाड़ी", sea: "समुद्र", meadow: "मैदान", mountains: "पर्वत" },
      motifs: { house: "घर", tree: "पेड़", boat: "नाव", flower: "फूल", castle: "किला", balloon: "गुब्बारा", lighthouse: "प्रकाशस्तंभ", rainbow: "इंद्रधनुष", planet: "ग्रह", island: "द्वीप" },
      extras: { sun: "सूरज", clouds: "बादल", birds: "पक्षी", stars: "तारे", moon: "चाँद", butterflies: "तितलियाँ" },
      frames: { wood: "लकड़ी", gold: "सोना", teal: "नीला-हरा", carved: "नक्काशी", royal: "शाही" },
      colors: { teal: "फ़िरोज़ी", gold: "सुनहरा", coral: "मूँगा", sky: "आसमानी", meadow: "हरा", berry: "जामुनी", royal: "गहरा नीला", amber: "केसरिया", mint: "पुदीना", ivory: "क्रीम", plum: "बैंगनी" },
      chal: {
        mix: "इन दो रंगों को मिलाने से कौन-सा रंग बनेगा?",
        tempWarm: "कौन-सा रंग गर्म लगता है (सूरज और आग जैसा)?",
        tempCool: "कौन-सा रंग ठंडा लगता है (पानी और बर्फ जैसा)?",
        sym: "कौन-सा आकार दोनों तरफ एक जैसा (सममित) है?",
        pat: "इस क्रम में अगला रंग कौन-सा होगा?",
        ok: "शाबाश! बिल्कुल सही जवाब।",
        no: "कोई बात नहीं — सही विकल्प हरे रंग में दिख रहा है।",
        next: "अगली चुनौती",
        unlocked: "नए रंग, चित्र और फ्रेम खुल गए!",
        why: {
          mix_orange: "लाल + पीला मिलकर नारंगी बनाते हैं।",
          mix_green: "नीला + पीला मिलकर हरा बनाते हैं।",
          mix_purple: "लाल + नीला मिलकर बैंगनी बनाते हैं।",
          mix_pink: "लाल + सफ़ेद मिलकर गुलाबी बनाते हैं।",
          temp_warm: "नारंगी रंग आग और शाम की तरह गर्म है।",
          temp_cool: "नीला रंग पानी और बर्फ की तरह ठंडा है।",
          temp_sun: "पीला सूरज की तरह गर्म रंग है।",
          temp_sea: "नीला-हरा ठंडे पानी की याद दिलाता है।",
          sym_heart: "दिल के बाएँ और दाएँ हिस्से बराबर हैं।",
          sym_star: "तारे को बीच से बराबर मोड़ा जा सकता है।",
          sym_house: "घर दोनों तरफ से एक जैसा है।",
          sym_leaf: "पत्ती बीच की रेखा के दोनों ओर समान है।",
          pat_ab: "दो रंग बारी-बारी से आते हैं।",
          pat_aab: "दो सुनहरे, फिर एक फ़िरोज़ी का क्रम है।",
          pat_abc: "तीन रंग एक ही क्रम में दोहराए जाते हैं।",
          pat_alt: "सुनहरे के बाद फिर फ़िरोज़ी आता है।",
        },
      },
      wallAction: "चित्र",
      wallVerb: "बनाओ",
      bakerTab: "🥖 नानबाई",
      bakerIntro: "नानबाई की मदद के लिए शुक्रिया! उसकी दुकान के लिए एक उत्सव चिह्न बनाओ — यह नगर के झंडे को नहीं बदलेगा।",
      bakerTarget: "नानबाई का चिह्न",
      saveBaker: "🥖 नानबाई का चिह्न सहेजो",
      savedBaker: "नानबाई का चिह्न सहेजा गया! अब यह बेकरी के ऊपर टंगा है और व्यंजन पुस्तक व नगर कथा में दिख रहा है।",
      savedBakerNoBakery: "नानबाई का चिह्न सहेजा गया! अब यह व्यंजन पुस्तक और नगर कथा में दिख रहा है।",
      bakerKronikaBtn: "📖 नगर कथा में देखो",
      bakerMapBtn: "🥖 बेकरी के ऊपर देखो",
      bakerMotifLabel: "रोटी-बेकरी का प्रतीक",
      bakerMotifs: { bread: "रोटी", pretzel: "ब्रेज़ेल", croissant: "क्रोइसैन", wheat: "गेहूँ", cake: "कपकेक" },
    },
  };

  const COPY_V52 = {
    sk: {
      unsavedChip: "Neuložený koncept",
      conflictTitle: "Novšia verzia v inej karte",
      conflictArtBody: "V inej karte je uložený iný {slot} ({live}). Tvoj návrh má ({mine}). Nič sa neprepísalo.",
      conflictItemBody: "V inej karte bola uložená iná verzia ({target}: {live}). Tvoj návrh má ({mine}). Nič sa neprepísalo.",
      conflictCopyBtn: "Uložiť môj návrh do {copy}",
      conflictKeepBtn: "Ponechať novšiu verziu",
      conflictOverwriteBtn: "Nahradiť mojou verziou",
      conflictCopiedMsg: "Tvoj návrh je uložený ako kópia v {copy}! Pôvodný {slot} zostal zachovaný.",
      conflictKeptMsg: "Ponechaná je novšia verzia ({live}).",
      savedOlderMsg: "Uložená je staršia voľba ({saved}). Aktuálna voľba ({current}) ešte čaká na uloženie.",
      saveCurrentBtn: "Uložiť teraz: {current}",
      savedNamedMsg: "Uložené: {saved}.",
    },
    en: {
      unsavedChip: "Unsaved draft",
      conflictTitle: "Newer version in another tab",
      conflictArtBody: "Another tab saved a different {slot} ({live}). Your draft has ({mine}). Nothing was overwritten.",
      conflictItemBody: "Another tab saved a different {target} ({live}). Your draft has ({mine}). Nothing was overwritten.",
      conflictCopyBtn: "Save my draft to {copy}",
      conflictKeepBtn: "Keep newer version",
      conflictOverwriteBtn: "Replace with my version",
      conflictCopiedMsg: "Your draft was saved as a copy in {copy}! The original {slot} was kept safe.",
      conflictKeptMsg: "Kept the newer version ({live}).",
      savedOlderMsg: "Saved the older choice ({saved}). Your current choice ({current}) still waits to be saved.",
      saveCurrentBtn: "Save now: {current}",
      savedNamedMsg: "Saved: {saved}.",
    },
    de: {
      unsavedChip: "Nicht gespeicherter Entwurf",
      conflictTitle: "Neuere Version in einem anderen Tab",
      conflictArtBody: "In einem anderen Tab liegt ein anderes {slot} ({live}). Dein Entwurf hat ({mine}). Nichts wurde überschrieben.",
      conflictItemBody: "In einem anderen Tab liegt ein anderes {target} ({live}). Dein Entwurf hat ({mine}). Nichts wurde überschrieben.",
      conflictCopyBtn: "Meinen Entwurf in {copy} speichern",
      conflictKeepBtn: "Neuere Version behalten",
      conflictOverwriteBtn: "Mit meiner Version ersetzen",
      conflictCopiedMsg: "Dein Entwurf wurde als Kopie in {copy} gespeichert! Das ursprüngliche {slot} blieb erhalten.",
      conflictKeptMsg: "Die neuere Version ({live}) wurde behalten.",
      savedOlderMsg: "Die ältere Auswahl ({saved}) wurde gespeichert. Deine aktuelle Auswahl ({current}) wartet noch.",
      saveCurrentBtn: "Jetzt speichern: {current}",
      savedNamedMsg: "Gespeichert: {saved}.",
    },
    ru: {
      unsavedChip: "Несохранённый черновик",
      conflictTitle: "Более новая версия в другой вкладке",
      conflictArtBody: "В другой вкладке сохранена другая {slot} ({live}). В твоём черновике ({mine}). Ничего не перезаписано.",
      conflictItemBody: "В другой вкладке сохранена другая версия ({target}: {live}). Твой черновик ({mine}). Ничего не перезаписано.",
      conflictCopyBtn: "Сохранить мой вариант в {copy}",
      conflictKeepBtn: "Оставить новую версию",
      conflictOverwriteBtn: "Заменить моим вариантом",
      conflictCopiedMsg: "Твой вариант сохранён копией в {copy}! Исходная {slot} сохранена.",
      conflictKeptMsg: "Оставлена более новая версия ({live}).",
      savedOlderMsg: "Сохранена более старая версия ({saved}). Текущий выбор ({current}) ещё не сохранён.",
      saveCurrentBtn: "Сохранить сейчас: {current}",
      savedNamedMsg: "Сохранено: {saved}.",
    },
    "zh-Hans": {
      unsavedChip: "未保存的草稿",
      conflictTitle: "另一个标签页有较新版本",
      conflictArtBody: "另一个标签页保存了不同的{slot}（{live}）。你的草稿为（{mine}）。没有覆盖任何作品。",
      conflictItemBody: "另一个标签页保存了不同的{target}（{live}）。你的草稿为（{mine}）。没有覆盖任何作品。",
      conflictCopyBtn: "把我的草稿存到 {copy}",
      conflictKeepBtn: "保留较新版本",
      conflictOverwriteBtn: "用我的版本替换",
      conflictCopiedMsg: "你的草稿已另存到 {copy}！原来的{slot}已安全保留。",
      conflictKeptMsg: "已保留较新版本（{live}）。",
      savedOlderMsg: "已保存旧选择（{saved}）。当前选择（{current}）仍待保存。",
      saveCurrentBtn: "立即保存：{current}",
      savedNamedMsg: "已保存：{saved}。",
    },
    ja: {
      unsavedChip: "まだほぞんしていない下書き",
      conflictTitle: "べつのタブにあたらしいバージョン",
      conflictArtBody: "べつのタブにちがう{slot}（{live}）があります。きみの下書きは（{mine}）。うわがきしませんでした。",
      conflictItemBody: "べつのタブにちがう{target}（{live}）があります。きみの下書きは（{mine}）。うわがきしませんでした。",
      conflictCopyBtn: "下書きを {copy} にほぞん",
      conflictKeepBtn: "あたらしい方をのこす",
      conflictOverwriteBtn: "きみの作品におきかえる",
      conflictCopiedMsg: "きみの下書きを {copy} にコピーほぞんしました！もとの{slot}ものこっています。",
      conflictKeptMsg: "あたらしいバージョン（{live}）をのこしました。",
      savedOlderMsg: "まえのえらびかた（{saved}）をほぞんしました。いまのえらびかた（{current}）はまだほぞんされていません。",
      saveCurrentBtn: "いまほぞん：{current}",
      savedNamedMsg: "ほぞんしました：{saved}。",
    },
    hi: {
      unsavedChip: "बिना सहेजा ड्राफ़्ट",
      conflictTitle: "दूसरे टैब में नया संस्करण",
      conflictArtBody: "दूसरे टैब में अलग {slot} ({live}) सहेजा गया है। तुम्हारे ड्राफ़्ट में ({mine}) है। कुछ भी बदला नहीं गया।",
      conflictItemBody: "दूसरे टैब में अलग {target} ({live}) सहेजा गया है। तुम्हारे ड्राफ़्ट में ({mine}) है। कुछ भी बदला नहीं गया।",
      conflictCopyBtn: "मेरा ड्राफ़्ट {copy} में सहेजो",
      conflictKeepBtn: "नया संस्करण रखो",
      conflictOverwriteBtn: "मेरे संस्करण से बदलो",
      conflictCopiedMsg: "तुम्हारा ड्राफ़्ट {copy} में कॉपी के रूप में सहेजा गया! पहले वाला {slot} सुरक्षित है।",
      conflictKeptMsg: "नया संस्करण ({live}) सुरक्षित रखा गया।",
      savedOlderMsg: "पुराना विकल्प ({saved}) सहेजा गया। तुम्हारा मौजूदा विकल्प ({current}) अभी सहेजा नहीं गया।",
      saveCurrentBtn: "अभी सहेजो: {current}",
      savedNamedMsg: "सहेजा गया: {saved}।",
    },
  };

  let deps = {
    read: () => null,
    write: async () => false,
    onArtChange: () => {},
  };
  let activeDialog = null;
  const atelierSessionsByProfile = new Map();

  function getAtelierSession(ownerProfileId) {
    const key = ownerProfileId || "__default__";
    let sess = atelierSessionsByProfile.get(key);
    if (!sess) {
      sess = {
        crestDraft: null,
        crestDirty: false,
        crestBase: undefined,
        bakerDraft: null,
        bakerDirty: false,
        bakerBase: undefined,
        artDrafts: {},
        dirtyArts: new Set(),
        artBases: {},
        activeSlotId: null,
        queue: typeof MestoZapis !== "undefined" ? MestoZapis.createRetryQueue({ ownerProfileId }) : null,
        lastErrorReason: "",
        conflictState: null,
        staleNotices: {},
        activeHooks: null,
      };
      atelierSessionsByProfile.set(key, sess);
    }
    return sess;
  }

  function canonObj(obj) {
    if (!obj || typeof obj !== "object") return null;
    return typeof MestoZapis !== "undefined" && MestoZapis.canonical
      ? MestoZapis.canonical(obj)
      : JSON.stringify(obj);
  }

  function canonicalArt(a) {
    if (!a || typeof a !== "object") return null;
    return canonObj({ id: a.id, sky: a.sky, land: a.land, motif: a.motif, extra: a.extra, c1: a.c1, c2: a.c2, frame: a.frame });
  }

  function canonicalCrest(c) {
    if (!c || typeof c !== "object") return null;
    return canonObj({ shape: c.shape, pattern: c.pattern, c1: c.c1, c2: c.c2, sym: c.sym, border: c.border });
  }

  function canonicalBaker(b) {
    if (!b || typeof b !== "object") return null;
    return canonObj({ shape: b.shape, c1: b.c1, c2: b.c2, motif: b.motif });
  }

  function liveRawGalleryIds(priebeh) {
    const rawG = Array.isArray(priebeh?.atelier?.gallery) ? priebeh.atelier.gallery : [];
    const ids = new Set();
    for (const item of rawG) {
      const unpacked = typeof AtelierRules.unpackArt === "function" ? AtelierRules.unpackArt(item) : item;
      const gid = typeof unpacked === "string" ? unpacked.split("|")[0] : unpacked?.id;
      if (gid && typeof gid === "string") ids.add(gid);
    }
    return ids;
  }

  function liveArtFor(priebeh, slotId) {
    if (!priebeh || typeof priebeh !== "object" || !slotId) return null;
    if (!liveRawGalleryIds(priebeh).has(slotId)) return null;
    return AtelierRules.readState(priebeh).gallery.find((g) => g.id === slotId) || null;
  }

  function liveArtCanonical(priebeh, slotId) {
    return canonicalArt(liveArtFor(priebeh, slotId));
  }

  function liveCrestCanonical(priebeh) {
    if (!priebeh?.atelier?.crestSaved) return null;
    return canonicalCrest(AtelierRules.readState(priebeh).crest);
  }

  function liveBakerCanonical(priebeh) {
    return canonicalBaker(AtelierRules.readBakerSign(priebeh));
  }

  function findFreeArtSlot(priebeh, excludeId) {
    const used = liveRawGalleryIds(priebeh);
    for (const sid of AtelierRules.GALLERY_SLOTS) {
      if (sid !== excludeId && !used.has(sid)) return sid;
    }
    return null;
  }

  function uiCode(state) {
    const raw = state?.nastavenia?.jazykRozhrania || state?.nastavenia?.jazyk || "sk";
    return Object.hasOwn(COPY, raw) ? raw : (raw === "sk" ? "sk" : "en");
  }

  function textFor(code) {
    return Object.assign({}, COPY[code] || COPY.en, COPY_V52[code] || COPY_V52.en);
  }

  function priebehFrom(s) {
    return s?.priebeh && typeof s.priebeh === "object" ? s.priebeh : s;
  }

  function hasEarlyAccess(s) {
    const p = priebehFrom(s);
    return typeof AtelierRules !== "undefined" ? AtelierRules.hasEarlyAccess(p) : Boolean(p && p.prvyDom == null);
  }

  function hasArtHouse(s) {
    const p = priebehFrom(s);
    return typeof AtelierRules !== "undefined" ? AtelierRules.hasArtHouse(p) : false;
  }

  function mapTitle(code) {
    return textFor(code).mapTitle;
  }

  function progressBannerText(state, code) {
    const t = textFor(code);
    if (typeof AtelierRules === "undefined") return "";
    const st = AtelierRules.readState(state?.priebeh);
    const rawGallery = Array.isArray(state?.priebeh?.atelier?.gallery) ? state.priebeh.atelier.gallery : [];
    const seenIds = new Set();
    let unnamedCount = 0;
    for (const item of rawGallery) {
      const unpacked = typeof AtelierRules.unpackArt === "function" ? AtelierRules.unpackArt(item) : item;
      const gid = typeof unpacked === "string" ? unpacked.split("|")[0] : unpacked?.id;
      if (gid && typeof gid === "string") seenIds.add(gid);
      else if (item) unnamedCount += 1;
    }
    const maxGallery = Number(AtelierRules.MAX_GALLERY) || 3;
    const savedArtCount = Math.min(maxGallery, seenIds.size + unnamedCount);
    return t.bannerSub
      .replace("{crest}", st.crestSaved ? t.crestReady : t.crestNone)
      .replace("{n}", String(savedArtCount))
      .replace("{t}", String(st.tier));
  }

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function stopVoice() {
    if (typeof MestoHlas !== "undefined" && typeof MestoHlas.stop === "function") MestoHlas.stop();
  }

  function symIconFor(id) {
    return AtelierRules.SYMBOLS.find((s) => s.id === id)?.icon || "★";
  }

  function symSvgMini(kind, size = 56, showAxis = false) {
    const paths = {
      heart: `<path d="M50 82C16 58 14 26 35 24C44 23 48 31 50 35C52 31 56 23 65 24C86 26 84 58 50 82Z" fill="#dc6954"/>`,
      star: `<polygon points="50,12 60,38 88,38 65,55 74,82 50,65 26,82 35,55 12,38 40,38" fill="#e5a93b"/>`,
      house: `<rect x="26" y="48" width="48" height="34" fill="#f3e2be" stroke="#7c5c3e" stroke-width="3"/><polygon points="18,50 50,18 82,50" fill="#dc6954"/><rect x="43" y="62" width="14" height="20" fill="#7c5130"/>`,
      leaf: `<path d="M50 16C76 30 78 66 50 86C22 66 24 30 50 16Z" fill="#5a9a52"/><line x1="50" y1="22" x2="50" y2="84" stroke="#e9f5e1" stroke-width="3"/>`,
      boat: `<path d="M18 60H82L70 78H28Z" fill="#4a93c9"/><rect x="44" y="24" width="4" height="36" fill="#6b4426"/><polygon points="48,26 48,58 76,58" fill="#f7efdc"/>`,
      flag: `<rect x="24" y="16" width="5" height="68" fill="#6b4426"/><polygon points="29,20 80,28 29,48" fill="#dc6954"/>`,
      cloud: `<path d="M24 64C12 64 12 46 26 44C28 30 48 26 56 38C64 26 84 32 82 48C92 52 88 64 74 64Z" fill="#89bddc"/>`,
      bird: `<path d="M20 56Q40 24 78 44Q64 62 42 64Z" fill="#4a93c9"/><polygon points="78,44 90,48 76,54" fill="#e5a93b"/>`,
      wave: `<path d="M12 64Q28 30 48 56T86 42V76H12Z" fill="#2c84b4"/>`,
      spiral: `<path d="M50 50m-4 0a4 4 0 1 0 8 0a8 8 0 1 0 -16 0a14 14 0 1 0 28 0a22 22 0 1 0 -44 0" fill="none" stroke="#b84f78" stroke-width="5" stroke-linecap="round"/>`,
      note: `<circle cx="36" cy="68" r="11" fill="#1f7a6e"/><path d="M47 68V22L74 16V28L55 32V68z" fill="#1f7a6e"/>`,
    };
    const isSym = ["heart", "star", "house", "leaf"].includes(kind);
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">` +
      (paths[kind] || paths.star) +
      (showAxis && isSym ? `<line x1="50" y1="10" x2="50" y2="90" stroke="rgba(23,60,57,0.55)" stroke-width="2.4" stroke-dasharray="4 4"/>` : "") +
      `</svg>`;
  }

  function open(initialTab = "crest") {
    if (activeDialog?.open) return false;
    const initState = deps.read();
    if (!initState || !hasEarlyAccess(initState) || typeof AtelierRules === "undefined") return false;
    const code = uiCode(initState);
    const t = textFor(code);
    const initA = AtelierRules.readState(initState.priebeh);

    const ownerProfileId = typeof MestoZapis !== "undefined" ? MestoZapis.readTabProfileId() : null;
    const sess = getAtelierSession(ownerProfileId);
    const writeQueue = sess.queue;
    let lastErrorReason = sess.lastErrorReason || "";
    const setLastError = (reason) => {
      lastErrorReason = reason || "";
      sess.lastErrorReason = lastErrorReason;
    };

    const bakerUnlocked = AtelierRules.hasBakerStoryDone(initState.priebeh);
    let tab = (initialTab === "baker" && bakerUnlocked)
      ? "baker"
      : (["crest", "picture", "challenge"].includes(initialTab) ? initialTab : "crest");
    let crestStep = "shape";
    let picStep = "scene";

    const hasCrestPending = Boolean(sess.crestDirty || writeQueue?.has("crest"));
    if (!hasCrestPending || !sess.crestDraft) {
      sess.crestDraft = { ...initA.crest };
      sess.crestBase = liveCrestCanonical(initState.priebeh);
      sess.crestDirty = false;
    }
    let crestDraft = sess.crestDraft;

    const hasBakerPending = Boolean(sess.bakerDirty || writeQueue?.has("story:pekar"));
    if (!hasBakerPending || !sess.bakerDraft) {
      sess.bakerDraft = initA.bakerSign ? { ...initA.bakerSign } : { ...AtelierRules.DEFAULT_BAKER_SIGN };
      sess.bakerBase = liveBakerCanonical(initState.priebeh);
      sess.bakerDirty = false;
    }
    let bakerDraft = sess.bakerDraft;

    let artSlotId = (sess.activeSlotId && AtelierRules.GALLERY_SLOTS.includes(sess.activeSlotId))
      ? sess.activeSlotId
      : initA.activeArtId;
    const artDrafts = sess.artDrafts;
    for (const sid of AtelierRules.GALLERY_SLOTS) {
      const slotPending = Boolean(sess.dirtyArts.has(sid) || writeQueue?.has("art:" + sid));
      if (!slotPending || !artDrafts[sid]) {
        const found = liveArtFor(initState.priebeh, sid) || initA.gallery.find((g) => g.id === sid);
        artDrafts[sid] = found ? { ...found } : { ...AtelierRules.DEFAULT_ART, id: sid };
        sess.artBases[sid] = liveArtCanonical(initState.priebeh, sid);
        sess.dirtyArts.delete(sid);
      }
    }
    let statusMsg = "";
    let saving = false;

    let chalIdx = initA.nextChallengeIdx;
    let chalPicked = null;
    let chalSolved = false;
    let chalMsg = "";
    let chalUnlocked = false;

    const box = el("dialog", null, "predmet-trening hudba-dialog atelier-dialog");
    box.dataset.atelier = "1";
    box.lang = code;
    box.setAttribute("aria-label", t.title);

    const head = el("header", null, "kronika-hlava");
    const icon = (typeof FactoryWorkshop !== "undefined" && typeof FactoryWorkshop.picture === "function")
      ? FactoryWorkshop.picture("atelier")
      : el("span", "🎨", "obyvatel-znak");
    if (icon.classList.contains("fw-picture")) icon.classList.add("modul-hlava-ikona");
    icon.setAttribute("aria-hidden", "true");
    const h2 = el("h2", t.title);
    const closeX = el("button", "×", "zavri");
    closeX.type = "button";
    closeX.setAttribute("aria-label", t.close);
    head.append(icon, h2, closeX);

    const chipsBar = el("div", null, "hudba-odznaky");
    const tabsBar = el("nav", null, "kronika-taby hudba-taby");
    tabsBar.setAttribute("role", "tablist");
    const body = el("div", null, "kronika-telo atelier-telo");
    const foot = el("footer", null, "kronika-pata");
    const backBtn = el("button", t.back, "stavba-akcia");
    backBtn.type = "button";
    foot.append(backBtn);

    box.append(head, chipsBar, tabsBar, body, foot);

    const artSummary = (art) => {
      if (!art) return "";
      const sky = t.skies?.[art.sky] || art.sky;
      const motif = t.motifs?.[art.motif] || art.motif;
      return `${sky} · ${motif}`;
    };
    const crestSummary = (c) => {
      if (!c) return "";
      const sh = t.shapes?.[c.shape] || c.shape;
      const sym = t.symbols?.[c.sym] || c.sym;
      return `${sh} · ${sym}`;
    };
    const bakerSummary = (b) => {
      if (!b) return "";
      return t.bakerMotifs?.[b.motif] || b.motif;
    };
    const slotLabelOf = (sid) => {
      const idx = Math.max(0, AtelierRules.GALLERY_SLOTS.indexOf(sid));
      return t.slot.replace("{n}", String(idx + 1));
    };

    const markCrestEdited = () => {
      sess.crestDraft = crestDraft;
      const curC = canonicalCrest(crestDraft);
      const liveC = liveCrestCanonical((deps.read() || initState).priebeh);
      sess.crestDirty = curC !== liveC || Boolean(writeQueue?.has("crest"));
      if (sess.staleNotices.crest && curC === liveC) delete sess.staleNotices.crest;
    };
    const markBakerEdited = () => {
      sess.bakerDraft = bakerDraft;
      const curB = canonicalBaker(bakerDraft);
      const liveB = liveBakerCanonical((deps.read() || initState).priebeh);
      sess.bakerDirty = curB !== liveB || Boolean(writeQueue?.has("story:pekar"));
      if (sess.staleNotices["story:pekar"] && curB === liveB) delete sess.staleNotices["story:pekar"];
    };
    const markArtEdited = (sid = artSlotId) => {
      const curA = canonicalArt(artDrafts[sid]);
      const liveA = liveArtCanonical((deps.read() || initState).priebeh, sid);
      if (curA !== liveA || writeQueue?.has("art:" + sid)) sess.dirtyArts.add(sid);
      else sess.dirtyArts.delete(sid);
      if (sess.staleNotices["art:" + sid] && curA === liveA) delete sess.staleNotices["art:" + sid];
    };

    function notifySaved() {
      document.dispatchEvent(new Event("mesto:atelier"));
      deps.onArtChange?.();
    }

    function recordConflict(entry, detail) {
      const freshState = detail?.stav || deps.read() || initState;
      const freshP = freshState?.priebeh;
      const key = entry?.key || "";
      const snap = entry?.meta?.snap || null;
      if (key.startsWith("art:")) {
        const slotId = entry?.meta?.slotId || key.slice(4);
        sess.conflictState = {
          kind: "art",
          key,
          slotId,
          snap,
          liveItem: liveArtFor(freshP, slotId),
          freeSlotId: findFreeArtSlot(freshP, slotId),
        };
      } else if (key === "crest") {
        sess.conflictState = {
          kind: "crest",
          key,
          slotId: null,
          snap,
          liveItem: freshP?.atelier?.crestSaved ? AtelierRules.readState(freshP).crest : null,
          freeSlotId: null,
        };
      } else if (key === "story:pekar") {
        sess.conflictState = {
          kind: "baker",
          key,
          slotId: null,
          snap,
          liveItem: AtelierRules.readBakerSign(freshP),
          freeSlotId: null,
        };
      }
      setLastError("conflict");
      statusMsg = "";
    }

    async function persistQueued({ key, label, meta = null, apply, onOk }) {
      if (saving) return false;
      saving = true;
      const safeKey = key || "atelier:op";
      let info = null;
      let wr;
      try {
        wr = await MestoZapis.runStrictWrite(
          deps.write,
          (st) => {
            const res = apply(st);
            if (res === "konflikt") return "konflikt";
            if (res === false || res === null) return null;
            info = res;
            return st.priebeh;
          },
          ownerProfileId
        );
      } finally {
        saving = false;
      }
      if (wr.reason === "conflict") {
        const entryObj = {
          key: safeKey,
          label: label || "",
          ownerProfileId,
          meta,
          apply,
          onSuccess: (resInfo) => {
            onOk?.(resInfo);
            notifySaved();
          },
        };
        writeQueue?.set(entryObj);
        recordConflict(entryObj, wr.detail);
        sess.activeHooks?.render();
        return false;
      }
      if (wr.ok) {
        writeQueue?.remove(safeKey);
        if (sess.conflictState?.key === safeKey) sess.conflictState = null;
        if (!writeQueue || writeQueue.size() === 0) setLastError("");
        onOk?.(info);
        notifySaved();
        sess.activeHooks?.render();
        return true;
      }
      if (wr.reason === "noop") {
        writeQueue?.remove(safeKey);
        syncNoopKey(safeKey);
        if (sess.conflictState?.key === safeKey) sess.conflictState = null;
        if (!writeQueue || writeQueue.size() === 0) setLastError("");
        sess.activeHooks?.render();
        return false;
      }
      writeQueue?.set({
        key: safeKey,
        label: label || "",
        ownerProfileId,
        meta,
        apply,
        onSuccess: (resInfo) => {
          onOk?.(resInfo);
          notifySaved();
        },
      });
      setLastError(wr.reason);
      sess.activeHooks?.setStatusMsg("");
      sess.activeHooks?.render();
      return false;
    }

    function syncNoopKey(key) {
      if (key.startsWith("art:")) {
        writeQueue?.remove("takedown");
        const sid = key.slice(4);
        const freshP = (deps.read() || initState).priebeh;
        const liveC = liveArtCanonical(freshP, sid);
        sess.artBases[sid] = liveC;
        if (canonicalArt(sess.artDrafts[sid]) === liveC) {
          sess.dirtyArts.delete(sid);
          delete sess.staleNotices[key];
        }
      } else if (key === "crest") {
        const liveC = liveCrestCanonical((deps.read() || initState).priebeh);
        sess.crestBase = liveC;
        if (canonicalCrest(sess.crestDraft) === liveC) {
          sess.crestDirty = false;
          delete sess.staleNotices.crest;
        }
      } else if (key === "story:pekar") {
        const liveC = liveBakerCanonical((deps.read() || initState).priebeh);
        sess.bakerBase = liveC;
        if (canonicalBaker(sess.bakerDraft) === liveC) {
          sess.bakerDirty = false;
          delete sess.staleNotices["story:pekar"];
        }
      }
    }

    function bakerSavedMessage(st) {
      const hasBakery = AtelierRules.hasBakeryBuilt(st?.priebeh);
      return hasBakery ? t.savedBaker : (t.savedBakerNoBakery || t.savedBaker);
    }
    async function saveBakerAction(overrideBase = undefined) {
      const signSnap = MestoZapis.deepFreeze({ ...bakerDraft });
      const snapCanon = canonicalBaker(signSnap);
      const snapSum = bakerSummary(signSnap);
      const expectedBase = overrideBase !== undefined
        ? overrideBase
        : (sess.bakerBase !== undefined ? sess.bakerBase : liveBakerCanonical((deps.read() || initState).priebeh));
      await persistQueued({
        key: "story:pekar",
        label: t.bakerTarget,
        meta: { snap: signSnap, snapCanonical: snapCanon, snapSummary: snapSum },
        apply: (st) => {
          const liveCanon = liveBakerCanonical(st.priebeh);
          if (expectedBase !== undefined && liveCanon !== expectedBase && liveCanon !== snapCanon) return "konflikt";
          return AtelierRules.saveBakerSign(st.priebeh, signSnap) ? st.priebeh : null;
        },
        onOk: () => {
          const persistedCanon = liveBakerCanonical((deps.read() || initState).priebeh) || snapCanon;
          sess.bakerBase = persistedCanon;
          sess.conflictState = sess.conflictState?.key === "story:pekar" ? null : sess.conflictState;
          const curCanon = canonicalBaker(sess.bakerDraft);
          if (curCanon !== persistedCanon) {
            sess.bakerDirty = true;
            sess.staleNotices["story:pekar"] = { savedSummary: snapSum };
            sess.activeHooks?.setStatusMsg("");
          } else {
            sess.bakerDirty = false;
            delete sess.staleNotices["story:pekar"];
            sess.activeHooks?.setStatusMsg(bakerSavedMessage(deps.read()));
          }
        },
      });
    }

    async function saveCrestAction(overrideBase = undefined) {
      const crestSnapshot = MestoZapis.deepFreeze({ ...crestDraft });
      const snapCanon = canonicalCrest(crestSnapshot);
      const snapSum = crestSummary(crestSnapshot);
      const expectedBase = overrideBase !== undefined
        ? overrideBase
        : (sess.crestBase !== undefined ? sess.crestBase : liveCrestCanonical((deps.read() || initState).priebeh));
      await persistQueued({
        key: "crest",
        label: t.crestTarget,
        meta: { snap: crestSnapshot, snapCanonical: snapCanon, snapSummary: snapSum },
        apply: (st) => {
          const liveCanon = liveCrestCanonical(st.priebeh);
          if (expectedBase !== undefined && liveCanon !== expectedBase && liveCanon !== snapCanon) return "konflikt";
          return AtelierRules.saveCrest(st.priebeh, crestSnapshot) ? st.priebeh : null;
        },
        onOk: () => {
          const persistedCanon = liveCrestCanonical((deps.read() || initState).priebeh) || snapCanon;
          sess.crestBase = persistedCanon;
          sess.conflictState = sess.conflictState?.key === "crest" ? null : sess.conflictState;
          const curCanon = canonicalCrest(sess.crestDraft);
          if (curCanon !== persistedCanon) {
            sess.crestDirty = true;
            sess.staleNotices.crest = { savedSummary: snapSum };
            sess.activeHooks?.setStatusMsg("");
          } else {
            sess.crestDirty = false;
            delete sess.staleNotices.crest;
            sess.activeHooks?.setStatusMsg(t.savedCrest);
          }
        },
      });
    }

    async function saveArtAction(slotId = artSlotId, overrideBase = undefined) {
      const targetLabel = slotLabelOf(slotId);
      const snapshot = MestoZapis.deepFreeze({ ...artDrafts[slotId], id: slotId });
      const snapCanon = canonicalArt(snapshot);
      const snapSum = artSummary(snapshot);
      const expectedBase = overrideBase !== undefined
        ? overrideBase
        : (sess.artBases[slotId] !== undefined ? sess.artBases[slotId] : liveArtCanonical((deps.read() || initState).priebeh, slotId));
      await persistQueued({
        key: "art:" + snapshot.id,
        label: targetLabel,
        meta: { slotId: snapshot.id, snap: snapshot, snapCanonical: snapCanon, snapSummary: snapSum },
        apply: (st) => {
          const liveCanon = liveArtCanonical(st.priebeh, snapshot.id);
          if (expectedBase !== undefined && liveCanon !== expectedBase && liveCanon !== snapCanon) return "konflikt";
          return AtelierRules.savePicture(st.priebeh, snapshot, true) ? st.priebeh : null;
        },
        onOk: () => {
          writeQueue?.remove("takedown");
          const persistedCanon = liveArtCanonical((deps.read() || initState).priebeh, snapshot.id) || snapCanon;
          sess.artBases[snapshot.id] = persistedCanon;
          sess.conflictState = sess.conflictState?.key === "art:" + snapshot.id ? null : sess.conflictState;
          const curCanon = canonicalArt(sess.artDrafts[snapshot.id]);
          if (curCanon !== persistedCanon) {
            sess.dirtyArts.add(snapshot.id);
            sess.staleNotices["art:" + snapshot.id] = { savedSummary: snapSum };
            sess.activeHooks?.setStatusMsg("");
          } else {
            sess.dirtyArts.delete(snapshot.id);
            delete sess.staleNotices["art:" + snapshot.id];
            sess.activeHooks?.setStatusMsg(t.savedPic);
          }
        },
      });
    }

    function renderConflictBanner() {
      const cs = sess.conflictState;
      if (!cs) return null;
      const b = el("div", null, "zapis-konflikt-box hudba-chyba-ulozenia");
      b.dataset.atelierConflict = "1";
      b.setAttribute("role", "alert");
      b.append(el("strong", "⚠ " + t.conflictTitle));
      const liveText = cs.kind === "art"
        ? artSummary(cs.liveItem)
        : (cs.kind === "crest" ? crestSummary(cs.liveItem) : bakerSummary(cs.liveItem));
      const mineText = cs.kind === "art"
        ? artSummary(cs.snap)
        : (cs.kind === "crest" ? crestSummary(cs.snap) : bakerSummary(cs.snap));
      const bodyStr = cs.kind === "art"
        ? t.conflictArtBody.replace("{slot}", slotLabelOf(cs.slotId)).replace("{live}", liveText).replace("{mine}", mineText)
        : t.conflictItemBody.replace("{target}", cs.kind === "crest" ? t.crestTarget : t.bakerTarget).replace("{live}", liveText).replace("{mine}", mineText);
      b.append(el("p", bodyStr));
      if (cs.copyError) {
        const errP = el("p", "⚠ " + (cs.copyError === "profile_mismatch" ? t.profileErr : t.saveErr), "hudba-chyba-detail");
        errP.dataset.atelierCopyError = "1";
        b.append(errP);
      }
      const row = el("div", null, "atelier-akcie");
      if (cs.kind === "art" && cs.freeSlotId && cs.snap) {
        const copyBtn = el("button", t.conflictCopyBtn.replace("{copy}", slotLabelOf(cs.freeSlotId)), "stavba-akcia hlavne");
        copyBtn.type = "button";
        copyBtn.dataset.atelierConflictCopy = "1";
        copyBtn.addEventListener("click", async () => {
          if (saving) return;
          cs.copyError = "";
          const freeId = cs.freeSlotId;
          const copySnap = MestoZapis.deepFreeze({ ...cs.snap, id: freeId });
          const copyCanon = canonicalArt(copySnap);
          const origSlot = cs.slotId;
          const origKey = cs.key;
          const ok = await persistQueued({
            key: "art:" + freeId,
            label: slotLabelOf(freeId),
            meta: { slotId: freeId, snap: copySnap, snapCanonical: copyCanon, snapSummary: artSummary(copySnap) },
            apply: (st) => {
              if (liveRawGalleryIds(st.priebeh).has(freeId) && liveArtCanonical(st.priebeh, freeId) !== copyCanon) return "konflikt";
              return AtelierRules.savePicture(st.priebeh, copySnap, false) ? st.priebeh : null;
            },
            onOk: () => {
              writeQueue?.remove(origKey);
              sess.conflictState = null;
              const freshP = (deps.read() || initState).priebeh;
              sess.artBases[origSlot] = liveArtCanonical(freshP, origSlot);
              sess.dirtyArts.delete(origSlot);
              const freshOrig = liveArtFor(freshP, origSlot);
              if (freshOrig) sess.artDrafts[origSlot] = { ...freshOrig };
              delete sess.staleNotices[origKey];
              sess.artBases[freeId] = liveArtCanonical(freshP, freeId) || copyCanon;
              sess.artDrafts[freeId] = { ...(liveArtFor(freshP, freeId) || copySnap) };
              sess.dirtyArts.delete(freeId);
              sess.activeSlotId = freeId;
              sess.activeHooks?.setActiveSlot?.(freeId);
              if (!writeQueue || writeQueue.size() === 0) setLastError("");
              sess.activeHooks?.setStatusMsg(
                t.conflictCopiedMsg
                  .replace("{copy}", slotLabelOf(freeId))
                  .replace("{slot}", slotLabelOf(origSlot))
              );
            },
          });
          if (!ok && sess.conflictState === cs && lastErrorReason && lastErrorReason !== "conflict") {
            writeQueue?.remove("art:" + freeId);
            cs.copyError = lastErrorReason;
            sess.activeHooks?.render();
          }
        });
        row.append(copyBtn);
      }
      const keepBtn = el("button", t.conflictKeepBtn, "stavba-akcia" + (cs.freeSlotId ? "" : " hlavne"));
      keepBtn.type = "button";
      keepBtn.dataset.atelierConflictKeep = "1";
      keepBtn.addEventListener("click", () => {
        if (saving) return;
        writeQueue?.remove(cs.key);
        const freshP = (deps.read() || initState).priebeh;
        let keptLiveText = "";
        if (cs.kind === "art" && cs.slotId) {
          sess.artBases[cs.slotId] = liveArtCanonical(freshP, cs.slotId);
          const freshArt = liveArtFor(freshP, cs.slotId);
          if (freshArt) sess.artDrafts[cs.slotId] = { ...freshArt };
          sess.dirtyArts.delete(cs.slotId);
          delete sess.staleNotices[cs.key];
          keptLiveText = artSummary(freshArt);
        } else if (cs.kind === "crest") {
          sess.crestBase = liveCrestCanonical(freshP);
          const freshCrest = freshP?.atelier?.crestSaved ? AtelierRules.readState(freshP).crest : null;
          crestDraft = { ...AtelierRules.readState(freshP).crest };
          sess.crestDraft = crestDraft;
          sess.crestDirty = false;
          delete sess.staleNotices.crest;
          keptLiveText = crestSummary(freshCrest);
        } else if (cs.kind === "baker") {
          sess.bakerBase = liveBakerCanonical(freshP);
          const freshB = AtelierRules.readBakerSign(freshP);
          bakerDraft = freshB ? { ...freshB } : { ...AtelierRules.DEFAULT_BAKER_SIGN };
          sess.bakerDraft = bakerDraft;
          sess.bakerDirty = false;
          delete sess.staleNotices["story:pekar"];
          keptLiveText = bakerSummary(freshB);
        }
        sess.conflictState = null;
        if (!writeQueue || writeQueue.size() === 0) setLastError("");
        statusMsg = t.conflictKeptMsg.replace("{live}", keptLiveText || liveText);
        render();
      });
      const owBtn = el("button", t.conflictOverwriteBtn, "stavba-akcia");
      owBtn.type = "button";
      owBtn.dataset.atelierConflictOverwrite = "1";
      owBtn.addEventListener("click", async () => {
        if (saving) return;
        cs.copyError = "";
        if (cs.kind === "art" && cs.slotId && cs.snap) {
          const liveBase = canonicalArt(cs.liveItem);
          const prevSnap = cs.snap;
          const prevCanon = canonicalArt(prevSnap);
          const prevSum = artSummary(prevSnap);
          const ok = await persistQueued({
            key: cs.key,
            label: slotLabelOf(cs.slotId),
            meta: { slotId: cs.slotId, snap: prevSnap, snapCanonical: prevCanon, snapSummary: prevSum },
            apply: (st) => {
              const lc = liveArtCanonical(st.priebeh, cs.slotId);
              if (lc !== liveBase && lc !== prevCanon) return "konflikt";
              return AtelierRules.savePicture(st.priebeh, prevSnap, true) ? st.priebeh : null;
            },
            onOk: () => {
              const persistedCanon = liveArtCanonical((deps.read() || initState).priebeh, cs.slotId) || prevCanon;
              sess.artBases[cs.slotId] = persistedCanon;
              sess.conflictState = null;
              const curCanon = canonicalArt(sess.artDrafts[cs.slotId]);
              if (curCanon !== persistedCanon) {
                sess.dirtyArts.add(cs.slotId);
                sess.staleNotices[cs.key] = { savedSummary: prevSum };
                sess.activeHooks?.setStatusMsg("");
              } else {
                sess.dirtyArts.delete(cs.slotId);
                delete sess.staleNotices[cs.key];
                sess.activeHooks?.setStatusMsg(t.savedPic);
              }
            },
          });
          if (!ok && sess.conflictState === cs && lastErrorReason && lastErrorReason !== "conflict") {
            cs.copyError = lastErrorReason;
            sess.activeHooks?.render();
          }
        } else if (cs.kind === "crest" && cs.snap) {
          const liveBase = canonicalCrest(cs.liveItem);
          const prevSnap = cs.snap;
          const prevCanon = canonicalCrest(prevSnap);
          const prevSum = crestSummary(prevSnap);
          const ok = await persistQueued({
            key: "crest",
            label: t.crestTarget,
            meta: { snap: prevSnap, snapCanonical: prevCanon, snapSummary: prevSum },
            apply: (st) => {
              const lc = liveCrestCanonical(st.priebeh);
              if (lc !== liveBase && lc !== prevCanon) return "konflikt";
              return AtelierRules.saveCrest(st.priebeh, prevSnap) ? st.priebeh : null;
            },
            onOk: () => {
              const persistedCanon = liveCrestCanonical((deps.read() || initState).priebeh) || prevCanon;
              sess.crestBase = persistedCanon;
              sess.conflictState = null;
              const curCanon = canonicalCrest(sess.crestDraft);
              if (curCanon !== persistedCanon) {
                sess.crestDirty = true;
                sess.staleNotices.crest = { savedSummary: prevSum };
                sess.activeHooks?.setStatusMsg("");
              } else {
                sess.crestDirty = false;
                delete sess.staleNotices.crest;
                sess.activeHooks?.setStatusMsg(t.savedCrest);
              }
            },
          });
          if (!ok && sess.conflictState === cs && lastErrorReason && lastErrorReason !== "conflict") {
            cs.copyError = lastErrorReason;
            sess.activeHooks?.render();
          }
        } else if (cs.kind === "baker" && cs.snap) {
          const liveBase = canonicalBaker(cs.liveItem);
          const prevSnap = cs.snap;
          const prevCanon = canonicalBaker(prevSnap);
          const prevSum = bakerSummary(prevSnap);
          const ok = await persistQueued({
            key: "story:pekar",
            label: t.bakerTarget,
            meta: { snap: prevSnap, snapCanonical: prevCanon, snapSummary: prevSum },
            apply: (st) => {
              const lc = liveBakerCanonical(st.priebeh);
              if (lc !== liveBase && lc !== prevCanon) return "konflikt";
              return AtelierRules.saveBakerSign(st.priebeh, prevSnap) ? st.priebeh : null;
            },
            onOk: () => {
              const persistedCanon = liveBakerCanonical((deps.read() || initState).priebeh) || prevCanon;
              sess.bakerBase = persistedCanon;
              sess.conflictState = null;
              const curCanon = canonicalBaker(sess.bakerDraft);
              if (curCanon !== persistedCanon) {
                sess.bakerDirty = true;
                sess.staleNotices["story:pekar"] = { savedSummary: prevSum };
                sess.activeHooks?.setStatusMsg("");
              } else {
                sess.bakerDirty = false;
                delete sess.staleNotices["story:pekar"];
                sess.activeHooks?.setStatusMsg(bakerSavedMessage(deps.read()));
              }
            },
          });
          if (!ok && sess.conflictState === cs && lastErrorReason && lastErrorReason !== "conflict") {
            cs.copyError = lastErrorReason;
            sess.activeHooks?.render();
          }
        }
      });
      row.append(keepBtn, owBtn);
      b.append(row);
      return b;
    }

    function renderStaleBanner(key, curSummary, onSaveNow) {
      const sn = sess.staleNotices[key];
      if (!sn) return null;
      const boxEl = el("div", null, "zapis-stary-oznam");
      boxEl.dataset.savedOlderNotice = "1";
      boxEl.setAttribute("role", "status");
      boxEl.append(el("p", t.savedOlderMsg.replace("{saved}", sn.savedSummary).replace("{current}", curSummary)));
      const btn = el("button", t.saveCurrentBtn.replace("{current}", curSummary), "stavba-akcia hlavne");
      btn.type = "button";
      btn.dataset.saveCurrentDraft = "1";
      btn.addEventListener("click", onSaveNow);
      boxEl.append(btn);
      return boxEl;
    }

    function renderErrBanner() {
      if (sess.conflictState) return renderConflictBanner();
      if (!writeQueue || writeQueue.size() === 0) return null;
      const b = el("div", null, "hudba-chyba-ulozenia");
      b.dataset.atelierSaveError = "1";
      b.setAttribute("role", "alert");
      const targets = writeQueue.labels().join(", ");
      const errText = lastErrorReason === "profile_mismatch"
        ? t.profileErr
        : (targets ? t.saveErrTarget.replace("{target}", targets) : t.saveErr);
      b.append(el("span", "⚠️ " + errText));
      const r = el("button", t.retryBtn, "stavba-akcia hlavne");
      r.type = "button";
      r.dataset.atelierRetry = "1";
      r.addEventListener("click", async () => {
        if (saving || r.disabled) return;
        saving = true;
        r.disabled = true;
        let res;
        try {
          res = await writeQueue.flush(deps.write, { atomic: false });
        } finally {
          saving = false;
        }
        if (Array.isArray(res.noopKeys)) {
          for (const nk of res.noopKeys) syncNoopKey(nk);
        }
        if (res.reason === "conflict") {
          recordConflict(res.conflictEntry, res.conflictDetail);
        } else {
          setLastError(res.ok ? "" : res.reason);
        }
        if (box.open) render();
      });
      const c = el("button", t.cancelRetry, "stavba-akcia");
      c.type = "button";
      c.dataset.atelierCancelRetry = "1";
      c.addEventListener("click", () => {
        if (saving) return;
        writeQueue.clear();
        sess.conflictState = null;
        setLastError("");
        render();
      });
      b.append(r, c);
      return b;
    }

    function makeIntro(text) {
      const p = el("p", text, "kronika-uvod atelier-uvod");
      return typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
        ? MestoHlas.attachExplanation(p, text, code, code)
        : p;
    }

    function chipGroup(labelText, items, currentId, onPick, renderLabel, isColor = false) {
      const sec = el("div", null, "atelier-skupina");
      sec.append(el("span", labelText, "atelier-stitok"));
      const row = el("div", null, "atelier-cipy");
      for (const it of items) {
        const b = el("button", isColor ? "" : "", isColor ? "atelier-farba" : "atelier-cip");
        if (!isColor) {
          const val = renderLabel(it);
          if (val && typeof val === "object" && val.html) {
            const ic = document.createElement("span");
            ic.className = "atelier-cip-ikona";
            ic.innerHTML = val.html;
            b.append(ic, el("span", val.label));
          } else {
            b.textContent = String(val ?? "");
          }
        }
        b.type = "button";
        b.dataset.atelierPick = it.id;
        b.setAttribute("aria-pressed", String(currentId === it.id));
        if (isColor) {
          b.style.background = it.hex;
          b.title = t.colors[it.id] || it.id;
          b.setAttribute("aria-label", t.colors[it.id] || it.id);
        }
        b.addEventListener("click", () => { if (it.id === currentId) return; onPick(it.id); render(); });
        row.append(b);
      }
      sec.append(row);
      return sec;
    }

    function pickRandom(list) {
      return list[Math.floor(Math.random() * list.length)].id;
    }

    function renderChips(cur) {
      const info = AtelierRules.nextUnlockInfo(cur.priebeh);
      const c1 = el("span", "🎨 " + t.tierChip.replace("{t}", String(info.tier)), "hudba-cip");
      const nextTxt = info.tier < 3
        ? t.nextChip.replace("{n}", String(info.nextTier)).replace("{h}", String(info.have)).replace("{k}", String(info.need))
        : t.maxChip;
      const c2 = el("span", nextTxt, "hudba-cip");
      chipsBar.replaceChildren(c1, c2);
    }

    function syncTabsGrid(count) {
      if (count === 4) {
        tabsBar.style.gridTemplateColumns = window.innerWidth >= 560
          ? "repeat(4, minmax(0, 1fr))"
          : "repeat(2, minmax(0, 1fr))";
      } else {
        tabsBar.style.gridTemplateColumns = "";
      }
    }

    function renderTabs(cur) {
      const ids = ["crest", "picture", "challenge"];
      if (AtelierRules.hasBakerStoryDone(cur?.priebeh)) ids.push("baker");
      syncTabsGrid(ids.length);
      const out = [];
      for (const id of ids) {
        const label = id === "baker" ? (t.bakerTab || "🥖 Pekár") : t.tabs[id];
        const b = el("button", label, "kronika-tab");
        b.type = "button";
        b.setAttribute("role", "tab");
        b.dataset.atelierTab = id;
        b.setAttribute("aria-selected", String(tab === id));
        b.addEventListener("click", () => {
          stopVoice();
          tab = id;
          statusMsg = "";
          render();
        });
        out.push(b);
      }
      tabsBar.replaceChildren(...out);
    }

    function drawMiniFlagInto(canvasEl, crest) {
      const g = canvasEl.getContext("2d");
      g.clearRect(0, 0, canvasEl.width, canvasEl.height);
      g.save();
      g.scale(2, 2);
      AtelierRules.drawFlagCanvas(g, crest, 2, 1, 32, 42, 0.7);
      g.restore();
    }

    function render() {
      const cur = deps.read() || initState;
      const aState = AtelierRules.readState(cur.priebeh);
      const tier = aState.tier;
      renderChips(cur);
      renderTabs(cur);

      const err = renderErrBanner();
      if (tab === "baker" && AtelierRules.hasBakerStoryDone(cur.priebeh)) {
        const wrap = el("div", null, "atelier-layout");
        const prevCol = el("div", null, "atelier-nahlad-stlpec");
        prevCol.append(makeIntro(t.bakerIntro));
        if (err) prevCol.append(err);
        const bakerStale = renderStaleBanner("story:pekar", bakerSummary(bakerDraft), () => saveBakerAction());
        if (bakerStale) prevCol.append(bakerStale);
        if (sess.bakerDirty || writeQueue?.has("story:pekar")) {
          const uc = el("span", "● " + t.unsavedChip, "zapis-neulozene-cip");
          uc.dataset.atelierUnsaved = "1";
          prevCol.append(uc);
        }

        const stage = el("div", null, "atelier-scena");
        const svgBox = el("div", null, "atelier-svg-obal");
        svgBox.dataset.atelierBakerPreview = "1";
        svgBox.innerHTML = AtelierRules.bakerSignSvg(bakerDraft, 126);
        stage.append(svgBox);
        prevCol.append(stage);

        const actRow = el("div", null, "atelier-akcie");
        const saveBtn = el("button", t.saveBaker, "stavba-akcia hlavne");
        saveBtn.type = "button";
        saveBtn.dataset.atelierSaveBaker = "1";
        saveBtn.addEventListener("click", () => saveBakerAction());
        const randBtn = el("button", t.random, "stavba-akcia");
        randBtn.type = "button";
        randBtn.dataset.atelierRandomBaker = "1";
        randBtn.addEventListener("click", () => {
          bakerDraft = {
            shape: AtelierRules.BAKER_SHAPES[Math.floor(Math.random() * AtelierRules.BAKER_SHAPES.length)],
            c1: AtelierRules.BAKER_COLORS[Math.floor(Math.random() * AtelierRules.BAKER_COLORS.length)],
            c2: AtelierRules.BAKER_COLORS[Math.floor(Math.random() * AtelierRules.BAKER_COLORS.length)],
            motif: pickRandom(AtelierRules.BAKER_MOTIFS),
          };
          markBakerEdited();
          statusMsg = "";
          render();
        });
        actRow.append(saveBtn, randBtn);
        if (aState.bakerSign && AtelierRules.hasBakeryBuilt(cur.priebeh)) {
          const mapBtn = el("button", t.bakerMapBtn, "stavba-akcia");
          mapBtn.type = "button";
          mapBtn.dataset.atelierBakerMap = "1";
          mapBtn.addEventListener("click", () => {
            box.close();
            window.aktivnyOstrov?.focusObject?.("07", 2.2);
            document.dispatchEvent(new CustomEvent("mesto:pekar-podakovanie"));
          });
          actRow.append(mapBtn);
        }
        if (aState.bakerSign && typeof MestoKronika !== "undefined" && MestoKronika.isUnlocked?.(deps.read())) {
          const krBtn = el("button", t.bakerKronikaBtn, "stavba-akcia");
          krBtn.type = "button";
          krBtn.dataset.atelierBakerKronika = "1";
          krBtn.addEventListener("click", () => {
            if (!MestoKronika.isUnlocked?.(deps.read())) return;
            box.close();
            MestoKronika.open("timeline");
          });
          actRow.append(krBtn);
        }
        prevCol.append(actRow);
        if (statusMsg && !sess.staleNotices["story:pekar"] && !sess.conflictState) {
          const okP = el("p", statusMsg, "atelier-sprava");
          okP.dataset.atelierStatus = "1";
          okP.setAttribute("role", "status");
          prevCol.append(okP);
        }

        const ctrlCol = el("div", null, "atelier-ovladanie-stlpec");
        const bakerShapes = AtelierRules.BAKER_SHAPES.map((id) => ({ id }));
        const bakerColors = AtelierRules.COLORS.filter((c) => AtelierRules.BAKER_COLORS.includes(c.id));
        ctrlCol.append(
          chipGroup(
            t.bakerMotifLabel,
            AtelierRules.BAKER_MOTIFS,
            bakerDraft.motif,
            (v) => { bakerDraft.motif = v; markBakerEdited(); statusMsg = ""; },
            (it) => it.icon + " " + (t.bakerMotifs[it.id] || it.id)
          ),
          chipGroup(
            t.labels.shape,
            bakerShapes,
            bakerDraft.shape,
            (v) => { bakerDraft.shape = v; markBakerEdited(); statusMsg = ""; },
            (it) => ({ html: AtelierRules.shapeMiniSvg ? AtelierRules.shapeMiniSvg(it.id, 20) : "", label: t.shapes[it.id] || it.id })
          ),
          chipGroup(
            t.labels.c1,
            bakerColors,
            bakerDraft.c1,
            (v) => { bakerDraft.c1 = v; markBakerEdited(); statusMsg = ""; },
            null,
            true
          ),
          chipGroup(
            t.labels.c2,
            bakerColors,
            bakerDraft.c2,
            (v) => { bakerDraft.c2 = v; markBakerEdited(); statusMsg = ""; },
            null,
            true
          )
        );
        wrap.append(prevCol, ctrlCol);
        body.replaceChildren(wrap);
        return;
      }

      if (tab === "crest") {
        const wrap = el("div", null, "atelier-layout");
        const prevCol = el("div", null, "atelier-nahlad-stlpec");
        prevCol.append(makeIntro(t.crestIntro));
        if (err) prevCol.append(err);
        const crestStale = renderStaleBanner("crest", crestSummary(crestDraft), () => saveCrestAction());
        if (crestStale) prevCol.append(crestStale);
        if (sess.crestDirty || writeQueue?.has("crest")) {
          const uc = el("span", "● " + t.unsavedChip, "zapis-neulozene-cip");
          uc.dataset.atelierUnsaved = "1";
          prevCol.append(uc);
        }

        const stage = el("div", null, "atelier-scena");
        const svgBox = el("div", null, "atelier-svg-obal");
        svgBox.innerHTML = AtelierRules.crestSvg(crestDraft, 126);
        const flagWrap = el("div", null, "atelier-vlajka-box");
        const fc = document.createElement("canvas");
        fc.width = 76;
        fc.height = 92;
        fc.className = "atelier-vlajka-canvas";
        drawMiniFlagInto(fc, crestDraft);
        flagWrap.append(fc, el("small", t.flagLabel));
        stage.append(svgBox, flagWrap);
        prevCol.append(stage);

        const actRow = el("div", null, "atelier-akcie");
        const saveBtn = el("button", t.saveCrest, "stavba-akcia hlavne");
        saveBtn.type = "button";
        saveBtn.dataset.atelierSaveCrest = "1";
        saveBtn.addEventListener("click", () => saveCrestAction());
        const randBtn = el("button", t.random, "stavba-akcia");
        randBtn.type = "button";
        randBtn.dataset.atelierRandomCrest = "1";
        randBtn.addEventListener("click", () => {
          crestDraft = {
            shape: pickRandom(AtelierRules.allowed(AtelierRules.SHAPES, tier)),
            pattern: pickRandom(AtelierRules.allowed(AtelierRules.PATTERNS, tier)),
            c1: pickRandom(AtelierRules.allowed(AtelierRules.COLORS, tier)),
            c2: pickRandom(AtelierRules.allowed(AtelierRules.COLORS, tier)),
            sym: pickRandom(AtelierRules.allowed(AtelierRules.SYMBOLS, tier)),
            border: pickRandom(AtelierRules.allowed(AtelierRules.BORDERS, tier)),
          };
          markCrestEdited();
          statusMsg = "";
          render();
        });
        actRow.append(saveBtn, randBtn);
        prevCol.append(actRow);
        if (statusMsg && !sess.staleNotices.crest && !sess.conflictState) {
          const okP = el("p", statusMsg, "atelier-sprava");
          okP.dataset.atelierStatus = "1";
          okP.setAttribute("role", "status");
          prevCol.append(okP);
        }

        const ctrlCol = el("div", null, "atelier-ovladanie-stlpec");
        const cSteps = ["shape", "pattern", "colors", "symbol"];
        const cBar = el("div", null, "atelier-kroky-bar");
        cBar.setAttribute("role", "tablist");
        for (const sid of cSteps) {
          const sb = el("button", t.crestSteps[sid], "atelier-krok-btn");
          sb.type = "button";
          sb.dataset.atelierCrestStep = sid;
          sb.setAttribute("aria-pressed", String(crestStep === sid));
          sb.addEventListener("click", () => { crestStep = sid; render(); });
          cBar.append(sb);
        }
        ctrlCol.append(cBar);
        if (crestStep === "shape") {
          ctrlCol.append(chipGroup(
            t.labels.shape, AtelierRules.allowed(AtelierRules.SHAPES, tier), crestDraft.shape,
            (v) => { crestDraft.shape = v; markCrestEdited(); statusMsg = ""; },
            (it) => ({ html: AtelierRules.shapeMiniSvg ? AtelierRules.shapeMiniSvg(it.id, 20) : "", label: t.shapes[it.id] || it.id })
          ));
        } else if (crestStep === "pattern") {
          ctrlCol.append(chipGroup(
            t.labels.pattern, AtelierRules.allowed(AtelierRules.PATTERNS, tier), crestDraft.pattern,
            (v) => { crestDraft.pattern = v; markCrestEdited(); statusMsg = ""; },
            (it) => ({ html: AtelierRules.patternMiniSvg ? AtelierRules.patternMiniSvg(it.id, crestDraft.c1, crestDraft.c2, 22) : "", label: t.patterns[it.id] || it.id })
          ));
        } else if (crestStep === "colors") {
          ctrlCol.append(
            chipGroup(t.labels.c1, AtelierRules.allowed(AtelierRules.COLORS, tier), crestDraft.c1, (v) => { crestDraft.c1 = v; markCrestEdited(); statusMsg = ""; }, null, true),
            chipGroup(t.labels.c2, AtelierRules.allowed(AtelierRules.COLORS, tier), crestDraft.c2, (v) => { crestDraft.c2 = v; markCrestEdited(); statusMsg = ""; }, null, true)
          );
        } else {
          ctrlCol.append(
            chipGroup(t.labels.sym, AtelierRules.allowed(AtelierRules.SYMBOLS, tier), crestDraft.sym, (v) => { crestDraft.sym = v; markCrestEdited(); statusMsg = ""; }, (it) => symIconFor(it.id) + " " + (t.symbols[it.id] || it.id)),
            chipGroup(t.labels.border, AtelierRules.allowed(AtelierRules.BORDERS, tier), crestDraft.border, (v) => { crestDraft.border = v; markCrestEdited(); statusMsg = ""; }, (it) => t.borders[it.id] || it.id)
          );
        }
        const cNextIdx = (cSteps.indexOf(crestStep) + 1) % cSteps.length;
        if (crestStep !== "symbol") {
          const nb = el("button", t.nextStepBtn, "stavba-akcia atelier-dalsi-krok");
          nb.type = "button";
          nb.dataset.atelierStepNext = "1";
          nb.addEventListener("click", () => { crestStep = cSteps[cNextIdx]; render(); });
          ctrlCol.append(nb);
        }
        wrap.append(prevCol, ctrlCol);
        body.replaceChildren(wrap);
        return;
      }

      if (tab === "picture") {
        const artDraft = artDrafts[artSlotId] || (artDrafts[artSlotId] = { ...AtelierRules.DEFAULT_ART, id: artSlotId });
        const wrap = el("div", null, "atelier-layout");
        const prevCol = el("div", null, "atelier-nahlad-stlpec");
        prevCol.append(makeIntro(t.picIntro));
        if (err) prevCol.append(err);
        const artStale = renderStaleBanner("art:" + artSlotId, artSummary(artDraft), () => saveArtAction(artSlotId));
        if (artStale) prevCol.append(artStale);
        if (sess.dirtyArts.has(artSlotId) || writeQueue?.has("art:" + artSlotId)) {
          const uc = el("span", "● " + t.unsavedChip, "zapis-neulozene-cip");
          uc.dataset.atelierUnsaved = "1";
          prevCol.append(uc);
        }

        const slotRow = el("div", null, "atelier-sloty");
        AtelierRules.GALLERY_SLOTS.forEach((sid, idx) => {
          const sb = el("button", t.slot.replace("{n}", String(idx + 1)), "atelier-cip");
          sb.type = "button";
          sb.dataset.atelierSlot = sid;
          sb.setAttribute("aria-pressed", String(artSlotId === sid));
          sb.addEventListener("click", () => {
            if (sid === artSlotId) return;
            artSlotId = sid;
            sess.activeSlotId = sid;
            statusMsg = "";
            render();
          });
          slotRow.append(sb);
        });
        prevCol.append(slotRow);

        const svgBox = el("div", null, "atelier-obraz-obal");
        svgBox.innerHTML = AtelierRules.pictureSvg(artDraft, 240, 180);
        prevCol.append(svgBox);

        const actRow = el("div", null, "atelier-akcie");
        const saveBtn = el("button", t.savePic, "stavba-akcia hlavne");
        saveBtn.type = "button";
        saveBtn.dataset.atelierSavePic = "1";
        saveBtn.addEventListener("click", () => saveArtAction(artSlotId));
        const randBtn = el("button", t.random, "stavba-akcia");
        randBtn.type = "button";
        randBtn.dataset.atelierRandomPic = "1";
        randBtn.addEventListener("click", () => {
          artDrafts[artSlotId] = {
            id: artSlotId,
            sky: pickRandom(AtelierRules.allowed(AtelierRules.SKIES, tier)),
            land: pickRandom(AtelierRules.allowed(AtelierRules.LANDS, tier)),
            motif: pickRandom(AtelierRules.allowed(AtelierRules.MOTIFS, tier)),
            extra: pickRandom(AtelierRules.allowed(AtelierRules.EXTRAS, tier)),
            c1: pickRandom(AtelierRules.allowed(AtelierRules.COLORS, tier)),
            c2: pickRandom(AtelierRules.allowed(AtelierRules.COLORS, tier)),
            frame: pickRandom(AtelierRules.allowed(AtelierRules.FRAMES, tier)),
          };
          markArtEdited(artSlotId);
          statusMsg = "";
          render();
        });
        actRow.append(saveBtn, randBtn);
        if (aState.hangInHome) {
          const tdBtn = el("button", t.takeDown, "stavba-akcia");
          tdBtn.type = "button";
          tdBtn.dataset.atelierTakedown = "1";
          tdBtn.addEventListener("click", () => {
            const targetLabel = slotLabelOf(artSlotId);
            persistQueued({
              key: "takedown",
              label: targetLabel,
              apply: (st) => (AtelierRules.setHangInHome(st.priebeh, false) ? st.priebeh : null),
              onOk: () => {
                if (writeQueue) {
                  for (const e of writeQueue.entries()) {
                    if (e.key.startsWith("art:")) writeQueue.remove(e.key);
                  }
                }
                if (sess.conflictState?.kind === "art") sess.conflictState = null;
                statusMsg = t.takenDown;
              },
            });
          });
          actRow.append(tdBtn);
        }
        prevCol.append(actRow);
        if (statusMsg && !sess.staleNotices["art:" + artSlotId] && !sess.conflictState) {
          const okP = el("p", statusMsg, "atelier-sprava");
          okP.dataset.atelierStatus = "1";
          okP.setAttribute("role", "status");
          prevCol.append(okP);
        }

        const ctrlCol = el("div", null, "atelier-ovladanie-stlpec");
        const pSteps = ["scene", "motif", "colors", "frame"];
        const pBar = el("div", null, "atelier-kroky-bar");
        pBar.setAttribute("role", "tablist");
        for (const sid of pSteps) {
          const sb = el("button", t.picSteps[sid], "atelier-krok-btn");
          sb.type = "button";
          sb.dataset.atelierPicStep = sid;
          sb.setAttribute("aria-pressed", String(picStep === sid));
          sb.addEventListener("click", () => { picStep = sid; render(); });
          pBar.append(sb);
        }
        ctrlCol.append(pBar);
        if (picStep === "scene") {
          ctrlCol.append(
            chipGroup(t.labels.sky, AtelierRules.allowed(AtelierRules.SKIES, tier), artDraft.sky, (v) => { artDraft.sky = v; markArtEdited(artSlotId); statusMsg = ""; }, (it) => t.skies[it.id] || it.id),
            chipGroup(t.labels.land, AtelierRules.allowed(AtelierRules.LANDS, tier), artDraft.land, (v) => { artDraft.land = v; markArtEdited(artSlotId); statusMsg = ""; }, (it) => t.lands[it.id] || it.id)
          );
        } else if (picStep === "motif") {
          ctrlCol.append(
            chipGroup(t.labels.motif, AtelierRules.allowed(AtelierRules.MOTIFS, tier), artDraft.motif, (v) => { artDraft.motif = v; markArtEdited(artSlotId); statusMsg = ""; }, (it) => t.motifs[it.id] || it.id),
            chipGroup(t.labels.extra, AtelierRules.allowed(AtelierRules.EXTRAS, tier), artDraft.extra, (v) => { artDraft.extra = v; markArtEdited(artSlotId); statusMsg = ""; }, (it) => t.extras[it.id] || it.id)
          );
        } else if (picStep === "colors") {
          ctrlCol.append(
            chipGroup(t.labels.c1, AtelierRules.allowed(AtelierRules.COLORS, tier), artDraft.c1, (v) => { artDraft.c1 = v; markArtEdited(artSlotId); statusMsg = ""; }, null, true),
            chipGroup(t.labels.c2, AtelierRules.allowed(AtelierRules.COLORS, tier), artDraft.c2, (v) => { artDraft.c2 = v; markArtEdited(artSlotId); statusMsg = ""; }, null, true)
          );
        } else {
          ctrlCol.append(
            chipGroup(t.labels.frame, AtelierRules.allowed(AtelierRules.FRAMES, tier), artDraft.frame, (v) => { artDraft.frame = v; markArtEdited(artSlotId); statusMsg = ""; }, (it) => t.frames[it.id] || it.id)
          );
        }
        const pNextIdx = (pSteps.indexOf(picStep) + 1) % pSteps.length;
        if (picStep !== "frame") {
          const nb = el("button", t.nextStepBtn, "stavba-akcia atelier-dalsi-krok");
          nb.type = "button";
          nb.dataset.atelierStepNext = "1";
          nb.addEventListener("click", () => { picStep = pSteps[pNextIdx]; render(); });
          ctrlCol.append(nb);
        }
        wrap.append(prevCol, ctrlCol);
        body.replaceChildren(wrap);
        return;
      }

      // Challenge tab ("Farby a tvary")
      const ch = AtelierRules.CHALLENGES[chalIdx % AtelierRules.CHALLENGES.length];
      const promptKey = ch.type === "temp" ? (ch.target === "warm" ? "tempWarm" : "tempCool") : (ch.type === "symmetry" ? "sym" : (ch.type === "pattern" ? "pat" : "mix"));
      const nodes = [makeIntro(t.chalIntro)];
      if (err) nodes.push(err);
      const card = el("div", null, "atelier-vyzva-karta");
      card.dataset.atelierChallenge = ch.id;
      const pEl = el("h3", t.chal[promptKey], "atelier-vyzva-otazka");
      card.append(typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
        ? MestoHlas.attachExplanation(pEl, t.chal[promptKey], code, code)
        : pEl);

      const vis = el("div", null, "atelier-vyzva-ukazka");
      if (ch.type === "mix") {
        const s1 = el("span", null, "atelier-kruh"); s1.style.background = ch.a;
        const s2 = el("span", null, "atelier-kruh"); s2.style.background = ch.b;
        vis.append(s1, el("span", "+", "atelier-znak"), s2, el("span", "=", "atelier-znak"), el("span", "?", "atelier-otaznik"));
      } else if (ch.type === "pattern") {
        for (const colId of ch.seq) {
          const sq = el("span", null, "atelier-kruh maly");
          sq.style.background = AtelierRules.colorHex(colId);
          vis.append(sq);
        }
        vis.append(el("span", "?", "atelier-otaznik"));
      } else if (ch.type === "symmetry") {
        vis.append(el("span", "↔", "atelier-znak"));
      } else {
        vis.append(el("span", ch.target === "warm" ? "☀" : "❄", "atelier-znak"));
      }
      card.append(vis);

      const optsRow = el("div", null, "atelier-vyzva-moznosti");
      ch.options.forEach((optVal, i) => {
        const ob = el("button", null, "atelier-moznost");
        ob.type = "button";
        ob.dataset.atelierOpt = String(i);
        if (chalPicked !== null) {
          ob.disabled = true;
          if (i === ch.correct) ob.classList.add("spravna");
          else if (i === chalPicked) ob.classList.add("skus-znova");
        }
        if (ch.type === "mix" || ch.type === "temp") {
          const sw = el("span", null, "atelier-kruh");
          sw.style.background = optVal;
          const colorName = (t.chalColors && t.chalColors[optVal.toLowerCase()]) || optVal;
          ob.append(sw);
          ob.setAttribute("aria-label", colorName);
        } else if (ch.type === "pattern") {
          const sw = el("span", null, "atelier-kruh");
          sw.style.background = AtelierRules.colorHex(optVal);
          ob.append(sw, el("span", t.colors[optVal] || optVal));
        } else {
          const boxSvg = el("span");
          boxSvg.innerHTML = symSvgMini(optVal, 56, chalPicked !== null);
          const shapeName = (t.chalShapes && t.chalShapes[optVal]) || optVal;
          ob.append(boxSvg);
          ob.setAttribute("aria-label", shapeName);
        }
        ob.addEventListener("click", () => {
          if (chalPicked !== null || chalSolved) return;
          chalPicked = i;
          const isOk = i === ch.correct;
          if (isOk) {
            chalSolved = true;
            const solvedIdx = chalIdx;
            const solvedType = ch.type;
            const solvedId = ch.id;
            const correctIdx = ch.correct;
            persistQueued({
              key: "chal:" + solvedId,
              label: t.tabs.challenge,
              apply: (st) => {
                const res = AtelierRules.recordChallengeWin(st.priebeh, solvedType, solvedIdx);
                return res.saved ? { leveledUp: Boolean(res.leveledUp) } : null;
              },
              onOk: (resInfo) => {
                const curCh = AtelierRules.CHALLENGES[chalIdx % AtelierRules.CHALLENGES.length];
                if (curCh && curCh.id === solvedId && chalPicked === correctIdx) {
                  const lvlUp = Boolean(resInfo?.leveledUp);
                  chalUnlocked = lvlUp;
                  chalMsg = (lvlUp ? t.chal.unlocked + " " : "") + t.chal.ok + " " + (t.chal.why[solvedId] || "");
                }
              },
            });
          } else {
            chalMsg = t.chal.no + " " + (t.chal.why[ch.id] || "");
            render();
          }
        });
        optsRow.append(ob);
      });
      card.append(optsRow);

      if (chalMsg) {
        const msg = el("p", chalMsg, "atelier-sprava" + (chalUnlocked ? " odomknute" : ""));
        msg.dataset.atelierChalMsg = "1";
        msg.setAttribute("role", "status");
        card.append(msg);
      }
      if (chalPicked !== null) {
        const nextBtn = el("button", t.chal.next, "stavba-akcia hlavne");
        nextBtn.type = "button";
        nextBtn.dataset.atelierChalNext = "1";
        nextBtn.addEventListener("click", () => {
          chalIdx = (chalIdx + 1) % AtelierRules.CHALLENGES.length;
          chalPicked = null;
          chalSolved = false;
          chalMsg = "";
          chalUnlocked = false;
          render();
        });
        card.append(nextBtn);
      }
      nodes.push(card);
      body.replaceChildren(...nodes);
    }

    const hooks = {
      render,
      setStatusMsg(m) {
        statusMsg = m;
      },
      setActiveSlot(sid) {
        artSlotId = sid;
        sess.activeSlotId = sid;
      },
    };
    sess.activeHooks = hooks;

    const onProfileChanged = () => {
      if (box.open && writeQueue && writeQueue.size() > 0) {
        setLastError("profile_mismatch");
        render();
      }
    };
    const onResize = () => {
      if (box.open) {
        syncTabsGrid(tabsBar.children.length);
      }
    };
    document.addEventListener("mesto:profil-zmeneny", onProfileChanged);
    window.addEventListener("resize", onResize);

    closeX.addEventListener("click", () => box.close());
    backBtn.addEventListener("click", () => box.close());
    box.addEventListener("close", () => {
      sess.activeSlotId = artSlotId;
      if (sess.activeHooks === hooks) sess.activeHooks = null;
      document.removeEventListener("mesto:profil-zmeneny", onProfileChanged);
      window.removeEventListener("resize", onResize);
      stopVoice();
      if (activeDialog === box) activeDialog = null;
      box.remove();
    });

    document.body.append(box);
    activeDialog = box;
    render();
    box.showModal();
    closeX.focus({ preventScroll: true });
    return true;
  }

  return Object.freeze({
    bind(read, write, hooks) {
      if (typeof read === "function") deps.read = read;
      if (typeof write === "function") deps.write = write;
      if (hooks && typeof hooks.onArtChange === "function") deps.onArtChange = hooks.onArtChange;
    },
    open,
    hasEarlyAccess,
    hasArtHouse,
    mapTitle,
    progressBannerText,
    activeBakerSign() {
      return typeof AtelierRules !== "undefined" ? AtelierRules.readBakerSign(deps.read()?.priebeh) : null;
    },
    textFor,
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoAtelier = MestoAtelier;
