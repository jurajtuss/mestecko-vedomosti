// Targeted acceptance checks for the new native bank. Pass an output directory for traces.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runtime,config,read,evidence} from './vlna1-runtime.mjs';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import {LOCALES} from '../hra/garaz-kos/grade-proof.mjs';
import '../preteky/stav-otazok-kos.js';
import {project} from '../preteky/kos-preteky.mjs';
import {validQuestion} from '../futbal/otazky/kos-format.mjs';
const loader=createGarageLoader(p=>readFile(new URL('../hra/garaz-kos/'+p,import.meta.url)));
const {run}=runtime();
const {H,A,T,math,random}=run('({H:MestoHistoria,A:MestoOdpovede,T:MestoPrekladUloh,math:matematikaPreRocnik,random:nahodaSoSemienkom})');
// Run the private production localizer in the same context without exporting a test hook.
const garage=run('(()=>{'+read('hra/js/pravidla/garaz-upravy.js').replace('return {open,submit,view,offered,','return {mathQuestion,open,submit,view,offered,')+';return MestoGarazUpravy.mathQuestion;})()');
const counts=new Map([[1,80],[3,40],[4,60],[6,20],[7,40],[8,40]]);
const expected={
 pred:a=>a-1,za:a=>a+1,min:Math.min,max:Math.max,troj:s=>[...s].filter(ch=>ch==='t').length,
 poz:s=>s.search(/s/)+1,domino:(x,y)=>(x+y).length,ubudlo:(n,m)=>n-m,
 stovky:n=>Number(String(n).at(-3)),zloz:(...n)=>Number(n.join('')),desat:n=>n-n%10+(n%10>=5?10:0),minuty:(a,b)=>a*60+b,
 obdlznik:(a,b)=>a+a+b+b,trojuholnik:(a,b,c)=>{assert.ok(a+b>c);return a+b+c},
 cesta:(a,b,c,d)=>(60*c+d)-(60*a+b),stuha:(a,b)=>100*a+b,vydavok:(a,b)=>a-b,kniznica:(a,b,c)=>a-c+b,
 uhol:(a,b)=>180-(a+b),priemer:(a,b,c)=>(c+b+a)/3,pomer:(a,b,c)=>b*c/a,plan:(a,b)=>b*(a/100),
 listky:(a,b,c)=>b*c/a,kvader:(a,b,c)=>c*b*a,trojobsah:(a,b)=>a/2*b,lichobeznik:(a,b,c)=>a*c+(b-a)*c/2,
 stvrty:(a,b,c)=>360-(a+b+c),polomer:d=>d/2
};
const added=q=>/^mat-[1-9]-a-/.test(q.idOtazky||q.id);
const types=new Map(),inventory=[],localized=[],cycles=[],shortened=[],seq=[];
const numbers=s=>s.match(/[0-9]+/g)?.sort().join('/')||'';
const native={de:/[a-zA-Zäöü]/u,ru:/\p{Script=Cyrillic}/u,ja:/[ぁ-ヿ]/u,'zh-Hans':/\p{Script=Han}/u,hi:/\p{Script=Devanagari}/u};
for(const [g,n] of counts){
 const pool=math(1,g),extra=pool.filter(added),ids=new Set(extra.map(q=>q.idOtazky));
 const words=new Set(pool.map(H.wording)).size;
 const topics=new Set(pool.map(H.family)).size;
 assert.equal(words-new Set(pool.filter(q=>!added(q)).map(H.wording)).size,n);
 assert.equal(ids.size,n);assert.equal(extra.length,n);
 assert.ok(g!==1||words>=120&&topics>=4);
 for(let L=2;L<=9;L++)assert.deepEqual(new Set(math(L,g).filter(added).map(q=>q.idOtazky)),ids);
 inventory.push({g,n,total:pool.length,normalized:words,topics});
 for(const q of extra){
   const id=q.idOtazky,[,,,type,...args]=id.split('-');
   const values=args.map(x=>/^\d+$/.test(x)?+x:x);
   const answer=expected[type](...values);
   assert.ok(Number.isInteger(answer)&&answer>=0);
   assert.equal(String(answer),q.spravnaOdpoved,id);
   assert.ok(q.volby.every(x=>Number.isInteger(+x)&&+x>=0&&(g!==1||+x<=10)),id);
   if(g===1)assert.ok((q.texty.sk.match(/\d+/g)||[]).every(v=>+v<=10));
   types.set(type,(types.get(type)||0)+1);
 }
 for(const l of LOCALES){
   const cfg=config(l,g),bank=await loader.prepare(cfg);
   const race=new Map(project(bank,cfg).filter(added).map(q=>[q.id,q]));
   assert.equal(race.size,n,l+'/'+g);
   const prompts=new Set();
   for(const q of extra){
     const id=q.idOtazky,s=q.spravnaOdpoved,loc=cfg.jazyk,task=A.math(q,loc,id,g);
     const display=v=>T.display(id,v,l,g),prompt=display(task.prompt),why=display(task.why);
     const v=garage(q,cfg,l,id),r=race.get(id);
     const k=l+' '+id;
     assert.ok(v&&v.catalogueExact,k);
     assert.equal(v.prompt,prompt,k);assert.equal(v.why,why,k);
     assert.ok(prompt&&why&&!/undefined|NaN|@\d|\uFFFD/.test(prompt+why),k);
     assert.equal(numbers(q.texty.sk),numbers(prompt),k+' '+prompt);
     // The count word in instructional prose can be a numeral in another
     // script. Require the complete worked calculation to remain identical.
     const work=q.vysvetlenie.sk.split('. ').at(-1);
     assert.ok(why.endsWith(work)&&/[0-9]/.test(work),k+' '+why);
     if(native[l]){
       assert.ok(native[l].test(prompt)&&native[l].test(why),k+' '+why);
       assert.notEqual(prompt,q.texty.en);assert.notEqual(why,q.vysvetlenie.en);
     }
     prompts.add(prompt);
     assert.equal(new Set(task.options).size,4);
     for(const x of task.options)assert.equal(A.grade(task,x),Number(x===s));
     const {subjectLabel,why:feedback,...flat}=r;
     assert.ok(validQuestion(flat,l,g),k);assert.equal(r.options[r.correctIndex],s,k);
     assert.deepEqual([...r.options].sort(),[...task.options].sort());
     assert.equal(r.prompt,prompt,k);assert.equal(feedback,why,k);
     let multi='';
     if(g>=5&&Number(s)>=6){
       const pair=A.math({...q,dveMoznosti:true},loc,id,g);
       assert.equal(A.grade(pair,pair.answers),1);assert.equal(A.grade(pair,pair.answers[0]),0.5);
       multi=display(pair.prompt);assert.ok(multi.startsWith(prompt),k);
       if(native[l])assert.doesNotMatch(multi,/Which two expressions/);
       for(const x of pair.options){
         const [a,op,b]=x.split(' ');
         assert.equal(pair.answers.includes(x),String(op==='+'?+a+ +b:+a-b)===s);
       }
     }
     localized.push({g,l,id,topic:q.tema,prompt,why,choices:[...task.options],s,multi});
   }
   assert.equal(prompts.size,n);
 }
 // History is keyed by original ID and canonical Slovak prompt, independent of display language.
 for(const seed of [173,947]){
   const progress={},rng=random(seed),last=new Map(),steps=[];
   let min=Infinity,close=0,avoid=0;
   for(let cycle=1;cycle<=2;cycle++){
     const seen=new Set(),distinct=new Set();
     for(let j=0;j<words;j++){
       const i=steps.length,h=H.history(progress),q=H.order(pool,h,rng)[0];
       const id=q.idOtazky,word=H.wording(q),topic=H.family(q);
       const gap=i-Math.max(last.get(id)??-Infinity,last.get(word)??-Infinity);
       assert.ok(gap>2);min=Math.min(gap,min);
       if(steps.slice(-2).some(x=>x.topic===topic)){
         close++;
         const same=H.usage(q,h).count;
         if(pool.some(t=>!steps.slice(-2).some(x=>x.topic===H.family(t))&&H.usage(t,h).count===same&&H.usage(t,h).age>20))avoid++;
       }
       seen.add(word);distinct.add(id);
       steps.push({id,word,topic,cycle,gap:Number.isFinite(gap)?gap:null});
       last.set(id,i);last.set(word,i);
       assert.ok(H.record(progress,q,'main'+i,'otazka'));
     }
     assert.equal(seen.size,words);assert.equal(distinct.size,words);
   }
   assert.equal(avoid,0);assert.equal(new Set(steps.map(x=>x.id)).size,pool.length);
   cycles.push({g,seed,steps:steps.length,normalized:words,min,close,avoid,immediate:0,afterTwo:0});
   seq.push({g,seed,steps});
 }
}
assert.equal(types.size,28);assert.ok([...types.values()].every(n=>n===10));assert.equal(localized.length,1960);
for(const [l,g,n] of [['de',6,1],['zh-Hans',6,1],['zh-Hans',8,1],['zh-Hans',9,3]]){
 const cfg=config(l,g),bank=await loader.prepare(cfg),short=bank.items.filter(q=>q.sportPrompt);
 assert.equal(short.length,n);
 for(let level=1;level<=9;level++){
   const logic=project(bank,config(l,g,level)).filter(q=>q.subject==='logika');
   assert.ok(new Set(logic.map(q=>q.prompt)).size>=4);
   for(const q of short){
     const v=logic.find(z=>z.id===q.id);
     assert.equal(v.prompt,q.sportPrompt);assert.equal(v.options[v.correctIndex],q.answers[0]);
     assert.deepEqual(v.options,q.options);assert.equal(v.grade,g);assert.ok(v.prompt.length<q.prompt.length);
     if(level===1)shortened.push({l,g,id:v.id,original:q.prompt,compact:v.prompt,answer:q.answers[0],stock:logic.length});
   }
 }
}
const report={inventory,cycles,shortened,total:localized.length,paired:localized.filter(x=>x.multi).length};
evidence('a1',report);evidence('a1-cards',localized);evidence('a1-sequences',seq);
console.log(JSON.stringify({...report,shortened:shortened.length}));
