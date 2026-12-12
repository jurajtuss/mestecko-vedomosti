const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const load=name=>fs.readFileSync(__dirname+'/../preteky/'+name+'.js','utf8');
const {E,M,R,A}=vm.runInNewContext(['trasa','k4-scena','auta','pohyb','engine','stav-kola'].map(load).join('\n')+'\n;({E:RaceK3,M:K5Motion,R:K5Race,A:K7Auta})');
const sum=a=>a.reduce((x,y)=>x+y,0);
function run(stage,answers,save9=false,field=R.opponents(stage,'roadster',{})){
 const used=answers.map((a,i)=>save9&&i>=8?i===9:a);
 const times=[0,0,0,0],order=[],splits=[times.slice()];
 answers.forEach((v,n)=>{
   times[0]+=E.time(n,v,stage,used[n]);field.forEach((r,i)=>times[i+1]+=r.times[n]);
   order.push(E.rank(times,0));splits.push(times.slice());
 });
 return {order,times,splits};
}
const ref=run(0,E.vector('0011111111')),tactic=E.vector('1010111110');
assert.deepEqual(ref.order,[4,4,4,4,4,3,3,2,1,1]);assert.deepEqual(ref.times,[859,938,1030,1126]);
for(const [late,expected] of [[false,959],[true,936]])assert.equal(run(1,tactic,late).times[0],expected);
assert.equal(E.parts[9].boost-E.parts[8].boost,23);
let pairs=0,steps=0;
function overlap(a,b,w,h,i,j){
 // Separating axes of the two oriented car bounding boxes (metres).
 for(const p of [a,b])for(const side of [0,1]){
   const x=side?-p.fy:p.fx,y=side?p.fx:p.fy;
   const radius=(q,k)=>(Math.abs(q.fx*x+q.fy*y)*h[k]+Math.abs(q.fy*x-q.fx*y)*w[k])/2;
   if(Math.abs(x*(a.x-b.x)+y*(a.y-b.y))>radius(a,i)+radius(b,j))return false;
 }
 return true;
}
function sample(path,splits){
 let stop;
 for(let ix=0;ix<10;ix++){
   const prev=splits[ix],next=splits[ix+1],end=path.duration(ix);
   let last=null;
   for(let f=0;f<=120;f++){
     const points=path.stage(ix,prev,next,f*end/120);steps++;
     if(!f&&stop)assert.deepEqual(points,stop);
     for(let i=0;i<4;i++){
       for(let j=0;j<i;j++){
         pairs++;
         if(overlap(points[i],points[j],path.width,path.length,i,j))
           throw Error(JSON.stringify({ix,f,i,j,points,prev,next}));
       }
       if(f===120)for(let k=0;k<4;k++)if(next[k]<next[i])assert.ok(points[k].s>points[i].s);
     }
     if(last)for(let k=0;k<4;k++)assert.ok(points[k].s>=last[k].s-.001);
     last=points;
   }
   stop=last;
 }
}
let games=0;
for(const own of Object.keys(A.cars))for(let tier=0;tier<=5;tier++){
 const opponents=R.drawField(tier,own,'test');
 const path=M.create([own,...opponents.map(p=>p.id)],[tier,...opponents.map(p=>p.tier)]);
 if(own==='roadster'&&!tier)sample(path,ref.splits);
 for(let b=0;b<6;b++){
   const seed='round-'+b;
   const field=R.drawField(tier,own,seed);
   assert.deepEqual(field,R.drawField(tier,own,seed));
   assert.notDeepEqual(field,R.drawField(tier,own,seed+'A'));
   const scores=E.parts.map((_,i)=>field.map(z=>z.times[i]));
   assert.ok(scores.every(([a,t,c],i)=>[0,4,9].includes(i)?a<t&&a<c:t<a&&t<c));
   assert.ok(field.every(o=>sum(o.times)>sum(E.parts.map((_,n)=>E.time(n,true,0,true)))));
   const r=run(tier,E.vector(['0000000000','1111111111','0011111111','1010111110','1101101101','1110011011'][b]),false,field);
   sample(path,r.splits);games++;
 }
}
console.log({games,steps,pairs,reference:ref.order,finish:ref.times,s1:[run(1,tactic).times[0],run(1,tactic,true).times[0]]});
// Confirm a dead heat from body geometry at the finish line, independently
// of the standings and minimap. Include second place and multiple ties.
function checkLine(path,prev,next){
 const d=path.duration(9);
 const crossing=next.map((_,i)=>{
   let a=d*.63,b=d;
   for(let j=0;j<28;j++){
     const m=(a+b)/2;
     if(path.front(i,path.stage(9,prev,next,m)[i])>=0)b=m;else a=m;
   }
   return (a+b)/2;
 });
 for(let i=0;i<4;i++)for(let j=0;j<i;j++){
   if(next[i]===next[j])assert.ok(Math.abs(crossing[i]-crossing[j])<.001,JSON.stringify({prev,next,crossing}));
   else assert.equal(Math.sign(crossing[i]-crossing[j]),Math.sign(next[i]-next[j]));
 }
 let last;
 for(let f=0;f<=280;f++){
   const pts=path.stage(9,prev,next,f*d/280);
   for(let i=0;i<4;i++){
     if(last)assert.ok(pts[i].s>=last[i].s-.001,JSON.stringify({prev,next,i,f,last,pts}));
     for(let j=0;j<i;j++)assert.ok(!overlap(pts[i],pts[j],path.width,path.length,i,j),JSON.stringify({prev,next,i,j,f,pts}));
   }
   last=pts;
 }
}
for(const own of Object.keys(A.cars)){
 const field=R.drawField(0,own,'round-14'),path=M.create([own,...field.map(p=>p.id)],[0,...field.map(p=>p.tier)]);
 for(const [prev,next] of [
  [[934,895,874,890],[1081,957,970,970]],
  [[810,881,867,870],[859,958,958,958]],
  [[824,860,870,855],[938,938,956,956]],
  [[904,876,855,925],[972,972,972,995]],
  [[892,875,861,887],[961,961,961,961]]
 ])checkLine(path,prev,next);
}
console.log('PASS 35 geometric finish tests, ties on two to four cars');
