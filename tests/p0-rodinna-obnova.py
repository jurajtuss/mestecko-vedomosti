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


def run_per_write_failure_suite(p, engine_name, op_name, seed_fn, op_js, arg, expected_check_js, expect_has_index=True):
    p.evaluate(seed_fn)
    write_count = p.evaluate(f"""async (arg) => {{
      const orig = Storage.prototype.setItem;
      let n = 0;
      Storage.prototype.setItem = function(k, v) {{ if (this === localStorage) n++; return orig.call(this, k, v); }};
      try {{
        const res = await ({op_js})(arg);
        if (!res || !res.ok) throw new Error('Probe op failed for {op_name}: ' + JSON.stringify(res));
        return n;
      }} finally {{
        Storage.prototype.setItem = orig;
      }}
    }}""", arg)
    assert write_count >= 1, f"Expected >=1 writes for {op_name}, got {write_count}"

    for fail_at in range(1, write_count + 1):
        p.evaluate(seed_fn)
        res = p.evaluate(f"""async ([arg, failAt]) => {{
          const orig = Storage.prototype.setItem;
          let n = 0;
          Storage.prototype.setItem = function(k, v) {{
            if (this === localStorage) {{
              n++;
              if (n === failAt) {{
                throw new DOMException('QuotaExceededError', 'QuotaExceededError');
              }}
            }}
            return orig.call(this, k, v);
          }};
          try {{ return await ({op_js})(arg); }}
          finally {{ Storage.prototype.setItem = orig; }}
        }}""", [arg, fail_at])
        assert res == {"ok": False, "reason": "storage"}, (engine_name, op_name, fail_at, res)

        p.reload(wait_until="networkidle")
        p.wait_for_function("typeof MestoProfily !== 'undefined' && window.aktivnyOstrov?.snapshot()?.width === 2720", timeout=20000)
        ok_info = p.evaluate(expected_check_js)
        assert ok_info["ok"], (engine_name, op_name, fail_at, ok_info)
    return write_count


def seed_single_fresh_town_js():
    return """() => {
      const s = novyHernyStav();
      Object.assign(s.nastavenia, { jazyk: 'sk', jazykRozhrania: 'sk', zvolenyJazyk: true, vek: 8, rocnik: 3 });
      s.priebeh = {
        mince: 250, hviezdy: 250, postaveneDomy: ['06', '01', '02'], mesto: { meno: 'Anna' },
        vystavba: {
          steps: { domy: 2, auto: 0, tovarne: 0, draha: 0, stadion: 0 },
          partial: {}, district: {}, levels: {}, land: [], carUp: 0, permitsUsed: 0, vouchersUsed: 0,
          grade: 'lower',
          tasks: { math: 0, factory: 0, chemistry: 0, repeats: 0, fixes: 0, streak: 0, runs: 0, badges: [] },
          subjects: {},
        },
      };
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem(KLUC_ULOZENIA_HRY, JSON.stringify(s));
      return true;
    }"""


def test_real_chromium_quota(p):
    """Trigger genuine Chromium QuotaExceededError WITHOUT mocking Storage.prototype.setItem."""
    def fill_to_spare(spare_chars):
        return p.evaluate("""(spare) => {
          localStorage.removeItem('_qa_quota_pad');
          const fit = (len) => {
            try {
              localStorage.setItem('_qa_quota_pad', 'x'.repeat(len));
              return true;
            } catch {
              return false;
            }
          };
          let lo = 0, hi = 1;
          while (fit(hi) && hi < 20_000_000) hi *= 2;
          while (lo < hi) {
            const mid = Math.floor((lo + hi + 1) / 2);
            if (fit(mid)) lo = mid; else hi = mid - 1;
          }
          const target = Math.max(0, lo - spare);
          localStorage.setItem('_qa_quota_pad', 'x'.repeat(target));
          return { maxPad: lo, pad: target, spare };
        }""", spare_chars)

    # 1) selectProfile('mesto-2') with two towns — sweep tight spares so real quota fails mid-transaction
    hit_select = 0
    for spare in (0, 15, 60, 200, 600, 1200, 2000):
        p.evaluate(seed_two_towns_js())
        fill_to_spare(spare)
        res = p.evaluate("() => MestoProfily.selectProfile('mesto-2')")
        p.evaluate("localStorage.removeItem('_qa_quota_pad')")
        if not res["ok"]:
            assert res == {"ok": False, "reason": "storage"}, res
            hit_select += 1
            p.reload(wait_until="networkidle")
            p.wait_for_function("typeof MestoProfily !== 'undefined' && window.aktivnyOstrov?.snapshot()?.width === 2720", timeout=20000)
            chk = p.evaluate("""async () => {
              const s2 = await MestoProfily.selectProfile('mesto-2');
              const c2 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince;
              const h2 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.postaveneDomy.length;
              const s1 = await MestoProfily.selectProfile('mesto-1');
              const c1 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince;
              const h1 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.postaveneDomy.length;
              const exp = MestoProfily.exportFamily();
              return { s1, s2, c1, c2, h1, h2, exp: exp.profily.map(x => [x.meta.id, x.stav.priebeh.mince, x.stav.priebeh.postaveneDomy.length]) };
            }""")
            assert chk["c1"] == 250 and chk["h1"] == 3 and chk["c2"] == 640 and chk["h2"] == 5, (spare, chk)
            assert chk["exp"] == [["mesto-1", 250, 3], ["mesto-2", 640, 5]], (spare, chk)
    assert hit_select >= 1, "Expected at least one genuine QuotaExceededError for selectProfile"

    # 2) createProfile from 2 towns — sweep tight spares so real quota fails after partial writes
    hit_create2 = 0
    for spare in (0, 200, 1200, 2500, 3500, 4500):
        p.evaluate(seed_two_towns_js())
        fill_to_spare(spare)
        res = p.evaluate("() => MestoProfily.createProfile({ meno: 'Eva', avatar: '🐱', jazykRozhrania: 'sk', vek: 7, rocnik: 2 })")
        p.evaluate("localStorage.removeItem('_qa_quota_pad')")
        if not res["ok"]:
            assert res == {"ok": False, "reason": "storage"}, res
            hit_create2 += 1
            p.reload(wait_until="networkidle")
            p.wait_for_function("typeof MestoProfily !== 'undefined' && window.aktivnyOstrov?.snapshot()?.width === 2720", timeout=20000)
            chk = p.evaluate("""async () => {
              const exp = MestoProfily.exportFamily();
              const s2 = await MestoProfily.selectProfile('mesto-2');
              const c2 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince;
              const s1 = await MestoProfily.selectProfile('mesto-1');
              const c1 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.mince;
              return { s1, s2, c1, c2, exp: exp.profily.map(x => [x.meta.id, x.stav.priebeh.mince, x.stav.priebeh.postaveneDomy.length]) };
            }""")
            assert chk["c1"] == 250 and chk["c2"] == 640, (spare, chk)
            assert chk["exp"] == [["mesto-1", 250, 3], ["mesto-2", 640, 5]], (spare, chk)
    assert hit_create2 >= 1, "Expected at least one genuine QuotaExceededError for createProfile (2 towns)"

    # 3) createProfile from 1 fresh valid profile (Anna 250 coins, NO index key)
    hit_create1 = 0
    for spare in (0, 500, 1500, 2500, 3500, 4500, 5500):
        p.evaluate(seed_single_fresh_town_js())
        fill_to_spare(spare)
        res = p.evaluate("() => MestoProfily.createProfile({ meno: 'Eva', avatar: '🐱', jazykRozhrania: 'sk', vek: 7, rocnik: 2 })")
        p.evaluate("localStorage.removeItem('_qa_quota_pad')")
        if not res["ok"]:
            assert res == {"ok": False, "reason": "storage"}, res
            hit_create1 += 1
            p.reload(wait_until="networkidle")
            p.wait_for_function("typeof MestoProfily !== 'undefined' && window.aktivnyOstrov?.snapshot()?.width === 2720", timeout=20000)
            chk = p.evaluate("""() => {
              const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
              return { mince: s.priebeh.mince, domy: s.priebeh.postaveneDomy.length, meno: s.priebeh.mesto.meno };
            }""")
            assert chk["mince"] == 250 and chk["domy"] == 3 and chk["meno"] == "Anna", (spare, chk)
    assert hit_create1 >= 1, "Expected at least one genuine QuotaExceededError for createProfile (1 fresh town)"
    return (hit_select, hit_create2, hit_create1)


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

            check_two_towns_js = """async () => {
              const idx = MestoProfily.list();
              if (!idx || idx.profily.length !== 2) return { ok: false, reason: 'idx', idx };
              const expBefore = MestoProfily.exportFamily();
              const sw2 = await MestoProfily.selectProfile('mesto-2');
              const s2 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
              const sw1 = await MestoProfily.selectProfile('mesto-1');
              const s1 = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
              const expAfter = MestoProfily.exportFamily();
              const sum = e => (e?.profily || []).map(x => [x.meta.id, x.stav.priebeh.mince, x.stav.priebeh.postaveneDomy.join(',')]);
              const expected = [['mesto-1', 250, '06,01,02'], ['mesto-2', 640, '06,01,02,03,04']];
              const ok = sw1.ok && sw2.ok && s1.priebeh.mince === 250 && s2.priebeh.mince === 640 &&
                JSON.stringify(sum(expBefore)) === JSON.stringify(expected) &&
                JSON.stringify(sum(expAfter)) === JSON.stringify(expected);
              return { ok, sumBefore: sum(expBefore), sumAfter: sum(expAfter), c1: s1.priebeh.mince, c2: s2.priebeh.mince };
            }"""

            check_single_fresh_js = """() => {
              const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
              const idx = MestoProfily.list();
              const exp = MestoProfily.exportFamily();
              // Note: reload may trigger silent bootstrap migration for a valid 1-town save with no index,
              // so accept either no-index OR single-profile Anna with 250 coins and 3 houses.
              const okTown = s && s.priebeh.mince === 250 && s.priebeh.postaveneDomy.length === 3 && s.priebeh.mesto.meno === 'Anna';
              const okIdx = !idx || (idx.profily.length === 1 && idx.profily[0].mince === 250);
              const okExp = !exp || (exp.profily.length === 1 && exp.profily[0].stav.priebeh.mince === 250 && exp.profily[0].stav.priebeh.postaveneDomy.length === 3);
              return { ok: Boolean(okTown && okIdx && okExp), mince: s?.priebeh?.mince, domy: s?.priebeh?.postaveneDomy?.length, idxLen: idx?.profily?.length || 0, idx0: idx?.profily?.[0] || null };
            }"""

            # 1) Force failure of EACH individual localStorage write index across all profile ops
            c_imp = run_per_write_failure_suite(p, engine_name, "importFamily", seed_two_towns_js(), "b => MestoProfily.importFamily(b)", one_town, check_two_towns_js)
            c_sel = run_per_write_failure_suite(p, engine_name, "selectProfile", seed_two_towns_js(), "id => MestoProfily.selectProfile(id)", "mesto-2", check_two_towns_js)
            c_cr2 = run_per_write_failure_suite(p, engine_name, "createProfile-2town", seed_two_towns_js(), "a => MestoProfily.createProfile(a)", {"meno": "Eva", "avatar": "🐱", "jazykRozhrania": "sk", "vek": 7, "rocnik": 2}, check_two_towns_js)
            c_cr1 = run_per_write_failure_suite(p, engine_name, "createProfile-1fresh", seed_single_fresh_town_js(), "a => MestoProfily.createProfile(a)", {"meno": "Eva", "avatar": "🐱", "jazykRozhrania": "sk", "vek": 7, "rocnik": 2}, check_single_fresh_js)
            c_delA = run_per_write_failure_suite(p, engine_name, "deleteProfile-active", seed_two_towns_js(), "id => MestoProfily.deleteProfile(id)", "mesto-1", check_two_towns_js)
            c_delI = run_per_write_failure_suite(p, engine_name, "deleteProfile-inactive", seed_two_towns_js(), "id => MestoProfily.deleteProfile(id)", "mesto-2", check_two_towns_js)

            # 2) Real Chromium QuotaExceededError WITHOUT mocking setItem
            quota_hits = (0, 0, 0)
            if engine_name == "chromium":
                quota_hits = test_real_chromium_quota(p)

            # 3) Successful lifecycle with 1..6 profiles
            p.evaluate(seed_single_fresh_town_js())
            life = p.evaluate("""async () => {
              const ids = [];
              const r1 = await MestoProfily.createProfile({ meno: 'P2', avatar: '🦉', jazykRozhrania: 'en', vek: 8, rocnik: 3 });
              if (!r1.ok) return { ok: false, step: 'c2', r1 };
              // After first create from unindexed Anna, there should be 2 profiles (Anna + P2)
              if (MestoProfily.list().profily.length !== 2) return { ok: false, step: 'len2' };
              for (let i = 3; i <= 6; i++) {
                const r = await MestoProfily.createProfile({ meno: 'P' + i, avatar: '🐼', jazykRozhrania: 'sk', vek: 7 + (i % 3), rocnik: 2 + (i % 3) });
                if (!r.ok) return { ok: false, step: 'c' + i, r };
                ids.push(r.id);
              }
              const list6 = MestoProfily.list();
              if (list6.profily.length !== 6) return { ok: false, step: 'len6', list6 };
              const over = await MestoProfily.createProfile({ meno: 'P7', avatar: '🦁', jazykRozhrania: 'sk', vek: 9, rocnik: 4 });
              if (over.ok || over.reason !== 'limit') return { ok: false, step: 'limit', over };
              const ren = await MestoProfily.renameProfile(list6.aktivnyId, 'Premenovany');
              if (!ren.ok || ren.profile.meno !== 'Premenovany') return { ok: false, step: 'ren', ren };
              const sw = await MestoProfily.selectProfile(list6.profily[0].id);
              if (!sw.ok) return { ok: false, step: 'sw', sw };
              // Delete active first, then remaining until 1 left
              while (MestoProfily.list().profily.length > 1) {
                const cur = MestoProfily.list().aktivnyId;
                const d = await MestoProfily.deleteProfile(cur);
                if (!d.ok) return { ok: false, step: 'del', cur, d };
              }
              const last = MestoProfily.list().profily[0].id;
              const failLast = await MestoProfily.deleteProfile(last);
              if (failLast.ok || failLast.reason !== 'last') return { ok: false, step: 'last', failLast };
              const exp = MestoProfily.exportFamily();
              return { ok: exp?.profily?.length === 1 && list6.profily.length === 6 };
            }""")
            assert life["ok"], (engine_name, life)

            # 4) TRUE concurrent operations across 2 separate tabs under Web Lock ('mestecko-vedomosti-stav')
            p.evaluate(seed_two_towns_js())
            p2 = ctx.new_page()
            p2.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
            p2.goto(f"{base}/hra/index.html", wait_until="networkidle")
            p2.wait_for_function("typeof MestoProfily !== 'undefined'", timeout=20000)

            # 4a) Mutual exclusion proof: p2 listens first, then p1 holds the real lock 280ms while p2 runs renameProfile
            p2.evaluate("""() => {
              window.__t2Result = null;
              window.__t2Done = new Promise(resolve => {
                const bc = new BroadcastChannel('qa-lock-proof');
                bc.onmessage = async (ev) => {
                  if (ev.data?.type === 'held') {
                    bc.close();
                    const started = performance.timeOrigin + performance.now();
                    const r = await MestoProfily.renameProfile('mesto-1', 'Zamknute');
                    const finished = performance.timeOrigin + performance.now();
                    window.__t2Result = { ok: r.ok, started, finished };
                    resolve(window.__t2Result);
                  }
                };
              });
            }""")
            p.evaluate("""() => {
              window.__t1Events = {};
              const bc = new BroadcastChannel('qa-lock-proof');
              window.__t1Done = navigator.locks.request(KLUC_ULOZENIA_HRY, { mode: 'exclusive' }, async () => {
                window.__t1Events.acquired = performance.timeOrigin + performance.now();
                bc.postMessage({ type: 'held' });
                bc.close();
                await new Promise(r => setTimeout(r, 280));
                window.__t1Events.releasing = performance.timeOrigin + performance.now();
              });
            }""")
            t1_ev = p.evaluate("async () => { await window.__t1Done; return window.__t1Events; }")
            t2_ev = p2.evaluate("async () => await window.__t2Done")
            assert t2_ev and t2_ev["ok"], (engine_name, t1_ev, t2_ev)
            assert t2_ev["finished"] >= t1_ev["releasing"] - 5, (engine_name, "Tab 2 bypassed Web Lock!", t1_ev, t2_ev)

            # 4b) Simultaneous real mutations from 2 tabs triggered at the same instant via BroadcastChannel
            p.evaluate(seed_two_towns_js())
            p.evaluate("""(bundle) => {
              window.__c1 = null;
              const bc = new BroadcastChannel('qa-lock-race');
              bc.onmessage = async (ev) => {
                if (ev.data === 'go') {
                  bc.close();
                  window.__c1 = await MestoProfily.importFamily(bundle);
                }
              };
            }""", multi_town)
            p2.evaluate("""() => {
              window.__c2 = null;
              const bc = new BroadcastChannel('qa-lock-race');
              bc.onmessage = async (ev) => {
                if (ev.data === 'go') {
                  bc.close();
                  window.__c2 = await MestoProfily.selectProfile('mesto-2');
                }
              };
            }""")
            # Fire both tabs simultaneously
            p.evaluate("""() => {
              const bc = new BroadcastChannel('qa-lock-race');
              bc.postMessage('go');
              bc.close();
            }""")
            p.wait_for_function("window.__c1 !== null", timeout=15000)
            p2.wait_for_function("window.__c2 !== null", timeout=15000)
            c1 = p.evaluate("window.__c1")
            c2 = p2.evaluate("window.__c2")
            assert c1["ok"] is True, (engine_name, c1, c2)
            # Depending on winner order: either selectProfile ran first (ok:true) then importFamily replaced,
            # or importFamily ran first then selectProfile('mesto-2') cleanly returned missing.
            assert c2["ok"] is True or c2.get("reason") == "missing", (engine_name, c1, c2)
            final_state = p.evaluate("""() => {
              const idx = MestoProfily.list();
              const exp = MestoProfily.exportFamily();
              const live = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
              return { len: idx?.profily?.length, active: idx?.aktivnyId, expLen: exp?.profily?.length, valid: platnyHernyStav(live, 7) };
            }""")
            assert final_state == {"len": 2, "active": "mesto-4", "expLen": 2, "valid": True}, (engine_name, final_state, c1, c2)
            p2.close()

            # 5) Successful full family restore via Parent UI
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
    print(
        f"PASS p0-rodinna-obnova ({engine_name}): "
        f"imp={c_imp}/{c_imp}, sel={c_sel}/{c_sel}, cr2={c_cr2}/{c_cr2}, cr1={c_cr1}/{c_cr1}, "
        f"delA={c_delA}/{c_delA}, delI={c_delI}/{c_delI}, "
        f"realQuota={quota_hits}, 1-6 profiles OK, 2-tab Web Lock OK, Parent UI restore OK"
    )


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
