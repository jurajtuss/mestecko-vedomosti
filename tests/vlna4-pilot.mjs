import assert from "node:assert/strict";
import { runtime, config, storage, evidence, read } from "./vlna1-runtime.mjs";

const {ctx,run}=runtime(1907);
run(read("hra/js/pravidla/spolocny-kos.js"));
const {mix,newGame,makeStore,key,house,history}=run('({mix:MestoMix,newGame:novyHernyStav,makeStore:vytvoritUlozenieHry,key:KLUC_ULOZENIA_HRY,house:HouseRules,history:MestoHistoria})');
const day='2026-12-22', results={};
function profile(lang='sk',g=3,first=false){
  const s=newGame();
  Object.assign(s.nastavenia,config(lang,g));
  s.priebeh=first?{prvyDom:0,postaveneDomy:[]}:{postaveneDomy:['06']};
  mix.migrate(s);
  return s;
}
function next(s,branch='domy',when=day) {
  const f=s.priebeh.mix.feedback;
  mix.open(s,branch,f?.id??null,when);
  const a=mix.active(s);assert.ok(a, JSON.stringify(s.priebeh.mix));
  const q=mix.question(s,a);assert.ok(q?.why, a.zadanie.idOtazky);
  return {a,q};
}
function solve(s,branch='domy',score=1,when=day){
  const {a,q}=next(s,branch,when);
  const pick=score===1 ? (q.kind==='poskladaj'?q.tokens:q.answers.length===1?q.answers[0]:q.answers)
    : score===0.5?[q.answers[0]]:q.kind==='chyba'?q.tokens.find(t=>!q.answers.includes(t)):q.options.find(x=>!q.answers.includes(x));
  assert.ok(mix.submit(s,branch,a.id,pick,when),a.zadanie.idOtazky);
  const f=s.priebeh.mix.feedback;
  assert.equal(f.spravna,score===1,a.zadanie.idOtazky);
  assert.equal(f.ciastocna,score===0.5);
  skontroluj(s);
  return f;
}
function skontroluj(s){assert.ok(run('platnyHernyStav')(s));run('skopirovatJson')(s);}
const total=(s)=>s.priebeh.spolocnyBonus.pocet;
const s=profile('sk',3,true);
const first=[];
for(let i=0;i<10;i++)first.push(solve(s).subject);
assert.equal(new Set(first.slice(0,5)).size,5);
assert.ok(first.every((v,i)=>!i||first[i-1]!==v));
assert.equal(s.priebeh.prvyDom,10);
assert.ok(s.cakajuce.bonus);assert.equal(s.priebeh.postaveneDomy.join(),'06');
const bonus=next(s);
assert.equal(bonus.q.options.length,4);assert.equal(bonus.q.required,1);
assert.notEqual(bonus.a.subject,first.at(-1));
solve(s);assert.equal(s.priebeh.prvyDom,undefined);
assert.equal(mix.route(s,'draha'),null);
assert.equal(mix.open(s,'draha'),false);
assert.equal(mix.route(s,'tovarne'),null);
function unlockAll(g){g.priebeh.vystavba=run('MestoStavba').city(g.priebeh);g.priebeh.vystavba.steps.domy=6;g.priebeh.vystavba.steps.auto=1;return g;}
const split=unlockAll(profile('sk',3,false));
for(let i=0;i<10;i++)solve(split,i<6?'domy':'draha');
assert.equal(split.priebeh.vystavba.steps.domy,6);
const before=structuredClone(split.cakajuce.bonus);
assert.ok(before);
assert.equal(next(split,'domy').a.id,before.id);
const reload=JSON.parse(JSON.stringify(split));
assert.equal(next(reload,'domy').a.id,before.id);
assert.equal(reload.priebeh.vystavba.partial.domy,6);assert.equal(reload.priebeh.vystavba.partial.draha,4);
assert.equal(mix.counter(reload),10);
solve(reload);
for(let i=0;i<4;i++)solve(reload);
assert.equal(reload.priebeh.vystavba.steps.domy,7);
assert.equal(reload.priebeh.vystavba.partial.draha,4);
assert.equal(total(reload),4);
results.D1={first,subject:bonus.a.subject,before:[6,4,10],after:[1,4,4]};
const capped=profile();capped.priebeh.denneOdmeny={datum:day,mince:0,kroky:12};
for(let i=0;i<10;i++)solve(capped);
assert.equal(capped.priebeh.vystavba.steps.domy,0);assert.ok(capped.cakajuce.bonus);
const ko=profile('sk',3,true);ko.priebeh.dom06={activated:true,firstPet:false};
for(let i=0;i<10;i++)solve(ko);
const money=ko.priebeh.mince;
solve(ko,'domy',0);assert.equal(ko.priebeh.dom06.firstPet,false);
assert.equal(ko.priebeh.mince,money);assert.equal(ko.priebeh.postaveneDomy.join(),'06');
assert.equal(ko.priebeh.prvyDom,undefined);assert.equal(ko.cakajuce.bonus,null);assert.equal(ko.priebeh.mix.repairs.length,0);
results.D2={cap:12,stepsAdded:0,bonus:true,firstPet:false};
function stores(s){
  const db=storage();db.setItem(key,JSON.stringify(s));let turn=Promise.resolve();
  const locks={request:(k,opts,fn)=>{assert.equal(k,key);assert.equal(opts.mode,'exclusive');return turn=turn.then(fn)}};
  return ()=>makeStore({ziskatUlozisko:()=>db,ziskatZamky:()=>locks});
}
const old=newGame();Object.assign(old.nastavenia,config('sk',5));
old.revizia=15;
old.cakajuce.bonus={id:'old',zadanie:{idOtazky:'old'}};
old.priebeh={mince:141,prvyDom:10,postaveneDomy:['06'],dom06:{activated:true,firstPet:false},
  matematika:{spravneDoBonusu:7,odznaky:[1],pokracovanie:{druh:'bonus',id:'old'}},
  ucivo:{prirodoveda:{spravneDoBonusu:5,bonus:{token:'old1'}},logika:{pending:{kind:'bonus',token:'old2',task:{typ:'poskladaj'}}}}};
const load=stores(old);const store=load();const migrated=(await store.inicializovat()).stav;
assert.equal(migrated.revizia,16);assert.equal(total(migrated),0);assert.equal(migrated.priebeh.prvyDom,undefined);
assert.equal(migrated.cakajuce.bonus,null);assert.ok(!migrated.priebeh.ucivo.logika.pending&&!migrated.priebeh.ucivo.prirodoveda.bonus);
assert.equal(migrated.priebeh.mince,141);assert.equal(migrated.priebeh.matematika.odznaky[0],1);
assert.equal(migrated.priebeh.dom06.firstPet,false);assert.equal(migrated.priebeh.postaveneDomy[0],'06');
assert.equal((await load().inicializovat()).stav.revizia,16);
assert.equal((await load().inicializovat()).stav.revizia,16);
assert.equal(mix.submit(migrated,'domy','old','A',day),false);
const halfHouse=structuredClone(old);halfHouse.priebeh.prvyDom=6;halfHouse.priebeh.matematika.spravneDoBonusu=6;
halfHouse.priebeh.postaveneDomy=[];mix.migrate(halfHouse);
assert.equal(total(halfHouse),0);assert.equal(halfHouse.priebeh.prvyDom,6);
for(let i=0;i<4;i++)solve(halfHouse);
assert.equal(total(halfHouse),4);assert.equal(halfHouse.priebeh.prvyDom,undefined);assert.equal(halfHouse.cakajuce.bonus,null);
for(let i=0;i<6;i++)solve(halfHouse);
assert.ok(halfHouse.cakajuce.bonus);
const again=stores(halfHouse);
for(let i=0;i<2;i++)assert.equal((await again().inicializovat()).stav.cakajuce.bonus.id,halfHouse.cakajuce.bonus.id);
results.D3={old:'7+5',new:0,rev:[15,16,16,16],house:'6/10',newBonusRetained:true};
function prepared(grade,subject,matcher,branch='domy'){
  const game=profile('sk',grade);
  const c=game.nastavenia;
  const pick=mix.pool(c,subject,1,1).find(t=>matcher(t,mix.question(game,{subject,zadanie:t,shuffle:0})));
  assert.ok(pick);
  game.cakajuce.otazka={id:'prepared',subject,kind:'regular',route:mix.route(game,branch),zadanie:pick,shuffle:0};
  return game;
}
const part=prepared(5,'matematika',t=>/^\d+$/.test(t.spravnaOdpoved)&&Number(t.spravnaOdpoved)>=6);
part.cakajuce.otazka.zadanie.dveMoznosti=true;
part.priebeh.spolocnyBonus.pocet=9;
part.priebeh.matematika={seriePodlaPasma:{1:3}};
const half=solve(part,'domy',0.5);
assert.ok(half.why);assert.equal(half.practice.answers.length,2);
assert.equal(total(part),9);assert.equal(part.priebeh.matematika.seriePodlaPasma[1],3);
assert.equal(part.priebeh.vystavba.steps.domy,0);assert.equal(part.priebeh.mince,2.5);
assert.equal(part.priebeh.mix.order,1);assert.equal(part.cakajuce.bonus,null);
results.D4={answers:half.practice.answers,why:half.why,coins:half.zmenaMinci,streak:3,bonus:9};
const retry=unlockAll(profile('sk',5));
retry.priebeh.mix.cycle=['matematika','logika','chemia','slovencina','fyzika','anglictina'];
retry.priebeh.mix.key=['sk',5,...mix.subjects(retry.nastavenia)].join('/');
solve(retry);
const err=solve(retry,'domy',0);
const missed=err.questionId;
const others=[];
for(let i=0;i<3;i++)others.push(solve(retry,'draha').subject);
const repaired=solve(retry,'draha');
assert.equal(repaired.questionId,missed);
assert.equal(retry.priebeh.mix.repairs.length,1);
assert.ok(!retry.priebeh.mix.repairs[0].due);
assert.equal(retry.priebeh.vystavba.partial.draha,4);
assert.equal(total(retry),5);
assert.equal(solve(retry,'domy',1,'2026-12-23').questionId,missed);
assert.equal(retry.priebeh.mix.repairs.length,0);
const clash=profile();clash.priebeh.spolocnyBonus.pocet=7;
clash.priebeh.mix.key=['sk',3,...mix.subjects(clash.nastavenia)].join('/');
clash.priebeh.mix.cycle=['logika','matematika','prirodoveda','anglictina','slovencina'];
const mistake=solve(clash,'domy',0);
for(let i=0;i<3;i++)solve(clash);
assert.equal(next(clash).a.kind,'bonus');solve(clash);
assert.equal(clash.priebeh.mix.order,4);
assert.equal(next(clash).a.zadanie.idOtazky,mistake.questionId);
const german=profile('de',1,true);
for(let i=0;i<10;i++){
  const {q,a}=next(german);
  assert.doesNotMatch(a.zadanie.idOtazky,/^logika\/l1\/3[4-9]$/);
  assert.ok(q.why);
  solve(german);
}
assert.equal(german.priebeh.prvyDom,10);
results.D5={at:2,missed,others,returnAt:6,goal:'draha',nextDay:1,collision:'bonus first',de1:10};
const concurrent=profile();
concurrent.priebeh.spolocnyBonus.pocet=9;
const get=stores(concurrent);
const one=get(),two=get();
await Promise.all([one.inicializovat(),two.inicializovat()]);
const concurrentResults=[];
for(const kind of ['regular','bonus']){
  const {stav:shown}=await one.upravitOtazky(v=>mix.open(v,'domy',v.priebeh.mix.feedback?.id));
  const card=mix.active(shown),question=mix.question(shown,card);
  assert.equal(card.kind,kind);
  const answer=question.kind==="poskladaj"?question.tokens:question.answers.length===1?question.answers[0]:question.answers;
  const both=await Promise.all([one,two].map(store=>store.upravitOtazky(v=>mix.submit(v,'domy',card.id,answer,day))));
  assert.deepEqual(both.map(e=>e.vysledok).sort(),['bezZmeny','ulozene']);
  const after=(await one.nacitat()).stav;
  assert.equal(after.revizia,shown.revizia+1);
  assert.equal(after.priebeh.hviezdy,1);
  assert.equal(after.priebeh.vystavba.partial.domy,1);
  assert.equal(after.priebeh.veci?.length||0,kind==='regular'?0:1);
  concurrentResults.push({kind,attempts:2,writes:1,rewards:1});
}
results.D6=concurrentResults;
// A half answer advances distance once, without increasing the shared balance.
const spacing=unlockAll(profile('sk',5));
const cycle=['slovencina','logika','matematika','chemia','fyzika','anglictina'];
const setCycle=(v,ids)=>{
  v.priebeh.mix.key=[v.nastavenia.jazykRozhrania,v.nastavenia.rocnik,...mix.subjects(v.nastavenia)].join('/');
  v.priebeh.mix.cycle=ids;
};
setCycle(spacing,cycle);
solve(spacing);
const second=solve(spacing,'domy',0);
const firstBetween=structuredClone(part.posledne.otazka.vysledok.practice.task);
spacing.cakajuce.otazka={id:'between',kind:'regular',subject:'matematika',zadanie:firstBetween,shuffle:0,route:mix.route(spacing,'draha')};
spacing.priebeh.mix.cycle=spacing.priebeh.mix.cycle.filter(x=>x!=='matematika');
const between=[solve(spacing,'draha',.5),solve(spacing,'draha'),solve(spacing,'draha')];
assert.equal(total(spacing),3);
assert.equal(spacing.priebeh.vystavba.partial.draha,2);
assert.equal(solve(spacing,'draha').questionId,second.questionId);
assert.equal(spacing.priebeh.mix.order,6);
assert.equal(history.history(spacing.priebeh).n,6);
results.D5.halfIntervening=between.map(v=>[v.subject,v.ciastocna?0.5:1]);
// An unavoidable adjacent repair at the upper limit must be explained in history.
const deadline=profile();
const deadlineTask=mix.pool(deadline.nastavenia,'matematika',1,1)[0];
Object.assign(deadline.priebeh.mix,{last:'matematika',order:6,repairs:[{subject:'matematika',day,due:4,task:deadlineTask}]});
const forced=solve(deadline);
assert.equal(forced.questionId,deadlineTask.idOtazky);
const last=history.history(deadline.priebeh).tail.at(-1);
assert.equal(last.exception,'termin-opravy');
results.D5.deadline={after:5,reason:last.exception};
const moved=profile('sk',5);
const changed=moved.priebeh.mix;
changed.repairs=[{subject:'fyzika',day,due:1,task:mix.pool(moved.nastavenia,'fyzika',1,1)[0]},
  {subject:'chemia',day,due:1,task:mix.pool(moved.nastavenia,'chemia',1,1)[0]}];
Object.assign(moved.nastavenia,config('sk',4));
const allowed=mix.pool(moved.nastavenia,'prirodoveda',1,1)[0];
changed.order=4;
changed.repairs.push({subject:'prirodoveda',day,due:2,task:allowed});
assert.equal(solve(moved).questionId,allowed.idOtazky);
results.D5.changedGrade='5 -> 4';
const full=profile();
full.priebeh.veci=run('katalogVeciL1.map(i=>i.id)');
full.priebeh.dom06={activated:true,firstPet:true,pets:['rybicky','skrecok','macka','psik','papagaj']};
full.priebeh.spolocnyBonus.pocet=9;
solve(full);
const fullCoins=full.priebeh.mince;
solve(full);
assert.equal(full.priebeh.mince,fullCoins+10);
results.D2.fullCollection={items:full.priebeh.veci.length,pets:5,extraCoins:10};
const preserved=structuredClone(old);
const mathSet=mix.pool(preserved.nastavenia,'matematika',1,1);
preserved.cakajuce.otazka={id:'ordinary',zadanie:mathSet[1]};
preserved.cakajuce.skuska={id:'exam',zadanie:{...mathSet[0],skuska:{otazky:[mathSet[0]],odpovede:[]}}};
preserved.priebeh.matematika.skoro=[{otazka:mathSet[2],po:4}];
preserved.priebeh.matematika.dalsiDen=[{otazka:mathSet[2],datum:day}];
const migratedSlots=(await stores(preserved)().inicializovat()).stav;
assert.equal(migratedSlots.priebeh.mix.repairs.length,1);
assert.equal(migratedSlots.priebeh.mix.repairs[0].due,3);
assert.equal(solve(migratedSlots).id,'exam');
assert.equal(total(migratedSlots),0);
assert.equal(solve(migratedSlots).id,'ordinary');
assert.equal(total(migratedSlots),1);
results.D3.kept=['exam','ordinary','merged repair','coins','badges','Ko-fi'];
const temp=makeStore({ziskatUlozisko(){throw Error('disabled')},docasnaUkazka:true});
await temp.inicializovat();
assert.equal((await temp.nastavit({jazyk:'sk',zvolenyJazyk:true,vek:8,rocnik:3})).vysledok,'docasne');
assert.equal((await temp.upravitOtazky(v=>mix.open(v,'domy'))).vysledok,'docasne');
results.D3.noStorage=true;
run(read('hra/js/zvuk.js'));
const starts=[];
ctx.Audio=class{
  constructor(){this.currentTime=1}
  play(){starts.push(this.currentTime);this.currentTime=.1;return Promise.reject(Error('blocked'))}
};
let enabled=true;
const audio=run('pripravitZvuk')({paused:false},()=>enabled);
audio.prehrat();
audio.effect('chyba');audio.effect('chyba');
ctx.document.hidden=true;audio.effect('chyba');
ctx.document.hidden=false;enabled=false;audio.effect('ciastocna');
assert.deepEqual(starts,[0,0]);
results.D4.quickReplay={startTimes:starts,extraHiddenOrMuted:0};
const languages=['sk','en','de','ru','zh-Hans','ja','hi'];
let profiles=0,blocked=0,examples=0;
for(const lang of languages){
  for(let grade=1;grade<=9;grade++){
    const game=profile(lang,grade);
    game.priebeh.spolocnyBonus.due=true;
    const bonus=next(game);
    assert.equal(bonus.a.kind,'bonus');
    assert.ok(mix.four(bonus.q));
    profiles++;
  }
  if(!['sk','en'].includes(lang)){
    const c=profile(lang,1).nastavenia;
    for(let n=1;n<=9;n++){
      for(const row of mix.pool(c,'logika',n,n))assert.doesNotMatch(row.idOtazky,/^logika\/l1\/3[4-9]$/);
      blocked+=6;
    }
  }
  for(const [code,grade] of [['1-doplnenie',1],['3-nasobenie',3],['3-delenie',3],['3-doplnenie',3],['8-odmocnina',9]]){
    const game=profile(lang,grade);
    const task=run('matematickeOtazky')(+code[0]).find(t=>t.idOtazky.startsWith('mat-'+code+'-'));
    const {why}=mix.question(game,{subject:'matematika',zadanie:task,shuffle:0});
    assert.ok(why.includes(' = ')&&!why.includes('?'),why);
    examples++;
  }
}
results.smoke={fourOptionBonuses:profiles,forbiddenLogicOccurrencesChecked:blocked,workedMathExamples:examples};
for(const [lang,grade] of [['de',3],['sk',4]]){
  const firstHome=profile('sk',3,true);
  setCycle(firstHome,['matematika','slovencina','anglictina','logika','prirodoveda']);
  const wrong=solve(firstHome,'domy',0);
  assert.equal(mix.open(firstHome,'domy'),false);
  assert.equal(firstHome.priebeh.mix.feedback.id,wrong.id);
  Object.assign(firstHome.nastavenia,config(lang,grade));
  assert.ok(mix.open(firstHome,'domy'),lang+'/'+grade+' cannot resume');
  assert.equal(mix.active(firstHome).route.jazyk,lang);
  assert.equal(mix.active(firstHome).route.rocnik,grade);
  assert.equal(firstHome.priebeh.mix.repairs.length,1);
  assert.equal(total(firstHome),0);
}
results.D5.introAfterWrong=['language','grade'];
// R2. Translating only the finished sentence would miss the original dictionary key.
const translated=run('MestoPrekladUloh');
results.D4.localized={};
for(const lang of ['de','ru','zh-Hans','ja','hi']){
  const outcomes=[];
  for(const score of [.5,0]){
    const game=profile(lang,5);
    const task=mix.pool(game.nastavenia,'matematika',1,1).find(t=>t.tema==='zaokruhlovanie' && t.spravnaOdpoved==='100');
    const card=game.cakajuce.otazka={id:'rounding',kind:'regular',subject:'matematika',
      route:mix.route(game,'domy'),shuffle:1,zadanie:{...task,dveMoznosti:true}};
    const q=mix.question(game,card);
    const why=translated.display(task.idOtazky,task.vysvetlenie.en,lang,5);
    assert.ok(why && why!==task.vysvetlenie.en);
    const wrong=q.options.filter(t=>!q.answers.includes(t));
    assert.ok(mix.submit(game,'domy',card.id,score?[q.answers[0],wrong[0]]:wrong,day));
    const f=game.priebeh.mix.feedback;
    const rendered=translated.feedback(f,task.idOtazky,lang,5);
    assert.equal(f.lang,lang);
    assert.equal(f.ciastocna,score===.5);
    assert.equal(f.spravna,false);
    assert.equal(rendered.why,why+' '+q.answers.map(term=>term+' = 100').join(', '));
    assert.doesNotMatch(rendered.why,/Round down|ones digit/);
    if(score)assert.equal(f.practice.why,rendered.why);
    else assert.equal(f.practice,undefined);
    assert.equal(total(game),0);
    outcomes.push({score,why:rendered.why,practice:!!f.practice});
  }
  results.D4.localized[lang]=outcomes;
}
// A stale tab can submit before reopening. Check both paths independently.
results.D5.thresholds=[];
for(const [id,key] of [['fyzika','fyzika/g67/2'],['chemia','chemia/u6/2']]){
  const game=profile('sk',6);
  game.priebeh.ucivo={[id]:{uroven:6}};
  const task=mix.pool(game.nastavenia,id,6,6).find(t=>t.idOtazky===key);
  assert.ok(task,key);
  const a=game.cakajuce.otazka={id:'old-'+id,kind:'regular',subject:id,
    route:mix.route(game,'domy'),zadanie:task,shuffle:0};
  const answer=mix.question(game,a).answers[0];
  const openStore=stores(game);
  const first=openStore(),parent=openStore();
  await Promise.all([first.inicializovat(),parent.inicializovat()]);
  const {stav:changed}=await parent.nastavit({[id+'Od']:7});
  assert.equal(changed.nastavenia[id+'Od'],7);
  const allowed=mix.pool(changed.nastavenia,id,6,6);
  assert.ok(allowed.length && !allowed.some(t=>t.idOtazky===key));
  const rejected=await first.upravitOtazky(s=>mix.submit(s,'domy',a.id,answer,day));
  assert.equal(rejected.vysledok,'bezZmeny');
  assert.equal(JSON.stringify(rejected.stav),JSON.stringify(changed));
  setCycle(changed,[id,'matematika']);
  assert.ok(mix.open(changed,'domy'));
  const current=mix.active(changed);
  assert.notEqual(current.id,a.id);
  assert.equal(current.subject,id);
  assert.ok(allowed.some(t=>t.idOtazky===current.zadanie.idOtazky));
  assert.equal(mix.submit(changed,'domy',a.id,answer,day),false);
  assert.equal(mix.open(changed,'domy'),false);
  assert.equal(mix.active(changed).id,current.id);
  solve(changed);
  assert.equal(total(changed),1);
  results.D5.thresholds.push({from:6,to:7,blocked:key,staleWrites:0,replacement:current.zadanie.idOtazky});
}
// BOD 2 R2 (P1-2): translateFeedback must not keep or English-leak cards ineligible in target locale.
let blockedFeedback=0;
for(const src of ['sk','en']){
  for(let n=34;n<=39;n++){
    const key='logika/l1/'+n;
    for(const lang of ['de','ru','zh-Hans','ja','hi']){
      const game=profile(src,1);
      const task=mix.pool(game.nastavenia,'logika',1,1).find(t=>t.idOtazky===key);
      assert.ok(task,key);
      const a=game.cakajuce.otazka={id:'fb-'+src+n,kind:'regular',subject:'logika',route:mix.route(game,'domy'),zadanie:task,shuffle:0};
      const q=mix.question(game,a);
      const wrong=q.options.find(o=>!q.answers.includes(o));
      assert.ok(mix.submit(game,'domy',a.id,wrong,day));
      const store=stores(game)();
      await store.inicializovat();
      const {stav:switched}=await store.nastavit({jazyk:'en',jazykRozhrania:lang});
      assert.equal(switched.priebeh.mix.feedback.route.jazyk,src);
      assert.ok(mix.open(switched,'domy'));
      const active=mix.active(switched);
      assert.ok(active && active.route.jazyk===lang);
      assert.doesNotMatch(active.zadanie.idOtazky,/^logika\/l1\/3[4-9]$/);
      blockedFeedback++;
    }
  }
}
const keepGame=profile('sk',1);
const keepTask=mix.pool(keepGame.nastavenia,'logika',1,1).find(t=>t.idOtazky==='logika/l1/0');
const keepCard=keepGame.cakajuce.otazka={id:'fb-keep',kind:'regular',subject:'logika',route:mix.route(keepGame,'domy'),zadanie:keepTask,shuffle:0};
const keepQ=mix.question(keepGame,keepCard);
assert.ok(mix.submit(keepGame,'domy',keepCard.id,keepQ.options.find(o=>!keepQ.answers.includes(o)),day));
const keepStore=stores(keepGame)();
await keepStore.inicializovat();
const {stav:keepDe}=await keepStore.nastavit({jazyk:'en',jazykRozhrania:'de'});
assert.equal(keepDe.priebeh.mix.feedback.route.jazyk,'de');
const keepRendered=translated.feedback(keepDe.priebeh.mix.feedback,'logika/l1/0','de',1);
assert.doesNotMatch(keepRendered.why,/Add 1 each time/);
results.D5.feedbackEligibility={blocked:blockedFeedback,eligibleTranslated:keepRendered.why};
// BOD 2 R2 (P1-1): transient history writes succeed in odmietnute/bezZamku, but fail-closed when durable storage errors.
const qHist={idOtazky:'mat-1-plus',subject:'matematika',prompt:'1 + 1 = ?'};
const deniedDemo=makeStore({docasnaUkazka:true,ziskatUlozisko:()=>{throw new Error('denied');},ziskatZamky:()=>null});
assert.equal((await deniedDemo.inicializovat()).stavUlozenia,'odmietnute');
const dSnap=await deniedDemo.upravitPriebeh(st=>{const p=st.priebeh;return history.record(p,qHist,'tok-demo','trening')?p:null;});
assert.equal(dSnap.vysledok,'docasne');
assert.ok(history.recorded(dSnap.stav.priebeh.historiaOtazok,qHist.idOtazky,'tok-demo'));
const noLockDb=storage();noLockDb.setItem(key,JSON.stringify(profile('sk',3)));
const noLockDemo=makeStore({docasnaUkazka:true,ziskatUlozisko:()=>noLockDb,ziskatZamky:()=>null});
assert.equal((await noLockDemo.inicializovat()).stavUlozenia,'bezZamku');
const nlSnap=await noLockDemo.upravitPriebeh(st=>{const p=st.priebeh;if(!history.record(p,qHist,'tok-nl','tovaren/F1'))return null;p.otvoreneMini={...p.otvoreneMini,'tovaren/F1':{token:'tok-nl'}};return p;});
assert.equal(nlSnap.vysledok,'docasne');
assert.ok(history.recorded(nlSnap.stav.priebeh.historiaOtazok,qHist.idOtazky,'tok-nl'));
assert.equal(nlSnap.stav.priebeh.otvoreneMini['tovaren/F1'].token,'tok-nl');
const quotaDb=storage();quotaDb.setItem(key,JSON.stringify(profile('sk',3)));
let failWrite=false;
const quotaStore=makeStore({docasnaUkazka:true,
  ziskatUlozisko:()=>({getItem:k=>quotaDb.getItem(k),removeItem:k=>quotaDb.removeItem(k),setItem:(k,v)=>{if(failWrite)throw new Error('QuotaExceededError');quotaDb.setItem(k,v);}}),
  ziskatZamky:()=>({request:(k,o,fn)=>fn()})});
assert.equal((await quotaStore.inicializovat()).stavUlozenia,'dostupne');
failWrite=true;
const qFail=await quotaStore.upravitPriebeh(st=>{const p=st.priebeh;return history.record(p,qHist,'tok-q','trening')?p:null;});
assert.equal(qFail.vysledok,'neulozene');
assert.ok(!history.recorded(qFail.stav.priebeh.historiaOtazok,qHist.idOtazky,'tok-q'));
results.D3.transientHistory={odmietnute:true,bezZamku:true,durableQuotaFailClosed:true};
evidence("vlna4-pilot",results);
console.log(JSON.stringify(results));
