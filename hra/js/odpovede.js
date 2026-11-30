"use strict";

const MestoOdpovede = (() => {
  function seed(key) {
    let n = 2166136261;
    for (const c of String(key)) n = Math.imul(n ^ c.charCodeAt(0),16777619);
    return n >>> 0;
  }
  function numberChoices(label, lang, key) {
    const fraction = /^(-?\d+)\/(\d+)$/.exec(label);
    const number = /^([+−-]?(?:\d{1,3}(?:[ ,\u00a0]\d{3})+|\d+)(?:[.,]\d+)?)(\s*[%°a-zA-Z²³µΩ/]+)?$/u.exec(label);
    if (!fraction && !number) return [];
    const raw = fraction ? fraction[1] : number[1].replace(/[ \u00a0]/g,"").replace("−","-");
    const decimals = lang === "en" ? raw.replace(/,(?=\d{3}\b)/g,"") : raw;
    const n = Number(decimals.replace(",","."));
    const precision = (decimals.split(/[.,]/)[1] || "").length;
    const step = Math.pow(10,-precision);
    const offsets = [1,-1,2,-2,3,-3,4,5,6];
    const start = seed(key) % 4;
    return offsets.slice(start).concat(offsets.slice(0,start)).map(offset => {
      const val = Number((n + offset * step).toFixed(precision));
      if (n >= 0 && val < 0) return "";
      if (fraction) return val + "/" + fraction[2];
      return val.toLocaleString(lang==="sk"?"sk-SK":"en-GB",{useGrouping:/[ \u00a0]/.test(number[1]) || lang==="en" && /,\d{3}/.test(raw),minimumFractionDigits:precision, maximumFractionDigits:precision}) + (number[2] || "");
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
  function question(text,id,lang,key) {
    const item = text.sourceLang || text.required===2 ? text : single(text,id,lang);
    return {...item,options:shuffle(item.options,key)};
  }
  function math(task,lang,key,grade=9) {
    const answer = lang==="sk" ? task.spravnaOdpoved.replace(".",",") : task.spravnaOdpoved;
    const q={prompt:task.texty[lang].replace(/−/g,"-"),answers:[answer],options:[],why:task.vysvetlenie?.[lang] || ""};
    if (grade === 1 && /^\d+$/.test(answer)) {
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
  function grade(q,value) {
    const selected=Array.isArray(value)?value:[value];
    if (!selected.length || selected.length>q.required || new Set(selected).size!==selected.length ||
        selected.some(v=>!q.options.includes(v))) return null;
    return selected.filter(v=>q.answers.includes(v)).length/q.required;
  }
  const drafts=new Map();
  function render(host,q,lang,key,submit,displayLang=lang,rocnik) {
    const signature=JSON.stringify([key,q.sourceLang || lang,q.options]);
    const selected=drafts.get(signature) || [];
    const group=document.createElement("div");
    group.className="volba-otazky";
    const en=lang==="en";
    const multiple=q.required===2;
    const id=q.displayId || q.task?.idOtazky;
    const instruction=text=>citanieSpolocneJa(lokalizovat(displayLang,text),displayLang,MestoPrekladUloh.common(id)?rocnik:null);
    if(multiple) {
      const rule=document.createElement("p");rule.className="vyber-pokyn";
      rule.textContent=en?instruction("Choose two answers. One correct choice earns half the reward."):"Vyber dve odpovede. Za jednu správnu získaš polovicu odmeny.";
      group.append(rule);
    }
    const list=document.createElement("div");list.className="stavba-odpovede volba-mriezka";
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
      const words=document.createElement("span");words.textContent=MestoPrekladUloh.display(id,value,displayLang,rocnik);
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
  return {seed,question,math,grade,render};
})();
