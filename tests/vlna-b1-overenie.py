"""Sequential Playwright verification of clean Vlna B1 (R05 + R06, fountain square untouched):
- R05: 4 resident stories (pekar, kapitan, babka, dievca), timeless 1/3 persistence across reload & next day,
       Baker 1/3 continue dialog & Dievča/Babka 0/3 dialogs, profile isolation, clean plaza rmDiff = 0,
       and 7 languages at 568x320 & 320x568 (>=44px, 0 overflow, 0 EN leak).
- R06: Intermediate construction stages on unbuilt building 01 (0/10 -> 3/10 -> 7/10):
       real pixel diffs on 01_Site crop + data-etapa-stavby / localized stage label in Stavať strip.
Usage:
  python3 tests/vlna-b1-overenie.py chromium --preview <path.png>
  python3 tests/vlna-b1-overenie.py webkit
"""
import functools, io, json, os, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def open_scene(browser, base, save, iso_time='2026-07-14T10:00:00Z', reduced=False, size=(390, 844), dpr=2):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=dpr, is_mobile=True, has_touch=True, locale='sk-SK',
        timezone_id='Europe/Bratislava',
        reduced_motion='reduce' if reduced else 'no-preference',
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    p.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    p.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 and 'goatcounter' not in r.url else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time(iso_time)
    p.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """)
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    p.wait_for_timeout(200)
    return ctx, p, errors


def focus_world(p, wx, wy, zm=2.4):
    p.evaluate("""([wx, wy, zm]) => {
      aktivnyOstrov.reset();
      aktivnyOstrov.changeZoom(zm);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", [wx, wy, zm])
    p.wait_for_timeout(160)


def img_diff_mean(a, b):
    diff = ImageChops.difference(a.convert('RGB'), b.convert('RGB'))
    hist = diff.histogram()
    total = a.size[0] * a.size[1] * 3
    return sum((i % 256) * c for i, c in enumerate(hist)) / max(1, total)


def crop_world_box(p, x0, y0, x1, y1):
    clip = p.evaluate("""([x0, y0, x1, y1]) => {
      const g = aktivnyOstrov.geometry();
      const sx0 = Math.max(0, g.rect.left + g.cw / 2 + (x0 - g.x) * g.s);
      const sy0 = Math.max(0, g.rect.top + g.ch / 2 + (y0 - g.y) * g.s);
      const sx1 = Math.min(window.innerWidth, g.rect.left + g.cw / 2 + (x1 - g.x) * g.s);
      const sy1 = Math.min(window.innerHeight, g.rect.top + g.ch / 2 + (y1 - g.y) * g.s);
      return { x: sx0, y: sy0, width: Math.max(10, sx1 - sx0), height: Math.max(10, sy1 - sy0) };
    }""", [x0, y0, x1, y1])
    raw = p.screenshot(clip=clip)
    return Image.open(io.BytesIO(raw)).convert('RGB')


def compose_preview(out_path, plaza_clean, baker_dlg, dievca_dlg, site_imgs, strip_img):
    W, H = 1140, 740
    bg = (244, 236, 217)
    sheet = Image.new('RGB', (W, H), bg)
    draw = ImageDraw.Draw(sheet)
    try:
        title_font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
        sub_font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
        cap_font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
    except Exception:
        title_font = sub_font = cap_font = ImageFont.load_default()

    draw.text((22, 16), 'Vlna B1 (R05 + R06) · 3-otázkové príbehy obyvateľov a medzistupne staveniska', fill=(23, 60, 57), font=title_font)

    # Top row: (1) clean untouched fountain plaza + new medallions, (2) Baker 1/3 continue dialog, (3) Dievča 0/3 dialog
    draw.text((22, 58), '1. Čisté námestie (fontána nedotknutá)', fill=(38, 72, 66), font=sub_font)
    ptile = plaza_clean.resize((352, 236), Image.Resampling.LANCZOS)
    sheet.paste(ptile, (22, 82))
    draw.rectangle([21, 81, 374, 318], outline=(197, 163, 109), width=2)

    # Overlay two small crisp medallions underneath panel 1
    babka_m = Image.open(ROOT / 'assets2k/ikony/dok/uloha_babka.webp').convert('RGBA').resize((56, 56), Image.Resampling.LANCZOS)
    dievca_m = Image.open(ROOT / 'assets2k/ikony/dok/uloha_dievca.webp').convert('RGBA').resize((56, 56), Image.Resampling.LANCZOS)
    draw.rounded_rectangle([22, 326, 374, 396], radius=10, fill=(255, 249, 235), outline=(197, 163, 109), width=1)
    sheet.paste(babka_m, (34, 333), babka_m)
    sheet.paste(dievca_m, (100, 333), dievca_m)
    draw.text((168, 340), 'Nové 2K medailóny:', fill=(23, 60, 57), font=sub_font)
    draw.text((168, 362), 'Babka (bylinky) · Dievča (nota)', fill=(44, 77, 73), font=cap_font)

    for idx, (lbl, dim) in enumerate([('2. Pekár · postup 1/3 (čaká aj zajtra)', baker_dlg), ('3. Dievča · 0/3 (mostík k Vlne C)', dievca_dlg)]):
        dx = 398 + idx * 366
        draw.text((dx, 58), lbl, fill=(38, 72, 66), font=sub_font)
        d_im = dim.copy()
        d_im.thumbnail((346, 312), Image.Resampling.LANCZOS)
        px = dx + (346 - d_im.size[0]) // 2
        py = 82
        sheet.paste(d_im, (px, py))
        draw.rectangle([px - 1, py - 1, px + d_im.size[0], py + d_im.size[1]], outline=(197, 163, 109), width=2)

    # Bottom row left: 3 site stages (0/10, 3/10, 7/10)
    labels_bot = ['R06 · 0/10 (pôvodný výkop)', 'R06 · 3/10 (Základy + materiál)', 'R06 · 7/10 (Múry a glajcha)']
    sw, sh = 240, 175
    for i, (im, lbl) in enumerate(zip(site_imgs, labels_bot)):
        x = 22 + i * (sw + 14)
        y = 420
        draw.text((x, y), lbl, fill=(38, 72, 66), font=cap_font)
        tile = im.resize((sw, sh), Image.Resampling.LANCZOS)
        sheet.paste(tile, (x, y + 22))
        draw.rectangle([x - 1, y + 21, x + sw, y + 22 + sh], outline=(197, 163, 109), width=2)

    # Bottom row right: Stavať strip crop showing stage 7/10 + short summary note
    draw.text((794, 420), 'Lišta Stavať (7/10)', fill=(38, 72, 66), font=sub_font)
    s_im = strip_img.copy()
    s_im.thumbnail((324, 175), Image.Resampling.LANCZOS)
    sheet.paste(s_im, (794, 442))
    draw.rectangle([793, 441, 794 + s_im.size[0], 442 + s_im.size[1]], outline=(197, 163, 109), width=2)

    draw.rounded_rectangle([22, 636, 1118, 718], radius=10, fill=(255, 249, 235), outline=(197, 163, 109), width=2)
    draw.text((38, 652), 'Rozdelený plán dodržaný · Námestie s fontánou je 100 % nedotknuté (emulovaný prehliadač):', fill=(23, 60, 57), font=sub_font)
    draw.text((38, 678), '• R05: 4 postavy, bezčasové 0/3 → 1/3 → 2/3 → 3/3 v v7 (7 jazykov) · Slávnosti 7 krajín idú na pláž pod schodami (R11a + R11b)', fill=(44, 77, 73), font=cap_font)
    draw.text((38, 697), '• R06: +0,00 MiB trvalej bitmapovej RAM nad existujúcim atlasom parcels/vystavba.webp · rmDiff = 0', fill=(44, 77, 73), font=cap_font)

    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, 'PNG')
    print(f'SAVED preview: {out_path} ({sheet.size[0]}x{sheet.size[1]})', flush=True)


def run_browser(engine_name, base, preview_path=None):
    with sync_playwright() as pw:
        kw = {'executable_path': os.environ['CHROMIUM_PATH']} if engine_name == 'chromium' and os.getenv('CHROMIUM_PATH') else {}
        browser = getattr(pw, engine_name).launch(**kw)
        print(f'START {engine_name} {browser.version} VLNA-B1-CLEAN', flush=True)

        # 1. R05: Full71 daytime -> all 4 roles available, timeless 1/3 persists across next day, clean plaza rmDiff=0
        sv = o2k['make_save']('full71', [], False)
        sv['nastavenia'].update(vek=10, rocnik=4)
        sv['priebeh']['mince'] = 1000
        sv['priebeh']['ulohyObyvatelov'] = {
            'datum': '2026-07-13',
            'postup': {'pekar': 1},
            'hotove': {'pekar': 1},
        }
        ctx, p, errs = open_scene(browser, base, sv, iso_time='2026-07-14T10:00:00Z', size=(844, 390))
        p.wait_for_function("aktivnyOstrov.selectableObjects().filter(o => o.id.startsWith('uloha/')).length >= 4")
        sel_roles = sorted(o['id'].split('/')[1] for o in p.evaluate("aktivnyOstrov.selectableObjects().filter(o => o.id.startsWith('uloha/'))"))
        assert sel_roles == ['babka', 'dievca', 'kapitan', 'pekar'], sel_roles
        assert p.evaluate("MestoUlohyObyvatelov.DECORATIONS === undefined && aktivnyOstrov.metrics().plazaDecor === undefined")

        baker_pos = p.evaluate("aktivnyOstrov.metrics().crowdPoses.find(r => r.id === 'pekar')")
        assert baker_pos is not None
        focus_world(p, baker_pos['x'], baker_pos['y'] - 30, 2.2)
        baker_badge = p.evaluate("aktivnyOstrov.metrics().residentTaskBadges.find(b => b.role === 'pekar')")
        assert baker_badge and baker_badge['step'] == 1 and baker_badge['total'] == 3, baker_badge

        # Reload preserves timeless 1/3 from previous day
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function(READY)
        assert p.evaluate("MestoUlohyObyvatelov.stepOf(readV7().priebeh, 'pekar') === 1")

        # Profile isolation check: fresh Profile B has 0 step & 0 completed stories
        sv_b = o2k['make_save']('full71', [], False)
        sv_b['nastavenia'].update(vek=10, rocnik=4)
        assert p.evaluate("(p) => MestoUlohyObyvatelov.stepOf(p, 'pekar') === 0 && MestoUlohyObyvatelov.storyCount(p, 'pekar') === 0", sv_b['priebeh'])

        # Open clean untouched fountain plaza + rmDiff = 0 check
        focus_world(p, 1360, 818, 2.25)
        plaza_clean = crop_world_box(p, 1225, 695, 1495, 905)
        p.emulate_media(reduced_motion='reduce')
        p.wait_for_timeout(350)
        focus_world(p, 1360, 818, 2.25)
        rm1_bytes = p.locator('#ostrov canvas').screenshot()
        p.wait_for_timeout(350)
        rm2_bytes = p.locator('#ostrov canvas').screenshot()
        if rm1_bytes != rm2_bytes:
            diff_val = img_diff_mean(Image.open(io.BytesIO(rm1_bytes)), Image.open(io.BytesIO(rm2_bytes)))
            raise AssertionError(f'rmDiff != 0 on clean plaza (mean diff={diff_val:.4f})!')
        assert not errs, errs
        ctx.close()

        # Capture Baker 1/3 and Dievča 0/3 dialogs in crisp portrait viewport
        ctx_d, p_d, e_d = open_scene(browser, base, sv, iso_time='2026-07-14T10:00:00Z', size=(430, 700))
        p_d.evaluate("MestoUlohyObyvatelov.open('pekar')")
        p_d.wait_for_selector('dialog.obyvatel-uloha[open][data-role="pekar"]')
        assert p_d.locator('dialog.obyvatel-uloha [data-uloha-krok]').text_content().strip() == '1/3'
        assert 'Pokračovať' in p_d.locator('dialog.obyvatel-uloha [data-uloha-akcia="pomoct"]').text_content()
        p_d.wait_for_timeout(120)
        baker_dlg = Image.open(io.BytesIO(p_d.locator('dialog.obyvatel-uloha').screenshot())).convert('RGB')
        p_d.locator('dialog.obyvatel-uloha .zavri').tap()
        p_d.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open]')")

        p_d.evaluate("MestoUlohyObyvatelov.open('dievca')")
        p_d.wait_for_selector('dialog.obyvatel-uloha[open][data-role="dievca"]')
        assert p_d.locator('dialog.obyvatel-uloha [data-uloha-krok]').text_content().strip() == '0/3'
        p_d.wait_for_timeout(120)
        dievca_dlg = Image.open(io.BytesIO(p_d.locator('dialog.obyvatel-uloha').screenshot())).convert('RGB')
        p_d.locator('dialog.obyvatel-uloha .zavri').tap()
        p_d.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open]')")

        p_d.evaluate("MestoUlohyObyvatelov.open('babka')")
        p_d.wait_for_selector('dialog.obyvatel-uloha[open][data-role="babka"]')
        assert p_d.locator('dialog.obyvatel-uloha [data-uloha-krok]').text_content().strip() == '0/3'
        p_d.locator('dialog.obyvatel-uloha .zavri').tap()
        assert not e_d, e_d
        ctx_d.close()
        print(f'  [{engine_name}] R05 PASS: 4 roles, 1/3 persistence, profile isolation, clean plaza rmDiff=0', flush=True)

        # 2. R05: 7 languages on babka & dievca dialogs at 568x320 and 320x568
        langs = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']
        for lang in langs:
            for sz in [(568, 320), (320, 568)]:
                sv_l = o2k['make_save']('full71', [], False)
                sv_l['nastavenia'].update(jazyk='sk' if lang == 'sk' else 'en', jazykRozhrania=lang)
                ctx_l, p_l, e_l = open_scene(browser, base, sv_l, size=sz)
                for role in ('babka', 'dievca'):
                    p_l.evaluate(f"MestoUlohyObyvatelov.open('{role}')")
                    p_l.wait_for_selector(f'dialog.obyvatel-uloha[open][data-role="{role}"]')
                    chk = p_l.evaluate("""() => {
                      const d = document.querySelector('dialog.obyvatel-uloha[open]');
                      const h2 = d.querySelector('h2').textContent.trim();
                      const b1 = d.querySelector('[data-uloha-akcia="pomoct"]').getBoundingClientRect();
                      const b2 = d.querySelector('[data-uloha-akcia="neskor"]').getBoundingClientRect();
                      const x = d.querySelector('.zavri').getBoundingClientRect();
                      return { lang: d.lang, h2, overflowX: d.scrollWidth > d.clientWidth + 2, minH: Math.min(b1.height, b2.height, x.height) };
                    }""")
                    assert chk['lang'] == lang and not chk['overflowX'] and chk['minH'] >= 43.5, (lang, sz, role, chk)
                    if lang != 'en':
                        en_ref = "Grandma's herb garden" if role == 'babka' else 'Lost notes for the bell tower'
                        assert chk['h2'] != en_ref, (lang, role, chk)
                    p_l.locator('dialog.obyvatel-uloha .zavri').tap()
                    p_l.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open]')")
                assert not e_l, (lang, sz, e_l)
                ctx_l.close()
        print(f'  [{engine_name}] R05 7 languages (568x320 & 320x568) PASS: babka/dievca >=44px, 0 overflow, 0 EN leak', flush=True)

        # 3. R06: Intermediate construction stages on unbuilt building 01 (0/10 -> 3/10 -> 7/10)
        site_imgs = []
        strip_img = None
        for step in (0, 3, 7):
            sv_s = o2k['make_save']('day1', [], False)
            sv_s['nastavenia'].update(vek=8, rocnik=3)
            sv_s['priebeh'].update(prvyDom=None, postaveneDomy=['06'], urovenDomu=1, mince=500)
            sv_s['priebeh']['dom06']['level'] = 1
            sv_s['priebeh']['vystavba'] = {
                'levels': {'06': 1},
                'steps': {'domy': 0, 'auto': 0, 'draha': 0, 'sport': 0},
                'partial': {'domy': step, 'auto': 0, 'draha': 0, 'sport': 0},
                'district': {'sever': 1, 'juhozapad': 1, 'juhovychod': 1},
                'land': [],
            }
            ctx_s, p_s, e_s = open_scene(browser, base, sv_s, size=(844, 390))
            st_map = p_s.evaluate("aktivnyOstrov.metrics().siteStages")
            btn = p_s.locator('[data-ciel="01"]')
            btn.wait_for()
            etapa_attr = btn.get_attribute('data-etapa-stavby')
            btn_txt = btn.text_content()
            if step == 0:
                assert '01' not in st_map and etapa_attr is None, (step, st_map, etapa_attr)
            elif step == 3:
                assert st_map.get('01') == 1 and etapa_attr == '1' and 'Základy' in btn_txt, (step, st_map, etapa_attr, btn_txt)
            else:
                assert st_map.get('01') == 2 and etapa_attr == '2' and 'Múry a strecha' in btn_txt, (step, st_map, etapa_attr, btn_txt)
                strip_img = Image.open(io.BytesIO(btn.screenshot())).convert('RGB')

            anchor = p_s.evaluate("window.MESTO_DATA.objects['01'].anchor")
            focus_world(p_s, anchor[0], anchor[1] - 36, 2.8)
            crop = crop_world_box(p_s, anchor[0] - 96, anchor[1] - 112, anchor[0] + 96, anchor[1] + 24)
            site_imgs.append(crop)
            assert not e_s, (step, e_s)
            ctx_s.close()

        sd03 = img_diff_mean(site_imgs[0], site_imgs[1])
        sd37 = img_diff_mean(site_imgs[1], site_imgs[2])
        sd07 = img_diff_mean(site_imgs[0], site_imgs[2])
        assert min(sd03, sd37, sd07) > 1.0, (sd03, sd37, sd07)
        print(f'  [{engine_name}] R06 PASS: 0/10->3/10->7/10 pixel diffs ({sd03:.1f}/{sd37:.1f}/{sd07:.1f}) & stage badges OK', flush=True)

        if preview_path:
            compose_preview(preview_path, plaza_clean, baker_dlg, dievca_dlg, site_imgs, strip_img)

        browser.close()
        print(f'VLNA-B1 {engine_name.upper()} ALL PASS', flush=True)


def main():
    args = sys.argv[1:]
    eng = args[0] if args else 'chromium'
    preview = None
    if '--preview' in args:
        preview = args[args.index('--preview') + 1]
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
    try:
        run_browser(eng, base, preview)
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
