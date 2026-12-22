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

async function check(receipt, version = 7) {
  const state = fresh();
  state.revizia = 18;
  state.verzia = version;
  const owned = typeof receipt === "boolean";
  state.priebeh = {
    mince: owned ? 0 : 5100,
    ozdoby: {jar: true, ...(receipt === undefined ? {} : {leto: receipt})},
    odznakyMesta: {vyzdvihnute: ["ozdoby:1"]},
    denneOdmeny: {mince: 30, vyhry: 1},
    ucivo: {slovencina: {uroven: 3}},
  };
  if (version === 6) state.priebeh.minihra = {kind: "vystava"};
  const original = JSON.stringify(state);
  const data = new Map([[key, original]]);
  let writes = 0;
  const open = (blocked = false, locks = true) => create({
    ziskatUlozisko: () => ({
      getItem: k => data.get(k) ?? null,
      setItem(k, v) {
        if (blocked) throw new Error("Quota exceeded");
        if (k === key) writes++;
        data.set(k, v);
      },
      removeItem: k => data.delete(k),
    }),
    ziskatZamky: () => locks ? {request: (_key, _options, run) => run()} : null,
  });
  if (owned) {
    assert.equal((await open(false, false).inicializovat()).stavUlozenia, "bezZamku");
    assert.equal((await open(true).inicializovat()).stavUlozenia, "odmietnute");
    assert.equal(data.get(key), original);
    assert.equal(writes, 0);
  }
  const expected = JSON.parse(original);
  if (owned) {
    expected.verzia = 7;
    expected.revizia++;
    delete expected.priebeh.minihra;
    expected.priebeh.mince = 5000;
    expected.priebeh.vrateneZaLeto = true;
  }
  const store = open();
  assert.equal((await store.inicializovat()).stavUlozenia, "dostupne");
  assert.deepEqual(JSON.parse(data.get(key)), expected);
  if (receipt === undefined) {
    // A cached buy action must not debit the profile or create a new receipt.
    const stale = await store.upravitPriebeh(({priebeh}) => ({
      ...priebeh, ozdoby: {...priebeh.ozdoby, leto: true}, mince: priebeh.mince - 5000,
    }));
    assert.equal(stale.vysledok, "neulozene");
  }
  await store.nacitat();
  await open().inicializovat();
  assert.deepEqual(JSON.parse(data.get(key)), expected);
  assert.equal(writes, owned ? 1 : 0);
}

Promise.all([check(), check(null), check(true), check(false), check(true, 6)])
  .then(() => console.log("PASS · summer refund, v6/v7, failed write and retry, stale purchase, no duplicate"));
