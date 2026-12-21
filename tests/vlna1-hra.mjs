import assert from 'node:assert/strict';
import {runtime,config,storage,read,evidence} from './vlna1-runtime.mjs';
import {fresh,start,play,finish} from '../hra/pristav/pravidla.mjs';
import {solve} from '../hra/pristav/pohyb.mjs';
const seed=3247,day='2026-12-21',next='2026-12-22',out={seed};
const {run,ctx}=runtime(seed);ctx.localStorage=storage();
for(const f of ['lang/rozhranie.js','tovarne/pravidla.js','tovarne/dielna.js'])run(read('hra/'+f),f);
const {A,H,P,U,V,G,F,create,active,open,answer,resume,reset,base,bank,award,bonus,rules,valid,copy,money}=run(`({
 A:MestoOdpovede,H:MestoHistoria,P:MestoPredmety,U:MestoUcivo,V:MestoStavba,G:MestoGarazUpravy,F:FactoryWorkshop,
 create:vytvoritUlozenieHry,active:aktivnaMatematika,open:vytvoritBezneZadanie,answer:vyhodnotitMatematickuOdpoved,
 resume:pokracovatVMatematike,reset:obnovitPocitadlaUrovne,base:stavMatematiky,bank:matematikaPreRocnik,
 award:vyhodnotitBezneZadanie,bonus:vytvoritBonusoveZadanie,rules:pravidlaOdmenMatematiky,valid:platnyHernyStav,copy:skopirovatJson,money:pocetMinci})`);
const plain=v=>JSON.parse(JSON.stringify(v));
const ages=[6,7,13,14,44].map(age=>U.grade(age));assert.deepEqual(ages,[1,2,8,9,9]);
assert.equal(P.settings({nastavenia:{vek:44,rocnik:3,vlastnyRocnik:true}}).rocnik,3);out.ages=ages;
const first=create(),second=create();
assert.equal((await first.inicializovat()).stavUlozenia,'dostupne');
const {subjectPractice,...settings}=config('sk',1);
let snap=await first.nastavit(settings);
assert.equal(snap.stav.verzia,7);assert.equal(snap.stav.priebeh.historiaOtazok,undefined);
assert.equal((await second.inicializovat()).stavUlozenia,'dostupne');
const log=[];
for(let n=0;n<22;n++){
 if(!active(snap.stav))snap=await first.otvoritPokus('otazka',s=>open(s,day));
 const card=active(snap.stav),{id,druh,zadanie:q}=card;
 const rev=snap.stav.revizia;
 assert.equal(snap.stav.priebeh.historiaOtazok?.n??0,n);
 snap=await first.upravitPriebeh(s=>s.revizia===rev&&H.record(s.priebeh,q,id,druh)?s.priebeh:null,{lenTrvalo:true});
 assert.equal(snap.stav.priebeh.historiaOtazok.n,n+1);
 const resumed=active((await second.nacitat()).stav);
 assert.equal(resumed.id,id);assert.equal(resumed.zadanie.idOtazky,q.idOtazky);
 const send=client=>client.potvrditPokus(id,p=>answer(p,A.math(q,'sk',id,1).answers,day));
 const replies=await Promise.all([send(first),send(second)]);
 assert.deepEqual(replies.map(r=>r.vysledok).sort(),['opakovane','potvrdene']);
 snap=replies.find(r=>r.vysledok==='potvrdene');
 assert.ok(valid(snap.stav));assert.ok(snap.stav.posledne[druh].vysledok.spravna);
 assert.equal(snap.stav.priebeh.historiaOtazok.n,n+1);
 log.push({turn:n+1,kind:druh,id:q.idOtazky,word:H.wording(q),topic:q.tema,houses:snap.stav.priebeh.postaveneDomy,awards:1});
 if(druh==='bonus')snap=await first.upravitPriebeh(st=>resume(st,id));
}
assert.deepEqual(plain(log[9].houses),['06']);assert.deepEqual(plain(log[20].houses),['06','01']);
assert.equal(new Set(log.map(x=>x.word)).size,22);assert.ok(new Set(log.slice(0,10).map(x=>x.topic)).size>=3);
out.houses=log;
snap=await first.upravitPriebeh(s=>{reset(s.priebeh.matematika,2);return s.priebeh;});
const progress=snap.stav.priebeh,extra=[];
for(let i=0;i<20;i++){
 const t=open(snap.stav,day);assert.equal(H.usage(t,snap.stav.priebeh.historiaOtazok).count,0);
 H.record(snap.stav.priebeh,t,'up'+i,'otazka');extra.push(t.idOtazky);
}
out.L2=extra;
for(const grade of [1,2]){
 const s={nastavenia:config('sk',grade),priebeh:{ucivo:{anglictina:{poradie:23}}}};
 assert.ok(!P.offered('sk',grade).includes('anglictina'));assert.equal(P.open(s,'anglictina','tovarne',null,day),null);
 for(const branch of ['tovarne','stadion']){
  const p=P.open(s,'logika',branch,null,day);assert.ok(p);s.priebeh=p;
  const rec=p.ucivo.logika,pend=rec.pending,q=P.shown(pend,'logika',rec,s.nastavenia);
  assert.ok(q);assert.ok(!P.submit(s,'logika',pend.token,q.answers,day,q.task.idOtazky,branch==='stadion'?'tovarne':'stadion'));
  s.priebeh=P.submit(s,'logika',pend.token,q.answers,day,q.task.idOtazky,branch);
  assert.ok(s.priebeh.ucivo.logika.feedback.spravna);copy(s.priebeh);
  assert.equal(s.priebeh.vystavba.partial[branch],1);assert.equal(s.priebeh.vystavba.partial.stadion??0,+(branch==='stadion'));
 }
 assert.equal(s.priebeh.ucivo.anglictina.poradie,23);
 assert.equal(s.priebeh.vystavba.partial.tovarne,1);out['D2g'+grade]=s.priebeh.vystavba.partial;
}
assert.equal(V.subjectFor('tovarne',config('sk',3)),'anglictina');
// A real two-answer maths card is reused as an exact saved snapshot for mini-game grading.
const q={...bank(1,5).find(t=>/^\d+$/.test(t.spravnaOdpoved)&&+t.spravnaOdpoved>=6),dveMoznosti:true};
const card=A.math(q,'sk','half',5);assert.equal(card.required,2);
assert.equal(A.grade(card,card.answers),1);assert.equal(A.grade(card,[card.answers[0]]),.5);
const state={nastavenia:config('sk',5),priebeh:{mince:0,matematika:{seriePodlaPasma:{1:3},blok20:[true],blok30:[true],poslednych40:[true],odpovedeUrovne:1}},cakajuce:{otazka:{id:'half',zadanie:q}},posledne:{}};
const p=state.priebeh;p.vystavba=V.city(p);p.vystavba.steps.auto=10;p.vystavba.tasks.streak=6;
const before=base(p);
const half=answer({druh:'otazka',id:'half',stav:state},[card.answers[0]],day);
assert.ok(half.vysledok.ciastocna);assert.equal(half.priebeh.mince,2.5);
for(const k of ['seriePodlaPasma','blok20','blok30','poslednych40','odpovedeUrovne','chybyOtazok','skoro','dalsiDen','spravneDoBonusu','spravneDoKroku'])assert.deepEqual(plain(half.priebeh.matematika[k]),plain(before[k]));
assert.equal(half.priebeh.vystavba.tasks.streak,6);
assert.match(money(2.5,'sk'),/2,5/);
out.partial={main:half.priebeh.dniUcenia,coins:half.priebeh.mince,sk:money(2.5,'sk')};
const item={token:'mini',cfg:'sk/sk/5',id:q.idOtazky,subject:'matematika',q:{...card,catalogueExact:true},lang:'sk'};
p.garazUpravyL1={stupen:0,seria:2,pending:item};
const gar=G.submit(state,'mini',[card.answers[0]],'roadster',0);assert.ok(gar);
assert.equal(gar.garazUpravyL1.seria,2);assert.ok(gar.garazUpravyL1.feedback.practice);
const stats=x=>plain(Object.values(x.dniUcenia)[0].matematika);
for(const x of [gar,half.priebeh])assert.deepEqual(stats(x),{answered:1,correct:0,partial:1});
out.partial.garage=stats(gar);
for(const mode of ['factory','port']){
 const h=copy(p);F.recordAnswer(h,item,A.grade(item.q,[card.answers[0]]),mode);
 assert.equal(h.vystavba.tasks.streak,6);assert.equal(h.mince,0);assert.deepEqual(stats(h),stats(gar));
 assert.equal(h.matematika.seriePodlaPasma[1],3);out.partial[mode]=stats(h);
}
const harbor={mince:half.priebeh.mince,vystavba:{land:[{id:'pristav',progress:12}]},tovarne3d:{}},dock=fresh();
assert.ok(start(dock,0,'D',45));for(const move of solve(dock.round.board).path)assert.ok(play(dock.round,move));
assert.ok(finish(harbor,dock,'D',day));assert.equal(harbor.mince,2.5+dock.receipt.award);assert.ok(!finish(harbor,dock,'D',day));
out.port={after:harbor.mince,award:dock.receipt.award,second:false};
console.log('PASS houses, L2, lock replay, D2, partial and harbor',out.port);
assert.deepEqual(plain(rules({odmietnutePostupy:9})),{odmena:5,prahKroku:10,stropMinci:800,stropKrokov:12});
const tx=await first.upravitPriebeh(s=>{
 const prog=s.priebeh,m=base(prog);m.odmietnutePostupy=4;m.spravneDoBonusu=0;
 prog.denneOdmeny={datum:day,mince:800,kroky:12};prog.mince=800;
 const coins=[];
 for(let i=0;i<10;i++){
  const result={spravna:true,id:'A'+i};
  award(prog,m,bank(2,1)[i],result,day,()=>.5,{pool:l=>bank(l,1)});
  coins.push(prog.mince);assert.equal(result.motivacia??0,i===9?10:0);
 }
 assert.equal(coins[8],800);assert.equal(coins[9],810);assert.equal(prog.denneOdmeny.mince,800);assert.equal(prog.denneOdmeny.kroky,12);
 reset(m,1);reset(m,2);prog.matematika=m;out.H05={coins,cap:prog.denneOdmeny};return prog;
});
assert.equal(tx.vysledok,'ulozene');
await second.nastavit({jazyk:'en',jazykRozhrania:'en',rocnik:2,vlastnyRocnik:true});
const swapped=(await first.nacitat()).stav;
assert.equal(swapped.priebeh.odmenyStupnov['matematika/2'],10);
const repeated=base(swapped.priebeh);reset(repeated,2);
for(let i=0;i<10;i++){
 const result={spravna:true,id:'B'+i};award(swapped.priebeh,repeated,bank(2,2)[i],result,day,()=>.5,{pool:l=>bank(l,2)});
 assert.equal(result.motivacia,undefined);
}
assert.equal(swapped.priebeh.mince,810);out.H05.after=swapped.priebeh.mince;
const subj=base({});reset(subj,2);
for(let i=0;i<10;i++)award(swapped.priebeh,subj,{idOtazky:'L'+i},{spravna:true,id:'L'+i},day,()=>.5,{subject:'logika',vetva:'stadion',pool:()=>[]});
assert.equal(swapped.priebeh.mince,820);out.H05.otherSubject=swapped.priebeh.mince;
const correction={nastavenia:settings,priebeh:{},cakajuce:{},posledne:{}},returns=[];
for(let i=0;i<6;i++){
 const date=i===5?next:day,t=open(correction,date);
 const m=base(correction.priebeh);
 H.record(correction.priebeh,t,'mistake'+i,'otazka');
 assert.ok(t.vysvetlenie.sk&&t.spravnaOdpoved);
 returns.push([i,t.idOtazky,t.navrat||'',date]);
 award(correction.priebeh,m,t,{spravna:i>0,id:'mistake'+i},date,()=>.7,{pool:l=>bank(l,1)});
 if(i===2)reset(m,2);
 correction.priebeh.matematika=m;
 if(i===3){
  const foreign=copy(correction);foreign.nastavenia.rocnik=8;
  const safe=open(foreign,next);assert.notEqual(safe.idOtazky,returns[0][1]);assert.ok(bank(2,8).some(t=>t.idOtazky===safe.idOtazky));
 }
}
assert.deepEqual(returns.map(a=>a[2]),['','','','','skoro','dalsiDen']);
for(const i of [4,5])assert.equal(returns[i][1],returns[0][1]);out.K11=returns;
const b=bank(1,1).slice(0,3),record=base({});
record.chybyOtazok={[b[0].idOtazky]:9,[b[1].idOtazky]:1};
assert.equal(bonus(record,()=>.2,l=>l===1?b:[],{}),b[2]);record.chybyOtazok[b[2].idOtazky]=4;
assert.equal(bonus(record,()=>.2,l=>l===1?b:[],{}),b[1]);assert.equal(bonus(record,()=>.2,()=>[],{}),null);
const stale={nastavenia:settings,priebeh:{ucivo:{prirodoveda:{pending:{kind:'bonus',token:'old',task:{idOtazky:'prirodoveda/obsolete',uroven:2},shuffle:.4}}}}};
const refreshed=P.open(stale,'prirodoveda','draha',null,day);assert.ok(refreshed);stale.priebeh=refreshed;
const sci=refreshed.ucivo.prirodoveda,shown=P.shown(sci.pending,'prirodoveda',sci,settings);
assert.equal(sci.pending.token,'old');assert.equal(shown.required,1);
const result=P.submit(stale,'prirodoveda','old',shown.answers,day,shown.task.idOtazky,'draha');
assert.ok(result);stale.priebeh=result;
assert.equal(P.submit(stale,'prirodoveda','old',shown.answers,day,shown.task.idOtazky,'draha'),null);
out.staleBonus={token:sci.pending.token,replacement:shown.task.idOtazky,second:false};
evidence('hra',out);console.log('PASS H05, K11, bonus fallback and single claim');
const prior={nastavenia:config('sk',2),priebeh:{},cakajuce:{otazka:{id:'remap',zadanie:bank(1,1)[0]}},posledne:{}};
const replacement=active(prior).zadanie;
assert.notEqual(replacement.idOtazky,prior.cakajuce.otazka.zadanie.idOtazky);
H.record(prior.priebeh,replacement,'remap','otazka');
for(let i=0;i<45;i++)H.record(prior.priebeh,bank(1,2)[i],'mini'+i,'garaz');
assert.equal(active(copy(prior)).zadanie.idOtazky,replacement.idOtazky);
out.remap={token:'remap',interposed:45,before:replacement.idOtazky,after:active(prior).zadanie.idOtazky};
evidence('hra',out);console.log('PASS replacement after 45 intervening cards');
