"use strict";

const MestoGarazUpravy = (() => {
  const max=5, roadster="roadster";
  const catalogueRevision='KOS-V1-92e181741f45334eaa885e33be71266c54ca2519750cce18aeb8f14a8391273d';
  const locales=['sk','en','de','ru','zh-Hans','ja','hi'];
  const supported=['choice-one','choice-many','tap-error'];
  const nonempty=x=>typeof x==='string'&&x.trim()===x&&x.length>0;
  const distinct=a=>new Set(a).size===a.length;
  const ready=(s,model,lot)=>MestoGarazObchodAuta.canWork(s,model,lot);
  const settings=s=>MestoPredmety.settings(s);
  function config(s){
    const n=settings(s);
    return n.jazyk+"/"+kodRozhrania(n)+"/"+n.rocnik;
  }
  // Legacy pending questions have no shared-catalogue snapshot marker.
  const cataloguePending=p=>p?.q?.catalogueExact===true;
  function reading(p,model) {
    const saved=model===roadster?p.garazUpravyL1:p.garazUpravyAuta?.[model];
    return {stupen:0,seria:0,pending:null,feedback:null,lastSubject:null,recent:{},...saved};
  }
  function store(p,model,progress) {
    return model===roadster?{...p,garazUpravyL1:progress}:{...p,garazUpravyAuta:{...p.garazUpravyAuta,[model]:progress}};
  }
  const offered=conf=>["matematika",...MestoPredmety.offered(conf.jazyk,conf.rocnik)];
  function exactMathText(id,s,locale){
    if(!nonempty(s))return null;
    if(locale==='sk'||locale==='en')return s;
    // Mathematical notation without language text is reusable. For prose,
    // require the actual authored dictionary/template, never a heuristic fallback.
    if(/\p{N}/u.test(s)&&/^[\p{N}\p{P}\p{Sm}\s]+$/u.test(s))return s;
    const col=jazykovyStlpec[locale];
    if(!Number.isInteger(col))return null;
    const raw=ucivoPodlaId[id]?.[s]?.[col];
    const form=s.replace(/ - /g,' − ');
    let n=0;
    const pattern=form.replace(/[−-]?\d+(?:\.\d+)?/g,()=>'{'+n+++'}');
    if(!nonempty(raw)&&!nonempty(vzoryMatematiky[pattern]?.[col]))return null;
    const localized=MestoPrekladUloh.display(id,s,locale);
    return nonempty(localized)?localized:null;
  }
  function exactSnapshot(q,id,locale){
    return {...q,sourceLang:locale,displayId:'garaz-kos/'+id,catalogueExact:true};
  }
  function mathQuestion(task,conf,locale,key){
    const q=MestoOdpovede.math(task,conf.jazyk,key,conf.rocnik),id=task.idOtazky;
    const localized={...q,prompt:exactMathText(id,q.prompt,locale),why:exactMathText(id,q.why,locale),
      options:q.options.map(x=>exactMathText(id,x,locale)),answers:q.answers.map(x=>exactMathText(id,x,locale))};
    if(![localized.prompt,localized.why,...localized.options,...localized.answers].every(nonempty)||!distinct(localized.options)||!distinct(localized.answers))return null;
    return exactSnapshot(localized,id,locale);
  }
  function questions(s,subject,key,bank,conf,locale){
    if(subject==='matematika')return matematikaPreRocnik(stavMatematiky(s.priebeh).uroven,conf.rocnik).map(task=>
      ({id:task.idOtazky,tema:task.tema,texty:task.texty,make:()=>mathQuestion(task,conf,locale,key)}));
    const {uroven}=MestoPredmety.stateFor(s.priebeh,subject);
    return bank.items.filter(row=>row.locale===locale&&row.grade===conf.rocnik&&row.subject===subject&&supported.includes(row.format)&&
      Array.isArray(row.levels)&&row.levels.includes(uroven)&&MestoPrahPredmetov.allowed(row,uroven,conf)).map(row=>({id:row.id,prompt:row.prompt,make:()=>{
      const task={prompt:row.prompt,why:row.why,options:[...row.options],answers:[...row.answers],required:row.format==='choice-many'?2:1,sourceLang:locale};
      if(row.format==='tap-error')Object.assign(task,{kind:'chyba',tokens:[...row.tokens]});
      return exactSnapshot(MestoOdpovede.question(task,row.id,conf.jazyk,key),row.id,locale);
    }}));
  }
  function usable(q) {
    if(!q||!q.answers?.length||!q.prompt)return false;
    if(q.kind==="chyba"||q.kind==="slabiky")return q.answers.some(a=>MestoOdpovede.grade(q,a)===1);
    if(q.kind==="poskladaj")return q.answers.some(a=>MestoOdpovede.grade(q,MestoTypyOtazok.split(a))===1);
    return q.options?.length>=2 && q.answers.length===q.required && q.answers.every(a=>q.options.includes(a));
  }
  function open(s,model=roadster,lot,bank,expectedRevision){
    if(!Number.isSafeInteger(expectedRevision)||s.revizia!==expectedRevision||!Number.isSafeInteger(lot)||lot<0||!ready(s,model,lot))return null;
    const r=reading(s.priebeh,model),cfg=config(s),conf=settings(s);
    const lang=conf.jazykRozhrania===undefined?conf.jazyk:conf.jazykRozhrania;
    if(r.stupen>=max||(cataloguePending(r.pending)&&r.pending.cfg===cfg)||conf.zvolenyJazyk!==true||!locales.includes(lang)||conf.jazyk!==(lang==='sk'?'sk':'en')||
      !Number.isInteger(conf.rocnik)||conf.rocnik<1||conf.rocnik>9||bank?.revision!==catalogueRevision||bank.locale!==lang||bank.grade!==conf.rocnik||!Array.isArray(bank.items))return null;
    const pending=pickQuestion(s,bank,r.lastSubject,r.recent);
    if(!pending)return null;
    const feedback=r.pending&&!cataloguePending(r.pending)?r.feedback:null;
    return store(s.priebeh,model,{...r,lastSubject:pending.subject,feedback,pending});
  }
  function randomSubjects(conf,lastSubject){
    const deck=offered(conf).filter(subject=>subject!==lastSubject);
    for(let i=deck.length-1;i>0;i--){
      const next=Math.floor(Math.random()*(i+1));
      [deck[i],deck[next]]=[deck[next],deck[i]];
    }
    if(offered(conf).includes(lastSubject))deck.push(lastSubject);
    return deck;
  }
  function pickQuestion(s,bank,lastSubject,history={},order) {
    const conf=settings(s),cfg=config(s),lang=kodRozhrania(conf);
    if(bank?.revision!==catalogueRevision || bank.locale!==lang || bank.grade!==conf.rocnik)return null;
    const token=vytvoritIdPokusu();
    const journal=MestoHistoria.history(s.priebeh);
    const groups=order || randomSubjects(conf,lastSubject);
    const fallback=[],older=[];
    for(const subject of groups) {
      if(!offered(conf).includes(subject))continue;
      const pool=questions(s,subject,token,bank,conf,lang);
      const recent=history[subject]||[];
      for(const row of MestoHistoria.order(pool,journal)){
        const q=row.make();
        if(!usable(q))continue;
        const id=row.id, entry={token,cfg,subject,id,q:JSON.parse(JSON.stringify(q)),lang,family:MestoHistoria.family(row)};
        if(!MestoHistoria.usage(row,journal).count && !recent.includes(id))return entry;
        if(!s.priebeh.historiaOtazok && recent.includes(id)){older.push(entry);continue;}
        fallback.push(entry);
        break;
      }
    }
    return MestoHistoria.order(fallback.length?fallback:older,journal)[0] || null;
  }
  function resumeOrPick(s,bank,mode){
    const held=s.priebeh.otvoreneMini?.[mode], h=s.priebeh.tovarneOtazky || {};
    if(held?.cfg===config(s)&&cataloguePending(held)&&usable(held.q))return held;
    return pickQuestion(s,bank,h.lastSubject,h.recent);
  }
  function submit(s,token,value,model=roadster,lot){
    if(!ready(s,model,lot))return null;
    const r=reading(s.priebeh,model), item=r.pending;
    if(!cataloguePending(item)||item.token!==token||item.cfg!==config(s)||r.stupen>=max)return null;
    const credit=MestoOdpovede.grade(item.q,value);
    if(credit===null)return null;
    const step=MestoGarazSeria.odpoved(r,credit===1,max,credit===0.5);
    const p={...s.priebeh};
    MestoHistoria.record(p,item,item.token,"garaz");
    HouseRules.record(p,item.subject,credit===1,MestoCas.day(new Date(),s.priebeh.rodic?.miesto||null),credit===0.5);
    const recent={...r.recent,[item.subject]:[item.id,...(r.recent[item.subject]||[]).filter(id=>id!==item.id)].slice(0,8)};
    return store(p,model,{...r,stupen:step.stupen,seria:step.seria,
      recent,pending:null,feedback:{correct:credit===1,...(credit===0.5?{partial:true,practice:item.q}:{}),added:step.pridana,id:item.id,lang:item.lang,solution:item.q.answers.join(" · "),
        ...(credit<1?{why:item.q.why}:{}),...(item.q.catalogueExact===true?{exact:true}:{})}});
  }
  function view(s,model=roadster){
    const r=reading(s.priebeh,model), cfg=config(s);
    const pending=cataloguePending(r.pending)&&r.pending.cfg===cfg?r.pending:null;
    return {stupen:r.stupen,seria:r.seria,max,available:ready(s,model),pending,
      feedback:!pending&&r.feedback?.lang===kodRozhrania(settings(s))?r.feedback:null,conf:settings(s)};
  }
  return {open,submit,view,offered,catalogueRevision,pickQuestion,resumeOrPick};
})();
