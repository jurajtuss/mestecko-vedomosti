"use strict";
const MestoKresba = (() => {
  const cells=[[5, 39, 246, 212], [337, 5, 93, 246], [517, 72, 246, 179], [781, 5, 229, 246], [12, 261, 232, 246], [305, 261, 157, 246], [544, 261, 191, 246], [773, 273, 246, 234], [41, 517, 174, 246], [284, 517, 200, 246], [517, 664, 246, 99], [773, 664, 246, 99], [80, 773, 95, 246], [327, 773, 113, 246], [567, 773, 146, 246], [851, 773, 90, 246]];
  let sheet,loading;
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
      const selected=await Promise.all(keys.map(key=>{
        if(!layers.has(key))layers.set(key,MestoOstrov.picture('chodec-'+key));
        return layers.get(key);
      }));
      if(stamp!==generation)return false;
      for(const [i,image] of selected.entries()){
        if(image.frames?.length!==1461 || !image.frames.every(rect=>{
          if(!rect)return i>0;
          const [x,y,w,h,l,t]=rect;
          return x>=0 && y>=0 && l>=0 && t>=0 && w>0 && h>0 && x+w<=image.naturalWidth &&
            y+h<=image.naturalHeight && l+w<=120 && t+h<=156;
        }))throw Error('Neplatný atlas postavičky');
      }
      pruneLayers(keys);
      outfit=keys.join('/');images=selected;frameCache.clear();
      return true;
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
  function bitmapMetrics(){
    const list=[];
    let bytes=0;
    if(sheet){
      const b=(sheet.naturalWidth||sheet.width)*(sheet.naturalHeight||sheet.height)*4;
      bytes+=b; list.push({name:"atlas:ozdoby",w:sheet.naturalWidth||sheet.width,h:sheet.naturalHeight||sheet.height,mib:Math.round(b/1048576*100)/100});
    }
    if(cableCabinImg){
      const iw=cableCabinImg.naturalWidth||cableCabinImg.width, ih=cableCabinImg.naturalHeight||cableCabinImg.height;
      const b=iw*ih*4; bytes+=b;
      list.push({name:"shop:lanovka_kabinka",w:iw,h:ih,mib:Math.round(b/1048576*100)/100});
    }
    for(const [name,img] of groundAtlases){
      const w=img.naturalWidth,h=img.naturalHeight,b=w*h*4;
      bytes+=b; list.push({name:"atlas:"+name,w,h,mib:Math.round(b/1048576*100)/100});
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
    let fcBytes=grounds.size*168*70*4;
    for(const c of frameCache.values())fcBytes+=c.width*c.height*4;
    for(const c of cache.values())fcBytes+=c.width*c.height*4;
    for(const c of shopThumbCache.values())fcBytes+=c.width*c.height*4;
    if(fcBytes){
      bytes+=fcBytes;
      list.push({name:"atlas:frameAndTileCache",w:frameCache.size,h:cache.size,mib:Math.round(fcBytes/1048576*100)/100});
    }
    return {bytes,mib:Math.round(bytes/1048576*100)/100,list};
  }
  const cache=new Map();
  function load(){
    if(window.MESTO_DATA?.v2k)return Promise.resolve();
    if (!loading) {
      loading = MestoOstrov.picture("ozdoby").then(image => { sheet = image; })
        .catch(error => { loading = null; throw error; });
    }
    return loading;
  }
  function oval(c,x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  function stroke(c,points,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.stroke();
  }
  const products=new Map();
  function product(id){
    if(products.has(id))return products.get(id);
    const canvas=document.createElement("canvas");canvas.width=90;canvas.height=60;
    const c=canvas.getContext("2d");c.scale(3,3);
    const ink="#514439",gold="#d6a34f",blue="#367c84",light="#ecddaf";
    if(id==="F1"){
      c.translate(2,5);c.transform(1,-.09,-.12,1,0,0);
      c.fillStyle="#65402c";c.fillRect(1,1,24,12);
      for(let row=0;row<2;row++)for(let col=0;col<4;col++){
        const x=2+col*5.7,y=2+row*5;
        c.fillStyle="#a16442";c.fillRect(x,y,4.8,4);
        c.fillStyle="#c78e61";c.fillRect(x,y,4,.8);
      }
    }else if(id==="F2"){
      for(const x of [10,20])oval(c,x,3.5,2.7,2.7,ink);
      oval(c,15,13,5.3,5.3,gold);
      for(const x of [8,22])oval(c,x,12,2,3,gold);
      for(const x of [11,19])oval(c,x,17,2.9,2.1,ink);
      oval(c,15,6.5,6,5,gold);oval(c,15,8.5,3,2,light);
      for(const x of [13,17])oval(c,x,6,.7,.8,ink);
      oval(c,15,8,1,.7,ink);
    }else if(id==="F3"){
      for(const x of [7,23]){
        c.strokeStyle=ink;c.lineWidth=1.6;c.beginPath();c.arc(x,13,4.8,0,2*Math.PI);c.stroke();
      }
      stroke(c,[[7,13],[11,6],[15,13],[7,13]],blue,1.6);
      stroke(c,[[15,13],[20,6],[23,13]],blue,1.6);
      stroke(c,[[11,7],[20,6],[19,3],[22,3]],blue,1.3);
      stroke(c,[[8.5,5],[12,5]],ink,1.6);
    }else if(id==="F4"){
      stroke(c,[[15,4],[15,1.8]],ink,1.3);oval(c,15,1.5,1.2,1.2,gold);
      stroke(c,[[9,12],[6,15]],ink,2);stroke(c,[[21,12],[24,10]],ink,2);
      for(const x of [12,18])stroke(c,[[x,15],[x,18],[x-1.5,18]],ink,2);
      c.fillStyle=blue;c.fillRect(9.5,10,11,6);
      c.fillStyle=ink;c.fillRect(8,3.4,14,7.5);c.fillStyle="#81b3ae";c.fillRect(9,4.4,12,5);
      for(const x of [12,18])oval(c,x,6.5,1,1,ink);
      c.fillStyle=gold;c.fillRect(12,11.8,2.2,1.7);
    }
    products.set(id,canvas);return canvas;
  }
  function moonlight(c,spriteIndex){
    const {width,height}=c.canvas,im=c.getImageData(0,0,width,height),p=im.data;
    // Colour transfer sampled from corresponding pixels on the painted east coast by day and night.
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const j=4*(y*width+x);
      if(!p[j+3])continue;
      const r=p[j],g=p[j+1],b=p[j+2];
      p[j]=.51*r-.29*g+.29*b+1;
      p[j+1]=.07*r+.41*g+.18*b+1;
      p[j+2]=.09*r+.05*g+.64*b+12;
      // Keep the painted glass luminous while retaining the dark metal dividers.
      let light=0;
      if(spriteIndex===7 && x>=98 && x<=124 && y>=24 && y<=37){
        light=Math.max(0,Math.min(1,(g-100)/67,(g-r+36)/35));
      }else if(spriteIndex===1 && x>=44 && x<=86 && y>=57 && y<=86){
        light=Math.max(0,Math.min(1,(g-97)/75,(r-145)/65));
      }
      if(light){
        p[j]+=(255-p[j])*light;p[j+1]+=(219-p[j+1])*light;p[j+2]+=(147-p[j+2])*light;
      }
    }
    c.putImageData(im,0,0);
  }
  // RGB multipliers and offsets preserve the brushwork and shadows of each painted surface.
  const leafPalettes={
    jar:{day:[.83,1.13,.58,22,24,13],night:[.80,1.10,.70,6,9,9]},
    leto:{day:[.53,.97,.45,13,10,3],night:[.48,.94,.64,4,5,7]},
    jesen:{day:[1.28,.89,.45,0,0,0],night:[1.28,.89,.45,0,0,0]},
    zima:{day:[.64,.70,.78,99,99,99],night:[.64,.70,.78,35,35,35]}
  };
  function tintPlantPixel(p,j,palette,coverage){
    const l=.32*p[j]+.57*p[j+1]+.11*p[j+2];
    for(let channel=0;channel<3;channel++){
      const target=l*palette[channel]+palette[channel+3];
      p[j+channel]+=(target-p[j+channel])*coverage;
    }
  }
  function blossom(c,x,y,size,night){
    const petals=night?["#a494ac","#82778f"]:["#ffe1dc","#ecb3bd"];
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5-.7;
      oval(c,x+Math.cos(a)*size*.50,y+Math.sin(a)*size*.43,size*.44,size*.40,petals[i%2]);
    }
    oval(c,x,y,size*.24,size*.22,night?"#a9957e":"#e7b35b");
  }
  function coverFruit(c,night,spring){
    // Cover all six fruits with foliage from the same tree. Only spring adds blossoms.
    const leaf=document.createElement("canvas");leaf.width=87;leaf.height=29;
    const brush=leaf.getContext("2d");
    for(const [i,x,y] of [[0,111,46],[1,121,100],[2,174,85]]){
      brush.drawImage(c.canvas,x-14,y-14,29,29,i*29,0,29,29);
    }
    c.save();c.globalCompositeOperation="source-atop";
    for(const [x,y,r,i] of [[90,60,5,0],[156,143,4,1],[140,64,16,0],[93,87,15,2],[77,90,15,1],[164,116,16,1],[39,122,15,2],[178,137,12,0]]){
      c.save();c.beginPath();c.ellipse(x,y,r,r*1.05,0,0,Math.PI*2);c.clip();
      c.drawImage(leaf,i*29,0,29,29,x-r,y-r*1.05,2*r,2.1*r);c.restore();
      if(!spring || r<10)continue;
      blossom(c,x-r*.41,y+r*.18,r*.52,night);
      blossom(c,x+r*.37,y-r*.31,r*.40,night);
    }
    c.restore();
  }
  // Select leaves and grass in the matching daylight painting, even when shading the night version.
  function tintVegetation(c,reference,season,night,tree){
    const im=c.getImageData(0,0,reference.width,reference.height),pixels=im.data,day=reference.data;
    const redRatio=tree ? .88 : .75,palette=leafPalettes[season][night?"night":"day"];
    for(let j=0;j<pixels.length;j+=4){
      if(pixels[j+3]<192)continue;
      const r=day[j],g=day[j+1],b=day[j+2];
      const coverage=Math.min(1,(pixels[j+3]-192)/56,(g-redRatio*r)/Math.max(6,r*.11),
        (g*.68-b)/Math.max(8,g*.22));
      if(coverage<=0)continue;
      tintPlantPixel(pixels,j,palette,coverage);
    }
    c.putImageData(im,0,0);
  }
  const grounds=new Map(),groundAtlases=new Map();
  function seasonalGround(season,night){
    const key=season+(night?"-noc":"-den");
    if(!grounds.has(key)){
      const day=MestoOstrov.picture("rozsirenia-den");
      const painting=night?MestoOstrov.picture("rozsirenia-noc"):day;
      const prepared=Promise.all([day,painting]).then(([dayAtlas,atlas])=>{
        groundAtlases.set("rozsirenia-den",dayAtlas);
        if(night)groundAtlases.set("rozsirenia-noc",atlas);
        const tile=document.createElement("canvas");tile.width=168;tile.height=70;
        const c=tile.getContext("2d");c.drawImage(dayAtlas,0,70,168,70,0,0,168,70);
        const daylight=c.getImageData(0,0,168,70);
        if(night){c.clearRect(0,0,168,70);c.drawImage(atlas,0,70,168,70,0,0,168,70);}
        tintVegetation(c,daylight,season,night,false);
        return tile;
      }).catch(err=>{grounds.delete(key);throw err;});
      grounds.set(key,prepared);
    }
    return grounds.get(key);
  }
  function tile(i,mods={}){
    const season=i===3 ? mods.season || MestoTovar.selectedSeason(mods) : null;
    const winter=i===3 && (season==="zima" || (!season && mods.winter));
    const relevant=i===12?["ciapka","tricko","okuliare"]:i===13?["okuliare"]:(i<=5 || i===7 || i===8)?["moonlight"]:[];
    const key=i+":"+relevant.filter(k=>mods[k]).join(",")+(season?":"+season:winter?":winter-plain":"");
    if(cache.has(key))return cache.get(key);
    const [x,y,w,h]=cells[i],can=document.createElement("canvas");can.width=w;can.height=h;
    const c=can.getContext("2d");c.drawImage(sheet,x,y,w,h,0,0,w,h);
    if(i===0){
      // Back the wooden slats inside the seat, keeping the open legs and pavement transparent.
      c.save();c.globalCompositeOperation="destination-over";c.fillStyle="#754724";
      c.beginPath();c.moveTo(65,123);c.lineTo(178,104);c.lineTo(222,120);c.lineTo(86,151);
      c.closePath();c.fill();c.restore();
    }
    if(mods.tricko && i===12){
      const im=c.getImageData(0,0,w,h),d=im.data;
      for(let j=0;j<d.length;j+=4){
        if(d[j+3]<60)continue;
        const u=(j/4%w)/w,v=Math.floor(j/4/w)/h,r=d[j],g=d[j+1],b=d[j+2];
        if(u>.31 && u<.7 && v>.32 && v<.57 && g>b*1.15 && r>g*.85){
          const l=.52*r+.37*g+.11*b;
          [d[j],d[j+1],d[j+2]]=[l*.46,l*1.08,l*1.20];
        }
      }
      c.putImageData(im,0,0);
    }
    if(i!==3 && (i<=5 || i===7 || i===8) && mods.moonlight)moonlight(c,i);
    if(i===3 && (mods.moonlight || season || winter)){
      const reference=season && c.getImageData(0,0,w,h);
      if(mods.moonlight)moonlight(c,i);
      if(reference)tintVegetation(c,reference,season,mods.moonlight,true);
      if(season==="jar" || winter)coverFruit(c,mods.moonlight,!winter);
    }
    c.scale(w/100,h/100);
    if(i===12 && mods.ciapka){oval(c,50,9,19,6,"#245e78");oval(c,59,12,17,2,"#327e94");}
    if((i===12||i===13) && mods.okuliare){const y=i===13?21:18;for(const x of [43,57])oval(c,x,y,6.5,3,"#394c4d");stroke(c,[[43,y],[56,y]],"#604b37",1);}
    if(cache.size>=100)cache.clear();cache.set(key,can);return can;
  }
  function sprite(c,i,x,y,width,mods={},angle=0){
    if(!sheet)return;
    const s=tile(i,mods),height=width*s.height/s.width;
    c.save();c.translate(x,y);if(angle)c.rotate(angle);
    c.drawImage(s,-width/2,-height,width,height);c.restore();
  }
  function hangingCabin(c,x,y,width,night){
    // The underside of the two painted wheels crosses the centre at row 30 of 246.
    const image=tile(8,{moonlight:night}),scale=width/image.width;
    c.drawImage(image,x-width/2,y-30*scale,width,image.height*scale);
  }
  // Ground coordinates in the day/night island painting, from the author's placement map.
  const terminals={lower:{x:328,y:197,scale:1},upper:{x:448,y:89,scale:.76}};
  function polygon(c,points,fill){
    c.beginPath();c.moveTo(...points[0]);
    for(const point of points.slice(1))c.lineTo(...point);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  // The wheel centres in cell 8 are at (70,26) and (118,14).
  // Only the carriage follows the tangent. The suspension hangs vertically.
  function suspendedCabin(c,x,y,width,night,slope){
    const art=tile(8,{moonlight:night}),k=width/art.width;
    c.save();
    c.translate(x,y);
    c.scale(k,k);
    c.drawImage(art,0,42,art.width,art.height-42,-87,12,art.width,art.height-42);
    if(night){
      // Soft interior light through the original painted panes.
      c.save();c.translate(-87,-30);
      for(const [a,b,d,e] of [[15,29,10,26],[35,47,32,46],[60,95,59,96],[110,130,113,133],[139,155,142,161]]){
        polygon(c,[[a,123],[b,122],[e,174],[d,175]],"rgba(255,179,73,.56)");
        stroke(c,[[a+1,126],[b-1,125]],"rgba(255,221,139,.75)",3);
      }
      glow(c,86,149,98,47,"255,169,63",.18);
      c.restore();
    }
    stroke(c,[[1,-9],[1,15]],night?"#252b35":"#493b34",16);
    stroke(c,[[-3,-7],[-3,14]],night?"#697787":"#b7996a",3);
    c.rotate(Math.atan(slope)-Math.atan2(-12,48));
    c.drawImage(art,0,0,art.width,42,-87,-30,art.width,42);
    c.restore();
  }

  const chaletLayers=new Map();
  function mountainTerminal(c,point,night){
    const summit=point===terminals.upper,key=Number(summit)*2+Number(night);
    if(!chaletLayers.has(key)){
      const layer=document.createElement("canvas");
      layer.width=42*10;layer.height=32*10;
      const ctx=layer.getContext("2d");
      ctx.scale(10,10);ctx.translate(21,21);
      // The mountain platform faces the downhill approach.
      if(summit){ctx.translate(4.4,0);ctx.scale(-1,1);}
      paintChalet(ctx,summit,night);
      chaletLayers.set(key,layer);
    }
    const s=point.scale;
    c.drawImage(chaletLayers.get(key),point.x-21*s,point.y-21*s,42*s,32*s);
  }
  function paintChalet(c,summit,night){
    const tint=(a,b)=>night?b:a;
    const poly=(q,col)=>polygon(c,q,col),line=(q,col,w)=>stroke(c,q,col,w);
    const timber=tint("#754328","#373243"),sun=tint("#f9d18c","#a67c63");
    const edge=tint("#543523","#23293a"),snow=tint("#fffbed","#ccdbec");
    const stone=tint("#988674","#505570"),shade=tint("#72665b","#373e59");
    const glass=tint("#8ec9d5","#ffc05c"),cream=tint("#ffebba","#f1b067");
    const ramp=(a,b,top,base)=>{
      const fill=c.createLinearGradient(0,a,0,b);fill.addColorStop(0,top);fill.addColorStop(1,base);return fill;
    };
    c.lineJoin="round";
    // A low rock terrace beneath the suspended car, with the ground contact in shadow.
    oval(c,.4,2.1,14.8,3.8,night?"rgba(18,24,44,.45)":"rgba(62,43,30,.32)");
    poly([[-14,.2],[-9,-3],[10,-4],[14,1],[9,6],[1,7.9],[-6,6.1],[-12,4]],shade);
    for(const [x,y,w,h] of [[-12,2,4,3.6],[-8,4,4,3],[-3,5.4,4,3.3],[2,5.8,3,3.1],[6,5.5,4,2.5],[10,4,3,3.3],[13,1.3,2.3,2.9]]){
      poly([[x-w,y+.4],[x-w*.5,y-h*.61],[x+.6,y-h],[x+w,y-.35],[x+w*.48,y+h*.54],[x-1,y+h*.5]],stone);
      poly([[x-w,y+.4],[x-w*.5,y-h*.61],[x+.6,y-h],[x-.2,y-.6]],summit?snow:tint("#dfba7d","#6c738a"));
      poly([[x+.7,y-h],[x+w,y-.35],[x+w*.48,y+h*.54],[x-.3,y+h*.46],[x+.4,y-.6]],shade);
    }
    function pine(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      line([[0,0],[0,-5]],timber,.9);
      for(let j=0;j<3;j++){
        const a=-1.1-j*2.7,w=3.1-j*.55;
        poly([[-w,a-.4],[0,a-6.5],[w,a-.5],[0,a+.55]],tint("#285347","#152e42"));
        poly([[-w,a-.4],[0,a-6.5],[-.2,a-1.6],[-1.3,a-.7]],tint("#65935a","#46677b"));
        line([[-w+.3,a-.8],[-1.2,a-1.2]],tint("#bbba63","#547d8a"),.24);
      }
      c.restore();
    }
    if(!summit){pine(-13,0,1.25);pine(-14.7,1.8,.67);pine(12.2,-2,.68);}
    // The small gable faces the viewer, the long wall recedes to the right.
    poly([[-12,-1],[-12,-10],[-5.7,-16.2],[1,-10],[1,1]],ramp(-11,1,tint("#c3844b","#544353"),tint("#ffe1a0","#9c745a")));
    poly([[1,1],[1,-10],[11,-12],[11,-2]],tint("#a65d36","#443848"));
    for(let i=0;i<6;i++)line([[-11.9,-8.6+1.35*i],[1,-7+1.35*i],[10.9,-9.6+1.35*i]],night?"rgba(34,28,44,.32)":"rgba(146,81,39,.32)",.21);
    for(const [x,y] of [[-11.7,-1],[-.1,.5],[10.6,-2]]){
      line([[x,y],[x,y-9.6]],timber,1.05);line([[x-.35,y],[x-.35,y-9.6]],sun,.24);
    }
    poly([[1.7,-8.4],[9.6,-10.5],[9.6,-2],[1.7,.3]],edge);
    for(let i=0;i<3;i++)line([[2.5+i*2.1,-.4-i*.5],[2.5+i*2.1,-7.7-i*.5]],tint("#494643","#212738"),.28);
    line([[2.2,-6.8],[9.2,-8.6]],timber,.52);
    line([[9,-1.7],[9,-8.5]],timber,.55);
    line([[8.4,-8.55],[8.4,-6.8]],edge,.39);
    oval(c,8.4,-6.5,.72,.92,edge);oval(c,8.4,-6.5,.51,.69,cream);
    if(night)glow(c,8.4,-6.5,3.8,4,"255,173,68",.56);
    function pane(x,y,w,h){
      c.save();c.translate(x,y);c.transform(1,.119,0,1,0,0);
      c.fillStyle=edge;c.fillRect(-.44,-.45,w+.88,h+.94);
      c.fillStyle=ramp(0,h,glass,night?"#ffe99b":"#4d8697");c.fillRect(0,0,w,h);
      line([[.2,h*.51],[w*.58,.2]],night?"#ffeda1":"#d7f0e2",.33);
      line([[w*.5,0],[w*.5,h]],timber,.29);line([[0,h*.45],[w,h*.45]],timber,.29);
      line([[-.7,h+.5],[w+.68,h+.5]],cream,.43);
      if(night)glow(c,w/2,h/2,w*1.25,h*1.16,"255,169,59",.26);
      c.restore();
    }
    pane(-10.2,-7.9,3.55,3.94);pane(-5.3,-7.26,3.45,3.89);
    line([[-11.8,-9.6],[.6,-8.1]],timber,.92);
    line([[-11.6,-9.03],[.3,-7.65]],sun,.18);
    line([[-5.8,-15.4],[-5.8,-9.1]],timber,.69);
    for(const x of [-10.7,-.9])line([[x,-9.4],[-5.8,-12.4]],timber,.6);
    oval(c,-5.8,-11.3,1.48,1.48,edge);oval(c,-5.8,-11.3,1.06,1.06,glass);
    line([[-6.85,-11.3],[-4.8,-11.3]],timber,.3);line([[-5.8,-12.35],[-5.8,-10.3]],timber,.3);
    const roof=tint("#b74727","#6a3941"),tileLight=tint("#ff9752","#a96358");
    const ridge=[-6,-16.9],peak=[4.8,-19.1],hip=[13.2,-11.1],eave=[1.6,-8.5];
    poly([[-14,-9.7],ridge,peak,hip,eave,[-6,-15.9]],edge);
    poly([ridge,peak,hip,eave],ramp(-18,-9,tileLight,roof));
    for(let i=1;i<=5;i++){
      const u=i/5,ax=-6+u*7.6,ay=-16.9+u*8.4;
      line([[ax,ay],[4.8+8.4*u,-19.1+8*u]],tint("#973722","#482e40"),.28);
      line([[ax,ay-.3],[4.8+8.4*u,-19.4+8*u]],tileLight,.15);
      for(let j=0;j<6;j++){
        let dx=1.3+j*1.78-(i%2)*.7;
        line([[ax+dx,ay-dx*.218],[ax+dx-1.1,ay-dx*.218-1.17]],roof,.18);
      }
    }
    line([[-14,-9.4],ridge,eave,hip],edge,1.34);
    line([[-14,-9.85],ridge,eave,hip],sun,.59);
    line([ridge,peak],tileLight,.84);
    if(summit){
      poly([[-6,-16.8],[4.9,-19.5],[9.9,-14.4],[8.4,-14.6],[6.1,-15.2],[4,-13.6],[1.7,-14.1],[-.5,-12.6],[-2.4,-12.9]],tint("#d9e7ea","#849ebc"));
      line([[-13.9,-10.2],[-6.1,-17.35],[4.7,-19.65],[8,-16.2]],snow,1.1);
      line([[-5.9,-17.1],[-2.4,-13.4]],snow,.85);
      line([[-3.4,-15.8],[1,-16.95],[5.3,-17.7]],snow,.35);
      line([[2.1,-15.4],[5.2,-16.1]],snow,.32);
      line([[3.5,-9.5],[6.2,-10],[9.1,-10.5]],snow,.69);
    }
    // A timber landing below the open cable entrance.
    poly([[-12.6,-1.7],[.7,.15],[12.5,-2.8],[12.6,1.5],[4.4,4.35],[-12.6,1.7]],timber);
    poly([[-12.6,-1.7],[.7,.15],[12.5,-2.8],[12.6,.6],[4.4,3.3],[-12.6,.75]],sun);
    for(let i=0;i<7;i++)line([[-11+i*2,-1+i*.12],[-9+i*2,1.1+i*.31]],timber,.19);
    for(const x of [-12.2,-9.2,-6.2,-3.2,-.2])line([[x,.9+(x+12)*.15],[x,-1.35+(x+12)*.15]],edge,.53);
    line([[-12.45,-1.58],[-.1,.27]],timber,.75);line([[-12.45,-1.86],[-.1,-.01]],cream,.27);
    line([[-12.5,1.6],[4.4,4.28],[12.5,1.55]],edge,.65);
    for(const x of [9.6,12.36])line([[x,1.58-(x-9.6)*.31],[x,-.3-(x-9.6)*.31]],timber,.48);
    line([[9.5,-.35],[12.48,-1.34]],timber,.59);
    line([[9.5,-.5],[12.48,-1.49]],summit?snow:cream,.25);
    if(!summit)pine(-10.5,3.1,.57);
  }
  function cableCar(c,p,night){
    const {lower,upper}=terminals;
    const ax=lower.x+5,ay=lower.y-8,bx=upper.x,by=upper.y-7;
    const span=bx-ax,rise=by-ay,sag=3;
    c.save();
    mountainTerminal(c,upper,night);
    mountainTerminal(c,lower,night);
    c.beginPath();c.moveTo(ax,ay);
    c.quadraticCurveTo(ax+span/2,ay+rise/2+2*sag,bx,by);
    c.strokeStyle=night?"#273344":"#3f3934";c.lineWidth=.99;c.stroke();
    c.strokeStyle=night?"#879fb6":"#b09876";c.lineWidth=.31;c.stroke();
    for(const [x,y,r] of [[ax,ay,1],[bx,by,.76]]){
      oval(c,x,y,1.56*r,1.56*r,night?"#252438":"#4b382d");
      oval(c,x,y,1.17*r,1.17*r,night?"#7a8399":"#bd9165");
      oval(c,x,y,.66*r,.66*r,night?"#424153":"#874e2f");
    }
    const dock=1-Math.min(1,Math.min(p,1-p)*16);
    if(dock>0){
      const high=p>.5;
      c.save();c.globalAlpha=.38*dock;
      oval(c,high?bx:ax,high?by+10.8:ay+13.6,high?4.7:5.6,high ? .92 : 1.15,"#302135");
      c.restore();
    }
    suspendedCabin(c,ax+span*p,ay+rise*p+4*sag*p*(1-p),11.5-2.7*p,night,(rise+4*sag*(1-2*p))/span);
    c.restore();
  }
  // Use the same tower and launch apron at every stage of the town's development.
  const launchSite={x:771,y:178,towerUnit:window.MESTO_DATA.parts["05/5/body"].h*.75};
  const launchArt=new Map();
  function northernHeadland(c,night){
    // Push the existing painted shore into the sea. Its rock, grass, night palette
    // and waterline stay continuous at both ends and across the neck of the headland.
    const x0=737,y0=156,w=62,h=56;
    const original=c.getImageData(x0,y0,w,h),land=c.createImageData(w,h);
    for(let x=0;x<w;x++){
      const edge=Math.max(0,Math.min(1,x/14,(w-1-x)/7));
      const extension=(19.5+1.5*Math.sin(x*.18))*edge*edge*(3-2*edge);
      let shore=0;
      const waterContrast=night?34:19;
      while(shore<h-1){
        const row=(shore*w+x)*4;
        if(original.data[row+2]-original.data[row+1]<waterContrast)break;
        shore++;
      }
      for(let y=0;y<h;y++){
        const envelope=y<12 ? y/12 : (h-1-y)/(h-1-12);
        const sample=Math.min(h-1,y+extension*envelope);
        const row=Math.floor(sample),a=(row*w+x)*4,b=(Math.min(row+1,h-1)*w+x)*4;
        const dest=(y*w+x)*4,f=sample-row;
        const cover=Math.max(0,Math.min(1,sample-shore+1));
        for(let k=0;k<4;k++){
          const raised=original.data[a+k]*(1-f)+original.data[b+k]*f;
          land.data[dest+k]=original.data[dest+k]*(1-cover)+raised*cover;
        }
      }
    }
    c.putImageData(land,x0,y0);
    // Both northern road paintings share this paved junction. Fade the last
    // few cobbles into the original road, keeping its painted southern edge.
    c.save();
    const pavement=c.createLinearGradient(777,185,796,207);
    pavement.addColorStop(0,night?"#718094":"#d1bf9f");
    pavement.addColorStop(.73,night?"#68788d":"#d8c3a1");
    pavement.addColorStop(1,night?"rgba(104,120,141,0)":"rgba(216,195,161,0)");
    c.beginPath();c.moveTo(772,177.8);
    c.bezierCurveTo(773,186.5,777.8,190.3,783.8,194.3);
    c.bezierCurveTo(790,198.6,792,201.8,792.8,206.1);
    c.lineTo(797.2,206.6);
    c.bezierCurveTo(796.5,199,791,195.5,786.5,192.5);
    c.bezierCurveTo(780.3,188.3,776.8,184.8,776.3,177.5);
    c.closePath();c.fillStyle=pavement;c.fill();
    c.beginPath();c.moveTo(772.4,179);
    c.bezierCurveTo(773.2,186,777.6,190.3,784.3,194.8);
    c.quadraticCurveTo(791.8,200.1,792.7,204.8);
    c.strokeStyle=night?"rgba(139,157,167,.57)":"rgba(249,221,172,.85)";c.lineWidth=.8;c.stroke();
    c.restore();
  }
  function spaceport(night){
    if(launchArt.has(night))return launchArt.get(night);
    const art=document.createElement("canvas"),scale=4,h=launchSite.towerUnit;
    art.width=60*scale;art.height=Math.ceil(h+27)*scale;
    const c=art.getContext("2d");c.scale(scale,scale);c.translate(30,h+17);
    const shadow=night?"#324053":"#586568",steel=night?"#7e929e":"#acb6b4";
    const brace=night?"#879aa1":"#a4b0b0",concrete=night?"#6a7984":"#cfbf9e";
    // Only the paved apron is under the buildings. The headland itself belongs to the map.
    polygon(c,[[-23,1],[-16,-5.5],[11,-6.4],[22,-2],[18,2.7],[-4,4.2],[-18,3.1]],concrete);
    stroke(c,[[-20,1.5],[-5,3.2],[16,2]],night?"#7e8b94":"#e2d2b4",.7);
    for(const [x,y] of [[10,.5],[14,.2],[18,-.3]]){
      c.fillStyle=steel;c.fillRect(x-1.45,y-5.2,2.9,5.2);
      oval(c,x,y-5.2,1.45,1,night?"#9ba9ae":"#e1ded1");
      stroke(c,[[x+.8,y-4.3],[x+.8,y-.2]],shadow,.5);
    }
    polygon(c,[[-24,-2],[-19,-3.4],[-14,-2],[-14,.8],[-20,2],[-24,.6]],shadow);
    polygon(c,[[-24,-2],[-19,-4],[-14,-2.3],[-20,-.9]],steel);
    // Four columns, crossed braces, lift rails and the two projecting catch arms.
    const towerTop=-h*1.035;
    polygon(c,[[-19.8,towerTop],[-17,towerTop-1.5],[-12,towerTop],[-12,-1],[-19,-1]],night?"#364b5d":"#6a7b80");
    for(let y=-4;y>towerTop+6;y-=6.7){
      stroke(c,[[-19.1,y],[-12.8,y-6.2],[-19.1,y-6.2],[-12.8,y]],brace,.56);
      stroke(c,[[-19.5,y],[-12.1,y]],shadow,.72);
    }
    for(const x of [-19.6,-16.7,-12.1])stroke(c,[[x,-1],[x,towerTop]],x===-19.6?steel:shadow,.92);
    stroke(c,[[-20.3,towerTop-.8],[-11.6,towerTop-.8]],steel,1.8);
    stroke(c,[[-18,towerTop-1],[-18,towerTop-5]],shadow,.7);
    // The long, open service platform crosses the upper ship in the IFT-5 reference.
    const deck=-h*.91;
    stroke(c,[[-16,deck],[11,deck]],shadow,1.2);
    stroke(c,[[-15,deck+3.5],[10,deck+3.5]],brace,.72);
    for(let x=-14;x<10;x+=4.8)stroke(c,[[x,deck],[x+4.4,deck+3.4],[x+4.4,deck]],shadow,.59);
    stroke(c,[[-13,deck+11],[-6,deck+3.5]],steel,.85);
    polygon(c,[[-18,-h*.65],[-10,-h*.65],[-4,-h*.59],[-3.8,-h*.575],[-12,-h*.62],[-18,-h*.62]],shadow);
    stroke(c,[[-16,-h*.63],[-9,-h*.62],[-3,-h*.59]],steel,1);
    // The apron stays visible below the engines. The side arm carries the stack above it.
    const clearance=13,stackScale=.86,seatY=-clearance-5.5*stackScale;
    oval(c,1,.8,5.8,1.05,night?"rgba(23,36,48,.49)":"rgba(86,78,66,.30)");
    polygon(c,[[-17,seatY+1],[-15,seatY+8.5],[-5,seatY+1.7],[-4.6,seatY],[-14.5,seatY+5.4]],shadow);
    polygon(c,[[-16.8,seatY-1.7],[5.5,seatY-2.5],[6.3,seatY-.5],[-16.8,seatY+1.2]],steel);
    c.save();c.translate(0,-clearance);c.scale(stackScale,stackScale);
    // Full Starship stack. A continuous steel cylinder joins the ship and Super Heavy.
    const body=c.createLinearGradient(-6.2,0,6.2,0);
    const colors=night?["#556c7e","#9eafba","#c5ced0","#8299a9","#526679"]:["#748991","#b4c3c5","#f4f2d8","#aab8bb","#687c85"];
    [0,.17,.35,.7,1].forEach((at,i)=>body.addColorStop(at,colors[i]));
    const split=-h*.57,base=-2.2,cap=-h;
    const shield=c.createLinearGradient(-1,0,6.3,0);
    shield.addColorStop(0,night?"#4c626f":"#68777e");
    shield.addColorStop(.35,night?"#304250":"#3c4a52");
    shield.addColorStop(1,night?"#222f40":"#2e3942");
    const shieldEdge=night?"#526575":"#687880";
    c.fillStyle=body;c.fillRect(-6.2,split,12.4,base-split);
    c.beginPath();c.moveTo(-6.2,split);c.lineTo(-6.2,cap+20);
    c.bezierCurveTo(-6.2,cap+12,-3.1,cap+4.1,.2,cap);
    c.bezierCurveTo(3.9,cap+4.9,6.2,cap+13,6.2,cap+20);
    c.lineTo(6.2,split);c.closePath();c.fillStyle=body;c.fill();
    c.beginPath();c.moveTo(.2,cap);c.bezierCurveTo(-2.8,cap+5.5,-1.3,cap+14,-1.05,cap+22);
    c.lineTo(.8,split-.9);c.lineTo(6.2,split-.9);c.lineTo(6.2,cap+20);
    c.bezierCurveTo(6.2,cap+13,3.9,cap+4.9,.2,cap);c.fillStyle=shield;c.fill();
    // The small forward flaps and broad aft flaps define the silhouette at map scale.
    for(const side of [-1,1]){
      const flap=side===1?shield:steel,edge=side===1?shieldEdge:shadow;
      polygon(c,[[side*4.2,cap+10],[side*8.4,cap+17],[side*9.5,cap+22],[side*5.5,cap+19]],flap);
      stroke(c,[[side*4.2,cap+10],[side*8.4,cap+17],[side*9.5,cap+22]],edge,.58);
      polygon(c,[[side*5.7,split-22],[side*9.4,split-15],[side*13,split-2.3],[side*11.9,split+.7],[side*5.7,split-3]],flap);
      stroke(c,[[side*5.7,split-22],[side*9.4,split-15],[side*13,split-2.3]],edge,.82);
    }
    for(let y=cap+24;y<base-1;y+=3.15){
      const metalWidth=y<split?.3:5.8;
      stroke(c,[[-5.8,y],[metalWidth,y+.1]],night?"rgba(48,69,85,.34)":"rgba(66,88,94,.34)",.40);
    }
    // Open band at stage separation and a pair of folded grid fins below it.
    c.fillStyle=shadow;c.fillRect(-6.2,split,12.4,2.9);
    for(let x=-5;x<5.5;x+=2.1)stroke(c,[[x,split+.35],[x,split+2.6]],steel,.65);
    for(const side of [-1,1]){
      polygon(c,[[side*5.6,split+4.5],[side*8,split+5.5],[side*8.4,split+10],[side*5.8,split+8.2]],shadow);
    }
    stroke(c,[[-4.6,split+12],[-4.6,base-4]],steel,.65);
    for(const x of [-4,0,4])polygon(c,[[x-.65,base],[x+.65,base],[x+1.05,0],[x-1.05,0]],shadow);
    c.restore();
    stroke(c,[[-16.7,seatY-.6],[-8,seatY+.2],[-4,seatY+1.1],[-1.2,seatY+.7]],shadow,1.65);
    stroke(c,[[-16.7,seatY-1.2],[-8,seatY-.6],[-3.8,seatY+.3]],steel,.65);
    if(night){
      oval(c,-18,towerTop-5,.75,.65,"#e98767");
      for(const x of [-21,13,18])oval(c,x,-.6,.53,.5,"#f2ce8c");
    }
    launchArt.set(night,art);return art;
  }
  function drawSpaceport(c,night){
    const art=spaceport(night),{x,y,towerUnit}=launchSite;
    c.drawImage(art,x-30,y-(towerUnit+17),art.width/4,art.height/4);
  }
  function glow(c,x,y,rx,ry,rgb,strength){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const fade=c.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,"rgba("+rgb+","+strength+")");
    fade.addColorStop(.48,"rgba("+rgb+","+strength*.45+")");
    fade.addColorStop(1,"rgba("+rgb+",0)");
    c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore();
  }
  // Coordinates in the painted 175 × 111 public fountain, with the origin at the jet's base.
  function squareLighting(c,fountain){
    c.save();c.translate(fountain.x+fountain.w/2,fountain.y+fountain.h*.60);
    c.scale(fountain.w/175,fountain.h/111);
    // Warm festive wash across the surrounding circular cobble plaza.
    c.save();c.globalCompositeOperation="screen";
    glow(c,0,10,168,58,"255,184,82",.34);
    glow(c,0,4,104,36,"62,226,204",.32);
    c.restore();
    // Submerged lights brighten the painted water while keeping the stone lip in front.
    c.save();c.beginPath();c.ellipse(0,.5,71.5,21.3,0,0,Math.PI*2);c.clip();
    c.globalCompositeOperation="screen";
    glow(c,0,1,72,25,"46,214,200",.84);
    for(const x of [-52,-25,0,25,52]){
      const y=x===0?13:Math.abs(x)===25?11:6;
      glow(c,x,y,25,8,"110,252,222",.84);
      oval(c,x,y,2.9,.8,"rgba(218,255,240,.88)");
    }
    c.restore();
    // Eight flush amber fittings ring the plaza and cast rich golden pools across the cobbles.
    for(const [x,y] of [[-108,-4],[108,-4],[-94,20],[94,20],[-52,38],[52,38],[-64,-28],[64,-28]]){
      c.save();c.globalCompositeOperation="screen";
      glow(c,x,y,26,10.5,"255,182,76",.88);
      glow(c,x,y,10,4.2,"255,226,148",.62);
      c.restore();
      oval(c,x,y,2.3,1.15,"#9a7445");oval(c,x,y-.18,1.6,.72,"#ffe9b2");
    }
    c.restore();
  }
  // Transparent animated water over the existing public fountain, in its painted coordinates.
  const spray=Array.from({length:96},(_,i)=>{
    const h=k=>{const s=Math.sin((i+17)*k)*43758.5453;return s-Math.floor(s);};
    const a=2.39996323*i;
    const height=i<34?44+12*h(3):i<65?23+21*h(3):6+15*h(3);
    const reach=i<34?8+13*h(5):i<65?14+13*h(5):15+17*h(5);
    return {x:Math.cos(a)*reach,y:.32*Math.sin(a)*reach,peak:height,offset:h(11),
      size:.36+.74*h(23),duration:Math.sqrt(8*height/390),phase:h(37)*6.283};
  });
  function fountainWater(c,f,t,night,litPool){
    c.save();
    c.translate(f.x+f.w/2,f.y+f.h*.60);c.scale(f.w/175,f.h/111);
    const alpha=c.globalAlpha;
    const bright=litPool?"#d9fff6":night?"#c5ecff":"#fffef3";
    const tint=litPool?"#64f5da":night?"#77badd":"#99e3ea";
    const mist=litPool?"137,255,226":night?"124,203,255":"212,251,255";
    const pulse=.5+.5*Math.sin(2.7*t+.33*Math.sin(3.9*t));
    const head=50+7*pulse+1.35*Math.sin(5.4*t);
    const light=night&&!litPool ? .82 : 1;
    c.lineCap="round";
    // Reflection broken by the surface. Keep the stone lip and the outer plaza dry.
    c.save();c.beginPath();c.ellipse(0,1.5,68,19.5,0,0,Math.PI*2);c.clip();
    for(let i=0;i<32;i++){
      const radius=11+(i*19)%54,a=2.39996*i;
      const x=Math.cos(a)*radius+1.6*Math.sin(t*2+a);
      const y=1+.283*radius*Math.sin(a)+.9*Math.sin(2.9*t+i);
      const flash=.5+.5*Math.sin(3.1*t+a+Math.sin(1.7*t+i));
      c.globalAlpha=alpha*light*(.04+.45*flash*flash);
      oval(c,x,y,(.6+flash)*(1+i%4*.5),.18+flash*.31,i%3===0?tint:bright);
    }
    for(let i=0;i<20;i++){
      const p=(t*.63+i*.381966)%1, a=2.39996*i+.07*Math.sin(2*t+i);
      const r=9+51*p;
      c.globalAlpha=alpha*light*(.21+.21*(i%3===1))*Math.sin(Math.PI*p);
      c.beginPath();c.ellipse(0,1.65,r,.315*r,0,a,a+.14+(i%4)*.072);
      c.lineWidth=.5+(1-p)*.7;c.strokeStyle=i%4?bright:tint;c.stroke();
    }
    for(let i=0;i<12;i++){
      const y=4+i*1.6,u=Math.sin(t*5-i*1.6);
      c.globalAlpha=alpha*light*(.55-.03*i)*(.75+.25*u);
      oval(c,1.6*u,y,3.8+1.4*Math.cos(4*t+i),.63,bright);
    }
    c.restore();
    // At impact, a broken ring travels out from the actual point of entry.
    for(let i=0;i<spray.length;i+=6){
      const d=spray[i],u=(t/d.duration+d.offset)%1,r=1.1+u*7.5;
      c.globalAlpha=alpha*light*(1-u)*.74;
      c.lineWidth=.38+.62*(1-u);c.strokeStyle=bright;
      c.beginPath();c.ellipse(d.x,d.y,r,r*.34,0,d.phase,d.phase+3.8);c.stroke();
      if(u<.55)oval(c,d.x+u*3*Math.sin(d.phase),d.y-3.8*Math.sin(u*5.71),.76,.86,bright);
    }
    c.globalAlpha=alpha;
    glow(c,0,.2,21,5.8,mist,.56);
    glow(c,.65*Math.sin(4*t),-head+5,9.5,12,mist,.42);
    // One column, with overlapping, differently lit strands breaking into spray.
    for(let k=0;k<8;k++){
      const side=k%2?-1:1,ph=k*2.39996;
      const x=side*(.7+k*.61),h=head-k*(3.3+1.1*Math.sin(3*t+ph));
      const end=x*(1.1+.36*Math.sin(2.5*t+ph))+.62*Math.sin(5*t+ph);
      c.globalAlpha=alpha*light*(k<4 ? .35 : .23);
      c.fillStyle=k%2 ? bright : tint;
      c.beginPath();c.moveTo(.7+.23*x,-5.7);
      c.quadraticCurveTo(x*.34+.65,-h*.78,end,-h);
      c.quadraticCurveTo(end+side*2.45,-h*1.015,end+side*2.8,-h+3.7);
      c.bezierCurveTo(end+side*.65,-h-1,side*1.35,-h*.84,x*.23+side*1.27+.7,-5.7);
      c.fill();
    }
    // Project each droplet's parabolic path, and align its highlight with its velocity.
    for(let i=0;i<spray.length;i++){
      const d=spray[i], u=(t/d.duration+d.offset)%1;
      const pressure=.93+.091*Math.sin(2.7*(t-u*d.duration)+d.phase*.14);
      const x=.7+(d.x-.7)*u,y=-5.7+(d.y+5.7)*u-4*d.peak*pressure*u*(1-u);
      const dx=d.x-.7,dy=d.y+5.7-4*d.peak*pressure*(1-2*u);
      const len=Math.min(1-u,.032*d.size*(i<34 ? 1.05 : .95)*(1-.44*u));
      const a=light*alpha*Math.min(1,u*7,(1-u)*19)*(.66+.26*Math.cos(d.phase+t*4));
      c.globalAlpha=a;c.lineWidth=d.size*1.37;c.strokeStyle=i%8===0?tint:bright;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*len,y+dy*len);c.stroke();
      if(i%4===0){
        c.globalAlpha=a*.65;
        oval(c,x-dx*.014,y-dy*.014,.46,.54,bright);
      }
    }
    // Small returning drops at the base scatter onto the pool.
    for(let i=0;i<19;i++){
      const u=(t*1.9+i*.618034)%1,a=2.4*i,r=3+u*11;
      c.globalAlpha=alpha*light*(1-u)*.84;
      oval(c,r*Math.cos(a),r*.3*Math.sin(a)-12*u*(1-u),.76+(i%3)*.4,.74,bright);
    }
    c.restore();
  }
  function lampLight(c,x,y,width,enhanced=false){
    c.save();c.translate(x,y);c.scale(width/10,width/10);
    c.globalCompositeOperation="screen";
    if(enhanced){
      // Soft downward light cone from the lantern glass to the pavement.
      const cone=c.createLinearGradient(2,-18,2,1);
      cone.addColorStop(0,"rgba(255,220,136,.36)");
      cone.addColorStop(.55,"rgba(255,186,84,.16)");
      cone.addColorStop(1,"rgba(255,172,68,0)");
      c.fillStyle=cone;
      c.beginPath();c.moveTo(-.6,-17.5);c.lineTo(4.6,-17.5);c.lineTo(14,1.5);c.lineTo(-10,1.5);c.closePath();c.fill();
      glow(c,1.5,-.2,22,7.8,"255,178,72",.72);
      glow(c,1.5,-.3,10.5,3.8,"255,224,142",.66);
      // Centre of the hanging glass in the original 93 × 246 painting.
      glow(c,2,-18.8,8.8,9.6,"255,202,102",.78);
      glow(c,2,-18.8,3.4,3.8,"255,244,198",.84);
    }else{
      glow(c,1.5,-.3,10,3.3,"255,176,75",.49);
      glow(c,2,-18.8,4.2,4.7,"255,189,91",.40);
    }
    c.restore();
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
  const SHOP_PREVIEW_MAP={
    lavicka:()=>art2k("shop/lavicka.webp?v=doplnky-20261227-1"),
    lampa:()=>art2k("shop/lampa.webp?v=doplnky-20261227-1"),
    zahon:()=>art2k("shop/zahon.webp?v=doplnky-20261227-1"),
    ovocny_strom:()=>art2k("shop/ovocny_strom.webp?v=doplnky-20261227-1"),
    ovocny_strom_zima:()=>art2k("shop/ovocny_strom_zima.webp?v=doplnky-20261227-1"),
    fontana:()=>art2k("shop/fontana.webp?v=doplnky-20261227-1"),
    socha:()=>art2k("shop/socha.webp?v=doplnky-20261227-1"),
    balon:()=>art2k("shop/balon.webp?v=doplnky-20261227-1"),
    plaz:()=>art2k("shop/plaz.webp?v=doplnky-20261227-1"),
    lanovka:()=>art2k("shop/lanovka.webp?v=doplnky-20261227-1"),
    lanovka_kabinka:()=>art2k("shop/lanovka_kabinka.webp?v=doplnky-20261227-1"),
    raketa:()=>art2k("shop/raketa.webp?v=doplnky-20261227-1"),
    ciapka:()=>art2k("shop/postava_ciapka.webp?v=doplnky-20261227-1"),
    tricko:()=>art2k("shop/postava_tricko.webp?v=doplnky-20261227-1"),
    okuliare:()=>art2k("shop/postava_okuliare.webp?v=doplnky-20261227-1"),
    kostym:()=>art2k("shop/postava_kostym.webp?v=doplnky-20261227-1"),
    jar:()=>art2k("shop/tema_jar.webp?v=doplnky-20261227-1"),
    jesen:()=>art2k("shop/tema_jesen.webp?v=doplnky-20261227-1"),
    zima:()=>art2k("shop/tema_zima.webp?v=doplnky-20261227-1"),
  };
  function loadTransientImg(src){
    return new Promise((resolve,reject)=>{
      const im=new Image();
      im.decoding="async";
      im.onload=()=>resolve(im);
      im.onerror=()=>reject(Error("Chýba "+src));
      im.src=src;
    });
  }
  async function nightLightsPreview(c){
    if(window.MESTO_DATA?.v2k){
      const key="noc:2k";
      let thumb=shopThumbCache.get(key);
      if(!thumb){
        thumb=document.createElement("canvas");thumb.width=120;thumb.height=82;
        const g=thumb.getContext("2d");
        const sky=g.createLinearGradient(0,0,0,82);
        sky.addColorStop(0,"#11203a");sky.addColorStop(1,"#203556");
        g.fillStyle=sky;g.fillRect(0,0,120,82);
        // Subtle cobblestone plaza floor wash
        glow(g,60,62,48,22,"255,196,102",.28);
        glow(g,60,62,28,12,"76,232,214",.42);
        // Glowing central fountain basin
        oval(g,60,62,26,11,"rgba(36,88,118,.85)");
        oval(g,60,61,20,8,"rgba(96,234,218,.72)");
        oval(g,60,59,6,3.5,"rgba(220,255,246,.82)");
        glow(g,60,52,14,12,"188,255,242",.40);
        // Load real 2K painted lamps & place on both sides of the fountain
        try{
          const lampImg=await loadTransientImg(SHOP_PREVIEW_MAP.lampa());
          const lw=lampImg.naturalWidth||lampImg.width, lh=lampImg.naturalHeight||lampImg.height;
          const drawH=54, drawW=drawH*lw/lh;
          const dx=(120-drawW)/2, dy=22;
          g.save();g.globalCompositeOperation="screen";
          glow(g,dx+drawW*(12/lw),dy+drawH*(20/lh),15,15,"255,214,118",.78);
          glow(g,dx+drawW*(133/lw),dy+drawH*(20/lh),15,15,"255,214,118",.78);
          g.restore();
          g.drawImage(lampImg,dx,dy,drawW,drawH);
          drawGarland(g,dx+drawW*(12/lw),dy+drawH*(20/lh),dx+drawW*(133/lw),dy+drawH*(20/lh),15,11,0,.98);
          drawGarland(g,dx+drawW*(12/lw),dy+drawH*(30/lh),dx+drawW*(133/lw),dy+drawH*(30/lh),22,9,1.2,.78);
        }catch{
          drawGarland(g,18,22,102,22,16,11,0,.96);
        }
        // Subtle plaza kerb lights
        for(let i=0;i<6;i++){
          const a=(i/6)*Math.PI*2+0.35;
          const kx=60+Math.cos(a)*34, ky=62+Math.sin(a)*14;
          glow(g,kx,ky,6,4,"255,218,124",.72);
          oval(g,kx,ky,1.2,1.2,"rgba(255,248,216,.95)");
        }
        if(shopThumbCache.size>=32)shopThumbCache.delete(shopThumbCache.keys().next().value);
        shopThumbCache.set(key,thumb);
      }
      c.clearRect(0,0,c.canvas.width,c.canvas.height);
      c.drawImage(thumb,0,0,c.canvas.width,c.canvas.height);
      return;
    }
    const f=window.MESTO_DATA.parts.fontana,atlas=await MestoOstrov.picture(f.bank+"-noc");
    const w=c.canvas.width,h=c.canvas.height,scale=Math.min(w/255,h/150);
    c.save();
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#162638");sky.addColorStop(1,"#2f4659");
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);c.scale(scale,scale);
    c.translate(-f.x-f.w/2,-f.y-f.h*.58);
    c.drawImage(atlas,f.u,f.v,f.w,f.h,f.x,f.y,f.w,f.h);
    squareLighting(c,f);
    const lx=f.x-16, rx=f.x+f.w+16, ly=f.y+f.h*.74;
    for(const px of [lx,rx]){
      lampLight(c,px,ly,14,true);
      sprite(c,1,px,ly,14,{moonlight:true});
    }
    drawGarland(c,lx+3,ly-25,rx-3,ly-25,18,11,0,.95);
    c.restore();
  }
  async function seasonPreview(c,season,night){
    const ground=await seasonalGround(season,night),w=c.canvas.width,h=c.canvas.height;
    c.save();c.scale(w/120,h/82);
    c.drawImage(ground,2,40,116,41);
    sprite(c,3,62,65,56,{season,moonlight:night});
    c.restore();
  }
  async function housePreview(c,color,stillCurrent=()=>true){
    if(window.MESTO_DATA?.v2k && MestoOstrov.picture2k){
      const img=await MestoOstrov.picture2k("parcels/06_L2.webp",false);
      if(!stillCurrent())return;
      const sample=color && MestoOstrov.tintHome06 ? MestoOstrov.tintHome06(img,color,false) : img;
      const w=c.canvas.width,h=c.canvas.height,scale=Math.min((w-8)/sample.width,(h-8)/sample.height);
      c.clearRect(0,0,w,h);
      c.drawImage(sample,(w-scale*sample.width)/2,(h-scale*sample.height)/2,scale*sample.width,scale*sample.height);
      if(sample!==img && sample instanceof HTMLCanvasElement){sample.width=1;sample.height=1;}
      return;
    }
    const key="06-pilot",data=window.MESTO_DATA,f=data.parts[key],atlas=await MestoOstrov.picture(f.bank+"-den");
    if(!stillCurrent())return;
    const sample=document.createElement("canvas");sample.width=f.w;sample.height=f.h;
    sample.getContext("2d").drawImage(atlas,f.u,f.v,f.w,f.h,0,0,f.w,f.h);
    if(color){
      const mask=atob(data.hits[key]||"");
      recolor(sample,{items:{},color},[{id:"06",x:0,y:0,w:f.w,h:f.h}],(x,y)=>{
        const i=y*f.w+x;
        return mask.charCodeAt(i>>3)&(128>>(i%8))?"06":null;
      },false);
    }
    const w=c.canvas.width,h=c.canvas.height,scale=Math.min((w-10)/f.w,(h-10)/f.h);
    c.clearRect(0,0,w,h);
    c.drawImage(sample,(w-scale*f.w)/2,(h-scale*f.h)/2,scale*f.w,scale*f.h);
  }
  async function preview2kItem(c,item,options={}){
    const night=Boolean(options.moonlight);
    const winter=options.winter || options.season==="zima";
    const mapKey=(item.id==="ovocny_strom" && winter)?"ovocny_strom_zima":item.id;
    const getter=SHOP_PREVIEW_MAP[mapKey];
    if(!getter)return;
    const cacheKey=`${mapKey}:${night?1:0}`;
    let thumb=shopThumbCache.get(cacheKey);
    if(!thumb){
      const img=await loadTransientImg(getter());
      thumb=document.createElement("canvas");thumb.width=120;thumb.height=82;
      const g=thumb.getContext("2d");
      const iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height;
      if(MestoTovar.seasons.includes(item.id)){
        // Cover-fill seasonal island card
        const sc=Math.max(120/iw,82/ih);
        const dw=iw*sc, dh=ih*sc;
        g.drawImage(img,(120-dw)/2,(82-dh)/2,dw,dh);
        if(night){
          g.save();g.globalCompositeOperation="multiply";
          g.fillStyle="rgba(34,54,104,.55)";g.fillRect(0,0,120,82);
          g.restore();
        }
      }else{
        const pad=4;
        const sc=Math.min((120-pad*2)/iw,(82-pad*2)/ih);
        const dw=iw*sc, dh=ih*sc;
        const dx=(120-dw)/2, dy=(82-dh)/2;
        if(night && (item.id==="lampa" || item.id==="plaz" || item.id==="raketa" || item.id==="balon")){
          const bg=g.createLinearGradient(0,0,0,82);
          bg.addColorStop(0,"#122038");bg.addColorStop(1,"#203454");
          g.fillStyle=bg;g.fillRect(0,0,120,82);
        }
        g.drawImage(img,dx,dy,dw,dh);
        if(item.id==="lanovka"){
          try{
            const cab=await loadTransientImg(SHOP_PREVIEW_MAP.lanovka_kabinka());
            const cw=14, ch=20;
            g.drawImage(cab,dx+dw*0.56-cw/2,dy+dh*0.44-4,cw,ch);
          }catch{}
        }
        if(night){
          g.save();g.globalCompositeOperation="source-atop";
          g.fillStyle="rgba(30,48,96,.42)";g.fillRect(0,0,120,82);
          g.restore();
          g.save();g.globalCompositeOperation="screen";
          if(item.id==="lampa"){
            glow(g,dx+dw*(12/iw),dy+dh*(20/ih),14,14,"255,214,118",.82);
            glow(g,dx+dw*(133/iw),dy+dh*(20/ih),14,14,"255,214,118",.82);
          }else if(item.id==="plaz"){
            glow(g,dx+dw*(71/iw),dy+dh*(31/ih),16,16,"255,232,148",.88);
          }else if(item.id==="raketa"){
            glow(g,dx+dw*(80/iw),dy+dh*(18/ih),7,7,"255,92,72",.82);
            glow(g,dx+dw*(112/iw),dy+dh*((ih-32)/ih),18,16,"255,220,152",.65);
          }else if(item.id==="balon"){
            glow(g,dx+dw*0.5,dy+dh*0.64,12,12,"255,198,92",.68);
          }
          g.restore();
        }
      }
      if(shopThumbCache.size>=32)shopThumbCache.delete(shopThumbCache.keys().next().value);
      shopThumbCache.set(cacheKey,thumb);
    }
    c.clearRect(0,0,c.canvas.width,c.canvas.height);
    c.drawImage(thumb,0,0,c.canvas.width,c.canvas.height);
  }
  function preview(c,item,options={}){
    c.clearRect(0,0,c.canvas.width,c.canvas.height);
    if(window.MESTO_DATA?.v2k){
      if(item.id==="noc")return nightLightsPreview(c);
      return preview2kItem(c,item,options);
    }
    if(!sheet)return;
    if(item.id==="noc")return nightLightsPreview(c);
    if(MestoTovar.seasons.includes(item.id))return seasonPreview(c,item.id,options.moonlight);
    const w=c.canvas.width,h=c.canvas.height,m={...options,[item.id]:true};
    c.save();c.scale(w/120,h/82);
    if(item.id==="lampa"){
      for(const [x,y,width] of [[37,66,17],[79,75,22]]){
        if(options.moonlight)lampLight(c,x,y,width,false);
        sprite(c,1,x,y,width,m);
      }
    }else if(item.id==="lanovka"){
      stroke(c,[[8,27],[112,2.3]],options.moonlight?"#85888a":"#80776a",1.5);
      hangingCabin(c,54,27-(54-8)*.237,42,options.moonlight);
    }else if(item.id==="raketa"){
      const art=spaceport(Boolean(options.moonlight));
      const height=77,width=height*art.width/art.height;
      c.drawImage(art,60-width/2,2,width,height);
    }else if(item.sprite>=0){
      const s=tile(item.sprite,m);sprite(c,item.sprite,60,74,Math.min(96,66*s.width/s.height),m);

    }
    c.restore();
  }
  // Fruit is also part of the residential garden paintings. Restrict the
  // winter pass to measured crowns, before the seasonal tint and lights.
  const gardenCrowns=[
    [286,572,19,12],[394,577,17,14],[461,608,15,13],[530,562,17,14],[555,572,9,6],
    [625,568,16,10],[667,588,11,5],[391,502,9,8],[434,483,17,12],
    [495,456,10,8],[533,437,11,10],[555,435,18,14],[562,479,8,4],
    [583,477,6,5],[603,487,9,7],[619,461,20,16],[670,500,14,12],[675,524,11,9],
    [881,534,18,14],[943,522,14,12],[955,470,9,8],[1019,435,4,6],
    [1061,422,20,12],[1203,429,11,10],[1366,538,7,8],
    [902,567,8,7],[934,577,16,13],[973,570,8,6],[1005,590,11,8],
    [1046,596,18,14],[1133,625,15,9],[1184,612,20,15],[1209,584,3,3],[1238,586,11,9],
    [1275,571,10,7],[1313,611,15,12],[1340,612,7,5],[1342,579,16,12],[1356,569,7,6]
  ];
  function winterCrowns(front,park){
    const crowns=front.some(f=>/^(?:1[1-9]|2\d|30)\/5\/body$/.test(f.key))?gardenCrowns.slice():[];
    // P2 reuses the two lowest branches of the final panorama even in a new town.
    // The park layer sits above the unfinished lots and has its own visibility.
    if(park || crowns.length){
      const layer=park?"P2":undefined;
      crowns.push([1058,604,4,3,layer],[1096,619,6,4,layer]);
    }
    // In the small villa paintings the trees belong to the house's own
    // click mask. Each pair is registered to that level, not to the final garden.
    const villa=front.find(f=>f.id==="15");
    const pairs=[[[317,577,5,4],[344,576,3,3]],[[313,571,6,5],[356,573,6,5]],
      [[315,572,8,6],[354,574,7,5]],[[318,575,8,6],[352,576,7,5]]];
    const pair=villa && pairs[Number(villa.key.split("/")[1])-1];
    if(pair)for(const crown of pair)crowns.push([...crown,"15"]);
    if(front.some(f=>/^14\/[1-4]\/body$/.test(f.key)))crowns.push([461,610,10,9,"14"]);
    return crowns;
  }
  function winterGardens(im,crowns,pick,night,visibleFinal){
    const d=im.data,w=im.width;
    for(const [cx,cy,rx,ry,owner] of crowns){
      // Include the bright rim around a warm centre. Sample the untouched
      // foliage before writing any pixels in this crown.
      const fill=new Map();
      for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++){
        if(((x-cx)/rx)**2+((y-cy)/ry)**2>1)continue;
        const j=4*(y*w+x),r=d[j],g=d[j+1],b=d[j+2];
        if(r<g*1.25 || r<b*(night?1.35:2) || r<(night?24:50))continue;
        for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
          const k=j+4*(v*w+u);
          const weight=u || v ? (u && v ? .20 : .48) : 1;
          fill.set(k,Math.max(weight,fill.get(k)||0));
        }
      }
      for(const [j,weight] of fill){
        const x=(j/4)%w,y=Math.floor(j/4/w);
        if(!owner && visibleFinal && !visibleFinal(x,y))continue;
        const id=pick(x,y);
        if(id && id!==owner)continue;
        let sumR=0,sumG=0,sumB=0,n=0;
        for(let radius=3;radius<=6 && n<3;radius+=3){
          for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
            const k=j+4*(v*w+u);
            if(d[k+1]<=d[k] || d[k+1]<d[k+2]*1.12 || fill.has(k))continue;
            sumR+=d[k];sumG+=d[k+1];sumB+=d[k+2];n++;
          }
        }
        if(n>=3){
          const shade=.67+.58*(.3*d[j]+.6*d[j+1]+.1*d[j+2])/(night?90:160);
          const mix=shade*weight/n;
          d[j]=d[j]*(1-weight)+mix*sumR;
          d[j+1]=d[j+1]*(1-weight)+mix*sumG;
          d[j+2]=d[j+2]*(1-weight)+mix*sumB;
        }
      }
    }
  }
  function recolor(scene,options,front,pick,night,visibleFinal,park){
    const {items:m,color}=options;
    const season=MestoTovar.selectedSeason(m);
    const winter=season==="zima" || (!season && options.winter);
    const crowns=winter?winterCrowns(front,park):[];
    if(!season && !color && !crowns.length)return;
    const c=scene.getContext("2d"),im=c.getImageData(0,0,scene.width,scene.height),d=im.data,sw=im.width;
    if(crowns.length)winterGardens(im,crowns,pick,night,visibleFinal);
    if(season){
      const palette=leafPalettes[season][night?"night":"day"];
      // Only vegetated land is seasonal. The sea, playing surface and racetrack
      // keep their painted colours even where sand or reflections look green.
      const mask=document.createElement("canvas");mask.width=sw;mask.height=im.height;
      const shore=mask.getContext("2d");
      const coast=[[20,341],[76,267],[155,203],[94,159],[179,109],[357,62],[506,74],
        [636,146],[769,213],[1042,224],[1190,211],[1387,193],[1501,221],[1520,259],[1478,297],
        [1557,332],[1612,375],[1645,430],[1634,471],[1554,518],[1468,554],[1484,619],[1546,674],
        [1518,731],[1374,712],[1230,680],[1051,663],[823,676],[629,681],[448,707],[294,737],
        [145,758],[96,700],[143,635],[150,569],[115,513],[82,484],[45,444],[28,398]];
      shore.filter="blur(6px)";shore.beginPath();coast.forEach(([x,y],i)=>i?shore.lineTo(x,y):shore.moveTo(x,y));shore.closePath();shore.fill();
      shore.globalCompositeOperation="destination-out";
      for(const f of front.filter(o=>o.id==="STD")){
        shore.filter="blur(1px)";shore.beginPath();shore.ellipse(f.x+f.w*.51,f.y+f.h*.51,f.w*.37,f.h*.21,0,0,2*Math.PI);shore.fill();
      }
      const land=shore.getImageData(0,0,sw,im.height).data;
      for(let y=60;y<Math.min(760,im.height);y++)for(let x=0;x<sw;x++){
        const j=4*(sw*y+x),r=d[j],g=d[j+1],b=d[j+2];
        if(land[j+3] && g>=r*.96 && g>b*1.28 && r>b*1.2 && g-b>15){
          tintPlantPixel(d,j,palette,land[j+3]/255);
        }
      }
    }
    if(color){
      const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
      for(const f of front.filter(e=>/^\d\d$/.test(e.id))){
        for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++){
          const j=4*(y*sw+x),r=d[j],g=d[j+1],b=d[j+2],dy=(y-f.y)/f.h;
          const wall=dy>.25 && dy<.84 && r>g*.99 && r<g*1.35 && g>b && g<b*1.61 && r>65;
          if(!wall || pick(x,y)!==f.id)continue;
          const l=(r*.45+g*.45+b*.1);
          for(let k=0;k<3;k++)d[j+k]=d[j+k]*.24+rgb[k]*(l/176)*.76;
        }
      }
    }
    c.putImageData(im,0,0);
  }
  const beachImages=new Map();
  function beachImage(night){
    if(beachImages.has(night))return beachImages.get(night);
    const source=tile(7,{moonlight:night});
    const image=document.createElement("canvas");
    image.width=source.width;image.height=source.height;
    const c=image.getContext("2d");
    c.drawImage(source,0,0);
    // Blend the keeper's house into the existing beach. The shop illustration
    // includes a separate shoreline, which does not belong on the town map.
    c.globalCompositeOperation="destination-in";
    const ground=c.createLinearGradient(0,114,0,149);
    ground.addColorStop(0,"#fff");ground.addColorStop(1,"transparent");
    c.fillStyle=ground;c.fillRect(0,0,image.width,image.height);
    // Keep the original parasol and a narrow patch of sand at its foot.
    c.globalCompositeOperation="source-over";c.save();c.beginPath();
    c.moveTo(151,157);c.bezierCurveTo(155,143,169,129,182,129);
    c.bezierCurveTo(195,130,211,144,216,158);
    c.quadraticCurveTo(209,164,183,163);c.lineTo(180,185);
    c.lineTo(175,188);c.lineTo(177,163);c.quadraticCurveTo(161,166,151,157);
    c.closePath();c.clip();c.drawImage(source,0,0);c.restore();
    beachImages.set(night,image);return image;
  }
  let beachMask;
  function prepareBeach(active){
    const image=beachImage(active.night);
    const width=126,height=width*image.height/image.width;
    // Tower foot on the western rocks, parasol on the sand below the promenade.
    const left=337,top=693;
    if(!beachMask){
      const x=Math.floor(left),y=Math.floor(top);
      const surface=document.createElement("canvas");
      surface.width=Math.ceil(left+width)-x;surface.height=Math.ceil(top+height)-y;
      const ink=surface.getContext("2d");ink.drawImage(image,left-x,top-y,width,height);
      beachMask=MestoPobrezie.paintedMask("plaz",x,y,ink);
    }
    active.regions.push(beachMask);
    active.beach={image,left,top,width,height};
  }
  // The central public fountain has its own map ID; purchases carry a separate pick ID.
  const squareLayout=[
    ["ovocny_strom",3,431,434,30],["socha",5,458,377,17],["lampa",1,739,375,10],
    ["lampa",1,830,375,10],["lavicka",0,660,398,18],["zahon",2,953,398,20],["fontana",4,1268,601,26]
  ];
  // Foot of each standard on the verge of the painted streets, square ring and promenade, in island coordinates.
  const roadLights=[
    // Main southern avenue
    [761,536],[861,544],[751,591],[863,606],[743,639],[867,641],
    // Circular square perimeter
    [652,424],[944,424],[674,498],[920,498],
    // Southern seafront promenade balustrade pillars
    [358,667],[424,682],[504,678],[640,660],[725,656],
    [890,657],[988,648],[1128,658],[1235,674],[1330,665],
    // Residential avenues, west & east promenades, and north avenue
    [597,533],[1007,567],[488,558],[1222,582],
    [298,554],[375,546],[1115,574],[1330,570],
    [285,480],[1355,495],[736,344],[810,302],[760,260],[1135,342],[1248,298]
  ];
  function cityNightLighting(c,active){
    c.save();
    c.globalCompositeOperation="screen";
    // Warm golden boulevard wash down the central avenue to the beach steps and along the promenade.
    glow(c,808,582,82,92,"255,176,74",.32);
    glow(c,808,658,125,38,"255,186,86",.34);
    glow(c,535,668,185,34,"255,178,76",.24);
    glow(c,1115,664,195,36,"255,178,76",.24);
    // Warm uplights into the two public square trees.
    for(const t of active.front.filter(f=>f.id==="strom-zapad" || f.id==="strom-vychod")){
      glow(c,t.x+t.w*.5,t.y+t.h*.58,t.w*.58,t.h*.46,"255,194,96",.38);
    }
    // Architectural night lighting for all built houses, towers, stadium, racetrack, garage and factories.
    const highTowers=[];
    for(const f of active.front){
      const cx=f.x+f.w*.5, cy=f.y+f.h*.52;
      if(/^(?:\d\d|D\d+)$/.test(f.id)){
        const tall=f.h>95;
        // Ground-floor warm spill and facade uplighting.
        glow(c,cx,f.y+f.h*.78,Math.max(24,f.w*.68),Math.max(16,f.h*.34),"255,184,78",tall?.42:.34);
        glow(c,cx,cy,Math.max(20,f.w*.58),Math.max(18,f.h*.44),"255,204,110",tall?.36:.26);
        if(tall){
          // Skyscraper crown accent and subtle vertical architectural light wash.
          glow(c,cx,f.y+f.h*.16,f.w*.52,f.h*.24,"255,216,136",.36);
          highTowers.push({x:cx,y:f.y+Math.max(3,f.h*.035),w:f.w,h:f.h});
        }
      }else if(f.id==="STD"){
        // Iconic bright stadium floodlights illuminating the pitch and arena rim.
        glow(c,cx,f.y+f.h*.48,f.w*.48,f.h*.34,"255,248,218",.68);
        glow(c,cx,f.y+f.h*.46,f.w*.64,f.h*.48,"255,222,148",.38);
        for(const [ux,uy] of [[.18,.28],[.82,.26],[.22,.70],[.78,.68]]){
          glow(c,f.x+f.w*ux,f.y+f.h*uy,26,18,"255,244,200",.62);
        }
      }else if(f.id==="TR"){
        // Warm racetrack floodlights around the circuit.
        glow(c,cx,cy,f.w*.54,f.h*.48,"255,198,104",.36);
        for(const [ux,uy] of [[.22,.35],[.52,.25],[.78,.42],[.35,.72],[.68,.70]]){
          glow(c,f.x+f.w*ux,f.y+f.h*uy,34,18,"255,212,126",.34);
        }
      }else if(f.id==="GAR"){
        glow(c,cx,f.y+f.h*.72,f.w*.62,f.h*.42,"255,202,108",.46);
      }else if(/^F[1-4]$/.test(f.id)){
        glow(c,cx,f.y+f.h*.68,f.w*.56,f.h*.40,"255,186,84",.40);
      }
    }
    // Harbour quay floodlights and warm reflection on the bay water when built.
    if(active.harbour || active.growth?.land?.some(plot=>plot.id==="pristav")){
      for(const [hx,hy] of [[1072,732],[1175,716],[1295,708],[1395,720]]){
        glow(c,hx,hy,36,16,"255,198,98",.46);
        glow(c,hx,hy+36,28,22,"255,182,82",.22);
      }
    }
    active.nightTowers=highTowers;
    c.restore();
  }
  const squareMasks=new Map();
  function prepareSquare(active,c){
    const mods=active.squareDecorations;
    active.squareItems=[];
    const layout=mods.noc ? squareLayout.concat(roadLights.map(([x,y])=>["noc",1,x,y,10])) : squareLayout;
    for(const [id,i,x,y,width] of layout){
      if(!mods[id])continue;
      const image=tile(i,mods),height=width*image.height/image.width;
      if(!squareMasks.has(i)){
        const left=Math.floor(-width/2),top=Math.floor(-height),surface=document.createElement("canvas");
        surface.width=Math.ceil(width/2)-left;surface.height=-top;
        const ink=surface.getContext("2d");
        ink.drawImage(tile(i),-width/2-left,-height-top,width,height);
        squareMasks.set(i,MestoPobrezie.paintedMask(id,left,top,ink,id==="lavicka"?8:64));
      }
      active.squareItems.push({id,image,x,y,width,height,hit:squareMasks.get(i)});
      if(i===1 && active.night)lampLight(c,x,y,width,Boolean(mods.noc));
    }
  }
  function pickSquare(active,wx,wy){
    const items=active.squareItems;
    if(!items)return null;
    for(let i=items.length-1;i>=0;i--){
      const item=items[i];
      let dx=wx-item.x,dy=wy-item.y;
      if(item.id==="ovocny_strom" && (active.treeAngle || active.treeSkew)){
        if(active.treeSkew)dx-=active.treeSkew*dy;
        if(active.treeAngle){
          const cos=Math.cos(active.treeAngle),sin=Math.sin(active.treeAngle);
          [dx,dy]=[cos*dx+sin*dy,-sin*dx+cos*dy];
        }
      }
      const hit=item.hit,x=Math.floor(dx)-hit.left,y=Math.floor(dy)-hit.top;
      if(x<0 || x>=hit.width || y<0 || y>=hit.height)continue;
      const bit=y*hit.width+x;
      if(hit.mask[bit>>3] & (1<<(bit&7)))return "ozdoba/"+item.id;
    }
    return null;
  }
  const mistByLight=new Map();
  function paintedSeaMist(scene,night){
    if(mistByLight.has(night))return mistByLight.get(night);
    // Compress brushwork from the open sky into a low bank above the sea.
    const mist=document.createElement("canvas");
    mist.width=290;mist.height=30;
    const ink=mist.getContext("2d"),w=mist.width,h=mist.height;
    ink.drawImage(scene,8,10,388,64,0,0,w,h);
    const im=ink.getImageData(0,0,w,h),pixels=im.data;
    const tint=night?[148,176,201]:[239,241,230];
    for(let x=0;x<w;x++){
      const u=(x+.5)/w,ends=Math.sin(Math.PI*u)**1.6;
      const middle=.54+.09*Math.sin(8*u)+.035*Math.sin(24*u);
      for(let y=0;y<h;y++){
        const i=(y*w+x)*4;
        const brush=Math.max(0,Math.min(1,night?(pixels[i+1]-18)/38:(pixels[i]-116)/119));
        const v=((y+.5)/h-middle)/(.18+.11*brush);
        pixels[i]=tint[0];pixels[i+1]=tint[1];pixels[i+2]=tint[2];
        pixels[i+3]=Math.round((night?86:111)*ends*Math.exp(-v*v)*(.16+.84*brush));
      }
    }
    ink.putImageData(im,0,0);mistByLight.set(night,mist);return mist;
  }
  function drawSeaMist(c,mist,time){
    const drift=Math.sin(time*.052);
    c.drawImage(mist,1347+12*drift,150,294,30);
    c.save();c.globalAlpha*=.72;
    c.drawImage(mist,1479+7*Math.sin(time*.059+.8),163,180,20);
    c.restore();
  }
  // Centres and half-extents of painted sprays, in the coordinates of their source.
  // Leave trunks, pots, paths and gaps between the boughs in the still painting.
  const westPines=[
    [165,513,14,9],[185,505,13,9],[201,494,16,10],[218,492,17,10],
    [235,494,14,9],[210,503,13,7],[249,504,17,7],[267,512,7,5],
    [141,527,12,7],[161,533,16,9],[181,533,13,7],[193,533,7,5],
    [118,546,13,9],[133,550,15,9],[153,542,15,8],[106,567,11,7],[87,575,12,9]
  ];
  const cliffGarden=[
    [207,660,12,7],[219,652,12,8],[229,648,9,7],[247,662,12,9],
    [262,659,10,8],[275,665,12,7],[254,674,9,6]
  ];
  const squareSprays=[[.52,.17,.20,.17],[.37,.30,.18,.17],[.67,.28,.16,.17],
    [.17,.52,.16,.16],[.42,.50,.18,.18],[.81,.51,.16,.16],[.74,.65,.13,.10],[.27,.64,.14,.12]];
  const orchardSprays=[[55,51,26,22],[87,37,24,23],[129,30,27,22],[165,48,27,23],
    [139,65,21,21],[84,87,29,25],[44,85,24,21],[39,122,22,22],
    [189,84,24,22],[166,116,24,23],[194,133,19,18],[64,137,19,14]];
  const flowerSprays=[[48,79,31,26],[77,46,29,25],[120,44,32,28],[166,55,33,26],[204,79,27,22]];
  // Short, tapered strokes along the tips of the sunlit branches. Keep both
  // the hue and shade from the underlying season, including the night lights.
  function leafTips(sheet,sprays){
    const rgba=sheet.getContext("2d").getImageData(0,0,sheet.width,sheet.height).data;
    const tips=document.createElement("canvas");
    tips.width=sheet.width*3;tips.height=sheet.height*3;
    const c=tips.getContext("2d");c.scale(3,3);
    for(const {u,w,h,phase} of sprays){
      const k=((2+h/2)*sheet.width+u+w/2)*4;
      if(rgba[k+3]<150)continue;
      const r=rgba[k],g=rgba[k+1],b=rgba[k+2];
      const dark=`rgba(${r*.57},${g*.60},${b*.64},.52)`;
      const light=`rgba(${Math.min(255,r*1.23+g*.18)},${Math.min(255,g*1.27)},${b*1.15+g*.18},.72)`;
      for(let j=0;j<9;j++){
        const a=phase+j*2.40,radius=.07+.029*j;
        const x=u+w*(.48+radius*Math.cos(a)),y=2+h*(.43+.75*radius*Math.sin(a));
        const l=Math.min(1.95,w*.12)*(.76+.22*Math.cos(a*3));
        c.save();c.translate(x,y);c.rotate(-.8+.76*Math.sin(phase+j));
        c.beginPath();c.moveTo(-l,0);c.quadraticCurveTo(-l*.2,-l*.92,l,-l*.12);
        c.quadraticCurveTo(l*.28,l*.83,-l,0);c.fillStyle=j%3?light:dark;c.fill();c.restore();
      }
    }
    return tips;
  }
  // A soft edge keeps the original brush strokes continuous across overlapping branches.
  // Build once per scene from the current lit and seasonally tinted artwork.
  function foliage(source,regions,x,y,strength,scale=1,detail=false){
    const sheet=document.createElement("canvas");
    sheet.width=regions.reduce((w,r)=>w+2*Math.ceil(r[2])+4,0);
    sheet.height=2*Math.ceil(Math.max(...regions.map(r=>r[3])))+4;
    const c=sheet.getContext("2d"),sprays=[];
    let u=2;
    for(const [cx,cy,a,b] of regions){
      const rx=Math.ceil(a),ry=Math.ceil(b),w=2*rx,h=2*ry;
      const left=Math.round(cx)-rx,top=Math.round(cy)-ry;
      c.drawImage(source,left,top,w,h,u,2,w,h);
      c.save();c.beginPath();c.rect(u,2,w,h);c.clip();
      c.translate(u+rx,2+ry);c.scale(rx,ry);
      const mask=c.createRadialGradient(0,0,0,0,0,1);
      mask.addColorStop(0,"#000");mask.addColorStop(.52,"#000");mask.addColorStop(1,"transparent");
      c.globalCompositeOperation="destination-in";c.fillStyle=mask;
      c.fillRect(-1,-1,2,2);c.restore();
      const phase=cx*.47+cy*.31;
      sprays.push({u,w,h,dx:(left+rx)*scale,dy:(top+ry)*scale,phase,reach:(.82+.18*Math.cos(phase))*strength});
      u+=w+4;
    }
    return {sheet,sprays,x,y,scale,tips:detail?leafTips(sheet,sprays):null};
  }
  function drawFoliage(c,group,time,wind,view){
    const {sheet,sprays,x,y,scale,tips}=group;
    for(const sp of sprays){
      const {dx,dy,phase,reach,u,w,h}=sp;
      // Cull offscreen branches at high zoom, allowing room for sway and rotation.
      const pad=(w+h)*scale*.5+6;
      if(view && (x+dx+pad<view.left || x+dx-pad>view.right ||
          y+dy+pad<view.top || y+dy-pad>view.bottom))continue;
      // Gusts move inland. Branches lag the gust and the tips spring back a little faster.
      const t=time-(x+dx)*.007-dy*.012;
      const gust=.63+.23*Math.sin(.71*t)+.14*Math.sin(1.13*t+.8);
      const sway=gust*(.76*Math.sin(t*1.78)+.24*Math.sin(t*2.83+.8));
      const flutter=Math.sin(t*3.84+phase)+.42*Math.sin(t*5.31+phase*1.6);
      const bend=wind*reach*(sway+.21*flutter);
      // Each cluster follows an arc about its attachment to a larger limb.
      const arm=9+reach*3,side=arm*.46*Math.cos(phase),angle=bend/arm;
      c.save();c.translate(x+dx-side,y+dy+arm);c.rotate(angle);
      c.translate(side,-arm);
      const width=w*scale,height=h*scale;
      c.drawImage(sheet,u,2,w,h,-width/2,-height/2,width,height);
      if(tips){
        c.rotate(wind*flutter*.11);
        c.globalAlpha*=.78+.14*flutter;
        c.drawImage(tips,u*3,6,w*3,h*3,-width/2,-height/2,width,height);
      }
      c.restore();
    }
  }
  function prepare(active,hit){
    const c=active.scene.getContext("2d");
    const items=active.options.items;
    if(Object.hasOwn(items,"raketa"))northernHeadland(c,active.night);
    if(items.raketa)drawSpaceport(c,active.night);
    active.seaMist=paintedSeaMist(active.scene,active.night);
    active.squareDecorations={...items,winter:active.options.winter,season:MestoTovar.selectedSeason(items),moonlight:active.night};
    if(items.plaz)prepareBeach(active);
    if(active.night && items.noc){
      squareLighting(c,window.MESTO_DATA.parts.fontana);
      cityNightLighting(c,active);
    }
    prepareSquare(active,c);
    active.production=active.front.filter(f=>VYROBA_TOVARNI[f.id] && active.options.factoryActive?.includes(f.id))
      .map(f=>({icon:product(f.id),x:f.x+f.w*.70,y:f.y+f.h*.76,travel:f.w*.12}));
    active.wind=active.options.winter || active.squareDecorations.season==="zima" ? .52 : 1;
    active.grove=[foliage(active.scene,westPines,0,0,2.45,1,true),foliage(active.scene,cliffGarden,0,0,1.55)];
    for(const item of active.squareItems){
      const fruit=item.id==="ovocny_strom";
      if(!fruit && item.id!=="zahon")continue;
      item.sprays=foliage(item.image,fruit?orchardSprays:flowerSprays,
        item.x-item.width/2,item.y-item.height,fruit?1.06:.68,item.width/item.image.width);
    }
    active.trees=[];
    for(const item of active.front.filter(f=>f.id==="strom-zapad" || f.id==="strom-vychod")){
      const h=Math.floor(item.h*.72),im=c.getImageData(item.x,item.y,item.w,h),leaf=document.createElement("canvas");
      leaf.width=item.w;leaf.height=h;
      for(let y=0;y<h;y++)for(let x=0;x<item.w;x++)if(!hit(item,x+item.x,y+item.y))im.data[(y*item.w+x)*4+3]=0;
      const crown=leaf.getContext("2d");crown.putImageData(im,0,0);
      if(active.squareDecorations.season==="jar"){
        crown.globalCompositeOperation="source-atop";
        for(const [u,v] of [[.32,.46],[.39,.50],[.54,.27],[.63,.32],[.70,.62],[.49,.76],[.30,.72]]){
          blossom(crown,u*leaf.width,v*h,Math.max(1,leaf.width*.034),active.night);
        }
      }
      const regions=squareSprays.map(([x,y,a,b])=>[x*leaf.width,y*h,a*leaf.width,b*h]);
      active.trees.push({item,leaf,branches:foliage(leaf,regions,item.x,item.y+item.h*.72-h,1.85,1,true)});
    }
    const level=active.levels.STD;
    if(!level)return;
    const {x,y,w,h}=window.MESTO_DATA.parts["STD/"+level+"/body"];
    active.pitch=[x+w*.5,y+h*(level===5?.405:.52)];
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
  const wavingSprites=new WeakMap();
  function wavingSprite(image,phase,costume){
    let rig=wavingSprites.get(image);
    if(!rig){
      // Trace the arm on the equipped atlas tile so sleeves, gloves and wristbands stay attached.
      const shoulder=costume?[91,89]:[72,84],elbow=costume?[96,121]:[79,119];
      const edge=costume?[[100,82],[91,85],[85,93],[82,106],[83,117],[87,130],[91,143],[89,154],[89,171]]
        :[[74,76],[70,80],[69,88],[70,107],[71,113],[73,125],[77,137],[78,148],[78,169]];
      function layer(width=image.width){
        const canvas=document.createElement("canvas");canvas.width=width;canvas.height=image.height;
        return canvas.getContext("2d");
      }
      const body=layer(),arm=layer(),frame=layer(image.width+image.height*.4);
      body.drawImage(image,0,0);
      const outline=new Path2D();outline.moveTo(...edge[0]);
      for(const point of edge.slice(1))outline.lineTo(...point);
      outline.lineTo(image.width,edge.at(-1)[1]);outline.lineTo(image.width,edge[0][1]);outline.closePath();
      arm.save();arm.clip(outline);arm.drawImage(image,0,0);arm.restore();
      body.globalCompositeOperation="destination-out";body.fill(outline);
      rig={body:body.canvas,arm:arm.canvas,frame,shoulder,elbow,last:null};
      wavingSprites.set(image,rig);
    }
    const {frame,shoulder,elbow,arm,body}=rig;
    if(rig.last===phase)return frame.canvas;
    rig.last=phase;
    const rise=Math.min(1,phase/.20,(1-phase)/.23);
    const lift=rise*rise*(3-2*rise);
    const swing=Math.sin(2*Math.PI*2.25*Math.max(0,phase-.20)/.57);
    const joint=elbow[1],w=image.width,h=image.height;
    frame.clearRect(0,0,frame.canvas.width,h);
    frame.save();frame.translate(...shoulder);frame.rotate(-1.57*lift);frame.translate(-shoulder[0],-shoulder[1]);
    frame.save();frame.translate(...elbow);frame.rotate((-1.13+.30*swing)*lift);frame.translate(-elbow[0],-elbow[1]);
    frame.drawImage(arm,0,joint-3,w,h-joint+3,0,joint-3,w,h-joint+3);frame.restore();
    frame.drawImage(arm,0,0,w,joint+3,0,0,w,joint+3);frame.restore();
    frame.drawImage(body,0,0);return frame.canvas;
  }
  function pedestrianFrame(pose,items){
    const scale=MestoChodza.scaleAt(pose.y),width=95*scale;
    if(dressed(items) && pose.cell!=null){
      const half=Boolean(images[0]?.half2k);
      return {image:walkerFrame(pose.cell),width,scale:scale*(half?4:2),w:half?60:120,h:half?68.5:137,animated:true,half};
    }
    const tileImage=tile(items.kostym?13:12,items);
    const image=pose.wave==null?tileImage:wavingSprite(tileImage,pose.wave,items.kostym);
    return {image,width,scale:width/tileImage.width,w:tileImage.width,h:tileImage.height};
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
    if((!sheet && !dressed(active?.options?.items || {})) || !active?.options || !pose)return false;
    const {image,scale,w,h,animated,half}=pedestrianFrame(pose,active.options.items);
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
    const {image,width,scale,w,h,animated,half}=pedestrianFrame(pose,items);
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
    c.translate(x,y);c.scale(facing*scale,scale);
    if(!target || pose.wave!=null)c.drawImage(image,-w/2,-h);
    else {
      // Paint the two trouser legs from the equipped character, hinged below the shorts.
      const hip=Math.round(h*.73),half=Math.floor(w/2),bob=-Math.abs(phase)*2.8;
      c.translate(0,bob);
      for(const side of [-1,1]){
        const left=side<0?0:half, legWidth=side<0?half:w-half;
        const pivot=left+legWidth/2-w/2;
        c.save();c.translate(pivot,hip-h);c.rotate(phase*side*.15);
        c.drawImage(image,left,hip,legWidth,h-hip,-legWidth/2,0,legWidth,h-hip);c.restore();
      }
      c.drawImage(image,0,0,w,hip+1,-w/2,-h,w,hip+1);
    }
    c.restore();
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
  // Night stars placed strictly on clear open sky (clear of mountains, L5 skyscrapers and the moon).
  const nightStars=[
    [28,24,1.1,.9],[64,52,.9,2.1],[96,18,1.25,3.4],[118,86,.85,1.5],[148,42,1.0,4.2],
    [186,16,1.15,5.1],[224,64,.9,2.7],[256,30,1.2,.4],[298,54,.85,3.9],[338,22,1.1,1.8],
    [376,48,.95,4.7],[422,19,1.2,2.4],[466,44,.9,5.5],
    [1102,26,1.15,1.1],[1138,68,.9,3.6],[1174,18,1.25,2.2],[1208,92,.85,4.9],[1244,44,1.1,.7],
    [1278,16,1.0,3.1],[1312,74,1.2,5.3],[1346,32,.95,1.6],[1382,104,.85,4.0],[1414,24,1.15,2.8],
    [1436,84,.9,5.8],[1566,22,1.1,1.9],[1592,66,.95,4.4],[1618,34,1.2,.6],[1642,96,.85,3.3],
    [1656,18,1.0,5.0],[1580,114,.9,2.5]
  ];
  // Six one-way gulls gliding across the island with alternating wingbeats and soaring phases.
  const gulls=[
    {start:120,y:106,speed:26,size:4.4,phase:.08,amp:6.5},
    {start:410,y:132,speed:31,size:4.9,phase:.31,amp:5.5},
    {start:730,y:96, speed:23,size:3.7,phase:.54,amp:7.0},
    {start:1040,y:148,speed:34,size:5.1,phase:.76,amp:5.0},
    {start:1340,y:118,speed:28,size:4.2,phase:.19,amp:6.0},
    {start:1610,y:168,speed:30,size:4.6,phase:.63,amp:4.8}
  ];
  // Meadow zones for night fireflies and daytime breeze motes.
  const fireflies=[
    [235,512,18,10,.45,.1],[312,480,22,12,.38,1.4],[420,254,24,11,.42,2.6],
    [336,640,20,10,.50,3.8],[462,654,18,9,.46,5.0],[1210,596,24,12,.40,.9],
    [1318,554,22,11,.44,2.1],[1384,618,18,9,.52,4.3],[1164,274,20,10,.39,3.2]
  ];
  // Follow the painted lip of the beach. The eastern shelf changes with
  // reclamation; the stone quay replaces it when the port is purchased.
  const westBeach=[[424,794],[460,784],[512,771],[563,766],[628,753],[692,751],[775,752],[848,756],[918,765],[974,771]];
  const eastBeach=[[974,771],[1040,786],[1120,806],[1200,826],[1270,822],[1320,795]];
  const eastShelf=[[974,771],[1028,765],[1088,753],[1148,746],[1225,739],[1294,738]];
  // Short water-facing contours, left to right. Never draw behind a rock.
  const rockEdges=[
    [[8,785],[31,798],[56,800],[82,790]],[[65,803],[119,819],[165,812]],
    [[167,867],[215,880],[263,873]],[[211,829],[269,840],[311,832]],
    [[296,837],[324,847],[352,842]],[[341,849],[384,861],[418,858],[462,844]],
    [[481,867],[524,880],[571,872]],[[1460,767],[1496,779],[1528,774]],
    [[1494,804],[1539,823],[1574,820],[1602,806]],[[1519,735],[1569,752],[1614,743]],
    [[1571,704],[1630,733],[1666,725]],[[1545,666],[1597,683],[1666,675]]
  ];
  // Store the brushwork in map units. Vary crest shape and timing
  // independently, with no new random samples between animation frames.
  function breaker(edge,x0,x1,seed,rock){
    let state=seed+71;
    const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    const face=new Path2D(),froth=new Path2D(),spray=new Path2D(),points=[];
    const width=x1-x0,steps=Math.ceil(width/1.5);
    let j=1,ripple=0;
    for(let i=0;i<=steps;i++){
      const u=i/steps,x=x0+u*width;
      while(j<edge.length-1 && x>edge[j][0])j++;
      const [ax,ay]=edge[j-1],[bx,by]=edge[j];
      const fade=Math.sin(u*Math.PI);
      const f=(x-ax)/(bx-ax),slope=(by-ay)/(bx-ax);
      // Rounded turns at rock corners, without extending foam inland.
      const prev=edge[j-2],next=edge[j+1];
      const start=rock && prev?(by-prev[1])/(bx-prev[0]):slope;
      const end=rock && next?(next[1]-ay)/(next[0]-ax):slope;
      const curve=f*(1-f)*(bx-ax)*((1-f)*(start-slope)-f*(end-slope));
      ripple=ripple*.64+(random()-.5)*1.6;
      const bend=rock?0:1.75*Math.sin(x*.076+seed)+1.4*Math.cos(x*.033-seed);
      const y=ay+(by-ay)*f+curve+bend+ripple+.5*Math.sin(.53*x);
      const thickness=fade*(.9+random()*1.8);
      points.push([x,y,fade]);
      if(i===0)face.moveTo(x,y);
      else {
        face.lineTo(x,y);
        const [px,py]=points[i-1];
        if(random()<.57+.38*fade && fade>.08){
          froth.moveTo(px-.2,py);froth.lineTo(x+.3,y);
          froth.lineTo(x,y+thickness);froth.lineTo(px,py+thickness*.5);froth.closePath();
        }
      }
      if(random()<fade*.87){
        const r=.3+random()*.86;
        const dy=thickness+random()**2*(rock?3.5:7);
        spray.moveTo(x+r,y+dy);spray.ellipse(x,y+dy,r,r*.65,0,0,Math.PI*2);
        if(random()>.5){
          spray.moveTo(x-1,y+dy+1);spray.lineTo(x+2.7,y+dy);
          spray.lineTo(x+1.3,y+dy+1.25);spray.closePath();
        }
      }
    }
    for(let i=steps;i>=0;i--){
      const [x,y,fade]=points[i];
      face.lineTo(x,y+fade*((rock?4:8)+random()*3));
    }
    face.closePath();
    const ys=points.map(point=>point[1]);
    return {face,froth,spray,rock,x0:x0-10,x1:x1+10,y0:Math.min(...ys)-6,y1:Math.max(...ys)+56,
      center:(x0+x1)/2,shift:random(),period:rock?3.1+random()*1.8:4.7+random()*1.45,
      reach:rock?6+random()*3:21+random()*10,drift:(random()-.5)*(rock?2:6)};
  }
  const breakers=new Map();
  function waveSet(active){
    const port=active.harbour || active.growth?.land?.some(plot=>plot.id==="pristav");
    const coast=port?westBeach:active.growth?eastShelf:eastBeach;
    if(breakers.has(coast))return breakers.get(coast);
    const waves=rockEdges.map((edge,i)=>breaker(edge,edge[0][0],edge[edge.length-1][0],i,true));
    function shore(edge){
      const end=edge[edge.length-1][0];
      for(let x=edge[0][0],i=0;x<end-24;i++){
        const span=95+(i*47)%63;
        waves.push(breaker(edge,x,Math.min(x+span,end),x,false));
        x+=Math.floor(span*.52);
      }
    }
    shore(westBeach);
    if(!port)shore(coast);
    breakers.set(coast,waves);
    return waves;
  }
  function drawCoastalSurf(c,active,time,night){
    // When zoomed, skip complete crests well outside the visible map.
    const m=c.getTransform(),aligned=m.a>0 && m.d>0 && !m.b && !m.c;
    const opacity=c.globalAlpha*(night ? .57 : 1);
    for(const w of waveSet(active)){
      if(aligned && (m.e+w.x1*m.a<0 || m.e+w.x0*m.a>c.canvas.width ||
        m.f+w.y1*m.d<0 || m.f+w.y0*m.d>c.canvas.height))continue;
      const p=(time/w.period+w.shift)%1;
      // The leading edge slows in the shallows. Small flecks lag behind
      // as the water draws back and the crest disappears.
      const rise=Math.max(0,1-p/.73),fall=Math.max(0,(p-.73)/.27);
      const y=1.6+w.reach*(rise**1.55+.25*fall*fall);
      const wash=Math.sin(p*Math.PI),strength=opacity*wash*(w.rock ? .83 : 1);
      const dx=w.drift*wash;
      // Let the wave break at one end first, then spread along shore.
      const skew=.037*wash*Math.sin(w.shift*17+p*3.2);
      c.save();
      c.transform(1,skew,0,1,dx,y-skew*w.center);
      c.fillStyle=night?"#65c6e7":"#62e3da";
      c.globalAlpha=strength*.27;c.fill(w.face);
      c.fillStyle=night?"#d1edff":"#fffef2";
      c.globalAlpha=strength*.95;c.fill(w.froth);
      const trail=wash*(w.rock?1.4:3.1);
      c.translate(-dx*.65,trail);
      c.globalAlpha=strength*(.41+.48*p);c.fill(w.spray);
      c.restore();
    }
  }
  // Tapered strokes and smaller neighbouring glints follow two overlapping
  // surface ripples. Keep them out of the harbour and the exposed rocks.
  function drawWaterShimmer(c,active,time,night){
    c.save();
    const opacity=c.globalAlpha;
    c.globalCompositeOperation="screen";
    c.fillStyle=night?"#b9defa":"#fff5ce";
    function fleck(x,y,r,h){
      c.moveTo(x-r,y+.25);c.quadraticCurveTo(x,y-h,x+r,y-.18);
      c.quadraticCurveTo(x+.3*r,y+1.4*h,x-r,y+.25);
    }
    function glint(x,y,i,scale,power){
      const t=time*(1.46+i%5*.26)+i*2.39;
      const a=(.5+.5*Math.cos(t))**4*power;
      if(a<.018)return;
      x+=Math.sin(t*.51+y)*2.1*scale;
      y+=Math.sin(time*1.07+x*.08)*1.6*scale;
      const r=scale*(2.5+i%4+1.7*Math.sin(.78*t));
      c.globalAlpha=opacity*a;
      c.beginPath();fleck(x,y,r,scale*1.23);
      if(i%3)fleck(x+r*Math.sin(i),y-scale*2.3,r*.51,scale*.76);
      if(a>.23 && i%4)fleck(x+Math.cos(i)*r,y+scale*2.9,r*.65,scale*.95);
      c.fill();
    }
    for(let i=0;i<54;i++)glint(586+(i*173+29)%376,796+(i*89)%133,i,1.15,night ? .31 : .86);
    for(let i=0;i<44;i++)glint(19+(i*353)%1630,889+(i*19)%45,i+22,1.23,night ? .28 : .65);
    if(night){
      // Broken moonlight, broadening towards the viewer.
      for(let i=0;i<72;i++){
        const d=(i*41)%88;
        glint(1518+d*.14+Math.sin(i*3.71)*(8+d*.19),157+d,i,.88+d*.008,.83);
      }
      for(let i=0;i<15;i++)glint(1534+Math.sin(i*4.5)*15,271+i*1.07,i+4,1.22,.62);
      for(let i=0;i<18;i++)glint(1631+i*1.27+Math.sin(i*2.7)*10,328+i*1.94,i+11,1.25,.4);
    }else{
      // Even at L5 the skyline ends before x=1070. Keep distant flecks
      // between the horizon and the factory roofs on every island level.
      for(let i=0;i<19;i++)glint(1080+(i*211+37)%570,161+(i*17)%7,i,.75,.56);
      for(let i=0;i<15;i++)glint(1569+(i*37)%85,193+(i*29)%101,i+9,.91,.58);
      for(let i=0;i<10;i++)glint(14+(i*23)%58,515+(i*29)%85,i+1,.97,.56);
    }
    c.restore();
  }
  function drawSkyAtmosphere(c,time,night){
    c.save();
    if(night){
      // Gently twinkling stars strictly in open night sky.
      for(let i=0;i<nightStars.length;i++){
        const [sx,sy,r,phase]=nightStars[i];
        const twinkle=.38+.62*Math.pow(.5+.5*Math.sin(time*(1.15+(i%5)*.28)+phase),2.2);
        c.fillStyle=`rgba(232,243,255,${(twinkle*.82).toFixed(3)})`;
        c.beginPath();c.arc(sx,sy,r*(.82+.25*twinkle),0,Math.PI*2);c.fill();
        if(r>1.12 && twinkle>.68){
          c.strokeStyle=`rgba(214,234,255,${((twinkle-.55)*.7).toFixed(3)})`;
          c.lineWidth=.55;
          c.beginPath();c.moveTo(sx-r*2.4,sy);c.lineTo(sx+r*2.4,sy);
          c.moveTo(sx,sy-r*2.4);c.lineTo(sx,sy+r*2.4);c.stroke();
        }
      }
    }
    // Six gulls gliding one-way left-to-right across the island with natural flap/glide cycles.
    const span=1840;
    const gullStroke=night?"rgba(164,194,218,.56)":"#eef5f6";
    const gullEdge=night?"rgba(74,98,124,.50)":"#4b5e63";
    c.lineCap="round";
    for(const g of gulls){
      const pos=((g.start+time*g.speed)%span+span)%span;
      const gx=pos-85;
      const edgeFade=Math.max(0,Math.min(1,pos/130,(span-pos)/130));
      if(edgeFade<=.01)continue;
      const cycle=(time*.21+g.phase)%1;
      const flapping=cycle<.44;
      const flapEnv=flapping ? Math.sin((cycle/.44)*Math.PI) : 0;
      const wingBeat=flapping ? Math.sin(time*6.2+g.phase*14)*flapEnv : -.18;
      const lift=flapping ? -wingBeat*.65 : Math.sin(time*.8+g.phase*6)*.45;
      const gy=g.y+Math.sin(time*.36+g.phase*9)*g.amp+lift;
      const s=g.size, tipY=-s*(.28+wingBeat*.58), midY=-s*(.36+wingBeat*.22);
      c.save();
      c.globalAlpha*=edgeFade;
      c.beginPath();
      c.moveTo(gx-s*1.5,gy+tipY);
      c.quadraticCurveTo(gx-s*.65,gy+midY,gx,gy+.4);
      c.quadraticCurveTo(gx+s*.65,gy+midY,gx+s*1.5,gy+tipY);
      c.strokeStyle=gullEdge;c.lineWidth=1.55;c.stroke();
      c.strokeStyle=gullStroke;c.lineWidth=.9;c.stroke();
      c.restore();
    }
    c.restore();
  }
  function drawMeadowAtmosphere(c,time,night){
    c.save();
    if(night){
      // A handful of warm fireflies drifting lazily over the meadows.
      c.globalCompositeOperation="screen";
      for(let i=0;i<fireflies.length;i++){
        const [bx,by,rx,ry,speed,phase]=fireflies[i];
        const fx=bx+Math.sin(time*speed+phase)*rx+Math.cos(time*speed*.6+i)*5;
        const fy=by+Math.cos(time*speed*.82+phase)*ry;
        const pulse=Math.pow(Math.max(0,Math.sin(time*(1.1+(i%3)*.32)+phase*1.7)),2.4);
        if(pulse<=.02)continue;
        glow(c,fx,fy,6.5+3*pulse,6.5+3*pulse,"255,228,128",.34*pulse);
        oval(c,fx,fy,1.15+.35*pulse,1.15+.35*pulse,`rgba(255,248,196,${(.88*pulse).toFixed(3)})`);
      }
    }else{
      // Subtle warm sunlit breeze motes floating over the daytime meadows.
      for(let i=0;i<18;i++){
        const span=320;
        const baseX=170+((i*197)%1180);
        const baseY=235+((i*89)%415);
        const drift=((time*(9+(i%4)*2.6)+i*43)%span);
        const u=drift/span;
        const alpha=Math.sin(u*Math.PI)*(.22+(i%3)*.09);
        if(alpha<=.01)continue;
        const mx=baseX+drift-span*.5;
        const my=baseY+Math.sin(time*(.7+(i%3)*.25)+i)*9;
        oval(c,mx,my,1.15+(i%2)*.45,1.05+(i%2)*.35,`rgba(255,250,224,${alpha.toFixed(3)})`);
      }
    }
    c.restore();
  }
  // Festive string-light spans linking the square ring, central avenue, and seafront promenade.
  const nightGarlands=[
    // Around the central square
    [654,405,741,356,11,7],[832,356,946,405,11,7],
    [654,405,676,479,10,6],[946,405,922,479,10,6],
    // Across the main southern avenue
    [763,517,863,525,11,8],[753,572,865,587,12,8],[745,620,869,622,12,9],
    // Along the seafront promenade balustrade
    [360,648,426,663,7,6],[426,663,506,659,8,6],[506,659,642,641,10,9],[642,641,727,637,8,6],
    [892,638,990,629,8,7],[990,629,1130,639,10,9],[1130,639,1237,655,8,7],[1237,655,1332,646,8,7]
  ];
  function drawNightLampGlow(c,active,time,enhanced){
    c.save();
    c.globalCompositeOperation="screen";
    for(const item of active.squareItems){
      if(item.id!=="lampa" && item.id!=="noc")continue;
      const pulse=.5+.5*Math.sin(time*1.35+item.x*.07+item.y*.05);
      const scale=item.width/10;
      c.save();c.translate(item.x,item.y);c.scale(scale,scale);
      if(enhanced){
        glow(c,2,-18.8,10.5+2.6*pulse,11.2+2.6*pulse,"255,204,108",.28+.24*pulse);
        glow(c,1.5,-.2,24+3.5*pulse,8.5+1.2*pulse,"255,180,74",.16+.16*pulse);
      }else{
        glow(c,2,-18.8,5.6+1.4*pulse,6.1+1.5*pulse,"255,196,104",.14+.16*pulse);
        glow(c,1.5,-.3,11.5+1.8*pulse,3.8+.6*pulse,"255,176,75",.08+.11*pulse);
      }
      c.restore();
    }
    c.restore();
  }
  function drawNightCityLights(c,active,time){
    c.save();
    // Festive warm string lights spanning the square, avenue and seafront promenade.
    for(const [x1,y1,x2,y2,sag,bulbs] of nightGarlands){
      drawGarland(c,x1,y1,x2,y2,sag,bulbs,time,.96);
    }
    c.globalCompositeOperation="screen";
    // Living stadium floodlight sky beams and perimeter light heads when the stadium is built.
    const stdLevel=active.levels?.STD;
    if(stdLevel){
      const std=window.MESTO_DATA.parts["STD/"+stdLevel+"/body"];
      if(std){
        const breath=.84+.16*Math.sin(time*.85);
        for(const [ux,uy,dx] of [[.17,.29,-48],[.83,.27,48],[.25,.64,-30],[.75,.62,30]]){
          const sx=std.x+std.w*ux, sy=std.y+std.h*uy;
          const beam=c.createLinearGradient(sx,sy,sx+dx,sy-128);
          beam.addColorStop(0,`rgba(255,248,214,${(.52*breath).toFixed(3)})`);
          beam.addColorStop(.45,`rgba(236,244,255,${(.22*breath).toFixed(3)})`);
          beam.addColorStop(1,"rgba(220,238,255,0)");
          c.fillStyle=beam;
          c.beginPath();c.moveTo(sx-5,sy);c.lineTo(sx+5,sy);
          c.lineTo(sx+dx+30,sy-128);c.lineTo(sx+dx-30,sy-128);c.closePath();c.fill();
          glow(c,sx,sy,15*breath,12*breath,"255,246,204",.62*breath);
          oval(c,sx,sy,2.1,1.6,`rgba(255,253,236,${(.92*breath).toFixed(3)})`);
        }
      }
    }
    // Harbour quay floodlights, crane beacon and warm reflections drawn over active.harbour.
    if(active.harbour || active.growth?.land?.some(plot=>plot.id==="pristav")){
      const hBreath=.86+.14*Math.sin(time*1.1);
      for(const [hx,hy] of [[1078,730],[1168,718],[1272,712],[1388,722]]){
        glow(c,hx,hy,40*hBreath,18*hBreath,"255,198,96",.54*hBreath);
        glow(c,hx,hy-10,12*hBreath,12*hBreath,"255,234,168",.64*hBreath);
        oval(c,hx,hy-10,1.6,1.6,"rgba(255,250,224,.92)");
        // Shimmering golden reflection cast onto the dark harbour bay water.
        const drift=Math.sin(time*1.6+hx*.05)*3;
        glow(c,hx+drift,hy+38,32,20,"255,184,78",.32*hBreath);
      }
    }
    // Gentle pulsing crown & aviation beacons on tall towers/skyscrapers.
    for(let i=0;i<(active.nightTowers?.length || 0);i++){
      const t=active.nightTowers[i];
      const blink=.38+.62*Math.pow(.5+.5*Math.sin(time*1.8+i*1.9),2);
      const color=i%3===0?"255,148,112":"255,222,138";
      glow(c,t.x,t.y,8.5*blink,8.5*blink,color,.54*blink);
      oval(c,t.x,t.y,1.25,1.25,`rgba(255,244,218,${(.9*blink).toFixed(3)})`);
    }
    // Warm living night city glow rising gently over the plaza, avenues and skyline.
    const skyPulse=.88+.12*Math.sin(time*.55);
    glow(c,808,390,340,175,"255,186,88",.15*skyPulse);
    glow(c,808,520,250,115,"255,180,78",.12*skyPulse);
    c.restore();
  }
  function cableProgress(time){
    // One 26 s trip, with zero speed only at each reversal.
    return .5-.5*Math.cos((time%26)*Math.PI/13);
  }
  function draw(c,active,t,reducedMotion,walker,harbourPhase=1,harbourStep,view,crowd,animals,cars,doors,playground,reactions){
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
        if(walker && (dressed(m) || sheet)){
          c.save();
          pedestrian(c,walker,m,active,view?.scale,null);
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
      if(walker && (dressed(m) || sheet))actors.push({y:walker.y,kind:0,pose:walker});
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

      // 9. Phase 5: Native crisp 2K painted hot-air balloon floating clearly in frame with tap flare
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
        active.balonRect={x:bx-(bw*sc)/2,y:by-(bh*sc)/2,w:bw*sc,h:bh*sc};
        c.save();
        c.translate(bx,by);
        c.rotate(tilt);
        if(night || flaring){
          c.save();c.globalCompositeOperation="screen";
          if(night){
            const g=c.createRadialGradient(0,bh*sc*0.12,3,0,bh*sc*0.12,42);
            g.addColorStop(0,"rgba(255,198,92,.48)");g.addColorStop(1,"rgba(255,160,60,0)");
            c.fillStyle=g;c.beginPath();c.arc(0,bh*sc*0.12,42,0,Math.PI*2);c.fill();
          }
          if(flaring){
            const ty=bh*sc*0.19;
            glow(c,0,ty,34*flareEnv+6,34*flareEnv+6,"255,168,58",0.88*flareEnv);
            glow(c,0,ty,14*flareEnv+3,14*flareEnv+3,"255,248,196",0.96*flareEnv);
          }
          c.restore();
        }
        c.drawImage(bImg,-(bw*sc)/2,-(bh*sc)/2,bw*sc,bh*sc);
        c.restore();
      }else{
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
    if(!sheet)return;
    c.save();
    drawSkyAtmosphere(c,time,night);
    drawSeaMist(c,active.seaMist,time);
    drawCoastalSurf(c,active,time,night);
    drawWaterShimmer(c,active,time,night);
    fountainWater(c,window.MESTO_DATA.parts.fontana,time,night,Boolean(night && m.noc));
    if(!reducedMotion)for(const group of active.grove)drawFoliage(c,group,time,active.wind,view);
    for(const {item:f,leaf,branches} of active.trees){
      c.drawImage(leaf,f.x,f.y+f.h*.72-leaf.height);
      if(!reducedMotion)drawFoliage(c,branches,time,active.wind,view);
    }
    active.harbour?.draw(c,harbourPhase,harbourStep);
    if(!harbourStep)active.boats?.(c,time);
    for(const line of active.production){
      const phase=reducedMotion ? 0.5 : (time*.24+line.x*.01)%1;
      c.save();
      c.globalAlpha=Math.min(1,phase*12,(1-phase)*12)*(night ? 0.77 : 1);
      c.drawImage(line.icon,line.x+line.travel*phase,line.y-5-phase,8,5.3);
      c.restore();
    }
    active.drawSmoke?.(c,time);
    const squareWind=reducedMotion ? 0 : Math.sin(time*.74)*.66+Math.sin(time*1.66+.9)*.34;
    active.treeAngle=squareWind*.014;
    active.treeSkew=squareWind*.022;
    for(const item of active.squareItems){
      c.save();c.translate(item.x,item.y);
      if(item.id==="ovocny_strom"){
        c.transform(1,0,active.treeSkew,1,0,0);
        c.rotate(active.treeAngle);
      }
      c.drawImage(item.image,-item.width/2,-item.height,item.width,item.height);
      if(!reducedMotion && item.sprays){
        c.translate(-item.x,-item.y);
        drawFoliage(c,item.sprays,time,active.wind,view);
      }
      c.restore();
    }
    if(night){
      drawNightLampGlow(c,active,time,Boolean(m.noc));
      if(m.noc)drawNightCityLights(c,active,time);
    }
    drawMeadowAtmosphere(c,time,night);
    if(walker)pedestrian(c,walker,m,active);
    const stadium=active.pitch || [1390,374];
    if(stages.STD>=5)sprite(c,15,stadium[0],stadium[1]+9,6,m);
    if(m.balon){
      const bx=1118+56*Math.sin(time*.14)+12*Math.sin(time*.29+.8);
      const by=152+9.5*Math.sin(time*.21+.4)+3.2*Math.cos(time*.37);
      const tilt=reducedMotion ? 0 : Math.cos(time*.14)*.024;
      sprite(c,6,bx,by,51,m,tilt);
    }
    if(active.beach){
      const {image,left,top,width,height}=active.beach;
      c.drawImage(image,left,top,width,height);
    }
    if(m.lanovka)cableCar(c,reducedMotion ? .5 : cableProgress(time),night);
    c.restore();
  }
  return {load,loadResidents,loadAnimals,loadCars,loadPlayground,loadEnvironment,dress,dressed,evictUnusedOutfit,preview,housePreview,draw,recolor,prepare,sprite,product,pickSquare,hitPedestrian,visibleStop,bitmapMetrics};
})();
