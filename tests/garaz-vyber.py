"""Garage selection on isolated v7 profiles. Use --webkit for the second engine."""
import functools
import http.server
from pathlib import Path
import runpy
import sys
import threading
from playwright.sync_api import sync_playwright

helpers = runpy.run_path(str(Path(__file__).with_name('garaz-preteky.py')))
race = helpers['race']


def fixture(browser, level=2, lang='sk', size=(390, 844), roadster=True):
    ctx, page, errors = helpers['profile'](
        browser, size, lang, [10, 12, 24, 40, 60][level-1], level, 2000, car='k01')
    # Observe the real plan delivered to the renderer, including the slot order.
    page.add_init_script("""(()=>{
      if(window===window.top)window.addEventListener('garazL1:renderer-ready', e=>{
        const view=e.detail.garazL1View, set=view.set.bind(view);
        view.set=args=>{
          window.displayed={active:args.selected, cars:args.plan.map(x=>x.id)};
          return set(args);
        };
      });
    })()""")
    page.evaluate("""roadster=>{
      const s=K5Save.raw(), inventory=s.priebeh.garazAutaV1;
      inventory.owned.k02={paid:MestoGarazObchodAuta.prices.k02,lot:2};
      inventory.rev=2;
      if(!roadster){
        delete inventory.owned.roadster;
        inventory.owned.k03={paid:MestoGarazObchodAuta.prices.k03,lot:3};
        inventory.rev=3;
      }
      s.priebeh.garazUpravyAuta.k02={stupen:2};
      if(!platnyHernyStav(s,7))throw Error('profile');
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
      localStorage.removeItem(K5Save.PICK);
    }""", roadster)
    return ctx, page, errors


def enter(page):
    page.wait_for_selector('[data-game=GAR]')
    page.locator('[data-game=GAR]').tap()
    page.wait_for_selector('#garaz-l1[open] iframe')
    page.wait_for_function('document.querySelector(".g-status").hidden')


def choose(page, car):
    if not page.locator('.g-car-select').is_visible():
        page.locator('[data-tool=cars]').tap()
    page.locator('.g-car-select').select_option(car)


def check(page, active, cars):
    page.wait_for_function("""()=>{
      const f=document.querySelector('#garaz-l1[open] iframe')?.contentWindow;
      return f?.garazL1View&&window.displayed&&displayed.cars.every(id=>
         f.garazL1View.carState(id,K5Save.raw().priebeh.garazUpravyAuta[id]?.stupen??0)==='ready');
    }""")
    state = page.evaluate('displayed')
    assert state == {'active': active, 'cars': cars}, state
    assert page.locator('.g-car-select').input_value() == active
    assert page.evaluate('platnyHernyStav(K5Save.raw(),7)')


def reopen(page):
    page.locator('.g-close').tap()
    page.wait_for_selector('#garaz-l1[open]', state='detached')
    enter(page)


def garage_state(page):
    return page.evaluate("""()=>{
      const p=K5Save.raw().priebeh;
      return [p.garazAutaV1,p.garazUpravyAuta,p.garazUpravyL1,p.garazLakL1,p.mince,p[K5Save.RACE]];
    }""")


def pair(browser, engine):
    ctx, p, errors = fixture(browser)
    p.goto(race.BASE+'hra/index.html')
    initial = garage_state(p)
    enter(p)
    check(p, 'roadster', ['roadster', 'k01'])
    choose(p, 'k01')
    choose(p, 'k02')
    both = ['k01', 'k02']
    check(p, 'k02', both)
    assert p.evaluate('K5Save.get(K5Save.PICK)') is None
    helpers['shot'](p, engine+'-L2-dvojica')
    reopen(p)
    check(p, 'k02', both)
    choose(p, 'k01')
    choose(p, 'k01')
    check(p, 'k01', both)
    choose(p, 'roadster')
    check(p, 'roadster', ['roadster', 'k01'])
    choose(p, 'k02')
    check(p, 'k02', ['roadster', 'k02'])
    choose(p, 'k01')
    # Immediately reload, even while the newly selected model is downloading.
    p.reload()
    enter(p)
    check(p, 'k01', both)
    choose(p, 'k02')
    p.locator('#k5-choose-roadster').tap()
    p.wait_for_url('**/preteky/index.html')
    p.wait_for_function('document.body.dataset.k5Ready==="true"')
    assert p.evaluate('K5Save.access().id==="k02"&&K5Save.access().stage===2')
    p.locator('[data-k7-t=changeChoice]').tap()
    p.wait_for_selector('#garaz-l1[open] iframe')
    check(p, 'k02', both)
    choose(p, 'k01')
    reopen(p)
    check(p, 'k01', both)
    assert p.evaluate('K5Save.get(K5Save.PICK).id') == 'k02'
    assert garage_state(p) == initial
    helpers['shot'](p, engine+'-L2-navrat')
    print('PASS', engine, 'all three pairs, rapid reload, race selection, return and v7', flush=True)
    ctx.close()
    assert not errors, errors[:4]


def levels(browser, engine):
    for level in [1, 3, 4, 5]:
        ctx, p, errors = fixture(browser, level=level)
        p.goto(race.BASE+'hra/index.html')
        enter(p)
        choose(p, 'k02')
        expected = ['k02'] if level == 1 else ['roadster', 'k01', 'k02']
        check(p, 'k02', expected)
        reopen(p)
        check(p, 'k02', expected)
        ctx.close()
        assert not errors, errors[:4]
        print('PASS', engine, 'L'+str(level), 'active after reopening', flush=True)


def inventory(browser, engine):
    ctx, p, errors = fixture(browser, roadster=False)
    p.goto(race.BASE+'hra/index.html')
    enter(p)
    choose(p, 'k02')
    choose(p, 'k03')
    check(p, 'k03', ['k02', 'k03'])
    p.evaluate("""()=>{
      const s=K5Save.raw();
      for(const kind of ['sell','buy']){
        const claim={id:'k03',kind,rev:s.priebeh.garazAutaV1.rev};
        s.priebeh=MestoGarazObchodAuta.quote(s,claim).priebeh;
      }
      if(!platnyHernyStav(s,7)||s.priebeh.garazAutaV1.owned.k03.lot!==5)throw Error('lot');
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }""")
    p.reload()
    enter(p)
    check(p, 'k02', ['k01', 'k02'])
    assert p.evaluate('K5Save.raw().priebeh.mince') == 1650
    p.evaluate("""()=>localStorage.setItem(K5Save.PROFILE+'-garaz-vyber','{')""")
    p.reload()
    enter(p)
    check(p, 'k01', ['k01', 'k02'])
    ctx.close()
    assert not errors, errors[:4]
    print('PASS', engine, 'no Roadster, resale, new lot, corrupted preference', flush=True)


def languages(browser, engine):
    hint = {'sk': 'Vyber postupne', 'en': 'Choose two', 'de': 'Wähle nacheinander',
            'ru': 'Выбери по очереди', 'zh-Hans': '依次选择', 'ja': '違う車', 'hi': 'एक-एक'}
    for i, lang in enumerate(helpers['languages']):
        size = helpers['sizes'][i % 4]
        ctx, p, errors = fixture(browser, lang=lang, size=size)
        p.goto(race.BASE+'hra/index.html')
        enter(p)
        choose(p, 'k01')
        choose(p, 'k02')
        check(p, 'k02', ['k01', 'k02'])
        p.wait_for_function("""start=>{
          const info=document.querySelector('.g-car-info'), root=info.parentElement;
          return !info.hidden&&info.textContent.startsWith(start)&&root.scrollWidth<=root.clientWidth+1;
        }""", arg=hint[lang])
        notice = p.locator('.g-car-info').inner_text()
        helpers['shot'](p, engine+'-vyber-'+lang)
        if lang == 'sk':
            # The blue car on the left can also become active by touch.
            p.wait_for_function('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
            p.touchscreen.tap(140, 390)
            check(p, 'k01', ['k01', 'k02'])
            reopen(p)
            check(p, 'k01', ['k01', 'k02'])
            print('PASS', engine, '3D tap persisted', flush=True)
        print('PASS', engine, lang, size, notice, flush=True)
        ctx.close()
        assert not errors, errors[:4]


if __name__ == '__main__':
    http.server.ThreadingHTTPServer.request_queue_size = 100
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(
            race.Handler, directory=str(race.ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        race.BASE = f'http://127.0.0.1:{server.server_port}/'
        engine = 'webkit' if '--webkit' in sys.argv else 'chromium'
        browser = pw.webkit.launch() if engine == 'webkit' else race.boot(pw)
        for suite in (pair, inventory, levels, languages):
            if '--'+suite.__name__ in sys.argv or not set(sys.argv[1:]) - {'--webkit'}:
                suite(browser, engine)
        browser.close()
        server.shutdown()
