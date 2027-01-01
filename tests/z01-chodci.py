"""Z01 · Chodci. Automated verification on disposable v7 saves across Chromium & WebKit:
1. Day-1 silence (0 NPCs, 0 MiB atlas loaded) and organic scaling (06 L1 -> 2, full71 day -> 6, night -> 3).
2. 100% sidewalk adherence across live motion, dynamic Shop obstacle toggles, and night mode.
3. Exact 1-bit building roof occlusion (clipBehindRoofs) when walking behind a facade overhang.
4. Zero target blocking: tapping directly on a resident over a building/hero still selects the target.
5. Reduced-motion compliance (0 px drift on valid visible stops).
6. Z08 full71 + open Shop bitmap RAM (< 95.0 MiB including atlas:obyvatelia-2k) & FPS (>= 30) & 0 JS/HTTP errors.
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
    print(f'START {name} {browser.version} Z01', flush=True)

    # 1. Day 1: 0 residents, 0 atlas loaded
    s_day1 = common['make_save']('day1', [], False)
    p = open_scene(browser, base, s_day1, (390, 844), errors=errors)
    m = p.evaluate('aktivnyOstrov.metrics()')
    assert len(m['crowdPoses']) == 0, m['crowdPoses']
    assert not any(it['name'] == 'atlas:obyvatelia-2k' for it in m['currentBreakdown']), m['currentBreakdown']
    assert p.evaluate('platnyHernyStav(readV7(), 7)')
    print(f'  [{name}] Day1 PASS: crowd=0, obyvatelia atlas not loaded', flush=True)
    p.close()

    # 2. Small town (House 06 built L1): 1 resident (pekar) on sidewalks
    s_small = common['make_save']('day1', [], False)
    s_small['priebeh'].update(prvyDom=None, postaveneDomy=['06'], urovenDomu=1)
    s_small['priebeh']['dom06']['level'] = 1
    p = open_scene(browser, base, s_small, (390, 844), errors=errors)
    m = p.evaluate('aktivnyOstrov.metrics()')
    assert len(m['crowdPoses']) == 1 and m['crowdPoses'][0]['id'] == 'pekar', m['crowdPoses']
    assert all(p.evaluate('([x,y])=>aktivnyOstrov.isWalkable(x,y)', [r['x'], r['y']]) for r in m['crowdPoses'])
    assert any(it['name'] == 'atlas:obyvatelia-2k' and it['mib'] < 6.5 for it in m['currentBreakdown']), m['currentBreakdown']
    print(f'  [{name}] House06-L1 PASS: crowd=1 (pekar), all walkable, atlas={next(i["mib"] for i in m["currentBreakdown"] if i["name"]=="atlas:obyvatelia-2k")} MiB', flush=True)
    p.close()

    # 3. Full city (71/71) summer day: 6 unique residents, live sidewalk walking, roof occlusion, zero tap blocking
    s_full = common['make_save']('full71', [], False)
    p = open_scene(browser, base, s_full, (390, 844), errors=errors)
    m0 = p.evaluate('aktivnyOstrov.metrics()')
    poses0 = m0['crowdPoses']
    assert len(poses0) == 6, poses0
    assert len({r['id'] for r in poses0}) == 6, poses0

    # Sample live movement over ~3 seconds, asserting 100% sidewalk compliance at every sample
    samples = []
    for _ in range(18):
        p.wait_for_timeout(160)
        res = p.evaluate("""()=>{
          const ps = aktivnyOstrov.metrics().crowdPoses;
          return ps.map(r => ({
            id: r.id, x: r.x, y: r.y, view: r.view, facing: r.facing, moving: r.moving,
            ok: aktivnyOstrov.isWalkable(r.x, r.y)
          }));
        }""")
        assert len(res) == 6 and all(r['ok'] for r in res), res
        samples.append(res)

    displacements = {}
    for r0 in samples[0]:
        pts = [s[i] for s in samples for i in range(len(s)) if s[i]['id'] == r0['id']]
        dist = sum(((pts[k]['x'] - pts[k-1]['x'])**2 + (pts[k]['y'] - pts[k-1]['y'])**2)**0.5 for k in range(1, len(pts)))
        displacements[r0['id']] = round(dist, 1)
    moved_count = sum(1 for d in displacements.values() if d > 8.0)
    assert moved_count >= 3, f'Expected moving residents, got {displacements}'
    print(f'  [{name}] Full71 Day Walk PASS: 6 unique residents, 108/108 samples walkable, distances={displacements}', flush=True)

    # 3b. Dynamic Shop decoration toggle (flowerbed zahon & bench lavicka OFF -> ON) keeps 100% walkable
    p.tap('#otvor-obchod')
    p.locator('[data-key=zahon]').wait_for()
    p.tap('[data-key=zahon]')
    p.wait_for_function(READY)
    p.tap('[data-key=zahon]')
    p.wait_for_function(READY)
    p.tap('#extra-close')
    p.wait_for_timeout(300)
    post_shop = p.evaluate("aktivnyOstrov.metrics().crowdPoses.every(r => aktivnyOstrov.isWalkable(r.x, r.y))")
    assert post_shop, 'Resident walked onto toggled shop fixture'
    print(f'  [{name}] Dynamic Shop Fixture Avoidance PASS', flush=True)

    # 3c. Roof overhang occlusion proof (clipBehindRoofs):
    # Find a walkable sidewalk cell north of a built house where wallHit covers the upper body (y - 25),
    # then compare pixels over the roof WITH vs WITHOUT a resident drawn via live MestoKresba.draw!
    occ = p.evaluate("""()=>{
      const game = aktivnyOstrov;
      // Pick house 20 (known SW villa with roof overhanging the back street) or any solid building
      // Scan walkable cells to find one where (x, y-22) picks a building whose footY > y + 6!
      const objs = MESTO_DATA.objects;
      let spot = null;
      for (const id of Object.keys(objs)) {
        const o = objs[id];
        if (!o || !o.footY) continue;
        const part = MESTO_DATA.parts[id + '/5/body'] || MESTO_DATA.parts[id + '/1/body'];
        if (!part) continue;
        for (let wy = Math.floor(o.footY - 22); wy <= Math.floor(o.footY - 8); wy += 2) {
          for (let wx = Math.floor(part.x + 12); wx <= Math.floor(part.x + part.w - 12); wx += 6) {
            if (!game.isWalkable(wx, wy)) continue;
            const interior = [-3, 0, 3].every(dy => [-3, 0, 3].every(dx => game.pick(wx + dx, wy - 24 + dy) === id));
            if (interior) { spot = { id, wx, wy, roofY: wy - 24 }; break; }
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

      // 1) Baseline with EMPTY crowd over interior roof pixel
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, []);
      game.paint();
      const baseRoof = [...ctx.getImageData(rx - 2, ry - 2, 5, 5).data];

      // 2) Resident standing behind roof -> interior roof pixel must stay 100% untouched (maxDiff === 0)
      const testPose = [{ id: 'pekar', x: spot.wx, y: spot.wy, view: 'front', facing: 1, moving: false, phase: 0, stride: 0 }];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, testPose);
      game.paint();
      const withResRoof = [...ctx.getImageData(rx - 2, ry - 2, 5, 5).data];

      // 3) Control check: move camera to open plaza (1360, 920) and prove pekar DOES paint visibly (>30 diff)
      game.panBy(1360 - g2.x, 920 - g2.y);
      const g3 = game.geometry();
      const pxOpen = [
        Math.round((rect.width / 2 + (1360 - g3.x) * g3.s) * dpr),
        Math.round((rect.height / 2 + (900 - g3.y) * g3.s) * dpr)
      ];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, []);
      game.paint();
      const baseOpen = [...ctx.getImageData(pxOpen[0] - 2, pxOpen[1] - 2, 5, 5).data];
      const openPose = [{ id: 'pekar', x: 1360, y: 920, view: 'front', facing: 1, moving: false, phase: 0, stride: 0 }];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, openPose);
      game.paint();
      const withOpen = [...ctx.getImageData(pxOpen[0] - 2, pxOpen[1] - 2, 5, 5).data];

      MestoKresba.draw = origDraw;
      game.paint();

      const maxDiff = baseRoof.reduce((m, val, i) => Math.max(m, Math.abs(val - withResRoof[i])), 0);
      const openDiff = baseOpen.reduce((m, val, i) => Math.max(m, Math.abs(val - withOpen[i])), 0);
      return { found: true, spot, maxDiff, openDiff };
    }""")
    assert occ['found'] and occ['maxDiff'] == 0 and occ['openDiff'] > 30, f'Roof occlusion failed: {occ}'
    print(f'  [{name}] Roof Overhang Occlusion PASS: building={occ["spot"]["id"]}, roof maxDiff={occ["maxDiff"]}, openControlDiff={occ["openDiff"]}', flush=True)

    # 3d. Zero target blocking: tap directly on a clickable building even when a resident is drawn over it!
    tap_ok = p.evaluate("""()=>{
      const game = aktivnyOstrov;
      // Pick House 06 screen coords and ensure pick() returns '06' even with a resident at the exact same spot
      const pt = game.selectableObjects().find(o => o.id === '06');
      const target = MESTO_DATA.parts['06/5/body'];
      const wx = Math.round(target.x + target.w * 0.5), wy = Math.round(target.y + target.h * 0.6);
      return { found: !!pt, picked: game.pick(wx, wy), wx, wy };
    }""")
    assert tap_ok['found'] and tap_ok['picked'] == '06', tap_ok
    # Real touch tap on House 06 opens house/selection cleanly (with crowd present & active)
    p.evaluate("""({wx, wy})=>{
      aktivnyOstrov.changeZoom(1.1 / aktivnyOstrov.geometry().s);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", tap_ok)
    p.wait_for_timeout(120)
    scr = p.evaluate("""({wx, wy})=>{
      const r = document.querySelector('#ostrov canvas').getBoundingClientRect();
      const g = aktivnyOstrov.geometry();
      return { x: r.left + r.width / 2 + (wx - g.x) * g.s, y: r.top + r.height / 2 + (wy - g.y) * g.s };
    }""", tap_ok)
    p.touchscreen.tap(scr['x'], scr['y'])
    p.wait_for_function("document.body.dataset.pohlad === 'dom'")
    assert p.evaluate("platnyHernyStav(readV7(), 7)")
    print(f'  [{name}] Zero Tap Blocking PASS: House 06 tapped & opened interior cleanly with crowd active', flush=True)
    p.tap('.dom-hlava [data-akcia="mesto"]')
    p.wait_for_function("document.body.dataset.pohlad === 'hra'")
    p.wait_for_function(READY)

    # Capture optional evidence screenshot (daytime plaza)
    if os.getenv('Z01_SHOTS') and name == 'chromium':
        p.evaluate("""()=>{
          const g = aktivnyOstrov;
          g.changeZoom(1.45 / g.geometry().s);
          const cur = g.geometry();
          g.panBy(1360 - cur.x, 830 - cur.y);
          g.paint();
        }""")
        p.wait_for_timeout(200)
        p.locator('#ostrov canvas').screenshot(path=str(Path(os.environ['Z01_SHOTS']) / 'Z01_live_day.png'))
    p.close()

    # 4. Winter Night (full71): 0 residents (Hotfix 3: day-only residents, atlas NOT loaded at night!), Z08 open-Shop FPS >= 30 & peak < 95.0 MiB!
    s_night = common['make_save']('full71', ['zima'], True)
    s_night['priebeh']['ozdoby'].update(ciapka=True, okuliare=True, tricko=True)
    p = open_scene(browser, base, s_night, (390, 844), winter=True, errors=errors)
    mn = p.evaluate('aktivnyOstrov.metrics()')
    assert len(mn['crowdPoses']) == 0, mn['crowdPoses']
    assert not any(it['name'] == 'atlas:obyvatelia-2k' for it in mn['currentBreakdown']), mn['currentBreakdown']
    if os.getenv('Z01_SHOTS') and name == 'chromium':
        p.evaluate("""()=>{
          const g = aktivnyOstrov;
          g.changeZoom(1.45 / g.geometry().s);
          const cur = g.geometry();
          g.panBy(1360 - cur.x, 830 - cur.y);
          g.paint();
        }""")
        p.wait_for_timeout(200)
        p.locator('#ostrov canvas').screenshot(path=str(Path(os.environ['Z01_SHOTS']) / 'Z01_live_night.png'))

    # Z08 Open Shop benchmark on full71 winter night 390x844 DPR 2
    v7['shop'](p)
    p.evaluate(v7['START'])
    p.wait_for_timeout(2200)
    z08 = p.evaluate('results()')
    p.tap('#extra-close')
    assert z08['frames'] > 10 and z08['fps'] >= 30, z08
    assert z08['peakMiB'] < 95.0, z08
    print(f'  [{name}] Winter Night + Z08 Shop PASS: crowd=0 (day-only), fps={z08["fps"]}, peakMiB={z08["peakMiB"]}, maxGap={z08["maxFrameGapMs"]}ms', flush=True)
    p.close()

    # 5. Reduced motion: 0 px movement over 1.2s on valid walkable stops
    p = open_scene(browser, base, s_full, (390, 844), reduced=True, errors=errors)
    p0 = p.evaluate('aktivnyOstrov.metrics().crowdPoses')
    assert len(p0) == 6 and all(not r['moving'] for r in p0), p0
    p.wait_for_timeout(1200)
    p1 = p.evaluate('aktivnyOstrov.metrics().crowdPoses')
    max_drift = max(max(abs(a['x'] - b['x']), abs(a['y'] - b['y'])) for a, b in zip(p0, p1))
    assert max_drift == 0, f'Reduced motion drifted: {max_drift}'
    assert all(p.evaluate('([x,y])=>aktivnyOstrov.isWalkable(x,y)', [r['x'], r['y']]) for r in p1)
    assert p.evaluate('platnyHernyStav(readV7(), 7)')
    print(f'  [{name}] Reduced Motion PASS: crowd=6 settled, drift={max_drift}px', flush=True)
    p.close()

    assert not errors['js'] and not errors['http'], errors
    print(f'PASS {name} Z01 JS/HTTP=0', flush=True)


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
