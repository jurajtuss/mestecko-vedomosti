#!/usr/bin/env python3
"""E2E overenie denných limitov, C1 („Tvoja odpoveď“), C2 (2 otázky) a C3.

Použitie:
  python3 tests/limity-a-c123.py chromium [--capture-dir DIR]
  python3 tests/limity-a-c123.py webkit [--capture-dir DIR]
"""
from __future__ import annotations

import functools
import http.server
import json
import runpy
import socketserver
import sys
import threading
import time
from datetime import datetime
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SETTLED = "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas[aria-busy=true]')"
STORAGE_KEY = "mestecko-vedomosti-stav"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, f"http://127.0.0.1:{port}/hra/index.html"


def seed_save(p, url, save):
    manifest_url = url.split("/hra/")[0] + "/hra/manifest.webmanifest"
    p.goto(manifest_url, wait_until="domcontentloaded")
    p.evaluate(f"localStorage.setItem('{STORAGE_KEY}', {json.dumps(json.dumps(save))});")


def make_town_save(lang="sk", grade=4, steps_domy=27, partial_domy=9, daily_coins=300, daily_steps=11):
    s = runpy.run_path(str(ROOT / "tests/ostrov-2k.py"))["make_save"]("full")
    today = datetime.now().strftime("%Y-%m-%d")
    s["nastavenia"]["jazyk"] = "sk" if lang == "sk" else "en"
    s["nastavenia"]["jazykRozhrania"] = lang
    s["nastavenia"]["rocnik"] = grade
    s["nastavenia"]["vek"] = grade + 5
    p = s["priebeh"]
    p["prvyDom"] = None
    p["denneOdmeny"] = {"datum": today, "mince": daily_coins, "kroky": daily_steps}
    p["spolocnyBonus"] = {"pocet": 0}
    p["mix"] = {"order": 0, "last": None, "repairs": [], "feedback": None}
    p["vystavba"]["steps"]["domy"] = steps_domy
    p["vystavba"]["partial"]["domy"] = partial_domy
    houses = [f"{i:02d}" for i in range(1, 31) if i != 6]
    p["postaveneDomy"] = ["06"] + houses[:steps_domy]
    if "cakajuce" in s:
        s["cakajuce"] = {"otazka": None, "bonus": None, "skuska": None, "nakup": None}
    return s


def open_domy_goal(p):
    btn = p.locator('#island-subjects button[data-vetva="domy"]')
    btn.wait_for(state="visible", timeout=15000)
    btn.click()
    p.wait_for_function("() => document.querySelector('#otazkovy-dialog')?.open && document.querySelector('#otazka-text')", timeout=15000)


def answer_current(p, want_correct=True):
    info = p.evaluate("""([want]) => {
      const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
      const a = MestoMix.active(raw);
      const q = MestoMix.question(raw, a);
      const btns = [...document.querySelectorAll('#skolska-uloha .volba-mriezka button')];
      const norm = s => String(s || '').replace(/\\s+/g, ' ').trim();
      const target = q.answers[0];
      const targetDisp = MestoPrekladUloh.display(q.task.idOtazky, target, raw.nastavenia.jazykRozhrania, raw.nastavenia.rocnik);
      let pick = null;
      let pickText = '';
      for (const b of btns) {
        const rawTxt = norm(b.textContent);
        const valEl = b.querySelector('.volba-hodnota, span:last-child');
        const txt = valEl ? norm(valEl.textContent) : rawTxt.replace(/^[A-D]\\s*\\/?\\s*/, '');
        const isCorrect = txt === norm(target) || txt === norm(targetDisp);
        if (want ? isCorrect : !isCorrect) {
          pick = b;
          pickText = txt;
          break;
        }
      }
      if (!pick) {
        return { ok: false, kind: q.kind, req: q.required, target, targetDisp, btns: btns.map(b => b.textContent) };
      }
      pick.click();
      return { ok: true, chosen: pickText, target: targetDisp, id: q.task.idOtazky, subject: a.subject };
    }""", [want_correct])
    return info


def force_single_choice_question(p, subject="matematika", retries=6):
    for _ in range(retries):
        st = p.evaluate("""() => {
          const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
          const a = MestoMix.active(raw);
          const q = a ? MestoMix.question(raw, a) : null;
          const btns = document.querySelectorAll('#skolska-uloha .volba-mriezka button').length;
          return { ok: !!q && q.required === 1 && !q.kind && btns === 4, subject: a?.subject, kind: q?.kind, req: q?.required, btns };
        }""")
        if st["ok"]:
            return True
        # Answer or re-open via MestoMix if not 4-option single choice
        p.evaluate("""([subj]) => {
          const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
          const a = MestoMix.active(raw);
          if (!a) return;
          MestoMix.open(raw, a.route.vetva, null);
          localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(raw));
        }""", [subject])
        p.reload(wait_until="load")
        p.wait_for_function(SETTLED, timeout=20000)
        open_domy_goal(p)
    return False


def ensure_choice_on_current(p):
    """Ensure active question is a 4-option single-choice item via UI answer loop if needed."""
    for _ in range(5):
        ok = p.evaluate("""() => {
          const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
          const a = MestoMix.active(raw);
          const q = a ? MestoMix.question(raw, a) : null;
          return !!q && q.required === 1 && !q.kind && document.querySelectorAll('#skolska-uloha .volba-mriezka button').length === 4;
        }""")
        if ok:
            return True
        # Force a regular math/common 4-choice question deterministically by advancing to a fresh question
        p.evaluate("""() => {
          const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
          raw.priebeh.mix.feedback = null;
          raw.cakajuce.otazka = null;
          MestoMix.open(raw, 'domy', null);
          localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(raw));
        }""")
        p.reload(wait_until="load")
        p.wait_for_function(SETTLED, timeout=20000)
        open_domy_goal(p)
    return False


def run_suite(engine_name: str, capture_dir: Path | None):
    httpd, url = start_server()
    errors: list[str] = []
    origin = url.split("/hra/")[0]
    try:
        with sync_playwright() as pw:
            browser_type = getattr(pw, engine_name)
            browser = browser_type.launch()
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            ctx.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
            p = ctx.new_page()
            p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            p.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
            p.on("response", lambda r: errors.append(f"http {r.status}: {r.url}") if r.status >= 400 and r.url.startswith(origin) else None)

            # ------------------------------------------------------------------
            # Scenario A: Daily Step Limit (11 -> 12) on last house "30" in last quarter
            # ------------------------------------------------------------------
            save_a = make_town_save("sk", 4, steps_domy=27, partial_domy=9, daily_coins=300, daily_steps=11)
            seed_save(p, url, save_a)
            p.goto(url, wait_until="load")
            p.wait_for_function(SETTLED, timeout=20000)
            open_domy_goal(p)
            assert ensure_choice_on_current(p), "Failed to get 4-choice question for Scenario A"

            ans_a = answer_current(p, want_correct=True)
            assert ans_a["ok"], f"Scenario A pick failed: {ans_a}"
            p.wait_for_selector("#vysledok .vysledok-limit", timeout=10000)
            # Verify auto-advance is paused (still showing #vysledok after 1.8 s + button visible)
            time.sleep(1.8)
            state_a = p.evaluate("""() => {
              const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
              const f = raw.priebeh.mix.feedback;
              const limEl = document.querySelector('#vysledok .vysledok-limit');
              const bannerCount = document.querySelectorAll('.denny-limit-pas').length;
              const btn = document.querySelector('#skolska-uloha .stavba-akcia.hlavne');
              const dlg = document.querySelector('#otazkovy-dialog');
              return {
                limitKrokovNovy: f?.limitKrokovNovy,
                limitKrokov: f?.limitKrokov,
                kroky: raw.priebeh.denneOdmeny.kroky,
                stepsDomy: raw.priebeh.vystavba.steps.domy,
                partialDomy: raw.priebeh.vystavba.partial.domy,
                limText: limEl?.textContent || '',
                bannerCount,
                btnText: btn?.textContent || '',
                dlgOverflow: dlg ? dlg.scrollHeight - dlg.clientHeight : 0,
              };
            }""")
            assert state_a["limitKrokovNovy"] is True and state_a["kroky"] == 12, state_a
            assert state_a["bannerCount"] == 0, f"Expected no duplicate top banner on limit-hit card: {state_a}"
            assert state_a["stepsDomy"] == 28 and state_a["partialDomy"] == 0, state_a
            assert "12/12" in state_a["limText"] and "zajtra" in state_a["limText"], state_a
            assert "Ďalšia" in state_a["btnText"], f"Expected paused Next question button: {state_a}"
            if capture_dir:
                p.screenshot(path=str(capture_dir / f"limit_krok_{engine_name}.png"))
            print(f"[{engine_name}] Scenario A1 (hit 12/12 & paused): PASS (overflow={state_a['dlgOverflow']}px)")

            # Tap Next question (now building house "30", the very last house!)
            p.locator("#skolska-uloha .stavba-akcia.hlavne").click()
            p.wait_for_selector(".denny-limit-pas", timeout=10000)
            banner_a = p.evaluate("""() => {
              const b = document.querySelector('.denny-limit-pas');
              const kpWrap = document.querySelector('#krok-postup')?.parentElement;
              const kpTxt = document.querySelector('#krok-postup')?.textContent;
              const dlg = document.querySelector('#otazkovy-dialog');
              return {
                banner: b?.textContent || '',
                limitPlny: kpWrap?.classList.contains('limit-plny'),
                kpTxt,
                dlgOverflow: dlg ? dlg.scrollHeight - dlg.clientHeight : 0,
              };
            }""")
            assert "12/12" in banner_a["banner"] and "zajtra" in banner_a["banner"], banner_a
            assert banner_a["limitPlny"] is True and banner_a["kpTxt"] == "0/10", banner_a
            if capture_dir:
                p.screenshot(path=str(capture_dir / f"limit_pas_{engine_name}.png"))

            # Answer correctly while capped: partial.domy MUST stay 0 and brief notice MUST appear
            ans_a2 = answer_current(p, want_correct=True)
            assert ans_a2["ok"], ans_a2
            p.wait_for_selector("#vysledok .vysledok-limit-strucny", timeout=10000)
            after_a2 = p.evaluate("""() => {
              const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
              return {
                partialDomy: raw.priebeh.vystavba.partial.domy,
                stepsDomy: raw.priebeh.vystavba.steps.domy,
                brief: document.querySelector('#vysledok .vysledok-limit-strucny')?.textContent || '',
              };
            }""")
            assert after_a2["partialDomy"] == 0 and after_a2["stepsDomy"] == 28, after_a2
            assert "12/12" in after_a2["brief"], after_a2

            # Close dialog and confirm bottom goalStrip shows .ciel-limit
            p.locator("#otazka-spat").click()
            p.wait_for_selector("#island-subjects .ciel-limit", timeout=10000)
            strip_txt = p.locator("#island-subjects .ciel-limit").text_content()
            assert "12/12" in strip_txt and "zajtra" in strip_txt, strip_txt
            print(f"[{engine_name}] Scenario A2 (banner on house 30 + strip): PASS")

            # ------------------------------------------------------------------
            # Scenario B: Daily Coin Limit (795 -> 800, steps < 12)
            # ------------------------------------------------------------------
            save_b = make_town_save("sk", 4, steps_domy=5, partial_domy=2, daily_coins=795, daily_steps=2)
            seed_save(p, url, save_b)
            p.goto(url, wait_until="load")
            p.wait_for_function(SETTLED, timeout=20000)
            open_domy_goal(p)
            assert ensure_choice_on_current(p), "Failed to get 4-choice question for Scenario B"

            ans_b = answer_current(p, want_correct=True)
            assert ans_b["ok"], ans_b
            p.wait_for_selector("#vysledok .vysledok-limit", timeout=10000)
            time.sleep(1.5)
            state_b = p.evaluate("""() => {
              const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
              const f = raw.priebeh.mix.feedback;
              return {
                limitMinciNovy: f?.limitMinciNovy,
                minceToday: raw.priebeh.denneOdmeny.mince,
                limText: document.querySelector('#vysledok .vysledok-limit')?.textContent || '',
                btnText: document.querySelector('#skolska-uloha .stavba-akcia.hlavne')?.textContent || '',
              };
            }""")
            assert state_b["limitMinciNovy"] is True and state_b["minceToday"] == 800, state_b
            assert "800" in state_b["limText"] and "stavebné kroky sa stále počítajú" in state_b["limText"], state_b
            assert "Ďalšia" in state_b["btnText"], state_b

            # Next question: banner & #cena (textOdmeny) mention BOTH coin limit AND steps still counting
            p.locator("#skolska-uloha .stavba-akcia.hlavne").click()
            p.wait_for_selector(".denny-limit-pas", timeout=10000)
            cena_txt = p.evaluate("() => document.querySelector('#cena')?.textContent || ''")
            banner_b = p.locator(".denny-limit-pas").text_content()
            assert "800" in banner_b and "stavebné kroky" in banner_b, banner_b
            assert "800" in cena_txt and "Stavebné kroky" in cena_txt, cena_txt
            print(f"[{engine_name}] Scenario B (hit 800 coins, steps still count): PASS")

            # ------------------------------------------------------------------
            # Scenario C: C1 "Tvoja odpoveď" next to "Správna odpoveď" (SK, DE, zh-Hans + Practice)
            # ------------------------------------------------------------------
            c1_cases = [
                ("sk", 4, "Tvoja odpoveď", "Správna odpoveď"),
                ("de", 4, "Deine Antwort", "Richtige Antwort"),
                ("zh-Hans", 4, "你的回答", "正确答案"),
            ]
            for lang, grade, my_lbl, right_lbl in c1_cases:
                save_c = make_town_save(lang, grade, steps_domy=5, partial_domy=2, daily_coins=50, daily_steps=1)
                seed_save(p, url, save_c)
                p.goto(url, wait_until="load")
                p.wait_for_function(SETTLED, timeout=20000)
                open_domy_goal(p)
                assert ensure_choice_on_current(p), f"Failed to get 4-choice for C1 {lang}"

                ans_c = answer_current(p, want_correct=False)
                assert ans_c["ok"], f"C1 pick failed {lang}: {ans_c}"
                p.wait_for_selector("#vysledok .vysledok-moja", timeout=10000)
                res_c = p.evaluate("""() => {
                  const h3 = document.querySelector('#vysledok h3')?.textContent || '';
                  const moja = document.querySelector('#vysledok .vysledok-moja')?.textContent || '';
                  const dlg = document.querySelector('#otazkovy-dialog');
                  return { h3, moja, dlgOverflow: dlg ? dlg.scrollHeight - dlg.clientHeight : 0 };
                }""")
                assert my_lbl in res_c["moja"] and ans_c["chosen"] in res_c["moja"], f"{lang}: {res_c} vs {ans_c}"
                assert right_lbl in res_c["h3"] and ans_c["target"] in res_c["h3"], f"{lang}: {res_c} vs {ans_c}"
                assert res_c["dlgOverflow"] <= 2, f"Unexpected scroll overflow on 390x844 in C1 {lang}: {res_c}"
                if lang == "sk" and capture_dir:
                    p.screenshot(path=str(capture_dir / f"c1_chyba_{engine_name}.png"))
                print(f"[{engine_name}] Scenario C1 ({lang}): PASS (overflow={res_c['dlgOverflow']}px)")

            # Practice mode C1 check (SK)
            save_pr = make_town_save("sk", 4, steps_domy=5, partial_domy=2, daily_coins=50, daily_steps=1)
            seed_save(p, url, save_pr)
            p.goto(url, wait_until="load")
            p.wait_for_function(SETTLED, timeout=20000)
            p.evaluate("""() => {
              const btn = document.querySelector('#otvor-pokrok');
              if (btn) btn.click();
            }""")
            p.wait_for_selector('#stavba-panel[open]', timeout=10000)
            p.locator('#stavba-panel .pokrok-taby button[role="tab"]').nth(1).click()
            p.locator('#stavba-panel button[data-trening="matematika"]').click()
            p.wait_for_selector("dialog.predmet-trening[open] .volba-mriezka button", timeout=10000)
            pr_res = p.evaluate("""() => {
              const dlg = document.querySelector('dialog.predmet-trening');
              const prompt = dlg.querySelector('h3')?.textContent || '';
              const btns = [...dlg.querySelectorAll('.volba-mriezka button')];
              btns[0].click();
              return { prompt, first: btns[0].textContent };
            }""")
            # Check if it happened to be right or wrong; try up to 4 questions until a wrong answer appears
            found_practice_moja = False
            for _ in range(5):
                if p.locator("dialog.predmet-trening .vysledok-moja").count() > 0:
                    moja_txt = p.locator("dialog.predmet-trening .vysledok-moja").text_content()
                    assert "Tvoja odpoveď" in moja_txt, moja_txt
                    found_practice_moja = True
                    break
                p.locator("dialog.predmet-trening .stavba-akcia", has_text="Ďalšia otázka").click()
                p.wait_for_selector("dialog.predmet-trening .volba-mriezka button", timeout=10000)
                p.locator("dialog.predmet-trening .volba-mriezka button").first.click()
            assert found_practice_moja, "Expected .vysledok-moja in practice mode wrong answer"
            print(f"[{engine_name}] Scenario C1 (practice mode): PASS")

            # ------------------------------------------------------------------
            # Scenario D: C2 refined items in garaz-kos JSON cells + Scenario E: resident hitCap
            # ------------------------------------------------------------------
            c4 = json.loads((ROOT / "hra/garaz-kos/cells/sk/4.json").read_text(encoding="utf-8"))["items"]
            it_int = next(x for x in c4 if "sk-g4-b-interview-uvod-s-hostkou" in x["id"])
            assert it_int["answers"] == ["S knihovníčkou Evou dnes vyberáme nové knihy."], it_int
            c7 = json.loads((ROOT / "hra/garaz-kos/cells/sk/7.json").read_text(encoding="utf-8"))["items"]
            it_rx = next(x for x in c7 if "b-c7-reakcie-29" in x["id"])
            assert it_rx["answers"] == ["čas vzniku rovnakého množstva produktu"], it_rx

            res_cap = p.evaluate("""() => {
              const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
              const day = miestnyDatum();
              raw.priebeh.denneOdmeny = { datum: day, mince: 790, kroky: 1 };
              raw.priebeh.ulohyObyvatelov = { datum: day };
              const r = MestoUlohyObyvatelov.applyCompletion(raw.priebeh, 'pekar', 1, day);
              return { paid: r?.paid, hitCap: r?.hitCap, mince: r?.priebeh?.denneOdmeny?.mince };
            }""")
            assert res_cap["paid"] == 10 and res_cap["hitCap"] is True and res_cap["mince"] == 800, res_cap
            print(f"[{engine_name}] Scenario D (C2) & E (resident hitCap): PASS")

            browser.close()
    finally:
        httpd.shutdown()

    assert not errors, f"Browser errors ({engine_name}): {errors}"
    print(f"ALL PASS ({engine_name})")


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    capture_dir = None
    if "--capture-dir" in sys.argv:
        idx = sys.argv.index("--capture-dir")
        capture_dir = Path(sys.argv[idx + 1])
        capture_dir.mkdir(parents=True, exist_ok=True)
    run_suite(engine, capture_dir)


if __name__ == "__main__":
    main()
