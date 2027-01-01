# Mestečko vedomostí · Pravidlá pre Antigravity

Projekt: `jurajtuss/mestecko-vedomosti` · Živá hra: https://jurajtuss.github.io/mestecko-vedomosti/hra/index.html

## 1. Roly a schvaľovacia brána
- **Juraj** je autor a jediný schvaľovateľ. **Gemini** vedie návrh, grafiku, kód, testy a nasadenie.
- Vždy pracuj na novej lokálnej vetve (`git checkout -b ...`) → overenie → náhľad → čakaj na výslovné **„Schvaľujem“** → až potom fast-forward merge do `main`, `git push`, živá parita (`tools/qa/over-nasadenie.py`) a presne **1 stručný riadok** do checklistu na Google Drive.
- Nové okná / prompty pre spoluprácu ukladaj ako `.md` do priečinka na Disku iba na výslovnú žiadosť Juraja.

## 2. Tvrdé technické mantinely (2K ostrov)
- **Vizuálny smer:** natívny maľovaný 2K ostrov v B1 štýle (`assets2k/`, `katalog.js`, `ostrov.js`, `hra/js/`). Nikdy sa nevracaj k plochej vektorovej grafike, kartónovým cestám ani bielym halo obrysom.
- **Chránená mechanika:**
  - uloženie `v7` + až 6 profilov hráčov (Web Locks bez straty dát) + povinný strážca prísneho zápisu a izolácie kariet **`MestoZapis`** (`hra/js/pravidla/zapis-ochrana.js`) v interaktívnych/tvorivých moduloch,
  - 7 jazykov (`SK`, `EN`, `DE`, `RU`, `zh-Hans`, `JA`, `HI`),
  - 37 stavieb + `D01–D17` + `P1–P3` + 4 rozšírenia (`okruh`, `breh`, `trening`, `pristav`),
  - 4 ročné obdobia (`Leto` základ; `Jar`/`Jeseň`/`Zima` dokupované), deň/súmrak/noc, automatické počasie,
  - minihry (`futbal/`, `preteky/`, prístav, továrne), obchod, dom `06`, chôdza po cestách bez kĺzania a presný dotyk.
- **Chránené cesty:**
  - bez výslovného pokynu Juraja **neupravuj** `game/` ani `hra/css/styl.css`,
  - **nikdy** nestageuj nesúvisiaci koreňový priečinok `-` ani `__pycache__/` (`git add` vždy po konkrétnych súboroch).
- **Cache-bustery `?v=` a `sw.js`:** pri každej zmene herného JS/CSS/assetu zvýš `?v=` vo všetkých príslušných loaderoch (`LOADERS` v `tools/qa/skontroluj-balik.py`, najmä `hra/index.html`, `hra/js/zive-mesto.js`, `hra/js/banky-loader.js`, `sw.js`, `futbal/`, `preteky/`) a zvýš `CACHE_NAME` v `sw.js`; pri zmene `assets2k/parcels/` aktualizuj aj `hits` a `parcelRevisions` v `katalog.js`. *(Vynucuje `skontroluj-balik.py` a `.githooks/pre-commit`.)*
- **Stropy kvality:**
  - Z08 sledovaná bitmapová RAM **`< 95,0 MiB`**,
  - emulované **`FPS >= 30,0`** *(vždy výslovne uvádzaj, že ide o emulovaný prehliadač, nie fyzický telefón)*,
  - `rmDiff = 0`, `errors = 0` (JS aj HTTP),
  - Chromium a WebKit testy v Playwrighte spúšťaj **vždy sekvenčne**, nikdy paralelne.
- **1-priechodová QA brána (v2, strop `<= 3 min`):** poradie určuje **`tools/qa/skontroluj-balik.py`**: **Vrstva 0** statika (`~1,5 s`) → **Vrstva 1** cielený Node (`~10 s`) → **Vrstva 2** nezávislý Red-Team **PRED Playwrightom** → **Vrstva 3** iba 1× cielený sekvenčný Playwright — jediný záväzný postup je v **`.agents/skills/mesto-qa-gate/SKILL.md`**.
- **Zmluva (`done_when`) a stop-pravidlo (Exits):**
  - Pred úpravou kódu definuj merateľné `done_when` (ktorý test / screenshot / SHA-256 dokáže povedať *nie*).
  - **2× rovnaká chyba bez nového faktu → stop**, zapíš príčinu do `.agents/PASCE_A_STAV.md`, zmeň hypotézu alebo eskaluj Jurajovi. Nikdy neupravuj test len na zamaskovanie chyby kódu.

## 3. Mapa priečinkov a Google Drive ID
| Cesta / ID | Účel |
| --- | --- |
| `hra/` | Hlavná hra, UI, logika (`js/`, `css/`, `lang/`, `data/`, `index.html`) |
| `assets2k/` | Natívne 2K plátna (`V0_start_*`), parcely (`parcels/`), atlasy (`*.webp` + `*.json`) |
| `katalog.js`, `ostrov.js` | Aktívny 2K katalóg budov/ciest/masiek a vykresľovač mapy |
| `futbal/`, `preteky/` | Samostatné minihry napojené na hlavnú hru |
| `tests/` | Playwright a Node testy (`ostrov-2k.py` = výkon/RAM, `_pomocnik.py` = zdieľané pomocné funkcie, `kontrakt-ochrana-dat.py` = spoločný kontrakt ochrany dát) |
| `tools/qa/skontroluj-balik.py` | Statická QA brána (**9 kontrol** vrátane `MestoZapis` + **plán testov podľa dopadu**) |
| `tools/qa/over-nasadenie.py` | Overenie živého nasadenia: HTTP `200` + SHA-256 a HTTP `404` na zmazané |
| `tools/qa/spusti-node-testy.py` | Cielené rýchle Node testy (`~10 s`, `--jobs 4`, preskakuje nedotknuté pomalé oblastné testy); `--plne`, `--banky` (6 `vlna1-*` + 3 `CELL=`), `--vyber` (63 buniek) |
| `.githooks/pre-commit` | Mechanická stena proti commitu na `main` a zlyhanému `skontroluj-balik.py` |
| `.agents/PASCE_A_STAV.md` | Aktuálny stav a overené slepé uličky mimo chatu (čítaj po kompaktovaní) |
| `1lLvwJajw1UwjNs-gVHYRbuVXAgLYJdXf` | Projektový priečinok na Google Disku |
| `1ZS187NBJo11qgXfooeikUDp7bRAtTQH0` | Hlavný checklist (`gdrive mutate update <id> <cesta>` bez `--file`) |
| `1j8oKaCChSW03NToH7an4OHXaphECW8if` | Dokument hernej mechaniky |

## 4. Orchestrácia modelov, Thinking Level a príkazov
| Režim / Úloha | Model a Thinking Level | Odporúčané príkazy |
| --- | --- | --- |
| **Ľahký hotfix** (polohy, mierky, UI drobnosti, úprava existujúcej grafiky) | Rýchly model (`Gemini Helium`, nižší Thinking Level) + cielené `rg` čítanie | `/plan` netreba; `/swarm` nepoužívať |
| **Plná etapa** (nový atlas, mechanika, uloženie `v7`, profily) | Silný model (`Gemini 4 Neon` alebo `Carbon`, vyšší Thinking Level) na návrh a kritickú logiku; rýchly model na rutinu | `/plan` (alebo `/plan /grill-me` na spresnenie po otázkach) pred kódom na `SPEC.md` |
| **Tvrdý bug / race condition** (Web Locks, `v7`, WebKit/Safari, cache `sw.js`) | Silný model (`Gemini 4 Neon` alebo `Carbon`) | **`/boost`** — viackolová oprava, kde ďalší agenti skúšajú rozbiť predošlý fix *(platené plány)* |
| **Nezávislé paralelné dávky** (7 jazykov, nezávislé sprity, hromadný audit) | Model podľa náročnosti dávky | `/swarm` (nástenka) alebo **`/run-workflow`** (App/CLI: opakovateľný Python skript) — **nikdy** pre paralelný Playwright |

- **Pomocné príkazy:** `/btw` (tichá read-only otázka bez prerušenia behu a bez zapratania kontextu), `/fork` (vetvenie experimentu), `/rewind` (návrat späť), `/compact` (po ňom vždy čítaj `.agents/PASCE_A_STAV.md`), `/goal` (autonómna práca do overeného cieľa).
- **Kde čo funguje:** Cloudové **Remote Agents** bežia na pozadí samy; `/diff`, `/voice`, `/detach` + `agy server`, `agy agentview` (`Alt+[`) a `/remote-control` patria len k lokálnemu `agy` CLI.

## 5. On-demand skilly v `.agents/skills/`
Načítaj len skill potrebný pre aktuálnu úlohu (Progressive Disclosure):
- **`mesto-lahky-hotfix`** — zlučovanie drobných opráv do 1 vetvy, minimálna oprava, PNG náhľad a overenie cez `mesto-qa-gate`.
- **`mesto-plna-etapa`** — návrh `SPEC.md` (`.agents/templates/SPEC_TEMPLATE.md`), `MestoZapis`, PNG/GIF náhľad a overenie cez `mesto-qa-gate`.
- **`mesto-grafika-2k`** — tvorba/oprava 2K B1 assetov, atlasov, masiek a postupy pre `gemini-nano-banana-3`; prehliadačovú QA deleguje na `mesto-qa-gate`.
- **`mesto-qa-gate`** — jediný zdroj pravdy pre 1-priechodovú 4-vrstvovú QA bránu v2 (Vrstva 0 statika, Vrstva 1 cielený Node, Vrstva 2 Red-Team PRED Playwrightom, Vrstva 3 1× Playwright `<= 3 min`), stropy a živú paritu.
