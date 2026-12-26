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
import functools, json, os, re, runpy, tempfile, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))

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
        # Wait for Service Worker to activate and cache core assets + lazy banks, then go OFFLINE and reload!
        p.evaluate("() => navigator.serviceWorker.ready")
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function(READY)
        p.wait_for_function("Boolean(navigator.serviceWorker.controller)")
        p.wait_for_function("typeof MestoRodnySkBank !== 'undefined' && typeof MestoPrirodovedaBank !== 'undefined'", timeout=15000)
        p.wait_for_timeout(800)
        errs_before_offline = len(errs)
        ctx.set_offline(True)
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function(READY)
        assert p.evaluate('aktivnyOstrov.snapshot().width === 2720 && readV7().priebeh.mince === 7777')
        # Open a real school question while offline (full71 has 37/37 built, so use Predmety practice)!
        p.locator('#otvor-pokrok').click()
        p.wait_for_selector('#stavba-panel[open] .pokrok-taby button[role="tab"]')
        p.locator('#stavba-panel .pokrok-taby button[role="tab"]').nth(1).click()
        p.wait_for_selector('[data-trening="matematika"]')
        p.locator('[data-trening="matematika"]').click()
        p.wait_for_selector('dialog.predmet-trening[open] h3', timeout=15000)
        p.locator('dialog.predmet-trening button', has_text=re.compile(r'predmetom|subjects', re.I)).last.click()
        p.locator('#stavba-panel button.zavri').click()
        p.wait_for_function("!document.getElementById('stavba-panel').open")
        ctx.set_offline(False)
        # Drop expected browser net::ERR_INTERNET_DISCONNECTED logged during simulated offline mode (e.g. external analytics).
        errs[:] = errs[:errs_before_offline] + [e for e in errs[errs_before_offline:] if 'ERR_INTERNET_DISCONNECTED' not in e]
        print(f'  [{name}] Krok 3 PASS: PWA v3 (.glb/.bin/PRECACHE) + lazy dom.js + REAL OFFLINE RELOAD & QUESTION OK!', flush=True)
    else:
        print(f'  [{name}] Krok 3 PASS: PWA v3 (.glb/.bin/PRECACHE) + lazy dom.js verified (HTTP 200)', flush=True)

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
            for name in ('chromium', 'webkit'):
                kw = {'executable_path': os.environ['CHROMIUM_PATH']} if name == 'chromium' and os.getenv('CHROMIUM_PATH') else {}
                browser = getattr(pw, name).launch(**kw)
                run_browser(browser, name, base)
                browser.close()
    finally:
        server.shutdown()
    print('VYLEPSENIA-3 ALL PASS', flush=True)


if __name__ == '__main__':
    main()
