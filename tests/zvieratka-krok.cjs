"use strict";
// Generate the actual bone samples with tools/zvieratka/kontakty.py first.
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const dir=process.argv[2];
assert(dir,"node tests/zvieratka-krok.cjs /tmp/dielna");
const document={createElement:()=>({getContext:()=>new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getImageData(){return {data:[]}}
},{get:(t,k)=>t[k]||(()=>{})})})};
const src=["data/zvieratka","js/zvieratka"].map(n=>fs.readFileSync(path.join(__dirname,"../hra",n+".js"),"utf8")).join("\n");
const {routes,create,plan}=vm.runInNewContext(src+"\n;({routes:PET_ROUTES,...HousePets})",{document});
for(const [pozadie,r] of Object.entries(routes)){
  const {art,cells}=JSON.parse(fs.readFileSync(path.join(dir,r.id+"-labky.json")));
  const room=plan({pozadie,zvieratko:r});
  assert.deepEqual(JSON.parse(JSON.stringify(room.art)),{src:room.art.src,...art});
  const ground=r.wheel ? .044 : .084;
  for(const fps of [30,60]){
    const a=create(room,{},12345);
    let tracks={},max=0,counts={};
    for(let i=0;i<60*fps;i++){
      a.advance(1/fps,false);
      const walking=['krok','rozbeh','zastav'].some(key=>{
        const [start,n]=art.cells[key];return a.cell>=start && a.cell<start+n;
      });
      if(!walking){tracks={};continue;}
      const direction=a.running?'rim':a.right?'right':'left';
      for(const [paw,[px,py,z]] of Object.entries(cells[a.cell])){
        if(z>ground+.00001){delete tracks[paw];continue;}
        // The turning rim moves left beneath the runner, at its projected arc speed.
        const x=a.x+(a.right?-1:1)*(px-art.w/2)*r.scale+(a.running?a.angle*r.wheel[2]*.93:0);
        const y=a.y+(py-art.base)*r.scale;
        const key=direction+paw;
        const start=tracks[paw];
        if(!start || start.key!==key){tracks[paw]={key,x,y};continue;}
        const error=Math.hypot(x-start.x,y-start.y);
        assert(error<.001,pozadie+' '+fps+' fps '+key+' cell '+a.cell+' slip '+error);
        max=Math.max(max,error);counts[key]=(counts[key]||0)+1;
      }
    }
    for(const paw in cells[0])for(const direction of r.wheel?['left','right','rim']:['left','right'])
      assert(counts[direction+paw]>10,'missing '+direction+paw);
    console.log(pozadie,fps+' fps',Object.values(counts).reduce((a,b)=>a+b),'samples, max drift',max.toFixed(6),'px');
  }
}
