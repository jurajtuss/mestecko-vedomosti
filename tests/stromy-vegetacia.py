"""Calendar, map and shop regression. Disposable local v7, no live data."""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Games(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test(browser, base):
    errors = []
    p = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                         locale="sk-SK", timezone_id="Europe/Bratislava")
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p.set_default_timeout(18000)
    p.clock.set_fixed_time("2026-12-14T11:00:00Z")
    p.goto(base + "preteky/index.html")
    p.evaluate("""()=>{
      const s=novyHernyStav();
      Object.assign(s.nastavenia,{zvolenyJazyk:true,jazykRozhrania:"sk",jazyk:"sk",rocnik:3,vek:8,zvuk:false});
      s.priebeh={mince:10000,ozdoby:{ovocny_strom:true,zahon:true},
        rodic:{miesto:{name:"Bratislava",lat:48.15,lon:17.1,zone:"Europe/Bratislava"}}};
      if(!platnyHernyStav(s,7))throw Error("Invalid profile");
      localStorage.setItem("mestecko-vedomosti-stav", JSON.stringify(s));
    }""")
    p.goto(base + "hra/index.html")
    p.wait_for_function("window.aktivnyOstrov?.snapshot()?.width>0 && MestoKresba.dressed({})")
    p.evaluate("""()=>{
      const draw=MestoKresba.draw;
      MestoKresba.draw=(c,m,...args)=>{window.town=m;window.reduced=args[1];return draw(c,m,...args)};
      aktivnyOstrov.paint();
      window.tree=()=>town.squareItems.find(i=>i.id==='ovocny_strom').image;
      window.countFruit=(canvas,shop)=>{
        const c=canvas.getContext("2d"),w=canvas.width;
        const pixels=c.getImageData(0,0,w,canvas.height).data;
        let orange=0;
        // Six registered fruit positions in the 229 × 246 painted sprite.
        for(const [x,y] of [[140,64],[93,87],[77,90],[164,116],[39,122],[178,137]]){
          const cx=shop?60+(x-114.5)*66/246:x,cy=shop?8+y*66/246:y;
          let warm=0;
          const radius=shop?2:8;
          for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
            const k=4*((Math.floor(cy)+v)*w+Math.floor(cx)+u);
            const r=pixels[k],g=pixels[k+1],b=pixels[k+2];
            if(pixels[k+3]>180 && r>g*1.35 && r>1.3*b && r>45)warm++;
          }
          if(warm>(shop?2:12))orange++;
        }
        return orange;
      };
    }""")
    for date, south, winter in [
        ("2026-12-14T11:00:00Z", False, True),
        ("2026-12-14T22:00:00Z", False, True),
        ("2026-12-14T01:00:00Z", True, False),
        ("2027-06-15T02:00:00Z", True, True),
        ("2027-06-15T13:00:00Z", True, True),
        ("2027-06-15T13:00:00Z", False, False),
        ("2027-12-01T11:00:00Z", False, True),
    ]:
        p.clock.set_fixed_time(date)
        p.evaluate("""south=>{
          MestoCas.setPlace(south?{name:"Sydney",lat:-33.87,lon:151.21,zone:"Australia/Sydney"}:
                                  {name:"Bratislava",lat:48.15,lon:17.1,zone:"Europe/Bratislava"});
          document.dispatchEvent(new Event('mesto:cas'));
        }""", south)
        p.wait_for_function("""w=>town.options.winter===w && town.night===(MestoCas.here().night===1)
          && !document.querySelector("#ostrov canvas").hasAttribute("aria-busy")""", arg=winter)
        p.locator("#otvor-obchod").tap()
        p.locator('[data-shop-category="town"]').tap()
        p.wait_for_function("""()=>{
          const cv=document.querySelector('[data-key="ovocny_strom"]').closest("article").querySelector("canvas");
          return cv.getContext("2d").getImageData(60,30,1,1).data[3]>0;
        }""")
        counts = p.evaluate("""()=>{
          const cv=document.querySelector('[data-key="ovocny_strom"]').closest("article").querySelector("canvas");
          return [countFruit(tree(),false),countFruit(cv,true)];
        }""")
        p.locator("#extra-close").tap()
        print(date, "Sydney" if south else "Bratislava", "winter", winter, "map/shop", counts)
        assert counts == ([0, 0] if winter else [6, 6])
    # Compare identical gardens with and without the theme. Rendering never writes to the save.
    stats = p.evaluate("""async()=>{
      const levels=Object.fromEntries(MESTO_DATA.main.map(k=>[k,5]));
      const o=aktivnyOstrov,rows=[];
      for(const light of ["den","noc"])for(const mode of ["leto","plain","zima"]){
        const items={ovocny_strom:true,zahon:true};
        if(mode!=="plain")items[mode]=true;
        await o.compose(levels,light,{},null,{winter:mode!=="leto",items,stages:{},staveniska:[]});
        const canvas=town.scene,c=canvas.getContext("2d"),before=localStorage.getItem('mestecko-vedomosti-stav');
        const image=c.getImageData(600,445,38,28).data;
        let red=0;
        // The corners contain a flower bed and the tree behind this one.
        for(let i=0;i<image.length;i+=4){
          const x=(i/4)%38,y=Math.floor(i/152);
          if(((x-19)/16)**2+((y-16)/15)**2>1)continue;
          if(image[i]>image[i+1]*1.35 && image[i]>image[i+2]*1.4 && image[i]>48)red++;
        }
        const v=document.createElement("canvas");v.width=850;v.height=290;
        const g=v.getContext("2d");
        function sample(t,still){
          g.setTransform(1,0,0,1,-150,-300);g.drawImage(canvas,0,0);
          MestoKresba.draw(g,town,t,still,null);return v.toDataURL();
        }
        const stable=sample(1,true)===sample(6,true);
        const moving=sample(1,false)!==sample(6,false);
        const hits=[[634,346],[931,348],[431,416],[953,392]].map(([x,y])=>o.pick(x,y));
        rows.push({light,mode,fruits:countFruit(tree(),false),red,stable,moving,hits,
          unchanged:before===localStorage.getItem('mestecko-vedomosti-stav')});
      }
      return rows;
    }""")
    for row in stats:
        print(row)
        assert row["stable"] and row["moving"] and row["unchanged"]
        assert row["hits"] == ["strom-zapad", "strom-vychod", "ozdoba/ovocny_strom", "ozdoba/zahon"]
        if row["mode"] == "leto":
            assert row["fruits"] >= 5 and row["red"] > 3
        else:
            assert row["fruits"] == 0 and row["red"] == 0
    # The small park can appear on its own. Its two lower branches are also
    # painted in the final streetscape, alongside two trees near the eastern bend.
    rows = p.evaluate("""async()=>{
      const rows=[],o=aktivnyOstrov;
      for(const level of [1,2,3,4,5])for(const park of level===5?[false,true]:[true]){
        const levels=Object.fromEntries(MESTO_DATA.main.map(k=>[k,level]));
        const points=[[1058,604],[1097,619]];
        if(level===5)points.push([1209,584],[1341,614]);
        const parks=park?{P2:level}:{};
        for(const light of ['den','noc'])for(const winter of [false,true]){
          await o.compose(levels,light,parks,null,{winter,items:{},stages:{},staveniska:[]});
          const c=town.scene.getContext('2d');
          const warm=points.map(([x,y])=>{
            const [r,g,b]=c.getImageData(x,y,1,1).data;
            return r>g*1.35 && r>b*1.3;
          });
          rows.push({level,park,light,winter,warm});
        }
      }
      return rows;
    }""")
    for row in rows:
        print(row)
        if row["winter"]:
            assert not any(row["warm"])
        elif row["light"] == "den":
            assert all(row["warm"])
    for _ in range(3):
        p.emulate_media(reduced_motion="no-preference")
        p.wait_for_function("window.reduced===false", polling=50)
        p.emulate_media(reduced_motion="reduce")
        p.wait_for_function("window.reduced===true", polling=50)
        assert p.evaluate("""async()=>{
          const cv=document.querySelector('#ostrov canvas'),before=cv.toDataURL();
          await new Promise(resolve=>setTimeout(resolve,200));
          return cv.toDataURL()===before;
        }""")
    assert not errors, errors
    p.context.close()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Games, directory=str(ROOT)))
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
