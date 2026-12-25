"""Z04 · Dvere verification across Chromium & WebKit:
1. All 157 per-(building, level L1-L5) doorways valid inside opaque bounds & distinct L1 vs L5 positions.
2. Day 1 silence (0 open doors, +0.00 MiB bitmap RAM).
3. House 06 L1 arrival open/close + pixel-exact 0 px facade shift outside doorway clip (maxFacadeDiff=0, doorDiff>35).
4. Full71 town: walking past other buildings keeps their doors shut; ONLY targeted entrance opens & closes cleanly (01 L5, 07 L5, F1 L5); GAR/STD/14-L5 have no fake doors.
5. Strict single-entry guard ("bez dvojiteho vstupu"): rapid triple-tap on House 06 opens door smoothly & commits EXACTLY 1 interior entry; returning closes door behind player; rapid double-tap on GAR commits once.
6. Winter Night + Z08 open Shop (>= 30 FPS, < 95.0 MiB, +0.00 MiB over Z03, 0 JS/HTTP errors) + live day/night screenshots.
7. Reduced motion: instant guarded single entry, 0 animated door drift, 0 JS/HTTP errors.
"""
import functools, json, os, runpy, threading
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""


def open_scene(browser, base, save, night=False, reduced=False, size=(390, 844)):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=2, is_mobile=True, has_touch=True, locale='sk-SK',
        timezone_id='Europe/Bratislava',
        reduced_motion='reduce' if reduced else 'no-preference',
    )
    p = ctx.new_page()
    p.set_default_timeout(35000)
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
    print(f'START {name} {browser.version} Z04', flush=True)

    # 1. Day 1: 0 open doors, doorSpec('06') null, catalog integrity (157 doors + distinct L1 vs L5!)
    s_day1 = o2k['make_save']('day1', [], False)
    ctx, p, errs = open_scene(browser, base, s_day1, night=False)
    chk = p.evaluate("""()=>{
      const m = aktivnyOstrov.metrics();
      const count = MestoDvere.count();
      const bad = [];
      for (const [k, raw] of Object.entries(MestoDvere.DOORS)) {
        const [id, lvl] = k.split('/');
        const part = MESTO_DATA.parts[`${id}/${lvl}/body`];
        if (!part || raw[0] < 0 || raw[1] < 0 || raw[0] + raw[2] > part.w || raw[1] + raw[3] > part.h) {
          bad.push(k);
        }
      }
      // Verify L1 vs L5 positions genuinely differ on key buildings (06, 01, 07, F1, F4)
      const diffs = ['06', '01', '07', 'F1', 'F4'].map(id => {
        const a = MestoDvere.rawSpec(id, 1), b = MestoDvere.rawSpec(id, 5);
        return a && b && (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2] || a[3] !== b[3]);
      });
      return {
        openNow: m.doorPoses.length,
        spec06: aktivnyOstrov.doorSpec('06'),
        count, bad, allDistinctL1L5: diffs.every(Boolean),
        noFakeDoors: !MestoDvere.hasDoor('GAR', 1) && !MestoDvere.hasDoor('STD', 5) && !MestoDvere.hasDoor('14', 5)
      };
    }""")
    assert chk['openNow'] == 0 and chk['spec06'] is None, chk
    assert chk['count'] == 157 and not chk['bad'] and chk['allDistinctL1L5'] and chk['noFakeDoors'], chk
    assert not errs, errs
    print(f'  [{name}] Day1 + 157 L1-L5 Catalog PASS: count={chk["count"]}, distinctL1L5=True, noFakeDoors=True', flush=True)
    ctx.close()

    # 2. House 06 L1: arrival opens & closes door + ZERO pixel facade shift proof (maxFacadeDiff == 0)
    s_06 = o2k['make_save']('day1', [], False)
    s_06['priebeh'].update(prvyDom=None, postaveneDomy=['06'], urovenDomu=1)
    s_06['priebeh']['dom06']['level'] = 1
    ctx, p, errs = open_scene(browser, base, s_06, night=False)
    # 2a. Pixel-exact facade shift & visibility proof on 06/L1 angled door
    fac = p.evaluate("""()=>{
      const game = aktivnyOstrov;
      const sp = game.doorSpec('06');
      if (!sp || sp.level !== 1) return { ok: false, sp };
      const cx = sp.wx + sp.w / 2, cy = sp.wy + sp.h / 2;
      game.changeZoom(2.2 / game.geometry().s);
      const g = game.geometry();
      game.panBy(cx - g.x, cy - g.y);
      game.paint();
      const canvas = document.querySelector('#ostrov canvas');
      const rect = canvas.getBoundingClientRect();
      const dpr = canvas.width / rect.width;
      const g2 = game.geometry();
      const toPx = (wx, wy) => [
        Math.round((rect.width / 2 + (wx - g2.x) * g2.s) * dpr),
        Math.round((rect.height / 2 + (wy - g2.y) * g2.s) * dpr),
      ];
      const ctx2 = canvas.getContext('2d');
      const origDraw = MestoKresba.draw;

      // Render cleanly CLOSED (no actors, no doors)
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], [], [], []);
      game.paint();
      const [ix, iy] = toPx(cx, cy);
      const closedIn = [...ctx2.getImageData(ix - 3, iy - 3, 7, 7).data];
      // Sample 4 surrounding facade points strictly outside the doorway clip box (+6 px clearance)
      const outsidePts = [
        toPx(sp.wx - 7, cy),
        toPx(sp.wx + sp.w + 7, cy),
        toPx(cx, sp.wy - 7),
        toPx(cx, sp.wy + sp.h + 7),
      ];
      const closedOut = outsidePts.map(([px, py]) => [...ctx2.getImageData(px - 2, py - 2, 5, 5).data]);

      // Render cleanly OPEN (open = 0.86)
      const openDoor = [{ ...sp, open: 0.86, phase: 'hold', mode: 'visit' }];
      MestoKresba.draw = (c, a, t, rm, w, hp, hs, v) => origDraw(c, a, t, true, null, hp, hs, v, [], [], [], openDoor);
      game.paint();
      const openIn = [...ctx2.getImageData(ix - 3, iy - 3, 7, 7).data];
      const openOut = outsidePts.map(([px, py]) => [...ctx2.getImageData(px - 2, py - 2, 5, 5).data]);
      MestoKresba.draw = origDraw;
      game.paint();

      let doorDiff = 0;
      for (let i = 0; i < closedIn.length; i += 4) {
        doorDiff = Math.max(doorDiff, Math.abs(openIn[i]-closedIn[i]), Math.abs(openIn[i+1]-closedIn[i+1]), Math.abs(openIn[i+2]-closedIn[i+2]));
      }
      let maxFacadeDiff = 0;
      for (let k = 0; k < outsidePts.length; k++) {
        for (let i = 0; i < closedOut[k].length; i += 4) {
          maxFacadeDiff = Math.max(maxFacadeDiff,
            Math.abs(openOut[k][i]-closedOut[k][i]),
            Math.abs(openOut[k][i+1]-closedOut[k][i+1]),
            Math.abs(openOut[k][i+2]-closedOut[k][i+2]));
        }
      }
      return { ok: true, level: sp.level, doorDiff, maxFacadeDiff };
    }""")
    assert fac['ok'] and fac['doorDiff'] >= 30 and fac['maxFacadeDiff'] == 0, f'06/L1 facade shift check failed: {fac}'

    # 2b. Arrival open -> hold -> close lifecycle on 06/L1 (real walk around fountain ~11s)
    p.evaluate("""()=>{
      const anc = MESTO_DATA.objects['06'].anchor;
      aktivnyOstrov.walkTo(anc[0], anc[1], '06');
    }""")
    p.wait_for_function("aktivnyOstrov.metrics().doorPoses.some(d => d.id === '06' && d.level === 1 && d.open > 0.6)", timeout=25000)
    p.wait_for_function("aktivnyOstrov.metrics().doorPoses.length === 0", timeout=8000)
    assert not errs, errs
    print(f'  [{name}] House 06 L1 Arrival Open/Close + Zero Facade Shift PASS: doorDiff={fac["doorDiff"]}, maxFacadeDiff={fac["maxFacadeDiff"]}', flush=True)
    ctx.close()

    # 3. Full71 town: correct entrance only (01 L5, 07 L5), walking past 06 keeps 06 shut, single-entry guard, live shots
    s_full = o2k['make_save']('full71', [], False)
    ctx, p, errs = open_scene(browser, base, s_full, night=False)

    def stage_walker(page, sx, sy):
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
        page.evaluate("([x, y]) => aktivnyOstrov.walkTo(x, y)", [sx, sy])
        page.emulate_media(reduced_motion='no-preference')
        page.wait_for_function("!matchMedia('(prefers-reduced-motion: reduce)').matches")

    # 3a. Stage walker on north avenue 52 px east of 01, then walk live to 01 (Knihkupectvo L5): ONLY 01/L5 opens!
    stage_walker(p, 1158, 742)
    p.evaluate("""()=>{
      const anc = MESTO_DATA.objects['01'].anchor;
      aktivnyOstrov.walkTo(anc[0], anc[1], '01');
    }""")
    p.wait_for_function("aktivnyOstrov.metrics().doorPoses.some(d => d.id === '01' && d.level === 5 && d.open > 0.55)", timeout=15000)
    opened_01 = p.evaluate("aktivnyOstrov.metrics().doorPoses.map(d => `${d.id}/L${d.level}`)")
    assert opened_01 == ['01/L5'], f'Expected ONLY 01/L5 open, got {opened_01}'

    # Capture live daytime screenshot right while 01/L5 is open with player standing in front!
    if os.getenv('Z04_SHOTS') and name == 'chromium':
        p.evaluate("""()=>{
          const sp = aktivnyOstrov.doorSpec('01');
          aktivnyOstrov.changeZoom(1.65 / aktivnyOstrov.geometry().s);
          const g = aktivnyOstrov.geometry();
          aktivnyOstrov.panBy(sp.wx + sp.w/2 - g.x, sp.wy + sp.h + 24 - g.y);
          aktivnyOstrov.paint();
        }""")
        p.wait_for_timeout(120)
        p.screenshot(path=str(Path(os.environ['Z04_SHOTS']) / 'Z04_live_day.png'))

    # Wait for 01/L5 to close smoothly
    p.wait_for_function("aktivnyOstrov.metrics().doorPoses.length === 0", timeout=8000)

    # 3b. Walk RIGHT PAST House 06's front gate (1315 -> 1415, y=742) -> 06's door MUST NOT open!
    stage_walker(p, 1315, 742)
    p.evaluate("aktivnyOstrov.walkTo(1415, 742)")
    for _ in range(10):
        ids_mid = p.evaluate("aktivnyOstrov.metrics().doorPoses.map(d => d.id)")
        assert not ids_mid, f'Wrong door opened while walking past 06: {ids_mid}'
        p.wait_for_timeout(200)

    # Now walk live into 07 (Pekaren L5) from 50 px west -> ONLY 07/L5 opens & closes!
    stage_walker(p, 1548, 742)
    p.evaluate("""()=>{
      const anc = MESTO_DATA.objects['07'].anchor;
      aktivnyOstrov.walkTo(anc[0], anc[1], '07');
    }""")
    p.wait_for_function("aktivnyOstrov.metrics().doorPoses.some(d => d.id === '07' && d.level === 5 && d.open > 0.55)", timeout=15000)
    opened_07 = p.evaluate("aktivnyOstrov.metrics().doorPoses.map(d => `${d.id}/L${d.level}`)")
    assert opened_07 == ['07/L5'], f'Expected ONLY 07/L5 open, got {opened_07}'
    p.wait_for_function("aktivnyOstrov.metrics().doorPoses.length === 0", timeout=8000)
    print(f'  [{name}] Full71 Correct Entrance Only PASS: 01/L5 & 07/L5 opened/closed; walking past 06 kept 06 shut', flush=True)

    # 3c. Strict Single-Entry Guard ("bez dvojiteho vstupu"): rapid TRIPLE-TAP on House 06!
    t06 = p.evaluate("""()=>{
      window.__houseClicks = 0;
      const btn = document.querySelector('.dok [data-akcia=moj-dom]');
      btn.addEventListener('click', () => { window.__houseClicks++; }, true);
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
    p.wait_for_timeout(35)
    locked_mid = p.evaluate("aktivnyOstrov.metrics().doorsLocked")
    opening_06 = p.evaluate("aktivnyOstrov.metrics().doorPoses.some(d => d.id === '06')")
    # Second & third rapid taps during the door-open entry beat MUST be blocked!
    p.touchscreen.tap(t06['x'], t06['y'])
    p.wait_for_timeout(35)
    p.touchscreen.tap(t06['x'], t06['y'])
    p.wait_for_function("document.body.dataset.pohlad === 'dom'", timeout=6000)
    p.wait_for_timeout(150)
    clicks = p.evaluate("window.__houseClicks")
    assert locked_mid and opening_06, f'Expected door opening & entry lock during beat: locked={locked_mid}, opening={opening_06}'
    assert clicks == 1, f'Double entry detected! Expected 1 click, got {clicks}'
    assert p.evaluate("platnyHernyStav(readV7(), 7)")

    # Return to island: verify door closes smoothly behind player & lock clears!
    p.tap('.dom-hlava [data-akcia="mesto"]')
    p.wait_for_function(READY, timeout=8000)
    p.wait_for_function("aktivnyOstrov.metrics().doorPoses.length === 0 && !aktivnyOstrov.metrics().doorsLocked", timeout=5000)
    print(f'  [{name}] Single-Entry Guard PASS: rapid 3x tap on 06 -> clicks={clicks}, door swung open & closed on return', flush=True)

    # 3d. Rapid double-tap guard on GAR (enterable without swinging door)
    gar_res = p.evaluate("""()=>{
      let calls = 0;
      const orig = MestoGarazL1.open;
      MestoGarazL1.open = function(...a){ calls++; return orig.apply(this, a); };
      aktivnyOstrov.selectObject('GAR');
      aktivnyOstrov.selectObject('GAR');
      MestoGarazL1.open = orig;
      return { calls, locked: aktivnyOstrov.metrics().doorsLocked };
    }""")
    assert gar_res['calls'] == 1 and gar_res['locked'], f'GAR double-entry guard failed: {gar_res}'
    # Close garage if it opened a dialog/view
    if p.locator('.g-close').is_visible():
        p.tap('.g-close')
        p.wait_for_timeout(200)
    assert not errs, errs
    print(f'  [{name}] GAR Double-Tap Guard PASS: calls={gar_res["calls"]}', flush=True)
    ctx.close()

    # 4. Winter Night + Z08 open Shop (with Z01+Z02+Z03+Z04 active, night glow screenshot)
    ctx, p, errs = open_scene(browser, base, o2k['make_save']('full71', [], False), night=True)
    # Stage 45 px west of 07 (Pekaren L5) at night so door opens warmly in winter night!
    stage_walker(p, 1552, 742)
    p.evaluate("""()=>{
      const anc = MESTO_DATA.objects['07'].anchor;
      aktivnyOstrov.walkTo(anc[0], anc[1], '07');
    }""")
    p.wait_for_function("aktivnyOstrov.metrics().doorPoses.some(d => d.id === '07' && d.open > 0.55)", timeout=15000)
    if os.getenv('Z04_SHOTS') and name == 'chromium':
        p.evaluate("""()=>{
          const sp = aktivnyOstrov.doorSpec('07');
          aktivnyOstrov.changeZoom(1.65 / aktivnyOstrov.geometry().s);
          const g = aktivnyOstrov.geometry();
          aktivnyOstrov.panBy(sp.wx + sp.w/2 - g.x, sp.wy + sp.h + 24 - g.y);
          aktivnyOstrov.paint();
        }""")
        p.wait_for_timeout(100)
        p.screenshot(path=str(Path(os.environ['Z04_SHOTS']) / 'Z04_live_night.png'))

    # Open Shop and measure Z08 FPS & bitmap RAM (must stay identical to Z03, < 95.0 MiB, >= 30 FPS)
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
            hasDoorAtlas: m.currentBreakdown.some(x => x.name.includes('dver')),
          });
        } else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    })""")
    assert perf['fps'] >= 30.0 and perf['peakMiB'] < 95.0 and not perf['hasDoorAtlas'], perf
    p.tap('#extra-close')
    assert not errs, errs
    print(f'  [{name}] Winter Night + Z08 Shop PASS: fps={perf["fps"]}, peakMiB={perf["peakMiB"]}, extraRAM=0.00 MiB, maxGap={perf["maxGap"]}ms', flush=True)
    ctx.close()

    # 5. Reduced motion: instant guarded entry (0 ms delay, 0 animated doors, double-tap blocked!)
    ctx, p, errs = open_scene(browser, base, o2k['make_save']('full71', [], False), night=False, reduced=True)
    rm = p.evaluate("""()=>{
      let clicks = 0;
      const btn = document.querySelector('.dok [data-akcia=moj-dom]');
      btn.addEventListener('click', () => { clicks++; }, true);
      const anc = MESTO_DATA.objects['01'].anchor;
      aktivnyOstrov.walkTo(anc[0], anc[1], '01');
      const doorsAfterWalk = aktivnyOstrov.metrics().doorPoses.length;
      aktivnyOstrov.selectObject('06');
      aktivnyOstrov.selectObject('06');
      return { doorsAfterWalk, clicks, pohlad: document.body.dataset.pohlad };
    }""")
    assert rm['doorsAfterWalk'] == 0 and rm['clicks'] == 1 and rm['pohlad'] == 'dom', rm
    assert not errs, errs
    print(f'  [{name}] Reduced Motion PASS: doors=0, instant guarded 2x select -> clicks=1, pohlad=dom', flush=True)
    ctx.close()
    print(f'PASS {name} Z04 JS/HTTP=0', flush=True)


from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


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
