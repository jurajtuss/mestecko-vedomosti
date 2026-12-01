"use strict";
const MestoMini = (() => {
  const kinds={
    vystava:{name:["Výstava áut","Car show"],branch:"auto",need:3,subject:"slovencina"},
    preteky:{name:["Preteky","Race"],branch:"draha",need:5,subject:"fyzika"},
    zapas:{name:["Futbalový zápas","Football match"],branch:"stadion",need:5,subject:"chemia"}
  };
  function subject(kind,conf){return (kind==="preteky" || kind==="zapas") && conf.rocnik<5?"prirodoveda":kinds[kind].subject;}
  function start(st,kind){
    if (st.priebeh.prvyDom != null) return null;
    const p=st.priebeh,k=kinds[kind],city=MestoStavba.city(p);
    if(!k || p.minihra || city.steps[k.branch]<k.need)return null;
    const conf=MestoPredmety.settings(st),school=subject(kind,conf),rec=MestoPredmety.stateFor(p,school);
    const pool=MestoUcivo.pool(school,rec.uroven,rec.uroven,conf).slice(),questions=[];
    const pairs=MestoDvojice.pool(school,rec.uroven,conf.rocnik,conf);
    for(let i=0;i<3;i++){
      if(pairs.length && Math.random()<0.15){
        questions.push(pairs.splice(Math.floor(Math.random()*pairs.length),1)[0]);continue;
      }
      if(!pool.length)pool.push(...MestoUcivo.pool(school,rec.uroven,rec.uroven,conf));
      questions.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
    }
    const game={id:vytvoritIdPokusu(),kind,school,questions,index:0,score:0,coins:0,seed:Math.random()};
    return {...p,minihra:game};
  }
  function question(st){
    const game=st.priebeh.minihra;
    if(!game || game.index===3)return null;
    const conf=MestoPredmety.settings(st),school=subject(game.kind,conf),rec=MestoPredmety.stateFor(st.priebeh,school);
    let task=game.questions[game.index];
    if(school!==game.school){
      const pool=MestoUcivo.pool(school,rec.uroven,rec.uroven,conf);task=pool[game.index%pool.length];
    }
    return {...MestoPredmety.shown({task,shuffle:(game.seed+game.index*.317)%1},school,rec,conf),school};
  }
  function wins(kind,score,city){
    return score===3 || (score>=2 && (kind==="vystava" || (kind==="preteky" && city.carUp>0) || (kind==="zapas" && MestoStavba.teamStrength(city)>7)));
  }
  function answer(st,id,index,taskId,value,day=miestnyDatum(),lang=null){
    const p=st.priebeh,g=p.minihra;
    if(lang && st.nastavenia.jazyk!==lang)return null;
    if(!g || g.id!==id || g.index!==index || index>=3 || !String(value).trim())return null;
    const q=question(st);if(q.task.idOtazky!==taskId)return null;
    const credit=MestoOdpovede.grade(q,value);
    if(credit===null)return null;
    const good=credit===1;
    const daily=p.denneOdmeny?.datum>=day?{...p.denneOdmeny}:{datum:day,mince:0,kroky:0};
    const next={...g,index:index+1,score:g.score+credit,lastGood:good,lastPartial:credit===0.5,lastRequired:q.required,lastAnswer:q.answers.join(" · ")};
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
      next.won=wins(g.kind,next.score,MestoStavba.city(p));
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
  function finish(p,id){return p.minihra?.id===id && p.minihra.index===3?{...p,minihra:null}:null;}
  return {kinds,start,question,answer,finish,wins};
})();
