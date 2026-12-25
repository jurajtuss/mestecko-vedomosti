"""Run with Playwright, CHROMIUM_PATH and optional FOOTBALL_SHOTS. Isolated v7 profiles, local HTTP only."""
import functools
import http.server
import importlib.util
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('helpers', root / 'tests/okruh-dotyk.py')
helpers = importlib.util.module_from_spec(spec)
spec.loader.exec_module(helpers)
shots = os.getenv('FOOTBALL_SHOTS')


def capture(p, name):
    if shots:
        Path(shots).mkdir(exist_ok=True, parents=True)
        p.screenshot(path=str(Path(shots) / (name+'.jpg')), type='jpeg', quality=94)


def scenario(b, level, w, h, night=False, seed=2286268048, reduced=False):
    errors = []
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True,
                      timezone_id="America/New_York", reduced_motion="reduce" if reduced else "no-preference",
                      service_workers="block")
    p = helpers.page(c, errors)
    p.route("https://**/*", lambda route: route.fulfill(body="", content_type="application/javascript"))
    p.set_default_timeout(60000)
    assert helpers.profile(p, level=5, grade=7, night=night)['ok']
    p.goto(helpers.BASE+'hra/index.html')
    p.wait_for_selector('[data-pata-tab="minihry"]')
    p.evaluate("""l=>{
      const s=K5Save.raw();s.priebeh.mince=1556;
      s.priebeh.vystavba.levels.STD=l;
      if(!platnyHernyStav(s,7))throw Error('profile');
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }""", level)
    # Control only the seed and two clocks. No substitutes for the renderer, question bank or save bridge.
    def route_module(name, replacements):
        code = (root / 'futbal' / name).read_text()
        for old, new in replacements:
            assert old in code
            code = code.replace(old, new)
        p.route('**/futbal/'+name+'*', lambda r: r.fulfill(content_type='application/javascript', body=code))
    route_module('vstup.mjs', [('seed=crypto.getRandomValues(new Uint32Array(1))[0]', 'seed='+str(seed))])
    route_module('host.mjs', [('function frame(now){', 'function frame(now){raf=0;return;'),
        ('OWNERS.set(root,api);', '''OWNERS.set(root,api);
        window.tick=ms=>commit({type:"advance",roundId:state.roundId,revision:state.revision,ms});''')])
    route_module('scene.mjs', [('function request(){', 'function request(){if(active)return;'),
        ('    paint(initialView,[]);', '''    window.viewAt=ms=>{
          if(active)playFrame(active.start+ms);else draw();
          const g=renderer.getContext();
          const pixel=new Uint8Array(4);
          g.readPixels(canvas.width*.36,canvas.height*.41,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
          return {x:ball.position.x,score:document.querySelector('#score').textContent,night,
            waiting:!!pendingGoal(),error:g.getError(),pixel:[...pixel],motion:!!active};
        };
        paint(initialView,[]);''')])
    p.reload()
    p.wait_for_selector('[data-pata-tab="minihry"]')
    return p, errors


def enter(p, direct=False):
    p.wait_for_function('window.aktivnyOstrov?.snapshot()?.width>0', polling=40)
    if direct:
        xy = p.evaluate("""()=>{
          const {rect,cw,ch,s,x,y}=aktivnyOstrov.geometry(),l=K5Save.raw().priebeh.vystavba.levels.STD;
          const part=MESTO_DATA.parts['STD/'+l+'/body'];
          return [rect.left+cw/2+(part.x+part.w/2-x)*s,rect.top+ch/2+(part.y+part.h/2-y)*s];
        }""")
        p.touchscreen.tap(*xy)
    else:
        tab = p.locator('[data-pata-tab="minihry"]')
        if tab.is_visible() and tab.get_attribute('aria-selected') != 'true':
            tab.tap()
        p.locator('[data-game=STD]').tap()
    f = p.wait_for_selector('iframe[src*="futbal/index"]').content_frame()
    f.wait_for_selector('#team-setup:not([hidden])')
    return f


def state(p):
    return p.evaluate("""()=>{
      const s=K5Save.raw();if(!platnyHernyStav(s,7))throw Error("v7");
      return JSON.parse(s.priebeh.futbal3dV1.round.snapshot);
    }""")


def at(f, ms):
    v = f.evaluate('t=>viewAt(t)', ms)
    assert v['error'] == 0, v
    return v


def start(f, resume=False):
    f.locator('#team-resume' if resume else '#team-start').tap()
    f.wait_for_function("window.viewAt && document.querySelector('#pitch:not([hidden])')", polling=40)


def action(f, index):
    f.wait_for_timeout(365)
    phase = f.locator('#football').get_attribute('data-phase')
    assert phase in ['choice','question','feedback'], phase
    f.locator('#actions button').nth(index).tap()
    f.wait_for_function('phase=>document.querySelector("#football").dataset.phase!==phase', arg=phase, polling=40, timeout=16000)
    assert f.locator('#football').get_attribute('data-phase')!='error'


def close(p, f, finished=False):
    f.locator('#actions button' if finished else '#exit').first.tap()
    p.wait_for_selector('iframe[src*="futbal/index"]', state='detached')


def finish(p, f, level):
    for _ in range(65):
        s = state(p)
        print('match',s['elapsedMs'],s['phase'],f.locator('#football').get_attribute('data-phase'), flush=True)
        if s['phase'] == 'finished':
            coins = p.evaluate('K5Save.raw().priebeh.mince')
            assert s['elapsedMs'] == 120000 and s['half'] == 2
            assert coins == 1556 + (100*level if s['result'] == 'win' else 0)
            capture(p, 'final'+str(level)+'-'+str(p.viewport_size['width']))
            close(p, f, True)
            p.reload()
            f = enter(p)
            assert p.evaluate('K5Save.raw().priebeh.mince') == coins
            assert f.locator('#team-start').is_hidden() == (s['result']=='win')
            print('settled', level, s['score'], coins, flush=True)
            return s
        if s['phase'] == 'play':
            assert f.evaluate('tick(120000)')
        else:
            action(f, s['pending']['question']['correctIndex'] if s['phase']=='question' else 0)
    raise AssertionError('match did not end')


def penalty(b, correct):
    w, h = (390,844) if correct else (768,1024)
    p, errors = scenario(b, 5, w, h)
    f = enter(p)
    start(f)
    at(f, 940)
    capture(p, 'intro'+str(w))
    g = at(f, 2100)
    assert g['pixel'][1] > g['pixel'][0] and g['night']==0, g
    capture(p, 'kickoff'+str(w))
    assert f.evaluate('tick(5000)')
    s = state(p)
    assert s['phase']=='question' and s['pending']['kind']=='penalty'
    assert not f.evaluate('tick(15000)')
    capture(p, 'question'+str(w))
    if correct:
        close(p, f)
        p.reload()
        f = enter(p)
        start(f, True)
        assert state(p) == s
    p.set_viewport_size(dict(width=h,height=w))
    f.wait_for_timeout(350)
    assert state(p) == s
    action(f, (s['pending']['question']['correctIndex']+int(not correct))%4)
    assert state(p)['elapsedMs']==5000
    assert state(p)['phase']=='feedback'
    action(f, 0)
    f.wait_for_function("document.querySelector('#football').dataset.phase==='play'", polling=40)
    for t in (400,840,1360,1370,1550,1840):
        v = at(f, t)
        expected = correct and abs(v['x']) >= 19.1
        assert v['score'] == ('1 : 0' if expected else '0 : 0'), (v,t)
        assert v['waiting'] == (correct and not expected)
        if t in (400,1550,1840):
            capture(p, f'penalty{w}-{t}')
        if t in (1360,1370):
            print('line',w,t,v['x'],v['score'],flush=True)
    if not correct:
        assert v['x'] < 19
    assert not at(f, 3000)['motion']
    result = finish(p,f,5)
    if correct:
        assert result['result']=='win'
    assert not errors, errors
    p.context.close()


def club(b):
    p, errors = scenario(b, 1, 844, 390, night=True)
    f = enter(p, True)
    for count, role in enumerate(['midfield','attack'], 1):
        option = f.locator('#team-formation button').nth(count)
        assert option.is_disabled() and option.locator('.missing').inner_text()
        f.locator('#team-players').tap()
        f.locator('#players-position').select_option(value=role)
        f.locator('#players-price').select_option(value="300")
        f.locator('#players-cards button').first.tap()
        f.locator('#players-confirm button').first.tap()
        p.wait_for_function('m=>K5Save.raw().priebeh.mince===m', arg=1556-300*count, polling=40)
        f.locator('#players-close').tap()
        f.wait_for_function('i=>!document.querySelectorAll("#team-formation button")[i].disabled', arg=count, polling=40)
        assert option.is_enabled()
    f.locator('[data-formation="1-2-1"]').tap()
    # Verify all 7 lineup cards render .slot-stats with numeric ratings, options show stats, and changing a select updates .slot-stats
    lineup_chk = f.evaluate("""()=>{
      const labels = [...document.querySelectorAll('#team-lineup label')];
      if (labels.length !== 7) return { ok: false, count: labels.length };
      for (const lbl of labels) {
        const dl = lbl.querySelector('.slot-stats');
        if (!dl || !dl.textContent.includes('/ 5')) return { ok: false, reason: 'missing slot-stats' };
        const opts = [...lbl.querySelectorAll('select option')];
        if (!opts.length || !opts.every(o => o.textContent.includes('·'))) return { ok: false, reason: 'missing option stats' };
      }
      return { ok: true, count: labels.length, midBefore: labels[2].querySelector('.slot-stats').textContent };
    }""")
    assert lineup_chk['ok'], lineup_chk
    # Swap midfielder slot 2 to another midfielder and verify .slot-stats updates
    swap_chk = f.evaluate("""()=>{
      const sel = document.querySelectorAll('#team-lineup label select')[2];
      const other = [...sel.options].find(o => o.value !== sel.value);
      if (!other) return { ok: false, reason: 'no alternate mid' };
      const oldVal = sel.value, oldText = document.querySelectorAll('#team-lineup label .slot-stats')[2].textContent;
      sel.value = other.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      const newVal = document.querySelectorAll('#team-lineup label select')[2].value;
      const newText = document.querySelectorAll('#team-lineup label .slot-stats')[2].textContent;
      return { ok: newVal === other.value && newVal !== oldVal && newText.includes('/ 5'), changedText: newText !== oldText };
    }""")
    assert swap_chk['ok'], swap_chk
    f.locator('[name=kit][value=purple]').check()
    start(f)
    g = at(f, 820)
    assert g['night']==1
    capture(p, 'night')
    g = at(f, 2100)
    assert g['pixel'][1]>g['pixel'][0]
    capture(p, 'lights')
    assert f.evaluate('tick(1820)')
    close(p, f)
    s = state(p)
    assert s['teams']['home']['shape']=='1-2-1' and s['teams']['home']['kit']=='purple'
    f = enter(p)
    start(f, True)
    assert state(p)==s
    assert not errors, errors
    print('club, lineup stats, map, night, resume OK', flush=True)
    p.context.close()


def subs(b):
    p, errors = scenario(b, 5, 390, 844, seed=1386682032, reduced=True)
    f = enter(p)
    start(f)
    assert not at(f, 50)['motion']
    for _ in range(36):
        s = state(p)
        if s['phase']=='play':
            assert f.evaluate('tick(120000)')
        elif s['phase']=='choice' and s['pending']['kind']=='substitution':
            text = f.locator('#prompt').inner_text()
            assert 'Max' in text and 'Únava' in text and 'Ela' in text and 'Filip' in text, text
            assert '1–1–2' in text and '2–1–1' in text
            capture(p, 'subs')
            action(f,0)
            action(f,s['pending']['question']['correctIndex'])
            action(f,0)
            assert state(p)['teams']['home']['shape']=='1-1-2'
            assert not at(f, 100)['motion']
            break
        else:
            if s['phase']=='choice' and s['ball']['x']<0:
                capture(p,'restart')
            action(f,s['pending']['question']['correctIndex'] if s['phase']=='question' else 0)
    else:
        raise AssertionError('missing substitution')
    assert not errors, errors
    print('substitution, reduced motion OK',flush=True)
    p.context.close()


if __name__ == '__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(helpers.Handler,directory=str(root))) as server:
        helpers.BASE = 'http://127.0.0.1:%s/' % server.server_port
        threading.Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser = helpers.boot(pw)
            try:
                penalty(browser, True)
                penalty(browser, False)
                club(browser)
                subs(browser)
            finally:
                browser.close()
                server.shutdown()
