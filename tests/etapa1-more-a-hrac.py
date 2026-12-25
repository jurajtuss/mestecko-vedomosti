"""Etapa 1 test & preview suite: brisk 2K player walk (0 foot-slide) + livelier sea animation.
Run:
  python3 tests/etapa1-more-a-hrac.py --engine chromium --capture-dir <dir>
  python3 tests/etapa1-more-a-hrac.py --engine webkit
"""
import argparse
import base64
import functools
import http.server
import io
import json
from pathlib import Path
import threading
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ARTIFACT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/f0721e56-e961-4fc7-8194-64f47229283b"
)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(noc=False, seasons=None):
    postavene = ["06"] + [f"{i:02d}" for i in range(1, 31) if i != 6]
    ozdoby = {
        k: True
        for k in ["raketa", "lanovka", "plaz", "balon", "ovocny_strom", "socha", "lampa", "fontana", "zahon", "lavicka"]
    }
    if noc:
        ozdoby["noc"] = True
    for s in (seasons or []):
        ozdoby[s] = True
    return {
        "verzia": 7,
        "revizia": 19,
        "nastavenia": {
            "jazyk": "sk",
            "jazykRozhrania": "sk",
            "zvuk": False,
            "zvolenyJazyk": True,
            "vek": 9,
            "rocnik": 4,
        },
        "odpovedK02": None,
        "cakajuce": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "posledne": {"otazka": None, "bonus": None, "skuska": None, "nakup": None},
        "priebeh": {
            "mince": 99000,
            "hviezdy": 1200,
            "prvyDom": None,
            "postaveneDomy": postavene,
            "mesto": {"meno": "Test 71", "farba": None},
            "dom06": {"level": 5, "pets": [], "activated": False, "firstPet": False, "bought": {}, "paint": {}},
            "urovenDomu": 5,
            "ozdoby": ozdoby,
            "pristav3d": {"ship": 2},
            "vystavba": {
                "steps": {"domy": 33, "auto": 10, "draha": 10, "tovarne": 12, "stadion": 5},
                "partial": {"domy": 0, "auto": 0, "draha": 0, "tovarne": 0, "stadion": 0},
                "district": {"sever": 5, "juhozapad": 5, "juhovychod": 5},
                "levels": {"GAR": 5, "TR": 5, "F1": 5, "F2": 5, "F3": 5, "F4": 5, "STD": 5},
                "land": [{"id": eid, "progress": 12, "paid": True} for eid in ("okruh", "breh", "pristav", "trening")],
                "carUp": 0,
                "permitsUsed": 0,
                "vouchersUsed": 0,
                "grade": "lower",
                "tasks": {"math": 250, "factory": 250, "chemistry": 150, "repeats": 0, "fixes": 0, "streak": 0, "runs": 0, "badges": []},
                "subjects": {},
            },
        },
    }


def open_page(browser, url, iso_date, save_obj, errors, vp=(390, 844), dpr=2, is_mobile=True, reduced_motion=False):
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
    p.on(
        "response",
        lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None,
    )
    p.route("https://**/*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
    save_json = json.dumps(json.dumps(save_obj))
    p.add_init_script(f"""(() => {{
      const OrigDate = Date, fixed = new OrigDate({json.dumps(iso_date)});
      class MockDate extends OrigDate {{
        constructor(...a) {{ super(...(a.length ? a : [fixed.getTime()])); }}
        static now() {{ return fixed.getTime(); }}
      }}
      window.Date = MockDate;
      try {{ if (!localStorage.getItem('mestecko-vedomosti-stav')) localStorage.setItem('mestecko-vedomosti-stav', {save_json}); }} catch {{}}
    }})();""")
    p.goto(url, wait_until="domcontentloaded")
    p.wait_for_function(
        "() => window.aktivnyOstrov?.snapshot()?.width === 2720 && !document.querySelector('#ostrov canvas')?.hasAttribute('aria-busy')",
        timeout=20000,
    )
    p.wait_for_function(
        "() => aktivnyOstrov.metrics().currentBreakdown.some(i => i.name === 'atlas:prostredie-2k')",
        timeout=10000,
    )
    p.wait_for_timeout(450)
    return ctx, p


def decode_data_url(data_url: str) -> Image.Image:
    _, b64 = data_url.split(",", 1)
    return Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")


def load_font(size: int):
    for fp in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ):
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def save_contact_strip(frames, indices, out_path: Path, label_fn):
    picks = [frames[i] for i in indices]
    w, h = picks[0].size
    pad = 8
    header = 34
    sheet = Image.new("RGB", (w * len(picks) + pad * (len(picks) + 1), h + header + pad * 2), (16, 26, 38))
    dr = ImageDraw.Draw(sheet)
    font = load_font(18)
    for idx, (fi, im) in enumerate(zip(indices, picks)):
        x = pad + idx * (w + pad)
        dr.text((x + 6, 8), label_fn(fi), fill=(224, 244, 255), font=font)
        sheet.paste(im, (x, header + pad))
    sheet.save(out_path)


def build_captures(p_day, p_night, capture_dir: Path, walk_info: dict):
    capture_dir.mkdir(parents=True, exist_ok=True)

    # 1. Full mobile day screenshot (zoom 0.01) for collage panel 1
    p_day.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
    p_day.wait_for_timeout(150)
    day_mobile_img = decode_data_url(
        p_day.evaluate("() => document.querySelector('#ostrov canvas').toDataURL('image/png')")
    )

    # 2. Full mobile night screenshot (zoom 0.01) for collage panel 3
    p_night.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
    p_night.wait_for_timeout(150)
    night_mobile_img = decode_data_url(
        p_night.evaluate("() => document.querySelector('#ostrov canvas').toDataURL('image/png')")
    )

    # 3. 20-frame South Beach + Rolling Swells + Extended Sea animation (every 0.22 s, crisp 640x460!)
    sea_frames_raw = p_day.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const outW = 640, outH = 460;
      const cv = document.createElement('canvas');
      cv.width = outW; cv.height = outH;
      const g = cv.getContext('2d');
      // Show world x=[980..1780] (width 800, scale=0.8) from y=1305..1530 + extended sea below down to screen y=460
      const s = 0.8;
      const wx0 = 980, wy0 = 1305;
      const left = -wx0 * s;
      const top = -wy0 * s;
      const right = left + 2720 * s;
      const bottom = top + 1530 * s; // 180 px of world + 280 px of extended sea!
      const sx = wx0, sy = wy0, sw = outW / s, sh = 1530 - wy0;
      const dx = 0, dy = 0, dw = outW, dh = sh * s;
      const model = { scene: snap, night: false, nightFraction: 0, season: 'leto', options: { items: { plaz: true, fontana: true }, stages: {} }, parks: { P1: 5 }, levels: { '18': 5 }, harbourProgress: 12, drawnItems: [], facades: new Map() };
      const b = { cw: outW, ch: outH, left, top, right, bottom, sx, sy, sw, sh, dx, dy, dw, dh, s, modalCovered: false };
      const frames = [];
      for (let i = 0; i < 20; i++) {
        const t = i * 0.22;
        g.clearRect(0, 0, outW, outH);
        MestoProstredie.drawSeamlessBackdrop(g, model, b, t, false, null);
        g.drawImage(snap, sx, sy, sw, sh, dx, dy, dw, dh);
        g.save();
        g.translate(left, top);
        g.scale(s, s);
        MestoKresba.draw(g, model, t, false, null, 1, null, { left: wx0, right: wx0 + sw, top: wy0, bottom: 1530, scale: s }, [], [], [], [], [], []);
        g.restore();
        frames.push(cv.toDataURL('image/png'));
      }
      return frames;
    }""")
    sea_frames = [decode_data_url(u) for u in sea_frames_raw]
    sea_gif = ARTIFACT_DIR / "Etapa1_anim_more_plaz.gif"
    sea_frames[0].save(
        sea_gif,
        save_all=True,
        append_images=sea_frames[1:],
        duration=200,
        loop=0,
        optimize=True,
    )
    save_contact_strip(
        sea_frames,
        [0, 5, 10, 15],
        capture_dir / "strip_more_plaz.png",
        lambda i: f"More & Plaz t={i * 0.22:.2f}s",
    )

    # 4. 20-frame Brisk Player Walk animation across central plaza/avenue (every 0.15 s)
    # Render using real MestoKresba.draw with live player walker pose stepping deterministically!
    walk_data = p_day.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      let town = null;
      const origDraw = MestoKresba.draw;
      MestoKresba.draw = function(...a) { town = a[1]; return origDraw.apply(this, a); };
      aktivnyOstrov.paint();
      MestoKresba.draw = origDraw;
      if (!town || !town.streets) return { ok: false, err: 'missing town.streets' };
      const grid = town.streets;
      const canStop = (px, py) => MestoKresba.visibleStop(town, px, py);
      const w = MestoChodza.create();
      w.setStreets(grid, canStop);
      // Target east past the flowerbed zahon so preview clearly shows the clean detour around it
      const cands = [[1620, 855], [1860, 905], [1920, 898], [1120, 855]];
      let chosen = null;
      for (const [tx, ty] of cands) {
        if (w.go(tx, ty, 60, canStop)) { chosen = [tx, ty]; break; }
      }
      if (!chosen) return { ok: false };
      // Capture 20 frames at 0.15s intervals + trail samples at t=0, 1.05, 1.95, 2.85s
      const start = w.pose();
      const stepTo = (dtTotal) => {
        let rem = dtTotal;
        while (rem > 1e-6) {
          const d = Math.min(1 / 60, rem);
          w.advance(d);
          rem -= d;
        }
      };
      const seq = [start];
      for (let i = 1; i < 20; i++) {
        stepTo(0.15);
        seq.push(w.pose());
      }
      // Compute bounding box of frames so crop frames the whole walk & zahon nicely
      const xs = seq.map(p => p.x), ys = seq.map(p => p.y);
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5 - 24;
      const viewW = Math.max(420, (maxX - minX) + 220);
      const outW = 640, outH = 380;
      const sc = outW / viewW;
      const viewH = outH / sc;
      const vx0 = cx - viewW * 0.5, vy0 = cy - viewH * 0.5;
      const cv = document.createElement('canvas');
      cv.width = outW; cv.height = outH;
      const g = cv.getContext('2d');
      const model = { scene: snap, night: false, nightFraction: 0, season: 'leto', options: { items: { plaz: true, fontana: true }, stages: {} }, parks: {}, levels: {}, harbourProgress: 12, drawnItems: town.drawnItems || [], facades: town.facades || new Map(), wallHit: town.wallHit, streets: grid };
      const view = { left: vx0, right: vx0 + viewW, top: vy0, bottom: vy0 + viewH, scale: sc };
      const frames = [];
      for (let i = 0; i < seq.length; i++) {
        const t = i * 0.15;
        g.clearRect(0, 0, outW, outH);
        g.save();
        g.scale(sc, sc);
        g.translate(-vx0, -vy0);
        g.drawImage(snap, 0, 0);
        // Subtle destination pin
        g.fillStyle = 'rgba(255, 224, 92, 0.35)';
        g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        g.lineWidth = 2.5;
        g.beginPath();
        g.ellipse(chosen[0], chosen[1], 18, 9, 0, 0, Math.PI * 2);
        g.fill(); g.stroke();
        MestoKresba.draw(g, model, t, false, seq[i], 1, null, view, [], [], [], [], [], []);
        g.restore();
        frames.push(cv.toDataURL('image/png'));
      }
      // Build trail panel (4 evenly spaced poses staggered above/below so badges never overlap)
      const trailIdxs = [0, 7, 13, 19];
      g.clearRect(0, 0, outW, outH);
      g.save();
      g.scale(sc, sc);
      g.translate(-vx0, -vy0);
      g.drawImage(snap, 0, 0);
      // Dashed path ribbon
      g.strokeStyle = 'rgba(255, 240, 140, 0.88)';
      g.lineWidth = 4;
      g.setLineDash([10, 8]);
      g.beginPath();
      seq.forEach((p, idx) => idx === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y));
      g.stroke();
      g.setLineDash([]);
      trailIdxs.forEach((ti) => {
        g.save();
        g.globalAlpha = ti === 19 ? 1.0 : 0.45 + (ti / 20) * 0.45;
        MestoKresba.draw(g, model, ti * 0.15, false, seq[ti], 1, null, view, [], [], [], [], [], []);
        g.restore();
      });
      trailIdxs.forEach((ti, idx) => {
        const pt = seq[ti];
        const by = idx % 2 === 0 ? pt.y + 10 : pt.y - 84;
        g.fillStyle = 'rgba(14, 24, 38, 0.92)';
        g.strokeStyle = 'rgba(255, 240, 140, 0.72)';
        g.lineWidth = 1.5;
        g.fillRect(pt.x - 28, by, 56, 22);
        g.strokeRect(pt.x - 28, by, 56, 22);
        g.fillStyle = '#fff5b0';
        g.font = 'bold 13px sans-serif';
        g.textAlign = 'center';
        g.fillText(`${(ti * 0.15).toFixed(1).replace('.', ',')}s`, pt.x, by + 16);
      });
      g.restore();
      return { ok: true, chosen, frames, trail: cv.toDataURL('image/png'), dist: Math.round(Math.hypot(seq[19].x - seq[0].x, seq[19].y - seq[0].y)) };
    }""")
    assert walk_data["ok"], "Failed to capture player walk animation"
    walk_frames = [decode_data_url(u) for u in walk_data["frames"]]
    walk_gif = ARTIFACT_DIR / "Etapa1_anim_hrac_chodza.gif"
    walk_frames[0].save(
        walk_gif,
        save_all=True,
        append_images=walk_frames[1:],
        duration=150,
        loop=0,
        optimize=True,
    )
    save_contact_strip(
        walk_frames,
        [0, 5, 10, 15],
        capture_dir / "strip_hrac_chodza.png",
        lambda i: f"Hrac t={i * 0.15:.2f}s",
    )
    trail_img = decode_data_url(walk_data["trail"])

    # Dedicated Panel 3 night capture showing moon crescent + silvery moonlight path + lighthouse + south sea
    night_moon_img = decode_data_url(p_night.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const outW = 620, outH = 468;
      const cv = document.createElement('canvas');
      cv.width = outW; cv.height = outH;
      const g = cv.getContext('2d');
      const wx0 = 0, wy0 = 20, viewW = 1920, viewH = 1450;
      const sc = outW / viewW;
      const model = { scene: snap, night: true, nightFraction: 1, season: 'leto', options: { items: { plaz: true, fontana: true, noc: true }, stages: {} }, parks: { P1: 5 }, levels: { '18': 5 }, harbourProgress: 12, drawnItems: [], facades: new Map() };
      g.fillStyle = '#0a182e';
      g.fillRect(0, 0, outW, outH);
      g.save();
      g.scale(sc, sc);
      g.translate(-wx0, -wy0);
      g.drawImage(snap, 0, 0);
      MestoKresba.draw(g, model, 1.2, false, null, 1, null, { left: wx0, right: wx0 + viewW, top: wy0, bottom: wy0 + viewH, scale: sc }, [], [], [], [], [], []);
      g.restore();
      return cv.toDataURL('image/png');
    }"""))

    # 5. Build 2x2 preview collage (1280 x 1060)
    cw, ch = 1280, 1060
    pw, ph = 620, 468
    pad = 16
    hdr = 34
    col = Image.new("RGB", (cw, ch), (14, 24, 36))
    dr = ImageDraw.Draw(col)
    font_h = load_font(19)
    font_s = load_font(15)

    def fit_crop(im, tw, th, focus="center"):
        iw, ih = im.size
        src_r = iw / ih
        dst_r = tw / th
        if src_r > dst_r:
            nw = int(ih * dst_r)
            x0 = (iw - nw) // 2
            crop = im.crop((x0, 0, x0 + nw, ih))
        else:
            nh = int(iw / dst_r)
            if focus == "bottom":
                y0 = ih - nh
            elif focus == "top":
                y0 = 0
            else:
                y0 = (ih - nh) // 2
            crop = im.crop((0, y0, iw, y0 + nh))
        return crop.resize((tw, th), Image.Resampling.LANCZOS)

    panels = [
        (pad, pad, "1. Mobil · Deň · More a vlny (plynulé prepojenie)", fit_crop(day_mobile_img, pw, ph, "bottom")),
        (pad * 2 + pw, pad, "2. Detail pláže · 3 vlny + mokrý piesok", sea_frames[6].resize((pw, ph), Image.Resampling.LANCZOS)),
        (pad, pad * 2 + hdr + ph, "3. Noc · Mesiac, mesačná stopa a more", fit_crop(night_moon_img, pw, ph, "center")),
        (
            pad * 2 + pw,
            pad * 2 + hdr + ph,
            f"4. Chôdza hráča · {walk_info['shortSpeed']:.0f}–{walk_info['longSpeed']:.0f} px/s (predtým 25,6 px/s)",
            fit_crop(trail_img, pw, ph, "center"),
        ),
    ]
    for x, y, title, im in panels:
        dr.rectangle([x - 1, y - 1, x + pw + 1, y + hdr + ph + 1], outline=(72, 118, 148), width=2)
        dr.rectangle([x, y, x + pw, y + hdr], fill=(24, 42, 62))
        dr.text((x + 12, y + 7), title, fill=(232, 246, 255), font=font_h)
        col.paste(im, (x, y + hdr))

    # Wide info pill inside panel 4 bottom-left (zero text clipping)
    px4, py4 = pad * 2 + pw + 12, pad * 2 + hdr + ph + hdr + ph - 50
    dr.rectangle([px4, py4, px4 + 548, py4 + 38], fill=(16, 28, 44), outline=(120, 210, 235), width=1)
    t_str = f"{walk_info['transitionSec']:.2f}".replace(".", ",")
    e_str = f"{walk_info['maxPhaseErr']:.4f}".replace(".", ",")
    dr.text(
        (px4 + 12, py4 + 10),
        f"Štart/stop: {t_str}s (predtým 0,35s) · Chyba kroku: {e_str}",
        fill=(220, 252, 245),
        font=font_s,
    )

    collage_path = ARTIFACT_DIR / "Etapa1_More_a_Hrac_nahlad.png"
    col.save(collage_path)
    return {
        "sea_gif": str(sea_gif),
        "walk_gif": str(walk_gif),
        "collage": str(collage_path),
        "walk_dist_2_85s": walk_data["dist"],
    }


def run_engine(browser, name: str, base: str, capture_dir: Path | None):
    errors = []

    # 0. Clean Z08 benchmark FIRST (uncontaminated by prior 2K offscreen canvases / GC)
    ctx_z08, p_z08 = open_page(browser, base, "2026-01-15T23:30:00Z", make_save(noc=True, seasons=["zima"]), errors, vp=(390, 844), dpr=2, is_mobile=True)
    p_z08.locator("#otvor-obchod").click()
    p_z08.wait_for_selector("#mesto-dialog[open]", timeout=10000)
    p_z08.wait_for_timeout(500)
    p_z08.evaluate("() => { aktivnyOstrov.resetPeakRam(); }")
    z08 = p_z08.evaluate("""() => new Promise(resolve => {
      let frames = 0;
      const t0 = performance.now();
      function step(now) {
        frames++;
        if (now - t0 >= 3000) {
          const m = aktivnyOstrov.metrics();
          const v7 = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav') || '{}').verzia === 7;
          resolve({
            fps: Math.round((frames * 1000 / (now - t0)) * 10) / 10,
            curMiB: m.currentBitmapRamMiB,
            peakMiB: m.peakBitmapRamMiB,
            v7,
          });
          return;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    })""")
    ctx_z08.close()
    assert z08["fps"] >= 30.0 and z08["peakMiB"] < 95.0 and z08["v7"], z08

    # 1. Summer Day full71: player speed + zero foot-slide + sea diffs + guards
    ctx_day, p_day = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(390, 844), dpr=2, is_mobile=True)

    walk_info = p_day.evaluate("""() => {
      let town = null;
      const origDraw = MestoKresba.draw;
      MestoKresba.draw = function(...a) { town = a[1]; return origDraw.apply(this, a); };
      aktivnyOstrov.paint();
      MestoKresba.draw = origDraw;
      if (!town || !town.streets) return { shortR: { ok: false }, longR: { ok: false }, fixtureChk: { ok: false } };
      const grid = town.streets;
      const canStop = (px, py) => MestoKresba.visibleStop(town, px, py);
      const depth = MestoChodza.depth;

      const measureRoute = (targets, label) => {
        const w = MestoChodza.create();
        w.setStreets(grid, canStop);
        let picked = null;
        for (const [tx, ty, reach] of targets) {
          if (w.go(tx, ty, reach, canStop)) { picked = [tx, ty]; break; }
        }
        if (!picked) return { ok: false, label };
        let t = 0, transSec = null, maxPhaseErr = 0, totalGround = 0, steadyTime = 0, peakGroundSpeed = 0;
        let prev = w.pose();
        let steps = 0;
        while (steps < 1800) {
          w.advance(1 / 60);
          t += 1 / 60;
          steps++;
          const cur = w.pose();
          const dist = Math.hypot(cur.x - prev.x, (cur.y - prev.y) / depth);
          if (cur.walking && transSec === null) transSec = t;
          if (prev.walking && cur.walking && dist > 1e-4) {
            const baseSpeed = MestoChodza.cycle * MestoChodza.scaleAt(prev.y);
            const rawD = ((cur.phase - prev.phase) % 32 + 32) % 32;
            const expD = (32 * dist / baseSpeed) % 32;
            const err = Math.min(Math.abs(rawD - expD), Math.abs(rawD - expD + 32), Math.abs(rawD - expD - 32));
            if (err > maxPhaseErr) maxPhaseErr = err;
            totalGround += dist;
            steadyTime += 1 / 60;
            const inst = dist * 60;
            if (inst > peakGroundSpeed) peakGroundSpeed = inst;
          }
          prev = cur;
          if (!cur.target && !cur.turning) break;
        }
        return {
          ok: true,
          label,
          picked,
          arrived: !prev.target,
          arriveSec: Math.round(t * 100) / 100,
          transitionSec: Math.round((transSec ?? t) * 1000) / 1000,
          meanSteadySpeed: steadyTime > 0 ? Math.round((totalGround / steadyTime) * 100) / 100 : 0,
          peakSpeed: Math.round(peakGroundSpeed * 100) / 100,
          totalGround: Math.round(totalGround * 10) / 10,
          maxPhaseErr: Math.round(maxPhaseErr * 10000) / 10000,
        };
      };

      const shortR = measureRoute([[1540, 898, 40], [1180, 898, 40], [1360, 1080, 40]], 'short');
      const longR = measureRoute([[1860, 905, 60], [1900, 905, 60], [860, 905, 60], [1960, 905, 95]], 'long');

      // Permanent decoration-avoidance check on real town.streets (same baseRows as chodza.js!)
      const baseRows = { ovocny_strom: 51, socha: 44, lampa: 84 };
      const items = town.drawnItems.filter(o => o.isShop);
      const checkedItems = items.filter(o => ['zahon', 'lavicka', 'fontana', 'lampa', 'socha', 'ovocny_strom'].includes(o.id));
      const step = MESTO_DATA.w / 906;
      const gridHits = [];
      for (let i = 0; i < grid.length; i++) if (grid[i]) {
        const x = (i % 906 + 0.5) * step, y = (Math.floor(i / 906) + 0.5) * step;
        for (const it of checkedItems) {
          if (y >= it.y + (baseRows[it.id] || 0) && town.wallHit(it, x, y)) {
            if (gridHits.length < 5) gridHits.push({ id: it.id, x: Math.round(x), y: Math.round(y) });
          }
        }
      }
      const walkHits = [];
      let routesChecked = 0;
      const checkRoute = (label, tx, ty, sx, sy) => {
        const w = MestoChodza.create();
        w.setStreets(grid, canStop);
        if (sx != null) { w.go(sx, sy, 20); w.settle(); }
        if (!w.go(tx, ty, 95, canStop)) return;
        routesChecked++;
        for (let s = 0; (w.pose().target || w.pose().turning) && s < 2400; s++) {
          w.advance(1 / 60);
          const { x, y } = w.pose();
          for (const it of checkedItems) {
            if (y >= it.y + (baseRows[it.id] || 0) && town.wallHit(it, x, y)) {
              if (walkHits.length < 5) walkHits.push({ label, obj: it.id, x: Math.round(x), y: Math.round(y) });
            }
          }
        }
      };
      for (const it of checkedItems) {
        if (it.anchor) checkRoute('to:' + it.id, it.anchor[0], it.anchor[1]);
      }
      checkRoute('east_past_zahon', 1620, 855);
      checkRoute('east_avenue', 1860, 905);
      checkRoute('west_past_lavicka', 1120, 855);
      checkRoute('stadium_fountain_E_to_W', 2050, 956, 2120, 956);
      checkRoute('stadium_fountain_N_to_S', 2085, 982, 2085, 932);

      return {
        shortR,
        longR,
        fixtureChk: {
          ok: checkedItems.length === 6 && gridHits.length === 0 && walkHits.length === 0 && routesChecked >= 10,
          checked: checkedItems.map(i => i.id),
          routesChecked,
          gridHits,
          walkHits,
        },
      };
    }""")
    sr = walk_info["shortR"]
    lr = walk_info["longR"]
    fc = walk_info["fixtureChk"]
    assert sr["ok"] and sr["arrived"] and sr["meanSteadySpeed"] >= 44.0, sr
    assert sr["transitionSec"] <= 0.22 and sr["maxPhaseErr"] < 0.05, sr
    assert lr["ok"] and lr["arrived"] and lr["totalGround"] > 500 and lr["meanSteadySpeed"] >= 50.0 and lr["peakSpeed"] >= 52.0 and lr["arriveSec"] < 15.5, lr
    assert lr["maxPhaseErr"] < 0.05, lr
    assert fc["ok"], f"Decoration collision check failed: {fc}"

    # Sea animation & zero-leak guards on 2720x1530 isolated scene canvas
    sea_info = p_day.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const cv = document.createElement('canvas');
      cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const model = { night: false, nightFraction: 0, options: { items: { plaz: true, fontana: true } }, parks: { P1: 5 }, levels: { '18': 5 }, harbourProgress: 12 };
      const drawAt = (t) => {
        g.clearRect(0, 0, 2720, 1530);
        g.drawImage(snap, 0, 0);
        MestoProstredie.drawUnderActors(g, model, t, false, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, null, null, []);
      };
      const grab = (x, y, w, h) => new Uint8ClampedArray(g.getImageData(x, y, w, h).data);
      const stats = (a, b) => {
        let maxD = 0, sum = 0;
        const px = a.length / 4;
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
          if (d > maxD) maxD = d;
          sum += d;
        }
        return { max: maxD, mean: Math.round((sum / px) * 100) / 100 };
      };
      g.clearRect(0, 0, 2720, 1530);
      g.drawImage(snap, 0, 0);
      const baseSky = grab(700, 260, 1280, 200);
      const baseCape = grab(2550, 520, 75, 105);
      const baseNW = grab(340, 320, 200, 70);

      const times = [0.0, 1.4, 2.8];
      const seaBufs = [], beachBufs = [];
      let skylineLeak = 0, capeLeak = 0, nwMountainLeak = 0;
      for (const t of times) {
        drawAt(t);
        seaBufs.push(grab(300, 1425, 2100, 100));
        beachBufs.push(grab(1050, 1372, 710, 50));
        skylineLeak = Math.max(skylineLeak, stats(baseSky, grab(700, 260, 1280, 200)).max);
        capeLeak = Math.max(capeLeak, stats(baseCape, grab(2550, 520, 75, 105)).max);
        nwMountainLeak = Math.max(nwMountainLeak, stats(baseNW, grab(340, 320, 200, 70)).max);
      }
      let southSeaDiff = 0, southSeaMean = 0, southBeachDiff = 0, southBeachMean = 0;
      for (let i = 0; i < times.length; i++) {
        for (let j = i + 1; j < times.length; j++) {
          const s = stats(seaBufs[i], seaBufs[j]);
          const b = stats(beachBufs[i], beachBufs[j]);
          if (s.max > southSeaDiff) southSeaDiff = s.max;
          if (s.mean > southSeaMean) southSeaMean = s.mean;
          if (b.max > southBeachDiff) southBeachDiff = b.max;
          if (b.mean > southBeachMean) southBeachMean = b.mean;
        }
      }
      cv.width = 1; cv.height = 1;
      return { southSeaDiff, southSeaMean, southBeachDiff, southBeachMean, skylineLeak, capeLeak, nwMountainLeak };
    }""")
    assert sea_info["southSeaDiff"] > 28, sea_info
    assert sea_info["southBeachDiff"] > 35, sea_info
    assert sea_info["skylineLeak"] == 0, sea_info
    assert sea_info["capeLeak"] == 0, sea_info
    assert sea_info["nwMountainLeak"] == 0, sea_info

    # Live mobile 390x844 DPR 2 extended sea animation + seam check
    p_day.evaluate("() => { aktivnyOstrov.changeZoom(0.01); aktivnyOstrov.paint(); }")
    p_day.wait_for_timeout(150)
    ext_day = p_day.evaluate("""async () => {
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const geo = aktivnyOstrov.geometry();
      const dpr = cv.width / geo.cw;
      const pw = cv.width, ph = cv.height;
      const top = Math.round((geo.ch / 2 - geo.y * geo.s) * dpr);
      const bottom = Math.round((geo.ch / 2 + (1530 - geo.y) * geo.s) * dpr);
      const rowDiff = (y1, y2) => {
        const a = g.getImageData(0, y1, pw, 1).data;
        const b = g.getImageData(0, y2, pw, 1).data;
        let sum = 0;
        for (let i = 0; i < a.length; i += 4) sum += (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2])) / 3;
        return Math.round((sum / pw) * 100) / 100;
      };
      const topSeam = rowDiff(Math.max(0, top - 2), Math.min(ph - 1, top + 2));
      const botSeam = rowDiff(Math.max(0, bottom - 2), Math.min(ph - 1, bottom + 2));
      const extH = Math.min(180, Math.max(16, ph - bottom - 12));
      const a = new Uint8ClampedArray(g.getImageData(0, bottom + 6, pw, extH).data);
      await new Promise(r => setTimeout(r, 900));
      const b = g.getImageData(0, bottom + 6, pw, extH).data;
      let extSeaAnimDiff = 0;
      for (let i = 0; i < a.length; i += 4) {
        const d = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
        if (d > extSeaAnimDiff) extSeaAnimDiff = d;
      }
      const names = aktivnyOstrov.metrics().currentBreakdown.map(i => i.name);
      return {
        topSeam,
        botSeam,
        extSeaAnimDiff,
        hasWaterTile: names.includes('prostredie:waterTile'),
        hasWaveSwell: names.includes('prostredie:waveSwell'),
      };
    }""")
    assert ext_day["hasWaterTile"] and ext_day["hasWaveSwell"], ext_day
    assert ext_day["topSeam"] < 10.0 and ext_day["botSeam"] < 10.0, ext_day
    assert ext_day["extSeaAnimDiff"] > 16, ext_day

    # 2. Night page: moonlight centroid + Z08 FPS / RAM + captures
    ctx_night, p_night = open_page(browser, base, "2026-07-15T23:30:00Z", make_save(noc=True), errors, vp=(390, 844), dpr=2, is_mobile=True)
    moon_chk = p_night.evaluate("""() => {
      const snap = aktivnyOstrov.snapshot();
      const cv = document.createElement('canvas');
      cv.width = 2720; cv.height = 1530;
      const g = cv.getContext('2d');
      const model = { scene: snap, night: true, nightFraction: 1, season: 'leto', options: { items: { plaz: true, fontana: true, noc: true }, stages: {} }, parks: { P1: 5 }, levels: { '18': 5 }, harbourProgress: 12, drawnItems: [], facades: new Map() };
      g.drawImage(snap, 0, 0);
      const baseMoon = new Uint8ClampedArray(g.getImageData(76, 315, 160, 165).data);
      MestoKresba.draw(g, model, 1.0, false, null, 1, null, { left: 0, right: 2720, top: 0, bottom: 1530, scale: 0.5 }, [], [], [], [], [], []);
      const withMoon = g.getImageData(76, 315, 160, 165).data;
      const moonImg = g.getImageData(100, 62, 112, 60).data;
      let mSum = 0, mCnt = 0;
      for (let y = 0; y < 60; y++) for (let x = 0; x < 112; x++) {
        const idx = (y * 112 + x) * 4;
        if (moonImg[idx] > 200 && moonImg[idx+1] > 200 && moonImg[idx+2] > 170) { mSum += 100 + x; mCnt++; }
      }
      const moonCenterX = mCnt ? Math.round((mSum / mCnt) * 10) / 10 : -1;
      let moonPathDiff = 0, pSum = 0, pW = 0;
      for (let y = 3; y < 159; y++) for (let x = 0; x < 160; x++) {
        const i = (y * 160 + x) * 4;
        const d = Math.max(Math.abs(withMoon[i]-baseMoon[i]), Math.abs(withMoon[i+1]-baseMoon[i+1]), Math.abs(withMoon[i+2]-baseMoon[i+2]));
        if (d > moonPathDiff) moonPathDiff = d;
        if (d > 18) { pSum += (76 + x) * d; pW += d; }
      }
      const pathCenterX = pW ? Math.round((pSum / pW) * 10) / 10 : -1;
      cv.width = 1; cv.height = 1;
      return { moonPathDiff, moonCenterX, pathCenterX };
    }""")
    assert moon_chk["moonPathDiff"] > 28, moon_chk
    assert abs(moon_chk["moonCenterX"] - moon_chk["pathCenterX"]) <= 12, moon_chk

    capture_res = None
    if capture_dir is not None:
        capture_res = build_captures(
            p_day,
            p_night,
            capture_dir,
            {
                "shortSpeed": sr["meanSteadySpeed"],
                "longSpeed": lr["peakSpeed"],
                "transitionSec": sr["transitionSec"],
                "maxPhaseErr": max(sr["maxPhaseErr"], lr["maxPhaseErr"]),
            },
        )

    ctx_day.close()
    ctx_night.close()

    # 3. Reduced motion check (rmDiff == 0)
    ctx_rm, p_rm = open_page(browser, base, "2026-07-15T12:00:00Z", make_save(noc=False), errors, vp=(390, 844), dpr=2, is_mobile=True, reduced_motion=True)
    rm_diff = p_rm.evaluate("""async () => {
      aktivnyOstrov.changeZoom(0.01);
      aktivnyOstrov.paint();
      const cv = document.querySelector('#ostrov canvas');
      const g = cv.getContext('2d');
      const a = new Uint8ClampedArray(g.getImageData(0, 0, cv.width, cv.height).data);
      await new Promise(r => setTimeout(r, 800));
      aktivnyOstrov.paint();
      const b = g.getImageData(0, 0, cv.width, cv.height).data;
      let m = 0;
      for (let i = 0; i < a.length; i += 4) {
        const d = Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2]));
        if (d > m) m = d;
      }
      return m;
    }""")
    ctx_rm.close()
    assert rm_diff == 0, f"Reduced motion drift: {rm_diff}"
    assert not errors, f"{name} errors: {errors}"

    print(
        f"[{name}] PASS | short={sr['meanSteadySpeed']} px/s (trans={sr['transitionSec']}s, err={sr['maxPhaseErr']}) "
        f"| long={lr['meanSteadySpeed']}/{lr['peakSpeed']} px/s ({lr['totalGround']} px in {lr['arriveSec']}s, err={lr['maxPhaseErr']}) "
        f"| fixtures={fc['checked']} ({fc['routesChecked']} routes, gridHits=0, walkHits=0) "
        f"| sea={sea_info} | ext={ext_day} | moon={moon_chk} "
        f"| Z08={z08['fps']} FPS (emulated), {z08['peakMiB']} MiB (<95) | rmDiff={rm_diff} | errors=0",
        flush=True,
    )
    if capture_res:
        print(f"CAPTURES: {json.dumps(capture_res)}", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    ap.add_argument("--capture-dir", type=Path, default=None)
    args = ap.parse_args()

    handler = functools.partial(QuietHandler, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    base = f"http://127.0.0.1:{port}/hra/index.html"
    try:
        with sync_playwright() as pw:
            b = getattr(pw, args.engine).launch()
            try:
                run_engine(b, args.engine, base, args.capture_dir)
            finally:
                b.close()
    finally:
        srv.shutdown()


if __name__ == "__main__":
    main()
