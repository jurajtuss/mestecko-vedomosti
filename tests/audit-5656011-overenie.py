"""Sequential Playwright verification of audit 5656011 fixes (A1-A8 + A2-twin in R12).
Usage:
  python3 tests/audit-5656011-overenie.py chromium --preview <path.png>
  python3 tests/audit-5656011-overenie.py webkit
"""
import functools, io, json, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
d1b = runpy.run_path(str(ROOT / "tests/vlna-d1b-slavnosti.py"))
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]
READY = d1b["READY"]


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
    cw, ch, pad, head = 390, 520, 16, 44
    canvas = Image.new("RGB", (cw * 2 + pad * 3, ch * 2 + pad * 3 + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 12), "Audit 5656011 · Opravy A1–A8 (emulovaný prehliadač)", fill=(23, 60, 57), font=font_for(17))
    fl = font_for(13)
    for i, (label, img) in enumerate(shots):
        col, row = i % 2, i // 2
        x = pad + col * (cw + pad)
        y = head + pad + row * (ch + pad)
        draw.rectangle([x, y, x + cw, y + ch], fill=(255, 250, 240), outline=(46, 111, 104), width=2)
        draw.text((x + 8, y + 6), label, fill=(23, 60, 57), font=fl)
        cp = img.copy()
        cp.thumbnail((cw - 12, ch - 34), Image.Resampling.LANCZOS)
        canvas.paste(cp, (x + (cw - cp.width) // 2, y + 28 + (ch - 34 - cp.height) // 2))
    canvas.save(out_path, format="PNG")
    print(f"Saved preview PNG: {out_path} {canvas.size}", flush=True)


def run_browser(browser, name, base, preview_path=None):
    print(f"START {name} {browser.version} AUDIT-5656011", flush=True)
    shots = []

    # Check A1: incomplete cards excluded from R12 & have/3 while staying visible in Kronika
    sv_a1 = d2["make_save"](
        "sk",
        cards=[
            {"id": "old-bad", "s": "slovencina", "q": "Ktorá veta je napísaná správne?", "a": "Eva, Ivan aj Juraj.", "w": "čiarka", "l": "sk", "d": "2026-12-20"},
            {"id": "old-pos", "s": "slovencina", "q": "Poskladaj vetu.", "a": "Ocko číta.", "w": "poradie", "l": "sk", "d": "2026-12-20"},
            d2["SAMPLE_CARDS"][0],
            d2["SAMPLE_CARDS"][1],
        ],
    )
    ctx, p, errs = d2["open_scene"](browser, base, sv_a1, size=(390, 844), dpr=1)
    p.locator("#otvor-pokrok").click()
    p.wait_for_selector('[data-pokrok-rodic-kviz="1"] [data-open-rodic-kviz]')
    btn = p.locator('[data-pokrok-rodic-kviz="1"] [data-open-rodic-kviz]')
    assert btn.is_disabled() and "2/3" in btn.inner_text(), btn.inner_text()
    if preview_path:
        shots.append(("A1 · R12 stav 2/3 (neúplné odfiltrované)", Image.open(io.BytesIO(p.locator('[data-pokrok-rodic-kviz="1"]').screenshot())).convert("RGB")))
    p.locator("#stavba-panel .zavri").click()
    p.evaluate("() => MestoKronika.open('knowledge')")
    p.wait_for_selector(".kronika-karta")
    assert "Ktorá veta je napísaná správne?" in p.locator("dialog.kronika-dialog").inner_text(), "Legacy card must stay in Kronika"
    assert not errs, f"{name} A1 errs: {errs}"
    ctx.close()
    print(f"  A1 PASS ({name})", flush=True)

    # Check A2: QuotaExceededError on Diwali -> saveFailed banner + retry saves once without double reward
    sv_a2 = d1b["make_save"]("sk", with_plaz=True, coins=250, daily_coins=10)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_a2, fixed_time="2026-11-08T10:00:00Z", size=(390, 844), dpr=1)
    p.evaluate("() => MestoSlavnosti.open()")
    p.wait_for_selector("[data-slavnost-start]")
    p.locator("[data-slavnost-start]").click()
    p.wait_for_selector(".ucebna-uloha")
    # Inject QuotaExceededError right before answering
    p.evaluate("""() => {
      window.__origSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
    }""")
    # Force a real answer click via deterministic correct-answer submission using MestoOdpovede?
    # Simpler: pick the first option/action repeatedly until credit>0, or inspect real answer DOM via MestoSlavnosti challenge hook.
    # Let's temporarily replace MestoOdpovede.grade to return 1 for the click so we test the REAL UI answer callback + writeState!
    p.evaluate("""() => {
      window.__origGrade = MestoOdpovede.grade;
      MestoOdpovede.grade = () => 1;
    }""")
    opt = p.locator("dialog.plaz-slavnost .ucebna-uloha button.volba-tlacidlo, dialog.plaz-slavnost .ucebna-uloha .tap-slovo, dialog.plaz-slavnost .ucebna-uloha .odpoved-akcie button").first
    if opt.count() > 0:
        opt.click()
    else:
        inp = p.locator("dialog.plaz-slavnost .ucebna-uloha input")
        inp.fill("test")
        inp.press("Enter")
    p.wait_for_selector("[data-slavnost-save-failed='1']")
    fail_txt = p.locator("dialog.plaz-slavnost").inner_text()
    assert "Výzva splnená!" not in fail_txt, f"{name} A2 false success shown: {fail_txt}"
    assert "plné" in fail_txt, fail_txt
    if preview_path:
        shots.append(("A2 · Diwali chyba plného úložiska + retry", Image.open(io.BytesIO(p.locator("dialog.plaz-slavnost").screenshot())).convert("RGB")))
    # Restore localStorage and click Retry save
    p.evaluate("() => { Storage.prototype.setItem = window.__origSetItem; MestoOdpovede.grade = window.__origGrade; }")
    p.locator("[data-slavnost-retry-save='1']").click()
    p.wait_for_selector("[data-slavnost-next='1']")
    after_retry = p.evaluate("() => readV7()")
    assert after_retry["priebeh"]["mince"] == 265, after_retry["priebeh"]["mince"]
    assert after_retry["priebeh"]["slavnosti"]["hi_diwali:2026"]["p"] == 1
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY)
    assert p.evaluate("() => readV7().priebeh.slavnosti['hi_diwali:2026'].p") == 1
    assert not errs, f"{name} A2 errs: {errs}"
    ctx.close()
    print(f"  A2 PASS ({name}): QuotaExceededError blocks false success, retry saves +15 once", flush=True)

    # Check A2-twin: QuotaExceededError on R12 suppresses false milestone banner
    sv_r12 = d2["make_save"]("sk", cards=d2["SAMPLE_CARDS"][:4])
    ctx, p, errs = d2["open_scene"](browser, base, sv_r12, size=(390, 844), dpr=1)
    p.evaluate("() => MestoVyskusajRodica.open()")
    p.wait_for_selector("[data-rodic-nahodne]")
    p.locator("[data-rodic-nahodne]").click()
    p.locator("[data-rodic-spustit]").click()
    for i in range(3):
        p.wait_for_selector("[data-rodic-kviz-vratit]")
        p.locator("[data-rodic-kviz-vratit]").click()
        p.wait_for_selector("[data-rodic-kviz-odhalit]")
        p.locator("[data-rodic-kviz-odhalit]").click()
        if i == 2:
            p.evaluate("() => { window.__origSet = Storage.prototype.setItem; Storage.prototype.setItem = function() { throw new DOMException('Quota', 'QuotaExceededError'); }; }")
        p.locator("[data-rodic-kviz-hodnot='ok']").click()
    p.wait_for_selector("[data-rodic-save-failed='1']")
    assert p.locator("[data-rodic-kviz-milnik='1']").count() == 0, f"{name} A2-twin false milestone banner"
    p.evaluate("() => { Storage.prototype.setItem = window.__origSet; }")
    assert not errs, f"{name} A2-twin errs: {errs}"
    ctx.close()
    print(f"  A2-twin PASS ({name}): R12 suppresses false teacher:first banner on full storage", flush=True)

    # Check A3: Offline 4.12 (2x online load like Astra repro) -> 5.12.2026 renders full map BOTH with cached plaz_zima AND when plaz_zima is removed from cache
    sv_a3 = d1b["make_save"]("sk", with_plaz=True, winter=True)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_a3, fixed_time="2026-12-04T10:00:00Z", size=(640, 360), dpr=1)
    p.evaluate("async () => { await navigator.serviceWorker.ready; if (window.__mestoSyncOfflineCache) await window.__mestoSyncOfflineCache(); }")
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY, timeout=25000)
    p.evaluate("async () => { await navigator.serviceWorker.ready; if (window.__mestoSyncOfflineCache) await window.__mestoSyncOfflineCache(); }")
    has_winter = p.evaluate("""async () => {
      const c = await caches.open('mestecko-pwa-v40');
      const keys = (await c.keys()).map(k => k.url);
      return ['plaz_svetla', 'plaz_jar', 'plaz_tradicia', 'plaz_zima'].every(s => keys.some(u => u.includes(s + '.webp')));
    }""")
    assert has_winter, f"{name} A3: sw cache missing one of 4 plaz_*.webp sprites"
    # First offline check: WITH cached plaz_zima.webp -> renders full 2720 map WITH Mikuláš stalls
    p.clock.set_fixed_time("2026-12-05T10:00:00Z")
    ctx.set_offline(True)
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY, timeout=25000)
    snap_with = p.evaluate("() => ({ w: window.aktivnyOstrov.snapshot().width, fest: window.aktivnyOstrov.metrics().activeFestival?.id || null })")
    assert snap_with["w"] == 2720 and snap_with["fest"] == "sk_mikulas", f"{name} A3 with-sprite failed: {snap_with}"
    ctx.set_offline(False)
    ctx.close()
    # Second check: missing plaz_zima.webp (e.g., SW cache eviction / offline miss) -> STILL renders full 2720 map without stalls
    ctx_fb = browser.new_context(
        viewport={"width": 640, "height": 360},
        device_scale_factor=1,
        is_mobile=True,
        has_touch=True,
        locale="sk-SK",
        timezone_id="Europe/Bratislava",
        service_workers="block",
    )
    p_fb = ctx_fb.new_page()
    p_fb.set_default_timeout(25000)
    p_fb.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p_fb.route("**/assets2k/sviatky/plaz_zima.webp*", lambda r: r.abort())
    p_fb.clock.set_fixed_time("2026-12-05T10:00:00Z")
    p_fb.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(sv_a3)}));
      }}
    """)
    p_fb.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    p_fb.wait_for_function(READY, timeout=25000)
    d1b["focus_beach"](p_fb)
    snap_a3 = p_fb.evaluate("() => ({ w: window.aktivnyOstrov.snapshot().width, fest: window.aktivnyOstrov.metrics().activeFestival?.id || null })")
    assert snap_a3["w"] == 2720 and snap_a3["fest"] is None, f"{name} A3 fallback failed: {snap_a3}"
    if preview_path:
        shots.append(("A3 · 5. 12. bez plaz_zima (mapa celá)", Image.open(io.BytesIO(p_fb.screenshot())).convert("RGB")))
    ctx_fb.close()
    print(f"  A3 PASS ({name}): all 4 sprites precached & missing sprite falls back cleanly (2720)", flush=True)

    # Check A4: Fresh profile (06 + 01, no hudba) shows preset chime on Diwali
    sv_a4 = d1b["make_save"]("sk", with_plaz=True, with_song=False)
    sv_a4["priebeh"].pop("hudba", None)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_a4, fixed_time="2026-11-08T10:00:00Z", size=(390, 844), dpr=1)
    p.evaluate("() => MestoSlavnosti.open()")
    p.wait_for_selector("[data-melody-source]")
    assert p.locator("[data-melody-source]").get_attribute("data-melody-source") == "preset", "A4 must show preset on fresh profile"
    assert not errs, f"{name} A4 errs: {errs}"
    ctx.close()
    print(f"  A4 PASS ({name}): fresh profile uses preset chime", flush=True)

    # Check A5: R12 filter with 1 card + random-3 resets filter to All so all 3 picked cards show
    ctx, p, errs = d2["open_scene"](browser, base, d2["make_save"]("sk", cards=d2["SAMPLE_CARDS"]), size=(390, 844), dpr=1)
    p.evaluate("() => MestoVyskusajRodica.open()")
    p.wait_for_selector("[data-rodic-predmet='prirodoveda']")
    p.locator("[data-rodic-predmet='prirodoveda']").click()
    assert p.locator("[data-rodic-karta]").count() == 1
    p.locator("[data-rodic-nahodne='1']").click()
    assert p.locator("[data-rodic-predmet='all']").get_attribute("aria-pressed") == "true", "A5 filter must reset to All"
    assert p.locator("[data-rodic-karta][aria-pressed='true']").count() == 3, "A5 all 3 picked cards must be visible"
    assert not errs, f"{name} A5 errs: {errs}"
    ctx.close()
    print(f"  A5 PASS ({name}): random-3 resets narrow filter so all 3 picked cards are visible", flush=True)

    # Check A7: Diwali midnight rollover 2026-11-09 23:59 -> 2026-11-10 00:01 writes 0 coins
    sv_a7 = d1b["make_save"]("sk", with_plaz=True, coins=250, daily_coins=10)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_a7, fixed_time="2026-11-09T22:59:50Z", size=(390, 844), dpr=1)
    p.evaluate("() => MestoSlavnosti.open()")
    p.wait_for_selector("[data-slavnost-start]")
    p.locator("[data-slavnost-start]").click()
    p.wait_for_selector(".ucebna-uloha")
    p.clock.set_fixed_time("2026-11-09T23:00:05Z")  # 2026-11-10 00:00:05 in Europe/Bratislava!
    p.evaluate("() => { MestoOdpovede.grade = () => 1; }")
    opt = p.locator("dialog.plaz-slavnost .ucebna-uloha button.volba-tlacidlo, dialog.plaz-slavnost .ucebna-uloha .tap-slovo, dialog.plaz-slavnost .ucebna-uloha .odpoved-akcie button").first
    if opt.count() > 0:
        opt.click()
    else:
        inp = p.locator("dialog.plaz-slavnost .ucebna-uloha input")
        inp.fill("test")
        inp.press("Enter")
    p.wait_for_selector("[data-slavnost-expired='1']")
    assert p.evaluate("() => readV7().priebeh.mince") == 250, "A7 expired festival must add 0 coins"
    assert not errs, f"{name} A7 errs: {errs}"
    ctx.close()
    print(f"  A7 PASS ({name}): midnight rollover blocks stale +15 reward", flush=True)

    # Check A8: Girl story card displays C–E–A (never C–E–G) across all 7 languages matching locked grid [0, 2, 4]
    for lang in LANGS:
        sv_a8 = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
        sv_a8["priebeh"]["postaveneDomy"] = ["06", "01", "04"]
        sv_a8["priebeh"]["vystavba"]["levels"]["04"] = 1
        sv_a8["priebeh"]["ulohyObyvatelov"] = {"hotove": {"dievca": 1}}
        ctx, p, errs = d2["open_scene"](browser, base, sv_a8, size=(390, 844), dpr=1)
        p.evaluate("() => MestoHudobnaSkola.open('bakery')")
        p.wait_for_selector("[data-story-melody-card='1']")
        card_txt = p.locator("[data-story-melody-card='1']").inner_text()
        assert "C–E–A" in card_txt and "C–E–G" not in card_txt, f"{name} {lang} A8 mismatch: {card_txt}"
        if preview_path and lang == "sk":
            shots.append(("A8 · Príbeh dievčaťa C–E–A (zhoda s mriežkou)", Image.open(io.BytesIO(p.locator("[data-story-melody-card='1']").screenshot())).convert("RGB")))
        assert not errs, f"{name} {lang} A8 errs: {errs}"
        ctx.close()
    print(f"  A8 PASS ({name}): 7/7 languages show C–E–A matching locked [0, 2, 4]", flush=True)

    if preview_path and len(shots) == 4:
        save_collage(shots, preview_path)
    print(f"PASS {name} AUDIT-5656011", flush=True)


def main():
    args = sys.argv[1:]
    browser_name = args[0] if args and not args[0].startswith("--") else "chromium"
    preview_path = args[args.index("--preview") + 1] if "--preview" in args else None
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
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
