"use strict";

/**
 * Shared pure write-protection helpers (no DOM dependency, v7-compatible):
 * - readActiveProfileId(storage): safely reads active profile id from profile index.
 * - deepFreeze(value): deep-clones JSON-safe payloads and freezes them recursively.
 * - runStrictWrite(writeFn, mutator, ownerProfileId): normalized durable write outcome.
 * - createRetryQueue({ ownerProfileId }): target-keyed queue preventing silent overwrites
 *   and blocking cross-profile writes without discarding drafts.
 */
const MestoZapis = (() => {
  const KLUC_INDEXU_PROFILOV = "mestecko-vedomosti-profily";
  const KLUC_RELACIE_PROFILU = "mestecko-profil-vybrany";
  let boundTabProfileId = null;

  function setTabProfileId(id) {
    boundTabProfileId = (typeof id === "string" && id.trim().length > 0) ? id.trim() : null;
  }

  function readTabProfileId(storage, session) {
    if (storage === undefined && session === undefined && boundTabProfileId) {
      return boundTabProfileId;
    }
    try {
      const store = storage !== undefined
        ? storage
        : (typeof window !== "undefined" ? window.localStorage : null);
      const sess = session !== undefined
        ? session
        : (typeof window !== "undefined" ? window.sessionStorage : null);
      const sid = sess && typeof sess.getItem === "function" ? sess.getItem(KLUC_RELACIE_PROFILU) : null;
      if (typeof sid === "string" && sid.trim().length > 0 && store && typeof store.getItem === "function") {
        const trimmed = sid.trim();
        const raw = store.getItem(KLUC_INDEXU_PROFILOV);
        if (raw) {
          const data = JSON.parse(raw);
          if (data && typeof data === "object" && Array.isArray(data.profily) && data.profily.some((p) => p && p.id === trimmed)) {
            return trimmed;
          }
        }
      }
    } catch {
      // Fallback to active profile index.
    }
    return readActiveProfileId(storage);
  }

  function isTabProfileActive(storage, session) {
    const tabId = readTabProfileId(storage, session);
    const activeId = readActiveProfileId(storage);
    return !(tabId && activeId && tabId !== activeId);
  }

  function readActiveProfileId(storage) {
    try {
      const store = storage !== undefined
        ? storage
        : (typeof window !== "undefined" ? window.localStorage : null);
      if (!store || typeof store.getItem !== "function") return null;
      const raw = store.getItem(KLUC_INDEXU_PROFILOV);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && typeof data === "object" && typeof data.aktivnyId === "string" && data.aktivnyId.length > 0
        ? data.aktivnyId
        : null;
    } catch {
      return null;
    }
  }

  function freezeRecursive(value) {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) freezeRecursive(value[i]);
    } else {
      const keys = Object.keys(value);
      for (let i = 0; i < keys.length; i++) freezeRecursive(value[keys[i]]);
    }
    return Object.freeze(value);
  }

  function deepFreeze(value) {
    if (value === null || typeof value !== "object") return value;
    const cloned = JSON.parse(JSON.stringify(value));
    return freezeRecursive(cloned);
  }

  async function runStrictWrite(writeFn, mutator, ownerProfileId = null) {
    if (typeof writeFn !== "function") {
      return { ok: false, reason: "invalid", detail: null };
    }
    const detail = {};
    let res;
    try {
      res = await writeFn(mutator, { ownerProfileId, out: detail });
    } catch {
      return { ok: false, reason: "quota", detail };
    }
    const code = typeof detail.vysledok === "string" ? detail.vysledok : "";
    if (code === "ulozene") return { ok: true, reason: "ok", detail };
    if (code === "inyProfil") return { ok: false, reason: "profile_mismatch", detail };
    if (code === "bezZmeny") return { ok: false, reason: "noop", detail };
    if (code === "neplatny") return { ok: false, reason: "invalid", detail };
    if (code === "neulozene" || code === "docasne") return { ok: false, reason: "quota", detail };
    // Backward compatibility with simple boolean mocks in unit tests.
    if (res === true) return { ok: true, reason: "ok", detail };
    return { ok: false, reason: "quota", detail };
  }

  function createRetryQueue({ ownerProfileId = null } = {}) {
    const items = new Map();

    function matchesOwner(activeId = readActiveProfileId()) {
      return !(ownerProfileId && activeId && activeId !== ownerProfileId);
    }

    function set(entry) {
      if (!entry || typeof entry.key !== "string" || !entry.key) return;
      items.set(entry.key, {
        key: entry.key,
        label: typeof entry.label === "string" ? entry.label : entry.key,
        ownerProfileId: entry.ownerProfileId !== undefined ? entry.ownerProfileId : ownerProfileId,
        meta: entry.meta ?? null,
        apply: entry.apply,
        onSuccess: entry.onSuccess,
      });
    }

    function remove(key) {
      return items.delete(key);
    }

    function clear() {
      items.clear();
    }

    function has(key) {
      return items.has(key);
    }

    function size() {
      return items.size;
    }

    function entries() {
      return Array.from(items.values());
    }

    function labels() {
      const out = [];
      for (const entry of items.values()) {
        if (entry.label && !out.includes(entry.label)) out.push(entry.label);
      }
      return out;
    }

    async function flush(writeFn, { atomic = false, storage } = {}) {
      if (items.size === 0) {
        return { ok: true, reason: "ok", savedKeys: [], remaining: 0 };
      }
      if (!matchesOwner(readActiveProfileId(storage))) {
        return { ok: false, reason: "profile_mismatch", savedKeys: [], remaining: items.size };
      }

      const snapshot = entries();
      if (atomic) {
        const appliedKeys = [];
        const perEntryInfo = new Map();
        const wr = await runStrictWrite(
          writeFn,
          (st) => {
            appliedKeys.length = 0;
            perEntryInfo.clear();
            let anyApplied = false;
            for (const entry of snapshot) {
              if (typeof entry.apply !== "function") continue;
              const info = entry.apply(st);
              if (info !== false && info !== null) {
                anyApplied = true;
                appliedKeys.push(entry.key);
                perEntryInfo.set(entry.key, info);
              }
            }
            return anyApplied ? st.priebeh : null;
          },
          ownerProfileId
        );
        if (!wr.ok) {
          if (wr.reason === "noop") {
            for (const entry of snapshot) items.delete(entry.key);
            return { ok: true, reason: "ok", savedKeys: [], remaining: items.size };
          }
          return { ok: false, reason: wr.reason, savedKeys: [], remaining: items.size };
        }
        const savedKeys = [];
        for (const entry of snapshot) {
          items.delete(entry.key);
          savedKeys.push(entry.key);
          try {
            entry.onSuccess?.(perEntryInfo.get(entry.key));
          } catch {
            // Keep remaining callbacks firing cleanly.
          }
        }
        return { ok: true, reason: "ok", savedKeys, remaining: items.size };
      }

      const savedKeys = [];
      let lastReason = "ok";
      for (const entry of snapshot) {
        if (!items.has(entry.key)) continue;
        if (!matchesOwner(readActiveProfileId(storage))) {
          lastReason = "profile_mismatch";
          break;
        }
        let info = null;
        const wr = await runStrictWrite(
          writeFn,
          (st) => {
            if (typeof entry.apply !== "function") return null;
            const res = entry.apply(st);
            if (res === false || res === null) return null;
            info = res;
            return st.priebeh;
          },
          entry.ownerProfileId !== undefined ? entry.ownerProfileId : ownerProfileId
        );
        if (wr.ok || wr.reason === "noop") {
          items.delete(entry.key);
          if (wr.ok) {
            savedKeys.push(entry.key);
            try {
              entry.onSuccess?.(info);
            } catch {
              // Keep draining remaining queued entries.
            }
          }
        } else {
          lastReason = wr.reason;
          break;
        }
      }
      return {
        ok: items.size === 0,
        reason: items.size === 0 ? "ok" : lastReason,
        savedKeys,
        remaining: items.size,
      };
    }

    return Object.freeze({
      owner: () => ownerProfileId,
      matchesOwner,
      set,
      remove,
      clear,
      has,
      size,
      entries,
      labels,
      flush,
    });
  }

  const ERROR_MESSAGES = Object.freeze({
    profile_mismatch: Object.freeze({
      sk: "V inej karte je aktívny iný hráč — zápis bol zastavený.",
      en: "Another player is active in another tab — saving was paused.",
      de: "In einem anderen Tab ist ein anderer Spieler aktiv — Speichern wurde angehalten.",
      ru: "В другой вкладке активен другой игрок — сохранение остановлено.",
      "zh-Hans": "另一个标签页正在使用其他玩家档案——已暂停保存。",
      ja: "べつのタブでちがうプレイヤーがひらいているよ——ほぞんをとめました。",
      hi: "दूसरे टैब में कोई और खिलाड़ी सक्रिय है — सहेजना रोक दिया गया।",
    }),
    quota: Object.freeze({
      sk: "Uloženie sa teraz nepodarilo — v prehliadači chýba voľné miesto.",
      en: "Saving failed right now — browser storage is full.",
      de: "Speichern hat gerade nicht geklappt — der Browserspeicher ist voll.",
      ru: "Сейчас не удалось сохранить — в браузере нет свободного места.",
      "zh-Hans": "暂时无法保存——浏览器存储空间已满。",
      ja: "いまはほぞんできなかったよ——ブラウザの空きようりょうが足りないみたい。",
      hi: "अभी सहेजा नहीं जा सका — ब्राउज़र में खाली जगह नहीं बची।",
    }),
  });

  function errorMessage(reason, lang = "sk") {
    if (reason === "ok" || reason === "noop") return "";
    const bucket = reason === "profile_mismatch" ? ERROR_MESSAGES.profile_mismatch : ERROR_MESSAGES.quota;
    const key = typeof lang === "string" && Object.prototype.hasOwnProperty.call(bucket, lang) ? lang : "en";
    return bucket[key];
  }

  return Object.freeze({
    KLUC_INDEXU_PROFILOV,
    KLUC_RELACIE_PROFILU,
    setTabProfileId,
    readTabProfileId,
    isTabProfileActive,
    readActiveProfileId,
    deepFreeze,
    runStrictWrite,
    createRetryQueue,
    errorMessage,
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoZapis = MestoZapis;
