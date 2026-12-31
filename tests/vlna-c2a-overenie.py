"""Sequential Playwright verification of R10a (Vlna C2a: Music School & Home Studio L2-L3).
Usage:
  python3 tests/vlna-c2a-overenie.py chromium --preview <path.png> --gif <path.gif>
  python3 tests/vlna-c2a-overenie.py webkit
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

SK_LEAKS = ['Sprevádzané', 'Vlastná hudobná tvorba', 'Rozozvučať námestie', 'Zvučka pre Námestie', 'Moje skladby:', 'Bez rytmu']
EN_LEAKS = ['My Music Studio', 'Bar 1 (1–8)', 'Town Square Jingle', 'My songs:', 'No beat', 'Ring for the square']


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(lang_code='sk', tower=True, sound=False, music=False, veci=None, dom06=None, hudba=None):
    built = ['06', '01', '04'] if tower else ['06', '01']
    domy_steps = 4 if tower else 1
    levels = {'06': 1, '04': 1} if tower else {'06': 1}
    p = {
        'prvyDom': None,
        'hviezdy': 60 if tower else 25,
        'mince': 500 if tower else 250,
        'postaveneDomy': built,
        'denneOdmeny': {'datum': '2026-07-14', 'mince': 10, 'kroky': 2},
        'spolocnyBonus': {'pocet': 0, 'migrovane': True},
        'mix': {'order': 0, 'cycle': [], 'last': None, 'repairs': [], 'feedback': None},
        'veci': veci if veci is not None else ['obyvacka-08'],
        'dom06': dom06 or {'level': 1, 'activated': False, 'pets': [], 'firstPet': False},
        'vystavba': {
            'steps': {'domy': domy_steps, 'auto': 0, 'tovarne': 0, 'draha': 0, 'stadion': 0},
            'partial': {}, 'district': {}, 'levels': levels, 'land': [],
            'carUp': 0, 'permitsUsed': 0, 'vouchersUsed': 0, 'grade': 'lower',
            'tasks': {'math': 60 if tower else 25, 'factory': 0, 'chemistry': 0, 'repeats': 0, 'fixes': 0, 'streak': 0, 'runs': 0, 'badges': []},
            'subjects': {},
        },
    }
    if hudba is not None:
        p['hudba'] = hudba
    return {
        'verzia': 7,
        'revizia': 1,
        'nastavenia': {
            'jazyk': JAZYK_MAP[lang_code],
            'jazykRozhrania': lang_code,
            'zvuk': sound,
            'hudba': music,
            'zvolenyJazyk': True,
            'vek': 9,
            'rocnik': 3,
        },
        'odpovedK02': None,
        'cakajuce': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'posledne': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'priebeh': p,
    }


def open_scene(browser, base, save, reduced=False, size=(390, 844), dpr=2):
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
    p.clock.set_fixed_time('2026-07-14T10:00:00Z')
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
    draw.text((pad, 9), 'R10a (Vlna C2a) · Hudobná škola a Domáce štúdio L2–L3 (emulácia)', fill=(23, 60, 57), font=f_title)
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


def l3_hudba():
    return {
        'v': 2, 'level': 3, 'useTown': False, 'activeId': 's1',
        'songs': [{'id': 's1', 'instrument': 'flute', 'bpm': 108, 'scale': 'major', 'rhythm': 'march',
                   'steps': [0, 2, 4, 5, 4, 3, 2, 1, 2, 4, 5, 7, 6, 4, 2, 0]}],
        'guidedDone': ['vesela', 'pomala', 'stredna'], 'guidedCount': 4, 'challengesDone': 2,
        'bakeryJingle': True,
    }


def complete_guided_manual(p):
    for _ in range(80):
        if p.locator("[data-guide-done=\"1\"]").count() > 0 or p.locator("[data-level-up]").count() > 0:
            return
        rest = p.locator("[data-guide-rest=\"1\"]")
        if rest.count() > 0:
            rest.click()
            p.wait_for_timeout(45)
            continue
        tgt = p.locator("[data-guide-target=\"1\"]")
        if tgt.count() > 0:
            tgt.click()
            p.wait_for_timeout(45)
            continue
        p.wait_for_timeout(60)
    raise AssertionError("guided melody did not complete manually")

def run(engine_name, preview_path=None, gif_path=None):
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    base = f'http://127.0.0.1:{port}'
    shots = []

    try:
        with sync_playwright() as pw:
            browser = getattr(pw, engine_name).launch()

            # Check 1: Natural L1 -> L2 unlock via practice (2 guided + 1 challenge, 0 coins)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, veci=['obyvacka-08']))
            coins_before = p.evaluate('() => window.readV7().priebeh.mince')
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            assert p.locator('[data-music-level]').get_attribute('data-music-level') == '1'
            # 2 guided completions
            complete_guided_manual(p)
            p.wait_for_selector('[data-guide-done="1"]')
            p.locator('[data-template-id="pomala"]').click()
            complete_guided_manual(p)
            p.wait_for_selector('[data-guide-done="1"]')
            assert p.locator('[data-music-level]').get_attribute('data-music-level') == '1'
            # 1 challenge win -> L2 unlocked!
            p.locator('[data-hudba-tab="challenge"]').click()
            p.locator('[data-challenge-answer="higher"]').click()
            p.wait_for_selector('[data-level-up="2"]')
            assert p.locator('[data-music-level]').get_attribute('data-music-level') == '2'
            # Verify L2 controls unlocked in guided
            p.locator('[data-hudba-tab="guided"]').click()
            p.wait_for_selector('[data-guide-length="16"]')
            p.wait_for_selector('[data-guide-rhythm="march"]')
            p.wait_for_selector('[data-guide-instrument="piano"]')
            assert p.locator('[data-guide-scale]').count() == 0, '8-note scales locked until L3'
            assert p.evaluate('() => window.readV7().priebeh.mince') == coins_before
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 1 PASS: natural L1 -> L2 unlock (0 coins), 16 beats + Piano + Rhythm unlocked', flush=True)

            # Check 2: Natural L2 -> L3 unlock (6 progress + 3 moods) + Flute/8-note/Square Jingle unlocked, L4-L5 locked
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba={
                'v': 2, 'level': 2, 'useTown': False, 'activeId': 's1',
                'songs': [{'id': 's1', 'instrument': 'piano', 'bpm': 112, 'steps': [0, 2, 3, 4, 3, 2, 1, 0]}],
                'guidedDone': ['vesela', 'pomala'], 'guidedCount': 4, 'challengesDone': 1, 'bakeryJingle': False,
            }))
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            p.locator('[data-template-id="stredna"]').click()
            complete_guided_manual(p)
            p.wait_for_selector('[data-level-up="3"]')
            assert p.locator('[data-music-level]').get_attribute('data-music-level') == '3'
            p.locator('[data-guide-length="16"]').click()
            p.locator('[data-guide-rhythm="march"]').click()
            p.locator('[data-guide-scale="major"]').click()
            p.locator('[data-guide-instrument="flute"]').click()
            p.wait_for_selector('[data-measure-page="1"]')
            p.wait_for_selector('.hudba-rytmus-pas')
            p.evaluate("() => { const d = document.querySelector('dialog[data-hudba-skola=\"1\"]'); if (d) d.scrollTop = 0; }")
            if preview_path:
                shots.append(('1. Hudobná škola L3 · 16 dôb, C-dur, Flauta a rytmus', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            assert p.locator('[data-guide-instrument="harp"]').count() == 0
            assert p.locator('[data-guide-instrument="marimba"]').count() == 0
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 2 PASS: natural L2 -> L3 unlock, Flute + 8-note major + 16 beats + rhythm strip', flush=True)

            # Check 3: Home Piano Studio L3 (3 slots, Flute, 16-beat major, march rhythm, Play in town, GIF bar flip, Parrot 8-note!)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=True, music=True, dom06={
                'level': 1, 'activated': True, 'pets': ['papagaj'], 'firstPet': True,
            }, hudba=l3_hudba()))
            p.locator('.dok [data-akcia="moj-dom"]').click()
            p.wait_for_function(HOME_READY)
            p.evaluate("i => document.querySelectorAll('#izba-volba button')[i].click()", 0)
            p.wait_for_selector('[data-dom-akcia="item:obyvacka-08"]')
            p.locator('[data-dom-akcia="item:obyvacka-08"]').click()
            p.wait_for_selector('[data-piano-music-level="3"]')
            p.locator('[data-piano-open-studio="1"]').click()
            p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
            assert p.locator('[data-song-slot="s1"]').is_enabled()
            assert p.locator('[data-song-slot="s2"]').is_enabled()
            assert p.locator('[data-song-slot="s3"]').is_enabled()
            assert p.locator('[data-instrument-id="piano"]').is_enabled()
            assert p.locator('[data-instrument-id="flute"]').is_enabled()
            assert p.locator('[data-instrument-id="harp"]').is_disabled()
            assert p.locator('[data-instrument-id="marimba"]').is_disabled()
            # Switch to s3, customize & activate town music
            p.locator('[data-song-slot="s3"]').click()
            p.wait_for_timeout(120)
            p.locator('[data-rhythm-id="march"]').click()
            p.locator('[data-cell="7:7"]').click()  # High C' in C-major!
            p.locator('[data-use-town="1"]').click()
            p.wait_for_timeout(160)
            p.evaluate("() => { const d = document.querySelector('dialog[data-hudba-studio=\"1\"]'); if (d) d.scrollTop = 0; }")
            if preview_path:
                shots.append(('2. Domáce štúdio L3 · 3 skladby, Takt 1/2, Flauta, C-dur', p.locator('dialog[data-hudba-studio="1"]').screenshot()))

            if gif_path:
                p.locator('[data-tempo-bpm="148"]').click()
                p.locator('[data-play-free="1"]').click()
                frames = []
                dlg = p.locator('dialog[data-hudba-studio="1"]')
                # Capture 9 frames spanning Bar 1 -> Bar 2 auto-flip!
                for fi in range(9):
                    if fi > 0:
                        p.wait_for_timeout(440)
                    raw = dlg.screenshot()
                    fr = Image.open(io.BytesIO(raw)).convert('RGB')
                    fr.thumbnail((420, 680), Image.Resampling.LANCZOS)
                    frames.append(fr)
                Path(gif_path).parent.mkdir(parents=True, exist_ok=True)
                frames[0].save(gif_path, save_all=True, append_images=frames[1:], duration=360, loop=0)
                print(f'Saved GIF: {gif_path} ({len(frames)} frames, {frames[0].width}x{frames[0].height})', flush=True)
                p.locator('[data-play-free="1"]').click()

            p.locator('dialog[data-hudba-studio="1"] .zavri').click()
            # Test Parrot singing 8-note major melody (must NOT throw TypeError!)
            p.wait_for_function(HOME_READY)
            p.evaluate("i => document.querySelectorAll('#izba-volba button')[i].click()", 4)
            p.wait_for_selector('[data-dom-akcia="pet:papagaj"]')
            p.locator('[data-dom-akcia="pet:papagaj"]').click()
            p.wait_for_selector('[data-parrot-sing="1"]')
            p.locator('[data-parrot-sing="1"]').click()
            assert 'vlastnú melódiu' in p.locator('.dom-papagaj-noty').inner_text()
            p.locator('dialog.dom-interakcia-dialog .zavri, dialog[open] .zavri').first.click()

            # Return to town and check MestoZvukDiag + reload persistence
            p.locator('.dok [data-akcia="mesto"], #dom-spat, [data-akcia="mesto"]').first.click()
            p.wait_for_function(READY)
            p.wait_for_timeout(160)
            diag = p.evaluate('() => window.MestoZvukDiag()')
            assert diag['mode'] == 'custom' and diag['custom']['instrument'] == 'flute' and diag['custom']['scale'] == 'major' and diag['custom']['rhythm'] == 'march' and diag['custom']['stepsLen'] == 16, diag
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            p.wait_for_timeout(180)
            sz = p.evaluate('() => JSON.stringify(window.readV7().priebeh.hudba).length')
            assert sz < 900, f'Expected compact L3 JSON < 900 B, got {sz}'
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 3 PASS: 3 slots, Flute/C-major/march/16-beat town music, Parrot 8-note safe, reload ({sz} B)', flush=True)

            # Check 4: Muted L3 challenges (mode + interval + rhythm), Square Jingle commission, v1->v2 migration, profile isolation, rmDiff=0
            ch_hudba = dict(l3_hudba(), guidedCount=6, challengesDone=0)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=False, music=False, hudba=ch_hudba))
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.locator('[data-hudba-tab="challenge"]').click()
            p.wait_for_selector('[data-challenge-type="mode"]')
            if preview_path:
                shots.append(('3. Výzva L3 · Dur/Mol a rytmus (bez zvuku)', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            p.locator('[data-challenge-answer="major"]').click()
            p.wait_for_selector('[data-challenge-feedback="ok"]')
            p.locator('[data-challenge-next="1"]').click()
            p.wait_for_selector('[data-challenge-type="interval"]')
            p.locator('[data-challenge-answer="step"]').click()
            p.wait_for_selector('[data-challenge-feedback="ok"]')
            p.locator('[data-challenge-next="1"]').click()
            p.wait_for_selector('[data-challenge-type="rhythm"]')
            p.locator('.hudba-rytmus-vyzva').wait_for()
            p.locator('[data-challenge-answer="pulse"]').click()
            p.wait_for_selector('[data-challenge-feedback="ok"]')

            p.locator('[data-hudba-tab="bakery"]').click()
            p.wait_for_selector('[data-square-submit="1"]')
            assert p.locator('[data-square-submit="1"]').is_enabled()
            p.locator('[data-square-submit="1"]').click()
            p.wait_for_selector('[data-square-done="1"]')
            if preview_path:
                shots.append(('4. Zákazky L3 · Pekáreň + Zvučka pre Námestie', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            assert p.evaluate('() => window.readV7().priebeh.hudba.squareJingle') is True
            assert not errs, errs
            ctx.close()

            # v1 -> v2 migration + 2-profile isolation
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba={
                'v': 1, 'level': 1, 'useTown': True, 'activeId': 's1',
                'songs': [{'id': 's1', 'instrument': 'bell', 'bpm': 124, 'steps': [0, 2, 3, 4, 3, 2, 1, 0]}],
                'guidedDone': ['vesela'], 'challengesDone': 0, 'bakeryJingle': True,
            }))
            iso = p.evaluate("""async () => {
              const idA = MestoProfily.list().aktivnyId;
              const cr = await MestoProfily.createProfile({ meno: 'TestC2', avatar: '🐶', vek: 9, rocnik: 3, jazykRozhrania: 'sk' });
              return { ok: cr.ok, idA, idB: cr.id };
            }""")
            assert iso['ok'], iso
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            assert p.evaluate('() => window.readV7().priebeh.hudba ?? null') is None
            p.evaluate('async (idA) => { await MestoProfily.selectProfile(idA); }', iso['idA'])
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            a_st = p.evaluate('() => MusicRules.readState(window.readV7().priebeh)')
            assert a_st['v'] == 2 and a_st['useTown'] is True and a_st['bakeryJingle'] is True and a_st['songs'][0]['bpm'] == 124, a_st
            assert not errs, errs
            ctx.close()

            # Reduced motion check
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba=l3_hudba()), reduced=True)
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            p.wait_for_timeout(120)
            a = Image.open(io.BytesIO(p.locator('dialog[data-hudba-skola="1"]').screenshot())).convert('RGB')
            p.wait_for_timeout(420)
            b = Image.open(io.BytesIO(p.locator('dialog[data-hudba-skola="1"]').screenshot())).convert('RGB')
            diff = pixel_diff_sum(a, b)
            assert diff == 0, f'rmDiff expected 0, got {diff}'
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 4 PASS: L3 challenges (mode/interval/rhythm), Square Jingle, v1->v2 migration, profile isolation, rmDiff=0', flush=True)

            # Check 5: 7 languages × 2 viewports × 4 views = 56 layout/touch/i18n checks at L3 (8-note major 16-beat!)
            checked = 0
            for lang in LANGS:
                for vp in ((320, 568), (568, 320)):
                    ctx, p, errs = open_scene(browser, base, make_save(lang, tower=True, veci=['obyvacka-08'], hudba=l3_hudba()), size=vp, dpr=1)
                    p.locator('#otvor-pokrok').click()
                    p.locator('[data-pokrok-hudba="1"] button').click()
                    p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
                    for view_key in ('guided', 'challenge', 'bakery', 'studio'):
                        if view_key == 'guided':
                            p.locator('[data-guide-length="16"]').click()
                            p.locator('[data-guide-scale="major"]').click()
                            p.locator('[data-guide-rhythm="march"]').click()
                            sel = 'dialog[data-hudba-skola="1"]'
                        elif view_key == 'studio':
                            p.locator('dialog[data-hudba-skola="1"] .zavri').click()
                            p.evaluate('() => MestoHudobnaSkola.openStudio()')
                            p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
                            sel = 'dialog[data-hudba-studio="1"]'
                        else:
                            p.locator(f'[data-hudba-tab="{view_key}"]').click()
                            p.wait_for_timeout(35)
                            sel = 'dialog[data-hudba-skola="1"]'
                        info = p.evaluate("""(sel) => {
                          const d = document.querySelector(sel);
                          const btns = [...d.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent !== null && !b.classList.contains('tts-btn'));
                          const small = btns.filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent.trim().slice(0,20) + ':' + b.getBoundingClientRect().height.toFixed(1));
                          return {
                            overflow: Math.max(0, d.scrollWidth - d.clientWidth),
                            small,
                            text: d.innerText,
                          };
                        }""", sel)
                        assert info['overflow'] <= 1, f'{lang} {vp} {view_key} overflow={info["overflow"]}'
                        assert not info['small'], f'{lang} {vp} {view_key} small buttons={info["small"]}'
                        if lang != 'sk':
                            for leak in SK_LEAKS:
                                assert leak not in info['text'], f'SK leak {leak!r} in {lang}/{view_key}'
                        if lang != 'en':
                            for leak in EN_LEAKS:
                                assert leak not in info['text'], f'EN leak {leak!r} in {lang}/{view_key}'
                        checked += 1
                    assert not errs, f'{lang} {vp}: {errs}'
                    ctx.close()
            print(f'[{engine_name}] Check 5 PASS: {checked} layout/touch/i18n checks (7 langs x 2 viewports x L3 8-note 16-beat, 0 overflow, >=44px, 0 leaks)', flush=True)

            browser.close()

        if preview_path and len(shots) == 4:
            save_collage(shots, preview_path)
        print(f'VLNA-C2A {engine_name.upper()} ALL PASS', flush=True)
    finally:
        srv.shutdown()


if __name__ == '__main__':
    eng = sys.argv[1]
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    gif = sys.argv[sys.argv.index('--gif') + 1] if '--gif' in sys.argv else None
    run(eng, prev, gif)
