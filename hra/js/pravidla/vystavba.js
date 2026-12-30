"use strict";

const MestoStavba = (() => {
  const houses = Array.from({length:30}, (_,i)=>String(i+1).padStart(2,"0")).filter(id=>id!=="06");
  const landById = Object.fromEntries(PARCELY.map(p=>[p.id,p]));
  const districtOrder = Object.keys(OBVODY);
  const districtHouses = Object.fromEntries(districtOrder.map(d=>[d,houses.filter(id=>districtOf(id)===d)]));
  const L1_DOMY_HOTOVO = 30 + Object.keys(PODKLADY_STAVBY.parky).length;
  function activeDistrictWork(s,id) {
    const raw=s.districtWork?.[id], list=districtHouses[id], base=s.district[id] || 1;
    if(!list || !raw || typeof raw!=="object")return null;
    if(!Number.isInteger(raw.target) || raw.target<2 || raw.target>5 || raw.target<=base)return null;
    if(!Number.isInteger(raw.done) || raw.done<0 || raw.done>=list.length)return null;
    return {district:id,target:raw.target,from:raw.target-1,done:raw.done,total:list.length,id:list[raw.done]};
  }
  function nextDistrictUpgrade(s) {
    const pref=s.activeWork?.domy;
    if(pref && districtOrder.includes(pref)){
      const work=activeDistrictWork(s,pref);
      if(work)return work;
    }
    for(const d of districtOrder){
      const work=activeDistrictWork(s,d);
      if(work)return work;
    }
    return null;
  }
  function houseLevel(s,id) {
    const d=districtOf(id), base=s.district[d] || 1, work=activeDistrictWork(s,d);
    if(!work)return base;
    const idx=districtHouses[d].indexOf(id);
    return idx>=0 && idx<work.done ? work.target : base;
  }
  const PROGRESSIVE_FACILITIES = Object.freeze({F1:3,F2:3,F3:3,F4:3,STD:CASTI_STADIONA.length});
  const facilityOrder = Object.freeze({tovarne:["F1","F2","F3","F4"],stadion:["STD"]});
  const L1_TOVARNE_HOTOVO = 12;
  function activeFacilityWork(s,id) {
    const total=PROGRESSIVE_FACILITIES[id], raw=s.facilityWork?.[id], base=s.levels[id] || 1;
    if(!total || !raw || typeof raw!=="object")return null;
    if(!Number.isInteger(raw.target) || raw.target<2 || raw.target>5 || raw.target<=base)return null;
    if(!Number.isInteger(raw.done) || raw.done<0 || raw.done>=total)return null;
    return {id,vetva:PREVADZKY[id],target:raw.target,from:raw.target-1,done:raw.done,total};
  }
  function nextFacilityUpgrade(s,vetva) {
    const pref=s.activeWork?.[vetva];
    if(pref && (facilityOrder[vetva] || []).includes(pref)){
      const work=activeFacilityWork(s,pref);
      if(work)return work;
    }
    for(const id of facilityOrder[vetva] || []){
      const work=activeFacilityWork(s,id);
      if(work)return work;
    }
    return null;
  }
  function selectWork(p,id) {
    const s=cloneCity(p);
    if(Object.hasOwn(OBVODY,id)){
      if(!activeDistrictWork(s,id) || s.activeWork?.domy===id)return null;
      s.activeWork={...(s.activeWork || {}),domy:id};
      return {...p,vystavba:s};
    }
    if(Object.hasOwn(PROGRESSIVE_FACILITIES,id)){
      if(!activeFacilityWork(s,id))return null;
      const vetva=PREVADZKY[id];
      if(s.activeWork?.[vetva]===id)return null;
      s.activeWork={...(s.activeWork || {}),[vetva]:id};
      return {...p,vystavba:s};
    }
    return null;
  }
  function activePlotWork(s,vetva) {
    const plot=s.land.find(l=>landById[l.id]?.vetva===vetva && (l.progress || 0)<KROKY_PARCELY);
    return plot ? {id:plot.id,vetva,done:plot.progress || 0,total:KROKY_PARCELY} : null;
  }
  function staviaDom(p) { return Number.isInteger(p.prvyDom) && p.prvyDom < 10; }
  function obytneDomy(p,s) { return staviaDom(p) ? [] : ["06", ...houses.slice(0,s.steps.domy)]; }
  function city(p) {
    if (p.vystavba) return p.vystavba;
    const math=p.matematika || {};
    const badges=(math.odznaky || []).map(b=>"matematika/"+b);
    const steps=Object.fromEntries(Object.keys(VETVY).map(k=>[k,0]));
    const furthest=Math.max(0,...(p.postaveneDomy || []).map(id=>houses.indexOf(id)+1));
    steps.domy=Math.max(furthest,math.kroky || 0);
    return {steps, partial:{domy:math.spravneDoKroku || 0}, district:{}, levels:{}, land:[],
      carUp:0, permitsUsed:0, vouchersUsed:0, grade:"lower",
      tasks:{math:p.hviezdy || 0, factory:0, chemistry:0, repeats:0, fixes:0, streak:0, runs:0, badges}, subjects:{}};
  }
  function cloneCity(p) { return skopirovatJson(city(p)); }
  function districtOf(id) {return +id<=10?"sever":+id<=20?"juhozapad":"juhovychod";}
  function subjectTask(p,subject,s=city(p)){
    if(subject==="matematika")s.tasks.math++;
    if(subject==="chemia")s.tasks.chemistry++;
    p.vystavba=s;
  }
  function factoryCount(s) {return Math.min(4,Math.floor(s.steps.tovarne/3));}
  function progress(s,id) {
    switch(id) {
      case "GAR": return Math.min(10,s.steps.auto);
      case "TR": return Math.min(10,s.steps.draha);
      case "STD": return Math.min(5,s.steps.stadion);
      default: return Math.max(0,Math.min(3,s.steps.tovarne-3*(Number(id.slice(1))-1)));
    }
  }
  function built(s,id) {
    if (id==="GAR") return s.steps.auto>=1 || s.steps.domy>=30;
    return progress(s,id)>0;
  }
  function permits(s) {
    const t=s.tasks;
    return [t.factory>=150,t.badges.length>=5,t.repeats>=25,t.runs>=3].filter(Boolean).length-s.permitsUsed;
  }
  function vouchers(s) {
    const t=s.tasks;
    return [t.math>=300,t.chemistry>=150,t.badges.length>=10,t.fixes>=60,t.factory>=300].filter(Boolean).length-s.vouchersUsed;
  }
  function unlocked(s,land) {
    return s.steps[land.vetva]>=land.prah;
  }
  function upgrade(s,id) {
    if (Object.hasOwn(OBVODY,id)) {
      const level=s.district[id] || 1;
      if(level>=5)return null;
      const work=activeDistrictWork(s,id);
      const [,factories,cost]=PRAHY_STVRTI[level-1];
      const reqSteps=level===1?L1_DOMY_HOTOVO:PRAHY_STVRTI[0][0];
      if(work){
        return {level,target:work.target,cost,ready:false,inProgress:true,
          done:work.done,total:work.total,nextHouse:work.id,steps:reqSteps,factories};
      }
      const ready=s.steps.domy>=reqSteps && factoryCount(s)>=factories;
      return {level,target:level+1,cost,ready,inProgress:false,steps:reqSteps,factories};
    }
    if (Object.hasOwn(PROGRESSIVE_FACILITIES,id)) {
      const level=s.levels[id] || 1;
      if(level>=5)return null;
      const entry=PODKLADY_STAVBY.o3[level];
      const cost=id==="STD"?PRAHY_STADIONA[level-1][1]:entry.cena_minci;
      const reqSteps=id==="STD"?CASTI_STADIONA.length:L1_TOVARNE_HOTOVO;
      const work=activeFacilityWork(s,id);
      if(work){
        return {level,target:work.target,cost,ready:false,inProgress:true,progressive:true,
          done:work.done,total:work.total,steps:reqSteps};
      }
      const ready=s.steps[PREVADZKY[id]]>=reqSteps;
      return {level,target:level+1,cost,ready,inProgress:false,progressive:true,steps:reqSteps};
    }
    if (!Object.hasOwn(PREVADZKY,id)) return null;
    const level=s.levels[id] || 1;
    if (level===5) return null;
    const entry=PODKLADY_STAVBY.o3[level];
    const [steps,cost]=id==="STD"?PRAHY_STADIONA[level-1]:[entry.kroky_spolu,entry.cena_minci];
    return {level,cost,steps,ready:built(s,id) && s.steps[PREVADZKY[id]]>=steps};
  }
  // Only plots in the current catalogue contribute to prices, rewards and the map.
  // Keep purchase history in the player's account intact.
  function activeLand(s) {return s.land.filter(plot=>Object.hasOwn(landById,plot.id));}
  function landPrice(s) {return CENY_UZEMI[activeLand(s).filter(plot=>plot.paid).length];}
  function landBonus(s) {return 2*activeLand(s).length;}
  function itemPrice(base,factor,n) {return Math.round(base*factor**n/10)*10;}
  // All purchases are checked against the latest locked save, including the tier quoted by the UI.
  function buy(p,order) {
    const s=cloneCity(p), {type,id,method,expected}=order;
    let cost;
    if(type==="land"){
      const plot=landById[id];
      if(!plot || !unlocked(s,plot) || s.land.some(l=>l.id===id))return null;
      if(method==="permit"){if(permits(s)<1)return null;s.permitsUsed++;cost=0;}
      else if(method==="coins"){cost=landPrice(s);}else return null;
      s.land.push({id,progress:0,paid:method==="coins"});
    }else if(type==="upgrade"){
      const next=upgrade(s,id);
      if(!next?.ready || next.level!==expected)return null;
      const district=Object.hasOwn(OBVODY,id);
      if(method==="voucher"){if(!district || vouchers(s)<1)return null;s.vouchersUsed++;cost=0;}
      else if(method==="coins"){cost=next.cost;}else return null;
      if(district){
        s.districtWork={...(s.districtWork || {}),[id]:{target:next.level+1,done:0}};
        if(!s.activeWork?.domy || !activeDistrictWork(s,s.activeWork.domy))
          s.activeWork={...(s.activeWork || {}),domy:id};
      }else if(Object.hasOwn(PROGRESSIVE_FACILITIES,id)){
        s.facilityWork={...(s.facilityWork || {}),[id]:{target:next.level+1,done:0}};
        const branch=PREVADZKY[id];
        if(!s.activeWork?.[branch] || !activeFacilityWork(s,s.activeWork[branch]))
          s.activeWork={...(s.activeWork || {}),[branch]:id};
      }else{
        s.levels[id]=next.level+1;
      }
    }else return null;
    if(!Number.isFinite(cost) || (order.price!==undefined && cost!==order.price) || (p.mince || 0)<cost)return null;
    if(type==="upgrade" && !Object.hasOwn(PROGRESSIVE_FACILITIES,id) && p.tovarne3d?.[id]?.active)
      FactoryRules.settle(p.tovarne3d[id],id,expected,Date.now());
    return {...p,mince:(p.mince || 0)-cost,vystavba:s};
  }
  // Construction branches are chosen first. Logic is deliberately shared by
  // two projects in lower grades, never used to infer which project was chosen.
  function subjectFor(vetva,conf) {
    return {domy:"matematika",auto:"slovencina",
      tovarne:conf.jazyk==="sk"&&conf.rocnik>=3?"anglictina":"logika",
      draha:conf.rocnik>=5?"fyzika":"prirodoveda",
      stadion:conf.rocnik>=5?"chemia":"logika"}[vetva] ?? null;
  }
  const branchOrder=["domy","auto","tovarne","draha","stadion"];
  function branches(subject,conf) {
    return branchOrder.filter(vetva=>subjectFor(vetva,conf)===subject);
  }
  const KAPITOLY = Object.freeze({
    F1:  { domy: 1,  gar: false },
    STD: { domy: 3,  gar: false },
    GAR: { domy: 5,  gar: false },
    TR:  { domy: 6,  gar: true  },
    F2:  { domy: 7,  gar: false },
    F3:  { domy: 14, gar: false },
    F4:  { domy: 21, gar: false },
  });
  const PORADIE_KAPITOL = Object.freeze(["F1", "STD", "GAR", "TR", "F2", "F3", "F4"]);
  function odomknutaStavba(s,id) {
    if(!Object.hasOwn(KAPITOLY,id))return true;
    // Keep already-started or built targets unlocked for existing v7 saves.
    if(progress(s,id)>0 || (id==="GAR" && built(s,"GAR")))return true;
    const req=KAPITOLY[id];
    return s.steps.domy>=req.domy && (!req.gar || built(s,"GAR"));
  }
  function dalsieOdomknutie(s) {
    const id=PORADIE_KAPITOL.find(key=>!odomknutaStavba(s,key));
    if(!id)return null;
    const req=KAPITOLY[id];
    return {id,domy:req.domy,celkomDomy:req.domy+1,
      hotovoDomy:1+Math.min(houses.length,s.steps.domy),gar:req.gar,maGar:built(s,"GAR")};
  }
  function route(state,subject,vetva) {
    const conf=MestoPredmety.settings(state);
    if(conf.vek==null || state.priebeh.prvyDom!=null || !vetva || subjectFor(vetva,conf)!==subject)return null;
    const s=city(state.priebeh);
    if(zamknutaVetva(s,vetva))return null;
    return {vetva,ciel:cielVetvy(s,vetva)??null,
      jazyk:kodRozhrania(conf),rocnik:conf.rocnik};
  }
  const sameRoute=(a,b)=>!!a&&!!b&&a.vetva===b.vetva&&a.ciel===b.ciel&&a.jazyk===b.jazyk&&a.rocnik===b.rocnik;
  // A just-completed factory can legitimately change the physical card shown by
  // the existing next-question flow, without changing its selected branch.
  const sameBranch=(a,b)=>!!a&&!!b&&a.vetva===b.vetva&&a.jazyk===b.jazyk&&a.rocnik===b.rocnik;
  // Resolve the physical target before and after awarding a step from the same catalogue.
  const casti={auto:CASTI_AUTA,draha:CASTI_DRAHY,stadion:CASTI_STADIONA};
  const zariadenia={auto:"GAR",draha:"TR",stadion:"STD"};
  function rawCielVetvy(s,b){
    const n=s.steps[b];
    if(b==="domy"){
      if(n<houses.length)return houses[n];
      if(n===houses.length)return built(s,"GAR")?"k-parkom":"GAR";
      const park=Object.keys(PODKLADY_STAVBY.parky).find(id=>n<30+PODKLADY_STAVBY.parky[id].poradie);
      if(park)return park;
      return nextDistrictUpgrade(s)?.id || null;
    }
    if(b==="tovarne"){
      if(factoryCount(s)<4)return "F"+(factoryCount(s)+1);
      return nextFacilityUpgrade(s,"tovarne")?.id || activePlotWork(s,"tovarne")?.id || null;
    }
    if(b==="stadion"){
      if(n<CASTI_STADIONA.length)return "STD";
      return nextFacilityUpgrade(s,"stadion")?.id || activePlotWork(s,"stadion")?.id || null;
    }
    if(b==="draha"){
      if(n<CASTI_DRAHY.length)return "TR";
      return activePlotWork(s,"draha")?.id || null;
    }
    if(b==="auto")return n<CASTI_AUTA.length ? "GAR" : null;
    return null;
  }
  function cielVetvy(s,b){
    const id=rawCielVetvy(s,b);
    return id && odomknutaStavba(s,id) ? id : null;
  }
  function zamknutaVetva(s,b){
    const id=rawCielVetvy(s,b);
    return id && !odomknutaStavba(s,id) ? id : null;
  }
  function hranica(b){return casti[b]?.length || (b==="tovarne"?3:1);}
  // Called only once for a confirmed regular answer; bonus, exams and purchases never enter here.
  function answer(p,subject,b,correct,rules,day,flags={}) {
    if(!branchOrder.includes(b))throw Error("Unknown construction branch");
    MestoPrijem.update(p,Date.now(),"answer",null);
    const s=cloneCity(p);
    const daily=p.denneOdmeny && p.denneOdmeny.datum>=day?{...p.denneOdmeny}:{datum:day,mince:0,kroky:0};
    const hadStepLimit=daily.kroky>=rules.stropKrokov;
    const hadCoinLimit=daily.mince>=rules.stropMinci;
    const before=p.mince || 0;let coins=before;
    function credit(value){const net=Math.min(value,Math.max(0,rules.stropMinci-daily.mince));coins+=net;daily.mince+=net;}
    const result={};
    const uvod = staviaDom(p);
    if(correct){
      p.hviezdy=(p.hviezdy || 0)+1;credit(rules.odmena);
      const t=s.tasks;
      if(b==="tovarne")t.factory++;
      if(subject==="matematika")t.math++;
      if(subject==="chemia")t.chemistry++;
      if(flags.badge && !t.badges.includes(flags.badge))t.badges.push(flags.badge);
      if(flags.retry)t.repeats++;
      if(flags.fixed)t.fixes++;
      if(++t.streak===10){t.runs++;t.streak=0;}
      if(daily.kroky<rules.stropKrokov){
        if (uvod) p.prvyDom++;
        else s.partial[b]=(s.partial[b] || 0)+1;
        if (uvod ? p.prvyDom===10 : s.partial[b]>=rules.prahKroku) {
          daily.kroky++;
          result.krok=true;
          function advancePlot(){
            const plot=s.land.find(l=>landById[l.id]?.vetva===b && (l.progress || 0)<KROKY_PARCELY);
            if(plot){
              plot.progress=(plot.progress || 0)+1;
              result.parcela=plot.id;
              result.postupParcely=plot.progress;
              if(plot.progress>=KROKY_PARCELY)result.parcelaHotovo=true;
            }
          }
          if (uvod) {
            result.nastahovanie=true;
            advancePlot();
          } else {
            s.partial[b]-=rules.prahKroku;
            const dWork=b==="domy" && s.steps.domy>=L1_DOMY_HOTOVO ? nextDistrictUpgrade(s) : null;
            const fWork=(b==="tovarne" && factoryCount(s)>=4) || (b==="stadion" && s.steps.stadion>=CASTI_STADIONA.length) ? nextFacilityUpgrade(s,b) : null;
            const prevId=!dWork && !fWork ? cielVetvy(s,b) : null;
            const isPlotOnly=Boolean(prevId && Object.hasOwn(landById,prevId));
            if(dWork){
              const id=dWork.id;
              s.steps[b]++;
              const nextDone=dWork.done+1;
              const hotovo=nextDone>=dWork.total;
              s.districtWork={...(s.districtWork || {})};
              if(hotovo){
                s.district[dWork.district]=dWork.target;
                delete s.districtWork[dWork.district];
                if(!Object.keys(s.districtWork).length)delete s.districtWork;
                if(s.activeWork?.domy===dWork.district){
                  delete s.activeWork.domy;
                  if(!Object.keys(s.activeWork).length)delete s.activeWork;
                }
              }else{
                s.districtWork[dWork.district]={target:dWork.target,done:nextDone};
              }
              advancePlot();
              const dalsi=cielVetvy(s,b);
              result.stavba={id,faza:nextDone,celkom:dWork.total,
                prestavba:{district:dWork.district,from:dWork.from,to:dWork.target,hotovo},
                dalsi:dalsi && dalsi!==id ? dalsi : null};
            }else if(fWork){
              const id=fWork.id;
              s.steps[b]++;
              const nextDone=fWork.done+1;
              const hotovo=nextDone>=fWork.total;
              s.facilityWork={...(s.facilityWork || {})};
              if(hotovo){
                if(typeof FactoryRules!=="undefined" && p.tovarne3d?.[id]?.active)
                  FactoryRules.settle(p.tovarne3d[id],id,fWork.from,Date.now());
                s.levels[id]=fWork.target;
                delete s.facilityWork[id];
                if(!Object.keys(s.facilityWork).length)delete s.facilityWork;
                if(s.activeWork?.[b]===id){
                  delete s.activeWork[b];
                  if(!Object.keys(s.activeWork).length)delete s.activeWork;
                }
              }else{
                s.facilityWork[id]={target:fWork.target,done:nextDone};
              }
              advancePlot();
              const dalsi=cielVetvy(s,b);
              result.stavba={id,faza:nextDone,celkom:fWork.total,
                prestavba:{facility:id,from:fWork.from,to:fWork.target,hotovo},
                dalsi:dalsi && dalsi!==id ? dalsi : null};
            }else if(isPlotOnly){
              s.steps[b]++;
              advancePlot();
              if(result.parcelaHotovo){
                const dalsi=cielVetvy(s,b);
                if(dalsi && dalsi!==prevId)result.dalsiaParcela=dalsi;
              }
            }else{
              const id=prevId;
              s.steps[b]++;
              advancePlot();
              if(id){
                const dalsi=cielVetvy(s,b);
                const celkom=hranica(b);
                result.stavba={id,faza:celkom===1?1:progress(s,id),celkom,
                  dalsi:dalsi && dalsi!==id ? dalsi : null};
              }
              if(b==="domy" && s.steps.domy<=houses.length)result.dom=houses[s.steps.domy-1];
            }
          }
          credit(25+landBonus(s));
        }
      }
    }else{
      if(!flags.partial)s.tasks.streak=0;
      if(flags.partial)credit(rules.odmena/2);
      else if(!flags.noPenalty && daily.mince<rules.stropMinci)coins=Math.max(0,coins-2);
    }
    const nowStepLimit=daily.kroky>=rules.stropKrokov;
    const nowCoinLimit=daily.mince>=rules.stropMinci;
    if(nowStepLimit)result.limitKrokov=true;
    if(!hadStepLimit && nowStepLimit)result.limitKrokovNovy=true;
    if(nowCoinLimit)result.limitMinci=true;
    if(!hadCoinLimit && nowCoinLimit)result.limitMinciNovy=true;
    p.vystavba=s;p.denneOdmeny=daily;p.mince=coins;
    p.postaveneDomy=obytneDomy(p,s);
    return {...result,zmenaMinci:coins-before};
  }
  function ciele(state) {
    if(state.nastavenia.vek==null)return [];
    const p=state.priebeh;
    if(staviaDom(p))return [{id:"06",predmet:"matematika",postup:p.prvyDom,prah:10,faza:0}];
    const s=city(p), conf=MestoPredmety.settings(state);
    const targets=[];
    for(const vetva of branchOrder) {
      const predmet=subjectFor(vetva,conf), id=cielVetvy(s,vetva);
      if(!predmet||!id)continue;
      const rec=predmet==="matematika"?stavMatematiky(p):MestoPredmety.stateFor(p,predmet);
      const spolocnaGaraz=id==="GAR" && s.steps.domy===houses.length && !built(s,"GAR");
      const kluc=spolocnaGaraz && vetva==="domy" ? "garaz-domy" : id;
      const dWork=vetva==="domy" && s.steps.domy>=L1_DOMY_HOTOVO ? nextDistrictUpgrade(s) : null;
      const fWork=(vetva==="tovarne" && factoryCount(s)>=4) || (vetva==="stadion" && s.steps.stadion>=CASTI_STADIONA.length) ? nextFacilityUpgrade(s,vetva) : null;
      const pWork=!dWork && !fWork && Object.hasOwn(landById,id) ? activePlotWork(s,vetva) : null;
      const isDistrictPrestavba=Boolean(dWork && dWork.id===id);
      const isFacilityPrestavba=Boolean(fWork && fWork.id===id);
      const isParcela=Boolean(pWork && pWork.id===id);
      targets.push({id,kluc,predmet,vetva,podvozok:spolocnaGaraz && vetva==="auto",
        celkom:isDistrictPrestavba?dWork.total:isFacilityPrestavba?fWork.total:isParcela?pWork.total:hranica(vetva),
        postup:s.partial[vetva] || 0,prah:pravidlaOdmenMatematiky(rec).prahKroku,
        faza:isDistrictPrestavba?dWork.done:isFacilityPrestavba?fWork.done:isParcela?pWork.done:(PREVADZKY[id]?progress(s,id):0),
        stoji:isDistrictPrestavba || isFacilityPrestavba || isParcela || (!!PREVADZKY[id] && built(s,id)),
        ...(isDistrictPrestavba?{prestavba:{district:dWork.district,from:dWork.from,to:dWork.target}}
          :isFacilityPrestavba?{prestavba:{facility:fWork.id,from:fWork.from,to:fWork.target}}:{}),
        ...(isParcela?{parcela:true}:{})});
    }
    return targets;
  }
  function staveniska(state) {
    const seen=new Set();
    return ciele(state).filter(goal=>{
      if(goal.id==="k-parkom" || seen.has(goal.id))return false;
      seen.add(goal.id);return true;
    });
  }

  function treningy(state,goals=ciele(state)){
    if(state.nastavenia.vek==null || state.priebeh.prvyDom!=null)return [];
    const conf=MestoPredmety.settings(state), s=city(state.priebeh);
    return branchOrder.map(vetva=>({predmet:subjectFor(vetva,conf),vetva}))
      .filter(x=>x.predmet&&!goals.some(goal=>goal.vetva===x.vetva)&&!zamknutaVetva(s,x.vetva));
  }

  function view(p) {
    const s=city(p), ids=obytneDomy(p,s);
    const levels={},land=activeLand(s).map(plot=>({...plot}));
    for(const id of ids)levels[id]=id==="06"?HouseRules.home(p).level:houseLevel(s,id);
    for(const id of Object.keys(PREVADZKY))if(built(s,id))levels[id]=s.levels[id] || 1;
    const parks={};
    for(const [id,park] of Object.entries(PODKLADY_STAVBY.parky))if(s.steps.domy>=30+park.poradie)parks[id]=1;
    return {postaveneObjekty:Object.keys(levels),urovneObjektov:levels,parky:parks,
      vzhlad:{items:{...p.ozdoby},color:p.mesto?.farba || null,carUp:s.carUp,land,stages:Object.fromEntries(Object.keys(PREVADZKY).map(id=>[id,progress(s,id)]))},
      rozvoj:{land,ship:p.pristav3d?.ship||0,
        stages:Object.fromEntries(Object.keys(PREVADZKY).map(id=>[id,progress(s,id)]))}};
  }
  return {KAPITOLY,odomknutaStavba,zamknutaVetva,dalsieOdomknutie,subjectTask,ciele,treningy,staveniska,staviaDom,city,subjectFor,branches,route,sameRoute,sameBranch,built,progress,factoryCount,permits,vouchers,unlocked,upgrade,selectWork,landPrice,landBonus,itemPrice,buy,answer,view};
})();
