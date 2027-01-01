"use strict";

/**
 * R12 · „Vyskúšaj rodiča / súrodenca“ (3-otázkový kvíz v obrátenej role — protégé effect).
 * - Voľba 1. A: skúša sa iba z vlastných zvládnutých kartičiek dieťaťa (kronika.pokorene + kronika.karty);
 *   pri < 3 kartičkách ukáže jemný stav have/3 bez dopĺňania neprebratých otázok z banky.
 * - Voľba 2. B: pri PRVOM dokončení 3-otázkového kvízu zapíše 1 symbolický míľnik `teacher:first`
 *   („Malý učiteľ“) do Kroniky cez Web Lock (0 mincí, 0 hviezd, 0 opráv, 0 zmien histórie).
 *   Každé ďalšie opakovanie urobí 0 zápisov do uloženia v7.
 * - +0,00 MiB bitmapovej RAM, 7 jazykov (SK, EN, DE, RU, zh-Hans, JA, HI).
 */
const MestoVyskusajRodica = (() => {
  const QUIZ_SIZE = 3;
  const MILESTONE_KEY = "teacher:first";
  const GUEST_ROLES = Object.freeze(["parent", "sibling", "friend"]);
  const GUEST_ICONS = Object.freeze({ parent: "🧑‍💼", sibling: "🧒", friend: "🤝" });
  const SUBJECT_ORDER = Object.freeze([
    "matematika", "slovencina", "anglictina", "prirodoveda", "fyzika", "chemia", "logika",
  ]);
  const MAX_MILESTONES = 80;

  const COPY = Object.freeze({
    sk: Object.freeze({
      title: "Vyskúšaj rodiča",
      cardTitle: "Zahraj sa na učiteľa",
      openBtn: "Spustiť skúšanie",
      needMoreBtn: "Zatiaľ {have}/3",
      needMoreHint: "Vyrieš ešte {need} otázky a môžeš vyskúšať rodiča alebo súrodenca zo svojho učiva!",
      needOneHint: "Vyrieš ešte 1 otázku a môžeš vyskúšať rodiča alebo súrodenca zo svojho učiva!",
      readyHint: "Máš {have} zvládnutých kartičiek. Vyber 3 a staň sa na chvíľu učiteľom!",
      intro: "Vyber 3 otázky a podaj zariadenie — odpoveď zostane skrytá!",
      guestLabel: "Koho chceš vyskúšať?",
      guests: Object.freeze({ parent: "Rodič", sibling: "Súrodenec", friend: "Kamarát" }),
      filterAll: "Všetky predmety",
      randomBtn: "Vyber mi 3",
      selectedLabel: "Vybrané: {sel}/3",
      conqueredTag: "Pokorená",
      startBtn: "Podať zariadenie hosťovi →",
      guestStep: "Otázka {i}/3 pre: {guest}",
      guestPrompt: "Prečítaj si otázku a odpovedz nahlas. Potom vráť zariadenie dieťaťu na kontrolu!",
      handBackBtn: "Hotovo — vrátiť dieťaťu na kontrolu",
      checkStep: "Kontrola učiteľa · {i}/3",
      checkHint: "Teraz si učiteľ! Skontroluj odpoveď a vysvetli hosťovi, prečo je správna.",
      revealBtn: "Ukázať riešenie a vysvetlenie",
      answerLabel: "Správna odpoveď",
      whyLabel: "Prečo",
      rateOk: "✓ Správne",
      rateAlmost: "↺ Skoro / vysvetlil som",
      summaryTitle: "Diplom malého učiteľa",
      summaryScore: "{guest} získal {score}/3 bodov!",
      praise3: "Skvelá práca obom! Bol z teba úžasný učiteľ a {guest} to zvládol na jednotku.",
      praise2: "Parádne skúšanie! Tvoje vysvetlenie veľmi pomohlo.",
      praiseLow: "Super tréning! Vysvetľovať iným je najlepší spôsob, ako sa sám ešte viac naučiť.",
      milestoneBanner: "🎓 Nový míľnik v Kronike: Malý učiteľ!",
      saveMilestoneFailed: "Úložisko je plné — míľnik sa nepodarilo uložiť do Kroniky.",
      statusOk: "Správne",
      statusAlmost: "Vysvetlené",
      againBtn: "Vyskúšať znova (iné 3)",
      backBtn: "Späť do mesta",
      close: "Zavrieť",
      subjects: Object.freeze({
        matematika: "Matematika", slovencina: "Slovenčina", anglictina: "Angličtina",
        prirodoveda: "Prírodoveda", fyzika: "Fyzika", chemia: "Chémia", logika: "Logika",
      }),
    }),
    en: Object.freeze({
      title: "Quiz a parent",
      cardTitle: "Play the teacher",
      openBtn: "Start quiz",
      needMoreBtn: "{have}/3 so far",
      needMoreHint: "Solve {need} more questions to unlock quizzing your parent or sibling from your own cards!",
      needOneHint: "Solve 1 more question to unlock quizzing your parent or sibling from your own cards!",
      readyHint: "You have {have} mastered cards. Pick 3 and be the teacher!",
      intro: "Pick 3 questions and hand it over — answers stay hidden!",
      guestLabel: "Who are you quizzing?",
      guests: Object.freeze({ parent: "Parent", sibling: "Sibling", friend: "Friend" }),
      filterAll: "All subjects",
      randomBtn: "Pick 3 for me",
      selectedLabel: "Selected: {sel}/3",
      conqueredTag: "Conquered",
      startBtn: "Hand device to guest →",
      guestStep: "Question {i}/3 for: {guest}",
      guestPrompt: "Read the question and answer out loud. Then hand the device back for checking!",
      handBackBtn: "Done — return to the child to check",
      checkStep: "Teacher check · {i}/3",
      checkHint: "Now you are the teacher! Check the answer and explain why it is right.",
      revealBtn: "Show answer and explanation",
      answerLabel: "Correct answer",
      whyLabel: "Why",
      rateOk: "✓ Correct",
      rateAlmost: "↺ Almost / I explained it",
      summaryTitle: "Little Teacher Diploma",
      summaryScore: "{guest} scored {score}/3!",
      praise3: "Amazing teamwork! You were a wonderful teacher and {guest} aced it.",
      praise2: "Awesome quiz! Your explanation really helped.",
      praiseLow: "Great practice! Teaching someone else helps you remember even better.",
      milestoneBanner: "🎓 New Chronicle milestone: Little Teacher!",
      saveMilestoneFailed: "Storage is full — the milestone could not be saved to your Chronicle.",
      statusOk: "Correct",
      statusAlmost: "Explained",
      againBtn: "Try again (3 new cards)",
      backBtn: "Back to town",
      close: "Close",
      subjects: Object.freeze({
        matematika: "Maths", slovencina: "English", anglictina: "English words",
        prirodoveda: "Science", fyzika: "Physics", chemia: "Chemistry", logika: "Logic",
      }),
    }),
    de: Object.freeze({
      title: "Eltern testen",
      cardTitle: "Spiel den Lehrer",
      openBtn: "Quiz starten",
      needMoreBtn: "Erst {have}/3",
      needMoreHint: "Löse noch {need} Fragen, um Eltern oder Geschwister mit deinem Wissen zu testen!",
      needOneHint: "Löse noch 1 Frage, um Eltern oder Geschwister mit deinem Wissen zu testen!",
      readyHint: "Du hast {have} Karten gemeistert. Wähle 3 und sei die Lehrkraft!",
      intro: "Wähle 3 Fragen und gib es weiter — die Lösung bleibt verborgen!",
      guestLabel: "Wen möchtest du prüfen?",
      guests: Object.freeze({ parent: "Elternteil", sibling: "Geschwister", friend: "Freund" }),
      filterAll: "Alle Fächer",
      randomBtn: "3 für mich wählen",
      selectedLabel: "Ausgewählt: {sel}/3",
      conqueredTag: "Gemeistert",
      startBtn: "Gerät an Gast geben →",
      guestStep: "Frage {i}/3 für: {guest}",
      guestPrompt: "Lies die Frage und antworte laut. Gib das Gerät danach zum Prüfen zurück!",
      handBackBtn: "Fertig — zum Prüfen zurückgeben",
      checkStep: "Lehrkraft-Kontrolle · {i}/3",
      checkHint: "Jetzt bist du die Lehrkraft! Prüfe die Antwort und erkläre, warum sie stimmt.",
      revealBtn: "Lösung und Erklärung zeigen",
      answerLabel: "Richtige Antwort",
      whyLabel: "Warum",
      rateOk: "✓ Richtig",
      rateAlmost: "↺ Fast / erklärt",
      summaryTitle: "Kleines Lehrer-Diplom",
      summaryScore: "{guest} hat {score}/3 Punkte erreicht!",
      praise3: "Toll gemacht! Du warst eine super Lehrkraft und {guest} hat alles geschafft.",
      praise2: "Starkes Quiz! Deine Erklärung hat sehr geholfen.",
      praiseLow: "Super Übung! Anderen etwas zu erklären stärkt dein eigenes Wissen.",
      milestoneBanner: "🎓 Neuer Meilenstein in der Chronik: Kleine Lehrkraft!",
      saveMilestoneFailed: "Speicher ist voll — der Meilenstein konnte nicht in der Chronik gespeichert werden.",
      statusOk: "Richtig",
      statusAlmost: "Erklärt",
      againBtn: "Nochmal (3 andere)",
      backBtn: "Zurück in die Stadt",
      close: "Schließen",
      subjects: Object.freeze({
        matematika: "Mathematik", slovencina: "Deutsch", anglictina: "Englisch",
        prirodoveda: "Sachkunde", fyzika: "Physik", chemia: "Chemie", logika: "Logik",
      }),
    }),
    ru: Object.freeze({
      title: "Проверь родителей",
      cardTitle: "Стань учителем",
      openBtn: "Начать опрос",
      needMoreBtn: "Пока {have}/3",
      needMoreHint: "Реши ещё {need} вопроса, чтобы проверить родителей по своим карточкам!",
      needOneHint: "Реши ещё 1 вопрос, чтобы проверить родителей по своим карточкам!",
      readyHint: "У тебя {have} освоенных карточек. Выбери 3 и стань учителем!",
      intro: "Выбери 3 вопроса и передай гостю — ответ останется скрытым!",
      guestLabel: "Кого проверяем?",
      guests: Object.freeze({ parent: "Родитель", sibling: "Брат/сестра", friend: "Друг" }),
      filterAll: "Все предметы",
      randomBtn: "Выбери мне 3",
      selectedLabel: "Выбрано: {sel}/3",
      conqueredTag: "Покорён",
      startBtn: "Передать устройство гостю →",
      guestStep: "Вопрос {i}/3 для: {guest}",
      guestPrompt: "Прочитай вопрос и ответь вслух. Затем верни устройство ребёнку на проверку!",
      handBackBtn: "Готово — вернуть на проверку",
      checkStep: "Проверка учителя · {i}/3",
      checkHint: "Теперь ты учитель! Проверь ответ и объясни, почему он правильный.",
      revealBtn: "Показать ответ и объяснение",
      answerLabel: "Правильный ответ",
      whyLabel: "Почему",
      rateOk: "✓ Верно",
      rateAlmost: "↺ Почти / объяснил",
      summaryTitle: "Диплом юного учителя",
      summaryScore: "{guest}: {score}/3 баллов!",
      praise3: "Замечательная команда! Ты был отличным учителем, а {guest} справился на ура.",
      praise2: "Отличный опрос! Твоё объяснение очень помогло.",
      praiseLow: "Классная тренировка! Объяснять другим — лучший способ запомнить самому.",
      milestoneBanner: "🎓 Новое событие в Хронике: Юный учитель!",
      saveMilestoneFailed: "Память заполнена — событие не удалось сохранить в Хронике.",
      statusOk: "Верно",
      statusAlmost: "Объяснено",
      againBtn: "Ещё раз (другие 3)",
      backBtn: "Назад в город",
      close: "Закрыть",
      subjects: Object.freeze({
        matematika: "Математика", slovencina: "Русский язык", anglictina: "Английский",
        prirodoveda: "Природоведение", fyzika: "Физика", chemia: "Химия", logika: "Логика",
      }),
    }),
    "zh-Hans": Object.freeze({
      title: "考考爸妈",
      cardTitle: "我当小老师",
      openBtn: "开始出题",
      needMoreBtn: "已有 {have}/3",
      needMoreHint: "再答对 {need} 道题，就能用你掌握的卡片来考考家人啦！",
      needOneHint: "再答对 1 道题，就能用你掌握的卡片来考考家人啦！",
      readyHint: "你已掌握 {have} 张卡片。选 3 张，当一次小老师吧！",
      intro: "选 3 道题递给家人，揭晓前答案会藏起来！",
      guestLabel: "你想考谁？",
      guests: Object.freeze({ parent: "家长", sibling: "兄弟姐妹", friend: "朋友" }),
      filterAll: "全部学科",
      randomBtn: "帮我选 3 题",
      selectedLabel: "已选：{sel}/3",
      conqueredTag: "已攻克",
      startBtn: "把设备交给家人 →",
      guestStep: "第 {i}/3 题 · 答题者：{guest}",
      guestPrompt: "请大声说出你的答案，再把设备交回给小老师检查！",
      handBackBtn: "答好了 — 交给孩子检查",
      checkStep: "小老师批改 · {i}/3",
      checkHint: "现在你是小老师！核对答案并给家人讲讲为什么对。",
      revealBtn: "显示答案和解析",
      answerLabel: "正确答案",
      whyLabel: "解析",
      rateOk: "✓ 答对了",
      rateAlmost: "↺ 差一点 / 已讲解",
      summaryTitle: "小老师奖状",
      summaryScore: "{guest} 获得了 {score}/3 分！",
      praise3: "配合太棒了！你讲得特别清楚，{guest} 全部答对。",
      praise2: "非常精彩！你的讲解真的很有帮助。",
      praiseLow: "很棒的练习！给别人讲解能让你记得更牢。",
      milestoneBanner: "🎓 编年史新里程碑：小老师！",
      saveMilestoneFailed: "存储空间已满，里程碑未能保存到编年史。",
      statusOk: "答对了",
      statusAlmost: "已讲解",
      againBtn: "再考一次（换 3 题）",
      backBtn: "返回小镇",
      close: "关闭",
      subjects: Object.freeze({
        matematika: "数学", slovencina: "中文", anglictina: "英语词汇",
        prirodoveda: "科学", fyzika: "物理", chemia: "化学", logika: "逻辑",
      }),
    }),
    ja: Object.freeze({
      title: "おうちクイズ",
      cardTitle: "先生になってみよう",
      openBtn: "クイズをはじめる",
      needMoreBtn: "いま {have}/3",
      needMoreHint: "あと {need} 問とくと、自分のカードでおうちの人にクイズを出せるよ！",
      needOneHint: "あと 1 問とくと、自分のカードでおうちの人にクイズを出せるよ！",
      readyHint: "{have} 枚のカードがあるよ。3 枚えらんで先生になってみよう！",
      intro: "3問えらんでわたそう。答えはひみつだよ！",
      guestLabel: "だれにクイズを出す？",
      guests: Object.freeze({ parent: "おうちの人", sibling: "きょうだい", friend: "ともだち" }),
      filterAll: "すべての教科",
      randomBtn: "3問おまかせ",
      selectedLabel: "選択中：{sel}/3",
      conqueredTag: "クリア済み",
      startBtn: "あいてにわたす →",
      guestStep: "問題 {i}/3 · {guest} のばん",
      guestPrompt: "声に出して答えてから、答え合わせのために子どもにもどしてね！",
      handBackBtn: "答えたよ — 子どもにもどす",
      checkStep: "先生チェック · {i}/3",
      checkHint: "きみが先生だよ！答えをたしかめて、理由をやさしく教えてあげよう。",
      revealBtn: "答えと理由を見る",
      answerLabel: "せいかい",
      whyLabel: "理由",
      rateOk: "✓ せいかい",
      rateAlmost: "↺ おしい / 説明したよ",
      summaryTitle: "ちいさな先生しょうじょう",
      summaryScore: "{guest} は {score}/3 てん！",
      praise3: "すばらしいコンビ！教え方がとっても上手で {guest} もぜんもんせいかい。",
      praise2: "いいクイズだったね！きみの説明がとっても役に立ったよ。",
      praiseLow: "ナイス練習！だれかに教えると自分ももっとよくおぼえられるよ。",
      milestoneBanner: "🎓 年代記のあたらしい記録：ちいさな先生！",
      saveMilestoneFailed: "ほぞん場所がいっぱいで、年代記に記録できませんでした。",
      statusOk: "せいかい",
      statusAlmost: "説明した",
      againBtn: "もう一回（べつの3問）",
      backBtn: "町にもどる",
      close: "閉じる",
      subjects: Object.freeze({
        matematika: "さんすう", slovencina: "ことば", anglictina: "えいご",
        prirodoveda: "りか", fyzika: "ぶつり", chemia: "かがく", logika: "ろんり",
      }),
    }),
    hi: Object.freeze({
      title: "बड़ों से पूछो",
      cardTitle: "शिक्षक बनकर पूछो",
      openBtn: "क्विज़ शुरू करें",
      needMoreBtn: "अभी {have}/3",
      needMoreHint: "{need} और प्रश्न हल करो ताकि तुम अपने कार्ड से परिवार से पूछ सको!",
      needOneHint: "1 और प्रश्न हल करो ताकि तुम अपने कार्ड से परिवार से पूछ सको!",
      readyHint: "तुम्हारे पास {have} सीखे हुए कार्ड हैं। 3 चुनो और शिक्षक बन जाओ!",
      intro: "3 प्रश्न चुनो और मेहमान को दो — उत्तर छिपे रहेंगे!",
      guestLabel: "किससे पूछना चाहते हो?",
      guests: Object.freeze({ parent: "माता-पिता", sibling: "भाई-बहन", friend: "दोस्त" }),
      filterAll: "सभी विषय",
      randomBtn: "मेरे लिए 3 चुनो",
      selectedLabel: "चुने गए: {sel}/3",
      conqueredTag: "जीता हुआ",
      startBtn: "मेहमान को दें →",
      guestStep: "प्रश्न {i}/3 · {guest} के लिए",
      guestPrompt: "प्रश्न पढ़ो और ज़ोर से उत्तर दो। फिर जाँच के लिए बच्चे को लौटा दो!",
      handBackBtn: "हो गया — बच्चे को जाँचने दें",
      checkStep: "शिक्षक की जाँच · {i}/3",
      checkHint: "अब तुम शिक्षक हो! उत्तर जाँचो और समझाओ कि यह सही क्यों है।",
      revealBtn: "उत्तर और व्याख्या दिखाओ",
      answerLabel: "सही उत्तर",
      whyLabel: "क्यों",
      rateOk: "✓ सही",
      rateAlmost: "↺ लगभग / मैंने समझाया",
      summaryTitle: "नन्हे शिक्षक का सम्मान",
      summaryScore: "{guest} को {score}/3 अंक मिले!",
      praise3: "कमाल की जोड़ी! तुमने बहुत अच्छा पढ़ाया और {guest} ने सब सही बताया।",
      praise2: "बढ़िया क्विज़! तुम्हारी व्याख्या बहुत काम आई।",
      praiseLow: "अच्छा अभ्यास! दूसरों को समझाने से अपनी याददाश्त और मज़बूत होती है।",
      milestoneBanner: "🎓 नगर कथा में नया पड़ाव: नन्हा शिक्षक!",
      saveMilestoneFailed: "स्टोरेज भरा है — यह पड़ाव नगर कथा में सहेजा नहीं जा सका।",
      statusOk: "सही",
      statusAlmost: "समझाया",
      againBtn: "फिर से (3 नए)",
      backBtn: "नगर लौटें",
      close: "बंद करें",
      subjects: Object.freeze({
        matematika: "गणित", slovencina: "हिन्दी", anglictina: "अंग्रेज़ी",
        prirodoveda: "विज्ञान", fyzika: "भौतिकी", chemia: "रसायन", logika: "तर्क",
      }),
    }),
  });

  let readState = null;
  let writeState = null;
  let activeDialog = null;

  function textFor(code) {
    return COPY[code] || COPY.en;
  }

  function currentDay() {
    if (typeof miestnyDatum === "function") return miestnyDatum();
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function isStandaloneCard(item) {
    if (typeof MestoKronika !== "undefined" && typeof MestoKronika.isStandaloneCard === "function") {
      return MestoKronika.isStandaloneCard(item);
    }
    return false;
  }

  function poolFromState(state) {
    const p = state?.priebeh && typeof state.priebeh === "object" ? state.priebeh : (state || {});
    const k = p.kronika && typeof p.kronika === "object" ? p.kronika : {};
    const out = [];
    const seen = new Set();
    const pushList = (list, conquered) => {
      if (!Array.isArray(list)) return;
      for (const item of list) {
        if (!item || typeof item !== "object") continue;
        const id = typeof item.id === "string" ? item.id.trim() : "";
        const q = typeof item.q === "string" ? item.q.trim() : "";
        const a = typeof item.a === "string" ? item.a.trim() : "";
        if (!id || !q || !a || seen.has(id)) continue;
        if (!isStandaloneCard(item)) continue;
        seen.add(id);
        const cardObj = {
          id,
          s: typeof item.s === "string" && item.s ? item.s : "logika",
          q,
          a,
          w: typeof item.w === "string" ? item.w.trim() : "",
          l: typeof item.l === "string" && item.l ? item.l : "sk",
          d: typeof item.d === "string" ? item.d : "",
          conquered: Boolean(conquered),
        };
        if (typeof MestoKronika !== "undefined" && MestoKronika.isChoiceDependent?.(item)) {
          const opts = MestoKronika.cleanOptions?.(item.o);
          if (opts && opts.length >= 2) cardObj.o = opts;
        }
        out.push(cardObj);
      }
    };
    pushList(k.pokorene, true);
    pushList(k.karty, false);
    return out;
  }

  function canStart(state) {
    return poolFromState(state).length >= QUIZ_SIZE;
  }

  function bannerText(state, code) {
    const t = textFor(code);
    const have = poolFromState(state).length;
    if (have >= QUIZ_SIZE) return t.readyHint.replace("{have}", String(have));
    const need = QUIZ_SIZE - have;
    return (need === 1 ? t.needOneHint : t.needMoreHint.replace("{need}", String(need)));
  }

  function shuffle(arr, rng) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function pickRandom(pool, count = QUIZ_SIZE, rng = Math.random) {
    if (!Array.isArray(pool) || pool.length === 0 || count <= 0) return [];
    const target = Math.min(count, pool.length);
    const bySubj = new Map();
    for (const item of pool) {
      if (!bySubj.has(item.s)) bySubj.set(item.s, []);
      bySubj.get(item.s).push(item);
    }
    const chosen = [];
    const usedIds = new Set();
    if (bySubj.size > 1) {
      const subjects = shuffle([...bySubj.keys()], rng);
      for (const s of subjects) {
        if (chosen.length >= target) break;
        const pick = shuffle(bySubj.get(s), rng)[0];
        if (pick && !usedIds.has(pick.id)) {
          usedIds.add(pick.id);
          chosen.push(pick);
        }
      }
    }
    if (chosen.length < target) {
      const rest = shuffle(pool.filter((c) => !usedIds.has(c.id)), rng);
      for (const pick of rest) {
        if (chosen.length >= target) break;
        chosen.push(pick);
      }
    }
    return chosen;
  }

  // Pure v7 state transition: writes ONLY teacher:first on the FIRST completion; returns null afterward.
  function applyFirstMilestone(priebeh, day = currentDay()) {
    if (!priebeh || typeof priebeh !== "object") return null;
    const oldList = Array.isArray(priebeh.kronika?.milniky) ? priebeh.kronika.milniky : [];
    if (priebeh.kronika?.ucitelPrvy === true || oldList.some((e) => e && e.k === MILESTONE_KEY)) return null;

    const next = {
      ...priebeh,
      kronika: {
        milniky: oldList.map((e) => ({ ...e })),
        pokorene: Array.isArray(priebeh.kronika?.pokorene) ? [...priebeh.kronika.pokorene] : [],
        karty: Array.isArray(priebeh.kronika?.karty) ? [...priebeh.kronika.karty] : [],
      },
    };
    if (typeof MestoKronika !== "undefined" && typeof MestoKronika.recordMilestone === "function") {
      const added = MestoKronika.recordMilestone(next, MILESTONE_KEY, day);
      return added ? next : null;
    }
    const stamp = typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : "";
    next.kronika.ucitelPrvy = true;
    next.kronika.milniky.push({ k: MILESTONE_KEY, d: stamp });
    while (next.kronika.milniky.length > MAX_MILESTONES) {
      const dropIdx = next.kronika.milniky.findIndex((e) => e && e.k !== MILESTONE_KEY);
      next.kronika.milniky.splice(dropIdx >= 0 ? dropIdx : 0, 1);
    }
    return next;
  }

  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function close() {
    if (activeDialog?.open) activeDialog.close();
  }

  function open() {
    if (!readState || activeDialog?.open) return false;
    const state = readState();
    if (!state || state.priebeh?.prvyDom != null) return false;
    const pool = poolFromState(state);
    if (pool.length < QUIZ_SIZE) return false;
    const conf = typeof MestoPredmety !== "undefined" ? MestoPredmety.settings(state) : { jazykRozhrania: state.nastavenia?.jazykRozhrania || state.nastavenia?.jazyk || "sk" };
    const code = typeof kodRozhrania === "function" ? kodRozhrania(conf) : (conf.jazykRozhrania || "sk");
    const t = textFor(code);

    const box = el("dialog", null, "predmet-trening skuska-rodica");
    box.lang = code;
    box.setAttribute("aria-label", t.title);

    const head = el("header", null, "obyvatel-hlava rodic-kviz-hlava");
    const badge = (typeof FactoryWorkshop !== "undefined" && typeof FactoryWorkshop.picture === "function")
      ? FactoryWorkshop.picture("ucitel")
      : el("span", "🎓", "obyvatel-znak rodic-kviz-znak");
    if (badge.classList.contains("fw-picture")) badge.classList.add("modul-hlava-ikona");
    else badge.classList.add("rodic-kviz-znak");
    badge.setAttribute("aria-hidden", "true");
    const titleEl = el("h2", t.title);
    const stepBadge = el("span", `0/${QUIZ_SIZE}`, "obyvatel-krok");
    stepBadge.dataset.rodicKvizKrok = "";
    const closeX = el("button", "×", "zavri");
    closeX.type = "button";
    closeX.setAttribute("aria-label", t.close);
    head.append(badge, titleEl, stepBadge, closeX);

    const body = el("section", null, "ucebna-uloha rodic-kviz-telo");
    const foot = el("footer", null, "rodic-kviz-patka-pevna");
    box.append(head, body, foot);

    let stage = "select"; // select | guest | check | summary
    let guestRole = "parent";
    let subjectFilter = "all";
    let selectedIds = [];
    let quizCards = [];
    let quizIdx = 0;
    let revealed = false;
    let results = [];
    let awardedNow = false;
    let milestoneSaveFailed = false;
    let savingMilestone = false;
    let milestoneErrorReason = "";
    let retryFirstMilestone = null;
    const ownerProfileId = typeof MestoZapis !== "undefined" ? MestoZapis.readTabProfileId() : null;

    const stopVoice = () => {
      if (typeof MestoHlas !== "undefined") MestoHlas.stop();
    };

    const guestName = () => t.guests[guestRole] || t.guests.parent;
    const cardById = (id) => pool.find((c) => c.id === id);

    function syncHeader() {
      box.dataset.stage = stage;
      if (stage === "select") stepBadge.textContent = `${selectedIds.length}/${QUIZ_SIZE}`;
      else if (stage === "guest" || stage === "check") stepBadge.textContent = `${quizIdx + 1}/${QUIZ_SIZE}`;
      else stepBadge.textContent = `${results.filter((r) => r.ok).length}/${QUIZ_SIZE}`;
    }

    function render() {
      stopVoice();
      syncHeader();

      if (stage === "select") {
        const presentSubjects = SUBJECT_ORDER.filter((s) => pool.some((c) => c.s === s));
        for (const c of pool) {
          if (c.s && !presentSubjects.includes(c.s)) presentSubjects.push(c.s);
        }
        if (subjectFilter !== "all" && !presentSubjects.includes(subjectFilter)) subjectFilter = "all";

        const introP = el("p", t.intro, "obyvatel-uvod");
        const introNode = typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
          ? MestoHlas.attachExplanation(introP, t.intro, code, code)
          : introP;
        const nodes = [introNode];

        const guestWrap = el("div", null, "rodic-kviz-sekcia");
        guestWrap.append(el("p", t.guestLabel, "rodic-kviz-stitek"));
        const roleRow = el("div", null, "kronika-filtre rodic-kviz-role rodic-kviz-pas");
        roleRow.setAttribute("role", "group");
        for (const r of GUEST_ROLES) {
          const btn = el("button", `${GUEST_ICONS[r]} ${t.guests[r]}`, "kronika-filter rodic-kviz-btn");
          btn.type = "button";
          btn.dataset.guestRole = r;
          btn.setAttribute("aria-pressed", String(guestRole === r));
          btn.addEventListener("click", () => {
            guestRole = r;
            render();
          });
          roleRow.append(btn);
        }
        guestWrap.append(roleRow);
        nodes.push(guestWrap);

        if (presentSubjects.length > 1) {
          const filterRow = el("div", null, "kronika-filtre rodic-kviz-pas");
          filterRow.setAttribute("role", "group");
          const addPill = (val, label) => {
            const b = el("button", label, "kronika-filter rodic-kviz-btn");
            b.type = "button";
            b.dataset.rodicPredmet = val;
            b.setAttribute("aria-pressed", String(subjectFilter === val));
            b.addEventListener("click", () => {
              subjectFilter = val;
              render();
            });
            filterRow.append(b);
          };
          addPill("all", t.filterAll);
          for (const s of presentSubjects) addPill(s, t.subjects[s] || s);
          nodes.push(filterRow);
        }

        const bar = el("div", null, "rodic-kviz-lista");
        const countEl = el("strong", t.selectedLabel.replace("{sel}", String(selectedIds.length)));
        countEl.dataset.rodicSelectedCount = String(selectedIds.length);
        const randBtn = el("button", `🎲 ${t.randomBtn}`, "stavba-akcia rodic-kviz-btn rodic-kviz-nahodne");
        randBtn.type = "button";
        randBtn.dataset.rodicNahodne = "1";
        randBtn.addEventListener("click", () => {
          const filtered = subjectFilter === "all" ? pool : pool.filter((c) => c.s === subjectFilter);
          const source = filtered.length >= QUIZ_SIZE ? filtered : pool;
          if (filtered.length < QUIZ_SIZE && subjectFilter !== "all") subjectFilter = "all";
          selectedIds = pickRandom(source, QUIZ_SIZE).map((c) => c.id);
          render();
        });
        bar.append(countEl, randBtn);
        nodes.push(bar);

        const list = el("div", null, "rodic-kviz-zoznam");
        const visible = subjectFilter === "all" ? pool : pool.filter((c) => c.s === subjectFilter);
        for (const card of visible) {
          const isSel = selectedIds.includes(card.id);
          const itemBtn = el("button", null, "rodic-kviz-karta" + (isSel ? " vybrata" : ""));
          itemBtn.type = "button";
          itemBtn.dataset.rodicKarta = card.id;
          itemBtn.setAttribute("aria-pressed", String(isSel));
          const meta = el("span", null, "rodic-kviz-karta-meta");
          meta.append(el("span", t.subjects[card.s] || card.s, "kronika-predmet-stitek"));
          if (card.conquered) meta.append(el("span", `💪 ${t.conqueredTag}`, "rodic-kviz-znacka"));
          meta.append(el("span", isSel ? "✓" : "○", "rodic-kviz-fajka"));
          itemBtn.append(meta, el("span", card.q, "rodic-kviz-karta-q"));
          itemBtn.addEventListener("click", () => {
            if (isSel) {
              selectedIds = selectedIds.filter((id) => id !== card.id);
            } else if (selectedIds.length < QUIZ_SIZE) {
              selectedIds = [...selectedIds, card.id];
            } else {
              selectedIds = [...selectedIds.slice(1), card.id];
            }
            render();
          });
          list.append(itemBtn);
        }
        nodes.push(list);

        const startBtn = el("button", t.startBtn, "stavba-akcia hlavne rodic-kviz-btn");
        startBtn.type = "button";
        startBtn.dataset.rodicSpustit = "1";
        startBtn.disabled = selectedIds.length !== QUIZ_SIZE;
        startBtn.addEventListener("click", () => {
          const picked = selectedIds.map(cardById).filter(Boolean);
          if (picked.length !== QUIZ_SIZE) return;
          quizCards = picked.map((c) => (Array.isArray(c.o) && c.o.length >= 2
            ? { ...c, displayOptions: shuffle(c.o, Math.random) }
            : c));
          quizIdx = 0;
          results = [];
          revealed = false;
          awardedNow = false;
          stage = "guest";
          render();
        });
        foot.hidden = false;
        foot.replaceChildren(startBtn);
        body.replaceChildren(...nodes);
        body.scrollTop = 0;
        return;
      }

      if (stage === "guest") {
        const card = quizCards[quizIdx];
        const tag = el(
          "div",
          `${GUEST_ICONS[guestRole]} ${t.guestStep.replace("{i}", String(quizIdx + 1)).replace("{guest}", guestName())}`,
          "rodic-kviz-krok-stitek"
        );
        const cardEl = el("article", null, "kronika-karta rodic-kviz-host");
        cardEl.append(el("span", t.subjects[card.s] || card.s, "kronika-predmet-stitek"));
        const qHeading = el("h3", card.q, "rodic-kviz-otazka");
        const guestOpts = Array.isArray(card.displayOptions) && card.displayOptions.length >= 2
          ? card.displayOptions
          : [];
        const qNode = typeof MestoHlas !== "undefined" && typeof MestoHlas.attach === "function"
          ? MestoHlas.attach(qHeading, card.q, card.l || code, code, card.s, guestOpts)
          : qHeading;
        cardEl.append(qNode);
        if (guestOpts.length >= 2) {
          const optUl = el("ul", null, "rodic-kviz-moznosti");
          optUl.dataset.rodicKvizMoznosti = "1";
          for (const optText of guestOpts) {
            optUl.append(el("li", optText, "rodic-kviz-moznost"));
          }
          cardEl.append(optUl);
        }
        const hint = el("p", t.guestPrompt, "rodic-kviz-pokyn");
        const backBtn = el("button", t.handBackBtn, "stavba-akcia hlavne rodic-kviz-btn");
        backBtn.type = "button";
        backBtn.dataset.rodicKvizVratit = "1";
        backBtn.addEventListener("click", () => {
          revealed = false;
          stage = "check";
          render();
        });
        // Strictly omit card.a and card.w from the guest DOM!
        foot.hidden = false;
        foot.replaceChildren(backBtn);
        body.replaceChildren(tag, cardEl, hint);
        body.scrollTop = 0;
        return;
      }

      if (stage === "check") {
        const card = quizCards[quizIdx];
        const tag = el("div", `🎓 ${t.checkStep.replace("{i}", String(quizIdx + 1))}`, "rodic-kviz-krok-stitek ucitel");
        const cardEl = el("article", null, "kronika-karta rodic-kviz-ucitel");
        cardEl.append(
          el("span", t.subjects[card.s] || card.s, "kronika-predmet-stitek"),
          el("h3", card.q, "rodic-kviz-otazka")
        );
        const checkP = el("p", t.checkHint, "rodic-kviz-pokyn");
        const checkNode = typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
          ? MestoHlas.attachExplanation(checkP, t.checkHint, code, code)
          : checkP;
        const nodes = [tag, cardEl, checkNode];
        if (!revealed) {
          const revBtn = el("button", `👁 ${t.revealBtn}`, "stavba-akcia hlavne rodic-kviz-btn");
          revBtn.type = "button";
          revBtn.dataset.rodicKvizOdhalit = "1";
          revBtn.addEventListener("click", () => {
            revealed = true;
            render();
          });
          nodes.push(revBtn);
        } else {
          const ansBox = el("p", null, "kronika-odpoved");
          ansBox.append(el("strong", `${t.answerLabel}: `), document.createTextNode(card.a));
          cardEl.append(ansBox);
          if (card.w) {
            const whyRaw = el("p", `${t.whyLabel}: ${card.w}`, "kronika-vysvetlenie");
            const whyNode = typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
              ? MestoHlas.attachExplanation(whyRaw, card.w, card.l || code, code)
              : whyRaw;
            cardEl.append(whyNode);
          }
          const rateRow = el("div", null, "obyvatel-volby rodic-kviz-hodnotenie");
          const finishStep = async (ok) => {
            if (savingMilestone) return;
            results.push({ card, ok });
            if (quizIdx + 1 < QUIZ_SIZE) {
              quizIdx++;
              revealed = false;
              stage = "guest";
              render();
              return;
            }
            const cur = readState();
            const already = cur?.priebeh?.kronika?.ucitelPrvy === true ||
              Boolean(cur?.priebeh?.kronika?.milniky?.some((e) => e && e.k === MILESTONE_KEY));
            milestoneSaveFailed = false;
            milestoneErrorReason = "";
            retryFirstMilestone = async () => {
              if (!writeState) return false;
              savingMilestone = true;
              let wrote = false;
              const mutator = (st) => {
                const next = applyFirstMilestone(st.priebeh, currentDay());
                if (!next) return null;
                wrote = true;
                return next;
              };
              let wr;
              if (typeof MestoZapis !== "undefined" && typeof MestoZapis.runStrictWrite === "function") {
                wr = await MestoZapis.runStrictWrite(writeState, mutator, ownerProfileId);
              } else {
                const okSave = await writeState(mutator, { ownerProfileId }).catch(() => false);
                wr = okSave && wrote ? { ok: true, reason: "" } : { ok: false, reason: wrote ? "storage_full" : "noop" };
              }
              savingMilestone = false;
              awardedNow = Boolean(wr.ok && wrote);
              milestoneErrorReason = wr.ok ? "" : wr.reason;
              milestoneSaveFailed = !wr.ok && wr.reason !== "noop";
              return awardedNow;
            };
            if (!already && writeState) {
              await retryFirstMilestone();
            }
            stage = "summary";
            render();
          };
          const okBtn = el("button", t.rateOk, "stavba-akcia hlavne rodic-kviz-btn");
          okBtn.type = "button";
          okBtn.dataset.rodicKvizHodnot = "ok";
          okBtn.addEventListener("click", () => finishStep(true));

          const almostBtn = el("button", t.rateAlmost, "stavba-akcia obyvatel-neskor rodic-kviz-btn");
          almostBtn.type = "button";
          almostBtn.dataset.rodicKvizHodnot = "almost";
          almostBtn.addEventListener("click", () => finishStep(false));

          rateRow.append(okBtn, almostBtn);
          nodes.push(rateRow);
        }
        foot.hidden = true;
        foot.replaceChildren();
        body.replaceChildren(...nodes);
        body.scrollTop = 0;
        return;
      }

      // Summary / Little Teacher Diploma
      const score = results.filter((r) => r.ok).length;
      const gName = guestName();
      const diploma = el("div", null, "rodic-kviz-diplom");
      diploma.append(
        el("div", "🎓", "rodic-kviz-diplom-ikona"),
        el("h3", t.summaryTitle),
        el("p", t.summaryScore.replace("{guest}", gName).replace("{score}", String(score)), "rodic-kviz-skore"),
        el("p", (score === 3 ? t.praise3 : score === 2 ? t.praise2 : t.praiseLow).replace("{guest}", gName))
      );
      const nodes = [diploma];
      if (awardedNow) {
        const mb = el("p", t.milestoneBanner, "rodic-kviz-milnik");
        mb.dataset.rodicKvizMilnik = "1";
        nodes.push(mb);
      } else if (milestoneSaveFailed) {
        const errReason = milestoneErrorReason || "storage_full";
        const errText = errReason === "profile_mismatch" && typeof MestoZapis !== "undefined" && MestoZapis.errorMessage
          ? MestoZapis.errorMessage("profile_mismatch", code)
          : t.saveMilestoneFailed;
        const errEl = el("p", errText, "hudba-chyba-ulozenia");
        errEl.dataset.rodicSaveFailed = "1";
        if (errReason === "profile_mismatch") errEl.dataset.rodicProfileSwitched = "1";
        nodes.push(errEl);
        if (errReason !== "profile_mismatch" && typeof retryFirstMilestone === "function") {
          const retryLabels = {
            sk: "Skúsiť uložiť znova", en: "Try saving again", de: "Erneut speichern",
            ru: "Сохранить ещё раз", "zh-Hans": "重试保存", ja: "もういちど保存する", hi: "फिर से सहेजें",
          };
          const rBtn = el("button", retryLabels[code] || retryLabels.en, "stavba-akcia hlavne rodic-kviz-btn");
          rBtn.type = "button";
          rBtn.dataset.rodicRetrySave = "1";
          rBtn.addEventListener("click", async () => {
            if (savingMilestone) return;
            rBtn.disabled = true;
            await retryFirstMilestone();
            if (box.open) render();
          });
          nodes.push(rBtn);
        }
      }

      const list = el("ol", null, "rodic-kviz-prehlad");
      for (const r of results) {
        const li = el("li", null, "rodic-kviz-prehlad-riadok" + (r.ok ? " ok" : ""));
        li.append(
          el("span", r.ok ? "✓" : "↺", "rodic-kviz-vysledok-ikona"),
          el("span", r.card.q, "rodic-kviz-prehlad-q"),
          el("small", r.ok ? t.statusOk : t.statusAlmost, "rodic-kviz-znacka")
        );
        list.append(li);
      }
      nodes.push(list);

      const actions = el("div", null, "obyvatel-volby rodic-kviz-patka");
      const againBtn = el("button", t.againBtn, "stavba-akcia hlavne rodic-kviz-btn");
      againBtn.type = "button";
      againBtn.dataset.rodicKvizZnova = "1";
      againBtn.addEventListener("click", () => {
        selectedIds = [];
        quizCards = [];
        quizIdx = 0;
        results = [];
        revealed = false;
        awardedNow = false;
        milestoneSaveFailed = false;
        milestoneErrorReason = "";
        retryFirstMilestone = null;
        stage = "select";
        render();
      });
      const doneBtn = el("button", t.backBtn, "stavba-akcia obyvatel-neskor rodic-kviz-btn");
      doneBtn.type = "button";
      doneBtn.dataset.rodicKvizZavriet = "1";
      doneBtn.addEventListener("click", () => box.close());
      actions.append(againBtn, doneBtn);
      foot.hidden = false;
      foot.replaceChildren(actions);
      body.replaceChildren(...nodes);
      body.scrollTop = 0;
    }

    closeX.addEventListener("click", () => box.close());
    box.addEventListener("close", () => {
      stopVoice();
      if (activeDialog === box) activeDialog = null;
      box.remove();
    });

    activeDialog = box;
    document.body.append(box);
    box.showModal();
    render();
    closeX.focus({ preventScroll: true });
    return true;
  }

  function bind(r, w) {
    readState = typeof r === "function" ? r : null;
    writeState = typeof w === "function" ? w : null;
  }

  return Object.freeze({
    QUIZ_SIZE,
    MILESTONE_KEY,
    GUEST_ROLES,
    poolFromState,
    canStart,
    pickRandom,
    applyFirstMilestone,
    textFor,
    bannerText,
    bind,
    open,
    close,
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoVyskusajRodica = MestoVyskusajRodica;
