"""Sequential Playwright verification of R11a (Vlna D1a: World Holiday Calendar across 7 countries/languages).
Usage:
  python3 tests/vlna-d1a-overenie.py chromium --preview <path.png>
  python3 tests/vlna-d1a-overenie.py webkit
"""
import functools, io, json, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
JAZYK_MAP = {'sk': 'sk', 'en': 'en', 'de': 'en', 'ru': 'en', 'zh-Hans': 'en', 'ja': 'en', 'hi': 'en'}
LANGS = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""

HOME_READY = """document.body.dataset.pohlad === 'dom' &&
  document.querySelector('#dom-platno')?.width > 300 &&
  document.querySelectorAll('#izba-volba button').length >= 6"""

SK_LEAKS = ['Sviatky sveta', 'Mestská kronika', 'Najbližší sviatok', 'Dnes je sviatok!', 'Sviatky tejto krajiny', 'Otvoriť kalendár sviatkov']
EN_LEAKS = ['World Holidays', 'World holidays', 'Town Chronicle', 'Next holiday', 'Festival today!', 'Holidays in this country', 'Open holiday calendar']


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(lang_code='sk', bookshop=True, veci=None):
    built = ['06', '01'] if bookshop else ['06']
    domy_steps = 1 if bookshop else 0
    return {
        'verzia': 7,
        'revizia': 1,
        'nastavenia': {
            'jazyk': JAZYK_MAP[lang_code],
            'jazykRozhrania': lang_code,
            'zvuk': False,
            'hudba': False,
            'zvolenyJazyk': True,
            'vek': 10,
            'rocnik': 4,
        },
        'odpovedK02': None,
        'cakajuce': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'posledne': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'priebeh': {
            'prvyDom': None,
            'hviezdy': 25,
            'mince': 250,
            'postaveneDomy': built,
            'denneOdmeny': {'datum': '2026-07-05', 'mince': 10, 'kroky': 2},
            'spolocnyBonus': {'pocet': 0, 'migrovane': True},
            'mix': {'order': 0, 'cycle': [], 'last': None, 'repairs': [], 'feedback': None},
            'veci': veci if veci is not None else ['obyvacka-05'],
            'dom06': {'level': 1, 'activated': False, 'pets': [], 'firstPet': False},
            'vystavba': {
                'steps': {'domy': domy_steps, 'auto': 0, 'tovarne': 0, 'draha': 0, 'stadion': 0},
                'partial': {}, 'district': {}, 'levels': {'06': 1}, 'land': [],
                'carUp': 0, 'permitsUsed': 0, 'vouchersUsed': 0, 'grade': 'lower',
                'tasks': {'math': 25, 'factory': 0, 'chemistry': 0, 'repeats': 0, 'fixes': 0, 'streak': 0, 'runs': 0, 'badges': []},
                'subjects': {},
            },
        },
    }


def open_scene(browser, base, save, fixed_time='2026-11-08T10:00:00Z', reduced=False, size=(390, 844), dpr=2):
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
    p.clock.set_fixed_time(fixed_time)
    p.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """)
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    p.wait_for_timeout(180)
    return ctx, p, errors


def font_for(size):
    for fp in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def pixel_diff_sum(img_a, img_b):
    diff_img = ImageChops.difference(img_a, img_b)
    if hasattr(diff_img, 'get_flattened_data'):
        return sum(sum(px) for px in diff_img.get_flattened_data())
    return sum(sum(px) for px in diff_img.getdata())


def save_collage(shots, out_path):
    cw, ch, pad, head = 540, 440, 14, 34
    canvas = Image.new('RGB', (cw * 2 + pad * 3, ch * 2 + pad * 3 + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    f_title = font_for(17)
    f_lbl = font_for(14)
    draw.text((pad, 9), 'R11a (Vlna D1a) · Svetový kalendár sviatkov 7 krajín (emulácia)', fill=(23, 60, 57), font=f_title)
    for idx, (label, png_bytes) in enumerate(shots):
        im = Image.open(io.BytesIO(png_bytes)).convert('RGB')
        im.thumbnail((cw, ch - 26), Image.Resampling.LANCZOS)
        x = pad + (idx % 2) * (cw + pad)
        y = head + pad + (idx // 2) * (ch + pad)
        draw.rectangle([x, y, x + cw, y + ch], fill=(255, 250, 238), outline=(197, 163, 109), width=2)
        draw.text((x + 10, y + 6), label, fill=(23, 60, 57), font=f_lbl)
        ox = x + (cw - im.width) // 2
        oy = y + 26 + (ch - 26 - im.height) // 2
        canvas.paste(im, (ox, oy))
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path)
    print(f'Saved preview: {out_path} ({canvas.width}x{canvas.height})', flush=True)


def run(engine_name, preview_path=None):
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    base = f'http://127.0.0.1:{port}'
    shots = []

    try:
        with sync_playwright() as pw:
            browser = getattr(pw, engine_name).launch()

            # Check 1: Diwali (2026-11-08) in Slovak via Môj pokrok -> Kronika holidays tab
            ctx, p, errs = open_scene(browser, base, make_save('sk', bookshop=True), fixed_time='2026-11-08T10:00:00Z')
            p.locator('#otvor-pokrok').click()
            p.wait_for_selector('[data-pokrok-sviatky="1"]')
            pk_txt = p.locator('[data-pokrok-sviatky="1"]').inner_text()
            assert 'Diwali' in pk_txt, pk_txt
            p.locator('.pokrok-sviatky-btn').click()
            p.wait_for_selector('dialog.kronika-dialog[open][data-tab="holidays"]')
            spot = p.locator('[data-sviatok-dnes="1"]')
            spot.wait_for()
            spot_txt = spot.inner_text()
            assert 'Diwali' in spot_txt and 'Zaujímavosť' in spot_txt and 'Pozdrav' in spot_txt, spot_txt
            assert p.locator('[data-sviatok-dnes="1"] .tts-btn').count() >= 1
            if preview_path:
                shots.append(('1. Dnes je Diwali (SK) · Kronika + opis + TTS', p.locator('dialog.kronika-dialog').screenshot()))
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 1 PASS: Diwali 2026-11-08 in SK via Môj pokrok -> Kronika spotlight + TTS', flush=True)

            # Check 2: Non-holiday (2026-05-02) -> upcoming Kodomo no hi + filters + early access before 01
            ctx, p, errs = open_scene(browser, base, make_save('sk', bookshop=False), fixed_time='2026-05-02T10:00:00Z')
            assert p.evaluate("() => MestoKronika.open()") is False, 'timeline stays locked before 01'
            p.locator('#otvor-pokrok').click()
            p.locator('.pokrok-sviatky-btn').click()
            p.wait_for_selector('dialog.kronika-dialog[open][data-tab="holidays"]')
            assert p.locator('[data-kronika-tab]').count() == 1, 'only holidays tab before Bookshop 01'
            next_card = p.locator('[data-sviatok-najblizsi="1"]')
            next_card.wait_for()
            ntxt = next_card.inner_text()
            assert 'Kodomo no hi' in ntxt and 'O 3 dní' in ntxt, ntxt
            if preview_path:
                shots.append(('2. Najbližší sviatok · Kodomo no hi (o 3 dni)', p.locator('dialog.kronika-dialog').screenshot()))
            p.locator('[data-sviatky-krajina="ja"]').click()
            assert p.locator('[data-sviatok-id]:not([data-sviatok-najblizsi])').count() == 3
            p.locator('[data-sviatky-krajina="de"]').click()
            assert p.locator('[data-sviatok-id]:not([data-sviatok-najblizsi])').count() == 3
            p.locator('[data-sviatky-krajina="all"]').click()
            assert p.locator('[data-sviatok-id]:not([data-sviatok-najblizsi])').count() == 21
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 2 PASS: non-holiday upcoming Kodomo no hi, filters ja/de/all, early access before 01', flush=True)

            # Check 3: Dom 06 Globe (obyvacka-05) -> India -> 3 holidays -> pre-filtered Kronika
            ctx, p, errs = open_scene(browser, base, make_save('sk', bookshop=True, veci=['obyvacka-05']), fixed_time='2026-07-05T10:00:00Z')
            p.locator('.dok [data-akcia="moj-dom"]').click()
            p.wait_for_function(HOME_READY)
            p.evaluate("() => document.querySelectorAll('#izba-volba button')[0].click()")
            p.wait_for_selector('[data-dom-akcia="item:obyvacka-05"]')
            p.locator('[data-dom-akcia="item:obyvacka-05"]').click()
            p.wait_for_selector('[data-globus-krajina="hi"]')
            p.locator('[data-globus-krajina="hi"]').click()
            assert p.locator('.sviatok-globus-riadok').count() == 3
            if preview_path:
                shots.append(('3. Dom 06 · Glóbus (India + 3 sviatky)', p.locator('dialog.dom-interakcia-dialog, dialog[data-dom-dialog]').first.screenshot()))
            p.locator('[data-globus-sviatky="1"]').click()
            p.wait_for_selector('dialog.kronika-dialog[open][data-tab="holidays"]')
            assert p.locator('[data-sviatky-krajina="hi"]').get_attribute('aria-pressed') == 'true'
            assert p.locator('[data-sviatok-id]:not([data-sviatok-dnes])').count() == 3
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 3 PASS: Dom 06 Globe -> India 3 holidays -> pre-filtered Kronika', flush=True)

            # Check 4: Reduced-motion rmDiff=0 and zero v7 save mutation
            ctx, p, errs = open_scene(browser, base, make_save('sk', bookshop=True), fixed_time='2026-11-08T10:00:00Z', reduced=True)
            v7_before = p.evaluate("() => JSON.stringify(window.readV7())")
            p.evaluate("() => aktivnyOstrov.selectObject('01')")
            p.wait_for_selector('dialog.kronika-dialog[open]')
            p.locator('[data-kronika-tab="holidays"]').click()
            p.wait_for_timeout(120)
            a = Image.open(io.BytesIO(p.locator('dialog.kronika-dialog').screenshot())).convert('RGB')
            p.wait_for_timeout(420)
            b = Image.open(io.BytesIO(p.locator('dialog.kronika-dialog').screenshot())).convert('RGB')
            diff = pixel_diff_sum(a, b)
            assert diff == 0, f'rmDiff expected 0, got {diff}'
            v7_after = p.evaluate("() => JSON.stringify(window.readV7())")
            assert v7_before == v7_after, 'v7 save mutated by holidays view!'
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 4 PASS: reduced-motion rmDiff=0, zero v7 save mutation', flush=True)

            # Check 5: 7 languages × 2 viewports (320x568 & 568x320) on 2026-07-05 (Slovak Cyril & Method in all 7 langs!)
            checked = 0
            for lang in LANGS:
                for vp in ((320, 568), (568, 320)):
                    ctx, p, errs = open_scene(browser, base, make_save(lang, bookshop=True), fixed_time='2026-07-05T10:00:00Z', size=vp, dpr=1)
                    p.evaluate("() => aktivnyOstrov.selectObject('01')")
                    p.wait_for_selector('dialog.kronika-dialog[open]')
                    p.locator('[data-kronika-tab="holidays"]').click()
                    p.wait_for_timeout(80)
                    info = p.evaluate("""() => {
                      const d = document.querySelector('dialog.kronika-dialog');
                      const btns = [...d.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent !== null && !b.classList.contains('tts-btn'));
                      const small = btns.filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0,20) + ':' + b.getBoundingClientRect().height.toFixed(1));
                      return {
                        overflow: Math.max(0, d.scrollWidth - d.clientWidth),
                        small,
                        hasSpot: !!d.querySelector('[data-sviatok-dnes="1"]'),
                        text: d.innerText,
                      };
                    }""")
                    assert info['hasSpot'], f'{lang} {vp} missing 2026-07-05 spotlight'
                    assert info['overflow'] <= 1, f'{lang} {vp} overflow={info["overflow"]}'
                    assert not info['small'], f'{lang} {vp} small buttons={info["small"]}'
                    if lang != 'sk':
                        for leak in SK_LEAKS:
                            assert leak not in info['text'], f'SK leak {leak!r} in {lang}'
                    if lang != 'en':
                        for leak in EN_LEAKS:
                            assert leak not in info['text'], f'EN leak {leak!r} in {lang}'
                    if preview_path and lang == 'de' and vp == (320, 568):
                        shots.append(('4. Nemecký hráč (DE) · Slovenský sviatok 5. 7.', p.locator('dialog.kronika-dialog').screenshot()))
                    assert not errs, f'{lang} {vp}: {errs}'
                    ctx.close()
                    checked += 1
            print(f'[{engine_name}] Check 5 PASS: {checked} layout/touch/i18n checks (7 langs x 2 viewports, 0 overflow, >=44px, 0 leaks)', flush=True)

            browser.close()

        if preview_path and len(shots) == 4:
            save_collage(shots, preview_path)
        print(f'VLNA-D1A {engine_name.upper()} ALL PASS', flush=True)
    finally:
        srv.shutdown()


if __name__ == '__main__':
    eng = sys.argv[1]
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    run(eng, prev)
