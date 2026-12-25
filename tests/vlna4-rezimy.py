"""Vlna 4 BOD 2. Disposable mobile profiles and real audio events. Reuse Vlna 3 navigation."""
import json,os,runpy,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
P=runpy.run_path(str(ROOT/'tests/vlna4-pilot.py'))
V=runpy.run_path(str(ROOT/'tests/vlna3.py'))
FB=runpy.run_path(str(ROOT/'tests/futbal-dotyk.py'))
OUT=P['OUT']
sizes=[(390,844),(844,390),(768,1024),(1024,768)]
def measure(p,name,dims):
    V['size'](p,dims)
    assert p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+2"),name
    if OUT:p.screenshot(path=str(OUT/(engine+'-'+name+'.png')))
    results['viewports'].append(dims)
def setup(b,lang='sk',sound=True):
    s=V['full']()
    for key in ['tovarne3d','pristav3d']:
        s['priebeh'].pop(key,None)
    s['nastavenia'].update(jazyk='sk' if lang=='sk' else 'en',jazykRozhrania=lang,zvuk=sound)
    ctx=P['context'](b)
    p=P['page'](ctx,errors,s)
    p.set_default_timeout(22000)
    p.wait_for_function(V['MAP'])
    return p
def cue(f,expected,key):
    if expected:
        f.wait_for_function("()=>cues.length>0",timeout=5500)
    f.wait_for_timeout(160)
    actual=f.evaluate("()=>({playing:cues.splice(0),calls:calls.splice(0)})")
    results[key]=actual
    want=[expected+'.wav'] if expected else []
    assert actual['calls']==want,(key,actual)
    assert (bool(actual['playing']) and set(actual['playing'])==set(want)) if expected else actual['playing']==[],(key,actual)
    print(engine,key,actual['playing'],flush=True)
def rapid(b):
    p=setup(b)
    p.tap('#otvor-pokrok')
    # Two distinct accepted, unscored practice submissions. Detached buttons are re-clicked as stale attempts.
    p.evaluate("""()=>{
      const q={required:2,answers:['A','B'],options:['A','B','C','D'],prompt:'A + B',why:'A + B'};
      const box=document.querySelector('#stavba-panel');
      window.times=[];window.hits=[];
      document.addEventListener('mesto:zvuk',e=>{if(e.detail==='chyba')hits.push(performance.now())});
      document.addEventListener('playing',e=>{if(e.target.src?.endsWith('chyba.wav'))times.push(performance.now())},true);
      for(let i=0;i<2;i++){
        const host=document.createElement('div');box.append(host);host.id='fast'+i;
        MestoOdpovede.practice(host,q,'sk',7);host.firstChild.click();
        for(const v of host.querySelectorAll('.volba-tlacidlo'))if(['C','D'].includes(v.lastChild.textContent))v.click();
      }
      window.fast=i=>{const btn=document.querySelector('#fast'+i+' .volba-potvrdit');btn.click();btn.click()};
      fast(0);
    }""")
    p.wait_for_function('()=>cues.length===1',polling=10)
    p.evaluate('fast(1)')
    p.wait_for_function('()=>cues.length>=2',polling=10)
    p.wait_for_timeout(120)
    data=p.evaluate('()=>({calls,cues,hits,interval:hits[1]-hits[0]})')
    assert data['cues']==data['calls']==['chyba.wav']*2 and len(data['hits'])==2 and data['interval']<430,data
    results['rapid']=data
    print(engine,'rapid',data,flush=True)
    p.context.close()
def stale(b):
    # A parent raises the threshold in a second tab while the child sees a grade-6 card.
    s=P['player'](6)
    s['nastavenia']['fyzikaOd']=6
    s['priebeh']['ucivo']={'fyzika':{'uroven':6}}
    ctx=P['context'](b)
    try:
        p=P['page'](ctx,errors,s)
        p.wait_for_function(V['MAP'])
        p.evaluate("""()=>{
          MestoMix.training=(s,subject)=>{
            const zadanie=MestoMix.pool(s.nastavenia,subject,6,6).find(q=>q.idOtazky==='fyzika/g67/2');
            if(!zadanie||!MestoMix.allowed(s,{subject,zadanie,kind:'regular'}))throw Error('physics fixture');
            return {id:vytvoritIdPokusu(),subject,q:MestoMix.question(s,{subject,zadanie,shuffle:0})};
          };
        }""")
        p.tap('#otvor-pokrok')
        p.locator('#stavba-panel [role=tab]').nth(1).tap()
        p.tap('[data-trening=fyzika]')
        p.wait_for_selector('.predmet-trening .volba-tlacidlo')
        p.evaluate("window.oldAnswer=document.querySelector('.predmet-trening .volba-tlacidlo');void 0")
        parent=P['page'](ctx,errors)
        assert parent.evaluate("async()=> (await vytvoritUlozenieHry().nastavit({fyzikaOd:7})).vysledok")=='ulozene'
        parent.close()
        p.wait_for_function("()=>readSave().nastavenia.fyzikaOd===7")
        p.wait_for_selector('.predmet-trening',state='hidden',timeout=3500)
        p.evaluate('oldAnswer.click()')
        cue(p,None,'stalePhysics')
    finally:ctx.close()
def training(b):
    p=setup(b)
    before=p.evaluate("()=>{const {mix,spolocnyBonus,mince,vystavba}=readSave().priebeh;return [mix,spolocnyBonus,mince,vystavba.tasks]}")
    p.tap('#otvor-pokrok')
    p.locator('#stavba-panel [role=tab]').nth(1).tap()
    p.tap('[data-trening=logika]')
    for i in range(5):
        d=p.locator('.predmet-trening')
        d.locator('.volba-tlacidlo').first.tap()
        d.locator('[role=status]').wait_for()
        assert p.evaluate("readSave().priebeh.historiaOtazok.tail.at(-1).subject")== 'logika'
        if i==0:measure(p,'trening',sizes[0])
        if i<4:d.locator('.ucebna-uloha .stavba-akcia').last.tap()
    assert p.evaluate("()=>{const {mix,spolocnyBonus,mince,vystavba}=readSave().priebeh;return [mix,spolocnyBonus,mince,vystavba.tasks]}")==before
    results['logika']=5
    p.context.close()
def mini(b,partial=False,sound=True):
    p=setup(b,'de' if partial else 'sk',sound)
    # Pin a real, eligible catalogue card as the pending question, without marking a display.
    item=p.evaluate("""async format=>{
      const s=readSave(),loader=await import('./js/garaz-kos.mjs');
      const bank=await loader.prepareUpgradeCatalogue(s.nastavenia);
      const items=bank.items.filter(q=>q.format===format);
      const item=MestoGarazUpravy.pickQuestion(s,{...bank,items},null,{},['slovencina']);
      if(!item)throw Error('Missing fixture '+format);
      const p=s.priebeh;
      p.garazUpravyL1.pending=item;p.otvoreneMini={};
      for(const mode of ['tovaren/F1','tovaren/F2','tovaren/F3','tovaren/F4','pristav'])
        p.otvoreneMini[mode]={...item,token:mode+'-'+item.token};
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
      return {...item,solution:MestoOdpovede.solution(item.q,item.lang)};
    }""",'choice-many' if partial else 'tap-error')
    p.reload(wait_until='domcontentloaded');p.wait_for_function(V['MAP'])
    q=item['q']
    expected='ciastocna' if partial else 'chyba'
    label=expected if sound else 'mute'
    def verify(host,mode):
        host.wait_for()
        content=host.inner_text()
        assert q['why'] in content and all(v in content for v in item['solution'].split('\n')),(content,item['solution'])
        cue(p,expected if sound else None,mode+'-'+label)
        assert p.evaluate("platnyHernyStav(readSave(),7)")
    p.tap('[data-game=GAR]')
    p.tap('[data-tool=upgrades]')
    p.wait_for_selector('.g-task h3')
    if partial:
        p.locator('.g-task .volba-tlacidlo').nth(q['options'].index(q['answers'][0])).tap()
        p.tap('.g-task .volba-potvrdit')
    else:
        n=p.evaluate('q=>q.tokens.findIndex(t=>MestoOdpovede.grade(q,MestoTypyOtazok.strip(t))===0)',q)
        p.locator('.g-task .tap-slovo').nth(n).tap()
    verify(p.locator('.g-message'),'garaz')
    if sound:measure(p,'garaz-'+label,sizes[1])
    if partial:assert p.evaluate('readSave().priebeh.garazUpravyL1.seria')==2
    p.reload(wait_until='domcontentloaded');p.wait_for_function(V['MAP'])
    cue(p,None,'obnova-'+label)
    def select(group):
        group.locator("button").first.wait_for()
        idx=group.locator('button').evaluate_all("(bs,q)=>bs.findIndex(b=>q.answers.includes(b.dataset.value)===(q.required===2))",q)
        assert idx>=0
        group.locator('button').nth(idx).tap()
    for i in range(4 if sound and not partial else 1):
        ident='F'+str(i+1)
        V['size'](p,sizes[i])
        p.tap('[data-game='+ident+']')
        p.tap('.fw-guide [data-action=startBuilding]')
        p.tap('.fw-unlock')
        select(p.locator('.fw-answers'))
        p.tap('.fw-question [data-action=submit]')
        verify(p.locator('.fw-feedback'),'dielna-'+ident)
        if sound and i==0:measure(p,'dielna-'+label,sizes[0])
        p.reload(wait_until='domcontentloaded');p.wait_for_function(V['MAP'])
    p.tap('[data-game=pristav]')
    p.wait_for_selector('.port-game[data-busy=false] .pt-world canvas')
    p.tap('[data-pt=dispatch]')
    select(p.locator('.pt-options'))
    p.tap('[data-pt=submit]')
    verify(p.locator('.pt-feedback'),'pristav')
    if sound:measure(p,'pristav-'+label,sizes[2])
    assert p.evaluate("()=>{const s=readSave().priebeh;return s.spolocnyBonus.pocet===0 && s.vystavba.tasks.factory===250 && s.pristav3d.round.helped===false}")
    p.context.close()
def race(b,sound=True):
    p=setup(b,sound=sound)
    V['size'](p,sizes[3])
    p.tap('[data-game=GAR]');p.tap('#k5-choose-roadster')
    p.wait_for_url('**/preteky/index.html*')
    p.wait_for_function("document.body.dataset.k5Ready==='true'",timeout=45000)
    p.tap('#start');p.wait_for_function("document.body.dataset.k5State==='question'")
    q=p.evaluate('K5Race.qFor(K5Save.get(K5Save.RACE))')
    assert not p.locator('#answer-feedback').is_visible()
    p.locator('#responses button').nth((q['correctIndex']+1)%4).tap()
    p.wait_for_selector('#why:visible')
    assert p.inner_text('#why')==q['why']
    cue(p,'chyba' if sound else None,'preteky-'+str(sound))
    if sound:
        measure(p,'preteky',sizes[3])
        p.reload(wait_until='domcontentloaded')
        p.wait_for_selector('#why:visible')
        assert p.inner_text('#why')==q['why']
        cue(p,None,'preteky-obnova')
    p.context.close()
def football(b,sound=True):
    p=setup(b,sound=sound)
    def clock(name, replacements):
        code=(ROOT/'futbal'/name).read_text()
        for before,after in replacements:
            assert code.count(before)==1
            code=code.replace(before,after)
        p.route('**/futbal/'+name+'*',lambda r:r.fulfill(content_type='application/javascript',body=code))
    clock('vstup.mjs',[('seed=crypto.getRandomValues(new Uint32Array(1))[0]','seed=2286268048')])
    clock('host.mjs',[('function frame(now){','function frame(now){raf=0;return;'),
          ('OWNERS.set(root,api);','OWNERS.set(root,api);window.tick=ms=>commit({type:"advance",roundId:state.roundId,revision:state.revision,ms});')])
    f=FB['enter'](p);f.tap('#team-start')
    f.wait_for_function("window.tick && document.querySelector('#football').dataset.phase==='play'")
    assert f.evaluate('tick(5000)')
    pending=FB['state'](p)['pending'];q=pending['question']
    why=p.evaluate('id=>readSave().priebeh.futbal3dV1.round.launch.questionPack.explanations[id]',q['id'])
    assert why and why not in f.inner_text('#message')
    FB['action'](f,(q['correctIndex']+1)%4)
    assert why in f.inner_text('#message') and q['options'][q['correctIndex']] in f.inner_text('#message')
    cue(f,'chyba' if sound else None,'futbal-iframe-'+str(sound))
    results['event']=pending['kind']
    if sound:
        measure(p,'futbal',sizes[0])
        measure(p,'futbal-sirka',sizes[1])
        p.reload(wait_until='domcontentloaded');p.wait_for_function(V['MAP'])
        f=FB['enter'](p);f.tap('#team-resume')
        f.wait_for_function("document.querySelector('#football').dataset.phase==='feedback'")
        assert why in f.inner_text('#message')
        cue(f,None,'futbal-obnova')
    p.context.close()
def demo(b):
    # BOD 2 R2 (P1-1): Training, Factory F1 and Port must work in bezZamku transient mode.
    s=V['full']()
    for key in ['tovarne3d','pristav3d']:
        s['priebeh'].pop(key,None)
    s['priebeh']['spolocnyBonus']={'pocet':0,'migrovane':True}
    s['priebeh']['mix']={'order':0,'cycle':[],'last':None,'repairs':[],'feedback':None}
    s['nastavenia'].update(jazyk='sk',jazykRozhrania='sk',zvuk=False)
    ctx=P['context'](b)
    ctx.add_init_script("Object.defineProperty(navigator,'locks',{get:()=>undefined,configurable:true});")
    try:
        p=P['page'](ctx,errors,s)
        p.set_default_timeout(22000)
        p.wait_for_function(V['MAP'])
        assert p.locator('#ulozenie-varovanie').is_visible()
        p.tap('#otvor-pokrok')
        p.locator('#stavba-panel [role=tab]').nth(1).tap()
        p.tap('[data-trening=matematika]')
        d=p.locator('.predmet-trening')
        d.locator('.volba-tlacidlo').first.wait_for()
        d.locator('.volba-tlacidlo').first.tap()
        if d.locator('.volba-potvrdit').count():
            d.locator('.volba-potvrdit').tap()
        d.locator('[role=status]').wait_for()
        d.locator('button').last.tap()
        p.locator('#stavba-panel .zavri').tap()
        p.tap('[data-game=F1]')
        p.tap('.fw-guide [data-action=startBuilding]')
        p.tap('.fw-unlock')
        p.locator('.fw-answers button').first.wait_for()
        p.locator('.fw-answers button').first.tap()
        p.tap('.fw-question [data-action=submit]')
        p.locator('.fw-feedback strong').wait_for()
        p.reload(wait_until='domcontentloaded');p.wait_for_function(V['MAP'])
        p.tap('[data-game=pristav]')
        p.wait_for_selector('.port-game[data-busy=false] .pt-world canvas')
        p.tap('[data-pt=dispatch]')
        p.wait_for_function("()=>{const o=document.querySelector('.pt-options');return o && !o.inert && o.querySelector('button');}")
        p.locator('.pt-options button').first.tap()
        p.tap('[data-pt=submit]')
        p.wait_for_function("()=>Boolean(document.querySelector('.pt-feedback strong')) || !document.querySelector('.pt-pop[open]')")
        assert 'dostupná' not in p.locator('.port-game').inner_text()
        results['demo']={'training':True,'factory':True,'port':True}
    finally:ctx.close()
def blockedFeedback(b):
    # BOD 2 R2 (P1-2): switching sk/1 -> de after wrong logika/l1/34 must not leak English.
    s=P['player'](1)
    s['nastavenia']['zvuk']=False
    ctx=P['context'](b)
    try:
        p=P['page'](ctx,errors,s)
        p.set_default_timeout(22000)
        p.wait_for_function(V['MAP'])
        p.evaluate("""()=>{
          const s=readSave(),conf=MestoPredmety.settings(s);
          const task=MestoPredmety.regularPool('logika',{uroven:1},conf,1).find(q=>q.idOtazky==='logika/l1/34');
          const route=MestoMix.route(s,'domy');
          s.cakajuce.otazka={id:'tok-r2-34',subject:'logika',zadanie:task,kind:'regular',route,shuffle:'tok-r2-34'};
          const q=MestoMix.question(s,s.cakajuce.otazka);
          const wrong=q.options.find(o=>!q.answers.includes(o));
          if(!MestoMix.submit(s,'domy','tok-r2-34',wrong,'2026-12-22'))throw Error('submit failed');
          localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
        }""")
        p.reload(wait_until='domcontentloaded');p.wait_for_function(V['MAP'])
        p.select_option('#jazyk','de')
        p.wait_for_function("()=>readSave().nastavenia.jazykRozhrania==='de'")
        p.tap('#island-subjects [data-vetva=domy]')
        p.wait_for_selector('#otazka-text')
        assert p.locator('#vysledok').count()==0
        prompt=p.inner_text('#otazka-text')
        assert 'a pillow' not in prompt and 'sleeping on' not in prompt,prompt
        active_id=p.evaluate("()=>MestoMix.active(readSave()).zadanie.idOtazky")
        assert active_id not in {f'logika/l1/{n}' for n in range(34,40)},active_id
        results['blockedFeedback']={'activeId':active_id,'prompt':prompt}
    finally:ctx.close()
cases={'stale':stale,'rapid':rapid,'training':training,'mini':mini,'pair':lambda b:mini(b,True),'off':lambda b:mini(b,False,False),
       'demo':demo,'blockedFeedback':blockedFeedback,
       'football':football,'muteFootball':lambda b:football(b,False),'race':race,'muteRace':lambda b:race(b,False)}
try:
    with sync_playwright() as pw:
        for engine in sys.argv[2:] or ['chromium','webkit']:
            b=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'),
                args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'] if engine=='chromium' else [])
            errors=[];results={'browser':b.version,'viewports':[],'errors':errors}
            for name in os.getenv('CASES',','.join(cases)).split(','):
                print(engine,name,flush=True)
                cases[name](b)
                assert not errors,errors
                if OUT:(OUT/(engine+'-rezimy'+os.getenv('CASES','')+'.json')).write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
            b.close()
finally:P['server'].shutdown()
