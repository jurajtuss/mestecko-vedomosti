"""Factory touch regression tests. Run with CHROMIUM_PATH set to a WebGL-capable Chromium."""
import functools
import http.server
import importlib.util
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

spec=importlib.util.spec_from_file_location('race', Path(__file__).with_name('okruh-dotyk.py'))
race=importlib.util.module_from_spec(spec)
spec.loader.exec_module(race)


def exercise(browser):
    c=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,
                          timezone_id="America/New_York",reduced_motion="no-preference",service_workers="block")
    errors=[]
    p=race.page(c,errors)
    p.set_default_timeout(60000)
    p.route("https://**/*",lambda req:req.fulfill(body="",content_type="application/javascript"))
    # Project actual cell centres instead of assuming pixel coordinates.
    source=(race.ROOT/'hra/tovarne/scena.mjs').read_text()
    source=source.replace('  function floorAt(','''  window.factoryPoint=(i,y=0)=>{
        const [x,z]=pts(i),v=new T.Vector3(x,y,z).project(camera);
        const r=renderer.domElement.getBoundingClientRect();
        return [r.left+(v.x+1)*r.width/2,r.top+(1-v.y)*r.height/2];
      };
      function floorAt(''')
    p.route("**/tovarne/scena.mjs*",lambda r:r.fulfill(content_type="text/javascript",body=source))
    assert race.profile(p,grade=7)['ok']
    def show_minigames():
        p.wait_for_function("() => window.aktivnyOstrov?.snapshot()?.width === 2720")
        tab = p.locator('[data-pata-tab="minihry"]')
        tab.wait_for(state="visible")
        if tab.get_attribute("aria-selected") != "true":
            tab.tap()
        p.wait_for_selector(".mini-tile")
    p.goto(race.BASE+'hra/index.html')
    show_minigames()
    p.wait_for_selector('[data-game=F1]')
    p.evaluate("""()=>{
      const u=MestoGarazUpravy,original=u.resumeOrPick;
      window.picks=[];
      u.resumeOrPick=(...args)=>{
        const item=original(...args);
        if(item)picks.push(item);
        return item;
      };
    }""")
    def tap(key):
        p.locator('.fw-dialog [data-action="'+key+'"]:visible').last.tap()
    def check_bear_guide():
        guide=p.locator('.fw-guide[open] .fw-guide-goal')
        text=guide.inner_text()
        assert 'Druhý má málo výplne' in text and 'k plničke' in text,text
        assert 'bočnej šípky' in text and 'znova na kontrolu' in text,text
        assert guide.evaluate('el=>el.closest(".fw-question-body").scrollTop===0')
    def enter(id):
        p.locator('[data-game='+id+']').tap()
        p.wait_for_selector('.fw-host canvas')
        if p.locator('.fw-guide[open]').count():
            if id=='F2':
                check_bear_guide()
                p.locator('.fw-guide .fw-question-body').evaluate('el=>el.scrollTop=el.scrollHeight')
            tap('startBuilding')
            p.wait_for_selector('.fw-guide[open]',state='detached')
    def leave():
        p.locator('.fw-close').tap()
        p.wait_for_selector('.fw-dialog',state='detached')
    def point(i,h=0):
        return p.evaluate("([i,h])=>factoryPoint(i,h)",[i,h])
    def state():
        return p.evaluate("K5Save.raw().priebeh.tovarne3d.F1")
    def place(k,i,factory="F1"):
        tap(k)
        p.touchscreen.tap(*point(i))
        p.wait_for_function('([i,k,id])=>K5Save.raw().priebeh.tovarne3d[id].cells[i]?.kind===k',arg=[i,k,factory])
    def answer(correct):
        p.wait_for_selector('.fw-prompt')
        indexes=p.evaluate("""correct=>{
          const {q}=picks.at(-1),options=Array.from(document.querySelectorAll('.fw-answers button'),b=>b.dataset.value);
          if(q.kind==='chyba')return [options.findIndex(x=>MestoOdpovede.grade(q,x)===(correct?1:0))];
          return options.map((v,i)=>[v,i]).filter(([v])=>q.answers.includes(v)===correct).slice(0,q.required).map(([,i])=>i);
        }""",correct)
        assert indexes and -1 not in indexes
        for i in indexes:p.locator('.fw-answers button').nth(i).tap()
        tap('submit')
        p.wait_for_selector('.fw-feedback strong')
        assert p.locator('.fw-feedback p').last.inner_text().strip()
        p.locator('.fw-question[open] [data-action=close]').tap()
    enter('F1')
    place('mix',17)
    tap('belt')
    p.touchscreen.tap(*point(17,.56))
    assert p.locator('.fw-actions [data-action=rotate]').is_visible()
    assert len(state()['cells'])==1
    place('pour',18)
    tap('unlock')
    answer(False)
    assert state()['groups']==0
    answer(True)
    assert state()['groups']==1
    place('cool',19)
    tap('unlock')
    answer(True)
    assert state()['groups']==2
    place('wrap',20)
    tap('belt')
    # Draw two turns with one finger. Remove them before completing the short straight link.
    cd=c.new_cdp_session(p)
    for idx,at in enumerate([1,2,10,11]):
        x,y=point(at)
        cd.send('Input.dispatchTouchEvent',dict(type='touchMove' if idx else 'touchStart',touchPoints=[dict(x=x,y=y)]))
    cd.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    p.wait_for_function('K5Save.raw().priebeh.tovarne3d.F1.cells[11]?.kind==="belt"')
    assert [state()['cells'][str(i)]['dir'] for i in [1,2,10,11]]==[0,1,0,0]
    tap('plan')
    for i in [11,10,2,1]:
        p.locator('.fw-tile[data-pos="'+str(i)+'"]').tap()
        tap('remove')
    tap('plan')
    tap('belt')
    for i in [21,22]:
        p.touchscreen.tap(*point(i))
        p.wait_for_function('i=>K5Save.raw().priebeh.tovarne3d.F1.cells[i]?.kind==="belt"',arg=i)
    assert len(state()['cells'])==6
    assert p.evaluate("FactoryRules.simulate('F1',K5Save.raw().priebeh.tovarne3d.F1).ok"),state()
    print('PASS 3D taps, questions, drawing and plan',flush=True)
    tap('run')
    p.wait_for_function('!!K5Save.raw().priebeh.tovarne3d.F1.active')
    p.wait_for_function('!document.querySelector(".fw-commands button").disabled')
    print('PASS running',flush=True)
    tap('mix')
    assert p.locator('.fw-actions [data-action=move]').is_visible()
    tap('cool')
    p.wait_for_selector('.fw-tools [data-action=cool][aria-pressed=true]')
    rev=state()['rev']
    tap('remove')
    p.wait_for_function('rev=>K5Save.raw().priebeh.tovarne3d.F1.rev>rev',arg=rev)
    assert '19' not in state()['cells'] and state()['active']['cells']['19']['kind']=='cool'
    leave()
    enter('F2')
    tap('howTo')
    check_bear_guide()
    tap('startBuilding')
    tap('unlock')
    answer(True)
    assert p.evaluate('picks.length===4 && picks.every((q,i)=>q.q.sourceLang==="sk"&&q.q.catalogueExact&&(!i||q.subject!==picks[i-1].subject))')
    tap('unlock')
    answer(True)
    for i,k in enumerate(['cut','sew','fill','check','finish','bow'],17):
        place(k,i,'F2')
    tap('belt')
    p.touchscreen.tap(*point(20,.4))
    p.wait_for_selector('.fw-tools [data-action=belt][aria-pressed=true]')
    for i in [28,27]:
        p.touchscreen.tap(*point(i))
        p.wait_for_function('i=>K5Save.raw().priebeh.tovarne3d.F2.cells[i]?.kind==="belt"',arg=i)
    assert p.evaluate('K5Save.raw().priebeh.tovarne3d.F2.cells[27].dir===3')
    # Recreate a pre-fix belt pointing left, and reopen the saved line.
    for expected in [0,1,2]:
        tap('rotate')
        p.wait_for_function('dir=>K5Save.raw().priebeh.tovarne3d.F2.cells[27].dir===dir',arg=expected)
    leave()
    p.reload()
    show_minigames()
    enter('F2')
    tap('plan')
    tap('run')
    p.wait_for_selector('.fw-tile[data-pos="27"][data-error=true][data-selected=true]')
    assert p.evaluate('!K5Save.raw().priebeh.tovarne3d.F2.active')
    assert '↑' in p.locator('.fw-status').inner_text()
    tap('rotate')
    p.wait_for_function('K5Save.raw().priebeh.tovarne3d.F2.cells[27].dir===3')
    tap('plan')
    tap('run')
    p.wait_for_function('!!K5Save.raw().priebeh.tovarne3d.F2.active')
    assert p.evaluate('''() => {
      const f=K5Save.raw().priebeh.tovarne3d.F2, events=FactoryRules.simulate("F2",f.active).trace;
      return f.failures===0 && events.filter(e=>e.pos===23).map(e=>e.piece).join()==="1,2,3"
        && events.filter(e=>e.piece===2 && e.pos===19).length===2
        && events.filter(e=>e.piece===2 && e.pos===20).length===2;
    }''')
    print('PASS F2 inspector, return belt, reopened v7, repair, three bears and active line',flush=True)
    leave()
    p.reload()
    show_minigames()
    p.wait_for_selector('[data-game=F1]')
    assert p.evaluate('''() => {
      const s=K5Save.raw(),f=s.priebeh.tovarne3d;
      return platnyHernyStav(s,7)&&f.F2.groups===2&&!!f.F2.active&&f.F1.groups===2&&!!f.F1.active&&!f.F1.cells[19]&&s.priebeh.mince===556;
    }''')
    assert not errors,errors
    print('PASS touch · unlocking, feedback, questions across F1/F2, 3D picking, drawing, plan, test, rebuild and reload v7')
    # A rotated inspector may also be the endpoint of the incoming belt.
    p.evaluate('''() => {
      const s=K5Save.raw(), f=s.priebeh.tovarne3d.F2;
      f.cells={}; f.rev++;
      for (const [at,dir,kind="belt"] of [[17,0,"cut"],[18,0,"sew"],[19,0,"fill"],[20,0],
           [12,3,"check"],[4,0],[5,0,"finish"],[6,0,"bow"],[7,1],[15,1],
           [13,1],[21,1],[29,2],[28,2],[27,3]]) f.cells[at]={kind,dir};
      if(!platnyHernyStav(s,7)||FactoryRules.simulate("F2",f).ok)throw Error("bad fixture");
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }''')
    p.reload()
    show_minigames()
    enter('F2')
    tap('plan')
    tap('belt')
    for i in [20,12]:
        p.locator('.fw-tile[data-pos="'+str(i)+'"]').tap()
    p.wait_for_function('K5Save.raw().priebeh.tovarne3d.F2.cells[20].dir===3')
    assert p.evaluate("FactoryRules.simulate('F2',K5Save.raw().priebeh.tovarne3d.F2).ok")
    assert not errors,errors
    print('PASS F2 belt into rotated inspector',flush=True)
    c.close()


if __name__=='__main__':
    http.server.ThreadingHTTPServer.request_queue_size=100
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(race.Handler,directory=str(race.ROOT))) as srv:
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        race.BASE='http://127.0.0.1:%s/'%srv.server_port
        with sync_playwright() as pw:
            browser=race.boot(pw)
            exercise(browser)
            browser.close()
        srv.shutdown()
