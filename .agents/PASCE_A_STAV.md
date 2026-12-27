# Mestečko vedomostí · Stav a overené pasce (mimo chatu)

> Čítaj na začiatku nového okna alebo po kompaktovaní kontextu. Sem zapisujeme iba fakty a chyby, ktoré sa reálne stali.

## 1. Aktuálny technický stav (`main` @ `b7c44e4`)
- Natívny maľovaný **2K B1 ostrov** bez starého priečinka `assets/` (`assets/` zmazaný; `zive-mesto.js` vyčistený na `1 806` riadkov / `78,0 KiB`, `ostrov.js` bez `.webp.js` loadera, `sw.js` `mestecko-pwa-v10`).
- **2K doplnky & nočné osvetlenie:** 12 lámp pod `lampa`, ukotvené girlandy + domové `C1/C2`, maľovaná lanovka, lode prístavu `1–4`, `4,5 s` zážih rakety, `2,2 s` horák balóna, ohňostroj nad štadiónom (`STD`).
- **Dom 06 zvieratká:** 5 interaktívnych zvieratiek (seedované scenáre, častice, `petDog`/`petCat`/`petHamster`/`petParrot`/`petFish`).
- **Mechanická QA brána (vetva `balik-workflow-harness`):** `.gitignore`, `.githooks/pre-commit`, vylepšený `tools/qa/skontroluj-balik.py` (6 kontrol), `tools/qa/over-nasadenie.py`, `tools/qa/spusti-node-testy.py`.

## 2. Overené slepé uličky a pasce (Dead Ends)
- **`tests/zvieratka-izby.py` `sys.argv[2]`:** Druhý pozičný argument je **výstupný priečinok**. Ak napíšeš `python3 tests/zvieratka-izby.py chromium --fish`, skript vytvorí v koreni priečinok `--fish/`. Vždy zadaj dočasný priečinok: `python3 tests/zvieratka-izby.py chromium /tmp/out --fish` (alebo `--languages`). Plný beh 50 izieb trvá `30+ min`.
- **`hra/js/ostrov-cesta.js` (`window.MESTO_ASSET_ROOT="../assets/"`) NEMAZAŤ:** Funkcie `assetRoot2k()` v `ostrov.js` a `art2k()` v `hra/js/zive-mesto.js` z nej odvodzujú `../assets2k/`.
- **`preteky/ukazky/horizont.mjs` a `ostrov.mjs` NEMAZAŤ:** Aktívne ich importuje `preteky/render.js` (zmazané boli len ukážkové `index.html` a `jazda.mjs`).
- **Playwright:** Chromium a WebKit spúšťaj **vždy sekvenčne**, nikdy paralelne (skreslí RAM/FPS). Pri vlastných náhľadových skriptoch nemockuj `requestAnimationFrame` pred bootom hry v `add_init_script`.
- **GitHub Pages `headSha` quirk:** Dynamický workflow `pages-build-deployment` niekedy hlási SHA predchádzajúceho commitu (napr. pri `b7c44e4` vypísal `edd23ae` v `pages/builds`). Skutočnou pravdou je vždy **`python3 tools/qa/over-nasadenie.py --commit <hash>`** (HTTP `200` + SHA-256 + HTTP `404`).
- **Google Drive CLI:** Vždy `gdrive readonly download <id> --out <cesta>` a `gdrive mutate update <id> <cesta>` **bez `--file`**. Pri `RATE_LIMIT_EXCEEDED` počkaj `15 s` a pokus raz zopakuj.
- **Tlačidlá s emoji v `#rodic-dialog`:** `iconBtn()` vykresľuje ikonu cez CSS `::before` — prístupné meno v Playwrighte obsahuje ikonu (napr. `🔐 Spravovať PIN`), nie čistý text.
- **Známe historické drifty testov:**
  - `tests/postavicka-ozdoby.py` r. 131 (`v02.profile(..., stadion=0)` vs. `std_entry_pad` / pozícia `(2085, 956)`).
  - `tests/obchod-leto.py` `previous_purchase()` (Tab 1 končí na `pohlad='profily'` po migrácii profilov z Tab 0, `ERRS: []`; `catalogue()` v 7 jazykoch prechádza).
  - Historické / CLI Node testy oddelené v `HISTORIC_SKIP` v `tools/qa/spusti-node-testy.py` (zostávajú na inšpekciu cez `--vsetky`, ale nezatmieňujú signál aktívnych testov).

## 3. Pravidlo ukončenia (Exits / Stop-pravidlo)
- **Úspech iba dôkazom:** zelený výstup testu, zhoda SHA-256 alebo vizuálna kontrola cez `view_file` — nikdy „pocit“.
- **2× rovnaká chyba bez nového faktu → STOP.** Zapíš príčinu sem, zmeň hypotézu alebo eskaluj Jurajovi.
- **Nezastierať chyby:** nikdy neupravuj test ani `skontroluj-balik.py` len preto, aby prešiel chybný produkčný kód.
- **Po schválení nasadenia:** nezabudni na 1 stručný riadok do Drive checklistu (`1ZS187NBJo11qgXfooeikUDp7bRAtTQH0`).
