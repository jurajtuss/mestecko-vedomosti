---
name: mesto-qa-gate
description: >-
  Use this skill immediately before presenting any branch preview or asking Juraj
  for approval on Mestečko vedomostí. Single source of truth for the fast 1-pass
  4-layer QA gate: static guard with impact plan (9 checks), targeted fast Node
  tests (~10 s), independent Red-Team audit BEFORE Playwright, and a single <=3 min
  targeted sequential Playwright pass with quality ceilings and live parity.
---

# Mestečko vedomostí · Jednotná 1-priechodová QA brána (v2 · strop <= 3 min)

Toto je **jediný zdroj pravdy** pre poradie a výber testov. Ostatné skilly (`mesto-lahky-hotfix`, `mesto-plna-etapa`, `mesto-grafika-2k`) odkazujú priamo sem. Po novom okne alebo `/compact` si pozri aj [PASCE_A_STAV.md](../../PASCE_A_STAV.md).

> **Zlaté pravidlo rýchlosti:** Playwright pobeží **až PO opravách z Red-Teamu** a vždy **iba 1×** (strop `<= 3 min`). Nikdy nereťaz príkazy dlhšie ako `4 min` do jedného behu — ak by test mal bežať `> 4 min`, zastav, zúž rozsah alebo sa spýtaj Juraja.

## Vrstva 0 · Statická brána a matica dopadu (~1,5 s, 9 kontrol)
```bash
python3 tools/qa/skontroluj-balik.py --base main
```
*(Automaticky ju spúšťa aj `.githooks/pre-commit`.)* Overuje chránené cesty, balast, `?v=` cache-bustery (`katalog.js`), `CACHE_NAME` a `SHELL_URLS` v `sw.js`, zákaz pre-2K odkazov, `node --check`, `skontroluj-otazky.py` a **`MestoZapis`** (`GUARDED_MODULES`). Výpis určí presné poradie **Vrstva 1 Node → Vrstva 2 Red-Team → Vrstva 3 Playwright (`Povinné`)** aj samostatný zoznam **`Voliteľná reg.`** (ktorú nespúšťaj automaticky).

## Vrstva 1 · Cielené rýchle Node testy (~9–10 s, `--jobs 4`)
```bash
python3 tools/qa/spusti-node-testy.py
```
- Predvolene spúšťa rýchle aktívne Node testy s `--jobs 4` (nikdy pre Playwright!) a **automaticky preskakuje**:
  - **5 pomalších oblastných testov (`AREA_SLOW_TESTS`)** (`postavicka-krok.cjs`, `futbal-utes.mjs`, `futbal-spolocny-kos.mjs`, `okruh.cjs`, `okruh-kos.mjs`), pokiaľ zmena oproti `--base main` nezasahuje danú oblasť (všetky vynúti **`--plne`**),
  - **6 ťažkých bankových testov (`HEAVY_BANK_TESTS`)** a **`tests/vlna4-vyber.mjs`** (spusti **`--banky`** len pri zmene `hra/data/`, `hra/garaz-kos/` alebo `spolocny-kos.js`; všetkých 63 buniek paralelne cez **`--vyber`**),
  - **5 historických/CLI súborov (`HISTORIC_SKIP`)** (iba cez `--vsetky`).
- **Všetkých 7 jazykov** (`SK`, `EN`, `DE`, `RU`, `zh-Hans`, `JA`, `HI`) kontroluj primárne **v Node (~0,1 s)** — nie opakovanými reloadmi v prehliadačoch.

## Vrstva 2 · Nezávislý Red-Team audit PRED Playwrightom (~1–2 min)
**Pred prvým spustením prehliadača** spusti pri každej zmene herného kódu nezávislého read-only recenzenta (`research` subagent iba nad `git diff main`). Oprav všetky potvrdené nálezy hneď teraz a znova prebehni iba Vrstvu 0–1 (~12 s), aby Playwright bežal až nad finálnym kódom **presne 1×**. *(Pri triviálnej nehernej/dokumentačnej zmene alebo samotnom bumpe `CACHE_NAME` stačí 8-bodová samokontrola.)*

1. **Kvóta a front zápisov:** `QuotaExceededError` → zmena slotu alebo zavretie dialógu → *Skúsiť znova* → **2 po sebe idúce zlyhania** (bez falošného úspechu a bez prepísania iného cieľa/konceptu).
2. **Dve karty / 6 profilov (`cross-tab`):** zmena profilu v Karte B neprepíše cudzí profil ani hlavičku v Karte A; zápis sa zastaví s varovaním.
3. **Dvojklik a prechody stavu:** rýchly dvojklik, zlá odpoveď *po* dobrej (žiadna falošná pochvala), opätovný klik na aktívny čip/slot (striktný no-op).
4. **Hraničné stavy:** Deň 1 (`06` nepostavený), staré `v7` uloženie (1× migrácia), polnoc/okno sviatku, reload, chýbajúci offline asset.
5. **Reálna vzorka bánk (`28 777` kariet):** ak sa kód dotýka otázok/filtrov/Kroniky/R12, over reálne okrajové karty.
6. **Faktická a jazyková správnosť:** význam všetkých nových textov v **7 jazykoch** (krajiny/vlajky, prírodovedné fakty, presné názvy tónov/tvarov).
7. **Detské UX nad záhybom:** `390×844` aj `844×390`, kľúčové akcie okamžite pochopiteľné (`>= 44 px`, `0` pretečení).
8. **Kontrakt `MestoZapis`:** žiadne obchádzanie `ulozitTrvalo` / `MestoZapis.readActiveProfileId` (v moduloch so zloženým retry aj `runStrictWrite` / `createRetryQueue` / `deepFreeze`).

## Vrstva 3 · 1× cielený sekvenčný Playwright PO Red-Teame (strop <= 3 min)
Chromium a WebKit spúšťaj **vždy sekvenčne**, nikdy paralelne. Riaď sa výhradne sekciou `Vrstva 3 PW` z `skontroluj-balik.py`:

| Zmena (`git diff`) | Povinný Playwright (1×) | Voliteľné / preskočiť |
| --- | --- | --- |
| Len dokumenty / skilly / QA skripty | Žiadny automatický (len upravený testovací skript, ak existuje) | `ostrov-2k.py`, `vylepsenia-pwa-zaloha.py`, `--banky` |
| `sw.js` **len** bump `CACHE_NAME` / `?v=` v `SHELL_URLS` | Podľa ostatných zmenených súborov (inak žiadny) | `vylepsenia-pwa-zaloha.py` (číta `CACHE_NAME` dynamicky) |
| Úložisko (`ulozenie.js`, `profily.js`, `zapis-ochrana.js`, `rodic.js`, `ui.js`, `futbal-most.js`, `preteky/ulozenie-k5.js`) alebo logika `sw.js` | `vylepsenia-pwa-zaloha.py` + `profily-hracov.py` + plný `kontrakt-ochrana-dat.py` (CR → WK) | Duplicitné staršie modulové testy |
| Ťažká mapa / render / zvuk / TTS / `assets2k/` / `hra/css/` | `BROWSERS=chromium python3 tests/ostrov-2k.py && BROWSERS=webkit python3 tests/ostrov-2k.py` (+ `orezy.py` pri `assets2k/parcels/`) | Ostatné moduly |
| Ľahký hotfix mapy (`obyvatelia.js`, `chodza.js`, `ostrov-auta.js`, `zvieratka.js`, ostatné `ostrov-*.js`) | Cielený test + `BROWSERS=chromium python3 tests/ostrov-2k.py` | WebKit a duplicitné Z08 merania |
| **Nová etapa s vlastným testom** (`tests/<etapa>.py`) | **Iba** nový test etapy (`CR` + `WK` pri UI/úložisku) + **`kontrakt-ochrana-dat.py --only <dotknuté>`** (WK len `cross_tab`, ak je dotknutý `cross_tab`) | **Všetky staré modulové `vlna-*` skripty → `Voliteľná reg.` (nespúšťať automaticky!)** |
| **Oprava existujúceho modulu bez nového testu** | Najviac **2** zodpovedajúce skripty v **Chromium** + `kontrakt-ochrana-dat.py --only <dotknuté>` (ak je dotknutý `GUARDED_MODULES`) | 3.+ modulový skript → `Voliteľná reg.`; žiadny automatický WebKit na starých moduloch |

- **Zdieľané testy (`tests/_pomocnik.py`):** pre nové Playwright testy používaj `open_scene(..., wait_ms=80)` a **`langs_for_browser(engine)`** — Chromium overí `sk`, `de`, `ja` (najdlhšia latinka + ne-latinka), WebKit iba `sk` (všetkých 7 jazykov pokrýva Node za `0,1 s`; prepínač `--all-langs` nechaj na vyžiadanie).
- **`kontrakt-ochrana-dat.py --only`:** vždy spúšťaj len dotknuté ciele (`hudba`, `atelier`, `lab`, `ulohy`, `cross_tab`); plných 5 cieľov patrí len zmene úložiska/profilov.
- **Zákaz dlhých reťazcov:** nikdy nespájaj viac ako `4 min` Playwrightu do jedného shell príkazu (prevencia timeoutu a osirotených procesov prehliadača).

## Tvrdé stropy kvality a po „Schvaľujem“
- Z08 bitmapová RAM **`< 95,0 MiB`**, emulované **`FPS >= 30,0`** *(vždy uveď: **emulovaný prehliadač, nie fyzický telefón**)*, **`rmDiff = 0`**, **`errors = 0`**, uloženie **`v7`** neporušené.
- Voliteľná vizuálna kontrola PNG: `python3 tools/qa/vizualna-kontrola.py <nahlad.png> --profil scena|sprite`.
- Po fast-forward merge do `main`, `git push origin main` a zelenom GitHub Pages rune over živú paritu cez `python3 tools/qa/over-nasadenie.py --commit HEAD` a zapíš presne **1 stručný riadok** do checklistu na Google Disku (`1ZS187NBJo11qgXfooeikUDp7bRAtTQH0`).
