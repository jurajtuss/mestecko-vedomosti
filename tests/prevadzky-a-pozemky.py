"""End-to-end Playwright test for progressive factories (F1-F4), stadium (STD), and all 4 land plots.

Usage:
  python3 tests/prevadzky-a-pozemky.py chromium [--preview /path/to/out.png]
  python3 tests/prevadzky-a-pozemky.py webkit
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
    tovarne: int = 12,
    stadion: int = 5,
    draha: int = 10,
    auto: int = 10,
    levels: dict | None = None,
    facility_work: dict | None = None,
    land: list | None = None,
    mince: int = 20000,
    grade: int = 4,
):
    base_lang = "sk" if lang == "sk" else "en"
    vystavba = {
        "steps": {"domy": domy, "auto": auto, "draha": draha, "tovarne": tovarne, "stadion": stadion},
        "partial": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
        "district": {"sever": 2, "juhozapad": 2, "juhovychod": 2},
        "levels": dict(levels or {}),
        "land": list(land or []),
        "carUp": 0,
        "permitsUsed": 0,
        "vouchersUsed": 0,
        "grade": "lower",
        "tasks": {"math": 100, "factory": 100, "chemistry": 100, "repeats": 0, "fixes": 0, "streak": 0, "runs": 0, "badges": []},
        "subjects": {},
    }
    if facility_work:
        vystavba["facilityWork"] = facility_work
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


def open_shop_tab(p, tab: str = "buildings"):
    p.locator("#otvor-obchod").click()
    p.wait_for_selector("#mesto-dialog[open] [data-shop-buildings]", timeout=10000)
    p.locator("#mesto-dialog [data-shop-buildings]").click()
    if tab == "plots":
        p.wait_for_selector('#mesto-dialog [data-town-catalogue="plots"]', timeout=10000)
        p.locator('#mesto-dialog [data-town-catalogue="plots"]').click()
        p.wait_for_selector('#mesto-dialog [data-town-catalogue-content="plots"] [data-town-catalogue-item="breh"]', timeout=10000)
    else:
        p.wait_for_selector('#mesto-dialog [data-town-catalogue-content="buildings"] [data-town-catalogue-item="F1"]', timeout=10000)


def prime_partial(p, branch: str):
    p.evaluate("""(b) => {
      const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
      const r = pravidlaOdmenMatematiky({ uroven: 1, odmietnutePostupy: 0 });
      s.priebeh.vystavba.partial[b] = r.prahKroku - 1;
      s.priebeh.spolocnyBonus = { pocet: 0, migrovane: true };
      s.priebeh.denneOdmeny = { datum: miestnyDatum(), mince: 0, kroky: 0 };
      localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s));
    }""", branch)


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


def step_branch_via_next(p, branch: str, count: int):
    for i in range(count):
        if i > 0:
            next_btn = p.locator("#skolska-uloha .hlavne")
            if next_btn.count() and next_btn.is_visible():
                next_btn.click()
            p.wait_for_selector(
                "#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera",
                timeout=15000,
            )
            p.evaluate("""() => {
              const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
              const r = pravidlaOdmenMatematiky({ uroven: 1, odmietnutePostupy: 0 });
              s.priebeh.spolocnyBonus = { pocet: 0, migrovane: true };
              s.priebeh.denneOdmeny = { datum: miestnyDatum(), mince: 0, kroky: 0 };
              s.priebeh.vystavba.partial[%s] = r.prahKroku - 1;
              localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s));
            }""" % json.dumps(branch))
        answer_active_question(p)


def make_preview(browser, base: str, out_path: Path, errors: list[str]):
    from PIL import Image, ImageDraw, ImageFont

    tmp_dir = out_path.parent / "_tmp_prevadzky_preview"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    p1_path = tmp_dir / "panel_buildings.png"
    p2_path = tmp_dir / "panel_plots.png"
    p3_path = tmp_dir / "panel_island.png"

    sv = make_save(
        tovarne=16,
        stadion=10,
        draha=10,
        levels={"F2": 2},
        facility_work={
            "F1": {"target": 2, "done": 1},
            "STD": {"target": 2, "done": 2},
        },
        land=[
            {"id": "breh", "progress": 12, "paid": True},
            {"id": "pristav", "progress": 5, "paid": True},
            {"id": "okruh", "progress": 4, "paid": True},
        ],
        mince=9500,
    )

    # 1. Shop -> Stavby scrolled to F1/F2/STD
    ctx, p = open_seeded(browser, base, sv, errors, viewport=(390, 844), dpr=2, is_mobile=True)
    open_shop_tab(p, "buildings")
    p.locator('[data-town-catalogue-item="F1"]').scroll_into_view_if_needed()
    p.wait_for_timeout(400)
    p.screenshot(path=str(p1_path))
    ctx.close()

    # 2. Shop -> Pozemky
    ctx, p = open_seeded(browser, base, sv, errors, viewport=(390, 844), dpr=2, is_mobile=True)
    open_shop_tab(p, "plots")
    p.wait_for_timeout(400)
    p.screenshot(path=str(p2_path))
    ctx.close()

    # 3. 2K Island + bottom bar cards (F1, STD, okruh)
    ctx, p = open_seeded(browser, base, sv, errors, viewport=(780, 620), dpr=2, is_mobile=False)
    p.evaluate("""() => {
      aktivnyOstrov.changeZoom(1.12);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(1420 - g.x, 760 - g.y);
      aktivnyOstrov.paint();
    }""")
    p.wait_for_timeout(500)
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

    dr.text((pad, 20), "Postupné vylepšovanie tovární, štadióna a pozemkov", fill=(23, 73, 62), font=font_t)
    x = pad
    for im, label in (
        (c1, "1. Obchod · Stavby (F1 1/3, F2 L2→L3)"),
        (c2, "2. Obchod · Pozemky (Prístav 5/12)"),
        (c3, "3. Ostrov a spodná lišta Stavať (F1 · STD · Okruh)"),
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
                # Scenario A: Factory F1 L1 -> L2 (0/3 -> 3/3) while keeping workshop enterable
                sv_a = make_save(tovarne=12, mince=5000)
                ctx, p = open_seeded(browser, base, sv_a, errors)
                open_shop_tab(p, "buildings")
                f1_row = p.locator('[data-town-catalogue-item="F1"]')
                f1_row.scroll_into_view_if_needed()
                assert "L1 → L2" in f1_row.inner_text()
                f1_row.locator('[data-catalogue-purchase="F1:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="F1:continue"]', timeout=10000)
                assert "0/3" in f1_row.inner_text() and "Vylepšovať" in f1_row.inner_text()
                assert p.evaluate("FactoryRules.available(JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh, 'F1')") is True
                assert p.evaluate("(JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.vystavba.levels.F1 || 1)") == 1
                prime_partial(p, "tovarne")
                f1_row.locator('[data-catalogue-purchase="F1:continue"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                assert "L1 → L2" in p.inner_text("#otazka-nazov")
                answer_active_question(p)
                assert p.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.vystavba.facilityWork?.F1?.done") == 1
                # Finish step 2 & 3 directly via seeded partial (avoids waiting on auto-advance timer jitter)
                p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  s.priebeh.vystavba.facilityWork.F1 = { target: 2, done: 2 };
                  s.priebeh.mix.feedback = null;
                  const r = pravidlaOdmenMatematiky({ uroven: 1, odmietnutePostupy: 0 });
                  s.priebeh.vystavba.partial.tovarne = r.prahKroku - 1;
                  localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s));
                }""")
                p.reload(wait_until="domcontentloaded")
                p.wait_for_function(READY, timeout=25000)
                p.locator('[data-ciel="F1"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                answer_active_question(p)
                fa = p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  return {
                    lv: s.priebeh.vystavba.levels.F1,
                    fw: s.priebeh.vystavba.facilityWork || null,
                    fb: document.getElementById('vysledok')?.innerText || '',
                    btn: document.querySelector('#skolska-uloha .hlavne')?.innerText || '',
                  };
                }""")
                assert fa["lv"] == 2 and fa["fw"] is None, fa
                assert "Hotovo!" in fa["fb"] and "L2" in fa["fb"], fa
                assert "Späť do mesta" in fa["btn"], fa
                p.locator("#skolska-uloha .hlavne").click()
                p.wait_for_selector("#otazkovy-dialog[open]", state="detached", timeout=10000)
                open_shop_tab(p, "buildings")
                assert "L2 → L3" in f1_row.inner_text()
                ctx.close()
                print(f"  [{browser_name}] Scenario A PASS: F1 L1->L2 (0/3 -> 3/3), workshop stays open, L2->L3 unlocked", flush=True)

                # Scenario B: STD L1 -> L2 unlocks trening -> buy trening -> appears in bottom bar & Shop
                sv_b = make_save(stadion=5, mince=6000)
                ctx, p = open_seeded(browser, base, sv_b, errors)
                open_shop_tab(p, "buildings")
                std_row = p.locator('[data-town-catalogue-item="STD"]')
                std_row.scroll_into_view_if_needed()
                std_row.locator('[data-catalogue-purchase="STD:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="STD:continue"]', timeout=10000)
                assert "0/5" in std_row.inner_text()
                p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  s.priebeh.vystavba.facilityWork.STD = { target: 2, done: 4 };
                  s.priebeh.vystavba.steps.stadion = 9;
                  const r = pravidlaOdmenMatematiky({ uroven: 1, odmietnutePostupy: 0 });
                  s.priebeh.vystavba.partial.stadion = r.prahKroku - 1;
                  localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s));
                }""")
                p.reload(wait_until="domcontentloaded")
                p.wait_for_function(READY, timeout=25000)
                p.locator('[data-ciel="STD"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                assert "L1 → L2" in p.inner_text("#otazka-nazov")
                answer_active_question(p)
                sb = p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  return { lv: s.priebeh.vystavba.levels.STD, steps: s.priebeh.vystavba.steps.stadion, fw: s.priebeh.vystavba.facilityWork || null };
                }""")
                assert sb["lv"] == 2 and sb["steps"] == 10 and sb["fw"] is None, sb
                p.locator("#skolska-uloha .hlavne").click()
                p.wait_for_selector("#otazkovy-dialog[open]", state="detached", timeout=10000)
                open_shop_tab(p, "plots")
                tr_row = p.locator('[data-town-catalogue-item="trening"]')
                tr_row.scroll_into_view_if_needed()
                tr_row.locator('[data-catalogue-purchase="trening:coins"]').click()
                p.wait_for_selector('[data-catalogue-purchase="trening:build"]', timeout=10000)
                assert "0/12" in tr_row.inner_text() and "Stavať pozemok" in tr_row.inner_text()
                p.locator('[data-town-catalogue-back]').click()
                p.locator('#extra-close').click()
                p.wait_for_selector("#mesto-dialog[open]", state="detached", timeout=10000)
                assert "0/12" in p.inner_text('[data-ciel="trening"]')
                ctx.close()
                print(f"  [{browser_name}] Scenario B PASS: STD L1->L2 unlocks trening, bought & shown as 0/12", flush=True)

                # Scenario C: breh builds to 4/12 -> unlocks pristav -> finish pristav 11/12 -> 12/12 unlocks PortGame
                sv_c = make_save(
                    tovarne=12,
                    land=[{"id": "breh", "progress": 3, "paid": True}],
                    mince=8000,
                )
                ctx, p = open_seeded(browser, base, sv_c, errors)
                prime_partial(p, "tovarne")
                assert "3/12" in p.inner_text('[data-ciel="breh"]')
                p.locator('[data-ciel="breh"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                answer_active_question(p)
                assert p.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.vystavba.steps.tovarne") == 13
                # Seed directly to breh 12/12, pristav 11/12, steps.tovarne=27 -> finish pristav
                p.evaluate("""() => {
                  const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
                  s.priebeh.vystavba.steps.tovarne = 27;
                  s.priebeh.vystavba.land = [
                    { id: 'breh', progress: 12, paid: true },
                    { id: 'pristav', progress: 11, paid: true },
                  ];
                  s.priebeh.mix.feedback = null;
                  const r = pravidlaOdmenMatematiky({ uroven: 1, odmietnutePostupy: 0 });
                  s.priebeh.vystavba.partial.tovarne = r.prahKroku - 1;
                  localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s));
                }""")
                p.reload(wait_until="domcontentloaded")
                p.wait_for_function(READY, timeout=25000)
                assert "11/12" in p.inner_text('[data-ciel="pristav"]')
                p.locator('[data-ciel="pristav"]').click()
                p.wait_for_selector("#otazkovy-dialog[open] #otazka-nazov", timeout=15000)
                answer_active_question(p)
                sc = p.evaluate("""() => ({
                  fb: document.getElementById('vysledok')?.innerText || '',
                  btn: document.querySelector('#skolska-uloha .hlavne')?.innerText || '',
                  portAvail: PortGame.available(),
                })""")
                assert sc["portAvail"] is True, sc
                assert "Hotovo!" in sc["fb"] and "12/12" in sc["fb"], sc
                assert "Späť do mesta" in sc["btn"], sc
                p.locator("#skolska-uloha .hlavne").click()
                p.wait_for_selector("#otazkovy-dialog[open]", state="detached", timeout=10000)
                p.wait_for_selector('[data-pata-tab="minihry"], [data-game="pristav"]', timeout=10000)
                if p.locator('[data-pata-tab="minihry"]').count():
                    p.locator('[data-pata-tab="minihry"]').click()
                p.wait_for_selector('[data-game="pristav"]', timeout=10000)
                ctx.close()
                print(f"  [{browser_name}] Scenario C PASS: breh -> pristav 11/12->12/12 unlocks PortGame + mini-tile", flush=True)

                # Scenario D: 7 languages + mobile 390x844 & 568x320 overflow check
                expected = {
                    "sk": ("Vylepšovať", "Stavať pozemok"),
                    "en": ("Upgrade", "Build plot"),
                    "de": ("Ausbauen", "Grundstück bauen"),
                    "ru": ("Улучшать", "Строить участок"),
                    "zh-Hans": ("继续升级", "建造地块"),
                    "ja": ("改良する", "土地をつくる"),
                    "hi": ("सुधारो", "ज़मीन बनाओ"),
                }
                for lang, (fac_go, plot_go) in expected.items():
                    sv_l = make_save(
                        lang=lang,
                        tovarne=16,
                        stadion=10,
                        levels={"F2": 2},
                        facility_work={"F1": {"target": 2, "done": 1}},
                        land=[{"id": "pristav", "progress": 5, "paid": True}],
                        mince=9000,
                    )
                    ctx, p = open_seeded(browser, base, sv_l, errors, viewport=(390, 844), is_mobile=True)
                    assert "L1 → L2" in p.inner_text('[data-ciel="F1"]'), lang
                    open_shop_tab(p, "buildings")
                    assert fac_go in p.inner_text('[data-catalogue-purchase="F1:continue"]'), (lang, p.inner_text('[data-catalogue-purchase="F1:continue"]'))
                    overflow = p.evaluate("() => { const d = document.getElementById('mesto-dialog'); return d.scrollWidth > d.clientWidth + 1; }")
                    assert not overflow, f"Overflow buildings 390x844 {lang}"
                    p.locator('#mesto-dialog [data-town-catalogue="plots"]').click()
                    p.wait_for_selector('[data-catalogue-purchase="pristav:build"]', timeout=10000)
                    assert plot_go in p.inner_text('[data-catalogue-purchase="pristav:build"]'), (lang, p.inner_text('[data-catalogue-purchase="pristav:build"]'))
                    p.set_viewport_size({"width": 568, "height": 320})
                    p.wait_for_timeout(150)
                    overflow_ls = p.evaluate("() => { const d = document.getElementById('mesto-dialog'); return d.scrollWidth > d.clientWidth + 1; }")
                    assert not overflow_ls, f"Overflow plots 568x320 {lang}"
                    ctx.close()
                print(f"  [{browser_name}] Scenario D PASS: 7 languages localized, 0 overflow on 390x844 & 568x320", flush=True)

                if preview_path and browser_name == "chromium":
                    make_preview(browser, base, preview_path, errors)
            finally:
                browser.close()

    assert not errors, f"JS/HTTP errors detected: {errors}"
    print(f"PASS tests/prevadzky-a-pozemky.py [{browser_name}]: errors=0")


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
