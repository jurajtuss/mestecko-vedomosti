"use strict";

/**
 * R09 · Umelecká škola vo zvonici (04) — Pilot L1 (+0,00 MiB bitmapovej RAM).
 * - Sprevádzané skladanie (predvolený režim): 6 predpripravených melódií (Veselá, Pomalá,
 *   Stredná, Rýchla, Smutná, Divoká) s krok-za-krokom asistenciou pre tóny aj pauzy.
 * - Vlastný režim: slobodné skladanie na 8×5 pentatonickej mriežke (C–D–E–G–A + ticho)
 *   s voľbou tempa (Pomalé / Stredné / Rýchle), náhľadom nástrojov L2–L5 a uložením do v7.
 * - Po postavení zvonice 04 odomkne „Hrať v meste“ (Web Audio slučka namiesto hudba.mp3)
 *   a dobrovoľnú zákazku „Zvučka pre pekáreň“.
 * - Plná použiteľnosť bez zvuku (farby, výškové schodíky, playhead, zvonček, názvy nôt).
 */
const MestoHudobnaSkola = (() => {
  const DISPLAY_ROWS = Object.freeze([4, 3, 2, 1, 0]); // A, G, E, D, C (top -> bottom)
  const RANDOM_SEEDS = Object.freeze([
    [0, 2, 3, 4, 2, 3, 0, -1],
    [2, 3, 4, -1, 3, 2, 1, 0],
    [0, 1, 3, 4, 4, 2, 1, 0],
    [4, 2, 3, 0, 2, 4, 3, -1],
  ]);

  const COPY = {
    sk: {
      titleEarly: "Hudobný náčrtník",
      titleTower: "Umelecká škola · Zvonica",
      mapTitle: "Veža so zvonicou · Umelecká škola",
      openBtn: "Otvoriť hudbu",
      openFromPiano: "Skladať hudbu mesta",
      studioTitle: "Vlastná hudobná tvorba · Dom 06",
      openStudioFromPiano: "Vlastná tvorba · Skladať skladbu",
      openSchoolFromPiano: "Učiť sa v Hudobnej škole",
      goStudioBtn: "Tvor vlastnú hudbu doma na pianíne",
      studioLockedNote: "Vlastná tvorba sa odomkne na Pianíne v obývačke Domu 06, hneď ako ho získaš za bonusové otázky.",
      goSchoolFromStudio: "Trénovať v Hudobnej škole",
      partNames: ["1. Rozbeh", "2. Rozvoj", "3. Odpoveď", "4. Záver"],
      partsIntro: "Každý druh má 4 časti × 5 motívov (5⁴ = 625 variácií, spolu 3 750 melódií). Ťukom na časť zmeníš motív!",
      variantBadge: "Variácia #{n}/625",
      shuffleBtn: "Iná variácia",
      nextVariationBtn: "Ďalšia variácia",
      guidedCountBadge: "Zložené: {n}",
      bannerEarly: "Sprievodca: {g}/6 · Zlož si prvú melódiu!",
      bannerTower: "Sprievodca: {g}/6 · {m}",
      statusCustom: "Vlastná hudba mesta",
      statusDefault: "Pôvodná hudba",
      close: "Zavrieť",
      back: "Späť do mesta",
      tabs: { guided: "Sprevádzané", challenge: "Výzva", bakery: "Pekáreň" },
      tempoNames: { slow: "Pomalé", medium: "Stredné", fast: "Rýchle" },
      instruments: {
        bell: "Zvonkohra",
        piano: "Pianíno",
        flute: "Flauta",
        harp: "Harfa",
        marimba: "Marimba",
      },
      guidedLabel: "Sprievodca: {g}/6",
      guidedIntro: "Vyber si náladu a tempo. Spolu krok po kroku poskladáme celú melódiu z tónov a páuz.",
      templates: {
        vesela: ["Veselá", "Skákavé tóny smerom nahor a stredné tempo znejú radostne ako jarné ráno."],
        pomala: ["Pomalá", "Pokojné tempo a tiché pauzy dajú každému tónu čas krásne doznieť."],
        stredna: ["Stredná", "Rovnomerný krok bez zhonu vytvára melodickú pesničku na každodennú prechádzku."],
        rychla: ["Rýchla", "Živé tempo a striedanie tónov rozprúdia energiu ako tanec na námestí."],
        smutna: ["Smutná", "Tóny klesajú zhora nadol a tiché pauzy tvoria pokojný, zamyslený príbeh."],
        divoka: ["Divoká", "Veľké skoky medzi nízkym a vysokým tónom v rýchlom tempe znejú ako veselé dobrodružstvo."],
      },
      stepProgress: "Krok {c}/8",
      guideNoteHint: "Doba {b}: ťukni na tón {n} (pulzujúce políčko).",
      guideRestHint: "Doba {b}: tu patrí tichá pauza — ťukni na tlačidlo pauzy.",
      guideWrongNote: "Skús pulzujúce políčko: na dobe {b} patrí tón {n}.",
      guideWrongRest: "Na dobe {b} je pauza. Ťukni na tlačidlo pauzy pod mriežkou.",
      guideRestBtn: "🤫 Pridať pauzu (doba {b})",
      guideListen: "Vypočuť vzor",
      guidePlayDraft: "Prehrať postup",
      guideStepBtn: "Ukáž ďalší krok",
      guideFillBtn: "Vyplniť vzor",
      guideDoneTitle: "Paráda! Melódia „{t}“ je hotová!",
      guideDoneText: "Naučil si sa pracovať s tempom {bpm} BPM a pauzami. Vlastnú hudbu potom môžeš tvoriť doma na pianíne.",
      goFreeBtn: "Upraviť vo Vlastnom režime",
      freeIntro: "Tu skladáš celkom po svojom! Ťukni na políčko a pridaj tón; opätovný ťuk urobí pauzu.",
      tempoLabel: "Tempo:",
      instrumentsLabel: "Nástroje (L1 aktívny · L2–L5 prídu neskôr):",
      lockedLevel: "Od úrovne {l}",
      play: "Prehrať",
      stop: "Zastaviť",
      randomBtn: "Náhodný nápad",
      clearBtn: "Vyčistiť",
      saveBtn: "Uložiť skladbu",
      savedMsg: "Skladba je uložená!",
      clearedMsg: "Mriežka je čistá — môžeš začať znova.",
      needTwoNotes: "Pridaj aspoň 2 tóny, aby skladba mohla hrať v meste.",
      townTitle: "Hudba tvojho mesta",
      useTownBtn: "Hrať v meste",
      restoreTownBtn: "Vrátiť pôvodnú hudbu",
      townActiveMsg: "V meste hrá tvoja vlastná zvonkohra!",
      townRestoredMsg: "V meste znovu hrá pôvodná hudba.",
      townLocked: "Skladbu si už môžeš uložiť a cvičiť. Keď postavíš Vežu so zvonicou (04), rozozvučíš ju po celom meste!",
      soundOffNote: "Zvuk alebo hudba sú teraz vypnuté — vizuálny postup funguje naplno.",
      restShort: "Pauza",
      beatLabel: "Doba {b}",
      noteName: "Tón {n}",
      challengeIntro: "Krátka hudobná výzva bez pokuty — pomáha počúvať aj vidieť výšku tónov.",
      challengeCompareQ: "Druhý tón znie ako? Pozri sa aj na výškové schodíky.",
      challengeEndingQ: "Prvý motív má 3 tóny. Vyber vlastný posledný tón!",
      challengeHigher: "↑ Vyššie",
      challengeLower: "↓ Nižšie",
      challengeReplay: "Znova prehrať",
      challengeNext: "Ďalšia výzva",
      challengeCorrect: "Výborne! Správne si určil smer melódie.",
      challengeWrong: "Skoro! Správna odpoveď je {a}. Vypočuj si rozdiel ešte raz.",
      challengeEndingDone: "Krásny záver! Vybral si tón {n}.",
      challengeCount: "Vyriešené výzvy: {n}",
      challengeStep1: "1. tón",
      challengeStep2: "2. tón",
      bakeryIntro: "Pekár poprosil o veselú rannú zvučku pre svoju pekáreň.",
      bakeryLocked: "Zákazka pre pekáreň sa odomkne po postavení Veže so zvonicou (04).",
      bakeryRuleNotes: "Aspoň 4 tóny: {n}/4",
      bakeryRuleDistinct: "Aspoň 2 rôzne výšky: {d}/2",
      bakeryPlay: "Prehrať zvučku",
      bakerySubmit: "Zazvoniť pre pekáreň",
      bakeryDone: "Pekár sa teší! Tvoja zvučka dnes privítala prvé teplé pečivo.",
      bakeryNeedMore: "Dokonči v Sprievodcovi (alebo doma na pianíne) melódiu so 4+ tónmi a 2+ výškami.",
      parrotOwn: "Papagáj zaspieval tvoju vlastnú melódiu!",
    },
    en: {
      titleEarly: "Music Sketchpad",
      titleTower: "Music School · Bell Tower",
      mapTitle: "Bell Tower · Music School",
      openBtn: "Open music",
      openFromPiano: "Compose town music",
      studioTitle: "My Music Studio · House 06",
      openStudioFromPiano: "My Music Studio · Compose song",
      openSchoolFromPiano: "Learn in Music School",
      goStudioBtn: "Compose your own music at home on the piano",
      studioLockedNote: "Free composing unlocks on the Piano in House 06 once you earn it from bonus questions.",
      goSchoolFromStudio: "Practice in Music School",
      partNames: ["1. Opening", "2. Build", "3. Answer", "4. Ending"],
      partsIntro: "Each mood has 4 parts × 5 motifs (5⁴ = 625 variations, 3,750 melodies total). Tap a part to swap its motif!",
      variantBadge: "Variation #{n}/625",
      shuffleBtn: "Another variation",
      nextVariationBtn: "Next variation",
      guidedCountBadge: "Built: {n}",
      bannerEarly: "Guided: {g}/6 · Build your first melody!",
      bannerTower: "Guided: {g}/6 · {m}",
      statusCustom: "Custom town music",
      statusDefault: "Original music",
      close: "Close",
      back: "Back to town",
      tabs: { guided: "Guided", challenge: "Challenge", bakery: "Bakery" },
      tempoNames: { slow: "Slow", medium: "Medium", fast: "Fast" },
      instruments: {
        bell: "Bell chime",
        piano: "Piano",
        flute: "Flute",
        harp: "Harp",
        marimba: "Marimba",
      },
      guidedLabel: "Guided: {g}/6",
      guidedIntro: "Pick a mood and tempo. Step by step we will build the whole melody with notes and rests.",
      templates: {
        vesela: ["Happy", "Bouncy rising notes at a medium tempo feel bright like a sunny morning."],
        pomala: ["Slow", "A calm tempo and quiet rests give every chime time to ring gently."],
        stredna: ["Medium", "A steady walking pace makes a friendly tune for strolling across the square."],
        rychla: ["Fast", "A lively pace and quick changes bring energy like a joyful town dance."],
        smutna: ["Sad", "Notes drifting gently downward with quiet rests tell a thoughtful story."],
        divoka: ["Wild", "Big leaps between low and high notes at a fast tempo sound like an adventure!"],
      },
      stepProgress: "Step {c}/8",
      guideNoteHint: "Beat {b}: tap note {n} (glowing square).",
      guideRestHint: "Beat {b}: place a quiet rest here using the rest button.",
      guideWrongNote: "Try the glowing square: beat {b} needs note {n}.",
      guideWrongRest: "Beat {b} is a quiet rest. Tap the rest button below the grid.",
      guideRestBtn: "🤫 Add rest (beat {b})",
      guideListen: "Hear pattern",
      guidePlayDraft: "Play my steps",
      guideStepBtn: "Show next step",
      guideFillBtn: "Fill pattern",
      guideDoneTitle: "Awesome! “{t}” is complete!",
      guideDoneText: "You practiced tempo {bpm} BPM and rests. Compose your own songs at home on the piano!",
      goFreeBtn: "Edit in Free mode",
      freeIntro: "Compose your own tune! Tap a square to add a note; tap it again for a rest.",
      tempoLabel: "Tempo:",
      instrumentsLabel: "Instruments (L1 active · L2–L5 coming later):",
      lockedLevel: "Level {l}",
      play: "Play",
      stop: "Stop",
      randomBtn: "Random idea",
      clearBtn: "Clear",
      saveBtn: "Save song",
      savedMsg: "Song saved!",
      clearedMsg: "Grid cleared — ready for a fresh tune.",
      needTwoNotes: "Add at least 2 notes to play your song in town.",
      townTitle: "Your town music",
      useTownBtn: "Play in town",
      restoreTownBtn: "Restore original music",
      townActiveMsg: "Your custom bell melody is now playing in town!",
      townRestoredMsg: "The original town music is back.",
      townLocked: "You can already save and practice songs. Build the Bell Tower (04) to play them across town!",
      soundOffNote: "Sound or music is currently muted — visual playback still works.",
      restShort: "Rest",
      beatLabel: "Beat {b}",
      noteName: "Note {n}",
      challengeIntro: "A gentle music challenge with no penalties — listen and watch the pitch steps.",
      challengeCompareQ: "How does the second note sound? Check the pitch steps too.",
      challengeEndingQ: "Here is a 3-note opening. Pick your own ending note!",
      challengeHigher: "↑ Higher",
      challengeLower: "↓ Lower",
      challengeReplay: "Replay",
      challengeNext: "Next challenge",
      challengeCorrect: "Great ear! You spotted the melody direction.",
      challengeWrong: "Almost! The right answer is {a}. Listen to the difference again.",
      challengeEndingDone: "Lovely ending! You chose note {n}.",
      challengeCount: "Challenges solved: {n}",
      challengeStep1: "1st note",
      challengeStep2: "2nd note",
      bakeryIntro: "The baker asked for a cheerful morning jingle for the bakery.",
      bakeryLocked: "The bakery jingle unlocks once the Bell Tower (04) is built.",
      bakeryRuleNotes: "At least 4 notes: {n}/4",
      bakeryRuleDistinct: "At least 2 pitches: {d}/2",
      bakeryPlay: "Play jingle",
      bakerySubmit: "Ring for the bakery",
      bakeryDone: "The baker loves it! Your chime welcomed the fresh morning loaves.",
      bakeryNeedMore: "Finish a guided melody (or compose at home on the piano) with 4+ notes and 2+ pitches.",
      parrotOwn: "The parrot sang your custom melody!",
    },
    de: {
      titleEarly: "Musik-Skizzenblock",
      titleTower: "Musikschule · Glockenturm",
      mapTitle: "Glockenturm · Musikschule",
      openBtn: "Musik öffnen",
      openFromPiano: "Stadtmusik komponieren",
      studioTitle: "Eigenes Musikstudio · Haus 06",
      openStudioFromPiano: "Eigenes Studio · Lied komponieren",
      openSchoolFromPiano: "In der Musikschule üben",
      goStudioBtn: "Eigene Musik zu Hause am Klavier komponieren",
      studioLockedNote: "Freies Komponieren schaltet sich am Klavier in Haus 06 frei, sobald du es durch Bonusfragen erhältst.",
      goSchoolFromStudio: "In der Musikschule trainieren",
      partNames: ["1. Anfang", "2. Aufbau", "3. Antwort", "4. Schluss"],
      partsIntro: "Jede Stimmung hat 4 Teile × 5 Motive (5⁴ = 625 Varianten, 3.750 Melodien gesamt). Tippe einen Teil an!",
      variantBadge: "Variante #{n}/625",
      shuffleBtn: "Andere Variante",
      nextVariationBtn: "Nächste Variante",
      guidedCountBadge: "Gebaut: {n}",
      bannerEarly: "Begleitet: {g}/6 · Baue deine erste Melodie!",
      bannerTower: "Begleitet: {g}/6 · {m}",
      statusCustom: "Eigene Stadtmusik",
      statusDefault: "Originalmusik",
      close: "Schließen",
      back: "Zurück in die Stadt",
      tabs: { guided: "Begleitet", challenge: "Aufgabe", bakery: "Bäckerei" },
      tempoNames: { slow: "Langsam", medium: "Mittel", fast: "Schnell" },
      instruments: {
        bell: "Glockenspiel",
        piano: "Klavier",
        flute: "Flöte",
        harp: "Harfe",
        marimba: "Marimba",
      },
      guidedLabel: "Begleitet: {g}/6",
      guidedIntro: "Wähle eine Stimmung und ein Tempo. Schritt für Schritt setzen wir Noten und Pausen zusammen.",
      templates: {
        vesela: ["Fröhlich", "Hüpfende Töne nach oben im mittleren Tempo klingen wie ein sonniger Morgen."],
        pomala: ["Langsam", "Ruhiges Tempo und leise Pausen lassen jeden Ton sanft ausklingen."],
        stredna: ["Mittel", "Ein gleichmäßiger Schritt ergibt eine freundliche Melodie für den Spaziergang."],
        rychla: ["Schnell", "Flottes Tempo und schnelle Wechsel bringen Schwung wie ein Stadtfest-Tanz."],
        smutna: ["Traurig", "Sanft fallende Töne mit stillen Pausen erzählen eine nachdenkliche Geschichte."],
        divoka: ["Wild", "Große Sprünge zwischen tiefen und hohen Tönen im schnellen Tempo klingen abenteuerlich!"],
      },
      stepProgress: "Schritt {c}/8",
      guideNoteHint: "Zählzeit {b}: tippe auf Ton {n} (leuchtendes Feld).",
      guideRestHint: "Zählzeit {b}: hier gehört eine Pause hin — tippe auf die Pausen-Taste.",
      guideWrongNote: "Versuche das leuchtende Feld: auf Zählzeit {b} passt Ton {n}.",
      guideWrongRest: "Auf Zählzeit {b} liegt eine Pause. Tippe unten auf die Pausen-Taste.",
      guideRestBtn: "🤫 Pause einfügen (Zählzeit {b})",
      guideListen: "Muster anhören",
      guidePlayDraft: "Meine Schritte",
      guideStepBtn: "Nächsten Schritt zeigen",
      guideFillBtn: "Muster füllen",
      guideDoneTitle: "Super! „{t}“ ist fertig!",
      guideDoneText: "Du hast Tempo {bpm} BPM und Pausen geübt. Eigene Musik entsteht zu Hause am Klavier!",
      goFreeBtn: "Im Freien Modus ändern",
      freeIntro: "Komponiere frei! Tippe ein Feld für einen Ton an; erneut tippen macht eine Pause.",
      tempoLabel: "Tempo:",
      instrumentsLabel: "Instrumente (L1 aktiv · L2–L5 später):",
      lockedLevel: "Ab Stufe {l}",
      play: "Abspielen",
      stop: "Stopp",
      randomBtn: "Zufallsidee",
      clearBtn: "Leeren",
      saveBtn: "Lied speichern",
      savedMsg: "Lied gespeichert!",
      clearedMsg: "Raster geleert — bereit für eine neue Idee.",
      needTwoNotes: "Setze mindestens 2 Töne für die Stadtmusik.",
      townTitle: "Musik deiner Stadt",
      useTownBtn: "In der Stadt spielen",
      restoreTownBtn: "Originalmusik zurück",
      townActiveMsg: "Dein eigenes Glockenspiel erklingt jetzt in der Stadt!",
      townRestoredMsg: "Die ursprüngliche Stadtmusik läuft wieder.",
      townLocked: "Du kannst Lieder schon speichern. Baue den Glockenturm (04), um sie in der Stadt zu spielen!",
      soundOffNote: "Ton oder Musik ist aus — die visuelle Anzeige funktioniert weiter.",
      restShort: "Pause",
      beatLabel: "Zählzeit {b}",
      noteName: "Ton {n}",
      challengeIntro: "Kleine Höraufgabe ohne Punktabzug — achte auch auf die Tonhöhen-Stufen.",
      challengeCompareQ: "Wie klingt der zweite Ton? Schau auch auf die Stufen.",
      challengeEndingQ: "Hier sind 3 Starttöne. Wähle deinen eigenen Schlusston!",
      challengeHigher: "↑ Höher",
      challengeLower: "↓ Tiefer",
      challengeReplay: "Nochmal",
      challengeNext: "Nächste Aufgabe",
      challengeCorrect: "Prima! Du hast die Richtung erkannt.",
      challengeWrong: "Fast! Richtig ist {a}. Hör noch einmal hin.",
      challengeEndingDone: "Schöner Schluss! Du hast Ton {n} gewählt.",
      challengeCount: "Gelöste Aufgaben: {n}",
      challengeStep1: "1. Ton",
      challengeStep2: "2. Ton",
      bakeryIntro: "Der Bäcker wünscht sich ein freundliches Morgen-Signal.",
      bakeryLocked: "Diese Aufgabe öffnet sich nach dem Bau des Glockenturms (04).",
      bakeryRuleNotes: "Mindestens 4 Töne: {n}/4",
      bakeryRuleDistinct: "Mindestens 2 Tonhöhen: {d}/2",
      bakeryPlay: "Signal anhören",
      bakerySubmit: "Für die Bäckerei läuten",
      bakeryDone: "Der Bäcker freut sich! Dein Klang begrüßte das frische Brot.",
      bakeryNeedMore: "Schließe ein Muster (oder ein eigenes Lied am Klavier) mit 4+ Tönen und 2+ Höhen ab.",
      parrotOwn: "Der Papagei hat deine eigene Melodie gesungen!",
    },
    ru: {
      titleEarly: "Нотный блокнот",
      titleTower: "Школа искусств · Колокольня",
      mapTitle: "Башня с колокольней · Школа искусств",
      openBtn: "Открыть музыку",
      openFromPiano: "Сочинить музыку города",
      studioTitle: "Своя студия · Дом 06",
      openStudioFromPiano: "Своё творчество · Сочинить мелодию",
      openSchoolFromPiano: "Учиться в музыкальной школе",
      goStudioBtn: "Сочинять свою музыку дома на пианино",
      studioLockedNote: "Свободное сочинение откроется на пианино в доме 06, когда ты получишь его за бонусные вопросы.",
      goSchoolFromStudio: "Заниматься в музыкальной школе",
      partNames: ["1. Зачин", "2. Развитие", "3. Ответ", "4. Финал"],
      partsIntro: "В каждом настроении 4 части × 5 мотивов (5⁴ = 625 вариантов, всего 3 750 мелодий). Нажми часть, чтобы сменить мотив!",
      variantBadge: "Вариант #{n}/625",
      shuffleBtn: "Другой вариант",
      nextVariationBtn: "Следующий вариант",
      guidedCountBadge: "Собрано: {n}",
      bannerEarly: "С подсказкой: {g}/6 · Создай первую мелодию!",
      bannerTower: "С подсказкой: {g}/6 · {m}",
      statusCustom: "Своя музыка города",
      statusDefault: "Обычная музыка",
      close: "Закрыть",
      back: "Назад в город",
      tabs: { guided: "С помощником", challenge: "Задачка", bakery: "Пекарня" },
      tempoNames: { slow: "Медленно", medium: "Средне", fast: "Быстро" },
      instruments: {
        bell: "Колокольчики",
        piano: "Пианино",
        flute: "Флейта",
        harp: "Арфа",
        marimba: "Маримба",
      },
      guidedLabel: "С помощником: {g}/6",
      guidedIntro: "Выбери настроение и темп. Шаг за шагом сложим всю мелодию из нот и пауз.",
      templates: {
        vesela: ["Весёлая", "Ноты прыгают вверх в среднем темпе и звучат как солнечное утро."],
        pomala: ["Медленная", "Спокойный темп и паузы дают каждой ноте красиво зазвучать."],
        stredna: ["Средняя", "Ровный шаг превращается в добрую мелодию для прогулки."],
        rychla: ["Быстрая", "Живой темп добавляет энергии, словно танец на площади."],
        smutna: ["Грустная", "Плавно спускающиеся ноты и паузы рисуют задумчивый рассказ."],
        divoka: ["Озорная", "Большие скачки от низких нот к высоким в быстром темпе звучат как приключение!"],
      },
      stepProgress: "Шаг {c}/8",
      guideNoteHint: "Доля {b}: нажми ноту {n} (подсвеченная клетка).",
      guideRestHint: "Доля {b}: здесь нужна пауза — нажми кнопку паузы.",
      guideWrongNote: "Попробуй подсвеченную клетку: на доле {b} нужна нота {n}.",
      guideWrongRest: "На доле {b} тихая пауза. Нажми кнопку паузы под сеткой.",
      guideRestBtn: "🤫 Добавить паузу (доля {b})",
      guideListen: "Послушать образец",
      guidePlayDraft: "Сыграть шаги",
      guideStepBtn: "Показать шаг",
      guideFillBtn: "Заполнить образец",
      guideDoneTitle: "Здорово! Мелодия «{t}» готова!",
      guideDoneText: "Ты освоил темп {bpm} BPM и паузы. Сочиняй свою музыку дома на пианино!",
      goFreeBtn: "Открыть свободный режим",
      freeIntro: "Сочиняй сам! Нажми клетку, чтобы поставить ноту; повторное нажатие ставит паузу.",
      tempoLabel: "Темп:",
      instrumentsLabel: "Инструменты (L1 доступен · L2–L5 позже):",
      lockedLevel: "Уровень {l}",
      play: "Играть",
      stop: "Стоп",
      randomBtn: "Случайная идея",
      clearBtn: "Очистить",
      saveBtn: "Сохранить",
      savedMsg: "Мелодия сохранена!",
      clearedMsg: "Сетка очищена — можно начать заново.",
      needTwoNotes: "Добавь хотя бы 2 ноты, чтобы включить музыку в городе.",
      townTitle: "Музыка твоего города",
      useTownBtn: "Играть в городе",
      restoreTownBtn: "Вернуть обычную музыку",
      townActiveMsg: "В городе звучит твоя мелодия!",
      townRestoredMsg: "Вернулась обычная музыка города.",
      townLocked: "Мелодии уже можно сохранять. Построй колокольню (04), чтобы включить их в городе!",
      soundOffNote: "Звук или музыка выключены — визуальный бегунок всё равно работает.",
      restShort: "Пауза",
      beatLabel: "Доля {b}",
      noteName: "Нота {n}",
      challengeIntro: "Лёгкая музыкальная задачка без штрафов — слушай и смотри на ступеньки высоты.",
      challengeCompareQ: "Как звучит вторая нота? Посмотри и на ступеньки.",
      challengeEndingQ: "Вот начало из 3 нот. Выбери свой финал!",
      challengeHigher: "↑ Выше",
      challengeLower: "↓ Ниже",
      challengeReplay: "Повторить",
      challengeNext: "Следующая",
      challengeCorrect: "Отлично! Направление угадано верно.",
      challengeWrong: "Почти! Правильный ответ: {a}. Послушай разницу ещё раз.",
      challengeEndingDone: "Красивый финал! Выбрана нота {n}.",
      challengeCount: "Решено задачек: {n}",
      challengeStep1: "1-я нота",
      challengeStep2: "2-я нота",
      bakeryIntro: "Пекарь попросил весёлый утренний звон для пекарни.",
      bakeryLocked: "Задание откроется после постройки башни с колокольней (04).",
      bakeryRuleNotes: "Не менее 4 нот: {n}/4",
      bakeryRuleDistinct: "Не менее 2 разных высот: {d}/2",
      bakeryPlay: "Послушать звон",
      bakerySubmit: "Позвонить для пекарни",
      bakeryDone: "Пекарь счастлив! Твой звон встретил свежую выпечку.",
      bakeryNeedMore: "Собери мелодию с подсказкой (или дома на пианино): от 4 нот и 2 высот.",
      parrotOwn: "Попугай спел твою собственную мелодию!",
    },
    "zh-Hans": {
      titleEarly: "音乐草稿本",
      titleTower: "艺术学校 · 钟楼",
      mapTitle: "钟楼 · 艺术学校",
      openBtn: "打开音乐",
      openFromPiano: "创作小镇音乐",
      studioTitle: "我的音乐工作室 · 小屋 06",
      openStudioFromPiano: "自由创作 · 谱写乐曲",
      openSchoolFromPiano: "去音乐学校学习",
      goStudioBtn: "回家在钢琴上创作自己的音乐",
      studioLockedNote: "通过奖励题目获得小屋 06 的钢琴后，就能在家自由创作啦。",
      goSchoolFromStudio: "回到音乐学校练习",
      partNames: ["1. 开头", "2. 发展", "3. 呼应", "4. 结尾"],
      partsIntro: "每种情绪都有 4 段 × 5 个动机（5⁴ = 625 种组合，共 3,750 首旋律）。点击分段即可换动机！",
      variantBadge: "变奏 #{n}/625",
      shuffleBtn: "换个变奏",
      nextVariationBtn: "下一首变奏",
      guidedCountBadge: "已完成：{n}",
      bannerEarly: "引导：{g}/6 · 拼出第一段旋律！",
      bannerTower: "引导：{g}/6 · {m}",
      statusCustom: "自创小镇音乐",
      statusDefault: "原本音乐",
      close: "关闭",
      back: "返回小镇",
      tabs: { guided: "引导创作", challenge: "小挑战", bakery: "面包店" },
      tempoNames: { slow: "慢速", medium: "中速", fast: "快速" },
      instruments: {
        bell: "钟琴",
        piano: "钢琴",
        flute: "长笛",
        harp: "竖琴",
        marimba: "马林巴",
      },
      guidedLabel: "引导：{g}/6",
      guidedIntro: "先选情绪和速度，跟着提示一步一步把音符和休止符拼成完整旋律。",
      templates: {
        vesela: ["欢快", "中等速度配上向上跳跃的音符，像晴朗的早晨一样开心。"],
        pomala: ["舒缓", "较慢的速度加上停顿，让每个音符都有时间轻轻回荡。"],
        stredna: ["中速", "稳稳的节奏非常适合在小镇广场上悠闲散步。"],
        rychla: ["快速", "轻快的速度和活泼变化像广场上的快乐舞蹈。"],
        smutna: ["轻柔忧伤", "缓缓下行的音符与安静停顿诉说着温柔的故事。"],
        divoka: ["狂野活泼", "高低音之间的大跳跃加上快速节奏，充满冒险感！"],
      },
      stepProgress: "第 {c}/8 拍",
      guideNoteHint: "第 {b} 拍：点击音符 {n}（发光格子）。",
      guideRestHint: "第 {b} 拍：这里是休止符，请点击下方的休止按钮。",
      guideWrongNote: "试试发光格子：第 {b} 拍是音符 {n}。",
      guideWrongRest: "第 {b} 拍需要停顿，请点击网格下方的休止按钮。",
      guideRestBtn: "🤫 添加休止（第 {b} 拍）",
      guideListen: "试听范例",
      guidePlayDraft: "试听进度",
      guideStepBtn: "提示下一步",
      guideFillBtn: "一键填入",
      guideDoneTitle: "太棒了！《{t}》完成啦！",
      guideDoneText: "你学会了 {bpm} BPM 速度和休止符，现在回家用钢琴自由创作吧！",
      goFreeBtn: "去自由创作改编",
      freeIntro: "自由编曲！点格子放入音符，再点一次变成休止符。",
      tempoLabel: "速度：",
      instrumentsLabel: "乐器（L1 可用 · L2–L5 稍后解锁）：",
      lockedLevel: "等级 {l}",
      play: "播放",
      stop: "停止",
      randomBtn: "随机灵感",
      clearBtn: "清空",
      saveBtn: "保存曲子",
      savedMsg: "曲子已保存！",
      clearedMsg: "已清空，可以重新创作。",
      needTwoNotes: "至少需要 2 个音符才能设为小镇音乐。",
      townTitle: "小镇背景音乐",
      useTownBtn: "在小镇播放",
      restoreTownBtn: "恢复原音乐",
      townActiveMsg: "小镇现在正在播放你的钟琴旋律！",
      townRestoredMsg: "已恢复原本的小镇音乐。",
      townLocked: "现在就能保存练习；建好钟楼（04）后就能在全镇播放！",
      soundOffNote: "声音或音乐已关闭，画面光条依然会正常跳动。",
      restShort: "休止",
      beatLabel: "第 {b} 拍",
      noteName: "音符 {n}",
      challengeIntro: "轻松的音高小挑战，不扣分——也可以看台阶高低来判断。",
      challengeCompareQ: "第二个音听起来怎样？看看旁边的音高台阶。",
      challengeEndingQ: "前三个音在这里，选一个你喜欢的结尾音！",
      challengeHigher: "↑ 更高",
      challengeLower: "↓ 更低",
      challengeReplay: "再听一次",
      challengeNext: "下一题",
      challengeCorrect: "答对了！你听出了旋律方向。",
      challengeWrong: "差一点！正确答案是 {a}，再听一遍对比吧。",
      challengeEndingDone: "很好听的结尾！你选择了 {n}。",
      challengeCount: "已完成挑战：{n}",
      challengeStep1: "第 1 音",
      challengeStep2: "第 2 音",
      bakeryIntro: "面包师想要一段清晨开店的欢快小铃声。",
      bakeryLocked: "建好钟楼（04）后即可解锁面包店任务。",
      bakeryRuleNotes: "至少 4 个音符：{n}/4",
      bakeryRuleDistinct: "至少 2 种音高：{d}/2",
      bakeryPlay: "试听铃声",
      bakerySubmit: "为面包店响铃",
      bakeryDone: "面包师开心极了！你的铃声迎来了第一炉热面包。",
      bakeryNeedMore: "在引导创作（或回家用钢琴）准备至少 4 个音符和 2 种音高。",
      parrotOwn: "鹦鹉唱出了你自己写的旋律！",
    },
    ja: {
      titleEarly: "おんがくノート",
      titleTower: "げいじゅつ学校・かねのとう",
      mapTitle: "かねのとう・げいじゅつ学校",
      openBtn: "おんがくをひらく",
      openFromPiano: "まちの曲をつくる",
      studioTitle: "じぶんの音楽スタジオ・いえ 06",
      openStudioFromPiano: "じゆうに作曲・曲をつくる",
      openSchoolFromPiano: "音楽学校でまなぶ",
      goStudioBtn: "おうちのピアノでじぶんの曲をつくる",
      studioLockedNote: "ボーナスもんだいで いえ 06 のピアノをもらうと、おうちでじゆうに作曲できるよ。",
      goSchoolFromStudio: "音楽学校でれんしゅうする",
      partNames: ["1. はじまり", "2. ひろがり", "3. へんじ", "4. おわり"],
      partsIntro: "どのきぶんも 4 つのぶぶん × 5 つのモチーフ（5⁴ = 625 とおり、ぜんぶで 3,750 きょく）！",
      variantBadge: "へんそう #{n}/625",
      shuffleBtn: "べつのきょく",
      nextVariationBtn: "つぎのへんそう",
      guidedCountBadge: "つくった数：{n}",
      bannerEarly: "ガイド：{g}/6・さいしょのメロディをつくろう！",
      bannerTower: "ガイド：{g}/6・{m}",
      statusCustom: "じぶんのまちの曲",
      statusDefault: "もとの曲",
      close: "とじる",
      back: "まちにもどる",
      tabs: { guided: "ガイド", challenge: "チャレンジ", bakery: "パンや" },
      tempoNames: { slow: "ゆっくり", medium: "ふつう", fast: "はやい" },
      instruments: {
        bell: "ベルチャイム",
        piano: "ピアノ",
        flute: "フルート",
        harp: "ハープ",
        marimba: "マリンバ",
      },
      guidedLabel: "ガイド：{g}/6",
      guidedIntro: "きぶんとスピードをえらんで、音符とおやすみ（休符）を一歩ずつつなげよう。",
      templates: {
        vesela: ["うれしい", "ふつうのはやさで上にはねる音が、あかるい朝みたいにたのしいよ。"],
        pomala: ["ゆっくり", "おちついたテンポと休符で、ひとつひとつの音がやさしくひびくよ。"],
        stredna: ["ふつう", "ちょうどいい歩幅のテンポで、おさんぽにぴったりのメロディだよ。"],
        rychla: ["はやい", "げんきなテンポとすばやい音が、おどるようなたのしさをつくるよ。"],
        smutna: ["かなしい", "すこしずつ下がる音と静かな休符が、やさしいものがたりをえがくよ。"],
        divoka: ["ワイルド", "低い音と高い音を行ききするはやいリズムで、ぼうけん気分！"],
      },
      stepProgress: "ステップ {c}/8",
      guideNoteHint: "{b} はくめ：光っている {n} のマスをタップしよう。",
      guideRestHint: "{b} はくめ：ここは休符。下のボタンをおしてね。",
      guideWrongNote: "光っているマスをおしてみよう：{b} はくめは {n} だよ。",
      guideWrongRest: "{b} はくめはおやすみ（休符）だよ。下の休符ボタンをタップしてね。",
      guideRestBtn: "🤫 休符をいれる（{b} はくめ）",
      guideListen: "おてほんをきく",
      guidePlayDraft: "いまの音をきく",
      guideStepBtn: "つぎをおしえて",
      guideFillBtn: "ぜんぶいれる",
      guideDoneTitle: "やったね！「{t}」ができたよ！",
      guideDoneText: "テンポ {bpm} BPM と休符をれんしゅうしたよ。おうちのピアノでじゆうにつくろう！",
      goFreeBtn: "じゆうモードへ",
      freeIntro: "じゆうにつくろう！マスをおすと音が入り、もう一度おすと休符になるよ。",
      tempoLabel: "はやさ：",
      instrumentsLabel: "がっき（L1 だけ使えます・L2–L5 はこれから）：",
      lockedLevel: "レベル {l}",
      play: "ならす",
      stop: "とめる",
      randomBtn: "おまかせアイデア",
      clearBtn: "けす",
      saveBtn: "ほぞんする",
      savedMsg: "曲をほぞんしたよ！",
      clearedMsg: "けしました。あたらしくつくろう！",
      needTwoNotes: "まちでならすには 2 ついじょうの音が必要だよ。",
      townTitle: "まちのおんがく",
      useTownBtn: "まちでならす",
      restoreTownBtn: "もとの曲にもどす",
      townActiveMsg: "じぶんのベルの曲がまちでながれているよ！",
      townRestoredMsg: "もとのまちの曲にもどしたよ。",
      townLocked: "いまからほぞんしてれんしゅうできるよ。かねのとう（04）をたてるとまちでながせるよ！",
      soundOffNote: "おとがオフでも、ひかるガイドでたのしめるよ。",
      restShort: "やすみ",
      beatLabel: "{b} はくめ",
      noteName: "音 {n}",
      challengeIntro: "まちがえてもだいじょうぶ。音の高さのかいだんを見てみよう。",
      challengeCompareQ: "2 つめの音はどっち？かいだんも見てね。",
      challengeEndingQ: "さいしょの 3 つにつづく、おわりの音をえらぼう！",
      challengeHigher: "↑ たかい",
      challengeLower: "↓ ひくい",
      challengeReplay: "もういちど",
      challengeNext: "つぎへ",
      challengeCorrect: "せいかい！音の高さがばっちりわかったね。",
      challengeWrong: "おしい！こたえは {a} だよ。もういちどきいてみよう。",
      challengeEndingDone: "すてきなおわり！{n} をえらんだよ。",
      challengeCount: "クリアしたかず：{n}",
      challengeStep1: "1 つめ",
      challengeStep2: "2 つめ",
      bakeryIntro: "パンやさんが、あさのあかるいベルのあいずをたのんだよ。",
      bakeryLocked: "かねのとう（04）をたてるとパンやさんのいらいがひらくよ。",
      bakeryRuleNotes: "4 ついじょうの音：{n}/4",
      bakeryRuleDistinct: "2 しゅるいいじょうの高さ：{d}/2",
      bakeryPlay: "ベルをきく",
      bakerySubmit: "パンやさんのために鳴らす",
      bakeryDone: "パンやさんがよろこんだよ！やきたてパンにあういい音だね。",
      bakeryNeedMore: "ガイド（またはおうちのピアノ）で 4 ついじょうの音と 2 しゅるいの高さを入れよう。",
      parrotOwn: "オウムがじぶんのメロディをうたったよ！",
    },
    hi: {
      titleEarly: "संगीत कॉपी",
      titleTower: "कला विद्यालय · घंटाघर",
      mapTitle: "घंटाघर · कला विद्यालय",
      openBtn: "संगीत खोलो",
      openFromPiano: "शहर का संगीत बनाओ",
      studioTitle: "मेरा संगीत स्टूडियो · घर 06",
      openStudioFromPiano: "अपनी धुन · नया संगीत बनाओ",
      openSchoolFromPiano: "संगीत विद्यालय में सीखो",
      goStudioBtn: "घर के पियानो पर अपनी धुन बनाओ",
      studioLockedNote: "बोनस प्रश्नों से घर 06 में पियानो मिलते ही तुम खुद धुन बना सकोगे।",
      goSchoolFromStudio: "संगीत विद्यालय में अभ्यास करो",
      partNames: ["1. शुरुआत", "2. बढ़त", "3. जवाब", "4. अंत"],
      partsIntro: "हर मूड में 4 हिस्से × 5 धुनें हैं (5⁴ = 625 प्रकार, कुल 3,750 धुनें)। किसी हिस्से को दबाकर धुन बदलो!",
      variantBadge: "रूप #{n}/625",
      shuffleBtn: "दूसरा रूप",
      nextVariationBtn: "अगला रूप",
      guidedCountBadge: "बनाई: {n}",
      bannerEarly: "गाइड: {g}/6 · पहली धुन बनाओ!",
      bannerTower: "गाइड: {g}/6 · {m}",
      statusCustom: "तुम्हारा शहर संगीत",
      statusDefault: "पुराना संगीत",
      close: "बंद करें",
      back: "शहर वापस जाओ",
      tabs: { guided: "गाइड के साथ", challenge: "चुनौती", bakery: "बेकरी" },
      tempoNames: { slow: "धीमा", medium: "मध्यम", fast: "तेज़" },
      instruments: {
        bell: "घंटी तरंग",
        piano: "पियानो",
        flute: "बांसुरी",
        harp: "वीणा",
        marimba: "मारिम्बा",
      },
      guidedLabel: "गाइड: {g}/6",
      guidedIntro: "एक मूड और गति चुनो। हम कदम-दर-कदम सुरों और विराम से पूरी धुन बनाएँगे।",
      templates: {
        vesela: ["खुश", "मध्यम गति में ऊपर उछलते सुर खिली सुबह जैसे लगते हैं।"],
        pomala: ["धीमा", "शांत गति और छोटे विराम हर घंटी की आवाज़ को सुंदर बनाते हैं।"],
        stredna: ["मध्यम", "बराबर चाल वाली यह धुन चौक में घूमने के लिए बढ़िया है।"],
        rychla: ["तेज़", "तेज़ गति और फुर्तीले सुर उत्सव के नाच जैसा जोश देते हैं।"],
        smutna: ["उदास", "नीचे उतरते शांत सुर और विराम एक सोच-भरी कहानी सुनाते हैं।"],
        divoka: ["जोशीला", "नीचे और ऊँचे सुरों के बीच बड़ी छलांगें रोमांच जैसी लगती हैं!"],
      },
      stepProgress: "कदम {c}/8",
      guideNoteHint: "बीट {b}: सुर {n} दबाओ (चमकता खाना)।",
      guideRestHint: "बीट {b}: यहाँ शांत विराम है — विराम बटन दबाओ।",
      guideWrongNote: "चमकता खाना आज़माओ: बीट {b} पर सुर {n} है।",
      guideWrongRest: "बीट {b} पर विराम है। नीचे वाला विराम बटन दबाओ।",
      guideRestBtn: "🤫 विराम जोड़ो (बीट {b})",
      guideListen: "नमूना सुनो",
      guidePlayDraft: "मेरी धुन सुनो",
      guideStepBtn: "अगला कदम दिखाओ",
      guideFillBtn: "पूरी धुन भरो",
      guideDoneTitle: "शाबाश! “{t}” धुन पूरी हुई!",
      guideDoneText: "तुमने गति {bpm} BPM और विराम सीखा। अब घर के पियानो पर अपनी धुन बनाओ!",
      goFreeBtn: "अपने तरीके में बदलो",
      freeIntro: "अपनी धुन खुद बनाओ! सुर लगाने के लिए खाना दबाओ; दोबारा दबाने से विराम बनेगा।",
      tempoLabel: "गति:",
      instrumentsLabel: "वाद्य (L1 चालू · L2–L5 बाद में):",
      lockedLevel: "स्तर {l}",
      play: "बजाओ",
      stop: "रोको",
      randomBtn: "नया विचार",
      clearBtn: "साफ़ करो",
      saveBtn: "सहेजो",
      savedMsg: "धुन सहेजी गई!",
      clearedMsg: "ग्रिड साफ़ हो गया — नई धुन शुरू करो।",
      needTwoNotes: "शहर में बजाने के लिए कम से कम 2 सुर जोड़ो।",
      townTitle: "शहर का संगीत",
      useTownBtn: "शहर में बजाओ",
      restoreTownBtn: "पुराना संगीत लौटाओ",
      townActiveMsg: "अब शहर में तुम्हारी घंटी की धुन बज रही है!",
      townRestoredMsg: "पुराना शहर संगीत वापस आ गया है।",
      townLocked: "अभी धुन सहेजकर अभ्यास करो। घंटाघर (04) बनते ही इसे शहर में बजा सकोगे!",
      soundOffNote: "आवाज़ बंद होने पर भी रंगीन रोशनी पूरा रास्ता दिखाएगी।",
      restShort: "विराम",
      beatLabel: "बीट {b}",
      noteName: "सुर {n}",
      challengeIntro: "बिना किसी नुकसान की मज़ेदार चुनौती — आवाज़ के साथ सीढ़ियाँ भी देखो।",
      challengeCompareQ: "दूसरा सुर कैसा लगता है? सीढ़ियाँ भी देखो।",
      challengeEndingQ: "यहाँ 3 सुरों की शुरुआत है। अपना आखिरी सुर चुनो!",
      challengeHigher: "↑ ऊँचा",
      challengeLower: "↓ नीचा",
      challengeReplay: "फिर सुनो",
      challengeNext: "अगली चुनौती",
      challengeCorrect: "बहुत अच्छे! तुमने सुर की दिशा सही पहचानी।",
      challengeWrong: "लगभग सही! सही जवाब है {a}। फ़र्क फिर से सुनो।",
      challengeEndingDone: "प्यारा अंत! तुमने सुर {n} चुना।",
      challengeCount: "हल की चुनौतियाँ: {n}",
      challengeStep1: "पहला सुर",
      challengeStep2: "दूसरा सुर",
      bakeryIntro: "बेकर ने सुबह के लिए एक प्यारी घंटी की धुन माँगी है।",
      bakeryLocked: "घंटाघर (04) बनने पर बेकरी का काम खुल जाएगा।",
      bakeryRuleNotes: "कम से कम 4 सुर: {n}/4",
      bakeryRuleDistinct: "कम से कम 2 अलग सुर: {d}/2",
      bakeryPlay: "धुन सुनो",
      bakerySubmit: "बेकरी के लिए बजाओ",
      bakeryDone: "बेकर बहुत खुश हुआ! तुम्हारी धुन ने ताज़ी ब्रेड का स्वागत किया।",
      bakeryNeedMore: "गाइड में (या घर के पियानो पर) कम से कम 4 सुर और 2 अलग ऊँचाई बनाओ।",
      parrotOwn: "तोते ने तुम्हारी अपनी धुन गाई!",
    },
  };

  let deps = {
    read: () => null,
    write: async () => false,
    onEditorChange: () => {},
    syncMusic: () => {},
  };
  let audioCtx = null;
  let activeDialog = null;

  function uiCode(state) {
    const raw = state?.nastavenia?.jazykRozhrania || state?.nastavenia?.jazyk || "sk";
    return Object.hasOwn(COPY, raw) ? raw : (raw === "sk" ? "sk" : "en");
  }

  function textFor(code) {
    return COPY[code] || COPY.en;
  }

  function priebehFrom(stateOrView) {
    if (!stateOrView || typeof stateOrView !== "object") return null;
    if (stateOrView.priebeh && typeof stateOrView.priebeh === "object") return stateOrView.priebeh;
    return stateOrView;
  }

  function hasEarlyAccess(stateOrView) {
    const p = priebehFrom(stateOrView);
    if (!p) return false;
    return typeof MusicRules !== "undefined" ? MusicRules.hasEarlyAccess(p) : p.prvyDom == null;
  }

  function hasHomeStudio(stateOrView) {
    const p = priebehFrom(stateOrView);
    if (!p) return false;
    return typeof MusicRules !== "undefined"
      ? MusicRules.hasHomeStudio(p)
      : Boolean(p.prvyDom == null && Array.isArray(p.veci) && p.veci.includes("obyvacka-08"));
  }

  function hasBellTower(stateOrView) {
    const p = priebehFrom(stateOrView);
    if (!p) return false;
    return typeof MusicRules !== "undefined" ? MusicRules.hasBellTower(p) : false;
  }

  function mapTitle(code) {
    return textFor(code).mapTitle;
  }

  function progressBannerText(state, code) {
    const t = textFor(code);
    const ms = typeof MusicRules !== "undefined" ? MusicRules.readState(state?.priebeh) : { guidedDone: [], useTown: false };
    const g = String(ms.guidedDone.length);
    if (!hasBellTower(state)) return t.bannerEarly.replace("{g}", g);
    return t.bannerTower.replace("{g}", g).replace("{m}", ms.useTown ? t.statusCustom : t.statusDefault);
  }

  function isSoundAllowed() {
    if (typeof document !== "undefined" && document.hidden) return false;
    const s = deps.read?.();
    if (!s || s.nastavenia?.zvuk === false) return false;
    return true;
  }

  function ensureAudio() {
    if (typeof window === "undefined") return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playBellNote(freq, { duration = 0.56, delay = 0, gain = 0.14 } = {}) {
    if (!isSoundAllowed()) return false;
    const ctx = ensureAudio();
    if (!ctx) return false;
    try {
      const start = ctx.currentTime + delay;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, start);
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, start);
      g1.gain.setValueAtTime(0.0001, start);
      g1.gain.linearRampToValueAtTime(gain, start + 0.014);
      g1.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      g2.gain.setValueAtTime(0.0001, start);
      g2.gain.linearRampToValueAtTime(gain * 0.24, start + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.55);
      osc1.connect(g1);
      g1.connect(ctx.destination);
      osc2.connect(g2);
      g2.connect(ctx.destination);
      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + duration + 0.03);
      osc2.stop(start + duration * 0.6 + 0.03);
      return true;
    } catch {
      return false;
    }
  }

  function createTownPlayer(canPlayFn = () => false) {
    let song = null;
    let signature = "";
    let wantPlay = false;
    let editorPaused = false;
    let ttsDuck = false;
    let sfxDuckUntil = 0;
    let running = false;
    let timer = null;
    let beatIndex = 0;
    let loopCount = 0;

    function clearTimer() {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function shouldActuallyRun() {
      return Boolean(wantPlay && song && !editorPaused && canPlayFn());
    }

    function breathPauseMs(bpm) {
      const clamped = Math.max(68, Math.min(160, Number(bpm) || 108));
      const t = (160 - clamped) / (160 - 68);
      return Math.round(1800 + t * 700);
    }

    function beatMs(bpm) {
      const clamped = Math.max(68, Math.min(160, Number(bpm) || 108));
      return Math.round(60000 / clamped);
    }

    function scheduleNext(ms) {
      clearTimer();
      if (!running) return;
      timer = setTimeout(tick, ms);
    }

    function tick() {
      if (!shouldActuallyRun()) {
        stop();
        return;
      }
      const noteIdx = song.steps[beatIndex];
      if (noteIdx >= 0 && typeof MusicRules !== "undefined" && MusicRules.NOTES[noteIdx]) {
        const now = Date.now();
        const ducked = ttsDuck || now < sfxDuckUntil;
        const level = ducked ? 0.018 : 0.075;
        playBellNote(MusicRules.NOTES[noteIdx].freq, {
          duration: Math.max(0.42, (beatMs(song.bpm) / 1000) * 1.15),
          gain: level,
        });
      }
      beatIndex++;
      if (beatIndex >= song.steps.length) {
        beatIndex = 0;
        loopCount++;
        scheduleNext(breathPauseMs(song.bpm));
      } else {
        scheduleNext(beatMs(song.bpm));
      }
    }

    function stop() {
      running = false;
      clearTimer();
    }

    function setSong(nextSong, nextSig = "") {
      if (!nextSong || !Array.isArray(nextSong.steps)) {
        song = null;
        signature = "";
        stop();
        return;
      }
      if (nextSig !== signature) {
        song = { instrument: nextSong.instrument || "bell", bpm: nextSong.bpm || 108, steps: nextSong.steps.slice() };
        signature = nextSig;
        beatIndex = 0;
        if (running) {
          scheduleNext(140);
        }
      }
    }

    function sync(shouldPlay) {
      wantPlay = Boolean(shouldPlay);
      if (shouldActuallyRun()) {
        if (!running) {
          running = true;
          beatIndex = 0;
          scheduleNext(160);
        }
      } else {
        stop();
      }
    }

    function setEditorPaused(paused) {
      editorPaused = Boolean(paused);
      if (editorPaused) stop();
      else sync(wantPlay);
    }

    function duck(seconds = 1.2) {
      const ms = Math.max(200, Math.round(Number(seconds) * 1000));
      sfxDuckUntil = Math.max(sfxDuckUntil, Date.now() + ms);
    }

    function setTtsDuck(active) {
      ttsDuck = Boolean(active);
    }

    function debugState() {
      return {
        running,
        hasSong: Boolean(song),
        signature,
        editorPaused,
        ttsDuck,
        beatIndex,
        loopCount,
        bpm: song?.bpm || 0,
      };
    }

    return { setSong, sync, stop, setEditorPaused, duck, setTtsDuck, isRunning: () => running, debugState };
  }

  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function createBellSvg() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 36 36");
    svg.setAttribute("class", "hudba-zvon-svg");
    svg.setAttribute("aria-hidden", "true");
    const loop = document.createElementNS(ns, "circle");
    loop.setAttribute("cx", "18");
    loop.setAttribute("cy", "6");
    loop.setAttribute("r", "2.5");
    loop.setAttribute("fill", "#d89c28");
    const body = document.createElementNS(ns, "path");
    body.setAttribute("d", "M18 8c-5.2 0-8.4 4-8.4 9.5 0 4.3-1.4 6.6-3.1 8.5-.5.5-.1 1.4.6 1.4h21.8c.7 0 1.1-.9.6-1.4-1.7-1.9-3.1-4.2-3.1-8.5C26.4 12 23.2 8 18 8z");
    body.setAttribute("fill", "#f2c45a");
    body.setAttribute("stroke", "#9c6d12");
    body.setAttribute("stroke-width", "1.6");
    const clapper = document.createElementNS(ns, "circle");
    clapper.setAttribute("cx", "18");
    clapper.setAttribute("cy", "29.5");
    clapper.setAttribute("r", "2.8");
    clapper.setAttribute("fill", "#9c6d12");
    const shine = document.createElementNS(ns, "path");
    shine.setAttribute("d", "M14.2 12.6c-.9 1.3-1.4 3.2-1.4 5.4");
    shine.setAttribute("stroke", "#fff4c9");
    shine.setAttribute("stroke-width", "1.8");
    shine.setAttribute("stroke-linecap", "round");
    shine.setAttribute("fill", "none");
    svg.append(loop, body, shine, clapper);
    return svg;
  }

  function buildPitchStairs(notes, highlightAll, t) {
    const wrap = el("div", null, "hudba-schodiky");
    notes.forEach((nIdx, i) => {
      const col = el("div", null, "hudba-schod-stlpec");
      const bar = el("div", MusicRules.NOTES[nIdx].id, `hudba-schod hudba-nota-${nIdx}`);
      bar.style.height = `${34 + nIdx * 16}px`;
      if (highlightAll) bar.classList.add("aktivny");
      const lbl = el("small", notes.length === 2 ? (i === 0 ? t.challengeStep1 : t.challengeStep2) : String(i + 1));
      col.append(bar, lbl);
      wrap.append(col);
    });
    return wrap;
  }

  function reducedMotion() {
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function openDialogMode(mode = "school", initialTab = "guided") {
    const initial = deps.read?.();
    const isStudio = mode === "studio";
    if (!initial) return false;
    if (isStudio ? !hasHomeStudio(initial) : !hasEarlyAccess(initial)) return false;
    if (activeDialog?.open) activeDialog.close();

    const code = uiCode(initial);
    const t = textFor(code);
    const musicInit = MusicRules.readState(initial.priebeh);
    const savedSong = MusicRules.activeSong(initial.priebeh);

    let tab = ["guided", "challenge", "bakery"].includes(initialTab) ? initialTab : "guided";
    let templateId = MusicRules.GUIDED_TEMPLATES.find((tpl) => !musicInit.guidedDone.includes(tpl.id))?.id || "vesela";
    let guidedParts = [0, 0, 0, 0];
    let guidedTempoIdx = 0;
    let guidedDraft = new Array(MusicRules.STEPS).fill(-1);
    let guidedRests = new Array(MusicRules.STEPS).fill(false);
    let guidedMsg = "";
    let freeDraft = savedSong.steps.slice();
    let freeBpm = savedSong.bpm;
    let freeMsg = "";
    let challengeSeed = musicInit.challengesDone;
    let challenge = MusicRules.makeChallenge(challengeSeed);
    let challengeFeedback = null;
    let bakeryMsg = "";
    let randomIdx = 0;

    let playTimers = [];
    let playingKind = "";
    let activeCol = -1;
    let bellTimer = null;

    const box = el("dialog", null, "predmet-trening kronika-dialog hudba-dialog" + (isStudio ? " hudba-studio-dialog" : ""));
    if (isStudio) box.dataset.hudbaStudio = "1";
    else box.dataset.hudbaSkola = "1";
    box.lang = code;
    const dlgTitle = isStudio ? t.studioTitle : (hasBellTower(initial) ? t.titleTower : t.titleEarly);
    box.setAttribute("aria-label", dlgTitle);

    const head = el("header", null, "kronika-hlava");
    const bellSvg = createBellSvg();
    const h2 = el("h2", dlgTitle);
    const closeX = el("button", "×", "zavri");
    closeX.type = "button";
    closeX.setAttribute("aria-label", t.close);
    head.append(bellSvg, h2, closeX);

    const statusBar = el("div", null, "hudba-stav");
    const nav = isStudio ? null : el("div", null, "kronika-taby hudba-taby");
    if (nav) nav.setAttribute("role", "tablist");
    const body = el("section", null, "hudba-telo");
    const foot = el("footer", null, "kronika-pata" + (isStudio ? " hudba-studio-pata" : ""));
    if (isStudio) {
      const schoolBtn = el("button", "🎓 " + t.goSchoolFromStudio, "stavba-akcia kronika-kviz-btn");
      schoolBtn.type = "button";
      schoolBtn.dataset.openSchool = "1";
      schoolBtn.addEventListener("click", () => {
        box.close();
        open("guided");
      });
      foot.append(schoolBtn);
    }
    const doneBtn = el("button", isStudio ? t.close : t.back, "stavba-akcia hlavne");
    doneBtn.type = "button";
    foot.append(doneBtn);

    if (nav) box.append(head, statusBar, nav, body, foot);
    else box.append(head, statusBar, body, foot);

    function ringBell() {
      if (reducedMotion()) return;
      bellSvg.classList.remove("zvoni");
      void bellSvg.getBoundingClientRect();
      bellSvg.classList.add("zvoni");
      if (bellTimer !== null) clearTimeout(bellTimer);
      bellTimer = setTimeout(() => {
        bellSvg.classList.remove("zvoni");
        bellTimer = null;
      }, 360);
    }

    function clearPlayheadDom() {
      for (const n of box.querySelectorAll(".playhead")) n.classList.remove("playhead");
      for (const n of box.querySelectorAll(".hudba-doba-aktivna")) n.classList.remove("hudba-doba-aktivna");
    }

    function applyPlayheadDom(col) {
      clearPlayheadDom();
      if (col < 0) return;
      for (const n of box.querySelectorAll(`[data-col="${col}"]`)) n.classList.add("playhead");
      for (const n of box.querySelectorAll(`[data-beat-label="${col}"]`)) n.classList.add("hudba-doba-aktivna");
    }

    function stopPlayback(updateBtn = true) {
      for (const id of playTimers) clearTimeout(id);
      playTimers = [];
      playingKind = "";
      activeCol = -1;
      clearPlayheadDom();
      if (updateBtn) {
        for (const btn of box.querySelectorAll("[data-play-free]")) btn.textContent = "▶ " + t.play;
      }
    }

    function playSequence(steps, bpm, kind = "preview", onStep = null) {
      if (playingKind === kind && kind === "free") {
        stopPlayback(true);
        return;
      }
      stopPlayback(true);
      playingKind = kind;
      const clampedBpm = MusicRules.clampBpm(bpm);
      const stepMs = Math.round(60000 / clampedBpm);
      if (kind === "free") {
        for (const btn of box.querySelectorAll("[data-play-free]")) btn.textContent = "■ " + t.stop;
      }
      steps.forEach((nIdx, i) => {
        const tid = setTimeout(() => {
          if (!box.open || playingKind !== kind) return;
          activeCol = i;
          applyPlayheadDom(i);
          if (nIdx >= 0) {
            playBellNote(MusicRules.NOTES[nIdx].freq, { duration: Math.max(0.32, (stepMs / 1000) * 1.1), gain: 0.14 });
            ringBell();
          }
          onStep?.(i, nIdx);
        }, i * stepMs);
        playTimers.push(tid);
      });
      const endTid = setTimeout(() => {
        if (!box.open || playingKind !== kind) return;
        stopPlayback(true);
      }, steps.length * stepMs + 260);
      playTimers.push(endTid);
    }

    function stopVoice() {
      if (typeof MestoHlas !== "undefined") MestoHlas.stop();
    }

    function activeVariation() {
      return MusicRules.guidedVariation(templateId, guidedParts, guidedTempoIdx);
    }

    function resetGuided(newTemplateId, nextParts = [0, 0, 0, 0], nextTempoIdx = 0) {
      stopPlayback(true);
      templateId = newTemplateId;
      guidedParts = nextParts.slice();
      guidedTempoIdx = nextTempoIdx;
      guidedDraft = new Array(MusicRules.STEPS).fill(-1);
      guidedRests = new Array(MusicRules.STEPS).fill(false);
      guidedMsg = "";
    }

    function currentState() {
      return deps.read?.() || initial;
    }

    function savePriebeh(mutator) {
      return deps.write((st) => {
        const res = mutator(st);
        return res === false ? null : st.priebeh;
      });
    }

    function renderStatus() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const tower = hasBellTower(s);
      h2.textContent = isStudio ? t.studioTitle : (tower ? t.titleTower : t.titleEarly);
      box.setAttribute("aria-label", h2.textContent);
      const b1 = el("span", `🔔 ${t.instruments.bell} · L1`, "hudba-odznak");
      const b3 = el("span", ms.useTown ? `♪ ${t.statusCustom}` : `♪ ${t.statusDefault}`, "hudba-odznak" + (ms.useTown ? " aktivny" : ""));
      if (isStudio) {
        statusBar.replaceChildren(b1, b3);
      } else {
        const b2 = el("span", t.guidedLabel.replace("{g}", String(ms.guidedDone.length)), "hudba-odznak");
        const bc = el("span", t.guidedCountBadge.replace("{n}", String(ms.guidedCount || ms.guidedDone.length)), "hudba-odznak");
        statusBar.replaceChildren(b1, b2, bc, b3);
      }
    }

    function renderTabs() {
      if (!nav) return;
      const nodes = ["guided", "challenge", "bakery"].map((key) => {
        const b = el("button", t.tabs[key], "kronika-tab");
        b.type = "button";
        b.setAttribute("role", "tab");
        b.dataset.hudbaTab = key;
        b.setAttribute("aria-selected", String(tab === key));
        b.addEventListener("click", () => {
          stopPlayback(true);
          stopVoice();
          tab = key;
          render();
        });
        return b;
      });
      nav.replaceChildren(...nodes);
    }

    function buildGrid({ steps, rests, mode, guideInfo }) {
      const grid = el("div", null, "hudba-mriezka");
      grid.dataset.hudbaGrid = mode;

      // Top corner + beat numbers 1..8
      const corner = el("span", "", "hudba-roh");
      corner.setAttribute("aria-hidden", "true");
      grid.append(corner);
      for (let col = 0; col < MusicRules.STEPS; col++) {
        const labelText = rests?.[col] ? `${col + 1}·—` : String(col + 1);
        const colHead = el("span", labelText, "hudba-doba");
        colHead.dataset.beatLabel = String(col);
        if (guideInfo && !guideInfo.done && guideInfo.nextBeat === col) {
          colHead.classList.add("ciel");
        }
        if (activeCol === col) colHead.classList.add("hudba-doba-aktivna");
        grid.append(colHead);
      }

      // 5 pentatonic rows: A (top) -> C (bottom)
      for (const noteIdx of DISPLAY_ROWS) {
        const note = MusicRules.NOTES[noteIdx];
        const rowLbl = el("span", note.id, `hudba-riadok-nota hudba-nota-${noteIdx}`);
        rowLbl.setAttribute("aria-hidden", "true");
        grid.append(rowLbl);
        for (let col = 0; col < MusicRules.STEPS; col++) {
          const active = steps[col] === noteIdx;
          const isTarget = Boolean(guideInfo && !guideInfo.done && !guideInfo.isRest && guideInfo.nextBeat === col && guideInfo.expectedNote === noteIdx);
          const cell = el("button", active ? note.id : (isTarget ? "●" : ""), `hudba-bunka hudba-nota-${noteIdx}`);
          cell.type = "button";
          cell.dataset.cell = `${col}:${noteIdx}`;
          cell.dataset.col = String(col);
          cell.setAttribute("aria-label", `${t.beatLabel.replace("{b}", String(col + 1))}, ${t.noteName.replace("{n}", note.id)}`);
          cell.setAttribute("aria-pressed", String(active));
          if (active) cell.classList.add("aktivna");
          if (isTarget) cell.dataset.guideTarget = "1";
          if (activeCol === col) cell.classList.add("playhead");

          cell.addEventListener("click", async () => {
            if (mode === "guided") {
              playBellNote(note.freq, { duration: 0.34, gain: 0.14 });
              ringBell();
              const av = activeVariation();
              const info = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps);
              if (info.done) return;
              if (info.isRest) {
                guidedMsg = t.guideWrongRest.replace("{b}", String(info.nextBeat + 1));
                render();
                return;
              }
              if (col === info.nextBeat && noteIdx === info.expectedNote) {
                guidedDraft[col] = noteIdx;
                guidedRests[col] = false;
                guidedMsg = "";
                const after = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps);
                if (after.done) {
                  await savePriebeh((s) => MusicRules.markGuidedComplete(s.priebeh, av.id, true, av));
                  freeDraft = av.steps.slice();
                  freeBpm = av.bpm;
                  deps.syncMusic?.();
                }
              } else {
                guidedMsg = t.guideWrongNote
                  .replace("{b}", String(info.nextBeat + 1))
                  .replace("{n}", MusicRules.NOTES[info.expectedNote].id);
              }
              render();
            } else {
              const nextVal = steps[col] === noteIdx ? -1 : noteIdx;
              freeDraft[col] = nextVal;
              freeMsg = "";
              if (nextVal >= 0) {
                playBellNote(note.freq, { duration: 0.34, gain: 0.14 });
                ringBell();
              }
              render();
            }
          });
          grid.append(cell);
        }
      }
      return grid;
    }

    function renderGuided() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const tower = hasBellTower(s);
      const tpl = MusicRules.guidedTemplate(templateId);
      const av = activeVariation();
      const [tplName, tplDesc] = t.templates[tpl.id];
      const info = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps);

      const picker = el("div", null, "dom-pilulky hudba-sablony");
      for (const entry of MusicRules.GUIDED_TEMPLATES) {
        const [name] = t.templates[entry.id];
        const done = ms.guidedDone.includes(entry.id);
        const btn = el("button", (done ? "✓ " : "") + name, "kronika-filter");
        btn.type = "button";
        btn.dataset.templateId = entry.id;
        btn.setAttribute("aria-pressed", String(entry.id === tpl.id));
        btn.addEventListener("click", () => {
          resetGuided(entry.id);
          render();
        });
        picker.append(btn);
      }

      const card = el("article", null, "dom-zaujimavost-karta hudba-sablona-karta");
      const metaRow = el("div", null, "hudba-meta-riadok");
      const varBadge = el("span", t.variantBadge.replace("{n}", String(av.variantNumber)), "hudba-chip hudba-var-badge");
      varBadge.dataset.guideVariant = "1";
      metaRow.append(
        el("strong", tplName),
        el("span", `${t.tempoNames[tpl.tempoId]} · ${av.bpm} BPM`, "hudba-chip"),
        varBadge,
        el("span", t.stepProgress.replace("{c}", String(info.completed)), "hudba-chip")
      );
      const descEl = el("p", tplDesc, "kronika-vysvetlenie");
      const partsRow = el("div", null, "hudba-casti");
      for (let pi = 0; pi < MusicRules.GUIDED_PARTS.length; pi++) {
        const pb = el("button", `${t.partNames[pi]} · ${guidedParts[pi] + 1}/5`, "kronika-filter hudba-cast-btn");
        pb.type = "button";
        pb.dataset.guidePart = String(pi);
        pb.addEventListener("click", () => {
          stopPlayback(true);
          guidedParts[pi] = (guidedParts[pi] + 1) % MusicRules.MOTIFS_PER_PART;
          for (let b = pi * 2; b < MusicRules.STEPS; b++) {
            guidedDraft[b] = -1;
            guidedRests[b] = false;
          }
          guidedMsg = "";
          render();
        });
        partsRow.append(pb);
      }
      const shuffleBtn = el("button", "🎲 " + t.shuffleBtn, "stavba-akcia kronika-kviz-btn hudba-shuffle-btn");
      shuffleBtn.type = "button";
      shuffleBtn.dataset.guideShuffle = "1";
      shuffleBtn.addEventListener("click", () => {
        const nextIdx = MusicRules.nextVariationIndex(av.variantIndex);
        resetGuided(tpl.id, MusicRules.partsFromIndex(nextIdx), (guidedTempoIdx + 1) % tpl.bpms.length);
        render();
      });
      partsRow.append(shuffleBtn);
      card.append(
        metaRow,
        typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
          ? MestoHlas.attachExplanation(descEl, tplDesc, code, code)
          : descEl,
        el("p", t.partsIntro, "hudba-casti-popis"),
        partsRow
      );

      const nodes = [el("p", t.guidedIntro, "kronika-uvod"), picker, card];

      if (!info.done) {
        const hintText = info.isRest
          ? t.guideRestHint.replace("{b}", String(info.nextBeat + 1))
          : t.guideNoteHint
            .replace("{b}", String(info.nextBeat + 1))
            .replace("{n}", MusicRules.NOTES[info.expectedNote].id);
        const hintEl = el("p", guidedMsg || hintText, "hudba-asistent");
        hintEl.dataset.guideHint = "1";
        hintEl.setAttribute("aria-live", "polite");
        nodes.push(hintEl);
      }

      nodes.push(buildGrid({ steps: guidedDraft, rests: guidedRests, mode: "guided", guideInfo: info }));

      if (!info.done && info.isRest) {
        const restBtn = el("button", t.guideRestBtn.replace("{b}", String(info.nextBeat + 1)), "stavba-akcia hlavne hudba-pauza-btn");
        restBtn.type = "button";
        restBtn.dataset.guideRest = "1";
        restBtn.addEventListener("click", async () => {
          guidedDraft[info.nextBeat] = -1;
          guidedRests[info.nextBeat] = true;
          guidedMsg = "";
          const after = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps);
          if (after.done) {
            await savePriebeh((st) => MusicRules.markGuidedComplete(st.priebeh, av.id, true, av));
            freeDraft = av.steps.slice();
            freeBpm = av.bpm;
            deps.syncMusic?.();
          }
          render();
        });
        nodes.push(restBtn);
      }

      const actions = el("div", null, "hudba-akcie");
      const listenBtn = el("button", "♪ " + t.guideListen, "stavba-akcia kronika-kviz-btn");
      listenBtn.type = "button";
      listenBtn.dataset.playTemplate = "1";
      listenBtn.addEventListener("click", () => playSequence(av.steps, av.bpm, "template"));

      const draftBtn = el("button", "▶ " + t.guidePlayDraft, "stavba-akcia kronika-kviz-btn");
      draftBtn.type = "button";
      draftBtn.dataset.playDraft = "1";
      draftBtn.addEventListener("click", () => playSequence(guidedDraft, av.bpm, "draft"));
      actions.append(listenBtn, draftBtn);

      if (!info.done) {
        const stepBtn = el("button", "💡 " + t.guideStepBtn, "stavba-akcia kronika-kviz-btn");
        stepBtn.type = "button";
        stepBtn.dataset.guideStep = "1";
        stepBtn.addEventListener("click", async () => {
          const cur = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps);
          if (cur.done) return;
          if (cur.isRest) {
            guidedDraft[cur.nextBeat] = -1;
            guidedRests[cur.nextBeat] = true;
          } else {
            guidedDraft[cur.nextBeat] = cur.expectedNote;
            playBellNote(MusicRules.NOTES[cur.expectedNote].freq, { duration: 0.34, gain: 0.14 });
            ringBell();
          }
          guidedMsg = "";
          const after = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps);
          if (after.done) {
            await savePriebeh((st) => MusicRules.markGuidedComplete(st.priebeh, av.id, true, av));
            freeDraft = av.steps.slice();
            freeBpm = av.bpm;
            deps.syncMusic?.();
          }
          render();
        });

        const fillBtn = el("button", t.guideFillBtn, "stavba-akcia kronika-kviz-btn");
        fillBtn.type = "button";
        fillBtn.dataset.guideFill = "1";
        fillBtn.addEventListener("click", async () => {
          guidedDraft = av.steps.slice();
          guidedRests = av.steps.map((v) => v === -1);
          guidedMsg = "";
          await savePriebeh((st) => MusicRules.markGuidedComplete(st.priebeh, av.id, true, av));
          freeDraft = av.steps.slice();
          freeBpm = av.bpm;
          deps.syncMusic?.();
          playSequence(av.steps, av.bpm, "template");
          render();
        });
        actions.append(stepBtn, fillBtn);
      }
      nodes.push(actions);

      if (info.done) {
        const win = el("div", null, "hudba-oslavena");
        win.dataset.guideDone = "1";
        win.append(
          el("strong", t.guideDoneTitle.replace("{t}", tplName)),
          el("p", t.guideDoneText.replace("{bpm}", String(av.bpm)))
        );
        const winBtns = el("div", null, "hudba-akcie");
        const nextVarBtn = el("button", "🎲 " + t.nextVariationBtn, "stavba-akcia kronika-kviz-btn");
        nextVarBtn.type = "button";
        nextVarBtn.dataset.guideNextVar = "1";
        nextVarBtn.addEventListener("click", () => {
          const nextIdx = MusicRules.nextVariationIndex(av.variantIndex);
          resetGuided(tpl.id, MusicRules.partsFromIndex(nextIdx), (guidedTempoIdx + 1) % tpl.bpms.length);
          render();
        });
        winBtns.append(nextVarBtn);
        if (hasHomeStudio(s)) {
          const goStudio = el("button", "🎹 " + t.goStudioBtn, "stavba-akcia hlavne");
          goStudio.type = "button";
          goStudio.dataset.goStudio = "1";
          goStudio.addEventListener("click", () => {
            box.close();
            if (typeof document !== "undefined") {
              document.dispatchEvent(new CustomEvent("mesto:otvor-izbu", { detail: "obyvacka" }));
            }
            openStudio();
          });
          winBtns.append(goStudio);
        }

        if (winBtns.childNodes.length) win.append(winBtns);
        if (!hasHomeStudio(s)) {
          const lockNote = el("p", t.studioLockedNote, "kronika-poznamka");
          lockNote.dataset.studioLocked = "1";
          win.append(lockNote);
        }
        nodes.push(win);
      } else {
        if (hasHomeStudio(s)) {
          const goStudio = el("button", "🎹 " + t.goStudioBtn, "stavba-akcia kronika-kviz-btn");
          goStudio.type = "button";
          goStudio.dataset.goStudio = "1";
          goStudio.addEventListener("click", () => {
            box.close();
            if (typeof document !== "undefined") {
              document.dispatchEvent(new CustomEvent("mesto:otvor-izbu", { detail: "obyvacka" }));
            }
            openStudio();
          });
          nodes.push(goStudio);
        } else {
          const lockNote = el("p", t.studioLockedNote, "kronika-poznamka");
          lockNote.dataset.studioLocked = "1";
          nodes.push(lockNote);
        }
      }

      if (tower) {
        const schoolTown = el("section", null, "dom-zaujimavost-karta hudba-mesto-box");
        schoolTown.append(el("h3", "🔔 " + t.townTitle));
        const stBtns = el("div", null, "hudba-akcie");
        const useSaved = el("button", "🔔 " + t.useTownBtn, "stavba-akcia hlavne");
        useSaved.type = "button";
        useSaved.dataset.useTown = "1";
        useSaved.setAttribute("aria-pressed", String(ms.useTown));
        useSaved.addEventListener("click", async () => {
          const curSong = MusicRules.activeSong(currentState().priebeh);
          const stepsToUse = info.done ? av.steps : curSong.steps;
          const bpmToUse = info.done ? av.bpm : curSong.bpm;
          if (MusicRules.countNotes(stepsToUse) < 2) {
            guidedMsg = t.needTwoNotes;
            render();
            return;
          }
          await savePriebeh((st) => {
            MusicRules.saveSong(st.priebeh, { steps: stepsToUse, bpm: bpmToUse, instrument: "bell" });
            MusicRules.setUseTown(st.priebeh, true);
          });
          deps.syncMusic?.();
          guidedMsg = t.townActiveMsg;
          renderStatus();
          render();
        });
        const restoreBtn = el("button", "🎵 " + t.restoreTownBtn, "stavba-akcia kronika-kviz-btn");
        restoreBtn.type = "button";
        restoreBtn.dataset.restoreMusic = "1";
        restoreBtn.setAttribute("aria-pressed", String(!ms.useTown));
        restoreBtn.addEventListener("click", async () => {
          await savePriebeh((st) => { MusicRules.setUseTown(st.priebeh, false); });
          deps.syncMusic?.();
          guidedMsg = t.townRestoredMsg;
          renderStatus();
          render();
        });
        stBtns.append(useSaved, restoreBtn);
        schoolTown.append(stBtns);
        if (guidedMsg && info.done) schoolTown.append(el("p", guidedMsg, "dom-zviera-sprava"));
        nodes.push(schoolTown);
      }

      if (s.nastavenia?.zvuk === false || s.nastavenia?.hudba === false) {
        nodes.push(el("p", t.soundOffNote, "kronika-poznamka"));
      }
      body.replaceChildren(...nodes);
    }

    function renderFree() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const tower = hasBellTower(s);

      const tempoRow = el("div", null, "hudba-volby-riadok");
      tempoRow.append(el("span", t.tempoLabel, "dom-sekcia-nadpis"));
      for (const preset of MusicRules.TEMPO_PRESETS) {
        const tb = el("button", `${t.tempoNames[preset.id]} (${preset.bpm})`, "kronika-filter");
        tb.type = "button";
        tb.dataset.tempoBpm = String(preset.bpm);
        tb.setAttribute("aria-pressed", String(freeBpm === preset.bpm));
        tb.addEventListener("click", () => {
          freeBpm = preset.bpm;
          render();
        });
        tempoRow.append(tb);
      }

      const instRow = el("div", null, "hudba-volby-riadok");
      instRow.append(el("span", t.instrumentsLabel, "dom-sekcia-nadpis"));
      const instList = el("div", null, "dom-pilulky");
      for (const inst of MusicRules.INSTRUMENTS) {
        const unlocked = inst.unlockLevel <= 1;
        const ib = el("button", `${unlocked ? "🔔" : "🔒"} ${t.instruments[inst.id]} · L${inst.unlockLevel}`, "kronika-filter hudba-nastroj");
        ib.type = "button";
        ib.disabled = !unlocked;
        ib.setAttribute("aria-pressed", String(unlocked));
        if (!unlocked) ib.title = t.lockedLevel.replace("{l}", String(inst.unlockLevel));
        instList.append(ib);
      }
      instRow.append(instList);

      const summaryRow = el("div", null, "hudba-zhrnutie-not");
      summaryRow.setAttribute("aria-hidden", "true");
      for (let i = 0; i < MusicRules.STEPS; i++) {
        const v = freeDraft[i];
        summaryRow.append(el("span", v >= 0 ? MusicRules.NOTES[v].id : "—", "hudba-nota-znak"));
      }

      const actions = el("div", null, "hudba-akcie");
      const playBtn = el("button", playingKind === "free" ? "■ " + t.stop : "▶ " + t.play, "stavba-akcia hlavne");
      playBtn.type = "button";
      playBtn.dataset.playFree = "1";
      playBtn.addEventListener("click", () => playSequence(freeDraft, freeBpm, "free"));

      const randBtn = el("button", t.randomBtn, "stavba-akcia kronika-kviz-btn");
      randBtn.type = "button";
      randBtn.dataset.randomSong = "1";
      randBtn.addEventListener("click", () => {
        freeDraft = RANDOM_SEEDS[randomIdx % RANDOM_SEEDS.length].slice();
        randomIdx++;
        freeMsg = "";
        render();
      });

      const clearBtn = el("button", t.clearBtn, "stavba-akcia kronika-kviz-btn");
      clearBtn.type = "button";
      clearBtn.dataset.clearSong = "1";
      clearBtn.addEventListener("click", () => {
        stopPlayback(true);
        freeDraft = new Array(MusicRules.STEPS).fill(-1);
        freeMsg = t.clearedMsg;
        render();
      });

      const saveBtn = el("button", t.saveBtn, "stavba-akcia kronika-kviz-btn");
      saveBtn.type = "button";
      saveBtn.dataset.saveSong = "1";
      saveBtn.addEventListener("click", async () => {
        await savePriebeh((st) => MusicRules.saveSong(st.priebeh, { steps: freeDraft, bpm: freeBpm, instrument: "bell" }));
        deps.syncMusic?.();
        freeMsg = t.savedMsg;
        renderStatus();
        render();
      });
      actions.append(playBtn, randBtn, clearBtn, saveBtn);

      const townBox = el("section", null, "dom-zaujimavost-karta hudba-mesto-box");
      townBox.append(el("h3", "🔔 " + t.townTitle));
      if (tower) {
        const townBtns = el("div", null, "hudba-akcie");
        const useBtn = el("button", "🔔 " + t.useTownBtn, "stavba-akcia hlavne");
        useBtn.type = "button";
        useBtn.dataset.useTown = "1";
        useBtn.setAttribute("aria-pressed", String(ms.useTown));
        useBtn.addEventListener("click", async () => {
          if (MusicRules.countNotes(freeDraft) < 2) {
            freeMsg = t.needTwoNotes;
            render();
            return;
          }
          await savePriebeh((st) => {
            MusicRules.saveSong(st.priebeh, { steps: freeDraft, bpm: freeBpm, instrument: "bell" });
            MusicRules.setUseTown(st.priebeh, true);
          });
          deps.syncMusic?.();
          freeMsg = t.townActiveMsg;
          renderStatus();
          render();
        });
        const restoreBtn = el("button", "🎵 " + t.restoreTownBtn, "stavba-akcia kronika-kviz-btn");
        restoreBtn.type = "button";
        restoreBtn.dataset.restoreMusic = "1";
        restoreBtn.setAttribute("aria-pressed", String(!ms.useTown));
        restoreBtn.addEventListener("click", async () => {
          await savePriebeh((st) => {
            MusicRules.setUseTown(st.priebeh, false);
          });
          deps.syncMusic?.();
          freeMsg = t.townRestoredMsg;
          renderStatus();
          render();
        });
        townBtns.append(useBtn, restoreBtn);
        townBox.append(townBtns);
      } else {
        const lockedP = el("p", t.townLocked, "kronika-poznamka");
        lockedP.dataset.townLocked = "1";
        townBox.append(lockedP);
      }

      const nodes = [
        el("p", t.freeIntro, "kronika-uvod"),
        tempoRow,
        instRow,
        buildGrid({ steps: freeDraft, rests: null, mode: "studio", guideInfo: null }),
        summaryRow,
        actions,
      ];
      if (freeMsg) nodes.push(el("p", freeMsg, "dom-zviera-sprava"));
      nodes.push(townBox);
      if (s.nastavenia?.zvuk === false || s.nastavenia?.hudba === false) {
        nodes.push(el("p", t.soundOffNote, "kronika-poznamka"));
      }
      body.replaceChildren(...nodes);
    }

    function playChallengePreview() {
      challenge.notes.forEach((nIdx, i) => {
        const tid = setTimeout(() => {
          if (!box.open) return;
          playBellNote(MusicRules.NOTES[nIdx].freq, { duration: 0.42, gain: 0.14 });
          ringBell();
        }, i * 380);
        playTimers.push(tid);
      });
    }

    function renderChallenge() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const card = el("article", null, "dom-zaujimavost-karta hudba-vyzva-karta");
      card.append(el("h3", challenge.type === "compare" ? t.challengeCompareQ : t.challengeEndingQ));
      card.append(buildPitchStairs(challenge.notes, true, t));

      const replayBtn = el("button", "♪ " + t.challengeReplay, "stavba-akcia kronika-kviz-btn");
      replayBtn.type = "button";
      replayBtn.dataset.challengeReplay = "1";
      replayBtn.addEventListener("click", playChallengePreview);

      const answers = el("div", null, "hudba-akcie");
      if (challenge.type === "compare") {
        for (const [val, label] of [["higher", t.challengeHigher], ["lower", t.challengeLower]]) {
          const ab = el("button", label, "stavba-akcia hlavne");
          ab.type = "button";
          ab.dataset.challengeAnswer = val;
          ab.addEventListener("click", async () => {
            const res = MusicRules.gradeChallenge(challenge, val);
            if (res.ok) {
              await savePriebeh((st) => MusicRules.recordChallengeWin(st.priebeh));
              challengeFeedback = { ok: true, text: t.challengeCorrect };
            } else {
              const ansLabel = res.correct === "higher" ? t.challengeHigher : t.challengeLower;
              challengeFeedback = { ok: false, text: t.challengeWrong.replace("{a}", ansLabel) };
              playChallengePreview();
            }
            render();
          });
          answers.append(ab);
        }
      } else {
        MusicRules.NOTES.forEach((n, idx) => {
          const ab = el("button", n.id, `stavba-akcia hudba-nota-${idx}`);
          ab.type = "button";
          ab.dataset.challengeAnswer = String(idx);
          ab.addEventListener("click", async () => {
            playBellNote(n.freq, { duration: 0.45, gain: 0.14 });
            ringBell();
            await savePriebeh((st) => MusicRules.recordChallengeWin(st.priebeh));
            challengeFeedback = { ok: true, text: t.challengeEndingDone.replace("{n}", n.id) };
            render();
          });
          answers.append(ab);
        });
      }

      const nodes = [el("p", t.challengeIntro, "kronika-uvod"), card, replayBtn, answers];
      if (challengeFeedback) {
        const fb = el("p", challengeFeedback.text, challengeFeedback.ok ? "dom-zviera-sprava" : "hudba-chyba-sprava");
        fb.dataset.challengeFeedback = challengeFeedback.ok ? "ok" : "wrong";
        nodes.push(fb);
        const nextBtn = el("button", t.challengeNext, "stavba-akcia kronika-kviz-btn");
        nextBtn.type = "button";
        nextBtn.dataset.challengeNext = "1";
        nextBtn.addEventListener("click", () => {
          challengeSeed++;
          challenge = MusicRules.makeChallenge(challengeSeed);
          challengeFeedback = null;
          render();
        });
        nodes.push(nextBtn);
      }
      nodes.push(el("p", t.challengeCount.replace("{n}", String(ms.challengesDone)), "kronika-poznamka"));
      body.replaceChildren(...nodes);
    }

    function renderBakery() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const tower = hasBellTower(s);
      if (!tower) {
        const lock = el("div", null, "dom-zaujimavost-karta");
        lock.dataset.bakeryLocked = "1";
        lock.append(el("h3", "🥖 " + t.tabs.bakery), el("p", t.bakeryLocked, "kronika-vysvetlenie"));
        body.replaceChildren(lock);
        return;
      }
      const notes = MusicRules.countNotes(freeDraft);
      const dist = MusicRules.distinctNotes(freeDraft);
      const ready = MusicRules.isBakeryJingleReady(freeDraft);
      const card = el("article", null, "dom-zaujimavost-karta");
      card.append(el("h3", "🥖 " + t.tabs.bakery), el("p", t.bakeryIntro, "kronika-vysvetlenie"));
      const checks = el("ul", null, "hudba-zoznam");
      checks.append(
        el("li", (notes >= 4 ? "✓ " : "○ ") + t.bakeryRuleNotes.replace("{n}", String(notes))),
        el("li", (dist >= 2 ? "✓ " : "○ ") + t.bakeryRuleDistinct.replace("{d}", String(dist)))
      );
      card.append(checks);

      const btns = el("div", null, "hudba-akcie");
      const previewBtn = el("button", "♪ " + t.bakeryPlay, "stavba-akcia kronika-kviz-btn");
      previewBtn.type = "button";
      previewBtn.dataset.bakeryPlay = "1";
      previewBtn.addEventListener("click", () => playSequence(freeDraft, freeBpm, "bakery"));

      const submitBtn = el("button", "🔔 " + t.bakerySubmit, "stavba-akcia hlavne");
      submitBtn.type = "button";
      submitBtn.dataset.bakerySubmit = "1";
      submitBtn.disabled = !ready;
      submitBtn.addEventListener("click", async () => {
        if (!MusicRules.isBakeryJingleReady(freeDraft)) {
          bakeryMsg = t.bakeryNeedMore;
          render();
          return;
        }
        const ok = await savePriebeh((st) => MusicRules.completeBakeryJingle(st.priebeh, freeDraft));
        if (ok) {
          playSequence(freeDraft, freeBpm, "bakery");
          bakeryMsg = t.bakeryDone;
          renderStatus();
          render();
        }
      });
      btns.append(previewBtn, submitBtn);

      const nodes = [card, btns];
      if (ms.bakeryJingle || bakeryMsg) {
        const msg = el("p", bakeryMsg || t.bakeryDone, "dom-zviera-sprava");
        msg.dataset.bakeryDone = "1";
        nodes.push(msg);
      } else if (!ready) {
        nodes.push(el("p", t.bakeryNeedMore, "kronika-poznamka"));
      }
      body.replaceChildren(...nodes);
    }

    function render() {
      renderStatus();
      if (isStudio) {
        renderFree();
        return;
      }
      renderTabs();
      if (tab === "guided") renderGuided();
      else if (tab === "challenge") renderChallenge();
      else renderBakery();
    }

    closeX.addEventListener("click", () => box.close());
    doneBtn.addEventListener("click", () => box.close());
    box.addEventListener("close", () => {
      stopPlayback(false);
      if (bellTimer !== null) {
        clearTimeout(bellTimer);
        bellTimer = null;
      }
      stopVoice();
      if (activeDialog === box) activeDialog = null;
      deps.onEditorChange?.(false);
      box.remove();
    });

    deps.onEditorChange?.(true);
    document.body.append(box);
    activeDialog = box;
    render();
    box.showModal();
    closeX.focus({ preventScroll: true });
    return true;
  }

  function open(initialTab = "guided") {
    return openDialogMode("school", initialTab);
  }

  function openStudio() {
    return openDialogMode("studio", "free");
  }

  return Object.freeze({
    bind(read, write, hooks) {
      if (typeof read === "function") deps.read = read;
      if (typeof write === "function") deps.write = write;
      if (hooks && typeof hooks === "object") {
        if (typeof hooks.onEditorChange === "function") deps.onEditorChange = hooks.onEditorChange;
        if (typeof hooks.syncMusic === "function") deps.syncMusic = hooks.syncMusic;
      }
    },
    hasEarlyAccess,
    hasHomeStudio,
    hasBellTower,
    mapTitle,
    progressBannerText,
    textFor,
    playBellNote,
    createTownPlayer,
    open,
    openStudio,
    close() { if (activeDialog?.open) activeDialog.close(); },
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoHudobnaSkola = MestoHudobnaSkola;
