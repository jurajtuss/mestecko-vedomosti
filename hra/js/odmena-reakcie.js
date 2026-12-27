"use strict";

/**
 * Mestečko vedomostí · Audiovizuálne odmeny a reakcie na odpovede.
 * - 100 % vektorové SVG + CSS + Web Audio (+0,00 MiB bitmapovej RAM).
 * - Bez zásahu do uloženia v7, bez zmeny existujúcich `mesto:zvuk` WAV hlasov.
 * - Rešpektuje stlmenie (`zvuk: false`), `document.hidden` a `prefers-reduced-motion`.
 * - Podporuje všetkých 7 jazykov deterministicky podľa hashu tokenu.
 */
const MestoOdmena = (() => {
  const MAX_CACHE = 40;
  const WRONG_AHA_DELAY_MS = 700;
  const PARTICLE_TTL_MS = 2400;
  const SVG_NS = "http://www.w3.org/2000/svg";

  const COPY = Object.freeze({
    sk: Object.freeze({
      happy: ["Výborne!", "Skvelý postreh!", "Presne tak!", "Šikovne!"],
      streak: "🔥 {n}× v rade!",
      fanfare: "⚡ {n}× v rade!",
      repaired: "💪 Opravené!",
      repairedSub: "Zvládol si otázku z minula.",
      ode: "🎉 Skvelá práca!",
      odeBig: "🏆 Veľký úspech!",
      partial: "⭐ Skoro! Už len kúsok!",
      wrong: "💡 Pozri, ako na to",
      comfort: "💛 Nevadí, presne takto sa učíš!",
      examLow: "📘 Dobrý tréning!",
      step: "Nový krok stavby",
      badge: "Majster témy",
      item: "Nová vec do domu",
      bonus: "Bonus vyhratý",
      garage: "Úprava garáže",
      examHigh: "Výborná skúška",
      tapNext: "Klikni pre ďalšie",
    }),
    en: Object.freeze({
      happy: ["Awesome!", "Sharp eye!", "Spot on!", "Well done!"],
      streak: "🔥 {n} in a row!",
      fanfare: "⚡ {n} in a row!",
      repaired: "💪 Fixed it!",
      repairedSub: "You mastered a tricky one.",
      ode: "🎉 Great work!",
      odeBig: "🏆 Big win!",
      partial: "⭐ Almost! Just a bit more!",
      wrong: "💡 See how it works",
      comfort: "💛 No worries, that's how you learn!",
      examLow: "📘 Good practice!",
      step: "New building step",
      badge: "Topic master",
      item: "New home item",
      bonus: "Bonus won",
      garage: "Garage upgrade",
      examHigh: "Great test",
      tapNext: "Tap for next",
    }),
    de: Object.freeze({
      happy: ["Super!", "Toll erkannt!", "Genau richtig!", "Klasse!"],
      streak: "🔥 {n}× in Folge!",
      fanfare: "⚡ {n}× in Folge!",
      repaired: "💪 Geschafft!",
      repairedSub: "Diesmal hat es geklappt.",
      ode: "🎉 Tolle Arbeit!",
      odeBig: "🏆 Großer Erfolg!",
      partial: "⭐ Fast! Nur noch ein Stück!",
      wrong: "💡 Schau, wie es geht",
      comfort: "💛 Kein Problem, so lernst du!",
      examLow: "📘 Gutes Training!",
      step: "Neuer Bauschritt",
      badge: "Themenmeister",
      item: "Neues Teil fürs Haus",
      bonus: "Bonus gewonnen",
      garage: "Garagen-Umbau",
      examHigh: "Starker Test",
      tapNext: "Tippen für weiter",
    }),
    ru: Object.freeze({
      happy: ["Отлично!", "Точный взгляд!", "Именно так!", "Молодец!"],
      streak: "🔥 {n} подряд!",
      fanfare: "⚡ {n} подряд!",
      repaired: "💪 Исправлено!",
      repairedSub: "Ты справился с прошлой задачей.",
      ode: "🎉 Отличная работа!",
      odeBig: "🏆 Большой успех!",
      partial: "⭐ Почти! Ещё чуть-чуть!",
      wrong: "💡 Посмотри, как надо",
      comfort: "💛 Ничего страшного, так учатся!",
      examLow: "📘 Хорошая тренировка!",
      step: "Новый шаг стройки",
      badge: "Мастер темы",
      item: "Новая вещь в дом",
      bonus: "Бонус выигран",
      garage: "Улучшение гаража",
      examHigh: "Отличный тест",
      tapNext: "Нажми дальше",
    }),
    "zh-Hans": Object.freeze({
      happy: ["太棒了！", "眼力真好！", "完全正确！", "做得好！"],
      streak: "🔥 连对 {n} 题！",
      fanfare: "⚡ 连对 {n} 题！",
      repaired: "💪 答对了！",
      repairedSub: "你攻克了之前的难题。",
      ode: "🎉 真厉害！",
      odeBig: "🏆 大获成功！",
      partial: "⭐ 差一点！再加油！",
      wrong: "💡 看看正确答案",
      comfort: "💛 没关系，这样学得更快！",
      examLow: "📘 很棒的练习！",
      step: "建造新进展",
      badge: "主题大师",
      item: "家里新添物品",
      bonus: "赢得奖励",
      garage: "车库升级",
      examHigh: "测验很棒",
      tapNext: "点击继续",
    }),
    ja: Object.freeze({
      happy: ["すごい！", "ばっちり！", "大せいかい！", "やったね！"],
      streak: "🔥 {n}問れんぞく！",
      fanfare: "⚡ {n}問れんぞく！",
      repaired: "💪 クリア！",
      repairedSub: "まえの問題ができたね。",
      ode: "🎉 すばらしい！",
      odeBig: "🏆 大きなせいこう！",
      partial: "⭐ おしい！あと少し！",
      wrong: "💡 やり方を見よう",
      comfort: "💛 だいじょうぶ、こうして覚えるよ！",
      examLow: "📘 いいれんしゅう！",
      step: "けんせつの新ステップ",
      badge: "テーマの達人",
      item: "おうちの新アイテム",
      bonus: "ボーナス獲得",
      garage: "ガレージ改造",
      examHigh: "よくできたテスト",
      tapNext: "タップして次へ",
    }),
    hi: Object.freeze({
      happy: ["शाबाश!", "बढ़िया ध्यान!", "बिल्कुल सही!", "बहुत अच्छा!"],
      streak: "🔥 लगातार {n} सही!",
      fanfare: "⚡ लगातार {n} सही!",
      repaired: "💪 सुधार लिया!",
      repairedSub: "तुमने पिछला कठिन सवाल हल कर लिया।",
      ode: "🎉 शानदार काम!",
      odeBig: "🏆 बड़ी सफलता!",
      partial: "⭐ लगभग सही! बस थोड़ा और!",
      wrong: "💡 देखो कैसे करें",
      comfort: "💛 कोई बात नहीं, ऐसे ही सीखते हैं!",
      examLow: "📘 अच्छा अभ्यास!",
      step: "निर्माण का नया कदम",
      badge: "विषय मास्टर",
      item: "घर के लिए नई चीज़",
      bonus: "बोनस जीता",
      garage: "गैराज सुधार",
      examHigh: "बढ़िया परीक्षा",
      tapNext: "आगे के लिए टैप करें",
    }),
  });

  let streak = 0;
  let wrongStreak = 0;
  let lastMood = null;
  let lastTier = null;
  let audioPlayedCount = 0;
  let audioCtx = null;
  let noiseBuf = null;
  const activeTimers = new Set();
  const activeNodes = new Set();
  const cache = new Map();

  function textFor(lang) {
    return COPY[lang] || COPY.sk;
  }

  function hashToken(token) {
    const s = String(token || "0");
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function isReducedMotion() {
    try {
      return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    } catch {
      return false;
    }
  }

  function setCache(token, entry) {
    if (!token) return;
    if (cache.has(token)) cache.delete(token);
    cache.set(token, entry);
    while (cache.size > MAX_CACHE) {
      const oldest = cache.keys().next().value;
      cache.delete(oldest);
    }
  }

  function buildInfo(opts, curStreak, curWrong, fresh) {
    const lang = opts.lang || "sk";
    const t = textFor(lang);
    const correct = Boolean(opts.correct);
    const partial = Boolean(opts.partial && !correct);
    const repaired = Boolean(correct && opts.repaired);
    const examResult = opts.examResult || null;
    const examHigh = Boolean(examResult && Number(examResult.spravne) >= 8);
    const examLow = Boolean(!correct && examResult && Number(examResult.spravne) < 8);
    const specialReason = opts.itemOrPet ? "item"
      : opts.badge ? "badge"
      : opts.step ? "step"
      : opts.garageUpgrade ? "garage"
      : opts.bonusWin ? "bonus"
      : examHigh ? "examHigh"
      : null;
    const isStreakOde = Boolean(correct && curStreak >= 10 && curStreak % 5 === 0);
    const isOde = Boolean(specialReason || isStreakOde);
    const isFanfare = Boolean(correct && curStreak >= 5 && curStreak % 5 === 0);
    const h = hashToken(opts.token);

    let mood = "wrong";
    let tier = "wrong";
    let headline = t.wrong;
    let pill = "";
    let sub = "";
    let cardClass = "odmena-karta-chyba";
    let comfort = false;

    if (isOde) {
      mood = "ode";
      tier = "ode";
      headline = (opts.badge || opts.itemOrPet || examHigh || isStreakOde) ? t.odeBig : t.ode;
      pill = specialReason ? t[specialReason] : t.fanfare.replace("{n}", String(curStreak));
      cardClass = "odmena-karta-velka";
    } else if (repaired) {
      mood = "repaired";
      tier = "repaired";
      headline = t.repaired;
      pill = curStreak >= 3 ? t.streak.replace("{n}", String(curStreak)) : "";
      sub = curStreak >= 3 ? "" : t.repairedSub;
      cardClass = "odmena-karta-dobre";
    } else if (correct && curStreak >= 3) {
      mood = "streak";
      tier = isFanfare ? "fanfare" : "streak";
      headline = t.happy[h % t.happy.length];
      pill = (isFanfare ? t.fanfare : t.streak).replace("{n}", String(curStreak));
      cardClass = "odmena-karta-dobre";
    } else if (correct) {
      mood = "happy";
      tier = "happy";
      headline = t.happy[h % t.happy.length];
      pill = curStreak >= 2 ? t.streak.replace("{n}", String(curStreak)) : "";
      cardClass = "odmena-karta-dobre";
    } else if (partial) {
      mood = "partial";
      tier = "partial";
      headline = t.partial;
      pill = "";
      cardClass = "odmena-karta-ciastocna";
    } else if (examLow) {
      mood = "examLow";
      tier = "examLow";
      headline = t.examLow;
      sub = t.comfort;
      cardClass = "odmena-karta-chyba";
      comfort = true;
    } else {
      mood = "wrong";
      tier = "wrong";
      comfort = curWrong >= 2;
      headline = comfort ? t.comfort : t.wrong;
      sub = comfort ? t.wrong : "";
      cardClass = "odmena-karta-chyba";
    }

    return {
      token: opts.token || "",
      mood,
      tier,
      headline,
      pill,
      sub,
      cardClass,
      streak: curStreak,
      wrongStreak: curWrong,
      fanfare: isFanfare,
      repaired,
      comfort,
      specialReason,
      fresh: Boolean(fresh),
      lang,
    };
  }

  function recordAndPlay(opts = {}) {
    const token = opts.token ? String(opts.token) : "";
    if (token && cache.has(token)) {
      return { ...cache.get(token), fresh: false };
    }
    const correct = Boolean(opts.correct);
    const partial = Boolean(opts.partial && !correct);
    if (correct) {
      streak += 1;
      wrongStreak = 0;
    } else if (partial) {
      wrongStreak = 0;
    } else {
      streak = 0;
      wrongStreak += 1;
    }
    const info = buildInfo(opts, streak, wrongStreak, true);
    lastMood = info.mood;
    lastTier = info.tier;
    if (token) setCache(token, info);
    playAudio(info, Boolean(opts.soundEnabled));
    return { ...info };
  }

  function peek(opts = {}) {
    const token = opts.token ? String(opts.token) : "";
    if (token && cache.has(token)) {
      return { ...cache.get(token) };
    }
    return buildInfo(opts, opts.correct ? Math.max(1, Number(opts.streak) || 1) : 0, opts.comfort ? 2 : 0, false);
  }

  function consumeFresh(token) {
    const key = token ? String(token) : "";
    if (!key || !cache.has(key)) return;
    const entry = cache.get(key);
    entry.fresh = false;
  }

  function classify(opts = {}) {
    const curStreak = opts.correct ? Math.max(1, Number(opts.streak) || 1) : 0;
    const curWrong = !opts.correct && !opts.partial ? Math.max(1, Number(opts.wrongStreak) || 1) : 0;
    return buildInfo(opts, curStreak, curWrong, false);
  }

  function delayMs(info) {
    if (!info) return 850;
    if (info.mood === "ode") return 2500;
    if (info.mood === "streak" || info.mood === "repaired") return 1450;
    return 900;
  }

  // ── Web Audio harmonizované ódy (0 KB dát, bez konfliktu s existujúcimi WAV) ──
  function getCtx() {
    if (typeof window === "undefined") return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function getNoise(c) {
    if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
      const len = Math.floor(c.sampleRate * 0.7);
      noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function trackNode(node, endMs) {
    activeNodes.add(node);
    const id = setTimeout(() => {
      activeTimers.delete(id);
      activeNodes.delete(node);
    }, Math.max(60, endMs));
    activeTimers.add(id);
  }

  function tone(c, t, dur, f0, f1, type = "triangle", vol = 0.055) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.018, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
    trackNode(o, (t - c.currentTime + dur + 0.1) * 1000);
  }

  function shimmerNoise(c, t, dur, freq, q, vol) {
    const src = c.createBufferSource();
    src.buffer = getNoise(c);
    const flt = c.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.setValueAtTime(q, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + dur + 0.03);
    trackNode(src, (t - c.currentTime + dur + 0.1) * 1000);
  }

  function playAudio(info, soundEnabled) {
    if (!soundEnabled || typeof document === "undefined" || document.hidden) return;
    try {
      const c = getCtx();
      if (!c) return;
      const t = c.currentTime + 0.01;
      const m = 0.85;
      audioPlayedCount += 1;

      if (info.mood === "ode") {
        // 2,2 s 3-hlasá rozprávková óda (harfa + melódia + teplý akord + jemné trblietanie)
        const harp = [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
        harp.forEach((f, i) => tone(c, t + i * 0.075, 0.55, f, f, "triangle", 0.048 * m));
        const melody = [
          [0.08, 523.25, 0.24], [0.28, 587.33, 0.22], [0.48, 659.25, 0.26],
          [0.72, 783.99, 0.28], [0.98, 880.0, 0.32], [1.26, 1046.5, 0.88],
        ];
        melody.forEach(([d, f, dur]) => {
          tone(c, t + d, dur, f, f, "sine", 0.058 * m);
          tone(c, t + d, dur * 0.9, f * 0.5, f * 0.5, "triangle", 0.028 * m);
        });
        [261.63, 329.63, 392.0, 523.25].forEach(f =>
          tone(c, t + 1.24, 0.95, f, f, "sine", 0.026 * m)
        );
        shimmerNoise(c, t + 1.2, 0.65, 2200, 1.1, 0.018 * m);
      } else if (info.mood === "repaired") {
        // Víťazný obrat v D dur (ladí s dozvukom)
        [587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
          tone(c, t + 0.06 + i * 0.075, 0.42, f, f, "triangle", 0.052 * m);
          tone(c, t + 0.06 + i * 0.075, 0.36, f * 2, f * 2, "sine", 0.014 * m);
        });
      } else if (info.mood === "streak" && info.fanfare) {
        // Krátka 1,2 s fanfára pri 5× v rade
        const seq = [[0.06, 523.25, 0.16], [0.20, 659.25, 0.16], [0.34, 783.99, 0.18],
          [0.50, 880.0, 0.18], [0.66, 1046.5, 0.54]];
        seq.forEach(([d, f, dur]) => {
          tone(c, t + d, dur, f, f, "triangle", 0.056 * m);
          tone(c, t + d, dur, f * 0.75, f * 0.75, "sine", 0.022 * m);
        });
      } else if (info.mood === "streak") {
        // Iskrivé harfové arpeggio pri 3–4× v rade
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          tone(c, t + 0.08 + i * 0.06, 0.34, f, f, "triangle", 0.048 * m)
        );
      } else if (info.mood === "happy") {
        // Stúpajúca pentatonika podľa série (1× C5-E5-G5, 2× D5-G5-A5)
        const base = info.streak >= 2 ? [587.33, 783.99, 880.0] : [523.25, 659.25, 783.99];
        base.forEach((f, i) => tone(c, t + 0.10 + i * 0.055, 0.24, f, f, "sine", 0.044 * m));
      } else if (info.mood === "partial") {
        // Otázny, povzbudivý marimbový krok na polceste
        [523.25, 587.33, 659.25].forEach((f, i) =>
          tone(c, t + 0.08 + i * 0.085, 0.26, f, f, "triangle", 0.04 * m)
        );
      } else if (info.mood === "examLow") {
        // Mäkký povzbudivý trojzvuk po skúške
        [261.63, 329.63, 392.0].forEach((f, i) =>
          tone(c, t + 0.08 + i * 0.11, 0.42, f, f, "sine", 0.036 * m)
        );
      } else {
        // Mäkký, tichý drevitý dvojzvuk nadol D4 → C4 (žiadny agresívny bzučiak)
        tone(c, t + 0.08, 0.22, 293.66, 277.18, "sine", 0.042 * m);
        tone(c, t + 0.24, 0.28, 261.63, 246.94, "triangle", 0.036 * m);
      }
    } catch {
      /* Audio nikdy neblokuje zobrazenie odpovede. */
    }
  }

  function stopAudio() {
    for (const id of activeTimers) clearTimeout(id);
    activeTimers.clear();
    for (const n of activeNodes) {
      try { n.stop?.(0); } catch {}
      try { n.disconnect?.(); } catch {}
    }
    activeNodes.clear();
    try { audioCtx?.suspend?.().catch?.(() => {}); } catch {}
  }

  // ── SVG mini-postavička hráča (preberá farbu trička a doplnky z `ozdoby`) ──
  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  }

  function buildMascot(mood, ozdoby = {}) {
    const items = ozdoby || {};
    const isSuit = Boolean(items.kostym);
    const isTeal = !isSuit && Boolean(items.tricko);
    const hasCap = !isSuit && Boolean(items.ciapka);
    const hasGlasses = !isSuit && Boolean(items.okuliare);
    const hasVisor = isSuit && Boolean(items.okuliare);

    const tunic = isSuit ? "#f1f5f9" : isTeal ? "#1e8c7e" : "#d9842b";
    const tunicShade = isSuit ? "#cbd5e1" : isTeal ? "#15685d" : "#b36518";
    const joy = mood === "happy" || mood === "streak" || mood === "repaired" || mood === "ode";

    const svg = svgEl("svg", {
      viewBox: "0 0 76 76",
      width: 68,
      height: 68,
      class: "odmena-maskot",
      "aria-hidden": "true",
      focusable: "false",
    });

    // Mäkký tieň pod nohami
    svg.append(svgEl("ellipse", { cx: 38, cy: 67, rx: 16, ry: 4, fill: "rgba(23,73,62,0.16)" }));

    const body = svgEl("g", { class: "odmena-telo" });

    // Nohy
    body.append(
      svgEl("rect", { x: 30, y: 55, width: 6, height: 10, rx: 3, fill: isSuit ? "#64748b" : "#3a4f5c" }),
      svgEl("rect", { x: 40, y: 55, width: 6, height: 10, rx: 3, fill: isSuit ? "#64748b" : "#3a4f5c" })
    );

    // Ruky (hore pri oslave, dolu pri sklesnutí)
    if (joy) {
      body.append(
        svgEl("path", { d: "M27 44 L17 30", stroke: tunic, "stroke-width": 5.5, "stroke-linecap": "round" }),
        svgEl("path", { d: "M49 44 L59 30", stroke: tunic, "stroke-width": 5.5, "stroke-linecap": "round" }),
        svgEl("circle", { cx: 16, cy: 29, r: 3.4, fill: "#f6c9a0" }),
        svgEl("circle", { cx: 60, cy: 29, r: 3.4, fill: "#f6c9a0" })
      );
    } else if (mood === "examLow") {
      body.append(
        svgEl("path", { d: "M27 44 L21 51", stroke: tunic, "stroke-width": 5.5, "stroke-linecap": "round" }),
        svgEl("path", { d: "M49 44 L57 38", stroke: tunic, "stroke-width": 5.5, "stroke-linecap": "round" }),
        svgEl("rect", { x: 16, y: 47, width: 10, height: 11, rx: 2, fill: "#2a7b6f", stroke: "#fffaf0", "stroke-width": 1.2 })
      );
    } else if (mood === "partial") {
      body.append(
        svgEl("path", { d: "M27 44 L21 52", stroke: tunic, "stroke-width": 5.5, "stroke-linecap": "round" }),
        svgEl("path", { d: "M49 44 L57 35", stroke: tunic, "stroke-width": 5.5, "stroke-linecap": "round" }),
        svgEl("circle", { cx: 57.5, cy: 34.5, r: 3.2, fill: "#f6c9a0" })
      );
    } else {
      body.append(
        svgEl("path", { d: "M27 44 L21 54", stroke: tunic, "stroke-width": 5.5, "stroke-linecap": "round", class: "odmena-ruka-l" }),
        svgEl("path", { d: "M49 44 L55 54", stroke: tunic, "stroke-width": 5.5, "stroke-linecap": "round", class: "odmena-ruka-r" }),
        svgEl("circle", { cx: 21, cy: 55, r: 3.2, fill: "#f6c9a0" }),
        svgEl("circle", { cx: 55, cy: 55, r: 3.2, fill: "#f6c9a0" })
      );
    }

    // Trup / tričko / skafander
    body.append(svgEl("rect", { x: 26, y: 39, width: 24, height: 19, rx: 9, fill: tunic, stroke: tunicShade, "stroke-width": 1.4 }));
    if (isSuit) {
      body.append(
        svgEl("rect", { x: 33, y: 44, width: 10, height: 7, rx: 2, fill: "#38bdf8", stroke: "#1e3a5f", "stroke-width": 1 }),
        svgEl("rect", { x: 26, y: 52, width: 24, height: 3, fill: "#1e3a5f" })
      );
    } else {
      body.append(svgEl("path", { d: "M31 40 Q38 45 45 40", fill: "none", stroke: "#fffaf0", "stroke-width": 1.6, "stroke-linecap": "round" }));
    }

    // Hlava
    const head = svgEl("g", { class: "odmena-hlava" });
    if (isSuit) {
      head.append(svgEl("circle", { cx: 38, cy: 27, r: 16.5, fill: "rgba(224,242,254,0.88)", stroke: "#64748b", "stroke-width": 1.8, class: "odmena-prilba" }));
    }
    head.append(svgEl("circle", { cx: 38, cy: 28, r: 12.2, fill: "#f6c9a0", stroke: "#d49c6e", "stroke-width": 1 }));

    // Vlasy alebo čiapka
    if (hasCap) {
      const cap = svgEl("g", { class: "odmena-ciapka" });
      cap.append(
        svgEl("path", { d: "M25.5 24 Q26 13 38 13 Q50 13 50.5 24 Z", fill: "#c74b3a", stroke: "#8f2f22", "stroke-width": 1.2 }),
        svgEl("path", { d: "M36 22 L54 24 Q55 26 52 26.5 L35 25 Z", fill: "#9e3325" })
      );
      head.append(cap);
    } else if (!isSuit) {
      head.append(svgEl("path", { d: "M26.5 24 Q29 14.5 38 15 Q47 14.5 49.5 24 Q44 19 38 20 Q32 19 26.5 24 Z", fill: "#5a3a22" }));
    }

    // Tvár · veselé vs. neutrálne vs. 2-fázové oči/ústa
    const faceHappy = svgEl("g", { class: "odmena-tvar-happy" });
    faceHappy.append(
      svgEl("path", { d: "M31.5 27.5 Q33.5 24.5 35.5 27.5", fill: "none", stroke: "#2b211a", "stroke-width": 2, "stroke-linecap": "round" }),
      svgEl("path", { d: "M40.5 27.5 Q42.5 24.5 44.5 27.5", fill: "none", stroke: "#2b211a", "stroke-width": 2, "stroke-linecap": "round" }),
      svgEl("circle", { cx: 30, cy: 31, r: 2.2, fill: "rgba(235,112,92,0.45)" }),
      svgEl("circle", { cx: 46, cy: 31, r: 2.2, fill: "rgba(235,112,92,0.45)" }),
      svgEl("path", { d: "M33 32 Q38 38 43 32", fill: "#fffaf0", stroke: "#2b211a", "stroke-width": 1.6, "stroke-linejoin": "round" })
    );
    const faceSad = svgEl("g", { class: "odmena-tvar-sad" });
    faceSad.append(
      svgEl("circle", { cx: 33.5, cy: 28, r: 1.7, fill: "#2b211a" }),
      svgEl("circle", { cx: 42.5, cy: 28, r: 1.7, fill: "#2b211a" }),
      svgEl("path", { d: "M30.5 25 L35 26.2", fill: "none", stroke: "#5a3a22", "stroke-width": 1.4, "stroke-linecap": "round" }),
      svgEl("path", { d: "M45.5 25 L41 26.2", fill: "none", stroke: "#5a3a22", "stroke-width": 1.4, "stroke-linecap": "round" }),
      svgEl("path", { d: "M34 35 Q38 32 42 35", fill: "none", stroke: "#2b211a", "stroke-width": 1.7, "stroke-linecap": "round" })
    );
    const faceAha = svgEl("g", { class: "odmena-tvar-aha" });
    faceAha.append(
      svgEl("circle", { cx: 33.5, cy: 27, r: 1.8, fill: "#2b211a" }),
      svgEl("circle", { cx: 42.5, cy: 27, r: 1.8, fill: "#2b211a" }),
      svgEl("path", { d: "M34 32.5 Q38 36 42 32.5", fill: "none", stroke: "#2b211a", "stroke-width": 1.8, "stroke-linecap": "round" })
    );

    if (joy) head.append(faceHappy);
    else if (mood === "wrong") head.append(faceSad, faceAha);
    else head.append(faceAha);

    // Okuliare alebo prilbový štít
    if (hasVisor) {
      head.append(svgEl("rect", { x: 25.5, y: 21.5, width: 25, height: 11, rx: 5.5, fill: "rgba(56,189,248,0.34)", stroke: "#0284c7", "stroke-width": 1.3, class: "odmena-stity" }));
    } else if (hasGlasses) {
      const gl = svgEl("g", { class: "odmena-okuliare" });
      gl.append(
        svgEl("circle", { cx: 33.3, cy: 27.2, r: 4.1, fill: "rgba(255,255,255,0.28)", stroke: "#243433", "stroke-width": 1.5 }),
        svgEl("circle", { cx: 42.7, cy: 27.2, r: 4.1, fill: "rgba(255,255,255,0.28)", stroke: "#243433", "stroke-width": 1.5 }),
        svgEl("line", { x1: 37.4, y1: 27.2, x2: 38.6, y2: 27.2, stroke: "#243433", "stroke-width": 1.5 })
      );
      head.append(gl);
    }

    body.append(head);
    svg.append(body);

    // Doplnky nálady (korunka, štít, hviezdičky, mráčik, žiarovka)
    if (mood === "ode") {
      const crown = svgEl("g", { class: "odmena-koruna" });
      crown.append(
        svgEl("path", { d: "M28 14 L30 5 L38 11 L46 5 L48 14 Z", fill: "#f5c43d", stroke: "#b7791f", "stroke-width": 1.2, "stroke-linejoin": "round" }),
        svgEl("circle", { cx: 38, cy: 10.5, r: 1.7, fill: "#ef4444" })
      );
      svg.append(crown);
    }
    if (mood === "repaired") {
      const shield = svgEl("g", { class: "odmena-stit" });
      shield.append(
        svgEl("path", { d: "M58 8 L66 11 V18 C66 23 62 26 58 28 C54 26 50 23 50 18 V11 Z", fill: "#f5c43d", stroke: "#b7791f", "stroke-width": 1.3 }),
        svgEl("path", { d: "M54.5 18 L57 20.5 L62 15", fill: "none", stroke: "#14563f", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" })
      );
      svg.append(shield);
    }
    if (mood === "streak" || mood === "ode") {
      const star = (cx, cy, cls) => svgEl("path", {
        d: `M${cx} ${cy - 4.5} L${cx + 1.4} ${cy - 1.4} L${cx + 4.5} ${cy} L${cx + 1.4} ${cy + 1.4} L${cx} ${cy + 4.5} L${cx - 1.4} ${cy + 1.4} L${cx - 4.5} ${cy} L${cx - 1.4} ${cy - 1.4} Z`,
        fill: "#f5c43d", stroke: "#b7791f", "stroke-width": 0.7, class: cls,
      });
      svg.append(star(13, 14, "odmena-hviezda"), star(64, 15, "odmena-hviezda odmena-hviezda-2"));
    }
    if (mood === "partial") {
      const half = svgEl("g", { class: "odmena-polhviezda" });
      half.append(
        svgEl("path", { d: "M60 8 L62 13 L67 13.5 L63.2 17 L64.3 22 L60 19.3 L55.7 22 L56.8 17 L53 13.5 L58 13 Z", fill: "#e2e8f0", stroke: "#b7791f", "stroke-width": 1 }),
        svgEl("path", { d: "M60 8 L60 19.3 L55.7 22 L56.8 17 L53 13.5 L58 13 Z", fill: "#f5c43d" })
      );
      svg.append(half);
    }
    if (mood === "wrong") {
      const cloud = svgEl("g", { class: "odmena-mrak" });
      cloud.append(
        svgEl("path", { d: "M50 18 H65 A4 4 0 0 0 65 10 A5 5 0 0 0 56 8 A4 4 0 0 0 50 18 Z", fill: "#cbd5e1", stroke: "#94a3b8", "stroke-width": 1 })
      );
      const bulb = svgEl("g", { class: "odmena-ziarovka" });
      bulb.append(
        svgEl("circle", { cx: 60, cy: 13, r: 6.2, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.3 }),
        svgEl("rect", { x: 57.5, y: 18.8, width: 5, height: 3.4, rx: 1, fill: "#94a3b8" }),
        svgEl("line", { x1: 60, y1: 3.5, x2: 60, y2: 5.5, stroke: "#eab308", "stroke-width": 1.5, "stroke-linecap": "round" }),
        svgEl("line", { x1: 51, y1: 9, x2: 53, y2: 10, stroke: "#eab308", "stroke-width": 1.5, "stroke-linecap": "round" }),
        svgEl("line", { x1: 69, y1: 9, x2: 67, y2: 10, stroke: "#eab308", "stroke-width": 1.5, "stroke-linecap": "round" })
      );
      svg.append(cloud, bulb);
    }

    return svg;
  }

  function makeParticles(mood) {
    const counts = {
      happy: { coins: 3, stars: 4, confetti: 0, clouds: 0 },
      repaired: { coins: 4, stars: 6, confetti: 0, clouds: 0 },
      streak: { coins: 3, stars: 4, confetti: 10, clouds: 0 },
      ode: { coins: 5, stars: 5, confetti: 12, clouds: 0 },
      wrong: { coins: 0, stars: 0, confetti: 0, clouds: 3 },
    };
    const spec = counts[mood];
    if (!spec) return null;
    const palette = ["#f2b830", "#1e8c7e", "#d95f43", "#38bdf8", "#a855f7", "#22c55e"];
    const wrap = document.createElement("div");
    wrap.className = "odmena-castice";
    wrap.setAttribute("aria-hidden", "true");
    let idx = 0;
    const add = (cls, left, delay, dx, color) => {
      const s = document.createElement("span");
      s.className = "odmena-c " + cls;
      s.style.setProperty("--lx", left + "%");
      s.style.setProperty("--dl", delay + "ms");
      s.style.setProperty("--dx", dx + "px");
      if (color) s.style.setProperty("--col", color);
      wrap.append(s);
      idx += 1;
    };
    for (let i = 0; i < spec.coins; i++) {
      add("odmena-c-minca", 22 + (i * 15) % 60, i * 65, (i % 2 ? 1 : -1) * (10 + i * 5));
    }
    for (let i = 0; i < spec.stars; i++) {
      add("odmena-c-hviezda", 14 + (i * 18) % 72, 40 + i * 55, (i % 2 ? -1 : 1) * (12 + i * 4));
    }
    for (let i = 0; i < spec.confetti; i++) {
      add("odmena-c-konfeta", 8 + ((i * 8.3) % 84), (i % 5) * 55, ((i % 2 ? 1 : -1) * (16 + (i % 4) * 7)), palette[i % palette.length]);
    }
    for (let i = 0; i < spec.clouds; i++) {
      add("odmena-c-oblak", 64 + i * 9, i * 110, 8 + i * 6);
    }
    return idx ? wrap : null;
  }

  function clear(container) {
    if (!container) return;
    for (const child of [...container.children]) {
      if (child.classList?.contains("odmena-scena")) child.remove();
    }
  }

  function mount(container, anchorEl, info, opts = {}) {
    if (!container || !anchorEl || !info) return null;
    clear(container);
    const reduced = isReducedMotion();
    const animate = Boolean(opts.animate && !reduced);
    const compact = Boolean(opts.compact);

    const stage = document.createElement("div");
    stage.className = [
      "odmena-scena",
      "odmena-mood-" + info.mood,
      compact ? "odmena-kompakt" : "",
      animate ? "odmena-ziva" : "odmena-staticka",
      info.mood === "wrong" ? (animate ? "faza-sklesnutie" : "faza-aha") : "",
    ].filter(Boolean).join(" ");
    stage.setAttribute("aria-hidden", "true");
    stage.dataset.mood = info.mood;
    stage.dataset.tier = info.tier;

    const mascot = buildMascot(info.mood, opts.ozdoby);
    const body = document.createElement("div");
    body.className = "odmena-text";
    const headline = document.createElement("strong");
    headline.className = "odmena-nadpis";
    headline.textContent = info.headline;
    body.append(headline);
    if (info.pill) {
      const pill = document.createElement("span");
      pill.className = "odmena-pilulka";
      pill.textContent = info.pill;
      body.append(pill);
    }
    if (info.sub) {
      const sub = document.createElement("small");
      sub.className = "odmena-podtext";
      sub.textContent = info.sub;
      body.append(sub);
    }
    stage.append(mascot, body);

    if (animate) {
      const particles = makeParticles(info.mood);
      if (particles) {
        stage.append(particles);
        setTimeout(() => { if (particles.isConnected) particles.remove(); }, PARTICLE_TTL_MS);
      }
      if (info.mood === "wrong") {
        setTimeout(() => {
          if (stage.isConnected) {
            stage.classList.remove("faza-sklesnutie");
            stage.classList.add("faza-aha");
          }
        }, WRONG_AHA_DELAY_MS);
      }
    }

    // Pridaj jemný vizuálny odlesk na kartu bez zásahu do existujúcich tried/textu.
    anchorEl.classList.remove("odmena-karta-dobre", "odmena-karta-velka", "odmena-karta-ciastocna", "odmena-karta-chyba");
    anchorEl.classList.add(info.cardClass);

    container.insertBefore(stage, anchorEl);

    if (typeof opts.onTapSkip === "function") {
      const skip = ev => {
        if (ev.target?.closest?.("button, a, input, select, textarea")) return;
        opts.onTapSkip();
      };
      stage.classList.add("odmena-preskocit");
      stage.addEventListener("click", skip, { once: true });
      anchorEl.addEventListener("click", skip, { once: true });
    }
    return stage;
  }

  function metrics() {
    return {
      streak,
      wrongStreak,
      lastMood,
      lastTier,
      audioPlayedCount,
      reducedMotion: isReducedMotion(),
      cacheSize: cache.size,
    };
  }

  function reset() {
    stopAudio();
    streak = 0;
    wrongStreak = 0;
    lastMood = null;
    lastTier = null;
    audioPlayedCount = 0;
    cache.clear();
  }

  return {
    recordAndPlay,
    peek,
    consumeFresh,
    classify,
    mount,
    clear,
    buildMascot,
    delayMs,
    stopAudio,
    metrics,
    reset,
  };
})();
