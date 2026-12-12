import {buildIsland} from './ostrov.mjs';
import {background} from './horizont.mjs';

// Rovnaký lokálny Three.js a GLTFLoader ako vo vydaných pretekoch.
async function dependencies(){
  const files=[];
  const file=src=>{
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    files.push(url);
    return url;
  };
  const core=file(VENDOR_K4.core);
  const three=file(VENDOR_K4.three.replaceAll('./three.core.js',core));
  const module=src=>src.replaceAll("from 'three'", "from '"+three+"'");
  const util=file(module(VENDOR_K4.util));
  const gltf=file(module(VENDOR_K4.gltf).replaceAll('../utils/BufferGeometryUtils.js',util));
  try{return [await import(three),new (await import(gltf)).GLTFLoader()];}
  finally{files.forEach(o=>URL.revokeObjectURL(o));}
}

const [T,loader]=await dependencies();
const q=new URLSearchParams(location.search);
const w=Math.min(1920,Number(q.get("w"))||1152),h=w*9/16;
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:false});
renderer.setSize(w,h,false);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
renderer.outputColorSpace=T.SRGBColorSpace;
const camera=new T.PerspectiveCamera(45,w/h,.06,475);
const models=['roadster','k02','k01','k04'];
const path=K5Motion.create(models);
const vehicles=await Promise.all(models.map(id=>K7AutoView.load(T,loader,id,0)));
const scene=new T.Scene();
scene.add(new T.HemisphereLight('#fff2d6','#a1b5b4',1.88));
const sun=new T.DirectionalLight('#fff0d6',2.24);
sun.target.position.set(-42,0,-13);
sun.position.set(-13,50,-42);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-58,right:58,top:58,bottom:-58,near:1,far:135});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.044;sun.shadow.bias=-.0002;
sun.shadow.radius=2;
scene.add(sun,sun.target);
const rim=new T.DirectionalLight('#b7dbf7',.96);rim.position.set(-5,5,12);scene.add(rim);
scene.fog=new T.FogExp2('#ffefce',.0053);
const v=(x,y,z)=>new T.Vector3(x,y,z);
const pos=(s,lane=0,y=0)=>{const a=path.pose(s,lane);return v(a.x,y,-a.y)};
const forward=s=>pos(s+1).sub(pos(s-1)).normalize();
const half=s=>ROUTE_K5.half[Math.round((s+path.T)%path.T/path.T*ROUTE_K5.half.length)%ROUTE_K5.half.length];

function shade(){
  const el=document.createElement('canvas');el.width=el.height=128;
  const g=el.getContext('2d',{willReadFrequently:true}),d=g.createRadialGradient(64,64,5,64,64,64);
  d.addColorStop(0,'rgba(24,18,26,.95)');d.addColorStop(.64,'rgba(34,28,30,.82)');d.addColorStop(1,'rgba(41,32,28,0)');
  g.fillStyle=d;g.fillRect(0,0,128,128);
  const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t;
}
const contact=shade();
const wheels=[];
for(const [i,{root}] of vehicles.entries()){
  root.scale.multiplyScalar(.8);root.traverse(o=>{if(o.isMesh)o.castShadow=true});
  scene.add(root);
  const shadow=new T.Mesh(new T.PlaneGeometry(path.width[i]*1.6,path.length[i]*1.25),
    new T.MeshBasicMaterial({map:contact,transparent:true,opacity:.81,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.set(-.09,.016,.1);root.add(shadow);
  // S0 má kolesá zlúčené podľa materiálu. Vrcholy otáčame okolo pôvodných kotiev kolies.
  if(i===0){
    const anchors=[1,2,3,4].map(n=>root.getObjectByName('WHEEL_ANCHOR_'+n).position);
    for(const o of root.children.filter(node=>/^K29_02_0[0-3]$/.test(node.name))){
      o.updateMatrix();
      const mesh=o.geometry.clone().applyMatrix4(o.matrix);
      const indices=mesh.index?Array.from(mesh.index.array):Array.from({length:mesh.attributes.position.count},(_,i)=>i);
      const sets=anchors.map(()=>[]);
      for(let j=0;j<indices.length;j+=3){
        const p=v().fromBufferAttribute(mesh.attributes.position,indices[j]);
        const k=anchors.map(a=>a.distanceToSquared(p));
        sets[k.indexOf(Math.min(...k))].push(...indices.slice(j,j+3));
      }
      sets.forEach((set,k)=>{
        const anchor=anchors[k],g=mesh.clone();g.setIndex(set);g.translate(-anchor.x,-anchor.y,-anchor.z);
        const wheel=new T.Mesh(g,o.material);
        wheel.position.copy(anchor);wheel.rotation.order='YXZ';root.add(wheel);wheels.push(wheel);
      });
      o.visible=false;
    }
  }
}
const nitro=K10NitroVyfuk.create(T,vehicles[0].root,'roadster',false);
const worlds={};
let current;
function choose(style){
  if(current)current.group.visible=false;
  if(!worlds[style]){
    const group=new T.Group();scene.add(group);
    const art={T,group,pos,half,forward,v,sharp:style==='B',contact};
    const sky=background(art);const island=buildIsland(art);
    worlds[style]={group,sky,island,style};
  }
  current=worlds[style];current.group.visible=true;
  for(const name of ['a','b'])document.getElementById(name).setAttribute("aria-pressed",String(name===style.toLowerCase()));
}
const ease=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)};
const duration=7;
function paint(sec,style){
  if(style&&style!==current?.style)choose(style);
  const t=sec/duration, boost=ease((t-.29)/.26),slow=ease((t-.75)/.25);
  const s=196+t*85+boost*6-slow*2;
  const locations=[[s,.85-.32*slow],[s+6-boost*11.8,-.94],[s+14-boost*3,.83],[s+22-boost*3,-.89]];
  const bend=forward(s+1).cross(forward(s-1)).y;
  locations.forEach(([dist,lane],i)=>{
    const o=vehicles[i].root;
    const dir=forward(dist);
    o.position.copy(pos(dist,lane,.008));
    o.rotation.set(.009*Math.sin(t*24)*(i===0?1:.2),Math.atan2(-dir.x,-dir.z),bend*.075,'YXZ');
  });
  for(const wheel of wheels){
    wheel.rotation.x=-s/(.34*.8);
    if(wheel.position.z<0)wheel.rotation.y=-bend*.9;
  }
  nitro.paint(t<.29||t>.55?null:(t-.29)/.26);
  const pull=Math.sin(Math.PI*boost);
  const focus=vehicles[0].root.position,dir=forward(s);
  const eye=focus.clone().addScaledVector(dir,-5.72-.74*pull).add(v(0,2.56+.24*pull,0));
  eye.addScaledVector(v(dir.z,0,-dir.x),.47);
  camera.position.copy(eye);
  const target=pos(s+5.45,.25,.48);
  camera.lookAt(target);camera.fov=46+3*pull;camera.updateProjectionMatrix();
  current.sky(camera,sec);current.island(sec);
  renderer.render(scene,camera);

  return {s,locations,eye:eye.toArray(),target:target.toArray(),fov:camera.fov,models:vehicles.map(a=>a.info.car),scale:.8};
}
document.getElementById('stage').replaceChildren(renderer.domElement);
choose(q.get('style')==='B'?'B':'A');
let playing=!q.has('frame')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
let elapsed=0,stamp=performance.now();
const pause=document.getElementById('pause');
function frame(now){
  if(playing)elapsed=(elapsed+(now-stamp)*.001)%duration;
  stamp=now;paint(elapsed);
  if(playing)requestAnimationFrame(frame);
}
pause.textContent=playing?'Zastaviť':'Prehrať';
pause.onclick=()=>{playing=!playing;pause.textContent=playing?'Zastaviť':'Prehrať';stamp=performance.now();if(playing)requestAnimationFrame(frame)};
for(const name of ['a','b'])document.getElementById(name).onclick=()=>paint(elapsed,name.toUpperCase());
frame(stamp);window.paint=paint;
