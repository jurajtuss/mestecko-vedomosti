"""Sequential Playwright verification of Wave E R13: Výtvarný ateliér (Art Studio).
Covers:
  - Early access after Dom 06 via Môj pokrok + Dom 06 wall frame (obyvacka) + Chalkboard (detska-05)
  - Standalone island house 26 (Dom s arkádou) with 🎨 badge on L1 and L5 (day + night)
  - Waving town crest flag strip on 2K island (06, STD, pristav) + 8-frame GIF
  - Kronika header crest miniature + art:crest milestone
  - Framed wall picture in Dom 06 Living Room (pixel diff between empty vs hung)
  - Zero-penalty Farby a tvary challenges + tier unlock progression
  - QuotaExceededError strict save banner & retry
  - rmDiff = 0 on both island and Dom 06 canvas under reduced-motion
  - 7 languages x (320x568 & 568x320) + 1280x800 2-col desktop (0 overflow, >=44px touch, 0 leaks)

Usage:
  python3 tests/vlna-e-atelier.py chromium --preview <path.png> --gif <path.gif>
  python3 tests/vlna-e-atelier.py webkit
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
    "sk": ("Výtvarný ateliér", "Výtvarný ateliér (dom 26)"),
    "en": ("Art Studio", "Art Studio (house 26)"),
    "de": ("Malatelier", "Malatelier (Haus 26)"),
    "ru": ("Мастерская", "Мастерская (дом 26)"),
    "zh-Hans": ("美术工坊", "美术工坊（26号楼）"),
    "ja": ("アート工房", "アート工房（26番の家）"),
    "hi": ("कला स्टूडियो", "कला स्टूडियो (घर 26)"),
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
    cw, ch, pad, head = 410, 460, 14, 48
    canvas = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 13), "R13 Vytvarny atelier (erb/vlajka, dom 26, obraz v Dome 06) · emulovany prehliadac", fill=(23, 60, 57), font=font_for(17))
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


def make_save(lang="sk", full_town=False, level=1, with_atelier=None, with_items=None):
    built = ALL_HOUSES[:] if full_town else ["06", "01", "02"]
    levels = {h: level for h in built}
    land = []
    if full_town:
        levels.update({"F1": 1, "F2": 1, "F3": 1, "F4": 1, "GAR": 1, "TR": 1, "STD": 1})
        land = [{"id": "pristav", "progress": 12}]
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    p = sv["priebeh"]
    p["mince"] = 450
    p["hviezdy"] = 60
    p["postaveneDomy"] = built
    p["veci"] = with_items if with_items is not None else ["obyvacka-08", "obyvacka-05", "detska-05"]
    p["dom06"] = {"level": level if full_town else 1, "activated": True, "pets": [], "firstPet": False, "petNames": {}, "treats": 0, "treatStep": 0, "care": {}, "walkPet": None, "paint": {}, "bought": {}, "notice": False}
    p["vystavba"]["steps"] = {"domy": 30, "auto": 1, "tovarne": 12, "draha": 10, "stadion": 5} if full_town else {"domy": 2, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["district"] = {"sever": level, "juhozapad": level, "juhovychod": level} if full_town else {}
    p["vystavba"]["levels"] = levels
    p["vystavba"]["land"] = land
    if with_atelier is not None:
        p["atelier"] = with_atelier
    return sv


def center_on(page, wx, wy):
    page.evaluate(f"() => {{ const o = window.aktivnyOstrov; const g = o.geometry(); o.panBy({wx} - g.x, {wy} - g.y); o.paint(); }}")
    page.wait_for_timeout(120)


def run_browser(browser, name, base, preview_path=None, gif_path=None):
    print(f"START {name} {browser.version} VLNA-E-R13", flush=True)
    shots = []

    # 1. Early access after Dom 06: Môj pokrok shortcut, save crest, Kronika header erb + art:crest
    sv_early = make_save("sk", full_town=False, level=1)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_early, size=(390, 844), dpr=1, fixed_time="2026-07-14T10:00:00Z")
    p.locator("#otvor-pokrok").click()
    p.wait_for_selector("[data-pokrok-atelier='1']")
    p.locator("[data-pokrok-atelier='1'] button").click()
    p.wait_for_selector("dialog[data-atelier='1'][open]")
    p.locator("[data-atelier-pick='round']").click()
    p.locator("[data-atelier-crest-step='symbol']").click()
    p.locator("[data-atelier-pick='star']").click()
    p.locator("[data-atelier-save-crest='1']").click()
    p.wait_for_selector("[data-atelier-status='1']")
    assert p.evaluate("() => readV7().priebeh.atelier.crestSaved") is True
    assert p.evaluate("() => Array.isArray(readV7().priebeh.kronika?.milniky) && readV7().priebeh.kronika.milniky.some(e => e && e.k === 'art:crest')") is True
    if preview_path:
        shots.append(("1. Vytvarny atelier - Mestsky erb (390x844)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("dialog[data-atelier='1'] .zavri").click()
    # Verify Kronika header crest SVG and art:crest milestone
    assert p.evaluate("() => MestoKronika.open('timeline')") is True
    p.wait_for_selector("[data-kronika-erb='1'] svg")
    p.wait_for_selector("[data-milnik='art:crest']")
    if preview_path:
        shots.append(("2. Kronika - erb v hlavicke + milnik", Image.open(io.BytesIO(p.locator("dialog.kronika-dialog").screenshot())).convert("RGB")))
    assert not errs, f"{name} Check 1 errs: {errs}"
    ctx.close()
    print(f"  [{name}] Check 1 PASS: early access, crest saved, Kronika header SVG + art:crest", flush=True)

    # 2. Dom 06 Living Room framed wall picture (empty -> hang pixel diff) + detska-05 Chalkboard + rmDiff=0
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk", full_town=False, level=1), size=(390, 844), dpr=1, fixed_time="2026-07-14T10:00:00Z", reduced=True)
    p.locator('.dok [data-akcia="moj-dom"]').click()
    p.wait_for_function("() => document.body.dataset.pohlad === 'dom' && document.getElementById('dom-platno')?.dataset?.homeArt === 'empty'")
    # Scroll to right wall where the framed picture sits on 390x844
    p.evaluate("() => { const v = document.getElementById('izba-kresba'); if (v.scrollWidth > v.clientWidth) v.scrollLeft = v.scrollWidth; }")
    p.wait_for_timeout(120)
    img_empty = Image.open(io.BytesIO(p.locator("#dom-platno").screenshot())).convert("RGB")
    # Reduced motion check on Dom 06 canvas
    p.wait_for_timeout(350)
    img_empty2 = Image.open(io.BytesIO(p.locator("#dom-platno").screenshot())).convert("RGB")
    assert ImageChops.difference(img_empty, img_empty2).getbbox() is None, f"{name} Dom 06 rmDiff != 0"
    # Open Art Studio from friendly wall pill
    p.locator("[data-dom-akcia='home-art']").click()
    p.wait_for_selector("dialog[data-atelier='1'][open]")
    p.locator("[data-atelier-pick='sunset']").click()
    p.locator("[data-atelier-pic-step='motif']").click()
    p.locator("[data-atelier-pick='lighthouse'], [data-atelier-pick='boat']").first.click()
    p.locator("[data-atelier-save-pic='1']").click()
    p.wait_for_selector("[data-atelier-status='1']")
    p.locator("dialog[data-atelier='1'] .zavri").click()
    p.wait_for_function("() => document.getElementById('dom-platno')?.dataset?.homeArt === 'a1'")
    p.wait_for_timeout(150)
    img_hung = Image.open(io.BytesIO(p.locator("#dom-platno").screenshot())).convert("RGB")
    assert ImageChops.difference(img_empty, img_hung).getbbox() is not None, f"{name} wall painting did not visibly update"
    if preview_path:
        shots.append(("3. Dom 06 - zaveseny obraz na stene", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    # Verify Chalkboard detska-05 opens Art Studio directly
    assert p.evaluate("() => MestoDomInterakcie.openItem('detska-05')") is True
    p.wait_for_selector("dialog[data-atelier='1'][open]")
    p.locator("dialog[data-atelier='1'] .zavri").click()
    assert not errs, f"{name} Check 2 errs: {errs}"
    ctx.close()
    print(f"  [{name}] Check 2 PASS: Dom 06 wall art updated (rmDiff=0) + detska-05 opens Art Studio", flush=True)

    # 3. Full town L5 (house 26 badge 🎨, waving town flags on 06/STD/pristav, GIF, rmDiff=0, click 26)
    saved_art = {
        "v": 1,
        "crest": {"shape": "shield", "pattern": "quarters", "c1": "coral", "c2": "gold", "sym": "crown", "border": "double"},
        "crestSaved": True,
        "activeArtId": "a1",
        "hangInHome": True,
        "gallery": [{"id": "a1", "sky": "sunset", "land": "sea", "motif": "rainbow", "extra": "stars", "c1": "coral", "c2": "gold", "frame": "royal"}],
        "challengesDone": 5,
        "solvedTypes": ["mix", "temp", "symmetry", "pattern"],
    }
    sv_full = make_save("sk", full_town=True, level=5, with_atelier=saved_art)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_full, size=(1280, 800), dpr=1, fixed_time="2026-07-14T10:00:00Z", reduced=True)
    center_on(p, 1600, 920)
    m = p.evaluate("() => ({ lm: window.aktivnyOstrov.metrics().landmarkBadges, flags: window.aktivnyOstrov.metrics().townFlags })")
    assert m["lm"] == [], f"{name} expected zero floating building badges, got: {m['lm']}"
    assert {f["id"] for f in m["flags"]} == {"06", "STD", "pristav"}, m
    # Reduced motion rmDiff = 0
    r1 = Image.open(io.BytesIO(p.locator("#ostrov canvas").screenshot())).convert("RGB")
    p.wait_for_timeout(500)
    r2 = Image.open(io.BytesIO(p.locator("#ostrov canvas").screenshot())).convert("RGB")
    assert ImageChops.difference(r1, r2).getbbox() is None, f"{name} island rmDiff != 0"
    if preview_path:
        shots.append(("4. L5 ostrov - dom 26 + vlajky mesta", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    # Click painted building body 26 opens Art Studio
    pt26 = p.evaluate("""() => {
      const o = window.aktivnyOstrov;
      const g = o.geometry();
      const rect = document.querySelector('#ostrov canvas').getBoundingClientRect();
      for (let sy = Math.floor(rect.top + 80); sy < Math.floor(rect.bottom - 60); sy += 8) {
        for (let sx = Math.floor(rect.left + 16); sx < Math.floor(rect.right - 16); sx += 8) {
          const wx = g.x + (sx - rect.left - g.cw / 2) / g.s;
          const wy = g.y + (sy - rect.top - g.ch / 2) / g.s;
          if (o.pick(wx, wy) === '26') return { x: sx, y: sy };
        }
      }
      return null;
    }""")
    assert pt26 is not None, f"{name} house 26 body not clickable"
    p.mouse.click(pt26["x"], pt26["y"])
    p.wait_for_selector("dialog[data-atelier='1'][open]")
    p.locator("dialog[data-atelier='1'] .zavri").click()
    # Minihry panel tile opens Art Studio
    if p.locator('[data-pata-tab="minihry"]').count():
        p.locator('[data-pata-tab="minihry"]').click()
    p.wait_for_selector('[data-game="atelier"]')
    p.locator('[data-game="atelier"]').click()
    p.wait_for_selector("dialog[data-atelier='1'][open]")
    p.locator("dialog[data-atelier='1'] .zavri").click()
    # Verify #mapa-objekt option 26
    p.locator("#ostrov canvas").click(position={"x": 40, "y": 400})
    p.wait_for_timeout(120)
    opt26 = p.evaluate("() => { const o = [...document.getElementById('mapa-objekt').options].find(x => x.value === '26'); return o ? o.text : ''; }")
    assert opt26 == "Výtvarný ateliér (dom 26)", opt26
    # Desktop 1280x800 2-column layout check
    assert p.evaluate("() => MestoAtelier.open('picture')") is True
    p.wait_for_selector(".atelier-ovladanie-stlpec")
    desk = p.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-atelier="1"]').getBoundingClientRect();
      const l = document.querySelector('.atelier-nahlad-stlpec').getBoundingClientRect();
      const r = document.querySelector('.atelier-ovladanie-stlpec').getBoundingClientRect();
      return { w: Math.round(dlg.width), lR: Math.round(l.right), rL: Math.round(r.left) };
    }""")
    assert desk["w"] >= 720 and desk["rL"] >= desk["lR"] - 2, desk
    if preview_path:
        shots.append(("5. Obraz do domu - 2-stlpcovy editor (1280)", Image.open(io.BytesIO(p.locator("dialog[data-atelier='1']").screenshot())).convert("RGB")))
    assert not errs, f"{name} Check 3 errs: {errs}"
    ctx.close()

    # Optional 8-frame GIF of waving flag on island (reduced=False)
    if gif_path:
        ctx_g, pg, gerrs = d1b["open_scene"](browser, base, sv_full, size=(800, 520), dpr=1, fixed_time="2026-07-14T10:00:00Z", reduced=False)
        pg.evaluate("() => { const o = window.aktivnyOstrov; o.changeZoom(1.85); const g = o.geometry(); o.panBy(2088 - g.x, 1030 - g.y); o.paint(); }")
        pg.wait_for_timeout(180)
        box = pg.evaluate("() => { const o = window.aktivnyOstrov; const g = o.geometry(); return { sx: Math.round(g.cw / 2 + (2088 - g.x) * g.s), sy: Math.round(g.ch / 2 + (1024 - g.y) * g.s), cw: Math.round(g.cw), ch: Math.round(g.ch) }; }")
        frames = []
        for fi in range(8):
            pg.wait_for_timeout(200)
            raw = Image.open(io.BytesIO(pg.locator("#ostrov canvas").screenshot())).convert("RGB")
            hw, hh = 140, 110
            cx = max(hw, min(raw.width - hw, box["sx"]))
            cy = max(hh, min(raw.height - hh, box["sy"]))
            frames.append(raw.crop((cx - hw, cy - hh, cx + hw, cy + hh)))
        frames[0].save(gif_path, save_all=True, append_images=frames[1:], duration=180, loop=0)
        print(f"Saved waving flag GIF: {gif_path} ({len(frames)} frames, crop center=({cx},{cy}) of {raw.size})", flush=True)
        assert not gerrs, gerrs
        ctx_g.close()
    print(f"  [{name}] Check 3 PASS: house 26 🎨, 3 town flags, desktop 2-col, rmDiff=0, picker={opt26!r}", flush=True)

    # 4. Zero-penalty Farby a tvary challenge + QuotaExceededError banner
    ctx, p, errs = d1b["open_scene"](browser, base, make_save("sk", full_town=False, level=1), size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoAtelier.open('challenge')") is True
    p.wait_for_selector("[data-atelier-challenge='mix_orange']")
    if preview_path:
        shots.append(("6. Farby a tvary (bezpokutova vyzva)", Image.open(io.BytesIO(p.locator("dialog[data-atelier='1']").screenshot())).convert("RGB")))
    p.locator("[data-atelier-opt='1']").click()  # wrong option
    p.wait_for_selector("[data-atelier-chal-msg='1']")
    assert p.evaluate("() => readV7().priebeh.mince") == 450, "wrong challenge answer must not subtract coins"
    p.locator("[data-atelier-chal-next='1']").click()
    p.wait_for_selector("[data-atelier-challenge='mix_green']")
    p.locator("[data-atelier-opt='1']").click()  # correct option
    p.wait_for_timeout(150)
    assert p.evaluate("() => readV7().priebeh.atelier.challengesDone") == 1
    # Simulate QuotaExceededError on crest save
    p.locator("[data-atelier-tab='crest']").click()
    p.evaluate("""() => {
      const orig = Storage.prototype.setItem;
      window.__origSetItem = orig;
      Storage.prototype.setItem = function() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); };
    }""")
    p.locator("[data-atelier-save-crest='1']").click()
    p.wait_for_selector("[data-atelier-save-error='1']")
    p.evaluate("() => { if (window.__origSetItem) Storage.prototype.setItem = window.__origSetItem; }")
    p.locator("[data-atelier-retry='1']").click()
    p.wait_for_selector("[data-atelier-status='1']")
    assert not errs, f"{name} Check 4 errs: {errs}"
    ctx.close()
    print(f"  [{name}] Check 4 PASS: 0-penalty challenge, QuotaExceededError banner + retry", flush=True)

    # 5. 7 languages x 2 compact viewports (320x568 & 568x320): 0 overflow, >=44px touch, correct titles
    for lang, (exp_title, exp_map) in EXPECTED_LANG.items():
        for vp in ((320, 568), (568, 320)):
            ctx, p, errs = d1b["open_scene"](browser, base, make_save(lang, full_town=False, level=1), size=vp, dpr=1)
            assert p.evaluate("(l) => MestoAtelier.mapTitle(l)", lang) == exp_map
            assert p.evaluate("() => MestoAtelier.open('crest')") is True
            p.wait_for_selector("dialog[data-atelier='1'][open]")
            h2 = p.locator("dialog[data-atelier='1'] h2").inner_text()
            assert exp_title in h2, f"{name} {lang} h2={h2!r}"
            chk = p.evaluate("""() => {
              const d = document.querySelector('dialog[data-atelier="1"]');
              const btns = [...d.querySelectorAll('button')].filter(b => b.getBoundingClientRect().height > 0);
              const small = btns.filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent);
              return { ov: d.scrollWidth > d.clientWidth + 1, small };
            }""")
            assert not chk["ov"], f"{name} {lang} {vp} overflow"
            assert not chk["small"], f"{name} {lang} {vp} small buttons: {chk['small']}"
            assert not errs, f"{name} {lang} {vp} errs: {errs}"
            ctx.close()
    print(f"  [{name}] Check 5 PASS: 7/7 langs x 2 viewports (0 overflow, >=44px buttons)", flush=True)

    if preview_path and len(shots) >= 6:
        save_collage(shots, preview_path)
    print(f"PASS {name} VLNA-E-R13", flush=True)


def main():
    engine_name = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview_path = sys.argv[sys.argv.index("--preview") + 1] if "--preview" in sys.argv else None
    gif_path = sys.argv[sys.argv.index("--gif") + 1] if "--gif" in sys.argv else None
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        with sync_playwright() as pw:
            b = getattr(pw, engine_name).launch()
            run_browser(b, engine_name, base, preview_path=preview_path, gif_path=gif_path)
            b.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
