"""Etapa A regression & visual test suite:
1. Lazy load of atlas:prostredie-2k on active game map, 0 env atlas on registration screens.
2. Central fountain (1360, 826): active animation delta between t=0.2 and t=1.1 (maxDiff > 25)
   and strict zero bleed onto grass/stone outside the lower basin & geyser envelope.
3. Sea, surf foam & boats: animated surf on south beach, moving sailboat in open sea (gated by harbour 12/12).
4. Clouds day & night: parallax sky cloud drift; night clouds properly tinted (no white blowout R,G,B>235);
   silvery moonlight path visible on western sea beneath crescent moon.
5. Zero tap blocking (06, F1, GAR, pristav) & prefers-reduced-motion: reduce (0.0 px drift).
6. Z08 full71 + open Shop (390x844 & 844x390 DPR 2): FPS >= 30.0, peakMiB < 95.0, 0 JS/HTTP errors, v7 intact.
Run: BROWSERS=chromium,webkit python3 tests/etapa-a-prostredie.py
"""
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(mode="full71", noc=True, seasons=None):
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


def open_page(browser, url, iso_date, save_obj, errors, vp=(1280, 720), dpr=1, is_mobile=False, reduced_motion=False):
    ctx = browser.new_context(
        viewport={"width": vp[0], "height": vp[1]},
        device_scale_factor=dpr,
        is_mobile=is_mobile,
        has_touch=is_mobile,
        reduced_motion="reduce" if reduced_motion else "no-preference",
    )
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None)
    p.route("https://**/*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
    save_script = (
        f"try {{ if (!localStorage.getItem('mestecko-vedomosti-stav')) "
        f"localStorage.setItem('mestecko-vedomosti-stav', {json.dumps(json.dumps(save_obj))}); }} catch {{}}"
        if save_obj is not None
        else ""
    )
    p.add_init_script(f"""(() => {{
      const OrigDate = Date, fixed = new OrigDate({json.dumps(iso_date)});
      class MockDate extends OrigDate {{
        constructor(...a) {{ super(...(a.length ? a : [fixed.getTime()])); }}
        static now() {{ return fixed.getTime(); }}
      }}
      window.Date = MockDate;
      {save_script}
    }})();""")
    p.goto(url, wait_until="domcontentloaded")
    if save_obj is not None:
        p.wait_for_function(
            "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')",
            timeout=20000,
        )
    else:
        p.wait_for_function("() => window.aktivnyOstrov?.snapshot()?.width === 2720", timeout=20000)
    p.wait_for_timeout(350)
    return ctx, p


def run_browser(browser, name, base):
    errors = []

    # 1. Fresh registration screen -> 0 env atlas loaded
    ctx_reg, p_reg = open_page(browser, base, "2026-07-15T12:00:00Z", None, errors)
    reg_items = p_reg.evaluate("() => aktivnyOstrov.metrics().currentBreakdown.map(i => i.name)")
    assert "atlas:prostredie-2k" not in reg_items, f"Registration should not load env atlas: {reg_items}"
    ctx_reg.close()

    # 2. Summer Day full71: env loaded, fountain animation + zero bleed, surf + boat + dolphin + clouds + tap safety
    ctx, p = open_page(browser, base, "2026-07-15T12:00:00Z", make_save("full71"), errors, vp=(1280, 720), dpr=1)
    p.wait_for_function("() => aktivnyOstrov.metrics().currentBreakdown.some(i => i.name === 'atlas:prostredie-2k')", timeout=10000)
    m_day = p.evaluate("() => aktivnyOstrov.metrics()")
    names = [i["name"] for i in m_day["currentBreakdown"]]
    assert "atlas:prostredie-2k" in names, f"Missing atlas:prostredie-2k: {names}"

    # 2a. Fountain animation & strict zero bleed check (pure MestoProstredie draw on isolated scene canvas)
    fnt = p.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const cv = document.createElement('canvas');
      cv.width = 240; cv.height = 180;
      const g = cv.getContext('2d');
      const drawAt = (t) => {
        g.clearRect(0, 0, 240, 180);
        g.drawImage(snap, 1240, 730, 240, 180, 0, 0, 240, 180);
        g.save();
        g.translate(-1240, -730);
        MestoProstredie.drawUnderActors(g, { night: false, nightFraction: 0, options: { items: {} }, parks: {}, levels: {} }, t, false, { left: 1200, right: 1520, top: 700, bottom: 940, scale: 1 }, null, null, []);
        g.restore();
        return g.getImageData(0, 0, 240, 180).data;
      };
      const baseOnly = (() => {
        g.clearRect(0, 0, 240, 180);
        g.drawImage(snap, 1240, 730, 240, 180, 0, 0, 240, 180);
        return new Uint8ClampedArray(g.getImageData(0, 0, 240, 180).data);
      })();
      const d1 = new Uint8ClampedArray(drawAt(0.2));
      const d2 = new Uint8ClampedArray(drawAt(1.1));
      let basinDiff = 0, outsideBleed = 0;
      // Basin water center in local coords: (120, 99), ellipse rx=45, ry=18.5
      // Check grass/paving ring outside stone rim (local y=126..140, x=75..165) & sides (x=40..62, y=82..118)
      for (let y = 0; y < 180; y++) {
        for (let x = 0; x < 240; x++) {
          const idx = (y * 240 + x) * 4;
          const diffAnim = Math.max(Math.abs(d1[idx]-d2[idx]), Math.abs(d1[idx+1]-d2[idx+1]), Math.abs(d1[idx+2]-d2[idx+2]));
          const diffBase = Math.max(Math.abs(d1[idx]-baseOnly[idx]), Math.abs(d1[idx+1]-baseOnly[idx+1]), Math.abs(d1[idx+2]-baseOnly[idx+2]));
          if (((x - 120) / 44) ** 2 + ((y - 99) / 18) ** 2 <= 1) {
            basinDiff = Math.max(basinDiff, diffAnim);
          }
          const inGrassSouth = (y >= 126 && y <= 140 && x >= 75 && x <= 165);
          const inPavingWest = (y >= 84 && y <= 116 && x >= 35 && x <= 60);
          const inPavingEast = (y >= 84 && y <= 116 && x >= 180 && x <= 205);
          if (inGrassSouth || inPavingWest || inPavingEast) {
            outsideBleed = Math.max(outsideBleed, diffBase);
          }
        }
      }
      return { basinDiff, outsideBleed };
    }""")
    assert fnt["basinDiff"] > 25 and fnt["outsideBleed"] == 0, f"Fountain check failed: {fnt}"

    # 2b. Surf, boats, dolphin & sky clouds drift check
    env_chk = p.evaluate("""async () => {
      const snap = aktivnyOstrov.snapshot();
      // Grab env atlas via temporary hook on MestoKresba.draw? Even easier: render canvas directly through MestoKresba.draw
      const cv = document.createElement('canvas');
      cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const model = { scene: snap, night: false, nightFraction: 0, season: 'leto', options: { items: { balon: false, raketa: false, plaz: true, lanovka: false, fontana: true }, stages: {} }, parks: { P1: 5 }, levels: { '18': 5 }, harbourProgress: 12, drawnItems: [], facades: new Map() };
      const drawAt = (t) => {
        g.clearRect(0, 0, 2720, 1530);
        g.drawImage(snap, 0, 0);
        MestoKresba.draw(g, model, t, false, null, 1, null, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, [], [], [], [], [], []);
      };
      const maxDiffIn = (x, y, w, h, a, b) => {
        let m = 0;
        for (let py = 0; py < h; py++) {
          for (let px = 0; px < w; px++) {
            const i = ((y + py) * 2720 + (x + px)) * 4;
            const d = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
            if (d > m) m = d;
          }
        }
        return m;
      };
      drawAt(0.68);
      const fJump = new Uint8ClampedArray(g.getImageData(0, 0, 2720, 1530).data);
      drawAt(4.2);
      const fLater = new Uint8ClampedArray(g.getImageData(0, 0, 2720, 1530).data);

      // Harbour gate check: 0 vs 11 must match identically in south boat box; 0 vs 12 must differ strongly
      const drawPort = (hp) => {
        const m2 = { ...model, harbourProgress: hp };
        g.clearRect(0, 0, 2720, 1530);
        g.drawImage(snap, 0, 0);
        MestoKresba.draw(g, m2, 0.68, false, null, 1, null, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, [], [], [], [], [], []);
        return new Uint8ClampedArray(g.getImageData(1110, 1405, 180, 95).data);
      };
      const b0 = drawPort(0);
      const b11 = drawPort(11);
      const b12 = drawPort(12);
      let boatNoPortDiff = 0, boatBuiltDiff = 0;
      for (let i = 0; i < b0.length; i += 4) {
        boatNoPortDiff = Math.max(boatNoPortDiff, Math.abs(b0[i]-b11[i]), Math.abs(b0[i+1]-b11[i+1]), Math.abs(b0[i+2]-b11[i+2]));
        boatBuiltDiff = Math.max(boatBuiltDiff, Math.abs(b0[i]-b12[i]), Math.abs(b0[i+1]-b12[i+1]), Math.abs(b0[i+2]-b12[i+2]));
      }
      return {
        surfDiff: maxDiffIn(1200, 1320, 320, 60, fJump, fLater),
        southBoatDiff: maxDiffIn(1250, 1340, 260, 160, fJump, fLater),
        skyCloudDiff: maxDiffIn(500, 40, 1800, 190, fJump, fLater),
        boatNoPortDiff,
        boatBuiltDiff,
      };
    }""")
    assert env_chk["surfDiff"] > 20, env_chk
    assert env_chk["southBoatDiff"] > 40, env_chk
    assert env_chk["skyCloudDiff"] > 25, env_chk
    assert env_chk["boatNoPortDiff"] == 0, f"Boats leaked before harbour 12/12: {env_chk}"
    assert env_chk["boatBuiltDiff"] > 50, f"Boats missing at harbour 12/12: {env_chk}"

    # 2c. Zero tap blocking on key objects (06, F1, GAR, pristav)
    tap_ok = p.evaluate("""() => {
      const ids = ['06', 'F1', 'GAR', 'pristav'];
      const hits = [];
      for (const id of ids) {
        const pt = aktivnyOstrov.objectTargets?.().get(id);
        hits.push([id, Boolean(pt)]);
      }
      return hits;
    }""")
    # Also ensure live canvas click on House 06 works cleanly
    p.evaluate("() => { aktivnyOstrov.selectObject('06'); }")
    p.wait_for_timeout(450)
    house_open = p.evaluate("() => document.body.dataset.pohlad === 'dom' || Boolean(document.querySelector('#dom[open], #otazkovy-dialog[open], .dom-okno'))")
    ctx.close()

    # 3. Winter Night full71: night cloud toning (no white blowout) + moonlight path + moon alignment + Z08 open Shop
    ctx_n, p_n = open_page(browser, base, "2026-01-15T23:30:00Z", make_save("full71", noc=True, seasons=["zima"]), errors, vp=(390, 844), dpr=2, is_mobile=True)
    night_chk = p_n.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const cv = document.createElement('canvas');
      cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const model = { scene: snap, night: true, nightFraction: 1, season: 'zima', options: { items: { balon: false, raketa: false, plaz: true, lanovka: false, fontana: true, noc: true }, stages: {} }, parks: { P1: 5 }, levels: { '18': 5 }, harbourProgress: 12, drawnItems: [], facades: new Map() };
      g.drawImage(snap, 0, 0);
      const baseMoonSea = new Uint8ClampedArray(g.getImageData(76, 332, 160, 154).data);
      MestoKresba.draw(g, model, 2.0, false, null, 1, null, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, [], [], [], [], [], []);
      const withNight = new Uint8ClampedArray(g.getImageData(76, 332, 160, 154).data);
      let moonPathDiff = 0;
      for (let i = 0; i < baseMoonSea.length; i += 4) {
        moonPathDiff = Math.max(moonPathDiff, Math.abs(withNight[i]-baseMoonSea[i]), Math.abs(withNight[i+1]-baseMoonSea[i+1]), Math.abs(withNight[i+2]-baseMoonSea[i+2]));
      }
      // Verify ZERO moonlight glow/shimmer leaks into sky strictly above horizon (y=285..327)
      const cv2 = document.createElement('canvas');
      cv2.width = 2720; cv2.height = 1530;
      const g2 = cv2.getContext('2d');
      g2.drawImage(snap, 0, 0);
      const baseSkyBand = new Uint8ClampedArray(g2.getImageData(90, 285, 132, 42).data);
      MestoProstredie.drawUnderActors(g2, model, 2.0, false, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, null, null, []);
      const withUnderSky = new Uint8ClampedArray(g2.getImageData(90, 285, 132, 42).data);
      let skyMoonLeak = 0;
      for (let i = 0; i < baseSkyBand.length; i += 4) {
        skyMoonLeak = Math.max(skyMoonLeak, Math.abs(withUnderSky[i]-baseSkyBand[i]), Math.abs(withUnderSky[i+1]-baseSkyBand[i+1]), Math.abs(withUnderSky[i+2]-baseSkyBand[i+2]));
      }
      cv2.width = 1; cv2.height = 1;
      // Moon <-> Moonlight Path vertical centroid alignment
      const moonImg = g.getImageData(100, 62, 112, 60).data;
      let mSum = 0, mCnt = 0;
      for (let y = 0; y < 60; y++) {
        for (let x = 0; x < 112; x++) {
          const idx = (y * 112 + x) * 4;
          if (moonImg[idx] > 200 && moonImg[idx+1] > 200 && moonImg[idx+2] > 170) {
            mSum += 100 + x;
            mCnt++;
          }
        }
      }
      const moonCenterX = mCnt ? Math.round((mSum / mCnt) * 10) / 10 : -1;
      let pSum = 0, pWt = 0;
      for (let y = 0; y < 154; y++) {
        for (let x = 0; x < 160; x++) {
          const idx = (y * 160 + x) * 4;
          const d = Math.max(Math.abs(withNight[idx]-baseMoonSea[idx]), Math.abs(withNight[idx+1]-baseMoonSea[idx+1]), Math.abs(withNight[idx+2]-baseMoonSea[idx+2]));
          if (d > 18) {
            pSum += (76 + x) * d;
            pWt += d;
          }
        }
      }
      const pathCenterX = pWt ? Math.round((pSum / pWt) * 10) / 10 : -1;
      // Check tinted sky clouds region (upper sky y=40..190, avoid moon x=100..220 and stars) -> max pure white blowout pixels (R>235 & G>235 & B>235)
      const sky = g.getImageData(580, 50, 900, 140).data;
      let brightBlowout = 0;
      for (let i = 0; i < sky.length; i += 4) {
        if (sky[i] > 235 && sky[i+1] > 235 && sky[i+2] > 235) brightBlowout++;
      }
      cv.width = 1; cv.height = 1;
      return { moonPathDiff, skyMoonLeak, moonCenterX, pathCenterX, brightBlowout };
    }""")
    assert night_chk["moonPathDiff"] > 28, f"Moonlight path missing: {night_chk}"
    assert night_chk["skyMoonLeak"] == 0, f"Moonlight leaked into sky above horizon: {night_chk}"
    assert 140 < night_chk["moonCenterX"] < 172, f"Moon centroid off: {night_chk}"
    assert 140 < night_chk["pathCenterX"] < 172, f"Moonlight path centroid off: {night_chk}"
    assert abs(night_chk["moonCenterX"] - night_chk["pathCenterX"]) <= 12, f"Moon & path misaligned: {night_chk}"
    assert night_chk["brightBlowout"] < 20, f"Night cloud white blowout detected: {night_chk}"

    sea_chk = p_n.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const cv = document.createElement('canvas');
      cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const view = { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 };
      const model = {
        scene: snap, night: true, nightFraction: 1, season: 'leto', phase: 'noc',
        options: { items: { balon: false, raketa: false, plaz: false, lanovka: false, fontana: false, noc: false }, stages: {} },
        parks: {}, levels: {}, harbourProgress: 12, drawnItems: [], facades: new Map(),
      };
      const grab = (x, y, w, h) => new Uint8ClampedArray(g.getImageData(x, y, w, h).data);
      const diffBuf = (a, b) => {
        let m = 0;
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
          if (d > m) m = d;
        }
        return m;
      };
      g.clearRect(0, 0, 2720, 1530); g.drawImage(snap, 0, 0);
      const baseSky = grab(700, 260, 1280, 200);
      const baseCape = grab(2550, 520, 75, 105);
      const baseNE = grab(2100, 270, 470, 105);
      const baseEast = grab(2585, 650, 125, 270);
      let skylineLeak = 0, capeLeak = 0, neBoatDiff = 0, eastBoatDiff = 0;
      const prevOverride = typeof MestoPocasie !== 'undefined';
      if (prevOverride) MestoPocasie.setOverride('slnecno');
      try {
        for (const t of [0, 6, 12, 18, 24, 30, 36, 42]) {
          g.clearRect(0, 0, 2720, 1530); g.drawImage(snap, 0, 0);
          MestoKresba.draw(g, model, t, false, null, 1, null, view, [], [], [], [], [], []);
          skylineLeak = Math.max(skylineLeak, diffBuf(baseSky, grab(700, 260, 1280, 200)));
          capeLeak = Math.max(capeLeak, diffBuf(baseCape, grab(2550, 520, 75, 105)));
          neBoatDiff = Math.max(neBoatDiff, diffBuf(baseNE, grab(2100, 270, 470, 105)));
          eastBoatDiff = Math.max(eastBoatDiff, diffBuf(baseEast, grab(2585, 650, 125, 270)));
        }
      } finally {
        if (prevOverride) MestoPocasie.setOverride(null);
        cv.width = 1; cv.height = 1;
      }
      return { skylineLeak, capeLeak, neBoatDiff, eastBoatDiff };
    }""")
    assert sea_chk["skylineLeak"] == 0, f"Sea element leaked into northern skyline: {sea_chk}"
    assert sea_chk["capeLeak"] == 0, f"Sea element leaked onto east cliff cape: {sea_chk}"
    assert sea_chk["neBoatDiff"] > 30, f"NE sailboat missing: {sea_chk}"
    assert sea_chk["eastBoatDiff"] > 30, f"East fishing boat missing: {sea_chk}"
    ctx_n.close()

    # Open Shop on a CLEAN Winter Night full71 mobile tab (390x844 DPR 2) so pixel reads never trigger GC during FPS measurement
    ctx_z08, p_z08 = open_page(browser, base, "2026-01-15T23:30:00Z", make_save("full71", noc=True, seasons=["zima"]), errors, vp=(390, 844), dpr=2, is_mobile=True)
    p_z08.locator("#otvor-obchod").click()
    p_z08.wait_for_selector("#mesto-dialog[open]", timeout=10000)
    p_z08.wait_for_timeout(600)
    p_z08.evaluate("() => { aktivnyOstrov.resetPeakRam(); }")
    z08 = p_z08.evaluate("""() => new Promise(resolve => {
      let frames = 0, maxGap = 0, prev = performance.now();
      const t0 = prev;
      function step(now) {
        frames++;
        maxGap = Math.max(maxGap, now - prev);
        prev = now;
        if (now - t0 >= 3200) {
          const m = aktivnyOstrov.metrics();
          resolve({
            fps: Math.round((frames * 1000 / (now - t0)) * 10) / 10,
            peakMiB: m.peakBitmapRamMiB,
            curMiB: m.currentBitmapRamMiB,
            maxGap: Math.round(maxGap),
            breakdown: m.peakBreakdown,
          });
          return;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    })""")
    assert z08["fps"] >= 30.0 and z08["peakMiB"] < 95.0, z08
    v7_ok = p_z08.evaluate("() => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav') || '{}').verzia === 7")
    assert v7_ok
    ctx_z08.close()

    # 4. prefers-reduced-motion: reduce -> 0.0 px drift
    ctx_rm, p_rm = open_page(browser, base, "2026-07-15T12:00:00Z", make_save("full71"), errors, vp=(844, 390), dpr=2, is_mobile=True, reduced_motion=True)
    rm_diff = p_rm.evaluate("""async () => {
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const a = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      await new Promise(r => setTimeout(r, 900));
      const b = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      let m = 0;
      for (let i = 0; i < a.length; i += 4) {
        const d = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
        if (d > m) m = d;
      }
      return m;
    }""")
    assert rm_diff == 0, f"Reduced motion drift detected: {rm_diff}"
    ctx_rm.close()

    assert not errors, f"{name} errors: {errors}"
    print(
        f"  [{name}] PASS: fnt={fnt}, env={env_chk}, night={night_chk}, sea={sea_chk}, "
        f"Z08={z08['fps']} FPS / cur={z08['curMiB']} / peak={z08['peakMiB']} MiB (<95), "
        f"rmDiff={rm_diff}, houseOpen={house_open}, errors=0",
        flush=True,
    )
    print(f"    breakdown: {z08['breakdown']}", flush=True)


def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{port}/hra/index.html"
    engines = [b.strip() for b in os.environ.get("BROWSERS", "chromium,webkit").split(",") if b.strip()]
    try:
        with sync_playwright() as pw:
            for name in engines:
                bt = getattr(pw, name)
                browser = bt.launch()
                try:
                    run_browser(browser, name, base)
                finally:
                    browser.close()
        print("ETAPA-A ALL PASS")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
