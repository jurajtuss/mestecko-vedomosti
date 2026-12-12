"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../hra/js/ulozenie.js"), "utf8");
const {create, fresh, key} = vm.runInNewContext(source + `
  ;({create:vytvoritUlozenieHry, fresh:novyHernyStav, key:KLUC_ULOZENIA_HRY})
`, {
  crypto: require("node:crypto").webcrypto,
  MestoStavba: {staviaDom: () => false},
  MestoPredmety: {retireCoinAttempts: () => false},
});

async function check(round, retired) {
  const state = fresh();
  Object.assign(state.nastavenia, {vek: 9, rocnik: 3, zvolenyJazyk: true});
  state.revizia = 18;
  state.priebeh = {
    mince: 1264, denneOdmeny: {mince: 30, vyhry: 1},
    vystavba: {steps: {auto: 10, draha: 5, stadion: 5, tovarne: 3}},
    ucivo: {slovencina: {uroven: 3}}, tovarne3d: {F1: {stock: 8}},
  };
  if (round) state.priebeh.minihra = round;
  const data = new Map([[key, JSON.stringify(state)]]);
  const storage = create({
    ziskatUlozisko: () => ({
      getItem: k => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, v),
      removeItem: k => data.delete(k),
    }),
    ziskatZamky: () => ({request: (_key, _options, run) => run()}),
  });
  const expected = JSON.parse(data.get(key));
  if (retired) {
    delete expected.priebeh.minihra;
    expected.revizia++;
  }
  assert.equal((await storage.inicializovat()).stavUlozenia, "dostupne");
  assert.deepEqual(JSON.parse(data.get(key)), expected);
  await storage.nacitat();
  assert.deepEqual(JSON.parse(data.get(key)), expected);

  // The current saver rejects an obsolete action and its payout together.
  const stale = await storage.upravitPriebeh(({priebeh}) => ({
    ...priebeh, minihra: {kind: "vystava", index: 3}, mince: priebeh.mince + 15,
  }));
  assert.equal(stale.vysledok, "neulozene");
  assert.deepEqual(JSON.parse(data.get(key)), expected);
}

Promise.all([
  check(null, false), check({kind: "other"}, false), check({kind: "zapas"}, true),
  ...[0, 1, 2, 3].map(index => check({kind: "vystava", index}, true)),
]).then(() => console.log("PASS · retired minigames, saved progress and stale writes"));
