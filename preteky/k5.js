"use strict";
(()=>{
 const $=id=>document.getElementById(id);
 const shown=(id,value)=>($(id).hidden=!value);
 const fill=(id,text)=>($(id).textContent=text);
 const el=(tag,txt)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;return a;};
 const fmt=K7Text.time,t=K7Text.t;
 K7Text.init(K5Save.uiLocale());
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 let r=null,access=null,gfx=null,motion=null,gfxKey="",loading=0,busy=false,frame=0,animation=null,bad="",nextTimer=0;
 function gateGraphics(){
  const blocked=!gfx;
  for(const id of ["start","nitro-now","nitro-save","drive","next"])$(id).disabled=blocked||(id==="start"&&busy);
  for(const b of $("responses").querySelectorAll("button"))b.disabled=blocked||r?.phase==="feedback";
 }
 function message(text) {fill("save-error",text);shown("save-error",!!text);}
 function noGo(reason){
  if(!reason)return;
  loading++;bad=reason;clearTimeout(nextTimer);shown("race-progress",false);cancelAnimationFrame(frame);frame=0;animation=null;
  if(gfx){gfx.dispose();gfx=null;gfxKey="";}motion=null;
  shown("race-layout",false);shown("notice",true);
  fill("notice-copy",t(reason)||t("invalid"));
  shown("clear",reason!=="day-locked"&&K5Race.canClear(K5Save.get(K5Save.RACE)));
  $("notice-title").focus({preventScroll:true});
  document.body.dataset.k5State="blocked";document.body.dataset.k5Reason=reason;
 }
 function leaderboard(stage,tot,lock){
  const id=r?.id??access.id;
  const who=[t("you")+" · "+K7Text.car(id)+" S"+stage,...K5Race.opponents(stage,id).map(o=>K7Text.car(o.id)+" S"+o.tier)];
  const order=tot.map((t,i)=>({t,i})).sort((a,b)=>a.t-b.t||a.i-b.i);
  $("rank").replaceChildren(...order.map(({i,t})=>{
   const cell=el("div");cell.className="rank-cell";cell.dataset.own=String(i===0);cell.setAttribute("role","listitem");
   const shared=tot.filter(x=>x===t).length>1;
   cell.append(el("span",(lock?RaceK3.rank(tot,i)+". ":"")+who[i]+(lock&&shared?" =":"")),el("b",lock?fmt(t):""));
   return cell;
  }));
 }
 function staticPose(){
  if(!gfx||bad)return;
  if(!r)gfx.paint(motion.stopping(0,[0,0,0,0]),0,false);
  else if(r.phase==="between"||r.phase==="finish")gfx.paint(motion.stopping(r.index+1,K5Race.totals(r).total),r.index+1,false);
  else gfx.paint(motion.stopping(r.index,K5Race.totals(r,r.index).total),r.index,false);
 }
 async function load(info){
  const key=[info.id,info.stage,info.paint,info.trackLevel].join("/");
  if(gfxKey===key&&gfx){staticPose();beginMotion();return;}
  if(gfx){gfx.dispose();gfx=null;}
  const stamp=++loading;gfxKey=key;
  fill("graphic-status",t("loading"));gateGraphics();
  try{
   const rivals=K5Race.opponents(info.stage,info.id),path=K5Motion.create([info.id,...rivals.map(v=>v.id)],[info.stage,...rivals.map(v=>v.tier)]);
   const next=await K5View.build(info,rivals,path);
   if(stamp!==loading){next.dispose();return;}
   gfx=next;motion=path;fill("graphic-status","");gateGraphics();
   staticPose();if(r?.phase==="drive")beginMotion();
   document.body.dataset.k5Ready="true";
  }catch(e){if(stamp===loading){fill("graphic-status",t("graphics"));document.body.dataset.k5Ready="false";console.error(e);}}
 }
 function showQuestion(){
  const q=K5Race.qFor(r),feedback=r.phase==="feedback",current=K5Race.totals(r).current;
  fill("counter",t("question",{n:r.index+1}));fill("subject",q.subjectLabel);fill("prompt",q.prompt);
  shown("responses",!feedback);
  $("responses").replaceChildren(...(feedback?[]:q.options).map((o,n)=>{
   const b=el("button",o);b.type="button";b.disabled=feedback||!gfx;
   b.onclick=()=>act("answer",n);return b;
  }));
  shown("answer-feedback",feedback);shown("nitro",feedback&&current.charge);shown("drive",feedback&&!current.charge);shown("nitro-info",feedback&&current.charge);
  if(feedback){
   $("answer-feedback").classList.toggle("wrong",!current.yes);
   fill("verdict",current.yes?t("correct"):t("solution",{answer:q.options[q.correctIndex]}));
   fill("effect",t(current.yes?"good":"bad"));
   const part=RaceK3.parts[r.index];
   fill("nitro-info",t("boost",{time:fmt(part.boost)})+(r.index===9?" "+t("expiry"):""));
   $("verdict").focus({preventScroll:true});
  }else $("prompt").focus({preventScroll:true});
 }
 function render(){
  clearTimeout(nextTimer);bad="";shown("notice",false);shown("race-layout",true);
  const level=access.trackLevel;
  fill("camera-title",t("track",{level}));
  shown("race-progress",true);
  fill("race-progress","L"+level+(r?" · "+(r.index+1)+" / 10":""));
  for(const id of ["ready","question","travel","finish"])shown(id,false);
  message("");
  document.body.dataset.k5State=r?.phase??"ready";delete document.body.dataset.k5Reason;
  if(!r){
   fill("profile-caption",K7Text.car(access.id)+" S"+access.stage+" · "+MestoJazyky[access.lang].rocnik+" "+String(access.grade));
   fill("track-reward",t("trackReward",{amount:K8Pohar.rewardFor(level)}));
   shown("ready",true);fill("race-status",t("standing"));
   leaderboard(access.stage,[0,0,0,0],false);staticPose();$("start").disabled=!gfx||busy;return;
  }
  const time=K5Race.totals(r),tot=r.phase==="drive"?K5Race.totals(r,r.index).total:time.total;
  leaderboard(r.stage,tot,true);
  fill("race-status",t(r.phase==="drive"?"driving":r.phase==="finish"?"finished":"standing"));
  if(r.phase==="question"||r.phase==="feedback"){shown("question",true);showQuestion();staticPose();return;}
  if(r.phase==="drive"||r.phase==="between"){
   shown("travel",true);shown("next",false);fill("travel-heading",t("leg",{n:r.index+1}));
   const leg=time.legs.at(-1),part=RaceK3.parts[r.index];
   fill("travel-copy",r.phase==="drive"?t(leg.use?"nitroOn":"driving"):t(leg.use?"elapsedBoost":"elapsed",{time:fmt(leg.duration[0])})+" "+t("position",{rank:RaceK3.rank(tot,0)}));
   if(r.phase==="drive")beginMotion();else{
    staticPose();
    const ticket=r;
    nextTimer=setTimeout(()=>{if(r===ticket&&!bad)act("next");},520);
   }
   return;
  }
  shown("finish",true);staticPose();
  const rank=RaceK3.rank(tot,0),tie=tot.slice(1).some(t=>t===tot[0]);
  fill("finish-heading",t(tie?"tie":rank===1?"win":"place",{rank}));
  fill("finish-copy",t("result",{correct:time.correct,car:K7Text.car(r.id),stage:r.stage,time:fmt(tot[0])}));
  fill("finish-rivals",t("cupRivals"));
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
  const duration=reduced.matches?360:1900+(ix===9?450:0);
  let zero=null;
  animation={seq:r.seq,clock:0,finish:ix===9?motion.crossings(today):null,crossed:[],until};
  const markTime=Math.min(...prior), nitro=K5Race.totals(snapshot).legs[ix]?.use===true;
  function frameStep(now){
   if(bad||snapshot!==r)return;
   if(zero===null)zero=now;
   const progress=Math.min(1,(now-zero)/duration),clock=progress*until;
   animation.clock=clock;
   if(ix===9)animation.crossed=animation.finish.filter(x=>x.t<=clock+markTime);
   gfx.paint(motion.stage(ix,prior,today,clock),ix,true,nitro?progress:null);
   if(clock<until){frame=requestAnimationFrame(frameStep);return;}
   frame=0;act("settle");
  }
  frame=requestAnimationFrame(frameStep);
 }
 async function refresh(){
  K7Text.init(K5Save.uiLocale());
  const old=K5Save.get(K5Save.RACE);
  // Legacy unfinished rounds fall through to Ready without a write or an automatic start.
  if(old&&!K5Race.retiredRound(old)){
   const q=K5Save.access(K5Save.get(K5Save.PICK),old);
   if(!q.ok){noGo(q.reason);return;}
   if(!K5Race.valid(old)){noGo("invalid");return;}
   if(r?.token===old.token&&r?.seq===old.seq&&!bad){
    if(r.phase==="finish")render();
    return;
   }
   if(frame){cancelAnimationFrame(frame);frame=0;}
   if(old.phase==="drive")animation=null;
   r=old;access=q;render();await load(q);return;
  }
  const q=K5Save.access();if(!q.ok){noGo(q.reason);return;}
  if(frame){cancelAnimationFrame(frame);frame=0;}
  r=null;access=q;render();await load(q);
 }
 async function act(action,value=null){
  if(busy)return;
  if(!gfx&&action!=="end")return;
  busy=true;
  if(action==="new"){$("start").disabled=true;$("start").setAttribute("aria-busy","true");}
  try{
   const current=action==="end"?(r??K5Save.get(K5Save.RACE)):r;
   const result=await K5Race.request(action,current,value);
   if(result.ok||result.reason==="stale"||result.reason==="resume"){await refresh();return;}
   if(action==="new"&&(result.reason==="bank"||result.reason==="coverage")){message(t(result.reason));return;}
   if(result.reason==="storage"){message(t("storage"));if(action==="next"){shown("next",true);$("next").focus({preventScroll:true});}return;}
   noGo(result.reason);
  }finally{
   busy=false;
   if(action==="new"){$("start").removeAttribute("aria-busy");if(!bad&&!r)$("start").disabled=!gfx;}
  }
 }
 $("start").onclick=()=>act("new");$("nitro-now").onclick=()=>act("drive",true);$("nitro-save").onclick=()=>act("drive",false);
 $("drive").onclick=()=>act("drive",false);$("next").onclick=()=>act("next");$("again").onclick=()=>act("end");
 $("clear").onclick=()=>{if(confirm(t("quit")))act("end");};
 window.addEventListener("storage",e=>{if([K5Save.RACE,K5Save.PICK,K5Save.PROFILE].includes(e.key))refresh();});
 let checkpoint=null;
 setInterval(()=>{
  const d=K5Save.cupStatus().day;
  if(checkpoint!==null&&d!==checkpoint&&(bad==="day-locked"||r?.phase==="finish"))refresh();
  checkpoint=d??null;
 },1000);
 if(!K5Save.platform())noGo("storage");else refresh();
})();
