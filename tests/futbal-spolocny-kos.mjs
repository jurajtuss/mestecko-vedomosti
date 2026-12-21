import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import {MATH} from '../preteky/matematika-kos.mjs';
import {chooseQuestionPack} from '../futbal/otazky/kos-vyber.mjs';
import {validPack,feedFromPack,matchesPack} from '../futbal/otazky/kos-format.mjs';
import {ownTeam,pickPlan,roster} from '../futbal/hraci-v3.mjs';
import {prepareFeed,createMatch,dispatch,saveMatch,restoreMatch} from '../futbal/jadro/jadro-zapasu.mjs';

const root=new URL('../hra/garaz-kos/',import.meta.url);
const loader=createGarageLoader(path=>readFile(new URL(path,root)));
const manifest=JSON.parse(await readFile(new URL('index.json',root)));
let prepared=0;
for(const cell of Object.keys(manifest.cells)){
  const [locale,year]=cell.split('/'),grade=Number(year);
  const bank=await loader.prepare({jazyk:locale==='sk'?'sk':'en',jazykRozhrania:locale,rocnik:grade,zvolenyJazyk:true});
  const byId=new Map(bank.items.map(row=>[row.id,row]));
  const math=new Map(MATH[cell].map(([id,prompt,options,correctIndex])=>[id,{prompt,options,correct:options[correctIndex]}]));
  for(const practice of [1,9]){
    const scope={fyzikaOd:7,chemiaOd:7,subjectPractice:Object.fromEntries(["slovencina","anglictina","logika","prirodoveda","fyzika","chemia"].map(s=>[s,practice]))};
    const pack=chooseQuestionPack(bank,grade*139+practice,scope);
    assert.ok(pack,cell);assert.equal(pack.version,2);
    const saved=JSON.parse(JSON.stringify(pack));
    const feed=feedFromPack(saved,prepareFeed);
    assert.ok(matchesPack({locale,grade,questionPack:saved},{locale,grade,feed}));
    assert.equal(feed.reserveItems.length,120);
    assert.equal(new Set(feed.reserveItems.map(q=>q.correctIndex)).size,4);
    for(const q of [...feed.items,...feed.reserveItems]){
      const row=byId.get(q.id),m=math.get(q.id);
      if(q.subject==='matematika'){
        assert.equal(q.prompt,m.prompt);assert.deepEqual([...q.options].sort(),[...m.options].sort());assert.equal(q.options[q.correctIndex],m.correct);
      }else{
        assert.equal(q.subject,row.subject);assert.equal(q.grade,row.grade);assert.equal(q.locale,row.locale);
        assert.equal(q.prompt,row.sportPrompt??row.prompt);assert.deepEqual([...q.options].sort(),[...row.options].sort());assert.equal(q.options[q.correctIndex],row.answers[0]);
        assert.ok(globalThis.MestoPrahPredmetov.allowed(row,practice,scope));
      }
    }
    const modified=structuredClone(pack);modified.reserveQuestions[0].grade=0;
    assert.equal(validPack(modified),false);
    prepared++;
  }
}
console.log('PASS',prepared,'football selections and restored feeds across all language/grade combinations');

const grade=9,locale='sk';
const bank=await loader.prepare({jazyk:locale,jazykRozhrania:locale,zvolenyJazyk:true,rocnik:grade});
const players=roster([]),home=ownTeam(players,'2-1-1',pickPlan(players,'2-1-1'),'blue');
const away={kit:'gold',on:home.on.map(p=>({...p,id:'away-'+p.id})),bench:[]};
let reserveAnswered=false;
{
  const seed=271;
  const pack=chooseQuestionPack(bank,seed);
  const feed=feedFromPack(pack,prepareFeed);
  const reserves=new Set(feed.reserveItems.map(q=>q.id));
  let state=createMatch({roundId:'test',seed,grade,locale,stadiumLevel:3,home,away},feed);
  // Start at the boundary where all opening questions have been used.
  state.usedQuestions=feed.items.map(q=>q.id);
  while(state.phase!=='finished'){
    const pending=state.pending,command={roundId:state.roundId,revision:state.revision,promptId:pending?.id};
    switch(state.phase){
      case 'play': Object.assign(command,{type:'advance',ms:120000});break;
      case 'choice': Object.assign(command,{type:'choose',option:pending.options[0].id});break;
      case 'question':
        if(reserves.has(pending.question.id)){
          const saved=JSON.parse(JSON.stringify(pack));
          const resumed=restoreMatch(saveMatch(state),feedFromPack(saved,prepareFeed));
          assert.deepEqual(resumed.pending,pending);
          state=resumed;reserveAnswered=true;
        }
        Object.assign(command,{type:'answer',index:pending.question.correctIndex});break;
      case 'feedback': command.type='continue';break;
      default: assert.fail(state.phase);
    }
    const result=dispatch(state,command,feed);
    assert.equal(result.reason,null);state=result.state;
  }
}
assert.ok(reserveAnswered,'Expected to play beyond the opening questions');
console.log('PASS shared reserve reached in play, saved, resumed, answered and match finished');

// These are the fingerprints in Slovak matches from either side of the first language correction.
const {restoreOriginalFeed}=await import('../futbal/otazky/adapter.mjs');
const {LEGACY_VERSION,exactReserveId}=await import('../futbal/otazky/kos-format.mjs');
for(const [grade,oldText,correctedText,reserveStamp] of [[1,381209179,2212746881,917755333],[2,768679568,1148105933,444480165]]){
  for(const stamp of [oldText,correctedText]){
    const feed={id:LEGACY_VERSION+'/sk/'+grade,stamp,reserveId:exactReserveId('sk',grade),reserveStamp};
    const restored=restoreOriginalFeed({grade,locale:'sk',feed},prepareFeed);
    assert.equal(restored.stamp,stamp);
    assert.equal(restored.reserveStamp,reserveStamp);
  }
}
