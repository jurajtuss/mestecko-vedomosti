import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const LANGS = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"];

function makeMockCtx() {
  const calls = [];
  const rec = (name) => (...args) => { calls.push([name, args]); };
  return {
    calls,
    save: rec("save"),
    restore: rec("restore"),
    translate: rec("translate"),
    scale: rec("scale"),
    rotate: rec("rotate"),
    beginPath: rec("beginPath"),
    closePath: rec("closePath"),
    moveTo: rec("moveTo"),
    lineTo: rec("lineTo"),
    quadraticCurveTo: rec("quadraticCurveTo"),
    bezierCurveTo: rec("bezierCurveTo"),
    arc: rec("arc"),
    ellipse: rec("ellipse"),
    clip: rec("clip"),
    fill: rec("fill"),
    stroke: rec("stroke"),
    fillRect: rec("fillRect"),
    strokeRect: rec("strokeRect"),
    clearRect: rec("clearRect"),
    fillText: rec("fillText"),
    setLineDash: rec("setLineDash"),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "",
    lineJoin: "",
    font: "",
    textAlign: "",
    textBaseline: "",
    filter: "none",
  };
}

// 1. MestoHlas.shortLabelsFor across all 7 languages + distinct q vs opts
{
  const ctx = vm.createContext({ console, Map, Set, Object, Array, String, Number, Boolean, JSON, Math, RegExp });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(read("hra/js/tts.js"), ctx, { filename: "tts.js" });
  const H = ctx.MestoHlas;
  assert.equal(typeof H.shortLabelsFor, "function");
  for (const lang of LANGS) {
    const s = H.shortLabelsFor(lang);
    assert.ok(s.q && s.q.trim().length > 0, `tts q empty for ${lang}`);
    assert.ok(s.opts && s.opts.trim().length > 0, `tts opts empty for ${lang}`);
    assert.notEqual(s.q, s.opts, `tts q and opts must differ for ${lang}`);
    if (lang !== "en") assert.notEqual(s.q, "Question", `EN leak in tts q for ${lang}`);
    if (lang !== "sk") assert.notEqual(s.q, "Otázka", `SK leak in tts q for ${lang}`);
  }
}

// 2. MestoSviatky.uiText().goToBeachBtn across 7 languages + activeFestival on D-1/D/D+1 vs non-festival day
{
  const ctx = vm.createContext({ console, Map, Set, Object, Array, String, Number, Boolean, JSON, Math, Date, RegExp });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(read("hra/js/pravidla/sviatky-texty.js"), ctx, { filename: "sviatky-texty.js" });
  vm.runInContext(read("hra/js/pravidla/sviatky-sveta.js"), ctx, { filename: "sviatky-sveta.js" });
  const S = ctx.MestoSviatky;
  for (const lang of LANGS) {
    const ui = S.uiText(lang);
    assert.ok(ui.goToBeachBtn && ui.goToBeachBtn.includes("🏖️"), `goToBeachBtn missing for ${lang}`);
    if (lang !== "en") assert.ok(!ui.goToBeachBtn.includes("Go to the beach"), `EN leak in goToBeachBtn for ${lang}`);
    if (lang !== "sk") assert.ok(!ui.goToBeachBtn.includes("Poď na pláž"), `SK leak in goToBeachBtn for ${lang}`);
  }
  assert.ok(S.activeFestival("2026-12-31"), "Expected active festival on D-1 (2026-12-31)");
  assert.equal(S.activeFestival("2026-12-31").dayOffset, -1);
  assert.ok(S.activeFestival("2027-01-01"), "Expected active festival on D (2027-01-01)");
  assert.equal(S.activeFestival("2027-01-01").dayOffset, 0);
  assert.ok(S.activeFestival("2027-01-02"), "Expected active festival on D+1 (2027-01-02)");
  assert.equal(S.activeFestival("2027-01-02").dayOffset, 1);
  assert.equal(S.activeFestival("2026-12-15"), null, "Expected no active festival on 2026-12-15");
}

// 3. AtelierRules.drawBakerSignCanvas across all 5 motifs x all 3 shapes
{
  const ctx = vm.createContext({ console, Map, Set, Object, Array, String, Number, Boolean, JSON, Math, RegExp });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(read("hra/js/pravidla/atelier.js"), ctx, { filename: "pravidla/atelier.js" });
  const A = ctx.AtelierRules;
  assert.equal(typeof A.drawBakerSignCanvas, "function");
  assert.equal(A.BAKER_MOTIFS.length, 5);
  assert.equal(A.BAKER_SHAPES.length, 3);
  for (const motif of A.BAKER_MOTIFS) {
    for (const shape of A.BAKER_SHAPES) {
      const g = makeMockCtx();
      A.drawBakerSignCanvas(g, { motif: motif.id, shape, c1: "gold", c2: "coral" }, 0, 0, 30, 34);
      assert.ok(g.calls.length >= 25, `Expected rich Canvas2D draw calls for ${motif.id}/${shape}, got ${g.calls.length}`);
      const saveCnt = g.calls.filter(([n]) => n === "save").length;
      const restoreCnt = g.calls.filter(([n]) => n === "restore").length;
      assert.equal(saveCnt, restoreCnt, `Unbalanced save/restore for ${motif.id}/${shape}`);
    }
  }
  assert.equal(A.hasBakeryBuilt({ prvyDom: 3, vystavba: { steps: { domy: 10 } } }), false, "hasBakeryBuilt must be false while prvyDom < 10");
  assert.equal(A.hasBakeryBuilt({ prvyDom: null, vystavba: { steps: { domy: 5 } }, postaveneDomy: ["06", "01", "02", "03", "04", "05"] }), false, "hasBakeryBuilt must be false at domy=5");
  assert.equal(A.hasBakeryBuilt({ prvyDom: null, vystavba: { steps: { domy: 6 } } }), true, "hasBakeryBuilt must be true at domy=6");
  assert.equal(A.hasBakeryBuilt({ prvyDom: null, postaveneDomy: ["06", "07"] }), true, "hasBakeryBuilt must be true when postaveneDomy contains 07");
}

// 4. 7-language copy for baker map button & baker thank-you in atelier.js & ostrov-ulohy.js
{
  const atSrc = read("hra/js/atelier.js");
  const ulSrc = read("hra/js/ostrov-ulohy.js");
  const ctx = vm.createContext({ console, Map, Set, Object, Array, String, Number, Boolean, JSON, Math, RegExp, Date });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(atSrc, ctx, { filename: "atelier.js" });
  vm.runInContext(ulSrc + "\nglobalThis.MestoUlohyObyvatelov = MestoUlohyObyvatelov;", ctx, { filename: "ostrov-ulohy.js" });
  assert.equal(typeof ctx.MestoAtelier.activeBakerSign, "function");
  for (const lang of LANGS) {
    const at = ctx.MestoAtelier.textFor(lang);
    assert.ok(at.bakerMapBtn && at.bakerMapBtn.includes("🥖"), `atelier bakerMapBtn missing for ${lang}`);
    assert.ok(at.savedBakerNoBakery && at.savedBakerNoBakery.trim().length > 10, `savedBakerNoBakery missing for ${lang}`);
    if (lang === "ja") {
      assert.ok(!at.savedBaker.includes("にもに"), `JP double-particle typo in savedBaker: ${at.savedBaker}`);
    }
    if (lang !== "sk") assert.ok(!at.bakerMapBtn.includes("Pozrieť nad pekárňou"), `SK leak in atelier bakerMapBtn (${lang})`);
    if (lang !== "en") assert.ok(!at.bakerMapBtn.includes("See above the bakery"), `EN leak in atelier bakerMapBtn (${lang})`);

    const ul = ctx.MestoUlohyObyvatelov.textFor(lang);
    assert.ok(ul.pekarSignThanks && ul.pekarSignThanks.includes("{motif}"), `ulohy pekarSignThanks missing {motif} for ${lang}`);
    assert.ok(ul.pekarSeeMap && ul.pekarSeeMap.includes("🥖"), `ulohy pekarSeeMap missing for ${lang}`);
    if (lang !== "sk") assert.ok(!ul.pekarSeeMap.includes("Pozrieť nad pekárňou"), `SK leak in ulohy pekarSeeMap (${lang})`);
    if (lang !== "en") assert.ok(!ul.pekarSeeMap.includes("See above the bakery"), `EN leak in ulohy pekarSeeMap (${lang})`);
  }
}

// 5. Static CSS guardrails & B2-3 group metadata coverage
{
  const panelJs = read("hra/js/stavebny-panel.js");
  assert.ok(panelJs.includes("MestoMinihrySkupiny"), "Missing MestoMinihrySkupiny metadata");
  const expectedAll = ["GAR", "TR", "STD", "F1", "F2", "F3", "F4", "pristav", "hudba", "atelier", "kronika", "veda"];
  const m = panelJs.match(/const MINI_GAME_GROUPS=Object\.freeze\((\{[\s\S]*?\})\);/);
  assert.ok(m, "MINI_GAME_GROUPS definition not found");
  const grpCtx = vm.createContext({ Object });
  const groups = vm.runInContext(`(${m[1]})`, grpCtx);
  const assigned = [...groups.play, ...groups.create, ...groups.discover];
  assert.equal(assigned.length, 12, `Expected 12 unique minigame assignments, got ${assigned.length}`);
  assert.equal(new Set(assigned).size, 12, "Duplicate game ID in MINI_GAME_GROUPS");
  for (const gid of expectedAll) {
    assert.ok(assigned.includes(gid), `Missing game ID ${gid} in MINI_GAME_GROUPS`);
  }

  const lm = panelJs.match(/const miniGroupLabels=Object\.freeze\((\{[\s\S]*?\})\);/);
  assert.ok(lm, "miniGroupLabels definition not found");
  const labels = vm.runInContext(`(${lm[1]})`, grpCtx);
  for (const g of ["all", "play", "create", "discover"]) {
    for (const lang of LANGS) {
      assert.ok(labels[g]?.[lang]?.trim().length > 0, `Missing miniGroupLabels.${g}.${lang}`);
    }
  }

  // Verify pokrokUxText 7-lang completeness
  const pm = panelJs.match(/const pokrokUxText=(\{[\s\S]*?\n    \});/);
  assert.ok(pm, "pokrokUxText definition not found");
  const ux = vm.runInContext(`(${pm[1]})`, vm.createContext({}));
  for (const lang of LANGS) {
    for (const k of ["continueKicker", "nextKicker", "continueBtn", "rewardPerRight", "moreShortcuts", "storyKind", "festivalKind"]) {
      assert.ok(ux[lang]?.[k]?.trim().length > 0, `Missing pokrokUxText.${lang}.${k}`);
    }
  }

  // Verify CSS touch targets >= 44px in panely.css, futbal/zapas.css, preteky/k5.css
  const panelyCss = read("hra/css/panely.css");
  assert.ok(!/\.mini-skupina-btn\{[^}]*min-height:36px/.test(panelyCss), "mini-skupina-btn must not drop below 44px");
  for (const [cssFile, rx] of [
    ["hra/css/panely.css", /\.tts-btn\{[^}]*min-width:44px;min-height:44px;/],
    ["hra/css/panely.css", /\.tts-btn\.tts-why\{[^}]*min-width:44px;min-height:44px;/],
    ["futbal/zapas.css", /\.prompt \.tts-btn\{[^}]*min-width:44px;min-height:44px;/],
    ["preteky/k5.css", /\.tts-btn\{[^}]*min-width:44px;min-height:44px;/],
  ]) {
    assert.match(read(cssFile), rx, `Expected >=44x44px TTS rule in ${cssFile}`);
  }
}

console.log("PASS audit-v52-balik2.mjs (TTS 7-lang, Holidays D-1/D/D+1 7-lang, Baker sign Canvas2D, Minihry groups 12/12, CSS >=44px)");
