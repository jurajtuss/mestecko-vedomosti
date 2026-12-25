---
name: mesto-plna-etapa
description: >-
  Use this skill when building a new 2K atlas, major gameplay feature, save-format
  or profile change, or multi-file architectural upgrade in Mestečko vedomostí.
  Requires SPEC approval before coding, sequential Chromium and WebKit verification,
  PNG plus short GIF preview, and a single-line Drive checklist entry after release.
---

# Mestečko vedomostí · Plná etapa

Použi tento postup pri väčších zmenách, nových atlasoch, zmenách mechaniky alebo zásahoch do `v7`/profilov.

## Postup

1. **Návrh `SPEC.md` pred kódovaním:**
   - Použi šablónu [SPEC_TEMPLATE.md](../../templates/SPEC_TEMPLATE.md) (odporúča sa v režime `/plan`).
   - Spíš cieľ, dotknuté súbory, kompatibilitu (`v7`, 6 profilov, 7 jazykov, 2K B1 štýl, limity Z08) a otvorené rozhodnutia.
   - Ak sú otvorené produktové voľby, najprv ich nechaj odsúhlasiť Jurajom.
2. **Vetva a implementácia po krokoch:**
   - Vytvor novú vetvu z aktuálneho `main` (`git checkout -b feat/<nazov-etapy>`).
   - Nedotýkaj sa `game/`, `hra/css/styl.css` (bez pokynu) ani priečinka `-`.
   - Po dokončení každého modulu priebežne aktualizuj `?v=` cache-bustery (prípadne `hits`/`parcelRevisions` v `katalog.js`).
3. **Statická QA brána:**
   - Spusti `python3 tools/qa/skontroluj-balik.py` (chránené cesty, `-`, `?v=`, `node --check`).
4. **Plné sekvenčné overenie (nikdy paralelne):**
   - Spúšťaj **vždy jeden prehliadač po druhom** (Chromium, potom WebKit), aby merania RAM/FPS neboli skreslené.
   - Over relevantné regresné testy v oboch jadrách a hlavný strážny test `python3 tests/ostrov-2k.py`.
   - Skontroluj stropy: Z08 bitmapová RAM **`< 95,0 MiB`**, emulované **`FPS >= 30,0`** *(vždy uviesť, že ide o emuláciu, nie fyzický telefón)*, `rmDiff = 0`, `errors = 0`, uloženie `v7` bez poškodenia.
5. **Vizuálny náhľad pre Juraja:**
   - Priprav prehľadný **PNG náhľad** (ideálne PRED vs. PO pri úprave existujúcej scény) a pri animácii aj **8–10-snímkový GIF**.
   - Voliteľne spusti `python3 tools/qa/vizualna-kontrola.py <nahlad.png> --profil scena`.
6. **Schvaľovacia brána:**
   - Ulož zmeny na lokálnej vetve explicitným `git add` a commitni.
   - Odovzdaj stručný artefakt s výsledkami a **čakaj na výslovné „Schvaľujem“** pred zlúčením do `main` a nasadením.
7. **Nasadenie a zápis po schválení:**
   - Fast-forward merge do `main`, `git push origin main`, počkaj na úspešný GitHub Pages run.
   - Over HTTP `200` a presnú **SHA-256 paritu** všetkých zmenených živých súborov proti lokálnym.
   - Do checklistu na Google Disku (`1ZS187NBJo11qgXfooeikUDp7bRAtTQH0`) pridaj presne **1 stručný riadok za etapu** príkazom:
     `gdrive mutate update 1ZS187NBJo11qgXfooeikUDp7bRAtTQH0 <lokalna_cesta>` (bez `--file`).
