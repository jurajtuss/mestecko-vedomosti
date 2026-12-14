"use strict";
// node tests/postavicka-krok.cjs [path/to/rig.json]
// With a Blender rig report, also measure the projected supporting shoe on each leg.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../hra/js/chodza.js"),"utf8");
const {create,scaleAt}=vm.runInNewContext(source+"\nMestoChodza",{window:{MESTO_DATA:{w:1672,h:982}}});
const rig=process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2],"utf8")) : null;
const grid=new Uint8Array(1100*647);
for(let y=270;y<370;y++)grid.fill(1,y*1100+400,y*1100+645);
const at=(x,y)=>{const f=create();f.setStreets(grid);assert(f.go(x,y,3));f.settle();return f;};
const period=25/59, stats=[0,0,0],visited=new Set();
let count=0;
for(let angle=0;angle<360;angle+=3){
  const f=at(777.48,494.76),a=angle*Math.PI/180;
  assert(f.go(777.48+65*Math.sin(a),494.76+65*period*Math.cos(a),3));
  const initial=f.pose();
  f.advance(.35);
  const previous=new Map();
  for(let n=0;n<120;n++){
    const p=f.pose();
    assert(p.walking && Number.isFinite(p.offset) && Number.isFinite(p.lift));
    assert(Math.abs((p.phase-32*n/60)/32-Math.round((p.phase-32*n/60)/32))<1e-8);
    const id=Math.round(32*Math.abs(p.heading)/Math.PI);
    const expected=id%4===0 ? id/4*73 : 693+(id-1-Math.floor(id/4))*32;
    assert(p.cell>=expected && p.cell<expected+32);
    visited.add((p.facing*id+64)%64);
    if(rig){
      const sample=rig.frames[p.cell],sc=scaleAt(p.y);
      for(const foot of sample.pose){
        const ph=foot.phase,id=foot.side;
        if(ph>=.60){previous.delete(id);continue;}
        const part=ph<.1?0:ph<=.415?1:2;
        const x=part===0?foot.heel[0]:part===1?foot.ankle[0]:foot.toe[0];
        const z=part===0?foot.heel[1]:part===1?foot.ankle[1]-16:foot.toe[1];
        const projected=[p.x+p.offset+p.facing*x*sc,p.y+p.lift-z*sc];
        if(previous.get(id)?.part!==part)previous.set(id,{part,projected});
        const [u,v]=previous.get(id).projected;
        stats[part]=Math.max(stats[part],Math.hypot(projected[0]-u,projected[1]-v));count++;
      }
    }
    f.advance(1/60);
  }
  const pos=f.pose();
  f.greet();f.advance(.60);
  assert.equal(f.pose().x,pos.x);assert.equal(f.pose().y,pos.y);assert(f.pose().cell>=657);
  f.advance(.86);f.advance(8);f.advance(.4);
  assert.equal(f.pose().cell,72);assert.equal(f.pose().target,null);
  assert.equal(f.pose().x,initial.target[0]);assert.equal(f.pose().y,initial.target[1]);
}
assert.equal(visited.size,64);
for(const y of [494.76,496.28,497.80,502.36,487.16]){
  const f=at(777.48,494.76);
  f.go(823.08,y,3);f.advance(.45);const a=f.pose();f.advance(.05);const b=f.pose();
  const speed=Math.hypot(b.x-a.x,(b.y-a.y)/period)*20;
  assert(Math.abs(speed-15.2)<.05);console.log('Target',y,'speed on ground',speed.toFixed(4));
}
const f=at(777.48,494.76);f.go(848,494.76,3);f.advance(1.37);
const x=f.pose().x;
assert(f.go(856,494.76,3));f.advance(.01);assert(f.pose().x>x);
f.greet();f.advance(.45);f.go(766,494.76,3);f.finishWave();f.advance(9);assert.equal(f.pose().target,null);
console.log("PASS. 120 bearings, 64 views, greeting, redirect, both feet.");
if(rig){
  console.log("Contacts",count,"max drift in map units (heel, sole, toe)",stats);
  assert(Math.max(...stats)<.40);
}

// A narrow right-angle bend must allow the feet to gather before a new step.
// On an open route an abrupt redirect needs the same treatment.
const lane=new Uint8Array(grid.length),pivotX=548,pivotY=323;
lane.fill(1,pivotY*1100+510,pivotY*1100+pivotX+1);
for(let j=pivotY;j<=365;j++)lane[j*1100+pivotX]=1;
const bend=create();
bend.setStreets(lane);
assert(bend.go(777.48,491.72,3));bend.settle();
assert(bend.go(833.72,548,3));
let fixed=null,held=0;
for(let n=0;n<1500 && bend.pose().target;n++){
  bend.advance(1/60);
  const a=bend.pose();
  assert(lane[Math.floor(a.y/1.52)*1100+Math.floor(a.x/1.52)]);
  if(a.turning && a.target){
    fixed??=[a.x,a.y];held++;
    assert.equal(a.x,fixed[0]);assert.equal(a.y,fixed[1]);assert(!a.walking);
  }
}
assert(held>=15 && held<=22);assert(!bend.pose().target);
const redirect=at(777.48,494.76);
assert(redirect.go(823.08,494.76,3));redirect.advance(.85);
const start=redirect.pose();
assert(redirect.go(start.x,539,3));redirect.advance(.14);
assert(redirect.pose().turning);
assert.equal(redirect.pose().x,start.x);assert.equal(redirect.pose().y,start.y);
redirect.advance(.55);assert(redirect.pose().y>start.y);
console.log("PASS. Planted corner, redirect, resumption.");
