"""Regression test for seamless sky/sea/side canvas edge extensions:
1. Mobile portrait (390x844 DPR 2) in Summer Day, Winter Day, and Summer Night:
   - Mean seam delta across top edge |row(top-2) - row(top+2)| < 16.0
   - Mean seam delta across bottom edge |row(bottom-2) - row(bottom+2)| < 16.0
   - Extended sky is non-flat (gradient/clouds) and lighter than bottom sea during daytime
   - Extended sea animates smoothly over 700 ms (extSeaAnimDiff > 4)
2. Wide/landscape viewport (1440x600 & 844x390 DPR 2):
   - Side seams (left/right) < 16.0 when horizontal margins exist
3. prefers-reduced-motion: reduce (390x844 DPR 2): rmDiff == 0
4. Z08 Winter Night open Shop (390x844 DPR 2): FPS >= 30.0, peakMiB < 95.0, errors = 0, v7 intact.
Run: BROWSERS=chromium,webkit python3 tests/okraje-pozadie.py
"""
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(noc=False, seasons=None):
    postavene = ["06"] + [f"{i:02d}" for i in range(1, 31) if i != 6]
    ozdoby = {k: True for k in ["raketa", "lanovka", "plaz", "balon", "ovocny_strom", "socha", "lampa", "fontana", "zahon", "lavicka"]}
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
            "mince": 99000, "hviezdy": 1200, "prvyDom": None, "postaveneDomy": postavene,
            "mesto": {"meno": "Test 71", "farba": None},
            "dom06": {"level": 5, "pets": [], "activated": False, "firstPet": False, "bought": {}, "paint": {}},
            "urovenDomu": 5, "ozdoby": ozdoby, "pristav3d": {"ship": 2},
            "vystavba": {
                "steps": {"domy": 33, "auto": 10, "draha": 10, "tovarne": 12, "stadion": 5},
                "partial": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
                "district": {"sever": 5, "juhozapad": 5, "juhovychod": 5},
                "levels": {"GAR": 5, "TR": 5, "F1": 5, "F2": 5, "F3": 5, "F4": 5, "STD": 5},
                "land": [{"id": eid, "progress": 12, "paid": True} for eid in ("okruh", "breh", "pristav", "trening")],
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
        timeout=20000,
    )
    p.wait_for_function("() => aktivnyOstrov.metrics().currentBreakdown.some(i => i.name === 'atlas:prostredie-2k')", timeout=10000)
    p.wait_for_timeout(450)
    return ctx, p


def run_browser(browser, name, base):
    errors = []

    cases = [
        ("summer_day", "2026-07-15T12:00:00Z", make_save(noc=False), True),
        ("winter_day", "2026-01-15T12:00:00Z", make_save(noc=False, seasons=["zima"]), True),
        ("summer_night", "2026-07-15T23:30:00Z", make_save(noc=True), False),
    ]
    report = {}
    for label, iso, save_obj, is_day in cases:
        ctx, p = open_page(browser, base, iso, save_obj, errors, vp=(390, 844), dpr=2, is_mobile=True)
        p.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
        p.wait_for_timeout(150)
        res = p.evaluate("""async () => {
          const cv = document.querySelector('#ostrov canvas');
          const g = cv.getContext('2d');
          const geo = aktivnyOstrov.geometry();
          const dpr = cv.width / geo.cw;
          const pw = cv.width, ph = cv.height;
          const left = Math.round((geo.cw / 2 - geo.x * geo.s) * dpr);
          const top = Math.round((geo.ch / 2 - geo.y * geo.s) * dpr);
          const bottom = Math.round((geo.ch / 2 + (1530 - geo.y) * geo.s) * dpr);
          const rowDiff = (y1, y2) => {
            const a = g.getImageData(0, y1, pw, 1).data;
            const b = g.getImageData(0, y2, pw, 1).data;
            let sum = 0;
            for (let i = 0; i < a.length; i += 4) {
              sum += (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2])) / 3;
            }
            return Math.round((sum / pw) * 100) / 100;
          };
          const avgLum = (y0, h0) => {
            const d = g.getImageData(0, y0, pw, h0).data;
            let lum = 0, minL = 255, maxL = 0, cnt = pw * h0;
            for (let i = 0; i < d.length; i += 4) {
              const l = 0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2];
              lum += l;
              if (l < minL) minL = l;
              if (l > maxL) maxL = l;
            }
            return { mean: Math.round((lum / cnt) * 10) / 10, spread: Math.round((maxL - minL) * 10) / 10 };
          };
          const topSeam = rowDiff(Math.max(0, top - 2), Math.min(ph - 1, top + 2));
          const botSeam = rowDiff(Math.max(0, bottom - 2), Math.min(ph - 1, bottom + 2));
          const sky = avgLum(4, Math.max(8, top - 8));
          const sea = avgLum(bottom + 4, Math.max(8, ph - bottom - 8));
          const extH = Math.min(140, Math.max(12, ph - bottom - 12));
          const aSea = new Uint8ClampedArray(g.getImageData(0, bottom + 6, pw, extH).data);
          await new Promise(r => setTimeout(r, 700));
          const bSea = g.getImageData(0, bottom + 6, pw, extH).data;
          let extSeaAnimDiff = 0;
          for (let i = 0; i < aSea.length; i += 4) {
            const d = Math.max(Math.abs(aSea[i]-bSea[i]), Math.abs(aSea[i+1]-bSea[i+1]), Math.abs(aSea[i+2]-bSea[i+2]));
            if (d > extSeaAnimDiff) extSeaAnimDiff = d;
          }
          return { pw, ph, left, top, bottom, zoom: geo.zoom, topSeam, botSeam, sky, sea, extSeaAnimDiff };
        }""")
        assert res["top"] > 40 and res["ph"] - res["bottom"] > 40, (label, res)
        assert res["topSeam"] < 16.0, f"{label} topSeam too hard: {res}"
        assert res["botSeam"] < 16.0, f"{label} botSeam too hard: {res}"
        assert res["sky"]["spread"] > 4, f"{label} sky looks flat: {res}"
        if is_day:
            assert res["sky"]["mean"] > res["sea"]["mean"], f"{label} day sky not brighter than sea: {res}"
        assert res["extSeaAnimDiff"] > 4, f"{label} extended sea did not animate: {res}"
        report[label] = res
        ctx.close()

    # Wide / landscape side seams (1440x600 DPR 1 guarantees big left & right margins!)
    ctx_w, p_w = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(1440, 600), dpr=1, is_mobile=False)
    p_w.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
    p_w.wait_for_timeout(150)
    side_res = p_w.evaluate("""() => {
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const geo = aktivnyOstrov.geometry();
      const dpr = cv.width / geo.cw;
      const pw = cv.width, ph = cv.height;
      const left = Math.round((geo.cw / 2 - geo.x * geo.s) * dpr);
      const right = Math.round((geo.cw / 2 + (2720 - geo.x) * geo.s) * dpr);
      const colDiff = (x1, x2) => {
        const a = g.getImageData(x1, 0, 1, ph).data;
        const b = g.getImageData(x2, 0, 1, ph).data;
        let sum = 0;
        for (let i = 0; i < a.length; i += 4) {
          sum += (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2])) / 3;
        }
        return Math.round((sum / ph) * 100) / 100;
      };
      return {
        pw, ph, left, right,
        leftSeam: colDiff(Math.max(0, left - 2), Math.min(pw - 1, left + 2)),
        rightSeam: colDiff(Math.max(0, right - 2), Math.min(pw - 1, right + 2)),
      };
    }""")
    assert side_res["left"] > 80 and side_res["pw"] - side_res["right"] > 80, side_res
    assert side_res["leftSeam"] < 16.0 and side_res["rightSeam"] < 16.0, side_res
    ctx_w.close()

    # Mobile landscape (844x390 DPR 2)
    ctx_ls, p_ls = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(844, 390), dpr=2, is_mobile=True)
    p_ls.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
    p_ls.wait_for_timeout(150)
    ls_res = p_ls.evaluate("""() => {
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const geo = aktivnyOstrov.geometry();
      const dpr = cv.width / geo.cw;
      const pw = cv.width, ph = cv.height;
      const left = Math.round((geo.cw / 2 - geo.x * geo.s) * dpr);
      const right = Math.round((geo.cw / 2 + (2720 - geo.x) * geo.s) * dpr);
      const top = Math.round((geo.ch / 2 - geo.y * geo.s) * dpr);
      const bottom = Math.round((geo.ch / 2 + (1530 - geo.y) * geo.s) * dpr);
      const colDiff = (x1, x2) => {
        const a = g.getImageData(x1, 0, 1, ph).data;
        const b = g.getImageData(x2, 0, 1, ph).data;
        let sum = 0;
        for (let i = 0; i < a.length; i += 4) sum += (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2])) / 3;
        return Math.round((sum / ph) * 100) / 100;
      };
      const rowDiff = (y1, y2) => {
        const a = g.getImageData(0, y1, pw, 1).data;
        const b = g.getImageData(0, y2, pw, 1).data;
        let sum = 0;
        for (let i = 0; i < a.length; i += 4) sum += (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2])) / 3;
        return Math.round((sum / pw) * 100) / 100;
      };
      return {
        pw, ph, left, top,
        leftSeam: left > 4 ? colDiff(left - 2, left + 2) : 0,
        rightSeam: (pw - right) > 4 ? colDiff(right - 2, right + 2) : 0,
        topSeam: top > 4 ? rowDiff(top - 2, top + 2) : 0,
        botSeam: (ph - bottom) > 4 ? rowDiff(bottom - 2, bottom + 2) : 0,
      };
    }""")
    assert ls_res["leftSeam"] < 16.0 and ls_res["rightSeam"] < 16.0 and ls_res["topSeam"] < 16.0 and ls_res["botSeam"] < 16.0, ls_res
    ctx_ls.close()

    # Reduced motion -> 0 px drift across entire portrait canvas including extended sky & sea
    ctx_rm, p_rm = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(390, 844), dpr=2, is_mobile=True, reduced_motion=True)
    p_rm.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
    p_rm.wait_for_timeout(150)
    rm_diff = p_rm.evaluate("""async () => {
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const a = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      await new Promise(r => setTimeout(r, 850));
      const b = g.getImageData(0, 0, cv.width, cv.height).data;
      let m = 0;
      for (let i = 0; i < a.length; i += 4) m = Math.max(m, Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
      return m;
    }""")
    assert rm_diff == 0, f"Reduced motion drift: {rm_diff}"
    ctx_rm.close()

    # Clean Z08 Winter Night open Shop
    ctx_z08, p_z08 = open_page(browser, base, "2026-01-15T23:30:00Z", make_save(noc=True, seasons=["zima"]), errors, vp=(390, 844), dpr=2, is_mobile=True)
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
          resolve({ fps: Math.round((frames * 1000 / (now - t0)) * 10) / 10, curMiB: m.currentBitmapRamMiB, peakMiB: m.peakBitmapRamMiB });
          return;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    })""")
    assert z08["fps"] >= 30.0 and z08["peakMiB"] < 95.0, z08
    assert p_z08.evaluate("() => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav') || '{}').verzia === 7")
    ctx_z08.close()

    assert not errors, f"{name} errors: {errors}"
    print(f"  [{name}] PASS: portrait={report}, wide={side_res}, ls={ls_res}, Z08={z08['fps']} FPS / {z08['peakMiB']} MiB (<95), rmDiff={rm_diff}, errors=0", flush=True)


def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}/hra/index.html"
    engines = [b.strip() for b in os.environ.get("BROWSERS", "chromium,webkit").split(",") if b.strip()]
    try:
        with sync_playwright() as pw:
            for name in engines:
                bt = getattr(pw, name)
                browser = bt.launch()
                try:
                    run_browser(browser, name, base)
                finally:
                    browser.close()
        print("OKRAJE-POZADIE ALL PASS")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
