import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function makeCtx(extra = {}) {
  return vm.createContext({
    console, Date, Math, Intl, Map, Set, Object, Array, String, Number, Boolean, RegExp, JSON,
    ...extra,
  });
}

// 1. Unique SVG <clipPath id> in AtelierRules.crestSvg and bakerSignSvg
{
  const ctx = makeCtx();
  vm.runInContext(read("hra/js/pravidla/atelier.js"), ctx, { filename: "atelier.js" });
  const A = ctx.AtelierRules;
  const c1 = A.crestSvg({ shape: "shield", pattern: "half", c1: "teal", c2: "gold", border: "gold", sym: "star" }, 32);
  const c2 = A.crestSvg({ shape: "shield", pattern: "half", c1: "teal", c2: "gold", border: "gold", sym: "star" }, 32);
  const id1 = /clipPath id="([^"]+)"/.exec(c1)?.[1];
  const id2 = /clipPath id="([^"]+)"/.exec(c2)?.[1];
  assert.ok(id1 && id2 && id1 !== id2, `crestSvg clipPath IDs must be unique: ${id1} vs ${id2}`);

  const b1 = A.bakerSignSvg({ shape: "shield", c1: "gold", c2: "coral", motif: "bread" }, 64);
  const b2 = A.bakerSignSvg({ shape: "shield", c1: "gold", c2: "coral", motif: "bread" }, 64);
  const bid1 = /clipPath id="([^"]+)"/.exec(b1)?.[1];
  const bid2 = /clipPath id="([^"]+)"/.exec(b2)?.[1];
  assert.ok(bid1 && bid2 && bid1 !== bid2, `bakerSignSvg clipPath IDs must be unique: ${bid1} vs ${bid2}`);
}

// 2. Quiz Parent EN subject label fix & Hindi Chronicle consistency
{
  const ctx = makeCtx();
  vm.runInContext(read("hra/js/vyskusaj-rodica.js"), ctx, { filename: "vyskusaj-rodica.js" });
  assert.equal(ctx.MestoVyskusajRodica.textFor("en").subjects.slovencina, "English");

  const atelierSrc = read("hra/js/atelier.js");
  const labSrc = read("hra/js/laboratorium.js");
  const panelSrc = read("hra/js/stavebny-panel.js");
  assert.ok(!atelierSrc.includes("नगर और इतिहास में"), "atelier.js HI should use नगर कथा");
  assert.ok(!labSrc.includes("इतिहास में नई उपलब्धि"), "laboratorium.js HI should use नगर कथा");
  assert.ok(!panelSrc.includes('hi:"इतिहास"'), "stavebny-panel.js HI kronika should use नगर कथा");
}

// 3. Music School, Chronicle & Resident Stories cleaned of leftover bell-tower wording (all 7 langs)
{
  const musicSrc = read("hra/js/umelecka-skola.js");
  for (const old of ["Zazvoniť pre pekáreň", "Ring for the bakery", "Für die Bäckerei läuten", "Позвонить для пекарни", "为面包店响铃", "パンやさんのために鳴らす", "Stratené tóny pre zvonicu", "Lost notes for the bell tower", "Verlorene Töne für den Turm", "Потерянные ноты колокольни", "钟楼遗失的音符", "かねのとうのなくした音符", "घंटाघर के खोए सुर"]) {
    assert.ok(!musicSrc.includes(old), `umelecka-skola.js still contains old text: ${old}`);
  }
  assert.ok(musicSrc.includes('bell: "🔔"'), "INST_ICONS.bell must remain preserved");

  const ulohySrc = read("hra/js/ostrov-ulohy.js");
  for (const old of ["Stratené tóny pre zvonicu", "Lost notes for the bell tower", "für den Glockenturm", "для колокольни", "为钟楼寻找", "かねのとうのために", "घंटाघर के लिए"]) {
    assert.ok(!ulohySrc.includes(old), `ostrov-ulohy.js still contains old bell-tower text: ${old}`);
  }

  const krSrc = read("hra/js/kronika.js");
  for (const old of ["noty pre zvonicu", "notes for the bell tower", "Noten für den Glockenturm", "ноты для колокольни", "钟楼的音符", "かねのとうの音符", "घंटाघर के लिए सुर"]) {
    assert.ok(!krSrc.includes(old), `kronika.js story:dievca still contains old bell-tower text: ${old}`);
  }
}

// 4. Racing K7Text has profile-changed in all 7 languages with zero leaks
{
  const ctx = makeCtx({ MestoGarazObchodText: { name: (_l, id) => id }, document: { documentElement: { lang: "sk" }, querySelectorAll: () => [] } });
  vm.runInContext(read("preteky/k7-i18n.js") + "\nglobalThis.K7Text = K7Text;", ctx, { filename: "k7-i18n.js" });
  const K7 = ctx.K7Text;
  assert.equal(K7.locales.length, 7);
  for (const loc of K7.locales) {
    const msg = K7.t("profile-changed", {}, loc);
    assert.ok(msg && msg.length >= 16, `missing/short profile-changed in ${loc}`);
    if (loc !== "sk") assert.ok(!msg.includes("inej karte"), `SK leak in ${loc}: ${msg}`);
    if (loc !== "en") assert.ok(!msg.includes("Another player"), `EN leak in ${loc}: ${msg}`);
  }
}

// 5. MestoSlavnosti exports and window check helper
{
  const ctx = makeCtx({
    globalThis: {},
    MestoSviatky: { FESTIVAL_SPAN_DAYS: 1 },
  });
  ctx.globalThis = ctx;
  vm.runInContext(read("hra/js/slavnosti.js"), ctx, { filename: "slavnosti.js" });
  const S = ctx.MestoSlavnosti;
  assert.equal(S.withinFestivalSpan("2026-03-03", "2026-03-04"), true);
  assert.equal(S.withinFestivalSpan("2026-03-03", "2026-03-05"), false);
  const res = S.applyCompletion({ mince: 100, denneOdmeny: { datum: "2026-03-04", mince: 795, kroky: 0 } }, { id: "zh_lantern_festival", date: "2026-03-03" }, 1, "2026-03-04");
  assert.ok(res && res.paid === 5 && res.hitCap === true, `same-day cap respected: ${JSON.stringify(res)}`);
  const resNext = S.applyCompletion({ mince: 100, denneOdmeny: { datum: "2026-03-03", mince: 795, kroky: 0 } }, { id: "zh_lantern_festival", date: "2026-03-03" }, 1, "2026-03-04");
  assert.ok(resNext && resNext.paid === 15 && resNext.hitCap === false, `next-day daily counter resets: ${JSON.stringify(resNext)}`);
}

// 6. Verify dom-interakcie.js calls isAvailable("pekar", curState) in correct order
{
  const di = read("hra/js/dom-interakcie.js");
  assert.ok(di.includes('MestoUlohyObyvatelov.isAvailable?.("pekar", curState)'), "isAvailable arg order must be ('pekar', curState)");
  assert.ok(!di.includes('MestoUlohyObyvatelov.isAvailable?.(curState, "pekar")'), "swapped isAvailable call must be gone");
  assert.ok(!di.includes("petSaveFailed"), "dead t.petSaveFailed fallback must be gone");
}

// 7. MestoZapis.errorMessage covers all 7 languages with zero leaks and "" for ok/noop
{
  const ctx = makeCtx();
  vm.runInContext(read("hra/js/pravidla/zapis-ochrana.js"), ctx, { filename: "zapis-ochrana.js" });
  const Z = ctx.MestoZapis;
  assert.equal(Z.errorMessage("ok", "sk"), "");
  assert.equal(Z.errorMessage("noop", "sk"), "");
  for (const loc of ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"]) {
    const pm = Z.errorMessage("profile_mismatch", loc);
    const qt = Z.errorMessage("quota", loc);
    assert.ok(pm && pm.length >= 12, `missing profile_mismatch in ${loc}`);
    assert.ok(qt && qt.length >= 12, `missing quota in ${loc}`);
    if (loc !== "sk") {
      assert.ok(!pm.includes("inej karte"), `SK leak in profile_mismatch ${loc}: ${pm}`);
      assert.ok(!qt.includes("nepodarilo"), `SK leak in quota ${loc}: ${qt}`);
    }
    if (loc !== "en") {
      assert.ok(!pm.includes("Another player"), `EN leak in profile_mismatch ${loc}: ${pm}`);
      assert.ok(!qt.includes("Saving failed"), `EN leak in quota ${loc}: ${qt}`);
    }
  }
}

console.log("PASS tests/audit-p1-ux-balik1-pravidla.mjs");
