# Mestečko vedomostí · Stav a overené pasce (mimo chatu)

> Čítaj na začiatku nového okna alebo po kompaktovaní kontextu. Sem zapisujeme iba fakty a chyby, ktoré sa reálne stali.

## 1. Aktuálny technický stav (`main` @ `65ea69b` + vetva `feat/vlna-b3-dom-zvieratka` / Vlna B3)
- Natívny maľovaný **2K B1 ostrov** bez starého priečinka `assets/` (`sw.js` `mestecko-pwa-v27`, `?v=vlna-b3-20261230-1`).
- **2K doplnky & nočné osvetlenie:** 12 lámp pod `lampa`, ukotvené girlandy + domové `C1/C2`, maľovaná lanovka, lode prístavu `1–4`, `4,5 s` zážih rakety, `2,2 s` horák balóna, ohňostroj nad štadiónom (`STD`), organicky zasadená garáž `L1–L5` a `GAR_Site` (`b062dac`).
- **Dom 06 a prevádzky:** L1–L5 interiér vrátane 6 pozadí L2, 5 masiek stien a 5 zvieratiek; postupné vylepšovanie štvrtí (`1bb0718`, `districtWork`), tovární `F1–F4`, štadióna `STD` a 4 pozemkov (`555140f`, `facilityWork` + `breh`/`pristav`/`okruh`/`trening` `0/12 → 12/12`).
- **Astra 1.–3. kolo (`0267bfd` → `5d72ad7`):** transakčné profily `v7` (Web Locks, kvóta, non-writing `exportFamily`), `28 777` ID v 7 jazykoch + `sport-legacy.mjs` (`1517`), 8 minihier Variant A, offline ochrana mapy + Pretekov/Futbalu, `Tvoja odpoveď` vedľa správnej (7 jaz.), limity `12/12` krokov a `800` mincí.
- **Vlna A (`9a5640b`, `R01–R04`):** max. 1 oprava zo 4 bežných otázok + stupňovaný odstup (`+3`/`+7`/ďalší deň) + bez opakovanej pokuty `-2` + ľahšia medzikroková karta (`pomocnyKrok`) a zvýraznený postup po 2. chybe; priame smerovanie vylepšení cez `activeWork` (`selectWork`); odolný offline návrat Futbalu (nadradené tlačidlo *Späť*, `ready` watchdog, `REQUIRED_ASSETS`) aj Pretekov (`PRETEKY_ASSETS`); skrátené chybné možnosti karty SK/5 `sk-g5-konspekt-skratka-vztah` (`145 → 126 <= 130`).
- **Vlna B1 (`beee3ee`, `R05–R06`):** bezčasové 3-otázkové príbehy 4 obyvateľov (`pekar`, `kapitan`, `babka`, `dievca` s novými medailónmi `uloha_babka.webp` a `uloha_dievca.webp`, **bez zásahu do námestia s fontánou** — dočasné slávnosti patria pod hlavné schody ako `R11a`/`R11b`) a vizuálne medzistupne staveniska `3/10` (základy + materiál) a `7/10` (múry + krokvové trámy + miešačka + glajcha) nad existujúcim atlasom `parcels/vystavba.webp` (`+0,00 MiB` trvalej bitmapovej RAM).
- **Vlna B2 (`65ea69b`, `R07`):** Kníhkupectvo (`01`) otvára *Mestskú kroniku* (`hra/js/kronika.js`, `+0,00 MiB` bitmapovej RAM, 7 jazykov, `priebeh.kronika` v `v7`): časová os (spätná podpora starších `v7` profilov bez falošných dátumov), pokorené ťažké otázky (max. 30), Kniha vedomostí s filtrom predmetov (max. 48) a cvičným režimom *Zakryť a skúsiť si odpoveď* (bez mincí a bez pokuty), TTS cez `MestoHlas` a skratka v *Môj pokrok*.
- **Vlna B3 (`R08`, vetva `feat/vlna-b3-dom-zvieratka`):** 4 živé predmety v Dome `06` (`obyvacka-08` Pianíno, `obyvacka-05` Glóbus 7 krajín, `detska-03` Ďalekohľad 5 SVG súhvezdí, `kuchyna-02` Kniha receptov) a čisto pozitívna starostlivosť o 5 zvieratiek (vlastné meno max. 16 zn., `+1` maškrta za 3 správne odpovede max. 15, spev papagája, prechádzka Psíka/Mačičky po 2K ostrove cez existujúci `zvieratka-2k.webp`, `+0,00 MiB` RAM, bez zmeny `dom06.activated`).
- **Mechanická QA brána:** `.gitignore`, `.githooks/pre-commit`, `tools/qa/skontroluj-balik.py` (8 kontrol vrátane `skontroluj-otazky.py`), `tools/qa/over-nasadenie.py`, `tools/qa/spusti-node-testy.py`.

## 2. Overené slepé uličky a pasce (Dead Ends)
- **`tests/zvieratka-izby.py` `sys.argv[2]`:** Druhý pozičný argument je **výstupný priečinok**. Ak napíšeš `python3 tests/zvieratka-izby.py chromium --fish`, skript vytvorí v koreni priečinok `--fish/`. Vždy zadaj dočasný priečinok: `python3 tests/zvieratka-izby.py chromium /tmp/out --fish` (alebo `--languages`). Plný beh 50 izieb trvá `30+ min`.
- **`hra/js/ostrov-cesta.js` (`window.MESTO_ASSET_ROOT="../assets/"`) NEMAZAŤ:** Funkcie `assetRoot2k()` v `ostrov.js` a `art2k()` v `hra/js/zive-mesto.js` z nej odvodzujú `../assets2k/`.
- **`preteky/ukazky/horizont.mjs` a `ostrov.mjs` NEMAZAŤ:** Aktívne ich importuje `preteky/render.js` (zmazané boli len ukážkové `index.html` a `jazda.mjs`).
- **Playwright `page.route` vs. `sw.js`:** Aktívny Service Worker obchádza `page.route` (napr. injekcia `factoryPoint` v `tests/tovarne-dotyk.py`) → pre testy s route injekciou použi `service_workers="block"`.
- **Reťazec bánk otázok a `garaz-kos.mjs`:** Po zmene bánk otázok (napr. `RODNY_SK45_EXTRA_REVIEW_DATA` v `hra/data/rodny-sk-v1-otazky.js`) alebo `spolocne-ucivo.js` spusti `node tools/qa/obnov-garaz-kos.mjs --write` (2× pre overenie idempotencie) + `node tests/vlna4-legacy.mjs --write` (`hra/data/sport-legacy.mjs`) a zvýš `?v=` v celom reťazci (`banky-loader.js`, `sw.js` `SHELL_URLS`, `sport-riesenia.mjs`, `futbal/`, `preteky/`, `tovarne/`, `pristav/`, `garaz-l1.js`, `hra/index.html`).
- **`tests/vylepsenia-pwa-zaloha.py` a `CACHE_NAME`:** Pri každom zvýšení `CACHE_NAME` v `sw.js` treba aktualizovať aj natvrdo zakódované názvy cache v `tests/vylepsenia-pwa-zaloha.py` (vrátane upgrade testu `v(N-1) -> vN`).
- **WebKit `due to access control checks.`:** Vzniká pri prerušení in-flight fetchov rýchlym `goto`+`reload` → `localStorage` v testoch vždy seeduj cez ľahký `/hra/manifest.webmanifest` pred prvým `goto` a čakaj na ustálenú mapu (`!aria-busy`).
- **Úpravy súborov:** Nikdy neposielaj dve paralelné editácie toho istého súboru v jednom ťahu (hrozí strata prvej zmeny).
- **Playwright:** Chromium a WebKit spúšťaj **vždy sekvenčne**, nikdy paralelne (skreslí RAM/FPS). Pri vlastných náhľadových skriptoch nemockuj `requestAnimationFrame` pred bootom hry v `add_init_script`. V horúcej slučke `paint()` → `residentTaskTargets()` / `availableRoles()` nikdy nevytváraj `new Set()`, `Object.entries()` ani viacnásobné `new Date()`/`crowd.poses()` na každý snímok; po sérii ťažkých testov nechaj CPU kontajnera 5–10 s ustáliť pred `tests/ostrov-2k.py`.
- **GitHub Pages `headSha` quirk:** Dynamický workflow `pages-build-deployment` niekedy hlási SHA predchádzajúceho commitu (napr. pri `b7c44e4` vypísal `edd23ae` v `pages/builds`). Skutočnou pravdou je vždy **`python3 tools/qa/over-nasadenie.py --commit <hash>`** (HTTP `200` + SHA-256 + HTTP `404`).
- **Google Drive CLI:** Vždy `gdrive readonly download <id> --out <cesta>` a `gdrive mutate update <id> <cesta>` **bez `--file`**. Pri `RATE_LIMIT_EXCEEDED` počkaj `15 s` a pokus raz zopakuj.
- **Tlačidlá s emoji v `#rodic-dialog`:** `iconBtn()` vykresľuje ikonu cez CSS `::before` — prístupné meno v Playwrighte obsahuje ikonu (napr. `🔐 Spravovať PIN`), nie čistý text.
- **Známe historické drifty testov:**
  - `tests/postavicka-ozdoby.py` r. 131 (`v02.profile(..., stadion=0)` vs. `std_entry_pad` / pozícia `(2085, 956)`).
  - `tests/vlna2-v03.py` a `tests/draha-vylepsenie.py` (`school()`) majú starší drift — neupravovať bez zadania.
  - Historické / CLI Node testy oddelené v `HISTORIC_SKIP` v `tools/qa/spusti-node-testy.py` (zostávajú na inšpekciu cez `--vsetky`, ale nezatmieňujú signál aktívnych testov).

## 3. Pravidlo ukončenia (Exits / Stop-pravidlo)
- **Úspech iba dôkazom:** zelený výstup testu, zhoda SHA-256 alebo vizuálna kontrola cez `view_file` — nikdy „pocit“.
- **2× rovnaká chyba bez nového faktu → STOP.** Zapíš príčinu sem, zmeň hypotézu alebo eskaluj Jurajovi.
- **Nezastierať chyby:** nikdy neupravuj test ani `skontroluj-balik.py` len preto, aby prešiel chybný produkčný kód.
- **Po schválení nasadenia:** nezabudni na 1 stručný riadok do Drive checklistu (`1ZS187NBJo11qgXfooeikUDp7bRAtTQH0`).
