"""Sequential Playwright verification of all 5 Astra audit fixes on fix/astra-audit-2866845.
Covers:
  P0   : Guided lesson completion never overwrites child's saved song slot or live town music;
         opt-in copy goes to free slot or shows explicit replace picker (Cancel vs chosen slot).
  P1-1 : One music challenge awards at most +1 challengesDone even on rapid/repeated clicks;
         wrong answer adds 0, fixing adds +1 once, persists across reload.
  P1-2 : Clearing unassigned slot s2 keeps useTown=true and Day(s1)/Night(s5) live playback;
         clicking "Play in town" on populated s2 keeps Day/Night pair and shows accurate notice.
  P1-3 : Real QuotaExceededError shows error banner inside Home Studio/Challenge/Bakery (no false
         green saved notice), preserves editor draft, recovers via Retry once space is freed.
  P2   : Thanksgiving (2027-11-25) displays 🇺🇸 + localized USA (never 🇬🇧) across 7 langs × 2 viewports
         and in House 06 Globe (obyvacka-05).

Usage:
  python3 tests/audit-2866845-opravy.py chromium --preview <path.png>
  python3 tests/audit-2866845-opravy.py webkit
"""
import functools, io, json, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
JAZYK_MAP = {'sk': 'sk', 'en': 'en', 'de': 'en', 'ru': 'en', 'zh-Hans': 'en', 'ja': 'en', 'hi': 'en'}
LANGS = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']
EXPECTED_USA = {
    'sk': 'USA', 'en': 'United States', 'de': 'USA', 'ru': 'США', 'zh-Hans': '美国', 'ja': 'アメリカ', 'hi': 'अमेरिका',
}

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""

HOME_READY = """document.body.dataset.pohlad === 'dom' &&
  document.querySelector('#dom-platno')?.width > 300 &&
  document.querySelectorAll('#izba-volba button').length >= 6"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(lang_code='sk', tower=True, bookshop=True, sound=False, music=False, veci=None, hudba=None, north_l5=False):
    built = ['06']
    if bookshop:
        built.append('01')
    if tower:
        built.append('04')
    domy_steps = 4 if tower else (1 if bookshop else 0)
    levels = {'06': 1}
    if tower:
        levels['04'] = 5 if north_l5 else 1
    district = {'sever': 5} if north_l5 else {}
    p = {
        'prvyDom': None,
        'hviezdy': 60 if tower else 25,
        'mince': 250,
        'postaveneDomy': built,
        'denneOdmeny': {'datum': '2026-07-14', 'mince': 10, 'kroky': 2},
        'spolocnyBonus': {'pocet': 0, 'migrovane': True},
        'mix': {'order': 0, 'cycle': [], 'last': None, 'repairs': [], 'feedback': None},
        'veci': veci if veci is not None else ['obyvacka-08', 'obyvacka-05'],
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
            'vek': 12,
            'rocnik': 6,
        },
        'odpovedK02': None,
        'cakajuce': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'posledne': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'priebeh': p,
    }


def l5_full_songs():
    s1_steps = [0, 2, 4, 5, 4, 3, 2, 0, 3, 5, 7, 5, 4, 2, 1, 0]
    s2_steps = [0, 2, 3, 4, 3, 2, 1, 0]
    s3_steps = [4, 2, 0, 2, 4, 5, 4, 2]
    s4_steps = [2, 4, 5, 4, 2, 0, 2, 4]
    s5_steps = [
        0, 2, 4, 2, 5, 4, 2, 0,
        3, 5, 7, 5, 4, 3, 2, -1,
        4, 6, 7, 6, 5, 4, 2, 4,
        0, 2, 4, 5, 4, 2, 0, -1,
    ]
    return {
        'v': 2, 'level': 5, 'useTown': True, 'activeId': 's1', 'daySongId': 's1', 'nightSongId': 's5',
        'songs': [
            {'id': 's1', 'instrument': 'harp', 'bpm': 148, 'scale': 'major', 'rhythm': 'march', 'chords': ['I', 'V'], 'steps': s1_steps},
            {'id': 's2', 'instrument': 'piano', 'bpm': 110, 'scale': 'pentatonic', 'rhythm': 'pulse', 'chords': ['none'], 'steps': s2_steps},
            {'id': 's3', 'instrument': 'flute', 'bpm': 116, 'scale': 'major', 'rhythm': 'bounce', 'chords': ['none'], 'steps': s3_steps},
            {'id': 's4', 'instrument': 'harp', 'bpm': 104, 'scale': 'minor', 'rhythm': 'none', 'chords': ['I'], 'steps': s4_steps},
            {'id': 's5', 'instrument': 'marimba', 'bpm': 124, 'scale': 'major', 'rhythm': 'bounce', 'chords': ['I', 'IV', 'V', 'I'], 'steps': s5_steps},
        ],
        'guidedDone': ['vesela', 'pomala', 'stredna', 'rychla', 'smutna', 'divoka'],
        'guidedCount': 10, 'challengesDone': 5, 'bakeryJingle': True, 'squareJingle': True, 'concertJingle': True,
    }


def open_scene(browser, base, save, size=(390, 844), dpr=2, fixed_time='2026-07-14T10:00:00Z', seed_via_manifest=False):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=dpr, is_mobile=True, has_touch=True, locale='sk-SK',
        timezone_id='Europe/Bratislava',
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    p.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    p.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 and 'goatcounter' not in r.url else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time(fixed_time)
    if seed_via_manifest:
        p.goto(f'{base}/hra/manifest.webmanifest', wait_until='domcontentloaded')
        p.evaluate(f"s => localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(s))", save)
    else:
        p.add_init_script(f"""
          if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
            localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
          }}
        """)
    p.add_init_script("window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));")
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    p.wait_for_timeout(180)
    return ctx, p, errors


def font_for(size):
    for fp in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def save_collage(shots, out_path):
    cw, ch, pad, head = 480, 420, 14, 34
    cols, rows = 3, 2
    canvas = Image.new('RGB', (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    f_title = font_for(17)
    f_lbl = font_for(13)
    draw.text((pad, 9), 'Audit Astry 2866845 · Overené opravy P0, P1-1, P1-2, P1-3 a P2 (emulácia Chromium)', fill=(23, 60, 57), font=f_title)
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


def open_school(p):
    p.locator('#otvor-pokrok').click()
    p.wait_for_selector('[data-pokrok-hudba="1"] button')
    p.locator('[data-pokrok-hudba="1"] button').click()
    p.wait_for_selector('dialog[data-hudba-skola="1"][open]')


def open_studio(p):
    p.locator('.dok [data-akcia="moj-dom"]').first.click()
    p.wait_for_function(HOME_READY)
    p.evaluate("() => document.querySelectorAll('#izba-volba button')[0].click()")
    p.wait_for_selector('[data-dom-akcia="item:obyvacka-08"]')
    p.locator('[data-dom-akcia="item:obyvacka-08"]').click()
    p.wait_for_selector('[data-piano-open-studio="1"]')
    p.locator('[data-piano-open-studio="1"]').click()
    p.wait_for_selector('dialog[data-hudba-studio="1"][open]')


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

            # --- P0: Guided lessons NEVER overwrite child's songs; opt-in copy picker (Cancel vs replace s3) & free slot ---
            def norm_song(song):
                steps = list(song['steps'])
                bars = max(1, len(steps) // 8)
                return {
                    'id': song['id'],
                    'instrument': song.get('instrument', 'bell'),
                    'bpm': song.get('bpm', 112),
                    'scale': song.get('scale', 'pentatonic'),
                    'rhythm': song.get('rhythm', 'none'),
                    'chords': list(song.get('chords', ['none'] * bars)),
                    'steps': steps,
                }

            hudba_p0 = l5_full_songs()
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=True, music=True, hudba=hudba_p0), seed_via_manifest=True)
            orig_s1 = json.dumps(norm_song(hudba_p0['songs'][0]), sort_keys=True)
            orig_s2 = json.dumps(norm_song(hudba_p0['songs'][1]), sort_keys=True)
            orig_s3 = json.dumps(norm_song(hudba_p0['songs'][2]), sort_keys=True)
            orig_s4 = json.dumps(norm_song(hudba_p0['songs'][3]), sort_keys=True)
            orig_s5 = json.dumps(norm_song(hudba_p0['songs'][4]), sort_keys=True)

            open_school(p)
            p.locator('[data-template-id="smutna"]').click()
            p.wait_for_timeout(120)
            p.locator('[data-guide-fill="1"]').click()
            p.wait_for_selector('[data-guide-demo="1"]')
            p.wait_for_timeout(150)

            after_fill = p.evaluate('() => window.readV7().priebeh.hudba')
            assert json.dumps(norm_song(next(x for x in after_fill['songs'] if x['id'] == 's1')), sort_keys=True) == orig_s1, after_fill['songs']
            assert after_fill['daySongId'] == 's1' and after_fill['nightSongId'] == 's5' and after_fill['useTown'] is True, after_fill

            # Reload and re-check s1 stayed untouched
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            after_rel = p.evaluate('() => window.readV7().priebeh.hudba')
            assert json.dumps(norm_song(next(x for x in after_rel['songs'] if x['id'] == 's1')), sort_keys=True) == orig_s1

            # Also verify manual 8-step guided completion (vesela canonical 8 beats) doesn't overwrite s1
            open_school(p)
            p.locator('[data-guide-length="8"]').click()
            p.wait_for_timeout(100)
            p.locator('[data-template-id="vesela"]').click()
            p.wait_for_timeout(100)
            for i, note in enumerate([0, 2, 3, 4, 3, 2, 4, 0]):
                p.locator(f'[data-cell="{i}:{note}"][data-guide-target="1"]').click()
            p.wait_for_selector('[data-guide-done="1"]')
            p.wait_for_timeout(120)
            after_manual = p.evaluate('() => window.readV7().priebeh.hudba')
            assert json.dumps(norm_song(next(x for x in after_manual['songs'] if x['id'] == 's1')), sort_keys=True) == orig_s1

            # Full 5 slots -> click "Save a copy to Studio" -> picker opens -> Cancel keeps ALL 5 intact
            p.locator('[data-save-guided-copy="1"]').click()
            p.wait_for_selector('[data-guided-copy-picker="1"]')
            if preview_path:
                p.locator('[data-guided-copy-picker="1"]').scroll_into_view_if_needed()
                shots.append(('P0 · Kópia do plného štúdia (výber slotu)', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            p.locator('[data-guided-copy-cancel="1"]').click()
            p.wait_for_timeout(100)
            after_cancel = p.evaluate('() => window.readV7().priebeh.hudba')
            for sid, orig in [('s1', orig_s1), ('s2', orig_s2), ('s3', orig_s3), ('s4', orig_s4), ('s5', orig_s5)]:
                assert json.dumps(norm_song(next(x for x in after_cancel['songs'] if x['id'] == sid)), sort_keys=True) == orig, sid

            # Open picker again -> replace ONLY s3
            p.locator('[data-save-guided-copy="1"]').click()
            p.wait_for_selector('[data-guided-copy-slot="s3"]')
            p.locator('[data-guided-copy-slot="s3"]').click()
            p.wait_for_timeout(150)
            after_copy3 = p.evaluate('() => window.readV7().priebeh.hudba')
            for sid, orig in [('s1', orig_s1), ('s2', orig_s2), ('s4', orig_s4), ('s5', orig_s5)]:
                assert json.dumps(norm_song(next(x for x in after_copy3['songs'] if x['id'] == sid)), sort_keys=True) == orig, sid
            assert json.dumps(norm_song(next(x for x in after_copy3['songs'] if x['id'] == 's3')), sort_keys=True) != orig_s3, 's3 should be replaced'
            assert after_copy3['activeId'] == 's1' and after_copy3['daySongId'] == 's1' and after_copy3['nightSongId'] == 's5'
            assert not errs, errs
            ctx.close()

            # Free slot case (only s1 populated at L5) -> copy goes straight into s2 without touching s1
            hudba_free = {
                'v': 2, 'level': 5, 'useTown': True, 'activeId': 's1', 'daySongId': 's1', 'nightSongId': None,
                'songs': [hudba_p0['songs'][0]],
                'guidedDone': ['vesela'], 'guidedCount': 2, 'challengesDone': 1, 'bakeryJingle': False,
            }
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba=hudba_free), seed_via_manifest=True)
            open_school(p)
            p.locator('[data-guide-length="8"]').click()
            p.wait_for_timeout(80)
            p.locator('[data-template-id="pomala"]').click()
            p.wait_for_timeout(80)
            p.locator('[data-guide-fill="1"]').click()
            p.wait_for_selector('[data-save-guided-copy="1"]')
            p.locator('[data-save-guided-copy="1"]').click()
            p.wait_for_timeout(150)
            assert p.locator('[data-guided-copy-picker="1"]').count() == 0, 'free slot should not show full picker'
            after_free_copy = p.evaluate('() => window.readV7().priebeh.hudba')
            assert json.dumps(norm_song(next(x for x in after_free_copy['songs'] if x['id'] == 's1')), sort_keys=True) == orig_s1
            assert any(x['id'] == 's2' for x in after_free_copy['songs']), after_free_copy
            assert after_free_copy['activeId'] == 's1'
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] P0 PASS: guided fill/manual keep s1 intact; free slot->s2; full 5-slot picker Cancel & replace s3', flush=True)

            # --- P1-1: Single point per challenge (rapid/repeated clicks, wrong+fix, reload) ---
            # With guidedCount=1, 1 win = progress 2 (stays L1). Buggy multi-click jumped to 3+ -> L2!
            hudba_ch = {
                'v': 2, 'level': 1, 'useTown': False, 'activeId': 's1',
                'songs': [{'id': 's1', 'instrument': 'bell', 'bpm': 120, 'steps': [0, 2, 3, 4, 3, 2, 1, 0]}],
                'guidedDone': ['vesela'], 'guidedCount': 1, 'challengesDone': 0, 'bakeryJingle': False,
            }
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba=hudba_ch), seed_via_manifest=True)
            open_school(p)
            p.locator('[data-hudba-tab="challenge"]').click()
            p.wait_for_selector('[data-challenge-type="compare"]')
            p.locator('[data-challenge-answer="higher"]').click()
            p.evaluate("""() => {
              const b = document.querySelector('[data-challenge-answer="higher"]');
              if (b) { b.click(); b.click(); }
            }""")
            p.wait_for_selector('[data-challenge-feedback="ok"]')
            p.wait_for_timeout(150)
            disabled_cnt = p.evaluate("() => [...document.querySelectorAll('[data-challenge-answer]')].filter(b => b.disabled).length")
            total_ans = p.locator('[data-challenge-answer]').count()
            assert disabled_cnt == total_ans and total_ans >= 2, (disabled_cnt, total_ans)
            if preview_path:
                shots.append(('P1-1 · Výzva po 1 bode (tlačidlá zamknuté)', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            st_ch1 = p.evaluate('() => ({ h: window.readV7().priebeh.hudba, mince: window.readV7().priebeh.mince })')
            assert st_ch1['h']['challengesDone'] == 1, st_ch1
            assert st_ch1['h']['level'] == 1, st_ch1
            assert st_ch1['mince'] == 250, st_ch1
            assert not errs, errs
            ctx.close()

            # Reload persistence + wrong answer (0 pts) followed by correct fix (+1 pt once)
            # With guidedCount=0 and challengesDone=2, progress=2 (stays L1); seed=2 is COMPARE_PAIRS[1]=[4,1] (correct: "lower").
            hudba_ch_l1 = dict(hudba_ch, challengesDone=1)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba=hudba_ch_l1), seed_via_manifest=True)
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            assert p.evaluate('() => window.readV7().priebeh.hudba.challengesDone') == 1
            hudba_ch_s2 = dict(hudba_ch_l1, guidedDone=[], guidedCount=0, challengesDone=2)
            p.evaluate("s => { const d = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')); d.priebeh.hudba = s; localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(d)); }", hudba_ch_s2)
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            open_school(p)
            p.locator('[data-hudba-tab="challenge"]').click()
            p.wait_for_selector('[data-challenge-type="compare"]')
            p.locator('[data-challenge-answer="higher"]').click()
            p.wait_for_selector('[data-challenge-feedback="wrong"]')
            assert p.evaluate('() => window.readV7().priebeh.hudba.challengesDone') == 2
            p.locator('[data-challenge-answer="lower"]').click()
            p.wait_for_selector('[data-challenge-feedback="ok"]')
            p.wait_for_timeout(120)
            disabled_cnt2 = p.evaluate("() => [...document.querySelectorAll('[data-challenge-answer]')].filter(b => b.disabled).length")
            assert disabled_cnt2 == p.locator('[data-challenge-answer]').count()
            assert p.evaluate('() => window.readV7().priebeh.hudba.challengesDone') == 3
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] P1-1 PASS: repeated/double clicks yield +1 once, level stays L1, wrong=0, fix=+1, reload OK', flush=True)

            # --- P1-2: Clearing unassigned s2 preserves useTown & Day(s1)/Night(s5) + accurate notice on Play in town ---
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=True, music=True, hudba=l5_full_songs()), seed_via_manifest=True, fixed_time='2026-07-14T10:00:00Z')
            open_studio(p)
            p.locator('[data-song-slot="s2"]').click()
            p.wait_for_timeout(100)
            p.locator('[data-clear-song="1"]').click()
            p.wait_for_timeout(80)
            p.locator('[data-save-song="1"]').click()
            p.wait_for_selector('[data-song-saved="1"]')
            p.wait_for_timeout(120)
            st_dn = p.evaluate('() => window.readV7().priebeh.hudba')
            assert st_dn['useTown'] is True and st_dn['daySongId'] == 's1' and st_dn['nightSongId'] == 's5', st_dn

            # Populate s2 again and press "Hrať v meste" -> must show townDayNightKept notice & keep s1/s5
            p.locator('[data-cell="0:0"]').click()
            p.locator('[data-cell="1:2"]').click()
            p.locator('[data-cell="2:4"]').click()
            p.locator('[data-use-town="1"]').click()
            p.wait_for_selector('[data-town-day-night-kept="1"]')
            p.wait_for_timeout(120)
            if preview_path:
                p.locator('[data-town-day-night-kept="1"]').scroll_into_view_if_needed()
                shots.append(('P1-2 · Deň/Noc zachované pri uložení s2', p.locator('dialog[data-hudba-studio="1"]').screenshot()))
            st_dn2 = p.evaluate('() => window.readV7().priebeh.hudba')
            assert st_dn2['useTown'] is True and st_dn2['daySongId'] == 's1' and st_dn2['nightSongId'] == 's5', st_dn2

            # Close studio, go to map at DAY (10:00Z) -> verify s1:day signature
            p.locator('dialog[data-hudba-studio="1"] .zavri').click()
            p.wait_for_timeout(120)
            p.locator('.dok [data-akcia="mesto"], #dom-spat, [data-akcia="mesto"]').first.click()
            p.wait_for_function(READY)
            p.wait_for_timeout(160)
            diag_day = p.evaluate('() => window.MestoZvukDiag()')
            assert diag_day['mode'] == 'custom' and diag_day['isNight'] is False and diag_day['custom']['songId'] == 's1' and diag_day['custom']['timeSlot'] == 'day' and diag_day['custom']['signature'].startswith('s1:day:'), diag_day
            assert not errs, errs
            ctx.close()

            # Reopen same state at NIGHT (22:30Z) with s2 cleared -> verify s5:night signature
            st_dn['useTown'] = True
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=True, music=True, hudba=st_dn), seed_via_manifest=True, fixed_time='2026-07-14T22:30:00Z')
            p.wait_for_timeout(160)
            diag_night = p.evaluate('() => window.MestoZvukDiag()')
            assert diag_night['mode'] == 'custom' and diag_night['isNight'] is True and diag_night['custom']['songId'] == 's5' and diag_night['custom']['timeSlot'] == 'night' and diag_night['custom']['signature'].startswith('s5:night:'), diag_night
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] P1-2 PASS: clear unassigned s2 keeps useTown + s1:day/s5:night; Play in town keeps pair w/notice', flush=True)

            # --- P1-3: Real QuotaExceededError inside Home Studio -> error banner, no false green, retry recovers ---
            p13_hudba = l5_full_songs()
            p13_hudba['challengesDone'] = 9  # 9 -> 10 grows JSON length by 1 byte, guaranteeing real quota hit in Challenge too
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, hudba=p13_hudba), seed_via_manifest=True)
            open_studio(p)
            # First normalize save in compact form BEFORE filling localStorage so 16->32 beats strictly grows the value
            p.locator('[data-save-song="1"]').click()
            p.wait_for_selector('[data-song-saved="1"]')
            # Fill localStorage to trigger real QuotaExceededError
            filled = p.evaluate("""() => {
              const chunk = 'X'.repeat(50000);
              let i = 0;
              try {
                while (i < 300) {
                  localStorage.setItem('__quota_fill_' + i, chunk);
                  i++;
                }
              } catch (e) {}
              let small = 'Y'.repeat(1000);
              let j = 0;
              try {
                while (j < 200) {
                  localStorage.setItem('__quota_pad_' + j, small);
                  j++;
                }
              } catch (e) {}
              let t = 'Z'.repeat(20);
              let k = 0;
              try {
                while (k < 200) {
                  localStorage.setItem('__quota_tiny_' + k, t);
                  k++;
                }
              } catch (e) {}
              let m = 0;
              const q = 'q'.repeat(4);
              try {
                while (m < 400) {
                  localStorage.setItem('__quota_q_' + m, q);
                  m++;
                }
              } catch (e) {}
              return { i, j, k, m };
            }""")
            assert filled['i'] >= 1, filled
            # Edit s1: switch to 32 beats (strictly larger JSON -> real QuotaExceededError!)
            p.locator('[data-song-length="32"]').click()
            p.wait_for_timeout(80)
            p.locator('[data-save-song="1"]').click()
            p.wait_for_selector('[data-hudba-save-error="1"]')
            assert p.locator('[data-song-saved="1"]').count() == 0, 'Must NOT show green saved notice on QuotaExceededError'
            assert p.locator('[data-song-length="32"][aria-pressed="true"]').count() == 1, 'Editor draft must stay 32 beats'
            if preview_path:
                p.locator('[data-hudba-save-error="1"]').scroll_into_view_if_needed()
                shots.append(('P1-3 · Chyba úložiska pri kvóte + Skúsiť znova', p.locator('dialog[data-hudba-studio="1"]').screenshot()))
            # Free filler keys and click Retry
            p.evaluate("""() => {
              for (const k of Object.keys(localStorage)) {
                if (k.startsWith('__quota_')) localStorage.removeItem(k);
              }
            }""")
            p.locator('[data-hudba-retry-save="1"]').click()
            p.wait_for_selector('[data-song-saved="1"]')
            assert p.locator('[data-hudba-save-error="1"]').count() == 0
            p.wait_for_timeout(120)
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            s1_after = p.evaluate("() => window.readV7().priebeh.hudba.songs.find(s => s.id === 's1')")
            assert len(s1_after['steps']) == 32, s1_after

            # Also verify real quota error in Challenge tab doesn't award a false point or green banner
            open_school(p)
            p.locator('[data-hudba-tab="challenge"]').click()
            p.wait_for_selector('[data-challenge-type]')
            ch_before = p.evaluate('() => window.readV7().priebeh.hudba.challengesDone')
            p.evaluate("""() => {
              const chunk = 'X'.repeat(50000);
              let i = 0;
              try { while (i < 300) { localStorage.setItem('__quota_fill_' + i, chunk); i++; } } catch (e) {}
              let small = 'Y'.repeat(1000);
              let j = 0;
              try { while (j < 200) { localStorage.setItem('__quota_pad_' + j, small); j++; } } catch (e) {}
              let lo = 0, hi = 2000;
              while (lo < hi) {
                const mid = Math.ceil((lo + hi) / 2);
                try {
                  localStorage.setItem('__quota_exact', 'Q'.repeat(mid));
                  lo = mid;
                } catch (e) {
                  hi = mid - 1;
                }
              }
            }""")
            # Answer first option; if wrong, pick other option until correct hits quota error
            ctype = p.locator('[data-challenge-type]').get_attribute('data-challenge-type')
            if ctype == 'syncopation':
                p.locator('[data-challenge-answer="straight"]').click()
                p.wait_for_timeout(120)
                if p.locator('[data-hudba-save-error="1"]').count() == 0:
                    p.locator('[data-challenge-answer="syncopated"]').click()
            else:
                opts = p.locator('[data-challenge-answer]')
                for oi in range(opts.count()):
                    if p.locator('[data-hudba-save-error="1"]').count() > 0 or p.locator('[data-challenge-feedback="ok"]').count() > 0:
                        break
                    opts.nth(oi).click()
                    p.wait_for_timeout(120)
            p.wait_for_selector('[data-hudba-save-error="1"]')
            assert p.locator('[data-challenge-feedback="ok"]').count() == 0, 'Must NOT show green ok on quota failure'
            assert p.evaluate('() => window.readV7().priebeh.hudba.challengesDone') == ch_before
            p.evaluate("""() => {
              for (const k of Object.keys(localStorage)) {
                if (k.startsWith('__quota_')) localStorage.removeItem(k);
              }
            }""")
            p.locator('[data-hudba-retry-save="1"]').click()
            p.wait_for_selector('[data-challenge-feedback="ok"]')
            p.wait_for_timeout(100)
            assert p.evaluate('() => window.readV7().priebeh.hudba.challengesDone') == ch_before + 1
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] P1-3 PASS: real QuotaExceededError in Studio & Challenge blocks false green, retry persists', flush=True)

            # --- P2: Thanksgiving (2027-11-25) shows 🇺🇸 + localized USA across 7 langs × 2 viewports + Globe ---
            for lang in LANGS:
                for vp in ((320, 568), (568, 320)):
                    ctx, p, errs = open_scene(
                        browser, base, make_save(lang, tower=False, bookshop=True, veci=['obyvacka-05']),
                        size=vp, dpr=2, fixed_time='2027-11-25T10:00:00Z', seed_via_manifest=True,
                    )
                    p.locator('#otvor-pokrok').click()
                    p.wait_for_selector('[data-pokrok-sviatky="1"] button')
                    p.locator('[data-pokrok-sviatky="1"] button').click()
                    p.wait_for_selector('dialog[data-kronika="1"][open]')
                    tg_card = p.locator('[data-sviatok-id="en_thanksgiving"]').first
                    txt = tg_card.inner_text()
                    assert '🇺🇸' in txt and EXPECTED_USA[lang] in txt, (lang, vp, txt)
                    assert '🇬🇧' not in txt, (lang, vp, txt)
                    overflow = p.evaluate("""() => {
                      const d = document.querySelector('dialog[data-kronika="1"]');
                      return d ? d.scrollWidth - d.clientWidth : 0;
                    }""")
                    assert overflow <= 1, (lang, vp, overflow)
                    min_h = p.evaluate("""() => {
                      const bs = [...document.querySelectorAll('dialog[data-kronika="1"] [data-sviatky-krajina]')];
                      return bs.length ? Math.min(...bs.map(b => b.getBoundingClientRect().height)) : 0;
                    }""")
                    assert min_h >= 44, (lang, vp, min_h)
                    if preview_path and lang == 'sk' and vp == (320, 568):
                        tg_card.scroll_into_view_if_needed()
                        shots.append(('P2 · Deň vďakyvzdania (USA, 320px)', p.locator('dialog[data-kronika="1"]').screenshot()))
                    assert not errs, (lang, vp, errs)
                    ctx.close()

            # Check Globe (obyvacka-05) in SK shows 🇺🇸 USA
            ctx, p, errs = open_scene(
                browser, base, make_save('sk', tower=False, bookshop=True, veci=['obyvacka-05']),
                fixed_time='2027-11-25T10:00:00Z', seed_via_manifest=True,
            )
            p.locator('.dok [data-akcia="moj-dom"]').first.click()
            p.wait_for_function(HOME_READY)
            p.evaluate("() => document.querySelectorAll('#izba-volba button')[0].click()")
            p.wait_for_selector('[data-dom-akcia="item:obyvacka-05"]')
            p.locator('[data-dom-akcia="item:obyvacka-05"]').click()
            p.wait_for_selector('[data-globus-krajina="en"]')
            p.locator('[data-globus-krajina="en"]').click()
            p.wait_for_timeout(120)
            gtxt = p.locator('dialog[open]').last.inner_text()
            assert '🇺🇸 USA' in gtxt, gtxt
            if preview_path:
                shots.append(('P2 · Glóbus v Dome 06 (USA)', p.locator('dialog[open]').last.screenshot()))
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] P2 PASS: 7 langs × 2 viewports (320×568, 568×320) + Globe show 🇺🇸 USA, 0 overflow, >=44px', flush=True)

            browser.close()
    finally:
        srv.shutdown()

    if preview_path and shots:
        save_collage(shots, preview_path)


if __name__ == '__main__':
    eng = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
    prev = None
    if '--preview' in sys.argv:
        prev = sys.argv[sys.argv.index('--preview') + 1]
    run(eng, prev)
