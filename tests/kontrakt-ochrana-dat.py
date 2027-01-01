"""Universal Red-Team data-safety contract test for Mestečko vedomostí.

Built on tests/_pomocnik.py — runs in ONE browser instance per engine:
  python3 tests/kontrakt-ochrana-dat.py chromium [--only hudba|atelier|lab|ulohy|cross_tab]
  python3 tests/kontrakt-ochrana-dat.py webkit   [--only hudba|atelier|lab|ulohy|cross_tab]

Verifies every guarded creative/interactive module against the exact bug classes
repeatedly caught by Astra audits:
  - hudba:     active-slot no-op (0 revizia bump) + quota fail s1 -> switch/edit s2 -> Retry keeps s2 draft & saves s1
  - atelier:   quota fail a1 (sunny) -> switch to a2 & edit -> Retry saves frozen a1 without overwriting a2
  - lab:       wrong hypothesis after right never fakes praise + quota fail cir_closed -> truthful error & Retry
  - ulohy:     baker story quota fail never marks doneToday or pays coins -> Retry advances 0/3->1/3
  - cross_tab: Tab B switches p1->p2 -> Tab A keeps Mia header, shows warning banner, blocks Atelier/Studio/Lab writes, leaves p2 byte-for-byte untouched
"""
from __future__ import annotations

import json
from pathlib import Path
import runpy
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _pomocnik as pm  # noqa: E402

ROOT = pm.ROOT
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
ALL_CHECKS = ("hudba", "atelier", "lab", "ulohy", "cross_tab")


def make_save(lang="sk", rocnik=2, vek=8, city_name="Mestečko", coins=500, hudba=None, stadion=0):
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
    p["vystavba"]["steps"] = {"domy": 26, "auto": 0, "tovarne": 0, "draha": 0, "stadion": stadion}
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


def check_hudba(browser, base, name):
    errors: list[str] = []
    ctx, p = pm.open_scene(browser, base, {pm.KEY: make_save(hudba=l5_hudba())}, errors=errors)
    try:
        assert p.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
        rev0 = p.evaluate("() => readV7().revizia")
        p.locator('[data-tempo-bpm="148"]').click()
        p.locator('[data-song-slot="s1"]').click()
        assert p.locator('[data-tempo-bpm="148"]').get_attribute("aria-pressed") == "true"
        assert p.evaluate("() => readV7().revizia") == rev0, f"[{name}] hudba: active slot reclick bumped revizia"

        pm.set_quota_fail(p, True)
        p.locator('[data-save-song="1"]').click()
        p.wait_for_selector('[data-hudba-save-error="1"]')
        assert p.locator('[data-song-saved="1"]').count() == 0
        p.locator('[data-song-slot="s2"]').click()
        p.locator('[data-tempo-bpm="108"]').click()
        pm.set_quota_fail(p, False)
        p.locator('[data-hudba-retry-save="1"]').click()
        p.wait_for_function("!document.querySelector('[data-hudba-save-error=\"1\"]')")
        assert p.locator('[data-tempo-bpm="108"]').get_attribute("aria-pressed") == "true"
        songs = p.evaluate("() => readV7().priebeh.hudba.songs")
        s1 = next(s for s in songs if s["id"] == "s1")
        s2 = next(s for s in songs if s["id"] == "s2")
        assert s1["bpm"] == 148 and s2["bpm"] == 76, f"[{name}] hudba: {songs}"

        # P0-B: failed night-song V1 superseded by newer saved V2 on same slot s1
        p.locator('[data-song-slot="s1"]').click()
        p.locator('[data-tempo-bpm="76"]').click()
        pm.set_quota_fail(p, True)
        p.locator('[data-set-night-song="1"]').click()
        p.wait_for_selector('[data-hudba-save-error="1"]')
        pm.set_quota_fail(p, False)
        p.locator('[data-tempo-bpm="148"]').click()
        p.locator('[data-save-song="1"]').click()
        p.wait_for_function("!document.querySelector('[data-hudba-save-error=\"1\"]')")
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function(pm.READY)
        s1_after = next(s for s in p.evaluate("() => readV7().priebeh.hudba.songs") if s["id"] == "s1")
        assert s1_after["bpm"] == 148, f"[{name}] hudba P0-B stale retry survived: {s1_after}"

        # P0-A: failed save on s2 + older L1 backup restore -> Retry must NEVER overwrite s1
        assert p.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        p.wait_for_selector('dialog[data-hudba-studio="1"][open]')
        p.locator('[data-song-slot="s2"]').click()
        p.locator('[data-tempo-bpm="148"]').click()
        pm.set_quota_fail(p, True)
        p.locator('[data-save-song="1"]').click()
        p.wait_for_selector('[data-hudba-save-error="1"]')
        p.evaluate(f"""() => {{
          const origSet = window.__origStorageSetItem || Storage.prototype.setItem;
          const st = JSON.parse(localStorage.getItem({pm.KEY!r}));
          st.revizia = st.revizia + 5;
          st.priebeh.hudba = {{
            v: 2, level: 1, useTown: false, activeId: "s1",
            songs: [{{ id: "s1", steps: [0, 2, 4, 2, 0, 1, 2, 4], bpm: 108, instrument: "bell", scale: "pentatonic", rhythm: "none", chords: ["none"] }}],
            guidedDone: [], guidedCount: 0, challengesDone: 0
          }};
          origSet.call(localStorage, {pm.KEY!r}, JSON.stringify(st));
          window.dispatchEvent(new StorageEvent("storage", {{ key: {pm.KEY!r} }}));
        }}""")
        p.wait_for_timeout(120)
        pm.set_quota_fail(p, False)
        p.locator('[data-hudba-retry-save="1"]').click()
        p.wait_for_function("!document.querySelector('[data-hudba-save-error=\"1\"]')")
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function(pm.READY)
        songs_l1 = p.evaluate("() => readV7().priebeh.hudba.songs")
        s1_l1 = next(s for s in songs_l1 if s["id"] == "s1")
        assert s1_l1["bpm"] == 108 and len([x for x in s1_l1["steps"] if x >= 0]) == 8, f"[{name}] hudba P0-A clobbered s1: {songs_l1}"

        assert not errors, errors
        print(f"  [{name}] contract hudba (incl. P0-A & P0-B) PASS", flush=True)
    finally:
        ctx.close()


def check_atelier(browser, base, name):
    errors: list[str] = []
    sv = make_save()
    sv["priebeh"]["ulohyObyvatelov"] = {"datum": "2026-07-13", "hotove": {"pekar": 1}}
    ctx, p = pm.open_scene(browser, base, {pm.KEY: sv}, errors=errors)
    try:
        assert p.evaluate("() => MestoAtelier.open('picture')") is True
        p.locator("[data-atelier-slot='a1']").click()
        p.locator("[data-atelier-pick='sunny']").click()
        pm.set_quota_fail(p, True)
        p.locator("[data-atelier-save-pic='1']").click()
        p.wait_for_selector("[data-atelier-save-error='1']")
        p.locator("[data-atelier-slot='a2']").click()
        p.locator("[data-atelier-pick='dawn']").click()
        pm.set_quota_fail(p, False)
        p.locator("[data-atelier-retry='1']").click()
        p.wait_for_function("!document.querySelector('[data-atelier-save-error=\"1\"]')")
        assert p.locator("[data-atelier-pick='dawn']").get_attribute("aria-pressed") == "true"
        gal = p.evaluate("() => AtelierRules.readState(readV7().priebeh).gallery")
        a1 = next(g for g in gal if g["id"] == "a1")
        a2 = next((g for g in gal if g["id"] == "a2"), None)
        assert a1["sky"] == "sunny", f"[{name}] atelier: a1={a1}"
        assert a2 is None or a2["sky"] != "sunny", f"[{name}] atelier retry overwrote a2: {gal}"
        # Balík 3: story:pekar frozen-snapshot quota retry
        p.locator("[data-atelier-tab='baker']").click()
        p.locator("[data-atelier-pick='wheat']").click()
        pm.set_quota_fail(p, True)
        p.locator("[data-atelier-save-baker='1']").click()
        p.wait_for_selector("[data-atelier-save-error='1']")
        p.locator("[data-atelier-pick='cake']").click()
        pm.set_quota_fail(p, False)
        p.locator("[data-atelier-retry='1']").click()
        p.wait_for_function("!document.querySelector('[data-atelier-save-error=\"1\"]')")
        bs = p.evaluate("() => AtelierRules.readBakerSign(readV7().priebeh)")
        assert bs and bs["motif"] == "wheat", f"[{name}] atelier baker retry lost snapshot: {bs}"
        assert not errors, errors
        print(f"  [{name}] contract atelier PASS", flush=True)
    finally:
        ctx.close()


def check_lab(browser, base, name):
    errors: list[str] = []
    sv = make_save()
    sv["priebeh"]["ulohyObyvatelov"] = {"datum": "2026-07-13", "hotove": {"babka": 1, "kapitan": 1}}
    ctx, p = pm.open_scene(browser, base, {pm.KEY: sv}, errors=errors)
    try:
        assert p.evaluate("() => MestoLaboratorium.open('circuit')") is True
        pm.set_quota_fail(p, True)
        p.locator("[data-lab-hyp-select='cir_closed']").click()
        p.locator("[data-lab-hyp-opt='cir_closed:1']").click()
        p.wait_for_selector("[data-lab-retry='1']")
        assert not p.evaluate("() => LabRules.readState(readV7().priebeh).discoveries.some(d => d.id === 'cir_closed' && d.byLab)")
        pm.set_quota_fail(p, False)
        p.locator("[data-lab-retry='1']").click()
        p.wait_for_function("!document.querySelector('[data-lab-retry=\"1\"]')")
        # Wrong answer after right discovery must NOT show praise
        p.locator("[data-lab-hyp-opt='cir_closed:0']").click()
        p.wait_for_timeout(120)
        fb = p.locator("dialog[data-lab='1']").inner_text().lower()
        assert "presne tak" not in fb, f"[{name}] lab praised wrong answer after right!"
        # Balík 3: story:babka frozen-snapshot quota retry
        p.locator("[data-lab-tab='density']").click()
        p.locator("[data-lab-den-sub='mixtures']").click()
        p.locator("[data-babka-herb='rosemary']").click()
        p.locator("[data-lab-mixture='oil_water']").click()
        pm.set_quota_fail(p, True)
        p.locator("[data-babka-save='1']").click()
        p.wait_for_selector("[data-lab-save-error='1']")
        p.locator("[data-babka-herb='chamomile']").click()
        pm.set_quota_fail(p, False)
        p.locator("[data-lab-retry='1']").click()
        p.wait_for_function("document.querySelector('[data-lab-save-error=\"0\"]') !== null")
        gn = p.evaluate("() => LabRules.readGrandmaNote(readV7().priebeh)")
        assert gn == {"herb": "rosemary", "mix": "oil_water"}, f"[{name}] lab babka retry lost snapshot: {gn}"
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function(pm.READY)
        assert p.evaluate("() => LabRules.readState(readV7().priebeh).discoveries.some(d => d.id === 'cir_closed' && d.byLab)")
        assert p.evaluate("() => LabRules.readGrandmaNote(readV7().priebeh)") == {"herb": "rosemary", "mix": "oil_water"}
        assert not errors, errors
        print(f"  [{name}] contract lab PASS", flush=True)
    finally:
        ctx.close()


def check_ulohy(browser, base, name):
    errors: list[str] = []
    ctx, p = pm.open_scene(browser, base, {pm.KEY: make_save(coins=300)}, errors=errors)
    try:
        coins0 = p.evaluate("() => readV7().priebeh.mince")
        assert p.evaluate("() => MestoUlohyObyvatelov.open('pekar')") is True
        p.locator('[data-uloha-akcia="pomoct"]').click()
        p.wait_for_selector("dialog.obyvatel-uloha[open] .ucebna-uloha h3")
        p.wait_for_function("!document.querySelector('dialog.obyvatel-uloha[open] .ucebna-uloha > div')?.inert")
        pm.set_quota_fail(p, True)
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
        assert "už dokončil" not in p.locator('[data-uloha-save-failed="1"]').inner_text().lower()
        assert p.evaluate("() => readV7().priebeh.mince") == coins0
        assert p.evaluate("() => MestoUlohyObyvatelov.stepOf(readV7().priebeh, 'pekar')") == 0
        pm.set_quota_fail(p, False)
        p.locator('[data-uloha-retry-save="1"]').click()
        p.wait_for_selector('[data-uloha-akcia="dalsia"]')
        assert p.evaluate("() => MestoUlohyObyvatelov.stepOf(readV7().priebeh, 'pekar')") == 1
        assert p.evaluate("() => readV7().priebeh.mince") > coins0
        assert not errors, errors
        print(f"  [{name}] contract ulohy PASS", flush=True)
    finally:
        ctx.close()


def check_cross_tab(browser, base, name):
    errors_a: list[str] = []
    errors_b: list[str] = []
    p1_sv = make_save("sk", city_name="Mia Mesto", coins=500, hudba=l5_hudba(), stadion=5)
    p2_sv = make_save("sk", city_name="Leo Mesto", coins=2202, hudba=l5_hudba(), stadion=5)
    idx = pm.make_profile_index("p1", p1_sv, "p2", p2_sv)
    ctx, tab_a = pm.open_scene(
        browser,
        base,
        {
            pm.KEY: p1_sv,
            "mestecko-vedomosti-profily": idx,
            "mestecko-vedomosti-profil-p1": p1_sv,
            "mestecko-vedomosti-profil-p2": p2_sv,
        },
        session_profile="p1",
        errors=errors_a,
    )
    try:
        assert tab_a.locator("#profil-meno").inner_text() == "Mia"
        assert tab_a.evaluate("() => MestoAtelier.open('picture')") is True
        tab_a.locator("[data-atelier-slot='a1']").click()
        tab_a.locator("[data-atelier-pick='sunset']").click()
        pm.set_quota_fail(tab_a, True)
        tab_a.locator("[data-atelier-save-pic='1']").click()
        tab_a.wait_for_selector("[data-atelier-save-error='1']")
        pm.set_quota_fail(tab_a, False)

        tab_b, p2_raw_before = pm.switch_profile_second_tab(ctx, base, "p2", errors=errors_b)
        assert tab_b.locator("#profil-meno").inner_text() == "Leo"

        tab_a.wait_for_selector('#ulozenie-varovanie[data-zdroj="profil-ina-karta"]:not([hidden])')
        assert tab_a.locator("#profil-meno").inner_text() == "Mia"
        tab_a.locator("[data-atelier-retry='1']").click()
        tab_a.wait_for_timeout(150)
        assert "iný hráč" in tab_a.locator("[data-atelier-save-error='1']").inner_text().lower()
        assert tab_b.evaluate(f"() => localStorage.getItem({pm.KEY!r})") == p2_raw_before
        tab_a.locator("dialog[data-atelier='1'] .zavri").click()

        assert tab_a.evaluate("() => MestoHudobnaSkola.openStudio()") is True
        tab_a.locator('[data-tempo-bpm="148"]').click()
        tab_a.locator('[data-save-song="1"]').click()
        tab_a.wait_for_selector('[data-hudba-save-error="1"]')
        assert "iný hráč" in tab_a.locator('[data-hudba-save-error="1"]').inner_text().lower()
        tab_a.locator('dialog[data-hudba-studio="1"] .zavri').click()

        assert tab_a.evaluate("() => MestoLaboratorium.open('circuit')") is True
        tab_a.locator("[data-lab-hyp-opt='cir_closed:1']").click()
        tab_a.wait_for_selector("[data-lab-retry='1']")
        assert "iný hráč" in tab_a.locator("[data-lab-retry='1']").locator("..").inner_text().lower()
        assert tab_b.evaluate(f"() => localStorage.getItem({pm.KEY!r})") == p2_raw_before

        # P0-C: Futbal refuses to open in stale Mia tab; Preteky K5Save refuses pick; Leo stays at 2202
        opened_futbal = tab_a.evaluate("() => MestoFutbalVstup.open(readV7())")
        assert opened_futbal is False, f"[{name}] P0-C: Football opened inside stale tab"
        k5_res = tab_a.evaluate("() => K5Save.pick('roadster', 0)")
        assert k5_res.get("reason") == "profile-changed", f"[{name}] P0-C: K5Save allowed stale tab pick: {k5_res}"
        assert tab_b.evaluate(f"() => localStorage.getItem({pm.KEY!r})") == p2_raw_before
        p2_data = tab_b.evaluate(f"() => JSON.parse(localStorage.getItem({pm.KEY!r})).priebeh")
        assert p2_data["mince"] == 2202 and not p2_data.get("futbal3dV1", {}).get("owned"), p2_data

        assert not errors_a and not errors_b, f"A={errors_a} B={errors_b}"
        print(f"  [{name}] contract cross_tab (incl. P0-C Futbal + K5Save) PASS", flush=True)
    finally:
        ctx.close()

    # P0-C case 3C: Football opened on Mia BEFORE Tab B switches to Leo must auto-close & leave Leo untouched
    err_c1: list[str] = []
    err_c2: list[str] = []
    ctx2, t1 = pm.open_scene(
        browser,
        base,
        {
            pm.KEY: p1_sv,
            "mestecko-vedomosti-profily": idx,
            "mestecko-vedomosti-profil-p1": p1_sv,
            "mestecko-vedomosti-profil-p2": p2_sv,
        },
        session_profile="p1",
        errors=err_c1,
    )
    try:
        assert t1.evaluate("() => MestoFutbalVstup.open(readV7())") is True
        t1.wait_for_selector("dialog iframe")
        t2, p2_raw2 = pm.switch_profile_second_tab(ctx2, base, "p2", errors=err_c2)
        t1.wait_for_function("!document.querySelector('dialog iframe')")
        assert t2.evaluate(f"() => localStorage.getItem({pm.KEY!r})") == p2_raw2
        assert t2.evaluate(f"() => JSON.parse(localStorage.getItem({pm.KEY!r})).priebeh.mince") == 2202
        assert not err_c1 and not err_c2, f"C1={err_c1} C2={err_c2}"
        print(f"  [{name}] contract cross_tab case 3C (open-before-switch Futbal) PASS", flush=True)
    finally:
        ctx2.close()


CHECK_FNS = {
    "hudba": check_hudba,
    "atelier": check_atelier,
    "lab": check_lab,
    "ulohy": check_ulohy,
    "cross_tab": check_cross_tab,
}


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
    selected = list(ALL_CHECKS)
    if "--only" in sys.argv:
        raw = sys.argv[sys.argv.index("--only") + 1]
        selected = [x.strip() for x in raw.split(",") if x.strip()]
        for s in selected:
            if s not in CHECK_FNS:
                raise SystemExit(f"Unknown --only target: {s} (expected one of {ALL_CHECKS})")

    t0 = time.monotonic()
    import os
    with pm.start_server() as base:
        with sync_playwright() as pw:
            kw = {"executable_path": os.environ["CHROMIUM_PATH"]} if engine == "chromium" and os.getenv("CHROMIUM_PATH") else {}
            browser = getattr(pw, engine).launch(**kw)
            print(f"=== kontrakt-ochrana-dat ({engine} {browser.version}, checks={selected}) ===", flush=True)
            try:
                for key in selected:
                    CHECK_FNS[key](browser, base, engine)
            finally:
                browser.close()
    print(f"kontrakt-ochrana-dat ({engine}): PASS ({time.monotonic() - t0:.1f}s, errors=0)", flush=True)


if __name__ == "__main__":
    main()
