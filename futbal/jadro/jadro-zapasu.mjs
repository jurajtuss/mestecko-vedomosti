/* Čistá pracovná logika zápasu, bez časovačov, I/O a väzby na živú hru. */
export const VERSION=1;
export const PITCH=Object.freeze({length:38,width:22,goalWidth:3,goalHeight:2});
const HALF=60_000, STEP=1_000, FULL=2*HALF, TIRED=460;
const SIDES=['home','away'], ROLES=['keeper','defense','midfield','attack'];
const SHAPES=new Set(['2-1-1','1-2-1','1-1-2']);
const LANG=new Set(['sk','en','de','ru','zh-Hans','ja','hi']);
const PHASE=new Set(['play','choice','question','feedback','finished']);
const other=s=>s==='home'?'away':'home', dir=s=>s==='home'?1:-1;
const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const word=(x,n=120)=>typeof x==='string'&&x.length<=n&&x.trim().length>0;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const copy=x=>JSON.parse(JSON.stringify(x));
const check=(ok,message)=>{if(!ok) throw new TypeError(message);};
const profile=(grade,locale)=>integer(grade,1,9)&&LANG.has(locale);

export function formationFor(on) {
  if(!Array.isArray(on)||on.length!==5||on.some(p=>!p||!ROLES.includes(p.role))
    ||new Set(on.map(p=>p.id)).size!==5||on.filter(p=>p.role==='keeper').length!==1)return null;
  const shape=ROLES.slice(1).map(role=>on.filter(p=>p.role===role).length).join('-');
  return SHAPES.has(shape)?shape:null;
}
function player(p) {
  check(p&&word(p.id,80)&&ROLES.includes(p.role)
    &&[p.stamina,p.passing,p.shot].every(n=>integer(n,1,5))
    &&(p.role!=='keeper'||integer(p.reflex,1,5)),'Invalid player');
  return {id:p.id,role:p.role,stamina:p.stamina,passing:p.passing,shot:p.shot,
    ...(p.role==='keeper'?{reflex:p.reflex}:{})};
}
function team(t,side) {
  check(t&&Array.isArray(t.on)&&Array.isArray(t.bench)&&word(t.kit,40),'Invalid team');
  const on=t.on.map(player), bench=t.bench.map(player), shape=formationFor(on);
  check(shape&&new Set([...on,...bench].map(p=>p.id)).size===on.length+bench.length,'Invalid lineup');
  check(side==='away'?bench.length===0:bench.length===2&&bench.some(p=>p.role==='attack')&&bench.some(p=>p.role==='defense'),
    'Home needs unused attack and defense substitutes; away bench is outside scope');
  return {on,bench,shape,kit:t.kit,withdrawn:[]};
}

function fingerprint(items) {
  const canonical=JSON.stringify(items);
  let stamp=2166136261;
  for(let i=0;i<canonical.length;i++)stamp=Math.imul(stamp^canonical.charCodeAt(i),16777619)>>>0;
  return stamp;
}
function reservePin(feed){return feed.reserveId===undefined?{}:{reserveId:feed.reserveId,reserveStamp:feed.reserveStamp};}
export function prepareFeed({id,grade,locale,questions,reserveId,reserveQuestions=[]}={}) {
  check(word(id)&&profile(grade,locale)&&Array.isArray(questions)&&questions.length>0,'Invalid feed');
  check(Array.isArray(reserveQuestions)&&(reserveQuestions.length?word(reserveId):reserveId===undefined),'Invalid reserve feed');
  const ids=new Set(), prompts=new Set();
  const promptKey=s=>s.normalize('NFKC').trim().replace(/\s+/gu,' ');
  const clean=q=>{
    check(q&&word(q.id)&&!ids.has(q.id)&&q.grade===grade&&q.locale===locale&&word(q.subject)
      &&word(q.prompt,4000)&&Array.isArray(q.options)&&q.options.length===4
      &&q.options.every(x=>word(x,800))&&new Set(q.options.map(x=>x.trim())).size===4
      &&integer(q.correctIndex,0,3),'Invalid or out-of-profile question');
    const key=promptKey(q.prompt);check(!prompts.has(key),'Duplicate question prompt');
    ids.add(q.id);prompts.add(key);
    return Object.freeze({id:q.id,grade,locale,subject:q.subject,prompt:q.prompt,
      options:Object.freeze(q.options.slice()),correctIndex:q.correctIndex});
  };
  const items=Object.freeze(questions.map(clean)), reserveItems=Object.freeze(reserveQuestions.map(clean));
  check(new Set(items.map(q=>q.subject)).size>=2,'Feed must contain a mix of subjects');
  if(reserveItems.length)check(reserveItems.length>=FULL/STEP&&new Set(reserveItems.map(q=>q.subject)).size>=2,'Reserve feed too short or unmixed');
  return Object.freeze({id,grade,locale,stamp:fingerprint(items),items,reserveItems,
    ...(reserveItems.length?{reserveId,reserveStamp:fingerprint(reserveItems)}:{})});
}
function exactFeed(s,f) {
  return f&&s?.feed&&f.id===s.feed.id&&f.stamp===s.feed.stamp&&f.grade===s.grade
    &&f.locale===s.locale&&Array.isArray(f.items)
    &&(s.feed.reserveId===undefined&&s.feed.reserveStamp===undefined ||
      s.feed.reserveId===f.reserveId&&s.feed.reserveStamp===f.reserveStamp&&Array.isArray(f.reserveItems));
}
function random(s) {
  let x=s.rng; x^=x<<13; x^=x>>>17; x^=x<<5; s.rng=x>>>0;
  return s.rng/4294967296;
}
const keeper=t=>t.on.find(p=>p.role==='keeper');
const middle=t=>t.on.find(p=>p.role==='midfield');
function put(s,side,holder,x,y) {s.ball={side,holder,x,y};}
function event(s,type,data={}) {s.events.push({id:++s.eventSerial,ms:s.elapsedMs,type,...data});}

export function createMatch({roundId,seed,grade,locale,stadiumLevel,home,away}={},feed) {
  check(word(roundId)&&integer(seed,1,0xffffffff)&&profile(grade,locale)&&integer(stadiumLevel,1,5),'Invalid match');
  check(exactFeed({grade,locale,feed},feed)&&integer(feed.stamp,0,0xffffffff),'Prepare the exact grade/locale feed');
  const teams={home:team(home,'home'),away:team(away,'away')};
  check(teams.home.kit!==teams.away.kit,'Provide contrasting different kit IDs');
  const s={version:VERSION,roundId,revision:0,seed,rng:seed,grade,locale,stadiumLevel,
    feed:{id:feed.id,stamp:feed.stamp,...reservePin(feed)},teams,phase:'play',elapsedMs:0,half:1,nextBeat:STEP,
    score:{home:0,away:0},fatigue:{},ball:null,restart:null,effect:null,pending:null,
    promptSerial:0,lastResolved:null,usedQuestions:[],lastSubject:null,lastPromptMs:null,eventSerial:0,events:[],result:null};
  for(const side of SIDES)s.fatigue[side]=Object.fromEntries([...teams[side].on,...teams[side].bench].map(p=>[p.id,0]));
  s.firstKickoff=random(s)<.5?'home':'away';
  kickOff(s,s.firstKickoff);
  return s;
}
function kickOff(s,side) {
  put(s,side,middle(s.teams[side]).id,0,0); event(s,'kickoff',{side});
}
function goal(s,side,shooter,method) {
  s.score[side]++;
  event(s,'goal',{side,shooter,method,score:{...s.score}});
  s.restart={kind:'kickoff',side:other(side),x:0,y:0};
  put(s,other(side),null,0,0);
}
function tire(s) {
  for(const side of SIDES)for(const p of s.teams[side].on) {
    const load=(p.role==='keeper'?4:15)-2*p.stamina+(p.id===s.ball.holder&&side===s.ball.side?2:0);
    s.fatigue[side][p.id]=clamp(s.fatigue[side][p.id]+Math.max(load,1),0,1000);
  }
}
function substituteProposal(s) {
  const t=s.teams.home;
  return t.on.filter(p=>p.role!=='keeper'&&s.fatigue.home[p.id]>=TIRED).map(p=>({
    out:p.id,tired:s.fatigue.home[p.id],options:t.bench.map(b=>({id:b.id,role:b.role,
      shape:formationFor(t.on.map(a=>a.id===p.id?b:a))})).filter(o=>o.shape)
  })).filter(p=>p.options.length).sort((a,b)=>b.options.length-a.options.length||b.tired-a.tired
    ||(a.out===b.out?0:a.out<b.out?-1:1))[0]??null;
}
function offer(s,feed) {
  const r=s.restart;
  if(!r)return;
  const homePenalty=r.side==='home'&&r.kind==='penalty';
  if(!homePenalty&&s.lastPromptMs!==null&&s.elapsedMs-s.lastPromptMs<5_000)return;
  const local=homePenalty||(r.side==='home'&&r.kind==='freeKick');
  // Allow substitutions on neutral stoppages (throw-ins, kickoffs, or opponent free kicks outside deep defence).
  const neutralSub=r.kind==='throwIn'||r.kind==='kickoff'||(r.kind==='freeKick'&&r.side==='away'&&r.x>=-10);
  const sub=!local&&neutralSub?substituteProposal(s):null;
  if(!local&&!sub)return;
  const unused=q=>q.grade===s.grade&&q.locale===s.locale&&!s.usedQuestions.includes(q.id);
  const primary=feed.items.filter(unused);
  const lane=primary.length?primary:(feed.reserveItems??[]).filter(unused);
  const others=lane.filter(q=>q.subject!==s.lastSubject), pool=others.length?others:lane;
  if(!pool.length){
    // Leave an exhausted penalty pending. The caller must not persist a
    // partial transition or grant an unearned result.
    if(homePenalty&&feed.reserveId!==undefined)s.noQuestion=true;
    return;
  }
  // Only new kickoffs use the history-aware shuffled order. Consume the same
  // simulation draw as before so question ordering cannot change the play.
  const roll=random(s);
  const question=copy(feed.ordered?lane[0]:pool[Math.floor(roll*pool.length)]);
  s.usedQuestions.push(question.id);s.lastSubject=question.subject;
  const kind=local?r.kind:'substitution';
  // The menu is stored with the question. A pending pre-update kick keeps its original options.
  const options=kind==='freeKick'
    ? (r.x<0 ? [{id:'short'},{id:'long'}] : [{id:'shot'},{id:'cross'}])
    : sub?.options??[];
  const id=s.roundId+':'+(++s.promptSerial);
  s.pending={id,kind,options,outgoing:sub?.out??null,question,choice:null,answer:null};
  s.phase=options.length?'choice':'question'; s.lastPromptMs=s.elapsedMs;
  event(s,'prompt',{promptId:id,kind});
}
function stop(s,feed,kind,side,x,y,challenge=true) {
  s.restart={kind,side,x,y};put(s,side,null,x,y);
  event(s,'stoppage',{kind,side,at:[x,y]});
  if(challenge)offer(s,feed);
}
function pickWeighted(s,list,weights){
  const total=weights.reduce((a,b)=>a+b,0);
  if(total<=0)return list[0];
  let draw=random(s)*total;
  return list.find((_,i)=>(draw-=weights[i])<0)??list.at(-1);
}
function selectForZone(s,side,x,mode='control',exclude=null) {
  const t=s.teams[side], net=dir(side)*x;
  const list=t.on.filter(p=>p.role!=='keeper'&&p.id!==exclude);
  const w=list.map(p=>{
    if(mode==='penalty'||mode==='attackFK'){
      if(p.role==='attack')return 7+p.shot*0.5;
      if(p.role==='midfield')return 2.5+p.passing*0.3;
      return 0;
    }
    if(mode==='ownFK'){
      if(p.role==='defense')return net<=-2?5.5:0;
      if(p.role==='midfield')return 3.5;
      return 0.4;
    }
    if(mode==='defend'){
      if(net<-3)return p.role==='defense'?7.5:p.role==='midfield'?2.2:0;
      if(net<0)return p.role==='defense'?5.5:p.role==='midfield'?4.5:0.4;
      return p.role==='midfield'?4.5:p.role==='attack'?4.5:0;
    }
    if(mode==='throwIn'){
      if(net<-1)return p.role==='defense'?5.5:p.role==='midfield'?3:0;
      if(net<6)return p.role==='midfield'?5:p.role==='attack'?3:0;
      return p.role==='attack'?5.5:p.role==='midfield'?3.5:0;
    }
    if(net<-1)return p.role==='defense'?5:p.role==='midfield'?3:0.4;
    if(net<6)return p.role==='midfield'?5:p.role==='attack'?3:0;
    return p.role==='attack'?6:p.role==='midfield'?3:0;
  });
  return pickWeighted(s,list,w);
}
function pickReceiver(s,side,passer,method) {
  const t=s.teams[side], net=dir(side)*s.ball.x;
  const list=t.on.filter(p=>p.role!=='keeper'&&p.id!==passer.id);
  const w=list.map(p=>{
    if(method==='cross')return p.role==='attack'?7:p.role==='midfield'?2:0;
    if(method==='long')return p.role==='attack'?6:p.role==='midfield'?3:0;
    if(method==='short'){
      if(net<=-5.0)return p.role==='defense'?3.5:p.role==='midfield'?5:0.4;
      return p.role==='midfield'?5.5:p.role==='attack'?2.5:0;
    }
    if(passer.role==='keeper')return p.role==='defense'?6.5:p.role==='midfield'?2.5:0.2;
    if(passer.role==='defense'){
      if(p.role==='defense')return net<-3.5?3.2:1.0;
      if(p.role==='midfield')return 5.5;
      return net>-7?2.0:0.8;
    }
    if(passer.role==='midfield'){
      if(p.role==='attack')return net>-1?6.0:3.5;
      if(p.role==='midfield')return 4.5;
      return net<2.5?1.5:0;
    }
    if(p.role==='attack')return 6.0;
    if(p.role==='midfield')return 5.0;
    return 0;
  });
  return pickWeighted(s,list,w);
}
function receiverLaneZ(team,side,receiver) {
  const d=dir(side);
  const same=team.on.filter(p=>p.role===receiver.role);
  if(same.length===2)return (same[0].id===receiver.id?-5.0:5.0)*d;
  return (receiver.role==='attack'?-1.8:receiver.role==='defense'?1.5:0)*d;
}
function shot(s,side,p,method,boost=0) {
  const b=s.ball, k=keeper(s.teams[other(side)]), d=dir(side), x=b.x*d;
  const targetChance=clamp((x+13)/48-Math.abs(b.y)*.020+boost*.7-s.fatigue[side][p.id]*.00012,.08,.79);
  const saveChance=clamp(.45+k.reflex*.07-p.shot*.052-boost*.24,.12,.83);
  const onTarget=random(s)<targetChance, saved=random(s)<saveChance;
  event(s,'shot',{side,shooter:p.id,from:[b.x,b.y],to:[d*19,onTarget?0:Math.sign(b.y||1)*2.1],onTarget,method});
  if(onTarget&&!saved)goal(s,side,p.id,method);
  else {
    event(s,onTarget?'save':'miss',{side:other(side),keeper:k.id,method});
    put(s,other(side),k.id,d*15,0);
  }
}
function pass(s,feed,side,p,method='openPlay',precise=false) {
  const b=s.ball, d=dir(side), op=other(side), receiver=pickReceiver(s,side,p,method);
  const restart=method==='short'||method==='long';
  const net=b.x*d;
  let x,y;
  if(restart){
    const distance=method==='short'?3+random(s)*1.5:8+random(s)*4;
    x=clamp(b.x+d*distance,-17.9,17.9);
    const laneZ=receiverLaneZ(s.teams[side],side,receiver);
    y=clamp(method==='short'?b.y*0.6+laneZ*0.4+(random(s)-.5)*2.4:laneZ+(random(s)-.5)*3.0,-10.3,10.3);
  } else if(method==='cross'){
    x=clamp(Math.max(net+4.5,11.5)+random(s)*3.0,9.0,16.5)*d;
    y=clamp(b.y*.22+(random(s)-.5)*3.2,-6.2,6.2);
  } else if(method==='throwIn'){
    const dist=2.0+random(s)*2.5;
    const tNet=receiver.role==='defense'?clamp(net+dist*0.5,-14,-1.5):clamp(net+dist,-14,15.5);
    x=tNet*d;
    y=clamp(b.y*0.55+(random(s)-.5)*3.0,-9.2,9.2);
  } else {
    let targetNet;
    if(receiver.role==='defense'){
      targetNet=p.role==='keeper'
        ?clamp(-12.5+random(s)*5.5,-13.5,-5.5)
        :clamp(net+(random(s)-0.35)*4.5,-13.5,-1.8);
    } else if(receiver.role==='midfield'){
      targetNet=p.role==='attack'
        ?clamp(net-1.5-random(s)*3.0,0.5,9.5)
        :clamp(Math.max(net+2.5,-4.5)+random(s)*4.5,-5.5,10.0);
    } else {
      targetNet=p.role==='attack'
        ?clamp(net+1.0+random(s)*3.2,5.0,16.2)
        :clamp(Math.max(net+3.5,4.5)+random(s)*5.0,4.0,16.0);
    }
    x=clamp(targetNet,-17.5,17.5)*d;
    const laneZ=receiverLaneZ(s.teams[side],side,receiver);
    const wideDrift=(random(s)-0.5)*(Math.abs(laneZ)>3.5?5.8:4.4);
    y=laneZ+wideDrift;
    if(Math.abs(y)>9.4&&random(s)<0.35)y=Math.sign(y)*11.1;
  }
  const safety=method==='short'?.10:method==='long'?-.08:0;
  const kept=precise||random(s)<clamp(.74+safety+p.passing*.046-s.fatigue[side][p.id]*.00018,.54,.96);
  event(s,'pass',{side,from:[b.x,b.y],to:[x,clamp(y,-11,11)],passer:p.id,receiver:receiver.id,completed:kept&&Math.abs(y)<11,method});
  if(Math.abs(y)>=11){stop(s,feed,'throwIn',op,x,Math.sign(y)*11);return;}
  if(kept){
    put(s,side,receiver.id,x,y);
    if(precise&&method==='cross')s.effect={side,kind:'preparedCross',until:s.elapsedMs+2*STEP};
  } else {
    const interceptor=selectForZone(s,op,x,'defend');
    put(s,op,interceptor.id,x,y);event(s,'intercept',{side:op,player:interceptor.id,at:[x,y]});
  }
}
function resumePlay(s,feed,r,choice=null,correct=false) {
  const side=r.side, d=dir(side); s.restart=null;
  if(r.kind==='kickoff'){kickOff(s,side);return;}
  const mode=r.kind==='penalty'?'penalty':r.kind==='throwIn'?'throwIn':(r.x*d<0?'ownFK':'attackFK');
  const p=selectForZone(s,side,r.x,mode);put(s,side,p.id,r.x,r.y);
  if(r.kind==='penalty'){
    const k=keeper(s.teams[other(side)]);
    const scored=choice==='answerPenalty'?correct:random(s)<clamp(.65+p.shot*.04-k.reflex*.045,.47,.86);
    event(s,'shot',{side,shooter:p.id,from:[r.x,r.y],to:[19*d,0],onTarget:true,method:'penalty'});
    if(scored)goal(s,side,p.id,'penalty');
    else {event(s,'save',{side:other(side),keeper:k.id,method:'penalty'});put(s,other(side),k.id,d*15,0);}
  } else if(r.kind==='freeKick') {
    const plan=choice??(r.x*d<0 ? (Math.abs(r.y)>5?'short':'long') : Math.abs(r.y)>5?'cross':'shot');
    if(['short','long','cross'].includes(plan))pass(s,feed,side,p,plan,correct);
    else shot(s,side,p,'freeKick',correct ? .17 : 0);
  } else if(r.kind==='throwIn')pass(s,feed,side,p,'throwIn');
}
function beat(s,feed) {
  tire(s);
  if(s.restart){
    if(s.restart.kind==='kickoff'){
      offer(s,feed);
      if(s.phase!=='play')return;
    }
    resumePlay(s,feed,s.restart);return;
  }
  if(s.effect&&s.effect.until<s.elapsedMs)s.effect=null;
  const b=s.ball, side=b.side, op=other(side), d=dir(side), x=b.x*d;
  const p=s.teams[side].on.find(a=>a.id===b.holder)??selectForZone(s,side,b.x), defender=selectForZone(s,op,b.x,'defend');
  const fx=s.effect, cross=fx?.side===side&&fx.kind==='preparedCross';
  const quiet=s.lastPromptMs===null?s.elapsedMs:(s.elapsedMs-s.lastPromptMs);
  const homeDry=side==='home'&&p.role!=='keeper'&&quiet>=8_000;
  const inBox=x>=11.5&&Math.abs(b.y)<=5.5;
  if(p.role!=='keeper'&&inBox&&side==='home'&&!cross&&random(s)<(homeDry?.26:.14)){
    event(s,'duel',{side,attacker:p.id,defender:defender.id,at:[b.x,b.y]});
    event(s,'foul',{side:op,at:[b.x,b.y],inBox:true});
    stop(s,feed,'penalty',side,d*14.5,0);return;
  }
  const canShoot=p.role!=='keeper'&&p.role!=='defense'&&(p.role==='attack'?x>=7.5:x>=10.5);
  const shotProb=cross?.80:(x>=12.5?.52:.24);
  if(canShoot&&random(s)<shotProb){
    if(cross)s.effect=null;
    shot(s,side,p,'openPlay',cross ? .12 : 0);return;
  }
  const duelRate=p.role==='keeper'?0:(homeDry?.50:(x>=5?.28:.18));
  if(random(s)<duelRate){
    event(s,'duel',{side,attacker:p.id,defender:defender.id,at:[b.x,b.y]});
    const foulRate=side==='home'?(homeDry?.58:.38):.15;
    if(random(s)<foulRate){
      event(s,'foul',{side:op,at:[b.x,b.y],inBox});
      stop(s,feed,inBox?'penalty':'freeKick',side,inBox ? d*14.5 : b.x,inBox ? 0 : b.y);return;
    }
    const fatigueEffect=(s.fatigue[side][p.id]-s.fatigue[op][defender.id])/2800;
    const fresh=fx?.side===op&&fx.kind==='freshDefense';
    if(random(s)<clamp(.34+fatigueEffect+(s.teams[op].shape==='2-1-1' ? .045 : 0)+(fresh ? .15 : 0),.18,.72)){
      if(fresh)s.effect=null;
      moveAfterTackle(s,op,defender,b);return;
    }
  }
  if(fx?.side===side&&fx.kind==='freshAttack'&&x>=3&&p.role!=='defense'){
    s.effect=null;pass(s,feed,side,p,'cross',true);return;
  }
  pass(s,feed,side,p);
}
function moveAfterTackle(s,side,p,b){
  put(s,side,p.id,b.x,b.y);event(s,'tackle',{side,player:p.id,at:[b.x,b.y]});
}
function advance(s,feed,ms){
  const limit=Math.min(FULL,s.elapsedMs+ms);
  while(!s.noQuestion&&s.phase==='play'&&s.nextBeat<=limit){
    s.elapsedMs=s.nextBeat;s.nextBeat+=STEP;
    if(s.elapsedMs===FULL){
      s.phase='finished';
      s.result=s.score.home>s.score.away?'win':s.score.home<s.score.away?'loss':'draw';
      event(s,'finish',{score:{...s.score},result:s.result}); break;
    }
    if(s.elapsedMs===HALF){
      s.half=2;s.restart=null;s.effect=null;event(s,'halftime');kickOff(s,other(s.firstKickoff));
    } else beat(s,feed);
  }
  if(s.phase==='play')s.elapsedMs=limit;
}
function applyFeedback(s,feed){
  const p=s.pending, r=s.restart;
  if(p.kind==='substitution'&&p.answer.correct){
    const t=s.teams.home, reserve=t.bench.find(a=>a.id===p.choice), out=t.on.find(a=>a.id===p.outgoing);
    const on=t.on.map(a=>a.id===p.outgoing?reserve:a), shape=formationFor(on);
    if(!reserve||!out||!shape||!p.options.some(o=>o.id===reserve.id&&o.shape===shape))return false;
    t.on=on;t.bench=t.bench.filter(a=>a.id!==reserve.id);t.withdrawn.push(out);t.shape=shape;
    s.effect={side:'home',kind:reserve.role==='attack'?'freshAttack':'freshDefense',until:s.elapsedMs+8*STEP};
    event(s,'substitution',{side:'home',in:reserve.id,out:out.id,shape});
  }
  s.lastResolved=p.id;s.pending=null;s.phase='play';
  if(p.kind==='penalty')resumePlay(s,feed,r,'answerPenalty',p.answer.correct);
  else if(p.kind==='freeKick')resumePlay(s,feed,r,p.choice,p.answer.correct);
  // A substitution leaves the original restart queued for an ordinary future beat.
  // Even an opponent's penalty cannot score directly in answer/continue.
  return true;
}

/* Return the unchanged current object for invalid/stale actions. The host commits accepted states atomically. */
export function dispatch(current,cmd,feed){
  const fail=reason=>({state:current,events:[],consumedMs:0,reason});
  if(!current||current.version!==VERSION||!cmd||cmd.roundId!==current.roundId||cmd.revision!==current.revision)return fail('stale-command');
  if(!exactFeed(current,feed))return fail('wrong-feed');
  if(current.phase==='finished')return fail('finished');
  const p=current.pending, matches=!!p&&p.id===cmd.promptId;
  if(cmd.type==='advance'){
    if(current.phase!=='play'||!integer(cmd.ms,1,FULL))return fail('clock-paused-or-invalid');
  } else if(cmd.type==='choose'){
    if(current.phase!=='choice'||!matches||!p.options.some(o=>o.id===cmd.option))return fail('invalid-choice');
  } else if(cmd.type==='answer'){
    if(current.phase!=='question'||!matches||!integer(cmd.index,0,3))return fail('invalid-answer');
  } else if(cmd.type==='continue'){
    if(current.phase!=='feedback'||!matches||p.id===current.lastResolved||!p.answer||!current.restart)return fail('invalid-continuation');
  } else return fail('unknown-command');
  const s=copy(current);s.events=[];
  // A legacy save binds reserves on the next accepted new revision, not on restore.
  if(s.feed.reserveId===undefined)Object.assign(s.feed,reservePin(feed));
  if(cmd.type==='advance'){
    // A legacy save may already have queued a home penalty after depleting Q1.
    // Surface it now, without taking another tick or changing a saved pending question.
    if(feed.reserveId!==undefined&&s.restart?.kind==='penalty'&&s.restart.side==='home')offer(s,feed);
    else advance(s,feed,cmd.ms);
  }
  else if(cmd.type==='choose'){s.pending.choice=cmd.option;s.phase='question';}
  else if(cmd.type==='answer'){
    s.pending.answer={index:cmd.index,correct:cmd.index===s.pending.question.correctIndex};s.phase='feedback';
  } else if(!applyFeedback(s,feed))return fail('invalid-substitution');
  if(s.noQuestion)return fail('question-unavailable');
  s.revision++;
  return {state:s,events:copy(s.events),consumedMs:s.elapsedMs-current.elapsedMs,reason:null};
}

export const saveMatch=round=>JSON.stringify(round);
export function restoreMatch(serialized,feed){
  try{
    const s=JSON.parse(serialized);
    if(s?.version!==VERSION||!word(s.roundId)||!integer(s.revision,0,Number.MAX_SAFE_INTEGER)
      ||!integer(s.rng,1,0xffffffff)||!PHASE.has(s.phase)||!profile(s.grade,s.locale)
      ||!integer(s.elapsedMs,0,FULL)||!integer(s.nextBeat,STEP,FULL+STEP)||s.nextBeat<=s.elapsedMs
      ||!exactFeed(s,feed)||!s.ball||!SIDES.includes(s.ball.side)||!Array.isArray(s.events)
      ||!Array.isArray(s.usedQuestions)||!s.score||!Array.isArray(s.teams?.home?.bench)
      ||!SIDES.every(side=>integer(s.score[side],0,FULL/STEP)&&!!formationFor(s.teams?.[side]?.on)
        &&formationFor(s.teams[side].on)===s.teams[side].shape&&!!s.fatigue?.[side]))return null;
    const available=s.feed.reserveId===undefined?feed.items:[...feed.items,...(feed.reserveItems??[])];
    const used=new Set(s.usedQuestions), known=new Set(available.map(q=>q.id));
    if(used.size!==s.usedQuestions.length||used.size>FULL/STEP||[...used].some(id=>!known.has(id)))return null;
    const p=s.pending;
    if((s.phase==='play'||s.phase==='finished')!==(p===null))return null;
    if(p){
      const original=available.find(item=>item.id===p.question?.id);
      if(!original||!used.has(original.id)||JSON.stringify(original)!==JSON.stringify(p.question)||!s.restart||!word(p.id,130)
        ||!['penalty','freeKick','substitution'].includes(p.kind)||!Array.isArray(p.options)
        ||(s.phase==='feedback')!==!!p.answer)return null;
      if(p.answer&&(!integer(p.answer.index,0,3)||p.answer.correct!==(p.answer.index===original.correctIndex)))return null;
    }
    return s;
  } catch{return null;}
}
export function viewMatch(round){
  const {pending,phase,score,elapsedMs,half,roundId,revision,ball,restart,teams,fatigue,result,events}=round;
  const view={phase,score,elapsedMs,half,roundId,revision,ball,restart,teams,fatigue,result,events,prompt:null};
  if(pending){
    const q=pending.question;
    view.prompt={id:pending.id,kind:pending.kind,options:pending.options,outgoing:pending.outgoing,choice:pending.choice};
    if(phase==='question'||phase==='feedback')view.prompt.question={id:q.id,subject:q.subject,prompt:q.prompt,options:q.options};
    if(phase==='feedback')view.prompt.feedback={...pending.answer,correctIndex:q.correctIndex};
  }
  return copy(view);
}
