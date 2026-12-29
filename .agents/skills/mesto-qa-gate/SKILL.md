---
name: mesto-qa-gate
description: >-
  Use this skill immediately before presenting any branch preview or asking Juraj
  for approval on Mestečko vedomostí. Executes the unified pre-preview QA gate:
  static guard script, active Node tests, sequential Playwright tests, quality
  ceilings check, optional Gemini Decision 2 visual inspection, and live deploy parity.
---

# Mestečko vedomostí · Jednotná QA brána

Spusti tieto kroky pred odovzdaním náhľadu Jurajovi na schválenie. Pre rýchle obnovenie kontextu po kompaktovaní si pozri aj [PASCE_A_STAV.md](../../PASCE_A_STAV.md).

## Krok 1 · Statická kontrola balíka (~1 s, 7 kontrol)
```bash
python3 tools/qa/skontroluj-balik.py --base main
```
*(Automaticky ju spúšťa aj `.githooks/pre-commit` po aktivácii cez `bash tools/qa/nainstaluj-hooky.sh`.)*
Overuje:
1. žiadne zmeny v `game/`, `hra/css/styl.css` (bez `--povolit-chranene`) a žiadny priečinok `-`,
2. žiadny balast (`__pycache__/`, `*.pyc`, `*.pyo`, zatúlané `--*` priečinky),
3. aktualizované `?v=` cache-bustery naprieč celým reťazcom loaderov (`hra/index.html`, `hra/js/zive-mesto.js`, `hra/js/banky-loader.js`, `sw.js` `SHELL_URLS`, `hra/js/futbal-most.js`, `futbal/`, `preteky/`, `tovarne/`, `pristav/`, `hra/js/sport-riesenia.mjs`, `hra/js/garaz-l1.js`, `hra/js/obchod-panel.js`, `hra/js/stavebny-panel.js`) a synchronizáciu `katalog.js` pri zmene `assets2k/parcels/` *(zmazané súbory nevyžadujú umelý bump `?v=`)*,
4. zvýšené `CACHE_NAME` v `sw.js` pri zmene herných súborov (obchádza iba `--bez-sw`),
5. existenciu každej URL z `SHELL_URLS` v `sw.js` priamo na disku (`SW SHELL_URLS`),
6. žiadne opätovne zavlečené mŕtve pre-2K odkazy (`assets/*.webp.js`, `MestoOstrov.picture(`, `MestoOstrov.atlasData(`, `MestoGarazL5PrazdnyBox`),
7. platnú syntax cez `node --check` na všetkých upravených `.js` / `.mjs` / `.cjs` súboroch.

## Krok 2 · Aktívne Node testy
```bash
python3 tools/qa/spusti-node-testy.py
```
Spúšťaj až po finálnych úpravách kódu a bánk otázok (~6 min); pri zmene bánk otázok alebo `spolocne-ucivo.js` najprv spusti `node tools/qa/obnov-garaz-kos.mjs --write` (2× pre idempotenciu) a `node tests/vlna4-legacy.mjs --write`. Spúšťa iba aktívne udržiavané testy (historické sú v `HISTORIC_SKIP` — pozri `--vsetky`). Každý pád aktívneho testu končí chybou.

## Krok 3 · Sekvenčné Playwright testy podľa režimu
Playwright prehliadače (Chromium, WebKit) spúšťaj **vždy jeden po druhom**, nikdy paralelne. Pre úsporu kôl ich zlučuj cez `&&` do 1–2 sekvenčných dávok.
- **Ľahký režim:** 1× cielený Chromium test + `python3 tests/ostrov-2k.py` (WebKit iba pri zmene CSS/layoutu/zvuku/renderu).
- **Plný režim:** cielené testy + `tests/ostrov-2k.py` sekvenčne v Chromium aj WebKit.

## Krok 4 · Overenie tvrdých stropov kvality
- Z08 sledovaná bitmapová RAM **`< 95,0 MiB`**,
- emulované **`FPS >= 30,0`** *(v reporte Jurajovi vždy výslovne uveď, že ide o emulovaný prehliadač, nie fyzický telefón)*,
- **`rmDiff = 0`** (obmedzený pohyb),
- **`errors = 0`** (JS aj HTTP),
- uloženie **`v7`** neporušené.

## Krok 5 · Voliteľná vizuálna QA cez `gemini-decision-2`
```bash
python3 tools/qa/vizualna-kontrola.py <cesta_k_nahladu.png> --profil scena
python3 tools/qa/vizualna-kontrola.py <cesta_k_spritu.png> --profil sprite
```
Ak nie je nastavený `GEMINI_API_KEY`, skript bezpečne skončí s kódom `0`. Finálne vizuálne schválenie vždy patrí Jurajovi.

## Krok 6 · Po „Schvaľujem“ — overenie živého nasadenia
Po fast-forward merge do `main`, `git push origin main` a zelenom GitHub Pages behu:
```bash
python3 tools/qa/over-nasadenie.py --commit HEAD
```
Overí HTTP `200` + presný SHA-256 všetkých pridaných/upravených webových súborov a HTTP `404` pre zmazané súbory.
