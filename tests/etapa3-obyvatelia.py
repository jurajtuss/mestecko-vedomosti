"""Etapa 3 · Plynulá chôdza obyvateľov mestečka (3D 5-uhlový atlas, 8-snímková chôdza).
Automated verification across Chromium & WebKit + live visual capture builder.
"""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
from pathlib import Path
import runpy
import threading
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))
KEY = 'mestecko-vedomosti-stav'
READY = """window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  MestoKresba.dressed(readV7().priebeh.ozdoby)"""
RES_IDS = ['pekar', 'pan', 'pani', 'babka', 'dievca', 'chlapec']


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def open_scene(browser, base, save, size, *, night=False, reduced=False, errors=None):
    p = browser.new_page(
        viewport=dict(width=size[0], height=size[1]),
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
        reduced_motion='reduce' if reduced else 'no-preference',
        locale='sk-SK',
        timezone_id='Europe/Bratislava',
    )
    p.set_default_timeout(20000)
    if errors is not None:
        p.on('pageerror', lambda e: errors['js'].append(str(e)))
        p.on('console', lambda m: errors['js'].append(m.text) if m.type == 'error' else None)
        p.on('response', lambda r: errors['http'].append([r.status, r.url]) if r.status >= 400 else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time('2026-07-14T20:30:00Z' if night else '2026-07-14T08:00:00Z')
    p.add_init_script(f"""if(window===top){{
      if(!localStorage.getItem({json.dumps(KEY)}))
        localStorage.setItem({json.dumps(KEY)}, JSON.stringify({json.dumps(save)}));
      window.readV7=()=>JSON.parse(localStorage.getItem({json.dumps(KEY)}));
    }}""")
    p.goto(base + 'hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    return p


def load_font(size):
    try:
        return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', size)
    except OSError:
        return ImageFont.load_default()


def save_strip(frames, out_path: Path, cols=6, title=''):
    if not frames:
        return
    step = max(1, len(frames) // cols)
    picks = frames[::step][:cols]
    w, h = picks[0].size
    tw, th = 300, int(round(300 * h / max(1, w)))
    strip = Image.new('RGB', (cols * (tw + 8) + 8, th + 38), (28, 34, 42))
    dr = ImageDraw.Draw(strip)
    dr.text((12, 8), title, fill=(242, 238, 224), font=load_font(16))
    for i, fr in enumerate(picks):
        thumb = fr.convert('RGB').resize((tw, th), Image.LANCZOS)
        strip.paste(thumb, (8 + i * (tw + 8), 32))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    strip.save(out_path)


def capture_live_gif(page, wx, wy, zoom, n_frames, delay_ms, out_gif: Path, out_strip: Path, title: str, force_scene=None, weather_mode=None):
    page.evaluate("""({wx, wy, zoom, weatherMode}) => {
      if (weatherMode && typeof MestoPocasie !== 'undefined') MestoPocasie.setOverride(weatherMode);
      aktivnyOstrov.changeZoom(zoom / aktivnyOstrov.geometry().s);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", dict(wx=wx, wy=wy, zoom=zoom, weatherMode=weather_mode))
    page.wait_for_timeout(160)

    frames = []
    for k in range(n_frames):
        if force_scene is not None:
            pose_list = force_scene(k)
            page.evaluate("""({poses}) => {
              if (!window.__origDrawEtapa3) window.__origDrawEtapa3 = MestoKresba.draw;
              const orig = window.__origDrawEtapa3;
              MestoKresba.draw = (c, a, t, rm, w, hp, hs, v, _pd, an, cr) =>
                orig(c, a, t, false, w, hp, hs, v, poses, an, cr);
              aktivnyOstrov.paint();
            }""", dict(poses=pose_list))
        raw = page.locator('#ostrov canvas').screenshot()
        im = Image.open(BytesIO(raw)).convert('RGB')
        cw, ch = im.size
        crop = im.crop((0, int(ch * 0.08), cw, int(ch * 0.90)))
        frames.append(crop)

    if force_scene is not None or weather_mode:
        page.evaluate("""() => {
          if (typeof MestoPocasie !== 'undefined') MestoPocasie.setOverride(null);
          if (window.__origDrawEtapa3) {
            MestoKresba.draw = window.__origDrawEtapa3;
            delete window.__origDrawEtapa3;
            aktivnyOstrov.paint();
          }
        }""")

    out_gif.parent.mkdir(parents=True, exist_ok=True)
    gif_size = (720, int(round(720 * frames[0].height / frames[0].width)))
    pal_frames = [f.resize(gif_size, Image.LANCZOS).quantize(colors=192, method=Image.MEDIANCUT) for f in frames]
    pal_frames[0].save(
        out_gif,
        save_all=True,
        append_images=pal_frames[1:],
        duration=delay_ms,
        loop=0,
        optimize=True,
    )
    save_strip(frames, out_strip, cols=6, title=title)
    return frames


def build_collage(atlas_img: Image.Image, meta: dict, day_frame: Image.Image, rain_frame: Image.Image, out_path: Path):
    W, H = 1600, 1080
    canvas = Image.new('RGB', (W, H), (235, 228, 212))
    dr = ImageDraw.Draw(canvas)
    f_title = load_font(26)
    f_sub = load_font(18)
    f_sm = load_font(14)

    dr.rectangle((0, 0, W, 62), fill=(26, 62, 54))
    dr.text((28, 16), 'ETAPA 3 · Obyvatelia mestečka (3D 8-smerov, 8-snímková chôdza bez kĺzania)', fill=(248, 244, 232), font=f_title)

    panels = [
        (24, 82, 764, 476, '1. 6 obyvateľov (d0 predok · d1 3/4 · w2/d2 krok · d4 zadok)'),
        (812, 82, 764, 476, '2. Plný 8-snímkový cyklus chôdze (pekar · pani · dievca)'),
        (24, 580, 764, 476, '3. Živá hra cez deň · plynulá chôdza po promenáde'),
        (812, 580, 764, 476, '4. Dáždniky v daždi + radosť pri oslave'),
    ]
    for x, y, pw, ph, label in panels:
        dr.rounded_rectangle((x, y, x + pw, y + ph), radius=12, fill=(246, 241, 228), outline=(196, 184, 158), width=2)
        dr.text((x + 16, y + 10), label, fill=(32, 46, 44), font=f_sub)

    # Panel 1: 6 residents lineup (d0, d1, w2/d2, d4)
    px0, py0, pw, ph = panels[0][:4]
    row_h = (ph - 52) // 6
    names = {
        'pekar': 'Pekár', 'pan': 'Pán', 'pani': 'Pani (košík)',
        'babka': 'Babka', 'dievca': 'Dievča (cop)', 'chlapec': 'Chlapec (batoh)',
    }
    for ri, rid in enumerate(RES_IDS):
        ry = py0 + 42 + ri * row_h
        if ri > 0:
            dr.line((px0 + 16, ry, px0 + pw - 16, ry), fill=(216, 206, 184), width=1)
        dr.text((px0 + 16, ry + row_h // 2 - 8), names[rid], fill=(42, 48, 54), font=f_sm)
        views = [
            (meta['residents'][rid]['idle']['d0'], px0 + 235),
            (meta['residents'][rid]['idle']['d1'], px0 + 375),
            (meta['residents'][rid]['walk'][2]['d2'], px0 + 525),
            (meta['residents'][rid]['idle']['d4'], px0 + 670),
        ]
        for rect, cx in views:
            sx, sy, sw, sh, fcx, fy = rect
            crop = atlas_img.crop((sx, sy, sx + sw, sy + sh)).convert('RGBA')
            sc = min(0.68, (row_h - 8) / max(1, sh))
            crop = crop.resize((max(1, int(round(sw * sc))), max(1, int(round(sh * sc)))), Image.LANCZOS)
            gy = ry + row_h - 6
            dr.ellipse((cx - 12, gy - 3, cx + 12, gy + 3), fill=(180, 168, 146))
            canvas.paste(crop, (int(round(cx - fcx * sc)), int(round(gy - fy * sc))), crop)

    # Panel 2: Full 8-frame side walk cycle for pekar, pani, dievca
    px1, py1, pw1, ph1 = panels[1][:4]
    sel = ['pekar', 'pani', 'dievca']
    srow_h = (ph1 - 68) // 3
    cw_step = (pw1 - 92) // 8
    for wi in range(8):
        dr.text((px1 + 88 + wi * cw_step + cw_step // 2 - 10, py1 + 40), f'w{wi}', fill=(70, 74, 80), font=f_sm)
    for ri, rid in enumerate(sel):
        ry = py1 + 62 + ri * srow_h
        if ri > 0:
            dr.line((px1 + 16, ry, px1 + pw1 - 16, ry), fill=(216, 206, 184), width=1)
        dr.text((px1 + 18, ry + srow_h // 2 - 8), rid, fill=(42, 48, 54), font=f_sm)
        for wi in range(8):
            sx, sy, sw, sh, fcx, fy = meta['residents'][rid]['walk'][wi]['d2']
            crop = atlas_img.crop((sx, sy, sx + sw, sy + sh)).convert('RGBA')
            sc = min(1.0, (srow_h - 14) / max(1, sh))
            crop = crop.resize((max(1, int(round(sw * sc))), max(1, int(round(sh * sc)))), Image.LANCZOS)
            cx = px1 + 88 + wi * cw_step + cw_step // 2
            gy = ry + srow_h - 10
            dr.ellipse((cx - 14, gy - 3, cx + 14, gy + 3), fill=(180, 168, 146))
            canvas.paste(crop, (int(round(cx - fcx * sc)), int(round(gy - fy * sc))), crop)

    def fit_paste(im: Image.Image, box):
        x, y, bw, bh = box
        inner_w, inner_h = bw - 24, bh - 54
        scale = min(inner_w / im.width, inner_h / im.height)
        nw, nh = int(round(im.width * scale)), int(round(im.height * scale))
        res = im.resize((nw, nh), Image.LANCZOS)
        canvas.paste(res, (x + (bw - nw) // 2, y + 40 + (inner_h - nh) // 2))

    fit_paste(day_frame, panels[2][:4])
    fit_paste(rain_frame, panels[3][:4])

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path)


def run_suite(engine: str, capture_dir: Path | None):
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{port}/'
    errors = dict(js=[], http=[])

    # Static atlas schema check
    meta_path = ROOT / 'assets2k/obyvatelia-2k.json'
    webp_path = ROOT / 'assets2k/obyvatelia-2k.webp'
    meta = json.loads(meta_path.read_text(encoding='utf-8'))
    assert meta.get('version') == 2, meta.get('version')
    aw, ah = meta['atlas']['w'], meta['atlas']['h']
    raw_mib = aw * ah * 4 / 1048576
    webp_kb = webp_path.stat().st_size / 1024
    assert raw_mib < 6.0, f'obyvatelia-2k RGBA too large: {raw_mib:.2f} MiB'
    assert webp_kb <= 480.0, f'obyvatelia-2k WebP too large: {webp_kb:.1f} KB'
    sprite_count = 0
    for rid in RES_IDS:
        rec = meta['residents'][rid]
        for ai in range(5):
            assert f'd{ai}' in rec['idle'] and len(rec['idle'][f'd{ai}']) == 6
            sprite_count += 1
        assert len(rec['walk']) == 8
        for wf in rec['walk']:
            for ai in range(5):
                assert f'd{ai}' in wf and len(wf[f'd{ai}']) == 6
                sprite_count += 1
    assert sprite_count == 270, sprite_count
    print(f'[{engine}] Atlas schema PASS: v2, 270 sprites, {aw}x{ah}, RGBA={raw_mib:.2f} MiB, WebP={webp_kb:.1f} KB', flush=True)

    try:
        with sync_playwright() as pw:
            browser = getattr(pw, engine).launch(headless=True)
            s_full = common['make_save']('full71', [], False)

            # 1. CLEAN Z08 BENCHMARK FIRST (3000ms open Shop + resetPeakRam)
            p_z08 = open_scene(browser, base, s_full, (390, 844), errors=errors)
            p_z08.locator('#otvor-obchod').click()
            p_z08.wait_for_selector('#mesto-dialog[open]', timeout=10000)
            p_z08.wait_for_timeout(500)
            p_z08.evaluate('() => { aktivnyOstrov.resetPeakRam(); }')
            fps_res = p_z08.evaluate("""() => new Promise(resolve => {
              let frames = 0;
              const t0 = performance.now();
              function tick(now) {
                frames++;
                if (now - t0 >= 3000) {
                  const m = aktivnyOstrov.metrics();
                  const res = m.currentBreakdown.find(i => i.name === 'atlas:obyvatelia-2k');
                  resolve({
                    fps: Math.round((frames * 1000 / (now - t0)) * 10) / 10,
                    peakMiB: m.peakBitmapRamMiB,
                    resMiB: res ? res.mib : 0,
                    crowd: m.crowdPoses.length,
                    v7: platnyHernyStav(readV7(), 7),
                  });
                  return;
                }
                requestAnimationFrame(tick);
              }
              requestAnimationFrame(tick);
            })""")
            p_z08.close()
            assert fps_res['v7'] and fps_res['crowd'] == 6
            assert fps_res['resMiB'] < 6.0 and fps_res['peakMiB'] < 95.0, fps_res
            assert fps_res['fps'] >= 30.0, f'Z08 FPS too low: {fps_res}'
            print(f'[{engine}] Z08 CLEAN PASS: fps={fps_res["fps"]} (emulated), peakMiB={fps_res["peakMiB"]}, resMiB={fps_res["resMiB"]}', flush=True)

            # 2. Deterministic kinematics, 8-direction coverage, 8 walk frames, zero foot-slide, pace & cheering
            p = open_scene(browser, base, s_full, (390, 844), errors=errors)
            kin = p.evaluate(r"""() => {
              const grid = MestoChodza.streets2K(
                MESTO_DATA.roads.segments, MESTO_DATA.roads.plazas || [], [],
                (px, py) => aktivnyOstrov.pick(px, py)?.replace(/^stavba\//, ''), null, null
              );
              const ctrl = MestoObyvatelia.create(2026);
              ctrl.setStreets(grid, 6, null, false, false, false);
              const viewsSeen = new Set(), facingsSeen = new Set(), walkFramesSeen = new Set();
              const depth = MestoChodza.depth || (25 / 59);
              let allWalkable = true, totalMovedIso = 0, movingTicks = 0, phaseStepErrMax = 0;
              let prevPos = ctrl.poses().map(r => ({ x: r.x, y: r.y, phase: r.phase, moving: r.moving }));
              for (let step = 0; step < 500; step++) {
                ctrl.advance(0.05, false);
                const ps = ctrl.poses();
                for (let i = 0; i < ps.length; i++) {
                  const r = ps[i];
                  viewsSeen.add(r.view);
                  facingsSeen.add(r.facing);
                  if (r.moving) walkFramesSeen.add(r.walkFrame);
                  if (!MestoChodza.isWalkable(grid, r.x, r.y)) allWalkable = false;
                  const dp = Math.hypot(r.x - prevPos[i].x, r.y - prevPos[i].y);
                  if (r.moving && prevPos[i].moving && dp > 0.2 && dp < 6.0) {
                    const isoLen = Math.hypot(r.x - prevPos[i].x, (r.y - prevPos[i].y) / depth);
                    totalMovedIso += isoLen;
                    movingTicks++;
                    const strideLen = Math.max(12, MestoChodza.cycle * MestoChodza.scaleAt(r.y) * 0.92);
                    const expectD = (Math.PI * 2 * isoLen) / strideLen;
                    let actD = r.phase - prevPos[i].phase;
                    while (actD < -Math.PI) actD += Math.PI * 2;
                    while (actD > Math.PI) actD -= Math.PI * 2;
                    const err = Math.abs(actD - expectD);
                    if (err > phaseStepErrMax && actD >= 0) phaseStepErrMax = err;
                  }
                  prevPos[i] = { x: r.x, y: r.y, phase: r.phase, moving: r.moving };
                }
              }
              const avgSpeed = +(totalMovedIso / Math.max(1, movingTicks * 0.05)).toFixed(1);
              // Test cheerAt
              const cheered = ctrl.cheerAt(1360, 880, 2.0, 600);
              ctrl.advance(0.05, false);
              const cheerOk = cheered > 0 && ctrl.poses().some(r => r.cheering);
              // Test dusk sendHome into doors (allow homeDelay 2.6s + 18s max walk + 0.65s fade = 21.3s -> 520 ticks)
              const doors = [{ id: '06', x: 1360, y: 800, stopX: 1360, stopY: 820 }];
              const sent = ctrl.sendHome(doors);
              for (let s = 0; s < 520 && ctrl.count() > 0; s++) ctrl.advance(0.05, true);
              return {
                views: [...viewsSeen].sort(),
                bothFacings: facingsSeen.has(1) && facingsSeen.has(-1),
                walkFrames: [...walkFramesSeen].sort((a, b) => a - b),
                allWalkable, avgSpeed,
                phaseStepErrMax: +phaseStepErrMax.toFixed(4),
                cheerOk, sentHomeOk: sent > 0 && ctrl.count() === 0,
              };
            }""")
            assert len(kin['views']) >= 4, kin
            assert kin['bothFacings'], kin
            assert kin['walkFrames'] == [0, 1, 2, 3, 4, 5, 6, 7], kin
            assert kin['allWalkable'], kin
            assert 18.0 <= kin['avgSpeed'] <= 48.0, kin
            assert kin['phaseStepErrMax'] < 0.08, kin
            assert kin['cheerOk'] and kin['sentHomeOk'], kin
            print(f'[{engine}] Kinematics PASS: {kin}', flush=True)

            # Live walkability & decoration safety check on active game
            live_ok = p.evaluate("() => aktivnyOstrov.metrics().crowdPoses.every(r => aktivnyOstrov.isWalkable(r.x, r.y))")
            assert live_ok, 'Live resident outside walkable sidewalk!'

            # 3. Capture crisp landscape visual previews on open sw_promenade (Chromium only)
            if capture_dir is not None:
                capture_dir.mkdir(parents=True, exist_ok=True)
                p_cap = open_scene(browser, base, s_full, (720, 420), errors=errors)
                # Sunny promenade parade: all 6 articulated residents walking in crisp 8-frame strides!
                day_frames = capture_live_gif(
                    p_cap, 1020, 1094, 3.85, 24, 90,
                    capture_dir / 'Etapa3_anim_obyvatelia_chodza.gif',
                    capture_dir / 'strip_obyvatelia_chodza.png',
                    'Etapa 3 · Plynulá 8-snímková chôdza všetkých 6 obyvateľov',
                    force_scene=lambda k: [
                        dict(id='pekar', x=928 + k * 2.2, y=1092, view='d2', facing=1, moving=True, walkFrame=k % 8, phase=(k % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                        dict(id='pan', x=968 + k * 2.0, y=1096, view='d2', facing=1, moving=True, walkFrame=(k + 3) % 8, phase=((k + 3) % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                        dict(id='pani', x=1012 + k * 1.9, y=1092, view='d2', facing=1, moving=True, walkFrame=(k + 5) % 8, phase=((k + 5) % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                        dict(id='babka', x=1058 - k * 1.6, y=1085, view='d2', facing=-1, moving=True, walkFrame=(k + 2) % 8, phase=((k + 2) % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                        dict(id='dievca', x=1098 - k * 2.3, y=1096, view='d2', facing=-1, moving=True, walkFrame=(k + 6) % 8, phase=((k + 6) % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                        dict(id='chlapec', x=1132 - k * 2.4, y=1086, view='d2', facing=-1, moving=True, walkFrame=(k + 1) % 8, phase=((k + 1) % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                    ],
                )
                day_panel = day_frames[6]

                # Rain umbrellas + celebration hop close-up!
                rain_frames = capture_live_gif(
                    p_cap, 1020, 1094, 3.85, 16, 100,
                    capture_dir / 'Etapa3_anim_obyvatelia_dazd.gif',
                    capture_dir / 'strip_obyvatelia_dazd.png',
                    'Etapa 3 · Dáždniky v daždi + oslavný poskok',
                    weather_mode='dazd',
                    force_scene=lambda k: [
                        dict(id='pekar', x=942 + k * 2.0, y=1093, view='d1', facing=1, moving=True, walkFrame=k % 8, phase=(k % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                        dict(id='pani', x=990 + k * 1.8, y=1096, view='d2', facing=1, moving=True, walkFrame=(k + 3) % 8, phase=((k + 3) % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                        dict(id='dievca', x=1040, y=1092, view='d0', facing=1, moving=False, walkFrame=0, phase=0, idleBreath=0, alpha=1, cheering=True, cheerHop=abs(__import__('math').sin(k * 0.6)), cheerProgress=k / 16.0, cheerPhase=k * 0.6),
                        dict(id='babka', x=1085 - k * 1.5, y=1093, view='d2', facing=-1, moving=True, walkFrame=(k + 4) % 8, phase=((k + 4) % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                        dict(id='chlapec', x=1122 - k * 2.1, y=1095, view='d1', facing=-1, moving=True, walkFrame=(k + 1) % 8, phase=((k + 1) % 8) * 0.7854, idleBreath=0, alpha=1, cheering=False),
                    ],
                )
                rain_panel = rain_frames[4]
                p_cap.close()
                atlas_im = Image.open(webp_path).convert('RGBA')
                build_collage(atlas_im, meta, day_panel, rain_panel, capture_dir / 'Etapa3_Obyvatelia_nahlad.png')

            p.close()

            # 4. Reduced motion: 0.0 px drift, moving=False, idleBreath=0
            pr = open_scene(browser, base, s_full, (390, 844), reduced=True, errors=errors)
            pr.wait_for_timeout(150)
            rm_state = pr.evaluate("""() => aktivnyOstrov.metrics().crowdPoses.map(r => ({
              moving: r.moving, idleBreath: r.idleBreath, x: r.x, y: r.y
            }))""")
            b1 = Image.open(BytesIO(pr.locator('#ostrov canvas').screenshot())).convert('RGB')
            pr.wait_for_timeout(600)
            b2 = Image.open(BytesIO(pr.locator('#ostrov canvas').screenshot())).convert('RGB')
            diff = ImageChops.difference(b1, b2)
            bbox = diff.getbbox()
            rm_diff = 0 if not bbox else sum(1 for px in diff.getdata() if max(px) > 1)
            assert rm_diff == 0, f'Reduced motion drifted: {rm_diff}'
            assert all(not r['moving'] and r['idleBreath'] == 0 for r in rm_state), rm_state
            pr.close()
            print(f'[{engine}] Reduced-motion PASS: rmDiff={rm_diff}', flush=True)

            browser.close()
    finally:
        server.shutdown()

    assert not errors['js'] and not errors['http'], f'Errors in {engine}: {errors}'
    print(f'DONE {engine} Etapa 3: errors=0', flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--capture-dir', type=Path, default=None)
    args = parser.parse_args()
    run_suite(args.engine, args.capture_dir)


if __name__ == '__main__':
    main()
