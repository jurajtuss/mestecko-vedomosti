"""Wave 3. Local HTTP and isolated v7 storage. No production data.
BROWSERS=chromium,webkit V3_CASES=home,paths,race,football,industry python3 tests/vlna3.py
Optional navigation stress test: BROWSERS=webkit V3_CASES=race_early python3 tests/vlna3.py
Partial factory routes, shop tabs and race links: V3_CASES=roads,categories,race_links python3 tests/vlna3.py
"""
import functools
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import runpy
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))
KEY = 'mestecko-vedomosti-stav'
DAY = '2026-07-14T10:00:00Z'
MAP = """document.body?.dataset.pohlad==='hra' && window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') && typeof K5Save!=='undefined' && !!K5Save.raw()"""
PHONE = (390, 844)
TABLET = (768, 1024)


def size(p, dims):
    p.set_viewport_size(dict(width=dims[0], height=dims[1]))
    p.wait_for_timeout(120)


def full():
    s = common['make_save']('full71', [], False)
    pr = s['priebeh']
    pr.update(garazUpravyL1=dict(stupen=0,seria=2))
    pr['vystavba']['tasks']['streak']=7
    s['nastavenia'].update(rocnik=7, vek=12)
    return s


def check_return(p):
    # Neither a completed game nor the trip back may reset unrelated streaks.
    assert p.evaluate("""valid() && city().vystavba.tasks.streak===7 &&
        city().garazUpravyL1.seria===2 && city().garazUpravyL1.stupen===0 &&
        ['TR','GAR','STD','F1','F2','F3','F4'].every(id=>city().vystavba.levels[id]===5)""")
    print('H06 town streak 7, garage streak 2, unlocks preserved',flush=True)


def visit(b, dims, profile=None):
    p = b.new_page(viewport=dict(width=dims[0],height=dims[1]), device_scale_factor=2,
                   is_mobile=True,has_touch=True,reduced_motion='reduce',
                   locale='sk-SK',timezone_id='Europe/Bratislava')
    p.set_default_timeout(22000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    p.on('response', lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
    p.route('https://**/*',lambda r:r.fulfill(body='',content_type='application/javascript'))
    p.clock.set_fixed_time(DAY)
    if profile:
        p.add_init_script('if (window===top && !localStorage.getItem("'+KEY+'")) localStorage.setItem("'+KEY+'",JSON.stringify('+json.dumps(profile)+'));')
    p.add_init_script("""if(window===top){
      window.saved=()=>JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
      window.city=()=>saved().priebeh;
      window.valid=()=>!!saved() && platnyHernyStav(saved(),7);
    }""")
    p.goto(base+'hra/index.html',wait_until='domcontentloaded')
    if profile:
        p.wait_for_function(MAP)
        assert p.evaluate('valid()')
    return p


def reload_map(p):
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function(MAP)
    assert p.evaluate('valid() && document.querySelector("#ulozenie-varovanie").hidden')


def answer(p, school=False, correct=True):
    host = '#skolska-uloha' if school else '#mat-volby'
    opts = p.locator(host+' .volba-tlacidlo')
    opts.first.wait_for()
    data = p.evaluate("""([school,correct])=>{
      const s=saved(), cfg=MestoPredmety.settings(s);
      const a=aktivnaMatematika(s),subject='prirodoveda';
      const rec=MestoPredmety.stateFor(s.priebeh,subject);
      const q=school?MestoPredmety.shown(rec.pending,subject,rec,cfg):
              MestoOdpovede.math(a.zadanie,cfg.jazyk,a.id,cfg.rocnik);
      return q.options.map((x,i)=>[x,i]).filter(([x])=>q.answers.includes(x)===correct)
           .slice(0,q.required).map(([,i])=>i);
    }""", [school,correct])
    assert data,host
    for i in data:
        opts.nth(i).tap()
    if len(data)>1:
        p.tap(host+' .volba-potvrdit')


def back(p):
    p.tap('#otazka-spat')
    p.locator('#otazkovy-dialog').wait_for(state='hidden')


def bonus_choices(p):
    # Switch languages through the game's own selector on the bonus screen.
    for lang in ['sk','en','de','ru','zh-Hans','ja','hi']:
        p.select_option('#jazyk',lang)
        p.wait_for_function('lang=>saved().nastavenia.jazykRozhrania===lang && valid()',arg=lang)
        for dims in [(320,568),(568,320),(480,320),PHONE[::-1]]:
            size(p,dims)
            p.locator('#uvitanie-byvat').wait_for()
            assert p.evaluate("""lang=>{
              const info=document.getElementById('uvitanie-text');
              const panel=document.getElementById('uvitanie-dom');
              const dock=document.querySelector('.dok-pas .dok').getBoundingClientRect();
              const copy=uvodDomu[lang].bonusHint;
              return !!copy && info.textContent===copy && info.clientHeight>0 &&
                panel.getBoundingClientRect().top>=dock.bottom &&
                (innerWidth<innerHeight || document.getElementById('uvitanie-zacat').offsetTop===
                  document.getElementById('uvitanie-byvat').offsetTop) &&
                info.scrollWidth<=info.clientWidth+1 && info.scrollHeight<=info.clientHeight+1 &&
                ['uvitanie-zacat','uvitanie-byvat'].every(id=>{
                  const b=document.getElementById(id);
                  const {x,y,width,height}=b.getBoundingClientRect();
                  return height>=44 && width>=44 && b===document.elementFromPoint(x+width/2,y+height/2);
                });
            }""",lang),(lang,dims,p.inner_text('#uvitanie-dom'))
            if os.getenv('R2_SHOTS') and lang=='sk' and dims==(568,320) and p.context.browser.browser_type.name=='webkit':
                p.screenshot(path=str(Path(os.environ['R2_SHOTS'])/'H03_Na_sirku.png'))
    print('H03 7 languages, hint and both choices, 4 layouts without overlap',flush=True)


def home(b):
    p=visit(b,PHONE)
    p.tap('[data-akcia=jazyk-sk]')
    p.fill('#vek','8')
    assert p.input_value('#rocnik')=='3'
    p.tap('#vek-form button[type=submit]')
    p.wait_for_function(MAP)
    p.tap('#uvitanie-zacat')
    # One error must leave the new house intact and allow a fresh attempt.
    answer(p,correct=False)
    p.locator('[data-akcia=dalsia]:visible').first.tap()
    assert p.evaluate('city().prvyDom===0')
    ids=[]
    for n in range(10):
        p.locator('#mat-volby .volba-tlacidlo').first.wait_for()
        assert p.inner_text('#krok-postup')==f'{n}/10'
        ids.append(p.evaluate('aktivnaMatematika(saved()).zadanie.idOtazky'))
        answer(p)
        p.wait_for_function('n=>city().prvyDom===n+1 && valid()',arg=n)
    assert len(set(ids))==10
    p.locator('#uvitanie-byvat').wait_for()
    bonus=p.evaluate('saved().cakajuce.bonus.id')
    initial=p.evaluate('saved()')
    assert p.evaluate("city().postaveneDomy.join()==='06'")
    assert p.inner_text('#uvitanie-text').strip()
    print('H01 + H03 fresh profile, 1 error, 10 correct, bonus offered', p.inner_text('#uvitanie-dom'),flush=True)
    p.tap('#uvitanie-byvat')
    p.locator('#interier').wait_for()
    size(p,PHONE[::-1])
    p.tap('#interier [data-akcia=mesto]')
    p.locator('#uvitanie-byvat').wait_for()
    reload_map(p)
    assert p.evaluate('saved().cakajuce.bonus.id')==bonus
    # Go to a different construction site using a genuine map badge.
    size(p,PHONE)
    p.evaluate("""()=>{
      const o=aktivnyOstrov;o.changeZoom(3);
      const g=o.geometry();o.panBy(558-g.x,800-g.y);
    }""")
    p.wait_for_timeout(180)
    xy=p.evaluate("""()=>{
      const o=aktivnyOstrov,g=o.geometry(),a=o.siteLabelFor('TR');
      if(!a)return null;
      const x=g.rect.x+a.x,y=g.rect.y+a.y;
      return document.elementFromPoint(x,y)===document.querySelector('#ostrov canvas')?[x,y]:null;
    }""")
    assert xy, p.evaluate("MestoStavba.ciele(saved()).map(i=>i.id)")
    p.touchscreen.tap(*xy)
    p.locator('#mat-volby .volba-tlacidlo').first.wait_for()
    assert p.evaluate('aktivnaMatematika(saved()).id')==bonus
    answer(p,correct=False)
    p.wait_for_function('!saved().cakajuce.bonus && city().prvyDom==null')
    reload_map(p)
    assert p.evaluate("""valid() && !saved().posledne.bonus.vysledok.spravna && city().postaveneDomy.join()==='06'
        && !city().veci?.length && !city().dom06?.pets?.length""")
    p.close()
    print('H03 visit, rotate, reload, other target, wrong answer: same token, home retained',flush=True)
    # Fork the exact pre-answer profile. Activation is fixture data only.
    expected_rewards={'normal':(1,0,False,0),'activated':(0,1,True,0),
                      'items':(44,0,False,10),'items_active':(44,1,True,0),'full':(44,5,True,10)}
    for variant,(items,pets,claimed,extra) in expected_rewards.items():
        p=visit(b,TABLET if variant=='activated' else PHONE,initial)
        if variant!='normal':
            p.evaluate("""variant=>{
              const s=saved(),pr=s.priebeh,h=HouseRules.home(pr);
              h.activated=variant!=='items';pr.dom06=h;
              if(variant!=='activated'){
                pr.veci=katalogVeciL1.map(i=>i.id);
                if(pr.veci.length!==44)throw Error('item count');
              }
              if(variant==='full'){
                h.pets=['rybicky','skrecok','macka','psik','papagaj'];h.firstPet=true;
              }
              if(!platnyHernyStav(s,7))throw Error('invalid bonus fixture');
              localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
            }""",variant)
            reload_map(p)
        p.tap('#uvitanie-zacat')
        answer(p)
        p.wait_for_function("!saved().cakajuce.bonus && city().prvyDom==null && saved().posledne.bonus.vysledok.spravna")
        rewards="""()=>[city().veci?.length||0,city().dom06?.pets?.length||0,!!city().dom06?.firstPet,city().mince||0]"""
        coins=initial['priebeh'].get('mince',0)
        expected=[items,pets,claimed,coins+extra]
        assert p.evaluate(rewards)==expected,(variant,p.evaluate(rewards),expected)
        reload_map(p)
        assert p.evaluate("""async id=>{
          const before=JSON.stringify(saved());
          const storage=vytvoritUlozenieHry();
          await storage.inicializovat();
          const reply=await storage.potvrditPokus(id,()=>{throw Error('duplicate claim')});
          return reply.vysledok==='opakovane' && JSON.stringify(saved())===before && valid();
        }""",bonus)
        assert p.evaluate(rewards)==expected
        print('H03',variant,expected,'duplicate blocked',flush=True)
        p.close()
    p=visit(b,PHONE,initial)
    bonus_choices(p)
    p.close()


def roads(b):
    maps=runpy.run_path(str(ROOT / 'tests/postavicka-mapa.py'))
    for level in range(1,5):
        state=maps['v02']['profile'](0,0,0,level*3,0,7)
        if level==2:
            state['priebeh']['ozdoby'].update(zahon=True,lavicka=True)
        p=maps['scene'](b,base+'hra/index.html',errors,state,(1100,900))
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        target='F'+str(level)
        stats=p.evaluate("""id=>{
          const m=game.metrics(),roads=m.revealedRoads;
          if(!m.activeParcels.some(x=>x.startsWith(id+'/1/')) ||
             !['east_boulevard','ne_harbor_drop','ne_factory_connector','ne_factory_spine'].every(x=>roads.includes(x)) ||
             roads.includes('lanovka_mountain_road') || roads.includes('north_skyline_10'))
            throw Error(JSON.stringify([id,roads,m.activeParcels]));
          const walker=MestoChodza.create(),step=MESTO_DATA.w/906,f=MESTO_DATA.fountain;
          walker.setStreets(town.streets);
          const anchor=MESTO_DATA.objects[id].anchor;
          let samples=0;
          for(const pt of [anchor,[1360,898]]){
            if(!walker.go(...pt,95,(x,y)=>MestoKresba.visibleStop(town,x,y)))throw Error('No route to '+pt);
            while(walker.pose().target){
              if(++samples>20000)throw Error('Stalled '+id);
              walker.advance(1/40);
              const {x,y}=walker.pose();
              if(!town.streets[Math.floor(y/step)*906+Math.floor(x/step)] ||
                 Math.hypot((x-f.cx)/f.basinRx,(y-f.cy)/f.basinRy)<1)throw Error('Off road '+[x,y]);
            }
            if(Math.hypot(walker.pose().x-pt[0],walker.pose().y-pt[1])>95*MESTO_DATA.w/1672)
              throw Error('Wrong stop '+pt);
          }
          game.walkTo(...anchor,id);
          return {samples,segments:roads.length,distance:Math.hypot(pose().x-anchor[0],pose().y-anchor[1])};
        }""",target)
        print(target,json.dumps(stats),flush=True)
        assert stats['samples'] and stats['distance']<95*2720/1672
        if os.getenv('R2_SHOTS') and level==1 and b.browser_type.name=='chromium':
            p.evaluate("""()=>{game.changeZoom(.90/game.geometry().s);
              const g=game.geometry();game.panBy(1700-g.x,663-g.y);game.paint()}""")
            p.locator('#ostrov canvas').screenshot(path=str(Path(os.environ['R2_SHOTS'])/'R2_Cesta_k_tovarni.png'),scale='css')
        assert p.evaluate('platnyHernyStav(readSave(),7)')
        p.close()


def categories(b):
    v6=runpy.run_path(str(ROOT / 'tests/vlna2-v06.py'))
    nav='.market-categories button'
    for lang in v6['LANGS']:
        p=v6['visit'](b,base+'hra/index.html',errors,lang,True)
        p.tap('#otvor-obchod')
        for dims in [PHONE,*v6['SIZES']]:
            v6['rotate'](p,dims)
            v6['check'](p,nav)
            labels=p.locator(nav+' span').evaluate_all("""els=>els.map(el=>{
              const range=document.createRange(),b=el.closest('button').getBoundingClientRect();
              range.selectNodeContents(el);
              const lines=[...range.getClientRects()];
              return [el.textContent,lines.every(r=>r.left>=b.left-1 && r.right<=b.right+1 &&
                r.top>=b.top-1 && r.bottom<=b.bottom+1 && Math.abs(r.top-lines[0].top)<2)];
            })""")
            print('Shop',lang,dims,labels,flush=True)
            assert len(labels)==4 and all(label and fits for label,fits in labels),(lang,dims,labels)
            if os.getenv('R2_SHOTS') and lang=='sk' and dims==PHONE and b.browser_type.name=='webkit':
                p.screenshot(path=str(Path(os.environ['R2_SHOTS'])/'R2_Obchod.png'))
            for tab in ['cars','character','stadium','town']:
                p.tap('[data-shop-category='+tab+']')
                p.locator('[data-shop-section='+tab+']').wait_for()
                v6['fits'](p,'#mesto-dialog,.market-section,.market-grid article')
        assert p.evaluate('platnyHernyStav(readV7(),7)')
        p.close()


def paths(b):
    # The same v7 profile travels from a phone-sized to a tablet-sized viewport.
    s=common['make_save']('day1')
    s['nastavenia'].update(rocnik=3,vek=8)
    s['priebeh'].update(prvyDom=None,postaveneDomy=['06'],urovenDomu=1)
    s['priebeh']['dom06']['level']=1
    p=visit(b,PHONE,s)
    answered=[]
    for goal,dims in [('01',PHONE),('TR',PHONE[::-1]),('01',TABLET),('TR',TABLET[::-1])]:
        size(p,dims)
        card='[data-ciel="'+goal+'"]'
        school=goal=='TR'
        sub='Prírodoveda' if school else 'Matematika'
        tile=p.locator(card)
        tile.wait_for()
        assert '0/10' in tile.inner_text() if dims in (PHONE,PHONE[::-1]) else '1/10' in tile.inner_text()
        tile.tap()
        p.locator(('#skolska-uloha' if school else '#mat-volby')+' .volba-tlacidlo').first.wait_for()
        assert sub not in p.inner_text('#otazka-nazov')
        p.tap('#otazka-info')
        p.locator('#otazka-pomoc').wait_for()
        assert sub in p.inner_text('#otazka-pomoc'),p.inner_text('#otazka-pomoc')
        p.tap('#otazka-info')
        answered.append(p.evaluate("""school=>school?city().ucivo.prirodoveda.pending.token:
          aktivnaMatematika(saved()).id""",school))
        answer(p,school=school)
        branch='draha' if school else 'domy'
        p.wait_for_function('a=>city().vystavba.partial[a[0]]===a[1]',arg=[branch,1 if dims in (PHONE,PHONE[::-1]) else 2])
        back(p)
        if dims==PHONE[::-1]:
            reload_map(p)
    reload_map(p)
    # Auto-advance can display a new question before a slow Back tap.
    # Require the four actual attempts and allow only still-pending extra tokens.
    assert p.evaluate("""answered=>{
        const s=saved(),p=s.priebeh,h=p.historiaOtazok,seen=h.tail.map(x=>x.token);
        const pending=[s.cakajuce.otazka?.id,p.ucivo.prirodoveda.pending?.token].filter(Boolean);
        return valid() && p.vystavba.partial.domy===2 && p.vystavba.partial.draha===2 &&
          p.mince===520 && new Set(answered).size===4 && answered.every(t=>t && seen.includes(t)) &&
          h.n===seen.length && new Set(seen).size===h.n && seen.every(t=>answered.includes(t)||pending.includes(t));
    }""",answered),p.evaluate('[city().mince,city().historiaOtazok.n]')
    print('H04 both 2/10, +20 coins, 4 answered, history',p.evaluate('city().historiaOtazok.n'),flush=True)
    p.close()


def race_links(b):
    # The mini-game tile and the school return use different navigation handlers.
    s=full()
    s['priebeh']['vystavba']['levels']['TR']=1
    p=visit(b,PHONE,s)
    p.tap('[data-game=TR]')
    for source in ['tile','school']:
        p.wait_for_url('**/preteky/index.html*')
        assert p.url.endswith('/preteky/index.html?v=vlna3-h06-1'),(source,p.url)
        # With no selected car the upgrade card is available before any 3D load.
        p.locator('#track-upgrade').wait_for()
        assert p.evaluate('valid() && K8Pohar.trackLevel(saved())===1')
        print('H06',source,'to',p.url.split('/')[-1],flush=True)
        if source=='tile':
            p.tap('#track-upgrade')
            p.locator('.ucebna-uloha .volba-tlacidlo').first.wait_for()
            p.tap('#otazka-spat')
    p.close()


def race(b):
    s=full()
    p=visit(b,TABLET[::-1],s)
    # Choose the car in the garage rather than populating K5Save.PICK.
    p.tap('[data-game=GAR]')
    p.wait_for_function("document.querySelector('iframe[data-garaz-level]')?.contentWindow?.garazL1View",timeout=45000)
    p.tap('#k5-choose-roadster')
    p.wait_for_url('**/preteky/index.html*')
    assert p.url.endswith('/preteky/index.html?v=vlna3-h06-1'),p.url
    ready="document.body.dataset.k5Ready==='true'"
    p.wait_for_function(ready,timeout=45000)
    p.tap('#start')
    for n in range(10):
        p.wait_for_function("document.body.dataset.k5State==='question'")
        r=p.evaluate('K5Save.get(K5Save.RACE)')
        assert r['index']==n and r['id']=='roadster'
        if n==3:
            size(p,TABLET)
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(ready,timeout=45000)
            assert p.evaluate('valid() && K5Save.get(K5Save.RACE)')==r
            print('H06 GAR to TR, restored question 4/10',flush=True)
        idx=r['questionSnapshot']['items'][n]['correctIndex']
        p.locator('#responses button').nth(idx).tap()
        p.wait_for_function("document.body.dataset.k5State==='feedback'")
        p.tap('#nitro-now')
        p.wait_for_function("phase=>document.body.dataset.k5State===phase",arg='finish' if n==9 else 'between')
        if n!=9:
            p.tap('#next')
    win=p.evaluate('K5Save.get(K5Save.RACE)')
    assert win['award']==500 and p.evaluate('city().mince')==99500,win['award']
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function("document.body.dataset.k5State==='finish'")
    # Check that the actual scene returned with the stored result.
    p.wait_for_function(ready,timeout=45000)
    assert p.evaluate("valid() && K5Save.cupStatus().locked && city().mince===99500 && K5Save.access().reason==='day-locked'")
    assert p.evaluate('K5Save.get(K5Save.RACE)')==win
    p.tap('#race-exit')
    p.wait_for_url('**/hra/index.html*')
    p.wait_for_function(MAP)
    reload_map(p)
    check_return(p)
    assert p.evaluate("""valid() && city().mince===99500 && K5Save.cupStatus().locked &&
        city().vystavba.steps.auto===10 && city().vystavba.levels.TR===5 &&
        city().historiaOtazok.n===10"""),p.evaluate('[city().mince,city().historiaOtazok?.n]')
    print('H06 L5, 10 questions, win once +500, day locked, map reload',flush=True)
    p.close()


def race_early(b):
    # Separate navigation stress from the full, rendered race above. Create a
    # completed round via the real save API without replaying ten animations.
    p=visit(b,TABLET,full())
    p.tap('[data-game=GAR]')
    p.tap('#k5-choose-roadster')
    p.wait_for_url('**/preteky/index.html*')
    p.wait_for_function("document.body.dataset.k5Ready==='true'",timeout=45000)
    win=p.evaluate("""async()=>{
      let r=(await K5Race.request('new')).value;
      for(let i=0;i<10;i++){
        r=(await K5Race.request('answer',r,K5Race.qFor(r).correctIndex)).value;
        r=(await K5Race.request('drive',r,true)).value;
        r=(await K5Race.request('settle',r)).value;
        if(i!==9)r=(await K5Race.request('next',r)).value;
      }
      return r;
    }""")
    assert win['phase']=='finish' and win['award']==500
    url=p.url
    # Hold the responses for the actual competitors' models until pointerdown.
    # A stalled connection must not keep the player on the results screen.
    p.add_init_script("""if(window===top && location.pathname==='/preteky/index.html'){
      const get=window.fetch,delay=Number(new URLSearchParams(location.search).get('delay'));
      let release;
      const gate=new Promise(resolve=>{release=resolve;});
      window.fetch=async(...args)=>{
        const res=await get(...args);
        if(String(args[0]).endsWith('.bin')){
          document.body.dataset.held='yes';
          await gate;
        }
        return res;
      };
      document.addEventListener('pointerdown',e=>{
        if(!e.target.closest('#race-exit'))return;
        sessionStorage.setItem('tapBefore3d',String(document.body.dataset.k5Ready!=='true'));
        if(delay>=0)setTimeout(release,delay);
      });
    }""")
    for delay in (0,30,90,-1):
        p.goto(url+'&delay='+str(delay),wait_until='domcontentloaded')
        p.wait_for_function("document.body.dataset.k5State==='finish' && document.body.dataset.held==='yes'")
        p.evaluate("sessionStorage.removeItem('tapBefore3d')")
        p.tap('#race-exit')
        p.wait_for_url('**/hra/index.html*',wait_until='commit',timeout=3000)
        p.wait_for_function(MAP)
        check_return(p)
        assert p.evaluate("sessionStorage.getItem('tapBefore3d')==='true'")
        assert p.evaluate("K5Save.cupStatus().locked && city().mince===99500 && K5Save.get(K5Save.RACE)")==win
        print('H06 exit before 3D, model delay:',delay if delay>=0 else 'stalled',flush=True)
    p.close()


def football(b):
    fb=runpy.run_path(str(ROOT / 'tests/futbal-dotyk.py'))
    p=visit(b,PHONE,full())
    # Same deterministic kickoff and accelerated match clock as futbal-dotyk.
    # Do not replace questions, answers, drawing, persistence or settlement.
    def clock(name, replacements):
        code=(ROOT/'futbal'/name).read_text()
        for before,after in replacements:
            assert code.count(before)==1
            code=code.replace(before,after)
        p.route('**/futbal/'+name+'*',lambda r:r.fulfill(content_type='application/javascript',body=code))
    clock('vstup.mjs',[('seed=crypto.getRandomValues(new Uint32Array(1))[0]','seed=672933825')])
    clock('host.mjs',[('function frame(now){','function frame(now){raf=0;return;'),
          ('OWNERS.set(root,api);','OWNERS.set(root,api);window.tick=ms=>commit({type:"advance",roundId:state.roundId,revision:state.revision,ms});')])
    f=fb['enter'](p)
    f.tap('#team-start')
    f.wait_for_function("window.tick && document.querySelector('#football').dataset.phase==='play'")
    assert f.evaluate('tick(5000)')
    before=fb['state'](p)
    assert before['phase']=='question'
    reload_map(p)
    size(p,PHONE[::-1])
    f=fb['enter'](p)
    f.tap('#team-resume')
    f.wait_for_function("window.tick && document.querySelector('#football').dataset.phase==='question'")
    assert fb['state'](p)==before
    print('H06 football restored same penalty at',before['elapsedMs'],flush=True)
    for _ in range(65):
        s=fb['state'](p)
        phase=s['phase']
        if phase=='finished':
            break
        if phase=='play':
            assert f.evaluate('tick(120000)')
        else:
            idx=s['pending']['question']['correctIndex'] if phase=='question' else 0
            fb['action'](f,idx)
    assert s['phase']=='finished' and s['result']=='win' and s['elapsedMs']==120000,s.get('score')
    assert p.evaluate('valid() && city().mince===99500')
    # Reload on the award screen, then exit by the regular stadium path.
    reload_map(p)
    f=fb['enter'](p)
    assert f.locator('#team-start').is_hidden()
    assert p.evaluate('city().mince===99500 && city().vystavba.steps.stadion===5')
    f.tap('#team-close')
    p.wait_for_selector('iframe[src*="futbal/index"]',state='detached')
    reload_map(p)
    check_return(p)
    assert p.evaluate("city().mince===99500 && city().historiaOtazok.n>0")
    print('H06 football',s['score'],'+500 once, day locked, returned',flush=True)
    p.close()


def industry(b):
    # Reuse the already tested factory layouts. The player runs all four lines.
    s=full()
    s['priebeh'].pop('pristav3d')
    p=visit(b,TABLET,s)
    layouts=(ROOT/'tests/tovarne.cjs').read_text().split('const lines=',1)[1].split('function town(',1)[0]
    p.evaluate("""()=>{
      const R=FactoryRules, s=saved(), assert={ok:value=>{if(!value)throw Error('factory edit')}};
      const lines="""+layouts+"""
      s.priebeh.tovarne3d=Object.fromEntries(R.ids.map(id=>[id,{...example(id),guideSeen:true}]));
      if(!platnyHernyStav(s,7))throw Error('factory fixture');
      localStorage.setItem(K5Save.PROFILE,JSON.stringify(s));
    }""")
    reload_map(p)
    for i,ident in enumerate(['F1','F2','F3','F4']):
        if i==2:
            size(p,TABLET[::-1])
        p.tap('[data-game='+ident+']')
        p.wait_for_selector('.fw-host canvas')
        p.tap('.fw-dialog [data-action=run]')
        p.wait_for_function('id=>!!city().tovarne3d[id].active',arg=ident,timeout=40000)
        p.tap('.fw-close')
        p.locator('.fw-dialog').wait_for(state='detached')
        assert p.evaluate("valid() && city().mince===99000")
        print('H06',ident,'running',flush=True)
    lines=p.evaluate('city().tovarne3d')
    reload_map(p)
    assert p.evaluate('city().tovarne3d')==lines
    # Advance only the wall clock. L5 produces 2+2+4+4 coins in one hour.
    p.clock.set_fixed_time('2026-07-14T11:00:00Z')
    reload_map(p)
    # Separate the town's offline income from the crate's contents.
    p.wait_for_function('city().mince===99010 && city().prijemBudov.earned===10')
    assert p.evaluate("FactoryRules.ids.map(id=>FactoryRules.coins(city(),id,Date.now()))")==[2,2,4,4]
    p.tap('#tovarne-naklad')
    p.wait_for_function('city().mince===99022')
    reload_map(p)
    assert p.evaluate("""city().mince===99022 && document.querySelector('#tovarne-naklad').hidden &&
      FactoryRules.ids.every(id=>city().tovarne3d[id].active && !FactoryRules.coins(city(),id,Date.now()))""")
    print('H06 town +10, 4 active factories +12 once, reload',flush=True)
    size(p,PHONE)
    port(p)
    check_return(p)
    p.close()


def port(p):
    def ready():
        p.wait_for_selector('.port-game[data-busy=false] .pt-world canvas')
    def cmd(a):
        p.locator('[data-pt="'+a+'"]:visible').last.tap()
    def state():
        return p.evaluate('city().pristav3d')
    p.tap('[data-game=pristav]')
    ready()
    for voyage in range(3):
        for i in range(15):
            cmd('hint')
            # Use the same board coordinate system as the real orthographic camera.
            move=p.evaluate("""async()=>{
              const {solve}=await import('./pristav/pohyb.mjs');
              const b=city().pristav3d.round.board,m=solve(b).path[0];
              if(m.kind!=='move')return m.kind;
              const host=document.querySelector('.pt-world'),r=host.getBoundingClientRect();
              const w=host.clientWidth,h=host.clientHeight,n=b.n,c=(n-1)/2;
              const sin=Math.sin(w/h>1.05?1.03:1.13),unit=h/Math.max((n+4.18)*h/w,(n+6.6)*sin+.48);
              return [r.x+w/2+(m.x-c)*unit,r.y+h/2+(m.y-.09-c+1.42)*unit*sin];
            }""")
            if isinstance(move,list):
                p.touchscreen.tap(*move)
            else:
                cmd('send' if move=='exit' else 'turn')
            p.wait_for_function('i=>!city().pristav3d.round || city().pristav3d.round.moves===i+1',arg=i)
            # The last move is saved before the departure animation and receipt.
            ready()
            if not state()['round']:
                break
            if voyage==0 and i==1:
                checkpoint=state()
                reload_map(p)
                size(p,PHONE[::-1])
                p.tap('[data-game=pristav]')
                ready()
                assert state()==checkpoint
                print('H06 port restored after 2 moves',flush=True)
        p.wait_for_selector('.pt-award')
        h=state()
        assert h['count']==h['paid']==voyage+1 and h['anchors']==voyage+1,h
        assert h['receipt']['base']==60 and h['receipt']['bonus']==20
        coins=99022+(voyage+1)*80
        assert p.evaluate('valid() && city().mince')==coins
        if voyage==0:
            reload_map(p)
            p.tap('[data-game=pristav]')
            p.wait_for_selector('.pt-award')
            assert state()==h and p.evaluate('city().mince')==coins
        cmd('next')
        if voyage<2:
            ready()
    p.wait_for_selector('.pt-list')
    assert p.locator('.pt-list button').count()==3
    assert p.evaluate("""()=>[...document.querySelectorAll('.pt-list button')].every(b=>b.innerText.includes('0') && !b.innerText.includes('+'))""")
    cmd('home')
    reload_map(p)
    assert state()==h and h['earned']==240 and p.evaluate("city().mince===99262 && city().vystavba.land.some(a=>a.id==='pristav'&&a.progress===12)")
    print('H06 port 3 x 80 with 4 lines, 3 anchors, training only, reload',flush=True)


def execute():
    global base, errors
    ThreadingHTTPServer.request_queue_size=100
    with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(common['QuietHandler'],directory=str(ROOT))) as server:
        base=f'http://127.0.0.1:{server.server_port}/'
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                for name in os.getenv('BROWSERS','chromium,webkit').split(','):
                    opts=dict(executable_path=os.getenv(name.upper()+'_PATH'))
                    if name=='chromium':
                        opts['args']=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']
                    b=getattr(pw,name).launch(**opts)
                    for case in os.getenv('V3_CASES','home,paths,race,football,industry').split(','):
                        print('START',name,b.version,case,flush=True)
                        errors=[]
                        try:
                            globals()[case](b)
                            assert not errors,errors
                            print('PASS',name,case,'JS/HTTP=0',flush=True)
                        except Exception:
                            print('errors',errors,flush=True)
                            for c in b.contexts:
                                for p in c.pages:
                                    print(p.url,p.locator('body').inner_text(timeout=3000)[:450],flush=True)
                            raise
                    b.close()
        finally:
            server.shutdown()


if __name__=='__main__':
    execute()
