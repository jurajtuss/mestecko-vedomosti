"""Fresh first-house playthrough and screen-space checks on a disposable v7 save."""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright


class Games(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# The 2K renderer draws a single scene at the current camera scale. Observe
# that draw in the visible viewport, including the device pixel ratio.
PROBE = """()=>{
  window.readSave=()=>JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
  const c=document.querySelector('#ostrov canvas').getContext('2d'), draw=c.drawImage;
  const part=MESTO_DATA.parts['06/1/body'];
  c.drawImage=function(...args){
    const [image,sx,sy,sw,sh,dx,dy,dw,dh]=args;
    if(image===aktivnyOstrov.snapshot() && sw && sh){
      const m=c.getTransform(),r=c.canvas.getBoundingClientRect();
      const X=x=>r.left+(m.a*(dx+(x-sx)*dw/sw)+m.e)*r.width/c.canvas.width;
      const Y=y=>r.top+(m.d*(dy+(y-sy)*dh/sh)+m.f)*r.height/c.canvas.height;
      window.plot=[X(part.x),Y(part.y),X(part.x+part.w),Y(part.y+part.h)];
    }
    return draw.apply(this,args);
  };
  window.homePixels=()=>{
    const c=aktivnyOstrov.snapshot().getContext('2d');
    return c.getImageData(part.x,part.y,part.w,part.h).data;
  };
  window.atStep=n=>{
    const files=aktivnyOstrov.metrics().usedWebPs;
    const frames=files.filter(f=>f.startsWith('parcels/06_B'));
    return !document.querySelector('#ostrov canvas[aria-busy=true]') &&
      files.includes('parcels/06_Site.webp')===(n<10) &&
      files.includes('parcels/06_L1.webp')===(n===10) &&
      files.includes('parcels/06_Ground.webp')===(n>0 && n<10) &&
      (n===0 || n===10 ? !frames.length : frames.length===1 && frames[0]==='parcels/06_B0'+n+'.webp');
  };
  window.visiblePlot=()=>{
    if(!window.plot)return false;
    const [l,t,r,b]=plot, q=document.querySelector('#otazkovy-dialog');
    const card=q.getBoundingClientRect(), map=document.querySelector('#ostrov canvas').getBoundingClientRect();
    return q.open && q.scrollWidth<=q.clientWidth+1 &&
      l>map.left && t>map.top && r<map.right && b<map.bottom &&
      (r<card.left || b<card.top);
  };
  aktivnyOstrov.paint();
}"""


def attach(p):
    p.wait_for_function("window.aktivnyOstrov?.snapshot()?.width>0 && MestoKresba.dressed({})")
    p.evaluate(PROBE)


def ask(p):
    if not p.locator("#otazkovy-dialog").is_visible():
        p.locator("#uvitanie-zacat").tap()
    p.locator("#mat-volby button").first.wait_for()
    p.wait_for_function("visiblePlot()")


def check(p, n):
    p.wait_for_function("""n=>readSave().priebeh.prvyDom===n && platnyHernyStav(readSave(),7) &&
        visiblePlot() && document.querySelector('#krok-postup').textContent===n+'/10' &&
        atStep(n)""", arg=n)
    assert p.evaluate("""()=>{
      const q=document.querySelector('#otazkovy-dialog').getBoundingClientRect();
      const buttons=[...document.querySelectorAll('#mat-volby button')];
      return buttons.length===4 && buttons.every(el=>{
        const b=el.getBoundingClientRect();
        return b.top>=q.top && b.height>=44 && b.bottom<=q.bottom && b.left>=q.left && b.right<=q.right;
      });
    }""")


def answer(p, correct=True):
    expected = p.evaluate("aktivnaMatematika(readSave()).zadanie.spravnaOdpoved")
    for btn in p.locator("#mat-volby button").all():
        if (btn.locator("span").last.inner_text().strip() == expected) == correct:
            btn.tap()
            return
    raise AssertionError((expected, p.locator("#mat-volby").inner_text()))


def test(browser, base):
    errors = []
    p = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, device_scale_factor=2,
                         locale="sk-SK", timezone_id="Europe/Bratislava")
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    p.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p.set_default_timeout(18000)
    p.clock.set_fixed_time("2026-12-14T11:00:00Z")
    p.goto(base + "hra/index.html")
    p.locator('[data-akcia="jazyk-sk"]').tap()
    p.locator("#vek").fill("6")
    p.locator('#vek-form button[type=submit]').tap()
    p.locator("#uvitanie-zacat").wait_for()
    attach(p)
    ask(p)
    for n in range(10):
        check(p, n)
        if n == 4:
            p.evaluate("window.beforeError=homePixels()")
            answer(p, False)
            p.locator('[data-akcia="dalsia"]:visible').first.wait_for()
            p.wait_for_timeout(160)
            assert p.evaluate("visiblePlot() && atStep(4) && readSave().priebeh.prvyDom===4 && homePixels().every((v,i)=>v===beforeError[i])")
            p.locator('[data-akcia="dalsia"]:visible').first.tap()
            ask(p)
        if n == 6:
            qid = p.evaluate("readSave().cakajuce.otazka.id")
            pixels = p.evaluate("Array.from(homePixels())")
            p.reload()
            attach(p)
            ask(p)
            p.wait_for_function("atStep(6)")
            assert pixels == p.evaluate("Array.from(homePixels())")
            assert p.evaluate("readSave().cakajuce.otazka.id") == qid
            p.locator("#otazka-spat").tap()
            p.locator("#uvitanie-zacat").wait_for()
            p.evaluate("aktivnyOstrov.changeZoom(.28)")
            ask(p)
            for w, h in [(320,568),(568,320),(844,390),(768,1024),(1024,768),(1280,780),(390,844)]:
                p.set_viewport_size({"width": w, "height": h})
                p.wait_for_timeout(170)
                check(p, n)
                p.locator("#otazka-info").tap()
                p.wait_for_timeout(100)
                assert p.evaluate("visiblePlot()"), (w, h)
                p.locator("#otazka-info").tap()
        p.evaluate("window.oldStage=homePixels()")
        answer(p)
        p.wait_for_function("n=>readSave().priebeh.prvyDom===n && atStep(n)", arg=n+1)
        assert p.evaluate("homePixels().filter((v,i)=>Math.abs(v-oldStage[i])>12).length>300"), n
        if n < 9:
            ask(p)
    p.locator("#uvitanie-byvat").wait_for()
    assert p.evaluate("""readSave().priebeh.prvyDom===10 && readSave().cakajuce.bonus &&
      readSave().priebeh.postaveneDomy.join()==='06' && platnyHernyStav(readSave(),7)""")
    p.locator("#uvitanie-zacat").tap()
    p.locator("#mat-volby button").first.wait_for()
    answer(p)
    p.wait_for_function("readSave().priebeh.prvyDom==null && !readSave().cakajuce.bonus")
    assert p.evaluate("platnyHernyStav(readSave(),7) && !document.body.dataset.prvyDom")
    assert p.evaluate("aktivnyOstrov.metrics().peakBitmapRamMiB < 65")
    assert not errors, errors
    p.context.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Games, directory=str(root)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            for engine in os.getenv("BROWSERS", "chromium").split(","):
                opts = dict(executable_path=os.getenv("WEBKIT_PATH")) if engine == "webkit" else dict(executable_path=os.getenv("CHROMIUM_PATH"),
                                                          args=["--no-sandbox", "--disable-dev-shm-usage"])
                b = getattr(pw, engine).launch(**opts)
                try:
                    test(b, f"http://127.0.0.1:{server.server_port}/")
                    print("PASS", engine, b.version)
                finally:
                    b.close()
    finally:
        server.shutdown()
