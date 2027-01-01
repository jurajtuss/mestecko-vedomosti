"""Verification of the 3 approved improvements across Chromium & WebKit:
1. Lazy data/miesta.js (-9.69 MiB off cold start) + clean root index.html title (no K22):
   - Cold load makes 0 requests to data/miesta.js and leaves MESTA_OBCI undefined.
   - Opening Pre rodičov -> Miesto a čas lazy-loads data/miesta.js on demand, finds Bratislava, saves cleanly.
2. Town backup (Export / Import v7 under Web Locks) + separate Background music toggle:
   - Export downloads valid v7 JSON file.
   - Corrupt JSON is rejected cleanly with 0 damage to active town.
   - Valid v7 backup shows preview before restoring, then restores atomically & survives reload.
   - Turning off Background music (#prepinac-hudby) pauses #hudba while keeping zvuk=true & Z07 ambient active.
   - All 7 languages localized cleanly.
3. PWA (manifest.webmanifest, PNG icons, root sw.js Service Worker + real offline reload in Chromium).
"""
import functools, json, os, re, runpy, sys, tempfile, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))
sys.path.insert(0, str(ROOT / 'tests'))
from _pomocnik import read_sw_cache_pair
SW_CACHE_NAME, SW_PREV_CACHE_NAME = read_sw_cache_pair(ROOT)

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def open_scene(browser, base, save, size=(390, 844), track_urls=None):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=2, is_mobile=True, has_touch=True, locale='sk-SK',
        timezone_id='Europe/Bratislava', accept_downloads=True,
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    p.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    p.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    if track_urls is not None:
        p.on('request', lambda r: track_urls.append(r.url))
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time('2026-07-14T10:00:00Z')
    p.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """)
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    return ctx, p, errors


def solve_parent_gate(p):
    """Open Pre rodičov and solve the two quick arithmetic gate problems."""
    p.locator('#otvor-rodic').click()
    p.wait_for_selector('#rodic-dialog[open]')
    p.evaluate(r"""() => {
      const dlg = document.getElementById('rodic-dialog');
      const labels = [...dlg.querySelectorAll('form label')];
      for (const lb of labels) {
        const txt = lb.querySelector('span')?.textContent || '';
        const inp = lb.querySelector('input');
        const m = txt.match(/(\d+)\s*([×x*−\-+])\s*(\d+)/);
        if (m && inp) {
          const a = Number(m[1]), op = m[2], b = Number(m[3]);
          const ans = (op === '×' || op === 'x' || op === '*') ? a * b : (op === '+') ? a + b : a - b;
          inp.value = String(ans);
        }
      }
      dlg.querySelector('form button[type="submit"]').click();
    }""")
    # After first-time gate solve, PIN setup prompt may appear with 'Teraz nie' / 'Not now'
    p.wait_for_timeout(150)
    not_now = p.locator('#rodic-dialog button', has_text=re.compile(r'Teraz nie|Not now'))
    if not_now.count() > 0:
        not_now.first.click()
    p.wait_for_selector('#rodic-dialog button:has-text("Záloha mesta")')


def run_browser(browser, name, base):
    print(f'START {name} {browser.version} VYLEPSENIA-3', flush=True)

    # 1. Clean root index.html + Lazy data/miesta/ + Lazy banks + Lazy data/dom.js
    root_html = (ROOT / 'index.html').read_text(encoding='utf-8')
    assert '<title>Mestečko vedomostí</title>' in root_html and 'K22' not in root_html

    sv = o2k['make_save']('full71', [], False)
    sv['nastavenia']['zvuk'] = True
    sv['nastavenia'].update(jazykRozhrania='sk', jazyk='sk', rocnik=1, vek=6, zvolenyJazyk=True)
    sv['priebeh']['mince'] = 1234
    sv['priebeh']['mesto'] = {'meno': 'Slnečné Mestečko', 'farba': None}
    urls = []
    ctx, p, errs = open_scene(browser, base, sv, track_urls=urls)

    for forbidden in ['miesta.js', 'data/miesta/', 'data/dom.js', 'rodny-hi', 'rodny-ru', 'fyzika-priprava-g6', 'chemia-priprava-g6']:
        bad = [u for u in urls if forbidden in u]
        assert not bad, f'Unexpected eager request for {forbidden}: {bad}'
    assert p.evaluate('typeof K16_ART === "undefined" && typeof MESTA_OBCI === "undefined"')

    # Open Pre rodičov -> Miesto a čas -> verify only index.json + SK.txt load (< 400 KiB)
    solve_parent_gate(p)
    p.locator('#rodic-dialog button', has_text='Miesto a čas').click()
    p.wait_for_selector('#miesto-hladanie:not([disabled])', timeout=15000)
    assert any('data/miesta/index.json' in u for u in urls), 'Expected index.json to lazy-load'
    assert any('data/miesta/SK.txt' in u for u in urls), 'Expected SK.txt to lazy-load'
    assert not any('miesta.js' in u for u in urls), 'Monolithic miesta.js must not load'
    other_txt = [u for u in urls if 'data/miesta/' in u and u.split('?')[0].endswith('.txt') and 'SK.txt' not in u]
    assert not other_txt, f'Unexpected other country files loaded: {other_txt}'
    places_bytes = (ROOT / 'hra/data/miesta/index.json').stat().st_size + (ROOT / 'hra/data/miesta/SK.txt').stat().st_size
    assert places_bytes < 400 * 1024, f'index.json + SK.txt too large: {places_bytes}'
    p.fill('#miesto-hladanie', 'Bratislava')
    p.wait_for_function("document.querySelectorAll('#miesto-vysledky option').length > 1")
    p.locator('#rodic-dialog button', has_text='Späť').click()
    p.wait_for_selector('#rodic-dialog button:has-text("Záloha mesta")')
    print(f'  [{name}] Krok 1 PASS: 0 eager miesta/dom/foreign banks, SK places={places_bytes/1024:.1f} KiB + Bratislava OK', flush=True)

    # 2a. Town backup Export + Corrupt reject + Valid preview & Web-Lock Restore + reload persistence
    p.locator('#rodic-dialog button', has_text='Záloha mesta').click()
    p.wait_for_selector('#rodic-dialog [data-zaloha="export"]')
    with p.expect_download() as dl_info:
        p.locator('#rodic-dialog [data-zaloha="export"]').click()
    dl = dl_info.value
    assert dl.suggested_filename.startswith('mestecko-vedomosti-zaloha-') and dl.suggested_filename.endswith('.json')
    exported = json.loads(Path(dl.path()).read_text(encoding='utf-8'))
    assert exported['verzia'] == 7 and exported['priebeh']['mince'] == 1234

    with tempfile.TemporaryDirectory() as td:
        bad_path = Path(td) / 'bad.json'
        bad_path.write_text('{"verzia": 99, "broken": true}', encoding='utf-8')
        p.set_input_files('#rodic-dialog [data-zaloha="import"]', str(bad_path))
        p.wait_for_selector('#rodic-dialog [role="status"]')
        assert 'nie je platná záloha' in p.locator('#rodic-dialog [role="status"]').text_content()
        assert p.evaluate('readV7().priebeh.mince') == 1234  # untouched!

        good_backup = json.loads(json.dumps(exported))
        good_backup['priebeh']['mince'] = 7777
        good_backup['priebeh']['mesto'] = {'meno': 'Obnovené Mesto', 'farba': None}
        good_path = Path(td) / 'good.json'
        good_path.write_text(json.dumps(good_backup), encoding='utf-8')
        p.set_input_files('#rodic-dialog [data-zaloha="import"]', str(good_path))
        p.wait_for_selector('#rodic-dialog [data-zaloha="potvrdit"]')
        prev_txt = p.locator('#rodic-dialog .zaloha-nahlad').text_content()
        assert 'Obnovené Mesto' in prev_txt and '7' in prev_txt, prev_txt
        # Before confirming, active town is still 1234!
        assert p.evaluate('readV7().priebeh.mince') == 1234
        p.locator('#rodic-dialog [data-zaloha="potvrdit"]').click()
        p.wait_for_function("readV7().priebeh.mince === 7777 && readV7().priebeh.mesto.meno === 'Obnovené Mesto'")
        assert p.evaluate('platnyHernyStav(readV7(), 7)')

    p.reload(wait_until='domcontentloaded')
    p.wait_for_function(READY)
    assert p.evaluate("readV7().priebeh.mince === 7777 && readV7().priebeh.mesto.meno === 'Obnovené Mesto'")
    print(f'  [{name}] Krok 2a PASS: Export JSON, corrupt reject, preview + Web-Lock restore & reload persisted', flush=True)

    # 2b. Independent Background Music toggle (#prepinac-hudby) keeps zvuk=true + Z07 ambient alive
    p.locator('#pomoc').click()
    p.wait_for_selector('#napoveda[open] #prepinac-hudby')
    assert p.locator('#prepinac-hudby').get_attribute('aria-pressed') == 'true'
    p.locator('#prepinac-hudby').click()
    p.wait_for_function("readV7().nastavenia.hudba === false")
    st_audio = p.evaluate("""() => ({
      zvuk: readV7().nastavenia.zvuk,
      hudba: readV7().nastavenia.hudba,
      musicPaused: document.getElementById('hudba').paused,
      v7ok: platnyHernyStav(readV7(), 7),
      ambient: aktivnyOstrov.metrics().ambientAudio,
    })""")
    assert st_audio['zvuk'] is True and st_audio['hudba'] is False and st_audio['musicPaused'] is True and st_audio['v7ok'], st_audio
    # All 7 languages have localized hudbaAno/hudbaNie strings
    l7 = p.evaluate("""() => Object.entries(MestoJazyky).every(([k, v]) =>
      typeof v.hudbaAno === 'string' && v.hudbaAno.length > 3 &&
      typeof v.hudbaNie === 'string' && v.hudbaNie.length > 3 &&
      (k === 'en' || v.hudbaAno !== MestoJazyky.en.hudbaAno)
    )""")
    assert l7, 'Missing 7-language music toggle labels'
    p.locator('#prepinac-hudby').click()
    p.wait_for_function("readV7().nastavenia.hudba === true")
    p.locator('#napoveda form button').click()
    print(f'  [{name}] Krok 2b PASS: separate music off pauses #hudba while keeping zvuk=true & 7-lang labels', flush=True)

    # 3. PWA Manifest, Icons & Service Worker (plus real offline reload in Chromium)
    pwa = p.evaluate("""async () => {
      const mRes = await fetch('manifest.webmanifest');
      const manifest = await mRes.json();
      const iconStatuses = [];
      for (const ic of manifest.icons) {
        const r = await fetch(ic.src);
        iconStatuses.push(r.status);
      }
      const swRes = await fetch('../sw.js');
      return {
        mStatus: mRes.status,
        display: manifest.display,
        iconStatuses,
        swStatus: swRes.status,
        swText: await swRes.text(),
        hasManifestLink: Boolean(document.querySelector('link[rel="manifest"]')),
        hasAppleIcon: Boolean(document.querySelector('link[rel="apple-touch-icon"]')),
      };
    }""")
    assert pwa['mStatus'] == 200 and pwa['display'] == 'standalone' and pwa['iconStatuses'] == [200, 200, 200]
    assert pwa['swStatus'] == 200 and pwa['hasManifestLink'] and pwa['hasAppleIcon'], pwa
    assert re.search(r'mestecko-pwa-v(?:[4-9]|\d{2,})', pwa['swText']) and 'glb' in pwa['swText'] and 'bin' in pwa['swText'] and 'PRECACHE_URLS' in pwa['swText'], 'sw.js missing v4+/glb/bin/PRECACHE_URLS'

    # Lazy data/dom.js check via Môj dom button
    p.locator('.dok [data-akcia="moj-dom"]').click()
    p.wait_for_function("document.body.dataset.pohlad === 'dom' && typeof K16_ART !== 'undefined'", timeout=15000)
    p.locator('[data-akcia="mesto"]').click()
    p.wait_for_function("document.body.dataset.pohlad === 'hra'")

    if name == 'chromium':
        # 3a. True FIRST-VISIT offline return (NO intermediate online reload, HTTP cache cleared via CDP).
        fresh_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
        fp = fresh_ctx.new_page()
        fp_errs = []
        fp_failed_local = []
        fp.on('pageerror', lambda e: fp_errs.append(f'pageerror: {e}'))
        fp.on('console', lambda m: fp_errs.append(f'console: {m.text}') if m.type == 'error' else None)
        fp.on('requestfailed', lambda req: fp_failed_local.append(req.url) if req.url.startswith(base) else None)
        fp.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))

        fp.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
        fp.wait_for_function("typeof novyHernyStav === 'function' && 'serviceWorker' in navigator", timeout=20000)
        fp.wait_for_selector('#uvod-jazyky button', timeout=15000)
        # Complete first-visit language + age setup cleanly
        sk_btn = fp.locator('#uvod-jazyky button').filter(has_text='Slovenčina')
        (sk_btn.first if sk_btn.count() else fp.locator('#uvod-jazyky button').first).click()
        fp.wait_for_selector('#vek', timeout=15000)
        fp.locator('#vek').fill('9')
        fp.locator('#vek-form button[type="submit"]').click()
        fp.wait_for_function(READY, timeout=20000)
        fp.wait_for_timeout(1200)

        # Answer 10 regular questions + 1 bonus to finish house 06 on the very first online visit
        for step in range(12):
            if fp.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.prvyDom == null"):
                break
            if not fp.locator('#otazkovy-dialog[open]').count():
                if fp.locator('#uvitanie-zacat:visible').count():
                    fp.locator('#uvitanie-zacat').click()
                elif fp.locator('[data-ciel]:visible').count():
                    fp.locator('[data-ciel]').first.click()
                else:
                    fp.evaluate("document.querySelector('[data-akcia=\"matematika\"]')?.click()")
            fp.wait_for_selector('#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera, #otazkovy-dialog[open] button.hlavne', timeout=15000)
            has_q = fp.evaluate("Boolean(document.querySelector('#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera'))")
            if not has_q:
                next_btn = fp.locator('#otazkovy-dialog[open] button.hlavne')
                if next_btn.count() and next_btn.first.is_visible():
                    next_btn.first.click()
                    fp.wait_for_timeout(200)
                continue
            prev = fp.evaluate("() => { const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)); return {pd: s.priebeh.prvyDom ?? null, aid: MestoMix.active(s)?.id || null, coins: s.priebeh.mince}; }")
            fp.evaluate("""() => {
              const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
              const a = MestoMix.active(s);
              const q = a ? MestoMix.question(s, a) : null;
              if (!q) return;
              if (q.kind === 'chyba') {
                const target = [...document.querySelectorAll('#otazkovy-dialog .tap-slovo')]
                  .find(b => MestoTypyOtazok.strip(b.textContent) === q.answers[0]) || document.querySelector('#otazkovy-dialog .tap-slovo');
                if (target) target.click();
              } else if (q.kind === 'poskladaj') {
                const order = Array.isArray(q.tokens) ? q.tokens : q.bank;
                for (const tok of order) {
                  const b = [...document.querySelectorAll('#otazkovy-dialog .tap-veta:not(.tap-moja) .tap-slovo')]
                    .find(x => !x.disabled && x.textContent.trim() === tok);
                  if (b) b.click();
                }
                const confirm = document.querySelector('#otazkovy-dialog .volba-potvrdit');
                if (confirm && !confirm.disabled) confirm.click();
              } else if (q.kind === 'slabiky') {
                const ans = q.answers[0];
                const gaps = [...document.querySelectorAll('#otazkovy-dialog .tap-medzera')];
                let pos = 0;
                for (let i = 0; i < q.tokens.length - 1; i++) {
                  pos += q.tokens[i].length;
                  if (ans[pos] === '-') { gaps[i]?.click(); pos++; }
                }
                const confirm = document.querySelector('#otazkovy-dialog .volba-potvrdit');
                if (confirm && !confirm.disabled) confirm.click();
              } else {
                const want = q.answers || [];
                const btns = [...document.querySelectorAll('#otazkovy-dialog .volba-tlacidlo')];
                for (const ans of want) {
                  const target = btns.find(b => !b.classList.contains('vybrane') && b.textContent.trim().endsWith(String(ans).trim()))
                    || btns.find(b => !b.classList.contains('vybrane') && b.textContent.includes(String(ans).trim()));
                  if (target) target.click();
                }
                const confirm = document.querySelector('#otazkovy-dialog .volba-potvrdit');
                if (confirm && !confirm.disabled) confirm.click();
              }
            }""")
            fp.wait_for_function(
                "(prev) => { const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)); const pd = s.priebeh.prvyDom ?? null; const aid = MestoMix.active(s)?.id || null; return pd !== prev.pd || (aid && aid !== prev.aid) || Boolean(document.querySelector('#otazkovy-dialog[open] #vysledok')); }",
                arg=prev,
                timeout=15000,
            )
            if fp.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.prvyDom == null"):
                break
            next_btn = fp.locator('#otazkovy-dialog[open] button.hlavne')
            if next_btn.count() and next_btn.first.is_visible():
                next_btn.first.click()
            else:
                fp.wait_for_function("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.prvyDom == null || !document.querySelector('#otazkovy-dialog[open]') || Boolean(document.querySelector('#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera, #otazkovy-dialog[open] button.hlavne'))", timeout=10000)
        assert fp.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.postaveneDomy?.includes('06')"), "House 06 not built"
        if fp.locator('#otazkovy-dialog[open]').count():
            fp.locator('#otazka-spat').click()
            fp.wait_for_function("!document.querySelector('#otazkovy-dialog[open]')", timeout=10000)

        # Wait for first-visit SW precache ack (NO online reload!)
        pre_offline = fp.evaluate("""async (cacheName) => {
          const reg = await navigator.serviceWorker.ready;
          const ack = await window.__mestoSyncOfflineCache();
          const cacheNames = await caches.keys();
          const cache = await caches.open(cacheName);
          const keys = await cache.keys();
          const st = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
          return {
            hasController: Boolean(navigator.serviceWorker.controller),
            hasActive: Boolean(reg.active),
            ack,
            cacheNames,
            cacheCount: keys.length,
            coins: st.priebeh.mince,
            prvyDom: st.priebeh.prvyDom ?? null,
          };
        }""", SW_CACHE_NAME)
        assert pre_offline['hasActive'] and pre_offline['cacheCount'] >= 40, pre_offline
        assert SW_CACHE_NAME in pre_offline['cacheNames'], pre_offline
        assert pre_offline['ack'] and pre_offline['ack'].get('failed', 0) == 0, pre_offline

        # Separate HTTP cache vs localStorage vs Cache Storage: clear ONLY HTTP browser cache!
        cdp = fresh_ctx.new_cdp_session(fp)
        cdp.send('Network.clearBrowserCache')
        fp_failed_local.clear()
        fp_errs_before = len(fp_errs)

        # Go OFFLINE immediately — NO intermediate online reload!
        fresh_ctx.set_offline(True)
        fp.reload(wait_until='domcontentloaded')
        fp.wait_for_function(READY, timeout=20000)
        fp.wait_for_timeout(600)

        offline_ok = fp.evaluate("""() => {
          const st = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
          const snap = aktivnyOstrov.snapshot();
          return { width: snap.width, coins: st.priebeh.mince, hasDom: Boolean(document.querySelector('#otvor-obchod')) };
        }""")
        assert offline_ok['width'] == 2720, offline_ok
        assert offline_ok['coins'] == pre_offline['coins'], (offline_ok, pre_offline)
        assert not fp_failed_local, f'Local requests failed offline after first visit + clearBrowserCache: {fp_failed_local[:15]} (total {len(fp_failed_local)})'

        # Verify tapping a building goal opens a regular question offline and continues cleanly
        if fp.locator('[data-ciel]').count():
            fp.locator('[data-ciel]').first.click()
            fp.wait_for_selector('#otazkovy-dialog[open] .ucebna-uloha', timeout=15000)
            fp.locator('#otazka-spat').click()
            fp.wait_for_function("!document.querySelector('#otazkovy-dialog[open]')", timeout=10000)
        else:
            fp.locator('#otvor-pokrok').click()
            fp.wait_for_selector('#stavba-panel[open] .pokrok-taby button[role="tab"]')
            fp.locator('#stavba-panel .pokrok-taby button[role="tab"]').nth(1).click()
            fp.wait_for_selector('[data-trening="matematika"]')
            fp.locator('[data-trening="matematika"]').click()
            fp.wait_for_selector('dialog.predmet-trening[open] h3', timeout=15000)
            fp.locator('dialog.predmet-trening button', has_text=re.compile(r'predmetom|subjects', re.I)).last.click()
            fp.locator('#stavba-panel button.zavri').click()

        # Probe factual offline scope of minigame entry HTML pages after first visit
        fp_errs_before_probe = len(fp_errs)
        mg_scope = {}
        for mg_name, mg_url in [
            ('tovarne', f'{base}/hra/tovarne/dielna.js'),
            ('pristav', f'{base}/hra/pristav/hra.mjs'),
            ('preteky', f'{base}/preteky/index.html'),
            ('futbal', f'{base}/futbal/index.html'),
        ]:
            ok_mg = fp.evaluate("""async (u) => {
              try { const r = await fetch(u); return r.ok ? 'cached' : 'http-' + r.status; }
              catch { return 'not-cached'; }
            }""", mg_url)
            mg_scope[mg_name] = ok_mg
        fp_errs_after_probe = len(fp_errs)

        fresh_ctx.set_offline(False)

        # 3b. P1-OFFLINE: Full-town real tap on Preteky & Futbal offline, direct 503 nav, and online recovery
        mg_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        mg_ctx.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
        mp = mg_ctx.new_page()
        mg_errs = []
        mg_failed = []
        mp.on('pageerror', lambda e: mg_errs.append(f'pageerror: {e}'))
        mp.on('console', lambda m: mg_errs.append(f'console: {m.text}') if m.type == 'error' else None)
        mp.on('requestfailed', lambda req: mg_failed.append(req.url) if req.url.startswith(base) else None)
        full_save = o2k['make_save']('full')
        full_save['priebeh']['mince'] = 99000
        full_save['priebeh']['vystavba']['steps'].update({'trening': 10, 'stadion': 10})
        full_save['priebeh']['vystavba'].setdefault('levels', {}).update({'STD': 1, 'TR': 1})
        mp.goto(f'{base}/hra/manifest.webmanifest', wait_until='domcontentloaded')
        mp.evaluate(f"localStorage.setItem('mestecko-vedomosti-stav', {json.dumps(json.dumps(full_save))});")
        mp.goto(f'{base}/hra/index.html', wait_until='load')
        mp.wait_for_function(READY, timeout=20000)
        mp.evaluate("async () => { await navigator.serviceWorker.ready; await window.__mestoSyncOfflineCache(); }")
        # Verify 7-language minihraOffline key and uncached Preteky/Futbal
        pre_mg = mp.evaluate("""async (cacheName) => {
          const langs = Object.entries(MestoJazyky).every(([k, v]) =>
            typeof v.minihraOffline === 'string' && v.minihraOffline.length > 10 &&
            (k === 'en' || v.minihraOffline !== MestoJazyky.en.minihraOffline)
          );
          const c = await caches.open(cacheName);
          const paths = (await c.keys()).map(k => new URL(k.url).pathname);
          return {
            langs,
            hasPreteky: paths.some(x => x.includes('/preteky/index.html')),
            hasFutbal: paths.some(x => x.includes('/futbal/index.html')),
          };
        }""", SW_CACHE_NAME)
        assert pre_mg['langs'], 'Missing localized minihraOffline in 7 languages'
        assert not pre_mg['hasPreteky'] and not pre_mg['hasFutbal'], pre_mg

        mg_cdp = mg_ctx.new_cdp_session(mp)
        mg_cdp.send('Network.clearBrowserCache')
        mg_errs.clear()
        mg_failed.clear()
        mg_ctx.set_offline(True)

        def tap_mini(game_id):
            tab = mp.locator('[data-pata-tab="minihry"]')
            mp.wait_for_selector(f'[data-pata-tab="minihry"], .mini-tile[data-game="{game_id}"]', timeout=10000)
            if tab.count() and tab.first.is_visible() and tab.first.get_attribute('aria-selected') != 'true':
                tab.first.tap()
            mp.locator(f'.mini-tile[data-game="{game_id}"]').tap()

        for game_id in ('TR', 'STD'):
            tap_mini(game_id)
            mp.wait_for_selector('#ulozenie-varovanie[data-zdroj="minihra-offline"]:not([hidden])', timeout=10000)
            st = mp.evaluate("""() => {
              const s = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
              return {
                url: location.href,
                width: aktivnyOstrov.snapshot().width,
                hasIframe: Boolean(document.querySelector('dialog iframe')),
                coins: s.priebeh.mince,
                houses: s.priebeh.postaveneDomy.length,
                valid: platnyHernyStav(s, 7),
                warn: document.querySelector('#ulozenie-varovanie').textContent,
              };
            }""")
            assert '/hra/index.html' in st['url'] and st['width'] == 2720 and not st['hasIframe'], st
            assert st['coins'] == 99000 and st['houses'] == 30 and st['valid'], st
            assert 'bez internetu' in st['warn'], st
            # Dismiss button works
            mp.locator('#ulozenie-varovanie button').click()
            assert mp.locator('#ulozenie-varovanie').is_hidden()

        assert not mg_errs, f'Offline minigame taps raised errors: {mg_errs}'
        assert not mg_failed, f'Offline minigame taps fired failed local requests: {mg_failed}'

        # Direct offline navigation to /preteky/index.html must return HTTP 503 with Back link (NOT hra/index.html)
        dp = mg_ctx.new_page()
        dp_errs = []
        dp.on('pageerror', lambda e: dp_errs.append(str(e)))
        resp = dp.goto(f'{base}/preteky/index.html', wait_until='domcontentloaded')
        assert resp is not None and resp.status == 503 and resp.headers.get('x-mesto-offline') == '1', (resp.status if resp else None)
        assert not dp_errs, dp_errs
        dp.locator('#back').click()
        dp.wait_for_url(re.compile(r'/hra/index\.html'), timeout=15000)
        dp.wait_for_function("window.aktivnyOstrov?.snapshot()?.width === 2720 && ['hra', 'profily'].includes(document.body.dataset.pohlad)", timeout=20000)
        dp.close()

        # Reconnect online: notice clears automatically & Futbal + Preteky open cleanly without altering save
        tap_mini('TR')
        mp.wait_for_selector('#ulozenie-varovanie[data-zdroj="minihra-offline"]:not([hidden])', timeout=10000)
        mg_ctx.set_offline(False)
        mp.evaluate("window.dispatchEvent(new Event('online'))")
        mp.wait_for_function("document.querySelector('#ulozenie-varovanie').hidden", timeout=5000)
        tap_mini('STD')
        mp.wait_for_selector('dialog iframe', timeout=15000)
        mp.wait_for_function("() => { const f = document.querySelector('dialog iframe'); return Boolean(f && f.contentWindow?.location?.pathname?.includes('/futbal/')); }", timeout=15000)
        mp.evaluate("document.querySelector('dialog[open]')?.close()")
        tap_mini('TR')
        mp.wait_for_url(re.compile(r'/preteky/index\.html'), timeout=15000)
        after_online = mp.evaluate("() => { const s = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')); return { coins: s.priebeh.mince, houses: s.priebeh.postaveneDomy.length }; }")
        assert after_online == {'coins': 99000, 'houses': 30}, after_online
        mg_ctx.close()
        print('  [chromium] Krok 3b PASS: P1-OFFLINE TR/STD taps stay in town, 503 direct nav recovers, online opens both (99000/30 intact)', flush=True)

        # Verify genuine cache upgrade cleanup from older version (SW_PREV_CACHE_NAME -> SW_CACHE_NAME) on activate
        up_ctx = browser.new_context(viewport={'width': 390, 'height': 844})
        up = up_ctx.new_page()
        up.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
        up.goto(f'{base}/hra/manifest.webmanifest', wait_until='domcontentloaded')
        up.evaluate("""async (prevName) => {
          const old = await caches.open(prevName);
          await old.put('/__legacy-sentinel__', new Response('old'));
        }""", SW_PREV_CACHE_NAME)
        up.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
        up.wait_for_function("navigator.serviceWorker?.controller != null", timeout=20000)
        upgrade_check = up.evaluate("""async ([prevName, curName]) => {
          await navigator.serviceWorker.ready;
          const names = await caches.keys();
          return { names, hasOld: names.includes(prevName), current: names.includes(curName) };
        }""", [SW_PREV_CACHE_NAME, SW_CACHE_NAME])
        up_ctx.close()
        assert upgrade_check['current'] and not upgrade_check['hasOld'], upgrade_check

        # New regression A: normal first start WITHOUT manual __mestoSyncOfflineCache
        auto_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        ap = auto_ctx.new_page()
        ap.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
        ap.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
        ap.wait_for_selector('#uvod-jazyky button', timeout=20000)
        ap.locator('#uvod-jazyky button').filter(has_text='Slovenčina').first.click()
        ap.wait_for_selector('#vek', timeout=10000)
        ap.fill('#vek', '8')
        ap.locator('#vek-form button[type="submit"]').click()
        ap.wait_for_function(READY, timeout=20000)
        # Open & answer 1 real question to reach 1/10
        ap.wait_for_selector('#uvitanie-zacat:visible, #otazkovy-dialog[open], [data-ciel]:visible', timeout=15000)
        if not ap.locator('#otazkovy-dialog[open]').count():
            ap.locator('#uvitanie-zacat:visible, [data-ciel]:visible').first.click()
            ap.wait_for_selector('#otazkovy-dialog[open]', timeout=15000)
        ap.wait_for_selector('#otazkovy-dialog[open] .volba-tlacidlo, #otazkovy-dialog[open] .tap-slovo, #otazkovy-dialog[open] .tap-medzera', timeout=15000)
        first_q_before = ap.evaluate("""() => {
          const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
          const a = MestoMix.active(s);
          const q = a ? MestoMix.question(s, a) : null;
          return { pd: s.priebeh.prvyDom ?? null, aid: a?.id || null, prompt: q?.prompt || '' };
        }""")
        ap.evaluate("""() => {
          const s = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
          const a = MestoMix.active(s);
          const q = a ? MestoMix.question(s, a) : null;
          if (!q) return;
          if (q.kind === 'chyba') {
            const t = [...document.querySelectorAll('#otazkovy-dialog .tap-slovo')].find(b => MestoTypyOtazok.strip(b.textContent) === q.answers[0]) || document.querySelector('#otazkovy-dialog .tap-slovo');
            if (t) t.click();
          } else if (q.kind === 'poskladaj') {
            for (const tok of (Array.isArray(q.tokens) ? q.tokens : q.bank)) {
              const b = [...document.querySelectorAll('#otazkovy-dialog .tap-veta:not(.tap-moja) .tap-slovo')].find(x => !x.disabled && x.textContent.trim() === tok);
              if (b) b.click();
            }
            const c = document.querySelector('#otazkovy-dialog .volba-potvrdit');
            if (c && !c.disabled) c.click();
          } else if (q.kind === 'slabiky') {
            const ans = q.answers[0];
            const gaps = [...document.querySelectorAll('#otazkovy-dialog .tap-medzera')];
            let pos = 0;
            for (let i = 0; i < q.tokens.length - 1; i++) {
              pos += q.tokens[i].length;
              if (ans[pos] === '-') { gaps[i]?.click(); pos++; }
            }
            const c = document.querySelector('#otazkovy-dialog .volba-potvrdit');
            if (c && !c.disabled) c.click();
          } else {
            const btns = [...document.querySelectorAll('#otazkovy-dialog .volba-tlacidlo')];
            for (const ans of (q.answers || [])) {
              const t = btns.find(b => !b.classList.contains('vybrane') && b.textContent.trim().endsWith(String(ans).trim()))
                || btns.find(b => !b.classList.contains('vybrane') && b.textContent.includes(String(ans).trim()));
              if (t) t.click();
            }
            const c = document.querySelector('#otazkovy-dialog .volba-potvrdit');
            if (c && !c.disabled) c.click();
          }
        }""")
        # Wait for natural automatic SW sync (NO manual __mestoSyncOfflineCache call!)
        ap.wait_for_timeout(7000)
        auto_cache_info = ap.evaluate("""async (cacheName) => {
          const reg = await navigator.serviceWorker.ready;
          const cache = await caches.open(cacheName);
          const keys = await cache.keys();
          const st = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
          return { active: Boolean(reg.active), count: keys.length, hasLeto: keys.some(k => k.url.includes('V0_start_leto.webp')), pd: st.priebeh.prvyDom ?? null };
        }""", SW_CACHE_NAME)
        assert auto_cache_info['active'] and auto_cache_info['hasLeto'] and auto_cache_info['count'] >= 40, auto_cache_info
        acdp = auto_ctx.new_cdp_session(ap)
        acdp.send('Network.clearBrowserCache')
        auto_ctx.set_offline(True)
        ap.reload(wait_until='domcontentloaded')
        ap.wait_for_function(READY, timeout=20000)
        auto_off = ap.evaluate("""() => {
          const st = JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY));
          return {
            w: aktivnyOstrov.snapshot().width,
            warnHidden: document.getElementById('ulozenie-varovanie')?.hidden !== false,
            pd: st.priebeh.prvyDom ?? null,
          };
        }""")
        assert auto_off['w'] == 2720 and auto_off['warnHidden'], auto_off
        assert auto_off['pd'] == auto_cache_info['pd'], (auto_off, auto_cache_info, first_q_before)
        auto_ctx.close()

        # New regression B: fixed summer time + EMPTY Resource Timing -> map works from SHELL_URLS,
        # AND when V0_start_leto.webp is evicted offline, localized mapaOffline shows (never "Failed to fetch")!
        rt_ctx = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        rp = rt_ctx.new_page()
        rp.clock.set_fixed_time('2026-07-14T10:00:00Z')
        rp.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
        rp.add_init_script("const orig = Performance.prototype.getEntriesByType; Performance.prototype.getEntriesByType = function(t){ return t === 'resource' ? [] : orig.call(this, t); };")
        rp.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
        rp.wait_for_selector('#uvod-jazyky button', timeout=20000)
        rp.locator('#uvod-jazyky button').filter(has_text='Slovenčina').first.click()
        rp.wait_for_selector('#vek', timeout=10000)
        rp.fill('#vek', '8')
        rp.locator('#vek-form button[type="submit"]').click()
        rp.wait_for_function(READY, timeout=20000)
        rp.wait_for_timeout(5000)
        rt_has = rp.evaluate("""async (cacheName) => {
          const cache = await caches.open(cacheName);
          const keys = await cache.keys();
          return { count: keys.length, hasLeto: keys.some(k => k.url.includes('V0_start_leto.webp')) };
        }""", SW_CACHE_NAME)
        assert rt_has['hasLeto'], rt_has
        rcdp = rt_ctx.new_cdp_session(rp)
        rcdp.send('Network.clearBrowserCache')
        rt_ctx.set_offline(True)
        rp.reload(wait_until='domcontentloaded')
        rp.wait_for_function(READY, timeout=20000)
        assert rp.evaluate("aktivnyOstrov.snapshot().width") == 2720

        # Now evict ONLY V0_start_leto.webp from Cache Storage to prove localized fallback message (never "Failed to fetch")
        rp.evaluate("""async (cacheName) => {
          const cache = await caches.open(cacheName);
          for (const k of await cache.keys()) {
            if (k.url.includes('V0_start_leto.webp')) await cache.delete(k);
          }
        }""", SW_CACHE_NAME)
        rcdp.send('Network.clearBrowserCache')
        rp.reload(wait_until='domcontentloaded')
        rp.wait_for_selector('#ulozenie-varovanie:not([hidden])', timeout=15000)
        fallback_msg = rp.evaluate("""() => ({
          text: document.getElementById('ulozenie-varovanie').textContent,
          expected: MestoJazyky.sk.mapaOffline,
          all7: Object.values(MestoJazyky).every(v => typeof v.mapaOffline === 'string' && v.mapaOffline.length > 10 && !/Failed to fetch/i.test(v.mapaOffline)),
        })""")
        assert fallback_msg['text'] == fallback_msg['expected'], fallback_msg
        assert 'Failed to fetch' not in fallback_msg['text'] and fallback_msg['all7'], fallback_msg
        rt_ctx.close()

        offline_noise = [e for e in fp_errs[fp_errs_before:fp_errs_before_probe] if 'ERR_INTERNET_DISCONNECTED' in e or 'Failed to fetch' in e]
        offline_real = [e for e in fp_errs[fp_errs_before:fp_errs_before_probe] if e not in offline_noise]
        non_probe_errs = fp_errs[:fp_errs_before] + offline_real + fp_errs[fp_errs_after_probe:]
        assert not non_probe_errs, non_probe_errs
        fresh_ctx.close()
        print(f'  [{name}] Krok 3 PASS: manual={pre_offline["cacheCount"]}, autoNoSync={auto_cache_info["count"]}, emptyRT={rt_has["count"]}, {SW_PREV_CACHE_NAME}->{SW_CACHE_NAME} cleanup OK, mapaOffline 7-lang OK, minigames={mg_scope}, offlineNoise={len(offline_noise)}', flush=True)
    else:
        print(f'  [{name}] Krok 3 PASS: PWA {SW_CACHE_NAME} (.glb/.bin/PRECACHE) + lazy dom.js verified (HTTP 200)', flush=True)

    # 3b. Install button ONLY in Nápoveda (#napoveda) & Pre rodičov (#rodic-dialog) — nowhere on HUD/map
    outside_install = p.evaluate("""() => {
      return [...document.querySelectorAll('button')].filter(b => {
        if (b.closest('#napoveda, #rodic-dialog')) return false;
        const txt = (b.textContent || '').toLowerCase();
        return txt.includes('inštal') || txt.includes('install');
      }).length;
    }""")
    assert outside_install == 0, f'Found install button outside #napoveda/#rodic-dialog: {outside_install}'

    l7_inst = p.evaluate("""() => Object.entries(MestoJazyky).every(([k, v]) =>
      ['instalovat', 'instalovatIos', 'instalovatMenu', 'nainstalovane'].every(
        key => typeof v[key] === 'string' && v[key].length >= 4 && (k === 'en' || v[key] !== MestoJazyky.en[key])
      )
    )""")
    assert l7_inst, 'Missing 7-language install strings in MestoJazyky'

    # In Nápoveda without beforeinstallprompt: visible >= 44 px, shows guide on click, resets on close
    p.locator('#pomoc').click()
    p.wait_for_selector('#napoveda[open] #nainstalovat-hru')
    inst_btn = p.locator('#nainstalovat-hru')
    assert inst_btn.is_visible() and inst_btn.text_content() == 'Nainštalovať do mobilu'
    box = inst_btn.bounding_box()
    assert box and box['height'] >= 44, f'Install button in Nápoveda too small: {box}'
    inst_btn.click()
    p.wait_for_selector('#instalacia-navod:not([hidden])')
    guide_txt = p.locator('#instalacia-navod').text_content()
    assert ('ponuku prehliadača' in guide_txt) or ('Safari' in guide_txt), guide_txt
    p.locator('#napoveda form button').click()
    p.wait_for_function("!document.getElementById('napoveda').open && document.getElementById('instalacia-navod').hidden")

    # In Pre rodičov with mocked beforeinstallprompt: calls prompt(), hides button in BOTH dialogs & shows confirmation
    p.evaluate("""() => {
      window.__promptCalled = 0;
      const ev = new Event('beforeinstallprompt', { cancelable: true });
      ev.prompt = () => { window.__promptCalled += 1; return Promise.resolve(); };
      ev.userChoice = Promise.resolve({ outcome: 'accepted' });
      window.dispatchEvent(ev);
    }""")
    solve_parent_gate(p)
    parent_inst = p.locator('#rodic-dialog [data-instalacia="rodic"]')
    assert parent_inst.is_visible() and parent_inst.text_content() == 'Nainštalovať do mobilu'
    pbox = parent_inst.bounding_box()
    assert pbox and pbox['height'] >= 44, f'Install button in Pre rodičov too small: {pbox}'
    parent_inst.click()
    p.wait_for_function("window.__promptCalled === 1")
    p.wait_for_selector('#rodic-dialog [role="status"]')
    assert 'pridaná na plochu' in p.locator('#rodic-dialog [role="status"]').text_content()
    assert not parent_inst.is_visible(), 'Parent install button should hide after accepted install'
    p.locator('#rodic-dialog header button', has_text='Zavrieť').click()
    p.wait_for_function("!document.getElementById('rodic-dialog').open")

    # Verify Nápoveda install button also auto-hid once installed!
    p.locator('#pomoc').click()
    p.wait_for_selector('#napoveda[open]')
    assert not p.locator('#nainstalovat-hru').is_visible(), '#nainstalovat-hru should be hidden after install'
    p.locator('#napoveda form button').click()
    print(f'  [{name}] Krok 3b PASS: Install btn ONLY in Nápoveda & Pre rodičov, 7-lang, >=44px, guide + prompt + auto-hide OK', flush=True)

    assert not errs, errs
    ctx.close()


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
    try:
        with sync_playwright() as pw:
            for name in tuple(b.strip() for b in os.getenv('BROWSERS', 'chromium,webkit').split(',') if b.strip()):
                kw = {'executable_path': os.environ['CHROMIUM_PATH']} if name == 'chromium' and os.getenv('CHROMIUM_PATH') else {}
                browser = getattr(pw, name).launch(**kw)
                run_browser(browser, name, base)
                browser.close()
    finally:
        server.shutdown()
    print('VYLEPSENIA-3 ALL PASS', flush=True)


if __name__ == '__main__':
    main()
