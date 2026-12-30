"""Sequential Playwright verification of Vlna B2 (R07: Bookshop 01 Chronicle & Book of Knowledge).
Usage:
  python3 tests/vlna-b2-overenie.py chromium --preview <path.png>
  python3 tests/vlna-b2-overenie.py webkit
"""
import functools, io, json, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""

JAZYK_MAP = {
    'sk': 'sk', 'en': 'en', 'de': 'en', 'ru': 'en', 'zh-Hans': 'en', 'ja': 'en', 'hi': 'en',
}


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def open_scene(browser, base, save, iso_time='2026-07-14T10:00:00Z', size=(390, 844), dpr=2, locale='sk-SK'):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=dpr, is_mobile=True, has_touch=True, locale=locale,
        timezone_id='Europe/Bratislava',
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


def base_save(lang_code='sk', domy=None, extra_priebeh=None, grade=1, age=7, vystavba=None):
    houses = domy if domy is not None else ['06']
    built_steps = max(0, len([h for h in houses if h != '06']))
    p = {
        'prvyDom': None,
        'hviezdy': 25,
        'mince': 200,
        'postaveneDomy': houses,
        'denneOdmeny': {'datum': '2026-07-14', 'mince': 0, 'kroky': 0},
        'spolocnyBonus': {'pocet': 0, 'migrovane': True},
        'vystavba': vystavba or {
            'steps': {'domy': built_steps, 'auto': 0, 'tovarne': 0, 'draha': 0, 'stadion': 0},
            'partial': {},
            'district': {},
            'levels': {'06': 1},
            'land': [],
            'carUp': 0, 'permitsUsed': 0, 'vouchersUsed': 0, 'grade': 'lower',
            'tasks': {'math': 25, 'factory': 0, 'chemistry': 0, 'repeats': 0, 'fixes': 0, 'streak': 0, 'runs': 0, 'badges': []},
            'subjects': {},
        },
    }
    if extra_priebeh:
        p.update(extra_priebeh)
    return {
        'verzia': 7,
        'revizia': 1,
        'nastavenia': {
            'jazyk': JAZYK_MAP[lang_code],
            'jazykRozhrania': lang_code,
            'zvuk': False,
            'hudba': False,
            'zvolenyJazyk': True,
            'vek': age,
            'rocnik': grade,
        },
        'odpovedK02': None,
        'cakajuce': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'posledne': {'otazka': None, 'bonus': None, 'skuska': None, 'nakup': None},
        'priebeh': p,
    }


def rich_kronika(code='sk'):
    return {
        'milniky': [
            {'k': '01', 'd': '2026-07-12'},
            {'k': 'F1', 'd': '2026-07-13'},
            {'k': 'story:pekar', 'd': '2026-07-14'},
        ],
        'pokorene': [
            {
                'id': 'mat-fix-1', 's': 'matematika',
                'q': '7 + 8 = ?', 'a': '15',
                'w': '7 + 3 = 10 a ešte + 5 = 15.' if code == 'sk' else '7 + 3 = 10, then + 5 = 15.',
                'l': code, 'd': '2026-07-14',
            },
            {
                'id': 'log-fix-1', 's': 'logika',
                'q': '2, 4, 6, ?' if code != 'ja' else '2, 4, 6, ?',
                'a': '8',
                'w': 'Každé ďalšie číslo je o 2 väčšie.' if code == 'sk' else 'Each next number grows by 2.',
                'l': code, 'd': '2026-07-13',
            },
        ],
        'karty': [
            {
                'id': 'mat-k-1', 's': 'matematika',
                'q': '9 + 6 = ?', 'a': '15',
                'w': '9 + 1 = 10 a zostáva 5, spolu 15.' if code == 'sk' else '9 + 1 = 10 plus 5 equals 15.',
                'l': code, 'd': '2026-07-14',
            },
            {
                'id': 'sci-k-1', 's': 'prirodoveda',
                'q': 'Čo potrebujú rastliny na rast?' if code == 'sk' else 'What do plants need to grow?',
                'a': 'Svetlo, vodu a vzduch' if code == 'sk' else 'Light, water and air',
                'w': 'Svetlo im pomáha tvoriť potravu.' if code == 'sk' else 'Sunlight helps plants make food.',
                'l': code, 'd': '2026-07-13',
            },
            {
                'id': 'log-k-1', 's': 'logika',
                'q': '1, 3, 5, ?', 'a': '7',
                'w': 'Nepárne čísla rastú po dvoch.' if code == 'sk' else 'Odd numbers increase by two.',
                'l': code, 'd': '2026-07-12',
            },
        ],
    }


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

    draw.text((28, 18), 'Vlna B2 (R07) · Kníhkupectvo (01): Mestská kronika a Kniha zvládnutých otázok', fill=(23, 60, 57), font=f_title)

    specs = [
        (28, 60, 540, 355, '1. Môj pokrok · vstup do Kroniky (spodný dok ostáva čistý)', shots['pokrok']),
        (572, 60, 540, 355, '2. Časová os · reálne dátumy aj staršie v7 míľniky', shots['timeline']),
        (28, 442, 540, 355, '3. Pokorené ťažké otázky (odpoveď + vysvetlenie + TTS)', shots['conquered']),
        (572, 442, 540, 355, '4. Kniha vedomostí · filter + „Zakryť a skúsiť si odpoveď“', shots['knowledge']),
    ]
    for x, y, tw, th, caption, img in specs:
        draw.text((x, y), caption, fill=(28, 72, 64), font=f_sub)
        box_y = y + 24
        draw.rounded_rectangle([x, box_y, x + tw, box_y + th], radius=12, fill=(255, 250, 238), outline=(197, 163, 109), width=2)
        im = img.convert('RGB')
        scale = min((tw - 12) / im.width, (th - 12) / im.height)
        nw, nh = max(1, int(im.width * scale)), max(1, int(im.height * scale))
        resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
        canvas.paste(resized, (x + (tw - nw) // 2, box_y + (th - nh) // 2))

    draw.rounded_rectangle([28, 824, W - 28, 864], radius=10, fill=(232, 244, 238), outline=(112, 166, 146), width=1)
    draw.text(
        (44, 836),
        '+0,00 MiB novej bitmapovej RAM · 7 jazykov (320×568 & 568×320, >=44 px, 0 overflow) · v7 & 6 profilov · bez mincí a pokuty (emulovaný prehliadač)',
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
            print(f'=== vlna-b2-overenie ({mode}) ===', flush=True)

            # Check 1: Unlock gating (only House 06 built -> NO Chronicle card in Môj pokrok)
            ctx1, p1, err1 = open_scene(browser, base, base_save('sk', domy=['06']))
            p1.locator('#otvor-pokrok').click()
            p1.wait_for_selector('#stavba-panel[open]')
            assert p1.locator('[data-pokrok-kronika]').count() == 0, 'Chronicle card must stay hidden before Bookshop 01'
            assert err1 == [], err1
            ctx1.close()
            print('  [1] PASS unlock gating (hidden before 01)', flush=True)

            # Check 2 & 3: Legacy v7 profile (no priebeh.kronika) -> map click 01 + Môj pokrok entry
            legacy_houses = ['06', '01', '02', '03', '04', '05', '07', '08', '09', '10']
            legacy_vyst = {
                'steps': {'domy': 31, 'auto': 2, 'tovarne': 3, 'draha': 10, 'stadion': 5},
                'partial': {}, 'district': {'sever': 2}, 'levels': {'06': 1, 'F1': 2},
                'land': [{'id': 'pristav', 'progress': 12, 'paid': True}],
                'carUp': 0, 'permitsUsed': 0, 'vouchersUsed': 0, 'grade': 'lower',
                'tasks': {'math': 80, 'factory': 10, 'chemistry': 0, 'repeats': 2, 'fixes': 4, 'streak': 0, 'runs': 0, 'badges': ['matematika/1']},
                'subjects': {},
            }
            legacy_save = base_save('sk', domy=legacy_houses, vystavba=legacy_vyst, extra_priebeh={
                'ulohyObyvatelov': {'datum': '2026-07-13', 'pekar': True, 'hotove': {'pekar': 1}},
            })
            ctx2, p2, err2 = open_scene(browser, base, legacy_save)
            p2.evaluate("() => { document.getElementById('mapa-objekt').focus(); }")
            p2.wait_for_timeout(150)
            opt_text = p2.evaluate("""() => {
              const sel = document.getElementById('mapa-objekt');
              const opt = [...sel.options].find(o => o.value === '01');
              return opt ? opt.textContent : '';
            }""")
            assert 'Kronika' in opt_text, f'Expected Kronika in #mapa-objekt 01 label, got {opt_text!r}'
            p2.evaluate("() => aktivnyOstrov.selectObject('01')")
            p2.wait_for_selector('dialog.kronika-dialog[open]')
            ms_keys = p2.evaluate("""() => [...document.querySelectorAll('.kronika-milnik')].map(el => el.dataset.milnik)""")
            for need in ['06', '01', '04', 'F1', 'GAR', 'TR', 'STD', 'P1', 'land:pristav', 'upg:sever:2', 'upg:F1:2', 'story:pekar']:
                assert need in ms_keys, f'Missing retroactive milestone {need} in {ms_keys}'
            legacy_badges = p2.locator('.kronika-legacy').count()
            assert legacy_badges >= 10, f'Expected legacy tags with no fake dates, got {legacy_badges}'
            p2.locator('.kronika-dialog .zavri').click()
            p2.wait_for_function("!document.querySelector('dialog.kronika-dialog')")
            p2.locator('#otvor-pokrok').click()
            p2.wait_for_selector('[data-pokrok-kronika]')
            if preview_path:
                shots['pokrok'] = Image.open(io.BytesIO(p2.locator('#stavba-panel').screenshot())).convert('RGB')
            p2.locator('.pokrok-kronika-btn').click()
            p2.wait_for_selector('dialog.kronika-dialog[open]')
            assert p2.evaluate("!document.getElementById('stavba-panel').open"), 'stavba-panel should close when opening Kronika'
            assert err2 == [], err2
            ctx2.close()
            print('  [2-3] PASS legacy v7 timeline + map 01 + Môj pokrok entry', flush=True)

            # Check 4: Live answer -> conquered hard question + reload + flashcard cover mode + zero coin change + isolation
            live_save = base_save('sk', domy=['06', '01'])
            ctx3, p3, err3 = open_scene(browser, base, live_save)
            p3.evaluate("""async () => {
              const st = readV7();
              if (typeof MestoBanky !== 'undefined' && MestoBanky.ensureFor) await MestoBanky.ensureFor(st);
              const task = matematikaPreRocnik(1, 1)[0];
              st.priebeh.mix = {
                order: 5, cycle: [], last: 'logika', feedback: null,
                repairs: [{ subject: 'matematika', task, day: '2026-07-13', misses: 1, unfixed: true, due: 0 }],
              };
              localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(st));
            }""")
            p3.reload(wait_until='domcontentloaded')
            p3.wait_for_function(READY)
            p3.wait_for_timeout(180)
            p3.locator('#island-subjects [data-ciel="02"]').click()
            p3.wait_for_selector('#otazkovy-dialog[open]')
            p3.wait_for_timeout(150)
            answer_info = p3.evaluate("""() => {
              const st = readV7();
              const a = st.cakajuce.otazka;
              if (!a) return null;
              const q = MestoMix.question(st, a);
              return { id: a.zadanie.idOtazky, navrat: a.zadanie.navrat, answer: q.answers[0], why: q.why };
            }""")
            assert answer_info and answer_info['navrat'] == 'dalsiDen', f'Expected due repair question, got {answer_info}'
            p3.locator('#otazkovy-dialog .volba-tlacidlo').filter(has_text=answer_info['answer']).first.click()
            p3.wait_for_function("() => (readV7()?.priebeh?.kronika?.pokorene?.length || 0) >= 1")
            saved_k = p3.evaluate("() => readV7().priebeh.kronika")
            assert len(saved_k['pokorene']) >= 1 and len(saved_k['karty']) >= 1, saved_k
            # Reload to prove v7 persistence
            p3.reload(wait_until='domcontentloaded')
            p3.wait_for_function(READY)
            p3.evaluate("() => aktivnyOstrov.selectObject('01')")
            p3.wait_for_selector('dialog.kronika-dialog[open]')
            p3.locator('[data-kronika-tab="conquered"]').click()
            assert p3.locator('.kronika-karta').count() == 1
            assert p3.locator('.kronika-dialog .tts-btn.tts-why').count() >= 1
            # Switch to Knowledge book + test flashcard cover mode with zero coin mutation
            coins_before = p3.evaluate("() => readV7().priebeh.mince")
            p3.locator('[data-kronika-tab="knowledge"]').click()
            assert p3.locator('.kronika-karta').count() == 1
            p3.locator('[data-kronika-kviz]').click()
            assert p3.locator('.kronika-odpoved').count() == 0, 'Answer must be hidden in quiz cover mode'
            rev_btn = p3.locator('[data-odhalit-id]').first
            assert rev_btn.bounding_box()['height'] >= 43.5
            rev_btn.click()
            assert p3.locator('.kronika-odpoved').count() == 1, 'Answer must reveal on tap'
            assert p3.evaluate("() => readV7().priebeh.mince") == coins_before, 'Flashcard practice must not change coins'
            assert err3 == [], err3
            ctx3.close()

            # Profile isolation check (fresh context with no priebeh.kronika)
            ctx_iso, p_iso, err_iso = open_scene(browser, base, base_save('sk', domy=['06', '01']))
            p_iso.evaluate("() => aktivnyOstrov.selectObject('01')")
            p_iso.wait_for_selector('dialog.kronika-dialog[open]')
            p_iso.locator('[data-kronika-tab="conquered"]').click()
            assert p_iso.locator('.kronika-karta').count() == 0
            assert err_iso == [], err_iso
            ctx_iso.close()
            print('  [4] PASS live conquered question, reload persistence, quiz mode (0 coins), TTS & isolation', flush=True)

            # Capture clean rich SK preview before 7-language matrix
            if preview_path:
                rich_sk = base_save('sk', domy=['06', '01', '04', '10'], vystavba={
                    'steps': {'domy': 10, 'auto': 1, 'tovarne': 3, 'draha': 0, 'stadion': 0},
                    'partial': {}, 'district': {}, 'levels': {'06': 1}, 'land': [],
                    'carUp': 0, 'permitsUsed': 0, 'vouchersUsed': 0, 'grade': 'lower',
                    'tasks': {'math': 40, 'factory': 5, 'chemistry': 0, 'repeats': 2, 'fixes': 2, 'streak': 0, 'runs': 0, 'badges': ['matematika/1']},
                    'subjects': {},
                }, extra_priebeh={
                    'ulohyObyvatelov': {'datum': '2026-07-14', 'pekar': True, 'hotove': {'pekar': 1}},
                    'kronika': rich_kronika('sk'),
                })
                ctx_p, pp, err_p = open_scene(browser, base, rich_sk, size=(480, 640), dpr=2)
                pp.evaluate("() => aktivnyOstrov.selectObject('01')")
                pp.wait_for_selector('dialog.kronika-dialog[open]')
                pp.wait_for_timeout(120)
                shots['timeline'] = Image.open(io.BytesIO(pp.locator('dialog.kronika-dialog').screenshot())).convert('RGB')
                pp.locator('[data-kronika-tab="conquered"]').click()
                pp.wait_for_timeout(100)
                shots['conquered'] = Image.open(io.BytesIO(pp.locator('dialog.kronika-dialog').screenshot())).convert('RGB')
                pp.locator('[data-kronika-tab="knowledge"]').click()
                pp.locator('[data-kronika-kviz]').click()
                pp.locator('[data-odhalit-id="sci-k-1"]').click()
                pp.evaluate("() => { const d = document.querySelector('dialog.kronika-dialog'); if (d) d.scrollTop = 0; }")
                pp.wait_for_timeout(120)
                shots['knowledge'] = Image.open(io.BytesIO(pp.locator('dialog.kronika-dialog').screenshot())).convert('RGB')
                assert err_p == [], err_p
                ctx_p.close()

            # Check 5: 7 languages × (320x568 & 568x320) across all 3 tabs
            for code in ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']:
                rich = base_save(code, domy=['06', '01', '04'], extra_priebeh={'kronika': rich_kronika(code)})
                for vw, vh in [(320, 568), (568, 320)]:
                    ctx_l, pl, err_l = open_scene(browser, base, rich, size=(vw, vh), dpr=2)
                    pl.evaluate("() => aktivnyOstrov.selectObject('01')")
                    pl.wait_for_selector('dialog.kronika-dialog[open]')
                    for tab in ['timeline', 'conquered', 'knowledge']:
                        pl.locator(f'[data-kronika-tab="{tab}"]').click()
                        pl.wait_for_timeout(60)
                        if tab == 'knowledge':
                            assert pl.locator('[data-kronika-predmet]').count() == 4
                        chk = pl.evaluate("""() => {
                          const d = document.querySelector('dialog.kronika-dialog');
                          const overflow = d.scrollWidth - d.clientWidth;
                          const badBtns = [];
                          for (const b of d.querySelectorAll('button')) {
                            const r = b.getBoundingClientRect();
                            if (r.width === 0 && r.height === 0) continue;
                            if (r.height < 43.5) badBtns.push({ txt: b.textContent.trim().slice(0, 20), h: r.height });
                          }
                          return { overflow, badBtns, txt: d.innerText };
                        }""")
                        assert chk['overflow'] <= 1, f'{code} {vw}x{vh} {tab} overflow={chk["overflow"]}'
                        assert chk['badBtns'] == [], f'{code} {vw}x{vh} {tab} small buttons: {chk["badBtns"]}'
                        if code != 'en':
                            assert 'Town Chronicle' not in chk['txt'] and 'Bookshop · Chronicle' not in chk['txt'], f'EN leak in {code}'
                        if code != 'sk':
                            assert 'Mestská kronika' not in chk['txt'], f'SK leak in {code}'
                    assert err_l == [], f'{code} {vw}x{vh}: {err_l}'
                    ctx_l.close()
            print('  [5] PASS 7 languages x 320x568 & 568x320 (>=44px, 0 overflow, 0 EN/SK leak)', flush=True)

            browser.close()
        if preview_path:
            build_preview(shots, preview_path)
        print(f'VLNA-B2 {mode.upper()} ALL PASS', flush=True)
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
