"use strict";
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const files=["data/veci-l1","data/dom","data/dom-config","js/pravidla/matematika","js/pravidla/dom","data/zvieratka","js/zvieratka"];
const source=files.map(file=>fs.readFileSync(path.join(__dirname,"../hra",file+".js"),"utf8")).join("\n");
const ctx=vm.createContext({});
const {rules,all,bonus,rooms,plan}=vm.runInContext(source+
  '\n;({rules:HouseRules,all:katalogVeciL1.map(o=>o.id),bonus:vyhodnotitBonusoveZadanie,rooms:K16_ART.miestnosti,plan:HousePets.plan})',ctx);
assert.equal(all.length,44);
const scenes=rooms.filter(r=>plan(r));
assert.equal(scenes.length,25);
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
// Every occupied slot of the joint draw must select a distinct missing reward.
const outcomes=new Set();
for(let i=0;i<7;i++){
  const h={veci:all.slice(0,41),dom06:{activated:true,pets:["psik"],firstPet:true}};
  const result=give(h,(i+.5)/7);
  assert(!h.veci.slice(0,41).includes(result.vec) && result.zvieratko!=="psik");
  outcomes.add(result.vec || result.zvieratko);
}
assert.equal(outcomes.size,7);
for(let i=0;i<5;i++){
  const h={veci:all.slice(),dom06:{activated:true,pets:[],firstPet:false}};
  give(h,0,false);assert.equal(h.dom06.firstPet,false);
  assert(give(h,(i+.5)/5).zvieratko);assert.equal(h.dom06.pets.length,1);
}
p.mince=10000;
p.dom06.paint={spalna:"#336699"};
for(const [i,price] of [300,600,1000,1500].entries()){
  p.veci=all.slice(0,30);assert(!rules.eligible(p));assert(give(p).vec);
  assert.equal(p.veci.length,31);assert(rules.eligible(p));assert(rules.renovate({priebeh:p},i+1,price));
  assert.equal(p.dom06.activated,true);assert.equal(p.dom06.paint.spalna,"#336699");
  assert.equal(p.dom06.level,i+2);assert.equal(p.urovenDomu,i+2);assert.equal(p.veci.length,0);
  assert.equal(p.dom06.pets.length,5);assert.equal(p.dom06.firstPet,true);
}
p.veci=all.slice();assert(!rules.eligible(p));assert.equal(rules.renovate({priebeh:p},5,0),null);
// Test the real planner without a browser. Supply only the atlas decoder surface.
ctx.document={createElement:()=>({getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getImageData(){return {data:[]}}},{get:(t,k)=>t[k]||(()=>{})})})};
vm.runInContext('Math.random=()=>{throw Error("game RNG used")}',ctx);
for(const room of scenes){
  ctx.room=room;
  const make=()=>vm.runInContext('HousePets.create(HousePets.plan(room,room.veci),{},12345)',ctx);
  const a=make(),b=make(),{path:r,art}=plan(room);
  if(r.ground){
    const stopped=vm.runInContext('HousePets.create({...HousePets.plan(room),exclusions:[[0,0,5000,5000]]},{},12345)',ctx);
    for(let i=0;i<200;i++){stopped.advance(.05,false);assert.equal(stopped.x,r.home[0]);}
  }
  let min=Infinity,max=0,last=0;
  for(let i=0;i<1800;i++){
    a.advance(1/30,false);b.advance(1/30,false);
    assert.deepEqual([a.x,a.y,a.cell,a.angle],[b.x,b.y,b.cell,b.angle]);
    assert(a.cell>=0 && a.cell<Object.values(art.cells).reduce((sum,c)=>sum+c[1],0));
    min=Math.min(min,a.x);max=Math.max(max,a.x);
    if(r.water){
      assert.deepEqual(a.fish,b.fish);assert.equal(a.fish.length,3);
      for(const f of a.fish){
        assert(f.x>r.water[0]&&f.x<r.water[2]&&f.y>r.water[1]&&f.y<r.water[3]);
        assert(f.spin || f.cell-f.offset<16,"flipped a turn frame");
      }
    }
    if(r.wheel){
      assert(a.x>=r.home[0] && a.x<=r.rim[0] && a.y>r.zone[1] && a.y<r.zone[3]);
      if(a.angle!==last){assert(a.angle>last);assert.equal(a.x,r.rim[0]);assert.equal(a.y,r.rim[1]);}
      last=a.angle;
    }
  }
  if(!r.water)assert(max-min>(r.wheel?60:r.perch?9:145),room.pozadie);
  if(r.wheel)assert(last>10);
  a.advance(0,true);assert.equal(a.cell,0);assert.equal(a.x,r.home[0]);assert.equal(a.y,r.home[1]);
  console.log(room.pozadie,'60 s OK',Math.round(min),Math.round(max));
}
console.log("House rewards, renovation, movement in 25 furnished rooms, seeded RNG isolation OK");
