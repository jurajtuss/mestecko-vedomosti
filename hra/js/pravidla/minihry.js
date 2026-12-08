"use strict";
const MestoMini = (() => {
  const kinds=Object.freeze({
    vystava:{name:["Výstava áut","Car show"],branch:"auto",need:3,subject:"slovencina"}
  });
  const active=p=>Object.hasOwn(kinds,p?.minihra?.kind)?p.minihra:null;
  function start(st,kind){
    if (!Object.hasOwn(kinds,kind) || st.priebeh.prvyDom != null) return null;
    const p=st.priebeh,k=kinds[kind],city=MestoStavba.city(p);
    if(active(p) || city.steps[k.branch]<k.need)return null;
    // A retired round is deleted only by the durable native migration below the UI.
    if(p.minihra?.kind==="zapas")return null;
    const conf=MestoPredmety.settings(st),school=k.subject,rec=MestoPredmety.stateFor(p,school);
    const core=MestoUcivo.pool(school,rec.uroven,rec.uroven,conf).filter(q=>!MestoUcivo.isExactLocalizedId(q.idOtazky));
    const pairs=MestoDvojice.pool(school,rec.uroven,conf.rocnik,conf).filter(q=>MestoUcivo.proofFor(q,school,conf));
    const seen=new Set(core.map(q=>q.idOtazky));
    const legacy=[...core,...pairs.filter(q=>!seen.has(q.idOtazky))];
    const sada=legacy.length>=3?legacy:MestoPredmety.regularPool(school,rec,conf);
    if(sada.length<3)return null;
    const kluc=school+"/"+conf.rocnik+"/"+rec.uroven;
    const questions=[];
    for(let i=0;i<3;i++) questions.push(vytiahnutZBalicka(rec,sada,Math.random,1,kluc));
    const game={id:vytvoritIdPokusu(),kind,school,questions,index:0,score:0,coins:0,seed:Math.random()};
    return {...p,ucivo:{...p.ucivo,[school]:rec},minihra:game};
  }
  function question(st){
    const game=active(st.priebeh);
    if(!game || game.index===3)return null;
    const conf=MestoPredmety.settings(st),school=kinds[game.kind].subject,rec=MestoPredmety.stateFor(st.priebeh,school);
    const task=game.questions[game.index];
    if(school!==game.school || !MestoUcivo.proofFor(task,school,conf))return null;
    const q=MestoPredmety.shown({task,kind:"regular",shuffle:(game.seed+game.index*.317)%1},school,rec,conf);
    return q?{...q,school}:null;
  }
  function wins(kind,score){
    return kind==="vystava" && score>=2;
  }
  function answer(st,id,index,taskId,value,day=miestnyDatum(),lang=null){
    const p=st.priebeh,g=active(p);
    if(lang && st.nastavenia.jazyk!==lang)return null;
    if(!g || g.id!==id || g.index!==index || index>=3 || !String(value).trim())return null;
    const q=question(st);if(!q||q.task.idOtazky!==taskId)return null;
    const credit=MestoOdpovede.grade(q,value);
    if(credit===null)return null;
    const good=credit===1;
    const daily=p.denneOdmeny?.datum>=day?{...p.denneOdmeny}:{datum:day,mince:0,kroky:0};
    const next={...g,index:index+1,score:g.score+credit,lastGood:good,lastPartial:credit===0.5,lastRequired:q.required,lastKind:q.kind||null,lastAnswer:q.answers.join(" · ")};
    if(!good){
      const original=q.sourceLang || st.nastavenia.jazyk;
      const other=original==="sk"?"en":"sk";
      const translated=q.sourceLang ? null : MestoUcivo.translatedFeedback(q.school,{lang:original,answer:q.answers[0],why:q.why},q.task.idOtazky,other);
      next.correction={lang:original,questionId:q.task.idOtazky,translated:translated?.answer ?? null};
    }else{
      delete next.correction;
    }
    let award=5*credit;
    if(next.index===3){
      next.won=wins(g.kind,next.score);
      if(next.won && (daily.vyhry || 0)<5){award+=15;daily.vyhry=(daily.vyhry || 0)+1;}
    }
    const cap=pravidlaOdmenMatematiky(MestoPredmety.stateFor(p,q.school)).stropMinci;
    next.lastQuestionCoins=Math.min(5*credit,Math.max(0,cap-daily.mince));
    next.lastCoins=Math.min(award,Math.max(0,cap-daily.mince));next.coins+=next.lastCoins;
    if(next.lastCoins<award)next.coinLimit=cap;
    daily.mince+=next.lastCoins;
    const progress={...p,denneOdmeny:daily,mince:(p.mince || 0)+next.lastCoins,minihra:next};
    MestoPrijem.update(progress,Date.now(),"answer",null);
    return progress;
  }
  function finish(p,id){return active(p)?.id===id && p.minihra.index===3?{...p,minihra:null}:null;}
  function closeStale(st,id){
    const g=active(st.priebeh);
    return g?.id===id&&g.index<3&&!question(st)?{...st.priebeh,minihra:null}:null;
  }
  return {kinds,active,start,question,answer,finish,wins,closeStale};
})();
