---
name: mesto-grafika-2k
description: >-
  Use this skill when generating, editing, cutting out, upscaling, or repairing 2K
  painted Mediterranean B1 sprites, parcels, buildings, or atlases in assets2k/,
  tools/auta/, tools/obyvatelia/, tools/postavicka/, or tools/zvieratka/. Covers
  style rules, mask/revision sync, and Nano Banana 3 (v1beta) recipes.
---

# Mestečko vedomostí · 2K maľovaná grafika (B1)

Použi pri výrobe alebo oprave obrázkov a atlasov pre `assets2k/` a generátory v `tools/`.

## Výtvarné a technické pravidlá
- **Štýl:** jednotná stredomorská ručne maľovaná 2K grafika v štýle B1 (teplé slnečné odtiene, jemné maliarske prechody).
- **Zakázané:** ploché vektorové tvary, hrubé čierne/biele obrysy, zvyškové sivé alebo biele halo po vyrezaní pozadia.
- **Okraje a dotyky:** sprity a parcely nesmú byť odrezané na okraji dlaždice (`tests/orezy.py` kontroluje `border = 0/0/0/0`).
- **Synchronizácia do hry:**
  - pri zmene `assets2k/parcels/` obnov 1-bit masku `hits` a `parcelRevisions` v `katalog.js`,
  - pri zmene atlasu (`*.webp` + `*.json`) zvýš `?v=` priamo v loaderi `hra/js/zive-mesto.js` (a ak sa zmenil aj JS súbor, tak aj v `hra/index.html`) **a** zvýš `CACHE_NAME` v `sw.js`.
- **Pamäť:** po dekompresii musí celkové Z08 sledované RGBA zostať `< 95,0 MiB`.

## Recepty pre Nano Banana 3 (`gemini-nano-banana-3`, `v1beta`)
Vyžaduje `google-genai >= 3.8.0`, klienta `genai.Client(http_options={"api_version": "v1beta", "timeout": 300_000})`, `thinking_level` iba `"minimal"`, `"medium"` alebo `"high"` (nikdy `"low"`) a **bez** `max_output_tokens`:

- **Natívna alfa priehľadnosť (čisté výrezy spritov):**
  ```python
  response_format={"type": "image", "background": "transparent", "mime_type": "image/png", "aspect_ratio": "1:1", "image_size": "2K"}
  ```
  Po vygenerovaní vyčisti riedke prázdne pixely (`alpha < 16`) a over okraje.

- **Presné lokálne opravy cez hard masky (nepoškodí zvyšok maľby):**
  Prilož pôvodný obrázok s anotáciou `{"type": "image_metadata", "reference_type": "base_image"}` a bezstratovú PNG masku rovnakých rozmerov s anotáciou `{"type": "image_metadata", "reference_type": "mask"}` (biela `> 127` sa upraví, čierna zostáva pixelovo zachovaná).

- **Priamy upscale na 2K / 4K:**
  ```python
  generation_config={"image_config": {"task": "upscale"}},
  response_format={"type": "image", "image_size": "2K", "mime_type": "image/png"},
  ```
  Posielaj iba vstupný obrázok bez textového promptu a vynechaj `aspect_ratio`.

- **Rozklad scény na vrstvy (pozadie + popredie):**
  Nechaj `background="auto"`, nastav `mime_type="image/png"`, `thinking_level="high"`, zachovaj pôvodný `aspect_ratio` a v prompte výslovne zakáž orezávanie alebo opätovné centrovanie vrstiev.

## Kontrola pred odovzdaním
1. Vizuálne skontroluj PNG cez `view_file` (1 : 1 na svetlom aj tmavom podklade).
2. Voliteľne spusti automatický skener chýb:
   `python3 tools/qa/vizualna-kontrola.py <sprite.png> --profil sprite`
3. Prehliadačové overenie deleguj na **`mesto-qa-gate`**: zmeny v `assets2k/` a `katalog.js` v matici `skontroluj-balik.py` automaticky vypíšu `tests/orezy.py` (pri `assets2k/parcels/`) a sekvenčný `BROWSERS=chromium` → `BROWSERS=webkit` beh `tests/ostrov-2k.py`; pri úprave konkrétneho atlasu áut/obyvateľov/zvieratiek doplň aj príslušný test (`z03-auta.py`, `z01-chodci.py`, `z02-zvieratka.py`).
