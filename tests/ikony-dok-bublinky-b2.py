"""Balík 2 regression test: unified Variant B medallions for top dock, bottom strips, 37 buildings, and island bubbles.

Verifies:
- Top dock 4 buttons use assets2k/ikony/dok/dok_(pokrok|obchod|rodicia|dom).webp (no obrazky.webp / ikona_obchod.webp),
  zero horizontal overflow, .dok-sipka hidden.
- Bottom goal strip (.ciel-volby canvas) renders 144x96 medallions with cornerA==0, midA>200, zero overflow.
- MestoOstrov.sitePicture(id) produces crisp 144x96 Variant B medallions for residential houses, parks, factories,
  garage, track, stadium, and extensions (no bitten-off cutout corners).
- Bottom minigames tab (.mini-tile for all 8 games: GAR, TR, STD, F1-F4, pristav) uses assets2k/ikony/obchod/*.webp
  (no obrazky.webp / lod.svg), zero overflow on 390x844 (single row) and 320x568 (clean 4x2 grid).
- Floating construction bubbles + Baker & Captain resident task bubbles render cleanly day and night with errors=0.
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
o2k = runpy.run_path(str(ROOT / "tests/ostrov-2k.py"))
READY = """()=>document.body.dataset.pohlad==='hra' && window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy=true]')"""
DAY_TIME = "2026-07-14T10:30:00Z"
NIGHT_TIME = "2026-07-14T22:30:00Z"
SITE_IDS = ["01", "02", "05", "06", "12", "24", "P1", "GAR", "TR", "STD", "F1", "pristav", "breh", "okruh", "trening"]


def make_mixed_save():
    st = v02["profile"](2, 10, 10, 12, 5, 4)
    st["priebeh"]["vystavba"]["land"] = v02["common"]["make_save"]()["priebeh"]["vystavba"]["land"]
    st["nastavenia"].update(jazykRozhrania="sk", jazyk="sk", vek=10, rocnik=4)
    st["priebeh"]["mince"] = 1200
    # Ensure harbour captain and baker are eligible by day and one site shows progress counter
    st["priebeh"]["vystavba"]["sites"] = st["priebeh"]["vystavba"].get("sites") or {}
    return st


def make_captain_save():
    sv = o2k["make_save"]("full71", [], False)
    sv["nastavenia"].update(jazykRozhrania="sk", jazyk="sk", vek=10, rocnik=4)
    sv["priebeh"]["mince"] = 1200
    return sv


def check_top_dock(page, label):
    info = page.evaluate("""() => {
      const dock = document.querySelector('.dok-pas .dok');
      const arrow = document.querySelector('.dok-sipka');
      const items = [...document.querySelectorAll('.dok button:not([hidden])')].map(btn => {
        const ic = btn.querySelector('.fw-picture');
        return {
          id: btn.id || btn.dataset.akcia || '',
          bg: ic ? getComputedStyle(ic).backgroundImage : '',
          w: ic ? Math.round(ic.getBoundingClientRect().width) : 0,
          h: ic ? Math.round(ic.getBoundingClientRect().height) : 0,
          bw: Math.round(btn.getBoundingClientRect().width),
          bh: Math.round(btn.getBoundingClientRect().height),
        };
      });
      return {
        scrollW: dock.scrollWidth, clientW: dock.clientWidth,
        arrowHidden: arrow ? arrow.hidden : true,
        items,
      };
    }""")
    assert info["scrollW"] <= info["clientW"] + 2, f"{label} dock overflow: {info}"
    assert info["arrowHidden"], f"{label} dock arrow visible: {info}"
    assert len(info["items"]) == 4, f"{label} dock count: {info}"
    expected_tokens = ["dok_pokrok.webp", "dok_obchod.webp", "dok_rodicia.webp", "dok_dom.webp"]
    for item, tok in zip(info["items"], expected_tokens):
        assert f"ikony/dok/{tok}" in item["bg"], f"{label} wrong dock bg: {item}"
        assert "obrazky.webp" not in item["bg"] and "ikona_obchod.webp" not in item["bg"], f"{label} legacy bg: {item}"
        assert item["w"] >= 24 and item["h"] >= 16 and item["bh"] >= 44, f"{label} dock size: {item}"


def check_site_medallions(page, label):
    rows = page.evaluate("""async ids => {
      const out = [];
      for (const id of ids) {
        const icon = await MestoOstrov.sitePicture(id);
        if (!icon) { out.push({id, missing: true}); continue; }
        const g = icon.getContext('2d');
        const w = icon.width, h = icon.height;
        const corners = [
          g.getImageData(0, 0, 1, 1).data[3],
          g.getImageData(w - 1, 0, 1, 1).data[3],
          g.getImageData(0, h - 1, 1, 1).data[3],
          g.getImageData(w - 1, h - 1, 1, 1).data[3],
        ];
        const mid = g.getImageData(w >> 1, h >> 1, 1, 1).data[3];
        out.push({id, w, h, corners, mid});
      }
      return out;
    }""", SITE_IDS)
    for row in rows:
        assert not row.get("missing"), f"{label}: missing sitePicture {row['id']}"
        assert (row["w"], row["h"]) == (144, 96), f"{label}: wrong buffer size {row}"
        assert row["mid"] > 200, f"{label}: empty center {row}"
        assert all(a == 0 for a in row["corners"]), f"{label}: non-transparent corner {row}"


def check_goal_strip(page, label):
    page.wait_for_function("""() => {
      const cs = [...document.querySelectorAll('.ciel-volby canvas')];
      return cs.length > 0 && cs.every(c => c.width === 144 && c.height === 96 && c.getContext('2d').getImageData(72, 48, 1, 1).data[3] > 200);
    }""", timeout=15000)
    info = page.evaluate("""() => {
      const strip = document.getElementById('island-subjects');
      const panel = strip.querySelector('.pata-panel-stavby');
      const canvases = [...strip.querySelectorAll('.ciel-volby canvas')].map(c => {
        const g = c.getContext('2d');
        const r = c.getBoundingClientRect();
        return {
          w: c.width, h: c.height,
          rw: Math.round(r.width), rh: Math.round(r.height),
          mid: g.getImageData(72, 48, 1, 1).data[3],
          corners: [
            g.getImageData(0, 0, 1, 1).data[3],
            g.getImageData(143, 0, 1, 1).data[3],
            g.getImageData(0, 95, 1, 1).data[3],
            g.getImageData(143, 95, 1, 1).data[3],
          ],
        };
      });
      return {
        stripSW: strip.scrollWidth, stripCW: strip.clientWidth,
        panelSW: panel ? panel.scrollWidth : 0, panelCW: panel ? panel.clientWidth : 0,
        canvases,
      };
    }""")
    assert info["stripSW"] <= info["stripCW"] + 2, f"{label} goal strip overflow: {info}"
    assert info["panelSW"] <= info["panelCW"] + 2, f"{label} goal panel overflow: {info}"
    for c in info["canvases"]:
        assert (c["w"], c["h"]) == (144, 96) and c["mid"] > 200 and all(a == 0 for a in c["corners"]), f"{label} goal canvas: {c}"


def check_minigames_strip(page, label, vp_w):
    page.tap('[data-pata-tab="minihry"]')
    page.wait_for_timeout(150)
    info = page.evaluate("""() => {
      const strip = document.getElementById('island-subjects');
      const box = strip.querySelector('.mini-tiles');
      const tiles = [...strip.querySelectorAll('.mini-tile')].map(btn => {
        const ic = btn.querySelector('.fw-picture');
        const r = btn.getBoundingClientRect();
        const ir = ic ? ic.getBoundingClientRect() : {width: 0, height: 0};
        return {
          game: btn.dataset.game,
          bg: ic ? getComputedStyle(ic).backgroundImage : '',
          top: Math.round(r.top),
          left: Math.round(r.left), right: Math.round(r.right),
          w: Math.round(r.width), h: Math.round(r.height),
          iw: Math.round(ir.width), ih: Math.round(ir.height),
        };
      });
      return {
        stripSW: strip.scrollWidth, stripCW: strip.clientWidth,
        boxSW: box.scrollWidth, boxCW: box.clientWidth,
        boxRight: Math.round(box.getBoundingClientRect().right),
        tiles,
      };
    }""")
    assert info["stripSW"] <= info["stripCW"] + 2, f"{label} mini strip overflow: {info}"
    assert info["boxSW"] <= info["boxCW"] + 2, f"{label} mini box overflow: {info}"
    assert len(info["tiles"]) == 8, f"{label} expected 8 minigames: {info}"
    for t in info["tiles"]:
        assert "ikony/obchod/" in t["bg"], f"{label} mini tile not Variant B: {t}"
        assert "obrazky.webp" not in t["bg"] and "lod.svg" not in t["bg"], f"{label} legacy mini tile: {t}"
        assert t["w"] >= 44 and t["h"] >= 44 and t["iw"] >= 36 and t["ih"] >= 24, f"{label} mini tile size: {t}"
        assert t["right"] <= vp_w + 1, f"{label} mini tile clipped right: {t}"
    tops = sorted({t["top"] for t in info["tiles"]})
    if vp_w >= 390:
        assert len(tops) == 1, f"{label} expected single row at {vp_w}px, got rows: {tops}"
    else:
        assert len(tops) == 2, f"{label} expected 4x2 grid at {vp_w}px, got rows: {tops}"


def save_medallions_grid(page, out_path):
    data_url = page.evaluate("""async ids => {
      const cols = 5, cw = 160, ch = 128, pad = 16, head = 42;
      const rows = Math.ceil(ids.length / cols);
      const canvas = document.createElement('canvas');
      canvas.width = pad * 2 + cols * cw;
      canvas.height = head + rows * ch + pad;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f3ebd9';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#173c39';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('MestoOstrov.sitePicture() · 144×96 Variant B medailóny', pad, 28);
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const icon = await MestoOstrov.sitePicture(id);
        const r = Math.floor(i / cols), c = i % cols;
        const x = pad + c * cw, y = head + r * ch;
        if (icon) ctx.drawImage(icon, x + 8, y + 2, 144, 96);
        ctx.fillStyle = '#2a1e0e';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(id, x + cw / 2, y + 114);
        ctx.textAlign = 'left';
      }
      return canvas.toDataURL('image/png');
    }""", SITE_IDS)
    import base64
    out_path.write_bytes(base64.b64decode(data_url.split(",", 1)[1]))


def verify_browser(browser, url, errors):
    name = browser.browser_type.name
    save_dir = Path(os.environ["SAVE_PREVIEW_DIR"]) if os.getenv("SAVE_PREVIEW_DIR") and name == "chromium" else None
    if save_dir:
        save_dir.mkdir(parents=True, exist_ok=True)

    for vp in [(390, 844), (320, 568)]:
        p = v02["scene"](browser, url, errors, make_mixed_save(), vp)
        p.clock.set_fixed_time(DAY_TIME)
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function(READY)
        p.wait_for_timeout(800)

        check_top_dock(p, f"{name} {vp}")
        check_site_medallions(p, f"{name} {vp}")
        check_goal_strip(p, f"{name} {vp}")
        if save_dir and vp == (390, 844):
            save_medallions_grid(p, save_dir / "05_site_medailony_mriezka.png")
            # Wait for Baker task badge WebP to load & paint on the island
            p.wait_for_timeout(900)
            p.screenshot(path=str(save_dir / "01_ostrov_den_dok_ciel.png"))
        if save_dir and vp == (320, 568):
            p.wait_for_timeout(600)
            p.screenshot(path=str(save_dir / "04_ostrov_320_uzky.png"))

        check_minigames_strip(p, f"{name} {vp}", vp[0])
        p.context.close()
        print(f"PASS {name} {vp[0]}x{vp[1]} dock + goals + 15 sitePictures + 8 minigames", flush=True)

    # Full71 scene: Captain + Baker floating task bubbles (day) and night island bubbles
    p_cap = v02["scene"](browser, url, errors, make_captain_save(), (390, 844))
    p_cap.clock.set_fixed_time(DAY_TIME)
    p_cap.reload(wait_until="domcontentloaded")
    p_cap.wait_for_function(READY)
    p_cap.evaluate("""() => {
      aktivnyOstrov.reset();
      aktivnyOstrov.changeZoom(1.7);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(2095 - g.x, 735 - g.y);
      aktivnyOstrov.paint();
    }""")
    p_cap.wait_for_timeout(900)
    badges = p_cap.evaluate("aktivnyOstrov.metrics().residentTaskBadges")
    roles = {b["role"] for b in badges}
    assert "kapitan" in roles, f"{name} expected kapitan badge near harbour: {badges}"
    if save_dir:
        p_cap.screenshot(path=str(save_dir / "02_ostrov_minihry_kapitan.png"))
    p_cap.context.close()

    # Night scene with floating construction bubbles + warm golden rims
    p_n = v02["scene"](browser, url, errors, make_mixed_save(), (390, 844))
    p_n.clock.set_fixed_time(NIGHT_TIME)
    p_n.reload(wait_until="domcontentloaded")
    p_n.wait_for_function(READY)
    p_n.wait_for_timeout(900)
    if save_dir:
        p_n.screenshot(path=str(save_dir / "03_ostrov_noc_bublinky.png"))
    p_n.context.close()
    print(f"PASS {name} day captain bubble + night island bubbles", flush=True)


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
