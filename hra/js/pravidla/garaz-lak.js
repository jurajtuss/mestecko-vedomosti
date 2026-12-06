"use strict";

const MestoGarazLak = (() => {
  const price=100, defaultCar="roadster";
  const carDefinition=(p)=>Object.freeze({palette:Object.freeze(p),defaultId:Object.keys(p)[0]});
  const cars=Object.freeze({
    roadster:carDefinition({"roadster-red":"#a9512e","roadster-petrol":"#27546d","roadster-forest":"#375d48"}),
    k01:carDefinition({"k01-petrol":"#31547c","k01-moss":"#3c6c4c","k01-plum":"#743d61"}),
    k02:carDefinition({"k02-gold":"#ea8807","k02-glacier":"#378ca5","k02-crimson":"#b74045"}),
    k03:carDefinition({"k03-red":"#c02b1d","k03-marine":"#307b6b","k03-violet":"#783f95"}),
    k04:carDefinition({"k04-amethyst":"#86338c","k04-copper":"#a75d3d","k04-deepblue":"#375a87"}),
    k05:carDefinition({"k05-emerald":"#146d50","k05-ruby":"#873748","k05-bayblue":"#316a98"}),
    k06:carDefinition({"k06-pearl":"#dfd2c7","k06-silver":"#a7b3bd","k06-sand":"#d8ad79"}),
  });
  const config=car=>Object.hasOwn(cars,car)?cars[car]:null;
  const cost=(id,car=defaultCar)=>id===config(car)?.defaultId?0:price;
  function current(p,car){
    const definition=config(car);if(!definition)return null;
    const t=p.garazLakL1;
    if(t===undefined)return {id:definition.defaultId,rev:0};
    if(!t||typeof t!=="object"||Array.isArray(t))return null;
    const c=t[car];
    if(c===undefined)return {id:definition.defaultId,rev:0};
    if(!c||!Object.hasOwn(definition.palette,c.id)||!Number.isSafeInteger(c.rev)||c.rev<1)return null;
    return {id:c.id,rev:c.rev};
  }
  function view(s,car=defaultCar){
    const c=current(s.priebeh,car);
    const available=!!c&&MestoGarazObchodAuta.canWork(s,car);
    return {available,id:c?.id??config(car)?.defaultId??null,rev:c?.rev??0};
  }
  function quote(s,id,expectedRev,car=defaultCar,lot){
    const p=s.priebeh,c=view(s,car);
    if(!c.available||typeof id!=="string"||!Object.hasOwn(config(car).palette,id))return {status:"garazLakNeplatny"};
    if(lot!==undefined&&!MestoGarazObchodAuta.canWork(s,car,lot))return {status:"garazLakMedzicasom"};
    if(c.id===id)return {status:"garazLakBezZmeny"};
    if(c.rev!==expectedRev||c.rev>=Number.MAX_SAFE_INTEGER)return {status:"garazLakMedzicasom"};
    const amount=cost(id,car),coins=p.mince??0;
    if(amount>0&&(!Number.isFinite(coins)||coins>Number.MAX_SAFE_INTEGER||coins<amount))return {status:"garazLakMaloMinci"};
    // Free restoration changes just this car's color and revision. It never credits a previous charge.
    return {status:"garazLakPotvrdeny",priebeh:{...p,...(amount>0?{mince:coins-amount}:{}),
      garazLakL1:{...p.garazLakL1,[car]:{id,rev:c.rev+1}}}};
  }
  return {cars,defaultCar,palette:cars.roadster.palette,defaultId:cars.roadster.defaultId,cost,view,quote};
})();
