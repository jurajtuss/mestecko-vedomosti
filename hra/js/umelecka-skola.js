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
      studioLockedNote: "Vlastné Domáce štúdio sa odomkne s nábytkom Pianíno v obývačke Domu 06 — získaš ho automaticky na úrovni L2 v Hudobnej škole (3 úlohy) alebo v bonusových otázkach.",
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
      bakerySubmit: "Zahrať pre pekáreň",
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
      studioLockedNote: "Your Home Studio unlocks with the Piano furniture in House 06 — earned automatically at Music School L2 (3 tasks) or from bonus questions.",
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
      bakerySubmit: "Play for the bakery",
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
      studioLockedNote: "Das Heimstudio schaltet sich mit dem Klavier-Möbelstück in Haus 06 frei — automatisch ab Musikschule L2 (3 Aufgaben) oder durch Bonusfragen.",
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
      bakerySubmit: "Für die Bäckerei spielen",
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
      studioLockedNote: "Домашняя студия откроется с мебелью «Пианино» в доме 06 — автоматически на уровне L2 (3 задания) или за бонусные вопросы.",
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
      bakerySubmit: "Сыграть для пекарни",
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
      studioLockedNote: "获得小屋 06 的钢琴家具后即可开启家庭工作室——在音乐学校升至 L2（3 个任务）会自动赠送，也能从奖励题目获得。",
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
      bakerySubmit: "为面包店演奏",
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
      studioLockedNote: "おうちスタジオは いえ 06 のピアノでひらくよ。音楽学校の L2（3もんだい）で自動でもらえるほか、ボーナス問題でも手に入るよ。",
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
      bakerySubmit: "パンやさんのために奏でる",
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
      studioLockedNote: "होम स्टूडियो घर 06 के पियानो फर्नीचर से खुलता है — यह संगीत स्कूल में L2 (3 कार्य) पर अपने-आप या बोनस प्रश्नों से मिलता है।",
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
      bakerySubmit: "बेकरी के लिए धुन बजाओ",
      bakeryDone: "बेकर बहुत खुश हुआ! तुम्हारी धुन ने ताज़ी ब्रेड का स्वागत किया।",
      bakeryNeedMore: "गाइड में (या घर के पियानो पर) कम से कम 4 सुर और 2 अलग ऊँचाई बनाओ।",
      parrotOwn: "तोते ने तुम्हारी अपनी धुन गाई!",
    },
  };

  const COPY_L23 = {
    sk: {
      instrumentsLabel: "Nástroje (L1–L3 aktívne · L4–L5 prídu čoskoro):",
      levelBadge: "Úroveň L{l}",
      nextL2: "Do L2: {p}/3 úloh",
      nextL3: "Do L3: {p}/6 · {m}/3 nálady",
      maxLevelBadge: "L3 · L1–L3 odomknuté",
      levelUpTitle: "Nová hudobná úroveň: L{l}!",
      levelUpL2: "Odomkol sa zvuk Pianína v škole, 16 dôb (2 takty), rytmická stopa, rytmické výzvy aj nábytok Pianíno v obývačke Domu 06 (Domáce štúdio na 2 skladby)!",
      levelUpL3: "Odomkla sa Flauta, 8-tónová stupnica C-dur / a-mol, 3 skladby doma, výzvy dur/mol a zákazka Námestie!",
      scaleLabel: "Stupnica:",
      scales: { pentatonic: "Pentatonika (5)", major: "C-dur (8)", minor: "a-mol (8)" },
      lengthLabel: "Dĺžka:",
      len8: "8 dôb (1 takt)",
      len16: "16 dôb (2 takty)",
      measure1: "Takt 1 (1–8)",
      measure2: "Takt 2 (9–16)",
      rhythmLabel: "Rytmus:",
      rhythms: { none: "Bez rytmu", pulse: "Jemný tep", march: "Pochod", bounce: "Tanec" },
      songsLabel: "Moje skladby:",
      songSlot: "Skladba {n}",
      songLocked: "Od L{l}",
      pianoLevelHint: "Úroveň L{l} · Skladby: {s}/3",
      challengeRhythmQ: "Pozri sa a započúvaj sa do rytmu. Ktorý vzor hrá?",
      challengeModeQ: "Znie tento súzvuk jasne (dur) alebo pokojne smutne (mol)?",
      challengeIntervalQ: "Sú tieto dva tóny vedľa seba (krok) alebo ďaleko od seba (skok)?",
      modeMajor: "☀ Dur (jasný)",
      modeMinor: "🌙 Mol (pokojný)",
      intervalStep: "→ Krok (blízko)",
      intervalLeap: "⤴ Skok (ďaleko)",
      challengeRhythmOk: "Výborne! Správne si spoznal rytmus {r}.",
      challengeModeOk: "Výborne! Rozpoznal si náladu {m}.",
      challengeIntervalOk: "Výborne! Správne si určil {i}.",
      challengeGenericWrong: "Skoro! Správna odpoveď je {a}. Skús si ju pozrieť a vypočuť znova.",
      squareTitle: "Zvučka pre Námestie",
      squareIntro: "Od úrovne L3 zlož dlhšiu alebo pestrejšiu zvučku pre celé námestie!",
      squareLocked: "Zákazka Námestie sa odomkne od hudobnej úrovne L3 (6 úloh a 3 rôzne nálady).",
      squareRuleNotes: "Aspoň 8 tónov a 3 výšky ({n}/8, {d}/3) — alebo 4 výšky s 16 dobami, stupnicou či rytmom.",
      squarePlay: "Prehrať zvučku námestia",
      squareSubmit: "Rozozvučať námestie",
      squareDone: "Celé námestie tlieska! Tvoja slávnostná zvučka krásne znela ostrovom.",
      squareNeedMore: "Pridaj ešte pár tónov alebo prepni na 16 dôb, dur/mol či rytmus.",
      rhythmStrong: "Silná doba",
      rhythmLight: "Ľahká doba",
      rhythmRest: "Ticho",
      townActiveMsg: "V meste hrá tvoja vlastná hudba!",
    },
    en: {
      instrumentsLabel: "Instruments (L1–L3 active · L4–L5 coming soon):",
      levelBadge: "Level L{l}",
      nextL2: "To L2: {p}/3 tasks",
      nextL3: "To L3: {p}/6 · {m}/3 moods",
      maxLevelBadge: "L3 · L1–L3 unlocked",
      levelUpTitle: "New music level: L{l}!",
      levelUpL2: "Unlocked: Piano sound in School, 16 beats (2 measures), rhythm track, rhythm challenges, plus the Piano furniture in House 06 (Home Studio for 2 songs)!",
      levelUpL3: "Flute, 8-note C-major / A-minor scales, 3 home songs, major/minor challenges and Square Jingle are unlocked!",
      scaleLabel: "Scale:",
      scales: { pentatonic: "Pentatonic (5)", major: "C major (8)", minor: "A minor (8)" },
      lengthLabel: "Length:",
      len8: "8 beats (1 bar)",
      len16: "16 beats (2 bars)",
      measure1: "Bar 1 (1–8)",
      measure2: "Bar 2 (9–16)",
      rhythmLabel: "Rhythm:",
      rhythms: { none: "No beat", pulse: "Soft pulse", march: "March", bounce: "Bounce" },
      songsLabel: "My songs:",
      songSlot: "Song {n}",
      songLocked: "From L{l}",
      pianoLevelHint: "Level L{l} · Songs: {s}/3",
      challengeRhythmQ: "Look at and listen to the beat. Which rhythm pattern is this?",
      challengeModeQ: "Does this chord sound bright (major) or gently calm (minor)?",
      challengeIntervalQ: "Are these two notes next to each other (step) or far apart (leap)?",
      modeMajor: "☀ Major (bright)",
      modeMinor: "🌙 Minor (calm)",
      intervalStep: "→ Step (close)",
      intervalLeap: "⤴ Leap (wide)",
      challengeRhythmOk: "Great job! You spotted the {r} rhythm.",
      challengeModeOk: "Great job! You heard the {m} mood.",
      challengeIntervalOk: "Great job! You picked {i}.",
      challengeGenericWrong: "Close! The right answer is {a}. Look and listen once more.",
      squareTitle: "Town Square Jingle",
      squareIntro: "From level L3, craft a longer or richer jingle for the whole town square!",
      squareLocked: "The Square Jingle unlocks at music level L3 (6 tasks and 3 different moods).",
      squareRuleNotes: "At least 8 notes and 3 pitches ({n}/8, {d}/3) — or 4 pitches with 16 beats, scale or rhythm.",
      squarePlay: "Play square jingle",
      squareSubmit: "Play for the square",
      squareDone: "The whole square is cheering! Your festive jingle echoed across the island.",
      squareNeedMore: "Add a few more notes or switch to 16 beats, major/minor or a rhythm.",
      rhythmStrong: "Strong beat",
      rhythmLight: "Light tap",
      rhythmRest: "Silence",
      townActiveMsg: "Your own music is now playing in town!",
    },
    de: {
      instrumentsLabel: "Instrumente (L1–L3 aktiv · L4–L5 bald):",
      levelBadge: "Stufe L{l}",
      nextL2: "Bis L2: {p}/3 Übungen",
      nextL3: "Bis L3: {p}/6 · {m}/3 Stimmungen",
      maxLevelBadge: "L3 · L1–L3 frei",
      levelUpTitle: "Neue Musikstufe: L{l}!",
      levelUpL2: "Freigeschaltet: Klavier-Klang in der Schule, 16 Schläge (2 Takte), Rhythmusspur, Rhythmus-Aufgaben sowie das Klavier-Möbelstück in Haus 06 (Heimstudio für 2 Stücke)!",
      levelUpL3: "Flöte, 8-Ton-Tonleiter C-Dur / a-Moll, 3 Stücke zu Hause, Dur/Moll-Aufgaben und Platz-Jingle sind frei!",
      scaleLabel: "Tonleiter:",
      scales: { pentatonic: "Pentatonik (5)", major: "C-Dur (8)", minor: "a-Moll (8)" },
      lengthLabel: "Länge:",
      len8: "8 Schläge (1 Takt)",
      len16: "16 Schläge (2 Takte)",
      measure1: "Takt 1 (1–8)",
      measure2: "Takt 2 (9–16)",
      rhythmLabel: "Rhythmus:",
      rhythms: { none: "Ohne Takt", pulse: "Sanfter Puls", march: "Marsch", bounce: "Hüpftanz" },
      songsLabel: "Meine Stücke:",
      songSlot: "Stück {n}",
      songLocked: "Ab L{l}",
      pianoLevelHint: "Stufe L{l} · Stücke: {s}/3",
      challengeRhythmQ: "Schau hin und höre zu. Welches Rhythmusmuster spielt?",
      challengeModeQ: "Klingt dieser Akkord hell (Dur) oder ruhig (Moll)?",
      challengeIntervalQ: "Liegen die zwei Töne nebeneinander (Schritt) oder weit auseinander (Sprung)?",
      modeMajor: "☀ Dur (hell)",
      modeMinor: "🌙 Moll (ruhig)",
      intervalStep: "→ Schritt (nah)",
      intervalLeap: "⤴ Sprung (weit)",
      challengeRhythmOk: "Super! Du hast den Rhythmus {r} erkannt.",
      challengeModeOk: "Super! Du hast die Stimmung {m} erkannt.",
      challengeIntervalOk: "Super! Richtig gewählt: {i}.",
      challengeGenericWrong: "Knapp! Richtig ist {a}. Schau und hör es dir noch einmal an.",
      squareTitle: "Marktplatz-Melodie",
      squareIntro: "Ab Stufe L3 kannst du eine längere Melodie für den ganzen Platz komponieren!",
      squareLocked: "Die Marktplatz-Melodie öffnet sich auf Musikstufe L3 (6 Übungen und 3 Stimmungen).",
      squareRuleNotes: "Mindestens 8 Töne und 3 Höhen ({n}/8, {d}/3) — oder 4 Höhen mit 16 Schlägen, Tonleiter oder Rhythmus.",
      squarePlay: "Platz-Melodie abspielen",
      squareSubmit: "Für den Platz spielen",
      squareDone: "Der ganze Platz jubelt! Deine Melodie klang über die ganze Insel.",
      squareNeedMore: "Füge noch ein paar Töne hinzu oder wähle 16 Schläge, Dur/Moll oder einen Rhythmus.",
      rhythmStrong: "Starker Schlag",
      rhythmLight: "Leichter Schlag",
      rhythmRest: "Stille",
      townActiveMsg: "Deine eigene Musik spielt jetzt in der Stadt!",
    },
    ru: {
      instrumentsLabel: "Инструменты (L1–L3 открыты · L4–L5 скоро):",
      levelBadge: "Уровень L{l}",
      nextL2: "До L2: {p}/3 заданий",
      nextL3: "До L3: {p}/6 · {m}/3 настроения",
      maxLevelBadge: "L3 · L1–L3 открыты",
      levelUpTitle: "Новый музыкальный уровень: L{l}!",
      levelUpL2: "Открылись: звук пианино в школе, 16 долей (2 такта), ритм-дорожка, задания на ритм и мебель «Пианино» в доме 06 (студия на 2 мелодии)!",
      levelUpL3: "Открылись флейта, гаммы до мажор / ля минор (8 нот), 3 мелодии, задания мажор/минор и звон площади!",
      scaleLabel: "Гамма:",
      scales: { pentatonic: "Пентатоника (5)", major: "До мажор (8)", minor: "Ля минор (8)" },
      lengthLabel: "Длина:",
      len8: "8 долей (1 такт)",
      len16: "16 долей (2 такта)",
      measure1: "Такт 1 (1–8)",
      measure2: "Такт 2 (9–16)",
      rhythmLabel: "Ритм:",
      rhythms: { none: "Без ритма", pulse: "Мягкий пульс", march: "Марш", bounce: "Танец" },
      songsLabel: "Мои мелодии:",
      songSlot: "Мелодия {n}",
      songLocked: "С L{l}",
      pianoLevelHint: "Уровень L{l} · Мелодий: {s}/3",
      challengeRhythmQ: "Посмотри и послушай ритм. Какой рисунок звучит?",
      challengeModeQ: "Этот аккорд звучит светло (мажор) или спокойно (минор)?",
      challengeIntervalQ: "Эти две ноты рядом (шаг) или далеко друг от друга (скачок)?",
      modeMajor: "☀ Мажор (светлый)",
      modeMinor: "🌙 Минор (спокойный)",
      intervalStep: "→ Шаг (рядом)",
      intervalLeap: "⤴ Скачок (далеко)",
      challengeRhythmOk: "Отлично! Ты узнал ритм «{r}».",
      challengeModeOk: "Отлично! Ты определил лад «{m}».",
      challengeIntervalOk: "Отлично! Правильный ответ: {i}.",
      challengeGenericWrong: "Почти! Правильный ответ: {a}. Послушай и посмотри ещё раз.",
      squareTitle: "Мелодия для площади",
      squareIntro: "С уровня L3 сочини более длинную и яркую мелодию для всей площади!",
      squareLocked: "Заказ для площади откроется на уровне L3 (6 заданий и 3 настроения).",
      squareRuleNotes: "Не менее 8 нот и 3 высот ({n}/8, {d}/3) — или 4 высоты с 16 долями, гаммой или ритмом.",
      squarePlay: "Прослушать звон площади",
      squareSubmit: "Сыграть для площади",
      squareDone: "Вся площадь радуется! Твоя праздничная мелодия прозвучала над островом.",
      squareNeedMore: "Добавь ещё пару нот или выбери 16 долей, мажор/минор или ритм.",
      rhythmStrong: "Сильная доля",
      rhythmLight: "Лёгкий удар",
      rhythmRest: "Тишина",
      townActiveMsg: "В городе звучит твоя собственная музыка!",
    },
    "zh-Hans": {
      instrumentsLabel: "乐器（L1–L3 已开放 · L4–L5 即将推出）：",
      levelBadge: "等级 L{l}",
      nextL2: "升至 L2：{p}/3 个练习",
      nextL3: "升至 L3：{p}/6 · {m}/3 种心情",
      maxLevelBadge: "L3 · L1–L3 已解锁",
      levelUpTitle: "新音乐等级：L{l}！",
      levelUpL2: "已解锁：学校钢琴音色、16 拍（2 小节）、节奏轨、节奏挑战，以及小屋 06 钢琴家具（家庭工作室 2 首曲目）！",
      levelUpL3: "已解锁长笛、8 音 C 大调 / a 小调音阶、3 首乐曲、大小调挑战与广场铃声任务！",
      scaleLabel: "音阶：",
      scales: { pentatonic: "五声音阶 (5)", major: "C 大调 (8)", minor: "a 小调 (8)" },
      lengthLabel: "长度：",
      len8: "8 拍（1 小节）",
      len16: "16 拍（2 小节）",
      measure1: "第 1 小节 (1–8)",
      measure2: "第 2 小节 (9–16)",
      rhythmLabel: "节奏：",
      rhythms: { none: "无节奏", pulse: "轻柔律动", march: "进行曲", bounce: "欢跳" },
      songsLabel: "我的乐曲：",
      songSlot: "乐曲 {n}",
      songLocked: "需 L{l}",
      pianoLevelHint: "等级 L{l} · 乐曲：{s}/3",
      challengeRhythmQ: "看一看并听一听节奏，这是哪一种节奏型？",
      challengeModeQ: "这组和弦听起来明亮（大调）还是柔和宁静（小调）？",
      challengeIntervalQ: "这两个音是相邻（级进）还是相隔较远（跳进）？",
      modeMajor: "☀ 大调（明亮）",
      modeMinor: "🌙 小调（柔和）",
      intervalStep: "→ 级进（相邻）",
      intervalLeap: "⤴ 跳进（较远）",
      challengeRhythmOk: "太棒了！你认出了“{r}”节奏。",
      challengeModeOk: "太棒了！你听出了“{m}”色彩。",
      challengeIntervalOk: "太棒了！答案正是{i}。",
      challengeGenericWrong: "差一点！正确答案是{a}。再看一遍、听一遍吧。",
      squareTitle: "广场欢庆铃声",
      squareIntro: "达到 L3 后，为整个广场创作一首更长、更丰富的铃声吧！",
      squareLocked: "广场铃声任务在音乐等级 L3（完成 6 个练习和 3 种心情）后解锁。",
      squareRuleNotes: "至少 8 个音符和 3 种音高（{n}/8，{d}/3）——或 4 种音高并搭配 16 拍、音阶或节奏。",
      squarePlay: "试听广场铃声",
      squareSubmit: "为广场演奏",
      squareDone: "整个广场都在欢呼！你的节日铃声回荡在岛屿上。",
      squareNeedMore: "再多加几个音符，或切换到 16 拍、大小调或节奏吧。",
      rhythmStrong: "强拍",
      rhythmLight: "弱拍",
      rhythmRest: "休止",
      townActiveMsg: "小镇现在正在播放你的专属音乐！",
    },
    ja: {
      instrumentsLabel: "楽器（L1–L3 解放 · L4–L5 は今後）：",
      levelBadge: "レベル L{l}",
      nextL2: "L2まで：{p}/3 れんしゅう",
      nextL3: "L3まで：{p}/6 · {m}/3 ムード",
      maxLevelBadge: "L3 · L1–L3 かいほう",
      levelUpTitle: "新しい音楽レベル：L{l}！",
      levelUpL2: "ひらかれたよ：学校のピアノの音、16はく（2しょうせつ）、リズム、チャレンジ、そしていえ 06 のピアノ（おうちスタジオ2曲）！",
      levelUpL3: "フルート、8音のハ長調／イ短調、おうちの3曲、長調・短調チャレンジ、広場のチャイムがひらかれたよ！",
      scaleLabel: "音かい：",
      scales: { pentatonic: "ペンタ (5)", major: "ハ長調 (8)", minor: "イ短調 (8)" },
      lengthLabel: "長さ：",
      len8: "8はく（1しょうせつ）",
      len16: "16はく（2しょうせつ）",
      measure1: "1しょうせつ (1–8)",
      measure2: "2しょうせつ (9–16)",
      rhythmLabel: "リズム：",
      rhythms: { none: "なし", pulse: "やさしいはく", march: "マーチ", bounce: "ステップ" },
      songsLabel: "じぶんの曲：",
      songSlot: "曲 {n}",
      songLocked: "L{l}から",
      pianoLevelHint: "レベル L{l} · 曲：{s}/3",
      challengeRhythmQ: "リズムを見て・きいてみてね。どれと同じかな？",
      challengeModeQ: "この音はあかるい（長調）かな、しずかな（短調）かな？",
      challengeIntervalQ: "2つの音はとなり（ステップ）かな、はなれてる（ジャンプ）かな？",
      modeMajor: "☀ 長調（あかるい）",
      modeMinor: "🌙 短調（しずか）",
      intervalStep: "→ ステップ（となり）",
      intervalLeap: "⤴ ジャンプ（とおい）",
      challengeRhythmOk: "すごい！「{r}」のリズムがわかったね。",
      challengeModeOk: "すごい！「{m}」のひびきがわかったね。",
      challengeIntervalOk: "すごい！せいかいは{i}だよ。",
      challengeGenericWrong: "おしい！せいかいは{a}だよ。もういちど見てきいてみよう。",
      squareTitle: "広場のチャイム",
      squareIntro: "L3になると、広場みんなで楽しめる長いチャイムが作れるよ！",
      squareLocked: "広場のチャイムはレベル L3（れんしゅう6回と3ムード）でひらくよ。",
      squareRuleNotes: "8音以上かつ3しゅるい以上（{n}/8、{d}/3）、または4しゅるいと16はく・音かい・リズム。",
      squarePlay: "広場のチャイムをきく",
      squareSubmit: "広場にならす",
      squareDone: "広場のみんなが大よろこび！しまじゅうにすてきな音がひびいたよ。",
      squareNeedMore: "もう少し音をふやすか、16はく・長調／短調・リズムをえらんでみてね。",
      rhythmStrong: "つよいはく",
      rhythmLight: "かるいはく",
      rhythmRest: "おやすみ",
      townActiveMsg: "いま、まちにじぶんの音楽がながれているよ！",
    },
    hi: {
      instrumentsLabel: "वाद्य (L1–L3 सक्रिय · L4–L5 जल्द):",
      levelBadge: "स्तर L{l}",
      nextL2: "L2 तक: {p}/3 अभ्यास",
      nextL3: "L3 तक: {p}/6 · {m}/3 भाव",
      maxLevelBadge: "L3 · L1–L3 खुले",
      levelUpTitle: "नया संगीत स्तर: L{l}!",
      levelUpL2: "खुल गया: स्कूल में पियानो की आवाज़, 16 ताल (2 भाग), लय ट्रैक, लय चुनौती और घर 06 में पियानो फर्नीचर (2 धुनों वाला होम स्टूडियो)!",
      levelUpL3: "बांसुरी, 8-स्वर प्रमुख/कोमल सप्तक, 3 धुनें, प्रमुख/कोमल चुनौती और चौक धुन खुल गए!",
      scaleLabel: "सप्तक:",
      scales: { pentatonic: "पंचस्वर (5)", major: "सी मेजर (8)", minor: "ए माइनर (8)" },
      lengthLabel: "लंबाई:",
      len8: "8 ताल (1 भाग)",
      len16: "16 ताल (2 भाग)",
      measure1: "भाग 1 (1–8)",
      measure2: "भाग 2 (9–16)",
      rhythmLabel: "लय:",
      rhythms: { none: "बिना लय", pulse: "हल्की धड़कन", march: "मार्च", bounce: "नृत्य" },
      songsLabel: "मेरी धुनें:",
      songSlot: "धुन {n}",
      songLocked: "L{l} से",
      pianoLevelHint: "स्तर L{l} · धुनें: {s}/3",
      challengeRhythmQ: "लय को देखो और सुनो। यह कौन-सा पैटर्न है?",
      challengeModeQ: "क्या यह स्वर चमकीला (मेजर) लगता है या शांत (माइनर)?",
      challengeIntervalQ: "क्या ये दोनों स्वर पास (कदम) हैं या दूर (छलांग)?",
      modeMajor: "☀ मेजर (चमकीला)",
      modeMinor: "🌙 माइनर (शांत)",
      intervalStep: "→ कदम (पास)",
      intervalLeap: "⤴ छलांग (दूर)",
      challengeRhythmOk: "शाबाश! तुमने {r} लय पहचानी।",
      challengeModeOk: "शाबाश! तुमने {m} भाव पहचाना।",
      challengeIntervalOk: "शाबाश! सही जवाब: {i}।",
      challengeGenericWrong: "करीब थे! सही जवाब {a} है। फिर से देखो और सुनो।",
      squareTitle: "चौक की धुन",
      squareIntro: "स्तर L3 से पूरे चौक के लिए लंबी और सुंदर धुन बनाओ!",
      squareLocked: "चौक की धुन स्तर L3 (6 अभ्यास और 3 अलग भाव) पर खुलती है।",
      squareRuleNotes: "कम से कम 8 स्वर और 3 ऊँचाइयाँ ({n}/8, {d}/3) — या 4 ऊँचाइयाँ और 16 ताल/सप्तक/लय।",
      squarePlay: "चौक धुन सुनें",
      squareSubmit: "चौक में बजाएँ",
      squareDone: "पूरा चौक खुश हो गया! तुम्हारी उत्सव धुन पूरे द्वीप में गूंज उठी।",
      squareNeedMore: "थोड़े और स्वर जोड़ो या 16 ताल, सप्तक या लय चुनो।",
      rhythmStrong: "तेज़ ताल",
      rhythmLight: "हल्की थाप",
      rhythmRest: "विराम",
      townActiveMsg: "अब शहर में तुम्हारा अपना संगीत बज रहा है!",
    },
  };

  const COPY_L45 = {
    sk: {
      instrumentsLabel: "Nástroje (všetkých 5 úrovní L1–L5):",
      nextL4: "Do L4: {p}/10 · {m}/4 nálady",
      nextL5: "Do L5: {p}/15 · {m}/6 nálad",
      maxLevelBadge: "L5 · Majster hudby",
      levelUpL4: "Odomkla sa Harfa, akordový sprievod I–IV–V–vi, 4 skladby doma, výzvy na akordy a Koncert na námestí!",
      levelUpL5: "Odomkla sa Marimba, forma A–B (32 dôb), 5 skladieb doma, výzvy na synkopy a Denná/Nočná melódia mesta!",
      len32: "32 dôb (A–B)",
      measureA1: "A1 (1–8)",
      measureA2: "A2 (9–16)",
      measureB1: "B1 (17–24)",
      measureB2: "B2 (25–32)",
      chordLabel: "Akord taktu:",
      chords: { none: "Bez akordu", I: "I (domov)", IV: "IV (výlet)", V: "V (napätie)", vi: "vi (snívanie)" },
      chordPresets: { none: "Vypnúť akordy", sunny: "Slnečný postup", story: "Príbehový postup" },
      pianoLevelHint: "Úroveň L{l} · Skladby: {s}/5",
      concertTitle: "Koncert na námestí",
      concertIntro: "Od úrovne L4 zlož pestrú dvojhlasnú skladbu s akordmi alebo dlhšou melódiou pre večerný koncert!",
      concertLocked: "Koncert na námestí sa odomkne od úrovne L4 (10 úloh a 4 rôzne nálady).",
      concertRule: "Akord + 6 tónov a 3 výšky ({n}/6, {d}/3) — alebo 16+ dôb s 10 tónmi a 4 výškami.",
      concertPlay: "Prehrať koncert",
      concertSubmit: "Začať koncert na námestí",
      concertDone: "Veľký potlesk! Tvoj koncert s akordovým sprievodom rozžiaril celé námestie.",
      concertNeedMore: "Pridaj akordový sprievod alebo viac tónov, aby koncert zaznel naplno.",
      dayNightTitle: "Denná a Nočná melódia (L5)",
      setDaySongBtn: "☀ Nastaviť ako dennú",
      setNightSongBtn: "🌙 Nastaviť ako nočnú",
      dayLabel: "Deň",
      nightLabel: "Noc",
      dayNightActive: "Deň: {d} · Noc: {n}",
      dayNightSavedDay: "Táto skladba teraz hrá v meste cez deň!",
      dayNightSavedNight: "Táto skladba teraz hrá v meste v noci!",
      dayNightNone: "aktuálna",
      challengeChordQ: "Ktorý akord tvorí táto trojica tónov?",
      challengeSyncQ: "Pozri na silné doby rytmu. Je pravidelný alebo má synkopu?",
      syncStraight: "Pravidelný tep",
      syncSyncopated: "Synkopa (na posun)",
      challengeChordOk: "Výborne! Správne si spoznal akord {c}.",
      challengeSyncOk: "Výborne! Správne si určil {s}.",
    },
    en: {
      instrumentsLabel: "Instruments (all 5 levels L1–L5):",
      nextL4: "To L4: {p}/10 · {m}/4 moods",
      nextL5: "To L5: {p}/15 · {m}/6 moods",
      maxLevelBadge: "L5 · Music Master",
      levelUpL4: "Harp, bar chords I–IV–V–vi, 4 home songs, chord challenges and Town Square Concert are unlocked!",
      levelUpL5: "Marimba, A–B form (32 beats), 5 home songs, syncopation challenges and Day/Night town melodies are unlocked!",
      len32: "32 beats (A–B)",
      measureA1: "A1 (1–8)",
      measureA2: "A2 (9–16)",
      measureB1: "B1 (17–24)",
      measureB2: "B2 (25–32)",
      chordLabel: "Bar chord:",
      chords: { none: "No chord", I: "I (home)", IV: "IV (bright)", V: "V (lift)", vi: "vi (dream)" },
      chordPresets: { none: "Clear chords", sunny: "Sunny chords", story: "Story chords" },
      pianoLevelHint: "Level L{l} · Songs: {s}/5",
      concertTitle: "Town Square Concert",
      concertIntro: "From level L4, craft a rich two-part piece with chords or a longer melody for the concert!",
      concertLocked: "Town Square Concert unlocks at level L4 (10 tasks and 4 different moods).",
      concertRule: "Chord + 6 notes and 3 pitches ({n}/6, {d}/3) — or 16+ beats with 10 notes and 4 pitches.",
      concertPlay: "Play concert",
      concertSubmit: "Start square concert",
      concertDone: "Huge applause! Your chorded concert lit up the whole town square.",
      concertNeedMore: "Add a chord accompaniment or a few more notes so the concert shines.",
      dayNightTitle: "Day & Night Melodies (L5)",
      setDaySongBtn: "☀ Set as day song",
      setNightSongBtn: "🌙 Set as night song",
      dayLabel: "Day",
      nightLabel: "Night",
      dayNightActive: "Day: {d} · Night: {n}",
      dayNightSavedDay: "This song now plays in town during the day!",
      dayNightSavedNight: "This song now plays in town at night!",
      dayNightNone: "current",
      challengeChordQ: "Which chord matches these three notes?",
      challengeSyncQ: "Check the strong beats. Is this rhythm steady or syncopated?",
      syncStraight: "Steady pulse",
      syncSyncopated: "Syncopated (off-beat)",
      challengeChordOk: "Great job! You spotted chord {c}.",
      challengeSyncOk: "Great job! You recognized {s}.",
    },
    de: {
      instrumentsLabel: "Instrumente (alle 5 Stufen L1–L5):",
      nextL4: "Bis L4: {p}/10 · {m}/4 Stimmungen",
      nextL5: "Bis L5: {p}/15 · {m}/6 Stimmungen",
      maxLevelBadge: "L5 · Musikmeister",
      levelUpL4: "Harfe, Takt-Akkorde I–IV–V–vi, 4 Stücke zu Hause, Akkord-Aufgaben und Platzkonzert sind frei!",
      levelUpL5: "Marimba, A–B-Form (32 Schläge), 5 Stücke zu Hause, Synkopen-Aufgaben und Tag-/Nachtmelodie sind frei!",
      len32: "32 Schläge (A–B)",
      measureA1: "A1 (1–8)",
      measureA2: "A2 (9–16)",
      measureB1: "B1 (17–24)",
      measureB2: "B2 (25–32)",
      chordLabel: "Takt-Akkord:",
      chords: { none: "Ohne Akkord", I: "I (Zuhause)", IV: "IV (Weite)", V: "V (Spannung)", vi: "vi (Traum)" },
      chordPresets: { none: "Akkorde aus", sunny: "Sonnige Folge", story: "Erzähl-Folge" },
      pianoLevelHint: "Stufe L{l} · Stücke: {s}/5",
      concertTitle: "Konzert auf dem Platz",
      concertIntro: "Ab Stufe L4 komponierst du ein zweistimmiges Stück mit Akkorden für das Platzkonzert!",
      concertLocked: "Das Platzkonzert öffnet sich auf Stufe L4 (10 Übungen und 4 Stimmungen).",
      concertRule: "Akkord + 6 Töne und 3 Höhen ({n}/6, {d}/3) — oder 16+ Schläge mit 10 Tönen und 4 Höhen.",
      concertPlay: "Konzert abspielen",
      concertSubmit: "Platzkonzert starten",
      concertDone: "Großer Applaus! Dein Konzert mit Akkorden brachte den Platz zum Strahlen.",
      concertNeedMore: "Füge Akkorde oder ein paar mehr Töne hinzu.",
      dayNightTitle: "Tag- & Nachtmelodie (L5)",
      setDaySongBtn: "☀ Als Tagmelodie",
      setNightSongBtn: "🌙 Als Nachtmelodie",
      dayLabel: "Tag",
      nightLabel: "Nacht",
      dayNightActive: "Tag: {d} · Nacht: {n}",
      dayNightSavedDay: "Dieses Stück spielt jetzt tagsüber in der Stadt!",
      dayNightSavedNight: "Dieses Stück spielt jetzt nachts in der Stadt!",
      dayNightNone: "aktuell",
      challengeChordQ: "Welcher Akkord besteht aus diesen drei Tönen?",
      challengeSyncQ: "Schau auf die starken Schläge: gleichmäßig oder synkopiert?",
      syncStraight: "Gleichmäßig",
      syncSyncopated: "Synkope (verschoben)",
      challengeChordOk: "Super! Du hast den Akkord {c} erkannt.",
      challengeSyncOk: "Super! Richtig erkannt: {s}.",
    },
    ru: {
      instrumentsLabel: "Инструменты (все 5 уровней L1–L5):",
      nextL4: "До L4: {p}/10 · {m}/4 настроения",
      nextL5: "До L5: {p}/15 · {m}/6 настроений",
      maxLevelBadge: "L5 · Мастер музыки",
      levelUpL4: "Открылись арфа, аккорды I–IV–V–vi, 4 мелодии, задания на аккорды и Концерт на площади!",
      levelUpL5: "Открылись маримба, форма A–B (32 доли), 5 мелодий, синкопы и Дневная/Ночная мелодия города!",
      len32: "32 доли (A–B)",
      measureA1: "A1 (1–8)",
      measureA2: "A2 (9–16)",
      measureB1: "B1 (17–24)",
      measureB2: "B2 (25–32)",
      chordLabel: "Аккорд такта:",
      chords: { none: "Без аккорда", I: "I (дом)", IV: "IV (путь)", V: "V (зов)", vi: "vi (мечта)" },
      chordPresets: { none: "Без аккордов", sunny: "Солнечный ход", story: "Сказочный ход" },
      pianoLevelHint: "Уровень L{l} · Мелодий: {s}/5",
      concertTitle: "Концерт на площади",
      concertIntro: "С уровня L4 создай двухголосную пьесу с аккордами для концерта на площади!",
      concertLocked: "Концерт на площади откроется на уровне L4 (10 заданий и 4 настроения).",
      concertRule: "Аккорд + 6 нот и 3 высоты ({n}/6, {d}/3) — или 16+ долей, 10 нот и 4 высоты.",
      concertPlay: "Слушать концерт",
      concertSubmit: "Начать концерт",
      concertDone: "Бурные аплодисменты! Твой концерт украсил всю площадь.",
      concertNeedMore: "Добавь аккорды или ещё несколько нот.",
      dayNightTitle: "Дневная и Ночная мелодия (L5)",
      setDaySongBtn: "☀ Сделать дневной",
      setNightSongBtn: "🌙 Сделать ночной",
      dayLabel: "День",
      nightLabel: "Ночь",
      dayNightActive: "День: {d} · Ночь: {n}",
      dayNightSavedDay: "Эта мелодия теперь звучит в городе днём!",
      dayNightSavedNight: "Эта мелодия теперь звучит в городе ночью!",
      dayNightNone: "текущая",
      challengeChordQ: "Какому аккорду соответствуют эти три ноты?",
      challengeSyncQ: "Посмотри на сильные доли: ритм ровный или с синкопой?",
      syncStraight: "Ровный пульс",
      syncSyncopated: "Синкопа (смещение)",
      challengeChordOk: "Отлично! Ты узнал аккорд {c}.",
      challengeSyncOk: "Отлично! Правильный ответ: {s}.",
    },
    "zh-Hans": {
      instrumentsLabel: "乐器（全部 5 个等级 L1–L5）：",
      nextL4: "升至 L4：{p}/10 · {m}/4 种心情",
      nextL5: "升至 L5：{p}/15 · {m}/6 种心情",
      maxLevelBadge: "L5 · 音乐大师",
      levelUpL4: "已解锁竖琴、和弦伴奏 I–IV–V–vi、4 首乐曲、和弦挑战与广场音乐会！",
      levelUpL5: "已解锁马林巴、A–B 曲式（32 拍）、5 首乐曲、切分音挑战与昼夜小镇音乐！",
      len32: "32 拍 (A–B)",
      measureA1: "A1 (1–8)",
      measureA2: "A2 (9–16)",
      measureB1: "B1 (17–24)",
      measureB2: "B2 (25–32)",
      chordLabel: "小节和弦：",
      chords: { none: "无和弦", I: "I（主和弦）", IV: "IV（明亮）", V: "V（推进）", vi: "vi（柔和）" },
      chordPresets: { none: "关闭和弦", sunny: "阳光进行", story: "故事进行" },
      pianoLevelHint: "等级 L{l} · 乐曲：{s}/5",
      concertTitle: "广场音乐会",
      concertIntro: "达到 L4 后，创作一首带和弦伴奏的双声部乐曲举办音乐会吧！",
      concertLocked: "广场音乐会在 L4（10 个练习和 4 种心情）后解锁。",
      concertRule: "和弦 + 6 个音与 3 种音高（{n}/6，{d}/3）——或 16 拍以上、10 个音与 4 种音高。",
      concertPlay: "试听音乐会",
      concertSubmit: "举办广场音乐会",
      concertDone: "全场欢呼！你的和弦音乐会点亮了整座广场。",
      concertNeedMore: "再添加和弦或更多音符吧。",
      dayNightTitle: "白天与夜晚旋律 (L5)",
      setDaySongBtn: "☀ 设为白天旋律",
      setNightSongBtn: "🌙 设为夜晚旋律",
      dayLabel: "白天",
      nightLabel: "夜晚",
      dayNightActive: "白天：{d} · 夜晚：{n}",
      dayNightSavedDay: "这首乐曲现在会在白天播放！",
      dayNightSavedNight: "这首乐曲现在会在夜晚播放！",
      dayNightNone: "当前",
      challengeChordQ: "这三个音组成哪一个和弦？",
      challengeSyncQ: "观察强拍位置：这是平稳节奏还是切分节奏？",
      syncStraight: "平稳节拍",
      syncSyncopated: "切分音（反拍）",
      challengeChordOk: "太棒了！你认出了和弦 {c}。",
      challengeSyncOk: "太棒了！答案正是{s}。",
    },
    ja: {
      instrumentsLabel: "楽器（すべてのレベル L1–L5）：",
      nextL4: "L4まで：{p}/10 · {m}/4 ムード",
      nextL5: "L5まで：{p}/15 · {m}/6 ムード",
      maxLevelBadge: "L5 · 音楽マスター",
      levelUpL4: "ハープ、コードばんそう I–IV–V–vi、おうちの4曲、コードチャレンジ、広場コンサートが解放！",
      levelUpL5: "マリンバ、A–Bけいしき（32はく）、おうちの5曲、シンコペーション、ひる／よるの音楽が解放！",
      len32: "32はく (A–B)",
      measureA1: "A1 (1–8)",
      measureA2: "A2 (9–16)",
      measureB1: "B1 (17–24)",
      measureB2: "B2 (25–32)",
      chordLabel: "コード：",
      chords: { none: "なし", I: "I（ホーム）", IV: "IV（ひろがり）", V: "V（ドキドキ）", vi: "vi（ゆめ）" },
      chordPresets: { none: "コードなし", sunny: "あかるい進行", story: "ものがたり進行" },
      pianoLevelHint: "レベル L{l} · 曲：{s}/5",
      concertTitle: "広場コンサート",
      concertIntro: "L4からはコードばんそう付きの曲で広場コンサートをひらけるよ！",
      concertLocked: "広場コンサートはL4（れんしゅう10回と4ムード）でひらくよ。",
      concertRule: "コード＋6音・3しゅるい（{n}/6、{d}/3）、または16はく以上・10音・4しゅるい。",
      concertPlay: "コンサートをきく",
      concertSubmit: "コンサートをはじめる",
      concertDone: "おおもりあがり！コード付きの音が広場にかがやいたよ。",
      concertNeedMore: "コードか音をもう少しふやしてみてね。",
      dayNightTitle: "ひるとよるのメロディ (L5)",
      setDaySongBtn: "☀ ひるの曲にする",
      setNightSongBtn: "🌙 よるの曲にする",
      dayLabel: "ひる",
      nightLabel: "よる",
      dayNightActive: "ひる：{d} · よる：{n}",
      dayNightSavedDay: "この曲がひるのまちにながれるよ！",
      dayNightSavedNight: "この曲がよるのまちにながれるよ！",
      dayNightNone: "いまの曲",
      challengeChordQ: "この3つの音はどのコードかな？",
      challengeSyncQ: "つよいはくを見てみてね。まっすぐかな、シンコペーションかな？",
      syncStraight: "まっすぐなはく",
      syncSyncopated: "シンコペーション",
      challengeChordOk: "すごい！コード {c} がわかったね。",
      challengeSyncOk: "すごい！せいかいは{s}だよ。",
    },
    hi: {
      instrumentsLabel: "वाद्य (सभी 5 स्तर L1–L5):",
      nextL4: "L4 तक: {p}/10 · {m}/4 भाव",
      nextL5: "L5 तक: {p}/15 · {m}/6 भाव",
      maxLevelBadge: "L5 · संगीत उस्ताद",
      levelUpL4: "वीणा/हार्प, कॉर्ड संगत I–IV–V–vi, 4 धुनें, कॉर्ड चुनौती और चौक संगीत कार्यक्रम खुल गए!",
      levelUpL5: "मरिंबा, A–B रूप (32 ताल), 5 धुनें, सिंकोपेशन चुनौती और दिन/रात की धुनें खुल गईं!",
      len32: "32 ताल (A–B)",
      measureA1: "A1 (1–8)",
      measureA2: "A2 (9–16)",
      measureB1: "B1 (17–24)",
      measureB2: "B2 (25–32)",
      chordLabel: "भाग का कॉर्ड:",
      chords: { none: "बिना कॉर्ड", I: "I (घर)", IV: "IV (उजाला)", V: "V (उमंग)", vi: "vi (सपना)" },
      chordPresets: { none: "कॉर्ड बंद", sunny: "उजली संगत", story: "कहानी संगत" },
      pianoLevelHint: "स्तर L{l} · धुनें: {s}/5",
      concertTitle: "चौक संगीत कार्यक्रम",
      concertIntro: "स्तर L4 से कॉर्ड संगत वाली सुंदर धुन बनाकर चौक कार्यक्रम शुरू करो!",
      concertLocked: "चौक कार्यक्रम स्तर L4 (10 अभ्यास और 4 भाव) पर खुलता है।",
      concertRule: "कॉर्ड + 6 स्वर और 3 ऊँचाइयाँ ({n}/6, {d}/3) — या 16+ ताल, 10 स्वर और 4 ऊँचाइयाँ।",
      concertPlay: "कार्यक्रम सुनें",
      concertSubmit: "चौक कार्यक्रम शुरू करें",
      concertDone: "ज़ोरदार तालियाँ! तुम्हारी कॉर्ड धुन से पूरा चौक खिल उठा।",
      concertNeedMore: "थोड़े और स्वर या कॉर्ड संगत जोड़ो।",
      dayNightTitle: "दिन और रात की धुन (L5)",
      setDaySongBtn: "☀ दिन की धुन बनाएँ",
      setNightSongBtn: "🌙 रात की धुन बनाएँ",
      dayLabel: "दिन",
      nightLabel: "रात",
      dayNightActive: "दिन: {d} · रात: {n}",
      dayNightSavedDay: "अब दिन में शहर में यही धुन बजेगी!",
      dayNightSavedNight: "अब रात में शहर में यही धुन बजेगी!",
      dayNightNone: "वर्तमान",
      challengeChordQ: "ये तीन स्वर कौन-सा कॉर्ड बनाते हैं?",
      challengeSyncQ: "तेज़ ताल देखो: यह सीधी लय है या सिंकोपेशन?",
      syncStraight: "सीधी धड़कन",
      syncSyncopated: "सिंकोपेशन (बदली ताल)",
      challengeChordOk: "शाबाश! तुमने कॉर्ड {c} पहचाना।",
      challengeSyncOk: "शाबाश! सही जवाब: {s}।",
    },
  };

  const COPY_AUDIT = {
    sk: {
      saveCopyBtn: "Uložiť kópiu do štúdia",
      saveCopySaved: "Kópia uložená do: {s}.",
      saveCopyFullTitle: "Všetky skladby v štúdiu sú obsadené. Ktorú chceš nahradiť?",
      saveCopyCancel: "Zrušiť",
      townDayNightKeptMsg: "Skladba je uložená. V meste naďalej hrajú Deň ({d}) a Noc ({n}) — pre zmenu klikni na Nastaviť ako dennú alebo nočnú.",
      saveErrorTitle: "Nepodarilo sa trvalo uložiť",
      saveErrorTarget: "Nepodarilo sa trvalo uložiť ({target})",
      saveErrorBody: "Úložisko prehliadača je plné. Tvoje tóny zostali v editore — uvoľni miesto a skús znova.",
      retrySaveBtn: "Skúsiť znova",
      cancelRetryBtn: "Zrušiť pokus",
      profileMismatchError: "V inej karte je aktívny iný hráč. Zápis bol zastavený, tvoja rozpracovaná hudba zostala zachovaná.",
      storyTarget: "Príbehová melódia",
      daySongTarget: "Denná melódia",
      nightSongTarget: "Nočná melódia",
      townMusicTarget: "Hudba mesta",
      guidedTarget: "Sprevádzaná melódia",
      challengeTarget: "Hudobná výzva",
      bakeryTarget: "Zvučka pekárne",
      squareTarget: "Zvučka námestia",
      concertTarget: "Koncert",
    },
    en: {
      saveCopyBtn: "Save a copy to Studio",
      saveCopySaved: "Copy saved to: {s}.",
      saveCopyFullTitle: "All studio slots are full. Which song do you want to replace?",
      saveCopyCancel: "Cancel",
      townDayNightKeptMsg: "Song saved. Town keeps playing Day ({d}) and Night ({n}) — use Set as day/night song to switch.",
      saveErrorTitle: "Could not save permanently",
      saveErrorTarget: "Could not save permanently ({target})",
      saveErrorBody: "Browser storage is full. Your notes are still in the editor — free up space and try again.",
      retrySaveBtn: "Try again",
      cancelRetryBtn: "Cancel",
      profileMismatchError: "Another player is active in another tab. Saving was stopped and your draft music is kept safe.",
      storyTarget: "Story melody",
      daySongTarget: "Day melody",
      nightSongTarget: "Night melody",
      townMusicTarget: "Town music",
      guidedTarget: "Guided melody",
      challengeTarget: "Music challenge",
      bakeryTarget: "Bakery jingle",
      squareTarget: "Square jingle",
      concertTarget: "Concert",
    },
    de: {
      saveCopyBtn: "Kopie im Studio speichern",
      saveCopySaved: "Kopie gespeichert in: {s}.",
      saveCopyFullTitle: "Alle Studio-Plätze sind belegt. Welches Stück möchtest du ersetzen?",
      saveCopyCancel: "Abbrechen",
      townDayNightKeptMsg: "Stück gespeichert. In der Stadt spielen weiter Tag ({d}) und Nacht ({n}) — nutze Als Tag-/Nachtmelodie zum Wechseln.",
      saveErrorTitle: "Dauerhaftes Speichern fehlgeschlagen",
      saveErrorTarget: "Dauerhaftes Speichern fehlgeschlagen ({target})",
      saveErrorBody: "Der Browserspeicher ist voll. Deine Noten bleiben im Editor — schaffe Platz und versuche es erneut.",
      retrySaveBtn: "Erneut versuchen",
      cancelRetryBtn: "Abbrechen",
      profileMismatchError: "In einem anderen Tab ist ein anderer Spieler aktiv. Speichern wurde gestoppt, dein Entwurf bleibt erhalten.",
      storyTarget: "Geschichten-Melodie",
      daySongTarget: "Tagmelodie",
      nightSongTarget: "Nachtmelodie",
      townMusicTarget: "Stadtmusik",
      guidedTarget: "Geführte Melodie",
      challengeTarget: "Musik-Aufgabe",
      bakeryTarget: "Bäckerei-Jingle",
      squareTarget: "Platz-Jingle",
      concertTarget: "Konzert",
    },
    ru: {
      saveCopyBtn: "Сохранить копию в студии",
      saveCopySaved: "Копия сохранена в: {s}.",
      saveCopyFullTitle: "Все места в студии заняты. Какую мелодию заменить?",
      saveCopyCancel: "Отмена",
      townDayNightKeptMsg: "Мелодия сохранена. В городе по-прежнему играют День ({d}) и Ночь ({n}) — нажми Сделать дневной/ночной для смены.",
      saveErrorTitle: "Не удалось сохранить насовсем",
      saveErrorTarget: "Не удалось сохранить ({target})",
      saveErrorBody: "Память браузера заполнена. Ноты остались в редакторе — освободи место и попробуй снова.",
      retrySaveBtn: "Повторить",
      cancelRetryBtn: "Отмена",
      profileMismatchError: "В другой вкладке активен другой игрок. Сохранение остановлено, твой черновик сохранён.",
      storyTarget: "Мелодия истории",
      daySongTarget: "Дневная мелодия",
      nightSongTarget: "Ночная мелодия",
      townMusicTarget: "Музыка города",
      guidedTarget: "Учебная мелодия",
      challengeTarget: "Музыкальное задание",
      bakeryTarget: "Мелодия пекарни",
      squareTarget: "Мелодия площади",
      concertTarget: "Концерт",
    },
    "zh-Hans": {
      saveCopyBtn: "保存副本到工作室",
      saveCopySaved: "副本已保存至：{s}。",
      saveCopyFullTitle: "工作室曲目已满。要替换哪一首？",
      saveCopyCancel: "取消",
      townDayNightKeptMsg: "乐曲已保存。小镇仍继续播放白天（{d}）和夜晚（{n}）旋律，请使用“设为白天/夜晚”按钮切换。",
      saveErrorTitle: "无法永久保存",
      saveErrorTarget: "无法永久保存（{target}）",
      saveErrorBody: "浏览器存储空间已满。你的音符仍保留在编辑器中，清理空间后请重试。",
      retrySaveBtn: "重试",
      cancelRetryBtn: "取消",
      profileMismatchError: "另一个标签页正在使用其他玩家。已停止保存，你的音乐草稿已安全保留。",
      storyTarget: "故事旋律",
      daySongTarget: "白天旋律",
      nightSongTarget: "夜晚旋律",
      townMusicTarget: "小镇音乐",
      guidedTarget: "引导旋律",
      challengeTarget: "音乐挑战",
      bakeryTarget: "面包房小曲",
      squareTarget: "广场小曲",
      concertTarget: "音乐会",
    },
    ja: {
      saveCopyBtn: "スタジオにコピーを保存",
      saveCopySaved: "コピーを保存したよ：{s}。",
      saveCopyFullTitle: "スタジオの曲がすべてうまっています。どの曲を入れかえますか？",
      saveCopyCancel: "やめる",
      townDayNightKeptMsg: "曲を保存したよ。街ではひる（{d}）とよる（{n}）が流れ続けます。かえるときは「ひる／よるの曲に設定」を使ってね。",
      saveErrorTitle: "保存できませんでした",
      saveErrorTarget: "保存できませんでした（{target}）",
      saveErrorBody: "ブラウザの容量がいっぱいです。おんぷは画面に残っているよ。あきを作ってためしてね。",
      retrySaveBtn: "もう一度試す",
      cancelRetryBtn: "やめる",
      profileMismatchError: "別のタブでちがうプレイヤーが選ばれています。保存を止め、作りかけの曲は残しました。",
      storyTarget: "お話のメロディ",
      daySongTarget: "ひるの曲",
      nightSongTarget: "よるの曲",
      townMusicTarget: "街の音楽",
      guidedTarget: "お手本メロディ",
      challengeTarget: "音楽チャレンジ",
      bakeryTarget: "パン屋のジングル",
      squareTarget: "広場のジングル",
      concertTarget: "コンサート",
    },
    hi: {
      saveCopyBtn: "स्टूडियो में प्रति सहेजें",
      saveCopySaved: "प्रति सहेजी गई: {s}।",
      saveCopyFullTitle: "स्टूडियो के सभी स्थान भरे हैं। किस धुन को बदलना चाहते हो?",
      saveCopyCancel: "रद्द करें",
      townDayNightKeptMsg: "धुन सहेज ली गई। शहर में अभी भी दिन ({d}) और रात ({n}) की धुनें चल रही हैं — बदलने के लिए दिन/रात बटन दबाओ।",
      saveErrorTitle: "स्थायी रूप से सहेजा नहीं जा सका",
      saveErrorTarget: "स्थायी रूप से सहेजा नहीं जा सका ({target})",
      saveErrorBody: "ब्राउज़र की जगह भर गई है। तुम्हारे स्वर संपादक में सुरक्षित हैं — थोड़ी जगह खाली करके फिर कोशिश करो।",
      retrySaveBtn: "फिर कोशिश करें",
      cancelRetryBtn: "रद्द करें",
      profileMismatchError: "दूसरी टैब में कोई और खिलाड़ी सक्रिय है। सहेजना रोक दिया गया और तुम्हारी धुन सुरक्षित है।",
      storyTarget: "कहानी की धुन",
      daySongTarget: "दिन की धुन",
      nightSongTarget: "रात की धुन",
      townMusicTarget: "नगर संगीत",
      guidedTarget: "सीखने वाली धुन",
      challengeTarget: "संगीत चुनौती",
      bakeryTarget: "बेकरी धुन",
      squareTarget: "चौक धुन",
      concertTarget: "संगीत समारोह",
    },
  };

  const COPY_NAVRHY = {
    sk: {
      guideDemoTitle: "Ukážka melódie je hotová!",
      guideDemoText: "Počul si vzor. Na započítanie do postupu ťukni v melódii aspoň 2 vlastné tóny alebo vyrieš Výzvu.",
      guideRetrySelfBtn: "Skúsiť sám odznova",
      guideMoreSummary: "Viac možností · 4 časti a variácie",
      claimHomePianoBtn: "Prevziať Pianíno do Domu 06",
      claimHomePianoDone: "Pianíno pribudlo do obývačky Domu 06!",
      storyCardTitle: "Stratené tóny pre Hudobnú školu (Dievča)",
      storyCardIntro: "Dievča našlo prvé 3 tóny ({notes}). Pridaj na doby 4–8 vlastný záver a ulož ho do Kroniky — tvoje piesne v meste ostanú nedotknuté.",
      storyFoundLabel: "Nájdené tóny:",
      storyEndingHint: "Ťukni na políčka v stĺpcoch 4–8 pre vlastný záver.",
      storyPlayBtn: "Prehrať",
      storySaveBtn: "Uložiť do Kroniky",
      storySavedMsg: "Príbehová melódia je uložená v Kronike!",
      storyNeedOwnNote: "Pridaj prosím aspoň 1 vlastný tón do stĺpcov 4–8.",
      storyOpenKronikaBtn: "Otvoriť Kroniku",
    },
    en: {
      guideDemoTitle: "Melody preview ready!",
      guideDemoText: "You heard the pattern. To count toward progress, tap at least 2 notes yourself or solve a Challenge.",
      guideRetrySelfBtn: "Try it myself",
      guideMoreSummary: "More options · 4 parts & variations",
      claimHomePianoBtn: "Claim Piano for House 06",
      claimHomePianoDone: "The Piano has been added to House 06!",
      storyCardTitle: "Lost notes for the Music School (Girl)",
      storyCardIntro: "The girl found the first 3 notes ({notes}). Add your own ending on beats 4–8 and save it to the Chronicle — your town songs stay untouched.",
      storyFoundLabel: "Found notes:",
      storyEndingHint: "Tap cells in beats 4–8 to compose your ending.",
      storyPlayBtn: "Play",
      storySaveBtn: "Save to Chronicle",
      storySavedMsg: "Story melody saved to the Chronicle!",
      storyNeedOwnNote: "Please add at least 1 note of your own in beats 4–8.",
      storyOpenKronikaBtn: "Open Chronicle",
    },
    de: {
      guideDemoTitle: "Melodie-Vorschau fertig!",
      guideDemoText: "Du hast das Muster gehört. Für deinen Fortschritt tippe mindestens 2 Töne selbst oder löse eine Aufgabe.",
      guideRetrySelfBtn: "Selbst probieren",
      guideMoreSummary: "Mehr Optionen · 4 Teile & Variationen",
      claimHomePianoBtn: "Klavier für Haus 06 abholen",
      claimHomePianoDone: "Das Klavier steht jetzt in Haus 06!",
      storyCardTitle: "Verlorene Töne für die Musikschule (Mädchen)",
      storyCardIntro: "Das Mädchen fand die ersten 3 Töne ({notes}). Ergänze dein eigenes Ende auf Schlag 4–8 und speichere es in der Chronik.",
      storyFoundLabel: "Gefundene Töne:",
      storyEndingHint: "Tippe Felder in Schlag 4–8 für dein Ende an.",
      storyPlayBtn: "Abspielen",
      storySaveBtn: "In Chronik speichern",
      storySavedMsg: "Geschichtenmelodie in der Chronik gespeichert!",
      storyNeedOwnNote: "Füge bitte mindestens 1 eigenen Ton in Schlag 4–8 hinzu.",
      storyOpenKronikaBtn: "Chronik öffnen",
    },
    ru: {
      guideDemoTitle: "Показ мелодии готов!",
      guideDemoText: "Ты послушал образец. Чтобы засчитать шаг, нажми сам хотя бы 2 ноты или реши испытание.",
      guideRetrySelfBtn: "Попробовать самому",
      guideMoreSummary: "Ещё настройки · 4 части и вариации",
      claimHomePianoBtn: "Забрать пианино в дом 06",
      claimHomePianoDone: "Пианино появилось в гостиной дома 06!",
      storyCardTitle: "Потерянные ноты для музыкальной школы (Девочка)",
      storyCardIntro: "Девочка нашла первые 3 ноты ({notes}). Добавь свой финал на долях 4–8 и сохрани его в Хронику — песни города не изменятся.",
      storyFoundLabel: "Найденные ноты:",
      storyEndingHint: "Нажми на клетки в столбцах 4–8 для финала.",
      storyPlayBtn: "Сыграть",
      storySaveBtn: "Сохранить в Хронику",
      storySavedMsg: "Мелодия истории сохранена в Хронике!",
      storyNeedOwnNote: "Добавь хотя бы 1 свою ноту в столбцах 4–8.",
      storyOpenKronikaBtn: "Открыть Хронику",
    },
    "zh-Hans": {
      guideDemoTitle: "旋律示范完成！",
      guideDemoText: "你已经听过示范啦。想计入进度，请自己点至少 2 个音符或完成挑战。",
      guideRetrySelfBtn: "自己再试一次",
      guideMoreSummary: "更多选项 · 4 段与变奏",
      claimHomePianoBtn: "领取小屋 06 钢琴",
      claimHomePianoDone: "钢琴已放入小屋 06 客厅！",
      storyCardTitle: "音乐学校遗失的音符（小女孩）",
      storyCardIntro: "小女孩找到了前 3 个音符（{notes}）。在第 4–8 拍加上你的结尾并保存到编年史，不会改动小镇乐曲。",
      storyFoundLabel: "找到的音符：",
      storyEndingHint: "点击第 4–8 拍格子写下结尾。",
      storyPlayBtn: "播放",
      storySaveBtn: "保存到编年史",
      storySavedMsg: "故事旋律已保存到编年史！",
      storyNeedOwnNote: "请在第 4–8 拍至少添加 1 个音符。",
      storyOpenKronikaBtn: "打开编年史",
    },
    ja: {
      guideDemoTitle: "おてほんをきいたよ！",
      guideDemoText: "すすめるには、じぶんで2つ以上おんぷをタップするか、チャレンジを1つクリアしてね。",
      guideRetrySelfBtn: "じぶんでやってみる",
      guideMoreSummary: "くわしい設定 · 4パートとへんそう",
      claimHomePianoBtn: "いえ 06 のピアノをうけとる",
      claimHomePianoDone: "いえ 06 のリビングにピアノがおかれたよ！",
      storyCardTitle: "音楽学校のなくした音符（女の子）",
      storyCardIntro: "女の子がみつけた3つの音（{notes}）につづけて、4〜8はくめにじぶんのしめを作って年代記に保存しよう。",
      storyFoundLabel: "みつけた音：",
      storyEndingHint: "4〜8れつめのマスをタップしてしめを作ろう。",
      storyPlayBtn: "きく",
      storySaveBtn: "年代記に保存",
      storySavedMsg: "ものがたりのメロディを年代記に保存したよ！",
      storyNeedOwnNote: "4〜8はくめに1つ以上おんぷをおいてね。",
      storyOpenKronikaBtn: "年代記をひらく",
    },
    hi: {
      guideDemoTitle: "धुन का उदाहरण तैयार!",
      guideDemoText: "तुमने नमूना सुन लिया। प्रगति में जुड़ने के लिए खुद कम से कम 2 स्वर दबाओ या एक चुनौती हल करो।",
      guideRetrySelfBtn: "खुद फिर से कोशिश करो",
      guideMoreSummary: "और विकल्प · 4 हिस्से और बदलाव",
      claimHomePianoBtn: "घर 06 के लिए पियानो लो",
      claimHomePianoDone: "पियानो घर 06 के बैठक में आ गया है!",
      storyCardTitle: "संगीत विद्यालय के खोए सुर (लड़की)",
      storyCardIntro: "लड़की ने पहले 3 सुर ({notes}) ढूँढ़ लिए। 4–8 ताल में अपना अंत जोड़ो और इतिहास में सहेजो — शहर की धुनें सुरक्षित रहेंगी।",
      storyFoundLabel: "मिले सुर:",
      storyEndingHint: "अपना अंत बनाने के लिए 4–8 कॉलम दबाओ।",
      storyPlayBtn: "बजाओ",
      storySaveBtn: "इतिहास में सहेजो",
      storySavedMsg: "कहानी की धुन इतिहास में सहेजी गई!",
      storyNeedOwnNote: "कृपया 4–8 कॉलम में कम से कम 1 अपना सुर जोड़ो।",
      storyOpenKronikaBtn: "इतिहास खोलो",
    },
  };

  const COPY_UX = {
    sk: {
      titleTower: "Hudobná škola",
      mapTitle: "Hudobná škola (dom 02)",
      townLocked: "Skladbu si už môžeš uložiť a cvičiť. Keď postavíš Hudobnú školu (dom 02), rozozvučíš ju po celom meste!",
      bakeryLocked: "Zákazka pre pekáreň sa odomkne po postavení Hudobnej školy (dom 02).",
      tabs: { guided: "Ukáž mi ako", challenge: "Výzva", bakery: "Koncerty" },
      musicChip: "Hudba · L{l}",
      guideNoteHint: "Ťukni na blikajúcu bodku ({n})",
      guideRestHint: "Tu je pauza — ťukni na tlačidlo nižšie",
      settingsHeading: "Nastavenia skladby",
      studioShortIntro: "Ťukaj do políčok a vytvor si vlastnú melódiu!",
    },
    en: {
      titleTower: "Music School",
      mapTitle: "Music School (house 02)",
      townLocked: "You can already save and practice songs. Build the Music School (house 02) to play them across town!",
      bakeryLocked: "The bakery jingle unlocks once the Music School (house 02) is built.",
      tabs: { guided: "Show me how", challenge: "Challenge", bakery: "Concerts" },
      musicChip: "Music · L{l}",
      guideNoteHint: "Tap the glowing dot ({n})",
      guideRestHint: "Rest here — tap the button below",
      settingsHeading: "Song settings",
      studioShortIntro: "Tap the squares to build your own melody!",
    },
    de: {
      titleTower: "Musikschule",
      mapTitle: "Musikschule (Haus 02)",
      townLocked: "Du kannst Lieder schon speichern. Baue die Musikschule (Haus 02), um sie in der Stadt zu spielen!",
      bakeryLocked: "Diese Aufgabe öffnet sich nach dem Bau der Musikschule (Haus 02).",
      tabs: { guided: "Zeig mir wie", challenge: "Aufgabe", bakery: "Konzerte" },
      musicChip: "Musik · L{l}",
      guideNoteHint: "Tippe auf den leuchtenden Punkt ({n})",
      guideRestHint: "Pause hier — tippe unten auf die Taste",
      settingsHeading: "Lied-Einstellungen",
      studioShortIntro: "Tippe auf die Felder für deine eigene Melodie!",
    },
    ru: {
      titleTower: "Музыкальная школа",
      mapTitle: "Музыкальная школа (дом 02)",
      townLocked: "Мелодии уже можно сохранять. Построй музыкальную школу (дом 02), чтобы включить их в городе!",
      bakeryLocked: "Задание откроется после постройки музыкальной школы (дом 02).",
      tabs: { guided: "Покажи как", challenge: "Задачка", bakery: "Концерты" },
      musicChip: "Музыка · L{l}",
      guideNoteHint: "Нажми на мигающую точку ({n})",
      guideRestHint: "Здесь пауза — нажми кнопку ниже",
      settingsHeading: "Настройки мелодии",
      studioShortIntro: "Нажимай на клетки и создай свою мелодию!",
    },
    "zh-Hans": {
      titleTower: "音乐学校",
      mapTitle: "音乐学校（02号楼）",
      townLocked: "现在就能保存练习；建好音乐学校（02号楼）后就能在全镇播放！",
      bakeryLocked: "建好音乐学校（02号楼）后即可解锁面包店任务。",
      tabs: { guided: "跟我学", challenge: "小挑战", bakery: "演出任务" },
      musicChip: "音乐 · L{l}",
      guideNoteHint: "点一点发光的小圆点（{n}）",
      guideRestHint: "这里是停顿 — 点下面按钮",
      settingsHeading: "乐曲设置",
      studioShortIntro: "点一点格子，拼出你的旋律！",
    },
    ja: {
      titleTower: "音楽学校",
      mapTitle: "音楽学校（02番の家）",
      townLocked: "いまからほぞんしてれんしゅうできるよ。音楽学校（02番の家）をたてるとまちでながせるよ！",
      bakeryLocked: "音楽学校（02番の家）をたてるとパンやさんのいらいがひらくよ。",
      tabs: { guided: "おてほん", challenge: "チャレンジ", bakery: "コンサート" },
      musicChip: "おんがく · L{l}",
      guideNoteHint: "ひかるまる（{n}）をタップしよう",
      guideRestHint: "ここはおやすみ — 下のボタンをおそう",
      settingsHeading: "きょくのせってい",
      studioShortIntro: "マスをタップしてじぶんの曲をつくろう！",
    },
    hi: {
      titleTower: "संगीत विद्यालय",
      mapTitle: "संगीत विद्यालय (घर 02)",
      townLocked: "अभी धुन सहेजकर अभ्यास करो। संगीत विद्यालय (घर 02) बनते ही इसे शहर में बजा सकोगे!",
      bakeryLocked: "संगीत विद्यालय (घर 02) बनने पर बेकरी का काम खुल जाएगा।",
      tabs: { guided: "सीखो", challenge: "चुनौती", bakery: "कार्यक्रम" },
      musicChip: "संगीत · L{l}",
      guideNoteHint: "चमकती बिंदी ({n}) दबाओ",
      guideRestHint: "यहाँ विराम है — नीचे वाला बटन दबाओ",
      settingsHeading: "धुन की सेटिंग",
      studioShortIntro: "खानों को दबाकर अपनी धुन बनाओ!",
    },
  };

  const COPY_V52 = {
    sk: {
      unsavedChip: "Neuložený koncept",
      lockedFallback: "{locked} je teraz zamknutá (odomkne sa na L{l}). Tvoj koncept zostal bokom, teraz vidíš {shown}.",
      conflictTitle: "Novšia verzia v inej karte",
      conflictBody: "V inej karte je uložená iná {slot} ({live}). Tvoj návrh má ({mine}). Nič sa neprepísalo.",
      conflictCopyBtn: "Uložiť môj návrh do {copy}",
      conflictKeepBtn: "Ponechať novšiu verziu",
      conflictOverwriteBtn: "Nahradiť mojou verziou",
      conflictCopiedMsg: "Tvoj návrh je uložený ako kópia v {copy}! Pôvodná {slot} zostala zachovaná.",
      conflictKeptMsg: "Ponechaná je novšia {slot}.",
      songStats: "{bpm} BPM · {n} nôt",
      savedOlderMsg: "Uložená je staršia verzia ({saved}). Aktuálny koncept ({current}) ešte čaká na uloženie.",
      saveCurrentBtn: "Uložiť teraz: {current}",
      savedNamedMsg: "Uložené: {saved}.",
      storyConflictBody: "V inej karte bola uložená iná záverečná melódia ({live}). Nič sa neprepísalo.",
      storySavedOlderMsg: "Uložená je staršia melódia. Aktuálny koncept ešte čaká na uloženie.",
      storySaveCurrentBtn: "Uložiť aktuálnu melódiu",
    },
    en: {
      unsavedChip: "Unsaved draft",
      lockedFallback: "{locked} is locked right now (unlocks at L{l}). Your draft was kept aside; showing {shown}.",
      conflictTitle: "Newer version in another tab",
      conflictBody: "Another tab saved a different {slot} ({live}). Your draft has ({mine}). Nothing was overwritten.",
      conflictCopyBtn: "Save my draft to {copy}",
      conflictKeepBtn: "Keep newer version",
      conflictOverwriteBtn: "Replace with my version",
      conflictCopiedMsg: "Your draft was saved as a copy in {copy}! The original {slot} was kept safe.",
      conflictKeptMsg: "Kept the newer {slot}.",
      songStats: "{bpm} BPM · {n} notes",
      savedOlderMsg: "Saved the older version ({saved}). Your current draft ({current}) still waits to be saved.",
      saveCurrentBtn: "Save now: {current}",
      savedNamedMsg: "Saved: {saved}.",
      storyConflictBody: "Another tab saved a different ending melody ({live}). Nothing was overwritten.",
      storySavedOlderMsg: "Saved the older melody. Your current draft still waits to be saved.",
      storySaveCurrentBtn: "Save current melody",
    },
    de: {
      unsavedChip: "Nicht gespeicherter Entwurf",
      lockedFallback: "{locked} ist gerade gesperrt (ab L{l}). Dein Entwurf bleibt beiseite; gezeigt wird {shown}.",
      conflictTitle: "Neuere Version in einem anderen Tab",
      conflictBody: "In einem anderen Tab liegt ein anderes {slot} ({live}). Dein Entwurf hat ({mine}). Nichts wurde überschrieben.",
      conflictCopyBtn: "Meinen Entwurf in {copy} speichern",
      conflictKeepBtn: "Neuere Version behalten",
      conflictOverwriteBtn: "Mit meiner Version ersetzen",
      conflictCopiedMsg: "Dein Entwurf wurde als Kopie in {copy} gespeichert! Das ursprüngliche {slot} blieb erhalten.",
      conflictKeptMsg: "Das neuere {slot} wurde behalten.",
      songStats: "{bpm} BPM · {n} Noten",
      savedOlderMsg: "Die ältere Version ({saved}) wurde gespeichert. Dein aktueller Entwurf ({current}) wartet noch.",
      saveCurrentBtn: "Jetzt speichern: {current}",
      savedNamedMsg: "Gespeichert: {saved}.",
      storyConflictBody: "In einem anderen Tab wurde eine andere Schlussmelodie ({live}) gespeichert. Nichts wurde überschrieben.",
      storySavedOlderMsg: "Die ältere Melodie wurde gespeichert. Dein aktueller Entwurf wartet noch.",
      storySaveCurrentBtn: "Aktuelle Melodie speichern",
    },
    ru: {
      unsavedChip: "Несохранённый черновик",
      lockedFallback: "{locked} сейчас закрыта (откроется на L{l}). Твой черновик сохранён отдельно; показана {shown}.",
      conflictTitle: "Более новая версия в другой вкладке",
      conflictBody: "В другой вкладке сохранена другая {slot} ({live}). В твоём черновике ({mine}). Ничего не перезаписано.",
      conflictCopyBtn: "Сохранить мой вариант в {copy}",
      conflictKeepBtn: "Оставить новую версию",
      conflictOverwriteBtn: "Заменить моим вариантом",
      conflictCopiedMsg: "Твой вариант сохранён копией в {copy}! Исходная {slot} сохранена.",
      conflictKeptMsg: "Оставлена более новая {slot}.",
      songStats: "{bpm} BPM · {n} нот",
      savedOlderMsg: "Сохранена более старая версия ({saved}). Текущий черновик ({current}) ещё не сохранён.",
      saveCurrentBtn: "Сохранить сейчас: {current}",
      savedNamedMsg: "Сохранено: {saved}.",
      storyConflictBody: "В другой вкладке сохранена другая мелодия ({live}). Ничего не перезаписано.",
      storySavedOlderMsg: "Сохранена более старая мелодия. Текущий черновик ещё не сохранён.",
      storySaveCurrentBtn: "Сохранить текущую мелодию",
    },
    "zh-Hans": {
      unsavedChip: "未保存的草稿",
      lockedFallback: "{locked} 当前未解锁（L{l} 解锁）。草稿已暂存，当前显示 {shown}。",
      conflictTitle: "另一个标签页有较新版本",
      conflictBody: "另一个标签页保存了不同的{slot}（{live}）。你的草稿为（{mine}）。没有覆盖任何作品。",
      conflictCopyBtn: "把我的草稿存到 {copy}",
      conflictKeepBtn: "保留较新版本",
      conflictOverwriteBtn: "用我的版本替换",
      conflictCopiedMsg: "你的草稿已另存到 {copy}！原来的{slot}已安全保留。",
      conflictKeptMsg: "已保留较新的{slot}。",
      songStats: "{bpm} BPM · {n} 个音",
      savedOlderMsg: "已保存旧版本（{saved}）。当前草稿（{current}）仍待保存。",
      saveCurrentBtn: "立即保存：{current}",
      savedNamedMsg: "已保存：{saved}。",
      storyConflictBody: "另一个标签页保存了不同的结尾旋律（{live}）。没有覆盖任何作品。",
      storySavedOlderMsg: "已保存旧旋律。当前草稿仍待保存。",
      storySaveCurrentBtn: "保存当前旋律",
    },
    ja: {
      unsavedChip: "まだほぞんしていない下書き",
      lockedFallback: "{locked} はいまロック中です（L{l} でひらくよ）。下書きはとっておいて、{shown} をみせています。",
      conflictTitle: "べつのタブにあたらしいバージョン",
      conflictBody: "べつのタブにちがう{slot}（{live}）があります。きみの下書きは（{mine}）。うわがきしませんでした。",
      conflictCopyBtn: "下書きを {copy} にほぞん",
      conflictKeepBtn: "あたらしい方をのこす",
      conflictOverwriteBtn: "きみの曲におきかえる",
      conflictCopiedMsg: "きみの下書きを {copy} にコピーほぞんしました！もとの{slot}ものこっています。",
      conflictKeptMsg: "あたらしい{slot}をのこしました。",
      songStats: "{bpm} BPM · {n} おん",
      savedOlderMsg: "まえのバージョン（{saved}）をほぞんしました。いまの下書き（{current}）はまだほぞんされていません。",
      saveCurrentBtn: "いまほぞん：{current}",
      savedNamedMsg: "ほぞんしました：{saved}。",
      storyConflictBody: "べつのタブにちがうメロディ（{live}）があります。うわがきしませんでした。",
      storySavedOlderMsg: "まえのメロディをほぞんしました。いまの下書きはまだほぞんされていません。",
      storySaveCurrentBtn: "いまのメロディをほぞん",
    },
    hi: {
      unsavedChip: "बिना सहेजा ड्राफ़्ट",
      lockedFallback: "{locked} अभी बंद है (L{l} पर खुलेगी)। तुम्हारा ड्राफ़्ट अलग सुरक्षित है; अभी {shown} दिख रही है।",
      conflictTitle: "दूसरे टैब में नया संस्करण",
      conflictBody: "दूसरे टैब में अलग {slot} ({live}) सहेजी गई है। तुम्हारे ड्राफ़्ट में ({mine}) है। कुछ भी बदला नहीं गया।",
      conflictCopyBtn: "मेरा ड्राफ़्ट {copy} में सहेजो",
      conflictKeepBtn: "नया संस्करण रखो",
      conflictOverwriteBtn: "मेरे संस्करण से बदलो",
      conflictCopiedMsg: "तुम्हारा ड्राफ़्ट {copy} में कॉपी के रूप में सहेजा गया! पहले वाली {slot} सुरक्षित है।",
      conflictKeptMsg: "नई {slot} सुरक्षित रखी गई।",
      songStats: "{bpm} BPM · {n} सुर",
      savedOlderMsg: "पुराना संस्करण ({saved}) सहेजा गया। तुम्हारा मौजूदा ड्राफ़्ट ({current}) अभी सहेजा नहीं गया।",
      saveCurrentBtn: "अभी सहेजो: {current}",
      savedNamedMsg: "सहेजा गया: {saved}।",
      storyConflictBody: "दूसरे टैब में अलग धुन ({live}) सहेजी गई है। कुछ भी बदला नहीं गया।",
      storySavedOlderMsg: "पुरानी धुन सहेजी गई। तुम्हारा मौजूदा ड्राफ़्ट अभी सहेजा नहीं गया।",
      storySaveCurrentBtn: "मौजूदा धुन सहेजो",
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
  const studioSessionsByProfile = new Map();
  const schoolSessionsByProfile = new Map();

  function getMusicSession(store, ownerProfileId) {
    const key = ownerProfileId || "__default__";
    let sess = store.get(key);
    if (!sess) {
      sess = {
        drafts: {},
        dirtySlots: new Set(),
        bases: {},
        activeSlotId: null,
        storyDraft: null,
        storyDirty: false,
        storyBase: undefined,
        queue: typeof MestoZapis !== "undefined" ? MestoZapis.createRetryQueue({ ownerProfileId }) : null,
        lastErrorReason: "",
        conflictState: null,
        staleNotice: null,
        storyStaleNotice: null,
        lockedNotice: "",
        lockedSlotId: null,
        activeHooks: null,
      };
      store.set(key, sess);
    }
    return sess;
  }

  function canonicalSong(song) {
    if (!song || typeof song !== "object") return null;
    const canon = {
      id: song.id,
      bpm: Number(song.bpm) || 108,
      scale: song.scale || "pentatonic",
      rhythm: song.rhythm || "none",
      instrument: song.instrument || "bell",
      steps: Array.isArray(song.steps) ? song.steps.slice() : [],
      chords: Array.isArray(song.chords) ? song.chords.slice() : ["none"],
    };
    return typeof MestoZapis !== "undefined" && MestoZapis.canonical
      ? MestoZapis.canonical(canon)
      : JSON.stringify(canon);
  }

  function canonicalStory(melody) {
    if (!melody || typeof melody !== "object") return null;
    const canon = {
      steps: Array.isArray(melody.steps) ? melody.steps.slice() : [],
      bpm: Number(melody.bpm) || 112,
      instrument: melody.instrument || "bell",
    };
    return typeof MestoZapis !== "undefined" && MestoZapis.canonical
      ? MestoZapis.canonical(canon)
      : JSON.stringify(canon);
  }

  function liveSongFor(priebeh, slotId) {
    if (!priebeh || typeof priebeh !== "object" || !slotId) return null;
    const ms = MusicRules.readState(priebeh);
    return ms.songs.find((s) => s.id === slotId) || null;
  }

  function liveSongCanonical(priebeh, slotId) {
    return canonicalSong(liveSongFor(priebeh, slotId));
  }

  function findFreeUnlockedSlot(priebeh, excludeId) {
    const ms = MusicRules.readState(priebeh);
    const maxS = MusicRules.maxSongs(ms.level);
    for (let i = 0; i < maxS; i++) {
      const sid = MusicRules.SONG_SLOTS[i];
      if (!sid || sid === excludeId) continue;
      const existing = ms.songs.find((s) => s.id === sid);
      if (!existing || MusicRules.countNotes(existing.steps, existing.scale) < 2) {
        return sid;
      }
    }
    return null;
  }

  function uiCode(state) {
    const raw = state?.nastavenia?.jazykRozhrania || state?.nastavenia?.jazyk || "sk";
    return Object.hasOwn(COPY, raw) ? raw : (raw === "sk" ? "sk" : "en");
  }

  function textFor(code) {
    const base = COPY[code] || COPY.en;
    const ext = COPY_L23[code] || COPY_L23.en;
    const ext45 = COPY_L45[code] || COPY_L45.en;
    const extAudit = COPY_AUDIT[code] || COPY_AUDIT.en;
    const extNav = COPY_NAVRHY[code] || COPY_NAVRHY.en;
    const extUx = COPY_UX[code] || COPY_UX.en;
    const extV52 = COPY_V52[code] || COPY_V52.en;
    return Object.assign({}, base, ext, ext45, extAudit, extNav, extUx, extV52);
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
    const ms = typeof MusicRules !== "undefined" ? MusicRules.readState(state?.priebeh) : { level: 1, guidedDone: [], useTown: false };
    const g = String(ms.guidedDone.length);
    const lvPrefix = `L${ms.level || 1} · `;
    if (!hasBellTower(state)) return lvPrefix + t.bannerEarly.replace("{g}", g);
    return lvPrefix + t.bannerTower.replace("{g}", g).replace("{m}", ms.useTown ? t.statusCustom : t.statusDefault);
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

  function playInstrumentNote(freq, { instrument = "bell", duration = 0.56, delay = 0, gain = 0.14 } = {}) {
    if (instrument === "bell") return playBellNote(freq, { duration, delay, gain });
    if (!isSoundAllowed()) return false;
    const ctx = ensureAudio();
    if (!ctx) return false;
    try {
      const start = ctx.currentTime + delay;
      if (instrument === "piano") {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(2400, start);
        filter.frequency.exponentialRampToValueAtTime(880, start + duration);
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, start);
        master.gain.linearRampToValueAtTime(gain, start + 0.008);
        master.gain.exponentialRampToValueAtTime(0.0001, start + duration * 1.15);
        filter.connect(master);
        master.connect(ctx.destination);

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(freq, start);
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(freq * 2, start);
        g2.gain.setValueAtTime(0.32, start);
        osc1.connect(filter);
        osc2.connect(g2);
        g2.connect(filter);
        osc1.start(start);
        osc2.start(start);
        osc1.stop(start + duration * 1.2 + 0.03);
        osc2.stop(start + duration * 1.2 + 0.03);
        return true;
      }
      if (instrument === "flute") {
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, start);
        master.gain.linearRampToValueAtTime(gain * 0.92, start + 0.055);
        master.gain.setValueAtTime(gain * 0.8, start + Math.max(0.06, duration * 0.72));
        master.gain.exponentialRampToValueAtTime(0.0001, start + duration * 1.08);
        master.connect(ctx.destination);

        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(freq * 2, start);
        g2.gain.setValueAtTime(0.14, start);
        lfo.type = "sine";
        lfo.frequency.setValueAtTime(5.4, start);
        lfoGain.gain.setValueAtTime(3.0, start);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(master);
        osc2.connect(g2);
        g2.connect(master);
        osc.start(start);
        osc2.start(start);
        lfo.start(start);
        const end = start + duration * 1.12 + 0.03;
        osc.stop(end);
        osc2.stop(end);
        lfo.stop(end);
        return true;
      }
      if (instrument === "harp") {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(3200, start);
        filter.frequency.exponentialRampToValueAtTime(640, start + duration * 1.45);
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, start);
        master.gain.linearRampToValueAtTime(gain, start + 0.005);
        master.gain.exponentialRampToValueAtTime(0.0001, start + duration * 1.55);
        filter.connect(master);
        master.connect(ctx.destination);

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(freq, start);
        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(freq * 2, start);
        g2.gain.setValueAtTime(0.18, start);
        osc1.connect(filter);
        osc2.connect(g2);
        g2.connect(filter);
        osc1.start(start);
        osc2.start(start);
        const end = start + duration * 1.6 + 0.04;
        osc1.stop(end);
        osc2.stop(end);
        return true;
      }
      if (instrument === "marimba") {
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, start);
        master.gain.linearRampToValueAtTime(gain * 1.05, start + 0.004);
        master.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.62, duration * 1.05));
        master.connect(ctx.destination);

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(freq, start);
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(freq * 4, start);
        g2.gain.setValueAtTime(0.28, start);
        g2.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
        osc1.connect(master);
        osc2.connect(g2);
        g2.connect(master);
        osc1.start(start);
        osc2.start(start);
        osc1.stop(start + Math.min(0.66, duration * 1.1) + 0.03);
        osc2.stop(start + 0.12);
        return true;
      }
      return playBellNote(freq, { duration, delay, gain });
    } catch {
      return false;
    }
  }

  function playChord(chordId, scaleId = "pentatonic", { duration = 1.2, delay = 0, gain = 0.045, bassOnly = false } = {}) {
    if (!chordId || chordId === "none" || !isSoundAllowed()) return false;
    const freqs = typeof MusicRules !== "undefined" && MusicRules.chordFreqs
      ? MusicRules.chordFreqs(chordId, scaleId)
      : [];
    if (!freqs.length) return false;
    const ctx = ensureAudio();
    if (!ctx) return false;
    try {
      const start = ctx.currentTime + delay;
      const list = bassOnly ? [freqs[0]] : freqs;
      const perGain = gain / Math.max(1, list.length);
      for (const f of list) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(perGain, start + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration + 0.04);
      }
      return true;
    } catch {
      return false;
    }
  }

  function playRhythmHit(hit, { delay = 0, gain = 0.075 } = {}) {
    if (!hit || hit <= 0 || !isSoundAllowed()) return false;
    const ctx = ensureAudio();
    if (!ctx) return false;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      if (hit >= 2) {
        osc.type = "sine";
        osc.frequency.setValueAtTime(145, start);
        osc.frequency.exponentialRampToValueAtTime(54, start + 0.09);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(gain, start + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.14);
      } else {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(860, start);
        osc.frequency.exponentialRampToValueAtTime(510, start + 0.045);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(gain * 0.65, start + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.08);
      }
      return true;
    } catch {
      return false;
    }
  }

  function playMelodyPreview(steps, opts = {}) {
    const arr = Array.isArray(steps) ? steps : [];
    const bpm = typeof MusicRules !== "undefined" ? MusicRules.clampBpm(opts.bpm ?? 112) : (opts.bpm || 112);
    const scaleId = opts.scale || "pentatonic";
    const inst = opts.instrument || "bell";
    const stepMs = Math.max(180, Math.round(60000 / bpm));
    let timers = [];
    let stopped = false;
    arr.forEach((nIdx, col) => {
      const tid = setTimeout(() => {
        if (stopped) return;
        opts.onStep?.(col);
        if (nIdx >= 0 && typeof MusicRules !== "undefined") {
          playInstrumentNote(MusicRules.noteFreq(nIdx, scaleId), {
            instrument: inst,
            duration: Math.max(0.24, (stepMs / 1000) * 0.85),
            gain: 0.13,
          });
        }
      }, col * stepMs);
      timers.push(tid);
    });
    const endTid = setTimeout(() => {
      if (stopped) return;
      stopped = true;
      timers = [];
      opts.onDone?.();
    }, arr.length * stepMs + 160);
    timers.push(endTid);
    return {
      stop() {
        stopped = true;
        for (const id of timers) clearTimeout(id);
        timers = [];
      },
    };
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
      const now = Date.now();
      const ducked = ttsDuck || now < sfxDuckUntil;
      const level = ducked ? 0.018 : 0.075;
      const stepSec = beatMs(song.bpm) / 1000;
      const barIdx = Math.floor(beatIndex / 8);
      const barChord = Array.isArray(song.chords) ? song.chords[barIdx] : "none";
      if (barChord && barChord !== "none") {
        if (beatIndex % 8 === 0) {
          playChord(barChord, song.scale || "pentatonic", { duration: Math.max(0.85, stepSec * 3.4), gain: ducked ? 0.01 : 0.036, bassOnly: false });
        } else if (beatIndex % 8 === 4) {
          playChord(barChord, song.scale || "pentatonic", { duration: Math.max(0.6, stepSec * 2.2), gain: ducked ? 0.008 : 0.026, bassOnly: true });
        }
      }
      const noteIdx = song.steps[beatIndex];
      if (noteIdx >= 0 && typeof MusicRules !== "undefined") {
        const freq = MusicRules.noteFreq
          ? MusicRules.noteFreq(noteIdx, song.scale || "pentatonic")
          : (MusicRules.NOTES[noteIdx]?.freq || 523.25);
        playInstrumentNote(freq, {
          instrument: song.instrument || "bell",
          duration: Math.max(0.42, stepSec * 1.15),
          gain: level,
        });
      }
      if (song.rhythm && song.rhythm !== "none" && typeof MusicRules !== "undefined" && MusicRules.rhythmAt) {
        const hit = MusicRules.rhythmAt(song.rhythm, beatIndex);
        if (hit > 0) playRhythmHit(hit, { gain: ducked ? 0.01 : 0.036 });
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
        song = {
          id: nextSong.id || "s1",
          timeSlot: nextSong.timeSlot || "day",
          instrument: nextSong.instrument || "bell",
          bpm: nextSong.bpm || 108,
          scale: nextSong.scale || "pentatonic",
          rhythm: nextSong.rhythm || "none",
          chords: Array.isArray(nextSong.chords) ? nextSong.chords.slice() : ["none"],
          steps: nextSong.steps.slice(),
        };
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
        songId: song?.id || null,
        timeSlot: song?.timeSlot || "day",
        signature,
        editorPaused,
        ttsDuck,
        beatIndex,
        loopCount,
        bpm: song?.bpm || 0,
        instrument: song?.instrument || "bell",
        scale: song?.scale || "pentatonic",
        rhythm: song?.rhythm || "none",
        chords: song?.chords ? song.chords.slice() : [],
        stepsLen: song?.steps?.length || 0,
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
    // Unified painted 2K B1 treble clef medallion (identical to Minihry & Môj pokrok)
    const icon = document.createElement("span");
    icon.className = "fw-picture fw-pic-hudba hudba-zvon-svg";
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }

  const INST_ICONS = Object.freeze({ bell: "🔔", piano: "🎹", flute: "🎵", harp: "🎸", marimba: "🥁" });
  const PENT_TO_MAJOR_UI = Object.freeze([0, 1, 2, 4, 5]);
  const PENT_TO_MINOR_UI = Object.freeze([2, 3, 4, 6, 7]);
  const MAJOR_TO_PENT_UI = Object.freeze([0, 1, 2, 2, 3, 4, 4, 4]);
  const MINOR_TO_PENT_UI = Object.freeze([0, 0, 0, 1, 2, 2, 3, 4]);

  function scaleRowsTopDown(scaleId) {
    const len = typeof MusicRules !== "undefined" ? MusicRules.scaleNotes(scaleId).length : 5;
    const rows = [];
    for (let i = len - 1; i >= 0; i--) rows.push(i);
    return rows;
  }

  function convertDraftScale(steps, fromScale, toScale) {
    if (fromScale === toScale) return steps.slice();
    return steps.map((n) => {
      if (!Number.isInteger(n) || n < 0) return -1;
      if (fromScale === "pentatonic" && toScale === "major") return PENT_TO_MAJOR_UI[n] ?? 0;
      if (fromScale === "pentatonic" && toScale === "minor") return PENT_TO_MINOR_UI[n] ?? 2;
      if (fromScale === "major" && toScale === "pentatonic") return MAJOR_TO_PENT_UI[n] ?? 0;
      if (fromScale === "minor" && toScale === "pentatonic") return MINOR_TO_PENT_UI[n] ?? 0;
      return n;
    });
  }

  function buildPitchStairs(notes, highlightAll, t, scaleId = "pentatonic", lang = "sk") {
    const wrap = el("div", null, "hudba-schodiky");
    const stepPx = notes.length > 2 ? 11 : 12;
    notes.forEach((nIdx, i) => {
      const col = el("div", null, "hudba-schod-stlpec");
      const label = typeof MusicRules !== "undefined" && MusicRules.noteLabel
        ? MusicRules.noteLabel(nIdx, scaleId, lang)
        : (MusicRules.NOTES[nIdx]?.id || "C");
      const bar = el("div", label, `hudba-schod hudba-nota-${nIdx}`);
      bar.style.height = `${Math.min(126, 30 + nIdx * stepPx)}px`;
      if (highlightAll) bar.classList.add("aktivny");
      const lbl = el("small", notes.length === 2 ? (i === 0 ? t.challengeStep1 : t.challengeStep2) : String(i + 1));
      col.append(bar, lbl);
      wrap.append(col);
    });
    return wrap;
  }

  function buildRhythmBar(pattern, t, cls = "hudba-rytmus-vyzva") {
    const row = el("div", null, cls);
    row.setAttribute("role", "img");
    pattern.forEach((hit, i) => {
      const sym = hit >= 2 ? "●" : (hit === 1 ? "·" : "—");
      const tile = el("span", sym, "hudba-rytmus-bunka" + (hit >= 2 ? " silna" : (hit === 1 ? " slaba" : "")));
      tile.title = `${i + 1}: ${hit >= 2 ? t.rhythmStrong : (hit === 1 ? t.rhythmLight : t.rhythmRest)}`;
      row.append(tile);
    });
    return row;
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

    const ownerProfileId = typeof MestoZapis !== "undefined" ? MestoZapis.readTabProfileId() : null;
    const sess = getMusicSession(isStudio ? studioSessionsByProfile : schoolSessionsByProfile, ownerProfileId);
    const writeQueue = sess.queue;
    let lastErrorReason = sess.lastErrorReason || "";
    let saving = false;
    const freeDrafts = sess.drafts;
    const dirtySlots = sess.dirtySlots;
    const slotBases = sess.bases;
    const setLastError = (reason) => {
      lastErrorReason = reason || "";
      sess.lastErrorReason = lastErrorReason;
    };

    const focusStoryInit = initialTab === "story";
    let tab = focusStoryInit ? "bakery" : (["guided", "challenge", "bakery"].includes(initialTab) ? initialTab : "guided");
    let templateId = MusicRules.GUIDED_TEMPLATES.find((tpl) => !musicInit.guidedDone.includes(tpl.id))?.id || "vesela";
    let guidedParts = [0, 0, 0, 0];
    let guidedTempoIdx = 0;
    let guidedLength = 8;
    let guidedScale = "pentatonic";
    let guidedRhythm = "none";
    let guidedInstrument = "bell";
    let guidedChords = ["none"];
    let guidedPage = 0;
    let guidedDraft = new Array(8).fill(-1);
    let guidedRests = new Array(8).fill(false);
    let guidedMsg = "";
    let guidedCopyMsg = "";
    let schoolTownMsg = "";
    let guidedSelfSteps = 0;
    let guidedDemoUsed = false;
    let guidedMoreOpen = false;
    let focusStoryCard = focusStoryInit;
    const savedStory = typeof MusicRules !== "undefined" ? MusicRules.readStoryMelody(initial.priebeh) : null;
    if (!sess.storyDirty && !writeQueue?.has("story:dievca")) {
      sess.storyBase = canonicalStory(savedStory);
      sess.storyDraft = savedStory ? savedStory.steps.slice() : [0, 2, 4, -1, -1, -1, -1, -1];
    } else if (!Array.isArray(sess.storyDraft)) {
      sess.storyDraft = savedStory ? savedStory.steps.slice() : [0, 2, 4, -1, -1, -1, -1, -1];
    }
    let storyDraft = sess.storyDraft;
    let storyMsg = "";
    let claimPianoMsg = "";

    const slotLabel = (sid) => {
      if (!sid) return t.dayNightNone;
      const n = MusicRules.SONG_SLOTS.indexOf(sid) + 1;
      return n > 0 ? t.songSlot.replace("{n}", String(n)) : sid;
    };
    const songStatsText = (song) => {
      if (!song) return "";
      const notes = MusicRules.countNotes(song.steps, song.scale || "pentatonic");
      return t.songStats.replace("{bpm}", String(song.bpm || 108)).replace("{n}", String(notes));
    };
    const songSummary = (song) => {
      if (!song) return "";
      return `${slotLabel(song.id)} · ${songStatsText(song)}`;
    };
    const currentMaxSlots = MusicRules.maxSongs(musicInit.level);
    let initialSlotId = savedSong.id;
    let lockedNoticeShown = false;
    sess.lockedNotice = sess.lockedNotice || "";
    if (sess.lockedSlotId && MusicRules.SONG_SLOTS.indexOf(sess.lockedSlotId) >= 0 && MusicRules.SONG_SLOTS.indexOf(sess.lockedSlotId) < currentMaxSlots) {
      sess.lockedNotice = "";
      sess.lockedSlotId = null;
    }
    const storyDraftCanon = (steps, priebeh) => {
      const liveSt = MusicRules.readStoryMelody(priebeh);
      return canonicalStory({
        steps,
        bpm: liveSt?.bpm || 112,
        instrument: liveSt?.instrument || "bell",
      });
    };
    if (isStudio && sess.activeSlotId && MusicRules.SONG_SLOTS.includes(sess.activeSlotId)) {
      const prevIdx = MusicRules.SONG_SLOTS.indexOf(sess.activeSlotId);
      if (prevIdx >= currentMaxSlots) {
        const fallbackId = "s1";
        sess.lockedSlotId = sess.activeSlotId;
        sess.lockedNotice = t.lockedFallback
          .replace("{locked}", slotLabel(sess.activeSlotId))
          .replace("{l}", String(prevIdx + 1))
          .replace("{shown}", slotLabel(fallbackId));
        sess.activeSlotId = fallbackId;
        initialSlotId = fallbackId;
      } else {
        initialSlotId = sess.activeSlotId;
      }
    }
    const initHasPendingFor = (sid) => Boolean(dirtySlots.has(sid) || (writeQueue && writeQueue.entries().some((e) => e?.meta?.slotId === sid)));
    const initLiveSong = MusicRules.slotPreview(initial.priebeh, initialSlotId) || savedSong;
    if (!initHasPendingFor(initialSlotId)) {
      slotBases[initialSlotId] = liveSongCanonical(initial.priebeh, initialSlotId);
    }
    const startSong = (initHasPendingFor(initialSlotId) && freeDrafts[initialSlotId])
      ? freeDrafts[initialSlotId]
      : initLiveSong;

    const syncCurrentToDraft = () => {
      freeDrafts[freeSongId] = {
        id: freeSongId,
        steps: freeDraft.slice(),
        bpm: freeBpm,
        scale: freeScale,
        rhythm: freeRhythm,
        instrument: freeInstrument,
        chords: freeChords.slice(),
        page: freePage,
      };
      sess.activeSlotId = freeSongId;
    };
    const markSlotEdited = () => {
      syncCurrentToDraft();
      const liveCanon = liveSongCanonical(currentState().priebeh, freeSongId);
      const draftCanon = canonicalSong(freeDrafts[freeSongId]);
      const hasQueueForSlot = Boolean(writeQueue && writeQueue.entries().some((e) => e?.meta?.slotId === freeSongId));
      if (draftCanon !== liveCanon || hasQueueForSlot) {
        dirtySlots.add(freeSongId);
      } else {
        dirtySlots.delete(freeSongId);
      }
      if (sess.staleNotice && sess.staleNotice.slotId === freeSongId && draftCanon === liveCanon) {
        sess.staleNotice = null;
      }
    };
    const snapshotFreeSong = (activate = false, overrideId = null) => {
      const payload = {
        id: overrideId || freeSongId,
        steps: freeDraft.slice(),
        bpm: freeBpm,
        instrument: freeInstrument,
        scale: freeScale,
        rhythm: freeRhythm,
        chords: freeChords.slice(),
        length: freeDraft.length,
        ...(activate ? { activate: true } : {}),
      };
      return typeof MestoZapis !== "undefined" ? MestoZapis.deepFreeze(payload) : payload;
    };
    const freezeObj = (obj) => (typeof MestoZapis !== "undefined" ? MestoZapis.deepFreeze(obj) : JSON.parse(JSON.stringify(obj)));

    let freeSongId = startSong.id;
    let freeDraft = startSong.steps.slice();
    let freeBpm = startSong.bpm;
    let freeScale = startSong.scale || "pentatonic";
    let freeRhythm = startSong.rhythm || "none";
    let freeInstrument = startSong.instrument || "bell";
    let freeChords = Array.isArray(startSong.chords) ? startSong.chords.slice() : ["none"];
    let freePage = Number.isInteger(startSong.page) ? startSong.page : 0;
    syncCurrentToDraft();
    let freeMsg = "";
    let freeMsgKind = "";

    let levelUpNotice = 0;
    let challengeSeed = musicInit.challengesDone;
    let challenge = MusicRules.makeChallenge(challengeSeed, musicInit.level);
    let challengeFeedback = null;
    let challengeSolved = false;
    let challengeBusy = false;
    let guidedCopyPicker = false;
    let bakeryMsg = "";
    let squareMsg = "";
    let concertMsg = "";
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

    function loadFreeSong(song) {
      if (!song) return;
      freeSongId = song.id;
      freeDraft = song.steps.slice();
      freeBpm = song.bpm;
      freeScale = song.scale || "pentatonic";
      freeRhythm = song.rhythm || "none";
      freeInstrument = song.instrument || "bell";
      freeChords = Array.isArray(song.chords) ? song.chords.slice() : ["none"];
      freePage = Number.isInteger(song.page) ? song.page : 0;
    }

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
      for (const n of box.querySelectorAll(`[data-rhythm-beat="${col}"]`)) n.classList.add("playhead");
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

    function playSequence(steps, bpm, kind = "preview", opts = null) {
      const cfg = typeof opts === "function" ? { onStep: opts } : (opts || {});
      const inst = cfg.instrument || "bell";
      const scaleId = cfg.scale || "pentatonic";
      const rhythmId = cfg.rhythm || "none";
      const chordsArr = Array.isArray(cfg.chords) ? cfg.chords : [];
      if (playingKind === kind && kind === "free") {
        stopPlayback(true);
        return;
      }
      stopPlayback(true);
      playingKind = kind;
      const clampedBpm = MusicRules.clampBpm(bpm);
      const stepMs = Math.round(60000 / clampedBpm);
      const stepSec = stepMs / 1000;
      if (kind === "free") {
        for (const btn of box.querySelectorAll("[data-play-free]")) btn.textContent = "■ " + t.stop;
      }
      steps.forEach((nIdx, i) => {
        const tid = setTimeout(() => {
          if (!box.open || playingKind !== kind) return;
          activeCol = i;
          const targetPage = Math.floor(i / MusicRules.PAGE_STEPS);
          if (isStudio && freeDraft.length > 8 && targetPage !== freePage) {
            freePage = targetPage;
            render();
          } else if (!isStudio && tab === "guided" && guidedLength > 8 && targetPage !== guidedPage) {
            guidedPage = targetPage;
            render();
          }
          applyPlayheadDom(i);
          const barIdx = Math.floor(i / MusicRules.PAGE_STEPS);
          const barChord = chordsArr[barIdx];
          if (barChord && barChord !== "none") {
            if (i % 8 === 0) {
              playChord(barChord, scaleId, { duration: Math.max(0.85, stepSec * 3.4), gain: 0.055, bassOnly: false });
            } else if (i % 8 === 4) {
              playChord(barChord, scaleId, { duration: Math.max(0.6, stepSec * 2.2), gain: 0.04, bassOnly: true });
            }
          }
          if (nIdx >= 0) {
            playInstrumentNote(MusicRules.noteFreq(nIdx, scaleId), {
              instrument: inst,
              duration: Math.max(0.32, stepSec * 1.1),
              gain: 0.14,
            });
            ringBell();
          }
          if (rhythmId && rhythmId !== "none") {
            const hit = MusicRules.rhythmAt(rhythmId, i);
            if (hit > 0) playRhythmHit(hit, { gain: 0.055 });
          }
          cfg.onStep?.(i, nIdx);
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
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      return MusicRules.guidedVariation(templateId, guidedParts, guidedTempoIdx, {
        level: ms.level,
        length: guidedLength,
        scale: guidedScale,
        rhythm: guidedRhythm,
        chords: guidedChords,
        instrument: guidedInstrument,
      });
    }

    function resetGuided(newTemplateId, nextParts = [0, 0, 0, 0], nextTempoIdx = 0) {
      stopPlayback(true);
      templateId = newTemplateId;
      guidedParts = nextParts.slice();
      guidedTempoIdx = nextTempoIdx;
      guidedPage = 0;
      guidedDraft = new Array(guidedLength).fill(-1);
      guidedRests = new Array(guidedLength).fill(false);
      guidedMsg = "";
      guidedCopyMsg = "";
      guidedCopyPicker = false;
      guidedSelfSteps = 0;
      guidedDemoUsed = false;
    }

    function currentState() {
      return deps.read?.() || initial;
    }

    function savePriebeh(mutator) {
      return deps.write((st) => {
        const res = mutator(st);
        return res === false ? null : st.priebeh;
      }, { ownerProfileId });
    }

    function dropStaleForSlot(slotId) {
      if (!writeQueue || !slotId) return;
      for (const entry of writeQueue.entries()) {
        if (entry?.meta?.slotId === slotId) writeQueue.remove(entry.key);
      }
      if (sess.conflictState?.slotId === slotId) sess.conflictState = null;
    }

    function clearSuperseded(supersedesKeys, supersedesPrefixes) {
      if (!writeQueue) return;
      if (Array.isArray(supersedesKeys)) {
        for (const sk of supersedesKeys) writeQueue.remove(sk);
      }
      if (Array.isArray(supersedesPrefixes)) {
        for (const entry of writeQueue.entries()) {
          if (supersedesPrefixes.some((p) => entry.key.startsWith(p))) {
            writeQueue.remove(entry.key);
          }
        }
      }
    }

    function recordConflict(entry, detail) {
      const freshState = detail?.stav || currentState();
      const slotId = entry?.meta?.slotId || null;
      const snap = entry?.meta?.snap || null;
      const isStory = entry?.key === "story:dievca";
      const liveSong = slotId ? liveSongFor(freshState?.priebeh, slotId) : null;
      const liveStory = isStory && typeof MusicRules !== "undefined" ? MusicRules.readStoryMelody(freshState?.priebeh) : null;
      const freeSlotId = slotId ? findFreeUnlockedSlot(freshState?.priebeh, slotId) : null;
      sess.conflictState = {
        key: entry?.key || "",
        slotId,
        isStory,
        actionKind: entry?.meta?.actionKind || "save",
        snap,
        snapSummary: entry?.meta?.snapSummary || "",
        liveSong,
        liveStory,
        freeSlotId,
      };
      setLastError("conflict");
      freeMsg = "";
      freeMsgKind = "";
    }

    async function persistQueued({ key, label, slotId = null, meta = null, supersedesKeys = null, supersedesPrefixes = null, apply, onSuccess }) {
      if (saving) return false;
      saving = true;
      const safeKey = key || "music:op";
      const safeLabel = label || "";
      const fullMeta = slotId ? { ...(meta || {}), slotId } : (meta ? { ...meta } : null);
      let wr;
      try {
        wr = await MestoZapis.runStrictWrite(
          deps.write,
          (st) => {
            const res = apply(st);
            if (res === "konflikt") return "konflikt";
            return res === false || res === null ? null : st.priebeh;
          },
          ownerProfileId
        );
      } finally {
        saving = false;
      }
      if (wr.reason === "conflict") {
        const entryObj = {
          key: safeKey,
          label: safeLabel,
          ownerProfileId,
          meta: fullMeta,
          apply,
          onSuccess,
        };
        writeQueue?.set(entryObj);
        recordConflict(entryObj, wr.detail);
        sess.activeHooks?.renderStatus();
        sess.activeHooks?.render();
        return false;
      }
      if (wr.ok) {
        writeQueue?.remove(safeKey);
        dropStaleForSlot(slotId);
        clearSuperseded(supersedesKeys, supersedesPrefixes);
        if (sess.conflictState?.key === safeKey) sess.conflictState = null;
        if (!writeQueue || writeQueue.size() === 0) setLastError("");
        onSuccess?.();
        return true;
      }
      if (wr.reason === "noop") {
        writeQueue?.remove(safeKey);
        dropStaleForSlot(slotId);
        clearSuperseded(supersedesKeys, supersedesPrefixes);
        if (sess.conflictState?.key === safeKey) sess.conflictState = null;
        if (slotId) {
          const liveC = liveSongCanonical(currentState().priebeh, slotId);
          slotBases[slotId] = liveC;
          if (canonicalSong(freeDrafts[slotId]) === liveC) {
            dirtySlots.delete(slotId);
            if (sess.staleNotice?.slotId === slotId) sess.staleNotice = null;
          }
        } else if (safeKey === "story:dievca") {
          const liveP = currentState().priebeh;
          const liveStC = canonicalStory(MusicRules.readStoryMelody(liveP));
          sess.storyBase = liveStC;
          if (storyDraftCanon(sess.storyDraft, liveP) === liveStC) {
            sess.storyDirty = false;
            sess.storyStaleNotice = null;
          }
        }
        if (!writeQueue || writeQueue.size() === 0) setLastError("");
        sess.activeHooks?.render();
        return false;
      }
      if (wr.reason !== "profile_mismatch") {
        dropStaleForSlot(slotId);
        clearSuperseded(supersedesKeys, supersedesPrefixes);
      }
      writeQueue?.set({
        key: safeKey,
        label: safeLabel,
        ownerProfileId,
        meta: fullMeta,
        apply,
        onSuccess,
      });
      setLastError(wr.reason);
      freeMsg = "";
      freeMsgKind = "";
      sess.activeHooks?.render();
      return false;
    }

    function persistOrAlert(mutator, onSuccess, meta = {}) {
      return persistQueued({
        key: meta.key || "music:default",
        label: meta.label || "",
        apply: mutator,
        onSuccess,
      });
    }

    async function saveSongAction({ targetId = null, actionKind = "save", activate = true, overrideBase = undefined, isCopyFromConflict = false, conflictKeyToDrop = null } = {}) {
      const snap = snapshotFreeSong(activate, targetId);
      const savedSnapCanon = canonicalSong(snap);
      const expectedBase = overrideBase !== undefined
        ? overrideBase
        : (slotBases[snap.id] !== undefined ? slotBases[snap.id] : liveSongCanonical(currentState().priebeh, snap.id));
      const snapText = songSummary(snap);
      const key = actionKind === "town"
        ? "town:" + snap.id
        : (actionKind === "day"
          ? "town:day:" + snap.id
          : (actionKind === "night" ? "town:night:" + snap.id : "song:" + snap.id));
      const label = actionKind === "town"
        ? `${t.townMusicTarget} · ${slotLabel(snap.id)}`
        : (actionKind === "day"
          ? `${t.daySongTarget} · ${slotLabel(snap.id)}`
          : (actionKind === "night" ? `${t.nightSongTarget} · ${slotLabel(snap.id)}` : slotLabel(snap.id)));
      const msBefore = MusicRules.readState(currentState().priebeh);
      const keepPairSnap = Boolean(
        actionKind === "town" && msBefore.level >= 5 && msBefore.daySongId && msBefore.nightSongId &&
        snap.id !== msBefore.daySongId && snap.id !== msBefore.nightSongId
      );
      const dayKeepSnap = msBefore.daySongId;
      const nightKeepSnap = msBefore.nightSongId;

      const townSupersedes = actionKind === "save" ? {} : { supersedesKeys: ["town:restore"] };
      return persistQueued({
        key,
        label,
        slotId: snap.id,
        meta: { slotId: snap.id, snap, snapCanonical: savedSnapCanon, snapSummary: snapText, actionKind },
        ...townSupersedes,
        apply: (st) => {
          const explicitIdx = MusicRules.SONG_SLOTS.indexOf(snap.id);
          if (explicitIdx < 0 || explicitIdx >= MusicRules.maxSongs(MusicRules.readState(st.priebeh).level)) {
            return null;
          }
          const liveCanon = liveSongCanonical(st.priebeh, snap.id);
          if (expectedBase !== undefined && liveCanon !== expectedBase && liveCanon !== savedSnapCanon) {
            return "konflikt";
          }
          const saved = MusicRules.saveSong(st.priebeh, snap);
          if (!saved) return null;
          if (actionKind === "town") return MusicRules.setUseTown(st.priebeh, true) ? saved : null;
          if (actionKind === "day") return MusicRules.setTownSlot(st.priebeh, "day", snap.id) ? saved : null;
          if (actionKind === "night") return MusicRules.setTownSlot(st.priebeh, "night", snap.id) ? saved : null;
          return saved;
        },
        onSuccess: () => {
          const persistedCanon = liveSongCanonical(currentState().priebeh, snap.id) || savedSnapCanon;
          sess.bases[snap.id] = persistedCanon;
          if (conflictKeyToDrop) writeQueue?.remove(conflictKeyToDrop);
          if (isCopyFromConflict) {
            sess.conflictState = null;
          }
          deps.syncMusic?.();
          const curDraftCanon = canonicalSong(sess.drafts[snap.id]);
          if (curDraftCanon && curDraftCanon !== persistedCanon) {
            sess.dirtySlots.add(snap.id);
            sess.staleNotice = { slotId: snap.id, savedSummary: snapText };
            sess.activeHooks?.setFreeMsg("", "");
          } else {
            sess.dirtySlots.delete(snap.id);
            if (sess.staleNotice?.slotId === snap.id) sess.staleNotice = null;
            if (actionKind === "town") {
              if (keepPairSnap) {
                sess.activeHooks?.setFreeMsg(
                  t.townDayNightKeptMsg
                    .replace("{d}", slotLabel(dayKeepSnap))
                    .replace("{n}", slotLabel(nightKeepSnap)),
                  "dayNightKept"
                );
              } else {
                sess.activeHooks?.setFreeMsg(t.townActiveMsg, "town");
              }
            } else if (actionKind === "day") {
              sess.activeHooks?.setFreeMsg(t.dayNightSavedDay, "day");
            } else if (actionKind === "night") {
              sess.activeHooks?.setFreeMsg(t.dayNightSavedNight, "night");
            } else {
              sess.activeHooks?.setFreeMsg(t.savedMsg, "saved");
            }
          }
          sess.activeHooks?.renderStatus();
          sess.activeHooks?.render();
        },
      });
    }

    function renderConflictBanner() {
      const cs = sess.conflictState;
      if (!cs) return null;
      const cBox = el("div", null, "zapis-konflikt-box hudba-chyba-box");
      cBox.dataset.hudbaConflict = "1";
      cBox.setAttribute("role", "alert");
      cBox.append(el("strong", "⚠ " + t.conflictTitle));
      if (cs.isStory) {
        const liveN = cs.liveStory ? MusicRules.countNotes(cs.liveStory.steps, "pentatonic") : 0;
        cBox.append(el("p", t.storyConflictBody.replace("{live}", t.songStats.replace("{bpm}", String(cs.liveStory?.bpm || 112)).replace("{n}", String(liveN)))));
      } else {
        cBox.append(el("p", t.conflictBody
          .replace("{slot}", slotLabel(cs.slotId))
          .replace("{live}", songStatsText(cs.liveSong))
          .replace("{mine}", songStatsText(cs.snap))));
      }
      if (cs.copyError) {
        const errP = el("p", "⚠ " + (cs.copyError === "profile_mismatch" ? t.profileMismatchError : t.saveErrorBody), "hudba-chyba-detail");
        errP.dataset.hudbaCopyError = "1";
        cBox.append(errP);
      }
      const row = el("div", null, "hudba-akcie");
      if (!cs.isStory && cs.freeSlotId && cs.snap) {
        const copyBtn = el("button", t.conflictCopyBtn.replace("{copy}", slotLabel(cs.freeSlotId)), "stavba-akcia hlavne");
        copyBtn.type = "button";
        copyBtn.dataset.hudbaConflictCopy = "1";
        copyBtn.addEventListener("click", async () => {
          if (saving) return;
          cs.copyError = "";
          const freeId = cs.freeSlotId;
          const copySnap = freezeObj({ ...cs.snap, id: freeId, activate: false });
          const copyCanon = canonicalSong(copySnap);
          const origSlot = cs.slotId;
          const origKey = cs.key;
          const ok = await persistQueued({
            key: "song:" + freeId,
            label: slotLabel(freeId),
            slotId: freeId,
            meta: { slotId: freeId, snap: copySnap, snapCanonical: copyCanon, snapSummary: songSummary(copySnap), actionKind: "save" },
            apply: (st) => {
              const explicitIdx = MusicRules.SONG_SLOTS.indexOf(freeId);
              if (explicitIdx < 0 || explicitIdx >= MusicRules.maxSongs(MusicRules.readState(st.priebeh).level)) return null;
              const existingDest = liveSongFor(st.priebeh, freeId);
              if (existingDest && MusicRules.countNotes(existingDest.steps, existingDest.scale) >= 2 && liveSongCanonical(st.priebeh, freeId) !== copyCanon) {
                return "konflikt";
              }
              return MusicRules.saveSong(st.priebeh, copySnap);
            },
            onSuccess: () => {
              writeQueue?.remove(origKey);
              dropStaleForSlot(origSlot);
              sess.conflictState = null;
              const freshP = currentState().priebeh;
              sess.bases[origSlot] = liveSongCanonical(freshP, origSlot);
              sess.dirtySlots.delete(origSlot);
              delete sess.drafts[origSlot];
              sess.bases[freeId] = liveSongCanonical(freshP, freeId) || copyCanon;
              sess.dirtySlots.delete(freeId);
              if (sess.staleNotice?.slotId === origSlot) sess.staleNotice = null;
              const loadedCopy = liveSongFor(freshP, freeId) || copySnap;
              sess.drafts[freeId] = {
                id: freeId,
                steps: loadedCopy.steps.slice(),
                bpm: loadedCopy.bpm,
                instrument: loadedCopy.instrument,
                scale: loadedCopy.scale || "pentatonic",
                rhythm: loadedCopy.rhythm || "none",
                chords: Array.isArray(loadedCopy.chords) ? loadedCopy.chords.slice() : ["none"],
                page: 0,
              };
              sess.activeSlotId = freeId;
              sess.activeHooks?.loadFreeSongAndSync?.(sess.drafts[freeId]);
              if (!writeQueue || writeQueue.size() === 0) setLastError("");
              deps.syncMusic?.();
              sess.activeHooks?.setFreeMsg(
                t.conflictCopiedMsg
                  .replace("{copy}", slotLabel(freeId))
                  .replace("{slot}", slotLabel(origSlot)),
                "saved"
              );
              sess.activeHooks?.renderStatus();
              sess.activeHooks?.render();
            },
          });
          if (!ok && sess.conflictState === cs && lastErrorReason && lastErrorReason !== "conflict") {
            writeQueue?.remove("song:" + freeId);
            cs.copyError = lastErrorReason;
            sess.activeHooks?.render();
          }
        });
        row.append(copyBtn);
      }
      const keepBtn = el("button", t.conflictKeepBtn, "stavba-akcia" + (cs.freeSlotId ? "" : " hlavne"));
      keepBtn.type = "button";
      keepBtn.dataset.hudbaConflictKeep = "1";
      keepBtn.addEventListener("click", () => {
        if (saving) return;
        writeQueue?.remove(cs.key);
        if (cs.isStory) {
          const freshStory = MusicRules.readStoryMelody(currentState().priebeh);
          sess.storyBase = canonicalStory(freshStory);
          sess.storyDraft = freshStory ? freshStory.steps.slice() : [0, 2, 4, -1, -1, -1, -1, -1];
          storyDraft = sess.storyDraft;
          sess.storyDirty = false;
          sess.storyStaleNotice = null;
          storyMsg = t.conflictKeptMsg.replace("{slot}", t.storyTarget);
        } else if (cs.slotId) {
          dropStaleForSlot(cs.slotId);
          const freshSong = liveSongFor(currentState().priebeh, cs.slotId) || MusicRules.slotPreview(currentState().priebeh, cs.slotId);
          slotBases[cs.slotId] = liveSongCanonical(currentState().priebeh, cs.slotId);
          dirtySlots.delete(cs.slotId);
          if (sess.staleNotice?.slotId === cs.slotId) sess.staleNotice = null;
          if (freshSong) {
            freeDrafts[cs.slotId] = { ...freshSong, steps: freshSong.steps.slice(), chords: (freshSong.chords || ["none"]).slice() };
            if (isStudio && freeSongId === cs.slotId) loadFreeSong(freeDrafts[cs.slotId]);
          }
          const keptLabel = freshSong ? `${slotLabel(cs.slotId)} (${songStatsText(freshSong)})` : slotLabel(cs.slotId);
          freeMsg = t.conflictKeptMsg.replace("{slot}", keptLabel);
          freeMsgKind = "saved";
        }
        sess.conflictState = null;
        if (!writeQueue || writeQueue.size() === 0) setLastError("");
        renderStatus();
        render();
      });
      const owBtn = el("button", t.conflictOverwriteBtn, "stavba-akcia");
      owBtn.type = "button";
      owBtn.dataset.hudbaConflictOverwrite = "1";
      owBtn.addEventListener("click", async () => {
        if (saving) return;
        cs.copyError = "";
        if (cs.isStory && cs.snap) {
          const storySnap = cs.snap;
          const storySnapCanon = canonicalStory(storySnap);
          const liveBase = canonicalStory(cs.liveStory);
          const ok = await persistQueued({
            key: "story:dievca",
            label: t.storyTarget,
            meta: { snap: storySnap, snapCanonical: storySnapCanon },
            apply: (st) => {
              const liveCanon = canonicalStory(MusicRules.readStoryMelody(st.priebeh));
              if (liveCanon !== liveBase && liveCanon !== storySnapCanon) return "konflikt";
              return MusicRules.saveStoryMelody(st.priebeh, storySnap);
            },
            onSuccess: () => {
              const liveP = currentState().priebeh;
              const persistedCanon = canonicalStory(MusicRules.readStoryMelody(liveP)) || storySnapCanon;
              sess.storyBase = persistedCanon;
              sess.conflictState = null;
              if (storyDraftCanon(sess.storyDraft, liveP) !== persistedCanon) {
                sess.storyDirty = true;
                sess.storyStaleNotice = true;
                sess.activeHooks?.setStoryMsg("");
              } else {
                sess.storyDirty = false;
                sess.storyStaleNotice = null;
                sess.activeHooks?.setStoryMsg(t.storySavedMsg);
              }
              sess.activeHooks?.renderStatus();
              sess.activeHooks?.render();
            },
          });
          if (!ok && sess.conflictState === cs && lastErrorReason && lastErrorReason !== "conflict") {
            cs.copyError = lastErrorReason;
            sess.activeHooks?.render();
          }
        } else if (cs.slotId && cs.snap) {
          const liveBase = canonicalSong(cs.liveSong);
          const origSnap = cs.snap;
          const origCanon = canonicalSong(origSnap);
          const act = cs.actionKind || "save";
          const owSummary = songSummary(origSnap);
          const ok = await persistQueued({
            key: cs.key,
            label: slotLabel(cs.slotId),
            slotId: cs.slotId,
            meta: { slotId: cs.slotId, snap: origSnap, snapCanonical: origCanon, snapSummary: owSummary, actionKind: act },
            apply: (st) => {
              const explicitIdx = MusicRules.SONG_SLOTS.indexOf(cs.slotId);
              if (explicitIdx < 0 || explicitIdx >= MusicRules.maxSongs(MusicRules.readState(st.priebeh).level)) return null;
              const liveCanon = liveSongCanonical(st.priebeh, cs.slotId);
              if (liveCanon !== liveBase && liveCanon !== origCanon) return "konflikt";
              const saved = MusicRules.saveSong(st.priebeh, origSnap);
              if (!saved) return null;
              if (act === "town") return MusicRules.setUseTown(st.priebeh, true) ? saved : null;
              if (act === "day") return MusicRules.setTownSlot(st.priebeh, "day", cs.slotId) ? saved : null;
              if (act === "night") return MusicRules.setTownSlot(st.priebeh, "night", cs.slotId) ? saved : null;
              return saved;
            },
            onSuccess: () => {
              const persistedCanon = liveSongCanonical(currentState().priebeh, cs.slotId) || origCanon;
              sess.bases[cs.slotId] = persistedCanon;
              sess.conflictState = null;
              deps.syncMusic?.();
              const curDraftCanon = canonicalSong(sess.drafts[cs.slotId]);
              if (curDraftCanon && curDraftCanon !== persistedCanon) {
                sess.dirtySlots.add(cs.slotId);
                sess.staleNotice = { slotId: cs.slotId, savedSummary: owSummary };
                sess.activeHooks?.setFreeMsg("", "");
              } else {
                sess.dirtySlots.delete(cs.slotId);
                if (sess.staleNotice?.slotId === cs.slotId) sess.staleNotice = null;
                const okMsg = act === "town" ? t.townActiveMsg
                  : (act === "day" ? t.dayNightSavedDay
                    : (act === "night" ? t.dayNightSavedNight : t.savedMsg));
                sess.activeHooks?.setFreeMsg(okMsg, act === "save" ? "saved" : act);
              }
              sess.activeHooks?.renderStatus();
              sess.activeHooks?.render();
            },
          });
          if (!ok && sess.conflictState === cs && lastErrorReason && lastErrorReason !== "conflict") {
            cs.copyError = lastErrorReason;
            sess.activeHooks?.render();
          }
        }
      });
      row.append(keepBtn, owBtn);
      cBox.append(row);
      return cBox;
    }

    function renderStaleNotice() {
      const sn = sess.staleNotice;
      if (!sn || !isStudio || sn.slotId !== freeSongId) return null;
      const curSummary = songSummary(snapshotFreeSong(false));
      const boxEl = el("div", null, "zapis-stary-oznam");
      boxEl.dataset.savedOlderNotice = "1";
      boxEl.setAttribute("role", "status");
      boxEl.append(el("p", t.savedOlderMsg.replace("{saved}", sn.savedSummary).replace("{current}", curSummary)));
      const saveNow = el("button", t.saveCurrentBtn.replace("{current}", curSummary), "stavba-akcia hlavne");
      saveNow.type = "button";
      saveNow.dataset.saveCurrentDraft = "1";
      saveNow.addEventListener("click", async () => {
        await saveSongAction({ actionKind: "save", activate: true });
      });
      boxEl.append(saveNow);
      return boxEl;
    }

    function renderSaveErrorBanner() {
      if (sess.conflictState) return renderConflictBanner();
      if (!writeQueue || writeQueue.size() === 0) return null;
      const errBox = el("div", null, "hudba-chyba-box");
      errBox.dataset.hudbaSaveError = "1";
      errBox.setAttribute("role", "alert");
      const targets = writeQueue.labels().join(", ");
      const titleText = targets ? t.saveErrorTarget.replace("{target}", targets) : t.saveErrorTitle;
      const bodyText = lastErrorReason === "profile_mismatch" ? t.profileMismatchError : t.saveErrorBody;
      errBox.append(
        el("strong", "⚠ " + titleText),
        el("p", bodyText)
      );
      const actRow = el("div", null, "hudba-akcie");
      const retryBtn = el("button", t.retrySaveBtn, "stavba-akcia hlavne");
      retryBtn.type = "button";
      retryBtn.dataset.hudbaRetrySave = "1";
      retryBtn.addEventListener("click", async () => {
        if (saving || retryBtn.disabled) return;
        saving = true;
        retryBtn.disabled = true;
        let res;
        try {
          res = await writeQueue.flush(deps.write, { atomic: false });
        } finally {
          saving = false;
        }
        if (Array.isArray(res.noopKeys) && res.noopKeys.length > 0) {
          const freshP = currentState().priebeh;
          for (const nk of res.noopKeys) {
            if (nk === "story:dievca") {
              const liveStC = canonicalStory(MusicRules.readStoryMelody(freshP));
              sess.storyBase = liveStC;
              if (storyDraftCanon(sess.storyDraft, freshP) === liveStC) {
                sess.storyDirty = false;
                sess.storyStaleNotice = null;
              }
            } else if (nk.startsWith("song:") || nk.startsWith("town:")) {
              const sid = nk.split(":").pop();
              if (MusicRules.SONG_SLOTS.includes(sid)) {
                const liveC = liveSongCanonical(freshP, sid);
                sess.bases[sid] = liveC;
                if (canonicalSong(sess.drafts[sid]) === liveC) {
                  sess.dirtySlots.delete(sid);
                  if (sess.staleNotice?.slotId === sid) sess.staleNotice = null;
                }
              }
            }
          }
        }
        if (res.reason === "conflict") {
          recordConflict(res.conflictEntry, res.conflictDetail);
        } else {
          setLastError(res.ok ? "" : res.reason);
        }
        if (!box.open) return;
        renderStatus();
        render();
      });
      const cancelBtn = el("button", t.cancelRetryBtn, "stavba-akcia");
      cancelBtn.type = "button";
      cancelBtn.dataset.hudbaCancelRetry = "1";
      cancelBtn.addEventListener("click", () => {
        if (saving || retryBtn.disabled) return;
        writeQueue.clear();
        sess.conflictState = null;
        setLastError("");
        renderStatus();
        render();
      });
      actRow.append(retryBtn, cancelBtn);
      errBox.append(actRow);
      return errBox;
    }

    async function completeWithLevelCheck(mutator, onSuccess, meta = {}) {
      const beforeLv = MusicRules.readState(currentState().priebeh).level;
      let afterLv = beforeLv;
      const ok = await persistQueued({
        key: meta.key || "music:complete",
        label: meta.label || "",
        apply: (st) => {
          const prev = MusicRules.readState(st.priebeh).level;
          const res = mutator(st);
          if (res === false) return false;
          afterLv = MusicRules.readState(st.priebeh).level;
          return true;
        },
        onSuccess: () => {
          if (afterLv > beforeLv) levelUpNotice = afterLv;
          onSuccess?.({ beforeLv, afterLv });
        },
      });
      return { ok, beforeLv, afterLv };
    }

    function renderLevelUpBanner() {
      if (!levelUpNotice || levelUpNotice < 2) return null;
      const wrap = el("div", null, "hudba-levelup");
      wrap.dataset.levelUp = String(levelUpNotice);
      wrap.setAttribute("role", "status");
      const msg = levelUpNotice >= 5 ? t.levelUpL5
        : (levelUpNotice === 4 ? t.levelUpL4
          : (levelUpNotice === 3 ? t.levelUpL3 : t.levelUpL2));
      wrap.append(
        el("strong", "★ " + t.levelUpTitle.replace("{l}", String(levelUpNotice))),
        el("p", msg)
      );
      return wrap;
    }

    function renderStatus() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const info = MusicRules.nextLevelInfo(s.priebeh);
      const tower = hasBellTower(s);
      h2.textContent = isStudio ? t.studioTitle : (tower ? t.titleTower : t.titleEarly);
      box.setAttribute("aria-label", h2.textContent);
      const b1 = el("span", `🎵 ${t.musicChip.replace("{l}", String(ms.level))}`, "hudba-odznak");
      b1.dataset.musicLevel = String(ms.level);
      const b3 = el("span", ms.useTown ? `♪ ${t.statusCustom}` : `♪ ${t.statusDefault}`, "hudba-odznak" + (ms.useTown ? " aktivny" : ""));
      if (isStudio) {
        statusBar.replaceChildren(b1, b3);
      } else {
        const nextText = info.nextLevel === 2
          ? t.nextL2.replace("{p}", String(info.progress))
          : (info.nextLevel === 3
            ? t.nextL3.replace("{p}", String(info.progress)).replace("{m}", String(info.moods))
            : (info.nextLevel === 4
              ? t.nextL4.replace("{p}", String(info.progress)).replace("{m}", String(info.moods))
              : (info.nextLevel === 5
                ? t.nextL5.replace("{p}", String(info.progress)).replace("{m}", String(info.moods))
                : t.maxLevelBadge)));
        const bl = el("span", nextText, "hudba-odznak hudba-odznak-pokrok");
        statusBar.replaceChildren(b1, bl);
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
          levelUpNotice = 0;
          tab = key;
          render();
        });
        return b;
      });
      nav.replaceChildren(...nodes);
    }

    function renderMeasureTabs(length, page, onSelect) {
      if (length !== 16 && length !== 32) return null;
      const row = el("div", null, length === 32 ? "hudba-takty hudba-takty-4" : "hudba-takty");
      const items = length === 32
        ? [[0, t.measureA1], [1, t.measureA2], [2, t.measureB1], [3, t.measureB2]]
        : [[0, t.measure1], [1, t.measure2]];
      items.forEach(([pg, label]) => {
        const b = el("button", label, "kronika-filter hudba-takt-btn");
        b.type = "button";
        b.dataset.measurePage = String(pg);
        b.setAttribute("aria-pressed", String(page === pg));
        b.addEventListener("click", () => onSelect(pg));
        row.append(b);
      });
      return row;
    }

    function buildGrid({ steps, rests, mode, guideInfo, scale = "pentatonic", rhythm = "none", page = 0 }) {
      const startCol = page * MusicRules.PAGE_STEPS;
      const endCol = Math.min(steps.length, startCol + MusicRules.PAGE_STEPS);
      const wrap = el("div", null, "hudba-mriezka-obal");
      const grid = el("div", null, "hudba-mriezka");
      grid.dataset.hudbaGrid = mode;

      const corner = el("span", "", "hudba-roh");
      corner.setAttribute("aria-hidden", "true");
      grid.append(corner);
      for (let col = startCol; col < endCol; col++) {
        const labelText = rests?.[col] ? `${col + 1}·—` : String(col + 1);
        const colHead = el("span", labelText, "hudba-doba");
        colHead.dataset.beatLabel = String(col);
        if (guideInfo && !guideInfo.done && guideInfo.nextBeat === col) {
          colHead.classList.add("ciel");
        }
        if (activeCol === col) colHead.classList.add("hudba-doba-aktivna");
        grid.append(colHead);
      }

      const rows = scaleRowsTopDown(scale);
      for (const noteIdx of rows) {
        const noteLabel = MusicRules.noteLabel(noteIdx, scale, code);
        const noteFreq = MusicRules.noteFreq(noteIdx, scale);
        const rowLbl = el("span", noteLabel, `hudba-riadok-nota hudba-nota-${noteIdx}`);
        rowLbl.setAttribute("aria-hidden", "true");
        grid.append(rowLbl);
        for (let col = startCol; col < endCol; col++) {
          const active = steps[col] === noteIdx;
          const isTarget = Boolean(guideInfo && !guideInfo.done && !guideInfo.isRest && guideInfo.nextBeat === col && guideInfo.expectedNote === noteIdx);
          const cell = el("button", active ? noteLabel : (isTarget ? "●" : ""), `hudba-bunka hudba-nota-${noteIdx}`);
          cell.type = "button";
          cell.dataset.cell = `${col}:${noteIdx}`;
          cell.dataset.col = String(col);
          cell.setAttribute("aria-label", `${t.beatLabel.replace("{b}", String(col + 1))}, ${t.noteName.replace("{n}", noteLabel)}`);
          cell.setAttribute("aria-pressed", String(active));
          if (active) cell.classList.add("aktivna");
          if (isTarget) cell.dataset.guideTarget = "1";
          if (activeCol === col) cell.classList.add("playhead");

          cell.addEventListener("click", async () => {
            if (mode === "guided") {
              playInstrumentNote(noteFreq, { instrument: guidedInstrument, duration: 0.34, gain: 0.14 });
              ringBell();
              const av = activeVariation();
              const info = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps, av.scale);
              if (info.done) return;
              if (info.isRest) {
                guidedMsg = t.guideWrongRest.replace("{b}", String(info.nextBeat + 1));
                render();
                return;
              }
              if (col === info.nextBeat && noteIdx === info.expectedNote) {
                guidedDraft[col] = noteIdx;
                guidedRests[col] = false;
                guidedSelfSteps++;
                guidedMsg = "";
                const after = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps, av.scale);
                if (after.done) {
                  if (guidedSelfSteps >= 2 && !guidedDemoUsed) {
                    const avSnap = freezeObj({
                      id: av.id, steps: av.steps, bpm: av.bpm, scale: av.scale,
                      rhythm: av.rhythm, chords: av.chords,
                    });
                    await completeWithLevelCheck(
                      (st) => MusicRules.markGuidedComplete(st.priebeh, avSnap.id, false, avSnap),
                      undefined,
                      { key: "guided:" + avSnap.id, label: t.guidedTarget }
                    );
                  } else {
                    guidedDemoUsed = true;
                  }
                } else {
                  guidedPage = Math.floor(after.nextBeat / MusicRules.PAGE_STEPS);
                }
              } else {
                const expLbl = MusicRules.noteLabel(info.expectedNote, av.scale, code);
                guidedMsg = t.guideWrongNote
                  .replace("{b}", String(info.nextBeat + 1))
                  .replace("{n}", expLbl);
                guidedPage = Math.floor(info.nextBeat / MusicRules.PAGE_STEPS);
              }
              render();
            } else {
              const nextVal = steps[col] === noteIdx ? -1 : noteIdx;
              freeDraft[col] = nextVal;
              markSlotEdited();
              freeMsg = "";
              if (nextVal >= 0) {
                playInstrumentNote(noteFreq, { instrument: freeInstrument, duration: 0.34, gain: 0.14 });
                ringBell();
              }
              render();
            }
          });
          grid.append(cell);
        }
      }
      wrap.append(grid);

      if (rhythm && rhythm !== "none") {
        const rRow = el("div", null, "hudba-rytmus-pas");
        rRow.setAttribute("aria-label", `${t.rhythmLabel} ${t.rhythms[rhythm] || rhythm}`);
        rRow.append(el("span", "🥁", "hudba-rytmus-ikona"));
        for (let col = startCol; col < endCol; col++) {
          const hit = MusicRules.rhythmAt(rhythm, col);
          const sym = hit >= 2 ? "●" : (hit === 1 ? "·" : "—");
          const cell = el("span", sym, "hudba-rytmus-bunka" + (hit >= 2 ? " silna" : (hit === 1 ? " slaba" : "")));
          cell.dataset.rhythmBeat = String(col);
          if (activeCol === col) cell.classList.add("playhead");
          rRow.append(cell);
        }
        wrap.append(rRow);
      }
      return wrap;
    }

    function renderGuided() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const tower = hasBellTower(s);
      if (ms.level < 2) {
        guidedLength = 8;
        guidedRhythm = "none";
        guidedInstrument = "bell";
      }
      if (ms.level < 3) guidedScale = "pentatonic";
      if (guidedDraft.length !== guidedLength) {
        guidedDraft = new Array(guidedLength).fill(-1);
        guidedRests = new Array(guidedLength).fill(false);
        guidedPage = 0;
      }

      const tpl = MusicRules.guidedTemplate(templateId);
      const av = activeVariation();
      const [tplName, tplDesc] = t.templates[tpl.id];
      const info = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps, av.scale);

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
      const progressChip = el("span", t.stepProgress.replace("{c}", String(info.completed)).replace("/8", `/${info.total}`), "hudba-chip");
      metaRow.append(
        el("strong", tplName),
        el("span", `${t.tempoNames[tpl.tempoId]} · ${av.bpm} BPM`, "hudba-chip"),
        varBadge,
        progressChip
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
          for (let b = pi * 2; b < guidedDraft.length; b++) {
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

      const nodes = [];
      const errBanner = renderSaveErrorBanner();
      if (errBanner) nodes.push(errBanner);
      const lvUp = renderLevelUpBanner();
      if (lvUp) nodes.push(lvUp);
      const compactHead = el("div", null, "hudba-meta-riadok");
      compactHead.append(
        el("strong", tplName),
        progressChip
      );
      nodes.push(picker, compactHead);

      if (!info.done) {
        const expLbl = info.isRest ? "" : MusicRules.noteLabel(info.expectedNote, av.scale, code);
        const hintText = info.isRest
          ? t.guideRestHint.replace("{b}", String(info.nextBeat + 1))
          : t.guideNoteHint
            .replace("{b}", String(info.nextBeat + 1))
            .replace("{n}", expLbl);
        const hintDisplay = guidedMsg || hintText;
        const hintEl = el("p", hintDisplay, "hudba-asistent");
        hintEl.dataset.guideHint = "1";
        hintEl.setAttribute("aria-live", "polite");
        nodes.push(typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
          ? MestoHlas.attachExplanation(hintEl, hintDisplay, code, code)
          : hintEl);
      }

      const measureBar = renderMeasureTabs(guidedLength, guidedPage, (pg) => {
        guidedPage = pg;
        render();
      });
      if (measureBar) nodes.push(measureBar);

      nodes.push(buildGrid({
        steps: guidedDraft,
        rests: guidedRests,
        mode: "guided",
        guideInfo: info,
        scale: av.scale,
        rhythm: guidedRhythm,
        page: guidedPage,
      }));

      const moreDet = el("details", null, "hudba-viac-volieb");
      moreDet.dataset.guideMore = "1";
      moreDet.open = guidedMoreOpen;
      moreDet.addEventListener("toggle", () => { guidedMoreOpen = moreDet.open; });
      const moreSum = el("summary", null);
      moreSum.dataset.guideMoreToggle = "1";
      moreSum.append(el("span", t.guideMoreSummary));
      const moreMeta = el("div", null, "hudba-meta-riadok");
      moreMeta.append(el("span", `${t.tempoNames[tpl.tempoId]} · ${av.bpm} BPM`, "hudba-chip"), varBadge);
      const moreInner = el("div", null, "hudba-viac-obsah");
      moreInner.append(
        moreMeta,
        el("p", t.guidedIntro, "kronika-uvod"),
        typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
          ? MestoHlas.attachExplanation(descEl, tplDesc, code, code)
          : descEl,
        el("p", t.partsIntro, "hudba-casti-popis"),
        partsRow
      );
      moreDet.append(moreSum, moreInner);

      const postGridNodes = [];
      if (ms.level >= 2) {
        const extraOpts = el("div", null, "hudba-l23-volby");
        const lenRow = el("div", null, "hudba-volby-riadok");
        lenRow.append(el("span", t.lengthLabel, "dom-sekcia-nadpis"));
        for (const len of MusicRules.unlockedLengths(ms.level)) {
          const lbl = len === 32 ? t.len32 : (len === 16 ? t.len16 : t.len8);
          const lb = el("button", lbl, "kronika-filter");
          lb.type = "button";
          lb.dataset.guideLength = String(len);
          lb.setAttribute("aria-pressed", String(guidedLength === len));
          lb.addEventListener("click", () => {
            if (guidedLength === len) return;
            guidedLength = len;
            const nb = Math.max(1, Math.floor(len / MusicRules.PAGE_STEPS));
            const nextC = [];
            for (let i = 0; i < nb; i++) nextC.push(guidedChords[i % Math.max(1, guidedChords.length)] || "none");
            guidedChords = nextC;
            resetGuided(tpl.id, guidedParts, guidedTempoIdx);
            render();
          });
          lenRow.append(lb);
        }
        const rhyRow = el("div", null, "hudba-volby-riadok");
        rhyRow.append(el("span", t.rhythmLabel, "dom-sekcia-nadpis"));
        for (const r of MusicRules.RHYTHMS) {
          const rb = el("button", t.rhythms[r.id], "kronika-filter");
          rb.type = "button";
          rb.dataset.guideRhythm = r.id;
          rb.setAttribute("aria-pressed", String(guidedRhythm === r.id));
          rb.addEventListener("click", () => {
            guidedRhythm = r.id;
            render();
          });
          rhyRow.append(rb);
        }
        const instRow = el("div", null, "hudba-volby-riadok");
        for (const instId of MusicRules.unlockedInstruments(ms.level)) {
          const ib = el("button", `${INST_ICONS[instId]} ${t.instruments[instId]}`, "kronika-filter");
          ib.type = "button";
          ib.dataset.guideInstrument = instId;
          ib.setAttribute("aria-pressed", String(guidedInstrument === instId));
          ib.addEventListener("click", () => {
            guidedInstrument = instId;
            renderStatus();
            render();
          });
          instRow.append(ib);
        }
        extraOpts.append(lenRow, rhyRow, instRow);
        if (ms.level >= 3) {
          const scRow = el("div", null, "hudba-volby-riadok");
          scRow.append(el("span", t.scaleLabel, "dom-sekcia-nadpis"));
          for (const sc of MusicRules.SCALES) {
            const sb = el("button", t.scales[sc.id], "kronika-filter");
            sb.type = "button";
            sb.dataset.guideScale = sc.id;
            sb.setAttribute("aria-pressed", String(guidedScale === sc.id));
            sb.addEventListener("click", () => {
              if (guidedScale === sc.id) return;
              guidedScale = sc.id;
              resetGuided(tpl.id, guidedParts, guidedTempoIdx);
              render();
            });
            scRow.append(sb);
          }
          extraOpts.append(scRow);
        }
        const gChords = renderChordControls(
          guidedChords,
          guidedPage,
          guidedScale,
          ms.level,
          (barIdx, cid) => {
            guidedChords[barIdx] = cid;
            render();
          },
          (pattern) => {
            const nb = Math.max(1, Math.floor(guidedLength / MusicRules.PAGE_STEPS));
            guidedChords = [];
            for (let i = 0; i < nb; i++) guidedChords.push(pattern[i % pattern.length]);
            render();
          }
        );
        if (gChords) extraOpts.append(gChords);
        postGridNodes.push(extraOpts);
      }

      if (!info.done && info.isRest) {
        const restBtn = el("button", t.guideRestBtn.replace("{b}", String(info.nextBeat + 1)), "stavba-akcia hlavne hudba-pauza-btn");
        restBtn.type = "button";
        restBtn.dataset.guideRest = "1";
        restBtn.addEventListener("click", async () => {
          guidedDraft[info.nextBeat] = -1;
          guidedRests[info.nextBeat] = true;
          guidedSelfSteps++;
          guidedMsg = "";
          const after = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps, av.scale);
          if (after.done) {
            if (guidedSelfSteps >= 2 && !guidedDemoUsed) {
              const avSnap = freezeObj({
                id: av.id, steps: av.steps, bpm: av.bpm, scale: av.scale,
                rhythm: av.rhythm, chords: av.chords,
              });
              await completeWithLevelCheck(
                (st) => MusicRules.markGuidedComplete(st.priebeh, avSnap.id, false, avSnap),
                undefined,
                { key: "guided:" + avSnap.id, label: t.guidedTarget }
              );
            } else {
              guidedDemoUsed = true;
            }
          } else {
            guidedPage = Math.floor(after.nextBeat / MusicRules.PAGE_STEPS);
          }
          render();
        });
        nodes.push(restBtn);
      }

      const actions = el("div", null, "hudba-akcie");
      const listenBtn = el("button", "♪ " + t.guideListen, "stavba-akcia kronika-kviz-btn");
      listenBtn.type = "button";
      listenBtn.dataset.playTemplate = "1";
      listenBtn.addEventListener("click", () => playSequence(av.steps, av.bpm, "template", {
        instrument: guidedInstrument, scale: av.scale, rhythm: guidedRhythm, chords: av.chords,
      }));

      const draftBtn = el("button", "▶ " + t.guidePlayDraft, "stavba-akcia kronika-kviz-btn");
      draftBtn.type = "button";
      draftBtn.dataset.playDraft = "1";
      draftBtn.addEventListener("click", () => playSequence(guidedDraft, av.bpm, "draft", {
        instrument: guidedInstrument, scale: av.scale, rhythm: guidedRhythm, chords: av.chords,
      }));
      actions.append(listenBtn, draftBtn);

      if (!info.done) {
        const stepBtn = el("button", "💡 " + t.guideStepBtn, "stavba-akcia kronika-kviz-btn");
        stepBtn.type = "button";
        stepBtn.dataset.guideStep = "1";
        stepBtn.addEventListener("click", async () => {
          const cur = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps, av.scale);
          if (cur.done) return;
          if (cur.isRest) {
            guidedDraft[cur.nextBeat] = -1;
            guidedRests[cur.nextBeat] = true;
          } else {
            guidedDraft[cur.nextBeat] = cur.expectedNote;
            playInstrumentNote(MusicRules.noteFreq(cur.expectedNote, av.scale), {
              instrument: guidedInstrument, duration: 0.34, gain: 0.14,
            });
            ringBell();
          }
          guidedMsg = "";
          const after = MusicRules.guidedNextBeat(guidedDraft, guidedRests, av.steps, av.scale);
          if (after.done) {
            if (guidedSelfSteps >= 2 && !guidedDemoUsed) {
              const avSnap = freezeObj({
                id: av.id, steps: av.steps, bpm: av.bpm, scale: av.scale,
                rhythm: av.rhythm, chords: av.chords,
              });
              await completeWithLevelCheck(
                (st) => MusicRules.markGuidedComplete(st.priebeh, avSnap.id, false, avSnap),
                undefined,
                { key: "guided:" + avSnap.id, label: t.guidedTarget }
              );
            } else {
              guidedDemoUsed = true;
            }
          } else {
            guidedPage = Math.floor(after.nextBeat / MusicRules.PAGE_STEPS);
          }
          render();
        });

        const fillBtn = el("button", t.guideFillBtn, "stavba-akcia kronika-kviz-btn");
        fillBtn.type = "button";
        fillBtn.dataset.guideFill = "1";
        fillBtn.addEventListener("click", () => {
          guidedDraft = av.steps.slice();
          guidedRests = av.steps.map((v) => v === -1);
          guidedMsg = "";
          guidedDemoUsed = true;
          playSequence(av.steps, av.bpm, "template", {
            instrument: guidedInstrument, scale: av.scale, rhythm: guidedRhythm, chords: av.chords,
          });
          render();
        });
        actions.append(stepBtn, fillBtn);
      }
      nodes.push(actions);

      const slotLabel = (sid) => {
        const idx = MusicRules.SONG_SLOTS.indexOf(sid);
        return idx >= 0 ? t.songSlot.replace("{n}", String(idx + 1)) : sid;
      };

      const saveGuidedToSlot = async (targetSlot) => {
        const guidedSnap = freezeObj({
          steps: av.steps.slice(),
          bpm: av.bpm,
          instrument: guidedInstrument,
          scale: av.scale,
          rhythm: guidedRhythm,
          chords: av.chords.slice(),
          length: av.steps.length,
        });
        const ok = await persistQueued({
          key: "copy:" + targetSlot,
          label: slotLabel(targetSlot),
          slotId: targetSlot,
          apply: (st) => MusicRules.copyToSlot(st.priebeh, targetSlot, guidedSnap),
          onSuccess: () => {
            const freshP = currentState().priebeh;
            const savedCopy = MusicRules.slotPreview(freshP, targetSlot);
            const liveC = liveSongCanonical(freshP, targetSlot);
            const stSess = studioSessionsByProfile.get(ownerProfileId || "__default__");
            if (stSess && !stSess.dirtySlots.has(targetSlot)) {
              stSess.bases[targetSlot] = liveC;
              delete stSess.drafts[targetSlot];
            }
            if (savedCopy) {
              freeDrafts[targetSlot] = {
                id: targetSlot,
                steps: savedCopy.steps.slice(),
                bpm: savedCopy.bpm,
                instrument: savedCopy.instrument,
                scale: savedCopy.scale,
                rhythm: savedCopy.rhythm,
                chords: Array.isArray(savedCopy.chords) ? savedCopy.chords.slice() : ["none"],
                length: savedCopy.steps.length,
              };
              if (!isStudio || targetSlot === freeSongId) {
                loadFreeSong(freeDrafts[targetSlot]);
              }
            }
            guidedCopyPicker = false;
            guidedCopyMsg = t.saveCopySaved.replace("{s}", slotLabel(targetSlot));
            deps.syncMusic?.();
            sess.activeHooks?.renderStatus();
            sess.activeHooks?.render();
          },
        });
        return ok;
      };

      if (info.done) {
        const win = el("div", null, "hudba-oslavena");
        if (guidedDemoUsed) {
          win.dataset.guideDemo = "1";
          win.append(
            el("strong", t.guideDemoTitle),
            el("p", t.guideDemoText)
          );
        } else {
          win.dataset.guideDone = "1";
          win.append(
            el("strong", t.guideDoneTitle.replace("{t}", tplName)),
            el("p", t.guideDoneText.replace("{bpm}", String(av.bpm)))
          );
        }
        const winBtns = el("div", null, "hudba-akcie");
        if (guidedDemoUsed) {
          const retrySelf = el("button", "↻ " + t.guideRetrySelfBtn, "stavba-akcia hlavne");
          retrySelf.type = "button";
          retrySelf.dataset.guideRetrySelf = "1";
          retrySelf.addEventListener("click", () => {
            resetGuided(tpl.id, guidedParts, guidedTempoIdx);
            render();
          });
          winBtns.append(retrySelf);
        }
        const nextVarBtn = el("button", "🎲 " + t.nextVariationBtn, "stavba-akcia kronika-kviz-btn");
        nextVarBtn.type = "button";
        nextVarBtn.dataset.guideNextVar = "1";
        nextVarBtn.addEventListener("click", () => {
          const nextIdx = MusicRules.nextVariationIndex(av.variantIndex);
          resetGuided(tpl.id, MusicRules.partsFromIndex(nextIdx), (guidedTempoIdx + 1) % tpl.bpms.length);
          render();
        });
        winBtns.append(nextVarBtn);

        const copyBtn = el("button", "💾 " + t.saveCopyBtn, "stavba-akcia kronika-kviz-btn");
        copyBtn.type = "button";
        copyBtn.dataset.saveGuidedCopy = "1";
        copyBtn.addEventListener("click", async () => {
          const freeSlot = MusicRules.findFreeSlot(currentState().priebeh);
          if (freeSlot) {
            await saveGuidedToSlot(freeSlot);
          } else {
            guidedCopyPicker = true;
            render();
          }
        });
        winBtns.append(copyBtn);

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
        if (guidedCopyPicker) {
          const pickBox = el("div", null, "hudba-kopia-volba");
          pickBox.dataset.guidedCopyPicker = "1";
          pickBox.append(el("p", t.saveCopyFullTitle));
          const pBtns = el("div", null, "hudba-akcie");
          const cap = MusicRules.maxSongs(ms.level);
          for (let i = 0; i < cap; i++) {
            const sid = MusicRules.SONG_SLOTS[i];
            const sb = el("button", slotLabel(sid), "stavba-akcia kronika-kviz-btn");
            sb.type = "button";
            sb.dataset.guidedCopySlot = sid;
            sb.addEventListener("click", () => saveGuidedToSlot(sid));
            pBtns.append(sb);
          }
          const cancelBtn = el("button", t.saveCopyCancel, "stavba-akcia");
          cancelBtn.type = "button";
          cancelBtn.dataset.guidedCopyCancel = "1";
          cancelBtn.addEventListener("click", () => {
            guidedCopyPicker = false;
            render();
          });
          pBtns.append(cancelBtn);
          pickBox.append(pBtns);
          win.append(pickBox);
        }
        if (guidedCopyMsg) {
          const cm = el("p", guidedCopyMsg, "dom-zviera-sprava");
          cm.dataset.guidedCopySaved = "1";
          win.append(cm);
        }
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
        schoolTown.append(el("h3", "🎼 " + t.townTitle));
        const stBtns = el("div", null, "hudba-akcie");
        const useSaved = el("button", "🎼 " + t.useTownBtn, "stavba-akcia hlavne");
        useSaved.type = "button";
        useSaved.dataset.useTown = "1";
        useSaved.setAttribute("aria-pressed", String(ms.useTown));
        useSaved.addEventListener("click", async () => {
          const curMs = MusicRules.readState(currentState().priebeh);
          if (!MusicRules.hasPlayableTownSong(curMs)) {
            schoolTownMsg = t.needTwoNotes;
            render();
            return;
          }
          await persistOrAlert(
            (st) => MusicRules.setUseTown(st.priebeh, true),
            () => {
              deps.syncMusic?.();
              schoolTownMsg = t.townActiveMsg;
              renderStatus();
              render();
            },
            { key: "town:use", label: t.townMusicTarget, supersedesPrefixes: ["town:"] }
          );
        });
        const restoreBtn = el("button", "🎵 " + t.restoreTownBtn, "stavba-akcia kronika-kviz-btn");
        restoreBtn.type = "button";
        restoreBtn.dataset.restoreMusic = "1";
        restoreBtn.setAttribute("aria-pressed", String(!ms.useTown));
        restoreBtn.addEventListener("click", async () => {
          await persistOrAlert(
            (st) => MusicRules.setUseTown(st.priebeh, false),
            () => {
              deps.syncMusic?.();
              schoolTownMsg = t.townRestoredMsg;
              renderStatus();
              render();
            },
            { key: "town:restore", label: t.townMusicTarget, supersedesPrefixes: ["town:"] }
          );
        });
        stBtns.append(useSaved, restoreBtn);
        schoolTown.append(stBtns);
        if (schoolTownMsg) schoolTown.append(el("p", schoolTownMsg, "dom-zviera-sprava"));
        nodes.push(schoolTown);
      }

      nodes.push(moreDet, ...postGridNodes);
      if (ms.level >= 2 && s.priebeh?.prvyDom == null && !(Array.isArray(s.priebeh?.veci) && s.priebeh.veci.includes("obyvacka-08"))) {
        const claimBtn = el("button", "🎹 " + t.claimHomePianoBtn, "stavba-akcia hlavne");
        claimBtn.type = "button";
        claimBtn.dataset.claimHomePiano = "1";
        claimBtn.addEventListener("click", async () => {
          await persistOrAlert(
            (st) => MusicRules.grantHomePianoIfEarned(st.priebeh),
            () => {
              claimPianoMsg = t.claimHomePianoDone;
              renderStatus();
              render();
            },
            { key: "home:piano", label: t.claimHomePianoBtn }
          );
        });
        nodes.push(claimBtn);
      }
      if (claimPianoMsg) nodes.push(el("p", claimPianoMsg, "dom-zviera-sprava"));
      if (s.nastavenia?.zvuk === false || s.nastavenia?.hudba === false) {
        nodes.push(el("p", t.soundOffNote, "kronika-poznamka"));
      }
      body.replaceChildren(...nodes);
    }

    function renderChordControls(chordsArr, page, scaleId, level, onChange, onPreset) {
      if (level < 4) return null;
      const barIdx = Math.min(chordsArr.length - 1, Math.max(0, page));
      const wrap = el("div", null, "hudba-akordy");
      const topRow = el("div", null, "hudba-volby-riadok");
      const curChord = chordsArr[barIdx] || "none";
      const badge = el("span", `${curChord === "none" ? t.chords.none : `${curChord} · ${MusicRules.chordNotesLabel(curChord, scaleId, code)}`}`, "hudba-akord-badge");
      topRow.append(el("span", t.chordLabel, "dom-sekcia-nadpis"), badge);
      const chordRow = el("div", null, "hudba-volby-riadok");
      for (const cid of MusicRules.CHORDS) {
        const cb = el("button", t.chords[cid], "kronika-filter");
        cb.type = "button";
        cb.dataset.barChord = cid;
        cb.setAttribute("aria-pressed", String(curChord === cid));
        cb.addEventListener("click", () => {
          if (cid !== "none") playChord(cid, scaleId, { duration: 0.72, gain: 0.06 });
          onChange(barIdx, cid);
        });
        chordRow.append(cb);
      }
      wrap.append(topRow, chordRow);
      if (onPreset) {
        const pRow = el("div", null, "hudba-volby-riadok");
        for (const pr of MusicRules.CHORD_PRESETS) {
          const pb = el("button", t.chordPresets[pr.id], "kronika-filter");
          pb.type = "button";
          pb.dataset.chordPreset = pr.id;
          pb.addEventListener("click", () => onPreset(pr.pattern));
          pRow.append(pb);
        }
        wrap.append(pRow);
      }
      return wrap;
    }

    function renderFree() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const tower = hasBellTower(s);
      const maxSlot = MusicRules.maxSongs(ms.level);
      const curSlotIdx = MusicRules.SONG_SLOTS.indexOf(freeSongId);
      if (curSlotIdx < 0 || curSlotIdx >= maxSlot) {
        const prevSlotId = freeSongId;
        if (MusicRules.SONG_SLOTS.includes(prevSlotId)) {
          syncCurrentToDraft();
          sess.lockedSlotId = prevSlotId;
          sess.lockedNotice = t.lockedFallback
            .replace("{locked}", slotLabel(prevSlotId))
            .replace("{l}", String(curSlotIdx + 1))
            .replace("{shown}", slotLabel("s1"));
        }
        const s1Dirty = dirtySlots.has("s1") || Boolean(writeQueue && writeQueue.entries().some((e) => e?.meta?.slotId === "s1"));
        const fallbackDraft = (s1Dirty && freeDrafts.s1) || MusicRules.slotPreview(s.priebeh, "s1") || ms.songs[0];
        if (!s1Dirty) slotBases.s1 = liveSongCanonical(s.priebeh, "s1");
        if (fallbackDraft) {
          loadFreeSong(fallbackDraft);
          syncCurrentToDraft();
        }
      }
      const unlockedInsts = MusicRules.unlockedInstruments(ms.level);
      const allowedLens = MusicRules.unlockedLengths(ms.level);
      const barCount = Math.max(1, Math.floor(freeDraft.length / MusicRules.PAGE_STEPS));
      if (freeChords.length !== barCount) {
        const nextC = [];
        for (let i = 0; i < barCount; i++) nextC.push(freeChords[i % Math.max(1, freeChords.length)] || "none");
        freeChords = nextC;
      }

      const slotsRow = el("div", null, "hudba-volby-riadok hudba-sloty");
      slotsRow.append(el("span", t.songsLabel, "dom-sekcia-nadpis"));
      MusicRules.SONG_SLOTS.forEach((slotId, idx) => {
        const unlocked = idx < maxSlot;
        const label = unlocked
          ? t.songSlot.replace("{n}", String(idx + 1))
          : `🔒 ${t.songSlot.replace("{n}", String(idx + 1))} (${t.songLocked.replace("{l}", String(idx + 1))})`;
        const sb = el("button", label, "kronika-filter hudba-slot-btn");
        sb.type = "button";
        sb.dataset.songSlot = slotId;
        sb.disabled = !unlocked;
        sb.setAttribute("aria-pressed", String(unlocked && freeSongId === slotId));
        if (unlocked) {
          sb.addEventListener("click", () => {
            if (slotId === freeSongId) return;
            stopPlayback(true);
            syncCurrentToDraft();
            const isSlotDirty = dirtySlots.has(slotId) || Boolean(writeQueue && writeQueue.entries().some((e) => e?.meta?.slotId === slotId));
            const liveP = currentState().priebeh;
            if (!isSlotDirty) slotBases[slotId] = liveSongCanonical(liveP, slotId);
            const nextDraft = (isSlotDirty && freeDrafts[slotId]) || MusicRules.slotPreview(liveP, slotId);
            if (!nextDraft) return;
            sess.lockedNotice = "";
            sess.lockedSlotId = null;
            loadFreeSong(nextDraft);
            syncCurrentToDraft();
            freeMsg = "";
            freeMsgKind = "";
            renderStatus();
            render();
          });
        }
        slotsRow.append(sb);
      });

      const tempoRow = el("div", null, "hudba-volby-riadok");
      tempoRow.append(el("span", t.tempoLabel, "dom-sekcia-nadpis"));
      for (const preset of MusicRules.TEMPO_PRESETS) {
        const tb = el("button", `${t.tempoNames[preset.id]} (${preset.bpm})`, "kronika-filter");
        tb.type = "button";
        tb.dataset.tempoBpm = String(preset.bpm);
        tb.setAttribute("aria-pressed", String(freeBpm === preset.bpm));
        tb.addEventListener("click", () => {
          freeBpm = preset.bpm;
          markSlotEdited();
          freeMsg = "";
          render();
        });
        tempoRow.append(tb);
      }

      const instRow = el("div", null, "hudba-volby-riadok");
      instRow.append(el("span", t.instrumentsLabel, "dom-sekcia-nadpis"));
      const instList = el("div", null, "dom-pilulky");
      for (const inst of MusicRules.INSTRUMENTS) {
        const unlocked = unlockedInsts.includes(inst.id);
        const icon = unlocked ? (INST_ICONS[inst.id] || "🔔") : "🔒";
        const ib = el("button", `${icon} ${t.instruments[inst.id]} · L${inst.unlockLevel}`, "kronika-filter hudba-nastroj");
        ib.type = "button";
        ib.dataset.instrumentId = inst.id;
        ib.disabled = !unlocked;
        ib.setAttribute("aria-pressed", String(unlocked && freeInstrument === inst.id));
        if (!unlocked) ib.title = t.lockedLevel.replace("{l}", String(inst.unlockLevel));
        if (unlocked) {
          ib.addEventListener("click", () => {
            freeInstrument = inst.id;
            markSlotEdited();
            playInstrumentNote(MusicRules.noteFreq(2, freeScale), { instrument: freeInstrument, duration: 0.36, gain: 0.14 });
            renderStatus();
            render();
          });
        }
        instList.append(ib);
      }
      instRow.append(instList);

      const extraNodes = [];
      if (ms.level >= 2) {
        const lenRow = el("div", null, "hudba-volby-riadok");
        lenRow.append(el("span", t.lengthLabel, "dom-sekcia-nadpis"));
        for (const len of allowedLens) {
          const lbl = len === 32 ? t.len32 : (len === 16 ? t.len16 : t.len8);
          const lb = el("button", lbl, "kronika-filter");
          lb.type = "button";
          lb.dataset.songLength = String(len);
          lb.setAttribute("aria-pressed", String(freeDraft.length === len));
          lb.addEventListener("click", () => {
            stopPlayback(true);
            let out = freeDraft.slice();
            while (out.length < len) out = out.concat(freeDraft);
            freeDraft = out.slice(0, len);
            const nextBars = Math.max(1, Math.floor(len / MusicRules.PAGE_STEPS));
            const nextC = [];
            for (let i = 0; i < nextBars; i++) nextC.push(freeChords[i % Math.max(1, freeChords.length)] || "none");
            freeChords = nextC;
            freePage = 0;
            markSlotEdited();
            render();
          });
          lenRow.append(lb);
        }
        const rhyRow = el("div", null, "hudba-volby-riadok");
        rhyRow.append(el("span", t.rhythmLabel, "dom-sekcia-nadpis"));
        for (const r of MusicRules.RHYTHMS) {
          const rb = el("button", t.rhythms[r.id], "kronika-filter");
          rb.type = "button";
          rb.dataset.rhythmId = r.id;
          rb.setAttribute("aria-pressed", String(freeRhythm === r.id));
          rb.addEventListener("click", () => {
            freeRhythm = r.id;
            markSlotEdited();
            if (r.id !== "none") playRhythmHit(2, { gain: 0.06 });
            render();
          });
          rhyRow.append(rb);
        }
        extraNodes.push(lenRow, rhyRow);
      }
      if (ms.level >= 3) {
        const scRow = el("div", null, "hudba-volby-riadok");
        scRow.append(el("span", t.scaleLabel, "dom-sekcia-nadpis"));
        for (const sc of MusicRules.SCALES) {
          const sb = el("button", t.scales[sc.id], "kronika-filter");
          sb.type = "button";
          sb.dataset.scaleId = sc.id;
          sb.setAttribute("aria-pressed", String(freeScale === sc.id));
          sb.addEventListener("click", () => {
            if (freeScale === sc.id) return;
            stopPlayback(true);
            freeDraft = convertDraftScale(freeDraft, freeScale, sc.id);
            freeScale = sc.id;
            markSlotEdited();
            render();
          });
          scRow.append(sb);
        }
        extraNodes.push(scRow);
      }
      const chordUi = renderChordControls(
        freeChords,
        freePage,
        freeScale,
        ms.level,
        (barIdx, cid) => {
          freeChords[barIdx] = cid;
          markSlotEdited();
          render();
        },
        (pattern) => {
          const nb = Math.max(1, Math.floor(freeDraft.length / MusicRules.PAGE_STEPS));
          freeChords = [];
          for (let i = 0; i < nb; i++) freeChords.push(pattern[i % pattern.length]);
          markSlotEdited();
          render();
        }
      );
      if (chordUi) extraNodes.push(chordUi);

      const startCol = freePage * MusicRules.PAGE_STEPS;
      const endCol = Math.min(freeDraft.length, startCol + MusicRules.PAGE_STEPS);
      const summaryRow = el("div", null, "hudba-zhrnutie-not");
      summaryRow.setAttribute("aria-hidden", "true");
      for (let i = startCol; i < endCol; i++) {
        const v = freeDraft[i];
        summaryRow.append(el("span", v >= 0 ? MusicRules.noteLabel(v, freeScale, code) : "—", "hudba-nota-znak"));
      }

      const actions = el("div", null, "hudba-akcie hudba-studio-akcie");
      const playBtn = el("button", playingKind === "free" ? "■ " + t.stop : "▶ " + t.play, "stavba-akcia hlavne");
      playBtn.type = "button";
      playBtn.dataset.playFree = "1";
      playBtn.addEventListener("click", () => playSequence(freeDraft, freeBpm, "free", {
        instrument: freeInstrument, scale: freeScale, rhythm: freeRhythm, chords: freeChords,
      }));

      const randBtn = el("button", t.randomBtn, "stavba-akcia kronika-kviz-btn");
      randBtn.type = "button";
      randBtn.dataset.randomSong = "1";
      randBtn.addEventListener("click", () => {
        const bars = Math.max(1, Math.floor(freeDraft.length / MusicRules.PAGE_STEPS));
        let raw = [];
        for (let b = 0; b < bars; b++) {
          raw = raw.concat(RANDOM_SEEDS[(randomIdx + b) % RANDOM_SEEDS.length]);
        }
        randomIdx++;
        if (freeScale !== "pentatonic") raw = convertDraftScale(raw, "pentatonic", freeScale);
        freeDraft = raw;
        markSlotEdited();
        freeMsg = "";
        render();
      });

      const clearBtn = el("button", t.clearBtn, "stavba-akcia kronika-kviz-btn");
      clearBtn.type = "button";
      clearBtn.dataset.clearSong = "1";
      clearBtn.addEventListener("click", () => {
        stopPlayback(true);
        freeDraft = new Array(freeDraft.length).fill(-1);
        markSlotEdited();
        freeMsg = t.clearedMsg;
        render();
      });

      const saveBtn = el("button", "💾 " + t.saveBtn, "stavba-akcia hlavne");
      saveBtn.type = "button";
      saveBtn.dataset.saveSong = "1";
      saveBtn.addEventListener("click", async () => {
        await saveSongAction({ actionKind: "save", activate: true });
      });
      actions.append(playBtn, saveBtn);
      const secActions = el("div", null, "hudba-akcie hudba-vedlajsie-akcie");
      secActions.append(randBtn, clearBtn);

      const townBox = el("section", null, "dom-zaujimavost-karta hudba-mesto-box");
      townBox.append(el("h3", "🎼 " + t.townTitle));
      if (tower) {
        const townBtns = el("div", null, "hudba-akcie");
        const useBtn = el("button", "🎼 " + t.useTownBtn, "stavba-akcia hlavne");
        useBtn.type = "button";
        useBtn.dataset.useTown = "1";
        useBtn.setAttribute("aria-pressed", String(ms.useTown));
        useBtn.addEventListener("click", async () => {
          if (MusicRules.countNotes(freeDraft) < 2) {
            freeMsg = t.needTwoNotes;
            freeMsgKind = "";
            render();
            return;
          }
          await saveSongAction({ actionKind: "town", activate: true });
        });
        const restoreBtn = el("button", "🎵 " + t.restoreTownBtn, "stavba-akcia kronika-kviz-btn");
        restoreBtn.type = "button";
        restoreBtn.dataset.restoreMusic = "1";
        restoreBtn.setAttribute("aria-pressed", String(!ms.useTown));
        restoreBtn.addEventListener("click", async () => {
          await persistQueued({
            key: "town:restore",
            label: t.townMusicTarget,
            supersedesPrefixes: ["town:"],
            apply: (st) => {
              MusicRules.setUseTown(st.priebeh, false);
            },
            onSuccess: () => {
              deps.syncMusic?.();
              freeMsg = t.townRestoredMsg;
              freeMsgKind = "restored";
              renderStatus();
              render();
            },
          });
        });
        townBtns.append(useBtn, restoreBtn);
        townBox.append(townBtns);

        if (ms.level >= 5) {
          const dnBox = el("div", null, "hudba-den-noc");
          dnBox.append(el("span", t.dayNightTitle, "dom-sekcia-nadpis"));
          const dnStatus = el("p", t.dayNightActive.replace("{d}", slotLabel(ms.daySongId)).replace("{n}", slotLabel(ms.nightSongId)), "kronika-poznamka");
          dnStatus.dataset.dayNightStatus = "1";
          const dnBtns = el("div", null, "hudba-akcie");
          const setDay = el("button", t.setDaySongBtn, "stavba-akcia kronika-kviz-btn");
          setDay.type = "button";
          setDay.dataset.setDaySong = "1";
          setDay.setAttribute("aria-pressed", String(ms.daySongId === freeSongId));
          setDay.addEventListener("click", async () => {
            if (MusicRules.countNotes(freeDraft) < 2) {
              freeMsg = t.needTwoNotes;
              freeMsgKind = "";
              render();
              return;
            }
            await saveSongAction({ actionKind: "day", activate: true });
          });
          const setNight = el("button", t.setNightSongBtn, "stavba-akcia kronika-kviz-btn");
          setNight.type = "button";
          setNight.dataset.setNightSong = "1";
          setNight.setAttribute("aria-pressed", String(ms.nightSongId === freeSongId));
          setNight.addEventListener("click", async () => {
            if (MusicRules.countNotes(freeDraft) < 2) {
              freeMsg = t.needTwoNotes;
              freeMsgKind = "";
              render();
              return;
            }
            await saveSongAction({ actionKind: "night", activate: true });
          });
          dnBtns.append(setDay, setNight);
          dnBox.append(dnStatus, dnBtns);
          townBox.append(dnBox);
        }
      } else {
        const lockedP = el("p", t.townLocked, "kronika-poznamka");
        lockedP.dataset.townLocked = "1";
        townBox.append(lockedP);
      }

      const mainCol = el("div", null, "hudba-studio-hlavna");
      const introP = el("p", t.studioShortIntro, "kronika-uvod hudba-studio-uvod");
      mainCol.append(
        typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
          ? MestoHlas.attachExplanation(introP, t.studioShortIntro, code, code)
          : introP
      );
      if (sess.lockedNotice) {
        lockedNoticeShown = true;
        const ln = el("p", "🔒 " + sess.lockedNotice, "zapis-stary-oznam");
        ln.dataset.hudbaLockedNotice = "1";
        ln.setAttribute("role", "status");
        mainCol.append(ln);
      }
      const errBanner = renderSaveErrorBanner();
      if (errBanner) mainCol.append(errBanner);
      const staleBanner = renderStaleNotice();
      if (staleBanner) mainCol.append(staleBanner);
      const slotHasUnsaved = dirtySlots.has(freeSongId) || Boolean(writeQueue && writeQueue.entries().some((e) => e?.meta?.slotId === freeSongId));
      if (slotHasUnsaved) {
        const chip = el("span", "● " + t.unsavedChip, "zapis-neulozene-cip");
        chip.dataset.hudbaUnsaved = "1";
        chip.setAttribute("role", "status");
        mainCol.append(chip);
      }
      mainCol.append(slotsRow);
      const measureBar = renderMeasureTabs(freeDraft.length, freePage, (pg) => {
        freePage = pg;
        syncCurrentToDraft();
        render();
      });
      if (measureBar) mainCol.append(measureBar);
      mainCol.append(
        buildGrid({
          steps: freeDraft, rests: null, mode: "studio", guideInfo: null,
          scale: freeScale, rhythm: freeRhythm, page: freePage,
        }),
        summaryRow,
        actions
      );
      if (freeMsg && sess.staleNotice?.slotId !== freeSongId && !sess.conflictState && (!writeQueue || writeQueue.size() === 0)) {
        const msgEl = el("p", freeMsg, "dom-zviera-sprava");
        if (freeMsgKind === "saved") msgEl.dataset.songSaved = "1";
        if (freeMsgKind === "dayNightKept") msgEl.dataset.townDayNightKept = "1";
        mainCol.append(msgEl);
      }

      const settingsCol = el("section", null, "hudba-nastavenia-sekcia");
      settingsCol.append(
        el("h3", t.settingsHeading, "hudba-nastavenia-nadpis"),
        secActions,
        instRow,
        tempoRow,
        ...extraNodes,
        townBox
      );
      if (s.nastavenia?.zvuk === false || s.nastavenia?.hudba === false) {
        settingsCol.append(el("p", t.soundOffNote, "kronika-poznamka"));
      }

      const layoutWrap = el("div", null, "hudba-studio-layout");
      layoutWrap.append(mainCol, settingsCol);
      body.replaceChildren(layoutWrap);
    }

    function playChallengePreview() {
      if (challenge.type === "rhythm" || challenge.type === "syncopation") {
        challenge.pattern.forEach((hit, i) => {
          const tid = setTimeout(() => {
            if (!box.open) return;
            if (hit > 0) playRhythmHit(hit, { gain: 0.08 });
            ringBell();
          }, i * 310);
          playTimers.push(tid);
        });
        return;
      }
      if (challenge.type === "chord") {
        playChord(challenge.chord, challenge.scale || "major", { duration: 1.1, gain: 0.08 });
        ringBell();
        return;
      }
      const scaleId = challenge.scale || "pentatonic";
      const inst = challenge.type === "mode" ? "piano" : "bell";
      challenge.notes.forEach((nIdx, i) => {
        const tid = setTimeout(() => {
          if (!box.open) return;
          playInstrumentNote(MusicRules.noteFreq(nIdx, scaleId), { instrument: inst, duration: 0.44, gain: 0.14 });
          ringBell();
        }, i * 380);
        playTimers.push(tid);
      });
    }

    function renderChallenge() {
      const s = currentState();
      const ms = MusicRules.readState(s.priebeh);
      const card = el("article", null, "dom-zaujimavost-karta hudba-vyzva-karta");
      card.dataset.challengeType = challenge.type;
      const scaleId = challenge.scale || "pentatonic";

      if (challenge.type === "rhythm") {
        card.append(el("h3", t.challengeRhythmQ));
        card.append(buildRhythmBar(challenge.pattern, t));
      } else if (challenge.type === "syncopation") {
        card.append(el("h3", t.challengeSyncQ));
        card.append(buildRhythmBar(challenge.pattern, t));
      } else if (challenge.type === "chord") {
        card.append(el("h3", t.challengeChordQ));
        const cw = el("div", null, "hudba-akord-vyzva");
        challenge.notes.forEach((nIdx) => {
          cw.append(el("span", MusicRules.noteLabel(nIdx, scaleId, code), `hudba-akord-badge hudba-nota-${nIdx}`));
        });
        card.append(cw);
      } else if (challenge.type === "mode") {
        card.append(el("h3", t.challengeModeQ));
        card.append(buildPitchStairs(challenge.notes, true, t, scaleId, code));
      } else if (challenge.type === "interval") {
        card.append(el("h3", t.challengeIntervalQ));
        card.append(buildPitchStairs(challenge.notes, true, t, scaleId, code));
      } else {
        card.append(el("h3", challenge.type === "compare" ? t.challengeCompareQ : t.challengeEndingQ));
        card.append(buildPitchStairs(challenge.notes, true, t, scaleId, code));
      }

      const replayBtn = el("button", "♪ " + t.challengeReplay, "stavba-akcia kronika-kviz-btn");
      replayBtn.type = "button";
      replayBtn.dataset.challengeReplay = "1";
      replayBtn.addEventListener("click", playChallengePreview);

      const answers = el("div", null, "hudba-akcie");
      const lockAnswerButtons = () => {
        answers.querySelectorAll("button").forEach((b) => {
          b.disabled = true;
          b.setAttribute("aria-disabled", "true");
        });
      };
      const markSolvedOrRetry = async (okText) => {
        const seedSnap = challengeSeed;
        challengeBusy = true;
        lockAnswerButtons();
        await completeWithLevelCheck(
          (st) => MusicRules.recordChallengeWin(st.priebeh),
          () => {
            if (challengeSeed === seedSnap) {
              challengeSolved = true;
              challengeFeedback = { ok: true, text: okText };
            }
          },
          { key: "challenge:" + seedSnap, label: t.challengeTarget }
        );
        challengeBusy = false;
      };
      const handleAnswer = async (val, okTextFn, wrongLabel) => {
        if (challengeSolved || challengeBusy) return;
        const res = MusicRules.gradeChallenge(challenge, val);
        if (res.ok) {
          await markSolvedOrRetry(okTextFn(res));
        } else {
          challengeFeedback = { ok: false, text: t.challengeGenericWrong.replace("{a}", wrongLabel(res)) };
          playChallengePreview();
        }
        render();
      };

      const applyDisabled = (ab) => {
        if (challengeSolved || challengeBusy) {
          ab.disabled = true;
          ab.setAttribute("aria-disabled", "true");
        }
      };

      if (challenge.type === "compare") {
        for (const [val, label] of [["higher", t.challengeHigher], ["lower", t.challengeLower]]) {
          const ab = el("button", label, "stavba-akcia hlavne");
          ab.type = "button";
          ab.dataset.challengeAnswer = val;
          applyDisabled(ab);
          ab.addEventListener("click", async () => {
            if (challengeSolved || challengeBusy) return;
            const res = MusicRules.gradeChallenge(challenge, val);
            if (res.ok) {
              await markSolvedOrRetry(t.challengeCorrect);
            } else {
              const ansLabel = res.correct === "higher" ? t.challengeHigher : t.challengeLower;
              challengeFeedback = { ok: false, text: t.challengeWrong.replace("{a}", ansLabel) };
              playChallengePreview();
            }
            render();
          });
          answers.append(ab);
        }
      } else if (challenge.type === "rhythm") {
        for (const rid of challenge.options) {
          const ab = el("button", t.rhythms[rid], "stavba-akcia hlavne");
          ab.type = "button";
          ab.dataset.challengeAnswer = rid;
          applyDisabled(ab);
          ab.addEventListener("click", () => handleAnswer(
            rid,
            (res) => t.challengeRhythmOk.replace("{r}", t.rhythms[res.correct]),
            (res) => t.rhythms[res.correct]
          ));
          answers.append(ab);
        }
      } else if (challenge.type === "syncopation") {
        for (const [val, label] of [["straight", t.syncStraight], ["syncopated", t.syncSyncopated]]) {
          const ab = el("button", label, "stavba-akcia hlavne");
          ab.type = "button";
          ab.dataset.challengeAnswer = val;
          applyDisabled(ab);
          ab.addEventListener("click", () => handleAnswer(
            val,
            (res) => t.challengeSyncOk.replace("{s}", res.correct === "straight" ? t.syncStraight : t.syncSyncopated),
            (res) => res.correct === "straight" ? t.syncStraight : t.syncSyncopated
          ));
          answers.append(ab);
        }
      } else if (challenge.type === "chord") {
        for (const cid of challenge.options) {
          const ab = el("button", t.chords[cid], "stavba-akcia hlavne");
          ab.type = "button";
          ab.dataset.challengeAnswer = cid;
          applyDisabled(ab);
          ab.addEventListener("click", () => handleAnswer(
            cid,
            (res) => t.challengeChordOk.replace("{c}", t.chords[res.correct]),
            (res) => t.chords[res.correct]
          ));
          answers.append(ab);
        }
      } else if (challenge.type === "mode") {
        for (const [val, label] of [["major", t.modeMajor], ["minor", t.modeMinor]]) {
          const ab = el("button", label, "stavba-akcia hlavne");
          ab.type = "button";
          ab.dataset.challengeAnswer = val;
          applyDisabled(ab);
          ab.addEventListener("click", () => handleAnswer(
            val,
            (res) => t.challengeModeOk.replace("{m}", res.correct === "major" ? t.modeMajor : t.modeMinor),
            (res) => res.correct === "major" ? t.modeMajor : t.modeMinor
          ));
          answers.append(ab);
        }
      } else if (challenge.type === "interval") {
        for (const [val, label] of [["step", t.intervalStep], ["leap", t.intervalLeap]]) {
          const ab = el("button", label, "stavba-akcia hlavne");
          ab.type = "button";
          ab.dataset.challengeAnswer = val;
          applyDisabled(ab);
          ab.addEventListener("click", () => handleAnswer(
            val,
            (res) => t.challengeIntervalOk.replace("{i}", res.correct === "step" ? t.intervalStep : t.intervalLeap),
            (res) => res.correct === "step" ? t.intervalStep : t.intervalLeap
          ));
          answers.append(ab);
        }
      } else {
        MusicRules.scaleNotes(scaleId).forEach((n, idx) => {
          const lbl = MusicRules.noteLabel(idx, scaleId, code);
          const ab = el("button", lbl, `stavba-akcia hudba-nota-${idx}`);
          ab.type = "button";
          ab.dataset.challengeAnswer = String(idx);
          applyDisabled(ab);
          ab.addEventListener("click", async () => {
            if (challengeSolved || challengeBusy) return;
            playInstrumentNote(n.freq, { instrument: "bell", duration: 0.45, gain: 0.14 });
            ringBell();
            await markSolvedOrRetry(t.challengeEndingDone.replace("{n}", lbl));
            render();
          });
          answers.append(ab);
        });
      }

      const nodes = [el("p", t.challengeIntro, "kronika-uvod")];
      const chErrBanner = renderSaveErrorBanner();
      if (chErrBanner) nodes.push(chErrBanner);
      const lvUp = renderLevelUpBanner();
      if (lvUp) nodes.push(lvUp);
      nodes.push(card, replayBtn, answers);
      if (challengeFeedback) {
        const fb = el("p", challengeFeedback.text, challengeFeedback.ok ? "dom-zviera-sprava" : "hudba-chyba-sprava");
        fb.dataset.challengeFeedback = challengeFeedback.ok ? "ok" : "wrong";
        nodes.push(fb);
        const nextBtn = el("button", t.challengeNext, "stavba-akcia kronika-kviz-btn");
        nextBtn.type = "button";
        nextBtn.dataset.challengeNext = "1";
        nextBtn.addEventListener("click", () => {
          challengeSeed++;
          challenge = MusicRules.makeChallenge(challengeSeed, MusicRules.readState(currentState().priebeh).level);
          if (challengeSolved) writeQueue?.remove("challenge:" + (challengeSeed - 1));
          challengeFeedback = null;
          challengeSolved = false;
          challengeBusy = false;
          if (!writeQueue || writeQueue.size() === 0) setLastError("");
          levelUpNotice = 0;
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
      const nodes = [];
      const bkErrBanner = renderSaveErrorBanner();
      if (bkErrBanner) nodes.push(bkErrBanner);

      if (MusicRules.hasDievcaStoryDone(s.priebeh)) {
        const stCard = el("article", null, "dom-zaujimavost-karta hudba-pribeh-karta");
        stCard.dataset.storyMelodyCard = "1";
        stCard.append(
          el("h3", "🎵 " + t.storyCardTitle),
          el("p", t.storyCardIntro.replace("{notes}", MusicRules.STORY_DIEVCA_FOUND.map((n) => MusicRules.noteLabel(n, "pentatonic", code)).join("–")), "kronika-vysvetlenie"),
          el("p", t.storyEndingHint, "hudba-casti-popis")
        );
        if (sess.storyDirty || writeQueue?.has("story:dievca")) {
          const uc = el("span", "● " + t.unsavedChip, "zapis-neulozene-cip");
          uc.dataset.hudbaUnsaved = "1";
          stCard.append(uc);
        }
        const sGrid = el("div", null, "hudba-mriezka-pribeh");
        sGrid.dataset.hudbaGrid = "story";
        sGrid.append(el("span", "", "hudba-roh"));
        for (let col = 0; col < 8; col++) {
          const hd = el("span", String(col + 1), "hudba-doba" + (col < 3 ? " ciel" : ""));
          sGrid.append(hd);
        }
        for (const noteIdx of [4, 3, 2, 1, 0]) {
          const nLbl = MusicRules.noteLabel(noteIdx, "pentatonic", code);
          const nFreq = MusicRules.noteFreq(noteIdx, "pentatonic");
          sGrid.append(el("span", nLbl, `hudba-riadok-nota hudba-nota-${noteIdx}`));
          for (let col = 0; col < 8; col++) {
            const locked = col < 3;
            const active = storyDraft[col] === noteIdx;
            const cb = el("button", active ? nLbl : "", `hudba-bunka hudba-nota-${noteIdx}`);
            cb.type = "button";
            if (locked) {
              cb.dataset.storyLocked = `${col}:${noteIdx}`;
              if (active) cb.classList.add("aktivna", "zamknuta");
              else cb.disabled = true;
              cb.setAttribute("aria-label", `${t.storyFoundLabel} ${col + 1}, ${nLbl}`);
              cb.addEventListener("click", () => {
                playInstrumentNote(nFreq, { instrument: "bell", duration: 0.36, gain: 0.14 });
                ringBell();
              });
            } else {
              cb.dataset.storyCell = `${col}:${noteIdx}`;
              if (active) cb.classList.add("aktivna");
              cb.setAttribute("aria-pressed", String(active));
              cb.setAttribute("aria-label", `${t.beatLabel.replace("{b}", String(col + 1))}, ${t.noteName.replace("{n}", nLbl)}`);
              cb.addEventListener("click", () => {
                const nextV = storyDraft[col] === noteIdx ? -1 : noteIdx;
                storyDraft[col] = nextV;
                sess.storyDraft = storyDraft;
                const liveP = currentState().priebeh;
                const liveStCanon = canonicalStory(MusicRules.readStoryMelody(liveP));
                const curStCanon = storyDraftCanon(storyDraft, liveP);
                sess.storyDirty = curStCanon !== liveStCanon || Boolean(writeQueue?.has("story:dievca"));
                if (!sess.storyDirty) sess.storyStaleNotice = null;
                storyMsg = "";
                if (nextV >= 0) {
                  playInstrumentNote(nFreq, { instrument: "bell", duration: 0.36, gain: 0.14 });
                  ringBell();
                }
                render();
              });
            }
            sGrid.append(cb);
          }
        }
        stCard.append(sGrid);
        const endingCount = storyDraft.slice(3).filter((x) => x >= 0).length;
        const stBtns = el("div", null, "hudba-akcie");
        const stPlay = el("button", "♪ " + t.storyPlayBtn, "stavba-akcia kronika-kviz-btn");
        stPlay.type = "button";
        stPlay.dataset.storyPlay = "1";
        stPlay.addEventListener("click", () => playSequence(storyDraft, 112, "story", {
          instrument: "bell", scale: "pentatonic",
        }));
        const saveStoryNow = async () => {
          if (storyDraft.slice(3).filter((x) => x >= 0).length < 1) {
            storyMsg = t.storyNeedOwnNote;
            render();
            return;
          }
          const storySnap = freezeObj({ steps: storyDraft.slice(), instrument: "bell", bpm: 112 });
          const storySnapCanon = canonicalStory(storySnap);
          const expectedBase = sess.storyBase !== undefined
            ? sess.storyBase
            : canonicalStory(MusicRules.readStoryMelody(currentState().priebeh));
          await persistQueued({
            key: "story:dievca",
            label: t.storyTarget,
            meta: { snap: storySnap, snapCanonical: storySnapCanon },
            apply: (st) => {
              const liveCanon = canonicalStory(MusicRules.readStoryMelody(st.priebeh));
              if (expectedBase !== undefined && liveCanon !== expectedBase && liveCanon !== storySnapCanon) {
                return "konflikt";
              }
              return MusicRules.saveStoryMelody(st.priebeh, storySnap);
            },
            onSuccess: () => {
              const liveP = currentState().priebeh;
              const persistedCanon = canonicalStory(MusicRules.readStoryMelody(liveP)) || storySnapCanon;
              sess.storyBase = persistedCanon;
              sess.conflictState = sess.conflictState?.key === "story:dievca" ? null : sess.conflictState;
              const curStCanon = storyDraftCanon(sess.storyDraft, liveP);
              if (curStCanon !== persistedCanon) {
                sess.storyDirty = true;
                sess.storyStaleNotice = true;
                sess.activeHooks?.setStoryMsg("");
              } else {
                sess.storyDirty = false;
                sess.storyStaleNotice = null;
                sess.activeHooks?.setStoryMsg(t.storySavedMsg);
              }
              sess.activeHooks?.renderStatus();
              sess.activeHooks?.render();
            },
          });
        };
        const stSave = el("button", "💾 " + t.storySaveBtn, "stavba-akcia hlavne");
        stSave.type = "button";
        stSave.dataset.storySave = "1";
        stSave.disabled = endingCount < 1;
        stSave.addEventListener("click", saveStoryNow);
        stBtns.append(stPlay, stSave);
        if (MusicRules.readStoryMelody(s.priebeh) && typeof MestoKronika !== "undefined" && MestoKronika.isUnlocked?.(s)) {
          const stKr = el("button", "📖 " + t.storyOpenKronikaBtn, "stavba-akcia kronika-kviz-btn");
          stKr.type = "button";
          stKr.dataset.storyOpenKronika = "1";
          stKr.addEventListener("click", () => {
            if (!MestoKronika.isUnlocked?.(currentState())) return;
            box.close();
            MestoKronika.open("timeline");
          });
          stBtns.append(stKr);
        }
        stCard.append(stBtns);
        if (sess.storyStaleNotice && !sess.conflictState?.isStory) {
          const sBox = el("div", null, "zapis-stary-oznam");
          sBox.dataset.savedOlderNotice = "1";
          sBox.append(el("p", t.storySavedOlderMsg));
          const sNow = el("button", t.storySaveCurrentBtn, "stavba-akcia hlavne");
          sNow.type = "button";
          sNow.dataset.saveCurrentDraft = "1";
          sNow.addEventListener("click", saveStoryNow);
          sBox.append(sNow);
          stCard.append(sBox);
        } else if (storyMsg && !sess.conflictState?.isStory) {
          const sm = el("p", storyMsg, "dom-zviera-sprava");
          sm.dataset.storySaved = "1";
          stCard.append(sm);
        }
        nodes.push(stCard);
      }

      if (!tower) {
        const lock = el("div", null, "dom-zaujimavost-karta");
        lock.dataset.bakeryLocked = "1";
        lock.append(el("h3", "🥖 " + t.tabs.bakery), el("p", t.bakeryLocked, "kronika-vysvetlenie"));
        nodes.push(lock);
      } else {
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
        previewBtn.addEventListener("click", () => playSequence(freeDraft, freeBpm, "bakery", {
          instrument: freeInstrument, scale: freeScale, rhythm: freeRhythm, chords: freeChords,
        }));

        const submitBtn = el("button", "🎼 " + t.bakerySubmit, "stavba-akcia hlavne");
        submitBtn.type = "button";
        submitBtn.dataset.bakerySubmit = "1";
        submitBtn.disabled = !ready;
        submitBtn.addEventListener("click", async () => {
          if (!MusicRules.isBakeryJingleReady(freeDraft)) {
            bakeryMsg = t.bakeryNeedMore;
            render();
            return;
          }
          const bkSnap = freezeObj({ steps: freeDraft.slice(), bpm: freeBpm, instrument: freeInstrument, scale: freeScale, rhythm: freeRhythm, chords: freeChords.slice() });
          await persistQueued({
            key: "commission:bakery",
            label: t.bakeryTarget,
            apply: (st) => MusicRules.completeBakeryJingle(st.priebeh, bkSnap.steps),
            onSuccess: () => {
              playSequence(bkSnap.steps, bkSnap.bpm, "bakery", {
                instrument: bkSnap.instrument, scale: bkSnap.scale, rhythm: bkSnap.rhythm, chords: bkSnap.chords,
              });
              bakeryMsg = t.bakeryDone;
              renderStatus();
              render();
            },
          });
        });
        btns.append(previewBtn, submitBtn);
        nodes.push(card, btns);
        if (ms.bakeryJingle || bakeryMsg) {
          const msg = el("p", bakeryMsg || t.bakeryDone, "dom-zviera-sprava");
          msg.dataset.bakeryDone = "1";
          nodes.push(msg);
        } else if (!ready) {
          nodes.push(el("p", t.bakeryNeedMore, "kronika-poznamka"));
        }
      }

      // L3 commission: Zvučka pre Námestie
      if (!tower || ms.level < 3) {
        const sqLock = el("article", null, "dom-zaujimavost-karta");
        sqLock.dataset.squareLocked = "1";
        sqLock.append(el("h3", "🏛️ " + t.squareTitle), el("p", t.squareLocked, "kronika-vysvetlenie"));
        nodes.push(sqLock);
      } else {
        const sqNotes = MusicRules.countNotes(freeDraft);
        const sqDist = MusicRules.distinctNotes(freeDraft);
        const sqSong = { steps: freeDraft, scale: freeScale, rhythm: freeRhythm, chords: freeChords, instrument: freeInstrument };
        const sqReady = MusicRules.isSquareJingleReady(sqSong);
        const sqCard = el("article", null, "dom-zaujimavost-karta");
        sqCard.append(
          el("h3", "🏛️ " + t.squareTitle),
          el("p", t.squareIntro, "kronika-vysvetlenie"),
          el("p", (sqReady ? "✓ " : "○ ") + t.squareRuleNotes.replace("{n}", String(sqNotes)).replace("{d}", String(sqDist)), "hudba-casti-popis")
        );
        const sqBtns = el("div", null, "hudba-akcie");
        const sqPlay = el("button", "♪ " + t.squarePlay, "stavba-akcia kronika-kviz-btn");
        sqPlay.type = "button";
        sqPlay.dataset.squarePlay = "1";
        sqPlay.addEventListener("click", () => playSequence(freeDraft, freeBpm, "square", {
          instrument: freeInstrument, scale: freeScale, rhythm: freeRhythm, chords: freeChords,
        }));
        const sqSub = el("button", "🏛️ " + t.squareSubmit, "stavba-akcia hlavne");
        sqSub.type = "button";
        sqSub.dataset.squareSubmit = "1";
        sqSub.disabled = !sqReady;
        sqSub.addEventListener("click", async () => {
          if (!MusicRules.isSquareJingleReady(sqSong)) {
            squareMsg = t.squareNeedMore;
            render();
            return;
          }
          const sqSnap = freezeObj({ steps: freeDraft.slice(), bpm: freeBpm, scale: freeScale, rhythm: freeRhythm, chords: freeChords.slice(), instrument: freeInstrument });
          await persistQueued({
            key: "commission:square",
            label: t.squareTarget,
            apply: (st) => MusicRules.completeSquareJingle(st.priebeh, sqSnap),
            onSuccess: () => {
              playSequence(sqSnap.steps, sqSnap.bpm, "square", {
                instrument: sqSnap.instrument, scale: sqSnap.scale, rhythm: sqSnap.rhythm, chords: sqSnap.chords,
              });
              squareMsg = t.squareDone;
              renderStatus();
              render();
            },
          });
        });
        sqBtns.append(sqPlay, sqSub);
        nodes.push(sqCard, sqBtns);
        if (ms.squareJingle || squareMsg) {
          const sm = el("p", squareMsg || t.squareDone, "dom-zviera-sprava");
          sm.dataset.squareDone = "1";
          nodes.push(sm);
        } else if (!sqReady) {
          nodes.push(el("p", t.squareNeedMore, "kronika-poznamka"));
        }
      }

      // L4 commission: Koncert na námestí
      if (!tower || ms.level < 4) {
        const coLock = el("article", null, "dom-zaujimavost-karta");
        coLock.dataset.concertLocked = "1";
        coLock.append(el("h3", "🎶 " + t.concertTitle), el("p", t.concertLocked, "kronika-vysvetlenie"));
        nodes.push(coLock);
      } else {
        const coNotes = MusicRules.countNotes(freeDraft);
        const coDist = MusicRules.distinctNotes(freeDraft);
        const coSong = { steps: freeDraft, scale: freeScale, rhythm: freeRhythm, chords: freeChords, instrument: freeInstrument };
        const coReady = MusicRules.isConcertJingleReady(coSong);
        const coCard = el("article", null, "dom-zaujimavost-karta");
        coCard.append(
          el("h3", "🎶 " + t.concertTitle),
          el("p", t.concertIntro, "kronika-vysvetlenie"),
          el("p", (coReady ? "✓ " : "○ ") + t.concertRule.replace("{n}", String(coNotes)).replace("{d}", String(coDist)), "hudba-casti-popis")
        );
        const coBtns = el("div", null, "hudba-akcie");
        const coPlay = el("button", "♪ " + t.concertPlay, "stavba-akcia kronika-kviz-btn");
        coPlay.type = "button";
        coPlay.dataset.concertPlay = "1";
        coPlay.addEventListener("click", () => playSequence(freeDraft, freeBpm, "concert", {
          instrument: freeInstrument, scale: freeScale, rhythm: freeRhythm, chords: freeChords,
        }));
        const coSub = el("button", "🎶 " + t.concertSubmit, "stavba-akcia hlavne");
        coSub.type = "button";
        coSub.dataset.concertSubmit = "1";
        coSub.disabled = !coReady;
        coSub.addEventListener("click", async () => {
          if (!MusicRules.isConcertJingleReady(coSong)) {
            concertMsg = t.concertNeedMore;
            render();
            return;
          }
          const coSnap = freezeObj({ steps: freeDraft.slice(), bpm: freeBpm, scale: freeScale, rhythm: freeRhythm, chords: freeChords.slice(), instrument: freeInstrument });
          await persistQueued({
            key: "commission:concert",
            label: t.concertTarget,
            apply: (st) => MusicRules.completeConcertJingle(st.priebeh, coSnap),
            onSuccess: () => {
              playSequence(coSnap.steps, coSnap.bpm, "concert", {
                instrument: coSnap.instrument, scale: coSnap.scale, rhythm: coSnap.rhythm, chords: coSnap.chords,
              });
              concertMsg = t.concertDone;
              renderStatus();
              render();
            },
          });
        });
        coBtns.append(coPlay, coSub);
        nodes.push(coCard, coBtns);
        if (ms.concertJingle || concertMsg) {
          const cm = el("p", concertMsg || t.concertDone, "dom-zviera-sprava");
          cm.dataset.concertDone = "1";
          nodes.push(cm);
        } else if (!coReady) {
          nodes.push(el("p", t.concertNeedMore, "kronika-poznamka"));
        }
      }

      body.replaceChildren(...nodes);
    }

    function render() {
      renderStatus();
      if (isStudio) {
        renderFree();
      } else {
        renderTabs();
        if (tab === "guided") renderGuided();
        else if (tab === "challenge") renderChallenge();
        else renderBakery();
      }
      if (activeCol >= 0) applyPlayheadDom(activeCol);
    }

    const hooks = {
      renderStatus,
      render,
      setFreeMsg(m, k) {
        freeMsg = m;
        freeMsgKind = k;
      },
      setStoryMsg(m) {
        storyMsg = m;
      },
      loadFreeSongAndSync(songObj) {
        if (isStudio && songObj) {
          loadFreeSong(songObj);
          syncCurrentToDraft();
        }
      },
    };
    sess.activeHooks = hooks;

    const onProfileChanged = () => {
      if (box.open && writeQueue && writeQueue.size() > 0) {
        setLastError("profile_mismatch");
        render();
      }
    };
    document.addEventListener("mesto:profil-zmeneny", onProfileChanged);

    closeX.addEventListener("click", () => box.close());
    doneBtn.addEventListener("click", () => box.close());
    box.addEventListener("close", () => {
      if (isStudio) {
        syncCurrentToDraft();
        const liveCanon = liveSongCanonical(currentState().priebeh, freeSongId);
        const draftCanon = canonicalSong(freeDrafts[freeSongId]);
        const hasQueueForSlot = Boolean(writeQueue && writeQueue.entries().some((e) => e?.meta?.slotId === freeSongId));
        if (dirtySlots.has(freeSongId) || hasQueueForSlot) {
          if (draftCanon !== liveCanon || hasQueueForSlot) dirtySlots.add(freeSongId);
          else dirtySlots.delete(freeSongId);
        }
        if (lockedNoticeShown) {
          sess.lockedNotice = "";
          sess.lockedSlotId = null;
        }
      } else {
        sess.storyDraft = storyDraft.slice();
      }
      if (sess.activeHooks === hooks) sess.activeHooks = null;
      document.removeEventListener("mesto:profil-zmeneny", onProfileChanged);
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
    if (focusStoryCard) {
      focusStoryCard = false;
      box.querySelector("[data-story-melody-card]")?.scrollIntoView({ block: "start" });
    }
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
    playInstrumentNote,
    playChord,
    playRhythmHit,
    playMelodyPreview,
    createTownPlayer,
    open,
    openStudio,
    close() { if (activeDialog?.open) activeDialog.close(); },
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoHudobnaSkola = MestoHudobnaSkola;
