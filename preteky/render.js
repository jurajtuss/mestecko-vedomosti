"use strict";
const K5View=(()=>{
 const $=id=>document.getElementById(id);
 async function build(profile,opponents,motion) {
  const view=$('view'),urls=[],make=src=>{const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));urls.push(u);return u;};
  const c=make(VENDOR_K4.core),m=make(VENDOR_K4.three.replaceAll('./three.core.js',c));
  const u=make(VENDOR_K4.util.replaceAll("from 'three'",`from '${m}'`));
  const v=make(VENDOR_K4.gltf.replaceAll("from 'three'",`from '${m}'`).replaceAll('../utils/BufferGeometryUtils.js',u));
  const [T,{GLTFLoader}]=await Promise.all([import(m),import(v)]);
  for(const z of urls)URL.revokeObjectURL(z);
  const loader=new GLTFLoader(), specs=[{id:profile.id,tier:profile.stage,paint:profile.paint},...opponents];
  const [g,...nodes]=await Promise.all([loader.loadAsync("track.glb"),...specs.map(x=>K7AutoView.load(T,loader,x.id,x.tier,x.paint))]);
  const scene=new T.Scene();scene.background=new T.Color('#b6d0bc');const track=g.scene;
  // Approved K7 art retains four author previews, not participants. No K4 road is loaded.
  const removed=[];track.traverse(n=>{if(/^K4_R0[0-3]_(?:TY_APPROVED_ROADSTER_S0|SUPER_PROXY)$/.test(n.name))removed.push(n);});
  if(removed.length!==4)throw Error('Schválená dráha L4 nemá očakávanú štruktúru.');
  removed.forEach(o=>o.removeFromParent());scene.add(track);
  const removedNames=removed.map(o=>o.name),artNodes=track.getObjectsByProperty("isMesh",true).filter(n=>n.name.startsWith("ART_K7_")).length;
  const trackLevel=Number.isInteger(profile.trackLevel)&&profile.trackLevel>=1&&profile.trackLevel<=5?profile.trackLevel:1;
  const scenery=K12TrackArt.build(T,track,trackLevel,ROUTE_K5);
  const fleet=nodes.map(n=>n.root), visualScale=K12TrackArt.scale;
  // Only here, after loading a fresh instance, not in the Garage assets or
  // motion sampler. All local children (including nitro) inherit the scale.
  fleet.forEach(o=>{o.scale.multiplyScalar(visualScale);scene.add(o);});
  const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  renderer.domElement.setAttribute('aria-label',K7Text.t('canvasAria'));view.prepend(renderer.domElement);
  scene.add(new T.HemisphereLight('#fff0d6','#668976',2.2));
  const sun=new T.DirectionalLight('#fff3db',1.8);sun.position.set(-21,32,-40);scene.add(sun);
  const z=new T.DirectionalLight('#dfebff',.52);z.position.set(33,14,24);scene.add(z);
  const patches=fleet.map((_,i)=>{
   const holder=new T.Group(),flat=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:'#394d48',transparent:true,opacity:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
   flat.rotation.x=-Math.PI*.5;flat.scale.set(motion.width[i]*.56*visualScale,motion.length[i]*.49*visualScale,1);
   holder.add(flat);scene.add(holder);return holder;
  });
  const camera=new T.PerspectiveCamera(46,1,.1,350),tag=$('player-tag');
  const nitro=K10NitroVyfuk.create(T,fleet[0],profile.id,window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const unit=(x,y,z)=>new T.Vector3(x,z,-y);
  const from=a=>unit(a[0],a[1],a[2]);
  let last=null, bounds=null,draws=0,W=0,H=0;
  function paint(poses,ix,driving,nitroProgress=null){
   last={poses,ix,driving,nitroProgress};
   nitro.paint(driving?nitroProgress:null);
   const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
   if(w!==W||h!==H){renderer.setSize(w,h,false);W=w;H=h;}
   camera.aspect=w/h;
   const who=poses[0],loc=unit(who.x,who.y,0),go=unit(who.fx,who.fy,0),side=unit(-who.fy,who.fx,0);
   poses.forEach((v,i)=>{
    const o=fleet[i],f=patches[i];
    o.position.copy(unit(v.x,v.y,ROUTE_K5.world_road_z_m));o.rotation.set(0,Math.atan2(-v.fx,v.fy),0);o.updateMatrixWorld(true);
    f.position.copy(o.position);f.position.y=.047;f.rotation.y=o.rotation.y;
   });
   const fixed=!driving&&({0:'START',7:'OBLUK',9:'ROVINKA',10:'CIEL'})[ix],ref=fixed&&K4_SCENA.shots[fixed];
   if(ref){camera.fov=ref.fov;camera.position.copy(from(w/h<1.24?ref.portraitCamera:ref.camera));camera.lookAt(from(ref.target));}
   else{
    camera.fov=47;
    const eye=loc.clone().addScaledVector(go,-14.5).addScaledVector(side,-7.2);eye.y=7.6;
    camera.position.copy(eye);
    const aim=loc.clone().addScaledVector(go,5.6);aim.y=.6;camera.lookAt(aim);
   }
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   if(!driving){
    // Widen the view adaptively rather than altering the model geometry.
    const tip=fleet[0].position.clone(), xs=poses.map(o=>o.x),ys=poses.map(o=>o.y);
    const mean=unit(xs.reduce((a,b)=>a+b)/4,ys.reduce((a,b)=>a+b)/4,.6);
    // Keep an authentic camera orientation for the checkpoint; only retreat/point at the field as needed.
    for(let i=0;i<9;i++){
     if(fleet.every(o=>{const at=o.position.clone().add(new T.Vector3(0,.65,0)).project(camera);return Math.abs(at.x)<.80&&Math.abs(at.y)<.77&&at.z>-1&&at.z<1;}))break;
     camera.position.copy(mean.clone().add(camera.position.clone().sub(mean).multiplyScalar(1.16)));camera.lookAt(mean);camera.updateMatrixWorld();
    }
   }
   renderer.render(scene,camera);draws++;
   const pt=fleet[0].position.clone().add(new T.Vector3(0,1.70*visualScale,0)).project(camera);
   tag.hidden=!(Math.abs(pt.x)<.92&&Math.abs(pt.y)<.91&&pt.z>=-1&&pt.z<=1);
   if(!tag.hidden){tag.style.left=((pt.x*.5+.5)*w)+"px";tag.style.top=((.5-pt.y*.5)*h)+"px";}
   bounds={w,h,draws,triangles:renderer.info.render.triangles,poses,stage:profile.stage,variants:opponents.map(p=>[p.id,p.tier]),
    position:fleet.map(o=>o.position.toArray()),art:trackLevel===4?"L4_K7":"L"+trackLevel+"_K1",trackLevel,sceneryNodes:scenery.shown,sceneryExtraNodes:scenery.extraNodes,sceneryDetail:scenery.metrics,removed:removedNames,artNodes,models:nodes.map(n=>n.info),nitro:nitro.inspect()};
  }
  const observer=new ResizeObserver(()=>{if(last)paint(last.poses,last.ix,last.driving,last.nitroProgress);});
  observer.observe(view);
  return {paint,inspect:()=>bounds,dispose(){observer.disconnect();nitro.dispose();scenery.dispose();renderer.dispose();renderer.domElement.remove();}};
 }
 return {build};
})();
