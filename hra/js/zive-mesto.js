"use strict";
const MestoKresba = (() => {
  const cells=[[5, 39, 246, 212], [337, 5, 93, 246], [517, 72, 246, 179], [781, 5, 229, 246], [12, 261, 232, 246], [305, 261, 157, 246], [544, 261, 191, 246], [773, 273, 246, 234], [41, 517, 174, 246], [284, 517, 200, 246], [517, 664, 246, 99], [773, 664, 246, 99], [80, 773, 95, 246], [327, 773, 113, 246], [567, 773, 146, 246], [851, 773, 90, 246]];
  let sheet,loading;
  const frameCache=new Map(),layers=new Map();
  let outfit='',generation=0,images=[];
  function wardrobe(items){
    const keys=[items.kostym?'moon':items.tricko?'lagoon':'ochre'];
    if(items.ciapka && !items.kostym)keys.push('cap');
    if(items.okuliare)keys.push(items.kostym?'visor':'glasses');
    return keys;
  }
  function dressed(items){return outfit===wardrobe(items).join('/');}
  // Load only the worn layers. Keep the original painted figure usable if
  // a request fails, and never apply late responses to a newer selection.
  async function dress(items){
    const keys=wardrobe(items),stamp=++generation;
    for(const key of layers.keys())if(!keys.includes(key))layers.delete(key);
    if(dressed(items))return true;
    try{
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
      outfit=keys.join('/');images=selected;frameCache.clear();
      return true;
    }catch(error){
      if(stamp===generation){layers.clear();outfit='';images=[];frameCache.clear();}
      return false;
    }
  }
  function walkerFrame(i){
    if(!frameCache.has(i)){
      const oldest=frameCache.size>=24?frameCache.keys().next().value:null;
      const canvas=oldest===null?document.createElement('canvas'):frameCache.get(oldest);
      if(oldest!==null)frameCache.delete(oldest);
      else {canvas.width=120;canvas.height=156;}
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.clearRect(0,0,120,156);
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
  const cache=new Map();
  function load(){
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
  function springOrchard(c,night){
    // Replace the six painted fruits with foliage and clusters of blossom on the same branches.
    const leaf=document.createElement("canvas");leaf.width=29;leaf.height=28;
    leaf.getContext("2d").drawImage(c.canvas,50,42,29,28,0,0,29,28);
    c.save();c.globalCompositeOperation="source-atop";
    for(const [x,y,r] of [[139,64,14],[93,87,14],[77,90,13],[164,116,14],[38,122,13],[177,137,11]]){
      c.save();c.beginPath();c.ellipse(x,y,r,r*1.05,0,0,Math.PI*2);c.clip();
      c.drawImage(leaf,x-r,y-r*1.05,2*r,2.1*r);c.restore();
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
  const grounds=new Map();
  function seasonalGround(season,night){
    const key=season+(night?"-noc":"-den");
    if(!grounds.has(key)){
      const day=MestoOstrov.picture("rozsirenia-den");
      const painting=night?MestoOstrov.picture("rozsirenia-noc"):day;
      const prepared=Promise.all([day,painting]).then(([dayAtlas,atlas])=>{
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
    const relevant=i===12?["ciapka","tricko","okuliare"]:i===13?["okuliare"]:(i<=5 || i===7 || i===8)?["moonlight"]:[];
    const key=i+":"+relevant.filter(k=>mods[k]).join(",")+(season?":"+season:"");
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
    if(i===3 && (mods.moonlight || season)){
      const reference=season && c.getImageData(0,0,w,h);
      if(mods.moonlight)moonlight(c,i);
      if(reference)tintVegetation(c,reference,season,mods.moonlight,true);
      if(season==="jar")springOrchard(c,mods.moonlight);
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
  function mountainTerminal(c,point,night){
    const {x,y,scale}=point;
    c.save();c.translate(x,y);c.scale(scale,scale);
    const shadow=night?"#323b49":"#79664d",wall=night?"#697177":"#d7c397";
    const roof=night?"#3e4955":"#81665b",lit=night?"#e2af6d":"#567785";
    oval(c,1,0,14,2.3,night?"rgba(18,28,41,.36)":"rgba(73,62,45,.33)");
    polygon(c,[[-13,-2],[4,.4],[13,-2.3],[13,-3.7],[-12,-4.3]],shadow);
    polygon(c,[[-11,-10],[4,-9],[4,-1],[-11,-3]],wall);
    polygon(c,[[4,-9],[11,-12],[11,-3.6],[4,-1]],night?"#485565":"#aa9679");
    polygon(c,[[-13,-10],[-7,-16],[7,-15],[12,-11],[4,-8]],roof);
    polygon(c,[[-13,-10],[-7,-16],[7,-15],[2,-10]],night?"#677682":"#a48b75");
    stroke(c,[[-7,-15.8],[7,-14.9]],night?"#879299":"#dbc9a8",.65);
    for(const wx of [-9,-5.6])polygon(c,[[wx,-8.4],[wx+2.3,-8.1],[wx+2.3,-5],[wx,-5.3]],lit);
    polygon(c,[[-1.7,-7.6],[2,-7.2],[2,-1.3],[-1.7,-1.8]],shadow);
    polygon(c,[[5,-8],[9.8,-10],[9.8,-5],[5,-3]],night?"#273947":"#49565a");
    stroke(c,[[5.5,-7.5],[9.4,-9]],night?"#aa9a79":"#9da5a0",.6);
    // The wheels sit beneath a projecting canopy at the cable entrance.
    stroke(c,[[4.5,-8.8],[10.5,-11.4],[13,-11]],roof,1);
    for(const k of [0,2.1])oval(c,7.5+k,-8.8-k*.25,.94,.81,night?"#91999c":"#797f78");
    stroke(c,[[5,-2.6],[12,-5.1]],wall,.68);
    c.restore();
  }
  function cableCar(c,progress,night){
    const {lower,upper}=terminals;
    const ax=lower.x+5,ay=lower.y-8,bx=upper.x,by=upper.y-7;
    const cable=night?"#6c7e87":"#525b59";
    const span=bx-ax,rise=by-ay,sag=3;
    c.save();
    c.beginPath();c.moveTo(ax,ay);
    c.quadraticCurveTo(ax+span/2,ay+rise/2+2*sag,bx,by);
    c.strokeStyle=cable;c.lineWidth=1.05;c.stroke();
    mountainTerminal(c,upper,night);
    const p=progress;
    hangingCabin(c,ax+span*p,ay+rise*p+4*sag*p*(1-p),11.5-2.7*p,night);
    mountainTerminal(c,lower,night);c.restore();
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
  function fountainWater(c,f,t,night,litPool){
    c.save();
    c.translate(f.x+f.w/2,f.y+f.h*.60);
    c.scale(f.w/175,f.h/111);
    c.lineCap="round";
    const pal=litPool ? {
      lit:"rgba(202,255,238,.90)",
      foam:"rgba(224,255,246,.82)",
      shade:"rgba(74,216,198,.62)",
      ripple:"rgba(154,252,228,.64)",
      caustic:"108,248,218",
      mist:"144,252,228",
      core:"rgba(232,255,248,.92)"
    } : night ? {
      lit:"rgba(176,222,244,.82)",
      foam:"rgba(196,232,248,.70)",
      shade:"rgba(82,148,184,.54)",
      ripple:"rgba(148,204,234,.50)",
      caustic:"138,198,232",
      mist:"170,218,242",
      core:"rgba(208,236,252,.86)"
    } : {
      lit:"rgba(244,254,255,.92)",
      foam:"rgba(250,255,255,.86)",
      shade:"rgba(92,182,196,.64)",
      ripple:"rgba(235,252,255,.68)",
      caustic:"218,250,255",
      mist:"242,253,255",
      core:"rgba(255,255,255,.95)"
    };
    // (a) Clipped basin surface: 4 expanding concentric ripples, gentle caustics and bubbling foam around the nozzle.
    c.save();
    c.beginPath();c.ellipse(0,.5,71.5,21.3,0,0,Math.PI*2);c.clip();
    for(let r=0;r<4;r++){
      const phase=(t*.34+r/4)%1;
      const rx=8+phase*59, ry=2.4+phase*17.4;
      const alpha=Math.sin(phase*Math.PI)*(1-phase*.38)*(night?(litPool?.78:.56):.72);
      c.save();
      c.globalAlpha*=alpha;
      c.beginPath();c.ellipse(0,1,rx,ry,0,0,Math.PI*2);
      c.strokeStyle=pal.ripple;c.lineWidth=1.15-.45*phase;c.stroke();
      c.restore();
    }
    c.save();
    c.globalCompositeOperation="screen";
    for(let i=0;i<14;i++){
      const ang=i*2.39996+Math.sin(t*.42+i)*.18;
      const dist=12+((i*19)%48)+3*Math.sin(t*.75+i*1.3);
      const cx=Math.cos(ang)*dist, cy=.6+Math.sin(ang)*dist*.28;
      const pulse=Math.max(0,Math.sin(t*(1.4+(i%4)*.35)+i*1.7));
      const strength=(night?(litPool?.34:.16):.24)*pulse*pulse;
      if(strength>.01)glow(c,cx,cy,5.2+(i%3)*1.8,1.7+(i%2)*.6,pal.caustic,strength);
    }
    c.restore();
    // Bubbling collar of foam around the nozzle base.
    glow(c,0,1.2,11.5,3.8,pal.mist,night?(litPool?.44:.24):.36);
    for(let b=0;b<8;b++){
      const phase=(t*1.15+b/8)%1;
      const ang=b*Math.PI/4+Math.sin(t*.9+b)*.25;
      const rad=2.2+phase*7.5;
      c.save();
      c.globalAlpha*=(1-phase)*.85;
      oval(c,Math.cos(ang)*rad,1+Math.sin(ang)*rad*.33,1.25-.45*phase,.65-.2*phase,pal.foam);
      c.restore();
    }
    const jets=[
      {dist:17,landY:5.4,peak:19.5,speed:.92,phase:.05},
      {dist:30,landY:1.8,peak:28.5,speed:.84,phase:.37},
      {dist:43,landY:-2.2,peak:34.5,speed:.78,phase:.69}
    ];
    // (b-ripples) Clipped impact ripples inside the basin for all six parabolic side jets.
    for(const side of [-1,1]){
      for(let s=0;s<jets.length;s++){
        const jet=jets[s], reach=side*jet.dist, landY=jet.landY;
        const splashPhase=(t*.82+jet.phase+(side>0?.18:0))%1;
        c.save();
        c.globalAlpha*=(1-splashPhase)*(night?(litPool?.86:.68):.82);
        c.beginPath();c.ellipse(reach,landY,2+splashPhase*11.5,.8+splashPhase*3.1,0,0,Math.PI*2);
        c.strokeStyle=pal.lit;c.lineWidth=1.05-.35*splashPhase;c.stroke();
        c.restore();
      }
    }
    c.restore();
    // (b) Six parabolic side jets (3 left, 3 right) with droplets and impact splashes above the basin rim.
    for(const side of [-1,1]){
      for(let s=0;s<jets.length;s++){
        const jet=jets[s], reach=side*jet.dist, landY=jet.landY;
        const peak=jet.peak+2.1*Math.sin(t*2.3+s*1.4+side*.5);
        const ctrlX=reach*.47, ctrlY=-peak*2;
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(ctrlX,ctrlY,reach,landY);
        c.strokeStyle=pal.shade;c.lineWidth=1.75-s*.12;c.stroke();
        c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(ctrlX,ctrlY+1.5,reach,landY);
        c.strokeStyle=pal.lit;c.lineWidth=.65;c.stroke();
        for(let j=0;j<5;j++){
          const u=(t*jet.speed+j/5+jet.phase+(side>0?.09:0))%1;
          const inv=1-u;
          const dx=2*inv*u*ctrlX+u*u*reach;
          const dy=2*inv*u*ctrlY+u*u*landY;
          oval(c,dx,dy,.95-.2*u,1.45-.25*u,pal.lit);
        }
        // Fine splash droplets bouncing upward at each jet's landing point.
        for(let sp=0;sp<3;sp++){
          const p=(t*1.45+sp/3+jet.phase+side*.2)%1;
          const spread=(sp-1)*3.6+Math.sin(sp*4.1+side)*1.1;
          const sx=reach+spread*p, sy=landY-7.5*p*(1-p)*1.8;
          c.save();c.globalAlpha*=(1-p)*.88;
          oval(c,sx,sy,.85-.3*p,.85-.3*p,pal.foam);
          c.restore();
        }
      }
    }
    // (c) Strong central geyser with misty plume crown and falling pearls.
    const gPeak=50+3.2*Math.sin(t*2.15)+1.3*Math.sin(t*4.6);
    const colGrad=c.createLinearGradient(0,1,0,-gPeak);
    colGrad.addColorStop(0,pal.shade);
    colGrad.addColorStop(.65,pal.lit);
    colGrad.addColorStop(1,"rgba(255,255,255,0)");
    c.beginPath();
    c.moveTo(-3.6,1.2);c.quadraticCurveTo(-2.1,-gPeak*.55,-1.2,-gPeak);
    c.lineTo(1.2,-gPeak);c.quadraticCurveTo(2.1,-gPeak*.55,3.6,1.2);
    c.closePath();c.fillStyle=colGrad;c.fill();
    c.beginPath();c.moveTo(0,1);c.lineTo(Math.sin(t*3.1)*.6,-gPeak*.92);
    c.strokeStyle=pal.core;c.lineWidth=1.45;c.stroke();
    for(let j=0;j<10;j++){
      const u=(t*1.08+j/10)%1;
      const wx=Math.sin(j*2.7+t*2.2)*(.6+u*1.8);
      oval(c,wx,-gPeak*u,1.25-.45*u,2.4-.7*u,pal.core);
    }
    // Misty crown at the apex of the geyser.
    const mistPulse=.86+.14*Math.sin(t*3.2);
    glow(c,Math.sin(t*1.7)*.8,-gPeak+3,9.5*mistPulse,7.2*mistPulse,pal.mist,night?(litPool?.62:.38):.52);
    for(let m=0;m<5;m++){
      const a=m*1.26+t*.8;
      oval(c,Math.cos(a)*3.4,-gPeak+2+Math.sin(a)*2.2,2.4,1.9,pal.foam);
    }
    // Falling pearls arching down from the geyser crown back into the basin.
    for(let p=0;p<12;p++){
      const u=(t*.86+p/12)%1;
      const side=p%2===0?1:-1;
      const drift=side*(3.5+(p%3)*3.4);
      const px=drift*u+Math.sin(p*1.9)*1.2*u;
      const py=-gPeak*(1-u*u)+(p%3-1)*1.4*u;
      c.save();c.globalAlpha*=Math.min(1,u*5)*(1-u*.55);
      oval(c,px,py,.92-.22*u,1.35-.2*u,pal.core);
      c.restore();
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
  function drawGarland(c,x1,y1,x2,y2,sag,bulbs,time,alpha=1){
    c.save();
    const mx=(x1+x2)/2, my=(y1+y2)/2+sag;
    c.strokeStyle=`rgba(54,48,46,${(.55*alpha).toFixed(3)})`;
    c.lineWidth=.55;
    c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(mx,my,x2,y2);c.stroke();
    c.globalCompositeOperation="screen";
    for(let i=1;i<bulbs;i++){
      const u=i/bulbs, inv=1-u;
      const bx=inv*inv*x1+2*inv*u*mx+u*u*x2;
      const by=inv*inv*y1+2*inv*u*my+u*u*y2;
      const pulse=.72+.28*Math.sin(time*1.9+bx*.09+i*1.3);
      const warm=i%3===0?"255,232,162":i%3===1?"255,196,98":"255,214,126";
      glow(c,bx,by,5.4*pulse,5.4*pulse,warm,.58*alpha*pulse);
      oval(c,bx,by,1.05,1.05,`rgba(255,248,214,${(.92*alpha*pulse).toFixed(3)})`);
    }
    c.restore();
  }
  async function nightLightsPreview(c){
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
  function preview(c,item,options={}){
    c.clearRect(0,0,c.canvas.width,c.canvas.height);if(!sheet)return;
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
  function recolor(scene,options,front,pick,night){
    const {items:m,color}=options;
    const season=MestoTovar.selectedSeason(m);
    if(!season && !color)return;
    const c=scene.getContext("2d"),im=c.getImageData(0,0,scene.width,scene.height),d=im.data,sw=im.width;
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
  function prepare(active,hit){
    const c=active.scene.getContext("2d");
    const items=active.options.items;
    if(Object.hasOwn(items,"raketa"))northernHeadland(c,active.night);
    if(items.raketa)drawSpaceport(c,active.night);
    active.seaMist=paintedSeaMist(active.scene,active.night);
    active.squareDecorations={...items,season:MestoTovar.selectedSeason(items),moonlight:active.night};
    if(items.plaz)prepareBeach(active);
    if(active.night && items.noc){
      squareLighting(c,window.MESTO_DATA.parts.fontana);
      cityNightLighting(c,active);
    }
    prepareSquare(active,c);
    active.production=active.front.filter(f=>VYROBA_TOVARNI[f.id] && active.options.factoryActive?.includes(f.id))
      .map(f=>({icon:product(f.id),x:f.x+f.w*.70,y:f.y+f.h*.76,travel:f.w*.12}));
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
      active.trees.push({item,leaf});
    }
    const level=active.levels.STD;
    if(!level)return;
    const {x,y,w,h}=window.MESTO_DATA.parts["STD/"+level+"/body"];
    active.pitch=[x+w*.5,y+h*(level===5?.405:.52)];
  }
  function clipBehindRoofs(c,active,x,y,width,height,below){
    const left=Math.floor(x-width),right=Math.ceil(x+width);
    const top=Math.floor(y-height-2),bottom=Math.ceil(y+below);
    const walls=[...active.facades.values()].filter(wall=>MestoChodza.behindRoof(wall,y) &&
      wall.x<right && wall.x+wall.w>left && wall.y<bottom && wall.y+wall.h>top);
    if(!walls.length)return;
    c.beginPath();
    for(let row=top;row<bottom;row++){
      let start=left;
      for(let col=left;col<=right;col++){
        if(col===right || walls.some(wall=>active.wallHit(wall,col,row))){
          if(col>start)c.rect(start,row,col-start,1);
          start=col+1;
        }
      }
    }
    c.clip();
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
    if(dressed(items) && pose.cell!=null)
      return {image:walkerFrame(pose.cell),width,scale:scale*2,w:120,h:137,animated:true};
    const tileImage=tile(items.kostym?13:12,items);
    const image=pose.wave==null?tileImage:wavingSprite(tileImage,pose.wave,items.kostym);
    return {image,width,scale:width/tileImage.width,w:tileImage.width,h:tileImage.height};
  }
  function hitPedestrian(active,pose,wx,wy,padding,object){
    if(!sheet || !active?.options || !pose)return false;
    const {image,scale,w,h,animated}=pedestrianFrame(pose,active.options.items);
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
    if(object || Math.abs(wx-pose.x)>Math.max((animated?47.5:w)*scale/2,padding) ||
      Math.abs(wy-(pose.y-(animated?123:h)*scale/2))>Math.max((animated?123:h)*scale/2,padding))return false;
    return [0.24,0.60,0.86].some(height=>visible(pose.x,pose.y-height*h*scale));
  }
  function pedestrian(c,pose,items,active){
    const {x,y,facing,stride,target}=pose;
    const {image,width,scale,w,h,animated}=pedestrianFrame(pose,items);
    const phase=Math.sin(stride*.50);
    if(target){
      c.save();c.strokeStyle="#fff2c6";c.lineWidth=1.1;
      c.beginPath();c.ellipse(target[0],target[1],3.7,1.8,0,0,2*Math.PI);c.stroke();c.restore();
    }
    c.save();
    if(active.facades)clipBehindRoofs(c,active,x,y,Math.max(width,(image.width-w/2)*scale)+1,h*scale+1,animated?5:1);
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
      c.drawImage(image,-w/2,-h);c.restore();return;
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
  // Coastal surf curves along the southern beach (trimmed at x~974 when the harbour is built).
  const beachWest=[[415,786],[458,775],[510,765],[565,757],[628,749],[698,747],[774,748],[848,753],[916,761],[974,770]];
  const beachEastRetreated=[[974,770],[1031,767],[1060,761],[1126,749],[1225,735],[1306,732],[1368,735]];
  const beachEastOriginal=[[974,770],[1040,784],[1120,804],[1200,824],[1270,820],[1320,792],[1365,772]];
  // Prominent coastal rocks surrounded by gentle tidal foam rings.
  const coastalRocks=[
    [232,862,24,8.5],[286,828,30,10],[408,834,42,12],[534,860,28,9],[358,786,19,6.5],
    [1368,825,38,11],[1544,810,32,10],[1588,725,31,10],[1536,616,23,8],[48,668,21,8]
  ];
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
  function drawCoastalSurf(c,active,time,night){
    const hasHarbour=Boolean(active.harbour || active.growth?.land?.some(plot=>plot.id==="pristav"));
    const shore=hasHarbour ? beachWest : beachWest.concat((active.growth ? beachEastRetreated : beachEastOriginal).slice(1));
    const foamRGB=night?"182,216,238":"250,253,246";
    const glowRGB=night?"140,188,218":"232,248,244";
    c.save();
    c.lineCap="round";c.lineJoin="round";
    for(let w=0;w<3;w++){
      const phase=(time*.24+w/3)%1;
      const rush=1-(1-phase)*(1-phase);
      const wash=Math.sin(phase*Math.PI);
      const offset=(1-rush)*13.5-wash*2.6;
      const alpha=Math.pow(wash,1.15)*(night?.36:.66);
      if(alpha<=.01)continue;
      const pts=[];
      for(let i=0;i<shore.length-1;i++){
        const [x0,y0]=shore[i], [x1,y1]=shore[i+1];
        const steps=Math.max(2,Math.round((x1-x0)/18));
        for(let s=0;s<(i===shore.length-2?steps+1:steps);s++){
          const f=s/steps, px=x0+(x1-x0)*f, py=y0+(y1-y0)*f;
          const swell=Math.sin(px*.028-time*.85+w*2.1)*1.8+Math.sin(px*.067+time*.45)*.7;
          pts.push([px,py+offset+swell]);
        }
      }
      // Fade softly at both ends of the shoreline (including x~974 next to the harbour).
      for(let i=0;i<pts.length-1;i++){
        const u=(i+.5)/(pts.length-1);
        const endFade=Math.min(1,u*8,(1-u)*8);
        const segAlpha=alpha*endFade;
        if(segAlpha<=.01)continue;
        c.strokeStyle=`rgba(${glowRGB},${(segAlpha*.45).toFixed(3)})`;
        c.lineWidth=3.4-phase*1.1;
        c.beginPath();c.moveTo(pts[i][0],pts[i][1]+1.2);c.lineTo(pts[i+1][0],pts[i+1][1]+1.2);c.stroke();
        c.strokeStyle=`rgba(${foamRGB},${segAlpha.toFixed(3)})`;
        c.lineWidth=1.55-.45*phase;
        c.beginPath();c.moveTo(pts[i][0],pts[i][1]);c.lineTo(pts[i+1][0],pts[i+1][1]);c.stroke();
      }
    }
    // Gentle tidal foam rings around coastal rocks.
    for(let i=0;i<coastalRocks.length;i++){
      const [rx,ry,radX,radY]=coastalRocks[i];
      for(let r=0;r<2;r++){
        const p=(time*.29+i*.19+r*.5)%1;
        const a=Math.sin(p*Math.PI)*(1-p*.3)*(night?.26:.46);
        if(a<=.01)continue;
        const expand=1+p*.26;
        c.save();
        c.strokeStyle=`rgba(${foamRGB},${a.toFixed(3)})`;
        c.lineWidth=1.15-.4*p;
        c.setLineDash([7+radX*.18,4.5,5,3.5]);
        c.lineDashOffset=-time*4-i*7;
        c.beginPath();c.ellipse(rx,ry+1.5,radX*expand,radY*expand,0,0,Math.PI*2);c.stroke();
        c.restore();
      }
    }
    c.restore();
  }
  function drawWaterShimmer(c,active,time,night){
    const hasHarbour=Boolean(active.harbour || active.growth?.land?.some(plot=>plot.id==="pristav"));
    c.save();
    if(!night){
      // Daytime sun glints across the southern shallows, northern horizon, east sea and west cove.
      c.globalCompositeOperation="screen";
      const drawGlint=(gx,gy,len,phase,speed,strength)=>{
        const s=Math.max(0,Math.sin(time*speed+phase));
        const b=s*s*s*s*strength;
        if(b<=.02)return;
        c.strokeStyle=`rgba(255,253,234,${b.toFixed(3)})`;
        c.lineWidth=1.05;c.lineCap="round";
        c.beginPath();c.moveTo(gx-len,gy);c.lineTo(gx+len,gy);c.stroke();
        if(b>.32)oval(c,gx,gy,1.25,.65,`rgba(255,255,244,${(b*.85).toFixed(3)})`);
      };
      for(let i=0;i<26;i++){
        const gx=570+((i*173+29)%(hasHarbour?405:760));
        const gy=776+((i*47)%146)+Math.sin(time*.6+i)*1.5;
        if(hasHarbour && gx>978 && gy<865)continue;
        drawGlint(gx,gy,2.6+(i%3)*1.2,i*1.9,1.7+(i%5)*.32,.62);
      }
      for(let i=0;i<16;i++){
        const gx=860+((i*211+37)%795);
        const gy=156+((i*17)%25);
        drawGlint(gx,gy,2.2+(i%3)*.9,i*2.3,1.5+(i%4)*.38,.52);
      }
      for(let i=0;i<9;i++){
        const gx=1566+((i*37)%96);
        const gy=190+((i*29)%104);
        drawGlint(gx,gy,2.4+(i%2)*1.0,i*1.6,1.6+(i%3)*.4,.50);
      }
      for(let i=0;i<6;i++){
        const gx=10+((i*23)%64);
        const gy=514+((i*29)%88);
        drawGlint(gx,gy,2.1+(i%2)*.9,i*2.1,1.55+(i%3)*.35,.46);
      }
    }else{
      // Night silver moon path trembling on the eastern sea under the full moon.
      c.globalCompositeOperation="screen";
      c.lineCap="round";
      const breath=.86+.14*Math.sin(time*.68);
      const bands=[
        {y0:156,y1:244,step:3.6,cx:y=>1518+(y-156)*.14,spread:y=>14+(y-156)*.15,amp:1.0},
        {y0:270,y1:288,step:4.2,cx:y=>1532+(y-270)*.35,spread:()=>22,amp:.72},
        {y0:326,y1:362,step:5.2,cx:y=>1632+(y-326)*.65,spread:()=>16,amp:.42}
      ];
      for(const b of bands){
        let row=0;
        for(let y=b.y0;y<=b.y1;y+=b.step,row++){
          const center=b.cx(y), half=b.spread(y);
          const wave=Math.sin(time*1.85-y*.19+row*.5);
          const shimmer=.42+.58*Math.pow(.5+.5*Math.sin(time*(2.1+(row%4)*.35)+row*1.7),2);
          const alpha=b.amp*breath*shimmer*.58;
          const drift=wave*2.6+Math.sin(time*.9+row)*1.2;
          const w1=half*(.48+.36*shimmer);
          c.strokeStyle=`rgba(218,238,255,${alpha.toFixed(3)})`;
          c.lineWidth=1.15+(y>210?.25:0);
          c.beginPath();c.moveTo(center+drift-w1,y);c.lineTo(center+drift+w1,y);c.stroke();
          const sparkle=Math.pow(Math.max(0,Math.sin(time*2.7+row*2.3)),3);
          if(sparkle>.12){
            const sx=center+Math.sin(row*3.1+time*.6)*(half*.65);
            c.strokeStyle=`rgba(244,250,255,${(b.amp*sparkle*.78).toFixed(3)})`;
            c.lineWidth=1.35;
            c.beginPath();c.moveTo(sx-3.2,y);c.lineTo(sx+3.2,y);c.stroke();
          }
        }
      }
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
    // Smooth cable-car round trip (26 s period) with natural brief stops at both terminals.
    const period=26, dwell=3, leg=10;
    const phase=((time%period)+period)%period;
    const ease=u=>u*u*u*(u*(u*6-15)+10);
    if(phase<dwell)return 0;
    if(phase<dwell+leg)return ease((phase-dwell)/leg);
    if(phase<dwell*2+leg)return 1;
    return 1-ease((phase-dwell*2-leg)/leg);
  }
  function draw(c,active,t,reducedMotion,walker,harbourPhase=1,harbourStep){
    if(!sheet)return;
    const {items:m,stages}=active.options,night=active.night;
    const time=reducedMotion ? 0 : t;
    const sway=Math.sin(time*.8);
    c.save();
    drawSkyAtmosphere(c,time,night);
    drawSeaMist(c,active.seaMist,time);
    drawCoastalSurf(c,active,time,night);
    drawWaterShimmer(c,active,time,night);
    for(let i=0;i<20;i++){const x=(i*349+39)%1650,y=866+i*11%66+Math.sin(time*.45+i)*1.8;
      stroke(c,[[x,y],[x+3,y+.6],[x+9+2*sway,y]],night?"rgba(126,195,212,.22)":"rgba(239,252,242,.42)",.85);}
    fountainWater(c,window.MESTO_DATA.parts.fontana,time,night,Boolean(night && m.noc));
    for(const {item:f,leaf} of active.trees || []){
      const wind=reducedMotion ? 0 : Math.sin(time*.68+f.x*.05)*.68+Math.sin(time*1.58+f.x*.09)*.32;
      c.save();c.translate(f.x+f.w*.5,f.y+f.h*.72);
      c.transform(1,0,wind*.025,1,0,0);
      c.rotate(wind*.012);
      c.drawImage(leaf,-f.w*.5,-leaf.height);c.restore();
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
  return {load,dress,dressed,preview,housePreview,draw,recolor,prepare,sprite,product,pickSquare,hitPedestrian};
})();
