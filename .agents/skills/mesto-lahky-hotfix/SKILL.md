---
name: mesto-lahky-hotfix
description: >-
  Use this skill for small fixes, coordinate or scale tweaks, minor UI adjustments,
  or targeted edits to existing 2K graphics in Mestečko vedomostí. Combines related
  fixes into one branch, delegates verification to mesto-qa-gate, and prepares one
  compact PNG preview for approval.
---

# Mestečko vedomostí · Ľahký hotfix

Použi tento postup pri drobných opravách bez novej veľkej mechaniky a bez zmeny formátu uloženia `v7`.

## Postup

1. **Jedna vetva pre celý balík:**
   - Ak Juraj pošle viac drobných opráv naraz, spoj ich do jedného balíka:
     `git checkout -b fix/<kratky-nazov>` z aktuálneho `main`.
2. **Cielené čítanie bez zbytočného balastu:**
   - Veľké súbory (napr. `hra/js/zive-mesto.js`, `hra/js/ostrov-prostredie.js`) nečítaj celé.
   - Najprv vyhľadaj presné miesto cez `rg -n` a zobraz iba dotknutý rozsah riadkov.
3. **Minimálna oprava + cache-bustery:**
   - Zachovaj chránené cesty (`game/`, `hra/css/styl.css` bez výslovného pokynu nemeniť; nepribaľovať priečinok `-`).
   - Pri zmene herného JS/CSS/assetu zvýš `?v=` v `hra/index.html` (alebo v príslušných loaderoch) **aj** `CACHE_NAME` v `sw.js`.
   - Pri úprave alebo doplnení testu používaj zdieľaný modul **`tests/_pomocnik.py`** namiesto klonovania nového veľkého skriptu.
4. **Overenie prísne podľa `mesto-qa-gate` (1-priechodová brána v2):**
   - Načítaj a dodrž **`mesto-qa-gate`** (jediný zdroj pravdy pre testy a limity):
     - **Vrstva 0:** `python3 tools/qa/skontroluj-balik.py --base main` (`~1,5 s`, 9 kontrol + matica dopadu).
     - **Vrstva 1:** `python3 tools/qa/spusti-node-testy.py` (`~10 s`; `--plne` pre oblastné, `--banky` len pri zmene bánk).
     - **Vrstva 2 (PRED Playwrightom):** nezávislá Red-Team kontrola nad `git diff` (pri triviálnej nehernej/dokumentačnej úprave stačí 8-bodová samokontrola).
     - **Vrstva 3 (1× PO Red-Teame, strop `<= 3 min`):** spusti **len** povinný sekvenčný Playwright z výpisu matice (staré skripty z `Voliteľná reg.` nespúšťaj automaticky).
5. **Kompaktný náhľad:**
   - Priprav **1 prehľadný PNG náhľad** (ukážka opravených miest). GIF (max. 8–10 snímok) vytvor len vtedy, keď sa mení pohyb alebo animácia.
   - Voliteľne skontroluj PNG cez `python3 tools/qa/vizualna-kontrola.py <nahlad.png> --profil scena`.
6. **Lokálny commit a schvaľovacia brána:**
   - Stageuj iba explicitné cesty súborov (`git add <subor1> <subor2> ...`).
   - Urob commit na lokálnej vetve, **nezlučuj do `main` a nepushuj**.
   - V správe pre Juraja uveď odkaz na náhľad, pri testoch prehliadača výslovne poznamenaj, že FPS/RAM sú z **emulovaného prehliadača** (nie z fyzického telefónu), a čakaj na výslovné **„Schvaľujem“**.
