#!/usr/bin/env python3
"""End-to-end QA verification for the Astra audit fix bundle (Step E #9 & Step F captures).

Usage:
  python3 tests/p2-overenie-balika.py --engine chromium [--capture-dir DIR]
  python3 tests/p2-overenie-balika.py --engine webkit [--capture-dir DIR]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import runpy
import socketserver
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LOCALES = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]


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


def make_day1_save(lang="sk", grade=1):
    s = runpy.run_path(str(ROOT / "tests/ostrov-2k.py"))["make_save"]("day1")
    s["nastavenia"]["jazyk"] = "sk" if lang == "sk" else "en"
    s["nastavenia"]["jazykRozhrania"] = lang
    s["nastavenia"]["rocnik"] = grade
    s["nastavenia"]["vek"] = grade + 5
    return s


def seed_save(p, url, save):
    """Seed localStorage on a lightweight same-origin document to avoid mid-fetch reloads."""
    manifest_url = url.split("/hra/")[0] + "/hra/manifest.webmanifest"
    p.goto(manifest_url, wait_until="domcontentloaded")
    p.evaluate(f"localStorage.setItem('mestecko-vedomosti-stav', {json.dumps(json.dumps(save))});")


SETTLED = "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas[aria-busy=true]')"


def verify_all_63_starts(browser, url, errors):
    """7 locales × 9 grades = 63 clean settled player starts with localized prompt & options."""
    ok = 0
    via_counts = {"ui": 0, "mix": 0}
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    ctx.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(f"63start pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"63start console: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"63start http {r.status}: {r.url}") if r.status >= 400 and r.url.startswith(url.split('/hra/')[0]) else None)

    for lang in LOCALES:
        for grade in range(1, 10):
            save = make_day1_save(lang, grade)
            seed_save(p, url, save)
            p.goto(url, wait_until="load")
            p.wait_for_function(SETTLED, timeout=20000)
            p.wait_for_load_state("networkidle", timeout=15000)
            clicked = p.evaluate("""() => {
              const btn = document.querySelector('#uvitanie-zacat');
              if (btn && btn.offsetParent) { btn.click(); return true; }
              return false;
            }""")
            assert clicked, f"Start button #uvitanie-zacat not visible for {lang}/g{grade}"
            try:
                p.wait_for_function("""([lang, grade]) => {
                  const dlg = document.querySelector('#otazkovy-dialog');
                  if (!dlg || !dlg.open) return false;
                  const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav') || 'null');
                  if (!raw || typeof MestoMix === 'undefined') return false;
                  const a = MestoMix.active(raw);
                  const q = a ? MestoMix.question(raw, a) : null;
                  if (!a || !q) return false;
                  const norm = s => String(s || '').replace(/\\s+/g, ' ').trim();
                  const promptText = norm(MestoPrekladUloh.display(q.task?.idOtazky, q?.prompt, lang, grade));
                  const dlgText = norm(dlg.textContent);
                  const opts = [...dlg.querySelectorAll('.volba-tlacidlo, .volba, [data-odpoved], .tap-slovo, .tap-medzera')].filter(el => el.offsetParent !== null);
                  return Boolean(promptText && dlgText.includes(promptText) && opts.length >= 2);
                }""", arg=[lang, grade], timeout=10000)
            except Exception as exc:
                diag = p.evaluate("""([lang, grade]) => {
                  const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav') || 'null');
                  const dlg = document.querySelector('#otazkovy-dialog');
                  const a = (raw && typeof MestoMix !== 'undefined') ? MestoMix.active(raw) : null;
                  const q = (a && typeof MestoMix !== 'undefined') ? MestoMix.question(raw, a) : null;
                  const opts = dlg ? [...dlg.querySelectorAll('.volba-tlacidlo, .volba, [data-odpoved], .tap-slovo, .tap-medzera')].filter(el => el.offsetParent !== null) : [];
                  return {
                    lang,
                    grade,
                    docLang: document.documentElement.lang,
                    dlgOpen: Boolean(dlg?.open),
                    dlgLang: dlg?.lang || null,
                    rawGrade: raw?.nastavenia?.rocnik ?? null,
                    hasActive: Boolean(a),
                    hasQuestion: Boolean(q),
                    subject: a?.subject || null,
                    optsCount: opts.length,
                    dlgText: (dlg?.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 160),
                  };
                }""", [lang, grade])
                raise AssertionError(f"UI question card timeout for {lang}/g{grade}: {diag} errors={errors[-3:]}") from exc
            chk = p.evaluate("""([lang, grade]) => {
              const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
              const docLang = document.documentElement.lang;
              const rawGrade = raw?.nastavenia?.rocnik;
              const norm = s => String(s || '').replace(/\\s+/g, ' ').trim();
              const dlg = document.querySelector('#otazkovy-dialog');
              const a = MestoMix.active(raw);
              const q = a ? MestoMix.question(raw, a) : null;
              const dlgText = norm(dlg.textContent);
              const opts = [...dlg.querySelectorAll('.volba-tlacidlo, .volba, [data-odpoved], .tap-slovo, .tap-medzera')].filter(el => el.offsetParent !== null);
              const promptText = norm(MestoPrekladUloh.display(q.task?.idOtazky, q?.prompt, lang, grade));
              const whyText = norm(MestoPrekladUloh.display(q.task?.idOtazky, q?.why, lang, grade));
              return {
                ok: docLang === lang && dlg.lang === lang && rawGrade === grade && Boolean(dlg.open && a && q && promptText && dlgText.includes(promptText) && opts.length >= 2 && whyText.length > 0),
                via: 'ui',
                docLang,
                dlgLang: dlg.lang,
                rawGrade,
                subject: a?.subject || null,
                optsCount: opts.length,
                promptMatched: Boolean(promptText && dlgText.includes(promptText)),
                whyLen: whyText.length,
              };
            }""", [lang, grade])
            assert chk["ok"], f"Start failed for {lang}/g{grade}: {chk}"
            via_counts[chk["via"]] = via_counts.get(chk["via"], 0) + 1
            ok += 1
    ctx.close()
    assert via_counts.get("ui") == 63 and via_counts.get("mix", 0) == 0, via_counts
    print(f"  PASS  63/63 settled player starts (7 locales × 9 grades) verified ({ok}/63, via={via_counts})")


def verify_webkit_rapid_reload_diagnostic(browser, url, engine):
    """Diagnostic only: deliberately reload mid-fetch to separate aborted loads from settled starts."""
    diag_errors = []
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    ctx.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p = ctx.new_page()
    p.on("pageerror", lambda e: diag_errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: diag_errors.append(f"console: {m.text}") if m.type == "error" else None)
    for lang in ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]:
        save = make_day1_save(lang, 3)
        p.goto(url, wait_until="domcontentloaded")
        p.evaluate(f"localStorage.setItem('mestecko-vedomosti-stav', {json.dumps(json.dumps(save))});")
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function("() => window.aktivnyOstrov?.snapshot()?.width === 2720", timeout=20000)
    ctx.close()
    print(f"  DIAG  rapid-reload diagnostic ({engine}): count={len(diag_errors)} sample={diag_errors[:3]}")


def answer_active_correctly(p):
    """Solve the currently open question in #otazkovy-dialog correctly."""
    picked = p.evaluate("""() => {
      const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
      const a = MestoMix.active(raw);
      if (!a) return {ok: false, reason: 'no active'};
      const q = MestoMix.question(raw, a);
      const ans = q.answers[0];
      const btns = [...document.querySelectorAll('#otazkovy-dialog .volba-tlacidlo, #otazkovy-dialog .volba, #otazkovy-dialog [data-odpoved]')];
      if (q.kind === 'poskladaj') {
        for (const tok of q.tokens) {
          const b = btns.find(x => !x.disabled && x.textContent.trim() === tok);
          if (b) b.click();
        }
        const send = document.querySelector('#otazkovy-dialog .volba-potvrdit, #otazkovy-dialog [type="submit"]');
        if (send && !send.disabled) send.click();
        return {ok: true, kind: q.kind, ans: q.tokens};
      }
      const match = btns.find(b => b.textContent.trim().endsWith(String(ans).trim())) || btns.find(b => b.textContent.includes(String(ans).trim()));
      if (match) {
        match.click();
        const confirm = document.querySelector('#otazkovy-dialog .volba-potvrdit');
        if (confirm && !confirm.disabled) confirm.click();
        return {ok: true, kind: q.kind || 'choice', ans};
      }
      return {ok: false, reason: 'button not found', ans, btnTexts: btns.map(b => b.textContent.trim())};
    }""")
    return picked


def verify_question_card_and_house_and_bonus(browser, url, engine, capture_dir: Path | None, errors):
    # 1. Portrait 390×844 question card wrapping & no-scroll check (regular play SK + EN)
    for lang, label in [("sk", "sk"), ("en", "en")]:
        save = make_day1_save(lang, 3)
        save["priebeh"]["prvyDom"] = None
        save["priebeh"]["postaveneDomy"] = ["06"]
        save["priebeh"]["dom06"]["activated"] = True
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        ctx.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
        p = ctx.new_page()
        p.on("pageerror", lambda e: errors.append(f"qcard-{lang} pageerror: {e}"))
        p.on("console", lambda m: errors.append(f"qcard-{lang} console: {m.text}") if m.type == "error" else None)
        seed_save(p, url, save)
        p.goto(url, wait_until="load")
        p.wait_for_function(SETTLED, timeout=20000)
        p.wait_for_load_state("networkidle", timeout=15000)
        # Seed a real >=100-char regular question from the active locale/grade pool so wrapping under floated TTS icons is unmistakable
        seeded_q = p.evaluate("""async () => {
          const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
          await MestoBanky.ensureFor(raw);
          MestoMix.migrate(raw);
          const conf = MestoPredmety.settings(raw);
          let chosen = null;
          for (const subj of ['logika', 'prirodoveda', 'slovencina']) {
            for (const task of MestoMix.pool(conf, subj, 1, 1) || []) {
              const q = MestoMix.question(raw, {subject: subj, zadanie: task, shuffle: 0});
              if (q && !q.kind && q.options?.length === 4 && (q.prompt || '').length >= 100 && (q.prompt || '').length <= 165) {
                chosen = {subj, task}; break;
              }
            }
            if (chosen) break;
          }
          if (chosen) {
            raw.cakajuce.otazka = {id: 'qa-wrap-check', kind: 'regular', subject: chosen.subj, route: MestoMix.route(raw, 'domy'), zadanie: chosen.task, shuffle: 0};
            localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(raw));
          }
          return {found: Boolean(chosen), subj: chosen?.subj || null};
        }""")
        if seeded_q["found"]:
            p.reload(wait_until="load")
            p.wait_for_function(SETTLED, timeout=20000)
            p.wait_for_load_state("networkidle", timeout=15000)
        p.locator("[data-ciel]").first.click()
        p.wait_for_selector("#otazkovy-dialog[open] .otazka-hlava", timeout=10000)
        p.wait_for_timeout(250)
        metrics = p.evaluate("""() => {
          const dlg = document.querySelector('#otazkovy-dialog');
          const head = dlg.querySelector('.otazka-hlava');
          const prompt = head?.querySelector('h3, p, .otazka-text, .otazka, span') || head;
          const tts = head?.querySelector('.tts-skupina, .tts-btn');
          const hStyle = head ? getComputedStyle(head) : null;
          const tStyle = tts ? getComputedStyle(tts) : null;
          return {
            bodyPrvyDom: document.body.dataset.prvyDom ?? null,
            dlgClientH: dlg.clientHeight,
            dlgScrollH: dlg.scrollHeight,
            noScroll: dlg.scrollHeight <= dlg.clientHeight + 2,
            headDisplay: hStyle?.display,
            ttsFloat: tStyle?.float,
            promptW: prompt ? Math.round(prompt.getBoundingClientRect().width) : 0,
            headW: head ? Math.round(head.getBoundingClientRect().width) : 0,
            promptLen: (prompt?.textContent || '').trim().length,
            overflowWrap: prompt ? getComputedStyle(prompt).overflowWrap : '',
            hyphens: prompt ? getComputedStyle(prompt).hyphens : '',
          };
        }""")
        print(f"  [{engine}] qcard-{label} 390x844:", metrics)
        assert metrics["headDisplay"] == "flow-root", f"Expected flow-root on .otazka-hlava: {metrics}"
        assert metrics["ttsFloat"] == "right", f"Expected float right on TTS control: {metrics}"
        assert metrics["noScroll"], f"Question dialog scrolled on 390x844 ({label}): {metrics}"
        if capture_dir:
            p.screenshot(path=str(capture_dir / f"after_question_{label}_390.png"))
        ctx.close()

    # 2. House 06 after 10 regular answers + 1st bonus named reward + Open Room + no double-grant
    save = make_day1_save("sk", 3)
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    ctx.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(f"bonus pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"bonus console: {m.text}") if m.type == "error" else None)
    seed_save(p, url, save)
    p.goto(url, wait_until="load")
    p.wait_for_function(SETTLED, timeout=20000)
    p.wait_for_load_state("networkidle", timeout=15000)

    # Answer 10 regular questions -> house 06 built, bonus ready
    p.evaluate("""async () => {
      const raw = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
      await MestoBanky.ensureFor(raw);
      MestoMix.migrate(raw);
      for (let i = 0; i < 10; i++) {
        MestoMix.open(raw, 'domy', raw.priebeh.mix?.feedback?.id || null, '2026-12-28');
        const a = MestoMix.active(raw);
        const q = MestoMix.question(raw, a);
        const pick = q.kind === 'poskladaj' ? q.tokens : q.answers.length === 1 ? q.answers[0] : q.answers;
        if (!MestoMix.submit(raw, 'domy', a.id, pick, '2026-12-28')) throw new Error('submit failed at ' + i);
      }
      localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(raw));
    }""")
    p.reload(wait_until="load")
    p.wait_for_function(SETTLED, timeout=20000)
    p.wait_for_load_state("networkidle", timeout=15000)
    st10 = p.evaluate("() => { const s = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')); return {postavene: s.priebeh.postaveneDomy, prvyDom: s.priebeh.prvyDom, hasBonus: Boolean(s.cakajuce?.bonus)}; }")
    assert st10["postavene"] == ["06"] and st10["prvyDom"] == 10 and st10["hasBonus"], f"After 10 answers invalid: {st10}"

    # Open the real 1st bonus question via UI and answer it cleanly
    p.locator("#uvitanie-zacat").click()
    p.wait_for_selector("#otazkovy-dialog[open] .volba-tlacidlo", timeout=10000)
    p.wait_for_timeout(200)
    ans = answer_active_correctly(p)
    assert ans["ok"], f"Bonus answer click failed: {ans}"
    p.wait_for_selector("#vysledok [data-otvorit-izbu], #otazkovy-dialog [data-otvorit-izbu]", timeout=10000)
    p.wait_for_timeout(250)

    bonus_info = p.evaluate("""() => {
      const s = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
      const btn = document.querySelector('[data-otvorit-izbu]');
      const named = document.querySelector('.vysledok-odmena-meno');
      return {
        veciLen: (s.priebeh.veci || []).length,
        veci: s.priebeh.veci || [],
        pets: s.priebeh.dom06?.pets || [],
        mince: s.priebeh.mince,
        hasBtn: Boolean(btn),
        btnRoom: btn?.getAttribute('data-otvorit-izbu'),
        btnItem: btn?.getAttribute('data-odmena-id'),
        namedText: named?.textContent?.trim() || '',
      };
    }""")
    print(f"  [{engine}] 1st bonus result:", bonus_info)
    assert bonus_info["veciLen"] + len(bonus_info["pets"]) == 1, f"Expected exactly 1 reward item/pet: {bonus_info}"
    assert bonus_info["hasBtn"] and bonus_info["btnRoom"], f"Missing Open Room button: {bonus_info}"
    assert bonus_info["namedText"], f"Missing named reward text: {bonus_info}"
    if capture_dir:
        p.screenshot(path=str(capture_dir / "after_bonus_390.png"))

    # Click Open Room button directly, verify target room opens, NO double-grant!
    p.locator("[data-otvorit-izbu]").first.click()
    p.wait_for_selector("#interier:not([hidden])", timeout=10000)
    p.wait_for_function("() => { const c = document.querySelector('#dom-platno'); return c && c.width > 300 && c.getBoundingClientRect().height > 200; }", timeout=15000)
    p.wait_for_timeout(350)
    after_open = p.evaluate("""() => {
      const s = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
      const c = document.querySelector('#dom-platno');
      const v = document.querySelector('#izba-kresba');
      return {
        veciLen: (s.priebeh.veci || []).length,
        petsLen: (s.priebeh.dom06?.pets || []).length,
        mince: s.priebeh.mince,
        canvasH: c ? Math.round(c.getBoundingClientRect().height) : 0,
        canvasW: c ? Math.round(c.getBoundingClientRect().width) : 0,
        viewH: v ? Math.round(v.getBoundingClientRect().height) : 0,
        viewW: v ? Math.round(v.getBoundingClientRect().width) : 0,
      };
    }""")
    print(f"  [{engine}] room opened directly 390x844:", after_open)
    assert after_open["veciLen"] == bonus_info["veciLen"] and after_open["petsLen"] == len(bonus_info["pets"]) and after_open["mince"] == bonus_info["mince"], f"Double-grant detected on open room: {after_open} vs {bonus_info}"
    assert after_open["canvasH"] > 380, f"Expected improved portrait interior height > 380px: {after_open}"
    if capture_dir:
        p.screenshot(path=str(capture_dir / "after_bonus_room_390.png"))
        p.screenshot(path=str(capture_dir / "after_dom_390.png"))

    # Toggle #dom-detail if present
    if p.locator("#dom-detail").count() and p.locator("#dom-detail").is_visible():
        p.locator("#dom-detail").click()
        p.wait_for_timeout(200)
        p.locator("#dom-detail").click()
        p.wait_for_timeout(200)

    # Reload and verify zero double-grant
    p.reload(wait_until="load")
    p.wait_for_function(SETTLED, timeout=20000)
    p.wait_for_load_state("networkidle", timeout=15000)
    after_reload = p.evaluate("() => { const s = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')); return {veciLen: (s.priebeh.veci||[]).length, petsLen: (s.priebeh.dom06?.pets||[]).length, mince: s.priebeh.mince}; }")
    assert after_reload["veciLen"] == bonus_info["veciLen"] and after_reload["petsLen"] == len(bonus_info["pets"]) and after_reload["mince"] == bonus_info["mince"], f"Reload changed reward/coins: {after_reload} vs {bonus_info}"
    ctx.close()

    # 3. Landscape 844×390 house interior capture & check
    if capture_dir:
        save_l = make_day1_save("sk", 3)
        save_l["priebeh"]["prvyDom"] = None
        save_l["priebeh"]["postaveneDomy"] = ["06"]
        save_l["priebeh"]["dom06"]["activated"] = True
        save_l["priebeh"]["dom06"]["level"] = 1
        save_l["priebeh"]["veci"] = bonus_info["veci"]
        ctx_l = browser.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)
        ctx_l.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
        pl = ctx_l.new_page()
        seed_save(pl, url, save_l)
        pl.goto(url, wait_until="load")
        pl.wait_for_function(SETTLED, timeout=20000)
        pl.wait_for_load_state("networkidle", timeout=15000)
        pl.evaluate("() => document.dispatchEvent(new CustomEvent('mesto:otvor-izbu', {detail: {roomId: 'obyvacka'}}))")
        pl.wait_for_selector("#interier:not([hidden])", timeout=10000)
        pl.wait_for_function("() => { const c = document.querySelector('#dom-platno'); return c && c.width > 300 && c.getBoundingClientRect().height > 180; }", timeout=15000)
        pl.wait_for_timeout(350)
        land_info = pl.evaluate("""() => {
          const c = document.querySelector('#dom-platno');
          return {w: Math.round(c?.getBoundingClientRect().width || 0), h: Math.round(c?.getBoundingClientRect().height || 0)};
        }""")
        print(f"  [{engine}] dom landscape 844x390:", land_info)
        pl.screenshot(path=str(capture_dir / "after_dom_844.png"))
        ctx_l.close()

    print(f"  PASS  [{engine}] house 06 + 1st bonus + named reward + Open Room + portrait/landscape interior")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["chromium", "webkit"], required=True)
    ap.add_argument("--capture-dir", type=Path, default=None)
    args = ap.parse_args()
    if args.capture_dir:
        args.capture_dir.mkdir(parents=True, exist_ok=True)

    httpd, url = start_server()
    errors = []
    try:
        with sync_playwright() as pw:
            browser = getattr(pw, args.engine).launch(headless=True)
            verify_all_63_starts(browser, url, errors)
            verify_question_card_and_house_and_bonus(browser, url, args.engine, args.capture_dir, errors)
            verify_webkit_rapid_reload_diagnostic(browser, url, args.engine)
            browser.close()
    finally:
        httpd.shutdown()
    assert not errors, "Errors detected:\n" + "\n".join(errors[:20])
    print(f"=== p2-overenie-balika.py ({args.engine}) PASS · 0 errors ===")


if __name__ == "__main__":
    main()
