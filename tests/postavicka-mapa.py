"""Run from the checkout with Playwright and an optional CHROMIUM_PATH.
Inspect real touch events with disposable v7 profiles. No network or save import.
"""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Games(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def tap(page, x=None, y=None):
    point = page.evaluate("""([a,b])=>{
      const {x,y,s,rect,cw,ch}=aktivnyOstrov.geometry();
      const u=rect.left+cw/2+((a??person.x)-x)*s;
      const v=rect.top+ch/2+((b??person.y-10)-y)*s;
      if(document.elementFromPoint(u,v)!==document.querySelector('#ostrov canvas'))
        throw Error('Map is covered');
      return [u,v];
    }""", [x, y])
    page.touchscreen.tap(*point)


def test(browser, base, night):
    w, h = (390,844) if night else (844,390)
    page = browser.new_page(viewport=dict(width=w,height=h), has_touch=True, locale="sk-SK",
                            reduced_motion="no-preference", timezone_id='Europe/Bratislava')
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route("https://**/*", lambda r: r.fulfill(body="",content_type="application/javascript"))
    page.clock.set_fixed_time('2026-12-14T'+('22' if night else '11')+':00:00Z')
    page.goto(base+'preteky/index.html')
    page.evaluate("""()=>{
      const s=novyHernyStav();
      Object.assign(s.nastavenia,{zvolenyJazyk:true,jazykRozhrania:'sk',jazyk:'sk',rocnik:3,vek:8,zvuk:false});
      s.priebeh={mince:15,rodic:{miesto:{name:'Bratislava',lat:48.15,lon:17.1,zone:'Europe/Bratislava'}},
        ozdoby:{ciapka:false,okuliare:false,tricko:false,kostym:false}};
      if(!platnyHernyStav(s,7))throw Error('Invalid v7');
      localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(s));
    }""")
    page.goto(base+'hra/index.html')
    page.wait_for_function('window.aktivnyOstrov?.snapshot()?.width>0 && MestoKresba.dressed({})')
    page.evaluate("""()=>{
      const draw=MestoKresba.draw;
      MestoKresba.draw=function(...args){
        window.person=args[4];
        return draw.apply(this,args);
      };
      aktivnyOstrov.changeZoom(7);
    }""")
    tap(page,858.04,497.80)
    page.wait_for_function("person.walking && person.x>802")
    tap(page)
    page.wait_for_function('person.wave>0 && person.cell>=657')
    x = page.evaluate("person.x")
    page.wait_for_timeout(225)
    assert page.evaluate("person.x") == x
    page.wait_for_function('!person.target && !person.turning && person.wave===null')
    assert abs(page.evaluate('person.x')-858.04) < 1.55
    page.locator('#otvor-obchod').tap()
    page.locator('[data-shop-category=character]').tap()
    page.locator('[data-key=kostym]').tap()
    page.wait_for_function('MestoKresba.dressed({kostym:true})')
    page.locator('#extra-close').tap()
    tap(page,777.48,490.2)
    page.wait_for_function('person.walking && person.facing===-1')
    page.wait_for_function('!person.target && !person.turning')
    assert abs(page.evaluate('person.x')-777.48) < 1.55
    assert page.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
      return platnyHernyStav(s,7) && s.priebeh.mince===15 && s.priebeh.ozdoby.kostym;
    }""")
    assert not errors,errors
    print('PASS',browser.version,w,h,'night' if night else 'day','wave, resume, suit, return')
    page.context.close()


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Games,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            for engine in os.getenv('BROWSERS','chromium').split(','):
                options = {} if engine=='webkit' else dict(executable_path=os.getenv('CHROMIUM_PATH'),
                                                            args=['--no-sandbox','--disable-dev-shm-usage'])
                browser = getattr(pw,engine).launch(**options)
                try:
                    test(browser,'http://127.0.0.1:%s/'%server.server_port,engine=='webkit')
                finally:
                    browser.close()
    finally:
        server.shutdown()
