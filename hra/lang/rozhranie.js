"use strict";

function pocetMinci(n, lang) {
  const number = Math.abs(n);
  const text = number.toLocaleString(lang === "en" ? "en-GB" : "sk-SK", {useGrouping:true});
  const unit = lang === "en" ? (number === 1 ? "coin" : "coins")
    : !Number.isInteger(number) ? "mince" : number === 1 ? "minca" : number >= 2 && number <= 4 ? "mince" : "mincí";
  return (n < 0 ? "−" : "") + text + " " + unit;
}

function textOdmeny(priebeh, rules, lang) {
  const en = lang === "en";
  const day = priebeh.denneOdmeny;
  const today = day && day.datum >= miestnyDatum() ? day : {mince:0, kroky:0};
  const left = Math.max(0, rules.stropMinci - today.mince);
  const stepAvailable = today.kroky < rules.stropKrokov;
  const step = 25 + MestoStavba.landBonus(MestoStavba.city(priebeh));
  const coins = n => pocetMinci(n, lang);
  if (left === 0) {
    return en ? `Daily limit reached (${coins(rules.stropMinci)}). No more coins earned or lost here today.`
      : `Denný limit ${coins(rules.stropMinci)} je plný. Pri ďalších otázkach dnes mince nezískaš ani nestratíš.`;
  }
  const correct = Math.min(left, rules.odmena);
  const penalty = Math.min(2, priebeh.mince || 0);
  const parts = [
    (en ? "Correct +" : "Správne +") + coins(correct),
    penalty ? (en ? "Mistake " : "Chyba ") + coins(-penalty) : (en ? "Mistakes cost nothing" : "Pri chybe nič nestratíš")
  ];
  if (stepAvailable) {
    const stepCoins = Math.min(step, left - correct);
    if (stepCoins > 0) {
      parts.push((en ? "Building step +" : "Stavebný krok +") + coins(stepCoins));
    } else {
      parts.push(en ? "Building steps still count without coins (daily limit)"
                    : "Stavebné kroky sa počítajú aj bez mincí (denný limit)");
    }
  } else {
    parts.push(en ? "Daily building step limit reached" : "Dnes si získal všetky stavebné kroky");
  }
  if (left < rules.odmena + (stepAvailable ? step : 0)) {
    parts.push(en ? `Left before the daily limit · ${coins(left)}` : `Do denného limitu zostáva · ${coins(left)}`);
  }
  return parts.join(" · ");
}

function podmienkaChemie(state, detail, unfinished) {
  if (!unfinished || MestoPredmety.settings(state).rocnik >= 5) return detail;
  return detail + (state.nastavenia.jazyk === "en" ? " · Chemistry starts in grade 5." : " · Chémia sa začína v 5. ročníku.");
}
