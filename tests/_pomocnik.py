"""Shared Playwright & preview helpers for Mestečko vedomostí tests.

Provides one consistent, WebKit-safe scene seeder (seeding localStorage on
/hra/manifest.webmanifest before navigating to /hra/index.html), reusable
quota-failure and cross-tab profile-switch helpers, in-place 7-language
switching without launching dozens of browser contexts, and a compact grid
preview generator.
"""
from __future__ import annotations

from contextlib import contextmanager
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import threading
from typing import Callable, Iterable, Sequence

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
KEY = "mestecko-vedomosti-stav"
ALL_LANGS = ("sk", "en", "de", "ru", "zh-Hans", "ja", "hi")


def langs_for_browser(engine: str, *, include_sk: bool = True, all_langs: bool = False) -> tuple[str, ...]:
    """Return representative languages for browser UI checks (all 7 verified in Node)."""
    if all_langs:
        return ALL_LANGS
    if engine == "webkit":
        return ("sk",) if include_sk else ()
    return ("sk", "de", "ja") if include_sk else ("de", "ja")
READY = (
    "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && "
    "!document.querySelector('#ostrov canvas[aria-busy]') && "
    "document.body.dataset.pohlad === 'hra'"
)


class _QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def start_server(root: Path = ROOT):
    """Serve `root` on an ephemeral localhost port for the duration of a test."""
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(_QuietHandler, directory=str(root)))
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    try:
        yield f"http://127.0.0.1:{srv.server_address[1]}"
    finally:
        srv.shutdown()


def attach_error_listeners(page, errors: list[str] | None):
    if errors is None:
        return
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    page.on(
        "response",
        lambda r: errors.append(f"HTTP {r.status} {r.url}")
        if r.status >= 400 and "goatcounter" not in r.url
        else None,
    )


def open_scene(
    browser,
    base: str,
    seed_map: dict,
    *,
    size: tuple[int, int] = (390, 844),
    dpr: int = 2,
    fixed_time: str = "2026-07-14T10:00:00Z",
    session_profile: str | None = None,
    errors: list[str] | None = None,
    reduced_motion: str = "no-preference",
    wait_ms: int = 80,
):
    """Open a fresh mobile context seeded safely via /hra/manifest.webmanifest."""
    ctx = browser.new_context(
        viewport={"width": size[0], "height": size[1]},
        device_scale_factor=dpr,
        is_mobile=True,
        has_touch=True,
        reduced_motion=reduced_motion,
        locale="sk-SK",
        timezone_id="Europe/Bratislava",
    )
    page = ctx.new_page()
    page.set_default_timeout(25000)
    attach_error_listeners(page, errors)
    page.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    page.clock.set_fixed_time(fixed_time)
    page.goto(f"{base}/hra/manifest.webmanifest", wait_until="domcontentloaded")
    page.evaluate(
        """([m, sp]) => {
          localStorage.clear();
          sessionStorage.clear();
          for (const [k, v] of Object.entries(m)) {
            localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
          }
          if (sp) sessionStorage.setItem('mestecko-profil-vybrany', sp);
        }""",
        [seed_map, session_profile],
    )
    page.add_init_script(f"window.readV7 = () => JSON.parse(localStorage.getItem({KEY!r}));")
    page.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    page.wait_for_function(READY)
    if wait_ms > 0:
        page.wait_for_timeout(wait_ms)
    return ctx, page


def make_profile_index(p1_id: str, p1_sv: dict, p2_id: str, p2_sv: dict) -> dict:
    """Create a 2-profile index (Mia / Leo) matching MestoProfily v1 schema."""
    return {
        "verzia": 1,
        "aktivnyId": p1_id,
        "profily": [
            {
                "id": p1_id,
                "meno": "Mia",
                "avatar": "🦊",
                "jazyk": p1_sv["nastavenia"].get("jazykRozhrania", "sk"),
                "rocnik": p1_sv["nastavenia"]["rocnik"],
                "mince": p1_sv["priebeh"]["mince"],
                "domy": len(p1_sv["priebeh"]["postaveneDomy"]),
                "vytvoreny": 1700000000000,
                "naposledy": 1700000001000,
            },
            {
                "id": p2_id,
                "meno": "Leo",
                "avatar": "🦉",
                "jazyk": p2_sv["nastavenia"].get("jazykRozhrania", "sk"),
                "rocnik": p2_sv["nastavenia"]["rocnik"],
                "mince": p2_sv["priebeh"]["mince"],
                "domy": len(p2_sv["priebeh"]["postaveneDomy"]),
                "vytvoreny": 1700000002000,
                "naposledy": 1700000003000,
            },
        ],
    }


def set_quota_fail(page, enabled: bool = True):
    """Toggle simulated QuotaExceededError on writes to mesta/profile storage keys."""
    if enabled:
        page.evaluate(
            f"""() => {{
              if (!window.__origStorageSetItem) {{
                window.__origStorageSetItem = Storage.prototype.setItem;
              }}
              Storage.prototype.setItem = function(k, v) {{
                if (typeof k === 'string' && k.startsWith({KEY!r})) {{
                  throw new DOMException('Quota exceeded', 'QuotaExceededError');
                }}
                return window.__origStorageSetItem.call(this, k, v);
              }};
            }}"""
        )
    else:
        page.evaluate(
            """() => {
              if (window.__origStorageSetItem) {
                Storage.prototype.setItem = window.__origStorageSetItem;
                delete window.__origStorageSetItem;
              }
            }"""
        )


def switch_profile_second_tab(ctx, base: str, target_id: str, *, errors: list[str] | None = None):
    """Open Tab B inside `ctx`, switch active profile to `target_id`, return (tab_b, raw_state)."""
    tab_b = ctx.new_page()
    tab_b.set_default_timeout(25000)
    attach_error_listeners(tab_b, errors)
    tab_b.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    tab_b.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    sel = f'[data-profil-id="{target_id}"]'
    tab_b.wait_for_selector(f"{sel}, #otvor-profily")
    if not tab_b.locator(sel).is_visible():
        tab_b.locator("#otvor-profily").click()
        tab_b.wait_for_selector(sel)
    with tab_b.expect_navigation(wait_until="domcontentloaded"):
        tab_b.locator(sel).click()
    tab_b.wait_for_function(READY)
    raw = tab_b.evaluate(f"() => localStorage.getItem({KEY!r})")
    return tab_b, raw


def check_langs_in_place(page, langs: Iterable[str], on_lang: Callable[[str], None]):
    """Switch `nastavenia.jazykRozhrania` + `nastavenia.jazyk` + reload inside ONE browser context."""
    for code in langs:
        page.evaluate(
            """([k, c]) => {
              const st = JSON.parse(localStorage.getItem(k));
              const mapped = typeof nastavenieJazyka === 'function'
                ? nastavenieJazyka(c)
                : { jazyk: c === 'sk' ? 'sk' : 'en', jazykRozhrania: c, zvolenyJazyk: true };
              st.nastavenia.jazyk = mapped.jazyk;
              st.nastavenia.jazykRozhrania = mapped.jazykRozhrania;
              st.nastavenia.zvolenyJazyk = true;
              localStorage.setItem(k, JSON.stringify(st));
            }""",
            [KEY, code],
        )
        page.reload(wait_until="domcontentloaded")
        page.wait_for_function(READY)
        on_lang(code)


def _font_for(size: int):
    for candidate in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def save_grid_preview(
    tiles: Sequence[tuple[str, Image.Image]],
    out_path: str | Path,
    title: str = "Náhľad (emulovaný prehliadač)",
    cols: int = 2,
    cell_size: tuple[int, int] = (440, 460),
):
    """Compose (label, PIL.Image) tiles into a compact labeled PNG grid."""
    if not tiles:
        return None
    cw, ch = cell_size
    pad, head = 12, 42
    rows = (len(tiles) + cols - 1) // cols
    canvas = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 11), title, fill=(23, 60, 57), font=_font_for(15))
    fl = _font_for(13)
    for i, (label, img) in enumerate(tiles):
        col, row = i % cols, i // cols
        x = pad + col * (cw + pad)
        y = head + pad + row * (ch + pad)
        draw.rectangle([x, y, x + cw, y + ch], fill=(255, 250, 240), outline=(46, 111, 104), width=2)
        draw.text((x + 8, y + 6), label, fill=(23, 60, 57), font=fl)
        cp = img.convert("RGB").copy()
        cp.thumbnail((cw - 12, ch - 34), Image.Resampling.LANCZOS)
        canvas.paste(cp, (x + (cw - cp.width) // 2, y + 28 + (ch - 34 - cp.height) // 2))
    target = Path(out_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(target, format="PNG", optimize=True)
    return target


def read_sw_cache_pair(root: Path = ROOT) -> tuple[str, str]:
    """Read current CACHE_NAME from sw.js and derive previous v(N-1) name."""
    sw_txt = (root / "sw.js").read_text(encoding="utf-8")
    m = re.search(r'const\s+CACHE_NAME\s*=\s*["\']([^"\']+)["\']', sw_txt)
    if not m:
        raise RuntimeError("sw.js missing const CACHE_NAME")
    cur = m.group(1)
    vm = re.match(r"^(.*-v)(\d+)$", cur)
    if not vm:
        raise RuntimeError(f"Unexpected CACHE_NAME format: {cur}")
    prev_num = int(vm.group(2)) - 1
    return cur, f"{vm.group(1)}{prev_num}"
