"""Comprehensive verification of Player Profiles (MestoProfily) in Chromium & WebKit:
1. Brand-new player onboarding (optional name + avatar + age/grade) creates Profile #1.
2. Reopening app (fresh sessionStorage) ALWAYS opens "Kto dnes hrá?" even with 1 profile.
3. Top-bar switcher (#otvor-profily >= 44 px, 0 overlap) opens picker with "Späť do mesta".
4. Creating Profile #2 (+ Nový profil) isolates language, age, grade, coins & v7 save cleanly.
5. Switching back & forth preserves each child's town with monotonic revizia & 0 data bleed.
6. Pre rodičov -> Profily hráčov supports rename, avatar edit, 2-step delete & last-profile guard.
7. Legacy pre-profile save migrates cleanly on visit 1 -> shows "Kto dnes hrá?" on visit 2.
8. 7-language check + mobile 390x844 & 568x320 layout/overflow audit + visual evidence collage.
"""
import functools, json, os, re, runpy, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))

READY_HRA = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""

SHOT_DIR = Path(os.environ.get('PROFILE_SHOT_DIR', '')) if os.environ.get('PROFILE_SHOT_DIR') else None


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def new_ctx(browser, size=(390, 844)):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=2, is_mobile=True, has_touch=True, locale='sk-SK',
        timezone_id='Europe/Bratislava',
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    p.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    p.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    p.route('https://**/*', lambda r: r.fulfill(body='', content_type='application/javascript'))
    p.clock.set_fixed_time('2026-07-14T10:00:00Z')
    return ctx, p, errors


def solve_parent_gate(p):
    p.locator('#otvor-rodic').click()
    p.wait_for_selector('#rodic-dialog[open]')
    p.evaluate(r"""() => {
      const dlg = document.getElementById('rodic-dialog');
      for (const lb of dlg.querySelectorAll('form label')) {
        const txt = lb.querySelector('span')?.textContent || '';
        const inp = lb.querySelector('input');
        const m = txt.match(/(\d+)\s*([×x*−\-+])\s*(\d+)/);
        if (m && inp) {
          const a = Number(m[1]), op = m[2], b = Number(m[3]);
          const ans = (op === '×' || op === 'x' || op === '*') ? a * b : (op === '+') ? a + b : a - b;
          inp.value = String(ans);
        }
      }
      dlg.querySelector('form button[type="submit"]').click();
    }""")
    p.wait_for_timeout(150)
    not_now = p.locator('#rodic-dialog button', has_text=re.compile(r'Teraz nie|Not now'))
    if not_now.count() > 0:
        not_now.first.click()
    p.wait_for_selector('#rodic-dialog [data-profily-rodic]')


def check_header_no_overlap(p, label):
    info = p.evaluate("""() => {
      const btn = document.getElementById('otvor-profily');
      const clk = document.querySelector('.hlavicka .miestny-cas');
      const wal = document.querySelector('.hlavicka .penazenka');
      const tools = document.querySelector('.nastroje');
      const r = el => el ? el.getBoundingClientRect() : null;
      const br = r(btn), cr = r(clk), wr = r(wal), tr = r(tools);
      const overlap = (a, b) => a && b && a.width > 0 && b.width > 0 &&
        !(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1);
      return {
        btnW: br?.width || 0, btnH: br?.height || 0,
        ovClock: overlap(br, cr), ovWallet: overlap(br, wr),
        ovTools: overlap(wr, tr) || overlap(br, tr),
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    }""")
    assert info['btnW'] >= 43.5 and info['btnH'] >= 43.5, f'{label} btn too small: {info}'
    assert not info['ovClock'] and not info['ovWallet'] and not info['ovTools'], f'{label} header overlap: {info}'
    assert not info['overflowX'], f'{label} horizontal overflow: {info}'


def run_browser(browser, name, base):
    print(f'START {name} {browser.version} PROFILY', flush=True)
    ctx, p, errs = new_ctx(browser, (390, 844))

    # 1. Brand-new player onboarding with optional name + avatar
    p.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p.wait_for_selector('[data-obrazovka="jazyk"]:not([hidden])')
    p.locator('[data-akcia="jazyk-sk"]').click()
    p.wait_for_selector('[data-obrazovka="vek"]:not([hidden])')
    assert p.locator('[data-uvod="vek"]').text_content() == 'Nový profil'
    name_box = p.locator('#meno-hraca').bounding_box()
    assert name_box and name_box['width'] >= 220 and name_box['height'] >= 44, name_box
    p.fill('#meno-hraca', 'Miško')
    p.locator('#uvod-avatary button[data-avatar="🦁"]').click()
    p.fill('#vek', '8')
    p.locator('#vek-form button[type="submit"]').click()
    p.wait_for_function(READY_HRA)

    st1 = p.evaluate("""() => ({
      v7: JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')),
      idx: JSON.parse(localStorage.getItem('mestecko-vedomosti-profily')),
      avatar: document.getElementById('profil-avatar').textContent,
      meno: document.getElementById('profil-meno').textContent,
    })""")
    assert st1['idx']['profily'][0]['meno'] == 'Miško' and st1['idx']['profily'][0]['avatar'] == '🦁'
    assert st1['v7']['nastavenia']['rocnik'] == 3 and st1['avatar'] == '🦁' and st1['meno'] == 'Miško'
    check_header_no_overlap(p, f'{name} portrait onboarding')
    print(f'  [{name}] Krok 1 PASS: Fresh onboarding created Profile #1 (🦁 Miško, 3. roč.) + header OK', flush=True)

    # 2. Fresh session launch ALWAYS shows "Kto dnes hrá?" even with 1 profile
    p.evaluate("sessionStorage.clear()")
    p.reload(wait_until='domcontentloaded')
    p.wait_for_selector('[data-obrazovka="profily"]:not([hidden])')
    assert p.locator('#profily-nadpis').text_content() == 'Kto dnes hrá?'
    assert p.locator('#profily-zoznam .profil-karta').count() == 1
    assert not p.locator('#profily-spat-mesto').is_visible(), 'Back to town should stay hidden on startup launch'
    p.locator('#profily-zoznam .profil-karta').first.click()
    p.wait_for_function(READY_HRA)
    print(f'  [{name}] Krok 2 PASS: Fresh session launch always opens "Kto dnes hrá?" even for 1 profile', flush=True)

    # Give Miško some coins so we can verify 100 % isolation after creating & switching profiles
    p.evaluate("""async () => {
      await navigator.locks.request('mestecko-vedomosti-stav', { mode: 'exclusive' }, () => {
        const s = JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
        s.priebeh.mince = 420;
        s.revizia += 1;
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify(s));
      });
    }""")
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function(READY_HRA)
    assert p.evaluate("JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')).priebeh.mince") == 420

    # 3. Top-bar switcher (#otvor-profily) -> + Nový profil (Ema, 🦉, EN, age 11 -> grade 6)
    p.locator('#otvor-profily').click()
    p.wait_for_selector('[data-obrazovka="profily"]:not([hidden])')
    assert p.locator('#profily-spat-mesto').is_visible(), 'Back to town should be visible when opened from header'
    p.locator('#profily-novy').click()
    p.wait_for_selector('#profily-novy-form:not([hidden])')
    p.fill('#novy-profil-meno', 'Ema')
    p.locator('#novy-profil-avatary button[data-avatar="🦉"]').click()
    p.select_option('#novy-profil-jazyk', 'en')
    p.fill('#novy-profil-vek', '11')
    p.wait_for_function("document.getElementById('novy-profil-rocnik').value === '6'")
    if SHOT_DIR and name == 'chromium':
        p.screenshot(path=str(SHOT_DIR / 'shot_novy_profil.png'))
    with p.expect_navigation(wait_until='domcontentloaded'):
        p.locator('#novy-profil-ulozit').click()
    p.wait_for_function(READY_HRA)

    st_ema = p.evaluate("""() => ({
      lang: document.documentElement.lang,
      v7: JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')),
      idx: JSON.parse(localStorage.getItem('mestecko-vedomosti-profily')),
      avatar: document.getElementById('profil-avatar').textContent,
    })""")
    assert st_ema['lang'] == 'en' and st_ema['v7']['nastavenia']['rocnik'] == 6
    assert (st_ema['v7']['priebeh'].get('mince') or 0) == 0, st_ema
    assert len(st_ema['idx']['profily']) == 2 and st_ema['avatar'] == '🦉'
    assert p.evaluate("platnyHernyStav(JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')), 7)")
    print(f'  [{name}] Krok 3 PASS: Created Profile #2 (🦉 Ema, EN, grade 6, 0 coins) isolated from Miško', flush=True)

    # 4. Reopen app with 2 profiles -> verify both cards, 7-lang localization, landscape fit & switch back to Miško
    p.evaluate("sessionStorage.clear()")
    p.reload(wait_until='domcontentloaded')
    p.wait_for_selector('[data-obrazovka="profily"]:not([hidden])')
    assert p.locator('#profily-zoznam .profil-karta').count() == 2
    l7_ok = p.evaluate("""() => Object.keys(MestoJazyky).every(k => {
      const t = MestoProfilyText.get(k);
      return ['nadpis','podnadpis','novy','rodicTlacidlo','potvrditZmazanie','anoZmazat'].every(
        key => typeof t[key] === 'string' && t[key].length >= 4 && (k === 'en' || t[key] !== MestoProfilyText.get('en')[key])
      );
    })""")
    assert l7_ok, 'Missing 7-language strings in MestoProfilyText'

    # Switch language selector to SK to capture SK "Kto dnes hrá?" screenshot with 2 profiles
    p.select_option('#jazyk', 'sk')
    p.wait_for_function("document.getElementById('profily-nadpis').textContent === 'Kto dnes hrá?'")
    clearance = p.evaluate("""() => {
      const card = document.querySelector('[data-obrazovka="profily"] .uvod-profil-karta').getBoundingClientRect();
      const clk = document.querySelector('.uvod-cas').getBoundingClientRect();
      const tls = document.querySelector('.nastroje').getBoundingClientRect();
      return { cardTop: card.top, clkBottom: clk.bottom, tlsBottom: tls.bottom };
    }""")
    assert clearance['cardTop'] >= clearance['clkBottom'] - 1 and clearance['cardTop'] >= clearance['tlsBottom'] - 1, clearance
    if SHOT_DIR and name == 'chromium':
        p.screenshot(path=str(SHOT_DIR / 'shot_kto_hra_portrait.png'))

    # Check compact landscape 568x320 on "Kto dnes hrá?" — 0 horizontal overflow, no top overlap & >= 44 px cards
    p.set_viewport_size({'width': 568, 'height': 320})
    p.wait_for_timeout(120)
    land = p.evaluate("""() => {
      const card = document.querySelector('[data-obrazovka="profily"] .uvod-profil-karta').getBoundingClientRect();
      const tls = document.querySelector('.nastroje').getBoundingClientRect();
      const cards = [...document.querySelectorAll('#profily-zoznam .profil-karta')].map(c => c.getBoundingClientRect().height);
      return {
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        minCardH: Math.min(...cards),
        cardTop: card.top,
        tlsBottom: tls.bottom,
      };
    }""")
    assert not land['overflowX'] and land['minCardH'] >= 44 and land['cardTop'] >= land['tlsBottom'] - 1, land
    p.set_viewport_size({'width': 390, 'height': 844})
    p.wait_for_timeout(100)

    # Switch back to Miško!
    misko_id = st1['idx']['profily'][0]['id']
    ema_id = st_ema['idx']['aktivnyId']
    with p.expect_navigation(wait_until='domcontentloaded'):
        p.locator(f'#profily-zoznam .profil-karta[data-profil-id="{misko_id}"]').click()
    p.wait_for_function(READY_HRA)
    back = p.evaluate("""() => ({
      lang: document.documentElement.lang,
      v7: JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')),
      avatar: document.getElementById('profil-avatar').textContent,
    })""")
    assert back['lang'] == 'sk' and back['v7']['nastavenia']['rocnik'] == 3
    assert back['v7']['priebeh']['mince'] == 420 and back['avatar'] == '🦁'
    assert back['v7']['revizia'] > st_ema['v7']['revizia']
    if SHOT_DIR and name == 'chromium':
        p.screenshot(path=str(SHOT_DIR / 'shot_hlavicka_hra.png'))
    print(f'  [{name}] Krok 4 PASS: Switch back to Miško restored SK/420 coins/grade 2 + monotonic revizia + 7 langs', flush=True)

    # 5. Pre rodičov -> Profily hráčov: rename Miško -> Michal (🐶), delete Ema with 2-step confirm + last-profile guard
    solve_parent_gate(p)
    p.locator('#rodic-dialog [data-profily-rodic]').click()
    p.wait_for_selector(f'#rodic-dialog [data-profil-riadok="{misko_id}"]')
    if SHOT_DIR and name == 'chromium':
        p.screenshot(path=str(SHOT_DIR / 'shot_rodic_profily.png'))

    # Rename Miško -> Michal + avatar 🐶
    p.locator(f'#rodic-dialog [data-profil-upravit="{misko_id}"]').click()
    p.fill('#rodic-dialog input[type="text"]', 'Michal')
    p.locator('#rodic-dialog .avatar-volba button', has_text='🐶').click()
    p.locator('#rodic-dialog form button[type="submit"]').click()
    p.wait_for_function("document.getElementById('profil-avatar').textContent === '🐶' && document.getElementById('profil-meno').textContent === 'Michal'")

    # 2-step delete Ema
    p.locator(f'#rodic-dialog [data-profil-zmazat="{ema_id}"]').click()
    p.wait_for_selector(f'#rodic-dialog [data-profil-potvrdit-zmazat="{ema_id}"]')
    p.locator(f'#rodic-dialog [data-profil-potvrdit-zmazat="{ema_id}"]').click()
    p.wait_for_function(f"!document.querySelector('#rodic-dialog [data-profil-riadok=\"{ema_id}\"]')")
    after_del = p.evaluate(f"""() => ({{
      idx: JSON.parse(localStorage.getItem('mestecko-vedomosti-profily')),
      emaVault: localStorage.getItem('mestecko-vedomosti-profil-{ema_id}'),
      delBtns: document.querySelectorAll('#rodic-dialog [data-profil-zmazat]').length,
    }})""")
    assert len(after_del['idx']['profily']) == 1 and after_del['idx']['profily'][0]['meno'] == 'Michal'
    assert after_del['emaVault'] is None and after_del['delBtns'] == 0, after_del
    print(f'  [{name}] Krok 5 PASS: Parent rename (🐶 Michal), 2-step delete Ema + vault cleanup + last-profile guard', flush=True)

    assert not errs, errs
    ctx.close()

    # 6. Legacy pre-profile save upgrade (mestecko-vedomosti-stav ONLY -> migrates cleanly on visit 1, picker on visit 2)
    ctx2, p2, errs2 = new_ctx(browser, (390, 844))
    sv = o2k['make_save']('full71', [], False)
    sv['priebeh']['mince'] = 987
    sv['priebeh']['mesto'] = {'meno': 'Staré Mesto', 'farba': None}
    p2.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(sv)}));
      }}
    """)
    p2.goto(f'{base}/hra/index.html', wait_until='domcontentloaded')
    p2.wait_for_function(READY_HRA)
    assert p2.evaluate("JSON.parse(localStorage.getItem('mestecko-vedomosti-stav')).priebeh.mince") == 987
    assert p2.evaluate("JSON.parse(localStorage.getItem('mestecko-vedomosti-profily')).profily[0].meno") == 'Staré Mesto'
    check_header_no_overlap(p2, f'{name} legacy portrait')
    p2.set_viewport_size({'width': 568, 'height': 320})
    p2.wait_for_timeout(120)
    check_header_no_overlap(p2, f'{name} legacy landscape 568x320')

    # Visit 2 (fresh sessionStorage): "Kto dnes hrá?" opens automatically!
    p2.set_viewport_size({'width': 390, 'height': 844})
    p2.evaluate("sessionStorage.clear()")
    p2.reload(wait_until='domcontentloaded')
    p2.wait_for_selector('[data-obrazovka="profily"]:not([hidden])')
    assert 'Staré Mesto' in p2.locator('#profily-zoznam .profil-karta').first.text_content()
    assert not errs2, errs2
    ctx2.close()
    print(f'  [{name}] Krok 6 PASS: Legacy save auto-migrated (987 coins preserved) + picker on visit 2 + 568x320 header OK', flush=True)


def build_collage():
    if not SHOT_DIR:
        return
    files = [
        ('1. Kto dnes hrá? (úvod)', SHOT_DIR / 'shot_kto_hra_portrait.png'),
        ('2. + Nový profil', SHOT_DIR / 'shot_novy_profil.png'),
        ('3. Tlačidlo profilu v hlavičke', SHOT_DIR / 'shot_hlavicka_hra.png'),
        ('4. Pre rodičov → Profily', SHOT_DIR / 'shot_rodic_profily.png'),
    ]
    if not all(f.exists() for _, f in files):
        return
    imgs = [Image.open(f).convert('RGB') for _, f in files]
    tw, th = 390, 844
    pad, cap_h = 20, 36
    canvas = Image.new('RGB', (tw * 4 + pad * 5, th + cap_h + pad * 2), (242, 236, 220))
    draw = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16)
    except Exception:
        font = ImageFont.load_default()
    for idx, ((title, _), im) in enumerate(zip(files, imgs)):
        resized = im.resize((tw, th), Image.Resampling.LANCZOS)
        x = pad + idx * (tw + pad)
        draw.text((x + 8, pad + 6), title, fill=(23, 60, 57), font=font)
        canvas.paste(resized, (x, pad + cap_h))
    out = SHOT_DIR / 'Profily_hracov_nahlad.png'
    canvas.save(out)
    print(f'SAVED COLLAGE {out}', flush=True)


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
    try:
        with sync_playwright() as pw:
            for name in ('chromium', 'webkit'):
                kw = {'executable_path': os.environ['CHROMIUM_PATH']} if name == 'chromium' and os.getenv('CHROMIUM_PATH') else {}
                browser = getattr(pw, name).launch(**kw)
                run_browser(browser, name, base)
                browser.close()
    finally:
        server.shutdown()
    build_collage()
    print('PROFILY ALL PASS', flush=True)


if __name__ == '__main__':
    main()
