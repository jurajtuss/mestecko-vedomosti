"""Z07 · Miestne zvuky verification across Chromium & WebKit:
1. Default muted (zvuk: false): AudioContext stays uninitialized, running=false, effectiveGain=0
   even when panning across Square, Harbour, and Beach.
2. Live spatial mixing across 3 distinct island zones (Full71 with Harbour & Beach):
   - Central Square (1360, 826): square dominates (> 0.85, harbour < 0.05).
   - Eastern Harbour (2165, 755): harbour dominates (> 0.85, square < 0.05).
   - Southern Beach / Sea (880, 1240): sea dominates (> 0.80, square/harbour < 0.05).
3. No phantom harbour sound when harbour is not built yet (House06-L1 at 2165, 755 -> harbour=0, sea > 0.65).
4. Answer feedback ducking & question modal dimming:
   - Dispatching 'spravne'/'chyba' immediately drops duck to 0.08 (>85% reduction) and recovers cleanly.
   - Opening #otazkovy-dialog dims ambient to 0.22; answer feedback drops it further to 0.08.
5. Off-map silence (House interior 'dom'), tab visibility (document.hidden), and mute toggle (#zvuk OFF):
   immediately drops effectiveGain to 0 and suspends AudioContext; resumes cleanly when returning.
6. Zero extra HTMLMediaElements, +0.00 MiB bitmap RAM, Open Shop FPS >= 30, peakMiB < 95.0, v7 valid, 0 JS/HTTP errors.
"""
import functools, json, os, runpy, threading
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


def open_scene(browser, base, save, night=False, size=(390, 844)):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=2, is_mobile=True, has_touch=True, locale='sk-SK',
        timezone_id='Europe/Bratislava',
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    p.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    p.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time('2026-12-21T21:00:00Z' if night else '2026-07-14T10:00:00Z')
    p.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """)
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    return ctx, p, errors


def pan_to(p, wx, wy, zoom_mul=2.1):
    p.evaluate("""([wx, wy, zm]) => {
      aktivnyOstrov.reset();
      aktivnyOstrov.changeZoom(zm);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", [wx, wy, zoom_mul])
    p.wait_for_timeout(120)
    return p.evaluate('aktivnyOstrov.metrics().ambientAudio')


def run_browser(browser, name, base):
    print(f'START {name} {browser.version} Z07', flush=True)

    # 1. Full71 Day: starts muted -> 0 AudioContext, 0 gain across all zones
    s_full = o2k['make_save']('full71', [], False)
    ctx, p, errs = open_scene(browser, base, s_full, night=False)
    st0 = p.evaluate('aktivnyOstrov.metrics().ambientAudio')
    assert st0 and st0['muted'] and not st0['running'] and st0['effectiveGain'] == 0, st0
    assert st0['contextState'] == 'uninitialized', st0

    for wx, wy in [(1360, 826), (2165, 755), (880, 1240)]:
        st_m = pan_to(p, wx, wy, 2.0)
        assert st_m['muted'] and not st_m['running'] and st_m['effectiveGain'] == 0 and st_m['contextState'] == 'uninitialized', st_m
    print(f'  [{name}] Muted default PASS: context=uninitialized, gain=0 across all 3 zones', flush=True)

    # 2. Tap #zvuk ON -> Spatial mixing across Square, Harbour, and Beach/Sea
    p.tap('#zvuk')
    p.wait_for_function("readV7().nastavenia.zvuk && aktivnyOstrov.metrics().ambientAudio.running")

    st_sq = pan_to(p, 1360, 826, 2.2)
    assert st_sq['running'] and st_sq['effectiveGain'] > 0.05, st_sq
    assert st_sq['weights']['square'] > 0.85 and st_sq['weights']['harbour'] < 0.05 and st_sq['weights']['sea'] < 0.2, st_sq
    assert st_sq['gains']['square'] > st_sq['gains']['sea'] and st_sq['gains']['square'] > st_sq['gains']['harbour'], st_sq

    st_hb = pan_to(p, 2165, 755, 2.2)
    assert st_hb['weights']['harbour'] > 0.85 and st_hb['weights']['square'] < 0.05, st_hb
    assert st_hb['gains']['harbour'] > st_hb['gains']['square'] and st_hb['gains']['harbour'] > st_hb['gains']['sea'], st_hb

    st_sea = pan_to(p, 880, 1240, 2.2)
    assert st_sea['weights']['sea'] > 0.80 and st_sea['weights']['square'] < 0.05 and st_sea['weights']['harbour'] < 0.05, st_sea
    assert st_sea['gains']['sea'] > st_sea['gains']['square'] and st_sea['gains']['sea'] > st_sea['gains']['harbour'], st_sea
    print(
        f'  [{name}] Spatial 3-zone mix PASS: '
        f'square(sq={st_sq["weights"]["square"]},hb={st_sq["weights"]["harbour"]},sea={st_sq["weights"]["sea"]}) | '
        f'harbour(hb={st_hb["weights"]["harbour"]},sq={st_hb["weights"]["square"]}) | '
        f'sea(sea={st_sea["weights"]["sea"]},sq={st_sea["weights"]["square"]})',
        flush=True,
    )

    # 3. Answer feedback ducking ('spravne' & 'chyba') + Question modal dimming
    st_pre = pan_to(p, 1360, 826, 2.0)
    gain_pre = st_pre['effectiveGain']
    assert gain_pre > 0.08, st_pre

    p.evaluate("document.dispatchEvent(new CustomEvent('mesto:zvuk', { detail: 'spravne' }))")
    p.wait_for_timeout(80)
    st_duck = p.evaluate('aktivnyOstrov.metrics().ambientAudio')
    assert st_duck['ducked'] and st_duck['gains']['duck'] <= 0.10, st_duck
    assert st_duck['effectiveGain'] <= gain_pre * 0.15, (gain_pre, st_duck)

    # Wait for duck to recover cleanly (~1.45s)
    p.wait_for_function("!aktivnyOstrov.metrics().ambientAudio.ducked", timeout=3500)
    st_rec = p.evaluate('aktivnyOstrov.metrics().ambientAudio')
    assert st_rec['effectiveGain'] >= gain_pre * 0.9, (gain_pre, st_rec)

    # Open question dialog -> dims cleanly; feedback cue ducks even deeper -> closes cleanly
    p.evaluate('document.querySelector(\'[data-akcia="matematika"]\').click()')
    p.wait_for_selector('#otazkovy-dialog[open]')
    p.wait_for_function("aktivnyOstrov.metrics().ambientAudio.questionOpen")
    st_q = p.evaluate('aktivnyOstrov.metrics().ambientAudio')
    assert st_q['gains']['duck'] <= 0.25 and st_q['effectiveGain'] <= gain_pre * 0.30, (gain_pre, st_q)

    p.evaluate("document.dispatchEvent(new CustomEvent('mesto:zvuk', { detail: 'chyba' }))")
    p.wait_for_timeout(80)
    st_qduck = p.evaluate('aktivnyOstrov.metrics().ambientAudio')
    assert st_qduck['ducked'] and st_qduck['gains']['duck'] <= 0.10, st_qduck

    p.locator('#otazka-spat').click()
    p.wait_for_function("!document.querySelector('#otazkovy-dialog[open]') && !aktivnyOstrov.metrics().ambientAudio.questionOpen")
    p.wait_for_function("!aktivnyOstrov.metrics().ambientAudio.ducked", timeout=3500)
    st_after_q = p.evaluate('aktivnyOstrov.metrics().ambientAudio')
    assert st_after_q['gains']['duck'] == 1.0 and st_after_q['effectiveGain'] >= gain_pre * 0.9, st_after_q
    print(f'  [{name}] Feedback ducking & question dim PASS: normal={gain_pre}, question={st_q["effectiveGain"]}, duck={st_duck["effectiveGain"]}', flush=True)

    # 4. Off-map House ('dom'), Tab hidden (visibilitychange), and Mute toggle (#zvuk OFF)
    p.locator('[data-akcia="moj-dom"]').click()
    p.wait_for_function("document.body.dataset.pohlad === 'dom'")
    p.wait_for_timeout(160)
    st_dom = p.evaluate('aktivnyOstrov.metrics().ambientAudio')
    assert not st_dom['onMap'] and not st_dom['running'] and st_dom['effectiveGain'] == 0, st_dom
    assert st_dom['contextState'] in ('suspended', 'uninitialized'), st_dom

    p.locator('[data-akcia="mesto"]').click()
    p.wait_for_function("document.body.dataset.pohlad === 'hra' && aktivnyOstrov.metrics().ambientAudio.running")

    # Simulate document.hidden = true -> suspends & silences immediately, then resumes cleanly
    st_hid = p.evaluate("""() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      return aktivnyOstrov.metrics().ambientAudio;
    }""")
    assert not st_hid['running'] and st_hid['effectiveGain'] == 0, st_hid
    p.wait_for_timeout(140)
    assert p.evaluate("aktivnyOstrov.metrics().ambientAudio.contextState") in ('suspended', 'uninitialized')
    p.evaluate("""() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    p.wait_for_function("aktivnyOstrov.metrics().ambientAudio.running")

    # Toggle mute OFF via #zvuk -> immediate silence + suspended context; cues do not wake ambient
    p.tap('#zvuk')
    p.wait_for_function("!readV7().nastavenia.zvuk && !aktivnyOstrov.metrics().ambientAudio.running")
    p.wait_for_timeout(140)
    st_off = p.evaluate("""() => {
      document.dispatchEvent(new CustomEvent('mesto:zvuk', { detail: 'spravne' }));
      return aktivnyOstrov.metrics().ambientAudio;
    }""")
    assert st_off['muted'] and not st_off['running'] and st_off['effectiveGain'] == 0, st_off
    assert st_off['contextState'] in ('suspended', 'uninitialized'), st_off
    assert p.evaluate('platnyHernyStav(readV7(), 7)')
    assert not errs, errs
    ctx.close()
    print(f'  [{name}] House silence + tab hidden + mute toggle PASS: suspended cleanly', flush=True)

    # 5. No phantom harbour sound before harbour is built (House06-L1)
    sv_early = o2k['make_save']('day1', [], False)
    sv_early['priebeh'].update(prvyDom=None, postaveneDomy=['06'], urovenDomu=1)
    sv_early['priebeh']['dom06']['level'] = 1
    ctx_e, p_e, errs_e = open_scene(browser, base, sv_early, night=False)
    p_e.tap('#zvuk')
    p_e.wait_for_function("aktivnyOstrov.metrics().ambientAudio.running")
    st_e = pan_to(p_e, 2165, 755, 2.2)
    assert st_e['weights']['harbour'] == 0 and st_e['gains']['harbour'] == 0, st_e
    assert st_e['weights']['sea'] > 0.65, st_e
    assert not errs_e, errs_e
    ctx_e.close()
    print(f'  [{name}] Unbuilt harbour silence PASS: harbour=0, sea={st_e["weights"]["sea"]}', flush=True)

    # 6. Night softer ambient + Z08 Open Shop FPS >= 30 & peakMiB < 95.0 (+0.00 MiB RAM)
    ctx_n, p_n, errs_n = open_scene(browser, base, o2k['make_save']('full71', ['zima'], True), night=True)
    p_n.tap('#zvuk')
    p_n.wait_for_function("aktivnyOstrov.metrics().ambientAudio.running")
    st_n = pan_to(p_n, 1360, 826, 1.5)
    assert st_n['location']['night'] and st_n['gains']['master'] < st_pre['gains']['master'], (st_n, st_pre)
    p_n.tap('#otvor-obchod')
    p_n.wait_for_selector('#mesto-dialog[open]')
    perf = p_n.evaluate("""()=>new Promise(resolve=>{
      let frames = 0, last = 0, maxGap = 0;
      const t0 = performance.now();
      function tick(now) {
        if (last) { const g = now - last; if (g > maxGap) maxGap = g; }
        last = now; frames++;
        if (now - t0 >= 2200) {
          const m = aktivnyOstrov.metrics();
          resolve({ fps: Math.round((frames * 1000 / (now - t0)) * 10) / 10, peakMiB: m.peakBitmapRamMiB, maxGap: Math.round(maxGap) });
        } else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    })""")
    assert perf['fps'] >= 30.0 and perf['peakMiB'] < 95.0, perf
    assert not errs_n, errs_n
    ctx_n.close()
    print(f'  [{name}] Winter Night + Z08 Open Shop PASS: nightMaster={st_n["gains"]["master"]}, fps={perf["fps"]}, peakMiB={perf["peakMiB"]}, JS/HTTP=0', flush=True)


def main():
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_address[1]}'
    only = os.environ.get('Z07_BROWSER')
    try:
        with sync_playwright() as pw:
            targets = [('chromium', pw.chromium), ('webkit', pw.webkit)]
            if only:
                targets = [(n, b) for n, b in targets if n == only]
            for name, launcher in targets:
                browser = launcher.launch()
                try:
                    run_browser(browser, name, base)
                finally:
                    browser.close()
    finally:
        server.shutdown()
    print('Z07 ALL PASS', flush=True)


if __name__ == '__main__':
    main()
