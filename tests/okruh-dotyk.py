"""Touch flow with the real WebGL scene, temporary v7 profiles and a controlled animation clock.
Use CHROMIUM_PATH for an installed browser. Set RACE_SHOTS to a scratch directory to keep screenshots.
"""
from pathlib import Path
import functools
import http.server
import os
import threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def boot(p):
 return p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
def ctx(b,w=844,h=390,reduce=False):
 return b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True,timezone_id="America/New_York",reduced_motion="reduce" if reduce else "no-preference")
def page(c,errors):
 p=c.new_page()
 p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('response',lambda r:errors.append((r.status,r.url)) if r.status>=400 else None)
 return p
def profile(p,level=1,stage=0,lang='sk',grade=7,night=False,car='roadster'):
 p.goto(BASE+'preteky/index.html')
 p.clock.set_fixed_time('2026-12-12T'+('22' if night else '11')+':00:00Z')
 return p.evaluate('''([level,stage,lang,grade,car])=>{
 let s=novyHernyStav();Object.assign(s.nastavenia,{zvolenyJazyk:true,jazykRozhrania:lang,jazyk:lang==='sk'?'sk':'en',rocnik:grade,vek:grade+5});
 let city=MestoStavba.city(s.priebeh);Object.assign(city.steps,{draha:10,auto:10,stadion:5,tovarne:12,domy:30});city.levels.TR=level;
 s.priebeh={mince:556,vystavba:city,rodic:{miesto:{name:'Bratislava',lat:48.15,lon:17.1,zone:'Europe/Bratislava'}},garazUpravyL1:{stupen:stage},garazUpravyAuta:{[car]:{stupen:stage}}};
 if(car!=='roadster')s.priebeh.garazAutaV1={rev:1,owned:{roadster:{paid:0,lot:0},[car]:{paid:MestoGarazObchodAuta.prices[car],lot:1}}};
 localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));localStorage.setItem(K5Save.PICK,JSON.stringify({id:car,lot:car==='roadster'?0:1}));
 return K5Save.access()
 }''',[level,stage,lang,grade,car])
def state(p):return p.evaluate('K5Save.get(K5Save.RACE)')
def wait(p,phase):
 p.wait_for_function('document.body.dataset.k5State==="'+phase+'"',polling=20,timeout=10000)
def step(p,ms=0):return p.evaluate("ms=>advance(ms)",ms)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
def real(b,level,w,h,car,stage,lang,iso,reduce=False):
 errors=[];c=ctx(b,w,h,reduce);p=page(c,errors)
 p.route("https://**/*",lambda route:route.fulfill(body="",content_type="application/javascript"))
 p.route("**/preteky/k5.js*",lambda route:route.fulfill(content_type="text/javascript",body=(ROOT/'preteky/k5.js').read_text(encoding='utf-8').replace('gfx=next;','window.app3d=next;gfx=next;')))
 data=profile(p,level=level,stage=stage,car=car,lang=lang)
 assert data['ok']
 p.clock.set_fixed_time('2026-12-12T'+iso+'Z')
 p.evaluate('''id=>{const s=K5Save.raw();s.priebeh.garazLakL1={[id]:{id:Object.keys(MestoGarazLak.cars[id].palette)[1],rev:1}};localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));}''',car)
 p.goto(BASE+'hra/index.html');p.wait_for_selector('[data-game=TR]',timeout=25000)
 phase=p.evaluate('MestoCas.here().phase')
 p.locator('[data-game=TR]').tap();p.wait_for_url('**/preteky/index.html')
 p.wait_for_function('document.body.dataset.k5Ready==="true"',timeout=30000)
 detail=p.evaluate('''()=>{let {models,scale,wheels,phase}=app3d.inspect();return {own:models[0],scale,wheels,phase}}''')
 print('START',w,h,level,lang,phase,detail)
 assert detail['scale']==.8 and detail['phase']==phase and detail['wheels']==[4]*4
 assert detail['own']['car']==car and detail['own']['stage']==stage
 def shot(name):
  if target:=os.getenv('RACE_SHOTS'):
   Path(target).mkdir(exist_ok=True,parents=True)
   p.screenshot(path=str(Path(target)/f'{level}-{lang}-{name}.jpg'),type='jpeg',quality=84,timeout=30000)
 shot('ready')
 p.evaluate("""() => {let tasks=new Map(),seq=0,t=0;window.requestAnimationFrame=f=>{tasks.set(++seq,f);return seq};window.cancelAnimationFrame=i=>tasks.delete(i);window.advance=ms=>{t+=ms;let jobs=[...tasks.values()];tasks.clear();jobs.forEach(f=>f(t));return jobs.length};}""")
 def tap(sel):
  pt=p.evaluate("""sel=>{let b=document.querySelector(sel);b.scrollIntoView({block:'nearest'});let a=b.getBoundingClientRect();return [a.left+a.width/2,a.top+a.height/2,!!b.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2))]}""",sel)
  assert pt[2],(pt,sel);p.touchscreen.tap(*pt[:2])
 tap('#start');wait(p,'question')
 expected=state(p)
 assert expected['paint']==detail['own']['paint']
 for i in range(10):
  wait(p,'question');r=state(p);assert r['index']==i and r['field']==expected['field']; item=r['questionSnapshot']['items'][i]
  if i==0:shot('question')
  ans=(item['correctIndex']+int(i==1))%4
  tap('#responses button:nth-child(%d)'%(ans+1));wait(p,'feedback')
  if i==1:
   assert p.inner_text('#why')==item['why'];shot('why')
  tap('#nitro-save' if i==0 else '#nitro-now');wait(p,'drive')
  step(p,0)
  if i in (0,1,5,9):
   duration=p.evaluate('K5Motion.create(["roadster","k01","k02","k04"]).duration(%s)'%i)
   step(p,(650 if reduce else duration)*(.62 if i==9 else .4));shot('ride'+str(i))
  step(p,8000);wait(p,'finish' if i==9 else 'between')
  if i<9:tap('#next')
 assert state(p)['award']==100*level
 assert state(p)['paint']==detail['own']['paint']
 step(p,0);step(p,1800);shot('cup')
 tap('#race-exit');p.wait_for_selector('[data-game=TR]',timeout=30000);shot('return')
 print('PASS touch and return',level,lang,p.evaluate('JSON.parse(localStorage.getItem("mestecko-vedomosti-stav")).priebeh.mince'),flush=True)
 assert not errors,errors
 c.close()
if __name__=='__main__':
 http.server.ThreadingHTTPServer.request_queue_size=100
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT))) as srv:
  threading.Thread(target=srv.serve_forever,daemon=True).start()
  BASE='http://127.0.0.1:%s/'%srv.server_port
  with sync_playwright() as pw:
   b=boot(pw)
   for info in [(2,768,1024,'k01',1,'en','06:30:00',True),(3,1024,768,'k02',2,'de','15:00:00',False),(4,844,390,'k04',4,'ru','11:30:00',False),(5,390,844,'k05',5,'sk','22:20:00',False),(1,844,390,'roadster',0,'sk','11:30:00',True)]:
    real(b,*info)
   b.close()
  srv.shutdown()
