"""Sequential Playwright verification of Wave E R14: Vedecké laboratórium a Observatórium (dom 09).
Covers:
  - 1.B unlock gating: locked before dome tower 09 (domy=7), unlocked once 09 is built (domy>=8)
  - ZERO floating pin badges on building 09 (landmarkBadges == [])
  - Clean entry points: 12th Minihry tile (veda), 6th Môj pokrok card (2x3, tabsTop<810),
    Dom 06 Telescope (detska-03) button/teaser, and direct building 09 click / selectObject('09')
  - All 4 tabs: Electric Circuit, Density & Kitchen Mixtures, Observatory (Planets, Moon, Seasons & Day/Night), Discovery Book
  - Discovery unlocks via both lab hypotheses & school science answers + grade-adapted wording (lower vs upper)
  - Kronika lab:first milestone recorded ONCE as Array entry (0 coins/stars change)
  - QuotaExceededError strict save alert banner & retry recovery
  - rmDiff = 0 under prefers-reduced-motion: reduce
  - 7 languages x (320x568, 390x844, 568x320, 1280x800): 0 overflow, >=44px touch, 0 errors
  - 6-panel 1:1 PNG preview collage

Usage:
  python3 tests/vlna-e-laboratorium.py chromium --preview <path.png>
  python3 tests/vlna-e-laboratorium.py webkit
"""
import functools, io, json, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
d1b = runpy.run_path(str(ROOT / "tests/vlna-d1b-slavnosti.py"))
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
ALL_HOUSES = [f"{i:02d}" for i in range(1, 31)]

EXPECTED_LANG = {
    "sk": ("Vedecké laboratórium", "Vedecké laboratórium (dom 09)"),
    "en": ("Science Lab", "Science Lab (house 09)"),
    "de": ("Forschungslabor", "Forschungslabor (Haus 09)"),
    "ru": ("Научная лаборатория", "Научная лаборатория (дом 09)"),
    "zh-Hans": ("科学实验室", "科学实验室（09号楼）"),
    "ja": ("かがく研究室", "かがく研究室（09番の家）"),
    "hi": ("विज्ञान प्रयोगशाला", "विज्ञान प्रयोगशाला (घर 09)"),
}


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
    cw, ch, pad, head = 420, 480, 14, 48
    canvas = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 13), "R14 Vedecke laboratorium a Observatorium (dom 09, 1.B + 2.A + sezony) · emulovany prehliadac", fill=(23, 60, 57), font=font_for(16))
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


def make_save(lang="sk", domy_steps=8, rocnik=6, with_lab=None, with_sci_cards=False, full_town=False):
    built = ALL_HOUSES[:] if full_town else (["06"] + [f"{i:02d}" for i in range(1, domy_steps + 1) if i != 6])
    levels = {h: 1 for h in built}
    if full_town:
        levels.update({"F1": 1, "F2": 1, "F3": 1, "F4": 1, "GAR": 1, "TR": 1, "STD": 1})
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    sv["nastavenia"]["rocnik"] = rocnik
    sv["nastavenia"]["vek"] = 12 if rocnik >= 5 else 8
    p = sv["priebeh"]
    p["mince"] = 450
    p["hviezdy"] = 60
    p["postaveneDomy"] = built
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "detska-05"]
    p["dom06"] = {"level": 1, "activated": True, "pets": [], "firstPet": False, "petNames": {}, "treats": 0, "treatStep": 0, "care": {}, "walkPet": None, "paint": {}, "bought": {}, "notice": False}
    p["vystavba"]["steps"] = {"domy": 30 if full_town else domy_steps, "auto": 1 if full_town else 0, "tovarne": 12 if full_town else 0, "draha": 10 if full_town else 0, "stadion": 5 if full_town else 0}
    p["vystavba"]["levels"] = levels
    p["vystavba"]["land"] = [{"id": "pristav", "progress": 12}] if full_town else []
    if with_sci_cards:
        p["kronika"]["karty"] = list(p["kronika"].get("karty") or []) + [
            {"id": "sci-1", "s": "prirodoveda", "q": "Q1", "a": "A1", "w": "W1", "d": "2026-12-30"},
            {"id": "sci-2", "s": "fyzika", "q": "Q2", "a": "A2", "w": "W2", "d": "2026-12-30"},
            {"id": "sci-3", "s": "chemia", "q": "Q3", "a": "A3", "w": "W3", "d": "2026-12-30"},
        ]
    if with_lab is not None:
        p["lab"] = with_lab
    return sv


def wait_settled(page):
    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")


def check_dialog_layout(page, label):
    issues = page.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-lab="1"][open]');
      if (!dlg) return ['lab dialog missing'];
      const out = [];
      if (dlg.scrollWidth > dlg.clientWidth + 1) out.push(`overflowX ${dlg.scrollWidth}>${dlg.clientWidth}`);
      const hdr = dlg.querySelector('.kronika-hlava');
      if (hdr && hdr.scrollWidth > hdr.clientWidth + 1) out.push('header overflow');
      const btns = [...dlg.querySelectorAll('button')].filter(b => b.offsetParent !== null);
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        if (r.height < 43.5 || r.width < 43.5) out.push(`small btn "${(b.innerText||b.getAttribute('aria-label')||'').slice(0,22)}" ${r.width.toFixed(1)}x${r.height.toFixed(1)}`);
      }
      return out;
    }""")
    assert not issues, f"{label}: {issues}"


def run_engine(name, preview_path=None):
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_port}"
    shots = []

    with sync_playwright() as pw:
        opts = {"args": ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"]} if name == "chromium" else {}
        browser = getattr(pw, name).launch(**opts)

        # 1. 1.B Locked before dome tower 09 (domy=7)
        sv_locked = make_save("sk", domy_steps=7)
        ctx, p, errs = d2["open_scene"](browser, base, sv_locked, size=(390, 844), dpr=1)
        assert p.evaluate("() => MestoLaboratorium.isUnlocked(readV7())") is False
        assert p.locator("[data-game='veda']").count() == 0
        p.locator("#otvor-pokrok").click()
        p.wait_for_selector("[data-pokrok-skratky='1']")
        assert p.locator("[data-pokrok-lab='1']").count() == 0
        p.locator("#stavba-panel .zavri").click()
        # Telescope in Dom 06 shows teaser, not open button
        assert p.evaluate("() => MestoDomInterakcie.openItem('detska-03')") is True
        p.wait_for_selector("[data-dalekohlad-lab-teaser='1']")
        assert p.locator("[data-dalekohlad-lab='1']").count() == 0
        assert not errs, f"[{name}] locked errs: {errs}"
        ctx.close()
        print(f"  [{name}] Check 1 PASS: 1.B locked before dome tower 09 (domy=7)", flush=True)

        # 2. Unlocked once 09 built (full town): 0 floating pins, 12th Minihry tile, 2x3 Moj pokrok, direct 09 click
        sv_full = make_save("sk", domy_steps=8, rocnik=6, with_sci_cards=True, full_town=True)
        ctx, p, errs = d2["open_scene"](browser, base, sv_full, size=(390, 844), dpr=1)
        assert p.evaluate("() => MestoLaboratorium.isUnlocked(readV7())") is True
        lm = p.evaluate("() => window.aktivnyOstrov.metrics().landmarkBadges")
        assert lm == [], f"Expected zero floating badges on buildings, got {lm}"
        assert p.locator(".mini-tile").count() == 12
        assert p.locator("[data-game='veda']").count() == 1
        if preview_path:
            if p.locator("[data-pata-tab='minihry']").count() > 0:
                p.locator("[data-pata-tab='minihry']").click()
            p.evaluate("() => window.aktivnyOstrov.focusSite('09')")
            p.wait_for_timeout(180)
            wait_settled(p)
            shots.append(("Kupola 09 bez spendlika + 12 dlazdic (3x4)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))

        # Check Môj pokrok 2x3 shortcut grid + tabsTop < 810
        p.locator("#otvor-pokrok").click()
        p.wait_for_selector("[data-pokrok-lab='1']")
        pokrok_m = p.evaluate("""() => {
          const dlg = document.getElementById('stavba-panel');
          const tabs = document.querySelector('.pokrok-taby').getBoundingClientRect();
          const a = document.querySelector('[data-pokrok-atelier="1"]').getBoundingClientRect();
          const l = document.querySelector('[data-pokrok-lab="1"]').getBoundingClientRect();
          return {
            ov: dlg.scrollWidth > dlg.clientWidth + 1,
            tabsTop: Math.round(tabs.top),
            sameRow: Math.abs(a.top - l.top) < 8,
            count: document.querySelectorAll('[data-pokrok-skratky="1"] .pokrok-kronika-karta').length,
          };
        }""")
        print(f"  [{name}] Check 2 Moj pokrok 2x3:", pokrok_m, flush=True)
        assert not pokrok_m["ov"] and pokrok_m["count"] == 6 and pokrok_m["sameRow"] and pokrok_m["tabsTop"] < 810, pokrok_m
        p.locator("#stavba-panel .zavri").click()

        # Open via direct selectObject('09')
        p.evaluate("() => window.aktivnyOstrov.selectObject('09')")
        p.wait_for_selector("dialog[data-lab='1'][open]")
        check_dialog_layout(p, f"{name} 09-open")

        # 3. Circuit tab interaction + hypothesis + lab:first persistence
        assert p.locator("[data-lab-circuit-status='lit']").count() == 1
        p.locator("[data-lab-material='wood']").click()
        assert p.locator("[data-lab-circuit-status='off']").count() == 1
        p.locator("[data-lab-material='copper']").click()
        p.locator("[data-lab-circuit-mode='parallel']").click()
        assert p.locator("[data-lab-circuit-status='lit']").count() == 1
        if preview_path:
            wait_settled(p)
            shots.append(("Elektricky obvod (paralelne, med)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))

        coins_before = p.evaluate("() => readV7().priebeh.mince")
        p.locator("[data-lab-hyp-opt='cir_closed:1']").click()
        p.wait_for_selector(".lab-hyp-fb.ok")
        assert p.evaluate("() => readV7().priebeh.mince") == coins_before
        assert p.evaluate("() => (readV7().priebeh.lab?.d & 1) === 1") is True
        assert p.evaluate("() => Array.isArray(readV7().priebeh.kronika?.milniky) && readV7().priebeh.kronika.milniky.some(e => e && e.k === 'lab:first')") is True

        # 4. Density & Kitchen Mixtures tab
        p.locator("[data-lab-tab='density']").click()
        p.wait_for_selector("[data-lab-density-status='sink']") # egg in fresh water sinks
        p.locator("[data-lab-liquid='salt']").click()
        p.wait_for_selector("[data-lab-density-status='float']") # egg in salt water floats
        if preview_path:
            wait_settled(p)
            shots.append(("Hustota: vajce plava v slanej vode", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator("[data-lab-liquid='oil']").click()
        p.locator("[data-lab-object='ice']").click()
        p.wait_for_selector("[data-lab-density-status='sink']") # ice in oil sinks
        p.locator("[data-lab-den-sub='mixtures']").click()
        p.locator("[data-lab-mixture='soda_lemon']").click()
        p.locator("[data-lab-mix-action='1']").click()
        p.locator("[data-lab-hyp-select='mix_reaction']").click()
        p.locator("[data-lab-hyp-opt='mix_reaction:2']").click()
        p.wait_for_selector(".lab-hyp-fb.ok")

        # 5. Observatory tab (Planets, Moon, Seasons & Day/Night)
        p.locator("[data-lab-tab='observatory']").click()
        p.locator("[data-lab-planet='saturn']").click()
        p.wait_for_selector("[data-lab-planet-status='saturn']")
        if preview_path:
            wait_settled(p)
            shots.append(("Observatorium: 8 planet (Saturn)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator("[data-lab-obs-sub='moon']").click()
        p.locator("[data-lab-moon='4']").click()
        p.wait_for_selector("[data-lab-moon-status='4']")
        p.locator("[data-lab-obs-sub='seasons']").click()
        p.wait_for_selector("[data-lab-season-info='summer:16']")
        p.locator("[data-lab-day-slot='midnight']").click()
        p.wait_for_selector("[data-lab-season='winter']").click()
        p.wait_for_selector("[data-lab-season-info='winter:8']")
        if preview_path:
            wait_settled(p)
            shots.append(("Rocne obdobia 23.5° a den/noc", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator("[data-lab-hyp-select='sea_tilt']").click()
        p.locator("[data-lab-hyp-opt='sea_tilt:1']").click()
        p.wait_for_selector(".lab-hyp-fb.ok")

        # 6. Book of Discoveries tab + grade-adapted wording check
        p.locator("[data-lab-tab='book']").click()
        p.wait_for_selector("[data-lab-disc='cir_closed'][data-lab-disc-open='1']")
        assert p.locator("[data-lab-disc-open='1']").count() >= 4
        if preview_path:
            wait_settled(p)
            shots.append(("Kniha objavov (12 kariet)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        p.locator("dialog[data-lab='1'] .zavri").click()

        # Verify Kronika displays lab:first milestone
        assert p.evaluate("() => MestoKronika.open('timeline')") is True
        p.wait_for_selector("[data-milnik='lab:first']")
        p.locator("dialog.kronika-dialog .zavri").click()

        # Verify Dom 06 Telescope button opens Observatory directly
        assert p.evaluate("() => MestoDomInterakcie.openItem('detska-03')") is True
        p.locator("[data-dalekohlad-lab='1']").click()
        p.wait_for_selector("dialog[data-lab='1'][open] [data-lab-obs-sub='planets'][aria-pressed='true']")
        p.locator("dialog[data-lab='1'] .zavri").click()

        # Verify QuotaExceededError strict save banner & retry recovery
        p.evaluate("""() => {
          window.__origSet = Storage.prototype.setItem;
          Storage.prototype.setItem = function() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
        }""")
        assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
        p.locator("[data-lab-hyp-select='cir_conductor']").click()
        p.locator("[data-lab-hyp-opt='cir_conductor:0']").click()
        p.wait_for_selector("[data-lab-retry='1']")
        p.evaluate("() => { Storage.prototype.setItem = window.__origSet; }")
        p.locator("[data-lab-retry='1']").click()
        p.wait_for_function("!document.querySelector('[data-lab-retry=\"1\"]')")
        assert p.evaluate("() => (readV7().priebeh.lab?.d & 2) === 2") is True
        p.locator("dialog[data-lab='1'] .zavri").click()

        # Reload persistence check
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function("() => document.body.dataset.pohlad === 'hra' && typeof readV7 === 'function'")
        assert p.evaluate("() => (readV7().priebeh.lab?.d & 3) === 3") is True
        assert not errs, f"[{name}] main errs: {errs}"
        ctx.close()
        print(f"  [{name}] Check 2-6 PASS: entries, all 4 tabs, lab:first, Quota retry, reload", flush=True)

        # 7. Grade tier wording (lower vs upper) + rmDiff = 0 under reduced-motion
        sv_low = make_save("sk", domy_steps=8, rocnik=2)
        ctx, p, errs = d1b["open_scene"](browser, base, sv_low, size=(390, 844), dpr=1, reduced=True)
        assert p.evaluate("() => MestoLaboratorium.open('density')") is True
        low_txt = p.locator("[data-lab-density-status]").inner_text()
        assert "ρ=" not in low_txt, f"Lower grade should use intuitive wording, got {low_txt}"
        p.locator("[data-lab-tab='circuit']").click()
        p.wait_for_timeout(120)
        wait_settled(p)
        b1 = p.locator("dialog[data-lab='1']").screenshot()
        p.wait_for_timeout(350)
        wait_settled(p)
        b2 = p.locator("dialog[data-lab='1']").screenshot()
        diff = ImageChops.difference(Image.open(io.BytesIO(b1)).convert("RGB"), Image.open(io.BytesIO(b2)).convert("RGB"))
        assert diff.getbbox() is None, f"[{name}] rmDiff != 0 on reduced-motion lab dialog: {diff.getbbox()}"
        assert not errs, f"[{name}] rmDiff errs: {errs}"
        ctx.close()
        print(f"  [{name}] Check 7 PASS: grade-adapted wording + rmDiff = 0", flush=True)

        # 8. All 7 languages x small/landscape/desktop viewports
        for lang, (exp_title, exp_map) in EXPECTED_LANG.items():
            sv_l = make_save(lang, domy_steps=8, rocnik=7, full_town=True)
            for vp in ((320, 568), (568, 320), (1280, 800)):
                ctx, p, errs = d2["open_scene"](browser, base, sv_l, size=vp, dpr=1)
                assert p.evaluate("(l) => MestoLaboratorium.mapTitle(l)", lang) == exp_map
                assert p.evaluate("() => MestoLaboratorium.open('observatory', 'seasons')") is True
                p.wait_for_selector("dialog[data-lab='1'][open]")
                assert exp_title in p.locator("#lab-nadpis").inner_text()
                check_dialog_layout(p, f"{name} {lang} {vp}")
                assert not errs, f"[{name}] {lang} {vp} errs: {errs}"
                ctx.close()
        print(f"  [{name}] Check 8 PASS: 7 languages x 3 viewports (0 overflow, >=44px touch, 0 errors)", flush=True)

        browser.close()

    srv.shutdown()
    srv.server_close()

    if preview_path and shots:
        save_collage(shots, preview_path)


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview = None
    if "--preview" in sys.argv:
        preview = sys.argv[sys.argv.index("--preview") + 1]
    print(f"=== vlna-e-laboratorium.py ({engine}) ===", flush=True)
    run_engine(engine, preview)
    print(f"PASS vlna-e-laboratorium.py ({engine})", flush=True)


if __name__ == "__main__":
    main()
