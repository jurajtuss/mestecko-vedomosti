"use strict";

const MestoStavba = (() => {
  const houses = Array.from({length:30}, (_,i)=>String(i+1).padStart(2,"0")).filter(id=>id!=="06");
  const landById = Object.fromEntries(PARCELY.map(p=>[p.id,p]));
  const sum = object=>Object.values(object).reduce((a,b)=>a+b,0);
  function city(p) {
    if (p.vystavba) return p.vystavba;
    const math=p.matematika || {};
    const badges=(math.odznaky || []).map(b=>"matematika/"+b);
    const steps=Object.fromEntries(Object.keys(VETVY).map(k=>[k,0]));
    const furthest=Math.max(0,...(p.postaveneDomy || []).map(id=>houses.indexOf(id)+1));
    steps.domy=Math.max(furthest,math.kroky || 0);
    return {steps, partial:{domy:math.spravneDoKroku || 0}, district:{}, levels:{}, land:[],
      carUp:0, players:[1,1,1,1,1], permitsUsed:0, vouchersUsed:0, grade:"lower",
      tasks:{math:p.hviezdy || 0, factory:0, chemistry:0, repeats:0, fixes:0, streak:0, runs:0, badges}, subjects:{}};
  }
  function cloneCity(p) { return skopirovatJson(city(p)); }
  function districtOf(id) {return +id<=10?"sever":+id<=20?"juhozapad":"juhovychod";}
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
      if(level===5)return null;
      const [steps,factories,cost]=PRAHY_STVRTI[level-1];
      const ready=s.steps.domy>=steps && factoryCount(s)>=factories;
      return {level,cost,ready,steps,factories};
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
  function teamStrength(s) {return sum(s.players)+Math.max(0,s.steps.stadion-5)+2*(s.levels.STD || 1);}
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
      (district?s.district:s.levels)[id]=next.level+1;
    }else if(type==="car"){
      if(method!=="coins" || !built(s,"GAR") || s.carUp>=8 || expected!==s.carUp)return null;
      cost=itemPrice(300,1.3,s.carUp);s.carUp++;
    }else if(type==="player"){
      if(method!=="coins" || !Number.isInteger(id) || id<0 || id>=s.players.length || s.steps.stadion<5 ||
        s.players[id]>=10 || s.players[id]!==expected)return null;
      cost=itemPrice(150,1.35,s.players[id]-1);s.players[id]++;
    }else return null;
    if(!Number.isFinite(cost) || (order.price!==undefined && cost!==order.price) || (p.mince || 0)<cost)return null;
    return {...p,mince:(p.mince || 0)-cost,vystavba:s};
  }
  function branch(subject,lang) {
    return {matematika:"domy",slovencina:"auto",anglictina:"tovarne",chemia:"stadion",
      fyzika:"draha",prirodoveda:"draha",logika:lang==="en"?"tovarne":"logika"}[subject];
  }
  // Called only once for a confirmed regular answer; bonus, exams and purchases never enter here.
  function answer(p,subject,lang,correct,rules,day,flags={}) {
    MestoPrijem.update(p,Date.now(),"answer",null);
    const s=cloneCity(p), b=branch(subject,lang);
    if(!b)throw Error("Unknown school subject");
    const daily=p.denneOdmeny && p.denneOdmeny.datum>=day?{...p.denneOdmeny}:{datum:day,mince:0,kroky:0};
    const before=p.mince || 0;let coins=before;
    function credit(value){const net=Math.min(value,Math.max(0,rules.stropMinci-daily.mince));coins+=net;daily.mince+=net;}
    const result={};
    if(correct){
      p.hviezdy=(p.hviezdy || 0)+1;credit(rules.odmena);
      const t=s.tasks;
      if(b==="tovarne")t.factory++;if(b==="domy")t.math++;if(b==="stadion")t.chemistry++;
      if(flags.badge && !t.badges.includes(flags.badge))t.badges.push(flags.badge);
      if(flags.retry)t.repeats++;
      if(flags.fixed)t.fixes++;
      if(++t.streak===10){t.runs++;t.streak=0;}
      if(daily.kroky<rules.stropKrokov){
        s.partial[b]=(s.partial[b] || 0)+1;
        if(s.partial[b]>=rules.prahKroku){
          s.partial[b]-=rules.prahKroku;s.steps[b]++;daily.kroky++;result.krok=true;
          if(b==="domy" && s.steps.domy<=houses.length)result.dom=houses[s.steps.domy-1];
          const plot=s.land.find(l=>landById[l.id]?.vetva===b && l.progress<KROKY_PARCELY);
          if(plot){plot.progress++;result.parcela=plot.id;}
          credit(25+landBonus(s));
        }
      }
    }else{
      s.tasks.streak=0;
      if(flags.partial)credit(rules.odmena/2);
      else if(daily.mince<rules.stropMinci)coins=Math.max(0,coins-2);
    }
    p.vystavba=s;p.denneOdmeny=daily;p.mince=coins;
    p.postaveneDomy=["06",...houses.slice(0,s.steps.domy)];
    return {...result,zmenaMinci:coins-before};
  }
  function view(p) {
    const s=city(p), ids=["06",...houses.slice(0,s.steps.domy)];
    const levels={},land=activeLand(s).map(plot=>({...plot}));
    for(const id of ids)levels[id]=id==="06"?HouseRules.home(p).level:(s.district[districtOf(id)] || 1);
    for(const id of Object.keys(PREVADZKY))if(built(s,id))levels[id]=s.levels[id] || 1;
    const parks={};
    for(const [id,park] of Object.entries(PODKLADY_STAVBY.parky))if(s.steps.domy>=30+park.poradie)parks[id]=1;
    return {postaveneObjekty:Object.keys(levels),urovneObjektov:levels,parky:parks,
      vzhlad:{items:{...p.ozdoby},color:p.mesto?.farba || null,carUp:s.carUp,land,stages:Object.fromEntries(Object.keys(PREVADZKY).map(id=>[id,progress(s,id)]))},
      rozvoj:{land,
        stages:Object.fromEntries(Object.keys(PREVADZKY).map(id=>[id,progress(s,id)]))}};
  }
  return {city,branch,built,progress,factoryCount,permits,vouchers,unlocked,upgrade,landPrice,landBonus,teamStrength,itemPrice,buy,answer,view};
})();
