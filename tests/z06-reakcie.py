"""Z06 · Reakcie na stavbu verification across Chromium & WebKit:
1. Initial load & reload silence: existing buildings never fire reactions (baselineReady=true, totalTriggered=0).
2. Real Shop (#stavba-panel) upgrade: queues pending while modal is open, plays ONCE when closing modal,
   nearby Z01 residents cheer (turn + hop + sparkle) & building celebration renders visually, and
   reopening/closing Shop NEVER replays it.
3. Live completion + immediate next question (0 ms delay): opening #otazkovy-dialog mid-reaction works
   instantly, clears the active reaction, and returning via #otazka-spat NEVER replays it.
4. Parcel 14 completion/upgrade cheers both Z01 residents and Z05 playground kids; leaving to House
   ("Môj dom") mid-reaction clears cleanly and returning ("Späť do mesta") NEVER replays it; full
   page reload starts silent.
5. Reduced motion (prefers-reduced-motion: reduce): 0 bursts, 0 cheering residents, 0 motion.
6. Zero extra bitmap RAM (+0.00 MiB), Open Shop FPS >= 30, peakMiB < 95.0, v7 integrity, 0 JS/HTTP errors.
"""
import functools, json, os, runpy, threading, time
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


def make_mid_save():
    sv = o2k['make_save']('day1', [], False)
    sv['priebeh'].update(
        mince=50000,
        hviezdy=300,
        prvyDom=None,
        postaveneDomy=['06', '01', '02', '03', '04', '05'],
        urovenDomu=1,
        ozdoby={'lampa': True, 'lavicka': True},
    )
    sv['priebeh']['dom06']['level'] = 1
    sv['priebeh']['vystavba'].update(
        steps={'domy': 5, 'auto': 14, 'draha': 14, 'tovarne': 14, 'stadion': 10},
        partial={'domy': 0, 'auto': 0, 'draha': 0, 'tovarne': 0, 'stadion': 0},
        district={'sever': 1, 'juhozapad': 1, 'juhovychod': 1},
        levels={'GAR': 1, 'TR': 1, 'F1': 1, 'F2': 1, 'F3': 1, 'F4': 1, 'STD': 1},
    )
    return sv


def open_scene(browser, base, save, night=False, reduced=False, size=(390, 844)):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=2, is_mobile=True, has_touch=True, locale='sk-SK',
        timezone_id='Europe/Bratislava',
        reduced_motion='reduce' if reduced else 'no-preference',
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


def compose_levels(p, extra_levels):
    p.evaluate(r"""async (extra) => {
      const m = aktivnyOstrov.metrics();
      const cur = {};
      for (const k of m.activeParcels) {
        const parts = k.split('/');
        if (parts.length === 3 && parts[2] === 'body' && !/^D\d+$/.test(parts[0])) {
          cur[parts[0]] = Math.max(cur[parts[0]] || 0, Number(parts[1]) || 0);
        }
      }
      const next = { ...cur, ...extra };
      await aktivnyOstrov.compose(next, m.phase === 'noc' ? 'noc' : 'den', {}, {}, { items: { lampa: true }, stages: {}, staveniska: [] });
    }""", extra_levels)
    p.wait_for_function(READY)


def canvas_diff_patch(p, wx, wy, rad=48):
    return p.evaluate("""([wx, wy, rad]) => {
      const cv = document.querySelector('#ostrov canvas');
      const g = aktivnyOstrov.geometry();
      const dpr = cv.width / g.cw;
      const sx = (g.cw / 2 + (wx - g.x) * g.s) * dpr;
      const sy = (g.ch / 2 + (wy - g.y) * g.s) * dpr;
      const r = Math.max(12, Math.round(rad * g.s * dpr));
      const x0 = Math.max(0, Math.round(sx - r));
      const y0 = Math.max(0, Math.round(sy - r));
      const w = Math.min(cv.width - x0, r * 2);
      const h = Math.min(cv.height - y0, r * 2);
      if (w <= 4 || h <= 4) return null;
      const tmp = document.createElement('canvas');
      tmp.width = w; tmp.height = h;
      const tc = tmp.getContext('2d');
      tc.drawImage(cv, x0, y0, w, h, 0, 0, w, h);
      const d = tc.getImageData(0, 0, w, h).data;
      const out = [];
      for (let i = 0; i < d.length; i += 16) out.push(d[i], d[i+1], d[i+2]);
      return out;
    }""", [wx, wy, rad])


def max_patch_diff(a, b):
    if not a or not b or len(a) != len(b):
        return 0
    return max(abs(x - y) for x, y in zip(a, b))


def capture_zoom_png(p, wx, wy, zoom_mul, path):
    p.evaluate("""([wx, wy, zm]) => {
      aktivnyOstrov.reset();
      aktivnyOstrov.changeZoom(zm);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", [wx, wy, zoom_mul])
    p.wait_for_timeout(120)
    p.locator('#ostrov canvas').screenshot(path=str(path))


def run_browser(browser, name, base, capture_dir=None):
    print(f'START {name} {browser.version} Z06', flush=True)

    # 1. Baseline silence on initial load (Full71 & Mid town)
    ctx_f, p_f, errs_f = open_scene(browser, base, o2k['make_save']('full71', [], False), night=False)
    p_f.wait_for_timeout(350)
    m_f = p_f.evaluate('aktivnyOstrov.metrics()')
    rs_f = m_f['reactionState']
    assert rs_f and rs_f['baselineReady'], rs_f
    assert rs_f['activeCount'] == 0 and rs_f['pendingCount'] == 0 and rs_f['totalTriggered'] == 0, rs_f
    assert not any(r.get('cheering') for r in m_f['crowdPoses']), m_f['crowdPoses']
    assert not errs_f, errs_f
    ctx_f.close()
    print(f'  [{name}] Full71 initial silence PASS: baseline={rs_f["seenCount"]}, triggered=0', flush=True)

    # 2. Mid-town real Shop upgrade -> pending while open -> plays ONCE on close -> zero replay
    sv_mid = make_mid_save()
    ctx, p, errs = open_scene(browser, base, sv_mid, night=False, size=(844, 390) if capture_dir else (390, 844))
    m0 = p.evaluate('aktivnyOstrov.metrics()')
    assert m0['reactionState']['totalTriggered'] == 0 and m0['reactionState']['activeCount'] == 0, m0['reactionState']
    assert len(m0['crowdPoses']) >= 4, m0['crowdPoses']

    # Open real Obchod (#mesto-dialog) -> Budovy/Vylepšenia ([data-shop-buildings]) -> buy real upgrade
    p.locator('#otvor-obchod').click()
    p.wait_for_selector('#mesto-dialog[open]')
    p.locator('[data-shop-buildings]').click()
    p.wait_for_timeout(200)
    buy_btn = p.locator('[data-town-catalogue-content="buildings"] .riadok:not([data-upgrade-id="GAR"]) button:not([disabled]), [data-town-catalogue-content="buildings"] > :not([data-upgrade-id="GAR"]) button:not([disabled])').first
    assert buy_btn.count() >= 1, 'Expected at least one enabled non-GAR upgrade button in Obchod'
    buy_btn.click()
    p.wait_for_function("aktivnyOstrov.metrics().reactionState.pendingCount >= 1")
    rs_open = p.evaluate('aktivnyOstrov.metrics().reactionState')
    assert rs_open['pendingCount'] >= 1 and rs_open['activeCount'] == 0, rs_open

    # Close Obchod -> pending promotes ONCE to active, residents cheer!
    p.locator('#extra-close').click()
    p.wait_for_function("!document.querySelector('#mesto-dialog[open]') && aktivnyOstrov.metrics().reactionState.activeCount >= 1")
    p.wait_for_timeout(240)
    m_shop = p.evaluate('aktivnyOstrov.metrics()')
    rs_shop = m_shop['reactionState']
    cheering_shop = [r for r in m_shop['crowdPoses'] if r.get('cheering')]
    assert rs_shop['activeCount'] >= 1 and rs_shop['pendingCount'] == 0, rs_shop
    assert rs_shop['totalTriggered'] >= 1 and len(cheering_shop) >= 2, (rs_shop, cheering_shop)
    # Zero extra Z06 bitmap atlas RAM (+0.00 MiB; Shop preview sheet is unrelated to Z06)
    assert not any('reakc' in it['name'] or 'cheer' in it['name'] for it in m_shop['currentBreakdown']), m_shop['currentBreakdown']
    assert m_shop['peakBitmapRamMiB'] < 95.0, m_shop['peakBitmapRamMiB']

    # Wait for reaction to finish naturally (~2.2s)
    p.wait_for_function("aktivnyOstrov.metrics().reactionState.activeCount === 0", timeout=5000)
    m_done = p.evaluate('aktivnyOstrov.metrics()')
    assert not any(r.get('cheering') for r in m_done['crowdPoses']), m_done['crowdPoses']
    trig_after_shop = m_done['reactionState']['totalTriggered']

    # Reopen & close Obchod without buying -> ZERO replay!
    p.locator('#otvor-obchod').click()
    p.wait_for_selector('#mesto-dialog[open]')
    p.locator('#extra-close').click()
    p.wait_for_function("!document.querySelector('#mesto-dialog[open]')")
    p.wait_for_timeout(300)
    rs_reopen = p.evaluate('aktivnyOstrov.metrics().reactionState')
    assert rs_reopen['activeCount'] == 0 and rs_reopen['totalTriggered'] == trig_after_shop, rs_reopen
    print(f'  [{name}] Real Shop upgrade PASS: queued while open -> {len(cheering_shop)} residents cheered -> finished cleanly -> 0 replay', flush=True)

    # 3. Live completion of House 07 (0->1) + pixel proof + visual evidence + IMMEDIATE next question (0 ms delay) + 0 replay!
    compose_levels(p, {'07': 1})
    p.wait_for_timeout(320)
    m_07 = p.evaluate('aktivnyOstrov.metrics()')
    rs_07 = m_07['reactionState']
    cheering_07 = [r for r in m_07['crowdPoses'] if r.get('cheering')]
    assert rs_07['activeCount'] == 1 and rs_07['lastTriggeredKey'] == '07:1', rs_07
    assert len(cheering_07) >= 2, cheering_07
    b07 = rs_07['bursts'][0]
    p.evaluate("""([wx, wy]) => {
      aktivnyOstrov.reset();
      aktivnyOstrov.changeZoom(2.15);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", [b07['x'] - 55, b07['y'] + 45])
    p.wait_for_timeout(120)
    patch_active = canvas_diff_patch(p, b07['x'], b07['y'] - b07['h'] * 0.48, 62)
    if capture_dir:
        p.evaluate("document.querySelectorAll('.odznak-toast').forEach(el => el.hidden = true)")
        p.locator('#ostrov canvas').screenshot(path=str(capture_dir / 'z06_day_07_cheer.png'))

    # Immediately open next question while reaction is mid-flight -> zero delay, clears active reaction!
    t0 = time.perf_counter()
    p.locator('#island-subjects [data-ciel]').first.click()
    p.wait_for_selector('#otazkovy-dialog[open]')
    open_ms = (time.perf_counter() - t0) * 1000.0
    p.wait_for_timeout(120)
    rs_q = p.evaluate('aktivnyOstrov.metrics().reactionState')
    assert open_ms < 1200, f'Question dialog delayed: {open_ms:.1f}ms'
    assert rs_q['activeCount'] == 0 and rs_q['pendingCount'] == 0, rs_q
    trig_after_07 = rs_q['totalTriggered']

    # Return from question dialog -> ZERO replay; also re-compose built 07 to prove seen-dedup (0 retrigger) and measure pure burst-vs-calm diff!
    p.locator('#otazka-spat').click()
    p.wait_for_function("!document.querySelector('#otazkovy-dialog[open]')")
    p.wait_for_timeout(160)
    compose_levels(p, {'07': 1})
    p.wait_for_timeout(220)
    m_ret = p.evaluate('aktivnyOstrov.metrics()')
    assert m_ret['reactionState']['activeCount'] == 0 and m_ret['reactionState']['totalTriggered'] == trig_after_07, m_ret['reactionState']
    assert not any(r.get('cheering') for r in m_ret['crowdPoses']), m_ret['crowdPoses']
    patch_calm = canvas_diff_patch(p, b07['x'], b07['y'] - b07['h'] * 0.48, 62)
    vis_diff = max_patch_diff(patch_active, patch_calm)
    assert vis_diff > 40, f'Expected visible celebration pixels over built House 07, got diff={vis_diff}'
    if capture_dir:
        p.locator('#ostrov canvas').screenshot(path=str(capture_dir / 'z06_day_07_calm.png'))
    print(f'  [{name}] Live 07 build + instant question PASS: open={open_ms:.0f}ms, visDiff={vis_diff}, cheers={len(cheering_07)}, 0 replay on close', flush=True)

    # 4. Parcel 14 upgrade (L1->L2) cheers BOTH residents & playground kids -> enter House ("Môj dom") -> return -> 0 replay -> reload -> 0 replay
    compose_levels(p, {'07': 1, '14': 2})
    p.wait_for_timeout(260)
    m_14 = p.evaluate('aktivnyOstrov.metrics()')
    cheering_res14 = [r for r in m_14['crowdPoses'] if r.get('cheering')]
    cheering_kids14 = [k for k in m_14['playgroundPoses'] if k.get('kind') == 'kid' and k.get('cheering')]
    assert m_14['reactionState']['activeCount'] == 1 and len(cheering_res14) >= 2 and len(cheering_kids14) >= 2, (m_14['reactionState'], cheering_res14, cheering_kids14)
    if capture_dir:
        capture_zoom_png(p, 1020, 935, 2.4, capture_dir / 'z06_day_14_kids_cheer.png')
    trig_after_14 = m_14['reactionState']['totalTriggered']

    # Enter House mid-reaction, then return to town -> 0 replay!
    p.locator('[data-akcia="moj-dom"]').click()
    p.wait_for_function("document.body.dataset.pohlad === 'dom'")
    p.wait_for_timeout(160)
    p.locator('[data-akcia="mesto"]').click()
    p.wait_for_function("document.body.dataset.pohlad === 'hra'")
    p.wait_for_timeout(320)
    rs_home = p.evaluate('aktivnyOstrov.metrics().reactionState')
    assert rs_home['activeCount'] == 0 and rs_home['pendingCount'] == 0 and rs_home['totalTriggered'] == trig_after_14, rs_home

    # Reload page -> baseline only, 0 triggered!
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function(READY)
    p.wait_for_timeout(350)
    rs_rel = p.evaluate('aktivnyOstrov.metrics().reactionState')
    assert rs_rel['baselineReady'] and rs_rel['activeCount'] == 0 and rs_rel['totalTriggered'] == 0, rs_rel
    assert p.evaluate('platnyHernyStav(readV7(), 7)')
    assert not errs, errs
    ctx.close()
    print(f'  [{name}] Parcel 14 kids+residents + House return + reload PASS: kids={len(cheering_kids14)}, 0 replay', flush=True)

    # 5. Night build celebration (visual check + Z08 Open Shop FPS >= 30 & peakMiB < 95.0)
    ctx_n, p_n, errs_n = open_scene(browser, base, make_mid_save(), night=True, size=(844, 390) if capture_dir else (390, 844))
    compose_levels(p_n, {'07': 1})
    p_n.wait_for_timeout(280)
    m_n = p_n.evaluate('aktivnyOstrov.metrics()')
    assert m_n['reactionState']['activeCount'] == 1, m_n['reactionState']
    if capture_dir:
        bn = m_n['reactionState']['bursts'][0]
        capture_zoom_png(p_n, bn['x'] - 35, bn['y'] + 25, 2.2, capture_dir / 'z06_night_07_cheer.png')
    p_n.locator('#otvor-obchod').click()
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
    print(f'  [{name}] Night celebration + Z08 Open Shop PASS: fps={perf["fps"]}, peakMiB={perf["peakMiB"]}', flush=True)

    # 6. Reduced motion: live completion triggers 0 bursts, 0 cheering residents, 0 pending
    ctx_r, p_r, errs_r = open_scene(browser, base, make_mid_save(), night=False, reduced=True)
    compose_levels(p_r, {'07': 1})
    p_r.wait_for_timeout(300)
    m_r = p_r.evaluate('aktivnyOstrov.metrics()')
    assert m_r['reactionState']['activeCount'] == 0 and m_r['reactionState']['pendingCount'] == 0 and m_r['reactionState']['totalTriggered'] == 0, m_r['reactionState']
    assert not any(r.get('cheering') for r in m_r['crowdPoses']), m_r['crowdPoses']
    assert not errs_r, errs_r
    ctx_r.close()
    print(f'  [{name}] Reduced motion PASS: active=0, triggered=0, cheers=0, JS/HTTP=0', flush=True)


def main():
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_address[1]}'
    only = os.environ.get('Z06_BROWSER')
    capture_dir = Path(os.environ['Z06_CAPTURE_DIR']) if os.environ.get('Z06_CAPTURE_DIR') else None
    if capture_dir:
        capture_dir.mkdir(parents=True, exist_ok=True)
    try:
        with sync_playwright() as pw:
            targets = [('chromium', pw.chromium), ('webkit', pw.webkit)]
            if only:
                targets = [(n, b) for n, b in targets if n == only]
            for name, launcher in targets:
                browser = launcher.launch()
                try:
                    run_browser(browser, name, base, capture_dir if name == 'chromium' else None)
                finally:
                    browser.close()
    finally:
        server.shutdown()
    print('Z06 ALL PASS', flush=True)


if __name__ == '__main__':
    main()
