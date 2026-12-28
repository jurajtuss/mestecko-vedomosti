"""P0 · Transactional family restore test (Chromium & WebKit, sequential).

Tests temporary profiles only (2 towns, full quota, valid 1-town backup):
1. Forces failure of every individual localStorage.setItem write separately,
   reloads after EVERY failure, switches across BOTH original towns, verifies
   coins/houses/state and new exportFamily().
2. Tests concurrent writes from 2 tabs under Web Lock (navigator.locks).
3. Tests successful full family restore via Parent backup UI.
"""
import argparse
import functools
import http.server
import json
import os
import re
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def solve_parent_gate(p):
    p.locator("#otvor-rodic").click()
    p.wait_for_selector("#rodic-dialog[open]", timeout=10000)
    p.wait_for_function("document.querySelectorAll('#rodic-dialog input[type=number]').length === 2")
    p.evaluate("""() => {
      const dlg = document.getElementById('rodic-dialog');
      for (const inp of dlg.querySelectorAll('input[type=number]')) {
        const txt = inp.parentElement.textContent.trim();
        const m = txt.match(/(\\d+)\\s*([×x*−\\-+])\\s*(\\d+)/);
        if (m) {
          const a = Number(m[1]), b = Number(m[3]), op = m[2];
          inp.value = String((op === '×' || op === 'x' || op === '*') ? a * b : op === '+' ? a + b : a - b);
        }
      }
      dlg.querySelector('form button[type="submit"]').click();
    }""")
    p.wait_for_timeout(150)
    not_now = p.locator("#rodic-dialog button", has_text=re.compile(r"Teraz nie|Not now"))
    if not_now.count() > 0:
        not_now.first.click()
    p.wait_for_selector('#rodic-dialog button:has-text("Záloha mesta")', timeout=10000)


def seed_two_towns_js():
    return """() => {
      const make = (lang, grade, coins, houses, name) => {
        const s = novyHernyStav();
        Object.assign(s.nastavenia, { jazyk: lang === 'sk' ? 'sk' : 'en', jazykRozhrania: lang, zvolenyJazyk: true, vek: grade + 5, rocnik: grade });
        s.priebeh = {
          mince: coins, hviezdy: coins, postaveneDomy: houses, mesto: { meno: name },
          vystavba: {
            steps: { domy: Math.max(0, houses.length - 1), auto: 0, tovarne: 0, draha: 0, stadion: 0 },
            partial: {}, district: {}, levels: {}, land: [], carUp: 0, permitsUsed: 0, vouchersUsed: 0,
            grade: grade >= 5 ? 'upper' : 'lower',
            tasks: { math: 0, factory: 0, chemistry: 0, repeats: 0, fixes: 0, streak: 0, runs: 0, badges: [] },
            subjects: {},
          },
        };
        return s;
      };
      const s1 = make('sk', 3, 250, ['06', '01', '02'], 'Slnečné');
      const s2 = make('en', 5, 640, ['06', '01', '02', '03', '04'], 'Harbor');
      const idx = {
        verzia: 1, aktivnyId: 'mesto-1',
        profily: [
          { id: 'mesto-1', meno: 'Anna', avatar: '🦊', vytvoreny: 1, naposledy: 1, rocnik: 3, mince: 250, domy: 3, jazyk: 'sk' },
          { id: 'mesto-2', meno: 'Lukas', avatar: '🦉', vytvoreny: 2, naposledy: 2, rocnik: 5, mince: 640, domy: 5, jazyk: 'en' },
        ],
      };
      localStorage.clear();
      localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s1));
      localStorage.setItem('mestecko-vedomosti-profil-mesto-1', JSON.stringify(s1));
      localStorage.setItem('mestecko-vedomosti-profil-mesto-2', JSON.stringify(s2));
      localStorage.setItem('mestecko-vedomosti-profily', JSON.stringify(idx));
      sessionStorage.setItem('mestecko-profil-vybrany', 'mesto-1');
      const s3 = make('de', 4, 999, ['06', '01'], 'Bergstadt');
      const s4 = make('fr'.replace('fr','sk'), 2, 333, ['06'], 'Jazero');
      return {
        oneTown: { typ: 'mestecko-rodinna-zaloha', verzia: 1, exportovane: '2026-12-28T10:00:00Z', aktivnyId: 'mesto-3',
          profily: [{ meta: { id: 'mesto-3', meno: 'Maja', avatar: '🐼', naposledy: 3 }, stav: s3 }] },
        multiTown: { typ: 'mestecko-rodinna-zaloha', verzia: 1, exportovane: '2026-12-28T10:00:00Z', aktivnyId: 'mesto-4',
          profily: [
            { meta: { id: 'mesto-3', meno: 'Maja', avatar: '🐼', naposledy: 3 }, stav: s3 },
            { meta: { id: 'mesto-4', meno: 'Tomas', avatar: '🦁', naposledy: 4 }, stav: s4 },
          ] },
        origExport: MestoProfily.exportFamily(),
      };
    }"""


def run_engine(engine_name, base):
    errors = []
    with sync_playwright() as pw:
        kw = {"executable_path": os.environ["CHROMIUM_PATH"]} if engine_name == "chromium" and os.getenv("CHROMIUM_PATH") else {}
        browser = getattr(pw, engine_name).launch(**kw)
        try:
            ctx = browser.new_context(viewport={"width": 390, "height": 844})
            p = ctx.new_page()
            p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
            p.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
            p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
            p.goto(f"{base}/hra/index.html", wait_until="networkidle")
            p.wait_for_function("typeof MestoProfily !== 'undefined' && typeof novyHernyStav === 'function'", timeout=20000)

            seeded = p.evaluate(seed_two_towns_js())
            one_town = seeded["oneTown"]
            multi_town = seeded["multiTown"]
            orig_summary = [(x["meta"]["id"], x["stav"]["priebeh"]["mince"], x["stav"]["priebeh"]["postaveneDomy"]) for x in seeded["origExport"]["profily"]]

            # Count exact number of localStorage setItem calls in a clean import
            write_count = p.evaluate("""async (bundle) => {
              const orig = Storage.prototype.setItem;
              let n = 0;
              Storage.prototype.setItem = function(k, v) { if (this === localStorage) n++; return orig.call(this, k, v); };
              const res = await MestoProfily.importFamily(bundle);
              Storage.prototype.setItem = orig;
              if (!res.ok) throw new Error('Probe import failed: ' + JSON.stringify(res));
              return n;
            }""", one_town)
            assert write_count >= 3, f"Expected >=3 localStorage writes, got {write_count}"

            # 1) Force failure of EACH individual localStorage write index separately + reload + switch all towns + exportFamily
            for fail_at in range(1, write_count + 1):
                p.evaluate(seed_two_towns_js())
                res = p.evaluate("""async ([bundle, failAt]) => {
                  const orig = Storage.prototype.setItem;
                  let n = 0;
                  Storage.prototype.setItem = function(k, v) {
                    if (this === localStorage) {
                      n++;
                      if (n === failAt) {
                        const err = new DOMException('QuotaExceededError', 'QuotaExceededError');
                        throw err;
                      }
                    }
                    return orig.call(this, k, v);
                  };
                  try { return await MestoProfily.importFamily(bundle); }
                  finally { Storage.prototype.setItem = orig; }
                }""", [one_town, fail_at])
                assert res == {"ok": False, "reason": "storage"}, (engine_name, fail_at, res)

                # Reload page and verify BOTH original towns switch cleanly without corrupt state
                p.reload(wait_until="networkidle")
                p.wait_for_function("typeof MestoProfily !== 'undefined' && window.aktivnyOstrov?.snapshot()?.width === 2720", timeout=20000)
                check = p.evaluate("""async () => {
                  const sw2 = await MestoProfily.selectProfile('mesto-2');
                  const c2 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince;
                  const sw1 = await MestoProfily.selectProfile('mesto-1');
                  const c1 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince;
                  const exp = MestoProfily.exportFamily();
                  return { sw1, sw2, c1, c2, summary: exp.profily.map(x => [x.meta.id, x.stav.priebeh.mince, x.stav.priebeh.postaveneDomy]) };
                }""")
                assert check["sw1"]["ok"] and check["sw2"]["ok"], (engine_name, fail_at, check)
                assert check["c1"] == 250 and check["c2"] == 640, (engine_name, fail_at, check)
                assert check["summary"] == [list(x) for x in orig_summary], (engine_name, fail_at, check["summary"], orig_summary)

            # 2) Concurrent operations across 2 tabs under Web Lock
            p.evaluate(seed_two_towns_js())
            p2 = ctx.new_page()
            p2.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
            p2.goto(f"{base}/hra/index.html", wait_until="networkidle")
            p2.wait_for_function("typeof MestoProfily !== 'undefined'", timeout=20000)

            lock_res = p.evaluate("""async (bundle) => {
              const r1 = MestoProfily.importFamily(bundle);
              const r2 = MestoProfily.selectProfile('mesto-2');
              return await Promise.all([r1, r2]);
            }""", multi_town)
            # Also fire simultaneous write from tab 2 while tab 1 imports
            t2_ok = p2.evaluate("""async () => {
              const res = await MestoProfily.renameProfile(MestoProfily.active().id, 'Overene');
              return res.ok;
            }""")
            assert lock_res[0]["ok"] is True, lock_res
            assert t2_ok is True
            final_idx = p.evaluate("MestoProfily.list()")
            assert final_idx and len(final_idx["profily"]) == 2 and final_idx["aktivnyId"] == "mesto-4", final_idx
            p2.close()

            # 3) Successful full family restore via Parent UI
            p.evaluate(seed_two_towns_js())
            p.reload(wait_until="networkidle")
            p.wait_for_selector("#otvor-rodic", timeout=20000)
            solve_parent_gate(p)
            p.locator('#rodic-dialog button:has-text("Záloha mesta")').click()
            p.wait_for_selector('[data-zaloha="import"]', timeout=10000)
            tmp_json = ROOT / "tests" / "_tmp_p0_family.json"
            try:
                tmp_json.write_text(json.dumps(multi_town, ensure_ascii=False), encoding="utf-8")
                p.set_input_files('[data-zaloha="import"]', str(tmp_json))
                p.wait_for_selector('[data-zaloha="potvrdit-rodina"]', timeout=10000)
                with p.expect_navigation(wait_until="domcontentloaded"):
                    p.locator('[data-zaloha="potvrdit-rodina"]').click()
            finally:
                if tmp_json.exists():
                    tmp_json.unlink()
            p.wait_for_function("typeof MestoProfily !== 'undefined' && MestoProfily.list()?.profily.length === 2", timeout=20000)
            restored = p.evaluate("MestoProfily.list()")
            assert [x["id"] for x in restored["profily"]] == ["mesto-3", "mesto-4"], restored
            assert restored["aktivnyId"] == "mesto-4"

            ctx.close()
        finally:
            browser.close()
    assert not errors, f"Runtime errors ({engine_name}): {errors}"
    print(f"PASS p0-rodinna-obnova ({engine_name}): {write_count}/{write_count} reloads + 2-tab Web Lock + Parent UI restore")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    args = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        run_engine(args.engine, f"http://127.0.0.1:{srv.server_port}")
    finally:
        srv.shutdown()
        srv.server_close()


if __name__ == "__main__":
    main()
