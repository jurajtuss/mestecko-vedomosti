"use strict";
const K8Pohar=(()=>{
 const key="preteky3dV1", reward=100;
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
  if(win&&(locked(r,d)||next?.phase!=="finish"||!next.token||next.finishedDay!==d||next.award!==reward))return null;
  const balance=s.priebeh.mince??0;
  if(win&&(!Number.isFinite(balance)||balance<0||balance+reward>Number.MAX_SAFE_INTEGER))return null;
  const wins=win?{...r.wins,[d]:next.token}:r.wins;
  return {...s,revizia:s.revizia+1,priebeh:{...s.priebeh,[key]:{round:next,wins},...(win?{mince:balance+reward}:{})}};
 }
 return {key,reward,record,canEnter,day,date,locked,transaction};
})();
