"use strict";
// A single local clock drives distance, gait and the exercise wheel. No profile writes.
const HousePets=(()=>{
  function plan(room){
    const path=PET_ROUTES[room.pozadie];
    if(path && room.zvieratko?.id===path.id)return {path,art:PET_ART[path.id]};
  }
  function create({path,art},atlas,seed=crypto.getRandomValues(new Uint32Array(1))[0]){
    const {w,h,base,cells}=art, {home,scale,wheel,goals,via}=path;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const stride=art.stride*scale;
    let x=home[0],y=home[1],right=!!wheel,angle=0,cell=0,previous=-1;
    let action=null,elapsed=0,queue=[],reduced=false;
    const bounds=[0,0,w*scale,h*scale];
    function route(){
      let n=Math.floor(random()*goals.length);
      if(n===previous)n=(n+1)%goals.length;
      previous=n;
      const goal=goals[n],speed=(wheel?41:85)*(.9+.20*random());
      function walk(to,from){
        const distance=Math.hypot(to[0]-from[0],to[1]-from[1]);
        queue.push({key:'krok',to,from,distance,duration:distance/speed});
      }
      const add=(key,duration,reverse=false)=>queue.push({key,duration,reverse});
      add('pokoj',1.45+random()*.6);
      if(wheel){
        walk(goal,home);
        const run=2.8+random()*1.7;
        queue.push({key:'krok',duration:run,run:true,distance:run*stride*2.7});
        add('obrat',.57);walk(home,goal);add('cuch',1.18);add('obrat',.56);
      }else{
        add('vstan',.58);walk(via,home);walk(goal,via);
        add('cuch',1.1+random()*.45);add('obrat',.83);
        walk(via,goal);walk(home,via);add('obrat',.85);add('vstan',.65,true);
      }
      add('pokoj',2+random()*4);
    }
    let travelled=0;
    function advance(dt,reduce){
      if(reduce){
        if(!reduced){queue=[];action=null;elapsed=travelled=0;right=!!wheel;x=home[0];y=home[1];cell=0;reduced=true;}
        return;
      }
      reduced=false;
      do {
        if(!action){
          if(!queue.length)route();
          action=queue.shift();
          if(action.key!=='krok')travelled=0;
        }
        const {key,duration,from,to,distance,run,reverse}=action;
        const t=Math.min(dt,duration-elapsed),u=(elapsed+t)/duration;
        let phase=reverse?1-u:u;
        if(distance){
          // Integral of a trapezoidal speed profile. The same distance turns the rim and moves the feet.
          const ramp=p=>p<.15?p*p/.3:p>.85 ? .85-(1-p)**2/.3:p-.075;
          const part=run?ramp(u)/.85:u;
          const delta=distance*(part-(run?ramp(elapsed/duration)/.85:elapsed/duration));
          if(run)angle+=delta/wheel[2];
          else {
            x=from[0]+(to[0]-from[0])*part;
            const yPhase=wheel?(right?Math.max(0,(part-.55)/.45):Math.min(1,part/.45)):part;
            y=from[1]+(to[1]-from[1])*yPhase;
          }
          travelled+=delta;phase=travelled/stride%1;
        }
        const [start,count]=cells[key];
        cell=start+Math.min(count-1,Math.floor(count*phase));
        elapsed+=t;dt-=t;
        if(elapsed+1e-8>=duration){
          if(key==='obrat'){right=!right;cell=start;}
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
    function hit(px,py){
      let i=Math.floor((px-bounds[0])/scale),j=Math.floor((py-bounds[1])/scale);
      if(i<0||i>=w||j<0||j>=h)return false;
      if(right)i=w-1-i;
      if(path.bed && behindLip() && py>=lip(px))return false;
      return alpha[(Math.floor(cell/8)*h+j)*atlas.width+cell%8*w+i]>32;
    }
    const behindLip=()=>path.bed && x>1215 && y<949;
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
      ctx.save();ctx.translate(cx,cy);ctx.scale(.93,1);ctx.rotate(angle);
      ctx.drawImage(rim,-26,-26,52,52);
      if(night){
        ctx.fillStyle='rgba(12,24,47,'+(.55*night)+')';
        ctx.beginPath();ctx.arc(0,0,r+1,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    function draw(ctx,map,night,room,bed){
      const left=x-w*scale/2,top=y-base*scale;
      bounds[0]=left;bounds[1]=top;
      if(wheel)drawWheel(ctx,night);
      ctx.save();
      ctx.translate(x,y);ctx.scale((wheel ? .31 : .37)*w*scale,scale*(wheel?6:9));
      ctx.fillStyle='rgba(59,29,12,'+(.19-.06*night)+')';
      ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
      const sx=(cell%8)*w,sy=Math.floor(cell/8)*h;
      const stamp=()=>{
        d.save();if(right){d.translate(w,0);d.scale(-1,1);}
        d.drawImage(atlas,sx,sy,w,h,0,0,w,h);d.restore();
      };
      d.clearRect(0,0,w,h);stamp();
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
    return {draw,advance,hit,bounds,get x(){return x;},get y(){return y;},get angle(){return angle;},get cell(){return cell;}};
  }
  return {plan,create};
})();
