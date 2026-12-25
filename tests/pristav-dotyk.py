"""Run with python tests/pristav-dotyk.py, Playwright and Chromium (or CHROMIUM_PATH)."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class LocalGame(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def test_port(browser, url):
    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True,
                                  is_mobile=True, reduced_motion="reduce")
    # Keep tests local and out of public visitor analytics.
    context.route("https://gc.zgo.at/**", lambda route: route.fulfill(body="", content_type="application/javascript"))
    errors = []
    page = context.new_page()
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(12000)
    page.goto(url)
    page.evaluate("""() => {
      const s=novyHernyStav(), p=s.priebeh;
      Object.assign(s.nastavenia,{jazyk:'sk', jazykRozhrania:'sk',rocnik:3,vek:8,zvolenyJazyk:true,zvuk:false});
      const town=MestoStavba.city(p);
      Object.assign(town.steps,{tovarne:28,domy:10});
      town.land.push({id:'pristav',progress:11,paid:true});
      Object.assign(p,{mince:546,vystavba:town});
      localStorage.setItem('mestecko-vedomosti-stav',JSON.stringify(s));
    }""")
    def show_minigames():
        tab = page.locator('[data-pata-tab="minihry"]')
        tab.wait_for(state="visible")
        if tab.get_attribute("aria-selected") != "true":
            tab.tap()
        page.wait_for_selector(".mini-tile")

    page.reload()
    show_minigames()
    assert page.locator('[data-game=pristav]').count() == 0
    page.evaluate("""() => {
      const key='mestecko-vedomosti-stav', s=JSON.parse(localStorage.getItem(key));
      s.priebeh.vystavba.land[0].progress=12;
      if (!platnyHernyStav(s,7)) throw Error('v7');
      localStorage.setItem(key,JSON.stringify(s));
    }""")
    page.reload()
    show_minigames()
    page.locator('[data-game=pristav]').tap()

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')).priebeh.pristav3d")

    def ready():
        page.wait_for_selector('.port-game[data-busy=false] .pt-world canvas')

    def cmd(name):
        page.locator('[data-pt="' + name + '"]:visible').last.tap()
        if name == "undo":
            page.wait_for_function(
                "() => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')).priebeh.pristav3d.round.moves === 0"
            )
        ready()

    ready()
    initial = state()["round"]
    # Independent hit test using the two ends of the vertical lane, including the boundary.
    session = context.new_cdp_session(page)
    rect = page.locator(".pt-world").bounding_box()
    unit = rect["width"] / 9.18
    x = rect["x"] + rect["width"] / 2 + unit * 2
    y = rect["y"] + rect["height"] / 2 + unit
    for travel, loaded in [(1.81, []), (2.65, [3])]:
        for phase, fraction in [("touchStart", 0), ("touchMove", .55), ("touchEnd", 1)]:
            if phase == "touchEnd":
                session.send("Input.dispatchTouchEvent", {"type": "touchMove",
                             "touchPoints": [{"x": x, "y": y - travel * unit}]})
            session.send("Input.dispatchTouchEvent", {"type": phase, "touchPoints":
                         [] if phase == "touchEnd" else [{"x": x, "y": y - travel * unit * fraction}]})
        page.wait_for_function(
            "() => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')).priebeh.pristav3d.round.moves === 1 && "
            "document.querySelector('.port-game')?.dataset.busy === 'false' && "
            "!document.querySelector('[data-pt=undo]')?.disabled"
        )
        ready()
        r = state()["round"]
        assert r["moves"] == 1 and r["loaded"] == loaded
        if not loaded:
            assert r["board"]["trucks"][3]["y"] == 0
        cmd("undo")
        assert state()["round"] == initial
    print("PASS 11/12, old v7, edge stop vs exit, undo")
    for number in range(4):
        cmd("hint")
        assert state()["round"]["moves"] == number
        cmd("send")
        if number == 1:
            before = state()
            page.reload()
            page.wait_for_function('window.aktivnyOstrov?.selectableObjects().some(v=>v.id==="pristav")')
            page.evaluate("aktivnyOstrov.selectObject('pristav')")
            ready()
            assert state() == before
    h = state()
    assert h["receipt"]["award"] == 60 and h["receipt"]["anchor"] and h["count"] == 1
    page.locator('[data-pt=home]').tap()
    show_minigames()
    page.reload()
    show_minigames()
    page.locator('[data-game=pristav]').tap()
    page.wait_for_selector('.pt-award')
    assert state() == h
    assert not errors, errors
    context.close()
    print("PASS free hint, both entry points, resume, one payout and anchor")


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    ThreadingHTTPServer.request_queue_size = 100
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(LocalGame, directory=root)) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                    args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
                test_port(browser, f"http://127.0.0.1:{http.server_port}/hra/index.html")
                browser.close()
        finally:
            http.shutdown()
