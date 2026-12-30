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
    sk: ["Prečítať nahlas", "Zastaviť čítanie", "Vypočuť po anglicky", "Prečítať možnosti", "Prečítať vysvetlenie"],
    en: ["Read aloud", "Stop reading", "Listen in English", "Read choices", "Read explanation"],
    de: ["Vorlesen", "Vorlesen stoppen", "Auf Englisch anhören", "Antworten vorlesen", "Erklärung vorlesen"],
    ru: ["Прочитать вслух", "Остановить чтение", "Послушать по-английски", "Прочитать варианты", "Прочитать объяснение"],
    "zh-Hans": ["朗读题目", "停止朗读", "听英语发音", "朗读选项", "朗读解析"],
    ja: ["よみあげる", "とめる", "英語をきく", "せんたくしをよむ", "せつめいをよむ"],
    hi: ["ज़ोर से पढ़ो", "पढ़ना रोको", "अंग्रेज़ी में सुनो", "विकल्प पढ़ो", "व्याख्या पढ़ो"],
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

  const OPS = Object.freeze({
    sk: [" krát ", " deleno ", " mínus "],
    en: [" times ", " divided by ", " minus "],
    de: [" mal ", " geteilt durch ", " minus "],
    ru: [" умножить на ", " разделить на ", " минус "],
    "zh-Hans": [" 乘以 ", " 除以 ", " 减 "],
    ja: [" かける ", " わる ", " ひく "],
    hi: [" गुना ", " भाग ", " घटा "],
  });
  const CHOICE_LETTERS = Object.freeze(["A", "B", "C", "D", "E", "F"]);

  function cleanText(raw, langCode) {
    let text = String(raw || "").replace(/_{2,}/g, ", ").replace(/\s+/g, " ").trim();
    const ops = OPS[langCode];
    if (ops) {
      if (text.length <= 48 || /[0-9]\s*[×÷−]\s*[0-9]/.test(text)) {
        text = text.replace(/\s*×\s*/g, ops[0]).replace(/\s*÷\s*/g, ops[1]).replace(/\s*−\s*/g, ops[2]);
      }
      let prev;
      // Convert · as multiplication between numeric/parenthesized operands (never inside L2 · 0/44 or J/(kg·°C)).
      do {
        prev = text;
        text = text.replace(/(^|[\s(=+\-×÷−])([0-9]+(?:[,.][0-9]+)?|\)|\?)\s*·\s*([0-9]+(?:[,.][0-9]+)?|\(|\?)(?=$|[\s)=+\-×÷−.,!?])/g, (_, pre, a, b) => pre + a + ops[0] + b);
      } while (text !== prev);
      // Convert spaced : as division between numeric/parenthesized operands (never 08:15 or A: ...).
      do {
        prev = text;
        text = text.replace(/(^|[\s(=+\-×÷−])([0-9]+(?:[,.][0-9]+)?|\)|\?)\s+:\s+([0-9]+(?:[,.][0-9]+)?|\(|\?)(?=$|[\s)=+\-×÷−.,!?])/g, (_, pre, a, b) => pre + a + ops[1] + b);
      } while (text !== prev);
      // In equations (containing =), also speak algebraic · and spaced : (e.g., s = v · t, I = U : R).
      if (text.includes("=")) {
        do {
          prev = text;
          text = text.replace(/(^|[\s(=])([A-Za-zρ]|\d+)\s+·\s+([A-Za-z]|\d+)(?=$|[\s)=.,!?])/g, (_, pre, a, b) => pre + a + ops[0] + b);
          text = text.replace(/(^|[\s(=])([A-Za-zρ]|\d+)\s+:\s+([A-Za-z]|\d+)(?=$|[\s)=.,!?])/g, (_, pre, a, b) => pre + a + ops[1] + b);
        } while (text !== prev);
      }
    }
    return text.replace(/\s+/g, " ").trim();
  }

  function formatOptions(options) {
    if (!Array.isArray(options)) return "";
    const cleaned = options.map(o => String(o ?? "").trim()).filter(Boolean);
    if (cleaned.length < 2) return "";
    return cleaned.map((o, i) => (CHOICE_LETTERS[i] || String(i + 1)) + ": " + o).join(". ");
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
    const wasActive = Boolean(activeBtn);
    if (activeBtn) {
      activeBtn.setAttribute("aria-pressed", "false");
      if (activeLabel) {
        activeBtn.setAttribute("aria-label", activeLabel);
        activeBtn.title = activeLabel;
      }
    }
    activeBtn = null;
    activeLabel = "";
    if (wasActive && typeof document !== "undefined") {
      document.dispatchEvent(new CustomEvent("mesto:tts", { detail: { active: false } }));
    }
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
      if (typeof document !== "undefined") {
        document.dispatchEvent(new CustomEvent("mesto:tts", { detail: { active: true } }));
      }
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

  function makeButtons({ text, options, why, langCode, uiCode, subject } = {}) {
    if (!supported()) return [];
    const ui = uiCode || langCode || "en";
    const speechLang = langCode || ui;
    const [listenLabel, , enLabel, choicesLabel, whyLabel] = labelsFor(ui);
    const btns = [];
    if (text && String(text).trim()) {
      btns.push(makeBtn(listenLabel, "🔊", "", (b) => speak(text, speechLang, b, ui)));
      const enExpr = speechLang !== "en" ? extractEnglish(text, subject) : null;
      if (enExpr) {
        btns.push(makeBtn(enLabel + ": " + enExpr, "🇬🇧 🔊", "tts-en", (b) => speak(enExpr, "en", b, ui)));
      }
    }
    const optsText = formatOptions(options);
    if (optsText) {
      btns.push(makeBtn(choicesLabel, "💬 🔊", "tts-volby", (b) => speak(optsText, speechLang, b, ui)));
    }
    if (why && String(why).trim()) {
      btns.push(makeBtn(whyLabel, "🔊", "tts-why", (b) => speak(why, speechLang, b, ui)));
    }
    return btns;
  }

  function attach(promptEl, text, langCode, uiCode, subject, options) {
    if (!supported() || !text || !String(text).trim()) return promptEl;
    const btns = makeButtons({ text, options, langCode, uiCode, subject });
    if (!btns.length) return promptEl;
    const row = document.createElement("div");
    row.className = "otazka-hlava";
    const group = document.createElement("div");
    group.className = "tts-skupina";
    group.append(...btns);
    row.append(group, promptEl);
    return row;
  }

  function attachExplanation(el, text, langCode, uiCode) {
    if (!supported() || !text || !String(text).trim()) return el;
    const ui = uiCode || langCode || "en";
    const [, , , , whyLabel] = labelsFor(ui);
    const row = document.createElement("div");
    row.className = "vysvetlenie-hlava";
    const btn = makeBtn(whyLabel, "🔊", "tts-why", (b) => speak(text, langCode || ui, b, ui));
    row.append(btn, el);
    return row;
  }

  return Object.freeze({ supported, cleanText, extractEnglish, speak, stop, attach, attachExplanation, makeButtons });
})();
if (typeof globalThis !== "undefined") globalThis.MestoHlas = MestoHlas;
