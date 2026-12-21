"""2K vegetation and shop regression. Disposable local v7, no live data."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import runpy
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
fixtures = runpy.run_path(str(ROOT / 'tests/vlna2-v02.py'))


def calendar(p):
    p.evaluate("""()=>{
      const game=aktivnyOstrov;
      // The shop still uses the six fruit positions in the original atlas.
      // The native 75x83 tree is baked into the 2K map at a different scale.
      window.fruit=(shop=false)=>{
        const cv=shop ? document.querySelector('[data-key="ovocny_strom"]').closest('article').querySelector('canvas')
                      : game.snapshot();
        const {x,y,w,h}=MESTO_DATA.shop.ovocny_strom;
        const im=cv.getContext('2d').getImageData(...(shop?[0,0,cv.width,cv.height]:[x,y,w,h]));
        const points=shop ? [[140,64],[93,87],[77,90],[164,116],[39,122],[178,137]].map(([u,v])=>
                            [Math.floor(60+(u-114.5)*66/246),Math.floor(8+v*66/246)])
                          : [[34,16],[19,25],[48,24],[12,34],[33,33],[21,43],[53,37],[44,43]];
        return points.map(([u,v])=>{
          let warm=0;
          for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
            const k=4*((v+b)*im.width+u+a),d=im.data;
            if(d[k+3]>180 && d[k]>d[k+1]*1.35 && d[k]>d[k+2]*1.3 && d[k]>45)warm++;
          }
          return warm;
        });
      };
    }""")
    for date, south, winter in [
        ("2026-12-14T11:00:00Z", False, True),
        ("2026-12-14T22:00:00Z", False, True),
        ("2026-12-14T01:00:00Z", True, False),
        ("2027-06-15T02:00:00Z", True, True),
        ("2027-06-15T13:00:00Z", True, True),
        ("2027-06-15T13:00:00Z", False, False),
        ("2027-12-01T11:00:00Z", False, True),
    ]:
        p.clock.set_fixed_time(date)
        p.evaluate("""south=>{
          MestoCas.setPlace(south?{name:"Sydney",lat:-33.87,lon:151.21,zone:"Australia/Sydney"}:
                                  {name:"Bratislava",lat:48.15,lon:17.1,zone:"Europe/Bratislava"});
          document.dispatchEvent(new Event('mesto:cas'));
        }""", south)
        p.wait_for_function("!document.querySelector('#ostrov canvas[aria-busy]')")
        assert p.evaluate("""winter=>{
          const m=aktivnyOstrov.metrics(),sky=MestoCas.here();
          return (sky.season==='zima')===winter && m.phase===sky.phase &&
            m.season==='leto' && !document.querySelector('#ostrov').dataset.tema &&
            m.usedWebPs.includes('shop/ovocny_strom.webp') && !m.usedWebPs.includes('shop/ovocny_strom_zima.webp');
        }""", winter)
        p.tap('#otvor-obchod')
        p.wait_for_function("""()=>{
          const cv=document.querySelector('[data-key="ovocny_strom"]').closest('article').querySelector('canvas');
          return cv.getContext('2d').getImageData(60,30,1,1).data[3]>0;
        }""")
        pixels = p.evaluate('[fruit(),fruit(true)]')
        p.tap('#extra-close')
        counts = [sum(n > 2 for n in sample) for sample in pixels]
        print(date, "Sydney" if south else "Bratislava", "winter", winter, "map/shop", counts, flush=True)
        assert counts == ([0, 0] if winter else [8, 6]), pixels


def parks(p):
    # The 1K standalone trees and garden coordinates no longer exist. Exercise
    # the native park parcels in isolation and in the completed L5 streetscape.
    rows = p.evaluate("""async()=>{
      const o=aktivnyOstrov,rows=[],store=()=>localStorage.getItem('mestecko-vedomosti-stav'),before=store();
      const items={ovocny_strom:true,zahon:true};
      const read=(part)=>{
        const {x,y,w,h}=part;
        return o.snapshot().getContext('2d').getImageData(x,y,w,h).data;
      };
      for(const level of [1,2,3,4,5])for(const full of level===5?[false,true]:[false]){
        const levels=full?Object.fromEntries(MESTO_DATA.main.map(k=>[k,5])):{};
        const parks={P1:level,P2:level,P3:level};
        const parts=Object.keys(parks).map(id=>MESTO_DATA.parts[id+'/'+level+'/body']);
        for(const light of ['den','noc']){
          const opts={items,stages:{},staveniska:[]};
          await o.compose(levels,light,parks,null,{...opts,season:'leto',winter:false});
          if(!o.metrics().usedWebPs.includes('shop/ovocny_strom.webp'))throw Error('Missing summer tree');
          const summer=parts.map(read),summerFruit=fruit();
          const hits=()=>[[1173,766],[1468,838]].map(([x,y])=>o.pick(x,y));
          const warmHits=hits();
          await o.compose(levels,light,parks,null,{...opts,season:'zima',winter:true});
          const used=o.metrics().usedWebPs;
          if(!parts.every(it=>used.includes(it.file)))throw Error('Missing park L'+level);
          // Count foliage actually converted to cool winter pixels in each parcel.
          const changed=parts.map((it,i)=>{
            const a=summer[i],b=read(it);
            let n=0;
            for(let j=0;j<a.length;j+=4){
              if(a[j+1]>a[j+2]*1.15 && b[j+2]>a[j+2]+24 && b[j+2]>b[j]*.9)n++;
            }
            return n;
          });
          if(!used.includes('shop/ovocny_strom_zima.webp'))throw Error('Missing winter tree');
          rows.push({level,full,light,changed,summerFruit,winter:fruit(),warmHits,coldHits:hits()});
        }
      }
      if(before!==store())throw Error('Rendering modified v7');
      return rows;
    }""")
    for row in rows:
        assert min(row['changed']) > 50, row
        assert row['warmHits'] == row['coldHits'] == ['ozdoba/ovocny_strom', 'ozdoba/zahon'], row
        # A blue night overlay leaves fewer bright orange pixels in each fruit.
        threshold = 0 if row['light'] == 'noc' else 2
        assert sum(n > threshold for n in row['summerFruit']) >= 7 and max(row['winter']) <= threshold, row
    print('PASS 3 parks at L1–5, full L5, day/night, summer/winter, taps and v7', flush=True)


def motion(p):
    p.evaluate("""()=>{
      const draw=MestoKresba.draw;
      MestoKresba.draw=function(...args){
        window.reduced=args[3];
        return draw.apply(this,args);
      };
      window.pixels=()=>document.querySelector('#ostrov canvas').toDataURL();
    }""")
    for _ in range(3):
        p.emulate_media(reduced_motion="no-preference")
        p.wait_for_function("window.reduced===false", polling=50)
        p.evaluate("window.before=pixels()")
        p.wait_for_function("pixels()!==before", polling=100)
        p.emulate_media(reduced_motion="reduce")
        p.wait_for_function("window.reduced===true", polling=50)
        p.evaluate("window.before=pixels()")
        p.wait_for_timeout(200)
        assert p.evaluate("pixels()===before")


if __name__ == "__main__":
    ThreadingHTTPServer.request_queue_size = 100
    handler = functools.partial(fixtures['common']['QuietHandler'], directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            for engine in os.getenv("BROWSERS", "chromium,webkit").split(","):
                opts = dict(executable_path=os.getenv(engine.upper()+'_PATH'))
                if engine == 'chromium':
                    opts['args'] = ['--no-sandbox', '--disable-dev-shm-usage']
                b = getattr(pw, engine).launch(**opts)
                errors = []
                save = fixtures['profile'](3, 10, 5, 3, 5, 4)
                save['priebeh']['ozdoby'] = dict(ovocny_strom=True, zahon=True)
                url = f'http://127.0.0.1:{server.server_port}/hra/index.html'
                p = fixtures['scene'](b, url, errors, save, (390, 844))
                p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
                p.set_default_timeout(45000)
                calendar(p)
                motion(p)
                parks(p)
                assert p.evaluate("platnyHernyStav(readV7(),7)")
                assert not errors, errors
                print("PASS", engine, b.version)
                b.close()
    finally:
        server.shutdown()
        server.server_close()
