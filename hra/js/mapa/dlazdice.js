"use strict";
window.Mapa44=(()=>{
 const map=window.V44map,url=new URL('../../../mapa/',document.currentScript.src);
 const cache=new Map(),assets=new Map(),pending=new Map(),failed=new Map();
 // One complete 3x terrain and its fallback fit in 9.6 MB. Only dawn
 // and dusk need a second set of textures.
 const perLight=9600000;
 let budget=perLight;
 const smallScreen=matchMedia("(orientation:portrait) and (max-width:800px), (orientation:landscape) and (max-height:550px)");
 const stats={lod:0,waiting:0,peak:0,bytes:0,failures:[],loads:0,skips:0};
 let active=new Set(),frame=0,repaint,sequence=0;
 const cost=t=>Math.round(t.w*t.scale+2*t.margin)*Math.round(t.h*t.scale+2*t.margin)*4;
 for(const [d,tiles]of Object.entries(map.levels))for(const t of tiles)t.scale=+d;
 const wake=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;repaint?.()})};
 function image(name){
  const img=new Image();img.decoding='async';
  const hash=map.hashes[name];
  img.src=new URL(hash?'teren/'+name+'.webp?v='+hash:name+'.webp?v='+window.MapaBudovy[name].hash,url);
  return img.decode().then(()=>img)
 }
 const release=m=>{if(m?.close)m.close();else if(m instanceof HTMLCanvasElement)m.width=m.height=1;else m?.removeAttribute('src')};
 function decal(name,img){
   const k=name.slice(name.indexOf('_')+1),area=map.decals[k];
   if(!img||!area)return img;
   const d=k==='misa'?4:3,w=area[2]*d,h=area[3]*d;
   if(img.naturalWidth<=w||img.naturalHeight<=h)return img;
   const out=document.createElement('canvas');out.width=w;out.height=h;
   const brush=out.getContext('2d');brush.imageSmoothingQuality='medium';
   brush.drawImage(img,0,0,w,h);release(img);return out
 }
 function reserve(n){
   for(const [k,v]of cache){
     if(stats.bytes+n<=budget)break;
     if(!active.has(k)){cache.delete(k);release(v.img);stats.bytes-=v.bytes}
   }
   return stats.bytes+n<=budget
 }
 const prefix=(opt,n)=>((opt?.winter?'zima':Object.keys(opt?.items||{}).find(k=>opt.items[k]&&['jar','leto','jesen','zima'].includes(k)))||'leto')+Number(n)+'_';
 const sleep=ms=>new Promise(done=>setTimeout(done,ms));
 async function essential(k,v){
  for(let i=0;i<3&&v===sequence;i++){
    try{
      const img=await image(k);
      if(i)stats.recovered=(stats.recovered||0)+1;
      return img
    }catch{
      if(stats.failures.length<32)stats.failures.push(k);
      if(i<2)await sleep(125*2**i)
    }
  }
  return null
 }
 async function prepare(levels,opt,light){
  if(!opt)return;
  const names=['zaklad','zapad51','vilky51','vychod51'],need=new Set(),v=++sequence;
  if(levels['06'])names.push(levels['07']?'spoj':'dvor');
  if(levels['01'])names.push('posta');
  if(opt.items?.zahon)names.push('misa');
  for(const n of light==='prechod'?[0,1]:[+(light==='noc')])for(let k of names)need.add(prefix(opt,n)+k);
  const files=await Promise.all([...need].map(async k=>[k,assets.get(k)||decal(k,await essential(k,v))]));
  // Keep the street and its decals together until the new scene is ready.
  const discard=()=>{for(const [k,img]of files)if(img&&assets.get(k)!==img)release(img)};
  if(v!==sequence){discard();return}
  const bytes=img=>img?(img.naturalWidth||img.width)*(img.naturalHeight||img.height)*4:0;
  const decalBytes=files.reduce((sum,[k,img])=>sum+(k.endsWith('_zaklad')?0:bytes(img)),0);
  return {decalBytes,discard,activate(){
    if(v!==sequence){discard();return}
    for(const [k,img]of assets)if(!need.has(k))release(img);
    assets.clear();
    stats.degraded=files.filter(pair=>!pair[1]).map(pair=>pair[0]);
    for(const [k,img]of files)if(img)assets.set(k,img);
    stats.dual=light==='prechod';stats.baseBytes=0;stats.decalBytes=decalBytes;
    budget=perLight*(stats.dual?2:1);
    for(const [k,img]of assets)if(k.endsWith('_zaklad'))stats.baseBytes+=bytes(img);
    for(const [k,item]of cache)if(!need.has(k.slice(0,k.indexOf('_')+1)+'zaklad')){
      cache.delete(k);release(item.img);stats.bytes-=item.bytes
    }
    stats.lod=0;stats.waiting=stats.view=0;
    active.clear();failed.clear();reserve(stats.baseBytes);
    stats.peak=Math.max(stats.peak,stats.bytes+stats.baseBytes)
  }}
 }
 async function sprites(m,list){
  const out=new Map();
  if(location.protocol==='file:'||m.night||m.options?.color||m.squareDecorations.season!=='leto')return out;
  for(let f of list.front)if(f.id==='06'||f.id==='D15'){
    const k=f.id+'_'+f.key.split('/')[1],id=f.key==='06-pilot'?'06_1':k,spec=window.MapaBudovy[id];
    if(spec){const img=await essential(id,sequence);if(img)out.set(f.id==='06'?'veža-06':f.id,{...spec,img})}
  }
  return out
 }
 function promote(t,key){
   const error=failed.get(key);
   if(error?.tries>=3||pending.has(key)||error?.next>performance.now())return;
   const req=image(key).then(img=>{
    if(failed.delete(key))stats.recovered=(stats.recovered||0)+1;
    if(!active.has(key)||!reserve(cost(t)+stats.baseBytes)){release(img);stats.skips++;return}
    cache.set(key,{img,bytes:cost(t)});stats.bytes+=cost(t);
    stats.peak=Math.max(stats.bytes+stats.baseBytes,stats.peak);stats.loads++;
   }).catch(()=>{
    const tries=(error?.tries||0)+1,delay=Math.min(30000,350*2**Math.min(tries-1,7));
    failed.set(key,{tries,next:performance.now()+delay});
    if(stats.failures.length<32)stats.failures.push(key);
    if(tries<3)setTimeout(()=>{if(active.has(key)&&failed.has(key))wake()},delay+40)
   }).finally(()=>{pending.delete(key);wake()});
   pending.set(key,req)
 }
 // Pixel boundaries are rounded in screen space only. The inverse mapping
 // includes the gutter, so adjacent cells use one continuous scale.
 function cropped(c,mat,tex,x,y,w,h,r){
   const s=mat.a,l=x*s+mat.e,t=y*s+mat.f,a=Math.round(l),b=Math.round(t);
   const dw=Math.round((x+w)*s+mat.e)-a,dh=Math.round((y+h)*s+mat.f)-b;
   if(dw<=0||dh<=0||a>=c.canvas.width||b>=c.canvas.height||a+dw<=0||b+dh<=0)return;
   const scale=(tex.naturalWidth||tex.width)/(w+2*r);
   const x0=Math.max(0,a),y0=Math.max(0,b);
   const width=Math.min(c.canvas.width,a+dw)-x0,height=Math.min(c.canvas.height,b+dh)-y0;
   const u=scale*r+(x0-l)*scale/s,v=scale*r+(y0-t)*scale/s;
   c.drawImage(tex,u,v,width*scale/s,height*scale/s,x0,y0,width,height)
 }
 function draw(c,m,v,paint){
  const key=prefix(m.options,m.night),base=assets.get(key+'zaklad');if(!base)return;
  repaint=paint;
  const mat=c.getTransform(),s=mat.a;
  const visible=t=>t.x<v.right&&t.x+t.w>v.left&&t.y<v.bottom&&t.y+t.h>v.top;
  // The terrain is independent of the screen and input resolutions. Even
  // at maximum zoom the same tiles can stay resident while the camera moves.
  const inView=map.X<=v.right+2&&map.X+map.W>=v.left-2&&map.Y<=v.bottom+2&&map.Y+map.H>=v.top-2;
  let now=inView&&s>1.35?map.levels[3].filter(visible):[];
  if(stats.baseBytes+now.reduce((n,t)=>n+cost(t),0)*(stats.dual?2:1)>budget)now=[];
  const d=now.length?3:1;
  active=new Set();
  for(const t of now){
    active.add(key+t.id);if(stats.dual)active.add(prefix(m.options,!m.night)+t.id);
    const id=key+t.id,val=cache.get(id);
    if(val){cache.delete(id);cache.set(id,val)}else promote(t,id)
  }
  const missing=now.filter(t=>!cache.has(key+t.id)).length;
  stats.lod=missing?1:d;stats.waiting=now.filter(t=>!cache.has(key+t.id)&&!(failed.get(key+t.id)?.tries>=3)).length;
  stats.fallback=missing-stats.waiting;stats.view=now.length;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
  if(d===1){if(inView)c.drawImage(base,map.X,map.Y,map.W,map.H)}
  else {c.save();c.resetTransform();for(let t of now){
    const piece=cache.get(key+t.id);
    if(piece)cropped(c,mat,piece.img,t.x,t.y,t.w,t.h,t.margin/d);
    else{
     const x=Math.round(t.x*s+mat.e),y=Math.round(t.y*s+mat.f);
     c.save();c.resetTransform();c.beginPath();c.rect(x,y,Math.round((t.x+t.w)*s+mat.e)-x,Math.round((t.y+t.h)*s+mat.f)-y);
     c.clip();c.setTransform(mat);c.drawImage(base,map.X,map.Y,map.W,map.H);c.restore()
    }
  }
  c.restore()}
  function part(k){
    const tex=assets.get(key+k);if(!tex?.width)return;
    const [x,y,w,h]=map.decals[k];
    if(x>v.right+2||x+w<v.left-2||y>v.bottom+2||y+h<v.top-2)return;
    c.drawImage(tex,x,y,w,h)
  }
  part('zapad51');part('vilky51');part('vychod51');
  if(m.levels['06'])part(m.levels['07']?'spoj':'dvor');
  if(m.levels['01'])part('posta');
  if(m.options?.items.zahon)part('misa');
  c.restore()
 }
 // Keep transparent overlay sectors separate on either side of the walker pass.
 function sectors(objects,animated,dual,decalBytes=0){
  const cells=new Map(),pad=2,index=new Map(),order=new Map();
  let size=0;
  const keyOf=(i,j,pass)=>i+32*j+pass*1024;
  // Build once in the same order as the direct object pass.
  function resize(next){
   clear();index.clear();order.clear();d=0;size=next;stats.size=next;
   objects.forEach((a,n)=>{
    if(a.pass!==0&&a.pass!==1)return;
    order.set(a,n);
    for(let j=Math.max(0,Math.floor((a.y-1)/size));j<=Math.floor((a.y+a.h+1)/size);j++)
     for(let i=Math.max(0,Math.floor((a.x-1)/size));i<=Math.floor((a.x+a.w+1)/size);i++){
       const k=keyOf(i,j,a.pass);
       if(!index.has(k))index.set(k,[]);
       index.get(k).push(a)
     }
   });
  }
  let allowance=0;
  let d=0,side=0,cap=0;
  const bytesPerScene=(dual?1/2:1)*(45000000-2*perLight-decalBytes);

  const stats={peak:0,allocated:0,created:0};
  function fetch(i,j,pass){
   const key=keyOf(i,j,pass);
   if(!index.has(key))return null;
   if(cells.has(key)){const t=cells.get(key);cells.delete(key);cells.set(key,t);return t}
   if(!allowance)return undefined;
   allowance--;
   const x=i*size,y=j*size;
   let tex=null,g;
   for(const a of index.get(key)){
    if(!tex){
     while(stats.allocated>=cap){
       const oldest=cells.keys().next().value,cell=cells.get(oldest);
       cells.delete(oldest);if(cell){cell.width=cell.height=1;stats.allocated--}
     }
     tex=document.createElement('canvas');tex.width=tex.height=side;g=tex.getContext('2d');
     g.setTransform(d,0,0,d,pad-x*d,pad-y*d);g.imageSmoothingQuality='low';
     stats.allocated++;stats.created++
    }
    g.drawImage(a.canvas,a.x,a.y,a.w,a.h)
   }
   cells.set(key,tex);
   while(stats.allocated>cap||cells.size>240){
    const first=cells.keys().next().value,t=cells.get(first);
    cells.delete(first);if(t){t.width=t.height=1;stats.allocated--}
   }
   stats.peak=Math.max(stats.peak,stats.allocated*side*side*4);
   return tex
  }
  function draw(ctx,v,pass,time,reduced){
   const mat=ctx.getTransform(),s=mat.a;
   if(pass===0){allowance=dual?2:4;stats.direct=0}
   const missing=new Set();
   ctx.save();ctx.imageSmoothingQuality='low';ctx.resetTransform();
   for(let j=Math.max(0,Math.floor(v.top/size));j<Math.ceil(Math.min(941,v.bottom)/size);j++)
    for(let i=Math.max(0,Math.floor(v.left/size));i<Math.ceil(Math.min(1672,v.right)/size);i++){
     const tile=fetch(i,j,pass);
     if(tile)cropped(ctx,mat,tile,i*size,j*size,size,size,pad/d);
     else if(tile===undefined){
       // Uncached regions use one combined clip and the original source images.
       if(!missing.size)ctx.beginPath();
       const x=Math.round(i*size*s+mat.e),y=Math.round(j*size*s+mat.f);
       ctx.rect(x,y,Math.round((i+1)*size*s+mat.e)-x,Math.round((j+1)*size*s+mat.f)-y);
       for(const a of index.get(keyOf(i,j,pass)))missing.add(a);
       stats.direct++;
     }
    }
   if(missing.size){
     ctx.clip();ctx.setTransform(mat);
     for(const a of Array.from(missing).sort((a,b)=>order.get(a)-order.get(b))){
       if(a.x<=v.right&&a.x+a.w>=v.left&&a.y<=v.bottom&&a.y+a.h>=v.top)ctx.drawImage(a.canvas,a.x,a.y,a.w,a.h)
     }
   }
   ctx.restore();
   if(pass===0)for(const t of animated)t.pohyb37(ctx,time,reduced,v)
  }
  function clear(){for(const t of cells.values())if(t)t.width=t.height=1;cells.clear();stats.allocated=0;stats.direct=0;stats.enabled=false}
  // At most one extra partial cell per axis, and never more than the
  // world contains. Account for both passes and padded RGBA textures.
  function candidate(v,density,n){
    const span=(span,world)=>Math.min(Math.ceil(world/n),Math.ceil(Math.min(world,Math.max(0,span))/n)+1);
    const count=span(v.right-v.left,1672)*span(v.bottom-v.top,941);
    const maxD=(Math.sqrt(bytesPerScene/(8*count))-2*pad)/n;
    const target=smallScreen.matches||density<=2.5?2.5:3;
    return Math.min(target,Math.floor(maxD*4)/4);
  }
  function fits(v,density){
    const small=candidate(v,density,128),large=candidate(v,density,192);
    const minimum=Math.min(smallScreen.matches?2.5:3,density*.7);
    // Keep detail at high zoom. At medium zoom allow the same constrained
    // resolution in both layouts, without sacrificing attainable density.
    const nextSize=density<=2.5 && large>=Math.max(1.5,minimum,small)?192:128;
    const scale=nextSize===192?large:small;
    if(nextSize!==size)resize(nextSize);
    const nx=Math.ceil(Math.min(1672,v.right)/size)-Math.max(0,Math.floor(v.left/size));
    const ny=Math.ceil(Math.min(941,v.bottom)/size)-Math.max(0,Math.floor(v.top/size));
    const total=nx*ny;
    if(scale<minimum||nx<=0||ny<=0){clear();return false}
    if(scale!==d){clear();d=scale;side=d*size+pad*2;cap=Math.floor(bytesPerScene/(4*side*side))}
    stats.scale=d;stats.visible=total;stats.cap=cap;stats.enabled=true;
    stats.budget=bytesPerScene;stats.small=small;stats.large=large;
    return true
  }
  return {draw,clear,stats,fits}
 }
 return {draw,prepare,sprites,sectors,stats,ready:()=>Promise.all([...pending.values()])}
})();
