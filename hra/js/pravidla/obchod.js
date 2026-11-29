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
      if(!owned || typeof action!=="boolean" || items[id]===action)return null;
      items[id]=action;
    }
    if(items[id] && MestoTovar.seasons.includes(id)){
      for(const other of MestoTovar.seasons)if(other!==id && items[other])items[other]=false;
    }
    return {...p,mince:coins,ozdoby:items};
  }
  function town(p,key,value){
    if(key==="meno" && typeof value==="string")value=Array.from(value.trim()).slice(0,40).join("");
    else if(key==="farba" && (value===null || MestoTovar.colors.includes(value))) {}
    else if(key==="osvetlenie" && ["den","noc"].includes(value)) {}
    else return null;
    return {...p,mesto:{...p.mesto,[key]:value}};
  }
  return {change,town};
})();
