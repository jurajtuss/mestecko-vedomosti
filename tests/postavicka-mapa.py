"""V04. Real map taps and 2K walking with disposable v7 profiles.
BROWSERS=chromium,webkit python tests/postavicka-mapa.py
Optional CHROMIUM_PATH, WEBKIT_PATH and V04_SCREENSHOTS.
"""
import functools
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import runpy
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
v02 = runpy.run_path(str(ROOT / 'tests/vlna2-v02.py'))
SAVE = 'mestecko-vedomosti-stav'


def scene(browser, url, errors, save, size, night=False):
    p = browser.new_page(viewport=dict(width=size[0], height=size[1]), device_scale_factor=2,
                         is_mobile=True, has_touch=True, locale="sk-SK", reduced_motion="reduce",
                         timezone_id="Europe/Bratislava")
    p.set_default_timeout(15000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p.clock.set_fixed_time('2026-12-21T20:00:00Z' if night else '2026-07-14T10:00:00Z')
    p.add_init_script(f'if (window===top && !localStorage.getItem("{SAVE}")) ' +
                      f'localStorage.setItem("{SAVE}",JSON.stringify({json.dumps(save)}))')
    p.goto(url, wait_until='domcontentloaded')
    p.wait_for_function("""document.body.dataset.pohlad==='hra' && window.aktivnyOstrov?.snapshot()?.width===2720 &&
      !document.querySelector('#ostrov canvas[aria-busy=true]') && MestoKresba.dressed({})""")
    p.evaluate("""()=>{
      window.game=aktivnyOstrov;
      window.pose=()=>game.metrics().walkerPose;
      window.readSave=()=>JSON.parse(localStorage['mestecko-vedomosti-stav']);
      // Read the actual grid and masks without changing a route or renderer.
      const draw=MestoKresba.draw;
      MestoKresba.draw=function(...args){window.town=args[1];return draw.apply(this,args)};
      try{game.paint()}finally{MestoKresba.draw=draw}
    }""")
    assert p.evaluate("platnyHernyStav(readSave(),7) && !pose().target")
    assert p.evaluate("town.night") == night
    return p


def tap(p, x=None, y=None):
    point = p.evaluate("""([a,b])=>{
      const {x,y,s,rect,cw,ch}=game.geometry(),w=pose();
      const u=rect.left+cw/2+((a??w.x)-x)*s;
      const v=rect.top+ch/2+((b??w.y-120*MestoChodza.scaleAt(w.y))-y)*s;
      if(document.elementFromPoint(u,v)!==document.querySelector('#ostrov canvas'))
        throw Error('Map is covered');
      return [u,v];
    }""", [x, y])
    p.touchscreen.tap(*point)


def capture(p, engine, name):
    if os.getenv('V04_SCREENSHOTS'):
        folder = Path(os.environ['V04_SCREENSHOTS']) / engine
        folder.mkdir(exist_ok=True, parents=True)
        p.screenshot(path=str(folder / (name + '.png')), scale='device')


def gate(p, engine, name):
    tap(p, 1360, 654)
    p.wait_for_function("document.body.dataset.pohlad==='dom'")
    p.get_by_role('button', name='Späť do mesta').tap()
    p.wait_for_function("document.body.dataset.pohlad==='hra' && !document.querySelector('#ostrov canvas[aria-busy=true]')")
    assert p.evaluate("""()=>{
      const w=pose(),gate=MESTO_DATA.objects['06'];
      return Math.abs(w.x-gate.anchor[0])<2 && w.y>=gate.footY && w.y<gate.footY+4 &&
        MestoKresba.hitPedestrian(town,w,w.x,w.y-18,0,'06');
    }"""), p.evaluate('pose()')
    capture(p, engine, name)
    tap(p)
    p.wait_for_function("pose().wave===.5 && document.body.dataset.pohlad==='hra'")


def roofs(p):
    # Compare native-resolution pixels with and without house 20 on a real
    # walkable lane. The original sprite alpha, not the rim, receives taps.
    result = p.evaluate("""()=>{
      const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      c.canvas.width=c.canvas.height=64;
      const wall=town.facades.get('20'),cleared={...town,facades:new Map()};
      return [1349,1322,1259,1217].map(x=>{
        game.walkTo(x,989);
        const w=pose(),ox=Math.floor(w.x)-32,oy=Math.floor(w.y)-48;
        function pixels(model,hero){
          c.setTransform(1,0,0,1,-ox,-oy);c.clearRect(ox,oy,64,64);
          MestoKresba.draw(c,model,0,true,hero);
          return new Uint32Array(c.getImageData(0,0,64,64).data.buffer);
        }
        const none=pixels(town,null),actual=pixels(town,w),open=pixels(cleared,w);
        let covered=0,shown=0,touched=0;
        for(let i=0;i<4096;i++){
          if(open[i]===none[i] && actual[i]===none[i]) continue;
          const u=ox+i%64,v=oy+Math.floor(i/64),hidden=town.wallHit(wall,u,v);
          const hit=MestoKresba.hitPedestrian(town,w,u+.5,v+.5,0,'20');
          if(hidden && (actual[i]!==none[i] || hit))throw Error('Roof leak at '+[u,v]);
          if(!hidden && actual[i]!==open[i])throw Error('Missing pedestrian pixel at '+[u,v]);
          if(hidden)covered++;else shown++;
          if(hit)touched++;
        }
        return [covered>0,shown>0,touched>0];
      });
    }""")
    assert result == [[False, True, True], [True, True, True], [True, False, False], [True, True, True]], result


def routes(p):
    # Follow the same routes at fixed time intervals without waiting for a
    # complete tour of the island. Check walkTo separately from real taps.
    checked = p.evaluate("""()=>{
      const data=MESTO_DATA,step=data.w/906,f=data.fountain;
      let count=0,samples=0;
      for(const [id,obj] of Object.entries(data.objects)){
        game.walkTo(...obj.anchor,id);
        const w=pose(),d=Math.hypot(w.x-obj.anchor[0],w.y-obj.anchor[1]);
        if(w.target || d>95*data.w/1672 || ![120,208].every(h=>
          MestoKresba.hitPedestrian(town,w,w.x,w.y-h*MestoChodza.scaleAt(w.y),0,id)))
          throw Error('Hidden or unreachable stop '+id+' at '+[w.x,w.y]);
        count++;
      }
      const walker=MestoChodza.create();
      walker.setStreets(town.streets);
      for(const id of ['06','15','GAR','TR','F1','STD','pristav','plaz','trening']){
        const obj=data.objects[id] || data.extensions[id] || data.shop[id];
        if(!walker.go(...obj.anchor,id==='trening'?210:95,(x,y)=>MestoKresba.visibleStop(town,x,y)))
          throw Error('Unreachable '+id);
        for(let i=0;walker.pose().target;i++){
          if(i>20000)throw Error('Stalled route '+id);
          walker.advance(1/40);
          const {x,y}=walker.pose();
          if(!town.streets[Math.floor(y/step)*906+Math.floor(x/step)] ||
             Math.hypot((x-f.cx)/f.basinRx,(y-f.cy)/f.basinRy)<1)
            throw Error('Left the road on route to '+id+' at '+[x,y]);
          samples++;
        }
      }
      return [count,samples];
    }""")
    assert checked[0] == 54 and checked[1] > 0, checked
    return checked


def motion(p, engine):
    p.evaluate("""()=>{
      game.changeZoom(5);
      const g=game.geometry();game.panBy(1360-g.x,852-g.y);
    }""")
    tap(p, 1326, 890)
    p.wait_for_function("Math.abs(pose().x-1326)<3 && !pose().target")
    p.emulate_media(reduced_motion='no-preference')
    # WebKit can deliver the preference change after the next tap.
    p.wait_for_function("!matchMedia('(prefers-reduced-motion: reduce)').matches && game.metrics().fpsSamples>=2")
    tap(p, 1394, 890)
    p.wait_for_function("pose().walking && pose().facing===1 && pose().x>1333")
    tap(p)
    p.wait_for_function('pose().wave>0 && pose().cell>=657 && pose().cell<=692')
    x = p.evaluate("pose().x")
    p.wait_for_timeout(225)
    assert p.evaluate("pose().x") == x
    p.wait_for_function('!pose().target && !pose().turning && pose().wave===null')
    assert abs(p.evaluate('pose().x') - 1394) < 3
    # The costume is already owned. Equipping it cannot spend coins.
    p.locator('#otvor-obchod').tap()
    p.locator('[data-shop-category=character]').tap()
    p.locator('[data-key=kostym]').tap()
    p.wait_for_function('MestoKresba.dressed({kostym:true})')
    p.locator('#extra-close').tap()
    tap(p, 1326, 890)
    p.wait_for_function("pose().walking && pose().facing===-1")
    p.wait_for_function('!pose().target && !pose().turning')
    assert abs(p.evaluate('pose().x') - 1326) < 3
    assert p.evaluate("""()=>{const s=readSave();
      return platnyHernyStav(s,7) && s.priebeh.mince===99000 && s.priebeh.ozdoby.kostym;
    }""")
    m = p.evaluate("()=>{const m=game.metrics();return [m.peakBitmapRamMiB,m.avgFps,m.fpsSamples]}")
    assert m[0] < 95.0 and m[1] >= 30 and m[2] == 60, m
    return m


def test(browser, url, engine):
    errors = []
    p = scene(browser, url, errors, v02['profile'](0, 0, 0, 0, 0, 1), (390, 844))
    gate(p, engine, 'dom-l1')
    p.close()
    for night, size in [(False, (844, 390)), (True, (390, 844))]:
        save = v02['common']['make_save']('full71', ['zima'] if night else [], night)
        if not night:
            save['priebeh']['ozdoby'] = {}
        save['priebeh']['ozdoby']['kostym'] = False
        p = scene(browser, url, errors, save, size, night)
        before = p.evaluate('readSave()')
        capture(p, engine, 'noc' if night else 'den')
        if not night:
            for x in (1465, 1255):
                p.evaluate("game.walkTo(1360,898)")
                tap(p, x, 826)
                assert p.evaluate("x=>!pose().wave && Math.abs(pose().x-x)<5", x), p.evaluate('pose()')
        tap(p, 1360, 826)
        assert p.evaluate("""()=>{const w=pose(),f=MESTO_DATA.fountain;
          return !w.target && Math.abs(w.x-f.cx)<6 && Math.abs(w.y-f.cy)>f.basinRy &&
                 Math.abs(w.y-f.cy)<f.outerRy}"""), p.evaluate("pose()")
        if night:
            # The eastern circle is outside the initial portrait viewport.
            p.evaluate("()=>{game.panBy(2085-game.geometry().x,0);game.paint()}")
            tap(p, 2085, 956)
            # The shop fountain is approached on the paved ring by the stadium.
            assert p.evaluate("""()=>{
              const {x,y}=pose(),b=town.facades.get('ozdoba/fontana');
              return game.pick(2085,956)==='ozdoba/fontana' && Math.hypot(x-2052,y-956)<4 &&
                !town.wallHit(b,x,y) && MestoKresba.visibleStop(town,x,y);
            }"""), p.evaluate('pose()')
            p.evaluate("game.reset()")
        gate(p, engine, 'dom-l5-noc' if night else 'dom-l5-den')
        roofs(p)
        checked = routes(p)
        assert p.evaluate("readSave()") == before
        m = motion(p, engine)
        print(engine, browser.version, size, 'buildings, samples', checked, 'peak MiB, FPS, frames', m, flush=True)
        p.close()
    assert not errors, errors
    print('PASS', engine, 'V04 gate, fountain, roads, roofs, wave, resume, suit, return, v7, JS/HTTP=0')


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(v02['common']['QuietHandler'], directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            for engine in os.getenv('BROWSERS', 'chromium').split(','):
                kind = getattr(pw, engine)
                options = dict(executable_path=os.getenv('WEBKIT_PATH') or kind.executable_path) if engine == 'webkit' else dict(
                    executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox', '--disable-dev-shm-usage'])
                browser = kind.launch(**options)
                try:
                    test(browser, 'http://127.0.0.1:%s/hra/index.html' % server.server_port, engine)
                finally:
                    browser.close()
    finally:
        server.shutdown()
