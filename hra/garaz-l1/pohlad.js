(async ()=>{
const $=id=>document.getElementById(id);
const urls=[], make=src=>{const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));urls.push(u);return u};
const core=make(ASSETS.core), main=make(ASSETS.three.replaceAll('./three.core.js',core));
const util=make(ASSETS.util.replaceAll("from 'three'",`from '${main}'`));
const gltf=make(ASSETS.gltf.replaceAll("from 'three'",`from '${main}'`).replaceAll('../utils/BufferGeometryUtils.js',util));

try{
const [T,{GLTFLoader}]=await Promise.all([import(main),import(gltf)]);
for(const u of urls)URL.revokeObjectURL(u);
const loader=new GLTFLoader();
const requested=new URLSearchParams(location.search).get('uroven');
const level=requested==='5'?5:requested==='4'?4:requested==='3'?3:requested==='2'?2:1, l2=level===2,l5=level===5,threeBays=level>=3,wide=level>1;
const atelier=l5?{glb:'GARAZ_L5.glb?v=garaz-l1-l5-v1',data:'GARAZ_L5_pohlad.json?v=garaz-l1-l5-v1'}:
 level===4?{glb:'GARAZ_L4.glb?v=garaz-l1-l5-v1',data:'GARAZ_L4_pohlad.json?v=garaz-l1-l5-v1'}:
 level===3?{glb:'GARAZ_L3.glb?v=garaz-l1-l5-v1',data:'GARAZ_L3_pohlad.json?v=garaz-l1-l5-v1'}:
 l2?{glb:'GARAZ_L2.glb?v=garaz-l1-l5-v1',data:'GARAZ_L2_pohlad.json?v=garaz-l1-l5-v1'}:{glb:'GARAZ_L1.glb'};
const layoutPromise=atelier.data?fetch(atelier.data).then(r=>{
 if(!r.ok)throw Error('Chýba rozmiestnenie garáže L'+level+'.');
 return r.json();
}):Promise.resolve(null);
const [g,c,layout]=await Promise.all([loader.loadAsync(atelier.glb),loader.loadAsync('roadster.glb'),layoutPromise]);
const garage=g.scene, car=c.scene.getObjectByName('ROADSTER_K29_ORIGIN');
const warmLights=[];
if(layout){
 if(l2){
  const example=garage.getObjectByName(layout.preview);
  if(!example||example.children.length<30)throw Error('Chýba kotva auta L2.');
  example.removeFromParent();
 }
 // In the three-bay shells the authored exhibits are absent, not merely hidden.
 if(threeBays&&['ROADSTER_K29_ORIGIN','AUTO01_MODRE_KUPE_ORIGIN','AUTO02_ZLATY_SPRINT_ORIGIN'].some(n=>garage.getObjectByName(n)))
  throw Error('Ukážkový model nepatrí do garáže L'+level+'.');
 const found=new Set();
 garage.traverse(o=>{
  const id=o.userData.name||o.name;
  if(Object.hasOwn(layout.groups,id)){
   o.userData.preview_group=layout.groups[id];found.add(id);
   if(l5&&o.userData.preview_group==='teple_svetlo'){
    if(!o.isPointLight||!layout.warm_light_nodes.includes(id))throw Error('Chýba teplé svetlo boxu L5.');
    warmLights.push(o);
   }
  }
 });
 if(found.size!==Object.keys(layout.groups).length)throw Error('Nesúhlasí členenie garáže L'+level+'.');
 if(l5&&(warmLights.length!==3||layout.warm_light_nodes.length!==3))throw Error('Nesúhlasia tri teplé svetlá boxov L5.');
}
if(!car)throw Error('Chýba model auta.');
const scene=new T.Scene();scene.add(garage,car);
const state=ASSETS.states, scale=ASSETS.scale;
car.position.fromArray(layout?.translation??scale.car_position_three_m);
if(layout)car.quaternion.fromArray(layout.rotation).normalize();
document.title='3D · L'+level;
const webgl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
webgl.setClearColor(0,0);webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.5));
webgl.toneMapping=T.ACESFilmicToneMapping;webgl.toneMappingExposure=1.12;
webgl.shadowMap.enabled=true;webgl.shadowMap.type=T.PCFShadowMap;
// The directional shadow camera does not move with the viewer.
webgl.shadowMap.autoUpdate=false;webgl.shadowMap.needsUpdate=true;
const view=$('view'), canvas=webgl.domElement;
canvas.setAttribute('aria-label','Trojrozmerná garáž s autom na zdviháku');canvas.tabIndex=0;
view.prepend(canvas);
const ambient=new T.HemisphereLight('#fff3dc','#928270',2.30);scene.add(ambient);
const sun=new T.DirectionalLight('#fff1d2',2.25);sun.position.set(1,9,5);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:threeBays?-10:l2?-8:-6,right:threeBays?10:l2?8:6,top:7,bottom:-7,near:.1,far:23});
sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.023;sun.shadow.bias=-.00015;scene.add(sun);
const fill=new T.DirectionalLight('#e3f3ff',.65);fill.position.set(-5,4,-3);scene.add(fill);
const lanternGlass=new Map();
garage.traverse(o=>{
 if(!o.isMesh)return;
 o.castShadow=true;o.receiveShadow=true;
 const m=o.material;
 if(m?.emissive&&/jantár lampy|jantárové sklo/i.test(m.name))
  lanternGlass.set(m,m.emissive.clone());
});
car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,155);
const defs=new Map(state.stage_rules.map(r=>[r.node,{...r}]));
state.upgrade_rules.nodes.forEach(r=>defs.set(r.node,{...r,min_stage:10}));
state.upgrade_rules.replacements.forEach(r=>Object.assign(defs.get(r.node),r));
const primer=new T.MeshStandardMaterial({color:'#a5a69c',roughness:.80});
for(const r of defs.values()){
 r.o=car.getObjectByName(r.node);if(!r.o)throw Error('Chýba diel '+r.node);
 const slots=[];r.o.traverse(o=>{if(o.isMesh)slots.push([o,o.material])});r.slots=slots;
}
const paintNodes=["K29_03_01","K29_03_02","K29_03_11","K29_03_12","S04_BOCNICA_L","S04_BOCNICA_P","S04_KRIDLO"];
const initialPaint="Lak – pálená červená";
const paintSlots=paintNodes.flatMap(id=>defs.get(id)?.slots?.filter(([,m])=>m.name===initialPaint)||[]);
const canPaint=paintSlots.length===7;
const paintMaterials=new Map();
let paintColor=MestoGarazLak.defaultId;
function materialFor(stock){
 if(paintColor===MestoGarazLak.defaultId)return stock;
 const key=stock.uuid+"/"+paintColor;
 if(!paintMaterials.has(key)){
  const next=stock.clone();next.color.set(MestoGarazLak.palette[paintColor]);paintMaterials.set(key,next);
 }
 return paintMaterials.get(key);
}
const paintMeshes=new Set(paintSlots.map(([o])=>o));
const locations={
 k01:"AUTO01_MODRE_KUPE_ORIGIN",k02:"AUTO02_ZLATY_SPRINT_ORIGIN",k03:"AUTO03_CERVENY_KLIN_ORIGIN",
 k04:"AUTO04_FIALOVY_VLK_ORIGIN",k05:"AUTO05_SMARAGDOVY_OBLUK_ORIGIN",k06:"AUTO06_PERLETOVA_STRELA_ORIGIN",
};
const pigment={
 k01:{"Autorská maľba · živica a pigment z karty":"pigment","Petrolejový lak":"solid"},
 k02:{"Zlatý lak · výtvarný pigment z karty K02":"pigment","Medovo zlatý lak · pracovná farba":"solid"},
 k03:{"Lak K03 · žeravočervený pigment z predlohy":"pigment","Červená · lom plechu":"solid",
      "Červená · tieň pod plecom":"solid","Červená · ostrá hrana":"solid"},
 k06:{"Lak K06 · teplá perleť":"pigment","Perleť K06 · tón v hranách":"solid",
      "S2 · Oceľovomodré štítky":"hood","S4 · Saténový tyrkysový most":"bridge"},
 k04:{"Lak K04 · teplý ametystový pigment":"pigment",
     "Ametyst · svetlý lom kapoty":"solid","Ametyst · členenie prahu":"solid","Ametyst · tmavší nosník":"solid",
     "V2 · jasný ametyst na hrane čelnej plochy":"solid","V2 · ametyst plecného lomu blatníka":"solid"},
 k05:{"Lak K05 · teplý smaragd":"pigment","Lak K05 · hlboký smaragd lomu":"solid","Lak K05 · plynulý farebný lem nárazníkov":"transition"},
};
const swatches=new Map(),packCache=new Map();
async function checkedFetch(file,type){
 const response=await fetch(file);
 if(!response.ok)throw Error("Neúplný miestny súbor: "+file);
 return response[type]();
}
function loadPack(car){
 if(!packCache.has(car)){
  const path="lak-stage/"+car;
  packCache.set(car,Promise.all([checkedFetch(path+".json","json"),checkedFetch(path+".bin","arrayBuffer")])
   .catch(err=>{packCache.delete(car);throw err;}));
 }
 return packCache.get(car);
}
async function reassemble(car,stage){
 const [table,raw]=await loadPack(car),s=table[stage],bin=new Uint8Array(raw);
 const head=atob(s.prefix),buffer=new Uint8Array(s.bytes);
 let used=0;for(let i=0;i<head.length;i++)buffer[used++]=head.charCodeAt(i);
 for(const [a,n] of s.segments){
  if(!Number.isSafeInteger(a)||!Number.isSafeInteger(n)||a<0||n<=0||a+n>bin.length||used+n>buffer.length)
   throw Error("Neplatný opis 3D súboru.");
  buffer.set(bin.subarray(a,a+n),used);used+=n;
 }
 if(used!==buffer.length)throw Error("Neúplný 3D súbor.");
 const digest=await crypto.subtle.digest("SHA-256",buffer);
 const key=Array.from(new Uint8Array(digest),q=>q.toString(16).padStart(2,"0")).join("");
 if(key!==s.sha256)throw Error("Pôvodný 3D súbor sa nezhoduje.");
 return {scene:(await loader.parseAsync(buffer.buffer,"lak-stage/")).scene,sourceSHA:key};
}
function slotRole(ob,car,mat){
 const table=pigment[car];
 if(!Object.hasOwn(table,mat.name))return null;
 if(car==="k01"&&table[mat.name]==="pigment"){
  const host=ob.name+" "+(ob.parent?.name||"");
  if(!host.includes("C01_Karoséria"))return null; // Same stock material also serves both rear optics.
 }
 return table[mat.name];
}

const assetLoader=new T.TextureLoader();
function sourceFor(id,suffix){
 const k=id+"-"+suffix;
 if(!swatches.has(k)){
  swatches.set(k,assetLoader.loadAsync("lak-modely/"+k+".png").then(t=>{const im=t.image;t.dispose();return im;})
   .catch(err=>{swatches.delete(k);throw err;}));
 }
 return swatches.get(k);
}
async function loadDisplay(info){
 const base=MestoGarazLak.cars[info.car],table=pigment[info.car];
 const req=Object.keys(base.palette).filter(x=>x!==base.defaultId);
 const entry=reassemble(info.car,info.displayStage);
 const allTextures=req.flatMap(id=>[...new Set(Object.values(table))].filter(x=>x!=="solid")
    .map(x=>sourceFor(id,x).then(im=>[id+"/"+x,im])));
 const [g,maps]=await Promise.all([entry,Promise.all(allTextures)]);
 const root=g.scene.getObjectByName(locations[info.car]);
 if(!root)throw Error("Chýba 3D model auta "+info.car);
 const byRole={},meshList=[];
 root.traverse(ob=>{
  if(!ob.isMesh)return;
  ob.castShadow=true;ob.receiveShadow=true;
  const mats=Array.isArray(ob.material)?ob.material:[ob.material];
  const role=mats.map(m=>slotRole(ob,info.car,m));
  for(const z of role)if(z)byRole[z]=(byRole[z]||0)+1;
  meshList.push({ob,original:ob.material,mats,role});
 });
 if(!byRole.pigment||!byRole.solid||(info.car==="k05"&&!byRole.transition))throw Error("Chýba pôvodná plocha laku.");
 return {root,byRole,meshList,maps:new Map(maps),cache:new Map(),base,car:info.car,sourceSHA:g.sourceSHA};
}
function paintDisplay(v,id){
 if(!Object.hasOwn(v.base.palette,id))id=v.base.defaultId;
 if(v.paint===id)return;
 v.paint=id;
 for(const {ob,original,mats,role} of v.meshList){
  if(id===v.base.defaultId||!role.some(Boolean)){ob.material=original;continue;}
  const M=mats.map((m,i)=>{
   const part=role[i];if(!part)return m;
   const key=m.uuid+"/"+id;if(v.cache.has(key))return v.cache.get(key);
   const v1=m.clone();
   if(part==="solid"){
    const srcColor=m.color.getRGB(new T.Color(),T.SRGBColorSpace);
    const baseStock=new T.Color(v.base.palette[v.base.defaultId]).getRGB(new T.Color(),T.SRGBColorSpace);
    const next=new T.Color(v.base.palette[id]).getRGB(new T.Color(),T.SRGBColorSpace);
    const d=.40*(srcColor.r-baseStock.r)+.44*(srcColor.g-baseStock.g)+.16*(srcColor.b-baseStock.b);
    v1.color.setRGB(...["r","g","b"].map((k)=>T.MathUtils.clamp(next[k]+d*.97+(srcColor[k]-baseStock[k]-d)*.23,0,1)),T.SRGBColorSpace);
   }else{
    if(!m.map)throw Error("Chýba pôvodná textúra: "+m.name);
    const map=m.map.clone();
    // Texture.clone() shares the Source. Replace the Source, don't assign into the stock object.
    map.source=new T.Source(v.maps.get(id+"/"+part));map.needsUpdate=true;v1.map=map;
   }
   v.cache.set(key,v1);return v1;
  });
  ob.material=Array.isArray(original)?M:M[0];
 }
}
function disposeDisplay(v){
 if(!v)return;
 v.root.removeFromParent();
 const materials=new Set(v.cache.values()), geometries=new Set(), textures=new Set();
 for(const {ob,mats} of v.meshList){
  geometries.add(ob.geometry);for(const stock of mats)materials.add(stock);
 }
 for(const m of materials){
  for(const a of Object.values(m))if(a?.isTexture)textures.add(a);
  m.dispose();
 }
 for(const tex of textures)tex.dispose();
 for(const geom of geometries)geom.dispose();
}
const liftNames=new Set(["Nájazdová plošina", "Spodná opora", "Rameno", "Rameno.001", "Nájazd", "Nájazd.001", "Nájazdová plošina.001", "Spodná opora.001", "Rameno.002", "Rameno.003", "Nájazd.002", "Nájazd.003"]);
const bays=level===1?[0]:level===2?[-1.73,1.73]:[-3.46,0,3.46];
const decor=Dielna.build(T,scene,view,level,bays,schedule);
let selected=null,nightMode=false,seasonMode='leto',focus=false;
const loadedCars=new Map(),pendingCars=new Map(),failedCars=new Map();
// A discarded frame cancels its fetches. Keep a cached page resumable.
window.addEventListener("pagehide",event=>{if(!event.persisted)pendingCars.clear();});
let workPlan=[], planKey="";
function byId(id){return workPlan.find(x=>x.id===id);}
function moveToFloor(v,record){
 // Use evaluated model bounds only for translation. Do not resize or compress a vehicle.
 v.root.position.set(0,0,0);
 v.root.quaternion.set(0,1,0,0);
 v.root.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(v.root),sz=b.getSize(new T.Vector3()),mid=b.getCenter(new T.Vector3());
 if(Math.abs(b.min.y)>.002||sz.x>2.25||sz.y>1.86||sz.z>4.946||![sz.x,sz.y,sz.z].every(Number.isFinite))
  throw Error("Model sa v tejto mierke nezmestí na podlahu: "+record.id);
 v.root.position.set(bays[record.slot]-mid.x,-b.min.y,.24-mid.z);
 v.root.updateMatrixWorld(true);
}
function showCars(){
 const outdoors=ext&&!l5;
 decor.sync(workPlan,selected,ext,nightMode,seasonMode);
 const main=byId("roadster");
 car.visible=!!main&&main.built>0&&!outdoors;
 if(main&&layout&&main.slot!==0)throw Error("Roadster patrí na ľavý zdvihák.");
 const leftIsFloor=workPlan.some(x=>x.slot===0&&x.id!=="roadster");
 garage.traverse(o=>{
  const id=o.userData.name||o.name;
  if(o.userData.preview_group==="ZDVIHAK"||liftNames.has(id))o.visible=!outdoors&&!leftIsFloor;
 });
 for(const [id,v] of loadedCars){
  const r=byId(id);
  v.root.visible=!!r&&r.stage===v.stage&&!outdoors;
  if(r&&v.root.visible){moveToFloor(v,r);paintDisplay(v,r.paint);}
 }
 webgl.shadowMap.needsUpdate=true;schedule();
}
function requestCars(plan){
 const active=new Set(plan.map(r=>r.id));
 for(const k of swatches.keys())if(!active.has(k.slice(0,3)))swatches.delete(k);
 for(const k of packCache.keys())if(!active.has(k))packCache.delete(k);
 for(const [id,v] of loadedCars){
  if(!active.has(id)||plan.find(r=>r.id===id).stage!==v.stage){disposeDisplay(v);loadedCars.delete(id);}
 }
 for(const [id,x] of pendingCars)if(!active.has(id)||x.stage!==plan.find(r=>r.id===id)?.stage)pendingCars.delete(id);
 for(const [id,i] of failedCars)if(!active.has(id)||i!==plan.find(r=>r.id===id)?.stage)failedCars.delete(id);
 workPlan=plan;
 for(const r of plan){
  if(r.id==="roadster"||loadedCars.has(r.id)||pendingCars.has(r.id)||failedCars.has(r.id))continue;
  const item={stage:r.stage};pendingCars.set(r.id,item);
  loadDisplay({car:r.id,displayStage:r.stage}).then(v=>{
   if(pendingCars.get(r.id)!==item){disposeDisplay(v);return;}
   try{
    moveToFloor(v,byId(r.id));
    v.stage=r.stage;loadedCars.set(r.id,v);scene.add(v.root);
   }catch(e){disposeDisplay(v);failedCars.set(r.id,r.stage);console.error(e);}
   pendingCars.delete(r.id);showCars();notify("garazL1:car-changed");
  }).catch(e=>{
   // WebKit can reject fetches before pagehide. Only report an error if
   // this same car is still expected when the scene next draws.
   requestAnimationFrame(()=>{
    if(pendingCars.get(r.id)!==item)return;
    pendingCars.delete(r.id);failedCars.set(r.id,r.stage);console.error(e);
    notify("garazL1:car-changed");
   });
  });
 }
 showCars();
}
let ext=false, stage=0, step=0, yaw=.72, pending=0;
car.visible=false;
function applyStage(){
 for(const r of defs.values()){
  r.o.visible=step>=r.min_stage&&!(step===4&&r.hidden_in_stage_4)&&stage>=(r.upgrade_min??0)&&stage<(r.upgrade_hide_at??6);
  for(const [o,m] of r.slots)o.material=r.use_primer_before_7&&step<7?primer:(step===10&&paintMeshes.has(o)?materialFor(m):m);
 }
 webgl.shadowMap.needsUpdate=true;schedule();
}
function schedule(){if(!pending)pending=requestAnimationFrame(draw)}
function draw(){
 if(pending){cancelAnimationFrame(pending);pending=0}
 const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
 const aspect=w/h;
 decor.size(w,h,nightMode,seasonMode);
 const target=wide?(ext?new T.Vector3(0,2.17,1.69):new T.Vector3(-.12,.95,-.04)):
   (ext?new T.Vector3(0,1.75,1.12):new T.Vector3(0,1.07,-.04));
 const y=threeBays?(ext?5.9:10.6):l2?(ext?5.4:11.5):(ext?7.2:10.4);
 const radius=ext?15.5:13.6;
 cam.position.set(target.x+Math.sin(yaw)*radius,y,target.z+Math.cos(yaw)*radius);
 // Pull the orthographic camera back along the same ray so the foreground
 // stays inside the near plane on tall screens. Framing and hit tests stay aligned.
 cam.position.sub(target).multiplyScalar(5.2).add(target);
 cam.lookAt(target);cam.updateMatrixWorld(true);
 // Fit projected, approved metre-space envelopes, not a rescaled model.
 const lo=threeBays?(ext?[-7.31,-.22,-3.62]:[-6.33,-.18,-3.30]):l2?(ext?[-5.58,-.22,-3.62]:[-4.60,-.18,-3.30]):(ext?[-3.4,-.14,-3.65]:[-2.63,-.18,-3.30]);
 const hi=threeBays?(ext?[7.31,5.37,5.99]:[6.33,3.12,3.30]):l2?(ext?[5.58,5.37,5.99]:[4.60,3.12,3.30]):(ext?[3.4,4.80,5.55]:[2.62,3.14,3.32]);
 let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;
 for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){
  const v=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse);
  minx=Math.min(minx,v.x);maxx=Math.max(maxx,v.x);miny=Math.min(miny,v.y);maxy=Math.max(maxy,v.y);
 }
 let cx=(minx+maxx)/2,cy=(miny+maxy)/2+Math.min(.62,.10/aspect);
 let sy=Math.max((maxy-miny)*(ext?1.31:1.38),(maxx-minx)*(wide?1.12:1.2)/aspect)/2;
 const slot=byId(selected)?.slot;
 if(focus&&!ext&&slot!=null){
  // Frame a full length car from any angle, keeping the parking bay in view.
  const centre=new T.Vector3(bays[slot],.75,.21).applyMatrix4(cam.matrixWorldInverse);
  const width=3.54*Math.abs(Math.cos(yaw))+5.56*Math.abs(Math.sin(yaw));
  cx=centre.x;cy=centre.y;sy=Math.max(5.75,width/aspect)/2;
 }
 cam.left=cx-sy*aspect;cam.right=cx+sy*aspect;cam.top=cy+sy;cam.bottom=cy-sy;cam.updateProjectionMatrix();
 const size=webgl.getSize(new T.Vector2());
 if(size.width!==w||size.height!==h)webgl.setSize(w,h,false);
 webgl.render(scene,cam);
}
const turn=d=>{yaw=T.MathUtils.clamp(yaw+d,ext?-.67:wide?-.39:.28,ext?.68:wide?.48:1.18);schedule()};
$('left').onclick=()=>turn(-.23);$('right').onclick=()=>turn(.23);
let drag=null;
canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,start:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){if(!drag.moved&&Math.hypot(drag.start-e.clientX,drag.y-e.clientY)<6)return;
 drag.moved=true;turn((drag.x-e.clientX)/135);drag.x=e.clientX}});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId||drag.moved||Math.hypot(drag.start-e.clientX,drag.y-e.clientY)>=6)return;
 const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();
 ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
 // The first solid surface blocks taps, even when a car is behind the facade.
 const owners=new Map(),meshes=[];
 for(const {id} of workPlan){
  const root=id==="roadster"?car:loadedCars.get(id)?.root;
  if(root?.visible)owners.set(root,id);
 }
 scene.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
 for(const hit of ray.intersectObjects(meshes,false)){
  const obj=hit.object;
  const mat=Array.isArray(obj.material)?obj.material[hit.face.materialIndex]:obj.material;
  if(!mat.visible||mat.opacity===0)continue;
  let root=obj;
  while(root&&!owners.has(root))root=root.parent;
  if(!root&&mat.transparent&&mat.opacity<1)continue;
  const picked=owners.get(root);
  if(picked)parent.dispatchEvent(new parent.CustomEvent("garazL1:choose",{detail:{source:window,id:picked}}));
  break;
 }
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>drag=null);
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-.23:.23)}});
function applyMode(out,night,season=seasonMode){
 if(ext!==out||cached.out===null)yaw=out?(wide?.015:.32):threeBays?.20:l2?.24:.72;
 ext=out;nightMode=night;seasonMode=season;
 // Hide legacy GLB shells on L1-L4 exterior (dielna.js draws bespoke GAR_L1-L4 shells).
 // On L5, keep GLB interior/lifts/warmLights visible through the 3 open bays.
 garage.visible=l5||!ext;
 garage.traverse(o=>{
  const k=o.userData.preview_group;
  if(wide){
   if(k==='exterier')o.visible=false;
   if(k==='zdvihak'||k==='interier')o.visible=l5||!ext;
  }else if(k)o.visible=!ext&&['DIELNA','ZDVIHAK'].includes(k);
 });
 const dark=night;
 for(const [m,base] of lanternGlass){
  if(ext&&dark)m.emissive.setRGB(3.2,1.52,.38);
  else m.emissive.copy(base);
 }
 // Keep the approved light nodes, colors and positions. Scale authored photographic
 // candela for this view's existing exposure and cheap no-shadow room fill.
 for(const light of warmLights){light.visible=true;light.intensity=ext?(dark?14:7.5):(dark?9:5.5);}
 ambient.intensity=dark?(wide?1.12:.88):(season==='zima'?2.38:2.30);
 sun.intensity=dark?(wide?.78:.64):(season==='zima'?2.15:2.25);
 {
  const dayAmb=season==='zima'?'#e5f0ff':season==='jesen'?'#ffefd4':season==='jar'?'#fff5e2':'#fff3dc';
  const dayGround=season==='zima'?'#a2b0c2':season==='jesen'?'#987f62':'#928270';
  const daySun=season==='zima'?'#eef5ff':season==='jesen'?'#ffe0b2':season==='jar'?'#fff5e2':'#fff1d2';
  const dayFill=season==='zima'?'#cfe4ff':'#e3f3ff';
  ambient.color.set(dark?'#9ab9ef':dayAmb);
  ambient.groundColor.set(dark?'#576383':dayGround);
  sun.color.set(dark?'#aac3f7':daySun);
  fill.color.set(dark?'#91b6f4':dayFill);
  fill.intensity=dark?.39:.65;
 }
 document.body.classList.toggle('night',night);
 showCars();
}
let cached={built:-1,upgrade:-1,out:null,night:null,season:null,paint:null};
function carState(id,s){
 if(id==="roadster")return "ready";
 if(loadedCars.get(id)?.stage===s)return "ready";
 if(failedCars.get(id)===s)return "error";
 return "loading";
}
window.garazL1View={
 paintReady(id,s){return document.body.dataset.ready==="true"&& (id==="roadster"?canPaint:carState(id,s)==="ready");},
 carState,
 set({plan,selected:active,focus:closeUp,out,night,season="leto",turnLeft,turnRight,canvasLabel}){
  $("left").setAttribute("aria-label",turnLeft);$("right").setAttribute("aria-label",turnRight);canvas.setAttribute("aria-label",canvasLabel);
  // Only actual parent-owned assigned cars are submitted; malformed stage or position is ignored.
  if(!Array.isArray(plan)||plan.length>bays.length||new Set(plan.map(x=>x.slot)).size!==plan.length||
    new Set(plan.map(x=>x.id)).size!==plan.length||!plan.every(x=>Number.isInteger(x.slot)&&x.slot>=0&&x.slot<bays.length&&
      (x.id==="roadster"||Object.hasOwn(locations,x.id))&&Number.isInteger(x.stage)&&x.stage>=0&&x.stage<=5))return;
  const nextSeason=["jar","leto","jesen","zima"].includes(season)?season:"leto";
  if(focus!==closeUp){focus=closeUp;schedule();}
  if(selected!==active){selected=active;decor.sync(plan,selected,out,night,nextSeason);schedule();}
  if(out!==cached.out||night!==cached.night||nextSeason!==cached.season)applyMode(out,night,nextSeason);
  const target=plan.find(x=>x.id==="roadster");
  const built=target?.built??0,upgrade=target?.stage??0,paint=target?.paint??MestoGarazLak.defaultId;
  if(canPaint&&paint!==cached.paint)paintColor=Object.hasOwn(MestoGarazLak.palette,paint)?paint:MestoGarazLak.defaultId;
  if(built!==cached.built||upgrade!==cached.upgrade||(canPaint&&paint!==cached.paint)){step=built;stage=upgrade;applyStage();}
  const key=JSON.stringify(plan);
  if(key!==planKey){planKey=key;requestCars(plan);}
  cached={built,upgrade,out,night,season:nextSeason,paint};
 },
};
const notify=type=>parent.dispatchEvent(new parent.CustomEvent(type,{detail:window}));
canvas.addEventListener('webglcontextlost',()=>{document.body.dataset.ready='error';notify('garazL1:renderer-error')});
new ResizeObserver(schedule).observe(view);
$('fallback').hidden=true;
document.body.dataset.ready='true';
notify('garazL1:renderer-ready');

}catch(e){console.error(e);document.body.dataset.ready='error';parent.dispatchEvent(new parent.CustomEvent('garazL1:renderer-error',{detail:window}))}
})();
