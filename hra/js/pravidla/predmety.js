"use strict";

const MestoPredmety = (() => {
  const getAtlas=()=>typeof MestoPrirodovedaBank==="undefined"?null:MestoPrirodovedaBank;
  const getPhysicsIntro=()=>typeof MestoFyzikaPripravaBank==="undefined"?null:MestoFyzikaPripravaBank;
  const getChemistryIntro=()=>typeof MestoChemiaPripravaBank==="undefined"?null:MestoChemiaPripravaBank;
  const logicAtlas=typeof MestoLogikaBank==="undefined"?null:MestoLogikaBank;
  const getEnglishAtlas=()=>typeof MestoAnglictinaBank==="undefined"?null:MestoAnglictinaBank;
  const getRodnyDe=()=>typeof MestoRodnyDeBank==="undefined"?null:MestoRodnyDeBank;
  const getRodnyRu=()=>typeof MestoRodnyRuBank==="undefined"?null:MestoRodnyRuBank;
  const getRodnyZh=()=>typeof MestoRodnyZhBank==="undefined"?null:MestoRodnyZhBank;
  const getRodnyJa=()=>typeof MestoRodnyJaBank==="undefined"?null:MestoRodnyJaBank;
  const getRodnyHi=()=>typeof MestoRodnyHiBank==="undefined"?null:MestoRodnyHiBank;
  const getRodnySk=()=>typeof MestoRodnySkBank==="undefined"?null:MestoRodnySkBank;
  const getRodnyEn=()=>typeof MestoRodnyEnBank==="undefined"?null:MestoRodnyEnBank;
  function exactBank(id){return MestoUcivo.isExactPhysicsIntroId(id)?getPhysicsIntro():MestoUcivo.isExactChemistryIntroId(id)?getChemistryIntro():MestoUcivo.isExactScienceId(id)?getAtlas():MestoUcivo.isExactLogicId(id)?logicAtlas:
    MestoUcivo.isExactEnglishId(id)?getEnglishAtlas():MestoUcivo.isExactRodnyDeId(id)?getRodnyDe():MestoUcivo.isExactRodnyRuId(id)?getRodnyRu():MestoUcivo.isExactRodnyZhId(id)?getRodnyZh():MestoUcivo.isExactRodnyJaId(id)?getRodnyJa():MestoUcivo.isExactRodnyHiId(id)?getRodnyHi():MestoUcivo.isExactRodnySkId(id)?getRodnySk():MestoUcivo.isExactRodnyEnId(id)?getRodnyEn():null;}
  const names = {slovencina:["Slovenčina","English"], anglictina:["Angličtina","English vocabulary"],
    logika:["Logika","Logic"], prirodoveda:["Prírodoveda","Science"], fyzika:["Fyzika","Physics"], chemia:["Chémia","Chemistry"]};
  function offered(lang, grade) {
    return ["slovencina", ...(lang==="sk"&&grade>=3?["anglictina"]:[]), "logika", ...(grade>=5?["fyzika","chemia"]:["prirodoveda"])];
  }
  function settings(state) {
    const n = state.nastavenia;
    return {...n, rocnik:n.rocnik || MestoUcivo.grade(n.vek)};
  }
  function stateFor(p, subject) {
    const key = subject;
    return stavMatematiky({matematika:p.ucivo?.[key]});
  }
  function store(p,subject,rec) { p.ucivo = {...p.ucivo, [subject]:rec}; return p; }
  function pack(task,kind) {
    return {kind,token:vytvoritIdPokusu(),task,shuffle:Math.random()};
  }
  function regularPool(subject,rec,conf,attained=rec.uroven) {
    const core=MestoUcivo.pool(subject,rec.uroven,attained,conf);
    const pairs=MestoDvojice.pool(subject,rec.uroven,conf.rocnik,conf).filter(q=>MestoUcivo.proofFor(q,subject,conf));
    const seen=new Set(core.map(q=>q.idOtazky));
    const supplement=subject==="slovencina"?[...rodnyDeTasks(rec.uroven,conf),...rodnyRuTasks(rec.uroven,conf),...rodnyZhTasks(rec.uroven,conf),...rodnyJaTasks(rec.uroven,conf),...rodnyHiTasks(rec.uroven,conf),...rodnySkTasks(rec.uroven,conf),...rodnyEnTasks(rec.uroven,conf)]:[];
    const physicsIntro=getPhysicsIntro(), chemistryIntro=getChemistryIntro();
    const introduction=subject==="fyzika"?physicsIntro?.tasks(conf.rocnik,rec.uroven,physicsIntro.locale(conf),conf,attained)??[]:subject==="chemia"?chemistryIntro?.tasks(conf.rocnik,rec.uroven,chemistryIntro.locale(conf),conf,attained)??[]:[];
    return [...core,...pairs.filter(q=>!seen.has(q.idOtazky)),...supplement,...introduction];
  }
  function rodnyDeTasks(level,conf){
    const b=getRodnyDe();
    return b?.tasks(conf.rocnik,level,b.locale(conf))??[];
  }
  function rodnyRuTasks(level,conf){
    const b=getRodnyRu();
    return b?.tasks(conf.rocnik,level,b.locale(conf))??[];
  }
  function rodnyZhTasks(level,conf){
    const b=getRodnyZh();
    return b?.tasks(conf.rocnik,level,b.locale(conf))??[];
  }
  function rodnyJaTasks(level,conf){
    const b=getRodnyJa();
    return b?.tasks(conf.rocnik,level,b.locale(conf))??[];
  }
  function rodnyHiTasks(level,conf){
    const b=getRodnyHi();
    return b?.tasks(conf.rocnik,level,b.locale(conf))??[];
  }
  function rodnySkTasks(level,conf){
    const b=getRodnySk();
    return b?.tasks(conf.rocnik,level,b.locale(conf))??[];
  }
  function rodnyEnTasks(level,conf){
    const b=getRodnyEn();
    return b?.tasks(conf.rocnik,level,b.locale(conf))??[];
  }
  function available(state,subject) {
    const conf=settings(state);
    return state.priebeh.prvyDom == null && conf.vek!==null && offered(conf.jazyk,conf.rocnik).includes(subject);
  }
  function bonusPool(subject,level,attained,conf){
    const original=MestoUcivo.pool(subject,level,attained,conf,true);
    if(["logika","anglictina","chemia","fyzika"].includes(subject)){
      const extra=regularPool(subject,{uroven:level},conf,attained).filter(q=>{
        const bank=exactBank(q.idOtazky);
        if(!bank)return false;
        const row=bank.view(q.idOtazky,bank.locale(conf));
        return row?.answers?.length===1 && row.options?.includes(row.answers[0]);
      });
      return [...new Map([...original,...extra].map(q=>[q.idOtazky,q])).values()];
    }
    if(subject==="prirodoveda"){
      // Reuse signed grade-specific, single-answer cards. No new text or keys.
      const extra=regularPool(subject,{uroven:level},conf,attained).filter(q=>{
        if(!MestoUcivo.isExactScienceId(q.idOtazky))return false;
        const atlas=getAtlas();
        const row=atlas?.view(q.idOtazky,atlas.locale(conf));
        return row?.answers?.length===1 && row.options?.includes(row.answers[0]);
      });
      return [...new Map([...original,...extra].map(q=>[q.idOtazky,q])).values()];
    }
    return original.length?original:regularPool(subject,{uroven:level},conf,attained).filter(q=>!/^rodny-en\/atlas-v1\/g[89]\/review-en89-/.test(q.idOtazky)&&!/^rodny-en\/atlas-v1\/g[67]\/review-en67-/.test(q.idOtazky)&&!/^rodny-en\/atlas-v1\/g[45]\/review-en45-/.test(q.idOtazky)&&!/^rodny-en\/atlas-v1\/g[123]\/review-en123-/.test(q.idOtazky)&&!/^rodny-sk\/atlas-v1\/g[789]\/review-sk789-/.test(q.idOtazky)&&!/^rodny-sk\/atlas-v1\/g6\/review-sk6-/.test(q.idOtazky)&&!/^rodny-sk\/atlas-v1\/g[45]\/review-sk45-/.test(q.idOtazky)&&!/^rodny-sk\/atlas-v1\/g[1-3]\/review-sk123-/.test(q.idOtazky)&&!/^anglictina-nova\/atlas-v1\/g[4689]\/review-esl-/.test(q.idOtazky));
  }
  function allowedTask(task,subject,rec,conf,kind='regular') {
    // Removed legacy IDs cannot be displayed or submitted on a previously open question.
    if(!MestoUcivo.proofFor(task,subject,conf))return null;
    if(kind!=="regular"){
      const level=task.uroven;
      if(!Number.isInteger(level)||level<1||level>9)return null;
      const same=bonusPool(subject,level,rec.uroven,conf).find(x=>x.idOtazky===task.idOtazky);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactPhysicsIntroId(task?.idOtazky)){
      if(subject!=="fyzika"||kind!=="regular")return null;
      const physicsIntro=getPhysicsIntro();
      const same=physicsIntro?.task(task.idOtazky,conf.rocnik,rec.uroven,physicsIntro.locale(conf),conf);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactChemistryIntroId(task?.idOtazky)){
      if(subject!=="chemia"||kind!=="regular")return null;
      const chemistryIntro=getChemistryIntro();
      const same=chemistryIntro?.task(task.idOtazky,conf.rocnik,rec.uroven,chemistryIntro.locale(conf),conf);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactRodnyDeId(task.idOtazky)){
      if(subject!=="slovencina"||kind!=="regular")return null;
      const same=rodnyDeTasks(rec.uroven,conf).find(q=>q.idOtazky===task.idOtazky);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactRodnyRuId(task.idOtazky)){
      if(subject!=="slovencina"||kind!=="regular")return null;
      const same=rodnyRuTasks(rec.uroven,conf).find(q=>q.idOtazky===task.idOtazky);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactRodnyZhId(task.idOtazky)){
      if(subject!=="slovencina"||kind!=="regular")return null;
      const same=rodnyZhTasks(rec.uroven,conf).find(q=>q.idOtazky===task.idOtazky);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactRodnyJaId(task.idOtazky)){
      if(subject!=="slovencina"||kind!=="regular")return null;
      const same=rodnyJaTasks(rec.uroven,conf).find(q=>q.idOtazky===task.idOtazky);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactRodnyHiId(task.idOtazky)){
      if(subject!=="slovencina"||kind!=="regular")return null;
      const same=rodnyHiTasks(rec.uroven,conf).find(q=>q.idOtazky===task.idOtazky);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactRodnySkId(task.idOtazky)){
      if(subject!=="slovencina"||kind!=="regular")return null;
      const same=rodnySkTasks(rec.uroven,conf).find(q=>q.idOtazky===task.idOtazky);
      return same?{...task,...same}:null;
    }
    if(MestoUcivo.isExactRodnyEnId(task.idOtazky)){
      if(subject!=="slovencina"||kind!=="regular")return null;
      const same=rodnyEnTasks(rec.uroven,conf).find(q=>q.idOtazky===task.idOtazky);
      return same?{...task,...same}:null;
    }
    const level = Math.min(9,rec.uroven + (kind === 'bonus' ? 1 : 0));
    const pool = MestoUcivo.pool(subject,level,rec.uroven,conf,kind !== "regular");
    const pairs = MestoDvojice.pool(subject,level,conf.rocnik,conf).filter(q=>MestoUcivo.proofFor(q,subject,conf));
    const same = pool.find(q=>q.idOtazky === task.idOtazky) || pairs.find(q=>q.idOtazky === task.idOtazky);
    // Keep an exact English question only while the same grade and locale admit it.
    if(MestoUcivo.isExactEnglishId(task.idOtazky))
      return subject==="anglictina"&&kind==="regular"&&same?{...task,...same}:null;
    if(!same)return null;
    const result={...same};
    if(task.navrat)result.navrat=task.navrat;
    if(task.skuska)result.skuska=task.skuska;
    return result;
  }
  function examEligible(pending,subject,rec,conf) {
    if(pending.kind!=="exam")return true;
    const queue=pending.task?.skuska;
    if(!Array.isArray(queue?.otazky)||!Array.isArray(queue?.odpovede))return false;
    const remaining=queue.otazky.slice(queue.odpovede.length);
    return remaining.length>0&&remaining[0]?.idOtazky===pending.task.idOtazky&&
      remaining.every(task=>allowedTask(task,subject,rec,conf,"exam"));
  }
  function shown(pending,subject,rec,conf) {
    if(!examEligible(pending,subject,rec,conf))return null;
    const task = allowedTask(pending.task,subject,rec,conf,pending.kind);
    if(!task)return null;
    return present(task,conf,pending.shuffle);
  }
  function present(task,conf,shuffle){
    const code=MestoUcivo.isExactLocalizedId(task.idOtazky)?exactBank(task.idOtazky)?.locale(conf):conf.jazyk;
    const text = MestoUcivo.view(task,code);
    return text?{...MestoOdpovede.question(text,task.idOtazky,code,shuffle),task}:null;
  }
  function retireCoinRecord(rec,lang) {
    // Older v6 SK Logic could only have opened the removed activity; its task
    // had no route tag. Explicit construction tasks keep their own route.
    let changed=false;
    const pending=rec?.pending;
    if(pending && (pending.route?.vetva==="logika" || (!pending.route && lang==="sk"))) {
      rec.pending=null;
      changed=true;
    }
    if(rec?.legacyPending && Object.hasOwn(rec.legacyPending,"sk")) {
      rec.legacyPending={...rec.legacyPending};
      delete rec.legacyPending.sk;
      changed=true;
    }
    return changed;
  }
  function retireCoinAttempts(priebeh,lang) {
    return retireCoinRecord(priebeh.ucivo?.logika,lang);
  }
  function withPrompts(pool,conf,single=false) {
    return pool.flatMap(task=>{
      const id=task.idOtazky;
      const code=MestoUcivo.isExactLocalizedId(id)?exactBank(id)?.locale(conf):conf.jazyk;
      const row=MestoUcivo.view(task,code);
      if(!row?.prompt)return [];
      const q=MestoOdpovede.question(row,id,code,0);
      if(single&&q.required!==1)return [];
      return [{...task,prompt:MestoPrekladUloh.display(id,q.prompt,kodRozhrania(conf),conf.rocnik)}];
    });
  }
  function bonusCandidates(subject,level,rec,conf){
    return withPrompts(bonusPool(subject,level,rec.uroven,conf),conf,true);
  }
  function open(state,subject,vetva,feedbackId=null,day=miestnyDatum()) {
    if(!available(state,subject)) return null;
    const route=MestoStavba.route(state,subject,vetva);
    if(!route)return null;
    const p={...state.priebeh}, rec=stateFor(p,subject), conf=settings(state);
    if(subject==="logika")retireCoinRecord(rec,conf.jazyk);
    // "Next" must still refer to the feedback that opened it. In particular,
    // a stale timer from a different target cannot take over a pending task.
    if(feedbackId!==null &&
       (rec.feedback?.id!==feedbackId || !MestoStavba.sameBranch(rec.feedback.route,route)))return null;
    if(rec.pending?.kind==="regular" && rec.pending.task.uroven!==rec.uroven) rec.pending=null;
    const valid=entry=>entry&&allowedTask(entry.task,subject,rec,conf,entry.kind)&&examEligible(entry,subject,rec,conf);
    const stale=Boolean(rec.pending&&!valid(rec.pending));
    const staleBonus=rec.pending?.kind==="bonus"&&stale ? rec.pending : rec.bonus&&!valid(rec.bonus) ? rec.bonus : null;
    if(stale)rec.pending=null;
    for(const kind of ["bonus","exam"]) if(rec[kind]&&!valid(rec[kind]))rec[kind]=null;
    if(staleBonus&&!rec.bonus&&rec.pending?.kind!=="bonus"){
      const task=vytvoritBonusoveZadanie(rec,Math.random,level=>bonusCandidates(subject,level,rec,conf),p);
      if(!task)return null; // keep the outstanding entitlement on a failed load
      rec.bonus={...staleBonus,task};
    }
    const legacy=rec.legacyPending?.[conf.jazyk];
    if(legacy&&!valid(legacy)){
      rec.legacyPending={...rec.legacyPending};
      delete rec.legacyPending[conf.jazyk];
    }
    // Explicit entry after a grade change must not leave the old question stuck.
    if(subject==="anglictina" && rec.pending?.kind==="regular" &&
      MestoUcivo.isExactEnglishId(rec.pending.task.idOtazky) &&
      route.rocnik!==rec.pending.route?.rocnik && getEnglishAtlas()?.locale(conf)==="sk")
      rec.pending=null;
    if(subject==="fyzika"&&rec.pending?.kind==="regular"&&MestoUcivo.isExactPhysicsIntroId(rec.pending.task.idOtazky)&&
      !allowedTask(rec.pending.task,subject,rec,conf))rec.pending=null;
    if(subject==="chemia"&&rec.pending?.kind==="regular"&&MestoUcivo.isExactChemistryIntroId(rec.pending.task.idOtazky)&&
      !allowedTask(rec.pending.task,subject,rec,conf))rec.pending=null;
    // Explicit entry may replace only a stale Atlas task, not any legacy task.
    if(subject==="slovencina"&&rec.pending?.kind==="regular"&&
      (MestoUcivo.isExactRodnyDeId(rec.pending.task.idOtazky)||MestoUcivo.isExactRodnyRuId(rec.pending.task.idOtazky)||MestoUcivo.isExactRodnyZhId(rec.pending.task.idOtazky)||MestoUcivo.isExactRodnyJaId(rec.pending.task.idOtazky)||MestoUcivo.isExactRodnyHiId(rec.pending.task.idOtazky)||MestoUcivo.isExactRodnySkId(rec.pending.task.idOtazky)||MestoUcivo.isExactRodnyEnId(rec.pending.task.idOtazky))&&
      !MestoStavba.sameRoute(rec.pending.route,route)&&!allowedTask(rec.pending.task,subject,rec,conf))rec.pending=null;
    if(rec.pending) {
      if(feedbackId!==null || MestoStavba.sameRoute(rec.pending.route,route))return null;
      // Preserve the unsolved task and shuffle when the child explicitly
      // chooses another project. Its old submit token is no longer valid.
      const task=allowedTask(rec.pending.task,subject,rec,conf,rec.pending.kind);
      if(!task)return null;
      rec.pending={...rec.pending,task,token:vytvoritIdPokusu(),route};
      return store(p,subject,rec);
    }
    if(rec.feedback && feedbackId===null && MestoStavba.sameBranch(rec.feedback.route,route))return null;
    rec.feedback=null;
    if(rec.bonus || rec.exam) {
      const kind=rec.bonus?'bonus':'exam';
      rec.pending=rec[kind];rec[kind]=null;
    } else if(rec.legacyPending?.[conf.jazyk]?.task.uroven===rec.uroven) {
      rec.pending=rec.legacyPending[conf.jazyk];
      rec.legacyPending={...rec.legacyPending}; delete rec.legacyPending[conf.jazyk];
    } else if(!rec.ponukaUrovne) {
      const ordinal=rec.poradie+1;
      const eligible=task=>(!task.legacyLang || task.legacyLang===conf.jazyk)
        && allowedTask(task,subject,rec,conf)?.idOtazky===task.idOtazky;
      const soon=rec.skoro.find(e=>e.po<=ordinal && eligible(e.otazka));
      const later=rec.dalsiDen.find(e=>e.datum<day && eligible(e.otazka));
      let task;
      if (soon || later) {
        task={...(soon || later).otazka, uroven:rec.uroven, navrat:soon?'skoro':'dalsiDen'};
      } else {
        const sada=withPrompts(regularPool(subject,rec,conf),conf);
        task=vybratZHistorie(p,sada,Math.random);
        if(!task)return null;
      }
      rec.pending=pack(task,'regular');
    }
    if(rec.pending)rec.pending={...rec.pending,route};
    return store(p,subject,rec);
  }
  function invalidateRoutes(priebeh) {
    // A settings round-trip must not make an older open tab's token valid
    // again. Preserve its task; a new explicit choice can restore the view.
    for(const rec of Object.values(priebeh.ucivo || {})) {
      if(rec?.pending && typeof rec.pending.token==="string") {
        rec.pending={...rec.pending,token:vytvoritIdPokusu()};
      }
    }
  }
  function matches(value,expected) {
    const norm=s=>String(s).normalize('NFC').toLocaleLowerCase().trim().replace(/\s+/gu,' ');
    return norm(value)===norm(expected) || spravnaMatematickaOdpoved(String(value),String(expected));
  }
  function submit(state,subject,token,value,day=miestnyDatum(),expected=null,vetva=null) {
    if(!available(state,subject)) return null;
    const route=MestoStavba.route(state,subject,vetva);
    const p={...state.priebeh}, rec=stateFor(p,subject), conf=settings(state);
    const pending=rec.pending;
    if(!pending || pending.token!==token || !MestoStavba.sameRoute(pending.route,route) || !String(value).trim())return null;
    if(pending.kind==="regular" && pending.task.uroven!==rec.uroven)return null;
    const q=shown(pending,subject,rec,conf);
    if(!q)return null;
    const {task,answers,why}=q;
    const credit=MestoOdpovede.grade(q,value);
    if(credit===null)return null;
    if(task.idOtazky!==expected)return null;
    const result={id:token,spravna:credit===1,ciastocna:credit===0.5,odpoved:[].concat(value).join(" · "),zadanie:task};
    MestoHistoria.record(p,{...task,prompt:MestoPrekladUloh.display(task.idOtazky,q.prompt,kodRozhrania(conf),conf.rocnik)},token,pending.kind);
    rec.pending=null;
    if (subject==='logika') rec.historiaLogiky=[...(rec.historiaLogiky || rec.nedavne),task.idOtazky].slice(-20);
    if(pending.kind!=='regular') MestoPrijem.update(p, Date.now(), 'answer', null);
    if(pending.kind==='regular') {
      const key=MestoUcivo.slot(subject);
      const rules={subject,vetva:route.vetva,band:MestoUcivo.band(subject,rec.uroven),badgeKey:key==='fyzika'?'priroda':key,
        pool:level=>bonusCandidates(subject,level,rec,conf)};
      for(const next of vyhodnotitBezneZadanie(p,rec,task,result,day,Math.random,rules)) {
        const kind=next.druh==='skuska'?'exam':'bonus';
        rec[kind]=pack(next.zadanie,kind);
      }
    } else if(pending.kind==='bonus') vyhodnotitBonusoveZadanie(p,rec,result,Math.random);
    else {
      const next=vyhodnotitSkuskoveZadanie(rec,task,result)[0];
      if(next) rec.exam=pack(next.zadanie,'exam');
    }
    const {zadanie, ...feedback}=result;
    rec.feedback={...feedback,kind:pending.kind,route,typ:q.kind||null,questionId:task.idOtazky,required:q.required,...(credit===0.5?{practice:q}:{}),answer:answers.join(" · "),why,lang:q.sourceLang || conf.jazyk};
    return store(p,subject,rec);
  }
  function feedbackFor(rec, subject, lang, displayLang=lang) {
    const f=rec.feedback;
    if(MestoUcivo.isExactPhysicsIntroId(f?.questionId))
      return subject==="fyzika"&&lang===(displayLang==="sk"?"sk":"en")&&f.lang===displayLang&&getPhysicsIntro()?.view(f.questionId,displayLang)?f:null;
    if(MestoUcivo.isExactChemistryIntroId(f?.questionId))
      return subject==="chemia"&&lang===(displayLang==="sk"?"sk":"en")&&f.lang===displayLang&&getChemistryIntro()?.view(f.questionId,displayLang)?f:null;
    if(MestoUcivo.isExactRodnyDeId(f?.questionId))
      return subject==="slovencina"&&lang==="en"&&displayLang==="de"&&f.lang==="de"?f:null;
    if(MestoUcivo.isExactRodnyRuId(f?.questionId))
      return subject==="slovencina"&&lang==="en"&&displayLang==="ru"&&f.lang==="ru"?f:null;
    if(MestoUcivo.isExactRodnyZhId(f?.questionId))
      return subject==="slovencina"&&lang==="en"&&displayLang==="zh-Hans"&&f.lang==="zh-Hans"?f:null;
    if(MestoUcivo.isExactRodnyJaId(f?.questionId))
      return subject==="slovencina"&&lang==="en"&&displayLang==="ja"&&f.lang==="ja"?f:null;
    if(MestoUcivo.isExactRodnyHiId(f?.questionId))
      return subject==="slovencina"&&lang==="en"&&displayLang==="hi"&&f.lang==="hi"?f:null;
    if(MestoUcivo.isExactRodnySkId(f?.questionId))
      return subject==="slovencina"&&lang==="sk"&&displayLang==="sk"&&f.lang==="sk"?f:null;
    if(MestoUcivo.isExactRodnyEnId(f?.questionId))
      return subject==="slovencina"&&lang==="en"&&displayLang==="en"&&f.lang==="en"?f:null;
    if(MestoUcivo.isExactEnglishId(f?.questionId))
      return subject==="anglictina" && lang==="sk" && displayLang==="sk" && f.lang==="sk"?f:null;
    if(MestoUcivo.isExactLocalizedId(f?.questionId)){
      if(f.spravna||f.lang===displayLang)return f;
      const source=exactBank(f.questionId);
      const original=source?.view(f.questionId,f.lang), translated=source?.view(f.questionId,displayLang);
      if(!original||!translated||original.answers[0]!==f.answer||original.why!==f.why)return f;
      return {...f,answer:translated.answers[0],why:translated.why,lang:translated.sourceLang};
    }
    // Independently authored native exercises have no translated twin.
    if (subject==="slovencina" && (Object.hasOwn(jazykovyStlpec,displayLang) || Object.hasOwn(jazykovyStlpec,f?.lang))) return f;
    if (!f || f.spravna || !f.lang || f.lang===lang) return f;
    const id=f.questionId || (f.kind==='regular' && rec.nedavne[rec.nedavne.length-1]);
    const translated=MestoUcivo.translatedFeedback(subject,f,id,lang);
    if (translated) return {...f,...translated};
    // Keep the correct answer to the question that was actually submitted.
    const why={
      sk:"Vysvetlenie tejto otázky nájdeš po prepnutí na pôvodný jazyk.",
      en:"Switch back to the original language to read the explanation.",
      de:"Wechsle zur ursprünglichen Sprache, um die Erklärung zu lesen.",
      ru:"Вернись к исходному языку, чтобы прочитать объяснение.",
      "zh-Hans":"请切换回原来的语言查看解析。",ja:"元の言語に戻すと解説が読めます。",
      hi:"समझने के लिए मूल भाषा में वापस जाएँ।"
    }[displayLang];
    return {...f,why};
  }
  function decide(state,subject,id,yes) {
    if(!available(state,subject)) return null;
    const p={...state.priebeh}, rec=stateFor(p,subject), offer=rec.ponukaUrovne;
    if(!offer || offer.id!==id || rec.pending || rec.feedback || rec.bonus || rec.exam) return null;
    if(yes) obnovitPocitadlaUrovne(rec,offer.ciel);
    else {
      if(offer.ciel>rec.uroven) {
        rec.odmietnutePostupy++;
        rec.dalsiaPonukaOd = rec.odpovedeUrovne + 30;
      }
      rec.ponukaUrovne=null;
    }
    return store(p,subject,rec);
  }
  function migrate(p) {
    const city=p.vystavba;
    if(!city) return p;
    for(const [name,old] of Object.entries(city.subjects || {})) {
      const [lang,subject]=name.split('/');
      if(!names[subject]) continue;
      const rec=stateFor(p,subject);
      rec.poradie+=old.answered || 0;
      rec.odpovedeUrovne+=old.answered || 0;
      const legacy=q=>({legacy:q,legacyLang:lang,uroven:1,idOtazky:'k11/'+lang+'/'+q.key,narocnost:1});
      for(const entry of old.queue || []) {
        const task=legacy(entry.task);
        rec.skoro.push({otazka:task,po:rec.poradie+Math.max(0,entry.due-old.answered)});
        rec.dalsiDen.push({otazka:task,datum:miestnyDatum()});
      }
      if(old.pending) {
        const task=legacy(old.pending);
        if(old.pending.retry)task.navrat='skoro';
        rec.legacyPending={...rec.legacyPending,[lang]:{token:old.pending.token,kind:'regular',task,shuffle:0}};
      }
      const band=MestoUcivo.band(subject,1);
      const key=(MestoUcivo.slot(subject)==='fyzika'?'priroda':subject)+'/'+band;
      if(city.tasks.badges.includes(key)) rec.odznaky=[band];
      rec.seriePodlaPasma[band]=city.streakByBand?.[key] || 0;
      store(p,subject,rec);
    }
    return p;
  }
  return {matches, names, offered, regularPool, bonusPool, present, withPrompts, allowedTask, settings, stateFor, open, submit, shown, feedbackFor, decide, migrate, invalidateRoutes, retireCoinAttempts};
})();
