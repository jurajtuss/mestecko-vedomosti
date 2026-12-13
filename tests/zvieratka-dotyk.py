"""Run from repository root with chromium or webkit as the argument. Isolated v7 fixtures."""
import importlib.util,sys,json
from playwright.sync_api import sync_playwright
spec=importlib.util.spec_from_file_location('race', 'tests/okruh-dotyk.py')
race=importlib.util.module_from_spec(spec);spec.loader.exec_module(race)
import functools,threading,http.server
http.server.ThreadingHTTPServer.request_queue_size=100
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(race.Handler,directory=str(race.ROOT)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
race.BASE='http://127.0.0.1:%s/'%srv.server_port


mode=sys.argv[1] if len(sys.argv)>1 else 'chromium'
cases=[(2,'zahrada',5),(3,'predsien',3),(2,'detska',1)]
def enter(b,level,room,index,w=390,h=844,lang='sk',night=False,owned=True):
 errs=[];c=race.ctx(b,w,h);p=race.page(c,errs);p.set_default_timeout(25000)
 p.route("https://**/*",lambda route:route.fulfill(body="",content_type="application/javascript"))
 race.profile(p,level=3,lang=lang,night=night)
 catalog=(race.ROOT/'hra/data/veci-l1.js').read_text()
 p.evaluate('''([level,owned])=>{let s=K5Save.raw();let items=(()=>{'''+catalog+'''\nreturn katalogVeciL1.map(o=>o.id)})();s.priebeh.dom06={level,activated:owned,firstPet:owned,pets:owned?["psik","skrecok","macka","papagaj","rybicky"]:[]};s.priebeh.veci=items;localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));}''',[level,owned])
 p.add_init_script('''let seed=12345;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);window.rdy=false;const di=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...args){if(this.canvas.id==='dom-platno'&&args[0].src?.includes('/'+%s+'/'))window.rdy=true;return di.apply(this,args)};'''%json.dumps(room))
 p.goto(race.BASE+'hra/index.html',wait_until='domcontentloaded')
 p.wait_for_selector('[data-game=TR]',timeout=25000,state='attached')
 p.wait_for_selector('[data-akcia=moj-dom]',state='attached')
 p.evaluate('''()=>{const make=HousePets.create;HousePets.create=(plan,img)=>window.testPet=make(plan,img,12345);let tm=5000,nums=0,tasks=new Map;window.requestAnimationFrame=f=>{tasks.set(++nums,f);return nums};window.cancelAnimationFrame=i=>tasks.delete(i);performance.now=()=>tm;window.step=ms=>{tm+=ms;let jobs=[...tasks.values()];tasks.clear();jobs.forEach(f=>f(tm))};document.querySelector('[data-akcia=moj-dom]').click()}''')
 p.wait_for_function('document.querySelectorAll("#izba-volba button").length>=6',polling=30)
 p.evaluate("index=>document.querySelectorAll('#izba-volba button')[index].click()",index)
 p.wait_for_function("window.testPet" if owned else "window.rdy",polling=25)
 p.wait_for_timeout(100)
 print(room,p.inner_text('#dom-level'),p.evaluate("MestoCas.here().night"),errs[:3],flush=True)
 return c,p,errs
def click(p,x,y):
 pt=p.evaluate("""([x,y])=>{let c=document.querySelector('#dom-platno'),b=c.getBoundingClientRect();return [b.x+x*b.width/c.width,b.y+y*b.height/c.height]}""",[x,y])
 p.touchscreen.tap(*pt);return p.inner_text('#izba-veci')
def test(b,case):
 level,room,index=case
 c,p,errs=enter(b,*case)
 x,y,old,house,label={'zahrada':(500,758,(504,760),(375,654),'Psík'),
    'predsien':(1258,880,(1258,880),(1208,920),'Psík'),
    'detska':(780,839,(780,839),(851,801),'Škrečok')}[room]
 def position():return p.evaluate('[testPet.x,testPet.y,testPet.cell,testPet.angle]')
 for w,h in [(390,844),(844,390),(768,1024),(1024,768)]:
  p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(175)
  assert click(p,x,y)==label,(room,w,position(),p.inner_text('#izba-veci'))
  assert click(p,*house)=='',(room,w)
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
 p.set_viewport_size(dict(width=390,height=844));p.wait_for_timeout(150)
 p.evaluate("()=>{for(let i=0;i<116;i++)step(1000/30)}")
 u,v,cell,angle=position()
 assert abs(u-x)>50,(room,position())
 if room=='detska':assert angle>0
 assert click(p,*old)=='',(room,'stale target')
 assert click(p,u,v-(11 if room=='detska' else 47))==label,(room,position())
 p.evaluate("""()=>{document.querySelector('#dom-detail').click();document.querySelector('#dom-zoznam').click();
 Array.from(document.querySelectorAll('#dom-dialog button')).at(-1).click()}""")
 p.wait_for_timeout(200)
 assert click(p,u,v-(11 if room=='detska' else 47))==label
 # A deliberate pan ending with a click event must not select the pet.
 dragged=p.evaluate('''() => {
   const c=document.querySelector('#dom-platno'),b=c.getBoundingClientRect();
   const x=b.left+testPet.x*b.width/c.width, y=b.top+(testPet.y-(testPet.angle?11:47))*b.height/c.height;
   document.querySelector('#izba-veci').textContent='';
   for(const [kind,delta] of [['pointerdown',16],['pointermove',0],['pointerup',0],['click',0]]){
     c.dispatchEvent(new PointerEvent(kind,{clientX:x+delta,clientY:y,isPrimary:true,pointerType:'touch',detail:1}));
   }
   return document.querySelector('#izba-veci').textContent;
 }''')
 assert dragged==''
 before=position()
 p.evaluate("""()=>{document.dispatchEvent(new Event('visibilitychange'));step(60000)}""")
 assert abs(before[0]-position()[0])<6
 p.emulate_media(reduced_motion="reduce")
 p.wait_for_function("testPet.cell===0 && testPet.x==="+str({'zahrada':507,'predsien':1266,'detska':780}[room]),polling=50)
 assert click(p,x,y)==label
 p.emulate_media(reduced_motion="no-preference");p.wait_for_timeout(100)
 p.evaluate("()=>{for(let i=0;i<120;i++)step(1000/30)}")
 assert abs(position()[0]-x)>45
 p.evaluate("""()=>{window.snap=[testPet,testPet.x,testPet.cell];const original=MestoCas.here;
    MestoCas.here=()=>({...original(),night:window.testLight})}""")
 for light in [.5,1,0]:
  p.evaluate("n=>{window.testLight=n;document.dispatchEvent(new CustomEvent('mesto:cas',{detail:MestoCas.here()}))}",light)
  p.wait_for_timeout(300)
  assert p.evaluate("testPet===snap[0] && testPet.x===snap[1] && testPet.cell===snap[2]")
 assert not errs,errs
 print('PASS',mode,room,'4 viewports, tap, home, old position, focus, resume, reduce, drag, light',flush=True)
 c.close()
with sync_playwright() as pw:
 b=pw.webkit.launch() if mode=='webkit' else race.boot(pw)
 try:
  for case in cases:test(b,case)
  c,p,errs=enter(b,*cases[0],owned=False)
  assert not p.evaluate('!!window.testPet') and not click(p,500,758)
  assert not p.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('/dom/animacia/'))")
  assert not errs,errs
  print('PASS',mode,'inactive profile, room opens without an atlas',flush=True)
  c.close()
 finally:b.close();srv.shutdown()
