"""Z05 · Ihrisko verification across Chromium & WebKit:
1. Day 1 & House 06 L1 silence (no parcel 14 -> 0 kids, 0.00 MiB ihrisko atlas not loaded).
2. Full71 Summer Day (parcel 14 L5): 4 kids + bouncing ball (0.10 MiB atlas), 100% inside fenced lawn & outside carousel/playhouse obstacles, lively movement & pose switches.
3. All 5 levels 14/L1-L5 deterministic bounds & growth check (L1=2, L2=2, L3=3, L4=3, L5=4 kids).
4. Host-parcel visibility proof (skipId="14" keeps kids visibly rendered inside parcel 14; visDiff > 40).
5. Zero tap blocking: tapping parcel 14 selects "Detská záhrada · L5" cleanly; House 06 opens cleanly with Z01-Z05 active.
6. Summer Day Z08 open Shop (>= 30 FPS, peakMiB < 95.0 with ihrisko-2k loaded) & Winter Night silence (0 kids at night).
7. Reduced motion (0.0 px drift), v7 integrity, 0 JS/HTTP errors.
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


def run_browser(browser, name, base):
    print(f'START {name} {browser.version} Z05', flush=True)

    # 1. Day 1 & House 06 L1 (no parcel 14): 0 playground items, atlas NOT loaded
    for label, setup_06 in [('Day1', False), ('House06-L1', True)]:
        sv = o2k['make_save']('day1', [], False)
        if setup_06:
            sv['priebeh'].update(prvyDom=None, postaveneDomy=['06'], urovenDomu=1)
            sv['priebeh']['dom06']['level'] = 1
        ctx, p, errs = open_scene(browser, base, sv, night=False)
        m = p.evaluate('aktivnyOstrov.metrics()')
        assert len(m['playgroundPoses']) == 0, m['playgroundPoses']
        assert not any(it['name'] == 'atlas:ihrisko-2k' for it in m['currentBreakdown']), m['currentBreakdown']
        assert p.evaluate('platnyHernyStav(readV7(), 7)')
        assert not errs, errs
        ctx.close()
    print(f'  [{name}] Day1 + House06-L1 PASS: kids=0, ihrisko atlas not loaded', flush=True)

    # 2. Full71 Summer Day: 4 kids + ball, 100% in bounds, movement, pose switches, L1-L5 sim, visibility, taps, Shop Z08
    s_full = o2k['make_save']('full71', [], False)
    ctx, p, errs = open_scene(browser, base, s_full, night=False)
    m0 = p.evaluate('aktivnyOstrov.metrics()')
    poses0 = m0['playgroundPoses']
    kids0 = [x for x in poses0 if x['kind'] == 'kid']
    balls0 = [x for x in poses0 if x['kind'] == 'ball']
    assert len(kids0) == 4 and len(balls0) == 1, poses0
    assert {k['id'] for k in kids0} == {'dievcatko', 'chlapcek', 'skokanka', 'futbalista'}, kids0
    atlas_it = next((i for i in m0['currentBreakdown'] if i['name'] == 'atlas:ihrisko-2k'), None)
    assert atlas_it and atlas_it['mib'] <= 0.12, m0['currentBreakdown']

    samples = []
    max_ball_z = 0.0
    for _ in range(26):
        p.wait_for_timeout(160)
        res = p.evaluate("""()=>aktivnyOstrov.metrics().playgroundPoses.map(x => ({
          uid: x.uid, kind: x.kind, x: x.x, y: x.y, z: x.z || 0, pose: x.pose, sw: x.poseSwitches || 0,
          ok: x.kind === 'kid' ? aktivnyOstrov.playgroundInBounds(x.x, x.y) : aktivnyOstrov.playgroundInYard(x.x, x.y)
        }))""")
        assert len(res) == 5, res
        for it in res:
            assert it['ok'], f'Out of bounds on parcel 14: {it}'
            if it['kind'] == 'ball' and it['z'] > max_ball_z:
                max_ball_z = it['z']
        samples.append(res)

    dists = {}
    switches = {}
    for k0 in kids0:
        pts = [r for s in samples for r in s if r['uid'] == k0['uid']]
        dists[k0['uid']] = round(sum(((pts[i]['x']-pts[i-1]['x'])**2 + (pts[i]['y']-pts[i-1]['y'])**2)**0.5 for i in range(1, len(pts))), 1)
        switches[k0['uid']] = pts[-1]['sw']
    moved = sum(1 for d in dists.values() if d > 8.0)
    assert moved >= 3 and sum(switches.values()) >= 3 and max_ball_z > 3.0, (dists, switches, max_ball_z)
    print(f'  [{name}] Full71 Day PASS: 4 kids + ball (atlas={atlas_it["mib"]} MiB), 130/130 in-bounds, moved={moved}/4, maxBallZ={max_ball_z:.1f}px', flush=True)

    # 2b. Deterministic L1-L5 growth & bounds stress test (300 ticks per level)
    sim = p.evaluate("""()=>{
      const counts = {};
      for (let lvl = 1; lvl <= 5; lvl++) {
        const c = MestoIhrisko.create(2026 + lvl);
        c.setContext({ '14': lvl }, false, false);
        const kids = c.poses().filter(x => x.kind === 'kid');
        counts['L' + lvl] = kids.length;
        for (let t = 0; t < 300; t++) {
          c.advance(0.05);
          for (const x of c.poses()) {
            const ok = x.kind === 'kid' ? c.inBounds(x.x, x.y) : c.inYard(x.x, x.y);
            if (!ok) return { ok: false, lvl, x };
          }
        }
      }
      return { ok: true, counts };
    }""")
    assert sim['ok'] and sim['counts'] == {'L1': 2, 'L2': 2, 'L3': 3, 'L4': 3, 'L5': 4}, sim
    print(f'  [{name}] L1-L5 Stress PASS: {sim["counts"]}', flush=True)

    # 2c. Host-parcel visibility proof (kids inside parcel 14 MUST NOT be clipped by parcel 14 itself!)
    vis = p.evaluate("""()=>{
      const game = aktivnyOstrov;
      const kx = 1138, ky = 946;
      game.changeZoom(2.0 / game.geometry().s);
      const g = game.geometry();
      game.panBy(kx - g.x, ky - g.y);
      game.paint();
      const canvas = document.querySelector('#ostrov canvas');
      const rect = canvas.getBoundingClientRect();
      const dpr = canvas.width / rect.width;
      const g2 = game.geometry();
      const px = Math.round((rect.width / 2 + (kx - g2.x) * g2.s) * dpr);
      const py = Math.round((rect.height / 2 + (ky - 8 - g2.y) * g2.s) * dpr);
      const ctx2 = canvas.getContext('2d');
      const origDraw = MestoKresba.draw;

      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], [], [], [], []);
      game.paint();
      const empty = [...ctx2.getImageData(px - 6, py - 6, 13, 13).data];

      const testKid = [{ uid: 't', id: 'dievcatko', kind: 'kid', hostId: '14', level: 5, x: kx, y: ky, facing: 1, pose: 'play', moving: false, lift: 0, phase: 0 }];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], [], [], [], testKid);
      game.paint();
      const drawn = [...ctx2.getImageData(px - 6, py - 6, 13, 13).data];
      MestoKresba.draw = origDraw;
      game.paint();

      let maxDiff = 0;
      for (let i = 0; i < empty.length; i += 4) {
        maxDiff = Math.max(maxDiff, Math.abs(drawn[i]-empty[i]), Math.abs(drawn[i+1]-empty[i+1]), Math.abs(drawn[i+2]-empty[i+2]));
      }
      return { maxDiff };
    }""")
    assert vis['maxDiff'] >= 45, f'Kid invisible inside parcel 14! {vis}'
    print(f'  [{name}] Host-Parcel Visibility PASS: parcel 14 maxDiff={vis["maxDiff"]}', flush=True)

    # Capture live Chromium evidence screenshots BEFORE tapping away
    if os.getenv('Z05_SHOTS') and name == 'chromium':
        shots = Path(os.environ['Z05_SHOTS'])
        p.evaluate("""()=>{
          aktivnyOstrov.changeZoom(2.1 / aktivnyOstrov.geometry().s);
          const g = aktivnyOstrov.geometry();
          aktivnyOstrov.panBy(1132 - g.x, 926 - g.y);
          aktivnyOstrov.paint();
        }""")
        p.wait_for_timeout(140)
        p.locator('#ostrov canvas').screenshot(path=str(shots / 'Z05_live_zoom.png'))

        p.evaluate("""()=>{
          aktivnyOstrov.changeZoom(1.05 / aktivnyOstrov.geometry().s);
          const g = aktivnyOstrov.geometry();
          aktivnyOstrov.panBy(1165 - g.x, 935 - g.y);
          aktivnyOstrov.paint();
        }""")
        p.wait_for_timeout(140)
        p.screenshot(path=str(shots / 'Z05_live_mobile.png'))

    # 2d. Zero tap blocking: tap directly inside parcel 14 playground + tap House 06!
    t14 = p.evaluate("""()=>{
      const wx = 1138, wy = 935;
      aktivnyOstrov.changeZoom(1.4 / aktivnyOstrov.geometry().s);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
      const r = document.querySelector('#ostrov canvas').getBoundingClientRect();
      const g2 = aktivnyOstrov.geometry();
      return { x: r.left + r.width / 2 + (wx - g2.x) * g2.s, y: r.top + r.height / 2 + (wy - g2.y) * g2.s };
    }""")
    p.wait_for_timeout(80)
    p.touchscreen.tap(t14['x'], t14['y'])
    p.wait_for_function("document.getElementById('ostrov-popis')?.textContent.includes('Detská záhrada')", timeout=5000)

    # Also test Summer Day open Shop Z08 performance WITH ihrisko-2k loaded!
    p.tap('#otvor-obchod')
    p.locator('#extra-close').wait_for()
    perf = p.evaluate("""()=>new Promise(resolve=>{
      let frames = 0, last = 0, maxGap = 0;
      const t0 = performance.now();
      function tick(now) {
        if (last) { const g = now - last; if (g > maxGap) maxGap = g; }
        last = now; frames++;
        if (now - t0 >= 2500) {
          const m = aktivnyOstrov.metrics();
          resolve({
            fps: Math.round((frames * 1000 / (now - t0)) * 10) / 10,
            peakMiB: m.peakBitmapRamMiB,
            maxGap: Math.round(maxGap),
          });
        } else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    })""")
    assert perf['fps'] >= 30.0 and perf['peakMiB'] < 95.0, perf
    p.tap('#extra-close')
    p.wait_for_timeout(120)

    # Tap House 06 to verify zero tap blocking across Z01-Z05
    t06 = p.evaluate("""()=>{
      const t = MESTO_DATA.parts['06/5/body'];
      const wx = Math.round(t.x + t.w * 0.5), wy = Math.round(t.y + t.h * 0.72);
      aktivnyOstrov.changeZoom(1.2 / aktivnyOstrov.geometry().s);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
      const r = document.querySelector('#ostrov canvas').getBoundingClientRect();
      const g2 = aktivnyOstrov.geometry();
      return { x: r.left + r.width / 2 + (wx - g2.x) * g2.s, y: r.top + r.height / 2 + (wy - g2.y) * g2.s };
    }""")
    p.wait_for_timeout(80)
    p.touchscreen.tap(t06['x'], t06['y'])
    p.wait_for_function("document.body.dataset.pohlad === 'dom'", timeout=6000)
    assert p.evaluate("platnyHernyStav(readV7(), 7)")
    assert not errs, errs
    print(f'  [{name}] Zero Tap Blocking + Summer Day Z08 Shop PASS: fps={perf["fps"]}, peakMiB={perf["peakMiB"]}, maxGap={perf["maxGap"]}ms', flush=True)
    ctx.close()

    # 3. Winter Night silence: kids sleep at night (0 playground poses, atlas NOT loaded)
    ctx, p, errs = open_scene(browser, base, o2k['make_save']('full71', [], False), night=True)
    mn = p.evaluate('aktivnyOstrov.metrics()')
    assert len(mn['playgroundPoses']) == 0, mn['playgroundPoses']
    assert not any(it['name'] == 'atlas:ihrisko-2k' for it in mn['currentBreakdown']), mn['currentBreakdown']
    assert not errs, errs
    print(f'  [{name}] Winter Night Quiet PASS: kids=0, ihrisko atlas not loaded at night', flush=True)
    ctx.close()

    # 4. Reduced Motion: 4 kids + ball settled inside bounds, 0.0 px drift
    ctx, p, errs = open_scene(browser, base, o2k['make_save']('full71', [], False), night=False, reduced=True)
    rm0 = p.evaluate("aktivnyOstrov.metrics().playgroundPoses.map(x => [x.uid, x.x, x.y, x.z || 0])")
    p.wait_for_timeout(1200)
    rm1 = p.evaluate("aktivnyOstrov.metrics().playgroundPoses.map(x => [x.uid, x.x, x.y, x.z || 0])")
    assert len(rm0) == 5 and rm0 == rm1, (rm0, rm1)
    assert not errs, errs
    print(f'  [{name}] Reduced Motion PASS: 4 kids + ball settled, drift=0.0px', flush=True)
    ctx.close()
    print(f'PASS {name} Z05 JS/HTTP=0', flush=True)


def main():
    h = functools.partial(Quiet, directory=str(ROOT))
    srv = ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_address[1]}'
    wanted = os.getenv('BROWSERS', 'chromium,webkit').split(',')
    try:
        with sync_playwright() as pw:
            for name in wanted:
                name = name.strip()
                if not name:
                    continue
                browser = getattr(pw, name).launch()
                try:
                    run_browser(browser, name, base)
                finally:
                    browser.close()
    finally:
        srv.shutdown()


if __name__ == '__main__':
    main()
