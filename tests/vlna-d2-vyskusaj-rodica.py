"""Sequential Playwright verification of R12 (Vlna D2: 'Vyskúšaj rodiča / súrodenca').
Usage:
  python3 tests/vlna-d2-vyskusaj-rodica.py chromium --preview <path.png>
  python3 tests/vlna-d2-vyskusaj-rodica.py webkit
"""
import functools, io, json, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
JAZYK_MAP = {"sk": "sk", "en": "en", "de": "en", "ru": "en", "zh-Hans": "en", "ja": "en", "hi": "en"}
LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""

SK_LEAKS = ["Vyskúšaj rodiča", "Diplom malého učiteľa", "Vybrať 3 náhodne", "Späť do mesta"]
EN_LEAKS = ["Quiz a parent", "Little Teacher Diploma", "Pick 3 randomly", "Back to town"]

SAMPLE_CARDS = [
    {"id": "q1", "s": "matematika", "q": "Koľko je 7 × 8?", "a": "56", "w": "Sedemkrát osem je päťdesiatšesť.", "l": "sk", "d": "2026-12-28"},
    {"id": "q2", "s": "prirodoveda", "q": "Ktorá planéta je najbližšie k Slnku?", "a": "Merkúr", "w": "Merkúr je prvá planéta od Slnka.", "l": "sk", "d": "2026-12-29"},
    {"id": "q3", "s": "slovencina", "q": "Aké je hlavné mesto Slovenska?", "a": "Bratislava", "w": "Bratislava leží na rieke Dunaj.", "l": "sk", "d": "2026-12-29"},
    {"id": "q4", "s": "logika", "q": "Čo je ťažšie: 1 kg peria alebo 1 kg železa?", "a": "Rovnako ťažké", "w": "Obe majú hmotnosť presne 1 kilogram.", "l": "sk", "d": "2026-12-30"},
    {"id": "q5", "s": "anglictina", "q": "Čo znamená anglické slovo butterfly?", "a": "motýľ", "w": "Butterfly znamená po slovensky motýľ.", "l": "sk", "d": "2026-12-30"},
    {"id": "q6", "s": "matematika", "q": "Koľko minút má pol druha hodiny?", "a": "90 minút", "w": "60 + 30 sa rovná 90 minút.", "l": "sk", "d": "2026-12-31"},
]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(lang_code="sk", cards=None, conquered=None, milestones=None):
    return {
        "verzia": 7,
        "revizia": 1,
        "nastavenia": {
            "jazyk": JAZYK_MAP[lang_code],
            "jazykRozhrania": lang_code,
            "zvuk": False,
            "hudba": False,
            "zvolenyJazyk": True,
            "vek": 10,
            "rocnik": 4,
        },
        "odpovedK02": None,
        "cakajuce": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "posledne": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "priebeh": {
            "prvyDom": None,
            "hviezdy": 42,
            "mince": 320,
            "postaveneDomy": ["06", "01"],
            "denneOdmeny": {"datum": "2026-12-31", "mince": 30, "kroky": 2},
            "spolocnyBonus": {"pocet": 0, "migrovane": True},
            "mix": {"order": 0, "cycle": [], "last": None, "repairs": [], "feedback": None},
            "veci": [],
            "dom06": {"level": 1, "activated": False, "pets": [], "firstPet": False},
            "vystavba": {
                "steps": {"domy": 1, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0},
                "partial": {}, "district": {}, "levels": {"06": 1}, "land": [],
                "carUp": 0, "permitsUsed": 0, "vouchersUsed": 0, "grade": "lower",
                "tasks": {"math": 25, "factory": 0, "chemistry": 0, "repeats": 0, "fixes": 1, "streak": 0, "runs": 0, "badges": []},
                "subjects": {},
            },
            "kronika": {
                "milniky": list(milestones or []),
                "pokorene": list(conquered or []),
                "karty": list(cards if cards is not None else SAMPLE_CARDS),
            },
        },
    }


def open_scene(browser, base, save, size=(390, 844), dpr=2):
    errors = []
    ctx = browser.new_context(
        viewport={"width": size[0], "height": size[1]},
        device_scale_factor=dpr,
        is_mobile=True,
        has_touch=True,
        locale="sk-SK",
        timezone_id="Europe/Bratislava",
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None)
    p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p.clock.set_fixed_time("2026-12-31T10:00:00Z")
    p.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """)
    p.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    p.wait_for_function(READY)
    p.wait_for_timeout(160)
    return ctx, p, errors


def font_for(size):
    for fp in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def save_collage(shots, out_path):
    # 2x2 grid of 390x844 mobile screenshots
    cw, ch, pad, head = 370, 680, 18, 42
    canvas = Image.new("RGB", (cw * 2 + pad * 3, ch * 2 + pad * 3 + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    ft = font_for(15)
    fl = font_for(13)
    draw.text((pad, 12), "R12 · Vyskúšaj rodiča / súrodenca · Mobil 390×844 (emulovaný prehliadač)", fill=(23, 60, 57), font=ft)
    for i, (label, img) in enumerate(shots):
        col, row = i % 2, i // 2
        x = pad + col * (cw + pad)
        y = head + pad + row * (ch + pad)
        draw.rectangle([x, y, x + cw, y + ch], fill=(255, 250, 240), outline=(46, 111, 104), width=2)
        draw.text((x + 8, y + 5), label, fill=(23, 60, 57), font=fl)
        cp = img.copy()
        cp.thumbnail((cw - 12, ch - 32), Image.Resampling.LANCZOS)
        canvas.paste(cp, (x + (cw - cp.width) // 2, y + 26 + (ch - 32 - cp.height) // 2))
    canvas.save(out_path, format="PNG")
    print(f"Saved preview PNG: {out_path} {canvas.size}", flush=True)


def run_browser(browser, name, base, preview_path=None):
    print(f"START {name} {browser.version} VLNA-D2", flush=True)
    shots = []

    # Check 1 (Choice 1.A): < 3 saved cards shows gentle 2/3 state in Môj pokrok & Kronika, cannot open
    ctx, p, errs = open_scene(browser, base, make_save("sk", cards=SAMPLE_CARDS[:2]))
    p.locator('#otvor-pokrok').click()
    p.wait_for_selector('[data-pokrok-rodic-kviz="1"]')
    btn_pokrok = p.locator('[data-pokrok-rodic-kviz="1"] button[data-open-rodic-kviz]')
    assert btn_pokrok.is_disabled(), f"{name}: expected disabled button with 2 cards"
    assert "2/3" in btn_pokrok.inner_text(), btn_pokrok.inner_text()
    p.locator("#stavba-panel .zavri, dialog[open] .zavri").first.click()
    p.wait_for_timeout(120)

    p.evaluate("() => MestoKronika.open('knowledge')")
    p.wait_for_selector('[data-kronika-rodic-kviz="1"]')
    btn_kronika = p.locator('[data-kronika-rodic-kviz="1"] button[data-open-rodic-kviz]')
    assert btn_kronika.is_disabled() and "2/3" in btn_kronika.inner_text()
    assert p.evaluate("() => MestoVyskusajRodica.open()") is False
    assert not errs, f"{name} Check 1 errs: {errs}"
    ctx.close()
    print(f"  Check 1 PASS ({name}): 2/3 gentle state in Môj pokrok & Kronika (1.A)", flush=True)

    # Check 2: Full 4-step flow from Môj pokrok + anti-peek + 2.B milestone + reload + 0-write repeat
    sv = make_save("sk", cards=SAMPLE_CARDS[1:], conquered=[SAMPLE_CARDS[0]])
    ctx, p, errs = open_scene(browser, base, sv)
    before_raw = p.evaluate("() => localStorage.getItem('mestecko-vedomosti-stav')")
    before_state = json.loads(before_raw)

    p.locator('#otvor-pokrok').click()
    p.wait_for_selector('[data-pokrok-rodic-kviz="1"] [data-open-rodic-kviz]')
    p.locator('[data-pokrok-rodic-kviz="1"] [data-open-rodic-kviz]').click()
    p.wait_for_selector("dialog.skuska-rodica[open]")
    p.wait_for_timeout(120)

    # Guest role + subject filter + manual pick 1 + random pick 3 -> start enabled
    p.locator('[data-guest-role="parent"]').click()
    assert p.locator("[data-rodic-spustit]").is_disabled()
    p.locator('[data-rodic-karta="q1"]').click()
    assert p.locator('[data-rodic-selected-count="1"]').count() == 1
    p.locator('[data-rodic-predmet="matematika"]').click()
    p.locator('[data-rodic-predmet="all"]').click()
    p.locator('[data-rodic-nahodne="1"]').click()
    assert p.locator('[data-rodic-selected-count="3"]').count() == 1
    # Re-select q1, q2, q3 explicitly so we know exact answers/explanations for anti-peek assertion
    p.locator('[data-rodic-nahodne="1"]').click()
    p.evaluate("""() => {
      for (const b of document.querySelectorAll('[data-rodic-karta][aria-pressed="true"]')) b.click();
      document.querySelector('[data-rodic-karta="q1"]').click();
      document.querySelector('[data-rodic-karta="q2"]').click();
      document.querySelector('[data-rodic-karta="q3"]').click();
    }""")
    p.wait_for_selector('[data-rodic-selected-count="3"]')
    if preview_path:
        shots.append(("1. Výber 3 otázok (dieťa vyberá)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))

    p.locator("[data-rodic-spustit]").click()
    expected_qa = [
        ("56", "Sedemkrát osem"),
        ("Merkúr", "prvá planéta"),
        ("Bratislava", "rieke Dunaj"),
    ]
    grades = ["ok", "ok", "almost"]
    for i, ((ans, why), gr) in enumerate(zip(expected_qa, grades)):
        p.wait_for_selector("[data-rodic-kviz-vratit]")
        guest_txt = p.locator("dialog.skuska-rodica").inner_text()
        assert ans not in guest_txt, f"{name} LEAK answer '{ans}' on guest step {i+1}: {guest_txt}"
        assert why not in guest_txt, f"{name} LEAK why '{why}' on guest step {i+1}: {guest_txt}"
        if preview_path and i == 1:
            shots.append(("2. Otázka pre hosťa (odpoveď skrytá)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator("[data-rodic-kviz-vratit]").click()

        p.wait_for_selector("[data-rodic-kviz-odhalit]")
        p.locator("[data-rodic-kviz-odhalit]").click()
        p.wait_for_selector(f'[data-rodic-kviz-hodnot="{gr}"]')
        check_txt = p.locator("dialog.skuska-rodica").inner_text()
        assert ans in check_txt and why in check_txt, f"{name} missing revealed ans/why on step {i+1}"
        if preview_path and i == 1:
            shots.append(("3. Kontrola učiteľa (odpoveď + Prečo)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator(f'[data-rodic-kviz-hodnot="{gr}"]').click()

    p.wait_for_selector('[data-rodic-kviz-milnik="1"]')
    assert "2/3" in p.locator("dialog.skuska-rodica .rodic-kviz-skore").inner_text()
    if preview_path:
        shots.append(("4. Diplom malého učiteľa + míľnik", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))

    after1_raw = p.evaluate("() => localStorage.getItem('mestecko-vedomosti-stav')")
    after1 = json.loads(after1_raw)
    assert after1["priebeh"]["mince"] == before_state["priebeh"]["mince"] == 320
    assert after1["priebeh"]["hviezdy"] == before_state["priebeh"]["hviezdy"] == 42
    assert after1["priebeh"]["denneOdmeny"] == before_state["priebeh"]["denneOdmeny"]
    assert after1["priebeh"]["vystavba"]["tasks"]["fixes"] == 1
    assert any(e["k"] == "teacher:first" for e in after1["priebeh"]["kronika"]["milniky"])

    # Repeat quiz -> MUST perform 0 v7 writes (exact same revizia & raw JSON!)
    p.locator("[data-rodic-kviz-znova]").click()
    p.wait_for_selector("[data-rodic-nahodne]")
    p.locator("[data-rodic-nahodne]").click()
    p.locator("[data-rodic-spustit]").click()
    for _ in range(3):
        p.wait_for_selector("[data-rodic-kviz-vratit]")
        p.locator("[data-rodic-kviz-vratit]").click()
        p.wait_for_selector("[data-rodic-kviz-odhalit]")
        p.locator("[data-rodic-kviz-odhalit]").click()
        p.wait_for_selector('[data-rodic-kviz-hodnot="ok"]')
        p.locator('[data-rodic-kviz-hodnot="ok"]').click()
    p.wait_for_selector("[data-rodic-kviz-zavriet]")
    assert p.locator('[data-rodic-kviz-milnik="1"]').count() == 0, f"{name}: milestone banner repeated"
    after2_raw = p.evaluate("() => localStorage.getItem('mestecko-vedomosti-stav')")
    assert after2_raw == after1_raw, f"{name}: 2nd quiz mutated v7!"

    # Reload and verify teacher:first in Kronika timeline
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY)
    p.evaluate("() => MestoKronika.open('timeline')")
    p.wait_for_selector('[data-milnik="teacher:first"]')
    assert "Malý učiteľ" in p.locator('[data-milnik="teacher:first"]').inner_text()
    assert not errs, f"{name} Check 2 errs: {errs}"
    ctx.close()
    print(f"  Check 2 PASS ({name}): 4-step flow, anti-peek, 2.B milestone once, 0-write repeat, reload OK", flush=True)

    # Check 3: Entry from Kronika -> Kniha vedomostí + fresh 2nd profile isolation
    ctx, p, errs = open_scene(browser, base, make_save("sk", cards=SAMPLE_CARDS))
    p.evaluate("() => MestoKronika.open('knowledge')")
    p.wait_for_selector('[data-kronika-rodic-kviz="1"] [data-open-rodic-kviz]')
    p.locator('[data-kronika-rodic-kviz="1"] [data-open-rodic-kviz]').click()
    p.wait_for_selector("dialog.skuska-rodica[open]")
    p.locator("dialog.skuska-rodica .zavri").click()
    assert p.evaluate("() => !MestoKronika.buildTimeline({ priebeh: { prvyDom: null, kronika: { milniky: [] } } }).some(e => e.key === 'teacher:first')")
    assert not errs, f"{name} Check 3 errs: {errs}"
    ctx.close()
    print(f"  Check 3 PASS ({name}): Kronika entry & profile isolation OK", flush=True)

    # Check 4: 7 languages x 2 viewports (390x844 & 844x390), 0 overflow, >= 44px, 0 leaks
    for lang in LANGS:
        for sz in ((390, 844), (844, 390)):
            ctx, p, errs = open_scene(browser, base, make_save(lang, cards=SAMPLE_CARDS), size=sz, dpr=1)
            p.evaluate("() => MestoVyskusajRodica.open()")
            p.wait_for_selector("dialog.skuska-rodica[open]")
            info = p.evaluate("""() => {
              const dlg = document.querySelector('dialog.skuska-rodica');
              const btns = [...dlg.querySelectorAll('button.rodic-kviz-btn')];
              return {
                text: dlg.innerText,
                overflow: dlg.scrollWidth - dlg.clientWidth,
                minH: Math.min(...btns.map(b => b.getBoundingClientRect().height)),
              };
            }""")
            assert info["overflow"] <= 1, f"{name} {lang} {sz} overflow: {info['overflow']}"
            assert info["minH"] >= 43.5, f"{name} {lang} {sz} btn < 44px: {info['minH']}"
            if lang != "sk":
                for leak in SK_LEAKS:
                    assert leak not in info["text"], f"{name} {lang} SK leak: {leak}"
            if lang != "en":
                for leak in EN_LEAKS:
                    assert leak not in info["text"], f"{name} {lang} EN leak: {leak}"
            assert not errs, f"{name} {lang} {sz} errs: {errs}"
            ctx.close()
    print(f"  Check 4 PASS ({name}): 7 languages x 2 viewports clean (0 overflow, >=44px, 0 leaks)", flush=True)

    if preview_path and len(shots) == 4:
        save_collage(shots, preview_path)
    print(f"PASS {name} VLNA-D2", flush=True)


def main():
    args = sys.argv[1:]
    browser_name = args[0] if args and not args[0].startswith("--") else "chromium"
    preview_path = args[args.index("--preview") + 1] if "--preview" in args else None
    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    try:
        with sync_playwright() as pw:
            br = getattr(pw, browser_name).launch()
            try:
                run_browser(br, browser_name, base, preview_path)
            finally:
                br.close()
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
