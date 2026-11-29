"use strict";
function pripravitZvuk(music,enabled){
  const src=file=>window.MESTO_AUDIO?.[file] || "assets/zvuk/"+file;
  const effects=new Map();let permitted=false,active=null;
  music.src=src("hudba.mp3");music.loop=true;music.volume=.61;
  function stop(){music.pause();if(active){active.pause();active.currentTime=0;active=null;}}
  function play(){
    permitted=true;
    if(!document.hidden && music.paused)music.play().catch(()=>{});
  }
  function effect(id){
    if(!permitted || !enabled() || document.hidden || !["spravne","chyba","stavba","vec","vyhra"].includes(id))return;
    if(active){active.pause();active.currentTime=0;}
    if(!effects.has(id)){const sound=new Audio(src(id+".wav"));sound.volume=.74;effects.set(id,sound);}
    active=effects.get(id);active.currentTime=0;active.play().catch(()=>{});
  }
  document.addEventListener("mesto:zvuk",e=>effect(e.detail));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(permitted && enabled())play();});
  return {prehrat:play,zastavit:stop,effect};
}
function zvukOdpovede(f){return f.vec||f.zvieratko?"vec":f.krok?"stavba":(f.spravna || f.ciastocna)?"spravne":"chyba";}
