/* Obrázok zo snapshotu; žiadny herný čas, I/O stavu, DOM rozhranie ani pravidlá zápasu. */
const SIDES = ['home', 'away'];
const ROLES = ['keeper', 'defense', 'midfield', 'attack'];
const SHAPES = { '2-1-1':[2,1,1], '1-2-1':[1,2,1], '1-1-2':[1,1,2] };
const PHASES = new Set(['play','choice','question','feedback','finished','visibilityPaused']);
const dir = side => side === 'home' ? 1 : -1;
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const lerp = (a,b,t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
const finite = n => typeof n === 'number' && Number.isFinite(n);
const pair = v => Array.isArray(v) && finite(v[0]) && finite(v[1]);
const px = (x,z) => [clamp(x,-18.45,18.45),clamp(z,-10.51,10.51)];
const aim = (dx,dz) => -Math.atan2(dz,dx);
const arc = (a,b,t) => a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const asset = f => new URL('./modely/'+f,import.meta.url).href;

// Three.Color.set(hex) takes sRGB; exact reference defaults are kept for blue home and brick away.
const KIT = Object.freeze({
  blue:       {shirt:0x3979a3,keeper:0x285c7c,shorts:0x304e59,mark:0xf8eaca},
  terracotta: {shirt:0xb85b45,keeper:0x854a3d,shorts:0x66382f,mark:0xf8eaca},
  purple:     {shirt:0x6949a0,keeper:0x523877,shorts:0x362751,mark:0xf8eaca},
  gold:       {shirt:0xe9b64d,keeper:0xc1963d,shorts:0x604627,mark:0x263044},
  white:      {shirt:0xf1eddf,keeper:0xcfc9b9,shorts:0x555966,mark:0x263044},
  dark:       {shirt:0x2d3747,keeper:0x424d61,shorts:0x252c39,mark:0xf8eaca}
});
const time = () => performance.now();

function assertView(view) {
  if (!view || !PHASES.has(view.phase) || !finite(view.ball?.x) || !finite(view.ball?.y)
    || !SIDES.includes(view.ball?.side)
    || !SIDES.every(side=>{
      const t=view.teams?.[side], shape=Object.hasOwn(SHAPES,t?.shape)&&SHAPES[t.shape];
      if (!shape || !Array.isArray(t.on) || t.on.length!==5 ||
        new Set(t.on.map(p=>p?.id)).size!==5 ||
        !t.on.every(p=>p&&typeof p.id==='string'&&ROLES.includes(p.role))) return false;
      return ROLES.every((r,i)=>t.on.filter(p=>p.role===r).length === (i===0?1:shape[i-1]));
    })) throw new TypeError('Invalid football view snapshot');
}

function targets(view) {
  const formations = {};
  const b=view.ball;
  for (const side of SIDES) {
    const d=dir(side),t=view.teams[side], positions=new Map();
    for (const role of ROLES) {
      const row=t.on.filter(p=>p.role===role), n=row.length;
      for (let i=0;i<n;i++) {
        const p=row[i], own=side===b.side, keeper=role==='keeper';
        const base=keeper?-16.75:role==='defense'?-10.5:role==='midfield'?-4.5:1.55;
        const x=base*d+(keeper?clamp(b.x*d*.045,-.55,.55)*d:clamp(b.x*.30,-5.4,5.4));
        const spread=n===2?(i===0?-5.45:5.45):(role==='attack'?-2.25:role==='defense'?1.7:0);
        const z=keeper?clamp(b.y*.11,-.72,.72):spread*d+clamp(b.y*(own ? .22 : .18),-2.25,2.25);
        const [tx,tz]=own&&p.id===b.holder?px(b.x-d*.53,b.y-.13*d):px(x,z);
        const dx=b.x-tx,dz=b.y-tz, yaw=Math.hypot(dx,dz)>.25?aim(dx,dz):d===1?0:Math.PI;
        positions.set(p.id,{x:tx,z:tz,yaw});
      }
    }
    formations[side]=positions;
  }
  return formations;
}

function skyAndLights(THREE,scene,level,stadium) {
  if(level===4){
    scene.background=new THREE.Color(0x344961);
    scene.add(new THREE.HemisphereLight(0xdbebff,0x899583,1.66));
    // Both lamp heads share this exact L4-only material in the approved GLB.
    const lamps=new Set();
    stadium.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of Array.isArray(o.material)?o.material:[o.material])
        if(m?.name==='Rast · bledé svetlá'&&m.emissive)lamps.add(m);
    });
    for(const m of lamps){
      m.emissive.setHex(0xffdfad);
      m.emissiveIntensity=2.3;
    }
    // One static wash from the midpoint of the two authored heads; no shadow passes.
    const wash=new THREE.DirectionalLight(0xffebcb,2.52);
    wash.position.set(0,6.691,-13.261);scene.add(wash);
    return;
  }
  scene.background=new THREE.Color(0xd5e7ee);
  scene.add(new THREE.HemisphereLight(0xfffaf0,0x899072,2.03));
  const sun=new THREE.DirectionalLight(0xffe6bf,2.20);
  sun.position.set(-11,30,10); scene.add(sun);
}

function collectAndDispose(roots,additionalMaterials,markerTexture) {
  const meshes=new Set(), materials=new Set(additionalMaterials), textures=new Set();
  for (const group of roots) group.traverse(o=>{
    if(o.geometry)meshes.add(o.geometry);
    for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])materials.add(m);
  });
  for(const m of materials)for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
  if(markerTexture)textures.add(markerTexture);
  for(const g of meshes)g.dispose();
  for(const m of materials)m.dispose();
  for(const t of textures)t.dispose();
}

export async function createScene({canvas, level, initialView, THREE, GLTFLoader, onError}) {
  let stopped=false, fatal=false, frameId=0, observer;
  let renderer, roots=[], ownedMaterials=new Set(), markerTexture, marker;
  let removeWindowResize=()=>{}, removeContext=()=>{};
  const notify=error=>{
    if(fatal||stopped)return;
    fatal=true;
    if(frameId) cancelAnimationFrame(frameId);
    frameId=0;
    try { onError?.(error); } catch { /* failing callback must not re-enter rendering */ }
  };
  const dispose=()=>{
    if(stopped)return;
    stopped=true;
    if(frameId)cancelAnimationFrame(frameId);
    frameId=0; observer?.disconnect(); removeWindowResize(); removeContext();
    collectAndDispose(roots,ownedMaterials,markerTexture);
    renderer?.dispose();
  };
  try {
    assertView(initialView);
    if(!canvas || !Number.isInteger(level) || level<1 || level>5 || !THREE || typeof GLTFLoader!=='function')
      throw new TypeError('Missing WebGL renderer input or invalid stadium level');

    renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.09;
    const contextLost=e=>{e.preventDefault();notify(new Error('Football WebGL context lost'));};
    canvas.addEventListener('webglcontextlost',contextLost);
    removeContext=()=>canvas.removeEventListener('webglcontextlost',contextLost);

    const loader=new GLTFLoader();
    const loaded=await Promise.allSettled(['ihrisko.glb',`areal-l${level}.glb`,'postavy.glb','lopta.glb']
      .map(f=>loader.loadAsync(asset(f))));
    roots=loaded.filter(r=>r.status==='fulfilled').map(r=>r.value?.scene).filter(Boolean);
    const rejected=loaded.find(r=>r.status==='rejected');
    if(rejected)throw rejected.reason;
    if(fatal||roots.length!==4)throw new Error('Football GLB loading did not complete');
    const [pitch,stadium,models,ballRoot]=roots;
    if(!pitch.getObjectByName('pitch') || !pitch.getObjectByName('goal_left')
      || !pitch.getObjectByName('goal_right') || !stadium.getObjectByName(`stadium_l${level}`)
      || !ballRoot.getObjectByName('ball'))throw new Error('Football GLB names do not match descriptor');
    const prototypes={};
    for(const side of SIDES)for(const kind of ['field','keeper']){
      const n=`${side}_${kind}`;
      const o=models.getObjectByName(n);
      if(!o)throw new Error('Missing football player template: '+n);
      prototypes[n]=o;
    }

    const scene=new THREE.Scene();
    scene.add(pitch,stadium,ballRoot);
    skyAndLights(THREE,scene,level,stadium);
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,155);
    const ball=ballRoot;
    const players={home:new Map(),away:new Map()}; // active slots, keyed by side + real player ID
    const spare={home:[],away:[]};

    // Marker is a picture-space annotation, not a physical football mesh.
    const textureCanvas=canvas.ownerDocument.createElement('canvas');
    textureCanvas.width=textureCanvas.height=64;
    const pen=textureCanvas.getContext('2d');
    if(!pen)throw new Error('Football marker cannot be created');
    const ring=(radius,width,stroke)=>{
      pen.beginPath();pen.arc(32,32,radius,0,Math.PI*2);
      pen.lineWidth=width;pen.strokeStyle=stroke;pen.stroke();
    };
    ring(23,18,'#222630'); ring(23,7,'#fff7dd');
    markerTexture=new THREE.CanvasTexture(textureCanvas);
    markerTexture.colorSpace=THREE.SRGBColorSpace;
    const markerMat=new THREE.SpriteMaterial({map:markerTexture,transparent:true,depthWrite:false,depthTest:false,
      toneMapped:false});
    ownedMaterials.add(markerMat);
    marker=new THREE.Sprite(markerMat);
    marker.renderOrder=10_000;marker.frustumCulled=false;scene.add(marker);

    let width=0,height=0,dpr=0, active=null, round=null, eventMark=0, layout=null;
    let lastView=initialView, boot=true;
    const noMotion=()=>canvas.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
    function cloneActor(side,role){
      const kind=role==='keeper'?'keeper':'field';
      const n=`${side}_${kind}`, root=prototypes[n].clone(true), slots={};
      const localized=new Map();
      root.traverse(o=>{
        if(!o.isMesh||!o.material)return;
        const tint=m=>{
          const slot=m.name.startsWith(n+'__')?m.name.slice(n.length+2):'';
          if(!['jersey','shorts','mark'].includes(slot))return m;
          if(!localized.has(m)) {
            const local=m.clone();local.name=m.name;
            ownedMaterials.add(local);localized.set(m,local);slots[slot]=local;
          }
          return localized.get(m);
        };
        o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);
      });
      if(!slots.jersey || !slots.shorts || !slots.mark)throw new Error('Missing wearable material slots: '+n);
      scene.add(root);
      return {root,slots,role,kit:null};
    }
    function syncActors(view,reset){
      for(const side of SIDES){
        const map=players[side],pool=spare[side],team=view.teams[side];
        const ids=new Map(team.on.map(p=>[p.id,p]));
        for(const [id,a] of map){
          const p=ids.get(id);
          if(reset||!p||a.role!==p.role){map.delete(id);a.root.visible=false;pool.push(a);}
        }
        const kit=Object.hasOwn(KIT,team.kit)?team.kit:(side==='home'?'blue':'terracotta');
        const colors=KIT[kit];
        for(const p of team.on){
          let a=map.get(p.id);
          if(!a){
            const i=pool.findIndex(a=>(a.role==='keeper')===(p.role==='keeper'));
            a=i<0?cloneActor(side,p.role):pool.splice(i,1)[0];
            a.role=p.role;a.root.visible=true;map.set(p.id,a);
            pose(a,layout[side].get(p.id));
          }
          if(a.kit!==kit){
            a.slots.jersey.color.set(p.role==='keeper'?colors.keeper:colors.shirt);
            a.slots.shorts.color.set(colors.shorts);
            a.slots.mark.color.set(colors.mark);
            a.kit=kit;
          }
        }
      }
    }
    function pose(a,p){a.root.position.set(p.x,0,p.z);a.root.rotation.y=p.yaw;}
    const currentPose=a=>({x:a.root.position.x,z:a.root.position.z,yaw:a.root.rotation.y});
    function fixed(view){
      ball.position.set(view.ball.x,.10,view.ball.y);
      for(const side of SIDES)for(const [id,a] of players[side])pose(a,layout[side].get(id));
    }
    const markerPos=new THREE.Vector3();
    function draw(isDetail){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(w<=0||h<=0)return;
      const ratio=clamp(canvas.ownerDocument.defaultView?.devicePixelRatio||1,1,1.8);
      if(w!==width||h!==height||dpr!==ratio){
        width=w;height=h;dpr=ratio;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      }
      const aspect=w/h, d=isDetail&&active?.detail;
      const x=d?.x||0,z=d?.z||0;
      const spanW=d?d.width:45.4, spanH=d?d.width/1.666667:45.4/1.666667;
      const halfH=.5*Math.max(spanH,spanW/aspect), halfW=halfH*aspect;
      camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;
      if(d){
        camera.position.set(x+d.dx,8.141,z+d.dz);
        camera.lookAt(x,.311,z);
      }else{
        camera.position.set(0,33.991,12.6);
        camera.lookAt(0,.041,0);
      }
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      marker.visible=!d;
      if(marker.visible){
        marker.position.copy(ball.position);
        markerPos.copy(marker.position).project(camera);
        marker.visible=Math.abs(markerPos.x)<1&&Math.abs(markerPos.y)<1;
        const side=9*(halfH*2)/h; marker.scale.set(side,side,1);
      }
      renderer.render(scene,camera);
    }

    function playFrame(now){
      frameId=0;
      if(stopped||fatal)return;
      try{
        if(!active||lastView.phase!=='play'){
          draw(false); return;
        }
        const m=active,t=clamp((now-m.start)/m.duration,0,1);
        for(const a of m.actors){
          const f=ease(t);
          pose(a.actor,{x:lerp(a.from.x,a.to.x,f),z:lerp(a.from.z,a.to.z,f),yaw:arc(a.from.yaw,a.to.yaw,f)});
        }
        if(m.flight){
          const f=m.flight,q=clamp(t/.77,0,1);
          if(t<.77) ball.position.set(lerp(f.from[0],f.to[0],q),.10+Math.sin(q*Math.PI)*f.height,
            lerp(f.from[1],f.to[1],q));
          else {
            // Do not fly the ball from the net/end line to the next kickoff/keeper.
            const e=f.hold ? 0 : ease(clamp((t-.77)/.23,0,1));
            ball.position.set(lerp(f.to[0],m.end[0],e),.10,lerp(f.to[1],m.end[1],e));
          }
        } else {
          const f=ease(t);
          ball.position.set(lerp(m.from[0],m.end[0],f),.10,lerp(m.from[1],m.end[1],f));
        }
        if(t===1){active=null;fixed(lastView);draw(false);}
        else {draw(!!m.detail); request();}
      }catch(err){notify(err);}
    }
    function request(){if(!frameId&&!stopped&&!fatal)frameId=requestAnimationFrame(playFrame);}
    function paint(view, events=[]){
      if(stopped||fatal)return;
      try{
        assertView(view);
        const reset=round!==view.roundId, wasPlay=lastView.phase==='play';
        round=view.roundId;lastView=view;
        const previous=layout;layout=targets(view);
        syncActors(view,reset);
        if(reset)eventMark=0;
        const fresh=Array.isArray(events)?events.filter(e=>Number.isSafeInteger(e?.id)&&e.id>eventMark)
          .sort((a,b)=>a.id-b.id):[];
        if(boot||reset) {
          if(Array.isArray(view.events))for(const e of view.events)if(Number.isSafeInteger(e?.id))eventMark=Math.max(eventMark,e.id);
        }
        for(const e of fresh)eventMark=Math.max(eventMark,e.id);
        if(view.phase!=='play'||noMotion()||boot||reset){
          boot=false;active=null;fixed(view);request();return;
        }

        const last=fresh.slice().reverse().find(e=>e.type==='pass'||e.type==='shot');
        const end=[view.ball.x,view.ball.y];
        const differs=(a,b)=>Math.abs(a.x-b.x)>.0001||Math.abs(a.z-b.z)>.0001||Math.abs(a.yaw-b.yaw)>.0001;
        const moves=!previous||SIDES.some(side=>[...layout[side]].some(([id,p])=>!previous[side].has(id)||differs(previous[side].get(id),p)));
        if(!last&&!moves&&wasPlay) { request(); return; }

        const from=[ball.position.x,ball.position.z], actors=[];
        for(const side of SIDES)for(const [id,actor] of players[side])actors.push({id,side,actor,from:currentPose(actor),to:layout[side].get(id)});
        let flight=null,detail=null,duration=360;
        if(last&&SIDES.includes(last.side)&&pair(last.from)&&pair(last.to)){
          const d=dir(last.side), shot=last.type==='shot';
          const result=fresh.find(e=>e.id>last.id&&['shot','pass','save','miss','goal'].includes(e.type));
          // A saved shot ends in front of goal, not in the net. The authoritative snapshot owns the aftermath.
          const caught=shot&&result?.type==='save';
          const to=caught ? (view.ball.side!==last.side&&view.ball.holder===result.keeper ? end : [d*16.1,0])
            : [last.to[0],last.to[1]];
          flight={from:[last.from[0],last.from[1]],to,
            height:shot ? .92 : last.method==='cross' ? .68 : .17,
            hold:shot && (result?.type==='goal'||result?.type==='miss')};
          duration=shot?700:530;
          const kicker=actors.find(a=>a.side===last.side&&a.id===(shot?last.shooter:last.passer));
          if(kicker){
            const [x,z]=px(last.from[0]-.43*d,last.from[1]-.12*d);
            const yaw=aim(to[0]-x,to[1]-z);
            kicker.from={x,z,yaw};
            pose(kicker.actor,kicker.from);
          }
          if(shot&&['penalty','freeKick'].includes(last.method)){
            const x=clamp((last.from[0]+to[0])*.5,-16,16);
            const z=clamp(last.from[1]*.6,-6.0,6.0);
            detail={x,z,dx:-6*d,dz:z>2?-7.79:7.79,
              width:clamp(7.8+Math.hypot(to[0]-last.from[0],to[1]-last.from[1])*.43,9.0,18)};
          }
        }
        active={start:time(),duration,from,end,flight,actors,detail};
        request();
      }catch(err){notify(err);}
    }

    if(typeof ResizeObserver==='function'){observer=new ResizeObserver(request);observer.observe(canvas);}
    else {
      const win=canvas.ownerDocument.defaultView;
      win?.addEventListener('resize',request);removeWindowResize=()=>win?.removeEventListener('resize',request);
    }
    paint(initialView,[]);
    if(fatal)throw new Error('Football initial presentation failed');
    return {paint,dispose};
  }catch(error){
    notify(error);
    dispose();
    throw error;
  }
}
