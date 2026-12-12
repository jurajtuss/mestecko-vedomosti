"""Integration with the v7 store, native browser locks, local calendar and garage.
Run with python tests/okruh-ulozenie.py (Playwright, CHROMIUM_PATH).
The renderer is omitted here. The drive, settle and answer commands are real.
"""
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os

class Static(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def check(browser,base):
    context=browser.new_context(timezone_id="America/New_York")
    context.route("**/preteky/k5.js*",lambda route:route.fulfill(body=""))
    p,q=[context.new_page() for _ in range(2)]
    url=base+"preteky/index.html"
    for tab in (p,q):
        tab.clock.set_fixed_time('2026-12-12T22:59:55Z')
        tab.goto(url)
    def create(level=5,stage=0):
        p.evaluate("""([level,stage])=>{
          const s=novyHernyStav(),city=MestoStavba.city(s.priebeh);
          Object.assign(s.nastavenia,{zvolenyJazyk:true,jazykRozhrania:"sk",rocnik:7,vek:12});
          Object.assign(city.steps,{draha:10,auto:10,domy:20});city.levels.TR=level;
          s.priebeh={mince:556,vystavba:city,rodic:{miesto:{name:'Bratislava',lat:48.15,lon:17.1,zone:'Europe/Bratislava'}},garazUpravyL1:{stupen:stage}};
          localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));localStorage.setItem(K5Save.PICK,JSON.stringify({id:'roadster',lot:0}));
        }""",[level,stage])
        r=p.evaluate("K5Race.request('new')")
        assert r['ok'],r
        return r["value"]
    def run(vector,legacy=False,delay=0,save_nine=False):
        return p.evaluate("""async ([vector,legacy,delay,saveNine])=>{
          const s=K5Save.raw();
          let r=K5Save.get(K5Save.RACE);
          if(legacy){
            delete s.priebeh.preteky3dV1.round.field;
            localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));r=K5Save.get(K5Save.RACE);
          }
          async function still(){
            if(!delay)return;
            await new Promise(f=>setTimeout(f,delay));
            if(JSON.stringify(r)!==JSON.stringify(K5Save.get(K5Save.RACE)))throw Error('moving during question');
          }
          const field=JSON.stringify(K5Race.totals(r).opponents);
          for(let i=0;i<10;i++){
            if(r.index!==i||r.phase!=='question')throw Error('order');
            const item=K5Race.qFor(r);
            await still();
            r=(await K5Race.request('answer',r,(item.correctIndex+Number(vector[i]==='0'))%4)).value;
            await still();
            const boost=K5Race.totals(r).current.charge&&!(saveNine&&i===8);
            r=(await K5Race.request('drive',r,boost)).value;
            if(field!==JSON.stringify(K5Race.totals(r).opponents))throw Error('changed field');
            if(i<9){
              r=(await K5Race.request('settle',r)).value;
              r=(await K5Race.request('next',r)).value;
            }
          }
          const t=K5Race.totals(r);
          if(t.total[0]!==t.legs.reduce((s,l)=>s+l.duration[0],0))throw Error('sum');
          return t.total;
        }""",[vector,legacy,delay,save_nine])
    def settle():
        return p.evaluate("K5Race.request('settle',K5Save.get(K5Save.RACE))")['value']
    def restore(s):
        p.evaluate("s=>localStorage.setItem(K5Save.PROFILE,JSON.stringify(s))",s)
    create()
    before=p.evaluate("K5Save.raw()")
    win=run("1111111111")
    restore(before)
    assert run("1111111111",delay=170)==win
    restore(before)
    lost=run("0000000000")
    assert lost[1:]==win[1:]
    assert settle()['award']==0 and p.evaluate("K5Race.request('new')")['ok']
    restore(before)
    assert run("1010111011",True)==[938,938,1030,1126]
    assert settle()['award']==0 and not p.evaluate('K5Save.cupStatus().locked')
    assert p.evaluate("K5Race.request('new')")['ok']
    for later,expected,prize in [(False,959,0),(True,936,500)]:
        create(5,1)
        assert run("1010111110",True,save_nine=later)[0]==expected
        assert settle()['award']==prize
    for level in range(1,6):
        create(level)
        run("1111111111")
        assert settle()['award']==level*100
        assert p.evaluate("K5Save.raw().priebeh.mince")==556+level*100
        assert p.evaluate("K5Race.request('new')")['reason']=='day-locked'
    print("PASS wait, frozen rivals, tie 93.8, retry, nitro 95.9/93.6, L1–L5")
    create()
    p.evaluate("""async ()=>{
      const r=K5Save.get(K5Save.RACE),f=(await K5Race.request('answer',r,K5Race.qFor(r).correctIndex)).value;
      let d=(await K5Race.request('drive',f,false)).value;
      d=(await K5Race.request('settle',d)).value;
      await K5Race.request('next',d);
    }""")
    snapshot=p.evaluate("K5Save.raw()")
    p.reload()
    assert p.evaluate("K5Save.raw()")==snapshot
    assert p.evaluate("K5Race.totals(K5Save.get(K5Save.RACE)).charge")
    p.close()
    p=context.new_page()
    p.clock.set_fixed_time('2026-12-12T22:59:55Z')
    p.goto(url)
    assert p.evaluate("K5Race.request('open')")["value"]==snapshot["priebeh"]["preteky3dV1"]["round"]
    print("PASS close, reload, resume question 2 with charge, history and v7 profile")
    create()
    run("1111111111")
    for tab in (p,q):
        tab.evaluate("window.ticket=K5Save.get(K5Save.RACE)")
        tab.clock.set_fixed_time('2026-12-12T23:00:05Z')
        assert tab.evaluate("K8Pohar.day(K5Save.raw())")=='2026-12-13'
    for tab in (p,q):
        tab.evaluate("()=>{window.requests=Promise.all([1,2].map(()=>K5Race.request('settle',ticket)))}")
    results=[x for tab in (p,q) for x in tab.evaluate("requests")]
    assert sum(bool(r.get("ok")) for r in results)==1
    p.reload()
    assert p.evaluate("K5Save.raw().priebeh.mince")==1056
    assert list(p.evaluate("K8Pohar.record(K5Save.raw()).wins"))==['2026-12-13']
    assert p.evaluate("K5Race.request('new')")["reason"]=='day-locked'
    p.clock.set_fixed_time('2026-12-13T23:00:05Z')
    assert p.evaluate("K5Race.request('new')")["ok"]
    print("PASS two tabs, four requests, midnight in Bratislava, one payout and next-day unlock")
    context.close()

if __name__=="__main__":
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(Path(__file__).resolve().parents[1]))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
            check(b,'http://127.0.0.1:%s/'%server.server_port)
            b.close()
        server.shutdown()
