"use strict";

const MestoPriemyselnyBreh = (() => {
  // Each row follows the original headland: y, protected road edge, cliff edge, retreat.
  // Only the unowned coast is shortened. Acquisition restores the actual day/night painting.
  const shoreline = [
    [212,1450,1464,0], [217,1456,1476,3], [222,1464,1480,7],
    [226,1466,1493,21], [231,1464,1496,23], [236,1458,1498,23],
    [240,1453,1500,14], [244,1450,1501,7], [248,1449,1502,0]
  ];
  function retreat(scene) {
    const left=1435, right=1518, top=212, height=37;
    const copy=document.createElement("canvas");
    copy.width=right-left;copy.height=height;
    copy.getContext("2d").drawImage(scene,left,top,copy.width,height,0,0,copy.width,height);
    const g=scene.getContext("2d");
    for(let i=1;i<shoreline.length;i++){
      const a=shoreline[i-1], b=shoreline[i];
      for(let y=a[0];y<b[0];y++){
        const t=(y-a[0])/(b[0]-a[0]);
        const at=k=>Math.round(a[k]+t*(b[k]-a[k]));
        const start=at(1), edge=at(2), shift=at(3);
        if(!shift)continue;
        const shore=edge-shift;
        g.drawImage(copy,start-left,y-top,edge-start,1,start,y,shore-start,1);
        g.drawImage(copy,edge-left,y-top,right-edge,1,shore,y,right-shore,1);
      }
    }
  }
  // Coordinates are registered to the approved L5 road, cliff and ramp footprint.
  function build(scene,progress,van,night,detail=0) {
    const left=1447,top=211,width=54,height=63;
    const tile=document.createElement("canvas");
    tile.width=width*(detail||1);tile.height=height*(detail||1);
    const ink=tile.getContext("2d");
    if(detail)ink.scale(detail,detail);ink.translate(-left,-top);
    function face(points,color){
      ink.beginPath();ink.moveTo(...points[0]);
      for(const point of points.slice(1))ink.lineTo(...point);
      ink.closePath();ink.fillStyle=color;ink.fill();
    }
    function line(points,color,width){
      ink.beginPath();ink.moveTo(...points[0]);
      for(const point of points.slice(1))ink.lineTo(...point);
      ink.strokeStyle=color;ink.lineWidth=width;ink.lineJoin="round";ink.stroke();
    }
    const soil=night?"#545346":"#a79061", gravel=night?"#68695f":"#c1ad84",
      paving=night?"#526068":"#a09b87", joint=night?"#404752":"#807b68",
      stone=night?"#79818a":"#c6bb9a", wall=night?"#47505d":"#8c8069",
      lip=night?"#9ba4a6":"#e4d6b0", iron=night?"#525a64":"#5f6561",
      rail=night?"#bbaf87":"#e1c27e";
    const access=[...(detail?[[1458.6,232.9],[1461.4,228.8]]:[[1461.7,232.5],[1464.2,228.0]]),[1478.5,223.7],[1481.2,225.7],[1481.8,228.4],[1465.5,233.1]];
    if(progress>=1 && progress<4){
      for(const [x,y] of [[1463.7,230.7],[1474,225.8],[1479.4,225.5]]){
        line([[x,y],[x,y-1.5]],iron,.7);line([[x,y-1.6],[x+.8,y-1.6]],rail,.7);
      }
    }
    if(progress>=2)face(access,progress===2?soil:progress===3?gravel:paving);
    if(progress>=3){
      line([[1463.7,228.7],[1478.5,224.5],[1480.8,226]],stone,.65);
      if(progress===3)for(const [x,y] of [[1467,229],[1471,228],[1475,226],[1473,227.5],[1466,230]])line([[x,y],[x+1,y]],soil,.5);
    }
    if(progress>=4)line([[1462,232],[1465.3,231.7],[1480,227.5]],joint,.65);
    if(detail && progress>=2){
      ink.save();ink.globalCompositeOperation="destination-out";
      const ramp=ink.createLinearGradient(1459,231,1466,229);
      ramp.addColorStop(0,"#000");ramp.addColorStop(1,"#0000");
      ink.fillStyle=ramp;ink.fillRect(1457,224,11,11);ink.restore()
    }
    if(progress>=5)face([[1465,231.5],[1480.7,227.2],[1483.6,229.3],[1467.5,234.3]],soil);
    if(progress>=6){
      const end=progress===6?1475:1483;
      const endY=234.05-(end-1467.7)*.28;
      face([[1467.7,232.4],[end,endY-1.7],[end,endY],[1467.7,234.05]],wall);
      face([[1465.1,230.4],[1467.7,232.4],[1467.7,234.05],[1465.1,232.1]],joint);
      for(let x=1470;x<end;x+=3.8){const y=233.4-(x-1467.7)*.28;line([[x,y-.8],[x,y+.35]],joint,.45);}
    }
    if(progress>=8)face([[1465.1,230.4],[1480.4,226.1],[1483,228.1],[1467.7,232.4]],stone);
    if(progress>=9)line([[1465.1,230.4],[1480.4,226.1]],lip,.8);
    const posts=[[1467.8,232.3],[1472.9,230.9],[1478.0,229.5],[1482.9,228.1]];
    if(progress>=10)for(const [x,y] of posts)line([[x,y+.1],[x,y-2.45]],iron,.72);
    if(progress>=11)line(posts.map(([x,y])=>[x,y-2.4]),rail,.7);
    if(progress===12){
      line([[1482.9,225.7],[1480.5,223.9],[1480.5,226.1]],rail,.65);
      // Painted compact van, facing the road; all four wheels stand on the turnout.
      ink.drawImage(van,1465.15,221.25,14.75,8.10);
    }
    if(detail)return {image:tile,left,top,width:tile.width/detail,height:tile.height/detail};
    scene.getContext("2d").drawImage(tile,left,top);
    // Select the terrace and central rock face, excluding the through road and open water.
    face([[1460.2,218.6],[1466.8,220.2],[1474.6,223.2],[1488.9,227.1],
      [1491.9,236.8],[1496,251],[1494,264],[1487,270],[1475,270],
      [1466,263],[1451,248],[1452.7,239],[1460,235.3],[1465.4,231],[1466.1,226.5]],"#000");
    return MestoPobrezie.paintedMask("breh",left,top,ink);
  }
  return {retreat,build};
})();
