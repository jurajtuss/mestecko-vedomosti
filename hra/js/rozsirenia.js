"use strict";

const MestoPobrezie = (() => {
  function paintedMask(id,left,top,ink,minimumAlpha=64){
    const {width,height}=ink.canvas,pixels=ink.getImageData(0,0,width,height).data;
    const mask=new Uint8Array(Math.ceil(width*height/8));
    for(let i=0;i<width*height;i++)if(pixels[4*i+3]>=minimumAlpha)mask[i>>3]|=1<<(i&7);
    return {id,left,top,width,height,mask};
  }
  function compose(scene,growth,light,atlas,live=false){
    const harbour=growth.land.find(plot=>plot.id==="pristav");
    const industrial=growth.land.find(plot=>plot.id==="breh");
    const circuit=growth.land.find(plot=>plot.id==="okruh");
    const training=growth.land.find(plot=>plot.id==="trening");
    const night=light==="noc", regions=[];
    let boats=null,harbourAnimation=null;
    if(training)regions.push(MestoTreningoveCentrum.build(scene,training.progress,night));
    else MestoTreningoveCentrum.retreat(scene);
    if(circuit)regions.push(MestoTestovaciOkruh.build(scene,circuit.progress,night));
    else MestoTestovaciOkruh.retreat(scene,night);
    if(industrial)regions.push(MestoPriemyselnyBreh.build(scene,industrial.progress,atlas("breh"),night));
    else MestoPriemyselnyBreh.retreat(scene);
    MestoPristav.shapeCoast(scene,!!harbour);
    if(harbour){
      const port=MestoPristav.build(scene,atlas("pristav"),harbour.progress,live,night,growth.ship);
      regions.push(port.region);boats=port.boats;harbourAnimation=port.harbour;
    }
    return {scene,regions,boats,harbour:harbourAnimation};
  }
  function milestones(g,item,level,stage,night) {
    if(level!==1 || !stage)return;
    const {id,x,y,w,h}=item;
    const ink=night?"#555664":"#786950", cream=night?"#9aa7a1":"#eee2bd", gold=night?"#ead48c":"#d5a45f";
    g.save();g.translate(x,y);
    const line=(x1,y1,x2,y2,color,width)=>{
      g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
    };
    const lamp=(px,py)=>{
      line(px,py-6,px,py,ink,1.2);g.fillStyle=gold;g.fillRect(px-1.5,py-7,3,2);
    };
    const stand=(px,py)=>{
      for(let j=0;j<3;j++)line(px+j,py-j*2,px+13-j,py-j*2,cream,1.7);
      line(px+2,py+1,px+12,py+1,ink,1.4);
    };
    const flag=(px,py)=>{
      line(px,py-8,px,py,ink,1);g.fillStyle=gold;g.beginPath();g.moveTo(px,py-8);g.lineTo(px+5,py-7);g.lineTo(px,py-5);g.fill();
    };
    if(id==="TR"){
      if(stage>=2)for(let j=0;j<7;j++)line(w*.28+j*3,h*.91+j*.13,w*.28+j*3+2,h*.91+j*.13,j%2?cream:gold,1.4);
      if(stage>=3)stand(w*.52,h*.37);
      if(stage>=4){const a=w*.53,b=h*.63;line(a,b,a,b-6,ink,1.4);line(a+9,b-4,a+9,b-10,ink,1.4);line(a,b-6,a+9,b-10,cream,2);}
      if(stage>=5){flag(w*.46,h*.42);lamp(w*.56,h*.46);}
      if(stage>=6)stand(w*.64,h*.34);
      if(stage>=7)for(let j=0;j<6;j++)lamp(w*(.34+j*.065),h*.22);
      if(stage>=8)for(let j=0;j<27;j++){g.fillStyle=[gold,cream,ink][j%3];g.fillRect(w*.54+(j%9)*1.45,h*.37-Math.floor(j/9)*1.5,1.1,1.1);}
      if(stage>=9)for(let j=0;j<3;j++){g.fillStyle=ink;g.fillRect(w*.60+j*5,h*.72,4,4);g.fillStyle=cream;g.fillRect(w*.60+j*5,h*.72,4,1);}
      if(stage>=10){g.fillStyle=ink;g.fillRect(w*.65,h*.41,11,7);g.fillStyle=gold;g.fillRect(w*.65+1,h*.41+1,9,4);}
    }else if(id==="STD"){
      if(stage>=2){stand(w*.43,h*.27);stand(w*.51,h*.27);}
      if(stage>=3)for(const px of [.25,.72])for(const py of [.44,.71])lamp(w*px,h*py);
      if(stage>=4){g.fillStyle=ink;g.fillRect(w*.56,h*.22,13,7);g.fillStyle=gold;g.fillRect(w*.56+2,h*.22+2,9,2);}
      if(stage>=5){flag(w*.19,h*.68);flag(w*.84,h*.65);g.fillStyle=cream;g.fillRect(w*.65,h*.82,9,3);}
    }else if(/^F[1-4]$/.test(id)){
      if(stage>=2){g.fillStyle=ink;g.fillRect(w*.67,h*.70,4,3);g.fillStyle=cream;g.fillRect(w*.68,h*.69,3,1);}
      if(stage>=3){g.fillStyle=gold;g.fillRect(w*.74,h*.74,3,2);g.fillRect(w*.79,h*.73,3,2);}
    }
    g.restore();
  }
  return {compose,milestones,paintedMask};
})();
