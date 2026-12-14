"use strict";
(() => {
  const data = window.MESTO_DATA;
  const {w,h,objects,parts,main} = data;
  const orderedKeys = [...main,...Object.keys(data.neighbor)];
  const publicNames = {fontana:"Fontána",stojan:"Stojan na bicykle",bicykel:"Bicykel","strom-zapad":"Strom","strom-vychod":"Strom","zahony-01-02":"Spoločný záhon"};
  const art = new Map();
  const masks = new Map();
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  // A local script can supply an origin-clean image even in an unpacked file:// game.
  const waitingAtlases = new Map();
  function atlasData(key, source, frames) {
    const image = waitingAtlases.get(key);
    if (image) {
      if(frames)image.frames=frames;
      image.src = source;
    }
  }
  function picture(key) {
    if (art.has(key)) return art.get(key);
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      let script;
      function finish(error) {
        if (script) script.remove();
        waitingAtlases.delete(key);
        if (error) {
          art.delete(key);
          reject(new Error("Nepodarilo sa načítať kresbu " + key));
        } else {
          if(key.startsWith("chodec-"))art.delete(key);
          resolve(image);
        }
      }
      image.onload = () => finish(false);
      image.onerror = () => finish(true);
      if (window.MESTO_IMAGES?.[key]) {
        image.src = window.MESTO_IMAGES[key];
        return;
      }
      waitingAtlases.set(key, image);
      script = document.createElement("script");
      script.src = (window.MESTO_ASSET_ROOT || "assets/") + encodeURIComponent(key) + ".webp.js";
      script.onerror = () => finish(true);
      script.onload = () => { if (!image.src) finish(true); };
      document.head.append(script);
    });
    art.set(key, promise);
    return promise;
  }
  // Mouth coordinates measured within each painted factory. The first four facades include the plume above this row.
  const chimneyMouths=[[12,16],[14,18],[15,14],[11.5,10],[12.5,0]];
  function paintedSmoke(factory,level,night,sheet){
    const [mouthX,mouthY]=chimneyMouths[level-1];
    const bare=level===5;
    const u=bare?0:factory.u,v=bare?(night?14:0):factory.v;
    const width=bare?35:factory.w,height=bare?14:mouthY;
    const origin=bare?15:mouthX;
    return (ctx,seconds)=>{
      ctx.save();ctx.translate(factory.x+mouthX,factory.y+mouthY);
      // The foot stays on the rim while the upper brushstrokes lift and drift.
      ctx.transform(1,0,-.14*Math.sin(seconds*1.09),1+.095*Math.sin(seconds*1.64),0,0);
      ctx.drawImage(sheet,u,v,width,height,-origin,-height,width,height);
      ctx.restore();
    };
  }
  function levelOf(id,levels){
    const owner=data.neighbor[id];
    if(!owner)return levels[id]||0;
    const loc=objects[id].anchor;
    const candidates=(data.edges[owner]||[]).filter(n=>Number(n)>=1 && Number(n)<=10);
    const distance=n=>Math.hypot(objects[n].anchor[0]-loc[0],objects[n].anchor[1]-loc[1]);
    const neighbor=candidates.sort((a,b)=>distance(a)-distance(b))[0];
    return levels[owner] && levels[neighbor] ? Math.min(levels[owner],levels[neighbor]) : 0;
  }
  function entries(levels,parks) {
    const ground=[], front=[];
    function append(list,key,id=null) {
      if (parts[key]) list.push({key,id,...parts[key]});
    }
    const squareLevel=Math.min(...["01","02","06","07"].map(id=>levels[id]||1));
    for (const k of data.public) {
      const variant=k+"-L"+squareLevel;
      append(front,parts[variant]?variant:k,k);
    }
    if (levels["01"] && levels["02"]) append(front,"zahony-01-02","zahony-01-02");
    for (const id of orderedKeys) {
      const level=levelOf(id,levels);
      if (!level) continue;
      const key=id+"/"+level;
      const pilot=level===1 && ["01","02","06"].includes(id);
      if (pilot) {
        append(ground,id+"-vstup"); append(ground,id+"-kontakt");
      } else {
        append(ground,key+"/garden");
        for(const neighbor of data.edges[id]||[]) {
          if (levels[neighbor]) append(ground,id+"/"+Math.min(level,levels[neighbor])+"/edge/"+neighbor);
        }
        append(ground,key+"/path");
      }
      append(front,pilot?id+"-pilot":key+"/body",id);
    }
    for(const [park,level] of Object.entries(parks||{})) append(ground,park+"/"+level);
    front.sort((a,b)=>a.z-b.z || (objects[a.id]?.rank||0)-(objects[b.id]?.rank||0) || a.key.localeCompare(b.key));
    return {ground,front};
  }
  function hit(item,x,y) {
    const dx=Math.floor(x)-item.x,dy=Math.floor(y)-item.y;
    if(dx<0||dy<0||dx>=item.w||dy>=item.h) return false;
    if(!masks.has(item.key)) masks.set(item.key,atob(data.hits[item.key]||""));
    const i=dy*item.w+dx;
    return !!(masks.get(item.key).charCodeAt(i>>3)&(128>>(i%8)));
  }
  // The early levels paint only a thin loop. Fill the space between the
  // outer edges of each column for taps, without changing the map's art,
  // street grid or the cutout alongside the garage.
  const trackSpans=new Map();
  function onTrack(level,wx,wy,pad) {
    const key="TR/"+level+"/body", part=parts[key];
    if(!part)return false;
    const dx=wx-part.x,dy=wy-part.y;
    if(dx< -pad || dx>=part.w+pad || dy< -pad || dy>=part.h+pad)return false;
    if(!trackSpans.has(key)){
      const item={...part,key};
      trackSpans.set(key,Array.from({length:part.w},(_,i)=>{
        const x=part.x+i;
        let top=0,bottom=part.h;
        while(top<bottom && !hit(item,x,part.y+top))top++;
        while(bottom>top && !hit(item,x,part.y+bottom-1))bottom--;
        return [top,bottom];
      }));
    }
    const spans=trackSpans.get(key);
    for(let i=Math.max(0,Math.floor(dx-pad));i<part.w && i<=dx+pad;i++){
      const [top,bottom]=spans[i];
      if(top<bottom && dy>=top-pad && dy<bottom+pad)return true;
    }
    return false;
  }
  const sitePictures=new Map();
  function sitePicture(id) {
    if(!sitePictures.has(id)){
      const sprite=parts[id+"-pilot"] || parts[id+"/1/body"] || parts[id+"/1"];
      if(!sprite)return Promise.resolve(null);
      const {bank,u,v,w,h}=sprite;
      sitePictures.set(id,picture(bank+"-den").then(atlas=>{
        const icon=document.createElement("canvas");icon.width=88;icon.height=58;
        const scale=Math.min(86/w,56/h);
        icon.getContext("2d").drawImage(atlas,u,v,w,h,(88-w*scale)/2,(58-h*scale)/2,w*scale,h*scale);
        return icon;
      }).catch(error=>{sitePictures.delete(id);throw error;}));
    }
    return sitePictures.get(id);
  }
  function siteAnchor(site) {
    return objects[site.id]?.anchor || PODKLADY_STAVBY.parky[site.id].kotva;
  }
  function siteBounds(site) {
    const [x,y] = siteAnchor(site);
    if(site.id==="06"){
      const rise=[18,14,14,16,20,26,35,35,35,35][site.postup];
      return {x:x-39,y:y-rise,w:78,h:rise+3};
    }
    return {x:x-28,y:y-28,w:56,h:30};
  }

  function drawSite(g,site,night) {
    const [x,y] = siteAnchor(site);
    g.save();
    g.translate(x,y-9);
    const poly=(points,fill)=>{
      g.beginPath();g.moveTo(...points[0]);
      for(const point of points.slice(1))g.lineTo(...point);
      g.closePath();g.fillStyle=fill;g.fill();
    };
    const stone=night?"#868682":"#d6c6a6", brick=night?"#776456":"#b67b55";
    poly([[-27,0],[1,-12],[28,-1],[1,11]],night?"#5a6156":"#a28b6b");
    poly([[-23,-1],[1,-11],[24,-2],[0,8]],stone);
    poly([[-16,-1],[1,-8],[17,-2],[0,5]],night?"#524839":"#8b7357");
    const rise=2+Math.min(9,site.postup)*1.4;
    poly([[-21,-1-rise],[1,-10-rise],[1,-10],[-21,-1]],brick);
    poly([[1,-10-rise],[21,-2-rise],[21,-2],[1,-10]],night?"#594c41":"#926745");
    g.strokeStyle=night?"#99846e":"#774d30";g.lineWidth=1.4;
    for(const px of [-20,1,20]){
      const py=px===1?-10:-1;
      g.beginPath();g.moveTo(px,py);g.lineTo(px,py-rise-4);g.stroke();
    }
    g.restore();
  }

  function blocksReference(item,x,y) {
    const dx=Math.floor(x)-item.x,dy=Math.floor(y)-item.y;
    if(dx<0||dy<0||dx>=item.w||dy>=item.h)return false;
    if(!item.bytes)item.bytes=atob(item.bits);
    const i=dy*item.w+dx;
    return !!(item.bytes.charCodeAt(i>>3)&(128>>(i%8)));
  }
  function unsettled(levels) {
    const guards=orderedKeys.filter(id=>levelOf(id,levels)!==5);
    if(["01","02","06","07"].some(k=>levels[k]!==5))guards.push("namestie");
    return guards.map(id=>data.guards[id]);
  }
  function paintLayer(width,height){
    const layer=document.createElement("canvas");
    layer.width=width;layer.height=height;
    return layer;
  }
  // Mountain skyline traced on the registered ground paintings so drifting clouds pass behind the peaks.
  const mountainRidge=[[140,145],[152,132],[166,128],[184,134],[198,126],[220,134],[248,120],
    [288,104],[312,112],[326,118],[344,117],[375,105],[396,95],[430,83],[452,86],[476,94],
    [498,105],[520,97],[536,112],[545,123],[565,122],[582,126],[600,124],[614,132],[624,145]];
  function ridgeHeight(px){
    if(px<=mountainRidge[0][0] || px>=mountainRidge[mountainRidge.length-1][0])return 145;
    for(let i=1;i<mountainRidge.length;i++){
      const a=mountainRidge[i-1], b=mountainRidge[i];
      if(px<=b[0])return a[1]+(b[1]-a[1])*(px-a[0])/(b[0]-a[0]);
    }
    return 145;
  }
  const cloudLayers=[
    {i:0,y:-12,w:315,h:68,speed:4.8,offset:140,alpha:.86,bob:2.2,freq:.11},
    {i:1,y:8,  w:280,h:62,speed:6.4,offset:620,alpha:.82,bob:2.8,freq:.14},
    {i:2,y:34, w:260,h:56,speed:8.2,offset:1090,alpha:.78,bob:3.0,freq:.17},
    {i:3,y:16, w:248,h:54,speed:5.5,offset:1540,alpha:.74,bob:2.4,freq:.13},
    {i:1,y:52, w:228,h:50,speed:9.6,offset:340,alpha:.68,bob:2.6,freq:.19},
    {i:2,y:66, w:212,h:46,speed:7.1,offset:890,alpha:.64,bob:2.1,freq:.16}
  ];
  function landscapePaint(model,source) {
    const night=model.night;
    // Mask the town and mountain peaks against the open sky once, including towers in the finished painting.
    const skyHeight=145, skyFront=paintLayer(w,skyHeight), skyInk=skyFront.getContext("2d");
    skyInk.drawImage(source,0,0);
    const reference=skyInk.getImageData(0,0,w,skyHeight).data;
    skyInk.drawImage(model.scene,0,0);
    const front=skyInk.getImageData(0,0,w,skyHeight), rgba=front.data;
    for(let row=0;row<skyHeight;row++){
      for(let col=0;col<w;col++){
        const k=(row*w+col)*4;
        const difference=Math.max(Math.abs(reference[k]-rgba[k]),Math.abs(reference[k+1]-rgba[k+1]),Math.abs(reference[k+2]-rgba[k+2]));
        let alpha=clamp((difference-4)/14,0,1);
        if(col>=140 && col<=624 && row>=80){
          const ridge=ridgeHeight(col);
          if(row>=ridge-1.5)alpha=Math.max(alpha,clamp((row-ridge+1.5)/2.5,0,1));
        }
        rgba[k+3]=Math.round(255*alpha);
      }
    }
    skyInk.putImageData(front,0,0);
    // Sample only open water across six safe masked zones clear of rocks, harbour, lighthouse and headlands.
    function water(x,y,width,height,shore,kind="near"){
      const layer=paintLayer(width,height),c=layer.getContext("2d");
      c.drawImage(model.scene,x,y,width,height,0,0,width,height);
      const image=c.getImageData(0,0,width,height);
      const edgeX=Math.min(18,width*.22);
      for(let col=0;col<width;col++){
        const upper=shore(col/width);
        const hFade=clamp(Math.min(col,width-1-col)/edgeX,0,1);
        for(let row=0;row<height;row++){
          const fade=hFade*clamp((row-upper)/5,0,1)*clamp((height-row)/5,0,1);
          image.data[(row*width+col)*4+3]=Math.round(255*fade);
        }
      }
      c.putImageData(image,0,0);
      return {x,y,width,height,layer,kind};
    }
    const waters=[
      water(560,748,428,h-748,u=>u<.45?4+28*((.45-u)/.45)**2:4+24*((u-.45)/.55)**2,"near"),
      water(995,859,w-995,h-859,()=>2,"near"),
      water(0,880,550,h-880,()=>3,"near"),
      water(0,505,84,108,()=>4,"cove"),
      water(845,153,w-845,32,()=>2,"distant"),
      water(1558,185,w-1558,118,()=>3,"cove")
    ];
    // Lift four distinct painted cloud shapes from the open sky (staying clear of the moon at x~1507, y~75).
    function cloudCutout(sourceX,sourceY){
      const layer=paintLayer(224,64), ink=layer.getContext("2d");
      ink.drawImage(source,sourceX,sourceY,224,64,0,0,224,64);
      const im=ink.getImageData(0,0,224,64), px=im.data;
      for(let j=0;j<64;j++)for(let i=0;i<224;i++){
        const k=(j*224+i)*4;
        const brush=night ? clamp((px[k]-7)/21,0,1) : clamp((px[k]-px[k+2]+62)/60,0,1);
        const edge=clamp(Math.min(i/24,(223-i)/24,j/9,(63-j)/9),0,1);
        px[k+3]=Math.round(255*brush*edge);
      }
      ink.putImageData(im,0,0);
      return layer;
    }
    const cloudCoords=night?[[75,12],[620,26],[1140,3],[1090,56]]:[[12,2],[239,3],[675,52],[110,34]];
    const clouds=cloudCoords.map(([sx,sy])=>cloudCutout(sx,sy));
    // Only the few pixels directly bordering the print continue into the
    // surround. The feather samples real sky and water from that very edge.
    function edge(top) {
      const strip=paintLayer(model.scene.width,40), c=strip.getContext("2d");
      c.translate(0,40);c.scale(1,-1);
      c.drawImage(model.scene,0,top?0:model.scene.height-18,model.scene.width,18,0,0,strip.width,40);
      c.setTransform(1,0,0,1,0,0);
      c.globalCompositeOperation="destination-in";
      const fade=c.createLinearGradient(0,top?40:0,0,top?0:40);
      fade.addColorStop(0,"#000");fade.addColorStop(1,"transparent");
      c.fillStyle=fade;c.fillRect(0,0,strip.width,40);return strip;
    }
    return {night,waters,clouds,skyFront,skyEdge:edge(true),waterEdge:edge(false)};
  }
  function drawWeather(ink,paint,time){
    // Six parallax cloud banks drift smoothly from left to right across the full sky, behind skyFront.
    for(const layer of cloudLayers){
      const span=w+layer.w+120;
      const progress=((layer.offset+time*layer.speed)%span+span)%span;
      const cx=progress-layer.w-60;
      const cy=layer.y+layer.bob*Math.sin(time*layer.freq+layer.offset*.01);
      const fade=clamp(Math.min(progress/220,(span-progress)/220),0,1);
      const smooth=fade*fade*(3-2*fade);
      if(smooth<=.002)continue;
      ink.save();
      ink.globalAlpha*=layer.alpha*smooth;
      ink.drawImage(paint.clouds[layer.i],cx,cy,layer.w,layer.h);
      ink.restore();
    }
    if(paint.night){
      // Soft breathing halo around the full moon in the eastern night sky.
      const breath=.5+.5*Math.sin(time*.68);
      const mx=1504, my=58;
      ink.save();
      ink.globalCompositeOperation="screen";
      const outer=ink.createRadialGradient(mx,my,12,mx,my,132+14*breath);
      outer.addColorStop(0,`rgba(218,236,255,${.24+.10*breath})`);
      outer.addColorStop(.32,`rgba(164,202,245,${.12+.06*breath})`);
      outer.addColorStop(1,"rgba(120,168,230,0)");
      ink.fillStyle=outer;
      ink.fillRect(1350,0,310,152);
      const inner=ink.createRadialGradient(mx,my,14,mx,my,44+5*breath);
      inner.addColorStop(0,`rgba(240,248,255,${.22+.09*breath})`);
      inner.addColorStop(.55,`rgba(195,222,252,${.09+.04*breath})`);
      inner.addColorStop(1,"rgba(160,198,245,0)");
      ink.fillStyle=inner;
      ink.fillRect(1445,0,120,120);
      ink.restore();
    }
    ink.drawImage(paint.skyFront,0,0);
    for(const water of paint.waters){
      const distant=water.kind==="distant", cove=water.kind==="cove";
      const band=distant?3:cove?4:5;
      const amp=distant?2.6:cove?3.2:5.6;
      const liftAmp=distant?0:cove?.7:1.45;
      const freqY=distant?.13:cove?.09:.069;
      const speed=distant?1.1:cove?1.25:1.5;
      for(let row=0;row<water.height;row+=band){
        const size=Math.min(band,water.height-row);
        const phase=row*freqY-time*speed;
        const drift=Math.sin(phase)*amp+Math.sin(phase*.59-time*.42)*(distant?.6:cove?.7:1);
        const lift=liftAmp?liftAmp*Math.sin(phase):0;
        // Adjacent bands meet exactly, even as a swell compresses the brushwork.
        const nextLift=liftAmp?liftAmp*Math.sin(phase+size*freqY):0;
        ink.drawImage(water.layer,0,row,water.width,size,water.x+drift,water.y+row+lift,water.width,size+nextLift-lift+.4);
      }
    }
  }
  function overviewMount(scene){
    // In the full-map view, use a soft impression of the original painting
    // as a surround. It contains no additional terrain or selectable objects.
    const thumb=paintLayer(12,8), ink=thumb.getContext("2d");
    ink.imageSmoothingQuality="high";
    ink.drawImage(scene,0,0,12,8);
    ink.fillStyle="rgba(17,37,47,.52)";ink.fillRect(0,0,12,8);
    function border(top){
      // The edge colour anchors the join; a clean patch supplies the original
      // brush texture beyond it. Neither patch contains land or the moon.
      const panel=paintLayer(400,84), c=panel.getContext("2d");
      const row=paintLayer(28,1), band=row.getContext("2d");
      band.drawImage(scene,0,top?0:scene.height-5,scene.width,5,0,0,row.width,1);
      c.drawImage(row,0,0,panel.width,panel.height);
      c.globalAlpha=top ? .46 : .58;
      if(top)c.drawImage(scene,1090,0,385,80,0,0,panel.width,panel.height);
      else c.drawImage(scene,635,scene.height-35,405,35,0,0,panel.width,panel.height);
      return panel;
    }
    return {surround:thumb,sky:border(true),water:border(false)};
  }
  function create(canvas,onSelect=()=>{}, fit="contain") {
    const ctx=canvas.getContext("2d",{alpha:false});
    const pointers=new Map();
    const walker=fit==="cover"?MestoChodza.create():null;
    let streetCache=null,pressedCharacter=false,waveTimer;
    const harbourSteps=[];
    let harbourTime=0;
    const harbourDuration=()=>harbourSteps[0]===5?1.25:1.9;
    const harbourPhase=()=>harbourSteps.length?Math.min(1,harbourTime/harbourDuration()):1;
    let version=0, active=null, savedKey="", pending;
    let zoom=1, x=w/2, y=h/2, moved=false, pinch=null, initial=null, drag=null;
    let automaticView=true;
    let twilightScene=null,nightFraction=0;
    const twilightLayer=document.createElement("canvas");
    const twilightContext=twilightLayer.getContext("2d",{alpha:false});
    const mobileView=matchMedia("(orientation:portrait) and (max-width:800px), (orientation:landscape) and (max-height:550px)");
    function geometry() {
      const rect=canvas.getBoundingClientRect(), cw=rect.width,ch=rect.height;
      const sw=active?.scene.width || w, sh=active?.scene.height || h;
      const base=Math.min(cw/sw,ch/sh);
      return {rect,cw,ch,base,s:base*zoom};
    }
    let frame=0,previous=0,clock=0;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let screen=document.body.dataset.pohlad;
    let portOpen=false;
    document.addEventListener("mesto:pristav",event=>{portOpen=event.detail;resume();});
    function moving(){
      const shown=screen==="hra" || ((screen==="jazyk" || screen==="vek") && active?.weather);
      return !document.hidden && shown && !motion.matches && !portOpen && (active?.weather || active?.options);
    }
    function animate(now){
      frame=0;
      if(!moving()){
        previous=0;
        // A pending frame can see the preference before the media change
        // event. Draw the resting pose instead of freezing a mid-gust branch.
        if(motion.matches && !document.hidden)onMotionChange();
        return;
      }
      if(!previous || now-previous>=15){
        const dt=previous?Math.min(100,now-previous)/1000:0;
        clock+=dt;previous=now;
        const pose=walker?.pose();
        if(screen==="hra" && (pose?.target || pose?.turning || pose?.wave!=null || harbourSteps.length) &&
          !document.body.classList.contains("math-open") && !document.querySelector("dialog[open]")){
          walker?.advance(dt);
          if(harbourSteps.length){
            harbourTime+=dt;
            if(harbourTime>=harbourDuration()){harbourTime-=harbourDuration();harbourSteps.shift();}
          }
        }
        paint();
      }
      frame=requestAnimationFrame(animate);
    }
    function resume(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;previous=0;
      if(motion.matches){
        walker?.settle();harbourSteps.length=0;harbourTime=0;
      }
      if(moving())frame=requestAnimationFrame(animate);
      else if(active)paint();
    }
    document.addEventListener("visibilitychange",resume);
    document.addEventListener("mestecko:stav",event=>{
      screen=event.detail.obrazovka;
      resume();
    });
    function finishWave(){
      clearTimeout(waveTimer);walker?.finishWave();
    }
    const onMotionChange=()=>{finishWave();resume();};
    if(motion.addEventListener)motion.addEventListener("change",onMotionChange);
    else if(motion.addListener)motion.addListener(onMotionChange);
    let houseFinishedAt=null;
    const question=document.getElementById("otazkovy-dialog");
    const welcome=document.getElementById("uvitanie-dom");
    // Reserve the actual visible part of the map, including when help wraps.
    // The modal borrows the camera. It never writes to the player's pan or zoom.
    function houseFrame(rect,modal){
      const cover=modal?question:welcome;
      if(!cover || !cover.getClientRects().length)return null;
      const panel=cover.getBoundingClientRect();
      const side=panel.left-rect.left>rect.width*.31 && rect.right-panel.right<rect.width*.16;
      const freeWidth=side?panel.left-rect.left:rect.width;
      const top=modal?0:Math.min(56,rect.height*.22);
      const freeHeight=(side?rect.height:panel.top-rect.top)-top;
      if(freeHeight<=0 || freeWidth<=0)return null;
      const scale=Math.min(freeWidth/(modal?121:165),freeHeight/(modal?79:98),modal?5.5:3.5);
      const [ax,ay]=objects["06"].anchor;
      return {scale,midX:freeWidth/2,midY:top+freeHeight*.5,ax,ay:ay-15};
    }
    if(fit==="cover" && question && welcome){
      const layout=new ResizeObserver(()=>{
        if(screen==="hra" && document.body.dataset.prvyDom)paint();
      });
      layout.observe(question);layout.observe(welcome);
    }
    // Keep the touch target and the progress label together at each map zoom.
    const labelWidth=site=>site.id==="06"?64:site.postup?74:40;
    function siteLabel(site,cw,ch,s) {
      const [ax,ay] = siteAnchor(site);
      const height=site.id==="06"?ay-siteBounds(site).y:23;
      const badge={x:cw/2+(ax-x)*s, y:ch/2+(ay-height-y)*s-25, w:labelWidth(site), h:29, tip:0};
      if(active?.options?.raceOpen){
        const track=parts["TR/"+active.levels.TR+"/body"];
        const garage=parts["GAR/"+active.levels.GAR+"/body"];
        if(site.id==="TR" || site.id==="GAR"){
          const other=active.options.staveniska.find(a=>a.id===(site.id==="TR"?"GAR":"TR"));
          if(site.id==="TR" || (garage && other))badge.y=ch/2+((site.id==="TR"?track:garage).y-y)*s-25;
          // Leave room for the sign above the whole island on short displays.
          if(s<.17 && badge.y>=0)badge.y=Math.max(16,badge.y);
          if(other){
            const gap=(objects.GAR.anchor[0]-objects.TR.anchor[0])*s;
            const shift=Math.max(0,(badge.w+labelWidth(other))/2+5-gap)/2;
            badge.x+=site.id==="TR"?-shift:shift;
            badge.tip=(site.id==="TR"?1:-1)*Math.min(badge.w/2-9,shift);
          }
        }
        // On small maps the first park's label used to sit on the
        // garage and the last bend. Keep it below both entrances.
        if(site.id==="P1"){
          const edge=Math.max(track.y+track.h,garage?garage.y+garage.h:0);
          if(badge.y-19<ch/2+(edge-y)*s){
            badge.y=ch/2+(ay-y)*s+22;
            badge.below=true;
          }
        }
      }
      return badge;
    }
    function paint() {
      const {rect,cw,ch,base}=geometry();
      if(!base)return;
      const sw=active?.scene.width || w,sh=active?.scene.height || h;
      if(automaticView){
        if(fit==="cover" && mobileView.matches){
          // Frame the sky, square and southern surf together on the first visit.
          // Pinch or pan still gives a close view of the player's house.
          const scale=Math.min(cw/500,ch/890);
          zoom=clamp(scale/base,1,7);
          x=804;y=457;
        }else if(fit==="cover"){
          zoom=clamp(Math.min(Math.max(cw/sw,ch/sh),ch/814)/base,1,7);
          x=sw/2;y=456;
        }else {zoom=1;x=sw/2;y=sh/2;}
      }
      const intro=fit==="cover" && screen==="hra" && document.body.dataset.prvyDom;
      const modal=intro==="stavba" && question?.open;
      const focus=intro && (modal || automaticView) && houseFrame(rect,modal);
      if(focus && !modal){
        zoom=clamp(focus.scale/base,1,7);
        x=focus.ax+(cw/2-focus.midX)/(base*zoom);
        y=focus.ay+(ch/2-focus.midY)/(base*zoom);
      }
      const s=modal && focus?focus.scale:base*zoom;
      const dpr=Math.min(window.devicePixelRatio||1,3);
      const pw=Math.round(cw*dpr),ph=Math.round(ch*dpr);
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
      const halfX=Math.min(sw/2,cw/(2*s)),halfY=Math.min(sh/2,ch/(2*s));
      if(!modal){x=clamp(x,halfX,sw-halfX); y=clamp(y,halfY,sh-halfY);}
      const cx=modal && focus ? focus.ax+(cw/2-focus.midX)/s : x;
      const cy=modal && focus ? focus.ay+(ch/2-focus.midY)/s : y;
      if(typeof FactoryWorkshop!=="undefined") FactoryWorkshop.placeCrate({cw,ch,s,x,y});
      function drawScene(ctx,model){
        ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#193b40";ctx.fillRect(0,0,cw,ch);
        if(model){
          const left=cw/2-cx*s, top=ch/2-cy*s, right=left+sw*s, bottom=top+sh*s;
          if(model.mount && (top>0.01 || bottom<ch-.01 || left>.01 || right<cw-.01)){
            ctx.drawImage(model.mount.surround,0,0,cw,ch);
            if(top>0)ctx.drawImage(model.mount.sky,0,0,cw,top+.5);
            if(bottom<ch)ctx.drawImage(model.mount.water,0,bottom-.5,cw,ch-bottom+.5);
            if(top>0)ctx.drawImage(model.weather.skyEdge,left,top-40*s,sw*s,40*s+0.5);
            if(bottom<ch)ctx.drawImage(model.weather.waterEdge,left,bottom-.5,sw*s,40*s+.5);
          }
          ctx.drawImage(model.scene,left,top,sw*s,sh*s);
          if(model.weather){
            ctx.save();ctx.translate(left,top);ctx.scale(s,s);
            drawWeather(ctx,model.weather,motion.matches?0:clock);
            ctx.restore();
          }
          if(model.options){
            const view={left:cx-halfX,right:cx+halfX,top:cy-halfY,bottom:cy+halfY};
            ctx.save();ctx.translate(left,top);ctx.scale(s,s);
            if(model.homeStage)MestoUvodnyDom.draw(ctx,model.homeStage,...objects["06"].anchor);
            MestoKresba.draw(ctx,model,clock,motion.matches,walker?.pose(),harbourPhase(),harbourSteps[0],view);
            ctx.restore();
          }
        }
      }
      drawScene(ctx,active);
      if(twilightScene){
        if(twilightLayer.width!==pw || twilightLayer.height!==ph){twilightLayer.width=pw;twilightLayer.height=ph;}
        drawScene(twilightContext,twilightScene);
        ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=nightFraction;
        ctx.drawImage(twilightLayer,0,0);ctx.restore();
      }
      if(modal)return; // Progress is already printed on the question card.
      if(houseFinishedAt!==null && (motion.matches || clock-houseFinishedAt>=1.85))houseFinishedAt=null;
      if(houseFinishedAt!==null && intro==="bonus" && !question?.open){
        ctx.save();ctx.setTransform(dpr*s,0,0,dpr*s,dpr*(cw/2-x*s),dpr*(ch/2-y*s));
        MestoUvodnyDom.celebrate(ctx,clock-houseFinishedAt,...objects["06"].anchor);
        ctx.restore();
      }
      for(const site of screen==="hra" ? active?.options?.staveniska || [] : []) {
        const badge=siteLabel(site,cw,ch,s);
        ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.translate(badge.x,badge.y);
        ctx.fillStyle="#fff8e9";ctx.strokeStyle="#25594f";ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(-badge.w/2,-badge.h/2,badge.w,badge.h,9);
        ctx.fill();ctx.stroke();
        const side=badge.below?-1:1;
        ctx.beginPath();ctx.moveTo(badge.tip-5,side*(badge.h/2-1));ctx.lineTo(badge.tip,side*(badge.h/2+6));
        ctx.lineTo(badge.tip+5,side*(badge.h/2-1));ctx.fill();
        ctx.fillStyle="#17493e";ctx.font="bold 16px system-ui, sans-serif";
        ctx.textAlign="center";ctx.textBaseline="middle";
        const icon=active.siteIcons?.get(site.id);
        if(icon){
          ctx.drawImage(icon,-badge.w/2+3,-12,34,24);
          if(site.postup){
            ctx.font="bold 12px system-ui, sans-serif";ctx.fillText(site.postup+"/"+site.prah,16,1);
          }
        }else ctx.fillText(site.postup+" / "+site.prah,0,1);
        ctx.restore();
      }
    }
    function world(cx,cy) {
      const {rect,cw,ch,s}=geometry();
      return [x+(cx-rect.left-cw/2)/s,y+(cy-rect.top-ch/2)/s];
    }
    function setZoom(f,cx,cy) {
      const {rect,cw,ch}=geometry();
      if(cx==null)cx=rect.left+cw/2;
      if(cy==null)cy=rect.top+ch/2;
      const before=world(cx,cy);
      automaticView=false;zoom=clamp(f,1,7);
      const after=world(cx,cy);x+=before[0]-after[0];y+=before[1]-after[1];paint();
    }
    // All five built garage levels have a separate entrance and a construction badge.
    const distinctGarage=(site,model)=>site.id==="GAR"&&site.stoji&&[1,2,3,4,5].includes(model.levels?.GAR);
    function pick(wx,wy,model=active) {
      if(!model || wx<0 || wy<0 || wx>=model.scene.width || wy>=model.scene.height) return null;
      for(const site of model.options?.staveniska || []){
        if(distinctGarage(site,model))continue; // Exact building alpha-mask takes its own clicks.
        const box=siteBounds(site);
        if(wx>=box.x && wx<box.x+box.w && wy>=box.y && wy<box.y+box.h) return "stavba/"+site.id;
      }
      const decoration=model.squareItems && MestoKresba.pickSquare(model,wx,wy);
      if(decoration)return decoration;
      if(model.harbour?.hit(wx,wy,harbourPhase(),harbourSteps[0]))return "pristav";
      for (let j=model.regions.length-1;j>=0;j--){
        const r=model.regions[j];
        const dx=Math.floor(wx)-r.left,dy=Math.floor(wy)-r.top;
        if(dx>=0 && dy>=0 && dx<r.width && dy<r.height){
          const i=dy*r.width+dx;if(r.mask[i>>3] & (1<<(i&7)))return r.id;
        }
      }
      if(wx>=w || wy>=h)return null;
      if(model.final || (model.local && !model.guards.some(mask=>blocksReference(mask,wx,wy)))) {
        const run=data.finalHits[Math.floor(wy)].find(r=>wx>=r[0]&&wx<r[1]);
        if(run)return data.finalNames[run[2]-1];
        return null;
      }
      for(let i=model.front.length-1;i>=0;i--) if(hit(model.front[i],wx,wy))return model.front[i].id;
      return null;
    }
    async function compose(requested,light="den",parks={},growth=null,options=null,fraction=0) {
      const changed=nightFraction!==fraction;
      nightFraction=fraction;
      const key=JSON.stringify([requested,light,parks,growth,options]);
      const levels=requested;
      if(key===savedKey){if(changed && twilightScene)paint();return pending;}
      savedKey=key;
      const tick=++version;canvas.setAttribute("aria-busy","true");
      pending=(async()=>{
        if(options)await MestoKresba.load();
        const list=entries(levels,parks);
        const factory=list.front.find(e=>e.id==="F1");
        const smokeLevel=factory && (options?.stages?.F1 || growth?.stages?.F1) ? levels.F1 : 0;
        const final=main.every(id=>levels[id]===5);
        const local=!final && main.some(k=>levels[k]===5);
        const guards=local?unsettled(levels):[];
        const parksOnly=list.ground.filter(e=>e.bank==="park");
        const normal=final?[]:[...list.ground.filter(e=>e.bank!=="park"),...list.front];
        const banks=[...new Set([...normal,...parksOnly].map(e=>e.bank))];
        const developedRoads=Object.keys(levels).some(id=>id!=="06") || levels["06"]>1;
        const northStreet=Boolean(levels["07"] || levels["08"] || levels["09"]);
        const home=levels["06"] || 0;
        const northComplete=main.slice(0,10).every(id=>levels[id]===5);
        const courtyard=home>0 && !northComplete && (northStreet || home>1);
        if(courtyard)banks.push("predpolie-06");
        if(growth?.land.some(plot=>plot.id==="pristav"))banks.push("pristav");
        if(growth?.land.some(plot=>plot.id==="breh"))banks.push("breh");
        const modelLight=light;
        const streetKey=walker && options?JSON.stringify([levels,parks,growth?.land,
          ["lavicka","lampa","zahon","ovocny_strom","fontana","socha","noc","raketa"].map(id=>!!options.items[id])]):null;
        async function buildScene(light){
          const [background,canonical,guardSheet,finalPlume,...sheets]=await Promise.all([
            picture((final?"final":"ground")+"-"+light),local?picture("final-"+light):null,
            local?picture("guard"):null,smokeLevel===5?picture("dym-L5"):null,
            ...banks.map(b=>picture(b+"-"+light))]);
          if(tick!==version)return;
          const scene=document.createElement("canvas");scene.width=w;scene.height=h;
          const g=scene.getContext("2d");g.drawImage(background,0,0);
          const drawSmoke=smokeLevel ? paintedSmoke(factory,smokeLevel,light==="noc",finalPlume || sheets[banks.indexOf(factory.bank)]) : null;
          const draw=e=>{
            const top=e===factory && drawSmoke ? chimneyMouths[smokeLevel-1][1] : 0;
            g.drawImage(sheets[banks.indexOf(e.bank)],e.u,e.v+top,e.w,e.h-top,e.x,e.y+top,e.w,e.h-top);
          };
          // The registered K10 paving belongs below all facades and public furniture.
          // The earliest house keeps its stepping stones on the unbuilt meadow.
          for(const item of list.ground){
            if(final || item.bank==="park")continue;
            if(courtyard && (item.key.startsWith("06/") || item.key.startsWith("06-")))continue;
            draw(item);
          }
          if(courtyard){
            const street=sheets[banks.indexOf("predpolie-06")];
            const height=street.height/2;
            g.drawImage(street,0,northStreet?height:0,street.width,height,705,201,street.width,height);
          }
          for(const item of final ? [] : list.front){
            draw(item);
            if(growth && item.id && growth.stages[item.id]){
              MestoPobrezie.milestones(g,item,levels[item.id],growth.stages[item.id],light==="noc");
            }
          }
          if(local){
            const surface=document.createElement("canvas");surface.width=w;surface.height=h;
            const layer=surface.getContext("2d");layer.drawImage(canonical,0,0);
            layer.globalCompositeOperation="destination-out";
            for(const e of guards)layer.drawImage(guardSheet,e.u,e.v,e.w,e.h,e.x,e.y,e.w,e.h);
            g.drawImage(surface,0,0);
          }
          // The approved L5 drawings contain a baked silhouette in the middle bay.
          // Finish the local territory and canonical image first so both render paths use the same empty bay.
          if(levels.GAR===5)window.MestoGarazL5PrazdnyBox?.paint(g,parts["GAR/5/body"],light);
          parksOnly.forEach(draw);
          const expanded=growth
            ? MestoPobrezie.compose(scene,growth,light,b=>sheets[banks.indexOf(b)],!!options)
            : {scene,regions:[]};
          if(drawSmoke && !options)drawSmoke(expanded.scene.getContext("2d"),0);
          const model={...expanded,drawSmoke,front:list.front,final,local,guards,levels:{...requested},options,night:light==="noc",growth};
          if(walker && options){
            model.facades=new Map(list.front.filter(f=>/^(?:\d{2}|D\d+)$/.test(f.id)).map(f=>[f.id,f]));
            model.wallHit=hit;
          }
          if(options){
            const visibleFinal=local?(x,y)=>!guards.some(mask=>blocksReference(mask,x,y)):null;
            MestoKresba.recolor(model.scene,options,list.front,(x,y)=>pick(x,y,model),model.night,visibleFinal,Boolean(parks.P2));
            MestoKresba.prepare(model,hit);
          }
          const sites=options?.staveniska || [];
          model.siteIcons=new Map(await Promise.all(sites.filter(site=>site.id!=="06").map(async site=>[site.id,await sitePicture(site.id)])));
          for(const site of sites)if(!site.stoji){
            if(site.id==="06" && fit==="cover" && typeof MestoUvodnyDom!=="undefined"){
              model.homeStage=MestoUvodnyDom.paint(site.postup,model.night);
            }else drawSite(model.scene.getContext("2d"),site,model.night);
          }
          if(fit==="cover"){
            model.weather=landscapePaint(model,final ? await picture("ground-"+light) : background);
            model.mount=overviewMount(model.scene);
          }
          if(streetKey && (light==="den" || modelLight!=="prechod")){
            if(streetCache?.key===streetKey)model.streets=streetCache.grid;
            else{
              const ground=final?null:background;
              const finished=final?background:developedRoads?(canonical || await picture("final-"+light)):null;
              if(tick!==version)return;
              model.streets=MestoChodza.streets(model.scene,ground,finished,model.night,model.squareItems,(px,py)=>pick(px,py,model),model.facades);
            }
          }
          return model;
        }
        const scenes=await Promise.all((light==="prechod"?["den","noc"]:[light]).map(buildScene));
        if(tick!==version)return;
        if(!active || zoom===1){x=scenes[0].scene.width/2;y=scenes[0].scene.height/2;}
        const portStep=scenes[0].growth?.land.find(plot=>plot.id==="pristav")?.progress;
        const oldStep=active?.growth?.land.find(plot=>plot.id==="pristav")?.progress;
        if(portStep!==oldStep){
          if(!Number.isInteger(oldStep) || !Number.isInteger(portStep) || portStep<oldStep || motion.matches){
            harbourSteps.length=0;harbourTime=0;
          }else{
            if(!harbourSteps.length)harbourTime=0;
            harbourSteps.push(...[5,7,8,9].filter(step=>oldStep<step && step<=portStep));
          }
        }
        if(scenes[0].streets){
          streetCache={key:streetKey,grid:scenes[0].streets};
          const gear=scenes[0].options?.items || {};
          const ready=MestoKresba.dressed(gear);
          MestoKresba.dress(gear).then(loaded=>{
            if(loaded && !ready && version===tick && active===scenes[0])paint();
          });
          walker.setStreets(streetCache.grid);
        }
        if(active?.homeStage && scenes[0].levels["06"]===1 && document.body.dataset.prvyDom==="bonus"){
          automaticView=true;
          houseFinishedAt=motion.matches?null:clock;
        }else if(!document.body.dataset.prvyDom)houseFinishedAt=null;
        active=scenes[0];twilightScene=scenes[1] || null;
        if(!twilightScene && twilightLayer.width>1){twilightLayer.width=1;twilightLayer.height=1;}
        paint();resume();
        canvas.removeAttribute("aria-busy");
        canvas.dispatchEvent(new Event("mesto:hotovo"));
      })().catch(err=>{if(version===tick){savedKey="";canvas.removeAttribute("aria-busy");}throw err;});
      return pending;
    }
    // Find a real hit in each painted object's bounds. Fully covered objects
    // have no selectable pixels. Build this list only when the keyboard needs it.
    function objectTargets() {
      if (!active) return new Map();
      if (active.objectTargets) return active.objectTargets;
      const targets = new Map();
      function locate(id, left, top, width, height) {
        if (targets.has(id)) return;
        const right = Math.ceil(left + width), bottom = Math.ceil(top + height);
        const centreX = Math.floor(left + width / 2), centreY = Math.floor(top + height / 2);
        function tryPoint(px, py) {
          if (pick(px, py) !== id) return false;
          targets.set(id, [px, py]);
          return true;
        }
        if (tryPoint(centreX, centreY)) return;
        for (const step of [8, 1]) {
          for (let py = Math.floor(top); py < bottom; py += step) {
            for (let px = Math.floor(left); px < right; px += step) {
              if (tryPoint(px, py)) return;
            }
          }
        }
      }
      for(const site of active.options?.staveniska || []){
        if(distinctGarage(site,active))targets.set("stavba/"+site.id,siteAnchor(site));
        else {
          const box=siteBounds(site);
          locate("stavba/"+site.id,box.x,box.y,box.w,box.h);
        }
      }
      for (const item of active.front) locate(item.id, item.x, item.y, item.w, item.h);
      for (const r of active.regions) locate(r.id, r.left, r.top, r.width, r.height);
      for (const item of active.squareItems || []) {
        locate("ozdoba/" + item.id, item.x - item.width/2, item.y - item.height, item.width, item.height);
      }
      active.objectTargets = targets;
      return targets;
    }
    function focusSite(id) {
      const site=active?.options?.staveniska?.find(item=>item.id===id);
      if(!site)return;
      const [ax,ay]=siteAnchor(site), {cw,ch,s}=geometry();
      if(Math.abs(ax-x)*s>cw*.33 || Math.abs(ay-y)*s>ch*.30){
        automaticView=false;x=ax;y=ay;paint();
      }
    }
    function selectObject(id) {
      const point = objectTargets().get(id);
      if (!point) return;
      const {cw, ch, s} = geometry();
      if (Math.abs(point[0] - x) * s > cw * .45 || Math.abs(point[1] - y) * s > ch * .45) {
        automaticView = false;
        [x, y] = point;
        paint();
      }
      walkTo(...point,id);
      notifySelection(id);
    }
    function objectName(id) { return objects[id]?.name || publicNames[id]; }
    function notifySelection(id) {
      const level = id && active ? levelOf(id, active.levels) : 0;
      onSelect(id, id && objectName(id), {level});
    }
    function walkTo(wx,wy,id) {
      if(!walker || !active?.streets || screen!=="hra")return;
      const anchor=objects[id]?.anchor;
      const reach=id?90:Math.min(22,Math.max(6,10/geometry().s));
      if(walker.go(anchor?.[0]??wx,anchor?.[1]??wy,reach)){
        finishWave();
        if(motion.matches)walker.settle();
        paint();
      }
    }
    function tapTarget(wx,wy,s) {
      const id=pick(wx,wy);
      if(!active?.options?.raceOpen || (id && id!=="stavba/TR"))return id;
      return onTrack(active.levels.TR,wx,wy,Math.min(9,4/s))?"TR":id;
    }
    function characterAt(e){
      if(!walker || !active?.streets || screen!=="hra")return false;
      const [wx,wy]=world(e.clientX,e.clientY);
      const {s}=geometry();
      return MestoKresba.hitPedestrian(active,walker.pose(),wx,wy,(e.pointerType==="touch"?22:5)/s,tapTarget(wx,wy,s));
    }
    function wave(){
      clearTimeout(waveTimer);walker.greet(motion.matches);
      if(motion.matches)waveTimer=setTimeout(()=>{walker.finishWave();paint();},1000);
      paint();
    }
    function activation(cx,cy) {
      const [wx,wy]=world(cx,cy);
      const {rect,cw,ch,s}=geometry();
      const id=tapTarget(wx,wy,s);
      for(const site of [...(active?.options?.staveniska || [])].reverse()){
        const badge=siteLabel(site,cw,ch,s);
        const dx=Math.abs(cx-rect.left-badge.x), dy=cy-rect.top-badge.y;
        if(dx>badge.w/2+3 || Math.abs(dy)>24)continue;
        if((distinctGarage(site,active)&&id==="GAR") || (active.options.raceOpen && (id==="TR" || id==="GAR"))){
          // Padding helps touch the badge in open space, but must not steal actual roof pixels.
          const h=badge.h/2,w=badge.w/2;
          const sign=Math.hypot(Math.max(0,dx-w+9),Math.max(0,Math.abs(dy)-h+9))<=9.5;
          const ty=badge.below?-dy:dy;
          const tip=ty>=h && ty<=h+6 && Math.abs(cx-rect.left-badge.x-badge.tip)<=5*(h+6-ty)/6;
          if(!sign&&!tip)continue;
        }
        notifySelection("stavba/"+site.id);return;
      }
      walkTo(wx,wy,id);
      notifySelection(id);
    }
    function pair() {
      const [a,b]=pointers.values();
      return {d:Math.max(2,Math.hypot(a[0]-b[0],a[1]-b[1])),cx:(a[0]+b[0])/2,cy:(a[1]+b[1])/2};
    }
    canvas.addEventListener("pointerdown",e=>{
      if(e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
      if(pointers.size===1){initial=[e.clientX,e.clientY];drag=initial;moved=false;pressedCharacter=characterAt(e);}
      if(pointers.size===2){pinch=pair();moved=true;}
    });
    canvas.addEventListener("pointermove",e=>{
      if(!pointers.has(e.pointerId))return;
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      if(pointers.size===2 && pinch) {
        const next=pair();setZoom(zoom*next.d/pinch.d,pinch.cx,pinch.cy);
        const {s}=geometry();x-=(next.cx-pinch.cx)/s;y-=(next.cy-pinch.cy)/s;pinch=next;paint();
      }else if(pointers.size===1 && drag) {
        if(!moved&&Math.hypot(e.clientX-initial[0],e.clientY-initial[1])>5)moved=true;
        if(moved){automaticView=false;const {s}=geometry();x-=(e.clientX-drag[0])/s;y-=(e.clientY-drag[1])/s;drag=[e.clientX,e.clientY];paint();}
      }
    });
    function finish(e,cancel) {
      if(!pointers.has(e.pointerId))return;
      pointers.delete(e.pointerId);
      if(!cancel && !moved && pointers.size===0){
        if(pressedCharacter || characterAt(e))wave();
        else activation(e.clientX,e.clientY);
      }
      pinch=pointers.size===2?pair():null;drag=pointers.size===1?[...pointers.values()][0]:null;
    }
    canvas.addEventListener("pointerup",e=>finish(e,false));
    canvas.addEventListener("pointercancel",e=>finish(e,true));
    canvas.addEventListener("lostpointercapture",e=>finish(e,true));
    canvas.addEventListener("wheel",e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.002),e.clientX,e.clientY);},{passive:false});
    function reset(){automaticView=true;paint();}
    canvas.addEventListener("keydown",e=>{
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","-","=","Home"].includes(e.key))return;
      e.preventDefault();
      const unit=60/geometry().s;
      if(e.key==="Home")reset();
      else if(["+","=","-"].includes(e.key))setZoom(zoom*(e.key==="-"?.8:1.25));
      else {automaticView=false;x+=({"ArrowLeft":-unit,"ArrowRight":unit}[e.key]||0);y+=({"ArrowUp":-unit,"ArrowDown":unit}[e.key]||0);paint();}
    });
    new ResizeObserver(paint).observe(canvas);
    return {compose,pick,world,reset,paint,focusSite,selectableObjects:()=>Array.from(objectTargets().keys(),id=>({id,name:objectName(id)})),selectObject,
      changeZoom:f=>setZoom(zoom*f),snapshot:()=>active?.scene,geometry:()=>({x,y,zoom,...geometry()})};
  }
  window.MestoOstrov={create,entries,picture,atlasData,sitePicture};
})();
