"use strict";
// A single local clock drives distance, gait and the exercise wheel. No profile writes.
const HousePets=(()=>{
  const PET_SFX={psik:"petDog",macka:"petCat",skrecok:"petHamster",papagaj:"petParrot",rybicky:"petFish"};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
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
    const bubbles=[];
    const smooth=u=>u*u*(3-2*u);
    let chaseTimer=10+random()*4, chaseLeft=0, chaserA=0, chaserB=1, bubbleTimer=.4;
    function boundsFor(f){
      const minX=Math.min((left+right)/2,left+Math.max(art.w*f.scale*.44,40*f.scale+1));
      const maxX=Math.max((left+right)/2,right-Math.max(art.w*f.scale*.44,40*f.scale+1));
      const minY=Math.min((top+bottom)/2,top+26*f.scale+1);
      const maxY=Math.max((top+bottom)/2,bottom-18*f.scale-1);
      return {minX,maxX,minY,maxY};
    }
    function pickY(f,idx){
      const {minY,maxY}=boundsFor(f);
      const span=Math.max(0,maxY-minY);
      if(span<1)return minY;
      let best=minY+random()*span;
      for(let attempt=0;attempt<4;attempt++){
        const cand=minY+random()*span;
        const tooClose=parts.some((o,j)=>j!==idx && Math.abs((o.toY??o.y)-cand)<span*.24);
        best=cand;
        if(!tooClose)break;
      }
      return best;
    }
    function start(f,idx,override=null){
      const b=boundsFor(f);
      f.from=f.x;f.oldY=f.y;
      f.leg=(f.leg||0)+1;
      if(override){
        f.to=clamp(override.x,b.minX,b.maxX);
        f.toY=clamp(override.y,b.minY,b.maxY);
        f.waveAmp=1.4+random()*1.2;
        const dist=Math.hypot(f.to-f.x,f.toY-f.y);
        f.duration=Math.max(.55,dist/(override.speed||28));
      }else{
        const targetSpan=Math.max(4,b.maxX-b.minX);
        const edge=f.right?b.maxX-random()*Math.min(6,targetSpan*.25):b.minX+random()*Math.min(6,targetSpan*.25);
        f.to=clamp(edge,b.minX,b.maxX);
        f.toY=f.leg<=1?clamp(f.mid+(random()-.5)*3,b.minY,b.maxY):pickY(f,idx);
        f.waveAmp=1.8+random()*1.6;
        const chasing=chaseLeft>0 && (idx===chaserA || idx===chaserB);
        const spd=(12+random()*7)*(chasing?1.5:1);
        f.duration=Math.max(.65,Math.abs(f.to-f.x)/spd);
      }
      f.time=0;f.spin=false;f.pendingTarget=null;
    }
    function reset(){
      parts.length=0;bubbles.length=0;
      chaseTimer=10+random()*4;chaseLeft=0;bubbleTimer=.4;
      for(let i=0;i<3;i++){
        const size=path.scale*[.94,1,.91][i],mid=top+(bottom-top)*(i+.5)/3;
        const f={x:left+(right-left)*[.64,.32,.54][i],mid,y:mid,right:i!==1,scale:size,
          pad:art.w*size*.44,cell:i*32,offset:i*32,clock:0,tempo:1.55+i*.19,waveAmp:1.8,leg:0,pendingTarget:null};
        const b=boundsFor(f);
        f.x=clamp(f.x,b.minX,b.maxX);
        f.y=clamp(f.y,b.minY,b.maxY);
        f.toY=f.y;
        parts.push(f);
      }
      for(let i=0;i<3;i++)start(parts[i],i);
    }
    function attract(px,py){
      const order=parts.map((f,i)=>({i,d:Math.hypot(f.x-px,f.y-py)})).sort((a,b)=>a.d-b.d);
      const count=Math.min(2,order.length);
      for(let k=0;k<count;k++){
        const idx=order[k].i,f=parts[idx],b=boundsFor(f);
        const spread=(k===0?-1:1)*6;
        const tx=clamp(px+spread,b.minX,b.maxX);
        const ty=clamp(py+(k===0?-4:5),b.minY,b.maxY);
        if(Math.abs(tx-f.x)<3 && Math.abs(ty-f.y)<3)continue;
        const wantRight=tx>f.x;
        if(wantRight!==f.right && !f.spin){
          f.spin=true;f.time=0;f.duration=.42;
          f.pendingTarget={x:tx,y:ty,speed:30};
        }else if(f.spin){
          f.pendingTarget={x:tx,y:ty,speed:30};
        }else{
          start(f,idx,{x:tx,y:ty,speed:30});
        }
      }
    }
    reset();
    function advance(dt){
      if(chaseLeft>0){
        chaseLeft=Math.max(0,chaseLeft-dt);
      }else{
        chaseTimer-=dt;
        if(chaseTimer<=0){
          chaseLeft=3.2;
          chaseTimer=10+random()*4;
          chaserA=Math.floor(random()*3);
          chaserB=(chaserA+1+Math.floor(random()*2))%3;
        }
      }
      bubbleTimer-=dt;
      if(bubbleTimer<=0 && bubbles.length<4){
        const bx=left+10+random()*Math.max(4,right-left-20);
        const by=bottom-6-random()*6;
        bubbles.push({x:bx,y:by,r:1.4+random()*1.4,vy:12+random()*9,wobble:random()*Math.PI*2,age:0,life:2.2+random()*1.4});
        bubbleTimer=.55+random()*.75;
      }
      for(let i=bubbles.length-1;i>=0;i--){
        const b=bubbles[i];
        b.age+=dt;b.y-=b.vy*dt;b.x+=Math.sin(b.age*3.2+b.wobble)*5*dt;
        if(b.age>=b.life || b.y<=top+2)bubbles.splice(i,1);
      }
      for(let idx=0;idx<parts.length;idx++){
        const f=parts[idx],b=boundsFor(f);
        f.time+=dt;
        const u=Math.min(1,f.time/f.duration);
        if(f.spin){
          f.cell=f.offset+16+Math.min(15,Math.floor(16*u));
          if(u===1){
            f.right=!f.right;f.cell=f.offset;f.clock=0;
            const pend=f.pendingTarget;
            start(f,idx,pend);
          }
        }else{
          // A short drift at the end of the arc gives each fish a separate rest.
          const t=smooth(Math.min(1,u/.86));
          f.x=clamp(f.from+(f.to-f.from)*t,b.minX,b.maxX);
          const y=f.oldY+(f.toY-f.oldY)*t+(f.waveAmp||1.8)*Math.sin(t*Math.PI)*(f.right?1:-1);
          f.y=clamp(y,b.minY,b.maxY);
          const chasing=chaseLeft>0 && (idx===chaserA || idx===chaserB);
          f.clock+=dt*f.tempo*(chasing?1.35:1)*(.35+.8*Math.sin(t*Math.PI));
          f.cell=f.offset+Math.floor(f.clock*16)%16;
          if(u===1){
            f.y=clamp(f.y,b.minY,b.maxY);
            f.spin=true;f.time=0;f.duration=chasing?.45:(.57+random()*.33);
          }
        }
      }
    }
    return {parts,bubbles,advance,reset,attract};
  }
  function create({path,art,house,exclusions=[]},atlas,seed=crypto.getRandomValues(new Uint32Array(1))[0]){
    const {w,h,base,cells}=art, {home,scale,wheel,cycles,landing=home}=path;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const fish=path.water && aquarium(path,art,random),bird=path.perch,cat=path.id==='macka';
    const stride=art.stride*scale, rimScale=.93;
    let x=home[0],y=home[1],right=!!wheel,angle=0,cell=0,previous=-1,lift=0;
    let action=null,elapsed=0,queue=[],reduced=false,cycleCount=0,lastScenario=-1;
    let pendingReact=null,clock=0,lastSfxAt=-1,noteSpawn=0;
    const particles=[];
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
    function pushParticle(kind,px,py,vx,vy,life,size,color){
      if(particles.length>=16)particles.shift();
      particles.push({kind,x:px,y:py,vx,vy,age:0,life,size,color});
    }
    function spawnReactionParticles(px,py){
      if(fish){
        const [l,t,r,b]=path.water;
        const bx=clamp(px,l+4,r-4),by=clamp(py,t+10,b-4);
        for(let i=0;i<6;i++){
          pushParticle('bubble',bx+(random()-.5)*12,by+(random()-.5)*6,(random()-.5)*10,-(18+random()*16),.9+random()*.6,1.8+random()*1.8,'#e8f9ff');
        }
        return;
      }
      if(bird){
        const sy=y-scale*base*.42;
        for(let i=0;i<3;i++){
          pushParticle('note',x+(random()-.5)*18,sy-6,(random()-.5)*16,-(20+random()*10),1.1+random()*.4,10+random()*2,i%2?'#ffd166':'#ff9f43');
        }
        pushParticle('star',x+(random()-.5)*22,sy-12,(random()-.5)*14,-14,.75,5,'#fff2b2');
        return;
      }
      const sy=y-scale*base*(wheel?.55:.52);
      const heartColors=['#ff5f7e','#ff85a1','#ffa6b8'];
      for(let i=0;i<3;i++){
        pushParticle('heart',x+(random()-.5)*24,sy-i*3,(random()-.5)*18,-(22+random()*12),1.0+random()*.35,5.5+random()*2.5,heartColors[i%3]);
      }
      pushParticle('star',x+(random()-.5)*30,sy-4,(random()-.5)*16,-16,.75,5,'#ffe680');
    }
    function emitSfx(){
      if(clock-lastSfxAt<.25 && lastSfxAt>=0)return;
      lastSfxAt=clock;
      const sfx=PET_SFX[path.id];
      if(sfx && typeof document!=="undefined" && typeof CustomEvent!=="undefined"){
        try{document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:sfx}));}catch{}
      }
    }
    function pickScenario(count){
      if(cycleCount===0)return 0;
      let s=Math.floor(random()*count);
      if(count>1 && s===lastScenario)s=(s+1)%count;
      return s;
    }
    function route(){
      if(bird){
        const sc=pickScenario(5);
        lastScenario=sc;cycleCount++;
        const hop=(from,to)=>queue.push({key:'prelet',duration:.34,from,to});
        const spot=frac=>[home[0]+bird*frac,home[1]];
        if(sc===0){
          const side=random()<.5?-1:1;
          const target=spot((.67+.33*random())*side);
          queue.push({key:'pokoj',duration:1.13+random()*.67});
          hop(home,target);
          queue.push({key:'hlada',duration:1.65+random()*.7},{key:'kridla',duration:1.11});
          hop(target,home);
          queue.push({key:'pokoj',duration:1.18+random()*2});
        }else if(sc===1){
          const pL=spot(-(.72+.22*random())),pR=spot(.72+.22*random());
          queue.push({key:'pokoj',duration:.9+random()*.5});
          hop(home,pL);
          queue.push({key:'hlada',duration:1.2+random()*.5});
          hop(pL,pR);
          queue.push({key:'kridla',duration:1.15},{key:'hlada',duration:.9+random()*.4});
          hop(pR,home);
          queue.push({key:'pokoj',duration:1.4+random()*1.5});
        }else if(sc===2){
          const side=random()<.5?-1:1;
          const target=spot((.6+.3*random())*side);
          queue.push({key:'pokoj',duration:.8+random()*.4});
          hop(home,target);
          queue.push({key:'hlada',duration:1.0+random()*.4});
          queue.push({key:'sing',duration:1.9+random()*.6});
          queue.push({key:'hlada',duration:.85});
          hop(target,home);
          queue.push({key:'pokoj',duration:1.5+random()*1.5});
        }else if(sc===3){
          const side=random()<.5?-1:1;
          const target=spot((.68+.26*random())*side);
          queue.push({key:'turn',faceRight:side>0,duration:.08});
          queue.push({key:'hlada',duration:1.25+random()*.5});
          queue.push({key:'kridla',duration:1.0},{key:'kridla',duration:1.0});
          hop(home,target);
          queue.push({key:'pokoj',duration:1.1+random()*.6});
          hop(target,home);
          queue.push({key:'pokoj',duration:1.3+random()*1.4});
        }else{
          const side=random()<.5?-1:1;
          const t1=spot(.5*side),t2=spot(-(.72+.22*random())*side);
          queue.push({key:'pokoj',duration:.85+random()*.4});
          hop(home,t1);
          queue.push({key:'hlada',duration:1.8+random()*.6});
          queue.push({key:'turn',faceRight:side<0,duration:.08});
          hop(t1,t2);
          queue.push({key:'kridla',duration:1.1});
          hop(t2,home);
          queue.push({key:'pokoj',duration:1.4+random()*1.6});
        }
        return;
      }
      if(!available.length){queue.push({key:'pokoj',duration:3});return;}
      let n=Math.floor(random()*available.length);
      if(n===previous)n=(n+1)%available.length;
      previous=n;
      const steps=available[n],baseSpeed=(wheel?47:cat?88:94)*(.9+.20*random());
      const goal=[landing[0]+(wheel?1:-1)*stride*steps,landing[1]];
      const walk=(from,cnt,spd=baseSpeed)=>queue.push({key:'krok',from,steps:cnt,duration:stride*cnt/spd});
      const jump=(from,to)=>queue.push({key:'skok',from,to,duration:wheel?.30:.56});
      const hop=liftPx=>queue.push({key:'hop',duration:wheel?.32:.42,hopLift:liftPx});
      const kuk=dur=>queue.push({key:'kuk',duration:dur});
      const add=(key,duration,reverse=false)=>queue.push({key,duration,reverse});

      if(wheel){
        const sc=pickScenario(4);
        lastScenario=sc;cycleCount++;
        add('pokoj',1.40+random()*.50);
        if(sc===0){
          walk(home,steps);
          jump(goal,path.rim);
          const turns=8+Math.floor(random()*4);
          queue.push({key:'krok',duration:turns/2.7,run:true,steps:turns,initial:angle});
          add('obrat',.57);jump(path.rim,goal);walk(goal,steps);
          add('cuch',1.18);add('cisti',1.46);add('obrat',.56);
        }else if(sc===1){
          walk(home,steps,baseSpeed*1.18);
          jump(goal,path.rim);
          const turns=13+Math.floor(random()*5);
          queue.push({key:'krok',duration:turns/3.8,run:true,turbo:true,steps:turns,initial:angle});
          add('pokoj',.42);
          queue.push({key:'krok',duration:4/3.6,run:true,turbo:true,steps:4});
          add('obrat',.57);jump(path.rim,goal);walk(goal,steps);
          add('cisti',1.46);add('obrat',.56);
        }else if(sc===2){
          add('cuch',1.15);hop(11);kuk(1.35);
          add('cisti',1.45);add('cisti',1.35);add('pokoj',1.2+random()*.6);
        }else{
          walk(home,steps);
          add('cuch',1.05);
          jump(goal,path.rim);
          const turns=5+Math.floor(random()*3);
          queue.push({key:'krok',duration:turns/2.35,run:true,steps:turns,initial:angle});
          add('obrat',.57);jump(path.rim,goal);walk(goal,steps);
          kuk(1.25);add('cisti',1.42);add('obrat',.56);
        }
        add('pokoj',2+random()*4);
        return;
      }

      const sc=pickScenario(5);
      lastScenario=sc;cycleCount++;
      const hopLift=cat?34:24;
      const startWalk=sc===4?(2.6+random()*.6):(1.40+random()*.50);
      add('pokoj',startWalk);
      add('vstan',cat?.94:.58);
      if(path.bed)jump(home,landing);
      if(sc===0){
        walk(landing,steps,baseSpeed);
        add('cuch',(cat?1.88:1.1)+random()*.45);
        add('obrat',.88);
        walk(goal,steps,baseSpeed);
      }else if(sc===1){
        const outSpd=cat?baseSpeed*.78:baseSpeed*1.22;
        const backSpd=cat?baseSpeed*1.12:baseSpeed*1.18;
        walk(landing,steps,outSpd);
        if(cat){add('cuch',1.1);hop(hopLift);}
        else{hop(hopLift);add('cuch',.95);add('cuch',.95);}
        add('obrat',.88);
        walk(goal,steps,backSpd);
      }else if(sc===2){
        if(steps>=2){
          const s1=Math.floor(steps/2),s2=steps-s1;
          const mid=[landing[0]-stride*s1,landing[1]];
          walk(landing,s1,baseSpeed);
          kuk(cat?1.45:1.35);
          walk(mid,s2,baseSpeed);
        }else{
          walk(landing,steps,baseSpeed);
          kuk(cat?1.45:1.35);
        }
        add('cuch',cat?1.2:1.05);add('cuch',cat?1.1:.95);
        add('obrat',.88);
        walk(goal,steps,baseSpeed);
      }else if(sc===3){
        if(steps>=4){
          const s1=Math.floor(steps/2),s2=steps-s1;
          const mid=[landing[0]-stride*s1,landing[1]];
          walk(landing,s1,baseSpeed);
          add('cuch',1.05);
          walk(mid,s2,baseSpeed);
          if(!cat)hop(hopLift);
          add('obrat',.88);
          if(cat){
            walk(goal,s2,baseSpeed);
            kuk(1.3);
            walk(mid,s1,baseSpeed);
          }else{
            walk(goal,steps,baseSpeed);
          }
        }else{
          walk(landing,steps,baseSpeed);
          add('cuch',1.15);hop(hopLift);
          add('obrat',.88);
          walk(goal,steps,baseSpeed);
        }
      }else{
        const sShort=Math.min(steps,available[0]||steps);
        const shortGoal=[landing[0]-stride*sShort,landing[1]];
        walk(landing,sShort,baseSpeed*.92);
        if(!cat)kuk(1.25);
        add('cuch',1.2+random()*.35);
        add('obrat',.88);
        walk(shortGoal,sShort,baseSpeed*.92);
      }
      if(path.bed)jump(landing,home);
      add('obrat',.88);add('vstan',cat?1.04:.65,true);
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
    function handlePendingReact(){
      const pr=pendingReact;
      pendingReact=null;
      if(!pr || reduced)return;
      if(fish){
        fish.attract(pr.px,pr.py);
        return;
      }
      if(bird){
        if(!action || action.key==='pokoj' || action.key==='hlada'){
          queue.unshift({key:'sing',duration:1.35});
          queue.unshift({key:'kridla',duration:.95});
          elapsed=0;action=null;
        }
        return;
      }
      if(wheel){
        if(action?.run){
          action.turbo=true;
        }else if(!action || action.key==='pokoj' || action.key==='cuch' || action.key==='cisti'){
          queue.unshift({key:'hop',duration:.32,hopLift:11});
          elapsed=0;action=null;
        }
        return;
      }
      if(!action || action.key==='pokoj'){
        queue.unshift({key:'perk',duration:.65});
        elapsed=0;action=null;
      }else if(action.key==='cuch'){
        queue.unshift({key:'hop',duration:.42,hopLift:cat?34:24});
        elapsed=0;action=null;
      }else if(action.key==='krok'){
        if(queue[0]?.key!=='hop')queue.unshift({key:'hop',duration:.40,hopLift:cat?34:24});
      }
    }
    function advanceParticles(dt){
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];
        p.age+=dt;
        p.x+=p.vx*dt;p.y+=p.vy*dt;
        if(p.kind==='heart'||p.kind==='note')p.x+=Math.sin(p.age*5.5+i)*8*dt;
        if(p.kind==='bubble')p.x+=Math.sin(p.age*4+i)*6*dt;
        if(p.age>=p.life)particles.splice(i,1);
      }
    }
    function react(px,py){
      if(reduced)return;
      pendingReact={px,py};
      spawnReactionParticles(px,py);
      emitSfx();
    }
    function advance(dt,reduce){
      clock+=dt;
      if(fish){
        if(reduce && !reduced){fish.reset();pendingReact=null;particles.length=0;x=home[0];y=home[1];}
        if(!reduce){
          if(pendingReact && dt>0)handlePendingReact();
          if(dt>0){fish.advance(dt);advanceParticles(dt);x=fish.parts[0].x;y=fish.parts[0].y;}
        }
        cell=fish.parts[0].cell;reduced=reduce;return;
      }
      if(reduce){
        if(!reduced){
          queue=[];action=null;elapsed=lift=0;right=!!wheel;x=home[0];y=home[1];cell=0;
          cycleCount=0;lastScenario=-1;pendingReact=null;particles.length=0;reduced=true;
        }
        return;
      }
      reduced=false;
      if(pendingReact && dt>0)handlePendingReact();
      if(dt>0)advanceParticles(dt);
      do {
        if(!action){
          if(!queue.length)route();
          action=queue.shift();
          if(action.run && action.initial===undefined)action.initial=angle;
          if(action.key==='prelet' && action.to[0]!==action.from[0])right=action.to[0]>action.from[0];
          if(action.key==='turn')right=action.faceRight;
        }
        const {key,duration,from,to,reverse}=action;
        const t=Math.min(dt,duration-elapsed),u=Math.min(1,(elapsed+t)/duration);
        if(key==='krok'){
          stepPose(u);
        }else if(key==='kuk'){
          const [start,count]=cells.obrat;
          const p=u<.28?(u/.28)*.48:u>.72?((1-u)/.28)*.48:.48;
          cell=start+Math.min(count-1,Math.floor(count*p));
        }else if(key==='hop'){
          const [start,count]=cells.skok;
          cell=start+Math.min(count-1,Math.floor(count*u));
          lift=4*u*(1-u)*(action.hopLift||24);
          y=action.baseY!==undefined?action.baseY-lift:y;
          if(action.baseY===undefined){action.baseY=y+lift;y=action.baseY-lift;}
        }else if(key==='sing'){
          const [start,count]=cells.kridla;
          cell=start+Math.min(count-1,Math.floor(count*((u*2)%1)));
          noteSpawn-=t;
          if(noteSpawn<=0){
            pushParticle('note',x+(random()-.5)*14,y-scale*base*.46,(random()-.5)*14,-22,1.1,10,random()<.5?'#ffd166':'#ff9f43');
            noteSpawn=.52;
          }
        }else if(key==='perk'){
          const [start,count]=cells.vstan;
          const p=u<.5?(u/.5)*.75:((1-u)/.5)*.75;
          cell=start+Math.min(count-1,Math.floor(count*p));
        }else if(key==='turn'){
          cell=cells.pokoj[0];
        }else{
          const [start,count]=cells[key];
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
          if(key==='obrat'){right=!right;cell=cells.obrat[0];}
          if(key==='skok'||key==='prelet'){[x,y]=to;lift=0;}
          if(key==='hop'){y=action.baseY;lift=0;}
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
    function drawParticle(ctx,p){
      const fade=Math.max(0,1-p.age/p.life);
      ctx.save();
      ctx.globalAlpha=fade*(p.kind==='bubble'?.78:.95);
      ctx.translate(p.x,p.y);
      if(p.kind==='heart'){
        const s=p.size*(.75+.35*Math.sin(Math.min(1,p.age*4)*Math.PI/2));
        ctx.fillStyle=p.color;
        ctx.beginPath();
        ctx.moveTo(0,s*.45);
        ctx.bezierCurveTo(-s*1.0,-s*.1,-s*.9,-s*.95,0,-s*.3);
        ctx.bezierCurveTo(s*.9,-s*.95,s*1.0,-s*.1,0,s*.45);
        ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.55)';
        ctx.beginPath();ctx.arc(-s*.28,-s*.34,s*.16,0,Math.PI*2);ctx.fill();
      }else if(p.kind==='note'){
        ctx.font='bold '+Math.round(p.size)+'px sans-serif';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.strokeStyle='rgba(40,28,12,.55)';ctx.lineWidth=2;
        ctx.strokeText(p.age>.4?'♫':'♪',0,0);
        ctx.fillStyle=p.color;
        ctx.fillText(p.age>.4?'♫':'♪',0,0);
      }else if(p.kind==='bubble'){
        ctx.strokeStyle=p.color;ctx.lineWidth=1.1;
        ctx.beginPath();ctx.arc(0,0,p.size,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle='rgba(255,255,255,.65)';
        ctx.beginPath();ctx.arc(-p.size*.32,-p.size*.32,p.size*.26,0,Math.PI*2);ctx.fill();
      }else{
        const s=p.size*(.8+.2*Math.sin(p.age*12));
        ctx.fillStyle=p.color;
        ctx.beginPath();
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4,rr=i%2?s*.32:s;
          if(i)ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);
          else ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);
        }
        ctx.closePath();ctx.fill();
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
      if(action?.turbo && !reduced){
        ctx.strokeStyle='rgba(255,246,196,.42)';
        ctx.lineWidth=1.6;
        for(let k=0;k<3;k++){
          const a0=k*(Math.PI*2/3);
          ctx.beginPath();ctx.arc(0,0,18,a0,a0+.85);ctx.stroke();
        }
      }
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
        for(const bub of fish.bubbles){
          drawParticle(ctx,{kind:'bubble',x:bub.x,y:bub.y,size:bub.r,age:bub.age,life:bub.life,color:'#d8f5ff'});
        }
        for(const f of fish.parts)paintPose(ctx,map,night,room,f.x,f.y,f.cell,f.right,f.scale);
        for(const p of particles)drawParticle(ctx,p);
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
      for(const p of particles)drawParticle(ctx,p);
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
    return {draw,advance,hit,near,react,debug,bounds,get x(){return x;},get y(){return y;},get angle(){return angle;},get cell(){return cell;},
      get right(){return right;},get running(){return !!action?.run;},get fish(){return fish?.parts;},
      get depth(){return y+lift;},get phase(){return action?.key;},get particles(){return particles;}};
  }
  return {plan,create};
})();
