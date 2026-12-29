# Mestečko vedomostí · Stav a overené pasce (mimo chatu)

> Čítaj na začiatku nového okna alebo po kompaktovaní kontextu. Sem zapisujeme iba fakty a chyby, ktoré sa reálne stali.

## 1. Aktuálny technický stav (`main` @ `f64e977`)
- Natívny maľovaný **2K B1 ostrov** bez starého priečinka `assets/` (`sw.js` `mestecko-pwa-v18`, `?v=astra-20261229-2`).
- **2K doplnky & nočné osvetlenie:** 12 lámp pod `lampa`, ukotvené girlandy + domové `C1/C2`, maľovaná lanovka, lode prístavu `1–4`, `4,5 s` zážih rakety, `2,2 s` horák balóna, ohňostroj nad štadiónom (`STD`).
- **Dom 06:** L1–L5 interiér vrátane 6 pozadí L2 a 5 masiek stien + 5 interaktívnych zvieratiek.
- **Astra 1. a 2. kolo (`0267bfd` → `f64e977`):** transakčné profily `v7` (`vykonajTransakciu`, `obnovKluceShrinkFirst`, non-writing `exportFamily`, reálna kvóta + 2-kartový Web Lock), lokalizované čísla a otázky v 7 jazykoch (`28 777/28 777` ID + `hra/data/sport-legacy.mjs`), 8 minihier Variant A (2×4 portrét, 1×8 šírka/desktop), offline mapa (`V0_start_leto.webp` v `SHELL_URLS`, `mapaOffline` 7 jaz.), oprava `obchod-panel.js` (`wallet()` po `save()`).
- **Mechanická QA brána:** `.gitignore`, `.githooks/pre-commit`, `tools/qa/skontroluj-balik.py` (7 kontrol), `tools/qa/over-nasadenie.py`, `tools/qa/spusti-node-testy.py` (`24` aktívnych testov).

## 2. Overené slepé uličky a pasce (Dead Ends)
- **`tests/zvieratka-izby.py` `sys.argv[2]`:** Druhý pozičný argument je **výstupný priečinok**. Ak napíšeš `python3 tests/zvieratka-izby.py chromium --fish`, skript vytvorí v koreni priečinok `--fish/`. Vždy zadaj dočasný priečinok: `python3 tests/zvieratka-izby.py chromium /tmp/out --fish` (alebo `--languages`). Plný beh 50 izieb trvá `30+ min`.
- **`hra/js/ostrov-cesta.js` (`window.MESTO_ASSET_ROOT="../assets/"`) NEMAZAŤ:** Funkcie `assetRoot2k()` v `ostrov.js` a `art2k()` v `hra/js/zive-mesto.js` z nej odvodzujú `../assets2k/`.
- **`preteky/ukazky/horizont.mjs` a `ostrov.mjs` NEMAZAŤ:** Aktívne ich importuje `preteky/render.js` (zmazané boli len ukážkové `index.html` a `jazda.mjs`).
- **Playwright `page.route` vs. `sw.js`:** Aktívny Service Worker obchádza `page.route` (napr. injekcia `factoryPoint` v `tests/tovarne-dotyk.py`) → pre testy s route injekciou použi `service_workers="block"`.
- **Reťazec bánk otázok a `garaz-kos.mjs`:** Po zmene bánk otázok alebo `spolocne-ucivo.js` spusti `node tools/qa/obnov-garaz-kos.mjs --write` (2× pre overenie idempotencie) + `node tests/vlna4-legacy.mjs --write` (`hra/data/sport-legacy.mjs`) a zvýš `?v=` v celom reťazci (`banky-loader.js`, `sw.js` `SHELL_URLS`, `sport-riesenia.mjs`, `futbal/`, `preteky/`, `tovarne/`, `pristav/`, `hra/index.html`).
- **WebKit `due to access control checks.`:** Vzniká pri prerušení in-flight fetchov rýchlym `goto`+`reload` → `localStorage` v testoch vždy seeduj cez ľahký `/hra/manifest.webmanifest` pred prvým `goto` a čakaj na ustálenú mapu (`!aria-busy`).
- **Úpravy súborov:** Nikdy neposielaj dve paralelné editácie toho istého súboru v jednom ťahu (hrozí strata prvej zmeny).
- **Playwright:** Chromium a WebKit spúšťaj **vždy sekvenčne**, nikdy paralelne (skreslí RAM/FPS). Pri vlastných náhľadových skriptoch nemockuj `requestAnimationFrame` pred bootom hry v `add_init_script`.
- **GitHub Pages `headSha` quirk:** Dynamický workflow `pages-build-deployment` niekedy hlási SHA predchádzajúceho commitu (napr. pri `b7c44e4` vypísal `edd23ae` v `pages/builds`). Skutočnou pravdou je vždy **`python3 tools/qa/over-nasadenie.py --commit <hash>`** (HTTP `200` + SHA-256 + HTTP `404`).
- **Google Drive CLI:** Vždy `gdrive readonly download <id> --out <cesta>` a `gdrive mutate update <id> <cesta>` **bez `--file`**. Pri `RATE_LIMIT_EXCEEDED` počkaj `15 s` a pokus raz zopakuj.
- **Tlačidlá s emoji v `#rodic-dialog`:** `iconBtn()` vykresľuje ikonu cez CSS `::before` — prístupné meno v Playwrighte obsahuje ikonu (napr. `🔐 Spravovať PIN`), nie čistý text.
- **Známe historické drifty testov:**
  - `tests/postavicka-ozdoby.py` r. 131 (`v02.profile(..., stadion=0)` vs. `std_entry_pad` / pozícia `(2085, 956)`).
  - Historické / CLI Node testy oddelené v `HISTORIC_SKIP` v `tools/qa/spusti-node-testy.py` (zostávajú na inšpekciu cez `--vsetky`, ale nezatmieňujú signál aktívnych testov).

## 3. Pravidlo ukončenia (Exits / Stop-pravidlo)
- **Úspech iba dôkazom:** zelený výstup testu, zhoda SHA-256 alebo vizuálna kontrola cez `view_file` — nikdy „pocit“.
- **2× rovnaká chyba bez nového faktu → STOP.** Zapíš príčinu sem, zmeň hypotézu alebo eskaluj Jurajovi.
- **Nezastierať chyby:** nikdy neupravuj test ani `skontroluj-balik.py` len preto, aby prešiel chybný produkčný kód.
- **Po schválení nasadenia:** nezabudni na 1 stručný riadok do Drive checklistu (`1ZS187NBJo11qgXfooeikUDp7bRAtTQH0`).
