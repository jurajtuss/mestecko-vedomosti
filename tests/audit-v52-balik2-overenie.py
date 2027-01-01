"""Focused Playwright verification for Audit v52 · Balík 2 (B2-1..B2-4):
  - B2-1: Môj pokrok shows 1 prominent emerald "Pokračovať" card (title, progress, reward)
          and collapses the 6 calm secondary shortcuts inside [data-pokrok-rozbal="1"],
          preserving painted B1 39x26 medallions on expand & zero overflow (390x844, 320x568).
          Also checks full71 fallback continuation.
  - B2-2: TTS touch targets >= 44x44 px on school quiz (.tts-otazka, .tts-volby) with distinct
          visible labels (.tts-popis), .otazka-hlava display=flow-root, and .tts-why >= 44x44 px
          across 390x844, 320x568, and 844x390.
  - B2-3: Minihry grouped by intent (Všetko / Hrať / Tvoriť / Objavovať) on full71 (12 tiles),
          filtering accurately (play=8, create=2, discover=2, all=12), single-row 844x390,
          zero overflow on 320x568, 390x844, 844x390.
  - B2-4: Live hanging baker sign on bakery 07 (L2), pixel diff verification, baker thank-you
          from Ateliér "Pozrieť nad pekárňou", direct selectObject("07"), and Pekár story card,
          plus Kronika "Poď na pláž" CTA on D-1 (2026-12-31), D (2027-01-01), D+1 (2027-01-02)
          and hidden on non-festival day (2026-12-15).

Run strictly sequentially (never parallel with another browser):
  python3 tests/audit-v52-balik2-overenie.py chromium --preview <path.png>
  python3 tests/audit-v52-balik2-overenie.py webkit
"""
from __future__ import annotations

import io
import os
from pathlib import Path
import runpy
import sys
from PIL import Image, ImageChops, ImageDraw, ImageStat
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import _pomocnik as pm  # noqa: E402

ROOT = pm.ROOT
d2 = runpy.run_path(str(ROOT / "tests/vlna-d2-vyskusaj-rodica.py"))
o2k = runpy.run_path(str(ROOT / "tests/ostrov-2k.py"))


def make_mid_save(lang="sk", baker_done=True, baker_sign=None, lv07=2):
    built = ["06"] + [f"{i:02d}" for i in range(1, 27) if i != 6]
    sv = d2["make_save"](lang, cards=d2["SAMPLE_CARDS"])
    sv["nastavenia"].update(jazyk=("sk" if lang == "sk" else "en"), jazykRozhrania=lang, zvolenyJazyk=True, rocnik=3, vek=9)
    p = sv["priebeh"]
    p["mince"] = 480
    p["hviezdy"] = 45
    p["mesto"] = {"meno": "Mestečko", "farba": None}
    p["postaveneDomy"] = built
    p["dom06"] = {"level": 3, "activated": True, "pets": ["psik"], "bought": {}, "paint": {}}
    p["veci"] = ["obyvacka-08", "obyvacka-05", "detska-03", "detska-05", "kuchyna-02"]
    p["vystavba"]["steps"] = {"domy": 26, "auto": 0, "tovarne": 0, "draha": 0, "stadion": 0}
    p["vystavba"]["district"] = {**p["vystavba"].get("district", {}), "sever": lv07}
    p["vystavba"]["levels"] = {h: (lv07 if h == "07" else 1) for h in built}
    p["vystavba"]["partial"] = {"domy": 3}
    if baker_done:
        p["ulohyObyvatelov"] = {"datum": "2027-01-01", "pekar": True}
    if baker_sign:
        p["atelier"] = {
            "v": 1,
            "tier": 3,
            "challenges": [],
            "crestSaved": False,
            "gallery": [],
            "b": baker_sign,
        }
    return sv


def make_full71(lang="sk"):
    full = o2k["make_save"]("full71", [], False)
    full["nastavenia"].update(jazyk=("sk" if lang == "sk" else "en"), jazykRozhrania=lang, zvolenyJazyk=True, rocnik=4, vek=10)
    return full


def compose_preview(tiles, out_path: Path):
    tw, th = 390, 560
    pad = 16
    hdr = 34
    cols, rows = 2, 2
    W = pad + cols * (tw + pad)
    H = pad + rows * (th + hdr + pad)
    sheet = Image.new("RGB", (W, H), (242, 236, 222))
    draw = ImageDraw.Draw(sheet)
    title_font = pm._font_for(13)
    for idx, (caption, img) in enumerate(tiles[:4]):
        r, c = divmod(idx, cols)
        x = pad + c * (tw + pad)
        y = pad + r * (th + hdr + pad)
        draw.rectangle([x, y, x + tw, y + hdr], fill=(23, 73, 62))
        draw.text((x + 10, y + 9), caption, fill=(255, 250, 240), font=title_font)
        im = img.convert("RGB")
        im.thumbnail((tw, th), Image.Resampling.LANCZOS)
        ox = x + (tw - im.width) // 2
        oy = y + hdr + (th - im.height) // 2
        draw.rectangle([x, y + hdr, x + tw, y + hdr + th], fill=(255, 250, 240))
        sheet.paste(im, (ox, oy))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)


def region_diff_mean(a: Image.Image, b: Image.Image) -> float:
    diff = ImageChops.difference(a.convert("RGB"), b.convert("RGB"))
    return float(sum(ImageStat.Stat(diff).mean) / 3.0)


def run_suite(browser, engine: str, preview_path: Path | None):
    errors: list[str] = []
    shots: list[tuple[str, Image.Image]] = []
    with pm.start_server() as base:
        # --- Scene 1 & 2: B2-1 Môj pokrok + B2-2 TTS touch targets ---
        sv1 = make_mid_save("sk", baker_done=True, baker_sign=None, lv07=2)
        ctx, p = pm.open_scene(browser, base, {pm.KEY: sv1}, size=(390, 844), dpr=2, fixed_time="2027-01-01T10:00:00Z", errors=errors)
        try:
            p.locator("#otvor-pokrok").click()
            p.wait_for_selector('[data-pokrok-pokracovat="1"]')
            p.wait_for_timeout(150)

            b21 = p.evaluate("""() => {
              const cont = document.querySelector('[data-pokrok-pokracovat="1"]');
              const contBtn = document.querySelector('[data-pokrok-pokracovat-btn="1"]');
              const det = document.querySelector('[data-pokrok-rozbal="1"]');
              const cs = getComputedStyle(contBtn);
              return {
                hasCont: Boolean(cont),
                text: cont?.innerText || '',
                btnBg: cs.backgroundColor,
                detOpen: Boolean(det?.open),
                detExists: Boolean(det),
                dlgOv: (() => { const d = document.querySelector('#stavba-panel'); return d.scrollWidth > d.clientWidth + 2; })(),
              };
            }""")
            assert b21["hasCont"] and "+5" in b21["text"] and "3/10" in b21["text"], b21
            assert b21["detExists"] and not b21["detOpen"], f"[{engine}] shortcuts should start collapsed: {b21}"
            assert not b21["dlgOv"], f"[{engine}] Môj pokrok overflow on 390x844: {b21}"
            # Emerald CTA check (#1f6f5b -> rgb(31, 111, 91))
            assert "31, 111, 91" in b21["btnBg"], f"[{engine}] expected emerald primary CTA, got {b21['btnBg']}"

            if preview_path:
                shots.append(("1. B2-1 Môj pokrok (1 CTA + zbalené)", Image.open(io.BytesIO(p.locator("#stavba-panel").screenshot())).convert("RGB")))

            # Expand shortcuts and verify calm uniform secondary buttons + painted B1 medallions
            p.locator('[data-pokrok-rozbal="1"] > summary').click()
            p.wait_for_timeout(140)
            exp = p.evaluate("""() => {
              const grid = document.querySelector('[data-pokrok-skratky="1"]');
              const cards = [...grid.querySelectorAll('.pokrok-kronika-karta')].map(c => {
                const ic = c.querySelector('.pokrok-kronika-ikona.fw-picture');
                const btn = c.querySelector('button');
                const r = ic ? ic.getBoundingClientRect() : null;
                return {
                  bgImg: ic ? getComputedStyle(ic).backgroundImage : '',
                  iw: r ? Math.round(r.width) : 0,
                  ih: r ? Math.round(r.height) : 0,
                  btnBg: btn ? getComputedStyle(btn).backgroundColor : '',
                };
              });
              return { ov: grid.scrollWidth > grid.clientWidth + 2, cards };
            }""")
            assert len(exp["cards"]) == 6 and not exp["ov"], exp
            for c in exp["cards"]:
                assert "ikony/obchod/" in c["bgImg"], c
                assert 36 <= c["iw"] <= 44 and 24 <= c["ih"] <= 30, c
                assert "31, 111, 91" not in c["btnBg"], f"[{engine}] secondary button must be calm, not emerald: {c}"

            # Narrow 320x568 check
            p.set_viewport_size({"width": 320, "height": 568})
            p.wait_for_timeout(120)
            ov320 = p.evaluate("() => { const d = document.querySelector('#stavba-panel'); return d.scrollWidth > d.clientWidth + 2; }")
            assert not ov320, f"[{engine}] Môj pokrok overflow on 320x568"
            p.set_viewport_size({"width": 390, "height": 844})
            p.wait_for_timeout(100)

            # Click primary Pokračovať -> opens school quiz
            p.locator('[data-pokrok-pokracovat-btn="1"]').click()
            p.wait_for_selector('#otazkovy-dialog[open] .otazka-hlava', timeout=10000)
            p.wait_for_timeout(200)

            # B2-2 TTS touch target checks across 390x844, 320x568, 844x390
            for vp in ((390, 844), (320, 568), (844, 390)):
                p.set_viewport_size({"width": vp[0], "height": vp[1]})
                p.wait_for_timeout(110)
                tts_info = p.evaluate("""() => {
                  const head = document.querySelector('#otazkovy-dialog .otazka-hlava');
                  const dlg = document.querySelector('#otazkovy-dialog');
                  const btns = [...head.querySelectorAll('.tts-btn')].map(b => {
                    const r = b.getBoundingClientRect();
                    return {
                      role: b.dataset.ttsRole || '',
                      w: Math.round(r.width * 10) / 10,
                      h: Math.round(r.height * 10) / 10,
                      l: r.left, t: r.top, r: r.right, b: r.bottom,
                      cap: (b.querySelector('.tts-popis')?.textContent || '').trim(),
                    };
                  });
                  let overlap = false;
                  for (let i = 0; i < btns.length; i++) {
                    for (let j = i + 1; j < btns.length; j++) {
                      const a = btns[i], b = btns[j];
                      if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1) overlap = true;
                    }
                  }
                  return {
                    display: getComputedStyle(head).display,
                    ov: dlg.scrollWidth > dlg.clientWidth + 2,
                    overlap,
                    btns,
                  };
                }""")
                assert tts_info["display"] == "flow-root", tts_info
                assert not tts_info["ov"], f"[{engine}] quiz overflow at {vp}: {tts_info}"
                assert not tts_info["overlap"], f"[{engine}] TTS overlap at {vp}: {tts_info}"
                assert len(tts_info["btns"]) >= 1, f"[{engine}] missing TTS buttons at {vp}"
                for b in tts_info["btns"]:
                    assert b["w"] >= 43.5 and b["h"] >= 43.5, f"[{engine}] TTS < 44x44 at {vp}: {b}"
                if any(b["role"] == "choices" for b in tts_info["btns"]):
                    q_btn = next(b for b in tts_info["btns"] if b["role"] == "question")
                    c_btn = next(b for b in tts_info["btns"] if b["role"] == "choices")
                    assert q_btn["cap"] and c_btn["cap"] and q_btn["cap"] != c_btn["cap"], f"[{engine}] captions must differ: {tts_info['btns']}"
                if preview_path and vp == (390, 844):
                    shots.append(("2. B2-2 TTS >= 44x44 px (390x844)", Image.open(io.BytesIO(p.locator("#otazkovy-dialog").screenshot())).convert("RGB")))

            p.locator("#otazka-spat").click()
            p.wait_for_function("!document.querySelector('#otazkovy-dialog[open]')")
        finally:
            ctx.close()

        # --- Scene 3: B2-3 Minihry grouped by intent on full71 + B2-1 full71 fallback + multi-lang pill/TTS ---
        langs = pm.langs_for_browser(engine)
        for lang in langs:
            sv_full = make_full71(lang)
            ctx_f, pf = pm.open_scene(browser, base, {pm.KEY: sv_full}, size=(390, 844), dpr=2, fixed_time="2027-01-01T10:00:00Z", errors=errors)
            try:
                pf.wait_for_selector('[data-mini-skupiny="1"]')
                pf.wait_for_timeout(120)
                if lang == "sk":
                    # Check full71 fallback in Môj pokrok
                    pf.locator("#otvor-pokrok").click()
                    pf.wait_for_selector('[data-pokrok-pokracovat="1"]')
                    assert pf.locator('[data-pokrok-pokracovat-btn="1"]').is_visible()
                    pf.locator("#stavba-panel .zavri").click()
                    pf.wait_for_timeout(100)

                for vp in ((320, 568), (390, 844), (844, 390)):
                    pf.set_viewport_size({"width": vp[0], "height": vp[1]})
                    pf.wait_for_timeout(110)
                    ginfo = pf.evaluate("""() => {
                      const strip = document.getElementById('island-subjects');
                      const pills = [...strip.querySelectorAll('.mini-skupina-btn')].map(b => {
                        const r = b.getBoundingClientRect();
                        const tx = b.querySelector('.mini-skupina-txt');
                        return {
                          id: b.dataset.miniSkupina,
                          txt: tx ? tx.textContent : '',
                          clip: tx ? (tx.scrollWidth > tx.clientWidth + 1) : false,
                          h: Math.round(r.height),
                          w: Math.round(r.width),
                          pressed: b.getAttribute('aria-pressed'),
                        };
                      });
                      const vis = [...strip.querySelectorAll('.mini-tile')].filter(t => !t.hidden);
                      const tops = vis.map(t => Math.round(t.getBoundingClientRect().top));
                      return {
                        ov: strip.scrollWidth > strip.clientWidth + 2,
                        sh: Math.round(strip.getBoundingClientRect().height),
                        pills,
                        visCount: vis.length,
                        rowSpread: tops.length ? Math.max(...tops) - Math.min(...tops) : 0,
                      };
                    }""")
                    assert not ginfo["ov"], f"[{engine}/{lang}] Minihry overflow at {vp}: {ginfo}"
                    assert len(ginfo["pills"]) == 4 and ginfo["visCount"] == 12, ginfo
                    for pill in ginfo["pills"]:
                        assert pill["h"] >= 43.5, f"[{engine}/{lang}] pill < 44px at {vp}: {pill}"
                        assert not pill["clip"], f"[{engine}/{lang}] pill text clipped at {vp}: {pill}"
                    if vp == (390, 844):
                        assert ginfo["sh"] <= 255, f"[{engine}/{lang}] full71 strip >255px on 390x844: {ginfo['sh']}"
                    if vp == (844, 390):
                        assert ginfo["rowSpread"] <= 4, f"[{engine}/{lang}] landscape tiles wrapped: {ginfo}"
                        assert ginfo["sh"] <= 115, f"[{engine}/{lang}] landscape strip >115px: {ginfo['sh']}"

                if lang == "sk":
                    pf.set_viewport_size({"width": 390, "height": 844})
                    pf.wait_for_timeout(100)
                    for grp, expected in (("create", 2), ("discover", 2), ("play", 8), ("all", 12)):
                        pf.locator(f'.mini-skupina-btn[data-mini-skupina="{grp}"]').click()
                        pf.wait_for_timeout(80)
                        vis_ids = pf.evaluate("() => [...document.querySelectorAll('.mini-tile')].filter(t => !t.hidden).map(t => t.dataset.game)")
                        assert len(vis_ids) == expected, f"[{engine}] group {grp}: expected {expected}, got {vis_ids}"
                        if grp == "create":
                            assert set(vis_ids) == {"hudba", "atelier"}, vis_ids
                        elif grp == "discover":
                            assert set(vis_ids) == {"kronika", "veda"}, vis_ids
                    if preview_path:
                        shots.append(("3. B2-3 Minihry (Hrať·Tvoriť·Objaviť)", Image.open(io.BytesIO(pf.screenshot())).convert("RGB")))
                else:
                    # Also verify de/ja TTS buttons >= 44x44 & zero overlap on 320x568 and 844x390
                    assert pf.evaluate("() => MestoKronika.open('holidays')") is True
                    pf.wait_for_selector('dialog[data-kronika="1"][open] .tts-btn.tts-why')
                    for vp in ((320, 568), (844, 390)):
                        pf.set_viewport_size({"width": vp[0], "height": vp[1]})
                        pf.wait_for_timeout(100)
                        wbox = pf.evaluate("""() => {
                          const d = document.querySelector('dialog[data-kronika="1"]');
                          const b = d.querySelector('.tts-btn.tts-why');
                          const r = b.getBoundingClientRect();
                          return { w: r.width, h: r.height, ov: d.scrollWidth > d.clientWidth + 2 };
                        }""")
                        assert wbox["w"] >= 43.5 and wbox["h"] >= 43.5 and not wbox["ov"], f"[{engine}/{lang}] TTS why issue at {vp}: {wbox}"
                    pf.locator('dialog[data-kronika="1"] .zavri').click()
            finally:
                ctx_f.close()

        # --- Scene 3b: Daily cap hides +5 reward in Pokračovať + unbuilt bakery 07 copy + L1 anchor ---
        sv_cap = make_mid_save("sk", baker_done=True, baker_sign=None, lv07=1)
        sv_cap["priebeh"]["denneOdmeny"] = {"datum": "2027-01-01", "mince": 500, "kroky": 12}
        # Set domy=5 and remove 07 so MestoStavba.view genuinely treats bakery 07 as unbuilt
        unbuilt_houses = ["06", "01", "02", "03", "04", "05"]
        sv_cap["priebeh"]["postaveneDomy"] = unbuilt_houses
        sv_cap["priebeh"]["vystavba"]["steps"]["domy"] = 5
        sv_cap["priebeh"]["vystavba"]["levels"] = {h: 1 for h in unbuilt_houses}
        ctx_c, pc = pm.open_scene(browser, base, {pm.KEY: sv_cap}, size=(390, 844), dpr=2, fixed_time="2027-01-01T10:00:00Z", errors=errors)
        try:
            pc.locator("#otvor-pokrok").click()
            pc.wait_for_selector('[data-pokrok-pokracovat="1"]')
            cap_txt = pc.locator('[data-pokrok-pokracovat="1"]').inner_text()
            assert "+5" not in cap_txt, f"[{engine}] Expected daily cap to hide +5 reward: {cap_txt}"
            pc.locator("#stavba-panel .zavri").click()
            pc.wait_for_timeout(100)

            assert pc.evaluate("() => MestoAtelier.open('baker')") is True
            pc.wait_for_selector('[data-atelier-save-baker="1"]')
            pc.locator('[data-atelier-save-baker="1"]').click()
            pc.wait_for_selector('[data-atelier-status="1"]', timeout=5000)
            st_txt = pc.locator('[data-atelier-status="1"]').inner_text()
            assert "visí nad pekárňou" not in st_txt, f"[{engine}] False hanging message when 07 unbuilt: {st_txt}"
            assert pc.locator('[data-atelier-baker-map="1"]').count() == 0
            pc.locator('dialog[data-atelier="1"] .zavri').click()
        finally:
            ctx_c.close()

        # Verify L1 anchor coordinate [1594, 616]
        sv_l1 = make_mid_save("sk", baker_done=True, baker_sign={"shape": "round", "c1": "gold", "c2": "coral", "motif": "bread"}, lv07=1)
        ctx_l1, pl1 = pm.open_scene(browser, base, {pm.KEY: sv_l1}, size=(390, 844), dpr=2, fixed_time="2027-01-01T10:00:00Z", errors=errors)
        try:
            l1_meta = pl1.evaluate("() => window.aktivnyOstrov.metrics().bakerSign")
            assert l1_meta and l1_meta["level"] == 1 and l1_meta["x"] == 1594 and l1_meta["y"] == 616, l1_meta
        finally:
            ctx_l1.close()

        # --- Scene 4: B2-4 Live Baker Sign on 07 (L2) + thank-you + Kronika "Poď na pláž" ---
        sv_no_sign = make_mid_save("sk", baker_done=True, baker_sign=None, lv07=2)
        ctx_b, pb = pm.open_scene(browser, base, {pm.KEY: sv_no_sign}, size=(390, 844), dpr=2, fixed_time="2027-01-01T10:00:00Z", errors=errors)
        try:
            assert pb.evaluate("() => window.aktivnyOstrov.metrics().bakerSign") is None
            pb.evaluate("() => window.aktivnyOstrov.focusObject('07', 2.2)")
            pb.wait_for_timeout(200)
            before_crop = Image.open(io.BytesIO(pb.locator("#ostrov").screenshot())).convert("RGB")

            # Open Art Studio baker tab, pick pretzel, save
            assert pb.evaluate("() => MestoAtelier.open('baker')") is True
            pb.wait_for_selector('dialog[data-atelier="1"][open]')
            pb.wait_for_timeout(120)
            pb.locator('dialog[data-atelier="1"] button:has-text("Praclík")').click()
            pb.locator('[data-atelier-save-baker="1"]').click()
            pb.wait_for_selector('[data-atelier-baker-map="1"]', timeout=5000)
            pb.wait_for_timeout(180)

            sign_meta = pb.evaluate("() => window.aktivnyOstrov.metrics().bakerSign")
            assert sign_meta and sign_meta["id"] == "07" and sign_meta["level"] == 2, sign_meta

            # Click "Pozrieť nad pekárňou"
            pb.locator('[data-atelier-baker-map="1"]').click()
            pb.wait_for_function("!document.querySelector('dialog[data-atelier=\"1\"][open]')")
            pb.wait_for_timeout(220)
            after_crop = Image.open(io.BytesIO(pb.locator("#ostrov").screenshot())).convert("RGB")
            cw, ch = before_crop.size
            cbox = (int(cw * 0.3), int(ch * 0.3), int(cw * 0.7), int(ch * 0.7))
            diff = region_diff_mean(before_crop.crop(cbox), after_crop.crop(cbox))
            assert diff > 0.15, f"[{engine}] Expected visible pixel diff on bakery 07 after hanging sign, got {diff:.3f}"

            thanks_text = pb.evaluate("() => ({ hidden: document.getElementById('ostrov-popis').hidden, text: document.getElementById('ostrov-popis').textContent, tag: document.getElementById('ostrov-popis').dataset.pekarPodakovanie })")
            assert not thanks_text["hidden"] and thanks_text["tag"] == "1" and "Praclík" in thanks_text["text"], thanks_text

            if preview_path:
                # Crop clean close-up of bakery 07 with sign + thank-you pill
                shots.append(("4. B2-4 Výveska na 07 + poďakovanie", Image.open(io.BytesIO(pb.screenshot())).convert("RGB")))

            # Verify direct selectObject("07") also triggers warm baker thank-you
            pb.evaluate("() => { document.getElementById('ostrov-popis').hidden = true; window.aktivnyOstrov.selectObject('07'); }")
            pb.wait_for_timeout(120)
            t2 = pb.evaluate("() => document.getElementById('ostrov-popis').textContent")
            assert "Praclík" in t2, t2

            # Verify Baker resident story card praises the hanging sign & offers map button
            assert pb.evaluate("() => MestoUlohyObyvatelov.open('pekar')") is True
            pb.wait_for_selector('[data-story-souvenir="pekar"]')
            souv = pb.locator('[data-story-souvenir="pekar"]').inner_text()
            assert "Praclík" in souv and "pekár" in souv.lower(), souv
            assert pb.locator('[data-story-baker-map="1"]').is_visible()
            pb.locator('[data-story-baker-map="1"]').click()
            pb.wait_for_timeout(150)

            # Verify Kronika "Poď na pláž" on D (2027-01-01) closes Kronika & opens beach festival
            assert pb.evaluate("() => MestoKronika.open('holidays')") is True
            pb.wait_for_selector('[data-sviatok-na-plaz="1"]')
            beach_btn = pb.locator('[data-sviatok-na-plaz="1"]').first
            assert beach_btn.bounding_box()["height"] >= 43.5
            # Verify .tts-why in Kronika >= 44x44
            why_box = pb.locator('dialog[data-kronika="1"] .tts-btn.tts-why').first.bounding_box()
            assert why_box["width"] >= 43.5 and why_box["height"] >= 43.5, why_box
            beach_btn.click()
            pb.wait_for_selector('dialog.plaz-slavnost[open]', timeout=8000)
            assert pb.locator('dialog[data-kronika="1"][open]').count() == 0
        finally:
            ctx_b.close()

        # Verify Kronika "Poď na pláž" on D-1 (eve), D+1 (after), and absent on 2026-12-15
        for dt, should_show in (("2026-12-31", True), ("2027-01-02", True), ("2026-12-15", False)):
            ctx_d, pd = pm.open_scene(browser, base, {pm.KEY: make_mid_save("sk")}, size=(390, 844), dpr=2, fixed_time=f"{dt}T10:00:00Z", errors=errors)
            try:
                assert pd.evaluate("() => MestoKronika.open('holidays')") is True
                pd.wait_for_selector('dialog[data-kronika="1"][open]')
                pd.wait_for_timeout(120)
                cnt = pd.locator('[data-sviatok-na-plaz="1"]').count()
                if should_show:
                    assert cnt == 1, f"[{engine}] expected 1 Go-to-beach CTA on {dt}, got {cnt}"
                else:
                    assert cnt == 0, f"[{engine}] expected 0 Go-to-beach CTAs on {dt}, got {cnt}"
            finally:
                ctx_d.close()

        assert not errors, f"[{engine}] Runtime/HTTP errors: {errors}"
        if preview_path and len(shots) == 4:
            compose_preview(shots, preview_path)
            print(f"Saved preview PNG: {preview_path}", flush=True)
        print(f"PASS audit-v52-balik2-overenie ({engine}): B2-1..B2-4 OK, pixelDiff07={diff:.2f}, errors=0", flush=True)


def main():
    engine = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] in ("chromium", "webkit") else "chromium"
    preview_path = None
    if "--preview" in sys.argv:
        i = sys.argv.index("--preview")
        if i + 1 < len(sys.argv):
            preview_path = Path(sys.argv[i + 1])
    with sync_playwright() as pw:
        opts = dict(executable_path=os.getenv(engine.upper() + "_PATH"))
        if engine == "chromium":
            opts["args"] = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"]
        browser = getattr(pw, engine).launch(**opts)
        try:
            run_suite(browser, engine, preview_path)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
