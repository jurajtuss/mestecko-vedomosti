"use strict";
const MestoObchod = (() => {
  function change(p,id,action) {
    const item=MestoTovar.items.find(i=>i.id===id);
    if(!item)return null;
    const items={...p.ozdoby},owned=Object.hasOwn(items,id);
    let coins=p.mince || 0;
    if(action==="buy"){
      if(owned || coins<item.price)return null;
      coins-=item.price;items[id]=true;
    }else{
      if(MestoTovar.seasons.includes(id) || !owned || typeof action!=="boolean" || items[id]===action)return null;
      items[id]=action;
    }
    return {...p,mince:coins,ozdoby:items};
  }
  const townPrice=50;
  const townName=value=>Array.from(value.trim()).slice(0,40).join("");
  function quoteTown(p,key,value,defaultName) {
    if(key==="meno" && typeof value==="string"){
      value=townName(value);
      if(value===defaultName)value="";
    }else if(key!=="farba" || (value!==null && !MestoTovar.colors.includes(value)))return null;
    const previous=p.mesto?.[key]??(key==="meno"?"":null);
    if(value===previous)return null;
    return {value,cost:value ? townPrice : 0};
  }
  function town(p,key,value,defaultName) {
    const quote=quoteTown(p,key,value,defaultName),coins=p.mince??0;
    if(!quote || !Number.isFinite(coins) || coins<quote.cost || coins>Number.MAX_SAFE_INTEGER)return null;
    return {...p,mince:coins-quote.cost,mesto:{...p.mesto,[key]:quote.value}};
  }
  return {change,town,quoteTown,townPrice};
})();
