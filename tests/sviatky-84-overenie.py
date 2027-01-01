"""Focused Playwright verification for 84 balanced collision-free world holidays (12/country, D+1 visibility, Globe summaries, MestoSviatkyTexty).

Built on tests/_pomocnik.py:
  python3 tests/sviatky-84-overenie.py chromium --preview <path.png>
  python3 tests/sviatky-84-overenie.py webkit
"""
from __future__ import annotations

import io
import os
from pathlib import Path
import runpy
import sys
import time

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _pomocnik as pm  # noqa: E402

o2k = runpy.run_path(str(pm.ROOT / "tests/ostrov-2k.py"))


def make_save(lang="sk"):
    sv = o2k["make_save"]("full71", [], False)
    sv["nastavenia"].update(jazyk=lang, jazykRozhrania=lang, zvolenyJazyk=True, vek=10, rocnik=4)
    p = sv["priebeh"]
    p["mince"] = 1200
    p["dom06"] = {"level": 3, "activated": True, "pets": ["psik"], "bought": {}, "paint": {}}
    p["veci"] = ["obyvacka-05"]
    p["kronika"] = {"milniky": [{"k": "04", "d": "2026-11-08"}], "pokorene": [], "karty": []}
    return sv


def run_engine(browser, name: str, base: str, preview_path: str | None = None):
    errors: list[str] = []
    shots: list[tuple[str, Image.Image]] = []

    ctx, p = pm.open_scene(
        browser,
        base,
        {pm.KEY: make_save("sk")},
        size=(390, 844),
        dpr=2,
        fixed_time="2026-11-09T10:00:00Z",
        errors=errors,
    )
    try:
        # Verify MestoSviatkyTexty loaded before MestoSviatky and count matches 2026 schedule dynamically
        meta = p.evaluate("""() => ({
            hasTexty: typeof MestoSviatkyTexty !== 'undefined',
            catalogLen: MestoSviatky.HOLIDAYS.length,
            yearLen: MestoSviatky.allForYear(2026).length,
            enLen: MestoSviatky.forCountry('en', 2026).length,
        })""")
        assert meta["hasTexty"] is True, f"[{name}] MestoSviatkyTexty missing"
        assert meta["catalogLen"] == 84, f"[{name}] expected 84 catalog holidays, got {meta['catalogLen']}"
        expected_2026 = meta["yearLen"]
        assert 61 <= expected_2026 <= 70, f"[{name}] unexpected 2026 scheduled count: {expected_2026}"

        # 1. Môj pokrok shows active beach festival D+1 ('Na pláži: 🇮🇳 Diwali')
        p.locator("#otvor-pokrok").click()
        p.wait_for_selector('[data-pokrok-sviatky="1"]')
        pk_text = p.locator('[data-pokrok-sviatky="1"]').inner_text()
        assert "Na pláži:" in pk_text and "Diwali" in pk_text, f"[{name}] expected D+1 Na pláži in Môj pokrok: {pk_text!r}"
        if preview_path:
            shots.append(("1. Môj pokrok · D+1 na pláži (Diwali)", Image.open(io.BytesIO(p.locator("dialog[open]").last.screenshot())).convert("RGB")))
        p.locator("dialog[open] .zavri").last.click()
        p.wait_for_timeout(150)

        # 2. Kronika -> Sviatky sveta shows D+1 active spotlight + tab count == expanded count
        assert p.evaluate("() => MestoKronika.open('holidays')") is True
        p.wait_for_selector('dialog[data-kronika="1"][open] [data-sviatok-aktivny="1"]')
        spot_txt = p.locator('[data-sviatok-aktivny="1"]').inner_text()
        assert "Slávnosť ešte trvá na pláži!" in spot_txt and "Diwali" in spot_txt, f"[{name}] D+1 spotlight mismatch: {spot_txt!r}"
        tab_txt = p.locator('[data-kronika-tab="holidays"]').inner_text()
        assert str(expected_2026) in tab_txt.split(), f"[{name}] expected {expected_2026} on tab badge in 2026, got {tab_txt!r}"
        ov_kr = p.evaluate("() => { const d = document.querySelector('dialog[data-kronika=\"1\"][open]'); return d.scrollWidth > d.clientWidth + 2; }")
        assert not ov_kr, f"[{name}] Kronika 390x844 horizontal overflow"
        p.locator('[data-sviatky-vsetky="1"] summary').click()
        p.wait_for_timeout(120)
        total_cards = p.locator('[data-sviatky-vsetky="1"] .sviatok-karta').count()
        assert total_cards == expected_2026, f"[{name}] expected {expected_2026} expanded cards in 2026, got {total_cards}"
        if preview_path:
            shots.append((f"2. Kronika · {expected_2026} sviatkov (D+1 odznak)", Image.open(io.BytesIO(p.locator('dialog[data-kronika="1"]').screenshot())).convert("RGB")))

        # Check all 7 country filters return strictly balanced 9..10 cards (max - min <= 1) in 2026
        counts = []
        for cc in ("sk", "en", "de", "ru", "zh-Hans", "ja", "hi"):
            p.locator(f'[data-sviatky-krajina="{cc}"]').click()
            p.wait_for_timeout(60)
            cnt = p.locator('.kronika-karty .sviatok-karta').count()
            assert cnt in (9, 10), f"[{name}] country {cc} expected 9..10 in 2026, got {cnt}"
            counts.append(cnt)
        assert max(counts) - min(counts) <= 1, f"[{name}] unbalanced 2026 counts: {counts}"

        p.locator('[data-sviatky-krajina="en"]').click()
        p.wait_for_timeout(100)
        en_txt = p.locator('.kronika-karty').inner_text()
        assert "Kanada" in en_txt and "🇨🇦" in en_txt, f"[{name}] Canada Day missing under EN filter: {en_txt!r}"
        assert "Írsko" in en_txt and "🇮🇪" in en_txt and "Patrika" in en_txt, f"[{name}] St. Patrick's Day missing under EN filter: {en_txt!r}"
        if preview_path:
            shots.append((f"3. Kronika · Filter EN ({meta['enLen']} sviatkov, CA/IE)", Image.open(io.BytesIO(p.locator('dialog[data-kronika="1"]').screenshot())).convert("RGB")))
        p.locator('dialog[data-kronika="1"] .zavri').click()
        p.wait_for_timeout(150)

        # 3. Globe (obyvacka-05) shows 1-sentence descriptions cleanly at 390x844 and 844x390
        assert p.evaluate("() => MestoDomInterakcie.openItem('obyvacka-05')") is True
        p.wait_for_selector('[data-globus-krajina="en"]')
        p.locator('[data-globus-krajina="en"]').click()
        p.wait_for_timeout(120)
        desc_count = p.locator('.sviatok-globus-popis').count()
        assert desc_count == meta["enLen"], f"[{name}] expected {meta['enLen']} Globe summaries for EN in 2026, got {desc_count}"
        gl_txt = p.locator("dialog[open]").last.inner_text()
        assert "🇨🇦" in gl_txt and "🇮🇪" in gl_txt, f"[{name}] expected 🇨🇦 and 🇮🇪 flags in Globe EN view"
        ov_390 = p.evaluate("() => { const ds = document.querySelectorAll('dialog[open]'); const d = ds[ds.length - 1]; return d.scrollWidth > d.clientWidth + 2; }")
        assert not ov_390, f"[{name}] Globe 390x844 horizontal overflow"
        if preview_path:
            shots.append((f"4. Glóbus · EN ({meta['enLen']} popisov, CA/IE)", Image.open(io.BytesIO(p.locator("dialog[open]").last.screenshot())).convert("RGB")))
        p.set_viewport_size({"width": 844, "height": 390})
        p.wait_for_timeout(100)
        ov_844 = p.evaluate("() => { const ds = document.querySelectorAll('dialog[open]'); const d = ds[ds.length - 1]; return d.scrollWidth > d.clientWidth + 2; }")
        assert not ov_844, f"[{name}] Globe 844x390 horizontal overflow"
        p.locator("dialog[open] .zavri").last.click()
        p.wait_for_timeout(100)

        assert not errors, f"[{name}] errors in Scene A: {errors}"
    finally:
        ctx.close()

    if preview_path and shots:
        pm.save_grid_preview(
            shots,
            preview_path,
            title="84 vyvážených svetových sviatkov · 12/krajinu ±1 (emulovaný prehliadač, nie fyzický telefón)",
            cols=2,
            cell_size=(420, 560),
        )
        print(f"Saved preview PNG: {preview_path}", flush=True)
    print(f"  [{name}] Scene A PASS (84 catalog, {expected_2026}/2026, ±1 balanced {counts}, 🇨🇦/🇮🇪, Globe summaries, errors=0)", flush=True)


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    t0 = time.monotonic()
    with pm.start_server() as base:
        with sync_playwright() as pw:
            kw = {"executable_path": os.environ["CHROMIUM_PATH"]} if engine == "chromium" and os.getenv("CHROMIUM_PATH") else {}
            browser = getattr(pw, engine).launch(**kw)
            print(f"=== sviatky-84-overenie ({engine} {browser.version}) ===", flush=True)
            try:
                run_engine(browser, engine, base, preview)
            finally:
                browser.close()
    print(f"sviatky-84-overenie ({engine}): PASS ({time.monotonic() - t0:.1f}s, errors=0)", flush=True)


if __name__ == "__main__":
    main()
