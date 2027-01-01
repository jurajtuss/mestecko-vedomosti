---
name: mesto-qa-gate
description: >-
  Use this skill immediately before presenting any branch preview or asking Juraj
  for approval on Mestečko vedomostí. Single source of truth for the 4-layer QA
  gate: static guard with impact test plan (9 checks), fast Node tests, targeted
  sequential Playwright tests, independent Red-Team audit, quality ceilings,
  optional visual inspection, and live deploy parity.
---

# Mestečko vedomostí · Jednotná 4-vrstvová QA brána

Toto je **jediný zdroj pravdy** pre výber testov a pred-náhľadové overenie. Ostatné skilly (`mesto-lahky-hotfix`, `mesto-plna-etapa`, `mesto-grafika-2k`) odkazujú priamo sem. Pre obnovenie kontextu po novom okne alebo `/compact` si pozri aj [PASCE_A_STAV.md](../../PASCE_A_STAV.md).

## Vrstva 0 · Statická brána a matica dopadu (~2 s, 9 kontrol)
```bash
python3 tools/qa/skontroluj-balik.py --base main
```
*(Automaticky ju spúšťa aj `.githooks/pre-commit` po aktivácii cez `bash tools/qa/nainstaluj-hooky.sh`.)*
Overuje:
1. žiadne zmeny v `game/`, `hra/css/styl.css` (bez `--povolit-chranene`) a žiadny priečinok `-`,
2. žiadny balast (`__pycache__/`, `*.pyc`, `*.pyo`, zatúlané `--*` priečinky),
3. aktualizované `?v=` cache-bustery naprieč celým reťazcom loaderov a synchronizáciu `katalog.js` pri zmene `assets2k/parcels/` *(zmazané súbory nevyžadujú umelý bump `?v=`)*,
4. zvýšené `CACHE_NAME` v `sw.js` pri zmene herných súborov (obchádza iba `--bez-sw`),
5. existenciu každej URL z `SHELL_URLS` v `sw.js` priamo na disku (`SW SHELL_URLS`),
6. žiadne opätovne zavlečené mŕtve pre-2K odkazy (`assets/*.webp.js`, `MestoOstrov.picture(`, `MestoOstrov.atlasData(`, `MestoGarazL5PrazdnyBox`),
7. platnú syntax cez `node --check` na všetkých upravených `.js` / `.mjs` / `.cjs` súboroch,
8. validáciu otázok (`tools/qa/skontroluj-otazky.py`) pri zmene `hra/data/` alebo `hra/garaz-kos/`,
9. **zápisovú ochranu (`MestoZapis`)** — zakazuje priamy zápis `localStorage.setItem` do kľúča uloženia hry mimo whitelistu a vyžaduje `MestoZapis` v strážených interaktívnych moduloch (`atelier.js`, `laboratorium.js`, `umelecka-skola.js`, `ostrov-ulohy.js`, `slavnosti.js`, `vyskusaj-rodica.js`).

Skript zároveň vypíše **`Plán testov podľa dopadu`** (zložky `categories`, príkazy `node` / `playwright`, `webkitNeeded`, zoznam `skip` a typ `redTeam`).

## Vrstva 1 · Rýchle Node testy (`~25 s`, `--jobs 4`)
```bash
python3 tools/qa/spusti-node-testy.py
```
- Predvolene spúšťa **33** rýchlych aktívnych testov (`--jobs 4` pre čisté Node testy — **nikdy** pre Playwright; `--jobs 1` sekvenčne), bez 5 historických `HISTORIC_SKIP`, bez **6** ťažkých bankových testov `HEAVY_BANK_TESTS` (`vlna1-a1.mjs`, `vlna1-a2.mjs`, `vlna1-b.mjs`, `vlna1-cykly.mjs`, `vlna1-prechody.mjs`, `vlna1-sport.mjs`) a bez vyčerpávajúceho `tests/vlna4-vyber.mjs` (`EXHAUSTIVE_TESTS`). Predvolený limit je `120 s` na úlohu.
- Príznak **`--banky`** (limit `420 s`) spúšťaj **iba vtedy**, keď sa zmenili `hra/data/`, `hra/garaz-kos/` alebo `hra/js/pravidla/spolocny-kos.js` — zahrnie 6 `vlna1-*` testov a **3 reprezentatívne `CELL=` rezy** `vlna4-vyber.mjs` (`sk/2`, `en/6`, `de/4`); predtým vždy obnov kôš `node tools/qa/obnov-garaz-kos.mjs --write` (2× pre idempotenciu) a `node tests/vlna4-legacy.mjs --write`. Všetkých **63 buniek** `vlna4-vyber.mjs` paralelne po `CELL=` spúšťa prepínač **`--vyber`** (limit `120 s` na bunku).

## Vrstva 2 · Sekvenčný Playwright presne podľa matice dopadu
Playwright prehliadače (Chromium, WebKit) spúšťaj **vždy sekvenčne**, nikdy paralelne. Používaj výpis `skontroluj-balik.py`:

| Zmena (`git diff`) | Povinný Playwright | Čo zámerne preskočiť |
| --- | --- | --- |
| Len dokumenty / skilly / QA skripty | Iba prípadné upravené/nové testovacie skripty | `ostrov-2k.py`, `vylepsenia-pwa-zaloha.py`, `--banky` *(aj predvolený Node runner)* |
| `sw.js` **len** zvýšenie `CACHE_NAME` a/alebo `?v=` v `SHELL_URLS` | Podľa ostatných zmenených súborov *(samokontrola 8 bodov, ak ide o jedinú zmenu)* | `vylepsenia-pwa-zaloha.py` (číta `CACHE_NAME` dynamicky zo `sw.js`, 0 ručných úprav) |
| Úložisko (`ulozenie.js`, `profily.js`, `zapis-ochrana.js`, `rodic.js`, `ui.js`, `futbal-most.js`, `preteky/ulozenie-k5.js`) alebo zmena logiky `sw.js` | `vylepsenia-pwa-zaloha.py` + `profily-hracov.py` + `kontrakt-ochrana-dat.py` (CR → WK) | Duplicitné staršie testy mimo dopadu |
| Ťažká mapa / render / zvuk / TTS / `assets2k/` / `hra/css/` (`ostrov.js`, `katalog.js`, `zive-mesto.js`, `scena.js`, `zvuk.js`, `tts.js`, `ostrov-zvuky.js`, `ostrov-pocasie.js`, `ostrov-prostredie.js`, `sport-zvuk.js`, `minihry-sfx.js`) | `BROWSERS=chromium python3 tests/ostrov-2k.py && BROWSERS=webkit python3 tests/ostrov-2k.py` (+ `tests/orezy.py` pri `assets2k/parcels/` a cielený test pre `zvuky`/`pocasie`/`prostredie`) | Ostatné moduly |
| Ľahký hotfix logiky mapy (`obyvatelia.js`, `chodza.js`, `ostrov-auta.js`, `zvieratka.js`, ostatné `ostrov-*.js` okrem `ostrov-ulohy.js`) | Cielený test (`hotfix-auta-obyvatelia-overenie.py`, `z01-chodci.py`, `z02-zvieratka.py`) + `BROWSERS=chromium python3 tests/ostrov-2k.py` (WebKit len pri zmene CSS/layoutu/zvuku/renderu) | Nepotrebné duplicitné merania Z08 |
| Interaktívny/tvorivý modul s `runStrictWrite`/retry (`atelier`, `laboratorium`, `umelecka-skola`, `ostrov-ulohy`) | Cielený test modulu + `tests/kontrakt-ochrana-dat.py` (CR → WK) | `ostrov-2k.py`, ak nebol dotknutý render/CSS/atlasy |
| Ostatné moduly (`kronika`, `slavnosti`, `vyskusaj-rodica`, `stavebny-panel`, `obchod-panel`, `dom-interakcie`, `futbal/`, `preteky/`, `pristav/`, `tovarne/`) | Presne cielený test modulu z matice `skontroluj-balik.py` | `ostrov-2k.py`, `vylepsenia-pwa-zaloha.py` |

- **Jedno miesto pre Z08 FPS/RAM:** stropy FPS/RAM meria výhradne **`tests/ostrov-2k.py`**, nie klonované modulové skripty.
- **Zdieľané testy:** nové Playwright testy stavaj nad **`tests/_pomocnik.py`** (seedovanie cez `/hra/manifest.webmanifest`, `set_quota_fail`, `switch_profile_second_tab`, `check_langs_in_place` v 1 kontexte, `save_grid_preview`, `read_sw_cache_pair`). **`tests/kontrakt-ochrana-dat.py`** aktuálne pokrýva `hudba`, `atelier`, `lab`, `ulohy` a `cross_tab` pre `atelier`/`hudba`/`lab` (moduly `slavnosti` a `vyskusaj-rodica` používajú `MestoZapis.readActiveProfileId()` a vlastné testy `vlna-d1b-slavnosti.py` / `vlna-d2-vyskusaj-rodica.py`). Nový modul ukladajúci tvorbu/odmeny zaregistruj do `GUARDED_MODULES` aj do `kontrakt-ochrana-dat.py`.

## Vrstva 3 · Povinná nezávislá Red-Team („Astra“) brána PRED náhľadom (2–3 min)
Pred odovzdaním náhľadu Jurajovi spusti pri každej zmene herného kódu **nezávislého read-only recenzenta** (`research` subagent iba nad `git diff main`, bez histórie uvažovania autora). Pri triviálnej 1-riadkovej nehernej/dokumentačnej úprave alebo samotnom zvýšení `CACHE_NAME` stačí priama samokontrola týchto bodov:

1. **Kvóta a front zápisov:** `QuotaExceededError` → prepnutie slotu alebo zavretie dialógu → *Skúsiť znova* → **2 po sebe idúce zlyhania** (žiadny falošný úspech, žiadne prepísanie iného cieľa/konceptu).
2. **Dve karty / 6 profilov (`cross-tab`):** zmena aktívneho profilu v Karte B neprepíše cudzí profil ani hlavičku v Karte A; zápis sa zastaví s varovaním.
3. **Dvojklik a prechody stavu:** dvojklik/rýchly klik na odpoveď či tlačidlo, zlá odpoveď *po* dobrej (žiadna falošná pochvala), opätovný klik na aktívny slot (striktný no-op, nezvyšuje `revizia`).
4. **Hraničné stavy:** Deň 1 (`06` nepostavený), staré `v7` uloženie (1× migrácia bez dvojitého rátania), polnoc/zmena okna sviatku, reload, chýbajúci voliteľný offline asset.
5. **Reálna vzorka bánk (`28 777` kariet):** ak sa kód dotýka otázok/filtrov/Kroniky/R12, over reálne okrajové karty (nie len 3 umelé ukážky).
6. **Faktická a jazyková správnosť:** over skutočný význam nových textov vo všetkých **7 jazykoch** (`SK`, `EN`, `DE`, `RU`, `zh-Hans`, `JA`, `HI` — napr. správna krajina/vlajka, prírodovedné fakty, presné názvy tónov/tvarov).
7. **Detské UX nad záhybom:** `390×844` aj `844×390`, kľúčové akcie okamžite pochopiteľné a prístupné (`>= 44 px`, `0` pretečení).
8. **Kontrakt `MestoZapis`:** žiadne obchádzanie `ulozitTrvalo` / `MestoZapis.readActiveProfileId` (a v moduloch so zloženým retry aj `runStrictWrite` / `createRetryQueue` / `deepFreeze`).

## Krok 4 · Tvrdé stropy kvality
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
Overí HTTP `200` + presný SHA-256 všetkých zmenených webových súborov a HTTP `404` pre zmazané súbory. Potom zapíš presne **1 stručný riadok** do checklistu na Google Disku (`1ZS187NBJo11qgXfooeikUDp7bRAtTQH0`).
