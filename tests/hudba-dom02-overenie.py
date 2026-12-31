"""Sequential Playwright verification of Option B: Music School moved to house 02 + static floating badges (🔔 on 02, 📖 on 01).
Usage:
  python3 tests/hudba-dom02-overenie.py chromium --preview <path.png>
  python3 tests/hudba-dom02-overenie.py webkit
"""
import functools, io, json, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
d1b = runpy.run_path(str(ROOT / "tests/vlna-d1b-slavnosti.py"))
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
READY = d1b["READY"]

EXPECTED_LANG = {
    "sk": ("Hudobná škola", "Hudobná škola (dom 02)", "02"),
    "en": ("Music School", "Music School (house 02)", "02"),
    "de": ("Musikschule", "Musikschule (Haus 02)", "02"),
    "ru": ("Музыкальная школа", "Музыкальная школа (дом 02)", "02"),
    "zh-Hans": ("音乐学校", "音乐学校（02号楼）", "02"),
    "ja": ("音楽学校", "音楽学校（02番の家）", "02"),
    "hi": ("संगीत विद्यालय", "संगीत विद्यालय (घर 02)", "02"),
}
OLD_TOWER_WORDS = ["zvonic", "bell tower", "glockenturm", "колокольн", "钟楼", "かねのとう", "घंटाघर"]
ALL_HOUSES = [f"{i:02d}" for i in range(1, 31)]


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
    cw, ch, pad, head = 540, 440, 14, 48
    canvas = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 13), "Hudobna skola na dome 02 + odznaky (02) / (01) · emulovany prehliadac (nie fyzicky telefon)", fill=(23, 60, 57), font=font_for(17))
    fl = font_for(14)
    for i, (label, img) in enumerate(shots[: cols * rows]):
        c, r = i % cols, i // cols
        x = pad + c * (cw + pad)
        y = head + pad + r * (ch + pad)
        draw.rectangle([x, y, x + cw, y + ch], fill=(255, 250, 240), outline=(46, 111, 104), width=2)
        draw.text((x + 10, y + 7), label, fill=(23, 60, 57), font=fl)
        cp = img.copy()
        cp.thumbnail((cw - 14, ch - 38), Image.Resampling.LANCZOS)
        canvas.paste(cp, (x + (cw - cp.width) // 2, y + 32 + (ch - 38 - cp.height) // 2))
    canvas.save(out_path, format="PNG")
    print(f"Saved preview PNG: {out_path} {canvas.size}", flush=True)


def make_save(lang="sk", built=None, level=1, domy_steps=2, with_piano=True, with_song=False, full_town=False):
    if built is None:
        built = ALL_HOUSES[:] if full_town else ["06", "01", "02"]
    levels = {h: level for h in built}
    if full_town:
        levels.update({"F1": 1, "F2": 1, "F3": 1, "F4": 1, "GAR": 1, "TR": 1, "STD": 1})
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    p = sv["priebeh"]
    p["mince"] = 450
    p["hviezdy"] = 60
    p["postaveneDomy"] = built
    p["veci"] = ["obyvacka-08"] if with_piano else []
    p["dom06"] = {"level": level if full_town else 1, "activated": True, "pets": [], "firstPet": False, "petNames": {}, "treats": 0, "treatStep": 0, "care": {}, "walkPet": None, "paint": {}, "bought": {}, "notice": False}
    p["vystavba"]["steps"] = {"domy": 30 if full_town else domy_steps, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["district"] = {"sever": level, "juhozapad": level, "juhovychod": level} if full_town else {}
    p["vystavba"]["levels"] = levels
    if with_song:
        p["hudba"] = {
            "v": 2,
            "level": 1,
            "activeSongId": "s1",
            "useTown": True,
            "daySongId": "s1",
            "nightSongId": "s1",
            "songs": [{"id": "s1", "steps": [0, 2, 4, 2, 0, 2, 4, -1], "bpm": 112, "instrument": "bell", "scale": "pentatonic", "rhythm": "none", "chords": ["none"], "length": 8}],
            "guidedDone": ["vesela"],
            "guidedCount": 1,
            "challengesDone": 0,
            "bakeryJingle": False,
            "squareJingle": False,
            "concertJingle": False,
        }
    return sv


def badge_map(page):
    return {b["id"]: b for b in page.evaluate("() => window.aktivnyOstrov.metrics().landmarkBadges || []")}


def top_bar_bottom(page):
    return page.evaluate("""() => {
      let maxB = 0;
      for (const el of document.querySelectorAll('.dok, .horna-lista, #horna-lista, .stav-lista, header')) {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || el.hidden) continue;
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.top < 120) maxB = Math.max(maxB, r.bottom);
      }
      return maxB;
    }""")


def center_on_houses(page):
    page.evaluate("""() => {
      const o = window.aktivnyOstrov;
      const g = o.geometry();
      o.panBy(1015 - g.x, 620 - g.y);
      o.paint();
    }""")
    page.wait_for_timeout(120)


def find_screen_point_for_id(page, target_id, skip_badges=True):
    return page.evaluate("""([targetId, skipBadges]) => {
      const o = window.aktivnyOstrov;
      const g = o.geometry();
      const canvas = document.querySelector('#ostrov canvas');
      const rect = canvas.getBoundingClientRect();
      const badges = skipBadges ? (o.metrics().landmarkBadges || []) : [];
      const cx0 = g.cw / 2, cy0 = g.ch / 2;
      for (let sy = Math.floor(rect.top + 80); sy < Math.floor(rect.bottom - 60); sy += 8) {
        for (let sx = Math.floor(rect.left + 16); sx < Math.floor(rect.right - 16); sx += 8) {
          const lx = sx - rect.left, ly = sy - rect.top;
          if (badges.some(b => Math.hypot(lx - b.x, ly - b.y) <= b.r + 12)) continue;
          const wx = g.x + (lx - cx0) / g.s;
          const wy = g.y + (ly - cy0) / g.s;
          if (o.pick(wx, wy) === targetId) return { x: sx, y: sy, wx: Math.round(wx), wy: Math.round(wy) };
        }
      }
      return null;
    }""", [target_id, skip_badges])


def close_open_dialogs(page):
    page.evaluate("() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); }")
    page.wait_for_timeout(80)


def run_browser(browser, name, base, preview_path=None):
    print(f"START {name} {browser.version} HUDBA-DOM02", flush=True)
    shots = []

    # 1. Pre-02 state: only 06 and 01 built -> 0 floating badges, Minihry has kronika+atelier (no hudba), town music locked
    sv_pre = make_save("sk", built=["06", "01"], level=1, domy_steps=1, with_piano=True)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_pre, size=(390, 844), dpr=1, fixed_time="2026-07-14T10:00:00Z")
    center_on_houses(p)
    bm = badge_map(p)
    assert bm == {}, f"{name} pre-02 expected zero building badges, got: {bm}"
    assert p.evaluate("() => MestoHudobnaSkola.hasBellTower(readV7())") is False
    # Open Minihry tab: kronika + atelier visible, hudba NOT visible
    p.locator('[data-pata-tab="minihry"], .mini-section').first.wait_for(timeout=8000)
    if p.locator('[data-pata-tab="minihry"]').count():
        p.locator('[data-pata-tab="minihry"]').click()
    p.wait_for_selector('[data-game="kronika"]')
    assert p.locator('[data-game="atelier"]').count() == 1
    assert p.locator('[data-game="hudba"]').count() == 0
    # Tapping kronika tile opens Kronika
    p.locator('[data-game="kronika"]').click()
    p.wait_for_selector("dialog.kronika-dialog[open]", timeout=8000)
    close_open_dialogs(p)
    # Direct click on painted house 01 also opens Kronika
    pt01 = find_screen_point_for_id(p, "01", skip_badges=False)
    assert pt01 is not None, f"{name} pre-02 house 01 body not clickable"
    p.mouse.click(pt01["x"], pt01["y"])
    p.wait_for_selector("dialog.kronika-dialog[open]", timeout=8000)
    assert not errs, f"{name} pre-02 errs: {errs}"
    ctx.close()
    print(f"  [{name}] Check 1 PASS: pre-02 has 0 building badges, Minihry has kronika+atelier (no hudba), body(01) opens Kronika", flush=True)

    # 2. L1 (06, 01, 02) -> 0 floating badges, Minihry has hudba+atelier+kronika, click body(02)/tile opens Music School
    sv_l1 = make_save("sk", built=["06", "01", "02"], level=1, domy_steps=2, with_piano=True)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_l1, size=(390, 844), dpr=1, fixed_time="2026-07-14T10:00:00Z")
    center_on_houses(p)
    bm = badge_map(p)
    assert bm == {}, f"{name} L1 expected zero building badges, got: {bm}"
    # Open Minihry tab and verify hudba + atelier + kronika
    if p.locator('[data-pata-tab="minihry"]').count():
        p.locator('[data-pata-tab="minihry"]').click()
    p.wait_for_selector('[data-game="hudba"]')
    assert p.locator('[data-game="atelier"]').count() == 1 and p.locator('[data-game="kronika"]').count() == 1
    if preview_path:
        shots.append(("1. L1 ostrov bez znaciek + Minihry", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    # Check #mapa-objekt title
    p.locator("#ostrov canvas").click(position={"x": 40, "y": 400})
    p.wait_for_timeout(120)
    opt02 = p.evaluate("() => { const o = [...document.getElementById('mapa-objekt').options].find(x => x.value === '02'); return o ? o.text : ''; }")
    assert opt02 == "Hudobná škola (dom 02)", f"{name} unexpected option 02: {opt02!r}"
    # Click Minihry tile hudba opens Music School
    p.locator('[data-game="hudba"]').click()
    p.wait_for_selector("dialog[data-hudba-skola='1'][open]", timeout=8000)
    h2 = p.locator("dialog[data-hudba-skola='1'] h2").inner_text()
    assert "Hudobná škola" in h2, h2
    if preview_path:
        shots.append(("4. Klik na Minihry -> Hudobna skola", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    close_open_dialogs(p)
    # Click body of 02 directly opens Music School
    pt02 = find_screen_point_for_id(p, "02", skip_badges=False)
    assert pt02 is not None, f"{name} L1 no visible body pixel for 02"
    p.mouse.click(pt02["x"], pt02["y"])
    p.wait_for_selector("dialog[data-hudba-skola='1'][open]", timeout=8000)
    close_open_dialogs(p)
    # Click body of 01 directly opens Kronika
    pt01 = find_screen_point_for_id(p, "01", skip_badges=False)
    assert pt01 is not None, f"{name} L1 no visible body pixel for 01"
    p.mouse.click(pt01["x"], pt01["y"])
    p.wait_for_selector("dialog.kronika-dialog[open]", timeout=8000)
    assert not errs, f"{name} L1 errs: {errs}"
    ctx.close()
    print(f"  [{name}] Check 2 PASS: L1 0 badges, Minihry hudba+atelier+kronika, body(02)/tile open Music School, picker={opt02!r}", flush=True)

    # 3. Full town L3 & L5 (390x844 day, 1280x800 night), 0 badges, rmDiff = 0, click 04 must NOT open Music School
    for lv, vp, tstamp, tag in [
        (3, (390, 844), "2026-07-14T10:00:00Z", "L3-390-day"),
        (5, (390, 844), "2026-07-14T10:00:00Z", "L5-390-day"),
        (5, (1280, 800), "2026-07-14T22:30:00Z", "L5-1280-night"),
    ]:
        sv_full = make_save("sk", full_town=True, level=lv)
        ctx, p, errs = d1b["open_scene"](browser, base, sv_full, size=vp, dpr=1, fixed_time=tstamp, reduced=True)
        center_on_houses(p)
        bm = badge_map(p)
        assert bm == {}, f"{name} {tag} expected zero building badges, got: {bm}"
        if preview_path and tag == "L5-390-day":
            shots.append(("2. L5 ostrov 390x844 (bez znaciek)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        if preview_path and tag == "L5-1280-night":
            shots.append(("3. L5 ostrov 1280x800 (noc bez znaciek)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))

        # Check rmDiff = 0 on L5-390-day
        if tag == "L5-390-day":
            raw1 = Image.open(io.BytesIO(p.locator("#ostrov canvas").screenshot())).convert("RGB")
            p.wait_for_timeout(500)
            raw2 = Image.open(io.BytesIO(p.locator("#ostrov canvas").screenshot())).convert("RGB")
            diff = ImageChops.difference(raw1, raw2)
            bbox = diff.getbbox()
            rm_diff = 0 if bbox is None else sum(1 for px in diff.get_flattened_data() if px != (0, 0, 0))
            assert rm_diff == 0, f"{name} rmDiff != 0: {rm_diff} bbox={bbox}"

        # Click 02 body opens Music School
        pt02 = find_screen_point_for_id(p, "02", skip_badges=False)
        assert pt02 is not None, f"{name} {tag} 02 body not clickable"
        p.mouse.click(pt02["x"], pt02["y"])
        p.wait_for_selector("dialog[data-hudba-skola='1'][open]", timeout=8000)
        close_open_dialogs(p)
        # Selecting 04 must NOT open Music School
        p.evaluate("() => window.aktivnyOstrov.selectObject('04')")
        p.wait_for_timeout(180)
        assert p.locator("dialog[data-hudba-skola='1'][open]").count() == 0, f"{name} {tag} selecting 04 must NOT open Music School"
        assert not errs, f"{name} {tag} errs: {errs}"
        ctx.close()
        print(f"  [{name}] Check 3 ({tag}) PASS: 0 badges, body(02) opens Music School, 04 does not", flush=True)

    # 4. 7-language check: mapTitle, titleTower, townLocked, bakeryLocked, pianoTeaser, melodyOwn
    for lang, (exp_title, exp_map, exp_num) in EXPECTED_LANG.items():
        # Pre-02 check: locked copy + pianoTeaser
        sv_lpre = make_save(lang, built=["06", "01"], level=1, domy_steps=1, with_piano=True)
        ctx, p, errs = d1b["open_scene"](browser, base, sv_lpre, size=(390, 844), dpr=1, fixed_time="2026-07-14T10:00:00Z")
        mt = p.evaluate("(l) => MestoHudobnaSkola.mapTitle(l)", lang)
        assert mt == exp_map and "04" not in mt, f"{name} {lang} mapTitle={mt!r}"
        p.evaluate("() => MestoHudobnaSkola.openStudio()")
        p.wait_for_selector("[data-town-locked='1']")
        locked_txt = p.locator("[data-town-locked='1']").inner_text()
        assert exp_num in locked_txt and "04" not in locked_txt, f"{name} {lang} townLocked={locked_txt!r}"
        for w in OLD_TOWER_WORDS:
            assert w not in locked_txt.lower(), f"{name} {lang} old word {w!r} in townLocked: {locked_txt!r}"
        close_open_dialogs(p)
        p.evaluate("() => MestoHudobnaSkola.open('bakery')")
        p.wait_for_selector("[data-bakery-locked='1']")
        bk_txt = p.locator("[data-bakery-locked='1']").inner_text()
        assert exp_num in bk_txt and "04" not in bk_txt, f"{name} {lang} bakeryLocked={bk_txt!r}"
        close_open_dialogs(p)
        p.evaluate("() => MestoDomInterakcie.openItem('obyvacka-08')")
        p.wait_for_selector("dialog.dom-interakcia-dialog[open]")
        piano_txt = p.locator("dialog.dom-interakcia-dialog").inner_text()
        assert "04" not in piano_txt, f"{name} {lang} piano dialog leaked 04: {piano_txt!r}"
        for w in OLD_TOWER_WORDS:
            assert w not in piano_txt.lower(), f"{name} {lang} old word {w!r} in piano dialog: {piano_txt!r}"
        assert not errs, f"{name} {lang} pre-02 lang errs: {errs}"
        ctx.close()

        # Built-02 check: titleTower + festival melodyOwn (Mikuláš 2026-12-05)
        sv_l02 = make_save(lang, built=["06", "01", "02"], level=1, domy_steps=2, with_piano=True, with_song=True)
        ctx, p, errs = d1b["open_scene"](browser, base, sv_l02, fixed_time="2026-12-05T10:00:00Z", size=(390, 844), dpr=1)
        p.evaluate("() => MestoHudobnaSkola.open('guided')")
        p.wait_for_selector("dialog[data-hudba-skola='1'][open]")
        h2 = p.locator("dialog[data-hudba-skola='1'] h2").inner_text()
        assert exp_title in h2 and "04" not in h2, f"{name} {lang} titleTower={h2!r}"
        for w in OLD_TOWER_WORDS:
            assert w not in h2.lower(), f"{name} {lang} old word {w!r} in titleTower: {h2!r}"
        close_open_dialogs(p)
        p.evaluate("() => MestoSlavnosti.open()")
        p.wait_for_selector("dialog.plaz-slavnost[open]")
        ftxt = p.locator("dialog.plaz-slavnost").inner_text()
        assert exp_num in ftxt and "04" not in ftxt, f"{name} {lang} melodyOwn={ftxt!r}"
        for w in OLD_TOWER_WORDS:
            assert w not in ftxt.lower(), f"{name} {lang} old word {w!r} in melodyOwn: {ftxt!r}"
        assert not errs, f"{name} {lang} 02 lang errs: {errs}"
        ctx.close()
    # Static check for all 7 pianoTeaser fallback lines
    teasers = [ln for ln in (ROOT / "hra/js/dom-interakcie.js").read_text(encoding="utf-8").splitlines() if "pianoTeaser:" in ln]
    assert len(teasers) == 7, f"expected 7 pianoTeaser strings, got {len(teasers)}"
    for ln in teasers:
        assert "02" in ln and "04" not in ln, f"bad pianoTeaser: {ln}"
        for w in OLD_TOWER_WORDS:
            assert w not in ln.lower(), f"old word {w!r} in pianoTeaser: {ln}"
    print(f"  [{name}] Check 4 PASS: 7/7 languages verified (0 legacy 04/bell-tower words)", flush=True)

    if preview_path and len(shots) == 4:
        # Order shots 1, 2, 3, 4 nicely
        ordered = [shots[0], shots[2], shots[3], shots[1]]
        save_collage(ordered, preview_path)
    print(f"PASS {name} HUDBA-DOM02", flush=True)


def main():
    engine_name = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview_path = None
    if "--preview" in sys.argv:
        preview_path = sys.argv[sys.argv.index("--preview") + 1]
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        with sync_playwright() as pw:
            b = getattr(pw, engine_name).launch()
            run_browser(b, engine_name, base, preview_path=preview_path)
            b.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
