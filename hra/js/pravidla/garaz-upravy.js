"use strict";

const MestoGarazUpravy = (() => {
  const max=5, roadster="roadster";
  const ready=(s,model,lot)=>MestoGarazObchodAuta.canWork(s,model,lot);
  const settings=s=>MestoPredmety.settings(s);
  function config(s){
    const n=settings(s);
    return n.jazyk+"/"+kodRozhrania(n)+"/"+n.rocnik;
  }
  function reading(p,model) {
    const saved=model===roadster?p.garazUpravyL1:p.garazUpravyAuta?.[model];
    return {stupen:0,seria:0,pending:null,feedback:null,lastSubject:null,recent:{},...saved};
  }
  function store(p,model,progress) {
    return model===roadster?{...p,garazUpravyL1:progress}:{...p,garazUpravyAuta:{...p.garazUpravyAuta,[model]:progress}};
  }
  const offered=conf=>["matematika",...MestoPredmety.offered(conf.jazyk,conf.rocnik)];
  const subjects=(conf,last)=>{
    const list=offered(conf), start=(list.indexOf(last)+1)%list.length;
    return list.slice(start).concat(list.slice(0,start));
  };
  function questions(s,subject,key){
    const conf=settings(s);
    if(subject==="matematika"){
      return matematikaPreRocnik(stavMatematiky(s.priebeh).uroven,conf.rocnik).map(task=>
        ({id:task.idOtazky,q:MestoOdpovede.math(task,conf.jazyk,key,conf.rocnik)}));
    }
    const rec=MestoPredmety.stateFor(s.priebeh,subject);
    const core=MestoUcivo.pool(subject,rec.uroven,rec.uroven,conf);
    const known=new Set(core.map(task=>task.idOtazky));
    const pool=core.concat(MestoDvojice.pool(subject,rec.uroven,conf.rocnik,conf).filter(task=>!known.has(task.idOtazky)));
    return pool.map(task=>({id:task.idOtazky,q:MestoOdpovede.question(MestoUcivo.view(task,conf.jazyk),task.idOtazky,conf.jazyk,key)}));
  }
  function usable(q) {
    if(!q||!q.answers?.length||!q.prompt)return false;
    if(q.kind==="chyba"||q.kind==="slabiky")return q.answers.some(a=>MestoOdpovede.grade(q,a)===1);
    if(q.kind==="poskladaj")return q.answers.some(a=>MestoOdpovede.grade(q,MestoTypyOtazok.split(a))===1);
    return q.options?.length>=2 && q.answers.length===q.required && q.answers.every(a=>q.options.includes(a));
  }
  function open(s,model=roadster,lot){
    if(!ready(s,model,lot))return null;
    const r=reading(s.priebeh,model), cfg=config(s), lang=kodRozhrania(settings(s));
    if(r.stupen>=max || r.pending?.cfg===cfg)return null;
    const token=vytvoritIdPokusu(), conf=settings(s);
    for(const subject of subjects(conf,r.lastSubject)) {
      const pool=questions(s,subject,token).filter(item=>usable(item.q));if(!pool.length)continue;
      const recent=r.recent[subject]||[];
      const next=pool.filter(x=>!recent.includes(x.id));
      const src=next.length?next:pool;
      const {id,q}=src[Math.floor(Math.random()*src.length)];
      return store(s.priebeh,model,{...r,lastSubject:subject,feedback:null,
        pending:{token,cfg,subject,id,q:JSON.parse(JSON.stringify(q)),lang}});
    }
    return null;
  }
  function submit(s,token,value,model=roadster,lot){
    if(!ready(s,model,lot))return null;
    const r=reading(s.priebeh,model), item=r.pending;
    if(!item||item.token!==token||item.cfg!==config(s)||r.stupen>=max)return null;
    const credit=MestoOdpovede.grade(item.q,value);
    if(credit===null)return null;
    const step=MestoGarazSeria.odpoved(r,credit===1,max);
    const recent={...r.recent,[item.subject]:[item.id,...(r.recent[item.subject]||[]).filter(id=>id!==item.id)].slice(0,8)};
    return store(s.priebeh,model,{...r,stupen:step.stupen,seria:step.seria,
      recent,pending:null,feedback:{correct:credit===1,added:step.pridana,id:item.id,lang:item.lang,solution:item.q.answers.join(" · ")}});
  }
  function view(s,model=roadster){
    const r=reading(s.priebeh,model), cfg=config(s);
    const pending=r.pending?.cfg===cfg?r.pending:null;
    return {stupen:r.stupen,seria:r.seria,max,available:ready(s,model),pending,
      feedback:r.feedback?.lang===kodRozhrania(settings(s))?r.feedback:null,conf:settings(s)};
  }
  return {open,submit,view,offered};
})();
