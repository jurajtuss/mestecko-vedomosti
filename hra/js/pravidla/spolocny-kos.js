"use strict";

// One transaction per open/answer. The route chooses the construction site,
// the subject chooses the curriculum and the per-subject mastery record.
const MestoMix = (() => {
  const math="matematika";
  const slot = {regular:"otazka",bonus:"bonus",exam:"skuska"};
  const subjects = conf => [math,...MestoPredmety.offered(conf.jazyk,conf.rocnik)];
  const record = (p,id) => id===math?stavMatematiky(p):MestoPredmety.stateFor(p,id);
  const put = (p,id,rec) => {
    if(id===math)p.matematika=rec;
    else (p.ucivo??={})[id]=rec;
  };
  function migrate(state) {
    const p=state.priebeh;
    if(p.spolocnyBonus?.migrovane)return false;
    // Beta cut-over. Never turn old subject balances into new attempts.
    state.cakajuce.bonus=null;
    if(p.prvyDom===10){
      delete p.prvyDom;
      if(!p.postaveneDomy?.includes("06"))p.postaveneDomy=["06",...p.postaveneDomy||[]];
    }
    p.spolocnyBonus={pocet:0,migrovane:true};
    const mix=p.mix={order:0,cycle:[],last:null,repairs:[],feedback:null};
    for(const [id,rec] of [[math,p.matematika],...Object.entries(p.ucivo||{})]){
      if(!rec)continue;
      rec.spravneDoBonusu=0;
      delete rec.bonus;
      if(rec.pending?.kind==="bonus")delete rec.pending;
      if(rec.pokracovanie?.druh==="bonus")rec.pokracovanie=null;
      if(rec.feedback?.kind==="bonus")delete rec.feedback;
      for(const [lang,pending] of Object.entries(rec.legacyPending||{}))
        if(pending.kind==="bonus")delete rec.legacyPending[lang];
      // Preserve remaining distance, not the old subject's absolute ordinal.
      const byId=new Map();
      for(const e of [...rec.skoro||[],...rec.dalsiDen||[]]){
        if(!e.otazka?.idOtazky)continue;
        const key=e.otazka.idOtazky;
        const item=byId.get(key) || {subject:id,task:e.otazka};
        if(Number.isInteger(e.po))item.due=Math.min(5,Math.max(0,e.po-(rec.poradie||0)-1));
        if(e.datum)item.day=e.datum;
        byId.set(key,item);
      }
      mix.repairs.push(...byId.values());
      rec.skoro=[];rec.dalsiDen=[];
    }
    return true;
  }
  function counter(s){
    return s.cakajuce.bonus || s.priebeh.spolocnyBonus?.due ? 10 : s.priebeh.spolocnyBonus?.pocet||0;
  }
  function route(s,vetva) {
    const c=MestoPredmety.settings(s);
    if(c.vek==null || !["domy","auto","draha","stadion","tovarne"].includes(vetva))return null;
    const first=s.priebeh.prvyDom!=null;
    if(first && vetva!=="domy")return null;
    if(!first && MestoStavba.zamknutaVetva(MestoStavba.city(s.priebeh),vetva))return null;
    const goal=MestoStavba.ciele(s).find(g=>g.vetva===vetva);
    return {vetva,ciel:first?"06":goal?.id??null,jazyk:kodRozhrania(c),rocnik:c.rocnik};
  }
  function active(s) {
    const a=s.cakajuce;
    return a.bonus || a.skuska || a.otazka;
  }
  function view(conf,subject,task,shuffle) {
    if(subject===math) {
      const q=MestoOdpovede.math(task,conf.jazyk,shuffle,conf.rocnik);
      return {...q,task,why:postupPrikladu(task,kodRozhrania(conf),q,conf.rocnik)};
    }
    return MestoPredmety.present(task,conf,shuffle);
  }
  const question=(s,a)=>view(MestoPredmety.settings(s),a.subject,a.zadanie,a.shuffle);
  function four(q) {
    return q && !q.kind && q.required===1 && q.answers.length===1 && q.options.length===4 &&
      new Set(q.options).size===4 && q.options.includes(q.answers[0]);
  }
  function pool(conf,id,level,attained,bonus=false) {
    if(id===math)return matematikaPreRocnik(level,conf.rocnik);
    const rows=bonus ? MestoPredmety.bonusPool(id,level,attained,conf)
      : MestoPredmety.regularPool(id,{uroven:level},conf,attained);
    return MestoPredmety.withPrompts(rows,conf,bonus);
  }
  function eligible(s,id,task,kind) {
    const conf=MestoPredmety.settings(s);
    if(!task || !subjects(conf).includes(id))return null;
    if(kind==="exam"){
      const queue=task.skuska;
      if(!Array.isArray(queue?.otazky) || !Array.isArray(queue.odpovede))return null;
      const left=queue.otazky.slice(queue.odpovede.length);
      if(left[0]?.idOtazky!==task.idOtazky ||
          !left.every(q=>eligible(s,id,q,"examItem")))return null;
    }
    const level=record(s.priebeh,id).uroven;
    if(task.legacy && task.legacyLang===conf.jazyk && id!==math)
      return MestoPredmety.allowedTask(task,id,record(s.priebeh,id),conf,kind);
    const target=kind==="regular"?(task.pomocnyKrok&&Number.isInteger(task.uroven)&&task.uroven>=1&&task.uroven<=level?task.uroven:level):task.uroven||level;
    const rows=pool(conf,id,target,level,kind==="bonus");
    const match=rows.find(q=>q.idOtazky===task.idOtazky);
    if(!match)return null;
    const result={...match};
    if(task.navrat)result.navrat=task.navrat;
    if(task.skuska)result.skuska=task.skuska;
    if(task.pomocnyKrok)result.pomocnyKrok=true;
    if(task.neopravena)result.neopravena=true;
    if(Number.isInteger(task.chyby))result.chyby=task.chyby;
    if(task.dveMoznosti && conf.rocnik>=5 && kind==="regular")result.dveMoznosti=true;
    const q=view(conf,id,result,0);
    return q?.why && (kind!=="bonus" || four(q))?result:null;
  }
  function draw(s,id,bonus=false) {
    const p=s.priebeh,conf=MestoPredmety.settings(s),rec=record(p,id);
    const level=rec.uroven;
    for(let n=bonus?Math.min(9,level+1):level;n>=(bonus?1:level);n--){
      const cards=pool(conf,id,n,level,bonus);
      const ranked=MestoHistoria.order(cards,MestoHistoria.history(p),Math.random,bonus);
      for(const task of ranked){
        if(p.mix.repairs.some(r=>r.subject===id && r.task.idOtazky===task.idOtazky))continue;
        const q=view(conf,id,task,0);
        if(!q?.prompt || !q.why?.trim() || (bonus && !four(q)))continue;
        if(!bonus && id===math && conf.rocnik>=5 && /^\d+$/.test(task.spravnaOdpoved) &&
            Number(task.spravnaOdpoved)>=6 && Math.random()<0.15)return {...task,dveMoznosti:true};
        return task;
      }
    }
    return null;
  }
  function translateFeedback(s){
    const f=s.priebeh.mix?.feedback,conf=MestoPredmety.settings(s);
    if(!f||f.spravna||!f.original||f.route.rocnik!==conf.rocnik)return;
    const code=kodRozhrania(conf);
    if(code===f.route.jazyk)return;
    if(f.subject==="slovencina"||f.subject==="anglictina")return; // different curricula
    const task=eligible(s,f.subject,f.original,f.kind==="exam"?"examItem":f.kind||"regular");
    if(!task)return;
    const q=view(conf,f.subject,task,f.id);
    if(!q?.why)return;
    f.answer=q.answers.join(" · ");
    f.why=q.why;
    f.lang=q.sourceLang||code;
    if(f.ciastocna)f.practice=q;
    f.route={...f.route,jazyk:code};
  }
  // Training never opens, consumes or replaces a construction attempt.
  function training(s,id){
    const conf=MestoPredmety.settings(s);
    if(!subjects(conf).includes(id))return null;
    const task=draw(s,id);
    if(!task)return null;
    const token=vytvoritIdPokusu();
    return {id:token,subject:id,q:view(conf,id,task,token)};
  }
  function pack(id,task,kind,target,old=null) {
    const token=old?.token || old?.id || vytvoritIdPokusu();
    return {id:token,subject:id,zadanie:task,kind,route:target,shuffle:old?.shuffle??token};
  }
  function different(ids,last){
    return [...ids.filter(x=>x!==last),...ids.filter(x=>x===last)];
  }
  function makeBonus(s,target){
    if(s.cakajuce.bonus)return true;
    if(!target){s.priebeh.spolocnyBonus.due=true;return false;}
    const p=s.priebeh;
    const ids=subjects(MestoPredmety.settings(s));
    const remaining=p.mix.cycle.filter(id=>ids.includes(id));
    const others=zamiesatZoznam(ids.filter(id=>!remaining.includes(id)),Math.random);
    // Taking a bonus never consumes a regular turn of the subject.
    // If just one regular turn remains, leave it free for the next draw.
    const options=remaining.length===1?[...others,...remaining]:[...remaining,...others];
    for(const id of different(options,p.mix.last)){
      const task=draw(s,id,true);
      if(!task)continue;
      s.cakajuce.bonus=pack(id,task,"bonus",target);
      delete p.spolocnyBonus.due;
      return true;
    }
    p.spolocnyBonus.due=true;
    return false;
  }
  function drawEasier(s,warm){
    if(!warm?.subject)return null;
    const p=s.priebeh,conf=MestoPredmety.settings(s);
    if(!subjects(conf).includes(warm.subject))return null;
    const rec=record(p,warm.subject),attained=rec.uroven;
    const first=Math.max(1,Math.min(attained,Number.isInteger(warm.preferLevel)?warm.preferLevel:attained-1));
    const levels=[...new Set([first,attained])];
    const rankOf=q=>Number.isFinite(q.difficulty)?q.difficulty:Number.isFinite(q.narocnost)?q.narocnost:1;
    const sameFam=q=>warm.family && MestoHistoria.family(q)===warm.family?0:1;
    for(const lvl of levels){
      const cards=pool(conf,warm.subject,lvl,attained).filter(task=>
        task.idOtazky!==warm.excludeId &&
        !p.mix.repairs.some(r=>r.subject===warm.subject && r.task.idOtazky===task.idOtazky));
      if(!cards.length)continue;
      const hist=MestoHistoria.history(p);
      const ranked=MestoHistoria.order(cards,hist,Math.random,false);
      const meta=new Map(ranked.map((q,i)=>{
        const u=MestoHistoria.usage(q,hist);
        return [q,{pos:i,count:u.count,age:u.age,recent:u.age<=6?1:0}];
      }));
      ranked.sort((a,b)=>{
        const ma=meta.get(a), mb=meta.get(b);
        const ageCmp=ma.age===mb.age?0:(mb.age>ma.age?1:-1);
        return rankOf(a)-rankOf(b)
          || ma.recent-mb.recent
          || ma.count-mb.count
          || sameFam(a)-sameFam(b)
          || ageCmp
          || ma.pos-mb.pos;
      });
      for(const task of ranked){
        const candidate={...task,uroven:task.uroven||lvl,pomocnyKrok:true,vynimka:"pomocny-krok"};
        const q=view(conf,warm.subject,candidate,0);
        if(q?.prompt && q.why?.trim())return candidate;
      }
    }
    return null;
  }
  function regular(s,target,day) {
    const p=s.priebeh,m=p.mix,conf=MestoPredmety.settings(s),ids=subjects(conf);
    const due=m.repairs.filter(r=>(Number.isInteger(r.due) && r.due<=m.order) || r.day<day)
      .sort((a,b)=>(a.due??-1)-(b.due??-1));
    function pickDueRepair(){
      for(const r of due){
        const later=r.day<day;
        if(!later && r.subject===m.last && m.order<r.due+2 && ids.length>1)continue;
        const task=eligible(s,r.subject,r.task,"regular");
        if(!task)continue;
        const meta={...task,navrat:later?"dalsiDen":"skoro"};
        if(r.unfixed)meta.neopravena=true;
        if(Number.isInteger(r.misses) && r.misses>0)meta.chyby=r.misses;
        const card=pack(r.subject,meta,"regular",target);
        if(r.subject===m.last)card.zadanie.vynimka="termin-opravy";
        return card;
      }
      return null;
    }
    const sameOrEarlierDay=typeof m.repairDay==="string" && day<=m.repairDay;
    const repairAllowed=!sameOrEarlierDay || m.order>=(m.nextRepairAt || 0);
    if(repairAllowed){
      const rep=pickDueRepair();
      if(rep)return rep;
    }
    if(m.easierNext){
      const warm=m.easierNext;
      delete m.easierNext;
      const easier=drawEasier(s,warm);
      if(easier)return pack(warm.subject,easier,"regular",target);
    }
    const key=[kodRozhrania(conf),conf.rocnik,...ids].join("/");
    if(m.key!==key || !m.cycle.length){
      const fresh=m.key!==key?ids:ids.filter(id=>!m.borrowed?.includes(id));
      m.key=key;
      delete m.borrowed;
      m.cycle=zamiesatZoznam(fresh.length?fresh:ids,Math.random);
    }
    // If all remaining subjects are temporarily empty, try the other eligible pools.
    const order=[...different(m.cycle,m.last),...different(ids.filter(id=>!m.cycle.includes(id)),m.last)];
    for(const id of order){
      const task=draw(s,id);
      if(!task)continue;
      if(id===m.last && ids.length>1){
        // A repair may have just used the only subject left in this round.
        // Borrow a turn from the next round and pay it back when this one closes.
        for(const other of zamiesatZoznam(ids.filter(x=>x!==id && !m.borrowed?.includes(x)),Math.random)){
          const substitute=draw(s,other);
          if(!substitute)continue;
          (m.borrowed??=[]).push(other);
          return pack(other,substitute,"regular",target);
        }
      }
      m.cycle=m.cycle.includes(id)?m.cycle.filter(x=>x!==id):[];
      return pack(id,task,"regular",target);
    }
    if(!repairAllowed){
      const fallback=pickDueRepair();
      if(fallback)return fallback;
    }
    return null;
  }
  function pendingFromOld(s,kind,target,ids){
    for(const id of ids){
      if(id===math)continue;
      const rec=s.priebeh.ucivo?.[id];
      const key=rec?.pending?.kind===kind?"pending":kind==="exam" && rec?.exam?"exam":null;
      if(!key)continue;
      const old=rec[key],task=eligible(s,id,old.task,kind);
      if(!task)continue;
      rec[key]=null;
      return pack(id,task,kind,target,old);
    }
    return null;
  }
  function offer(s) {
    const p=s.priebeh;
    if(active(s) || p.spolocnyBonus.due || p.prvyDom!=null)return null;
    for(const subject of subjects(MestoPredmety.settings(s))){
      const choice=record(p,subject).ponukaUrovne;
      if(choice)return {subject,...choice};
    }
    return null;
  }
  // Returns false if the lock holder already handled this click in another tab.
  function open(s,branch,feedbackId=null,day=miestnyDatum()){
    const target=route(s,branch);
    if(!target)return false;
    const p=s.priebeh,m=p.mix,ids=subjects(MestoPredmety.settings(s));
    if(feedbackId!==null && feedbackId!==m.feedback?.id)return false;
    const hadFeedback=!!m.feedback;
    if(m.feedback){
      if(feedbackId===null && !m.feedback.spravna && MestoStavba.sameBranch(m.feedback.route,target))return false;
      m.feedback=null;
    }
    let a=active(s);
    if(a){
      const kind=a.kind || (a===s.cakajuce.skuska?"exam":"regular");
      const id=a.subject || math;
      // A parent can change the curriculum without changing the construction target.
      const task=eligible(s,id,a.zadanie,kind);
      if(task){
        if(a.subject && a.kind && MestoStavba.sameRoute(a.route,target))return hadFeedback;
        s.cakajuce[slot[kind]]=pack(id,task,kind,target,a);
        return true;
      }
      // An exam that does not fit the active grade/language may be resumed later.
      if(kind==="exam")(m.pausedExams??=[]).push({...a,subject:id});
      s.cakajuce[slot[kind]]=null;
      if(kind==="bonus")p.spolocnyBonus.due=true;
    }
    if(p.spolocnyBonus.due){makeBonus(s,target);return true;}
    for(const a of m.pausedExams||[]){
      const task=eligible(s,a.subject,a.zadanie,"exam");
      if(!task)continue;
      m.pausedExams.splice(m.pausedExams.indexOf(a),1);
      s.cakajuce.skuska=pack(a.subject,task,"exam",target,a);
      return true;
    }
    const exam=pendingFromOld(s,"exam",target,ids);
    if(exam){s.cakajuce.skuska=exam;return true;}
    const old=pendingFromOld(s,"regular",target,ids);
    if(old){s.cakajuce.otazka=old;return true;}
    if(!offer(s))s.cakajuce.otazka=regular(s,target,day);
    return true;
  }
  function decide(s,branch,id,yes){
    const o=offer(s);
    if(!o || o.id!==id || s.priebeh.mix.feedback)return false;
    const rec=record(s.priebeh,o.subject);
    if(yes)obnovitPocitadlaUrovne(rec,o.ciel);
    else {
      if(o.ciel>rec.uroven){rec.odmietnutePostupy++;rec.dalsiaPonukaOd=rec.odpovedeUrovne+30;}
      rec.ponukaUrovne=null;
    }
    put(s.priebeh,o.subject,rec);
    return open(s,branch);
  }
  function updateRepairs(m,a,f,day,recLevel) {
    ++m.order;
    if(a.zadanie?.navrat){
      m.repairDay=day;
      m.nextRepairAt=m.order+3;
    }
    const i=m.repairs.findIndex(r=>r.subject===a.subject && r.task.idOtazky===a.zadanie.idOtazky);
    if(!f.spravna && !f.ciastocna){
      const {navrat,vynimka,neopravena,chyby,pomocnyKrok,...task}=a.zadanie;
      const prev=i>=0?m.repairs[i]:null;
      const prevMisses=Number.isInteger(prev?.misses)?prev.misses:(prev?1:0);
      const misses=prevMisses+1;
      if(i>=0)m.repairs.splice(i,1);
      const entry={subject:a.subject,task,day,misses,unfixed:true};
      if(misses===1)entry.due=m.order+3;
      else if(misses===2)entry.due=m.order+7;
      m.repairs.push(entry);
      if(m.repairs.length>40)m.repairs.splice(0,m.repairs.length-40);
      f.chybyOtazky=misses;
      if(!a.zadanie?.pomocnyKrok && misses>=2){
        m.easierNext={
          subject:a.subject,
          excludeId:task.idOtazky,
          family:MestoHistoria.family(task)||null,
          preferLevel:Math.max(1,(recLevel||1)-1),
        };
      }
    }else if(i>=0){
      const r=m.repairs[i];
      if(f.ciastocna){r.due=m.order+3;r.day=day;}
      else if(r.day>=day){delete r.due;delete r.unfixed;r.misses=0;}
      else m.repairs.splice(i,1);
    }
  }
  function allowed(s,a){
    return !!eligible(s,a.subject,a.zadanie,a.kind);
  }
  function submit(s,branch,token,value,day=miestnyDatum()){
    const a=active(s),target=route(s,branch);
    if(!a || a.id!==token || !MestoStavba.sameRoute(a.route,target) || s.priebeh.mix.feedback)return false;
    if(!allowed(s,a))return false;
    const p=s.priebeh,m=p.mix,id=a.subject,rec=record(p,id);
    const q=question(s,a);
    if(!q?.why || (a.kind==="bonus"&&!four(q)))return false;
    const score=MestoOdpovede.grade(q,value);
    if(score===null)return false;
    const conf=MestoPredmety.settings(s),task=a.zadanie;
    const f={id:token,subject:id,kind:a.kind,route:target,questionId:task.idOtazky,level:task.uroven||rec.uroven,
      spravna:score===1,ciastocna:score===0.5,odpoved:[].concat(value).join(" · "),
      typ:q.kind||null,answer:q.answers.join(" · "),required:q.required,why:q.why,lang:q.sourceLang||kodRozhrania(conf)};
    if(!f.spravna)f.original=task;
    if(f.ciastocna)f.practice=q;
    if(task.pomocnyKrok)f.pomocnyKrok=true;
    MestoHistoria.record(p,{...task,subject:id},token,a.kind);
    m.last=id;
    s.cakajuce[slot[a.kind]]=null;
    if(f.spravna && (a.kind==="regular" || a.kind==="bonus") &&
       typeof LabRules!=="undefined" && typeof LabRules.migrateScienceCount==="function"){
      LabRules.migrateScienceCount(p);
    }
    if(a.kind==="regular"){
      const key=id===math?math:MestoUcivo.slot(id);
      vyhodnotitBezneZadanie(p,rec,task,f,day,Math.random,{mixed:true,subject:id,vetva:branch,
        band:id===math?rec.uroven:MestoUcivo.band(id,rec.uroven),badgeKey:key==="fyzika"?"priroda":key});
      updateRepairs(m,a,f,day,rec.uroven);
      put(p,id,rec);
      if(f.spravna && ++p.spolocnyBonus.pocet===SPRAVNE_NA_BONUS){
        p.spolocnyBonus.pocet=0;
        makeBonus(s,route(s,branch) || route(s,"domy"));
      }
      // A beta profile can have a partly built house but no inherited bonus credit.
      if(f.nastahovanie && counter(s)!==10)delete p.prvyDom;
    }else{
      MestoPrijem.update(p,Date.now(),"answer",null);
      if(a.kind==="bonus"){
        f.zadanie=task;
        vyhodnotitBonusoveZadanie(p,rec,f,Math.random);
        delete f.zadanie;
        if(p.prvyDom===10)delete p.prvyDom;
      }else{
        const next=vyhodnotitSkuskoveZadanie(rec,task,f)[0];
        if(next)s.cakajuce.skuska=pack(id,next.zadanie,"exam",target);
      }
      put(p,id,rec);
    }
    if(f.spravna && (a.kind==="regular" || a.kind==="bonus") && typeof MestoKronika!=="undefined"){
      const dispLang=kodRozhrania(conf);
      const disp=txt=>(typeof MestoPrekladUloh!=="undefined" && typeof MestoPrekladUloh.display==="function")
        ? MestoPrekladUloh.display(task.idOtazky,txt,dispLang,conf.rocnik)
        : String(txt ?? "");
      const answerDisp=(typeof MestoPrekladUloh!=="undefined" && typeof MestoPrekladUloh.answers==="function")
        ? MestoPrekladUloh.answers(task.idOtazky,f.answer||"",dispLang,conf.rocnik)
        : String(f.answer||"");
      const optList=(!q.kind && Number(q.required||1)===1 && Array.isArray(q.options) && q.options.length>=2)
        ? q.options.map(v=>disp(v))
        : null;
      MestoKronika.recordAnswer(p,{
        id:task.idOtazky,subject:id,prompt:disp(q.prompt||""),answer:answerDisp,why:disp(f.why||""),
        kind:q.kind||"",required:Number(q.required)||1,
        options:optList,
        lang:f.lang||dispLang,day,
        fixed:a.kind==="regular" && (task.navrat==="skoro" || Boolean(task.neopravena)),
        result:f
      });
    }
    if(f.spravna && (a.kind==="regular" || a.kind==="bonus") &&
       ["prirodoveda","fyzika","chemia"].includes(id) && typeof LabRules!=="undefined"){
      LabRules.recordScienceAnswer(p);
    }
    if(a.kind==="regular" && f.spravna && typeof HouseRules!=="undefined" && HouseRules.addTreatProgress){
      HouseRules.addTreatProgress(p);
    }
    s.posledne[slot[a.kind]]={id:token,vysledok:f};
    m.feedback=f;
    return true;
  }
  return {training,translateFeedback,migrate,route,active,allowed,open,decide,question,submit,record,counter,offer,subjects,pool,four};
})();
