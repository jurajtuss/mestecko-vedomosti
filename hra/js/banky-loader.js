"use strict";

/**
 * Mestečko vedomostí · Lazy-loader ťažkých bánk otázok a dát domu (D03).
 * Načíta len aktívny jazyk rozhrania, príslušný ročník a dáta domu 06 až na požiadanie.
 * Všetky exportované globálne symboly v načítaných súboroch sú top-level const,
 * preto ich konzumenti čítajú cez typeof X === "undefined" ? null : X.
 */
const MestoBanky = (() => {
  const MANIFEST = Object.freeze({
    vlna1_b: ["data/vlna1-b-v1-otazky.js?v=vlna1-m4-20261221"],
    logika: ["data/logika-v1-otazky.js?v=sk-20261211", "data/logika-a-v1-otazky.js?v=vlna1-go-20261221"],
    rodny_sk: ["data/rodny-sk-v1-otazky.js?v=sk-korektura2-20261211", "data/rodny-sk-v1.js?v=mesto-a364b86d5e43"],
    rodny_en: ["data/rodny-en-v1-otazky.js?v=mesto-d9cc3c96c248", "data/rodny-en-v1.js?v=mesto-9fa3b7eeb865"],
    rodny_de: ["data/rodny-de-v1-otazky.js?v=mesto-3f795e95dc33", "data/rodny-de-v1.js?v=vlna1-m4-20261221"],
    rodny_ru: ["data/rodny-ru-v1-otazky.js?v=mesto-bd7ec509cb90", "data/rodny-ru-v1.js?v=vlna1-m4-20261221"],
    "rodny_zh-Hans": ["data/rodny-zh-v1-otazky.js?v=mesto-80aaa3e62cff", "data/rodny-zh-v1.js?v=vlna1-m4-20261221"],
    rodny_ja: ["data/rodny-ja-v1-otazky.js?v=mesto-fb84e9fce933", "data/rodny-ja-v1.js?v=vlna1-m4-20261221"],
    rodny_hi: ["data/rodny-hi-v1-otazky.js?v=mesto-3ba60976d904", "data/rodny-hi-v1.js?v=vlna1-m4-20261221"],
    prirodoveda: [
      "data/prirodoveda-v1-otazky.js?v=sk-20261211",
      "data/prirodoveda-a-v1-otazky.js?v=vlna1-m3-20261221",
      "data/prirodoveda-v1.js?v=vlna1-m3-20261221",
    ],
    anglictina: [
      "data/anglictina-v1-otazky.js?v=sk-korektura2-20261211",
      "data/anglictina-v1.js?v=vlna1-m4-20261221",
    ],
    fyzika_5: ["data/fyzika-priprava-v1-otazky.js?v=sk-korektura2-20261211"],
    fyzika_6: ["data/fyzika-priprava-g6-v1-otazky.js?v=sk-korektura2-20261211"],
    fyzika_7: ["data/fyzika-priprava-g7-v1-otazky.js?v=sk-20261211"],
    fyzika_8: ["data/fyzika-priprava-g8-v1-otazky.js?v=mesto-4d5b40b2f38d"],
    fyzika_9: ["data/fyzika-priprava-g9-v1-otazky.js?v=sk-korektura2-20261211"],
    chemia_5: ["data/chemia-priprava-v1-otazky.js?v=sk-20261211"],
    chemia_6: ["data/chemia-priprava-g6-v1-otazky.js?v=sk-20261211"],
    chemia_7: ["data/chemia-priprava-g7-v1-otazky.js?v=sk-korektura2-20261211"],
    chemia_8: ["data/chemia-priprava-g8-v1-otazky.js?v=mesto-cebf5b828987"],
    chemia_9: ["data/chemia-priprava-g9-v1-otazky.js?v=sk-korektura2-20261211"],
    dom: ["data/dom.js?v=sk-20261211"],
  });

  const allScripts = Object.freeze(
    Object.values(MANIFEST).flat().map((u) => u.split("?")[0])
  );

  const scriptCache = new Map();
  const groupCache = new Map();

  function loadScript(url) {
    if (scriptCache.has(url)) return scriptCache.get(url);
    const p = new Promise((resolve, reject) => {
      if (typeof document === "undefined") {
        resolve(true);
        return;
      }
      const s = document.createElement("script");
      s.src = url;
      s.async = false;
      s.onload = () => resolve(true);
      s.onerror = () => {
        scriptCache.delete(url);
        s.remove();
        reject(new Error("Nepodarilo sa načítať banku: " + url));
      };
      document.head.append(s);
    });
    scriptCache.set(url, p);
    return p;
  }

  function groupsFor(state) {
    const conf = state?.nastavenia;
    if (!conf) return [];
    const code = typeof kodRozhrania === "function"
      ? kodRozhrania(conf)
      : (conf.jazykRozhrania || conf.jazyk || "sk");
    const grade = Number.isInteger(conf.rocnik)
      ? conf.rocnik
      : (conf.vek != null && typeof MestoUcivo !== "undefined" ? MestoUcivo.grade(conf.vek) : null);
    const keys = [];
    const rodnyKey = "rodny_" + code;
    if (Object.hasOwn(MANIFEST, rodnyKey)) keys.push(rodnyKey);
    if (grade !== null) {
      keys.push("logika");
      if (code !== "sk" || grade >= 3) keys.push("vlna1_b");
      if (grade <= 4) keys.push("prirodoveda");
      if (code === "sk" && grade >= 3) keys.push("anglictina");
      if (grade >= 5 && grade <= 9) {
        keys.push("fyzika_" + grade, "chemia_" + grade);
      }
    }
    return keys;
  }

  function ensureGroup(key) {
    const urls = Object.hasOwn(MANIFEST, key) ? MANIFEST[key] : null;
    if (!urls || !urls.length) return Promise.resolve(true);
    if (groupCache.has(key)) return groupCache.get(key);
    const p = (async () => {
      for (const url of urls) {
        await loadScript(url);
      }
      return true;
    })().catch((err) => {
      groupCache.delete(key);
      throw err;
    });
    groupCache.set(key, p);
    return p;
  }

  async function ensureFor(state) {
    const keys = groupsFor(state);
    if (!keys.length) return true;
    // rodny_*, anglictina, fyzika_*, and chemia_* read VLNA1_B on first verification.
    if (keys.includes("vlna1_b")) {
      await ensureGroup("vlna1_b");
    }
    await Promise.all(keys.filter((k) => k !== "vlna1_b").map(ensureGroup));
    return true;
  }

  function ensureDom() {
    return ensureGroup("dom");
  }

  function urlsFor(state) {
    const rels = [...new Set([...groupsFor(state).flatMap((k) => MANIFEST[k] || []), ...MANIFEST.dom])];
    if (typeof document === "undefined" || typeof URL === "undefined") return rels;
    return rels.map((u) => new URL(u, document.baseURI).href);
  }

  return Object.freeze({
    MANIFEST,
    allScripts,
    groupsFor,
    ensureGroup,
    ensureFor,
    ensureDom,
    urlsFor,
  });
})();
