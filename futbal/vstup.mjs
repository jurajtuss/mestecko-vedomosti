import {mountFootball} from './host.mjs?v=vlna-a-20261230-1';
import {shirt} from './trener.mjs';
import {UI} from './texty.mjs';
import {roster,validPlan,ownTeam} from './hraci-v3.mjs';
import {nativeFootball,FIREWORKS_COST} from './futbal-native.mjs?v=vlna4-b2';
import {mountFireworksUI} from './ohnostroj-ui.mjs';
import {NATIVE_UI} from './mince-texty.mjs?v=stadion-utes-1';
import {mountClubUI} from './hraci-ui-v3.mjs?v=balik-kominy-futbal-20261225-1';
const PROTO='mestecko-football-save-v7';
const NS='mestecko-private-football-v2:'+new URL('.',location.href).pathname;
const LOCK=NS+':writer';
const KIT={blue:['#32689a','white'],terracotta:['#9f4b39','white'],purple:['#714786','gold'],gold:['#cb9133','purple'],white:['#eee9d9','terracotta'],dark:['#293b4e','gold']};
const PRE={
 sk:['Zostava','Štadión ešte nie je pripravený','Obrana 2–1–1 · Mia v bráne, Nina v zálohe','Obranca 1','Obranca 2','Útočník','Dres','Súper:','Hrať','Pokračovať v zápase','Zápas je otvorený v inej karte.','Zápas sa nepodarilo bezpečne uložiť alebo obnoviť.','Rozbehnutý zápas má iný ročník alebo jazyk.','Modrá','Tehlová','Fialová','Zlatá','Biela','Tmavá'],
 en:['Line-up','The stadium is not ready yet','Defense 2–1–1 · Mia in goal, Nina in midfield','Defender 1','Defender 2','Attacker','Kit','Opponent:','Play','Resume match','The match is open in another tab.','The match could not be saved or restored safely.','The saved match uses a different grade or language.','Blue','Terracotta','Purple','Gold','White','Dark'],
 de:['Aufstellung','Das Stadion ist noch nicht bereit','Abwehr 2–1–1 · Mia im Tor, Nina im Mittelfeld','Abwehr 1','Abwehr 2','Angriff','Trikot','Gegner:','Spielen','Spiel fortsetzen','Das Spiel ist in einem anderen Tab geöffnet.','Das Spiel konnte nicht sicher gespeichert oder geladen werden.','Das gespeicherte Spiel hat eine andere Sprache oder Klassenstufe.','Blau','Terrakotta','Lila','Gold','Weiß','Dunkel'],
 ru:['Состав','Стадион ещё не готов','Защита 2–1–1 · Миа в воротах, Нина в полузащите','Защитник 1','Защитник 2','Нападающий','Форма','Соперник:','Играть','Продолжить матч','Матч открыт в другой вкладке.','Не удалось безопасно сохранить или восстановить матч.','В сохранённом матче другой класс или язык.','Синяя','Терракотовая','Фиолетовая','Золотая','Белая','Тёмная'],
 'zh-Hans':['阵容','球场还没准备好','防守 2–1–1 · 米娅守门，妮娜踢中场','后卫 1','后卫 2','前锋','球衣','对手：','开始','继续比赛','此比赛已在另一个标签页打开。','无法安全保存或恢复比赛。','已保存比赛的年级或语言不同。','蓝色','砖红色','紫色','金色','白色','深色'],
 ja:['メンバー','スタジアムはまだ準備中です','守備 2–1–1 · GKはミア、MFはニナ','守備 1','守備 2','攻撃','ユニフォーム','相手：','試合開始','試合を再開','別のタブで試合が開いています。','試合を安全に保存または再開できませんでした。','保存した試合の学年または言語が異なります。','青','レンガ色','紫','金','白','濃色'],
 hi:['टीम','स्टेडियम अभी तैयार नहीं है','रक्षा 2–1–1 · मिया गोल में, नीना मध्य में','रक्षक 1','रक्षक 2','हमलावर','जर्सी','विरोधी:','खेलें','मैच जारी रखें','मैच दूसरे टैब में खुला है।','मैच सुरक्षित रूप से सहेजा या खोला नहीं जा सका।','सहेजे गए मैच की कक्षा या भाषा अलग है।','नीली','ईंट-लाल','बैंगनी','सुनहरी','सफ़ेद','गहरी'],
};
const BANK_ERROR={
 sk:'Otázky sa nepodarilo načítať. Skús to znova.',en:'The questions could not be loaded. Try again.',
 de:'Die Fragen konnten nicht geladen werden. Versuche es noch einmal.',ru:'Не удалось загрузить вопросы. Попробуй ещё раз.',
 'zh-Hans':'无法加载题目。请重试。',ja:'問題を読み込めませんでした。もう一度試してください。',hi:'सवाल लोड नहीं हो सके। फिर कोशिश करो।'
};
const $=id=>document.getElementById(id);
const setup=$('team-setup'), form=$('team-form'), play=$('football'), resume=$('team-resume');
const kitKeys=Object.keys(KIT);
const player=(id,role)=>({id,role,stamina:3,passing:3,shot:3,...(role==='keeper'?{reflex:3}:{})});
const def=['Tobi','Max','Filip'], att=['Leo','Ela'];
let native,nativeHooks,club,clubUI,fireworksUI;
let cfg=null,t=null,busy=false,generation=0,live=null,cancelLease=null;
function tell(type, extra){parent.postMessage({protocol:PROTO,type,token:cfg.token,...(extra||{})},location.origin);}
function read(){
 const info=native.view(), r=info.record;
 if(r&&(!legalPicks(r.picks,r.launch)||r.launch.home?.kit!==r.picks.kit||r.launch.away?.kit!==KIT[r.picks.kit][1]))throw new Error('Invalid kickoff in native football checkpoint');
 return info;
}
function awardText(amount){return NATIVE_UI[cfg.locale][4]+' +'+new Intl.NumberFormat(cfg.locale).format(amount);}
function legalPicks(p,launch){
 if(!p||!Object.hasOwn(KIT,p.kit))return false;
 // V2 keeps its original preset. For V3 inspect kickoff, not current roster after substitutions.
 if(!Object.hasOwn(p,'formation'))return def.includes(p.a)&&def.includes(p.b)&&p.a!==p.b&&att.includes(p.att);
 const start=launch?.home?.on, bench=launch?.home?.bench;
 if(!Array.isArray(start)||start.length!==5||!Array.isArray(bench)||bench.length!==2)return false;
 const all=[...start,...bench];
 return validPlan(all,p.formation,p.ids)&&all.every((player,i)=>player.id===p.ids[i]);
}
function same(record){return record?.locale===cfg.locale&&record?.grade===cfg.grade;}
function chooseKit(){
 const key=form.querySelector('input[name=kit]:checked')?.value;
 $('team-opponent').textContent=key?t[7]+' '+t[13+kitKeys.indexOf(KIT[key][1])]:'';
}
function paintSetup(note=''){
 setup.hidden=false;play.hidden=true;form.hidden=true;resume.hidden=true;$('team-status').textContent=note;
 $('team-perks').hidden=!cfg.available;
 clubUI.setAvailable(cfg.available);fireworksUI.paint(null);
 $('team-last').hidden=true;
 if(!cfg.available){$('team-status').textContent=t[1]+' · '+cfg.steps+' / '+cfg.minimum;return;}
 let saved;try{saved=read();}catch{$('team-status').textContent=NATIVE_UI[cfg.locale][6];return;}
 fireworksUI.paint(saved);
 if(saved.last){
   const last=saved.last,f=last.settlement;
   $('team-last').textContent=NATIVE_UI[cfg.locale][5]+': '+UI[cfg.locale][f.result]+' '+last.score.home+' : '+last.score.away+(f.award?' · '+awardText(f.award):'');
   $('team-last').hidden=false;
 }
 if(saved.locked){$('team-status').textContent=NATIVE_UI[cfg.locale][3];return;}
 if(saved.state&&saved.state.phase!=='finished'){
   if(same(saved.record))resume.hidden=false;else $('team-status').textContent=t[12];
   return;
 }
 form.hidden=false;
 const p=saved.record?.picks;
 const ready=clubUI.prefill(p);$('team-start').disabled=!ready;
 if(!ready)$('team-status').textContent=t[11];
 if(p&&Object.hasOwn(KIT,p.kit)){
   const radio=[...form.querySelectorAll('input[name=kit]')].find(e=>e.value===p.kit);
   if(radio)radio.checked=true;
 }
 chooseKit();
}
function configure(){
 document.documentElement.lang=cfg.locale;document.title=UI[cfg.locale].title;
 $('team-close').textContent=UI[cfg.locale].back;$('team-title').textContent=t[0];
 $('team-kit-title').textContent=t[6];$('team-start').textContent=t[8];resume.textContent=t[9];
 kitKeys.forEach((key,i)=>{
   const label=document.createElement('label'),radio=document.createElement('input'),sw=document.createElement('span');
   radio.type='radio';radio.name='kit';radio.value=key;radio.checked=i===0;sw.className='team-sw';sw.append(shirt(document,KIT[key][0],key==='white'?'#9f4b39':'#fff2ce'));sw.setAttribute('aria-hidden','true');
   label.append(radio,sw,t[13+i]);$('team-kits').append(label);
 });
 form.addEventListener('change',chooseKit);
 $('team-close').onclick=()=>tell('close');form.onsubmit=e=>{e.preventDefault();begin(false);};resume.onclick=()=>begin(true);
 native=nativeFootball({hooks:nativeHooks,config:cfg,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},
   locks:navigator.locks,uuid:()=>crypto.randomUUID()});
 club={view:()=>native.view().data,quote:id=>native.quote(id),buy:order=>native.buy(order)};
 clubUI=mountClubUI(cfg.locale,club);
 fireworksUI=mountFireworksUI(cfg.locale,native,FIREWORKS_COST);
 paintSetup();
}
function newLaunch(p,available){
 let seed=crypto.getRandomValues(new Uint32Array(1))[0];if(!seed)seed=1;
 const home=ownTeam(available,p.formation,p.ids,p.kit);if(!home)throw new Error('Invalid owned kickoff lineup');
 const away={kit:KIT[p.kit][1],on:[player('away-keeper','keeper'),player('away-defense-a','defense'),player('away-defense-b','defense'),player('away-midfield','midfield'),player('away-attack','attack')],bench:[]};
 return {roundId:crypto.randomUUID(),seed,level:cfg.level,home,away,locale:cfg.locale,grade:cfg.grade};
}
async function begin(wantsResume){
 if(busy||!cfg?.available)return;
 if(!navigator.locks?.request){$('team-status').textContent=t[11];return;}
 busy=true;$('team-perks').inert=true;$('team-start').disabled=true;resume.disabled=true;const epoch=generation;
 try{
  await navigator.locks.request(LOCK,{mode:'exclusive',ifAvailable:true},async lock=>{
   if(epoch!==generation)return;
   if(!lock){$('team-status').textContent=t[10];return;}
   const old=read(), open=!!old.state&&old.state.phase!=='finished';
   if(old.locked){paintSetup(NATIVE_UI[cfg.locale][3]);return;}
   if(open&&!same(old.record)){paintSetup(t[12]);return;}
   if(open!==wantsResume){paintSetup();return;}
   const draft=open?null:clubUI.draft();
   const picks=open?old.record.picks:(draft?{...draft,kit:form.querySelector('input[name=kit]:checked')?.value}:null);
   if(!picks||!Object.hasOwn(KIT,picks.kit))throw new Error('Invalid private lineup');
   // Only a new start inspects current ownership. A resumed match keeps exact kickoff and snapshot.
   const launch=open?old.record.launch:newLaunch(picks,roster(club.view().owned));
   if(!legalPicks(picks,launch))throw new Error('Invalid kickoff');
   let held=true, expectedEpoch=old.epoch, previous=open?old.record.revision:null, create=!open, nativeWitness=old.nativeWitness, release;
   const untilClosed=new Promise(resolve=>{release=resolve;});
   function endLease(){if(!held)return;held=false;release();if(cancelLease===endLease)cancelLease=null;}
   cancelLease=endLease;
   async function onShown(id,prompt,revision){
     for(let attempt=0;attempt<3;attempt++){
       if(!held||epoch!==generation)return {ok:false,reason:'closed'};
       const {state,nativeRevision}=native.view();
       if(state?.phase!=='question'||state.roundId!==id||state.revision!==revision||state.pending?.id!==prompt)
         return {ok:false,reason:'stale'};
       const ack=await native.shown(id,prompt,revision,nativeRevision);
       if(ack?.reason!=='stale'||attempt===2)return ack;
     }
   }
   async function checkpt(snapshot){
     if(!held||epoch!==generation||typeof snapshot!=='string')return {ok:false,reason:'closed'};
     const ack=await native.checkpoint({launch,picks,snapshot,expectedEpoch,previous,create,nativeRevision:old.nativeRevision,nativeWitness,expectedDay:old.day});
     if(ack.ok){expectedEpoch=ack.epoch;previous=JSON.parse(snapshot).revision;create=false;nativeWitness=null;}
     return ack;
   }
   try{
    if(!open){
     $('team-status').textContent=UI[cfg.locale].loading;
     try{
      const loading=import('./otazky/kos-vyber.mjs?v=vlna-a-20261230-1').then(m=>m.loadQuestionPack(launch,launch.seed,old.questionScope));
      const pack=await Promise.race([loading,untilClosed]);
      if(!held||epoch!==generation||!nativeHooks.active())return;
      launch.questionPack=pack;launch.orderedQuestions=true;
     }catch{if(held&&epoch===generation)paintSetup(BANK_ERROR[cfg.locale]);return;}
    }
    setup.hidden=true;play.hidden=false;
    live=await mountFootball({...launch,night:cfg.night,season:cfg.season,
      soundEnabled:()=>nativeHooks.active()&&nativeHooks.context(JSON.parse(localStorage.getItem(nativeHooks.key)))?.sound===true,...(open?{savedRound:old.record.snapshot}:{}),onCheckpoint:checkpt,formatAward:awardText,
      onShown,
      onFireworks:()=>{if(epoch===generation)tell('fireworks');},
      onExit:payload=>{endLease();if(epoch===generation)tell('close',{fireworks:payload?.fireworks===true});}},play);
    if(!held||epoch!==generation){live.dispose();return;}
    if(!live.getSnapshot()){live.dispose();paintSetup(t[11]);return;}
    await untilClosed;
   }finally{endLease();live=null;}
  });
 }catch{if(epoch===generation)paintSetup(t[11]);}
 finally{busy=false;$('team-perks').inert=false;$('team-start').disabled=!clubUI?.draft();resume.disabled=false;}
}
window.addEventListener('pagehide',()=>{generation++;live?.dispose();cancelLease?.();});
window.addEventListener('pageshow',e=>{if(e.persisted&&cfg)paintSetup();});
if(parent!==window){
 function accept(e){
  const a=e.data;
  if(e.source!==parent||e.origin!==location.origin||a?.protocol!==PROTO||a.type!=='config'
    ||typeof a.token!=='string'||!Object.hasOwn(PRE,a.locale)||!Number.isInteger(a.grade)||a.grade<1||a.grade>9
    ||!Number.isInteger(a.level)||a.level<1||a.level>5||!Number.isInteger(a.steps)||a.steps<0
    ||!Number.isInteger(a.minimum)||a.minimum<1||a.available!==(a.steps>=a.minimum)||a.remaining!==Math.max(0,a.minimum-a.steps))return;
  try{nativeHooks=parent.MestoFutbalVstup?.nativeAccess(a.token,window);}catch{return;}
  if(!nativeHooks||nativeHooks.key!=='mestecko-vedomosti-stav'||!nativeHooks.active())return;
  window.removeEventListener('message',accept);
  const season=['jar','leto','jesen','zima'].includes(a.season)?a.season:'leto';
  cfg=Object.freeze({night:a.night,season,token:a.token,locale:a.locale,grade:a.grade,level:a.level,steps:a.steps,minimum:a.minimum,available:a.available});
  t=PRE[cfg.locale];configure();
 }
 window.addEventListener('message',accept);
 parent.postMessage({protocol:PROTO,type:'ready'},location.origin);
}
