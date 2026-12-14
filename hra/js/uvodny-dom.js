"use strict";

// Coordinates relative to the doorstep of the painted 06-pilot sprite.
// The entrance, window bays and flat cornice meet the original L1 drawing.
const MestoUvodnyDom = (() => {
  const size=6, width=98, height=56;
  function paint(step,night){
    const sheet=document.createElement("canvas");
    sheet.width=width*size;sheet.height=height*size;
    const c=sheet.getContext("2d");
    c.scale(size,size);c.translate(49,46);
    c.lineJoin="round";c.lineCap="round";
    let seed=381;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function ramp(y,h,a,b){
      const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;
    }
    function box(x,y,w,h,fill){
      c.fillStyle=fill;c.fillRect(x,y,w,h);
    }
    function path(coords,fill,stroke,l=.3){
      c.beginPath();c.moveTo(coords[0],coords[1]);
      for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
      if(fill){c.closePath();c.fillStyle=fill;c.fill();}
      if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke();}
    }
    function oval(x,y,rx,ry,col){
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();
    }
    function beam(x,y,b,z,w=1){
      path([x+.12,y+.32,b+.12,z+.32],null,"#5a331e",w+.22);
      path([x,y,b,z],null,ramp(Math.min(y,z),Math.abs(y-z)+1,"#e8aa58","#b27a3c"),w);
      path([x-.12,y-.24,b-.12,z-.24],null,"#ffe6a1",w*.22);
    }
    // Sun-warmed soil, stones and the lines used to set out the footprint.
    oval(1,-2,47,10,"#5637154a");
    path([-45,2,-40,-10,36,-11,45,-4,43,3,7,5,-25,4],ramp(-11,16,"#9f6936","#dba35d"),"#926534");
    for(let i=0;i<345;i++){
      const a=random()*6.283,r=Math.sqrt(random());
      oval(42*r*Math.cos(a),-3.1+7*r*Math.sin(a),.16+random()*.64,.1+random()*.21,
        ["#e6b778","#995c32","#bd823e","#f4ce90","#906239"][i%5]);
    }
    if(step<2){
      path([-37,-.3,-32,-9,32,-9,37,-.3],step?"#735036":"#966036","#694022",.65);
      path([-33,-1,-29,-7,29,-7,33,-1],"#bf894a");
      for(const x of [-36,36,-31,31]){
        const y=Math.abs(x)===36?0:-9;
        beam(x,y,x,y-5,.92);
        path([x,y-5,x+3.6,y-4.1,x,y-3.1],"#d74624","#a83825",.17);
      }
      path([-36,-3,-31,-12,31,-12,36,-3,-36,-3],null,"#fff4c8",.34);
      if(!step){
        // Survey board and its little roof sketch.
        beam(0,-2,0,-15,1.8);
        box(-8,-18,16,10,"#74431e");box(-7.6,-17.8,15.2,9.1,"#e9b46b");
        box(-6.7,-17.1,13.4,7.6,"#327386");
        path([-5,-10.7,-5,-15.1,5,-15.1,5,-10.7,-5,-10.7,-5,-15.1,-3.9,-16.1,4.2,-16.1,5,-15.1],null,"#fff6d0",.4);
        box(-1,-13.7,2,3,"#fff6d0");box(-4,-13.5,1.8,1.5,"#fff6d0");box(2.2,-13.5,1.8,1.5,"#fff6d0");
      }
    }
    if(step>0){
      const y=step===1?-1.8:-3.1;
      path([-37,y,-32,y-8,32,y-8,37,y],step===1?"#e8cd9e":"#ebd0ab","#836044",.35);
      if(step===1){
        path([-32,y-1.6,-29,y-6,29,y-6,32,y-1.6],"#8e653e","#826044");
        path([-29,y-2.1,-27,y-5,27,y-5,29,y-2.1],"#bc8549");
      }
      box(-37,y,74,-y+.6,ramp(y,1-y,"#bea887","#977353"));
      for(let x=-37;x<37;x+=7)box(x,y,.23,.5-y,"#795538");
      box(-37,y,74,.38,"#ffdfaf");
    }
    // Use staggered courses of varying brick lengths, with a reveal in each opening.
    const windows=[-21.7,21.7];
    function courses(left,right,base,rows,back){
      const palette=back?["#9d5735","#ac6540","#a76442","#914e30"]:["#cf6335","#e4864d","#cf7140","#e99658","#bd5634","#db6a37","#e07842"];
      for(let row=0;row<rows;row++){
        const y=base-(row+1)*2.12;
        box(left,y,right-left,2.15,back?"#cf9469":"#f2bd87");
        for(let x=left-(row%2)*2.6;x<right;){
          const end=x+4.9+random()*1.7,a=Math.max(left,x),b=Math.min(right,end)-.19;x=end;
          if(b<=a)continue;
          box(a,y+.14,b-a,1.91,palette[Math.floor(random()*palette.length)]);
          box(a,y+.16,b-a,.24,"#fff2b758");box(a,y+1.81,b-a,.24,"#682a173b");
          if(b-a>1.3)box(a+.4,y+.56,(b-a)*.44,.15,"#ffdcac51");
        }
      }
    }
    if(step>=3){
      const n=[0,0,0,2,4,7,11,11,11,11][step],top=-3.1-n*2.12;
      if(step<8){
        courses(-32,32,-10.8,Math.min(n,10),true);
        path([-36.5,-3,-32,-10.8,-32,top-7.7,-36.5,top],"#905131");
        path([36.5,-3,32,-10.8,32,top-7.7,36.5,top],"#754127");
        path([-35.8,top,-31.8,top-7.7,31.8,top-7.7,35.8,top],null,"#f1ae72",1.3);
        box(-30,top-6,60,Math.min(5,n*1.35),"#522e214f");
      }
      // Deeply set door and windows. Clip only the brick face, never the plot.
      const holes=[[-7,-23,14,21],...windows.map(x=>[x-5.8,-22,11.6,13.8])];
      c.save();c.beginPath();c.rect(-37,top,74,-top);
      for(const [x,y,w,h] of holes)c.rect(x,y,w,h);
      c.clip("evenodd");c.beginPath();c.rect(-37,top,74,-top);c.clip();
      courses(-36.5,36.5,-3.1,n,false);
      if(step===9){
        box(-36.5,top,73,23.5,ramp(top,24,"#edb974","#ffe1a4"));
        for(let i=0;i<210;i++)oval(-36+72*random(),top+22*random(),random()*.62,.14,"#a45a2422");
        for(let j=0;j<5;j++)for(const x of [-36.5,33.3])box(x,top+j*4.7,3.2,4.55,"#e7b071");
      }
      c.restore();
      for(const [x,y,w,h] of holes){
        const sill=y+h,open=Math.max(y,top);
        if(open<sill){
          box(x,open,w,sill-open,ramp(open,sill-open,"#3d2924","#745138"));
          box(x,open,1.2,sill-open,"#a46838");box(x+w-.8,open,.8,sill-open,"#563524");
          if(h<20){
            box(x-.8,sill,w+1.6,1.02,"#8a5234");box(x-1,sill-.38,w+2,.84,"#fde0a5");
          }
          if(step>=6){
            beam(x-.8,y-.6,x+w+.8,y-.6,1.65);
            if(step>=8 && h<20){
              box(x+.65,y+.3,w-1.3,h-.72,ramp(y,h,"#184450","#68a8a6"));
              for(const offset of [4.6,8.8])box(x+.5,y+offset,w-1,.57,"#664627");
              box(x+w/2-.35,y,.7,h,"#67401c");
              box(x+.94,y+.75,.32,h-1.5,"#cee7b888");
            }
            if(step===9 && h>20){
              box(x+.85,y+.45,w-1.7,h-.3,ramp(y,h,"#86451d","#bf752f"));
              for(const cx of [x+1.75,x+7.6]){
                box(cx,y+1.65,4.5,8.3,"#794421");box(cx+.35,y+2,3.8,7.6,"#36696b");
                box(cx,y+5.4,4.5,.6,"#9d5a26");box(cx,y+11.7,4.4,7,"#8c481e");
                box(cx+.42,y+12.1,3.6,6.45,"#ac6024");
              }
              box(x+6.72,y,.56,h,"#67341c");oval(x+8,y+10.95,.58,.67,"#ffe174");
            }
          }
        }
      }
      if(step<6){
        for(const [a,b] of (n<=2?[[-36.5,-7],[7,36.5]]:[[-36.5,-27.5],[-15.9,-7],[7,15.9],[27.5,36.5]])){
          path([a,top,a+.52,top-1.38,b-.38,top-1.38,b,top],"#ffbf77");
        }
      }
      if(step===7){
        beam(-32,-33,32,-33,1.8);
        for(let x=-36;x<=36;x+=6)beam(x*.87,-33,x,-26.35,1.58);
        beam(-38,-26.35,38,-26.35,1.64);
      }
      if(step>=8){
        const edge=step===8?"#be8251":"#edbd80";
        path([-39,-29,-34,-34,34,-34,39,-29],"#f9d398","#895635",.36);
        path([-34,-30,-32,-32.8,32,-32.8,34,-30],"#a67352");
        box(-39,-29,78,3,ramp(-29,3,edge,"#ae7343"));box(-39,-29.4,78,.7,"#ffedbc");
        box(-36.5,-26,73,2,ramp(-26,2,"#632b146b","#753e1600"));
        if(step===9)box(-37,-26.9,74,.78,"#ffe4a3");
      }
    }
    // Small mobile scaffolds, loose materials and a ladder follow the work.
    if(step>=4 && step<=8){
      const h=step>5?25:step===5?17:11;
      for(const x of [23,37]){
        box(x-.7,1,1.7,1.1,"#714126");beam(x,1,x,-h-3,1.05);
      }
      for(let y=-h;y<-1;y+=10){
        beam(23,y+1,37,Math.min(.2,y+10),.56);beam(37,y+1,23,Math.min(.2,y+10),.56);
        beam(21.3,y,39,y,1.12);
        for(const x of [23,37])oval(x,y,.45,.45,"#473124");
      }
      if(step>=5){
        for(const x of [9,14])beam(x,1,x+6,-h-1,1.03);
        for(let i=1;i<h;i+=3.1)beam(9+6*i/h,1-i,14+6*i/h,1-i,.48);
      }
    }
    if(step<9){
      for(let j=0;j<(step<4?3:2);j++){
        for(let i=0;i<3-j;i++){
          const x=-39+i*5+2.35*j,y=3-j*2.42;
          path([x,y-2,x+1,y-3,x+5.6,y-3,x+4.7,y-2],"#ffa064");
          box(x,y-2,4.7,2,"#ae4023");box(x,y-2,4.7,.58,"#e66c34");
          path([x+4.7,y-2,x+5.6,y-3,x+5.6,y-1,x+4.7,y],"#713622");
        }
      }
    }
    if(step<4){
      for(let j=0;j<3;j++)beam(20-j*.6,2-j*1.5,39-j*.6,1-j*1.5,1.5);
      beam(16,-2,19,-13,.8);
      path([13,-4,18,-3,17,.4,14,.6,12.5,-1],"#637676","#423e34",.4);
      path([18.35,-11.8,17.4,-14,21,-13.1,19,-11.45],null,"#8b4c23",.93);
    }
    if(step===9){
      for(const x of [-33,-25]){
        box(x,-4,5.5,5.6,"#336779");oval(x+2.75,1.5,2.75,.71,"#194153");
        oval(x+2.75,-4,2.9,1,"#fff4cc");beam(x+2,-4,x-1.2,-9,.73);
      }
    }
    if(night){
      c.globalCompositeOperation="source-atop";
      box(-49,-46,98,56,"#192e60a1");
      c.globalCompositeOperation="source-over";
      const lamp=c.createRadialGradient(-20,-2,0,-20,-2,15);
      lamp.addColorStop(0,"#ffcf6d96");lamp.addColorStop(1,"#ffb74200");
      box(-35,-17,30,26,lamp);box(-21.7,-3.9,3.4,5,"#5a3e26");
      box(-21.1,-3.4,2.2,3.8,"#ffed96");oval(-20,-4,1.8,.85,"#a95725");
    }
    return sheet;
  }
  function draw(c,sheet,x,y){
    c.drawImage(sheet,x-49,y-46,width,height);
  }
  // One short burst on the already running map clock. Never modify the save.
  function celebrate(c,t,x,y){
    const f=t/1.85;
    if(f<0 || f>=1)return;
    c.save();c.translate(x,y);
    for(let i=0;i<44;i++){
      const a=i*2.4,speed=19+i%7*4,dt=f-(i%5)*.032;
      if(dt<=0)continue;
      c.save();c.globalAlpha=Math.min(1,dt*11,(1-f)*4);
      c.translate(Math.sin(a)*(22+speed*dt),-25-(55+speed)*dt+92*dt*dt+Math.cos(a)*7);
      c.rotate(a+dt*(6+i%9));c.scale(.7+.3*Math.cos(a+dt*13),1);
      const color=["#f3a229","#2ca794","#f06d4d","#ffdf60","#fdfff1"][i%5];
      if(i%4){
        c.fillStyle=color;c.fillRect(-.85,-1.85,1.7,3.7);
      }else{
        c.beginPath();
        for(let j=0;j<10;j++){const r=j%2?1.35:3.1;c.lineTo(r*Math.cos(.628*j),r*Math.sin(.628*j));}
        c.closePath();c.fillStyle=color;c.fill();c.strokeStyle="#fff6c1";c.lineWidth=.5;c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
  return {paint,draw,celebrate};
})();
