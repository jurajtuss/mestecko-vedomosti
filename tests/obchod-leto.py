"""Summer is free. Check real shop buttons and a shared v7 profile in two tabs."""
import functools
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import runpy
import threading
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
v02 = runpy.run_path(str(ROOT / 'tests/vlna2-v02.py'))
SAVE = 'mestecko-vedomosti-stav'
READY = """()=>document.body.dataset.pohlad==='hra' && window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy=true]')"""
SEASONS = ['jar', 'jesen', 'zima']


def catalogue(browser, url, errors):
    for lang in ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']:
        save = v02['profile'](0, 0, 0, 0, 0, 4)
        save['nastavenia'].update(jazykRozhrania=lang, jazyk='sk' if lang == 'sk' else 'en')
        p = v02['scene'](browser, url, errors, save, (390, 844))
        p.tap('#otvor-obchod')
        assert p.evaluate("""ids=>{
          const s=readV7(),p=s.priebeh;
          return aktivnyOstrov.metrics().season==='leto' && !document.querySelector('#ostrov').dataset.tema &&
            p.mince===99000 && !p.vrateneZaLeto && MestoObchod.change(p,'leto','buy')===null &&
            !MestoTovar.items.some(i=>i.id==='leto') && !document.querySelector('[data-key=leto]') &&
            MestoOdznaky.evaluate(s).items.find(i=>i.id==='ozdoby').value===0 &&
            ids.every(id=>document.querySelector('[data-key="'+id+'"]').dataset.cost==='5000');
        }""", SEASONS), lang
        p.tap('#extra-info')
        help_text = p.locator('#extra-help').inner_text()
        assert p.evaluate("document.documentElement.lang") == lang
        assert ['zadarmo','free','kostenlos','бесплатно','免费','無料','मुफ़्त'][['sk','en','de','ru','zh-Hans','ja','hi'].index(lang)] in help_text, (lang, help_text)
        p.tap('#extra-info')
        if lang == 'sk':
            if os.getenv('LETO_SHOT') and browser.browser_type.name == 'chromium':
                p.locator('[data-key=noc]').evaluate("e=>e.closest('article').scrollIntoView({block:'start'})")
                p.wait_for_timeout(300)
                p.locator('#mesto-dialog').screenshot(path=os.environ['LETO_SHOT'])
            for n, key in enumerate(SEASONS, 1):
                p.tap('[data-key='+key+']')
                p.wait_for_function("""id=>readV7().priebeh.ozdoby[id]===true &&
                    !document.querySelector('[data-key="'+id+'"]') && !document.querySelector('#ostrov canvas[aria-busy=true]')""", arg=key)
                assert p.evaluate("readV7().priebeh.mince") == 99000 - n*5000
            p.tap('#extra-close')
            for month, expected in [(4,'jar'), (7,'leto'), (10,'jesen'), (1,'zima')]:
                p.clock.set_fixed_time(f'2026-{month:02d}-14T10:00:00Z')
                p.reload(wait_until='domcontentloaded')
                p.wait_for_function(READY)
                assert p.evaluate('aktivnyOstrov.metrics().season') == expected
                assert p.evaluate('K5Save.raw().priebeh.mince') == 84000
        p.context.close()
        print('PASS', browser.browser_type.name, 'shop', lang, flush=True)


def previous_purchase(browser, url, errors):
    save = v02['profile'](0, 0, 0, 0, 0, 4)
    save['priebeh'].update(mince=12.5, ozdoby=dict(leto=True, jar=True, noc=False, fontana=True),
                           odznakyMesta={'vyzdvihnute':['ozdoby:1']})
    ctx = browser.new_context(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True,
                              timezone_id='Europe/Bratislava', reduced_motion='reduce')
    ctx.route('https://**/*', lambda r:r.fulfill(body='',content_type='application/javascript'))
    pages = [ctx.new_page(), ctx.new_page()]
    pages[0].goto(urljoin(url, 'css/styl.css'))
    pages[0].evaluate('([k,s])=>localStorage.setItem(k, JSON.stringify(s))', [SAVE,save])
    for p in pages:
        p.on('pageerror', lambda e:errors.append(str(e)))
        p.on('response', lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
        p.clock.set_fixed_time('2026-07-14T10:00:00Z')
        p.goto(url, wait_until='commit')
    for p in pages:
        p.wait_for_function("()=>document.body.dataset.pohlad==='hra' || document.body.dataset.pohlad==='profily'")
        if p.evaluate("()=>document.body.dataset.pohlad==='profily'"):
            p.locator('#profily-zoznam .profil-karta').first.tap()
        p.wait_for_function(READY)
        assert p.evaluate("""()=>{
          const s=K5Save.raw(),b=MestoOdznaky.evaluate(s).items.find(i=>i.id==='ozdoby');
          return platnyHernyStav(s,7) && s.priebeh.mince===5012.5 && s.priebeh.vrateneZaLeto===true &&
            b.value===4 && b.tier===2 && b.unclaimed.length===1 && b.unclaimed[0].key==='ozdoby:2' &&
            s.priebeh.odznakyMesta.vyzdvihnute.join()==='ozdoby:1' &&
            aktivnyOstrov.metrics().season==='leto' && !document.querySelector('#ostrov').dataset.tema;
        }"""), p.evaluate('K5Save.raw().priebeh.mince')
    p = pages[-1]
    p.tap('#otvor-obchod')
    assert not p.locator('[data-key=leto]').count() and 'Letná téma' not in p.locator('#extra-body').inner_text()
    p.tap('[data-key=zima]')
    p.wait_for_function('K5Save.raw().priebeh.ozdoby.zima')
    for p in pages:
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function(READY)
        assert p.evaluate('K5Save.raw().priebeh.mince') == 12.5
    ctx.close()
    print('PASS',browser.browser_type.name,'two tabs, one refund, badge tiers, purchase, reload', flush=True)


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1',0),functools.partial(v02['common']['QuietHandler'],directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        url = f'http://127.0.0.1:{server.server_port}/hra/index.html'
        with sync_playwright() as pw:
            for name in os.getenv('BROWSERS','chromium').split(','):
                errors = []
                opts = dict(executable_path=os.getenv(name.upper()+'_PATH'))
                if name == 'chromium':
                    opts.update(args=['--no-sandbox','--disable-dev-shm-usage'])
                browser = getattr(pw,name).launch(**opts)
                try:
                    previous_purchase(browser,url,errors)
                    catalogue(browser,url,errors)
                    assert not errors,errors
                finally:
                    browser.close()
    finally:
        server.shutdown()
