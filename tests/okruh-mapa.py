"""Use actual island coordinates, never the minigame shortcut. Temporary v7 only."""
import functools
import http.server
import json
import os
import runpy
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
fixtures = runpy.run_path(str(root / 'tests/ostrov-2k.py'))
# Fixed 2K landmarks on both bends, straights and infield. Do not select
# coordinates from the game's hit tests: a broken mask must fail this test.
course = [
    (438,755),(462,727),(503,699),(552,677),(591,650),(627,649),
    (663,668),(674,692),(647,720),(608,749),(555,779),(501,800),
    (463,789),(492,756),(532,729),(570,711),(611,690),(564,750),
]


def town(browser, steps, level, width, height, night=False, garage=10):
    errors = []
    save = fixtures['make_save']('full71', [], False)
    save['nastavenia'].update(rocnik=7, vek=12)
    pr = save['priebeh']
    pr.update(ozdoby={}, garazUpravyL1=dict(stupen=0), garazUpravyAuta=dict(roadster=dict(stupen=0)))
    city = pr['vystavba']
    city.update(land=[], grade='upper')
    city['steps'].update(draha=steps, auto=garage)
    city['levels']['TR'] = level
    if garage < 10:
        city['partial'].update(auto=5, draha=5, domy=5)
    p = browser.new_page(viewport=dict(width=width,height=height), device_scale_factor=2,
                         is_mobile=True, has_touch=True, reduced_motion='reduce',
                         locale='sk-SK', timezone_id='Europe/Bratislava')
    p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
    p.route('https://**/*',lambda r:r.fulfill(body='',content_type='application/javascript'))
    p.set_default_timeout(15000)
    p.clock.set_fixed_time('2026-07-14T'+('22' if night else '11')+':00:00Z')
    p.add_init_script('''if (window===top && !localStorage.getItem("mestecko-vedomosti-stav")) {
        localStorage.setItem("mestecko-vedomosti-stav", JSON.stringify('''+json.dumps(save)+'''));
        localStorage.setItem("mestecko-vedomosti-stav-vyber", JSON.stringify({id:"roadster",lot:0}));
    }''')
    p.goto(base+'hra/index.html',wait_until='domcontentloaded')
    p.wait_for_function('window.aktivnyOstrov?.snapshot()?.width===2720 && !document.querySelector("#ostrov canvas[aria-busy]")')
    assert p.evaluate("""([steps,level,night])=>{
        const state=K5Save.raw(),m=aktivnyOstrov.metrics();
        return platnyHernyStav(state,7) && state.priebeh.vystavba.steps.draha===steps &&
          K8Pohar.canEnter(state)===(steps>=5) && m.phase===(night?"noc":"den") &&
          m.usedWebPs.includes("parcels/TR_L"+level+".webp");
    }""",[steps,level,night]),(steps, level, errors, p.evaluate('aktivnyOstrov.metrics().usedWebPs.filter(f=>f.includes("TR_"))'))
    return p,errors


def frame(p,width,height,zoom=1):
    p.set_viewport_size(dict(width=width,height=height))
    p.evaluate("""zoom=>{
        const o=aktivnyOstrov;
        o.reset();
        if(zoom!==1)o.changeZoom(zoom);
        const g=o.geometry();
        o.panBy(558-g.x,737-g.y);
    }""",zoom)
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
    assert p.evaluate("platnyHernyStav(K5Save.raw(),7)")
    assert not errors,errors
    p.context.close()


def track_overlay(p):
    # Inspect the live layer with motion enabled, independently of the baked
    # cars, lamps and gantries. Summer has no drifting seasonal particles.
    return p.evaluate("""()=>{
        const draw=MestoKresba.draw;
        let town;
        MestoKresba.draw=(ctx,model,...args)=>{town=model;return draw(ctx,model,...args)};
        try{aktivnyOstrov.paint()}finally{MestoKresba.draw=draw}
        const tr=town.facades.get('TR'),c=document.createElement('canvas');
        c.width=tr.w;c.height=tr.h;
        const ctx=c.getContext('2d',{willReadFrequently:true});
        ctx.translate(-tr.x,-tr.y);
        for(const t of [0,2.4,5,8.25,11,14,16.5,18.8]){
            ctx.clearRect(tr.x,tr.y,tr.w,tr.h);
            draw(ctx,town,t,false,null);
            if(ctx.getImageData(0,0,tr.w,tr.h).data.some(v=>v))return t;
        }
        return null;
    }""")


def badge(p, key):
    return p.evaluate("""key=>{
        const o=aktivnyOstrov,g=o.geometry(),label=o.siteLabelFor(key);
        const x=g.rect.x+label.x,y=g.rect.y+label.y;
        if(document.elementFromPoint(x,y)!==document.querySelector('#ostrov canvas'))
            throw Error("Obscured badge "+key);
        return [x,y];
    }""",key)


def taps(browser):
    for steps,level in [(10,n) for n in range(1,6)]+[(5,1),(9,5)]:
        p,errors=town(browser,steps,level,390,844,night=level==3,garage=7 if steps==9 else 10)
        overlay = track_overlay(p)
        assert overlay is None, ('Unexpected moving layer on TR',steps,level,overlay)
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
            for key in (['TR','GAR'] if steps==9 else ['TR'] if steps==5 else []):
                if z > 1:
                    # The zoomed crop cannot fit both labels. Pan to each one.
                    p.evaluate("""id=>{
                        const o=aktivnyOstrov,g=o.geometry(),label=o.siteLabelFor(id);
                        o.panBy(0,(label.y-g.ch/2)/g.s);
                    }""",key)
                    p.wait_for_timeout(80)
                p.touchscreen.tap(*badge(p,key))
                got=p.evaluate('targets.splice(0)')
                assert got==[['mesto:vyber-stavbu',key]],(steps,w,h,z,key,got)
            print('PASS',steps,level,w,h,z,len(course),'taps',flush=True)
        finish(p,errors)

def entrances(browser):
    for steps,level,w,h,point in [(5,1,390,844,(532,729)),(9,5,844,390,(674,692)),(10,1,1024,768,(555,779))]:
        p,errors=town(browser,steps,level,w,h,night=steps==9)
        frame(p,w,h)
        p.touchscreen.tap(*screen(p,[point])[0])
        p.wait_for_url('**/preteky/index.html*')
        assert p.evaluate("K5Save.access().ok"),p.evaluate("K5Save.access().reason")
        p.wait_for_function('document.body.dataset.k5Ready!==undefined',timeout=30000)
        assert p.evaluate('document.body.dataset.k5Ready==="true"'),errors
        print('PASS map to 3D grid',steps,level,w,h,flush=True)
        finish(p,errors)


def garages(browser):
    for w,h,garage in [(390,844,10),(568,260,7)]:
        p,errors=town(browser,5,1,w,h,garage=garage)
        frame(p,w,h)
        p.touchscreen.tap(*screen(p,[(571,1002)])[0])
        p.wait_for_selector('#garaz-l1[open] iframe')
        p.locator('#garaz-l1 #g-tool-view').wait_for()
        p.locator('#k5-choose-roadster' if garage==10 else '#g-tool-build').wait_for()
        finish(p,errors)
    print('PASS adjacent garage',flush=True)


def construction(browser):
    for steps in (4,5):
        p,errors=town(browser,steps,1,390,844)
        frame(p,390,844)
        if steps==4:
            assert not p.evaluate('K8Pohar.canEnter(K5Save.raw())')
            xy=screen(p,[(532,729)])[0]
        else:
            xy=badge(p,'TR')
        p.touchscreen.tap(*xy)
        p.wait_for_selector('#otazkovy-dialog[open]')
        assert p.url.endswith('/hra/index.html')
        assert p.evaluate("""()=>{
            const st=K5Save.raw();
            return platnyHernyStav(st,7) && Object.values(st.priebeh.ucivo).some(o=>o.pending?.route?.ciel==='TR');
        }""")
        finish(p,errors)
        print('PASS construction',steps,flush=True)

if __name__=='__main__':
    http.server.ThreadingHTTPServer.request_queue_size=100
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(fixtures["QuietHandler"],directory=str(root))) as srv, sync_playwright() as pw:
        base='http://127.0.0.1:%s/'%srv.server_port
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        try:
            for name in os.getenv('BROWSERS','chromium,webkit').split(','):
                opts=dict(executable_path=os.getenv(name.upper()+'_PATH'))
                if name=='chromium':
                    opts['args']=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']
                b=getattr(pw,name).launch(**opts)
                print(name,b.version,flush=True)
                taps(b)
                entrances(b)
                garages(b)
                construction(b)
                b.close()
        finally:
            srv.shutdown()
