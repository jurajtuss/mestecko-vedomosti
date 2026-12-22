export const LEGACY_VERSION='FUTBAL-Q1-436dc81973f55140aa25c3d95e38503d957d7a820d6c2f957e51d1c06b7bf5f0';
export const RESERVE_VERSION='FUTBAL-Q2-2228ca009f443e02e9680a794fb4af7eef585767afdbde8d4d8805df7d6a8161';
const locales=['sk','en','de','ru','zh-Hans','ja','hi'];
const allowed=['matematika','slovencina','anglictina','logika','prirodoveda','fyzika','chemia'];
const questionKeys=['id','grade','locale','subject','prompt','options','correctIndex'];
export const reserveSize=120;
const packKeys=['version','catalogue','locale','grade','id','stamp','reserveId','reserveStamp','questions'];
export const scope=(l,g)=>locales.includes(l)&&Number.isInteger(g)&&g>=1&&g<=9;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const clean=(s,max)=>typeof s==='string'&&s.length>0&&s.length<=max&&s.trim()===s;
const stampOK=n=>Number.isSafeInteger(n)&&n>=0&&n<=0xffffffff;
const revisionOK=s=>typeof s==='string'&&/^KOS-V1-[0-9a-f]{64}$/.test(s);
export const norm=s=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ');
export const exactReserveId=(l,g)=>RESERVE_VERSION+'/'+l+'/'+g;
export const idFor=(r,l,g)=>'FOOTBALL-KOS-V1:'+r+'/'+l+'/'+g;
// Exact quotas of the last accepted 1,165-card football primary corpus, never new availability policy.
export function quota(l,g){
 if(!scope(l,g))return null;
 if(l==='sk'){
  if(g<=2)return {matematika:5,slovencina:5,anglictina:5,logika:5,prirodoveda:5};
  if(g<=4)return {matematika:5,logika:5,prirodoveda:5};
  const n=g===5?6:g===6?5:4;return {matematika:n,logika:n};
 }
 if(l==='en'&&(g===3||g===4))return {matematika:6,logika:6,prirodoveda:6};
 if(g<=4)return {matematika:6,slovencina:6,logika:6,prirodoveda:l==='ru'&&g===4?5:6};
 const n=g===5?7:g===6?6:5;
 return l==='en'?{matematika:n,logika:n}:{matematika:n,slovencina:n,logika:n};
}
export function portable({id,grade,locale,subject,prompt,options,correctIndex}){
 return {id,grade,locale,subject,prompt,options:[...options],correctIndex};
}
export function validQuestion(q,l,g){
 return obj(q)&&Object.keys(q).length===questionKeys.length&&questionKeys.every(k=>Object.hasOwn(q,k))&&q.locale===l&&q.grade===g&&
  allowed.includes(q.subject)&&clean(q.id,120)&&clean(q.prompt,170)&&Array.isArray(q.options)&&q.options.length===4&&
  q.options.every(o=>clean(o,85))&&new Set(q.options.map(norm)).size===4&&Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<4;
}
// Byte-order-compatible with the unchanged core. Detects accidental inconsistency, not a save signature.
export function stamp(questions){
 const text=JSON.stringify(questions.map(portable));let v=2166136261;
 for(let i=0;i<text.length;i++)v=Math.imul(v^text.charCodeAt(i),16777619)>>>0;
 return v;
}
export const pin=p=>({id:p.id,stamp:p.stamp,reserveId:p.reserveId,reserveStamp:p.reserveStamp});
export const sharedReserveId=(catalogue,locale,grade)=>'FOOTBALL-KOS-R2:'+catalogue+'/'+locale+'/'+grade;
export function validPack(p){
 if(!obj(p)||!scope(p.locale,p.grade)||!revisionOK(p.catalogue)||p.id!==idFor(p.catalogue,p.locale,p.grade)||
    !stampOK(p.stamp)||!stampOK(p.reserveStamp)||!Array.isArray(p.questions))return false;
 const shared=p.version===2;
 if(!shared&&p.version!==1)return false;
 const keys=shared?[...packKeys,'reserveQuestions']:packKeys;
 if(shared&&Object.hasOwn(p,'explanations')){
  keys.push('explanations');
  if(!obj(p.explanations)||!Array.isArray(p.reserveQuestions)||
     Object.keys(p.explanations).length!==p.questions.length+p.reserveQuestions.length||
     ![...p.questions,...p.reserveQuestions].every(q=>typeof p.explanations[q?.id]==='string'&&p.explanations[q.id].trim()))return false;
 }
 if(Object.keys(p).length!==keys.length||!keys.every(k=>Object.hasOwn(p,k)))return false;
 const limits=quota(p.locale,p.grade);
 if(p.questions.length!==Object.values(limits).reduce((a,b)=>a+b,0))return false;
 if(shared){
  if(p.reserveId!==sharedReserveId(p.catalogue,p.locale,p.grade)||!Array.isArray(p.reserveQuestions)||
     p.reserveQuestions.length!==reserveSize)return false;
 }else if(p.reserveId!==exactReserveId(p.locale,p.grade))return false;
 const ids=new Set(),prompts=new Set();
 function distinct(q){
  if(!validQuestion(q,p.locale,p.grade)||ids.has(q.id)||prompts.has(norm(q.prompt)))return false;
  ids.add(q.id);prompts.add(norm(q.prompt));return true;
 }
 for(const q of p.questions){
  if(!distinct(q)||(!shared&&(!Object.hasOwn(limits,q.subject)||limits[q.subject]--<=0)))return false;
 }
 if(stamp(p.questions)!==p.stamp)return false;
 if(!shared)return true;
 return new Set(p.questions.map(q=>q.subject)).size>=2&&p.reserveQuestions.every(distinct)&&
  new Set(p.reserveQuestions.map(q=>q.subject)).size>=2&&stamp(p.reserveQuestions)===p.reserveStamp;
}
export function feedFromPack(pack,prepareFeed,reserveQuestions=pack?.reserveQuestions){
 if(!validPack(pack)||typeof prepareFeed!=='function'||!Array.isArray(reserveQuestions)||
    stamp(reserveQuestions)!==pack.reserveStamp)throw new TypeError('Invalid saved football questions');
 const {id,grade,locale,questions,reserveId}=pack;
 const prepared=prepareFeed({id,grade,locale,questions,reserveId,reserveQuestions});
 if(!Object.entries(pin(pack)).every(([k,x])=>prepared?.[k]===x))throw new RangeError('Football feed changed');
 return prepared;
}
export function matchesPack(launch,s){
 const p=launch?.questionPack;
 return validPack(p)&&p.grade===launch.grade&&p.locale===launch.locale&&p.grade===s?.grade&&p.locale===s.locale&&
  Object.entries(pin(p)).every(([k,v])=>s.feed?.[k]===v);
}
export function isLegacy(launch,s){
 if(!obj(launch)||Object.hasOwn(launch,'questionPack')||s?.version!==1||!scope(s.locale,s.grade)||
    s.feed?.id!==LEGACY_VERSION+'/'+s.locale+'/'+s.grade||!stampOK(s.feed.stamp))return false;
 return s.feed.reserveId===undefined?s.feed.reserveStamp===undefined:
  s.feed.reserveId===exactReserveId(s.locale,s.grade)&&stampOK(s.feed.reserveStamp);
}
