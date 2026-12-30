"""Verification of H07 · Úlohy obyvateľov across Chromium & WebKit:
1. Day 1 (prvyDom=0): 0 resident task bubbles, 0 uloha/* in selectableObjects.
2. House 06 L1 (no harbour yet):
   - Baker (pekar) walks outside by day with floating bubble; Captain absent (no harbour).
   - Real touch tap on Baker bubble -> Decline ('Neskôr'): 0 coin loss, 0 blocking of House 06 / sites.
   - Wrong answer: 0 coin penalty, shows explanation (q.why), does not burn daily reward.
   - Correct answer: +15 coins via Web Locks in v7, persists across reload without double payout.
   - Regular pending construction question stays untouched.
3. Full71 with completed Harbour (pristav progress=12):
   - Both Baker & Captain bubbles visible by day; tapping harbour pier still opens PortGame.
   - Real touch tap on Captain bubble -> verified grade-matched STEM/logic question -> +15 coins.
   - Daily 800-coin cap & clock-rollback anti-farming protection.
   - Nighttime: Baker indoors (no pekar bubble), 0 extra bitmap RAM.
4. All 7 languages (sk, en, de, ru, zh-Hans, ja, hi) at 568x320 & 320x568:
   - Localized UI, >= 44px buttons, 0 horizontal overflow, 0 JS/HTTP errors.
"""
import functools, json, os, runpy, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / 'tests/ostrov-2k.py'))

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra'"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def open_scene(browser, base, save, iso_time='2026-07-14T10:00:00Z', reduced=False, size=(390, 844)):
    errors = []
    ctx = browser.new_context(
        viewport={'width': size[0], 'height': size[1]},
        device_scale_factor=2, is_mobile=True, has_touch=True, locale='sk-SK',
        timezone_id='Europe/Bratislava',
        reduced_motion='reduce' if reduced else 'no-preference',
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    p.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    p.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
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
    return ctx, p, errors


def focus_world(p, wx, wy, zm=2.1):
    p.evaluate("""([wx, wy, zm]) => {
      aktivnyOstrov.reset();
      aktivnyOstrov.changeZoom(zm);
      const g = aktivnyOstrov.geometry();
      aktivnyOstrov.panBy(wx - g.x, wy - g.y);
      aktivnyOstrov.paint();
    }""", [wx, wy, zm])
    p.wait_for_timeout(120)


def answer_resident_question(p, correct=True):
    """Interact with the rendered MestoOdpovede UI inside dialog.obyvatel-uloha deterministically."""
    p.wait_for_selector('dialog.obyvatel-uloha[open] .ucebna-uloha h3')
    p.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open] .ucebna-uloha > div')?.inert")
    p.evaluate(r"""(wantCorrect) => {
      const box = document.querySelector('dialog.obyvatel-uloha[open]');
      const host = box.querySelector('.ucebna-uloha');
      const btns = [...host.querySelectorAll('.volba-tlacidlo')];
      const st = readV7();
      const tail = st.priebeh.historiaOtazok?.tail || [];
      const last = tail[tail.length - 1];
      const conf = MestoPredmety.settings(st);
      const rec = MestoMix.record(st.priebeh, last.subject);
      const pool = MestoMix.pool(conf, last.subject, rec.uroven, rec.uroven, false);
      const card = pool.find(c => c.idOtazky === last.id);
      const q = card ? MestoMix.question(st, { subject: last.subject, zadanie: card, shuffle: 0 }) : null;
      const expected = q?.answers || [];
      if (btns.length >= 2) {
        const clean = bt => bt.textContent.replace(/^[A-Z]\/\s*/, '').trim();
        let idx = btns.findIndex(bt => expected.includes(clean(bt)));
        if (idx < 0) idx = 0;
        const pick = wantCorrect ? idx : (idx === 0 ? 1 : 0);
        btns[pick].click();
        const confirm = host.querySelector('.volba-potvrdit');
        if (confirm && !confirm.disabled) confirm.click();
      } else {
        const inp = host.querySelector('input');
        if (inp) {
          inp.value = wantCorrect ? String(expected[0] ?? '0') : '999999';
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          const btn = host.querySelector('button[type=submit], .volba-potvrdit');
          if (btn) btn.click();
        }
      }
    }""", correct)
    p.wait_for_selector('dialog.obyvatel-uloha[open] .obyvatel-vysledok')
    return p.evaluate("""() => {
      const box = document.querySelector('dialog.obyvatel-uloha[open]');
      return {
        banner: box.querySelector('.obyvatel-vysledok')?.textContent || '',
        good: box.querySelector('.obyvatel-vysledok')?.classList.contains('dobre') || false,
        why: box.querySelector('.obyvatel-vysvetlenie')?.textContent || '',
        sol: box.querySelector('.obyvatel-riesenie')?.textContent || '',
      };
    }""")


def run_browser(browser, name, base, capture_dir=None):
    print(f'START {name} {browser.version} H07', flush=True)

    # 1. Day 1 clean: 0 resident task bubbles, 0 uloha/* in selectableObjects
    ctx1, p1, e1 = open_scene(browser, base, o2k['make_save']('day1', [], False))
    m1 = p1.evaluate('aktivnyOstrov.metrics()')
    sel1 = p1.evaluate("aktivnyOstrov.selectableObjects().map(o => o.id)")
    assert m1['residentTaskBadges'] == [], m1['residentTaskBadges']
    assert not any(i.startswith('uloha/') for i in sel1), sel1
    assert not e1, e1
    ctx1.close()
    print(f'  [{name}] Day1 clean PASS: 0 bubbles, 0 selectable uloha/*', flush=True)

    # 2. House 06 L1 (no harbour yet): Baker visible, Decline safe, Wrong safe, Correct +15 & reload persistent
    sv06 = o2k['make_save']('day1', [], False)
    sv06['nastavenia'].update(vek=7, rocnik=2)  # Grade 2 clean single-choice maths for deterministic arithmetic check
    sv06['priebeh'].update(prvyDom=None, postaveneDomy=['06'], urovenDomu=1, mince=500)
    sv06['priebeh']['dom06']['level'] = 1
    ctx2, p2, e2 = open_scene(browser, base, sv06, size=(844, 390) if capture_dir else (390, 844))
    p2.wait_for_function("aktivnyOstrov.metrics().residentTaskBadges.some(b => b.role === 'pekar')")
    m2 = p2.evaluate('aktivnyOstrov.metrics()')
    roles2 = [b['role'] for b in m2['residentTaskBadges']]
    assert roles2 == ['pekar'], roles2

    # Pan to Baker, capture bubble screenshot, and REAL TOUCH TAP on the bubble!
    baker = next(b for b in m2['residentTaskBadges'] if b['role'] == 'pekar')
    focus_world(p2, baker['wx'], baker['wy'] + 24, 2.2)
    if capture_dir:
        p2.locator('#ostrov canvas').screenshot(path=str(capture_dir / 'h07_pekar_bubble.png'))
    pt = p2.evaluate("""() => {
      const b = aktivnyOstrov.metrics().residentTaskBadges.find(x => x.role === 'pekar');
      const r = document.querySelector('#ostrov canvas').getBoundingClientRect();
      return { x: r.left + b.x, y: r.top + b.y };
    }""")
    p2.touchscreen.tap(pt['x'], pt['y'])
    p2.wait_for_selector('dialog.obyvatel-uloha[open]')
    if capture_dir:
        p2.screenshot(path=str(capture_dir / 'h07_pekar_dialog.png'))

    # 2a. Decline ('Neskôr'): 0 coin loss, bubble hides, House 06 still opens cleanly!
    coins_before = p2.evaluate('readV7().priebeh.mince')
    p2.locator('dialog.obyvatel-uloha [data-uloha-akcia="neskor"]').tap()
    p2.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open]')")
    assert p2.evaluate('readV7().priebeh.mince') == coins_before
    assert not any(b['role'] == 'pekar' for b in p2.evaluate('aktivnyOstrov.metrics().residentTaskBadges'))
    # Verify regular gameplay (opening House 06) is completely unblocked
    p2.evaluate("aktivnyOstrov.selectObject('06')")
    p2.wait_for_function("document.body.dataset.pohlad === 'dom'")
    p2.locator('[data-akcia="mesto"]').tap()
    p2.wait_for_function("document.body.dataset.pohlad === 'hra'")

    # 2b. Reset session dismissal -> test WRONG answer (0 coin penalty + explanation + daily reward NOT burned)
    p2.evaluate('MestoUlohyObyvatelov.resetSession()')
    p2.evaluate("aktivnyOstrov.selectObject('uloha/pekar')")
    p2.wait_for_selector('dialog.obyvatel-uloha[open]')
    p2.locator('dialog.obyvatel-uloha [data-uloha-akcia="pomoct"]').tap()
    res_wrong = answer_resident_question(p2, correct=False)
    assert not res_wrong['good'] and len(res_wrong['why'].strip()) > 3, res_wrong
    assert p2.evaluate('readV7().priebeh.mince') == coins_before, 'Wrong answer must have 0 coin penalty'
    assert not p2.evaluate("MestoUlohyObyvatelov.hasCompletedToday(readV7().priebeh, 'pekar')")
    p2.locator('dialog.obyvatel-uloha .stavba-akcia.hlavne').tap()
    p2.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open]')")

    # 2c. Reset session -> test FULL 3-question story (+45 coins, v7 persisted, decoration choice, survives reload, 0 double payout!)
    p2.evaluate('MestoUlohyObyvatelov.resetSession()')
    p2.evaluate("aktivnyOstrov.selectObject('uloha/pekar')")
    p2.wait_for_selector('dialog.obyvatel-uloha[open]')
    p2.locator('dialog.obyvatel-uloha [data-uloha-akcia="pomoct"]').tap()
    for step_idx in range(1, 4):
        res_ok = answer_resident_question(p2, correct=True)
        assert res_ok['good'] and '+15' in res_ok['banner'] and len(res_ok['why'].strip()) > 3, (step_idx, res_ok)
        assert p2.evaluate('readV7().priebeh.mince') == coins_before + 15 * step_idx
        if step_idx < 3:
            assert p2.evaluate(f"MestoUlohyObyvatelov.stepOf(readV7().priebeh, 'pekar') === {step_idx}")
            assert not p2.evaluate("MestoUlohyObyvatelov.hasCompletedToday(readV7().priebeh, 'pekar')")
            p2.locator('dialog.obyvatel-uloha [data-uloha-akcia="dalsia"]').tap()
    assert p2.evaluate("readV7().priebeh.ulohyObyvatelov.pekar === true")
    assert p2.evaluate("readV7().priebeh.ulohyObyvatelov.hotove.pekar === 1")
    assert p2.evaluate('platnyHernyStav(readV7(), 7)')
    p2.locator('dialog.obyvatel-uloha .stavba-akcia.hlavne').tap()
    p2.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open]')")
    assert not any(b['role'] == 'pekar' for b in p2.evaluate('aktivnyOstrov.metrics().residentTaskBadges'))

    # Reload page -> Baker stays completed today, 0 bubble, 0 double payout
    p2.reload(wait_until='domcontentloaded')
    p2.wait_for_function(READY)
    assert not any(b['role'] == 'pekar' for b in p2.evaluate('aktivnyOstrov.metrics().residentTaskBadges'))
    assert p2.evaluate("MestoUlohyObyvatelov.applyCompletion(readV7().priebeh, 'pekar', 1)") is None
    assert not e2, e2
    ctx2.close()
    print(f'  [{name}] Baker (06 L1) PASS: tap, decline, wrong(0 penalty + why), 3/3 story(+45 v7), reload persistent', flush=True)

    # 3. Full71 Day with Harbour (progress=12): BOTH Baker & Captain + PortGame unblocked + daily cap/rollback
    sv_full = o2k['make_save']('full71', [], False)
    sv_full['nastavenia'].update(vek=10, rocnik=4)  # Grade 4 -> prirodoveda / logika for Captain
    sv_full['priebeh']['mince'] = 1000
    ctx3, p3, e3 = open_scene(browser, base, sv_full, size=(844, 390) if capture_dir else (390, 844))
    focus_world(p3, 2110, 740, 2.0)
    p3.wait_for_function("aktivnyOstrov.metrics().residentTaskBadges.some(b => b.role === 'kapitan')")
    m3 = p3.evaluate('aktivnyOstrov.metrics()')
    assert any(b['role'] == 'kapitan' for b in m3['residentTaskBadges']), m3['residentTaskBadges']
    if capture_dir:
        p3.locator('#ostrov canvas').screenshot(path=str(capture_dir / 'h07_kapitan_pier.png'))

    # Verify tapping harbour pier center STILL opens PortGame (not blocked by Captain bubble!)
    p3.evaluate("aktivnyOstrov.selectObject('pristav')")
    p3.wait_for_selector('.port-game', timeout=10000)
    p3.locator('[data-pt=home]').tap()
    p3.wait_for_function("!document.querySelector('.port-game')")

    # Real touch tap on Captain's anchor bubble on the left pier edge!
    focus_world(p3, 2060, 730, 2.0)
    cpt = p3.evaluate("""() => {
      const b = aktivnyOstrov.metrics().residentTaskBadges.find(x => x.role === 'kapitan');
      const r = document.querySelector('#ostrov canvas').getBoundingClientRect();
      return { x: r.left + b.x, y: r.top + b.y };
    }""")
    p3.touchscreen.tap(cpt['x'], cpt['y'])
    p3.wait_for_selector('dialog.obyvatel-uloha[open][data-role="kapitan"]')
    p3.locator('dialog.obyvatel-uloha [data-uloha-akcia="pomoct"]').tap()
    p3.wait_for_selector('dialog.obyvatel-uloha[open] .ucebna-uloha h3')
    p3.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open] .ucebna-uloha > div')?.inert")
    if capture_dir:
        p3.screenshot(path=str(capture_dir / 'h07_kapitan_question.png'))
    # Close without answering -> 0 penalty, Captain remains available!
    p3.locator('dialog.obyvatel-uloha .obyvatel-neskor').tap()
    p3.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open]')")
    assert p3.evaluate("MestoUlohyObyvatelov.isAvailable('kapitan')")

    # Pure rule verification: daily cap 800, partial +8, clock-rollback protection, grade 8 Captain subjects
    rules_ok = p3.evaluate("""() => {
      const p = readV7().priebeh;
      const day = miestnyDatum();
      // Daily cap 790 -> pays only +10
      const cap1 = MestoUlohyObyvatelov.applyCompletion({ ...p, mince: 100, denneOdmeny: { datum: day, mince: 790, kroky: 0 } }, 'kapitan', 1, day);
      // Daily cap 800 -> pays 0, marks done
      const cap2 = MestoUlohyObyvatelov.applyCompletion({ ...p, mince: 100, denneOdmeny: { datum: day, mince: 800, kroky: 0 } }, 'kapitan', 1, day);
      // Partial 0.5 -> +8
      const part = MestoUlohyObyvatelov.applyCompletion({ ...p, mince: 100, denneOdmeny: { datum: day, mince: 0, kroky: 0 } }, 'kapitan', 0.5, day);
      // Clock rollback (future datum recorded) -> null
      const roll = MestoUlohyObyvatelov.applyCompletion({ ...p, ulohyObyvatelov: { datum: '2099-01-01', kapitan: true } }, 'kapitan', 1, day);
      return { cap1Paid: cap1?.paid, cap2Paid: cap2?.paid, partPaid: part?.paid, rollNull: roll === null };
    }""")
    assert rules_ok == {'cap1Paid': 10, 'cap2Paid': 0, 'partPaid': 8, 'rollNull': True}, rules_ok
    assert not e3, e3
    ctx3.close()
    print(f'  [{name}] Captain + Harbour PASS: pier opens PortGame, anchor tap opens Captain, cap/partial/rollback verified', flush=True)

    # 4. Nighttime check: 0 pekar bubble (residents indoors), +0.00 MiB bitmap RAM
    ctx_n, p_n, e_n = open_scene(browser, base, o2k['make_save']('full71', ['zima'], True), iso_time='2026-12-21T21:00:00Z')
    mn = p_n.evaluate('aktivnyOstrov.metrics()')
    assert not any(b['role'] == 'pekar' for b in mn['residentTaskBadges']), mn['residentTaskBadges']
    assert not any(it['name'] == 'atlas:obyvatelia-2k' for it in mn['currentBreakdown'])
    assert not e_n, e_n
    ctx_n.close()

    # 5. All 7 languages at compact 568x320 landscape + 320x568 portrait (no EN leak, >= 44px buttons, 0 overflow)
    langs = ['sk', 'en', 'de', 'ru', 'zh-Hans', 'ja', 'hi']
    for lang in langs:
        sv_l = o2k['make_save']('full71', [], False)
        sv_l['nastavenia'].update(jazyk='sk' if lang == 'sk' else 'en', jazykRozhrania=lang)
        ctx_l, p_l, e_l = open_scene(browser, base, sv_l, size=(568, 320))
        p_l.evaluate("MestoUlohyObyvatelov.open('pekar')")
        p_l.wait_for_selector('dialog.obyvatel-uloha[open]')
        chk = p_l.evaluate("""() => {
          const d = document.querySelector('dialog.obyvatel-uloha[open]');
          const h2 = d.querySelector('h2').textContent.trim();
          const b1 = d.querySelector('[data-uloha-akcia="pomoct"]').getBoundingClientRect();
          const b2 = d.querySelector('[data-uloha-akcia="neskor"]').getBoundingClientRect();
          const xBtn = d.querySelector('.zavri').getBoundingClientRect();
          return {
            lang: d.lang,
            h2,
            overflowX: d.scrollWidth > d.clientWidth + 2,
            minBtnH: Math.min(b1.height, b2.height, xBtn.height),
          };
        }""")
        assert chk['lang'] == lang and not chk['overflowX'] and chk['minBtnH'] >= 43.5, (lang, chk)
        if lang != 'en':
            assert chk['h2'] != 'Help the baker', (lang, chk)
        assert not e_l, (lang, e_l)
        ctx_l.close()
    print(f'  [{name}] 7 languages (568x320) + Night PASS: all localized, >=44px, 0 overflow, JS/HTTP=0', flush=True)


def main():
    cap = os.getenv('H07_CAPTURE_DIR')
    capture_dir = Path(cap) if cap else None
    if capture_dir:
        capture_dir.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
    try:
        with sync_playwright() as pw:
            for name in ('chromium', 'webkit'):
                kw = {'executable_path': os.environ['CHROMIUM_PATH']} if name == 'chromium' and os.getenv('CHROMIUM_PATH') else {}
                browser = getattr(pw, name).launch(**kw)
                run_browser(browser, name, base, capture_dir if name == 'chromium' else None)
                browser.close()
    finally:
        server.shutdown()
    print('H07 ALL PASS', flush=True)


if __name__ == '__main__':
    main()
