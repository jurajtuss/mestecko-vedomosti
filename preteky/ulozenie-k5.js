"use strict";
const K5Save=(()=>{
  const PROFILE=KLUC_ULOZENIA_HRY,PICK=PROFILE+"-vyber",RACE=K8Pohar.key;
  const get=k=>{try {if(k===RACE)return K8Pohar.record(raw())?.round??null;const s=localStorage.getItem(k);return s===null?null:JSON.parse(s);}catch(_){return null;}};
  const save=(k,v)=>{localStorage.setItem(k,JSON.stringify(v));return v;};
  const activeProfileId=()=>{
    try{
      const s=localStorage.getItem("mestecko-vedomosti-profily");
      if(!s)return null;
      const d=JSON.parse(s);
      return d&&typeof d==="object"&&typeof d.aktivnyId==="string"&&d.aktivnyId.length>0?d.aktivnyId:null;
    }catch(_){return null;}
  };
  const initialActiveProfileId=activeProfileId();
  const sessionProfileId=()=>{
    if(typeof MestoZapis!=="undefined"&&typeof MestoZapis.readTabProfileId==="function"){
      return MestoZapis.readTabProfileId();
    }
    try{
      const sid=globalThis.sessionStorage?.getItem("mestecko-profil-vybrany");
      if(typeof sid==="string"&&sid.trim().length>0){
        const trimmed=sid.trim();
        const rawIdx=localStorage.getItem("mestecko-vedomosti-profily");
        if(rawIdx){
          const d=JSON.parse(rawIdx);
          if(d&&typeof d==="object"&&Array.isArray(d.profily)&&d.profily.some(p=>p&&p.id===trimmed)){
            return trimmed;
          }
        }
      }
    }catch(_){}
    return initialActiveProfileId;
  };
  const profileMatches=()=>{
    const owner=sessionProfileId();
    const cur=activeProfileId();
    if(owner&&cur)return owner===cur;
    if(owner&&!cur)return false;
    return !(initialActiveProfileId&&cur&&cur!==initialActiveProfileId);
  };
  const platform=()=>globalThis.isSecureContext===true&&typeof navigator.locks?.request==="function"&&typeof globalThis.crypto?.randomUUID==="function";
  function raw(){
    const s=get(PROFILE);
    return platnyHernyStav(s)?s:null;
  }
  function access(selected=get(PICK),frozen=null,s=raw(),d=null){
    if(!profileMatches())return {reason:"profile-changed"};
    if(!s)return {reason:"missing"};
    if(!K8Pohar.canEnter(s))return {reason:"track-locked"};
    const cup=K8Pohar.record(s);
    if(!cup)return {reason:"storage"};
    if(frozen?.phase!=="finish"&&K8Pohar.locked(cup,d??K8Pohar.day(s)))return {reason:"day-locked"};
    if(!selected)return {reason:"no-pick"};
    const {id,lot}=selected;
    if(typeof id!=="string"||!Number.isInteger(lot)||lot<0)return {reason:"bad-pick"};
    try{
      if(!MestoGarazObchodAuta.canWork(s,id,lot))return {reason:"sold"};
      const {jazyk,jazykRozhrania,rocnik:ulozenyRocnik,vek,zvolenyJazyk}=s.nastavenia;
      // Same effective grade as the native app, only when a valid legacy v6 record predates an explicit grade.
      const rocnik=ulozenyRocnik??(Math.max(1, Math.min(9, vek - 5)));
      const lang=jazykRozhrania??jazyk;
      if(zvolenyJazyk!==true||!K7Text.known(lang)||!Number.isInteger(rocnik)||rocnik<1||rocnik>9||
         nastavenieJazyka(lang).jazyk!==jazyk)return {reason:"grade"};
      if(frozen){
        if(frozen.grade!==rocnik||frozen.lang!==lang)return {reason:"grade-changed"};
        if(frozen.id!==id||frozen.lot!==lot)return {reason:"different"};
      }
      const trackLevel=frozen?K8Pohar.roundLevel(frozen):K8Pohar.trackLevel(s);
      if(trackLevel===null)return {reason:"invalid"};
      if(frozen)return {ok:true,id,lot,lang,stage:frozen.stage,grade:frozen.grade,paint:frozen.paint,trackLevel};
      const stage=(id==="roadster"?s.priebeh.garazUpravyL1:s.priebeh.garazUpravyAuta?.[id])?.stupen??0;
      if(!Number.isInteger(stage)||stage<0||stage>5)return {reason:"stage"};
      const paint=MestoGarazLak.view(s,id);
      if(!paint.available)return {reason:"bad-pick"};
      return {ok:true,id,lot,lang,grade:rocnik,stage,paint:paint.id,trackLevel,...MestoPrahPredmetov.raceScope(s.nastavenia,s.priebeh)};
    }catch(_){return {reason:"bad-pick"};}
  }
  async function pick(id,lot){
    if(!platform())return {reason:"storage"};
    return navigator.locks.request(PROFILE,{mode:"exclusive"},()=>{
      if(!profileMatches())return {reason:"profile-changed"};
      const s=raw();
      if(!s||!MestoGarazObchodAuta.canWork(s,id,lot))return {reason:"sold"};
      return {ok:true,selection:save(PICK,{id,lot})};
    });
  }
  function cupStatus(s=raw()){
    if(!s)return {locked:false};
    const cup=K8Pohar.record(s),d=K8Pohar.day(s);
    return {locked:K8Pohar.locked(cup,d),day:d,win:cup?.wins?.[d]??null};
  }
  function atomic(fn){
    if(!platform())return Promise.resolve({reason:"storage"});
    return navigator.locks.request(PROFILE,{mode:"exclusive"},()=>{
      if(!profileMatches())return {reason:"profile-changed"};
      const s=raw();if(!s)return {reason:"missing"};
      const cup=K8Pohar.record(s);if(!cup)return {reason:"storage"};
      const d=K8Pohar.day(s),locked=K8Pohar.locked(cup,d);
      return fn(cup.round,(next,win=false)=>{
        if(!profileMatches())throw Error("Profile changed");
        const proposed=K8Pohar.transaction(s,cup,next,win,d);
        if(!proposed||!platnyHernyStav(proposed))throw Error("Invalid cup transaction");
        // Finish, daily lock receipt and the frozen level’s prize are ONE durable write.
        // Lock key is shared with native city writes, including purchases/debits.
        return (save(PROFILE,proposed),next);
      },{profile:s,day:d,locked});
    });
  }
  function buyTrack(offer){
    return atomic((_round,_saveRound,{profile})=>{
      const priebeh=MestoDraha.buy(profile,offer);
      if(!priebeh)return {ok:false};
      const next={...profile,revizia:profile.revizia+1,priebeh};
      if(!platnyHernyStav(next))return {reason:"storage"};
      save(PROFILE,next);
      return {ok:true};
    });
  }
  function uiLocale(){
   const n=raw()?.nastavenia, code=n?.jazykRozhrania??n?.jazyk;
   return typeof K7Text!=="undefined"&&K7Text.known(code)?code:jazykZariadenia();
  }
  return {PROFILE,PICK,RACE,get,raw,platform,profileMatches,pick,access,atomic,buyTrack,cupStatus,uiLocale};
})();
