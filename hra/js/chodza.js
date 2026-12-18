"use strict";

const MestoChodza = (() => {
  const cols=1100,cell=window.MESTO_DATA.w/cols; // one tracing pixel per cell
  const rows=Math.ceil(window.MESTO_DATA.h/cell);
  const origin=[797,491];
  const dx=[0,1,0,-1,1,1,-1,-1], dy=[-1,0,1,0,-1,1,1,-1];
  const offsets=dx.map((x,i)=>x+dy[i]*cols);
  const idAt=(x,y)=>Math.floor(y/cell)*cols+Math.floor(x/cell);
  const point=id=>[(id%cols+.5)*cell,(Math.floor(id/cols)+.5)*cell];
  function nearest(allowed,x,y,radius,rail) {
    let best=-1,bestD=radius*radius;
    for(let j=Math.max(0,Math.floor((y-radius)/cell));j<=Math.min(rows-1,Math.floor((y+radius)/cell));j++){
      for(let i=Math.max(0,Math.floor((x-radius)/cell));i<=Math.min(cols-1,Math.floor((x+radius)/cell));i++){
        const id=j*cols+i;
        if(!allowed[id])continue;
        const d=((i+.5)*cell-x)**2+((j+.5)*cell-y)**2;
        if(d>bestD)continue;
        // A route may pass behind a pier. Its end and the destination ring
        // must stay on visible paving, including when a tap lands on stone.
        if(rail && (j+.5)*cell>625){
          const u=Math.floor((i+.5)*cell),bottom=(j+.5)*cell+2.5;
          if(rail.subarray(u-4,u+5).some(row=>row && row<=bottom))continue;
        }
        best=id;bestD=d;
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
  function streets(developed,fixtures,obstacle,facades) {
    const open=new Uint8Array(cols*rows);
    const apply=(runs,v=1)=>{for(const [a,b] of runs)open.fill(v,a,b)};
    apply(MapaCesty[0]);
    if(developed)apply(MapaCesty[1]);
    for(let j=158;j<366;j++)open.fill(0,j*cols+421,j*cols+724);
    apply(MapaChodnik[0]);
    if(facades.has('01'))apply(MapaChodnik[4]);
    if(facades.has('06')){
      apply(MapaChodnik[1]);
      if(facades.has('07'))apply(MapaChodnik[2]);
      if(['07','08','09'].some(id=>facades.has(id)))apply(MapaChodnik[3],0);
    }
    const underlying=open.slice();
    for(let id=0;id<open.length;id++){
      if(!open[id] && !underlying[id])continue;
      const [x,y]=point(id),object=obstacle(x,y);
      // A hanging lantern is a tap target, but only the foot of the post
      // occupies the street. Its footprint is applied below with the furniture.
      if(!object || object==="ozdoba/noc" || object==="ozdoba/lampa")continue;
      const wall=facades.get(object);
      open[id]=Number(!!(underlying[id] && wall && behindRoof(wall,y)));
    }
    // Feet can pass behind furniture, but never through its base.
    for(const obj of fixtures || []){
      const cx=obj.footX??obj.x,cy=obj.y-1,rx=Math.max(2,obj.width*.32),ry=Math.max(2,rx*.36);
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
    let grid=null,rail=null,path=[],index=0,target=null,stride=0;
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
      const end=nearest(grid,tx,ty,radius,rail);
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
    function setStreets(next,foreground) {
      rail=foreground;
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
