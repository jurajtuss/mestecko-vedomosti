"use strict";
const K5View=(()=>{
 const $=id=>document.getElementById(id);
 async function build(profile,opponents,motion,leaving=()=>false) {
  const view=$('view'),urls=[],make=src=>{const u=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));urls.push(u);return u;};
  const c=make(VENDOR_K4.core),m=make(VENDOR_K4.three.replaceAll('./three.core.js',c));
  const u=make(VENDOR_K4.util.replaceAll("from 'three'",`from '${m}'`));
  const v=make(VENDOR_K4.gltf.replaceAll("from 'three'",`from '${m}'`).replaceAll('../utils/BufferGeometryUtils.js',u));
  const [T,{GLTFLoader}]=await Promise.all([import(m),import(v)]);
  for(const z of urls)URL.revokeObjectURL(z);
  if(leaving())return null;
  const loader=new GLTFLoader(), specs=[{id:profile.id,tier:profile.stage,paint:profile.paint},...opponents];
  const [{buildIsland},{background},{circuit},{finishShow},...nodes]=await Promise.all([
    import('./ukazky/ostrov.mjs?v=etapa3-draha-3d-1'),import('./ukazky/horizont.mjs?v=etapa3-draha-3d-1'),
    import('./riviera.mjs?v=etapa3-draha-3d-1'),import('./oslava.mjs'),...specs.map(x=>K7AutoView.load(T,loader,x.id,x.tier,x.paint))
  ]);
  if(leaving())return null;
  const scene=new T.Scene(),group=new T.Group();scene.add(group);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const progress=K5Save.raw()?.priebeh;
  const place=progress?.rodic?.miesto??null;
  const city=progress && MestoStavba.city(progress);
  const garage=city && MestoStavba.built(city,'GAR') ? city.levels.GAR||1 : 0;
  MestoCas.setPlace(place);
  const cas=MestoCas.here();
  const {night,phase}=cas,level=profile.trackLevel;
  const season=(typeof MestoCas.theme==='function'?MestoCas.theme(progress?.ozdoby,cas.season):null)||'leto';
  const pickSeason=(jar,leto,jesen,zima)=>season==='zima'?zima:season==='jesen'?jesen:season==='jar'?jar:leto;
  const mix=(day,dusk)=>new T.Color(day).lerp(new T.Color(dusk),night);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  // Do not queue dozens of full WebGL frames on a busy GPU. Poll the last fence
  // without blocking the main thread. Stops and the final frame always render.
  const gl=renderer.getContext();
  let fence=null,submitted=0,slowFrames=0;
  function available(){
    if(!fence)return true;
    if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return false;
    gl.deleteSync(fence);fence=null;
    const ms=performance.now()-submitted;
    if(ms>70&&ms<700)slowFrames++;else slowFrames=0;
    if(slowFrames>=4&&renderer.getPixelRatio()>.75){
      renderer.setPixelRatio(Math.max(.75,renderer.getPixelRatio()*.8));slowFrames=0;
    }
    return true;
  }
  function draw(){
    submitted=performance.now();renderer.render(scene,camera);
    if(fence)gl.deleteSync(fence);
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    gl.flush();
  }
  renderer.setPixelRatio(Math.min(1.35,devicePixelRatio||1));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label',K7Text.t('canvasAria'));
  view.prepend(renderer.domElement);
  const camera=new T.PerspectiveCamera(46,1,.065,480);
  scene.background=mix(pickSeason('#66b0e0','#5a9ed6','#84a7c4','#9ab6ce'),'#0a193b');
  scene.fog=new T.FogExp2(mix(pickSeason('#f4f6e8','#ffefce','#f0d5b0','#dde8f2'),'#14284f'),.0054+night*.004);
  const hemi=new T.HemisphereLight(mix(pickSeason('#fff8e6','#fff2d6','#ffecd0','#e6f1ff'),'#7c9ed5'),mix(pickSeason('#98b498','#a1b5b4','#a89172','#9cb0c4'),'#574d6a'),(season==='zima'?1.96:1.88)-.23*night);
  const sun=new T.DirectionalLight(mix(pickSeason('#fff5dc','#fff0d6','#ffdfb0','#edf5ff'),'#91bbec'),(season==='zima'?2.12:2.24)-1.11*night);
  if(night>0&&night<1)sun.color.lerp(new T.Color(phase==='svitanie'?'#ffcc85':'#ff9361'),3*night*(1-night));
  sun.position.set(29,50,-29);
  const rim=new T.DirectionalLight(pickSeason('#c4e5ff','#b7dbf7','#ffe0b8','#d4e8ff'),.96-.47*night);rim.position.set(-5,5,12);
  scene.add(hemi,sun,rim);
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const pos=(s,lane=0,y=0)=>{const a=motion.pose(s,lane);return vec(a.x,y,-a.y)};
  const forward=s=>pos(s+.85).sub(pos(s-.85)).normalize();
  const half=s=>ROUTE_K5.half[(Math.round(s/motion.T*ROUTE_K5.half.length)%ROUTE_K5.half.length+ROUTE_K5.half.length)%ROUTE_K5.half.length];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const brush=canvas.getContext('2d'),fade=brush.createRadialGradient(64,64,3,64,64,64);
  fade.addColorStop(0,'#fff');fade.addColorStop(.52,'#ffffffaa');fade.addColorStop(1,'#ffffff00');
  brush.fillStyle=fade;brush.fillRect(0,0,128,128);
  const white=new T.CanvasTexture(canvas),contact=white.clone();
  const ink=document.createElement('canvas');ink.width=ink.height=128;
  const inkCtx=ink.getContext('2d');inkCtx.drawImage(canvas,0,0);inkCtx.globalCompositeOperation='source-in';inkCtx.fillStyle='#1d1722';inkCtx.fillRect(0,0,128,128);
  contact.source=new T.Source(ink);contact.needsUpdate=true;
  const art={T,group,pos,half,forward,v:vec,sharp:false,contact,level,garage,night,season,dawn:phase==='svitanie',extras:circuit};
  const sky=background(art),island=buildIsland(art);
  const details=group.children.filter(o=>o.userData.detail);
  const plane=new T.PlaneGeometry(1,1);
  function pool(root,z,w,d,color,opacity,map=white){
    const glow=new T.Mesh(plane,new T.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:map===white?T.AdditiveBlending:T.NormalBlending}));
    glow.position.set(0,.026,z);glow.rotation.x=-Math.PI/2;glow.scale.set(w,d,1);root.add(glow);return glow;
  }
  function wheelsFor(root,id){
    const wheels=[];
    if(id!=='roadster'){
      root.traverse(n=>{if(n.name.startsWith('KOTVA_KOLESA_'))wheels.push(n);});
    }else{
      const anchors=[1,2,3,4].map(n=>root.getObjectByName('WHEEL_ANCHOR_'+n).position);
      for(const anchor of anchors){const pivot=new T.Group();pivot.position.copy(anchor);root.add(pivot);wheels.push(pivot);}
      // The roadster groups all four wheel meshes by material. Split triangle
      // indices once on the instance, retaining upgrade visibility and UVs.
      for(const o of root.children.filter(node=>node.visible&&/^(K29_02_0[0-3]|S01_SPORT_DISKY)$/.test(node.name))){
        o.updateMatrixWorld(true);root.updateMatrixWorld(true);
        o.traverse(child=>{
          if(!child.isMesh)return;
          const relative=root.matrixWorld.clone().invert().multiply(child.matrixWorld);
          const geo=child.geometry.clone().applyMatrix4(relative),p=geo.attributes.position;
          const indices=geo.index?.array??Array.from({length:p.count},(_,i)=>i);
          const sets=anchors.map(()=>[]),point=vec();
          for(let j=0;j<indices.length;j+=3){
            point.fromBufferAttribute(p,indices[j]);
            const dist=anchors.map(a=>a.distanceToSquared(point));
            sets[dist.indexOf(Math.min(...dist))].push(indices[j],indices[j+1],indices[j+2]);
          }
          sets.forEach((set,k)=>{
            if(!set.length)return;
            const a=anchors[k],g=geo.clone();g.setIndex(set);g.translate(-a.x,-a.y,-a.z);
            wheels[k].add(new T.Mesh(g,child.material));
          });
          geo.dispose();
        });
        o.visible=false;
      }
    }
    return wheels.map(o=>({o,base:o.quaternion.clone(),r:Math.max(.26,o.position.y),front:o.position.z<0}));
  }
  const fleet=nodes.map(({root},i)=>{
    const wheels=wheelsFor(root,specs[i].id),pivot=new T.Group();
    root.scale.multiplyScalar(.8);pivot.add(root);scene.add(pivot);
    const model=motion.model[i],w=motion.width[i],front=motion.nose[i],rear=model.rear*.8;
    pool(pivot,.05,w*1.6,motion.length[i]*1.4,0xffffff,.94,contact);
    const brake=new T.MeshBasicMaterial({color:'#ff3925'}),tail=new T.Group();pivot.add(tail);
    for(const d of [-1,1]){
      const l=new T.Mesh(new T.SphereGeometry(.062,8,6),brake);
      l.scale.set(2.1,.68,1);l.position.set(d*w*.32,.4,rear-.05);tail.add(l);
      const sprite=new T.Sprite(new T.SpriteMaterial({map:white,color:'#ff2008',transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      sprite.position.copy(l.position);sprite.position.z+=.08;sprite.scale.set(.49,.26,1);tail.add(sprite);
      if(night>.05){
        const lamp=new T.Sprite(new T.SpriteMaterial({map:white,color:'#fff5bd',transparent:true,opacity:night,blending:T.AdditiveBlending,depthWrite:false}));
        lamp.scale.set(.72,.49,1);lamp.position.set(d*w*.32,.38,-front+.02);pivot.add(lamp);
        pool(pivot,-front-1.5,1.9,5.4,'#ffe899',night*.34).position.x=d*w*.38;
      }
    }
    return {root,pivot,wheels,tail,brake,glow:pool(pivot,rear+.85,w*1.6,3.8,'#ff7b32',0)};
  });
  const nitro=K10NitroVyfuk.create(T,fleet[0].root,profile.id,reduced.matches);
  const show=finishShow(T,scene,fleet[0].pivot,camera,renderer,sky,draw,available);
  const ease=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)};
  let last,bounds,W=0,H=0,draws=0,stopped="";
  function paint(poses,ix,driving,nitroProgress=null,p=0,split=0){
    last=[poses,ix,driving,nitroProgress,p,split];
    const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;
    if(w!==W||h!==H){renderer.setSize(w,h,false);W=w;H=h;}
    camera.aspect=w/h;
    if(show.active&&ix===10){show.redraw();return;}
    if(show.active)show.stop();
    const key=driving?'':[w,h,ix,...poses.map(q=>q.s),split].join('/');
    if(key&&key===stopped)return;
    stopped=key;
    const calm=reduced.matches;
    const time=calm?0:(ix+(driving?p:0))*5.3;
    const fire=driving&&nitroProgress!==null&&!calm;
    nitro.paint(fire?nitroProgress:null);
    const brake=driving?ease((p-.81)/.14):1,accel=driving?1-ease(p/.2):0;
    poses.forEach(({x,y,s,fx,fy},i)=>{
      const {pivot,root,wheels,tail,glow}=fleet[i];
      const bend=forward(s+1).cross(forward(s-1)).y;
      pivot.position.set(x,.012,-y);pivot.rotation.y=Math.atan2(-fx,fy);
      root.rotation.z=calm?0:bend*.082;
      root.rotation.x=calm?0:.018*(accel-brake)+.005*Math.sin(s*1.76);
      root.position.y=calm?0:.005*Math.sin(s*2.15);
      for(const {o,base,r,front} of wheels){
        o.quaternion.copy(base);if(front)o.rotateY(-bend*.78);o.rotateX(-s/(.8*r));
      }
      tail.visible=brake>.32||night>.3;
      fleet[i].brake.color.set(brake>.32?'#ff3925':'#92211c');
      tail.scale.y=brake>.32?1:.94;
      glow.material.opacity=i===0&&fire&&p<.72?(.28+.62*night)*ease((.72-p)/.17):0;
    });
    const {s,lane}=poses[0],portrait=w/h<1;
    const focus=fleet[0].pivot.position,dir=forward(s),side=vec(dir.z,0,-dir.x);
    const distance=Math.min(...poses.slice(1).map(a=>Math.abs(a.s-s)));
    const duel=calm?0:1-ease((distance-2)/6);
    const pull=calm?0:duel*.8+(fire?Math.sin(p*Math.PI)*.52:0);
    const ahead=pos(s+4.5,lane*.43,.5);
    const target=focus.clone().addScaledVector(dir,4.4).add(vec(0,.5,0)).lerp(ahead,portrait?.12:.56);
    const eye=focus.clone().addScaledVector(dir,-5.65-pull-(portrait?1.52:0)).add(vec(0,2.52+pull*.37+(portrait?1.1:0),0));
    eye.addScaledVector(side,-lane*(portrait?.15:.32));
    const corner=ease((1-dir.dot(forward(s-4)))*2.1);
    eye.lerp(pos(s-(portrait?7:5.7),0,portrait?5.3:4.15),corner*.86);
    if(corner){
      const look=focus.clone().sub(eye);look.y=0;
      target.lerp(focus.clone().addScaledVector(look,.5).add(vec(0,.43,0)),corner*.9);
    }
    let offset=0;
    if(ix===0){
      const blend=driving?ease(p/.22):0;
      eye.lerp(pos(-18.9,portrait?0:-2.2,portrait?6.8:5.22),1-blend);
      target.lerp(pos(-6.6,0,.38),1-blend);offset=portrait?0:.19*(1-blend);
    }
    if(ix===9&&driving&&!calm){
      const sideView=ease((s-motion.T+19)/13)*(1-ease((s-motion.T-6)/14));
      eye.lerp(pos(s-(portrait?3.5:1.55),lane>0?-2.79:2.79,portrait?3.6:1.91),sideView);
      target.lerp(focus.clone().add(vec(0,.47,0)),sideView);
    }
    const finishZoom=ix===9&&driving&&!calm?ease((s-motion.T+19)/13)*(1-ease((s-motion.T-6)/14)):0;
    camera.fov=(portrait?58:46)+pull*2+finishZoom*(portrait?23:9);
    camera.position.copy(eye);camera.lookAt(target);
    camera.setViewOffset(w,h,offset*w,0,w,h);camera.updateProjectionMatrix();
    for(const batch of details){
      const sphere=batch.boundingSphere;
      batch.visible=camera.position.distanceTo(sphere.center)<sphere.radius+38;
    }
    sky(camera,time);island(time,split);
    draw();draws++;
    bounds={phase,night,level,draws,poses,scale:.8,models:nodes.map(n=>n.info),wheels:fleet.map(a=>a.wheels.length),
      triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,nitro:nitro.inspect()};
    view.dataset.phase=phase;
    view.dataset.season=season;
  }
  const observer=new ResizeObserver(()=>{if(last)paint(...last);});
  observer.observe(view);
  return {paint,available,inspect:()=>bounds,enableSound:show.enableSound,celebrate:(token,calm)=>show.start(token,level,calm),dispose(){
    observer.disconnect();show.stop();nitro.dispose();scene.traverse(o=>{
      o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();
      for(const m of [o.material].flat())if(m){m.map?.dispose();m.dispose();}
    });
    if(fence)gl.deleteSync(fence);renderer.dispose();renderer.domElement.remove();
  }};
 }
 return {build};
})();
