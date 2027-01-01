---
name: mesto-plna-etapa
description: >-
  Use this skill when building a new 2K atlas, major gameplay feature, save-format
  or profile change, or multi-file architectural upgrade in Mestečko vedomostí.
  Requires SPEC approval before coding, MestoZapis compliance, verification via
  mesto-qa-gate, PNG plus short GIF preview, and a single-line Drive checklist
  entry after release.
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
   - Každý nový interaktívny/tvorivý modul ukladajúci dáta musí používať **`MestoZapis`** (`hra/js/pravidla/zapis-ochrana.js`) a zaregistrovať sa do **`GUARDED_MODULES`** v `tools/qa/skontroluj-balik.py` aj do **`tests/kontrakt-ochrana-dat.py`**.
   - Priebežne aktualizuj `?v=` cache-bustery (prípadne `hits`/`parcelRevisions` v `katalog.js`) a `CACHE_NAME` v `sw.js`.
3. **Overenie prísne podľa `mesto-qa-gate` (1-priechodová brána v2):**
   - Načítaj a dodrž **`mesto-qa-gate`** (jediný zdroj pravdy pre poradie testov a limity):
     - **Vrstva 0:** `python3 tools/qa/skontroluj-balik.py --base main` (`~1,5 s`, 9 kontrol + matica dopadu).
     - **Vrstva 1:** `python3 tools/qa/spusti-node-testy.py` (`~10 s`, 7 jazykov v Node; `--plne` pre oblastné, `--banky` len pri zmene bánk).
     - **Vrstva 2 (PRED Playwrightom):** povinný nezávislý `research` Red-Team audit nad `git diff main` proti 8-bodovému zoznamu — všetky opravy urob ešte pred spustením prehliadača.
     - **Vrstva 3 (1× PO Red-Teame, strop `<= 3 min`):** iba povinný Playwright z matice (`tests/<etapa>.py` s `langs_for_browser()` + `kontrakt-ochrana-dat.py --only ...`; staré modulové skripty z `Voliteľná reg.` nespúšťaj automaticky).
4. **Vizuálny náhľad pre Juraja:**
   - Priprav prehľadný **PNG náhľad** (ideálne PRED vs. PO pri úprave existujúcej scény) a pri animácii aj **8–10-snímkový GIF**.
   - Voliteľne spusti `python3 tools/qa/vizualna-kontrola.py <nahlad.png> --profil scena`.
5. **Schvaľovacia brána:**
   - Ulož zmeny na lokálnej vetve explicitným `git add` a commitni.
   - Odovzdaj stručný artefakt s výsledkami (vždy s poznámkou **emulovaný prehliadač, nie fyzický telefón** pri FPS/RAM) a **čakaj na výslovné „Schvaľujem“** pred zlúčením do `main` a nasadením.
6. **Nasadenie a zápis po schválení:**
   - Fast-forward merge do `main`, `git push origin main`, počkaj na úspešný GitHub Pages run.
   - Over HTTP `200` a presnú **SHA-256 paritu** cez `python3 tools/qa/over-nasadenie.py --commit HEAD`.
   - Do checklistu na Google Disku (`1ZS187NBJo11qgXfooeikUDp7bRAtTQH0`) pridaj presne **1 stručný riadok za etapu** príkazom:
     `gdrive mutate update 1ZS187NBJo11qgXfooeikUDp7bRAtTQH0 <lokalna_cesta>` (bez `--file`).
