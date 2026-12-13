"use strict";
// A single local clock drives distance, gait and the exercise wheel. No profile writes.
const HousePets=(()=>{
  function plan(room,items=[]){
    const path=PET_ROUTES[room.pozadie];
    if(!path || room.zvieratko?.id!==path.id)return;
    const art=PET_ART[path.id],house=room.zvieratko.domov;
    const exclusions=[];
    for(const obj of items){
      const depth=path.feet?.[obj.id];
      if(depth)exclusions.push([obj.x,obj.y+obj.h-depth,obj.x+obj.w,obj.y+obj.h]);
    }
    return {path,art,house,exclusions};
  }
  function inside(rect,x,y){
    return x>=rect[0] && x<rect[2] && y>=rect[1] && y<rect[3];
  }
  function aquarium(path,art,random){
    const [left,top,right,bottom]=path.water;
    const parts=[];
    const smooth=u=>u*u*(3-2*u);
    function start(f){
      f.from=f.x;f.oldY=f.y;
      f.to=f.right?right-f.pad-random()*6:left+f.pad+random()*6;
      // The turning tail rises higher than the cruising tail (25 atlas pixels).
      f.toY=Math.max(top+26*f.scale,Math.min(bottom-18*f.scale,f.mid+(random()-.5)*2));
      f.duration=Math.abs(f.to-f.x)/(12+random()*7);
      f.time=0;f.spin=false;
    }
    function reset(){
      parts.length=0;
      for(let i=0;i<3;i++){
        const size=path.scale*[.94,1,.91][i],mid=top+(bottom-top)*(i+.5)/3;
        const f={x:left+(right-left)*[.64,.32,.54][i],mid,y:mid,right:i!==1,scale:size,
          pad:art.w*size*.44,cell:i*32,offset:i*32,clock:0,tempo:1.55+i*.19};
        parts.push(f);start(f);
      }
    }
    reset();
    function advance(dt){
      for(const f of parts){
        f.time+=dt;
        const u=Math.min(1,f.time/f.duration);
        if(f.spin){
          f.cell=f.offset+16+Math.min(15,Math.floor(16*u));
          if(u===1){f.right=!f.right;f.cell=f.offset;f.clock=0;start(f);}
        }else{
          // A short drift at the end of the arc gives each fish a separate rest.
          const t=smooth(Math.min(1,u/.86));
          f.x=f.from+(f.to-f.from)*t;
          const y=f.oldY+(f.toY-f.oldY)*t+1.25*Math.sin(t*Math.PI)*(f.right?1:-1);
          f.y=Math.max(top+18*f.scale,Math.min(bottom-18*f.scale,y));
          f.clock+=dt*f.tempo*(.35+.8*Math.sin(t*Math.PI));
          f.cell=f.offset+Math.floor(f.clock*16)%16;
          if(u===1){f.spin=true;f.time=0;f.duration=.57+random()*.33;}
        }
      }
    }
    return {parts,advance,reset};
  }
  function create({path,art,house,exclusions=[]},atlas,seed=crypto.getRandomValues(new Uint32Array(1))[0]){
    const {w,h,base,cells}=art, {home,scale,wheel,cycles,landing=home}=path;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const fish=path.water && aquarium(path,art,random),bird=path.perch,cat=path.id==='macka';
    const stride=art.stride*scale, rimScale=.93;
    let x=home[0],y=home[1],right=!!wheel,angle=0,cell=0,previous=-1,lift=0;
    let action=null,elapsed=0,queue=[],reduced=false;
    const bounds=[0,0,w*scale,h*scale];
    function clear(steps){
      if(!path.ground)return true;
      const [x0,y0]=landing,x1=x0-steps*stride,half=art.w*scale/2;
      if(!inside(path.ground,x0,y0)||!inside(path.ground,x1,y0)||
          x1-half<path.zone[0]||x0+half>path.zone[2])return false;
      // The whole corridor, including the exit from the bed, must be free.
      return !exclusions.some(([l,t,r,b])=>l<=home[0]+half && r>=x1-half &&
        b>=Math.min(y0,home[1])-7 && t<=Math.max(y0,home[1])+7);
    }
    const available=cycles?.filter(clear);
    function route(){
      if(bird){
        const side=random()<.5?-1:1;
        const dx=bird*(.67+.33*random())*side;
        const target=[home[0]+dx,home[1]];
        const hop=(from,to)=>queue.push({key:'prelet',duration:.34,from,to});
        queue.push({key:'pokoj',duration:1.13+random()*.67});
        hop(home,target);
        queue.push({key:'hlada',duration:1.65+random()*.7},{key:'kridla',duration:1.11});
        hop(target,home);
        queue.push({key:'pokoj',duration:1.18+random()*2});
        return;
      }
      if(!available.length){queue.push({key:'pokoj',duration:3});return;}
      let n=Math.floor(random()*available.length);
      if(n===previous)n=(n+1)%available.length;
      previous=n;
      const steps=available[n],speed=(wheel?47:cat?88:94)*(.9+.20*random());
      const goal=[landing[0]+(wheel?1:-1)*stride*steps,landing[1]];
      const walk=from=>queue.push({key:'krok',from,steps,duration:stride*steps/speed});
      const jump=(from,to)=>queue.push({key:'skok',from,to,duration:wheel ? .30 : .56});
      const add=(key,duration,reverse=false)=>queue.push({key,duration,reverse});
      add('pokoj',1.40+random()*.50);
      if(wheel){
        walk(home);
        jump(goal,path.rim);
        const turns=8+Math.floor(random()*4);
        queue.push({key:'krok',duration:turns/2.7,run:true,steps:turns,initial:angle});
        add('obrat',.57);jump(path.rim,goal);walk(goal);
        add('cuch',1.18);add('cisti',1.46);add('obrat',.56);
      }else{
        add('vstan',cat ? .94 : .58);
        if(path.bed)jump(home,landing);
        walk(landing);add('cuch',(cat?1.88:1.1)+random()*.45);add('obrat',.88);
        walk(goal);
        if(path.bed)jump(landing,home);
        add('obrat',.88);add('vstan',cat?1.04:.65,true);
      }
      add('pokoj',2+random()*4);
    }
    // Integrated trapezoidal speed. Quantize the root AND gait to the same contact.
    function stepPose(u){
      const {steps,run,from,initial}=action;
      const [start,count]=cells.krok, total=count*steps;
      const ramp=u<.15?u*u/.3:u>.85 ? .85-(1-u)**2/.3:u-.075;
      const i=Math.round(total*ramp/.85),distance=i*stride/count;
      if(run)angle=initial+distance/(wheel[2]*rimScale);
      else {x=from[0]+(right?distance:-distance);y=from[1];}
      if(i===total)cell=cells.cuch[0];
      else if(i<cells.rozbeh[1])cell=cells.rozbeh[0]+i;
      else if(i>=total-cells.zastav[1])cell=cells.zastav[0]+i-total+cells.zastav[1];
      else cell=start+i%count;
    }
    function advance(dt,reduce){
      if(fish){
        if(reduce && !reduced)fish.reset();
        if(!reduce)fish.advance(dt);
        cell=fish.parts[0].cell;reduced=reduce;return;
      }
      if(reduce){
        if(!reduced){queue=[];action=null;elapsed=lift=0;right=!!wheel;x=home[0];y=home[1];cell=0;reduced=true;}
        return;
      }
      reduced=false;
      do {
        if(!action){
          if(!queue.length)route();
          action=queue.shift();
        }
        const {key,duration,from,to,reverse}=action;
        const t=Math.min(dt,duration-elapsed),u=Math.min(1,(elapsed+t)/duration);
        const [start,count]=cells[key];
        if(key==='krok')stepPose(u);
        else {
          const phase=reverse?1-u:u;
          cell=start+Math.min(count-1,Math.floor(count*phase));
          if(key==='skok'||key==='prelet'){
            lift=4*u*(1-u)*(wheel?5.5:bird?8:cat?49:38);
            x=from[0]+(to[0]-from[0])*u;
            y=from[1]+(to[1]-from[1])*u-lift;
          }
        }
        elapsed+=t;dt-=t;
        if(elapsed+1e-8>=duration){
          if(key==='obrat'){right=!right;cell=start;}
          if(key==='skok'||key==='prelet'){[x,y]=to;lift=0;}
          elapsed=0;action=null;
        }
      } while(dt>1e-8);
    }
    const tmp=document.createElement("canvas");
    tmp.width=atlas.width;tmp.height=h;
    const d=tmp.getContext("2d",{willReadFrequently:true});
    const alpha=new Uint8Array(atlas.width*atlas.height);
    for(let row=0;row<atlas.height;row+=h){
      d.clearRect(0,0,atlas.width,h);
      d.drawImage(atlas,0,row,atlas.width,h,0,0,atlas.width,h);
      const data=d.getImageData(0,0,atlas.width,h).data;
      const off=row*atlas.width;
      for(let i=0;i<data.length;i+=4)alpha[off+(i>>2)]=data[i+3];
    }
    tmp.width=w;
    // Build soft footprints once from the bottom edge of each unmirrored pose.
    // These are independent of the hit mask and fade out as the feet leave the floor.
    const shadeHeight=24, shadows=document.createElement("canvas");
    shadows.width=atlas.width;shadows.height=atlas.height/h*shadeHeight;
    const shadeCtx=shadows.getContext("2d");
    function spot(rx,ry){
      const tile=document.createElement("canvas"),ctx=tile.getContext("2d");
      tile.width=2*rx;tile.height=2*ry;
      ctx.scale(rx,ry);
      const grad=ctx.createRadialGradient(1,1,0,1,1,1);
      grad.addColorStop(0,"#391c0c");grad.addColorStop(1,"rgba(57,28,12,0)");
      ctx.fillStyle=grad;ctx.fillRect(0,0,2,2);
      return tile;
    }
    const contact=spot(10,4), floor=spot(Math.floor(w*.40),11);
    if(!fish && !bird)for(let cy=0;cy<atlas.height/h;cy++)for(let cx=0;cx<8;cx++){
      const left=cx*w, mid=cy*shadeHeight+shadeHeight/2;
      for(let i=10;i<w-10;i+=3){
        let j=base+7;
        while(j>=base-4 && alpha[(cy*h+j)*atlas.width+left+i]<96)j--;
        if(j<base-4)continue;
        shadeCtx.globalAlpha=j<base-1 ? .085 : .16;
        shadeCtx.drawImage(contact,left+i-10,mid+j-base-4);
      }
    }
    function drawShadow(ctx,night){
      ctx.save();ctx.translate(x,y+lift);ctx.scale(right?-scale:scale,scale);
      ctx.globalAlpha=(.28-.08*night)*(1-lift/(wheel?13:60));
      ctx.drawImage(floor,-floor.width/2,-11);
      if(!lift){
        ctx.globalAlpha=1-.33*night;
        ctx.drawImage(shadows,cell%8*w,Math.floor(cell/8)*shadeHeight,w,shadeHeight,
                      -w/2,-shadeHeight/2,w,shadeHeight);
      }
      ctx.restore();
    }
    function solid(px,py,c,xx,yy,flip,k){
      let i=Math.floor((px-xx)/k+w/2),j=Math.floor((py-yy)/k+base);
      if(i<0||i>=w||j<0||j>=h)return false;
      if(flip)i=w-1-i;
      return alpha[(Math.floor(c/8)*h+j)*atlas.width+c%8*w+i]>32;
    }
    const behindLip=()=>path.bed && lift<10 && Math.abs(x-home[0])<path.edge[2];
    const lip=px=>path.edge[0]-path.edge[1]*(px-home[0])**2;
    function hit(px,py){
      if(!inside(path.zone,px,py))return false;
      if(fish)return fish.parts.some(f=>solid(px,py,f.cell,f.x,f.y,f.right,f.scale));
      if(behindLip() && Math.abs(px-home[0])<path.edge[2] && py>=lip(px))return false;
      return solid(px,py,cell,x,y,right,scale);
    }
    function near(px,py,zoom){
      // A missed tap in a cage, tank, terrarium or bed always remains a miss.
      if(fish||bird||wheel||!inside(path.zone,px,py))return false;
      if(house && px>=house.x && px<house.x+house.w && py>=house.y && py<house.y+house.h)return false;
      const dx=px-x,dy=py-y+scale*base*.38;
      return Math.hypot(dx,dy)*zoom<=22 && Math.abs(dx)<w*scale*.34 && Math.abs(dy)<h*scale*.31;
    }
    const rim=wheel && document.createElement('canvas');
    if(rim){
      rim.width=rim.height=104;
      const r=rim.getContext('2d');
      r.translate(52,52);r.scale(2,2);
      const shade=r.createRadialGradient(0,0,4,0,0,24);
      shade.addColorStop(0,"#55624b");shade.addColorStop(.71,"#697560");shade.addColorStop(1,"#394a41");
      r.beginPath();r.arc(0,0,24,0,Math.PI*2);r.fillStyle=shade;r.fill();
      for(let j=0;j<24;j++){
        r.rotate(Math.PI/12);
        const len=j%4?4:22;
        r.fillStyle='#374f41';r.fillRect(-1.6,24-len,3.3,len);
        r.fillStyle='#749383';r.fillRect(-1,24-len,1.9,len);
        r.fillStyle='#9ea886';r.fillRect(-.9,24-len,.5,len);
      }
      r.fillStyle='#be9555';r.fillRect(-1.9,-24,3.8,4);
      for(const [color,radius] of [['#384f44',4.2],['#a77b42',3.3],['#f5d399',2.4]]){
        r.fillStyle=color;r.beginPath();r.arc(0,0,radius,0,Math.PI*2);r.fill();
      }
    }
    function drawWheel(ctx,night){
      const [cx,cy,r]=wheel;
      ctx.save();ctx.translate(cx,cy);ctx.scale(rimScale*r/23,r/23);ctx.rotate(angle);
      ctx.drawImage(rim,-26,-26,52,52);
      if(night){
        ctx.fillStyle='rgba(12,24,47,'+(.55*night)+')';
        ctx.beginPath();ctx.arc(0,0,24,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    const bounce=d.createLinearGradient(0,0,0,base);
    bounce.addColorStop(0,"rgba(165,88,36,.01)");
    bounce.addColorStop(1,"rgba(145,76,26,.14)");
    function paintPose(ctx,map,night,room,x,y,cell,right,scale){
      const left=x-w*scale/2,top=y-base*scale;
      const sx=(cell%8)*w,sy=Math.floor(cell/8)*h;
      const stamp=()=>{
        d.save();if(right){d.translate(w,0);d.scale(-1,1);}
        d.drawImage(atlas,sx,sy,w,h,0,0,w,h);d.restore();
      };
      d.clearRect(0,0,w,h);stamp();
      // Warm reflected light from the painted room, strongest at the paws.
      d.save();d.globalCompositeOperation="source-atop";d.fillStyle=bounce;
      d.fillRect(0,0,w,h);d.restore();
      if(map){
        d.save();d.globalAlpha=night;d.globalCompositeOperation="multiply";
        d.drawImage(map,-left/scale,-top/scale,room.sirka/scale,room.vyska/scale);
        d.globalCompositeOperation='screen';d.fillStyle='#0a1225';d.fillRect(0,0,w,h);
        d.globalAlpha=1;d.globalCompositeOperation='destination-in';stamp();d.restore();
      }
      ctx.drawImage(tmp,left,top,w*scale,h*scale);
    }
    function draw(ctx,map,night,room,bed){
      const [l,t,r,b]=path.zone;
      if(fish){
        bounds[0]=l;bounds[1]=t;bounds[2]=r-l;bounds[3]=b-t;
        ctx.save();ctx.beginPath();ctx.rect(l,t,r-l,b-t);ctx.clip();
        for(const f of fish.parts)paintPose(ctx,map,night,room,f.x,f.y,f.cell,f.right,f.scale);
        ctx.restore();
        return;
      }
      bounds[0]=x-w*scale/2;bounds[1]=y-base*scale;
      if(wheel||bird){
        ctx.save();ctx.beginPath();ctx.rect(l,t,r-l,b-t);ctx.clip();
      }
      if(wheel)drawWheel(ctx,night);
      if(!bird)drawShadow(ctx,night);
      paintPose(ctx,map,night,room,x,y,cell,right,scale);
      if(bird && bed){
        // Draw only the front rods, never the perch or rear wires, over the plumage.
        ctx.save();ctx.globalAlpha=.72;ctx.beginPath();
        for(const rod of path.bars)ctx.rect(house.x+rod-1,t,3,b-t);
        ctx.clip();ctx.drawImage(bed,house.x,house.y,house.w,house.h);ctx.restore();
      }
      if(wheel){
        ctx.fillStyle='rgba(232,250,255,.056)';ctx.beginPath();ctx.moveTo(l+12,t);
        ctx.lineTo(l+25,t);ctx.lineTo(l+7,b);ctx.lineTo(l,b);ctx.fill();
      }
      if(wheel||bird)ctx.restore();
      if(behindLip() && bed){
        const cx=home[0],rx=path.edge[2],lo=cx-rx,hi=cx+rx,end=house.y+house.h;
        ctx.save();ctx.beginPath();ctx.moveTo(lo,lip(lo));
        ctx.quadraticCurveTo(cx,2*lip(cx)-lip(lo),hi,lip(hi));
        ctx.lineTo(hi,end);ctx.lineTo(lo,end);ctx.clip();
        ctx.drawImage(bed,house.x,house.y,house.w,house.h);ctx.restore();
      }
    }
    function debug(ctx){
      ctx.save();ctx.lineWidth=2;
      function box(rect,color){ctx.strokeStyle=color;ctx.strokeRect(rect[0],rect[1],rect[2]-rect[0],rect[3]-rect[1]);}
      box(path.zone,'#16d67b');
      if(path.ground)box(path.ground,'#61bdfd');
      for(const rect of exclusions)box(rect,'#f4413d');
      ctx.strokeStyle='#ffbb00';ctx.strokeRect(...bounds);
      ctx.restore();
    }
    return {draw,advance,hit,near,debug,bounds,get x(){return x;},get y(){return y;},get angle(){return angle;},get cell(){return cell;},
      get right(){return right;},get running(){return !!action?.run;},get fish(){return fish?.parts;},
      get depth(){return y+lift;},get phase(){return action?.key;}};
  }
  return {plan,create};
})();
