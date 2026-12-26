"use strict";

/**
 * Mestečko vedomostí · Motivácia, denná séria, rodinná nástenka,
 * endgame trofeje, slabé miesta pre rodiča a jemná pripomienka prestávky (D07 + D08).
 * Plne v7 kompatibilné; žiadne zmeny v styl.css ani v uložení starých profilov.
 */
const MestoMotivacia = (() => {
  const CODES = ["sk", "en", "de", "ru", "zh-Hans", "ja", "hi"];
  const TEXTY = Object.freeze({
    sk: {
      streak: "Dni v rade",
      days: ["deň", "dni", "dní"],
      best: "Rekord",
      nextGoal: "Ďalší míľnik",
      doneToday: "Dnes splnené ✓",
      familyTitle: "Rodinná nástenka",
      houses: "Domy",
      stars: "Hviezdy",
      trophiesTitle: "Zlaté majstrovské trofeje",
      trophiesLocked: "Pre majstrov mestečka (37/37 stavieb) · chýba ešte {n}",
      trophyOwned: "V zbierke ✓",
      trophyBuy: "Získať · {n}",
      trophyNeedCoins: "Chýba {n} mincí",
      breakTitle: "Čas na krátku prestávku",
      breakBody: "Skvelá práca! Dnes sa učíš už {n} minút. Daj očiam krátku prestávku.",
      breakOk: "Rozumiem",
      breakMore: "Ešte 10 minút",
      weakTitle: "Čo dieťaťu robí ťažkosti",
      weakEmpty: "Zatiaľ nie sú zaznamenané žiadne opakovane chybné otázky.",
      weakHint: "Tieto otázky sa dieťaťu automaticky vrátia na zopakovanie.",
      weakAnswer: "Správne",
      familyExport: "Stiahnuť zálohu všetkých profilov",
      familyExportDone: "Rodinná záloha bola stiahnutá.",
      familyFound: "Nájdená rodinná záloha ({n} profilov)",
      familyReplace: "Nahradiť všetky profily na tomto zariadení touto rodinnou zálohou?",
      breakLimit: "Denná pripomienka prestávky",
      breakOff: "Vypnutá",
      aboutLink: "O hre (pre rodičov a školy)",
    },
    en: {
      streak: "Day streak",
      days: ["day", "days", "days"],
      best: "Best",
      nextGoal: "Next milestone",
      doneToday: "Done today ✓",
      familyTitle: "Family board",
      houses: "Houses",
      stars: "Stars",
      trophiesTitle: "Master trophies",
      trophiesLocked: "For town masters (37/37 buildings) · {n} left",
      trophyOwned: "Collected ✓",
      trophyBuy: "Unlock · {n}",
      trophyNeedCoins: "{n} coins needed",
      breakTitle: "Time for a short break",
      breakBody: "Great work! You have been practising for {n} minutes today. Give your eyes a short break.",
      breakOk: "Got it",
      breakMore: "10 more minutes",
      weakTitle: "Tricky questions",
      weakEmpty: "No repeated mistakes have been recorded yet.",
      weakHint: "These questions automatically return for gentle review.",
      weakAnswer: "Answer",
      familyExport: "Download backup of all profiles",
      familyExportDone: "Family backup downloaded.",
      familyFound: "Found family backup ({n} profiles)",
      familyReplace: "Replace all profiles on this device with this family backup?",
      breakLimit: "Daily break reminder",
      breakOff: "Off",
      aboutLink: "About the game (for parents & schools)",
    },
    de: {
      streak: "Tage in Folge",
      days: ["Tag", "Tage", "Tage"],
      best: "Rekord",
      nextGoal: "Nächstes Ziel",
      doneToday: "Heute geschafft ✓",
      familyTitle: "Familientafel",
      houses: "Häuser",
      stars: "Sterne",
      trophiesTitle: "Meister-Trophäen",
      trophiesLocked: "Für Stadtmeister (37/37 Bauten) · noch {n}",
      trophyOwned: "Gesammelt ✓",
      trophyBuy: "Freischalten · {n}",
      trophyNeedCoins: "Noch {n} Münzen",
      breakTitle: "Zeit für eine kurze Pause",
      breakBody: "Toll gemacht! Du übst heute schon {n} Minuten. Gönn deinen Augen eine kurze Pause.",
      breakOk: "Verstanden",
      breakMore: "Noch 10 Minuten",
      weakTitle: "Schwierige Fragen",
      weakEmpty: "Bisher wurden keine wiederholten Fehler gespeichert.",
      weakHint: "Diese Fragen kommen automatisch zur Wiederholung zurück.",
      weakAnswer: "Antwort",
      familyExport: "Backup aller Profile laden",
      familyExportDone: "Familien-Backup wurde heruntergeladen.",
      familyFound: "Familien-Backup gefunden ({n} Profile)",
      familyReplace: "Alle Profile auf diesem Gerät durch dieses Backup ersetzen?",
      breakLimit: "Tägliche Pausenerinnerung",
      breakOff: "Aus",
      aboutLink: "Über das Spiel (Eltern & Schulen)",
    },
    ru: {
      streak: "Дней подряд",
      days: ["день", "дня", "дней"],
      best: "Рекорд",
      nextGoal: "Следующая цель",
      doneToday: "Сегодня выполнено ✓",
      familyTitle: "Семейная доска",
      houses: "Дома",
      stars: "Звёзды",
      trophiesTitle: "Золотые трофеи",
      trophiesLocked: "Для мастеров города (37/37 зданий) · осталось {n}",
      trophyOwned: "В коллекции ✓",
      trophyBuy: "Открыть · {n}",
      trophyNeedCoins: "Нужно ещё {n} монет",
      breakTitle: "Пора сделать перерыв",
      breakBody: "Отличная работа! Сегодня ты занимаешься уже {n} мин. Дай глазам отдохнуть.",
      breakOk: "Понятно",
      breakMore: "Ещё 10 минут",
      weakTitle: "Сложные вопросы",
      weakEmpty: "Повторных ошибок пока нет.",
      weakHint: "Эти вопросы автоматически вернутся для повторения.",
      weakAnswer: "Ответ",
      familyExport: "Скачать копию всех профилей",
      familyExportDone: "Семейная резервная копия скачана.",
      familyFound: "Найдена семейная копия ({n} профилей)",
      familyReplace: "Заменить все профили на этом устройстве этой копией?",
      breakLimit: "Напоминание о перерыве",
      breakOff: "Выкл.",
      aboutLink: "Об игре (для родителей и школ)",
    },
    "zh-Hans": {
      streak: "连续天数",
      days: ["天", "天", "天"],
      best: "最佳",
      nextGoal: "下一里程碑",
      doneToday: "今日已完成 ✓",
      familyTitle: "家庭榜",
      houses: "房屋",
      stars: "星星",
      trophiesTitle: "大师奖杯",
      trophiesLocked: "城镇大师专属（37/37 建筑）· 还差 {n}",
      trophyOwned: "已收集 ✓",
      trophyBuy: "解锁 · {n}",
      trophyNeedCoins: "还差 {n} 金币",
      breakTitle: "休息一下吧",
      breakBody: "做得真棒！今天已经练习 {n} 分钟了，让眼睛休息一会儿吧。",
      breakOk: "知道了",
      breakMore: "再玩 10 分钟",
      weakTitle: "容易出错的题目",
      weakEmpty: "目前还没有重复出错的题目。",
      weakHint: "这些题目会自动回来帮你复习。",
      weakAnswer: "答案",
      familyExport: "下载全部档案备份",
      familyExportDone: "家庭备份已下载。",
      familyFound: "发现家庭备份（{n} 个档案）",
      familyReplace: "要用此家庭备份替换本设备上的所有档案吗？",
      breakLimit: "每日休息提醒",
      breakOff: "关闭",
      aboutLink: "关于游戏（家长与学校）",
    },
    ja: {
      streak: "れんぞく日数",
      days: ["日", "日", "日"],
      best: "最高",
      nextGoal: "次の目標",
      doneToday: "今日クリア ✓",
      familyTitle: "家族ボード",
      houses: "家",
      stars: "ほし",
      trophiesTitle: "マスターのトロフィー",
      trophiesLocked: "町マスター限定 (37/37 建物) · あと {n}",
      trophyOwned: "かくとく済み ✓",
      trophyBuy: "手に入れる · {n}",
      trophyNeedCoins: "あと {n} コイン",
      breakTitle: "ちょっときゅうけいしよう",
      breakBody: "よくがんばったね！今日はもう {n} 分れんしゅうしたよ。目を休めよう。",
      breakOk: "わかった",
      breakMore: "あと10分",
      weakTitle: "まちがえやすい問題",
      weakEmpty: "くり返しまちがえた問題はまだありません。",
      weakHint: "これらの問題はあとでもう一度出てきます。",
      weakAnswer: "こたえ",
      familyExport: "全プロフィールのバックアップ",
      familyExportDone: "家族のバックアップを保存しました。",
      familyFound: "家族バックアップが見つかりました（{n}人）",
      familyReplace: "この端末の全プロフィールをこのバックアップに置きかえますか？",
      breakLimit: "1日のきゅうけいリマインダー",
      breakOff: "オフ",
      aboutLink: "ゲームについて（保護者・学校向け）",
    },
    hi: {
      streak: "लगातार दिन",
      days: ["दिन", "दिन", "दिन"],
      best: "सर्वश्रेष्ठ",
      nextGoal: "अगला लक्ष्य",
      doneToday: "आज पूरा ✓",
      familyTitle: "परिवार बोर्ड",
      houses: "घर",
      stars: "सितारे",
      trophiesTitle: "मास्टर ट्रॉफ़ियाँ",
      trophiesLocked: "नगर मास्टर (37/37 इमारतें) · {n} बाकी",
      trophyOwned: "संग्रह में ✓",
      trophyBuy: "प्राप्त करें · {n}",
      trophyNeedCoins: "{n} सिक्के और चाहिए",
      breakTitle: "छोटा ब्रेक लेने का समय",
      breakBody: "शाबाश! आज तुमने {n} मिनट अभ्यास किया है। आँखों को थोड़ा आराम दो।",
      breakOk: "समझ गया",
      breakMore: "10 मिनट और",
      weakTitle: "कठिन प्रश्न",
      weakEmpty: "अभी तक कोई दोहराई गई गलती दर्ज नहीं है।",
      weakHint: "ये प्रश्न दोहराने के लिए अपने-आप वापस आएँगे।",
      weakAnswer: "उत्तर",
      familyExport: "सभी प्रोफ़ाइल का बैकअप डाउनलोड करें",
      familyExportDone: "परिवार बैकअप डाउनलोड हो गया।",
      familyFound: "परिवार बैकअप मिला ({n} प्रोफ़ाइल)",
      familyReplace: "क्या इस डिवाइस के सभी प्रोफ़ाइल को इस बैकअप से बदलना है?",
      breakLimit: "दैनिक ब्रेक रिमाइंडर",
      breakOff: "बंद",
      aboutLink: "खेल के बारे में (माता-पिता और स्कूल)",
    },
  });

  const TROFEJE = Object.freeze([
    Object.freeze({
      id: "hviezda_vedomosti",
      cost: 10000,
      icon: "🌟",
      names: Object.freeze({
        sk: "Krištáľová hviezda vedomostí",
        en: "Crystal Star of Knowledge",
        de: "Kristallstern des Wissens",
        ru: "Хрустальная звезда знаний",
        "zh-Hans": "水晶知识之星",
        ja: "水晶の知恵の星",
        hi: "ज्ञान का क्रिस्टल सितारा",
      }),
    }),
    Object.freeze({
      id: "zlaty_kompas",
      cost: 25000,
      icon: "🧭",
      names: Object.freeze({
        sk: "Zlatý kompas objaviteľa",
        en: "Golden Explorer Compass",
        de: "Goldener Entdecker-Kompass",
        ru: "Золотой компас исследователя",
        "zh-Hans": "金色探索指南针",
        ja: "黄金の探検コンパス",
        hi: "स्वर्ण खोजकर्ता कम्पास",
      }),
    }),
    Object.freeze({
      id: "diamantovy_pohar",
      cost: 50000,
      icon: "🏆",
      names: Object.freeze({
        sk: "Diamantový pohár šampióna",
        en: "Diamond Champion Cup",
        de: "Diamant-Pokal des Champions",
        ru: "Бриллиантовый кубок чемпиона",
        "zh-Hans": "钻石冠军奖杯",
        ja: "ダイヤモンド優勝カップ",
        hi: "हीरा चैंपियन कप",
      }),
    }),
  ]);

  const MILESTONES = [3, 7, 14, 30, 60, 100];
  const BREAK_KEY = "mestecko-cas-dnes";
  const REQUIRED_BUILDINGS = 37;

  function textFor(code) {
    return TEXTY[code] || TEXTY.en;
  }

  function dayWord(code, n) {
    const words = textFor(code).days;
    if (code === "sk" || code === "ru") {
      const m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return words[0];
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return words[1];
      return words[2];
    }
    return n === 1 ? words[0] : words[1];
  }

  function todayStr(priebeh) {
    try {
      if (typeof MestoCas !== "undefined" && MestoCas.day) {
        return MestoCas.day(new Date(), priebeh?.rodic?.miesto || null);
      }
    } catch { /* fallback */ }
    return new Date().toISOString().slice(0, 10);
  }

  function shiftDay(iso, delta) {
    const ms = Date.parse(iso + "T00:00:00Z");
    if (!Number.isFinite(ms)) return iso;
    return new Date(ms + delta * 86400000).toISOString().slice(0, 10);
  }

  function activeDaysSet(priebeh) {
    const set = new Set();
    const map = priebeh?.dniUcenia;
    if (!map || typeof map !== "object") return set;
    for (const [day, subjects] of Object.entries(map)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !subjects || typeof subjects !== "object") continue;
      let total = 0;
      for (const row of Object.values(subjects)) {
        total += Number(row?.answered || 0);
      }
      if (total >= 1) set.add(day);
    }
    return set;
  }

  function streak(priebeh, today = todayStr(priebeh)) {
    const active = activeDaysSet(priebeh);
    let doneToday = active.has(today);
    let current = 0;
    let cursor = doneToday ? today : shiftDay(today, -1);
    while (active.has(cursor)) {
      current++;
      cursor = shiftDay(cursor, -1);
    }

    let longest = 0;
    const sorted = [...active].sort();
    let run = 0, prev = null;
    for (const d of sorted) {
      if (prev && shiftDay(prev, 1) === d) run++;
      else run = 1;
      if (run > longest) longest = run;
      prev = d;
    }

    const ds = priebeh?.dennaSeria && typeof priebeh.dennaSeria === "object" ? priebeh.dennaSeria : null;
    if (ds && typeof ds.poslednyDen === "string" && Number(ds.aktualna) > 0) {
      if (ds.poslednyDen === today) {
        doneToday = true;
        current = Math.max(current, Number(ds.aktualna));
      } else if (ds.poslednyDen === shiftDay(today, -1)) {
        current = Math.max(current, Number(ds.aktualna));
      }
    }

    const best = Math.max(Number(ds?.najlepsia || 0), current, longest);
    const nextGoal = MILESTONES.find(m => m > current) ?? null;
    return { current, best, doneToday, nextGoal };
  }

  function readableSlug(id) {
    if (!id) return "";
    const parts = String(id).split("/");
    const raw = parts[parts.length - 1] || String(id);
    return raw.replace(/^mat-\d+-[a-z]+-/i, "").replace(/[-_]+/g, " ").trim();
  }

  function weakSpots(state) {
    const p = state?.priebeh;
    if (!p) return [];
    const conf = typeof MestoPredmety !== "undefined" ? MestoPredmety.settings(state) : (state.nastavenia || {});
    const code = typeof kodRozhrania === "function" ? kodRozhrania(conf) : (conf.jazykRozhrania || conf.jazyk || "sk");
    const lang = conf.jazyk || (code === "sk" ? "sk" : "en");

    const sources = [];
    if (typeof stavMatematiky === "function") sources.push(["matematika", stavMatematiky(p)]);
    for (const [subj, rec] of Object.entries(p.ucivo || {})) {
      if (rec && typeof rec === "object") sources.push([subj, rec]);
    }

    const rows = [];
    for (const [subject, rec] of sources) {
      const seen = new Set();
      const ordered = [];
      for (const e of [...(rec.skoro || [])].reverse()) {
        const q = e?.otazka;
        if (q?.idOtazky && !seen.has(q.idOtazky)) {
          seen.add(q.idOtazky);
          ordered.push({ task: q, order: Number(e.po || 0) });
        }
      }
      for (const e of [...(rec.dalsiDen || [])].reverse()) {
        const q = e?.otazka;
        if (q?.idOtazky && !seen.has(q.idOtazky)) {
          seen.add(q.idOtazky);
          ordered.push({ task: q, order: 0 });
        }
      }
      const errEntries = Object.entries(rec.chybyOtazok || {})
        .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0));
      for (const [qid, ord] of errEntries) {
        if (!seen.has(qid)) {
          seen.add(qid);
          ordered.push({ task: { idOtazky: qid }, order: Number(ord || 0) });
        }
      }

      let taken = 0;
      for (const { task, order } of ordered) {
        if (taken >= 4) break;
        let prompt = "";
        let answer = "";
        const disp = (s) => (s && typeof MestoPrekladUloh !== "undefined" && MestoPrekladUloh.display)
          ? MestoPrekladUloh.display(task.idOtazky, s, code, conf.rocnik || 1)
          : s;
        try {
          if (subject === "matematika") {
            if (task.texty) {
              prompt = task.texty[code] || task.texty[lang] || task.texty.sk || task.texty.en || "";
            }
            if (!prompt && typeof MestoOdpovede !== "undefined" && MestoOdpovede.math && task.uroven) {
              const m = MestoOdpovede.math(task, lang, task.idOtazky, conf.rocnik || 1);
              if (m) {
                prompt = m.prompt || "";
                answer = (m.answers || []).map(a => disp(String(a))).join(" · ");
              }
            }
            if (!answer && task.spravnaOdpoved != null) answer = disp(String(task.spravnaOdpoved));
          } else if (typeof MestoUcivo !== "undefined" && MestoUcivo.view) {
            const v = MestoUcivo.view(task, code) || MestoUcivo.view(task, lang);
            if (v) {
              prompt = v.prompt || "";
              answer = (v.answers || []).map(a => disp(String(a))).join(" · ");
            }
          }
          if (prompt) prompt = disp(prompt);
        } catch { /* fallback below */ }
        if (!prompt) prompt = readableSlug(task.idOtazky);
        if (!prompt) continue;
        rows.push({ subject, prompt, answer, order });
        taken++;
      }
    }

    rows.sort((a, b) => b.order - a.order);
    return rows.slice(0, 16);
  }

  function ownedTrophies(priebeh) {
    return Array.isArray(priebeh?.trofeje) ? priebeh.trofeje : [];
  }

  function builtCountFor(priebeh) {
    try {
      if (typeof MestoStavba !== "undefined" && MestoStavba.view) {
        const v = MestoStavba.view(priebeh);
        if (Array.isArray(v?.postaveneObjekty)) return v.postaveneObjekty.length;
      }
    } catch { /* fallback */ }
    return Array.isArray(priebeh?.postaveneDomy) ? priebeh.postaveneDomy.length : 0;
  }

  function buyTrophy(state, id) {
    const p = state?.priebeh;
    if (!p) return null;
    const trophy = TROFEJE.find(t => t.id === id);
    if (!trophy) return null;
    if (builtCountFor(p) < REQUIRED_BUILDINGS) return null;
    const owned = ownedTrophies(p);
    if (owned.includes(id)) return null;
    if ((p.mince || 0) < trophy.cost) return null;
    return {
      ...p,
      mince: (p.mince || 0) - trophy.cost,
      trofeje: [...owned, id],
    };
  }

  let breakTimer = null;
  let breakShown = false;

  function breakStorageKey() {
    try {
      const id = typeof MestoProfily !== "undefined" && typeof MestoProfily.active === "function"
        ? MestoProfily.active()?.id
        : null;
      return id ? BREAK_KEY + ":" + id : BREAK_KEY;
    } catch {
      return BREAK_KEY;
    }
  }

  function readBreakRecord(day, key = breakStorageKey()) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.datum === day) {
          return {
            datum: day,
            sekundy: Number(parsed.sekundy || 0),
            dalsiaPripomienkaMin: parsed.dalsiaPripomienkaMin == null ? null : Number(parsed.dalsiaPripomienkaMin),
            hotovo: Boolean(parsed.hotovo),
          };
        }
      }
    } catch { /* ignore */ }
    return { datum: day, sekundy: 0, dalsiaPripomienkaMin: null, hotovo: false };
  }

  function writeBreakRecord(rec, key = breakStorageKey()) {
    try { localStorage.setItem(key, JSON.stringify(rec)); } catch { /* ignore */ }
  }

  function showBreakDialog(minutes, code, onOk, onSnooze) {
    if (breakShown || typeof document === "undefined") return;
    if (document.querySelector("dialog[open]")) return;
    const t = textFor(code);
    const dlg = document.createElement("dialog");
    dlg.className = "prestava-dialog";
    dlg.lang = code;
    const h = document.createElement("h3");
    h.textContent = "🌿 " + t.breakTitle;
    const body = document.createElement("p");
    body.textContent = t.breakBody.replace("{n}", String(minutes));
    const actions = document.createElement("div");
    actions.className = "prestava-akcie";
    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "hlavne";
    okBtn.textContent = t.breakOk;
    okBtn.onclick = () => { dlg.close(); onOk(); };
    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "svetle";
    moreBtn.textContent = t.breakMore;
    moreBtn.onclick = () => { dlg.close(); onSnooze(); };
    actions.append(okBtn, moreBtn);
    dlg.append(h, body, actions);
    dlg.addEventListener("close", () => { breakShown = false; dlg.remove(); });
    document.body.append(dlg);
    breakShown = true;
    try { dlg.showModal(); okBtn.focus({ preventScroll: true }); } catch { breakShown = false; dlg.remove(); }
  }

  function startBreakMonitor(readState) {
    if (breakTimer || typeof window === "undefined") return;
    breakTimer = setInterval(() => {
      if (document.hidden || document.body.dataset.pohlad !== "hra") return;
      const st = readState?.();
      const limit = Number(st?.priebeh?.rodic?.casovyLimitMin || 0);
      if (!limit || limit <= 0) return;
      const storageKey = breakStorageKey();
      const day = todayStr(st.priebeh);
      const rec = readBreakRecord(day, storageKey);
      if (rec.hotovo) return;
      rec.sekundy += 15;
      writeBreakRecord(rec, storageKey);
      const targetMin = rec.dalsiaPripomienkaMin || limit;
      if (rec.sekundy >= targetMin * 60 && !document.querySelector("dialog[open]")) {
        const code = typeof kodRozhrania === "function" ? kodRozhrania(st.nastavenia) : "sk";
        const shownMin = Math.max(targetMin, Math.round(rec.sekundy / 60));
        showBreakDialog(
          shownMin,
          code,
          () => { rec.hotovo = true; writeBreakRecord(rec, storageKey); },
          () => { rec.dalsiaPripomienkaMin = Math.ceil(rec.sekundy / 60) + 10; writeBreakRecord(rec, storageKey); }
        );
      }
    }, 15000);
  }

  return Object.freeze({
    CODES,
    TROFEJE,
    REQUIRED_BUILDINGS,
    textFor,
    dayWord,
    streak,
    weakSpots,
    ownedTrophies,
    builtCountFor,
    buyTrophy,
    breakKey: breakStorageKey,
    startBreakMonitor,
  });
})();
