"""Sequential Playwright verification of all 5 Astra proposals on feat/astra-navrhy-2866845.
Covers:
  A1 : Mobile L1 (390x844) first-screen music grid (target cell visible without scrolling, <= 810 px);
       <details data-guide-more="1"> closed by default and opens cleanly.
  A2 : "Vyplniť vzor" is demo-only across 15x uses (all 6 moods): shows [data-guide-demo="1"],
       never advances guidedCount/guidedDone/level, never overwrites existing s1; retry + manual notes earns +1.
  A3 : Guaranteed Piano (obyvacka-08) in House 06 upon reaching L2 (0 coins, survives reload, opens Studio);
       legacy L2 save without obyvacka-08 can claim via [data-claim-home-piano="1"].
  A4 : Dievca story -> Music School (storyMelody card, locked [0,2,4], beats 4-8 ending, zero town song drift)
       -> Kronika timeline note strip & muted playback (zero v7 mutation on playback, persists across reload).
  A5 : 7 languages x 2 viewports (320x568 & 568x320): 0 SK/EN leaks, 0 overflow, >= 44px controls, rmDiff=0.

Usage:
  python3 tests/astra-navrhy-overenie.py chromium --preview <path.png>
  python3 tests/astra-navrhy-overenie.py webkit
"""
import functools, io, json, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
JAZYK_MAP = {'sk': 'sk', 'en': 'en', 'de': 'en', 'ru': 'en', 'zh-Hans': 'en', 'ja': 'en', 'hi': 'en'}
LANGS = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']

SK_LEAKS = [
    'Viac možností · 4 časti a variácie',
    'Ukážka melódie je hotová!',
    'Prevziať Pianíno do Domu 06',
    'Stratené tóny pre zvonicu (Dievča)',
    'Uložiť do Kroniky',
    'Prehrať melódiu',
]
EN_LEAKS = [
    'More options · 4 parts & variations',
    'Melody preview ready!',
    'Claim Piano for House 06',
    'Lost notes for the bell tower (Girl)',
    'Save to Chronicle',
    'Play melody',
]

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""

HOME_READY = """document.body.dataset.pohlad === 'dom' &&
  document.querySelector('#dom-platno')?.width > 300 &&
  document.querySelectorAll('#izba-volba button').length >= 6"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(lang_code='sk', tower=True, bookshop=True, veci=None, hudba=None, dievca_done=False, sound=False, music=False):
    built = ['06']
    if bookshop:
        built.append('01')
    if tower:
        built.append('04')
    domy_steps = 4 if tower else (1 if bookshop else 0)
    levels = {'06': 1}
    if tower:
        levels['04'] = 1
    p = {
        'prvyDom': None,
        'hviezdy': 60 if tower else 25,
        'mince': 250,
        'postaveneDomy': built,
        'denneOdmeny': {'datum': '2026-12-31', 'mince': 10, 'kroky': 2},
        'spolocnyBonus': {'pocet': 0, 'migrovane': True},
        'mix': {'order': 0, 'cycle': [], 'last': None, 'repairs': [], 'feedback': None},
        'veci': list(veci) if veci is not None else [],
        'dom06': {'level': 1, 'activated': False, 'pets': [], 'firstPet': False},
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
    if dievca_done:
        p['ulohyObyvatelov'] = {'datum': '2026-12-31', 'dievca': True, 'hotove': {'dievca': 1}}
        p['kronika'] = {'milniky': {'story:dievca': '2026-12-31'}, 'pokorene': [], 'karty': []}
    return {
        'verzia': 7,
        'revizia': 1,
        'nastavenia': {
            'jazyk': JAZYK_MAP[lang_code],
            'jazykRozhrania': lang_code,
            'zvuk': sound,
            'hudba': music,
            'zvolenyJazyk': True,
            'vek': 10,
            'rocnik': 4,
        },
        'odpovedK02': None,
        'cakajuce': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'posledne': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'priebeh': p,
    }


def open_scene(browser, base, save, size=(390, 844), dpr=2, reduced=False):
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
    p.clock.set_fixed_time('2026-12-31T10:00:00Z')
    p.goto(f'{base}/hra/manifest.webmanifest', wait_until='domcontentloaded')
    p.evaluate("s => localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(s))", save)
    p.add_init_script("window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));")
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    p.wait_for_timeout(180)
    return ctx, p, errors


def open_school(p):
    p.locator('#otvor-pokrok').click()
    p.wait_for_selector('[data-pokrok-hudba="1"] button')
    p.locator('[data-pokrok-hudba="1"] button').click()
    p.wait_for_selector('dialog[data-hudba-skola="1"][open]')


def complete_guided_manual(p):
    for _ in range(40):
        if p.locator('[data-guide-done="1"]').count() > 0:
            return
        rest = p.locator('[data-guide-rest="1"]')
        if rest.count() > 0:
            rest.click()
        else:
            p.locator('[data-guide-target="1"]').click()
        p.wait_for_timeout(30)
    raise AssertionError('guided melody did not complete manually')


def font_for(size):
    for fp in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def save_collage(shots, out_path):
    cw, ch, pad, head = 480, 440, 14, 34
    cols, rows = 2, 2
    canvas = Image.new('RGB', (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    f_title = font_for(17)
    f_lbl = font_for(13)
    draw.text((pad, 9), 'Navrhy Astry (2866845) · Mobilny nacrtnik, ukazka, L2 Pianino a Kronika (emulacia)', fill=(23, 60, 57), font=f_title)
    for idx, (label, png_bytes) in enumerate(shots[:cols * rows]):
        im = Image.open(io.BytesIO(png_bytes)).convert('RGB')
        im.thumbnail((cw - 8, ch - 28), Image.Resampling.LANCZOS)
        x = pad + (idx % cols) * (cw + pad)
        y = head + pad + (idx // cols) * (ch + pad)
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
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{port}'
    shots = []

    try:
        with sync_playwright() as pw:
            browser = getattr(pw, engine_name).launch()

            # --- A1 & A2: Mobile L1 first-screen grid + folded <details> + "Vyplnit vzor" 15x demo-only ---
            s1_orig = {'id': 's1', 'instrument': 'bell', 'bpm': 136, 'steps': [4, 2, 0, 2, 4, 2, 0, -1]}
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, veci=[], hudba={
                'v': 2, 'level': 1, 'useTown': False, 'activeId': 's1', 'songs': [s1_orig],
                'guidedDone': [], 'guidedCount': 0, 'challengesDone': 0, 'bakeryJingle': False,
            }), size=(390, 844), dpr=2)
            open_school(p)
            p.wait_for_selector('[data-guide-target="1"]')
            p.wait_for_timeout(120)
            geom = p.evaluate("""() => {
              const d = document.querySelector('dialog[data-hudba-skola="1"]');
              const t = document.querySelector('[data-guide-target="1"]');
              const more = document.querySelector('[data-guide-more="1"]');
              const dr = d.getBoundingClientRect();
              const tr = t.getBoundingClientRect();
              return { dlgBottom: Math.round(dr.bottom), targetTop: Math.round(tr.top), targetBottom: Math.round(tr.bottom), moreOpen: Boolean(more?.open) };
            }""")
            assert geom['moreOpen'] is False, geom
            assert geom['targetBottom'] <= geom['dlgBottom'] and geom['targetBottom'] <= 810, f'First target cell not visible on 390x844 screen 1: {geom}'
            if preview_path:
                shots.append(('A1 · L1 mriezka na prvej obrazovke (390x844)', p.screenshot()))
            # Toggle <details> open
            p.locator('[data-guide-more-toggle="1"]').click()
            p.wait_for_timeout(80)
            assert p.evaluate("() => document.querySelector('[data-guide-more=\"1\"]').open") is True
            p.locator('[data-guide-more-toggle="1"]').click()

            # A2: Click "Vyplniť vzor" 15x rotating through all 6 moods -> ZERO progress, ZERO level-up, s1 intact!
            moods = ['vesela', 'pomala', 'stredna', 'rychla', 'smutna', 'divoka']
            for k in range(15):
                p.locator(f'[data-template-id="{moods[k % 6]}"]').click()
                p.wait_for_timeout(40)
                p.locator('[data-guide-fill="1"]').click()
                p.wait_for_selector('[data-guide-demo="1"]')
                assert p.locator('[data-guide-done="1"]').count() == 0
            st_demo = p.evaluate('() => window.readV7().priebeh.hudba')
            assert st_demo['guidedCount'] == 0 and st_demo['guidedDone'] == [] and st_demo['level'] == 1, st_demo
            assert st_demo['songs'][0]['bpm'] == 136 and st_demo['songs'][0]['steps'] == [4, 2, 0, 2, 4, 2, 0, -1], st_demo
            if preview_path:
                p.locator('[data-guide-demo="1"]').scroll_into_view_if_needed()
                shots.append(('A2 · Vyplnit vzor iba ako ukazka (0 postupu)', p.locator('dialog[data-hudba-skola="1"]').screenshot()))

            # Retry self -> tap manually -> earns guidedCount=1!
            p.locator('[data-guide-retry-self="1"]').click()
            p.wait_for_selector('[data-guide-target="1"]')
            complete_guided_manual(p)
            p.wait_for_selector('[data-guide-done="1"]')
            p.wait_for_timeout(120)
            st_after = p.evaluate('() => window.readV7().priebeh.hudba')
            assert st_after['guidedCount'] == 1 and len(st_after['guidedDone']) == 1 and st_after['level'] == 1, st_after
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] A1+A2 PASS: targetBottom={geom["targetBottom"]}px <= {geom["dlgBottom"]}px; 15x fill=0 progress; retry+manual=+1', flush=True)

            # --- A3: Guaranteed Piano (obyvacka-08) at L2 (0 coins, survives reload, opens Studio) + legacy claim ---
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, veci=[]))
            coins0 = p.evaluate('() => window.readV7().priebeh.mince')
            open_school(p)
            assert p.locator('[data-studio-locked="1"]').count() == 1
            complete_guided_manual(p)
            p.wait_for_selector('[data-guide-done="1"]')
            p.locator('[data-template-id="pomala"]').click()
            complete_guided_manual(p)
            p.wait_for_selector('[data-guide-done="1"]')
            assert 'obyvacka-08' not in p.evaluate('() => window.readV7().priebeh.veci')
            # 3rd task via Challenge -> unlocks L2 + grants obyvacka-08!
            p.locator('[data-hudba-tab="challenge"]').click()
            p.locator('[data-challenge-answer="higher"]').click()
            p.wait_for_selector('[data-level-up="2"]')
            p.wait_for_timeout(140)
            l2_state = p.evaluate('() => ({ veci: window.readV7().priebeh.veci, mince: window.readV7().priebeh.mince, lv: window.readV7().priebeh.hudba.level })')
            assert 'obyvacka-08' in l2_state['veci'] and l2_state['lv'] == 2 and l2_state['mince'] == coins0, l2_state
            if preview_path:
                shots.append(('A3 · L2 jasne odomyka zvuk aj Pianino v Dome 06', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            assert 'obyvacka-08' in p.evaluate('() => window.readV7().priebeh.veci')
            # Open Piano directly in House 06 Living Room -> opens Studio
            p.locator('.dok [data-akcia="moj-dom"]').click()
            p.wait_for_function(HOME_READY)
            p.evaluate("() => document.querySelectorAll('#izba-volba button')[0].click()")
            p.wait_for_selector('[data-dom-akcia="item:obyvacka-08"]')
            p.locator('[data-dom-akcia="item:obyvacka-08"]').click()
            p.wait_for_selector('[data-piano-open-studio="1"]')
            p.locator('[data-piano-open-studio="1"]').click()
            p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
            assert not errs, errs
            ctx.close()

            # Legacy L2 save missing obyvacka-08 -> claim button adds it cleanly
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, veci=[], hudba={
                'v': 2, 'level': 2, 'useTown': False, 'activeId': 's1',
                'songs': [s1_orig], 'guidedDone': ['vesela', 'pomala'], 'guidedCount': 2, 'challengesDone': 1, 'bakeryJingle': False,
            }))
            open_school(p)
            p.wait_for_selector('[data-claim-home-piano="1"]')
            p.locator('[data-claim-home-piano="1"]').click()
            p.wait_for_timeout(140)
            assert 'obyvacka-08' in p.evaluate('() => window.readV7().priebeh.veci')
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] A3 PASS: L2 auto-grants obyvacka-08 (0 coins, reload OK, Studio opens) + legacy claim OK', flush=True)

            # --- A4: Dievca -> Music School storyMelody -> Kronika playback (muted, 0 town drift, 0 playback mutation) ---
            town_hudba = {
                'v': 2, 'level': 5, 'useTown': True, 'activeId': 's1', 'daySongId': 's1', 'nightSongId': 's1',
                'songs': [{'id': 's1', 'instrument': 'harp', 'bpm': 140, 'scale': 'major', 'rhythm': 'march', 'chords': ['I'], 'steps': [0, 2, 4, 5, 4, 2, 1, 0]}],
                'guidedDone': ['vesela', 'pomala', 'stredna', 'rychla', 'smutna', 'divoka'], 'guidedCount': 10, 'challengesDone': 5, 'bakeryJingle': True,
            }
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, bookshop=True, veci=['obyvacka-08'], hudba=town_hudba, dievca_done=True, sound=False, music=False))
            open_school(p)
            p.locator('[data-hudba-tab="bakery"]').click()
            p.wait_for_selector('[data-story-melody-card="1"]')
            assert p.locator('[data-story-locked="0:0"]').count() == 1
            assert p.locator('[data-story-locked="1:2"]').count() == 1
            assert p.locator('[data-story-locked="2:4"]').count() == 1
            assert p.locator('[data-story-save="1"]').is_disabled()
            # Add own ending on beats 4-8 (cols 3, 4, 6, 7)
            p.locator('[data-story-cell="3:3"]').click()
            p.locator('[data-story-cell="4:2"]').click()
            p.locator('[data-story-cell="6:4"]').click()
            p.locator('[data-story-cell="7:0"]').click()
            assert p.locator('[data-story-save="1"]').is_enabled()
            p.locator('[data-story-save="1"]').click()
            p.wait_for_selector('[data-story-saved="1"]')
            st_sm = p.evaluate('() => window.readV7().priebeh.hudba')
            assert st_sm['storyMelody']['steps'] == [0, 2, 4, 3, 2, -1, 4, 0], st_sm
            assert st_sm['songs'][0]['bpm'] == 140 and st_sm['useTown'] is True and st_sm['daySongId'] == 's1', st_sm
            # Navigate to Kronika directly via button
            p.locator('[data-story-open-kronika="1"]').click()
            p.wait_for_selector('dialog[data-kronika="1"][open]')
            p.wait_for_selector('[data-kronika-story-strip="1"]')
            save_before_play = p.evaluate('() => JSON.stringify(window.readV7())')
            p.locator('[data-kronika-play-story-melody="1"]').click()
            p.wait_for_timeout(140)
            assert p.locator('.kronika-melodia-nota.hraje').count() == 1, 'muted playback must highlight beat chip'
            if preview_path:
                p.locator('[data-milnik="story:dievca"]').scroll_into_view_if_needed()
                shots.append(('A4 · Dievca v Kronike s prehravanim melodie', p.locator('dialog[data-kronika="1"]').screenshot()))
            assert p.evaluate('() => JSON.stringify(window.readV7())') == save_before_play, 'playback must not mutate v7'
            # Reload and verify persistence
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            assert p.evaluate('() => window.readV7().priebeh.hudba.storyMelody.steps') == [0, 2, 4, 3, 2, -1, 4, 0]
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] A4 PASS: Dievca story melody saves without town drift, Kronika strip + muted playback + reload OK', flush=True)

            # --- A5: 7 languages x 2 viewports (320x568 & 568x320) + rmDiff=0 ---
            for lang in LANGS:
                for vp in ((320, 568), (568, 320)):
                    ctx, p, errs = open_scene(browser, base, make_save(lang, tower=True, bookshop=True, veci=['obyvacka-08'], dievca_done=True, hudba={
                        'v': 2, 'level': 2, 'useTown': False, 'activeId': 's1', 'songs': [s1_orig],
                        'guidedDone': ['vesela', 'pomala'], 'guidedCount': 2, 'challengesDone': 1, 'bakeryJingle': False,
                        'storyMelody': {'steps': [0, 2, 4, 3, 2, -1, 4, 0], 'instrument': 'bell', 'bpm': 112},
                    }), size=vp, dpr=1)
                    open_school(p)
                    # Check guided + story tab
                    for sel_tab in ('guided', 'bakery'):
                        if sel_tab != 'guided':
                            p.locator(f'[data-hudba-tab="{sel_tab}"]').click()
                            p.wait_for_selector('[data-story-melody-card="1"]')
                        ov = p.evaluate("() => { const d = document.querySelector('dialog[data-hudba-skola=\"1\"]'); return d ? d.scrollWidth - d.clientWidth : 0; }")
                        assert ov <= 1, (lang, vp, sel_tab, ov)
                        txt = p.locator('dialog[data-hudba-skola="1"]').inner_text()
                        if lang != 'sk':
                            for leak in SK_LEAKS:
                                assert leak not in txt, (lang, vp, sel_tab, leak)
                        if lang != 'en':
                            for leak in EN_LEAKS:
                                assert leak not in txt, (lang, vp, sel_tab, leak)
                    p.locator('dialog[data-hudba-skola="1"] .zavri').click()
                    # Check Kronika timeline story strip
                    p.locator('#otvor-pokrok').click()
                    p.wait_for_selector('[data-pokrok-kronika="1"] button')
                    p.locator('[data-pokrok-kronika="1"] button').click()
                    p.wait_for_selector('[data-kronika-story-strip="1"]')
                    kov = p.evaluate("() => { const d = document.querySelector('dialog[data-kronika=\"1\"]'); return d ? d.scrollWidth - d.clientWidth : 0; }")
                    assert kov <= 1, (lang, vp, 'kronika', kov)
                    min_h = p.evaluate("() => Math.min(...[...document.querySelectorAll('[data-kronika-play-story-melody],[data-kronika-edit-story-melody]')].map(b => b.getBoundingClientRect().height))")
                    assert min_h >= 44, (lang, vp, 'kronika btn height', min_h)
                    assert not errs, (lang, vp, errs)
                    ctx.close()

            # Reduced motion check on Kronika story strip
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, bookshop=True, dievca_done=True, hudba={
                'v': 2, 'level': 2, 'useTown': False, 'activeId': 's1', 'songs': [s1_orig],
                'guidedDone': ['vesela', 'pomala'], 'guidedCount': 2, 'challengesDone': 1, 'bakeryJingle': False,
                'storyMelody': {'steps': [0, 2, 4, 3, 2, -1, 4, 0], 'instrument': 'bell', 'bpm': 112},
            }), reduced=True)
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-kronika="1"] button').click()
            p.wait_for_selector('[data-kronika-story-strip="1"]')
            p.wait_for_timeout(120)
            a = Image.open(io.BytesIO(p.locator('dialog[data-kronika="1"]').screenshot())).convert('RGB')
            p.wait_for_timeout(360)
            b = Image.open(io.BytesIO(p.locator('dialog[data-kronika="1"]').screenshot())).convert('RGB')
            diff = sum(sum(px) for px in (ImageChops.difference(a, b).get_flattened_data() if hasattr(ImageChops.difference(a, b), 'get_flattened_data') else ImageChops.difference(a, b).getdata()))
            assert diff == 0, f'rmDiff expected 0, got {diff}'
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] A5 PASS: 7 langs x 2 viewports (320x568, 568x320), 0 leaks, 0 overflow, >=44px, rmDiff=0', flush=True)

            browser.close()
    finally:
        srv.shutdown()

    if preview_path and shots:
        save_collage(shots, preview_path)


if __name__ == '__main__':
    eng = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    run(eng, prev)
