"use strict";

/**
 * R14 · Vedecké laboratórium a Observatórium (Veža s kupolou, dom 09).
 * - Odomknutie 1.B: striktne po postavení kupoly 09 (bez plávajúcich špendlíkov na mape).
 * - 4 karty: Elektrický obvod, Hustota a kuchynské zmesi, Observatórium
 *   (8 planét, 8 fáz Mesiaca, simulátor ročných období a dňa/noci), Kniha objavov (12).
 * - 7 jazykov (SK, EN, DE, RU, zh-Hans, JA, HI), TTS cez MestoHlas, +0,00 MiB bitmapovej RAM.
 * - Prísne trvalé uloženie (lenTrvalo + znovaOverit) s banerom chyby a tlačidlom „Skúsiť uložiť znova“.
 */
const MestoLaboratorium = (() => {
  const COPY = {
    sk: {
      title: "Vedecké laboratórium",
      mapTitle: "Vedecké laboratórium (dom 09)",
      openBtn: "Otvoriť Laboratórium",
      bannerSub: "Objavy: {u}/12 · Veda: {s}",
      close: "Zavrieť",
      back: "Späť",
      tabs: { circuit: "⚡ Obvod", density: "💧 Hustota", observatory: "🔭 Vesmír", book: "📓 Objavy" },
      saveErr: "Nepodarilo sa uložiť. Úložisko môže byť plné.",
      retryBtn: "Skúsiť uložiť znova",
      whyLabel: "Prečo?",
      hypTitle: "🔬 Tipni si a over pokusom",
      hypDone: "Objavené!",
      hypOk: "Presne tak! Tvoj objav je uložený v Knihe objavov.",
      hypSaveFail: "Správna odpoveď! Objav sa ale zatiaľ nepodarilo uložiť — skús uložiť znova.",
      alreadyDiscovered: "Tento objav už máš v Knihe objavov.",
      cancelRetry: "Zrušiť pokus",
      profileErr: "V inej karte je aktívny iný hráč — zápis bol zastavený, tvoje objavy zostali v tejto karte.",
      steps: ["1. Čo sa stane?", "2. Vyskúšaj", "3. Pozri", "4. Prečo"],
      nextHypBtn: "Ďalší pokus →",
      youngGoalHint: "Tipni si odpoveď, potom vyskúšaj ovládanie nižšie a pozri sa!",
      deepTitle: "Hlbšie porovnanie (12–14 r.)",
      deepNotes: { circuit: "V sériovom obvode sa napätie delí medzi obe žiarovky (každá svieti slabšie). V paralelnom má každá vetva plné napätie zdroja.", density: "Hustota v g/cm³: korok 0,24 · olej 0,88 · ľad 0,92 · sladká voda 1,00 · vajce 1,06 · slaná voda 1,18 · železo 7,87.", observatory: "Slnko osvetľuje vždy polovicu Mesiaca aj Zeme. Sklon osi 23,5° mení uhol dopadu lúčov a dĺžku dňa (leto ~16 h, zima ~8 h)." },
      hypNo: "Nevadí — skús si nastaviť pokus nižšie a pozri, čo sa stane.",
      firstMilestone: "Nový míľnik v Kronike: Mladý vedec!",
      cirSwitch: "Spínač",
      cirOn: "Zapnutý",
      cirOff: "Vypnutý",
      cirModeLabel: "Zapojenie žiaroviek",
      cirModes: { single: "1 žiarovka", series: "2 za sebou", parallel: "2 vedľa seba" },
      cirMatLabel: "Materiál v obvode",
      mats: { copper: "Meď", iron: "Železo", graphite: "Grafit", wood: "Drevo", rubber: "Guma", plastic: "Plast" },
      cirLit: "Svieti! ({b}% jas)",
      cirOffState: "Nesvieti — obvod je otvorený",
      cirInsState: "Nesvieti — materiál nevedie prúd",
      cirWhyOpen: {
        lower: "Keď je spínač vypnutý, cesta pre elektrinu má medzeru a žiarovka zhasne.",
        upper: "Otvorený spínač preruší uzavretý elektrický obvod, takže prúd nemôže tiecť.",
      },
      cirWhyIns: {
        lower: "Tento materiál je izolant — elektrinu nepustí ďalej, preto nás chráni pred úrazom.",
        upper: "Izolanty (drevo, guma, plast) majú veľmi málo voľných nosičov náboja a bránia toku prúdu.",
      },
      cirWhySingle: {
        lower: "Celý obvod je spojený a prúd preteká cez vodič priamo do žiarovky.",
        upper: "V uzavretom obvode s vodičom poháňa napätie batérie elektrický prúd s plným jasom žiarovky.",
      },
      cirWhySeries: {
        lower: "Pri dvoch žiarovkách za sebou si delia energiu batérie, takže svietia slabšie.",
        upper: "V sériovom zapojení je napätie rozdelené medzi obe žiarovky a prúd je menší.",
      },
      cirWhyParallel: {
        lower: "Keď sú žiarovky vedľa seba, každá dostane plnú energiu a svietia obe naplno!",
        upper: "V paralelnom zapojení má každá vetva plné napätie zdroja, takže žiarovky svietia jasne.",
      },
      denSub: { density: "Hustota a plávanie", mixtures: "Kuchynské zmesi" },
      liqLabel: "Kvapalina",
      liqs: { fresh: "Sladká voda", salt: "Slaná voda", oil: "Olej" },
      objLabel: "Predmet",
      objs: { cork: "Korok", wood: "Drevo", ice: "Ľad", apple: "Jablko", egg: "Vajce", iron: "Železo" },
      denFloats: "Pláva na hladine!",
      denSinks: "Klesá ku dnu",
      denLightTag: "ľahšie než kvapalina",
      denHeavyTag: "ťažšie než kvapalina",
      denWhyFloat: {
        lower: "Tento predmet je vzhľadom na svoju veľkosť ľahší než kvapalina, preto ho voda nadnáša.",
        upper: "Hustota predmetu (ρ = {o}) je menšia než hustota kvapaliny (ρ = {l}), takže vztlaková sila preváži tiaž.",
      },
      denWhySink: {
        lower: "Tento predmet je hustejší a ťažší než rovnaký kúsok kvapaliny, preto klesne dole.",
        upper: "Hustota predmetu (ρ = {o}) je väčšia než hustota kvapaliny (ρ = {l}), preto sa potopí.",
      },
      mixLabel: "Pokus",
      mixBtn: "Zamiešať / Pridať",
      mixReset: "Od začiatku",
      mixes: { sugar: "Cukor + voda", oil_water: "Olej + voda", soda_lemon: "Sóda + citrón" },
      mixWhy: {
        sugar: [
          "Cukor ešte leží na dne pohára — zamiešaj ho a sleduj, čo sa stane.",
          "Cukor sa rozpustil na neviditeľné čiastočky a vznikol číry sladký roztok!",
        ],
        oil_water: [
          "Olej je ľahší než voda. Skús ich premiešať!",
          "Aj po zamiešaní sa olej znova vynesie hore — s vodou sa nemieša a tvorí dve vrstvy.",
        ],
        soda_lemon: [
          "Sóda čaká na dne. Pridaj citrónovú šťavu!",
          "Šumí to! Vzniká plyn oxid uhličitý (CO₂), ktorý tvorí veselé bublinky.",
        ],
      },
      obsSub: { planets: "Planéty", moon: "Mesiac", seasons: "Ročné obdobia" },
      planetYear: "Rok: {d} pozemských dní",
      planetTemp: "Teplota: {t}",
      planetRocky: "kamenná planéta",
      planetGas: "plynný / ľadový obor",
      planets: {
        mercury: ["Merkúr", "Najmenšia planéta a zároveň najbližšie k Slnku — nemá hustú atmosféru."],
        venus: ["Venuša", "Najhorúcejšia planéta! Husté oblaky na nej zadržiavajú teplo ako perina."],
        earth: ["Zem", "Náš domov s tekutou vodou, vzduchom na dýchanie a pestrým životom."],
        mars: ["Mars", "Červená planéta s najvyššou sopkou v celej Slnečnej sústave."],
        jupiter: ["Jupiter", "Najväčšia planéta — zmestilo by sa do nej vyše tisíc Zemí!"],
        saturn: ["Saturn", "Preslávený svojimi jasnými ľadovými a kamennými prstencami."],
        uranus: ["Urán", "Ľadový obor, ktorý sa po svojej dráhe gúľa takmer nabok."],
        neptune: ["Neptún", "Najvzdialenejšia planéta, kde fúkajú najsilnejšie vetry v sústave."],
      },
      moonPhases: ["Nov", "Dorastajúci kosáčik", "Prvá štvrť", "Dorastajúci Mesiac", "Spln", "Ubúdajúci Mesiac", "Posledná štvrť", "Ubúdajúci kosáčik"],
      moonIllum: "Osvetlené: {p}%",
      moonWhy: {
        lower: "Mesiac nesvieti sám — odráža slnečné svetlo a zo Zeme vidíme vždy inú časť osvetlenej strany.",
        upper: "Fázy Mesiaca vznikajú tým, ako Mesiac obieha okolo Zeme a mení sa uhol, pod ktorým Slnko osvetľuje jeho privrátenú stranu.",
      },
      seasonLabel: "Ročné obdobie (severná pologuľa)",
      seasons: { spring: "Jar", summer: "Leto", autumn: "Jeseň", winter: "Zima" },
      dayLabel: "Otočenie Zeme (denná doba)",
      daySlots: { noon: "12:00 Poludnie", dusk: "18:00 Súmrak", midnight: "00:00 Polnoc", dawn: "06:00 Úsvit" },
      dayLenInfo: "Deň: {d} h · Noc: {n} h · Sklon osi: 23,5°",
      seasonWhy: {
        spring: "Na jar je os Zeme natočená bokom k Slnku — deň a noc trvajú približne rovnako (12 h).",
        summer: "V lete sa severná pologuľa nakláňa k Slnku: lúče dopadajú kolmejšie, viac hrejú a deň trvá až 16 h!",
        autumn: "Na jeseň svieti Slnko opäť rovnomerne na obe pologule — nastáva rovnodennosť (12 h dňa aj noci).",
        winter: "V zime je severná pologuľa naklonená od Slnka: lúče sú šikmé, slabšie hrejú a noc trvá až 16 h.",
      },
      daySlotWhy: {
        noon: "Na poludnie je naše mesto otočené priamo k Slnku — je najteplejší čas dňa.",
        dusk: "Pri súmraku sa naše mesto otáča zo svetlej strany do tieňa Zeme.",
        midnight: "O polnoci sme na odvrátenej strane od Slnka v tieni Zeme, preto vidíme hviezdy.",
        dawn: "Na úsvite sa naše mesto znova otáča do slnečného svetla a začína nový deň.",
      },
      bookIntro: "Zbieraj objavy dvoma spôsobmi: pokusmi v laboratóriu alebo odpoveďami z prírodovedy, fyziky a chémie.",
      bookStat: "Objavené: {u}/12 · Vedecké odpovede v meste: {s}",
      bookFilters: { all: "Všetky", circuit: "Elektrina", density: "Hustota", observatory: "Vesmír", seasons: "Obdobia" },
      srcLab: "Pokus",
      srcSchool: "Škola",
      lockedHint: "Over pokus v laboratóriu alebo daj {n} správnych odpovedí z vedy v meste.",
      tryExpBtn: "Skúsiť pokus →",
      disc: {
        cir_closed: ["Uzavretý obvod", "Prúd potrebuje kruhovú cestu bez medzery.", "Elektrický prúd tečie iba v uzavretom obvode s napätím zdroja."],
        cir_conductor: ["Vodiče a izolanty", "Kovy a grafit vedú prúd, guma a drevo ho zastavia.", "Kovy majú voľné elektróny (vodiče), zatiaľ čo plast a guma sú izolanty."],
        cir_parallel: ["Paralelné zapojenie", "Žiarovky vedľa seba svietia obe naplno.", "Každá paralelná vetva má plné napätie batérie a funguje nezávisle."],
        den_ice: ["Prečo ľad pláva", "Ľad je ľahší než voda, ale v oleji klesne ku dnu.", "Zamrznutá voda sa roztiahne, takže ρ(ľadu)=0,92 < ρ(vody)=1,00, no > ρ(oleja)=0,88."],
        den_salt: ["Sila slanej vody", "V slanej vode sa nadnáša aj vajíčko!", "Soľ zvýši hustotu vody (1,18 g/cm³), preto vajíčko (1,06) vypláva."],
        mix_reaction: ["Bublinky CO₂", "Citrón so sódou spolu vyrobia šumivý plyn.", "Reakciou kyseliny citrónovej a hydrogénuhličitanu sodného vzniká CO₂."],
        obs_orbits: ["Obežné dráhy", "Všetkých 8 planét obieha okolo nášho Slnka.", "Gravitácia Slnka drží planéty na takmer kruhových eliptických dráhach."],
        obs_gas: ["Kamenné a plynné svety", "Prvé 4 planéty sú skalnaté, ďalšie 4 sú obry.", "Vnútorné planéty tvoria horniny a kovy; vonkajšie sú plynné alebo ľadové obry."],
        obs_moon: ["Fázy Mesiaca", "Slnko vždy svieti na polovicu Mesiaca — pri splne vidíme celú túto jasnú stranu.", "Slnko osvetľuje vždy polovicu Mesiaca; pri splne leží Zem medzi Slnkom a Mesiacom, takže zo Zeme vidíme celý osvetlený kotúč."],
        sea_daynight: ["Striedanie dňa a noci", "Zem sa raz za deň otočí okolo vlastnej osi.", "Rotácia Zeme (24 h) strieda osvetlenú dennú a tienistú nočnú pologuľu."],
        sea_tilt: ["Sklon zemskej osi", "Ročné obdobia spôsobuje naklonenie Zeme (23,5°).", "Keby os nebola naklonená, leto a zima by sa vôbec nestriedali."],
        sea_daylen: ["Dĺžka dňa a noci", "V lete svieti slnko dlhšie než v zime.", "Pri naklonení k Slnku strávi severná pologuľa vo svetle až 16 h, v zime len 8 h."],
      },
      hyps: {
        cir_closed: ["Čo sa stane, keď vypneme spínač?", ["Žiarovka svieti silnejšie", "Žiarovka zhasne", "Pribudne druhá žiarovka"]],
        cir_conductor: ["Ktorý materiál rozsvieti žiarovku?", ["Meď", "Drevo", "Guma"]],
        cir_parallel: ["Kedy svietia 2 žiarovky jasnejšie?", ["Keď je spínač vypnutý", "Keď sú za sebou", "Keď sú vedľa seba"]],
        den_ice: ["Čo spraví kocka ľadu v oleji?", ["Vyskočí von", "Klesne ku dnu", "Rozsvieti sa"]],
        den_salt: ["Kde bude vajce plávať?", ["V slanej vode", "V oleji", "Nikde"]],
        mix_reaction: ["Čo vznikne zo sódy a citróna?", ["Ľad", "Olejová vrstva", "Bublinky CO₂"]],
        obs_orbits: ["Okolo čoho obiehajú planéty?", ["Okolo Slnka", "Okolo Mesiaca", "Okolo Zeme"]],
        obs_gas: ["Ktorá planéta má slávne prstence?", ["Merkúr", "Saturn", "Mars"]],
        obs_moon: ["Kedy vidíme celý mesačný kotúč osvetlený?", ["Pri nove", "V prvej štvrti", "Pri splne"]],
        sea_daynight: ["Prečo je v noci tma?", ["Naša strana je v tieni Zeme", "Slnko zhasne", "Mraky zakryjú vesmír"]],
        sea_tilt: ["Prečo sa strieda leto a zima?", ["Slnko mení farbu", "Os Zeme je naklonená 23,5°", "Mesiac chladí more"]],
        sea_daylen: ["Kedy je u nás najdlhší deň?", ["V zime", "Na jar", "V lete"]],
      },
      saveErrTarget: "Nepodarilo sa uložiť ({target}). Úložisko môže byť plné.",
      herbs: { lavender: "Levanduľa", rosemary: "Rozmarín", mint: "Mäta", chamomile: "Rumanček" },
      babkaTitle: "Babkin bylinkový pokus",
      babkaIntro: "Vyber si bylinku a ulož svoj pokus spolu s vybranou kuchynskou zmesou!",
      babkaHerbLabel: "Vyber bylinku",
      babkaMixSummary: "Zmes: {mix}",
      babkaSaveBtn: "🌿 Uložiť babkin pokus",
      babkaSavedMsg: "Uložené! Teraz ho vidíš v Knihe receptov aj v Kronike.",
      babkaTarget: "Babkin pokus",
      kapitanTitle: "Kapitánova nočná navigácia",
      kapitanIntro: "Vyber fázu Mesiaca a planétu na oblohe pre bezpečnú nočnú plavbu.",
      kapitanSummary: "Zvolený kurz: {moon} · {planet}",
      kapitanPlanetLabel: "Navigačná planéta",
      kapitanSaveBtn: "⚓ Uložiť kapitánov záznam",
      kapitanSavedMsg: "Uložené! Teraz ho vidíš pri Glóbuse aj v Kronike.",
      kapitanTarget: "Kapitánov záznam",
      storyKronikaBtn: "📖 Pozrieť v Kronike",
    },
    en: {
      title: "Science Lab",
      mapTitle: "Science Lab (house 09)",
      openBtn: "Open Science Lab",
      bannerSub: "Discoveries: {u}/12 · Science: {s}",
      close: "Close",
      back: "Back",
      tabs: { circuit: "⚡ Circuit", density: "💧 Density", observatory: "🔭 Space", book: "📓 Discoveries" },
      saveErr: "Could not save. Storage may be full.",
      retryBtn: "Try saving again",
      whyLabel: "Why?",
      hypTitle: "🔬 Predict & test",
      hypDone: "Discovered!",
      hypOk: "Spot on! Your discovery is saved in your Discovery Book.",
      hypSaveFail: "Right answer! The discovery could not be saved yet — try saving again.",
      alreadyDiscovered: "This discovery is already in your Discovery Book.",
      cancelRetry: "Cancel",
      profileErr: "Another player is active in another tab — saving was stopped, and your discoveries stayed in this tab.",
      steps: ["1. Predict", "2. Try it", "3. Look", "4. Why"],
      nextHypBtn: "Next experiment →",
      youngGoalHint: "Pick a guess, then try the controls below and watch!",
      deepTitle: "Deeper comparison (12–14 y)",
      deepNotes: { circuit: "In series, voltage splits across bulbs so each shines dimmer. In parallel, every branch gets full source voltage.", density: "Density in g/cm³: cork 0.24 · oil 0.88 · ice 0.92 · fresh water 1.00 · egg 1.06 · salt water 1.18 · iron 7.87.", observatory: "The Sun always lights half the Moon. Earth’s 23.5° axial tilt shifts solar angle and daylight length (~16 h summer, ~8 h winter)." },
      hypNo: "Nice try — adjust the experiment below and watch what happens.",
      firstMilestone: "New Chronicle milestone: Young Scientist!",
      cirSwitch: "Switch",
      cirOn: "On",
      cirOff: "Off",
      cirModeLabel: "Bulb wiring",
      cirModes: { single: "1 bulb", series: "2 in series", parallel: "2 parallel" },
      cirMatLabel: "Material in circuit",
      mats: { copper: "Copper", iron: "Iron", graphite: "Graphite", wood: "Wood", rubber: "Rubber", plastic: "Plastic" },
      cirLit: "Lit! ({b}% bright)",
      cirOffState: "Off — circuit is open",
      cirInsState: "Off — material blocks current",
      cirWhyOpen: {
        lower: "When the switch is off, there is a gap in the loop so electricity stops.",
        upper: "An open switch breaks the closed circuit, stopping electric current from flowing.",
      },
      cirWhyIns: {
        lower: "This material is an insulator — it blocks electricity to keep us safe.",
        upper: "Insulators (wood, rubber, plastic) lack free charge carriers and stop the current.",
      },
      cirWhySingle: {
        lower: "The loop is closed and electricity flows smoothly through the conductor to the bulb.",
        upper: "In a closed loop with a conductor, battery voltage drives full current through the bulb.",
      },
      cirWhySeries: {
        lower: "With two bulbs in a row, they share the battery's energy and glow dimmer.",
        upper: "In series wiring, voltage is split across both bulbs, lowering the current and brightness.",
      },
      cirWhyParallel: {
        lower: "Side by side, each bulb gets full energy and both shine brightly!",
        upper: "In parallel wiring, each branch receives full source voltage so both bulbs stay bright.",
      },
      denSub: { density: "Density & floating", mixtures: "Kitchen mixtures" },
      liqLabel: "Liquid",
      liqs: { fresh: "Fresh water", salt: "Salt water", oil: "Oil" },
      objLabel: "Object",
      objs: { cork: "Cork", wood: "Wood", ice: "Ice", apple: "Apple", egg: "Egg", iron: "Iron" },
      denFloats: "It floats!",
      denSinks: "It sinks to the bottom",
      denLightTag: "lighter than liquid",
      denHeavyTag: "heavier than liquid",
      denWhyFloat: {
        lower: "For its size, this object is lighter than the liquid, so it gets pushed up to float.",
        upper: "The object's density (ρ = {o}) is lower than the liquid's (ρ = {l}), so buoyancy wins.",
      },
      denWhySink: {
        lower: "For its size, this object is heavier than the liquid, so it sinks downward.",
        upper: "The object's density (ρ = {o}) exceeds the liquid's (ρ = {l}), so gravity pulls it down.",
      },
      mixLabel: "Experiment",
      mixBtn: "Mix / Add",
      mixReset: "Reset",
      mixes: { sugar: "Sugar + water", oil_water: "Oil + water", soda_lemon: "Soda + lemon" },
      mixWhy: {
        sugar: [
          "The sugar sits on the bottom — stir it in and watch carefully.",
          "The sugar dissolved into tiny invisible pieces, making a clear sweet solution!",
        ],
        oil_water: [
          "Oil is lighter than water. Try stirring them together!",
          "Even after stirring, oil rises back up — oil and water form two separate layers.",
        ],
        soda_lemon: [
          "Baking soda is ready. Pour in lemon juice!",
          "Fizz! The reaction makes carbon dioxide (CO₂) gas bubbles.",
        ],
      },
      obsSub: { planets: "Planets", moon: "Moon", seasons: "Seasons" },
      planetYear: "Year: {d} Earth days",
      planetTemp: "Temp: {t}",
      planetRocky: "rocky planet",
      planetGas: "gas / ice giant",
      planets: {
        mercury: ["Mercury", "Smallest planet and closest to the Sun, with almost no atmosphere."],
        venus: ["Venus", "Hottest planet! Thick clouds trap heat like a heavy blanket."],
        earth: ["Earth", "Our home world with liquid water, fresh air, and living nature."],
        mars: ["Mars", "The red planet with the tallest volcano in our Solar System."],
        jupiter: ["Jupiter", "Largest planet — more than a thousand Earths could fit inside!"],
        saturn: ["Saturn", "Famous for its bright icy and rocky rings."],
        uranus: ["Uranus", "An ice giant that spins almost sideways along its orbit."],
        neptune: ["Neptune", "Farthest planet from the Sun with the fastest winds."],
      },
      moonPhases: ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"],
      moonIllum: "Lit: {p}%",
      moonWhy: {
        lower: "The Moon reflects sunlight — as it moves around Earth we see different lit slices.",
        upper: "Moon phases happen because the Sun lights half the Moon while its angle relative to Earth changes.",
      },
      seasonLabel: "Season (Northern Hemisphere)",
      seasons: { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" },
      dayLabel: "Earth rotation (time of day)",
      daySlots: { noon: "12:00 Noon", dusk: "18:00 Dusk", midnight: "00:00 Midnight", dawn: "06:00 Dawn" },
      dayLenInfo: "Day: {d} h · Night: {n} h · Axis tilt: 23.5°",
      seasonWhy: {
        spring: "In spring Earth's axis points sideways to the Sun — day and night are nearly equal (12 h).",
        summer: "In summer the northern half leans toward the Sun: rays hit steeper, warm more, and days last ~16 h!",
        autumn: "In autumn sunlight falls evenly again — an equinox with about 12 h of day and 12 h of night.",
        winter: "In winter the northern half leans away from the Sun: rays hit slanted and nights stretch to ~16 h.",
      },
      daySlotWhy: {
        noon: "At noon your town faces straight toward the Sun — the brightest part of the day.",
        dusk: "At dusk Earth turns your town from the sunlit side into shadow.",
        midnight: "At midnight you are on Earth's shadowed side away from the Sun, seeing the stars.",
        dawn: "At dawn your town rotates back into warm sunlight for a brand-new day.",
      },
      bookIntro: "Unlock discoveries in two ways: by testing experiments or solving science questions in town.",
      bookStat: "Discovered: {u}/12 · Science answers in town: {s}",
      bookFilters: { all: "All", circuit: "Electricity", density: "Density", observatory: "Space", seasons: "Seasons" },
      srcLab: "Lab",
      srcSchool: "School",
      lockedHint: "Test it in the lab or answer {n} science questions right in town.",
      tryExpBtn: "Try experiment →",
      disc: {
        cir_closed: ["Closed circuit", "Current needs an unbroken loop.", "Electric current only flows through a closed loop powered by a source."],
        cir_conductor: ["Conductors & insulators", "Metals and graphite pass current; rubber and wood stop it.", "Conductors have free charge carriers; insulators block electric flow."],
        cir_parallel: ["Parallel wiring", "Bulbs side by side both shine brightly.", "Each parallel branch receives full source voltage independently."],
        den_ice: ["Why ice floats", "Ice floats on water, yet sinks in lighter oil.", "Freezing expands water: ρ(ice)=0.92 < ρ(water)=1.00, yet > ρ(oil)=0.88."],
        den_salt: ["Salty buoyancy", "Salt water lifts an egg right up!", "Dissolved salt increases density (1.18 g/cm³), making the egg (1.06) float."],
        mix_reaction: ["CO₂ bubbles", "Lemon and baking soda fizz into gas.", "Citric acid reacts with baking soda to release carbon dioxide gas."],
        obs_orbits: ["Planetary orbits", "All 8 planets travel around the Sun.", "The Sun's gravity keeps each planet moving along its elliptical orbit."],
        obs_gas: ["Rocky & giant worlds", "The inner 4 planets are rocky; the outer 4 are giants.", "Inner planets are dense rock and metal; outer ones are gas or ice giants."],
        obs_moon: ["Moon phases", "Sunlight always lights half the Moon — at Full Moon we see that whole bright face.", "The Sun always lights half of the Moon; at Full Moon Earth is between the Sun and Moon so we see the entire lit disc."],
        sea_daynight: ["Day and night", "Earth spins once every 24 hours.", "Earth's rotation carries each town from sunlit day into dark night."],
        sea_tilt: ["Earth's tilted axis", "A 23.5° tilt gives us the seasons.", "Without axial tilt, summer and winter would never take turns."],
        sea_daylen: ["Day length", "Summer days are much longer than winter days.", "Tilting toward the Sun stretches daylight to ~16 h; winter shrinks it to ~8 h."],
      },
      hyps: {
        cir_closed: ["What happens when the switch opens?", ["The bulb shines brighter", "The bulb turns off", "A second bulb appears"]],
        cir_conductor: ["Which material lights the bulb?", ["Copper", "Wood", "Rubber"]],
        cir_parallel: ["When do 2 bulbs glow brightest?", ["Switch turned off", "Wired in series", "Wired in parallel"]],
        den_ice: ["What does ice do in oil?", ["Floats on top", "Sinks to the bottom", "Glows"]],
        den_salt: ["Where will an egg float?", ["In salt water", "In oil", "Nowhere"]],
        mix_reaction: ["What do soda and lemon make?", ["Ice", "Oil layers", "CO₂ bubbles"]],
        obs_orbits: ["What do the planets orbit?", ["The Sun", "The Moon", "Earth"]],
        obs_gas: ["Which planet has famous rings?", ["Mercury", "Saturn", "Mars"]],
        obs_moon: ["When do we see the whole face of the Moon lit?", ["New Moon", "First Quarter", "Full Moon"]],
        sea_daynight: ["Why is it dark at night?", ["Our side is in Earth's shadow", "The Sun turns off", "Clouds cover space"]],
        sea_tilt: ["Why do seasons change?", ["The Sun changes colour", "Earth's axis tilts 23.5°", "The Moon cools the sea"]],
        sea_daylen: ["When is the longest day?", ["Winter", "Spring", "Summer"]],
      },
      saveErrTarget: "Could not save ({target}). Storage may be full.",
      herbs: { lavender: "Lavender", rosemary: "Rosemary", mint: "Mint", chamomile: "Chamomile" },
      babkaTitle: "Grandma's herb experiment",
      babkaIntro: "Pick a herb and save your experiment together with your chosen kitchen mixture!",
      babkaHerbLabel: "Choose a herb",
      babkaMixSummary: "Mixture: {mix}",
      babkaSaveBtn: "🌿 Save Grandma's note",
      babkaSavedMsg: "Saved! You can now see it in the Cookbook and the Chronicle.",
      babkaTarget: "Grandma's experiment",
      kapitanTitle: "Captain's night navigation",
      kapitanIntro: "Choose a Moon phase and a guide planet for a safe night voyage.",
      kapitanSummary: "Chosen course: {moon} · {planet}",
      kapitanPlanetLabel: "Guide planet",
      kapitanSaveBtn: "⚓ Save captain's log",
      kapitanSavedMsg: "Saved! You can now see it on the Globe and in the Chronicle.",
      kapitanTarget: "Captain's log",
      storyKronikaBtn: "📖 Open Chronicle",
    },
    de: {
      title: "Forschungslabor",
      mapTitle: "Forschungslabor (Haus 09)",
      openBtn: "Labor öffnen",
      bannerSub: "Entdeckungen: {u}/12 · Wissen: {s}",
      close: "Schließen",
      back: "Zurück",
      tabs: { circuit: "⚡ Strom", density: "💧 Dichte", observatory: "🔭 All", book: "📓 Funde" },
      saveErr: "Speichern fehlgeschlagen. Der Speicher ist vielleicht voll.",
      retryBtn: "Erneut speichern",
      whyLabel: "Warum?",
      hypTitle: "🔬 Vermute & teste",
      hypDone: "Entdeckt!",
      hypOk: "Genau richtig! Deine Entdeckung steht jetzt im Entdeckerbuch.",
      hypSaveFail: "Richtige Antwort! Die Entdeckung konnte noch nicht gespeichert werden — versuche es erneut.",
      alreadyDiscovered: "Diese Entdeckung steht schon im Entdeckerbuch.",
      cancelRetry: "Abbrechen",
      profileErr: "In einem anderen Tab ist ein anderer Spieler aktiv — das Speichern wurde gestoppt, deine Entdeckungen bleiben in diesem Tab.",
      steps: ["1. Vermute", "2. Teste", "3. Schau", "4. Warum"],
      nextHypBtn: "Nächster Versuch →",
      youngGoalHint: "Rate erst, dann probiere die Steuerung unten aus!",
      deepTitle: "Tieferer Vergleich (12–14 J.)",
      deepNotes: { circuit: "In Reihe teilt sich die Spannung auf beide Lampen. Parallel erhält jeder Zweig die volle Quellenspannung.", density: "Dichte in g/cm³: Kork 0,24 · Öl 0,88 · Eis 0,92 · Süßwasser 1,00 · Ei 1,06 · Salzwasser 1,18 · Eisen 7,87.", observatory: "Die Sonne beleuchtet stets den halben Mond. Die Achsneigung von 23,5° ändert Sonnenwinkel und Tageslänge (~16 h / ~8 h)." },
      hypNo: "Kein Problem — teste es unten im Versuch und schau genau hin.",
      firstMilestone: "Neuer Chronik-Meilenstein: Junger Forscher!",
      cirSwitch: "Schalter",
      cirOn: "An",
      cirOff: "Aus",
      cirModeLabel: "Schaltung",
      cirModes: { single: "1 Lampe", series: "2 in Reihe", parallel: "2 parallel" },
      cirMatLabel: "Material im Kreis",
      mats: { copper: "Kupfer", iron: "Eisen", graphite: "Graphit", wood: "Holz", rubber: "Gummi", plastic: "Plastik" },
      cirLit: "Leuchtet! ({b}%)",
      cirOffState: "Aus — Stromkreis offen",
      cirInsState: "Aus — Material isoliert",
      cirWhyOpen: {
        lower: "Bei offenem Schalter gibt es eine Lücke im Kreis und das Licht geht aus.",
        upper: "Ein offener Schalter unterbricht den geschlossenen Stromkreis, es fließt kein Strom.",
      },
      cirWhyIns: {
        lower: "Dieses Material ist ein Isolator — es lässt keinen Strom durch und schützt uns.",
        upper: "Isolatoren (Holz, Gummi, Plastik) besitzen kaum freie Ladungsträger.",
      },
      cirWhySingle: {
        lower: "Der Kreis ist geschlossen und Strom fließt über den Leiter zur Lampe.",
        upper: "Im geschlossenen Stromkreis treibt die Batteriespannung den vollen Strom durch die Lampe.",
      },
      cirWhySeries: {
        lower: "Zwei Lampen hintereinander teilen sich die Energie und leuchten schwächer.",
        upper: "In einer Reihenschaltung teilt sich die Spannung auf beide Lampen auf.",
      },
      cirWhyParallel: {
        lower: "Nebeneinander bekommt jede Lampe die volle Energie und leuchtet hell!",
        upper: "In einer Parallelschaltung liegt an jedem Zweig die volle Quellenspannung an.",
      },
      denSub: { density: "Dichte & Schwimmen", mixtures: "Küchenversuche" },
      liqLabel: "Flüssigkeit",
      liqs: { fresh: "Süßwasser", salt: "Salzwasser", oil: "Öl" },
      objLabel: "Gegenstand",
      objs: { cork: "Kork", wood: "Holz", ice: "Eis", apple: "Apfel", egg: "Ei", iron: "Eisen" },
      denFloats: "Es schwimmt!",
      denSinks: "Es sinkt zu Boden",
      denLightTag: "leichter als Flüssigkeit",
      denHeavyTag: "schwerer als Flüssigkeit",
      denWhyFloat: {
        lower: "Dieser Gegenstand ist für seine Größe leichter als die Flüssigkeit.",
        upper: "Die Dichte (ρ = {o}) ist kleiner als die der Flüssigkeit (ρ = {l}) — der Auftrieb gewinnt.",
      },
      denWhySink: {
        lower: "Für seine Größe ist er schwerer als die Flüssigkeit und sinkt nach unten.",
        upper: "Die Dichte (ρ = {o}) übersteigt die der Flüssigkeit (ρ = {l}), deshalb sinkt er.",
      },
      mixLabel: "Versuch",
      mixBtn: "Mischen / Zugeben",
      mixReset: "Zurücksetzen",
      mixes: { sugar: "Zucker + Wasser", oil_water: "Öl + Wasser", soda_lemon: "Natron + Zitrone" },
      mixWhy: {
        sugar: ["Der Zucker liegt noch unten — rühre ihn um!", "Der Zucker löst sich vollständig zu einer klaren, süßen Lösung!"],
        oil_water: ["Öl ist leichter als Wasser. Versuch sie zu mischen!", "Nach dem Rühren steigt Öl wieder auf — es entstehen zwei Schichten."],
        soda_lemon: ["Natron wartet im Glas. Gib Zitronensaft dazu!", "Es sprudelt! Es entsteht Kohlendioxid-Gas (CO₂)."],
      },
      obsSub: { planets: "Planeten", moon: "Mond", seasons: "Jahreszeiten" },
      planetYear: "Jahr: {d} Erdtage",
      planetTemp: "Temperatur: {t}",
      planetRocky: "Gesteinsplanet",
      planetGas: "Gas- / Eisriese",
      planets: {
        mercury: ["Merkur", "Der kleinste und sonnennächste Planet — fast ohne Atmosphäre."],
        venus: ["Venus", "Der heißeste Planet! Dichte Wolken halten die Wärme fest."],
        earth: ["Erde", "Unsere Heimat mit flüssigem Wasser, Luft und vielfältigem Leben."],
        mars: ["Mars", "Der rote Planet mit dem höchsten Vulkan im Sonnensystem."],
        jupiter: ["Jupiter", "Der größte Planet — über tausend Erden hätten Platz!"],
        saturn: ["Saturn", "Berühmt für seine hellen Ringe aus Eis und Gestein."],
        uranus: ["Uranus", "Ein Eisriese, der fast seitlich auf seiner Bahn rollt."],
        neptune: ["Neptun", "Der äußerste Planet mit den stärksten Winden."],
      },
      moonPhases: ["Neumond", "Zunehmende Sichel", "Erstes Viertel", "Zunehmender Mond", "Vollmond", "Abnehmender Mond", "Letztes Viertel", "Abnehmende Sichel"],
      moonIllum: "Beleuchtet: {p}%",
      moonWhy: {
        lower: "Der Mond spiegelt Sonnenlicht — auf seiner Bahn sehen wir mal mehr, mal weniger.",
        upper: "Mondphasen entstehen durch den wechselnden Winkel zwischen Sonne, Erde und Mond.",
      },
      seasonLabel: "Jahreszeit (Nordhalbkugel)",
      seasons: { spring: "Frühling", summer: "Sommer", autumn: "Herbst", winter: "Winter" },
      dayLabel: "Erddrehung (Tageszeit)",
      daySlots: { noon: "12:00 Mittag", dusk: "18:00 Abend", midnight: "00:00 Nacht", dawn: "06:00 Morgen" },
      dayLenInfo: "Tag: {d} h · Nacht: {n} h · Achse: 23,5°",
      seasonWhy: {
        spring: "Im Frühling steht die Erdachse seitlich zur Sonne — Tag und Nacht dauern je etwa 12 h.",
        summer: "Im Sommer neigt sich die Nordhalbkugel zur Sonne: steile Strahlen wärmen stark und der Tag dauert ~16 h!",
        autumn: "Im Herbst trifft das Licht wieder gleichmäßig auf beide Hälften (12 h Tag / 12 h Nacht).",
        winter: "Im Winter neigt sich der Norden weg: flache Strahlen wärmen wenig und die Nacht dauert ~16 h.",
      },
      daySlotWhy: {
        noon: "Mittags zeigt unsere Stadt direkt zur Sonne — es ist am hellsten.",
        dusk: "Abends dreht sich unsere Stadt in den Erdschatten.",
        midnight: "Um Mitternacht sind wir im Erdschatten und sehen die Sterne.",
        dawn: "Morgens drehen wir uns zurück ins Sonnenlicht.",
      },
      bookIntro: "Sammle Entdeckungen durch Versuche im Labor oder richtige Antworten in der Stadt.",
      bookStat: "Entdeckt: {u}/12 · Wissenschaftsantworten: {s}",
      bookFilters: { all: "Alle", circuit: "Strom", density: "Dichte", observatory: "Weltall", seasons: "Zeiten" },
      srcLab: "Versuch",
      srcSchool: "Schule",
      lockedHint: "Teste den Versuch oder löse {n} Wissenschaftsfragen richtig.",
      tryExpBtn: "Zum Versuch →",
      disc: {
        cir_closed: ["Geschlossener Kreis", "Strom braucht einen Kreis ohne Lücke.", "Strom fließt nur in einem geschlossenen Stromkreis."],
        cir_conductor: ["Leiter & Isolatoren", "Metalle leiten, Gummi und Holz stoppen.", "Leiter haben freie Ladungen, Isolatoren blockieren den Strom."],
        cir_parallel: ["Parallelschaltung", "Beide Lampen leuchten gleich hell.", "Jeder Parallelzweig erhält die volle Spannung."],
        den_ice: ["Eis schwimmt", "Eis schwimmt in Wasser, sinkt aber in Öl.", "ρ(Eis)=0,92 < ρ(Wasser)=1,00, aber > ρ(Öl)=0,88."],
        den_salt: ["Kraft des Salzwassers", "Im Salzwasser schwimmt sogar ein Ei!", "Salz erhöht die Dichte (1,18 g/cm³), sodass das Ei (1,06) aufsteigt."],
        mix_reaction: ["CO₂-Sprudel", "Zitrone und Natron erzeugen Gas.", "Zitronensäure und Natron setzen Kohlendioxid frei."],
        obs_orbits: ["Umlaufbahnen", "Alle 8 Planeten umkreisen die Sonne.", "Die Schwerkraft der Sonne hält die Planeten auf ihrer Bahn."],
        obs_gas: ["Stein & Gasriesen", "Innen 4 Gesteinsplaneten, außen 4 Riesen.", "Innere Planeten bestehen aus Fels, äußere aus Gas oder Eis."],
        obs_moon: ["Mondphasen", "Die Sonne beleuchtet immer die Hälfte — bei Vollmond sehen wir diese ganze helle Seite.", "Die Sonne beleuchtet stets eine Mondhälfte; bei Vollmond sehen wir von der Erde die ganze beleuchtete Scheibe."],
        sea_daynight: ["Tag und Nacht", "Die Erde dreht sich in 24 Stunden.", "Die Rotation wechselt Tagseite und Nachtschatten ab."],
        sea_tilt: ["Neigung der Erdachse", "23,5° sorgen für die Jahreszeiten.", "Ohne Achsneigung gäbe es keinen Wechsel von Sommer und Winter."],
        sea_daylen: ["Tageslänge", "Im Sommer ist der Tag länger als im Winter.", "Im Sommer sind es rund 16 h Licht, im Winter nur etwa 8 h."],
      },
      hyps: {
        cir_closed: ["Was passiert beim Öffnen des Schalters?", ["Lampe wird heller", "Lampe geht aus", "Zweite Lampe erscheint"]],
        cir_conductor: ["Welches Material leitet Strom?", ["Kupfer", "Holz", "Gummi"]],
        cir_parallel: ["Wann leuchten 2 Lampen am hellsten?", ["Schalter aus", "In Reihe", "Parallel"]],
        den_ice: ["Was tut Eis in Öl?", ["Schwimmt oben", "Sinkt ab", "Leuchtet"]],
        den_salt: ["Wo schwimmt ein Ei?", ["Im Salzwasser", "Im Öl", "Nirgends"]],
        mix_reaction: ["Was entsteht aus Natron & Zitrone?", ["Eis", "Ölschicht", "CO₂-Blasen"]],
        obs_orbits: ["Was umkreisen die Planeten?", ["Die Sonne", "Den Mond", "Die Erde"]],
        obs_gas: ["Welcher Planet hat berühmte Ringe?", ["Merkur", "Saturn", "Mars"]],
        obs_moon: ["Wann sehen wir die ganze Mondscheibe beleuchtet?", ["Neumond", "Erstes Viertel", "Vollmond"]],
        sea_daynight: ["Warum ist es nachts dunkel?", ["Wir sind im Erdschatten", "Sonne geht aus", "Wolken verdecken alles"]],
        sea_tilt: ["Warum wechseln Jahreszeiten?", ["Sonne ändert Farbe", "Erdachse 23,5° geneigt", "Mond kühlt das Meer"]],
        sea_daylen: ["Wann ist der längste Tag?", ["Winter", "Frühling", "Sommer"]],
      },
      saveErrTarget: "Speichern fehlgeschlagen ({target}). Der Speicher ist vielleicht voll.",
      herbs: { lavender: "Lavendel", rosemary: "Rosmarin", mint: "Minze", chamomile: "Kamille" },
      babkaTitle: "Omas Kräuterversuch",
      babkaIntro: "Wähle ein Kraut und speichere deinen Versuch zusammen mit der gewählten Küchenmischung!",
      babkaHerbLabel: "Kraut wählen",
      babkaMixSummary: "Mischung: {mix}",
      babkaSaveBtn: "🌿 Omas Versuch speichern",
      babkaSavedMsg: "Gespeichert! Jetzt im Kochbuch und in der Chronik zu sehen.",
      babkaTarget: "Omas Versuch",
      kapitanTitle: "Nachtnavigation des Kapitäns",
      kapitanIntro: "Wähle eine Mondphase und einen Leitplaneten für eine sichere Nachtfahrt.",
      kapitanSummary: "Gewählter Kurs: {moon} · {planet}",
      kapitanPlanetLabel: "Leitplanet",
      kapitanSaveBtn: "⚓ Logbuch speichern",
      kapitanSavedMsg: "Gespeichert! Jetzt auf dem Globus und in der Chronik zu sehen.",
      kapitanTarget: "Kurs des Kapitäns",
      storyKronikaBtn: "📖 Zur Chronik",
    },
    ru: {
      title: "Научная лаборатория",
      mapTitle: "Научная лаборатория (дом 09)",
      openBtn: "Открыть лабораторию",
      bannerSub: "Открытия: {u}/12 · Наука: {s}",
      close: "Закрыть",
      back: "Назад",
      tabs: { circuit: "⚡ Ток", density: "💧 Плотность", observatory: "🔭 Космос", book: "📓 Книга" },
      saveErr: "Не удалось сохранить. Память может быть заполнена.",
      retryBtn: "Повторить",
      whyLabel: "Почему?",
      hypTitle: "🔬 Предположи и проверь",
      hypDone: "Открыто!",
      hypOk: "Точно! Открытие записано в Книгу открытий.",
      hypSaveFail: "Верный ответ! Но открытие пока не сохранилось — попробуй сохранить снова.",
      alreadyDiscovered: "Это открытие уже есть в Книге открытий.",
      cancelRetry: "Отмена",
      profileErr: "В другой вкладке активен другой игрок — запись остановлена, твои открытия сохранены в этой вкладке.",
      steps: ["1. Что будет?", "2. Попробуй", "3. Посмотри", "4. Почему"],
      nextHypBtn: "Следующий опыт →",
      youngGoalHint: "Сначала угадай, а потом проверь с помощью кнопок ниже!",
      deepTitle: "Сравнение поглубже (12–14 лет)",
      deepNotes: { circuit: "При последовательном соединении напряжение делится. При параллельном каждая ветвь получает полное напряжение.", density: "Плотность (г/см³): пробка 0,24 · масло 0,88 · лёд 0,92 · пресная вода 1,00 · яйцо 1,06 · солёная вода 1,18 · железо 7,87.", observatory: "Солнце всегда освещает половину Луны. Наклон оси 23,5° меняет угол лучей и длину дня (~16 ч летом, ~8 ч зимой)." },
      hypNo: "Не страшно — проверь опыт ниже и посмотри, что получится.",
      firstMilestone: "Новое достижение в Хронике: Юный учёный!",
      cirSwitch: "Выключатель",
      cirOn: "Вкл.",
      cirOff: "Выкл.",
      cirModeLabel: "Схема ламп",
      cirModes: { single: "1 лампа", series: "2 подряд", parallel: "2 параллельно" },
      cirMatLabel: "Материал в цепи",
      mats: { copper: "Медь", iron: "Железо", graphite: "Графит", wood: "Дерево", rubber: "Резина", plastic: "Пластик" },
      cirLit: "Горит! ({b}%)",
      cirOffState: "Не горит — цепь разомкнута",
      cirInsState: "Не горит — изолятор",
      cirWhyOpen: {
        lower: "Когда выключатель разомкнут, в цепи появляется разрыв и лампа гаснет.",
        upper: "Разомкнутый выключатель прерывает замкнутую цепь — ток не течёт.",
      },
      cirWhyIns: {
        lower: "Этот материал не пропускает ток — так он защищает нас.",
        upper: "Изоляторы (дерево, резина, пластик) не содержат свободных носителей заряда.",
      },
      cirWhySingle: {
        lower: "Цепь замкнута, и ток через проводник зажигает лампочку.",
        upper: "В замкнутой цепи напряжение батареи создаёт полный ток через лампу.",
      },
      cirWhySeries: {
        lower: "Две лампы подряд делят энергию и светят слабее.",
        upper: "При последовательном соединении напряжение делится между лампами.",
      },
      cirWhyParallel: {
        lower: "Параллельно каждая лампа получает полную энергию и светит ярко!",
        upper: "В параллельных ветвях действует полное напряжение источника.",
      },
      denSub: { density: "Плотность и плавание", mixtures: "Опыты на кухне" },
      liqLabel: "Жидкость",
      liqs: { fresh: "Пресная вода", salt: "Солёная вода", oil: "Масло" },
      objLabel: "Предмет",
      objs: { cork: "Пробка", wood: "Дерево", ice: "Лёд", apple: "Яблоко", egg: "Яйцо", iron: "Железо" },
      denFloats: "Плавает!",
      denSinks: "Тонет ко дну",
      denLightTag: "легче жидкости",
      denHeavyTag: "тяжелее жидкости",
      denWhyFloat: {
        lower: "Этот предмет для своего размера легче жидкости — она держит его сверху.",
        upper: "Плотность предмета (ρ = {o}) меньше плотности жидкости (ρ = {l}).",
      },
      denWhySink: {
        lower: "Этот предмет тяжелее такого же объёма жидкости, поэтому он тонет.",
        upper: "Плотность предмета (ρ = {o}) больше плотности жидкости (ρ = {l}).",
      },
      mixLabel: "Опыт",
      mixBtn: "Смешать",
      mixReset: "Сначала",
      mixes: { sugar: "Сахар + вода", oil_water: "Масло + вода", soda_lemon: "Сода + лимон" },
      mixWhy: {
        sugar: ["Сахар лежит на дне — размешай его!", "Сахар растворился в прозрачный сладкий раствор!"],
        oil_water: ["Масло легче воды. Попробуй размешать!", "Даже после перемешивания образуются два слоя."],
        soda_lemon: ["Сода готова. Добавь лимонный сок!", "Шипит! Выделяется углекислый газ (CO₂)."],
      },
      obsSub: { planets: "Планеты", moon: "Луна", seasons: "Времена года" },
      planetYear: "Год: {d} земных дней",
      planetTemp: "Темп.: {t}",
      planetRocky: "каменная планета",
      planetGas: "газовый / ледяной гигант",
      planets: {
        mercury: ["Меркурий", "Самая маленькая и ближайшая к Солнцу планета."],
        venus: ["Венера", "Самая горячая планета! Плотные облака удерживают жар."],
        earth: ["Земля", "Наш дом с жидкой водой, воздухом и жизнью."],
        mars: ["Марс", "Красная планета с самым высоким вулканом в системе."],
        jupiter: ["Юпитер", "Самая большая планета — внутри поместится тысяча Земель!"],
        saturn: ["Сатурн", "Знаменит яркими кольцами изо льда и камней."],
        uranus: ["Уран", "Ледяной гигант, вращающийся почти лёжа на боку."],
        neptune: ["Нептун", "Самая далёкая планета с сильнейшими ветрами."],
      },
      moonPhases: ["Новолуние", "Растущий серп", "Первая четверть", "Растущая Луна", "Полнолуние", "Убывающая Луна", "Последняя четверть", "Убывающий серп"],
      moonIllum: "Освещено: {p}%",
      moonWhy: {
        lower: "Луна отражает солнечный свет, и мы видим разные её части.",
        upper: "Фазы зависят от взаимного положения Солнца, Земли и Луны.",
      },
      seasonLabel: "Время года (север)",
      seasons: { spring: "Весна", summer: "Лето", autumn: "Осень", winter: "Зима" },
      dayLabel: "Вращение Земли (время суток)",
      daySlots: { noon: "12:00 Полдень", dusk: "18:00 Закат", midnight: "00:00 Полночь", dawn: "06:00 Рассвет" },
      dayLenInfo: "День: {d} ч · Ночь: {n} ч · Наклон: 23,5°",
      seasonWhy: {
        spring: "Весной ось Земли повёрнута боком к Солнцу — день и ночь почти равны (12 ч).",
        summer: "Летом северное полушарие наклонено к Солнцу: лучи теплее, а день до 16 ч!",
        autumn: "Осенью свет снова падает ровно — равноденствие (12 ч / 12 ч).",
        winter: "Зимой север наклонён от Солнца: лучи косые, а ночь длится до 16 ч.",
      },
      daySlotWhy: {
        noon: "В полдень наш город смотрит прямо на Солнце.",
        dusk: "На закате город поворачивается в тень Земли.",
        midnight: "В полночь мы в тени Земли и видим звёзды.",
        dawn: "На рассвете город снова встречает солнечный свет.",
      },
      bookIntro: "Собирай открытия опытами или правильными ответами по науке в городе.",
      bookStat: "Открыто: {u}/12 · Ответов по науке: {s}",
      bookFilters: { all: "Все", circuit: "Ток", density: "Плотность", observatory: "Космос", seasons: "Сезоны" },
      srcLab: "Опыт",
      srcSchool: "Школа",
      lockedHint: "Проверь опыт или дай {n} правильных ответов по науке.",
      tryExpBtn: "К опыту →",
      disc: {
        cir_closed: ["Замкнутая цепь", "Току нужен путь без разрыва.", "Ток идёт только по замкнутой цепи."],
        cir_conductor: ["Проводники и изоляторы", "Металлы проводят, резина тормозит.", "У металлов есть свободные заряды; изоляторы мешают току."],
        cir_parallel: ["Параллельная цепь", "Обе лампы светят ярко.", "Каждая ветвь получает полное напряжение батареи."],
        den_ice: ["Почему лёд плавает", "Лёд плавает в воде, но тонет в масле.", "ρ(льда)=0,92 < ρ(воды)=1,00, но > ρ(масла)=0,88."],
        den_salt: ["Сила солёной воды", "В солёной воде всплывает даже яйцо!", "Соль повышает плотность (1,18), и яйцо (1,06) плавает."],
        mix_reaction: ["Пузырьки CO₂", "Лимон и сода образуют газ.", "В реакции выделяется углекислый газ CO₂."],
        obs_orbits: ["Орбиты планет", "Все 8 планет вращаются вокруг Солнца.", "Гравитация Солнца удерживает планеты на орбитах."],
        obs_gas: ["Каменные и гиганты", "4 внутренние планеты каменные, 4 внешние — гиганты.", "Внутренние планеты твёрдые, внешние — газовые и ледяные."],
        obs_moon: ["Фазы Луны", "Солнце всегда освещает половину Луны — в полнолуние мы видим весь её светлый диск.", "Солнце всегда освещает одну половину Луны; в полнолуние Земля находится между Солнцем и Луной, и виден весь диск."],
        sea_daynight: ["День и ночь", "Земля делает оборот за 24 часа.", "Вращение сменяет светлую дневную и ночную стороны."],
        sea_tilt: ["Наклон оси", "23,5° создают времена года.", "Без наклона оси сезоны бы не менялись."],
        sea_daylen: ["Длина дня", "Летом день намного длиннее зимы.", "Летом светло около 16 ч, а зимой всего около 8 ч."],
      },
      hyps: {
        cir_closed: ["Что будет, если выключить выключатель?", ["Ярче", "Лампа погаснет", "Станет 2 лампы"]],
        cir_conductor: ["Какой материал проводит ток?", ["Медь", "Дерево", "Резина"]],
        cir_parallel: ["Когда 2 лампы светят ярче?", ["Выключено", "Подряд", "Параллельно"]],
        den_ice: ["Что сделает лёд в масле?", ["Поплывёт", "Утонет", "Засветится"]],
        den_salt: ["Где яйцо всплывёт?", ["В солёной воде", "В масле", "Нигде"]],
        mix_reaction: ["Что даёт сода с лимоном?", ["Лёд", "Слой масла", "Пузырьки CO₂"]],
        obs_orbits: ["Вокруг чего движутся планеты?", ["Вокруг Солнца", "Вокруг Луны", "Вокруг Земли"]],
        obs_gas: ["У какой планеты кольца?", ["Меркурий", "Сатурн", "Марс"]],
        obs_moon: ["Когда мы видим весь лунный диск освещённым?", ["Новолуние", "Четверть", "Полнолуние"]],
        sea_daynight: ["Почему ночью темно?", ["Мы в тени Земли", "Солнце гаснет", "Облака"]],
        sea_tilt: ["Почему сменяются сезоны?", ["Цвет Солнца", "Наклон оси 23,5°", "Луна"]],
        sea_daylen: ["Когда самый длинный день?", ["Зимой", "Весной", "Летом"]],
      },
      saveErrTarget: "Не удалось сохранить ({target}). Память может быть заполнена.",
      herbs: { lavender: "Лаванда", rosemary: "Розмарин", mint: "Мята", chamomile: "Ромашка" },
      babkaTitle: "Травяной опыт бабушки",
      babkaIntro: "Выбери траву и сохрани свой опыт вместе с выбранной кухонной смесью!",
      babkaHerbLabel: "Выбери траву",
      babkaMixSummary: "Смесь: {mix}",
      babkaSaveBtn: "🌿 Сохранить опыт бабушки",
      babkaSavedMsg: "Сохранено! Теперь опыт виден в Книге рецептов и в Хронике.",
      babkaTarget: "Опыт бабушки",
      kapitanTitle: "Ночная навигация капитана",
      kapitanIntro: "Выбери фазу Луны и планету-ориентир для безопасного ночного плавания.",
      kapitanSummary: "Выбранный курс: {moon} · {planet}",
      kapitanPlanetLabel: "Планета-ориентир",
      kapitanSaveBtn: "⚓ Сохранить журнал капитана",
      kapitanSavedMsg: "Сохранено! Теперь курс виден на Глобусе и в Хронике.",
      kapitanTarget: "Курс капитана",
      storyKronikaBtn: "📖 Открыть Хронику",
    },
    "zh-Hans": {
      title: "科学实验室",
      mapTitle: "科学实验室（09号楼）",
      openBtn: "打开实验室",
      bannerSub: "发现：{u}/12 · 科学题：{s}",
      close: "关闭",
      back: "返回",
      tabs: { circuit: "⚡ 电路", density: "💧 密度", observatory: "🔭 星空", book: "📓 发现" },
      saveErr: "保存失败，存储空间可能已满。",
      retryBtn: "重试保存",
      whyLabel: "为什么？",
      hypTitle: "🔬 猜一猜再验证",
      hypDone: "已发现！",
      hypOk: "真棒！已记入你的发现之书。",
      hypSaveFail: "答对了！但发现暂时没能保存，请重试保存。",
      alreadyDiscovered: "这项发现已经在你的发现之书里啦。",
      cancelRetry: "取消",
      profileErr: "另一个标签页中切换了其他玩家——已停止保存，你的发现仍保留在此标签页中。",
      steps: ["1. 猜一猜", "2. 试一试", "3. 看结果", "4. 为什么"],
      nextHypBtn: "下一个实验 →",
      youngGoalHint: "先猜答案，再用下面的按钮试一试吧！",
      deepTitle: "进阶对比（12–14岁）",
      deepNotes: { circuit: "串联时电压分给两盏灯，灯较暗；并联时每条支路都有完整电源电压。", density: "密度 (g/cm³)：软木 0.24 · 油 0.88 · 冰 0.92 · 淡水 1.00 · 鸡蛋 1.06 · 盐水 1.18 · 铁 7.87。", observatory: "太阳始终照亮月球一半。23.5° 地轴倾角改变了太阳高度角和昼长（夏约16小时，冬约8小时）。" },
      hypNo: "没关系，试试下面的实验观察变化。",
      firstMilestone: "新编年史里程碑：小小科学家！",
      cirSwitch: "开关",
      cirOn: "闭合",
      cirOff: "断开",
      cirModeLabel: "灯泡接法",
      cirModes: { single: "1个灯泡", series: "串联2个", parallel: "并联2个" },
      cirMatLabel: "测试材料",
      mats: { copper: "铜", iron: "铁", graphite: "石墨", wood: "木头", rubber: "橡胶", plastic: "塑料" },
      cirLit: "亮起来啦！（{b}%）",
      cirOffState: "未亮 — 开关断开",
      cirInsState: "未亮 — 材料不导电",
      cirWhyOpen: {
        lower: "开关断开时电路有缺口，电流过不去，灯泡熄灭。",
        upper: "断开的开关切断了闭合回路，无法形成电流。",
      },
      cirWhyIns: {
        lower: "这种材料是绝缘体，能挡住电流保护我们。",
        upper: "绝缘体（木头、橡胶、塑料）几乎没有自由电荷。",
      },
      cirWhySingle: {
        lower: "电路连成完整一圈，电流穿过导体点亮灯泡。",
        upper: "闭合回路中电池电压推动电流使灯泡完全发光。",
      },
      cirWhySeries: {
        lower: "两个灯泡排成一排会分走能量，所以比较暗。",
        upper: "串联时电压被两个灯泡分担，电流变小。",
      },
      cirWhyParallel: {
        lower: "并排连接时每个灯泡都能拿到满满能量，都很亮！",
        upper: "并联的每条支路都获得电源全部电压。",
      },
      denSub: { density: "密度与浮沉", mixtures: "厨房小实验" },
      liqLabel: "液体",
      liqs: { fresh: "清水", salt: "盐水", oil: "油" },
      objLabel: "物体",
      objs: { cork: "软木", wood: "木块", ice: "冰块", apple: "苹果", egg: "鸡蛋", iron: "铁块" },
      denFloats: "浮起来啦！",
      denSinks: "沉到杯底",
      denLightTag: "比液体轻",
      denHeavyTag: "比液体重",
      denWhyFloat: {
        lower: "同样大小下它比液体轻，所以被托在水面。",
        upper: "物体密度（ρ={o}）小于液体密度（ρ={l}），浮力占优。",
      },
      denWhySink: {
        lower: "同样大小下它比液体重，所以会沉下去。",
        upper: "物体密度（ρ={o}）大于液体密度（ρ={l}），重力占优。",
      },
      mixLabel: "实验",
      mixBtn: "搅拌 / 加入",
      mixReset: "重来",
      mixes: { sugar: "糖 + 水", oil_water: "油 + 水", soda_lemon: "小苏打 + 柠檬" },
      mixWhy: {
        sugar: ["糖还在杯底，快搅拌看看！", "糖溶解成了透明的甜甜溶液！"],
        oil_water: ["油比水轻，试试搅拌！", "搅完油还是会浮上去，分成上下两层。"],
        soda_lemon: ["小苏打准备好了，滴入柠檬汁！", "冒泡泡啦！反应产生了二氧化碳气体（CO₂）。"],
      },
      obsSub: { planets: "行星", moon: "月相", seasons: "四季与昼夜" },
      planetYear: "公转：{d} 地球日",
      planetTemp: "温度：{t}",
      planetRocky: "岩石行星",
      planetGas: "气态 / 冰巨星",
      planets: {
        mercury: ["水星", "最小且离太阳最近的行星。"],
        venus: ["金星", "最热的行星，厚厚云层锁住热量。"],
        earth: ["地球", "有液态水、空气和生命的家园。"],
        mars: ["火星", "红色的星球，拥有太阳系最高的火山。"],
        jupiter: ["木星", "最大的行星，能装下一千多个地球！"],
        saturn: ["土星", "拥有美丽明亮的冰与岩石光环。"],
        uranus: ["天王星", "几乎横躺着绕太阳滚动的冰巨星。"],
        neptune: ["海王星", "最远的行星，刮着猛烈狂风。"],
      },
      moonPhases: ["新月", "蛾眉月", "上弦月", "盈凸月", "满月", "亏凸月", "下弦月", "残月"],
      moonIllum: "被照亮：{p}%",
      moonWhy: {
        lower: "月亮反射太阳光，公转时我们看到的亮面不同。",
        upper: "太阳、地球和月球的相对角度变化形成了月相。",
      },
      seasonLabel: "季节（北半球）",
      seasons: { spring: "春", summer: "夏", autumn: "秋", winter: "冬" },
      dayLabel: "地球自转（时间）",
      daySlots: { noon: "12:00 正午", dusk: "18:00 黄昏", midnight: "00:00 午夜", dawn: "06:00 黎明" },
      dayLenInfo: "白昼 {d} 时 · 黑夜 {n} 时 · 倾角 23.5°",
      seasonWhy: {
        spring: "春季地轴侧向太阳，昼夜大约一样长（12小时）。",
        summer: "夏季北半球倾向太阳，阳光更直射、白昼长达约16小时！",
        autumn: "秋季阳光重新均匀照射，昼夜再次各约12小时。",
        winter: "冬季北半球背离太阳，阳光斜射、黑夜长达约16小时。",
      },
      daySlotWhy: {
        noon: "正午时我们的小镇正对着太阳。",
        dusk: "黄昏时小镇正转入地球阴影。",
        midnight: "午夜我们在背光面，能看到满天星星。",
        dawn: "黎明时小镇重新迎来阳光。",
      },
      bookIntro: "通过实验室探究或答对科学题来收集全部12个发现。",
      bookStat: "已发现：{u}/12 · 科学答题：{s}",
      bookFilters: { all: "全部", circuit: "电路", density: "密度", observatory: "星空", seasons: "四季" },
      srcLab: "实验",
      srcSchool: "课堂",
      lockedHint: "在实验室验证，或答对 {n} 道科学题即可解锁。",
      tryExpBtn: "去做实验 →",
      disc: {
        cir_closed: ["闭合回路", "电流需要没有缺口的圈。", "只有闭合回路才能形成持续电流。"],
        cir_conductor: ["导体与绝缘体", "金属能导电，木头橡胶不能。", "导体有自由电荷，绝缘体阻止电流。"],
        cir_parallel: ["并联电路", "两个灯泡并排一样亮。", "每条并联支路都享有完整电源电压。"],
        den_ice: ["冰为什么会浮", "冰在水中浮、在油中沉。", "ρ(冰)=0.92 小于水(1.00)，但大于油(0.88)。"],
        den_salt: ["盐水的浮力", "盐水能托起鸡蛋！", "加盐提高密度(1.18)，鸡蛋(1.06)就会浮起。"],
        mix_reaction: ["CO₂ 气泡", "柠檬加小苏打会冒气。", "柠檬酸与小苏打反应生成二氧化碳。"],
        obs_orbits: ["行星轨道", "八大行星都绕太阳运行。", "太阳引力让行星沿着轨道运转。"],
        obs_gas: ["岩石与巨行星", "内四颗是岩石，外四颗是巨头。", "内行星致密多岩，外行星多气或冰。"],
        obs_moon: ["月相变化", "太阳总是照亮月球一半；满月时我们能看到整个亮面。", "太阳始终照亮月球半球；满月时地球位于日月之间，我们看到完整的受光圆面。"],
        sea_daynight: ["昼夜交替", "地球每24小时自转一圈。", "自转带我们交替进入白天与黑夜。"],
        sea_tilt: ["地轴倾角", "23.5° 倾角带来四季。", "没有地轴倾角就没有冬夏更替。"],
        sea_daylen: ["昼夜长短", "夏天白天比冬天长得多。", "北半球夏季昼约16小时，冬季约8小时。"],
      },
      hyps: {
        cir_closed: ["断开开关会怎样？", ["更亮", "灯泡熄灭", "多出一个灯"]],
        cir_conductor: ["哪种材料能点亮灯泡？", ["铜", "木头", "橡胶"]],
        cir_parallel: ["两个灯泡怎么接更亮？", ["断开", "串联", "并联"]],
        den_ice: ["冰放进油里会怎样？", ["浮着", "沉底", "发光"]],
        den_salt: ["鸡蛋在哪里会浮？", ["盐水里", "油里", "都不会"]],
        mix_reaction: ["小苏打加柠檬会产生？", ["冰块", "油层", "CO₂气泡"]],
        obs_orbits: ["行星绕什么运行？", ["太阳", "月球", "地球"]],
        obs_gas: ["哪颗行星有明显光环？", ["水星", "土星", "火星"]],
        obs_moon: ["什么时候我们看到整个月面都被照亮？", ["新月", "上弦月", "满月"]],
        sea_daynight: ["夜晚为什么黑？", ["在地球影子里", "太阳关灯", "云太多"]],
        sea_tilt: ["为什么会有四季？", ["太阳变色", "地轴倾斜23.5°", "月亮吹风"]],
        sea_daylen: ["哪个季节白天最长？", ["冬天", "春天", "夏天"]],
      },
      saveErrTarget: "保存失败（{target}），存储空间可能已满。",
      herbs: { lavender: "薰衣草", rosemary: "迷迭香", mint: "薄荷", chamomile: "洋甘菊" },
      babkaTitle: "奶奶的香草实验",
      babkaIntro: "选一种香草，结合选中的厨房小实验保存下来！",
      babkaHerbLabel: "选择香草",
      babkaMixSummary: "实验：{mix}",
      babkaSaveBtn: "🌿 保存奶奶的实验",
      babkaSavedMsg: "已保存！现在可以在食谱书和编年史里看到啦。",
      babkaTarget: "奶奶的实验",
      kapitanTitle: "船长夜间导航",
      kapitanIntro: "为安全航行选一个星夜月相和一颗指引行星。",
      kapitanSummary: "已选航线：{moon} · {planet}",
      kapitanPlanetLabel: "指引行星",
      kapitanSaveBtn: "⚓ 保存船长记录",
      kapitanSavedMsg: "已保存！现在可以在地球仪和编年史里看到啦。",
      kapitanTarget: "船长记录",
      storyKronikaBtn: "📖 查看编年史",
    },
    ja: {
      title: "かがく研究室",
      mapTitle: "かがく研究室（09番の家）",
      openBtn: "研究室をひらく",
      bannerSub: "発見：{u}/12 · 理科：{s}",
      close: "閉じる",
      back: "戻る",
      tabs: { circuit: "⚡ 電気", density: "💧 密度", observatory: "🔭 宇宙", book: "📓 ずかん" },
      saveErr: "保存できませんでした。容量がいっぱいかも。",
      retryBtn: "もう一度保存",
      whyLabel: "どうして？",
      hypTitle: "🔬 よそうして実験",
      hypDone: "発見ずみ！",
      hypOk: "大正解！発見ずかんに記録したよ。",
      hypSaveFail: "せいかい！でも まだ ほぞんできなかったよ。もう一度ほぞんしてね。",
      alreadyDiscovered: "この発見は もう 発見ずかんにあるよ。",
      cancelRetry: "やめる",
      profileErr: "べつのタブでちがうプレイヤーが開かれています。ほぞんをとめましたが、発見はこのタブに残っています。",
      steps: ["1. よそう", "2. ためす", "3. みる", "4. なぜ"],
      nextHypBtn: "つぎの実験 →",
      youngGoalHint: "こたえをえらんでから、下のボタンでためそう！",
      deepTitle: "もっとくわしく（12〜14さい）",
      deepNotes: { circuit: "直列では電圧が分かれて暗くなります。並列ではそれぞれの枝に電源の電圧がそのまま加わります。", density: "密度 (g/cm³)：コルク 0.24 · 油 0.88 · 氷 0.92 · 真水 1.00 · 卵 1.06 · 塩水 1.18 · 鉄 7.87。", observatory: "太陽はいつも月の半分を照らしています。23.5°の地軸のかたむきで昼の長さ（夏16h・冬8h）が変わります。" },
      hypNo: "大丈夫、下の実験でたしかめてみよう。",
      firstMilestone: "年代記のきろく：わかい科学者！",
      cirSwitch: "スイッチ",
      cirOn: "オン",
      cirOff: "オフ",
      cirModeLabel: "電球のつなぎ方",
      cirModes: { single: "1こ", series: "直列2こ", parallel: "並列2こ" },
      cirMatLabel: "あいだに入れる物",
      mats: { copper: "銅", iron: "鉄", graphite: "黒鉛", wood: "木", rubber: "ゴム", plastic: "プラスチック" },
      cirLit: "ついたよ！（{b}%）",
      cirOffState: "消えている — スイッチオフ",
      cirInsState: "消えている — 電気を通さない",
      cirWhyOpen: {
        lower: "スイッチを切ると道が切れて、電球は消えるよ。",
        upper: "回路が開くと電流が流れなくなるよ。",
      },
      cirWhyIns: {
        lower: "この素材は電気を通さない「絶縁体」で、安全を守ってくれるよ。",
        upper: "木・ゴム・プラスチックは自由電子がほとんどなく電流を止めるよ。",
      },
      cirWhySingle: {
        lower: "道がぐるっとつながって電球が明るく光るよ。",
        upper: "閉じた回路に電池の電圧がかかり電球が明るく光るよ。",
      },
      cirWhySeries: {
        lower: "直列だとエネルギーを分け合うので少し暗くなるよ。",
        upper: "直列回路では電圧が2つに分かれ、電流も小さくなるよ。",
      },
      cirWhyParallel: {
        lower: "並列ならどちらの電球も力いっぱい光るよ！",
        upper: "並列回路では各枝に電池の電圧がそのままかかるよ。",
      },
      denSub: { density: "浮きしずみ", mixtures: "台所の実験" },
      liqLabel: "えきたい",
      liqs: { fresh: "真水", salt: "塩水", oil: "油" },
      objLabel: "いれる物",
      objs: { cork: "コルク", wood: "木", ice: "氷", apple: "りんご", egg: "たまご", iron: "鉄" },
      denFloats: "ういたよ！",
      denSinks: "しずんだよ",
      denLightTag: "液体より軽い",
      denHeavyTag: "液体より重い",
      denWhyFloat: {
        lower: "同じ大きさで液体より軽いから、プカプカ浮くよ。",
        upper: "密度（ρ={o}）が液体（ρ={l}）より小さく、浮力が勝つよ。",
      },
      denWhySink: {
        lower: "同じ大きさで液体より重いから、下にしずむよ。",
        upper: "密度（ρ={o}）が液体（ρ={l}）より大きく、重力が勝つよ。",
      },
      mixLabel: "実験",
      mixBtn: "まぜる / いれる",
      mixReset: "やり直す",
      mixes: { sugar: "さとう + 水", oil_water: "油 + 水", soda_lemon: "重そう + レモン" },
      mixWhy: {
        sugar: ["まだ下にたまっているよ。まぜてみよう！", "とけて透明なあまい水よう液になったよ！"],
        oil_water: ["油は水より軽いよ。まぜてみよう！", "まぜてもまた上と下の2そうにわかれるよ。"],
        soda_lemon: ["レモンしるを加えてみよう！", "シュワシュワ！二酸化炭素（CO₂）のあわが出るよ。"],
      },
      obsSub: { planets: "わく星", moon: "月", seasons: "きせつと昼夜" },
      planetYear: "1年：{d} 地球日",
      planetTemp: "おんど：{t}",
      planetRocky: "岩石わく星",
      planetGas: "ガス / 氷の巨星",
      planets: {
        mercury: ["水星", "いちばん小さくて太陽に近いわく星だよ。"],
        venus: ["金星", "あつい雲が熱をとじこめて一番あついよ。"],
        earth: ["地球", "水と空気と命がある私たちの星だよ。"],
        mars: ["火星", "赤い星で、とても大きな火山があるよ。"],
        jupiter: ["木星", "一番大きく、地球が千こ以上はいるよ！"],
        saturn: ["土星", "氷と岩のきれいな輪がゆうめいだよ。"],
        uranus: ["天王星", "よこたおしに回る青い氷の星だよ。"],
        neptune: ["海王星", "とても遠く、強い風がふいているよ。"],
      },
      moonPhases: ["新月", "みかづき", "上弦の月", "満ちていく月", "満月", "欠けていく月", "下弦の月", "ありあけの月"],
      moonIllum: "光っている面：{p}%",
      moonWhy: {
        lower: "月は太陽の光を反射して、見る角度で形が変わるよ。",
        upper: "太陽・地球・月の角度の変化で月の満ち欠けが起こるよ。",
      },
      seasonLabel: "きせつ（北半球）",
      seasons: { spring: "春", summer: "夏", autumn: "秋", winter: "冬" },
      dayLabel: "地球の回転（じかん）",
      daySlots: { noon: "12:00 ひる", dusk: "18:00 ゆうがた", midnight: "00:00 よる", dawn: "06:00 あさ" },
      dayLenInfo: "昼 {d} 時間 · 夜 {n} 時間 · かたむき 23.5°",
      seasonWhy: {
        spring: "春は地軸が横向きで、昼と夜はほぼ同じ12時間だよ。",
        summer: "夏は北半球が太陽にかたむき、昼が16時間ほどと長いよ！",
        autumn: "秋も昼と夜の長さがほぼ同じ12時間だよ。",
        winter: "冬は太陽からかたむいて、夜が16時間ほどと長くなるよ。",
      },
      daySlotWhy: {
        noon: "おひるは太陽の方を向いていちばん明るいよ。",
        dusk: "ゆうがたは地球の影に入っていくよ。",
        midnight: "まよなかは影の側で、星がよく見えるよ。",
        dawn: "あさはまた太陽の光に向かうよ。",
      },
      bookIntro: "実験か理科のクイズに答えて12の発見をあつめよう。",
      bookStat: "発見：{u}/12 · 理科の正解：{s}",
      bookFilters: { all: "すべて", circuit: "電気", density: "密度", observatory: "宇宙", seasons: "きせつ" },
      srcLab: "実験",
      srcSchool: "学校",
      lockedHint: "実験で発見するか、理科に {n} 問正解しよう。",
      tryExpBtn: "実験する →",
      disc: {
        cir_closed: ["とじた回路", "電気はぐるっと一周して流れるよ。", "閉じた回路のときだけ電流が流れるよ。"],
        cir_conductor: ["通すもの・止めるもの", "金属は通し、ゴムや木は止めるよ。", "導体は電気を通し、絶縁体はさえぎるよ。"],
        cir_parallel: ["並列つなぎ", "ならべた2つはどっちも明るいよ。", "各枝に電源の電圧がそのままかかるよ。"],
        den_ice: ["氷がうくわけ", "氷は水で浮き、油ではしずむよ。", "ρ(氷)=0.92 は水(1.00)より小さく油(0.88)より大きいよ。"],
        den_salt: ["塩水のふしぎ", "塩水ならたまごも浮くよ！", "塩で密度が1.18になりたまご(1.06)が浮くよ。"],
        mix_reaction: ["CO₂ のあわ", "重そうとレモンであわが出るよ。", "クエン酸と重そうが反応してCO₂ができるよ。"],
        obs_orbits: ["わく星の道", "8つの星が太陽を回るよ。", "太陽の重力でわく星が軌道を守るよ。"],
        obs_gas: ["岩とガスの星", "うち4つは岩、そと4つは巨星だよ。", "内側は岩石、外側はガスや氷でできているよ。"],
        obs_moon: ["月の満ち欠け", "太陽はいつも月の半分を照らしていて、満月の日にぜんぶの明るい面が見えるよ。", "太陽は常に月の半分を照らします。満月では地球が間にあり、照らされた円盤全体が見えます。"],
        sea_daynight: ["昼と夜", "地球は24時間で1回転するよ。", "自転のおかげで昼と夜が入れかわるよ。"],
        sea_tilt: ["地軸のかたむき", "23.5°の傾きがきせつをつくるよ。", "傾きがなければ夏も冬もないよ。"],
        sea_daylen: ["昼の長さ", "夏は冬より昼がぐっと長いよ。", "北半球では夏は約16時間、冬は約8時間だよ。"],
      },
      hyps: {
        cir_closed: ["スイッチを切るとどうなる？", ["明るくなる", "消える", "2つになる"]],
        cir_conductor: ["電気を通すのはどれ？", ["銅", "木", "ゴム"]],
        cir_parallel: ["2こが明るくつくのは？", ["オフ", "直列", "並列"]],
        den_ice: ["油の中で氷はどうなる？", ["うく", "しずむ", "ひかる"]],
        den_salt: ["たまごが浮くのは？", ["塩水", "油", "なし"]],
        mix_reaction: ["重そうとレモンで何が出る？", ["氷", "油のそう", "CO₂のあわ"]],
        obs_orbits: ["わく星は何のまわりを回る？", ["太陽", "月", "地球"]],
        obs_gas: ["輪が有名な星は？", ["水星", "土星", "火星"]],
        obs_moon: ["月のまるい面が全部明るく見えるのはいつ？", ["新月", "上弦の月", "満月"]],
        sea_daynight: ["なぜ夜は暗いの？", ["地球のかげにいる", "太陽が消える", "雲だけ"]],
        sea_tilt: ["きせつがある理由は？", ["太陽の色", "地軸が23.5°傾く", "月"]],
        sea_daylen: ["いちばん昼が長いのは？", ["冬", "春", "夏"]],
      },
      saveErrTarget: "ほぞんできませんでした（{target}）。容量がいっぱいかもしれません。",
      herbs: { lavender: "ラベンダー", rosemary: "ローズマリー", mint: "ミント", chamomile: "カモミール" },
      babkaTitle: "おばあちゃんのハーブ実験",
      babkaIntro: "ハーブを1つえらんで、えらんだ台所実験といっしょにほぞんしよう！",
      babkaHerbLabel: "ハーブをえらぶ",
      babkaMixSummary: "実験：{mix}",
      babkaSaveBtn: "🌿 おばあちゃんの実験をほぞん",
      babkaSavedMsg: "ほぞんできたよ！レシピ帳と年代記にのったよ。",
      babkaTarget: "おばあちゃんの実験",
      kapitanTitle: "船長の夜のナビ",
      kapitanIntro: "安全な航海のために、月の形とめじるしのわく星をえらぼう。",
      kapitanSummary: "えらんだ航路：{moon} · {planet}",
      kapitanPlanetLabel: "めじるしのわく星",
      kapitanSaveBtn: "⚓ 船長の記録をほぞん",
      kapitanSavedMsg: "ほぞんできたよ！地球儀と年代記にのったよ。",
      kapitanTarget: "船長の記録",
      storyKronikaBtn: "📖 年代記をみる",
    },
    hi: {
      title: "विज्ञान प्रयोगशाला",
      mapTitle: "विज्ञान प्रयोगशाला (घर 09)",
      openBtn: "प्रयोगशाला खोलो",
      bannerSub: "खोजें: {u}/12 · विज्ञान: {s}",
      close: "बंद करें",
      back: "वापस",
      tabs: { circuit: "⚡ परिपथ", density: "💧 घनत्व", observatory: "🔭 अंतरिक्ष", book: "📓 खोजें" },
      saveErr: "सहेजा नहीं जा सका। स्टोरेज भरा हो सकता है।",
      retryBtn: "फिर से सहेजें",
      whyLabel: "क्यों?",
      hypTitle: "🔬 अंदाज़ा लगाओ और जाँचो",
      hypDone: "खोज लिया!",
      hypOk: "शाबाश! तुम्हारी खोज किताब में जुड़ गई।",
      hypSaveFail: "सही जवाब! लेकिन खोज अभी सहेजी नहीं जा सकी — फिर से सहेजें।",
      alreadyDiscovered: "यह खोज पहले से तुम्हारी खोज किताब में है।",
      cancelRetry: "रद्द करें",
      profileErr: "किसी दूसरे टैब में दूसरा खिलाड़ी सक्रिय है — सहेजना रोक दिया गया, तुम्हारी खोजें इसी टैब में सुरक्षित हैं।",
      steps: ["1. अंदाज़ा", "2. प्रयोग", "3. देखो", "4. क्यों"],
      nextHypBtn: "अगला प्रयोग →",
      youngGoalHint: "पहले अंदाज़ा लगाओ, फिर नीचे दिए बटनों से जाँचो!",
      deepTitle: "गहरी तुलना (12–14 वर्ष)",
      deepNotes: { circuit: "श्रेणी क्रम में वोल्टेज दोनों बल्बों में बँट जाता है। समानांतर क्रम में हर शाखा को पूरा वोल्टेज मिलता है।", density: "घनत्व (g/cm³): कॉर्क 0.24 · तेल 0.88 · बर्फ़ 0.92 · साफ़ पानी 1.00 · अंडा 1.06 · नमकीन पानी 1.18 · लोहा 7.87।", observatory: "सूर्य हमेशा चाँद का आधा भाग चमकाता है। पृथ्वी के 23.5° झुकाव से दिन की लंबाई (गर्मी ~16 घं, सर्दी ~8 घं) बदलती है।" },
      hypNo: "कोई बात नहीं — नीचे प्रयोग करके देखो क्या होता है।",
      firstMilestone: "नगर कथा में नई उपलब्धि: नन्हा वैज्ञानिक!",
      cirSwitch: "स्विच",
      cirOn: "चालू",
      cirOff: "बंद",
      cirModeLabel: "बल्ब जोड़ने का तरीका",
      cirModes: { single: "1 बल्ब", series: "श्रेणी (2)", parallel: "समानांतर (2)" },
      cirMatLabel: "सामग्री",
      mats: { copper: "ताँबा", iron: "लोहा", graphite: "ग्रेफाइट", wood: "लकड़ी", rubber: "रबर", plastic: "प्लास्टिक" },
      cirLit: "जल गया! ({b}%)",
      cirOffState: "बंद — परिपथ खुला है",
      cirInsState: "बंद — यह कुचालक है",
      cirWhyOpen: {
        lower: "स्विच बंद होने पर रास्ते में खाली जगह आ जाती है और बल्ब बुझ जाता है।",
        upper: "खुला स्विच बंद विद्युत परिपथ तोड़ देता है, इसलिए धारा नहीं बहती।",
      },
      cirWhyIns: {
        lower: "यह सामग्री बिजली को रोकती है ताकि हम सुरक्षित रहें।",
        upper: "कुचालक (लकड़ी, रबर, प्लास्टिक) विद्युत धारा का प्रवाह रोकते हैं।",
      },
      cirWhySingle: {
        lower: "पूरा घेरा जुड़ा है, इसलिए बिजली बल्ब तक पहुँचती है।",
        upper: "बंद परिपथ में बैटरी का वोल्टेज बल्ब को पूरी चमक देता है।",
      },
      cirWhySeries: {
        lower: "एक के बाद एक दो बल्ब ऊर्जा बाँट लेते हैं, इसलिए कम चमकते हैं।",
        upper: "श्रेणीक्रम में वोल्टेज दोनों बल्बों में बँट जाता है।",
      },
      cirWhyParallel: {
        lower: "समानांतर लगाने पर दोनों बल्बों को पूरी ऊर्जा मिलती है!",
        upper: "समानांतर परिपथ की हर शाखा को पूरा वोल्टेज मिलता है।",
      },
      denSub: { density: "घनत्व व तैरना", mixtures: "रसोई प्रयोग" },
      liqLabel: "द्रव",
      liqs: { fresh: "सादा पानी", salt: "नमकीन पानी", oil: "तेल" },
      objLabel: "वस्तु",
      objs: { cork: "कॉर्क", wood: "लकड़ी", ice: "बर्फ़", apple: "सेब", egg: "अंडा", iron: "लोहा" },
      denFloats: "तैर रहा है!",
      denSinks: "नीचे डूब गया",
      denLightTag: "द्रव से हल्का",
      denHeavyTag: "द्रव से भारी",
      denWhyFloat: {
        lower: "अपने आकार के लिए यह वस्तु द्रव से हल्की है, इसलिए ऊपर तैरती है।",
        upper: "वस्तु का घनत्व (ρ = {o}) द्रव के घनत्व (ρ = {l}) से कम है।",
      },
      denWhySink: {
        lower: "यह वस्तु बराबर आकार के द्रव से भारी है, इसलिए नीचे डूबती है।",
        upper: "वस्तु का घनत्व (ρ = {o}) द्रव के घनत्व (ρ = {l}) से अधिक है।",
      },
      mixLabel: "प्रयोग",
      mixBtn: "मिलाएँ",
      mixReset: "फिर से",
      mixes: { sugar: "चीनी + पानी", oil_water: "तेल + पानी", soda_lemon: "सोडा + नींबू" },
      mixWhy: {
        sugar: ["चीनी तली में है — इसे घोल कर देखो!", "चीनी घुलकर साफ़ मीठा विलयन बन गई!"],
        oil_water: ["तेल पानी से हल्का है। मिलाकर देखो!", "मिलाने के बाद भी तेल ऊपर अलग परत बना लेता है।"],
        soda_lemon: ["नींबू का रस डालो!", "झग-बुलबुले! कार्बन डाइऑक्साइड (CO₂) गैस बनी।"],
      },
      obsSub: { planets: "ग्रह", moon: "चाँद", seasons: "मौसम और दिन-रात" },
      planetYear: "वर्ष: {d} पृथ्वी दिन",
      planetTemp: "तापमान: {t}",
      planetRocky: "चट्टानी ग्रह",
      planetGas: "गैस / बर्फ़ दानव",
      planets: {
        mercury: ["बुध", "सबसे छोटा और सूरज के सबसे करीब ग्रह।"],
        venus: ["शुक्र", "सबसे गरम ग्रह! घने बादल गर्मी रोक लेते हैं।"],
        earth: ["पृथ्वी", "हमारा घर जहाँ पानी, हवा और जीवन है।"],
        mars: ["मंगल", "लाल ग्रह जिस पर सबसे ऊँचा ज्वालामुखी है।"],
        jupiter: ["बृहस्पति", "सबसे बड़ा ग्रह — इसमें हज़ार पृथ्वी समा सकती हैं!"],
        saturn: ["शनि", "बर्फ़ और चट्टान के सुंदर छल्लों के लिए प्रसिद्ध।"],
        uranus: ["अरुण", "लगभग लेटकर घूमने वाला बर्फ़ीला ग्रह।"],
        neptune: ["वरुण", "सबसे दूर ग्रह, जहाँ तेज़ आँधियाँ चलती हैं।"],
      },
      moonPhases: ["अमावस्या", "बढ़ता हँसिया", "प्रथम चौथाई", "बढ़ता चाँद", "पूर्णिमा", "घटता चाँद", "अंतिम चौथाई", "घटता हँसिया"],
      moonIllum: "चमकता भाग: {p}%",
      moonWhy: {
        lower: "चाँद सूरज की रोशनी चमकाता है, इसलिए हमें अलग-अलग आकार दिखते हैं।",
        upper: "सूर्य, पृथ्वी और चाँद के बदलते कोण से चाँद की कलाएँ बनती हैं।",
      },
      seasonLabel: "मौसम (उत्तरी गोलार्ध)",
      seasons: { spring: "वसंत", summer: "गर्मी", autumn: "पतझड़", winter: "सर्दी" },
      dayLabel: "पृथ्वी का घूमना (समय)",
      daySlots: { noon: "12:00 दोपहर", dusk: "18:00 शाम", midnight: "00:00 आधी रात", dawn: "06:00 सुबह" },
      dayLenInfo: "दिन: {d} घंटे · रात: {n} घंटे · झुकाव: 23.5°",
      seasonWhy: {
        spring: "वसंत में पृथ्वी की धुरी किनारे रहती है — दिन और रात लगभग 12-12 घंटे।",
        summer: "गर्मी में उत्तरी भाग सूरज की ओर झुकता है — दिन करीब 16 घंटे लंबा होता है!",
        autumn: "पतझड़ में भी दिन और रात लगभग बराबर (12 घंटे) रहते हैं।",
        winter: "सर्दी में किरणें तिरछी पड़ती हैं और रात लगभग 16 घंटे लंबी होती है।",
      },
      daySlotWhy: {
        noon: "दोपहर में हमारा शहर सीधे सूरज के सामने होता है।",
        dusk: "शाम को शहर पृथ्वी की छाया में घूमने लगता है।",
        midnight: "आधी रात को हम छाया में रहते हैं और तारे दिखते हैं।",
        dawn: "सुबह शहर फिर सूरज की रोशनी में लौट आता है।",
      },
      bookIntro: "प्रयोग करके या विज्ञान के सही जवाब देकर सभी 12 खोजें पूरी करो।",
      bookStat: "खोजें: {u}/12 · विज्ञान के सही उत्तर: {s}",
      bookFilters: { all: "सभी", circuit: "बिजली", density: "घनत्व", observatory: "अंतरिक्ष", seasons: "मौसम" },
      srcLab: "प्रयोग",
      srcSchool: "स्कूल",
      lockedHint: "प्रयोग करके देखो या विज्ञान के {n} सही उत्तर दो।",
      tryExpBtn: "प्रयोग करो →",
      disc: {
        cir_closed: ["बंद परिपथ", "धारा को बिना टूटा रास्ता चाहिए।", "विद्युत धारा केवल बंद परिपथ में बहती है।"],
        cir_conductor: ["सुचालक व कुचालक", "धातुएँ बिजली ले जाती हैं, रबर रोकती है।", "सुचालकों में मुक्त आवेश होते हैं, कुचालक रोकते हैं।"],
        cir_parallel: ["समानांतर परिपथ", "साथ जुड़े दोनों बल्ब तेज़ चमकते हैं।", "हर समानांतर शाखा को पूरा वोल्टेज मिलता है।"],
        den_ice: ["बर्फ़ क्यों तैरती है", "बर्फ़ पानी में तैरती है, तेल में डूबती है।", "ρ(बर्फ़)=0.92 < पानी(1.00), पर > तेल(0.88)।"],
        den_salt: ["नमकीन पानी का बल", "नमकीन पानी में अंडा तैरता है!", "नमक घनत्व बढ़ाकर 1.18 कर देता है।"],
        mix_reaction: ["CO₂ बुलबुले", "सोडा और नींबू गैस बनाते हैं।", "नींबू का अम्ल और सोडा CO₂ गैस छोड़ते हैं।"],
        obs_orbits: ["ग्रहों की कक्षाएँ", "सभी 8 ग्रह सूरज की परिक्रमा करते हैं।", "सूर्य का गुरुत्व ग्रहों को कक्षा में रखता है।"],
        obs_gas: ["चट्टानी व गैस ग्रह", "भीतरी 4 चट्टानी, बाहरी 4 विशाल हैं।", "भीतरी ग्रह ठोस और बाहरी गैस/बर्फ़ के बने हैं।"],
        obs_moon: ["चाँद की कलाएँ", "सूरज हमेशा चाँद का आधा हिस्सा चमकाता है — पूर्णिमा पर पूरा चमकदार गोल भाग दिखता है।", "सूर्य हमेशा चाँद का आधा गोला रोशन करता है; पूर्णिमा पर पृथ्वी बीच में होने से पूरा रोशन भाग दिखाई देता है।"],
        sea_daynight: ["दिन और रात", "पृथ्वी 24 घंटे में एक चक्कर लगाती है।", "घूर्णन से दिन और रात बदलते रहते हैं।"],
        sea_tilt: ["धुरी का झुकाव", "23.5° झुकाव से मौसम बदलते हैं।", "बिना झुकाव के गर्मी-सर्दी नहीं बदलती।"],
        sea_daylen: ["दिन की लंबाई", "गर्मी में दिन सर्दी से बड़ा होता है।", "उत्तरी गोलार्ध में गर्मी में ~16 घंटे, सर्दी में ~8 घंटे।"],
      },
      hyps: {
        cir_closed: ["स्विच बंद करने पर क्या होगा?", ["तेज़ जलेगा", "बल्ब बुझ जाएगा", "दो बल्ब आएँगे"]],
        cir_conductor: ["कौन-सी चीज़ बल्ब जलाएगी?", ["ताँबा", "लकड़ी", "रबर"]],
        cir_parallel: ["दो बल्ब कब ज़्यादा चमकते हैं?", ["स्विच बंद", "श्रेणी में", "समानांतर में"]],
        den_ice: ["तेल में बर्फ़ का क्या होगा?", ["तैरेगी", "डूब जाएगी", "चमकेगी"]],
        den_salt: ["अंडा कहाँ तैरेगा?", ["नमकीन पानी में", "तेल में", "कहीं नहीं"]],
        mix_reaction: ["सोडा और नींबू से क्या बनता है?", ["बर्फ़", "तेल परत", "CO₂ बुलबुले"]],
        obs_orbits: ["ग्रह किसके चारों ओर घूमते हैं?", ["सूरज", "चाँद", "पृथ्वी"]],
        obs_gas: ["छल्लों वाला ग्रह कौन है?", ["बुध", "शनि", "मंगल"]],
        obs_moon: ["हमें चाँद का पूरा गोल भाग कब चमकता दिखता है?", ["अमावस्या", "चौथाई", "पूर्णिमा"]],
        sea_daynight: ["रात में अंधेरा क्यों है?", ["पृथ्वी की छाया में", "सूरज बंद", "बादल"]],
        sea_tilt: ["मौसम क्यों बदलते हैं?", ["सूरज का रंग", "धुरी 23.5° झुकी", "चाँद"]],
        sea_daylen: ["सबसे बड़ा दिन कब है?", ["सर्दी", "वसंत", "गर्मी"]],
      },
      saveErrTarget: "सहेजा नहीं जा सका ({target})। स्टोरेज भरा हो सकता है।",
      herbs: { lavender: "लैवेंडर", rosemary: "रोज़मेरी", mint: "पुदीना", chamomile: "कैमोमाइल" },
      babkaTitle: "दादी का जड़ी-बूटी प्रयोग",
      babkaIntro: "एक जड़ी-बूटी चुनो और चुने गए रसोई मिश्रण के साथ अपना प्रयोग सहेजो!",
      babkaHerbLabel: "जड़ी-बूटी चुनो",
      babkaMixSummary: "मिश्रण: {mix}",
      babkaSaveBtn: "🌿 दादी का प्रयोग सहेजो",
      babkaSavedMsg: "सहेजा गया! अब यह व्यंजन पुस्तक और नगर कथा में दिख रहा है।",
      babkaTarget: "दादी का प्रयोग",
      kapitanTitle: "कप्तान की रात्रि दिशा",
      kapitanIntro: "सुरक्षित समुद्री यात्रा के लिए एक चंद्र कला और एक मार्गदर्शक ग्रह चुनो।",
      kapitanSummary: "चयनित मार्ग: {moon} · {planet}",
      kapitanPlanetLabel: "मार्गदर्शक ग्रह",
      kapitanSaveBtn: "⚓ कप्तान का लॉग सहेजो",
      kapitanSavedMsg: "सहेजा गया! अब यह ग्लोब और नगर कथा में दिख रहा है।",
      kapitanTarget: "कप्तान का लॉग",
      storyKronikaBtn: "📖 नगर कथा में देखो",
    },
  };

  const COPY_V52 = Object.freeze({
    sk: Object.freeze({
      unsavedChip: "Neuložené zmeny",
      conflictTitle: "Novšia verzia v inej karte",
      conflictBody: "V inej karte sa medzitým uložila novšia verzia ({target}: {live}). Tvoj rozpracovaný pokus ({mine}) sa neprepísal.",
      conflictKeepBtn: "Ponechať novšiu verziu",
      conflictOverwriteBtn: "Nahradiť mojou verziou",
      conflictKeptMsg: "Novšia verzia ({live}) zostala bezpečne uložená.",
      savedOlderMsg: "Uložila sa staršia verzia ({saved}). Tvoja aktuálna voľba ({current}) ešte nie je uložená.",
      saveCurrentBtn: "Uložiť aktuálnu: {current}",
    }),
    en: Object.freeze({
      unsavedChip: "Unsaved changes",
      conflictTitle: "Newer version in another tab",
      conflictBody: "A newer version was saved in another tab ({target}: {live}). Your draft ({mine}) did not overwrite it.",
      conflictKeepBtn: "Keep newer version",
      conflictOverwriteBtn: "Replace with mine",
      conflictKeptMsg: "Kept the newer version ({live}) safely.",
      savedOlderMsg: "An older version ({saved}) was saved. Your current choice ({current}) is not saved yet.",
      saveCurrentBtn: "Save current: {current}",
    }),
    de: Object.freeze({
      unsavedChip: "Ungespeicherte Änderungen",
      conflictTitle: "Neuere Version in einem anderen Tab",
      conflictBody: "In einem anderen Tab wurde bereits eine neuere Version gespeichert ({target}: {live}). Dein Entwurf ({mine}) hat sie nicht überschrieben.",
      conflictKeepBtn: "Neuere Version behalten",
      conflictOverwriteBtn: "Mit meiner ersetzen",
      conflictKeptMsg: "Die neuere Version ({live}) wurde sicher behalten.",
      savedOlderMsg: "Eine ältere Version ({saved}) wurde gespeichert. Deine aktuelle Auswahl ({current}) ist noch nicht gespeichert.",
      saveCurrentBtn: "Aktuelle speichern: {current}",
    }),
    ru: Object.freeze({
      unsavedChip: "Несохранённые изменения",
      conflictTitle: "Более новая версия в другой вкладке",
      conflictBody: "В другой вкладке уже сохранена более новая версия ({target}: {live}). Твой черновик ({mine}) её не перезаписал.",
      conflictKeepBtn: "Оставить новую версию",
      conflictOverwriteBtn: "Заменить моей",
      conflictKeptMsg: "Более новая версия ({live}) сохранена.",
      savedOlderMsg: "Сохранена старая версия ({saved}). Твой текущий выбор ({current}) ещё не сохранён.",
      saveCurrentBtn: "Сохранить текущий: {current}",
    }),
    "zh-Hans": Object.freeze({
      unsavedChip: "未保存的修改",
      conflictTitle: "另一个标签页有较新版本",
      conflictBody: "另一个标签页已保存较新版本（{target}：{live}）。你的草稿（{mine}）没有覆盖它。",
      conflictKeepBtn: "保留较新版本",
      conflictOverwriteBtn: "替换为我的",
      conflictKeptMsg: "已安全保留较新版本（{live}）。",
      savedOlderMsg: "已保存的是旧版本（{saved}）。你当前的选择（{current}）尚未保存。",
      saveCurrentBtn: "保存当前：{current}",
    }),
    ja: Object.freeze({
      unsavedChip: "ほぞんしていないへんこう",
      conflictTitle: "べつのタブにあたらしいバージョン",
      conflictBody: "べつのタブであたらしいバージョンがほぞんされています（{target}：{live}）。あなたのえらび（{mine}）はうわがきしませんでした。",
      conflictKeepBtn: "あたらしいほうをのこす",
      conflictOverwriteBtn: "わたしのでおきかえる",
      conflictKeptMsg: "あたらしいバージョン（{live}）をのこしたよ。",
      savedOlderMsg: "まえのバージョン（{saved}）がほぞんされました。いまのえらび（{current}）はまだほぞんされていません。",
      saveCurrentBtn: "いまのをほぞん：{current}",
    }),
    hi: Object.freeze({
      unsavedChip: "असहेजे बदलाव",
      conflictTitle: "दूसरे टैब में नया संस्करण",
      conflictBody: "दूसरे टैब में पहले ही नया संस्करण सहेजा गया है ({target}: {live})। तुम्हारे ड्राफ़्ट ({mine}) ने उसे नहीं बदला।",
      conflictKeepBtn: "नया संस्करण रखो",
      conflictOverwriteBtn: "मेरे संस्करण से बदलो",
      conflictKeptMsg: "नया संस्करण ({live}) सुरक्षित रखा गया।",
      savedOlderMsg: "पुराना विकल्प ({saved}) सहेजा गया। तुम्हारी मौजूदा पसंद ({current}) अभी सहेजी नहीं गई।",
      saveCurrentBtn: "अभी सहेजो: {current}",
    }),
  });

  let deps = { read: null, write: null };
  let activeDialog = null;
  let activeTab = "circuit";
  let denSub = "density";
  let obsSub = "planets";
  let bookFilter = "all";

  // Interactive experiment states (ephemeral, zero save bloat)
  let cirState = { closed: true, mode: "single", material: "copper" };
  let denState = { liquid: "fresh", object: "egg" };
  let mixState = { id: "sugar", mixed: false };
  let babkaHerb = "lavender";
  let storyFocus = null;
  const NAV_PLANETS = Object.freeze(["venus", "mars", "jupiter", "saturn"]);
  let planetId = "venus";
  let moonIdx = 4;
  let seasonId = "summer";
  let daySlotId = "noon";
  const HYP_GROUPS = Object.freeze({
    circuit: ["cir_closed", "cir_conductor", "cir_parallel"],
    density: ["den_ice", "den_salt", "mix_reaction"],
    observatory: ["obs_orbits", "obs_gas", "obs_moon"],
    seasons: ["sea_daynight", "sea_tilt", "sea_daylen"],
  });
  let selectedHyp = {};
  let triedHyp = {};
  let hypFeedback = {};
  const pendingByProfile = new Map();
  const storyQueueByProfile = new Map();
  const storySessionByProfile = new Map();
  let saving = false;

  function canonObj(val) {
    if (!val || typeof val !== "object") return null;
    return typeof MestoZapis !== "undefined" && MestoZapis.canonical
      ? MestoZapis.canonical(val)
      : JSON.stringify(val);
  }

  function canonicalBabka(note) {
    if (!note || typeof note !== "object") return null;
    return canonObj({ herb: note.herb, mix: note.mix });
  }

  function canonicalKapitan(log) {
    if (!log || typeof log !== "object") return null;
    return canonObj({ moonIdx: log.moonIdx, planetId: log.planetId });
  }

  function getStorySession(pKey) {
    const key = pKey || "__default__";
    let sess = storySessionByProfile.get(key);
    if (!sess) {
      sess = {
        babkaBase: undefined,
        kapitanBase: undefined,
        babkaDraft: null,
        kapitanDraft: null,
        babkaDirty: false,
        kapitanDirty: false,
        conflictState: null,
        staleNotices: {},
        lastErrorReason: "",
        activeHooks: null,
      };
      storySessionByProfile.set(key, sess);
    }
    return sess;
  }

  function activeIdFor(groupIds, rs) {
    const key = groupIds.join(",");
    if (groupIds.includes(selectedHyp[key])) return selectedHyp[key];
    const firstLocked = groupIds.find((id) => !rs?.discoveries?.find((d) => d.id === id)?.byLab);
    return firstLocked || groupIds[0];
  }

  function markTried(groupIds) {
    if (!groupIds || !groupIds.length) return;
    const rs = typeof LabRules !== "undefined" ? LabRules.readState(deps.read?.()?.priebeh) : null;
    const id = activeIdFor(groupIds, rs);
    if (id) triedHyp[id] = true;
  }

  function pendingMapFor(pKey) {
    let m = pendingByProfile.get(pKey);
    if (!m) {
      m = new Map();
      pendingByProfile.set(pKey, m);
    }
    return m;
  }

  function storyQueueFor(pKey, ownerProfileId) {
    let q = storyQueueByProfile.get(pKey);
    if (!q) {
      if (typeof MestoZapis === "undefined") return null;
      q = MestoZapis.createRetryQueue({ ownerProfileId });
      storyQueueByProfile.set(pKey, q);
    }
    return q;
  }

  function hasPending(pKey) {
    const m = pendingByProfile.get(pKey);
    const q = storyQueueByProfile.get(pKey);
    const s = storySessionByProfile.get(pKey);
    return Boolean((m && m.size > 0) || (q && q.size() > 0) || s?.conflictState);
  }

  function currentProfileKey() {
    try {
      if (typeof MestoProfily !== "undefined") {
        const id = (typeof MestoProfily.active === "function" ? MestoProfily.active()?.id : "")
          || (typeof MestoProfily.list === "function" ? MestoProfily.list()?.aktivnyId : "");
        if (id) return String(id);
      }
    } catch (_) {}
    const s = deps.read?.();
    return `${s?.nastavenia?.jazyk || ""}:${s?.nastavenia?.rocnik || ""}`;
  }



  function uiCode(state) {
    if (typeof kodRozhrania === "function" && state?.nastavenia) return kodRozhrania(state.nastavenia);
    return state?.nastavenia?.jazykRozhrania || state?.nastavenia?.jazyk || "sk";
  }

  function textFor(code) {
    return Object.assign({}, COPY[code] || COPY.en, COPY_V52[code] || COPY_V52.en);
  }

  function hasDomeTower(stateOrPriebeh) {
    return typeof LabRules !== "undefined" ? LabRules.hasDomeTower(stateOrPriebeh) : false;
  }

  function isUnlocked(stateOrPriebeh) {
    return typeof LabRules !== "undefined" ? LabRules.isUnlocked(stateOrPriebeh) : false;
  }

  function mapTitle(code) {
    return textFor(code).mapTitle;
  }

  function progressBannerText(state, code) {
    const t = textFor(code);
    const rs = typeof LabRules !== "undefined" ? LabRules.readState(state?.priebeh) : { unlockedCount: 0, scienceTotal: 0 };
    return t.bannerSub.replace("{u}", String(rs.unlockedCount)).replace("{s}", String(rs.scienceTotal));
  }

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function stopVoice() {
    if (typeof MestoHlas !== "undefined" && typeof MestoHlas.stop === "function") MestoHlas.stop();
  }

  function attachTts(targetEl, spokenText, code) {
    if (typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function") {
      return MestoHlas.attachExplanation(targetEl, spokenText, code, code);
    }
    return targetEl;
  }

  async function persistDiscovery(pKey, ownerProfileId, targetId, chosenIdx, tabSnap) {
    if (!deps.write || saving) return false;
    saving = true;
    let milestoneMsg = false;
    let wr;
    try {
      wr = await MestoZapis.runStrictWrite(
        deps.write,
        (s) => {
          const res = LabRules.recordDiscovery(s.priebeh, targetId);
          if (!res.saved) return null;
          LabRules.setLastTab(s.priebeh, tabSnap);
          milestoneMsg = Boolean(res.milestoneAdded);
          return s.priebeh;
        },
        ownerProfileId
      );
    } finally {
      saving = false;
    }
    const sess = getStorySession(pKey);
    if (wr.ok || wr.reason === "noop") {
      const map = pendingByProfile.get(pKey);
      if (map) {
        map.delete(targetId);
        if (map.size === 0) pendingByProfile.delete(pKey);
      }
      if (!hasPending(pKey)) sess.lastErrorReason = "";
      hypFeedback[targetId] = { chosen: chosenIdx, ok: true, saved: true, failed: false, milestone: wr.ok && milestoneMsg };
      return true;
    }
    pendingMapFor(pKey).set(targetId, { id: targetId, chosenIdx, tabSnap });
    sess.lastErrorReason = wr.reason;
    hypFeedback[targetId] = { chosen: chosenIdx, ok: true, saved: false, failed: true, milestone: false };
    return false;
  }

  function recordStoryConflict(pKey, entry, detail, t) {
    const sess = getStorySession(pKey);
    const freshState = detail?.stav || deps.read?.();
    const rs = typeof LabRules !== "undefined" ? LabRules.readState(freshState?.priebeh) : null;
    const key = entry?.key || "";
    const isBabka = key === "story:babka";
    const which = isBabka ? "babka" : "kapitan";
    const liveItem = isBabka ? rs?.grandmaNote : rs?.captainLog;
    const liveSummary = isBabka
      ? (liveItem ? `${t.herbs?.[liveItem.herb] || liveItem.herb} · ${t.mixes?.[liveItem.mix] || liveItem.mix}` : "—")
      : (liveItem ? `${t.moonPhases?.[liveItem.moonIdx] || liveItem.moonIdx} · ${t.planets?.[liveItem.planetId]?.[0] || liveItem.planetId}` : "—");
    sess.conflictState = {
      key,
      which,
      label: entry?.label || (isBabka ? t.babkaTarget : t.kapitanTarget),
      snap: entry?.meta?.snap || null,
      snapSummary: entry?.meta?.snapSummary || "",
      liveItem,
      liveSummary,
    };
    sess.lastErrorReason = "conflict";
    sess.activeHooks?.setStatus(which, "");
  }

  function syncStoryNoopKey(sess, key) {
    const rsNow = typeof LabRules !== "undefined" ? LabRules.readState(deps.read?.()?.priebeh) : null;
    if (key === "story:babka") {
      const liveC = canonicalBabka(rsNow?.grandmaNote);
      sess.babkaBase = liveC;
      if (canonicalBabka(sess.babkaDraft) === liveC) {
        sess.babkaDirty = false;
        delete sess.staleNotices["story:babka"];
      }
    } else if (key === "story:kapitan") {
      const liveC = canonicalKapitan(rsNow?.captainLog);
      sess.kapitanBase = liveC;
      if (canonicalKapitan(sess.kapitanDraft) === liveC) {
        sess.kapitanDirty = false;
        delete sess.staleNotices["story:kapitan"];
      }
    }
  }

  async function persistStoryNote(pKey, ownerProfileId, { key, label, meta = null, apply, onOk, t }) {
    if (!deps.write || saving) return false;
    saving = true;
    let info = null;
    let wr;
    try {
      wr = await MestoZapis.runStrictWrite(
        deps.write,
        (s) => {
          const res = apply(s);
          if (res === "konflikt") return "konflikt";
          if (res === false || res === null) return null;
          info = res;
          return s.priebeh;
        },
        ownerProfileId
      );
    } finally {
      saving = false;
    }
    const sess = getStorySession(pKey);
    if (wr.reason === "conflict") {
      const q = storyQueueFor(pKey, ownerProfileId);
      const entryObj = {
        key,
        label: label || key,
        ownerProfileId,
        meta,
        apply,
        onSuccess: (resInfo) => { onOk?.(resInfo); },
      };
      q?.set(entryObj);
      recordStoryConflict(pKey, entryObj, wr.detail, t || textFor(uiCode(deps.read?.())));
      return false;
    }
    if (wr.ok || wr.reason === "noop") {
      const existingQ = storyQueueByProfile.get(pKey);
      if (existingQ) {
        existingQ.remove(key);
        if (existingQ.size() === 0) storyQueueByProfile.delete(pKey);
      }
      if (sess.conflictState?.key === key) sess.conflictState = null;
      if (!hasPending(pKey)) sess.lastErrorReason = "";
      if (wr.ok) {
        onOk?.(info);
        return true;
      }
      syncStoryNoopKey(sess, key);
      return false;
    }
    const q = storyQueueFor(pKey, ownerProfileId);
    q?.set({
      key,
      label: label || key,
      ownerProfileId,
      meta,
      apply,
      onSuccess: (resInfo) => { onOk?.(resInfo); },
    });
    sess.lastErrorReason = wr.reason;
    return false;
  }

  async function flushPendingDiscoveries(pKey, ownerProfileId, onStorySaved, t) {
    if (!deps.write || saving) return false;
    const sess = getStorySession(pKey);
    const map = pendingByProfile.get(pKey);
    const sq = storyQueueByProfile.get(pKey);
    const hasDisc = Boolean(map && map.size > 0);
    const hasStory = Boolean(sq && sq.size() > 0);
    if (!hasDisc && !hasStory) return true;
    const activeId = MestoZapis.readActiveProfileId();
    if (ownerProfileId && activeId && activeId !== ownerProfileId) {
      sess.lastErrorReason = "profile_mismatch";
      return false;
    }
    let ok = true;
    if (hasDisc) {
      saving = true;
      const batch = Array.from(map.values());
      const milestoneIds = new Set();
      let lastTab = batch[batch.length - 1]?.tabSnap || activeTab;
      let wr;
      try {
        wr = await MestoZapis.runStrictWrite(
          deps.write,
          (s) => {
            milestoneIds.clear();
            let anySaved = false;
            for (const item of batch) {
              const res = LabRules.recordDiscovery(s.priebeh, item.id);
              if (res.saved) {
                anySaved = true;
                if (res.milestoneAdded) milestoneIds.add(item.id);
              }
            }
            if (!anySaved) return null;
            LabRules.setLastTab(s.priebeh, lastTab);
            return s.priebeh;
          },
          ownerProfileId
        );
      } finally {
        saving = false;
      }
      if (wr.ok || wr.reason === "noop") {
        for (const item of batch) {
          map.delete(item.id);
          hypFeedback[item.id] = {
            chosen: item.chosenIdx,
            ok: true,
            saved: true,
            failed: false,
            milestone: wr.ok && milestoneIds.has(item.id),
          };
        }
        if (map.size === 0) pendingByProfile.delete(pKey);
      } else {
        sess.lastErrorReason = wr.reason;
        ok = false;
      }
    }
    if (ok && sq && sq.size() > 0) {
      saving = true;
      let sRes;
      try {
        sRes = await sq.flush(deps.write, { atomic: false });
      } finally {
        saving = false;
      }
      if (Array.isArray(sRes.savedKeys) && typeof onStorySaved === "function") {
        for (const k of sRes.savedKeys) onStorySaved(k);
      }
      if (Array.isArray(sRes.noopKeys)) {
        for (const nk of sRes.noopKeys) syncStoryNoopKey(sess, nk);
      }
      if (sRes.reason === "conflict") {
        recordStoryConflict(pKey, sRes.conflictEntry, sRes.conflictDetail, t || textFor(uiCode(deps.read?.())));
        ok = false;
      } else if (!sRes.ok) {
        sess.lastErrorReason = sRes.reason;
        ok = false;
      } else if (sq.size() === 0) {
        storyQueueByProfile.delete(pKey);
      }
    }
    if (ok && !hasPending(pKey)) sess.lastErrorReason = "";
    return ok;
  }

  function renderHypothesisBox(areaIds, code, t, tier, band, rerender, pKey, ownerProfileId) {
    const st = deps.read();
    const rs = LabRules.readState(st?.priebeh);
    const wrap = el("section", null, "lab-hyp-box");
    const stepBar = el("div", null, "lab-steps-strip");
    stepBar.dataset.labSteps = "1";
    const key = areaIds.join(",");
    const activeId = activeIdFor(areaIds, rs);
    selectedHyp[key] = activeId;
    const discState = rs.discoveries.find((x) => x.id === activeId);
    const fbCheck = hypFeedback[activeId];
    const tried = Boolean(triedHyp[activeId]);
    const activeStepIdx = (fbCheck?.saved || (!fbCheck && discState?.byLab))
      ? 3
      : (fbCheck?.failed || (fbCheck && fbCheck.ok === false && tried)
        ? 2
        : ((fbCheck && fbCheck.ok === false) || tried ? 1 : 0));
    t.steps.forEach((lbl, si) => {
      const sp = el("span", lbl, "lab-step-pill" + (si === activeStepIdx ? " aktivny" : (si < activeStepIdx ? " hotovy" : "")));
      stepBar.append(sp);
    });
    wrap.append(stepBar);
    if (band === "young" && t.youngGoalHint) {
      wrap.append(attachTts(el("p", t.youngGoalHint, "lab-young-goal"), t.youngGoalHint, code));
    }

    const pickRow = el("div", null, "lab-hyp-pilulky");

    for (const id of areaIds) {
      const d = rs.discoveries.find((x) => x.id === id);
      const b = el("button", `${d?.icon || "🔬"} ${t.disc[id][0]}`, "kronika-filter lab-hyp-chip");
      b.type = "button";
      b.dataset.labHypSelect = id;
      b.setAttribute("aria-pressed", String(id === activeId));
      if (d?.byLab) b.classList.add("hotove");
      b.addEventListener("click", () => {
        selectedHyp[key] = id;
        rerender();
      });
      pickRow.append(b);
    }
    wrap.append(pickRow);

    const hyp = LabRules.HYPOTHESES.find((h) => h.id === activeId);
    if (!hyp) return wrap;

    const [qText, optLabels] = t.hyps[activeId];
    const qWrap = el("div", null, "lab-hyp-otazka");
    qWrap.append(attachTts(el("p", qText, "lab-hyp-prompt"), qText, code));

    const opts = el("div", null, "lab-hyp-moznosti");
    const fb = hypFeedback[activeId];
    optLabels.forEach((lbl, idx) => {
      const btn = el("button", lbl, "stavba-akcia lab-hyp-opt");
      btn.type = "button";
      btn.dataset.labHypOpt = `${activeId}:${idx}`;
      if (fb) {
        if (fb.chosen === idx) btn.classList.add(fb.ok ? "spravne" : "zle");
        else if (discState?.byLab && idx === hyp.correct) btn.classList.add("spravne");
      } else if (discState?.byLab && idx === hyp.correct) {
        btn.classList.add("spravne");
      }
      btn.addEventListener("click", async () => {
        if (saving) return;
        const ok = idx === hyp.correct;
        if (!ok) {
          const isPending = Boolean(pendingByProfile.get(pKey)?.has(activeId));
          hypFeedback[activeId] = { chosen: idx, ok: false, saved: false, failed: isPending, milestone: false };
          rerender();
          return;
        }
        const curSt = deps.read();
        const curRs = LabRules.readState(curSt?.priebeh);
        const alreadySaved = Boolean(curRs.discoveries.find((x) => x.id === activeId)?.byLab) && curRs.first === 1;
        if (alreadySaved) {
          hypFeedback[activeId] = { chosen: idx, ok: true, saved: true, failed: false, milestone: false };
          rerender();
          return;
        }
        const targetId = activeId;
        const chosenIdx = idx;
        const tabSnap = activeTab;
        await persistDiscovery(pKey, ownerProfileId, targetId, chosenIdx, tabSnap);
        rerender();
      });
      opts.append(btn);
    });
    qWrap.append(opts);

    const explain = tier === "upper" ? t.disc[activeId][2] : t.disc[activeId][1];
    if (fb) {
      if (fb.ok === false) {
        const note = el("p", t.hypNo, "lab-hyp-fb tip");
        note.setAttribute("role", "status");
        qWrap.append(note);
      } else if (fb.saved) {
        const msg = `${t.hypOk} ${explain}${fb.milestone ? " " + t.firstMilestone : ""}`;
        const note = el("p", msg, "lab-hyp-fb ok");
        note.setAttribute("role", "status");
        qWrap.append(attachTts(note, explain, code));
        const nextId = areaIds.find((id) => id !== activeId && !rs.discoveries.find((d) => d.id === id)?.byLab) || areaIds[(areaIds.indexOf(activeId) + 1) % areaIds.length];
        if (nextId && nextId !== activeId) {
          const nb = el("button", t.nextHypBtn, "stavba-akcia lab-hyp-next");
          nb.type = "button";
          nb.dataset.labHypNext = nextId;
          nb.addEventListener("click", () => {
            selectedHyp[key] = nextId;
            rerender();
          });
          qWrap.append(nb);
        }
      } else if (fb.failed) {
        const note = el("p", t.hypSaveFail, "lab-hyp-fb tip");
        note.dataset.labSavePending = "1";
        note.setAttribute("role", "status");
        qWrap.append(note);
      }
    } else if (discState?.byLab) {
      const msg = `${t.alreadyDiscovered} ${explain}`;
      const note = el("p", msg, "lab-hyp-fb ok");
      note.setAttribute("role", "status");
      qWrap.append(attachTts(note, explain, code));
    }

    wrap.append(qWrap);
    return wrap;
  }

  function buildDeepBox(areaKey, t, code, band) {
    if (band !== "older" || !t.deepNotes?.[areaKey]) return null;
    const det = el("details", null, "lab-deep-box");
    det.dataset.labDeep = areaKey;
    const sum = el("summary", "🔎 " + t.deepTitle);
    const p = el("p", t.deepNotes[areaKey], "kronika-vysvetlenie");
    det.append(sum, attachTts(p, t.deepNotes[areaKey], code));
    return det;
  }

  function open(initialTab, initialSub, initialStoryFocus = null) {
    if (!deps.read) return false;
    const init = deps.read();
    if (!isUnlocked(init)) return false;

    if (activeDialog?.open) activeDialog.close();
    stopVoice();

    const code = uiCode(init);
    const t = textFor(code);
    const saved = LabRules.readState(init.priebeh);
    activeTab = LabRules.VALID_TABS.includes(initialTab) ? initialTab : saved.tab;
    denSub = (activeTab === "density" && (initialSub === "density" || initialSub === "mixtures")) ? initialSub : "density";
    obsSub = (activeTab === "observatory" && (initialSub === "planets" || initialSub === "moon" || initialSub === "seasons")) ? initialSub : "planets";
    bookFilter = "all";
    storyFocus = (initialStoryFocus === "babka" || initialStoryFocus === "kapitan") ? initialStoryFocus : null;
    const storyStatusMsg = { babka: "", kapitan: "" };
    cirState = { closed: true, mode: "single", material: "copper" };
    denState = { liquid: "fresh", object: "egg" };
    seasonId = "summer";
    daySlotId = "noon";
    selectedHyp = {};
    triedHyp = {};
    const ownerProfileId = typeof MestoZapis !== "undefined" ? MestoZapis.readTabProfileId() : null;
    const pKey = ownerProfileId || currentProfileKey();
    const sess = getStorySession(pKey);
    const hasBabkaQ = Boolean(storyQueueByProfile.get(pKey)?.has("story:babka"));
    const hasKapQ = Boolean(storyQueueByProfile.get(pKey)?.has("story:kapitan"));
    if ((!sess.babkaDirty && !hasBabkaQ) || !sess.babkaDraft) {
      babkaHerb = saved.grandmaNote?.herb || "lavender";
      mixState = saved.grandmaNote?.mix
        ? { id: saved.grandmaNote.mix, mixed: true }
        : { id: "sugar", mixed: false };
      sess.babkaDraft = { herb: babkaHerb, mix: mixState.id };
      sess.babkaBase = canonicalBabka(saved.grandmaNote);
      sess.babkaDirty = false;
    } else {
      babkaHerb = sess.babkaDraft.herb || "lavender";
      mixState = { id: sess.babkaDraft.mix || "sugar", mixed: true };
    }
    if ((!sess.kapitanDirty && !hasKapQ) || !sess.kapitanDraft) {
      moonIdx = saved.captainLog ? saved.captainLog.moonIdx : 4;
      planetId = (saved.captainLog && NAV_PLANETS.includes(saved.captainLog.planetId))
        ? saved.captainLog.planetId
        : "venus";
      sess.kapitanDraft = { moonIdx, planetId };
      sess.kapitanBase = canonicalKapitan(saved.captainLog);
      sess.kapitanDirty = false;
    } else {
      moonIdx = Number.isInteger(sess.kapitanDraft.moonIdx) ? sess.kapitanDraft.moonIdx : 4;
      planetId = NAV_PLANETS.includes(sess.kapitanDraft.planetId) ? sess.kapitanDraft.planetId : "venus";
    }
    const babkaSummary = (obj) => obj ? `${t.herbs?.[obj.herb] || obj.herb} · ${t.mixes?.[obj.mix] || obj.mix}` : "—";
    const kapitanSummary = (obj) => obj ? `${t.moonPhases?.[obj.moonIdx] || obj.moonIdx} · ${t.planets?.[obj.planetId]?.[0] || obj.planetId}` : "—";
    const syncBabkaDraft = () => {
      sess.babkaDraft = { herb: babkaHerb, mix: mixState.id };
      const rsNow = LabRules.readState(deps.read?.()?.priebeh);
      const liveC = canonicalBabka(rsNow?.grandmaNote);
      const curC = canonicalBabka(sess.babkaDraft);
      sess.babkaDirty = curC !== liveC || Boolean(storyQueueByProfile.get(pKey)?.has("story:babka"));
      if (sess.staleNotices["story:babka"] && curC === liveC) delete sess.staleNotices["story:babka"];
    };
    const syncKapitanDraft = (pidOverride = null) => {
      const pVal = NAV_PLANETS.includes(pidOverride || planetId) ? (pidOverride || planetId) : "venus";
      sess.kapitanDraft = { moonIdx, planetId: pVal };
      const rsNow = LabRules.readState(deps.read?.()?.priebeh);
      const liveC = canonicalKapitan(rsNow?.captainLog);
      const curC = canonicalKapitan(sess.kapitanDraft);
      sess.kapitanDirty = curC !== liveC || Boolean(storyQueueByProfile.get(pKey)?.has("story:kapitan"));
      if (sess.staleNotices["story:kapitan"] && curC === liveC) delete sess.staleNotices["story:kapitan"];
    };
    const existingPending = pendingByProfile.get(pKey);
    const nextFb = {};
    if (existingPending && existingPending.size > 0) {
      for (const [discId, entry] of Array.from(existingPending.entries())) {
        const alreadySaved = Boolean(saved.discoveries.find((d) => d.id === discId)?.byLab);
        if (alreadySaved) {
          existingPending.delete(discId);
        } else {
          nextFb[discId] = { chosen: entry.chosenIdx, ok: true, saved: false, failed: true, milestone: false };
        }
      }
      if (existingPending.size === 0) pendingByProfile.delete(pKey);
    }
    hypFeedback = nextFb;
    selectedHyp = {};
    triedHyp = {};
    if (!hasPending(pKey)) sess.lastErrorReason = "";

    const dlg = document.createElement("dialog");
    dlg.className = "kronika-dialog lab-dialog";
    dlg.dataset.lab = "1";
    dlg.lang = code;
    dlg.setAttribute("aria-labelledby", "lab-nadpis");

    const head = el("header", null, "kronika-hlava");
    const icon = (typeof FactoryWorkshop !== "undefined" && typeof FactoryWorkshop.picture === "function")
      ? FactoryWorkshop.picture("veda")
      : el("span", "🔬", "obyvatel-znak");
    if (icon.classList.contains("fw-picture")) icon.classList.add("modul-hlava-ikona");
    icon.setAttribute("aria-hidden", "true");
    const h2 = el("h2", t.title);
    h2.id = "lab-nadpis";
    const closeBtn = el("button", "×", "zavri");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", t.close);
    closeBtn.addEventListener("click", () => dlg.close());
    head.append(icon, h2, closeBtn);

    const tabsNav = el("div", null, "kronika-taby lab-taby");
    tabsNav.setAttribute("role", "tablist");
    const tabBtns = {};
    for (const key of LabRules.VALID_TABS) {
      const b = el("button", t.tabs[key], "kronika-tab");
      b.type = "button";
      b.dataset.labTab = key;
      b.setAttribute("role", "tab");
      b.addEventListener("click", () => {
        stopVoice();
        storyFocus = null;
        activeTab = key;
        render();
      });
      tabBtns[key] = b;
      tabsNav.append(b);
    }

    const errBox = el("div", null, "hudba-chyba-ulozenia");
    errBox.setAttribute("role", "alert");
    errBox.hidden = true;

    const body = el("div", null, "lab-telo");

    const foot = el("footer", null, "kronika-pata");
    const backBtn = el("button", t.back, "stavba-akcia");
    backBtn.type = "button";
    backBtn.addEventListener("click", () => dlg.close());
    foot.append(backBtn);

    dlg.append(head, tabsNav, errBox, body, foot);
    const hooks = {
      setStatus(which, msg) {
        storyStatusMsg[which] = msg;
      },
      render() {
        if (dlg.open) render();
      },
    };
    sess.activeHooks = hooks;

    const onProfileChanged = () => {
      if (dlg.open && hasPending(pKey)) {
        sess.lastErrorReason = "profile_mismatch";
        render();
      }
    };
    document.addEventListener("mesto:profil-zmeneny", onProfileChanged);
    dlg.addEventListener("close", () => {
      if (sess.activeHooks === hooks) sess.activeHooks = null;
      document.removeEventListener("mesto:profil-zmeneny", onProfileChanged);
      stopVoice();
      if (activeDialog === dlg) activeDialog = null;
      dlg.remove();
    });

    async function saveBabkaAction(snapOverride = null, overrideBase = undefined) {
      const snap = MestoZapis.deepFreeze(snapOverride || { herb: babkaHerb, mix: mixState.id });
      const snapCanon = canonicalBabka(snap);
      const snapSum = babkaSummary(snap);
      const expectedBase = overrideBase !== undefined
        ? overrideBase
        : (sess.babkaBase !== undefined ? sess.babkaBase : canonicalBabka(LabRules.readState(deps.read()?.priebeh)?.grandmaNote));
      await persistStoryNote(pKey, ownerProfileId, {
        key: "story:babka",
        label: t.babkaTarget,
        meta: { snap, snapCanonical: snapCanon, snapSummary: snapSum },
        t,
        apply: (s) => {
          const liveCanon = canonicalBabka(LabRules.readState(s.priebeh)?.grandmaNote);
          if (expectedBase !== undefined && liveCanon !== expectedBase && liveCanon !== snapCanon) return "konflikt";
          return LabRules.saveGrandmaNote(s.priebeh, snap) ? s.priebeh : null;
        },
        onOk: () => {
          const persistedCanon = canonicalBabka(LabRules.readState(deps.read()?.priebeh)?.grandmaNote) || snapCanon;
          sess.babkaBase = persistedCanon;
          sess.conflictState = sess.conflictState?.key === "story:babka" ? null : sess.conflictState;
          const curCanon = canonicalBabka(sess.babkaDraft);
          if (curCanon !== persistedCanon) {
            sess.babkaDirty = true;
            sess.staleNotices["story:babka"] = { savedSummary: snapSum };
            sess.activeHooks?.setStatus("babka", "");
          } else {
            sess.babkaDirty = false;
            delete sess.staleNotices["story:babka"];
            sess.activeHooks?.setStatus("babka", t.babkaSavedMsg);
          }
        },
      });
      sess.activeHooks?.render();
    }

    async function saveKapitanAction(kapPlanet, snapOverride = null, overrideBase = undefined) {
      const snap = MestoZapis.deepFreeze(snapOverride || { moonIdx, planetId: kapPlanet });
      const snapCanon = canonicalKapitan(snap);
      const snapSum = kapitanSummary(snap);
      const expectedBase = overrideBase !== undefined
        ? overrideBase
        : (sess.kapitanBase !== undefined ? sess.kapitanBase : canonicalKapitan(LabRules.readState(deps.read()?.priebeh)?.captainLog));
      await persistStoryNote(pKey, ownerProfileId, {
        key: "story:kapitan",
        label: t.kapitanTarget,
        meta: { snap, snapCanonical: snapCanon, snapSummary: snapSum },
        t,
        apply: (s) => {
          const liveCanon = canonicalKapitan(LabRules.readState(s.priebeh)?.captainLog);
          if (expectedBase !== undefined && liveCanon !== expectedBase && liveCanon !== snapCanon) return "konflikt";
          return LabRules.saveCaptainLog(s.priebeh, snap) ? s.priebeh : null;
        },
        onOk: () => {
          const persistedCanon = canonicalKapitan(LabRules.readState(deps.read()?.priebeh)?.captainLog) || snapCanon;
          sess.kapitanBase = persistedCanon;
          sess.conflictState = sess.conflictState?.key === "story:kapitan" ? null : sess.conflictState;
          const curCanon = canonicalKapitan(sess.kapitanDraft);
          if (curCanon !== persistedCanon) {
            sess.kapitanDirty = true;
            sess.staleNotices["story:kapitan"] = { savedSummary: snapSum };
            sess.activeHooks?.setStatus("kapitan", "");
          } else {
            sess.kapitanDirty = false;
            delete sess.staleNotices["story:kapitan"];
            sess.activeHooks?.setStatus("kapitan", t.kapitanSavedMsg);
          }
        },
      });
      sess.activeHooks?.render();
    }

    function renderErr() {
      const cs = sess.conflictState;
      const showErr = hasPending(pKey);
      errBox.hidden = !showErr;
      errBox.dataset.labSaveError = showErr && !cs ? "1" : "0";
      errBox.className = cs ? "zapis-konflikt-box hudba-chyba-ulozenia" : "hudba-chyba-ulozenia";
      if (!showErr) {
        delete errBox.dataset.labConflict;
        errBox.replaceChildren();
        return;
      }
      if (cs) {
        errBox.dataset.labConflict = "1";
        const bodyTxt = t.conflictBody
          .replace("{target}", cs.label)
          .replace("{live}", cs.liveSummary)
          .replace("{mine}", cs.snapSummary);
        const row = el("div", null, "hudba-akcie");
        const keepBtn = el("button", t.conflictKeepBtn, "stavba-akcia hlavne");
        keepBtn.type = "button";
        keepBtn.dataset.labConflictKeep = "1";
        keepBtn.addEventListener("click", () => {
          if (saving) return;
          const sq = storyQueueByProfile.get(pKey);
          if (sq) {
            sq.remove(cs.key);
            if (sq.size() === 0) storyQueueByProfile.delete(pKey);
          }
          const rsNow = LabRules.readState(deps.read()?.priebeh);
          let keptText = cs.liveSummary;
          if (cs.which === "babka") {
            const liveItem = rsNow?.grandmaNote;
            sess.babkaBase = canonicalBabka(liveItem);
            babkaHerb = liveItem?.herb || "lavender";
            mixState = { id: liveItem?.mix || "sugar", mixed: Boolean(liveItem?.mix) };
            sess.babkaDraft = { herb: babkaHerb, mix: mixState.id };
            sess.babkaDirty = false;
            keptText = babkaSummary(liveItem);
          } else {
            const liveItem = rsNow?.captainLog;
            sess.kapitanBase = canonicalKapitan(liveItem);
            moonIdx = liveItem ? liveItem.moonIdx : 4;
            planetId = liveItem && NAV_PLANETS.includes(liveItem.planetId) ? liveItem.planetId : "venus";
            sess.kapitanDraft = { moonIdx, planetId };
            sess.kapitanDirty = false;
            keptText = kapitanSummary(liveItem);
          }
          delete sess.staleNotices[cs.key];
          storyStatusMsg[cs.which] = t.conflictKeptMsg.replace("{live}", keptText);
          sess.conflictState = null;
          if (!hasPending(pKey)) sess.lastErrorReason = "";
          render();
        });
        const owBtn = el("button", t.conflictOverwriteBtn, "stavba-akcia");
        owBtn.type = "button";
        owBtn.dataset.labConflictOverwrite = "1";
        owBtn.addEventListener("click", async () => {
          if (saving || !cs.snap) return;
          if (cs.which === "babka") {
            await saveBabkaAction(cs.snap, canonicalBabka(cs.liveItem));
          } else {
            await saveKapitanAction(cs.snap.planetId, cs.snap, canonicalKapitan(cs.liveItem));
          }
        });
        row.append(keepBtn, owBtn);
        errBox.replaceChildren(el("strong", "⚠ " + t.conflictTitle), el("p", bodyTxt), row);
        return;
      }
      delete errBox.dataset.labConflict;
      const sqLabels = storyQueueByProfile.get(pKey)?.labels() || [];
      const msgText = sess.lastErrorReason === "profile_mismatch"
        ? t.profileErr
        : (sqLabels.length && t.saveErrTarget
          ? t.saveErrTarget.replace("{target}", sqLabels.join(", "))
          : t.saveErr);
      const msg = el("span", msgText);
      const retry = el("button", t.retryBtn, "stavba-akcia hlavne");
      retry.type = "button";
      retry.dataset.labRetry = "1";
      retry.addEventListener("click", async () => {
        if (saving || retry.disabled) return;
        retry.disabled = true;
        await flushPendingDiscoveries(pKey, ownerProfileId, null, t);
        if (!dlg.open) return;
        render();
      });
      const cancel = el("button", t.cancelRetry, "stavba-akcia");
      cancel.type = "button";
      cancel.dataset.labCancelRetry = "1";
      cancel.addEventListener("click", () => {
        if (saving) return;
        const map = pendingByProfile.get(pKey);
        if (map) {
          for (const dropId of map.keys()) {
            if (hypFeedback[dropId]?.failed) delete hypFeedback[dropId];
          }
          pendingByProfile.delete(pKey);
        }
        storyQueueByProfile.delete(pKey);
        sess.conflictState = null;
        storyStatusMsg.babka = "";
        storyStatusMsg.kapitan = "";
        sess.lastErrorReason = "";
        render();
      });
      errBox.replaceChildren(msg, retry, cancel);
    }

    function renderCircuit(state, tier, band) {
      const evalRes = LabRules.evaluateCircuit(cirState);
      const layout = el("div", null, "lab-dvojica");

      const stage = el("div", null, "lab-scena");
      const svgWrap = el("div", null, "lab-svg-obal");
      svgWrap.innerHTML = LabRules.circuitSvg(evalRes);
      svgWrap.dataset.labCircuitStage = "1";
      svgWrap.setAttribute("role", "button");
      svgWrap.setAttribute("tabindex", "0");
      svgWrap.setAttribute("aria-pressed", String(evalRes.closed));
      svgWrap.setAttribute("aria-label", `${t.cirSwitch}: ${evalRes.closed ? t.cirOn : t.cirOff}`);
      svgWrap.style.cursor = "pointer";
      const toggleCircuit = (restoreFocus = false) => {
        cirState.closed = !cirState.closed;
        markTried(HYP_GROUPS.circuit);
        render();
        if (restoreFocus === true) {
          body.querySelector("[data-lab-circuit-stage='1']")?.focus();
        }
      };
      svgWrap.addEventListener("click", () => toggleCircuit(false));
      svgWrap.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleCircuit(true);
        }
      });
      const statusText = evalRes.lit
        ? t.cirLit.replace("{b}", String(Math.round(evalRes.brightness * 100)))
        : (!evalRes.closed ? t.cirOffState : t.cirInsState);
      const status = el("p", statusText, `lab-stav ${evalRes.lit ? "svieti" : "tma"}`);
      status.setAttribute("aria-live", "polite");
      status.dataset.labCircuitStatus = evalRes.lit ? "lit" : "off";
      stage.append(svgWrap, status);

      const ctrl = el("div", null, "lab-ovladanie");
      const swBtn = el("button", `${t.cirSwitch}: ${evalRes.closed ? t.cirOn : t.cirOff}`, `stavba-akcia lab-switch-btn${evalRes.closed ? " hlavne" : ""}`);
      swBtn.type = "button";
      swBtn.dataset.labSwitch = "1";
      swBtn.setAttribute("aria-pressed", String(evalRes.closed));
      swBtn.addEventListener("click", () => toggleCircuit(false));
      ctrl.append(swBtn);

      ctrl.append(el("span", t.cirModeLabel, "lab-sekcia-label"));
      const modeRow = el("div", null, "lab-cip-riadok");
      for (const m of ["single", "series", "parallel"]) {
        const mb = el("button", t.cirModes[m], "kronika-filter lab-cip");
        mb.type = "button";
        mb.dataset.labCircuitMode = m;
        mb.setAttribute("aria-pressed", String(cirState.mode === m));
        mb.addEventListener("click", () => { if (cirState.mode !== m) { cirState.mode = m; markTried(HYP_GROUPS.circuit); render(); } });
        modeRow.append(mb);
      }
      ctrl.append(modeRow);

      ctrl.append(el("span", t.cirMatLabel, "lab-sekcia-label"));
      const matRow = el("div", null, "lab-cip-riadok lab-mat-mriezka");
      for (const mat of LabRules.MATERIALS) {
        const b = el("button", t.mats[mat.id], "kronika-filter lab-cip");
        b.type = "button";
        b.dataset.labMaterial = mat.id;
        b.setAttribute("aria-pressed", String(cirState.material === mat.id));
        const dot = el("span", "", "lab-mat-bod");
        dot.style.backgroundColor = mat.color;
        dot.setAttribute("aria-hidden", "true");
        b.prepend(dot);
        b.addEventListener("click", () => { if (cirState.material !== mat.id) { cirState.material = mat.id; markTried(HYP_GROUPS.circuit); render(); } });
        matRow.append(b);
      }
      ctrl.append(matRow);

      const whyObj = !evalRes.closed
        ? t.cirWhyOpen
        : (!evalRes.conductor ? t.cirWhyIns : (evalRes.mode === "series" ? t.cirWhySeries : (evalRes.mode === "parallel" ? t.cirWhyParallel : t.cirWhySingle)));
      const whyText = whyObj[tier];
      const whyBox = el("div", null, "lab-why-karta");
      whyBox.append(el("strong", t.whyLabel));
      whyBox.append(attachTts(el("p", whyText, "kronika-vysvetlenie"), whyText, code));
      ctrl.append(whyBox);

      layout.append(stage, ctrl);
      const nodes = [renderHypothesisBox(HYP_GROUPS.circuit, code, t, tier, band, render, pKey, ownerProfileId), layout];
      const deep = buildDeepBox("circuit", t, code, band);
      if (deep) nodes.push(deep);
      body.replaceChildren(...nodes);
    }

    function renderDensity(state, tier, band) {
      const subBar = el("div", null, "lab-sub-taby");
      for (const sk of ["density", "mixtures"]) {
        const sb = el("button", t.denSub[sk], "kronika-filter lab-sub-btn");
        sb.type = "button";
        sb.dataset.labDenSub = sk;
        sb.setAttribute("aria-pressed", String(denSub === sk));
        sb.addEventListener("click", () => { stopVoice(); denSub = sk; render(); });
        subBar.append(sb);
      }

      const layout = el("div", null, "lab-dvojica");
      const stage = el("div", null, "lab-scena");
      const ctrl = el("div", null, "lab-ovladanie");

      if (denSub === "mixtures") {
        const svgWrap = el("div", null, "lab-svg-obal");
        svgWrap.innerHTML = LabRules.beakerSvg({ mode: "mixtures", mixtureId: mixState.id, mixed: mixState.mixed });
        const status = el("p", t.mixes[mixState.id], "lab-stav svieti");
        stage.append(svgWrap, status);

        ctrl.append(el("span", t.mixLabel, "lab-sekcia-label"));
        const mr = el("div", null, "lab-cip-riadok");
        for (const m of LabRules.MIXTURES) {
          const mb = el("button", t.mixes[m.id], "kronika-filter lab-cip");
          mb.type = "button";
          mb.dataset.labMixture = m.id;
          mb.setAttribute("aria-pressed", String(mixState.id === m.id));
          mb.addEventListener("click", () => {
            if (mixState.id !== m.id || mixState.mixed) {
              mixState = { id: m.id, mixed: false };
              syncBabkaDraft();
              storyStatusMsg.babka = "";
              markTried(HYP_GROUPS.density);
              render();
            }
          });
          mr.append(mb);
        }
        ctrl.append(mr);

        const actBtn = el("button", mixState.mixed ? t.mixReset : `🧪 ${t.mixBtn}`, `stavba-akcia lab-switch-btn${!mixState.mixed ? " hlavne" : ""}`);
        actBtn.type = "button";
        actBtn.dataset.labMixAction = "1";
        actBtn.addEventListener("click", () => { mixState.mixed = !mixState.mixed; markTried(HYP_GROUPS.density); render(); });
        ctrl.append(actBtn);

        const mw = t.mixWhy[mixState.id][mixState.mixed ? 1 : 0];
        const whyBox = el("div", null, "lab-why-karta");
        whyBox.append(el("strong", t.whyLabel));
        whyBox.append(attachTts(el("p", mw, "kronika-vysvetlenie"), mw, code));
        ctrl.append(whyBox);
      } else {
        const res = LabRules.evaluateDensity(denState);
        const svgWrap = el("div", null, "lab-svg-obal");
        svgWrap.innerHTML = LabRules.beakerSvg({ mode: "density", densityRes: res });
        const rhoTag = tier === "upper"
          ? ` (ρ=${res.objRho.toFixed(2)} vs ${res.liqRho.toFixed(2)})`
          : ` (${res.floats ? t.denLightTag : t.denHeavyTag})`;
        const status = el("p", `${res.floats ? t.denFloats : t.denSinks}${rhoTag}`, `lab-stav ${res.floats ? "svieti" : "tma"}`);
        status.dataset.labDensityStatus = res.floats ? "float" : "sink";
        stage.append(svgWrap, status);

        ctrl.append(el("span", t.liqLabel, "lab-sekcia-label"));
        const lr = el("div", null, "lab-cip-riadok");
        for (const lq of LabRules.LIQUIDS) {
          const lb = el("button", t.liqs[lq.id], "kronika-filter lab-cip");
          lb.type = "button";
          lb.dataset.labLiquid = lq.id;
          lb.setAttribute("aria-pressed", String(denState.liquid === lq.id));
          const dot = el("span", "", "lab-mat-bod");
          dot.style.backgroundColor = lq.color;
          dot.setAttribute("aria-hidden", "true");
          lb.prepend(dot);
          lb.addEventListener("click", () => { if (denState.liquid !== lq.id) { denState.liquid = lq.id; markTried(HYP_GROUPS.density); render(); } });
          lr.append(lb);
        }
        ctrl.append(lr);

        ctrl.append(el("span", t.objLabel, "lab-sekcia-label"));
        const or = el("div", null, "lab-cip-riadok lab-mat-mriezka");
        for (const ob of LabRules.OBJECTS) {
          const obBtn = el("button", t.objs[ob.id], "kronika-filter lab-cip");
          obBtn.type = "button";
          obBtn.dataset.labObject = ob.id;
          obBtn.setAttribute("aria-pressed", String(denState.object === ob.id));
          obBtn.addEventListener("click", () => { if (denState.object !== ob.id) { denState.object = ob.id; markTried(HYP_GROUPS.density); render(); } });
          or.append(obBtn);
        }
        ctrl.append(or);

        const rawWhy = res.floats ? t.denWhyFloat[tier] : t.denWhySink[tier];
        const whyText = rawWhy.replace("{o}", res.objRho.toFixed(2)).replace("{l}", res.liqRho.toFixed(2));
        const whyBox = el("div", null, "lab-why-karta");
        whyBox.append(el("strong", t.whyLabel));
        whyBox.append(attachTts(el("p", whyText, "kronika-vysvetlenie"), whyText, code));
        ctrl.append(whyBox);
      }

      layout.append(stage, ctrl);
      let babkaCard = null;
      if (denSub === "mixtures" && LabRules.hasBabkaStoryDone(state.priebeh)) {
        babkaCard = el("article", null, "dom-zaujimavost-karta hudba-pribeh-karta");
        babkaCard.dataset.babkaStoryCard = "1";
        babkaCard.append(el("h3", "🌿 " + t.babkaTitle));
        if (sess.babkaDirty || storyQueueByProfile.get(pKey)?.has("story:babka")) {
          const uc = el("span", "● " + t.unsavedChip, "zapis-neulozene-cip");
          uc.dataset.labUnsaved = "1";
          babkaCard.append(uc);
        }
        babkaCard.append(attachTts(el("p", t.babkaIntro, "kronika-vysvetlenie"), t.babkaIntro, code));
        babkaCard.append(el("span", t.babkaHerbLabel, "lab-sekcia-label"));
        const hRow = el("div", null, "lab-cip-riadok");
        for (const h of LabRules.HERB_KINDS) {
          const hb = el("button", `${h.icon} ${t.herbs?.[h.id] || h.id}`, "kronika-filter lab-cip");
          hb.type = "button";
          hb.dataset.babkaHerb = h.id;
          hb.setAttribute("aria-pressed", String(babkaHerb === h.id));
          hb.addEventListener("click", () => {
            if (babkaHerb !== h.id) {
              babkaHerb = h.id;
              syncBabkaDraft();
              storyStatusMsg.babka = "";
              render();
            }
          });
          hRow.append(hb);
        }
        babkaCard.append(hRow);
        const mixSum = el("p", t.babkaMixSummary.replace("{mix}", t.mixes[mixState.id] || mixState.id), "kronika-poznamka");
        mixSum.dataset.babkaMixSummary = mixState.id;
        babkaCard.append(mixSum);
        const actRow = el("div", null, "hudba-akcie");
        const saveBtn = el("button", t.babkaSaveBtn, "stavba-akcia hlavne");
        saveBtn.type = "button";
        saveBtn.dataset.babkaSave = "1";
        saveBtn.addEventListener("click", async () => {
          if (saving) return;
          await saveBabkaAction();
        });
        actRow.append(saveBtn);
        if (LabRules.readGrandmaNote(state.priebeh) && typeof MestoKronika !== "undefined" && MestoKronika.isUnlocked?.(state)) {
          const krBtn = el("button", t.storyKronikaBtn, "stavba-akcia kronika-kviz-btn");
          krBtn.type = "button";
          krBtn.dataset.babkaKronika = "1";
          krBtn.addEventListener("click", () => {
            if (!MestoKronika.isUnlocked?.(deps.read())) return;
            dlg.close();
            MestoKronika.open("timeline");
          });
          actRow.append(krBtn);
        }
        babkaCard.append(actRow);
        const babkaStale = sess.staleNotices["story:babka"];
        if (babkaStale && !sess.conflictState) {
          const curSum = babkaSummary({ herb: babkaHerb, mix: mixState.id });
          const stBox = el("div", null, "zapis-stary-oznam");
          stBox.dataset.savedOlderNotice = "1";
          stBox.setAttribute("role", "status");
          stBox.append(el("p", t.savedOlderMsg.replace("{saved}", babkaStale.savedSummary).replace("{current}", curSum)));
          const stBtn = el("button", t.saveCurrentBtn.replace("{current}", curSum), "stavba-akcia hlavne");
          stBtn.type = "button";
          stBtn.dataset.saveCurrentDraft = "1";
          stBtn.addEventListener("click", async () => {
            if (saving) return;
            await saveBabkaAction();
          });
          stBox.append(stBtn);
          babkaCard.append(stBox);
        } else if (storyStatusMsg.babka && !sess.conflictState) {
          const okP = el("p", storyStatusMsg.babka, "lab-hyp-fb ok");
          okP.dataset.babkaSaved = "1";
          okP.setAttribute("role", "status");
          babkaCard.append(okP);
        }
      }
      const nodes = [subBar];
      if (babkaCard && storyFocus === "babka") nodes.push(babkaCard);
      nodes.push(renderHypothesisBox(HYP_GROUPS.density, code, t, tier, band, render, pKey, ownerProfileId), layout);
      if (babkaCard && storyFocus !== "babka") nodes.push(babkaCard);
      const deep = buildDeepBox("density", t, code, band);
      if (deep) nodes.push(deep);
      body.replaceChildren(...nodes);
    }

    function renderObservatory(state, tier, band) {
      const subBar = el("div", null, "lab-sub-taby");
      for (const sk of ["planets", "moon", "seasons"]) {
        const sb = el("button", t.obsSub[sk], "kronika-filter lab-sub-btn");
        sb.type = "button";
        sb.dataset.labObsSub = sk;
        sb.setAttribute("aria-pressed", String(obsSub === sk));
        sb.addEventListener("click", () => { stopVoice(); obsSub = sk; render(); });
        subBar.append(sb);
      }

      const layout = el("div", null, "lab-dvojica");
      const stage = el("div", null, "lab-scena");
      const ctrl = el("div", null, "lab-ovladanie");
      let hypIds = HYP_GROUPS.observatory;

      if (obsSub === "seasons") {
        hypIds = HYP_GROUPS.seasons;
        const sea = LabRules.SEASONS.find((s) => s.id === seasonId) || LabRules.SEASONS[1];
        const svgWrap = el("div", null, "lab-svg-obal");
        svgWrap.innerHTML = LabRules.seasonsEarthSvg(seasonId, daySlotId);
        const info = el("p", t.dayLenInfo.replace("{d}", String(sea.dayH)).replace("{n}", String(sea.nightH)), "lab-stav svieti");
        info.dataset.labSeasonInfo = `${sea.id}:${sea.dayH}`;
        stage.append(svgWrap, info);

        ctrl.append(el("span", t.seasonLabel, "lab-sekcia-label"));
        const sr = el("div", null, "lab-cip-riadok");
        for (const s of LabRules.SEASONS) {
          const sb = el("button", t.seasons[s.id], "kronika-filter lab-cip");
          sb.type = "button";
          sb.dataset.labSeason = s.id;
          sb.setAttribute("aria-pressed", String(seasonId === s.id));
          sb.addEventListener("click", () => { if (seasonId !== s.id) { seasonId = s.id; markTried(HYP_GROUPS.seasons); render(); } });
          sr.append(sb);
        }
        ctrl.append(sr);

        ctrl.append(el("span", t.dayLabel, "lab-sekcia-label"));
        const dr = el("div", null, "lab-cip-riadok");
        for (const d of LabRules.DAY_SLOTS) {
          const db = el("button", t.daySlots[d.id], "kronika-filter lab-cip");
          db.type = "button";
          db.dataset.labDaySlot = d.id;
          db.setAttribute("aria-pressed", String(daySlotId === d.id));
          db.addEventListener("click", () => { if (daySlotId !== d.id) { daySlotId = d.id; markTried(HYP_GROUPS.seasons); render(); } });
          dr.append(db);
        }
        ctrl.append(dr);

        const sw = `${t.seasonWhy[seasonId]} ${t.daySlotWhy[daySlotId]}`;
        const whyBox = el("div", null, "lab-why-karta");
        whyBox.append(el("strong", t.whyLabel));
        whyBox.append(attachTts(el("p", sw, "kronika-vysvetlenie"), sw, code));
        ctrl.append(whyBox);
      } else if (obsSub === "moon") {
        const ph = LabRules.MOON_PHASES[moonIdx];
        const svgWrap = el("div", null, "lab-svg-obal");
        svgWrap.innerHTML = LabRules.moonPhaseSvg(moonIdx);
        const status = el("p", `${t.moonPhases[moonIdx]} · ${t.moonIllum.replace("{p}", String(ph.illumPct))}`, "lab-stav svieti");
        status.dataset.labMoonStatus = String(moonIdx);
        stage.append(svgWrap, status);

        const curKapPlanet = () => {
          const draftKap = sess.kapitanDraft?.planetId;
          const savedKap = LabRules.readState(deps.read()?.priebeh)?.captainLog?.planetId;
          return NAV_PLANETS.includes(planetId)
            ? planetId
            : (NAV_PLANETS.includes(draftKap)
              ? draftKap
              : (NAV_PLANETS.includes(savedKap) ? savedKap : "venus"));
        };
        const pr = el("div", null, "lab-cip-riadok lab-moon-grid");
        LabRules.MOON_PHASES.forEach((entry, idx) => {
          const pb = el("button", t.moonPhases[idx], "kronika-filter lab-cip");
          pb.type = "button";
          pb.dataset.labMoon = String(idx);
          pb.setAttribute("aria-pressed", String(idx === moonIdx));
          pb.addEventListener("click", () => {
            if (moonIdx !== idx) {
              moonIdx = idx;
              syncKapitanDraft(curKapPlanet());
              storyStatusMsg.kapitan = "";
              markTried(HYP_GROUPS.observatory);
              render();
            }
          });
          pr.append(pb);
        });
        ctrl.append(pr);

        const mw = t.moonWhy[tier];
        const whyBox = el("div", null, "lab-why-karta");
        whyBox.append(el("strong", t.whyLabel));
        whyBox.append(attachTts(el("p", mw, "kronika-vysvetlenie"), mw, code));
        ctrl.append(whyBox);
      } else {
        const pl = LabRules.PLANETS.find((p) => p.id === planetId) || LabRules.PLANETS[2];
        const [pName, pDesc] = t.planets[pl.id];
        const svgWrap = el("div", null, "lab-svg-obal");
        svgWrap.innerHTML = LabRules.solarSystemSvg(pl.id);
        const status = el("p", `${pName} · ${pl.rocky ? t.planetRocky : t.planetGas}`, "lab-stav svieti");
        status.dataset.labPlanetStatus = pl.id;
        stage.append(svgWrap, status);

        const pr = el("div", null, "lab-cip-riadok lab-planet-grid");
        for (const entry of LabRules.PLANETS) {
          const pb = el("button", t.planets[entry.id][0], "kronika-filter lab-cip");
          pb.type = "button";
          pb.dataset.labPlanet = entry.id;
          pb.setAttribute("aria-pressed", String(entry.id === pl.id));
          pb.addEventListener("click", () => {
            if (planetId !== entry.id) {
              planetId = entry.id;
              if (NAV_PLANETS.includes(entry.id)) {
                syncKapitanDraft(entry.id);
                storyStatusMsg.kapitan = "";
              }
              markTried(HYP_GROUPS.observatory);
              render();
            }
          });
          pr.append(pb);
        }
        ctrl.append(pr);

        const facts = `${pDesc} ${t.planetYear.replace("{d}", String(pl.yearDays))} · ${t.planetTemp.replace("{t}", pl.tempC)}`;
        const whyBox = el("div", null, "lab-why-karta");
        whyBox.append(el("strong", pName));
        whyBox.append(attachTts(el("p", facts, "kronika-vysvetlenie"), pDesc, code));
        ctrl.append(whyBox);
      }

      layout.append(stage, ctrl);
      let kapitanCard = null;
      if ((obsSub === "moon" || obsSub === "planets") && LabRules.hasKapitanStoryDone(state.priebeh)) {
        const draftKapPlanet = sess.kapitanDraft?.planetId;
        const savedKapPlanet = LabRules.readState(state.priebeh).captainLog?.planetId;
        const kapPlanet = NAV_PLANETS.includes(planetId)
          ? planetId
          : (NAV_PLANETS.includes(draftKapPlanet)
            ? draftKapPlanet
            : (NAV_PLANETS.includes(savedKapPlanet) ? savedKapPlanet : "venus"));
        kapitanCard = el("article", null, "dom-zaujimavost-karta hudba-pribeh-karta");
        kapitanCard.dataset.kapitanStoryCard = "1";
        kapitanCard.append(el("h3", "⚓ " + t.kapitanTitle));
        if (sess.kapitanDirty || storyQueueByProfile.get(pKey)?.has("story:kapitan")) {
          const uc = el("span", "● " + t.unsavedChip, "zapis-neulozene-cip");
          uc.dataset.labUnsaved = "1";
          kapitanCard.append(uc);
        }
        kapitanCard.append(attachTts(el("p", t.kapitanIntro, "kronika-vysvetlenie"), t.kapitanIntro, code));
        const moonLbl = t.moonPhases[moonIdx] || String(moonIdx);
        const planetLbl = t.planets[kapPlanet]?.[0] || kapPlanet;
        const sum = el("p", t.kapitanSummary.replace("{moon}", moonLbl).replace("{planet}", planetLbl), "kronika-poznamka");
        sum.dataset.kapitanSummary = `${moonIdx}:${kapPlanet}`;
        kapitanCard.append(sum);
        if (obsSub === "moon") {
          const moonRow = el("div", null, "lab-cip-riadok");
          const mPrev = el("button", "◀", "kronika-filter lab-cip");
          mPrev.type = "button";
          mPrev.dataset.kapitanMoonPrev = "1";
          mPrev.setAttribute("aria-label", `${t.moonLabel || "Moon"} −`);
          mPrev.addEventListener("click", () => {
            moonIdx = (moonIdx + 7) % 8;
            syncKapitanDraft(kapPlanet);
            storyStatusMsg.kapitan = "";
            render();
          });
          const mCurr = el("span", moonLbl, "kronika-poznamka");
          const mNext = el("button", "▶", "kronika-filter lab-cip");
          mNext.type = "button";
          mNext.dataset.kapitanMoonNext = "1";
          mNext.setAttribute("aria-label", `${t.moonLabel || "Moon"} +`);
          mNext.addEventListener("click", () => {
            moonIdx = (moonIdx + 1) % 8;
            syncKapitanDraft(kapPlanet);
            storyStatusMsg.kapitan = "";
            render();
          });
          moonRow.append(mPrev, mCurr, mNext);
          kapitanCard.append(moonRow);
          kapitanCard.append(el("span", t.kapitanPlanetLabel, "lab-sekcia-label"));
          const kpRow = el("div", null, "lab-cip-riadok");
          for (const pid of NAV_PLANETS) {
            const kb = el("button", t.planets[pid]?.[0] || pid, "kronika-filter lab-cip");
            kb.type = "button";
            kb.dataset.kapitanPlanet = pid;
            kb.setAttribute("aria-pressed", String(kapPlanet === pid));
            kb.addEventListener("click", () => {
              if (planetId !== pid) {
                planetId = pid;
                syncKapitanDraft(pid);
                storyStatusMsg.kapitan = "";
                render();
              }
            });
            kpRow.append(kb);
          }
          kapitanCard.append(kpRow);
        }
        const actRow = el("div", null, "hudba-akcie");
        const saveBtn = el("button", t.kapitanSaveBtn, "stavba-akcia hlavne");
        saveBtn.type = "button";
        saveBtn.dataset.kapitanSave = "1";
        saveBtn.addEventListener("click", async () => {
          if (saving) return;
          await saveKapitanAction(kapPlanet);
        });
        actRow.append(saveBtn);
        if (LabRules.readCaptainLog(state.priebeh) && typeof MestoKronika !== "undefined" && MestoKronika.isUnlocked?.(state)) {
          const krBtn = el("button", t.storyKronikaBtn, "stavba-akcia kronika-kviz-btn");
          krBtn.type = "button";
          krBtn.dataset.kapitanKronika = "1";
          krBtn.addEventListener("click", () => {
            if (!MestoKronika.isUnlocked?.(deps.read())) return;
            dlg.close();
            MestoKronika.open("timeline");
          });
          actRow.append(krBtn);
        }
        kapitanCard.append(actRow);
        const kapStale = sess.staleNotices["story:kapitan"];
        if (kapStale && !sess.conflictState) {
          const curSum = kapitanSummary({ moonIdx, planetId: kapPlanet });
          const stBox = el("div", null, "zapis-stary-oznam");
          stBox.dataset.savedOlderNotice = "1";
          stBox.setAttribute("role", "status");
          stBox.append(el("p", t.savedOlderMsg.replace("{saved}", kapStale.savedSummary).replace("{current}", curSum)));
          const stBtn = el("button", t.saveCurrentBtn.replace("{current}", curSum), "stavba-akcia hlavne");
          stBtn.type = "button";
          stBtn.dataset.saveCurrentDraft = "1";
          stBtn.addEventListener("click", async () => {
            if (saving) return;
            await saveKapitanAction(kapPlanet);
          });
          stBox.append(stBtn);
          kapitanCard.append(stBox);
        } else if (storyStatusMsg.kapitan && !sess.conflictState) {
          const okP = el("p", storyStatusMsg.kapitan, "lab-hyp-fb ok");
          okP.dataset.kapitanSaved = "1";
          okP.setAttribute("role", "status");
          kapitanCard.append(okP);
        }
      }
      const nodes = [subBar];
      if (kapitanCard && storyFocus === "kapitan") nodes.push(kapitanCard);
      nodes.push(renderHypothesisBox(hypIds, code, t, tier, band, render, pKey, ownerProfileId), layout);
      if (kapitanCard && storyFocus !== "kapitan") nodes.push(kapitanCard);
      const deep = buildDeepBox("observatory", t, code, band);
      if (deep) nodes.push(deep);
      body.replaceChildren(...nodes);
    }

    function renderBook(state, tier) {
      const rs = LabRules.readState(state.priebeh);
      const summary = el("div", null, "lab-book-suhrn");
      summary.append(el("p", t.bookIntro, "kronika-uvod"));
      summary.append(el("strong", t.bookStat.replace("{u}", String(rs.unlockedCount)).replace("{s}", String(rs.scienceTotal))));
      const bar = el("div", null, "pokrok-pas");
      const fill = el("span");
      fill.style.width = `${Math.round((rs.unlockedCount / rs.totalCount) * 100)}%`;
      bar.append(fill);
      summary.append(bar);

      const filters = el("div", null, "lab-cip-riadok lab-book-filtre");
      for (const fk of ["all", "circuit", "density", "observatory", "seasons"]) {
        const fb = el("button", t.bookFilters[fk], "kronika-filter lab-cip");
        fb.type = "button";
        fb.dataset.labBookFilter = fk;
        fb.setAttribute("aria-pressed", String(bookFilter === fk));
        fb.addEventListener("click", () => { bookFilter = fk; render(); });
        filters.append(fb);
      }

      const grid = el("div", null, "lab-book-mriezka");
      const list = bookFilter === "all" ? rs.discoveries : rs.discoveries.filter((d) => d.area === bookFilter);
      for (const item of list) {
        const card = el("article", null, `lab-disc-karta${item.unlocked ? " odomknute" : " zamknute"}`);
        card.dataset.labDisc = item.id;
        card.dataset.labDiscOpen = item.unlocked ? "1" : "0";
        const top = el("div", null, "lab-disc-hlava");
        top.append(el("span", item.unlocked ? item.icon : "🔒", "lab-disc-ikona"));
        top.append(el("h3", t.disc[item.id][0]));
        if (item.unlocked) {
          const srcs = [];
          if (item.byLab) srcs.push(t.srcLab);
          if (item.bySchool) srcs.push(t.srcSchool);
          top.append(el("span", srcs.join(" · "), "lab-disc-zdroj"));
        }
        card.append(top);
        if (item.unlocked) {
          const txt = tier === "upper" ? t.disc[item.id][2] : t.disc[item.id][1];
          card.append(attachTts(el("p", txt, "kronika-vysvetlenie"), txt, code));
        } else {
          card.append(el("p", t.lockedHint.replace("{n}", String(item.sciNeed)), "kronika-poznamka"));
          const jump = el("button", t.tryExpBtn, "stavba-akcia lab-jump-btn");
          jump.type = "button";
          jump.addEventListener("click", () => {
            activeTab = item.tab;
            if (item.tab === "density" && item.sub) denSub = item.sub;
            if (item.tab === "observatory" && item.sub) obsSub = item.sub;
            const grp = item.area === "seasons" ? HYP_GROUPS.seasons : HYP_GROUPS[item.tab];
            if (grp && grp.includes(item.id)) {
              selectedHyp[grp.join(",")] = item.id;
            }
            render();
          });
          card.append(jump);
        }
        grid.append(card);
      }

      body.replaceChildren(summary, filters, grid);
    }

    function render() {
      if (!dlg.open) return;
      const state = deps.read();
      if (!state) return;
      const tier = LabRules.gradeTier(state);
      const band = typeof LabRules.ageBand === "function" ? LabRules.ageBand(state) : (tier === "upper" ? "older" : "young");
      dlg.dataset.labAgeBand = band;
      for (const [key, btn] of Object.entries(tabBtns)) {
        btn.setAttribute("aria-selected", String(key === activeTab));
        btn.setAttribute("aria-pressed", String(key === activeTab));
      }
      renderErr();
      if (activeTab === "circuit") renderCircuit(state, tier, band);
      else if (activeTab === "density") renderDensity(state, tier, band);
      else if (activeTab === "observatory") renderObservatory(state, tier, band);
      else renderBook(state, tier);
    }

    document.body.append(dlg);
    activeDialog = dlg;
    dlg.showModal();
    render();
    return true;
  }

  return Object.freeze({
    bind(readFn, writeFn) {
      deps = { read: readFn, write: writeFn };
    },
    hasDomeTower,
    isUnlocked,
    mapTitle,
    progressBannerText,
    textFor,
    open,
    close() { if (activeDialog?.open) activeDialog.close(); },
    isOpen() { return Boolean(activeDialog?.open); },
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoLaboratorium = MestoLaboratorium;
