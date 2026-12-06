"use strict";

const MestoGarazLak = (() => {
  const price=100, car="roadster", defaultId="roadster-red";
  const cost=id=>id===defaultId?0:price;
  const palette=Object.freeze({
    "roadster-red":"#a9512e", // stock uses its original GLB material; this is only its swatch
    "roadster-petrol":"#27546d",
    "roadster-forest":"#375d48",
  });
  function current(p){
    const t=p.garazLakL1;
    if(t===undefined)return {id:defaultId,rev:0};
    if(!t||typeof t!=="object"||Array.isArray(t))return null;
    const c=t[car];
    if(c===undefined)return {id:defaultId,rev:0};
    if(!c||!Object.hasOwn(palette,c.id)||!Number.isSafeInteger(c.rev)||c.rev<1)return null;
    return {id:c.id,rev:c.rev};
  }
  function view(s){
    const p=s.priebeh, c=current(p),town=MestoStavba.city(p);
    const available=!!c && MestoStavba.built(town,"GAR") && town.steps.auto>=10 && (town.levels.GAR||1)===1 &&
       p.prvyDom==null && s.nastavenia.vek!=null;
    return {available,id:c?.id??defaultId,rev:c?.rev??0};
  }
  function quote(s,id,expectedRev){
    const p=s.priebeh,c=view(s);
    if(!c.available||typeof id!=="string"||!Object.hasOwn(palette,id))return {status:"garazLakNeplatny"};
    if(c.id===id)return {status:"garazLakBezZmeny"};
    if(c.rev!==expectedRev||c.rev>=Number.MAX_SAFE_INTEGER)return {status:"garazLakMedzicasom"};
    const amount=cost(id),coins=p.mince??0;
    if(amount>0&&(!Number.isFinite(coins)||coins>Number.MAX_SAFE_INTEGER||coins<amount))return {status:"garazLakMaloMinci"};
    // Free restoration changes just this car's color and revision. It never credits a previous charge.
    return {status:"garazLakPotvrdeny",priebeh:{...p,...(amount>0?{mince:coins-amount}:{}),
      garazLakL1:{...p.garazLakL1,[car]:{id,rev:c.rev+1}}}};
  }
  return {palette,defaultId,cost,view,quote};
})();
