"""Sequential Playwright verification of R10b (Vlna C2b: Music School & Home Studio L4-L5).
Usage:
  python3 tests/vlna-c2b-overenie.py chromium --preview <path.png> --gif <path.gif>
  python3 tests/vlna-c2b-overenie.py webkit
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

SK_LEAKS = ['Sprevádzané', 'Vlastná hudobná tvorba', 'Koncert na námestí', 'Denná a Nočná melódia', 'Akord taktu:', 'Pravidelný tep']
EN_LEAKS = ['My Music Studio', 'Town Square Concert', 'Day & Night Melodies', 'Bar chord:', 'Steady pulse', 'Set as night song']


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(lang_code='sk', tower=True, sound=False, music=False, veci=None, hudba=None, north_l5=False):
    built = ['06', '01', '04'] if tower else ['06', '01']
    domy_steps = 4 if tower else 1
    levels = {'06': 1, '04': 5 if north_l5 else 1} if tower else {'06': 1}
    district = {'sever': 5} if north_l5 else {}
    p = {
        'prvyDom': None,
        'hviezdy': 60 if tower else 25,
        'mince': 500 if tower else 250,
        'postaveneDomy': built,
        'denneOdmeny': {'datum': '2026-07-14', 'mince': 10, 'kroky': 2},
        'spolocnyBonus': {'pocet': 0, 'migrovane': True},
        'mix': {'order': 0, 'cycle': [], 'last': None, 'repairs': [], 'feedback': None},
        'veci': veci if veci is not None else ['obyvacka-08'],
        'dom06': {'level': 1, 'activated': False, 'pets': [], 'firstPet': False},
        'vystavba': {
            'steps': {'domy': domy_steps, 'auto': 0, 'tovarne': 0, 'draha': 0, 'stadion': 0},
            'partial': {}, 'district': district, 'levels': levels, 'land': [],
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
            'vek': 13,
            'rocnik': 7,
        },
        'odpovedK02': None,
        'cakajuce': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'posledne': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'priebeh': p,
    }


def open_scene(browser, base, save, reduced=False, size=(390, 844), dpr=2, fixed_time='2026-07-14T10:00:00Z'):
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
    draw.text((pad, 9), 'R10b (Vlna C2b) · Hudobná škola a Domáce štúdio L4–L5 (emulácia)', fill=(23, 60, 57), font=f_title)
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


def l5_hudba():
    return {
        'v': 2, 'level': 5, 'useTown': True, 'activeId': 's1', 'daySongId': 's1', 'nightSongId': 's5',
        'songs': [
            {'id': 's1', 'instrument': 'flute', 'bpm': 112, 'scale': 'major', 'rhythm': 'pulse', 'chords': ['I', 'IV'],
             'steps': [0, 2, 4, 5, 4, 3, 2, 0, 3, 5, 7, 5, 4, 2, 1, 0]},
            {'id': 's5', 'instrument': 'marimba', 'bpm': 124, 'scale': 'major', 'rhythm': 'bounce', 'chords': ['I', 'IV', 'V', 'I'],
             'steps': [
                 0, 2, 4, 2, 5, 4, 2, 0,
                 3, 5, 7, 5, 4, 3, 2, -1,
                 4, 6, 7, 6, 5, 4, 2, 4,
                 0, 2, 4, 5, 4, 2, 0, -1,
             ]},
        ],
        'guidedDone': ['vesela', 'pomala', 'stredna', 'rychla', 'smutna', 'divoka'],
        'guidedCount': 10, 'challengesDone': 5, 'bakeryJingle': True, 'squareJingle': True,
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

            # Check 1: Natural L3 -> L4 unlock (10 tasks + 4 moods, 0 coins)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba={
                'v': 2, 'level': 3, 'useTown': False, 'activeId': 's1',
                'songs': [{'id': 's1', 'instrument': 'flute', 'bpm': 108, 'steps': [0, 2, 4, 3, 2, 1, 2, 0]}],
                'guidedDone': ['vesela', 'pomala', 'stredna'], 'guidedCount': 6, 'challengesDone': 3, 'bakeryJingle': True,
            }))
            coins_before = p.evaluate('() => window.readV7().priebeh.mince')
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            p.locator('[data-template-id="rychla"]').click()
            complete_guided_manual(p)
            p.wait_for_selector('[data-level-up="4"]')
            assert p.locator('[data-music-level]').get_attribute('data-music-level') == '4'
            p.wait_for_selector('[data-guide-instrument="harp"]')
            p.wait_for_selector('[data-bar-chord="I"]')
            assert p.locator('[data-guide-instrument="marimba"]').count() == 0, 'Marimba locked until L5'
            assert p.locator('[data-guide-length="32"]').count() == 0, '32-beat locked until L5'
            assert p.evaluate('() => window.readV7().priebeh.mince') == coins_before
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 1 PASS: natural L3 -> L4 unlock (0 coins), Harp + chords unlocked, L5 locked', flush=True)

            # Check 2: L4 -> L5 unlock (practice AND North district L5)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, north_l5=True))
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            assert p.locator('[data-music-level]').get_attribute('data-music-level') == '5'
            p.locator('[data-guide-length="32"]').click()
            p.locator('[data-guide-scale="major"]').click()
            p.locator('[data-guide-instrument="marimba"]').click()
            p.locator('[data-chord-preset="sunny"]').click()
            p.wait_for_selector('[data-measure-page="3"]')
            p.evaluate("() => { const d = document.querySelector('dialog[data-hudba-skola=\"1\"]'); if (d) d.scrollTop = 0; }")
            if preview_path:
                shots.append(('1. Škola L5 · 32 dôb A–B, Marimba, akordy I–IV–V–I', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 2 PASS: North district L5 grants L5, Marimba + 32-beat A-B + chords', flush=True)

            # Check 3: Home Studio L5 (5 slots, 32-beat A-B marimba + chords, Day/Night auto-switch via mesto:cas, GIF)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=True, music=True, hudba=l5_hudba()), fixed_time='2026-07-14T10:00:00Z')
            p.locator('.dok [data-akcia="moj-dom"]').click()
            p.wait_for_function(HOME_READY)
            p.evaluate("i => document.querySelectorAll('#izba-volba button')[i].click()", 0)
            p.wait_for_selector('[data-dom-akcia="item:obyvacka-08"]')
            p.locator('[data-dom-akcia="item:obyvacka-08"]').click()
            p.wait_for_selector('[data-piano-music-level="5"]')
            p.locator('[data-piano-open-studio="1"]').click()
            p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
            for slot in ('s1', 's2', 's3', 's4', 's5'):
                assert p.locator(f'[data-song-slot="{slot}"]').is_enabled(), slot
            for inst in ('bell', 'piano', 'flute', 'harp', 'marimba'):
                assert p.locator(f'[data-instrument-id="{inst}"]').is_enabled(), inst
            p.locator('[data-song-slot="s5"]').click()
            p.wait_for_timeout(100)
            p.locator('[data-chord-preset="story"]').click()
            p.locator('[data-set-night-song="1"]').click()
            p.wait_for_timeout(120)
            assert 'Skladba 5' in p.locator('[data-day-night-status="1"]').inner_text()
            p.evaluate("() => { const d = document.querySelector('dialog[data-hudba-studio=\"1\"]'); if (d) d.scrollTop = 0; }")
            if preview_path:
                shots.append(('2. Domáce štúdio L5 · 5 skladieb, A1–B2, akordy, Deň/Noc', p.locator('dialog[data-hudba-studio="1"]').screenshot()))

            if gif_path:
                p.locator('[data-tempo-bpm="148"]').click()
                p.locator('[data-play-free="1"]').click()
                frames = []
                dlg = p.locator('dialog[data-hudba-studio="1"]')
                for fi in range(9):
                    if fi > 0:
                        p.wait_for_timeout(460)
                    raw = dlg.screenshot()
                    fr = Image.open(io.BytesIO(raw)).convert('RGB')
                    fr.thumbnail((420, 680), Image.Resampling.LANCZOS)
                    frames.append(fr)
                Path(gif_path).parent.mkdir(parents=True, exist_ok=True)
                frames[0].save(gif_path, save_all=True, append_images=frames[1:], duration=350, loop=0)
                print(f'Saved GIF: {gif_path} ({len(frames)} frames, {frames[0].width}x{frames[0].height})', flush=True)
                p.locator('[data-play-free="1"]').click()

            p.locator('dialog[data-hudba-studio="1"] .zavri').click()
            p.locator('.dok [data-akcia="mesto"], #dom-spat, [data-akcia="mesto"]').first.click()
            p.wait_for_function(READY)
            p.wait_for_timeout(150)

            # Verify DAY song plays at 10:00Z
            diag_day = p.evaluate('() => window.MestoZvukDiag()')
            assert diag_day['mode'] == 'custom' and diag_day['isNight'] is False, diag_day
            assert diag_day['custom']['songId'] == 's1' and diag_day['custom']['instrument'] == 'flute' and diag_day['custom']['timeSlot'] == 'day', diag_day

            # Advance clock to NIGHT (22:30Z) and dispatch mesto:cas -> MUST switch automatically to s5 marimba!
            p.clock.set_fixed_time('2026-07-14T22:30:00Z')
            p.evaluate("() => document.dispatchEvent(new Event('mesto:cas'))")
            p.wait_for_timeout(160)
            diag_night = p.evaluate('() => window.MestoZvukDiag()')
            assert diag_night['mode'] == 'custom' and diag_night['isNight'] is True, diag_night
            assert diag_night['custom']['songId'] == 's5' and diag_night['custom']['instrument'] == 'marimba' and diag_night['custom']['timeSlot'] == 'night' and diag_night['custom']['stepsLen'] == 32, diag_night

            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            sz = p.evaluate('() => JSON.stringify(window.readV7().priebeh.hudba).length')
            assert sz < 1500, f'Expected compact L5 JSON < 1500 B, got {sz}'
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 3 PASS: 5 slots, A-B marimba+chords, Day(s1/flute)->Night(s5/marimba) auto-switch, reload ({sz} B)', flush=True)

            # Check 4: Muted L5 syncopation + chord challenges, Concert commission, rmDiff=0
            ch_l5 = dict(l5_hudba(), challengesDone=0)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=False, music=False, hudba=ch_l5))
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.locator('[data-hudba-tab="challenge"]').click()
            p.wait_for_selector('[data-challenge-type="syncopation"]')
            p.locator('[data-challenge-answer="straight"]').click()
            p.wait_for_selector('[data-challenge-feedback="ok"]')
            p.locator('[data-challenge-next="1"]').click()
            p.wait_for_selector('[data-challenge-type="chord"]')
            if preview_path:
                shots.append(('3. Výzva L4–L5 · Akordy a synkopy (bez zvuku)', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            p.locator('[data-challenge-answer="I"]').click()
            p.wait_for_selector('[data-challenge-feedback="ok"]')

            p.locator('[data-hudba-tab="bakery"]').click()
            p.wait_for_selector('[data-concert-submit="1"]')
            assert p.locator('[data-concert-submit="1"]').is_enabled()
            p.locator('[data-concert-submit="1"]').click()
            p.wait_for_selector('[data-concert-done="1"]')
            if preview_path:
                shots.append(('4. Zákazky L5 · Pekáreň + Námestie + Koncert', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            assert p.evaluate('() => window.readV7().priebeh.hudba.concertJingle') is True
            assert not errs, errs
            ctx.close()

            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba=l5_hudba()), reduced=True)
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
            print(f'[{engine_name}] Check 4 PASS: L5 syncopation + chord challenges, Concert commission, rmDiff=0', flush=True)

            # Check 5: 7 languages × 2 viewports × 4 views = 56 layout/touch/i18n checks at L5
            checked = 0
            for lang in LANGS:
                for vp in ((320, 568), (568, 320)):
                    ctx, p, errs = open_scene(browser, base, make_save(lang, tower=True, veci=['obyvacka-08'], hudba=l5_hudba()), size=vp, dpr=1)
                    p.locator('#otvor-pokrok').click()
                    p.locator('[data-pokrok-hudba="1"] button').click()
                    p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
                    for view_key in ('guided', 'challenge', 'bakery', 'studio'):
                        if view_key == 'guided':
                            p.locator('[data-guide-length="32"]').click()
                            p.locator('[data-guide-scale="major"]').click()
                            p.locator('[data-chord-preset="sunny"]').click()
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
            print(f'[{engine_name}] Check 5 PASS: {checked} layout/touch/i18n checks (7 langs x 2 viewports x L5 32-beat+chords+Day/Night, 0 overflow, >=44px, 0 leaks)', flush=True)

            browser.close()

        if preview_path and len(shots) == 4:
            save_collage(shots, preview_path)
        print(f'VLNA-C2B {engine_name.upper()} ALL PASS', flush=True)
    finally:
        srv.shutdown()


if __name__ == '__main__':
    eng = sys.argv[1]
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    gif = sys.argv[sys.argv.index('--gif') + 1] if '--gif' in sys.argv else None
    run(eng, prev, gif)
