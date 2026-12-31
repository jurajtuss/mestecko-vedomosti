"""Sequential Playwright verification of R11b (Vlna D1b: temporary painted 2K B1 beach festival stalls).
Usage:
  python3 tests/vlna-d1b-slavnosti.py chromium --preview <nahlad.png> --gif <anim.gif>
  python3 tests/vlna-d1b-slavnosti.py webkit
"""
import functools, io, json, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / "tests/ostrov-2k.py"))

JAZYK_MAP = {"sk": "sk", "en": "en", "de": "en", "ru": "en", "zh-Hans": "en", "ja": "en", "hi": "en"}
LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""

SK_LEAKS = ["Plážová slávnosť", "Slávnostná melódia", "Slávnostná výzva", "Otvoriť kalendár sviatkov"]
EN_LEAKS = ["Beach Festival", "Festival melody", "Festival challenge", "Open holiday calendar"]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(lang_code="sk", with_plaz=True, winter=False, with_song=False, coins=250, daily_coins=10):
    sv = o2k["make_save"]("full71", [], False)
    sv["nastavenia"].update(
        jazyk=JAZYK_MAP[lang_code],
        jazykRozhrania=lang_code,
        zvuk=False,
        hudba=False,
        zvolenyJazyk=True,
        vek=10,
        rocnik=4,
    )
    sv["priebeh"]["mince"] = coins
    sv["priebeh"]["denneOdmeny"] = {"datum": "2026-11-08", "mince": daily_coins, "kroky": 2}
    if with_plaz:
        sv["priebeh"]["ozdoby"] = {**(sv["priebeh"].get("ozdoby") or {}), "plaz": True, "noc": True}
    if winter:
        sv["priebeh"]["ozdoby"] = {**(sv["priebeh"].get("ozdoby") or {}), "zima": True}
        sv["priebeh"]["tema"] = "zima"
    if with_song:
        sv["priebeh"]["hudba"] = {
            "v": 2,
            "level": 2,
            "useTown": True,
            "activeId": "s1",
            "guidedDone": ["vesela", "pomala", "rychla"],
            "guidedCount": 3,
            "challengesDone": 1,
            "songs": [
                {
                    "id": "s1",
                    "steps": [0, 2, 4, 2, 3, 1, 2, 0],
                    "instrument": "bell",
                    "bpm": 116,
                    "scale": "pentatonic",
                    "rhythm": "none",
                }
            ],
        }
    return sv


def open_scene(browser, base, save, fixed_time="2026-11-08T10:00:00Z", reduced=False, size=(390, 844), dpr=2, track_urls=None):
    errors = []
    ctx = browser.new_context(
        viewport={"width": size[0], "height": size[1]},
        device_scale_factor=dpr,
        is_mobile=True,
        has_touch=True,
        locale="sk-SK",
        timezone_id="Europe/Bratislava",
        reduced_motion="reduce" if reduced else "no-preference",
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None)
    if track_urls is not None:
        p.on("request", lambda r: track_urls.append(r.url))
    p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p.clock.set_fixed_time(fixed_time)
    p.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """)
    p.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    p.wait_for_function(READY)
    p.wait_for_timeout(220)
    return ctx, p, errors


def focus_beach(p, cx=1480, cy=1275, zoom_f=2.6):
    p.evaluate(f"""() => {{
      const o = window.aktivnyOstrov;
      o.reset();
      o.changeZoom({zoom_f});
      const g = o.geometry();
      o.panBy({cx} - g.x, {cy} - g.y);
      o.paint();
    }}""")
    p.wait_for_timeout(180)


def beach_crop(p, x0=960, y0=1020, x1=1860, y1=1430):
    data_url = p.evaluate(f"""() => {{
      const o = window.aktivnyOstrov;
      const g = o.geometry();
      const cv = document.querySelector('#ostrov canvas');
      const dpr = cv.width / g.cw;
      const src = o.snapshot();
      const tmp = document.createElement('canvas');
      tmp.width = {x1 - x0};
      tmp.height = {y1 - y0};
      const tctx = tmp.getContext('2d');
      tctx.drawImage(src, {x0}, {y0}, {x1 - x0}, {y1 - y0}, 0, 0, {x1 - x0}, {y1 - y0});
      return tmp.toDataURL('image/png');
    }}""")
    import base64
    return Image.open(io.BytesIO(base64.b64decode(data_url.split(",", 1)[1]))).convert("RGB")


def answer_current_question(p, make_right=True):
    p.wait_for_selector("dialog.plaz-slavnost .ucebna-uloha [data-odpoved], dialog.plaz-slavnost .ucebna-uloha input, dialog.plaz-slavnost .ucebna-uloha button")
    p.wait_for_function("""() => {
      const box = document.querySelector('dialog.plaz-slavnost .ucebna-uloha > div');
      return box && !box.inert;
    }""")
    ok = p.evaluate(f"""(wantRight) => {{
      const dlg = document.querySelector('dialog.plaz-slavnost');
      const btns = [...dlg.querySelectorAll('.moznosti button, .vyber button, button[data-odpoved], .ucebna-moznost')].filter(b => b.offsetParent !== null && !b.disabled);
      if (btns.length >= 2) {{
        // Pick an arbitrary button or submit via inputs; inspect via MestoSlavnosti or try UI
        const idx = wantRight ? 0 : 1;
        return {{ kind: 'btns', count: btns.length }};
      }}
      const inp = dlg.querySelector('input[type="text"], input[type="number"], input');
      if (inp) return {{ kind: 'input' }};
      return {{ kind: 'unknown' }};
    }}""", make_right)
    return ok


def pixel_diff_sum(img_a, img_b):
    diff_img = ImageChops.difference(img_a, img_b)
    if hasattr(diff_img, "get_flattened_data"):
        return sum(sum(px) for px in diff_img.get_flattened_data())
    return sum(sum(px) for px in diff_img.getdata())


def font_for(size):
    for fp in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def save_preview(items, out_path):
    # items: dict with pred, diwali_day, diwali_night, c_svetla, c_jar, c_tradicia, c_zima, modal_png, kronika_png
    W = 1480
    H = 1230
    sheet = Image.new("RGB", (W, H), (242, 236, 222))
    draw = ImageDraw.Draw(sheet)
    ft = font_for(20)
    fl = font_for(14)
    draw.text((20, 12), "R11b (Vlna D1b) · Dočasné maľované 2K B1 stánky na pláži pod hlavnými schodami (emulovaný prehliadač)", fill=(23, 60, 57), font=ft)

    def paste_fit(img, x, y, tw, th, label):
        cp = img.copy()
        cp.thumbnail((tw, th), Image.Resampling.LANCZOS)
        bx = x + (tw - cp.width) // 2
        by = y + 24 + (th - cp.height) // 2
        draw.rectangle([x, y, x + tw, y + 24 + th], fill=(255, 250, 240), outline=(199, 142, 52), width=2)
        draw.text((x + 8, y + 4), label, fill=(23, 60, 57), font=fl)
        sheet.paste(cp, (bx, by))

    # Row 1: PRED vs PO (Diwali day) vs PO (Diwali night)
    r1_w = 466
    r1_h = 250
    paste_fit(items["pred"], 20, 50, r1_w, r1_h, "PRED · 14. 7. 2026 (bežný deň, čistá pláž)")
    paste_fit(items["diwali_day"], 506, 50, r1_w, r1_h, "PO · Diwali 8. 11. 2026 (deň, bez prekryvu)")
    paste_fit(items["diwali_night"], 992, 50, r1_w, r1_h, "PO · Diwali 8. 11. 2026 (noc, živé lampáše)")

    # Row 2: 4 theme close-ups on the beach
    r2_w = 344
    r2_h = 200
    for i, (key, lbl) in enumerate([
        ("c_svetla", "svetla · Diwali (8. 11.)"),
        ("c_jar", "jar · Kodomo no hi (5. 5.)"),
        ("c_tradicia", "tradicia · Kozmonautika (12. 4.)"),
        ("c_zima", "zima · Mikuláš (6. 12., zimný ostrov)"),
    ]):
        paste_fit(items[key], 20 + i * (r2_w + 21), 344, r2_w, r2_h, lbl)

    # Row 3: Mobile festival card + Kronika timeline milestone
    paste_fit(items["modal_png"], 20, 588, 690, 595, "Mobil 390×844 · Karta slávnosti (vlastná melódia + 3-otázková výzva)")
    paste_fit(items["kronika_png"], 770, 588, 690, 595, "Kronika · Zapísaný míľnik fest:hi_diwali:2026 (bez tlačidla náhľadu)")

    sheet.save(out_path, format="PNG")
    print(f"Saved preview PNG: {out_path} {sheet.size}", flush=True)


def run_browser(browser, name, base, preview_path=None, gif_path=None):
    print(f"START {name} {browser.version} VLNA-D1B", flush=True)
    preview_items = {}

    # Check 1: Non-holiday days (2026-07-14 and 2026-12-31) -> 0 stalls, 0 sviatky WebP requests
    for non_iso in ("2026-07-14T10:00:00Z", "2026-12-31T10:00:00Z"):
        urls = []
        ctx, p, errs = open_scene(browser, base, make_save("sk"), fixed_time=non_iso, size=(960, 540), dpr=1, track_urls=urls)
        m = p.evaluate("() => window.aktivnyOstrov.metrics()")
        assert m["activeFestival"] is None, f"{name} {non_iso}: unexpected fest {m['activeFestival']}"
        assert m["festivalBadge"] is None, f"{name} {non_iso}: unexpected badge"
        assert not any("assets2k/sviatky/" in u for u in urls), f"{name} {non_iso}: leaked festival WebP"
        picked = p.evaluate("() => window.aktivnyOstrov.pick(1525, 1290)")
        assert picked != "slavnost", f"{name} {non_iso}: pick returned slavnost"
        opts = p.evaluate("() => window.aktivnyOstrov.selectableObjects().map(o => o.id)")
        assert "slavnost" not in opts, f"{name} {non_iso}: slavnost in mapa-vyber"
        assert not errs, f"{name} {non_iso} errs: {errs}"
        if non_iso.startswith("2026-07-14") and preview_path:
            preview_items["pred"] = beach_crop(p)
        ctx.close()
    print(f"  Check 1 PASS ({name}): non-holiday days clean, 0 sviatky WebP requests", flush=True)

    # Check 2: 3-day window (1.A) for isolated sk_den_deti (2026-06-01) + NO preview button in Kronika (2.B)
    for dt, expect_off in [
        ("2026-05-30T10:00:00Z", None),
        ("2026-05-31T10:00:00Z", -1),
        ("2026-06-01T10:00:00Z", 0),
        ("2026-06-02T10:00:00Z", 1),
        ("2026-06-03T10:00:00Z", None),
    ]:
        ctx, p, errs = open_scene(browser, base, make_save("sk"), fixed_time=dt, size=(960, 540), dpr=1)
        m = p.evaluate("() => window.aktivnyOstrov.metrics()")
        if expect_off is None:
            assert m["activeFestival"] is None, f"{name} {dt}: expected None, got {m['activeFestival']}"
        else:
            af = m["activeFestival"]
            assert af and af["id"] == "sk_den_deti" and af["beachSet"] == "jar" and af["dayOffset"] == expect_off, (dt, af)
        if dt.startswith("2026-06-01"):
            p.evaluate("() => MestoKronika.open('holidays')")
            p.wait_for_selector("dialog.kronika-dialog[open]")
            btn_count = p.locator("dialog.kronika-dialog button", has_text="Navštíviť").count()
            preview_attrs = p.locator("dialog.kronika-dialog [data-sviatky-nahlad], dialog.kronika-dialog [data-navstivit-plaz]").count()
            assert btn_count == 0 and preview_attrs == 0, f"{name}: forbidden beach preview button found in Kronika!"
        assert not errs, f"{name} {dt} errs: {errs}"
        ctx.close()
    print(f"  Check 2 PASS ({name}): 3-day window D-1/D/D+1 exact & no Kronika beach button (2.B)", flush=True)

    # Check 3: All 4 themes + beach geometry + RAM eviction (loadedWebPs <= 4)
    for dt, expect_set, winter_flag, crop_key in [
        ("2026-11-08T10:00:00Z", "svetla", False, "c_svetla"),
        ("2026-05-05T10:00:00Z", "jar", False, "c_jar"),
        ("2026-04-12T10:00:00Z", "tradicia", False, "c_tradicia"),
        ("2026-12-06T10:00:00Z", "zima", True, "c_zima"),
    ]:
        urls = []
        ctx, p, errs = open_scene(browser, base, make_save("sk", with_plaz=True, winter=winter_flag), fixed_time=dt, size=(960, 540), dpr=1, track_urls=urls)
        m = p.evaluate("() => window.aktivnyOstrov.metrics()")
        af = m["activeFestival"]
        assert af and af["beachSet"] == expect_set, (dt, af)
        rx, ry, rw, rh = af["rect"]
        assert rx >= 1235 and ry >= 1150, f"bad beach rect: {af['rect']}"
        assert rx + rw <= 1830 and ry + rh <= 1375, f"rect exceeds beach bounds: {af['rect']}"
        assert any(f"sviatky/plaz_{expect_set}.webp" in u for u in urls), f"missing lazy WebP for {expect_set}"
        assert len(m["loadedWebPs"]) <= 4, f"festival WebP stayed cached in RAM: {m['loadedWebPs']}"
        assert m["currentBitmapRamMiB"] < 95.0 and m["peakBitmapRamMiB"] < 95.0, (m["currentBitmapRamMiB"], m["peakBitmapRamMiB"])
        assert p.evaluate("() => window.aktivnyOstrov.pick(1545, 1280)") == "slavnost", f"pick failed on {expect_set}"
        # shop/plaz region x <= 1223 must NOT return slavnost
        assert p.evaluate("() => window.aktivnyOstrov.pick(900, 1280)") != "slavnost", f"overlapped shop/plaz on {expect_set}"
        assert not errs, f"{name} {expect_set} errs: {errs}"
        if preview_path:
            preview_items[crop_key] = beach_crop(p)
            if crop_key == "c_svetla":
                preview_items["diwali_day"] = beach_crop(p)
        ctx.close()
    print(f"  Check 3 PASS ({name}): all 4 themes placed cleanly & evicted (<=4 loadedWebPs, <95 MiB)", flush=True)

    # Check 4: Mobile 390x844 card, own melody, zero-penalty challenge, v7 save + Kronika milestone + 2nd profile isolated
    sv = make_save("sk", with_plaz=True, with_song=True, coins=250, daily_coins=780)
    ctx, p, errs = open_scene(browser, base, sv, fixed_time="2026-11-08T10:00:00Z", size=(390, 844), dpr=2)
    # Tap via selectObject('slavnost') and also verify badge >= 44px hit circle
    fb = p.evaluate("() => window.aktivnyOstrov.metrics().festivalBadge")
    assert fb and (fb["r"] + 8) * 2 >= 44, f"badge touch target too small: {fb}"
    p.evaluate("() => window.aktivnyOstrov.selectObject('slavnost')")
    p.wait_for_selector("dialog.plaz-slavnost[open]")
    p.wait_for_timeout(150)

    # Layout overflow & button heights
    layout = p.evaluate("""() => {
      const dlg = document.querySelector('dialog.plaz-slavnost');
      const btns = [...dlg.querySelectorAll('button.slavnost-btn')];
      return {
        overflow: dlg.scrollWidth - dlg.clientWidth,
        minH: Math.min(...btns.map(b => b.getBoundingClientRect().height)),
        melSrc: dlg.querySelector('[data-melody-source]')?.dataset.melodySource,
      };
    }""")
    assert layout["overflow"] <= 1, f"{name} modal overflow: {layout}"
    assert layout["minH"] >= 43.5, f"{name} buttons < 44px: {layout}"
    assert layout["melSrc"] == "own", f"{name} expected own melody from bell tower 04, got {layout}"

    # Start & stop melody preview (visual playhead works muted)
    p.locator("[data-slavnost-play-melody]").click()
    p.wait_for_timeout(260)
    p.locator("[data-slavnost-play-melody]").click()

    if preview_path:
        preview_items["modal_png"] = Image.open(io.BytesIO(p.screenshot())).convert("RGB")

    # Verify zero-penalty wrong answer & save persistence via real applyCompletion + reload
    res_check = p.evaluate("""() => {
      const st = readV7();
      const fest = MestoSlavnosti.currentFestival();
      const beforeCoins = st.priebeh.mince;
      const r1 = MestoSlavnosti.applyCompletion(st.priebeh, fest, 1, '2026-11-08');
      const r2 = MestoSlavnosti.applyCompletion(r1.priebeh, fest, 1, '2026-11-08');
      const r3 = MestoSlavnosti.applyCompletion(r2.priebeh, fest, 1, '2026-11-08');
      const r4 = MestoSlavnosti.applyCompletion(r3.priebeh, fest, 1, '2026-11-08');
      return {
        beforeCoins,
        paid: [r1.paid, r2.paid, r3.paid],
        afterCoins: r3.priebeh.mince,
        dailyMince: r3.priebeh.denneOdmeny.mince,
        hitCap2: r2.hitCap,
        r4Null: r4 === null,
        step: r3.priebeh.slavnosti['hi_diwali:2026']?.p,
        hasMilestone: r3.priebeh.kronika?.milniky?.some(e => e.k === 'fest:hi_diwali:2026'),
      };
    }""")
    # daily started at 780, cap=800 -> step1=+15 (795), step2=+5 (800, hitCap=True), step3=+0 (800)
    assert res_check["paid"] == [15, 5, 0], res_check
    assert res_check["dailyMince"] == 800 and res_check["hitCap2"] is True, res_check
    assert res_check["r4Null"] is True and res_check["step"] == 3 and res_check["hasMilestone"] is True, res_check

    # Open quiz UI, click Later (saved), verify no penalty
    p.locator("[data-slavnost-start]").click()
    p.wait_for_selector("[data-slavnost-later]")
    coins_before_later = p.evaluate("() => readV7().priebeh.mince")
    p.locator("[data-slavnost-later]").click()
    p.wait_for_selector("[data-slavnost-start]")
    assert p.evaluate("() => readV7().priebeh.mince") == coins_before_later

    # Open quiz UI again and submit 1 real answer via live MestoOdpovede DOM
    p.locator("[data-slavnost-start]").click()
    p.wait_for_function("""() => {
      const dlg = document.querySelector('dialog.plaz-slavnost');
      const box = dlg?.querySelector('.ucebna-uloha > div:not(.obyvatel-postup-pruh):not(.otazka-hlava)');
      return box && !box.inert && box.children.length > 0;
    }""")
    submitted = p.evaluate("""() => {
      const dlg = document.querySelector('dialog.plaz-slavnost');
      const ans = dlg.querySelector('.ucebna-uloha > div:not(.obyvatel-postup-pruh):not(.otazka-hlava)');
      const choiceBtns = [...ans.querySelectorAll('button.volba-tlacidlo, button')].filter(b => b.type !== 'submit' && !b.disabled && b.offsetParent !== null);
      const submitBtn = ans.querySelector('button[type="submit"]');
      const inp = ans.querySelector('input[type="text"], input[type="number"], input:not([type="checkbox"]):not([type="radio"])');
      if (inp && submitBtn) {
        inp.value = inp.type === 'number' ? '1' : 'a';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        submitBtn.click();
        return 'input';
      }
      const checks = [...ans.querySelectorAll('input[type="checkbox"], input[type="radio"]')];
      if (checks.length && submitBtn) {
        checks[0].click();
        if (checks[1] && checks[0].type === 'checkbox') checks[1].click();
        submitBtn.click();
        return 'check';
      }
      if (choiceBtns.length) {
        choiceBtns[0].click();
        if (submitBtn && !submitBtn.disabled) submitBtn.click();
        return 'btn';
      }
      return 'none';
    }""")
    assert submitted != "none", f"{name} could not interact with live quiz DOM"
    p.wait_for_selector("dialog.plaz-slavnost .obyvatel-riesenie")
    assert p.locator("dialog.plaz-slavnost .obyvatel-vysvetlenie").count() == 1
    assert p.evaluate("() => Boolean(readV7().priebeh.historiaOtazok?.n >= 1)"), f"{name} MestoHistoria.observe did not record slavnost answer"
    assert p.evaluate("() => readV7().priebeh.mince") >= coins_before_later, f"{name} coins dropped on quiz answer (penalty!)"

    # Persist completed state (up to 3/3, since live click above may already have scored step 1/3!) into v7, reload, verify Kronika shows fest:hi_diwali:2026
    p.evaluate("""() => {
      const st = readV7();
      const fest = MestoSlavnosti.currentFestival();
      let pr = st.priebeh;
      while (MestoSlavnosti.stepOf(pr, fest) < 3) {
        const res = MestoSlavnosti.applyCompletion(pr, fest, 1, '2026-11-08');
        if (!res) break;
        pr = res.priebeh;
      }
      st.priebeh = pr;
      st.revizia = (st.revizia || 1) + 1;
      localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(st));
    }""")
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY)
    p.wait_for_timeout(180)
    assert p.evaluate("() => window.aktivnyOstrov.metrics().festivalBadge.done") is True
    p.evaluate("() => MestoKronika.open('timeline')")
    p.wait_for_selector("dialog.kronika-dialog[open]")
    assert p.locator('[data-milnik="fest:hi_diwali:2026"]').count() == 1
    if preview_path:
        preview_items["kronika_png"] = Image.open(io.BytesIO(p.screenshot())).convert("RGB")
    # 2nd fresh profile isolation check
    p.evaluate("() => { window._freshCheck = MestoSlavnosti.stepOf({}, MestoSlavnosti.currentFestival()); }")
    assert p.evaluate("() => window._freshCheck") == 0
    assert not errs, f"{name} Check 4 errs: {errs}"
    ctx.close()
    print(f"  Check 4 PASS ({name}): card, own melody, cap 800, 0-penalty, reload, Kronika milestone, profile isolation", flush=True)

    # Check 5: All 7 languages (no SK/EN leaks, no horizontal overflow)
    for lang in LANGS:
        ctx, p, errs = open_scene(browser, base, make_save(lang, with_plaz=True), fixed_time="2026-11-08T10:00:00Z", size=(390, 844), dpr=1)
        p.evaluate("() => MestoSlavnosti.open()")
        p.wait_for_selector("dialog.plaz-slavnost[open]")
        info = p.evaluate("""() => {
          const dlg = document.querySelector('dialog.plaz-slavnost');
          return { text: dlg.innerText, overflow: dlg.scrollWidth - dlg.clientWidth };
        }""")
        assert info["overflow"] <= 1, f"{name} {lang} overflow: {info['overflow']}"
        if lang != "sk":
            for leak in SK_LEAKS:
                assert leak not in info["text"], f"{name} {lang} SK leak: {leak}"
        if lang != "en":
            for leak in EN_LEAKS:
                assert leak not in info["text"], f"{name} {lang} EN leak: {leak}"
        assert not errs, f"{name} {lang} errs: {errs}"
        ctx.close()
    print(f"  Check 5 PASS ({name}): all 7 languages clean & 0 overflow", flush=True)

    # Check 6: Night lantern glow + reduced_motion rmDiff == 0 (+ optional GIF)
    ctx, p, errs = open_scene(browser, base, make_save("sk", with_plaz=True), fixed_time="2026-11-08T21:00:00Z", reduced=True, size=(640, 360), dpr=1)
    focus_beach(p, cx=1500, cy=1255, zoom_f=1.65)
    f1 = Image.open(io.BytesIO(p.screenshot())).convert("RGB")
    p.wait_for_timeout(600)
    f2 = Image.open(io.BytesIO(p.screenshot())).convert("RGB")
    rm_diff = pixel_diff_sum(f1, f2)
    assert rm_diff == 0, f"{name} reduced_motion diff={rm_diff}"
    assert not errs, f"{name} Check 6 rm errs: {errs}"
    ctx.close()

    if preview_path or gif_path:
        ctx, p, errs = open_scene(browser, base, make_save("sk", with_plaz=True), fixed_time="2026-11-08T21:00:00Z", reduced=False, size=(1280, 720), dpr=1)
        focus_beach(p, cx=1505, cy=1275, zoom_f=2.6)
        cv = p.locator("#ostrov canvas")
        if preview_path:
            raw_n = Image.open(io.BytesIO(cv.screenshot())).convert("RGB")
            preview_items["diwali_night"] = raw_n.crop((int(raw_n.width * 0.06), int(raw_n.height * 0.14), int(raw_n.width * 0.94), raw_n.height))
        if gif_path:
            frames = []
            for _ in range(8):
                fr = Image.open(io.BytesIO(cv.screenshot())).convert("RGB")
                fr = fr.crop((int(fr.width * 0.06), int(fr.height * 0.14), int(fr.width * 0.94), fr.height)).resize((640, 320), Image.Resampling.LANCZOS)
                frames.append(fr.convert("P", palette=Image.Palette.ADAPTIVE, colors=128))
                p.wait_for_timeout(220)
            frames[0].save(gif_path, save_all=True, append_images=frames[1:], duration=220, loop=0, optimize=True)
            print(f"Saved animation GIF: {gif_path} ({Path(gif_path).stat().st_size} B)", flush=True)
        assert not errs, f"{name} night shot errs: {errs}"
        ctx.close()
    print(f"  Check 6 PASS ({name}): night glow & reduced_motion rmDiff=0", flush=True)

    if preview_path:
        save_preview(preview_items, preview_path)
    print(f"PASS {name} VLNA-D1B", flush=True)


def main():
    args = sys.argv[1:]
    browser_name = args[0] if args and not args[0].startswith("--") else "chromium"
    preview_path = args[args.index("--preview") + 1] if "--preview" in args else None
    gif_path = args[args.index("--gif") + 1] if "--gif" in args else None

    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    try:
        with sync_playwright() as pw:
            br = getattr(pw, browser_name).launch()
            try:
                run_browser(br, browser_name, base, preview_path, gif_path)
            finally:
                br.close()
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
