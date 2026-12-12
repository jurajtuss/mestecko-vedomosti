"""Regression checks for the Garage. Temporary v7 profiles only. Set CHROMIUM_PATH as in okruh-dotyk.py."""
from pathlib import Path
import functools
import http.server
import importlib.util
import threading
from playwright.sync_api import sync_playwright

spec=importlib.util.spec_from_file_location('race', Path(__file__).with_name('okruh-dotyk.py'))
race=importlib.util.module_from_spec(spec)
spec.loader.exec_module(race)

def shop_and_questions(p):
    stats=p.evaluate("""async()=>{
      const {prepareUpgradeCatalogue}=await import('./js/garaz-kos.mjs?v=sk-korektura2-20261211');
      const U=MestoGarazUpravy,orig=K5Save.raw(),A=MestoGarazObchodAuta,L=MestoGarazLak;
      const check=(test,msg)=>{if(!test)throw Error(msg)};
      for(const id of A.ids.slice(1)){
        const s=structuredClone(orig);
        s.priebeh.mince=3000;
        delete s.priebeh.garazAutaV1;
        s.priebeh.vystavba.steps.auto=9;
        const quote=kind=>A.quote(s,{kind,id,rev:A.view(s).rev});
        check(!quote('buy').priebeh,'9/10');
        s.priebeh.vystavba.steps.auto=10;
        s.priebeh=quote('buy').priebeh;
        const lot=A.lot(s,id),color=Object.keys(L.cars[id].palette)[1];
        const change=L.quote(s,color,0,id,lot);
        check(change.priebeh.mince===2900-A.prices[id],id+' paint');
        s.priebeh=change.priebeh;
        check(!L.quote(s,color,0,id,lot).priebeh,id+' duplicate');
        s.priebeh.garazUpravyAuta={[id]:{stupen:3,seria:2}};
        s.priebeh=quote('sell').priebeh;
        check(s.priebeh.mince===2900-A.prices[id]/2,id+' sale');
        s.priebeh=quote('buy').priebeh;
        check(!A.canWork(s,id,lot)&&U.view(s,id).stupen===3&&U.view(s,id).seria===2&&L.view(s,id).id===color,id+' repurchase');
        const reset=L.quote(s,L.cars[id].defaultId,1,id,A.lot(s,id));
        check(reset.priebeh.mince===s.priebeh.mince,id+' reset');
      }
      let count=0,groups=0;
      for(const lang of ['sk','en','de','ru','zh-Hans','ja','hi'])for(let grade=1;grade<=9;grade++){
        const s=structuredClone(orig);
        Object.assign(s.nastavenia,{jazykRozhrania:lang,jazyk:lang==='sk'?'sk':'en',rocnik:grade,vek:grade+5});
        const bank=await prepareUpgradeCatalogue(s.nastavenia);
        let last=null;
        for(let j=0;j<18;j++){
          s.priebeh=U.open(s,'roadster',0,bank,s.revizia);
          const {q,token,subject,id}=U.view(s).pending;
          check(last!==subject&&q.sourceLang===lang&&q.catalogueExact&&q.why.trim(),lang+grade+' '+id);
          if(subject!=='matematika')check(bank.items.some(row=>row.grade===grade&&row.locale===lang&&row.subject===subject&&row.id===id&&q.prompt===row.prompt),id+' source');
          last=subject;
          let ans=q.kind==='chyba'?q.answers[0]:q.answers;
          if(j===2)ans=q.kind==='chyba'?q.tokens.map(t=>MestoTypyOtazok.strip(t)).find(t=>MestoOdpovede.grade(q,t)===0):q.options.filter(x=>!q.answers.includes(x)).slice(0,q.required);
          s.priebeh=U.submit(s,token,ans,'roadster',0);
          const st=U.view(s),good=j<2?j+1:j-2;
          if(j===2)check(st.feedback.why===q.why,id+' explanation');
          check(st.seria===good%3&&st.stupen===Math.floor(good/3)&&!U.submit(s,token,ans,'roadster',0)&&platnyHernyStav(s,7)&&s.priebeh.mince===orig.priebeh.mince,id+' v7 progression');
          count++;
        }
        check(!U.open(s,'roadster',0,bank,s.revizia),'S5');
        groups++;
      }
      return {groups,count};
    }""")
    assert stats=={'groups':63,'count':1134},stats
    print('PASS shop and questions',stats,flush=True)

def exercise(browser):
    errors=[]
    c=race.ctx(browser,390,844)
    p=race.page(c,errors)
    p.set_default_timeout(60000)
    p.route("https://**/*",lambda req:req.fulfill(body="",content_type="application/javascript"))
    assert race.profile(p,level=5,car='k03',night=True)['ok']
    p.evaluate("""()=>{
      const s=K5Save.raw();
      s.priebeh.vystavba.levels.GAR=5;
      s.priebeh.garazUpravyAuta.k03.stupen=4;
      s.priebeh.garazUpravyAuta.k05={stupen:4};
      s.priebeh.garazAutaV1.owned.k05={paid:MestoGarazObchodAuta.prices.k05,lot:2};
      s.priebeh.garazAutaV1.rev=2;
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }""")
    p.goto(race.BASE+'hra/index.html')
    p.wait_for_selector('[data-game=GAR]')
    shop_and_questions(p)
    tap=lambda selector:p.locator(selector).tap()
    tap('[data-game=GAR]')
    p.wait_for_selector('#garaz-l1[open] iframe')
    frame=p.locator('#garaz-l1 iframe').element_handle().content_frame()
    frame.wait_for_function('window.garazL1View?.carState("k03",4)==="ready"')
    assert frame.locator('body').evaluate('el=>el.classList.contains("night")')
    assert p.locator('.g-car-select').input_value()=='k03'
    assert 'S4' in p.inner_text('.g-choice')
    # On a 390 x 844 screen the right pillar occludes part of k05 after one turn.
    frame.wait_for_function('garazL1View.carState("k05",4)==="ready"')
    def camera(mode):
        tap('[data-tool=view]')
        tap('.g-'+mode)
        tap('[data-tool=view]')
        frame.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
    camera('outside')
    p.touchscreen.tap(270,460)
    assert p.locator('.g-car-select').input_value()=='k05'
    p.touchscreen.tap(195,460)
    assert p.locator('.g-car-select').input_value()=='k03'
    frame.locator('#left').tap()
    frame.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>r()))')
    p.touchscreen.tap(231,444)
    assert p.locator('.g-car-select').input_value()=='k03'
    camera('inside')
    print('PASS visible cars and solid facade',flush=True)
    tap('[data-tool=upgrades]')
    for i in range(4):
        tap('.g-question')
        p.wait_for_selector('.g-task h3')
        q=p.evaluate('MestoGarazUpravy.view(K5Save.raw(),"k03").pending.q')
        assert p.evaluate("""()=>{
          const {pending,conf}=MestoGarazUpravy.view(K5Save.raw(),"k03");
          const name=pending.subject==="matematika"?["Matematika","Mathematics"]:MestoPredmety.names[pending.subject];
          return document.querySelector(".g-subject").textContent===hernyText(conf,...name);
        }""")
        if q.get('kind')=='chyba':
            n=p.evaluate('([q,credit])=>q.tokens.findIndex(t=>MestoOdpovede.grade(q,MestoTypyOtazok.strip(t))===credit)',[q,int(i>0)])
            assert n>=0
            p.locator('.g-task .tap-slovo').nth(n).tap()
        else:
            answers=q['answers'] if i else [x for x in q['options'] if x not in q['answers']][:1]
            for a in answers:
                p.locator('.g-task .volba-tlacidlo').nth(q['options'].index(a)).tap()
            if q['required']==2:
                assert 'obe' in p.inner_text('.g-task .vyber-pokyn')
                tap('.g-task .volba-potvrdit')
        p.wait_for_selector('.g-message')
        if i==0:
            assert q['why'] in p.locator('.g-message').text_content()
        print('PASS touch answer',i,p.inner_text('.g-choice'),flush=True)
    assert 'S5' in p.inner_text('.g-choice')
    assert p.evaluate('K5Save.raw().priebeh.mince===556 && MestoGarazUpravy.view(K5Save.raw()).stupen===0')
    frame.wait_for_function('garazL1View.carState("k03",5)==="ready"')
    tap('[data-tool=paint]')
    tap('[data-paint-id=k03-violet]')
    p.set_viewport_size({'width':640,'height':320})
    assert p.locator('.g-view').bounding_box()['height']>=180
    assert p.locator('.g-lak-confirm').bounding_box()['y']<320
    tap('.g-lak-cancel')
    p.set_viewport_size({'width':390,'height':844})
    assert p.evaluate('K5Save.raw().priebeh.mince===556')
    tap('[data-paint-id=k03-violet]')
    tap('.g-lak-confirm')
    p.wait_for_function('K5Save.raw().priebeh.mince===456')
    tap('#k5-choose-roadster')
    p.wait_for_url('**/preteky/index.html')
    p.wait_for_function('document.body.dataset.k5Ready==="true"')
    assert p.evaluate('K5Save.access().id==="k03" && K5Save.access().stage===5 && K5Save.access().paint==="k03-violet"')
    tap('[data-k7-t=changeChoice]')
    p.wait_for_selector('#garaz-l1[open] iframe')
    assert p.locator('.g-car-select').input_value()=='k03'
    assert not errors,errors
    print('PASS Garage to grid and back, stage, paint, balance',flush=True)
    c.close()

if __name__=='__main__':
    http.server.ThreadingHTTPServer.request_queue_size=100
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(race.Handler,directory=str(race.ROOT))) as srv:
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        race.BASE='http://127.0.0.1:%s/'%srv.server_port
        with sync_playwright() as pw:
            b=race.boot(pw)
            exercise(b)
            b.close()
        srv.shutdown()
