import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {runtime,config,storage,read,evidence,root} from './vlna1-runtime.mjs';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import '../preteky/stav-otazok-kos.js';
import {freezeQuestions} from '../preteky/kos-preteky.mjs';
import {chooseQuestionPack} from '../futbal/otazky/kos-vyber.mjs';
import {nativeFootball} from '../futbal/futbal-native.mjs';
import {feedFromPack} from '../futbal/otazky/kos-format.mjs';
import {ownTeam,pickPlan,roster} from '../futbal/hraci-v3.mjs';
import {prepareFeed,createMatch,dispatch,saveMatch,restoreMatch} from '../futbal/jadro/jadro-zapasu.mjs';
// Recreate actual pre-change snapshots in an isolated JS process. No changes to the checkout.
const base='b6a1ebe5cfeceb7506072b505e6f8f9746e506f1';
function historical(){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'mesto-v7-'));
 try{
  for(const name of ['hra/js/garaz-kos.mjs','hra/js/pravidla/prah-predmetov.js','hra/garaz-kos/index.json','hra/garaz-kos/cells/sk/1.json','hra/garaz-kos/catalogue.mjs','hra/garaz-kos/grade-proof.mjs','preteky/stav-otazok-kos.js','preteky/kos-preteky.mjs','preteky/matematika-kos.mjs','futbal/otazky/kos-format.mjs','futbal/otazky/kos-vyber.mjs']){
   const filename=path.join(temp,name);fs.mkdirSync(path.dirname(filename),{recursive:true});
   fs.writeFileSync(filename,execFileSync('git',['show',base+':'+name],{cwd:root,maxBuffer:16000000}));
  }
  return JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',`
    import {readFile} from 'node:fs/promises';
    import {createGarageLoader} from './hra/js/garaz-kos.mjs';
    import './preteky/stav-otazok-kos.js';
    import {freezeQuestions} from './preteky/kos-preteky.mjs';
    import {chooseQuestionPack} from './futbal/otazky/kos-vyber.mjs';
    const cfg=${JSON.stringify(config('sk',1))},bank=await createGarageLoader(p=>readFile('hra/garaz-kos/'+p)).prepare(cfg);
    const race=freezeQuestions(bank,'3247',cfg),football=chooseQuestionPack(bank,3247,cfg);
    console.log(JSON.stringify({race,football,english:bank.items.find(q=>q.subject==='anglictina'&&q.format==='choice-one')}));
  `],{cwd:temp,encoding:'utf8'}));
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
const old=historical(),report=[];
const cfg=config('sk',1),bank=await createGarageLoader(p=>fs.promises.readFile(path.join(root,'hra/garaz-kos',p))).prepare(cfg);
const key='mestecko-vedomosti-stav';
for(const legacy of [false,true]){
 const {run,ctx}=runtime(3247),db=storage();ctx.localStorage=db;
 for(const f of ['hra/js/pravidla/garaz-lak.js','preteky/k7-i18n.js','preteky/auta.js','preteky/engine.js','preteky/stav-otazok-kos.js','preteky/k8-pohar.js','preteky/ulozenie-k5.js','preteky/stav-kola.js'])run(read(f),f);
 const {S,R,H,V,G,valid,create}=run('({S:K5Save,R:K5Race,H:MestoHistoria,V:MestoStavba,G:MestoGarazUpravy,valid:platnyHernyStav,create:vytvoritUlozenieHry})');
 const client=create();await client.inicializovat();
 const {subjectPractice,...settings}=cfg;
 await client.nastavit(settings);
 const saved=()=>JSON.parse(db.getItem(key)),history=()=>saved().priebeh.historiaOtazok,seen=()=>history()?.n??0;
 await client.upravitPriebeh(s=>{
  const city=V.city({});city.steps.auto=city.steps.draha=city.steps.stadion=10;
  return {vystavba:city,mince:2.5,postaveneDomy:['06']};
 });
 const trace=[],record=(mode,q)=>{trace.push([mode,q.id||q.idOtazky,H.wording(q)]);assert.equal(seen(),trace.length);};
 const logDisplay=async(mode,q,token)=>{
  const rev=saved().revizia;
  const result=await client.upravitPriebeh(s=>{
   if(rev!==s.revizia||!H.record(s.priebeh,q,token,mode))return null;
   if(['tovaren/F1','pristav'].includes(mode))s.priebeh.otvoreneMini={...s.priebeh.otvoreneMini,[mode]:q};
   return s.priebeh;
  },{lenTrvalo:true});
  assert.equal(result.vysledok,'ulozene');record(mode,q);
 };
 const main=()=>run('vytvoritBezneZadanie')(saved(),'2026-12-21');
 if(!legacy){
  await logDisplay('hra',main(),'start');
  for(const mode of ['garaz','tovaren/F1','pristav']){
    const q=G.pickQuestion(saved(),bank,null,{},['matematika']);
    assert.equal(H.usage(q,history()).count,0);
    await logDisplay(mode,q,q.token);
    if(mode!=='garaz')assert.equal(G.resumeOrPick(saved(),bank,mode).token,q.token);
  }
 }else{
   const q=old.english,s=saved(),token='old-english';
   s.priebeh.garazUpravyL1={stupen:0,seria:1,pending:{id:q.id,subject:q.subject,token,cfg:'sk/sk/1',lang:'sk',q:{...q,catalogueExact:true,required:1}}};
   assert.equal(G.view(s).pending.token,token);
   assert.ok(G.submit(s,token,q.answers,'roadster',0));
 }
 assert.ok((await S.pick('roadster',0)).ok);const access=S.access();assert.ok(access.ok,access.reason);
 const seed='3247',pack=legacy?old.race:freezeQuestions(bank,seed,access);
 const englishRace=pack.questionSnapshot.items.filter(x=>x.subject==='anglictina').length;
 assert.equal(englishRace>0,legacy);assert.equal(seen(),trace.length);
 const r={schema:5,token:'race-v7',id:'roadster',lot:0,stage:0,grade:1,lang:'sk',paint:access.paint,trackLevel:1,seed,
  field:R.drawField(0,'roadster',seed),...pack,phase:'question',index:0,seq:0,answer:null,history:[]};
 assert.ok(R.valid(r));
 await client.upravitPriebeh(s=>({...s.priebeh,preteky3dV1:{round:r,wins:{}}}));
 await client.nastavit({rocnik:2});assert.equal((await R.request('open')).reason,'grade-changed');
 await client.nastavit({rocnik:1});
 let race=(await R.request('open')).value;
 const move=async(action,arg)=>{const a=await R.request(action,race,arg);assert.ok(a.ok,action+':'+a.reason);race=a.value;};
 while(race.phase!=='finish'){
  const q=R.qFor(race);assert.equal(q.id,pack.questionIds[race.index]);
  const ticket={...race,revision:saved().revizia};
  assert.ok(!(await R.request('shown',{...ticket,revision:ticket.revision-1})).ok);
  assert.ok((await R.request('shown',ticket)).ok);record('preteky',q);
  await move('open');assert.ok((await R.request('shown',{...ticket,revision:saved().revizia})).ok);
  assert.equal(seen(),trace.length);
  await move('answer',q.correctIndex);await move('drive',true);await move('settle');if(race.phase==='between')await move('next');
 }
 assert.ok(!(await R.request('settle',race)).ok);assert.equal(saved().priebeh.mince,2.5+race.award);
 const locale='sk',grade=1,level=1;
 const hooks={key,valid,active:()=>true,context:s=>({locale:s.nastavenia.jazykRozhrania,grade:s.nastavenia.rocnik,available:true,level,questionScope:{...cfg,history:history()}}),day:()=>'2026-12-21'};
 const native=nativeFootball({hooks,config:{locale,grade},storage:db,locks:navigator.locks,uuid:()=>crypto.randomUUID()});
 const players=roster([]),ids=pickPlan(players,'2-1-1'),home=ownTeam(players,'2-1-1',ids,'blue'),picks={formation:'2-1-1',ids,kit:'blue'};
 const away={kit:'gold',on:home.on.map(p=>({...p,id:'away-'+p.id})),bench:[]};
 const questionPack=legacy?old.football:chooseQuestionPack(bank,3247,native.view().questionScope);
 const englishFootball=questionPack.questions.filter(x=>x.subject==='anglictina').length;assert.equal(englishFootball>0,legacy);
 const launch={roundId:'match-3247',seed:3247,grade,locale,level,home,away,questionPack,...(legacy?{}:{orderedQuestions:true})};
 const feed={...feedFromPack(questionPack,prepareFeed),ordered:launch.orderedQuestions};
 const before=seen();assert.equal(feed.reserveItems.length,120);
 let state=createMatch({...launch,stadiumLevel:level},feed);
 const checkpoint=async create=>{
  const v=native.view();
  const ack=await native.checkpoint({create,launch,picks,snapshot:saveMatch(state),expectedEpoch:v.epoch,previous:v.state?.revision,nativeRevision:v.nativeRevision,nativeWitness:v.nativeWitness,expectedDay:v.day});
  assert.ok(ack.ok,JSON.stringify(ack));return ack;
 };
 await checkpoint(true);assert.equal(seen(),before);
 await client.nastavit({jazyk:'en',jazykRozhrania:'en'});assert.throws(()=>native.view(),/Stale/);
 await client.nastavit({jazyk:'sk',jazykRozhrania:'sk'});
 let award=0;
 while(state.phase!=='finished'){
   const pending=state.pending,command={roundId:state.roundId,revision:state.revision,promptId:pending?.id};
   switch(state.phase){
    case 'play':Object.assign(command,{type:'advance',ms:120000});break;
    case 'choice':Object.assign(command,{type:'choose',option:pending.options[0].id});break;
    case 'question':{
     const v=native.view(),restored=restoreMatch(v.record.snapshot,feed);assert.deepEqual(restored.pending,pending);
     const args=[state.roundId,pending.id,state.revision];
     assert.ok(!(await native.shown(...args,v.nativeRevision-1)).ok);
     assert.ok((await native.shown(...args,v.nativeRevision)).ok);record('futbal',pending.question);
     assert.ok((await native.shown(...args,native.view().nativeRevision)).ok);assert.equal(seen(),trace.length);
     Object.assign(command,{type:'answer',index:pending.question.correctIndex});break;
    }
    case 'feedback':command.type='continue';break;
    default:assert.fail(state.phase);
   }
   const result=dispatch(state,command,feed);assert.equal(result.reason,null);state=result.state;
   const ack=await checkpoint(false);if(ack.settlement)award=ack.settlement.award;
 }
 const displayed=seen()-before;assert.ok(displayed>0);await checkpoint(false);
 assert.equal(saved().priebeh.mince,2.5+race.award+award);assert.ok(valid(saved()));
 assert.equal(feed.reserveItems.filter(q=>trace.some(t=>t[0]==='futbal'&&t[1]===q.id)).length,0);
 await logDisplay('hra',main(),'end');
 const repeats=trace.filter((t,i)=>trace.slice(Math.max(0,i-2),i).some(u=>t[1]===u[1]||t[2]===u[2])).length;
 if(!legacy)assert.equal(repeats,0);
 report.push({legacy,revision:pack.questionSnapshot.catalogue,seed,englishRace,englishFootball,raceAward:race.award,footballAward:award,footballPrepared:feed.items.length,displayed,reserve:feed.reserveItems.length,reserveSeen:0,repeats,trace});
 console.log('PASS',legacy?'pre-wave':'new',trace.length,'displays, awards',race.award,award,'English',englishRace,englishFootball);
}
evidence('obnova',report);
