"use strict";

const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const rules=fs.readFileSync(path.join(__dirname,"../hra/tovarne/pravidla.js"),"utf8");
const R=vm.runInNewContext(rules+"\nFactoryRules",{
  structuredClone,MestoStavba:{city:p=>p.vystavba,progress:(c,id)=>Math.min(3,Math.max(0,c.steps.tovarne-(Number(id[1])-1)*3))}
});
const hour=3600000;
const lines={
  F1:[[17,"mix"],[18,"pour"],[19,"cool"],[20,"wrap"],[21,"belt"],[22,"belt"]],
  F2:[[17,"cut"],[18,"sew"],[19,"fill"],[20,"check"],[21,"finish"],[22,"bow"],[28,"belt",2],[27,"belt",3]],
  F3:[[9,"frame"],[10,"paint"],[11,"belt"],[12,"joinBike"],[13,"rollers"],[14,"belt"],[25,"wheel"],[26,"pump"],[27,"belt"],[28,"belt",3],[20,"belt",3]],
  F4:[[9,"body"],[10,"belt"],[11,"belt"],[12,"joinBot"],[13,"charge"],[14,"track"],[25,"chip"],[26,"belt"],[27,"belt"],[28,"belt",3],[20,"belt",3]]
};
function example(id){
  const f=R.state({},id);f.groups=R.recipes[id].length-1;
  for(const [at,kind,dir=0] of lines[id]){
    assert.ok(R.edit(f,id,{type:"place",at,kind}));
    for(let i=0;i<dir;i++)assert.ok(R.edit(f,id,{type:"rotate",at}));
  }
  if(id==="F4")for(const at of [38,37,36,35,34,33,25,29,21,13])R.edit(f,id,{type:"wire",at});
  return f;
}
function town(level=1){
  const p={prijemBudov:{test:true},mince:12,tovarne3d:{},vystavba:{levels:{},steps:{tovarne:12}}};
  for(const id of R.ids){
    p.vystavba.levels[id]=level;const f=example(id);p.tovarne3d[id]=f;
    assert.equal(R.coins(p,id,12345),0);assert.ok(R.test(f,id,0).ok);
  }
  return p;
}
for(const id of R.ids) assert.ok(R.simulate(id,example(id)).ok);
const bent=example("F1");
for(const at of [20,21,22])delete bent.cells[at];
for(const [at,kind,dir] of [[20,"belt",1],[28,"belt",0],[29,"wrap",0],[30,"belt",3],[22,"belt",0]])bent.cells[at]={kind,dir};
assert.ok(R.simulate("F1",bent).ok);
// A single gesture and consecutive taps must produce the same two bends.
for(const id of R.ids){
  const stroke=R.state({},id),tapped=R.state({},id);
  const path=[1,2,10,11,3];
  assert.ok(R.edit(stroke,id,{type:"beltPath",path}));
  assert.ok(R.edit(tapped,id,{type:"beltPath",path:[1]}));
  for(let i=1;i<path.length;i++)assert.ok(R.edit(tapped,id,{type:"beltPath",path:path.slice(i-1,i+1)}));
  assert.deepEqual(tapped.cells,stroke.cells);
  assert.deepEqual(path.map(at=>stroke.cells[at].dir),[0,1,0,3,3]);
  const before=JSON.stringify(stroke);
  for(const invalid of [[6,7,8],[6,14,13,14],[1,2,3],[-1],[40],[2,4]]){
    assert.equal(R.edit(stroke,id,{type:"beltPath",path:invalid}),false);
    assert.equal(JSON.stringify(stroke),before);
  }
}
const drawn=example("F1");
for(const at of [20,21,22])delete drawn.cells[at];
drawn.cells[29]={kind:"wrap",dir:0};
for(const path of [[19,20,28,29],[29,30,22,23]])assert.ok(R.edit(drawn,"F1",{type:"beltPath",path}));
assert.ok(R.simulate("F1",drawn).ok);
assert.equal(drawn.cells[20].entry,0);assert.equal(drawn.cells[20].dir,1);
const soft=example("F1");soft.cells[19]=soft.cells[20];delete soft.cells[20];assert.equal(R.simulate("F1",soft).error.key,"soft");
const missingCool=example("F1");delete missingCool.cells[19];
const coolError=R.simulate("F1",missingCool).error;
assert.equal(coolError.pos,19);assert.equal(coolError.needed,"cool");
const missingModule=example("F4");delete missingModule.cells[25];
const moduleError=R.simulate("F4",missingModule).error;
assert.equal(moduleError.pos,25);assert.equal(moduleError.needed,"chip");
const bear=example("F2");const flow=R.simulate("F2",bear).trace;
assert.equal(flow.filter(e=>e.pos===23).length,3);assert.equal(flow.filter(e=>e.pos===19).length,4);
// Single taps and unannotated v7 belts must also show the inspector's side outlet.
assert.equal(R.beltEntry(bear,"F2",28),1);
const taps=example("F2");
delete taps.cells[28];delete taps.cells[27];
assert.ok(R.edit(taps,"F2",{type:"beltPath",path:[28]}));
assert.ok(R.edit(taps,"F2",{type:"beltPath",path:[28,27]}));
// A child can stop on the last free tile below the filler. No hidden final tap.
assert.equal(taps.cells[27].dir,3);
assert.ok(R.simulate("F2",taps).ok);
assert.ok(R.edit(taps,"F2",{type:"beltPath",path:[27,19]}));
assert.equal(taps.cells[28].entry,1);
assert.ok(R.simulate("F2",taps).ok);
for(const path of [[28,27],[20,28,27],[20,28,27,19],[20,28,36,35,27]]){
  const f=example("F2");
  delete f.cells[28];delete f.cells[27];
  assert.ok(R.edit(f,"F2",{type:"beltPath",path}));
  const result=R.simulate("F2",f);
  assert.ok(result.ok,JSON.stringify(result.error));
  assert.deepEqual(Array.from(result.trace.filter(e=>e.pos===23),e=>e.piece),[1,2,3]);
  assert.equal(result.trace.filter(e=>e.piece===2 && e.pos===20).length,2);
}
const oldBear=example("F2");
oldBear.cells[27]={kind:"belt",entry:2,dir:2};
const saved=JSON.stringify(oldBear),fault=R.simulate("F2",oldBear).error;
assert.equal(fault.key,"turnBear");
assert.equal(fault.pos,27);assert.equal(fault.dir,3);
assert.equal(JSON.stringify(oldBear),saved);
assert.ok(R.edit(oldBear,"F2",{type:"rotate",at:fault.pos}));
assert.ok(R.test(oldBear,"F2",500).ok);
assert.equal(oldBear.time,500);
const spare=R.state({},"F2");spare.groups=2;
spare.cells[19]={kind:"fill",dir:0};
assert.ok(R.edit(spare,"F2",{type:"beltPath",path:[28,27]}));
assert.equal(spare.cells[27].dir,2); // Not the inspector's return branch.
for(let dir=0;dir<4;dir++){
  const plan={cells:{20:{kind:"check",dir}}},out=(dir+1)%4;
  assert.equal(R.beltEntry(plan,"F2",R.step(20,out)),out);
  const fill=R.step(20,(dir+2)%4),below=R.step(20,out),end=R.step(fill,out);
  plan.cells[fill]={kind:"fill",dir};
  assert.ok(R.edit(plan,"F2",{type:"beltPath",path:[20,below,end]}));
  assert.equal(plan.cells[end].dir,(dir+3)%4);
}
delete bear.cells[28];assert.equal(R.simulate("F2",bear).error.key,"returnBear");
const bike=example("F3");bike.wheelBatch=1;assert.equal(R.simulate("F3",bike).error.key,"missingWheel");bike.wheelBatch=2;
assert.equal(R.simulate("F3",bike).trace.filter(e=>e.product==="oneWheel").length,1);
const near=example("F4");near.wires=near.wires.filter(i=>i!==13 && i!==25);
assert.equal(R.simulate("F4",near).ok,true);
for(const [cut,pos] of [[[33,34],25],[[21,29],13]]){
  const bot=structuredClone(near);bot.wires=bot.wires.filter(i=>!cut.includes(i));
  const result=R.simulate("F4",bot);
  assert.equal(result.error.key,"noPower");assert.equal(result.error.pos,pos);
}
const robotTrace=R.simulate("F4",near).trace;
const electronicBranch=robotTrace.slice(robotTrace.findIndex(e=>e.pos===24),robotTrace.findIndex(e=>e.product==="joinBot"));
assert.ok(electronicBranch.length>2 && electronicBranch.every(e=>e.waitingAt===12&&e.waitingProduct==="body"));
const isolated={wires:[38,35],cells:{37:{kind:"chip"},36:{kind:"charge"}}};
assert.equal(R.energized(isolated).has(37),true);
assert.equal(R.energized(isolated).has(36),false);assert.equal(R.energized(isolated).has(35),false);
assert.deepEqual([...flow.filter(e=>e.pos===23).map(e=>e.piece)],[1,2,3]);
for(const [level,h,coins] of [[1,10,60],[1,24,144],[1,48,144],[1,64,144],[5,10,120],[5,24,288],[5,64,288]]){
  const p=town(level);
  R.collect(p,h*hour);assert.equal(p.mince,12+coins);
  assert.equal(R.collect(p,h*hour),null);assert.equal(R.collect(p,(h-5)*hour),null);
  assert.equal(p.prijemBudov.test,true);
}
const p=town(),f=p.tovarne3d.F1;
R.settle(f,"F1",1,12*hour);p.vystavba.levels.F1=2;assert.equal(R.coins(p,"F1",24*hour),27);
const start=JSON.stringify(f.active);delete f.cells[17];
assert.equal(R.test(f,"F1",24*hour).ok,false);assert.equal(JSON.stringify(f.active),start);
f.cells[17]={kind:"mix",dir:0};assert.ok(R.test(f,"F1",24*hour).ok);assert.equal(R.coins(p,"F1",24*hour),27);
const q=town(2);delete q.tovarne3d.F3;delete q.tovarne3d.F4;
assert.equal(R.collect(q,.6*hour),null);R.collect(q,hour);assert.equal(q.mince,14);
assert.equal(q.tovarne3d.F1.stock/R.unit,.25);
R.settle(q.tovarne3d.F1,"F1",2,4*hour);assert.equal(R.coins(q,"F1",hour),4);R.collect(q,hour);
assert.equal(R.coins(q,"F1",4*hour),0);
const on=town(3),off=town(3);
for(let minute=1;minute<=60*36;minute++)for(const id of R.ids)R.settle(on.tovarne3d[id],id,3,minute*60000);
R.collect(on,36*hour);R.collect(off,36*hour);assert.equal(on.mince,off.mince);
console.log("PASS · F1–F4 · routing, returns, assembly, power, warehouse, rebuilds and clock rollback");
