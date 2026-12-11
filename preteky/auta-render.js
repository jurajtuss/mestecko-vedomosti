"use strict";
const K7AutoView=(()=>{
const paintNodes=["K29_03_01","K29_03_02","K29_03_11","K29_03_12","S04_BOCNICA_L","S04_BOCNICA_P","S04_KRIDLO"];
const initialPaint="Lak – pálená červená";
const locations={
 k01:"AUTO01_MODRE_KUPE_ORIGIN",k02:"AUTO02_ZLATY_SPRINT_ORIGIN",k03:"AUTO03_CERVENY_KLIN_ORIGIN",
 k04:"AUTO04_FIALOVY_VLK_ORIGIN",k05:"AUTO05_SMARAGDOVY_OBLUK_ORIGIN",k06:"AUTO06_PERLETOVA_STRELA_ORIGIN",
};
const pigment={
 k01:{"Autorská maľba · živica a pigment z karty":"pigment","Petrolejový lak":"solid"},
 k02:{"Zlatý lak · výtvarný pigment z karty K02":"pigment","Medovo zlatý lak · pracovná farba":"solid"},
 k03:{"Lak K03 · žeravočervený pigment z predlohy":"pigment","Červená · lom plechu":"solid",
      "Červená · tieň pod plecom":"solid","Červená · ostrá hrana":"solid"},
 k06:{"Lak K06 · teplá perleť":"pigment","Perleť K06 · tón v hranách":"solid",
      "S2 · Oceľovomodré štítky":"hood","S4 · Saténový tyrkysový most":"bridge"},
 k04:{"Lak K04 · teplý ametystový pigment":"pigment",
     "Ametyst · svetlý lom kapoty":"solid","Ametyst · členenie prahu":"solid","Ametyst · tmavší nosník":"solid",
     "V2 · jasný ametyst na hrane čelnej plochy":"solid","V2 · ametyst plecného lomu blatníka":"solid"},
 k05:{"Lak K05 · teplý smaragd":"pigment","Lak K05 · hlboký smaragd lomu":"solid","Lak K05 · plynulý farebný lem nárazníkov":"transition"},
};
function slotRole(ob,car,mat){
 const table=pigment[car];
 if(!Object.hasOwn(table,mat.name))return null;
 if(car==="k01"&&table[mat.name]==="pigment"){
  const host=ob.name+" "+(ob.parent?.name||"");
  if(!host.includes("C01_Karoséria"))return null; // Same stock material also serves both rear optics.
 }
 return table[mat.name];
}

function paintDisplay(T,v,id){
 if(!Object.hasOwn(v.base.palette,id))id=v.base.defaultId;
 if(v.paint===id)return;
 v.paint=id;
 for(const {ob,original,mats,role} of v.meshList){
  if(id===v.base.defaultId||!role.some(Boolean)){ob.material=original;continue;}
  const M=mats.map((m,i)=>{
   const part=role[i];if(!part)return m;
   const key=m.uuid+"/"+id;if(v.cache.has(key))return v.cache.get(key);
   const v1=m.clone();
   if(part==="solid"){
    const srcColor=m.color.getRGB(new T.Color(),T.SRGBColorSpace);
    const baseStock=new T.Color(v.base.palette[v.base.defaultId]).getRGB(new T.Color(),T.SRGBColorSpace);
    const next=new T.Color(v.base.palette[id]).getRGB(new T.Color(),T.SRGBColorSpace);
    const d=.40*(srcColor.r-baseStock.r)+.44*(srcColor.g-baseStock.g)+.16*(srcColor.b-baseStock.b);
    v1.color.setRGB(...["r","g","b"].map((k)=>T.MathUtils.clamp(next[k]+d*.97+(srcColor[k]-baseStock[k]-d)*.23,0,1)),T.SRGBColorSpace);
   }else{
    if(!m.map)throw Error("Chýba pôvodná textúra: "+m.name);
    const map=m.map.clone();
    // Texture.clone() shares the Source. Replace the Source, don't assign into the stock object.
    map.source=new T.Source(v.maps.get(id+"/"+part));map.needsUpdate=true;v1.map=map;
   }
   v.cache.set(key,v1);return v1;
  });
  ob.material=Array.isArray(original)?M:M[0];
 }
}
async function load(T,loader,car,stage,id){
 const base=MestoGarazLak.cars[car],paint=id??base.defaultId,changed=paint!==base.defaultId;
 if(!Object.hasOwn(base.palette,paint))throw Error("Neplatný farebný profil v Garáži.");
 if(car==="roadster"){
  const g=await loader.loadAsync("../hra/garaz-l1/roadster.glb"),root=g.scene.getObjectByName("ROADSTER_K29_ORIGIN");
  if(!root)throw Error("Chýba schválený Roadster.");
  for(const node of [...root.children]){
   const q=node.userData;node.visible=(q.upgrade_min??0)<=stage&&stage<(q.upgrade_hide_at??6);
  }
  let slots=0;
  if(changed)for(const logical of paintNodes)root.getObjectByName(logical)?.traverse(o=>{
   if(!o.isMesh)return;
   const adjust=m=>{
    if(m.name!==initialPaint)return m;
    slots++;const v=m.clone();v.color.set(base.palette[paint]);return v;
   };
   o.material=Array.isArray(o.material)?o.material.map(adjust):adjust(o.material);
  });
  if(changed&&slots!==7)throw Error("Pôvodný lak auta Roadster sa nezhoduje.");
  return {root,info:{car,stage,paint,slots,visible:root.children.filter(n=>n.visible).length}};
 }
 const url="../hra/garaz-l1/lak-stage/"+car;
 const [table,raw]=await Promise.all([fetch(url+".json"),fetch(url+".bin")]);
 if(!table.ok||!raw.ok)throw Error("Missing garage car");
 const spec=(await table.json())[stage],bytes=new Uint8Array(await raw.arrayBuffer());
 const head=atob(spec.prefix),output=new Uint8Array(spec.bytes);let pos=0;
 for(let k=0;k<head.length;k++)output[pos++]=head.charCodeAt(k);
 for(const [a,n] of spec.segments){
  if(!Number.isSafeInteger(a)||!Number.isSafeInteger(n)||a<0||n<=0||a+n>bytes.length||pos+n>output.length)throw Error("Invalid garage pack");
  output.set(bytes.subarray(a,a+n),pos);pos+=n;
 }
 if(pos!==output.length)throw Error("Incomplete garage car");
 const buffer=output.buffer,digest=await crypto.subtle.digest("SHA-256",buffer);
 const key=Array.from(new Uint8Array(digest),q=>q.toString(16).padStart(2,"0")).join("");
 if(key!==K7Auta.assets[car][stage])throw Error("Verzia modelu sa nezhoduje.");
 const g=await loader.parseAsync(buffer,"../hra/garaz-l1/lak-stage/"),root=g.scene.getObjectByName(locations[car]);
 if(!root)throw Error("Chýba schválený model auta "+car);
 const roles={},meshList=[];
 root.traverse(ob=>{
  if(!ob.isMesh)return;
  const mats=Array.isArray(ob.material)?ob.material:[ob.material],role=mats.map(m=>slotRole(ob,car,m));
  for(const z of role)if(z)roles[z]=(roles[z]||0)+1;
  meshList.push({ob,original:ob.material,mats,role});
 });
 if(!roles.pigment||!roles.solid||(car==="k05"&&!roles.transition))throw Error("Chýba pôvodná plocha laku.");
 if(changed){
  const textures=new T.TextureLoader();
  const maps=new Map(await Promise.all(Object.keys(roles).filter(x=>x!=="solid").map(async part=>{
   const t=await textures.loadAsync("../hra/garaz-l1/lak-modely/"+paint+"-"+part+".png"),im=t.image;
   t.dispose();return [paint+"/"+part,im];
  })));
  paintDisplay(T,{base,meshList,maps,cache:new Map()},paint);
 }
 return {root,info:{car,stage,paint,roles,sha256:key}};
}
return {load};
})();
