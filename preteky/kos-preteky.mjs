import {prepareUpgradeCatalogue,revision} from '../hra/js/garaz-kos.mjs?v=vlna1-go-20261221';
import '../hra/js/pravidla/historia.js?v=vlna1-m4-20261221';
import '../hra/js/pravidla/prah-predmetov.js?v=vlna1-m4-20261221';
import {MATH} from './matematika-kos.mjs?v=vlna1-a1-20261221';
const P=globalThis.K5QuestionSnapshot;
export const snapshotRevision=P.revision;
export const validateQuestions=P.good;
const SUBJECTS=['matematika','slovencina','anglictina','logika','prirodoveda','fyzika','chemia'];
const labels={
 sk:['Matematika','Slovenčina','Angličtina','Logika','Prírodoveda','Fyzika','Chémia'],
 en:['Mathematics','English',null,'Logic','Science','Physics','Chemistry'],
 de:['Mathematik','Deutsch',null,'Logik','Sachkunde','Physik','Chemie'],
 ru:['Математика','Русский язык',null,'Логика','Естествознание','Физика','Химия'],
 'zh-Hans':['数学','语文',null,'逻辑','科学','物理','化学'],
 ja:['算数・数学','国語',null,'論理','理科','物理','化学'],
 hi:['गणित','हिन्दी',null,'तर्क','विज्ञान','भौतिकी','रसायन विज्ञान']
};
// A supplied scope filters a real start; bare projection remains available for catalogue audits.
export function project(bank,scope){
  const {locale,grade}=bank??{};
  if(bank?.revision!==revision||!P.scoped(locale,grade)||!Array.isArray(bank.items))return [];
  const make=(id,subject,prompt,options,correctIndex,why)=>({why,id,subject,subjectLabel:labels[locale][SUBJECTS.indexOf(subject)],locale,grade,prompt,options,correctIndex});
  const rows=[];
  for(const z of bank.items){
    if(z?.locale!==locale||z.grade!==grade||z.format!=='choice-one'||z.subject==='matematika'||
       !Array.isArray(z.answers)||z.answers.length!==1||!Array.isArray(z.options)||z.options.length!==4)continue;
    if(scope!==undefined&&!globalThis.MestoPrahPredmetov.allowed(z,scope?.subjectPractice?.[z.subject],scope))continue;
    rows.push(make(z.id,z.subject,z.sportPrompt??z.prompt,[...z.options],z.options.indexOf(z.answers[0]),z.why));
  }
  for(const [id,prompt,options,key,why] of MATH[locale+'/'+grade]??[])rows.push(make(id,'matematika',prompt,[...options],key,why));
  return rows.filter(q=>P.row(q,locale,grade));
}
function random(seed){
  let v=2166136261;
  for(const c of seed)v=Math.imul(v^c.codePointAt(0),16777619)>>>0;
  if(!v)v=1;
  return ()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return(v>>>0)/4294967296;};
}
function shuffle(items,rand){
  const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
export function freezeQuestions(bank,seed,scope){
  if(!P.seedOK(seed))return null;
  const history=scope?.history;
  const rows=MestoHistoria.sportPool(project(bank,scope),history,10,3);if(!rows.length)return null;
  const buckets=new Map(),rand=random(bank.locale+'/'+bank.grade+'/'+seed);
  const stems=new Set(),ids=new Set();
  for(const q of MestoHistoria.order(rows,history,rand)){
    const stem=P.norm(q.prompt);
    if(ids.has(q.id)||stems.has(stem))continue;
    ids.add(q.id);stems.add(stem);
    if(!buckets.has(q.subject))buckets.set(q.subject,[]);
    buckets.get(q.subject).push(q);
  }
  const groups=[...buckets.values()].map(group=>group.reverse());
  const dealt=MestoHistoria.deal(groups,history,10,3,list=>shuffle(list,rand));
  if(!dealt)return null;
  const items=dealt.map(q=>{
    const answer=q.options[q.correctIndex],options=shuffle(q.options,rand);
    return {...q,options,correctIndex:options.indexOf(answer)};
  });
  const questionSnapshot={catalogue:bank.revision,items,seal:P.seal(seed,bank.revision,items)};
  const pack={qrev:snapshotRevision,questionIds:items.map(x=>x.id),questionSnapshot};
  return P.good({...pack,seed,lang:bank.locale,grade:bank.grade})?pack:null;
}
export async function prepareRaceQuestions({lang,grade,fyzikaOd,chemiaOd,subjectPractice,history},seed){
  if(!P.scoped(lang,grade)||!P.seedOK(seed))return null;
  const bank=await prepareUpgradeCatalogue({jazyk:lang==='sk'?'sk':'en',jazykRozhrania:lang,rocnik:grade,zvolenyJazyk:true});
  return freezeQuestions(bank,seed,{fyzikaOd,chemiaOd,subjectPractice,history});
}
export async function explanationFor({lang,grade},id){
  const bank=await prepareUpgradeCatalogue({jazyk:lang==='sk'?'sk':'en',jazykRozhrania:lang,rocnik:grade,zvolenyJazyk:true});
  return project(bank).find(q=>q.id===id)?.why;
}
