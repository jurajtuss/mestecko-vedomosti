'use strict';
(() => {
 const RELEASE_ENABLED=true;
 const DEFAULT_STADIUM_STEPS=5; // Working threshold from old stadium opening, not release policy.
 const PROTO='mestecko-football-save-v7', locales=new Set(['sk','en','de','ru','zh-Hans','ja','hi']);
 const titles={sk:'3D futbal',en:'3D football',de:'3D-Fußball',ru:'3D-футбол','zh-Hans':'3D 足球',ja:'3Dサッカー',hi:'3D फ़ुटबॉल'};
 const backLabels={sk:'Späť do mesta',en:'Back to town',de:'Zurück in die Stadt',ru:'Назад в город','zh-Hans':'返回小镇',ja:'町にもどる',hi:'शहर वापस जाएँ'};
 const REQUIRED_ASSETS=Object.freeze([
  '../futbal/vstup.mjs?v=vlna-a-20261230-1',
  '../futbal/host.mjs',
  '../futbal/zapas.css',
  '../futbal/trener.mjs',
  '../futbal/texty.mjs',
  '../futbal/hraci-v3.mjs',
  '../futbal/futbal-native.mjs',
  '../futbal/ohnostroj-ui.mjs',
  '../futbal/mince-texty.mjs',
  '../futbal/hraci-ui-v3.mjs',
  '../futbal/katalog-hracov.mjs',
 ]);
 let session=null, opening=false;
 function activeProfileId(){
  try{
   const raw=localStorage.getItem('mestecko-vedomosti-profily');
   if(!raw)return null;
   const data=JSON.parse(raw);
   return data&&typeof data==='object'&&typeof data.aktivnyId==='string'&&data.aktivnyId.length>0?data.aktivnyId:null;
  }catch{return null;}
 }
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
  const ownerOk=()=>!s.ownerProfileId||activeProfileId()===s.ownerProfileId;
  return Object.freeze({key:KLUC_ULOZENIA_HRY,active:()=>session===s&&s.wrap.open&&source===s.frame.contentWindow&&ownerOk(),
    valid:profile=>platnyHernyStav(profile,7),context:profile=>context(profile,s.minimum),day:profile=>K8Pohar.day(profile)});
 }
 async function open(st, minimum=DEFAULT_STADIUM_STEPS){
  if(!RELEASE_ENABLED||VERZIA_ULOZENIA_HRY!==7||!platnyHernyStav(st,7)||typeof globalThis.navigator?.locks?.request!=="function")return false;
  if(session||opening)return true;
  if(!Number.isInteger(minimum)||minimum<1)return false;
  const tabOwner=typeof MestoZapis!=='undefined'&&typeof MestoZapis.readTabProfileId==='function'?MestoZapis.readTabProfileId():activeProfileId();
  const currentActive=activeProfileId();
  if(tabOwner&&currentActive!==tabOwner){
   document.dispatchEvent(new Event('mesto:skontroluj-profil'));
   return false;
  }
  const cfg=context(st,minimum),wrap=document.createElement('dialog');
  if(!cfg||typeof wrap.showModal!=='function'||typeof globalThis.crypto?.randomUUID!=='function')return false;
  if(typeof MestoMinihraOffline!=='undefined'){
   opening=true;let ok=false;
   try{ok=await MestoMinihraOffline.ensure('../futbal/index.html?v=audit-v52-balik2-20270101-1',REQUIRED_ASSETS,cfg.locale);}finally{opening=false;}
   if(!ok)return false;
  }
  if(tabOwner&&activeProfileId()!==tabOwner){
   document.dispatchEvent(new Event('mesto:skontroluj-profil'));
   return false;
  }
  const token=crypto.randomUUID(), opener=document.activeElement,frame=document.createElement('iframe');
  const backBtn=document.createElement('button');
  backBtn.type='button';backBtn.dataset.futbalSpat='1';backBtn.textContent=backLabels[cfg.locale]||backLabels.en;
  Object.assign(backBtn.style,{position:'absolute',top:'max(12px, env(safe-area-inset-top))',left:'max(12px, env(safe-area-inset-left))',
   zIndex:'20',minHeight:'44px',padding:'8px 14px',borderRadius:'12px',border:'2px solid #c9a86a',
   background:'#fffaf0',color:'#17493e',font:'700 15px/1.2 system-ui, sans-serif',cursor:'pointer',boxShadow:'0 4px 14px rgba(0,0,0,.16)'});
  backBtn.onclick=()=>{if(wrap.open)wrap.close();};
  const s={token,wrap,frame,minimum,fireworks:false,ownerProfileId:tabOwner};frame.title=titles[cfg.locale];wrap.setAttribute('aria-label',titles[cfg.locale]);
  Object.assign(wrap.style,{position:'relative',margin:'auto',padding:'0',border:'0',width:'100vw',maxWidth:'none',height:'100dvh',maxHeight:'none',background:'#f7f1e2',overflow:'hidden'});
  Object.assign(frame.style,{width:'100%',height:'100%',border:'0',display:'block'});
  let readyReceived=false, readyTimer=null;
  function clearReadyTimer(){if(readyTimer!==null){clearTimeout(readyTimer);readyTimer=null;}}
  function failOffline(){clearReadyTimer();if(!readyReceived&&wrap.open){wrap.close();MestoMinihraOffline?.notify(cfg.locale);}}
  function onMessage(e){
   if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.protocol!==PROTO)return;
   if(e.data.type==='offline'){clearReadyTimer();if(wrap.open)wrap.close();MestoMinihraOffline?.notify(cfg.locale);return;}
   if(e.data.type==='ready'){
    readyReceived=true;clearReadyTimer();backBtn.hidden=true;
    const {questionScope,...view}=cfg;
    frame.contentWindow.postMessage({protocol:PROTO,type:'config',token,...view},location.origin);
   }
   if(e.data.type==='fireworks'&&e.data.token===token)s.fireworks=true;
   if(e.data.type==='close'&&e.data.token===token){if(e.data.fireworks===true)s.fireworks=true;wrap.close();}
  }
  function onStorage(e){
   if(e.key==='mestecko-vedomosti-profily'){
    if(s.ownerProfileId&&activeProfileId()!==s.ownerProfileId)wrap.close();
    return;
   }
   if(e.key!==null&&e.key!==KLUC_ULOZENIA_HRY)return;
   if(s.ownerProfileId&&activeProfileId()!==s.ownerProfileId){wrap.close();return;}
   let next;try{const p=JSON.parse(e.newValue);if(platnyHernyStav(p,7))next=context(p,minimum);}catch{}
   if(!next||next.grade!==cfg.grade||next.locale!==cfg.locale||next.available!==cfg.available)wrap.close();
  }
  function dispose(){
   clearReadyTimer();
   window.removeEventListener('message',onMessage);window.removeEventListener('storage',onStorage);wrap.remove();
   if(session===s)session=null;if(opener?.isConnected)opener.focus({preventScroll:true});
   if(s.fireworks)document.dispatchEvent(new CustomEvent('mesto:stadion-ohnostroj',{detail:{sound:cfg.sound===true}}));
  }
  frame.addEventListener('error',failOffline);
  frame.addEventListener('load',()=>{if(!readyReceived&&wrap.open){clearReadyTimer();readyTimer=setTimeout(failOffline,3500);}});
  wrap.addEventListener('close',dispose,{once:true});window.addEventListener('message',onMessage);window.addEventListener('storage',onStorage);
  frame.src=new URL('../futbal/index.html?v=audit-v52-balik2-20270101-1',location.href);wrap.append(frame,backBtn);document.body.append(wrap);
  try{wrap.showModal();session=s;readyTimer=setTimeout(failOffline,8000);}catch{dispose();return false;}return true;
 }
 window.MestoFutbalVstup=Object.freeze({open,nativeAccess});
})();
