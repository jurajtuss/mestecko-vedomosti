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

function textOdmeny(priebeh, rules, lang, mimoStropu = false) {
  const en = lang !== "sk";
  const label = text=>lokalizovat(lang,text);
  const day = priebeh.denneOdmeny;
  const today = day && day.datum >= miestnyDatum() ? day : {mince:0, kroky:0};
  // K26: "Earn more coins" pays double and ignores the daily coin cap.
  const left = mimoStropu ? Infinity : Math.max(0, rules.stropMinci - today.mince);
  const stepAvailable = today.kroky < rules.stropKrokov;
  const step = 25 + MestoStavba.landBonus(MestoStavba.city(priebeh));
  const coins = n => pocetMinci(n, lang);
  if (left === 0) {
    return en ? label("Daily limit reached ({coins}). No more coins earned or lost here today.").replace("{coins}",coins(rules.stropMinci))
      : `Denný limit ${coins(rules.stropMinci)} je plný. Pri ďalších otázkach dnes mince nezískaš ani nestratíš.`;
  }
  const correct = Math.min(left, rules.odmena * (mimoStropu ? 2 : 1));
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
