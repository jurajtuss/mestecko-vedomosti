"""End-to-end Playwright test for progressive residential district upgrades (L1 -> L5).

Usage:
  python3 tests/stvrti-vylepsenie.py chromium [--preview /path/to/out.png]
  python3 tests/stvrti-vylepsenie.py webkit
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
READY = "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')"
ALL_HOUSES = ["06"] + [f"{i:02d}" for i in range(1, 31) if i != 6]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(
    *,
    lang: str = "sk",
    domy: int = 33,
    tovarne: int = 3,
    district: dict | None = None,
    district_work: dict | None = None,
    partial_domy: int = 0,
    mince: int = 5000,
    home_level: int = 1,
    grade: int = 4,
):
    base_lang = "sk" if lang == "sk" else "en"
    vystavba = {
        "steps": {"domy": domy, "auto": 0, "draha": 0, "tovarne": tovarne, "stadion": 0},
        "partial": {"domy": partial_domy, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
        "district": dict(district or {}),
        "levels": {},
        "land": [],
        "carUp": 0,
        "permitsUsed": 0,
        "vouchersUsed": 0,
        "grade": "lower",
        "tasks": {"math": 100, "factory": 100, "chemistry": 0, "repeats": 0, "fixes": 0, "streak": 0, "runs": 0, "badges": []},
        "subjects": {},
    }
    if district_work:
        vystavba["districtWork"] = district_work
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
            "dom06": {"level": home_level, "pets": [], "activated": False, "firstPet": False, "bought": {}, "paint": {}},
            "urovenDomu": home_level,
            "ozdoby": {},
            "spolocnyBonus": {"pocet": 0, "migrovane": True},
            "mix": {"order": 0, "cycle": [], "last": None, "repairs": [], "feedback": None},
            "vystavba": vystavba,
        },
    }


def open_seeded(browser, base: str, save_obj: dict, errors: list[str], viewport=(390, 844), dpr=1, is_mobile=True):
    ctx = browser.new_context(
        viewport={"width": viewport[0], "height": viewport[1]},
        device_scale_factor=dpr,
        is_mobile=is_mobile,
        has_touch=is_mobile,
        service_workers="block",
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
    p.wait_for_selector('#mesto-dialog [data-town-catalogue-content="buildings"] [data-town-catalogue-item="sever"]', timeout=10000)


def prime_partial_for_step(p):
    p.evaluate("""() => {
      const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
      const rec = s.priebeh.matematika || { uroven: 1, odmietnutePostupy: 0 };
      const r = pravidlaOdmenMatematiky(rec);
      s.priebeh.vystavba.partial.domy = r.prahKroku - 1;
      s.priebeh.spolocnyBonus = { pocet: 0, migrovane: true };
      s.priebeh.denneOdmeny = { datum: miestnyDatum(), mince: 0, kroky: 0 };
      localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s));
    }""")


def answer_active_question(p):
    p.wait_for_selector(
        "#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera",
        timeout=15000,
    )
    ok = p.evaluate("""() => {
      const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
      const a = MestoMix.active(s);
      if (!a) return false;
      const q = MestoMix.question(s, a);
      if (!q) return false;
      if (q.kind === 'chyba') {
        const t = [...document.querySelectorAll('#otazkovy-dialog .tap-slovo')]
          .find(b => MestoTypyOtazok.strip(b.textContent) === q.answers[0]);
        if (!t) return false;
        t.click();
        return true;
      }
      if (q.kind === 'poskladaj') {
        for (const tok of q.answers[0].split(' ')) {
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
        let pos = 0;
        for (let i = 0; i < q.tokens.length - 1; i++) {
          pos += q.tokens[i].length;
          if (ans[pos] === '-') { gaps[i]?.click(); pos++; }
        }
        const c = document.querySelector('#otazkovy-dialog .volba-potvrdit');
        if (c && !c.disabled) { c.click(); return true; }
        return false;
      }
      const btns = [...document.querySelectorAll('#otazkovy-dialog .volba-tlacidlo')];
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
    }""")
    assert ok, "Failed to answer active question cleanly"
    p.wait_for_selector("#vysledok", timeout=10000)


def make_preview(browser, base: str, out_path: Path, errors: list[str]):
    from PIL import Image, ImageDraw, ImageFont

    tmp_dir = out_path.parent / "_tmp_stvrti_preview"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    p1_path = tmp_dir / "panel_shop.png"
    p2_path = tmp_dir / "panel_map.png"
    p3_path = tmp_dir / "panel_q.png"

    # 1. Shop showing Sever in-progress (3/9 + button), Juhozapad ready (L2 -> L3), Juhovychod final (L5)
    sv_shop = make_save(
        domy=36,
        tovarne=6,
        district={"sever": 1, "juhozapad": 2, "juhovychod": 5},
        district_work={"sever": {"target": 2, "done": 3}},
        mince=4200,
    )
    ctx, p = open_seeded(browser, base, sv_shop, errors, viewport=(390, 844), dpr=2, is_mobile=True)
    open_shop_buildings(p)
    p.wait_for_timeout(450)
    p.screenshot(path=str(p1_path))
    ctx.close()

    # 2. Island zoomed on Sever (houses 01-03 L2, 04-10 L1, badge above 04, bottom strip card)
    sv_map = make_save(
        domy=36,
        tovarne=6,
        district={"sever": 1, "juhozapad": 1, "juhovychod": 1},
        district_work={"sever": {"target": 2, "done": 3}},
        partial_domy=4,
        mince=4200,
    )
    ctx, p = open_seeded(browser, base, sv_map, errors, viewport=(780, 620), dpr=2, is_mobile=False)
    p.evaluate("""() => {
      aktivnyOstrov.focusSite('04');
      aktivnyOstrov.changeZoom(2.15);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(1080 - g.x, 540 - g.y);
      aktivnyOstrov.paint();
    }""")
    p.wait_for_timeout(550)
    p.screenshot(path=str(p2_path))

    # 3. Open question panel on house 04 (L1 -> L2)
    p.set_viewport_size({"width": 390, "height": 844})
    p.locator('[data-ciel="04"]').click()
    p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
    p.wait_for_selector(
        "#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera",
        timeout=15000,
    )
    p.wait_for_timeout(400)
    p.screenshot(path=str(p3_path))
    ctx.close()

    im1 = Image.open(p1_path).convert("RGB")
    im2 = Image.open(p2_path).convert("RGB")
    im3 = Image.open(p3_path).convert("RGB")

    pad = 24
    head_h = 64
    card_h = 680
    def fit_h(im, target_h):
        w = int(im.width * target_h / im.height)
        return im.resize((w, target_h), Image.Resampling.LANCZOS)

    c1, c2, c3 = fit_h(im1, card_h), fit_h(im2, card_h), fit_h(im3, card_h)
    total_w = pad * 4 + c1.width + c2.width + c3.width
    total_h = head_h + card_h + pad * 2 + 34
    canvas = Image.new("RGB", (total_w, total_h), (244, 236, 218))
    dr = ImageDraw.Draw(canvas)
    try:
        font_t = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
        font_s = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
    except OSError:
        font_t = font_s = ImageFont.load_default()

    dr.text((pad, 20), "Postupné vylepšovanie štvrtí (L1 → L2 → L3 → L4 → L5)", fill=(23, 73, 62), font=font_t)
    x = pad
    for im, label in (
        (c1, "1. Obchod: Sever 3/9 · JZ L2→L3 · JV L5"),
        (c2, "2. Ostrov (Sever): 01–03 L2, 04–10 L1 + odznak a lišta"),
        (c3, "3. Otázka: Veža so zvonicou · L1 → L2"),
    ):
        dr.text((x, head_h), label, fill=(65, 52, 34), font=font_s)
        canvas.paste(im, (x, head_h + 26))
        dr.rectangle([x - 1, head_h + 25, x + im.width, head_h + 26 + im.height], outline=(180, 152, 108), width=2)
        x += im.width + pad

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path)
    for f in (p1_path, p2_path, p3_path):
        f.unlink(missing_ok=True)
    tmp_dir.rmdir()
    print(f"PREVIEW saved: {out_path} ({canvas.width}x{canvas.height})", flush=True)


def run_suite(browser_name: str, preview_path: Path | None):
    errors: list[str] = []
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}"
        with sync_playwright() as pw:
            browser = getattr(pw, browser_name).launch()
            try:
                # Scenario A: Fresh L1 -> L2 purchase & progressive step 01 -> 02
                sv_a = make_save(domy=33, tovarne=3, district={}, mince=2000)
                ctx, p = open_seeded(browser, base, sv_a, errors)
                open_shop_buildings(p)
                sever_row = p.locator('[data-town-catalogue-item="sever"]')
                assert "L1 → L2" in sever_row.inner_text()
                sever_row.locator('[data-catalogue-purchase="sever:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="sever:continue"]', timeout=10000)
                txt_after_buy = sever_row.inner_text()
                assert "0/9" in txt_after_buy and "Vylepšovať domy" in txt_after_buy, txt_after_buy
                levels_after_buy = p.evaluate("MestoStavba.view(JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh).urovneObjektov")
                assert levels_after_buy["01"] == 1 and levels_after_buy["10"] == 1, levels_after_buy
                assert p.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince") == 1500
                prime_partial_for_step(p)
                sever_row.locator('[data-catalogue-purchase="sever:continue"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                assert "L1 → L2" in p.inner_text("#otazka-nazov"), p.inner_text("#otazka-nazov")
                answer_active_question(p)
                state_after_1 = p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  return {
                    lv: MestoStavba.view(s.priebeh).urovneObjektov,
                    work: s.priebeh.vystavba.districtWork,
                    strip: document.querySelector('[data-ciel="02"]')?.innerText || '',
                    valid: platnyHernyStav(s),
                    feedback: document.getElementById('vysledok')?.innerText || '',
                  };
                }""")
                assert state_after_1["valid"]
                assert state_after_1["lv"]["01"] == 2 and state_after_1["lv"]["02"] == 1, state_after_1
                assert state_after_1["work"] == {"sever": {"target": 2, "done": 1}}, state_after_1
                assert "L1 → L2" in state_after_1["strip"], state_after_1["strip"]
                assert "1/9" in state_after_1["feedback"], state_after_1["feedback"]
                ctx.close()
                print(f"  [{browser_name}] Scenario A PASS: L1 -> L2 purchase, 0/9 -> 1/9, 01=L2 & 02=L1", flush=True)

                # Scenario B: Juraj's live L2 save -> L2 -> L3
                sv_b = make_save(domy=33, tovarne=6, district={"sever": 2, "juhozapad": 2, "juhovychod": 2}, mince=3000)
                ctx, p = open_seeded(browser, base, sv_b, errors)
                open_shop_buildings(p)
                sever_b = p.locator('[data-town-catalogue-item="sever"]')
                assert "L2 → L3" in sever_b.inner_text()
                sever_b.locator('[data-catalogue-purchase="sever:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="sever:continue"]', timeout=10000)
                prime_partial_for_step(p)
                sever_b.locator('[data-catalogue-purchase="sever:continue"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                assert "L2 → L3" in p.inner_text("#otazka-nazov"), p.inner_text("#otazka-nazov")
                answer_active_question(p)
                lv_b = p.evaluate("MestoStavba.view(JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh).urovneObjektov")
                assert lv_b["01"] == 3 and lv_b["02"] == 2 and lv_b["10"] == 2, lv_b
                ctx.close()
                print(f"  [{browser_name}] Scenario B PASS: Live L2 save -> L2->L3, 01=L3 & 02..10=L2", flush=True)

                # Scenario C: Final step 8/9 -> 9/9 of L5, pauses auto-advance, L5 has no buy buttons
                sv_c = make_save(
                    domy=68,
                    tovarne=12,
                    district={"sever": 4, "juhozapad": 1, "juhovychod": 1},
                    district_work={"sever": {"target": 5, "done": 8}},
                    mince=5000,
                )
                ctx, p = open_seeded(browser, base, sv_c, errors)
                prime_partial_for_step(p)
                p.locator('[data-ciel="10"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                assert "L4 → L5" in p.inner_text("#otazka-nazov"), p.inner_text("#otazka-nazov")
                answer_active_question(p)
                c_check = p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  return {
                    sev: s.priebeh.vystavba.district.sever,
                    dw: s.priebeh.vystavba.districtWork || null,
                    fb: document.getElementById('vysledok')?.innerText || '',
                    btn: document.querySelector('#skolska-uloha .hlavne')?.innerText || '',
                  };
                }""")
                assert c_check["sev"] == 5 and c_check["dw"] is None, c_check
                assert "Hotovo!" in c_check["fb"] and "Sever" in c_check["fb"] and "L5" in c_check["fb"], c_check
                assert "Späť do mesta" in c_check["btn"], c_check
                p.wait_for_timeout(1500)
                assert p.locator("#otazkovy-dialog[open]").count() == 1, "Completion screen must pause auto-advance"
                p.locator("#skolska-uloha .hlavne").click()
                p.wait_for_selector("#otazkovy-dialog[open]", state="detached", timeout=10000)
                open_shop_buildings(p)
                sev_c = p.locator('[data-town-catalogue-item="sever"]')
                assert sev_c.locator("button").count() == 0, f"L5 must have no buttons: {sev_c.inner_text()}"
                assert "L5" in sev_c.inner_text()
                ctx.close()
                print(f"  [{browser_name}] Scenario C PASS: 8/9 -> 9/9 finishes Sever L5, pauses, 0 buy buttons", flush=True)

                # Scenario D: 7 languages + mobile 390x844 & 568x320 overflow check
                expected_go = {
                    "sk": "Vylepšovať domy",
                    "en": "Upgrade houses",
                    "de": "Häuser ausbauen",
                    "ru": "Улучшать дома",
                    "zh-Hans": "升级房屋",
                    "ja": "家を改良する",
                    "hi": "घर सुधारो",
                }
                for lang, go_label in expected_go.items():
                    sv_l = make_save(
                        lang=lang,
                        domy=36,
                        tovarne=6,
                        district={"sever": 1, "juhozapad": 2, "juhovychod": 5},
                        district_work={"sever": {"target": 2, "done": 3}},
                        mince=4000,
                    )
                    ctx, p = open_seeded(browser, base, sv_l, errors, viewport=(390, 844), is_mobile=True)
                    strip_txt = p.inner_text('[data-ciel="04"]')
                    assert "L1 → L2" in strip_txt, (lang, strip_txt)
                    open_shop_buildings(p)
                    btn_txt = p.inner_text('[data-catalogue-purchase="sever:continue"]')
                    assert go_label in btn_txt, (lang, btn_txt)
                    overflow = p.evaluate("() => { const d = document.getElementById('mesto-dialog'); return d.scrollWidth > d.clientWidth + 1; }")
                    assert not overflow, f"Horizontal overflow on 390x844 for {lang}"
                    p.set_viewport_size({"width": 568, "height": 320})
                    p.wait_for_timeout(150)
                    overflow_ls = p.evaluate("() => { const d = document.getElementById('mesto-dialog'); return d.scrollWidth > d.clientWidth + 1; }")
                    assert not overflow_ls, f"Horizontal overflow on 568x320 for {lang}"
                    ctx.close()
                print(f"  [{browser_name}] Scenario D PASS: 7 languages localized, 0 overflow on 390x844 & 568x320", flush=True)

                if preview_path and browser_name == "chromium":
                    make_preview(browser, base, preview_path, errors)
            finally:
                browser.close()

    assert not errors, f"JS/HTTP errors detected: {errors}"
    print(f"PASS tests/stvrti-vylepsenie.py [{browser_name}]: errors=0")


if __name__ == "__main__":
    args = sys.argv[1:]
    b_name = "chromium"
    p_path = None
    i = 0
    while i < len(args):
        if args[i] == "--preview" and i + 1 < len(args):
            p_path = Path(args[i + 1])
            i += 2
        else:
            b_name = args[i]
            i += 1
    run_suite(b_name, p_path)
