"use strict";
const MestoKresba = (() => {
  const frameCache=new Map(),layers=new Map();
  let outfit='',generation=0,images=[],cancelDecode;
  const script=globalThis.document?.currentScript?.src;
  const workerUrl=script && new URL("chodec-atlas-worker.js?v=vlna2-v07-20261221",script);
  function wardrobe(items){
    const keys=[items.kostym?'moon':items.tricko?'lagoon':'ochre'];
    if(items.ciapka && !items.kostym)keys.push('cap');
    if(items.okuliare)keys.push(items.kostym?'visor':'glasses');
    return keys;
  }
  function dressed(items){return outfit===wardrobe(items).join('/');}
  function pruneLayers(keys){
    for(const key of [...layers.keys()]){
      if(!keys.includes(key)){
        layers.delete(key);
        window.MestoOstrov?.release2k?.('chodec-'+key+'.webp');
      }
    }
  }
  function evictUnusedOutfit(items,keepCurrent=false){
    generation++;
    cancelDecode?.();
    const keys=wardrobe(items||{}),old=outfit.split('/');
    pruneLayers(keepCurrent?[...keys,...old]:keys);
    if(!keepCurrent && outfit && outfit!==keys.join('/')){
      images.forEach((img,i)=>{if(!keys.includes(old[i]))img.close?.();});
      outfit='';images=[];frameCache.clear();
    }
  }
  // Load only the worn layers. Keep the original painted figure usable if
  // a request fails, and never apply late responses to a newer selection.
  let frames2kPromise=null;
  function art2k(file){
    const root=window.MESTO_ASSET_ROOT || "assets/";
    return (root.endsWith("assets/")?root.slice(0,-7)+"assets2k/":"assets2k/")+file;
  }
  function loadFrames2k(){
    if(!frames2kPromise){
      frames2kPromise=fetch(art2k("chodec-frames-2k.json")).then(r=>{
        if(!r.ok)throw Error("Chýba chodec-frames-2k.json");
        return r.json();
      }).catch(e=>{frames2kPromise=null;throw e;});
    }
    return frames2kPromise;
  }
  // Large WebPs can still block the first canvas draw after HTMLImageElement.decode().
  // A new choice cancels the previous worker, keeping at most one incoming outfit.
  function decodeOutfit(keys){
    if(!outfit || !keys.length || !workerUrl || !window.Worker || !window.createImageBitmap)return null;
    return new Promise(resolve=>{
      let worker;
      function finish(result){
        worker?.terminate();cancelDecode=null;resolve(result);
      }
      try{
        worker=new Worker(workerUrl);
        cancelDecode=()=>finish(null);
        worker.onmessage=e=>finish(e.data);
        worker.onerror=e=>{e.preventDefault();finish(null);};
        worker.postMessage(keys.map(k=>new URL(art2k("chodec-"+k+".webp"),document.baseURI).href));
      }catch{finish(null);}
    });
  }
  async function dress(items,beforeSwap){
    evictUnusedOutfit(items,true);
    const keys=wardrobe(items),stamp=generation;
    if(dressed(items))return true;
    try{
      if(window.MESTO_DATA?.v2k && MestoOstrov.picture2k){
        const framesMap=await loadFrames2k();
        if(stamp!==generation)return false;
        const missing=keys.filter(k=>!layers.has(k));
        const decoded=await decodeOutfit(missing);
        if(stamp!==generation)return false;
        missing.forEach((key,i)=>{
          // Keep the existing loader for startup and browsers without transferable bitmaps.
          const image=decoded?.[i] || MestoOstrov.picture2k('chodec-'+key+'.webp');
          layers.set(key,Promise.resolve(image).then(img=>{
            img.frames=framesMap[key]?.frames;
            img.half2k=true;
            return img;
          }));
        });
        const selected=await Promise.all(keys.map(key=>layers.get(key)));
        if(stamp!==generation)return false;
        for(const image of selected){
          if(image.frames?.length!==1461)throw Error('Neplatný 2K atlas postavičky');
        }
        // The current atlas stays drawable until all replacement layers are ready.
        beforeSwap?.(selected.filter(img=>!images.includes(img)));
        pruneLayers(keys);
        for(const img of images)if(!selected.includes(img))img.close?.();
        outfit=keys.join('/');images=selected;frameCache.clear();
        return true;
      }
      return false;
    }catch(error){
      if(stamp===generation){
        pruneLayers(outfit.split('/'));
      }
      return false;
    }
  }
  function walkerFrame(i){
    const half=Boolean(images[0]?.half2k);
    const cw=half?60:120, ch=half?78:156;
    if(!frameCache.has(i)){
      const oldest=frameCache.size>=12?frameCache.keys().next().value:null;
      const canvas=oldest===null?document.createElement('canvas'):frameCache.get(oldest);
      if(oldest!==null)frameCache.delete(oldest);
      if(canvas.width!==cw || canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.clearRect(0,0,cw,ch);
      for(const image of images){
        const rect=image.frames[i];
        if(!rect)continue;
        const [x,y,w,h,l,t]=rect;
        ctx.drawImage(image,x,y,w,h,l,t,w,h);
      }
      frameCache.set(i,canvas);
    }
    return frameCache.get(i);
  }
  let residentsImg=null,residentsMeta=null,residentsPromise=null;
  function loadResidents(){
    if(residentsImg && residentsMeta)return Promise.resolve(true);
    if(!window.MESTO_DATA?.v2k)return Promise.resolve(false);
    if(!residentsPromise){
      residentsPromise=Promise.all([
        fetch(art2k("obyvatelia-2k.json?v=anim3-obyvatelia-1")).then(r=>{
          if(!r.ok)throw Error("Chýba obyvatelia-2k.json");
          return r.json();
        }),
        new Promise((resolve,reject)=>{
          const im=new Image();
          im.decoding="async";
          im.onload=()=>resolve(im);
          im.onerror=()=>reject(Error("Chýba obyvatelia-2k.webp"));
          im.src=art2k("obyvatelia-2k.webp?v=anim3-obyvatelia-1");
        })
      ]).then(([meta,im])=>{
        residentsMeta=meta;residentsImg=im;return true;
      }).catch(()=>{residentsPromise=null;return false;});
    }
    return residentsPromise;
  }
  let animalsImg=null,animalsMeta=null,animalsPromise=null;
  function loadAnimals(){
    if(animalsImg && animalsMeta)return Promise.resolve(true);
    if(!window.MESTO_DATA?.v2k)return Promise.resolve(false);
    if(!animalsPromise){
      animalsPromise=Promise.all([
        fetch(art2k("zvieratka-2k.json?v=z02-zvieratka-1")).then(r=>{
          if(!r.ok)throw Error("Chýba zvieratka-2k.json");
          return r.json();
        }),
        new Promise((resolve,reject)=>{
          const im=new Image();
          im.decoding="async";
          im.onload=()=>resolve(im);
          im.onerror=()=>reject(Error("Chýba zvieratka-2k.webp"));
          im.src=art2k("zvieratka-2k.webp?v=z02-zvieratka-1");
        })
      ]).then(([meta,im])=>{
        animalsMeta=meta;animalsImg=im;return true;
      }).catch(()=>{animalsPromise=null;return false;});
    }
    return animalsPromise;
  }
  let carsImg=null,carsMeta=null,carsPromise=null;
  function loadCars(){
    if(carsImg && carsMeta)return Promise.resolve(true);
    if(!window.MESTO_DATA?.v2k)return Promise.resolve(false);
    if(!carsPromise){
      carsPromise=Promise.all([
        fetch(art2k("auta-2k.json?v=anim2-auta-1")).then(r=>{
          if(!r.ok)throw Error("Chýba auta-2k.json");
          return r.json();
        }),
        new Promise((resolve,reject)=>{
          const im=new Image();
          im.decoding="async";
          im.onload=()=>resolve(im);
          im.onerror=()=>reject(Error("Chýba auta-2k.webp"));
          im.src=art2k("auta-2k.webp?v=anim2-auta-1");
        })
      ]).then(([meta,im])=>{
        carsMeta=meta;carsImg=im;return true;
      }).catch(()=>{carsPromise=null;return false;});
    }
    return carsPromise;
  }
  let playImg=null,playMeta=null,playPromise=null;
  function loadPlayground(){
    if(playImg && playMeta)return Promise.resolve(true);
    if(!window.MESTO_DATA?.v2k)return Promise.resolve(false);
    if(!playPromise){
      playPromise=Promise.all([
        fetch(art2k("ihrisko-2k.json?v=z05-ihrisko-1")).then(r=>{
          if(!r.ok)throw Error("Chýba ihrisko-2k.json");
          return r.json();
        }),
        new Promise((resolve,reject)=>{
          const im=new Image();
          im.decoding="async";
          im.onload=()=>resolve(im);
          im.onerror=()=>reject(Error("Chýba ihrisko-2k.webp"));
          im.src=art2k("ihrisko-2k.webp?v=z05-ihrisko-1");
        })
      ]).then(([meta,im])=>{
        playMeta=meta;playImg=im;return true;
      }).catch(()=>{playPromise=null;return false;});
    }
    return playPromise;
  }
  let envImg=null,envMeta=null,envPromise=null;
  function loadEnvironment(){
    if(envImg && envMeta)return Promise.resolve(true);
    if(!window.MESTO_DATA?.v2k)return Promise.resolve(false);
    if(!envPromise){
      envPromise=Promise.all([
        fetch(art2k("prostredie-2k.json?v=etapa-a-1")).then(r=>{
          if(!r.ok)throw Error("Chýba prostredie-2k.json");
          return r.json();
        }),
        new Promise((resolve,reject)=>{
          const im=new Image();
          im.decoding="async";
          im.onload=()=>resolve(im);
          im.onerror=()=>reject(Error("Chýba prostredie-2k.webp"));
          im.src=art2k("prostredie-2k.webp?v=etapa-a-1");
        })
      ]).then(([meta,im])=>{
        envMeta=meta;envImg=im;return true;
      }).catch(()=>{envPromise=null;return false;});
    }
    return envPromise;
  }
  let cableCabinImg=null,cableCabinPromise=null;
  function loadCableCabin(){
    if(cableCabinImg)return Promise.resolve(true);
    if(!window.MESTO_DATA?.v2k)return Promise.resolve(false);
    if(!cableCabinPromise){
      cableCabinPromise=new Promise((resolve,reject)=>{
        const im=new Image();
        im.decoding="async";
        im.onload=()=>{cableCabinImg=im;window.aktivnyOstrov?.paint?.();resolve(true);};
        im.onerror=()=>reject(Error("Chýba lanovka_kabinka.webp"));
        im.src=art2k("shop/lanovka_kabinka.webp?v=doplnky-20261227-1");
      }).catch(()=>{cableCabinPromise=null;return false;});
    }
    return cableCabinPromise;
  }
  const BALON_SPRITE_URL=()=>art2k("shop/balon.webp?v=balon-20261228-1");
  const SHOP_SPRITE_URLS={
    balon:BALON_SPRITE_URL,
    raketa:()=>art2k("shop/raketa.webp?v=vyrez-20261228-1"),
    ovocny_strom_zima:()=>art2k("shop/ovocny_strom_zima.webp?v=vyrez-20261228-1"),
  };
  const FESTIVAL_SPRITES={
    svetla:()=>art2k("sviatky/plaz_svetla.webp?v=vlna-d1b-20261231-1"),
    jar:()=>art2k("sviatky/plaz_jar.webp?v=vlna-d1b-20261231-1"),
    tradicia:()=>art2k("sviatky/plaz_tradicia.webp?v=vlna-d1b-20261231-1"),
    zima:()=>art2k("sviatky/plaz_zima.webp?v=vlna-d1b-20261231-1"),
  };
  let balonGraded=null,balonGradedKey="";
  function bitmapMetrics(){
    const list=[];
    let bytes=0;
    if(cableCabinImg){
      const iw=cableCabinImg.naturalWidth||cableCabinImg.width, ih=cableCabinImg.naturalHeight||cableCabinImg.height;
      const b=iw*ih*4; bytes+=b;
      list.push({name:"shop:lanovka_kabinka",w:iw,h:ih,mib:Math.round(b/1048576*100)/100});
    }
    if(balonGraded && balonGraded.width>1){
      const b=balonGraded.width*balonGraded.height*4; bytes+=b;
      list.push({name:"shop:balon_graded",w:balonGraded.width,h:balonGraded.height,mib:Math.round(b/1048576*100)/100});
    }
    const oKeys=outfit?outfit.split('/'):[];
    for(const [idx,img] of images.entries()){
      const iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height;
      const b=iw*ih*4; bytes+=b;
      list.push({name:"atlas:chodec-"+(oKeys[idx]||idx),w:iw,h:ih,mib:Math.round(b/1048576*100)/100});
    }
    if(residentsImg){
      const iw=residentsImg.naturalWidth||residentsImg.width, ih=residentsImg.naturalHeight||residentsImg.height;
      const b=iw*ih*4; bytes+=b;
      list.push({name:"atlas:obyvatelia-2k",w:iw,h:ih,mib:Math.round(b/1048576*100)/100});
    }
    if(animalsImg){
      const iw=animalsImg.naturalWidth||animalsImg.width, ih=animalsImg.naturalHeight||animalsImg.height;
      const b=iw*ih*4; bytes+=b;
      list.push({name:"atlas:zvieratka-2k",w:iw,h:ih,mib:Math.round(b/1048576*100)/100});
    }
    if(carsImg){
      const iw=carsImg.naturalWidth||carsImg.width, ih=carsImg.naturalHeight||carsImg.height;
      const b=iw*ih*4; bytes+=b;
      list.push({name:"atlas:auta-2k",w:iw,h:ih,mib:Math.round(b/1048576*100)/100});
    }
    if(playImg){
      const iw=playImg.naturalWidth||playImg.width, ih=playImg.naturalHeight||playImg.height;
      const b=iw*ih*4; bytes+=b;
      list.push({name:"atlas:ihrisko-2k",w:iw,h:ih,mib:Math.round(b/1048576*100)/100});
    }
    if(envImg){
      const iw=envImg.naturalWidth||envImg.width, ih=envImg.naturalHeight||envImg.height;
      const b=iw*ih*4; bytes+=b;
      list.push({name:"atlas:prostredie-2k",w:iw,h:ih,mib:Math.round(b/1048576*100)/100});
    }
    if(typeof MestoProstredie!=="undefined" && MestoProstredie.bitmapMetrics){
      const pm=MestoProstredie.bitmapMetrics();
      bytes+=pm.bytes;
      for(const entry of pm.list)list.push(entry);
    }
    if(typeof MestoPocasie!=="undefined" && MestoPocasie.bitmapMetrics){
      const wm=MestoPocasie.bitmapMetrics();
      bytes+=wm.bytes;
      for(const entry of wm.list)list.push(entry);
    }
    if(typeof MestoDetaily!=="undefined" && MestoDetaily.bitmapMetrics){
      const dm=MestoDetaily.bitmapMetrics();
      bytes+=dm.bytes;
      for(const entry of dm.list)list.push(entry);
    }
    let fcBytes=0;
    for(const c of frameCache.values())fcBytes+=c.width*c.height*4;
    for(const c of shopThumbCache.values())fcBytes+=c.width*c.height*4;
    if(fcBytes){
      bytes+=fcBytes;
      list.push({name:"atlas:frameAndTileCache",w:frameCache.size,h:shopThumbCache.size,mib:Math.round(fcBytes/1048576*100)/100});
    }
    if(glowCache.size){
      const b=glowCache.size*32*32*4; bytes+=b;
      list.push({name:`kresba:glowSprites(${glowCache.size})`,w:32*glowCache.size,h:32,mib:Math.round(b/1048576*100)/100});
    }
    return {bytes,mib:Math.round(bytes/1048576*100)/100,list};
  }
  function load(){ return Promise.resolve(); }
  function oval(c,x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  const glowCache=new Map();
  function getGlowSprite(rgb){
    let sp=glowCache.get(rgb);
    if(sp)return sp;
    const c=document.createElement("canvas");
    c.width=32;c.height=32;
    const g=c.getContext("2d");
    const fade=g.createRadialGradient(16,16,0,16,16,16);
    fade.addColorStop(0,"rgba("+rgb+",1)");
    fade.addColorStop(.48,"rgba("+rgb+",.45)");
    fade.addColorStop(1,"rgba("+rgb+",0)");
    g.fillStyle=fade;g.fillRect(0,0,32,32);
    if(glowCache.size>=32)glowCache.clear();
    glowCache.set(rgb,c);
    return c;
  }
  function glow(c,x,y,rx,ry,rgb,strength){
    if(strength<=0.002 || rx<=0.1 || ry<=0.1)return;
    const prevA=c.globalAlpha;
    c.globalAlpha=prevA*Math.min(1,strength);
    c.drawImage(getGlowSprite(rgb),x-rx,y-ry,rx*2,ry*2);
    c.globalAlpha=prevA;
  }
  function drawGarland(c,x1,y1,x2,y2,sag,bulbs,time,alpha=1,scale=1){
    c.save();
    const mx=(x1+x2)/2, my=(y1+y2)/2+sag;
    c.strokeStyle=`rgba(54,48,46,${(.55*alpha).toFixed(3)})`;
    c.lineWidth=.55*scale;
    c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(mx,my,x2,y2);c.stroke();
    c.globalCompositeOperation="screen";
    for(let i=1;i<bulbs;i++){
      const u=i/bulbs, inv=1-u;
      const bx=inv*inv*x1+2*inv*u*mx+u*u*x2;
      const by=inv*inv*y1+2*inv*u*my+u*u*y2;
      const pulse=.72+.28*Math.sin(time*1.9+bx*.09+i*1.3);
      const warm=i%3===0?"255,232,162":i%3===1?"255,196,98":"255,214,126";
      glow(c,bx,by,5.4*scale*pulse,5.4*scale*pulse,warm,.58*alpha*pulse);
      oval(c,bx,by,1.05*scale,1.05*scale,`rgba(255,248,214,${(.92*alpha*pulse).toFixed(3)})`);
    }
    c.restore();
  }
  const shopThumbCache=new Map();
  const SHOP_ICON_MAP={
    kat_mesto:()=>art2k("ikony/obchod/kat_mesto.webp?v=ikony-b1-20261227-1"),
    kat_auta:()=>art2k("ikony/obchod/kat_auta.webp?v=ikony-b1-20261227-1"),
    kat_postavicka:()=>art2k("ikony/obchod/kat_postavicka.webp?v=ikony-b1-20261227-1"),
    kat_stadion:()=>art2k("ikony/obchod/kat_stadion.webp?v=ikony-b1-20261227-1"),
    kat_stavby:()=>art2k("ikony/obchod/kat_stavby.webp?v=ikony-b1-20261227-1"),
    town_meno:()=>art2k("ikony/obchod/town_meno.webp?v=ikony-b1-20261227-1"),
    town_farba:()=>art2k("ikony/obchod/town_farba.webp?v=ikony-b1-20261227-1"),
    lavicka:()=>art2k("ikony/obchod/lavicka.webp?v=ikony-b1-20261227-1"),
    lampa:()=>art2k("ikony/obchod/lampa.webp?v=ikony-b1-20261227-1"),
    zahon:()=>art2k("ikony/obchod/zahon.webp?v=ikony-b1-20261227-1"),
    ovocny_strom:()=>art2k("ikony/obchod/ovocny_strom.webp?v=ikony-b1-20261227-1"),
    ovocny_strom_zima:()=>art2k("ikony/obchod/ovocny_strom_zima.webp?v=ikony-b1-20261227-1"),
    fontana:()=>art2k("ikony/obchod/fontana.webp?v=ikony-b1-20261227-1"),
    socha:()=>art2k("ikony/obchod/socha.webp?v=ikony-b1-20261227-1"),
    ciapka:()=>art2k("ikony/obchod/ciapka.webp?v=ikony-b1-20261227-1"),
    tricko:()=>art2k("ikony/obchod/tricko.webp?v=ikony-b1-20261227-1"),
    okuliare:()=>art2k("ikony/obchod/okuliare.webp?v=ikony-b1-20261227-1"),
    kostym:()=>art2k("ikony/obchod/kostym.webp?v=ikony-b1-20261227-1"),
    noc:()=>art2k("ikony/obchod/noc.webp?v=ikony-b1-20261227-1"),
    jar:()=>art2k("ikony/obchod/jar.webp?v=ikony-b1-20261227-1"),
    jesen:()=>art2k("ikony/obchod/jesen.webp?v=ikony-b1-20261227-1"),
    zima:()=>art2k("ikony/obchod/zima.webp?v=ikony-b1-20261227-1"),
    balon:()=>art2k("ikony/obchod/balon.webp?v=ikony-b1-20261227-1"),
    plaz:()=>art2k("ikony/obchod/plaz.webp?v=ikony-b1-20261227-1"),
    lanovka:()=>art2k("ikony/obchod/lanovka.webp?v=ikony-b1-20261227-1"),
    raketa:()=>art2k("ikony/obchod/raketa.webp?v=ikony-b1-20261227-2"),
    sever:()=>art2k("ikony/obchod/sever.webp?v=ikony-b1-20261227-1"),
    juhozapad:()=>art2k("ikony/obchod/juhozapad.webp?v=ikony-b1-20261227-1"),
    juhovychod:()=>art2k("ikony/obchod/juhovychod.webp?v=ikony-b1-20261227-1"),
    GAR:()=>art2k("ikony/obchod/GAR.webp?v=ikony-b1-20261227-1"),
    TR:()=>art2k("ikony/obchod/TR.webp?v=ikony-b1-20261227-1"),
    F1:()=>art2k("ikony/obchod/F1.webp?v=ikony-b1-20261227-1"),
    F2:()=>art2k("ikony/obchod/F2.webp?v=ikony-b1-20261227-1"),
    F3:()=>art2k("ikony/obchod/F3.webp?v=ikony-b1-20261227-1"),
    F4:()=>art2k("ikony/obchod/F4.webp?v=ikony-b1-20261227-1"),
    breh:()=>art2k("ikony/obchod/breh.webp?v=ikony-b1-20261227-1"),
    pristav:()=>art2k("ikony/obchod/pristav.webp?v=ikony-b1-20261227-1"),
    okruh:()=>art2k("ikony/obchod/okruh.webp?v=ikony-b1-20261227-1"),
    trening:()=>art2k("ikony/obchod/trening.webp?v=ikony-b1-20261227-1"),
    stadion_ohnostroj:()=>art2k("ikony/obchod/stadion_ohnostroj.webp?v=ikony-b1-20261227-2"),
    hudba:()=>art2k("ikony/obchod/hudba.webp?v=ikony-jednotne-20270101-1"),
    atelier:()=>art2k("ikony/obchod/atelier.webp?v=ikony-jednotne-20270101-1"),
    kronika:()=>art2k("ikony/obchod/kronika.webp?v=ikony-jednotne-20270101-1"),
    veda:()=>art2k("ikony/obchod/veda.webp?v=ikony-jednotne-20270101-1"),
    sviatky:()=>art2k("ikony/obchod/sviatky.webp?v=ikony-jednotne-20270101-1"),
    ucitel:()=>art2k("ikony/obchod/ucitel.webp?v=ikony-jednotne-20270101-1"),
  };
  const DOCK_ICON_MAP={
    dok_pokrok:()=>art2k("ikony/dok/dok_pokrok.webp?v=ikony-b2-20261227-1"),
    dok_obchod:()=>art2k("ikony/dok/dok_obchod.webp?v=ikony-b2-20261227-1"),
    dok_rodicia:()=>art2k("ikony/dok/dok_rodicia.webp?v=ikony-b2-20261227-1"),
    dok_dom:()=>art2k("ikony/dok/dok_dom.webp?v=ikony-b2-20261227-1"),
    dok_stavba:()=>art2k("ikony/dok/dok_stavba.webp?v=ikony-b2-20261227-1"),
    dok_minihry:()=>art2k("ikony/dok/dok_minihry.webp?v=ikony-jednotne-20270101-1"),
    park:()=>art2k("ikony/dok/park.webp?v=ikony-b2-20261227-1"),
    uloha_pekar:()=>art2k("ikony/dok/uloha_pekar.webp?v=ikony-b2-20261227-1"),
    uloha_kapitan:()=>art2k("ikony/dok/uloha_kapitan.webp?v=ikony-b2-20261227-1"),
    uloha_babka:()=>art2k("ikony/dok/uloha_babka.webp?v=vlna-b1-20261230-1"),
    uloha_dievca:()=>art2k("ikony/dok/uloha_dievca.webp?v=vlna-b1-20261230-1"),
  };
  const NIGHT_NATIVE_ICONS=new Set(["noc","lampa","kostym","stadion_ohnostroj"]);
  function shopIconUrl(key){
    const getter=SHOP_ICON_MAP[key] || DOCK_ICON_MAP[key];
    return getter?getter():null;
  }
  function loadTransientImg(src){
    return new Promise((resolve,reject)=>{
      const im=new Image();
      im.decoding="async";
      im.onload=()=>resolve(im);
      im.onerror=()=>reject(Error("Chýba "+src));
      im.src=src;
    });
  }
  function drawRoundedRect(ctx,x,y,w,h,r){
    const rr=Math.min(r,w/2,h/2);
    ctx.beginPath();
    ctx.moveTo(x+rr,y);
    ctx.lineTo(x+w-rr,y);
    ctx.quadraticCurveTo(x+w,y,x+w,y+rr);
    ctx.lineTo(x+w,y+h-rr);
    ctx.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);
    ctx.lineTo(x+rr,y+h);
    ctx.quadraticCurveTo(x,y+h,x,y+h-rr);
    ctx.lineTo(x,y+rr);
    ctx.quadraticCurveTo(x,y,x+rr,y);
    ctx.closePath();
  }
  async function shopIcon(c,key,options={}){
    const getter=SHOP_ICON_MAP[key];
    if(!getter)return false;
    const night=Boolean(options.moonlight) && !NIGHT_NATIVE_ICONS.has(key);
    const large=(key==="kat_stadion" && c.canvas.width>300);
    const tw=large?480:288, th=large?320:192;
    const cacheKey=`${key}:${night?1:0}:${tw}`;
    let thumb=shopThumbCache.get(cacheKey);
    if(!thumb){
      const img=await loadTransientImg(getter());
      thumb=document.createElement("canvas");thumb.width=tw;thumb.height=th;
      const g=thumb.getContext("2d");
      g.drawImage(img,0,0,tw,th);
      if(night){
        const s=tw/288;
        // Clip strictly inside the brass-gold medallion rim so outer corners stay transparent.
        const ix=7.5*s, iy=5.5*s, iw=tw-15*s, ih=th-15*s, ir=22.5*s;
        g.save();
        drawRoundedRect(g,ix,iy,iw,ih,ir);
        g.clip();
        g.fillStyle="rgba(24,44,88,.20)";
        g.fillRect(ix,iy,iw,ih);
        if(key==="plaz"){
          g.globalCompositeOperation="screen";
          glow(g,tw*0.58,th*0.33,40*s,40*s,"255,232,148",.62);
        }else if(key==="balon"){
          g.globalCompositeOperation="screen";
          glow(g,tw*0.50,th*0.56,28*s,28*s,"255,204,104",.56);
        }else if(key==="raketa"){
          g.globalCompositeOperation="screen";
          glow(g,tw*0.50,th*0.34,26*s,26*s,"255,220,146",.42);
        }
        g.restore();
      }
      if(shopThumbCache.size>=48)shopThumbCache.delete(shopThumbCache.keys().next().value);
      shopThumbCache.set(cacheKey,thumb);
    }
    c.clearRect(0,0,c.canvas.width,c.canvas.height);
    c.drawImage(thumb,0,0,c.canvas.width,c.canvas.height);
    return true;
  }
  async function housePreview(c,color,stillCurrent=()=>true){
    if(window.MESTO_DATA?.v2k && MestoOstrov.picture2k){
      const img=await MestoOstrov.picture2k("parcels/06_L2.webp",false);
      if(!stillCurrent())return;
      const sample=color && MestoOstrov.tintHome06 ? MestoOstrov.tintHome06(img,color,false) : img;
      const w=c.canvas.width,h=c.canvas.height,sc=h/192;
      const padX=4*sc,padTop=2*sc,padBot=6*sc;
      const rx=padX,ry=padTop,rw=w-padX*2,rh=h-padTop-padBot,rad=26*sc;
      c.clearRect(0,0,w,h);
      // Match the Variant B medallion drop shadow and double rim.
      c.save();
      c.shadowColor="rgba(42,30,14,.22)";
      c.shadowBlur=4.4*sc;
      c.shadowOffsetX=0;
      c.shadowOffsetY=3*sc;
      drawRoundedRect(c,rx,ry,rw,rh,rad);
      c.fillStyle="#efe3c8";
      c.fill();
      c.restore();

      c.save();
      drawRoundedRect(c,rx,ry,rw,rh,rad);
      c.clip();
      const sky=c.createLinearGradient(0,ry,0,ry+rh);
      sky.addColorStop(0,"#cde5ec");sky.addColorStop(.58,"#f5ecd6");sky.addColorStop(1,"#e8dec2");
      c.fillStyle=sky;c.fillRect(rx,ry,rw,rh);
      const meadow=c.createLinearGradient(0,ry+rh*.58,0,ry+rh);
      meadow.addColorStop(0,"#a7be75");meadow.addColorStop(1,"#8eab5b");
      c.fillStyle="rgba(164,185,128,.42)";
      c.beginPath();c.ellipse(rx+rw*.18,ry+rh*.74,rw*.46,rh*.24,0,0,Math.PI*2);c.fill();
      c.fillStyle="rgba(148,172,116,.46)";
      c.beginPath();c.ellipse(rx+rw*.84,ry+rh*.73,rw*.44,rh*.23,0,0,Math.PI*2);c.fill();
      c.fillStyle=meadow;
      c.beginPath();c.ellipse(rx+rw*.5,ry+rh*.98,rw*.86,rh*.38,0,0,Math.PI*2);c.fill();
      const innerPad=10*sc;
      const scale=Math.min((rw-innerPad*2)/sample.width,(rh-innerPad*2)/sample.height);
      const dw=scale*sample.width,dh=scale*sample.height;
      const tmp=document.createElement("canvas");
      tmp.width=Math.max(1,Math.round(dw));tmp.height=Math.max(1,Math.round(dh));
      const tg=tmp.getContext("2d");
      tg.drawImage(sample,0,0,tmp.width,tmp.height);
      tg.save();
      tg.globalCompositeOperation="destination-in";
      const hFade=tg.createLinearGradient(0,0,tmp.width,0);
      hFade.addColorStop(0,"rgba(0,0,0,0)");
      hFade.addColorStop(.12,"rgba(0,0,0,1)");
      hFade.addColorStop(.88,"rgba(0,0,0,1)");
      hFade.addColorStop(1,"rgba(0,0,0,0)");
      tg.fillStyle=hFade;tg.fillRect(0,0,tmp.width,tmp.height);
      const bFade=tg.createLinearGradient(0,0,0,tmp.height);
      bFade.addColorStop(0,"rgba(0,0,0,1)");
      bFade.addColorStop(.88,"rgba(0,0,0,1)");
      bFade.addColorStop(1,"rgba(0,0,0,0)");
      tg.fillStyle=bFade;tg.fillRect(0,0,tmp.width,tmp.height);
      tg.restore();
      c.drawImage(tmp,rx+(rw-dw)/2,ry+(rh-dh)/2+2*sc,dw,dh);
      tmp.width=1;tmp.height=1;
      c.restore();

      const borderOuter=3.5*sc,borderInner=1.5*sc;
      c.save();
      drawRoundedRect(c,rx+borderOuter-sc*.5,ry+borderOuter-sc*.5,rw-(borderOuter-sc*.5)*2,rh-(borderOuter-sc*.5)*2,Math.max(2*sc,rad-borderOuter+sc*.5));
      c.lineWidth=borderInner;
      c.strokeStyle="rgba(255,249,234,.72)";
      c.stroke();
      const rim=c.createLinearGradient(0,ry,0,ry+rh);
      rim.addColorStop(0,"#dfbe82");rim.addColorStop(1,"#b38c52");
      drawRoundedRect(c,rx+borderOuter/2,ry+borderOuter/2,rw-borderOuter,rh-borderOuter,Math.max(2*sc,rad-borderOuter/2));
      c.lineWidth=borderOuter;
      c.strokeStyle=rim;
      c.stroke();
      c.restore();

      if(sample!==img && sample instanceof HTMLCanvasElement){sample.width=1;sample.height=1;}
      return;
    }
  }
  function preview(c,item,options={}){
    c.clearRect(0,0,c.canvas.width,c.canvas.height);
    if(window.MESTO_DATA?.v2k){
      const winter=options.winter || options.season==="zima";
      const mapKey=(item.id==="ovocny_strom" && winter)?"ovocny_strom_zima":item.id;
      return shopIcon(c,mapKey,options);
    }
  }
  const roofClipCaches=new WeakMap();
  function clipBehindRoofs(c,active,x,y,width,height,below,skipId){
    if(!active?.facades?.size)return;
    const left=Math.floor(x-width),right=Math.ceil(x+width);
    const top=Math.floor(y-height-2),bottom=Math.ceil(y+below);
    let cache=roofClipCaches.get(active.facades);
    if(!cache){cache=new Map();roofClipCaches.set(active.facades,cache);}
    const key=(skipId||"")+":"+Math.round(y)+":"+left+":"+right+":"+top+":"+bottom;
    if(cache.has(key)){
      const cached=cache.get(key);
      if(cached)c.clip(cached);
      return;
    }
    const walls=[];
    for(const [fid,wall] of active.facades.entries()){
      if(skipId && fid===skipId)continue;
      if(MestoChodza.behindRoof(wall,y) && wall.x<right && wall.x+wall.w>left && wall.y<bottom && wall.y+wall.h>top){
        walls.push(wall);
      }
    }
    let path=null;
    if(walls.length){
      const spans=[];
      let occluded=false;
      for(let row=top;row<bottom;row++){
        let start=left;
        for(let col=left;col<=right;col++){
          let blocked=false;
          if(col<right){
            for(let wi=0;wi<walls.length;wi++){
              if(active.wallHit(walls[wi],col,row)){blocked=true;break;}
            }
          }
          if(blocked)occluded=true;
          if(col===right || blocked){
            if(col>start)spans.push(start,row,col-start);
            start=col+1;
          }
        }
      }
      if(occluded){
        path=new Path2D();
        for(let i=0;i<spans.length;i+=3)path.rect(spans[i],spans[i+1],spans[i+2],1);
      }
    }
    if(cache.size>=24)cache.delete(cache.keys().next().value);
    cache.set(key,path);
    if(path)c.clip(path);
  }
  function pedestrianFrame(pose,items){
    if(!dressed(items) || pose.cell==null)return null;
    const scale=MestoChodza.scaleAt(pose.y),width=95*scale;
    const half=Boolean(images[0]?.half2k);
    return {image:walkerFrame(pose.cell),width,scale:scale*(half?4:2),w:half?60:120,h:half?68.5:137,animated:true,half};
  }
  // Only rank destinations, never cut streets around overhanging roofs.
  // Sample the resting silhouette at the feet, chest and face in atlas units.
  function visibleStop(active,x,y){
    const unit=MestoChodza.scaleAt(y)*4,side=6*unit;
    for(const wall of active.facades.values()){
      if(x+side<wall.x || x-side>=wall.x+wall.w || y<wall.y || y-60*unit>=wall.y+wall.h ||
        !MestoChodza.behindRoof(wall,y))continue;
      for(const row of [0,16,30,44,53,60]){
        const py=y-row*unit;
        if(active.wallHit(wall,x,py) || active.wallHit(wall,x-side,py) || active.wallHit(wall,x+side,py))return false;
      }
    }
    return true;
  }
  function hitPedestrian(active,pose,wx,wy,padding,object){
    if(!dressed(active?.options?.items || {}) || !active?.options || !pose)return false;
    const frame=pedestrianFrame(pose,active.options.items);
    if(!frame)return false;
    const {image,scale,w,h,animated,half}=frame;
    const px=(wx-pose.x-(pose.offset||0))*pose.facing/scale+w/2,py=(wy-pose.y-(pose.lift||0))/scale+h;
    function visible(x,y){
      for(const wall of active.facades.values()){
        if(MestoChodza.behindRoof(wall,pose.y) && active.wallHit(wall,x,y))return false;
      }
      return true;
    }
    if(px>=0 && px<image.width && py>=0 && py<(animated?image.height:h) &&
      image.getContext("2d").getImageData(Math.floor(px),Math.floor(py),1,1).data[3]>64 && visible(wx,wy))return true;
    // Padding only claims bare ground. A nearby house or decoration keeps its own target.
    const padW=animated?(half?23.75:47.5):w, padH=animated?(half?61.5:123):h;
    if(object || Math.abs(wx-pose.x)>Math.max(padW*scale/2,padding) ||
      Math.abs(wy-(pose.y-padH*scale/2))>Math.max(padH*scale/2,padding))return false;
    return [0.24,0.60,0.86].some(height=>visible(pose.x,pose.y-height*h*scale));
  }
  function pedestrian(c,pose,items,active,zoom=1,weather=null){
    const {x,y,facing,stride,target}=pose;
    const frame=pedestrianFrame(pose,items);
    if(!frame)return;
    const {image,width,scale,w,h,animated,half}=frame;
    const phase=Math.sin(stride*.50);
    const hasUmbrella=Boolean(weather && weather.rain>=0.25 && !active.night && typeof MestoPocasie!=="undefined");
    if(target){
      c.save();c.strokeStyle="#fff2c6";c.lineWidth=1.1;
      if(half && active.facades)clipBehindRoofs(c,active,target[0],target[1],5,3,3);
      c.beginPath();c.ellipse(target[0],target[1],3.7,1.8,0,0,2*Math.PI);c.stroke();c.restore();
    }
    // Keep the actual stride, sprite and touch mask at world scale. Fade the
    // foot ring away as the standing character grows from 10 to 30 CSS px.
    const px=scale*zoom,small=half?Math.max(0,Math.min(1,(30-62*px)/20)):0;
    const rx=small?Math.min(34,Math.max(14,4.9/px)):0;
    c.save();
    if(active.facades){
      const edge=small?1.2/zoom:0;
      const extent=Math.max(width,(image.width-w/2)*scale,rx*scale+edge);
      const below=Math.max(animated?5:1,(image.height-h)*scale,rx*.40*scale+edge);
      clipBehindRoofs(c,active,x,y,extent+1,h*scale+1+(hasUmbrella?20*scale:0),below+1);
    }
    if(animated){
      c.translate(x+(pose.offset||0),y+(pose.lift||0));c.scale(facing*scale,scale);
      const shade=c.createRadialGradient(0,0,0,0,0,1);
      shade.addColorStop(0,active.night?"rgba(23,18,34,.49)":"rgba(67,36,19,.43)");
      shade.addColorStop(1,"rgba(67,36,19,0)");
      c.save();
      const direction=pose.heading||0;
      const stretch=pose.walking?Math.abs(Math.sin(direction)):0;
      c.rotate(pose.walking?Math.atan2(25/59*Math.cos(direction),Math.abs(Math.sin(direction))):0);
      c.scale(pose.walking?16+stretch*13:22,pose.walking?9-stretch*4.5:5.25);c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
      if(half){
        if(small>0){
          c.save();
          c.globalAlpha*=small*(active.night?0.50:0.85);
          c.beginPath();c.ellipse(0,0,rx,rx*.40,0,0,2*Math.PI);
          c.strokeStyle="#153f41";c.lineWidth=2.4/px;c.stroke();
          c.strokeStyle="#ffed9f";c.lineWidth=1.15/px;c.stroke();
          c.restore();
        }
      }
      c.drawImage(image,-w/2,-h);
      if(hasUmbrella){
        c.save();
        c.translate(0,-h*0.70);
        MestoPocasie.drawUmbrella(c,"player",half?2.2:4.0,phase*0.5,false);
        c.restore();
      }
      c.restore();return;
    }
  }
  function drawCheerSparkle(c,x,y,progress,phase,scale=1){
    const env=Math.min(1,progress*8,(1-progress)*3.8);
    if(env<=0.02)return;
    const pulse=0.82+0.18*Math.sin((phase||0)*1.3);
    const lift=progress*7*scale;
    c.save();
    c.translate(x,y-lift);
    // Warm sunlit halo
    c.globalAlpha=env*0.58;
    const rg=c.createRadialGradient(0,0,0.5,0,0,9.5*scale*pulse);
    rg.addColorStop(0,"rgba(255,232,126,.95)");
    rg.addColorStop(0.55,"rgba(255,184,78,.42)");
    rg.addColorStop(1,"rgba(255,168,68,0)");
    c.fillStyle=rg;
    c.beginPath();c.arc(0,0,9.5*scale*pulse,0,Math.PI*2);c.fill();
    // Crisp 4-point storybook golden star
    c.globalAlpha=env*0.95;
    const rOuter=4.8*scale*pulse, rInner=1.75*scale*pulse;
    c.fillStyle="#ffe162";
    c.strokeStyle="#fffbe2";
    c.lineWidth=0.7*scale;
    c.beginPath();
    for(let i=0;i<8;i++){
      const ang=(i*Math.PI)/4-Math.PI/2;
      const rad=i%2===0?rOuter:rInner;
      if(i===0)c.moveTo(Math.cos(ang)*rad,Math.sin(ang)*rad);
      else c.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad);
    }
    c.closePath();c.fill();c.stroke();
    // Two tiny drifting coral & turquoise cheer motes
    const cols=["#f06d4d","#2ca794"];
    for(let i=0;i<2;i++){
      const side=i===0?-1:1;
      const mx=side*(5.2+progress*4.5)*scale;
      const my=(-2.2-progress*4.2+Math.sin((phase||0)+i*2.1)*1.4)*scale;
      c.fillStyle=cols[i];
      c.beginPath();c.arc(mx,my,1.25*scale,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  const LEGACY_RES_VIEW={front:"d0",diag_se:"d1",side:"d2",diag_ne:"d3",back:"d4"};
  function drawResident(c,r,active,weather=null){
    if(!residentsImg || !residentsMeta || !r)return;
    const alpha=r.alpha==null ? 1 : Math.max(0,Math.min(1,r.alpha));
    if(alpha<=0.01)return;
    const rec=residentsMeta.residents?.[r.id];
    const viewKey=LEGACY_RES_VIEW[r.view] || r.view || "d0";
    let rect=null, useV2=false;
    if(rec?.walk){
      useV2=true;
      if(r.moving && !r.cheering){
        const wf=(typeof r.walkFrame==="number"
          ? ((r.walkFrame|0)%8+8)%8
          : (Math.floor(((((r.phase||0)%(Math.PI*2))+Math.PI*2)%(Math.PI*2))/(Math.PI*2)*8)&7));
        rect=rec.walk[wf]?.[viewKey] || rec.idle?.[viewKey] || rec.idle?.d0;
      }else{
        rect=rec.idle?.[viewKey] || rec.idle?.d0;
      }
    }else{
      rect=rec?.views?.[r.view] || rec?.views?.front;
    }
    if(!rect)return;
    const [sx,sy,sw,sh,fcx,fy]=rect;
    const baseScale=residentsMeta.atlas?.scale || 2;
    const sc=MestoChodza.scaleAt(r.y)*(4/baseScale);
    const cheerHop=r.cheering ? (r.cheerHop || 0) : 0;
    const hopPx=cheerHop*7.2;
    const hasUmbrella=Boolean(weather && weather.rain>=0.25 && !active.night && !r.cheering && typeof MestoPocasie!=="undefined");
    c.save();
    if(alpha<1)c.globalAlpha*=alpha;
    if(active.facades){
      const extent=Math.max(fcx,sw-fcx,26)*sc+2+(hasUmbrella?12*sc:0);
      const below=Math.max(5,(sh-fy)*sc+3,8*sc);
      clipBehindRoofs(c,active,r.x,r.y,extent,fy*sc+6+hopPx+(hasUmbrella?24*sc:0),below);
    }
    c.translate(r.x,r.y);
    // Lightweight zero-allocation soft contact shadow matching the player walker
    const stretch=r.moving?(1+0.12*Math.abs(Math.sin(r.phase||0))):(1-0.22*cheerHop);
    const rx=sc*15*stretch, ry=sc*5.2*(1-0.14*cheerHop);
    c.fillStyle=active.night?"rgba(23,18,34,.22)":"rgba(67,36,19,.18)";
    c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fill();
    c.fillStyle=active.night?"rgba(23,18,34,.28)":"rgba(67,36,19,.24)";
    c.beginPath();c.ellipse(0,0,rx*.62,ry*.62,0,0,Math.PI*2);c.fill();

    if(r.cheering){
      c.save();
      c.translate(0,-hopPx);
      const sxMul=1+0.05*(1-cheerHop), syMul=1+0.07*cheerHop;
      c.scale((r.facing||1)*sc*sxMul,sc*syMul);
      c.rotate(Math.sin(r.cheerPhase||0)*0.065);
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality="medium";
      c.drawImage(residentsImg,sx,sy,sw,sh,-fcx,-fy,sw,sh);
      c.restore();
      drawCheerSparkle(c,0,-fy*sc-hopPx-6,r.cheerProgress||0,r.cheerPhase||0,Math.max(0.85,sc*2.6));
      c.restore();return;
    }

    const breath=(!r.moving && !r.cheering && r.idleBreath)?r.idleBreath*0.012:0;
    c.scale((r.facing||1)*sc*(1-breath*0.5),sc*(1+breath));
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality="medium";
    const drawResUmbrella=(sway)=>{
      if(!hasUmbrella)return;
      c.save();
      c.translate(0,-fy*0.66);
      MestoPocasie.drawUmbrella(c,r.id,Math.max(1.5,sw*0.044),sway,false);
      c.restore();
    };
    if(useV2 || !r.moving){
      c.drawImage(residentsImg,sx,sy,sw,sh,-fcx,-fy,sw,sh);
      drawResUmbrella(r.moving?Math.sin(r.phase||0)*0.35:0);
      c.restore();return;
    }
    // Legacy v1 fallback only: hinged lower stride below hip/hem
    const s=Math.sin(r.phase), bob=-Math.abs(s)*2.2;
    const hip=Math.max(8,Math.min(sh-6,Math.round(sh*(rec.hip || 0.74))));
    const lowerH=sh-hip;
    c.translate(0,bob);
    if(r.view==="side"){
      c.save();
      c.translate(s*2.4,hip-fy);
      c.rotate(s*0.075);
      c.drawImage(residentsImg,sx,sy+hip,sw,lowerH,-fcx,0,sw,lowerH);
      c.restore();
      c.save();
      c.rotate(s*0.020);
      c.drawImage(residentsImg,sx,sy,sw,hip+1,-fcx,-fy,sw,hip+1);
      c.restore();
    }else{
      const mid=Math.max(4,Math.min(sw-4,Math.round(fcx)));
      for(const side of [-1,1]){
        const lx=side<0?0:mid, lw=side<0?mid:sw-mid;
        const pivot=lx+lw/2-fcx;
        c.save();
        c.translate(pivot,hip-fy);
        c.rotate(s*side*0.105);
        c.drawImage(residentsImg,sx+lx,sy+hip,lw,lowerH,-lw/2,0,lw,lowerH);
        c.restore();
      }
      c.save();
      c.rotate(s*0.018);
      c.drawImage(residentsImg,sx,sy,sw,hip+1,-fcx,-fy,sw,hip+1);
      c.restore();
    }
    drawResUmbrella(s*0.45);
    c.restore();
  }
  function drawAnimal(c,a,active){
    if(!animalsImg || !animalsMeta || !a)return;
    const sp=animalsMeta.animals?.[a.species];
    const rect=sp?.[a.pose] || sp?.idle || sp?.walk;
    if(!rect)return;
    const [sx,sy,sw,sh,fcx,fy]=rect;
    const baseScale=animalsMeta.atlas?.scale || 2;
    const sc=MestoChodza.scaleAt(a.y)*(4/baseScale);
    c.save();
    if(active.facades){
      const extent=Math.max(fcx,sw-fcx,20)*sc+2;
      const below=Math.max(4,(sh-fy)*sc+3,6*sc);
      clipBehindRoofs(c,active,a.x,a.y,extent,fy*sc+6,below,a.hostId);
    }
    c.translate(a.x,a.y);
    const rx=Math.max(2.5,sw*sc*0.36), ry=Math.max(1.2,sw*sc*0.14);
    if(a.water){
      const rip=1+0.14*Math.sin((a.idleTick||0)*2.4);
      c.strokeStyle=active.night?"rgba(170,224,248,.30)":"rgba(236,252,255,.52)";
      c.lineWidth=1;
      c.beginPath();c.ellipse(0,0,rx*1.12*rip,ry*1.2*rip,0,0,Math.PI*2);c.stroke();
      c.fillStyle=active.night?"rgba(12,32,48,.28)":"rgba(20,66,78,.22)";
      c.beginPath();c.ellipse(0,0,rx*.9,ry*.9,0,0,Math.PI*2);c.fill();
    }else{
      c.fillStyle=active.night?"rgba(23,18,34,.26)":"rgba(67,36,19,.24)";
      c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fill();
    }
    c.translate(0,a.lift||0);
    c.scale((a.facing||1)*sc,sc);
    if(a.moving && !a.water){
      c.rotate(Math.sin(a.phase||0)*0.045);
    }else if(!a.moving && a.species==="holub" && (a.idleTick||0)>0){
      // Subtle rhythmic seed-pecking dip while resting on the plaza
      const peck=Math.pow(Math.max(0,Math.sin((a.idleTick||0)*2.4)),6);
      if(peck>0.02)c.rotate(peck*0.09);
    }
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality="medium";
    c.drawImage(animalsImg,sx,sy,sw,sh,-fcx,-fy,sw,sh);
    c.restore();
  }
  const LEGACY_CAR_VIEW={front:"a0",diag_se:"a2",side:"a4",diag_ne:"a6",back:"a8"};
  function drawCar(c,car,active){
    if(!carsImg || !carsMeta || !car)return;
    const sp=carsMeta.cars?.[car.id];
    const viewKey=LEGACY_CAR_VIEW[car.view] || car.view || "a2";
    const wf=((car.wheelFrame||0)%3+3)%3;
    const rect=sp?.frames ? (sp.frames[wf]?.[viewKey] || sp.frames[0]?.a2) : (sp?.[car.view] || sp?.diag_se);
    if(!rect)return;
    const [sx,sy,sw,sh,fcx,fy]=rect;
    const baseScale=carsMeta.atlas?.scale || 2;
    const CAR_SCALE=1.5;
    const sc=MestoChodza.scaleAt(car.y)*(4/baseScale)*CAR_SCALE;
    const ang=(typeof car.heading==="number")?car.heading:Math.atan2(car.dx||0,car.dy||0);
    const fx=Math.sin(ang), fyDir=Math.cos(ang);
    const rxDir=-fyDir, ryDir=fx; // car's starboard (right) unit vector
    const hl=(sp?.hl || sw*0.44)*sc;
    const hw=(sp?.hw || sw*0.24)*sc;
    const lampH=(sp?.lampH || sh*0.22)*sc;
    const pScale=0.54;
    c.save();
    if(active.facades){
      const extent=Math.max(fcx,sw-fcx,32)*sc+4;
      const below=Math.max(6,(sh-fy)*sc+4,8*sc);
      clipBehindRoofs(c,active,car.x,car.y,extent,fy*sc+4,below);
    }
    c.translate(car.x,car.y);
    // Heading-aligned perspective contact shadow directly under tires (zero allocations!)
    c.save();
    c.transform(fx,fyDir*pScale,rxDir,ryDir*pScale,0,1.2);
    c.fillStyle=active.night?"rgba(14,12,24,.38)":"rgba(44,30,16,.28)";
    c.beginPath();
    c.ellipse(0,0,hl*1.04,hw*1.16,0,0,Math.PI*2);
    c.fill();
    c.restore();
    // Twin warm LED headlight cones at night (drawn beneath sprite, zero gradient allocation!)
    if(active.night && (fx || fyDir)){
      c.save();
      c.globalCompositeOperation="screen";
      for(let s=-1;s<=1;s+=2){
        const across=s*hw*0.58;
        const bx=fx*hl*0.86+rxDir*across;
        const by=(fyDir*hl*0.86+ryDir*across)*pScale-lampH*0.35;
        const tx=bx+fx*40, ty=by+fyDir*28;
        c.fillStyle="rgba(255,238,175,.16)";
        c.beginPath();
        c.moveTo(bx-rxDir*1.5,by-ryDir*0.8);
        c.lineTo(bx+rxDir*1.5,by+ryDir*0.8);
        c.lineTo(tx+rxDir*9.0,ty+ryDir*5.4);
        c.lineTo(tx-rxDir*9.0,ty-ryDir*5.4);
        c.closePath();
        c.fill();
        c.fillStyle="rgba(255,248,215,.13)";
        c.beginPath();
        c.moveTo(bx-rxDir*1.0,by-ryDir*0.6);
        c.lineTo(bx+rxDir*1.0,by+ryDir*0.6);
        c.lineTo(tx+rxDir*4.4-fx*8,ty+ryDir*2.6-fyDir*5.5);
        c.lineTo(tx-rxDir*4.4-fx*8,ty-ryDir*2.6-fyDir*5.5);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
    c.translate(0,car.bob||0);
    // Subtle damped braking/acceleration pitch & cornering roll tilt
    const tilt=(car.pitch||0)*fx+(car.roll||0)*fyDir;
    c.save();
    if(tilt>0.0005 || tilt<-0.0005)c.rotate(tilt);
    c.scale((car.flip?-1:1)*sc,sc);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality="medium";
    c.drawImage(carsImg,sx,sy,sw,sh,-fcx,-fy,sw,sh);
    c.restore();
    // Helper to project a 3D car-local lamp corner (along, across, height) into screen offset
    const lampX=(al,ac)=>fx*al+rxDir*ac;
    const lampY=(al,ac,h)=>(fyDir*al+ryDir*ac)*pScale-h;
    // Twin front crisp warm-white LED dots at night
    if(active.night && fyDir>-0.65){
      c.fillStyle="rgba(255,250,224,.88)";
      for(let s=-1;s<=1;s+=2){
        c.beginPath();
        c.arc(lampX(hl*0.92,s*hw*0.58),lampY(hl*0.92,s*hw*0.58,lampH),1.5,0,Math.PI*2);
        c.fill();
      }
    }
    // Twin rear red LED brake / tail lights (bright when yielding, subtle at night)
    if((active.night || car.yielding) && fyDir<0.65){
      c.fillStyle=car.yielding?"rgba(255,64,48,.88)":"rgba(255,82,64,.48)";
      const r=car.yielding?1.75:1.3;
      for(let s=-1;s<=1;s+=2){
        c.beginPath();
        c.arc(lampX(-hl*0.90,s*hw*0.60),lampY(-hl*0.90,s*hw*0.60,lampH*1.04),r,0,Math.PI*2);
        c.fill();
      }
    }
    // Pre-junction blinking amber turn signal on active turning side
    if(car.blinker && car.blinkOn){
      const side=car.blinker>0?1:-1;
      const drawBlink=(al,ac,h)=>{
        const px=lampX(al,ac), py=lampY(al,ac,h);
        c.fillStyle="rgba(255,180,32,.36)";
        c.beginPath();c.arc(px,py,3.4,0,Math.PI*2);c.fill();
        c.fillStyle="#ffae1a";
        c.beginPath();c.arc(px,py,1.5,0,Math.PI*2);c.fill();
      };
      if(fyDir>-0.75)drawBlink(hl*0.92,side*hw*0.72,lampH*0.96);
      if(fyDir<0.75)drawBlink(-hl*0.88,side*hw*0.72,lampH*1.02);
    }
    // Brief playful tap-to-turn horn ripple when player flips a car
    if(car.nudge>0){
      const u=1-car.nudge, al=Math.sin(car.nudge*Math.PI)*0.85;
      c.save();
      c.strokeStyle=`rgba(255,244,186,${al.toFixed(3)})`;
      c.lineWidth=1.5;
      c.beginPath();
      c.arc(0,-fy*sc-4-u*4,6+u*10,-Math.PI*0.85,-Math.PI*0.15);
      c.stroke();
      c.restore();
    }
    c.restore();
  }
  function drawDoor(c,d,active,view){
    if(!d || !active?.scene || !(d.open>0.004))return;
    const {wx,wy,w,h,kind,skewY,open}=d;
    if(view && (wx+w+18<view.left || wx-18>view.right || wy+h+24<view.top || wy-8>view.bottom))return;
    const night=Boolean(active.night);
    const arch=kind==="a" || kind==="ad";
    const dbl=kind==="d" || kind==="ad";
    const slide=kind==="sl";

    c.save();
    if(active.facades){
      clipBehindRoofs(c,active,wx+w/2,wy+h,w/2+6,h+6,6,d.id);
    }

    // 1. Strict doorway opening clip -> 0 px facade shift outside jamb!
    c.save();
    c.beginPath();
    if(arch){
      const archH=Math.min(h*0.36,w*0.46);
      c.moveTo(wx,wy+h);
      c.lineTo(wx,wy+archH);
      c.ellipse(wx+w/2,wy+archH,w/2,archH,0,Math.PI,0,false);
      c.lineTo(wx+w,wy+h);
      c.closePath();
    }else if(Math.abs(skewY||0)>0.01){
      const dy=skewY*w, tl=Math.max(0,-dy), tr=Math.max(0,dy);
      c.moveTo(wx,wy+tl);
      c.lineTo(wx+w,wy+tr);
      c.lineTo(wx+w,wy+h-tl);
      c.lineTo(wx,wy+h-tr);
      c.closePath();
    }else{
      c.rect(wx,wy,w,h);
    }
    c.clip();

    // 2. Recessed interior foyer (deep warm shade by day, soft warm lantern glow at night)
    if(night){
      const rg=c.createRadialGradient(wx+w*0.5,wy+h*0.42,1,wx+w*0.5,wy+h*0.46,Math.max(w,h)*0.72);
      rg.addColorStop(0,"#ffe08c");
      rg.addColorStop(0.55,"#d28d3e");
      rg.addColorStop(1,"#6c3f1d");
      c.fillStyle=rg;
      c.fillRect(wx,wy,w,h);
    }else{
      const lg=c.createLinearGradient(wx,wy,wx,wy+h);
      lg.addColorStop(0,"#21150e");
      lg.addColorStop(0.52,"#342217");
      lg.addColorStop(1,"#4d3422");
      c.fillStyle=lg;
      c.fillRect(wx,wy,w,h);
    }
    // Soft lintel depth shadow along top of jamb
    const lintelH=Math.max(2,h*0.16);
    const sg=c.createLinearGradient(wx,wy,wx,wy+lintelH);
    sg.addColorStop(0,night?"rgba(16,10,6,.36)":"rgba(14,9,6,.52)");
    sg.addColorStop(1,"rgba(14,9,6,0)");
    c.fillStyle=sg;
    c.fillRect(wx,wy,w,lintelH);

    // 3. Draw real painted door leaf(ves) sampled live from active.scene (0.00 MiB RAM!)
    const src=active.scene;
    const drawLeaf=(sx,sw,hingeLeft)=>{
      const fw=Math.max(1.2,sw*Math.cos(open*1.10));
      const slices=4;
      const sliceSrcW=sw/slices;
      const sliceDstW=fw/slices;
      const baseX=hingeLeft ? wx : (wx+w-fw);
      c.imageSmoothingEnabled=true;
      c.imageSmoothingQuality="medium";
      for(let i=0;i<slices;i++){
        const u=(i+0.5)/slices;
        const depth=hingeLeft ? u : (1-u);
        const topIn=h*0.095*open*depth;
        const botIn=h*0.045*open*depth;
        const dx=baseX+i*sliceDstW;
        const dy=wy+topIn;
        const dh=Math.max(2,h-topIn-botIn);
        const srcX=sx+i*sliceSrcW;
        c.drawImage(src,srcX,wy,sliceSrcW,h,dx,dy,sliceDstW+0.25,dh);
        // Subtle inward angle darkening
        const shadeA=(night?0.12:0.26)*(0.45+0.55*depth)*open;
        if(shadeA>0.01){
          c.fillStyle=`rgba(18,11,7,${shadeA.toFixed(3)})`;
          c.fillRect(dx,dy,sliceDstW+0.25,dh);
        }
      }
      // Subtle bevel edge highlight along swinging free edge
      const ex=hingeLeft ? (wx+fw) : (wx+w-fw);
      const y0e=wy+h*0.085*open, y1e=wy+h*(1-0.042*open);
      c.strokeStyle=night?"rgba(255,224,152,.78)":"rgba(154,118,84,.68)";
      c.lineWidth=0.85;
      c.beginPath();c.moveTo(ex,y0e);c.lineTo(ex,y1e);c.stroke();
    };

    if(slide){
      const half=w/2, shift=half*open*0.76;
      c.drawImage(src,wx,wy,half,h,wx-shift,wy,half,h);
      c.drawImage(src,wx+half,wy,half,h,wx+half+shift,wy,half,h);
      c.strokeStyle=night?"rgba(255,232,175,.72)":"rgba(230,245,255,.65)";
      c.lineWidth=0.8;
      c.beginPath();
      c.moveTo(wx+half-shift,wy);c.lineTo(wx+half-shift,wy+h);
      c.moveTo(wx+half+shift,wy);c.lineTo(wx+half+shift,wy+h);
      c.stroke();
    }else if(dbl){
      const half=w/2;
      drawLeaf(wx,half,true);
      drawLeaf(wx+half,half,false);
    }else{
      drawLeaf(wx,w,true);
    }
    c.restore();

    // 4. Soft feathered golden doorstep light spill at night (never shifts facade)
    if(night && open>0.05){
      const cx=wx+w/2, by=wy+h;
      const rx=w*0.85, ry=Math.max(5,w*0.44);
      c.save();
      c.globalCompositeOperation="screen";
      const sg2=c.createRadialGradient(cx,by+ry*0.25,1,cx,by+ry*0.35,rx);
      sg2.addColorStop(0,`rgba(255,216,126,${(0.36*open).toFixed(3)})`);
      sg2.addColorStop(0.55,`rgba(255,196,96,${(0.16*open).toFixed(3)})`);
      sg2.addColorStop(1,"rgba(255,180,80,0)");
      c.fillStyle=sg2;
      c.beginPath();
      c.ellipse(cx,by+ry*0.35,rx,ry,0,0,Math.PI*2);
      c.fill();
      c.restore();
    }
    c.restore();
  }
  function drawPlayItem(c,k,active){
    if(!playImg || !playMeta || !k)return;
    const baseScale=playMeta.atlas?.scale || 2;
    const scBase=MestoChodza.scaleAt(k.y);
    if(k.kind==="ball"){
      const rect=playMeta.ball;
      if(!rect)return;
      const [sx,sy,sw,sh,fcx,fy]=rect;
      const sc=scBase*(4/baseScale);
      const r=Math.max(2,sw*sc*0.44);
      c.save();
      if(active.facades){
        clipBehindRoofs(c,active,k.x,k.y,r+4,r*2+(k.z||0)+6,6,k.hostId);
      }
      c.translate(k.x,k.y);
      // Ground shadow shrinks softly as ball arcs into the air
      const shScale=Math.max(0.5,1-(k.z||0)*0.032);
      c.fillStyle="rgba(48,32,18,.26)";
      c.beginPath();c.ellipse(0,0.8,r*shScale,r*0.36*shScale,0,0,Math.PI*2);c.fill();
      c.translate(0,-(k.z||0)-r*0.7);
      if(k.spin)c.rotate(k.spin);
      c.scale(sc,sc);
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality="medium";
      c.drawImage(playImg,sx,sy,sw,sh,-fcx,-fy,sw,sh);
      c.restore();
      return;
    }
    const kid=playMeta.kids?.[k.id];
    const rect=kid?.[k.pose] || kid?.front;
    if(!rect)return;
    const [sx,sy,sw,sh,fcx,fy]=rect;
    // Matches approved 17.2 world-px child proportion on parcel 14 (y ~ 945)
    const sc=scBase*(4.5/baseScale);
    c.save();
    if(active.facades){
      const extent=Math.max(fcx,sw-fcx,16)*sc+2;
      const below=Math.max(4,(sh-fy)*sc+3,6*sc);
      clipBehindRoofs(c,active,k.x,k.y,extent,fy*sc+6-(k.lift||0),below,k.hostId);
    }
    c.translate(k.x,k.y);
    const shScale=Math.max(0.65,1-Math.abs(k.lift||0)*0.07);
    const rx=Math.max(2.6,sw*sc*0.34)*shScale, ry=Math.max(1.2,sw*sc*0.13)*shScale;
    c.fillStyle="rgba(56,34,18,.24)";
    c.beginPath();c.ellipse(0,0.5,rx,ry,0,0,Math.PI*2);c.fill();
    c.translate(0,k.lift||0);
    c.scale((k.facing||1)*sc,sc);
    if(k.moving){
      c.rotate(Math.sin(k.phase||0)*0.055);
    }
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality="medium";
    c.drawImage(playImg,sx,sy,sw,sh,-fcx,-fy,sw,sh);
    c.restore();
    if(k.cheering){
      drawCheerSparkle(c,k.x,k.y-fy*sc+(k.lift||0)-5,k.cheerProgress||0,k.phase||0,0.78);
    }
  }
  function drawBuildReactions(c,reactions,active,view){
    if(!reactions || !reactions.length)return;
    const night=Boolean(active?.night);
    const colors=["#f3a229","#2ca794","#f06d4d","#ffdf60","#fff7dc"];
    c.save();
    for(const b of reactions){
      if(!b || !b.showBurst)continue;
      const u=b.progress;
      if(u<0 || u>=1)continue;
      if(view && (b.x+160<view.left || b.x-160>view.right || b.y+120<view.top || b.y-220>view.bottom))continue;
      const env=Math.min(1,u*7.5,(1-u)*3.4);
      const scale=Math.max(0.95,Math.min(1.5,Math.hypot(b.w||120,b.h||110)/165));
      const ox=b.x, oy=b.y-(b.h||100)*0.45;
      c.save();
      c.translate(ox,oy);
      // Warm painterly sunlit glow over newly built/upgraded roof
      c.save();
      c.globalCompositeOperation="screen";
      const glowR=(58+u*30)*scale;
      const rg=c.createRadialGradient(0,-8*scale,4,0,-8*scale,glowR);
      rg.addColorStop(0,`rgba(255,238,158,${((night?0.44:0.34)*env).toFixed(3)})`);
      rg.addColorStop(0.55,`rgba(255,196,98,${((night?0.22:0.17)*env).toFixed(3)})`);
      rg.addColorStop(1,"rgba(255,180,80,0)");
      c.fillStyle=rg;
      c.beginPath();c.arc(0,-8*scale,glowR,0,Math.PI*2);c.fill();
      c.restore();

      // 28 festive warm ribbons & 4-point stars rising cleanly in an arc (+0.00 MiB RAM)
      for(let i=0;i<28;i++){
        const a=i*2.39996;
        const speed=(26+(i%6)*7.0)*scale;
        const dt=u-(i%5)*0.024;
        if(dt<=0)continue;
        const alpha=Math.min(1,dt*10,(1-u)*3.6);
        if(alpha<=0.02)continue;
        const px=Math.sin(a)*(18*scale+speed*dt);
        const py=-(22+54*scale+speed*0.95)*dt+80*scale*dt*dt+Math.cos(a)*6*scale;
        c.save();
        c.globalAlpha=alpha;
        c.translate(px,py);
        c.rotate(a+dt*(5.5+(i%7)));
        c.scale(0.68+0.32*Math.cos(a+dt*11),1);
        const col=colors[i%colors.length];
        if(i%3){
          c.fillStyle=col;
          c.fillRect(-1.6*scale,-3.2*scale,3.2*scale,6.4*scale);
        }else{
          c.fillStyle=col;
          c.strokeStyle="#fffbe0";
          c.lineWidth=0.75*scale;
          c.beginPath();
          for(let j=0;j<8;j++){
            const rad=(j%2?2.0:4.8)*scale;
            const ang=j*Math.PI/4;
            if(j===0)c.moveTo(rad*Math.cos(ang),rad*Math.sin(ang));
            else c.lineTo(rad*Math.cos(ang),rad*Math.sin(ang));
          }
          c.closePath();c.fill();c.stroke();
        }
        c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  function cableProgress(time){
    // One 26 s trip, with zero speed only at each reversal.
    return .5-.5*Math.cos((time%26)*Math.PI/13);
  }
  function draw(c,active,t,reducedMotion,walker,harbourPhase=1,harbourStep,view,crowd,animals,cars,doors,playground,reactions,companion){
    const {items:m,stages}=active.options,night=active.night;
    const time=reducedMotion ? 0 : t;
    if(window.MESTO_DATA?.v2k){
      const modalCovered=Boolean(globalThis.document?.querySelector?.("#mesto-dialog[open], #rodic-dialog[open], #napoveda[open], #profil-dialog[open]"));
      if(modalCovered){
        // Keep night caches warmed for honest bitmapMetrics() & keep dressed player walker rendered for V07 wardrobe tests,
        // while pausing hidden heavy per-frame animations/gradients behind opaque full-screen dialogs.
        if(typeof MestoProstredie!=="undefined"){
          MestoProstredie.drawUnderActors(c,active,time,reducedMotion,view,envImg,envMeta,animals);
          MestoProstredie.drawSkyClouds(c,active,time,reducedMotion,view,envImg,envMeta,null);
        }
        if(walker && dressed(m)){
          c.save();
          pedestrian(c,walker,m,active,view?.scale,null);
          if(companion?.species && animalsImg && animalsMeta)drawAnimal(c,companion,active);
          c.restore();
        }
        return;
      }
      const inView=(px,py,rx=40,ry=rx)=>!view || (px+rx>=view.left && px-rx<=view.right && py+ry>=view.top && py-ry<=view.bottom);
      c.save();
      const weather=typeof MestoPocasie!=="undefined" ? MestoPocasie.sample(active,time,reducedMotion) : null;
      // 1. Etapa A: Rich live central fountain, garden fountain, pond ripples, surf foam, moonlight path & painted boats
      if(typeof MestoProstredie!=="undefined"){
        MestoProstredie.drawUnderActors(c,active,time,reducedMotion,view,envImg,envMeta,animals);
      }
      if(weather){
        MestoPocasie.drawGroundEffects(c,active,time,reducedMotion,view,weather);
      }

      // 2. Gentle gliding sea gulls in upper 2K summer sky (y=48..205)
      if(!reducedMotion && (!view || view.top<=225)){
        const span=2960;
        c.lineCap="round";
        for(let i=0;i<5;i++){
          const speed=18+i*4.5, pos=((i*530+time*speed)%span+span)%span;
          const gx=pos-120, gy=58+i*30+Math.sin(time*.55+i*2.2)*9;
          if(!inView(gx,gy,18,12))continue;
          const fade=Math.max(0,Math.min(1,pos/180,(span-pos)/180));
          if(fade<=.01)continue;
          const flap=Math.sin(time*4.8+i*3.1)*3.2;
          const s=5.5+i*.6;
          c.save();c.globalAlpha=fade*(night?.45:.82);
          c.beginPath();
          c.moveTo(gx-s*1.6,gy+flap);c.quadraticCurveTo(gx-s*.6,gy-s*.5,gx,gy);
          c.quadraticCurveTo(gx+s*.6,gy-s*.5,gx+s*1.6,gy+flap);
          c.strokeStyle=night?"rgba(160,190,220,.7)":"#ffffff";c.lineWidth=1.8;c.stroke();
          c.restore();
        }
      }

      // 2b. Z04 · Dvere — Live 3D perspective swinging/sliding doors strictly clipped to jamb (0.00 MiB RAM!)
      if(doors && doors.length && active.scene){
        for(const dr of doors)drawDoor(c,dr,active,view);
      }

      // 3. Unified Y-sorted actors: player walker + Z01 residents + Z02 animals + Z03 vehicles + Z05 kids!
      const actors=[];
      if(walker && dressed(m))actors.push({y:walker.y,kind:0,pose:walker});
      if(companion?.species && animalsImg && animalsMeta && dressed(m))actors.push({y:companion.y,kind:2,pose:companion});
      if(crowd && crowd.length && residentsImg && residentsMeta){
        for(const r of crowd){
          if(view && (r.x+36<view.left || r.x-36>view.right || r.y+14<view.top || r.y-68>view.bottom))continue;
          actors.push({y:r.y,kind:1,pose:r});
        }
      }
      if(animals && animals.length && animalsImg && animalsMeta){
        for(const an of animals){
          if(view && (an.x+28<view.left || an.x-28>view.right || an.y+12<view.top || an.y-36>view.bottom))continue;
          actors.push({y:an.y,kind:2,pose:an});
        }
      }
      if(cars && cars.length && carsImg && carsMeta){
        for(const cr of cars){
          if(view && (cr.x+56<view.left || cr.x-56>view.right || cr.y+28<view.top || cr.y-46>view.bottom))continue;
          actors.push({y:cr.y,kind:3,pose:cr});
        }
      }
      if(playground && playground.length && playImg && playMeta){
        for(const pk of playground){
          if(view && (pk.x+24<view.left || pk.x-24>view.right || pk.y+12<view.top || pk.y-34>view.bottom))continue;
          actors.push({y:pk.y,kind:4,pose:pk});
        }
      }
      if(m.lampa && active.lampPostSprites && active.extraLamps?.length){
        for(const lp of active.extraLamps){
          if(!lp.foreground)continue;
          if(view && (lp.footX+44<view.left || lp.footX-44>view.right || lp.footY+12<view.top || lp.footY-96>view.bottom))continue;
          actors.push({y:lp.footY,kind:5,lamp:lp});
        }
      }
      actors.sort((a,b)=>a.y-b.y);
      for(const a of actors){
        if(a.kind===0)pedestrian(c,a.pose,m,active,view?.scale,weather);
        else if(a.kind===1)drawResident(c,a.pose,active,weather);
        else if(a.kind===2)drawAnimal(c,a.pose,active);
        else if(a.kind===3)drawCar(c,a.pose,active);
        else if(a.kind===5){
          const lp=a.lamp;
          c.save();
          c.fillStyle=night?"rgba(16,22,20,0.16)":"rgba(16,22,20,0.24)";
          c.beginPath();
          c.ellipse(lp.footX,lp.footY,11*lp.scale,3.6*lp.scale,0,0,Math.PI*2);
          c.fill();
          c.drawImage(active.lampPostSprites,lp.sx,0,lp.sw,102,lp.dx,lp.dy,lp.dw,lp.dh);
          c.restore();
        }
        else drawPlayItem(c,a.pose,active);
      }
      if(m.lampa && active.extraLamps?.length){
        const nfL=active.nightFraction || (night?1:0);
        const lampStr=active.phase==="svitanie" ? nfL*0.55 : active.phase==="sumrak" ? Math.max(nfL,0.45) : nfL;
        if(lampStr>0.08){
          c.save();
          c.globalCompositeOperation="screen";
          for(const lp of active.extraLamps){
            if(!lp.foreground)continue;
            if(view && (lp.lx+28<view.left || lp.lx-28>view.right || lp.ly+28<view.top || lp.ly-28>view.bottom))continue;
            glow(c,lp.lx,lp.ly,24,24,"255,214,118",0.72*lampStr);
            glow(c,lp.lx,lp.ly,10,10,"255,242,186",0.54*lampStr);
          }
          c.restore();
        }
      }

      // 3b. Z06 · Reakcie na stavbu — Brief joyful sparkle/confetti shimmer over newly built/upgraded structures
      if(!reducedMotion && reactions && reactions.length){
        drawBuildReactions(c,reactions,active,view);
      }

      // 4. Phase 5: Live 2K painted cable car cabin along NW mountain track (lanovka)
      if(m.lanovka && window.MESTO_DATA.lanovkaTrack){
        loadCableCabin();
        if(cableCabinImg){
          const tr=window.MESTO_DATA.lanovkaTrack;
          const p=reducedMotion ? 0.5 : cableProgress(time);
          const seg=p<0.5 ? p*2 : (p-0.5)*2;
          const a=p<0.5 ? tr.lower : tr.mid;
          const b=p<0.5 ? tr.mid : tr.upper;
          const cx=a[0]+(b[0]-a[0])*seg;
          const cy=a[1]+(b[1]-a[1])*seg;
          const sway=reducedMotion ? 0 : Math.sin(time*2.2)*0.045;
          const drawW=24, drawH=34;
          c.save();
          c.translate(cx,cy);
          // Steel pulley & cable grip riding on track
          c.strokeStyle=night?"#6d7c8a":"#2d3840";c.lineWidth=1.5;
          c.beginPath();c.moveTo(-4,-1);c.lineTo(4,-1);c.stroke();
          c.rotate(sway);
          if(night){
            c.save();c.globalCompositeOperation="screen";
            glow(c,0,22,22,16,"255,198,104",.48);
            c.restore();
          }
          if(night)c.globalAlpha=0.88;
          c.drawImage(cableCabinImg,-drawW/2,-2,drawW,drawH);
          if(night){
            c.globalAlpha=1;
            c.save();c.globalCompositeOperation="screen";
            // Subtle warm amber window panes aligned inside the painted cabin
            c.fillStyle="rgba(255,216,118,.82)";
            c.fillRect(-7.5,18,4.2,5.5);
            c.fillRect(-2.0,18.5,4.2,5.5);
            c.fillRect(3.4,18,3.6,5.0);
            glow(c,0,21,12,8,"255,206,102",.42);
            c.restore();
          }
          c.restore();
        }
      }

      // 5. Phase 5: Garden fountain spray is rendered by MestoProstredie.drawUnderActors

      // 5b. Phase 7 + Etapa C: Soft rising chimney steam wisps on built factories (F1-F4) with exact per-level painted chimneys
      const wind=typeof MestoDetaily!=="undefined" ? MestoDetaily.wind(time,weather) : {x:0.18};
      const windShift=wind.x*42;
      if(!reducedMotion && active.facades){
        const activeSet=new Set(active.options?.factoryActive || []);
        const FACTORY_CHIMNEYS={
          F1:{rgb:"255,246,236",levels:{1:[[0.62,0.08]],2:[[0.74,0.10]],3:[[0.33,0.15],[0.79,0.19]],4:[[0.33,0.12],[0.76,0.13]],5:[[0.79,0.12],[0.85,0.17]]}},
          F2:{rgb:"250,248,255",levels:{1:[[0.14,0.04]],2:[[0.46,0.06],[0.78,0.15]]}},
          F3:{rgb:"244,250,255",levels:{3:[[0.18,0.15],[0.73,0.09]]}},
          F4:{rgb:"216,246,255",levels:{1:[[0.62,0.09]],3:[[0.72,0.11]]}},
        };
        c.save();
        let sIdx=0;
        for(const [fid,cfg] of Object.entries(FACTORY_CHIMNEYS)){
          const lv=active.levels?.[fid] || 0;
          const pts=cfg.levels[lv];
          if(!pts)continue;
          const it=active.facades.get(fid);
          if(!it)continue;
          const busy=activeSet.has(fid);
          const count=busy?4:3;
          const spd=busy?0.46:0.32;
          for(const [rx,ry] of pts){
            const sx=it.x+it.w*rx, sy=it.y+it.h*ry;
            for(let i=0;i<count;i++){
              const ph=(time*spd+i/count+sIdx*0.17)%1;
              const al=Math.sin(ph*Math.PI)*(busy?(night?0.22:0.38):(night?0.13:0.25));
              c.fillStyle=`rgba(${cfg.rgb},${al.toFixed(3)})`;
              c.beginPath();
              c.arc(sx+ph*(10+windShift)+Math.sin(time*1.3+i+sIdx)*3,sy-ph*28,3.2+ph*7.8,0,Math.PI*2);
              c.fill();
            }
            sIdx++;
          }
        }
        c.restore();
      }

      // 6. Phase 5+7: Turquoise wake shimmer + gentle funnel smoke on moored cargo ship in Harbor (pristav >= 7)
      if(active.harbourProgress>=7 && window.MESTO_DATA.extensions?.pristav){
        const pr=window.MESTO_DATA.extensions.pristav.stages.s3;
        const hx=pr.x+pr.w*0.72, hy=pr.y+pr.h*0.76;
        c.save();c.globalCompositeOperation="screen";
        for(let i=0;i<2;i++){
          const ph=(time*0.45+i*0.5)%1;
          c.strokeStyle=`rgba(235,252,255,${((1-ph)*(night?0.18:0.34)).toFixed(3)})`;
          c.lineWidth=1.4;
          c.beginPath();
          c.ellipse(hx,hy,48+ph*28,7+ph*6,0,0,Math.PI*2);
          c.stroke();
        }
        c.restore();
        if(!reducedMotion){
          const fx=pr.x+pr.w*0.888, fy=pr.y+pr.h*0.385;
          c.save();
          for(let i=0;i<3;i++){
            const ph=(time*0.34+i/3)%1;
            const al=Math.sin(ph*Math.PI)*(night?0.14:0.26);
            c.fillStyle=`rgba(238,244,250,${al.toFixed(3)})`;
            c.beginPath();
            c.arc(fx+ph*(9+windShift)+Math.sin(time+i)*2.5,fy-ph*24,3.0+ph*6.5,0,Math.PI*2);
            c.fill();
          }
          c.restore();
        }
      }

      // 7. Phase 5: Subtle venting cryo-steam + interactive 4.5s static fire test on SpaceX Starship (raketa)
      if(m.raketa && window.MESTO_DATA.shop?.raketa && !reducedMotion){
        const rk=window.MESTO_DATA.shop.raketa;
        const rx=rk.x+rk.w*0.58, ry=rk.y+rk.h*0.72;
        const softPuff=(px,py,r,rgb,al)=>{
          if(al<=0.004 || r<=0.5)return;
          const pg=c.createRadialGradient(px,py,0,px,py,r);
          pg.addColorStop(0,`rgba(${rgb},${al.toFixed(3)})`);
          pg.addColorStop(0.45,`rgba(${rgb},${(al*0.62).toFixed(3)})`);
          pg.addColorStop(1,`rgba(${rgb},0)`);
          c.fillStyle=pg;
          c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();
        };
        c.save();
        for(let i=0;i<3;i++){
          const ph=(time*0.38+i/3)%1;
          const al=Math.sin(ph*Math.PI)*(night?0.20:0.34);
          softPuff(rx+ph*(10+windShift)+Math.sin(time+i)*3,ry-ph*22,7+ph*12,"240,247,255",al);
        }
        const fireAge=active.rocketFireAt!=null ? time-active.rocketFireAt : -1;
        if(fireAge>=0 && fireAge<=4.5){
          const nx=rk.x+126, ny=rk.y+266;
          if(fireAge<0.7){
            // Phase 1: Rapid cryo-steam deluge + amber pad warning beacon
            const k=fireAge/0.7;
            const blink=Math.sin(fireAge*28)>0?1:0.35;
            c.save();c.globalCompositeOperation="screen";
            glow(c,nx,ny+12,26,14,"255,194,88",.55*blink);
            c.restore();
            for(let i=0;i<14;i++){
              const dir=i%2?1:-1;
              const u=((fireAge*1.7)+i*0.09)%1;
              softPuff(
                nx+dir*(6+u*48)+windShift*u*0.18,
                ny+24-u*12+Math.sin(i*2.3)*5,
                10+u*22,
                "238,246,255",
                (1-u)*0.58*k
              );
            }
          }else if(fireAge<3.2){
            // Phase 2: Full Raptor ignition flame inside launch table + feathered glowing exhaust billows
            const env=fireAge<0.95?(fireAge-0.7)/0.25:fireAge>2.85?(3.2-fireAge)/0.35:1;
            const flk=0.88+0.12*Math.sin(fireAge*47)*Math.cos(fireAge*31);
            const pwr=Math.max(0,Math.min(1,env))*flk;
            // Outer billowing white/cool steam clouds pushed horizontally out of flame trench
            for(let i=0;i<22;i++){
              const dir=i%2?1:-1;
              const u=((fireAge*1.45)+i*0.145)%1;
              const bx=nx+dir*(12+u*98)+windShift*u*0.35;
              const by=ny+26-u*30+Math.sin(fireAge*5.2+i*1.7)*6;
              const rr=14+u*32;
              const al=(1-u*0.86)*(u<0.35?0.62:0.46)*env;
              if(u<0.42){
                softPuff(bx,by,rr,"255,214,148",al);
              }else{
                softPuff(bx,by,rr,"238,245,252",al);
              }
            }
            // Bright Raptor plume core between launch-table legs & pad bounce glow
            c.save();c.globalCompositeOperation="screen";
            glow(c,nx,ny+24,78*pwr,34*pwr,"255,152,54",.72*env);
            glow(c,nx,ny+16,34*pwr,24*pwr,"255,224,142",.88*env);
            glow(c,nx,ny-30,44*pwr,64*pwr,"255,198,118",night?.48*env:.20*env);
            const pg=c.createLinearGradient(nx,ny-4,nx,ny+30*pwr);
            pg.addColorStop(0,`rgba(235,248,255,${(0.95*env).toFixed(3)})`);
            pg.addColorStop(0.35,`rgba(255,212,118,${(0.92*env).toFixed(3)})`);
            pg.addColorStop(1,`rgba(255,126,34,0)`);
            c.fillStyle=pg;
            c.beginPath();
            c.moveTo(nx-8,ny-4);c.lineTo(nx+8,ny-4);
            c.lineTo(nx+16*pwr,ny+30*pwr);c.lineTo(nx-16*pwr,ny+30*pwr);
            c.closePath();c.fill();
            // White-blue supersonic shock diamond core
            const cg=c.createLinearGradient(nx,ny-4,nx,ny+20*pwr);
            cg.addColorStop(0,`rgba(255,255,255,${(0.98*env).toFixed(3)})`);
            cg.addColorStop(0.55,`rgba(210,238,255,${(0.90*env).toFixed(3)})`);
            cg.addColorStop(1,`rgba(255,214,132,0)`);
            c.fillStyle=cg;
            c.beginPath();
            c.moveTo(nx-4.5,ny-4);c.lineTo(nx+4.5,ny-4);
            c.lineTo(nx+6.5*pwr,ny+20*pwr);c.lineTo(nx-6.5*pwr,ny+20*pwr);
            c.closePath();c.fill();
            c.restore();
          }else{
            // Phase 3: Post-burn rising soft steam plumes carried by wind
            const u=(fireAge-3.2)/1.3;
            const fade=1-u;
            for(let i=0;i<16;i++){
              const dir=i%2?1:-1;
              const px=nx+dir*(12+i*5+u*44)+windShift*u*0.85;
              const py=ny+18-u*(44+(i%4)*16)+Math.sin(i*1.9)*6;
              softPuff(px,py,14+u*26+(i%3)*5,"240,247,255",fade*(0.40-0.012*i));
            }
          }
        }
        c.restore();
      }

      // 7b. Etapa C: Buoys, landmark flags, TR formula lap, tree shimmer, residential chimneys, butterflies, gulls, fireflies
      if(typeof MestoDetaily!=="undefined"){
        MestoDetaily.drawWorldDetails(c,active,time,reducedMotion,view,weather);
      }

      // 8. Phase 6: Night sky stars + crescent moon + rotating lighthouse beam + festive night twinkle
      const nf=active.nightFraction || (night?1:0);
      if(nf>0.25){
        const starAl=Math.min(1,(nf-0.25)/0.65);
        c.save();
        c.globalCompositeOperation="screen";
        // Soft glowing crescent moon in clean upper-left sky aligned above western sea moonlight path (mx=156)
        const mx=156, my=92;
        if(inView(mx,my,60)){
          const mg=c.createRadialGradient(mx,my,4,mx,my,56);
          mg.addColorStop(0,`rgba(255,248,214,${(0.55*starAl).toFixed(3)})`);
          mg.addColorStop(1,"rgba(180,210,255,0)");
          c.fillStyle=mg;c.beginPath();c.arc(mx,my,56,0,Math.PI*2);c.fill();
          c.fillStyle=`rgba(255,250,224,${(0.94*starAl).toFixed(3)})`;
          c.beginPath();
          c.arc(mx,my,14,0.35*Math.PI,1.85*Math.PI,false);
          c.quadraticCurveTo(mx-2,my+1,mx+14*Math.cos(0.35*Math.PI),my+14*Math.sin(0.35*Math.PI));
          c.closePath();
          c.fill();
        }

        // 37 scattered twinkling stars across upper sky (y=16..226), anti-collinear & clear of moon/NW peak
        if(!view || view.top<=260){
          const tStar=reducedMotion ? 0 : time;
          const tints=["218,236,252","248,240,218","232,242,252"];
          const stars=[
            [227,187,1.06,0.68,1.27,3.85,0],[2436,226,1.03,0.85,1.83,2.86,0],[1271,200,1.14,0.86,1.05,2.83,0],
            [226,40,0.85,0.57,1.20,1.29,2],[1502,49,0.92,0.78,1.35,1.45,1],[736,200,0.93,0.63,1.52,5.20,2],
            [1393,194,0.91,0.86,1.72,4.10,0],[2495,61,0.93,0.74,1.70,0.89,0],[576,27,0.92,0.62,2.27,5.81,0],
            [1224,78,0.92,0.71,1.18,0.99,0],[1828,225,1.17,0.81,1.49,5.95,0],[2406,148,0.92,0.53,1.65,2.73,1],
            [1162,140,1.07,0.80,2.39,3.72,0],[1365,84,1.05,0.53,1.12,1.09,0],[1872,138,0.88,0.66,1.56,2.88,0],
            [2063,211,1.00,0.59,2.34,6.26,1],[1796,157,0.86,0.53,1.64,1.03,1],[388,125,0.85,0.58,1.58,3.58,1],
            [1808,33,0.89,0.80,1.24,3.99,0],[263,83,0.86,0.49,2.33,3.00,2],[2417,47,0.89,0.82,1.61,5.92,0],
            [768,164,0.85,0.79,1.09,3.56,1],[1691,59,0.85,0.67,1.85,5.55,1],[476,61,0.85,0.71,1.09,6.18,0],
            [2313,134,0.85,0.78,1.93,4.83,0],[979,24,1.21,0.70,2.11,4.53,0],[1665,20,0.86,0.57,1.98,5.97,2],
            [1874,76,0.85,0.84,1.32,3.61,0],[1264,108,1.19,0.55,1.34,2.89,0],[1080,35,0.98,0.68,2.21,4.68,2],
            [1698,187,1.44,0.81,1.65,5.47,0],[1463,225,1.02,0.57,2.29,5.12,1],[1174,174,1.00,0.47,1.82,5.01,1],
            [360,69,1.19,0.63,1.23,4.11,1],[1416,144,1.33,0.78,1.89,1.06,0],[72,132,1.15,0.74,1.48,2.15,0],
            [2624,118,1.22,0.76,1.62,4.42,1],
          ];
          for(let i=0;i<stars.length;i++){
            const [sx,sy,r,br,spd,ph,tint]=stars[i];
            if(!inView(sx,sy,4))continue;
            const tw=0.52+0.48*Math.sin(tStar*spd+ph);
            c.fillStyle=`rgba(${tints[tint]},${(starAl*br*tw*0.84).toFixed(3)})`;
            c.beginPath();c.arc(sx,sy,r,0,Math.PI*2);c.fill();
          }
        }

        // Sweeping warm lighthouse beam over SW sea when "plaz" is active (exact lantern chamber 71,31)
        if(m.plaz && window.MESTO_DATA.shop?.plaz){
          const pl=window.MESTO_DATA.shop.plaz;
          const lx=pl.x+71, ly=pl.y+31;
          if(inView(lx,ly,270)){
            const ang=reducedMotion ? 2.15 : (2.05+0.72*Math.sin(time*0.55));
            c.save();
            c.translate(lx,ly);
            c.rotate(ang);
            const bg=c.createLinearGradient(0,0,260,0);
            bg.addColorStop(0,`rgba(255,240,168,${(0.56*starAl).toFixed(3)})`);
            bg.addColorStop(1,"rgba(255,220,120,0)");
            c.fillStyle=bg;
            c.beginPath();c.moveTo(0,0);c.lineTo(260,-34);c.lineTo(260,34);c.closePath();c.fill();
            c.restore();
          }
        }

        // R11b · Cozy live lantern glow over temporary beach festival stalls at dusk/night
        if(active.festival && inView(active.festival.x+active.festival.w*0.5,active.festival.y+active.festival.h*0.5,active.festival.w*0.65,140)){
          const f=active.festival;
          const bSet=f.beachSet || "tradicia";
          const tF=reducedMotion ? 0 : time;
          const strong=(bSet==="svetla" || bSet==="zima");
          const colA=bSet==="svetla"?"255,196,92":(bSet==="zima"?"255,214,124":"255,230,152");
          const colB=bSet==="svetla"?"255,126,64":(bSet==="zima"?"255,180,96":"255,204,116");
          const pts=bSet==="svetla"
            ? [[1346,1282,18],[1398,1258,18],[1456,1250,24],[1498,1260,16],[1544,1246,24],[1608,1254,24],[1664,1264,24],[1704,1284,18]]
            : bSet==="zima"
            ? [[1418,1266,18],[1454,1260,22],[1502,1252,22],[1566,1246,24],[1618,1252,22],[1664,1268,20]]
            : bSet==="jar"
            ? [[1408,1274,14],[1466,1256,19],[1548,1250,19],[1634,1268,19]]
            : [[1420,1276,14],[1468,1254,19],[1564,1248,19],[1668,1268,19]];
          const baseAl=(strong?0.58:0.34)*starAl;
          c.save();
          for(let i=0;i<pts.length;i++){
            const [lx,ly,rad]=pts[i];
            const tw=0.80+0.20*Math.sin(tF*(strong?2.1:1.3)+i*1.37);
            glow(c,lx,ly,rad*tw,rad*0.72*tw,i%2===0?colA:colB,baseAl*tw);
            oval(c,lx,ly-1,strong?2.1:1.6,strong?2.1:1.6,`rgba(255,248,220,${(Math.min(1,(strong?0.92:0.70)*starAl*tw)).toFixed(3)})`);
          }
          // Subtle festoon fairy-light arcs linking stall canopies
          const gPairs=bSet==="svetla"
            ? [[1490,1244,1546,1240,10,5],[1598,1246,1648,1258,10,5]]
            : bSet==="zima"
            ? [[1486,1250,1540,1244,8,4],[1592,1244,1638,1254,8,4]]
            : [];
          for(const [x1,y1,x2,y2,sag,bulbs] of gPairs){
            drawGarland(c,x1,y1,x2,y2,sag,bulbs,tF,0.90*starAl,1.35);
          }
          c.restore();
        }

        // Rich live 2K festive night lights when "noc" is purchased
        if(m.noc){
          const tG=reducedMotion ? 0 : time;
          const garlands2k=[];
          const link=(a,b,sag,bulbs)=>{ if(a && b) garlands2k.push([a[0],a[1],b[0],b[1],sag,bulbs]); };
          if(m.lampa){
            const lampById=new Map((active.extraLamps || []).map(lp=>[lp.id,lp]));
            const pt=id=>{ const lp=lampById.get(id); return lp ? [lp.attachX,lp.attachY] : null; };
            const TL=[1299,691], TR=[1420,691];
            // Terrace & plaza flank lamp-to-lamp garlands
            link(TL,TR,20,11);
            link(pt("PL"),TL,10,5);
            link(TR,pt("PR"),10,5);
            // Beach stairs & revealed coastal promenade lamp-to-lamp garlands
            link(pt("SL"),pt("SR"),14,8);
            link(pt("SW1"),pt("SW2"),14,8);
            link(pt("SW2"),pt("SW3"),14,8);
            link(pt("SW3"),pt("SL"),14,8);
            link(pt("SR"),pt("SE1"),14,8);
            link(pt("SE1"),pt("SE2"),14,8);
            link(pt("SE2"),pt("SE3"),14,8);
          }
          // House-to-house garlands across central promenade (stay as-is without extra lamps, gated on built houses)
          if((active.levels?.["15"] || 0)>0 && (active.levels?.["21"] || 0)>0){
            garlands2k.push([1316,948,1404,948,14,8]);
          }
          if((active.levels?.["20"] || 0)>0 && (active.levels?.["26"] || 0)>0){
            garlands2k.push([1314,1018,1406,1018,14,8]);
          }
          c.save();
          c.globalCompositeOperation="source-over";
          for(const [x1,y1,x2,y2,sag,bulbs] of garlands2k){
            const mx=(x1+x2)/2, my=(y1+y2)/2+sag*0.5;
            if(!inView(mx,my,Math.abs(x2-x1)*0.55+28,Math.abs(y2-y1)*0.55+sag+28))continue;
            drawGarland(c,x1,y1,x2,y2,sag,bulbs,tG,0.96*starAl,1.75);
          }
          c.restore();

          // Subtle plaza kerb sparkle bulbs around central fountain
          const fnt=window.MESTO_DATA.fountain || {cx:1360,cy:826};
          if(inView(fnt.cx,fnt.cy,140,95)){
            for(let i=0;i<12;i++){
              const a=(i/12)*Math.PI*2;
              const pulse=0.68+0.32*Math.sin(tG*2.2+i*0.9);
              const fx=fnt.cx+Math.cos(a)*122, fy=fnt.cy+Math.sin(a)*74;
              if(!inView(fx,fy,14))continue;
              const col=i%2===0?"255,222,126":"255,176,120";
              glow(c,fx,fy,10*pulse,10*pulse,col,0.46*starAl*pulse);
            }
          }

          // Stadium floodlight sky beams (when STD is built beyond early site step 2)
          const stdIt=active.facades?.get("STD");
          if(stdIt && (!stdIt.buildStep || stdIt.buildStep>=3) && inView(stdIt.x+stdIt.w*0.5,stdIt.y+stdIt.h*0.3,stdIt.w*0.8,190)){
            const breath=0.84+0.16*Math.sin(tG*0.85);
            for(const [ux,uy,dx] of [[.18,.28,-54],[.82,.26,54],[.24,.60,-32],[.76,.58,32]]){
              const sx=stdIt.x+stdIt.w*ux, sy=stdIt.y+stdIt.h*uy;
              const beam=c.createLinearGradient(sx,sy,sx+dx,sy-150);
              beam.addColorStop(0,`rgba(255,248,214,${(0.42*breath*starAl).toFixed(3)})`);
              beam.addColorStop(0.45,`rgba(232,244,255,${(0.18*breath*starAl).toFixed(3)})`);
              beam.addColorStop(1,"rgba(220,238,255,0)");
              c.fillStyle=beam;
              c.beginPath();c.moveTo(sx-5,sy);c.lineTo(sx+5,sy);
              c.lineTo(sx+dx+34,sy-150);c.lineTo(sx+dx-34,sy-150);c.closePath();c.fill();
              glow(c,sx,sy,14*breath,11*breath,"255,246,204",0.54*breath*starAl);
            }
          }

          // Harbour quay lanterns + rippling water reflections (pristav >= 4)
          if(active.harbourProgress>=4){
            const hBreath=0.86+0.14*Math.sin(tG*1.1);
            for(const [hx,hy] of [[2082,742],[2155,748],[2232,766],[2310,774]]){
              if(!inView(hx,hy+10,44,44))continue;
              glow(c,hx,hy,24*hBreath,14*hBreath,"255,206,108",0.48*hBreath*starAl);
              oval(c,hx,hy-4,1.8,1.8,`rgba(255,250,224,${(0.92*starAl).toFixed(3)})`);
              const drift=Math.sin(tG*1.6+hx*0.05)*2.5;
              glow(c,hx+drift,hy+22,22,10,"255,186,84",0.28*hBreath*starAl);
            }
          }

          // Subtle crown beacons on tall built towers (h >= 210)
          if(active.drawnItems){
            let ti=0;
            for(const it of active.drawnItems){
              if(it.isSite || it.isShop || it.isExtension || it.h<210)continue;
              const tx=it.x+it.w*0.5, ty=it.y+12;
              if(!inView(tx,ty,14))continue;
              const blink=0.45+0.55*Math.pow(0.5+0.5*Math.sin(tG*1.7+ti*1.9),2);
              const col=ti%3===0?"255,156,118":"255,222,138";
              glow(c,tx,ty,10*blink,10*blink,col,0.48*blink*starAl);
              oval(c,tx,ty,1.5,1.5,`rgba(255,244,218,${(0.88*blink*starAl).toFixed(3)})`);
              ti++;
            }
          }
        }
        c.restore();
      }

      // 8a. Etapa C: Occasional shooting star in clear night sky (behind clouds)
      if(typeof MestoDetaily!=="undefined"){
        MestoDetaily.drawSkyDetails(c,active,time,reducedMotion,view,weather);
      }

      // 8b. Etapa A+B: Post-rain rainbow (behind clouds), drifting cloud shadows, parallax B1 clouds, sunbeams & coastal mist (behind balloon!)
      if(weather){
        MestoPocasie.drawRainbow(c,active,time,reducedMotion,view,weather);
      }
      if(typeof MestoProstredie!=="undefined"){
        MestoProstredie.drawCloudShadows(c,active,time,reducedMotion,view,weather);
        MestoProstredie.drawSkyClouds(c,active,time,reducedMotion,view,envImg,envMeta,weather);
      }
      if(weather){
        MestoPocasie.drawWorldAtmosphere(c,active,time,reducedMotion,view,weather);
      }

      // 9. Phase 5: Native crisp 2K painted hot-air balloon with smooth dusk/night grading & aligned burner flare
      if(m.balon && active.balonImg){
        const bImg=active.balonImg;
        const flareAge=(active.balloonFlareAt!=null && !reducedMotion) ? time-active.balloonFlareAt : -1;
        const flaring=flareAge>=0 && flareAge<=2.2;
        const flareEnv=flaring ? Math.sin((flareAge/2.2)*Math.PI) : 0;
        const flareLift=8*flareEnv;
        const bx=2190+90*Math.sin(time*0.11)+14*Math.sin(time*0.24+0.9);
        const by=218+12*Math.sin(time*0.20+0.5)-flareLift;
        const tilt=reducedMotion ? 0 : Math.cos(time*0.11)*0.025;
        const bw=bImg.naturalWidth||bImg.width, bh=bImg.naturalHeight||bImg.height;
        const sc=0.78;
        const nf=Math.max(0,Math.min(1,active.nightFraction || (night?1:0)));
        let sprite=bImg;
        if(nf>0.04){
          const key=(bImg.src||"")+":"+Math.round(nf*20);
          if(!balonGraded)balonGraded=document.createElement("canvas");
          if(balonGradedKey!==key || balonGraded.width!==bw || balonGraded.height!==bh){
            balonGraded.width=bw;balonGraded.height=bh;
            const bg=balonGraded.getContext("2d");
            bg.clearRect(0,0,bw,bh);
            bg.drawImage(bImg,0,0,bw,bh);
            bg.save();
            bg.globalCompositeOperation="source-atop";
            bg.fillStyle=`rgba(24,44,84,${(nf*0.44).toFixed(3)})`;
            bg.fillRect(0,0,bw,bh);
            const innerGlow=bg.createRadialGradient(bw*0.5,bh*0.68,2,bw*0.5,bh*0.68,bw*0.56);
            innerGlow.addColorStop(0,`rgba(255,198,102,${(nf*0.50).toFixed(3)})`);
            innerGlow.addColorStop(1,"rgba(255,148,48,0)");
            bg.fillStyle=innerGlow;
            bg.fillRect(0,0,bw,bh);
            bg.restore();
            balonGradedKey=key;
          }
          sprite=balonGraded;
        }else if(balonGraded && balonGraded.width>1){
          balonGraded.width=1;balonGraded.height=1;balonGradedKey="";
        }
        active.balonRect={x:bx-(bw*sc)/2,y:by-(bh*sc)/2,w:bw*sc,h:bh*sc};
        c.save();
        c.translate(bx,by);
        c.rotate(tilt);
        const ty=bh*sc*0.24;
        if(nf>0.15 || flaring){
          c.save();c.globalCompositeOperation="screen";
          if(nf>0.15){
            const pulse=reducedMotion?1:(0.88+0.12*Math.sin(time*3.2));
            glow(c,0,ty,32*pulse,30*pulse,"255,194,92",(0.48*nf*pulse));
            glow(c,0,ty,11*pulse,11*pulse,"255,244,188",(0.58*nf*pulse));
          }
          if(flaring){
            glow(c,0,ty,34*flareEnv+6,34*flareEnv+6,"255,168,58",0.88*flareEnv);
            glow(c,0,ty,14*flareEnv+3,14*flareEnv+3,"255,248,196",0.96*flareEnv);
          }
          c.restore();
        }
        c.drawImage(sprite,-(bw*sc)/2,-(bh*sc)/2,bw*sc,bh*sc);
        c.restore();
      }else{
        if(balonGraded && balonGraded.width>1){
          balonGraded.width=1;balonGraded.height=1;balonGradedKey="";
        }
        active.balonRect=null;
      }

      // 10. Phase 6: Subtle live seasonal particles (Spring blossom petals, Autumn golden leaves; Winter snow handled by MestoPocasie 3-layer overlay!)
      const season=active.season || "leto";
      if(!reducedMotion && (season==="jar" || season==="jesen" || (season==="zima" && !weather))){
        c.save();
        if(season==="zima"){
          for(let i=0;i<48;i++){
            const depth=(i%3===0)?1.35:0.85;
            const px=((i*197+time*(18+10*depth)+Math.sin(time*0.7+i)*26)%2720+2720)%2720;
            const py=((i*131+time*(26+16*depth))%1530+1530)%1530;
            if(!inView(px,py,6))continue;
            c.fillStyle=night?`rgba(218,236,255,${(0.55*depth/1.35).toFixed(3)})`:`rgba(255,255,255,${(0.80*depth/1.35).toFixed(3)})`;
            c.beginPath();c.arc(px,py,1.6*depth,0,Math.PI*2);c.fill();
          }
        }else if(season==="jar"){
          for(let i=0;i<22;i++){
            const px=((i*251+time*(24+(i%4)*5)+Math.sin(time*1.2+i)*34)%2720+2720)%2720;
            const py=((i*163+time*(14+(i%3)*4))%1400+1400)%1400;
            if(!inView(px,py,6))continue;
            c.save();c.translate(px,py);c.rotate(time*1.6+i);
            c.fillStyle=i%3===0?"rgba(255,244,248,.78)":"rgba(255,194,214,.78)";
            c.beginPath();c.ellipse(0,0,3.2,1.6,0,0,Math.PI*2);c.fill();
            c.restore();
          }
        }else if(season==="jesen"){
          const cols=["rgba(232,146,42,.82)","rgba(208,92,36,.82)","rgba(242,188,62,.82)"];
          for(let i=0;i<20;i++){
            const px=((i*269+time*(22+(i%4)*6)+Math.sin(time*1.1+i)*42)%2720+2720)%2720;
            const py=((i*179+time*(17+(i%3)*5))%1450+1450)%1450;
            if(!inView(px,py,6))continue;
            c.save();c.translate(px,py);c.rotate(time*1.8+i*1.3);
            c.fillStyle=cols[i%3];
            c.beginPath();c.ellipse(0,0,3.8,1.9,0,0,Math.PI*2);c.fill();
            c.restore();
          }
        }
        c.restore();
      }
      c.restore();
      return;
    }
  }
  return {load,loadResidents,loadAnimals,loadCars,loadPlayground,loadEnvironment,dress,dressed,evictUnusedOutfit,preview,shopIcon,shopIconUrl,housePreview,balonUrl:BALON_SPRITE_URL,festivalSpriteUrl:(k)=>FESTIVAL_SPRITES[k]?.()||null,draw,hitPedestrian,visibleStop,bitmapMetrics};
})();
