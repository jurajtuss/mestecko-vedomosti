"use strict";
(()=>{
 const $=id=>document.getElementById(id);
 const shown=(id,value)=>($(id).hidden=!value);
 const fill=(id,text)=>($(id).textContent=text);
 const el=(tag,txt)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;return a;};
 const fmt=K7Text.time,t=K7Text.t;
 K7Text.init(K5Save.uiLocale());
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 let r=null,access=null,gfx=null,motion=null,gfxKey="",loading=0,busy=false,frame=0,animation=null,bad="";
 let preparing=null,leaving=false;
 const sound=MestoSportZvuk(()=>K5Save.raw()?.nastavenia.zvuk===true);
 let restoredWhy={},restoredToken=null,lastFinishToken="";
 $("race-exit").addEventListener("click",async event=>{
  if((!preparing&&!leaving)||event.defaultPrevented||event.button!==0||
     event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  event.preventDefault();
  if(leaving)return;
  leaving=true;
  const href=event.currentTarget.href;
  // WebKit revokes blob URLs on navigation. Let the current decodes settle,
  // but never make the player wait for a slow download or a WebGL scene.
  let timer;
  try{
   await Promise.race([preparing,new Promise(resolve=>{timer=setTimeout(resolve,250);})]);
  }catch{ /* load() owns the error path. */ }
  finally{clearTimeout(timer);location.assign(href);}
 });
 window.addEventListener("pageshow",event=>{
  if(event.persisted&&leaving)location.reload();
 });
 function gateGraphics(){
  const blocked=!gfx;
  for(const id of ["start","nitro-now","nitro-save","drive","next"])$(id).disabled=blocked||(id==="start"&&busy);
  for(const b of $("responses").querySelectorAll("button"))b.disabled=blocked||r?.phase==="feedback";
 }
 function message(text) {fill("save-error",text);shown("save-error",!!text);}
 let trackStatus="",trackCooldown=false,canUpgrade=false;
 function gateTrack(){
  $("track-upgrade").disabled=busy||trackCooldown||!canUpgrade;
 }
 function trackCard(host){
  shown("track-card",false);
  if(!host)return;
  const offer=MestoDraha.quote(K5Save.raw()),words=MestoDraha.text(K5Save.uiLocale());
  if(!offer&&!trackStatus)return;
  const card=$("track-card"),button=$("track-upgrade");
  if(host==="ready")$("start").after(card);
  else $(host).append(card);
  shown("track-card",true);shown("track-upgrade",!!offer);
  fill("track-message",trackStatus);shown("track-message",!!trackStatus);
  if(!offer)return;
  fill("track-title",words.title+" · L"+(offer.level+1));
  fill("track-detail",words.steps+" "+offer.done+"/"+offer.steps+(offer.ready?" · "+words.price(offer):" →"));
  canUpgrade=!offer.ready||offer.affordable;
  gateTrack();
  button.onclick=async()=>{
   if(busy||button.disabled)return;
   if(!offer.ready){location.replace("../hra/index.html?draha=preteky");return;}
   busy=true;gateTrack();$("start").disabled=true;
   try{
    const result=await K5Save.buyTrack(offer).catch(()=>({reason:"storage"}));
    if(result.reason==="profile-changed"){noGo("profile-changed");return;}
    trackStatus=result.ok?words.success(offer.level+1):result.reason==="storage"?t("storage"):words.error;
    // A double tap on a completed tier must not buy the next one.
    trackCooldown=true;
    setTimeout(()=>{trackCooldown=false;gateTrack();},1000);
    await refresh();
   }finally{
    busy=false;gateTrack();
    if(!bad&&!r)$("start").disabled=!gfx;
   }
  };
 }
 function noGo(reason){
  if(!reason)return;
  loading++;bad=reason;shown("race-progress",false);cancelAnimationFrame(frame);frame=0;animation=null;
  if(gfx){gfx.dispose();gfx=null;gfxKey="";}motion=null;
  shown("race-layout",false);shown("notice",true);
  fill("notice-copy",t(reason)||t("invalid"));
  shown("clear",!["day-locked","profile-changed"].includes(reason)&&K5Race.canClear(K5Save.get(K5Save.RACE)));
  trackCard(["day-locked","no-pick","bad-pick","sold"].includes(reason)?"notice":null);
  $("notice-title").focus({preventScroll:true});
  document.body.dataset.k5State="blocked";document.body.dataset.k5Reason=reason;
 }
 function leaderboard(stage,tot,lock){
  const id=r?.id??access.id;
  const who=[t("you")+" · "+K7Text.car(id)+" S"+stage,...K5Race.opponents(stage,id,r).map(o=>o.role?t(o.role):K7Text.car(o.id)+" S"+o.tier)];
  const order=tot.map((t,i)=>({t,i})).sort((a,b)=>a.t-b.t||a.i-b.i);
  $("rank").replaceChildren(...order.map(({i,t})=>{
   const cell=el("div");cell.className="rank-cell";cell.dataset.car=i;cell.dataset.number=i+1;cell.style.setProperty("--dot",["#ff6441","#59d9ff","#ffdf61","#dba1ff"][i]);cell.dataset.own=String(i===0);cell.setAttribute("role","listitem");
   const shared=tot.filter(x=>x===t).length>1;
   cell.append(el("span",(lock?RaceK3.rank(tot,i)+". ":"")+who[i]+(lock&&shared?" =":"")),el("b",lock?fmt(t):""));
   return cell;
  }));
 }
 function staticPose(){
  if(!gfx||bad)return;
  const checkpoint=r?r.index+Number(["between","finish"].includes(r.phase)):0;
  const totals=r?K5Race.totals(r,checkpoint).total:[0,0,0,0];
  RacePanel.update(motion.stopping(checkpoint,totals),checkpoint?totals:null);
  gfx.paint(motion.stopping(checkpoint,totals),checkpoint,false,null,0,totals[0]);
 }
 async function load(info){
  if(leaving)return;
  const key=[info.id,info.stage,info.paint,info.trackLevel].join("/");
  if(gfxKey===key&&gfx){beginMotion();return;}
  if(gfx){gfx.dispose();gfx=null;}
  const stamp=++loading;gfxKey=key;
  let work;
  fill("graphic-status",t("loading"));gateGraphics();
  try{
   const rivals=K5Race.opponents(info.stage,info.id),path=K5Motion.create([info.id,...rivals.map(v=>v.id)],[info.stage,...rivals.map(v=>v.tier)]);
   work=K5View.build(info,rivals,path,()=>leaving);
   preparing=work;
   const next=await work;
   if(!next)return;
   if(stamp!==loading){next.dispose();return;}
   gfx=next;motion=path;fill("graphic-status","");gateGraphics();
   staticPose();if(r?.phase==="drive")beginMotion();else if(r?.phase==="finish"&&r.award)gfx.celebrate?.(r.token,true);
   document.body.dataset.k5Ready="true";
  }catch(e){if(stamp===loading&&!leaving){fill("graphic-status",t("graphics"));document.body.dataset.k5Ready="false";console.error(e);}}
  finally{if(preparing===work)preparing=null;}
 }
 function showQuestion(){
  globalThis.MestoHlas?.stop();
  const q=K5Race.qFor(r),feedback=r.phase==="feedback",current=K5Race.totals(r).current;
  fill("counter",t("question",{n:r.index+1}));fill("subject",q.subjectLabel);fill("prompt",q.prompt);
  const ttsEl=$("race-tts");
  if(ttsEl&&globalThis.MestoHlas?.makeButtons){
   const btns=feedback
    ?(!current.yes&&((q.why||restoredWhy[q.id])||"")?globalThis.MestoHlas.makeButtons({why:q.why||restoredWhy[q.id],langCode:r.lang,uiCode:r.lang}):[])
    :globalThis.MestoHlas.makeButtons({text:q.prompt,options:q.options,langCode:r.lang,uiCode:r.lang,subject:q.subject});
   ttsEl.replaceChildren(...btns);ttsEl.hidden=!btns.length;
  }
  const diagEl=$("race-diagram");
  if(diagEl){
   const diag=!feedback&&globalThis.MestoDiagramy?.create?globalThis.MestoDiagramy.create(q.id,q.prompt,q.subject):null;
   diagEl.replaceChildren(...(diag?[diag]:[]));diagEl.hidden=!diag;
  }
  shown("responses",!feedback);$("responses").classList.toggle("long",q.options.some(v=>v.length>24));
  $("responses").replaceChildren(...(feedback?[]:q.options).map((o,n)=>{
   const b=el("button",o);b.type="button";b.disabled=feedback||!gfx;
   b.onclick=()=>act("answer",n);return b;
  }));
  shown("answer-feedback",feedback);shown("nitro",feedback&&current.charge);shown("drive",feedback&&!current.charge);shown("nitro-info",feedback&&current.charge);
  if(feedback){
   $("answer-feedback").classList.toggle("wrong",!current.yes);
   fill("verdict",current.yes?t("correct"):t("solution",{answer:q.options[q.correctIndex]}));
   const explain=text=>{fill("why",text||"");shown("why",!current.yes&&!!text);};
   explain(q.why||restoredWhy[q.id]);
   fill("effect",t(current.yes?"good":"bad"));
   const part=RaceK3.parts[r.index];
   fill("nitro-info",t("boost",{time:fmt(part.boost)})+(r.index===9?" "+t("expiry"):""));
   $("verdict").focus({preventScroll:true});
  }else {
   $("prompt").focus({preventScroll:true});
   $("responses").inert=true;
   confirmDisplay(r);
  }
 }
 let confirming=null;
 async function confirmDisplay(round){
  if(document.hidden||round?.phase!=="question"||confirming===round)return;
  confirming=round;
  try{
   for(let retry=0;retry<3&&!document.hidden&&r===round;retry++){
    const revision=K5Save.raw()?.revizia;
    const ack=await K5Race.request("shown",{token:round.token,seq:round.seq,revision});
    if(r!==round)return;
    if(ack.ok){$("responses").inert=false;return;}
    if(ack.reason!=="stale"){noGo(ack.reason);return;}
    const latest=K5Save.get(K5Save.RACE);
    if(latest?.token!==round.token||latest.seq!==round.seq){await refresh();return;}
   }
   if(!document.hidden&&r===round)noGo("storage");
  }finally{if(confirming===round)confirming=null;}
 }
 document.addEventListener("visibilitychange",()=>{
  if(!document.hidden&&!bad&&r?.phase==="question"&&$("responses").inert)confirmDisplay(r);
 });
 function render(){
  bad="";shown("notice",false);shown("race-layout",true);
  const level=access.trackLevel;
  $("view").dataset.level=level;
  fill("camera-title",t("track",{level}));
  shown("race-progress",true);
  fill("race-progress","L"+level+(r?" · "+(r.index+1)+" / 10":""));
  for(const id of ["ready","question","travel","finish"])shown(id,false);
  message("");
  if(r&&r.phase!=="finish")trackStatus="";
  trackCard(!r?"ready":r.phase==="finish"?"finish":null);
  RacePanel.status(r);
  document.body.dataset.k5State=r?.phase??"ready";delete document.body.dataset.k5Reason;
  if(!r){
   fill("profile-caption",K7Text.car(access.id)+" S"+access.stage+" · "+MestoJazyky[access.lang].rocnik+" "+String(access.grade));
   fill("track-reward",t("trackReward",{amount:K8Pohar.rewardFor(level)}));
   shown("ready",true);fill("race-status",t("standing"));
   leaderboard(access.stage,[0,0,0,0],false);staticPose();$("start").disabled=!gfx||busy;return;
  }
  const time=K5Race.totals(r),tot=r.phase==="drive"?K5Race.totals(r,r.index).total:time.total;
  leaderboard(r.stage,tot,r.index>0||r.history.length>0&&r.phase!=="drive");
  fill("race-status",t(r.phase==="drive"?"driving":r.phase==="finish"?"finished":"standing"));
  if(r.phase==="question"||r.phase==="feedback"){shown("question",true);showQuestion();staticPose();return;}
  if(r.phase==="drive"||r.phase==="between"){
   shown("travel",true);shown("next",false);fill("travel-heading",t("leg",{n:r.index+1}));
   const leg=time.legs.at(-1);
   fill("travel-copy",r.phase==="drive"?t(leg.use?"nitroOn":"driving"):t(leg.use?"elapsedBoost":"elapsed",{time:fmt(leg.duration[0])})+" "+t("position",{rank:RaceK3.rank(tot,0)}));
   if(r.phase==="drive")beginMotion();else{
    staticPose();
    shown("next",true);$("next").focus({preventScroll:true});
   }
   return;
  }
  shown("finish",true);staticPose();
  if(r.token&&lastFinishToken!==r.token){lastFinishToken=r.token;sound.sfx?.("finish");}
  const rank=RaceK3.rank(tot,0),tie=tot.slice(1).some(t=>t===tot[0]);
  fill("finish-heading",t(tie?"tie":rank===1?"win":"place",{rank}));
  fill("finish-copy",t("result",{correct:time.correct,car:K7Text.car(r.id),stage:r.stage,time:fmt(tot[0])}));
  fill("finish-rivals",rank>1?t("gap",{gap:fmt(tot[0]-Math.min(...tot))}):"");
  if(r.award)gfx?.celebrate?.(r.token,reduced.matches);
  const lock=K5Save.cupStatus().locked;
  const awarded=r.award>0;
  shown("daily-trophy",awarded);
  const receipt=awarded?t("cupAward",{amount:r.award}):t("cupNoAward");
  fill("cup-receipt",receipt+(awarded&&lock?" "+t("day-locked"):""));
  shown("again",!lock);shown("finish-garage",lock);
  $("finish-heading").focus({preventScroll:true});
 }
 function beginMotion(){
  if(!gfx||!r||r.phase!=="drive"||frame||animation?.seq===r.seq)return;
  const snapshot=r,prior=K5Race.totals(r,r.index).total,today=K5Race.totals(r).total,ix=r.index;
  const until=motion.duration(ix,prior,today);
  const duration=reduced.matches?650:until;
  let zero=null;
  animation={seq:r.seq};
  const nitro=K5Race.totals(snapshot).legs[ix]?.use===true;
  function frameStep(now){
   if(bad||snapshot!==r)return;
   if(zero===null)zero=now;
   if(now-zero<duration&&(reduced.matches||gfx.available?.()===false)){
     frame=requestAnimationFrame(frameStep);return;
   }
   const progress=Math.min(1,(now-zero)/duration);
   // Use a smooth change of pace inside the same 4–7 second presentation.
   // Nitro pushes the car ahead earlier. Mistakes take longer to accelerate.
   const dynamic=reduced.matches ? 0 : nitro ? .65 : today[0]-prior[0]>RaceK3.parts[ix].t ? -.44 : .12;
   const clock=(progress+dynamic*progress*(1-progress))*until;

   const poses=motion.stage(ix,prior,today,clock);
   // Once the field is aligned with the line, compare noses, not model
   // origins. The lane plan is fixed here, including any shared positions.
   const finishing=ix===9&&clock>=until*.68;
   RacePanel.update(poses,finishing||progress===1?today:null);
   gfx.paint(poses,ix,true,nitro?progress:null,progress,Math.round(prior[0]+progress*(today[0]-prior[0])));
   if(clock<until){frame=requestAnimationFrame(frameStep);return;}
   frame=0;act("settle");
  }
  frame=requestAnimationFrame(frameStep);
 }
 // The old fixed pack is consulted only to read a pre-catalogue v7 round.
 // New games use the selected scope from the shared catalogue exclusively.
 let legacy;
 function resumeLegacy(){
   const script=src=>new Promise((resolve,reject)=>{
     const node=document.createElement('script');node.src=src;node.onload=resolve;node.onerror=reject;document.head.append(node);
   });
   return legacy??=script('otazky-vsetky.js?v=sk-20261211').then(()=>script('k7-vyber-otazok.js?v=k9-denny-pohar-rc1'));
 }
 async function refresh(){
  K7Text.init(K5Save.uiLocale());
  let old=K5Save.get(K5Save.RACE);
  if(old?.schema===4&&typeof K7Questions==='undefined'){
   try{await resumeLegacy();}catch{noGo("bank");return;}
  }
  // Re-entry with a new selection must not erase the previous result.
  // Rounds saved before track upgrades have an effective level of L1.
  if(old&&!K5Race.valid(old)){noGo("invalid");return;}
  if(old?.phase==="finish"){
   const current=K5Save.access();
   if(current.ok&&(old.finishedDay!==K5Save.cupStatus().day||
     current.trackLevel!==K8Pohar.roundLevel(old)||
     ["id","lot","lang","grade","stage","paint"].some(key=>current[key]!==old[key])))old=null;
  }
  if(old){
   const q=K5Save.access(K5Save.get(K5Save.PICK),old);
   if(!q.ok){
    noGo(old.phase==="finish"&&K5Save.cupStatus().locked?"day-locked":q.reason);
    return;
   }
   if(r?.token===old.token&&r?.seq===old.seq&&!bad){
    if(r.phase==="finish")render();
    return;
   }
   if(old.phase!=="finish"&&restoredToken!==old.token){
    const cards=old.questionIds.map((_,i)=>K5Race.qFor(old,i));
    if(cards.some(card=>!card.why?.trim())){
     try{
      const {explanations}=await import('../hra/js/sport-riesenia.mjs?v=vlna-a-20261230-1');
      const reasons=await explanations(cards,null,'k7');
      if(!reasons){noGo("bank");return;}
      const latest=K5Save.get(K5Save.RACE);
      if(latest?.token!==old.token||latest.seq!==old.seq)return;
      restoredWhy=reasons;
     }catch{noGo("bank");return;}
    }
    restoredToken=old.token;
   }
   if(frame){cancelAnimationFrame(frame);frame=0;}
   if(old.phase==="drive")animation=null;
   r=old;access=q;render();await load(q);return;
  }
  const q=K5Save.access();if(!q.ok){noGo(q.reason);return;}
  if(frame){cancelAnimationFrame(frame);frame=0;}
  animation=null;r=null;access=q;render();await load(q);
 }
 async function act(action,value=null){
  if(busy)return;
  if(!gfx&&action!=="end")return;
  globalThis.MestoHlas?.stop();
  busy=true;gateTrack();
  if(action==="drive"&&r?.index===9)gfx?.enableSound?.();
  if(action==="new"){$("start").disabled=true;$("start").setAttribute("aria-busy","true");}
  try{
   const current=action==="end"?(r??K5Save.get(K5Save.RACE)):r;
   const result=await K5Race.request(action,current,value);
   if(result.ok&&action==="answer")sound.answer(value===K5Race.qFor(current).correctIndex);
   if(result.ok&&action==="new")sound.sfx?.("raceStart");
   if(result.ok&&action==="drive")sound.sfx?.(value?"nitro":"engine");
   if(result.ok||result.reason==="stale"||result.reason==="resume"){await refresh();return;}
   if(action==="new"&&(result.reason==="bank"||result.reason==="coverage")){message(t(result.reason));return;}
   if(result.reason==="storage"){message(t("storage"));if(action==="next"){shown("next",true);$("next").focus({preventScroll:true});}return;}
   noGo(result.reason);
  }finally{
   busy=false;gateTrack();
   if(action==="new")$("start").removeAttribute("aria-busy");
   // Ending a round often reuses the loaded scene. No load callback
   // remains to unlock Start after the busy flag is cleared.
   if(!bad&&!r)$("start").disabled=!gfx;
  }
 }
 window.addEventListener("pagehide",()=>globalThis.MestoHlas?.stop());
 $("start").onclick=()=>act("new");$("nitro-now").onclick=()=>act("drive",true);$("nitro-save").onclick=()=>act("drive",false);
 $("drive").onclick=()=>act("drive",false);$("next").onclick=()=>act("next");$("again").onclick=()=>act("end");
 $("clear").onclick=()=>{if(confirm(t("quit")))act("end");};
 window.addEventListener("storage",e=>{
  if(e.key==="mestecko-vedomosti-profily"||[K5Save.RACE,K5Save.PICK,K5Save.PROFILE].includes(e.key)){
   if(!K5Save.profileMatches())noGo("profile-changed");
   else if(e.key!=="mestecko-vedomosti-profily")refresh();
  }
 });
 let checkpoint=null;
 setInterval(()=>{
  const d=K5Save.cupStatus().day;
  if(checkpoint!==null&&d!==checkpoint&&(bad==="day-locked"||r?.phase==="finish"))refresh();
  checkpoint=d??null;
 },1000);
 if(!K5Save.platform())noGo("storage");else refresh();
})();
