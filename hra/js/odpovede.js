"use strict";

// K29: ten question kinds. Seven of them are ordinary choices; "chyba", "poskladaj"
// and "slabiky" use tap controls. Row syntax (SK/EN catalogue):
//   [kind] or [kind:3] or [kind:3-5]  followed by  prompt|field1|field2…#explanation
// Tokens are split by "/" when the field contains one, otherwise by whitespace.
const MestoTypyOtazok = (() => {
  const all = ["doplnpismeno","chyba","poskladaj","antonyma","nepatri","text","tvary","slabiky","interpunkcia","prislovie"];
  const tap = ["chyba","poskladaj","slabiky"];
  const tagPattern = /^\[(doplnpismeno|chyba|poskladaj|antonyma|nepatri|text|tvary|slabiky|interpunkcia|prislovie)(?::([1-9])(?:-([1-9]))?)?\]\s*/;
  function tag(row) {
    const m = tagPattern.exec(typeof row === "string" ? row : "");
    return m ? {kind:m[1], from:m[2] ? Number(m[2]) : 0, to:m[2] ? Number(m[3] || m[2]) : 0, length:m[0].length} : null;
  }
  function split(text) {
    const s = String(text).trim();
    return s.includes("/") ? s.split("/").map(x=>x.trim()).filter(Boolean) : s.split(/\s+/).filter(Boolean);
  }
  function strip(token) { return String(token).normalize("NFC").replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu,""); }
  function squash(text) { return String(text).normalize("NFC").replace(/[\s\u200b]+/gu,""); }
  function atoms(word) {
    const s = String(word).trim();
    if (s.includes("/")) return s.split("/").map(x=>x.trim()).filter(Boolean);
    if (typeof Intl !== "undefined" && Intl.Segmenter) return [...new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(s)].map(x=>x.segment);
    return Array.from(s);
  }
  // Fields: prompt, field1, field2. Alternative correct answers are separated by ";" in field2.
  function build(kind, prompt, field1, field2, why) {
    const alt = String(field2).split(";").map(x=>x.trim()).filter(Boolean);
    if (kind === "chyba") return {kind, prompt, tokens:split(field1), answers:[strip(field2)], options:[], why:why || "", required:1};
    if (kind === "poskladaj") {
      const tokens = split(field1);
      return {kind, prompt, tokens, answers:alt.length ? alt : [tokens.join(" ")], options:[], why:why || "", required:1};
    }
    if (kind === "slabiky") return {kind, prompt, tokens:atoms(field1), answers:alt, options:[], why:why || "", required:1};
    return null;
  }
  return {all, tap, tag, split, strip, squash, atoms, build};
})();

const MestoOdpovede = (() => {
  function seed(key) {
    let n = 2166136261;
    for (const c of String(key)) n = Math.imul(n ^ c.charCodeAt(0),16777619);
    return n >>> 0;
  }
  function numberChoices(label, lang, key) {
    const fraction = /^(-?\d+)\/(\d+)$/.exec(label);
    const number = /^([+−-]?(?:\d{1,3}(?:[ ,.\u00a0]\d{3})+|\d+)(?:[.,]\d+)?)(\s*[%°a-zA-Z²³µΩ/]+)?$/u.exec(label);
    if (!fraction && !number) return [];
    const numPart = number ? number[1] : "";
    const usesCommaDecimal = lang === "sk" || lang === "de" || lang === "ru";
    const hasGrouping = Boolean(number && (
      /[ \u00a0]/.test(numPart) ||
      (lang === "de" && /\.\d{3}(?:\b|,)/.test(numPart)) ||
      ((lang === "en" || lang === "ja" || lang === "hi") && /,\d{3}(?:\b|\.)/.test(numPart))
    ));
    let raw = fraction ? fraction[1] : numPart.replace(/[ \u00a0]/g, "").replace("−", "-");
    if (!fraction) {
      if (lang === "de" && hasGrouping) raw = raw.replace(/\.(?=\d{3}(?:\b|,))/g, "");
      else if ((lang === "en" || lang === "ja" || lang === "hi") && hasGrouping) raw = raw.replace(/,(?=\d{3}(?:\b|\.)|$)/g, "");
    }
    const n = Number(raw.replace(",", "."));
    if (!Number.isFinite(n)) return [];
    const precision = (raw.split(/[.,]/)[1] || "").length;
    const step = Math.pow(10, -precision);
    const offsets = [1, -1, 2, -2, 3, -3, 4, 5, 6];
    const start = seed(key) % 4;
    const formatNum = (val) => {
      const fixed = val.toFixed(precision);
      const [intPart, decPart] = fixed.split(".");
      let grouped = intPart;
      if (hasGrouping && lang !== "zh-Hans") {
        const sep = lang === "de" ? "." : (usesCommaDecimal ? " " : ",");
        grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
      }
      const decSep = usesCommaDecimal ? "," : ".";
      return decPart ? grouped + decSep + decPart : grouped;
    };
    return offsets.slice(start).concat(offsets.slice(0, start)).map(offset => {
      const val = Number((n + offset * step).toFixed(precision));
      if (n >= 0 && val < 0) return "";
      if (fraction) return val + "/" + fraction[2];
      return formatNum(val) + (number[2] || "");
    });
  }
  function shuffle(items,key) {
    const rand = nahodaSoSemienkom(seed(key));
    const out = items.slice();
    for (let i=out.length-1;i>0;i--) {
      const j=Math.floor(rand()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function single(text,id,lang) {
    const answers = text.answers;
    const correct = String(answers[0]);
    const norm = x => x.trim().replace(/[−–]/g,"-").normalize("NFC");
    const used = new Set(answers.map(norm));
    const options = [correct];
    const candidates = [...text.options,...(MestoDoplneneVolby[lang+":"+id] || []),...numberChoices(correct,lang,id)];
    for (const v of candidates) {
      if (options.length === 4) break;
      if (!v || used.has(norm(v)) || answers.some(a=>spravnaMatematickaOdpoved(v,a))) continue;
      options.push(v); used.add(norm(v));
    }
    const prompt = text.prompt.replace(/\bWrite\b/g,"Choose").replace(/\bType\b/g,"Choose").replace(/^Napíš(?=\s)/u,"Vyber");
    return {...text,prompt,answers:[correct],options,required:1};
  }
  function typed(text,key) {
    if (text.kind !== "poskladaj") return {...text,required:1,options:[]};
    // A fixed pseudo-random order that never equals the answer when another order exists.
    const answer = MestoTypyOtazok.squash(text.answers[0]);
    let bank = text.tokens.slice();
    for (let n=0; n<12; n++) {
      bank = shuffle(text.tokens,String(key)+"#"+n);
      if (MestoTypyOtazok.squash(bank.join("")) !== answer) break;
    }
    return {...text,required:1,options:[],bank};
  }
  function question(text,id,lang,key) {
    if (MestoTypyOtazok.tap.includes(text.kind)) return typed(text,key);
    const item = text.sourceLang || text.required===2 ? text : single(text,id,lang);
    return {...item,options:shuffle(item.options,key)};
  }
  function math(task,lang,key,grade=9) {
    const answer = lang==="sk" ? task.spravnaOdpoved.replace(".",",") : task.spravnaOdpoved;
    const q={prompt:task.texty[lang].replace(/−/g,"-"),answers:[answer],options:task.volby?.slice() || [],why:task.vysvetlenie?.[lang] || ""};
    if (grade === 1 && !q.options.length && /^\d+$/.test(answer)) {
      const max = task.uroven === 1 ? 10 : 20;
      const n = Number(answer);
      for (let d=1; q.options.length<3; d++) {
        for (const candidate of [n+d,n-d]) {
          if (candidate >= 0 && candidate <= max) q.options.push(String(candidate));
        }
      }
    }
    if (task.dveMoznosti && grade>=5) {
      const n=Number(answer), delta=2+seed(task.idOtazky)%5;
      const plus=(a,b)=>a+" + "+b, minus=(a,b)=>a+" - "+b;
      q.prompt += lang==="sk" ? " Ktoré dva výrazy dávajú tento výsledok?" : " Which two expressions give this result?";
      q.answers=[plus(n-delta,delta),minus(n+delta+1,delta+1)];
      q.options=[...q.answers,minus(n+delta,delta+1),plus(n-delta,delta+2)];
      q.required=2;
    }
    return {...question(q,task.idOtazky,lang,key),displayId:task.idOtazky};
  }
  function gradeTyped(q,value) {
    const T = MestoTypyOtazok;
    if (q.kind === "chyba") {
      if (typeof value !== "string" || !q.tokens.some(t=>T.strip(t) === value)) return null;
      return q.answers.includes(value) ? 1 : 0;
    }
    if (q.kind === "poskladaj") {
      if (!Array.isArray(value) || value.length !== q.tokens.length) return null;
      const left = q.tokens.slice();
      for (const v of value) {
        const i = left.indexOf(v);
        if (i < 0) return null;
        left.splice(i,1);
      }
      const given = T.squash(value.join(""));
      return q.answers.some(a=>T.squash(a) === given) ? 1 : 0;
    }
    if (typeof value !== "string" || value.normalize("NFC").replace(/-/g,"") !== q.tokens.join("").normalize("NFC")) return null;
    return q.answers.some(a=>a.normalize("NFC") === value.normalize("NFC")) ? 1 : 0;
  }
  function grade(q,value) {
    if (MestoTypyOtazok.tap.includes(q.kind)) return gradeTyped(q,value);
    const selected=Array.isArray(value)?value:[value];
    if (!selected.length || selected.length>q.required || new Set(selected).size!==selected.length ||
        selected.some(v=>!q.options.includes(v))) return null;
    return selected.filter(v=>q.answers.includes(v)).length/q.required;
  }
  const drafts=new Map();
  function renderTap(host,q,lang,key,submit,displayLang,rocnik) {
    const en = lang === "en";
    const id = q.displayId || q.task?.idOtazky;
    const instruction = (sk,enText) => en ? citanieSpolocneJa(lokalizovat(displayLang,enText),displayLang,MestoPrekladUloh.common(id)?rocnik:null) : sk;
    const signature = JSON.stringify(["tap",key,q.sourceLang || lang,q.kind,q.tokens]);
    const group = document.createElement("div");
    group.className = "volba-otazky tap-otazka";
    const rule = document.createElement("p");
    rule.className = "vyber-pokyn";
    const setRule = (icon, text) => {
      const ico = document.createElement("span");
      ico.className = "pokyn-ikona";
      ico.setAttribute("aria-hidden", "true");
      ico.textContent = icon;
      const txt = document.createElement("span");
      txt.textContent = text;
      rule.replaceChildren(ico, txt);
    };
    const tokenLang = q.sourceLang || lang;
    const make = (text,cls,onclick) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = cls; b.textContent = text; b.lang = tokenLang; b.onclick = onclick;
      return b;
    };
    if (q.kind === "chyba") {
      setRule("👆", instruction("Ťukni na slovo s chybou.","Tap the word with the mistake."));
      const line = document.createElement("div");
      line.className = "tap-veta"; line.setAttribute("role","group");
      line.setAttribute("aria-label",instruction("Slová vety","Words of the sentence"));
      for (const token of q.tokens) line.append(make(token,"tap-slovo",()=>submit(MestoTypyOtazok.strip(token))));
      group.append(rule,line);
    } else if (q.kind === "poskladaj") {
      setRule("🧩", instruction("Ťukaj na slová v správnom poradí.","Tap the words in the correct order."));
      const chosen = drafts.get(signature) || [];
      const mine = document.createElement("div");
      mine.className = "tap-veta tap-moja"; mine.setAttribute("role","group");
      mine.setAttribute("aria-label",instruction("Tvoja veta","Your sentence"));
      const bank = document.createElement("div");
      bank.className = "tap-veta"; bank.setAttribute("role","group");
      bank.setAttribute("aria-label",instruction("Slová vety","Words of the sentence"));
      const clear = make(instruction("Vymazať","Clear"),"tap-vymazat",()=>{chosen.length=0;paint();});
      const confirm = make(instruction("Potvrdiť výber","Confirm selection"),"volba-potvrdit",()=>{
        if (chosen.length === q.bank.length) submit(chosen.map(i=>q.bank[i]));
      });
      const actions = document.createElement("div");
      actions.className = "tap-akcie";
      actions.append(clear, confirm);
      const words = q.bank.map((token,index)=>make(token,"tap-slovo",()=>{
        if (chosen.includes(index)) return;
        chosen.push(index);
        if (!drafts.has(signature) && drafts.size >= 12) drafts.delete(drafts.keys().next().value);
        drafts.set(signature,chosen);
        paint();
      }));
      function paint() {
        const dlg = host.closest("dialog");
        const st = dlg ? dlg.scrollTop : 0;
        words.forEach((b,i)=>{ b.disabled = chosen.includes(i); });
        mine.replaceChildren();
        if (!chosen.length) {
          const empty = document.createElement("span");
          empty.className = "tap-prazdne"; empty.textContent = instruction("Tvoja veta sa ukáže tu.","Your sentence appears here.");
          mine.append(empty);
        }
        chosen.forEach((index,place)=>mine.append(make(q.bank[index],"tap-slovo tap-vybrane",()=>{chosen.splice(place,1);paint();})));
        clear.disabled = !chosen.length;
        confirm.disabled = chosen.length !== q.bank.length;
        if (dlg) dlg.scrollTop = st;
      }
      bank.append(...words);
      group.append(rule,mine,bank,actions);
      paint();
    } else {
      setRule("✂️", instruction("Ťukni medzi písmená a rozdeľ slovo.","Tap between the letters to split the word."));
      const gaps = new Set(drafts.get(signature) || []);
      const word = document.createElement("div");
      word.className = "tap-slabiky"; word.setAttribute("role","group");
      word.setAttribute("aria-label",instruction("Písmená slova","Letters of the word"));
      const confirm = make(instruction("Potvrdiť výber","Confirm selection"),"volba-potvrdit",()=>{
        submit(q.tokens.map((t,i)=>t+(gaps.has(i)?"-":"")).join(""));
      });
      const marks = [];
      q.tokens.forEach((token,index)=>{
        const unit = document.createElement("span");
        unit.className = "tap-jednotka";
        const letter = document.createElement("span");
        letter.className = "tap-pismeno"; letter.textContent = token; letter.lang = tokenLang;
        unit.append(letter);
        if (index < q.tokens.length-1) {
          const gap = make("","tap-medzera",()=>{
            if (gaps.has(index)) gaps.delete(index); else gaps.add(index);
            if (!drafts.has(signature) && drafts.size >= 12) drafts.delete(drafts.keys().next().value);
            drafts.set(signature,[...gaps]);
            paint();
          });
          gap.setAttribute("aria-label",instruction("Rozdeliť tu","Split here")+" "+(index+1));
          marks.push([index,gap]);
          unit.append(gap);
        }
        word.append(unit);
      });
      function paint() { for (const [index,gap] of marks) gap.setAttribute("aria-pressed",String(gaps.has(index))); }
      paint();
      group.append(rule,word,confirm);
    }
    host.replaceChildren(group);
  }
  function render(host,q,lang,key,submit,displayLang=lang,rocnik) {
    if (MestoTypyOtazok.tap.includes(q.kind)) return renderTap(host,q,lang,key,submit,displayLang,rocnik);
    const signature=JSON.stringify([key,q.sourceLang || lang,q.options]);
    const selected=drafts.get(signature) || [];
    const group=document.createElement("div");
    group.className="volba-otazky";
    const en=lang==="en";
    const multiple=q.required===2;
    const id=q.displayId || q.task?.idOtazky;
    const instruction=text=>citanieSpolocneJa(lokalizovat(displayLang,text),displayLang,MestoPrekladUloh.common(id)?rocnik:null);
    if(multiple && !String(key).startsWith("practice/")) {
      const rule=document.createElement("p");rule.className="vyber-pokyn";
      const ico=document.createElement("span");ico.className="pokyn-ikona";ico.setAttribute("aria-hidden","true");ico.textContent="☑";
      const txt=document.createElement("span");
      txt.textContent=en?instruction("Choose two answers. One correct choice earns half the reward."):"Vyber dve odpovede. Za jednu správnu získaš polovicu odmeny.";
      rule.append(ico,txt);
      group.append(rule);
    }
    const list=document.createElement("div");list.className="stavba-odpovede volba-mriezka";
    const displayTexts=q.options.map(value=>MestoPrekladUloh.display(id,value,displayLang,rocnik));
    if(/^prirodoveda\/atlas-v1\/g[1-4]\/a2-/.test(id)) list.className+=" volba-prirodoveda";
    if(/\/atlas-v1\/g[3-9]\/b-/.test(id)) list.className+=" volba-b";
    if(displayTexts.some(t=>t.length>=24 || /\p{L}{14,}/u.test(t))) list.className+=" volba-dlha";
    list.setAttribute("role","group");list.setAttribute("aria-label",en?instruction("Answer choices"):"Možnosti odpovede");
    const confirm=document.createElement("button");
    confirm.type="button";confirm.className="volba-potvrdit";confirm.textContent=en?instruction("Confirm selection"):"Potvrdiť výber";
    function paint(){
      [...list.children].forEach((b,i)=>{
        b.setAttribute("aria-pressed",String(selected.includes(q.options[i])));
        b.disabled=selected.length===2 && !selected.includes(q.options[i]);
      });
      confirm.disabled=selected.length===0;
    }
    for(const [index,value] of q.options.entries()){
      const b=document.createElement("button");b.type="button";b.lang=q.sourceLang || (MestoPrekladUloh.common(id)?displayLang:lang);b.className="stavba-akcia volba-tlacidlo";
      const letter=document.createElement("span");letter.className="volba-pismeno";letter.textContent="ABCD"[index]+"/";
      const words=document.createElement("span");words.textContent=displayTexts[index];
      b.append(letter,words);b.onclick=()=>{
        if (!multiple) {submit(value);return;}
        const i=selected.indexOf(value);
        if(i>=0)selected.splice(i,1);else if(selected.length<2)selected.push(value);
        if (!drafts.has(signature) && drafts.size>=12) drafts.delete(drafts.keys().next().value);
        drafts.set(signature,selected);paint();
      };
      list.append(b);
    }
    group.append(list);
    if(multiple){
      confirm.onclick=()=>{if(selected.length)submit(selected.slice());};
      group.append(confirm);paint();
    }
    host.replaceChildren(group);
  }
  // Optional correction of a half answer. No route back to the award transaction.
  function practice(host,q,code,rocnik) {
    if(q?.required!==2)return;
    const label={sk:"Precvičiť bez odmeny",en:"Practise without a reward",de:"Ohne Belohnung üben",ru:"Тренировка без награды",
      ja:"報酬なしで練習",hi:"बिना इनाम के अभ्यास", "zh-Hans":"练习（无奖励）"};
    const start=document.createElement("button"),area=document.createElement("div");
    start.type="button";start.textContent=label[code]||label.en;
    start.onclick=()=>{
      const title=document.createElement("p"),answers=document.createElement("div");
      const display=v=>MestoPrekladUloh.display(q.displayId || q.task?.idOtazky,v,code,rocnik);
      title.textContent=display(q.prompt);
      area.replaceChildren(title,answers);
      let answered=false;
      render(answers,q,code==="sk"?"sk":"en","practice/"+vytvoritIdPokusu(),value=>{
        if(answered || !answers.isConnected)return;
        const score=grade(q,value);
        if(score===null)return;
        answered=true;
        sound(score);
        area.textContent=(score===1?"✓ ":score===0.5?"½ ":"× ")+q.answers.map(display).join(" · ");
        if(score!==1 && q.why){
          const explanation=document.createElement("p");
          explanation.textContent=display(q.why);
          area.append(explanation);
        }
      },code,rocnik);
    };
    host.append(start,area);
  }
  // Authored inflected forms. The marked token remains the grading key.
  const corrections={
    "sk": {
      "dlhí": "dlhý",
      "malí": "malý",
      "čýžik": "čížik",
      "motíľa": "motýľa",
      "mlinár": "mlynár",
      "vipil": "vypil",
      "riby": "ryby",
      "píchou": "pýchou",
      "vlasi": "vlasy",
      "husy": "husi",
      "dynosauroch": "dinosauroch",
      "hraly": "hrali",
      "zo": "so",
      "spišský": "Spišský",
      "koňov": "koní",
      "bratislave": "Bratislave",
      "celí": "celý",
      "hier": "hrách",
      "európskej": "Európskej",
      "všetkich": "všetkých",
      "známi": "známy",
      "turystov": "turistov",
      "predpokladaly": "predpokladali",
      "Gerlachovsky": "Gerlachovský"
    },
    "en": {
      "is": "are",
      "has": "have",
      "frend": "friend",
      "beautifull": "beautiful",
      "runned": "ran",
      "was": "were",
      "Febuary": "February",
      "recieved": "received",
      "untill": "until",
      "of": "have",
      "tommorow": "tomorrow",
      "went": "gone",
      "parliment": "parliament",
      "good": "well",
      "london": "London",
      "have": "has",
      "enviroment": "environment",
      "european": "European",
      "goverment": "government",
      "I": "me",
      "buisness": "business",
      "were": "was",
      "memerable": "memorable"
    },
    "de": {
      "blumen": "Blumen",
      "spilen": "spielen",
      "Fahrad": "Fahrrad",
      "Grosseltern": "Großeltern",
      "brot": "Brot",
      "Stifel": "Stiefel",
      "zurük": "zurück",
      "pünktlig": "pünktlich",
      "schwimmen": "Schwimmen",
      "Schwimbad": "Schwimmbad",
      "das": "dass",
      "gefeirt": "gefeiert",
      "eröfnet": "eröffnet",
      "berreit": "bereit",
      "Geschir": "Geschirr",
      "diskutirten": "diskutierten",
      "dokumentiren": "dokumentieren",
      "Seid": "Seit",
      "Ausstelung": "Ausstellung",
      "Ergebniss": "Ergebnis",
      "Nachmitag": "Nachmittag",
      "erhöen": "erhöhen",
      "Trockenheid": "Trockenheit",
      "Argumentazion": "Argumentation"
    },
    "ru": {
      "снек": "снег",
      "грыбы": "грибы",
      "шышки": "шишки",
      "гляняном": "глиняном",
      "карзине": "корзине",
      "хлеп": "хлеб",
      "испугалса": "испугался",
      "купатся": "купаться",
      "матиматике": "математике",
      "водопат": "водопад",
      "востогом": "восторгом",
      "разбираеться": "разбирается",
      "раставив": "расставив",
      "предвесница": "предвестница",
      "площатку": "площадку",
      "выстовку": "выставку",
      "выброшеных": "выброшенных",
      "нитерпением": "нетерпением",
      "экспиремент": "эксперимент",
      "отчаевались": "отчаивались",
      "обичаи": "обычаи",
      "произростает": "произрастает",
      "несоответсвие": "несоответствие",
      "аккомпонемент": "аккомпанемент"
    },
    "ja": {
      "わたしわ": "わたしは",
      "こうえんえ": "こうえんで",
      "ぴよんぴよん": "ぴょんぴょん",
      "うれしいかった": "うれしかった",
      "とうい": "とおい",
      "二羽": "二本",
      "ケキを": "ケーキを",
      "今日わ": "今日は",
      "新らしい": "新しい",
      "以外に": "意外に",
      "うかがった": "いらっしゃった",
      "たづねた": "たずねた",
      "おっしゃられた": "おっしゃった",
      "異義が": "意義が",
      "コミニュケーションを": "コミュニケーションを",
      "熱くて": "暑くて",
      "有頂点に": "有頂天に",
      "けして": "けっして",
      "お見えになられました": "お見えになりました",
      "危機一発で": "危機一髪で",
      "対称して": "対照して",
      "革心が": "革新が",
      "拝見されました": "ご覧になりました",
      "自身を": "自信を"
    },
    "zh-Hans": {
      "平果": "苹果",
      "沿笔": "铅笔",
      "木": "本",
      "爱户": "爱护",
      "艳子": "燕子",
      "教是": "教室",
      "成积": "成绩",
      "仪事": "仪式",
      "彩红": "彩虹",
      "不狗": "不苟",
      "的": "地",
      "奇放": "齐放",
      "而费": "而废",
      "有位": "有味",
      "灌注": "贯注",
      "鹜远": "骛远",
      "渡假": "度假",
      "一匮": "一篑",
      "按步": "按部",
      "再励": "再厉",
      "叫觉": "叫绝",
      "中地": "中的",
      "不决": "不绝",
      "失错": "失措"
    },
    "hi": {
      "स्कुल": "स्कूल",
      "मे": "में",
      "उड": "उड़",
      "विद्यार्थि": "विद्यार्थी",
      "पोधों": "पौधों",
      "मनातें": "मनाते",
      "राजधानि": "राजधानी",
      "चाहीए": "चाहिए",
      "खिलाडी": "खिलाड़ी",
      "प्रदुषण": "प्रदूषण",
      "पर्यावरन": "पर्यावरण",
      "शांती": "शांति",
      "जाएगें": "जाएँगे",
      "खनीज": "खनिज",
      "छुटीयों": "छुट्टियों",
      "बढती": "बढ़ती",
      "प्रशन्सा": "प्रशंसा",
      "मुसकिल": "मुश्किल",
      "विद्यार्थीयों": "विद्यार्थियों",
      "द्रिढ़": "दृढ़",
      "दूशित": "दूषित",
      "उक्ती": "उक्ति",
      "सांसकृतिक": "सांस्कृतिक",
      "परस्तुत": "प्रस्तुत"
    }
  };
  const labels={sk:["Slovo s chybou","Opravený tvar"],en:["Word with the mistake","Correct form"],
    de:["Wort mit Fehler","Richtige Form"],ru:["Слово с ошибкой","Правильная форма"],
    "zh-Hans":["有误的词","正确写法"],ja:["まちがいのある言葉","正しい書き方"],hi:["गलत शब्द","सही रूप"]};
  function solution(q,code){
    const answer=q.answers.join(" · ");
    if(q.kind!=="chyba")return answer;
    const [wrong,right]=labels[code],fixed=corrections[code]?.[answer];
    return wrong+" · "+answer+(fixed?"\n"+right+" · "+fixed:"");
  }
  function sound(credit){
    document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:zvukOdpovede({spravna:credit===1,ciastocna:credit===0.5})}));
  }
  return {seed,question,math,grade,render,practice,solution,sound};
})();
