"use strict";
// Anonymous visit events for GoatCounter. No cookies, no identifiers, no personal data.
const MestoPocet = (() => {
  const queue = [];
  const predmety = ["matematika", "slovencina", "anglictina", "logika", "prirodoveda", "fyzika", "chemia"];
  const jazyky = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"];

  function testFlag() {
    try { return new URLSearchParams(location.search).has("gc_test"); }
    catch (e) { return false; }
  }
  function localHost() {
    try {
      const host = location.hostname;
      return location.protocol === "file:" || host === "localhost" || host === "127.0.0.1" || host === "[::1]";
    } catch (e) { return true; }
  }
  function allowed() {
    return testFlag() || !localHost();
  }
  function flush() {
    try {
      if (!allowed()) { queue.length = 0; return; }
      const count = window.goatcounter && window.goatcounter.count;
      if (typeof count !== "function") return;
      while (queue.length) {
        const ev = queue.shift();
        try { count(ev); } catch (e) {}
      }
    } catch (e) {}
  }
  function send(path, title) {
    try {
      if (!path || !allowed()) return;
      const name = String(path);
      try { window.__gcPaths = window.__gcPaths || []; window.__gcPaths.push(name); } catch (e) {}
      queue.push({ path: name, title: title == null ? name : String(title), event: true });
      flush();
    } catch (e) {}
  }
  function jazyk(kod) {
    const known = (typeof MestoJazyky === "object" && MestoJazyky && Object.hasOwn(MestoJazyky, kod)) || jazyky.includes(kod);
    if (known) send("jazyk-" + kod);
  }
  function start(kod) {
    const known = (typeof MestoJazyky === "object" && MestoJazyky && Object.hasOwn(MestoJazyky, kod)) || jazyky.includes(kod);
    if (known) send("start-" + kod);
  }
  function rocnik(n) {
    const grade = Number(n);
    if (Number.isInteger(grade) && grade >= 1 && grade <= 9) send("rocnik-" + grade);
  }
  function otazka(predmet, spravna) {
    if (!predmety.includes(predmet)) return;
    send("otazka-" + predmet + (spravna ? "-spravne" : "-nespravne"));
  }
  function nakup(id) {
    if (typeof id === "string" && /^[a-z0-9_]+$/.test(id)) send("nakup-" + id);
  }
  function hlavolam() { send("hlavolam-hotovy"); }
  function rodicia() { send("pre-rodicov"); }
  function kofi() { send("kofi"); }

  let ticks = 0;
  const timer = setInterval(() => {
    flush();
    if (++ticks > 40) clearInterval(timer);
  }, 250);
  document.addEventListener("DOMContentLoaded", flush);
  window.addEventListener("load", flush);

  const api = { send, flush, allowed, jazyk, start, rocnik, otazka, nakup, hlavolam, rodicia, kofi };
  window.MestoPocet = api;
  return api;
})();
