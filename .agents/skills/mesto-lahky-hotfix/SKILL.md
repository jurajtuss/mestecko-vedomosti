---
name: mesto-lahky-hotfix
description: >-
  Use this skill for small fixes, coordinate or scale tweaks, minor UI adjustments,
  or targeted edits to existing 2K graphics in Mestečko vedomostí. Combines related
  fixes into one branch, runs lean sequential verification, and prepares one compact
  PNG preview for approval.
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
   - Pri zmene JS/CSS/assetu zvýš `?v=` v `hra/index.html` (alebo v loaderoch `hra/js/zive-mesto.js` / `hra/js/futbal-most.js`).
   - Pri úprave existujúceho testu nevytváraj nový 500-riadkový skript — doplň krátku kontrolu do existujúceho testu.
4. **Rýchla statická kontrola:**
   - Spusti `python3 tools/qa/skontroluj-balik.py`.
   - Oprav každý FAIL skôr, než spustíš prehliadač.
5. **Sekvenčné testy (nikdy paralelne):**
   - Spusti **1× cielený Chromium test** pre opravenú oblasť (napr. `BROWSERS=chromium python3 tests/etapa-a-prostredie.py`).
   - Následne spusti **1× hlavný strážny test** `python3 tests/ostrov-2k.py`.
   - WebKit spusti iba vtedy, keď opravuješ CSS/layout, zvuk alebo vykresľovanie citlivé na Safari/WebKit.
6. **Kompaktný náhľad:**
   - Priprav **1 prehľadný PNG náhľad** (ukážka opravených miest). GIF (max. 8–10 snímok) vytvor len vtedy, keď sa mení pohyb alebo animácia.
   - Voliteľne skontroluj PNG cez `python3 tools/qa/vizualna-kontrola.py <nahlad.png> --profil scena`.
7. **Lokálny commit a schvaľovacia brána:**
   - Stageuj iba explicitné cesty súborov (`git add <subor1> <subor2> ...`).
   - Urob commit na lokálnej vetve, **nezlučuj do `main` a nepushuj**.
   - V správe pre Juraja uveď odkaz na náhľad, jasne poznamenaj, že FPS sú z **emulovaného prehliadača** (nie z fyzického telefónu), a čakaj na výslovné **„Schvaľujem“**.
