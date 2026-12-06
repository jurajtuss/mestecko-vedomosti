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
const [g,c]=await Promise.all([loader.loadAsync('GARAZ_L1.glb'),loader.loadAsync('roadster.glb')]);
const garage=g.scene, car=c.scene.getObjectByName('ROADSTER_K29_ORIGIN');
if(!car)throw Error('Chýba model auta.');
const scene=new T.Scene();scene.add(garage,car);
const state=ASSETS.states, scale=ASSETS.scale;
car.position.fromArray(scale.car_position_three_m);
const webgl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
webgl.setClearColor(0,0);webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.5));
webgl.toneMapping=T.ACESFilmicToneMapping;webgl.toneMappingExposure=1.12;
webgl.shadowMap.enabled=true;webgl.shadowMap.type=T.PCFShadowMap;
const view=$('view'), canvas=webgl.domElement;
canvas.setAttribute('aria-label','Trojrozmerná garáž s autom na zdviháku');canvas.tabIndex=0;
view.prepend(canvas);
const ambient=new T.HemisphereLight('#fff3dc','#928270',2.30);scene.add(ambient);
const sun=new T.DirectionalLight('#fff1d2',2.25);sun.position.set(1,9,5);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-6,right:6,top:7,bottom:-7,near:.1,far:23});
sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.023;sun.shadow.bias=-.00015;scene.add(sun);
const fill=new T.DirectionalLight('#e3f3ff',.65);fill.position.set(-5,4,-3);scene.add(fill);
garage.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,80);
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
let ext=false, stage=0, step=0, yaw=.72, pending=0;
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
 const aspect=w/h; const target=ext?new T.Vector3(0,1.75,1.12):new T.Vector3(0,1.07,-.04), y=ext?7.2:10.4;
 const radius=ext?15.5:13.6;
 cam.position.set(target.x+Math.sin(yaw)*radius,y,target.z+Math.cos(yaw)*radius);
 cam.lookAt(target);cam.updateMatrixWorld(true);
 // Fit projected, approved metre-space envelopes, not a rescaled model.
 const lo=ext?[-3.4,-.14,-3.65]:[-2.63,-.18,-3.30],hi=ext?[3.4,4.80,5.55]:[2.62,3.14,3.32];
 let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;
 for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){
  const v=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse);
  minx=Math.min(minx,v.x);maxx=Math.max(maxx,v.x);miny=Math.min(miny,v.y);maxy=Math.max(maxy,v.y);
 }
 const cx=(minx+maxx)/2,cy=(miny+maxy)/2-.19;
 const sy=Math.max((maxy-miny)*1.03,(maxx-minx)*1.02/aspect)/2;
 cam.left=cx-sy*aspect;cam.right=cx+sy*aspect;cam.top=cy+sy;cam.bottom=cy-sy;cam.updateProjectionMatrix();
 webgl.setSize(w,h,false);webgl.render(scene,cam);
}
const turn=d=>{yaw=T.MathUtils.clamp(yaw+d,ext?-.8:.28,ext?.92:1.18);schedule()};
$('left').onclick=()=>turn(-.23);$('right').onclick=()=>turn(.23);
let drag=null;
canvas.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){turn((drag.x-e.clientX)/135);drag.x=e.clientX}});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>drag=null);
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-.23:.23)}});
function applyMode(out,night){
 ext=out; yaw=ext?.32:.72;
 garage.traverse(o=>{const k=o.userData.preview_group;if(k)o.visible=ext?!['ZDVIHAK'].includes(k):['DIELNA','ZDVIHAK'].includes(k)});
 car.visible=!ext;
 ambient.intensity=night&&ext?.88:2.30;sun.intensity=night&&ext?.64:2.25;
 document.body.classList.toggle('night',night&&ext);
 webgl.shadowMap.needsUpdate=true;schedule();
}
let cached={built:-1,upgrade:-1,out:null,night:null,paint:null};
window.garazL1View={
 paintReady(){return canPaint&&document.body.dataset.ready==="true"},
 set({built,upgrade,out,night,paint,turnLeft,turnRight,canvasLabel}){
  $('left').setAttribute('aria-label',turnLeft);$('right').setAttribute('aria-label',turnRight);canvas.setAttribute('aria-label',canvasLabel);
  if(out!==cached.out||night!==cached.night)applyMode(out,night);
  if(canPaint&&paint!==cached.paint)paintColor=Object.hasOwn(MestoGarazLak.palette,paint)?paint:MestoGarazLak.defaultId;
  if(built!==cached.built||upgrade!==cached.upgrade||(canPaint&&paint!==cached.paint)){step=built;stage=upgrade;applyStage();}
  cached={built,upgrade,out,night,paint};
 },
};
canvas.addEventListener('webglcontextlost',()=>{document.body.dataset.ready='error';parent.dispatchEvent(new Event('garazL1:renderer-error'))});
new ResizeObserver(schedule).observe(view);
$('fallback').hidden=true;
document.body.dataset.ready='true';
parent.dispatchEvent(new Event('garazL1:renderer-ready'));

}catch(e){console.error(e);document.body.dataset.ready='error';parent.dispatchEvent(new Event('garazL1:renderer-error'))}
})();
