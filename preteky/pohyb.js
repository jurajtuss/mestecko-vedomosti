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
  return {s,lane,x:x-y0/d*lane,y:y+x0/d*lane,fx:x0/d,fy:y0/d};
 }
 const stops=ROUTE_K5.anchors.map(a=>a.s).concat(T);
 const grid=K4_SCENA.shots.START.cars.map(c=>({s:c.s-T,lane:Math.sign(c.lateral)*1.16}));
 function create(ids,stages=[0,0,0,0]){
 const model=ids.map((id,i)=>K7Auta.cars[id].models[stages[i]]);
 const nose=model.map(x=>x.nose),width=model.map(x=>x.xmax-x.xmin),length=model.map(x=>x.nose+x.rear);
 const marker=ROUTE_K5.anchors[0],fx=marker.forward[0],fy=marker.forward[1],mx=marker.location[0],my=marker.location[1];
 function front(i,p){
  const origin=(p.x-mx)*fx+(p.y-my)*fy, lateral=p.fy*fx-p.fx*fy,forward=p.fx*fx+p.fy*fy;
  return origin+Math.max(...model[i].hull.map(([x,z])=>x*lateral-z*forward));
 }
 function goal(i,lane){
  let a=T-4.1,b=T-.4;
  for(let n=0;n<36;n++){const q=(a+b)/2;if(front(i,pose(q,lane))>=0)b=q;else a=q;}
  return (a+b)/2;
 }
 const ramp=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>x*x*(3-2*x);
 const order=tot=>tot.map((t,i)=>({t,i})).sort((a,b)=>a.t-b.t||a.i-b.i).map(p=>p.i);
 const base=[0,1,2,3],gap=6.0;
 const queue=(lead,order=base,lane=0)=>base.map(i=>({s:lead-order.indexOf(i)*gap,lane}));
 const FILL=-1.11, PASS=1.11;
 const fitLane=(s,sign)=> {
  const a=at(s-5),b=at(s),c=at(s+5),u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]];
  const angle=Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]));
  return sign*(.58+.515*clamp((.36-angle)/.22));
 };
 function stopping(index,tot){
  if(index===0)return grid.map(o=>pose(o.s,o.lane));
  if(index===10)return finishing(tot);
  return queue(stops[index]-.8).map(o=>pose(o.s,o.lane));
 }
 function finishing(tot){
  const sorted=order(tot);
  return base.map(i=>{
   const rank=sorted.indexOf(i);
   return pose(T+2.55+(3-rank)*gap,rank%2?FILL:PASS);
  });
 }
 // At a checkpoint the narrow ring has a fixed, generously spaced visual queue.
 // Timing still moves each model by a bounded amount inside its slot. Only the broad
 // final straight is used for safely visualizing the authoritative finishing order.
 function early(index,before,after,clock) {
  const first=Math.min(...before),starts=before.map(t=>t-first),ends=after.map(t=>t-first);
  const max=Math.max(...ends), p=clamp(clock/max),a=stopping(index,before),b=stopping(index+1,after);
  if(p===0)return a;if(p===1)return b;
  return a.map((q,i)=>{
   const own=clamp((clock-starts[i])/(ends[i]-starts[i]));
   const gain=(own-p)*Math.sin(Math.PI*p)*.78;
   if(index===0){
    // Leave the two-column grid as a signed pair until the longitudinal slots are separated.
    const stagger=.38;
    if(p<stagger){
     const u=p/stagger,d=[11.05,6.30,4.75,0][i]*u;
     return pose(q.s+d,q.lane);
    }
    const u=(p-stagger)/(1-stagger),lane=q.lane*(1-smooth(clamp(u*2.7)));
    return pose(ramp(q.s+[11.05,6.30,4.75,0][i],b[i].s,u)+gain,lane);
   }
   return pose(ramp(q.s,b[i].s,p)+gain,0);
  });
 }
 const lineCross=model.map((_,i)=>[goal(i,FILL),goal(i,PASS)]);
 function finish(index,before,after,clock){
  const least=Math.min(...before),end=after.map(t=>t-least),firstCross=Math.min(...end),rank=order(after);
  const readyTime=.63*firstCross;
  const sequence=[], start=stopping(9,before), sorted=[...base];
  let leading=T-25.75;
  let from=queue(leading,base,FILL);
  // Begin on the same centreline as the previous checkpoint and move to one rail on the straight.
  sequence.push({a:start,b:from,weight:1.75});
  for(let i=0;i<3;i++){
   const j=sorted.indexOf(rank[i]);
   if(i===j)continue;
   const candidate=rank[i],up=from.map((q,v)=>({...q,lane:v===candidate?PASS:q.lane}));
   sequence.push({a:from,b:up,weight:.62});
   sorted.splice(j,1);sorted.splice(i,0,candidate);
   leading+=gap+.28;
   const target=queue(leading,sorted,FILL),across=target.map((q,v)=>({...q,lane:v===candidate?PASS:q.lane}));
   sequence.push({a:up,b:across,weight:1.54},{a:across,b:target,weight:.62});
   from=target;
  }
  const aligned=from.map((q,i)=>({...q,lane:rank.indexOf(i)%2?FILL:PASS}));
  sequence.push({a:from,b:aligned,weight:.65});
  const weights=sequence.reduce((x,k)=>x+k.weight,0);
  if(clock<=readyTime){
   let t=clock/readyTime*weights;
   for(const a of sequence){
    if(t<=a.weight)return a.a.map((q,i)=>{
     const u=smooth(clamp(t/a.weight)),s=ramp(q.s,a.b[i].s,u),lane=ramp(q.lane,a.b[i].lane,u);
     return pose(s, lane);
    });
    t-=a.weight;
   }
   return aligned.map(q=>pose(q.s,q.lane));
  }
  const done=finishing(after);
  return aligned.map((q,i)=>{
   const line=lineCross[i][q.lane===PASS?1:0];
   const p=(clock-readyTime)/(end[i]-readyTime);
   let pos;
   if(p<=1){
    // Keep early approaches ordered; actual model arrival remains exactly end[i].
    // Squared pace spreads distant finishers without needing an invented route.
    pos=ramp(q.s,line,p*p);
   }else{
    pos=ramp(line,done[i].s,smooth(clamp((clock-end[i])/36)));
   }
   return pose(pos,q.lane);
  });
 }
 function stage(index,before,after,clock){return index===9?finish(index,before,after,clock):early(index,before,after,clock);}
 function duration(index,before,after){return Math.max(...after)-Math.min(...before)+(index===9?55:0);}
 function crossings(after){return order(after).map(i=>({i,t:after[i]}));}
 return {T,stops,nose,width,length,model,front,pose,stopping,stage,duration,crossings};
 }
 return {T,stops,pose,create};
})();
