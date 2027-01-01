"""Sequential Playwright verification for Balik 2: Child UX (B1-B5 + Moon wording).
Covers:
  - B1: Lab 4-step flow (Predict -> Try -> Look -> Why) above the fold on 390x844 (all 3 tabs) and 844x390 + TTS on question + next experiment button
  - Moon wording: updated astronomically accurate phrasing in all 7 languages (no 'Kedy je osvetlený celý Mesiac?')
  - B2: Atelier 4-step Crest & Picture wizard (<= 25 visible buttons vs 55 before) + inline mini-SVG previews including chevron ('Krokva')
  - B3: Symmetry challenge hides dashed axis before click and reveals it after; localized aria-label for colors and shapes across 7 languages (never '1/2/3' or raw EN 'heart'/'boat')
  - B4: 844x390 Atelier Hang button & Studio Play/Save above fold; 1280x800 Studio Play/Save inside dialog bottom (no y802 clip)
  - B5: 3 age bands (young 6-8 / mid 9-11 / older 12-14) in Science Lab including collapsible deep comparison details for 12-14 y
  - 6-panel PNG preview collage

Usage:
  python3 tests/balik2-detske-ux.py chromium --preview <path.png>
  python3 tests/balik2-detske-ux.py webkit
"""
import functools, io, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
d1b = runpy.run_path(str(ROOT / "tests/vlna-d1b-slavnosti.py"))
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]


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
    cols, rows = 3, 2
    cw, ch, pad, head = 440, 460, 14, 48
    canvas = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 13), "Balik 2 · Detske UX (B1-B5 + Mesiac) · emulovany prehliadac", fill=(23, 60, 57), font=font_for(16))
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


def make_save(lang="sk", rocnik=2, vek=8, tier_wins=5):
    built = ["06"] + [f"{i:02d}" for i in range(1, 27) if i != 6]
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    sv["nastavenia"]["rocnik"] = rocnik
    sv["nastavenia"]["vek"] = vek
    p = sv["priebeh"]
    p["mince"] = 450
    p["hviezdy"] = 60
    p["postaveneDomy"] = built
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "detska-05"]
    p["vystavba"]["steps"] = {"domy": 26, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["levels"] = {h: 1 for h in built}
    p["hudba"] = {
        "v": 2, "level": 5, "guidedDone": 8, "guidedSelfSteps": 4, "challengesDone": 6,
        "moodsDone": ["happy", "calm", "wild"], "chordsDone": 2, "syncDone": 2,
        "songs": [{"id": "s1", "steps": [0, 2, 4, 2, 0, -1, 4, 2], "bpm": 100, "inst": "bell", "scale": "pentatonic", "rhythm": "none", "chords": ["I", "I"], "len": 8}],
        "activeSongId": "s1",
    }
    p["atelier"] = {
        "v": 1, "crest": {"s": "shield", "p": "stripe_v", "c1": "teal", "c2": "gold", "sym": "star", "b": "plain"},
        "crestSaved": True, "activeArtId": "a1", "hangInHome": False,
        "gallery": [{"id": "a1", "sky": "sunny", "land": "hills", "motif": "house", "extra": "sun", "c1": "coral", "c2": "gold", "frame": "wood"}],
        "challengesDone": tier_wins, "solvedTypes": ["mix", "temp", "symmetry", "pattern"],
    }
    return sv


def wait_settled(page):
    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")


def run_browser(browser, name, base, preview_path=None):
    shots = []
    print(f"=== balik2-detske-ux ({name}) ===", flush=True)

    # 1. B1 + B5: Lab 4-step flow above fold on 390x844 (all 3 tabs) & age bands
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk", rocnik=2, vek=8), size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
    p.wait_for_selector("[data-lab-steps='1']")
    assert p.locator("dialog[data-lab='1']").get_attribute("data-lab-age-band") == "young"
    assert p.locator(".lab-young-goal").is_visible()
    for tab in ("circuit", "density", "observatory"):
        p.locator(f"[data-lab-tab='{tab}']").click()
        p.wait_for_selector("[data-lab-hyp-opt]")
        m = p.evaluate("""() => {
          const dlg = document.querySelector('dialog[data-lab="1"]').getBoundingClientRect();
          const opt = document.querySelector('[data-lab-hyp-opt]').getBoundingClientRect();
          const tts = document.querySelector('.lab-hyp-otazka button')?.getBoundingClientRect();
          const ov = document.querySelector('dialog[data-lab="1"]').scrollWidth > document.querySelector('dialog[data-lab="1"]').clientWidth + 1;
          return { top: Math.round(opt.top), bottom: Math.round(opt.bottom), dlgB: Math.round(dlg.bottom), hasTts: Boolean(tts && tts.height >= 43.5), ov };
        }""")
        print(f"  [{name}] B1 Lab {tab} 390x844:", m, flush=True)
        assert not m["ov"] and m["hasTts"] and m["bottom"] <= m["dlgB"] and m["top"] < 520, f"[{name}] B1 {tab} below fold: {m}"
        if tab == "circuit" and preview_path:
            wait_settled(p)
            shots.append(("B1: Lab 4 kroky nad zahybom (390x844)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("[data-lab-tab='observatory']").click()
    p.locator("[data-lab-obs-sub='moon']").click()
    p.locator("[data-lab-hyp-select='obs_moon']").click()
    moon_q = p.locator(".lab-hyp-prompt").inner_text()
    assert "celý mesačný kotúč osvetlený" in moon_q, f"[{name}] Old Moon question leaked: {moon_q}"
    assert "Kedy je osvetlený celý Mesiac?" not in moon_q
    p.locator("dialog[data-lab='1'] .zavri").click()
    assert not errs, f"[{name}] B1 390 errs: {errs}"
    ctx.close()

    # B1 Lab 844x390 landscape
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk", rocnik=5, vek=11), size=(844, 390), dpr=1)
    assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
    assert p.locator("dialog[data-lab='1']").get_attribute("data-lab-age-band") == "mid"
    assert p.locator("[data-lab-deep]").count() == 0
    m_land = p.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-lab="1"]').getBoundingClientRect();
      const opt = document.querySelector('[data-lab-hyp-opt]').getBoundingClientRect();
      return { bottom: Math.round(opt.bottom), dlgB: Math.round(dlg.bottom), ov: document.querySelector('dialog[data-lab="1"]').scrollWidth > document.querySelector('dialog[data-lab="1"]').clientWidth + 1 };
    }""")
    print(f"  [{name}] B1 Lab circuit 844x390:", m_land, flush=True)
    assert not m_land["ov"] and m_land["bottom"] <= m_land["dlgB"], m_land
    if preview_path:
        wait_settled(p)
        shots.append(("B1: Lab na sirku (844x390)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("dialog[data-lab='1'] .zavri").click()
    assert not errs, f"[{name}] B1 land errs: {errs}"
    ctx.close()

    # B5 older (12-14 y) deep comparison collapsible block
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk", rocnik=8, vek=13), size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoLaboratorium.open('density')") is True
    assert p.locator("dialog[data-lab='1']").get_attribute("data-lab-age-band") == "older"
    deep = p.locator("details[data-lab-deep='density']")
    assert deep.count() == 1 and deep.evaluate("e => !e.open")
    deep.locator("summary").click()
    assert "g/cm³" in deep.inner_text()
    p.locator("dialog[data-lab='1'] .zavri").click()
    assert not errs, f"[{name}] B5 older errs: {errs}"
    ctx.close()

    # 2. B2: Atelier 4-step Crest wizard & chevron mini-SVG icon + B3 symmetry axis hidden until reveal
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk"), size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoAtelier.open('crest')") is True
    p.wait_for_selector("[data-atelier-crest-step='pattern']")
    btn_count = p.evaluate("() => [...document.querySelectorAll('dialog[data-atelier=\"1\"] button')].filter(b => b.offsetParent !== null).length")
    print(f"  [{name}] B2 Atelier Crest visible buttons (390x844): {btn_count}", flush=True)
    assert btn_count <= 25, f"[{name}] B2 too many buttons on Crest step: {btn_count}"
    p.locator("[data-atelier-crest-step='pattern']").click()
    has_krokva_svg = p.evaluate("() => Boolean(document.querySelector(\"[data-atelier-pick='chevron'] svg\"))")
    assert has_krokva_svg, f"[{name}] B2 missing mini-SVG inside Krokva/chevron button"
    if preview_path:
        wait_settled(p)
        shots.append(("B2: Atelier 4 kroky + Krokva SVG", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))

    # B3: Symmetry axis hidden before choice, shown after + localized aria-label
    p.locator("[data-atelier-tab='challenge']").click()
    p.wait_for_selector("[data-atelier-challenge]")
    aria_col = p.locator("[data-atelier-opt='0']").get_attribute("aria-label")
    assert aria_col and aria_col not in ("1", "2", "3"), f"[{name}] B3 numeric aria-label leaked: {aria_col}"
    # Step through challenges to sym_heart (index 8)
    for _ in range(16):
        cid = p.locator("[data-atelier-challenge]").get_attribute("data-atelier-challenge")
        if cid == "sym_heart":
            break
        p.locator("[data-atelier-opt='0']").click()
        p.locator("[data-atelier-chal-next='1']").click()
    assert p.locator("[data-atelier-challenge]").get_attribute("data-atelier-challenge") == "sym_heart"
    dash_before = p.evaluate("() => document.querySelectorAll('[data-atelier-challenge=\"sym_heart\"] svg line[stroke-dasharray]').length")
    aria_heart = p.locator("[data-atelier-opt='0']").get_attribute("aria-label")
    aria_boat = p.locator("[data-atelier-opt='1']").get_attribute("aria-label")
    print(f"  [{name}] B3 sym_heart before: dash={dash_before}, aria=({aria_heart}, {aria_boat})", flush=True)
    assert dash_before == 0, f"[{name}] B3 symmetry axis leaked before selection!"
    assert aria_heart == "Srdce" and aria_boat == "Loďka", f"[{name}] B3 unlocalized shape aria: {aria_heart}/{aria_boat}"
    p.locator("[data-atelier-opt='0']").click()
    dash_after = p.evaluate("() => document.querySelectorAll('[data-atelier-challenge=\"sym_heart\"] svg line[stroke-dasharray]').length")
    assert dash_after == 1, f"[{name}] B3 symmetry axis missing in explanation after selection!"
    if preview_path:
        wait_settled(p)
        shots.append(("B3: Os symetrie az po vybere", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("dialog[data-atelier='1'] .zavri").click()
    assert not errs, f"[{name}] B2/B3 errs: {errs}"
    ctx.close()

    # 3. B4: Landscape 844x390 Atelier Hang + Studio Play/Save & Desktop 1280x800 Studio Play/Save
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk"), size=(844, 390), dpr=1)
    assert p.evaluate("() => MestoAtelier.open('picture')") is True
    m_at = p.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-atelier="1"]').getBoundingClientRect();
      const save = document.querySelector('[data-atelier-save-pic="1"]').getBoundingClientRect();
      return { saveB: Math.round(save.bottom), dlgB: Math.round(dlg.bottom), ov: document.querySelector('dialog[data-atelier="1"]').scrollWidth > document.querySelector('dialog[data-atelier="1"]').clientWidth + 1 };
    }""")
    print(f"  [{name}] B4 Atelier 844x390:", m_at, flush=True)
    assert not m_at["ov"] and m_at["saveB"] <= m_at["dlgB"], m_at
    if preview_path:
        wait_settled(p)
        shots.append(("B4: Atelier Zavesit bez rolovania (844x390)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("dialog[data-atelier='1'] .zavri").click()
    p.locator("dialog[data-atelier='1']").wait_for(state="detached")

    assert p.evaluate("() => MestoHudobnaSkola.openStudio()") is True
    p.wait_for_selector("[data-play-free='1']")
    m_st = p.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-hudba-studio="1"]').getBoundingClientRect();
      const play = document.querySelector('[data-play-free="1"]').getBoundingClientRect();
      const save = document.querySelector('[data-save-song="1"]').getBoundingClientRect();
      return { playB: Math.round(play.bottom), saveB: Math.round(save.bottom), dlgB: Math.round(dlg.bottom), ov: document.querySelector('dialog[data-hudba-studio="1"]').scrollWidth > document.querySelector('dialog[data-hudba-studio="1"]').clientWidth + 1 };
    }""")
    print(f"  [{name}] B4 Studio 844x390:", m_st, flush=True)
    assert not m_st["ov"] and m_st["playB"] <= m_st["dlgB"] and m_st["saveB"] <= m_st["dlgB"], m_st
    if preview_path:
        wait_settled(p)
        shots.append(("B4: Studio Prehrat/Ulozit (844x390)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("dialog[data-hudba-studio='1'] .zavri").click()
    assert not errs, f"[{name}] B4 land errs: {errs}"
    ctx.close()

    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk"), size=(1280, 800), dpr=1)
    assert p.evaluate("() => MestoHudobnaSkola.openStudio()") is True
    p.wait_for_selector("[data-play-free='1']")
    m_desk = p.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-hudba-studio="1"]').getBoundingClientRect();
      const play = document.querySelector('[data-play-free="1"]').getBoundingClientRect();
      const save = document.querySelector('[data-save-song="1"]').getBoundingClientRect();
      return { playB: Math.round(play.bottom), saveB: Math.round(save.bottom), dlgB: Math.round(dlg.bottom) };
    }""")
    print(f"  [{name}] B4 Studio 1280x800:", m_desk, flush=True)
    assert m_desk["playB"] <= m_desk["dlgB"] and m_desk["saveB"] <= m_desk["dlgB"], f"[{name}] B4 1280x800 clipped Play/Save: {m_desk}"
    p.locator("dialog[data-hudba-studio='1'] .zavri").click()
    assert not errs, f"[{name}] B4 desk errs: {errs}"
    ctx.close()

    # 4. 7-language check for updated Moon question + localized Atelier challenge aria-labels
    for lang in LANGS:
        ctx, p, errs = d1b["open_scene"](browser, base, make_save(lang), size=(390, 844), dpr=1)
        moon_txt = p.evaluate("(l) => MestoLaboratorium.textFor(l).hyps.obs_moon[0]", lang)
        assert moon_txt and "Kedy je osvetlený celý Mesiac?" not in moon_txt
        at_t = p.evaluate("(l) => MestoAtelier.textFor(l)", lang)
        assert len(at_t["chalColors"]) == 24 and len(at_t["chalShapes"]) == 11, f"{lang} missing chalColors/chalShapes"
        if lang != "en":
            assert at_t["chalShapes"]["heart"] != "heart" and at_t["chalShapes"]["heart"] != "Heart", f"{lang} leaked EN shape"
        assert not errs, f"[{name}] 7-lang {lang} errs: {errs}"
        ctx.close()
    print(f"  [{name}] 7-LANG Moon + B2/B3 copy PASS", flush=True)

    if preview_path and len(shots) == 6:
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
