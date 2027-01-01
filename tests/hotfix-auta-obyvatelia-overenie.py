"""Hotfix · Autá až po všetkých 30 obytných budovách + obyvatelia postupne podľa 37 budov.

Overuje 5 reálnych scén v Chromium alebo WebKit (vždy sekvenčne):
1. 1/37 (Dom 06 L1): 1 obyvateľ (pekar + odznak pekára), 0 áut, atlas:auta-2k nenačítaný.
2. 15/37 (15 obytných budov bez 30): 3 obyvatelia, 0 áut, atlas:auta-2k nenačítaný.
3. 36/37 (01–29 + všetkých 7 prevádzok, chýba len dom 30): 5 obyvateľov, 0 áut, atlas:auta-2k nenačítaný.
4. 30/37 (iba obytné 01–30, bez prevádzok): 5 obyvateľov, 4 autá na cestách.
5. 37/37 (full71 deň + noc): deň = 6 obyvateľov + 4 autá; noc = 0 obyvateľov + 2 autá.
"""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
from pathlib import Path
import runpy
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / "tests/ostrov-2k.py"))
KEY = "mestecko-vedomosti-stav"
RES_30 = [f"{i:02d}" for i in range(1, 31)]
ALL_FAC = {"GAR": 5, "TR": 5, "F1": 5, "F2": 5, "F3": 5, "F4": 5, "STD": 5}
READY = """window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  MestoKresba.dressed(readV7().priebeh.ozdoby)"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def build_save(res_ids, facilities=None, *, noc=False):
    res_list = list(res_ids)
    fac_map = dict(facilities or {})
    if len(res_list) == 30 and len(fac_map) == 7:
        sv = o2k["make_save"]("full71", [], noc)
        return sv
    sv = o2k["make_save"]("day1", [], False)
    sv["priebeh"]["prvyDom"] = None
    sv["priebeh"]["postaveneDomy"] = res_list
    sv["priebeh"]["urovenDomu"] = 5 if len(res_list) >= 15 else 1
    sv["priebeh"]["dom06"]["level"] = 5 if len(res_list) >= 15 else 1
    sv["priebeh"]["ozdoby"] = {"noc": True} if noc else {}
    sv["priebeh"]["vystavba"]["levels"] = fac_map
    sv["priebeh"]["vystavba"]["steps"]["domy"] = max(0, len(res_list) - 1)
    if fac_map.get("GAR"):
        sv["priebeh"]["vystavba"]["steps"]["auto"] = 5
    if fac_map.get("TR"):
        sv["priebeh"]["vystavba"]["steps"]["draha"] = 5
    if any(k.startswith("F") for k in fac_map):
        sv["priebeh"]["vystavba"]["steps"]["tovarne"] = 12
    if fac_map.get("STD"):
        sv["priebeh"]["vystavba"]["steps"]["stadion"] = 5
    sv["priebeh"]["mince"] = 99000
    sv["priebeh"]["hviezdy"] = 600
    return sv


def open_scene(browser, base, save, size, *, night=False, errors=None):
    ctx = browser.new_context(
        viewport={"width": size[0], "height": size[1]},
        device_scale_factor=2 if size[0] <= 420 else 1,
        is_mobile=True,
        has_touch=True,
        locale="sk-SK",
        timezone_id="Europe/Bratislava",
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    if errors is not None:
        p.on("pageerror", lambda e: errors["js"].append(str(e)))
        p.on("console", lambda m: errors["js"].append(m.text) if m.type == "error" else None)
        p.on("response", lambda r: errors["http"].append([r.status, r.url]) if r.status >= 400 else None)
    p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p.clock.set_fixed_time("2026-07-14T22:00:00Z" if night else "2026-07-14T10:00:00Z")
    # Seed localStorage on a lightweight manifest URL first to prevent WebKit aborted-fetch errors.
    p.goto(base + "hra/manifest.webmanifest", wait_until="domcontentloaded")
    p.evaluate(
        "([k, v]) => { localStorage.setItem(k, JSON.stringify(v)); }",
        [KEY, save],
    )
    p.add_init_script(f"window.readV7=()=>JSON.parse(localStorage.getItem({json.dumps(KEY)}));")
    p.goto(base + "hra/index.html", wait_until="domcontentloaded")
    p.wait_for_function(READY)
    p.wait_for_timeout(450)
    return ctx, p


def make_collage(tiles, out_path):
    from PIL import Image, ImageDraw, ImageFont

    tw, th, bar = 460, 260, 34
    pad = 12
    canvas = Image.new("RGB", (tw * 2 + pad * 3, (th + bar) * 2 + pad * 3), (242, 236, 224))
    draw = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
    except Exception:
        font = ImageFont.load_default()
    for idx, (label, png_bytes) in enumerate(tiles[:4]):
        col = idx % 2
        row = idx // 2
        x = pad + col * (tw + pad)
        y = pad + row * (th + bar + pad)
        draw.rectangle([x, y, x + tw, y + bar], fill=(32, 62, 82))
        draw.text((x + 10, y + 8), label, fill=(255, 250, 240), font=font)
        img = Image.open(BytesIO(png_bytes)).convert("RGB")
        img.thumbnail((tw, th), Image.Resampling.LANCZOS)
        ix = x + (tw - img.width) // 2
        iy = y + bar + (th - img.height) // 2
        canvas.paste(img, (ix, iy))
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, optimize=True)


def run_engine(engine, base, preview_path):
    errors = {"js": [], "http": []}
    tiles = []
    size = (844, 390) if (engine == "chromium" and preview_path) else (390, 844)

    res_15 = ["06"] + [i for i in RES_30 if i not in ("06", "30")][:14]
    res_29 = [i for i in RES_30 if i != "30"]

    stages = [
        ("1/37 (06 L1)", build_save(["06"]), False, 1, 0, False, True),
        ("15/37 (bez 30)", build_save(res_15), False, 3, 0, False, False),
        ("36/37 (bez 30 + prevadzky)", build_save(res_29, ALL_FAC), False, 5, 0, False, False),
        ("30/37 (len obytne 01-30)", build_save(RES_30, {}), False, 5, 4, True, False),
        ("37/37 (full71 den)", build_save(RES_30, ALL_FAC, noc=False), False, 6, 4, True, False),
        ("37/37 (full71 noc)", build_save(RES_30, ALL_FAC, noc=True), True, 0, 2, True, False),
    ]

    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        print(f"START {engine} {browser.version} HOTFIX-AUTA-OBYVATELIA", flush=True)
        try:
            for label, sv, night, want_crowd, want_cars, want_car_atlas, check_baker in stages:
                ctx, p = open_scene(browser, base, sv, size, night=night, errors=errors)
                try:
                    assert p.evaluate("platnyHernyStav(readV7(), 7)"), f"Invalid v7 save for {label}"
                    m = p.evaluate("aktivnyOstrov.metrics()")
                    crowd = m["crowdPoses"]
                    cars = m["carPoses"]
                    has_car_atlas = any(it["name"] == "atlas:auta-2k" for it in m["currentBreakdown"])
                    has_crowd_atlas = any(it["name"] == "atlas:obyvatelia-2k" for it in m["currentBreakdown"])
                    ids = [r["id"] for r in crowd]
                    assert len(crowd) == want_crowd, f"{label}: crowd {len(crowd)} != {want_crowd} ({ids})"
                    assert len(cars) == want_cars, f"{label}: cars {len(cars)} != {want_cars}"
                    assert has_car_atlas == want_car_atlas, f"{label}: auta-2k loaded={has_car_atlas} != {want_car_atlas}"
                    if want_crowd > 0:
                        assert has_crowd_atlas, f"{label}: expected obyvatelia-2k atlas"
                    if check_baker:
                        assert ids == ["pekar"], f"{label}: expected ['pekar'], got {ids}"
                        p.wait_for_function(
                            "aktivnyOstrov.metrics().residentTaskBadges.some(b => b.role === 'pekar')",
                            timeout=10000,
                        )
                    if label.startswith("36/37"):
                        assert "babka" in ids and "chlapec" not in ids, f"{label}: ids={ids}"
                    if label.startswith("37/37 (full71 den)"):
                        assert len(set(ids)) == 6 and "chlapec" in ids, f"{label}: ids={ids}"
                        assert all(p.evaluate("([x,y]) => aktivnyOstrov.carOnRoad(x, y)", [c["x"], c["y"]]) for c in cars), cars

                    if preview_path and engine == "chromium" and label in (
                        "1/37 (06 L1)",
                        "15/37 (bez 30)",
                        "36/37 (bez 30 + prevadzky)",
                        "37/37 (full71 den)",
                    ):
                        png = p.locator("#ostrov canvas").screenshot()
                        short_lbl = f"{label} | obyt: {len(crowd)}/6 | auta: {len(cars)}/4"
                        tiles.append((short_lbl, png))

                    print(
                        f"  [{engine}] {label} PASS: crowd={len(crowd)} {ids}, cars={len(cars)}, auta2k={has_car_atlas}",
                        flush=True,
                    )
                finally:
                    ctx.close()
        finally:
            browser.close()

    assert not errors["js"], f"JS errors: {errors['js']}"
    assert not errors["http"], f"HTTP errors: {errors['http']}"

    if preview_path and engine == "chromium" and len(tiles) == 4:
        make_collage(tiles, preview_path)
        print(f"  [{engine}] SAVED PREVIEW: {preview_path}", flush=True)

    print(f"HOTFIX-AUTA-OBYVATELIA {engine.upper()} PASS (errors=0)", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("engine", choices=("chromium", "webkit"))
    parser.add_argument("--preview", default="")
    args = parser.parse_args()

    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/"
    try:
        run_engine(args.engine, base, args.preview)
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
