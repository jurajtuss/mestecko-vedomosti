"""Focused Playwright verification for Balík 1 (audit P1/P2 fixes & child UX).

Built on tests/_pomocnik.py:
  python3 tests/audit-p1-ux-balik1-overenie.py chromium --preview <path.png>
  python3 tests/audit-p1-ux-balik1-overenie.py webkit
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


def make_save(houses=None, *, lab_done=False, babka_note=False, kapitan_done=False, baker_done=False, baker_sign=False, festival_day="2026-11-08", coins=2000):
    sv = o2k["make_save"]("full71", [], False)
    sv["nastavenia"].update(jazyk="sk", jazykRozhrania="sk", zvolenyJazyk=True, vek=10, rocnik=4)
    p = sv["priebeh"]
    p["mince"] = coins
    if houses is not None:
        p["postaveneDomy"] = list(houses)
        p["vystavba"]["steps"]["domy"] = max(0, len([h for h in houses if h != "06"]))
        if "09" not in houses:
            p["vystavba"]["levels"].pop("09", None)
    else:
        p["vystavba"]["steps"]["auto"] = 1
        p["vystavba"]["levels"]["GAR"] = 1
    p["dom06"] = {"level": 3, "activated": True, "pets": ["psik"], "bought": {}, "paint": {}}
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "kuchyna-02"]
    p["kronika"] = {
        "milniky": [{"k": "04", "d": festival_day}],
        "pokorene": [],
        "karty": [
            {"id": "c1", "s": "mat", "q": "2 + 2 = ?", "a": "4", "w": "Dve a dve sú štyri.", "l": "sk", "d": festival_day},
            {"id": "c2", "s": "mat", "q": "3 + 3 = ?", "a": "6", "w": "Tri a tri sú šesť.", "l": "sk", "d": festival_day},
            {"id": "c3", "s": "mat", "q": "4 + 4 = ?", "a": "8", "w": "Štyri a štyri sú osem.", "l": "sk", "d": festival_day},
        ],
    }
    p["ulohyObyvatelov"] = {"datum": festival_day, "hotove": {}, "postup": {}}
    if babka_note:
        p["ulohyObyvatelov"]["hotove"]["babka"] = 1
        p["ulohyObyvatelov"]["babka"] = True
        p["lab"] = {"v": 1, "g": "lavender|oil_water", "d": 3, "s": 2, "m": 1}
    elif lab_done:
        p["lab"] = {"v": 1, "d": 7, "s": 3, "m": 1}
    if kapitan_done:
        p["ulohyObyvatelov"]["hotove"]["kapitan"] = 1
        p["ulohyObyvatelov"]["kapitan"] = True
    if baker_done:
        p["ulohyObyvatelov"]["hotove"]["pekar"] = 1
        p["ulohyObyvatelov"]["pekar"] = True
    if baker_sign:
        p["atelier"] = {"v": 1, "b": "shield|gold|coral|bread"}
    return sv


def run_engine(browser, name: str, base: str, preview_path: str | None = None):
    errors: list[str] = []
    shots: list[tuple[str, Image.Image]] = []

    # --- Scene A: Full town + Babka + Captain + Baker (390x844, 320x568, 844x390) ---
    sv_a = make_save(lab_done=True, babka_note=True, kapitan_done=True, baker_done=True, baker_sign=True)
    ctx, p = pm.open_scene(browser, base, {pm.KEY: sv_a}, size=(390, 844), dpr=2, fixed_time="2026-11-08T10:00:00Z", errors=errors)
    try:
        # 1. Minihry hudba tile title/aria-label must NOT be 'undefined'; verify 320x568 and 844x390
        p.locator('[data-pata-tab="minihry"]').click()
        p.wait_for_selector('.mini-tile[data-game="hudba"]')
        hudba_meta = p.evaluate("""() => {
          const b = document.querySelector('.mini-tile[data-game="hudba"]');
          return { title: b.title, aria: b.getAttribute('aria-label') };
        }""")
        assert hudba_meta["title"] and hudba_meta["title"] != "undefined", hudba_meta
        assert hudba_meta["aria"] and hudba_meta["aria"] != "undefined", hudba_meta

        p.set_viewport_size({"width": 320, "height": 568})
        p.wait_for_timeout(100)
        ov_320 = p.evaluate("() => document.getElementById('island-subjects').scrollWidth > document.getElementById('island-subjects').clientWidth + 2")
        assert not ov_320, f"[{name}] 320x568 bottom strip overflow"
        p.set_viewport_size({"width": 844, "height": 390})
        p.wait_for_timeout(100)
        ov_844 = p.evaluate("() => document.getElementById('island-subjects').scrollWidth > document.getElementById('island-subjects').clientWidth + 2")
        assert not ov_844, f"[{name}] 844x390 bottom strip overflow"
        p.set_viewport_size({"width": 390, "height": 844})
        p.wait_for_timeout(80)

        # 2. Môj pokrok: all 6 shortcut buttons have emerald CTA background & Ateliér says 0/3 when no gallery saved
        p.locator("#otvor-pokrok").click()
        p.wait_for_selector('[data-pokrok-skratky="1"]')
        p.wait_for_timeout(120)
        pk = p.evaluate("""() => {
          const grid = document.querySelector('[data-pokrok-skratky="1"]');
          const btns = [...grid.querySelectorAll('button')].map(b => ({
            cls: b.className,
            bg: getComputedStyle(b).backgroundImage,
            bgc: getComputedStyle(b).backgroundColor,
          }));
          const atText = grid.querySelector('[data-pokrok-atelier="1"]')?.innerText || '';
          return { btns, atText };
        }""")
        assert len(pk["btns"]) == 6, pk
        assert "0/3" in pk["atText"], f"[{name}] expected Obrazy: 0/3, got: {pk['atText']}"
        # Every CTA button shares the same emerald background
        ref_bg = pk["btns"][0]["bg"]
        for b in pk["btns"]:
            assert b["bg"] == ref_bg or b["bgc"] == pk["btns"][0]["bgc"], f"[{name}] button CTA mismatch: {b}"
        if preview_path:
            shots.append(("1. Môj pokrok · 6 zelených tlačidiel + Obrazy 0/3", Image.open(io.BytesIO(p.locator("dialog[open]").last.screenshot())).convert("RGB")))
        p.locator("dialog[open] .zavri").last.click()
        p.wait_for_timeout(100)

        # 3. Module headers use painted B1 .modul-hlava-ikona (Ateliér, Kronika, Laboratórium, Vyskúšaj rodiča)
        for js_open, sel in (
            ("MestoAtelier.open('baker')", 'dialog[data-atelier="1"][open]'),
            ("MestoKronika.open('timeline')", 'dialog[data-kronika="1"][open]'),
            ("MestoVyskusajRodica.open()", 'dialog.skuska-rodica[open]'),
        ):
            assert p.evaluate(f"() => {js_open}") is True, f"[{name}] failed to open {js_open}"
            p.wait_for_selector(sel)
            has_med = p.evaluate(f"() => Boolean(document.querySelector('{sel} .fw-picture.modul-hlava-ikona'))")
            assert has_med, f"[{name}] missing .modul-hlava-ikona in {sel}"
            p.locator(f"{sel} .zavri").click()
            p.wait_for_timeout(80)

        # 4. Laboratórium: Book progress bar (.pokrok-pas) has height > 0; Captain defaults to venus, Moon stepper works
        assert p.evaluate("() => MestoLaboratorium.open('book')") is True
        p.wait_for_selector('dialog[data-lab="1"][open] .pokrok-pas')
        bar_h = p.evaluate("() => document.querySelector('dialog[data-lab=\"1\"] .pokrok-pas').getBoundingClientRect().height")
        assert bar_h >= 6, f"[{name}] Book progress bar hidden: height={bar_h}"
        if preview_path:
            shots.append(("2. Laboratórium · B1 hlavička + lišta objavov", Image.open(io.BytesIO(p.locator('dialog[data-lab="1"]').screenshot())).convert("RGB")))
        p.locator('dialog[data-lab="1"] .zavri').click()
        p.wait_for_timeout(200)

        assert p.evaluate("() => MestoLaboratorium.open('observatory', 'moon', 'kapitan')") is True
        p.wait_for_selector('[data-kapitan-summary]')
        p.wait_for_timeout(200)
        sum_before = p.locator("[data-kapitan-summary]").get_attribute("data-kapitan-summary")
        assert sum_before == "4:venus", f"[{name}] Captain must default to 4:venus, got {sum_before}"
        p.locator("[data-kapitan-moon-next]").scroll_into_view_if_needed()
        p.locator("[data-kapitan-moon-next]").click()
        p.wait_for_timeout(120)
        p.locator('[data-kapitan-planet="mars"]').click()
        p.wait_for_timeout(120)
        sum_after = p.locator("[data-kapitan-summary]").get_attribute("data-kapitan-summary")
        assert sum_after == "5:mars", f"[{name}] Captain Moon/Planet stepper failed: {sum_after}"
        if preview_path:
            shots.append(("3. Kapitán · Mesiac + planéta priamo v karte", Image.open(io.BytesIO(p.locator('dialog[data-lab="1"]').screenshot())).convert("RGB")))
        p.locator('dialog[data-lab="1"] .zavri').click()
        p.wait_for_timeout(80)

        # 5. Dom 06 Cookbook: 2nd pill shows 🌿 when Babka note is saved; Globe has no duplicated UK text
        assert p.evaluate("() => MestoDomInterakcie.openItem('kuchyna-02')") is True
        p.wait_for_selector('[data-recept="1"]')
        pill2 = p.locator('[data-recept="1"]').inner_text()
        assert "🌿" in pill2, f"[{name}] expected 🌿 on 2nd recipe pill, got {pill2!r}"
        p.locator("dialog[open] .zavri").last.click()
        p.wait_for_timeout(80)

        assert p.evaluate("() => MestoDomInterakcie.openItem('obyvacka-05')") is True
        p.wait_for_selector('[data-globus-krajina="en"]')
        p.locator('[data-globus-krajina="en"]').click()
        p.wait_for_timeout(80)
        globe_txt = p.locator("dialog[open]").last.inner_text()
        assert "(🇬🇧 Spojené kráľovstvo)" not in globe_txt, f"[{name}] duplicate UK origin in Globe: {globe_txt}"
        p.locator("dialog[open] .zavri").last.click()
        p.wait_for_timeout(80)

        # 6. Pet dialog opens cleanly with strict writes & shared MestoZapis.errorMessage available
        err_msg = p.evaluate("() => MestoZapis.errorMessage('profile_mismatch', 'sk')")
        assert err_msg and "inej karte" in err_msg, f"[{name}] missing MestoZapis.errorMessage: {err_msg!r}"
        assert p.evaluate("() => MestoDomInterakcie.openPet('psik')") is True
        p.wait_for_selector('[data-walk-toggle="psik"]')
        p.locator('[data-walk-toggle="psik"]').click()
        p.wait_for_timeout(120)
        p.locator("dialog[open] .zavri").last.click()
        p.wait_for_timeout(80)

        assert not errors, f"[{name}] errors in Scene A: {errors}"
    finally:
        ctx.close()

    # --- Scene B: Early town (only house 06, NO house 01 or 09) ---
    sv_b = make_save(houses=["06"], baker_done=True, baker_sign=True, babka_note=False, kapitan_done=True, coins=500)
    sv_b["priebeh"]["ulohyObyvatelov"]["hotove"]["babka"] = 1
    sv_b["priebeh"]["ulohyObyvatelov"]["babka"] = True
    ctx_b, pb = pm.open_scene(browser, base, {pm.KEY: sv_b}, size=(390, 844), dpr=2, fixed_time="2026-11-08T10:00:00Z", errors=errors)
    try:
        # Ateliér must NOT show Kronika button before house 01 exists
        assert pb.evaluate("() => MestoAtelier.open('baker')") is True
        pb.wait_for_selector('dialog[data-atelier="1"][open]')
        assert pb.locator("[data-atelier-baker-kronika]").count() == 0, f"[{name}] dead Kronika button before house 01"
        pb.locator('dialog[data-atelier="1"] .zavri').click()
        pb.wait_for_timeout(80)

        # Obchod -> Auto shows 30-houses street hint (0/30)
        pb.locator("#otvor-obchod").click()
        pb.wait_for_selector('[data-shop-category="cars"]')
        pb.locator('[data-shop-category="cars"]').click()
        pb.wait_for_selector("[data-cars-streets-hint]")
        hint = pb.locator("[data-cars-streets-hint]").inner_text()
        assert "1/30" in hint, f"[{name}] expected 1/30 street-cars hint, got {hint!r}"
        if preview_path:
            shots.append(("4. Obchod · vysvetlenie áut v uliciach (1/30)", Image.open(io.BytesIO(pb.locator("#mesto-dialog").screenshot())).convert("RGB")))
        pb.locator("#extra-close").click()
        pb.wait_for_timeout(80)

        # Dom 06 Cookbook shows Babka Lab teaser on 2nd recipe before house 09 exists
        assert pb.evaluate("() => MestoDomInterakcie.openItem('kuchyna-02')") is True
        pb.wait_for_selector('[data-recept="1"]')
        pb.locator('[data-recept="1"]').click()
        pb.wait_for_selector("[data-babka-lab-teaser]")
        pb.locator("dialog[open] .zavri").last.click()
        pb.wait_for_timeout(80)

        assert not errors, f"[{name}] errors in Scene B: {errors}"
    finally:
        ctx_b.close()

    # --- Scene C: Cookbook baker shortcut with baker NOT yet completed ---
    sv_c = make_save(houses=["06", "01", "02", "03"], baker_done=False, coins=500)
    sv_c["priebeh"]["ulohyObyvatelov"] = {}
    ctx_c, pc = pm.open_scene(browser, base, {pm.KEY: sv_c}, size=(390, 844), dpr=2, fixed_time="2026-11-08T10:00:00Z", errors=errors)
    try:
        assert pc.evaluate("() => MestoDomInterakcie.openItem('kuchyna-02')") is True
        pc.wait_for_selector("dialog[open]")
        has_baker_btn = pc.evaluate("() => document.querySelector('dialog[open]').innerText.includes('Pomôcť pekárovi')")
        assert has_baker_btn, f"[{name}] Cookbook 'Pomôcť pekárovi' button missing when baker is available!"
        pc.locator("dialog[open] .zavri").last.click()
        assert not errors, f"[{name}] errors in Scene C: {errors}"
    finally:
        ctx_c.close()

    # --- Scene D: Cross-tab profile switch in Preteky shows profile-changed notice (no clear button) ---
    p1 = make_save(coins=2000)
    p2 = make_save(coins=1500)
    p1["priebeh"]["vystavba"]["steps"]["draha"] = 10
    p1["priebeh"]["vystavba"]["levels"]["TR"] = 2
    p2["priebeh"]["vystavba"]["steps"]["draha"] = 10
    p2["priebeh"]["vystavba"]["levels"]["TR"] = 2
    idx = pm.make_profile_index("prof_mia", p1, "prof_leo", p2)
    ctx_d, pd = pm.open_scene(
        browser,
        base,
        {"mestecko-vedomosti-profily": idx, pm.KEY: p1, "mestecko-vedomosti-profil-prof_mia": p1, "mestecko-vedomosti-profil-prof_leo": p2},
        session_profile="prof_mia",
        size=(390, 844),
        errors=errors,
    )
    try:
        pd.goto(f"{base}/preteky/index.html?v=audit-p1-ux-20270101-1", wait_until="domcontentloaded")
        pd.wait_for_timeout(400)
        # Switch active profile in another tab (storage event)
        pd.evaluate("""() => {
          const idx = JSON.parse(localStorage.getItem('mestecko-vedomosti-profily'));
          idx.aktivnyId = 'prof_leo';
          localStorage.setItem('mestecko-vedomosti-profily', JSON.stringify(idx));
          window.dispatchEvent(new StorageEvent('storage', { key: 'mestecko-vedomosti-profily', newValue: JSON.stringify(idx) }));
        }""")
        pd.wait_for_timeout(200)
        race_state = pd.evaluate("""() => ({
          reason: document.body.dataset.k5Reason || '',
          copy: document.getElementById('notice-copy')?.textContent || '',
          clearHidden: document.getElementById('clear')?.hidden,
        })""")
        assert race_state["reason"] == "profile-changed", race_state
        assert "inej karte" in race_state["copy"] and race_state["clearHidden"] is True, race_state
        assert not errors, f"[{name}] errors in Scene D: {errors}"
    finally:
        ctx_d.close()

    if preview_path and shots:
        pm.save_grid_preview(
            shots,
            preview_path,
            title="Balík 1 · Opravy P1/P2 + detské UX (emulovaný prehliadač, nie fyzický telefón)",
            cols=2,
            cell_size=(420, 560),
        )
        print(f"Saved preview PNG: {preview_path}", flush=True)
    print(f"  [{name}] All Scenes A-D PASS (errors=0)", flush=True)


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    t0 = time.monotonic()
    with pm.start_server() as base:
        with sync_playwright() as pw:
            kw = {"executable_path": os.environ["CHROMIUM_PATH"]} if engine == "chromium" and os.getenv("CHROMIUM_PATH") else {}
            browser = getattr(pw, engine).launch(**kw)
            print(f"=== audit-p1-ux-balik1-overenie ({engine} {browser.version}) ===", flush=True)
            try:
                run_engine(browser, engine, base, preview)
            finally:
                browser.close()
    print(f"audit-p1-ux-balik1-overenie ({engine}): PASS ({time.monotonic() - t0:.1f}s, errors=0)", flush=True)


if __name__ == "__main__":
    main()
