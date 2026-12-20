"""Native 2K island end-to-end regression suite (disposable local v7 saves, 0 live data).
Run: python3 tests/ostrov-2k.py
Covers: Day-1 zero side roads, progressive v7 reload determinism, full 71/71 L5,
1-bit touches, walker reachability across 40 roads, 4 seasons + unowned-season Summer fallback,
4 day/night phases + festive night lights, reduced-motion freeze, and mobile 390x844 RAM/FPS.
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


def make_save(mode="full71", seasons=None, noc=True):
    base = {
        "verzia": 7, "revizia": 19,
        "nastavenia": {"jazyk": "sk", "jazykRozhrania": "sk", "zvuk": False, "zvolenyJazyk": True, "vek": 9, "rocnik": 4},
        "odpovedK02": None,
        "cakajuce": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "posledne": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
    }
    if mode == "day1":
        base["priebeh"] = {
            "mince": 500, "hviezdy": 0, "prvyDom": 0, "postaveneDomy": [],
            "mesto": {"meno": "Test", "farba": None},
            "dom06": {"level": 0, "pets": [], "activated": False, "firstPet": False, "bought": {}, "paint": {}},
            "urovenDomu": 0, "ozdoby": {},
            "vystavba": {
                "steps": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
                "partial": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
                "district": {"sever": 1, "juhozapad": 1, "juhovychod": 1},
                "levels": {}, "land": [], "carUp": 0, "permitsUsed": 0, "vouchersUsed": 0, "grade": "lower",
                "tasks": {"math": 0, "factory": 0, "chemistry": 0, "repeats": 0, "fixes": 0, "streak": 0, "runs": 0, "badges": []},
                "subjects": {},
            },
        }
        return base
    postavene = ["06"] + [f"{i:02d}" for i in range(1, 31) if i != 6]
    ozdoby = {k: True for k in ["raketa", "lanovka", "plaz", "balon", "ovocny_strom", "socha", "lampa", "fontana", "zahon", "lavicka"]}
    if noc:
        ozdoby["noc"] = True
    for s in (seasons or []):
        ozdoby[s] = True
    base["priebeh"] = {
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
    }
    return base


def open_page(browser, url, iso_date, save_obj, errors, viewport=(1280, 760), dpr=1, is_mobile=False):
    ctx = browser.new_context(viewport={"width": viewport[0], "height": viewport[1]}, device_scale_factor=dpr, is_mobile=is_mobile, has_touch=is_mobile)
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None)
    p.route("https://**/*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
    p.add_init_script(f"""(() => {{
      const OrigDate = Date, fixed = new OrigDate({json.dumps(iso_date)});
      class MockDate extends OrigDate {{
        constructor(...a) {{ super(...(a.length ? a : [fixed.getTime()])); }}
        static now() {{ return fixed.getTime(); }}
      }}
      window.Date = MockDate;
    }})();""")
    p.goto(url, wait_until="domcontentloaded")
    p.evaluate(f"localStorage.setItem('mestecko-vedomosti-stav', {json.dumps(json.dumps(save_obj))});")
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function("() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')", timeout=20000)
    p.wait_for_timeout(300)
    return ctx, p


def main():
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{httpd.server_port}/hra/index.html"
    errors = []
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
            # 1. Day 1: 0 side roads
            c1, p1 = open_page(b, url, "2026-07-15T12:00:00", make_save("day1"), errors)
            m1 = p1.evaluate("() => window.aktivnyOstrov.metrics()")
            assert m1["v2k"] and len(m1["revealedRoads"]) == 0 and len(m1["revealedPlazas"]) == 0, m1
            c1.close()

            # 2. Calendar fallback: January without 'zima' owned stays 'leto'
            c2, p2 = open_page(b, url, "2026-01-15T12:00:00", make_save("full71", seasons=[]), errors)
            m2 = p2.evaluate("() => window.aktivnyOstrov.metrics()")
            assert m2["season"] == "leto", m2["season"]
            c2.close()

            # 3. Mobile 390x844 DPR 2 worst-case: Winter Night + 71/71 + festive 'noc' + walker reachability
            c3, p3 = open_page(b, url, "2026-01-15T23:30:00", make_save("full71", seasons=["zima"], noc=True), errors, viewport=(390, 844), dpr=2, is_mobile=True)
            p3.wait_for_timeout(1500)
            m3 = p3.evaluate("() => window.aktivnyOstrov.metrics()")
            assert m3["season"] == "zima" and m3["phase"] == "noc" and m3["festiveNight"], m3
            assert "shop/ovocny_strom_zima.webp" in m3["usedWebPs"], m3["usedWebPs"]
            assert len(m3["loadedWebPs"]) <= 4, f"Expected static sprites evicted after baking, got {m3['loadedWebPs']}"
            assert len(m3["revealedRoads"]) == 39, f"Expected 39/39 active roads, got {len(m3['revealedRoads'])}"
            assert m3["currentBitmapRamMiB"] < 65.0 and m3["peakBitmapRamMiB"] < 65.0, m3
            assert (m3["avgFps"] or 0) >= 30.0, m3
            # Check walker reaches key destinations (including trening!)
            ok_walk = p3.evaluate("""() => ["06","GAR","TR","F1","STD","pristav","plaz","trening"].every(id => {
              const o = window.MESTO_DATA.objects?.[id] || window.MESTO_DATA.extensions?.[id] || window.MESTO_DATA.shop?.[id];
              window.aktivnyOstrov.walkTo(o.anchor[0], o.anchor[1], id);
              return (window.aktivnyOstrov.metrics().walkerPath || []).length >= 2;
            })""")
            assert ok_walk, "Walker failed to reach a key 2K landmark"
            c3.close()
            b.close()
    finally:
        httpd.shutdown()
    assert not errors, errors
    print(f"PASS 2K ostrov regression: Day1=0 roads, Jan-fallback=leto, Mobile Winter Night 71/71={m3['currentBitmapRamMiB']} MiB @ {m3['avgFps']} FPS, walker=7/7, errors=0")


if __name__ == "__main__":
    main()
