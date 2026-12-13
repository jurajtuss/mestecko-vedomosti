"""python3 tests/zvieratka-izby.py chromium|webkit [output directory]
Each day/night pair uses the very same pose and a temporary v7 profile.
"""
import base64
import json
import sys
from pathlib import Path

from zvieratka_podklady import click, enter, mode, race, srv, sync_playwright

OUT = Path(sys.argv[2]) if len(sys.argv)>2 else None
if OUT:
    OUT.mkdir(exist_ok=True, parents=True)

LANG = ['sk','en','de','ru','zh-Hans','ja','hi']
NAMES = {
    'psik':['Psík','Dog','Hund','Собака','狗','イヌ','कुत्ता'],
    'macka':['Mačička','Cat','Katze','Кошка','猫','ネコ','बिल्ली'],
    'skrecok':['Škrečok','Hamster','Hamster','Хомяк','仓鼠','ハムスター','हैम्स्टर'],
    'papagaj':['Papagáj','Parrot','Papagei','Попугай','鹦鹉','オウム','तोता'],
    'rybicky':['Rybičky v akváriu','Aquarium fish','Aquarienfische','Аквариумные рыбки','观赏鱼','水槽の魚','एक्वेरियम मछली']
}
VIEW = [(390,844),(844,390),(768,1024),(1024,768)]


def shot(p,key):
    if not OUT:
        return
    data=p.evaluate('''() => {
      const c=document.querySelector('#dom-platno'), [l,t,r,b]=testPet.path.zone;
      const w=Math.min(c.width,Math.ceil(Math.max((b-t+40)*16/9,r-l+40)));
      const h=Math.round(w*9/16);
      const x=Math.min(c.width-w,Math.max(0,Math.round((l+r-w)/2)));
      const y=Math.min(c.height-h,Math.max(0,Math.round((t+b-h)/2)));
      const o=document.createElement('canvas');o.width=w;o.height=h;
      const d=o.getContext('2d');d.drawImage(c,-x,-y);
      if(!d.getImageData(w>>1,h>>1,1,1).data[3])throw Error('empty shot');
      return o.toDataURL('image/jpeg',.95).split(',')[1];
    }''')
    (OUT/(key+'.jpg')).write_bytes(base64.b64decode(data))


def current(p):
    return p.evaluate('''() => {
       const a=testPet;
       if(a.fish)return a.fish.map(f=>[f.x,f.y]);
       const y=a.y-({macka:23,psik:47,papagaj:15,skrecok:11})[a.path.id];
       for(const dx of [0,-5,5,-12,12,-20,20])
         for(const dy of [0,-4,4,-10,10])
           if(a.hit(a.x+dx,y+dy))return [[a.x+dx,y+dy]];
       throw Error('missing hit area');
    }''')


def select(p,index,room):
    p.evaluate("i=>document.querySelectorAll('#izba-volba button')[i].click()",index)
    p.wait_for_function('id=>window.testRoom?.id===id',arg=room,polling=15)


def focus(p,name):
    text=p.evaluate("""()=>{
      document.querySelector('#dom-zoznam').click();
      const last=Array.from(document.querySelectorAll('#dom-dialog button')).at(-1);
      last.click();return last.textContent;
    }""")
    assert text==name,(text,name)
    assert p.inner_text('#izba-veci')==name


def lights(p,n):
    p.evaluate('''n=>{window.value=n;document.dispatchEvent(new CustomEvent("mesto:cas",{detail:MestoCas.here()}))}''',n)
    p.wait_for_function("n=>window.lighting===n",arg=n,polling=20)
    assert p.evaluate("testPet===ref && pose()===snapshot"),"pose reset during light change"


def check_room(p,level,full,language):
    pet=p.evaluate('testPet.path.id')
    name=NAMES[pet][LANG.index(language)]
    key='Z%d-%d'%(18+5*list(NAMES).index(pet)+level-1,44 if full else 0)
    if language!='sk':
        focus(p,name)
        assert click(p,*current(p)[0])==name,(language,name)
        return
    assert p.evaluate('testRoom.uroven')==level
    assert p.evaluate('testPet.cell')==0
    # Store every visible pixel to find a formerly occupied, now empty point.
    p.evaluate('''() => {
      const a=testPet,[x,y,w,h]=a.bounds;
      window.old=[];window.ref=a;
      for(let j=y;j<y+h;j+=2)for(let i=x;i<x+w;i+=2)if(a.hit(i,j))old.push([i,j]);
      window.pose=()=>JSON.stringify([a.cell,a.x,a.y,a.angle,a.fish]);
      window.phases=new Set;window.returned=false;window.left=false;
      window.tick=count=>{for(let i=0;i<count;i++){
        step(50);
        phases.add(a.phase);
        if(a.x!==a.path.home[0])left=true;
        if(left&&a.x===a.path.home[0])returned=true;
      }};
      tick(80);window.snapshot=pose();
    }''')
    pts=current(p)
    for pt in pts:
        assert click(p,*pt)==name,(key,pt,name,p.inner_text('#izba-veci'))
    gone=p.evaluate('''()=>{
      const a=testPet;
      const clear=(x,y)=>!a.hit(x,y)&&!a.near(x,y,.10);
      return old.find(([x,y])=>[0,-4,4].every(i=>[0,-4,4].every(j=>clear(x+i,y+j))));
    }''')
    assert gone,(key,'old silhouette')
    assert click(p,*gone)!=name,(key,gone,'stale')
    house=p.evaluate('''()=>{const h=testRoom.zvieratko.domov;return [h.x+h.w*.5,h.y+6]}''')
    assert click(p,*house)=='',(key,'home',house)
    shot(p,key+'-day')
    lights(p,.5);lights(p,1)
    shot(p,key+'-night')
    assert click(p,*pts[0])==name,(key,'night')
    lights(p,0)
    zoom=[]
    for w,h in (VIEW if full else VIEW[:1]):
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate('window.dispatchEvent(new Event("resize"))')
        p.wait_for_timeout(70)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert click(p,*pts[0])==name,(key,w,h,'overview')
        if not p.evaluate("document.getElementById('dom-detail').hidden"):
            p.evaluate("document.getElementById('dom-detail').click()")
            focus(p,name)
            p.wait_for_timeout(70)
            assert click(p,*pts[0])==name,(key,w,h,'zoom')
            p.evaluate("document.getElementById('dom-detail').click()")
            zoom.append(w)
        else:
            focus(p,name)
    p.set_viewport_size(dict(width=390,height=844))
    p.evaluate('window.dispatchEvent(new Event("resize"))')
    p.wait_for_timeout(175)
    result=p.evaluate('''()=>{
      const turns=new Set();
      for(let i=0;i<240;i++){
        tick(1);testPet.fish?.forEach((f,j)=>{if(f.spin)turns.add(j)});
      }
      return {phases:[...phases],returned,turns:turns.size,zone:testPet.path.zone};
    }''')
    if pet=='rybicky':
        assert result['turns']==3
    else:
        assert result['returned'],(key,result)
        assert {'psik':'cuch','macka':'vstan','papagaj':'kridla','skrecok':'cisti'}[pet] in result['phases']
    p.evaluate("document.dispatchEvent(new Event('visibilitychange'));step(60000)")
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_timeout(110)
    p.wait_for_function("testPet.cell===0 && testPet.x===testPet.path.home[0]",polling=20)
    assert click(p,*current(p)[0])==name,(key,'reduced')
    p.emulate_media(reduced_motion='no-preference')
    p.wait_for_timeout(80)
    assert p.evaluate('()=>{tick(65);return pose()!==snapshot}')
    result.update(key=key,zoom=zoom,name=name,former=gone,tap=pts)
    if OUT:
        (OUT/(key+'.json')).write_text(json.dumps(result,ensure_ascii=False))
    print(mode,key,name,'OK',zoom,flush=True)


def suite(b,level,full,language):
    c,p,errs=enter(b,level,'obyvacka',0,lang=language,full=full)
    try:
        p.evaluate('''()=>{const orig=MestoCas.here;window.value=0;
           MestoCas.here=()=>({...orig(),night:value})}''')
        for index,room in enumerate(['obyvacka','detska','spalna','predsien','kuchyna','zahrada']):
            if index and "--fish" in sys.argv:
                break
            if index==(3 if level<3 else 5):
                continue
            if index:
                select(p,index,room)
            check_room(p,level,full,language)
        assert not errs,errs
        print('PASS',mode,level,full,language,flush=True)
    finally:
        c.close()


with sync_playwright() as pw:
    b=pw.webkit.launch() if mode=='webkit' else race.boot(pw)
    try:
        for level in ([] if '--languages' in sys.argv else range(1,6)):
            for full in [True,False]:
                suite(b,level,full,'sk')
        for lang in ([] if '--fish' in sys.argv else LANG[1:]):
            suite(b,2,True,lang)
    finally:
        b.close()
        srv.shutdown()
