"use strict";
// Each sports window owns its players. Arm them during a gesture in that window.
globalThis.MestoSportZvuk=enabled=>{
 const voices=new Map();
 function unlock(){
  if(voices.size)return;
  for(const name of ["spravne","chyba"]){
   const voice=new Audio("../hra/assets/zvuk/"+name+".wav");
   voice.preload="auto";voice.volume=.74;voice.load();voices.set(name,voice);
  }
 }
 const gestures=["pointerdown","keydown","click"];
 for(const event of gestures)document.addEventListener(event,unlock,true);
 function silence(){for(const voice of voices.values())voice.pause();}
 function hide(){if(document.hidden)silence();}
 document.addEventListener("visibilitychange",hide);
 return {
  answer(correct){
   try{
    if(document.hidden||!enabled())return;
    const voice=voices.get(correct?"spravne":"chyba");
    if(!voice)return;
    if(!voice.paused)voice.pause();
    if(voice.currentTime!==0)voice.currentTime=0;
    voice.play().catch(()=>{});
   }catch{/* Playback never blocks feedback. */}
  },
  dispose(){
   for(const event of gestures)document.removeEventListener(event,unlock,true);
   document.removeEventListener("visibilitychange",hide);silence();voices.clear();
  }
 };
};
