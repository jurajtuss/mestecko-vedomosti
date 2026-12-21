import '../hra/js/pravidla/historia.js?v=vlna1-m4-20261221';
import {CATALOG} from './katalog-hracov.mjs';
import {roster,validPlan} from './hraci-v3.mjs';
import {isLegacy,matchesPack} from './otazky/kos-format.mjs?v=futbal-spolocny-2';
export const FIELD='futbal3dV1';
export const FIREWORKS_COST=2500;
// Working intermediate awards and daily interpretation; release policy still to be confirmed.
export const AWARDS=Object.freeze([100,200,300,400,500]);
const index=new Map(CATALOG.map(p=>[p.id,p]));
const LEVEL=n=>Number.isInteger(n)&&n>=1&&n<=5;
const DATE=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=s=>typeof s==='string'&&s.length>0&&s.length<=120;
const rev=n=>Number.isSafeInteger(n)&&n>=0;
const money=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER;
const phases=new Set(['play','choice','question','feedback','finished']);
const fail=reason=>({ok:false,reason});
function inspect(snapshot){
 if(typeof snapshot!=='string'||snapshot.length>128000)return null;
 const s=JSON.parse(snapshot);
 if(!obj(s)||!id(s.roundId)||!rev(s.revision)||!LEVEL(s.stadiumLevel)||!phases.has(s.phase)
   ||!Number.isInteger(s.elapsedMs)||s.elapsedMs<0||s.elapsedMs>120000
   ||!rev(s.score?.home)||!rev(s.score?.away))return null;
 if(s.phase==='finished'&&(s.elapsedMs!==120000||s.result!==(s.score.home>s.score.away?'win':s.score.home<s.score.away?'loss':'draw')
   ||!Array.isArray(s.events)||!s.events.some(e=>e.type==='finish'&&e.result===s.result)))return null;
 if(s.phase!=='finished'&&(s.elapsedMs>=120000||s.result!==null))return null;
 return s;
}
function matches(s,launch){return obj(launch)&&s.roundId===launch.roundId&&s.locale===launch.locale&&s.grade===launch.grade&&s.stadiumLevel===launch.level&&s.seed===launch.seed;}
function record(profile){
 const value=profile.priebeh[FIELD];
 if(value===undefined)return {version:1,epoch:null,clubRevision:0,owned:[],round:null,wins:{},last:null};
 if(!obj(value)||value.version!==1||!id(value.epoch)||!rev(value.clubRevision)||!Array.isArray(value.owned)
   ||(Object.hasOwn(value,'fireworksUnlocked')&&value.fireworksUnlocked!==true)
   ||value.clubRevision!==value.owned.length||new Set(value.owned).size!==value.owned.length
   ||value.owned.some(k=>!index.has(k))||!obj(value.wins)
   ||Object.entries(value.wins).some(([d,w])=>!DATE(d)||!obj(w)||!id(w.roundId)||!LEVEL(w.level)||!rev(w.amount)||w.amount===0))return null;
 if(value.last!=null){
  const l=value.last,f=l?.settlement;
  if(!obj(l)||!id(l.roundId)||!rev(l.score?.home)||!rev(l.score?.away)||!obj(f)||!DATE(f.day)||!LEVEL(f.level)||!rev(f.award)
   ||f.result!==(l.score.home>l.score.away?'win':l.score.home<l.score.away?'loss':'draw')
   ||(f.result==='win'?(f.award<=0||value.wins[f.day]?.roundId!==l.roundId||value.wins[f.day].amount!==f.award):f.award!==0))return null;
 }
 if(value.round!==null){
  const r=value.round,s=inspect(r?.snapshot);
  if(!s||!matches(s,r.launch)||s.revision!==r.revision||r.locale!==s.locale||r.grade!==s.grade||!obj(r.picks))return null;
  if(!isLegacy(r.launch,s)&&!matchesPack(r.launch,s))return null;
  if(s.phase==='finished'){
   const f=r.settlement;
   if(!obj(f)||!DATE(f.day)||!rev(f.award)||f.result!==s.result||f.level!==s.stadiumLevel
      ||(s.result==='win'?(f.award<=0||value.wins[f.day]?.roundId!==s.roundId||value.wins[f.day].amount!==f.award):f.award!==0))return null;
  } else if(r.settlement!==null)return null;
 }
 return value;
}
function sameSavedFeed(record,state){
 if(Object.hasOwn(record.launch,'questionPack'))return matchesPack(record.launch,state);
 if(!isLegacy(record.launch,state))return false;
 const previous=inspect(record.snapshot)?.feed;
 return previous?.id===state.feed.id&&previous.stamp===state.feed.stamp&&
  (previous.reserveId===undefined||(previous.reserveId===state.feed.reserveId&&previous.reserveStamp===state.feed.reserveStamp));
}
function kickoffAllowed(launch,picks,owned){
 const list=roster(owned), byId=new Map(list.map(p=>[p.id,p]));
 const all=[...(launch.home?.on??[]),...(launch.home?.bench??[])];
 return launch.home?.on?.length===5&&launch.home?.bench?.length===2&&launch.home.kit===picks.kit
  &&validPlan(list,picks.formation,picks.ids)&&all.every((p,i)=>{const a=byId.get(p?.id);
   return a&&p.id===picks.ids[i]&&['role','stamina','passing','shot','reflex'].every(k=>a[k]===p[k]);});
}
export function nativeFootball({hooks,config,storage,locks,uuid}){
 const key=hooks.key;
 if(key!=='mestecko-vedomosti-stav')throw new Error('Unexpected native profile key');
 function latest(){
  if(!hooks.active())throw new Error('Closed football context');
  const raw=storage.getItem(key);if(!raw)throw new Error('Native profile missing');
  const profile=JSON.parse(raw);if(profile?.verzia!==7||!hooks.valid(profile))throw new Error('Invalid v7 profile');
  const context=hooks.context(profile), day=hooks.day(profile), current=record(profile);
  const coins=profile.priebeh.mince??0;
  if(!context||context.locale!==config.locale||context.grade!==config.grade||!context.available||!DATE(day)||!current||!money(coins))throw new Error('Stale football context');
  return {raw,profile,context,day,current,coins,locked:Object.hasOwn(current.wins,day)};
 }
 function view(){
  const a=latest(),r=a.current.round,s=r?inspect(r.snapshot):null;
  return {data:{revision:a.current.clubRevision,coins:a.coins,owned:[...a.current.owned]},record:r,state:s,
   day:a.day,questionScope:a.context.questionScope,locked:a.locked,epoch:a.current.epoch,nativeRevision:a.profile.revizia,nativeWitness:raw=>raw===a.raw,last:a.current.last??null,
   fireworksAvailable:true,fireworksUnlocked:a.current.fireworksUnlocked===true};
 }
 async function atomic(propose){
  if(!hooks.active()||!locks?.request)return fail('unavailable');
  try{return await locks.request(key,{mode:'exclusive'},()=>{
   const a=latest(), outcome=propose(a);if(!outcome.next)return outcome.response;
   if(!Number.isSafeInteger(a.profile.revizia+1)||storage.getItem(key)!==a.raw)return fail('stale');
   const ext={...outcome.next,epoch:a.current.epoch??uuid()};
   const p={...a.profile.priebeh,[FIELD]:ext};
   if(outcome.balance!==undefined)p.mince=outcome.balance;
   const changed={...a.profile,revizia:a.profile.revizia+1,priebeh:p};
   if(!hooks.valid(changed)||!record(changed))return fail('invalid');
   storage.setItem(key,JSON.stringify(changed));
   return {...outcome.response,epoch:ext.epoch};
  });}catch{return fail('unavailable');}
 }
 function quote(cardId){
  const a=latest(), card=index.get(cardId);
  if(!card||a.current.owned.includes(cardId)||a.coins<card.price)return null;
  return {id:cardId,price:card.price,revision:a.current.clubRevision,nativeRevision:a.profile.revizia,epoch:a.current.epoch};
 }
 function buy(order){return atomic(a=>{
  const card=index.get(order?.id);
  if(!card||card.price!==order.price||a.current.epoch!==order.epoch||a.current.clubRevision!==order.revision
    ||a.profile.revizia!==order.nativeRevision||a.current.owned.includes(card.id)||a.coins<card.price)return {response:fail('stale')};
  const balance=a.coins-card.price;
  if(!money(balance))return {response:fail('invalid')};
  return {next:{...a.current,clubRevision:a.current.clubRevision+1,owned:[...a.current.owned,card.id]},balance,response:{ok:true}};
 });}
 function quoteFireworks(){
  const a=latest();
  if(a.current.fireworksUnlocked===true||a.coins<FIREWORKS_COST)return null;
  return {kind:'unlockFireworks',price:FIREWORKS_COST,nativeRevision:a.profile.revizia,epoch:a.current.epoch};
 }
 function unlockFireworks(order){return atomic(a=>{
  if(order?.kind!=='unlockFireworks'||order.price!==FIREWORKS_COST||order.nativeRevision!==a.profile.revizia
    ||order.epoch!==a.current.epoch||a.current.fireworksUnlocked===true||a.coins<FIREWORKS_COST)return {response:fail('stale')};
  const balance=a.coins-FIREWORKS_COST;
  if(!money(balance))return {response:fail('invalid')};
  return {next:{...a.current,fireworksUnlocked:true},balance,response:{ok:true}};
 });}
 function checkpoint({launch,picks,snapshot,expectedEpoch,previous,create,nativeRevision,nativeWitness,expectedDay}){return atomic(a=>{
  const s=inspect(snapshot), r=a.current.round;
  if(!s||!matches(s,launch)||s.locale!==config.locale||s.grade!==config.grade||!obj(picks)||a.current.epoch!==expectedEpoch)return {response:fail('stale')};
  if(create){
   const current=r?inspect(r.snapshot):null;
   if(a.locked||(current&&current.phase!=='finished')||a.profile.revizia!==nativeRevision
     ||expectedDay!==a.day||typeof nativeWitness!=='function'||!nativeWitness(a.raw)||launch.level!==a.context.level
     ||s.phase!=='play'||s.revision!==0||s.elapsedMs!==0||launch.questionPack?.version!==2||!matchesPack(launch,s)||!kickoffAllowed(launch,picks,a.current.owned))return {response:fail('stale')};
  }else{
   if(!r||r.launch.roundId!==launch.roundId||r.revision!==previous||r.launch.level!==launch.level||!sameSavedFeed(r,s))return {response:fail('stale')};
   if(r.snapshot===snapshot)return {response:{ok:true,epoch:a.current.epoch,settlement:r.settlement}};
   if(a.locked||r.settlement!==null||s.revision<=r.revision)return {response:fail('stale')};
   // Established kickoff cannot be replaced by a later request.
   launch=r.launch;picks=r.picks;
  }
  let wins=a.current.wins,settlement=null,balance;
  if(s.phase==='finished'){
   const award=s.result==='win'?AWARDS[launch.level-1]:0;
   settlement={result:s.result,day:a.day,level:launch.level,award};
   if(award){balance=a.coins+award;if(!money(balance)||a.locked)return {response:fail('invalid')};
    wins={...wins,[a.day]:{roundId:s.roundId,level:launch.level,amount:award}};}
  }
  const round={launch,picks,snapshot,revision:s.revision,locale:s.locale,grade:s.grade,settlement};
  const freshWin=(settlement?.award??0)>0;
  // Transient acknowledgement under the same lock. Replay returns settlement only.
  const celebrateFireworks=freshWin&&a.current.fireworksUnlocked===true;
  return {next:{...a.current,round,wins,...(settlement?{last:{roundId:s.roundId,score:{...s.score},settlement}}:{})},
    balance,response:{ok:true,settlement,freshWin,celebrateFireworks}};
 });}
 // The host calls this after mounting the answers. Choices, pack construction
 // and checkpoint writes never mark any of the 120 reserves as displayed.
 function shown(roundId,promptId,revision,nativeRevision){return atomic(a=>{
  const r=a.current.round,s=r&&inspect(r.snapshot);
  if(a.profile.revizia!==nativeRevision||s?.phase!=='question'||s.roundId!==roundId||
     s.revision!==revision||s.pending?.id!==promptId)return {response:fail('stale')};
  if(!MestoHistoria.record(a.profile.priebeh,s.pending.question,promptId,'futbal'))return {response:{ok:true}};
  return {next:a.current,response:{ok:true}};
 });}
 return {view,quote,buy,quoteFireworks,unlockFireworks,checkpoint,shown};
}
