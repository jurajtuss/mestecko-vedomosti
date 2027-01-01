"""Sequential Playwright regression verification for Balik 1 (Astra audit f681355).
Covers:
  - A1 (P0): Immutable snapshot on Atelier savePicture & saveCrest quota retry + target label + Cancel + 2nd profile isolation
  - A2 (P1): Lab truthful feedback on wrong click after correct answer + zero redundant v7 revision bump
  - A3 (P1): Lab never claims saved on QuotaExceededError; retry survives reopen; single lab:first after recovery; profile switch clears stale retry
  - A5 (P1): Real SK/2 leaky cards yield 0/3 in Parent Quiz; genuine cards omit answer/why from guest DOM
  - A6 (P2): Re-clicking active Atelier picture slot preserves draft; switching slots keeps WIP drafts
  - A7 (P2): Atelier challenge cursor decoupled from challengesDone (skip 0, solve 1 -> reopen at 2)

Usage:
  python3 tests/audit-f681355-overenie.py chromium --preview <path.png>
  python3 tests/audit-f681355-overenie.py webkit
"""
import functools, io, json, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
d1b = runpy.run_path(str(ROOT / "tests/vlna-d1b-slavnosti.py"))
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def font_for(sz):
    for p in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()


def save_collage(shots, out_path):
    cols, rows = 2, 2
    cw, ch, pad, head = 440, 500, 14, 48
    canvas = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 13), "Balik 1 · Opravy auditu Astry (f681355) · emulovany prehliadac", fill=(23, 60, 57), font=font_for(16))
    fl = font_for(13)
    for i, (label, img) in enumerate(shots[: cols * rows]):
        c, r = i % cols, i // cols
        x = pad + c * (cw + pad)
        y = head + pad + r * (ch + pad)
        draw.rectangle([x, y, x + cw, y + ch], fill=(255, 250, 240), outline=(46, 111, 104), width=2)
        draw.text((x + 8, y + 6), label, fill=(23, 60, 57), font=fl)
        cp = img.copy()
        cp.thumbnail((cw - 12, ch - 34), Image.Resampling.LANCZOS)
        canvas.paste(cp, (x + (cw - cp.width) // 2, y + 28 + (ch - 34 - cp.height) // 2))
    canvas.save(out_path, format="PNG")
    print(f"Saved preview PNG: {out_path} {canvas.size}", flush=True)


def make_save(lang="sk", cards=None, with_lab=True):
    built = ["06"] + [f"{i:02d}" for i in range(1, 27) if i != 6]
    sv = d2["make_save"](lang, cards=cards if cards is not None else d2["SAMPLE_CARDS"])
    sv["nastavenia"]["rocnik"] = 2
    sv["nastavenia"]["vek"] = 8
    p = sv["priebeh"]
    p["mince"] = 450
    p["hviezdy"] = 40
    p["postaveneDomy"] = built
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "detska-05"]
    p["vystavba"]["steps"] = {"domy": 26 if with_lab else 8, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["levels"] = {h: 1 for h in built}
    return sv


def wait_settled(page):
    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")


def run_browser(browser, name, base, preview_path=None):
    shots = []
    print(f"=== audit-f681355-overenie ({name}) ===", flush=True)

    # 1. A1 (P0): Picture snapshot immunity + target label + Cancel + saveCrest twin
    sv = make_save("sk")
    ctx, p, errs = d1b["open_scene"](browser, base, sv, size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoAtelier.open('picture')") is True
    # Save Slot 1 as Night
    p.locator("[data-atelier-slot='a1']").click()
    p.locator("[data-atelier-pick='night']").click()
    p.locator("[data-atelier-save-pic='1']").click()
    p.wait_for_selector("[data-atelier-status='1']")
    # Switch to Slot 2, pick Sunset, simulate QuotaExceededError
    p.locator("[data-atelier-slot='a2']").click()
    p.locator("[data-atelier-pick='sunset']").click()
    p.evaluate("""() => {
      window.__origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
    }""")
    p.locator("[data-atelier-save-pic='1']").click()
    p.wait_for_selector("[data-atelier-save-error='1']")
    err_txt = p.locator("[data-atelier-save-error='1']").inner_text()
    assert "Obraz 2" in err_txt, f"[{name}] A1 banner missing target slot label: {err_txt}"
    assert p.locator("[data-atelier-cancel-retry='1']").is_visible()
    if preview_path:
        wait_settled(p)
        shots.append(("A1: Chyba s cielom Obraz 2 + Zrusit", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    # Switch back to Slot 1 and edit draft to Dawn WITHOUT saving
    p.locator("[data-atelier-slot='a1']").click()
    p.locator("[data-atelier-pick='dawn']").click()
    # Free storage and press Retry on the failed Slot 2 save
    p.evaluate("() => { Storage.prototype.setItem = window.__origSet; }")
    p.locator("[data-atelier-retry='1']").click()
    p.wait_for_function("!document.querySelector('[data-atelier-save-error=\"1\"]')")
    p.locator("dialog[data-atelier='1'] .zavri").click()
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function("() => document.body.dataset.pohlad === 'hra' && typeof readV7 === 'function'")
    gal = p.evaluate("() => AtelierRules.readState(readV7().priebeh).gallery")
    by_id = {g["id"]: g["sky"] for g in gal}
    assert by_id.get("a1") == "night", f"[{name}] A1 P0 FAILED! Slot 1 overwritten: {by_id}"
    assert by_id.get("a2") == "sunset", f"[{name}] A1 P0 FAILED! Slot 2 wrong: {by_id}"
    # Twin check: saveCrest snapshot immunity
    assert p.evaluate("() => MestoAtelier.open('crest')") is True
    p.locator("[data-atelier-pick='round']").click()
    p.locator("[data-atelier-crest-step='symbol']").click()
    p.locator("[data-atelier-pick='crown']").click()
    p.evaluate("""() => {
      window.__origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
    }""")
    p.locator("[data-atelier-save-crest='1']").click()
    p.wait_for_selector("[data-atelier-save-error='1']")
    assert "Mestský erb" in p.locator("[data-atelier-save-error='1']").inner_text()
    # Randomize AFTER failure
    p.locator("[data-atelier-random-crest='1']").click()
    p.evaluate("() => { Storage.prototype.setItem = window.__origSet; }")
    p.locator("[data-atelier-retry='1']").click()
    p.wait_for_function("!document.querySelector('[data-atelier-save-error=\"1\"]')")
    saved_crest = p.evaluate("() => AtelierRules.readState(readV7().priebeh).crest")
    assert saved_crest["shape"] == "round" and saved_crest["sym"] == "crown", f"[{name}] A1 crest twin failed: {saved_crest}"
    # Test Cancel button clears pending retry banner
    p.evaluate("""() => {
      window.__origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
    }""")
    p.locator("[data-atelier-save-crest='1']").click()
    p.wait_for_selector("[data-atelier-cancel-retry='1']")
    p.locator("[data-atelier-cancel-retry='1']").click()
    p.wait_for_function("!document.querySelector('[data-atelier-save-error=\"1\"]')")
    p.evaluate("() => { Storage.prototype.setItem = window.__origSet; }")
    p.locator("dialog[data-atelier='1'] .zavri").click()
    assert not errs, f"[{name}] A1 errs: {errs}"
    ctx.close()
    print(f"  [{name}] A1 PASS: Slot 1=night, Slot 2=sunset, crest snapshot=round/crown, Cancel OK", flush=True)

    # 2. A6 (P2) & A7 (P2): Active slot re-click no-op + per-slot WIP + decoupled challenge cursor
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk"), size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoAtelier.open('picture')") is True
    p.locator("[data-atelier-slot='a1']").click()
    p.locator("[data-atelier-pick='sunset']").click()
    # Re-click already active Slot 1 -> must NOT wipe sunset
    p.locator("[data-atelier-slot='a1']").click()
    assert p.locator("[data-atelier-pick='sunset']").get_attribute("aria-pressed") == "true", f"[{name}] A6 reclick wiped draft"
    # Switch to Slot 2 and back -> sunset preserved
    p.locator("[data-atelier-slot='a2']").click()
    p.locator("[data-atelier-slot='a1']").click()
    assert p.locator("[data-atelier-pick='sunset']").get_attribute("aria-pressed") == "true", f"[{name}] A6 slot switch wiped draft"
    # A7: challenge mix_orange wrong -> Next -> mix_green right -> close & reopen -> NOT mix_green
    p.locator("[data-atelier-tab='challenge']").click()
    p.wait_for_selector("[data-atelier-challenge='mix_orange']")
    p.locator("[data-atelier-opt='1']").click()  # wrong for mix_orange (correct=0)
    p.locator("[data-atelier-chal-next='1']").click()
    p.wait_for_selector("[data-atelier-challenge='mix_green']")
    p.locator("[data-atelier-opt='1']").click()  # right for mix_green (correct=1)
    p.wait_for_selector("[data-atelier-chal-next='1']")
    p.locator("dialog[data-atelier='1'] .zavri").click()
    p.locator("dialog[data-atelier='1']").wait_for(state="detached")
    assert p.evaluate("() => MestoAtelier.open('challenge')") is True
    chal_id = p.locator("[data-atelier-challenge]").get_attribute("data-atelier-challenge")
    assert chal_id != "mix_green", f"[{name}] A7 failed: reopened on {chal_id}"
    assert chal_id == "mix_purple", f"[{name}] A7 expected mix_purple, got {chal_id}"
    p.locator("dialog[data-atelier='1'] .zavri").click()
    assert not errs, f"[{name}] A6/A7 errs: {errs}"
    ctx.close()
    print(f"  [{name}] A6 & A7 PASS: active slot no-op, WIP preserved, reopened at {chal_id}", flush=True)

    # 3. A2 (P1) & A3 (P1): Lab truthful feedback, zero redundant writes, honest save fail + reopen retry + profile isolation
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk"), size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
    # A3: quota failure on first right hypothesis
    p.evaluate("""() => {
      window.__origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
    }""")
    p.locator("[data-lab-hyp-select='cir_closed']").click()
    p.locator("[data-lab-hyp-opt='cir_closed:1']").click()  # correct (correct=1)
    p.wait_for_selector("[data-lab-retry='1']")
    pend_txt = p.locator("[data-lab-save-pending='1']").inner_text()
    assert "uložený" not in pend_txt.lower(), f"[{name}] A3 false saved message: {pend_txt}"
    assert p.evaluate("() => readV7().priebeh.lab === undefined"), f"[{name}] A3 priebeh.lab leaked on failed save"
    if preview_path:
        wait_settled(p)
        shots.append(("A3: Nepravdivy uspech odstraneny", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    # Close & reopen in same session: Retry MUST remain visible and NO false saved text
    p.locator("dialog[data-lab='1'] .zavri").click()
    p.locator("dialog[data-lab='1']").wait_for(state="detached")
    assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
    p.wait_for_selector("[data-lab-retry='1']")
    assert "uložený" not in p.locator("[data-lab-save-pending='1']").inner_text().lower()
    # Recover storage and retry
    p.evaluate("() => { Storage.prototype.setItem = window.__origSet; }")
    p.locator("[data-lab-retry='1']").click()
    p.wait_for_function("!document.querySelector('[data-lab-retry=\"1\"]')")
    p.wait_for_selector(".lab-hyp-fb.ok")
    # Verify switching active profile clears stale pending retry banner
    p.evaluate("""() => {
      window.__origSet2 = Storage.prototype.setItem;
      Storage.prototype.setItem = function() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
    }""")
    p.locator("[data-lab-hyp-select='cir_conductor']").click()
    p.locator("[data-lab-hyp-opt='cir_conductor:0']").click()
    p.wait_for_selector("[data-lab-retry='1']")
    p.locator("dialog[data-lab='1'] .zavri").click()
    p.locator("dialog[data-lab='1']").wait_for(state="detached")
    p.evaluate("""() => {
      Storage.prototype.setItem = window.__origSet2;
      const idx = { verzia: 1, aktivnyId: 'p_other', profily: [{ id: 'p_a', meno: 'A' }, { id: 'p_other', meno: 'B' }] };
      localStorage.setItem('mestecko-vedomosti-profily', JSON.stringify(idx));
    }""")
    assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
    assert p.locator("[data-lab-retry='1']").count() == 0, f"[{name}] A3 stale retry leaked to profile p_other"
    assert p.locator("[data-lab-save-pending='1']").count() == 0, f"[{name}] A3 stale pending feedback leaked to profile p_other"
    p.locator("dialog[data-lab='1'] .zavri").click()
    # Reload and verify single lab:first milestone
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function("() => document.body.dataset.pohlad === 'hra' && typeof readV7 === 'function'")
    mil = p.evaluate("() => (readV7().priebeh.kronika?.milniky || []).filter(e => e && e.k === 'lab:first').length")
    assert mil == 1, f"[{name}] A3 expected exactly 1 lab:first, got {mil}"
    # A2: open Circuit, click WRONG answer after already solved -> truthful tip, NO praise!
    assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
    p.locator("[data-lab-hyp-select='cir_closed']").click()
    p.locator("[data-lab-hyp-opt='cir_closed:0']").click()  # wrong
    p.wait_for_selector(".lab-hyp-fb.tip")
    tip_txt = p.locator(".lab-hyp-fb.tip").inner_text()
    assert "Presne tak" not in tip_txt, f"[{name}] A2 praised wrong answer: {tip_txt}"
    if preview_path:
        wait_settled(p)
        shots.append(("A2: Pravdivy tip pri zlej volbe", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    # Check clicking already-saved RIGHT answer causes ZERO redundant write (revizia unchanged)
    rev_before = p.evaluate("() => readV7().revizia")
    assert isinstance(rev_before, int), f"[{name}] Expected integer revizia, got {rev_before!r}"
    p.locator("[data-lab-hyp-opt='cir_closed:1']").click()  # correct
    p.wait_for_selector(".lab-hyp-fb.ok")
    p.wait_for_timeout(120)
    rev_after = p.evaluate("() => readV7().revizia")
    assert rev_after == rev_before, f"[{name}] A2 redundant write bumped v7 revizia: {rev_before} -> {rev_after}"
    # Tab switching produces ZERO writes
    p.locator("[data-lab-tab='density']").click()
    p.locator("[data-lab-tab='observatory']").click()
    p.wait_for_timeout(120)
    rev_tabs = p.evaluate("() => readV7().revizia")
    assert rev_tabs == rev_before, f"[{name}] Tab switch wrote unnecessarily: {rev_before} -> {rev_tabs}"
    p.locator("dialog[data-lab='1'] .zavri").click()
    assert not errs, f"[{name}] A2/A3 errs: {errs}"
    ctx.close()
    print(f"  [{name}] A2 & A3 PASS: honest fail, retry across reopen, 1 lab:first, no wrong praise, 0 redundant writes", flush=True)

    # 4. A5 (P1): Real SK/2 leaky cards yield 0/3; genuine cards omit answer/why from guest DOM
    bad_cards = [
        {"id": "slovencina/u2/5", "s": "slovencina", "q": "Ktoré slová sú zoradené podľa abecedy?", "a": "auto, dom, škola", "w": "abeceda", "l": "sk", "d": "2026-12-31"},
        {"id": "slovencina/u2/27", "s": "slovencina", "q": "V ktorej skupine sú iba tvrdé spoluhlásky?", "a": "d, t, n, l", "w": "tvrdé", "l": "sk", "d": "2026-12-31"},
        {"id": "slovencina/u2/28", "s": "slovencina", "q": "Ktoré písmeno označuje obojakú spoluhlásku?", "a": "r", "w": "obojaké", "l": "sk", "d": "2026-12-31"},
        {"id": "slovencina/u2/37", "s": "slovencina", "q": "Ktorý zápis slova pre chalúpku alebo izbu je správny?", "a": "chyža", "w": "y", "l": "sk", "d": "2026-12-31"},
    ]
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk", cards=bad_cards), size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoVyskusajRodica.canStart(readV7())") is False
    assert p.evaluate("() => MestoVyskusajRodica.open()") is False
    p.locator("#otvor-pokrok").click()
    p.wait_for_selector("[data-pokrok-rodic-kviz='1'] button[data-open-rodic-kviz]")
    btn_pokrok = p.locator("[data-pokrok-rodic-kviz='1'] button[data-open-rodic-kviz]")
    assert btn_pokrok.is_disabled(), f"[{name}] A5 expected disabled button for 0/3"
    assert "0/3" in btn_pokrok.inner_text(), f"[{name}] A5 expected 0/3, got: {btn_pokrok.inner_text()}"
    dlg_txt = p.locator("[data-pokrok-rodic-kviz='1']").inner_text()
    assert "spoluhlásky" not in dlg_txt and "abecedy" not in dlg_txt, f"[{name}] A5 leaked bad card in UI"
    if preview_path:
        wait_settled(p)
        shots.append(("A5: Filtrovany stav 0/3 bez zlych kariet", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("#stavba-panel .zavri, dialog[open] .zavri").first.click()
    assert not errs, f"[{name}] A5 errs: {errs}"
    ctx.close()

    # Confirm genuine cards work and omit answer/why from guest DOM
    good_cards = [
        {"id": "g1", "s": "matematika", "q": "Koľko je 7 × 8?", "a": "56_SECRET", "w": "WHY_SECRET_1", "l": "sk", "d": "2026-12-31"},
        {"id": "g2", "s": "prirodoveda", "q": "Ktorá planéta je najbližšie k Slnku?", "a": "MERKUR_SECRET", "w": "WHY_SECRET_2", "l": "sk", "d": "2026-12-31"},
        {"id": "g3", "s": "matematika", "q": "Koľko strán má trojuholník?", "a": "TRI_SECRET", "w": "WHY_SECRET_3", "l": "sk", "d": "2026-12-31"},
    ]
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk", cards=good_cards), size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoVyskusajRodica.canStart(readV7())") is True
    assert p.evaluate("() => MestoVyskusajRodica.open()") is True
    p.locator("[data-rodic-nahodne='1']").click()
    p.locator("[data-rodic-spustit='1']").click()
    p.wait_for_selector(".rodic-kviz-host")
    guest_html = p.locator("dialog.skuska-rodica").inner_html()
    for secret in ("56_SECRET", "WHY_SECRET_1", "MERKUR_SECRET", "WHY_SECRET_2", "TRI_SECRET", "WHY_SECRET_3"):
        assert secret not in guest_html, f"[{name}] A5 secret leaked in guest DOM: {secret}"
    assert not errs, f"[{name}] A5 guest errs: {errs}"
    ctx.close()
    print(f"  [{name}] A5 PASS: bad SK/2 cards -> 0/3, genuine cards hide answers from guest DOM", flush=True)

    if preview_path and len(shots) == 4:
        save_collage(shots, preview_path)


def main():
    engine_name = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview_path = None
    if "--preview" in sys.argv:
        idx = sys.argv.index("--preview")
        preview_path = sys.argv[idx + 1]
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        with sync_playwright() as pw:
            eng = getattr(pw, engine_name)
            browser = eng.launch(headless=True)
            try:
                run_browser(browser, engine_name, base, preview_path)
            finally:
                browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
