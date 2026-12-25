"""Z02 · Zvieratká. Automated verification on disposable v7 saves across Chromium & WebKit:
1. Day-1 silence (0 animals, 0 MiB atlas loaded) and organic unlocking (06 L1 -> 5, full71 day -> 11 across 5 species, night -> 7).
2. 100% habitat & fence containment over live irregular movement (parks P1-P3 inside balustrades, ponds inside water, plaza doves on walkable ring, bunnies on meadows).
3. Dynamic Shop decoration avoidance (toggling zahon keeps plaza doves clear).
4. Exact 1-bit roof overhang occlusion (clipBehindRoofs) when an animal stands behind a foreground building.
5. Zero tap blocking (tapping House 06 opens interior cleanly with active animals + crowd).
6. Reduced-motion compliance (0.0 px drift, all settled to idle).
7. Z08 full71 winter night + open Shop (< 95.0 MiB including atlas:zvieratka-2k, >= 30 FPS, 0 JS/HTTP errors, v7 intact).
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
    print(f'START {name} {browser.version} Z02', flush=True)

    # 1. Day 1: 0 animals, 0 atlas loaded
    s_day1 = common['make_save']('day1', [], False)
    p = open_scene(browser, base, s_day1, (390, 844), errors=errors)
    m = p.evaluate('aktivnyOstrov.metrics()')
    assert len(m['animalPoses']) == 0, m['animalPoses']
    assert not any(it['name'] == 'atlas:zvieratka-2k' for it in m['currentBreakdown']), m['currentBreakdown']
    assert p.evaluate('platnyHernyStav(readV7(), 7)')
    print(f'  [{name}] Day1 PASS: animals=0, zvieratka atlas not loaded', flush=True)
    p.close()

    # 2. Small town (House 06 built L1, no parks, no House 18): 2 doves + 3 bunnies = 5 animals
    s_small = common['make_save']('day1', [], False)
    s_small['priebeh'].update(prvyDom=None, postaveneDomy=['06'], urovenDomu=1)
    s_small['priebeh']['dom06']['level'] = 1
    p = open_scene(browser, base, s_small, (390, 844), errors=errors)
    m = p.evaluate('aktivnyOstrov.metrics()')
    species = sorted(a['species'] for a in m['animalPoses'])
    assert species == ['holub', 'holub', 'zajac', 'zajac', 'zajac'], species
    assert all(p.evaluate('([u,x,y])=>aktivnyOstrov.animalInZone(u,x,y)', [a['uid'], a['x'], a['y']]) for a in m['animalPoses'])
    atlas_item = next((i for i in m['currentBreakdown'] if i['name'] == 'atlas:zvieratka-2k'), None)
    assert atlas_item and atlas_item['mib'] < 0.30, m['currentBreakdown']
    print(f'  [{name}] House06-L1 PASS: animals=5 (holub×2, zajac×3), atlas={atlas_item["mib"]} MiB', flush=True)
    p.close()

    # 3. Full city (71/71) summer day: all 5 species (11 animals), 100% bounded, irregular motion
    s_full = common['make_save']('full71', [], False)
    p = open_scene(browser, base, s_full, (390, 844), errors=errors)
    m0 = p.evaluate('aktivnyOstrov.metrics()')
    poses0 = m0['animalPoses']
    assert len(poses0) == 11, poses0
    assert {a['species'] for a in poses0} == {'holub', 'psik', 'macka', 'zajac', 'kacka'}, poses0

    # Sample 24 times over ~3.8s -> 264 strict boundary checks + verify irregular motion & pauses
    samples = []
    pose_states = {a['uid']: set() for a in poses0}
    for _ in range(24):
        p.wait_for_timeout(160)
        res = p.evaluate("""()=>{
          const ps = aktivnyOstrov.metrics().animalPoses;
          return ps.map(a => ({
            uid: a.uid, species: a.species, zoneId: a.zoneId, x: a.x, y: a.y,
            pose: a.pose, moving: a.moving,
            inZone: aktivnyOstrov.animalInZone(a.uid, a.x, a.y),
            walkOk: a.zoneId === 'namestie' ? aktivnyOstrov.isWalkable(a.x, a.y) : true
          }));
        }""")
        assert len(res) == 11, res
        for r in res:
            assert r['inZone'] and r['walkOk'], f'Animal escaped boundary: {r}'
            pose_states[r['uid']].add(r['pose'])
        samples.append(res)

    displacements = {}
    for a0 in samples[0]:
        uid = a0['uid']
        pts = [r for s in samples for r in s if r['uid'] == uid]
        dist = sum(((pts[k]['x'] - pts[k-1]['x'])**2 + (pts[k]['y'] - pts[k-1]['y'])**2)**0.5 for k in range(1, len(pts)))
        displacements[uid] = round(dist, 1)
    moved_count = sum(1 for d in displacements.values() if d > 4.0)
    switched_poses = sum(1 for st in pose_states.values() if len(st) >= 2)
    assert moved_count >= 6, f'Expected moving animals across habitats, got {displacements}'
    assert switched_poses >= 2, f'Expected irregular walk/idle transitions, got {pose_states}'
    print(f'  [{name}] Full71 Day PASS: 11 animals (5 species), 264/264 in-bounds, moved={moved_count}/11, poseSwitches={switched_poses}', flush=True)

    # 3b. Dynamic Shop fixture toggle (zahon OFF -> ON) keeps plaza doves clear & walkable
    p.tap('#otvor-obchod')
    p.locator('[data-key=zahon]').wait_for()
    p.tap('[data-key=zahon]')
    p.wait_for_function(READY)
    p.tap('[data-key=zahon]')
    p.wait_for_function(READY)
    p.tap('#extra-close')
    p.wait_for_timeout(250)
    doves_ok = p.evaluate("""()=>aktivnyOstrov.metrics().animalPoses
      .filter(a=>a.species==='holub')
      .every(a=>aktivnyOstrov.animalInZone(a.uid,a.x,a.y) && aktivnyOstrov.isWalkable(a.x,a.y))""")
    assert doves_ok, 'Plaza dove collided with toggled flowerbed'
    print(f'  [{name}] Dynamic Shop Fixture Avoidance PASS', flush=True)

    # 3c. Roof overhang occlusion proof (clipBehindRoofs on animal behind foreground roof)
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
          for (let wx = Math.floor(part.x + 14); wx <= Math.floor(part.x + part.w - 14); wx += 6) {
            const interior = [-3, 0, 3].every(dy => [-3, 0, 3].every(dx => game.pick(wx + dx, wy - 10 + dy) === id));
            if (interior) { spot = { id, wx, wy, roofY: wy - 10 }; break; }
          }
          if (spot) break;
        }
        if (spot) break;
      }
      if (!spot) return { found: false };
      game.changeZoom(1.8 / game.geometry().s);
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

      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], []);
      game.paint();
      const baseRoof = [...ctx.getImageData(rx - 2, ry - 2, 5, 5).data];

      const testAn = [{ uid: 't', species: 'psik', x: spot.wx, y: spot.wy, facing: 1, moving: false, pose: 'idle', lift: 0, phase: 0, idleTick: 0, water: false }];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], testAn);
      game.paint();
      const withAnRoof = [...ctx.getImageData(rx - 2, ry - 2, 5, 5).data];

      // Open control on SW meadow
      game.panBy(600 - g2.x, 1135 - g2.y);
      const g3 = game.geometry();
      const openPx = [
        Math.round((rect.width / 2 + (600 - g3.x) * g3.s) * dpr),
        Math.round((rect.height / 2 + (1127 - g3.y) * g3.s) * dpr)
      ];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], []);
      game.paint();
      const baseOpen = [...ctx.getImageData(openPx[0] - 2, openPx[1] - 2, 5, 5).data];
      const openAn = [{ uid: 't', species: 'psik', x: 600, y: 1135, facing: 1, moving: false, pose: 'idle', lift: 0, phase: 0, idleTick: 0, water: false }];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], openAn);
      game.paint();
      const withOpen = [...ctx.getImageData(openPx[0] - 2, openPx[1] - 2, 5, 5).data];

      MestoKresba.draw = origDraw;
      game.paint();

      const maxDiff = baseRoof.reduce((m, val, i) => Math.max(m, Math.abs(val - withAnRoof[i])), 0);
      const openDiff = baseOpen.reduce((m, val, i) => Math.max(m, Math.abs(val - withOpen[i])), 0);
      return { found: true, spot, maxDiff, openDiff };
    }""")
    assert occ['found'] and occ['maxDiff'] == 0 and occ['openDiff'] > 25, f'Animal roof occlusion failed: {occ}'
    print(f'  [{name}] Roof Occlusion PASS: building={occ["spot"]["id"]}, roof maxDiff={occ["maxDiff"]}, openControlDiff={occ["openDiff"]}', flush=True)

    # 3c2. Host-parcel visibility proof: park puppy, park cat, and pond ducks must paint visibly (>20 diff) inside P1/P2/18!
    vis = p.evaluate("""()=>{
      const game = aktivnyOstrov;
      const canvas = document.querySelector('#ostrov canvas');
      const rect = canvas.getBoundingClientRect();
      const dpr = canvas.width / rect.width;
      const ctx = canvas.getContext('2d');
      const origDraw = MestoKresba.draw;
      const live = game.metrics().animalPoses;
      const out = {};
      for (const uid of ['psik_p1', 'macka_p2', 'kacka_p1a', 'kacka_18']) {
        const a = live.find(x => x.uid === uid);
        if (!a) { out[uid] = -1; continue; }
        game.changeZoom(1.8 / game.geometry().s);
        const g = game.geometry();
        game.panBy(a.x - g.x, a.y - g.y);
        const g2 = game.geometry();
        const px = Math.round((rect.width / 2 + (a.x - g2.x) * g2.s) * dpr);
        const py = Math.round((rect.height / 2 + (a.y - 6 - g2.y) * g2.s) * dpr);
        MestoKresba.draw = (c, ac, t, rm, w, hp, hs, v) => origDraw(c, ac, t, true, null, hp, hs, v, [], []);
        game.paint();
        const before = [...ctx.getImageData(px - 6, py - 6, 13, 13).data];
        MestoKresba.draw = (c, ac, t, rm, w, hp, hs, v) => origDraw(c, ac, t, true, null, hp, hs, v, [], [a]);
        game.paint();
        const after = [...ctx.getImageData(px - 6, py - 6, 13, 13).data];
        out[uid] = before.reduce((m, val, i) => Math.max(m, Math.abs(val - after[i])), 0);
      }
      MestoKresba.draw = origDraw;
      game.paint();
      return out;
    }""")
    assert all(v > 20 for v in vis.values()), f'Host-parcel animal clipped invisibly: {vis}'
    print(f'  [{name}] Host-Parcel Visibility PASS: {vis}', flush=True)

    # 3d. Zero tap blocking: real touch tap on House 06 opens interior cleanly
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
    print(f'  [{name}] Zero Tap Blocking PASS: House 06 opened cleanly with Z01+Z02 active', flush=True)
    p.tap('.dom-hlava [data-akcia="mesto"]')
    p.wait_for_function("document.body.dataset.pohlad === 'hra'")
    p.wait_for_function(READY)

    # Optional live evidence screenshots
    if os.getenv('Z02_SHOTS') and name == 'chromium':
        shots = Path(os.environ['Z02_SHOTS'])
        # Park P1 + fountain plaza closeup
        p.evaluate("""()=>{
          const g = aktivnyOstrov;
          g.changeZoom(1.55 / g.geometry().s);
          const cur = g.geometry();
          g.panBy(1060 - cur.x, 815 - cur.y);
          g.paint();
        }""")
        p.wait_for_timeout(200)
        p.locator('#ostrov canvas').screenshot(path=str(shots / 'Z02_live_park_P1.png'))
        # Meadow bunnies + House 18 pond closeup
        p.evaluate("""()=>{
          const g = aktivnyOstrov;
          g.changeZoom(1.45 / g.geometry().s);
          const cur = g.geometry();
          g.panBy(820 - cur.x, 1100 - cur.y);
          g.paint();
        }""")
        p.wait_for_timeout(200)
        p.locator('#ostrov canvas').screenshot(path=str(shots / 'Z02_live_meadow_pond.png'))
    p.close()

    # 4. Winter Night (full71): nocturnal subset (7 animals, 0 doves), all in-bounds, Z08 Shop >= 30 FPS & < 95.0 MiB
    s_night = common['make_save']('full71', ['zima'], True)
    s_night['priebeh']['ozdoby'].update(ciapka=True, okuliare=True, tricko=True)
    p = open_scene(browser, base, s_night, (390, 844), winter=True, errors=errors)
    mn = p.evaluate('aktivnyOstrov.metrics()')
    assert len(mn['animalPoses']) == 7, mn['animalPoses']
    assert all(a['species'] != 'holub' for a in mn['animalPoses']), mn['animalPoses']
    assert all(p.evaluate('([u,x,y])=>aktivnyOstrov.animalInZone(u,x,y)', [a['uid'], a['x'], a['y']]) for a in mn['animalPoses'])
    if os.getenv('Z02_SHOTS') and name == 'chromium':
        p.evaluate("""()=>{
          const g = aktivnyOstrov;
          g.changeZoom(1.55 / g.geometry().s);
          const cur = g.geometry();
          g.panBy(1060 - cur.x, 815 - cur.y);
          g.paint();
        }""")
        p.wait_for_timeout(200)
        p.locator('#ostrov canvas').screenshot(path=str(Path(os.environ['Z02_SHOTS']) / 'Z02_live_night.png'))

    v7['shop'](p)
    p.evaluate(v7['START'])
    p.wait_for_timeout(2200)
    z08 = p.evaluate('results()')
    p.tap('#extra-close')
    assert z08['frames'] > 10 and z08['fps'] >= 30, z08
    assert z08['peakMiB'] < 95.0, z08
    print(f'  [{name}] Winter Night + Z08 Shop PASS: animals=7, fps={z08["fps"]}, peakMiB={z08["peakMiB"]}, maxGap={z08["maxFrameGapMs"]}ms', flush=True)
    p.close()

    # 5. Reduced motion: 0.0 px drift over 1.2s, all idle & inside zones
    p = open_scene(browser, base, s_full, (390, 844), reduced=True, errors=errors)
    p0 = p.evaluate('aktivnyOstrov.metrics().animalPoses')
    assert len(p0) == 11 and all(not a['moving'] and a['pose'] == 'idle' for a in p0), p0
    p.wait_for_timeout(1200)
    p1 = p.evaluate('aktivnyOstrov.metrics().animalPoses')
    max_drift = max(max(abs(a['x'] - b['x']), abs(a['y'] - b['y']), abs(a['lift'] - b['lift'])) for a, b in zip(p0, p1))
    assert max_drift == 0, f'Reduced motion drifted: {max_drift}'
    assert all(p.evaluate('([u,x,y])=>aktivnyOstrov.animalInZone(u,x,y)', [a['uid'], a['x'], a['y']]) for a in p1)
    assert p.evaluate('platnyHernyStav(readV7(), 7)')
    print(f'  [{name}] Reduced Motion PASS: animals=11 settled, drift={max_drift}px', flush=True)
    p.close()

    assert not errors['js'] and not errors['http'], errors
    print(f'PASS {name} Z02 JS/HTTP=0', flush=True)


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
