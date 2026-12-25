"""Wave 2 V02. Run with python tests/vlna2-v02.py using disposable profiles."""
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


def profile(domy, car, track, factory, stadium, grade):
    save = common['make_save']('full71', [], False)
    save['nastavenia'].update(rocnik=grade, vek=grade + 5)
    pr = save['priebeh']
    pr['ozdoby'] = {}
    pr['postaveneDomy'] = pr['postaveneDomy'][:1 + domy]
    pr['dom06']['level'] = pr['urovenDomu'] = 1
    v = pr['vystavba']
    v.update(land=[], levels={}, district={k: 1 for k in v['district']})
    v['steps'].update(domy=domy, auto=car, draha=track, tovarne=factory, stadion=stadium)
    return save


# The only fixture injection is before the first load. All selections are real
# touchscreen taps on the map, away from the badges unless explicitly requested.
def scene(browser, url, errors, save, size):
    p = browser.new_page(viewport=dict(width=size[0], height=size[1]), device_scale_factor=2,
                         is_mobile=True, has_touch=True, locale="sk-SK", timezone_id="Europe/Bratislava")
    p.set_default_timeout(12000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time('2026-07-14T10:00:00Z')
    p.add_init_script('if (window===top && !localStorage.getItem("mestecko-vedomosti-stav")) localStorage.setItem("mestecko-vedomosti-stav", JSON.stringify(' + json.dumps(save) + '))')
    p.goto(url, wait_until='domcontentloaded')
    p.wait_for_function("""document.body.dataset.pohlad==='hra' && window.aktivnyOstrov?.snapshot()?.width===2720 &&
      !document.querySelector('#ostrov canvas[aria-busy=true]')""")
    p.evaluate("""()=>{
      window.readV7=()=>JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
      window.taps=[];
      for(const type of ['mesto:vyber-stavbu','mesto:mini'])document.addEventListener(type,e=>taps.push([type,e.detail]));
    }""")
    assert p.evaluate("platnyHernyStav(readV7(),7)")
    return p


def tap(p, key, expected, badge=False):
    p.evaluate("id=>aktivnyOstrov.focusSite(id)", key)
    p.wait_for_timeout(100)
    point = p.evaluate("""([id,expected,badge])=>{
      const m=aktivnyOstrov,g=m.geometry(),r=MESTO_DATA.parts[id+'/1/body'];
      const label=MestoStavba.staveniska(readV7()).some(site=>site.id===id)?m.siteLabelFor(id):null;
      const test=(x,y)=>document.elementFromPoint(x,y)===document.querySelector('#ostrov canvas');
      if(badge && label){
        const x=g.rect.x+label.x,y=g.rect.y+label.y;
        if(test(x,y))return [x,y];
      }else if(!badge){
        for(const y of [.54,.66,.42,.76,.35])for(const x of [.5,.4,.6,.25,.75,.32]){
          const sx=Math.round(g.rect.x+g.cw/2+(r.x+r.w*x-g.x)*g.s);
          const sy=Math.round(g.rect.y+g.ch/2+(r.y+r.h*y-g.y)*g.s);
          if(label&&Math.abs(label.y+g.rect.y-sy)<25)continue;
          if(test(sx,sy)&&[-1,0,1].every(z=>m.pick(...m.world(sx+z,sy+z))===expected))return [sx,sy];
        }
      }
      return null;
    }""", [key, expected, badge])
    assert point, (key, expected, badge, p.evaluate("aktivnyOstrov.selectableObjects().map(i=>i.id)"))
    p.touchscreen.tap(*point)


def question(p, key, branch, badge=False):
    tap(p, key, 'stavba/' + key, badge)
    p.locator('#otazkovy-dialog[open] #skolska-uloha h3').wait_for()
    info = p.evaluate("""()=>{const s=readV7(),route=Object.values(s.priebeh.ucivo).map(x=>x.pending?.route).filter(Boolean);
      return [taps.at(-1),route,platnyHernyStav(s,7)]}""")
    assert info[0] == ['mesto:vyber-stavbu', key] and info[2], info
    assert any(r['vetva'] == branch and r['ciel'] == key for r in info[1]), info
    p.locator('#otazka-spat').tap()
    p.locator('#otazkovy-dialog').wait_for(state='hidden')


def ui(browser, url):
    errors = []
    sizes = [(390, 844), (844, 390), (390, 844), (844, 390)]
    for i, size in enumerate(sizes):
        # Grade 2 shares Logic between factory and stadium. Check the actual route.
        p = scene(browser, url, errors, profile(2, 4, i+1, 3*i+1+i%2, i+1, [4, 2, 7, 4][i]), size)
        question(p, 'F'+str(i+1), 'tovarne')
        question(p, 'TR', 'draha')
        question(p, 'STD', 'stadion')
        assert p.evaluate("aktivnyOstrov.metrics().peakBitmapRamMiB<95.0")
        p.context.close()
    p = scene(browser, url, errors, profile(30, 0, 5, 3, 5, 4), sizes[0])
    assert p.evaluate("""()=>{const ids=aktivnyOstrov.selectableObjects().map(i=>i.id);
      return ['GAR','stavba/GAR','TR','stavba/TR','STD','F1'].every(id=>ids.includes(id)) &&
        !ids.includes('stavba/STD') && !ids.includes('stavba/F1')}""")
    question(p, 'TR', 'draha', True)
    question(p, 'GAR', 'auto', True)
    p.locator('#garaz-l1 .g-close').tap()
    p.locator('#garaz-l1').wait_for(state='hidden')
    tap(p, 'GAR', 'GAR')
    p.locator('#garaz-l1[open] iframe').wait_for()
    assert p.evaluate('readV7().priebeh.vystavba.steps.auto===0')
    p.context.close()
    assert not errors, errors


def open_race(browser, url):
    # A player with a finished car can drive on the half-built track.
    # The body opens the race even though the construction badge is still there.
    errors = []
    p = scene(browser, url, errors, profile(3, 10, 5, 3, 5, 4), (390, 844))
    assert p.evaluate("aktivnyOstrov.selectableObjects().some(i=>i.id==='stavba/TR')")
    tap(p, 'TR', 'TR')
    p.wait_for_url('**/preteky/index.html*', wait_until='load')
    assert p.locator('#start').count() == 1
    p.context.close()
    assert not errors, errors


# Exercise the real renderer separately from game state. Test both sides of
# every facility threshold. Carry forward the old tests for unmodified data.
STAGES = """async ()=>{
 const d=MESTO_DATA,m=MestoOstrov.create(document.createElement('canvas'));
 const limits={F1:3,F2:3,F3:3,F4:3,STD:5,TR:10,GAR:10},ids=Object.keys(limits);
 const assert=(cond,msg)=>{if(!cond)throw Error(msg)};
 const digest=(canvas,r)=>{
   const p=canvas.getContext('2d').getImageData(r.x,r.y,r.w,r.h).data;
   let h=0;for(let i=0;i<p.length;i++)h=(Math.imul(h,31)+p[i])|0;
   return h;
 };
 let stages=0;
 for(const season of ['leto','zima']){
   const seen=new Map(ids.map(id=>[id,new Set()]));
   for(let n=0;n<=10;n++){
     const steps=Object.fromEntries(ids.map(id=>[id,Math.min(n,limits[id])]));
     const sites=ids.filter(id=>n<limits[id]).map(id=>({id,stoji:n>0,faza:n,prah:10,postup:0}));
     const levels=n?Object.fromEntries(ids.map(id=>[id,1])):{};
     await m.compose(levels,'den',{},null,{stages:steps,staveniska:sites,season,phase:'den',raceOpen:n>=5,items:{}});
     const targets=m.selectableObjects().map(x=>x.id);
     for(const id of ids){
       if(n>limits[id])continue;
       const r=d.parts[id+'/1/body'], hash=digest(m.snapshot(),r);
       assert(!seen.get(id).has(hash),'repeated '+[id,season,n]);seen.get(id).add(hash);
       const build=n===0 || (id!=='GAR' && n<(id==='TR'?5:limits[id]));
       const expected=build?'stavba/'+id:id;
       assert(targets.includes(expected),'picker '+[id,season,n,targets]);
       let hits=0;
       for(let y=r.y;y<r.y+r.h;y+=4)for(let x=r.x;x<r.x+r.w;x+=4){
         const t=m.pick(x,y);
         if(t===id||t==='stavba/'+id){assert(t===expected,'target '+[id,season,n,t]);hits++}
       }
       assert(hits>20,'no visible body '+[id,season,n]);stages++;
     }
   }
 }
 const windows=Object.entries(d.windows);
 assert(windows.length===260,'window catalogue size');
 for(const [key,rects] of windows){
   const r=d.parts[key];
   assert(rects.length && rects.every(([x,y,w,h])=>x>=0&&y>=0&&w>0&&h>0&&x+w<=r.w&&y+h<=r.h),'window '+key);
 }
 return {stages,windows:windows.length};
}"""


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(common['QuietHandler'], directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        url = f'http://127.0.0.1:{server.server_port}/hra/index.html'
        with sync_playwright() as pw:
            for name in os.getenv('BROWSERS', 'chromium').split(','):
                opts = dict(executable_path=os.getenv(name.upper()+'_PATH'))
                if name == 'chromium':
                    opts['args'] = ['--no-sandbox', '--disable-dev-shm-usage']
                b = getattr(pw, name).launch(**opts)
                try:
                    errors = []
                    p = scene(b, url, errors, profile(3, 1, 3, 2, 3, 4), (390, 844))
                    result = p.evaluate(STAGES)
                    p.context.close()
                    assert not errors, errors
                    print('PASS', name, b.version, result, flush=True)
                    ui(b, url)
                    open_race(b, url)
                    print('PASS', name, 'touch, routes, playable TR and empty GAR', flush=True)
                finally:
                    b.close()
    finally:
        server.shutdown()
