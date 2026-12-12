"use strict";
const RacePanel=(()=>{
 const $=id=>document.getElementById(id);
 const ctx=$("map").getContext("2d"),line=new Path2D();
 const xy=(x,y)=>[180+x*2,86-y*2];
 ROUTE_K5.centers.forEach(([x,y])=>line.lineTo(...xy(x,y)));line.closePath();
 const inks=['#ff6441','#59d9ff','#ffdf61','#dba1ff'];
 const cells=RaceK3.parts.map((part,i)=>{
   const li=document.createElement('li');
   const count=part.boost>=13?3:part.boost>=5?2:1;
   li.dataset.bolts=count;
   const bolts=document.createElement('span');
   for(let j=0;j<count;j++)bolts.append(document.createElement('i'));
   li.append(String(i+1),bolts);$('boost-strip').append(li);return li;
 });
 function status(r){
   const x=r&&K5Race.totals(r);
   const full=x?.current?.charge??x?.charge??false;
   const firing=r?.phase==='drive'&&x.legs.at(-1)?.use;
   $('charge').dataset.full=String(full||firing);
   $('charge').textContent=K7Text.t('nitro')+' '+(firing?'➜':full?'1/1':'0/1');
   cells.forEach((c,i)=>{
     c.className=i===r?.index?'current':i<r?.index?'done':'';
     c.title=K7Text.t('leg',{n:i+1})+' · '+K7Text.t('boost',{time:K7Text.time(RaceK3.parts[i].boost)});
     c.setAttribute('aria-label',c.title);
   });
 }
 function update(poses,tot){
   const rank=tot?RaceK3.rank(tot,0):1+poses.filter(a=>a.s>poses[0].s).length;
   const box=$("place");box.textContent=rank+' / 4';box.setAttribute('aria-label',K7Text.t('position',{rank}));
   ctx.clearRect(0,0,360,172);
   for(const [k,w] of [['#09292f',15],['#ffe9b3',8]]){ctx.strokeStyle=k;ctx.lineWidth=w;ctx.stroke(line);}
   // Keep the true marker at each position. Offset only its numbered label
   // when the field is too close to resolve at phone size.
   const used=[];
   poses.forEach(({x,y,s},i)=>{
     const [a,b]=xy(x,y);
     let u=a,v=b;
     for(let n=0;n<28&&used.some(([x,y])=>Math.hypot(u-x,v-y)<23);n++){
       u=Math.max(13,Math.min(347,a+Math.cos(n*2.4)*(24+n)));
       v=Math.max(13,Math.min(159,b+Math.sin(n*2.4)*(24+n)));
     }
     used.push([u,v]);
     ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(u,v);ctx.lineWidth=3;ctx.strokeStyle=inks[i];ctx.stroke();
     ctx.fillStyle=inks[i];ctx.beginPath();ctx.arc(u,v,i?11:13,0,Math.PI*2);ctx.fill();
     ctx.strokeStyle=i?'#0c343a':'white';ctx.lineWidth=2;ctx.stroke();
     ctx.fillStyle='#102d32';ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText(String(i+1),u,v+6);
   });
   $('map').dataset.positions=poses.map(o=>o.s.toFixed(3)).join(',');
 }
 return {status,update};
})();
