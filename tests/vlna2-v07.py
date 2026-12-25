"""V07. Real shop taps on disposable full71 v7 saves. Optional V07_SCREENSHOTS.
CHROMIUM_PATH=/path/to/chromium BROWSERS=chromium,webkit python3 tests/vlna2-v07.py
"""
import functools
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import runpy
import threading



ROOT = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))
READY = """window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  MestoKresba.dressed(readV7().priebeh.ozdoby)"""
PREVIEW = '[data-town-preview]'
COLOUR = '[data-key=town-open-colour]'
APPLY = '[data-town-color-submit]'
SUIT = '[data-key=kostym]'


def visit(browser, url, size, winter, errors):
    save = common['make_save']('full71', ['zima'] if winter else [], winter)
    save['priebeh'].update(garazUpravyL1=dict(stupen=0), garazUpravyAuta=dict(roadster=dict(stupen=0)))
    if winter:
        save['priebeh']['ozdoby'].update(ciapka=True, okuliare=True, tricko=True)
    p = browser.new_page(viewport=dict(width=size[0], height=size[1]), device_scale_factor=2,
                         is_mobile=True, has_touch=True, locale='sk-SK', timezone_id='Europe/Bratislava')
    p.set_default_timeout(15000)
    p.on('pageerror', lambda e: errors['js'].append(str(e)))
    p.on('console', lambda m: errors['js'].append(m.text) if m.type == 'error' else None)
    p.on('response', lambda r: errors['http'].append([r.status, r.url]) if r.status >= 400 else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time('2026-12-21T20:00:00Z' if winter else '2026-07-14T10:00:00Z')
    p.add_init_script("""if(window===top){
      const key='mestecko-vedomosti-stav';
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(""" + json.dumps(save) + """));
      window.readV7=()=>JSON.parse(localStorage.getItem(key));
      window.locksUsed=0;
      const lock=navigator.locks.request.bind(navigator.locks);
      navigator.locks.request=(name,opts,fn)=>{
        if(name===key && opts.mode==='exclusive')locksUsed++;
        return lock(name,opts,fn);
      };
      window.homePixels=async()=> {
        const {x,y,w,h}=MESTO_DATA.parts['06/5/body'];
        const pixels=aktivnyOstrov.snapshot().getContext('2d').getImageData(x,y,w,h);
        return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels.data))).join('.');
      };
    }""")
    p.goto(url, wait_until='domcontentloaded')
    p.wait_for_function(READY)
    assert p.evaluate("""night=>{
      const m=aktivnyOstrov.metrics();
      return platnyHernyStav(readV7(),7) && !readV7().nastavenia.zvuk &&
        m.activeParcels.length===71 && m.revealedRoads.length===39 &&
        m.season===(night?'zima':'leto') && m.phase===(night?'noc':'den') && m.festiveNight===night;
    }""", winter)
    return p


def check_save(p, coins, colour, suit):
    assert p.evaluate("""([coins,colour,suit])=>{
      const s=readV7(),v=s.priebeh;
      return platnyHernyStav(s,7) && !s.nastavenia.zvuk && [...document.querySelectorAll('audio')].every(a=>a.paused)
        && v.mince===coins && v.mesto.farba===colour && (v.ozdoby.kostym??null)===suit;
    }""", [coins, colour, suit]), p.evaluate('readV7().priebeh.mince')


def change(p, button):
    rev = p.evaluate('readV7().revizia')
    p.tap(button)
    p.wait_for_function('rev=>readV7().revizia>rev && ' + READY, arg=rev)


def shop(p):
    p.tap('#otvor-obchod')
    p.tap(COLOUR)
    p.wait_for_function("""()=>{
      const a=document.querySelector('[data-town-preview]');
      return a && a.getContext('2d').getImageData(0,0,a.width,a.height).data.some((v,i)=>i%4===3 && v);
    }""")


# Observe actual map paints. Pixel reads, screenshot capture and reduced motion
# belong to a separate pass so they cannot bias the real-time measurements.
START = """(manual=false)=>{
  const game=aktivnyOstrov,draw=MestoKresba.draw,shop=document.querySelector('#mesto-dialog');
  game.resetPeakRam();
  const frames=[],raf=[];
  let id,painted=false;
  // Several synchronous paints within a single refresh count as one frame.
  function tick(t){
    raf.push(t);
    if(painted)frames.push(t);
    painted=false;
    id=requestAnimationFrame(tick);
  }
  id=requestAnimationFrame(tick);
  MestoKresba.draw=function(...args){
    if(!shop.open && !manual)throw Error('Shop closed during sample');
    if(!shop.open)return draw.apply(this,args);
    painted=true;
    return draw.apply(this,args);
  };
  window.results=()=>{
    cancelAnimationFrame(id);
    MestoKresba.draw=draw;
    const m=game.metrics(), gaps=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
    const round=n=>Math.round(n*10)/10;
    const pct=q=>round(gaps[Math.ceil(q*gaps.length)-1]);
    return {frames:frames.length,fps:round(1000*gaps.length/(frames.at(-1)-frames[0])),
      p50:pct(.50),p95:pct(.95),p99:pct(.99),over33ms:gaps.filter(d=>d>1000/30).length,
      maxFrameGapMs:pct(1),maxRafGapMs:round(Math.max(...raf.slice(1).map((t,i)=>t-raf[i]))),
      peakMiB:m.peakBitmapRamMiB,peakStage:m.peakStage,compressedBytes:m.compressedSceneBytes};
  };
}"""


def measure(p):
    shop(p)
    p.wait_for_timeout(350)
    p.evaluate(START)
    p.wait_for_timeout(400)
    p.tap('[data-town-color="#99bddb"]')
    change(p, APPLY)
    check_save(p, 98950, '#99bddb', None)
    p.wait_for_timeout(450)
    p.tap('[data-shop-category=character]')
    change(p, SUIT)
    check_save(p, 94950, '#99bddb', True)
    p.wait_for_timeout(450)
    change(p, SUIT)
    check_save(p, 94950, '#99bddb', False)
    p.wait_for_timeout(450)
    change(p, SUIT)
    check_save(p, 94950, '#99bddb', True)
    p.wait_for_timeout(450)
    result = p.evaluate('results()')
    assert p.evaluate('locksUsed>=4 && document.querySelector("#mesto-dialog").open')
    return result


# Sample the actual source passed to the visible canvas, including paints that
# happen between two animation callbacks. House 20 is independent of 06.
WATCH = """()=>{
  const c=document.querySelector('#ostrov canvas').getContext('2d'), blit=c.drawImage;
  const roof=im=>im.getContext('2d').getImageData(1263,1001,4,4).data.join();
  const expected=roof(aktivnyOstrov.snapshot());
  const preview=document.querySelector('[data-town-preview]');
  const check={draws:0,missingRoof:0,missingWalker:0,previewFrames:0,blankPreview:0};
  c.drawImage=function(src,...args){
    if(src.width===2720 && src.height===1530){
      check.draws++;
      if(roof(src)!==expected)check.missingRoof++;
      if(!MestoKresba.bitmapMetrics().list.some(i=>i.name.startsWith('atlas:chodec-')))check.missingWalker++;
    }
    return blit.apply(this,arguments);
  };
  let id;
  function sample(){
    const a=document.querySelector('[data-town-preview]');
    if(document.querySelector('[data-town-editor-open=colour][aria-expanded=true]')){
      check.previewFrames++;
      if(a!==preview || a.hidden || !a.getContext('2d').getImageData(0,0,a.width,a.height).data.some((v,i)=>i%4===3&&v))
        check.blankPreview++;
    }
    id=requestAnimationFrame(sample);
  }
  sample();
  window.finishWatch=()=>{cancelAnimationFrame(id);c.drawImage=blit;return check};
}"""


def capture(p, tag):
    if os.getenv('V07_SCREENSHOTS'):
        folder = Path(os.environ['V07_SCREENSHOTS'])
        folder.mkdir(exist_ok=True, parents=True)
        p.screenshot(path=str(folder / (tag + '.png')), scale='device')


def verify(p, tag, original):
    p.tap('[data-shop-category=town]')
    p.locator(PREVIEW).wait_for()
    p.wait_for_timeout(200)
    p.evaluate(WATCH)
    p.tap('[data-town-color=original]')
    change(p, APPLY)
    check_save(p, 94950, None, True)
    assert p.evaluate('homePixels()') == original, 'Reset differs from the original house'
    for i in [3, 5, 1]:
        p.locator('[data-town-color]').nth(i).tap()
    change(p, APPLY)
    check_save(p, 94900, '#e0a196', True)
    painted = p.evaluate('homePixels()')
    assert painted != original
    p.wait_for_timeout(160)
    capture(p, tag + '_farba')
    p.tap('[data-shop-category=character]')
    change(p, SUIT)
    change(p, SUIT)
    check_save(p, 94900, '#e0a196', True)
    capture(p, tag + '_kostym')
    seen = p.evaluate('finishWatch()')
    assert seen['draws'] and seen['previewFrames'] and not any(seen[k] for k in
            ['missingRoof', 'missingWalker', 'blankPreview']), seen
    assert p.evaluate('homePixels()') == painted
    p.tap('#extra-close')
    capture(p, tag + '_mesto')
    p.emulate_media(reduced_motion='reduce')
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function(READY)
    check_save(p, 94900, '#e0a196', True)
    assert p.evaluate('homePixels()') == painted, 'Colour differs from a full render'
    shop(p)
    p.tap('[data-town-color=original]')
    change(p, APPLY)
    check_save(p, 94900, None, True)
    assert p.evaluate('homePixels()') == original
    p.tap('[data-shop-category=character]')
    change(p, SUIT)
    check_save(p, 94900, None, False)
    assert p.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    return seen


def interrupt(p):
    # Stall one real worker handoff. Switching back before it finishes must
    # leave the original outfit intact, without charging for the suit again.
    p.evaluate("""()=>{
      const WorkerClass=window.Worker;
      window.Worker=class extends WorkerClass{
        postMessage(){window.waitingForSuit=true;}
        terminate(){window.Worker=WorkerClass;window.cancelledSuit=true;super.terminate();}
      };
    }""")
    p.tap(SUIT)
    p.wait_for_function('window.waitingForSuit && readV7().priebeh.ozdoby.kostym')
    assert p.evaluate('MestoKresba.dressed({...readV7().priebeh.ozdoby,kostym:false})')
    change(p, SUIT)
    assert p.evaluate('window.cancelledSuit')
    check_save(p, 94900, None, False)
    p.tap('[data-shop-category=town]')
    p.locator(PREVIEW).wait_for()
    p.evaluate("""()=>{
      const picture=MestoOstrov.picture2k;
      MestoOstrov.picture2k=async (...args)=>{
        if(args[0]==='parcels/06_L2.webp'){
          MestoOstrov.picture2k=picture;
          await new Promise(resolve=>window.releaseOld=resolve);
        }
        return picture(...args);
      };
      window.bitmap=()=>document.querySelector('[data-town-preview]').toDataURL();
      window.saved=bitmap();
    }""")
    p.tap('[data-town-color="#dfb68a"]')
    p.wait_for_function('window.releaseOld && saved===bitmap()')
    p.tap('[data-town-color="#99bddb"]')
    p.wait_for_function('saved!==bitmap()')
    p.evaluate("window.latest=bitmap();releaseOld()")
    p.wait_for_timeout(200)
    assert p.evaluate('latest===bitmap()')
    change(p, APPLY)
    check_save(p, 94850, '#99bddb', False)


def recovery(p):
    # Isolated renderer faults, separate from the timed run. No storage writes,
    # missing HTTP resources or modified game assets are needed.
    result = p.evaluate("""async()=>{
      const game=aktivnyOstrov, oldDraw=MestoKresba.draw, oldFetch=window.fetch;
      const oldWorker=window.Worker, oldPicture=MestoOstrov.picture2k;
      const expected=await homePixels(), save=JSON.stringify(readV7());
      let model,draws=0,stopped=0,failed=0;
      MestoKresba.draw=function(...args){model=args[1];draws++;return oldDraw.apply(this,args)};
      game.resetPeakRam();
      try{
        game.paint();
        const {levels,light,parks,growth,options,nightFraction}=model;
        const outfit=options.items;
        window.fetch=(url,...args)=>{
          if(String(url).endsWith('06_L4.webp')){stopped++;throw Error('offline parcel');}
          return oldFetch(url,...args);
        };
        window.Worker=undefined;
        MestoOstrov.picture2k=(file,...args)=>{
          if(file==='chodec-moon.webp'){
            if(!MestoKresba.dressed(outfit))throw Error('Old outfit was released too soon');
            stopped++;throw Error('offline outfit');
          }
          return oldPicture(file,...args);
        };
        for(const [next,look] of [[{...levels,'06':4},options],
          [levels,{...options,items:{...outfit,kostym:true,zahon:false}}]]){
          try{await game.compose(next,light,parks,growth,look,nightFraction);}
          catch{failed++;}
          const before=draws;
          game.paint();
          if(draws<=before || !game.snapshot() || await homePixels()!==expected ||
             !model.options.items.zahon || !MestoKresba.dressed(outfit) ||
             document.querySelector('#ostrov canvas[aria-busy]') || JSON.stringify(readV7())!==save)
            throw Error('Incomplete restoration after interrupted render');
        }
        return {stopped,failed,peakMiB:game.metrics().peakBitmapRamMiB};
      }finally{
        MestoKresba.draw=oldDraw;window.fetch=oldFetch;
        window.Worker=oldWorker;MestoOstrov.picture2k=oldPicture;
      }
    }""")
    assert result['stopped'] == result['failed'] == 2 and result['peakMiB'] < 95.0, result
    print('Restored', result, flush=True)


def run():
    from playwright.sync_api import sync_playwright

    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(common['QuietHandler'], directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            for name in os.getenv('BROWSERS', 'chromium,webkit').split(','):
                opts = dict(executable_path=os.getenv(name.upper()+'_PATH'))
                if name == 'chromium':
                    opts['args'] = ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader']
                browser = getattr(pw, name).launch(**opts)
                for size, winter in [((390, 844), False), ((844, 390), True)]:
                    tag = f'{name}_{size[0]}'
                    errors = dict(js=[], http=[])
                    url = f'http://127.0.0.1:{server.server_port}/hra/index.html'
                    p = visit(browser, url, size, winter, errors)
                    original = p.evaluate('homePixels()')
                    stats = measure(p)
                    print(tag, browser.version, json.dumps(stats), flush=True)
                    seen = verify(p, tag, original)
                    if winter:
                        interrupt(p)
                        recovery(p)
                    print(tag, seen, errors, flush=True)
                    assert stats['peakMiB'] < 95.0 and stats['fps'] >= 30 and not any(errors.values()), (stats, errors)
                    p.close()
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    run()
