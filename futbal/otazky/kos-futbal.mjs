import {prepareUpgradeCatalogue,revision} from '../../hra/js/garaz-kos.mjs?v=mesto-a72b043ad638';
import {MATH} from '../../preteky/matematika-kos.mjs?v=race-kos-1';
import {scope,quota,norm,portable,idFor,exactReserveId,validQuestion,validPack,stamp} from './kos-format.mjs?v=futbal-kos-1';
import {reserve} from './kos-obnova.mjs?v=futbal-kos-1';
export {makeFeed} from './kos-obnova.mjs?v=futbal-kos-1';
const stem=q=>q.subject==='matematika'?norm(q.prompt).replace(/[−–]/gu,'-').replace(/[·⋅]/gu,'×').replace(/:/gu,'÷'):norm(q.prompt);
function shuffled(rows,rng){
 const a=[...rows];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
export function chooseQuestionPack(bank,seed){
 const {locale,grade}=bank??{};
 const limits=quota(locale,grade);
 if(!limits||bank.revision!==revision||!Array.isArray(bank.items)||!Number.isSafeInteger(seed)||seed<1||seed>0xffffffff)return null;
 const reserveQuestions=reserve(locale,grade), ids=new Set(reserveQuestions.map(q=>q.id)), prompts=new Set(reserveQuestions.map(q=>norm(q.prompt))), stems=new Set(reserveQuestions.map(stem));
 let v=seed;const rng=()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return(v>>>0)/4294967296;};
 const rows=[];
 for(const q of bank.items){
  if(q?.locale!==locale||q.grade!==grade||q.format!=='choice-one'||q.subject==='matematika'||!Object.hasOwn(limits,q.subject)||!Array.isArray(q.options)||!Array.isArray(q.answers)||q.answers.length!==1)continue;
  rows.push(portable({...q,correctIndex:q.options.indexOf(q.answers[0])}));
 }
 for(const [id,prompt,options,correctIndex] of MATH[locale+'/'+grade]??[]){
  rows.push(portable({id,grade,locale,subject:'matematika',prompt,options,correctIndex}));
 }
 const candidates=shuffled(rows.filter(q=>validQuestion(q,locale,grade)),rng), selected=[];
 for(const [subject,need] of Object.entries(limits)){
  let n=0;
  for(const q of candidates){
   if(q.subject!==subject||ids.has(q.id)||prompts.has(norm(q.prompt))||stems.has(stem(q)))continue;
   selected.push(q);ids.add(q.id);prompts.add(norm(q.prompt));stems.add(stem(q));
   if(++n===need)break;
  }
  if(n!==need)return null;
 }
 const questions=shuffled(selected,rng);
 const pack={version:1,catalogue:revision,locale,grade,id:idFor(revision,locale,grade),stamp:stamp(questions),
  reserveId:exactReserveId(locale,grade),reserveStamp:stamp(reserveQuestions),questions};
 return validPack(pack)?pack:null;
}
export async function loadQuestionPack({locale,grade},seed){
 if(!scope(locale,grade)||!Number.isSafeInteger(seed)||seed<1||seed>0xffffffff)throw new RangeError('Invalid exact football scope');
 const bank=await prepareUpgradeCatalogue({jazyk:locale==='sk'?'sk':'en',jazykRozhrania:locale,rocnik:grade,zvolenyJazyk:true});
 const pack=chooseQuestionPack(bank,seed);if(!pack)throw new RangeError('Incomplete exact football primary feed');return pack;
}
