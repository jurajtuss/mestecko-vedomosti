"use strict";

const MestoGarazObchodAuta = (() => {
  const capacity=3;
  const prices=Object.freeze({roadster:0,k01:300,k02:500,k03:700,k04:900,k05:1100,k06:1300});
  const ids=Object.freeze(Object.keys(prices));
  const known=id=>typeof id==="string"&&Object.hasOwn(prices,id);
  const rec=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
  function garage(s) {
    const town=MestoStavba.city(s.priebeh);
    return MestoStavba.built(town,"GAR")&&s.priebeh.prvyDom==null&&s.nastavenia.vek!=null;
  }
  const completed=s=>MestoStavba.city(s.priebeh).steps.auto>=10;
  const ownable=s=>garage(s)&&completed(s);
  function inventory(s) {
    const x=s.priebeh.garazAutaV1;
    // Going from a v6 save with no shop field costs nothing and changes no old record.
    if(x===undefined)return {rev:0,owned:completed(s)?{roadster:{paid:0,lot:0}}:{}};
    if(!rec(x)||!rec(x.owned)||!Number.isSafeInteger(x.rev)||x.rev<1)return null;
    const entries=Object.entries(x.owned),seen=new Set();
    if(entries.length>capacity)return null;
    for(const [id,v] of entries){
      if(!known(id)||!rec(v)||!Number.isSafeInteger(v.paid)||v.paid<0||
          !Number.isSafeInteger(v.lot)||v.lot<0||v.lot>x.rev||seen.has(v.lot)||
          (id==="roadster"?(v.paid!==0):(v.paid===0||v.lot===0)))return null;
      seen.add(v.lot);
    }
    return x;
  }
  function lot(s,id) {
    const x=inventory(s);
    return x&&known(id)&&Object.hasOwn(x.owned,id)?x.owned[id].lot:null;
  }
  const canWork=(s,id,expected)=>ownable(s)&&lot(s,id)!==null&&(expected===undefined||lot(s,id)===expected);
  function view(s) {
    const g=garage(s),complete=completed(s),x=inventory(s);
    const owned=x?Object.entries(x.owned).sort((a,b)=>a[1].lot-b[1].lot).map(([id,v])=>({id,lot:v.lot,sale:Math.floor(v.paid/2)})):[];
    return {visible:g,available:g&&complete&&!!x,healthy:!!x,complete,rev:x?.rev??null,owned,capacity};
  }
  function quote(s,claim){
    const p=s.priebeh,x=inventory(s);
    if(!rec(claim)||!known(claim.id)||!x||!garage(s))return {status:"obchodNeplatny"};
    if(!completed(s))return {status:"obchodZamknuty"};
    const {id,kind,rev}=claim;
    if((kind==="buy"&&id==="roadster")||(kind==="reclaim"&&id!=="roadster")||
        !["buy","sell","reclaim"].includes(kind))return {status:"obchodNeplatny"};
    if(!Number.isSafeInteger(rev)||x.rev!==rev||rev>=Number.MAX_SAFE_INTEGER)return {status:"obchodMedzicasom"};
    const has=Object.hasOwn(x.owned,id),coins=p.mince??0;
    if(!Number.isFinite(coins)||coins<0||coins>Number.MAX_SAFE_INTEGER)return {status:"obchodNeplatny"};
    let paid,amount;
    const owned={...x.owned};
    if(kind==="sell"){
      if(!has)return {status:"obchodNieJeTvoje"};
      amount=Math.floor(owned[id].paid/2);
      if(coins>Number.MAX_SAFE_INTEGER-amount)return {status:"obchodNeplatny"};
      delete owned[id];
    }else{
      if(has)return {status:"obchodUzMas"};
      if(Object.keys(owned).length>=capacity)return {status:"obchodPlny"};
      paid=prices[id];
      if(coins<paid)return {status:"obchodMaloMinci"};
      amount=-paid;
      owned[id]={paid,lot:rev+1};
    }
    return {status:kind==="sell"?"obchodPredane":kind==="reclaim"?"obchodVratene":"obchodKupene",
      priebeh:{...p,...(amount?{mince:coins+amount}:{}),garazAutaV1:{rev:rev+1,owned}}};
  }
  return {capacity,ids,prices,known,view,quote,canWork,lot};
})();
