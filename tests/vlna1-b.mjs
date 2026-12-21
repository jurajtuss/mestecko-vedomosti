// Run from the repository root. Optional directory receives the evidence used for M4.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {config,evidence,read,runtime} from './vlna1-runtime.mjs';
import {createGarageLoader,revision} from '../hra/js/garaz-kos.mjs';
import {LOCALES,gradeProof} from '../hra/garaz-kos/grade-proof.mjs';
import '../preteky/stav-otazok-kos.js';
import {freezeQuestions,project} from '../preteky/kos-preteky.mjs';
import {portable,validQuestion} from '../futbal/otazky/kos-format.mjs';
import {chooseQuestionPack} from '../futbal/otazky/kos-vyber.mjs';
const {run,ctx}=runtime();
function node(){
 return {children:[],append(...children){this.children.push(...children)},
  replaceChildren(...children){this.children=children},setAttribute(name,value){this[name]=value}};
}
ctx.document.createElement=node;
const {P,U,A,H,B,rng,math,gate}=run('({P:MestoPredmety,U:MestoUcivo,A:MestoOdpovede,H:MestoHistoria,B:VLNA1_B,rng:nahodaSoSemienkom,math:matematikaPreRocnik,gate:MestoPrahPredmetov})');
const loader=createGarageLoader(p=>readFile(new URL('../hra/garaz-kos/'+p,import.meta.url)));
const source=new Map(),counts={},cards=[],stats=[],sets=[],traces=[],cycles=[],logic=[],languages=[],p2=[];
const g89=new Set(),a2=new Set(),short=[],unique=new Set(),a1=new Set();
const added=q=>(q.idOtazky||q.id).includes('/b-');
const numberFields=row=>[row[0],...row[1],row[2]].map(s=>s.match(/[0-9₀-₉]+/gu)?.sort()??[]);
const norm=s=>s.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase();
const script={de:/[a-zäöü]/i,ru:/\p{Script=Cyrillic}/u,hi:/\p{Script=Devanagari}/u,ja:/[ぁ-ヿ一-龯]/u,'zh-Hans':/\p{Script=Han}/u,sk:/[a-z]/i,en:/[a-z]/i};
for(const [lane,grades] of Object.entries(B)){
 const shared=['f','c'].includes(lane),local=lane==='esl'?'sk':lane==='zh'?'zh-Hans':lane;
 for(const [g,rows] of Object.entries(grades)){
  assert.equal(rows.length,30);
  for(const row of rows){
   assert.ok(!source.has(row.id)&&row.id.startsWith('b-'+lane+g+'-'));
   source.set(row.id,row);counts[lane]=(counts[lane]||0)+1;
   assert.deepEqual(Object.keys(row.texts).sort(),shared?[...LOCALES].sort():[local]);
   if(shared)for(const l of LOCALES)if(l!=='sk'){
    assert.notEqual(row.texts[l][0],row.texts.sk[0]);
    assert.deepEqual(numberFields(row.texts[l]),numberFields(row.texts.sk),l+row.id);
   }
  }
 }
}
assert.deepEqual(counts,{f:90,c:90,esl:210,de:90,ru:90,zh:90,ja:90,hi:90});
assert.equal(source.size,840);
const index=JSON.parse(read('hra/garaz-kos/index.json'));
assert.equal(index.revision,revision);
assert.equal(Object.keys(index.cells).length,63);
assert.match(read('hra/css/styl.css'),/#otazkovy-dialog header h2 \{[^}]*min-width:0;overflow-wrap:anywhere;/);
for(let g=1;g<=9;g++){
 for(const t of math(1,g))if(/^mat-[1-9]-a-/.test(t.idOtazky))a1.add(t.idOtazky);
 for(const l of LOCALES){
  const cfg=config(l,g,9),bank=await loader.prepare(cfg),key=l+'/'+g;
  const byId=new Map(bank.items.map(q=>[q.id,q])),race=new Map(project(bank,cfg).map(q=>[q.id,q]));
  assert.equal(byId.size,bank.items.length);
  for(const q of bank.items){
   if(q.sportPrompt)short.push([l,q.id]);
   if(q.id.includes('/a2-'))a2.add(q.id);
   if(/^(fyzika|chemia)\/g89\//.test(q.id)&&g===9)g89.add(q.id);
   if(q.id.endsWith('/a2-conditions-109-2')){
    assert.notEqual(q.prompt,byId.get('logika-nove/atlas-v1/g1/all-symbols-different')?.prompt);
    assert.deepEqual(q.answers,['▲●●']);assert.match(q.prompt,/▲.*●/u);
    p2.push([l,q.id,q.prompt,q.answers[0]]);
   }
   if(l==='sk'&&q.id.endsWith('/a2-space-408-1')){
    assert.match(q.prompt,/4 riadky aj stĺpce/);p2.push([l,q.id,q.prompt]);
   }
   if(l==='ru'&&/\/a2-(conditions-310-4|classify-402-4|space-408-3)$/.test(q.id)){
    assert.doesNotMatch(q.prompt+q.why,/kg|cm/);assert.match(q.prompt,/кг|см/);p2.push([l,q.id,q.prompt]);
   }
  }
  if(g<3&&l==='sk'){
   assert.ok(!P.offered('sk',g).includes('anglictina'));
   assert.ok(!bank.items.some(q=>q.subject==='anglictina'));
   assert.equal(P.regularPool('anglictina',{uroven:9},cfg).length,0);
  }
  if(g>=5){
   const pool=P.regularPool('logika',{uroven:1},config(l,g)),families={};
   for(const t of pool){const f=H.family(t)||'unknown';families[f]=(families[f]||0)+1;}
   const series=pool.filter(t=>H.family(t)==='series');
   const prompts=series.map(t=>[t.idOtazky,U.view(t,l).prompt]);
   const numeric=series.filter(t=>{const [book,group,n]=t.idOtazky.split('/');return book==='logika'&&group==='l'+g&&Number(n)<24;});
   assert.equal(numeric.length,24);
   logic.push({l,g,numeric:numeric.length,numericPercent:+(100*numeric.length/pool.length).toFixed(2),n:pool.length,families,series:series.length,percent:+(100*series.length/pool.length).toFixed(2),prompts});
  }
  if((l==='sk'&&(g===1||g>=5))||(l==='en'&&g===1)){
   const records=bank.items.filter(q=>q.subject==='slovencina');
   const proofs={};
   for(const q of records)proofs[q.proof]=(proofs[q.proof]||0)+1;
   languages.push({l,g,n:records.length,proofs,rows:records.map(q=>[q.id,q.prompt])});
  }
  const subjects=g>=7?['fyzika','chemia']:[];
  if(l==='sk'&&g>=3)subjects.push('anglictina');
  if(g>=7&&!['sk','en'].includes(l))subjects.push('slovencina');
  assert.equal(bank.items.filter(added).length,subjects.length*30,key);
  for(const subject of subjects){
   const science=['fyzika','chemia'].includes(subject),batch=bank.items.filter(q=>q.subject===subject&&added(q));
   const base=bank.items.filter(q=>q.subject===subject&&!added(q)),words=new Set(base.map(q=>norm(q.prompt)));
   const family={},tasks=[],thresholds=[];
   assert.equal(batch.length,30);
   for(const start of science?[6,7]:[6]){
    const sizes=[];
    for(let L=1;L<=9;L++){
     const c=config(l,g,L,start,start),rec={uroven:L};
     const expected=science&&L<start?0:30;
     const pool=P.regularPool(subject,rec,c).filter(added);
     assert.equal(pool.length,expected,[l,g,L,subject,start]);
     assert.equal(batch.filter(q=>gate.allowed(q,L,c)).length,expected);
     if(science)for(const q of batch){
      assert.equal(!!P.allowedTask({idOtazky:q.id,uroven:L,narocnost:1},subject,rec,c),expected>0,q.id);
     }
     sizes.push(pool.length);
     if(start===6&&L===9)tasks.push(...pool);
    }
    if(science){
     const below=config(l,g,start-1,start,start);
     const rec={uroven:start-1},task={idOtazky:batch[0].id,uroven:start,narocnost:1};
     assert.equal(P.bonusPool(subject,start,start-1,below).filter(added).length,0);
     assert.equal(P.allowedTask(task,subject,rec,below,'bonus'),null);
     assert.equal(P.regularPool(subject,{uroven:start},below,start-1).filter(added).length,0);
     assert.equal(P.regularPool(subject,rec,below,start).filter(added).length,0);
    }
    thresholds.push({start,sizes});
   }
   for(const task of tasks){
    const id=task.idOtazky,k=l+'/'+id,row=byId.get(id),slug=id.split('/').at(-1),origin=source.get(slug);
    assert.equal(row.sourceId,id);assert.equal(row.source,'hra/data/vlna1-b-v1-otazky.js');
    assert.equal(row.proof,'declared-grade');assert.equal(U.proofFor(task,subject,cfg),row.proof);
    const proof={id,locale:l,grade:g,subject};
    assert.equal(gradeProof(proof),row.proof);
    for(const bad of [{grade:g===9?8:g+1},{subject:'logika'},{id:id.slice(0,-2)+'31'},{id:id.replace(origin.family,'other')}]){
     assert.equal(gradeProof({...proof,...bad}),null,k);
    }
    if(!science)assert.equal(gradeProof({...proof,locale:l==='sk'?'en':'sk'}),null,k);
    assert.deepEqual([...row.levels],science?[6,7,8,9]:[1,2,3,4,5,6,7,8,9]);
    const v=P.shown({task,kind:'regular',shuffle:.14},subject,{uroven:9},cfg);
    const {prompt,why,options,answers}=v;
    assert.equal(v.required,1);assert.equal(v.sourceLang,l,k);assert.equal(answers.length,1);
    assert.ok(script[l].test(prompt)&&script[l].test(why),k+' '+why);
    assert.ok(!words.has(norm(prompt)),k+' '+prompt);words.add(norm(prompt));
    const [p,o,w]=origin.texts[l];assert.equal(p,prompt);assert.equal(why,w);
    assert.equal(prompt,row.prompt);assert.equal(why,row.why);assert.equal(answers[0],o[0]);
    assert.deepEqual([...answers],[...row.answers]);assert.deepEqual([...options].sort(),[...row.options].sort());
    assert.deepEqual([...o],[...row.options]);assert.equal(new Set(options.map(norm)).size,4);
    assert.ok([prompt,why,...options].every(s=>s===s.normalize('NFC')&&s===s.trim()&&!/[\uFFFD]|undefined|NaN/.test(s)),k);
    const host=node(),submitted=[];
    A.render(host,v,cfg.jazyk,id,opt=>submitted.push(opt),l,g);
    const grid=host.children[0].children[0];
    assert.ok(grid.className.includes('volba-b'));assert.equal(grid.children.length,4);
    for(const [i,b] of grid.children.entries()){
     assert.equal(b.children[1].textContent,options[i],k);
     b.onclick();assert.equal(submitted[i],options[i]);assert.equal(A.grade(v,submitted[i]),+(options[i]===answers[0]));
    }
    const raceQ=race.get(id);
    assert.ok(raceQ,k+' race');assert.equal(raceQ.options[raceQ.correctIndex],answers[0]);
    assert.ok(validQuestion(portable({...row,correctIndex:row.options.indexOf(answers[0])}),l,g),k+' football');
    const f=H.family(task);assert.equal(H.family(row),f);assert.ok(f.endsWith('-'+origin.family));
    family[f]=(family[f]||0)+1;
    cards.push({g,l,id,subject,f,prompt,why,choices:[...options],s:answers[0]});
    unique.add(id);task.prompt=prompt;
   }
   assert.deepEqual(Object.values(family).sort(),[6,6,6,6,6]);
   stats.push({l,g,subject,thresholds,family});
   sets.push({key:key+'/'+subject,tasks});
  }
 }
}
assert.equal(p2.length,11);assert.equal(a1.size,280);assert.equal(a2.size,320);
assert.equal(g89.size,18);assert.equal([...g89].filter(id=>id.startsWith('fyzika/')).length,11);
assert.equal(short.length,6);assert.equal(unique.size,840);assert.equal(cards.length,1920);
assert.ok([...unique].every(id=>!g89.has(id)&&!a2.has(id)));
const totals={A:a1.size+a2.size,translationsA:(a1.size+a2.size)*6,B:unique.size,translationsB:cards.length-unique.size,
 meanings:a1.size+a2.size+unique.size,translations:(a1.size+a2.size)*6+cards.length-unique.size,shortened:short.length,oldG89:g89.size};
assert.deepEqual(totals,{A:600,translationsA:3600,B:840,translationsB:1080,meanings:1440,translations:4680,shortened:6,oldG89:18});
evidence('b-cards',cards);evidence('b-k04',{logic,languages});
// Separate ID/word repetition from revisiting a skill at the end of a shuffled set.
for(const {key,tasks} of sets)for(const seed of [173,947]){
 const s={},random=rng(seed),last=new Map(),types=new Map(),trace=[],words=new Set(),ids=new Set();
 const n=tasks.length;
 let min=Infinity,immediate=0,afterTwo=0,forced=0,avoidable=0;
 for(let i=0;i<2*n;i++){
  const h=H.history(s),q=H.order(tasks,h,random)[0],id=q.idOtazky,k=H.wording(q),f=H.family(q);
  const distance=i-Math.max(last.get(id)??-Infinity,last.get(k)??-Infinity);
  if(distance===1)immediate++;
  if(distance===2)afterTwo++;
  if(i-types.get(f)<=2){
   const u=H.usage(q,h),gap=Math.min(20,Math.floor(n/2));
   if(tasks.some(other=>{
    const v=H.usage(other,h);
    return v.count===u.count&&v.age>gap&&i-(types.get(H.family(other))??-Infinity)>2;
   }))avoidable++;
   else forced++;
  }
  min=Math.min(min,distance);
  last.set(id,i);last.set(k,i);types.set(f,i);words.add(k);ids.add(id);
  if((i+1)%n===0){assert.equal(words.size,n,key);assert.equal(ids.size,n,key);words.clear();ids.clear();}
  trace.push([id,k,f,Number.isFinite(distance)?distance:null]);
  assert.ok(H.record(s,q,'m4-'+i,'hra'));
 }
 assert.equal(immediate+afterTwo+avoidable,0,key);
 cycles.push({key,seed,n,min,immediate,afterTwo,forced,avoidable,trace:traces.length});traces.push(trace);
}
assert.equal(sets.length,64);assert.equal(cycles.length,128);
evidence('b-cycles',traces);
evidence('b',{revision,totals,counts,stats,cycles,short,g89:[...g89],p2});
console.log('PASS',totals,'localized',cards.length,'cycles',cycles.length,'min',Math.min(...cycles.map(q=>q.min)),'forced',cycles.reduce((a,q)=>a+q.forced,0));
// Deliberate overlap. Limit the city and the three shared pickers to the same 30
// real rows, while both sports draw from their full, unmodified grade catalogue.
const garage=run('MestoGarazUpravy'),cross=[];
for(const {key,tasks} of sets){
 const [locale,g,subject]=key.split('/'),cfg=config(locale,+g,9,7,7),bank=await loader.prepare(cfg);
 const focused={...bank,items:bank.items.filter(q=>q.subject===subject&&added(q))};
 const s={nastavenia:cfg,priebeh:{ucivo:{[subject]:{uroven:9}}},cakajuce:{},posledne:{}};
 const steps=[],last=new Map(),seed=3100+cross.length*100,random=rng(seed);
 let min=Infinity,turn=0;
 function show(mode,q){
  assert.ok(q,key+' '+mode);
  const k=H.wording(q),id=q.idOtazky||q.id,i=steps.length;
  assert.ok(k&&id);
  const distance=i-Math.max(last.get(id)??-Infinity,last.get(k)??-Infinity);
  assert.ok(distance>2,JSON.stringify({key,mode,id,distance,previous:steps.slice(-2)}));
  min=Math.min(min,distance);last.set(k,i);last.set(id,i);
  steps.push([mode,id,k,Number.isFinite(distance)?distance:null]);
  assert.ok(H.record(s.priebeh,q,mode+'/'+i,mode));
 }
 while(tasks.some(q=>H.usage(q,H.history(s.priebeh)).count<2)){
  assert.ok(turn<30,key);
  show('hra',H.order(tasks,H.history(s.priebeh),random)[0]);
  for(const mode of ['garaz','tovaren/F1','pristav'])show(mode,garage.pickQuestion(s,focused,null,{},[subject]));
  if(turn%5===0){
   const race=freezeQuestions(bank,String(seed+turn),{...cfg,history:H.history(s.priebeh)});
   for(const q of race.questionSnapshot.items)show('preteky',q);
   const match=chooseQuestionPack(bank,seed+turn,{...cfg,history:H.history(s.priebeh)});
   for(const q of match.questions.slice(0,5))show('futbal',q);
  }
  turn++;
 }
 const hits=tasks.map(t=>steps.filter(q=>q[1]===t.idOtazky).length);
 assert.ok(hits.every(x=>x>=2));
 cross.push({key,seed,level:9,thresholds:[7,7],min,seenTwice:true,immediate:0,afterTwo:0,steps});
}
evidence('b-prechody',cross);
console.log('PASS',cross.length,'six-mode sequences, displays',cross.reduce((n,x)=>n+x.steps.length,0),'min',Math.min(...cross.map(x=>x.min)));
