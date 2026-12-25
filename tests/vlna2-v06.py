"""V06. Real touch entry, visible controls and return paths on disposable local v7 saves."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import runpy
import threading

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))
fixtures = runpy.run_path(str(ROOT / 'tests/vlna2-v02.py'))
LANGS = os.getenv('V06_LANGS', 'sk,en,de,ru,zh-Hans,ja,hi').split(',')
SIZES = [(320, 568), (568, 320)]
HOME = '.dom-hlava [data-akcia=mesto]'
GUIDE = '.fw-guide[open]'


def visit(b, url, errors, lang, full):
    s = common['make_save']('full71', [], False) if full else fixtures['profile'](0, 0, 0, 0, 0, 4)
    s['nastavenia'].update(jazykRozhrania=lang, jazyk='sk' if lang == 'sk' else 'en')
    if full:
        s['priebeh'].update(garazUpravyL1=dict(stupen=0), garazUpravyAuta=dict(roadster=dict(stupen=0)))
    p = fixtures['scene'](b, url, errors, s, SIZES[0])
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    assert p.evaluate('document.documentElement.lang') == lang
    return p


def rotate(p, size):
    w, h = size
    p.set_viewport_size(dict(width=w, height=h))
    p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')


# Real dialogs may scroll vertically. A control behind a sticky header, clipped
# by a panel or outside the device cannot pass by just having a DOM rectangle.
CHECK = """(items,scroll)=>items.map(el=>{
  if(scroll)el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  const b=el.getBoundingClientRect();
  const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
  if(b.width<43.99||b.height<43.99||b.left<-.5||b.right>innerWidth+.5||
     b.top<-.5||b.bottom>innerHeight+.5||!el.contains(hit)||
     el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
    return [el.id||el.innerText,[b.x,b.y,b.width,b.height].map(Math.round),
            el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,hit?.id||hit?.className];
  return null;
}).filter(Boolean)"""


def check(frame, selector, *, scroll=True):
    buttons = frame.locator(selector)
    buttons.first.wait_for()
    issues = buttons.evaluate_all(CHECK, scroll)
    assert not issues, (selector, issues)


def fits(frame, selector):
    issues = frame.locator(selector).evaluate_all("""els=>els.filter(e=>e.clientWidth &&
        e.scrollWidth>e.clientWidth+1).map(e=>[e.id||e.className,e.scrollWidth,e.clientWidth])""")
    assert not issues, (selector, issues)


def questions(p):
    for goal, actions in [('01', '#mat-volby button'), ('GAR', '#skolska-uloha button:visible')]:
        p.tap('[data-ciel="'+goal+'"]')
        p.locator(actions).first.wait_for()
        for size in SIZES:
            rotate(p, size)
            p.tap('#otazka-info')
            p.locator('#otazka-pomoc').wait_for()
            check(p, actions)
            check(p, '#otazka-spat,#otazka-info', scroll=False)
            fits(p, '#otazkovy-dialog,#otazka-nazov,#skolska-uloha')
            p.tap('#otazka-info')
        if goal == '01':
            p.locator(actions).first.tap()
            p.locator('#vysledok').wait_for()
        p.tap('#otazka-spat')
        p.locator('#otazkovy-dialog').wait_for(state='hidden')


def town(p):
    for size in SIZES:
        rotate(p, size)
        check(p, '.mini-tile')
        assert p.locator('.mini-tile').count() == 8
        p.tap('#otvor-obchod')
        check(p, '.market-categories button')
        for tab in ['cars', 'character', 'stadium', 'town']:
            p.tap('[data-shop-category='+tab+']')
            p.locator('[data-shop-section='+tab+']').wait_for()
            fits(p, '#mesto-dialog,.market-section,.market-grid article')
            check(p, '#extra-close,#extra-info', scroll=False)
        p.tap('[data-key=shop-buildings]')
        check(p, '[data-town-catalogue],[data-key=catalogue-back]')
        p.tap('[data-key=catalogue-back]')
        p.tap('[data-key=town-open-colour]')
        check(p, '[data-town-color],[data-town-color-submit]')
        check(p, '[data-key=zahon]')
        check(p, '#extra-close', scroll=False)
        p.tap('#extra-close')
        p.tap('.dok [data-akcia=moj-dom]')
        p.locator('#izba-volba button').first.wait_for()
        assert p.locator('#izba-volba button').count() == 6
        check(p, '#izba-volba button,.dom-nastroje button:visible')
        check(p, HOME, scroll=False)
        assert p.locator('#dom-platno').bounding_box()['height'] >= 115
        p.tap('#dom-farby')
        p.tap('#dom-dialog [aria-controls]')
        check(p, '#dom-dialog select,#dom-dialog>button')
        check(p, '#dom-dialog header button', scroll=False)
        fits(p, '#dom-dialog')
        p.tap('#dom-dialog header button:last-child')
        p.tap('#dom-zoznam')
        p.tap('#dom-dialog header button:last-child')
        p.tap(HOME)
        p.locator('#otvor-obchod').wait_for()


def mixed(b, url, errors, lang):
    # A full set of games can share the footer with unfinished construction.
    state = fixtures['profile'](2, 10, 10, 12, 5, 4)
    state['priebeh']['vystavba']['land'] = common['make_save']()['priebeh']['vystavba']['land']
    state['nastavenia'].update(jazykRozhrania=lang, jazyk='sk' if lang == 'sk' else 'en')
    p = fixtures['scene'](b, url, errors, state, SIZES[0])
    assert p.locator('[data-pata-tab="stavby"]').is_visible() and p.locator('[data-pata-tab="minihry"]').is_visible()
    assert p.locator('.mini-tile').count() == 8 and p.locator('.ciel-volby button').count()
    for size in SIZES + [(390, 844), (844, 390)]:
        rotate(p, size)
        check(p, '.pata-hlava button,.ciel-volby button', scroll=False)
        p.tap('[data-pata-tab="minihry"]')
        check(p, '.mini-tile', scroll=False)
        p.tap('[data-pata-tab="stavby"]')
    p.close()


def games(p, lang):
    for key in (['F1', 'F2', 'F3', 'F4'] if lang == 'sk' else ['F1']):
        p.tap('[data-game='+key+']')
        p.locator('.fw-host canvas').wait_for()
        for size in SIZES:
            rotate(p, size)
            check(p, GUIDE+' .fw-question-footer button', scroll=False)
            fits(p, GUIDE+' .fw-question-body')
        back = GUIDE+' [data-action=home]'
        assert p.locator(back).inner_text() == p.locator(HOME).text_content()
        p.tap(back)
        p.locator('.fw-dialog').wait_for(state='detached')
        assert not p.evaluate('id=>readV7().priebeh.tovarne3d?.[id]?.guideSeen', key)
    if lang == 'sk':
        p.tap('[data-game=F1]')
        p.locator(GUIDE).wait_for()
        p.keyboard.press('Escape')
        p.locator('.fw-dialog').wait_for(state='detached')
        assert not p.evaluate('readV7().priebeh.tovarne3d?.F1?.guideSeen')
    p.tap('[data-game=F1]')
    p.tap(GUIDE+' [data-action=startBuilding]')
    if lang == 'sk':
        p.tap('.fw-help')
        p.locator(GUIDE).wait_for()
        p.keyboard.press('Escape')
        p.locator(GUIDE).wait_for(state='detached')
        assert p.locator('.fw-dialog').is_visible()
    p.tap('.fw-close')
    p.locator('.fw-dialog').wait_for(state='detached')
    assert p.evaluate('readV7().priebeh.tovarne3d.F1.guideSeen')
    for key, action, back in [
        ('pristav', '.pt-list button', '.pt-dialog [data-pt=home]'),
        ('GAR', '#k5-choose-roadster', '#garaz-l1 .g-close'),
        ('STD', '#team-start', '#team-close'),
        ('TR', '#start', '#race-exit'),
    ]:
        if key == 'TR':
            p.evaluate("localStorage.setItem(K5Save.PICK,JSON.stringify({id:'roadster',lot:0}))")
        p.tap('[data-game='+key+']')
        f = p.wait_for_selector('iframe[src*="futbal/index"]').content_frame() if key == 'STD' else p
        if key == 'TR':
            p.wait_for_url('**/preteky/index.html*')
            p.wait_for_selector('#start:enabled')
        for size in SIZES:
            rotate(p, size)
            if key == 'STD':
                check(f, '#team-kits label')
            check(f, action)
            check(f, back, scroll=False)
            assert f.locator(action).first.is_enabled()
            fits(f, '.pt-scroll,#garaz-l1,#team-setup,#ready')
        f.tap(back)
        p.locator('[data-game=F1]').wait_for()
    assert p.evaluate('platnyHernyStav(JSON.parse(localStorage.getItem("mestecko-vedomosti-stav")),7)')


def run():
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(common['QuietHandler'], directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/hra/index.html'
    try:
        with sync_playwright() as pw:
            for name in os.getenv('BROWSERS', 'chromium,webkit').split(','):
                opts = dict(executable_path=os.getenv(name.upper()+'_PATH'))
                if name == 'chromium':
                    opts['args'] = ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader']
                b = getattr(pw, name).launch(**opts)
                for lang in LANGS:
                    errors = []
                    print(name, lang, flush=True)
                    p = visit(b, url, errors, lang, False)
                    questions(p)
                    p.close()
                    mixed(b, url, errors, lang)
                    p = visit(b, url, errors, lang, True)
                    town(p)
                    games(p, lang)
                    p.close()
                    assert not errors, errors
                print('PASS', name, b.version, LANGS)
                b.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    run()
