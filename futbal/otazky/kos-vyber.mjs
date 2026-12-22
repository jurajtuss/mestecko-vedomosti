import {prepareUpgradeCatalogue,revision} from '../../hra/js/garaz-kos.mjs?v=vlna1-go-20261221';
import {MATH} from '../../preteky/matematika-kos.mjs?v=vlna4-b2';
import '../../hra/js/pravidla/prah-predmetov.js?v=vlna4-b2';
import '../../hra/js/pravidla/historia.js?v=vlna4-b2';
import {scope,quota,norm,portable,idFor,sharedReserveId,reserveSize,validQuestion,validPack,stamp} from './kos-format.mjs?v=vlna4-b2';
const stem=q=>q.subject==='matematika'?norm(q.prompt).replace(/[−–]/gu,'-').replace(/[·⋅]/gu,'×').replace(/:/gu,'÷'):norm(q.prompt);
function shuffled(rows,rng){
 const a=[...rows];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
export function chooseQuestionPack(bank,seed,practice){
 const {locale,grade}=bank??{};
 const limits=quota(locale,grade);
 if(!limits||bank.revision!==revision||!Array.isArray(bank.items)||!Number.isSafeInteger(seed)||seed<1||seed>0xffffffff)return null;
 let v=seed;const rng=()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return(v>>>0)/4294967296;};
 const rows=[],why=new Map();
 for(const q of bank.items){
  if(q?.locale!==locale||q.grade!==grade||q.format!=='choice-one'||q.subject==='matematika'||
     !Array.isArray(q.options)||!Array.isArray(q.answers)||q.answers.length!==1)continue;
  if(!globalThis.MestoPrahPredmetov.allowed(q,practice?.subjectPractice?.[q.subject],practice))continue;
  if(!q.why?.trim())continue;
  why.set(q.id,q.why);
  rows.push(portable({...q,prompt:q.sportPrompt??q.prompt,correctIndex:q.options.indexOf(q.answers[0])}));
 }
 for(const [id,prompt,options,correctIndex,reason] of MATH[locale+'/'+grade]??[]){
  if(!reason?.trim())continue;
  why.set(id,reason);
  rows.push(portable({id,grade,locale,subject:'matematika',prompt,options,correctIndex}));
 }
 const primaryCount=Object.values(limits).reduce((a,b)=>a+b,0);
 const groups=new Map(),ids=new Set(),stems=new Set();
 const history=practice?.history;
 const distinct=[];
 for(const q of shuffled(rows,rng)){
  if(!validQuestion(q,locale,grade)||ids.has(q.id)||stems.has(stem(q)))continue;
  ids.add(q.id);stems.add(stem(q));
  distinct.push(q);
 }
 for(const q of MestoHistoria.sportPool(distinct,history,primaryCount+reserveSize,2)){
  if(!groups.has(q.subject))groups.set(q.subject,[]);
  groups.get(q.subject).push(q);
 }
 for(const [key,items] of groups)groups.set(key,MestoHistoria.order(items,history,rng).reverse());
 // Deal questions across subjects so a large subject bank cannot crowd out smaller ones.
 const pool=[...groups.values()],mix=list=>shuffled(list,rng);
 const main=MestoHistoria.deal(pool,history,primaryCount,2,mix);
 if(!main)return null;
 const spare=MestoHistoria.deal(pool,history,reserveSize,2,mix,main.at(-1).subject);
 if(!spare)return null;
 const selected=[...main,...spare];
 for(const question of selected){
  const answer=question.options[question.correctIndex];
  question.options=shuffled(question.options,rng);
  question.correctIndex=question.options.indexOf(answer);
 }
 const questions=selected.slice(0,primaryCount),reserveQuestions=selected.slice(primaryCount);
 const explanations=Object.fromEntries(selected.map(q=>[q.id,why.get(q.id)]));
 const pack={version:2,explanations,catalogue:revision,locale,grade,id:idFor(revision,locale,grade),stamp:stamp(questions),
  reserveId:sharedReserveId(revision,locale,grade),reserveStamp:stamp(reserveQuestions),questions,reserveQuestions};
 return validPack(pack)?pack:null;
}
export async function loadQuestionPack({locale,grade},seed,practice){
 if(!scope(locale,grade)||!Number.isSafeInteger(seed)||seed<1||seed>0xffffffff)throw new RangeError('Invalid exact football scope');
 const bank=await prepareUpgradeCatalogue({jazyk:locale==='sk'?'sk':'en',jazykRozhrania:locale,rocnik:grade,zvolenyJazyk:true});
 const pack=chooseQuestionPack(bank,seed,practice);if(!pack)throw new RangeError('Incomplete exact football primary feed');return pack;
}
