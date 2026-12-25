"""V04. Buy, disable and re-enable decorations on the actual 2K map.
BROWSERS=chromium,webkit python tests/postavicka-ozdoby.py
"""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import runpy
import threading
from playwright.sync_api import sync_playwright

base = runpy.run_path(str(Path(__file__).with_name('postavicka-mapa.py')))
tap = base['tap']


def shop(p, on):
    p.locator('#otvor-obchod').tap()
    p.locator('[data-key=zahon]').tap()
    p.wait_for_function("""on=>readSave().priebeh.ozdoby.zahon===on &&
      game.metrics().usedWebPs.includes('shop/zahon.webp')===on &&
      !document.querySelector('#ostrov canvas[aria-busy=true]')""", arg=on)
    p.locator('#extra-close').tap()
    p.wait_for_function("!document.querySelector('dialog[open]')")
    assert p.evaluate("""()=>{
      game.paint();
      return town.streets!==window.oldGrid && platnyHernyStav(readSave(),7) && readSave().priebeh.mince===98500;
    }""")
    p.evaluate("window.oldGrid=town.streets")


def inspect_map(p, full):
    # Keep the entire hit masks of the low decorations clear of the street.
    return p.evaluate("""full=>{
      const items=town.drawnItems.filter(o=>o.isShop);
      const low=items.filter(o=>['zahon','lavicka','fontana'].includes(o.id));
      if(items.length!==(full?9:6) || low.length!==3)throw Error('Missing shop items');
      const step=MESTO_DATA.w/906;
      for(let i=0;i<town.streets.length;i++) if(town.streets[i]){
        const x=(i%906+.5)*step,y=(Math.floor(i/906)+.5)*step;
        if(low.some(item=>town.wallHit(item,x,y)))throw Error('Path crosses a decoration at '+[x,y]);
      }
      let samples=0;
      for(const item of items){
        game.walkTo(...item.anchor,item.pickId);
        const end=pose(), walker=MestoChodza.create();
        if(Math.hypot(end.x-item.anchor[0],end.y-item.anchor[1])>95*MESTO_DATA.w/1672 ||
          town.wallHit(item,end.x,end.y) || !MestoKresba.visibleStop(town,end.x,end.y))
          throw Error('Bad stop '+item.id);
        walker.setStreets(town.streets);
        if(!walker.go(end.x,end.y,2))throw Error('No path to '+item.id);
        const plaza=item.id!=='fontana' && item.w<200 && item.h<110;
        for(let i=0;walker.pose().target;i++){
          if(i>(plaza?1200:8000))throw Error('Excessive detour to '+item.id);
          walker.advance(.025);
          const {x,y}=walker.pose();
          for(const obj of items){
            if(town.wallHit(obj,x,y))throw Error('Route to '+item.id+' crosses '+obj.id);
          }
          samples++;
        }
      }
      return [items.length,samples];
    }""", full)


def roundabout(p):
    # Cross the circle in both directions on four axes. Check the actual gait
    # between corners too, as a clear destination alone cannot prove a detour.
    return p.evaluate("""()=>{
        const item=town.facades.get('ozdoba/fontana');
        const {cx,cy}=town.revealedPlazas.find(pl=>pl.id==='std_entry_pad');
        const step=MESTO_DATA.w/906;
        const open=(x,y)=>town.streets[Math.floor(y/step)*906+Math.floor(x/step)];
        if(game.pick(cx,cy)!==item.pickId || open(cx,cy))throw Error('Missing solid fountain');
        let samples=0;
        for(let i=0;i<8;i++){
            const angle=i*Math.PI/4, dx=34*Math.cos(angle), dy=22*Math.sin(angle);
            const walker=MestoChodza.create();
            walker.setStreets(town.streets);
            if(!walker.go(cx-dx,cy-dy,2))throw Error('Disconnected approach '+i);
            walker.settle();
            if(!walker.go(cx+dx,cy+dy,2))throw Error('Blocked exit '+i);
            for(let n=0;walker.pose().target;n++){
                if(n>600)throw Error('Excessive detour '+i);
                walker.advance(.025);
                const {x,y}=walker.pose();
                if(!open(x,y) || town.wallHit(item,x,y) ||
                   ((x-cx)/24)**2+((y-cy)/14)**2<1 || Math.hypot(x-cx,y-cy)>43)
                    throw Error('Invalid crossing '+[i,x,y]);
                samples++;
            }
        }
        return samples;
    }""")


def fountain(browser, url, engine):
    errors = []
    save = base['v02']['profile'](0, 0, 0, 0, 0, 1)
    p = base['scene'](browser, url, errors, save, (768, 1024))
    p.evaluate("""()=>{
        const draw=MestoKresba.draw;
        window.beforeFountain=town.streets.slice();
        MestoKresba.draw=function(...args){window.town=args[1];return draw.apply(this,args)};
        game.changeZoom(5);
        const g=game.geometry();game.panBy(2085-g.x,956-g.y);game.paint();
    }""")

    def toggle(on):
        p.locator('#otvor-obchod').tap()
        p.locator('[data-key=fontana]').tap()
        p.wait_for_function("""on=>readSave().priebeh.ozdoby.fontana===on &&
          game.metrics().usedWebPs.includes('shop/fontana.webp')===on &&
          !document.querySelector('#ostrov canvas[aria-busy=true]')""", arg=on)
        p.locator('#extra-close').tap()
        p.wait_for_function("!document.querySelector('dialog[open]')")
        assert p.evaluate("""on=>{
          const save=readSave();
          game.paint();
          const w=pose(),step=MESTO_DATA.w/906;
          return platnyHernyStav(save,7) && save.priebeh.mince===97800 &&
            !!town.streets[Math.floor(w.y/step)*906+Math.floor(w.x/step)] &&
            town.streets.every((v,i)=>Boolean(v)===Boolean(beforeFountain[i]) ||
              (on && !v && Math.hypot((i%906+.5)*step-2085,(Math.floor(i/906)+.5)*step-956)<30)) &&
            game.pick(1360,826)==='fontana' && game.pick(1477,767)!=='ozdoba/fontana' &&
            game.pick(1620,1139)!=='ozdoba/fontana' && (game.pick(2085,956)==='ozdoba/fontana')===on;
        }""", on), (engine,on)

    # Purchase under the character. It must move to free paving immediately.
    tap(p,2085,956)
    assert p.evaluate("Math.hypot(pose().x-2085,pose().y-956)<3")
    toggle(True)
    assert p.evaluate("Math.hypot(pose().x-2085,pose().y-956)<40")
    count = roundabout(p)
    tap(p,2119,956)
    tap(p,2085,956)
    assert p.evaluate("""()=>Math.hypot(pose().x-2052,pose().y-956)<4 &&
        document.querySelector('#ostrov-popis').textContent.includes('Malá fontána')"""), p.evaluate('pose()')
    toggle(False)
    tap(p,2085,956)
    assert p.evaluate("Math.hypot(pose().x-2085,pose().y-956)<3")
    # Start a direct crossing, switch the fountain on and keep the original destination.
    tap(p,2051,956)
    p.emulate_media(reduced_motion='no-preference')
    p.wait_for_function("!matchMedia('(prefers-reduced-motion: reduce)').matches && game.metrics().fpsSamples>=2")
    tap(p,2119,956)
    p.wait_for_function('pose().walking')
    target, route = p.evaluate('[pose().target,game.metrics().walkerPath]')
    assert len(route)==2 and abs(target[0]-2119)<3, (target,route)
    toggle(True)
    assert p.evaluate('pose().target') == target and p.evaluate('game.metrics().walkerPath') != route
    p.evaluate("""()=>{
      window.crossing={frames:0,around:false,inside:false};
      function tick(){
        const {x,y,target}=pose();
        if(town.wallHit(town.facades.get('ozdoba/fontana'),x,y) ||
          ((x-2085)/24)**2+((y-956)/14)**2<1)crossing.inside=true;
        if(Math.abs(x-2085)<5 && Math.abs(y-956)>14)crossing.around=true;
        crossing.frames++;
        if(target)requestAnimationFrame(tick);
      }
      tick();
    }""")
    p.wait_for_function('!pose().target',timeout=20000)
    assert p.evaluate("""t=>crossing.around && !crossing.inside &&
        Math.hypot(pose().x-t[0],pose().y-t[1])<.01""",target), p.evaluate('crossing')
    frames = p.evaluate('crossing.frames')
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function("""()=>window.aktivnyOstrov?.pick(2085,956)==='ozdoba/fontana'""")
    assert p.evaluate("""()=>{const s=K5Save.raw();return platnyHernyStav(s,7) &&
      s.priebeh.mince===97800 && s.priebeh.ozdoby.fontana}""")
    assert not errors, errors
    print('PASS',engine,'stadium circle, 8 crossings',count,'samples, mid-walk',frames,
          'frames, purchase, off/on, reload, v7',flush=True)
    p.context.close()


def test(browser, url, engine, night):
    errors = []
    size = (390, 844) if night else (844, 390)
    save = base['v02']['common']['make_save']('full71', ['zima'], True) if night else base['v02']['profile'](0, 0, 0, 0, 0, 1)
    items = save['priebeh']['ozdoby']
    items.update(dict(lavicka=True, socha=True, lampa=True, fontana=True, ovocny_strom=True))
    items.pop('zahon', None)
    p = base['scene'](browser, url, errors, save, size, night)
    p.evaluate("""()=>{
      const draw=MestoKresba.draw;
      MestoKresba.draw=function(...args){window.town=args[1];return draw.apply(this,args)};
      game.changeZoom(5);
      const g=game.geometry();game.panBy(1360-g.x,826-g.y);game.paint();
      window.oldGrid=town.streets;
      window.fromPlaza=()=>game.walkTo(1360,898);
      window.v04Free=()=>{
        const w=pose();
        return !town.drawnItems.some(o=>o.isShop && town.wallHit(o,w.x,w.y)) &&
          MestoKresba.visibleStop(town,w.x,w.y);
      };
    }""")
    # Purchase on the character's current tile. Recompose without reloading.
    tap(p, 1465, 833)
    assert p.evaluate("Math.hypot(pose().x-1465,pose().y-833)<4")
    shop(p, True)
    assert p.evaluate("v04Free() && Math.hypot(pose().x-1465,pose().y-833)<45")
    counts = inspect_map(p, night)
    if night:
        print('Winter circle, 8 crossings',roundabout(p),'samples',flush=True)
    for key, x, y in [('zahon',1465,833), ('lavicka',1250,856), ('ovocny_strom',1176,776),
                      ('socha',1230,755), ('lampa',1299,743), ('lampa',1420,744)]:
        p.evaluate("fromPlaza()")
        tap(p, x, y)
        assert p.evaluate("""([key,x,y])=>{
          const w=pose();
          return game.pick(x,y)==='ozdoba/'+key && !document.querySelector('#ostrov-popis').hidden &&
            w.wave===null && !w.target && Math.hypot(w.x-x,w.y-y)<85 && v04Free() &&
            (key!=='lampa' || (w.x-1360)*(x-1360)>0);
        }""", [key,x,y]), (key,p.evaluate('pose()'))
    shop(p, False)
    p.evaluate("fromPlaza()")
    tap(p, 1465, 833)
    assert p.evaluate("Math.hypot(pose().x-1465,pose().y-833)<4")
    # Restore the flower bed during an actual eastbound walk. Inspect the
    # rendered poses after the shop closes, not just the intended waypoints.
    p.evaluate("fromPlaza()")
    p.emulate_media(reduced_motion='no-preference')
    # WebKit can deliver the media change after the next touch. Wait for
    # the real animation loop to resume before starting the moving case.
    p.wait_for_function("!matchMedia('(prefers-reduced-motion: reduce)').matches && game.metrics().fpsSamples>=2")
    tap(p, 1543, 841)
    p.wait_for_function("pose().walking")
    target, route = p.evaluate("[pose().target,game.metrics().walkerPath]")
    shop(p, True)
    assert p.evaluate("pose().target") == target
    assert p.evaluate("game.metrics().walkerPath") != route
    p.evaluate("""()=>{
      window.track={frames:0,around:false,errors:[]};
      function tick(){
        const w=pose(),bed=town.facades.get('ozdoba/zahon');
        if(town.wallHit(bed,w.x,w.y))track.errors.push('inside');
        if(w.x>bed.x+bed.w && w.x<bed.x+bed.w+8 && w.y<bed.y+bed.h)track.around=true;
        if(MestoChodza.behindRoof(bed,w.y) &&
          [0,8,16,24,30].every(h=>town.wallHit(bed,w.x,w.y-h)))track.errors.push('hidden');
        track.frames++;
        if(w.target)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }""")
    p.wait_for_function("!pose().target && !pose().turning",timeout=30000)
    assert p.evaluate("""t=>track.frames>30 && track.around && !track.errors.length &&
      Math.hypot(pose().x-t[0],pose().y-t[1])<.01 && readSave().priebeh.mince===98500 &&
      platnyHernyStav(readSave(),7)""",target), p.evaluate('track')
    m = p.evaluate("()=>{const m=game.metrics();return [track.frames,m.peakBitmapRamMiB,m.avgFps]}")
    assert m[1]<95.0 and m[2]>=30, m
    assert not errors, errors
    print('PASS',engine,browser.version,size,'items, samples',counts,'frames, peak MiB, FPS',m,
          'purchase, taps, off/on, reroute, v7, JS/HTTP=0',flush=True)
    p.close()


if __name__ == '__main__':
    handler = functools.partial(base['v02']['common']['QuietHandler'], directory=str(base['ROOT']))
    server = ThreadingHTTPServer(('127.0.0.1',0),handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            for engine in os.getenv('BROWSERS','chromium').split(','):
                kind = getattr(pw, engine)
                opts = dict(executable_path=os.getenv('WEBKIT_PATH') or kind.executable_path) if engine=='webkit' else dict(
                    executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox','--disable-dev-shm-usage'])
                b = kind.launch(**opts)
                try:
                    fountain(b,'http://127.0.0.1:%s/hra/index.html'%server.server_port,engine)
                    for night in (False, True):
                        test(b,'http://127.0.0.1:%s/hra/index.html'%server.server_port,engine,night)
                finally:
                    b.close()
    finally:
        server.shutdown()
