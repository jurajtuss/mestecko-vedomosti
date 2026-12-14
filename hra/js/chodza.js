"use strict";

const MestoChodza = (() => {
  // The centre lines follow the paving in the two registered paintings, traced at 1100 px.
  // The sampled pavement narrows these corridors to the visible streets in the current town.
  const common = [
    [30, [[531,444],[531,429],[530,389],[532,349],[531,331]]],
    [6, [[159,364],[163,350],[181,330],[204,316],[234,309],[270,305],[304,300],[325,291],[332,280]]],
    [5, [[329,281],[344,285],[371,291],[390,293],[417,295]]],
    [5, [[643,292],[672,287],[704,279],[724,270],[731,249],[741,233],[759,218],[795,199],[841,181],[885,166],[929,155],[958,147]]],
    [5, [[726,268],[730,282],[746,290],[773,295],[805,297],[838,302],[859,308],[879,320],[897,333],[910,349],[911,362],[907,386],[909,404]]],
    [5, [[836,301],[863,307],[908,311],[952,310],[994,304],[1031,290],[1049,278],[1056,261],[1052,242],[1037,228],[1014,219],[996,214]]],
    [5, [[160,365],[184,365],[214,366],[247,372],[276,373],[303,370],[326,361],[348,357],[376,357],[404,359],[435,361],[468,365],[497,368],[517,369]]],
    [5, [[546,375],[572,375],[596,371],[619,365],[645,363],[666,365],[688,372],[712,379],[741,382],[775,383],[797,381],[818,372],[847,366],[875,366],[900,370],[908,374]]],
    [6, [[160,360],[155,375],[155,389],[164,398],[181,405]]]
  ];
  const meadow = [
    [7, [[82,273],[106,279],[132,283],[161,285],[200,282],[231,275],[259,267],[282,262],[300,261],[318,270],[330,281]]],
    [5, [[298,261],[324,268],[352,271],[387,269],[423,265],[463,260],[493,259],[524,260],[557,260],[591,263],[631,268],[671,271],[697,271],[716,267],[725,259]]],
    [12, [[523,270],[516,248],[513,227],[511,201],[512,187],[515,173],[521,157],[528,140],[536,128]]]
  ];
  const built = [
    [5, [[568,374],[578,374],[588,372],[598,368],[609,365],[624,362],[640,362],[656,363],[675,367],[694,374],[721,381],[752,383],[781,383],[798,382],[814,375],[835,369],[856,367],[877,367],[900,372],[906,375]]],
    [6, [[158,365],[173,343],[194,329],[217,316],[238,309],[261,305],[286,302],[305,298],[321,292],[331,281],[332,274]]],
    [6, [[899,335],[914,327],[925,316],[946,310],[969,302],[989,297],[1017,287],[1037,275],[1049,259]]],
    [7, [[298,245],[308,252],[313,261],[322,269],[335,275],[359,279],[381,281],[404,282],[421,283]]],
    [6, [[710,216],[722,230],[727,244],[723,260],[715,267],[700,271],[679,273],[653,273],[631,281]]],
    [7, [[413,280],[434,267],[453,257],[477,253],[499,248],[516,249],[542,251],[565,252],[589,257],[613,264],[635,273]]],
    [10, [[505,253],[502,239],[497,225],[491,206],[488,193],[490,179],[496,165],[505,150],[518,135]]],
    [6, [[541,249],[537,230],[534,213],[530,196],[526,181]]],
    [5, [[337,272],[331,257],[337,245],[344,232]]],
    [5, [[159,382],[177,391],[203,399],[221,408],[244,422],[261,430],[283,434],[309,433],[335,428],[356,426],[387,426],[417,429],[449,428],[473,426],[489,417],[490,396],[490,372],[490,350],[487,341]]],
    [5, [[570,337],[567,353],[567,382],[568,405],[576,415],[600,420],[623,419],[651,415],[677,415],[706,418],[730,421],[750,425],[771,426],[787,429],[817,432],[851,432],[876,428],[898,415],[908,401]]],
    [5, [[572,352],[593,343],[619,331],[646,321],[669,320],[693,326],[719,332],[746,330],[769,325],[795,325],[825,329],[858,332],[884,329],[900,333]]],
    [3, [[329,356],[327,343],[324,327],[323,315]]],
    [3, [[654,363],[655,346],[655,328]]]
  ];

  const cols=1100,cell=window.MESTO_DATA.w/cols; // one tracing pixel per cell
  const rows=Math.ceil(window.MESTO_DATA.h/cell);
  const plans = new Map(), references = new WeakMap();
  const origin = [797,491];
  function gridCanvas() {
    const c=document.createElement("canvas"); c.width=cols; c.height=rows; return c;
  }
  function samples(source) {
    const c=gridCanvas(), g=c.getContext("2d",{willReadFrequently:true});
    g.imageSmoothingQuality="high";
    g.drawImage(source,0,0,source.width/cell,source.height/cell);
    return g.getImageData(0,0,cols,rows).data;
  }
  function plan(developed) {
    if(plans.has(developed))return plans.get(developed);
    const c=gridCanvas(), g=c.getContext("2d");
    g.strokeStyle=g.fillStyle="#fff"; g.lineCap=g.lineJoin="round";
    for(const [width,points] of common.concat(developed?built:meadow)){
      g.lineWidth=width<12?width+12:width; g.beginPath(); g.moveTo(...points[0]);
      for(let i=1;i<points.length-1;i++){
        const [x,y]=points[i], next=points[i+1];
        g.quadraticCurveTo(x,y,(x+next[0])/2,(y+next[1])/2);
      }
      g.lineTo(...points[points.length-1]);g.stroke();
    }
    const southernAvenue=[[505,336],[558,336],[555,364],[557,403],[563,430],[553,438],[500,438],[494,429],[499,399],[502,365]];
    const northernAvenue=[[493,261],[490,230],[489,206],[494,179],[505,153],[529,128],[540,129],[530,154],[524,181],[526,205],[531,229],[541,261]];
    for(const outline of developed?[southernAvenue]:[southernAvenue,northernAvenue]){
      g.beginPath();g.moveTo(...outline[0]);for(const p of outline.slice(1))g.lineTo(...p);
      g.closePath();g.fill();
    }
    // At a junction the kerb bends away from the street centre. Follow the apron of paving.
    const crossings=[[330,282,16,17],[314,294,11,9],[880,316,12,9],[495,368,17,10]];
    if(developed)crossings.push([566,345,17,14],[489,344,15,12],[340,262,10,9],[570,423,28,9]);
    for(const [x,y,rx,ry] of crossings){
      g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
    }
    // Walk freely on the square, with a clear margin around the fountain basin.
    g.beginPath();g.ellipse(523,295,developed?103:117,developed?52:46,0,0,Math.PI*2);g.fill();
    g.globalCompositeOperation="destination-out";
    g.beginPath();g.ellipse(529,291,59,25,0,0,Math.PI*2);g.fill();
    const mask=g.getImageData(0,0,cols,rows).data;
    plans.set(developed,mask);return mask;
  }
  function addPainting(open, underlying, actual, image, developed, night) {
    if(!references.has(image))references.set(image,samples(image));
    const ref=references.get(image), mask=plan(developed);
    const tolerance=night?44:75;
    for(let i=0;i<open.length;i++){
      const k=i*4;
      if(mask[k+3]<128 || open[i])continue;
      const diff=Math.abs(actual[k]-ref[k])+Math.abs(actual[k+1]-ref[k+1])+Math.abs(actual[k+2]-ref[k+2]);
      // The tracing includes a finger-friendly margin. Keep its cells on stone, including at bends.
      const paving=night ? ref[k+2]>ref[k+1]*1.04 : ref[k]>ref[k+1]*.99 && (ref[k+2]>ref[k+1]*.60 || (ref[k]>ref[k+1]*1.23 && ref[k+2]>ref[k+1]*.51));
      const currentPaving=night ? actual[k+2]>actual[k+1]*1.17 :
        actual[k+2]>actual[k+1]*.72 && actual[k]>actual[k+1]*1.01;
      if(paving){
        if(!developed)underlying[i]=1;
        if(diff<tolerance || currentPaving)open[i]=1;
      }
    }
  }
  const dx=[0,1,0,-1,1,1,-1,-1], dy=[-1,0,1,0,-1,1,1,-1];
  const offsets=dx.map((x,i)=>x+dy[i]*cols);
  const idAt=(x,y)=>Math.floor(y/cell)*cols+Math.floor(x/cell);
  const point=id=>[(id%cols+.5)*cell,(Math.floor(id/cols)+.5)*cell];
  function nearest(allowed,x,y,radius) {
    let best=-1,bestD=radius*radius;
    for(let j=Math.max(0,Math.floor((y-radius)/cell));j<=Math.min(rows-1,Math.floor((y+radius)/cell));j++){
      for(let i=Math.max(0,Math.floor((x-radius)/cell));i<=Math.min(cols-1,Math.floor((x+radius)/cell));i++){
        const id=j*cols+i;
        if(!allowed[id])continue;
        const d=((i+.5)*cell-x)**2+((j+.5)*cell-y)**2;
        if(d<=bestD){best=id;bestD=d;}
      }
    }
    return best;
  }
  function canStep(grid,id,k) {
    const col=id%cols+dx[k], row=Math.floor(id/cols)+dy[k];
    if(col<0 || col>=cols || row<0 || row>=rows)return false;
    return grid[id+offsets[k]] && (k<4 || (grid[id+dx[k]] && grid[id+dy[k]*cols]));
  }
  const queue=new Int32Array(cols*rows);
  function flood(grid,start) {
    const visited=new Uint8Array(grid.length);
    let head=0,tail=0; queue[tail++]=start;visited[start]=9;
    while(head<tail){
      const id=queue[head++];
      for(let k=0;k<8;k++){
        const next=id+offsets[k];
        if(canStep(grid,id,k) && !visited[next]){visited[next]=k+1;queue[tail++]=next;}
      }
    }
    return visited;
  }
  // Traverse every grid cell crossed by the line, including both sides at diagonally touching corners.
  function clearLine(grid,from,to){
    let id=from;
    const x=to%cols-from%cols,y=Math.floor(to/cols)-Math.floor(from/cols);
    const ax=Math.abs(x),ay=Math.abs(y),sx=Math.sign(x),sy=Math.sign(y)*cols;
    let ix=0,iy=0;
    while(id!==to){
      const cross=(2*ix+1)*ay-(2*iy+1)*ax;
      if(!cross && (!grid[id+sx] || !grid[id+sy]))return false;
      if(cross<=0){id+=sx;ix++;}
      if(cross>=0){id+=sy;iy++;}
      if(!grid[id])return false;
    }
    return true;
  }
  function corners(grid,route){
    const result=[point(route[0])];
    for(let anchor=0;anchor<route.length-1;){
      let next=anchor+1;
      while(next+1<route.length && clearLine(grid,route[anchor],route[next+1]))next++;
      result.push(point(route[next]));anchor=next;
    }
    return result;
  }
  // Roofs project over a few streets. The footprint begins below the roof, at the facade.
  function behindRoof(wall,y){return y<wall.y+wall.h*.59;}
  function streets(scene,ground,final,night,fixtures,obstacle,facades) {
    const open=new Uint8Array(cols*rows),underlying=new Uint8Array(open.length),actual=samples(scene);
    if(ground)addPainting(open,underlying,actual,ground,false,night);
    if(final)addPainting(open,underlying,actual,final,true,night);
    for(let id=0;id<open.length;id++){
      if(!open[id] && !underlying[id])continue;
      const [x,y]=point(id),object=obstacle(x,y);
      if(!object)continue;
      const wall=facades.get(object);
      open[id]=Number(!!(underlying[id] && wall && behindRoof(wall,y)));
    }
    // Feet can pass behind furniture, but never through its base.
    for(const obj of fixtures || []){
      const cx=obj.x,cy=obj.y-1,rx=Math.max(2,obj.width*.32),ry=Math.max(2,rx*.36);
      for(let y=Math.floor((cy-ry)/cell);y<=(cy+ry)/cell;y++)
        for(let x=Math.floor((cx-rx)/cell);x<=(cx+rx)/cell;x++)
          if((((x+.5)*cell-cx)/rx)**2+(((y+.5)*cell-cy)/ry)**2<1)open[y*cols+x]=0;
    }

    const start=nearest(open,...origin,28);
    return start<0?new Uint8Array(open.length):flood(open,start);
  }
  // Distances for the rig are measured on the pavement, not the screen.
  // The mapped fountain rim has radii 59 and 25. One gait has two footfalls.
  const depth=25/59, cycle=175.8173081863607, sector=Math.PI/8, transition=.35;
  const scaleAt=y=>8.2*Math.max(.70,Math.min(1.15,.68+y*.00065))/95;
  const deltaAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  function create() {
    let grid=null,path=[],index=0,target=null,stride=0;
    let [x,y]=origin;
    let wave=null,phase=0,heading=0,entering=0,stopping=0,pivot=null;
    function direction(){
      const [a,b]=path[index];
      return Math.atan2(a-x,(b-y)/depth);
    }
    // Estimate how far the current shoe would slide if the path changed
    // tangent under it. A planted turn replaces only the unsafe bends.
    function plantFor(next){
      const angle=Math.abs(deltaAngle(heading,next));
      if(angle<.03)return false;
      const t=((Math.round(phase)+8)%16)/32;
      const lever=Math.hypot(13.8,Math.abs(.25-t)*cycle);
      // The heel-to-toe weight transfer allows less correction than single support.
      const limit=t<.125 || t>.40625 ? .18 : .28;
      return angle>sector || 2*Math.sin(angle/2)*lever*scaleAt(y)>limit;
    }
    function pose(){
      const state={x,y,stride,target,wave,turning:stopping>0 || !!pivot,phase,heading};
      // Both the greeting and a normal stop plant the feet before facing the player.
      let amount=entering?1-entering/transition:stopping?stopping/transition:target?1:0;
      // Gather the feet before reversing in place. Keep the requested
      // turning arc instead of routing that turn through the front view.
      if(pivot){
        const edge=Math.min(pivot.elapsed,transition-pivot.elapsed)/transition;
        amount=1-.5*Math.min(1,edge/.3);
      }
      if(wave!=null){
        const edge=.20, start=target || stopping?edge:0,end=target?1-edge:1;
        if(wave>=start && wave<=end){
          return {...state,cell:657+Math.round(35*(wave-start)/(end-start)),facing:1};
        }
        amount*=wave<start?1-wave/edge:1-(1-wave)/edge;
      }
      const turn=Math.min(1,amount/.49);
      const angle=heading*turn;
      const bearing=Math.round(Math.abs(angle)/sector);
      const facing=angle<0?-1:1;
      const base=bearing*73;
      // Mirroring swaps the feet. Add a half cycle to keep the same supporting leg.
      const frame=(phase+(facing<0?16:0))%32;
      const q=Math.round(frame), walkCell=base+q%32;
      if(amount<1 || !target){
        const plant=Math.max(0,Math.min(6,Math.round((1-amount)*12)));
        const cell=plant===6?base+72:plant===0?walkCell:base+32+(Math.round(frame/4)%8)*5+plant-1;
        return {...state,cell,facing};
      }
      // Correct between sampled frames and bearings at the load-bearing shoe.
      // During double support blend the old contact into the new one.
      const fine=Math.round(4*Math.abs(heading)/sector);
      const sc=scaleAt(y), sampled=sector*fine*facing/4;
      const row=fine%4===0 ? base : 693+(fine-1-Math.floor(fine/4))*32;
      const dx=Math.sin(heading),dy=Math.cos(heading);
      const ax=dx-Math.sin(sampled),ay=dy-Math.cos(sampled);
      let along=0,side=0,total=0;
      for(const leg of [-1,1]){
        const t=(q+8+(leg>0?16:0))%32/32;
        if(t>=.60)continue;
        const weight=Math.min(1,t/.10,(.60-t)/.10);
        // Contact moves from the heel (-10) to the ball of the foot (+25) in rig units.
        along+=weight*((.25-t)*cycle+(t<.10?-10:t>.415?25:0));
        side+=weight*leg*13.8*facing;
        total+=weight;
      }
      const residual=(q-frame)*cycle/32;
      const offset=sc*(residual*dx+(along*ax+side*ay)/total);
      const lift=sc*depth*(residual*dy+(along*ay-side*ax)/total);
      return {...state,cell:row+q%32,facing,walking:true,offset,lift};
    }
    function greet(still=false){wave=still ? .5 : 0;}
    function finishWave(){if(wave!==null && !target)stopping=0;wave=null;}
    // A redirect starts inside a cell. Check the exact first segment before
    // skipping that cell's centre, avoiding back-steps without cutting corners.
    function clearStart(to){
      const vx=to[0]-x,vy=to[1]-y;
      const sx=Math.sign(vx),sy=Math.sign(vy);
      let id=idAt(x,y);
      const end=idAt(...to);
      const stepX=vx?cell/Math.abs(vx):Infinity,stepY=vy?cell/Math.abs(vy):Infinity;
      let tx=vx?((Math.floor(x/cell)+(sx>0))*cell-x)/vx:Infinity;
      let ty=vy?((Math.floor(y/cell)+(sy>0))*cell-y)/vy:Infinity;
      while(id!==end){
        const crossX=tx<=ty+1e-10,crossY=ty<=tx+1e-10;
        if(crossX && crossY && (!grid[id+sx] || !grid[id+sy*cols]))return false;
        if(crossX){id+=sx;tx+=stepX;}
        if(crossY){id+=sy*cols;ty+=stepY;}
        if(!grid[id])return false;
      }
      return true;
    }
    function go(tx,ty,radius) {
      if(!grid || !grid[idAt(x,y)])return false;
      const end=nearest(grid,tx,ty,radius);
      if(end<0)return false;
      const start=idAt(x,y),via=flood(grid,start),route=[];
      if(!via[end])return false;
      for(let id=end;id!==start;id-=offsets[via[id]-1])route.push(id);
      route.push(start);
      const moving=target && wave===null;
      path=corners(grid,route.reverse());index=0;target=point(end);
      if(path.length>1 && clearStart(path[1]))index++;
      if(Math.hypot(x-target[0],y-target[1])<1e-7){settle();return true;}
      const next=direction();
      if(!moving){
        heading=next;phase=0;entering=transition;stopping=0;pivot=null;
      }else if(plantFor(next)){
        pivot={from:heading,to:next,elapsed:0};entering=0;
      }else pivot=null;
      return true;
    }
    function setStreets(next) {
      if(next===grid)return;
      grid=next;
      if(!grid[idAt(x,y)]){
        let pos=nearest(grid,x,y,70);
        if(pos<0)pos=nearest(grid,...origin,30);
        if(pos<0){path=[];target=null;return;}
        [x,y]=point(pos);
      }
      if(target && !go(...target,14)){path=[];target=null;}
    }
    function settle() {
      if(target)[x,y]=target;
      path=[];index=0;target=null;stride=0;
      entering=stopping=phase=heading=0;pivot=null;
    }
    function advance(dt) {
      if(wave!==null){
        wave+=dt/1.45;
        if(wave>=1)finishWave();
        return;
      }
      if(stopping>0){stopping=Math.max(0,stopping-dt);return;}
      if(entering>0){
        const elapsed=Math.min(dt,entering);
        entering-=elapsed;dt-=elapsed;
      }
      while(target && dt>1e-8){
        if(pivot){
          const t=Math.min(dt,transition-pivot.elapsed);
          pivot.elapsed+=t;dt-=t;
          const u=pivot.elapsed/transition;
          const blend=Math.min(1,Math.max(0,(u-.21)/.58));
          heading=pivot.from+deltaAngle(pivot.from,pivot.to)*blend*blend*(3-2*blend);
          heading=Math.atan2(Math.sin(heading),Math.cos(heading));
          if(u>=1-1e-8){heading=pivot.to;pivot=null;}
          continue;
        }
        const [px,py]=path[index],vx=px-x,vy=py-y;
        const length=Math.hypot(vx,vy/depth),speed=cycle*scaleAt(y);
        const travel=Math.min(length,speed*Math.min(1/60,dt)),time=travel/speed;
        if(length>0){
          const turn=deltaAngle(heading,direction()),limit=4*Math.PI*time;
          heading+=Math.max(-limit,Math.min(limit,turn));
          heading=Math.atan2(Math.sin(heading),Math.cos(heading));
          x+=travel*vx/length;y+=travel*vy/length;
          stride+=travel;phase=(phase+32*travel/speed)%32;dt-=time;
        }
        if(travel>=length){
          x=px;y=py;index++;
          if(index===path.length){
            target=null;path=[];index=0;stride=0;stopping=transition;
          }else if(plantFor(direction())){
            pivot={from:heading,to:direction(),elapsed:0};
          }
        }
      }
    }
    return {setStreets,go,advance,settle,greet,finishWave,pose};
  }
  return {streets,create,behindRoof,scaleAt};
})();
