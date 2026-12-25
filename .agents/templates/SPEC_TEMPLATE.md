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
- Cache-bustery `?v=` (+ prípadne `hits`/`parcelRevisions` v `katalog.js`).

## 4. Kritériá hotovosti a testovací plán
- **Režim:** ľahký (cielený Chromium + `tests/ostrov-2k.py`) / plný (sekvenčne Chromium + WebKit + Z08).
- **Merateľné dôkazy:** (konkrétne asercie, `skontroluj-balik.py`, PNG/GIF náhľad, voliteľne `vizualna-kontrola.py`).

## 5. Otvorené rozhodnutia pre Juraja (pred kódovaním)
- [ ] (Otázka / voľba A vs. B, ak existuje.)
