"use strict";
const K8Pohar=(()=>{
 const key="preteky3dV1";
 const supportedLevel=n=>Number.isInteger(n)&&n>=1&&n<=5;
 function trackLevel(s){
  const level=MestoStavba.city(s.priebeh).levels?.TR;
  // Native track progression is purchased and saved; steps alone do not set a level.
  return supportedLevel(level)?level:1;
 }
 // K10 rounds had no stored track level and retain the original +100 promise.
 const roundLevel=r=>!r||!Object.hasOwn(r,"trackLevel")?1:supportedLevel(r.trackLevel)?r.trackLevel:null;
 const rewardFor=level=>supportedLevel(level)?100*level:null;
 const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x);
 function record(profile){
  const value=profile?.priebeh?.[key];
  if(value===undefined)return {round:null,wins:{}};
  if(!value||typeof value!=="object"||Array.isArray(value)||
      !(value.round===null||typeof value.round==="object"&&!Array.isArray(value.round))||
      !value.wins||typeof value.wins!=="object"||Array.isArray(value.wins)||!Object.entries(value.wins).every(([d,t])=>date(d)&&typeof t==="string"&&t.length>0))return null;
  return value;
 }
 const canEnter=s=>!!s?.nastavenia?.vek&&s.priebeh.prvyDom==null&&MestoStavba.city(s.priebeh).steps.draha>=5;
 const day=(s,now=new Date())=>MestoCas.day(now,s.priebeh.rodic?.miesto??null);
 const locked=(r,d)=>!!r?.wins&&Object.hasOwn(r.wins,d);
 function transaction(s,r,next,win,d){
  if(!r||!date(d))return null;
  const level=roundLevel(next), reward=rewardFor(level);
  if(win&&(Object.values(r.wins).includes(next?.token)||locked(r,d)||next?.phase!=="finish"||!next.token||r.round?.token!==next.token||
    roundLevel(r.round)!==level||reward===null||next.finishedDay!==d||next.award!==reward))return null;
  const balance=s.priebeh.mince??0;
  if(win&&(!Number.isFinite(balance)||balance<0||balance+reward>Number.MAX_SAFE_INTEGER))return null;
  const wins=win?{...r.wins,[d]:next.token}:r.wins;
  return {...s,revizia:s.revizia+1,priebeh:{...s.priebeh,[key]:{round:next,wins},...(win?{mince:balance+reward}:{})}};
 }
 return {key,trackLevel,roundLevel,rewardFor,record,canEnter,day,date,locked,transaction};
})();
