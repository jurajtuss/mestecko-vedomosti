"""Run from the root with chromium or webkit, using a temporary profile."""
import re
from zvieratka_podklady import cases, click, enter, mode, race, srv, sync_playwright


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
def parent_test(b):
 # Use only the temporary local profile. No real activation code or real parent data.
 c,p,errs=enter(b,2,'detska',1)
 p.goto(race.BASE+'hra/index.html',wait_until='domcontentloaded')
 p.wait_for_selector('[data-akcia=moj-dom]',state='attached')
 p.evaluate("document.getElementById('otvor-rodic').click()")
 def state():
  return p.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.dom06")
 initial=state()
 assert initial['activated'] and initial['firstPet']
 p.wait_for_function("document.querySelectorAll('#rodic-dialog input[type=number]').length===2")
 p.evaluate("""()=>{
   const dlg=document.getElementById('rodic-dialog');
   for(const input of dlg.querySelectorAll('input[type=number]')){
     const [a,op,b]=input.parentElement.textContent.trim().split(' ');
     input.value=op==='×'?Number(a)*Number(b):Number(a)-Number(b);
   }
   dlg.querySelector('form').requestSubmit();
 }""")
 def button(txt):
  p.get_by_role('button',name=re.compile(r'^(?:\S+\s+)?' + re.escape(txt) + r'$')).click(timeout=10000)
 for i in [0,1]:
  if i:button('Spravovať PIN')
  p.wait_for_function("document.querySelectorAll('#rodic-dialog input[type=password]').length===2")
  p.evaluate("""value=>{const dlg=document.getElementById('rodic-dialog');
    for(const input of dlg.querySelectorAll('input[type=password]'))input.value=value;
    dlg.querySelector('form').requestSubmit()}""",str(1000+i))
  p.wait_for_function("document.getElementById('rodic-dialog').textContent.includes('Kód zvieratiek je aktívny.')")
  assert state()==initial and not p.get_by_role('button',name='Aktivovať kód',exact=True).count()
 button('Spravovať PIN');button('Zrušiť PIN');button('Potvrdiť zrušenie')
 p.wait_for_function("!document.getElementById('rodic-dialog').open")
 assert state()==initial and p.evaluate("JSON.parse(localStorage.getItem(KLUC_ULOZENIA_HRY)).priebeh.rodic.pin===null")
 assert not errs,errs
 print('PASS',mode,'set, change, remove PIN and preserve activation + pets + first reward flag')
 c.close()


with sync_playwright() as pw:
 b=pw.webkit.launch() if mode=='webkit' else race.boot(pw)
 try:
  parent_test(b)
  for case in cases:test(b,case)
  c,p,errs=enter(b,*cases[0],owned=False)
  assert not p.evaluate('!!window.testPet') and not click(p,500,758)
  p.evaluate("document.getElementById('dom-zoznam').click()")
  assert 'Psík' not in p.inner_text('#dom-dialog')
  assert not p.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('/dom/animacia/'))")
  assert not errs,errs
  print('PASS',mode,'inactive profile, room opens without an atlas',flush=True)
  c.close()
 finally:b.close();srv.shutdown()
