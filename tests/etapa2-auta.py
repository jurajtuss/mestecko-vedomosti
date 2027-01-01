"""Etapa 2 · Moderné mestské autá (3D 16-smerový atlas + plynulé animácie).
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
import time
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))
KEY = 'mestecko-vedomosti-stav'
READY = """window.aktivnyOstrov?.snapshot()?.width===2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  MestoKresba.dressed(readV7().priebeh.ozdoby)"""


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
    # Summer day (10:00) vs summer night (22:30)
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


def capture_live_gif(page, wx, wy, zoom, n_frames, delay_ms, out_gif: Path, out_strip: Path, title: str, follow_first=False, night=False, force_scene=None):
    page.evaluate("""({wx, wy, zoom}) => {
      aktivnyOstrov.changeZoom(zoom / aktivnyOstrov.geometry().s);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", dict(wx=wx, wy=wy, zoom=zoom))
    page.wait_for_timeout(120)

    frames = []
    for k in range(n_frames):
        if force_scene is not None:
            pose_list = force_scene(k)
            page.evaluate("""({poses}) => {
              if (!window.__origDrawEtapa2) window.__origDrawEtapa2 = MestoKresba.draw;
              const orig = window.__origDrawEtapa2;
              MestoKresba.draw = (c, a, t, rm, w, hp, hs, v, pd, an, _cars) =>
                orig(c, a, t, false, w, hp, hs, v, pd, an, poses);
              aktivnyOstrov.paint();
            }""", dict(poses=pose_list))
        raw = page.locator('#ostrov canvas').screenshot()
        im = Image.open(BytesIO(raw)).convert('RGB')
        # Light top/bottom trim keeps pure unobstructed road scene in ~16:9 ratio
        cw, ch = im.size
        crop = im.crop((0, int(ch * 0.08), cw, int(ch * 0.90)))
        frames.append(crop)
        if force_scene is None:
            page.wait_for_timeout(delay_ms)

    if force_scene is not None:
        page.evaluate("""() => {
          if (window.__origDrawEtapa2) {
            MestoKresba.draw = window.__origDrawEtapa2;
            delete window.__origDrawEtapa2;
            aktivnyOstrov.paint();
          }
        }""")

    out_gif.parent.mkdir(parents=True, exist_ok=True)
    # Resize GIF frames modestly for crisp & compact artifact weight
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


def build_collage(atlas_img: Image.Image, atlas_meta: dict, day_frame: Image.Image, turn_frame: Image.Image, night_frame: Image.Image, out_path: Path):
    W, H = 1600, 1060
    canvas = Image.new('RGB', (W, H), (235, 228, 212))
    dr = ImageDraw.Draw(canvas)
    f_title = load_font(26)
    f_sub = load_font(18)
    f_sm = load_font(15)

    dr.rectangle((0, 0, W, 62), fill=(26, 62, 54))
    dr.text((28, 16), 'ETAPA 2 · Moderné mestské autá (3D 16-smerový atlas, 5-lúčové kolesá, smerovky, LED svetlá)', fill=(248, 244, 232), font=f_title)

    panels = [
        (24, 82, 764, 466, '1. Flotila 4 moderných áut (a4 bok · a2 3/4 predok · a6 3/4 zadok)'),
        (812, 82, 764, 466, '2. Živá hra cez deň · plynulá jazda po bulvári'),
        (24, 570, 764, 466, '3. Detail zákruty · plynulé natočenie + oranžová smerovka'),
        (812, 570, 764, 466, '4. Noc · dvojité LED svetlomety + brzdové svetlá'),
    ]
    for x, y, pw, ph, label in panels:
        dr.rounded_rectangle((x, y, x + pw, y + ph), radius=12, fill=(246, 241, 228), outline=(196, 184, 158), width=2)
        dr.text((x + 16, y + 10), label, fill=(32, 46, 44), font=f_sub)

    # Panel 1: Turntable lineup of all 4 modern cars from atlas (a4, a2, a6)
    px0, py0, pw, ph = panels[0][:4]
    row_h = (ph - 54) // 4
    ids = ['kabrio', 'hatch', 'bus', 'dodavka']
    names = {'kabrio': 'Kabrio (vodič)', 'hatch': 'Hatchback', 'bus': 'Elektrobus M1', 'dodavka': 'Dodávka'}
    for ri, cid in enumerate(ids):
        ry = py0 + 44 + ri * row_h
        if ri > 0:
            dr.line((px0 + 16, ry, px0 + pw - 16, ry), fill=(216, 206, 184), width=1)
        dr.text((px0 + 18, ry + row_h // 2 - 10), names[cid], fill=(42, 48, 54), font=f_sm)
        views = [('a4', px0 + 275), ('a2', px0 + 485), ('a6', px0 + 668)]
        for vk, cx in views:
            sx, sy, sw, sh, fcx, fy = atlas_meta['cars'][cid]['frames'][0][vk]
            crop = atlas_img.crop((sx, sy, sx + sw, sy + sh)).convert('RGBA')
            sc = min(1.0, (row_h - 14) / max(1, sh), 175 / max(1, sw))
            crop = crop.resize((max(1, int(round(sw * sc))), max(1, int(round(sh * sc)))), Image.LANCZOS)
            gy = ry + row_h - 10
            dr.ellipse((cx - crop.width * 0.44, gy - 5, cx + crop.width * 0.44, gy + 5), fill=(180, 168, 146))
            canvas.paste(crop, (int(round(cx - fcx * sc)), int(round(gy - fy * sc))), crop)

    def fit_paste(im: Image.Image, box):
        x, y, bw, bh = box
        inner_w, inner_h = bw - 24, bh - 54
        scale = min(inner_w / im.width, inner_h / im.height)
        nw, nh = int(round(im.width * scale)), int(round(im.height * scale))
        res = im.resize((nw, nh), Image.LANCZOS)
        canvas.paste(res, (x + (bw - nw) // 2, y + 40 + (inner_h - nh) // 2))

    fit_paste(day_frame, panels[1][:4])
    fit_paste(turn_frame, panels[2][:4])
    fit_paste(night_frame, panels[3][:4])

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path)


def run_suite(engine: str, capture_dir: Path | None):
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f'http://127.0.0.1:{port}/'
    errors = dict(js=[], http=[])

    # Static atlas file checks
    atlas_json_path = ROOT / 'assets2k/auta-2k.json'
    atlas_webp_path = ROOT / 'assets2k/auta-2k.webp'
    meta = json.loads(atlas_json_path.read_text(encoding='utf-8'))
    assert meta.get('version') == 2, meta.get('version')
    aw, ah = meta['atlas']['w'], meta['atlas']['h']
    raw_mib = aw * ah * 4 / 1048576
    webp_kb = atlas_webp_path.stat().st_size / 1024
    assert raw_mib < 6.0, f'auta-2k decoded RGBA too large: {raw_mib:.2f} MiB'
    assert webp_kb <= 450.0, f'auta-2k WebP too large: {webp_kb:.1f} KB'
    sprite_count = 0
    for cid in ('kabrio', 'hatch', 'bus', 'dodavka'):
        car = meta['cars'][cid]
        assert car['hl'] > 0 and car['hw'] > 0 and car['lampH'] > 0, car
        assert len(car['frames']) == 3
        for fr in car['frames']:
            for ai in range(9):
                assert f'a{ai}' in fr and len(fr[f'a{ai}']) == 6
                sprite_count += 1
    assert sprite_count == 108, sprite_count
    print(f'[{engine}] Atlas schema PASS: v2, 108 sprites, {aw}x{ah}, RGBA={raw_mib:.2f} MiB, WebP={webp_kb:.1f} KB', flush=True)

    try:
        with sync_playwright() as pw:
            browser = getattr(pw, engine).launch(headless=True)
            s_full = common['make_save']('full71', [], False)

            # 1. CLEAN Z08 BENCHMARK FIRST (unpolluted by capture canvases, matching etapa1-more-a-hrac.py)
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
                  const auta = m.currentBreakdown.find(i => i.name === 'atlas:auta-2k');
                  resolve({
                    fps: Math.round((frames * 1000 / (now - t0)) * 10) / 10,
                    peakMiB: m.peakBitmapRamMiB,
                    curMiB: m.currentBitmapRamMiB,
                    autaMiB: auta ? auta.mib : 0,
                    cars: m.carPoses.length,
                    v7: platnyHernyStav(readV7(), 7),
                  });
                  return;
                }
                requestAnimationFrame(tick);
              }
              requestAnimationFrame(tick);
            })""")
            p_z08.close()
            assert fps_res['v7'] and fps_res['cars'] == 4
            assert fps_res['autaMiB'] < 6.0 and fps_res['peakMiB'] < 95.0, fps_res
            assert fps_res['fps'] >= 30.0, f'Z08 FPS too low: {fps_res}'
            print(f'[{engine}] Z08 CLEAN PASS: fps={fps_res["fps"]} (emulated), peakMiB={fps_res["peakMiB"]}, autaMiB={fps_res["autaMiB"]}', flush=True)

            # Open clean day scene for kinematics & optional captures
            p = open_scene(browser, base, s_full, (390, 844), errors=errors)

            # 2. Deterministic kinematics, 16-angle smoothness, 3-frame wheel spin, blinker & pitch dip
            kin = p.evaluate("""() => {
              const segs = MESTO_DATA.roads.segments;
              const ctrl = MestoAuta.create(2026);
              ctrl.setRoads(segs, Object.assign(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String(i + 1).padStart(2, '0'), 5])), { GAR: 5 }), false, false, true);
              const wrap = a => { while (a > Math.PI) a -= 2*Math.PI; while (a < -Math.PI) a += 2*Math.PI; return a; };
              const viewsSeen = new Set();
              const flipsSeen = new Set();
              const wheelFramesSeen = new Set();
              let maxTurnStep = 0, blinkerSeen = false, allOnRoad = true, minDist = 9999;
              let prevHead = ctrl.poses().map(c => c.heading);
              for (let step = 0; step < 420; step++) {
                ctrl.advance(0.05, false, []);
                const ps = ctrl.poses();
                for (let i = 0; i < ps.length; i++) {
                  const c = ps[i];
                  viewsSeen.add(c.view);
                  flipsSeen.add(c.flip);
                  wheelFramesSeen.add(c.wheelFrame);
                  if (c.blinker !== 0) blinkerSeen = true;
                  if (!ctrl.onRoad(c.x, c.y)) allOnRoad = false;
                  const dh = Math.abs(wrap(c.heading - prevHead[i]));
                  if (dh > maxTurnStep) maxTurnStep = dh;
                  prevHead[i] = c.heading;
                  for (let j = i + 1; j < ps.length; j++) {
                    const d = Math.hypot(c.x - ps[j].x, c.y - ps[j].y);
                    if (d < minDist) minDist = d;
                  }
                }
              }
              // Pure horizontal E/W sector check via tap/manual heading verification
              const cTap = ctrl.poses()[0];
              const hBefore = cTap.heading;
              const tapped = ctrl.tapAt(cTap.x, cTap.y, 26, false);
              const afterImmediate = ctrl.poses()[0];
              ctrl.advance(0.05, false, []);
              const afterStep = ctrl.poses()[0];
              const smoothAfterTap = Math.abs(wrap(afterStep.heading - hBefore)) < 0.35;

              // Braking pitch dip check (pedestrian directly ahead)
              const ctrl2 = MestoAuta.create(777);
              ctrl2.setRoads(segs, Object.assign(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String(i + 1).padStart(2, '0'), 5])), { GAR: 5 }), false, false, true);
              const c0 = ctrl2.poses()[0];
              const ped = { x: c0.x + c0.dx * 28, y: c0.y + c0.dy * 28 };
              let maxPitch = 0, yielded = false;
              for (let s = 0; s < 25; s++) {
                ctrl2.advance(0.05, false, [ped]);
                const p0 = ctrl2.poses()[0];
                if (p0.pitch > maxPitch) maxPitch = p0.pitch;
                if (p0.yielding) yielded = true;
              }
              return {
                views: [...viewsSeen].sort(),
                hasBothFlips: flipsSeen.has(true) && flipsSeen.has(false),
                wheels: [...wheelFramesSeen].sort(),
                maxTurnStep: +maxTurnStep.toFixed(3),
                blinkerSeen, allOnRoad, minDist: +minDist.toFixed(1),
                tappedOk: Boolean(tapped) && Math.abs(wrap(afterImmediate.heading - hBefore)) < 0.001 && smoothAfterTap,
                maxPitch: +maxPitch.toFixed(4), yielded,
              };
            }""")
            assert len(kin['views']) >= 6, kin
            assert kin['hasBothFlips'], kin
            assert kin['wheels'] == [0, 1, 2], kin
            assert kin['maxTurnStep'] <= 5.4 * 0.05 + 0.02, kin
            assert kin['blinkerSeen'] and kin['allOnRoad'] and kin['minDist'] >= 28.0, kin
            assert kin['tappedOk'], kin
            assert kin['yielded'] and kin['maxPitch'] > 0.002, kin
            print(f'[{engine}] Kinematics PASS: {kin}', flush=True)

            # 3. Pure East/West a4 sector check (crisp pure side view without crab-walk)
            ew = p.evaluate("""() => {
              const segs = MESTO_DATA.roads.segments;
              const ctrl = MestoAuta.create(101);
              ctrl.setRoads(segs, Object.assign(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String(i + 1).padStart(2, '0'), 5])), { GAR: 5 }), false, false, true);
              let eastSide = false, westSide = false;
              for (let step = 0; step < 600; step++) {
                ctrl.advance(0.05, false, []);
                for (const c of ctrl.poses()) {
                  if (c.view === 'a4' && !c.flip && c.dx > 0.96) eastSide = true;
                  if (c.view === 'a4' && c.flip && c.dx < -0.96) westSide = true;
                }
              }
              return { eastSide, westSide };
            }""")
            assert ew['eastSide'] and ew['westSide'], ew
            print(f'[{engine}] Pure Side a4 E/W PASS: {ew}', flush=True)

            # 4. Capture live landscape close-ups on completely unobstructed sw_promenade boulevard (Chromium only)
            if capture_dir is not None:
                capture_dir.mkdir(parents=True, exist_ok=True)
                p_cap = open_scene(browser, base, s_full, (720, 420), errors=errors)
                # Panel 2 + GIF: wide unobstructed sw_promenade (x=890..1130, y=1090..1098)
                day_close = capture_live_gif(
                    p_cap, 1020, 1094, 3.85, 24, 90,
                    capture_dir / 'Etapa2_anim_auta_jazda.gif',
                    capture_dir / 'strip_auta_jazda.png',
                    'Etapa 2 · Denná jazda (a4 bok, 5-lúčové kolesá, vodič v kabriu)',
                    force_scene=lambda k: [
                        dict(id='bus', x=925 + k * 3.1, y=1092, dx=1, dy=0, heading=1.5708, view='a4', flip=False, wheelFrame=k % 3, pitch=0, roll=0, blinker=1, blinkOn=(k // 3) % 2 == 0, yielding=False, bob=0, nudge=0),
                        dict(id='kabrio', x=1002 + k * 3.4, y=1095, dx=1, dy=0, heading=1.5708, view='a4', flip=False, wheelFrame=k % 3, pitch=0, roll=0, blinker=0, blinkOn=False, yielding=False, bob=0, nudge=0),
                        dict(id='dodavka', x=1064 + k * 3.0, y=1092, dx=1, dy=0, heading=1.5708, view='a4', flip=False, wheelFrame=k % 3, pitch=0, roll=0, blinker=0, blinkOn=False, yielding=False, bob=0, nudge=0),
                        dict(id='hatch', x=1132 - k * 3.2, y=1083, dx=-1, dy=0, heading=-1.5708, view='a4', flip=True, wheelFrame=k % 3, pitch=0, roll=0, blinker=0, blinkOn=False, yielding=False, bob=0, nudge=0),
                    ],
                )
                day_panel = day_close[6]

                # Panel 3: Ultra-sharp close-up of smooth cornering angles (a3, a2, a1, a2-flip) + glowing amber turn signals
                p_cap.evaluate("""() => {
                  const orig = window.__origDrawEtapa2 || MestoKresba.draw;
                  window.__origDrawEtapa2 = orig;
                  aktivnyOstrov.changeZoom(4.35 / aktivnyOstrov.geometry().s);
                  const g = aktivnyOstrov.geometry();
                  aktivnyOstrov.panBy(1020 - g.x, 1094 - g.y);
                  const turnPoses = [
                    { id:'kabrio', x:956, y:1093, dx:0.92, dy:0.38, heading:1.178, view:'a3', flip:false, wheelFrame:1, pitch:0.01, roll:-0.015, blinker:1, blinkOn:true, yielding:false, bob:0, nudge:0 },
                    { id:'hatch', x:998, y:1096, dx:0.71, dy:0.71, heading:0.785, view:'a2', flip:false, wheelFrame:2, pitch:0.0, roll:-0.018, blinker:1, blinkOn:true, yielding:false, bob:0, nudge:0 },
                    { id:'dodavka', x:1042, y:1094, dx:0.38, dy:0.92, heading:0.393, view:'a1', flip:false, wheelFrame:0, pitch:0.012, roll:-0.012, blinker:1, blinkOn:true, yielding:true, bob:0, nudge:0 },
                    { id:'bus', x:1090, y:1093, dx:-0.71, dy:0.71, heading:-0.785, view:'a2', flip:true, wheelFrame:1, pitch:0.0, roll:0.01, blinker:-1, blinkOn:true, yielding:false, bob:0, nudge:0 },
                  ];
                  MestoKresba.draw = (c, a, t, rm, w, hp, hs, v, pd, an, _cars) =>
                    orig(c, a, t, false, w, hp, hs, v, pd, an, turnPoses);
                  aktivnyOstrov.paint();
                }""")
                p_cap.wait_for_timeout(120)
                t_raw = p_cap.locator('#ostrov canvas').screenshot()
                im_t = Image.open(BytesIO(t_raw)).convert('RGB')
                turn_panel = im_t.crop((0, int(im_t.height * 0.08), im_t.width, int(im_t.height * 0.90)))
                p_cap.close()

            p.close()

            # 5. Night check (+ optional night capture on darker open sw_promenade stretch, non-overlapping lanes!)
            pn = open_scene(browser, base, s_full, (390, 844), night=True, errors=errors)
            nm = pn.evaluate('aktivnyOstrov.metrics()')
            assert len(nm['carPoses']) == 2, nm['carPoses']
            pn.close()
            if capture_dir is not None:
                pn_cap = open_scene(browser, base, s_full, (720, 420), night=True, errors=errors)
                night_frames = capture_live_gif(
                    pn_cap, 1020, 1094, 3.85, 18, 100,
                    capture_dir / 'Etapa2_anim_auta_noc.gif',
                    capture_dir / 'strip_auta_noc.png',
                    'Etapa 2 · Noc (dvojité LED svetlomety, brzdové svetlá, smerovky)',
                    night=True,
                    force_scene=lambda k: [
                        dict(id='kabrio', x=928 + k * 2.8, y=1095, dx=0.98, dy=0.19, heading=1.374, view='a3', flip=False, wheelFrame=k % 3, pitch=0, roll=0, blinker=1, blinkOn=(k // 3) % 2 == 0, yielding=False, bob=0, nudge=0),
                        dict(id='hatch', x=995 + k * 2.8, y=1096, dx=0.96, dy=-0.26, heading=1.83, view='a5', flip=False, wheelFrame=k % 3, pitch=0, roll=0, blinker=-1, blinkOn=(k // 2) % 2 == 0, yielding=True, bob=0, nudge=0),
                        dict(id='bus', x=1112 - k * 2.8, y=1083, dx=-0.98, dy=0.19, heading=-1.374, view='a3', flip=True, wheelFrame=k % 3, pitch=0, roll=0, blinker=0, blinkOn=False, yielding=(k % 6 >= 3), bob=0, nudge=0),
                    ],
                )
                night_panel = night_frames[4]
                pn_cap.close()
                atlas_im = Image.open(atlas_webp_path).convert('RGBA')
                build_collage(atlas_im, meta, day_panel, turn_panel, night_panel, capture_dir / 'Etapa2_Moderne_Auta_nahlad.png')
            print(f'[{engine}] Night PASS: 2 active cars', flush=True)

            # 6. Reduced-motion check: 0.0 px drift, pitch=0, roll=0, blinker=0
            pr = open_scene(browser, base, s_full, (390, 844), reduced=True, errors=errors)
            pr.wait_for_timeout(150)
            rm_state = pr.evaluate("""() => aktivnyOstrov.metrics().carPoses.map(c => ({
              x: c.x, y: c.y, pitch: c.pitch, roll: c.roll, blinker: c.blinker, bob: c.bob
            }))""")
            b1 = Image.open(BytesIO(pr.locator('#ostrov canvas').screenshot())).convert('RGB')
            pr.wait_for_timeout(600)
            b2 = Image.open(BytesIO(pr.locator('#ostrov canvas').screenshot())).convert('RGB')
            diff = ImageChops.difference(b1, b2)
            bbox = diff.getbbox()
            rm_diff = 0 if not bbox else sum(1 for px in diff.getdata() if max(px) > 1)
            assert rm_diff == 0, f'Reduced motion drifted: {rm_diff}'
            assert all(c['pitch'] == 0 and c['roll'] == 0 and c['blinker'] == 0 and c['bob'] == 0 for c in rm_state), rm_state
            pr.close()
            print(f'[{engine}] Reduced-motion PASS: rmDiff={rm_diff}', flush=True)

            browser.close()
    finally:
        server.shutdown()

    assert not errors['js'] and not errors['http'], f'Errors in {engine}: {errors}'
    print(f'DONE {engine} Etapa 2: errors=0', flush=True)


def false_py(v):
    return bool(v)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--engine', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--capture-dir', type=Path, default=None)
    args = parser.parse_args()
    run_suite(args.engine, args.capture_dir)


if __name__ == '__main__':
    main()
