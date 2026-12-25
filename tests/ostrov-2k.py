"""Native 2K island end-to-end regression suite (disposable local v7 saves, 0 live data).
Run: BROWSERS=chromium,webkit python3 tests/ostrov-2k.py
Day 1, January fallback, 71/71 winter night, 8 walker routes and Z08 mobile
shop paints, touch, reduced motion and sound. MiB estimates tracked bitmaps only.
"""
import functools
import http.server
import json
import os
from pathlib import Path
import runpy
import threading

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(mode="full71", seasons=None, noc=True):
    base = {
        "verzia": 7, "revizia": 19,
        "nastavenia": {"jazyk": "sk", "jazykRozhrania": "sk", "zvuk": False, "zvolenyJazyk": True, "vek": 9, "rocnik": 4},
        "odpovedK02": None,
        "cakajuce": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "posledne": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
    }
    if mode == "day1":
        base["priebeh"] = {
            "mince": 500, "hviezdy": 0, "prvyDom": 0, "postaveneDomy": [],
            "mesto": {"meno": "Test", "farba": None},
            "dom06": {"level": 0, "pets": [], "activated": False, "firstPet": False, "bought": {}, "paint": {}},
            "urovenDomu": 0, "ozdoby": {},
            "vystavba": {
                "steps": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
                "partial": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
                "district": {"sever": 1, "juhozapad": 1, "juhovychod": 1},
                "levels": {}, "land": [], "carUp": 0, "permitsUsed": 0, "vouchersUsed": 0, "grade": "lower",
                "tasks": {"math": 0, "factory": 0, "chemistry": 0, "repeats": 0, "fixes": 0, "streak": 0, "runs": 0, "badges": []},
                "subjects": {},
            },
        }
        return base
    postavene = ["06"] + [f"{i:02d}" for i in range(1, 31) if i != 6]
    ozdoby = {k: True for k in ["raketa", "lanovka", "plaz", "balon", "ovocny_strom", "socha", "lampa", "fontana", "zahon", "lavicka"]}
    if noc:
        ozdoby["noc"] = True
    for s in (seasons or []):
        ozdoby[s] = True
    base["priebeh"] = {
        "mince": 99000, "hviezdy": 1200, "prvyDom": None, "postaveneDomy": postavene,
        "mesto": {"meno": "Test 71", "farba": None},
        "dom06": {"level": 5, "pets": [], "activated": False, "firstPet": False, "bought": {}, "paint": {}},
        "urovenDomu": 5, "ozdoby": ozdoby, "pristav3d": {"ship": 2},
        "vystavba": {
            "steps": {"domy": 33, "auto": 10, "draha": 10, "tovarne": 12, "stadion": 5},
            "partial": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
            "district": {"sever": 5, "juhozapad": 5, "juhovychod": 5},
            "levels": {"GAR": 5, "TR": 5, "F1": 5, "F2": 5, "F3": 5, "F4": 5, "STD": 5},
            "land": [{"id": eid, "progress": 12, "paid": True} for eid in ("okruh", "breh", "pristav", "trening")],
            "carUp": 0, "permitsUsed": 0, "vouchersUsed": 0, "grade": "lower",
            "tasks": {"math": 250, "factory": 250, "chemistry": 150, "repeats": 0, "fixes": 0, "streak": 0, "runs": 0, "badges": []},
            "subjects": {},
        },
    }
    return base


def open_page(browser, url, iso_date, save_obj, errors, viewport=(1280, 760), dpr=1, is_mobile=False):
    ctx = browser.new_context(viewport={"width": viewport[0], "height": viewport[1]}, device_scale_factor=dpr, is_mobile=is_mobile, has_touch=is_mobile)
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None)
    p.route("https://**/*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
    p.add_init_script(f"""(() => {{
      const OrigDate = Date, fixed = new OrigDate({json.dumps(iso_date)});
      class MockDate extends OrigDate {{
        constructor(...a) {{ super(...(a.length ? a : [fixed.getTime()])); }}
        static now() {{ return fixed.getTime(); }}
      }}
      window.Date = MockDate;
    }})();""")
    p.goto(url, wait_until="domcontentloaded")
    p.evaluate(f"localStorage.setItem('mestecko-vedomosti-stav', {json.dumps(json.dumps(save_obj))});")
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function("() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')", timeout=20000)
    p.wait_for_timeout(300)
    return ctx, p


def sound(p):
    # Observe the actual audio objects and native playback events. In particular,
    # a play() call alone doesn't prove the previous cue was allowed to finish.
    p.evaluate("""()=>{
      const original=HTMLMediaElement.prototype.play;
      window.audio=new Map();window.plays=[];window.ended=[];
      HTMLMediaElement.prototype.play=function(...args){
        const key=this.src.split('/').pop().split('.')[0];
        if(!audio.has(key))this.addEventListener('ended',()=>ended.push(key));
        else if(this!==audio.get(key))throw Error('New voice for '+key);
        audio.set(key,this);plays.push(key);
        return original.apply(this,args);
      };
      window.cue=id=>document.dispatchEvent(new CustomEvent('mesto:zvuk',{detail:id}));
      window.stopped=()=>[...audio].every(([id,a])=>a.paused && (id==='hudba'||a.currentTime===0));
      window.restorePlayer=()=>{HTMLMediaElement.prototype.play=original};
    }""")
    assert p.evaluate("cue('vyhra');plays.length===0 && !readV7().nastavenia.zvuk")
    p.tap('#zvuk')
    p.wait_for_function("readV7().nastavenia.zvuk && audio.get('hudba')?.currentTime>0")
    for cue in ['spravne', 'stavba', 'vec']:
        p.evaluate("id=>{ended.length=0;cue(id)}", cue)
        p.wait_for_function("id=>audio.get(id)?.currentTime>0", arg=cue)
        p.evaluate("cue('vyhra');cue('vyhra')")
        assert p.evaluate("id=>!audio.get(id).paused && !audio.get('vyhra').paused", cue)
        p.wait_for_function("ended.length===2", timeout=4000)
        assert p.evaluate("ended") == [cue, 'vyhra']
    # Simulate the visibility event without changing the saved setting.
    assert p.evaluate("""()=>{
      cue('chyba');cue('vyhra');
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
      const count=plays.length;
      cue('vec');
      const ok=stopped() && plays.length===count;
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
      return ok && readV7().nastavenia.zvuk;
    }""")
    p.wait_for_function("!audio.get('hudba').paused")
    p.evaluate("cue('stavba');cue('vyhra')")
    p.wait_for_function("audio.get('stavba').currentTime>0 && audio.get('vyhra').currentTime>0")
    p.tap('#zvuk')
    p.wait_for_function("!readV7().nastavenia.zvuk && stopped()")
    assert p.evaluate("""()=>{
      const count=plays.length;
      for(const id of ['spravne','chyba','stavba','vec','vyhra'])cue(id);
      restorePlayer();
      return plays.length===count && audio.size===6 && stopped() && platnyHernyStav(readV7(),7);
    }""")
    print('PASS audio: 3 complete pairs, hidden, mute, no restart', flush=True)


def touch(p):
    p.evaluate("""()=>{
      const o=aktivnyOstrov;
      o.changeZoom(5);
      const g=o.geometry();o.panBy(1360-g.x,852-g.y);
      window.pose=()=>o.metrics().walkerPose;
      window.pixels=()=>document.querySelector('#ostrov canvas').toDataURL();
      const draw=MestoKresba.draw;
      MestoKresba.draw=function(...args){
        window.reduced=args[3];
        return draw.apply(this,args);
      };
    }""")
    def tap(x):
        point = p.evaluate("""wx=>{
          const g=aktivnyOstrov.geometry(),x=g.rect.x+g.cw/2+(wx-g.x)*g.s,y=g.rect.y+g.ch/2+(890-g.y)*g.s;
          if(document.elementFromPoint(x,y)!==document.querySelector('#ostrov canvas'))throw Error('Covered plaza');
          return [x,y];
        }""", x)
        p.touchscreen.tap(*point)

    p.emulate_media(reduced_motion='reduce')
    p.wait_for_function("window.reduced===true")
    # Start clear of the character's touch target at the centre of the square.
    tap(1300)
    p.wait_for_function("!pose().target && pose().x<1310")
    tap(1326)
    p.wait_for_function("!pose().target && Math.abs(pose().x-1326)<3")
    p.wait_for_timeout(120)
    p.evaluate("window.before=pixels()")
    p.wait_for_timeout(250)
    assert p.evaluate("before===pixels()")
    p.emulate_media(reduced_motion='no-preference')
    p.wait_for_function("window.reduced===false")
    tap(1394)
    p.wait_for_function("pose().walking && pose().x>1333 && pose().x<1387")
    p.wait_for_function("!pose().target && !pose().turning")
    assert p.evaluate("Math.abs(pose().x-1394)<3 && before!==pixels()")


def mobile(browser, url, name):
    # Reuse V07's real colour purchase and astronaut costume toggles. Keep
    # pixel reads, audio probes and reduced motion outside the timed interval.
    shop = runpy.run_path(str(ROOT / 'tests/vlna2-v07.py'))
    for size, winter in [((390, 844), True), ((844, 390), False)]:
        errors = dict(js=[], http=[])
        p = shop['visit'](browser, url, size, winter, errors)
        stats = shop['measure'](p)
        print(name, browser.version, size, 'Z08 shop, tracked bitmaps only',
              json.dumps(dict(stats, avgFps=stats['fps'])), flush=True)
        assert stats['frames'] > 1 and stats['fps'] >= 30 and stats['maxFrameGapMs'] > 0, stats
        assert stats['peakMiB'] < 95.0, stats
        p.tap('#extra-close')
        touch(p)
        if winter:
            sound(p)
        shop['check_save'](p, 94950, '#99bddb', True)
        p.close()
        assert not any(errors.values()), errors
        print('PASS reduced motion, touch, muted v7, errors=0', flush=True)


def main():
    from playwright.sync_api import sync_playwright

    http.server.ThreadingHTTPServer.request_queue_size = 100
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{httpd.server_port}/hra/index.html"
    errors = []
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
            # 1. Day 1: 0 side roads
            c1, p1 = open_page(b, url, "2026-07-15T12:00:00", make_save("day1"), errors)
            m1 = p1.evaluate("() => window.aktivnyOstrov.metrics()")
            assert m1["v2k"] and len(m1["revealedRoads"]) == 0 and len(m1["revealedPlazas"]) == 0, m1
            c1.close()

            # 2. Calendar fallback: January without 'zima' owned stays 'leto'
            c2, p2 = open_page(b, url, "2026-01-15T12:00:00", make_save("full71", seasons=[]), errors)
            m2 = p2.evaluate("() => window.aktivnyOstrov.metrics()")
            assert m2["season"] == "leto", m2["season"]
            assert "shop/ovocny_strom.webp" in m2["usedWebPs"] and "shop/ovocny_strom_zima.webp" not in m2["usedWebPs"]
            c2.close()

            # 3. Mobile 390x844 DPR 2 worst-case: Winter Night + 71/71 + festive 'noc' + walker reachability
            c3, p3 = open_page(b, url, "2026-01-15T23:30:00", make_save("full71", seasons=["zima"], noc=True), errors, viewport=(390, 844), dpr=2, is_mobile=True)
            p3.wait_for_timeout(1500)
            m3 = p3.evaluate("() => window.aktivnyOstrov.metrics()")
            assert m3["season"] == "zima" and m3["phase"] == "noc" and m3["festiveNight"], m3
            assert "shop/ovocny_strom_zima.webp" in m3["usedWebPs"], m3["usedWebPs"]
            assert len(m3["loadedWebPs"]) <= 4, f"Expected static sprites evicted after baking, got {m3['loadedWebPs']}"
            assert len(m3["revealedRoads"]) == 39, f"Expected 39/39 active roads, got {len(m3['revealedRoads'])}"
            assert m3["currentBitmapRamMiB"] < 95.0 and m3["peakBitmapRamMiB"] < 95.0, m3
            assert (m3["avgFps"] or 0) >= 30.0, m3
            # Check walker reaches key destinations (including trening!)
            destinations = ["06","GAR","TR","F1","STD","pristav","plaz","trening"]
            routes = p3.evaluate("""ids => ids.filter(id => {
              const o = window.MESTO_DATA.objects?.[id] || window.MESTO_DATA.extensions?.[id] || window.MESTO_DATA.shop?.[id];
              window.aktivnyOstrov.walkTo(o.anchor[0], o.anchor[1], id);
              return (window.aktivnyOstrov.metrics().walkerPath || []).length >= 2;
            })""", destinations)
            assert routes == destinations, routes
            c3.close()
            print(f"PASS Day1=0 roads, Jan-fallback=leto, 71/71 winter night: {m3['currentBitmapRamMiB']} MiB tracked bitmaps @ {m3['avgFps']} FPS, walker={len(routes)}/{len(destinations)}", flush=True)
            for name in os.getenv("BROWSERS", "chromium").split(","):
                engine = b if name == 'chromium' else getattr(pw, name).launch(executable_path=os.getenv(name.upper()+'_PATH'))
                mobile(engine, url, name)
                if engine != b:
                    engine.close()
            b.close()
    finally:
        httpd.shutdown()
        httpd.server_close()
    assert not errors, errors


if __name__ == "__main__":
    main()
