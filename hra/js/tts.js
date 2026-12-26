"use strict";

/**
 * Mestečko vedomostí · Hlasové čítanie otázok a anglickej výslovnosti (D05).
 * Používa natívne Web Speech API (speechSynthesis) bez sieťovej závislosti a bez záťaže na RAM.
 */
const MestoHlas = (() => {
  const BCP47 = Object.freeze({
    sk: "sk-SK",
    en: "en-GB",
    de: "de-DE",
    ru: "ru-RU",
    "zh-Hans": "zh-CN",
    ja: "ja-JP",
    hi: "hi-IN",
  });

  const LABELS = Object.freeze({
    sk: ["Prečítať nahlas", "Zastaviť čítanie", "Vypočuť po anglicky"],
    en: ["Read aloud", "Stop reading", "Listen in English"],
    de: ["Vorlesen", "Vorlesen stoppen", "Auf Englisch anhören"],
    ru: ["Прочитать вслух", "Остановить чтение", "Послушать по-английски"],
    "zh-Hans": ["朗读题目", "停止朗读", "听英语发音"],
    ja: ["よみあげる", "とめる", "英語をきく"],
    hi: ["ज़ोर से पढ़ो", "पढ़ना रोको", "अंग्रेज़ी में सुनो"],
  });

  let activeBtn = null;
  let activeLabel = "";
  let cachedVoices = [];

  function supported() {
    return typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof SpeechSynthesisUtterance === "function";
  }

  function refreshVoices() {
    try {
      if (supported()) cachedVoices = window.speechSynthesis.getVoices() || [];
    } catch {
      cachedVoices = [];
    }
  }

  if (supported()) {
    refreshVoices();
    try {
      window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
    } catch { /* Older WebKit */ }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
      });
    }
  }

  function labelsFor(code) {
    return LABELS[code] || LABELS.en;
  }

  function cleanText(raw, langCode) {
    let text = String(raw || "").replace(/_{2,}/g, ", ").replace(/\s+/g, " ").trim();
    if (langCode === "sk" || langCode === "en") {
      const mul = langCode === "sk" ? " krát " : " times ";
      const div = langCode === "sk" ? " deleno " : " divided by ";
      const sub = langCode === "sk" ? " mínus " : " minus ";
      if (text.length <= 42 || /[0-9]\s*[×÷−]\s*[0-9]/.test(text)) {
        text = text.replace(/\s*×\s*/g, mul).replace(/\s*÷\s*/g, div).replace(/\s*−\s*/g, sub);
      }
    }
    return text.replace(/\s+/g, " ").trim();
  }

  function extractEnglish(text, subject) {
    if (subject !== "anglictina" || !text) return null;
    const raw = String(text);
    const hasSlovakDiacritics = s => /[áäčďéíĺľňóôŕšťúýž]/i.test(s);
    const validEn = s => {
      const t = s.trim();
      return t.length >= 2 && /[a-zA-Z]{2,}/.test(t) && !hasSlovakDiacritics(t);
    };
    const quotePatterns = [
      /„([^“]+)“/g,
      /"([^"]+)"/g,
      /‚([^‘]+)‘/g,
      /'([^']+)'/g,
    ];
    for (const rx of quotePatterns) {
      const hits = [];
      let m;
      while ((m = rx.exec(raw)) !== null) {
        if (validEn(m[1])) hits.push(m[1].trim());
      }
      if (hits.length) return hits.join(", ");
    }
    const colon = raw.indexOf(":");
    if (colon >= 0) {
      const tail = raw.slice(colon + 1).replace(/[?.!]+$/, "").trim();
      if (validEn(tail)) return tail;
    }
    return null;
  }

  function pickVoice(bcp) {
    if (!cachedVoices.length) refreshVoices();
    const lower = bcp.toLowerCase();
    const prefix = lower.split("-")[0];
    return cachedVoices.find(v => (v.lang || "").toLowerCase() === lower) ||
      cachedVoices.find(v => (v.lang || "").toLowerCase().startsWith(prefix)) ||
      null;
  }

  function resetBtn() {
    if (activeBtn) {
      activeBtn.setAttribute("aria-pressed", "false");
      if (activeLabel) {
        activeBtn.setAttribute("aria-label", activeLabel);
        activeBtn.title = activeLabel;
      }
    }
    activeBtn = null;
    activeLabel = "";
  }

  function stop() {
    if (!supported()) return;
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    resetBtn();
  }

  function speak(raw, langCode, btn, uiCode) {
    if (!supported() || !raw) return;
    if (activeBtn === btn && window.speechSynthesis.speaking) {
      stop();
      return;
    }
    stop();
    const bcp = BCP47[langCode] || BCP47[uiCode] || "en-GB";
    const text = cleanText(raw, langCode);
    if (!text) return;
    const [, stopLabel] = labelsFor(uiCode);
    const prevLabel = btn.getAttribute("aria-label") || "";
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = bcp;
      u.rate = 0.94;
      const v = pickVoice(bcp);
      if (v) u.voice = v;
      activeBtn = btn;
      activeLabel = prevLabel;
      btn.setAttribute("aria-pressed", "true");
      btn.setAttribute("aria-label", stopLabel);
      btn.title = stopLabel;
      u.onend = () => { if (activeBtn === btn) resetBtn(); };
      u.onerror = () => { if (activeBtn === btn) resetBtn(); };
      window.speechSynthesis.speak(u);
    } catch {
      resetBtn();
    }
  }

  function makeBtn(label, caption, cls, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tts-btn" + (cls ? " " + cls : "");
    b.textContent = caption;
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", label);
    b.title = label;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick(b);
    });
    return b;
  }

  function attach(promptEl, text, langCode, uiCode, subject) {
    if (!supported() || !text || !String(text).trim()) return promptEl;
    const [listenLabel, , enLabel] = labelsFor(uiCode);
    const row = document.createElement("div");
    row.className = "otazka-hlava";
    const group = document.createElement("div");
    group.className = "tts-skupina";

    const readBtn = makeBtn(listenLabel, "🔊", "", (b) => speak(text, langCode || uiCode, b, uiCode));
    group.append(readBtn);

    const enExpr = langCode !== "en" ? extractEnglish(text, subject) : null;
    if (enExpr) {
      const enBtn = makeBtn(enLabel + ": " + enExpr, "🇬🇧 🔊", "tts-en", (b) => speak(enExpr, "en", b, uiCode));
      group.append(enBtn);
    }

    row.append(promptEl, group);
    return row;
  }

  return Object.freeze({ supported, cleanText, extractEnglish, speak, stop, attach });
})();
