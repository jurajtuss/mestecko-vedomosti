"use strict";
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const files=["data/veci-l1","data/dom","data/dom-config","js/pravidla/matematika","js/pravidla/dom","data/zvieratka","js/zvieratka"];
const source=files.map(file=>fs.readFileSync(path.join(__dirname,"../hra",file+".js"),"utf8")).join("\n");
const ctx=vm.createContext({});
const {rules,all,bonus,rooms,plan}=vm.runInContext(source+
  '\n;({rules:HouseRules,all:katalogVeciL1.map(o=>o.id),bonus:vyhodnotitBonusoveZadanie,rooms:K16_ART.miestnosti,plan:HousePets.plan})',ctx);
assert.equal(all.length,44);
const pilots=rooms.filter(plan);
assert.equal(pilots.length,3);
assert.equal(rooms.filter(r=>r.zvieratko).length,25);
function give(p,value=0,spravna=true){
  const result={spravna,zadanie:{idOtazky:"test"}};
  bonus(p,{chybyOtazok:{},poradie:1},result,()=>value);
  return result;
}
const p={mince:0,veci:all.slice(0,30)};
assert(!rules.eligible(p));assert(give(p,.999).vec);
assert(rules.eligible(p));assert(p.dom06.notice);
p.veci=all.slice();assert.equal(give(p).zmenaMinci,10);
p.veci=all.slice(0,30);p.dom06={level:1,activated:true,firstPet:false,pets:[]};
give(p,0,false);assert.equal(p.dom06.firstPet,false);
assert.equal(give(p).zvieratko,"rybicky");assert(!rules.eligible(p));
assert(give(p).vec);assert(rules.eligible(p));assert(give(p,.9999).zvieratko);
p.veci=all.slice();
while(p.dom06.pets.length<5)assert(give(p,.3).zvieratko);
assert.equal(new Set(p.dom06.pets).size,5);assert.equal(give(p).zmenaMinci,10);
p.mince=10000;
for(const [i,price] of [300,600,1000,1500].entries()){
  p.veci=all.slice(0,31);assert(rules.renovate({priebeh:p},i+1,price));
  assert.equal(p.dom06.level,i+2);assert.equal(p.veci.length,0);
  assert.equal(p.dom06.pets.length,5);assert.equal(p.dom06.firstPet,true);
}
p.veci=all.slice();assert(!rules.eligible(p));assert.equal(rules.renovate({priebeh:p},5,0),null);
// Test the real planner without a browser. Supply only the atlas decoder surface.
ctx.document={createElement:()=>({getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getImageData(){return {data:[]}}},{get:(t,k)=>t[k]||(()=>{})})})};
vm.runInContext('Math.random=()=>{throw Error("game RNG used")}',ctx);
for(const room of pilots){
  ctx.room=room;
  const make=()=>vm.runInContext('HousePets.create(HousePets.plan(room),{},12345)',ctx);
  const a=make(),b=make(),{path:r,art}=plan(room);
  let min=Infinity,max=0,last=0;
  for(let i=0;i<1800;i++){
    a.advance(1/30,false);b.advance(1/30,false);
    assert.deepEqual([a.x,a.y,a.cell,a.angle],[b.x,b.y,b.cell,b.angle]);
    assert(a.cell>=0 && a.cell<=(art.cells.obrat[0]+art.cells.obrat[1]-1));
    min=Math.min(min,a.x);max=Math.max(max,a.x);
    if(r.wheel){
      assert(a.x>=779 && a.x<=846 && a.y>=833 && a.y<=850);
      if(a.angle!==last){assert(a.angle>last);assert.equal(a.x,845);assert.equal(a.y,834);}
      last=a.angle;
    }
  }
  assert(max-min>(r.wheel?60:145));
  if(r.wheel)assert(last>10);
  a.advance(0,true);assert.equal(a.cell,0);assert.equal(a.x,r.home[0]);assert.equal(a.y,r.home[1]);
  console.log(room.pozadie,'60 s OK',Math.round(min),Math.round(max));
}
console.log("House rewards, renovation, pilot movement, seeded RNG isolation OK");
