import assert from 'node:assert/strict';
import {runtime,config,evidence} from './vlna1-runtime.mjs';
const {run}=runtime();
const {H,P,U,math,random}=run('({H:MestoHistoria,P:MestoPredmety,U:MestoUcivo,math:matematikaPreRocnik,random:nahodaSoSemienkom})');
const stats=[],traces=[],bonus=[];
for(const grade of [1,2,3,4,5,6,7,8,9]){
 for(const subject of ['matematika','logika']){
 const pool=subject==='matematika'?math(1,grade):P.regularPool(subject,{uroven:1},config('sk',grade)).map(q=>({...q,prompt:U.view(q,'sk').prompt}));
 const size=new Set(pool.map(H.wording)).size;
 for(const seed of [173,947]){
 const s={},rng=random(seed),last=new Map(),types=new Map(),words=new Set(),ids=new Set(),steps=[];
 let minDistance=Infinity,immediate=0,afterTwo=0,avoidableType=0,forcedType=0,uniqueFirstPass;
 for(let i=0;i<2*size+3;i++){
   const h=H.history(s),q=H.order(pool,h,rng)[0],k=H.wording(q),id=q.idOtazky,f=H.family(q);
   const distance=i-Math.max(last.get(id)??-Infinity,last.get(k)??-Infinity);
   if(distance===1)immediate++;
   if(distance===2)afterTwo++;
   if(subject==='logika'&&i-types.get(f)<=2){
     const u=H.usage(q,h),gap=Math.min(20,Math.floor(pool.length/2));
     if(pool.some(t=>{const v=H.usage(t,h);return v.count===u.count&&v.age>gap&&i-(types.get(H.family(t))??-Infinity)>2}))avoidableType++;
     else forcedType++;
   }
   minDistance=Math.min(minDistance,distance);
   last.set(id,i);last.set(k,i);types.set(f,i);words.add(k);ids.add(id);
   if(i+1===size)uniqueFirstPass=words.size;
   steps.push([id,q.texty?.sk??q.prompt,k,f,distance===Infinity?null:distance]);
   assert.equal(H.record(s,q,'show'+i,'hra'),true);
   assert.equal(H.record(s,q,'show'+i,'hra'),false);
 }
 const row={version:'vlna1',locale:'sk',grade,subject,level:1,mode:'hra',filters:'regular L1, no scheduled returns',seed,rows:pool.length,normalized:size,meanings:'individuálne neposúdené',types:types.size,shown:steps.length,firstPass:uniqueFirstPass/size,uniqueIds:ids.size,minDistance,immediate,afterTwo,avoidableType,forcedType,unsuitable:'K04 otvorené',evidence:traces.length};
 stats.push(row);traces.push(steps);
 if(immediate||afterTwo||avoidableType||uniqueFirstPass!==size||ids.size<pool.length)console.log(row);
 assert.equal(immediate+afterTwo+avoidableType,0);assert.equal(uniqueFirstPass,size);
 }
 }
}
for(const lang of ['sk','en','de','ru','zh-Hans','ja','hi'])for(let grade=1;grade<=4;grade++)for(let level=1;level<=9;level++){
 const cfg=config(lang,grade,level),list=P.bonusPool('prirodoveda',Math.min(9,level+1),level,cfg);
 const exact=list.filter(q=>U.isExactScienceId(q.idOtazky));
 const usable=exact.filter(task=>{
   const q=P.shown({task,kind:'bonus',shuffle:0.14},'prirodoveda',{uroven:level},cfg);
   return q?.required===1&&q.answers.length===1&&q.options.includes(q.answers[0]);
 });
 bonus.push({lang,grade,level,raw:list.length,exact:exact.length,usable:usable.length});
 assert.ok(usable.length>=60,JSON.stringify(bonus.at(-1)));
}
evidence('cykly',stats);evidence('poradie',traces);evidence('bonus',bonus);
console.log('PASS',stats.length,'sequences, displays',stats.reduce((n,r)=>n+r.shown,0),'min distance',Math.min(...stats.map(r=>r.minDistance)),'forced logic types',stats.reduce((n,r)=>n+r.forcedType,0),'bonus',bonus.length);
