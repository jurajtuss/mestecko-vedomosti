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

  function build(scene, sheet, progress, live, night) {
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
    if(progress>=5)part(layers.boom);
    if(progress>=6)part(layers.cable);
    if(progress>=7){
      // The incoming coaster moves across open water, then comes alongside the quay.
      const dx=progress===7?-54:progress===8?-25:0;
      const dy=progress===7?29:progress===8?14:0;
      paint(ink,layers.reflection,dx,dy);
      part(layers.ship,dx,dy);
    }
    if(progress>=9)part(layers.lines);
    if(progress>=10)part(layers.cargoLeft);
    if(progress>=11)part(layers.cargoRight);
    if(progress===12)paint(ink,layers.complete);

    // All three painted hulls use the same resting positions for drawing and picking.
    // Each rope starts at its fixed post; its other end follows only its own boat.
    function moorings(g,t) {
      const vessels=[
        [layers.sail,340,134,350,140,0],
        [layers.nearBoat,360,182,380,184,1.9],
        [layers.farBoat,350,156,419,169,3.6]
      ];
      for(const [layer,px,py,bx,by,phase] of vessels){
        const dx=.65*(Math.sin(t*.6+phase)-Math.sin(phase));
        const dy=.45*(Math.sin(t*.83+phase)-Math.sin(phase));
        g.beginPath();g.moveTo(px,py);
        g.quadraticCurveTo((px+bx+dx)/2,(py+by+dy)/2+3,bx+dx,by+dy);
        g.lineWidth=.85;g.strokeStyle=night?"#958d75":"#a7844c";g.stroke();
        paint(g,layer,dx,dy);
      }
    }
    const boats=progress===12?(g,t)=>{g.save();g.translate(left,top);moorings(g,t);g.restore();}:null;
    if(boats){moorings(hit,0);if(!live)moorings(ink,0);}
    scene.getContext("2d").drawImage(tile,left,top);
    return {region:MestoPobrezie.paintedMask("pristav",maskLeft,top,hit),boats};
  }
  return {shapeCoast,build};
})();
