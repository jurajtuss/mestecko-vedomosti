"""Delay the atlas while the real room and its tap targets must remain available."""
from zvieratka_podklady import click, enter, mode, race, srv, sync_playwright


def slow_room(b,case):
    c,p,errors=enter(b,2,'detska',1)
    held=[]
    p.route("**/dom/animacia/psik.webp*",lambda route:held.append(route))
    p.evaluate("""() => {
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(...args){
        if(this.canvas.id==='dom-platno' && args[0].src?.includes('/zahrada/psik-pohyb.webp'))
          window.staticDog=true;
        return draw.apply(this,args);
      };
      window.choose=i=>document.querySelectorAll('#izba-volba button')[i].click();
      choose(5);
    }""")
    p.wait_for_function('window.staticDog',polling=20,timeout=6000)
    p.wait_for_timeout(150)
    assert held and click(p,500,758)=='Psík'
    if case=='delay':
        p.wait_for_timeout(3000)
        assert click(p,500,758)=='Psík'
    if case=='stale':
        p.evaluate('()=>{for(const i of [1,4,0,3,1,2])choose(i)}')
        p.wait_for_function('testRoom.id==="spalna"',polling=20)
    if case=='refused':
        held[0].abort()
        p.wait_for_timeout(200)
        assert click(p,500,758)=='Psík'
        errors[:]=[e for e in errors if 'Failed to load resource' not in str(e)]
    else:
        held[0].fulfill(path=race.ROOT/'hra/dom/animacia/psik.webp',content_type='image/webp')
        if case=='delay':
            p.wait_for_function('testRoom.id==="zahrada"',polling=20)
            p.evaluate('()=>{for(let i=0;i<80;i++)step(50)}')
            x,y=p.evaluate('[testPet.x,testPet.y]')
            assert x<450 and click(p,x,y-47)=='Psík' and click(p,500,758)==''
        else:
            p.wait_for_timeout(300)
            p.evaluate('step(50)')
            assert p.evaluate('testRoom.id')=='spalna'
            assert click(p,1097,830)=='Mačička'
    assert not errors,errors
    c.close()
    print('PASS',mode,case,flush=True)


with sync_playwright() as pw:
    b=pw.webkit.launch() if mode=='webkit' else race.boot(pw)
    try:
        for case in ['delay','refused','stale']:
            slow_room(b,case)
    finally:
        b.close()
        srv.shutdown()
