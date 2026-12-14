"use strict";

const MestoPristav = (() => {
  // World x, fixed upper beach, original waterline, approved harbour front and land gained.
  // Both the acquired sand and the later quay meet the sea along this same shore.
  const coast = [
    [984,692,771,771,0], [1031,699,779,779,12], [1060,698,787,781,20],
    [1126,697,803,776,27], [1225,699,823,767,32], [1306,703,806,760,28],
    [1380,710,778,753,17], [1450,717,758,747,8], [1473,727,752,752,0]
  ];
  const left=1000, top=625, width=480, height=235;
  const layers={quay:0,pier:1,base:2,boom:3,cable:4,ship:5,lines:6,
    cargoLeft:7,cargoRight:8,sail:9,nearBoat:10,farBoat:11,reflection:12,complete:13};

  function surface(w,h) {
    const c=document.createElement("canvas");
    c.width=w;c.height=h;
    return c;
  }
  function shapeCoast(scene,owned) {
    const source=surface(489,225);
    source.getContext("2d").drawImage(scene,984,684,489,225,0,0,489,225);
    const g=scene.getContext("2d"), end=909;
    for(let k=1;k<coast.length;k++){
      const a=coast[k-1],b=coast[k];
      for(let x=a[0];x<b[0];x++){
        const t=(x-a[0])/(b[0]-a[0]);
        const interp=i=>Math.round(a[i]+t*(b[i]-a[i]));
        const bank=interp(1),shore=interp(2);
        const now=interp(3)-(owned?0:interp(4));
        if(now===shore)continue;
        // Move the surf as a single painted strip: the foam retains its original thickness.
        const surf=10;
        g.drawImage(source,x-984,bank-684,1,shore-surf-bank,x,bank,1,now-surf-bank);
        g.drawImage(source,x-984,shore-surf-684,1,2*surf,x,now-surf,1,2*surf);
        g.drawImage(source,x-984,shore+surf-684,1,end-shore-surf,x,now+surf,1,end-now-surf);
      }
    }
  }

  const masks=new WeakMap();
  function layerContains(sheet,layer,x,y){
    x=Math.floor(x);y=Math.floor(y);
    if(x<0 || y<0 || x>=width || y>=height)return false;
    if(!masks.has(sheet))masks.set(sheet,new Map());
    const cache=masks.get(sheet);
    if(!cache.has(layer)){
      const ink=surface(width,height).getContext("2d");
      ink.drawImage(sheet,layer%2*width,Math.floor(layer/2)*height,width,height,0,0,width,height);
      cache.set(layer,MestoPobrezie.paintedMask("pristav",0,0,ink).mask);
    }
    const bit=y*width+x;
    return Boolean(cache.get(layer)[bit>>3] & (1<<(bit&7)));
  }

  // Retain the painted grain, waterline, reflection and alpha mask of the town atlas.
  function livery(sheet,model,night){
    const c=surface(width,height),g=c.getContext("2d");
    g.drawImage(sheet,width,2*height,width,height,0,0,width,height);
    const color=["","#098858","#2771df","#c63437","#f3ac10"][model];
    g.globalCompositeOperation="source-atop";
    const shade=g.createLinearGradient(0,128,0,175);
    shade.addColorStop(0,"#fff5ce");shade.addColorStop(.4,color);
    shade.addColorStop(.75,color);shade.addColorStop(1,"#342639");
    g.globalAlpha=night?.63:.9;g.fillStyle=shade;
    g.beginPath();g.moveTo(94,149);g.lineTo(189,151);g.lineTo(289,133);g.lineTo(287,151);
    g.lineTo(144,173);g.lineTo(105,170);g.fill();
    g.globalAlpha=night?.63:1;g.fillStyle=color;g.fillRect(259,95,13,14);
    g.strokeStyle=model===4?"#fff1a1":"#fff7dd";g.lineWidth=1.5;
    for(let i=0;i<model;i++){
      const x=120+7*i;
      g.beginPath();g.moveTo(x,154);g.lineTo(x+4,166);g.stroke();
    }
    for(let x=162;x<273;x+=14){
      g.fillStyle=night?"#ffdb8d":"#132f3f";g.beginPath();g.arc(x,161-(x-162)*.12,1.9,0,Math.PI*2);g.fill();
    }
    if(model===4){
      g.fillStyle="#fff6c1";g.font="bold 14px serif";g.fillText("★",141,166);
    }
    g.globalCompositeOperation="source-over";
    // Painted superstructures and boxed freight sit inside the existing quay footprint.
    function container(x,y,w,h,tint){
      g.fillStyle=tint;g.strokeStyle=night?"#241c2a":"#71442a";g.lineWidth=.85;
      g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h);
      g.fillStyle=night?"#ffe0944a":"#fff1cfa0";g.fillRect(x+1,y+1,w-2,2);
      for(let j=4;j<w-2;j+=4)g.fillRect(x+j,y+3,1,h-4);
    }
    g.save();g.transform(1,-.046,0,1,135,136);
    if(model===1||model===3){
      for(let i=0;i<4;i++)container(i*24,-5,23,14,["#3b9176","#ad4e37","#daa042","#517ba0"][i]);
      if(model===3)for(let i=0;i<3;i++)container(i*24+12,-19,23,14,["#c84126","#28747c","#dfa94b"][i]);
    }else{
      const gold=model===4,windows=night?"#fff1ab":"#16475e";
      for(let j=0;j<(gold?3:2);j++){
        const x=6+j*10,y=-5-j*10,w=82-j*10;
        g.fillStyle=gold?"#ffe187":"#fff7e2";g.fillRect(x,y,w,11);
        g.fillStyle=color;g.fillRect(x-1,y-2,w+2,3);
        g.fillStyle=windows;
        for(let i=4;i<w-3;i+=8)g.fillRect(x+i,y+3,5,4);
      }
      if(gold){
        g.fillStyle="#81542b";g.fillRect(50,-49,2,23);
        g.fillStyle="#f1b429";g.beginPath();g.moveTo(51,-49);g.lineTo(72,-43);g.lineTo(51,-37);g.fill();
      }
    }
    g.restore();
    return c;
  }
  function build(scene, sheet, progress, live, night, model=0) {
    const variant=progress===12 && model>0 && model<5 ? livery(sheet,model,night) : null;
    const tile=surface(width,height), ink=tile.getContext("2d");
    const maskLeft=coast[0][0], mask=surface(left+width-maskLeft,height), hit=mask.getContext("2d");
    hit.translate(left-maskLeft,0);
    hit.beginPath();
    for(const [x,,,shore,retreat] of coast)hit.lineTo(x-left,shore-retreat-top);
    for(const [x,,,shore] of coast.slice().reverse())hit.lineTo(x-left,shore-top);
    hit.closePath();hit.fill();
    function paint(g,layer,dx=0,dy=0) {
      g.drawImage(sheet,layer%2*width,Math.floor(layer/2)*height,width,height,dx,dy,width,height);
    }
    function part(layer,dx=0,dy=0) {
      paint(ink,layer,dx,dy);paint(hit,layer,dx,dy);
    }
    if(progress>0){
      paint(ink,layers.quay);
      // The stone wharf is selectable up to the waterline, never the surrounding water.
      hit.beginPath();
      for(const [x,y] of [[28,154],[38,112],[420,88],[450,91],[454,119],[78,158]])hit.lineTo(x,y);
      hit.closePath();hit.fill();
    }
    if(progress===2){
      ink.save();hit.save();
      for(const g of [ink,hit]){g.beginPath();g.rect(0,0,width,169);g.clip();}
      part(layers.pier);ink.restore();hit.restore();
    }
    if(progress>=3)part(layers.pier);
    if(progress>=4)part(layers.base);
    const berths=[[-85,44],[-54,29],[-25,14],[0,0]],pivot=[121,86];
    const eased=t=>t*t*(3-2*t);
    const boomAngle=t=>(1-eased(t))*.70;
    function shipPosition(step,t){
      const berth=Math.min(9,step)-6;
      const a=berths[berth-1],b=berths[berth],u=eased(t);
      return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
    }
    // The same transforms paint visible parts and determine the hit area at every stage.
    function equipment(g,step,t,maskOnly=false){
      if(step<5)return;
      g.save();g.translate(...pivot);g.rotate(step===5?boomAngle(t):0);
      paint(g,layers.boom,-pivot[0],-pivot[1]);g.restore();
      if(step>=6)paint(g,layers.cable);
      if(step<7)return;
      const [dx,dy]=shipPosition(step,t);
      if(!maskOnly){
        paint(g,layers.reflection,dx,dy);
        if(t>0 && t<1){
          g.save();g.translate(dx+99,dy+166);
          g.globalAlpha*=.56*Math.sin(Math.PI*t);
          g.strokeStyle=night?"#a5c7cc":"#f5efd6";g.lineWidth=1.2;
          for(let i=0;i<3;i++){
            g.beginPath();g.moveTo(-i*6,2+i);
            g.quadraticCurveTo(-10-i*7,4+i,-16-i*9,8+i*2);g.stroke();
          }
          g.restore();
        }
      }
      paint(g,layers.ship,dx,dy);
      if(step>=9){
        g.save();g.globalAlpha*=Math.max(0,(t-.84)/.16);paint(g,layers.lines);g.restore();
      }
      if(step>=10)paint(g,layers.cargoLeft);
      if(step>=11)paint(g,layers.cargoRight);
      if(step===12 && !maskOnly){
        paint(g,layers.complete);
        if(variant)g.drawImage(variant,dx,dy);
      }
    }
    let harbour=null;
    if(live && progress>=5){
      const resting=surface(width,height),restMask=surface(width,height);
      equipment(resting.getContext("2d"),progress,1);
      equipment(restMask.getContext("2d"),progress,1,true);
      if(variant)restMask.getContext("2d").drawImage(variant,0,0);
      if(progress===12)moorings(restMask.getContext("2d"),0);
      const bits=MestoPobrezie.paintedMask("pristav",0,0,restMask.getContext("2d")).mask;
      harbour={
        draw(g,phase,step){
          g.save();g.translate(left,top);
          if(step)equipment(g,step,phase);
          else g.drawImage(resting,0,0);
          g.restore();
        },
        hit(x,y,phase,step){
          const px=x-left,py=y-top;
          if(px<0 || py<0 || px>=width || py>=height)return false;
          if(!step){
            const bit=Math.floor(py)*width+Math.floor(px);
            return Boolean(bits[bit>>3] & (1<<(bit&7)));
          }
          const a=step===5?-boomAngle(phase):0,vx=px-pivot[0],vy=py-pivot[1];
          if(layerContains(sheet,layers.boom,pivot[0]+vx*Math.cos(a)-vy*Math.sin(a),pivot[1]+vx*Math.sin(a)+vy*Math.cos(a)))return true;
          if(step<7)return false;
          const [dx,dy]=shipPosition(step,phase);
          return layerContains(sheet,layers.cable,px,py) || layerContains(sheet,layers.ship,px-dx,py-dy) ||
            (step===9 && phase>.9 && layerContains(sheet,layers.lines,px,py));
        }
      };
    }else{
      equipment(ink,progress,1);equipment(hit,progress,1,true);
    }

    // Post, cleat and centre of buoyancy are measured in the original tile.
    // The mask and still image use the painted positions, without reflections.
    function moorings(g,t,floating=false) {
      const vessels=[
        [layers.sail,340,134,350,140,385,158,0],
        [layers.nearBoat,360,182,380,184,402,196,1.9],
        [layers.farBoat,350,156,419,169,441,181,3.6]
      ];
      for(const [layer,px,py,bx,by,cx,cy,phase] of vessels){
        const sail=layer===layers.sail;
        const swell=t*1.57-phase*.72,chop=t*2.39+phase;
        const dx=floating ? .65*Math.sin(swell-.6)+.28*Math.cos(chop) : 0;
        const dy=floating ? (sail?1.12:1.4)*Math.sin(swell)+.38*Math.sin(chop) : 0;
        const angle=floating ? (sail ? .019 : .036)*(Math.cos(swell)+.37*Math.cos(chop)) : 0;
        const cos=Math.cos(angle),sin=Math.sin(angle);
        const x=cx+dx+cos*(bx-cx)-sin*(by-cy),y=cy+dy+sin*(bx-cx)+cos*(by-cy);
        g.beginPath();g.moveTo(px,py);
        g.quadraticCurveTo((px+x)/2,(py+y)/2+3-dx*.65,x,y);
        g.lineWidth=.85;g.strokeStyle=night?"#958d75":"#a7844c";g.stroke();
        g.save();
        if(floating){
          g.translate(cx+dx,cy+dy);g.rotate(angle);g.translate(-cx,-cy);
          // Discontinuous reflected hull colour directly below each keel.
          const span=sail?31:18;
          for(let j=0;j<7;j++){
            const u=j/3-1,wave=Math.sin(chop*.8+j*1.9);
            const sx=cx+u*span+wave*1.4,sy=cy+1+(sail?9:6.5)*u-5.8*u*u;
            const r=(sail?5.8:3.7)+wave*1.1;
            g.fillStyle=night?"rgba(9,34,60,.38)":"rgba(22,83,87,.32)";
            g.beginPath();g.ellipse(sx,sy+1.1,r*1.48,2.1,.22,0,Math.PI*2);g.fill();
            const opacity=g.globalAlpha;g.globalAlpha*=.74+.26*wave;
            g.fillStyle=night?"rgba(153,205,225,.36)":"rgba(255,235,174,.60)";
            g.beginPath();g.ellipse(sx+wave*1.55,sy+3.45+wave,r*(.83+.34*wave),.69,.035,0,Math.PI*2);g.fill();
            g.globalAlpha=opacity;
          }
        }
        paint(g,layer);
        g.restore();
      }
    }
    const boats=progress===12?(g,t)=>{g.save();g.translate(left,top);moorings(g,t,true);g.restore();}:null;
    if(boats && !live){moorings(hit,0);moorings(ink,0);}
    scene.getContext("2d").drawImage(tile,left,top);
    return {region:MestoPobrezie.paintedMask("pristav",maskLeft,top,hit),boats,harbour};
  }
  return {shapeCoast,build};
})();
