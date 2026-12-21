import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runtime,config,evidence} from './vlna1-runtime.mjs';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import '../preteky/stav-otazok-kos.js';
import {freezeQuestions} from '../preteky/kos-preteky.mjs';
import {chooseQuestionPack} from '../futbal/otazky/kos-vyber.mjs';
const loader=createGarageLoader(p=>readFile(new URL('../hra/garaz-kos/'+p,import.meta.url)));
const report=[];
for(const grade of [1,2,3,4,6,7,8])for(const seed of [173,947]){
 const {run}=runtime(seed),{H,G,math,open}=run('({H:MestoHistoria,G:MestoGarazUpravy,math:matematikaPreRocnik,open:vytvoritBezneZadanie})');
 const cfg=config('sk',grade),bank=await loader.prepare(cfg);
 const s={nastavenia:cfg,priebeh:{},cakajuce:{},posledne:{}},steps=[],last=new Map();
 let min=Infinity,mathCount=0;
 const source=math(1,grade),normalized=new Set(source.map(H.wording)).size;
 function show(mode,q){
  const id=q.idOtazky||q.id,k=H.wording(q),i=steps.length;
  const distance=i-Math.max(last.get(id)??-Infinity,last.get(k)??-Infinity);
  assert.ok(distance>2,JSON.stringify({seed,grade,mode,id,distance,previous:steps.slice(-2)}));
  min=Math.min(min,distance);last.set(id,i);last.set(k,i);
  steps.push([mode,id,k,Number.isFinite(distance)?distance:null]);
  assert.ok(H.record(s.priebeh,q,mode+'/'+i,mode));assert.equal(s.priebeh.historiaOtazok.n,i+1);
  if(id.startsWith('mat-'))mathCount++;
 }
 // The selector stress test controls the subject to deliberately force
 // overlap. Separate native v7 and settlement tests cover actual transactions.
 const exhausted=()=>source.every(q=>H.usage(q,H.history(s.priebeh)).count>=2);
 let tick=0;
 while(!exhausted()||mathCount<2*normalized+3){
  assert.ok(tick<normalized*2);
  show('hra',open(s,'2026-12-21'));
  for(const mode of ['garaz','tovaren/F1','pristav'])show(mode,G.pickQuestion(s,bank,null,{},['matematika']));
  if(tick%4===0){
   const race=freezeQuestions(bank,String(seed+tick),{...cfg,history:H.history(s.priebeh)});
   assert.ok(race);for(const q of race.questionSnapshot.items)show('preteky',q);
   const match=chooseQuestionPack(bank,seed+tick,{...cfg,history:H.history(s.priebeh)});
   assert.ok(match);for(const q of match.questions.slice(0,5))show('futbal',q);
  }
  tick++;
 }
 report.push({version:'vlna1',locale:'sk',grade,seed,level:1,subject:'matematika + sport',filters:grade<=2?'L1 6/6 D2':'L1 6/6',normalized,mathCount,min,immediate:0,afterTwo:0,seenTwice:exhausted(),steps});
 console.log('PASS',grade,seed,steps.length,mathCount,min);
}
evidence('prechody',report);
