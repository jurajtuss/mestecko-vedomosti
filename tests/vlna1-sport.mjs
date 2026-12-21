import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {config,evidence,read,runtime} from './vlna1-runtime.mjs';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import '../preteky/stav-otazok-kos.js';
import {freezeQuestions,project} from '../preteky/kos-preteky.mjs';
import {chooseQuestionPack} from '../futbal/otazky/kos-vyber.mjs';
const load=p=>readFile(new URL('../hra/garaz-kos/'+p,import.meta.url));
const loader=createGarageLoader(load);
const {run}=runtime(),P=run('MestoPredmety'),G=run('MestoGarazUpravy'),rows=[];
const allowed=globalThis.MestoPrahPredmetov.allowed;
for(const cell in JSON.parse(read('hra/garaz-kos/index.json')).cells){
 const [locale,g]=cell.split('/'),grade=+g;
 const bank=await loader.prepare(config(locale,grade)),byId=new Map(bank.items.map(q=>[q.id,q]));
 if(locale==='sk'&&grade<3)assert.ok(!bank.items.some(q=>q.subject==='anglictina'));
 for(let level=1;level<=9;level++)for(const fyzikaOd of [6,7])for(const chemiaOd of [6,7]){
  const cfg=config(locale,grade,level,chemiaOd,fyzikaOd),seed=grade*1000+level*100+10*fyzikaOd+chemiaOd;
  const race=freezeQuestions(bank,String(seed),cfg),fb=chooseQuestionPack(bank,seed,cfg);
  assert.ok(race&&fb,JSON.stringify([cell,level,chemiaOd,fyzikaOd,!!race,!!fb]));
  const stock=project(bank,cfg);
  const a=race.questionSnapshot.items,b=fb.questions,c=fb.reserveQuestions;
  assert.equal(a.length,10);assert.equal(c.length,120);
  if(locale==='sk'&&grade<3)assert.equal(b.length,25);
  for(const set of [a,[...b,...c]]){
   assert.equal(new Set(set.map(q=>q.id)).size,set.length);
   for(const q of set)if(q.subject!=='matematika'){
    const source=byId.get(q.id);
    assert.ok(source.levels.includes(level)&&allowed(source,level,cfg));
    if(q.subject==='anglictina')assert.ok(locale==='sk'&&grade>=3);
   }
  }
  const exact={};
  if(grade>=5)for(const sub of ['fyzika','chemia']){
    const eligible=bank.items.filter(q=>q.subject===sub&&allowed(q,level,cfg)&&q.id.startsWith(sub+'/'));
    const main=new Set(P.regularPool(sub,{uroven:level},cfg).map(q=>q.idOtazky));
    const prefix=sub+'/';
    for(const q of eligible)assert.ok(main.has(q.id),cell+' '+level+' '+sub+' '+q.id);
    if(grade<cfg[sub+'Od']||level<cfg[sub+'Od'])assert.equal(eligible.length,0);
    if(sub==='chemia'&&chemiaOd===6&&level===6&&grade>=6&&grade<=8){
     assert.equal(eligible.length,[32,15,22][grade-6],cell);assert.equal(eligible.length,[...main].filter(id=>id.startsWith(prefix)).length,cell);
     const s={nastavenia:cfg,priebeh:{ucivo:{chemia:{uroven:6}}}};
     assert.ok(G.pickQuestion(s,{...bank,items:eligible},null,{},[sub]),cell);
    }
    exact[sub]=[eligible.length,[...main].filter(id=>id.startsWith(prefix)).length];
  }
  const subjects=list=>Object.fromEntries([...new Set(list.map(q=>q.subject))].map(k=>[k,list.filter(q=>q.subject===k).length]));
  rows.push({version:'vlna1',locale,grade,level,fyzikaOd,chemiaOd,seed,exact,raceAvailable:subjects(stock),race:subjects(a),football:subjects(b),reserve:subjects(c),outsideLevels:0});
 }
}
let fails=1;
const retry=createGarageLoader(async p=>{if(p.includes('cells/')&&fails--===1)throw Error('offline');return load(p);});
await assert.rejects(retry.prepare(config('sk',1)));
const bank=await retry.prepare(config('sk',1));assert.ok(bank.items.length);
for(const cfg of [config('sk',10),config('xx',1)])await assert.rejects(retry.prepare(cfg));
const missing={...bank,items:[]};
assert.equal(chooseQuestionPack(missing,56,config('sk',1)),null);
const single={...bank,items:bank.items.filter(q=>q.format==='choice-one').slice(0,1)};
const s={nastavenia:config('sk',1),priebeh:{}},sub=single.items[0].subject;
assert.equal(G.pickQuestion(s,missing,null,{},[sub]),null);
assert.equal(G.pickQuestion(s,{...single,locale:'en'},null,{},[sub]),null);
assert.equal(G.pickQuestion(s,{...single,items:[{...single.items[0],prompt:''}]},null,{},[sub]),null);
const only=G.pickQuestion(s,single,null,{},[sub]);assert.equal(only.id,single.items[0].id);
run('MestoHistoria').record(s.priebeh,only,only.token,'garaz');
assert.equal(G.pickQuestion(s,single,null,{},[sub]).id,only.id);
evidence('sport',rows);console.log('PASS',rows.length,'per mode, K12 offline, retry, missing, empty and one');
const H=globalThis.MestoHistoria,progress={};
for(const q of project(bank,config('sk',1)).filter(q=>q.subject==='matematika'))H.record(progress,q,'seen/'+q.id,'hra');
for(let i=0;i<3;i++)H.record(progress,{id:'elsewhere'+i},'other'+i,'hra');
const scope={...config('sk',1),history:progress.historiaOtazok};
const race=freezeQuestions(bank,'54444',scope),match=chooseQuestionPack(bank,54444,scope);
for(const q of [...race.questionSnapshot.items,...match.questions])assert.equal(H.usage(q,scope.history).count,0);
evidence('sport-priorita',{seed:54444,unused:project(bank,scope).filter(q=>!H.usage(q,scope.history).count).length,race:race.questionIds,match:match.questions.map(q=>q.id),repeats:0});
console.log('PASS unseen priority across subjects');
