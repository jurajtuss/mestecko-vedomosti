"use strict";

/**
 * R11b · Plážové slávnosti pod hlavnými kamennými schodami.
 * - Zobrazuje sa výlučne počas 3-dňového okna každého z 21 svetových sviatkov (D-1 / D / D+1).
 * - Karta sviatku (krajina pôvodu, popis, zaujímavosť, pozdrav + TTS v 7 jazykoch).
 * - Prehratie vlastnej melódie dieťaťa zo zvonice 04 / štúdia 06 (alebo sviatočnej zvonkohry podľa témy).
 * - Dobrovoľná bezpokutová 3-otázková slávnostná výzva (strop 800 mincí/deň, priebeh.slavnosti max. 12 záznamov v v7).
 * - Námestie s fontánou je 100 % nedotknuté.
 */
const MestoSlavnosti = (() => {
  const STEPS_PER_FESTIVAL = 3;
  const MAX_RECORDS = 12;
  const FULL_REWARD = 15;
  const PARTIAL_REWARD = 8;

  const THEME_CHIMES = Object.freeze({
    svetla: Object.freeze({ steps: [0, 2, 4, 3, 2, 4, 2, 0], instrument: "bell", bpm: 108, scale: "pentatonic" }),
    jar: Object.freeze({ steps: [0, 1, 2, 4, 3, 4, 2, 0], instrument: "flute", bpm: 124, scale: "pentatonic" }),
    tradicia: Object.freeze({ steps: [0, 2, 1, 3, 4, 2, 1, 0], instrument: "harp", bpm: 112, scale: "pentatonic" }),
    zima: Object.freeze({ steps: [4, 2, 3, 1, 2, 0, 2, 4], instrument: "bell", bpm: 100, scale: "pentatonic" }),
  });

  const COPY = Object.freeze({
    sk: Object.freeze({
      mapTitle: "Slávnosť na pláži",
      dialogTitle: "Plážová slávnosť",
      dayBefore: "Zajtra je sviatok",
      dayOf: "Dnes je hlavný deň sviatku!",
      dayAfter: "Doznieva včerajší sviatok",
      kindState: "Štátny sviatok",
      kindCultural: "Kultúrny sviatok",
      greetingLabel: "Pozdrav",
      factLabel: "Zaujímavosť",
      melodyTitle: "Slávnostná melódia",
      melodyOwn: "Hrá tvoja vlastná skladba z Hudobnej školy (02).",
      melodyPreset: "Hrá sviatočná zvonkohra k tejto oslave.",
      playBtn: "▶ Prehrať melódiu",
      stopBtn: "⏹ Zastaviť",
      challengeTitle: "Slávnostná výzva (3 otázky)",
      challengeIntro: "Odpovedz na 3 dobrovoľné otázky zo svojho ročníka a zaznamenaj si túto slávnosť do Kroniky.",
      challengeContinue: "Máš už {done}/{total} hotové! Tvoj postup je uložený.",
      challengeDone: "Výzva splnená! Táto slávnosť žiari v tvojej Kronike.",
      optional: "Dobrovoľná výzva · bez pokuty",
      rewardHint: "Odmena za správnu odpoveď: +{n} mincí",
      startBtn: "Spustiť výzvu",
      continueBtn: "Pokračovať",
      nextBtn: "Ďalšia otázka ({next}/{total})",
      lastBtn: "Posledná otázka ({next}/{total})",
      later: "Neskôr",
      laterSaved: "Neskôr (uloží sa)",
      openCalendar: "Otvoriť kalendár sviatkov",
      close: "Zavrieť",
      back: "Späť na pláž",
      stepDone: "Výborne! Krok {done}/{total} hotový (+{n} mincí).",
      stepPartial: "Skoro presne! Krok {done}/{total} hotový (+{n} mincí).",
      stepDoneCap: "Výborne! Krok {done}/{total} hotový. Dnešný denný limit mincí je už naplnený.",
      doneCoins: "Oslava splnená! Zapísaná do Kroniky (+{n} mincí).",
      doneCap: "Oslava splnená a zapísaná do Kroniky. Dnešný limit mincí je už plný.",
      reachedCap: "Dosiahol si dnešný limit mincí — ďalšie pribudnú zajtra.",
      wrongSafe: "Nevadí, žiadna pokuta a postup zostáva uložený! Nabudúce to vyjde.",
      empty: "Pre tvoj ročník teraz nie je dostupná otázka.",
      correctOne: "Správna odpoveď",
      correctTwo: "Správne odpovede",
      noFestival: "Dnes na pláži neprebieha žiadna slávnosť.",
      saveFailed: "Úložisko zariadenia je plné — postup sa nepodarilo uložiť.",
      retrySaveBtn: "Skúsiť uložiť znova",
      festivalEnded: "Táto slávnosť sa práve skončila. Dnešná odmena už nebola pripísaná.",
    }),
    en: Object.freeze({
      mapTitle: "Beach festival",
      dialogTitle: "Beach Festival",
      dayBefore: "Holiday eve",
      dayOf: "Main festival day!",
      dayAfter: "Day after the holiday",
      kindState: "Public holiday",
      kindCultural: "Cultural celebration",
      greetingLabel: "Greeting",
      factLabel: "Fun fact",
      melodyTitle: "Festival melody",
      melodyOwn: "Playing your own melody from the Music School (02).",
      melodyPreset: "Playing the festival chime for this celebration.",
      playBtn: "▶ Play melody",
      stopBtn: "⏹ Stop",
      challengeTitle: "Festival challenge (3 questions)",
      challengeIntro: "Answer 3 optional questions for your grade and add this celebration to your Chronicle.",
      challengeContinue: "You already finished {done}/{total}! Your progress is saved.",
      challengeDone: "Challenge complete! This festival shines in your Chronicle.",
      optional: "Optional challenge · no penalty",
      rewardHint: "Reward per right answer: +{n} coins",
      startBtn: "Start challenge",
      continueBtn: "Continue",
      nextBtn: "Next question ({next}/{total})",
      lastBtn: "Final question ({next}/{total})",
      later: "Later",
      laterSaved: "Later (saved)",
      openCalendar: "Open holiday calendar",
      close: "Close",
      back: "Back to beach",
      stepDone: "Great job! Step {done}/{total} complete (+{n} coins).",
      stepPartial: "Almost there! Step {done}/{total} complete (+{n} coins).",
      stepDoneCap: "Great job! Step {done}/{total} complete. Today's daily coin limit is full.",
      doneCoins: "Festival complete! Added to your Chronicle (+{n} coins).",
      doneCap: "Festival complete and added to your Chronicle. Today's coin limit is full.",
      reachedCap: "You reached today's coin limit — more coins arrive tomorrow.",
      wrongSafe: "No worries, zero penalty and your progress stays saved!",
      empty: "No question is available for your grade right now.",
      correctOne: "Correct answer",
      correctTwo: "Correct answers",
      noFestival: "There is no beach festival today.",
      saveFailed: "Device storage is full — your progress could not be saved.",
      retrySaveBtn: "Try saving again",
      festivalEnded: "This festival has just ended. No reward was added.",
    }),
    de: Object.freeze({
      mapTitle: "Strandfest",
      dialogTitle: "Strandfest",
      dayBefore: "Vortag des Festes",
      dayOf: "Heute ist der Haupttag des Festes!",
      dayAfter: "Das Fest klingt heute aus",
      kindState: "Staatlicher Feiertag",
      kindCultural: "Kulturelles Fest",
      greetingLabel: "Gruß",
      factLabel: "Wissenswert",
      melodyTitle: "Festmelodie",
      melodyOwn: "Deine eigene Melodie aus der Musikschule (02) erklingt.",
      melodyPreset: "Das Festglockenspiel für diese Feier erklingt.",
      playBtn: "▶ Melodie abspielen",
      stopBtn: "⏹ Stopp",
      challengeTitle: "Fest-Herausforderung (3 Fragen)",
      challengeIntro: "Beantworte 3 freiwillige Fragen deiner Klassenstufe und halte dieses Fest in der Chronik fest.",
      challengeContinue: "Du hast schon {done}/{total} geschafft! Dein Stand ist gespeichert.",
      challengeDone: "Geschafft! Dieses Fest strahlt jetzt in deiner Chronik.",
      optional: "Freiwillig · ohne Abzug",
      rewardHint: "Belohnung je richtiger Antwort: +{n} Münzen",
      startBtn: "Herausforderung starten",
      continueBtn: "Weiter",
      nextBtn: "Nächste Frage ({next}/{total})",
      lastBtn: "Letzte Frage ({next}/{total})",
      later: "Später",
      laterSaved: "Später (gespeichert)",
      openCalendar: "Festkalender öffnen",
      close: "Schließen",
      back: "Zurück zum Strand",
      stepDone: "Super! Schritt {done}/{total} fertig (+{n} Münzen).",
      stepPartial: "Fast richtig! Schritt {done}/{total} fertig (+{n} Münzen).",
      stepDoneCap: "Super! Schritt {done}/{total} fertig. Das heutige Münzlimit ist voll.",
      doneCoins: "Fest geschafft! In der Chronik eingetragen (+{n} Münzen).",
      doneCap: "Fest geschafft und in der Chronik eingetragen. Das Tageslimit ist voll.",
      reachedCap: "Heutiges Münzlimit erreicht — morgen gibt es neue Münzen.",
      wrongSafe: "Kein Problem, kein Abzug und dein Fortschritt bleibt gespeichert!",
      empty: "Für deine Klassenstufe ist gerade keine Frage verfügbar.",
      correctOne: "Richtige Antwort",
      correctTwo: "Richtige Antworten",
      noFestival: "Heute findet am Strand kein Fest statt.",
      saveFailed: "Der Speicher ist voll — dein Fortschritt konnte nicht gespeichert werden.",
      retrySaveBtn: "Erneut speichern",
      festivalEnded: "Dieses Fest ist gerade zu Ende gegangen. Es wurde keine Belohnung verbucht.",
    }),
    ru: Object.freeze({
      mapTitle: "Праздник на пляже",
      dialogTitle: "Праздник на пляже",
      dayBefore: "Канун праздника",
      dayOf: "Сегодня главный день праздника!",
      dayAfter: "Праздник продолжается после вчерашнего дня",
      kindState: "Государственный праздник",
      kindCultural: "Культурный праздник",
      greetingLabel: "Поздравление",
      factLabel: "Интересный факт",
      melodyTitle: "Праздничная мелодия",
      melodyOwn: "Звучит твоя собственная мелодия из музыкальной школы (02).",
      melodyPreset: "Звучит праздничный перезвон этого события.",
      playBtn: "▶ Включить мелодию",
      stopBtn: "⏹ Стоп",
      challengeTitle: "Праздничный квиз (3 вопроса)",
      challengeIntro: "Ответь на 3 добровольных вопроса своего класса и запиши этот праздник в Хронику.",
      challengeContinue: "Уже готово {done}/{total}! Прогресс сохранён.",
      challengeDone: "Квиз пройден! Этот праздник сияет в твоей Хронике.",
      optional: "Добровольно · без штрафов",
      rewardHint: "Награда за верный ответ: +{n} монет",
      startBtn: "Начать квиз",
      continueBtn: "Продолжить",
      nextBtn: "Следующий вопрос ({next}/{total})",
      lastBtn: "Последний вопрос ({next}/{total})",
      later: "Позже",
      laterSaved: "Позже (сохранится)",
      openCalendar: "Открыть календарь праздников",
      close: "Закрыть",
      back: "Назад на пляж",
      stepDone: "Отлично! Шаг {done}/{total} готов (+{n} монет).",
      stepPartial: "Почти точно! Шаг {done}/{total} готов (+{n} монет).",
      stepDoneCap: "Отлично! Шаг {done}/{total} готов. Дневной лимит монет уже заполнен.",
      doneCoins: "Праздник отмечен! Записан в Хронику (+{n} монет).",
      doneCap: "Праздник отмечен и записан в Хронику. Дневной лимит монет полон.",
      reachedCap: "Достигнут дневной лимит монет — новые будут завтра.",
      wrongSafe: "Ничего страшного, штрафа нет и прогресс сохранён!",
      empty: "Сейчас нет доступного вопроса для твоего класса.",
      correctOne: "Правильный ответ",
      correctTwo: "Правильные ответы",
      noFestival: "Сегодня на пляже нет праздника.",
      saveFailed: "Память устройства заполнена — прогресс не удалось сохранить.",
      retrySaveBtn: "Сохранить ещё раз",
      festivalEnded: "Этот праздник только что закончился. Награда не была начислена.",
    }),
    "zh-Hans": Object.freeze({
      mapTitle: "海滩节日庆典",
      dialogTitle: "海滩庆典",
      dayBefore: "节日前夕",
      dayOf: "今天是节日正日！",
      dayAfter: "节日余韵",
      kindState: "法定节日",
      kindCultural: "文化节日",
      greetingLabel: "祝福语",
      factLabel: "小知识",
      melodyTitle: "节日旋律",
      melodyOwn: "正在播放你在音乐学校（02）创作的专属旋律。",
      melodyPreset: "正在播放本节日的欢庆钟声旋律。",
      playBtn: "▶ 播放旋律",
      stopBtn: "⏹ 停止",
      challengeTitle: "节日小挑战（3 题）",
      challengeIntro: "自愿回答 3 道适合你年级的题目，把这场庆典记入小镇编年史。",
      challengeContinue: "已完成 {done}/{total}！进度已安全保存。",
      challengeDone: "挑战完成！这场庆典已点亮你的编年史。",
      optional: "自愿挑战 · 不扣分",
      rewardHint: "每答对一题奖励：+{n} 金币",
      startBtn: "开始挑战",
      continueBtn: "继续",
      nextBtn: "下一题（{next}/{total}）",
      lastBtn: "最后一题（{next}/{total}）",
      later: "稍后",
      laterSaved: "稍后（已保存）",
      openCalendar: "打开节日日历",
      close: "关闭",
      back: "返回海滩",
      stepDone: "真棒！完成 {done}/{total}（+{n} 金币）。",
      stepPartial: "差一点就全对了！完成 {done}/{total}（+{n} 金币）。",
      stepDoneCap: "真棒！完成 {done}/{total}。今日金币上限已满。",
      doneCoins: "庆典完成！已记入编年史（+{n} 金币）。",
      doneCap: "庆典完成并记入编年史。今日金币上限已满。",
      reachedCap: "今日金币已达上限，明天继续领取。",
      wrongSafe: "没关系，不扣分，进度依然保存！",
      empty: "当前年级暂时没有可用题目。",
      correctOne: "正确答案",
      correctTwo: "正确答案",
      noFestival: "今天海滩上没有节日庆典。",
      saveFailed: "设备存储已满，进度未能保存。",
      retrySaveBtn: "重试保存",
      festivalEnded: "这场庆典刚刚结束，本次未发放奖励。",
    }),
    ja: Object.freeze({
      mapTitle: "砂浜のおまつり",
      dialogTitle: "砂浜のまつり",
      dayBefore: "祝日の前日",
      dayOf: "きょうが祝日の当日です！",
      dayAfter: "お祝いの翌日",
      kindState: "国民の祝日",
      kindCultural: "文化のまつり",
      greetingLabel: "あいさつ",
      factLabel: "まめちしき",
      melodyTitle: "お祝いのメロディ",
      melodyOwn: "音楽学校（02）でつくった自分のメロディが流れます。",
      melodyPreset: "このおまつり用のベルのメロディが流れます。",
      playBtn: "▶ メロディを聞く",
      stopBtn: "⏹ 止める",
      challengeTitle: "おまつりチャレンジ（3問）",
      challengeIntro: "自分の学年の問題に3問だけちょうせんして、年代記に思い出をのこそう。",
      challengeContinue: "{done}/{total} 問クリア！つづきは保存されています。",
      challengeDone: "チャレンジ達成！年代記にこのまつりが光っています。",
      optional: "自由さんか · ペナルティなし",
      rewardHint: "せいかいのほうび：+{n} コイン",
      startBtn: "チャレンジをはじめる",
      continueBtn: "つづける",
      nextBtn: "つぎの問題（{next}/{total}）",
      lastBtn: "さいごの問題（{next}/{total}）",
      later: "あとで",
      laterSaved: "あとで（保存されます）",
      openCalendar: "祝日カレンダーを見る",
      close: "閉じる",
      back: "砂浜にもどる",
      stepDone: "すごい！{done}/{total} 問クリア（+{n} コイン）。",
      stepPartial: "おしい！{done}/{total} 問クリア（+{n} コイン）。",
      stepDoneCap: "すごい！{done}/{total} 問クリア。きょうのコイン上限はいっぱいです。",
      doneCoins: "お祝い完了！年代記に記録されました（+{n} コイン）。",
      doneCap: "お祝い完了！年代記に記録されました。きょうのコイン上限はいっぱいです。",
      reachedCap: "きょうのコイン上限に達しました。あしたまたふえます。",
      wrongSafe: "だいじょうぶ！ペナルティなしで進みぐあいは保存されています。",
      empty: "いまはこの学年の問題がありません。",
      correctOne: "せいかい",
      correctTwo: "せいかい",
      noFestival: "きょうは砂浜のおまつりはひらかれていません。",
      saveFailed: "ほぞん場所がいっぱいで、進みぐあいを保存できませんでした。",
      retrySaveBtn: "もういちど保存する",
      festivalEnded: "このおまつりはちょうど終了しました。ほうびは追加されていません。",
    }),
    hi: Object.freeze({
      mapTitle: "तट उत्सव",
      dialogTitle: "तट उत्सव",
      dayBefore: "त्योहार की पूर्व संध्या",
      dayOf: "आज त्योहार का मुख्य दिन है!",
      dayAfter: "त्योहार का अगला दिन",
      kindState: "राष्ट्रीय त्योहार",
      kindCultural: "सांस्कृतिक उत्सव",
      greetingLabel: "शुभकामना",
      factLabel: "रोचक तथ्य",
      melodyTitle: "उत्सव की धुन",
      melodyOwn: "संगीत विद्यालय (02) में बनाई गई तुम्हारी अपनी धुन बज रही है।",
      melodyPreset: "इस उत्सव की विशेष घंटी-धुन बज रही है।",
      playBtn: "▶ धुन सुनें",
      stopBtn: "⏹ रोकें",
      challengeTitle: "उत्सव चुनौती (3 प्रश्न)",
      challengeIntro: "अपनी कक्षा के 3 वैकल्पिक प्रश्नों का उत्तर दो और इस उत्सव को नगर कथा में जोड़ो।",
      challengeContinue: "{done}/{total} पूरा हो चुका है! तुम्हारी प्रगति सुरक्षित है।",
      challengeDone: "चुनौती पूरी! यह उत्सव तुम्हारी नगर कथा में चमक रहा है।",
      optional: "वैकल्पिक · बिना दंड",
      rewardHint: "हर सही उत्तर पर इनाम: +{n} सिक्के",
      startBtn: "चुनौती शुरू करें",
      continueBtn: "आगे बढ़ें",
      nextBtn: "अगला प्रश्न ({next}/{total})",
      lastBtn: "अंतिम प्रश्न ({next}/{total})",
      later: "बाद में",
      laterSaved: "बाद में (सुरक्षित)",
      openCalendar: "त्योहार कैलेंडर खोलें",
      close: "बंद करें",
      back: "तट पर लौटें",
      stepDone: "शाबाश! चरण {done}/{total} पूरा (+{n} सिक्के)।",
      stepPartial: "लगभग सही! चरण {done}/{total} पूरा (+{n} सिक्के)।",
      stepDoneCap: "शाबाश! चरण {done}/{total} पूरा। आज की सिक्का सीमा भर चुकी है।",
      doneCoins: "उत्सव पूरा! नगर कथा में दर्ज हुआ (+{n} सिक्के)।",
      doneCap: "उत्सव पूरा और नगर कथा में दर्ज हुआ। आज की सिक्का सीमा पूरी है।",
      reachedCap: "आज की सिक्का सीमा पूरी हो गई — कल नए सिक्के मिलेंगे।",
      wrongSafe: "कोई बात नहीं, कोई दंड नहीं और प्रगति सुरक्षित है!",
      empty: "अभी तुम्हारी कक्षा के लिए कोई प्रश्न उपलब्ध नहीं है।",
      correctOne: "सही उत्तर",
      correctTwo: "सही उत्तर",
      noFestival: "आज तट पर कोई उत्सव नहीं चल रहा है।",
      saveFailed: "डिवाइस स्टोरेज भरा है — प्रगति सहेजी नहीं जा सकी।",
      retrySaveBtn: "फिर से सहेजें",
      festivalEnded: "यह उत्सव अभी समाप्त हो गया। कोई इनाम नहीं जोड़ा गया।",
    }),
  });

  let readState = null;
  let writeState = null;
  let onStatusChange = null;
  let activeDialog = null;

  function textFor(code) {
    return COPY[code] || COPY.en;
  }

  function currentDay() {
    if (typeof MestoSviatky !== "undefined" && MestoSviatky.todayDate) return MestoSviatky.todayDate();
    if (typeof miestnyDatum === "function") return miestnyDatum();
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function currentFestival(day = currentDay()) {
    if (typeof MestoSviatky === "undefined" || !MestoSviatky.activeFestival) return null;
    return MestoSviatky.activeFestival(day, MestoSviatky.FESTIVAL_SPAN_DAYS ?? 1);
  }

  function festKey(fest) {
    if (!fest || !fest.id || !fest.date) return "";
    return `${fest.id}:${String(fest.date).slice(0, 4)}`;
  }

  function parseIsoUtc(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function withinFestivalSpan(festDate, day) {
    const a = parseIsoUtc(day);
    const b = parseIsoUtc(festDate);
    if (a == null || b == null) return false;
    const span = typeof MestoSviatky !== "undefined" && Number.isFinite(MestoSviatky.FESTIVAL_SPAN_DAYS)
      ? MestoSviatky.FESTIVAL_SPAN_DAYS
      : 1;
    return Math.abs(Math.round((a - b) / 86400000)) <= span;
  }

  function sameFestivalWindow(a, b) {
    return Boolean(
      a && b && a.id && b.id && a.id === b.id &&
      String(a.date || "").slice(0, 4) === String(b.date || "").slice(0, 4)
    );
  }

  function mapTitle(code) {
    const t = textFor(code);
    const fest = currentFestival();
    if (!fest || typeof MestoSviatky === "undefined") return t.mapTitle;
    const info = MestoSviatky.describe(fest.id, code);
    return info ? `${info.flag} ${info.name}` : t.mapTitle;
  }

  function stepOf(priebeh = readState?.()?.priebeh, fest = currentFestival()) {
    const key = festKey(fest);
    if (!key || !priebeh || typeof priebeh.slavnosti !== "object" || !priebeh.slavnosti) return 0;
    const rec = priebeh.slavnosti[key];
    const p = Number(rec?.p);
    return Number.isInteger(p) && p > 0 ? Math.min(STEPS_PER_FESTIVAL, p) : 0;
  }

  function isDone(priebeh = readState?.()?.priebeh, fest = currentFestival()) {
    return stepOf(priebeh, fest) >= STEPS_PER_FESTIVAL;
  }

  function trimRecords(map) {
    const entries = Object.entries(map).filter(([k, v]) => k && v && typeof v === "object" && Number.isInteger(v.p) && v.p > 0);
    if (entries.length <= MAX_RECORDS) return Object.fromEntries(entries);
    entries.sort((a, b) => String(a[1].d || "").localeCompare(String(b[1].d || "")) || a[0].localeCompare(b[0]));
    return Object.fromEntries(entries.slice(entries.length - MAX_RECORDS));
  }

  // Pure v7 state transition invoked inside Web Locks (ulozitMinihru).
  function applyCompletion(priebeh, fest, credit, day = currentDay()) {
    const key = festKey(fest);
    if (!priebeh || !key || !(credit > 0)) return null;
    if (!withinFestivalSpan(fest.date, day)) return null;
    if (stepOf(priebeh, fest) >= STEPS_PER_FESTIVAL) return null;

    const rules = typeof pravidlaOdmenMatematiky === "function"
      ? pravidlaOdmenMatematiky()
      : { stropMinci: 800 };
    const cap = Number.isFinite(rules?.stropMinci) ? rules.stropMinci : 800;
    const daily = priebeh.denneOdmeny && priebeh.denneOdmeny.datum >= day
      ? { ...priebeh.denneOdmeny }
      : { datum: day, mince: 0, kroky: 0 };
    const raw = credit === 1 ? FULL_REWARD : credit === 0.5 ? PARTIAL_REWARD : 0;
    const paid = Math.min(raw, Math.max(0, cap - (daily.mince || 0)));
    const hitCap = (daily.mince || 0) < cap && (daily.mince || 0) + paid >= cap;

    const prevStep = stepOf(priebeh, fest);
    const nextStep = Math.min(STEPS_PER_FESTIVAL, prevStep + 1);
    const completed = nextStep >= STEPS_PER_FESTIVAL;

    const prevMap = priebeh.slavnosti && typeof priebeh.slavnosti === "object" && !Array.isArray(priebeh.slavnosti)
      ? { ...priebeh.slavnosti }
      : {};
    prevMap[key] = { p: nextStep, d: day };
    const next = {
      ...priebeh,
      mince: (priebeh.mince || 0) + paid,
      denneOdmeny: { ...daily, mince: (daily.mince || 0) + paid },
      slavnosti: trimRecords(prevMap),
    };
    if (completed && typeof MestoKronika !== "undefined" && MestoKronika.recordMilestone) {
      MestoKronika.recordMilestone(next, `fest:${fest.id}:${String(fest.date).slice(0, 4)}`, day);
    }
    return { priebeh: next, paid, hitCap, step: nextStep, total: STEPS_PER_FESTIVAL, completed };
  }

  function firstPlayableBar(steps) {
    if (!Array.isArray(steps) || !steps.length) return null;
    for (let start = 0; start < steps.length; start += 8) {
      const bar = steps.slice(start, start + 8);
      while (bar.length < 8) bar.push(-1);
      if (bar.some((n) => n >= 0)) return bar;
    }
    return null;
  }

  function hasRawSavedSongs(priebeh) {
    const raw = priebeh && typeof priebeh.hudba === "object" && priebeh.hudba !== null ? priebeh.hudba : null;
    if (!raw) return false;
    if (Array.isArray(raw.songs) && raw.songs.some((s) => s && Array.isArray(s.steps) && s.steps.filter((n) => n >= 0).length >= 2)) {
      return true;
    }
    if (Array.isArray(raw.steps) && raw.steps.filter((n) => n >= 0).length >= 2) {
      return true;
    }
    return false;
  }

  function pickMelody(priebeh, beachSet) {
    if (typeof MusicRules !== "undefined" && hasRawSavedSongs(priebeh)) {
      const ms = MusicRules.readState(priebeh);
      const countNotes = (s) => (s && Array.isArray(s.steps) ? s.steps.filter((n) => n >= 0).length : 0);
      const rawSongs = Array.isArray(priebeh.hudba?.songs) ? priebeh.hudba.songs : [];
      const rawIds = new Set(rawSongs.filter((s) => s && s.id && countNotes(s) >= 2).map((s) => s.id));
      const candidates = rawIds.size > 0 ? ms.songs.filter((s) => rawIds.has(s.id)) : ms.songs;
      const preferredIds = [ms.daySongId, ms.nightSongId, ms.activeId].filter(Boolean);
      for (const sid of preferredIds) {
        const song = candidates.find((s) => s.id === sid);
        const bar = song && countNotes(song) >= 2 ? firstPlayableBar(song.steps) : null;
        if (bar) {
          return {
            own: true,
            steps: bar,
            instrument: song.instrument || "bell",
            bpm: song.bpm || 112,
            scale: song.scale || "pentatonic",
          };
        }
      }
      for (const anySong of candidates) {
        const bar = anySong && countNotes(anySong) >= 2 ? firstPlayableBar(anySong.steps) : null;
        if (bar) {
          return {
            own: true,
            steps: bar,
            instrument: anySong.instrument || "bell",
            bpm: anySong.bpm || 112,
            scale: anySong.scale || "pentatonic",
          };
        }
      }
    }
    const preset = THEME_CHIMES[beachSet] || THEME_CHIMES.tradicia;
    return {
      own: false,
      steps: [...preset.steps],
      instrument: preset.instrument,
      bpm: preset.bpm,
      scale: preset.scale,
    };
  }

  function drawQuestion(state, stepOffset = 0) {
    if (typeof MestoMix === "undefined" || typeof MestoPredmety === "undefined") return null;
    const conf = MestoPredmety.settings(state);
    const offered = MestoMix.subjects(conf);
    if (!offered.length) return null;
    const daySeed = [...currentDay()].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const start = (daySeed + Math.max(0, Math.floor(Number(stepOffset) || 0))) % offered.length;
    const ordered = offered.slice(start).concat(offered.slice(0, start));
    for (const subj of ordered) {
      const item = MestoMix.training(state, subj);
      if (item && item.q?.prompt && item.q?.why?.trim()) return item;
    }
    return null;
  }

  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function notifyChange() {
    if (typeof onStatusChange === "function") onStatusChange();
    window.aktivnyOstrov?.paint?.();
  }

  function close() {
    if (activeDialog?.open) activeDialog.close();
  }

  function open() {
    if (!readState || activeDialog?.open) return false;
    const state = readState();
    if (!state || typeof MestoPredmety === "undefined" || typeof MestoSviatky === "undefined") return false;
    const conf = MestoPredmety.settings(state);
    const code = kodRozhrania(conf);
    const t = textFor(code);
    const day = currentDay();
    const fest = currentFestival(day);
    if (!fest) return false;
    const info = MestoSviatky.describe(fest.id, code);
    if (!info) return false;

    const box = document.createElement("dialog");
    box.className = "predmet-trening plaz-slavnost";
    box.dataset.slavnostId = fest.id;
    box.dataset.beachSet = fest.beachSet || "tradicia";
    box.lang = code;
    box.setAttribute("aria-label", `${info.name} · ${t.dialogTitle}`);

    const head = el("header", null, "obyvatel-hlava slavnost-hlavicka");
    const badge = el("span", info.icon || "🎉", "slavnost-ikona");
    badge.setAttribute("aria-hidden", "true");
    const headingWrap = el("div", null, "slavnost-titulok");
    headingWrap.append(
      el("h2", `${info.flag} ${info.name}`),
      el("small", `${info.countryName} · ${MestoSviatky.formatDate(fest.date, code)}`)
    );
    const stepBadge = el("span", "", "obyvatel-krok");
    stepBadge.dataset.slavnostKrok = "";
    const closeX = el("button", "×", "zavri");
    closeX.type = "button";
    closeX.setAttribute("aria-label", t.close);
    head.append(badge, headingWrap, stepBadge, closeX);

    const body = el("section", null, "ucebna-uloha slavnost-telo");
    box.append(head, body);

    let activePlayer = null;
    let playing = false;
    let activeTask = null;
    const ownerProfileId = typeof MestoZapis !== "undefined" ? MestoZapis.readTabProfileId() : null;

    function stopMelody() {
      if (activePlayer) {
        activePlayer.stop();
        activePlayer = null;
      }
      playing = false;
      for (const n of box.querySelectorAll(".kronika-melodia-nota.hraje")) n.classList.remove("hraje");
      for (const btn of box.querySelectorAll("[data-slavnost-play-melody]")) btn.textContent = t.playBtn;
    }

    function stopAll() {
      stopMelody();
      if (typeof MestoHlas !== "undefined") MestoHlas.stop();
    }

    function syncStep(done) {
      stepBadge.textContent = `${done}/${STEPS_PER_FESTIVAL}`;
      box.dataset.step = String(done);
    }

    function progressStrip(done) {
      const wrap = el("div", null, "obyvatel-postup-pruh");
      wrap.setAttribute("aria-hidden", "true");
      for (let i = 0; i < STEPS_PER_FESTIVAL; i++) {
        wrap.append(el("span", null, "obyvatel-bod" + (i < done ? " hotovo" : "")));
      }
      return wrap;
    }

    function stillMatches(cur) {
      if (!cur || !box.open) return false;
      if (ownerProfileId && typeof MestoZapis !== "undefined") {
        const curId = MestoZapis.readActiveProfileId();
        if (curId && curId !== ownerProfileId) {
          box.close();
          return false;
        }
      }
      const now = MestoPredmety.settings(cur);
      if (kodRozhrania(now) !== code || now.rocnik !== conf.rocnik || cur.priebeh?.prvyDom != null) {
        box.close();
        return false;
      }
      if (activeTask && typeof MestoMix !== "undefined" && !MestoMix.allowed(cur, activeTask)) {
        box.close();
        return false;
      }
      return true;
    }

    closeX.addEventListener("click", () => box.close());
    box.addEventListener("close", () => {
      stopAll();
      if (activeDialog === box) activeDialog = null;
      box.remove();
      notifyChange();
    });

    function renderOverview() {
      stopAll();
      activeTask = null;
      const cur = readState();
      if (!cur) return;
      const done = stepOf(cur.priebeh, fest);
      syncStep(done);

      const dayTagText = fest.dayOffset < 0 ? t.dayBefore : fest.dayOffset > 0 ? t.dayAfter : t.dayOf;
      const kindText = fest.kind === "state" ? t.kindState : t.kindCultural;
      const pills = el("div", null, "slavnost-stitky");
      pills.append(
        el("span", dayTagText, "slavnost-stitok hlavny"),
        el("span", kindText, "slavnost-stitok")
      );

      const card = el("article", null, "slavnost-karta");
      card.append(el("p", info.summary, "slavnost-popis"));
      const factEl = el("p", `${t.factLabel}: ${info.fact}`, "kronika-vysvetlenie");
      const factNode = typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
        ? MestoHlas.attachExplanation(factEl, `${info.name}. ${info.summary} ${info.fact}`, code, code)
        : factEl;
      card.append(factNode);
      const greet = el("p", null, "slavnost-pozdrav");
      greet.append(el("strong", `${t.greetingLabel}: `), document.createTextNode(info.greeting));
      card.append(greet);

      const mel = pickMelody(cur.priebeh, fest.beachSet);
      const melBox = el("div", null, "slavnost-hudba");
      melBox.dataset.melodySource = mel.own ? "own" : "preset";
      melBox.append(
        el("h3", t.melodyTitle),
        el("p", mel.own ? t.melodyOwn : t.melodyPreset, "slavnost-poznamka")
      );
      const strip = el("div", null, "kronika-melodia-pas");
      strip.dataset.slavnostMelodyStrip = "1";
      mel.steps.forEach((nIdx, bi) => {
        const lbl = nIdx >= 0 && typeof MusicRules !== "undefined"
          ? MusicRules.noteLabel(nIdx, mel.scale, code)
          : "—";
        const chip = el("span", lbl, "kronika-melodia-nota" + (nIdx >= 0 ? ` hudba-nota-${nIdx}` : " pauza"));
        chip.dataset.slavnostBeat = String(bi);
        strip.append(chip);
      });
      melBox.append(strip);

      const playBtn = el("button", t.playBtn, "stavba-akcia slavnost-btn");
      playBtn.type = "button";
      playBtn.dataset.slavnostPlayMelody = "1";
      playBtn.addEventListener("click", () => {
        if (playing) {
          stopMelody();
          return;
        }
        stopAll();
        if (typeof MestoHudobnaSkola === "undefined" || !MestoHudobnaSkola.playMelodyPreview) return;
        playing = true;
        playBtn.textContent = t.stopBtn;
        activePlayer = MestoHudobnaSkola.playMelodyPreview(mel.steps, {
          bpm: mel.bpm,
          instrument: mel.instrument,
          scale: mel.scale,
          onStep: (col) => {
            for (const n of strip.querySelectorAll(".kronika-melodia-nota.hraje")) n.classList.remove("hraje");
            const target = strip.querySelector(`[data-slavnost-beat="${col}"]`);
            if (target) target.classList.add("hraje");
          },
          onDone: () => {
            activePlayer = null;
            playing = false;
            playBtn.textContent = t.playBtn;
            for (const n of strip.querySelectorAll(".kronika-melodia-nota.hraje")) n.classList.remove("hraje");
          },
        });
      });
      melBox.append(playBtn);

      const challengeBox = el("div", null, "slavnost-vyzva");
      challengeBox.append(el("h3", t.challengeTitle), progressStrip(done));
      if (done >= STEPS_PER_FESTIVAL) {
        challengeBox.append(el("p", t.challengeDone, "slavnost-splnene"));
      } else {
        challengeBox.append(
          el("p", done > 0 ? t.challengeContinue.replace("{done}", String(done)).replace("{total}", String(STEPS_PER_FESTIVAL)) : t.challengeIntro),
          el("p", `${t.rewardHint.replace("{n}", String(FULL_REWARD))} · ${t.optional}`, "obyvatel-poznamka")
        );
        const startBtn = el("button", done > 0 ? t.continueBtn : t.startBtn, "stavba-akcia hlavne slavnost-btn");
        startBtn.type = "button";
        startBtn.dataset.slavnostStart = "1";
        startBtn.addEventListener("click", startQuestion);
        challengeBox.append(startBtn);
      }

      const footActions = el("div", null, "obyvatel-volby slavnost-patka");
      const calBtn = el("button", t.openCalendar, "stavba-akcia slavnost-btn");
      calBtn.type = "button";
      calBtn.dataset.slavnostOpenCalendar = "1";
      calBtn.addEventListener("click", () => {
        box.close();
        if (typeof MestoKronika !== "undefined" && MestoKronika.open) {
          MestoKronika.open("holidays", { country: fest.country });
        }
      });
      const backBtn = el("button", t.back, "stavba-akcia obyvatel-neskor slavnost-btn");
      backBtn.type = "button";
      backBtn.addEventListener("click", () => box.close());
      footActions.append(calBtn, backBtn);

      const pairWrap = el("div", null, "slavnost-dvojica");
      pairWrap.append(melBox, challengeBox);
      body.replaceChildren(pills, card, pairWrap, footActions);
      box.scrollTop = 0;
    }

    async function startQuestion() {
      stopAll();
      const cur = readState();
      if (!stillMatches(cur)) return;
      if (isDone(cur.priebeh, fest)) {
        renderOverview();
        return;
      }
      const curStep = stepOf(cur.priebeh, fest);
      syncStep(curStep);

      let latest = cur;
      if (typeof MestoBanky !== "undefined" && MestoBanky.ensureFor) {
        await MestoBanky.ensureFor(cur).catch(() => {});
        latest = readState();
        if (!stillMatches(latest)) return;
      }
      const item = drawQuestion(latest, curStep);
      if (!item) {
        const backBtn = el("button", t.back, "stavba-akcia hlavne slavnost-btn");
        backBtn.type = "button";
        backBtn.addEventListener("click", renderOverview);
        body.replaceChildren(el("p", t.empty), backBtn);
        return;
      }

      const { q, id: token, subject } = item;
      activeTask = { subject, zadanie: q.task, kind: "regular" };
      const key = q.task.idOtazky;
      const display = (txt) => MestoPrekladUloh.display(key, txt, code, conf.rocnik);

      const promptText = display(q.prompt);
      const prompt = el("h3", promptText);
      const optTexts = Array.isArray(q.options) ? q.options.map(display) : [];
      const promptNode = typeof MestoHlas !== "undefined"
        ? MestoHlas.attach(prompt, promptText, q.sourceLang || code, code, subject, optTexts)
        : prompt;
      const answers = el("div");
      const laterBtn = el("button", curStep > 0 ? t.laterSaved : t.later, "stavba-akcia obyvatel-neskor slavnost-btn");
      laterBtn.type = "button";
      laterBtn.dataset.slavnostLater = "1";
      laterBtn.addEventListener("click", renderOverview);

      const diag = typeof MestoDiagramy !== "undefined"
        ? MestoDiagramy.create(key, promptText, subject)
        : null;
      body.replaceChildren(
        progressStrip(curStep),
        ...(diag ? [promptNode, diag, answers, laterBtn] : [promptNode, answers, laterBtn])
      );
      box.scrollTop = 0;
      answers.inert = true;

      let graded = false;
      MestoOdpovede.render(answers, q, conf.jazyk, "festival/" + token, async (value) => {
        if (graded || !answers.isConnected || answers.inert) return;
        const nowState = readState();
        if (!stillMatches(nowState)) return;
        const credit = MestoOdpovede.grade(q, value);
        if (credit == null) return;
        stopAll();
        graded = true;
        activeTask = null;

        let paid = 0;
        let saved = false;
        let saveFailed = false;
        let profileSwitched = false;
        let expiredNow = false;
        let hitCap = false;
        let newStep = stepOf(nowState.priebeh, fest);
        let doneNow = false;

        async function persistAttempt() {
          const nowDay = currentDay();
          if (!withinFestivalSpan(fest.date, nowDay)) {
            expiredNow = true;
            saved = false;
            saveFailed = false;
            profileSwitched = false;
            newStep = stepOf(readState()?.priebeh, fest);
            return false;
          }
          let applied = false;
          let candPaid = 0;
          let candHitCap = false;
          let candStep = stepOf(readState()?.priebeh, fest);
          let candDone = false;
          const mutator = (st) => {
            const innerDay = currentDay();
            if (!withinFestivalSpan(fest.date, innerDay)) {
              expiredNow = true;
              return null;
            }
            const res = applyCompletion(st.priebeh, fest, credit, innerDay);
            if (!res) return null;
            candPaid = res.paid;
            candHitCap = Boolean(res.hitCap);
            candStep = res.step;
            candDone = res.completed;
            applied = true;
            return res.priebeh;
          };
          let wr;
          if (typeof MestoZapis !== "undefined" && typeof MestoZapis.runStrictWrite === "function") {
            wr = await MestoZapis.runStrictWrite(writeState, mutator, ownerProfileId);
          } else {
            const ok = await writeState(mutator, { ownerProfileId }).catch(() => false);
            wr = ok && applied ? { ok: true, reason: "" } : { ok: false, reason: applied ? "storage_full" : "noop" };
          }
          if (expiredNow) {
            saved = false;
            saveFailed = false;
            profileSwitched = false;
            newStep = stepOf(readState()?.priebeh, fest);
            return false;
          }
          if (wr.ok && applied) {
            saved = true;
            saveFailed = false;
            profileSwitched = false;
            paid = candPaid;
            hitCap = candHitCap;
            newStep = candStep;
            doneNow = candDone;
            return true;
          }
          saved = false;
          paid = 0;
          hitCap = false;
          doneNow = false;
          newStep = stepOf(readState()?.priebeh, fest);
          profileSwitched = wr.reason === "profile_mismatch";
          saveFailed = !profileSwitched && wr.reason !== "noop";
          return false;
        }

        let rewardShown = false;
        let odmenaInfo = null;
        function playAndMountReward(bannerEl) {
          if (rewardShown || !(credit === 0 || saved)) return;
          rewardShown = true;
          if (typeof MestoOdpovede.sound === "function") MestoOdpovede.sound(credit);
          odmenaInfo = typeof MestoOdmena !== "undefined"
            ? MestoOdmena.recordAndPlay({
              token: "festival/" + token,
              correct: credit === 1,
              partial: credit === 0.5,
              lang: code,
              soundEnabled: Boolean(window.MestoZvukStav?.()),
            })
            : null;
          if (odmenaInfo && bannerEl && typeof MestoOdmena !== "undefined") {
            MestoOdmena.mount(body, bannerEl, odmenaInfo, {
              ozdoby: readState()?.priebeh?.ozdoby,
              lang: code,
              animate: odmenaInfo.fresh,
              compact: true,
            });
            MestoOdmena.consumeFresh("festival/" + token);
          }
        }
        function failedOrSkipped() {
          return saveFailed || profileSwitched || expiredNow || (credit > 0 && !saved);
        }

        if (credit > 0) {
          if (!withinFestivalSpan(fest.date, currentDay())) {
            expiredNow = true;
          } else if (writeState) {
            await persistAttempt();
          }
        }
        syncStep(newStep);

        function renderResult() {
          const capTail = hitCap ? " " + t.reachedCap : "";
          const latestStep = stepOf(readState()?.priebeh, fest);
          let statusLine;
          if (expiredNow) {
            statusLine = t.festivalEnded;
          } else if (profileSwitched) {
            statusLine = (typeof MestoZapis !== "undefined" && MestoZapis.errorMessage)
              ? MestoZapis.errorMessage("profile_mismatch", code)
              : t.saveFailed;
          } else if (credit === 0) {
            statusLine = t.wrongSafe;
          } else if (saveFailed) {
            statusLine = t.saveFailed;
          } else if (!saved) {
            statusLine = latestStep >= STEPS_PER_FESTIVAL ? t.challengeDone : t.saveFailed;
          } else if (doneNow) {
            statusLine = paid > 0 ? t.doneCoins.replace("{n}", String(paid)) + capTail : t.doneCap;
          } else if (credit === 0.5) {
            statusLine = paid > 0
              ? t.stepPartial.replace("{done}", String(newStep)).replace("{total}", String(STEPS_PER_FESTIVAL)).replace("{n}", String(paid)) + capTail
              : t.stepDoneCap.replace("{done}", String(newStep)).replace("{total}", String(STEPS_PER_FESTIVAL));
          } else {
            statusLine = paid > 0
              ? t.stepDone.replace("{done}", String(newStep)).replace("{total}", String(STEPS_PER_FESTIVAL)).replace("{n}", String(paid)) + capTail
              : t.stepDoneCap.replace("{done}", String(newStep)).replace("{total}", String(STEPS_PER_FESTIVAL));
          }

          const prefix = credit === 1 ? "✓ " : q.kind === "chyba" ? "" : (credit === 0.5 ? "½ " : "") +
            (q.required === 2 ? t.correctTwo : t.correctOne) + " · ";
          const solText = prefix + MestoOdpovede.solution({ ...q, answers: q.answers.map(display) }, code);
          const sol = el("p", solText, "obyvatel-riesenie");
          sol.style.whiteSpace = "pre-line";
          const whyRaw = el("p", display(q.why), "obyvatel-vysvetlenie");
          const whyNode = typeof MestoHlas !== "undefined" && MestoHlas.attachExplanation
            ? MestoHlas.attachExplanation(whyRaw, display(q.why), q.sourceLang || code, code)
            : whyRaw;

          const failedBanner = expiredNow || profileSwitched || saveFailed || (credit > 0 && !saved && latestStep < STEPS_PER_FESTIVAL);
          const bannerCls = "obyvatel-vysledok" + (failedBanner ? " hudba-chyba-ulozenia" : (credit === 1 && saved ? " dobre" : ""));
          const banner = el("p", statusLine, bannerCls);
          if (saveFailed) banner.dataset.slavnostSaveFailed = "1";
          if (profileSwitched) banner.dataset.slavnostProfileSwitched = "1";
          if (expiredNow) banner.dataset.slavnostExpired = "1";
          const nodes = [progressStrip(newStep), banner, sol, whyNode];
          let focusBtn;
          if (expiredNow || profileSwitched) {
            const backBtn = el("button", t.back, "stavba-akcia hlavne slavnost-btn");
            backBtn.type = "button";
            backBtn.dataset.slavnostDoneBack = "1";
            backBtn.addEventListener("click", () => {
              box.close();
              if (profileSwitched) document.dispatchEvent(new Event("mesto:skontroluj-profil"));
            });
            nodes.push(backBtn);
            focusBtn = backBtn;
          } else if (writeState && (saveFailed || (credit > 0 && !saved && latestStep < STEPS_PER_FESTIVAL))) {
            let retrying = false;
            const retryBtn = el("button", t.retrySaveBtn, "stavba-akcia hlavne slavnost-btn");
            retryBtn.type = "button";
            retryBtn.dataset.slavnostRetrySave = "1";
            retryBtn.addEventListener("click", async () => {
              if (retrying) return;
              retrying = true;
              retryBtn.disabled = true;
              if (!withinFestivalSpan(fest.date, currentDay())) {
                expiredNow = true;
                saveFailed = false;
              } else {
                await persistAttempt();
              }
              syncStep(newStep);
              const nextRes = renderResult();
              if (!failedOrSkipped()) playAndMountReward(nextRes.banner);
              if (box.open) nextRes.focusBtn.focus({ preventScroll: true });
              retrying = false;
            });
            const lBtn = el("button", t.later, "stavba-akcia obyvatel-neskor slavnost-btn");
            lBtn.type = "button";
            lBtn.addEventListener("click", renderOverview);
            const actions = el("div", null, "obyvatel-volby");
            actions.append(retryBtn, lBtn);
            nodes.push(actions);
            focusBtn = retryBtn;
          } else if (!doneNow && newStep < STEPS_PER_FESTIVAL) {
            const nextNum = newStep + 1;
            const nextLabel = (nextNum >= STEPS_PER_FESTIVAL ? t.lastBtn : t.nextBtn)
              .replace("{next}", String(nextNum))
              .replace("{total}", String(STEPS_PER_FESTIVAL));
            const nextBtn = el("button", nextLabel, "stavba-akcia hlavne slavnost-btn");
            nextBtn.type = "button";
            nextBtn.dataset.slavnostNext = "1";
            nextBtn.addEventListener("click", startQuestion);
            const lBtn = el("button", t.laterSaved, "stavba-akcia obyvatel-neskor slavnost-btn");
            lBtn.type = "button";
            lBtn.addEventListener("click", renderOverview);
            const actions = el("div", null, "obyvatel-volby");
            actions.append(nextBtn, lBtn);
            nodes.push(actions);
            focusBtn = nextBtn;
          } else {
            const backBtn = el("button", t.back, "stavba-akcia hlavne slavnost-btn");
            backBtn.type = "button";
            backBtn.dataset.slavnostDoneBack = "1";
            backBtn.addEventListener("click", renderOverview);
            nodes.push(backBtn);
            focusBtn = backBtn;
          }
          body.replaceChildren(...nodes);
          return { banner, focusBtn };
        }

        const { banner, focusBtn } = renderResult();
        if (!failedOrSkipped()) playAndMountReward(banner);
        focusBtn.focus({ preventScroll: true });
      }, code, conf.rocnik);

      const ok = await MestoHistoria.observe(
        { ...q.task, subject, prompt: prompt.textContent },
        token,
        "slavnost",
        null,
        answers
      );
      if (ok && answers.isConnected) answers.inert = false;
      else if (answers.isConnected) {
        activeTask = null;
        const backBtn = el("button", t.back, "stavba-akcia slavnost-btn");
        backBtn.type = "button";
        backBtn.addEventListener("click", renderOverview);
        body.replaceChildren(el("p", t.empty), backBtn);
      }
    }

    renderOverview();
    activeDialog = box;
    document.body.append(box);
    box.showModal();
    closeX.focus({ preventScroll: true });
    return true;
  }

  function bind(r, w, onChange = null) {
    readState = r;
    writeState = w;
    onStatusChange = onChange;
  }

  return Object.freeze({
    STEPS_PER_FESTIVAL,
    MAX_RECORDS,
    FULL_REWARD,
    PARTIAL_REWARD,
    bind,
    open,
    close,
    currentFestival,
    stepOf,
    isDone,
    applyCompletion,
    sameFestivalWindow,
    withinFestivalSpan,
    pickMelody,
    mapTitle,
    textFor,
  });
})();

if (typeof globalThis !== "undefined") globalThis.MestoSlavnosti = MestoSlavnosti;
