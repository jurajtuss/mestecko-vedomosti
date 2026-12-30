import {coach,shirt,portrait} from './trener.mjs';
import {CATALOG} from './katalog-hracov.mjs';
import {UI} from './texty.mjs';

const OWNERS=new WeakMap();
const KITS=Object.freeze({blue:['#32689a','#fff2ce'],terracotta:['#9f4b39','#fff2ce'],purple:['#714786','#fff2ce'],gold:['#cb9133','#362619'],white:['#eee9d9','#304940'],dark:['#293b4e','#fff2ce']});
const ICONS={short:'M3 16L15 7m-6 0h6v6',long:'M2 18Q10 1 21 9m-6 1 6-1-2-6',shot:'M4 19l14-14m-7 0h7v7',cross:'M3 19C3 9 10 5 19 5m-6-4 6 4-6 4',attack:'M12 21V4m-6 6 6-6 6 6',defense:'M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6z'};
const required=['match-time','elapsed','half','event-title','exit','board','score','score-live','pause','pause-text','pitch','status','prompt','prompt-title','message','actions'];
const make=(doc,tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
function icon(doc,key){
  if(!Object.hasOwn(ICONS,key))return null;
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path');
  svg.classList.add('tool-icon');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',ICONS[key]);path.setAttribute('stroke','currentColor');path.setAttribute('fill','none');
  path.setAttribute('stroke-width','2');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
  svg.append(path);return svg;
}

/** Explicit host entry. Importing this page does not choose a profile or start a match. */
import '../hra/js/sport-zvuk.js?v=odmeny-20261227-1';
import {explanations} from '../hra/js/sport-riesenia.mjs?v=vlna-a-20261230-1';
async function savedFeedBuilder(input){
 const pack=input.questionPack;
 if(pack?.version===2){
  const {feedFromPack}=await import('./otazky/kos-format.mjs?v=vlna4-b2');
  return prepare=>feedFromPack(pack,prepare);
 }
 if(pack?.version===1){
  const {makeFeed}=await import('./otazky/kos-obnova.mjs?v=vlna4-b2');
  return prepare=>makeFeed(pack,prepare);
 }
 if(!pack&&typeof input.savedRound==='string'){
  const {restoreOriginalFeed}=await import('./otazky/adapter.mjs?v=futbal-spolocny-2');
  return prepare=>restoreOriginalFeed(JSON.parse(input.savedRound),prepare);
 }
 throw new Error('Missing saved football questions');
}
export async function mountFootball(input,root=document.getElementById('football')){
  if(!root)throw new TypeError('Football root missing');
  const doc=root.ownerDocument, w=doc.defaultView;
  const nodes=Object.fromEntries(required.map(id=>[id,root.querySelector('#'+id)]));
  const fireworks=root.querySelector('#victory-fireworks');
  const fireworksCanvas=fireworks?.querySelector('canvas')||null;
  if(required.some(id=>!nodes[id]))throw new TypeError('Football shell incomplete');
  OWNERS.get(root)?.dispose();
  const validLocale=typeof input?.locale==='string'&&Object.hasOwn(UI,input.locale);
  const t=validLocale?UI[input.locale]:UI.sk; // UI-only error, never a question fallback.
  doc.documentElement.lang=validLocale?input.locale:'sk';doc.title=t.title;
  nodes.exit.setAttribute('aria-label',t.back);nodes.exit.title=t.back;
  nodes.pitch.setAttribute('aria-label',t.pitch);nodes['pause-text'].textContent=t.pause;
  const words=coach(validLocale?input.locale:'sk');
  const playerName=id=>CATALOG.find(p=>p.id===id)?.name??id;
  const sound=globalThis.MestoSportZvuk(input?.soundEnabled??(()=>false));
  let why,core, scene=null, state=null, feed=null, active=true, raf=0, lastFrame=null, budget=0, lastCommand=-Infinity, lastPanel='';
  let failedReturn=false;
  let lastCheckpointMs=-1,lastCheckpointRevision=-1,writing=false,settlement=null,freshWin=false,celebrateFireworks=false;
  let victoryCelebrated=false,fireworksRaf=0,fireworksStart=0;
  const api=Object.freeze({getSnapshot:()=>state&&core.saveMatch(state),dispose:()=>stop(t.returned)});
  OWNERS.set(root,api);
  function slate(message,phase){
    root.dataset.phase=phase;root.dataset.prompt='off';nodes.status.textContent=message;
    nodes.status.hidden=false;nodes.prompt.hidden=true;nodes.pause.hidden=true;nodes.pitch.hidden=true;
  }
  function resetClock(){lastFrame=null;budget=0;}
  function clearFireworks(){
    if(fireworksRaf)w.cancelAnimationFrame(fireworksRaf);
    fireworksRaf=0;fireworksStart=0;
    if(fireworksCanvas){
      const ctx=fireworksCanvas.getContext('2d');
      ctx?.clearRect(0,0,fireworksCanvas.width,fireworksCanvas.height);
    }
    if(fireworks)fireworks.hidden=true;
  }
  function stepFireworks(now){
    fireworksRaf=0;
    if(!active||doc.hidden||!fireworks||fireworks.hidden||!fireworksCanvas||!globalThis.MestoOhnostroj){
      clearFireworks();return;
    }
    const elapsed=(now-fireworksStart)/1000;
    const dur=globalThis.MestoOhnostroj.STADIUM_DURATION||4.9;
    if(elapsed>=dur){clearFireworks();return;}
    const rect=fireworksCanvas.getBoundingClientRect();
    const dpr=Math.min(2,w.devicePixelRatio||1);
    const pw=Math.max(1,Math.round(rect.width*dpr)), ph=Math.max(1,Math.round(rect.height*dpr));
    if(fireworksCanvas.width!==pw||fireworksCanvas.height!==ph){
      fireworksCanvas.width=pw;fireworksCanvas.height=ph;
    }
    const ctx=fireworksCanvas.getContext('2d');
    if(ctx){
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,pw,ph);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      globalThis.MestoOhnostroj.draw(ctx,elapsed,{width:rect.width,height:rect.height,night:Boolean(input?.night),mode:'stadium3d'});
    }
    fireworksRaf=w.requestAnimationFrame(stepFireworks);
  }
  function celebrateVictory(){
    if(victoryCelebrated||!fireworks||!active||doc.hidden||
      w.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    victoryCelebrated=true;fireworks.hidden=false;fireworksStart=w.performance.now();
    sound.sfx?.('fireworks');
    if(typeof input?.onFireworks==='function')input.onFireworks();
    fireworksRaf=w.requestAnimationFrame(stepFireworks);
  }
  const ttsBox=root.querySelector('#prompt-tts');
  const diagBox=root.querySelector('#prompt-diagram');
  function stopTts(){globalThis.MestoHlas?.stop();}
  function stop(message, returnOnFault=false){
    sound.dispose();
    stopTts();
    if(!active&&!failedReturn)return;
    active=false;resetClock();clearFireworks();if(raf)w.cancelAnimationFrame(raf);
    doc.removeEventListener('visibilitychange',onVisible);
    nodes.exit.removeEventListener('click',leave);
    failedReturn=returnOnFault&&typeof input?.onExit==='function';
    nodes.exit.hidden=!failedReturn;nodes.board.hidden=true;nodes['match-time'].hidden=true;nodes['event-title'].hidden=true;nodes['score-live'].textContent='';
    if(failedReturn)nodes.exit.addEventListener('click',leave);
    if(scene){try{scene.dispose();}catch{}scene=null;}
    slate(message,failedReturn?'error':'waiting');
    if(!failedReturn&&OWNERS.get(root)===api)OWNERS.delete(root);
  }
  function setWriting(value){
    writing=value;
    if(value)resetClock();
    if(OWNERS.get(root)===api){nodes.actions.inert=value;nodes.exit.disabled=value;root.setAttribute('aria-busy',String(value));}
  }
  async function checkpoint(next){
    freshWin=false;celebrateFireworks=false;
    if(typeof input?.onCheckpoint!=='function')return true;
    setWriting(true);
    try{
      const saved=await input.onCheckpoint(core.saveMatch(next));
      if(saved!==true&&saved?.ok!==true)return false;
      lastCheckpointMs=next.elapsedMs;lastCheckpointRevision=next.revision;settlement=saved?.settlement??null;
      freshWin=saved?.freshWin===true;
      celebrateFireworks=saved?.celebrateFireworks===true;
      return true;
    }catch{return false;}finally{setWriting(false);}
  }
  async function leave(){
    if(writing||(!active&&!failedReturn))return;
    if(active&&state&&state.revision!==lastCheckpointRevision&&!await checkpoint(state)){fault();return;}
    if(!active&&!failedReturn)return;
    const payload={snapshot:api.getSnapshot(),view:state&&core.viewMatch(state),fireworks:victoryCelebrated};
    stop(t.returned);
    if(typeof input?.onExit==='function')input.onExit(payload);
  }
  function fault(){if(active)stop(t.unavailable,true);}
  function visibility(){
    resetClock();if(doc.hidden)clearFireworks();if(!active||!scene||!state)return;
    const v=core.viewMatch(state);
    try{scene.paint(doc.hidden?{...v,phase:'visibilityPaused'}:v,[]);if(active&&!doc.hidden)render(v);}catch{fault();}
  }
  function tint(view){
    for(const side of ['home','away']){
      const marker=nodes.board.querySelector('.'+side),kit=KITS[view.teams[side].kit];
      if(!kit)throw new TypeError('Unsupported kit');
      marker.replaceChildren(shirt(doc,...kit),make(doc,'span',side==='home'?words.us:t.away));
    }
  }
  function button(label,command,{badge='',tool='',primary=false}={}){
    const b=make(doc,'button');b.type='button';if(primary)b.classList.add('primary');
    if(badge){const prefix=make(doc,'span',badge);prefix.className='badge';prefix.setAttribute('aria-hidden','true');b.append(prefix);}
    if(tool){const glyph=icon(doc,tool);if(glyph)b.append(glyph);}
    const span=make(doc,'span',label);span.className='answer-text';b.append(span);
    b.addEventListener('click',()=>command?human(command):leave());
    return b;
  }
  function displayScore(v){
    const points=v.score.home+' : '+v.score.away;
    if(nodes.score.textContent!==points)nodes.score.textContent=points;
    const scoreText=t.home+' '+v.score.home+', '+t.away+' '+v.score.away;
    if(nodes['score-live'].textContent!==scoreText)nodes['score-live'].textContent=scoreText;
  }
  function showEvent(name){
    const tag=nodes['event-title'];
    tag.hidden=!name;tag.textContent=name?words[name]??t[name]??'':'';
  }
  function render(v){
    root.dataset.phase=v.phase;
    if(!scene?.pendingGoal())displayScore(v);
    const seconds=Math.floor(v.elapsedMs/1000);
    const clock=[Math.floor(seconds/60),seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
    if(nodes.elapsed.textContent!==clock){
      nodes.elapsed.textContent=clock;
      nodes.half.textContent=v.half===1?words.first:words.second;
    }
    const p=v.prompt, shown=!!p||v.phase==='finished';
    root.dataset.prompt=shown?'on':'off';nodes.prompt.hidden=!shown;nodes.pause.hidden=!p;
    const key=v.phase+'/'+(p?.id??'');
    if(lastPanel===key)return;
    stopTts();
    lastPanel=key;nodes.prompt.scrollTop=0;nodes.actions.replaceChildren();nodes.message.hidden=true;nodes.message.textContent='';
    if(ttsBox){ttsBox.replaceChildren();ttsBox.hidden=true;}
    if(diagBox){diagBox.replaceChildren();diagBox.hidden=true;}
    if(!shown)return;
    const cmd=(type,props={})=>({type,roundId:v.roundId,revision:v.revision,promptId:p?.id,...props});
    const build=p?.kind==='freeKick'&&p.options.some(o=>o.id==='short');
    const title=p?.kind==='freeKick'?(build?words.build:t.freeKick):p?.kind==='substitution'?t.sub:t.penalty;
    let headline=title,hint='',buttons=[];
    const speechLocale=validLocale?input.locale:(doc.documentElement.lang||'sk');
    if(v.phase==='choice'){
      if(p.kind==='substitution'){
        const fatigue=Math.round(v.fatigue.home[p.outgoing]/10);
        hint=playerName(p.outgoing)+' · '+words.tired+' '+fatigue+' %';
      }else if(!build)hint=Math.abs(v.ball.y)>5?words.wing:words.safe;
      buttons=p.options.map(o=>{
        const key=p.kind==='substitution'?o.role:o.id;
        const sub=p.kind==='substitution';
        const label=sub ? playerName(o.id)+' · '+t[key]+'\n'+o.shape.replaceAll('-','–') : words[key]??t[key];
        const node=button(label,cmd('choose',{option:o.id}),{tool:sub?'':key});
        if(sub)node.prepend(portrait(doc,o.id,o.role));
        return node;
      });
    }else if(v.phase==='question'){
      headline=p.question.prompt;hint=title;
      buttons=p.question.options.map((label,index)=>button(label,cmd('answer',{index}),{badge:'ABCD'[index]}));
      if(ttsBox&&globalThis.MestoHlas?.makeButtons){
        const tb=globalThis.MestoHlas.makeButtons({text:p.question.prompt,options:p.question.options,langCode:speechLocale,uiCode:speechLocale,subject:p.question.subject});
        ttsBox.replaceChildren(...tb);ttsBox.hidden=!tb.length;
      }
      if(diagBox&&globalThis.MestoDiagramy?.create){
        const diag=globalThis.MestoDiagramy.create(p.question.id,p.question.prompt,p.question.subject);
        if(diag){diagBox.replaceChildren(diag);diagBox.hidden=false;}
      }
    }else if(v.phase==='feedback'){
      headline=p.feedback.correct?t.correct:t.incorrect;
      if(!p.feedback.correct){
        const reason=why[p.question.id]||'';
        hint=t.rightAnswer+' '+p.question.options[p.feedback.correctIndex]+'\n'+reason;
        if(ttsBox&&reason&&globalThis.MestoHlas?.makeButtons){
          const tb=globalThis.MestoHlas.makeButtons({why:reason,langCode:speechLocale,uiCode:speechLocale});
          ttsBox.replaceChildren(...tb);ttsBox.hidden=!tb.length;
        }
      }
      else if(p.kind==='substitution')hint=playerName(p.outgoing)+' → '+playerName(p.choice);
      buttons=[button(t.next,cmd('continue'),{primary:true})];
    }else if(v.phase==='finished'){
      headline=t[v.result];
      if(settlement?.award>0&&typeof input.formatAward==='function')hint=input.formatAward(settlement.award);
      buttons=[button(t.done,null,{primary:true})];
    }
    nodes.prompt.dataset.long=headline.length>85?'on':'off';
    nodes['prompt-title'].textContent=headline;
    nodes.message.hidden=!hint;if(hint)nodes.message.textContent=hint;
    nodes.actions.classList.toggle('one',buttons.length===1);nodes.actions.replaceChildren(...buttons);
    nodes.prompt.scrollTop=0;
    nodes['prompt-title'].focus({preventScroll:true});
    if(v.phase==='question'&&input.onShown){
      if(doc.hidden){lastPanel=null;return;}
      setWriting(true);
      Promise.resolve(input.onShown(v.roundId,p.id,v.revision)).then(ack=>{
        if(active&&!ack?.ok)fault();
      }).catch(fault).finally(()=>setWriting(false));
    }
  }
  async function commit(cmd){
    if(!active||!state||writing||doc.hidden)return false;
    if(cmd.type!=='advance')stopTts();
    try{
      const update=core.dispatch(state,cmd,feed);
      if(update.reason==='question-unavailable'){fault();return false;}
      if(update.reason)return false;
      const newlyFinished=state.phase!=='finished'&&update.state.phase==='finished';
      const durable=cmd.type!=='advance'||update.events.length||update.state.phase!==state.phase||update.state.elapsedMs-lastCheckpointMs>=1000;
      if(durable&&!await checkpoint(update.state)){fault();return false;}
      state=update.state;
      if(active&&cmd.type==="answer")sound.answer(state.pending.answer.correct);
      if(active&&update.events?.length){
        const types=new Set(update.events.map(e=>e.type));
        if(types.has('goal'))sound.sfx?.('goal');
        else if(types.has('kickoff')||types.has('halftime')||types.has('finish')||types.has('foul'))sound.sfx?.('whistle');
        else if(types.has('save'))sound.sfx?.('post');
        else if(types.has('shot')||types.has('pass')||types.has('tackle')||types.has('intercept'))sound.sfx?.('kick');
      }
      if(!active||doc.hidden)return true;
      const v=core.viewMatch(state);scene.paint(v,update.events);if(!active)return false;render(v);
      if(newlyFinished&&durable&&freshWin&&celebrateFireworks&&v.result==='win'&&settlement?.result==='win'&&
        Number.isSafeInteger(settlement.award)&&settlement.award>0)celebrateVictory();
      if(v.phase!=='play')resetClock();else if(durable)wakeClock();
      return true;
    }catch{fault();return false;}
  }
  function human(cmd){
    const now=w.performance.now();
    if(!active||writing||doc.hidden||now-lastCommand<330)return;
    lastCommand=now;void commit(cmd);
  }
  function frame(now){
    raf=0;if(!active||!state||writing||state.phase==='finished')return;
    if(doc.hidden||state.phase!=='play'){resetClock();return;}
    // A slow renderer must not turn a two minute match into a ten minute one.
    // Time spent on an intro, shot replay or celebration is never charged.
    if(scene?.holding()){resetClock();raf=w.requestAnimationFrame(frame);return;}
    if(lastFrame!==null)budget+=Math.min(350,Math.max(0,now-lastFrame));
    lastFrame=now;
    if(budget>=90){
      const ms=Math.floor(budget);budget-=ms;
      commit({type:'advance',roundId:state.roundId,revision:state.revision,ms});
    }
    if(active&&!writing&&state.phase==='play'&&!raf)raf=w.requestAnimationFrame(frame);
  }
  function wakeClock(){if(active&&!writing&&state?.phase==='play'&&!doc.hidden&&!raf){resetClock();raf=w.requestAnimationFrame(frame);}}
  function onVisible(){visibility();if(!doc.hidden)wakeClock();}
  slate(t.loading,'loading');nodes.board.hidden=true;nodes.exit.hidden=true;
  if(!validLocale||!Number.isInteger(input.grade)||input.grade<1||input.grade>9||!Number.isInteger(input.level)||input.level<1||input.level>5
    ||!Object.hasOwn(KITS,input.home?.kit??'')||!Object.hasOwn(KITS,input.away?.kit??'')){
    stop(t.invalid,true);return api;
  }
  try{
    const [logic,buildFeed]=await Promise.all([import('./jadro/jadro-zapasu.mjs?v=balik-kominy-futbal-20261225-1'),savedFeedBuilder(input)]);
    if(!active)return api;
    core=logic;feed=buildFeed(logic.prepareFeed);
    if(input.orderedQuestions===true)feed=Object.freeze({...feed,ordered:true});
    if(feed.grade!==input.grade||feed.locale!==input.locale)throw new TypeError('The question scope changed');
    why=await explanations([...feed.items,...(feed.reserveItems||[])],input.questionPack?.explanations,'banka');
    if(!active)return api;
    if(!why)throw new Error('Missing football explanation');
    if(input.savedRound!==undefined){
      state=logic.restoreMatch(input.savedRound,feed);
      if(!state||state.roundId!==input.roundId||state.seed!==input.seed||state.stadiumLevel!==input.level
        ||state.teams.home.kit!==input.home.kit||state.teams.away.kit!==input.away.kit)throw new TypeError('The round context changed');
    }else state=logic.createMatch({roundId:input.roundId,seed:input.seed,grade:input.grade,locale:input.locale,stadiumLevel:input.level,home:input.home,away:input.away},feed);
  }catch{stop(t.invalid,true);return api;}
  if(!await checkpoint(state)){fault();return api;}
  if(!active)return api;
  try{
    const [{createScene},{THREE,GLTFLoader}]=await Promise.all([import('./scene.mjs?v=etapa5-futbal-3d-1'),import('./vendor.js')]);
    if(!active)return api;
    const season=['jar','leto','jesen','zima'].includes(input.season)?input.season:'leto';
    root.dataset.season=season;
    const initialView=core.viewMatch(state);tint(initialView);nodes.pitch.hidden=false;
    const candidate=await createScene({canvas:nodes.pitch,level:input.level,initialView,THREE,GLTFLoader,onError:fault,
      night:input.night,season,onEvent:showEvent,onGoal:()=>{if(active&&state)displayScore(state);}});
    if(!active){candidate?.dispose();return api;}
    if(!candidate||typeof candidate.paint!=='function'||typeof candidate.dispose!=='function')throw new Error('Invalid scene');
    scene=candidate;scene.paint(initialView,[]);if(!active)return api;render(initialView);
    nodes.status.hidden=true;nodes.board.hidden=false;nodes['match-time'].hidden=false;nodes.exit.hidden=false;nodes.exit.addEventListener('click',leave);
    doc.addEventListener('visibilitychange',onVisible);
    wakeClock();
  }catch{fault();}
  return api;
}
