"""Wave 2 V03. Test the real entry screens with disposable profiles and no live requests."""
import functools
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import runpy
import threading
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))
SAVE = 'mestecko-vedomosti-stav'
PHONE = [(390, 844), (844, 390)]
CAPTURE = os.getenv('V03_SCREENSHOTS')

# Observe every finished scene from before the first script, including clock updates.
WATCH = """() => {
  window.scenes = [];
  window.readSave = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
  document.addEventListener('mesto:hotovo', () => {
    const m = aktivnyOstrov.metrics();
    scenes.push([document.body.dataset.pohlad, m.activeParcels, m.revealedRoads, m.revealedPlazas]);
  }, true);
}"""

# Bounds of the actual camera, the screen-space badge and the outer rim of the square.
# Hit testing catches controls obscured by another visible layer even inside the viewport.
CHECK = """view => {
  const a = aktivnyOstrov, m = a.metrics(), g = a.geometry(), c = document.querySelector('#ostrov canvas');
  const at = (x, y) => [g.rect.left + g.cw/2 + (x-g.x)*g.s, g.rect.top + g.ch/2 + (y-g.y)*g.s];
  const [left, top] = at(0,0), [right, bottom] = at(...m.canvasSize);
  const errors = [];
  if (left > g.rect.left+.01 || top > g.rect.top+.01 || right < g.rect.right-.01 || bottom < g.rect.bottom-.01)
    errors.push(['uncovered', left, top, right, bottom]);
  const controls = ['#zvuk', '#pomoc'];
  let badge, plot;
  if (view === 'hra') {
    controls.push('#uvitanie-zacat', '#jazyk', '#otvor-rodic');
    const dock = document.querySelector('.dok-pas .dok');
    if (dock.scrollWidth > dock.clientWidth + 2 || !document.querySelector('.dok-sipka').hidden)
      errors.push('clipped parent button');
    if (getComputedStyle(document.querySelector('#mapa-vyber')).opacity === '1')
      controls.push('#mapa-objekt', '#mapa-vyber button[type=submit]');
    const f = MESTO_DATA.fountain, site = MESTO_DATA.parts['06/Site'], tag = a.siteLabelFor('06');
    badge = [g.rect.left + tag.x, g.rect.top + tag.y];
    plot = at(site.x+site.w/2, site.y+site.h/2);
    if (a.pick(...a.world(...plot)) !== 'stavba/06' || a.pick(f.cx,f.cy) !== 'fontana') errors.push('pick');
    const points = [plot, badge, at(f.cx,f.cy), at(f.cx,f.cy+f.outerRy+10)];
    for (const sign of [-1,1]) {
      points.push(at(f.cx+sign*f.outerRx, f.cy));
      for (const edge of [-1,1]) {
        points.push([badge[0]+sign*tag.w/2, badge[1]+edge*tag.h/2]);
        points.push(at(site.x+(sign+1)*site.w/2, site.y+(edge+1)*site.h/2));
      }
    }
    for (const pos of points) if (document.elementFromPoint(...pos)!==c) errors.push(['obscured', ...pos]);
  } else if (view === 'jazyk') {
    const flags = document.querySelectorAll('#uvod-jazyky button');
    if (flags.length !== 7 || document.querySelector('#vek').getClientRects().length) errors.push('language first');
    controls.push('#uvod-jazyky button');
  } else controls.push('#vek','#rocnik','#vek-form button');
  for (const selector of controls) {
    const nodes = document.querySelectorAll(selector);
    if (!nodes.length) errors.push(['missing',selector]);
    for (const node of nodes) {
      const r = node.getBoundingClientRect();
      if (node.disabled || !node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        errors.push(['control',selector,node.textContent,r.y,r.bottom]);
    }
  }
  return {errors, badge, plot, peak:m.peakBitmapRamMiB, fps:m.avgFps, layers:m.activeParcels,
    roads:m.revealedRoads, plazas:m.revealedPlazas, camera:[g.x,g.y,g.zoom]};
}"""


def ready(p, view):
    p.wait_for_function("""v=>document.body.dataset.pohlad===v &&
        !document.querySelector('[data-obrazovka="'+v+'"]').hidden &&
        window.aktivnyOstrov?.snapshot()?.width===2720 && !document.querySelector('#ostrov canvas[aria-busy=true]') &&
        (v!=='hra' || !document.querySelector('#uvitanie-zacat').closest('[hidden]'))""", arg=view)
    p.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))')


def check(p, view, capture=None):
    ready(p, view)
    result = p.evaluate(CHECK, view)
    assert not result['errors'], (p.viewport_size, view, result)
    assert result['peak'] < 95.0 and not result['roads'] and not result['plazas'], result
    assert result['layers'] == (['06/Site', 'fontana'] if view == 'hra' else ['fontana']), result
    if CAPTURE and capture:
        folder = Path(CAPTURE) / capture
        folder.mkdir(exist_ok=True, parents=True)
        p.screenshot(path=str(folder / f"{p.viewport_size['width']}-{view}.png"), scale='css')
    return result


def page(b, url, errors, width, height, fixture=None):
    mobile = width <= 900
    p = b.new_page(viewport=dict(width=width, height=height), device_scale_factor=2 if mobile else 1,
                   is_mobile=mobile, has_touch=mobile, locale='sk-SK', timezone_id='Europe/Bratislava',
                   reduced_motion='reduce' if fixture else 'no-preference')
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.set_default_timeout(15000)
    p.clock.set_fixed_time('2026-12-21T20:00:00Z' if fixture else '2026-07-14T10:00:00Z')
    p.add_init_script('(' + WATCH + ')()')
    if fixture:
        p.add_init_script(f'if (window===top && !localStorage.getItem("{SAVE}")) ' +
                          f'localStorage.setItem("{SAVE}", JSON.stringify({json.dumps(fixture)}))')
    p.goto(url, wait_until='domcontentloaded')
    return p


def read(p):
    raw = p.evaluate(f'localStorage.getItem("{SAVE}")')
    assert raw and p.evaluate('s=>platnyHernyStav(JSON.parse(s),7)', raw)
    return json.loads(raw)


def preview(p):
    scenes = p.evaluate('scenes')
    assert scenes and all(v in ('jazyk', 'vek') and layers == ['fontana'] and not roads and not plazas
                          for v, layers, roads, plazas in scenes), scenes
    assert not p.evaluate(r"""performance.getEntriesByType('resource').map(e=>e.name)
        .filter(url=>/assets2k\/(parcels\/|shop\/|V1_roads)/.test(url))""")
    assert p.locator('#ostrov').evaluate('el=>el.inert')


def fresh(b, name, url, errors, width, height):
    p = page(b, url, errors, width, height)
    tap = p.tap if (width, height) in PHONE else p.click
    check(p, 'jazyk', name)
    tap('[data-akcia="jazyk-sk"]')
    p.locator('#vek').fill('6')
    check(p, 'vek', name)
    preview(p)
    tap('#vek-form button[type=submit]')
    p.wait_for_function("window.aktivnyOstrov.siteLabelFor('06') && MestoKresba.dressed({})")
    result = check(p, 'hra', name)
    assert not p.locator('#ostrov').evaluate('el=>el.inert')
    assert read(p)['priebeh']['prvyDom'] == 0
    tap('#pomoc')
    p.locator('#napoveda[open]').wait_for()
    tap('#napoveda form button')
    p.locator('#napoveda').wait_for(state='hidden')
    choose = p.touchscreen.tap if (width, height) in PHONE else p.mouse.click
    # The badge, the painted plot and the welcome action should resume the same attempt.
    question_id = None
    for target in ['badge', 'plot', 'button']:
        if target == 'button':
            tap('#uvitanie-zacat')
        else:
            choose(*result[target])
        p.locator('#otazkovy-dialog[open] #mat-volby button').first.wait_for()
        q = read(p)['cakajuce']['otazka']
        if question_id is None:
            question_id = q['id']
        assert q['id'] == question_id
        tap('#otazka-spat')
        result = check(p, 'hra')

    before = read(p)
    x, y = result['plot']
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x+62, y+16, steps=4)
    p.mouse.up()
    p.wait_for_function('x=>Math.abs(aktivnyOstrov.geometry().x-x)>1', arg=result['camera'][0])
    canvas = p.locator('#ostrov canvas')
    canvas.press('-')
    p.wait_for_function('z=>aktivnyOstrov.geometry().zoom < z', arg=result['camera'][2])
    canvas.press('Home')
    check(p, 'hra')
    canvas.press('Enter')
    assert p.evaluate("document.activeElement.id === 'mapa-objekt'")
    if (width, height) in PHONE:
        p.set_viewport_size(dict(width=height, height=width))
        check(p, 'hra')
        p.set_viewport_size(dict(width=width, height=height))
    p.locator('#mapa-objekt').press('Tab')
    p.keyboard.press('Tab')
    reset = check(p, 'hra')
    assert all(abs(a-b) < .01 for a, b in zip(result['camera'], reset['camera'])), reset
    assert read(p) == before, 'camera changed v7'
    p.reload(wait_until='domcontentloaded')
    check(p, 'hra')
    saved = read(p)
    assert saved['cakajuce']['otazka']['id'] == question_id and saved['priebeh']['prvyDom'] == 0
    if width == 390:
        # A non-zero step must survive rotation and reload with its actual painted frame.
        tap('#uvitanie-zacat')
        p.locator('#otazkovy-dialog[open] #mat-volby button').first.wait_for()
        runpy.run_path(str(ROOT / 'tests/uvodny-dom.py'))['answer'](p)
        p.wait_for_function("""()=>readSave().priebeh.prvyDom===1 &&
            aktivnyOstrov.metrics().usedWebPs.includes('parcels/06_B01.webp')""")
        tap('#otazka-spat')
        check(p, 'hra')
        started = read(p)
        p.set_viewport_size(dict(width=844, height=390))
        check(p, 'hra')
        assert read(p) == started
        p.reload(wait_until='domcontentloaded')
        check(p, 'hra')
        assert read(p)['priebeh']['prvyDom'] == 1
        assert p.evaluate("aktivnyOstrov.metrics().usedWebPs.includes('parcels/06_B01.webp')")
    print(name, width, 'entry, controls, camera, reload OK', result['peak'], 'MiB')
    p.context.close()


def returning(b, name, url, errors):
    # Older profiles may already own a whole city while waiting for the initial choices.
    fixture = common['make_save']('full71', ['zima'])
    fixture['nastavenia'] = dict(jazyk='sk', zvuk=False, zvolenyJazyk=False, vek=None)
    p = page(b, url, errors, 390, 844, fixture)
    check(p, 'jazyk')
    p.tap('[data-akcia="jazyk-sk"]')
    p.fill('#vek', '9')
    check(p, 'vek')
    p.reload(wait_until='domcontentloaded')
    check(p, 'vek')
    preview(p)
    p.fill('#vek', '9')
    p.tap('#vek-form button[type=submit]')
    p.wait_for_function("""()=>document.body.dataset.pohlad==='hra' &&
        !document.querySelector('#ostrov canvas[aria-busy=true]') && aktivnyOstrov.metrics().activeParcels.includes('06/5/body')""")
    m = p.evaluate('aktivnyOstrov.metrics()')
    assert 'shop/fontana' in m['activeParcels'] and m['revealedRoads'] and m['season'] == 'zima'
    assert m['peakBitmapRamMiB'] < 95.0
    saved = read(p)
    for k in ('postaveneDomy', 'ozdoby', 'dom06', 'vystavba'):
        assert saved['priebeh'][k] == fixture['priebeh'][k], k
    p.set_viewport_size(dict(width=844, height=390))
    p.locator('#ostrov canvas').press('Home')
    p.wait_for_timeout(120)
    assert read(p) == saved
    print(name, 'returning winter night v7 OK', m['peakBitmapRamMiB'], 'MiB')
    p.context.close()


def run():
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(common['QuietHandler'], directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/hra/index.html'
    try:
        with sync_playwright() as pw:
            for name in os.getenv('BROWSERS', 'chromium,webkit').split(','):
                errors = []
                opts = dict(executable_path=os.getenv(name.upper()+'_PATH'))
                if name == 'chromium':
                    opts['args'] = ['--no-sandbox', '--disable-dev-shm-usage']
                b = getattr(pw, name).launch(**opts)
                try:
                    for w, h in PHONE + [(1366, 768)]:
                        fresh(b, name, url, errors, w, h)
                    returning(b, name, url, errors)
                    assert not errors, errors
                    print('PASS', name, b.version)
                finally:
                    b.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    run()
