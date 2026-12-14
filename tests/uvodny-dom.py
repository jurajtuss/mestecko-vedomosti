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


# Observe the transform of the actual canvas draw, including device pixel ratio.
PROBE = """()=>{
  window.readSave=()=>JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
  const draw=MestoUvodnyDom.draw;
  MestoUvodnyDom.draw=(c,sheet,x,y)=>{
    const m=c.getTransform(),r=c.canvas.getBoundingClientRect();
    if(r.width){
      const X=dx=>r.left+(m.a*(x+dx)+m.e)*r.width/c.canvas.width;
      const Y=dy=>r.top+(m.d*(y+dy)+m.f)*r.height/c.canvas.height;
      window.plot=[X(-48),Y(-36),X(48),Y(8)];
      window.art=sheet;
    }
    draw(c,sheet,x,y);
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
        !document.querySelector('#ostrov canvas[aria-busy=true]')""", arg=n)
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
    p = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                         locale="sk-SK", timezone_id="Europe/Bratislava")
    p.on("pageerror", lambda e: errors.append(str(e)))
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
            p.evaluate("window.beforeError=art.toDataURL()")
            answer(p, False)
            p.locator('[data-akcia="dalsia"]:visible').first.wait_for()
            p.wait_for_timeout(160)
            assert p.evaluate("visiblePlot() && readSave().priebeh.prvyDom===4 && art.toDataURL()===beforeError")
            p.locator('[data-akcia="dalsia"]:visible').first.tap()
            ask(p)
        if n == 6:
            qid = p.evaluate("readSave().cakajuce.otazka.id")
            p.reload()
            attach(p)
            ask(p)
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
        p.evaluate("window.oldStage=art")
        answer(p)
        if n < 9:
            p.wait_for_function("""n=>readSave().priebeh.prvyDom===n && art!==oldStage && visiblePlot()""", arg=n+1)
            ask(p)
    p.locator("#uvitanie-byvat").wait_for()
    assert p.evaluate("""readSave().priebeh.prvyDom===10 && readSave().cakajuce.bonus &&
      readSave().priebeh.postaveneDomy.join()==='06' && platnyHernyStav(readSave(),7)""")
    p.locator("#uvitanie-zacat").tap()
    p.locator("#mat-volby button").first.wait_for()
    answer(p)
    p.wait_for_function("readSave().priebeh.prvyDom==null && !readSave().cakajuce.bonus")
    assert p.evaluate("platnyHernyStav(readSave(),7) && !document.body.dataset.prvyDom")
    assert not errors, errors
    p.context.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Games, directory=str(root)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            for engine in os.getenv("BROWSERS", "chromium").split(","):
                opts = {} if engine == "webkit" else dict(executable_path=os.getenv("CHROMIUM_PATH"),
                                                          args=["--no-sandbox", "--disable-dev-shm-usage"])
                b = getattr(pw, engine).launch(**opts)
                try:
                    test(b, f"http://127.0.0.1:{server.server_port}/")
                    print("PASS", engine, b.version)
                finally:
                    b.close()
    finally:
        server.shutdown()
