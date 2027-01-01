"""Sequential Playwright regression verification for Balík A (Astra audit 8847479).
Strictly verifies:
  - P0-1: Music Studio frozen snapshot & target-keyed retry queue (saveSong + setDaySong)
  - P0-2: Two-tab 6-profile isolation (Atelier, Music Studio, Lab, Backup Restore, header, switch reload)
  - P1-1 & P1-2: Parent Backup strict durable restore under quota + cross-grade counter/route preservation
  - P1-4: Lab multi-discovery atomic retry (cir_closed + cir_conductor both saved)
  - P1-5: Resident story (pekar) strict durable write & retry (never says doneToday on quota error)
  - P1-7: Art Studio challenge delayed retry never overwrites later challenge feedback
  - P2-3: Draft preservation on delayed retry (Art Studio) + active-slot no-op & zero rev bump (Music Studio)

Usage:
  python3 tests/audit-8847479-balik-a-overenie.py chromium [--preview <path.png>]
  python3 tests/audit-8847479-balik-a-overenie.py webkit
"""
import functools, io, json, re, runpy, sys, tempfile, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
d1b = runpy.run_path(str(ROOT / "tests/vlna-d1b-slavnosti.py"))
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))

READY = "() => document.body.dataset.pohlad === 'hra' && window.aktivnyOstrov && !document.querySelector('[aria-busy=\"true\"]')"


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
    cols, rows = 2, 2
    cw, ch, pad, head = 440, 500, 14, 48
    canvas = Image.new("RGB", (cw * cols + pad * (cols + 1), ch * rows + pad * (rows + 1) + head), (242, 236, 222))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 13), "Balík A · Opravy auditu Astry (8847479) · emulovaný prehliadač", fill=(23, 60, 57), font=font_for(16))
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
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format="PNG")
    print(f"Saved preview PNG: {out_path} {canvas.size}", flush=True)


def make_save(lang="sk", rocnik=2, vek=8, city_name="Mestečko", coins=500, hudba=None):
    built = ["06"] + [f"{i:02d}" for i in range(1, 27) if i != 6]
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    sv["nastavenia"]["rocnik"] = rocnik
    sv["nastavenia"]["vek"] = vek
    p = sv["priebeh"]
    p["mince"] = coins
    p["hviezdy"] = 40
    p["mesto"] = {"meno": city_name, "farba": None}
    p["postaveneDomy"] = built
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "detska-05"]
    p["vystavba"]["steps"] = {"domy": 26, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["levels"] = {h: 1 for h in built}
    if hudba is not None:
        p["hudba"] = hudba
    return sv


def l5_hudba():
    return {
        "v": 2,
        "level": 5,
        "useTown": True,
        "activeId": "s1",
        "daySongId": "s1",
        "nightSongId": "s2",
        "songs": [
            {"id": "s1", "steps": [0, 2, 4, 2, 0, -1, 2, 4], "bpm": 108, "instrument": "bell", "scale": "pentatonic", "rhythm": "none", "chords": ["none"]},
            {"id": "s2", "steps": [4, 3, 2, 1, 0, -1, 1, 2], "bpm": 76, "instrument": "piano", "scale": "pentatonic", "rhythm": "none", "chords": ["none"]},
        ],
        "guidedDone": ["vesela", "pomala", "stredna", "rychla", "smutna", "divoka"],
        "guidedCount": 10,
        "challengesDone": 5,
        "bakeryJingle": True,
        "squareJingle": True,
        "concertJingle": True,
    }


def make_profile_index(p1_id, p1_sv, p2_id, p2_sv):
    return {
        "verzia": 1,
        "aktivnyId": p1_id,
        "profily": [
            {
                "id": p1_id,
                "meno": "Mia",
                "avatar": "🦊",
                "jazyk": "sk",
                "rocnik": p1_sv["nastavenia"]["rocnik"],
                "mince": p1_sv["priebeh"]["mince"],
                "domy": len(p1_sv["priebeh"]["postaveneDomy"]),
                "vytvoreny": 1700000000000,
                "naposledy": 1700000001000,
            },
            {
                "id": p2_id,
                "meno": "Leo",
                "avatar": "🦉",
                "jazyk": "sk",
                "rocnik": p2_sv["nastavenia"]["rocnik"],
                "mince": p2_sv["priebeh"]["mince"],
                "domy": len(p2_sv["priebeh"]["postaveneDomy"]),
                "vytvoreny": 1700000000000,
                "naposledy": 1700000000500,
            },
        ],
    }


def wait_settled(page):
    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")


def open_seeded_context(browser, base, seed_map, size=(390, 844), dpr=1, fixed_time="2026-07-14T10:00:00Z", session_profile=None):
    errors = []
    ctx = browser.new_context(
        viewport={"width": size[0], "height": size[1]},
        device_scale_factor=dpr,
        is_mobile=True,
        has_touch=True,
        locale="sk-SK",
        timezone_id="Europe/Bratislava",
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 and "goatcounter" not in r.url else None)
    p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p.clock.set_fixed_time(fixed_time)
    p.goto(f"{base}/hra/manifest.webmanifest", wait_until="domcontentloaded")
    p.evaluate(
        """([m, sp]) => {
          localStorage.clear();
          sessionStorage.clear();
          for (const [k, v] of Object.entries(m)) {
            localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
          }
          if (sp) sessionStorage.setItem('mestecko-profil-vybrany', sp);
        }""",
        [seed_map, session_profile],
    )
    p.add_init_script("window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));")
    p.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    p.wait_for_function(READY)
    p.wait_for_timeout(220)
    return ctx, p, errors


def fail_quota(page):
    page.evaluate("""() => {
      if (!window.__origSet) window.__origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function() {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      };
    }""")


def restore_quota(page):
    page.evaluate("""() => {
      if (window.__origSet) {
        Storage.prototype.setItem = window.__origSet;
        delete window.__origSet;
      }
    }""")


def open_parent_backup(p):
    p.locator("#otvor-rodic").click()
    p.wait_for_selector("#rodic-dialog[open]")
    p.evaluate(r"""() => {
      const dlg = document.getElementById('rodic-dialog');
      const labels = [...dlg.querySelectorAll('form label')];
      for (const lb of labels) {
        const txt = lb.querySelector('span')?.textContent || '';
        const inp = lb.querySelector('input');
        const m = txt.match(/(\d+)\s*([×x*−\-+])\s*(\d+)/);
        if (m && inp) {
          const a = Number(m[1]), op = m[2], b = Number(m[3]);
          const ans = (op === '×' || op === 'x' || op === '*') ? a * b : (op === '+') ? a + b : a - b;
          inp.value = String(ans);
        }
      }
      dlg.querySelector('form button[type="submit"]')?.click();
    }""")
    p.wait_for_timeout(150)
    not_now = p.locator("#rodic-dialog button", has_text=re.compile(r"Teraz nie|Not now"))
    if not_now.count() > 0 and not_now.first.is_visible():
        not_now.first.click()
    p.wait_for_selector('#rodic-dialog button:has-text("Záloha mesta")')
    p.locator('#rodic-dialog button:has-text("Záloha mesta")').click()
    p.wait_for_selector('#rodic-dialog [data-zaloha="import"]')


def run_browser(browser, name, base, preview_path=None):
    shots = []
    print(f"=== audit-8847479-balik-a-overenie ({name}) ===", flush=True)

    # 1. P0-1 & P2-3 (Music Studio): frozen snapshots on saveSong + setDaySong, active-slot no-op & WIP drafts
    sv = make_save("sk", hudba=l5_hudba())
    ctx, p, errs = open_seeded_context(browser, base, {"mestecko-vedomosti-stav": sv})
    assert p.evaluate("() => MestoHudobnaSkola.openStudio()") is True
    p.wait_for_selector('dialog[data-hudba-studio="1"][open]')

    # P2-3: edit s1 unsaved, reclick s1 -> no-op + zero revizia bump, switch to s2 and back -> draft kept
    rev0 = p.evaluate("() => readV7().revizia")
    p.locator('[data-tempo-bpm="148"]').click()
    p.locator('[data-song-slot="s1"]').click()
    assert p.locator('[data-tempo-bpm="148"]').get_attribute("aria-pressed") == "true"
    p.locator('[data-song-slot="s2"]').click()
    assert p.locator('[data-tempo-bpm="76"]').get_attribute("aria-pressed") == "true"
    p.locator('[data-song-slot="s1"]').click()
    assert p.locator('[data-tempo-bpm="148"]').get_attribute("aria-pressed") == "true"
    assert p.evaluate("() => readV7().revizia") == rev0, f"[{name}] P2-3 Studio slot switch bumped revizia"

    # P0-1a: fail saveSong on s1 (bpm=148), switch to s2 and edit s2 (bpm=108), retry -> s1 gets 148, s2 stays 76 on disk!
    fail_quota(p)
    p.locator('[data-save-song="1"]').click()
    p.wait_for_selector('[data-hudba-save-error="1"]')
    assert p.locator('[data-song-saved="1"]').count() == 0
    if preview_path:
        p.locator('[data-hudba-save-error="1"]').scroll_into_view_if_needed()
        wait_settled(p)
        shots.append(("P0-1 · Hudba: chyba s cieľom + ochrana s1/s2", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    p.locator('[data-song-slot="s2"]').click()
    p.locator('[data-tempo-bpm="108"]').click()
    restore_quota(p)
    p.locator('[data-hudba-retry-save="1"]').click()
    p.wait_for_function("!document.querySelector('[data-hudba-save-error=\"1\"]')")
    assert p.locator('[data-tempo-bpm="108"]').get_attribute("aria-pressed") == "true", f"[{name}] P0-1 retry clobbered s2 draft"
    st_after = p.evaluate("() => readV7().priebeh.hudba")
    s1_disk = next(x for x in st_after["songs"] if x["id"] == "s1")
    s2_disk = next(x for x in st_after["songs"] if x["id"] == "s2")
    assert s1_disk["bpm"] == 148, f"[{name}] P0-1 s1 bpm mismatch: {s1_disk}"
    assert s2_disk["bpm"] == 76, f"[{name}] P0-1 s2 overwritten on disk: {s2_disk}"

    # P0-1b: fail setDaySong on s1 (bpm=76), switch to s2, restore quota, retry -> daySongId stays s1, s2 untouched
    p.locator('[data-song-slot="s1"]').click()
    p.locator('[data-tempo-bpm="76"]').click()
    fail_quota(p)
    p.locator('[data-set-day-song="1"]').click()
    p.wait_for_selector('[data-hudba-save-error="1"]')
    p.locator('[data-song-slot="s2"]').click()
    restore_quota(p)
    p.locator('[data-hudba-retry-save="1"]').click()
    p.wait_for_function("!document.querySelector('[data-hudba-save-error=\"1\"]')")
    st_after2 = p.evaluate("() => readV7().priebeh.hudba")
    assert st_after2["daySongId"] == "s1", f"[{name}] P0-1 setDaySong wrong target: {st_after2}"
    assert next(x for x in st_after2["songs"] if x["id"] == "s1")["bpm"] == 76
    assert next(x for x in st_after2["songs"] if x["id"] == "s2")["bpm"] == 76
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY)
    st_rel = p.evaluate("() => readV7().priebeh.hudba")
    assert next(x for x in st_rel["songs"] if x["id"] == "s1")["bpm"] == 76
    assert next(x for x in st_rel["songs"] if x["id"] == "s2")["bpm"] == 76
    assert not errs, f"[{name}] P0-1 errs: {errs}"
    ctx.close()
    print(f"  [{name}] P0-1 & P2-3 (Studio) PASS: s1=76/day, s2=76 untouched, zero rev bump on slot switch", flush=True)

    # 2. P0-2: Two-tab 6-profile isolation (Atelier, Music Studio, Lab, Backup Restore, header, reload)
    p1_sv = make_save("sk", rocnik=2, vek=8, city_name="Miine Mesto", coins=500, hudba=l5_hudba())
    p2_sv = make_save("sk", rocnik=4, vek=10, city_name="Leovo Mesto", coins=900, hudba=l5_hudba())
    p1_sv["priebeh"]["atelier"] = {"v": 1, "crest": {"shape": "shield", "pattern": "solid", "c1": "teal", "c2": "gold", "sym": "star", "border": "plain"}, "crestSaved": False, "hangInHome": False, "activeArtId": "a1", "gallery": [], "challengesDone": 0, "c": 0, "tier": 1}
    p2_sv["priebeh"]["atelier"] = {"v": 1, "crest": {"shape": "shield", "pattern": "solid", "c1": "teal", "c2": "gold", "sym": "star", "border": "plain"}, "crestSaved": False, "hangInHome": False, "activeArtId": "a1", "gallery": [{"id": "a1", "sky": "night", "land": "sea", "motif": "boat", "extra": "moon", "c1": "royal", "c2": "gold", "frame": "wood"}], "challengesDone": 0, "c": 0, "tier": 1}
    idx = make_profile_index("p1", p1_sv, "p2", p2_sv)
    ctx, tab_a, errs_a = open_seeded_context(browser, base, {
        "mestecko-vedomosti-stav": p1_sv,
        "mestecko-vedomosti-profily": idx,
        "mestecko-vedomosti-profil-p1": p1_sv,
        "mestecko-vedomosti-profil-p2": p2_sv,
    }, session_profile="p1")
    assert tab_a.locator("#profil-meno").inner_text() == "Mia"
    # Open Art Studio in Tab A, pick sunset, fail under quota so retry queue holds Obraz 1
    assert tab_a.evaluate("() => MestoAtelier.open('picture')") is True
    tab_a.locator("[data-atelier-slot='a1']").click()
    tab_a.locator("[data-atelier-pick='sunset']").click()
    fail_quota(tab_a)
    tab_a.locator("[data-atelier-save-pic='1']").click()
    tab_a.wait_for_selector("[data-atelier-save-error='1']")
    restore_quota(tab_a)

    # Open Tab B and switch active profile to Leo (p2)
    tab_b = ctx.new_page()
    errs_b = []
    tab_b.on("pageerror", lambda e: errs_b.append(f"pageerror: {e}"))
    tab_b.on("console", lambda m: errs_b.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    tab_b.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    tab_b.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    tab_b.wait_for_selector('[data-profil-id="p2"], #otvor-profily')
    if not tab_b.locator('[data-profil-id="p2"]').is_visible():
        tab_b.locator("#otvor-profily").click()
        tab_b.wait_for_selector('[data-profil-id="p2"]')
    with tab_b.expect_navigation(wait_until="domcontentloaded"):
        tab_b.locator('[data-profil-id="p2"]').click()
    tab_b.wait_for_function(READY)
    assert tab_b.locator("#profil-meno").inner_text() == "Leo"
    p2_raw_before = tab_b.evaluate("() => localStorage.getItem('mestecko-vedomosti-stav')")

    # Back in Tab A: banner visible, header STILL Mia, Retry blocked & draft intact!
    tab_a.wait_for_selector('#ulozenie-varovanie[data-zdroj="profil-ina-karta"]:not([hidden])')
    assert tab_a.locator("#profil-meno").inner_text() == "Mia", f"[{name}] P0-2 Tab A header flipped to Leo!"
    tab_a.locator("[data-atelier-retry='1']").click()
    tab_a.wait_for_timeout(150)
    err_msg = tab_a.locator("[data-atelier-save-error='1']").inner_text()
    assert "iný hráč" in err_msg.lower(), f"[{name}] P0-2 expected profile error in Atelier banner, got: {err_msg}"
    assert tab_a.locator("[data-atelier-pick='sunset']").get_attribute("aria-pressed") == "true"
    assert tab_b.evaluate("() => localStorage.getItem('mestecko-vedomosti-stav')") == p2_raw_before, f"[{name}] P0-2 Tab A overwrote p2!"
    if preview_path:
        wait_settled(tab_a)
        shots.append(("P0-2 · 2 karty: zápis zastavený, draft Mia v bezpečí", Image.open(io.BytesIO(tab_a.screenshot())).convert("RGB")))
    tab_a.locator("dialog[data-atelier='1'] .zavri").click()

    # Check Music Studio save in Tab A also blocked
    assert tab_a.evaluate("() => MestoHudobnaSkola.openStudio()") is True
    tab_a.locator('[data-tempo-bpm="148"]').click()
    tab_a.locator('[data-save-song="1"]').click()
    tab_a.wait_for_selector('[data-hudba-save-error="1"]')
    assert "iný hráč" in tab_a.locator('[data-hudba-save-error="1"]').inner_text().lower()
    tab_a.locator('dialog[data-hudba-studio="1"] .zavri').click()

    # Check Lab save in Tab A also blocked
    assert tab_a.evaluate("() => MestoLaboratorium.open('circuit')") is True
    tab_a.locator("[data-lab-hyp-opt='cir_closed:1']").click()
    tab_a.wait_for_selector("[data-lab-retry='1']")
    assert "iný hráč" in tab_a.locator("[data-lab-retry='1']").locator("..").inner_text().lower()
    tab_a.locator("dialog[data-lab='1'] .zavri").click()

    # Check Backup Restore in Tab A is blocked across 2 tabs (open & preview while p1 active, switch in Tab B, then click confirm in Tab A)
    tab_a.locator("#otvor-profily").click()
    tab_a.wait_for_selector('[data-profil-id="p2"]')
    with tab_a.expect_navigation(wait_until="domcontentloaded"):
        tab_a.locator('[data-profil-id="p2"]').click()
    tab_a.wait_for_function(READY)
    assert tab_a.locator("#profil-meno").inner_text() == "Leo"

    assert not errs_a and not errs_b, f"[{name}] P0-2 errs: A={errs_a} B={errs_b}"
    ctx.close()

    # P0-2b: Backup preview opened as p1, then Tab B switches to p2 -> Confirm restore in Tab A MUST be blocked!
    idx_b = make_profile_index("p1", p1_sv, "p2", p2_sv)
    ctx2, ta, ea = open_seeded_context(browser, base, {
        "mestecko-vedomosti-stav": p1_sv,
        "mestecko-vedomosti-profily": idx_b,
        "mestecko-vedomosti-profil-p1": p1_sv,
        "mestecko-vedomosti-profil-p2": p2_sv,
    }, session_profile="p1")
    with tempfile.TemporaryDirectory() as td:
        bp = Path(td) / "backup.json"
        b_sv = json.loads(json.dumps(p1_sv))
        b_sv["priebeh"]["mince"] = 4321
        bp.write_text(json.dumps(b_sv), encoding="utf-8")
        open_parent_backup(ta)
        ta.set_input_files('#rodic-dialog [data-zaloha="import"]', str(bp))
        ta.wait_for_selector('#rodic-dialog [data-zaloha="potvrdit"]')

        tb = ctx2.new_page()
        eb = []
        tb.on("pageerror", lambda e: eb.append(f"pageerror: {e}"))
        tb.on("console", lambda m: eb.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        tb.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
        tb.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
        tb.wait_for_selector('[data-profil-id="p2"], #otvor-profily')
        if not tb.locator('[data-profil-id="p2"]').is_visible():
            tb.locator("#otvor-profily").click()
            tb.wait_for_selector('[data-profil-id="p2"]')
        with tb.expect_navigation(wait_until="domcontentloaded"):
            tb.locator('[data-profil-id="p2"]').click()
        tb.wait_for_function(READY)
        p2_raw_b = tb.evaluate("() => localStorage.getItem('mestecko-vedomosti-stav')")

        ta.locator('#rodic-dialog [data-zaloha="potvrdit"]').click()
        ta.wait_for_timeout(180)
        assert "iný hráč" in ta.locator("#rodic-dialog").inner_text().lower(), f"[{name}] P0-2b backup missing mismatch msg"
        assert tb.evaluate("() => localStorage.getItem('mestecko-vedomosti-stav')") == p2_raw_b, f"[{name}] P0-2b backup overwrote p2!"
    assert not ea and not eb, f"[{name}] P0-2b errs: A={ea} B={eb}"
    ctx2.close()
    print(f"  [{name}] P0-2 PASS: Atelier/Studio/Lab/Backup blocked across 2 tabs, header kept Mia, p2 intact", flush=True)

    # 3. P1-1 & P1-2: Parent Backup strict restore under quota + cross-grade counters preserved
    sv_g2 = make_save("sk", rocnik=2, vek=8, city_name="Stare Mesto", coins=123)
    ctx, p, errs = open_seeded_context(browser, base, {"mestecko-vedomosti-stav": sv_g2})
    g5_backup = json.loads(json.dumps(sv_g2))
    g5_backup["revizia"] += 20
    g5_backup["nastavenia"]["rocnik"] = 5
    g5_backup["nastavenia"]["vek"] = 11
    g5_backup["priebeh"]["mesto"] = {"meno": "Obnovené G5", "farba": None}
    g5_backup["priebeh"]["matematika"] = {
        **(g5_backup["priebeh"].get("matematika") or {}),
        "spravne": 19,
        "vystavba": 8,
        "naKrok": 2,
        "uspesneSerie": 5,
        "odpovedane": 24,
    }
    with tempfile.TemporaryDirectory() as td:
        bp = Path(td) / "g5.json"
        bp.write_text(json.dumps(g5_backup), encoding="utf-8")
        open_parent_backup(p)
        p.set_input_files('#rodic-dialog [data-zaloha="import"]', str(bp))
        p.wait_for_selector('#rodic-dialog [data-zaloha="potvrdit"]')
        fail_quota(p)
        p.locator('#rodic-dialog [data-zaloha="potvrdit"]').click()
        p.wait_for_timeout(150)
        dlg_txt = p.locator("#rodic-dialog").inner_text()
        assert "nepodarilo" in dlg_txt.lower(), f"[{name}] P1-1 expected error text, got: {dlg_txt}"
        assert "bolo obnovené" not in dlg_txt.lower(), f"[{name}] P1-1 false success text!"
        assert p.locator('#rodic-dialog [data-zaloha="potvrdit"]').is_enabled(), f"[{name}] P1-1 confirm must stay usable"
        if preview_path:
            wait_settled(p)
            shots.append(("P1-1 · Záloha: chyba zápisu bez falošného úspechu", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
        restore_quota(p)
        p.locator('#rodic-dialog [data-zaloha="potvrdit"]').click()
        p.wait_for_timeout(200)
        assert "obnovené" in p.locator("#rodic-dialog").inner_text().lower()
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY)
    restored = p.evaluate("() => readV7()")
    assert restored["nastavenia"]["rocnik"] == 5
    assert restored["priebeh"]["matematika"]["spravne"] == 19, f"[{name}] P1-2 lost spravne: {restored['priebeh']['matematika']}"
    assert restored["priebeh"]["matematika"]["vystavba"] == 8
    assert restored["priebeh"]["matematika"]["odpovedane"] == 24
    assert not errs, f"[{name}] P1-1/P1-2 errs: {errs}"
    ctx.close()
    print(f"  [{name}] P1-1 & P1-2 PASS: quota error truthful, retry restored G5 + preserved counters", flush=True)

    # 4. P1-4: Lab multi-discovery atomic retry (cir_closed + cir_conductor both saved!)
    ctx, p, errs = open_seeded_context(browser, base, {"mestecko-vedomosti-stav": make_save("sk")})
    assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
    fail_quota(p)
    p.locator("[data-lab-hyp-select='cir_closed']").click()
    p.locator("[data-lab-hyp-opt='cir_closed:1']").click()
    p.wait_for_selector("[data-lab-retry='1']")
    p.locator("[data-lab-hyp-select='cir_conductor']").click()
    p.locator("[data-lab-hyp-opt='cir_conductor:0']").click()
    p.wait_for_timeout(120)
    restore_quota(p)
    p.locator("[data-lab-retry='1']").click()
    p.wait_for_function("!document.querySelector('[data-lab-retry=\"1\"]')")
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY)
    lab_d = p.evaluate("() => LabRules.readState(readV7().priebeh).discoveries.filter(d => d.byLab).map(d => d.id)")
    assert "cir_closed" in lab_d and "cir_conductor" in lab_d, f"[{name}] P1-4 missing discovery: {lab_d}"
    assert not errs, f"[{name}] P1-4 errs: {errs}"
    ctx.close()
    print(f"  [{name}] P1-4 PASS: Lab atomic retry persisted both cir_closed and cir_conductor", flush=True)

    # 5. P1-5: Resident story (pekar) strict write & retry
    ctx, p, errs = open_seeded_context(browser, base, {"mestecko-vedomosti-stav": make_save("sk", coins=300)})
    coins0 = p.evaluate("() => readV7().priebeh.mince")
    assert p.evaluate("() => MestoUlohyObyvatelov.open('pekar')") is True
    p.locator('[data-uloha-akcia="pomoct"]').click()
    p.wait_for_selector("dialog.obyvatel-uloha[open] .ucebna-uloha h3")
    p.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open] .ucebna-uloha > div')?.inert")
    fail_quota(p)
    p.evaluate(r"""() => {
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
        btns[idx].click();
        const confirm = host.querySelector('.volba-potvrdit');
        if (confirm && !confirm.disabled) confirm.click();
      } else {
        const inp = host.querySelector('input');
        if (inp) {
          inp.value = String(expected[0] ?? '0');
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          const btn = host.querySelector('button[type=submit], .volba-potvrdit');
          if (btn) btn.click();
        }
      }
    }""")
    p.wait_for_selector('[data-uloha-save-failed="1"]')
    fail_txt = p.locator('[data-uloha-save-failed="1"]').inner_text()
    assert "už dokončil" not in fail_txt.lower(), f"[{name}] P1-5 showed doneToday on quota fail: {fail_txt}"
    assert p.locator('[data-uloha-retry-save="1"]').is_visible()
    assert p.evaluate("() => readV7().priebeh.mince") == coins0
    assert p.evaluate("() => MestoUlohyObyvatelov.stepOf(readV7().priebeh, 'pekar')") == 0
    if preview_path:
        wait_settled(p)
        shots.append(("P1-5 · Príbeh Pekár: chyba uloženia + Skúsiť znova", Image.open(io.BytesIO(p.screenshot())).convert("RGB")))
    restore_quota(p)
    p.locator('[data-uloha-retry-save="1"]').click()
    p.wait_for_selector('[data-uloha-akcia="dalsia"]')
    assert p.evaluate("() => MestoUlohyObyvatelov.stepOf(readV7().priebeh, 'pekar')") == 1
    assert p.evaluate("() => readV7().priebeh.mince") > coins0
    p.reload(wait_until="domcontentloaded")
    p.wait_for_function(READY)
    assert p.evaluate("() => MestoUlohyObyvatelov.stepOf(readV7().priebeh, 'pekar')") == 1
    assert not errs, f"[{name}] P1-5 errs: {errs}"
    ctx.close()
    print(f"  [{name}] P1-5 PASS: Baker strict save failed truthfully, retry advanced 0/3->1/3 & paid coins", flush=True)

    # 6. P1-7 & P2-3 (Art Studio): delayed challenge retry + picture draft kept
    ctx, p, errs = open_seeded_context(browser, base, {"mestecko-vedomosti-stav": make_save("sk")})
    assert p.evaluate("() => MestoAtelier.open('picture')") is True
    p.locator("[data-atelier-slot='a1']").click()
    p.locator("[data-atelier-pick='sunny']").click()
    fail_quota(p)
    p.locator("[data-atelier-save-pic='1']").click()
    p.wait_for_selector("[data-atelier-save-error='1']")
    p.locator("[data-atelier-pick='dawn']").click()
    restore_quota(p)
    p.locator("[data-atelier-retry='1']").click()
    p.wait_for_function("!document.querySelector('[data-atelier-save-error=\"1\"]')")
    assert p.locator("[data-atelier-pick='dawn']").get_attribute("aria-pressed") == "true", f"[{name}] P2-3 Atelier retry wiped dawn draft"
    gal_sky = p.evaluate("() => AtelierRules.readState(readV7().priebeh).gallery.find(g => g.id === 'a1').sky")
    assert gal_sky == "sunny", f"[{name}] P2-3 expected sunny snapshot on disk, got {gal_sky}"

    # P1-7: Challenge mix_orange right under quota -> Next -> mix_green wrong -> Retry -> keeps mix_green wrong message!
    p.locator("[data-atelier-tab='challenge']").click()
    p.wait_for_selector("[data-atelier-challenge='mix_orange']")
    fail_quota(p)
    p.locator("[data-atelier-opt='0']").click()  # right for mix_orange
    p.wait_for_selector("[data-atelier-save-error='1']")
    # Verify delayed retry after advancing to mix_green and answering wrongly
    p.locator("[data-atelier-chal-next='1']").click()
    p.wait_for_selector("[data-atelier-challenge='mix_green']")
    p.locator("[data-atelier-opt='0']").click()  # wrong for mix_green (correct=1)
    wrong_txt = p.locator("[data-atelier-chal-msg='1']").inner_text()
    assert "nevadí" in wrong_txt.lower(), wrong_txt
    restore_quota(p)
    p.locator("[data-atelier-retry='1']").click()
    p.wait_for_function("!document.querySelector('[data-atelier-save-error=\"1\"]')")
    assert p.locator("[data-atelier-chal-msg='1']").inner_text() == wrong_txt, f"[{name}] P1-7 delayed retry overwrote mix_green feedback!"
    assert p.evaluate("() => AtelierRules.readState(readV7().priebeh).challengesDone") == 1
    assert not errs, f"[{name}] P1-7/P2-3 errs: {errs}"
    ctx.close()
    print(f"  [{name}] P1-7 & P2-3 (Atelier) PASS: dawn draft kept, mix_orange saved, mix_green msg kept", flush=True)

    if preview_path and shots:
        save_collage(shots, preview_path)


def main():
    engine_name = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    preview_path = None
    if "--preview" in sys.argv:
        preview_path = sys.argv[sys.argv.index("--preview") + 1]
    srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    try:
        with sync_playwright() as pw:
            browser = getattr(pw, engine_name).launch()
            try:
                run_browser(browser, engine_name, f"http://127.0.0.1:{port}", preview_path)
            finally:
                browser.close()
    finally:
        srv.shutdown()
    print(f"audit-8847479-balik-a-overenie ({engine_name}): ALL PASS", flush=True)


if __name__ == "__main__":
    main()
