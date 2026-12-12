"use strict";
const K5Motion=(()=>{
 const T=ROUTE_K5.model_arc_m, ring=ROUTE_K5.centers,N=ring.length, step=T/N;
 const at=s=>{
  const z=((s%T)+T)%T/step,j=Math.floor(z),k=z-j;
  const a=ring[j],b=ring[(j+1)%N];return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
 };
 function pose(s,lane=0){
  const [x,y]=at(s),a=at(s-.85),b=at(s+.85);
  const x0=b[0]-a[0],y0=b[1]-a[1],d=Math.hypot(x0,y0);
  const u=at(s-2),v=at(s+2),curvature=Math.abs((x-u[0])*(v[1]-y)-(y-u[1])*(v[0]-x))/8;
  const offset=lane*(1+.26*Math.min(1,Math.max(0,(curvature-.065)/.15)));
  return {s,lane,x:x-y0/d*offset,y:y+x0/d*offset,fx:x0/d,fy:y0/d};
 }
 const stops=ROUTE_K5.anchors.map(a=>a.s).concat(T);
 const grid=K4_SCENA.shots.START.cars.map(c=>({s:c.s-T,lane:Math.sign(c.lateral)*1.16}));
 function create(ids,stages=[0,0,0,0]){
 const model=ids.map((id,i)=>K7Auta.cars[id].models[stages[i]]);
 const nose=model.map(x=>x.nose*.8),width=model.map(x=>(x.xmax-x.xmin)*.8),length=model.map(x=>(x.nose+x.rear)*.8);
 const marker=ROUTE_K5.anchors[0],fx=marker.forward[0],fy=marker.forward[1],mx=marker.location[0],my=marker.location[1];
 function front(i,p){
  const origin=(p.x-mx)*fx+(p.y-my)*fy, lateral=p.fy*fx-p.fx*fy,forward=p.fx*fx+p.fy*fy;
  return origin+Math.max(...model[i].hull.map(([x,z])=>.8*(x*lateral-z*forward)));
 }
 function goal(i,lane){
  let a=T-4.1,b=T-.4;
  for(let n=0;n<36;n++){const q=(a+b)/2;if(front(i,pose(q,lane))>=0)b=q;else a=q;}
  return (a+b)/2;
 }
 const ramp=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x);
 const order=tot=>tot.map((t,i)=>({t,i})).sort((a,b)=>a.t-b.t||a.i-b.i).map(p=>p.i);
 const ids4=[0,1,2,3], rail=1.09, pitch=6.9;
 const lane=k=>k%2?-rail:rail;
 // Keep the entire field within a single sector. Gap compression is monotone
 // and uses the same model tenths as the split display. A dead heat is abreast.
 function slots(times,finish=false){
   const sorted=order(times),out=[];
   for(let j=0;j<4;){
     const dt=j?times[sorted[j]]-times[sorted[j-1]]:0;
     let size=1;
     while(j+size<4&&times[sorted[j+size]]===times[sorted[j]])size++;
     // A shared time is one row. On the narrow curves use the next row
     // for a third car. At the line the full width of the straight is free.
     if(!finish)size=Math.min(2,size);
     const previous=out.at(-1),clear=j>1?out[j-2].back+pitch:0;
     const back=Math.max(clear,(previous?.back||0)+10.6*dt/(24+dt),
       j&&(size>1||previous.wide)?previous.back+pitch:0);
     for(let k=0;k<size;k++){
       const rail=size===4?[2.64,-2.64,.88,-.88][k]:size===3?(j%2?-1:1)*[1.9,-1.9,0][k]:lane(j+k);
       out.push({id:sorted[j+k],lane:rail,back,wide:size>2});
     }
     j+=size;
   }
   return out;
 }
 function stopping(index,tot){
   if(!index)return grid.map(o=>pose(o.s,o.lane));
   const out=[];
   for(const a of slots(tot)){
     const s=index===10?goal(a.id,a.lane)+36-a.back:stops[index]-a.back;
     out[a.id]=pose(s,a.lane);
   }
   return out;
 }
 // Odd/even transposition only swaps adjacent cars. Choose the shorter of the
 // two schedules. Neighbours cross on opposite rails, never by swapping poses.
 function plan(before,after){
   const target=order(after);
   function trial(parity){
     const rows=[order(before)];
     for(let k=0;k<4;k++){
       const next=rows.at(-1).slice();
       for(let i=(parity+k)%2;i<3;i+=2){
         if(target.indexOf(next[i])>target.indexOf(next[i+1]))
           [next[i],next[i+1]]=[next[i+1],next[i]];
       }
       if(next.some((v,i)=>v!==rows.at(-1)[i]))rows.push(next);
     }
     return rows;
   }
   const a=trial(0),b=trial(1);return a.length<=b.length?a:b;
 }
 // Positions are always sampled from an immutable plan, including on resize
 // or after a reload. Stage clock is for playback only.
 function makeLeg(ix,before,after){
   const rows=plan(before,after),start=stopping(ix,before),end=stopping(ix+1,after);
   const count=rows.length-1,final=ix===9;
   const frames=[],a=stops[ix],b=stops[ix+1];
   const push=(p,points)=>frames.push({p,points});
   push(0,start);
   const first=ix===0?.2:.15,last=final?.50:.73;
   const pack=(t,order,rails)=>ids4.map(id=>({s:ramp(a,b,t)-(ix?pitch:4.35)*order.indexOf(id),lane:lane(rails.indexOf(id))}));
   if(count){
     let t=first;
     push(t,pack(t,rows[0],rows[0]));
     const span=(last-first)/(count-.26);
     for(let j=1;j<=count;j++){
       t+=.74*span;
       push(t,pack(t,rows[j],rows[j-1]));
       if(j<count){
         t+=.26*span;
         push(t,pack(t,rows[j],rows[j]));
       }
     }
   }else if(!ix){
     push(first,pack(first,rows[0],rows[0]));
   }
   if(count)push(last+.105,pack(last+.105,rows.at(-1),rows.at(-1)));
   let lastFrame=frames.length;
   if(final){
     const lineup=slots(after,true),wide=lineup.some(q=>q.wide);
     const line=offset=>{
       const points=[];
       for(const q of lineup)points[q.id]={s:goal(q.id,q.lane)+offset-q.back,lane:q.lane};
       return points;
     };
     // Establish lateral clearance before drawing level. Keep exactly the
     // same longitudinal travel until the last tied nose has crossed.
     if(wide){
       const fan=pack(.63,rows.at(-1),rows.at(-1));
       for(const q of lineup)fan[q.id].lane=q.lane;
       push(.63,fan);
     }
     lastFrame=frames.length;
     push(.68,line(-4));
     if(wide){
       push(.83,line(11));
       const separate=end.map(({s,lane})=>({s:s-7,lane}));
       for(const q of lineup)separate[q.id].lane=q.lane;
       push(.94,separate);
     }
   }
   push(1,end);
   // Reserve enough forward travel for every exchange before distributing
   // the spare distance. A car on the yielding rail never rolls backwards.

   const shift=(row,amount)=>row.points.forEach(q=>q.s+=amount);
   const room=(left,right)=>Math.min(...right.points.map((r,k)=>r.s-left.points[k].s));
   for(let j=1;j<lastFrame;j++)shift(frames[j],-room(frames[j-1],frames[j]));
   const spare=room(frames[lastFrame-1],frames[lastFrame]);
   for(let j=1;j<lastFrame;j++)shift(frames[j],spare*frames[j].p/frames[lastFrame].p);
   // Monotone cubic interpolation, preserving each checkpoint with zero
   // endpoint velocity. Shared easing of offsets keeps neighbours separated.
   return p=>{
     if(p<=0)return start;
     if(p>=1)return end;
     let j=1;while(p>frames[j].p)j++;
     const left=frames[j-1],right=frames[j],t=(p-left.p)/(right.p-left.p);
     const u=smooth(t);
     return left.points.map((q,i)=>{
       const to=right.points[i];
       const cruise=Math.min(...right.points.map((r,k)=>r.s-left.points[k].s));
       const rate=Math.max(0,Math.min(cruise,(b-a)*(right.p-left.p)));
       const s=ramp(q.s,to.s,u)+rate*((j>1?t*(1-t)**2:0)-(j<frames.length-1?t*t*(1-t):0));
       return pose(s,ramp(q.lane,to.lane,u));
     });
   };
 }
 const duration=index=>[5000,4800,5900,4500,4600,6600,5800,5600,5100,7000][index];
 let lastKey='',sample;
 function stage(index,before,after,clock){
   const key=[index,...before,...after].join('/');
   if(key!==lastKey){sample=makeLeg(index,before,after);lastKey=key;}
   return sample(clamp(clock/duration(index)));
 }
 function crossings(after){return order(after).map(i=>({i,t:after[i]}));}
 return {T,stops,nose,width,length,model,front,pose,stopping,stage,duration,crossings};
 }
 return {T,stops,pose,create};
})();
