"""Sequential Playwright verification of child-friendly UX upgrades B1-B5 + 2.A.
Usage:
  python3 tests/detske-ux-b1-b5.py chromium --preview <path.png>
  python3 tests/detske-ux-b1-b5.py webkit
"""
import functools, io, json, runpy, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
d1b = runpy.run_path(str(ROOT / "tests/vlna-d1b-slavnosti.py"))
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]
READY = d1b["READY"]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def font_for(sz):
    for p in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()


def save_collage(shots, out_path):
    cols, rows = 3, 2
    cw, ch, pad, head = 400, 500, 14, 46
    canvas = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 12), "Detské UX B1–B5 + 2.A · emulovaný prehliadač (nie fyzický telefón)", fill=(23, 60, 57), font=font_for(17))
    fl = font_for(13)
    for i, (label, img) in enumerate(shots[: cols * rows]):
        c, r = i % cols, i // cols
        x = pad + c * (cw + pad)
        y = head + pad + r * (ch + pad)
        draw.rectangle([x, y, x + cw, y + ch], fill=(255, 250, 240), outline=(46, 111, 104), width=2)
        draw.text((x + 8, y + 6), label, fill=(23, 60, 57), font=fl)
        cp = img.copy()
        cp.thumbnail((cw - 12, ch - 34), Image.Resampling.LANCZOS)
        canvas.paste(cp, (x + (cw - cp.width) // 2, y + 28 + (ch - 34 - cp.height) // 2))
    canvas.save(out_path, format="PNG")
    print(f"Saved preview PNG: {out_path} {canvas.size}", flush=True)


def make_music_l5_save(lang="sk"):
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    p = sv["priebeh"]
    p["mince"] = 450
    p["postaveneDomy"] = ["06", "01", "04"]
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "kuchyna-02"]
    p["dom06"] = {"level": 1, "activated": True, "pets": ["rybicky", "psik"], "firstPet": True, "petNames": {}, "treats": 3, "treatStep": 0, "care": {}, "walkPet": None, "paint": {}, "bought": {}, "notice": False}
    p["hudba"] = {
        "v": 2,
        "level": 5,
        "activeSongId": "s1",
        "useTown": True,
        "daySongId": "s1",
        "nightSongId": "s2",
        "songs": [
            {"id": "s1", "steps": [0, 2, 4, 2, 3, 1, 0, -1, 0, 2, 4, 5, 4, 2, 1, 0], "bpm": 112, "instrument": "marimba", "scale": "major", "rhythm": "steady", "chords": ["I", "V"], "length": 16},
            {"id": "s2", "steps": [4, 2, 0, -1, 2, 1, 0, -1], "bpm": 88, "instrument": "harp", "scale": "minor", "rhythm": "none", "chords": ["vi"], "length": 8},
        ],
        "guidedDone": ["vesela", "pomala", "stredna", "rychla", "smutna", "divoka"],
        "guidedCount": 14,
        "challengesDone": 10,
        "bakeryJingle": True,
        "squareJingle": True,
        "concertJingle": True,
    }
    return sv


def run_browser(browser, name, base, preview_path=None):
    print(f"START {name} {browser.version} DETSKE-UX-B1-B5", flush=True)
    shots = []

    # 1. B1 Studio & School on 390x844 and 1280x800
    sv_l5 = make_music_l5_save("sk")
    ctx, p, errs = d2["open_scene"](browser, base, sv_l5, size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoHudobnaSkola.openStudio()") is True
    p.wait_for_selector('[data-hudba-grid="studio"]')
    m_studio = p.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-hudba-studio="1"]');
      const grid = document.querySelector('[data-hudba-grid="studio"]').getBoundingClientRect();
      const save = document.querySelector('[data-save-song="1"]').getBoundingClientRect();
      const play = document.querySelector('[data-play-free="1"]').getBoundingClientRect();
      const cell = document.querySelector('[data-hudba-grid="studio"] .hudba-bunka').getBoundingClientRect();
      const inst = document.querySelector('[data-instrument-id]');
      const rhy = document.querySelector('[data-rhythm-id]');
      const chord = document.querySelector('[data-chord-preset]');
      const dn = document.querySelector('[data-day-night-status]');
      const chips = document.querySelectorAll('.hudba-stav .hudba-odznak').length;
      return {
        overflow: dlg.scrollWidth > dlg.clientWidth + 1,
        gridTop: Math.round(grid.top),
        saveBottom: Math.round(save.bottom),
        playBottom: Math.round(play.bottom),
        cellW: Math.round(cell.width * 10) / 10,
        cellH: Math.round(cell.height * 10) / 10,
        hasControls: Boolean(inst && rhy && chord && dn),
        chips,
      };
    }""")
    print("  B1 studio 390x844:", m_studio, flush=True)
    assert not m_studio["overflow"], m_studio
    assert m_studio["gridTop"] <= 320, f"Studio grid too low: {m_studio}"
    assert m_studio["saveBottom"] <= 780 and m_studio["playBottom"] <= 780, f"Studio Play/Save below fold: {m_studio}"
    assert m_studio["cellW"] >= 36.0 and m_studio["cellH"] >= 44, f"Grid cell too small: {m_studio}"
    assert m_studio["hasControls"], m_studio
    assert m_studio["chips"] <= 2, m_studio
    if preview_path:
        shots.append(("B1 · Domáce štúdio L5 (390×844)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("dialog[data-hudba-studio='1'] .zavri").click()

    # School check
    assert p.evaluate("() => MestoHudobnaSkola.open('guided')") is True
    p.wait_for_selector('[data-hudba-grid="guided"]')
    m_school = p.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-hudba-skola="1"]');
      const chips = [...dlg.querySelectorAll('.hudba-stav .hudba-odznak')].map(e => e.textContent);
      const tabs = [...dlg.querySelectorAll('[data-hudba-tab]')].map(e => e.textContent);
      const hint = dlg.querySelector('[data-guide-hint]');
      const hintTts = Boolean(hint && hint.closest('.hlas-obal, .vysvetlenie-obal') || dlg.querySelector('.hudba-telo [aria-label*="Prečítať"], .hudba-telo button.hlas-tlacidlo, .hudba-telo button[data-tts]'));
      const det = dlg.querySelector('details[data-guide-more]');
      const detOpen = det ? det.open : null;
      const moreTxt = det ? det.innerText : '';
      const compactHead = dlg.querySelector('.hudba-meta-riadok')?.innerText || '';
      return {
        overflow: dlg.scrollWidth > dlg.clientWidth + 1,
        chipCount: chips.length,
        chips,
        tabs,
        hintText: hint ? hint.textContent : '',
        hasTtsBtn: dlg.querySelectorAll('.hudba-telo button').length > 0 && dlg.querySelector('[data-guide-hint]')?.parentElement?.querySelectorAll('button').length >= 1,
        detOpen,
        hasBpmInHead: compactHead.includes('BPM'),
        hasVarInDetails: det ? Boolean(det.querySelector('[data-guide-variant]')) : false,
      };
    }""")
    print("  B1 school 390x844:", m_school, flush=True)
    assert not m_school["overflow"], m_school
    assert m_school["chipCount"] <= 2 and "Hudba · L" in m_school["chips"][0], m_school
    assert m_school["tabs"][0] == "Ukáž mi ako" and m_school["tabs"][2] == "Koncerty", m_school
    assert "blikajúcu bodku" in m_school["hintText"], m_school
    assert m_school["detOpen"] is False and not m_school["hasBpmInHead"] and m_school["hasVarInDetails"], m_school
    assert m_school["hasTtsBtn"], m_school
    p.locator("dialog[data-hudba-skola='1'] .zavri").click()
    assert not errs, f"{name} B1 390 errs: {errs}"
    ctx.close()

    # Desktop 1280x800 2-col Studio
    ctx, p, errs = d2["open_scene"](browser, base, sv_l5, size=(1280, 800), dpr=1)
    assert p.evaluate("() => MestoHudobnaSkola.openStudio()") is True
    p.wait_for_selector('.hudba-nastavenia-sekcia')
    desk = p.evaluate("""() => {
      const dlg = document.querySelector('dialog[data-hudba-studio="1"]').getBoundingClientRect();
      const main = document.querySelector('.hudba-studio-hlavna').getBoundingClientRect();
      const set = document.querySelector('.hudba-nastavenia-sekcia').getBoundingClientRect();
      return { dlgW: Math.round(dlg.width), mainR: Math.round(main.right), setL: Math.round(set.left) };
    }""")
    print("  B1 studio 1280x800:", desk, flush=True)
    assert desk["dlgW"] >= 720 and desk["setL"] >= desk["mainR"] - 2, desk
    assert not errs, f"{name} B1 desk errs: {errs}"
    ctx.close()
    print(f"  B1 PASS ({name})", flush=True)

    # 2. B2 Môj pokrok 2x2 shortcuts + tabs < 810px on 390x844
    ctx, p, errs = d2["open_scene"](browser, base, sv_l5, size=(390, 844), dpr=1)
    p.locator("#otvor-pokrok").click()
    p.wait_for_selector('[data-pokrok-skratky="1"]')
    m_pokrok = p.evaluate("""() => {
      const cards = [...document.querySelectorAll('[data-pokrok-skratky="1"] .pokrok-kronika-karta')].map(c => c.getBoundingClientRect());
      const tabs = document.querySelector('.pokrok-taby').getBoundingClientRect();
      const rTitle = document.querySelector('[data-pokrok-rodic-kviz="1"] strong')?.textContent || '';
      const dlg = document.getElementById('stavba-panel');
      return {
        overflow: dlg.scrollWidth > dlg.clientWidth + 1,
        count: cards.length,
        sameRow: cards.length >= 2 && Math.abs(cards[0].top - cards[1].top) < 8,
        tileW: cards[0] ? Math.round(cards[0].width) : 0,
        tabsTop: Math.round(tabs.top),
        tabsBottom: Math.round(tabs.bottom),
        rTitle,
      };
    }""")
    print("  B2 pokrok 390x844:", m_pokrok, flush=True)
    assert not m_pokrok["overflow"] and m_pokrok["count"] >= 4 and m_pokrok["sameRow"], m_pokrok
    assert m_pokrok["tabsTop"] < 810, f"Tabs too low: {m_pokrok}"
    assert m_pokrok["rTitle"] == "Zahraj sa na učiteľa", m_pokrok
    if preview_path:
        shots.append(("B2 · Môj pokrok 2×2 (390×844)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    assert not errs, f"{name} B2 errs: {errs}"
    ctx.close()
    print(f"  B2 PASS ({name})", flush=True)

    # 3. B3 R12 sticky footer across 4 viewports
    for vp in ((390, 844), (844, 390), (820, 1180), (1280, 800)):
        ctx, p, errs = d2["open_scene"](browser, base, sv_l5, size=vp, dpr=1)
        assert p.evaluate("() => MestoVyskusajRodica.open()") is True
        p.wait_for_selector("[data-rodic-spustit='1']")
        m_r = p.evaluate("""() => {
          const dlg = document.querySelector('dialog.skuska-rodica');
          const start = dlg.querySelector('[data-rodic-spustit="1"]').getBoundingClientRect();
          const rand = dlg.querySelector('[data-rodic-nahodne="1"]').textContent;
          const introTts = dlg.querySelector('.rodic-kviz-telo button.hlas-tlacidlo, .rodic-kviz-telo .vysvetlenie-obal button, .rodic-kviz-telo > :first-child button');
          return {
            overflow: dlg.scrollWidth > dlg.clientWidth + 1,
            startBottom: Math.round(start.bottom),
            vh: window.innerHeight,
            rand,
            hasIntroTts: Boolean(introTts),
          };
        }""")
        assert not m_r["overflow"], f"{name} R12 {vp}: {m_r}"
        assert m_r["startBottom"] <= m_r["vh"], f"{name} R12 {vp} startBtn below fold: {m_r}"
        assert "Vyber mi 3" in m_r["rand"], m_r
        assert m_r["hasIntroTts"], m_r
        if preview_path and vp == (390, 844):
            shots.append(("B3 · Vyskúšaj rodiča (pevná päta)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        assert not errs, f"{name} B3 {vp} errs: {errs}"
        ctx.close()
    print(f"  B3 PASS ({name} · 4 viewports)", flush=True)

    # 4. B4 Kronika 2x2 tabs + Sviatky collapsible + Británia a USA + Festival button height + 2-col landscape
    sv_diwali = d1b["make_save"]("sk", with_plaz=True, coins=250)
    ctx, p, errs = d1b["open_scene"](browser, base, sv_diwali, fixed_time="2026-11-08T10:00:00Z", size=(390, 844), dpr=1)
    assert p.evaluate("() => MestoKronika.open('timeline')") is True
    p.wait_for_selector("[data-kronika-tab='conquered']")
    m_k = p.evaluate("""() => {
      const tabs = [...document.querySelectorAll('[data-kronika-tab]')].map(t => ({txt: t.innerText, r: t.getBoundingClientRect()}));
      return {
        sameRow: tabs.length >= 2 && Math.abs(tabs[0].r.top - tabs[1].r.top) < 8,
        conqText: tabs.find(t => t.txt.includes('Už to viem'))?.txt || '',
      };
    }""")
    assert m_k["sameRow"] and "Už to viem" in m_k["conqText"], m_k
    p.locator("[data-kronika-tab='holidays']").click()
    p.wait_for_selector("[data-sviatky-vsetky='1']")
    m_h = p.evaluate("""() => {
      const dlg = document.querySelector('dialog.kronika-dialog');
      const det = dlg.querySelector('details[data-sviatky-vsetky="1"]');
      const enPill = dlg.querySelector('[data-sviatky-krajina="en"]')?.textContent || '';
      return { detOpen: det.open, scrollH: dlg.scrollHeight, enPill };
    }""")
    print("  B4 holidays default 390x844:", m_h, flush=True)
    assert m_h["detOpen"] is False and m_h["scrollH"] < 1600, m_h
    assert "Británia a USA" in m_h["enPill"], m_h
    if preview_path:
        shots.append(("B4 · Kronika 2×2 + Sviatky (zbalené)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator("[data-sviatky-krajina='ja']").click()
    assert p.locator("[data-sviatok-id]:not([data-sviatok-dnes])").count() == 3
    p.locator("dialog.kronika-dialog .zavri").click()

    # Diwali beach festival 390x844 button height + alert style
    assert p.evaluate("() => MestoSlavnosti.open()") is True
    p.wait_for_selector(".slavnost-patka .slavnost-btn")
    m_f = p.evaluate("""() => {
      const btns = [...document.querySelectorAll('.slavnost-patka .slavnost-btn')].map(b => Math.round(b.getBoundingClientRect().height));
      const tmp = document.createElement('p');
      tmp.className = 'hudba-chyba-ulozenia';
      document.body.append(tmp);
      const bg = getComputedStyle(tmp).backgroundColor;
      tmp.remove();
      return { btns, bg };
    }""")
    print("  B4 festival 390x844:", m_f, flush=True)
    assert all(44 <= h <= 68 for h in m_f["btns"]), f"Festival footer button too tall: {m_f}"
    assert m_f["bg"] == "rgb(255, 241, 237)", f"Alert bg mismatch: {m_f}"
    assert not errs, f"{name} B4 390 errs: {errs}"
    ctx.close()

    # Landscape festival 844x390
    ctx, p, errs = d1b["open_scene"](browser, base, sv_diwali, fixed_time="2026-11-08T10:00:00Z", size=(844, 390), dpr=1)
    assert p.evaluate("() => MestoSlavnosti.open()") is True
    p.wait_for_selector(".slavnost-dvojica")
    m_fl = p.evaluate("""() => {
      const play = document.querySelector('[data-slavnost-play-melody]').getBoundingClientRect();
      const start = document.querySelector('[data-slavnost-start]').getBoundingClientRect();
      return { playL: Math.round(play.left), startL: Math.round(start.left), startB: Math.round(start.bottom) };
    }""")
    print("  B4 festival 844x390:", m_fl, flush=True)
    assert m_fl["startL"] > m_fl["playL"] + 80, f"Expected 2 columns side-by-side: {m_fl}"
    assert m_fl["startB"] <= 385, f"Expected Start button visible without scroll on 844x390: {m_fl}"
    if preview_path:
        shots.append(("B4 · Plážová slávnosť (844×390)", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    assert not errs, f"{name} B4 land errs: {errs}"
    ctx.close()
    print(f"  B4 PASS ({name})", flush=True)

    # 5. B5 + 2.A: Dom 06 badges, verbs, Dom L badge, rmDiff=0, Piano landscape < 380px, TTS on pekar/piano/pet
    ctx, p, errs = d1b["open_scene"](browser, base, sv_l5, size=(390, 844), dpr=1, reduced=True)
    # Character intro TTS
    assert p.evaluate("() => MestoUlohyObyvatelov.open('pekar')") is True
    p.wait_for_selector("dialog.obyvatel-uloha .obyvatel-uvod")
    assert p.evaluate("() => document.querySelector('dialog.obyvatel-uloha .obyvatel-uvod')?.parentElement?.querySelectorAll('button').length >= 1") is True
    p.locator("dialog.obyvatel-uloha .zavri").click()

    # Open Dom 06 Living room
    p.locator('.dok [data-akcia="moj-dom"]').click()
    p.wait_for_function("() => document.body.dataset.pohlad === 'dom' && Number(document.getElementById('dom-platno')?.dataset?.domBadges || 0) >= 2")
    m_dom = p.evaluate("""() => {
      const lvl = document.getElementById('dom-level').textContent;
      const pills = [...document.querySelectorAll('.dom-interakcia-pilulka')].map(e => e.textContent);
      const badges = Number(document.getElementById('dom-platno').dataset.domBadges || 0);
      return { lvl, pills, badges };
    }""")
    print("  B5/2.A Dom 06 390x844:", m_dom, flush=True)
    assert m_dom["lvl"].startswith("🏠 Dom L") and "/44" in m_dom["lvl"], m_dom
    assert m_dom["badges"] >= 3, f"Expected piano+globe+fish badges: {m_dom}"
    assert any("Zahrať" in x for x in m_dom["pills"]) and any("Objaviť" in x for x in m_dom["pills"]), m_dom

    # Reduced-motion rmDiff=0 check on Dom 06 canvas
    c1 = p.locator("#dom-platno").screenshot()
    p.wait_for_timeout(350)
    c2 = p.locator("#dom-platno").screenshot()
    assert c1 == c2, f"{name} Dom 06 rmDiff != 0 under reduced-motion!"
    if preview_path:
        shots.append(("2.A · Dom 06 odznaky + slovesá", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))

    # Direct click on interactive item badge inside #dom-platno (obyvacka-08 or obyvacka-05)
    bpos = p.evaluate("""() => {
      const c = document.getElementById('dom-platno');
      const v = document.getElementById('izba-kresba');
      const room = K16_ART.miestnosti.find(m => m.id === 'obyvacka' && m.uroven === 1);
      const item = room.veci.find(o => o.idUlozenia === 'obyvacka-08');
      const rad = Math.max(18, Math.min(34, Math.round(Math.min(room.sirka, room.vyska) * 0.032)));
      const cx = Math.max(rad + 6, Math.min(room.sirka - rad - 6, item.x + item.w * 0.84));
      const cy = Math.max(rad + 6, Math.min(room.vyska - rad - 6, item.y + Math.max(rad * 0.65, item.h * 0.14)));
      const scale0 = c.getBoundingClientRect().width / c.width;
      if (v.scrollWidth > v.clientWidth) {
        v.scrollLeft = Math.max(0, Math.min(v.scrollWidth - v.clientWidth, cx * scale0 - v.clientWidth / 2));
      }
      const r = c.getBoundingClientRect();
      const scaleX = r.width / c.width, scaleY = r.height / c.height;
      return { x: r.left + cx * scaleX, y: r.top + cy * scaleY };
    }""")
    p.mouse.click(bpos["x"], bpos["y"])
    p.wait_for_selector("dialog.dom-interakcia-dialog[data-dom-interakcia='item:obyvacka-08']")
    p.locator("dialog.dom-interakcia-dialog .zavri").click()
    print("  2.A direct badge click PASS", flush=True)

    # Pet dialog TTS
    p.locator("[data-dom-akcia='pet:rybicky']").click()
    p.wait_for_selector("dialog.dom-interakcia-dialog")
    assert p.evaluate("() => document.querySelector('dialog.dom-interakcia-dialog .kronika-uvod')?.parentElement?.querySelectorAll('button').length >= 1") is True
    p.locator("dialog.dom-interakcia-dialog .zavri").click()
    assert not errs, f"{name} B5 390 errs: {errs}"
    ctx.close()

    # Landscape Piano 844x390
    ctx, p, errs = d2["open_scene"](browser, base, sv_l5, size=(844, 390), dpr=1)
    p.locator('.dok [data-akcia="moj-dom"]').click()
    p.wait_for_selector("[data-dom-akcia='item:obyvacka-08']")
    p.locator("[data-dom-akcia='item:obyvacka-08']").click()
    p.wait_for_selector("[data-piano-open-studio='1']")
    m_p = p.evaluate("""() => {
      const btn = document.querySelector('[data-piano-open-studio="1"]').getBoundingClientRect();
      const tts = document.querySelector('dialog.dom-interakcia-dialog .kronika-uvod')?.parentElement?.querySelectorAll('button').length || 0;
      return { btnBottom: Math.round(btn.bottom), vh: window.innerHeight, tts };
    }""")
    print("  B5 Piano 844x390:", m_p, flush=True)
    assert m_p["btnBottom"] <= 385 and m_p["tts"] >= 1, m_p
    assert not errs, f"{name} B5 piano errs: {errs}"
    ctx.close()
    print(f"  B5 + 2.A PASS ({name})", flush=True)

    # 6. 7-language smoke sweep (no overflow, no legacy labels)
    for lang in LANGS:
        sv_lg = make_music_l5_save(lang)
        ctx, p, errs = d2["open_scene"](browser, base, sv_lg, size=(390, 844), dpr=1)
        assert p.evaluate("() => MestoHudobnaSkola.open('guided')") is True
        txt = p.locator("dialog[data-hudba-skola='1']").inner_text()
        assert "Sprevádzané" not in txt, f"{lang} leaked Sprevádzané"
        p.locator("dialog[data-hudba-skola='1'] .zavri").click()
        p.locator("dialog[data-hudba-skola='1']").wait_for(state="detached")
        assert p.evaluate("() => MestoKronika.open('holidays')") is True
        kronika_dlg = p.locator("dialog[data-kronika='1'][open]")
        kronika_dlg.wait_for(state="visible")
        htxt = kronika_dlg.inner_text()
        assert "Anglický svet" not in htxt and "English world" not in htxt, f"{lang} leaked old EN label"
        kronika_dlg.locator(".zavri").click()
        assert not errs, f"{name} lang {lang} errs: {errs}"
        ctx.close()
    print(f"  7-LANG SMOKE PASS ({name})", flush=True)

    if preview_path and len(shots) == 6:
        save_collage(shots, preview_path)


def main():
    engine_name = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview_path = None
    if "--preview" in sys.argv:
        idx = sys.argv.index("--preview")
        preview_path = sys.argv[idx + 1]
    handler = functools.partial(Quiet, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        with sync_playwright() as pw:
            eng = getattr(pw, engine_name)
            browser = eng.launch(headless=True)
            try:
                run_browser(browser, engine_name, base, preview_path)
            finally:
                browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
