"use strict";

function pocetMinci(n, lang) {
  const number = Math.abs(n);
  if (Object.hasOwn(jazykovyStlpec,lang)) {
    const value=(n<0?"−":"")+number.toLocaleString(lang);
    if (lang==="zh-Hans") return value+"枚金币";
    if (lang==="ja") return value+"コイン";
    if (lang==="hi") return value+(number===1?" सिक्का":" सिक्के");
    if (lang==="de") return value+(number===1?" Münze":" Münzen");
    const form = new Intl.PluralRules("ru").select(number);
    return value+" "+({one:"монета",few:"монеты",many:"монет",other:"монеты"}[form]);
  }
  const text = number.toLocaleString(lang === "en" ? "en-GB" : "sk-SK", {useGrouping:true});
  const unit = lang === "en" ? (number === 1 ? "coin" : "coins")
    : !Number.isInteger(number) ? "mince" : number === 1 ? "minca" : number >= 2 && number <= 4 ? "mince" : "mincí";
  return (n < 0 ? "−" : "") + text + " " + unit;
}

function textOdmeny(priebeh, rules, lang) {
  const en = lang !== "sk";
  const label = text=>lokalizovat(lang,text);
  const day = priebeh.denneOdmeny;
  const today = day && day.datum >= miestnyDatum() ? day : {mince:0, kroky:0};
  const left = Math.max(0, rules.stropMinci - today.mince);
  const stepAvailable = today.kroky < rules.stropKrokov;
  const step = 25 + MestoStavba.landBonus(MestoStavba.city(priebeh));
  const coins = n => pocetMinci(n, lang);
  if (left === 0) {
    const coinMsg = en ? label("Daily limit reached ({coins}). No more coins earned or lost here today.").replace("{coins}",coins(rules.stropMinci))
      : `Dosiahol si denný limit (${coins(rules.stropMinci)}). Pri ďalších otázkach dnes mince nezískaš ani nestratíš.`;
    const stepMsg = stepAvailable
      ? (en ? label("Building steps still count without coins (daily limit)") : "Stavebné kroky sa počítajú aj bez mincí (denný limit)")
      : (en ? label("Daily building step limit reached") : "Dnes si získal všetky stavebné kroky");
    return coinMsg + " · " + stepMsg;
  }
  const correct = Math.min(left, rules.odmena);
  const penalty = Math.min(2, priebeh.mince || 0);
  const parts = [
    (en ? label("Correct")+" +" : "Správne +") + coins(correct),
    penalty ? (en ? label("Mistake")+" " : "Chyba ") + coins(-penalty) : (en ? label("Mistakes cost nothing") : "Pri chybe nič nestratíš")
  ];
  if (stepAvailable) {
    const stepCoins = Math.min(step, left - correct);
    if (stepCoins > 0) {
      parts.push((en ? label("Building step")+" +" : "Stavebný krok +") + coins(stepCoins));
    } else {
      parts.push(en ? label("Building steps still count without coins (daily limit)")
                    : "Stavebné kroky sa počítajú aj bez mincí (denný limit)");
    }
  } else {
    parts.push(en ? label("Daily building step limit reached") : "Dnes si získal všetky stavebné kroky");
  }
  if (left < rules.odmena + (stepAvailable ? step : 0)) {
    parts.push(en ? label("Left before the daily limit")+" · "+coins(left) : `Do denného limitu zostáva · ${coins(left)}`);
  }
  return parts.join(" · ");
}

const textyLimitu = {
  sk: {
    reachedBoth: "🛑 Dnešný stavebný limit ({steps}/{steps}) aj limit mincí ({coins}) sú naplnené! V stavaní a zbieraní mincí pokračuj zajtra. Dnes si môžeš ďalej precvičovať otázky, zbierať bonusy alebo hrať minihry.",
    reachedStep: "🛑 Dnešný stavebný limit je naplnený ({steps}/{steps})! Počítadlo stavby sa na dnes zastavilo — v stavaní pokračuj zajtra. Mince, bonusy a minihry dnes stále fungujú.",
    reachedCoin: "🪙 Dnešný limit mincí je naplnený ({coins})! Dnes už za otázky mince nepribúdajú ani sa neodpočítavajú, ale stavebné kroky sa stále počítajú.",
    bannerBoth: "🛑 Denný limit stavby ({steps}/{steps}) aj mincí ({coins}) je na dnes naplnený — pokračuj zajtra.",
    bannerStep: "🛑 Dnešný stavebný limit ({steps}/{steps}) je naplnený — počítadlo stavby pokračuje zajtra. Mince a bonusy fungujú ďalej.",
    bannerCoin: "🪙 Dnešný limit mincí ({coins}) je naplnený — stavebné kroky sa stále počítajú.",
    strip: "🛑 Dnešný stavebný limit ({steps}/{steps}) je naplnený — stavanie pokračuje zajtra. Otázky a minihry fungujú ďalej.",
    briefStep: "🛑 Denný stavebný limit ({steps}/{steps}) — stavba pokračuje zajtra.",
    briefCoin: "🪙 Denný limit mincí ({coins}) — mince za otázky sa dnes nepripočítavajú.",
  },
  en: {
    reachedBoth: "🛑 Today’s building limit ({steps}/{steps}) and coin limit ({coins}) are both full! Continue building and earning coins tomorrow. You can still practise questions, earn bonuses and play minigames today.",
    reachedStep: "🛑 Today’s building limit is full ({steps}/{steps})! The building counter is paused for today — continue building tomorrow. Coins, bonuses and minigames still work today.",
    reachedCoin: "🪙 Today’s coin limit is full ({coins})! Questions won’t add or remove coins today, but building steps still count.",
    bannerBoth: "🛑 Daily building ({steps}/{steps}) and coin ({coins}) limits are full for today — continue tomorrow.",
    bannerStep: "🛑 Today’s building limit ({steps}/{steps}) is full — the building counter resumes tomorrow. Coins and bonuses still work.",
    bannerCoin: "🪙 Today’s coin limit ({coins}) is full — building steps still count.",
    strip: "🛑 Today’s building limit ({steps}/{steps}) is full — building continues tomorrow. Questions and minigames still work.",
    briefStep: "🛑 Daily building limit ({steps}/{steps}) — building resumes tomorrow.",
    briefCoin: "🪙 Daily coin limit ({coins}) — no more coins from questions today.",
  },
  de: {
    reachedBoth: "🛑 Das heutige Baulimit ({steps}/{steps}) und das Münzlimit ({coins}) sind voll! Baue und sammle morgen weiter. Fragen üben, Boni holen und Minispiele spielen geht heute trotzdem.",
    reachedStep: "🛑 Das heutige Baulimit ist voll ({steps}/{steps})! Der Bauzähler pausiert für heute — baue morgen weiter. Münzen, Boni und Minispiele funktionieren heute weiter.",
    reachedCoin: "🪙 Das heutige Münzlimit ist voll ({coins})! Bei Fragen bekommst oder verlierst du heute keine Münzen mehr, aber Bauschritte zählen weiter.",
    bannerBoth: "🛑 Tägliches Baulimit ({steps}/{steps}) und Münzlimit ({coins}) sind für heute voll — weiter geht’s morgen.",
    bannerStep: "🛑 Das heutige Baulimit ({steps}/{steps}) ist voll — der Bauzähler läuft morgen weiter. Münzen und Boni funktionieren weiter.",
    bannerCoin: "🪙 Das heutige Münzlimit ({coins}) ist voll — Bauschritte zählen weiter.",
    strip: "🛑 Das heutige Baulimit ({steps}/{steps}) ist voll — Bauen geht morgen weiter. Fragen und Minispiele funktionieren weiter.",
    briefStep: "🛑 Tägliches Baulimit ({steps}/{steps}) — Bauen geht morgen weiter.",
    briefCoin: "🪙 Tägliches Münzlimit ({coins}) — heute keine weiteren Münzen aus Fragen.",
  },
  ru: {
    reachedBoth: "🛑 Дневной лимит строительства ({steps}/{steps}) и лимит монет ({coins}) заполнены! Продолжай строить и собирать монеты завтра. Сегодня можно дальше тренироваться, получать бонусы и играть в мини-игры.",
    reachedStep: "🛑 Дневной лимит строительства заполнен ({steps}/{steps})! Счётчик стройки на сегодня остановился — продолжай строить завтра. Монеты, бонусы и мини-игры сегодня работают.",
    reachedCoin: "🪙 Дневной лимит монет заполнен ({coins})! Сегодня монеты за вопросы не прибавляются и не снимаются, но шаги строительства всё ещё засчитываются.",
    bannerBoth: "🛑 Дневной лимит стройки ({steps}/{steps}) и монет ({coins}) на сегодня заполнен — продолжай завтра.",
    bannerStep: "🛑 Дневной лимит стройки ({steps}/{steps}) заполнен — счётчик продолжится завтра. Монеты и бонусы работают.",
    bannerCoin: "🪙 Дневной лимит монет ({coins}) заполнен — шаги строительства всё ещё засчитываются.",
    strip: "🛑 Дневной лимит стройки ({steps}/{steps}) заполнен — строительство продолжится завтра. Вопросы и мини-игры работают.",
    briefStep: "🛑 Дневной лимит стройки ({steps}/{steps}) — продолжим завтра.",
    briefCoin: "🪙 Дневной лимит монет ({coins}) — сегодня монеты за вопросы не начисляются.",
  },
  "zh-Hans": {
    reachedBoth: "🛑 今天的建造上限（{steps}/{steps}）和金币上限（{coins}）都已满！明天继续建造和赚金币吧。今天仍可继续练习题目、领奖励和玩小游戏。",
    reachedStep: "🛑 今天的建造上限已满（{steps}/{steps}）！建造进度条今天先停在这里——明天继续建造吧。今天金币、奖励和小游戏仍可正常使用。",
    reachedCoin: "🪙 今天的金币上限已满（{coins}）！今天答题不再增减金币，但建造步数仍会继续累计。",
    bannerBoth: "🛑 今天的建造上限（{steps}/{steps}）和金币上限（{coins}）已满——明天继续。",
    bannerStep: "🛑 今天的建造上限（{steps}/{steps}）已满——建造进度明天继续，金币和奖励照常。",
    bannerCoin: "🪙 今天的金币上限（{coins}）已满——建造步数仍会继续累计。",
    strip: "🛑 今天的建造上限（{steps}/{steps}）已满——明天继续建造。答题和小游戏照常。",
    briefStep: "🛑 今日建造上限（{steps}/{steps}）——明天继续。",
    briefCoin: "🪙 今日金币上限（{coins}）——今天答题不再加金币。",
  },
  ja: {
    reachedBoth: "🛑 今日のけんせつ上限（{steps}/{steps}）とコイン上限（{coins}）がいっぱいになりました！また明日つづけよう。今日もれんしゅうやボーナス、ミニゲームは遊べるよ。",
    reachedStep: "🛑 今日のけんせつ上限がいっぱいになりました（{steps}/{steps}）！けんせつカウンターは今日はここまで。また明日つづけよう。コインやボーナス、ミニゲームは今日も使えるよ。",
    reachedCoin: "🪙 今日のコイン上限がいっぱいになりました（{coins}）！今日は問題でコインが増えたり減ったりしませんが、けんせつステップはちゃんと増えるよ。",
    bannerBoth: "🛑 今日のけんせつ上限（{steps}/{steps}）とコイン上限（{coins}）がいっぱいです——また明日つづけよう。",
    bannerStep: "🛑 今日のけんせつ上限（{steps}/{steps}）がいっぱいです——けんせつはまた明日。コインとボーナスは今日も使えるよ。",
    bannerCoin: "🪙 今日のコイン上限（{coins}）がいっぱいです——けんせつステップはちゃんと増えるよ。",
    strip: "🛑 今日のけんせつ上限（{steps}/{steps}）がいっぱいです——けんせつはまた明日。問題やミニゲームは遊べるよ。",
    briefStep: "🛑 今日のけんせつ上限（{steps}/{steps}）——また明日つづけよう。",
    briefCoin: "🪙 今日のコイン上限（{coins}）——今日は問題でコインは増えません。",
  },
  hi: {
    reachedBoth: "🛑 आज की निर्माण सीमा ({steps}/{steps}) और सिक्कों की सीमा ({coins}) दोनों पूरी हो गई हैं! कल फिर से बनाना और सिक्के कमाना जारी रखो। आज भी सवालों का अभ्यास, बोनस और मिनी-गेम खेल सकते हो।",
    reachedStep: "🛑 आज की निर्माण सीमा पूरी हो गई है ({steps}/{steps})! निर्माण काउंटर आज के लिए रुक गया है — कल आगे बनाना। आज सिक्के, बोनस और मिनी-गेम अभी भी चलते रहेंगे।",
    reachedCoin: "🪙 आज के सिक्कों की सीमा पूरी हो गई है ({coins})! आज सवालों से सिक्के न जुड़ेंगे न घटेंगे, लेकिन निर्माण कदम अब भी गिने जाएँगे।",
    bannerBoth: "🛑 आज की निर्माण ({steps}/{steps}) और सिक्का ({coins}) सीमा पूरी हो गई है — कल जारी रखो।",
    bannerStep: "🛑 आज की निर्माण सीमा ({steps}/{steps}) पूरी हो गई है — निर्माण कल आगे बढ़ेगा। सिक्के और बोनस अभी भी चालू हैं।",
    bannerCoin: "🪙 आज के सिक्कों की सीमा ({coins}) पूरी हो गई है — निर्माण कदम अब भी गिने जाएँगे।",
    strip: "🛑 आज की निर्माण सीमा ({steps}/{steps}) पूरी हो गई है — निर्माण कल जारी रहेगा। सवाल और मिनी-गेम चलते रहेंगे।",
    briefStep: "🛑 दैनिक निर्माण सीमा ({steps}/{steps}) — निर्माण कल जारी रहेगा।",
    briefCoin: "🪙 दैनिक सिक्का सीमा ({coins}) — आज सवालों से सिक्के नहीं जुड़ेंगे।",
  },
};

function oznamLimitu(priebeh, rules, code, opts = {}) {
  const t = textyLimitu[code] || textyLimitu.en;
  const day = priebeh?.denneOdmeny;
  const today = day && day.datum >= miestnyDatum() ? day : { mince: 0, kroky: 0 };
  const stepLimit = today.kroky >= rules.stropKrokov;
  const coinLimit = today.mince >= rules.stropMinci;
  const fmt = (s) => s.replaceAll("{steps}", String(rules.stropKrokov)).replaceAll("{coins}", pocetMinci(rules.stropMinci, code));
  const hitStep = Boolean(opts.limitKrokovNovy);
  const hitCoin = Boolean(opts.limitMinciNovy);
  const reached = hitStep && (hitCoin || coinLimit) || hitCoin && stepLimit
    ? fmt(t.reachedBoth)
    : hitStep
      ? fmt(t.reachedStep)
      : hitCoin
        ? fmt(t.reachedCoin)
        : "";
  const banner = stepLimit && coinLimit
    ? fmt(t.bannerBoth)
    : stepLimit
      ? fmt(t.bannerStep)
      : coinLimit
        ? fmt(t.bannerCoin)
        : "";
  const strip = stepLimit ? fmt(t.strip) : "";
  const brief = stepLimit ? fmt(t.briefStep) : coinLimit ? fmt(t.briefCoin) : "";
  return { stepLimit, coinLimit, reached, banner, strip, brief };
}

function podmienkaChemie(state, detail, unfinished) {
  if (!unfinished || MestoPredmety.settings(state).rocnik >= 5) return detail;
  return detail + " · " + hernyText(state.nastavenia,"Chémia sa začína v 5. ročníku.","Chemistry starts in grade 5.");
}

const matematickeRozhranie=new Map();
function prekladyMatematiky(code){
  if(matematickeRozhranie.has(code))return matematickeRozhranie.get(code);
  const texts={};
  for(const [key,value] of Object.entries(textyEn)){
    if(typeof value==="string")texts[key]=lokalizovat(code,value);
  }
  texts.koniecSkusky=(score,level)=>lokalizovat(code,"Test score {a}/10. Mathematics level {b}.").replace("{a}",score).replace("{b}",level);
  texts.ponukaUrovne=level=>lokalizovat(code,"Would you like to try level {n}?").replace("{n}",level);
  matematickeRozhranie.set(code,texts);
  return texts;
}
