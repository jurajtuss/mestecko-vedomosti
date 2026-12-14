"""Upgrade a track from the cup, from school and with competing tabs on isolated v7 saves."""
import functools
import http.server
import importlib.util
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

spec = importlib.util.spec_from_file_location('race', Path(__file__).with_name('okruh-dotyk.py'))
race = importlib.util.module_from_spec(spec)
spec.loader.exec_module(race)


def seed(browser, errors, steps, partial, coins, grade=4, level=1):
    page = race.page(race.ctx(browser, 390, 844, True), errors)
    page.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    assert race.profile(page, level=level, grade=grade)['ok']
    page.evaluate("""([steps, part, coins])=>{
      const s=K5Save.raw();
      s.priebeh.mince=coins;
      s.priebeh.vystavba.steps.draha=steps;
      s.priebeh.vystavba.partial.draha=part;
      if(!platnyHernyStav(s))throw Error("Invalid test profile");
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }""", [steps, partial, coins])
    page.reload()
    return page


def expect_level(p, level):
    p.wait_for_function('n=>K8Pohar.trackLevel(K5Save.raw())===n && +document.getElementById("view").dataset.level===n', arg=level)
    assert str(100 * level) in p.inner_text('#track-reward')


def school(browser, errors, grade, subject):
    p = seed(browser, errors, 11, 9, 556, grade)
    expect_level(p, 1)
    assert '11/12' in p.inner_text('#track-upgrade')
    p.tap('#track-upgrade')
    p.wait_for_selector('.ucebna-uloha .volba-tlacidlo')
    assert '9/10' in p.inner_text('.draha-postup')
    assert p.inner_text('#otazka-spat') == 'Späť na preteky'
    indices = p.evaluate("""id=>{
      const s=K5Save.raw(),rec=MestoPredmety.stateFor(s.priebeh,id);
      const q=MestoPredmety.shown(rec.pending,id,rec,s.nastavenia);
      return q.answers.slice(0,q.required).map(a=>q.options.indexOf(a));
    }""", subject)
    assert indices and min(indices) >= 0
    for i in indices:
        p.locator('.ucebna-uloha .volba-tlacidlo').nth(i).tap()
    if len(indices) == 2:
        p.tap('.ucebna-uloha .volba-potvrdit')
    p.wait_for_selector('#draha-kupit')
    assert '12/12' in p.inner_text('.draha-postup')
    assert '300' in p.inner_text('#draha-kupit')
    if grade == 5:
        # Continuing to play must leave the purchase available above the next question.
        p.wait_for_selector('.ucebna-uloha .volba-tlacidlo', timeout=7000)
        assert p.is_visible('#draha-kupit')
    balance = p.evaluate('K5Save.raw().priebeh.mince')
    p.tap('#draha-kupit')
    p.wait_for_selector('.draha-postup [role=status]')
    assert p.evaluate('K5Save.raw().priebeh.mince') == balance - 300
    p.tap('#otazka-spat')
    p.wait_for_url('**/preteky/index.html')
    expect_level(p, 2)
    p.reload()
    expect_level(p, 2)
    p.context.close()
    print('PASS', subject, '11/12 -> L2, return, reload')


def tiers(browser, errors):
    p = seed(browser, errors, 60, 0, 3400)
    for level, price in [(2, 300), (3, 600), (4, 1000), (5, 1500)]:
        button = p.locator('#track-upgrade')
        assert str(price) in button.inner_text()
        balance = p.evaluate('K5Save.raw().priebeh.mince')
        button.tap()
        expect_level(p, level)
        p.evaluate('document.getElementById("track-upgrade").click()')
        assert p.evaluate('K5Save.raw().priebeh.mince') == balance - price
    assert not p.is_visible('#track-upgrade')
    p.reload()
    expect_level(p, 5)
    assert not p.is_visible('#track-upgrade')
    p.context.close()
    print('PASS L1-L5, prices, double tap, L5 hidden')


def guards(browser, errors):
    p = seed(browser, errors, 12, 0, 299)
    assert p.is_disabled('#track-upgrade') and '299' in p.inner_text('#track-upgrade')
    assert not p.evaluate('K5Save.buyTrack(MestoDraha.quote(K5Save.raw())).then(r=>r.ok)')
    assert p.evaluate('K5Save.raw().priebeh.mince') == 299
    p.evaluate("""()=>{
      const s=K5Save.raw();s.priebeh.vystavba.steps.draha=24;s.priebeh.mince=900;
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }""")
    other = p.context.new_page()
    other.goto(p.url)
    for tab in (p, other):
        tab.evaluate('window.offer=MestoDraha.quote(K5Save.raw())')
    assert other.evaluate('K5Save.buyTrack(offer).then(r=>r.ok)')
    assert not p.evaluate('K5Save.buyTrack(offer).then(r=>r.ok)')
    expect_level(p, 2)
    assert p.evaluate('K5Save.raw().priebeh.mince') == 600
    p.context.close()
    print('PASS insufficient coins, stale offer in second tab')


if __name__ == '__main__':
    http.server.ThreadingHTTPServer.request_queue_size = 100
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(race.Handler, directory=str(race.ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        race.BASE = f'http://127.0.0.1:{server.server_port}/'
        b = race.boot(pw)
        errors = []
        tiers(b, errors)
        guards(b, errors)
        school(b, errors, 4, 'prirodoveda')
        school(b, errors, 5, 'fyzika')
        assert not errors, errors
        b.close()
        server.shutdown()
