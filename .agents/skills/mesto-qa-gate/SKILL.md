---
name: mesto-qa-gate
description: >-
  Use this skill immediately before presenting any branch preview or asking Juraj
  for approval on Mestečko vedomostí. Executes the unified 4-step pre-preview gate:
  static guard script, sequential Playwright tests, quality ceilings check, and
  optional Gemini Decision 2 visual inspection.
---

# Mestečko vedomostí · Jednotná QA brána

Spusti tieto 4 kroky pred odovzdaním náhľadu Jurajovi na schválenie.

## Krok 1 · Statická kontrola balíka (~1 s)
```bash
python3 tools/qa/skontroluj-balik.py
```
Overuje:
- žiadne zmeny v `game/`, `hra/css/styl.css` (bez `--povolit-chranene`) a žiadny pridaný priečinok `-`,
- aktualizované `?v=` cache-bustery v `hra/index.html`, `hra/js/zive-mesto.js`, `hra/js/futbal-most.js` a `futbal/index.html`,
- zosynchronizovaný `katalog.js` pri zmene `assets2k/parcels/`,
- platnú syntax cez `node --check` na všetkých upravených `.js` / `.mjs` / `.cjs` súboroch,
- čistý zoznam dotknutých súborov oproti `main`.

Ak vráti `FAIL`, chyby oprav pred ďalším krokom.

## Krok 2 · Sekvenčné testy podľa režimu
Playwright prehliadače (Chromium, WebKit) spúšťaj **vždy jeden po druhom**, nikdy paralelne.
- **Ľahký režim:** 1× cielený Chromium test + `python3 tests/ostrov-2k.py` (WebKit iba pri zmene CSS/layoutu/zvuku/renderu).
- **Plný režim:** cielené testy + `tests/ostrov-2k.py` sekvenčne v Chromium aj WebKit.

## Krok 3 · Overenie tvrdých stropov kvality
Skontroluj výstup testov proti týmto stropom:
- Z08 sledovaná bitmapová RAM **`< 95,0 MiB`**,
- emulované **`FPS >= 30,0`** *(v reporte Jurajovi vždy výslovne uveď, že ide o emulovaný prehliadač, nie fyzický telefón)*,
- **`rmDiff = 0`** (obmedzený pohyb),
- **`errors = 0`** (JS aj HTTP),
- uloženie **`v7`** neporušené.

## Krok 4 · Voliteľná vizuálna QA cez `gemini-decision-2`
Pred odoslaním finálneho PNG náhľadu (alebo nového 2K spritu):
```bash
# Pre náhľad scény / obrazovky:
python3 tools/qa/vizualna-kontrola.py <cesta_k_nahladu.png> --profil scena

# Pre izolovaný 2K sprite alebo atlas:
python3 tools/qa/vizualna-kontrola.py <cesta_k_spritu.png> --profil sprite
```
Ak nie je nastavený `GEMINI_API_KEY`, skript zobrazí krátku nápovedu a bezpečne skončí s kódom `0` (nezablokuje QA bránu). Výsledky (`P(áno)`, `skóre 1–5`, `confidence`) sú rýchle odporúčanie — finálne vizuálne schválenie vždy patrí Jurajovi.
