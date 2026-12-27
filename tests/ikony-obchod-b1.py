"""Balík 1 regression test: unified Variant B painted medallions in Shop (#mesto-dialog).

Verifies:
- All 4 category tabs load painted 288x192 medallions from assets2k/ikony/obchod/.
- All 18 shop items render Retina 288x192 canvases in both day and night modes.
- Night mode corner pixels on lampa/noc/plaz/balon/raketa/jar/jesen/zima are alpha==0 (no sharp blue rectangles).
- Stadium hero card renders 480x320 kat_stadion medallion cleanly.
- Buildings & Plots catalogue sub-tabs load medallions with zero errors.
- Live house colour preview renders framed medallion with tinting intact.
- Zero horizontal overflow in #mesto-dialog at 320x568 and 390x844.
- Zero JS or HTTP (>=400) errors.
"""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import runpy
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
v02 = runpy.run_path(str(ROOT / "tests/vlna2-v02.py"))
SAVE = "mestecko-vedomosti-stav"
READY = """()=>document.body.dataset.pohlad==='hra' && window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy=true]')"""
DAY_TIME = "2026-07-14T11:00:00Z"
NIGHT_TIME = "2026-07-14T22:30:00Z"


def wait_images_and_canvases(page):
    page.wait_for_function("""async () => {
      const imgs = [...document.querySelectorAll('#mesto-dialog img')];
      for (const im of imgs) {
        if (im.getAttribute('src') && !im.complete) return false;
      }
      return true;
    }""", timeout=15000)
    page.wait_for_timeout(450)


def check_overflow(page, label):
    dims = page.evaluate("""() => {
      const d = document.getElementById('mesto-dialog');
      const sec = d.querySelector('.market-section');
      return {
        dialogSW: d.scrollWidth, dialogCW: d.clientWidth,
        secSW: sec ? sec.scrollWidth : 0, secCW: sec ? sec.clientWidth : 0,
      };
    }""")
    assert dims["dialogSW"] <= dims["dialogCW"] + 1, f"{label} dialog overflow: {dims}"
    assert dims["secSW"] <= dims["secCW"] + 1, f"{label} section overflow: {dims}"


def check_canvases_nonempty_and_transparent_corners(page, keys, label):
    res = page.evaluate("""keys => keys.map(k => {
      const btn = document.querySelector(`[data-key="${k}"]`);
      const art = btn ? btn.closest('article') : null;
      const c = art ? art.querySelector('canvas') : null;
      if (!c) return {k, missing: true};
      const ctx = c.getContext('2d');
      const w = c.width, h = c.height;
      const corners = [
        ctx.getImageData(0, 0, 1, 1).data[3],
        ctx.getImageData(w - 1, 0, 1, 1).data[3],
        ctx.getImageData(0, h - 1, 1, 1).data[3],
        ctx.getImageData(w - 1, h - 1, 1, 1).data[3],
      ];
      const mid = ctx.getImageData(w >> 1, h >> 1, 1, 1).data[3];
      return {k, w, h, corners, mid};
    })""", keys)
    for row in res:
        assert not row.get("missing"), f"{label}: missing canvas for {row['k']}"
        assert row["w"] == 288 and row["h"] == 192, f"{label}: wrong buffer size {row}"
        assert row["mid"] > 200, f"{label}: blank center pixel {row}"
        assert all(a == 0 for a in row["corners"]), f"{label}: non-transparent corner {row}"


def verify_browser(browser, url, errors):
    name = browser.browser_type.name
    save_dir = Path(os.environ["SAVE_PREVIEW_DIR"]) if os.getenv("SAVE_PREVIEW_DIR") and name == "chromium" else None
    if save_dir:
        save_dir.mkdir(parents=True, exist_ok=True)

    for vp in [(390, 844), (320, 568)]:
        save = v02["profile"](0, 0, 0, 0, 0, 4)
        save["nastavenia"].update(jazykRozhrania="sk", jazyk="sk")
        p = v02["scene"](browser, url, errors, save, vp)
        p.clock.set_fixed_time(DAY_TIME)
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function(READY)
        p.tap("#otvor-obchod")
        wait_images_and_canvases(p)

        # Verify 4 category tabs use painted assets2k/ikony/obchod/ images
        cat_info = p.evaluate("""() => [...document.querySelectorAll('.market-categories button img')].map(im => ({
          src: im.getAttribute('src') || '',
          nw: im.naturalWidth, nh: im.naturalHeight,
          done: im.complete
        }))""")
        assert len(cat_info) == 4, (vp, cat_info)
        for ci in cat_info:
            expected = (480, 320) if "kat_stadion" in ci["src"] else (288, 192)
            assert "ikony/obchod/" in ci["src"] and ci["done"] and (ci["nw"], ci["nh"]) == expected, (vp, ci, expected)

        # Verify 2 town editor buttons use painted img medallions (no SVG wireframe)
        ed_info = p.evaluate("""() => [...document.querySelectorAll('.market-town-items button img')].map(im => ({
          src: im.getAttribute('src') || '', ok: im.complete && im.naturalWidth === 288 && im.naturalHeight === 192
        }))""")
        assert len(ed_info) == 2 and all("ikony/obchod/" in e["src"] and e["ok"] for e in ed_info), (vp, ed_info)

        check_overflow(p, f"{name} {vp} town-day")
        check_canvases_nonempty_and_transparent_corners(
            p,
            ["lavicka", "lampa", "zahon", "ovocny_strom", "fontana", "socha", "noc", "jar", "jesen", "zima", "balon", "plaz", "lanovka", "raketa"],
            f"{name} {vp} day",
        )
        if save_dir and vp == (390, 844):
            p.locator("#mesto-dialog").screenshot(path=str(save_dir / "01_den_mesto_dekoracie.png"))

        # Open colour editor & verify Retina 360x180 framed preview
        p.tap('[data-town-editor-open="colour"]')
        p.wait_for_timeout(450)
        preview_dims = p.evaluate("""() => {
          const c = document.querySelector('[data-town-preview]');
          if (!c) return null;
          const ctx = c.getContext('2d');
          return {
            w: c.width, h: c.height,
            cornerA: ctx.getImageData(0, 0, 1, 1).data[3],
            midA: ctx.getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3]
          };
        }""")
        assert preview_dims and preview_dims["w"] == 360 and preview_dims["h"] == 180, (vp, preview_dims)
        assert preview_dims["midA"] > 200 and preview_dims["cornerA"] == 0, (vp, preview_dims)
        check_overflow(p, f"{name} {vp} town-colour")
        if save_dir and vp == (390, 844):
            p.tap('[data-town-color="#97c8b6"]')
            p.wait_for_timeout(350)
            p.locator("#mesto-dialog").screenshot(path=str(save_dir / "06_farba_domu.png"))

        # Character tab
        p.tap('[data-shop-category="character"]')
        wait_images_and_canvases(p)
        check_canvases_nonempty_and_transparent_corners(
            p, ["ciapka", "tricko", "okuliare", "kostym"], f"{name} {vp} character"
        )
        check_overflow(p, f"{name} {vp} character")
        if save_dir and vp == (390, 844):
            p.locator("#mesto-dialog").screenshot(path=str(save_dir / "03_postavicka.png"))

        # Stadium tab (real store: fireworks unlock + 52-player catalog, zero redundant link)
        p.tap('[data-shop-category="stadium"]')
        p.wait_for_function("()=>document.querySelectorAll('.market-player-card').length > 0", timeout=15000)
        wait_images_and_canvases(p)
        assert p.locator('[data-shop-stadium-open]').count() == 0, f"{name} {vp}: redundant stadium open link still present"
        fw_info = p.evaluate("""() => {
          const c = document.querySelector('.market-stadium-art');
          if (!c) return null;
          const ctx = c.getContext('2d');
          return {
            w: c.width, h: c.height,
            cornerA: ctx.getImageData(0, 0, 1, 1).data[3],
            midA: ctx.getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3]
          };
        }""")
        assert fw_info and fw_info["w"] == 288 and fw_info["h"] == 192 and fw_info["midA"] > 200 and fw_info["cornerA"] == 0, (vp, fw_info)
        check_overflow(p, f"{name} {vp} stadium-before-buy")
        if save_dir and vp == (390, 844):
            p.locator("#mesto-dialog").screenshot(path=str(save_dir / "04_stadion.png"))

        if vp == (390, 844):
            # Buy fireworks (-2500)
            read_js = "JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'))"
            coins_before = p.evaluate(f"({read_js}).priebeh.mince")
            p.tap('[data-key="stadion-ohnostroj"]')
            p.wait_for_function(f"()=>({read_js})?.priebeh?.futbal3dV1?.fireworksUnlocked === true", timeout=10000)
            assert p.evaluate(f"({read_js}).priebeh.mince") == coins_before - 2500
            assert p.evaluate(f"platnyHernyStav({read_js}, 7)") is True
            assert p.locator('[data-key="stadion-ohnostroj"]').count() == 0
            assert "Odomknutý" in p.locator('.market-stadium-feature').inner_text()

            # Filter keepers @ 300 & buy keeper-riko
            p.select_option('[data-stadium-price]', '300')
            p.wait_for_function("()=>document.querySelectorAll('.market-player-card').length >= 1")
            p.tap('[data-key="stadion-hrac-keeper-riko"]')
            p.wait_for_function(f"()=>({read_js})?.priebeh?.futbal3dV1?.owned?.includes('keeper-riko')", timeout=10000)

            # Switch role to attack @ 300 & buy attack-rudo
            p.select_option('[data-stadium-role]', 'attack')
            p.wait_for_function("()=>document.querySelector('[data-key=\"stadion-hrac-attack-rudo\"]') !== null")
            p.tap('[data-key="stadion-hrac-attack-rudo"]')
            p.wait_for_function(f"()=>({read_js})?.priebeh?.futbal3dV1?.owned?.includes('attack-rudo')", timeout=10000)

            check = p.evaluate(f"""() => {{
              const s = {read_js}, f = s.priebeh.futbal3dV1;
              return {{
                valid: platnyHernyStav(s, 7),
                mince: s.priebeh.mince,
                rev: f.clubRevision,
                owned: f.owned,
                epochOk: typeof f.epoch === 'string' && f.epoch.length > 0,
                fw: f.fireworksUnlocked === true,
              }};
            }}""")
            assert check["valid"] and check["mince"] == coins_before - 3100 and check["rev"] == 2 and check["epochOk"] and check["fw"], check
            assert check["owned"] == ["keeper-riko", "attack-rudo"], check
            assert "V kádri" in p.locator('.market-stadium-players').inner_text()
            if save_dir:
                p.locator("#mesto-dialog").screenshot(path=str(save_dir / "04b_stadion_po_kupe.png"))
        check_overflow(p, f"{name} {vp} stadium-after")

        # Buildings & Plots catalogue
        p.tap('[data-shop-category="town"]')
        wait_images_and_canvases(p)
        p.tap('[data-shop-buildings]')
        wait_images_and_canvases(p)
        bld_count = p.evaluate("""() => [...document.querySelectorAll('.market-city-art')].filter(c => c.width===288 && c.height===192 && c.getContext('2d').getImageData(144,96,1,1).data[3]>200).length""")
        assert bld_count >= 9, (vp, "buildings painted count", bld_count)
        check_overflow(p, f"{name} {vp} catalogue-buildings")
        if save_dir and vp == (390, 844):
            p.locator("#mesto-dialog").screenshot(path=str(save_dir / "05_stavby.png"))

        p.tap('[data-town-catalogue="plots"]')
        wait_images_and_canvases(p)
        plt_count = p.evaluate("""() => [...document.querySelectorAll('.market-city-art')].filter(c => c.width===288 && c.height===192 && c.getContext('2d').getImageData(144,96,1,1).data[3]>200).length""")
        assert plt_count == 4, (vp, "plots painted count", plt_count)
        check_overflow(p, f"{name} {vp} catalogue-plots")
        if save_dir and vp == (390, 844):
            p.locator("#mesto-dialog").screenshot(path=str(save_dir / "05b_pozemky.png"))

        # Cars tab overflow sanity check
        p.tap('[data-shop-category="cars"]')
        wait_images_and_canvases(p)
        check_overflow(p, f"{name} {vp} cars")

        # Night mode check (no 90-degree blue fillRect boxes!)
        p.clock.set_fixed_time(NIGHT_TIME)
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function(READY)
        p.tap("#otvor-obchod")
        wait_images_and_canvases(p)
        check_canvases_nonempty_and_transparent_corners(
            p,
            ["lampa", "noc", "plaz", "balon", "raketa", "jar", "jesen", "zima", "lavicka", "fontana"],
            f"{name} {vp} night",
        )
        check_overflow(p, f"{name} {vp} town-night")
        if save_dir and vp == (390, 844):
            p.locator('[data-key="lampa"]').evaluate("e=>e.closest('article').scrollIntoView({block:'center'})")
            p.wait_for_timeout(300)
            p.locator("#mesto-dialog").screenshot(path=str(save_dir / "02_noc_dekoracie.png"))
            p.locator('[data-key="noc"]').evaluate("e=>e.closest('article').scrollIntoView({block:'start'})")
            p.wait_for_timeout(300)
            p.locator("#mesto-dialog").screenshot(path=str(save_dir / "02b_noc_mesto.png"))

        p.context.close()
        print(f"PASS {name} {vp[0]}x{vp[1]} shop medallions day+night", flush=True)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(v02["common"]["QuietHandler"], directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        url = f"http://127.0.0.1:{server.server_port}/hra/index.html"
        with sync_playwright() as pw:
            for name in os.getenv("BROWSERS", "chromium").split(","):
                errors = []
                opts = dict(executable_path=os.getenv(name.upper() + "_PATH"))
                if name == "chromium":
                    opts.update(args=["--no-sandbox", "--disable-dev-shm-usage"])
                browser = getattr(pw, name).launch(**opts)
                try:
                    verify_browser(browser, url, errors)
                    assert not errors, errors
                finally:
                    browser.close()
    finally:
        server.shutdown()
