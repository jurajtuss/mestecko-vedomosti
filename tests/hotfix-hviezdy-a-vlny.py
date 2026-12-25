"""Hotfix verification & visual capture for night sky star scatter and painterly sea waves.

Checks:
1. Night sky stars (`extStars` in ostrov-prostredie.js & `stars` in zive-mesto.js):
   - Zero straight-line diagonal runs (max collinear <= 3)
   - Visible at dusk (16:20 CET Bratislava, Dec 25) and deep night (23:30)
   - topSeam < 10.0 on mobile 390x844 DPR 2
   - `prostredie:surfFoam` registered in bitmapMetrics()
2. Full coastline wave audit on 2720x1530 V0_start_leto.webp scene canvas:
   - Former bad spots have maxDiff == 0 across [0.0, 1.4, 2.8, 4.2] s:
     R11 east grass (2585,935), R5 west cliff (116,845), R6 SE cliff (1965,1320),
     R1 SW boulder (228,1360), RIPPLE[31] boulder (920,1422)
   - East cove B3 animates cleanly at harbourProgress=0 (diff > 18) and has 0 diff at harbourProgress=12
   - South beach B0, SW cove B1, and West cove B2 animate smoothly (diff > 20)
3. Reduced motion (rmDiff == 0) + Z08 Winter Night open Shop (emulated FPS >= 30.0, peakMiB < 95.0, errors = 0, v7).
4. Optional --capture-dir creates crisp 4-panel PNG, 2 animated GIFs, and contact strips for Visual QA.

Run:
  python3 tests/hotfix-hviezdy-a-vlny.py --engine chromium --capture-dir <dir>
  python3 tests/hotfix-hviezdy-a-vlny.py --engine webkit
"""
import argparse
import base64
import functools
import http.server
import io
import json
import math
from pathlib import Path
import re
import threading
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def load_font(size):
    for p in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def decode_data_url(url):
    _, b64 = url.split(",", 1)
    return Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")


def check_star_scatter():
    p_src = (ROOT / "hra/js/ostrov-prostredie.js").read_text(encoding="utf-8")
    z_src = (ROOT / "hra/js/zive-mesto.js").read_text(encoding="utf-8")

    m_ext = re.search(r"const extStars\s*=\s*\[(.*?)\];", p_src, re.S)
    m_plt = re.search(r"const stars\s*=\s*\[(.*?)\];", z_src, re.S)
    assert m_ext, "Missing extStars array in ostrov-prostredie.js"
    assert m_plt, "Missing stars array in zive-mesto.js"

    ext_pts = [(float(x), float(y)) for x, y in re.findall(r"\[\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,", m_ext.group(1))]
    plt_pts = [(float(x) / 2720.0, float(y) / 240.0) for x, y in re.findall(r"\[\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,", m_plt.group(1))]
    assert len(ext_pts) == 24, f"Expected 24 extStars, got {len(ext_pts)}"
    assert len(plt_pts) == 37, f"Expected 37 plate stars, got {len(plt_pts)}"

    def max_collinear(pts, aspect, eps):
        spts = [(x * aspect, y) for x, y in pts]
        best = 0
        for i in range(len(spts)):
            for j in range(i + 1, len(spts)):
                dx = spts[j][0] - spts[i][0]
                dy = spts[j][1] - spts[i][1]
                L = math.hypot(dx, dy)
                if L < 1e-6:
                    continue
                cnt = 0
                for k in range(len(spts)):
                    d = abs((spts[k][0] - spts[i][0]) * dy - (spts[k][1] - spts[i][1]) * dx) / L
                    if d < eps:
                        cnt += 1
                if cnt > best:
                    best = cnt
        return best

    ext_col = max_collinear(ext_pts, 2.4, 0.005)
    plt_col = max_collinear(plt_pts, 2720.0 / 240.0, 0.005)
    assert ext_col <= 3, f"extStars collinear run too long: {ext_col}"
    assert plt_col <= 3, f"plate stars collinear run too long: {plt_col}"
    # Verify moon clearance (156, 92) r >= 50
    for nx, ny in plt_pts:
        sx, sy = nx * 2720.0, ny * 240.0
        assert math.hypot(sx - 156, sy - 92) >= 50, f"Star too close to moon: {(sx, sy)}"
    return {"extCount": len(ext_pts), "extMaxCol": ext_col, "pltCount": len(plt_pts), "pltMaxCol": plt_col}


def make_save(noc=False, seasons=None, full=True):
    if full:
        postavene = ["06"] + [f"{i:02d}" for i in range(1, 31) if i != 6]
        levels = {"GAR": 5, "TR": 5, "F1": 5, "F2": 5, "F3": 5, "F4": 5, "STD": 5}
        steps = {"domy": 33, "auto": 10, "draha": 10, "tovarne": 12, "stadion": 5}
        land = [{"id": eid, "progress": 12, "paid": True} for eid in ("okruh", "breh", "pristav", "trening")]
    else:
        # Screenshot 2 style: stadium built, no harbour yet
        postavene = ["06", "01", "02", "03", "04", "05", "07", "08", "09", "10", "11"]
        levels = {"GAR": 1, "TR": 0, "F1": 0, "F2": 0, "F3": 0, "F4": 0, "STD": 3}
        steps = {"domy": 11, "auto": 7, "draha": 0, "tovarne": 0, "stadion": 3}
        land = []
    ozdoby = {k: True for k in ["plaz", "fontana", "lavicka", "zahon", "lampa"]}
    if noc:
        ozdoby["noc"] = True
    for s in (seasons or []):
        ozdoby[s] = True
    return {
        "verzia": 7, "revizia": 19,
        "nastavenia": {"jazyk": "sk", "jazykRozhrania": "sk", "zvuk": False, "zvolenyJazyk": True, "vek": 9, "rocnik": 4},
        "odpovedK02": None,
        "cakajuce": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "posledne": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "priebeh": {
            "mince": 500, "hviezdy": 1200, "prvyDom": None, "postaveneDomy": postavene,
            "mesto": {"meno": "Bratislava", "farba": None},
            "dom06": {"level": 5 if full else 2, "pets": [], "activated": False, "firstPet": False, "bought": {}, "paint": {}},
            "urovenDomu": 5 if full else 2, "ozdoby": ozdoby, "pristav3d": {"ship": 2 if full else 0},
            "vystavba": {
                "steps": steps,
                "partial": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
                "district": {"sever": 5, "juhozapad": 5, "juhovychod": 5} if full else {"sever": 2, "juhozapad": 2, "juhovychod": 1},
                "levels": levels,
                "land": land,
                "carUp": 0, "permitsUsed": 0, "vouchersUsed": 0, "grade": "lower",
                "tasks": {"math": 250, "factory": 250, "chemistry": 150, "repeats": 0, "fixes": 0, "streak": 0, "runs": 0, "badges": []},
                "subjects": {},
            },
        },
    }


def open_page(browser, url, iso_date, save_obj, errors, vp=(390, 844), dpr=2, is_mobile=True, reduced_motion=False):
    ctx = browser.new_context(
        viewport={"width": vp[0], "height": vp[1]},
        device_scale_factor=dpr,
        is_mobile=is_mobile,
        has_touch=is_mobile,
        timezone_id="Europe/Bratislava",
        reduced_motion="reduce" if reduced_motion else "no-preference",
    )
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None)
    p.route("https://**/*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
    save_json = json.dumps(json.dumps(save_obj))
    p.add_init_script(f"""(() => {{
      const OrigDate = Date, fixed = new OrigDate({json.dumps(iso_date)});
      class MockDate extends OrigDate {{
        constructor(...a) {{ super(...(a.length ? a : [fixed.getTime()])); }}
        static now() {{ return fixed.getTime(); }}
      }}
      window.Date = MockDate;
      try {{ if (!localStorage.getItem('mestecko-vedomosti-stav')) localStorage.setItem('mestecko-vedomosti-stav', {save_json}); }} catch {{}}
    }})();""")
    p.goto(url, wait_until="domcontentloaded")
    p.wait_for_function(
        "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')",
        timeout=25000,
    )
    p.wait_for_function(
        "() => aktivnyOstrov.metrics().currentBreakdown.some(i => i.name === 'atlas:prostredie-2k')",
        timeout=15000,
    )
    p.wait_for_timeout(450)
    return ctx, p


def make_strip(frames, title_prefix, out_path):
    idxs = [0, len(frames) // 3, (2 * len(frames)) // 3, len(frames) - 1]
    fw, fh = frames[0].size
    tw = 420
    th = int(fh * (tw / fw))
    pad = 12
    hdr = 34
    sheet = Image.new("RGB", (pad * 3 + tw * 2, pad * 3 + (th + hdr) * 2), (24, 34, 46))
    d = ImageDraw.Draw(sheet)
    f = load_font(16)
    for k, idx in enumerate(idxs):
        col, row = k % 2, k // 2
        x = pad + col * (tw + pad)
        y = pad + row * (th + hdr + pad)
        d.text((x + 4, y + 6), f"{title_prefix} · snímka {idx + 1}/{len(frames)}", fill=(235, 244, 255), font=f)
        sheet.paste(frames[idx].resize((tw, th), Image.Resampling.LANCZOS), (x, y + hdr))
    sheet.save(out_path)


def run_browser(browser, name, base, capture_dir):
    errors = []
    star_info = check_star_scatter()

    # 1. Dusk 16:20 CET Bratislava (matches Juraj's Screenshot 1)
    ctx_dusk, p_dusk = open_page(browser, base, "2026-12-25T15:20:00Z", make_save(noc=False, full=False), errors)
    p_dusk.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
    p_dusk.wait_for_timeout(200)
    dusk_info = p_dusk.evaluate("""() => {
      const m = aktivnyOstrov.metrics();
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const geo = aktivnyOstrov.geometry();
      const dpr = cv.width / geo.cw;
      const top = Math.round((geo.ch / 2 - geo.y * geo.s) * dpr);
      const pw = cv.width;
      const rowDiff = (y1, y2) => {
        const a = g.getImageData(0, y1, pw, 1).data;
        const b = g.getImageData(0, y2, pw, 1).data;
        let s = 0;
        for (let i = 0; i < a.length; i += 4) s += (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3;
        return Math.round((s / pw) * 100) / 100;
      };
      const names = m.currentBreakdown.map(i => i.name);
      return {
        phase: m.phase,
        nf: Math.round((m.nightFraction || 0) * 100) / 100,
        top,
        topSeam: top > 4 ? rowDiff(top - 2, top + 2) : 0,
        hasSurfFoam: names.includes('prostredie:surfFoam'),
      };
    }""")
    assert dusk_info["hasSurfFoam"], dusk_info
    assert dusk_info["topSeam"] < 10.0, dusk_info
    dusk_shot = Image.open(io.BytesIO(p_dusk.screenshot(type="png"))).convert("RGB") if capture_dir else None

    # 2. Coastline wave audit on V0_start_leto.webp + harbourProgress=0 vs 12
    coast_chk = p_dusk.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const cv = document.createElement('canvas');
      cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const view = { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 };
      const grab = (x, y, w, h) => new Uint8ClampedArray(g.getImageData(x, y, w, h).data);
      const maxDiff = (a, b) => {
        let m = 0;
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
          if (d > m) m = d;
        }
        return m;
      };
      const baseSpots = [
        ["R11_east_grass", 2567, 923, 36, 24],
        ["R5_west_cliff",  98,   833, 36, 24],
        ["R6_se_cliff",    1947, 1308, 36, 24],
        ["R1_sw_boulder",  210,  1348, 36, 24],
        ["RIP31_boulder",  908,  1416, 24, 12],
      ];
      g.clearRect(0, 0, 2720, 1530);
      g.drawImage(snap, 0, 0);
      const spotBase = Object.fromEntries(baseSpots.map(([k, x, y, w, h]) => [k, grab(x, y, w, h)]));
      const b3Base = grab(2130, 760, 95, 80);

      const spotLeaks = Object.fromEntries(baseSpots.map(([k]) => [k, 0]));
      const b0Bufs = [], b1Bufs = [], b2Bufs = [], b3ZeroBufs = [];
      let b3BuiltDiff = 0;

      const times = [0.0, 1.4, 2.8, 4.2];
      for (const t of times) {
        g.clearRect(0, 0, 2720, 1530);
        g.drawImage(snap, 0, 0);
        MestoProstredie.drawUnderActors(g, { night: false, nightFraction: 0, options: { items: {} }, parks: {}, levels: {}, harbourProgress: 0 }, t, false, view, null, null, []);
        for (const [k, x, y, w, h] of baseSpots) {
          spotLeaks[k] = Math.max(spotLeaks[k], maxDiff(spotBase[k], grab(x, y, w, h)));
        }
        b0Bufs.push(grab(1050, 1338, 700, 76));
        b1Bufs.push(grab(490, 1325, 132, 48));
        b2Bufs.push(grab(205, 920, 88, 82));
        b3ZeroBufs.push(grab(2130, 760, 95, 80));

        // harbourProgress=12 must NOT draw B3 surf over built harbour
        g.clearRect(0, 0, 2720, 1530);
        g.drawImage(snap, 0, 0);
        MestoProstredie.drawUnderActors(g, { night: false, nightFraction: 0, options: { items: {} }, parks: {}, levels: {}, harbourProgress: 12 }, t, false, view, null, null, []);
        b3BuiltDiff = Math.max(b3BuiltDiff, maxDiff(b3Base, grab(2130, 760, 95, 80)));
      }
      const pairMax = (bufs) => {
        let m = 0;
        for (let i = 0; i < bufs.length; i++) for (let j = i + 1; j < bufs.length; j++) m = Math.max(m, maxDiff(bufs[i], bufs[j]));
        return m;
      };
      cv.width = 1; cv.height = 1;
      return {
        spotLeaks,
        b0Diff: pairMax(b0Bufs),
        b1Diff: pairMax(b1Bufs),
        b2Diff: pairMax(b2Bufs),
        b3ZeroDiff: pairMax(b3ZeroBufs),
        b3BuiltDiff,
      };
    }""")
    for k, v in coast_chk["spotLeaks"].items():
        assert v == 0, f"Leak on former bad spot {k}={v}: {coast_chk}"
    assert coast_chk["b3ZeroDiff"] > 18, coast_chk
    assert coast_chk["b3BuiltDiff"] == 0, f"B3 surf drew over built harbour: {coast_chk}"
    assert coast_chk["b0Diff"] > 20 and coast_chk["b1Diff"] > 20 and coast_chk["b2Diff"] > 20, coast_chk

    # Capture zoomed East cove (matching Screenshot 2) + South/West coves animations
    east_frames = []
    jw_frames = []
    if capture_dir:
        raw_east = p_dusk.evaluate("""() => {
          const snap = aktivnyOstrov.snapshot();
          const cv = document.createElement('canvas');
          cv.width = 2720; cv.height = 1530;
          const g = cv.getContext('2d');
          const outCv = document.createElement('canvas');
          outCv.width = 640; outCv.height = 560;
          const og = outCv.getContext('2d');
          const view = { left: 0, right: 2720, top: 0, bottom: 1530, scale: 1 };
          const model = { scene: snap, night: false, nightFraction: 0, season: 'leto', options: { items: { plaz: false, fontana: true } }, parks: {}, levels: { STD: 3 }, harbourProgress: 0, drawnItems: [], facades: new Map() };
          const urls = [];
          for (let i = 0; i < 16; i++) {
            const t = (i / 16) * 6.0;
            g.clearRect(0, 0, 2720, 1530);
            g.drawImage(snap, 0, 0);
            MestoProstredie.drawUnderActors(g, model, t, false, view, null, null, []);
            og.clearRect(0, 0, 640, 560);
            og.drawImage(cv, 2080, 660, 640, 560, 0, 0, 640, 560);
            urls.push(outCv.toDataURL('image/png'));
          }
          cv.width = 1; cv.height = 1; outCv.width = 1; outCv.height = 1;
          return urls;
        }""")
        east_frames = [decode_data_url(u) for u in raw_east]

        raw_jw = p_dusk.evaluate("""() => {
          const snap = aktivnyOstrov.snapshot();
          const cv = document.createElement('canvas');
          cv.width = 2720; cv.height = 1530;
          const g = cv.getContext('2d');
          const outCv = document.createElement('canvas');
          outCv.width = 760; outCv.height = 360;
          const og = outCv.getContext('2d');
          const view = { left: 0, right: 2720, top: 0, bottom: 1530, scale: 1 };
          const model = { scene: snap, night: false, nightFraction: 0, season: 'leto', options: { items: { plaz: false, fontana: true } }, parks: {}, levels: {}, harbourProgress: 0, drawnItems: [], facades: new Map() };
          const urls = [];
          for (let i = 0; i < 16; i++) {
            const t = (i / 16) * 6.0;
            g.clearRect(0, 0, 2720, 1530);
            g.drawImage(snap, 0, 0);
            MestoProstredie.drawUnderActors(g, model, t, false, view, null, null, []);
            og.fillStyle = '#0e3c4c';
            og.fillRect(0, 0, 760, 360);
            // Left: West cove + SW cliffs (0..540, 860..1460)
            og.drawImage(cv, 20, 860, 540, 600, 6, 12, 302, 336);
            // Right top: SW cove + boulders (140..720, 1270..1490)
            og.drawImage(cv, 140, 1270, 580, 220, 316, 12, 438, 166);
            // Right bottom: Main south beach B0 (960..1860, 1290..1520)
            og.drawImage(cv, 960, 1290, 900, 230, 316, 184, 438, 164);
            urls.push(outCv.toDataURL('image/png'));
          }
          cv.width = 1; cv.height = 1; outCv.width = 1; outCv.height = 1;
          return urls;
        }""")
        jw_frames = [decode_data_url(u) for u in raw_jw]

    ctx_dusk.close()

    # 3. Deep summer night 23:30 (mobile 390x844 DPR 2) -> capture + topSeam
    ctx_night, p_night = open_page(browser, base, "2026-07-15T23:30:00Z", make_save(noc=True, full=True), errors)
    p_night.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
    p_night.wait_for_timeout(200)
    night_info = p_night.evaluate("""() => {
      const m = aktivnyOstrov.metrics();
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const geo = aktivnyOstrov.geometry();
      const dpr = cv.width / geo.cw;
      const top = Math.round((geo.ch / 2 - geo.y * geo.s) * dpr);
      const pw = cv.width;
      const rowDiff = (y1, y2) => {
        const a = g.getImageData(0, y1, pw, 1).data;
        const b = g.getImageData(0, y2, pw, 1).data;
        let s = 0;
        for (let i = 0; i < a.length; i += 4) s += (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3;
        return Math.round((s / pw) * 100) / 100;
      };
      // Check upper sky contains visible star dots (brighter than mean sky)
      const skyH = Math.max(20, top - 16);
      const sd = g.getImageData(0, 8, pw, skyH).data;
      let lumSum = 0, brightPx = 0;
      const px = pw * skyH;
      for (let i = 0; i < sd.length; i += 4) {
        const l = 0.299 * sd[i] + 0.587 * sd[i+1] + 0.114 * sd[i+2];
        lumSum += l;
      }
      const meanL = lumSum / px;
      for (let i = 0; i < sd.length; i += 4) {
        const l = 0.299 * sd[i] + 0.587 * sd[i+1] + 0.114 * sd[i+2];
        if (l > meanL + 32) brightPx++;
      }
      return { nf: Math.round((m.nightFraction || 0) * 100) / 100, topSeam: top > 4 ? rowDiff(top - 2, top + 2) : 0, meanSkyL: Math.round(meanL * 10) / 10, brightStarPx: brightPx };
    }""")
    assert night_info["topSeam"] < 10.0, night_info
    assert night_info["brightStarPx"] > 10, f"Night stars invisible: {night_info}"
    night_shot = Image.open(io.BytesIO(p_night.screenshot(type="png"))).convert("RGB") if capture_dir else None
    ctx_night.close()

    # 4. Reduced motion check (rmDiff == 0)
    ctx_rm, p_rm = open_page(browser, base, "2026-07-15T23:30:00Z", make_save(noc=True, full=True), errors, reduced_motion=True)
    rm_diff = p_rm.evaluate("""async () => {
      aktivnyOstrov.changeZoom(0.01);
      aktivnyOstrov.paint();
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const a = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      await new Promise(r => setTimeout(r, 850));
      aktivnyOstrov.paint();
      const b = g.getImageData(0, 0, cv.width, cv.height).data;
      let m = 0;
      for (let i = 0; i < a.length; i += 4) {
        m = Math.max(m, Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
      }
      return m;
    }""")
    ctx_rm.close()
    assert rm_diff == 0, f"Reduced motion drift: {rm_diff}"

    # 5. Z08 Winter Night open Shop (390x844 DPR 2)
    ctx_z08, p_z08 = open_page(browser, base, "2026-01-15T23:30:00Z", make_save(noc=True, seasons=["zima"], full=True), errors)
    p_z08.locator("#otvor-obchod").click()
    p_z08.wait_for_selector("#mesto-dialog[open]", timeout=10000)
    p_z08.wait_for_timeout(500)
    p_z08.evaluate("() => { aktivnyOstrov.resetPeakRam(); }")
    z08 = p_z08.evaluate("""() => new Promise(resolve => {
      let frames = 0;
      const t0 = performance.now();
      function step(now) {
        frames++;
        if (now - t0 >= 3000) {
          const m = aktivnyOstrov.metrics();
          const st = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav') || '{}');
          resolve({ fps: Math.round((frames / ((now - t0) / 1000)) * 10) / 10, peakMiB: m.peakBitmapRamMiB, verzia: st.verzia });
          return;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    })""")
    ctx_z08.close()
    assert z08["fps"] >= 30.0, z08
    assert z08["peakMiB"] < 95.0, z08
    assert z08["verzia"] == 7, z08
    assert not errors, f"{name} errors: {errors}"

    # Build preview assets if requested
    if capture_dir:
        capture_dir.mkdir(parents=True, exist_ok=True)
        east_frames[0].save(
            capture_dir / "Hotfix_anim_vychod_more.gif",
            save_all=True, append_images=east_frames[1:], duration=140, loop=0, optimize=True,
        )
        jw_frames[0].save(
            capture_dir / "Hotfix_anim_juh_zapad_plaze.gif",
            save_all=True, append_images=jw_frames[1:], duration=140, loop=0, optimize=True,
        )
        make_strip(east_frames, "Východná zátoka", capture_dir / "strip_vychod_more.png")
        make_strip(jw_frames, "Západ & Juh pláže", capture_dir / "strip_juh_zapad.png")

        # 4-panel overview PNG
        pw, ph, pad, hdr = 620, 480, 18, 40
        out = Image.new("RGB", (pad * 3 + pw * 2, pad * 3 + (ph + hdr) * 2), (20, 29, 41))
        d = ImageDraw.Draw(out)
        f = load_font(18)

        def crop_sky_panel(img):
            w, h = img.size
            # Show top ~56% (header + full sky + top of island)
            crop = img.crop((0, int(h * 0.09), w, int(h * 0.62)))
            crop.thumbnail((pw, ph), Image.Resampling.LANCZOS)
            bg = Image.new("RGB", (pw, ph), (16, 24, 38))
            bg.paste(crop, ((pw - crop.width) // 2, (ph - crop.height) // 2))
            return bg

        def fit_panel(img):
            c = img.copy()
            c.thumbnail((pw, ph), Image.Resampling.LANCZOS)
            bg = Image.new("RGB", (pw, ph), (14, 48, 62))
            bg.paste(c, ((pw - c.width) // 2, (ph - c.height) // 2))
            return bg

        panels = [
            (0, 0, "1. Mobil · Podvečer (16:20) · Rozhádzané hviezdy", crop_sky_panel(dusk_shot)),
            (1, 0, "2. Mobil · Noc (23:30) · Hviezdy a mesiac", crop_sky_panel(night_shot)),
            (0, 1, "3. Východná zátoka · Pena po brehu, 0 oblúkov", fit_panel(east_frames[5])),
            (1, 1, "4. Západná zátoka a južná pláž · Bez divných vĺn", fit_panel(jw_frames[6])),
        ]
        for col, row, title, pimg in panels:
            x = pad + col * (pw + pad)
            y = pad + row * (ph + hdr + pad)
            d.text((x + 6, y + 8), title, fill=(238, 246, 255), font=f)
            out.paste(pimg, (x, y + hdr))
        out.save(capture_dir / "Hotfix_Hviezdy_a_Vlny_nahlad.png")

    print(
        f"[{name}] PASS | stars={star_info} | dusk={dusk_info} | night={night_info} "
        f"| coast={coast_chk} | rmDiff={rm_diff} | Z08={z08['fps']} FPS (emulated), {z08['peakMiB']} MiB | errors=0",
        flush=True,
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    ap.add_argument("--capture-dir", type=Path, default=None)
    args = ap.parse_args()

    handler = functools.partial(QuietHandler, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    try:
        base = f"http://127.0.0.1:{port}/hra/index.html"
        with sync_playwright() as p:
            browser = getattr(p, args.engine).launch()
            try:
                run_browser(browser, args.engine, base, args.capture_dir)
            finally:
                browser.close()
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
