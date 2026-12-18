"use strict";

const MestoTestovaciOkruh = (() => {
  const parcel = [[77.7,260.65],[77.9,258.8],[79.8,255.6],[81.6,251.5],[82.5,249.7],
    [84.6,247.4],[86.4,245.1],[87.4,243.2],[100.6,246.8],[104,248.5],[119,249.4],
    [143,247.5],[172,245.4],[195.3,245.1],[211,245.9],[220.5,249.1],[222.1,253.9],
    [217.7,258.1],[207.1,261],[185,262.7],[161,265.7],[140.5,268.5],[128.7,269.2],
    [122.3,267.2],[120.1,263.8],[114,260.4],[101.8,258.5],[91,259.3],[84.1,259.7],[80.2,260.9]];
  // On the original day and night plates, the pine is on the near lip of the cove.
  // x, far rim, near rim, exposed height of the far rock face in the unowned scene.
  const cove = [[56,248.5,255.6,0],[66,248.8,256.0,0],[74,248.1,258.0,0],[78,248.4,260.2,0],[84,246.5,259.5,2.5],
    [90,244.8,258.8,3.6],[102,248.3,258.1,2.8],[115,249.8,259.2,2.5],
    [127,249.1,262.4,2.6],[140,248.4,264.7,2.8],[151,246.8,263.5,2.3],
    [163,246.1,261.5,2.1],[175,246,259.2,2.4],[187,246.6,257.6,2.1],
    [198,248,255.9,1.9],[206,249.6,254,1.4],[211,251.3,252.4,.6]];
  const inletPaint=new Map();
  function paintInlet(scene,night,left,top,width,height) {
    const sample=document.createElement("canvas");
    sample.width=120;sample.height=65;
    sample.getContext("2d").drawImage(scene,0,211,120,65,0,0,120,65);
    const patch=document.createElement("canvas");
    const scale=4;
    patch.width=width*scale;patch.height=height*scale;
    const p=patch.getContext("2d");p.scale(scale,scale);
    for(let i=1;i<cove.length;i++){
      const a=cove[i-1],b=cove[i];
      for(let x=a[0];x<b[0];x++){
        const t=(x-a[0])/(b[0]-a[0]);
        const at=j=>a[j]+t*(b[j]-a[j]);
        // Four samples per map pixel keep the thin shoreline antialiased at high zoom.
        for(let sub=0;sub<scale;sub++){
          const u=sub/scale,drift=u/(b[0]-a[0]);
          const rim=at(1)+drift*(b[1]-a[1]),near=at(2)+drift*(b[2]-a[2]);
          const depth=at(3)+drift*(b[3]-a[3]),water=rim+depth;
          const seaX=6+Math.abs((x+u-left+23)%54-27);
          const dx=x+u-left,w=1/scale;
          p.globalAlpha=Math.min(1,(x-left+u)/14);
          p.drawImage(sample,seaX,water-211,w,near-water,dx,water-top,w,near-water);
          if(depth>.03){
            const rockX=92+Math.abs((x+u+9)%24-12);
            p.drawImage(sample,rockX,36,w,10,dx,rim-top,w,depth+.12);
          }
          // The recess darkens toward the head of the inlet; the original paint supplies the waves.
          const shade=p.createLinearGradient(0,water-top,0,near-top);
          shade.addColorStop(0,night?"rgba(10,24,35,.52)":"rgba(62,77,66,.47)");
          shade.addColorStop(.42,night?"rgba(14,32,47,.14)":"rgba(46,91,88,.23)");
          shade.addColorStop(1,night?"rgba(20,32,36,.40)":"rgba(52,79,61,.40)");
          p.fillStyle=shade;p.fillRect(dx,water-top,w,near-water);
        }
      }
    }
    return patch;
  }
  function retreat(scene,night) {
    const left=cove[0][0],top=241,width=cove[cove.length-1][0]-left+1,height=26;
    // Both source swatches lie outside building layers. Reuse each light's patch across map redraws.
    if(!inletPaint.has(night))inletPaint.set(night,paintInlet(scene,night,left,top,width,height));
    scene.getContext("2d").drawImage(inletPaint.get(night),left,top,width,height);
  }

  const loopSegments = [
    [175.5,249.8,147.7,253.5,133,257.5], [121,260.7,123.3,265.1,138,264.2],
    [156.2,263.3,178.2,258.2,195,258.9], [210.7,259.7,217.9,255.7,213.4,252.3],
    [210.3,249.4,204.5,249.7,197,250]
  ];
  const accessSegments = [
    [293.6,251.8,275.5,249.1,262.8,247.8],[252.9,246.8,241.9,248,233.2,249.8],
    [224.9,251.7,220.7,253.4,215,254]
  ];
  function curve(start,segments,closed=false){
    const path=new Path2D();path.moveTo(...start);
    for(const segment of segments)path.bezierCurveTo(...segment);
    if(closed)path.closePath();
    return path;
  }
  const loopStart=[197,250],accessStart=[306.5,254.4];
  const loop=curve(loopStart,loopSegments,true);
  const access=curve(accessStart,accessSegments);
  const cones=[[142.2,263.5],[152.7,263.4],[164,260.2],[175.5,260.6]];
  const sensors=[[192.1,256.15],[192.7,261.6]];
  function build(scene,step,night,detail=0) {
    const left=74,top=238;
    const tile=document.createElement("canvas");
    tile.width=237*(detail||1);tile.height=35*(detail||1);
    const g=tile.getContext("2d");if(detail)g.scale(detail,detail);g.translate(-left,-top);
    g.lineJoin="round";g.lineCap="round";
    const soil=night?"#50534c":"#9c8966",gravel=night?"#68747b":"#c0af8d";
    const edge=night?"#858e96":"#d6c5a1",surface=night?"#354352":"#686963";
    const asphalt=night?"#35404c":"#565a57",paint=night?"#b5b9ad":"#dfd8bc";
    const iron=night?"#677a86":"#5c6463",orange=night?"#d48d49":"#d7823e";
    function stroke(path,color,width){g.strokeStyle=color;g.lineWidth=width;g.stroke(path);}
    function line(x1,y1,x2,y2,color,width){
      g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    function peg(x,y){line(x,y,x,y-1.6,iron,.65);line(x,y-1.6,x+.9,y-1.5,orange,.65);}
    if(step===1){
      for(const [x,y] of [[301,254],[278,250.3],[252,247.2],[228,252],[215,255]])peg(x,y);
    }
    if(step>=2)stroke(access,step===2?soil:gravel,step===2?2.2:3);
    if(detail && step>=2){
      const road=g.createLinearGradient(298,253,309,255);
      road.addColorStop(0,step<4?gravel:surface);road.addColorStop(1,night?"#877763":"#cfaf78");
      g.lineWidth=step<4?2.45:2.1;g.strokeStyle=road;
      g.beginPath();g.moveTo(298,252.65);g.lineTo(308.55,254.82);g.stroke();
    }
    if(detail && step>=2){
      g.save();g.globalCompositeOperation="destination-out";
      const fade=g.createLinearGradient(298,253,309,255);
      fade.addColorStop(0,"#0000");fade.addColorStop(.85,"#000");fade.addColorStop(1,"#000");
      g.fillStyle=fade;g.fillRect(297,248,14,13);g.restore()
    }
    if(step>=3)stroke(loop,soil,5.5);
    if(step>=4){
      stroke(access,surface,2);
      stroke(loop,gravel,4.7);
    }
    if(step>=5) {
      // Paving advances round the registered loop, leaving the base visible ahead.
      const paved=step===5?curve(loopStart,loopSegments.slice(0,2))
        :step===6?curve(loopStart,loopSegments.slice(0,3)):loop;
      stroke(paved,edge,5.2);stroke(paved,asphalt,4.2);
    }
    if(step>=8){
      g.save();g.setLineDash([2.5,5.5]);
      stroke(loop,paint,.48);g.restore();
    }
    if(step>=9){
      const count=step===9?2:cones.length;
      for(const [x,y] of cones.slice(0,count)){
        line(x-.7,y+.25,x+1.1,y+.62,night?"#283645":"#656257",.75);
        g.fillStyle=orange;g.beginPath();g.moveTo(x-.85,y);g.lineTo(x+.02,y-2.25);
        g.lineTo(x+.9,y);g.closePath();g.fill();line(x-.28,y-.83,x+.37,y-.83,paint,.48);
      }
    }
    if(step>=11){
      line(192.15,257.05,192.62,260.93,paint,1.45);
      for(let i=0;i<4;i++)line(192+(i%2)*.60,257.3+i*.92,192.05+(i%2)*.60,257.72+i*.92,asphalt,.55);
    }
    if(step===12){
      for(const [x,y] of sensors){
        line(x-.6,y+.15,x+.65,y+.28,iron,.77);
        line(x,y,x,y-2,iron,.85);
        g.fillStyle=night?"#d4ba79":"#ddbc70";g.fillRect(x-.60,y-2.35,1.3,.86);
      }
    }
    if(detail)return {image:tile,left,top,width:tile.width/detail,height:tile.height/detail};
    scene.getContext("2d").drawImage(tile,left,top);
    // The hit surface includes the meadow and only the visible extent of the driveway.
    g.beginPath();g.moveTo(...parcel[0]);for(const p of parcel.slice(1))g.lineTo(...p);
    g.closePath();g.fillStyle="#000";g.fill();
    return MestoPobrezie.paintedMask("okruh",left,top,g);
  }
  return {retreat,build};
})();
