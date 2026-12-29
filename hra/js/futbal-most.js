'use strict';
(() => {
 const RELEASE_ENABLED=true;
 const DEFAULT_STADIUM_STEPS=5; // Working threshold from old stadium opening, not release policy.
 const PROTO='mestecko-football-save-v7', locales=new Set(['sk','en','de','ru','zh-Hans','ja','hi']);
 const titles={sk:'3D futbal',en:'3D football',de:'3D-Fußball',ru:'3D-футбол','zh-Hans':'3D 足球',ja:'3Dサッカー',hi:'3D फ़ुटबॉल'};
 let session=null, opening=false;
 function context(st,minimum){
  if(!st?.priebeh||st.nastavenia?.zvolenyJazyk!==true||!Number.isSafeInteger(st.nastavenia.vek)||st.nastavenia.vek<1)return null;
  const city=MestoStavba.city(st.priebeh),steps=city.steps?.stadion,level=city.levels?.STD??1;
  const locale=st.nastavenia.jazykRozhrania??st.nastavenia.jazyk,grade=MestoPredmety.settings(st).rocnik;
  if(!locales.has(locale)||nastavenieJazyka(locale).jazyk!==st.nastavenia.jazyk||!Number.isInteger(grade)||grade<1||grade>9
   ||!Number.isInteger(level)||level<1||level>5||!Number.isInteger(steps)||steps<0)return null;
  const cas=MestoCas.here();
  const season=(typeof MestoCas.theme==='function'?MestoCas.theme(st.priebeh?.ozdoby,cas.season):null)||'leto';
  return {sound:st.nastavenia.zvuk===true,night:cas.night,season,available:steps>=minimum,steps,minimum,remaining:Math.max(0,minimum-steps),locale,grade,level,
    questionScope:MestoPrahPredmetov.raceScope(st.nastavenia,st.priebeh)};
 }
 function nativeAccess(token,source){
  const s=session;
  if(!RELEASE_ENABLED||VERZIA_ULOZENIA_HRY!==7||!s||s.token!==token||source!==s.frame.contentWindow||!s.wrap.open)return null;
  return Object.freeze({key:KLUC_ULOZENIA_HRY,active:()=>session===s&&s.wrap.open&&source===s.frame.contentWindow,
    valid:profile=>platnyHernyStav(profile,7),context:profile=>context(profile,s.minimum),day:profile=>K8Pohar.day(profile)});
 }
 async function open(st, minimum=DEFAULT_STADIUM_STEPS){
  if(!RELEASE_ENABLED||VERZIA_ULOZENIA_HRY!==7||!platnyHernyStav(st,7)||typeof globalThis.navigator?.locks?.request!=="function")return false;
  if(session||opening)return true;
  if(!Number.isInteger(minimum)||minimum<1)return false;
  const cfg=context(st,minimum),wrap=document.createElement('dialog');
  if(!cfg||typeof wrap.showModal!=='function'||typeof globalThis.crypto?.randomUUID!=='function')return false;
  if(typeof MestoMinihraOffline!=='undefined'){
   opening=true;let ok=false;
   try{ok=await MestoMinihraOffline.ensure('../futbal/index.html?v=astra-20261229-4',['../futbal/vstup.mjs?v=astra-20261229-4'],cfg.locale);}finally{opening=false;}
   if(!ok)return false;
  }
  const token=crypto.randomUUID(), opener=document.activeElement,frame=document.createElement('iframe');
  const s={token,wrap,frame,minimum,fireworks:false};frame.title=titles[cfg.locale];wrap.setAttribute('aria-label',titles[cfg.locale]);
  Object.assign(wrap.style,{margin:'auto',padding:'0',border:'0',width:'100vw',maxWidth:'none',height:'100dvh',maxHeight:'none',background:'#f7f1e2',overflow:'hidden'});
  Object.assign(frame.style,{width:'100%',height:'100%',border:'0',display:'block'});
  function onMessage(e){
   if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.protocol!==PROTO)return;
   if(e.data.type==='offline'){wrap.close();MestoMinihraOffline?.notify(cfg.locale);return;}
   if(e.data.type==='ready'){
    const {questionScope,...view}=cfg;
    frame.contentWindow.postMessage({protocol:PROTO,type:'config',token,...view},location.origin);
   }
   if(e.data.type==='fireworks'&&e.data.token===token)s.fireworks=true;
   if(e.data.type==='close'&&e.data.token===token){if(e.data.fireworks===true)s.fireworks=true;wrap.close();}
  }
  function onStorage(e){
   if(e.key!==null&&e.key!==KLUC_ULOZENIA_HRY)return;
   let next;try{const p=JSON.parse(e.newValue);if(platnyHernyStav(p,7))next=context(p,minimum);}catch{}
   if(!next||next.grade!==cfg.grade||next.locale!==cfg.locale||next.available!==cfg.available)wrap.close();
  }
  function dispose(){
   window.removeEventListener('message',onMessage);window.removeEventListener('storage',onStorage);wrap.remove();
   if(session===s)session=null;if(opener?.isConnected)opener.focus({preventScroll:true});
   if(s.fireworks)document.dispatchEvent(new CustomEvent('mesto:stadion-ohnostroj',{detail:{sound:cfg.sound===true}}));
  }
  frame.addEventListener('error',()=>{if(wrap.open)wrap.close();MestoMinihraOffline?.notify(cfg.locale);});
  wrap.addEventListener('close',dispose,{once:true});window.addEventListener('message',onMessage);window.addEventListener('storage',onStorage);
  frame.src=new URL('../futbal/index.html?v=astra-20261229-4',location.href);wrap.append(frame);document.body.append(wrap);
  try{wrap.showModal();session=s;}catch{dispose();return false;}return true;
 }
 window.MestoFutbalVstup=Object.freeze({open,nativeAccess});
})();
