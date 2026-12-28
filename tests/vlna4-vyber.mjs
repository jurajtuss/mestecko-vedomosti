// Extends vlna1-cykly / prechody / sport with actual mixed cycles and cross-mode hand-offs.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runtime,config,evidence,read} from './vlna1-runtime.mjs';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import '../preteky/stav-otazok-kos.js';
import {freezeQuestions} from '../preteky/kos-preteky.mjs';
import {chooseQuestionPack} from '../futbal/otazky/kos-vyber.mjs';
const loader=createGarageLoader(p=>readFile(new URL('../hra/garaz-kos/'+p,import.meta.url)));
const {run}=runtime();
run(read('hra/js/pravidla/spolocny-kos.js'));
const {H,M,G,O,C}=run('({H:MestoHistoria,M:MestoMix,G:MestoGarazUpravy,O:MestoOdpovede,C:novyHernyStav})');
const stats={profiles:0,levels:9,pairs:4,seeds:[173,947],runs:0,draws:0,regular:0,bonus:0,mini:0,
 immediate:0,afterTwo:0,subjectRepeats:0,missingWhy:0,sportPrompt:0,tap:0,native:0,training:0};
const trace=[];
const profile=cfg=>{
 const s=C();Object.assign(s.nastavenia,cfg);
 s.priebeh={postaveneDomy:['06'],ucivo:{}};
 M.migrate(s);
 s.priebeh.vystavba=run('MestoStavba').city(s.priebeh);
 s.priebeh.vystavba.steps.domy=6;
 s.priebeh.vystavba.steps.auto=1;
 for(const id of M.subjects(cfg)){
  const rec=M.record(s.priebeh,id);rec.uroven=cfg.subjectPractice[id];
  if(id==='matematika')s.priebeh.matematika=rec;else s.priebeh.ucivo[id]=rec;
 }
 return s;
};
for(const cell in JSON.parse(read('hra/garaz-kos/index.json')).cells){
 const [locale,g]=cell.split('/'),grade=+g;
 if(process.env.CELL&&cell!==process.env.CELL)continue;
 const bank=await loader.prepare(config(locale,grade)),byId=new Map(bank.items.map(q=>[q.id,q]));
 stats.profiles++;
 for(const q of bank.items){
  assert.ok(q.why.trim());
  if(q.sportPrompt){
   const p={};assert.ok(H.record(p,q,'one','regular'));
   assert.equal(H.record(p,{id:q.id,prompt:q.sportPrompt},'one','preteky'),false);
   assert.equal(H.usage({id:q.id,prompt:q.sportPrompt},p.historiaOtazok).count,1);
   assert.equal(Object.keys(p.historiaOtazok.ids).length,1);stats.sportPrompt++;
  }
  if(q.format==='tap-error'){
   const solution=O.solution({...q,kind:'chyba'},locale).split('\n');
   assert.equal(solution.length,2,JSON.stringify(q));assert.ok(!solution[1].endsWith(' · '+q.answers[0]));stats.tap++;
  }
 }
 for(let level=1;level<=9;level++)for(const f of [6,7])for(const c of [6,7]){
  const cfg=config(locale,grade,level,c,f),ids=M.subjects(cfg),allowed=new Set();
  for(const id of ids)for(const bonus of [false,true]){
   const rows=M.pool(cfg,id,level,level,bonus);
   if(rows.length&&!bonus)allowed.add(id);
   stats[bonus?'bonus':'regular']+=rows.length;
   for(const task of rows){
    if(grade===1&&!['sk','en'].includes(locale))assert.doesNotMatch(task.idOtazky,/^logika\/l1\/3[4-9]$/);
    if(['fyzika','chemia'].includes(id)&&(grade<cfg[id+'Od']||level<cfg[id+'Od']))assert.ok(!task.idOtazky.startsWith(id+'/'),task.idOtazky);
   }
  }
  for(const seed of stats.seeds){
   run('Math.random=nahodaSoSemienkom('+seed+')');
   const s=profile(cfg),p=s.priebeh,start=stats.draws;
   const check=(q,mode,id,token)=>{
    const history=H.history(p),age=H.usage(q,history).age;
    const problem=()=>JSON.stringify([cell,level,c,f,seed,mode,id,q.id||q.idOtazky,history.tail.slice(-2)]);
    if(age<=2){stats[age===1?'immediate':'afterTwo']++;assert.fail(problem());}
    if(history.tail.at(-1)?.subject===id){stats.subjectRepeats++;assert.fail(problem());}
    assert.ok(H.record(p,{...q,subject:id},token,mode));
    assert.equal(H.record(p,{...q,subject:id},token,mode),false);
    stats.draws++;
   };
   for(let cycle=0;cycle<2;cycle++){
    const subjects=new Set();
    for(let i=0;i<allowed.size;i++){
     // Exercise real selection without creating a bonus, reward or an intentional repair.
     M.open(s,i%2?'domy':'draha',null,'2026-12-22');
     const a=M.active(s);assert.ok(a,cell);
     const q=M.question(s,a);assert.ok(q.why?.trim(),a.zadanie.idOtazky);
     check(a.zadanie,'regular',a.subject,a.id);
     subjects.add(a.subject);p.mix.last=a.subject;s.cakajuce.otazka=null;
    }
    assert.equal(subjects.size,allowed.size,JSON.stringify([cell,level,[...subjects],[...allowed]]));
   }
   for(const mode of ['garaz','tovaren/F1','pristav']){
    const item=G.pickQuestion(s,bank,null);
    assert.ok(item?.q.why?.trim(),cell);check(item,mode,item.subject,item.token);stats.mini++;
   }
   const conf={...cfg,history:H.history(p)},before=JSON.stringify(p);
   const race=freezeQuestions(bank,String(seed),conf);
   assert.equal(JSON.stringify(p),before);assert.ok(race);
   const sports=(rows,mode,why)=>{
    for(const q of rows){
     assert.ok((q.why||why?.[q.id])?.trim(),q.id);
     if(q.subject!=='matematika')assert.ok(globalThis.MestoPrahPredmetov.allowed(byId.get(q.id),level,cfg));
    }
    check(rows[0],mode,rows[0].subject,mode+seed);
   };
   sports(race.questionSnapshot.items,'preteky');
   const count=H.history(p).n;
   const football=chooseQuestionPack(bank,seed,{...cfg,history:H.history(p)});
   assert.equal(H.history(p).n,count);assert.ok(football,cell);
   sports([...football.questions,...football.reserveQuestions],'futbal',football.explanations);
   stats.runs++;
   if(grade===1&&level===1&&c===6&&f===6)trace.push({cell,seed,draws:stats.draws-start,subjects:H.history(p).tail.map(e=>e.subject)});
  }
 }
 const s=profile(config(locale,grade)),p=s.priebeh;
 M.open(s,'domy',null,'2026-12-22');
 const before=JSON.stringify([s.cakajuce,p.mix,p.spolocnyBonus]);
 for(let i=0;i<5;i++){
  const item=M.training(s,'logika');assert.ok(item?.q.why&&item.subject==='logika',cell);
  H.record(p,{...item.q.task,subject:item.subject},item.id,'trening');stats.training++;
 }
 assert.equal(JSON.stringify([s.cakajuce,p.mix,p.spolocnyBonus]),before);
 if(grade===9)console.log(locale,stats.runs);
}
if(!process.env.CELL){
 for(let i=0;i<50;i++){
  const s=profile(config(i%2?'sk':'en',1+i%9)),p=s.priebeh;
  p.spolocnyBonus.due=true;p.mix.cycle=['slovencina','logika'];
  M.open(s,'domy',null,'2026-12-22');
  const a=M.active(s),q=M.question(s,a);
  assert.equal(a.subject,'slovencina');assert.ok(M.four(q));
  assert.ok(M.submit(s,'domy',a.id,q.answers[0],'2026-12-22'));assert.ok(p.mix.feedback.spravna);stats.native++;
 }
 assert.equal(stats.runs,4536);assert.equal(stats.sportPrompt,6);
}
console.log(stats);evidence('vlna4-vyber',{stats,trace});
