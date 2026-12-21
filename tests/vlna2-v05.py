"""V05: first-house badge placement, consecutive unlocks and v7 claims on local profiles."""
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
answer = runpy.run_path(str(ROOT / 'tests/uvodny-dom.py'))['answer']
SAVE = 'mestecko-vedomosti-stav'
TOAST = '.odznak-toast'
CAPTURE = os.getenv('V05_SCREENSHOTS')


def start(browser, url, errors, step, lang='sk', *, pair=False, reduced=False, size=(390, 844)):
    # Seed immediately before the answer. In the paired case the topic and
    # streak thresholds are deliberately aligned to exercise one render.
    state = common['make_save']('day1')
    state['nastavenia'].update(vek=6, rocnik=1, jazyk='sk' if lang == 'sk' else 'en', jazykRozhrania=lang)
    town = state['priebeh']
    earned = step == 9 and not pair
    town.update(prvyDom=step, mince=step*5, hviezdy=step,
                matematika=dict(poradie=step, spravneDoBonusu=step, seriePodlaPasma={'1': 5 if earned else 4},
                                odznaky=[1] if earned else []))
    town['vystavba']['tasks'].update(math=step, streak=step, badges=['matematika/1'] if earned else [])
    w, h = size
    p = browser.new_page(viewport=dict(width=w, height=h), has_touch=True, is_mobile=w < 900,
                         device_scale_factor=2 if w < 900 else 1, locale='sk-SK', timezone_id='Europe/Bratislava',
                         reduced_motion='reduce' if reduced else 'no-preference')
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    p.set_default_timeout(12000)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time('2026-07-14T10:00:00Z')
    p.add_init_script(f"""window.readSave=()=>JSON.parse(localStorage.getItem('{SAVE}'));
        if(window===top && !readSave())localStorage.setItem('{SAVE}',JSON.stringify({json.dumps(state)}));""")
    p.goto(url, wait_until='domcontentloaded')
    p.wait_for_function('window.aktivnyOstrov?.snapshot()?.width && MestoKresba.dressed({})')
    assert p.evaluate('platnyHernyStav(readSave(),7) && !document.querySelector(".odznak-toast")')
    p.tap('#uvitanie-zacat')
    p.locator('#mat-volby button').first.wait_for()
    answer(p)
    p.wait_for_function('n=>readSave().priebeh.prvyDom===n', arg=step+1)
    return p


CHECK = """([id,lang])=>{
  const toast=document.querySelector('.odznak-toast');
  if(!toast || toast.hidden || toast.lang!==lang) return 'missing '+id+' '+lang;
  const b=toast.getBoundingClientRect();
  if(b.left<0 || b.top<0 || b.right>innerWidth || b.bottom>innerHeight || b.height<44 ||
     toast.scrollWidth>toast.clientWidth+1 || !toast.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
    return 'clipped or inert '+JSON.stringify(b);
  if(toast.querySelector('strong').textContent!==MestoOdznakyText.badge(lang,id)[0])return toast.innerText;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches && getComputedStyle(toast).animationName!=='none')
    return 'animation';
  for(const el of document.querySelectorAll('.hlavicka,.nastroje,.dok-pas button,#uvitanie-dom,#otazkovy-dialog,.mesto-pata')){
    const r=el.getBoundingClientRect();
    if(r.width && b.bottom>r.top && b.top<r.bottom && b.left<r.right && b.right>r.left)
      return 'overlap '+(el.id||el.className);
  }
  if(document.body.dataset.prvyDom==='bonus' && !document.querySelector('#otazkovy-dialog').open){
    for(const ctrl of document.querySelectorAll('#otvor-rodic,.dok [data-akcia="moj-dom"]')){
      const r=ctrl.getBoundingClientRect();
      if(!ctrl.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return 'blocked dock';
    }
  }
  return '';
}"""


def check(p, badge, lang='sk', capture=None):
    p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
    error = p.evaluate(CHECK, [badge, lang])
    assert not error, (p.viewport_size, lang, badge, error)
    if CAPTURE and capture:
        p.screenshot(path=str(Path(CAPTURE) / (capture+'.png')), scale='css')


def credit(p, key, coins):
    p.tap(TOAST)
    card = p.locator('.odznak-karta.rozbaleny')
    assert card.locator('strong').inner_text() == p.evaluate('id=>MestoOdznakyText.badge("sk",id)[0]', key.split(':')[0])
    assert not p.locator(TOAST).is_visible()
    claim = card.locator('.odznak-vyzdvihnut')
    stale = claim.element_handle()
    claim.tap()
    claim.wait_for(state='detached')
    stale.evaluate('el=>el.click()')
    p.wait_for_function('k=>readSave().priebeh.odznakyMesta.vyzdvihnute.includes(k)', arg=key)
    assert p.evaluate("""([k,n])=>readSave().priebeh.mince===n && MestoOdznaky.claim(readSave(),[k])===null
      && readSave().priebeh.odznakyMesta.vyzdvihnute.filter(s=>s===k).length===1""", [key, coins])
    p.tap('#stavba-panel .zavri')


def consecutive(b, name, url, errors):
    p = start(b, url, errors, 4)
    check(p, 'majster')
    p.locator('#mat-volby button').first.wait_for()
    assert p.locator('#mat-volby button').count() == 4
    check(p, 'majster', capture=name+'-5')
    p.set_viewport_size(dict(width=844, height=390))
    p.wait_for_timeout(240)
    check(p, 'majster', capture=name+'-5-wide')
    p.tap('#otazka-info')
    check(p, 'majster')
    p.tap('#otazka-info')
    answer(p)
    p.wait_for_function('readSave().priebeh.prvyDom===6')
    p.close()

    p = start(b, url, errors, 9)
    p.wait_for_timeout(240)
    check(p, 'serie', capture=name+'-10')
    p.set_viewport_size(dict(width=844, height=390))
    p.wait_for_timeout(240)
    check(p, 'serie', capture=name+'-10-wide')
    p.set_viewport_size(dict(width=390, height=844))
    p.tap('#uvitanie-zacat')
    p.locator('#mat-volby button').first.wait_for()
    check(p, 'serie')
    answer(p)
    p.wait_for_function('readSave().priebeh.prvyDom==null')
    p.wait_for_timeout(230)
    check(p, 'serie', capture=name+'-first')
    coins = p.evaluate('readSave().priebeh.mince')
    credit(p, 'serie:1', coins+50)
    p.wait_for_timeout(230)
    check(p, 'prvy_dom', capture=name+'-second')
    credit(p, 'prvy_dom:3', coins+100)
    p.reload(wait_until='domcontentloaded')
    p.locator('#otvor-pokrok').wait_for()
    assert p.evaluate("""n=>platnyHernyStav(readSave(),7) && readSave().priebeh.mince===n
       && readSave().priebeh.odznakyMesta.vyzdvihnute.join()==='serie:1,prvy_dom:3'
       && !document.querySelector('.odznak-toast')""", coins+100)
    print(name, 'series + house, v7', coins, coins+50, coins+100)
    p.close()


def simultaneous(b, name, url, errors):
    p = start(b, url, errors, 9, pair=True, reduced=True)
    check(p, 'serie')
    p.tap('#pomoc')
    p.locator('#napoveda[open]').wait_for()
    p.wait_for_timeout(4500)  # longer than one notice
    assert not p.locator(TOAST).is_visible()
    p.tap('#napoveda form button')
    check(p, 'serie')
    p.wait_for_function("""document.querySelector('.odznak-toast strong')?.textContent===
        MestoOdznakyText.badge('sk','majster')[0]""")
    check(p, 'majster')
    coins = p.evaluate('readSave().priebeh.mince')
    credit(p, 'majster:1', coins+50)
    assert not p.locator(TOAST).is_visible()
    print(name, 'same answer, pause, automatic advance, second detail')
    p.close()


def keyboard(b, name, url, errors):
    p = start(b, url, errors, 9, pair=True, size=(1366, 768))
    notice = p.locator(TOAST)
    notice.focus()
    p.wait_for_timeout(4600)
    assert notice.evaluate('el=>el===document.activeElement')
    check(p, 'serie')
    p.keyboard.press('Enter')
    assert p.locator('.odznak-karta.rozbaleny strong').inner_text() == 'Blesková séria'
    p.click('.pokrok-vyzdvihnut-vsetko button')
    p.wait_for_function('readSave().priebeh.odznakyMesta?.vyzdvihnute?.length===2')
    p.click('#stavba-panel .zavri')
    assert p.evaluate("""readSave().priebeh.mince===175 && MestoOdznaky.claim(readSave(),null)===null
      && !document.querySelector('.odznak-toast') && platnyHernyStav(readSave(),7)""")
    print(name, 'keyboard focus, claim both once and drop the pending notice')
    p.close()


def layouts(b, name, url, errors):
    for lang in ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']:
        for step, badge in [(4, 'majster'), (9, 'serie')]:
            p = start(b, url, errors, step, lang, reduced=True, size=(320, 568))
            check(p, badge, lang)
            p.set_viewport_size(dict(width=568, height=320))
            p.wait_for_timeout(120)
            check(p, badge, lang)
            p.close()
        print(name, lang, '320x568 + 568x320')
    for step, badge in [(4, 'majster'), (9, 'serie')]:
        p = start(b, url, errors, step, size=(1366, 768))
        check(p, badge)
        p.close()


def purchase(b, name, url, errors):
    v02 = runpy.run_path(str(ROOT / 'tests/vlna2-v02.py'))
    state = v02['profile'](0, 0, 0, 0, 0, 1)
    p = v02['scene'](b, url, errors, state, (390, 844))
    p.evaluate('window.readSave=readV7')
    p.tap('#otvor-obchod')
    p.tap('[data-key=zahon]')
    p.wait_for_function('readSave().priebeh.ozdoby.zahon')
    assert not p.locator(TOAST).is_visible()
    p.tap('#extra-close')
    p.locator(TOAST).wait_for()
    check(p, 'ozdoby')
    p.set_viewport_size(dict(width=844, height=390))
    p.wait_for_timeout(240)
    check(p, 'ozdoby')
    credit(p, 'ozdoby:1', state['priebeh']['mince']-500+40)
    print(name, 'first decoration, deferred until shop closes, +40')
    p.close()


def run():
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(common['QuietHandler'], directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            for name in os.getenv('BROWSERS', 'chromium,webkit').split(','):
                errors = []
                opts = dict(executable_path=os.getenv(name.upper()+'_PATH'))
                if name == 'chromium':
                    opts['args'] = ['--no-sandbox', '--disable-dev-shm-usage']
                b = getattr(pw, name).launch(**opts)
                try:
                    for test in (consecutive, simultaneous, keyboard, layouts, purchase):
                        test(b, name, f'http://127.0.0.1:{server.server_port}/hra/index.html', errors)
                    assert not errors, errors
                    print('PASS', name, b.version)
                finally:
                    b.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    run()
