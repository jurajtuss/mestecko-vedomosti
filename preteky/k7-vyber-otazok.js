"use strict";
const K7Questions=(()=>{
 const data=typeof K7_QUESTION_BANK==="undefined"?null:K7_QUESTION_BANK;
 const revision=typeof K7_QUESTION_REVISION==="undefined"?null:K7_QUESTION_REVISION;
 const map=new Map();
 function pool(lang,grade){
  if(!K7Text.known(lang)||!Number.isInteger(grade)||grade<1||grade>9||data?.schema!==1)return null;
  const key=lang+"/"+grade;
  if(map.has(key))return map.get(key);
  const a=data.locales?.[lang]?.[grade];
  if(!Array.isArray(a))return null;
  const ids=new Map(),prompts=new Set();
  for(const z of a){
   if(!z||typeof z.id!=="string"||!z.id||typeof z.subject!=="string"||!z.subject||typeof z.subjectLabel!=="string"||!z.subjectLabel||typeof z.prompt!=="string"||!z.prompt||!Array.isArray(z.options)||z.options.length!==4||z.options.some(v=>typeof v!=="string"||!v)||new Set(z.options).size!==4||!Number.isInteger(z.correctIndex)||z.correctIndex<0||z.correctIndex>3||z.locale!==lang||Number(z.grade)!==grade||ids.has(z.id)||prompts.has(z.prompt))return null;
   ids.set(z.id,z);prompts.add(z.prompt);
  }
  if(ids.size<10||new Set(a.map(x=>x.subject)).size<3)return null;
  const out={a,ids};map.set(key,out);return out;
 }
 function draw(lang,grade,seed){
  const a=pool(lang,grade);
  if(!a||typeof seed!=="string"||!seed||seed.length>80)return null;
  let v=2166136261;
  for(const p of lang+"/"+grade+"/"+seed)v=Math.imul(v^p.codePointAt(0),16777619)>>>0;
  if(v===0)v=1;
  function rand(){v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296;}
  function shuffle(q){
   const b=[...q];for(let i=b.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[b[i],b[j]]=[b[j],b[i]];}
   return b;
  }
  const groups=new Map();
  for(const z of a.a)groups.get(z.subject)?.push(z)??groups.set(z.subject,[z]);
  const buckets=shuffle([...groups.values()]).map(shuffle),selected=[];
  while(selected.length<10){
   for(const b of buckets)if(b.length&&selected.length<10)selected.push(b.pop().id);
  }
  return selected;
 }
 function qFor(r,n=r.index){return pool(r.lang,r.grade)?.ids.get(r.questionIds?.[n]);}
 function good(r){
  if(!revision||r.qrev!==revision||!Array.isArray(r.questionIds)||r.questionIds.length!==10||new Set(r.questionIds).size!==10)return false;
  const ids=draw(r.lang,r.grade,r.seed);
  return !!ids&&ids.every((q,i)=>q===r.questionIds[i]);
 }
 return {revision,pool,draw,qFor,good};
})();
