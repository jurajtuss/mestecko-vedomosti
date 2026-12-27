"use strict";
function pripravitZvuk(music,enabled,musicEnabled=enabled){
  const src=file=>window.MESTO_AUDIO?.[file] || "assets/zvuk/"+file;
  const effects=new Map();let permitted=false;
  const ambient=typeof MestoMiestneZvuky!=="undefined" ? MestoMiestneZvuky.create(enabled) : null;
  window.MestoZvukStav=()=>permitted && Boolean(enabled()) && !document.hidden;
  music.src=src("hudba.mp3");music.loop=true;music.volume=.61;
  function stop(){
    music.pause();
    for(const sound of effects.values()){
      sound.pause();
      sound.currentTime=0;
    }
    ambient?.stop();
    if(typeof MestoOdmena!=="undefined")MestoOdmena.stopAudio();
  }
  function syncMusic(){
    if(!document.hidden && permitted && enabled() && musicEnabled()){
      if(music.paused)music.play().catch(()=>{});
    }else{
      music.pause();
    }
  }
  function play(){
    permitted=true;
    syncMusic();
    if(!document.hidden && enabled())ambient?.start();
    else ambient?.stop();
  }
  function effect(id){
    if(!permitted || !enabled() || document.hidden)return;
    if(typeof MestoMinihrySfx!=="undefined" && MestoMinihrySfx.names.has(id)){MestoMinihrySfx.play(id);return;}
    if(!["spravne","chyba","ciastocna","stavba","vec","vyhra"].includes(id))return;
    ambient?.duck(1.35);
    // One reusable voice per cue. A win can follow an answer in the same frame.
    if(!effects.has(id)){const sound=new Audio(src(id+".wav"));sound.volume=.74;effects.set(id,sound);}
    const sound=effects.get(id);
    try {
      // Stop an overlapping cue before rewinding. Seeking a fresh voice to
      // its existing position can produce a second playing event in WebKit.
      if(sound.paused===false)sound.pause();
      if(sound.currentTime!==0)sound.currentTime=0;
      sound.play().catch(()=>{});
    } catch { /* The visual explanation and next step are always available. */ }
  }
  document.addEventListener("mesto:zvuk",e=>effect(e.detail));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(permitted && enabled())play();});
  return {prehrat:play,zastavit:stop,syncMusic,effect,ambient};
}
function zvukOdpovede(f){return f.vec||f.zvieratko?"vec":f.krok?"stavba":f.ciastocna?"ciastocna":f.spravna?"spravne":"chyba";}
