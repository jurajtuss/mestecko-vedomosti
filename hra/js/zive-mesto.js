"use strict";
const MestoKresba = (() => {
  const cells=[[5, 39, 246, 212], [337, 5, 93, 246], [517, 72, 246, 179], [781, 5, 229, 246], [12, 261, 232, 246], [305, 261, 157, 246], [544, 261, 191, 246], [773, 273, 246, 234], [41, 517, 174, 246], [284, 517, 200, 246], [517, 664, 246, 99], [773, 664, 246, 99], [80, 773, 95, 246], [327, 773, 113, 246], [567, 773, 146, 246], [851, 773, 90, 246]];
  let sheet,loading;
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
    const relevant=i===12?["ciapka","tricko","okuliare"]:i===13?["okuliare"]:i===10||i===11?["lak","disky","nalepky"]:i===15?["dres"]:(i<=5 || i===7 || i===8)?["moonlight"]:[];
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
    if(mods.lak && (i===10||i===11) || mods.tricko && i===12 || mods.dres && i===15){
      const im=c.getImageData(0,0,w,h),d=im.data;
      for(let j=0;j<d.length;j+=4){
        if(d[j+3]<60)continue;
        const u=(j/4%w)/w,v=Math.floor(j/4/w)/h,r=d[j],g=d[j+1],b=d[j+2];
        const car=i===10||i===11;
        if(car ? r>g*1.12 && g>b*.9 && v>.23 && v<.85 : u>.31 && u<.7 && v>.32 && v<.57 && g>b*1.15 && r>g*.85){
          const l=.52*r+.37*g+.11*b;
          [d[j],d[j+1],d[j+2]]=car?[l*1.43,l*1.09,l*.47]:[l*.46,l*1.08,l*1.20];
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
    if((i===10||i===11) && mods.disky){for(const x of (i===10?[20,81]:[17,78]))oval(c,x,79,4,8,"#e7ba54");}
    if((i===10||i===11) && mods.nalepky){c.fillStyle="#286b83";c.beginPath();c.moveTo(49,48);c.lineTo(62,46);c.lineTo(54,57);c.lineTo(61,56);c.lineTo(47,72);c.lineTo(51,60);c.closePath();c.fill();}
    if(cache.size>=100)cache.clear();cache.set(key,can);return can;
  }
  function sprite(c,i,x,y,width,mods={},angle=0){
    if(!sheet)return;
    const s=tile(i,mods),height=width*s.height/s.width;
    c.save();c.translate(x,y);if(angle)c.rotate(angle);
    if((i===10||i===11)&&mods.podsvietenie)oval(c,0,-height*.07,width*.49,height*.13,"rgba(40,209,231,.68)");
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
  function exhibit(c,x,y,w,parts,mods){
    const i=mods.karoseria?11:10,im=tile(i,mods),h=w*im.height/im.width;
    c.save();c.translate(x-w*.5,y-h);
    if(parts<7 && !mods.lak)c.filter="grayscale(.82)";
    sprite(c,i,w/2,h,w,mods);c.filter="none";
    c.scale(w/100,h/100);
    if(parts>=4){for(let j=0;j<3;j++)stroke(c,[[64+j*2,44],[64+j*2,55]],"#524335",.9);}
    if(parts>=5){c.fillStyle="rgba(160,214,224,.76)";c.beginPath();c.moveTo(43,22);c.lineTo(47,4);c.lineTo(49,6);c.lineTo(47,20);c.fill();}
    if(parts>=6)oval(c,94,39,1.45,3,"#ffe3a4");
    if(parts>=8){stroke(c,[[8,39],[6,24]],"#5e5148",1.35);stroke(c,[[2,23],[12,21]],"#655144",2.6);}
    if(parts>=9)stroke(c,[[10,76],[4,78],[2,76]],"#6f7975",2.4);
    if(parts>=10){c.fillStyle="#4e4734";c.textAlign="center";c.font="bold 16px sans-serif";c.fillText("8",47,60);}
    c.restore();
  }
  function bursts(c,x,y,age){
    for(let j=0;j<3;j++){
      const a=(age+j*.26)%1;
      for(let k=0;k<13;k++){
        const b=k*2*Math.PI/13,dx=Math.cos(b)*25,dy=Math.sin(b)*25;
        stroke(c,[[x+j*22+dx*a,y-(j%2)*13+dy*a],[x+j*22+dx*(a+.12),y-(j%2)*13+dy*(a+.12)]],["#ebae48","#73dbcf","#e78781"][j],1.3);
      }
    }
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
    // Submerged lights brighten the painted water while keeping the stone lip in front.
    c.save();c.beginPath();c.ellipse(0,.5,71.5,21.3,0,0,Math.PI*2);c.clip();
    c.globalCompositeOperation="screen";
    glow(c,0,1,70,24,"37,191,179",.64);
    for(const x of [-48,0,48]){
      const y=x===0?13:7;
      glow(c,x,y,23,7,"88,243,206",.75);
      oval(c,x,y,2.7,.72,"rgba(190,255,226,.75)");
    }
    c.restore();
    // Flush amber fittings cast low pools of light across the cobbles.
    for(const [x,y] of [[-95,2],[95,2],[-52,38],[52,38]]){
      c.save();c.globalCompositeOperation="screen";glow(c,x,y,17,6.8,"255,176,71",.77);c.restore();
      oval(c,x,y,2.1,1.05,"#967347");oval(c,x,y-.18,1.4,.62,"#ffdfa0");
    }
    c.restore();
  }
  function fountainWater(c,f,t,night){
    c.save();
    c.translate(f.x+f.w/2,f.y+f.h*.60);
    c.scale(f.w/175,f.h/111);
    c.lineCap="round";
    const lit=night?"rgba(157,211,236,.77)":"rgba(240,253,255,.9)";
    const shade=night?"rgba(89,158,192,.55)":"rgba(91,176,190,.64)";
    for(const side of [-1,1]){
      for(let stream=0;stream<2;stream++){
        const reach=side*(15+stream*10),peak=18+stream*9+2*Math.sin(t*2.4+stream);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(reach*.48,-peak*2,reach,2);
        c.strokeStyle=shade;c.lineWidth=1.6;c.stroke();
        for(let j=0;j<4;j++){
          const u=(t*.85+j/4+stream*.13)%1;
          oval(c,reach*u,-4*peak*u*(1-u)+2*u,.9,1.4,lit);
        }
        const phase=(t*.79+stream*.46+(side+1)*.12)%1;
        c.save();c.globalAlpha*=1-phase;c.beginPath();
        c.ellipse(reach,2,2+phase*10,1+phase*2.6,0,0,2*Math.PI);
        c.strokeStyle=lit;c.lineWidth=.95;c.stroke();c.restore();
      }
    }
    for(let j=0;j<9;j++){
      const u=(t*.95+j/9)%1,peak=48+3*Math.sin(t*2.1);
      oval(c,Math.sin(j*2.4+t)*(.7+u*1.7),-peak*u,1.3-.55*u,2.3,lit);
    }
    c.restore();
  }
  function lampLight(c,x,y,width){
    c.save();c.translate(x,y);c.scale(width/10,width/10);
    c.globalCompositeOperation="screen";
    glow(c,1.5,-.3,10,3.3,"255,176,75",.49);
    // Centre of the hanging glass in the original 93 × 246 painting.
    glow(c,2,-18.8,4.2,4.7,"255,189,91",.40);
    c.restore();
  }
  async function nightLightsPreview(c){
    const f=window.MESTO_DATA.parts.fontana,atlas=await MestoOstrov.picture(f.bank+"-noc");
    const w=c.canvas.width,h=c.canvas.height,scale=Math.min(w/237,h/145);
    c.save();
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#233847");sky.addColorStop(1,"#405662");
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);c.scale(scale,scale);
    c.translate(-f.x-f.w/2,-f.y-f.h*.58);
    c.drawImage(atlas,f.u,f.v,f.w,f.h,f.x,f.y,f.w,f.h);
    squareLighting(c,f);c.restore();
  }
  async function seasonPreview(c,season,night){
    const ground=await seasonalGround(season,night),w=c.canvas.width,h=c.canvas.height;
    c.save();c.scale(w/120,h/82);
    c.drawImage(ground,2,40,116,41);
    sprite(c,3,62,65,56,{season,moonlight:night});
    c.restore();
  }
  function preview(c,item,options={}){
    c.clearRect(0,0,c.canvas.width,c.canvas.height);if(!sheet)return;
    if(item.id==="noc")return nightLightsPreview(c);
    if(MestoTovar.seasons.includes(item.id))return seasonPreview(c,item.id,options.moonlight);
    const w=c.canvas.width,h=c.canvas.height,m={...options,[item.id]:true};
    c.save();c.scale(w/120,h/82);
    if(item.id==="lampa"){
      for(const [x,y,width] of [[37,66,17],[79,75,22]]){
        if(options.moonlight)lampLight(c,x,y,width);
        sprite(c,1,x,y,width,m);
      }
    }else if(item.id==="tribuny"){
      for(let j=0;j<4;j++)for(let k=0;k<8;k++)oval(c,22+k*10+j*2,31+j*6,3.8,2,["#307e87","#dba454"][j%2]);
    }else if(item.id==="lanovka"){
      stroke(c,[[8,27],[112,2.3]],options.moonlight?"#85888a":"#80776a",1.5);
      hangingCabin(c,54,27-(54-8)*.237,42,options.moonlight);
    }else if(item.id==="raketa"){
      const art=spaceport(Boolean(options.moonlight));
      const height=77,width=height*art.width/art.height;
      c.drawImage(art,60-width/2,2,width,height);
    }else if(item.id==="ohnostroj")bursts(c,36,39,.44);
    else if(item.sprite>=0){
      const s=tile(item.sprite,m);sprite(c,item.sprite,60,74,Math.min(96,66*s.width/s.height),m);
    }else if(item.id==="strechy"){
      c.fillStyle="#d7b990";c.fillRect(34,39,50,31);
      c.fillStyle="#468e87";c.beginPath();c.moveTo(27,40);c.lineTo(58,16);c.lineTo(91,40);c.fill();
      for(const x of [43,64]){c.fillStyle="#7b9aab";c.fillRect(x,45,10,13);}
    }
    c.restore();
  }
  function recolor(scene,options,front,pick,night){
    const {items:m,color}=options;
    const season=MestoTovar.selectedSeason(m);
    if(!season && !m.strechy && !color)return;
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
    if(m.strechy||color){
      const rgb=color?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)):null;
      for(const f of front.filter(e=>/^\d\d$/.test(e.id))){
        for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++){
          const j=4*(y*sw+x),r=d[j],g=d[j+1],b=d[j+2],dy=(y-f.y)/f.h;
          const roof=m.strechy && dy<.55 && r>g*1.13 && g>b*1.12;
          const wall=rgb && dy>.25 && dy<.84 && r>g*.99 && r<g*1.35 && g>b && g<b*1.61 && r>65;
          if(!(roof||wall) || pick(x,y)!==f.id)continue;
          const l=(r*.45+g*.45+b*.1),tone=roof?[118,168,160]:rgb;
          for(let k=0;k<3;k++)d[j+k]=d[j+k]*.24+tone[k]*(l/176)*.76;
        }
      }
    }
    c.putImageData(im,0,0);
  }
  const course=document.createElementNS("http://www.w3.org/2000/svg","path");
  course.setAttribute("d","M 59,91 C 73,86 88,86 85,75 C 83,65 68,60 72,51 C 75,40 96,54 98,39 C 100,23 80,4 59,4 C 32,0 12,15 3,48 C -4,78 12,61 23,49 C 33,36 43,38 44,47 C 47,59 32,64 24,69 C 9,80 17,94 32,95 C 40,96 50,94 59,91 Z");
  const length=course.getTotalLength();
  // Painted seat tops in the STD body atlases, registered in native pixels.
  // Each patch contains x, y, width, height and a row-major, high-bit-first mask.
  const stadiumSeatPatches={
    2:[[23,23,25,19,"AABAAAd0AAJzQAZjMAbnMAZnOA7jOAbjOBIjOBN1KANzOAMzOAMzqAMzuAE5nAEZnAAZ3AAFzgAADgAA"],
       [227,23,29,19,"AAgAAAJzAAd5yAGc5wAIc55AYc44AcUw4Aec84A8c88A88g0AcwwoA89soB45k4B87tIB8zJID5ybAA52gABzwAAHwAA"]],
    3:[[21,25,27,20,"AAADAABn5ABh8gAYi4AkeEATHCAE3FAB8zAAZMwAGTMAA2TAAEmQAAkmAAElgAAtsAAEtoAAUhAAAWgAABWAAAAQAAA="],
       [229,24,28,21,"CAAAAEAAAJnQAAJmYAAZmYAARM4AATIwAAzZwABmzAABNjQACZMgAEmbAABNkAA2yQADYNAAF0kAAaCAAAJYAAFtAAA2gAADQAA="]],
    4:[[24,31,25,20,"AAACAAAMgABz4AHYAAOZgAZ3AA7iAAzIAA3IABnIAA2IAAzKAAzHAATNAAMlgAGSAADJYAAlkAACSAAABAAA"],
       [78,19,126,9,"AAAAZ9/+B///A///MAAAAH7/g4//+D///B//f8D/wc///g8//+D///B//v8D//+///g9//+D///B///8D94+///g8P3eBx73A3/38Ds+86Pvg8P/+B95/A3+Z4DI7+4fHAYtLeBwx/AzAZwDIQ+5fHAd/feD//7AzvpwDc++7//g/z/yAAABAzN/wD///A=="],
       [231,31,27,20,"CAAAB3AAAwfAAA43AAAxnAAAzMAATGYAAGJgACdmAAMzMAAzMgADc2AAdmYAAmLAAGToAARJAADNIABZMAAJAAABKAA="]],
    5:[[52,11,213,29,"AAAAAAAAAAAAMGb9sef//oDQAAAAAAAAAAAAAAAAAAAAp+//z///3////9///ogAAAAAAAAAAAAAAAP3v//////+/////v///ufgAAAAAAAAAAAAH//f///7///3z///5///93//AAAAAAAAAAD///73///f//+ef///P///M///+AAAAAAAAf////O///5///gD///5///5v///jQAAAAAD/9///8iAAAAAAAAAAAAAAAAJ///4/yAAAAD//n/4ABtn/n///////9t/7SMAB/+P/4AAAC//8QAP/3//7//////9//+///f9AAz//8AAG7/8F///+///f//f///v/////3/v/4D//MAD7vwfv///7//7//7//////+//+/7//3B/zAD/8j/9//3/f/+v/+f/P/n//t//n/f/9/4czw/+H/////P8//2//z/5/8//9v/5/z//f/4B/n/3//+//t/3/+H/+f/P/n//j//X+f/z//4f+/j///z/+AwAAAAAAAAAAAAAAAAAH/+f//8f75////AAAAAAAAAAAAAAAAAAAAAAAAH//+R+2f//8AAAAAAAAAAAAAAAAAAAAAAAAAD//vjPH/f4AAAAAAAAAAAAAAAAAAAAAAAAAAB/7/H7//ccAAAAAAAAAAAAAAAAAAAAAAAAADh//84//weAAAAAAAAAAAAAAAAAAAAAAAAAAHjP/zn//PAAAAAAAAAAAAAAAAAAAAAAAAAAAOH/+d//zwAAAAAAAAAAAAAAAAAAAAAAAAAAAc//4P398AAAAAAAAAAAAAAAAAAAAAAAAAAAB5+fB8BfAAAAAAAAAAAAAAAAAAAAAAAAAAAAPoDwDgDwAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAIAGA8AAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAANPgAAAAAAAAAAAAAAAAAAAAAAAAAAAAPIAAAN4AAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAA="]],
  };
  const seatOverlays=new Map();
  function seatOverlay(level,w,h){
    if(seatOverlays.has(level))return seatOverlays.get(level);
    const layer=document.createElement("canvas");
    layer.width=w;layer.height=h;
    const ink=layer.getContext("2d");
    ink.fillStyle="#2e97a0";
    for(const [left,top,width,height,encoded] of stadiumSeatPatches[level]){
      const bits=atob(encoded);
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const bit=y*width+x;
        if(bits.charCodeAt(bit>>3)&(128>>(bit%8)))ink.fillRect(left+x,top+y,1,1);
      }
    }
    seatOverlays.set(level,layer);
    return layer;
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
  // Foot of each standard on the verge of the painted street, in island coordinates.
  const roadLights=[[761,536],[861,544],[751,591],[863,606],[743,639],[867,641],
    [597,533],[1007,567],[488,558],[1222,582],[736,344],[810,302]];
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
      if(i===1 && active.night)lampLight(c,x,y,width);
    }
  }
  function pickSquare(active,wx,wy){
    const items=active.squareItems;
    if(!items)return null;
    for(let i=items.length-1;i>=0;i--){
      const item=items[i];
      let dx=wx-item.x,dy=wy-item.y;
      if(item.id==="ovocny_strom" && active.treeAngle){
        const cos=Math.cos(active.treeAngle),sin=Math.sin(active.treeAngle);
        [dx,dy]=[cos*dx+sin*dy,-sin*dx+cos*dy];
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
    if(active.night && items.noc)squareLighting(c,window.MESTO_DATA.parts.fontana);
    prepareSquare(active,c);
    active.production=active.front.filter(f=>VYROBA_TOVARNI[f.id] && active.options.stages[f.id]===3)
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
    if(!active.options.items.tribuny || active.options.stages.STD<2)return;
    c.save();
    if(level===1){
      // At L1 the two benches are drawn by milestones(), with flat-ended planks.
      c.lineCap="butt";c.lineWidth=1.5;c.strokeStyle=active.night?"#386b77":"#36878d";
      for(const start of [.43,.51])for(let row=0;row<3;row++){
        const left=x+w*start,top=y+h*.27-row*2;
        c.beginPath();c.moveTo(left+row,top);c.lineTo(left+13-row,top);c.stroke();
      }
    }else{
      c.globalCompositeOperation="color";
      c.drawImage(seatOverlay(level,w,h),x,y);
    }
    c.restore();
  }
  function clipBehindRoofs(c,active,x,y,width,height){
    const left=Math.floor(x-width),right=Math.ceil(x+width);
    const top=Math.floor(y-height-2),bottom=Math.ceil(y+1);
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
    const tileImage=tile(items.kostym?13:12,items);
    const width=8.2*Math.max(.70,Math.min(1.15,.68+pose.y*.00065));
    const image=pose.wave==null?tileImage:wavingSprite(tileImage,pose.wave,items.kostym);
    return {image,width,scale:width/tileImage.width,w:tileImage.width,h:tileImage.height};
  }
  function hitPedestrian(active,pose,wx,wy,padding,object){
    if(!sheet || !active?.options || !pose)return false;
    const {image,scale,w,h}=pedestrianFrame(pose,active.options.items);
    const px=(wx-pose.x)*pose.facing/scale+w/2,py=(wy-pose.y)/scale+h;
    function visible(x,y){
      for(const wall of active.facades.values()){
        if(MestoChodza.behindRoof(wall,pose.y) && active.wallHit(wall,x,y))return false;
      }
      return true;
    }
    if(px>=0 && px<image.width && py>=0 && py<h &&
      image.getContext("2d").getImageData(Math.floor(px),Math.floor(py),1,1).data[3]>64 && visible(wx,wy))return true;
    // Padding only claims bare ground. A nearby house or decoration keeps its own target.
    if(object || Math.abs(wx-pose.x)>Math.max(w*scale/2,padding) ||
      Math.abs(wy-(pose.y-h*scale/2))>Math.max(h*scale/2,padding))return false;
    return [0.24,0.60,0.86].some(height=>visible(pose.x,pose.y-height*h*scale));
  }
  function pedestrian(c,pose,items,active){
    const {x,y,facing,stride,target}=pose;
    const {image,width,scale,w,h}=pedestrianFrame(pose,items);
    const phase=Math.sin(stride*.50);
    if(target){
      c.save();c.strokeStyle="#fff2c6";c.lineWidth=1.1;
      c.beginPath();c.ellipse(target[0],target[1],3.7,1.8,0,0,2*Math.PI);c.stroke();c.restore();
    }
    c.save();
    if(active.facades)clipBehindRoofs(c,active,x,y,Math.max(width,(image.width-w/2)*scale),h*scale);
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
  function draw(c,active,t,flare,reducedMotion,walker,harbourPhase=1,harbourStep){
    if(!sheet)return;
    const {items:m,stages,carUp}=active.options,night=active.night;
    const sway=Math.sin(t*.8),move=(Math.sin(t*.22)+1)/2;
    c.save();
    drawSeaMist(c,active.seaMist,reducedMotion ? 0 : t);
    for(let i=0;i<23;i++){const x=(i*349+39)%1650,y=842+i*13%88+Math.sin(t*.45+i)*2;
      stroke(c,[[x,y],[x+3,y+.6],[x+9+2*sway,y]],night?"rgba(126,195,212,.25)":"rgba(239,252,242,.48)",.85);}
    for(let i=0;i<5;i++){const x=400+i*39+move*58,y=138+i%3*8+2*Math.sin(t+i);stroke(c,[[x-3,y-1.6*sway],[x,y+.7],[x+3,y-1.6*sway]],"#4a5d61",.9);}
    fountainWater(c,window.MESTO_DATA.parts.fontana,reducedMotion?0:t,night);
    for(const {item:f,leaf} of active.trees || []){
      c.save();c.translate(f.x+f.w*.5,f.y+f.h*.72);c.rotate(.014*Math.sin(t*.66+f.x));c.drawImage(leaf,-f.w*.5,-leaf.height);c.restore();
    }
    active.harbour?.draw(c,harbourPhase,harbourStep);
    if(!harbourStep)active.boats?.(c,reducedMotion ? 0 : t);
    for(const line of active.production){
      const phase=reducedMotion ? 0.5 : (t*.24+line.x*.01)%1;
      c.save();
      c.globalAlpha=Math.min(1,phase*12,(1-phase)*12)*(night ? 0.77 : 1);
      c.drawImage(line.icon,line.x+line.travel*phase,line.y-5-phase,8,5.3);
      c.restore();
    }
    active.drawSmoke?.(c,reducedMotion ? 0 : t);
    active.treeAngle=reducedMotion ? 0 : sway*.017;
    for(const item of active.squareItems){
      c.save();c.translate(item.x,item.y);
      if(item.id==="ovocny_strom")c.rotate(active.treeAngle);
      c.drawImage(item.image,-item.width/2,-item.height,item.width,item.height);
      c.restore();
    }
    if(walker)pedestrian(c,walker,m,active);
    const stadium=active.pitch || [1390,374];
    if(stages.STD>=5){sprite(c,15,stadium[0],stadium[1]+9,6,m);if(m.maskot)sprite(c,14,stadium[0]+25,stadium[1]+19,10,m);}
    if(stages.GAR>=3)exhibit(c,426,357,25,stages.GAR,m);
    if(stages.TR>=5){const f=window.MESTO_DATA.parts["TR/"+active.levels.TR+"/body"];
      const step=t*(8+carUp*.54),pt=course.getPointAtLength(step%length),next=course.getPointAtLength((step+.5)%length);
      const level=active.levels.TR;const u=pt.x/100,v=pt.y/100;
      c.save();c.translate(f.x+f.w*(.03+u*.94),f.y+f.h*(level===5?.078+v*.82:.025+v*.95));c.scale(next.x<pt.x?-1:1,1);
      sprite(c,m.karoseria?11:10,0,2,14,m);c.restore();}
    if(m.balon)sprite(c,6,1080+70*move,157+6*Math.sin(t*.26),51,m);
    if(active.beach){
      const {image,left,top,width,height}=active.beach;
      c.drawImage(image,left,top,width,height);
    }
    if(m.lanovka)cableCar(c,reducedMotion ? .5 : move,night);
    if(flare>0 && m.ohnostroj)bursts(c,stadium[0]-25,stadium[1]-38,flare*.8);
    c.restore();
  }
  return {load,preview,draw,recolor,prepare,sprite,exhibit,bursts,product,pickSquare,hitPedestrian};
})();
