"use strict";
// A single local clock drives distance, gait and the exercise wheel. No profile writes.
const HousePets=(()=>{
  function plan(room){
    const path=PET_ROUTES[room.pozadie];
    if(path && room.zvieratko?.id===path.id)return {path,art:PET_ART[path.id]};
  }
  function create({path,art},atlas,seed=crypto.getRandomValues(new Uint32Array(1))[0]){
    const {w,h,base,cells}=art, {home,scale,wheel,cycles,landing=home}=path;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const stride=art.stride*scale, rimScale=.93;
    let x=home[0],y=home[1],right=!!wheel,angle=0,cell=0,previous=-1,lift=0;
    let action=null,elapsed=0,queue=[],reduced=false;
    const bounds=[0,0,w*scale,h*scale];
    function route(){
      let n=Math.floor(random()*cycles.length);
      if(n===previous)n=(n+1)%cycles.length;
      previous=n;
      const steps=cycles[n],speed=(wheel?47:94)*(.9+.20*random());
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
        add('cuch',1.18);add('obrat',.56);
      }else{
        add('vstan',.58);
        if(path.bed)jump(home,landing);
        walk(landing);add('cuch',1.1+random()*.45);add('obrat',.88);
        walk(goal);
        if(path.bed)jump(landing,home);
        add('obrat',.88);add('vstan',.65,true);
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
          if(key==='skok'){
            lift=4*u*(1-u)*(wheel?5.5:38);
            x=from[0]+(to[0]-from[0])*u;
            y=from[1]+(to[1]-from[1])*u-lift;
          }
        }
        elapsed+=t;dt-=t;
        if(elapsed+1e-8>=duration){
          if(key==='obrat'){right=!right;cell=start;}
          if(key==='skok'){[x,y]=to;lift=0;}
          elapsed=0;action=null;
        }
      } while(dt>1e-8);
    }
    const tmp=document.createElement("canvas");
    tmp.width=atlas.width;tmp.height=atlas.height;
    const d=tmp.getContext("2d",{willReadFrequently:true});
    d.drawImage(atlas,0,0);
    const pixels=d.getImageData(0,0,tmp.width,tmp.height).data;
    const alpha=new Uint8Array(tmp.width*tmp.height);
    for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3];
    tmp.width=w;tmp.height=h;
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
    for(let cy=0;cy<atlas.height/h;cy++)for(let cx=0;cx<8;cx++){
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
    function hit(px,py){
      let i=Math.floor((px-bounds[0])/scale),j=Math.floor((py-bounds[1])/scale);
      if(i<0||i>=w||j<0||j>=h)return false;
      if(right)i=w-1-i;
      if(path.bed && behindLip() && py>=lip(px))return false;
      return alpha[(Math.floor(cell/8)*h+j)*atlas.width+cell%8*w+i]>32;
    }
    const behindLip=()=>path.bed && lift<10 && x>1215 && y<949;
    const lip=px=>940-.005*(px-1266)**2;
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
      ctx.save();ctx.translate(cx,cy);ctx.scale(rimScale,1);ctx.rotate(angle);
      ctx.drawImage(rim,-26,-26,52,52);
      if(night){
        ctx.fillStyle='rgba(12,24,47,'+(.55*night)+')';
        ctx.beginPath();ctx.arc(0,0,r+1,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    const bounce=d.createLinearGradient(0,0,0,base);
    bounce.addColorStop(0,"rgba(165,88,36,.01)");
    bounce.addColorStop(1,"rgba(145,76,26,.14)");
    function draw(ctx,map,night,room,bed){
      const left=x-w*scale/2,top=y-base*scale;
      bounds[0]=left;bounds[1]=top;
      if(wheel)drawWheel(ctx,night);
      drawShadow(ctx,night);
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
      if(behindLip() && bed){
        ctx.save();ctx.beginPath();ctx.moveTo(1192,lip(1192));
        ctx.quadraticCurveTo(1266,967.38,1340,lip(1340));ctx.lineTo(1340,968);ctx.lineTo(1192,968);ctx.clip();
        ctx.drawImage(bed,1187,856,158,113);ctx.restore();
      }
    }
    return {draw,advance,hit,bounds,get x(){return x;},get y(){return y;},get angle(){return angle;},get cell(){return cell;},
      get right(){return right;},get running(){return !!action?.run;}};
  }
  return {plan,create};
})();
