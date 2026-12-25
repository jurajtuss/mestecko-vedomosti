"""Etapa B · Systém počasia (MestoPocasie) regression & visual test suite:
1. NO manual weather button/icon in DOM (organic automatic surprise for children, v7 untouched).
2. Automatic 720 s seasonal cycle: starts slnecno (t=0..80), visits polooblacno, dazd, duha (day) / hmla (night),
   hmla, and snezenie in Winter; >= 65% clear/partly-cloudy ratio; smooth 15 s crossfades.
3. Visual checks for every weather state:
   - slnecno: warm upper-left sky sunbeams (sunbeamDiff > 8).
   - dazd (day): screen-space raindrops (rainScreenDiff > 25), plaza splashes (splashDiff > 18),
     colorful umbrellas above daytime Z01 residents (umbrellaDiff > 35 vs slnecno).
   - dazd (night): warm wet reflections (wetDiff > 18) & zero bright cloud blowout (< 20).
   - duha (day): rainbow arc over eastern bay (rainbowDiff > 28); hidden at night (nightRainbowDiff == 0).
   - snezenie (Winter): 3-layer drifting snowfall (snowScreenDiff > 30).
   - hmla: coastal mist clearly visible at edges (edgeFogDiff > 14) while central square stays crisp (centerFogDiff < 18).
4. Procedural audio integration: rain & wind layers respond to weather, respect mute, question dim, and 'spravne' ducking.
5. prefers-reduced-motion: reduce (0.0 px drift).
6. Z08 full71 Winter Night open Shop (390x844 DPR 2) with active rain/snow: FPS >= 30.0, peakMiB < 95.0, errors = 0.
Run: BROWSERS=chromium,webkit python3 tests/etapa-b-pocasie.py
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


def make_save(noc=True, seasons=None):
    postavene = ["06"] + [f"{i:02d}" for i in range(1, 31) if i != 6]
    ozdoby = {k: True for k in ["raketa", "lanovka", "plaz", "balon", "ovocny_strom", "socha", "lampa", "fontana", "zahon", "lavicka"]}
    if noc:
        ozdoby["noc"] = True
    for s in (seasons or []):
        ozdoby[s] = True
    return {
        "verzia": 7, "revizia": 19,
        "nastavenia": {"jazyk": "sk", "jazykRozhrania": "sk", "zvuk": False, "zvolenyJazyk": True, "vek": 9, "rocnik": 4},
        "odpovedK02": None,
        "cakajuce": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "posledne": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "priebeh": {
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
        },
    }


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
    p.wait_for_function(
        "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')",
        timeout=20000,
    )
    p.wait_for_timeout(400)
    return ctx, p


def run_browser(browser, name, base):
    errors = []

    # 1. Summer Day: NO manual weather UI, cycle checks, sunbeams, rain, umbrellas, rainbow, mist, audio
    ctx, p = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(1280, 720), dpr=1)

    no_ui = p.evaluate("""() => !document.querySelector('#pocasie, [data-pocasie], .pocasie-prep')""")
    assert no_ui, "Manual weather button/icon must NOT exist in DOM!"

    cycle = p.evaluate("""() => {
      MestoPocasie.setOverride(null);
      const statesDay = new Set(), statesNight = new Set(), statesWin = new Set();
      let pleasantDay = 0, maxJump = 0, prevRain = 0;
      for (let t = 0; t < 720; t += 2) {
        const wd = MestoPocasie.sample({ season: 'leto', phase: 'den', night: false, nightFraction: 0 }, t, false);
        statesDay.add(wd.state);
        if (wd.state === 'slnecno' || wd.state === 'polooblacno' || wd.state === 'duha') pleasantDay++;
        if (t > 0) maxJump = Math.max(maxJump, Math.abs(wd.rain - prevRain));
        prevRain = wd.rain;
        const wn = MestoPocasie.sample({ season: 'leto', phase: 'noc', night: true, nightFraction: 1 }, t, false);
        statesNight.add(wn.state);
        const ww = MestoPocasie.sample({ season: 'zima', phase: 'den', night: false, nightFraction: 0 }, t, false);
        statesWin.add(ww.state);
      }
      const startOk = MestoPocasie.sample({ season: 'leto', phase: 'den', night: false, nightFraction: 0 }, 10, false).state === 'slnecno';
      const nightNoRainbow = MestoPocasie.sample({ season: 'leto', phase: 'noc', night: true, nightFraction: 1 }, 295, false).rainbow === 0;
      const summerGateOk = MestoCas.theme({ zima: true, jesen: true, jar: true }, 'leto') === null;
      let summerMaxSnow = 0;
      for (let t = 0; t < 720; t += 6) {
        summerMaxSnow = Math.max(summerMaxSnow, MestoPocasie.sample({ season: 'leto', phase: 'den', night: false, nightFraction: 0 }, t, false).snow);
      }
      return {
        startOk,
        nightNoRainbow,
        summerGateOk,
        summerMaxSnow,
        pleasantRatio: Math.round((pleasantDay / 360) * 1000) / 10,
        maxRainJumpPer2s: Math.round(maxJump * 1000) / 1000,
        statesDay: [...statesDay],
        statesNight: [...statesNight],
        statesWin: [...statesWin],
      };
    }""")
    assert cycle["startOk"], cycle
    assert cycle["nightNoRainbow"], cycle
    assert cycle["summerGateOk"] and cycle["summerMaxSnow"] == 0, cycle
    assert cycle["pleasantRatio"] >= 65.0, cycle
    assert cycle["maxRainJumpPer2s"] < 0.25, f"Transition not smooth: {cycle}"
    assert {"slnecno", "polooblacno", "dazd", "duha", "hmla"}.issubset(set(cycle["statesDay"])), cycle
    assert "snezenie" in cycle["statesWin"], cycle

    # Visual checks across states (deterministic world + screen-space checks)
    vis = p.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const cv = document.createElement('canvas');
      cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const model = {
        scene: snap, night: false, nightFraction: 0, season: 'leto', phase: 'den',
        options: { items: { balon: false, raketa: false, plaz: true, lanovka: false, fontana: true }, stages: {} },
        parks: { P1: 5 }, levels: { '18': 5 }, harbourProgress: 12, drawnItems: [], facades: new Map(),
        revealedSegments: [{ x: 1000, y: 950, w: 60, h: 40 }],
      };
      const fakeCrowd = [
        { id: 'dievca', view: 'front', facing: 1, x: 1320, y: 880, moving: false, phase: 0, alpha: 1 },
        { id: 'pekar', view: 'side', facing: 1, x: 1410, y: 878, moving: true, phase: 0.8, alpha: 1 },
      ];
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
      const renderMode = (mode, t, withCrowd=false) => {
        MestoPocasie.setOverride(mode);
        g.clearRect(0, 0, 2720, 1530);
        g.drawImage(snap, 0, 0);
        MestoKresba.draw(g, model, t, false, null, 1, null, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, withCrowd ? fakeCrowd : [], [], [], [], [], []);
        return new Uint8ClampedArray(g.getImageData(0, 0, 2720, 1530).data);
      };

      // Base no-sun/no-fog/no-rainbow (polooblacno? Better: clear blank vs slnecno!)
      const fSun = renderMode('slnecno', 2.0, false);
      const fCloud = renderMode('polooblacno', 2.0, false);
      const fRainNoCrowd = renderMode('dazd', 2.0, false);
      const fRainbow = renderMode('duha', 2.0, false);
      const fFog = renderMode('hmla', 2.0, false);

      // Pure isolated sunbeam diff against snapshot + sky clouds
      g.clearRect(0, 0, 2720, 1530);
      g.drawImage(snap, 0, 0);
      MestoPocasie.setOverride('slnecno');
      const wSun = MestoPocasie.sample(model, 2.0, false);
      MestoPocasie.drawWorldAtmosphere(g, model, 2.0, false, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, wSun);
      const beamAfter = new Uint8ClampedArray(g.getImageData(120, 20, 820, 220).data);
      g.clearRect(0, 0, 2720, 1530);
      g.drawImage(snap, 0, 0);
      const beamBase = new Uint8ClampedArray(g.getImageData(120, 20, 820, 220).data);
      let sunbeamDiff = 0;
      for (let i = 0; i < beamAfter.length; i += 4) {
        sunbeamDiff = Math.max(sunbeamDiff, Math.abs(beamAfter[i]-beamBase[i]), Math.abs(beamAfter[i+1]-beamBase[i+1]), Math.abs(beamAfter[i+2]-beamBase[i+2]));
      }

      // Pure isolated splash diff on plaza (1260..1460, 760..910)
      const spBase = new Uint8ClampedArray(g.getImageData(1260, 760, 200, 150).data);
      MestoPocasie.setOverride('dazd');
      MestoPocasie.drawGroundEffects(g, model, 2.0, false, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, MestoPocasie.sample(model, 2.0, false));
      const spAfter = new Uint8ClampedArray(g.getImageData(1260, 760, 200, 150).data);
      let splashDiff = 0;
      for (let i = 0; i < spBase.length; i += 4) {
        splashDiff = Math.max(splashDiff, Math.abs(spAfter[i]-spBase[i]), Math.abs(spAfter[i+1]-spBase[i+1]), Math.abs(spAfter[i+2]-spBase[i+2]));
      }

      // Umbrellas above resident heads: identical pose slnecno vs dazd
      const fCrowdSun = renderMode('slnecno', 2.0, true);
      const fCrowdRain = renderMode('dazd', 2.0, true);
      // Compare directly above resident 0 head (x=1300..1342, y=820..862)
      const umbrellaDiff = maxDiffIn(1300, 820, 42, 42, fCrowdSun, fCrowdRain);

      // Isolated Fog check (edges vs central square)
      g.clearRect(0, 0, 2720, 1530); g.drawImage(snap, 0, 0);
      const edgeBase = new Uint8ClampedArray(g.getImageData(180, 1180, 260, 140).data);
      const ctrBase = new Uint8ClampedArray(g.getImageData(1240, 740, 240, 160).data);
      MestoPocasie.setOverride('hmla');
      MestoPocasie.drawWorldAtmosphere(g, model, 2.0, false, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, MestoPocasie.sample(model, 2.0, false));
      const edgeFog = new Uint8ClampedArray(g.getImageData(180, 1180, 260, 140).data);
      const ctrFog = new Uint8ClampedArray(g.getImageData(1240, 740, 240, 160).data);
      let edgeFogDiff = 0, centerFogDiff = 0;
      for (let i = 0; i < edgeBase.length; i += 4) {
        edgeFogDiff = Math.max(edgeFogDiff, Math.abs(edgeFog[i]-edgeBase[i]), Math.abs(edgeFog[i+1]-edgeBase[i+1]), Math.abs(edgeFog[i+2]-edgeBase[i+2]));
      }
      for (let i = 0; i < ctrBase.length; i += 4) {
        centerFogDiff = Math.max(centerFogDiff, Math.abs(ctrFog[i]-ctrBase[i]), Math.abs(ctrFog[i+1]-ctrBase[i+1]), Math.abs(ctrFog[i+2]-ctrBase[i+2]));
      }

      // Screen-space rain & snow overlay checks
      const scv = document.createElement('canvas'); scv.width = 640; scv.height = 360;
      const sg = scv.getContext('2d');
      MestoPocasie.setOverride('dazd');
      MestoPocasie.drawScreenOverlay(sg, model, 2.0, false, 640, 360, MestoPocasie.sample(model, 2.0, false));
      const rd = sg.getImageData(0, 0, 640, 360).data;
      let rainScreenDiff = 0;
      for (let i = 0; i < rd.length; i += 4) rainScreenDiff = Math.max(rainScreenDiff, rd[i+3]);

      sg.clearRect(0, 0, 640, 360);
      MestoPocasie.setOverride('snezenie');
      MestoPocasie.drawScreenOverlay(sg, { ...model, season: 'zima' }, 2.0, false, 640, 360, MestoPocasie.sample({ ...model, season: 'zima' }, 2.0, false));
      const sd = sg.getImageData(0, 0, 640, 360).data;
      let snowScreenDiff = 0;
      for (let i = 0; i < sd.length; i += 4) snowScreenDiff = Math.max(snowScreenDiff, sd[i+3]);

      // Rainbow diff over eastern bay
      const rainbowDiff = maxDiffIn(1680, 120, 620, 180, fSun, fRainbow);

      MestoPocasie.setOverride(null);
      cv.width = 1; cv.height = 1; scv.width = 1; scv.height = 1;
      return { sunbeamDiff, splashDiff, umbrellaDiff, rainbowDiff, edgeFogDiff, centerFogDiff, rainScreenDiff, snowScreenDiff };
    }""")
    assert vis["sunbeamDiff"] > 8, vis
    assert vis["splashDiff"] > 18, vis
    assert vis["umbrellaDiff"] > 35, vis
    assert vis["rainbowDiff"] > 28, vis
    assert vis["edgeFogDiff"] > 14 and vis["centerFogDiff"] < 18, vis
    assert vis["rainScreenDiff"] > 25 and vis["snowScreenDiff"] > 30, vis

    # Audio integration: rain & wind layers + ducking + mute
    p.locator("#zvuk").click()
    p.wait_for_function("() => aktivnyOstrov.metrics().ambientAudio?.running === true", timeout=8000)
    p.evaluate("() => { MestoPocasie.setOverride('dazd'); aktivnyOstrov.paint(); }")
    p.wait_for_timeout(180)
    aud_rain = p.evaluate("() => aktivnyOstrov.metrics().ambientAudio")
    assert aud_rain["gains"]["rain"] > 0.25, aud_rain
    p.evaluate("() => document.dispatchEvent(new CustomEvent('mesto:zvuk', { detail: 'spravne' }))")
    p.wait_for_timeout(80)
    aud_duck = p.evaluate("() => aktivnyOstrov.metrics().ambientAudio")
    assert aud_duck["gains"]["duck"] <= 0.10, aud_duck

    p.evaluate("() => { MestoPocasie.setOverride('snezenie'); aktivnyOstrov.paint(); }")
    p.wait_for_timeout(180)
    aud_snow = p.evaluate("() => aktivnyOstrov.metrics().ambientAudio")
    assert aud_snow["gains"]["wind"] > 0.10 and aud_snow["gains"]["rain"] == 0, aud_snow

    p.locator("#zvuk").click()
    p.wait_for_timeout(120)
    aud_mute = p.evaluate("() => aktivnyOstrov.metrics().ambientAudio")
    assert aud_mute["effectiveGain"] == 0 and aud_mute["gains"]["rain"] == 0, aud_mute
    p.evaluate("() => { MestoPocasie.setOverride(null); }")
    ctx.close()

    # 2. Night rain wet reflections + no rainbow + no white cloud blowout
    ctx_n, p_n = open_page(browser, base, "2026-07-15T23:30:00Z", make_save(noc=True), errors, vp=(390, 844), dpr=2, is_mobile=True)
    nchk = p_n.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      if (!snap || snap.width !== 2720) return { wetDiff: -1, nightRainbowDiff: -1, snapW: snap ? snap.width : 0 };
      const cv = document.createElement('canvas'); cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const model = { scene: snap, night: true, nightFraction: 1, season: 'leto', phase: 'noc', options: { items: { balon: false, raketa: false, plaz: true, lanovka: false, fontana: true, noc: true }, stages: {} }, parks: { P1: 5 }, levels: { '18': 5 }, harbourProgress: 12, drawnItems: [], facades: new Map() };
      g.drawImage(snap, 0, 0);
      const baseWet = new Uint8ClampedArray(g.getImageData(1270, 860, 180, 260).data);
      MestoPocasie.setOverride('dazd');
      MestoPocasie.drawGroundEffects(g, model, 2.0, false, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, MestoPocasie.sample(model, 2.0, false));
      const afterWet = new Uint8ClampedArray(g.getImageData(1270, 860, 180, 260).data);
      let wetDiff = 0;
      for (let i = 0; i < baseWet.length; i += 4) wetDiff = Math.max(wetDiff, Math.abs(afterWet[i]-baseWet[i]), Math.abs(afterWet[i+1]-baseWet[i+1]), Math.abs(afterWet[i+2]-baseWet[i+2]));

      // No rainbow at night
      g.clearRect(0, 0, 2720, 1530); g.drawImage(snap, 0, 0);
      const rb0 = new Uint8ClampedArray(g.getImageData(1520, 88, 600, 240).data);
      MestoPocasie.setOverride('duha');
      MestoPocasie.drawRainbow(g, model, 2.0, false, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, MestoPocasie.sample(model, 2.0, false));
      const rb1 = new Uint8ClampedArray(g.getImageData(1520, 88, 600, 240).data);
      let nightRainbowDiff = 0;
      for (let i = 0; i < rb0.length; i += 4) nightRainbowDiff = Math.max(nightRainbowDiff, Math.abs(rb1[i]-rb0[i]), Math.abs(rb1[i+1]-rb0[i+1]), Math.abs(rb1[i+2]-rb0[i+2]));

      MestoPocasie.setOverride(null);
      cv.width = 1; cv.height = 1;
      return { wetDiff, nightRainbowDiff };
    }""")
    assert nchk["wetDiff"] > 18 and nchk["nightRainbowDiff"] == 0, nchk
    ctx_n.close()

    # 2b. Winter calendar WITHOUT owning Winter theme -> falls back to 'leto' and NEVER snows
    ctx_wl, p_wl = open_page(browser, base, "2026-01-15T12:00:00Z", make_save(noc=False, seasons=[]), errors, vp=(390, 844), dpr=2, is_mobile=True)
    wl = p_wl.evaluate("""() => {
      const m = aktivnyOstrov.metrics();
      let maxSnow = 0;
      for (let t = 0; t < 720; t += 6) {
        maxSnow = Math.max(maxSnow, MestoPocasie.sample({ season: m.season, phase: 'den', night: false, nightFraction: 0 }, t, false).snow);
      }
      return { season: m.season, maxSnow };
    }""")
    assert wl["season"] == "leto" and wl["maxSnow"] == 0, f"Unowned winter theme leaked snow: {wl}"
    ctx_wl.close()

    # 3. Clean Winter Night Z08 open Shop (WITH owned Winter theme -> season='zima' & snezenie active)
    ctx_z08, p_z08 = open_page(browser, base, "2026-01-15T23:30:00Z", make_save(noc=True, seasons=["zima"]), errors, vp=(390, 844), dpr=2, is_mobile=True)
    win_owned = p_z08.evaluate("""() => {
      const m = aktivnyOstrov.metrics();
      const s = MestoPocasie.sample({ season: m.season, phase: 'noc', night: true, nightFraction: 1 }, 220, false);
      return { season: m.season, state: s.state, snow: s.snow };
    }""")
    assert win_owned["season"] == "zima" and win_owned["state"] == "snezenie" and win_owned["snow"] > 0.9, win_owned
    p_z08.evaluate("() => { MestoPocasie.setOverride('snezenie'); }")
    p_z08.locator("#otvor-obchod").click()
    p_z08.wait_for_selector("#mesto-dialog[open]", timeout=10000)
    p_z08.wait_for_timeout(500)
    p_z08.evaluate("() => { aktivnyOstrov.resetPeakRam(); }")
    z08 = p_z08.evaluate("""() => new Promise(resolve => {
      let frames = 0, prev = performance.now();
      const t0 = prev;
      function step(now) {
        frames++;
        prev = now;
        if (now - t0 >= 3000) {
          const m = aktivnyOstrov.metrics();
          resolve({ fps: Math.round((frames * 1000 / (now - t0)) * 10) / 10, curMiB: m.currentBitmapRamMiB, peakMiB: m.peakBitmapRamMiB, breakdown: m.peakBreakdown });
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
    ctx_rm, p_rm = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(844, 390), dpr=2, is_mobile=True, reduced_motion=True)
    rm_diff = p_rm.evaluate("""async () => {
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const a = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      await new Promise(r => setTimeout(r, 900));
      const b = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      let m = 0;
      for (let i = 0; i < a.length; i += 4) m = Math.max(m, Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
      return m;
    }""")
    assert rm_diff == 0, f"Reduced motion drift: {rm_diff}"
    ctx_rm.close()

    assert not errors, f"{name} errors: {errors}"
    print(f"  [{name}] PASS: cycle={cycle['pleasantRatio']}% pleasant, vis={vis}, night={nchk}, Z08={z08['fps']} FPS / {z08['peakMiB']} MiB (<95), rmDiff={rm_diff}, errors=0", flush=True)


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
        print("ETAPA-B ALL PASS")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
