"""Regression tests for garage expansion, the question overlay and race restarts.
Uses isolated v7 profiles. Set CHROMIUM_PATH or use Playwright's browser.
Run with --webkit to check touch controls on WebKit as well.
"""
import functools
import http.server
import importlib.util
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright

spec = importlib.util.spec_from_file_location('race', Path(__file__).with_name('okruh-dotyk.py'))
race = importlib.util.module_from_spec(spec)
spec.loader.exec_module(race)
sizes = [(390, 844), (844, 390), (768, 1024), (1024, 768)]
languages = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']
screens = os.environ.get('GARAGE_SHOTS')


def shot(p, name):
    if screens:
        Path(screens).mkdir(parents=True, exist_ok=True)
        p.screenshot(path=str(Path(screens) / (name + '.jpg')), quality=87, timeout=60000)


def profile(browser, size, lang, steps, level, coins, partial=0, car='roadster', night=False):
    c = race.ctx(browser, *size, reduce=True)
    errors = []
    p = race.page(c, errors)
    p.set_default_timeout(45000)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    assert race.profile(p, level=3, stage=3, lang=lang, car=car, night=night)['ok']
    p.evaluate("""([steps,level,coins,partial])=>{
      const s=K5Save.raw(),city=s.priebeh.vystavba;
      city.steps.auto=steps;city.partial.auto=partial;city.levels.GAR=level;
      s.priebeh.mince=coins;
      if(steps<10)delete s.priebeh.garazUpravyL1;
      if(!platnyHernyStav(s,7))throw Error("bad test profile");
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }""", [steps, level, coins, partial])
    return c, p, errors


def show_minigames(p):
    p.wait_for_function('() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector("#ostrov canvas[aria-busy=true]") && window.aktivnyOstrov.selectableObjects().some(o => o.id === "GAR")')
    tab = p.locator('[data-pata-tab="minihry"]')
    tab.wait_for(state='visible')
    if tab.get_attribute('aria-selected') != 'true':
        tab.tap()
    p.wait_for_selector('[data-game=GAR]')


def garage(p):
    p.goto(race.BASE + 'hra/index.html')
    show_minigames(p)
    p.locator('[data-game=GAR]').tap()
    p.wait_for_selector('#garaz-l1[open] iframe')
    p.wait_for_function('document.querySelector(".g-status").hidden')


def check_tools(p):
    assert p.locator('#k5-choose-roadster').is_visible()
    for control in ['cars', 'upgrades', 'view', 'view']:
        p.locator('[data-tool=' + control + ']').tap()
        assert p.evaluate("""()=>{
          const tiles=[...document.querySelectorAll('.g-dock button')].filter(el=>el.offsetWidth);
          const normal=getComputedStyle(document.getElementById('k5-choose-roadster')).backgroundColor;
          const active=tiles.filter(el=>el.getAttribute('aria-expanded')==='true');
          return active.length===(document.querySelector('.g-detail').hidden?0:1)&&
            tiles.every(el=>(getComputedStyle(el).backgroundColor!==normal)===active.includes(el));
        }""")


def question(p):
    p.wait_for_selector('#skolska-uloha .ucebna-uloha h3')
    assert p.evaluate("""()=>{
      const gar=document.querySelector('#garaz-l1[open] iframe');
      const q=document.querySelector('#otazkovy-dialog[data-garage][open]');
      const a=gar.getBoundingClientRect(),b=q.getBoundingClientRect();
      return a.height>100&&a.width>120&&(a.bottom<=b.top||a.right<=b.left)&&
        q.scrollWidth<=q.clientWidth+1&&q.querySelector('#otazka-spat').textContent===K7Text.t('garage',{},q.lang)&&
        !document.querySelector('#stavba-panel').open;
    }""")


def expansion(browser, engine):
    for i, lang in enumerate(languages):
        if engine == 'webkit' and i >= len(sizes):
            break
        size = sizes[i % len(sizes)]
        level = i % 4 + 1
        target, price = [(12, 300), (24, 600), (40, 1000), (60, 1500)][level-1]
        practice = i < 4
        c, p, errors = profile(browser, size, lang, target-1 if practice else target,
                               level, 2000, partial=9 if practice else 0, night=i % 2 == 1)
        garage(p)
        if i == 0:
            check_tools(p)
        button = p.locator('.g-expand')
        assert button.is_visible() and 'L'+str(level+1) in button.inner_text()
        assert p.locator('.g-dock button[aria-expanded=true]').count() == 0
        if practice:
            button.tap()
            question(p)
            p.wait_for_timeout(350)
            shot(p, f'{engine}-{lang}-question')
            p.locator('#otazka-spat').tap()
            assert p.locator('#garaz-l1[open]').is_visible()
            assert p.evaluate('K5Save.raw().priebeh.mince') == 2000
            # One step short may open the real question, never a purchase.
            assert p.evaluate('MestoMix.active(K5Save.raw())?.route?.vetva') == 'auto'
            c.close()
            assert not errors, errors
            c, p, errors = profile(browser, size, lang, target, level, 2000, night=i % 2 == 1)
            garage(p)
            button = p.locator('.g-expand')
        assert p.evaluate("""price=>document.querySelector('.g-expand').innerText.includes(
            pocetMinci(price,document.getElementById('garaz-l1').lang))""", price)
        if i == 0:
            shot(p, engine+'-before-purchase')
        button.tap()
        p.wait_for_function('n=>K5Save.raw()?.priebeh.vystavba.levels.GAR===n', arg=level+1)
        p.wait_for_function('document.querySelector(".g-status").hidden')
        assert p.evaluate("""([level,price])=>{
          const s=K5Save.raw(),gar=document.querySelector('#garaz-l1[open]');
          return s.priebeh.mince===2000-price&&s.priebeh.garazUpravyL1.stupen===3&&
            platnyHernyStav(s,7)&&gar.querySelector('iframe').dataset.garazLevel===String(level+1)&&
            document.querySelectorAll('dialog[open]').length===1;
        }""", [level, price])
        assert button.is_visible() == (level != 4)
        shot(p, f'{engine}-{lang}-L{level+1}')
        print('PASS', engine, size, lang, level, '->', level+1, price, 'practice', practice, flush=True)
        assert not errors, errors
        c.close()


def last_step(browser, engine):
    c, p, errors = profile(browser, sizes[0], 'sk', 11, 1, 556, partial=9)
    garage(p)
    p.locator('.g-expand').tap()
    question(p)
    task = p.locator('#skolska-uloha')
    q = p.evaluate("""()=>{
      const s=K5Save.raw(),a=MestoMix.active(s);
      if(!a)throw Error('no active mix question');
      const q=MestoMix.question(s,a);
      if(q.kind==="chyba")q.correct=q.tokens.findIndex(t=>MestoOdpovede.grade(q,MestoTypyOtazok.strip(t))===1);
      return q;
    }""")
    if q.get('kind') == 'chyba':
        assert q['correct'] >= 0
        task.locator('.tap-slovo').nth(q['correct']).tap()
    elif q.get('kind') == 'poskladaj':
        bank = q['bank'].copy()
        for word in q['tokens']:
            i = bank.index(word)
            task.locator('.tap-veta:not(.tap-moja) .tap-slovo').nth(i).tap()
            bank[i] = None
        task.locator('.volba-potvrdit').tap()
    elif q.get('kind') == 'slabiky':
        index = 0
        for part in q['answers'][0].split('-')[:-1]:
            index += len(part)
            task.locator('.tap-medzera').nth(index-1).tap()
        task.locator('.volba-potvrdit').tap()
    else:
        for answer in q['answers']:
            task.locator('.volba-tlacidlo').nth(q['options'].index(answer)).tap()
        if q['required'] == 2:
            task.locator('.volba-potvrdit').tap()
    p.wait_for_function('K5Save.raw().priebeh.vystavba.steps.auto===12')
    assert p.locator('#garaz-l1[open]').is_visible()
    p.locator('#otazka-spat').tap()
    balance = p.evaluate('K5Save.raw().priebeh.mince')
    assert balance > 556
    p.locator('.g-expand').tap()
    p.wait_for_function('K5Save.raw().priebeh.vystavba.levels.GAR===2')
    assert p.evaluate('b=>K5Save.raw().priebeh.mince===b-300', balance)
    print('PASS', engine, '11/12 -> correct answer -> 12/12 -> L2', balance, flush=True)
    c.close()
    assert not errors, errors


def other_entries(browser, engine):
    c, p, errors = profile(browser, sizes[0], 'sk', 6, 1, 556)
    p.goto(race.BASE+'hra/index.html')
    p.locator('[data-ciel=GAR]').tap()
    question(p)
    p.locator('#otazka-spat').tap()
    p.locator('[data-tool=build]').tap()
    p.locator('.g-build').tap()
    question(p)
    p.locator('#otazka-spat').tap()
    p.locator('.g-close').tap()
    assert p.evaluate('K5Save.raw().priebeh.vystavba.steps.auto===6')
    c.close()
    assert not errors, errors
    c, p, errors = profile(browser, sizes[0], 'sk', 12, 1, 556)
    p.goto(race.BASE+'hra/index.html')
    p.locator('#otvor-obchod').tap()
    p.locator('[data-shop-category=town]').tap()
    p.locator('[data-shop-buildings]').tap()
    p.locator('[data-catalogue-purchase="GAR:coins"]').tap()
    p.wait_for_selector('#garaz-l1[open] iframe[data-garaz-level="2"]')
    assert p.evaluate('K5Save.raw().priebeh.mince===256')
    c.close()
    assert not errors, errors
    print('PASS', engine, 'construction from map, workshop, direct upgrade from shop', flush=True)


def edge_cases(browser):
    c, p, errors = profile(browser, sizes[0], 'sk', 12, 1, 299)
    garage(p)
    assert p.locator('.g-expand').is_disabled()
    assert p.evaluate('K5Save.raw().priebeh.mince') == 299
    c.close()
    assert not errors, errors
    c, p, errors = profile(browser, sizes[1], 'en', 60, 1, 4000)
    garage(p)
    p.evaluate("""()=>{const b=document.querySelector('.g-expand');b.click();b.click()}""")
    p.wait_for_function('K5Save.raw().priebeh.vystavba.levels.GAR===2')
    p.reload()
    show_minigames(p)
    p.wait_for_selector('[data-game=GAR]')
    assert p.evaluate('K5Save.raw().priebeh.mince===3700&&K5Save.raw().priebeh.vystavba.levels.GAR===2')
    c.close()
    assert not errors, errors
    print('PASS insufficient coins, double tap, reload', flush=True)


def races(browser):
    c, p, errors = profile(browser, sizes[1], 'sk', 24, 2, 556, car='k03')
    p.goto(race.BASE+'preteky/index.html')
    p.wait_for_function('document.body.dataset.k5Ready==="true"')
    # Finish a real loss with the real v7 transactions and no graphics time delays.
    p.evaluate("""async()=>{
      let r=(await K5Race.request('new')).value;
      for(let i=0;i<10;i++){
        const q=K5Race.qFor(r);
        r=(await K5Race.request('answer',r,(q.correctIndex+1)%q.options.length)).value;
        r=(await K5Race.request('drive',r,false)).value;
        r=(await K5Race.request('settle',r)).value;
        if(i!==9)r=(await K5Race.request('next',r)).value;
      }
      if(r.phase!=='finish'||r.award!==0)throw Error('expected loss');
    }""")
    result = p.evaluate('K5Save.raw()')
    # Older v7 rounds stored no track level. Their effective level is L1.
    p.evaluate("""s=>{
      s.priebeh.vystavba.levels.TR=1;
      delete s.priebeh[K5Save.RACE].round.trackLevel;
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }""", result)
    p.reload()
    p.wait_for_function('document.body.dataset.k5Ready==="true"')
    assert p.evaluate('K5Race.valid(K5Save.get(K5Save.RACE)) && K5Save.access().trackLevel===1')
    assert p.evaluate('document.body.dataset.k5State') == 'finish'
    assert p.locator('#again').is_visible()
    print('PASS legacy v7 loss without trackLevel remains visible on L1', flush=True)
    p.evaluate('s=>localStorage.setItem(K5Save.PROFILE,JSON.stringify(s))', result)
    p.reload()
    p.wait_for_function('document.body.dataset.k5Ready==="true"')
    p.locator('#again').tap()
    p.wait_for_selector('#start:enabled')
    assert p.evaluate('K5Save.raw().priebeh.mince===556')
    p.evaluate('s=>localStorage.setItem(K5Save.PROFILE,JSON.stringify(s))', result)
    p.goto(race.BASE+'hra/index.html?garaz=preteky')
    p.locator('[data-tool=cars]').tap()
    p.locator('.g-car-select').select_option('roadster')
    p.locator('#k5-choose-roadster').tap()
    p.wait_for_url('**/preteky/index.html*')
    p.wait_for_selector('#start:enabled')
    assert p.evaluate('K5Save.get(K5Save.RACE).id==="k03"&&K5Save.access().id==="roadster"')
    p.locator('#start').tap()
    p.wait_for_function('document.body.dataset.k5State==="question"')
    assert p.evaluate('K5Save.get(K5Save.RACE).id==="roadster"&&K5Save.raw().priebeh.mince===556')
    p.evaluate("K5Save.pick('k03',1)")
    p.reload()
    p.wait_for_function('document.body.dataset.k5Reason==="different"')
    assert p.evaluate('K5Save.get(K5Save.RACE).phase==="question"')
    assert not errors, errors
    print('PASS retry enabled, changed car after finish, protected unfinished round', flush=True)
    c.close()


if __name__ == '__main__':
    http.server.ThreadingHTTPServer.request_queue_size = 100
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(
            race.Handler, directory=str(race.ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        race.BASE = f'http://127.0.0.1:{server.server_port}/'
        if '--webkit' in sys.argv:
            browser = pw.webkit.launch()
            expansion(browser, 'webkit')
        else:
            browser = race.boot(pw)
            expansion(browser, 'chromium')
            edge_cases(browser)
            races(browser)
        engine = 'webkit' if '--webkit' in sys.argv else 'chromium'
        last_step(browser, engine)
        other_entries(browser, engine)
        browser.close()
        server.shutdown()
