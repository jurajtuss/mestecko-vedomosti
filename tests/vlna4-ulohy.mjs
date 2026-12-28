import assert from 'node:assert/strict';
import {runtime,config,read,evidence} from './vlna1-runtime.mjs';
const {run}=runtime(457);
for(const f of ['hra/js/pravidla/spolocny-kos.js','hra/tovarne/pravidla.js','hra/tovarne/dielna.js'])run(read(f),f);
const {M,O,V,F,H,G,C}=run('({M:MestoMix,O:MestoOdpovede,V:MestoStavba,F:FactoryWorkshop,H:MestoHistoria,G:MestoGarazUpravy,C:novyHernyStav})');
const stats={tasks:[],typed:{},languages:{},pairs:0,thresholds:0};
function profile(lang,g){
 const s=C();Object.assign(s.nastavenia,config(lang,g));
 s.priebeh={postaveneDomy:['06']};M.migrate(s);
 s.priebeh.vystavba=V.city(s.priebeh);
 return s;
}
const tasks=p=>{const t=p.vystavba.tasks;return [t.math,t.chemistry,t.factory]};
{const locked=profile('sk',7);assert.equal(M.route(locked,'draha'),null);assert.equal(M.open(locked,'draha'),false);assert.equal(M.route(locked,'tovarne'),null);}
for(const [subject,branch,want] of [['chemia','domy',[0,1,0]],['matematika','draha',[1,0,0]],['slovencina','tovarne',[0,0,1]]]){
 const s=profile('sk',7),p=s.priebeh,c=s.nastavenia;
 p.vystavba.steps.domy=6;p.vystavba.steps.auto=1;
 const task=M.pool(c,subject,1,1).find(t=>{
  const q=M.question(s,{subject,zadanie:t,shuffle:0});return !q.kind&&q.required===1;
 });
 assert.ok(task,subject);
 const a=s.cakajuce.otazka={id:'task',subject,kind:'regular',route:M.route(s,branch),zadanie:task,shuffle:0};
 const answer=M.question(s,a).answers[0];
 assert.ok(M.submit(s,branch,a.id,answer,'2026-12-22'));
 assert.equal(M.submit(s,branch,a.id,answer,'2026-12-22'),false);
 assert.deepEqual(tasks(p),want);stats.tasks.push({subject,branch,counters:tasks(p)});
}
for(const source of ['factory','port']){
 const p=profile('sk',7).priebeh;
 for(const subject of ['chemia','matematika','slovencina']){
  const before=JSON.stringify([tasks(p),p.spolocnyBonus]);
  F.recordAnswer(p,{subject},0.5,source);
  assert.equal(JSON.stringify([tasks(p),p.spolocnyBonus]),before);
  F.recordAnswer(p,{subject},1,source);
 }
 assert.deepEqual(tasks(p),[1,1,source==='factory'?3:0]);
 assert.equal(p.spolocnyBonus.pocet,0);stats.tasks.push({source,counters:tasks(p)});
}
for(const [subject,id] of [['fyzika','fyzika/g67/2'],['chemia','chemia/u6/2']]){
 const s=profile('sk',6);s.priebeh.ucivo={[subject]:{uroven:6}};
 const pending={id,subject,cfg:'sk/sk/6'};
 assert.ok(G.stillAllowed(s,pending));s.nastavenia[subject+'Od']=7;
 assert.equal(G.stillAllowed(s,pending),false);stats.thresholds++;
}
const seen=new Set();
for(const lang of ['sk','en','de','ru','zh-Hans','ja','hi']){
 let count=0;
 for(let grade=1;grade<=9;grade++){
  const s=profile(lang,grade),c=s.nastavenia;
  for(const n of [1,9])for(const task of M.pool(c,'slovencina',n,n)){
   const a={subject:'slovencina',zadanie:task,shuffle:'typed'};
   const q=M.question(s,a),key=lang+'/'+task.idOtazky;
   if(!q.kind||seen.has(key))continue;
   seen.add(key);stats.typed[q.kind]=(stats.typed[q.kind]||0)+1;
   const text=O.solution(q,lang);assert.ok(text.includes(q.answers[0])&&q.why.trim(),key);
   if(q.kind==='chyba'){assert.equal(text.split('\n').length,2,key);count++;}
  }
  if(grade>=5)for(const task of M.pool(c,'matematika',1,1)){
   if(!/^\d+$/.test(task.spravnaOdpoved)||Number(task.spravnaOdpoved)<6)continue;
   const a={subject:'matematika',zadanie:{...task,dveMoznosti:true},shuffle:1};
   const q=M.question(s,a);
   assert.equal(O.grade(q,[q.answers[0]]),0.5);
   assert.ok(q.answers.every(term=>q.why.includes(term)),task.idOtazky);
   if(!['sk','en'].includes(lang))assert.doesNotMatch(q.why,/\b(?:Which|Divide|Multiply|Subtract|Add|Round|number|times|result)\b/);
   stats.pairs++;
  }
 }
 assert.equal(count,24);stats.languages[lang]=count;
}
console.log(stats);evidence('vlna4-ulohy',stats);
