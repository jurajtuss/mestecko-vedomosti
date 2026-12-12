"""Use actual island coordinates, never the minigame shortcut. Temporary v7 only."""
import functools
import http.server
import importlib.util
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('race', root/'tests/okruh-dotyk.py')
race = importlib.util.module_from_spec(spec)
spec.loader.exec_module(race)
course = [
    (126,351),(150,325),(220,302),(270,304),(351,321),(368,333),
    (311,355),(324,372),(274,386),(215,384),(169,377),(227,345),
    (245,345),(178,328),(323,330),(253,318),(274,348),(227,368),
]

def town(browser, steps, level, width, height, night=False, garage=10):
    errors = []
    p = race.page(race.ctx(browser,width,height,True),errors)
    p.set_default_timeout(35000)
    p.route('https://**/*',lambda r:r.fulfill(body='',content_type='application/javascript'))
    assert race.profile(p,level=level,night=night)['ok']
    p.evaluate('''([steps,garage])=>{
        const profile=K5Save.raw(),city=profile.priebeh.vystavba;
        city.steps.draha=steps;city.steps.auto=garage;city.levels.GAR=5;
        if(garage<10){city.partial.auto=5;city.partial.draha=5;city.partial.domy=5;}
        if(!platnyHernyStav(profile,7))throw Error("Invalid test profile");
        localStorage.setItem(K5Save.PROFILE,JSON.stringify(profile));
    }''',[steps,garage])
    p.goto(race.BASE+'hra/index.html')
    p.wait_for_function('window.aktivnyOstrov?.snapshot()?.width>0 && document.querySelector("#ostrov canvas").getAttribute("aria-busy")!=="true"')
    return p,errors

def frame(p,width,height,zoom=1):
    p.set_viewport_size(dict(width=width,height=height))
    p.evaluate('''zoom=>{
        const o=aktivnyOstrov,canvas=document.querySelector("#ostrov canvas");
        o.reset();
        if(zoom!==1)o.changeZoom(zoom);
        for(let i=0;i<12 && o.geometry().x>o.geometry().cw/(2*o.geometry().s)+1;i++)
            canvas.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}));
    }''',zoom)
    p.wait_for_timeout(120)

def screen(p,points):
    return p.evaluate('''points=>{
        const {rect,cw,ch,s,x,y}=aktivnyOstrov.geometry();
        return points.map(([a,b])=>{
            const u=rect.left+cw/2+(a-x)*s,v=rect.top+ch/2+(b-y)*s;
            if(document.elementFromPoint(u,v)!==document.querySelector("#ostrov canvas"))
                throw Error("Obscured map at "+[a,b,u,v]);
            return [u,v];
        });
    }''',points)

def finish(p,errors):
    assert not errors,errors
    p.context.close()

def taps(browser):
    for steps,level in [(10,n) for n in range(1,6)]+[(5,1),(9,5)]:
        p,errors=town(browser,steps,level,390,844,night=level==3,garage=7 if steps==9 else 10)
        # Observe which map target received each pointer sequence, before opening the scene.
        # With navigation intercepted, a transient title would resize the map between
        # taps. Keep this sampling viewport stable. The real entries below run unmodified.
        p.add_style_tag(content='#ostrov-popis{display:none!important}')
        p.evaluate('''()=>{
            window.targets=[];
            for(const name of ["mesto:mini","mesto:vyber-stavbu"])
                window.addEventListener(name,e=>{e.stopImmediatePropagation();targets.push([name,e.detail]);},true);
        }''')
        sizes=[(390,844,1)]
        if steps<10:sizes.extend([(844,390,1),(568,320,1),(568,260,1),(844,390,2.6),
                                  (768,1024,1),(1024,768,1),(390,844,1.5)])
        for w,h,z in sizes:
            frame(p,w,h,z)
            if w>h and h<550:
                # The dock must never steal a tap from a construction card,
                # or from the western bend after panning a magnified map.
                assert p.evaluate('''()=>{
                    const map=document.querySelector('#ostrov canvas').getBoundingClientRect();
                    const footer=document.querySelector('.mesto-pata').getBoundingClientRect();
                    const buttons=[...document.querySelectorAll('.dok button:not([hidden])')];
                    return buttons.length===4 && buttons.every(b=>{
                        const r=b.getBoundingClientRect();
                        return r.bottom<=footer.top && (r.right<=map.left || r.left>=map.right)
                            && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                    });
                }'''),(w,h,z)
            coords=screen(p,course)
            for pt,xy in zip(course,coords):
                p.touchscreen.tap(*xy)
                got=p.evaluate('''()=>{document.querySelector("#ostrov-popis").hidden=true;return targets.splice(0)}''')
                assert got==[['mesto:mini','TR']],(steps,level,w,h,z,pt,got)
            print('PASS',steps,level,w,h,z,len(course),'taps',flush=True)
        finish(p,errors)

def entrances(browser):
    for steps,level,w,h,point in [(5,1,390,844,(245,345)),(9,5,844,390,(368,333)),(10,1,1024,768,(227,368))]:
        p,errors=town(browser,steps,level,w,h,night=steps==9)
        frame(p,w,h)
        p.touchscreen.tap(*screen(p,[point])[0])
        p.wait_for_url('**/preteky/index.html')
        p.wait_for_function('document.body.dataset.k5Ready==="true"')
        assert p.evaluate('platnyHernyStav(K5Save.raw(),7)')
        print('PASS map to 3D grid',steps,level,w,h,flush=True)
        finish(p,errors)
    p,errors=town(browser,5,1,390,844)
    frame(p,390,844)
    p.touchscreen.tap(*screen(p,[(427,333)])[0])
    p.wait_for_selector('#garaz-l1[open] iframe')
    finish(p,errors)
    print('PASS adjacent garage',flush=True)
    for steps in (4,5):
        p,errors=town(browser,steps,1,390,844)
        frame(p,390,844)
        if steps==4:
            assert not p.evaluate('K8Pohar.canEnter(K5Save.raw())')
            xy=screen(p,[(260,338)])[0]
        else:
            x,y=screen(p,[(260,295)])[0]
            xy=x,y-25
        p.touchscreen.tap(*xy)
        p.wait_for_selector('#otazkovy-dialog[open]')
        assert p.url.endswith('/hra/index.html')
        finish(p,errors)
        print('PASS construction',steps,flush=True)

if __name__=='__main__':
    http.server.ThreadingHTTPServer.request_queue_size=100
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(race.Handler,directory=str(root))) as srv, sync_playwright() as pw:
        race.BASE='http://127.0.0.1:%s/'%srv.server_port
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        b=race.boot(pw)
        try:
            taps(b)
            entrances(b)
        finally:
            b.close()
            srv.shutdown()
