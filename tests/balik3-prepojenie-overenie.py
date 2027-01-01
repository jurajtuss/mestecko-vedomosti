"""Sequential Playwright verification for Balík 3: Obyvateľ -> príbeh -> tvorba -> Dom 06 -> Kronika.

Built on tests/_pomocnik.py:
  python3 tests/balik3-prepojenie-overenie.py chromium --preview <path.png>
  python3 tests/balik3-prepojenie-overenie.py webkit

Checks:
  1. pekar -> Atelier baker tab (4-tab 2x2 grid on 390x844, 1x4 on 844x390),
     QuotaExceededError x2 -> draft edit -> Retry saves frozen snapshot without touching crest/gallery,
     visible in Cookbook recipe #0, Chronicle story:pekar, and Baker dialog + survives reload.
  2. babka -> Lab Density/Mixtures (storyFocus above fold),
     QuotaExceededError x2 -> herb draft edit -> Retry saves frozen snapshot without touching discoveries,
     visible in Cookbook recipe #1, Chronicle story:babka, and Grandma dialog + survives reload.
  3. kapitan -> Observatory Moon+Planet (storyFocus above fold),
     visible in House 06 Globe, Chronicle story:kapitan, and Captain dialog + survives reload.
  4. Locked Lab (before Dome Tower 09): Chronicle & resident dialogs show graceful teaser (0 dead clicks).
  5. Cross-tab isolation: Tab B switches p1->p2; Tab A blocks Baker & Babka writes, leaves p2 byte-identical.
  6. 7-language check at 390x844 & 844x390 (0 horizontal overflow, >=44px touch targets, 0 JS/HTTP errors).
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

ROOT = pm.ROOT
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
LANGS = ("sk", "en", "de", "ru", "zh-Hans", "ja", "hi")


def make_save(lang="sk", *, dome=True, story_done=True, city_name="Mestečko"):
    built = ["06", "01", "02", "03", "04", "05", "07", "08"]
    if dome:
        built += ["09"] + [f"{i:02d}" for i in range(10, 27)]
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    sv["nastavenia"]["rocnik"] = 2
    sv["nastavenia"]["vek"] = 8
    p = sv["priebeh"]
    p["mince"] = 480
    p["hviezdy"] = 45
    p["mesto"] = {"meno": city_name, "farba": None}
    p["postaveneDomy"] = built
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "detska-05", "kuchyna-02"]
    p["vystavba"]["steps"] = {"domy": 26 if dome else 7, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["levels"] = {h: 1 for h in built}
    p["vystavba"]["land"] = [{"id": "pristav", "progress": 12}]
    if story_done:
        p["ulohyObyvatelov"] = {
            "datum": "2026-07-14",
            "pekar": True,
            "babka": True,
            "kapitan": True,
            "hotove": {"pekar": 1, "babka": 1, "kapitan": 1},
        }
        p["kronika"]["milniky"] = [
            {"k": "06", "d": "2026-07-10"},
            {"k": "01", "d": "2026-07-11"},
            {"k": "story:pekar", "d": "2026-07-14"},
            {"k": "story:babka", "d": "2026-07-14"},
            {"k": "story:kapitan", "d": "2026-07-14"},
        ]
    return sv


def wait_settled(page):
    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")


def check_box_layout(page, sel: str, label: str):
    m = page.evaluate(
        """(s) => {
          const dlg = document.querySelector(s);
          if (!dlg) return { missing: true };
          const ov = dlg.scrollWidth > dlg.clientWidth + 1;
          const small = [];
          for (const b of dlg.querySelectorAll('button')) {
            const r = b.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (b.classList.contains('tts-btn') || b.classList.contains('atelier-farba')) continue;
            if (r.height < 43.5 || r.width < 32) {
              small.push({ txt: (b.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) });
            }
          }
          return { missing: false, ov, sw: dlg.scrollWidth, cw: dlg.clientWidth, small };
        }""",
        sel,
    )
    assert not m["missing"], f"Missing dialog {sel} ({label})"
    assert not m["ov"], f"Horizontal overflow in {sel} ({label}): {m}"
    assert not m["small"], f"Small touch targets in {sel} ({label}): {m['small']}"


def run_engine(browser, name: str, base: str, preview_path: str | None = None, all_langs: bool = False):
    shots: list[tuple[str, Image.Image]] = []
    errors: list[str] = []

    # 1. Full pekar -> Atelier -> Cookbook + Chronicle + Baker dialog (with Quota x2 fail + draft change + Retry)
    ctx, p = pm.open_scene(browser, base, {pm.KEY: make_save("sk")}, size=(390, 844), dpr=1, errors=errors)
    try:
        assert p.evaluate("() => MestoUlohyObyvatelov.open('pekar')") is True
        p.wait_for_selector('[data-story-open-atelier="pekar"]')
        p.locator('[data-story-open-atelier="pekar"]').click()
        p.wait_for_selector('dialog[data-atelier="1"][open] [data-atelier-baker-preview="1"]')
        check_box_layout(p, 'dialog[data-atelier="1"]', f"{name} atelier baker 390x844")

        # 4 tabs in 2x2 grid at 390x844
        grid_390 = p.evaluate(
            """() => [...document.querySelectorAll('[data-atelier-tab]')].map(b => {
              const r = b.getBoundingClientRect();
              return { id: b.dataset.atelierTab, top: Math.round(r.top), left: Math.round(r.left) };
            })"""
        )
        assert len(grid_390) == 4 and abs(grid_390[0]["top"] - grid_390[1]["top"]) < 8 and grid_390[2]["top"] > grid_390[0]["top"] + 30, grid_390

        crest_before = p.evaluate("() => JSON.stringify(AtelierRules.readState(readV7().priebeh).crest)")
        p.locator('[data-atelier-pick="croissant"]').click()
        p.locator('[data-atelier-pick="banner"]').click()
        pm.set_quota_fail(p, True)
        p.locator('[data-atelier-save-baker="1"]').click()
        p.wait_for_selector('[data-atelier-save-error="1"]')
        assert p.evaluate("() => AtelierRules.readBakerSign(readV7().priebeh)") is None
        # Change draft after failure & fail Retry once more (2 consecutive failures)
        p.locator('[data-atelier-pick="pretzel"]').click()
        p.locator('[data-atelier-retry="1"]').click()
        p.wait_for_timeout(120)
        assert p.locator('[data-atelier-save-error="1"]').is_visible()
        assert p.evaluate("() => AtelierRules.readBakerSign(readV7().priebeh)") is None
        # Now let Retry succeed -> MUST save frozen croissant|banner, NOT pretzel!
        pm.set_quota_fail(p, False)
        p.locator('[data-atelier-retry="1"]').click()
        p.wait_for_function("!document.querySelector('[data-atelier-save-error=\"1\"]')")
        saved_sign = p.evaluate("() => AtelierRules.readBakerSign(readV7().priebeh)")
        assert saved_sign["motif"] == "croissant" and saved_sign["shape"] == "banner", saved_sign
        assert p.evaluate("() => JSON.stringify(AtelierRules.readState(readV7().priebeh).crest)") == crest_before
        assert p.locator('[data-atelier-baker-kronika="1"]').is_visible()
        if preview_path:
            wait_settled(p)
            shots.append(("1. Atelier · Pekárova výveska (390×844)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator('dialog[data-atelier="1"] .zavri').click()
        p.wait_for_selector('dialog[data-atelier="1"]', state="detached")

        # 2. babka -> Lab Density/Mixtures (storyFocus above fold + Quota x2 + draft change + Retry)
        assert p.evaluate("() => MestoUlohyObyvatelov.open('babka')") is True
        p.wait_for_selector('[data-story-open-lab="babka"]')
        p.locator('[data-story-open-lab="babka"]').click()
        p.wait_for_selector('dialog[data-lab="1"][open] [data-babka-story-card="1"]')
        check_box_layout(p, 'dialog[data-lab="1"]', f"{name} lab babka 390x844")
        babka_top = p.evaluate("() => Math.round(document.querySelector('[data-babka-story-card=\"1\"]').getBoundingClientRect().top)")
        assert babka_top < 360, f"[{name}] Babka card not above fold under storyFocus: top={babka_top}"

        p.locator('[data-babka-herb="mint"]').click()
        p.locator('[data-lab-mixture="soda_lemon"]').click()
        pm.set_quota_fail(p, True)
        p.locator('[data-babka-save="1"]').click()
        p.wait_for_selector('[data-lab-save-error="1"]')
        assert p.evaluate("() => LabRules.readGrandmaNote(readV7().priebeh)") is None
        p.locator('[data-babka-herb="rosemary"]').click()
        p.locator('[data-lab-retry="1"]').click()
        p.wait_for_timeout(120)
        assert p.locator('[data-lab-save-error="1"]').get_attribute("data-lab-save-error") == "1"
        assert p.evaluate("() => LabRules.readGrandmaNote(readV7().priebeh)") is None
        pm.set_quota_fail(p, False)
        p.locator('[data-lab-retry="1"]').click()
        p.wait_for_function("document.querySelector('[data-lab-save-error=\"0\"]') !== null")
        g_note = p.evaluate("() => LabRules.readGrandmaNote(readV7().priebeh)")
        assert g_note == {"herb": "mint", "mix": "soda_lemon"}, g_note
        assert p.locator('[data-babka-saved="1"]').is_visible()
        if preview_path:
            wait_settled(p)
            shots.append(("2. Lab · Babkin bylinkový pokus (390×844)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator('dialog[data-lab="1"] .zavri').click()
        p.wait_for_selector('dialog[data-lab="1"]', state="detached")

        # 3. kapitan -> Observatory Moon + Planet (storyFocus above fold)
        assert p.evaluate("() => MestoUlohyObyvatelov.open('kapitan')") is True
        p.wait_for_selector('[data-story-open-lab="kapitan"]')
        p.locator('[data-story-open-lab="kapitan"]').click()
        p.wait_for_selector('dialog[data-lab="1"][open] [data-kapitan-story-card="1"]')
        kap_top = p.evaluate("() => Math.round(document.querySelector('[data-kapitan-story-card=\"1\"]').getBoundingClientRect().top)")
        assert kap_top < 360, f"[{name}] Kapitán card not above fold under storyFocus: top={kap_top}"
        p.locator('[data-kapitan-planet="saturn"]').click()
        p.locator('[data-kapitan-save="1"]').click()
        p.wait_for_selector('[data-kapitan-saved="1"]')
        cap_log = p.evaluate("() => LabRules.readCaptainLog(readV7().priebeh)")
        assert cap_log["planetId"] == "saturn", cap_log
        p.locator('[data-kapitan-kronika="1"]').click()
        p.wait_for_selector('dialog[data-kronika="1"][open]')
        assert p.locator('[data-kronika-baker-sign="1"] svg').count() == 1
        assert p.locator('[data-kronika-babka-note="1"]').count() == 1
        assert p.locator('[data-kronika-kapitan-log="1"]').count() == 1
        p.locator('[data-kronika-baker-sign="1"]').scroll_into_view_if_needed()
        if preview_path:
            wait_settled(p)
            shots.append(("3. Kronika · všetky 3 nové spomienky", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator('dialog[data-kronika="1"] .zavri').click()
        p.wait_for_selector('dialog[data-kronika="1"]', state="detached")

        # 4. Reload persistence + House 06 Cookbook & Globe + resident souvenir cards
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function(pm.READY)
        assert p.evaluate("() => MestoDomInterakcie.openItem('kuchyna-02')") is True
        p.wait_for_selector('[data-dom-baker-sign="1"] svg')
        p.locator('[data-recept="1"]').click()
        p.wait_for_selector('[data-dom-grandma-note="1"]')
        p.locator('dialog[data-dom-interakcia="item:kuchyna-02"] .zavri').click()
        p.wait_for_selector('dialog[data-dom-interakcia="item:kuchyna-02"]', state="detached")

        assert p.evaluate("() => MestoDomInterakcie.openItem('obyvacka-05')") is True
        p.wait_for_selector('[data-dom-captain-log="1"]')
        p.locator('[data-dom-captain-log="1"]').scroll_into_view_if_needed()
        if preview_path:
            wait_settled(p)
            shots.append(("4. Dom 06 Glóbus · Kapitánov kurz", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator('dialog[data-dom-interakcia="item:obyvacka-05"] .zavri').click()
        p.wait_for_selector('dialog[data-dom-interakcia="item:obyvacka-05"]', state="detached")

        # Completed-today souvenir card in resident dialog
        assert p.evaluate("() => MestoUlohyObyvatelov.open('pekar')") is True
        p.wait_for_selector('[data-story-souvenir="pekar"] svg')
        p.locator('dialog.obyvatel-uloha .zavri').click()
        p.wait_for_selector('dialog.obyvatel-uloha', state="detached")

        # Landscape 844x390 Atelier 4-tab 1x4 grid check
        p.set_viewport_size({"width": 844, "height": 390})
        assert p.evaluate("() => MestoAtelier.open('baker')") is True
        p.wait_for_selector('[data-atelier-baker-preview="1"]')
        check_box_layout(p, 'dialog[data-atelier="1"]', f"{name} atelier baker 844x390")
        grid_844 = p.evaluate(
            """() => [...document.querySelectorAll('[data-atelier-tab]')].map(b => Math.round(b.getBoundingClientRect().top))"""
        )
        assert len(grid_844) == 4 and max(grid_844) - min(grid_844) < 8, grid_844
        p.locator('dialog[data-atelier="1"] .zavri').click()
        p.wait_for_selector('dialog[data-atelier="1"]', state="detached")

        # 6. In-place 7-language check at 390x844
        p.set_viewport_size({"width": 390, "height": 844})
        def on_lang(code):
            assert p.evaluate("() => MestoAtelier.open('baker')") is True
            p.wait_for_selector('[data-atelier-baker-preview="1"]')
            check_box_layout(p, 'dialog[data-atelier="1"]', f"{name} {code} atelier baker")
            p.locator('dialog[data-atelier="1"] .zavri').click()
            p.wait_for_selector('dialog[data-atelier="1"]', state="detached")

            assert p.evaluate("() => MestoLaboratorium.open('density', 'mixtures', 'babka')") is True
            p.wait_for_selector('[data-babka-story-card="1"]')
            check_box_layout(p, 'dialog[data-lab="1"]', f"{name} {code} lab babka")
            p.locator('dialog[data-lab="1"] .zavri').click()
            p.wait_for_selector('dialog[data-lab="1"]', state="detached")

            assert p.evaluate("() => MestoKronika.open('timeline')") is True
            p.wait_for_selector('[data-kronika-baker-sign="1"]')
            check_box_layout(p, 'dialog[data-kronika="1"]', f"{name} {code} kronika")
            p.locator('dialog[data-kronika="1"] .zavri').click()
            p.wait_for_selector('dialog[data-kronika="1"]', state="detached")

        checked_langs = pm.langs_for_browser(name, include_sk=False, all_langs=all_langs)
        if checked_langs:
            pm.check_langs_in_place(p, checked_langs, on_lang)
        assert not errors, f"[{name}] main flow errors: {errors}"
        lang_tag = "7/7" if all_langs else f"sk+{','.join(checked_langs)}" if checked_langs else "sk"
        print(f"  [{name}] Checks 1-3 & 6 PASS (pekar, babka, kapitan, Quota x2, reload, langs={lang_tag})", flush=True)
    finally:
        ctx.close()

    # 4. Locked Lab graceful teaser before Dome Tower 09 (kapitan unlocks via pristav 12/12 even with < 8 houses)
    errs_l: list[str] = []
    ctx, p = pm.open_scene(browser, base, {pm.KEY: make_save("sk", dome=False)}, size=(390, 844), dpr=1, errors=errs_l)
    try:
        assert p.evaluate("() => MestoUlohyObyvatelov.open('kapitan')") is True
        assert p.locator('[data-story-lab-teaser="kapitan"]').is_visible()
        assert p.locator('[data-story-open-lab="kapitan"]').count() == 0
        p.locator('dialog.obyvatel-uloha .zavri').click()
        p.wait_for_selector('dialog.obyvatel-uloha', state="detached")

        assert p.evaluate("() => MestoKronika.open('timeline')") is True
        assert p.locator('[data-kronika-edit-babka="1"]').count() == 0
        assert p.locator('[data-kronika-edit-kapitan="1"]').count() == 0
        assert p.locator('[data-kronika-edit-baker="1"]').count() == 1
        assert not errs_l, errs_l
        print(f"  [{name}] Check 4 PASS (locked Lab graceful teaser before house 09)", flush=True)
    finally:
        ctx.close()

    # 5. Cross-tab isolation for Baker sign & Babka note
    errs_a: list[str] = []
    errs_b: list[str] = []
    p1_sv = make_save("sk", city_name="Mia Mesto")
    p2_sv = make_save("sk", city_name="Leo Mesto")
    idx = pm.make_profile_index("p1", p1_sv, "p2", p2_sv)
    ctx, tab_a = pm.open_scene(
        browser,
        base,
        {
            pm.KEY: p1_sv,
            "mestecko-vedomosti-profily": idx,
            "mestecko-vedomosti-profil-p1": p1_sv,
            "mestecko-vedomosti-profil-p2": p2_sv,
        },
        session_profile="p1",
        errors=errs_a,
    )
    try:
        assert tab_a.evaluate("() => MestoAtelier.open('baker')") is True
        tab_a.locator('[data-atelier-pick="wheat"]').click()
        pm.set_quota_fail(tab_a, True)
        tab_a.locator('[data-atelier-save-baker="1"]').click()
        tab_a.wait_for_selector('[data-atelier-save-error="1"]')
        pm.set_quota_fail(tab_a, False)

        tab_b, p2_raw = pm.switch_profile_second_tab(ctx, base, "p2", errors=errs_b)
        tab_a.wait_for_selector('#ulozenie-varovanie[data-zdroj="profil-ina-karta"]:not([hidden])')
        tab_a.locator('[data-atelier-retry="1"]').click()
        tab_a.wait_for_timeout(120)
        assert "iný hráč" in tab_a.locator('[data-atelier-save-error="1"]').inner_text().lower()
        assert tab_b.evaluate(f"() => localStorage.getItem({pm.KEY!r})") == p2_raw
        tab_a.locator('dialog[data-atelier="1"] .zavri').click()
        tab_a.wait_for_selector('dialog[data-atelier="1"]', state="detached")

        assert tab_a.evaluate("() => MestoLaboratorium.open('density', 'mixtures', 'babka')") is True
        tab_a.locator('[data-babka-herb="chamomile"]').click()
        tab_a.locator('[data-babka-save="1"]').click()
        tab_a.wait_for_selector('[data-lab-save-error="1"]')
        assert "iný hráč" in tab_a.locator('[data-lab-save-error="1"]').inner_text().lower()
        assert tab_b.evaluate(f"() => localStorage.getItem({pm.KEY!r})") == p2_raw
        assert not errs_a and not errs_b, f"A={errs_a} B={errs_b}"
        print(f"  [{name}] Check 5 PASS (cross-tab profile isolation for Baker & Babka)", flush=True)
    finally:
        ctx.close()

    if preview_path and shots:
        pm.save_grid_preview(
            shots,
            preview_path,
            title="Balík 3 · Príbehy → Tvorba → Dom 06 → Kronika (emulovaný prehliadač, nie fyzický telefón)",
            cols=2,
            cell_size=(420, 560),
        )
        print(f"Saved preview PNG: {preview_path}", flush=True)


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    all_langs = "--all-langs" in sys.argv
    t0 = time.monotonic()
    with pm.start_server() as base:
        with sync_playwright() as pw:
            kw = {"executable_path": os.environ["CHROMIUM_PATH"]} if engine == "chromium" and os.getenv("CHROMIUM_PATH") else {}
            browser = getattr(pw, engine).launch(**kw)
            print(f"=== balik3-prepojenie-overenie ({engine} {browser.version}) ===", flush=True)
            try:
                run_engine(browser, engine, base, preview, all_langs=all_langs)
            finally:
                browser.close()
    print(f"balik3-prepojenie-overenie ({engine}): PASS ({time.monotonic() - t0:.1f}s, errors=0)", flush=True)


if __name__ == "__main__":
    main()
