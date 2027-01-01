"""Focused Playwright verification for Astra v52 audit Balík 1:
  - P0: 2-tab same-profile optimistic conflict guard in Music Studio (S1->copy S2)
        and Art Studio (a1->copy a2), plus non-conflict when Tab B only updates coins.
  - P1-1: Honest stale-save notice after quota fail -> edit -> close/reopen -> Retry
          in Art Studio (Baker) and Lab (Babka), plus Save current draft persistence.
  - P1-2: Guest quiz neutral choice options for choice-dependent card with o,
          no options list on open cards, zero secret/explanation leak in guest DOM.
  - P1-3: Close/reopen draft persistence in Music Studio & Art Studio, p1->p2->p1 isolation,
          and locked S2 fallback notice on L1 backup restore.
  - P2-1: Atelier challenge cursor does not rewind when repeating lower challenge index.
  - P2-2: Kronika holiday origin filters (ca, ie, world, no mixed en chip),
          0 horizontal overflow at 390x844 and 844x390.
  - House 06: stale 9/10 pill hidden when document.body.dataset.prvyDom === 'bonus'.

Run strictly sequentially (never parallel with another browser):
  python3 tests/audit-v52-balik1-overenie.py chromium --preview <path.png>
  python3 tests/audit-v52-balik1-overenie.py webkit
"""
from __future__ import annotations

import copy
import io
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
import time

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _pomocnik as pm  # noqa: E402

ROOT = pm.ROOT
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
pwa = runpy.run_path(str(ROOT / "tests/vylepsenia-pwa-zaloha.py"))


def make_full_save(lang="sk", city="Mestecko", coins=500, hudba=None, atelier=None, lab=None, kronika=None, resident_done=None):
    built = ["06"] + [f"{i:02d}" for i in range(1, 27) if i != 6]
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    sv["nastavenia"].update(jazyk=lang, jazykRozhrania=lang, zvolenyJazyk=True, rocnik=3, vek=9)
    p = sv["priebeh"]
    p["mince"] = coins
    p["hviezdy"] = 45
    p["mesto"] = {"meno": city, "farba": None}
    p["postaveneDomy"] = built
    p["dom06"] = {"level": 3, "activated": True, "pets": ["psik"], "bought": {}, "paint": {}}
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "detska-05", "kuchyna-02"]
    p["vystavba"]["steps"] = {"domy": 26, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["levels"] = {h: 1 for h in built}
    if hudba is not None:
        p["hudba"] = hudba
    if atelier is not None:
        p["atelier"] = atelier
    if lab is not None:
        p["lab"] = lab
    if kronika is not None:
        p["kronika"] = kronika
    if resident_done:
        p["ulohyObyvatelov"] = {"datum": "2027-01-01", "hotove": {r: 1 for r in resident_done}}
    return sv


def l5_hudba():
    return {
        "v": 2,
        "level": 5,
        "useTown": True,
        "activeId": "s1",
        "daySongId": "s1",
        "nightSongId": None,
        "songs": [
            {"id": "s1", "steps": [0, 2, 4, 2, 0, -1, 2, 4], "bpm": 108, "instrument": "bell", "scale": "pentatonic", "rhythm": "none", "chords": ["none"]},
        ],
        "guidedDone": ["vesela", "pomala", "stredna", "rychla", "smutna", "divoka"],
        "guidedCount": 10,
        "challengesDone": 5,
        "bakeryJingle": True,
        "squareJingle": True,
        "concertJingle": True,
    }


def run_engine(browser, name: str, base: str, preview_path: str | None = None):
    errors: list[str] = []
    shots: list[tuple[str, Image.Image]] = []
    KEY = pm.KEY

    # --- Scene 1: P0 2-tab same-profile conflicts (Music + Art), copyBtn quota fail, keepBtn & owBtn, non-conflict on coins ---
    base_save = make_full_save(
        hudba=l5_hudba(),
        atelier={"v": 1, "c": 0, "done": [], "crestSaved": False, "hang": False, "gallery": ["a1|day|meadow|house|none|teal|gold|wood"]},
        resident_done=["pekar", "babka", "kapitan", "dievca"],
    )
    ctx, tab_a = pm.open_scene(browser, base, {KEY: base_save}, errors=errors)
    try:
        tab_b = ctx.new_page()
        tab_b.set_default_timeout(25000)
        pm.attach_error_listeners(tab_b, errors)
        tab_b.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
        tab_b.clock.set_fixed_time("2026-07-14T10:00:00Z")
        active_pid = tab_a.evaluate("() => MestoZapis.readActiveProfileId()")
        if active_pid:
            tab_b.goto(f"{base}/hra/manifest.webmanifest", wait_until="domcontentloaded")
            tab_b.evaluate("id => sessionStorage.setItem('mestecko-profil-vybrany', id)", active_pid)
        tab_b.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
        tab_b.wait_for_function(pm.READY)

        # Open Music Studio on S1 in both tabs
        assert tab_a.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        assert tab_b.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        tab_a.wait_for_selector('dialog[data-hudba-studio="1"][open]')
        tab_b.wait_for_selector('dialog[data-hudba-studio="1"][open]')

        # Tab B updates coins ONLY -> Tab A saving S1 must NOT false-conflict
        tab_b.evaluate(f"""() => {{
            const raw = JSON.parse(localStorage.getItem({KEY!r}));
            raw.priebeh.mince += 25;
            raw.revizia += 1;
            localStorage.setItem({KEY!r}, JSON.stringify(raw));
            window.dispatchEvent(new StorageEvent('storage', {{ key: {KEY!r} }}));
        }}""")
        tab_a.locator('[data-tempo-bpm="148"]').click()
        tab_a.locator('[data-save-song="1"]').click()
        tab_a.wait_for_selector('[data-song-saved="1"]')
        assert tab_a.locator('[data-hudba-conflict="1"]').count() == 0, f"[{name}] P0 false conflict on coins update"
        s1_148 = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.hudba.songs.find(s=>s.id==='s1').bpm")
        assert s1_148 == 148, f"[{name}] Tab A save 148 failed: {s1_148}"

        # Refresh Tab B base to 148 bpm, then Tab B edits & saves S1 (76 bpm)
        tab_b.locator('dialog[data-hudba-studio="1"] .zavri').click()
        tab_b.wait_for_timeout(80)
        assert tab_b.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        tab_b.wait_for_selector('dialog[data-hudba-studio="1"][open]')
        tab_b.locator('[data-tempo-bpm="76"]').click()
        tab_b.locator('[data-save-song="1"]').click()
        tab_b.wait_for_function(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.hudba.songs.find(s=>s.id==='s1').bpm === 76")

        # Tab A edits S1 (108 bpm) & tries to save -> MUST conflict without overwriting 76
        tab_a.locator('[data-tempo-bpm="108"]').click()
        tab_a.locator('[data-save-song="1"]').click()
        tab_a.wait_for_selector('[data-hudba-conflict="1"]')
        s1_mid = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.hudba.songs.find(s=>s.id==='s1').bpm")
        assert s1_mid == 76, f"[{name}] P0 Music Tab B song overwritten: {s1_mid}"
        if preview_path:
            tab_a.evaluate("""() => {
                const d = document.querySelector('dialog[data-hudba-studio="1"]');
                if (d) d.scrollTop = 0;
                const b = d?.querySelector('.hudba-telo');
                if (b) b.scrollTop = 0;
                const main = d?.querySelector('.hudba-studio-hlavna');
                if (main) main.scrollTop = 0;
            }""")
            shots.append(("1. P0 Music konflikt (kopia do S2)", Image.open(io.BytesIO(tab_a.locator('dialog[data-hudba-studio="1"]').screenshot())).convert("RGB")))

        # copyBtn quota failure MUST display [data-hudba-copy-error="1"] inside conflict banner
        pm.set_quota_fail(tab_a, True)
        tab_a.locator('[data-hudba-conflict-copy="1"]').click()
        tab_a.wait_for_selector('[data-hudba-copy-error="1"]')
        assert tab_a.locator('[data-hudba-conflict="1"]').count() == 1, f"[{name}] conflict banner disappeared on copyBtn quota error"
        pm.set_quota_fail(tab_a, False)

        # Retry copy to free slot S2 -> both songs preserved after reload
        tab_a.locator('[data-hudba-conflict-copy="1"]').click()
        tab_a.wait_for_function("() => !document.querySelector('[data-hudba-conflict=\"1\"]')")
        tab_a.reload(wait_until="domcontentloaded")
        tab_a.wait_for_function(pm.READY)
        songs = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.hudba.songs")
        assert next(s for s in songs if s["id"] == "s1")["bpm"] == 76, f"[{name}] S1 lost after copy: {songs}"
        assert next(s for s in songs if s["id"] == "s2")["bpm"] == 108, f"[{name}] S2 copy missing: {songs}"

        # Repeat 2-tab P0 in Art Studio (a1 -> copy to free a2)
        tab_b.reload(wait_until="domcontentloaded")
        tab_b.wait_for_function(pm.READY)
        assert tab_a.evaluate("() => MestoAtelier.open('picture')") is True
        assert tab_b.evaluate("() => MestoAtelier.open('picture')") is True
        tab_a.wait_for_selector('dialog[data-atelier="1"][open]')
        tab_b.wait_for_selector('dialog[data-atelier="1"][open]')
        tab_b.locator('[data-atelier-pick="sunset"]').click()
        tab_b.locator('[data-atelier-save-pic="1"]').click()
        tab_b.wait_for_function(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.atelier.gallery.some(g => g.startsWith('a1|sunset|'))")
        tab_a.locator('[data-atelier-pick="night"]').click()
        tab_a.locator('[data-atelier-save-pic="1"]').click()
        tab_a.wait_for_selector('[data-atelier-conflict="1"]')
        gal_mid = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.atelier.gallery")
        assert any(g.startswith("a1|sunset|") for g in gal_mid), f"[{name}] P0 Art Tab B overwritten: {gal_mid}"
        if preview_path:
            shots.append(("2. P0 Atelier konflikt (kopia do a2)", Image.open(io.BytesIO(tab_a.locator('dialog[data-atelier="1"]').screenshot())).convert("RGB")))
        tab_a.locator('[data-atelier-conflict-copy="1"]').click()
        tab_a.wait_for_function("() => !document.querySelector('[data-atelier-conflict=\"1\"]')")
        gal_after = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.atelier.gallery")
        assert any(g.startswith("a1|sunset|") for g in gal_after) and any(g.startswith("a2|night|") for g in gal_after), f"[{name}] Art copy failed: {gal_after}"

        # Art keepBtn: switch Tab A to a1 (base sunset), Tab B saves a1 sunny, Tab A saves a1 dawn -> conflict -> keep sunny
        tab_a.locator('[data-atelier-slot="a1"]').click()
        tab_b.locator('[data-atelier-pick="sunny"]').click()
        tab_b.locator('[data-atelier-save-pic="1"]').click()
        tab_b.wait_for_function(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.atelier.gallery.some(g => g.startsWith('a1|sunny|'))")
        tab_a.locator('[data-atelier-pick="dawn"]').click()
        tab_a.locator('[data-atelier-save-pic="1"]').click()
        tab_a.wait_for_selector('[data-atelier-conflict="1"]')
        tab_a.locator('[data-atelier-conflict-keep="1"]').click()
        tab_a.wait_for_function("() => !document.querySelector('[data-atelier-conflict=\"1\"]')")
        gal_kept = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.atelier.gallery")
        assert any(g.startswith("a1|sunny|") for g in gal_kept), f"[{name}] Art keepBtn lost Tab B sunny: {gal_kept}"

        # Art owBtn: Tab B saves a1 sunset (Tab A base is sunny), Tab A saves a1 night -> conflict -> overwrite with night
        tab_b.locator('[data-atelier-pick="sunset"]').click()
        tab_b.locator('[data-atelier-save-pic="1"]').click()
        tab_b.wait_for_function(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.atelier.gallery.some(g => g.startsWith('a1|sunset|'))")
        tab_a.locator('[data-atelier-pick="night"]').click()
        tab_a.locator('[data-atelier-save-pic="1"]').click()
        tab_a.wait_for_selector('[data-atelier-conflict="1"]')
        tab_a.locator('[data-atelier-conflict-overwrite="1"]').click()
        tab_a.wait_for_function("() => !document.querySelector('[data-atelier-conflict=\"1\"]')")
        gal_ow = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.atelier.gallery")
        assert any(g.startswith("a1|night|") for g in gal_ow), f"[{name}] Art owBtn did not persist night: {gal_ow}"

        tab_b.close()
        tab_a.locator('dialog[data-atelier="1"] .zavri').click()
        tab_a.wait_for_timeout(80)

        # --- Scene 2: P1-1 Baker & Babka stale-save notice + 2x consecutive QuotaExceededError + retry after close/reopen ---
        assert tab_a.evaluate("() => MestoAtelier.open('baker')") is True
        tab_a.wait_for_selector('dialog[data-atelier="1"][open]')
        tab_a.locator('[data-atelier-pick="croissant"]').click()
        pm.set_quota_fail(tab_a, True)
        tab_a.locator('[data-atelier-save-baker="1"]').click()
        tab_a.wait_for_selector('[data-atelier-save-error="1"]')
        tab_a.locator('[data-atelier-pick="pretzel"]').click()
        tab_a.locator('dialog[data-atelier="1"] .zavri').click()
        tab_a.wait_for_timeout(80)
        assert tab_a.evaluate("() => MestoAtelier.open('baker')") is True
        tab_a.wait_for_selector('[data-atelier-save-error="1"]')
        # 2nd consecutive QuotaExceededError on Retry: error banner stays, stale-save notice does NOT show yet
        tab_a.locator('[data-atelier-retry="1"]').click()
        tab_a.wait_for_timeout(150)
        assert tab_a.locator('[data-atelier-save-error="1"]').count() == 1, f"[{name}] 2nd quota fail lost error banner"
        assert tab_a.locator('[data-saved-older-notice="1"]').count() == 0, f"[{name}] 2nd quota fail falsely showed saved-older notice"
        pm.set_quota_fail(tab_a, False)
        tab_a.locator('[data-atelier-retry="1"]').click()
        tab_a.wait_for_selector('[data-saved-older-notice="1"]')
        assert tab_a.locator('[data-atelier-status="1"]').count() == 0, f"[{name}] P1-1 Baker falsely showed generic saved"
        if preview_path:
            shots.append(("3. P1-1 Starsi zapis (pekar)", Image.open(io.BytesIO(tab_a.locator('dialog[data-atelier="1"]').screenshot())).convert("RGB")))
        tab_a.locator('[data-save-current-draft="1"]').click()
        tab_a.wait_for_function("() => !document.querySelector('[data-saved-older-notice=\"1\"]') && document.querySelector('[data-atelier-status=\"1\"]')")
        b_saved = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.atelier.b")
        assert b_saved and "pretzel" in str(b_saved), f"[{name}] Baker current draft not persisted: {b_saved}"
        tab_a.locator('dialog[data-atelier="1"] .zavri').click()
        tab_a.wait_for_timeout(80)

        # Lab (Babka) P1-1 stale-save after close/reopen
        assert tab_a.evaluate("() => MestoLaboratorium.open('density', 'mixtures', 'babka')") is True
        tab_a.wait_for_selector('[data-babka-story-card="1"]')
        tab_a.locator('[data-babka-herb="mint"]').click()
        pm.set_quota_fail(tab_a, True)
        tab_a.locator('[data-babka-save="1"]').click()
        tab_a.wait_for_selector('[data-lab-save-error="1"]')
        tab_a.locator('[data-babka-herb="rosemary"]').click()
        tab_a.locator('dialog[data-lab="1"] .zavri').click()
        tab_a.wait_for_timeout(80)
        assert tab_a.evaluate("() => MestoLaboratorium.open('density', 'mixtures', 'babka')") is True
        tab_a.wait_for_selector('[data-lab-save-error="1"]')
        pm.set_quota_fail(tab_a, False)
        tab_a.locator('[data-lab-retry="1"]').click()
        tab_a.wait_for_selector('[data-saved-older-notice="1"]')
        assert tab_a.locator('[data-babka-saved="1"]').count() == 0, f"[{name}] P1-1 Babka falsely showed generic saved"
        tab_a.locator('[data-save-current-draft="1"]').click()
        tab_a.wait_for_function("() => !document.querySelector('[data-saved-older-notice=\"1\"]') && document.querySelector('[data-babka-saved=\"1\"]')")
        g_note = tab_a.evaluate(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.lab.g")
        assert g_note and "rosemary" in str(g_note), f"[{name}] Babka current draft not saved: {g_note}"
        tab_a.locator('dialog[data-lab="1"] .zavri').click()
        tab_a.wait_for_timeout(80)

        # --- Scene 3: P2-1 Atelier challenge cursor no-rewind ---
        assert tab_a.evaluate("() => MestoAtelier.open('challenge')") is True
        tab_a.wait_for_selector('[data-atelier-challenge]')
        p21 = tab_a.evaluate("""() => {
            const p = { atelier: { v: 1, c: 2, done: ['mix', 'temp'], crestSaved: false, hang: false, gallery: [] } };
            AtelierRules.recordChallengeWin(p, 'mix', 0);
            return AtelierRules.readState(p).nextChallengeIdx;
        }""")
        assert p21 == 2, f"[{name}] P2-1 cursor rewound: {p21}"
        tab_a.locator('dialog[data-atelier="1"] .zavri').click()
        tab_a.wait_for_timeout(80)

        # --- Scene 4: P1-2 Guest quiz neutral options & no secret leak ---
        choice_cards = [
            {
                "id": "a2-deduction-106-3",
                "s": "logika",
                "q": "Mám viac ako 5 kociek. Ktorý počet z ponuky môžem mať?",
                "a": "7",
                "o": ["7", "3", "4", "5"],
                "w": "TAJNY-EXPLANATION-XYZ",
                "l": "sk",
                "d": "2027-01-01",
            },
            {"id": "open-q1", "s": "matematika", "q": "Koľko je 4 + 5?", "a": "9", "w": "OPEN-WHY-1", "l": "sk", "d": "2027-01-01"},
            {"id": "open-q2", "s": "matematika", "q": "Koľko je 6 + 2?", "a": "8", "w": "OPEN-WHY-2", "l": "sk", "d": "2027-01-01"},
        ]
        sv_quiz = make_full_save(kronika={"milniky": [{"k": "01", "d": "2027-01-01"}], "pokorene": [], "karty": choice_cards})
        tab_a.evaluate("([k, v]) => localStorage.setItem(k, JSON.stringify(v))", [KEY, sv_quiz])
        tab_a.reload(wait_until="domcontentloaded")
        tab_a.wait_for_function(pm.READY)
        assert tab_a.evaluate("() => MestoVyskusajRodica.open()") is True
        tab_a.wait_for_selector('[data-rodic-karta="a2-deduction-106-3"]')
        tab_a.locator('[data-rodic-karta="a2-deduction-106-3"]').click()
        tab_a.locator('[data-rodic-karta="open-q1"]').click()
        tab_a.locator('[data-rodic-karta="open-q2"]').click()
        tab_a.locator('[data-rodic-spustit="1"]').click()
        tab_a.wait_for_selector('[data-rodic-kviz-vratit="1"]')
        seen_choice = False
        seen_open = False
        for _ in range(3):
            cnt = tab_a.locator('[data-rodic-kviz-moznosti="1"]').count()
            guest_html = tab_a.locator('dialog.skuska-rodica').inner_html()
            assert "TAJNY-EXPLANATION-XYZ" not in guest_html, f"[{name}] P1-2 leaked card.w in guest DOM"
            if cnt == 1:
                seen_choice = True
                opt_items = tab_a.locator('.rodic-kviz-moznost')
                assert opt_items.count() == 4, f"[{name}] P1-2 expected 4 neutral options"
                assert set(opt_items.all_inner_texts()) == {"7", "3", "4", "5"}
                if preview_path:
                    shots.append(("4. P1-2 Guest kviz neutralne volby", Image.open(io.BytesIO(tab_a.locator('dialog.skuska-rodica').screenshot())).convert("RGB")))
            else:
                seen_open = True
            tab_a.locator('[data-rodic-kviz-vratit="1"]').click()
            tab_a.locator('[data-rodic-kviz-odhalit="1"]').click()
            tab_a.locator('[data-rodic-kviz-hodnot="ok"]').click()
            if tab_a.locator('[data-rodic-kviz-vratit="1"]').count() == 0:
                break
        assert seen_choice and seen_open, f"[{name}] expected both choice and open cards in quiz (choice={seen_choice}, open={seen_open})"
        tab_a.locator('dialog.skuska-rodica .zavri').click()
        tab_a.wait_for_timeout(80)

        # --- Scene 5: P2-2 Kronika holiday origin chips & overflow 390x844 + 844x390 ---
        assert tab_a.evaluate("() => MestoKronika.open('holidays')") is True
        tab_a.wait_for_selector('dialog[data-kronika="1"][open]')
        assert tab_a.locator('[data-sviatky-krajina="en"]').count() == 0, f"[{name}] P2-2 mixed en chip present"
        assert tab_a.locator('[data-sviatky-povod="ca"]').count() == 1
        assert tab_a.locator('[data-sviatky-povod="ie"]').count() == 1
        assert tab_a.locator('[data-sviatky-povod="world"]').count() == 1
        ov390 = tab_a.evaluate("() => { const d = document.querySelector('dialog[data-kronika=\"1\"][open]'); return d.scrollWidth > d.clientWidth + 2; }")
        assert not ov390, f"[{name}] Kronika P2-2 390x844 overflow"
        tab_a.set_viewport_size({"width": 844, "height": 390})
        tab_a.wait_for_timeout(100)
        ov844 = tab_a.evaluate("() => { const d = document.querySelector('dialog[data-kronika=\"1\"][open]'); return d.scrollWidth > d.clientWidth + 2; }")
        assert not ov844, f"[{name}] Kronika P2-2 844x390 overflow"
        tab_a.locator('dialog[data-kronika="1"] .zavri').click()
        tab_a.set_viewport_size({"width": 390, "height": 844})
        tab_a.wait_for_timeout(80)
    finally:
        ctx.close()

    # --- Scene 6: Real Day 1 prvyDom=9 house 06 9/10 pill disappears when prvyDom === 'bonus' ---
    day1_save = d2["make_save"]("sk", cards=d2["SAMPLE_CARDS"])
    day1_save["nastavenia"].update(jazyk="sk", jazykRozhrania="sk", zvolenyJazyk=True, rocnik=3, vek=9)
    day1_save["priebeh"]["prvyDom"] = 9
    day1_save["priebeh"]["postaveneDomy"] = []
    day1_save["priebeh"]["vystavba"]["steps"] = {"domy": 0, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    day1_save["priebeh"]["vystavba"]["levels"] = {}
    ctx_d1 = browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
        locale="sk-SK",
        timezone_id="Europe/Bratislava",
    )
    try:
        pg_d1 = ctx_d1.new_page()
        pg_d1.set_default_timeout(25000)
        pm.attach_error_listeners(pg_d1, errors)
        pg_d1.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
        pg_d1.clock.set_fixed_time("2026-07-14T10:00:00Z")
        pg_d1.add_init_script(r"""
            window.__drawnPillTexts = [];
            const origFillText = CanvasRenderingContext2D.prototype.fillText;
            CanvasRenderingContext2D.prototype.fillText = function(text, ...args) {
                const norm = typeof text === 'string' ? text.replace(/\s+/g, '') : '';
                if (norm.includes('/10')) {
                    window.__drawnPillTexts.push(norm);
                }
                return origFillText.call(this, text, ...args);
            };
        """)
        pg_d1.goto(f"{base}/hra/manifest.webmanifest", wait_until="domcontentloaded")
        pg_d1.evaluate("([k, v]) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem(k, JSON.stringify(v)); }", [KEY, day1_save])
        pg_d1.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
        pg_d1.wait_for_function(pm.READY)
        pg_d1.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        state_d1 = pg_d1.evaluate("() => ({ mode: document.body.dataset.prvyDom, texts: window.__drawnPillTexts.slice() })")
        assert state_d1["mode"] == "stavba", f"[{name}] Expected Day 1 stavba mode, got {state_d1}"
        assert "9/10" in state_d1["texts"], f"[{name}] Expected 9/10 pill drawn in stavba mode: {state_d1}"
        pg_d1.evaluate("""() => {
            window.__drawnPillTexts.length = 0;
            document.body.dataset.prvyDom = 'bonus';
            window.dispatchEvent(new Event('resize'));
        }""")
        pg_d1.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        pg_d1.wait_for_timeout(150)
        texts_bonus = pg_d1.evaluate("() => window.__drawnPillTexts.slice()")
        assert "9/10" not in texts_bonus, f"[{name}] House 06 9/10 pill leaked in bonus mode: {texts_bonus}"
    finally:
        ctx_d1.close()

    # --- Scene 7: P1-3 Close/reopen draft persistence (Music + Art) + p1->p2->p1 isolation + strict L1 backup restore notice ---
    p1 = make_full_save(
        city="MiaTown",
        hudba={
            "v": 2, "level": 2, "useTown": False, "activeId": "s2", "daySongId": None, "nightSongId": None,
            "songs": [
                {"id": "s1", "steps": [0, 1, 2, -1, -1, -1, -1, -1], "bpm": 108, "instrument": "bell", "scale": "pentatonic", "rhythm": "none", "chords": ["none"]},
                {"id": "s2", "steps": [4, 3, 2, 1, 0, -1, -1, -1], "bpm": 76, "instrument": "piano", "scale": "pentatonic", "rhythm": "none", "chords": ["none"]},
            ],
            "guidedDone": ["vesela", "pomala", "stredna"], "guidedCount": 3, "challengesDone": 1,
            "bakeryJingle": False, "squareJingle": False, "concertJingle": False,
        },
        atelier={"v": 1, "c": 0, "done": [], "crestSaved": False, "hang": False, "gallery": ["a1|day|meadow|house|none|teal|gold|wood"]},
    )
    p2 = make_full_save(city="TomiTown", hudba=l5_hudba(), atelier={"v": 1, "c": 0, "done": [], "crestSaved": False, "hang": False, "gallery": []})
    idx = pm.make_profile_index("p1", p1, "p2", p2)
    ctx2, pg = pm.open_scene(
        browser,
        base,
        {
            KEY: p1,
            "mestecko-vedomosti-profily": idx,
            "mestecko-vedomosti-profil-p1": p1,
            "mestecko-vedomosti-profil-p2": p2,
        },
        session_profile="p1",
        errors=errors,
    )
    try:
        # Unsaved draft in Music Studio persists across close/reopen
        assert pg.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        pg.wait_for_selector('[data-song-slot="s2"]')
        pg.locator('[data-song-slot="s2"]').click()
        pg.locator('[data-tempo-bpm="148"]').click()
        pg.wait_for_selector('[data-hudba-unsaved="1"]')
        pg.locator('dialog[data-hudba-studio="1"] .zavri').click()
        pg.wait_for_timeout(80)
        assert pg.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        pg.wait_for_selector('[data-hudba-unsaved="1"]')
        assert pg.locator('[data-tempo-bpm="148"]').get_attribute("aria-pressed") == "true", f"[{name}] P1-3 Music draft lost on reopen"
        pg.locator('dialog[data-hudba-studio="1"] .zavri').click()
        pg.wait_for_timeout(80)

        # Unsaved draft in Art Studio persists across close/reopen
        assert pg.evaluate("() => MestoAtelier.open('picture')") is True
        pg.wait_for_selector('[data-atelier-pick="sunset"]')
        pg.locator('[data-atelier-pick="sunset"]').click()
        pg.wait_for_selector('[data-atelier-unsaved="1"]')
        pg.locator('dialog[data-atelier="1"] .zavri').click()
        pg.wait_for_timeout(80)
        assert pg.evaluate("() => MestoAtelier.open('picture')") is True
        pg.wait_for_selector('[data-atelier-unsaved="1"]')
        assert pg.locator('[data-atelier-pick="sunset"]').get_attribute("aria-pressed") == "true", f"[{name}] P1-3 Art draft lost on reopen"
        pg.locator('dialog[data-atelier="1"] .zavri').click()
        pg.wait_for_timeout(80)

        # In-memory p1 -> p2 -> p1 session-map isolation (no page reload)
        pg.evaluate("() => MestoZapis.setTabProfileId('p2')")
        assert pg.evaluate("() => MestoAtelier.open('picture')") is True
        pg.wait_for_selector('[data-atelier-pick="sunset"]')
        assert pg.locator('[data-atelier-unsaved="1"]').count() == 0, f"[{name}] P1-3 p1 Art draft leaked into p2 session"
        pg.locator('dialog[data-atelier="1"] .zavri').click()
        pg.wait_for_timeout(80)

        pg.evaluate("() => MestoZapis.setTabProfileId('p1')")
        assert pg.evaluate("() => MestoAtelier.open('picture')") is True
        pg.wait_for_selector('[data-atelier-unsaved="1"]')
        assert pg.locator('[data-atelier-pick="sunset"]').get_attribute("aria-pressed") == "true", f"[{name}] P1-3 p1 Art draft lost after p2->p1 session switch"
        pg.locator('dialog[data-atelier="1"] .zavri').click()
        pg.wait_for_timeout(80)

        # Restore L1 backup via in-app Parent backup restore UI while Studio session holds activeSlotId = s2
        l1_backup = copy.deepcopy(p1)
        l1_backup["priebeh"]["hudba"]["level"] = 1
        l1_backup["priebeh"]["hudba"]["activeId"] = "s1"
        l1_backup["priebeh"]["hudba"]["daySongId"] = None
        l1_backup["priebeh"]["hudba"]["nightSongId"] = None
        l1_backup["priebeh"]["hudba"]["songs"] = [copy.deepcopy(p1["priebeh"]["hudba"]["songs"][0])]
        l1_backup["priebeh"]["hudba"]["guidedDone"] = ["vesela"]
        l1_backup["priebeh"]["hudba"]["guidedCount"] = 1
        l1_backup["priebeh"]["hudba"]["challengesDone"] = 0
        pwa["solve_parent_gate"](pg)
        pg.locator('#rodic-dialog button', has_text='Záloha mesta').click()
        pg.wait_for_selector('#rodic-dialog [data-zaloha="import"]')
        with tempfile.TemporaryDirectory() as td:
            bak_path = Path(td) / "l1-backup.json"
            bak_path.write_text(json.dumps(l1_backup), encoding="utf-8")
            pg.set_input_files('#rodic-dialog [data-zaloha="import"]', str(bak_path))
            pg.wait_for_selector('#rodic-dialog [data-zaloha="potvrdit"]')
            pg.locator('#rodic-dialog [data-zaloha="potvrdit"]').click()
            pg.wait_for_function(f"() => JSON.parse(localStorage.getItem({KEY!r})).priebeh.hudba.level === 1")
        pg.evaluate("() => document.getElementById('rodic-dialog')?.close()")
        pg.wait_for_timeout(80)

        assert pg.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        pg.wait_for_selector('dialog[data-hudba-studio="1"][open]')
        assert pg.locator('[data-hudba-locked-notice="1"]').count() == 1, f"[{name}] P1-3 locked S2 fallback notice missing after L1 backup restore"
        pg.locator('dialog[data-hudba-studio="1"] .zavri').click()
        pg.wait_for_timeout(80)

        # Notice clears after being displayed once & closed
        assert pg.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        pg.wait_for_selector('dialog[data-hudba-studio="1"][open]')
        assert pg.locator('[data-hudba-locked-notice="1"]').count() == 0, f"[{name}] P1-3 locked notice lingered on second reopen"
        pg.locator('dialog[data-hudba-studio="1"] .zavri').click()
        pg.wait_for_timeout(80)

        # Real UI profile switch p1 -> p2 (triggers location.reload()) must not leak p1 draft
        pg.locator('#otvor-profily').click()
        pg.wait_for_selector('[data-profil-id="p2"]')
        with pg.expect_navigation(wait_until="domcontentloaded"):
            pg.locator('[data-profil-id="p2"]').click()
        pg.wait_for_function(pm.READY)
        assert pg.evaluate("() => MestoAtelier.open('picture')") is True
        pg.wait_for_selector('[data-atelier-pick="sunset"]')
        assert pg.locator('[data-atelier-unsaved="1"]').count() == 0, f"[{name}] P1-3 p1 Art draft leaked into p2 after UI switch"
        pg.locator('dialog[data-atelier="1"] .zavri').click()
    finally:
        ctx2.close()

    assert not errors, f"[{name}] errors: {errors}"
    if preview_path and shots:
        pm.save_grid_preview(
            shots,
            preview_path,
            title="Audit v52 Balik 1 (emulovany prehliadac, nie fyzicky telefon)",
            cols=2,
            cell_size=(420, 560),
        )
        print(f"Saved preview PNG: {preview_path}", flush=True)
    print(f"  [{name}] audit-v52-balik1-overenie PASS (P0/P1-1/P1-2/P1-3/P2-1/P2-2, errors=0)", flush=True)


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    t0 = time.monotonic()
    with pm.start_server() as base:
        with sync_playwright() as pw:
            kw = {"executable_path": os.environ["CHROMIUM_PATH"]} if engine == "chromium" and os.getenv("CHROMIUM_PATH") else {}
            browser = getattr(pw, engine).launch(**kw)
            print(f"=== audit-v52-balik1-overenie ({engine} {browser.version}) ===", flush=True)
            try:
                run_engine(browser, engine, base, preview)
            finally:
                browser.close()
    print(f"audit-v52-balik1-overenie ({engine}): PASS ({time.monotonic() - t0:.1f}s, errors=0)", flush=True)


if __name__ == "__main__":
    main()
