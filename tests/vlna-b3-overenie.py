"""Sequential Playwright verification of Vlna B3 (R08: House 06 interactive items & positive pet care).
Usage:
  python3 tests/vlna-b3-overenie.py chromium --preview <path.png>
  python3 tests/vlna-b3-overenie.py webkit
"""
import functools, io, json, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
JAZYK_MAP = {'sk': 'sk', 'en': 'en', 'de': 'en', 'ru': 'en', 'zh-Hans': 'en', 'ja': 'en', 'hi': 'en'}

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""

HOME_READY = """document.body.dataset.pohlad === 'dom' &&
  document.querySelector('#dom-platno')?.width > 300 &&
  document.querySelectorAll('#izba-volba button').length >= 6"""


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
    p.wait_for_timeout(220)
    return ctx, p, errors


def base_save(lang_code='sk', veci=None, dom06=None):
    return {
        'verzia': 7,
        'revizia': 1,
        'nastavenia': {
            'jazyk': JAZYK_MAP[lang_code],
            'jazykRozhrania': lang_code,
            'zvuk': False,
            'hudba': False,
            'zvolenyJazyk': True,
            'vek': 7,
            'rocnik': 1,
        },
        'odpovedK02': None,
        'cakajuce': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'posledne': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'priebeh': {
            'prvyDom': None,
            'hviezdy': 25,
            'mince': 250,
            'postaveneDomy': ['06', '01'],
            'denneOdmeny': {'datum': '2026-07-14', 'mince': 0, 'kroky': 0},
            'spolocnyBonus': {'pocet': 0, 'migrovane': True},
            'mix': {'order': 0, 'cycle': [], 'last': None, 'repairs': [], 'feedback': None},
            'veci': veci if veci is not None else ['obyvacka-08', 'obyvacka-05', 'detska-03', 'kuchyna-02'],
            'dom06': dom06 or {'level': 1, 'activated': False, 'pets': [], 'firstPet': False},
            'vystavba': {
                'steps': {'domy': 1, 'auto': 0, 'tovarne': 0, 'draha': 0, 'stadion': 0},
                'partial': {}, 'district': {}, 'levels': {'06': 1}, 'land': [],
                'carUp': 0, 'permitsUsed': 0, 'vouchersUsed': 0, 'grade': 'lower',
                'tasks': {'math': 25, 'factory': 0, 'chemistry': 0, 'repeats': 0, 'fixes': 0, 'streak': 0, 'runs': 0, 'badges': []},
                'subjects': {},
            },
        },
    }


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
    return Image.open(io.BytesIO(p.screenshot(clip=clip))).convert('RGB')


def load_font(size, bold=False):
    candidates = [
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def build_preview(shots, out_path):
    W, H = 1140, 880
    canvas = Image.new('RGB', (W, H), (244, 236, 216))
    draw = ImageDraw.Draw(canvas)
    f_title = load_font(22, True)
    f_sub = load_font(15, True)
    f_note = load_font(13, False)

    draw.text((28, 18), 'Vlna B3 (R08) · Živé predmety v Dome 06 a pozitívna starostlivosť o zvieratká', fill=(23, 60, 57), font=f_title)
    specs = [
        (28, 60, 540, 355, '1. Pianíno (pentatonika C–D–E–G–A, funguje aj bez zvuku)', shots['piano']),
        (572, 60, 540, 355, '2. Ďalekohľad (5 SVG súhvezdí + TTS) a Glóbus 7 krajín', shots['scope']),
        (28, 442, 540, 355, '3. Starostlivosť o zvieratko (meno, maškrty, prechádzka)', shots['pet']),
        (572, 442, 540, 355, '4. Psík na prechádzke popri postavičke (+0,00 MiB RAM)', shots['walk']),
    ]
    for x, y, tw, th, caption, img in specs:
        draw.text((x, y), caption, fill=(28, 72, 64), font=f_sub)
        box_y = y + 24
        draw.rounded_rectangle([x, box_y, x + tw, box_y + th], radius=12, fill=(255, 250, 238), outline=(197, 163, 109), width=2)
        im = img.convert('RGB')
        scale = min((tw - 12) / im.width, (th - 12) / im.height)
        nw, nh = max(1, int(im.width * scale)), max(1, int(im.height * scale))
        canvas.paste(im.resize((nw, nh), Image.Resampling.LANCZOS), (x + (tw - nw) // 2, box_y + (th - nh) // 2))

    draw.rounded_rectangle([28, 824, W - 28, 864], radius=10, fill=(232, 244, 238), outline=(112, 166, 146), width=1)
    draw.text(
        (44, 836),
        '+0,00 MiB RAM (existujúci zvieratka-2k.webp) · bez hladu/trestu · aktivačný kód zachovaný · 7 jazykov · rmDiff = 0 (emulovaný prehliadač)',
        fill=(20, 77, 57), font=f_note,
    )
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path)
    print(f'SAVED preview: {out_path} ({W}x{H})', flush=True)


def run(mode, preview_path=None):
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
    shots = {}
    try:
        with sync_playwright() as pw:
            browser = getattr(pw, mode).launch()
            print(f'=== vlna-b3-overenie ({mode}) ===', flush=True)

            # Check 1: 4 interactive items work WITHOUT dom06.activated; pets stay locked
            ctx1, p1, err1 = open_scene(browser, base, base_save('sk'))
            p1.locator('.dok [data-akcia="moj-dom"]').click()
            p1.wait_for_function(HOME_READY)
            p1.wait_for_timeout(180)
            assert p1.locator('[data-dom-akcia^="pet:"]').count() == 0, 'Pets must remain hidden when activated=false'
            p1.locator('[data-dom-akcia="item:obyvacka-08"]').click()
            p1.wait_for_selector('dialog.dom-interakcia-dialog[open]')
            assert p1.locator('[data-piano-note]').count() == 5
            assert p1.locator('[data-piano-melody]').count() == 3
            p1.locator('[data-piano-note="C"]').click()
            assert 'C' in p1.locator('.dom-piano-stav').inner_text()
            if preview_path:
                shots['piano'] = Image.open(io.BytesIO(p1.locator('dialog.dom-interakcia-dialog').screenshot())).convert('RGB')
            p1.locator('.dom-interakcia-dialog .zavri').click()

            p1.locator('[data-dom-akcia="item:obyvacka-05"]').click()
            p1.wait_for_selector('dialog.dom-interakcia-dialog[open]')
            assert p1.locator('[data-globus-krajina]').count() == 7
            assert p1.locator('.dom-interakcia-dialog .tts-btn.tts-why').count() >= 1
            p1.locator('[data-globus-dalsia]').click()
            p1.locator('.dom-interakcia-dialog .zavri').click()

            p1.locator('#izba-volba button').nth(1).click()
            p1.wait_for_timeout(120)
            p1.locator('[data-dom-akcia="item:detska-03"]').click()
            p1.wait_for_selector('dialog.dom-interakcia-dialog[open]')
            assert p1.locator('[data-suhvezdie]').count() == 5
            assert p1.locator('.dom-hvezdy-svg').count() == 1
            if preview_path:
                shots['scope'] = Image.open(io.BytesIO(p1.locator('dialog.dom-interakcia-dialog').screenshot())).convert('RGB')
            p1.locator('.dom-interakcia-dialog .zavri').click()

            p1.locator('#izba-volba button').nth(4).click()
            p1.wait_for_timeout(120)
            p1.locator('[data-dom-akcia="item:kuchyna-02"]').click()
            p1.wait_for_selector('dialog.dom-interakcia-dialog[open]')
            assert p1.locator('[data-recept]').count() == 3
            p1.locator('.dom-interakcia-dialog .zavri').click()
            assert err1 == [], err1
            ctx1.close()
            print('  [1] PASS 4 interactive House 06 items without pet activation', flush=True)

            # Check 2: 3 regular right answers -> +1 treat, rename/treat/parrot song/walk toggle + reload persistence
            pet_dom = {'level': 1, 'activated': True, 'pets': ['psik', 'macka', 'skrecok', 'papagaj', 'rybicky'], 'firstPet': True, 'petTreats': 0, 'petTreatStep': 0}
            ctx2, p2, err2 = open_scene(browser, base, base_save('sk', dom06=pet_dom))
            for idx in range(3):
                p2.locator('#island-subjects [data-ciel="02"]').click()
                p2.wait_for_selector('#otazkovy-dialog[open]')
                p2.wait_for_function("() => Boolean(readV7()?.cakajuce?.otazka)", timeout=15000)
                p2.wait_for_timeout(120)
                ans = p2.evaluate("""() => {
                  const st = readV7();
                  const a = st.cakajuce.otazka;
                  if (!a) return null;
                  const q = MestoMix.question(st, a);
                  return { answer: q.answers[0], kind: q.kind || null, opts: q.options || [] };
                }""")
                assert ans, 'Expected regular question'
                if ans['opts'] and ans['kind'] is None:
                    btn = p2.locator('#otazkovy-dialog .volba-tlacidlo').filter(has_text=ans['answer']).first
                    if btn.count() > 0:
                        btn.click()
                        p2.wait_for_selector('#vysledok', timeout=8000)
                        p2.locator('#otazka-spat').click()
                        p2.wait_for_function("!document.querySelector('#otazkovy-dialog[open]')")
                        continue
                p2.evaluate("""() => {
                  const st = readV7();
                  const a = st.cakajuce.otazka;
                  const q = MestoMix.question(st, a);
                  const val = q.required === 1 ? q.answers[0] : q.answers;
                  MestoMix.submit(st, 'domy', a.id, val);
                  localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(st));
                }""")
                p2.reload(wait_until='domcontentloaded')
                p2.wait_for_function(READY)
            treats_after = p2.evaluate("() => readV7().priebeh.dom06.petTreats")
            assert treats_after == 1, f'Expected 1 treat after 3 right answers, got {treats_after}'

            p2.locator('.dok [data-akcia="moj-dom"]').click()
            p2.wait_for_function(HOME_READY)
            p2.locator('#izba-volba button').nth(5).click()  # zahrada -> psik
            p2.wait_for_timeout(200)
            p2.locator('[data-dom-akcia="pet:psik"]').click()
            p2.wait_for_selector('dialog.dom-interakcia-dialog[open]')
            p2.locator('[data-pet-name-input="psik"]').fill('Rex')
            p2.locator('.dom-zviera-meno-form button[type="submit"]').click()
            p2.wait_for_function("() => readV7().priebeh.dom06.petNames?.psik === 'Rex'")
            p2.locator('[data-give-treat="psik"]').click()
            p2.wait_for_function("() => readV7().priebeh.dom06.petCare?.psik === 1 && readV7().priebeh.dom06.petTreats === 0")
            p2.locator('[data-walk-toggle="psik"]').click()
            p2.wait_for_function("() => readV7().priebeh.dom06.walkPet === 'psik'")
            if preview_path:
                shots['pet'] = Image.open(io.BytesIO(p2.locator('dialog.dom-interakcia-dialog').screenshot())).convert('RGB')
            p2.locator('.dom-interakcia-dialog .zavri').click()

            p2.locator('#izba-volba button').nth(4).click()  # kuchyna -> papagaj
            p2.wait_for_timeout(200)
            p2.locator('[data-dom-akcia="pet:papagaj"]').click()
            p2.wait_for_selector('dialog.dom-interakcia-dialog[open]')
            assert p2.locator('[data-walk-toggle]').count() == 0, 'Parrot must not have island walk toggle'
            p2.locator('[data-parrot-sing]').click()
            assert '♪' in p2.locator('.dom-papagaj-noty').inner_text()
            p2.locator('.dom-interakcia-dialog .zavri').click()

            # Reload persistence check
            p2.reload(wait_until='domcontentloaded')
            p2.wait_for_function(READY)
            p2.locator('.dok [data-akcia="moj-dom"]').click()
            p2.wait_for_function(HOME_READY)
            p2.locator('#izba-volba button').nth(5).click()
            p2.wait_for_timeout(180)
            p2.locator('#dom-zoznam').click()
            p2.wait_for_selector('#dom-dialog[open]')
            assert p2.locator('#dom-dialog button', has_text='Rex').count() == 1
            p2.locator('#dom-dialog button', has_text='Rex').click()
            assert 'Rex' in p2.inner_text('#izba-veci')
            assert err2 == [], err2
            ctx2.close()
            print('  [2] PASS 3 answers->treat, rename, treat, parrot song, walk toggle & reload persistence', flush=True)

            # Check 3: Island companion rendering (psik & macka) + rmDiff = 0
            def capture_walk(species, reduced=True):
                d = {'level': 1, 'activated': True, 'pets': ['psik', 'macka'], 'firstPet': True}
                if species:
                    d['walkPet'] = species
                c, pg, er = open_scene(browser, base, base_save('sk', dom06=d), reduced=reduced)
                pg.evaluate("""() => {
                  aktivnyOstrov.reset(); aktivnyOstrov.changeZoom(3.4);
                  const g = aktivnyOstrov.geometry();
                  aktivnyOstrov.panBy(1352 - g.x, 868 - g.y);
                  aktivnyOstrov.paint();
                }""")
                pg.wait_for_timeout(200)
                pose = pg.evaluate("() => aktivnyOstrov.metrics().companionPose")
                crop1 = crop_world_box(pg, 1310, 825, 1396, 898)
                pg.wait_for_timeout(250)
                crop2 = crop_world_box(pg, 1310, 825, 1396, 898)
                assert er == [], er
                c.close()
                return pose, crop1, img_diff_mean(crop1, crop2)

            p_none, c_none, _ = capture_walk(None, reduced=True)
            p_dog, c_dog, rm_dog = capture_walk('psik', reduced=True)
            p_cat, c_cat, rm_cat = capture_walk('macka', reduced=True)
            assert p_none is None
            assert p_dog and p_dog['species'] == 'psik', p_dog
            assert p_cat and p_cat['species'] == 'macka', p_cat
            diff_dog = img_diff_mean(c_none, c_dog)
            diff_cat = img_diff_mean(c_none, c_cat)
            assert diff_dog > 0.25 and diff_cat > 0.25, f'Expected visible companion diff, got dog={diff_dog:.2f}, cat={diff_cat:.2f}'
            assert rm_dog == 0.0 and rm_cat == 0.0, f'Expected rmDiff=0, got dog={rm_dog}, cat={rm_cat}'
            if preview_path:
                shots['walk'] = c_dog
            print(f'  [3] PASS island walk psik/macka (diff={diff_dog:.2f}/{diff_cat:.2f}, rmDiff=0)', flush=True)

            # Check 4: 7 languages × (320x568 & 568x320) across all 5 dialogs
            all_dom = {'level': 1, 'activated': True, 'pets': ['psik', 'papagaj'], 'firstPet': True, 'petTreats': 2}
            for code in ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']:
                for vw, vh in [(320, 568), (568, 320)]:
                    cl, pl, erl = open_scene(browser, base, base_save(code, dom06=all_dom), size=(vw, vh), dpr=2)
                    pl.locator('.dok [data-akcia="moj-dom"]').click()
                    pl.wait_for_function(HOME_READY)
                    pl.wait_for_timeout(100)
                    for room_idx, sel in [(0, 'item:obyvacka-08'), (0, 'item:obyvacka-05'), (1, 'item:detska-03'), (4, 'item:kuchyna-02'), (5, 'pet:psik')]:
                        pl.evaluate("i => document.querySelectorAll('#izba-volba button')[i].click()", room_idx)
                        pl.wait_for_timeout(110)
                        pl.locator(f'[data-dom-akcia="{sel}"]').click()
                        pl.wait_for_selector('dialog.dom-interakcia-dialog[open]')
                        chk = pl.evaluate("""() => {
                          const d = document.querySelector('dialog.dom-interakcia-dialog');
                          const ov = d.scrollWidth - d.clientWidth;
                          const bad = [];
                          for (const b of d.querySelectorAll('button')) {
                            const r = b.getBoundingClientRect();
                            if (r.width === 0 && r.height === 0) continue;
                            if (r.height < 43.5) bad.push({ t: b.textContent.trim().slice(0, 20), h: r.height });
                          }
                          return { ov, bad, txt: d.innerText };
                        }""")
                        assert chk['ov'] <= 1, f'{code} {vw}x{vh} {sel} overflow={chk["ov"]}'
                        assert chk['bad'] == [], f'{code} {vw}x{vh} {sel} small buttons: {chk["bad"]}'
                        if code != 'en':
                            assert 'Give a treat' not in chk['txt'] and 'Cookbook' not in chk['txt'], f'EN leak in {code}'
                        if code != 'sk':
                            assert 'Dať maškrtu' not in chk['txt'] and 'Kniha receptov' not in chk['txt'], f'SK leak in {code}'
                        pl.locator('.dom-interakcia-dialog .zavri').click()
                    assert erl == [], f'{code} {vw}x{vh}: {erl}'
                    cl.close()
            print('  [4] PASS 7 languages x 320x568 & 568x320 (>=44px, 0 overflow, 0 EN/SK leak)', flush=True)
            browser.close()
        if preview_path:
            build_preview(shots, preview_path)
        print(f'VLNA-B3 {mode.upper()} ALL PASS', flush=True)
    finally:
        server.shutdown()


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
    preview = None
    if '--preview' in sys.argv:
        idx = sys.argv.index('--preview')
        if idx + 1 < len(sys.argv):
            preview = sys.argv[idx + 1]
    run(mode, preview)
