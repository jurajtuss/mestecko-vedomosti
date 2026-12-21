"use strict";
const K5Race=(()=>{
  const phases=['question','feedback','drive','between','finish'];
  const legacyOpponents=(stage,own="roadster")=>K7Auta.roster(own).map((id,i)=>{
    const p={id,name:K7Auta.cars[id].name,gap:[2,1,-1][i]};
    const tier=Math.min(5,Math.max(0,stage+p.gap)), base=RaceK3.profiles[i];
    // Fixed demonstration difficulty: real S offsets take effect each segment.
    // The total gain is counterbalanced by this contender's slower fixed pace
    // on zones 1, 4 and 8 only. It never reacts to player decisions.
    const extra=RaceK3.savings[tier];
    const spread=[Math.floor(extra/3),0,0,Math.floor(extra/3),0,0,0,extra-2*Math.floor(extra/3),0,0];
    const times=base.yes.map((v,j)=>RaceK3.time(j,v,tier,base.nitro[j])+spread[j]);
    return {...p,tier,correct:base.correct,times,bonus:extra};
  });
  // The draw is independent of every answer. A saved v7 race without a draw
  // continues with the exact original sector times, including its garage tiers.
  function drawField(stage,own,seed){
    let state=2166136261;
    for(const c of seed)state=Math.imul(state^c.codePointAt(0),16777619)>>>0;
    function jitter(span){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return Math.floor((state/4294967296)*(span*2+1))-span;
    }
    return legacyOpponents(stage,own).map(({id,tier},i)=>{
      const pace=jitter(2);
      const times=RaceK3.parts.map((part,n)=>{
        const straight=[0,4,9].includes(n);
        const delta=[straight?-42:-19,straight?-12:-31,-22][i];
        return part.t+delta+pace+jitter(i===2?1:3);
      });
      return {id,tier,role:['sprinter','technician','stayer'][i],times};
    });
  }
  function opponents(stage,own='roadster',round){
    return round?.field ?? (round ? legacyOpponents(stage,own) : drawField(stage,own,'grid'));
  }
  const qFor=(r,n=r.index)=>r.schema===5?globalThis.K5QuestionSnapshot?.qFor(r,n):K7Questions.qFor(r,n);
  const questionsOK=r=>r.schema===5?globalThis.K5QuestionSnapshot?.good(r)===true:K7Questions.good(r);
  const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  const canClear=r=>(r?.schema===4||r?.schema===5&&r.qrev===globalThis.K5QuestionSnapshot?.revision)&&typeof r.token==="string"&&integer(r.seq,Number.MAX_SAFE_INTEGER);
  function valid(r){
    if(!r||![4,5].includes(r.schema)||typeof r.token!=="string"||!Object.hasOwn(K7Auta.cars,r.id)||!integer(r.lot,Number.MAX_SAFE_INTEGER)||!integer(r.seq,Number.MAX_SAFE_INTEGER)||
       !questionsOK(r)||!integer(r.stage,5)||!Object.hasOwn(MestoGarazLak.cars[r.id].palette,r.paint)||
       !integer(r.index,9)||!phases.includes(r.phase)||!Array.isArray(r.history)||r.history.length!==r.index+Number(["drive","between","finish"].includes(r.phase)))return false;
    if(r.field!==undefined&&(!r.seed||typeof r.seed!=="string"||JSON.stringify(r.field)!==JSON.stringify(drawField(r.stage,r.id,r.seed))))return false;
    const reward=K8Pohar.rewardFor(K8Pohar.roundLevel(r));
    if(reward===null)return false;
    if(r.phase==="finish"&&(r.index!==9||!K8Pohar.date(r.finishedDay)||![0,reward].includes(r.award))||
       r.phase==="between"&&r.index===9)return false;
    if(r.phase!=="finish"&&(Object.hasOwn(r,"finishedDay")||Object.hasOwn(r,"award")))return false;
    let charged=false;
    for(const [i,row] of r.history.entries()){
      const q=qFor(r,i);
      if(!row||row.question!==q.id||!integer(row.answer,q.options.length-1)||typeof row.use!=="boolean")return false;
      charged=charged||row.answer===q.correctIndex;
      if(row.use){if(!charged)return false;charged=false;}
    }
    const waiting=qFor(r);
    return r.phase==="feedback"?integer(r.answer,waiting.options.length-1):r.answer===null;
  }
  function totals(r, upto=r.history.length) {
    let charge=false,correct=0;
    const total=[0,0,0,0], ais=opponents(r.stage,r.id,r);
    const legs=r.history.slice(0,upto).map((entry,i)=>{
      const q=qFor(r,i);
      const yes=entry.answer===q.correctIndex;
      charge=charge||yes;if(yes)correct++;
      const use=entry.use&&charge;if(use)charge=false;
      const duration=[RaceK3.time(i,yes,r.stage,use),...ais.map(o=>o.times[i])];
      for(const [x,t] of duration.entries())total[x]+=t;
      return {duration,total:[...total],yes,use};
    });
    let current=null;
    if(r.phase==="feedback"){
      const q=qFor(r);const yes=r.answer===q.correctIndex;
      current={yes,wrapped:charge,charge:charge||yes,answer:r.answer};
    }
    return {total,charge,correct,legs,current,opponents:ais};
  }
  function alreadyStarted(old,cup,selected){
    if(cup.locked)return {reason:"day-locked"};
    if(!old)return null;
    if(!valid(old))return {reason:"invalid"};
    if(old.phase==="finish")return null;
    const access=K5Save.access(selected,old,cup.profile,cup.day);
    return access.ok?{reason:"resume",value:old}:access;
  }
  async function newRound(){
    if(!K5Save.platform())return {reason:"storage"};
    const profile=K5Save.raw();if(!profile)return {reason:"missing"};
    const saved=K8Pohar.record(profile);if(!saved)return {reason:"storage"};
    const day=K8Pohar.day(profile),selected=K5Save.get(K5Save.PICK);
    if(K8Pohar.locked(saved,day)||saved.round&&(!valid(saved.round)||saved.round.phase!=="finish")){
      return K5Save.atomic((old,_save,cup)=>alreadyStarted(old,cup,K5Save.get(K5Save.PICK))??{reason:"stale"});
    }
    const access=K5Save.access(selected,null,profile,day);if(!access.ok)return access;
    const witness=JSON.stringify(profile),seed=crypto.randomUUID();
    let pack;
    try{
      const bank=await import('./kos-preteky.mjs?v=vlna1-m4-20261221');
      pack=await bank.prepareRaceQuestions(access,seed);
    }catch(_){return {reason:"bank"};}
    if(!pack)return {reason:"coverage"};
    return K5Save.atomic((old,save,cup)=>{
      const pick=K5Save.get(K5Save.PICK),active=alreadyStarted(old,cup,pick);
      if(active)return active;
      if(cup.day!==day||pick?.id!==access.id||pick?.lot!==access.lot||JSON.stringify(cup.profile)!==witness)return {reason:"stale"};
      const fresh=K5Save.access(pick,null,cup.profile,cup.day);if(!fresh.ok)return fresh;
      const {id,lot,grade,lang,stage,paint,trackLevel}=fresh;
      const r={schema:5,token:crypto.randomUUID(),id,lot,stage,grade,lang,paint,trackLevel,seed,field:drawField(stage,id,seed),...pack,phase:"question",index:0,seq:0,answer:null,history:[]};
      if(!valid(r))return {reason:"invalid"};
      return {ok:true,value:save(r)};
    });
  }
  function request(action,ticket=null,arg=null){
    if(action==="new")return newRound().catch(()=>({reason:"storage"}));
    return K5Save.atomic((old,save,cup)=>{
      if(action==="end"){
        if(!canClear(old)||!ticket||ticket.token!==old.token||ticket.seq!==old.seq)return {reason:"stale",value:old};
        return {ok:true,value:save(null)};
      }
      if(!valid(old))return {reason:"invalid"};
      if(action==="shown"){
        if(old.phase!=="question"||ticket?.token!==old.token||ticket.seq!==old.seq||
           ticket.revision!==cup.profile.revizia)return {reason:"stale"};
        const access=K5Save.access(K5Save.get(K5Save.PICK),old,cup.profile,cup.day);
        if(!access.ok)return access;
        const token=old.token+"/"+old.index;
        if(MestoHistoria.record(cup.profile.priebeh,qFor(old),token,"preteky"))save(old);
        return {ok:true,value:old};
      }
      if(action==="open"){
        const again=K5Save.access(K5Save.get(K5Save.PICK),old,cup.profile,cup.day);
        return again.ok?{ok:true,value:old}:again;
      }
      if(!ticket||ticket.token!==old.token||ticket.seq!==old.seq)return {reason:"stale",value:old};
      const again=K5Save.access(K5Save.get(K5Save.PICK),old,cup.profile,cup.day);
      if(!again.ok)return again;
      const r={...old,seq:old.seq+1};
      if(action==="answer"&&r.phase==="question"&&integer(arg,qFor(r).options.length-1)){
        r.answer=arg;r.phase="feedback";
      }else if(action==="drive"&&r.phase==="feedback"&&typeof arg==="boolean"&&(!arg||totals(r).current.charge)){
        r.history=[...r.history,{question:qFor(r).id,answer:r.answer,use:arg}];r.answer=null;r.phase="drive";
      }else if(action==="settle"&&r.phase==="drive"){
        r.phase=r.index===9?"finish":"between";
      }else if(action==="next"&&r.phase==="between"&&r.index<9){
        r.index++;r.phase="question";
      }else return {reason:"stale",value:old};
      let win=false;
      if(r.phase==="finish"){
        const [own,...rivals]=totals(r).total;
        win=rivals.every(t=>own<t);
        r.finishedDay=cup.day;r.award=win?K8Pohar.rewardFor(K8Pohar.roundLevel(r)):0;
      }
      if(!valid(r))return {reason:"invalid"};
      return {ok:true,value:save(r,win)};
    }).catch(()=>({reason:"storage"}));
  }
  return {request,valid,canClear,totals,qFor,opponents,drawField};
})();
