"use strict";

/**
 * H07 + R05 · Príbehové úlohy obyvateľov — Voluntary timeless 3-question resident stories:
 *  - Pekár (Baker): "Pekár chystá slávnosť" (maths focus, available from House 06 L1).
 *  - Kapitán (Captain): harbour cargo story (available when pristav progress === 12).
 *  - Babka (Grandmother): herb garden story (available when >= 16 buildings stand).
 *  - Dievča (Girl): lost notes for bell tower 04 (available when building 04 stands; bridge to Vlna C).
 *
 * Strictly voluntary (declining never penalises or blocks regular play), timeless progress
 * 0/3→1/3→2/3→3/3 persists across days in v7 via Web Locks, respects the 800-coin daily cap,
 * never mutates pending construction/bonus/exam slots, and adds zero decorations on the central
 * fountain square (seasonal world-holiday stalls belong on the beach under the main stairs in R11).
 */
const MestoUlohyObyvatelov = (() => {
  const ROLES = Object.freeze(["pekar", "kapitan", "babka", "dievca"]);
  const STEPS_PER_STORY = 3;
  const ROLE_ICONS = Object.freeze({ pekar: "🥖", kapitan: "⚓", babka: "🌿", dievca: "🎵" });
  const FULL_REWARD = 15;
  const PARTIAL_REWARD = 8;
  const CAPTAIN_WORLD = Object.freeze([2006, 704]);

  const COPY = {
    sk: {
      pekarName: "Pekár",
      pekarTitle: "Pekár chystá slávnosť",
      pekarIntro: "Pekár chystá čerstvé slávnostné pečivo a potrebuje 3 rýchle výpočty. Pomôžeš mu?",
      pekarDone: "Čerstvé slávnostné pečivo je hotové a rozvoniava po celej pekárni! Pekár ti zo srdca ďakuje.",
      kapitanName: "Kapitán",
      kapitanTitle: "Kapitán pripravuje plavbu",
      kapitanIntro: "Kapitán chystá loď na plavbu a potrebuje overiť 3 úlohy o náklade. Pomôžeš mu?",
      kapitanDone: "Loď je pripravená vyplávať! Kapitán ti ďakuje za skvelú pomoc.",
      babkaName: "Babka",
      babkaTitle: "Babkina bylinková záhrada",
      babkaIntro: "Babka suší levanduľu a rozmarín a má pre teba 3 krátke prírodné otázky. Pomôžeš jej?",
      babkaDone: "Bylinky krásne voňajú! Babka ti ďakuje a odkladá si recept na čaj.",
      dievcaName: "Dievča",
      dievcaTitle: "Stratené tóny pre Hudobnú školu",
      dievcaIntro: "Dievča hľadá 3 stratené noty pre Hudobnú školu. Pomôžeš jej ich objaviť?",
      dievcaDone: "Všetky tri noty sú späť v notovom zápise! Hudobná škola už čaká na prvú melódiu.",
      dievcaOpenMusic: "🎵 Dokončiť melódiu v Hudobnej škole",
      continueIntro: "Máš už {done}/{total} hotové! Tvoj postup počká aj do zajtra. Chceš pokračovať?",
      optional: "Dobrovoľná úloha · bez pokuty",
      rewardHint: "Odmena za správnu odpoveď: +{n} mincí",
      help: "Pomôcť",
      continueBtn: "Pokračovať",
      nextStepBtn: "Ďalšia otázka ({next}/{total})",
      lastStepBtn: "Posledná otázka ({next}/{total})",
      later: "Neskôr",
      laterSaved: "Neskôr (uloží sa)",
      back: "Späť do mesta",
      close: "Zavrieť",
      stepDone: "Výborne! Krok {done}/{total} hotový. Získavaš +{n} mincí.",
      stepDoneCap: "Výborne! Krok {done}/{total} hotový. Dnešný denný limit mincí je už naplnený.",
      stepPartial: "Skoro presne! Krok {done}/{total} hotový (+{n} mincí).",
      thanksCoins: "Ďakujem za pomoc! Príbeh je hotový (+{n} mincí).",
      thanksCap: "Ďakujem za pomoc! Príbeh je hotový; dnešný denný limit mincí je už naplnený.",
      reachedCap: "Dosiahol si dnešný limit mincí — ďalšie mince pribudnú zajtra.",
      wrongThanks: "Nevadí, postup zostáva uložený! Nabudúce to vyjde.",
      doneToday: "Tento príbeh si dnes už dokončil. Zastav sa zas zajtra!",
      empty: "Pre tvoj ročník teraz nie je dostupná otázka.",
      correctOne: "Správna odpoveď",
      correctTwo: "Správne odpovede",
      saveFailed: "Nepodarilo sa uložiť postup (úložisko môže byť plné). Skús to znova.",
      retrySaveBtn: "Skúsiť uložiť znova",
      profileMismatch: "V inej karte je aktívny iný hráč — zápis bol zastavený.",
      pekarOpenAtelier: "🎨 Vytvoriť pekárovu vývesku v Ateliéri",
      pekarEditAtelier: "🎨 Upraviť pekárovu vývesku",
      pekarSavedNote: "Tvoja pekárova výveska: {motif}",
      pekarSignThanks: "Pekár ti ďakuje! Tvoja výveska ({motif}) už krásne visí nad vchodom pekárne.",
      pekarSeeMap: "🥖 Pozrieť nad pekárňou",
      babkaOpenLab: "🧪 Spraviť babkin bylinkový pokus",
      babkaEditLab: "🧪 Upraviť babkin pokus",
      babkaSavedNote: "Babkin pokus: {herb} · {mix}",
      babkaLabTeaser: "Keď postavíš Vežu s kupolou (dom 09), v laboratóriu si môžeš spraviť babkin bylinkový pokus.",
      kapitanOpenLab: "🔭 Zapísať nočný kurz v Observatóriu",
      kapitanEditLab: "🔭 Upraviť kapitánov záznam",
      kapitanSavedNote: "Kapitánov záznam: {moon} · {planet}",
      kapitanLabTeaser: "Keď postavíš Vežu s kupolou (dom 09), v Observatóriu si môžeš zapísať kapitánov nočný kurz.",
    },
    en: {
      pekarName: "Baker",
      pekarTitle: "Baker's town feast",
      pekarIntro: "The baker is preparing festive bread and needs 3 quick sums. Want to help?",
      pekarDone: "The festive baking is ready and smells wonderful! The baker thanks you warmly.",
      kapitanName: "Captain",
      kapitanTitle: "Captain's voyage prep",
      kapitanIntro: "The captain is loading the ship and has 3 quick cargo tasks. Want to help?",
      kapitanDone: "The ship is ready to sail! The captain thanks you for your help.",
      babkaName: "Grandma",
      babkaTitle: "Grandma's herb garden",
      babkaIntro: "Grandma is drying lavender and rosemary and has 3 short nature questions. Want to help?",
      babkaDone: "The herbs smell lovely! Grandma thanks you and saves her tea recipe.",
      dievcaName: "Girl",
      dievcaTitle: "Lost notes for the Music School",
      dievcaIntro: "The girl is searching for 3 lost notes for the Music School. Want to help find them?",
      dievcaDone: "All three notes are back in the music sheet! The Music School awaits its first melody.",
      dievcaOpenMusic: "🎵 Finish melody in Music School",
      continueIntro: "You already finished {done}/{total}! Your progress waits even tomorrow. Continue?",
      optional: "Optional story · no penalty",
      rewardHint: "Reward per right answer: +{n} coins",
      help: "Help",
      continueBtn: "Continue",
      nextStepBtn: "Next question ({next}/{total})",
      lastStepBtn: "Final question ({next}/{total})",
      later: "Later",
      laterSaved: "Later (saved)",
      back: "Back to town",
      close: "Close",
      stepDone: "Great job! Step {done}/{total} complete. You earned +{n} coins.",
      stepDoneCap: "Great job! Step {done}/{total} complete. Today's daily coin limit is already full.",
      stepPartial: "Almost there! Step {done}/{total} complete (+{n} coins).",
      thanksCoins: "Thanks for helping! Story complete (+{n} coins).",
      thanksCap: "Thanks for helping! Story complete; today's coin limit is already full.",
      reachedCap: "You reached today's coin limit — more coins will come tomorrow.",
      wrongThanks: "No worries, your progress stays saved! You'll get it next time.",
      doneToday: "You already finished this story today. Come back tomorrow!",
      empty: "No question is available for your grade right now.",
      correctOne: "Correct answer",
      correctTwo: "Correct answers",
      saveFailed: "Could not save progress (storage may be full). Please try again.",
      retrySaveBtn: "Try saving again",
      profileMismatch: "Another player is active in another tab — saving was stopped.",
      pekarOpenAtelier: "🎨 Craft the baker's sign in Art Studio",
      pekarEditAtelier: "🎨 Edit the baker's sign",
      pekarSavedNote: "Your baker's sign: {motif}",
      pekarSignThanks: "The baker thanks you! Your sign ({motif}) hangs proudly above the bakery door.",
      pekarSeeMap: "🥖 See above the bakery",
      babkaOpenLab: "🧪 Try Grandma's herb experiment",
      babkaEditLab: "🧪 Edit Grandma's experiment",
      babkaSavedNote: "Grandma's experiment: {herb} · {mix}",
      babkaLabTeaser: "Once you build the Domed Tower (house 09), you can run Grandma's herb experiment in the Lab.",
      kapitanOpenLab: "🔭 Plot a night course in the Observatory",
      kapitanEditLab: "🔭 Edit the captain's log",
      kapitanSavedNote: "Captain's log: {moon} · {planet}",
      kapitanLabTeaser: "Once you build the Domed Tower (house 09), you can log the captain's night course in the Observatory.",
    },
    de: {
      pekarName: "Bäcker",
      pekarTitle: "Fest des Bäckers",
      pekarIntro: "Der Bäcker backt festliches Brot und braucht 3 kurze Rechnungen. Hilfst du ihm?",
      pekarDone: "Das Festgebäck duftet wunderbar! Der Bäcker dankt dir von Herzen.",
      kapitanName: "Kapitän",
      kapitanTitle: "Reisevorbereitung im Hafen",
      kapitanIntro: "Der Kapitän belädt sein Schiff und hat 3 Aufgaben zur Fracht. Hilfst du ihm?",
      kapitanDone: "Das Schiff ist startklar! Der Kapitän dankt dir herzlich.",
      babkaName: "Oma",
      babkaTitle: "Omas Kräutergarten",
      babkaIntro: "Oma trocknet Lavendel und Rosmarin und hat 3 Naturfragen für dich. Hilfst du ihr?",
      babkaDone: "Die Kräuter duften wunderbar! Oma dankt dir für deine Hilfe.",
      dievcaName: "Mädchen",
      dievcaTitle: "Verlorene Töne für die Musikschule",
      dievcaIntro: "Das Mädchen sucht 3 verlorene Noten für die Musikschule. Hilfst du ihr?",
      dievcaDone: "Alle drei Noten sind zurück! Die Musikschule wartet auf seine erste Melodie.",
      dievcaOpenMusic: "🎵 Melodie in der Musikschule beenden",
      continueIntro: "Du hast schon {done}/{total} geschafft! Dein Stand bleibt auch morgen erhalten. Weiter?",
      optional: "Freiwillige Geschichte · ohne Abzug",
      rewardHint: "Belohnung je richtiger Antwort: +{n} Münzen",
      help: "Helfen",
      continueBtn: "Weiter",
      nextStepBtn: "Nächste Frage ({next}/{total})",
      lastStepBtn: "Letzte Frage ({next}/{total})",
      later: "Später",
      laterSaved: "Später (gespeichert)",
      back: "Zurück in die Stadt",
      close: "Schließen",
      stepDone: "Super! Schritt {done}/{total} fertig. Du bekommst +{n} Münzen.",
      stepDoneCap: "Super! Schritt {done}/{total} fertig. Das heutige Münzlimit ist bereits erreicht.",
      stepPartial: "Fast richtig! Schritt {done}/{total} fertig (+{n} Münzen).",
      thanksCoins: "Danke für deine Hilfe! Geschichte abgeschlossen (+{n} Münzen).",
      thanksCap: "Danke für deine Hilfe! Geschichte fertig; das heutige Münzlimit ist voll.",
      reachedCap: "Du hast das heutige Münzlimit erreicht — morgen gibt es wieder neue Münzen.",
      wrongThanks: "Kein Problem, dein Fortschritt bleibt gespeichert! Beim nächsten Mal klappt es.",
      doneToday: "Du hast diese Geschichte heute schon geschafft. Komm morgen wieder!",
      empty: "Für deine Klassenstufe ist gerade keine Frage verfügbar.",
      correctOne: "Richtige Antwort",
      correctTwo: "Richtige Antworten",
      saveFailed: "Fortschritt konnte nicht gespeichert werden (Speicher voll?). Bitte erneut versuchen.",
      retrySaveBtn: "Erneut speichern",
      profileMismatch: "In einem anderen Tab ist ein anderer Spieler aktiv — Speichern gestoppt.",
      pekarOpenAtelier: "🎨 Bäckerschild im Malatelier gestalten",
      pekarEditAtelier: "🎨 Bäckerschild bearbeiten",
      pekarSavedNote: "Dein Bäckerschild: {motif}",
      pekarSignThanks: "Der Bäcker dankt dir! Dein Schild ({motif}) hängt schön über der Bäckereitür.",
      pekarSeeMap: "🥖 Über der Bäckerei ansehen",
      babkaOpenLab: "🧪 Omas Kräuterversuch starten",
      babkaEditLab: "🧪 Omas Versuch bearbeiten",
      babkaSavedNote: "Omas Versuch: {herb} · {mix}",
      babkaLabTeaser: "Sobald du den Kuppelturm (Haus 09) baust, kannst du Omas Kräuterversuch im Labor machen.",
      kapitanOpenLab: "🔭 Nachtkurs in der Sternwarte wählen",
      kapitanEditLab: "🔭 Logbuch des Kapitäns ändern",
      kapitanSavedNote: "Kurs des Kapitäns: {moon} · {planet}",
      kapitanLabTeaser: "Sobald du den Kuppelturm (Haus 09) baust, kannst du den Nachtkurs in der Sternwarte eintragen.",
    },
    ru: {
      pekarName: "Пекарь",
      pekarTitle: "Праздник пекаря",
      pekarIntro: "Пекарь готовит праздничную выпечку и просит решить 3 короткие задачи. Поможешь?",
      pekarDone: "Праздничная выпечка готова и чудесно пахнет! Пекарь сердечно благодарит тебя.",
      kapitanName: "Капитан",
      kapitanTitle: "Подготовка к плаванию",
      kapitanIntro: "Капитан грузит корабль и просит проверить 3 задачи о грузе. Поможешь?",
      kapitanDone: "Корабль готов к отплытию! Капитан благодарит тебя за помощь.",
      babkaName: "Бабушка",
      babkaTitle: "Травяной сад бабушки",
      babkaIntro: "Бабушка сушит лаванду и розмарин и подготовила 3 вопроса о природе. Поможешь?",
      babkaDone: "Травы чудесно пахнут! Бабушка благодарит тебя за помощь.",
      dievcaName: "Девочка",
      dievcaTitle: "Потерянные ноты для музыкальной школы",
      dievcaIntro: "Девочка ищет 3 потерянные ноты для музыкальной школы. Поможешь их найти?",
      dievcaDone: "Все три ноты нашлись! Музыкальная школа ждёт свою первую мелодию.",
      dievcaOpenMusic: "🎵 Закончить мелодию в музыкальной школе",
      continueIntro: "Уже готово {done}/{total}! Прогресс сохранится и до завтра. Продолжим?",
      optional: "Добровольная история · без штрафа",
      rewardHint: "Награда за верный ответ: +{n} монет",
      help: "Помочь",
      continueBtn: "Продолжить",
      nextStepBtn: "Следующий вопрос ({next}/{total})",
      lastStepBtn: "Последний вопрос ({next}/{total})",
      later: "Позже",
      laterSaved: "Позже (сохранится)",
      back: "Назад в город",
      close: "Закрыть",
      stepDone: "Отлично! Шаг {done}/{total} готов. Ты получаешь +{n} монет.",
      stepDoneCap: "Отлично! Шаг {done}/{total} готов. Дневной лимит монет уже заполнен.",
      stepPartial: "Почти верно! Шаг {done}/{total} готов (+{n} монет).",
      thanksCoins: "Спасибо за помощь! История завершена (+{n} монет).",
      thanksCap: "Спасибо за помощь! История завершена; дневной лимит монет полон.",
      reachedCap: "Ты достиг дневного лимита монет — новые монеты появятся завтра.",
      wrongThanks: "Ничего страшного, прогресс сохранён! В следующий раз получится.",
      doneToday: "Эту историю ты сегодня уже прошёл. Загляни снова завтра!",
      empty: "Для твоего класса сейчас нет доступного вопроса.",
      correctOne: "Верный ответ",
      correctTwo: "Верные ответы",
      saveFailed: "Не удалось сохранить прогресс (память может быть заполнена). Попробуй ещё раз.",
      retrySaveBtn: "Сохранить снова",
      profileMismatch: "В другой вкладке активен другой игрок — запись остановлена.",
      pekarOpenAtelier: "🎨 Сделать вывеску пекаря в мастерской",
      pekarEditAtelier: "🎨 Изменить вывеску пекаря",
      pekarSavedNote: "Твоя вывеска пекаря: {motif}",
      pekarSignThanks: "Пекарь благодарит тебя! Твоя вывеска ({motif}) красиво висит над входом пекарни.",
      pekarSeeMap: "🥖 Посмотреть над пекарней",
      babkaOpenLab: "🧪 Провести травяной опыт бабушки",
      babkaEditLab: "🧪 Изменить опыт бабушки",
      babkaSavedNote: "Опыт бабушки: {herb} · {mix}",
      babkaLabTeaser: "Когда построишь Башню с куполом (дом 09), сможешь провести травяной опыт бабушки в лаборатории.",
      kapitanOpenLab: "🔭 Проложить ночной курс в обсерватории",
      kapitanEditLab: "🔭 Изменить судовой журнал",
      kapitanSavedNote: "Курс капитана: {moon} · {planet}",
      kapitanLabTeaser: "Когда построишь Башню с куполом (дом 09), сможешь записать ночной курс капитана в обсерватории.",
    },
    "zh-Hans": {
      pekarName: "面包师",
      pekarTitle: "面包师的小镇庆典",
      pekarIntro: "面包师正在准备庆典面包，需要你帮忙算 3 道小题。你愿意帮忙吗？",
      pekarDone: "香喷喷的庆典点心烤好啦！面包师衷心感谢你的帮忙。",
      kapitanName: "船长",
      kapitanTitle: "船长启航准备",
      kapitanIntro: "船长正在装货，想请你帮忙完成 3 道货物小任务。你愿意帮忙吗？",
      kapitanDone: "船只准备好启航了！船长感谢你的帮忙。",
      babkaName: "奶奶",
      babkaTitle: "奶奶的香草花园",
      babkaIntro: "奶奶正在晒薰衣草和迷迭香，有 3 道自然小问题想问你。你愿意帮忙吗？",
      babkaDone: "香草真香啊！奶奶谢谢你的帮忙。",
      dievcaName: "小女孩",
      dievcaTitle: "音乐学校遗失的音符",
      dievcaIntro: "小女孩正在为音乐学校寻找 3 个遗失的音符。你愿意一起找吗？",
      dievcaDone: "三个音符都回到乐谱里啦！音乐学校正等着第一首旋律。",
      dievcaOpenMusic: "🎵 在音乐学校完成旋律",
      continueIntro: "你已完成 {done}/{total}！进度明天也会保留。要继续吗？",
      optional: "自愿故事 · 答错不扣分",
      rewardHint: "每答对一题奖励：+{n} 金币",
      help: "帮忙",
      continueBtn: "继续",
      nextStepBtn: "下一题 ({next}/{total})",
      lastStepBtn: "最后一题 ({next}/{total})",
      later: "以后再说",
      laterSaved: "稍后（已保存）",
      back: "返回小镇",
      close: "关闭",
      stepDone: "太棒了！第 {done}/{total} 步完成，获得 +{n} 金币。",
      stepDoneCap: "太棒了！第 {done}/{total} 步完成。今天的金币上限已满。",
      stepPartial: "差一点就对了！第 {done}/{total} 步完成（+{n} 金币）。",
      thanksCoins: "谢谢帮忙！故事完成（+{n} 金币）。",
      thanksCap: "谢谢帮忙！故事完成；今天的金币上限已满。",
      reachedCap: "你已达到今天的金币上限——明天可以继续获得金币。",
      wrongThanks: "没关系，进度依然保留着！下次一定行。",
      doneToday: "今天已经完成这个故事啦，明天再来吧！",
      empty: "你所在的年级暂时没有可用的题目。",
      correctOne: "正确答案",
      correctTwo: "正确答案",
      saveFailed: "未能保存进度（存储空间可能已满）。请重试。",
      retrySaveBtn: "重试保存",
      profileMismatch: "另一个标签页中切换了其他玩家——已停止保存。",
      pekarOpenAtelier: "🎨 去美术工坊制作面包师招牌",
      pekarEditAtelier: "🎨 修改面包师招牌",
      pekarSavedNote: "你的面包师招牌：{motif}",
      pekarSignThanks: "面包师谢谢你！你的招牌（{motif}）已经漂亮地挂在面包店门上方。",
      pekarSeeMap: "🥖 去面包店上方看看",
      babkaOpenLab: "🧪 去做奶奶的香草实验",
      babkaEditLab: "🧪 修改奶奶的实验",
      babkaSavedNote: "奶奶的实验：{herb} · {mix}",
      babkaLabTeaser: "建成圆顶塔（09号楼）后，就能在科学实验室完成奶奶的香草实验。",
      kapitanOpenLab: "🔭 去天文台记录夜间航线",
      kapitanEditLab: "🔭 修改船长记录",
      kapitanSavedNote: "船长记录：{moon} · {planet}",
      kapitanLabTeaser: "建成圆顶塔（09号楼）后，就能在天文台记录船长的夜间航线。",
    },
    ja: {
      pekarName: "パン屋さん",
      pekarTitle: "パン屋さんのおまつり",
      pekarIntro: "パン屋さんがおまつりのパンを焼くので3つの計算を手伝ってほしいそうです。手伝いますか？",
      pekarDone: "焼きたてのおまつりパンが完成していい香り！パン屋さんがとても感謝しています。",
      kapitanName: "船長",
      kapitanTitle: "船長の出航じゅんび",
      kapitanIntro: "船長が荷物の確認で3つのお願いをしています。手伝いますか？",
      kapitanDone: "出航のじゅんびがととのったよ！船長がありがとうと言っています。",
      babkaName: "おばあちゃん",
      babkaTitle: "おばあちゃんのハーブ園",
      babkaIntro: "おばあちゃんがラベンダーとローズマリーを干しながら3つの自然クイズを出します。手伝う？",
      babkaDone: "いいかおり！おばあちゃんがとてもよろこんでいます。",
      dievcaName: "女の子",
      dievcaTitle: "音楽学校のなくした音符",
      dievcaIntro: "女の子が音楽学校のために3つの音符をさがしています。いっしょにさがす？",
      dievcaDone: "3つの音符がすべて戻ったよ！音楽学校でさいしょのメロディをつくろう。",
      dievcaOpenMusic: "🎵 音楽学校でメロディをしあげる",
      continueIntro: "もう {done}/{total} まで進んだよ！明日も続きから遊べます。続ける？",
      optional: "自由なお話 · 減点なし",
      rewardHint: "1問せいかいごと：+{n} コイン",
      help: "手伝う",
      continueBtn: "つづける",
      nextStepBtn: "つぎの問題 ({next}/{total})",
      lastStepBtn: "さいごの問題 ({next}/{total})",
      later: "あとで",
      laterSaved: "あとで（ほぞん済み）",
      back: "町にもどる",
      close: "とじる",
      stepDone: "やったね！{done}/{total} クリア。+{n} コインもらいました。",
      stepDoneCap: "やったね！{done}/{total} クリア。今日のコイン上限はいっぱいです。",
      stepPartial: "おしい！{done}/{total} クリア（+{n} コイン）。",
      thanksCoins: "手伝ってくれてありがとう！お話クリア（+{n} コイン）。",
      thanksCap: "ありがとう！お話クリア（今日のコイン上限はいっぱいです）。",
      reachedCap: "今日のコイン上限にたっしました — また明日コインがもらえるよ。",
      wrongThanks: "だいじょうぶ、進みぐあいはそのまま残るよ！つぎはきっとできるよ。",
      doneToday: "このお話は今日もうクリアしたよ。また明日来てね！",
      empty: "今の学年で出せる問題が今はありません。",
      correctOne: "せいかい",
      correctTwo: "せいかい",
      saveFailed: "ほぞんできませんでした（容量がいっぱいかもしれません）。もういちど試してね。",
      retrySaveBtn: "もういちどほぞん",
      profileMismatch: "べつのタブでちがうプレイヤーが開かれています。ほぞんをとめました。",
      pekarOpenAtelier: "🎨 アート工房でパン屋の看板を作る",
      pekarEditAtelier: "🎨 パン屋の看板をかえる",
      pekarSavedNote: "きみのパン屋の看板：{motif}",
      pekarSignThanks: "パン屋さんがありがとうって言っているよ！きみの看板（{motif}）が入り口の上にかかっているよ。",
      pekarSeeMap: "🥖 パン屋の上で見る",
      babkaOpenLab: "🧪 おばあちゃんのハーブ実験をする",
      babkaEditLab: "🧪 おばあちゃんの実験をかえる",
      babkaSavedNote: "おばあちゃんの実験：{herb} · {mix}",
      babkaLabTeaser: "ドームの塔（09番の家）を建てると、かがく研究室でおばあちゃんのハーブ実験ができるよ。",
      kapitanOpenLab: "🔭 天文台で夜の航路をえらぶ",
      kapitanEditLab: "🔭 船長の記録をかえる",
      kapitanSavedNote: "船長の記録：{moon} · {planet}",
      kapitanLabTeaser: "ドームの塔（09番の家）を建てると、天文台で船長の夜の航路を記録できるよ。",
    },
    hi: {
      pekarName: "बेकर",
      pekarTitle: "बेकर का उत्सव",
      pekarIntro: "बेकर उत्सव की रोटियाँ बना रहा है और 3 आसान सवालों में मदद चाहता है। मदद करोगे?",
      pekarDone: "गरमा-गरम उत्सव के पकवान तैयार हैं और पूरी बेकरी महक उठी! बेकर दिल से धन्यवाद देता है।",
      kapitanName: "कप्तान",
      kapitanTitle: "कप्तान की यात्रा तैयारी",
      kapitanIntro: "कप्तान जहाज़ लाद रहा है और 3 माल के सवालों में मदद चाहता है। मदद करोगे?",
      kapitanDone: "जहाज़ चलने के लिए तैयार है! कप्तान तुम्हारा धन्यवाद करता है।",
      babkaName: "दादी",
      babkaTitle: "दादी का औषधीय बगीचा",
      babkaIntro: "दादी लैवेंडर और रोज़मेरी सुखा रही हैं और 3 प्रकृति के सवाल पूछना चाहती हैं। मदद करोगे?",
      babkaDone: "जड़ी-बूटियाँ महक उठीं! दादी तुम्हें धन्यवाद देती हैं।",
      dievcaName: "लड़की",
      dievcaTitle: "संगीत विद्यालय के खोए स्वर",
      dievcaIntro: "लड़की संगीत विद्यालय के लिए 3 खोए सुर ढूँढ रही है। क्या तुम मदद करोगे?",
      dievcaDone: "तीनों सुर वापस मिल गए! संगीत विद्यालय अपनी पहली धुन का इंतज़ार कर रहा है।",
      dievcaOpenMusic: "🎵 संगीत स्कूल में धुन पूरी करें",
      continueIntro: "तुम {done}/{total} पूरे कर चुके हो! यह प्रगति कल भी रहेगी। आगे चलें?",
      optional: "स्वैच्छिक कहानी · कोई कटौती नहीं",
      rewardHint: "हर सही उत्तर पर: +{n} सिक्के",
      help: "मदद करें",
      continueBtn: "आगे बढ़ें",
      nextStepBtn: "अगला प्रश्न ({next}/{total})",
      lastStepBtn: "अंतिम प्रश्न ({next}/{total})",
      later: "बाद में",
      laterSaved: "बाद में (सुरक्षित)",
      back: "शहर वापस जाएँ",
      close: "बंद करें",
      stepDone: "शाबाश! चरण {done}/{total} पूरा। +{n} सिक्के मिले।",
      stepDoneCap: "शाबाश! चरण {done}/{total} पूरा। आज के सिक्कों की सीमा पूरी हो चुकी है।",
      stepPartial: "लगभग सही! चरण {done}/{total} पूरा (+{n} सिक्के)।",
      thanksCoins: "मदद के लिए धन्यवाद! कहानी पूरी हुई (+{n} सिक्के)।",
      thanksCap: "मदद के लिए धन्यवाद! कहानी पूरी; आज की सीमा पूरी हो चुकी है।",
      reachedCap: "आप आज के सिक्कों की सीमा तक पहुँच गए — और सिक्के कल मिलेंगे।",
      wrongThanks: "कोई बात नहीं, तुम्हारी प्रगति सुरक्षित है! अगली बार ज़रूर सही होगा।",
      doneToday: "यह कहानी आज पूरी हो चुकी है। कल फिर आइए!",
      empty: "आपकी कक्षा के लिए अभी कोई प्रश्न उपलब्ध नहीं है।",
      correctOne: "सही उत्तर",
      correctTwo: "सही उत्तर",
      saveFailed: "प्रगति सहेजी नहीं जा सकी (जगह भरी हो सकती है)। फिर से प्रयास करें।",
      retrySaveBtn: "फिर से सहेजें",
      profileMismatch: "किसी दूसरे टैब में दूसरा खिलाड़ी सक्रिय है — सहेजना रोक दिया गया।",
      pekarOpenAtelier: "🎨 कला स्टूडियो में नानबाई का चिह्न बनाएँ",
      pekarEditAtelier: "🎨 नानबाई का चिह्न बदलें",
      pekarSavedNote: "तुम्हारा नानबाई चिह्न: {motif}",
      pekarSignThanks: "नानबाई तुम्हें धन्यवाद देता है! तुम्हारा चिह्न ({motif}) बेकरी के दरवाज़े के ऊपर सुंदर टंगा है।",
      pekarSeeMap: "🥖 बेकरी के ऊपर देखो",
      babkaOpenLab: "🧪 दादी का जड़ी-बूटी प्रयोग करें",
      babkaEditLab: "🧪 दादी का प्रयोग बदलें",
      babkaSavedNote: "दादी का प्रयोग: {herb} · {mix}",
      babkaLabTeaser: "जब तुम गुंबद वाली मीनार (घर 09) बना लोगे, तो प्रयोगशाला में दादी का जड़ी-बूटी प्रयोग कर सकोगे।",
      kapitanOpenLab: "🔭 वेधशाला में रात्रि मार्ग चुनें",
      kapitanEditLab: "🔭 कप्तान का लॉग बदलें",
      kapitanSavedNote: "कप्तान का लॉग: {moon} · {planet}",
      kapitanLabTeaser: "जब तुम गुंबद वाली मीनार (घर 09) बना लोगे, तो वेधशाला में कप्तान का रात्रि मार्ग दर्ज कर सकोगे।",
    },
  };

  let readState = null;
  let writeState = null;
  let activeDialog = null;
  let onStatusChange = null;
  const dismissed = new Set();

  function textFor(code) {
    return COPY[code] || COPY.en;
  }

  function currentDay() {
    return typeof miestnyDatum === "function" ? miestnyDatum() : new Date().toISOString().slice(0, 10);
  }

  function builtCount(priebeh) {
    const arr = priebeh?.postaveneDomy;
    const levels = priebeh?.vystavba?.levels;
    if (!levels) return arr ? arr.length : 0;
    const ids = new Set();
    if (arr) {
      for (let i = 0; i < arr.length; i++) if (arr[i]) ids.add(arr[i]);
    }
    for (const id in levels) {
      if ((Number(levels[id]) || 0) > 0) ids.add(id);
    }
    return ids.size;
  }

  function harbourReady(priebeh) {
    const land = priebeh?.vystavba?.land;
    if (!land) return false;
    for (let i = 0; i < land.length; i++) {
      if (land[i].id === "pristav" && land[i].progress === 12) return true;
    }
    return false;
  }

  function hasBellTower(priebeh) {
    if ((Number(priebeh?.vystavba?.levels?.["02"]) || 0) > 0) return true;
    if ((Number(priebeh?.vystavba?.levels?.["04"]) || 0) > 0) return true;
    const arr = priebeh?.postaveneDomy;
    return Boolean(arr && (arr.includes("02") || arr.includes("04")));
  }

  function hasBabka(priebeh) {
    if ((priebeh?.postaveneDomy?.length || 0) >= 16) return true;
    return builtCount(priebeh) >= 16;
  }

  function roleUnlocked(priebeh, role) {
    if (!priebeh || priebeh.prvyDom != null) return false;
    if (role === "pekar") return true;
    if (role === "kapitan") return harbourReady(priebeh);
    if (role === "babka") return hasBabka(priebeh);
    if (role === "dievca") return hasBellTower(priebeh);
    return false;
  }

  function hasCompletedToday(priebeh, role, day = currentDay()) {
    const rec = priebeh?.ulohyObyvatelov;
    if (!rec || typeof rec !== "object" || typeof rec.datum !== "string") return false;
    // Mirror PortGame clock-rollback protection: never reopen an earlier date.
    if (rec.datum > day) return true;
    return rec.datum === day && Boolean(rec[role]);
  }

  function stepOf(priebeh = readState?.()?.priebeh, role = "pekar", day) {
    if (!ROLES.includes(role) || !priebeh) return 0;
    const d = day || currentDay();
    if (hasCompletedToday(priebeh, role, d)) return STEPS_PER_STORY;
    const raw = priebeh?.ulohyObyvatelov?.postup?.[role];
    return Number.isInteger(raw) && raw > 0 ? Math.min(STEPS_PER_STORY - 1, raw) : 0;
  }

  function storyCount(priebeh = readState?.()?.priebeh, role = "pekar") {
    const n = priebeh?.ulohyObyvatelov?.hotove?.[role];
    return Number.isInteger(n) && n > 0 ? n : 0;
  }

  function availableRoles(state = readState?.(), day) {
    if (!state || state.nastavenia?.vek == null) return [];
    const p = state.priebeh;
    if (!p || p.prvyDom != null) return [];
    const d = day || currentDay();
    const out = [];
    for (let i = 0; i < ROLES.length; i++) {
      const role = ROLES[i];
      if (roleUnlocked(p, role) && !dismissed.has(role) && !hasCompletedToday(p, role, d)) {
        out.push(role);
      }
    }
    return out;
  }

  function isAvailable(role, state = readState?.(), day = currentDay()) {
    return ROLES.includes(role) && availableRoles(state, day).includes(role);
  }

  function titleFor(role, code) {
    const t = textFor(code);
    return t[role + "Title"] || t.pekarTitle;
  }

  function introFor(role, code, done) {
    const t = textFor(code);
    if (done > 0 && done < STEPS_PER_STORY) {
      return t.continueIntro.replace("{done}", done).replace("{total}", STEPS_PER_STORY);
    }
    return t[role + "Intro"] || t.pekarIntro;
  }

  function doneFor(role, code) {
    const t = textFor(code);
    return t[role + "Done"] || t.pekarDone;
  }

  function subjectOrder(state, role) {
    if (typeof MestoMix === "undefined" || typeof MestoPredmety === "undefined") return [];
    const conf = MestoPredmety.settings(state);
    const offered = MestoMix.subjects(conf);
    if (!offered.length) return [];
    if (role === "pekar") {
      return offered.includes("matematika")
        ? ["matematika", ...offered.filter(x => x !== "matematika")]
        : offered;
    }
    const daySeed = [...currentDay()].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    let prefs;
    if (role === "kapitan") {
      prefs = conf.rocnik >= 5
        ? ["fyzika", "chemia", "logika", "matematika"]
        : ["prirodoveda", "logika", "matematika"];
    } else if (role === "babka") {
      prefs = conf.rocnik >= 5
        ? ["chemia", "fyzika", "logika", "slovencina"]
        : ["prirodoveda", "logika", "slovencina"];
    } else {
      prefs = ["slovencina", ...(offered.includes("anglictina") ? ["anglictina"] : []), "logika"];
    }
    const eligible = prefs.filter(id => offered.includes(id));
    if (!eligible.length) return offered;
    const rotated = eligible.slice(daySeed % eligible.length).concat(eligible.slice(0, daySeed % eligible.length));
    return [...rotated, ...offered.filter(x => !rotated.includes(x))];
  }

  function drawQuestion(state, role) {
    if (typeof MestoMix === "undefined" || typeof MestoPredmety === "undefined") return null;
    for (const subj of subjectOrder(state, role)) {
      const item = MestoMix.training(state, subj);
      if (item && item.q?.prompt && item.q?.why?.trim()) return item;
    }
    return null;
  }

  // Pure v7 state transition invoked inside Web Locks (ulozenie.upravitPriebeh).
  function applyCompletion(priebeh, role, credit, day = currentDay()) {
    if (!ROLES.includes(role) || !roleUnlocked(priebeh, role)) return null;
    if (!(credit > 0)) return null;
    if (hasCompletedToday(priebeh, role, day)) return null;

    const rules = typeof pravidlaOdmenMatematiky === "function"
      ? pravidlaOdmenMatematiky()
      : { stropMinci: 800 };
    const daily = priebeh.denneOdmeny && priebeh.denneOdmeny.datum >= day
      ? { ...priebeh.denneOdmeny }
      : { datum: day, mince: 0, kroky: 0 };
    const raw = credit === 1 ? FULL_REWARD : credit === 0.5 ? PARTIAL_REWARD : 0;
    const cap = Number.isFinite(rules?.stropMinci) ? rules.stropMinci : 800;
    const paid = Math.min(raw, Math.max(0, cap - (daily.mince || 0)));
    const hitCap = (daily.mince || 0) < cap && (daily.mince || 0) + paid >= cap;

    const old = priebeh.ulohyObyvatelov && typeof priebeh.ulohyObyvatelov === "object"
      ? priebeh.ulohyObyvatelov
      : null;
    const prev = { datum: day };
    if (old && old.datum === day) {
      for (const r of ROLES) if (old[r]) prev[r] = true;
    }
    const nextPostup = old?.postup && typeof old.postup === "object" ? { ...old.postup } : {};
    const nextHotove = old?.hotove && typeof old.hotove === "object" ? { ...old.hotove } : {};

    const prevStep = stepOf(priebeh, role, day);
    const nextStep = Math.min(STEPS_PER_STORY, prevStep + 1);
    const completed = nextStep >= STEPS_PER_STORY;

    if (completed) {
      prev[role] = true;
      delete nextPostup[role];
      nextHotove[role] = (Number.isInteger(nextHotove[role]) && nextHotove[role] > 0 ? nextHotove[role] : 0) + 1;
    } else {
      nextPostup[role] = nextStep;
    }

    if (Object.keys(nextPostup).length) prev.postup = nextPostup;
    if (Object.keys(nextHotove).length) prev.hotove = nextHotove;

    const next = {
      ...priebeh,
      mince: (priebeh.mince || 0) + paid,
      denneOdmeny: { ...daily, mince: (daily.mince || 0) + paid },
      ulohyObyvatelov: prev,
    };
    if (completed && typeof MestoKronika !== "undefined" && MestoKronika.recordMilestone) {
      MestoKronika.recordMilestone(next, "story:" + role, day);
    }
    return { priebeh: next, paid, hitCap, step: nextStep, total: STEPS_PER_STORY, completed };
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

  function dismiss(role) {
    if (!ROLES.includes(role)) return;
    dismissed.add(role);
    notifyChange();
  }

  function open(role) {
    if (!ROLES.includes(role) || !readState || !writeState) return false;
    if (activeDialog?.open) return false;
    const state = readState();
    if (!state || state.nastavenia?.vek == null || !roleUnlocked(state.priebeh, role)) return false;

    const conf = MestoPredmety.settings(state);
    const code = kodRozhrania(conf);
    const t = textFor(code);
    const day = currentDay();
    const ownerProfileId = typeof MestoZapis !== "undefined" ? MestoZapis.readTabProfileId() : null;

    const box = el("dialog", null, "predmet-trening obyvatel-uloha");
    box.lang = code;
    box.dataset.role = role;
    const title = titleFor(role, code);
    box.setAttribute("aria-label", title);

    const head = el("header", null, "obyvatel-hlava");
    const badge = el("span", ROLE_ICONS[role] || "🥖", "obyvatel-znak");
    badge.setAttribute("aria-hidden", "true");
    const heading = el("h2", title);
    const stepBadge = el("span", "", "obyvatel-krok");
    stepBadge.dataset.ulohaKrok = "";
    const closeX = el("button", "×", "zavri");
    closeX.type = "button";
    closeX.setAttribute("aria-label", t.close);
    head.append(badge, heading, stepBadge, closeX);

    const host = el("section", null, "ucebna-uloha");
    box.append(head, host);

    let stage = "offer"; // offer | question | result
    let activeTask = null;

    function syncStep(done) {
      stepBadge.textContent = `${done}/${STEPS_PER_STORY}`;
      box.dataset.step = String(done);
    }

    function progressStrip(done) {
      const wrap = el("div", null, "obyvatel-postup-pruh");
      wrap.setAttribute("aria-hidden", "true");
      for (let i = 0; i < STEPS_PER_STORY; i++) {
        const dot = el("span", null, "obyvatel-bod" + (i < done ? " hotovo" : ""));
        wrap.append(dot);
      }
      return wrap;
    }

    function stillMatches(cur) {
      if (!cur || !box.open) return false;
      if (typeof MestoZapis !== "undefined") {
        const activeId = MestoZapis.readActiveProfileId();
        if (ownerProfileId && activeId && activeId !== ownerProfileId) {
          box.close();
          return false;
        }
      }
      const now = MestoPredmety.settings(cur);
      if (kodRozhrania(now) !== code || now.rocnik !== conf.rocnik || cur.priebeh?.prvyDom != null) {
        box.close();
        return false;
      }
      if (activeTask && !MestoMix.allowed(cur, activeTask)) {
        box.close();
        return false;
      }
      return true;
    }

    function finishDismiss() {
      if (stage === "offer") dismiss(role);
      if (box.open) box.close();
    }

    closeX.addEventListener("click", finishDismiss);
    box.addEventListener("cancel", () => {
      if (stage === "offer") dismiss(role);
    });
    box.addEventListener("close", () => {
      if (typeof MestoHlas !== "undefined") MestoHlas.stop();
      if (activeDialog === box) activeDialog = null;
      box.remove();
      notifyChange();
    });

    async function startQuestion() {
      const cur = readState();
      if (!stillMatches(cur)) return;
      if (hasCompletedToday(cur.priebeh, role)) {
        stage = "result";
        syncStep(STEPS_PER_STORY);
        const doneBtn = el("button", t.back, "stavba-akcia hlavne");
        doneBtn.type = "button";
        doneBtn.addEventListener("click", () => box.close());
        host.replaceChildren(progressStrip(STEPS_PER_STORY), el("p", t.doneToday), doneBtn);
        return;
      }
      const curStep = stepOf(cur.priebeh, role);
      syncStep(curStep);

      let latest = cur;
      if (typeof MestoBanky !== "undefined" && MestoBanky.ensureFor) {
        await MestoBanky.ensureFor(cur).catch(() => {});
        latest = readState();
        if (!stillMatches(latest)) return;
      }
      const item = drawQuestion(latest, role);
      if (!item) {
        stage = "result";
        const backBtn = el("button", t.back, "stavba-akcia");
        backBtn.type = "button";
        backBtn.addEventListener("click", () => box.close());
        host.replaceChildren(el("p", t.empty), backBtn);
        return;
      }

      stage = "question";
      const { q, id: token, subject } = item;
      activeTask = { subject, zadanie: q.task, kind: "regular" };
      const key = q.task.idOtazky;
      const display = txt => MestoPrekladUloh.display(key, txt, code, conf.rocnik);

      const promptText = display(q.prompt);
      const prompt = el("h3", promptText);
      const optTexts = Array.isArray(q.options) ? q.options.map(display) : [];
      const promptNode = typeof MestoHlas !== "undefined"
        ? MestoHlas.attach(prompt, promptText, q.sourceLang || code, code, subject, optTexts)
        : prompt;
      const answers = el("div");
      const cancelBtn = el("button", curStep > 0 ? t.laterSaved : t.later, "stavba-akcia obyvatel-neskor");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", () => box.close());

      const diag = typeof MestoDiagramy !== "undefined"
        ? MestoDiagramy.create(key, promptText, subject)
        : null;
      host.replaceChildren(
        progressStrip(curStep),
        ...(diag ? [promptNode, diag, answers, cancelBtn] : [promptNode, answers, cancelBtn])
      );
      box.scrollTop = 0;
      answers.inert = true;

      let graded = false;
      MestoOdpovede.render(answers, q, conf.jazyk, "resident/" + token, async value => {
        if (graded || !answers.isConnected || answers.inert) return;
        const nowState = readState();
        if (!stillMatches(nowState)) return;
        const credit = MestoOdpovede.grade(q, value);
        if (credit == null) return;
        if (typeof MestoHlas !== "undefined") MestoHlas.stop();
        graded = true;
        stage = "result";
        activeTask = null;
        let paid = 0;
        let saved = false;
        let saveFailed = false;
        let profileBlocked = false;
        let hitCap = false;
        let newStep = stepOf(nowState.priebeh, role);
        let storyCompleted = false;
        let rewardPlayed = false;
        let odmenaInfo = null;
        const attemptDay = currentDay();

        const persistAttempt = async () => {
          if (credit <= 0) return;
          let candPaid = 0;
          let candHitCap = false;
          let candStep = newStep;
          let candCompleted = false;
          let applied = false;
          const wr = await MestoZapis.runStrictWrite(
            writeState,
            (st) => {
              const res = applyCompletion(st.priebeh, role, credit, attemptDay);
              if (!res) return null;
              candPaid = res.paid;
              candHitCap = Boolean(res.hitCap);
              candStep = res.step;
              candCompleted = res.completed;
              applied = true;
              return res.priebeh;
            },
            ownerProfileId
          );
          if (wr.ok && applied) {
            paid = candPaid;
            hitCap = candHitCap;
            newStep = candStep;
            storyCompleted = candCompleted;
            saved = true;
            saveFailed = false;
            profileBlocked = false;
          } else if (wr.reason === "profile_mismatch") {
            saved = false;
            saveFailed = false;
            profileBlocked = true;
            paid = 0;
            hitCap = false;
          } else if (wr.reason === "noop") {
            saved = false;
            saveFailed = false;
            profileBlocked = false;
            paid = 0;
            hitCap = false;
          } else {
            saved = false;
            saveFailed = true;
            profileBlocked = false;
            paid = 0;
            hitCap = false;
          }
        };

        const renderResult = () => {
          syncStep(newStep);
          if (!rewardPlayed && (credit === 0 || saved)) {
            rewardPlayed = true;
            if (typeof MestoOdpovede.sound === "function") MestoOdpovede.sound(credit);
            odmenaInfo = typeof MestoOdmena !== "undefined"
              ? MestoOdmena.recordAndPlay({
                token: "resident/" + token,
                correct: credit === 1,
                partial: credit === 0.5,
                lang: code,
                soundEnabled: Boolean(window.MestoZvukStav?.()),
              })
              : null;
          }

          const capTail = hitCap ? " " + t.reachedCap : "";
          let statusLine;
          if (credit === 0) {
            statusLine = t.wrongThanks;
          } else if (profileBlocked) {
            statusLine = t.profileMismatch;
          } else if (saveFailed) {
            statusLine = t.saveFailed;
          } else if (!saved) {
            statusLine = t.doneToday;
          } else if (storyCompleted) {
            statusLine = paid > 0 ? t.thanksCoins.replace("{n}", paid) + capTail : t.thanksCap;
          } else if (credit === 0.5) {
            statusLine = paid > 0
              ? t.stepPartial.replace("{done}", newStep).replace("{total}", STEPS_PER_STORY).replace("{n}", paid) + capTail
              : t.stepDoneCap.replace("{done}", newStep).replace("{total}", STEPS_PER_STORY);
          } else {
            statusLine = paid > 0
              ? t.stepDone.replace("{done}", newStep).replace("{total}", STEPS_PER_STORY).replace("{n}", paid) + capTail
              : t.stepDoneCap.replace("{done}", newStep).replace("{total}", STEPS_PER_STORY);
          }

          const prefix = credit === 1 ? "✓ " : q.kind === "chyba" ? "" : (credit === 0.5 ? "½ " : "") +
            (q.required === 2 ? t.correctTwo : t.correctOne) + " · ";
          const solText = prefix + MestoOdpovede.solution({ ...q, answers: q.answers.map(display) }, code);

          const banner = el("p", statusLine, "obyvatel-vysledok" + (credit === 1 && !saveFailed && !profileBlocked ? " dobre" : ""));
          banner.setAttribute("role", saveFailed || profileBlocked ? "alert" : "status");
          if (saveFailed) banner.dataset.ulohaSaveFailed = "1";
          if (profileBlocked) banner.dataset.ulohaProfileBlocked = "1";
          const sol = el("p", solText, "obyvatel-riesenie");
          sol.style.whiteSpace = "pre-line";
          const whyText = display(q.why);
          const why = el("p", whyText, "obyvatel-vysvetlenie");
          const whyNode = whyText && typeof MestoHlas !== "undefined"
            ? MestoHlas.attachExplanation(why, whyText, q.sourceLang || code, code)
            : why;

          const parts = [progressStrip(newStep), banner];
          let focusBtn;
          function buildStoryBridge(curState) {
            const out = { card: null, ctaBtn: null, teaser: null };
            const p = curState?.priebeh;
            if (role === "dievca" && typeof MestoHudobnaSkola !== "undefined") {
              const btn = el("button", t.dievcaOpenMusic, "stavba-akcia hlavne");
              btn.type = "button";
              btn.dataset.storyOpenMusic = "dievca";
              btn.addEventListener("click", () => {
                box.close();
                MestoHudobnaSkola.open("story");
              });
              out.ctaBtn = btn;
              return out;
            }
            if (role === "pekar" && typeof AtelierRules !== "undefined" && typeof MestoAtelier !== "undefined" && MestoAtelier.hasEarlyAccess(curState)) {
              const sign = AtelierRules.readBakerSign(p);
              if (sign) {
                const atText = MestoAtelier.textFor(code);
                const motifLabel = atText?.bakerMotifs?.[sign.motif] || sign.motif;
                const card = el("div", null, "dom-zaujimavost-karta hudba-pribeh-karta");
                card.dataset.storySouvenir = "pekar";
                card.style.display = "flex";
                card.style.alignItems = "center";
                card.style.gap = "0.65rem";
                const ic = el("span", null);
                ic.innerHTML = AtelierRules.bakerSignSvg(sign, 56);
                ic.style.flex = "0 0 auto";
                card.append(ic, el("p", t.pekarSavedNote.replace("{motif}", motifLabel), "obyvatel-uvod"));
                out.card = card;
              }
              const btn = el("button", sign ? t.pekarEditAtelier : t.pekarOpenAtelier, "stavba-akcia hlavne");
              btn.type = "button";
              btn.dataset.storyOpenAtelier = "pekar";
              btn.addEventListener("click", () => {
                box.close();
                MestoAtelier.open("baker");
              });
              out.ctaBtn = btn;
              return out;
            }
            if (role === "babka" && typeof LabRules !== "undefined" && typeof MestoLaboratorium !== "undefined") {
              if (MestoLaboratorium.isUnlocked(curState)) {
                const note = LabRules.readGrandmaNote(p);
                if (note) {
                  const lt = MestoLaboratorium.textFor(code);
                  const herbLabel = lt?.herbs?.[note.herb] || note.herb;
                  const mixLabel = lt?.mixes?.[note.mix] || note.mix;
                  const card = el("div", null, "dom-zaujimavost-karta hudba-pribeh-karta");
                  card.dataset.storySouvenir = "babka";
                  card.append(el("p", "🌿 " + t.babkaSavedNote.replace("{herb}", herbLabel).replace("{mix}", mixLabel), "obyvatel-uvod"));
                  out.card = card;
                }
                const btn = el("button", note ? t.babkaEditLab : t.babkaOpenLab, "stavba-akcia hlavne");
                btn.type = "button";
                btn.dataset.storyOpenLab = "babka";
                btn.addEventListener("click", () => {
                  box.close();
                  MestoLaboratorium.open("density", "mixtures", "babka");
                });
                out.ctaBtn = btn;
              } else {
                const tip = el("p", t.babkaLabTeaser, "obyvatel-poznamka");
                tip.dataset.storyLabTeaser = "babka";
                out.teaser = tip;
              }
              return out;
            }
            if (role === "kapitan" && typeof LabRules !== "undefined" && typeof MestoLaboratorium !== "undefined") {
              if (MestoLaboratorium.isUnlocked(curState)) {
                const log = LabRules.readCaptainLog(p);
                if (log) {
                  const lt = MestoLaboratorium.textFor(code);
                  const moonLabel = lt?.moonPhases?.[log.moonIdx] || String(log.moonIdx);
                  const planetLabel = lt?.planets?.[log.planetId]?.[0] || log.planetId;
                  const card = el("div", null, "dom-zaujimavost-karta hudba-pribeh-karta");
                  card.dataset.storySouvenir = "kapitan";
                  card.append(el("p", "⚓ " + t.kapitanSavedNote.replace("{moon}", moonLabel).replace("{planet}", planetLabel), "obyvatel-uvod"));
                  out.card = card;
                }
                const btn = el("button", log ? t.kapitanEditLab : t.kapitanOpenLab, "stavba-akcia hlavne");
                btn.type = "button";
                btn.dataset.storyOpenLab = "kapitan";
                btn.addEventListener("click", () => {
                  box.close();
                  MestoLaboratorium.open("observatory", "moon", "kapitan");
                });
                out.ctaBtn = btn;
              } else {
                const tip = el("p", t.kapitanLabTeaser, "obyvatel-poznamka");
                tip.dataset.storyLabTeaser = "kapitan";
                out.teaser = tip;
              }
              return out;
            }
            return out;
          }

          const bridge = (saved && storyCompleted) ? buildStoryBridge(readState()) : null;
          if (saveFailed || profileBlocked) {
            parts.push(sol, whyNode);
            const retryBtn = el("button", t.retrySaveBtn, "stavba-akcia hlavne");
            retryBtn.type = "button";
            retryBtn.dataset.ulohaRetrySave = "1";
            retryBtn.addEventListener("click", async () => {
              if (retryBtn.disabled) return;
              retryBtn.disabled = true;
              await persistAttempt();
              renderResult();
            });
            const laterBtn = el("button", t.later, "stavba-akcia obyvatel-neskor");
            laterBtn.type = "button";
            laterBtn.addEventListener("click", () => box.close());
            const actions = el("div", null, "obyvatel-volby");
            actions.append(retryBtn, laterBtn);
            parts.push(actions);
            focusBtn = retryBtn;
          } else if (saved && storyCompleted) {
            parts.push(el("p", doneFor(role, code), "obyvatel-uvod obyvatel-hotovo"));
            if (bridge?.card) parts.push(bridge.card);
            if (bridge?.teaser) parts.push(bridge.teaser);
            parts.push(sol, whyNode);
            const backBtn = el("button", t.back, "stavba-akcia" + (bridge?.ctaBtn ? "" : " hlavne"));
            backBtn.type = "button";
            backBtn.addEventListener("click", () => box.close());
            if (bridge?.ctaBtn) {
              const doneActions = el("div", null, "obyvatel-volby");
              doneActions.append(bridge.ctaBtn, backBtn);
              parts.push(doneActions);
              focusBtn = bridge.ctaBtn;
            } else {
              parts.push(backBtn);
              focusBtn = backBtn;
            }
          } else if (saved && !storyCompleted) {
            const nextNum = newStep + 1;
            const nextLabel = (nextNum === STEPS_PER_STORY ? t.lastStepBtn : t.nextStepBtn)
              .replace("{next}", nextNum).replace("{total}", STEPS_PER_STORY);
            const nextBtn = el("button", nextLabel, "stavba-akcia hlavne");
            nextBtn.type = "button";
            nextBtn.dataset.ulohaAkcia = "dalsia";
            nextBtn.addEventListener("click", startQuestion);
            const laterBtn = el("button", t.laterSaved, "stavba-akcia obyvatel-neskor");
            laterBtn.type = "button";
            laterBtn.dataset.ulohaAkcia = "neskor";
            laterBtn.addEventListener("click", () => box.close());
            const actions = el("div", null, "obyvatel-volby");
            actions.append(nextBtn, laterBtn);
            parts.push(sol, whyNode, actions);
            focusBtn = nextBtn;
          } else {
            parts.push(sol, whyNode);
            const backBtn = el("button", t.back, "stavba-akcia hlavne");
            backBtn.type = "button";
            backBtn.addEventListener("click", () => box.close());
            parts.push(backBtn);
            focusBtn = backBtn;
          }

          host.replaceChildren(...parts);
          if (odmenaInfo && typeof MestoOdmena !== "undefined") {
            MestoOdmena.mount(host, banner, odmenaInfo, {
              ozdoby: readState()?.priebeh?.ozdoby,
              lang: code,
              animate: odmenaInfo.fresh,
              compact: true,
            });
            MestoOdmena.consumeFresh("resident/" + token);
          }
          focusBtn.focus({ preventScroll: true });
        };

        await persistAttempt();
        renderResult();
      }, code, conf.rocnik);

      const ok = await MestoHistoria.observe(
        { ...q.task, subject, prompt: prompt.textContent },
        token,
        "obyvatel",
        null,
        answers
      );
      if (ok && answers.isConnected) answers.inert = false;
      else if (answers.isConnected) {
        stage = "result";
        const backBtn = el("button", t.back, "stavba-akcia");
        backBtn.type = "button";
        backBtn.addEventListener("click", () => box.close());
        host.replaceChildren(el("p", t.empty), backBtn);
      }
    }

    function offerSouvenirCard(curState) {
      const p = curState?.priebeh;
      if (role === "pekar" && typeof AtelierRules !== "undefined" && typeof MestoAtelier !== "undefined") {
        const sign = AtelierRules.readBakerSign(p);
        if (!sign) return null;
        const motifLabel = MestoAtelier.textFor(code)?.bakerMotifs?.[sign.motif] || sign.motif;
        const card = el("div", null, "dom-zaujimavost-karta hudba-pribeh-karta");
        card.dataset.storySouvenir = "pekar";
        card.style.display = "flex";
        card.style.alignItems = "center";
        card.style.gap = "0.65rem";
        const ic = el("span", null);
        ic.innerHTML = AtelierRules.bakerSignSvg(sign, 52);
        ic.style.flex = "0 0 auto";
        const signBuilt = AtelierRules.hasBakeryBuilt(p);
        const signMsg = (signBuilt && t.pekarSignThanks ? t.pekarSignThanks : t.pekarSavedNote).replace("{motif}", motifLabel);
        card.append(ic, el("p", signMsg, "obyvatel-uvod"));
        return card;
      }
      if (role === "babka" && typeof LabRules !== "undefined" && typeof MestoLaboratorium !== "undefined") {
        const note = LabRules.readGrandmaNote(p);
        if (!note) return null;
        const lt = MestoLaboratorium.textFor(code);
        const card = el("div", null, "dom-zaujimavost-karta hudba-pribeh-karta");
        card.dataset.storySouvenir = "babka";
        card.append(el("p", "🌿 " + t.babkaSavedNote.replace("{herb}", lt?.herbs?.[note.herb] || note.herb).replace("{mix}", lt?.mixes?.[note.mix] || note.mix), "obyvatel-uvod"));
        return card;
      }
      if (role === "kapitan" && typeof LabRules !== "undefined" && typeof MestoLaboratorium !== "undefined") {
        const log = LabRules.readCaptainLog(p);
        if (!log) return null;
        const lt = MestoLaboratorium.textFor(code);
        const card = el("div", null, "dom-zaujimavost-karta hudba-pribeh-karta");
        card.dataset.storySouvenir = "kapitan";
        card.append(el("p", "⚓ " + t.kapitanSavedNote.replace("{moon}", lt?.moonPhases?.[log.moonIdx] || String(log.moonIdx)).replace("{planet}", lt?.planets?.[log.planetId]?.[0] || log.planetId), "obyvatel-uvod"));
        return card;
      }
      return null;
    }

    function completedTodayBridge(curState) {
      const p = curState?.priebeh;
      const out = { card: offerSouvenirCard(curState), ctaBtn: null, extraBtn: null, teaser: null };
      if (role === "dievca" && typeof MestoHudobnaSkola !== "undefined") {
        const btn = el("button", t.dievcaOpenMusic, "stavba-akcia hlavne");
        btn.type = "button";
        btn.dataset.storyOpenMusic = "dievca";
        btn.addEventListener("click", () => { box.close(); MestoHudobnaSkola.open("story"); });
        out.ctaBtn = btn;
      } else if (role === "pekar" && typeof AtelierRules !== "undefined" && typeof MestoAtelier !== "undefined" && MestoAtelier.hasEarlyAccess(curState)) {
        const hasSign = Boolean(AtelierRules.readBakerSign(p));
        const btn = el("button", hasSign ? t.pekarEditAtelier : t.pekarOpenAtelier, "stavba-akcia hlavne");
        btn.type = "button";
        btn.dataset.storyOpenAtelier = "pekar";
        btn.addEventListener("click", () => { box.close(); MestoAtelier.open("baker"); });
        out.ctaBtn = btn;
        if (hasSign && AtelierRules.hasBakeryBuilt(p)) {
          const mapBtn = el("button", t.pekarSeeMap, "stavba-akcia");
          mapBtn.type = "button";
          mapBtn.dataset.storyBakerMap = "1";
          mapBtn.addEventListener("click", () => {
            box.close();
            window.aktivnyOstrov?.focusObject?.("07", 2.2);
            document.dispatchEvent(new CustomEvent("mesto:pekar-podakovanie"));
          });
          out.extraBtn = mapBtn;
        }
      } else if (role === "babka" && typeof LabRules !== "undefined" && typeof MestoLaboratorium !== "undefined") {
        if (MestoLaboratorium.isUnlocked(curState)) {
          const hasNote = Boolean(LabRules.readGrandmaNote(p));
          const btn = el("button", hasNote ? t.babkaEditLab : t.babkaOpenLab, "stavba-akcia hlavne");
          btn.type = "button";
          btn.dataset.storyOpenLab = "babka";
          btn.addEventListener("click", () => { box.close(); MestoLaboratorium.open("density", "mixtures", "babka"); });
          out.ctaBtn = btn;
        } else {
          const tip = el("p", t.babkaLabTeaser, "obyvatel-poznamka");
          tip.dataset.storyLabTeaser = "babka";
          out.teaser = tip;
        }
      } else if (role === "kapitan" && typeof LabRules !== "undefined" && typeof MestoLaboratorium !== "undefined") {
        if (MestoLaboratorium.isUnlocked(curState)) {
          const hasLog = Boolean(LabRules.readCaptainLog(p));
          const btn = el("button", hasLog ? t.kapitanEditLab : t.kapitanOpenLab, "stavba-akcia hlavne");
          btn.type = "button";
          btn.dataset.storyOpenLab = "kapitan";
          btn.addEventListener("click", () => { box.close(); MestoLaboratorium.open("observatory", "moon", "kapitan"); });
          out.ctaBtn = btn;
        } else {
          const tip = el("p", t.kapitanLabTeaser, "obyvatel-poznamka");
          tip.dataset.storyLabTeaser = "kapitan";
          out.teaser = tip;
        }
      }
      return out;
    }

    if (hasCompletedToday(state.priebeh, role, day)) {
      stage = "result";
      syncStep(STEPS_PER_STORY);
      const b = completedTodayBridge(state);
      const backBtn = el("button", t.back, "stavba-akcia" + (b.ctaBtn ? "" : " hlavne"));
      backBtn.type = "button";
      backBtn.addEventListener("click", () => box.close());
      const nodes = [progressStrip(STEPS_PER_STORY), el("p", t.doneToday)];
      if (b.card) nodes.push(b.card);
      if (b.teaser) nodes.push(b.teaser);
      if (b.ctaBtn) {
        const actions = el("div", null, "obyvatel-volby");
        actions.append(b.ctaBtn);
        if (b.extraBtn) actions.append(b.extraBtn);
        actions.append(backBtn);
        nodes.push(actions);
      } else {
        nodes.push(backBtn);
      }
      host.replaceChildren(...nodes);
    } else {
      const done = stepOf(state.priebeh, role, day);
      syncStep(done);
      const introText = introFor(role, code, done);
      const intro = el("p", introText, "obyvatel-uvod");
      const introNode = typeof MestoHlas !== "undefined" && typeof MestoHlas.attachExplanation === "function"
        ? MestoHlas.attachExplanation(intro, introText, code, code)
        : intro;
      const meta = el("p", t.rewardHint.replace("{n}", FULL_REWARD) + " · " + t.optional, "obyvatel-poznamka");
      const actions = el("div", null, "obyvatel-volby");
      const acceptBtn = el("button", done > 0 ? t.continueBtn : t.help, "stavba-akcia hlavne");
      acceptBtn.type = "button";
      acceptBtn.dataset.ulohaAkcia = "pomoct";
      acceptBtn.addEventListener("click", startQuestion);

      const laterBtn = el("button", done > 0 ? t.laterSaved : t.later, "stavba-akcia obyvatel-neskor");
      laterBtn.type = "button";
      laterBtn.dataset.ulohaAkcia = "neskor";
      laterBtn.addEventListener("click", finishDismiss);

      actions.append(acceptBtn, laterBtn);
      const offerNodes = [progressStrip(done), introNode];
      const savedCard = offerSouvenirCard(state);
      if (savedCard) offerNodes.push(savedCard);
      offerNodes.push(meta, actions);
      host.replaceChildren(...offerNodes);
    }

    activeDialog = box;
    document.body.append(box);
    box.showModal();
    return true;
  }

  function bind(r, w, onChange = null) {
    readState = r;
    writeState = w;
    onStatusChange = onChange;
  }

  function resetSession() {
    dismissed.clear();
    notifyChange();
  }

  return {
    ROLES,
    STEPS_PER_STORY,
    FULL_REWARD,
    PARTIAL_REWARD,
    CAPTAIN_WORLD,
    bind,
    open,
    dismiss,
    resetSession,
    availableRoles,
    isAvailable,
    hasCompletedToday,
    stepOf,
    storyCount,
    applyCompletion,
    titleFor,
    textFor,
  };
})();
