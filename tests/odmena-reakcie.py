#!/usr/bin/env python3
"""Audiovizuálne odmeny a reakcie na odpovede (MestoOdmena) regression + preview suite.

Runs sequentially in Chromium and WebKit (never in parallel).
Usage:
  python3 tests/odmena-reakcie.py
  python3 tests/odmena-reakcie.py --preview /path/to/art_dir
  python3 tests/odmena-reakcie.py --browser chromium
"""
from __future__ import annotations

import argparse
import functools
import io
import json
import runpy
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
o2k = runpy.run_path(str(ROOT / "tests/ostrov-2k.py"))

READY = """window.aktivnyOstrov?.snapshot()?.width === 2720 &&
  !document.querySelector('#ostrov canvas[aria-busy]') &&
  document.body.dataset.pohlad === 'hra' &&
  typeof MestoOdmena !== 'undefined'"""

LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def open_game(browser, base, save, reduced_motion=False, viewport=(390, 844)):
    errors: list[str] = []
    ctx = browser.new_context(
        viewport={"width": viewport[0], "height": viewport[1]},
        device_scale_factor=2 if reduced_motion is False else 1,
        is_mobile=True,
        has_touch=True,
        locale="sk-SK",
        timezone_id="Europe/Bratislava",
        reduced_motion="reduce" if reduced_motion else "no-preference",
    )
    p = ctx.new_page()
    p.set_default_timeout(25000)
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    p.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    p.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 else None)
    p.route("https://**/*", lambda r: r.fulfill(body="", content_type="application/javascript"))
    p.clock.set_fixed_time("2026-07-14T10:00:00Z")
    p.add_init_script(f"""
      if (window === top && !localStorage.getItem('mestecko-vedomosti-stav')) {{
        localStorage.setItem('mestecko-vedomosti-stav', JSON.stringify({json.dumps(save)}));
      }}
      window.readV7 = () => JSON.parse(localStorage.getItem('mestecko-vedomosti-stav'));
    """)
    p.goto(f"{base}/hra/index.html", wait_until="domcontentloaded")
    p.wait_for_function(READY)
    p.wait_for_timeout(250)
    return ctx, p, errors


def check_unit_and_dom(p, name: str):
    # 1. All 7 languages deterministic & non-empty
    lang_res = p.evaluate(f"""() => {{
      const langs = {json.dumps(LANGS)};
      const out = {{}};
      for (const l of langs) {{
        const a = MestoOdmena.classify({{ token: 'det-42', correct: true, streak: 1, lang: l }});
        const b = MestoOdmena.classify({{ token: 'det-42', correct: true, streak: 1, lang: l }});
        const s = MestoOdmena.classify({{ token: 'str-5', correct: true, streak: 5, lang: l }});
        const r = MestoOdmena.classify({{ token: 'rep-1', correct: true, repaired: true, streak: 2, lang: l }});
        const o = MestoOdmena.classify({{ token: 'ode-1', correct: true, step: true, streak: 4, lang: l }});
        const pt = MestoOdmena.classify({{ token: 'pt-1', partial: true, lang: l }});
        const w = MestoOdmena.classify({{ token: 'w-1', correct: false, wrongStreak: 1, lang: l }});
        const c = MestoOdmena.classify({{ token: 'w-2', correct: false, wrongStreak: 2, lang: l }});
        if (a.headline !== b.headline || !a.headline || !s.pill || !r.headline || !o.pill || !pt.headline || !w.headline || !c.headline) {{
          throw Error('Bad copy for ' + l);
        }}
        if (!s.pill.includes('5')) throw Error('Streak count missing for ' + l + ': ' + s.pill);
        out[l] = a.headline;
      }}
      return out;
    }}""")
    assert len(lang_res) == 7, lang_res

    # 2. Streak progression, idempotent token cache, mute & hidden guards
    prog = p.evaluate("""() => {
      MestoOdmena.reset();
      const s1 = MestoOdmena.recordAndPlay({ token: 't1', correct: true, lang: 'sk', soundEnabled: false });
      const s1dup = MestoOdmena.recordAndPlay({ token: 't1', correct: true, lang: 'sk', soundEnabled: true });
      const s2 = MestoOdmena.recordAndPlay({ token: 't2', correct: true, lang: 'sk', soundEnabled: false });
      const s3 = MestoOdmena.recordAndPlay({ token: 't3', correct: true, lang: 'sk', soundEnabled: false });
      const s4 = MestoOdmena.recordAndPlay({ token: 't4', partial: true, lang: 'sk', soundEnabled: false });
      const s5 = MestoOdmena.recordAndPlay({ token: 't5', correct: true, lang: 'sk', soundEnabled: false });
      const s6 = MestoOdmena.recordAndPlay({ token: 't6', correct: true, lang: 'sk', soundEnabled: false });
      const rep = MestoOdmena.recordAndPlay({ token: 't7', correct: true, repaired: true, lang: 'sk', soundEnabled: false });
      const ode = MestoOdmena.recordAndPlay({ token: 't8', correct: true, step: true, lang: 'sk', soundEnabled: false });
      const w1 = MestoOdmena.recordAndPlay({ token: 't9', correct: false, lang: 'sk', soundEnabled: false });
      const w2 = MestoOdmena.recordAndPlay({ token: 't10', correct: false, lang: 'sk', soundEnabled: false });
      // Hidden tab must not play audio even with soundEnabled: true
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      MestoOdmena.recordAndPlay({ token: 't11', correct: true, lang: 'sk', soundEnabled: true });
      delete document.hidden;
      const m = MestoOdmena.metrics();
      return {
        s1: s1.mood, s1dupFresh: s1dup.fresh, s1dupStreak: s1dup.streak,
        s2Streak: s2.streak, s3Mood: s3.mood,
        s4Mood: s4.mood, s4Streak: s4.streak,
        s5Streak: s5.streak, s6Mood: s6.mood, s6Fanfare: s6.fanfare,
        repMood: rep.mood, odeMood: ode.mood,
        w1Comfort: w1.comfort, w2Comfort: w2.comfort,
        audioPlayedCount: m.audioPlayedCount,
      };
    }""")
    assert prog == {
        "s1": "happy", "s1dupFresh": False, "s1dupStreak": 1,
        "s2Streak": 2, "s3Mood": "streak",
        "s4Mood": "partial", "s4Streak": 3,
        "s5Streak": 4, "s6Mood": "streak", "s6Fanfare": True,
        "repMood": "repaired", "odeMood": "ode",
        "w1Comfort": False, "w2Comfort": True,
        "audioPlayedCount": 0,
    }, prog

    # 3. Outfit SVG reflection & sibling placement + 2-phase wrong arc (cloud -> lightbulb)
    dom_check = p.evaluate("""() => {
      const host = document.createElement('div');
      host.className = 'ucebna-uloha';
      const anchor = document.createElement('div');
      anchor.id = 'test-vysledok';
      const origP = document.createElement('p');
      origP.textContent = 'Pôvodný text';
      anchor.append(origP);
      host.append(anchor);
      document.body.append(host);

      const infoWrong = MestoOdmena.classify({ token: 'dw1', correct: false, wrongStreak: 1, lang: 'sk' });
      const st1 = MestoOdmena.mount(host, anchor, infoWrong, { ozdoby: {}, animate: true });
      const phase1HasSad = st1.classList.contains('faza-sklesnutie');
      const anchorUnchanged = anchor.children.length === 1 && anchor.children[0].textContent === 'Pôvodný text';
      const isSiblingBefore = st1.nextElementSibling === anchor;

      const sDef = MestoOdmena.buildMascot('happy', {}).outerHTML;
      const sLagoon = MestoOdmena.buildMascot('happy', { tricko: true, ciapka: true, okuliare: true }).outerHTML;
      const sSuit = MestoOdmena.buildMascot('ode', { kostym: true, okuliare: true }).outerHTML;

      return {
        phase1HasSad,
        anchorUnchanged,
        isSiblingBefore,
        defOchre: sDef.includes('#d9842b') && !sDef.includes('odmena-ciapka'),
        lagoonCapGlasses: sLagoon.includes('#1e8c7e') && sLagoon.includes('odmena-ciapka') && sLagoon.includes('odmena-okuliare'),
        suitVisorCrown: sSuit.includes('odmena-prilba') && sSuit.includes('odmena-stity') && sSuit.includes('odmena-koruna'),
      };
    }""")
    assert all(dom_check.values()), dom_check

    # Wait for 2-phase transition (.faza-sklesnutie -> .faza-aha after 700ms)
    p.wait_for_function("() => document.querySelector('.odmena-mood-wrong')?.classList.contains('faza-aha')", timeout=2500)
    p.wait_for_timeout(420)
    bulb_state = p.evaluate("""() => {
      const st = document.querySelector('.odmena-mood-wrong');
      const cloudOp = parseFloat(getComputedStyle(st.querySelector('.odmena-mrak')).opacity);
      const bulbOp = parseFloat(getComputedStyle(st.querySelector('.odmena-ziarovka')).opacity);
      st.parentElement.remove();
      return { cloudOp, bulbOp };
    }""")
    assert bulb_state["cloudOp"] <= 0.15 and bulb_state["bulbOp"] >= 0.85, bulb_state
    print(f"  [{name}] 7 languages, streak, outfits, sibling mount & 2-phase cloud->bulb PASS ({bulb_state})", flush=True)


def check_reduced_motion(browser, base, name: str):
    ctx, p, errs = open_game(browser, base, o2k["make_save"]("full71"), reduced_motion=True)
    try:
        rm = p.evaluate("""() => {
          const host = document.createElement('div');
          const anchor = document.createElement('div');
          anchor.id = 'rm-vysledok';
          host.append(anchor);
          document.body.append(host);
          const infoW = MestoOdmena.classify({ token: 'rmw', correct: false, wrongStreak: 1, lang: 'sk' });
          const stW = MestoOdmena.mount(host, anchor, infoW, { animate: true });
          const infoO = MestoOdmena.classify({ token: 'rmo', correct: true, step: true, lang: 'sk' });
          const stO = MestoOdmena.mount(host, anchor, infoO, { animate: true });
          const res = {
            reducedFlag: MestoOdmena.metrics().reducedMotion,
            wrongStartsAha: stW.classList.contains('faza-aha') && !stW.classList.contains('faza-sklesnutie'),
            odeParticles: stO.querySelectorAll('.odmena-castice').length,
            odeAnim: getComputedStyle(stO.querySelector('.odmena-telo')).animationName,
          };
          host.remove();
          return res;
        }""")
        assert rm["reducedFlag"] and rm["wrongStartsAha"] and rm["odeParticles"] == 0 and rm["odeAnim"] == "none", rm
        assert not errs, errs
        print(f"  [{name}] prefers-reduced-motion PASS ({rm})", flush=True)
    finally:
        ctx.close()


def check_live_school_flow(p, name: str):
    p.evaluate("MestoOdmena.reset()")
    p.evaluate('document.querySelector(\'[data-akcia="matematika"]\').click()')
    p.wait_for_selector("#otazkovy-dialog[open] .ucebna-uloha", timeout=15000)

    # Answer live question inside the real school modal (via visible buttons or numeric input)
    prompt_state = p.evaluate("""() => {
      const form = document.querySelector('#otazkovy-dialog .ucebna-uloha');
      return {
        hasChoice: form.querySelectorAll('.volba-tlacidlo').length > 0,
        hasInput: !!form.querySelector('input[type="text"], input[inputmode]'),
      };
    }""")
    if prompt_state["hasChoice"]:
        p.locator("#otazkovy-dialog .volba-tlacidlo").first.click()
        confirm = p.locator("#otazkovy-dialog .volba-potvrdit")
        if confirm.count() > 0 and confirm.is_visible():
            if confirm.is_enabled():
                confirm.click()
            else:
                p.locator("#otazkovy-dialog .volba-tlacidlo").nth(1).click()
                confirm.click()
    elif prompt_state["hasInput"]:
        p.locator('#otazkovy-dialog input[type="text"], #otazkovy-dialog input[inputmode]').first.fill("42")
        p.locator('#otazkovy-dialog button[type="submit"], #otazkovy-dialog .hlavne').first.click()

    p.wait_for_selector("#vysledok", timeout=10000)
    live = p.evaluate("""() => {
      const msg = document.querySelector('#vysledok');
      const stage = msg.previousElementSibling;
      return {
        hasStageSibling: Boolean(stage && stage.classList.contains('odmena-scena')),
        stageInsideMsg: Boolean(msg.querySelector('.odmena-scena')),
        msgText: msg.innerText,
        v7Ok: platnyHernyStav(readV7(), 7),
        audioPlayed: MestoOdmena.metrics().audioPlayedCount,
        mood: stage?.dataset?.mood || null,
      };
    }""")
    assert live["hasStageSibling"] and not live["stageInsideMsg"] and live["v7Ok"], live
    assert live["audioPlayed"] == 0, live  # default save is muted (zvuk: false)

    # Only test reload persistence when the answer stays on screen (wrong/bonus/exam)
    if live["mood"] in ("wrong", "partial", "examLow"):
        orig_text = live["msgText"]
        p.reload(wait_until="domcontentloaded")
        p.wait_for_function(READY)
        p.evaluate('document.querySelector(\'[data-akcia="matematika"]\').click()')
        p.wait_for_selector("#vysledok", timeout=15000)
        reloaded = p.evaluate("""() => ({
          msgText: document.querySelector('#vysledok').innerText,
          hasStageSibling: Boolean(document.querySelector('#vysledok').previousElementSibling?.classList.contains('odmena-scena')),
          stageStaticka: Boolean(document.querySelector('#vysledok').previousElementSibling?.classList.contains('odmena-staticka')),
          audioPlayed: MestoOdmena.metrics().audioPlayedCount,
        })""")
        assert reloaded["msgText"] == orig_text and reloaded["hasStageSibling"] and reloaded["stageStaticka"] and reloaded["audioPlayed"] == 0, reloaded

    print(f"  [{name}] Live school flow + reload parity + v7 valid PASS (mood={live['mood']})", flush=True)


def capture_preview(browser, base, out_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    ctx, p, errs = open_game(browser, base, o2k["make_save"]("full71"), viewport=(1080, 960))
    try:
        # Build clean 3x2 showcase board using the REAL game CSS (.odmena-scena, #vysledok, panely.css)
        p.evaluate("""() => {
          document.querySelectorAll('#showcase-root').forEach(el => el.remove());
          const root = document.createElement('div');
          root.id = 'showcase-root';
          Object.assign(root.style, {
            position: 'fixed', inset: '0', zIndex: '99999',
            background: 'linear-gradient(160deg,#15383e,#1e4d4f)',
            padding: '22px', overflow: 'auto', fontFamily: '"DejaVu Sans", system-ui, sans-serif',
            color: '#fffaf0',
          });
          const h = document.createElement('div');
          h.innerHTML = '<strong style="font-size:20px;color:#fde68a">Mestečko vedomostí · Audiovizuálne odmeny a reakcie</strong><div style="font-size:13px;color:#cbd5e1;margin:4px 0 16px">100 % vektorové SVG + CSS + Web Audio (+0,00 MiB bitmapovej RAM) · 7 jazykov · vlastná postavička hráča</div>';
          const grid = document.createElement('div');
          Object.assign(grid.style, {
            display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px',
          });
          const cases = [
            { label: '1× správne (bežná · terakota)', cls: 'stav-dobre', txt: 'Správne!\\n+10 🪙', opts: { token: 'pv1', correct: true, streak: 1, lang: 'sk' }, ozdoby: {}, animate: true },
            { label: '5× séria + fanfára (lagoon + čiapka)', cls: 'stav-dobre', txt: 'Správne!\\n+10 🪙', opts: { token: 'pv2', correct: true, streak: 5, lang: 'sk' }, ozdoby: { tricko: true, ciapka: true }, animate: true },
            { label: 'Opravená chyba 💪 (okuliare)', cls: 'stav-dobre', txt: 'Správne!\\n+10 🪙', opts: { token: 'pv3', correct: true, repaired: true, streak: 2, lang: 'sk' }, ozdoby: { okuliare: true }, animate: true },
            { label: 'Veľká óda + korunka 👑 (skafander)', cls: 'stav-dobre', txt: 'Správne!\\nNová úroveň domu +10 🪙', opts: { token: 'pv4', correct: true, step: true, badge: true, streak: 10, lang: 'sk' }, ozdoby: { kostym: true, okuliare: true }, animate: true },
            { label: 'Čiastočná (1 z 2 · lagúna)', cls: 'stav-ciastocna', txt: 'Jedna správna odpoveď z dvoch · polovica odmeny', opts: { token: 'pv5', partial: true, lang: 'sk' }, ozdoby: { tricko: true }, animate: true },
            { label: 'Nesprávna · fáza 1 (☁️) → fáza 2 (💡)', cls: 'stav-chyba', txt: 'Správna odpoveď · 72\\n8 × 9 = 72', opts: { token: 'pv6', correct: false, wrongStreak: 1, lang: 'sk' }, ozdoby: { ciapka: true }, animate: true },
          ];
          window.__showcaseStages = [];
          for (const c of cases) {
            const card = document.createElement('div');
            Object.assign(card.style, {
              background: '#fffdf6', color: '#243433', borderRadius: '18px', padding: '12px',
              boxShadow: '0 10px 26px rgba(0,0,0,0.22)',
            });
            const lbl = document.createElement('div');
            lbl.textContent = c.label;
            Object.assign(lbl.style, { fontSize: '12px', fontWeight: '700', color: '#516462', marginBottom: '8px' });
            const task = document.createElement('div');
            task.className = 'ucebna-uloha';
            const msg = document.createElement('div');
            msg.id = 'vysledok';
            msg.className = c.cls;
            const lines = c.txt.split('\\n');
            const hh = document.createElement('h3'); hh.textContent = lines[0]; hh.style.margin = '0 0 4px'; hh.style.fontSize = '15px';
            msg.append(hh);
            for (let i = 1; i < lines.length; i++) {
              const pp = document.createElement('p'); pp.textContent = lines[i]; pp.style.margin = '0'; pp.style.fontSize = '13px'; msg.append(pp);
            }
            Object.assign(msg.style, { padding: '10px 12px', borderRadius: '12px', border: '1px solid rgba(23,73,62,.15)' });
            task.append(msg);
            const info = MestoOdmena.classify(c.opts);
            const st = MestoOdmena.mount(task, msg, info, { ozdoby: c.ozdoby, lang: 'sk', animate: c.animate });
            window.__showcaseStages.push({ key: c.opts.token, el: st });
            card.append(lbl, task);
            grid.append(card);
          }
          root.append(h, grid);
          document.body.append(root);
        }""")

        # Capture 10-frame animated GIF showing live particles + hop + cloud->lightbulb arc!
        frames: list[Image.Image] = []
        frame_delays = [0, 120, 120, 120, 140, 160, 180, 200, 220, 220]
        peak_board = None
        for idx, wait_ms in enumerate(frame_delays):
            if wait_ms:
                p.wait_for_timeout(wait_ms)
            raw = p.screenshot(type="png", full_page=False)
            im = Image.open(io.BytesIO(raw)).convert("RGB")
            cw, ch = im.size
            crop = im.crop((0, 0, cw, min(ch, int(cw * 0.56))))
            if idx == 2:
                peak_board = crop
            frames.append(crop.resize((900, int(900 * crop.height / crop.width)), Image.Resampling.LANCZOS))

        # Render two deterministic transition-free comparison tiles for Phase 1 (cloud) vs Phase 2 (lightbulb)
        p.evaluate("""() => {
          document.querySelectorAll('#cmp-strip').forEach(el => el.remove());
          const strip = document.createElement('div');
          strip.id = 'cmp-strip';
          Object.assign(strip.style, {
            position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: '100000',
            background: '#15383e', padding: '14px 22px 18px',
            display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px',
            fontFamily: '"DejaVu Sans", system-ui, sans-serif',
          });
          const makeTile = (title, col, phaseCls) => {
            const box = document.createElement('div');
            const lbl = document.createElement('div');
            lbl.textContent = title;
            Object.assign(lbl.style, { fontSize: '13px', fontWeight: '700', color: col, marginBottom: '8px' });
            const card = document.createElement('div');
            Object.assign(card.style, {
              background: '#fffdf6', color: '#243433', borderRadius: '16px', padding: '12px',
              boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
            });
            const task = document.createElement('div');
            task.className = 'ucebna-uloha';
            const msg = document.createElement('div');
            msg.id = 'vysledok';
            msg.className = 'stav-chyba';
            const hh = document.createElement('h3');
            hh.textContent = 'Správna odpoveď · 72';
            hh.style.margin = '0 0 4px'; hh.style.fontSize = '15px';
            const pp = document.createElement('p');
            pp.textContent = '8 × 9 = 72';
            pp.style.margin = '0'; pp.style.fontSize = '13px';
            msg.append(hh, pp);
            Object.assign(msg.style, { padding: '10px 12px', borderRadius: '12px', border: '1px solid rgba(204,130,72,.45)' });
            task.append(msg);
            const info = MestoOdmena.classify({ token: 'cmp-' + phaseCls, correct: false, wrongStreak: 1, lang: 'sk' });
            const st = MestoOdmena.mount(task, msg, info, { ozdoby: { ciapka: true }, lang: 'sk', animate: false });
            st.classList.remove('faza-sklesnutie', 'faza-aha');
            st.classList.add(phaseCls);
            st.querySelectorAll('.odmena-mrak, .odmena-tvar-sad, .odmena-ziarovka, .odmena-tvar-aha').forEach(el => {
              el.style.transition = 'none';
            });
            // Force exact visible state for deterministic screenshot
            const isAha = phaseCls === 'faza-aha';
            const cloud = st.querySelector('.odmena-mrak');
            const sad = st.querySelector('.odmena-tvar-sad');
            const bulb = st.querySelector('.odmena-ziarovka');
            const aha = st.querySelector('.odmena-tvar-aha');
            if (cloud) cloud.style.opacity = isAha ? '0' : '1';
            if (sad) sad.style.opacity = isAha ? '0' : '1';
            if (bulb) { bulb.style.opacity = isAha ? '1' : '0'; bulb.style.transform = isAha ? 'scale(1)' : 'scale(0.7)'; }
            if (aha) { aha.style.opacity = isAha ? '1' : '0'; aha.style.transform = 'scale(1)'; }
            card.append(task);
            box.append(lbl, card);
            return box;
          };
          strip.append(
            makeTile('Fáza 1 (0–0,7 s): sklesnutie + mráčik', '#fde047', 'faza-sklesnutie'),
            makeTile('Fáza 2 (po 0,7 s): narovnanie + žiarovka (Aha!)', '#86efac', 'faza-aha')
          );
          document.body.append(strip);
        }""")
        p.wait_for_timeout(80)
        strip_raw = p.locator("#cmp-strip").screenshot(type="png")
        strip_im = Image.open(io.BytesIO(strip_raw)).convert("RGB")

        main_im = peak_board if peak_board is not None else frames[0]
        w = main_im.width
        strip_h = int(w * strip_im.height / max(1, strip_im.width))
        out_png = Image.new("RGB", (w, main_im.height + strip_h), (21, 56, 62))
        out_png.paste(main_im, (0, 0))
        out_png.paste(strip_im.resize((w, strip_h), Image.Resampling.LANCZOS), (0, main_im.height))

        png_path = out_dir / "nahlad_odmeny_reakcie.png"
        gif_path = out_dir / "nahlad_odmeny_animacie.gif"
        out_png.save(png_path, format="PNG")
        frames[0].save(
            gif_path,
            format="GIF",
            save_all=True,
            append_images=frames[1:],
            duration=180,
            loop=0,
            optimize=True,
        )
        assert not errs, errs
        print(f"SAVED PREVIEW: {png_path} ({png_path.stat().st_size} B), {gif_path} ({gif_path.stat().st_size} B)", flush=True)
    finally:
        ctx.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--browser", choices=["chromium", "webkit", "both"], default="both")
    ap.add_argument("--preview", type=str, default=None)
    args = ap.parse_args()

    browsers = ["chromium", "webkit"] if args.browser == "both" else [args.browser]
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    base = f"http://127.0.0.1:{port}"
    threading.Thread(target=server.serve_forever, daemon=True).start()

    try:
        with sync_playwright() as pw:
            for name in browsers:
                btype = getattr(pw, name)
                browser = btype.launch(headless=True)
                try:
                    ctx, p, errs = open_game(browser, base, o2k["make_save"]("full71"))
                    try:
                        check_unit_and_dom(p, name)
                        check_live_school_flow(p, name)
                        assert not errs, errs
                    finally:
                        ctx.close()
                    check_reduced_motion(browser, base, name)
                    if args.preview and name == "chromium":
                        capture_preview(browser, base, Path(args.preview))
                finally:
                    browser.close()
                print(f"PASS {name}", flush=True)
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
