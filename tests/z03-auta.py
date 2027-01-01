"""Z03 · Autá. Automated verification on disposable v7 saves across Chromium & WebKit:
1. Day-1 & House 06 L1 silence (0 cars, 0 MiB atlas loaded when no driving roads revealed).
2. Full71 day (4 unique cars) & night (2 cars): 100% road adherence (carOnRoad), 0 car-to-car overlaps.
3. Deterministic intersection lock + pedestrian yield proof (car stops cleanly before pedestrian, no junction overlap, no deadlock).
4. Dynamic Shop small-fountain (2085, 956) avoidance keeps cars strictly clear of the fountain.
5. Exact 1-bit building roof occlusion (clipBehindRoofs) + open-road visibility control.
6. Zero tap blocking (House 06 opens cleanly with Z01+Z02+Z03 active).
7. Reduced-motion compliance (0.0 px drift) and Z08 open-Shop FPS >= 30, peakMiB < 95.0, 0 JS/HTTP errors, v7 valid.
"""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import runpy
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))
v7 = runpy.run_path(str(ROOT / 'tests/vlna2-v07.py'))
KEY = 'mestecko-vedomosti-stav'
READY = """window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  MestoKresba.dressed(readV7().priebeh.ozdoby)"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def open_scene(browser, base, save, size, *, winter=False, reduced=False, errors=None):
    p = browser.new_page(
        viewport=dict(width=size[0], height=size[1]),
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
        reduced_motion='reduce' if reduced else 'no-preference',
        locale='sk-SK',
        timezone_id='Europe/Bratislava',
    )
    p.set_default_timeout(20000)
    if errors is not None:
        p.on('pageerror', lambda e: errors['js'].append(str(e)))
        p.on('console', lambda m: errors['js'].append(m.text) if m.type == 'error' else None)
        p.on('response', lambda r: errors['http'].append([r.status, r.url]) if r.status >= 400 else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time('2026-12-21T20:00:00Z' if winter else '2026-07-14T10:00:00Z')
    p.add_init_script(f"""if(window===top){{
      if(!localStorage.getItem({json.dumps(KEY)}))
        localStorage.setItem({json.dumps(KEY)}, JSON.stringify({json.dumps(save)}));
      window.readV7=()=>JSON.parse(localStorage.getItem({json.dumps(KEY)}));
    }}""")
    p.goto(base + 'hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    return p


def run_browser(browser, name, base):
    errors = dict(js=[], http=[])
    print(f'START {name} {browser.version} Z03', flush=True)

    # 1. Day 1 & House 06 L1 (no arterial driving roads): 0 cars, 0 MiB atlas loaded
    for label, setup_06 in [('Day1', False), ('House06-L1', True)]:
        sv = common['make_save']('day1', [], False)
        if setup_06:
            sv['priebeh'].update(prvyDom=None, postaveneDomy=['06'], urovenDomu=1)
            sv['priebeh']['dom06']['level'] = 1
        p = open_scene(browser, base, sv, (390, 844), errors=errors)
        m = p.evaluate('aktivnyOstrov.metrics()')
        assert len(m['carPoses']) == 0, m['carPoses']
        assert not any(it['name'] == 'atlas:auta-2k' for it in m['currentBreakdown']), m['currentBreakdown']
        assert p.evaluate('platnyHernyStav(readV7(), 7)')
        p.close()
    print(f'  [{name}] Day1 + House06-L1 PASS: cars=0, auta atlas not loaded', flush=True)

    # 2. Full71 summer day: 4 unique cars on revealed roads, zero overlaps, junction + pedestrian yield
    s_full = common['make_save']('full71', [], False)
    p = open_scene(browser, base, s_full, (390, 844), errors=errors)
    m0 = p.evaluate('aktivnyOstrov.metrics()')
    poses0 = m0['carPoses']
    assert len(poses0) == 4, poses0
    assert {c['id'] for c in poses0} == {'kabrio', 'hatch', 'bus', 'dodavka'}, poses0
    atlas_item = next((i for i in m0['currentBreakdown'] if i['name'] == 'atlas:auta-2k'), None)
    assert atlas_item and atlas_item['mib'] < 6.5, m0['currentBreakdown']

    samples = []
    min_pair_dist = 9999.0
    for _ in range(26):
        p.wait_for_timeout(160)
        res = p.evaluate("""()=>{
          const ps = aktivnyOstrov.metrics().carPoses;
          return ps.map(c => ({
            id: c.id, x: c.x, y: c.y, speed: c.speed, yielding: c.yielding, view: c.view,
            onRoad: aktivnyOstrov.carOnRoad(c.x, c.y)
          }));
        }""")
        assert len(res) == 4 and all(r['onRoad'] for r in res), res
        for i in range(len(res)):
            for j in range(i + 1, len(res)):
                d = ((res[i]['x'] - res[j]['x'])**2 + (res[i]['y'] - res[j]['y'])**2)**0.5
                if d < min_pair_dist:
                    min_pair_dist = d
        samples.append(res)

    dists = {}
    for c0 in samples[0]:
        pts = [r for s in samples for r in s if r['id'] == c0['id']]
        dists[c0['id']] = round(sum(((pts[k]['x']-pts[k-1]['x'])**2 + (pts[k]['y']-pts[k-1]['y'])**2)**0.5 for k in range(1, len(pts))), 1)
    moved = sum(1 for d in dists.values() if d > 20.0)
    assert moved >= 3, f'Expected moving cars, got {dists}'
    assert min_pair_dist >= 30.0, f'Cars overlapped: minDist={min_pair_dist}'
    print(f'  [{name}] Full71 Day PASS: 4 cars (atlas={atlas_item["mib"]} MiB), 104/104 on-road, minCarDist={min_pair_dist:.1f}px, dists={dists}', flush=True)

    # 2b. Deterministic pedestrian yield + intersection clearance stress test (15 seconds of simulated dense traffic)
    sim = p.evaluate("""()=>{
      const segs = MESTO_DATA.roads.segments;
      const ctrl = MestoAuta.create(777);
      ctrl.setRoads(segs, Object.assign(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String(i + 1).padStart(2, '0'), 5])), { GAR: 5 }), false, false, true);
      const start = ctrl.poses();
      // Place a pedestrian directly 28 px ahead of car 0 along its driving direction!
      const c0 = start[0];
      const ped = { x: c0.x + c0.dx * 28, y: c0.y + c0.dy * 28 };
      let yieldedForPed = false, minPedDist = 9999;
      for (let step = 0; step < 30; step++) {
        ctrl.advance(0.05, false, [ped]);
        const cur = ctrl.poses()[0];
        const d = Math.hypot(cur.x - ped.x, cur.y - ped.y);
        if (d < minPedDist) minPedDist = d;
        if (cur.yielding && cur.speed < 1) yieldedForPed = true;
      }
      // Remove pedestrian and simulate 15 seconds (300 ticks) of free dense traffic across junctions
      let minCarDist = 9999, allOnRoad = true;
      const pBefore = ctrl.poses();
      for (let step = 0; step < 300; step++) {
        ctrl.advance(0.05, false, []);
        const ps = ctrl.poses();
        for (let i = 0; i < ps.length; i++) {
          if (!ctrl.onRoad(ps[i].x, ps[i].y)) allOnRoad = false;
          for (let j = i + 1; j < ps.length; j++) {
            const d = Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y);
            if (d < minCarDist) minCarDist = d;
          }
        }
      }
      const pAfter = ctrl.poses();
      const resumed = Math.hypot(pAfter[0].x - pBefore[0].x, pAfter[0].y - pBefore[0].y) > 25;
      return { yieldedForPed, minPedDist: +minPedDist.toFixed(1), minCarDist: +minCarDist.toFixed(1), allOnRoad, resumed };
    }""")
    assert sim['yieldedForPed'] and sim['minPedDist'] >= 18.0 and sim['resumed'], f'Pedestrian yield failed: {sim}'
    assert sim['allOnRoad'] and sim['minCarDist'] >= 28.0, f'Junction/car spacing failed: {sim}'
    print(f'  [{name}] Junction & Pedestrian Yield Stress PASS: {sim}', flush=True)

    # 2c. Dynamic Shop small-fountain toggle (2085, 956): cars stay clear of fountain & on road
    p.tap('#otvor-obchod')
    p.locator('[data-key=fontana]').wait_for()
    p.tap('[data-key=fontana]')
    p.wait_for_function(READY)
    p.tap('[data-key=fontana]')
    p.wait_for_function(READY)
    p.tap('#extra-close')
    p.wait_for_timeout(200)
    fnt_ok = p.evaluate("""()=>aktivnyOstrov.metrics().carPoses.every(c =>
      aktivnyOstrov.carOnRoad(c.x, c.y) && Math.hypot(c.x - 2085, c.y - 956) >= 30)""")
    assert fnt_ok, 'Car collided with small stadium fountain'
    print(f'  [{name}] Small Fountain Avoidance PASS', flush=True)

    # 2d. Roof overhang occlusion proof (clipBehindRoofs on car behind foreground roof)
    occ = p.evaluate("""()=>{
      const game = aktivnyOstrov;
      const objs = MESTO_DATA.objects;
      let spot = null;
      for (const id of Object.keys(objs)) {
        const o = objs[id];
        if (!o || !o.footY) continue;
        const part = MESTO_DATA.parts[id + '/5/body'];
        if (!part) continue;
        for (let wy = Math.floor(o.footY - 22); wy <= Math.floor(o.footY - 8); wy += 2) {
          for (let wx = Math.floor(part.x + 16); wx <= Math.floor(part.x + part.w - 16); wx += 6) {
            const interior = [-3, 0, 3].every(dy => [-3, 0, 3].every(dx => game.pick(wx + dx, wy - 12 + dy) === id));
            if (interior) { spot = { id, wx, wy, roofY: wy - 12 }; break; }
          }
          if (spot) break;
        }
        if (spot) break;
      }
      if (!spot) return { found: false };
      game.changeZoom(1.6 / game.geometry().s);
      const g = game.geometry();
      game.panBy(spot.wx - g.x, spot.wy - g.y);
      game.paint();
      const canvas = document.querySelector('#ostrov canvas');
      const rect = canvas.getBoundingClientRect();
      const dpr = canvas.width / rect.width;
      const g2 = game.geometry();
      const toPx = (wx, wy) => [
        Math.round((rect.width / 2 + (wx - g2.x) * g2.s) * dpr),
        Math.round((rect.height / 2 + (wy - g2.y) * g2.s) * dpr)
      ];
      const [rx, ry] = toPx(spot.wx, spot.roofY);
      const ctx = canvas.getContext('2d');
      const origDraw = MestoKresba.draw;

      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], [], []);
      game.paint();
      const baseRoof = [...ctx.getImageData(rx - 2, ry - 2, 5, 5).data];

      const testCar = [{ id: 'bus', x: spot.wx, y: spot.wy, dx: 1, dy: 0, view: 'diag_se', flip: false, yielding: false, bob: 0 }];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], [], testCar);
      game.paint();
      const withCarRoof = [...ctx.getImageData(rx - 2, ry - 2, 5, 5).data];

      // Open road control on SW promenade (965, 1090)
      game.panBy(965 - g2.x, 1090 - g2.y);
      const g3 = game.geometry();
      const openPx = [
        Math.round((rect.width / 2 + (965 - g3.x) * g3.s) * dpr),
        Math.round((rect.height / 2 + (1082 - g3.y) * g3.s) * dpr)
      ];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], [], []);
      game.paint();
      const baseOpen = [...ctx.getImageData(openPx[0] - 4, openPx[1] - 4, 9, 9).data];
      const openCar = [{ id: 'bus', x: 965, y: 1090, dx: 1, dy: 0, view: 'diag_se', flip: false, yielding: false, bob: 0 }];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], [], openCar);
      game.paint();
      const withOpen = [...ctx.getImageData(openPx[0] - 4, openPx[1] - 4, 9, 9).data];

      MestoKresba.draw = origDraw;
      game.paint();

      const maxDiff = baseRoof.reduce((m, val, i) => Math.max(m, Math.abs(val - withCarRoof[i])), 0);
      const openDiff = baseOpen.reduce((m, val, i) => Math.max(m, Math.abs(val - withOpen[i])), 0);
      return { found: true, spot, maxDiff, openDiff };
    }""")
    assert occ['found'] and occ['maxDiff'] == 0 and occ['openDiff'] > 30, f'Car roof occlusion failed: {occ}'
    print(f'  [{name}] Roof Occlusion PASS: building={occ["spot"]["id"]}, roof maxDiff={occ["maxDiff"]}, openControlDiff={occ["openDiff"]}', flush=True)

    # 2e. Zero tap blocking: tap on House 06 opens interior cleanly
    target = p.evaluate("""()=>{
      const t = MESTO_DATA.parts['06/5/body'];
      return { wx: Math.round(t.x + t.w * 0.5), wy: Math.round(t.y + t.h * 0.6) };
    }""")
    p.evaluate("""({wx, wy})=>{
      aktivnyOstrov.changeZoom(1.1 / aktivnyOstrov.geometry().s);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", target)
    p.wait_for_timeout(120)
    scr = p.evaluate("""({wx, wy})=>{
      const r = document.querySelector('#ostrov canvas').getBoundingClientRect();
      const g = aktivnyOstrov.geometry();
      return { x: r.left + r.width / 2 + (wx - g.x) * g.s, y: r.top + r.height / 2 + (wy - g.y) * g.s };
    }""", target)
    p.touchscreen.tap(scr['x'], scr['y'])
    p.wait_for_function("document.body.dataset.pohlad === 'dom'")
    assert p.evaluate("platnyHernyStav(readV7(), 7)")
    print(f'  [{name}] Zero Tap Blocking PASS: House 06 opened cleanly with Z01+Z02+Z03 active', flush=True)
    p.tap('.dom-hlava [data-akcia="mesto"]')
    p.wait_for_function("document.body.dataset.pohlad === 'hra'")
    p.wait_for_function(READY)

    if os.getenv('Z03_SHOTS') and name == 'chromium':
        # Frame camera around the first visible southern/boulevard car
        p.evaluate("""()=>{
          const g = aktivnyOstrov;
          const cars = g.metrics().carPoses;
          const focus = cars.find(c => c.y > 700) || cars[0];
          g.changeZoom(1.45 / g.geometry().s);
          const cur = g.geometry();
          g.panBy(focus.x - cur.x, focus.y - cur.y);
          g.paint();
        }""")
        p.wait_for_timeout(180)
        p.locator('#ostrov canvas').screenshot(path=str(Path(os.environ['Z03_SHOTS']) / 'Z03_live_day.png'))
    p.close()

    # 3. Winter Night (full71): 2 cars on road with headlights + Z08 open-Shop FPS >= 30 & peak < 95.0 MiB
    s_night = common['make_save']('full71', ['zima'], True)
    s_night['priebeh']['ozdoby'].update(ciapka=True, okuliare=True, tricko=True)
    p = open_scene(browser, base, s_night, (390, 844), winter=True, errors=errors)
    mn = p.evaluate('aktivnyOstrov.metrics()')
    assert len(mn['carPoses']) == 2, mn['carPoses']
    assert all(p.evaluate('([x,y])=>aktivnyOstrov.carOnRoad(x,y)', [c['x'], c['y']]) for c in mn['carPoses'])
    if os.getenv('Z03_SHOTS') and name == 'chromium':
        p.evaluate("""()=>{
          const g = aktivnyOstrov;
          const focus = g.metrics().carPoses[0];
          g.changeZoom(1.45 / g.geometry().s);
          const cur = g.geometry();
          g.panBy(focus.x - cur.x, focus.y - cur.y);
          g.paint();
        }""")
        p.wait_for_timeout(180)
        p.locator('#ostrov canvas').screenshot(path=str(Path(os.environ['Z03_SHOTS']) / 'Z03_live_night.png'))

    v7['shop'](p)
    p.evaluate(v7['START'])
    p.wait_for_timeout(2200)
    z08 = p.evaluate('results()')
    p.tap('#extra-close')
    assert z08['frames'] > 10 and z08['fps'] >= 30, z08
    assert z08['peakMiB'] < 95.0, z08
    print(f'  [{name}] Winter Night + Z08 Shop PASS: cars=2, fps={z08["fps"]}, peakMiB={z08["peakMiB"]}, maxGap={z08["maxFrameGapMs"]}ms', flush=True)
    p.close()

    # 4. Reduced motion: 4 cars settled, 0.0 px drift over 1.2s
    p = open_scene(browser, base, s_full, (390, 844), reduced=True, errors=errors)
    p0 = p.evaluate('aktivnyOstrov.metrics().carPoses')
    assert len(p0) == 4 and all(not c['moving'] for c in p0), p0
    p.wait_for_timeout(1200)
    p1 = p.evaluate('aktivnyOstrov.metrics().carPoses')
    max_drift = max(max(abs(a['x'] - b['x']), abs(a['y'] - b['y']), abs(a['bob'] - b['bob'])) for a, b in zip(p0, p1))
    assert max_drift == 0, f'Reduced motion drifted: {max_drift}'
    assert all(p.evaluate('([x,y])=>aktivnyOstrov.carOnRoad(x,y)', [c['x'], c['y']]) for c in p1)
    assert p.evaluate('platnyHernyStav(readV7(), 7)')
    print(f'  [{name}] Reduced Motion PASS: cars=4 settled, drift={max_drift}px', flush=True)
    p.close()

    assert not errors['js'] and not errors['http'], errors
    print(f'PASS {name} Z03 JS/HTTP=0', flush=True)


def main():
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_port}/'
    names = [b.strip() for b in os.getenv('BROWSERS', 'chromium,webkit').split(',') if b.strip()]
    try:
        with sync_playwright() as pw:
            for name in names:
                browser = getattr(pw, name).launch()
                try:
                    run_browser(browser, name, base)
                finally:
                    browser.close()
    finally:
        srv.shutdown()


if __name__ == '__main__':
    main()
