"use strict";
// Each sports window owns its players. Arm them during a gesture in that window.
globalThis.MestoSportZvuk=enabled=>{
 const voices=new Map();
 let ctx=null,noiseBuf=null,streak=0;
 function getCtx(){
  if(!ctx){
   const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(!AC)return null;
   ctx=new AC();
  }
  if(ctx.state==="suspended")ctx.resume().catch(()=>{});
  return ctx;
 }
 function getNoise(c){
  if(!noiseBuf||noiseBuf.sampleRate!==c.sampleRate){
   const len=Math.floor(c.sampleRate*.75);
   noiseBuf=c.createBuffer(1,len,c.sampleRate);
   const d=noiseBuf.getChannelData(0);
   for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  }
  return noiseBuf;
 }
 function tone(c,t,dur,f0,f1,type="sine",vol=.08){
  const o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);
  if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(.0001,t);
  g.gain.linearRampToValueAtTime(vol,t+Math.min(.015,dur*.25));
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur+.02);
 }
 function noise(c,t,dur,freq,q,vol=.06,endFreq=0){
  const src=c.createBufferSource();src.buffer=getNoise(c);
  const flt=c.createBiquadFilter();flt.type="bandpass";flt.frequency.setValueAtTime(freq,t);
  if(endFreq>0)flt.frequency.exponentialRampToValueAtTime(endFreq,t+dur);
  flt.Q.setValueAtTime(q,t);
  const g=c.createGain();g.gain.setValueAtTime(.0001,t);
  g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,dur*.25));
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  src.connect(flt).connect(g).connect(c.destination);src.start(t);src.stop(t+dur+.02);
 }
 function synth(c,name){
  const t=c.currentTime+.005;
  switch(name){
   case "whistle":{
    const lfo=c.createOscillator(),lg=c.createGain(),o1=c.createOscillator(),o2=c.createOscillator(),g=c.createGain();
    lfo.frequency.setValueAtTime(36,t);lg.gain.setValueAtTime(.024,t);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.055,t+.02);
    g.gain.setValueAtTime(.055,t+.22);g.gain.exponentialRampToValueAtTime(.0001,t+.31);
    lfo.connect(lg).connect(g.gain);
    o1.type=o2.type="sine";o1.frequency.setValueAtTime(2750,t);o2.frequency.setValueAtTime(3050,t);
    o1.connect(g);o2.connect(g);g.connect(c.destination);
    lfo.start(t);o1.start(t);o2.start(t);lfo.stop(t+.33);o1.stop(t+.33);o2.stop(t+.33);
    break;
   }
   case "kick":
    tone(c,t,.14,145,46,"sine",.13);noise(c,t,.055,620,1.4,.05);break;
   case "post":
    tone(c,t,.28,820,790,"triangle",.085);tone(c,t,.24,1230,1180,"sine",.055);break;
   case "goal":
    tone(c,t,.38,523.25,523.25,"triangle",.075);tone(c,t+.06,.40,659.25,659.25,"triangle",.075);
    tone(c,t+.12,.46,783.99,783.99,"triangle",.085);noise(c,t+.04,.62,1150,.8,.055,820);break;
   case "raceStart":
    tone(c,t,.11,440,440,"triangle",.07);tone(c,t+.16,.11,554.37,554.37,"triangle",.07);
    tone(c,t+.32,.22,880,880,"triangle",.085);break;
   case "engine":
    tone(c,t,.34,115,235,"sawtooth",.032);noise(c,t,.26,260,1.1,.025,480);break;
   case "nitro":
    noise(c,t,.46,420,1.3,.08,2200);tone(c,t,.40,220,620,"sawtooth",.035);break;
   case "finish":
    tone(c,t,.22,523.25,523.25,"triangle",.075);tone(c,t+.11,.24,659.25,659.25,"triangle",.075);
    tone(c,t+.22,.42,1046.5,1046.5,"triangle",.085);break;
   case "fireworks":{
    const pops=[0,.45,.95,1.55,2.15];
    for(let i=0;i<pops.length;i++){
     const p=t+pops[i];
     noise(c,p,.22,950,1.6,.025,2300);
     tone(c,p+.22,.16,125,42,"sine",.075);
     noise(c,p+.23,.36,2400+i*350,1.1,.038,1400);
     noise(c,p+.32,.22,3600,1.4,.024,1800);
    }
    break;
   }
  }
 }
 function unlock(){
  if(voices.size)return;
  for(const name of ["spravne","chyba"]){
   const voice=new Audio("../hra/assets/zvuk/"+name+".wav");
   voice.preload="auto";voice.volume=.74;voice.load();voices.set(name,voice);
  }
 }
 const gestures=["pointerdown","keydown","click"];
 for(const event of gestures)document.addEventListener(event,unlock,true);
 function silence(){for(const voice of voices.values())voice.pause();try{ctx?.suspend?.().catch?.(()=>{});}catch{}}
 function hide(){if(document.hidden)silence();}
 document.addEventListener("visibilitychange",hide);
 return {
  answer(correct){
   try{
    if(document.hidden||!enabled())return;
    const voice=voices.get(correct?"spravne":"chyba");
    if(voice){
     if(!voice.paused)voice.pause();
     if(voice.currentTime!==0)voice.currentTime=0;
     voice.play().catch(()=>{});
    }
    const c=getCtx();
    if(c){
     const t=c.currentTime+.01;
     if(correct){
      streak+=1;
      if(streak>=5 && streak%5===0){
       [[.06,523.25,.16],[.20,659.25,.16],[.34,783.99,.18],[.50,880,.18],[.66,1046.5,.48]]
        .forEach(([d,f,dur])=>tone(c,t+d,dur,f,f,"triangle",.048));
      }else if(streak>=3){
       [523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(c,t+.08+i*.06,.30,f,f,"triangle",.042));
      }else{
       const seq=streak>=2?[587.33,783.99,880]:[523.25,659.25,783.99];
       seq.forEach((f,i)=>tone(c,t+.10+i*.055,.22,f,f,"sine",.036));
      }
     }else{
      streak=0;
      tone(c,t+.08,.20,293.66,277.18,"sine",.038);
      tone(c,t+.22,.24,261.63,246.94,"triangle",.032);
     }
    }
   }catch{/* Playback never blocks feedback. */}
  },
  sfx(name){
   try{
    if(document.hidden||!enabled())return;
    const c=getCtx();
    if(c)synth(c,name);
   }catch{/* Audio never blocks gameplay. */}
  },
  dispose(){
   for(const event of gestures)document.removeEventListener(event,unlock,true);
   document.removeEventListener("visibilitychange",hide);silence();voices.clear();streak=0;
   try{ctx?.close?.();}catch{}ctx=null;noiseBuf=null;
  }
 }
};
