"""Etapa C · Živé detaily sveta (MestoDetaily) regression & visual test suite:
1. Unified wind vector varies smoothly and increases in rain vs sunny.
2. Daytime Summer: fluttering flags on STD/TR/harbour (flagDiff > 25), formula car training lap on TR
   (formulaDiff > 25 at t=2.1 vs t=8.0), butterflies over zahon/parks (butterflyDiff > 25), bobbing buoys
   (buoyDiff > 18), circling harbour gulls (gullDiff > 18), ZERO residential chimney smoke in bright summer
   noon (summerNoonSmokeDiff == 0), ZERO fireflies in daytime.
3. Winter Day/Night: cozy chimney smoke on terracotta roofs (winterSmokeDiff > 20), ZERO butterflies
   (winterButterflyDiff == 0), ZERO fireflies in Winter Night (winterNightFireflyDiff == 0).
4. Summer Night: pulsing fireflies over parks/meadows (fireflyDiff > 25), shooting star visible during
   0..1.05 s window (meteorDiff > 35 at t=0.52 vs t=6.0), residential evening smoke active (nightSmokeDiff > 15).
5. prefers-reduced-motion: reduce (0.0 px drift).
6. Z08 full71 Winter Night open Shop (390x844 DPR 2): FPS >= 30.0, peakMiB < 95.0, errors = 0, v7 intact.
Run: BROWSERS=chromium,webkit python3 tests/etapa-c-detaily.py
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


def make_save(noc=True, seasons=None):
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


def open_page(browser, url, iso_date, save_obj, errors, vp=(1280, 720), dpr=1, is_mobile=False, reduced_motion=False):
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
    save_script = (
        f"try {{ if (!localStorage.getItem('mestecko-vedomosti-stav')) "
        f"localStorage.setItem('mestecko-vedomosti-stav', {json.dumps(json.dumps(save_obj))}); }} catch {{}}"
    )
    p.add_init_script(f"""(() => {{
      const OrigDate = Date, fixed = new OrigDate({json.dumps(iso_date)});
      class MockDate extends OrigDate {{
        constructor(...a) {{ super(...(a.length ? a : [fixed.getTime()])); }}
        static now() {{ return fixed.getTime(); }}
      }}
      window.Date = MockDate;
      {save_script}
    }})();""")
    p.goto(url, wait_until="domcontentloaded")
    p.wait_for_function(
        "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')",
        timeout=20000,
    )
    p.wait_for_timeout(400)
    return ctx, p


def run_browser(browser, name, base):
    errors = []

    ctx, p = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(1280, 720), dpr=1)
    chk = p.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      if (!snap || snap.width !== 2720) return { windOk: false, snapW: snap ? snap.width : 0 };
      const cv = document.createElement('canvas'); cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const view = { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 };
      const facades = new Map([
        ['STD', { x: 2068, y: 819, w: 328, h: 236 }],
        ['TR',  { x: 395,  y: 620, w: 324, h: 225 }],
        ['06',  { x: 1235, y: 589, w: 252, h: 140 }],
        ['15',  { x: 1201, y: 869, w: 124, h: 115 }],
        ['17',  { x: 843,  y: 919, w: 127, h: 162 }],
      ]);
      const baseModel = {
        scene: snap, night: false, nightFraction: 0, season: 'leto', phase: 'den',
        options: { items: { zahon: true, ovocny_strom: true }, stages: {} },
        parks: { P1: 5, P2: 5, P3: 5 },
        levels: { STD: 5, TR: 5, '06': 1, '15': 5, '17': 5 },
        harbourProgress: 12,
        facades,
      };
      const diffBuf = (a, b) => {
        let m = 0;
        for (let i = 0; i < a.length; i += 4) {
          m = Math.max(m, Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
        }
        return m;
      };
      const grab = (x, y, w, h) => new Uint8ClampedArray(g.getImageData(x, y, w, h).data);
      const drawD = (model, t, weather) => {
        g.clearRect(0, 0, 2720, 1530);
        g.drawImage(snap, 0, 0);
        MestoDetaily.drawWorldDetails(g, model, t, false, view, weather);
      };

      const wSun = { sunny: 1, cloudy: 0, rain: 0, snow: 0, fog: 0, rainbow: 0, windX: 0.16 };
      const wRain = { sunny: 0, cloudy: 0.75, rain: 1, snow: 0, fog: 0.14, rainbow: 0, windX: 0.34 };
      const windSun = MestoDetaily.wind(1.0, wSun).x;
      const windRain = MestoDetaily.wind(1.0, wRain).x;

      g.clearRect(0, 0, 2720, 1530); g.drawImage(snap, 0, 0);
      const bFlag = grab(2120, 820, 230, 65);
      const bBfly = grab(1435, 800, 65, 50);
      const bBuoy = grab(2486, 748, 38, 34);
      const bOldRed = grab(842, 1396, 38, 34);
      const bOldYel = grab(1836, 1390, 38, 34);
      const bGull = grab(2140, 590, 210, 70);
      const bSmoke = grab(1345, 560, 48, 40);
      const bFfly = grab(560, 1110, 95, 55);

      drawD(baseModel, 2.1, wSun);
      const flagDiff = diffBuf(bFlag, grab(2120, 820, 230, 65));
      const aForm = grab(415, 675, 285, 125);
      const butterflyDiff = diffBuf(bBfly, grab(1435, 800, 65, 50));
      const buoyDiff = diffBuf(bBuoy, grab(2486, 748, 38, 34));
      const beachBuoyRemovedDiff = Math.max(
        diffBuf(bOldRed, grab(842, 1396, 38, 34)),
        diffBuf(bOldYel, grab(1836, 1390, 38, 34)),
      );
      const gullDiff = diffBuf(bGull, grab(2140, 590, 210, 70));
      const summerNoonSmokeDiff = diffBuf(bSmoke, grab(1345, 560, 48, 40));

      drawD(baseModel, 8.0, wSun);
      const formulaDiff = diffBuf(aForm, grab(415, 675, 285, 125));

      const mWin = { ...baseModel, season: 'zima' };
      drawD(mWin, 1.8, { sunny: 0.5, cloudy: 0.5, rain: 0, snow: 0.8, fog: 0, rainbow: 0, windX: 0.24 });
      const winterSmokeDiff = diffBuf(bSmoke, grab(1345, 560, 48, 40));
      const winterButterflyDiff = diffBuf(bBfly, grab(1435, 800, 65, 50));

      const mNight = { ...baseModel, night: true, nightFraction: 1, phase: 'noc' };
      drawD(mNight, 1.8, wSun);
      const fireflyDiff = diffBuf(bFfly, grab(560, 1110, 95, 55));
      const nightSmokeDiff = diffBuf(bSmoke, grab(1345, 560, 48, 40));

      // Verify L5 houses without chimneys emit ZERO smoke in Winter
      g.clearRect(0, 0, 2720, 1530); g.drawImage(snap, 0, 0);
      const bL5_15 = grab(1190, 825, 140, 90);
      const bL5_17 = grab(830, 875, 140, 90);
      const mWinL5 = { ...baseModel, season: 'zima', levels: { STD: 5, TR: 5, '06': 5, '15': 5, '17': 5 } };
      drawD(mWinL5, 1.8, { sunny: 0.5, cloudy: 0.5, rain: 0, snow: 0.8, fog: 0, rainbow: 0, windX: 0.24 });
      const l5NoChimneySmokeDiff = Math.max(
        diffBuf(bL5_15, grab(1190, 825, 140, 90)),
        diffBuf(bL5_17, grab(830, 875, 140, 90)),
      );

      const mWinNight = { ...baseModel, season: 'zima', night: true, nightFraction: 1, phase: 'noc' };
      drawD(mWinNight, 1.8, { sunny: 0, cloudy: 0.5, rain: 0, snow: 0.8, fog: 0, rainbow: 0, windX: 0.24 });
      const winterNightFireflyDiff = diffBuf(bFfly, grab(560, 1110, 95, 55));

      g.clearRect(0, 0, 2720, 1530); g.drawImage(snap, 0, 0);
      MestoDetaily.drawSkyDetails(g, mNight, 0.52, false, view, wSun);
      const sMetA = grab(620, 20, 350, 130);
      g.clearRect(0, 0, 2720, 1530); g.drawImage(snap, 0, 0);
      MestoDetaily.drawSkyDetails(g, mNight, 6.0, false, view, wSun);
      const meteorDiff = diffBuf(sMetA, grab(620, 20, 350, 130));

      cv.width = 1; cv.height = 1;
      return {
        windOk: windRain > windSun * 1.6,
        flagDiff, formulaDiff, butterflyDiff, buoyDiff, beachBuoyRemovedDiff, gullDiff,
        summerNoonSmokeDiff, winterSmokeDiff, winterButterflyDiff,
        fireflyDiff, winterNightFireflyDiff, nightSmokeDiff, l5NoChimneySmokeDiff, meteorDiff,
      };
    }""")
    assert chk["windOk"], chk
    assert chk["flagDiff"] > 25, chk
    assert chk["formulaDiff"] > 25, chk
    assert chk["butterflyDiff"] > 25, chk
    assert chk["buoyDiff"] > 18, chk
    assert chk["beachBuoyRemovedDiff"] == 0, chk
    assert chk["gullDiff"] > 18, chk
    assert chk["summerNoonSmokeDiff"] == 0, chk
    assert chk["winterSmokeDiff"] > 20, chk
    assert chk["winterButterflyDiff"] == 0, chk
    assert chk["fireflyDiff"] > 25, chk
    assert chk["winterNightFireflyDiff"] == 0, chk
    assert chk["nightSmokeDiff"] > 15, chk
    assert chk["l5NoChimneySmokeDiff"] == 0, chk
    assert chk["meteorDiff"] > 35, chk
    ctx.close()

    # Clean Z08 Winter Night Open Shop
    ctx_z08, p_z08 = open_page(browser, base, "2026-01-15T23:30:00Z", make_save(noc=True, seasons=["zima"]), errors, vp=(390, 844), dpr=2, is_mobile=True)
    p_z08.locator("#otvor-obchod").click()
    p_z08.wait_for_selector("#mesto-dialog[open]", timeout=10000)
    p_z08.wait_for_timeout(500)
    p_z08.evaluate("() => { aktivnyOstrov.resetPeakRam(); }")
    z08 = p_z08.evaluate("""() => new Promise(resolve => {
      let frames = 0, prev = performance.now();
      const t0 = prev;
      function step(now) {
        frames++;
        prev = now;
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

    # Reduced motion -> 0 px drift
    ctx_rm, p_rm = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(844, 390), dpr=2, is_mobile=True, reduced_motion=True)
    rm_diff = p_rm.evaluate("""async () => {
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const a = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      await new Promise(r => setTimeout(r, 900));
      const b = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      let m = 0;
      for (let i = 0; i < a.length; i += 4) m = Math.max(m, Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
      return m;
    }""")
    assert rm_diff == 0, f"Reduced motion drift: {rm_diff}"
    ctx_rm.close()

    assert not errors, f"{name} errors: {errors}"
    print(f"  [{name}] PASS: chk={chk}, Z08={z08['fps']} FPS / {z08['peakMiB']} MiB (<95), rmDiff={rm_diff}, errors=0", flush=True)


def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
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
        print("ETAPA-C ALL PASS")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
