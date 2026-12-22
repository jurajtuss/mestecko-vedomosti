"""Vlna 4 BOD 1. Local, disposable v7 profiles, actual controls, audio and Web Locks."""
import functools, json, os, runpy, sys, threading
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
base=runpy.run_path(str(ROOT/"tests/ostrov-2k.py"))
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else None
if OUT: OUT.mkdir(parents=True,exist_ok=True)
class LocalServer(ThreadingHTTPServer):
    request_queue_size=96
    def handle_error(self,request,address):
        if not isinstance(sys.exc_info()[1],(BrokenPipeError,ConnectionResetError)):
            super().handle_error(request,address)
server=LocalServer(('127.0.0.1',0),functools.partial(base['QuietHandler'],directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/hra/index.html'
init="""()=>{
 window.readSave=()=>JSON.parse(localStorage['mestecko-vedomosti-stav']);
 window.revisions=[];
 const write=Storage.prototype.setItem;
 Storage.prototype.setItem=function(key,value){
   const result=write.call(this,key,value);
   if(key==='mestecko-vedomosti-stav'){
     const s=JSON.parse(value);
     window.revisions.push({rev:s.revizia,feedback:s.priebeh.mix?.feedback?.id||null,migrated:s.priebeh.spolocnyBonus?.migrovane,bonus:s.cakajuce.bonus?.id||null,coins:s.priebeh.mince});
   }
   return result;
 };
 window.cues=[]; window.calls=[];window.rejectAudio=false;
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){
   if(this.src.endsWith('.wav')){
     window.calls.push(this.src.split('/').pop());
     if(window.rejectAudio)return Promise.reject(new Error('simulated playback rejection'));
     if(!this.tracked){this.tracked=true;this.addEventListener('playing',()=>window.cues.push(this.src.split('/').pop()));}
   }
   return play.call(this);
 };
}"""
def page(ctx,errors,save=None):
    p=ctx.new_page()
    p.set_default_timeout(6500)
    p.on('pageerror',lambda e: errors.append(str(e.stack or e)))
    p.on('response',lambda r: errors.append([r.status,r.url]) if r.status>=400 else None)
    p.add_init_script('('+init+')()')
    if save:
        p.add_init_script("if (!localStorage.getItem('mestecko-vedomosti-stav')) localStorage.setItem('mestecko-vedomosti-stav', "+json.dumps(json.dumps(save))+");")
    p.goto(url,wait_until='domcontentloaded')
    p.wait_for_function("()=>readSave()?.priebeh?.spolocnyBonus?.migrovane")
    p.evaluate("Math.random=nahodaSoSemienkom(1611);void 0")
    return p
def snap(p,name):
    if OUT:p.screenshot(path=str(OUT/(name+'.png')))
    assert p.evaluate("()=>{const d=document.querySelector('#otazkovy-dialog');return !d.open || d.scrollWidth<=d.clientWidth+1}")
def save(p):return p.evaluate("readSave()")
def card(p):
    p.wait_for_selector('#otazka-text:visible')
    return p.evaluate("""()=>{
      const s=readSave(),a=MestoMix.active(s),q=MestoMix.question(s,a);
      return {id:a.id,kind:a.kind,subject:a.subject,question:a.zadanie.idOtazky,answers:q.answers,
        options:q.options,required:q.required,typed:q.kind,tokens:q.tokens,bank:q.bank,why:q.why,
        correct:q.options.map((x,i)=>q.answers.includes(x)?i:-1).filter(i=>i>=0),
        index:q.kind==='chyba'?q.tokens.findIndex(t=>q.answers.includes(MestoTypyOtazok.strip(t))):-1};
    }""")
def solve(p,score=1):
    a=card(p)
    typ=a.get('typed')
    item=p.locator('#skolska-uloha')
    if typ=='chyba':
        item.locator('button.tap-slovo').nth(a['index']).click()
    elif typ=='poskladaj':
        for text in a['tokens']:
            item.get_by_role('button',name=text,exact=True).and_(item.locator('button.tap-slovo:enabled')).first.click()
        item.locator('.volba-potvrdit').click()
    elif typ=='slabiky':
        pos=0
        for i,t in enumerate(a['tokens'][:-1]):
            pos+=len(t)
            if a['answers'][0][pos]=='-':
                item.locator('.tap-medzera').nth(i).click()
                pos+=1
        item.locator('.volba-potvrdit').click()
    else:
        wrong=[i for i in range(len(a['options'])) if i not in a['correct']]
        take=a['correct'] if score==1 else a['correct'][:1] if score else wrong[:a['required']]
        for idx in take:item.locator('button.volba-tlacidlo').nth(idx).click()
        if a['required']==2:item.locator('.volba-potvrdit').click()
    p.wait_for_function("id=>Object.values(readSave().posledne).some(v=>v?.id===id)",arg=a['id'])
    f=save(p)['posledne'][{'bonus':'bonus','regular':'otazka'}[a['kind']]]['vysledok']
    assert f['spravna']==(score==1) and f['ciastocna']==(score==.5),(f,a)
    return a
def target(p,id):
    p.locator('#island-subjects [data-ciel="'+id+'"]').click()
    return card(p)
def context(b):
    ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,locale='sk-SK')
    ctx.route('https://**/*',lambda r:r.fulfill(status=200,content_type='application/javascript',body=''))
    return ctx
def player(grade=3,first=False,lang="sk"):
    data=base['make_save']('day1')
    data['nastavenia'].update(rocnik=grade,vek=grade+5,jazyk=lang if lang=='sk' else 'en',jazykRozhrania=lang,zvuk=True)
    if not first:
        del data['priebeh']['prvyDom']
        data['priebeh']['postaveneDomy']=['06']
        data['priebeh']['dom06']['level']=1
    return data
def walkthrough(b,engine,errors):
    ctx=context(b);p=page(ctx,errors,player(first=True))
    try:
        p.locator('#uvitanie-zacat').click()
        first=[]
        for i in range(10):
            a=card(p)
            if i==0:snap(p,engine+'-06')
            first.append(solve(p)['subject'])
        assert len(set(first[:5]))==5
        p.locator('#uvitanie-zacat').click()
        q=card(p)
        assert q['kind']=='bonus' and len(q['options'])==4 and q['subject']!=first[-1]
        solve(p)
        assert 'prvyDom' not in save(p)['priebeh']
        p.locator('#otazka-spat').click()
        target(p,'01')
        for _ in range(6):solve(p)
        p.locator('#otazka-spat').click()
        target(p,'TR')
        for _ in range(4):solve(p)
        awaiting=save(p)['cakajuce']['bonus']
        track=p.locator('.draha-postup span:visible, #krok-postup:visible').first.inner_text()
        assert '4/10' in track and p.locator('#bonus-postup').inner_text()=='10/10',track
        p.locator('#otazka-spat').click()
        original=target(p,'01')
        assert original['id']==awaiting['id']
        p.reload(wait_until='domcontentloaded')
        resumed=target(p,'01')
        assert original==resumed
        partial=save(p)['priebeh']['vystavba']['partial']
        assert partial['domy']==6 and partial['draha']==4
        def meters():return [p.locator(k).inner_text() for k in ['#krok-postup','#bonus-postup']]
        assert meters()==['6/10','10/10'],meters()
        snap(p,engine+'-bonus')
        solve(p)
        p.locator('#skolska-uloha .ucebna-uloha > button').click()
        for _ in range(4):solve(p)
        state=save(p)['priebeh']
        assert state['vystavba']['steps']['domy']==1 and state['vystavba']['partial']['draha']==4
        assert meters()==['0/10','4/10'],meters()
        return dict(first=first,bonus=q['subject'],sameAttempt=True,before=[6,4,10],after=[1,4,4],
                    ui={'TR':track,'01':['6/10','10/10'],'after':meters()},schema=save(p)['verzia'])
    except Exception:
        print(engine,errors,p.locator('body').inner_text()[-700:],flush=True)
        snap(p,engine+'-failure')
        raise
    finally:ctx.close()
def daily_and_home(b,engine,errors):
    ctx=context(b)
    try:
        cap=player()
        # Align the daily limit with the browser date rather than the test host timezone.
        p=page(ctx,errors,cap)
        p.evaluate("""()=>{
          const s=readSave();
          s.priebeh.denneOdmeny={datum:miestnyDatum(),mince:0,kroky:12};
          localStorage['mestecko-vedomosti-stav']=JSON.stringify(s);
        }""")
        p.reload(wait_until='domcontentloaded')
        target(p,'01')
        for _ in range(10):solve(p)
        limited=save(p)
        assert limited['priebeh']['vystavba']['steps']['domy']==0 and limited['cakajuce']['bonus']
        assert card(p)['kind']=='bonus'
    finally:ctx.close()
    ctx=context(b)
    try:
        home=player(first=True)
        home['priebeh']['dom06'].update(activated=True,firstPet=False)
        p=page(ctx,errors,home)
        p.locator('#uvitanie-zacat').click()
        for _ in range(10):solve(p)
        p.locator('#uvitanie-zacat').click()
        assert card(p)['kind']=='bonus'
        before=save(p)['priebeh']
        solve(p,0)
        s=save(p)
        after=s['priebeh']
        assert not after['dom06']['firstPet'] and '06' in after['postaveneDomy'] and 'prvyDom' not in after
        assert not s['cakajuce']['bonus'] and not after['mix']['repairs']
        assert all(before.get(k)==after.get(k) for k in ('mince','veci','dom06'))
        assert p.locator('#vysledok p').first.inner_text().strip()
        return dict(limit=12,stepsAdded=0,bonusAtLimit=True,house06=True,reward=0,firstPet=False)
    finally:ctx.close()

def finish_partial_house(b,engine,errors):
    ctx=context(b)
    try:
        old=player(first=True)
        old['priebeh'].update(prvyDom=6,matematika={'spravneDoBonusu':6})
        p=page(ctx,errors,old)
        before=save(p)['priebeh']
        assert before['prvyDom']==6 and before['spolocnyBonus']['pocet']==0
        p.locator('#uvitanie-zacat').click()
        for _ in range(4):solve(p)
        p.wait_for_selector('#otazkovy-dialog',state='hidden')
        s=save(p)
        after=s['priebeh']
        assert 'prvyDom' not in after and after['postaveneDomy']==['06']
        assert after['spolocnyBonus']['pocet']==4 and not s['cakajuce']['bonus']
        assert p.locator('#uvitanie-dom').is_hidden()
        visible={'mathOpen':p.evaluate("document.body.classList.contains('math-open')"),
                 'dock':p.locator('.dok-pas').is_visible(),
                 'goals':p.locator('#island-subjects [data-ciel="01"]').is_visible()}
        assert visible==dict(mathOpen=False,dock=True,goals=True),visible
        snap(p,engine+'-06-dock')
        target(p,'01')
        meters=[p.locator(k).inner_text() for k in ('#krok-postup','#bonus-postup')]
        assert meters==['0/10','4/10'] and p.locator('#krok-postup').is_visible(),meters
        assert p.evaluate("performance.getEntriesByType('navigation')[0].type")=='navigate'
        return dict(start=6,added=4,house='06',next='01',meters=meters,noReload=True,**visible)
    finally:ctx.close()

def migration(b,engine,errors):
    partial=finish_partial_house(b,engine,errors)
    ctx=context(b)
    try:
        old=player()
        old['revizia']=37
        old['cakajuce']['bonus']={'id':'expired','zadanie':{'idOtazky':'old'}}
        old['priebeh'].update(prvyDom=10,mince=234,matematika={'spravneDoBonusu':7},
                              ucivo={'logika':{'spravneDoBonusu':5,'pending':{'kind':'bonus','token':'expired2'}}})
        p=page(ctx,errors,old)
        migrated=save(p)
        pr=migrated['priebeh']
        change=p.evaluate('revisions.find(v=>v.migrated)')
        assert change==dict(rev=38,feedback=None,migrated=True,bonus=None,coins=234),p.evaluate('revisions')
        assert not migrated['cakajuce']['bonus']
        assert 'prvyDom' not in pr and pr['mince']==234 and '06' in pr['postaveneDomy']
        assert not pr['ucivo']['logika'].get('pending')
        assert pr['spolocnyBonus']['pocet']==pr['matematika']['spravneDoBonusu']==pr['ucivo']['logika']['spravneDoBonusu']==0
        target(p,'01')
        assert p.locator('#bonus-postup').inner_text()=='0/10'
        for _ in range(10):solve(p)
        pending=card(p)
        assert pending['kind']=='bonus' and pending['id']!='expired'
        next_house=save(p)['cakajuce']['bonus']['route']['ciel']
        for _ in range(2):
            p.reload(wait_until='domcontentloaded')
            assert target(p,next_house)==pending
            assert p.locator('#bonus-postup').inner_text()=='10/10'
        return dict(old='7 + 5',after='0/10',revisions=[37,38],oldReward=0,newBonus='10/10',stableReloads=2,partialHouse=partial)
    finally:ctx.close()

def preset(p,kind):
    # Pick a real question, keeping production validation/answer handlers intact.
    p.evaluate("""kind=>{
      const s=readSave(),c=s.nastavenia;
      const task={...MestoMix.pool(c,'matematika',1,1).find(t=>kind==='rounding'
        ? t.tema==='zaokruhlovanie' && t.spravnaOdpoved==='100'
        : /^\\d+$/.test(t.spravnaOdpoved) && Number(t.spravnaOdpoved)>=6)};
      if(kind==='half' || kind==='rounding')task.dveMoznosti=true;
      const bonus=kind==='bonus';
      const a={id:vytvoritIdPokusu(),subject:'matematika',kind:bonus?'bonus':'regular',shuffle:'ui-'+kind,
        route:MestoMix.route(s,'domy'),zadanie:task};
      s.cakajuce.otazka=bonus?null:a;s.cakajuce.bonus=bonus?a:null;s.priebeh.mix.feedback=null;
      localStorage['mestecko-vedomosti-stav']=JSON.stringify(s);
    }""",kind)
    p.reload(wait_until='domcontentloaded')
def localized_pair(b,engine,errors):
    checks={}
    for lang,prefix in [('de','Runde bei'),('ru','Если в разряде'),('zh-Hans','个位是'),
                        ('ja','一の位'),('hi','0–4 के')]:
        ctx=context(b)
        try:
            p=page(ctx,errors,player(5,lang=lang))
            checks[lang]={}
            for score,cue in [(.5,'ciastocna.wav'),(0,'chyba.wav')]:
                preset(p,'rounding')
                a=target(p,'01')
                assert a['required']==2 and 'zaokruhlovanie' in a['question']
                solve(p,score)
                feedback=p.locator('#vysledok')
                why=feedback.locator(':scope > p').first.inner_text()
                practice=feedback.locator(':scope > button')
                assert prefix in why and 'Round down' not in why and practice.count()==int(score==.5),(lang,why,practice.count())
                assert all(expr+' = 100' in why for expr in a['answers']),why
                assert feedback.locator(':scope > p').first.get_attribute('lang')==lang
                p.wait_for_function('()=>cues.length===1')
                assert p.evaluate('calls')==p.evaluate('cues')==[cue]
                log=dict(why=why,practice=practice.count(),audio=[cue])
                if score==.5:
                    assert practice.is_visible()
                    if lang=='de':
                        assert practice.inner_text()=='Ohne Belohnung üben'
                        snap(p,engine+'-de5-half')
                    stored=save(p)['priebeh']
                    assert stored['mix']['feedback']['practice']['why']==why
                    practice.click()
                    area=feedback.locator(':scope > div')
                    bad=next(i for i in range(4) if i not in a['correct'])
                    area.locator('.volba-tlacidlo').nth(bad).click()
                    area.locator('.volba-potvrdit').click()
                    p.wait_for_function('()=>cues.length>=2')
                    assert p.evaluate('calls')==p.evaluate('cues')==[cue,'chyba.wav']
                    assert area.locator('p').inner_text()==why and all(x in area.inner_text() for x in a['answers'])
                    now=save(p)['priebeh']
                    assert all(now.get(k)==stored.get(k) for k in ('mince','hviezdy','spolocnyBonus','vystavba','mix'))
                    log.update(practiceAudio='chyba.wav',practiceWhy=True,extraReward=0)
                    if lang=='de':snap(p,engine+'-de5-practice')
                checks[lang]['1/2' if score else '0/2']=log
                p.locator('#otazka-spat').click()
        finally:ctx.close()
    return checks

def audio_run(b,engine,errors):
    result={'localized':localized_pair(b,engine,errors)}
    ctx=context(b);p=page(ctx,errors,player(5))
    try:
        for mode,score,cue in [('wrong',0,'chyba.wav'),('half',.5,'ciastocna.wav'),('mute',0,None),('blocked',0,None)]:
            preset(p,'half' if score==.5 else 'regular')
            if mode=='mute':p.locator('#zvuk').click();p.wait_for_function('()=>!readSave().nastavenia.zvuk')
            if mode=='blocked':
                p.locator('#zvuk').click();p.wait_for_function('()=>readSave().nastavenia.zvuk')
                p.evaluate('window.rejectAudio=true')
            a=target(p,'01')
            old=save(p)['priebeh']
            solve(p,score)
            text=p.locator('#vysledok').inner_text()
            assert a['why'] in text and all(v in text for v in a['answers']),text
            if cue:p.wait_for_function('()=>cues.length>0')
            p.wait_for_timeout(200)
            played=p.evaluate('cues')
            called=p.evaluate('calls')
            assert played==([cue] if cue else []),(mode,called,played)
            assert len(called)==(0 if mode=='mute' else 1)
            if score==.5:
                now=save(p)['priebeh']
                assert old['spolocnyBonus']==now['spolocnyBonus']
                for field in ('steps','partial','tasks'):assert now['vystavba'][field]==old['vystavba'][field]
                snap(p,engine+'-half')
            elif mode=='wrong':snap(p,engine+'-why')
            if mode in ('wrong','half'):
                p.reload(wait_until='domcontentloaded')
                p.locator('[data-ciel="01"]').click()
                assert p.locator('#vysledok').inner_text()==text
                p.wait_for_timeout(100)
                assert p.evaluate("cues.length")==0
            p.locator('.ucebna-uloha > button').click()
            assert card(p)['id']!=a['id']
            result[mode]=dict(played=played,calls=called,resumed=True)
            p.locator('#otazka-spat').click()
        return result
    except Exception:
        print(engine,errors,p.evaluate("({cues,calls})"),p.locator('body').inner_text()[-620:],flush=True)
        snap(p,engine+'-audio-failure')
        raise
    finally:ctx.close()
def race_tabs(b,engine,errors):
    result={}
    for kind in ['regular','bonus']:
        ctx=context(b)
        try:
            a=page(ctx,errors,player(5));preset(a,kind)
            one=target(a,'01')
            z=page(ctx,errors)
            two=target(z,'01')
            assert one==two
            old=save(a)['priebeh']
            a.evaluate("""()=>{navigator.locks.request('mestecko-vedomosti-stav',async()=>{
              await new Promise(resolve=>window.releaseTestLock=resolve);
            })}""")
            a.wait_for_function("()=>!!window.releaseTestLock")
            for t in (a,z):
                t.evaluate("i=>document.querySelectorAll('#skolska-uloha .volba-tlacidlo')[i].click()",one['correct'][0])
            a.evaluate("window.releaseTestLock()")
            z.wait_for_function("()=>readSave().priebeh.mix.feedback!==null")
            z.wait_for_timeout(260)
            after=save(z)['priebeh']
            assert after['mix']['feedback']['id']==one['id']
            if kind=='regular':
                assert after['hviezdy']-old['hviezdy']==1
                assert after['vystavba']['partial']['domy']==1 and after['spolocnyBonus']['pocet']==1
            else:assert len(after['veci'])==1 and save(z)['cakajuce']['bonus'] is None
            traces=[tab.evaluate('({calls,cues,revisions})') for tab in (a,z)]
            writes=sum(r['feedback']==one['id'] for t in traces for r in t['revisions'])
            assert writes==1 and sum(len(t['calls']) for t in traces)<=1,(kind,traces)
            result[kind]={'tabs':2,'awards':1,'tokenCleared':True,'writes':writes,'audio':[{'calls':t['calls'],'playing':t['cues']} for t in traces]}
        finally:ctx.close()
    return result
def change_while_open(b,engine,errors):
    # A parent can change settings while the player's dialog is still open in another tab.
    checks=[]
    for field in ['jazykRozhrania','rocnik','fyzikaOd','chemiaOd']:
        intro=field in ('jazykRozhrania','rocnik')
        ctx=context(b)
        try:
            game=player(3 if intro else 6,first=intro)
            if not intro:
                game['nastavenia'][field]=6
                game['priebeh']['ucivo']={field[:-2]:{'uroven':6}}
            p=page(ctx,errors,game)
            if intro:
                p.locator('#uvitanie-zacat').click()
                old=card(p)
                update={'jazykRozhrania':'de','jazyk':'en'} if field=='jazykRozhrania' else {'rocnik':4,'vek':9}
            else:
                p.evaluate("""id=>{
                    const s=readSave(), c=s.nastavenia;
                    s.priebeh.mix.key=['sk',6,...MestoMix.subjects(c)].join('/');
                    s.priebeh.mix.cycle=[id,'matematika'];
                    const task=MestoMix.pool(c,id,6,6).find(t=>t.idOtazky===(id==='fyzika'?'fyzika/g67/2':'chemia/u6/2'));
                    s.cakajuce.otazka={id:vytvoritIdPokusu(),subject:id,kind:'regular',
                      route:MestoMix.route(s,'domy'),shuffle:1,zadanie:task};
                    localStorage['mestecko-vedomosti-stav']=JSON.stringify(s);
                }""",field[:-2])
                p.reload(wait_until='domcontentloaded')
                old=target(p,'01')
                assert old['question'] in ('fyzika/g67/2','chemia/u6/2')
                update={field:7}
            parent=page(ctx,errors)
            status=parent.evaluate("""async update=>{
                const store=vytvoritUlozenieHry();
                return (await store.nastavit(update)).vysledok;
            }""",update)
            assert status=='ulozene'
            parent.close()
            p.wait_for_selector('#otazkovy-dialog',state='hidden')
            assert not p.evaluate("document.body.classList.contains('math-open')")
            if intro:
                p.locator('#uvitanie-zacat').click()
                card(p)
            else:
                current=target(p,'01')
                assert current['id']!=old['id'] and current['question'].startswith(field[:-2]+'-priprava/'),(field,old['question'],current['question'],save(p)['priebeh']['mix']['cycle'])
            assert save(p)['priebeh']['spolocnyBonus']['pocet']==0
            checks.append(field)
        finally:ctx.close()
    return checks

def resume_intro(b,engine,errors):
    result=[]
    for lang,grade in [('de',3),('sk',4)]:
        ctx=context(b)
        try:
            p=page(ctx,errors,player(3,True))
            preset(p,'regular')
            p.locator('#uvitanie-zacat').click()
            old=solve(p,0)
            assert p.locator('#vysledok').is_visible()
            # Change configuration through the same locked v7 settings writer, then reopen the house.
            status=p.evaluate("""async ([lang,grade])=>{
              const store=vytvoritUlozenieHry();
              const r=await store.nastavit({jazykRozhrania:lang,jazyk:lang==='sk'?'sk':'en',rocnik:grade,vek:grade+5});
              return r.vysledok;
            }""",[lang,grade])
            assert status=='ulozene',status
            p.reload(wait_until='domcontentloaded')
            p.locator('#uvitanie-zacat').click()
            if lang=='de':
                # A language switch now retains the explanation until the player continues.
                shown=p.locator('#vysledok')
                shown.wait_for()
                feedback=save(p)['priebeh']['mix']['feedback']
                assert feedback['id']==old['id'] and feedback['route']['jazyk']=='de'
                assert 'Richtige Antwort' in shown.inner_text(),shown.inner_text()
                assert not any(w in shown.inner_text() for w in ['Správna','Correct answer','Which','Subtract','Sčítaj'])
                snap(p,engine+'-preklad')
                p.locator('#skolska-uloha .ucebna-uloha > .stavba-akcia').click()
            assert card(p)['id']!=old['id']
            s=save(p)['priebeh']
            assert s['prvyDom']==s['spolocnyBonus']['pocet']==0 and len(s['mix']['repairs'])==1
            solve(p)
            assert save(p)['priebeh']['prvyDom']==1
            result.append(lang+'/'+str(grade))
        finally:ctx.close()
    return result

def cross_goal(b,engine,errors):
    ctx=context(b);p=page(ctx,errors,player())
    try:
        p.evaluate("""()=>{
          const s=readSave(), c=s.nastavenia;
          s.priebeh.mix.key=['sk',3,...MestoMix.subjects(c)].join('/');
          s.priebeh.mix.cycle=['prirodoveda','matematika','logika','slovencina','anglictina'];
          localStorage['mestecko-vedomosti-stav']=JSON.stringify(s);
        }""")
        p.reload(wait_until='domcontentloaded')
        target(p,'01')
        solve(p)
        failed=solve(p,0)
        assert failed['subject']=='matematika'
        p.locator('#otazka-spat').click()
        target(p,'TR')
        others=[]
        while len(others)<=5 and card(p)['question']!=failed['question']:
            others.append(solve(p)['subject'])
        assert 3<=len(others)<=5 and failed['subject'] not in others,others
        ret=solve(p)
        assert ret['question']==failed['question'] and ret['id']!=failed['id']
        s=save(p)['priebeh']
        assert s['vystavba']['partial']['draha']==len(others)+1
        assert len(s['mix']['repairs'])==1 and 'due' not in s['mix']['repairs'][0]
        return dict(missed=failed['question'],intervening=others,returnAt=len(others)+3,goal='TR')
    finally:ctx.close()

def german_home(b,engine,errors):
    ctx=context(b);p=page(ctx,errors,player(1,True,'de'))
    try:
        p.locator('#uvitanie-zacat').click()
        seen=[]
        for _ in range(10):
            a=card(p)
            t=p.locator('#otazka-text').inner_text()
            assert not a['question'].startswith(tuple(f'logika/l1/{n}' for n in range(34,40)))
            if a['subject']=='logika' and not any(item[0]=='logika' for item in seen):
                snap(p,engine+'-de')
            seen.append([a['subject'],t])
            solve(p)
        assert save(p)['priebeh']['prvyDom']==10
        return {'de1':seen,'introAfterWrong':resume_intro(b,engine,errors),'repair':cross_goal(b,engine,errors),
                'changedWhileOpen':change_while_open(b,engine,errors)}
    finally:ctx.close()

def main():
    with sync_playwright() as pw:
        for engine in sys.argv[2:] or ['chromium','webkit']:
            path=os.environ.get(engine.upper()+'_PATH')
            b=getattr(pw,engine).launch(executable_path=path,args=['--no-sandbox','--disable-dev-shm-usage'] if engine=='chromium' else [])
            errors=[]
            groups={'D1':walkthrough,'D2':daily_and_home,'D3':migration,'D4':audio_run,'D5':german_home,'D6':race_tabs}
            result={}
            for key,fn in groups.items():
                if os.environ.get('ONLY') and key not in os.environ['ONLY'].split(','):continue
                result[key]=fn(b,engine,errors)
                print(engine,key,'OK',flush=True)
            result['browser']=b.version
            result['errors']=errors
            print(engine,json.dumps(result,ensure_ascii=False),flush=True)
            assert not errors,errors
            if OUT:(OUT/(engine+'-vlna4'+os.environ.get('ONLY','')+'.json')).write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
            b.close()
if __name__=='__main__':
    try:main()
    finally:server.shutdown()
