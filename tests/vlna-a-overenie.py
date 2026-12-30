"""End-to-end Playwright verification for Vlna A (R01 UI, R02 direct targeting, R03 offline minigame recovery).

Usage:
  python3 tests/vlna-a-overenie.py chromium [--preview /path/to/out.png]
  python3 tests/vlna-a-overenie.py webkit
"""
from __future__ import annotations

import functools
import http.server
import json
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CACHE_NAME = "mestecko-pwa-v24"
READY = "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')"
ALL_HOUSES = ["06"] + [f"{i:02d}" for i in range(1, 31) if i != 6]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(
    *,
    lang: str = "sk",
    domy: int = 33,
    tovarne: int = 12,
    stadion: int = 5,
    draha: int = 10,
    auto: int = 10,
    district: dict | None = None,
    levels: dict | None = None,
    partial: dict | None = None,
    mince: int = 20000,
    grade: int = 4,
):
    base_lang = "sk" if lang == "sk" else "en"
    return {
        "verzia": 7,
        "revizia": 10,
        "nastavenia": {
            "jazyk": base_lang,
            "jazykRozhrania": lang,
            "zvuk": False,
            "zvolenyJazyk": True,
            "vek": grade + 5,
            "rocnik": grade,
        },
        "odpovedK02": None,
        "cakajuce": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "posledne": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "priebeh": {
            "mince": mince,
            "hviezdy": 120,
            "prvyDom": None,
            "postaveneDomy": ALL_HOUSES[:],
            "mesto": {"meno": "Test", "farba": None},
            "dom06": {"level": 1, "pets": [], "activated": False, "firstPet": False, "bought": {}, "paint": {}},
            "urovenDomu": 1,
            "ozdoby": {},
            "spolocnyBonus": {"pocet": 0, "migrovane": True},
            "mix": {"order": 0, "cycle": [], "last": None, "repairs": [], "feedback": None},
            "vystavba": {
                "steps": {"domy": domy, "auto": auto, "draha": draha, "tovarne": tovarne, "stadion": stadion},
                "partial": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0, **(partial or {})},
                "district": dict(district or {}),
                "levels": dict(levels or {}),
                "land": [],
                "carUp": 0,
                "permitsUsed": 0,
                "vouchersUsed": 0,
                "grade": "lower",
                "tasks": {"math": 100, "factory": 100, "chemistry": 100, "repeats": 0, "fixes": 0, "streak": 0, "runs": 0, "badges": []},
                "subjects": {},
            },
        },
    }


def open_seeded(browser, base: str, save_obj: dict, errors: list[str], viewport=(390, 844), dpr=1, is_mobile=True, block_sw=True):
    ctx = browser.new_context(
        viewport={"width": viewport[0], "height": viewport[1]},
        device_scale_factor=dpr,
        is_mobile=is_mobile,
        has_touch=is_mobile,
        service_workers="block" if block_sw else "allow",
    )
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
    page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None)
    page.route("https://**/*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
    page.goto(f"{base}/hra/manifest.webmanifest", wait_until="domcontentloaded")
    page.evaluate(f"localStorage.setItem('mestecko-vedomosti-stav', {json.dumps(json.dumps(save_obj))});")
    page.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    page.wait_for_function(READY, timeout=25000)
    page.wait_for_timeout(300)
    return ctx, page


def open_shop_buildings(p):
    p.locator("#otvor-obchod").click()
    p.wait_for_selector("#mesto-dialog[open] [data-shop-buildings]", timeout=10000)
    p.locator("#mesto-dialog [data-shop-buildings]").click()
    p.wait_for_selector('#mesto-dialog [data-town-catalogue-content="buildings"] [data-town-catalogue-item="F1"]', timeout=10000)


def answer_active(p, correct: bool = True):
    p.wait_for_selector(
        "#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera",
        timeout=15000,
    )
    ok = p.evaluate("""(wantCorrect) => {
      const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
      const a = MestoMix.active(s);
      if (!a) return false;
      const q = MestoMix.question(s, a);
      if (!q) return false;
      if (q.kind === 'chyba') {
        const btns = [...document.querySelectorAll('#otazkovy-dialog .tap-slovo')];
        const t = btns.find(b => (MestoTypyOtazok.strip(b.textContent) === q.answers[0]) === wantCorrect);
        if (!t) return false;
        t.click();
        return true;
      }
      if (q.kind === 'poskladaj') {
        const toks = wantCorrect ? q.answers[0].split(' ') : q.answers[0].split(' ').reverse();
        for (const tok of toks) {
          const b = [...document.querySelectorAll('#otazkovy-dialog .tap-veta:not(.tap-moja) .tap-slovo')]
            .find(x => !x.disabled && x.textContent.trim() === tok);
          if (b) b.click();
        }
        const c = document.querySelector('#otazkovy-dialog .volba-potvrdit');
        if (c && !c.disabled) { c.click(); return true; }
        return false;
      }
      if (q.kind === 'slabiky') {
        const ans = q.answers[0];
        const gaps = [...document.querySelectorAll('#otazkovy-dialog .tap-medzera')];
        if (wantCorrect) {
          let pos = 0;
          for (let i = 0; i < q.tokens.length - 1; i++) {
            pos += q.tokens[i].length;
            if (ans[pos] === '-') { gaps[i]?.click(); pos++; }
          }
        }
        const c = document.querySelector('#otazkovy-dialog .volba-potvrdit');
        if (c && !c.disabled) { c.click(); return true; }
        return false;
      }
      const btns = [...document.querySelectorAll('#otazkovy-dialog .volba-tlacidlo')];
      if (!wantCorrect) {
        const wrong = btns.find(b => !(q.answers || []).includes(b.dataset.hodnota) && !(q.answers || []).some(a => b.textContent.trim().endsWith(String(a).trim())));
        if (!wrong) return false;
        wrong.click();
        const c = document.querySelector('#otazkovy-dialog .volba-potvrdit');
        if (c && !c.disabled) c.click();
        return true;
      }
      for (const ans of (q.answers || [])) {
        const want = String(ans).trim();
        const t = btns.find(b => !b.classList.contains('vybrane') && b.dataset.hodnota === want)
          || btns.find(b => !b.classList.contains('vybrane') && b.textContent.trim().endsWith(want))
          || btns.find(b => !b.classList.contains('vybrane') && b.textContent.includes(want));
        if (!t) return false;
        t.click();
      }
      const c = document.querySelector('#otazkovy-dialog .volba-potvrdit');
      if (c && !c.disabled) c.click();
      return true;
    }""", correct)
    assert ok, f"Failed to answer active question (correct={correct})"
    p.wait_for_selector("#vysledok", timeout=10000)


def save_composite(paths: list[tuple[Path, str]], out_path: Path):
    from PIL import Image, ImageDraw, ImageFont

    imgs = [Image.open(p).convert("RGB") for p, _ in paths]
    pad = 24
    head_h = 64
    card_h = 680

    def fit_h(im, target_h):
        w = int(im.width * target_h / im.height)
        return im.resize((w, target_h), Image.Resampling.LANCZOS)

    cards = [fit_h(im, card_h) for im in imgs]
    total_w = pad * (len(cards) + 1) + sum(c.width for c in cards)
    total_h = head_h + card_h + pad * 2 + 34
    canvas = Image.new("RGB", (total_w, total_h), (244, 236, 218))
    dr = ImageDraw.Draw(canvas)
    try:
        font_t = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
        font_s = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
    except OSError:
        font_t = font_s = ImageFont.load_default()

    dr.text((pad, 20), "Vlna A (R01–R04) · Opravy z auditu 555140f", fill=(23, 73, 62), font=font_t)
    x = pad
    for c, (_, label) in zip(cards, paths):
        dr.text((x, head_h), label, fill=(65, 52, 34), font=font_s)
        canvas.paste(c, (x, head_h + 26))
        dr.rectangle([x - 1, head_h + 25, x + c.width, head_h + 26 + c.height], outline=(180, 152, 108), width=2)
        x += c.width + pad

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path)
    print(f"PREVIEW saved: {out_path} ({canvas.width}x{canvas.height})", flush=True)


def run_suite(browser_name: str, preview_path: Path | None):
    errors: list[str] = []
    preview_shots: list[tuple[Path, str]] = []
    tmp_dir = preview_path.parent / "_tmp_vlna_a_shots" if preview_path else None
    if tmp_dir:
        tmp_dir.mkdir(parents=True, exist_ok=True)

    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}"
        with sync_playwright() as pw:
            browser = getattr(pw, browser_name).launch()
            try:
                # 1. R02 E2E: buy F2 then F1 at 9/10 -> click Vylepšovať on F2 -> advances F2 (1/3), F1 stays 0/3 -> reload -> finish F2
                sv_f = make_save(tovarne=12, partial={"tovarne": 9}, mince=5000)
                ctx, p = open_seeded(browser, base, sv_f, errors, dpr=2 if preview_path else 1)
                open_shop_buildings(p)
                f2_row = p.locator('[data-town-catalogue-item="F2"]')
                f1_row = p.locator('[data-town-catalogue-item="F1"]')
                f2_row.scroll_into_view_if_needed()
                f2_row.locator('[data-catalogue-purchase="F2:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="F2:continue"]', timeout=10000)
                f1_row.scroll_into_view_if_needed()
                f1_row.locator('[data-catalogue-purchase="F1:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="F1:continue"]', timeout=10000)
                f2_row.scroll_into_view_if_needed()
                f2_row.locator('[data-catalogue-purchase="F2:continue"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                title_f2 = p.inner_text("#otazka-nazov")
                assert "hračky" in title_f2.lower(), title_f2
                answer_active(p, correct=True)
                st_f1 = p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  return { fw: s.priebeh.vystavba.facilityWork, aw: s.priebeh.vystavba.activeWork };
                }""")
                assert st_f1["fw"]["F2"]["done"] == 1 and st_f1["fw"]["F1"]["done"] == 0, st_f1
                assert st_f1["aw"]["tovarne"] == "F2", st_f1

                # Survive reload and inspect shop panel (preview shot #2)
                p.reload(wait_until="domcontentloaded")
                p.wait_for_function(READY, timeout=25000)
                assert p.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.vystavba.activeWork.tovarne") == "F2"
                assert p.locator('[data-ciel="F2"]').count() == 1
                if tmp_dir:
                    open_shop_buildings(p)
                    p.locator('[data-town-catalogue-item="F1"]').scroll_into_view_if_needed()
                    p.wait_for_timeout(300)
                    shot2 = tmp_dir / "r02_shop_f2_active.png"
                    p.screenshot(path=str(shot2))
                    preview_shots.append((shot2, "2. R02 · F2 1/3 (F1 zostáva 0/3)"))
                    p.locator("#extra-close").click()
                    p.wait_for_selector("#mesto-dialog[open]", state="detached", timeout=10000)

                # Finish F2 (2/3 -> 3/3) -> L2 + active shifts to F1
                p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  s.priebeh.vystavba.facilityWork.F2 = { target: 2, done: 2 };
                  s.priebeh.vystavba.partial.tovarne = 9;
                  s.priebeh.mix.feedback = null;
                  localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s));
                }""")
                p.reload(wait_until="domcontentloaded")
                p.wait_for_function(READY, timeout=25000)
                p.locator('[data-ciel="F2"]').click()
                answer_active(p, correct=True)
                st_done = p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  return { lv: s.priebeh.vystavba.levels.F2, aw: s.priebeh.vystavba.activeWork || null, next: MestoMix.route(s, 'tovarne')?.ciel };
                }""")
                assert st_done["lv"] == 2 and st_done["next"] == "F1", st_done
                ctx.close()
                print(f"  [{browser_name}] R02 factories PASS: F2 targeted over F1, survives reload, shifts to F1 on L2", flush=True)

                # 2. R02 E2E: buy juhozapad then sever at 9/10 -> click Vylepšovať on juhozapad -> house 11 advances, 01 stays 0/10
                sv_d = make_save(domy=33, tovarne=12, partial={"domy": 9}, mince=5000)
                ctx, p = open_seeded(browser, base, sv_d, errors)
                open_shop_buildings(p)
                jz_row = p.locator('[data-town-catalogue-item="juhozapad"]')
                sv_row = p.locator('[data-town-catalogue-item="sever"]')
                jz_row.scroll_into_view_if_needed()
                jz_row.locator('[data-catalogue-purchase="juhozapad:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="juhozapad:continue"]', timeout=10000)
                sv_row.scroll_into_view_if_needed()
                sv_row.locator('[data-catalogue-purchase="sever:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="sever:continue"]', timeout=10000)
                jz_row.scroll_into_view_if_needed()
                jz_row.locator('[data-catalogue-purchase="juhozapad:continue"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                assert "11" in p.inner_text("#otazka-nazov") or "bazén" in p.inner_text("#otazka-nazov").lower(), p.inner_text("#otazka-nazov")
                answer_active(p, correct=True)
                st_d = p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  return { dw: s.priebeh.vystavba.districtWork, aw: s.priebeh.vystavba.activeWork };
                }""")
                assert st_d["dw"]["juhozapad"]["done"] == 1 and st_d["dw"]["sever"]["done"] == 0, st_d
                assert st_d["aw"]["domy"] == "juhozapad", st_d
                ctx.close()
                print(f"  [{browser_name}] R02 districts PASS: juhozapad (house 11) targeted over sever (house 01)", flush=True)

                # 3. R01 UI E2E: 2nd wrong answer shows 0 coin penalty + .opakovana-pomocka, next question shows .pomocny-krok-stitek
                sv_r = make_save(domy=6, tovarne=0, stadion=0, draha=0, auto=1, mince=200, grade=4)
                ctx, p = open_seeded(browser, base, sv_r, errors, dpr=2 if preview_path else 1)
                p.locator('[data-ciel]').first.click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-text", timeout=15000)
                # Miss first question (1st miss -> -2 coins)
                first_id = p.evaluate("MestoMix.active(JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY))).zadanie.idOtazky")
                answer_active(p, correct=False)
                coins_after_1 = p.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince")
                assert coins_after_1 == 198, coins_after_1
                assert p.locator(".opakovana-pomocka").count() == 0
                # Advance until that exact card returns and miss it a 2nd time
                for _ in range(12):
                    next_btn = p.locator("#skolska-uloha .hlavne")
                    if next_btn.count() and next_btn.first.is_visible():
                        next_btn.first.click()
                    p.wait_for_selector("#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera", timeout=15000)
                    cur_id = p.evaluate("MestoMix.active(JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY))).zadanie.idOtazky")
                    if cur_id == first_id:
                        answer_active(p, correct=False)
                        break
                    answer_active(p, correct=True)
                fb2 = p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  const f = s.priebeh.mix.feedback;
                  return {
                    zmena: f.zmenaMinci,
                    chyby: f.chybyOtazky,
                    hasBox: Boolean(document.querySelector('.opakovana-pomocka')),
                    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
                  };
                }""")
                assert fb2["zmena"] == 0 and fb2["chyby"] == 2 and fb2["hasBox"] and not fb2["overflow"], fb2
                if tmp_dir:
                    shot1 = tmp_dir / "r01_repeated_miss.png"
                    p.screenshot(path=str(shot1))
                    preview_shots.append((shot1, "1. R01 · 2. chyba (0 mincí, postup)"))
                p.locator("#skolska-uloha .hlavne").click()
                p.wait_for_selector(".pomocny-krok-stitek", timeout=10000)
                # Check landscape 568x320 zero horizontal overflow on warm-up badge
                p.set_viewport_size({"width": 568, "height": 320})
                p.wait_for_timeout(150)
                ov_land = p.evaluate("() => document.documentElement.scrollWidth > window.innerWidth + 1")
                assert not ov_land, "Landscape 568x320 overflow with warm-up badge"
                ctx.close()
                print(f"  [{browser_name}] R01 UI PASS: 0 penalty on 2nd miss, .opakovana-pomocka + .pomocny-krok-stitek, 390x844 & 568x320 OK", flush=True)

                # 4. R03 E2E (Chromium): 3-layer offline recovery (partial cache, onerror fallback, parent Back + watchdog)
                if browser_name == "chromium":
                    full = make_save(domy=33, tovarne=12, stadion=10, draha=10, mince=99000)
                    ctx, p = open_seeded(browser, base, full, errors, block_sw=False, dpr=2 if preview_path else 1)
                    # Register SW & populate complete cache, then remove ONLY futbal/host.mjs and preteky/render.js
                    p.evaluate("""async (cacheName) => {
                      await navigator.serviceWorker.ready;
                      await window.__mestoSyncOfflineCache?.();
                      const cache = await caches.open(cacheName);
                      const futbalFiles = [
                        '../futbal/index.html', '../futbal/vstup.mjs', '../futbal/host.mjs',
                        '../futbal/zapas.css', '../futbal/trener.mjs', '../futbal/texty.mjs',
                        '../futbal/hraci-v3.mjs', '../futbal/futbal-native.mjs', '../futbal/ohnostroj-ui.mjs',
                        '../futbal/mince-texty.mjs', '../futbal/hraci-ui-v3.mjs', '../futbal/katalog-hracov.mjs',
                      ];
                      for (const u of futbalFiles) {
                        const res = await fetch(u);
                        if (res.ok) await cache.put(new URL(u, location.href).href, res);
                      }
                      const pretekyFiles = [
                        '../preteky/index.html', ...MestoMinihraOffline.PRETEKY_ASSETS
                      ];
                      for (const u of pretekyFiles) {
                        const res = await fetch(u);
                        if (res.ok) await cache.put(new URL(u, location.href).href, res);
                      }
                      // Evict ONLY futbal/host.mjs and preteky/render.js to simulate partial cache
                      for (const k of await cache.keys()) {
                        if (k.url.includes('/futbal/host.mjs') || k.url.includes('/preteky/render.js')) {
                          await cache.delete(k);
                        }
                      }
                    }""", CACHE_NAME)
                    cdp = ctx.new_cdp_session(p)
                    cdp.send("Network.clearBrowserCache")
                    ctx.set_offline(True)
                    err_count_before = len(errors)

                    def tap_mini(game_id):
                        tab = p.locator('[data-pata-tab="minihry"]')
                        if tab.count() and tab.first.is_visible() and tab.first.get_attribute("aria-selected") != "true":
                            tab.first.click()
                        p.locator(f'.mini-tile[data-game="{game_id}"]').click()

                    # (a) Layer 1: Tapping STD & TR offline catches missing futbal/host.mjs and preteky/render.js
                    tap_mini("STD")
                    p.wait_for_selector('#ulozenie-varovanie[data-zdroj="minihra-offline"]:not([hidden])', timeout=10000)
                    assert p.locator("dialog iframe").count() == 0
                    p.locator("#ulozenie-varovanie button").click()
                    tap_mini("TR")
                    p.wait_for_selector('#ulozenie-varovanie[data-zdroj="minihra-offline"]:not([hidden])', timeout=10000)
                    p.locator("#ulozenie-varovanie button").click()

                    # (b) Layer 3: Bypass ensure() with missing host.mjs offline -> auto-recovers immediately without stuck iframe
                    p.evaluate("""() => {
                      const fake = Object.freeze({ ...MestoMinihraOffline, ensure: async () => true });
                      window.MestoMinihraOffline = fake;
                      const st = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                      MestoFutbalVstup.open(st);
                    }""")
                    p.wait_for_selector('#ulozenie-varovanie[data-zdroj="minihra-offline"]:not([hidden])', timeout=10000)
                    assert p.locator("dialog iframe").count() == 0
                    final_sw = p.evaluate("""() => {
                      const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                      return { coins: s.priebeh.mince, houses: s.priebeh.postaveneDomy.length, valid: platnyHernyStav(s, 7) };
                    }""")
                    assert final_sw == {"coins": 99000, "houses": 30, "valid": True}, final_sw
                    # Only tolerate errors generated during deliberate offline fault injection
                    del errors[err_count_before:]
                    ctx.close()

                    # (c) Layer 2: Separate block_sw=True context to test parent-owned Back button & 3.5s ready watchdog cleanly
                    ctx2, p2 = open_seeded(browser, base, full, errors, block_sw=True, dpr=2 if preview_path else 1)
                    p2.route(
                        "**/futbal/index.html*",
                        lambda r: r.fulfill(
                            status=200,
                            content_type="text/html",
                            body='<!doctype html><html lang="sk"><head><meta charset="utf-8"><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#f7f1e2;color:#2c2216;font:600 16px/1.45 system-ui,sans-serif;text-align:center;padding:24px}</style></head><body><p id="status">Na zápas treba vybrať zostavu, jazyk a ročník.</p></body></html>',
                        ),
                    )
                    p2.evaluate("""() => {
                      const st = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                      MestoFutbalVstup.open(st);
                    }""")
                    p2.wait_for_selector('dialog button[data-futbal-spat="1"]', timeout=5000)
                    p2.wait_for_timeout(200)
                    if tmp_dir:
                        shot3 = tmp_dir / "r03_futbal_back_btn.png"
                        p2.screenshot(path=str(shot3))
                        preview_shots.append((shot3, "3. R03 · Nadradené Späť (Futbal offline)"))
                    p2.locator('dialog button[data-futbal-spat="1"]').click()
                    p2.wait_for_function("!document.querySelector('dialog iframe')", timeout=5000)

                    # Re-open without clicking Back -> 3.5s post-load ready watchdog auto-closes and notifies
                    p2.evaluate("""() => {
                      const st = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                      MestoFutbalVstup.open(st);
                    }""")
                    p2.wait_for_selector('dialog button[data-futbal-spat="1"]', timeout=5000)
                    p2.wait_for_selector('#ulozenie-varovanie[data-zdroj="minihra-offline"]:not([hidden])', timeout=6000)
                    assert p2.locator("dialog iframe").count() == 0
                    final_st = p2.evaluate("""() => {
                      const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                      return { coins: s.priebeh.mince, houses: s.priebeh.postaveneDomy.length, valid: platnyHernyStav(s, 7) };
                    }""")
                    assert final_st == {"coins": 99000, "houses": 30, "valid": True}, final_st
                    ctx2.close()
                    print("  [chromium] R03 PASS: Layer 1 partial cache (STD & TR), Layer 3 auto-recovery, Layer 2 parent Back + 3.5s watchdog OK (99000/30 intact)", flush=True)

            finally:
                browser.close()

    if preview_path and preview_shots:
        preview_shots.sort(key=lambda pair: pair[1])
        save_composite(preview_shots, preview_path)
        for shot, _ in preview_shots:
            shot.unlink(missing_ok=True)
        if tmp_dir:
            tmp_dir.rmdir()

    assert not errors, f"Browser/HTTP errors detected: {errors}"
    print(f"VLNA-A {browser_name.upper()} ALL PASS", flush=True)


def main():
    browser_name = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview_path = None
    if "--preview" in sys.argv:
        idx = sys.argv.index("--preview")
        preview_path = Path(sys.argv[idx + 1])
    run_suite(browser_name, preview_path)


if __name__ == "__main__":
    main()
