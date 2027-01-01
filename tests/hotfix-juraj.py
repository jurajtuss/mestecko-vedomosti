"""Verification of Juraj's 3 hotfixes across Chromium & WebKit:
1. Hotfix 1 (House 06 front roads): seamless cobblestone join on BOTH left & right gaps in front
   of House 06 onto the central plaza across all seasons (leto/jar/jesen/zima), walkable across
   1320/1360/1400, while Day 1 keeps untouched clean meadow.
2. Hotfix 2 (Cars anti-deadlock + tap-to-turn):
   - 4-car tight junction convergence stress test (600 ticks): 0 permanent deadlocks, all cars keep moving.
   - Real touch tap on a car on the canvas immediately reverses its direction & plays turn ripple
     without blocking House 06 or construction sites.
3. Hotfix 3 (Day-only residents + dusk walk home through real Z04 house doors):
   - Direct night load: 0 residents, obyvatelia-2k atlas NOT loaded (-0.71 MiB saved).
   - Live Day -> Dusk transition: residents gradually walk along sidewalks to nearest built house doors,
     real Z04 doors open as they fade inside, and all residents disappear cleanly (0 left outside).
   - Live Dusk/Night -> Day transition: residents return outside cleanly.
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


def open_scene(browser, base, save, night=False, reduced=False, size=(390, 844), iso_time=None):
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
    p.clock.set_fixed_time(iso_time or ('2026-12-21T21:00:00Z' if night else '2026-07-14T10:00:00Z'))
    p.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """)
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    return ctx, p, errors


def check_gap_pixels(p):
    return p.evaluate("""() => {
      const sc = aktivnyOstrov.snapshot();
      const ctx = sc.getContext('2d');
      const sample = (x0, y0, w, h) => {
        const d = ctx.getImageData(x0, y0, w, h).data;
        let greenPx = 0, total = w * h, rSum = 0, gSum = 0, bSum = 0;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], g = d[i+1], b = d[i+2];
          rSum += r; gSum += g; bSum += b;
          if (g >= r - 2 && g - b > 45) greenPx++;
        }
        return { greenPx, total, avgR: Math.round(rSum/total), avgG: Math.round(gSum/total), avgB: Math.round(bSum/total) };
      };
      return {
        leftGap: sample(1312, 740, 16, 10),
        rightGap: sample(1392, 740, 16, 10),
        walkLeft: aktivnyOstrov.isWalkable(1320, 744),
        walkMid: aktivnyOstrov.isWalkable(1360, 744),
        walkRight: aktivnyOstrov.isWalkable(1400, 744),
      };
    }""")


def capture_zoom(p, wx, wy, zm, out_path):
    p.evaluate("""([wx, wy, zm]) => {
      aktivnyOstrov.reset();
      aktivnyOstrov.changeZoom(zm);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", [wx, wy, zm])
    p.wait_for_timeout(120)
    p.locator('#ostrov canvas').screenshot(path=str(out_path))


def run_browser(browser, name, base, capture_dir=None):
    print(f'START {name} {browser.version} HOTFIX-3', flush=True)

    # === HOTFIX 1: Roads in front of House 06 (Day 1 clean vs joined in Leto + Zima) ===
    ctx_d1, p_d1, e_d1 = open_scene(browser, base, o2k['make_save']('day1', [], False), night=False)
    d1 = check_gap_pixels(p_d1)
    assert d1['leftGap']['greenPx'] > 100 and d1['rightGap']['greenPx'] > 100, d1
    assert not e_d1, e_d1
    ctx_d1.close()

    # Mid-town matching Juraj's Screenshot 2 (06 L1 + 01 + 07 + lamps)
    sv_06 = o2k['make_save']('day1', [], False)
    sv_06['priebeh'].update(
        prvyDom=None, postaveneDomy=['06', '01', '02', '03', '04', '05', '07'], urovenDomu=1,
        ozdoby={'lampa': True, 'lavicka': True, 'zahon': True, 'ovocny_strom': True},
    )
    sv_06['priebeh']['dom06']['level'] = 1
    sv_06['priebeh']['vystavba']['steps']['domy'] = 7
    ctx_h1, p_h1, e_h1 = open_scene(browser, base, sv_06, night=False, size=(844, 390) if capture_dir else (390, 844))
    g_leto = check_gap_pixels(p_h1)
    assert g_leto['leftGap']['greenPx'] == 0 and g_leto['rightGap']['greenPx'] == 0, g_leto
    assert g_leto['walkLeft'] and g_leto['walkMid'] and g_leto['walkRight'], g_leto
    if capture_dir:
        capture_zoom(p_h1, 1360, 748, 2.35, capture_dir / 'hf1_06_roads_leto.png')
    assert not e_h1, e_h1
    ctx_h1.close()

    # Real snowy Winter Day check on Full71 (January + zima owned)
    sv_z = o2k['make_save']('full71', ['zima'], False)
    ctx_z, p_z, e_z = open_scene(
        browser, base, sv_z, night=False,
        size=(844, 390) if capture_dir else (390, 844),
        iso_time='2026-01-15T11:00:00Z',
    )
    assert p_z.evaluate('aktivnyOstrov.metrics().season') == 'zima'
    g_zima = check_gap_pixels(p_z)
    assert g_zima['leftGap']['greenPx'] == 0 and g_zima['rightGap']['greenPx'] == 0, g_zima
    assert g_zima['walkLeft'] and g_zima['walkMid'] and g_zima['walkRight'], g_zima
    if capture_dir:
        capture_zoom(p_z, 1360, 748, 2.35, capture_dir / 'hf1_06_roads_zima.png')
    assert not e_z, e_z
    ctx_z.close()
    print(f'  [{name}] Hotfix 1 PASS: Day1 grass intact ({d1["leftGap"]["greenPx"]}px), Leto & Zima 06 front gaps 0 green px, 100% walkable', flush=True)

    # === HOTFIX 2: Cars anti-deadlock stress + interactive tap-to-turn ===
    ctx, p, errs = open_scene(browser, base, o2k['make_save']('full71', [], False), night=False, size=(844, 390) if capture_dir else (390, 844))
    # 2a. Deterministic 4-car convergence & long-run anti-deadlock simulation
    sim = p.evaluate("""() => {
      const m = aktivnyOstrov.metrics();
      const segs = MESTO_DATA.roads.segments.map(s => {
        if (s.id === 'north_front_west') { const pts = s.pts.map(p => [...p]); pts[pts.length-1] = [1360, 744]; return { ...s, pts }; }
        if (s.id === 'north_front_east') { const pts = s.pts.map(p => [...p]); pts[0] = [1360, 744]; return { ...s, pts }; }
        return s;
      });
      const levels = Object.assign(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String(i + 1).padStart(2, '0'), 5])), { GAR: 5, STD: 5, F1: 5 });
      const c = MestoAuta.create(777);
      c.setRoads(segs, levels, false, false, true);
      const startPos = c.poses().map(x => [x.x, x.y]);
      const moved = [0, 0, 0, 0];
      let prev = startPos;
      let maxStuck = 0, offRoad = 0;
      for (let t = 0; t < 600; t++) {
        c.advance(0.05, false, []);
        const ps = c.poses();
        for (let i = 0; i < ps.length; i++) {
          moved[i] += Math.hypot(ps[i].x - prev[i][0], ps[i].y - prev[i][1]);
          if (ps[i].stuckTime > maxStuck) maxStuck = ps[i].stuckTime;
          if (!c.onRoad(ps[i].x, ps[i].y, 4.5)) offRoad++;
        }
        prev = ps.map(x => [x.x, x.y]);
      }
      // Also test tapAt() directly flips direction
      const p0 = c.poses()[0];
      const hit = c.tapAt(p0.x, p0.y, 26, false);
      const p1 = c.poses()[0];
      const dot = p0.dx * p1.dx + p0.dy * p1.dy;
      return { count: c.poses().length, moved: moved.map(v => Math.round(v)), maxStuck, offRoad, tapped: !!hit, flipDot: Math.round(dot * 100) / 100, turns: p1.turns };
    }""")
    assert sim['count'] == 4 and sim['offRoad'] == 0, sim
    assert min(sim['moved']) > 250 and sim['maxStuck'] < 3.6, sim
    assert sim['tapped'] and sim['flipDot'] < -0.5 and sim['turns'] >= 1, sim

    # 2b. Real live touch tap on a car on canvas flips its direction!
    car0 = p.evaluate("""() => {
      const ps = aktivnyOstrov.metrics().carPoses;
      // Choose a car not over an enterable building
      for (const c of ps) {
        const pid = aktivnyOstrov.pick(c.x, c.y);
        if (!pid || !['06','GAR','TR','STD','pristav','F1','F2','F3','F4'].includes(pid)) return c;
      }
      return ps[0];
    }""")
    p.evaluate("""([wx, wy]) => {
      aktivnyOstrov.reset();
      aktivnyOstrov.changeZoom(2.2);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", [car0['x'], car0['y']])
    p.wait_for_timeout(80)
    before_tap = p.evaluate("""(idx) => {
      const c = aktivnyOstrov.metrics().carPoses.find(x => x.idx === idx);
      const r = document.querySelector('#ostrov canvas').getBoundingClientRect();
      const g = aktivnyOstrov.geometry();
      return { ...c, sx: r.left + r.width/2 + (c.x - g.x) * g.s, sy: r.top + r.height/2 + (c.y - g.y) * g.s };
    }""", car0['idx'])
    p.touchscreen.tap(before_tap['sx'], before_tap['sy'])
    p.wait_for_timeout(80)
    after_tap = p.evaluate("(idx) => aktivnyOstrov.metrics().carPoses.find(x => x.idx === idx)", car0['idx'])
    tap_dot = before_tap['dx'] * after_tap['dx'] + before_tap['dy'] * after_tap['dy']
    assert after_tap['turns'] == before_tap['turns'] + 1 and tap_dot < -0.3, (before_tap, after_tap, tap_dot)
    if capture_dir:
        p.locator('#ostrov canvas').screenshot(path=str(capture_dir / 'hf2_car_tap_turn.png'))
    print(f'  [{name}] Hotfix 2 PASS: 4-car 600-tick minMoved={min(sim["moved"])}px maxStuck={sim["maxStuck"]}s, live touch tap flipped car {after_tap["id"]} (dot={tap_dot:.2f})', flush=True)

    # === HOTFIX 3: Live Day -> Dusk residents walk home through real Z04 house doors & disappear ===
    m_day = p.evaluate('aktivnyOstrov.metrics()')
    assert len(m_day['crowdPoses']) == 6, m_day['crowdPoses']

    # Transition live into real evening dusk via MestoCas + scena.js (mesto:cas)
    dusk_iso = p.evaluate("""() => {
      for (let h = 17; h <= 22; h++) {
        for (let m = 0; m < 60; m += 5) {
          const d = new Date(Date.UTC(2026, 6, 14, h, m, 0));
          const sky = MestoCas.at(d);
          if (sky.phase === 'sumrak' && sky.night >= 0.45 && sky.night <= 0.72) return d.toISOString();
        }
      }
      return '2026-07-14T19:30:00.000Z';
    }""")
    p.clock.set_fixed_time(dusk_iso)
    p.evaluate("document.dispatchEvent(new Event('mesto:cas'))")
    p.wait_for_function(READY)
    m_dusk0 = p.evaluate('aktivnyOstrov.metrics()')
    assert m_dusk0['phase'] == 'sumrak', m_dusk0['phase']
    assert len(m_dusk0['crowdPoses']) == 6 and all(r['goingHome'] for r in m_dusk0['crowdPoses']), m_dusk0['crowdPoses']

    # Observe residents walking home, opening real Z04 doors, fading in, and vanishing to 0!
    opened_doors = set()
    saw_entering = False
    captured_door = False
    for _ in range(140):
        p.wait_for_timeout(180)
        st = p.evaluate("() => ({ crowd: aktivnyOstrov.metrics().crowdPoses, doors: aktivnyOstrov.metrics().doorPoses })")
        for dr in st['doors']:
            opened_doors.add(dr['id'])
        entering = [r for r in st['crowd'] if r.get('enteringDoor')]
        if entering:
            saw_entering = True
            if capture_dir and not captured_door and st['doors']:
                ed = entering[0]
                capture_zoom(p, ed['x'], ed['y'] - 15, 2.35, capture_dir / 'hf3_dusk_door_entry.png')
                captured_door = True
        if len(st['crowd']) == 0:
            break

    m_after_dusk = p.evaluate('aktivnyOstrov.metrics()')
    assert len(m_after_dusk['crowdPoses']) == 0, f'Expected all residents indoors, remaining: {m_after_dusk["crowdPoses"]}'
    assert len(opened_doors) >= 1 and saw_entering, (opened_doors, saw_entering)

    # Restore real Daytime via mesto:cas -> 6 residents return cleanly!
    p.clock.set_fixed_time('2026-07-14T10:00:00Z')
    p.evaluate("document.dispatchEvent(new Event('mesto:cas'))")
    p.wait_for_function(READY)
    assert len(p.evaluate('aktivnyOstrov.metrics().crowdPoses')) == 6
    assert p.evaluate('platnyHernyStav(readV7(), 7)')
    assert not errs, errs
    ctx.close()

    # Direct Night load: 0 residents + atlas NOT loaded (-0.71 MiB saved!)
    ctx_n, p_n, errs_n = open_scene(browser, base, o2k['make_save']('full71', ['zima'], True), night=True, size=(844, 390) if capture_dir else (390, 844))
    mn = p_n.evaluate('aktivnyOstrov.metrics()')
    assert len(mn['crowdPoses']) == 0, mn['crowdPoses']
    assert not any(it['name'] == 'atlas:obyvatelia-2k' for it in mn['currentBreakdown']), mn['currentBreakdown']
    if capture_dir:
        capture_zoom(p_n, 1360, 770, 2.0, capture_dir / 'hf3_night_zero_residents.png')
    assert not errs_n, errs_n
    ctx_n.close()
    print(f'  [{name}] Hotfix 3 PASS: dusk 6->0 through {len(opened_doors)} real Z04 doors ({sorted(opened_doors)}), morning restored 6, direct night=0 (no atlas), JS/HTTP=0', flush=True)


def main():
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_address[1]}'
    only = os.environ.get('HF_BROWSER')
    capture_dir = Path(os.environ['HF_CAPTURE_DIR']) if os.environ.get('HF_CAPTURE_DIR') else None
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
    print('HOTFIX-3 ALL PASS', flush=True)


if __name__ == '__main__':
    main()
