// Real feed identities, network failure and resume, extending vlna1-obnova.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {runtime,config,storage,read,evidence} from './vlna1-runtime.mjs';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import '../preteky/stav-otazok-kos.js';
import {freezeQuestions} from '../preteky/kos-preteky.mjs';
import {chooseQuestionPack} from '../futbal/otazky/kos-vyber.mjs';
import {stamp,validPack,exactReserveId,validQuestion,norm} from '../futbal/otazky/kos-format.mjs';
import {reserve,makeFeed} from '../futbal/otazky/kos-obnova.mjs';
import {createFootballFeed,restoreOriginalFeed} from '../futbal/otazky/adapter.mjs';
import {ownTeam,pickPlan,roster} from '../futbal/hraci-v3.mjs';
import {prepareFeed,createMatch,dispatch,saveMatch,restoreMatch} from '../futbal/jadro/jadro-zapasu.mjs';
import {explanations,reserveWhy} from '../hra/js/sport-riesenia.mjs';
import {MATH} from '../preteky/matematika-kos.mjs';
const {run}=runtime();
for(const f of ['hra/js/pravidla/garaz-lak.js','preteky/k7-i18n.js','preteky/auta.js','preteky/engine.js','preteky/otazky-vsetky.js','preteky/k7-vyber-otazok.js','preteky/stav-otazok-kos.js','preteky/k8-pohar.js','preteky/ulozenie-k5.js','preteky/stav-kola.js'])run(read(f),f);
const {K,R}=run('({K:K7Questions,R:K5Race})');
const stats={profiles:0,banka:0,k7:0,rezerva:0,templates:0,math:0,powers:0,race4:0,race5:0,
 matches:{legacy:0,v1:0,v2:0,offline:0},missingWhy:0};
const templates=new Set();
const loader=createGarageLoader(p=>fs.readFile(new URL('../hra/garaz-kos/'+p,import.meta.url)));
const players=roster([]),ids=pickPlan(players,'2-1-1'),home=ownTeam(players,'2-1-1',ids,'blue');
const away={kit:'gold',on:home.on.map(p=>({...p,id:'away-'+p.id})),bench:[]};
globalThis.localStorage=storage();
let attempted=0;
const offline=async()=>{attempted++;throw Error('offline')};
const online=async url=>({ok:true,arrayBuffer:async()=>new Uint8Array(await fs.readFile(url))});
function complete(rows,map){
 for(const q of rows)assert.ok(map?.[q.id]?.trim()&&!/NaN|undefined|Infinity/.test(map[q.id]),q.id);
}
for(const cell in JSON.parse(read('hra/garaz-kos/index.json')).cells){
 const [locale,g]=cell.split('/'),grade=+g,seed=2286268048;
 const cfg=config(locale,grade),bank=await loader.prepare(cfg);
 globalThis.fetch=offline;
 const raw=createFootballFeed({locale,grade},prepareFeed);
 const all=[...raw.items,...raw.reserveItems],source=await explanations(all,null,'banka');
 complete(all,source);
 stats.banka+=raw.items.length;stats.rezerva+=raw.reserveItems.length;
 for(const q of raw.reserveItems){
  templates.add(q.id.split('/')[3]);assert.equal(source[q.id],reserveWhy(q));
 }
 const race={token:'trial',lot:0,stage:0,lang:locale,grade,paint:'roadster-red',trackLevel:1,id:'roadster',seed:'trial',index:0,phase:'question',answer:null,seq:0,history:[]};
 const older={...race,schema:4,qrev:K.revision,questionIds:K.draw(locale,grade,race.seed)};
 assert.ok(R.valid(older),cell);stats.race4++;
 const previous=K.pool(locale,grade).a;
 complete(previous,await explanations(previous,null,'k7'));stats.k7+=previous.length;
 const live={...race,schema:5,...freezeQuestions(bank,race.seed,cfg)};
 assert.ok(R.valid(live),cell);stats.race5++;
 const rows=live.questionSnapshot.items;
 complete(rows,await explanations(rows,null,'k7'));
 const corrupt=structuredClone(live),z=corrupt.questionSnapshot;
 delete z.items[0].why;z.seal=K5QuestionSnapshot.seal(live.seed,z.catalogue,z.items);
 assert.equal(R.valid(corrupt),false);
 delete z.explained;
 assert.ok(R.valid(corrupt));
 const pack=chooseQuestionPack(bank,seed,cfg);
 assert.ok(validPack(pack));
 assert.ok([...pack.questions,...pack.reserveQuestions].every(q=>Object.keys(q).length===7));
 const bad=structuredClone(pack);bad.explanations[pack.questions[0].id]=' ';
 assert.equal(validPack(bad),false);
 const {explanations:map,...v2}=pack;
 const {reserveQuestions,...v1}=v2;
 // The old fixed quota and the narrower v1 length limits both apply.
 const primary=raw.items.map(q=>validQuestion(q,locale,grade)?q:null);
 for(const [i,q] of raw.items.entries())if(!primary[i]){
  primary[i]=[...v2.questions,...v2.reserveQuestions].find(row=>row.subject===q.subject&&
    !primary.some(t=>t&&(t.id===row.id||norm(t.prompt)===norm(row.prompt))));
  assert.ok(primary[i],cell);
 }
 Object.assign(v1,{version:1,questions:primary,stamp:stamp(primary),reserveId:exactReserveId(locale,grade),reserveStamp:stamp(reserve(locale,grade))});
 for(const [name,version] of Object.entries({legacy:null,offline:pack,v1,v2})){
  if(version)assert.ok(validPack(version),name+cell);
  const feed=version?makeFeed(version,prepareFeed):raw;
  const before=attempted;
  const game=createMatch({locale,grade,seed,home,away,stadiumLevel:5,roundId:'old-'+cell},feed);
  const started=dispatch(game,{type:'advance',ms:5000,roundId:game.roundId,revision:0},feed).state;
  assert.equal(started.phase,'question');
  const snapshot=saveMatch(started);
  const resumed=version?makeFeed(version,prepareFeed):restoreOriginalFeed(started,prepareFeed);
  if(name==='v1'||name==='v2')globalThis.fetch=online;
  const cards=[...resumed.items,...resumed.reserveItems];
  const why=await explanations(cards,version?.explanations,'banka');
  complete(cards,why);
  globalThis.fetch=offline;
  assert.deepEqual(await explanations(cards,version?.explanations,'banka'),why);
  assert.equal(resumed.stamp,feed.stamp);
  assert.equal(resumed.reserveStamp,feed.reserveStamp);
  assert.equal(saveMatch(restoreMatch(snapshot,resumed)),snapshot);
  const result=dispatch(started,{type:'answer',index:(started.pending.question.correctIndex+1)%4,
    promptId:started.pending.id,revision:started.revision,roundId:started.roundId},resumed);
  assert.equal(result.state.pending.answer.correct,false);
  assert.deepEqual(restoreMatch(saveMatch(result.state),resumed).pending,result.state.pending);
  assert.equal(attempted,before);
  stats.matches[name]++;
 }
 globalThis.fetch=online;
 const restored=await explanations(z.items,null,'k7');
 complete(z.items,restored);
 globalThis.fetch=offline;
 assert.deepEqual(await explanations(z.items,null,'k7'),restored);
 for(const [id,prompt,options,key,why] of MATH[cell]){
  assert.ok(why?.trim()&&!/NaN|undefined|Infinity/.test(why),id);
  if(id.startsWith('mat-8-mocnina-')){
   const n=id.match(/(\d+)²/)[1];
   assert.ok(why.includes(n+' × '+n+' = '+options[key]));stats.powers++;
  }
  stats.math++;
 }
 stats.profiles++;
}
stats.templates=templates.size;
assert.deepEqual([stats.banka,stats.k7,stats.rezerva,stats.templates],[1165,1517,7560,30]);
globalThis.fetch=offline;
const sentinel={id:'missing',locale:'sk',grade:1},save=JSON.stringify(sentinel);
assert.equal(await explanations([sentinel],null,'k7'),null);
const diag=JSON.parse(localStorage.getItem('mestecko-diagnostika-otazok')).at(-1);
assert.deepEqual(Object.keys(diag),['id','source','lang','grade','reason','timestamp']);
assert.equal(diag.source,'offline');assert.equal(JSON.stringify(sentinel),save);
assert.equal(localStorage.getItem('mestecko-vedomosti-stav'),null);
stats.diagnostic=diag;
console.log(stats);evidence('vlna4-obnova',stats);
