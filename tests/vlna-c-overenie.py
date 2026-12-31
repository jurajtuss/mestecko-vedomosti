"""Sequential Playwright verification of Vlna C (R09: Music School 04 learning + House 06 Piano studio).
Usage:
  python3 tests/vlna-c-overenie.py chromium --preview <path.png> --gif <path.gif>
  python3 tests/vlna-c-overenie.py webkit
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

SK_LEAKS = ['Sprevádzané', 'Vlastná hudobná tvorba', 'Hudobný náčrtník', 'Zazvoniť pre pekáreň', 'Vrátiť pôvodnú hudbu', 'Trénovať v Hudobnej škole']
EN_LEAKS = ['Music Sketchpad', 'My Music Studio', 'Guided', 'Play in town', 'Restore original music', 'Ring for the bakery', 'Practice in Music School']


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def make_save(lang_code='sk', tower=False, sound=False, music=False, veci=None, dom06=None, hudba=None):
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
            'vek': 7,
            'rocnik': 1,
        },
        'odpovedK02': None,
        'cakajuce': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'posledne': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'priebeh': p,
    }


def open_scene(browser, base, save, reduced=False, size=(390, 844), dpr=2, track_audio=False):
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
    init = f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """
    if track_audio:
        init += """
          window.__hudbaPlayCalls = 0;
          HTMLMediaElement.prototype.play = function() {
            if (this && this.id === 'hudba') window.__hudbaPlayCalls++;
            return Promise.resolve();
          };
        """
    p.add_init_script(init)
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_function(READY)
    p.wait_for_timeout(220)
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
    cw, ch, pad, head = 540, 420, 14, 34
    canvas = Image.new('RGB', (cw * 2 + pad * 3, ch * 2 + pad * 3 + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    f_title = font_for(17)
    f_lbl = font_for(14)
    draw.text((pad, 9), 'Vlna C (R09) · Hudobná škola 04 + Domáce štúdio na Pianíne 06 (emulácia)', fill=(23, 60, 57), font=f_title)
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

            # 1a. Early access WITHOUT obyvacka-08: school has 3 tabs ONLY, Home Studio locked
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=False, veci=[]))
            p.locator('#otvor-pokrok').click()
            p.wait_for_selector('[data-pokrok-hudba="1"]')
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            tabs = p.evaluate("() => [...document.querySelectorAll('[data-hudba-tab]')].map(b => b.dataset.hudbaTab)")
            assert tabs == ['guided', 'challenge', 'bakery'], tabs
            assert p.locator('[data-hudba-tab="free"]').count() == 0
            assert p.locator('[data-studio-locked="1"]').count() == 1
            assert p.evaluate('() => MestoHudobnaSkola.openStudio()') is False
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 1a PASS: School has 3 learning tabs only, studio locked without obyvacka-08', flush=True)

            # 1b. Early access WITH obyvacka-08 (no 04): guided pomala + rests -> bridge to Home Studio + Piano entry
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=False, veci=['obyvacka-08']))
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            tpl_ids = p.evaluate("() => [...document.querySelectorAll('[data-template-id]')].map(b => b.dataset.templateId)")
            assert tpl_ids == ['vesela', 'pomala', 'stredna', 'rychla', 'smutna', 'divoka'], tpl_ids
            p.locator('[data-template-id="pomala"]').click()
            p.wait_for_timeout(120)
            p.locator('[data-guide-more-toggle="1"]').click()
            p.wait_for_timeout(80)
            assert '1/625' in p.locator('[data-guide-variant="1"]').inner_text()
            p.locator('[data-guide-part="3"]').click()
            p.wait_for_timeout(80)
            v_after_part = p.locator('[data-guide-variant="1"]').inner_text()
            assert '1/625' not in v_after_part, v_after_part
            p.locator('[data-guide-shuffle="1"]').click()
            p.wait_for_timeout(80)
            v_after_shuffle = p.locator('[data-guide-variant="1"]').inner_text()
            assert v_after_shuffle != v_after_part, (v_after_part, v_after_shuffle)
            # Switch back to canonical pomala (#1/625) for screenshot & step-by-step rest test
            p.locator('[data-template-id="pomala"]').click()
            p.wait_for_timeout(120)
            p.evaluate("() => { const d = document.querySelector('dialog[data-hudba-skola=\"1\"]'); if (d) d.scrollTop = 0; }")
            if preview_path:
                shots.append(('1. Hudobná škola · 6 druhov × 5⁴ = 3 750 melódií', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            expected_pomala = [0, -1, 2, -1, 3, 2, 0, -1]
            for i, target in enumerate(expected_pomala):
                if target == -1:
                    p.locator('[data-guide-rest="1"]').click()
                else:
                    p.locator(f'[data-cell="{i}:{target}"][data-guide-target="1"]').click()
            p.wait_for_selector('[data-guide-done="1"]')
            # Complete a second variation of the same mood via 'Next variation' -> guidedCount must reach 2!
            p.locator('[data-guide-next-var="1"]').click()
            p.wait_for_timeout(100)
            assert '1/625' not in p.locator('[data-guide-variant="1"]').inner_text()
            complete_guided_manual(p)
            p.wait_for_selector('[data-guide-done="1"]')
            p.wait_for_timeout(120)
            # Bridge button takes child directly home to Living Room & opens Home Piano Studio
            p.locator('[data-go-studio="1"]').click()
            p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
            assert p.evaluate("() => document.body.dataset.pohlad") == 'dom'
            assert p.locator('dialog[data-hudba-studio="1"] [data-hudba-tab]').count() == 0, 'Studio must have no tabs'
            assert p.locator('[data-town-locked="1"]').count() == 1
            assert p.locator('[data-use-town="1"]').count() == 0, 'Play in town must stay locked before Bell Tower 04'
            p.locator('[data-tempo-bpm="148"]').click()
            p.locator('[data-cell="0:4"]').click()
            p.locator('[data-save-song="1"]').click()
            p.wait_for_timeout(180)
            st1 = p.evaluate('() => window.readV7().priebeh.hudba')
            assert st1['guidedDone'] == ['pomala'] and st1['guidedCount'] == 2 and st1['useTown'] is False and st1['songs'][0]['bpm'] == 148, st1
            # Test footer link back to Music School, then close
            p.locator('[data-open-school="1"]').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            p.locator('dialog[data-hudba-skola="1"] .zavri').click()

            # Direct entry from Piano (obyvacka-08) in House 06: both Studio + School buttons present
            p.wait_for_function(HOME_READY)
            p.evaluate("i => document.querySelectorAll('#izba-volba button')[i].click()", 0)
            p.wait_for_selector('[data-dom-akcia="item:obyvacka-08"]')
            p.locator('[data-dom-akcia="item:obyvacka-08"]').click()
            p.wait_for_selector('[data-piano-open-studio="1"]')
            p.wait_for_selector('[data-piano-open-school="1"]')
            p.locator('[data-piano-open-studio="1"]').click()
            p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 1b PASS: guided rests -> Home Studio bridge, Piano dual buttons, locked before 04', flush=True)

            # 2. Full flow with Bell Tower 04 + Piano Studio + Play in town + ui.js:745 fix + reload + GIF
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=True, music=True, veci=['obyvacka-08']), track_audio=True)
            p.locator('#ostrov canvas').click(position={'x': 120, 'y': 120})
            p.wait_for_timeout(150)
            p.locator('#mapa-objekt').focus()
            p.wait_for_timeout(120)
            opt_title = p.evaluate("() => { const o = [...document.getElementById('mapa-objekt').options].find(x => x.value === '04'); return o ? o.text : ''; }")
            assert 'Umelecká škola' in opt_title, opt_title
            p.select_option('#mapa-objekt', '04')
            p.locator('#mapa-vyber [type="submit"]').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            complete_guided_manual(p)
            p.wait_for_timeout(180)
            p.locator('[data-go-studio="1"]').click()
            p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
            p.wait_for_selector('[data-use-town="1"]')
            p.locator('[data-use-town="1"]').click()
            p.wait_for_timeout(180)
            p.evaluate("() => { const d = document.querySelector('dialog[data-hudba-studio=\"1\"]'); if (d) d.scrollTop = 0; }")
            p.wait_for_timeout(80)
            if preview_path:
                shots.append(('2. Dom 06 · Pianíno → Vlastná tvorba (bez kariet)', p.locator('dialog[data-hudba-studio="1"]').screenshot()))

            if gif_path:
                p.locator('[data-play-free="1"]').click()
                p.evaluate("() => { const g = document.querySelector('[data-hudba-grid=\"studio\"]'); const d = document.querySelector('dialog[data-hudba-studio=\"1\"]'); if (d && g) d.scrollTop = Math.max(0, g.offsetTop - 92); }")
                frames = []
                dlg = p.locator('dialog[data-hudba-studio="1"]')
                step_ms = int(round(60000 / 118))
                for fi in range(9):
                    if fi > 0:
                        p.wait_for_timeout(int(step_ms * 0.92))
                    raw = dlg.screenshot()
                    fr = Image.open(io.BytesIO(raw)).convert('RGB')
                    fr.thumbnail((420, 680), Image.Resampling.LANCZOS)
                    frames.append(fr)
                Path(gif_path).parent.mkdir(parents=True, exist_ok=True)
                frames[0].save(gif_path, save_all=True, append_images=frames[1:], duration=340, loop=0)
                print(f'Saved GIF: {gif_path} ({len(frames)} frames, {frames[0].width}x{frames[0].height})', flush=True)

            # Close studio -> custom music plays on island, HTML <audio id="hudba"> stays paused!
            p.locator('dialog[data-hudba-studio="1"] .zavri').click()
            p.wait_for_timeout(200)
            # Return to town map and perform trusted gesture
            p.locator('.dok [data-akcia="mesto"], #dom-spat, [data-akcia="mesto"]').first.click()
            p.wait_for_function(READY)
            p.wait_for_timeout(160)
            diag = p.evaluate('() => window.MestoZvukDiag()')
            assert diag['mode'] == 'custom' and diag['playing'] is True and diag['htmlPaused'] is True, diag
            play_before = p.evaluate('() => window.__hudbaPlayCalls')
            p.locator('#ostrov canvas').click(position={'x': 195, 'y': 300})
            p.wait_for_timeout(160)
            play_after = p.evaluate('() => window.__hudbaPlayCalls')
            assert play_after == play_before, f'hudba.mp3 play() called during custom music: {play_before} -> {play_after}'

            # Reload persistence (< 350 B) & restore original music from School (works even without opening Piano!)
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            p.wait_for_timeout(220)
            persisted = p.evaluate('() => ({ h: window.readV7().priebeh.hudba, size: JSON.stringify(window.readV7().priebeh.hudba).length })')
            assert persisted['h']['useTown'] is True and persisted['h']['guidedDone'] == ['vesela'], persisted
            assert persisted['size'] < 350, persisted['size']

            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"] [data-restore-music="1"]')
            p.locator('dialog[data-hudba-skola="1"] [data-restore-music="1"]').click()
            p.wait_for_timeout(160)
            p.locator('dialog[data-hudba-skola="1"] .zavri').click()
            p.wait_for_timeout(160)
            diag2 = p.evaluate('() => window.MestoZvukDiag()')
            assert diag2['mode'] == 'default', diag2
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 2 PASS: Bell Tower 04, Home Studio, custom music, ui.js:745 fix, reload ({persisted["size"]} B), restore', flush=True)

            # 3. Profile isolation (Profile A custom music vs Profile B default music)
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=True, music=True, hudba={
                'v': 1, 'level': 1, 'useTown': True, 'activeId': 's1',
                'songs': [{'id': 's1', 'instrument': 'bell', 'bpm': 124, 'steps': [0, 2, 3, 4, 3, 2, 1, 0]}],
                'guidedDone': ['vesela'], 'challengesDone': 0, 'bakeryJingle': False,
            }))
            iso_b = p.evaluate("""async () => {
              const idA = MestoProfily.list().aktivnyId;
              const created = await MestoProfily.createProfile({ meno: 'TestB', avatar: '🐱', vek: 8, rocnik: 2, jazykRozhrania: 'sk' });
              if (!created.ok) return { ok: false, created };
              return { ok: true, idA, idB: created.id };
            }""")
            assert iso_b['ok'], iso_b
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            p.wait_for_timeout(180)
            b_check = p.evaluate("() => ({ mode: window.MestoZvukDiag().mode, hudba: window.readV7().priebeh.hudba ?? null })")
            assert b_check['mode'] == 'default' and b_check['hudba'] is None, b_check
            p.evaluate("async (idA) => { await MestoProfily.selectProfile(idA); }", iso_b['idA'])
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function(READY)
            p.wait_for_timeout(180)
            a_check = p.evaluate("() => ({ mode: window.MestoZvukDiag().mode, hudba: window.readV7().priebeh.hudba })")
            assert a_check['mode'] == 'custom' and a_check['hudba']['useTown'] is True and a_check['hudba']['songs'][0]['bpm'] == 124, a_check
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 3 PASS: 2-profile isolation preserves custom town music cleanly', flush=True)

            # 4 & 5 & 6. Muted mode: Challenge (compare + ending), Bakery jingle, Parrot sings own song
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True, sound=False, music=False, dom06={
                'level': 1, 'activated': True, 'pets': ['papagaj'], 'firstPet': True,
            }, hudba={
                'v': 1, 'level': 1, 'useTown': False, 'activeId': 's1',
                'songs': [{'id': 's1', 'instrument': 'bell', 'bpm': 112, 'steps': [0, 2, 3, 4, 2, 0, 3, 4]}],
                'guidedDone': ['vesela'], 'challengesDone': 0, 'bakeryJingle': False,
            }))
            before_econ = p.evaluate('() => ({ m: readV7().priebeh.mince, h: readV7().priebeh.hviezdy, d: readV7().priebeh.denneOdmeny.mince })')
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('[data-hudba-tab="challenge"]')
            p.locator('[data-hudba-tab="challenge"]').click()
            p.wait_for_selector('[data-challenge-answer]')
            p.locator('[data-challenge-answer="lower"]').click()
            p.wait_for_selector('[data-challenge-feedback="wrong"]')
            if preview_path:
                shots.append(('3. Hudobná škola · Výzva (bez zvuku)', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            p.locator('[data-challenge-next="1"]').click()
            p.wait_for_selector('[data-challenge-answer="4"]')
            p.locator('[data-challenge-answer="4"]').click()
            p.wait_for_selector('[data-challenge-feedback="ok"]')
            after_econ = p.evaluate('() => ({ m: readV7().priebeh.mince, h: readV7().priebeh.hviezdy, d: readV7().priebeh.denneOdmeny.mince })')
            assert before_econ == after_econ, (before_econ, after_econ)

            p.locator('[data-hudba-tab="bakery"]').click()
            p.wait_for_selector('[data-bakery-submit="1"]')
            assert p.locator('[data-bakery-submit="1"]').is_enabled()
            p.locator('[data-bakery-submit="1"]').click()
            p.wait_for_selector('[data-bakery-done="1"]')
            if preview_path:
                shots.append(('4. Hudobná škola · Zvučka pre pekáreň', p.locator('dialog[data-hudba-skola="1"]').screenshot()))
            assert p.evaluate('() => readV7().priebeh.hudba.bakeryJingle') is True
            p.locator('dialog[data-hudba-skola="1"] .zavri').click()

            p.locator('.dok [data-akcia="moj-dom"]').click()
            p.wait_for_function(HOME_READY)
            p.evaluate("i => document.querySelectorAll('#izba-volba button')[i].click()", 4)
            p.wait_for_selector('[data-dom-akcia="pet:papagaj"]')
            p.locator('[data-dom-akcia="pet:papagaj"]').click()
            p.wait_for_selector('[data-parrot-sing="1"]')
            p.locator('[data-parrot-sing="1"]').click()
            parrot_txt = p.locator('.dom-papagaj-noty').inner_text()
            assert 'vlastnú melódiu' in parrot_txt, parrot_txt
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 4-6 PASS: muted challenge (0 econ drift), bakery jingle, parrot custom melody', flush=True)

            # 7. prefers-reduced-motion: reduce -> rmDiff = 0
            ctx, p, errs = open_scene(browser, base, make_save('sk', tower=True), reduced=True)
            p.locator('#otvor-pokrok').click()
            p.locator('[data-pokrok-hudba="1"] button').click()
            p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
            p.wait_for_timeout(150)
            a = Image.open(io.BytesIO(p.locator('dialog[data-hudba-skola="1"]').screenshot())).convert('RGB')
            p.wait_for_timeout(450)
            b = Image.open(io.BytesIO(p.locator('dialog[data-hudba-skola="1"]').screenshot())).convert('RGB')
            diff = pixel_diff_sum(a, b)
            assert diff == 0, f'rmDiff expected 0, got {diff}'
            assert not errs, errs
            ctx.close()
            print(f'[{engine_name}] Check 7 PASS: reduced-motion rmDiff = 0', flush=True)

            # 8. 7 languages × (320×568 & 568×320) × (3 school tabs + 1 Home Studio) = 56 checks
            checked = 0
            for lang in LANGS:
                for vp in ((320, 568), (568, 320)):
                    ctx, p, errs = open_scene(browser, base, make_save(lang, tower=True, veci=['obyvacka-08']), size=vp, dpr=1)
                    p.locator('#otvor-pokrok').click()
                    p.locator('[data-pokrok-hudba="1"] button').click()
                    p.wait_for_selector('dialog[data-hudba-skola="1"][open]')
                    for view_key in ('guided', 'challenge', 'bakery', 'studio'):
                        if view_key == 'studio':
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
            print(f'[{engine_name}] Check 8 PASS: {checked} layout/touch/i18n checks (7 langs x 2 viewports x [3 school + 1 studio], 0 overflow, >=44px, 0 leaks)', flush=True)

            browser.close()

        if preview_path and len(shots) == 4:
            save_collage(shots, preview_path)
        print(f'VLNA-C {engine_name.upper()} ALL PASS', flush=True)
    finally:
        srv.shutdown()


if __name__ == '__main__':
    eng = sys.argv[1]
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    gif = sys.argv[sys.argv.index('--gif') + 1] if '--gif' in sys.argv else None
    run(eng, prev, gif)
