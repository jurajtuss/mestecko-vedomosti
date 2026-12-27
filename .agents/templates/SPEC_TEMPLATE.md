# SPEC · <Názov etapy / zmeny>

## 1. Cieľ a hodnota pre hráča
- (1 – 3 vety: čo presne sa zlepší a ako to spozná dieťa alebo rodič.)

## 2. Rozsah a dotknuté súbory
- **Mení sa:** (konkrétne súbory / atlasy / moduly)
- **Výslovne sa nemení:** `game/`, `hra/css/styl.css`, priečinok `-` a nesúvisiace časti hry

## 3. Ochrana kompatibility a limity
- Uloženie `v7` a až 6 profilov hráčov zostáva spätne kompatibilné.
- Všetkých 7 jazykov (`SK, EN, DE, RU, zh-Hans, JA, HI`) bez miešania jazykov.
- Vizuál zostáva verný 2K maľovanému B1 štýlu (bez halo obrysov a vektorových skratiek).
- Limity Z08: RAM `< 95,0 MiB`, emulované `FPS >= 30,0`, `rmDiff = 0`, `errors = 0`.
- Cache-bustery `?v=` + `CACHE_NAME` v `sw.js` (+ prípadne `hits`/`parcelRevisions` v `katalog.js`).

## 4. Kritériá hotovosti (`done_when`) a testovací plán
- **Režim:** ľahký (cielený Chromium + `tests/ostrov-2k.py`) / plný (sekvenčne Chromium + WebKit + Z08).
- **`done_when` (dôkaz, ktorý môže zlyhať):**
  - [ ] `python3 tools/qa/skontroluj-balik.py --base main` = `PASS`
  - [ ] `python3 tools/qa/spusti-node-testy.py` = `PASS` (ak sa dotýka pravidiel/dát)
  - [ ] (Konkrétny cielený Playwright test / asercia + `tests/ostrov-2k.py` = `PASS`)
  - [ ] PNG/GIF náhľad skontrolovaný cez `view_file` (voliteľne `vizualna-kontrola.py`)
  - [ ] Po „Schvaľujem“: `python3 tools/qa/over-nasadenie.py --commit <hash>` = `PASS`

## 5. Stop-pravidlo (Exits)
- **2× rovnaká chyba bez nového faktu → stop**, zapíš príčinu do `.agents/PASCE_A_STAV.md`, zmeň prístup alebo eskaluj Jurajovi.
- Test ani QA skript sa neupravujú na zamaskovanie chyby produkčného kódu.

## 6. Otvorené rozhodnutia pre Juraja (pred kódovaním)
- [ ] (Otázka / voľba A vs. B, ak existuje.)
