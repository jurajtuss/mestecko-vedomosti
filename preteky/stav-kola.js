"use strict";
const K5Race=(()=>{
  const phases=['question','feedback','drive','between','finish'];
  const opponents=(stage,own="roadster")=>K7Auta.roster(own).map((id,i)=>{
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
  const qFor=K7Questions.qFor;
  const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  const canClear=r=>r?.schema===4&&typeof r.token==="string"&&integer(r.seq,Number.MAX_SAFE_INTEGER);
  function valid(r){
    if(!r||r.schema!==4||typeof r.token!=="string"||!Object.hasOwn(K7Auta.cars,r.id)||!integer(r.lot,Number.MAX_SAFE_INTEGER)||!integer(r.seq,Number.MAX_SAFE_INTEGER)||
       !K7Questions.good(r)||!integer(r.stage,5)||!Object.hasOwn(MestoGarazLak.cars[r.id].palette,r.paint)||
       !integer(r.index,9)||!phases.includes(r.phase)||!Array.isArray(r.history)||r.history.length!==r.index+Number(["drive","between","finish"].includes(r.phase)))return false;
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
    const total=[0,0,0,0], ais=opponents(r.stage,r.id);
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
  function request(action,ticket=null,arg=null){
    return K5Save.atomic((old,save,cup)=>{
      if(action==="new"){
        if(cup.locked)return {reason:"day-locked"};
        if(old&&valid(old)&&old.phase!=="finish")return {reason:"resume",value:old};
        const access=K5Save.access(K5Save.get(K5Save.PICK),null,cup.profile,cup.day);if(!access.ok)return access;
        const {id,lot,grade,lang,stage,paint,trackLevel}=access,seed=crypto.randomUUID(),questionIds=K7Questions.draw(lang,grade,seed);
        if(!questionIds)return {reason:"coverage"};
        const r={schema:4,token:crypto.randomUUID(),id,lot,stage,grade,lang,paint,trackLevel,seed,qrev:K7Questions.revision,questionIds,phase:"question",index:0,seq:0,answer:null,history:[]};
        return {ok:true,value:save(r)};
      }
      if(action==="end"){
        if(!canClear(old)||!ticket||ticket.token!==old.token||ticket.seq!==old.seq)return {reason:"stale",value:old};
        return {ok:true,value:save(null)};
      }
      if(!valid(old))return {reason:"invalid"};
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
  return {request,valid,canClear,totals,qFor,opponents};
})();
