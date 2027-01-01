"""Targeted Playwright regression + preview test for Balík B (audit 8847479).

Covers P1-8 (parallel circuit SVG), P1-9 (12-14y density table values),
P2-1 (all 12 Discovery Book links select exact hypothesis),
P2-2 (interactive circuit SVG, step pill progression, accurate guidance text),
P2-5 (Atelier L1->L2 unlock message without undefined),
and P2-6 (distinct stripe_v vs diag flag canvas renders).

Usage:
  python3 tests/audit-8847479-balik-b-overenie.py chromium --preview <out.png>
  python3 tests/audit-8847479-balik-b-overenie.py webkit
"""
from __future__ import annotations

import io
import runpy
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _pomocnik import KEY, ROOT, open_scene, save_grid_preview, start_server

d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))


def make_save(*, rocnik: int = 2, with_lab: bool = True) -> dict:
    houses = ["06", "01", "02", "03", "04", "05", "07", "08", "09"] if with_lab else ["06"]
    steps_domy = 8 if with_lab else 0
    sv = d2["make_save"]("sk", cards=[])
    sv["nastavenia"]["rocnik"] = rocnik
    sv["nastavenia"]["vek"] = rocnik + 5
    p = sv["priebeh"]
    p["mince"] = 100
    p["postaveneDomy"] = houses
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "detska-05"]
    p["vystavba"]["steps"] = {"domy": steps_domy, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["levels"] = {"06": 1, **({"09": 1} if with_lab else {})}
    p["vystavba"]["grade"] = "upper" if rocnik >= 6 else "lower"
    p["kronika"] = {"milniky": [], "pokorene": [], "karty": []}
    p.pop("lab", None)
    return sv


def step_classes(page) -> list[str]:
    return page.evaluate(
        "() => [...document.querySelectorAll('[data-lab-steps=\"1\"] .lab-step-pill')].map(el => el.className)"
    )


def run_suite(browser, name: str, base: str, preview_path: str | None = None):
    errors: list[str] = []
    tiles: list[tuple[str, Image.Image]] = []

    # --- Scene A: Young band (rocnik=2), Lab unlocked (house 09) ---
    ctx, p = open_scene(browser, base, {KEY: make_save(rocnik=2, with_lab=True)}, errors=errors)
    assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
    p.wait_for_selector("dialog[data-lab='1'][open]")

    # P2-2: accurate guidance text + interactive circuit SVG + step pill progression
    goal = p.locator(".lab-young-goal").inner_text()
    assert "klikni na obrázok" not in goal.lower(), f"[{name}] P2-2 stale youngGoalHint: {goal}"
    assert "nižšie" in goal.lower(), f"[{name}] P2-2 youngGoalHint should mention below: {goal}"
    assert "aktivny" in step_classes(p)[0], f"[{name}] P2-2 step 1 should be active initially"

    assert p.locator("[data-lab-circuit-status]").get_attribute("data-lab-circuit-status") == "lit"
    assert p.locator(".lab-svg-obal").get_attribute("aria-pressed") == "true"
    p.locator(".lab-svg-obal").focus()
    p.keyboard.press("Enter")
    assert p.locator("[data-lab-circuit-status]").get_attribute("data-lab-circuit-status") == "off", (
        f"[{name}] P2-2 pressing Enter on circuit SVG must toggle switch"
    )
    assert p.locator(".lab-svg-obal").get_attribute("aria-pressed") == "false"
    assert p.evaluate("() => document.activeElement?.dataset?.labCircuitStage === '1'"), (
        f"[{name}] P2-2 keyboard focus lost after toggling circuit SVG"
    )
    assert "aktivny" in step_classes(p)[1], f"[{name}] P2-2 step 2 should activate after operating circuit SVG"

    # Wrong answer after trying -> step 3 active and tip says 'nižšie'
    p.locator("[data-lab-hyp-opt='cir_closed:0']").click()
    p.wait_for_selector(".lab-hyp-fb.tip")
    tip = p.locator(".lab-hyp-fb.tip").inner_text()
    assert "nižšie" in tip and "vyššie" not in tip, f"[{name}] P2-2 hypNo direction wrong: {tip}"
    assert "aktivny" in step_classes(p)[2], f"[{name}] P2-2 step 3 should activate after wrong guess + tried control"
    if preview_path:
        tiles.append(("P2-2: Krok 3 po pokuse + pokyn nižšie", Image.open(io.BytesIO(p.locator("dialog[data-lab='1']").screenshot())).convert("RGB")))

    # P1-8: parallel circuit copper ON — no short-circuit wire M88 52 H232 or M116 52 H204
    p.locator(".lab-svg-obal").click()
    assert p.locator("[data-lab-circuit-status]").get_attribute("data-lab-circuit-status") == "lit"
    p.locator("[data-lab-circuit-mode='parallel']").click()
    p.locator("[data-lab-material='copper']").click()
    svg_html = p.locator(".lab-svg-obal").inner_html()
    assert "M88 52 H232" not in svg_html and "M116 52 H204" not in svg_html, f"[{name}] P1-8 short-circuit wire still present"
    assert "M88 52 H116 M204 52 H232" in svg_html, f"[{name}] P1-8 missing split parallel leads"
    assert 'cx="116" cy="52"' in svg_html and 'cx="204" cy="52"' in svg_html, f"[{name}] P1-8 missing junction dots"
    if preview_path:
        tiles.append(("P1-8: Paralelný obvod bez skratu", Image.open(io.BytesIO(p.locator("dialog[data-lab='1']").screenshot())).convert("RGB")))

    # P2-1: all 12 locked discovery jump links select exact hypothesis ID + tab/sub-tab
    all_discs = p.evaluate("() => LabRules.DISCOVERIES.map(d => ({id: d.id, tab: d.tab, sub: d.sub}))")
    assert len(all_discs) == 12
    for d in all_discs:
        p.locator("[data-lab-tab='book']").click()
        card = p.locator(f"[data-lab-disc='{d['id']}']")
        card.locator(".lab-jump-btn").click()
        tab_sel = p.locator(f"[data-lab-tab='{d['tab']}']").get_attribute("aria-selected")
        assert tab_sel == "true", f"[{name}] P2-1 {d['id']} opened wrong tab"
        if d["tab"] == "density" and d["sub"]:
            assert p.locator(f"[data-lab-den-sub='{d['sub']}']").get_attribute("aria-pressed") == "true"
        if d["tab"] == "observatory" and d["sub"]:
            assert p.locator(f"[data-lab-obs-sub='{d['sub']}']").get_attribute("aria-pressed") == "true"
        chip_pressed = p.locator(f"[data-lab-hyp-select='{d['id']}']").get_attribute("aria-pressed")
        assert chip_pressed == "true", f"[{name}] P2-1 {d['id']} did not select matching hypothesis chip"

    # P2-6: drawFlagCanvas stripe_v vs diag differ visually including waving phase PI/2
    flag_diff = p.evaluate(
        """() => {
          const mk = (pat, phase) => {
            const c = document.createElement('canvas');
            c.width = 40; c.height = 40;
            const ctx = c.getContext('2d');
            AtelierRules.drawFlagCanvas(ctx, {shape:'shield', pattern:pat, c1:'teal', c2:'gold', sym:'star', border:'gold'}, 0, 0, 32, 36, phase);
            return c.toDataURL();
          };
          return mk('stripe_v', 0) !== mk('diag', 0) && mk('stripe_v', Math.PI / 2) !== mk('diag', Math.PI / 2);
        }"""
    )
    assert flag_diff is True, f"[{name}] P2-6 stripe_v and diag flags rendered identically"
    ctx.close()

    # --- Scene B: Older band (rocnik=7) density deepNotes check (P1-9) ---
    ctx, p = open_scene(browser, base, {KEY: make_save(rocnik=7, with_lab=True)}, errors=errors)
    assert p.evaluate("() => MestoLaboratorium.open('density', 'density')") is True
    p.wait_for_selector("details[data-lab-deep='density']")
    p.locator("details[data-lab-deep='density'] summary").click()
    deep_txt = p.locator("details[data-lab-deep='density']").inner_text()
    for ok_val in ("0,88", "1,06", "1,18"):
        assert ok_val in deep_txt, f"[{name}] P1-9 missing {ok_val} in deepNotes: {deep_txt}"
    for bad_val in ("0,90", "1,03", "1,12"):
        assert bad_val not in deep_txt, f"[{name}] P1-9 stale {bad_val} in deepNotes: {deep_txt}"
    if preview_path:
        p.locator("details[data-lab-deep='density']").scroll_into_view_if_needed()
        tiles.append(("P1-9: Hustota 12–14 r. (0,88/1,06/1,18)", Image.open(io.BytesIO(p.locator("dialog[data-lab='1']").screenshot())).convert("RGB")))
    ctx.close()

    # --- Scene C: Atelier L1->L2 challenge unlock toast (P2-5) ---
    ctx, p = open_scene(browser, base, {KEY: make_save(rocnik=2, with_lab=False)}, errors=errors)
    assert p.evaluate("() => MestoAtelier.open('challenge')") is True
    p.wait_for_selector("dialog[data-atelier='1'][open]")
    unlocked_txt = p.evaluate("() => MestoAtelier.textFor('sk').chal.unlocked")
    c0 = p.evaluate("() => AtelierRules.CHALLENGES[0].correct")
    p.locator(f"[data-atelier-opt='{c0}']").click()
    p.wait_for_selector("[data-atelier-chal-next='1']")
    p.locator("[data-atelier-chal-next='1']").click()
    c1 = p.evaluate("() => AtelierRules.CHALLENGES[1].correct")
    p.locator(f"[data-atelier-opt='{c1}']").click()
    p.wait_for_selector("[data-atelier-chal-msg='1']")
    chal_msg = p.locator("[data-atelier-chal-msg='1']").inner_text()
    assert "undefined" not in chal_msg.lower(), f"[{name}] P2-5 undefined in challenge toast: {chal_msg}"
    assert unlocked_txt in chal_msg, f"[{name}] P2-5 expected '{unlocked_txt}' in '{chal_msg}'"
    if preview_path:
        tiles.append(("P2-5: Ateliér L1→L2 bez undefined", Image.open(io.BytesIO(p.locator("dialog[data-atelier='1']").screenshot())).convert("RGB")))
    ctx.close()

    if preview_path and tiles:
        ordered = [tiles[1], tiles[2], tiles[0], tiles[3]] if len(tiles) == 4 else tiles
        save_grid_preview(
            ordered,
            preview_path,
            title="Balík B · opravy auditu 8847479 (emulovaný prehliadač, Chromium)",
            cols=2,
            cell_size=(430, 560),
        )

    assert not errors, f"[{name}] Browser/HTTP errors: {errors}"
    print(f"PASS audit-8847479-balik-b-overenie [{name}] (P1-8, P1-9, P2-1 12/12, P2-2, P2-5, P2-6, errors=0)")


def main():
    args = sys.argv[1:]
    bname = args[0] if args else "chromium"
    preview = None
    if "--preview" in args:
        preview = args[args.index("--preview") + 1]
    with start_server() as base:
        with sync_playwright() as pw:
            launcher = getattr(pw, bname)
            browser = launcher.launch(headless=True)
            try:
                run_suite(browser, bname, base, preview_path=preview)
            finally:
                browser.close()


if __name__ == "__main__":
    main()
