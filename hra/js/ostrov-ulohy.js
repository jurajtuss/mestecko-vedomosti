"use strict";

/**
 * H07 · Úlohy obyvateľov — Voluntary resident helper tasks:
 *  - Pekár (Baker): 1 verified grade-matched maths calculation task while strolling by day.
 *  - Kapitán (Captain): 1 verified grade-matched science/logic cargo task at the completed harbour.
 *
 * Strictly voluntary (declining never penalises or blocks regular play), uses the verified
 * Vlna 4 MestoMix + MestoHistoria question pool across all 7 languages, respects v7 + Web Locks
 * and the 800-coin daily cap, never mutates pending construction/bonus/exam slots, and adds
 * +0.00 MiB bitmap RAM.
 */
const MestoUlohyObyvatelov = (() => {
  const ROLES = Object.freeze(["pekar", "kapitan"]);
  const FULL_REWARD = 15;
  const PARTIAL_REWARD = 8;
  const CAPTAIN_WORLD = Object.freeze([2006, 704]);

  const COPY = {
    sk: {
      pekarName: "Pekár",
      pekarTitle: "Pomoc pekárovi",
      pekarIntro: "Pekár potrebuje pomôcť s jedným výpočtom v pekárni. Chceš mu pomôcť?",
      kapitanName: "Kapitán",
      kapitanTitle: "Pomoc kapitánovi",
      kapitanIntro: "Kapitán potrebuje pomôcť s nákladom v prístave. Chceš mu pomôcť?",
      optional: "Dobrovoľná úloha · bez pokuty",
      rewardHint: "Odmena za správnu odpoveď: +{n} mincí",
      help: "Pomôcť",
      later: "Neskôr",
      back: "Späť do mesta",
      close: "Zavrieť",
      thanksCoins: "Ďakujem za pomoc! Získavaš +{n} mincí.",
      thanksCap: "Ďakujem za pomoc! Dnešný denný limit mincí je už naplnený.",
      reachedCap: "Dosiahol si dnešný limit mincí — ďalšie mince pribudnú zajtra.",
      partialCoins: "Skoro presne! Za snahu získavaš +{n} mincí.",
      wrongThanks: "Nevadí, ďakujem za snahu! Nabudúce to vyjde.",
      doneToday: "Dnes si už pomohol. Zastav sa zas zajtra!",
      empty: "Pre tvoj ročník teraz nie je dostupná otázka.",
      correctOne: "Správna odpoveď",
      correctTwo: "Správne odpovede",
    },
    en: {
      pekarName: "Baker",
      pekarTitle: "Help the baker",
      pekarIntro: "The baker needs help with one calculation at the bakery. Would you like to help?",
      kapitanName: "Captain",
      kapitanTitle: "Help the captain",
      kapitanIntro: "The captain needs help with cargo at the harbour. Would you like to help?",
      optional: "Optional task · no penalty",
      rewardHint: "Reward for a right answer: +{n} coins",
      help: "Help",
      later: "Later",
      back: "Back to town",
      close: "Close",
      thanksCoins: "Thanks for helping! You earned +{n} coins.",
      thanksCap: "Thanks for helping! Today's daily coin limit is already full.",
      reachedCap: "You reached today's coin limit — more coins will come tomorrow.",
      partialCoins: "Almost there! You earned +{n} coins for trying.",
      wrongThanks: "No worries, thanks for trying! You'll get it next time.",
      doneToday: "You already helped today. Come back tomorrow!",
      empty: "No question is available for your grade right now.",
      correctOne: "Correct answer",
      correctTwo: "Correct answers",
    },
    de: {
      pekarName: "Bäcker",
      pekarTitle: "Dem Bäcker helfen",
      pekarIntro: "Der Bäcker braucht Hilfe bei einer Rechnung in der Bäckerei. Möchtest du helfen?",
      kapitanName: "Kapitän",
      kapitanTitle: "Dem Kapitän helfen",
      kapitanIntro: "Der Kapitän braucht Hilfe mit der Fracht im Hafen. Möchtest du helfen?",
      optional: "Freiwillige Aufgabe · ohne Abzug",
      rewardHint: "Belohnung für eine richtige Antwort: +{n} Münzen",
      help: "Helfen",
      later: "Später",
      back: "Zurück in die Stadt",
      close: "Schließen",
      thanksCoins: "Danke für deine Hilfe! Du bekommst +{n} Münzen.",
      thanksCap: "Danke für deine Hilfe! Das heutige Münzlimit ist bereits erreicht.",
      reachedCap: "Du hast das heutige Münzlimit erreicht — morgen gibt es wieder neue Münzen.",
      partialCoins: "Fast richtig! Für deinen Versuch bekommst du +{n} Münzen.",
      wrongThanks: "Kein Problem, danke für deinen Versuch! Beim nächsten Mal klappt es.",
      doneToday: "Du hast heute schon geholfen. Komm morgen wieder!",
      empty: "Für deine Klassenstufe ist gerade keine Frage verfügbar.",
      correctOne: "Richtige Antwort",
      correctTwo: "Richtige Antworten",
    },
    ru: {
      pekarName: "Пекарь",
      pekarTitle: "Помочь пекарю",
      pekarIntro: "Пекарю нужна помощь с одним расчётом в пекарне. Хочешь помочь?",
      kapitanName: "Капитан",
      kapitanTitle: "Помочь капитану",
      kapitanIntro: "Капитану нужна помощь с грузом в порту. Хочешь помочь?",
      optional: "Добровольное задание · без штрафа",
      rewardHint: "Награда за верный ответ: +{n} монет",
      help: "Помочь",
      later: "Позже",
      back: "Назад в город",
      close: "Закрыть",
      thanksCoins: "Спасибо за помощь! Ты получаешь +{n} монет.",
      thanksCap: "Спасибо за помощь! Дневной лимит монет на сегодня уже заполнен.",
      reachedCap: "Ты достиг дневного лимита монет — новые монеты появятся завтра.",
      partialCoins: "Почти верно! За старание ты получаешь +{n} монет.",
      wrongThanks: "Ничего страшного, спасибо за попытку! В следующий раз получится.",
      doneToday: "Сегодня ты уже помог. Загляни снова завтра!",
      empty: "Для твоего класса сейчас нет доступного вопроса.",
      correctOne: "Верный ответ",
      correctTwo: "Верные ответы",
    },
    "zh-Hans": {
      pekarName: "面包师",
      pekarTitle: "帮助面包师",
      pekarIntro: "面包师在面包店需要帮忙算一道题。你愿意帮忙吗？",
      kapitanName: "船长",
      kapitanTitle: "帮助船长",
      kapitanIntro: "船长在港口需要帮忙核对货物。你愿意帮忙吗？",
      optional: "自愿任务 · 答错不扣分",
      rewardHint: "答对奖励：+{n} 金币",
      help: "帮忙",
      later: "以后再说",
      back: "返回小镇",
      close: "关闭",
      thanksCoins: "谢谢你的帮忙！获得 +{n} 金币。",
      thanksCap: "谢谢你的帮忙！今天的金币上限已满。",
      reachedCap: "你已达到今天的金币上限——明天可以继续获得金币。",
      partialCoins: "差一点就对了！感谢尝试，获得 +{n} 金币。",
      wrongThanks: "没关系，谢谢你的尝试！下次一定行。",
      doneToday: "今天你已经帮过忙了，明天再来吧！",
      empty: "你所在的年级暂时没有可用的题目。",
      correctOne: "正确答案",
      correctTwo: "正确答案",
    },
    ja: {
      pekarName: "パン屋さん",
      pekarTitle: "パン屋さんを手伝う",
      pekarIntro: "パン屋さんが計算を1つ手伝ってほしいと言っています。手伝いますか？",
      kapitanName: "船長",
      kapitanTitle: "船長を手伝う",
      kapitanIntro: "船長が港の荷物の確認を手伝ってほしいと言っています。手伝いますか？",
      optional: "自由なお願い · まちがえても減点なし",
      rewardHint: "せいかいのほうしゅう：+{n} コイン",
      help: "手伝う",
      later: "あとで",
      back: "町にもどる",
      close: "とじる",
      thanksCoins: "手伝ってくれてありがとう！+{n} コインもらいました。",
      thanksCap: "手伝ってくれてありがとう！今日のコイン上限はいっぱいです。",
      reachedCap: "今日のコイン上限にたっしました — また明日コインがもらえるよ。",
      partialCoins: "おしい！がんばったお礼に +{n} コインもらいました。",
      wrongThanks: "だいじょうぶ、チャレンジありがとう！つぎはきっとできるよ。",
      doneToday: "今日はもう手伝ったよ。また明日来てね！",
      empty: "今の学年で出せる問題が今はありません。",
      correctOne: "せいかい",
      correctTwo: "せいかい",
    },
    hi: {
      pekarName: "बेकर",
      pekarTitle: "बेकर की मदद करें",
      pekarIntro: "बेकर को बेकरी में एक हिसाब में मदद चाहिए। क्या आप मदद करना चाहेंगे?",
      kapitanName: "कप्तान",
      kapitanTitle: "कप्तान की मदद करें",
      kapitanIntro: "कप्तान को बंदरगाह पर माल के हिसाब में मदद चाहिए। क्या आप मदद करना चाहेंगे?",
      optional: "स्वैच्छिक काम · कोई कटौती नहीं",
      rewardHint: "सही उत्तर का इनाम: +{n} सिक्के",
      help: "मदद करें",
      later: "बाद में",
      back: "शहर वापस जाएँ",
      close: "बंद करें",
      thanksCoins: "मदद के लिए धन्यवाद! आपको +{n} सिक्के मिले।",
      thanksCap: "मदद के लिए धन्यवाद! आज के सिक्कों की सीमा पूरी हो चुकी है।",
      reachedCap: "आप आज के सिक्कों की सीमा तक पहुँच गए — और सिक्के कल मिलेंगे।",
      partialCoins: "लगभग सही! कोशिश के लिए आपको +{n} सिक्के मिले।",
      wrongThanks: "कोई बात नहीं, कोशिश के लिए धन्यवाद! अगली बार ज़रूर सही होगा।",
      doneToday: "आज आप पहले ही मदद कर चुके हैं। कल फिर आइए!",
      empty: "आपकी कक्षा के लिए अभी कोई प्रश्न उपलब्ध नहीं है।",
      correctOne: "सही उत्तर",
      correctTwo: "सही उत्तर",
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

  function hasCompletedToday(priebeh, role, day = currentDay()) {
    const rec = priebeh?.ulohyObyvatelov;
    if (!rec || typeof rec !== "object" || typeof rec.datum !== "string") return false;
    // Mirror PortGame clock-rollback protection: never reopen an earlier date.
    if (rec.datum > day) return true;
    return rec.datum === day && Boolean(rec[role]);
  }

  function harbourReady(priebeh) {
    return priebeh?.vystavba?.land?.some(a => a.id === "pristav" && a.progress === 12) === true;
  }

  function availableRoles(state = readState?.(), day = currentDay()) {
    if (!state || state.nastavenia?.vek == null) return [];
    const p = state.priebeh;
    if (!p || p.prvyDom != null) return [];
    const roles = [];
    if (!dismissed.has("pekar") && !hasCompletedToday(p, "pekar", day)) roles.push("pekar");
    if (harbourReady(p) && !dismissed.has("kapitan") && !hasCompletedToday(p, "kapitan", day)) roles.push("kapitan");
    return roles;
  }

  function isAvailable(role, state = readState?.(), day = currentDay()) {
    return ROLES.includes(role) && availableRoles(state, day).includes(role);
  }

  function titleFor(role, code) {
    const t = textFor(code);
    return role === "kapitan" ? t.kapitanTitle : t.pekarTitle;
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
    const prefs = conf.rocnik >= 5
      ? ["fyzika", "chemia", "logika", "matematika"]
      : ["prirodoveda", "logika", "matematika"];
    const eligible = prefs.filter(id => offered.includes(id));
    if (!eligible.length) return offered;
    const daySeed = [...currentDay()].reduce((a, ch) => a + ch.charCodeAt(0), 0);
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
    if (!ROLES.includes(role) || !priebeh || priebeh.prvyDom != null) return null;
    if (role === "kapitan" && !harbourReady(priebeh)) return null;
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

    const prev = priebeh.ulohyObyvatelov && priebeh.ulohyObyvatelov.datum === day
      ? { ...priebeh.ulohyObyvatelov }
      : { datum: day };
    prev[role] = true;

    const next = {
      ...priebeh,
      mince: (priebeh.mince || 0) + paid,
      denneOdmeny: { ...daily, mince: (daily.mince || 0) + paid },
      ulohyObyvatelov: prev,
    };
    return { priebeh: next, paid, hitCap };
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
    if (!state || state.nastavenia?.vek == null || state.priebeh?.prvyDom != null) return false;
    if (role === "kapitan" && !harbourReady(state.priebeh)) return false;

    const conf = MestoPredmety.settings(state);
    const code = kodRozhrania(conf);
    const t = textFor(code);
    const day = currentDay();

    const box = el("dialog", null, "predmet-trening obyvatel-uloha");
    box.lang = code;
    box.dataset.role = role;
    const title = role === "kapitan" ? t.kapitanTitle : t.pekarTitle;
    box.setAttribute("aria-label", title);

    const head = el("header", null, "obyvatel-hlava");
    const badge = el("span", role === "kapitan" ? "⚓" : "🥖", "obyvatel-znak");
    badge.setAttribute("aria-hidden", "true");
    const heading = el("h2", title);
    const closeX = el("button", "×", "zavri");
    closeX.type = "button";
    closeX.setAttribute("aria-label", t.close);
    head.append(badge, heading, closeX);

    const host = el("section", null, "ucebna-uloha");
    box.append(head, host);

    let stage = "offer"; // offer | question | result
    let activeTask = null;

    function stillMatches(cur) {
      if (!cur || !box.open) return false;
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
        const doneBtn = el("button", t.back, "stavba-akcia hlavne");
        doneBtn.type = "button";
        doneBtn.addEventListener("click", () => box.close());
        host.replaceChildren(el("p", t.doneToday), doneBtn);
        return;
      }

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
      const cancelBtn = el("button", t.later, "stavba-akcia obyvatel-neskor");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", () => box.close());

      const diag = typeof MestoDiagramy !== "undefined"
        ? MestoDiagramy.create(key, promptText, subject)
        : null;
      host.replaceChildren(...(diag ? [promptNode, diag, answers, cancelBtn] : [promptNode, answers, cancelBtn]));
      box.scrollTop = 0;
      answers.inert = true;

      let graded = false;
      MestoOdpovede.render(answers, q, conf.jazyk, "resident/" + token, async value => {
        if (graded || !answers.isConnected || answers.inert) return;
        const latest = readState();
        if (!stillMatches(latest)) return;
        const credit = MestoOdpovede.grade(q, value);
        if (credit == null) return;
        if (typeof MestoHlas !== "undefined") MestoHlas.stop();
        graded = true;
        stage = "result";
        activeTask = null;
        if (typeof MestoOdpovede.sound === "function") MestoOdpovede.sound(credit);
        const odmenaInfo = typeof MestoOdmena !== "undefined"
          ? MestoOdmena.recordAndPlay({
            token: "resident/" + token,
            correct: credit === 1,
            partial: credit === 0.5,
            lang: code,
            soundEnabled: Boolean(window.MestoZvukStav?.()),
          })
          : null;

        let paid = 0;
        let saved = false;
        let hitCap = false;
        if (credit > 0) {
          let applied = false;
          const ok = await writeState(st => {
            const res = applyCompletion(st.priebeh, role, credit, currentDay());
            if (!res) return null;
            paid = res.paid;
            hitCap = Boolean(res.hitCap);
            applied = true;
            return res.priebeh;
          });
          saved = Boolean(ok && applied);
          if (!saved) { paid = 0; hitCap = false; }
        } else {
          dismiss(role);
        }

        const capTail = hitCap ? " " + t.reachedCap : "";
        const statusLine = credit === 1
          ? (saved ? (paid > 0 ? t.thanksCoins.replace("{n}", paid) + capTail : t.thanksCap) : t.doneToday)
          : credit === 0.5
            ? (saved ? (paid > 0 ? t.partialCoins.replace("{n}", paid) + capTail : t.thanksCap) : t.doneToday)
            : t.wrongThanks;

        const prefix = credit === 1 ? "✓ " : q.kind === "chyba" ? "" : (credit === 0.5 ? "½ " : "") +
          (q.required === 2 ? t.correctTwo : t.correctOne) + " · ";
        const solText = prefix + MestoOdpovede.solution({ ...q, answers: q.answers.map(display) }, code);

        const banner = el("p", statusLine, "obyvatel-vysledok" + (credit === 1 ? " dobre" : ""));
        banner.setAttribute("role", "status");
        const sol = el("p", solText, "obyvatel-riesenie");
        sol.style.whiteSpace = "pre-line";
        const whyText = display(q.why);
        const why = el("p", whyText, "obyvatel-vysvetlenie");
        const whyNode = whyText && typeof MestoHlas !== "undefined"
          ? MestoHlas.attachExplanation(why, whyText, q.sourceLang || code, code)
          : why;
        const backBtn = el("button", t.back, "stavba-akcia hlavne");
        backBtn.type = "button";
        backBtn.addEventListener("click", () => box.close());

        host.replaceChildren(banner, sol, whyNode, backBtn);
        if (odmenaInfo && typeof MestoOdmena !== "undefined") {
          MestoOdmena.mount(host, banner, odmenaInfo, {
            ozdoby: readState()?.priebeh?.ozdoby,
            lang: code,
            animate: odmenaInfo.fresh,
            compact: true,
          });
          MestoOdmena.consumeFresh("resident/" + token);
        }
        backBtn.focus({ preventScroll: true });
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

    if (hasCompletedToday(state.priebeh, role, day)) {
      stage = "result";
      const backBtn = el("button", t.back, "stavba-akcia hlavne");
      backBtn.type = "button";
      backBtn.addEventListener("click", () => box.close());
      host.replaceChildren(el("p", t.doneToday), backBtn);
    } else {
      const intro = el("p", role === "kapitan" ? t.kapitanIntro : t.pekarIntro, "obyvatel-uvod");
      const meta = el("p", t.rewardHint.replace("{n}", FULL_REWARD) + " · " + t.optional, "obyvatel-poznamka");
      const actions = el("div", null, "obyvatel-volby");
      const acceptBtn = el("button", t.help, "stavba-akcia hlavne");
      acceptBtn.type = "button";
      acceptBtn.dataset.ulohaAkcia = "pomoct";
      acceptBtn.addEventListener("click", startQuestion);

      const laterBtn = el("button", t.later, "stavba-akcia obyvatel-neskor");
      laterBtn.type = "button";
      laterBtn.dataset.ulohaAkcia = "neskor";
      laterBtn.addEventListener("click", finishDismiss);

      actions.append(acceptBtn, laterBtn);
      host.replaceChildren(intro, meta, actions);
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
    applyCompletion,
    titleFor,
    textFor,
  };
})();
