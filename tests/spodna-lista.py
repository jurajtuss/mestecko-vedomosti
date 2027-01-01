"""Variant A compact bottom bar verification across viewports, states, and 7 UI languages."""
import argparse
import functools
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import runpy
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(ROOT / "tests/ostrov-2k.py"))
fixtures = runpy.run_path(str(ROOT / "tests/vlna2-v02.py"))
LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]


def wait_settled(page):
    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")


def check_controls(page, selector, *, scroll=True):
    js = """(els, scroll) => els.map(el => {
      if (scroll) el.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
      const b = el.getBoundingClientRect();
      const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      if (b.width < 43.99 || b.height < 43.99 || b.left < -0.5 || b.right > innerWidth + 0.5 ||
          b.top < -0.5 || b.bottom > innerHeight + 0.5 || !el.contains(hit) ||
          el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
        return {
          text: (el.innerText || el.getAttribute('aria-label') || el.className).slice(0, 40),
          rect: [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)],
          ovX: Math.round(el.scrollWidth - el.clientWidth),
          ovY: Math.round(el.scrollHeight - el.clientHeight),
          hit: hit ? (hit.id || hit.className || hit.tagName) : null,
        };
      }
      return null;
    }).filter(Boolean)"""
    issues = page.locator(selector).evaluate_all(js, scroll)
    assert not issues, f"{selector}: {issues}"


def assert_single_row(page, selector):
    tops = page.locator(selector).evaluate_all(
        "els => els.map(el => Math.round(el.getBoundingClientRect().top))"
    )
    assert tops and (max(tops) - min(tops)) <= 3, f"{selector} wrapped onto multiple rows: {tops}"


def assert_labeled_tiles_no_overlap(page, max_rows=None):
    issues = page.evaluate("""(maxRows) => {
      const list = document.querySelector('.mini-tiles');
      if (!list) return ['missing .mini-tiles'];
      const out = [];
      if (list.scrollWidth > list.clientWidth + 1) {
        out.push(`horizontal overflow: scrollWidth=${list.scrollWidth} > clientWidth=${list.clientWidth}`);
      }
      const tiles = [...list.querySelectorAll('.mini-tile')];
      const rects = [];
      const rowTops = [];
      for (const el of tiles) {
        const lbl = el.querySelector('.mini-label');
        const pic = el.querySelector('.fw-picture');
        const game = el.dataset.game;
        if (!lbl || !(lbl.innerText || '').trim()) out.push(`missing visible label on ${game}`);
        if (lbl && lbl.scrollWidth > lbl.clientWidth + 1) out.push(`clipped label on ${game}: "${lbl.innerText}" (${lbl.scrollWidth}>${lbl.clientWidth})`);
        if (!(el.getAttribute('aria-label') || '').trim()) out.push(`missing aria-label on ${game}`);
        if (!(el.title || '').trim()) out.push(`missing title on ${game}`);
        const r = el.getBoundingClientRect();
        if (r.width < 43.5 || r.height < 43.5) out.push(`small touch target on ${game}: ${r.width.toFixed(1)}x${r.height.toFixed(1)}`);
        if (lbl && pic) {
          const pr = pic.getBoundingClientRect(), lr = lbl.getBoundingClientRect();
          if (pr.bottom > lr.top + 1) out.push(`picture overlaps label on ${game}: pic.bottom=${pr.bottom.toFixed(1)} > lbl.top=${lr.top.toFixed(1)}`);
        }
        if (lbl && lbl.getBoundingClientRect().right > r.right + 1) out.push(`label overflows tile right on ${game}`);
        if (lbl && lbl.getBoundingClientRect().left < r.left - 1) out.push(`label overflows tile left on ${game}`);
        rects.push({ game, r });
        const rt = Math.round(r.top);
        if (!rowTops.some(t => Math.abs(t - rt) <= 4)) rowTops.push(rt);
      }
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i].r, b = rects[j].r;
          const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (overlapX > 0.5 && overlapY > 0.5) out.push(`tile overlap ${rects[i].game} vs ${rects[j].game}`);
        }
      }
      if (maxRows !== null && rowTops.length > maxRows) out.push(`too many rows: ${rowTops.length} > ${maxRows}`);
      return out;
    }""", max_rows)
    assert not issues, f"labeled-tile check failed: {issues}"


def run_suite(engine_name, capture_dir=None):
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(common["QuietHandler"], directory=str(ROOT))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/hra/index.html"
    metrics = {}
    errors = []

    try:
        with sync_playwright() as pw:
            opts = dict(executable_path=os.getenv(engine_name.upper() + "_PATH"))
            if engine_name == "chromium":
                opts["args"] = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"]
            browser = getattr(pw, engine_name).launch(**opts)

            # 1) Mixed mid-game state matching Juraj's screenshot: 3 goals + 4 minigames + lock hint
            mid = fixtures["profile"](7, 7, 0, 6, 5, 4)
            mid["nastavenia"].update(jazykRozhrania="sk", jazyk="sk")
            page = fixtures["scene"](browser, url, errors, mid, (390, 844))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            wait_settled(page)

            # Verify default Build tab
            assert page.locator('[data-pata-tab="stavby"]').get_attribute("aria-selected") == "true"
            assert page.locator('[data-pata-tab="minihry"]').get_attribute("aria-selected") == "false"
            assert page.locator(".pata-panel-stavby").is_visible()
            assert not page.locator(".mini-section").is_visible()
            assert page.locator(".ciel-volby button").count() == 3
            assert page.locator(".mini-tile").count() == 7

            h_build = page.locator("#island-subjects").bounding_box()["height"]
            canvas_build = page.locator("#ostrov").bounding_box()["height"]
            has_lock = page.locator(".ciel-dalsia").count() > 0
            assert has_lock, "Expected next-unlock lock hint pill in mid-game fixture"
            assert h_build <= 145, f"Build tab too tall on 390x844: {h_build:.1f}px"
            check_controls(page, ".pata-karty button, .pata-zbal, .mini-skupiny:not([hidden]) button, .ciel-volby button", scroll=False)
            assert_single_row(page, ".ciel-volby button")
            if capture_dir:
                page.evaluate("document.activeElement?.blur()")
                wait_settled(page)
                page.screenshot(path=str(capture_dir / "after_mobile_stavby.png"))

            # Switch to Minihry tab
            page.tap('[data-pata-tab="minihry"]')
            wait_settled(page)
            assert not page.locator(".pata-panel-stavby").is_visible()
            assert page.locator(".mini-section").is_visible()
            h_mini = page.locator("#island-subjects").bounding_box()["height"]
            assert h_mini <= 205, f"Minihry tab too tall on 390x844: {h_mini:.1f}px"
            assert_labeled_tiles_no_overlap(page, max_rows=2)
            check_controls(page, ".pata-karty button, .pata-zbal, .mini-skupiny:not([hidden]) button, .mini-tile", scroll=False)
            if capture_dir:
                page.evaluate("document.activeElement?.blur()")
                wait_settled(page)
                page.screenshot(path=str(capture_dir / "after_mobile_minihry.png"))

            # Collapse bar
            page.tap("[data-pata-zbal]")
            wait_settled(page)
            assert page.locator("[data-pata-zbal]").get_attribute("aria-expanded") == "false"
            assert not page.locator(".mini-section").is_visible()
            assert not page.locator(".pata-panel-stavby").is_visible()
            h_collapsed = page.locator("#island-subjects").bounding_box()["height"]
            canvas_collapsed = page.locator("#ostrov").bounding_box()["height"]
            assert h_collapsed <= 62, f"Collapsed bar too tall: {h_collapsed:.1f}px"
            assert canvas_collapsed - canvas_build >= 40, (
                f"Expected canvas to grow >=40px when collapsed, got {canvas_collapsed - canvas_build:.1f}px"
            )
            if capture_dir:
                page.evaluate("document.activeElement?.blur()")
                wait_settled(page)
                page.screenshot(path=str(capture_dir / "after_mobile_zbalene.png"))

            # Tapping a tab while collapsed auto-expands and activates that tab
            page.tap('[data-pata-tab="stavby"]')
            wait_settled(page)
            assert page.locator("[data-pata-zbal]").get_attribute("aria-expanded") == "true"
            assert page.locator(".pata-panel-stavby").is_visible()
            assert page.locator('[data-pata-tab="stavby"]').get_attribute("aria-selected") == "true"

            # Verify opening a building question hides #island-subjects and returns cleanly
            page.locator("#island-subjects [data-ciel]").first.tap()
            page.wait_for_selector("#otazkovy-dialog[open]")
            assert not page.locator("#island-subjects").is_visible()
            page.tap("#otazka-spat")
            page.wait_for_function("!document.querySelector('#otazkovy-dialog[open]')")
            wait_settled(page)
            assert page.locator(".pata-panel-stavby").is_visible()

            # Verify opening a minigame tile (F1) works cleanly
            page.tap('[data-pata-tab="minihry"]')
            wait_settled(page)
            if page.locator('[data-game="F1"]').count():
                page.tap('[data-game="F1"]')
                page.locator(".fw-dialog").wait_for(state="visible")
                page.keyboard.press("Escape")
                if page.locator(".fw-guide[open]").count():
                    page.keyboard.press("Escape")
                if page.locator(".fw-dialog").is_visible():
                    page.tap(".fw-close")
                page.locator(".fw-dialog").wait_for(state="detached")
                wait_settled(page)
                assert page.locator(".mini-section").is_visible()

            # Verify tapping Hudba, Atelier, and Kronika tiles opens and closes cleanly (Veda tested on full71)
            for gid, dsel in [
                ("hudba", "dialog[data-hudba-skola='1'][open]"),
                ("atelier", "dialog[data-atelier='1'][open]"),
                ("kronika", "dialog.kronika-dialog[open]"),
            ]:
                page.tap(f'[data-game="{gid}"]')
                page.wait_for_selector(dsel, timeout=8000)
                page.locator(f"{dsel} .zavri").click()
                page.wait_for_function(f"!document.querySelector(\"{dsel}\")", timeout=5000)
                wait_settled(page)
                assert page.locator(".mini-section").is_visible()

            # Check landscape 844x390 and desktop 1280x720 (7 tiles in 1 row)
            for w, h in [(844, 390), (1280, 720)]:
                page.set_viewport_size(dict(width=w, height=h))
                wait_settled(page)
                assert_labeled_tiles_no_overlap(page, max_rows=1)
                assert_single_row(page, ".mini-tile")
                check_controls(page, ".pata-karty button, .pata-zbal, .mini-skupiny:not([hidden]) button, .mini-tile", scroll=False)
                lh = page.locator("#island-subjects").bounding_box()["height"]
                metrics[f"mini_{w}x{h}"] = round(lh, 1)
                if capture_dir and (w, h) == (844, 390):
                    page.evaluate("document.activeElement?.blur()")
                    wait_settled(page)
                    page.screenshot(path=str(capture_dir / "after_landscape_minihry.png"))

            metrics.update(
                build_390=round(h_build, 1),
                mini_390=round(h_mini, 1),
                collapsed_390=round(h_collapsed, 1),
                canvas_gain_390=round(canvas_collapsed - canvas_build, 1),
                has_lock=has_lock,
                mid_goals=page.locator(".ciel-volby button").count(),
                mid_games=page.locator(".mini-tile").count(),
            )
            page.close()

            # 2) Early game (only goals, zero minigames)
            early = fixtures["profile"](0, 0, 0, 0, 0, 4)
            early["nastavenia"].update(jazykRozhrania="sk", jazyk="sk")
            ep = fixtures["scene"](browser, url, errors, early, (390, 844))
            ep.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            wait_settled(ep)
            assert ep.locator("[data-pata-tab]").count() == 0
            assert ep.locator(".pata-nadpis").is_visible()
            assert ep.locator("[data-pata-zbal]").is_visible()
            assert ep.locator(".pata-panel-stavby").is_visible()
            ep.tap("[data-pata-zbal]")
            wait_settled(ep)
            assert not ep.locator(".pata-panel-stavby").is_visible()
            assert ep.locator("#island-subjects").bounding_box()["height"] <= 62
            ep.close()

            # 3) Late game full71 (12 minigames: exact 3x4 rows on 390x844 <=205px, 1x12 row on 844x390 & 1280x720)
            full = common["make_save"]("full71", [], False)
            full["nastavenia"].update(jazykRozhrania="sk", jazyk="sk")
            fp = fixtures["scene"](browser, url, errors, full, (390, 844))
            fp.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            wait_settled(fp)
            assert fp.locator("[data-pata-tab]").count() == 0
            assert fp.locator(".pata-nadpis").is_visible()
            assert fp.locator(".mini-tile").count() == 12
            assert_labeled_tiles_no_overlap(fp, max_rows=3)
            fh = fp.locator("#island-subjects").bounding_box()["height"]
            assert fh <= 255, f"full71 bar too tall on 390x844: {fh:.1f}px"
            metrics["full71_390"] = round(fh, 1)
            check_controls(fp, ".pata-karty button, .pata-zbal, .mini-skupiny:not([hidden]) button, .mini-tile", scroll=False)
            fp.tap('[data-game="veda"]')
            fp.wait_for_selector("dialog[data-lab='1'][open]", timeout=8000)
            fp.locator("dialog[data-lab='1'] .zavri").click()
            fp.wait_for_function("!document.querySelector(\"dialog[data-lab='1'][open]\")", timeout=5000)
            wait_settled(fp)
            assert fp.locator(".mini-section").is_visible()
            if capture_dir:
                fp.evaluate("document.activeElement?.blur()")
                wait_settled(fp)
                fp.screenshot(path=str(capture_dir / "after_mobile_full71.png"))
            for w, h in [(844, 390), (1280, 720)]:
                fp.set_viewport_size(dict(width=w, height=h))
                wait_settled(fp)
                assert_labeled_tiles_no_overlap(fp, max_rows=1)
                assert_single_row(fp, ".mini-tile")
                check_controls(fp, ".pata-karty button, .pata-zbal, .mini-skupiny:not([hidden]) button, .mini-tile", scroll=False)
                metrics[f"full71_{w}x{h}"] = round(fp.locator("#island-subjects").bounding_box()["height"], 1)
                if capture_dir and (w, h) == (844, 390):
                    fp.evaluate("document.activeElement?.blur()")
                    wait_settled(fp)
                    fp.screenshot(path=str(capture_dir / "after_landscape_full71.png"))
            fp.set_viewport_size(dict(width=390, height=844))
            wait_settled(fp)
            fp.tap("[data-pata-zbal]")
            wait_settled(fp)
            assert not fp.locator(".mini-section").is_visible()
            fp.close()

            # 4) All 7 UI languages on 390x844 (3x4), 844x390 (1x12), and narrow 320x568 (3x4), zero clip & zero overlap
            for lang in LANGS:
                ls = fixtures["profile"](8, 10, 10, 12, 5, 4)
                ls["priebeh"]["vystavba"]["land"] = common["make_save"]()["priebeh"]["vystavba"]["land"]
                ls["nastavenia"].update(jazykRozhrania=lang, jazyk="sk" if lang == "sk" else "en")
                lp = fixtures["scene"](browser, url, errors, ls, (320, 568))
                lp.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
                wait_settled(lp)
                assert lp.evaluate("document.documentElement.lang") == lang
                check_controls(lp, ".pata-karty button, .pata-zbal, .mini-skupiny:not([hidden]) button, .ciel-volby button", scroll=False)
                lp.tap('[data-pata-tab="minihry"]')
                wait_settled(lp)
                assert lp.locator(".mini-tile").count() == 12
                assert_labeled_tiles_no_overlap(lp, max_rows=3)
                check_controls(lp, ".pata-karty button, .pata-zbal, .mini-skupiny:not([hidden]) button, .mini-tile", scroll=False)
                lp.set_viewport_size(dict(width=390, height=844))
                wait_settled(lp)
                assert_labeled_tiles_no_overlap(lp, max_rows=3)
                assert lp.locator("#island-subjects").bounding_box()["height"] <= 255
                lp.set_viewport_size(dict(width=844, height=390))
                wait_settled(lp)
                assert_labeled_tiles_no_overlap(lp, max_rows=1)
                assert_single_row(lp, ".mini-tile")
                lp.close()

            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    assert not errors, f"Runtime errors: {errors}"
    print(f"PASS spodna-lista ({engine_name}): {json.dumps(metrics, ensure_ascii=False)}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    ap.add_argument("--capture-dir", type=Path, default=None)
    args = ap.parse_args()
    if args.capture_dir:
        args.capture_dir.mkdir(parents=True, exist_ok=True)
    run_suite(args.engine, args.capture_dir)


if __name__ == "__main__":
    main()
