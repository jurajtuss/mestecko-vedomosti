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
def enter(b,level,room,index,w=390,h=844,lang='sk',night=False,owned=True,full=True):
 errs=[];c=race.ctx(b,w,h);p=race.page(c,errs);p.set_default_timeout(25000)
 p.route("https://**/*",lambda route:route.fulfill(body="",content_type="application/javascript"))
 race.profile(p,level=3,lang=lang,night=night)
 catalog=(race.ROOT/'hra/data/veci-l1.js').read_text()
 p.evaluate('''([level,owned,full])=>{let s=K5Save.raw();let items=(()=>{'''+catalog+'''\nreturn katalogVeciL1.map(o=>o.id)})();s.priebeh.dom06={level,activated:owned,firstPet:owned,pets:owned?["psik","skrecok","macka","papagaj","rybicky"]:[]};s.priebeh.veci=full?items:[];localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));}''',[level,owned,full])
 p.add_init_script('''let seed=12345;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);window.rdy=false;const di=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(...args){if(this.canvas.id==='dom-platno'&&args[0].src?.includes('/'+%s+'/'))window.rdy=true;return di.apply(this,args)};'''%json.dumps(room))
 p.goto(race.BASE+'hra/index.html',wait_until='domcontentloaded')
 p.wait_for_selector('[data-game=TR]',timeout=25000,state='attached')
 p.wait_for_selector('[data-akcia=moj-dom]',state='attached')
 p.evaluate('''()=>{const make=HousePets.create;HousePets.create=(plan,img)=>{
   const a=make(plan,img,12345), draw=a.draw;
   a.path=plan.path;
   a.draw=(ctx,light,night,room,...rest)=>{
     draw(ctx,light,night,room,...rest);
     window.testRoom=room;window.testPet=a;window.lighting=night;
   };
   return a;
 };let tm=5000,nums=0,tasks=new Map;window.requestAnimationFrame=f=>{tasks.set(++nums,f);return nums};window.cancelAnimationFrame=i=>tasks.delete(i);performance.now=()=>tm;window.step=ms=>{tm+=ms;let jobs=[...tasks.values()];tasks.clear();jobs.forEach(f=>f(tm))};document.querySelector('[data-akcia=moj-dom]').click()}''')
 p.wait_for_function('document.querySelectorAll("#izba-volba button").length>=6',polling=30)
 p.evaluate("index=>document.querySelectorAll('#izba-volba button')[index].click()",index)
 p.wait_for_function("window.testRoom?.id==="+json.dumps(room) if owned else "window.rdy",polling=25)
 p.wait_for_timeout(100)
 assert p.inner_text("#dom-level").endswith("· "+("44" if full else "0")+"/44")
 print(room,p.inner_text('#dom-level'),p.evaluate("MestoCas.here().night"),errs[:3],flush=True)
 return c,p,errs
def click(p,x,y):
 pt=p.evaluate("""([x,y])=>{let c=document.querySelector('#dom-platno'),b=c.getBoundingClientRect();return [b.x+x*b.width/c.width,b.y+y*b.height/c.height]}""",[x,y])
 p.touchscreen.tap(*pt);return p.inner_text('#izba-veci')
