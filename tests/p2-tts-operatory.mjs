import assert from "node:assert/strict";
import { runtime, read } from "./vlna1-runtime.mjs";

const { run } = runtime(42);
run(read("hra/js/tts.js"), "hra/js/tts.js");
const { MestoHlas, HouseRules, katalogVeciL1 } = run("({ MestoHlas, HouseRules, katalogVeciL1 })");

const expectedOps = {
  sk: [" krát ", " deleno "],
  en: [" times ", " divided by "],
  de: [" mal ", " geteilt durch "],
  ru: [" умножить на ", " разделить на "],
  "zh-Hans": [" 乘以 ", " 除以 "],
  ja: [" かける ", " わる "],
  hi: [" गुना ", " भाग "],
};

for (const [lang, [mul, div]] of Object.entries(expectedOps)) {
  assert.equal(MestoHlas.cleanText("2 · 2", lang), `2${mul}2`, `${lang} 2 · 2`);
  assert.equal(MestoHlas.cleanText("8 : 2", lang), `8${div}2`, `${lang} 8 : 2`);
  assert.equal(MestoHlas.cleanText("120 : 2 = 60", lang), `120${div}2 = 60`, `${lang} 120 : 2 = 60`);
  assert.equal(MestoHlas.cleanText("Vypočítaj: 8 : 2 = ?", lang), `Vypočítaj: 8${div}2 = ?`, `${lang} prose colon + div`);
  assert.equal(MestoHlas.cleanText("s = v · t", lang), `s = v${mul}t`, `${lang} formula mul`);
  assert.equal(MestoHlas.cleanText("I = U : R", lang), `I = U${div}R`, `${lang} formula div`);
  // Non-operator cases MUST stay untouched!
  assert.equal(MestoHlas.cleanText("08:15", lang), "08:15", `${lang} time`);
  assert.equal(MestoHlas.cleanText("Vlak odišiel o 08:15 a prišiel o 09:30.", lang), "Vlak odišiel o 08:15 a prišiel o 09:30.", `${lang} sentence time`);
  assert.equal(MestoHlas.cleanText("A: 4. B: 6.", lang), "A: 4. B: 6.", `${lang} option labels`);
  assert.equal(MestoHlas.cleanText("c = 400 J/(kg·°C)", lang), "c = 400 J/(kg·°C)", `${lang} physics unit`);
  assert.equal(MestoHlas.cleanText("L2 · 0/44", lang), "L2 · 0/44", `${lang} UI separator`);
  assert.equal(MestoHlas.cleanText("Prečítaj meno po písmenách: M · a · j · a.", lang), "Prečítaj meno po písmenách: M · a · j · a.", `${lang} spelling`);
}

// Verify rewardInfo covers all 44 items + 5 pets across L1 and L3
assert.equal(katalogVeciL1.length, 44);
for (const item of katalogVeciL1) {
  const l1 = HouseRules.rewardInfo(item.id, false, 1);
  const l3 = HouseRules.rewardInfo(item.id, false, 3);
  assert.ok(l1 && l1.sk && l1.en && l1.roomId && l1.roomSk && l1.roomEn, item.id);
  assert.ok(l3 && l3.sk && l3.en && l3.roomId && l3.roomSk && l3.roomEn, item.id + " L3");
  if (item.id.startsWith("zahrada-")) {
    assert.equal(l1.roomId, "zahrada");
    assert.equal(l3.roomId, "balkon");
    assert.notEqual(l1.sk, l3.sk);
  }
}
for (const pet of ["rybicky", "skrecok", "macka", "psik", "papagaj"]) {
  const l1 = HouseRules.rewardInfo(pet, true, 1);
  const l3 = HouseRules.rewardInfo(pet, true, 3);
  assert.ok(l1 && l3, pet);
  if (pet === "psik") {
    assert.equal(l1.roomId, "zahrada");
    assert.equal(l3.roomId, "predsien");
  }
}

console.log("PASS p2-tts-operatory.mjs: 7 languages × 12 TTS cases + 44 items + 5 pets L1/L3");
