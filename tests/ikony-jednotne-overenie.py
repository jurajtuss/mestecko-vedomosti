"""Verification of unified painted B1 icons & Treble Clef Music School symbol.

Built on tests/_pomocnik.py:
  python3 tests/ikony-jednotne-overenie.py chromium --preview <path.png>
  python3 tests/ikony-jednotne-overenie.py webkit

Checks:
1. Bottom tabs ('Stavať', 'Minihry') use painted B1 .fw-picture (dok_stavba.webp, dok_minihry.webp), >=44px, 0 overflow.
2. All 12 .mini-tile items (GAR, TR, STD, F1-F4, pristav, hudba, atelier, kronika, veda) use painted B1
   assets2k/ikony/obchod/*.webp (0 .mini-pic-svg, 0 HTTP 404, 0 overflow on 390x844 and 844x390).
3. 'Môj pokrok' renders all 6 shortcut cards (and 5 cards without lab) with exact 39x26 B1 medallions
   (no 39x39 flex stretch, 0 overflow on 390x844 and 320x568). Saved crest SVG stays intact on Ateliér.
4. Music School header shows painted B1 Treble Clef (.hudba-zvon-svg.fw-pic-hudba, 45x30) and Town Music
   uses 🎼 instead of 🔔; Chronicle timeline milestone '04' uses 🎼; Chronicle Knowledge tab teacher card uses ucitel.webp.
5. All 7 new WebP assets return HTTP 200.
"""
from __future__ import annotations

import io
import os
from pathlib import Path
import runpy
import sys
import time

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _pomocnik as pm  # noqa: E402

o2k = runpy.run_path(str(pm.ROOT / "tests/ostrov-2k.py"))
CACHE_VER = "ikony-jednotne-20270101-1"

NEW_WEBP_KEYS = (
    "assets2k/ikony/obchod/hudba.webp",
    "assets2k/ikony/obchod/atelier.webp",
    "assets2k/ikony/obchod/kronika.webp",
    "assets2k/ikony/obchod/veda.webp",
    "assets2k/ikony/obchod/sviatky.webp",
    "assets2k/ikony/obchod/ucitel.webp",
    "assets2k/ikony/dok/dok_minihry.webp",
)


def make_full_save(with_lab: bool = True, with_crest: bool = False):
    sv = o2k["make_save"]("full71", [], False)
    sv["nastavenia"].update(jazyk="sk", jazykRozhrania="sk", zvolenyJazyk=True, vek=10, rocnik=4)
    p = sv["priebeh"]
    # Keep GAR upgradable so both bottom tabs ('Stavať' + 'Minihry') show alongside all 12 games.
    p["vystavba"]["steps"]["auto"] = 1
    p["vystavba"]["levels"]["GAR"] = 1
    p["hudba"] = {
        "v": 2,
        "level": 2,
        "useTown": False,
        "activeId": "s1",
        "songs": [
            {"id": "s1", "steps": [0, 2, 4, 2, 0, -1, 2, 4], "bpm": 108, "instrument": "bell", "scale": "pentatonic", "rhythm": "none", "chords": ["none"]},
        ],
        "guidedDone": ["vesela"],
        "guidedCount": 3,
        "challengesDone": 1,
    }
    p["kronika"] = {
        "milniky": [{"k": "04", "d": "2026-07-10"}],
        "pokorene": [],
        "karty": [
            {"id": "c1", "s": "mat", "q": "2 + 2 = ?", "a": "4", "w": "Dve a dve sú štyri.", "l": "sk", "d": "2026-07-10"},
            {"id": "c2", "s": "mat", "q": "3 + 3 = ?", "a": "6", "w": "Tri a tri sú šesť.", "l": "sk", "d": "2026-07-10"},
            {"id": "c3", "s": "mat", "q": "4 + 4 = ?", "a": "8", "w": "Štyri a štyri sú osem.", "l": "sk", "d": "2026-07-10"},
        ],
    }
    if not with_lab:
        built = ["06", "01", "02", "03", "04", "05"]
        p["postaveneDomy"] = built
        p["vystavba"]["steps"]["domy"] = 5
        p["vystavba"]["levels"].pop("09", None)
    if with_crest:
        p["atelier"] = {"crestSaved": True}
    return sv


def make_icon_strip() -> Image.Image:
    root = pm.ROOT
    items = [
        ("GAR (ref)", root / "assets2k/ikony/obchod/GAR.webp"),
        ("F1 (ref)", root / "assets2k/ikony/obchod/F1.webp"),
        ("hudba", root / "assets2k/ikony/obchod/hudba.webp"),
        ("atelier", root / "assets2k/ikony/obchod/atelier.webp"),
        ("kronika", root / "assets2k/ikony/obchod/kronika.webp"),
        ("veda", root / "assets2k/ikony/obchod/veda.webp"),
        ("sviatky", root / "assets2k/ikony/obchod/sviatky.webp"),
        ("ucitel", root / "assets2k/ikony/obchod/ucitel.webp"),
        ("dok_minihry", root / "assets2k/ikony/dok/dok_minihry.webp"),
    ]
    cw, ch, cols = 132, 118, 3
    rows = (len(items) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * cw + 16, rows * ch + 16), (247, 241, 226))
    draw = ImageDraw.Draw(canvas)
    for i, (lbl, path) in enumerate(items):
        r, c = divmod(i, cols)
        x0, y0 = 8 + c * cw, 8 + r * ch
        im = Image.open(path).convert("RGBA").resize((120, 80), Image.Resampling.LANCZOS)
        canvas.paste(im.convert("RGB"), (x0 + 6, y0 + 8), im.split()[3])
        draw.text((x0 + 8, y0 + 93), lbl, fill=(23, 60, 57))
    return canvas


def run_engine(browser, name: str, base: str, preview_path: str | None = None):
    errors: list[str] = []
    shots: list[tuple[str, Image.Image]] = []
    ctx, p = pm.open_scene(browser, base, {pm.KEY: make_full_save()}, size=(390, 844), dpr=2, errors=errors)
    try:
        # 1. Bottom tabs + all 12 minigame tiles
        p.wait_for_selector('[data-pata-tab="minihry"]')
        p.locator('[data-pata-tab="minihry"]').click()
        p.wait_for_timeout(150)
        tab_info = p.evaluate("""() => {
          const tabs = [...document.querySelectorAll('.pata-tab')].map(b => {
            const ic = b.querySelector('.pata-ikona.fw-picture');
            const r = b.getBoundingClientRect();
            return {
              id: b.dataset.pataTab,
              bg: ic ? getComputedStyle(ic).backgroundImage : '',
              h: Math.round(r.height),
            };
          });
          const strip = document.getElementById('island-subjects');
          const miniSvgs = strip.querySelectorAll('.mini-pic-svg').length;
          const tiles = [...strip.querySelectorAll('.mini-tile')].map(b => {
            const ic = b.querySelector('.fw-picture');
            const r = ic ? ic.getBoundingClientRect() : {width: 0, height: 0};
            return {
              game: b.dataset.game,
              bg: ic ? getComputedStyle(ic).backgroundImage : '',
              iw: Math.round(r.width),
              ih: Math.round(r.height),
              bh: Math.round(b.getBoundingClientRect().height),
            };
          });
          return {
            ov: strip.scrollWidth > strip.clientWidth + 2,
            tabs,
            miniSvgs,
            tiles,
          };
        }""")
        assert not tab_info["ov"], f"[{name}] strip overflow: {tab_info}"
        assert tab_info["miniSvgs"] == 0, f"[{name}] stale .mini-pic-svg found"
        tab_map = {t["id"]: t for t in tab_info["tabs"]}
        assert "ikony/dok/dok_stavba.webp" in tab_map["stavby"]["bg"] and tab_map["stavby"]["h"] >= 44, tab_map
        assert "ikony/dok/dok_minihry.webp" in tab_map["minihry"]["bg"] and tab_map["minihry"]["h"] >= 44, tab_map
        assert len(tab_info["tiles"]) == 12, f"[{name}] expected 12 mini-tiles, got {len(tab_info['tiles'])}"
        for t in tab_info["tiles"]:
            assert "ikony/obchod/" in t["bg"], f"[{name}] tile not painted B1: {t}"
            assert t["iw"] >= 34 and 23 <= t["ih"] <= 34 and t["bh"] >= 44, f"[{name}] tile size: {t}"
        if preview_path:
            shots.append(("1. Hlavná mapa + 12 maľovaných minihier (390×844)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))

        # Check landscape 844x390 overflow on Minihry strip
        p.set_viewport_size({"width": 844, "height": 390})
        p.wait_for_timeout(120)
        ov_land = p.evaluate("() => document.getElementById('island-subjects').scrollWidth > document.getElementById('island-subjects').clientWidth + 2")
        assert not ov_land, f"[{name}] landscape 844x390 strip overflow"
        p.set_viewport_size({"width": 390, "height": 844})
        p.wait_for_timeout(100)

        # 2. Môj pokrok 6 shortcut cards with painted B1 medallions (exact 3:2 box, no 39x39 stretch)
        p.locator('#otvor-pokrok').click()
        p.wait_for_selector('[data-pokrok-skratky="1"], [data-pokrok-rozbal="1"]')
        if p.locator('[data-pokrok-rozbal="1"]:not([open]) > summary').count():
            p.locator('[data-pokrok-rozbal="1"] > summary').click()
        p.wait_for_selector('[data-pokrok-skratky="1"]')
        p.wait_for_timeout(180)
        pk_info = p.evaluate("""() => {
          const grid = document.querySelector('[data-pokrok-skratky="1"]');
          const cards = [...grid.querySelectorAll('.pokrok-kronika-karta')].map(c => {
            const ic = c.querySelector('.pokrok-kronika-ikona.fw-picture');
            const r = ic ? ic.getBoundingClientRect() : {width: 0, height: 0};
            return {
              cls: Object.keys(c.dataset).join(','),
              bg: ic ? getComputedStyle(ic).backgroundImage : '',
              iw: Math.round(r.width),
              ih: Math.round(r.height),
            };
          });
          return {
            ov: grid.scrollWidth > grid.clientWidth + 2,
            cards,
          };
        }""")
        assert not pk_info["ov"], f"[{name}] Moj pokrok overflow: {pk_info}"
        assert len(pk_info["cards"]) == 6, f"[{name}] expected 6 shortcut cards: {pk_info}"
        for expected in ("kronika.webp", "hudba.webp", "sviatky.webp", "ucitel.webp", "atelier.webp", "veda.webp"):
            assert any(expected in c["bg"] and 36 <= c["iw"] <= 44 and 24 <= c["ih"] <= 30 for c in pk_info["cards"]), (
                f"[{name}] missing/bad-size painted card {expected}: {pk_info}"
            )
        if preview_path:
            dlg_shot = p.locator("dialog[open]").last.screenshot()
            shots.append(("2. Môj pokrok · 6 jednotných kariet", Image.open(io.BytesIO(dlg_shot)).convert("RGB")))

        # Verify narrow 320x568 viewport has zero horizontal overflow in Môj pokrok
        p.set_viewport_size({"width": 320, "height": 568})
        p.wait_for_timeout(120)
        ov_320 = p.evaluate("() => { const g = document.querySelector('[data-pokrok-skratky=\"1\"]'); return g.scrollWidth > g.clientWidth + 2; }")
        assert not ov_320, f"[{name}] 320x568 Moj pokrok overflow"
        p.set_viewport_size({"width": 390, "height": 844})
        p.locator("dialog[open] .zavri").last.click()
        p.wait_for_timeout(120)

        # 3. Music School header painted B1 Treble Clef medallion & 🎼 Town Music label (not 🔔)
        assert p.evaluate("() => MestoHudobnaSkola.open('guided')") is True
        p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
        p.wait_for_timeout(150)
        hudba_info = p.evaluate("""() => {
          const dlg = document.querySelector('dialog[data-hudba-skola="1"]');
          const ic = dlg.querySelector('.hudba-zvon-svg.fw-pic-hudba');
          const r = ic ? ic.getBoundingClientRect() : {width: 0, height: 0};
          const box = dlg.querySelector('.hudba-mesto-box');
          return {
            hasIcon: Boolean(ic),
            bg: ic ? getComputedStyle(ic).backgroundImage : '',
            ariaHidden: ic ? ic.getAttribute('aria-hidden') : '',
            iw: Math.round(r.width),
            ih: Math.round(r.height),
            hasClefEmoji: dlg.innerText.includes('🎼'),
            hasBellTown: box ? box.innerText.includes('🔔') : false,
          };
        }""")
        assert hudba_info["hasIcon"] and "ikony/obchod/hudba.webp" in hudba_info["bg"], hudba_info
        assert hudba_info["ariaHidden"] == "true" and 42 <= hudba_info["iw"] <= 48 and 28 <= hudba_info["ih"] <= 32, hudba_info
        assert hudba_info["hasClefEmoji"] and not hudba_info["hasBellTown"], hudba_info
        if preview_path:
            h_shot = p.locator('dialog[data-hudba-skola="1"]').screenshot()
            shots.append(("3. Hudobná škola · husľový kľúč", Image.open(io.BytesIO(h_shot)).convert("RGB")))
        p.locator('dialog[data-hudba-skola="1"] .zavri').click()

        # 4. Chronicle milestone '04' icon = 🎼 & Knowledge tab teacher icon = ucitel.webp
        assert p.evaluate("() => MestoKronika.open('timeline')") is True
        p.wait_for_selector('dialog[data-kronika="1"][open]')
        kr_m04 = p.evaluate("""() => {
          const el = document.querySelector('.kronika-milnik[data-milnik="04"] .kronika-milnik-ikona');
          return el ? el.textContent.trim() : '';
        }""")
        assert kr_m04 == "🎼", f"[{name}] Kronika milestone 04 expected 🎼, got {kr_m04!r}"
        p.locator('dialog[data-kronika="1"] .zavri').click()
        p.wait_for_timeout(100)

        assert p.evaluate("() => MestoKronika.open('knowledge')") is True
        p.wait_for_selector('dialog[data-kronika="1"][open] [data-kronika-rodic-kviz="1"]')
        kr_rodic = p.evaluate("""() => {
          const ic = document.querySelector('[data-kronika-rodic-kviz="1"] .pokrok-kronika-ikona.fw-picture');
          const r = ic ? ic.getBoundingClientRect() : {width: 0, height: 0};
          return { bg: ic ? getComputedStyle(ic).backgroundImage : '', iw: Math.round(r.width), ih: Math.round(r.height) };
        }""")
        assert "ikony/obchod/ucitel.webp" in kr_rodic["bg"] and 38 <= kr_rodic["iw"] <= 46 and 25 <= kr_rodic["ih"] <= 31, kr_rodic
        p.locator('dialog[data-kronika="1"] .zavri').click()
        p.wait_for_timeout(100)

        asset_checks = p.evaluate(
            """async ([keys, ver]) => {
              const out = [];
              for (const k of keys) {
                const url = `../${k}?v=${ver}`;
                const resp = await fetch(url);
                const img = new Image();
                const ok = await new Promise((res) => {
                  img.onload = () => res(img.naturalWidth > 0 && img.naturalHeight > 0);
                  img.onerror = () => res(false);
                  img.src = url;
                });
                out.push({ k, status: resp.status, ok, w: img.naturalWidth, h: img.naturalHeight });
              }
              return out;
            }""",
            [list(NEW_WEBP_KEYS), CACHE_VER],
        )
        bad_assets = [a for a in asset_checks if a["status"] != 200 or not a["ok"]]
        assert not bad_assets, f"[{name}] WebP assets failed HTTP 200/decode: {bad_assets}"
        assert not errors, f"[{name}] errors: {errors}"
        if preview_path:
            shots.append(("4. Detail nových ikoniek vs. GAR/F1", make_icon_strip()))
            pm.save_grid_preview(
                shots,
                preview_path,
                title="Jednotné B1 ikonky + husľový kľúč (emulovaný prehliadač, nie fyzický telefón)",
                cols=2,
                cell_size=(420, 560),
            )
            print(f"Saved preview PNG: {preview_path}", flush=True)
        print(f"  [{name}] Checks 1-5 PASS (tabs, 12 tiles, 6 Pokrok, Treble Clef, Kronika, 7/7 HTTP 200 + decode)", flush=True)
    finally:
        ctx.close()

    # 6. Column-flex mode (without lab) + Ateliér live crest preservation
    ctx2, p2 = pm.open_scene(browser, base, {pm.KEY: make_full_save(with_lab=False, with_crest=True)}, size=(390, 844), dpr=2, errors=errors)
    try:
        p2.wait_for_selector('#otvor-pokrok')
        p2.locator('#otvor-pokrok').click()
        p2.wait_for_selector('[data-pokrok-skratky="1"], [data-pokrok-rozbal="1"]')
        if p2.locator('[data-pokrok-rozbal="1"]:not([open]) > summary').count():
            p2.locator('[data-pokrok-rozbal="1"] > summary').click()
        p2.wait_for_selector('[data-pokrok-skratky="1"]')
        p2.wait_for_timeout(150)
        col_info = p2.evaluate("""() => {
          const grid = document.querySelector('[data-pokrok-skratky="1"]');
          const cards = [...grid.querySelectorAll('.pokrok-kronika-karta')].map(c => {
            const ic = c.querySelector('.pokrok-kronika-ikona.fw-picture');
            const r = ic ? ic.getBoundingClientRect() : null;
            return { iw: r ? Math.round(r.width) : 0, ih: r ? Math.round(r.height) : 0, hasSvgCrest: Boolean(c.querySelector('svg')) };
          });
          return { cards, hasLab: Boolean(grid.querySelector('[data-pokrok-lab="1"]')) };
        }""")
        assert not col_info["hasLab"] and len(col_info["cards"]) == 5, col_info
        for c in col_info["cards"]:
            if not c["hasSvgCrest"]:
                assert 36 <= c["iw"] <= 44 and 24 <= c["ih"] <= 30, f"[{name}] column-flex stretch bug: {c}"
        assert any(c["hasSvgCrest"] for c in col_info["cards"]), f"[{name}] Ateliér live crest SVG missing: {col_info}"
        assert not errors, f"[{name}] errors (no-lab/crest): {errors}"
        print(f"  [{name}] Check 6 PASS (no-lab column flex 39x26 + live Ateliér crest)", flush=True)
    finally:
        ctx2.close()


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    t0 = time.monotonic()
    with pm.start_server() as base:
        with sync_playwright() as pw:
            kw = {"executable_path": os.environ["CHROMIUM_PATH"]} if engine == "chromium" and os.getenv("CHROMIUM_PATH") else {}
            browser = getattr(pw, engine).launch(**kw)
            print(f"=== ikony-jednotne-overenie ({engine} {browser.version}) ===", flush=True)
            try:
                run_engine(browser, engine, base, preview)
            finally:
                browser.close()
    print(f"ikony-jednotne-overenie ({engine}): PASS ({time.monotonic() - t0:.1f}s, errors=0)", flush=True)


if __name__ == "__main__":
    main()
