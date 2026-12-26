import {surroundings} from './okolie.mjs?v=etapa5-futbal-3d-1';
import {bindPlayer,grounding,lateralShot} from './pohyb.mjs';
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

// Three.Color.set(hex) takes sRGB.
const KIT = Object.freeze({
  blue:       {shirt:0x076be8,keeper:0x123473,shorts:0x182e63,mark:0xf8eaca},
  terracotta: {shirt:0xb85b45,keeper:0x854a3d,shorts:0x66382f,mark:0xf8eaca},
  purple:     {shirt:0x6949a0,keeper:0x523877,shorts:0x362751,mark:0xf8eaca},
  gold:       {shirt:0xe9b64d,keeper:0xc1963d,shorts:0x604627,mark:0x263044},
  white:      {shirt:0xfffdf3,keeper:0x748591,shorts:0x94342a,mark:0x263044},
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
    const d=dir(side),t=view.teams[side], positions=new Map(), netBall=b.x*d;
    for (const role of ROLES) {
      const row=t.on.filter(p=>p.role===role), n=row.length;
      for (let i=0;i<n;i++) {
        const p=row[i], own=side===b.side, keeper=role==='keeper';
        const netX=keeper?-16.75+clamp(netBall*.045,-.55,.55)
          :role==='defense'?(own?clamp(-10.5+netBall*.35,-14.8,-1.5):clamp(Math.min(netBall-2.4,-4.5),-15.2,-3.0))
          :role==='midfield'?(own?clamp(-1.5+netBall*.48,-8.0,9.5):clamp(netBall*.55-2.5,-10.5,4.5))
          :(own?clamp(6.0+netBall*.52,0.5,15.8):clamp(2.0+netBall*.30,-2.5,7.5));
        const x=netX*d;
        const spread=n===2
          ?(role==='defense'&&!own&&netBall<-4?(i===0?-3.4:3.4):(i===0?-5.0:5.0))
          :(role==='attack'?-1.8:role==='defense'?1.5:0);
        const z=keeper?clamp(b.y*.11,-.72,.72):spread*d+clamp(b.y*(own ? .24 : .20),-2.4,2.4);
        const [tx,tz]=own&&p.id===b.holder?px(b.x-d*.53,b.y-.13*d):px(x,z);
        const dx=b.x-tx,dz=b.y-tz, yaw=Math.hypot(dx,dz)>.25?aim(dx,dz):d===1?0:Math.PI;
        positions.set(p.id,{x:tx,z:tz,yaw});
      }
    }
    formations[side]=positions;
  }
  return formations;
}

function collectAndDispose(roots,additionalMaterials,markerTexture) {
  const meshes=new Set(), materials=new Set(additionalMaterials), textures=new Set();
  for (const group of roots) group.traverse(o=>{
    if(o.geometry)meshes.add(o.geometry);
    if(o.isInstancedMesh)o.dispose();
    for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])materials.add(m);
  });
  for(const m of materials)for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
  if(markerTexture)textures.add(markerTexture);
  for(const g of meshes)g.dispose();
  for(const m of materials)m.dispose();
  for(const t of textures)t.dispose();
}

export async function createScene({canvas, level, initialView, THREE, GLTFLoader, onError, night=0, season='leto', onGoal, onEvent}) {
  let stopped=false, fatal=false, frameId=0, observer;
  let renderer, backdrop, roots=[], ownedMaterials=new Set(), markerTexture, marker;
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
    backdrop?.dispose();renderer?.dispose();
  };
  try {
    assertView(initialView);
    if(!canvas || !Number.isInteger(level) || level<1 || level>5 || !THREE || typeof GLTFLoader!=='function')
      throw new TypeError('Missing WebGL renderer input or invalid stadium level');

    renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.01;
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
    roots.push(scene);
    const world=surroundings(THREE,scene,pitch,stadium,level,night,season);
    const actorsLayer=new THREE.Group(),site=new THREE.Group();
    // The framebuffer contains display-ready pixels. Keep the copy RGBA8 like the
    // drawing buffer and blit it without a second tone or colour conversion.
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      depthTest:false,depthWrite:false,uniforms:{picture:{value:null}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 v;uniform sampler2D picture;void main(){gl_FragColor=texture2D(picture,v);}'
    }));
    screen.renderOrder=-1000;screen.frustumCulled=false;screen.visible=false;scene.add(screen);
    scene.add(site,actorsLayer);
    site.add(pitch,stadium,world.fans,world.outside);
    actorsLayer.add(ballRoot);
    const ground=grounding(THREE,actorsLayer);
    const close=new THREE.PerspectiveCamera(29,1,.08,170);
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,350);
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
    ring(24,15,'#153e37');ring(24,9,'#ffde60');ring(15,3,'white');
    markerTexture=new THREE.CanvasTexture(textureCanvas);
    markerTexture.colorSpace=THREE.SRGBColorSpace;
    const markerMat=new THREE.SpriteMaterial({map:markerTexture,transparent:true,depthWrite:false,depthTest:false,
      toneMapped:false});
    ownedMaterials.add(markerMat);
    marker=new THREE.Sprite(markerMat);
    marker.renderOrder=10_000;marker.frustumCulled=false;actorsLayer.add(marker);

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
      actorsLayer.add(root);
      root.rotation.order="YXZ";
      return {root,slots,role,kit:null,move:bindPlayer(THREE,root),...ground.circle()};
    }
    function syncActors(view,reset){
      for(const side of SIDES){
        const map=players[side],pool=spare[side],team=view.teams[side];
        const ids=new Map(team.on.map(p=>[p.id,p]));
        for(const [id,a] of map){
          const p=ids.get(id);
          if(reset||!p||a.role!==p.role){map.delete(id);a.base.visible=a.root.visible=false;pool.push(a);}
        }
        const kit=Object.hasOwn(KIT,team.kit)?team.kit:(side==='home'?'blue':'terracotta');
        const colors=KIT[kit];
        for(const p of team.on){
          let a=map.get(p.id);
          if(!a){
            const i=pool.findIndex(a=>(a.role==='keeper')===(p.role==='keeper'));
            a=i<0?cloneActor(side,p.role):pool.splice(i,1)[0];
            a.role=p.role;a.base.visible=a.root.visible=true;map.set(p.id,a);
            pose(a,layout[side].get(p.id));
          }
          if(a.kit!==kit){
            const goalkeeper=p.role==='keeper';
            const tint=goalkeeper?(side==='away'?0xfc8925:colors.keeper):colors.shirt;
            a.slots.jersey.color.set(tint);
            a.stripe.material.color.set(colors.shirt).lerp(new THREE.Color(0xffffff),.3);
            a.slots.shorts.color.set(colors.shorts);
            a.slots.mark.color.set(colors.mark);
            a.kit=kit;
          }
        }
      }
    }
    function pose(a,p,{stride=0,kick=0,raise=0,dive=0,lift=0,catching=0}={}){
      a.root.position.set(p.x,lift,p.z);
      a.root.rotation.set(dive,p.yaw,-Math.abs(stride)*.115,'YXZ');
      a.move(stride,kick,raise,catching);
      a.base.position.set(p.x,0,p.z);
    }
    const currentPose=a=>({x:a.root.position.x,z:a.root.position.z,yaw:a.root.rotation.y});
    function fixed(view){
      ball.position.set(view.ball.x,.10,view.ball.y);
      world.net();world.fans.position.y=0;
      for(const side of SIDES)for(const [id,a] of players[side])pose(a,layout[side].get(id));
    }
    function draw(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(w<=0||h<=0)return;
      const ratio=clamp(canvas.ownerDocument.defaultView?.devicePixelRatio||1,1,1.8);
      if(w!==width||h!==height||dpr!==ratio){
        width=w;height=h;dpr=ratio;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
        backdrop?.dispose();backdrop=null;
      }
      const aspect=w/h,portrait=aspect<1;
      const establishing=active?.intro||lastView.phase==='finished';
      const detail=active?.detail;
      let lens=camera;
      if(detail){
        const {x,z,d}=detail;
        // Look over the kicking shoulder. Keep both posts and the run-up within the frame.
        const theta=Math.atan2(-z*d,19-d*x),cos=Math.cos(theta),sin=Math.sin(theta);
        const length=Math.hypot(19-d*x,z);
        const extra=Math.max(0,length-4.5);
        const back=portrait?4.8+extra*.46:3.9+extra*.5;
        const offset=(portrait?1.95:3.75)+extra*.34;
        const height=1.95+extra*.31+(portrait ? .55:0);
        close.position.set(x-d*(back*cos+offset*sin),height,z+d*(offset*cos-back*sin));
        close.lookAt(lerp(x,19*d,.42),.78,z*.58);
        close.aspect=aspect;
        const halfWidth=portrait ? .365:.56;
        close.fov=2*Math.atan(Math.max(.26,halfWidth/aspect))*180/Math.PI;
        lens=close;
      }else{
        let spanW=portrait?23.9:44,spanH=portrait?41.4:23.7;
        if(establishing){
          const t=active?.progress ?? .3;
          spanW=portrait?57-7*t:88-14*t;spanH=portrait?89-12*t:62-11*t;
          if(portrait)camera.position.set(-58,72,23-9*t);
          else camera.position.set(-18+7*t,54,58);
          camera.lookAt(2,0,0);
        }else{
          camera.position.set(...(portrait?[-14,38,0]:[0,33.991,12.6]));camera.lookAt(0,.041,0);
        }
        const halfH=.5*Math.max(spanH,spanW/aspect),halfW=halfH*aspect;
        camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;
        marker.position.copy(ball.position);
        marker.scale.setScalar(12.4*halfH*2/h);
      }
      lens.updateProjectionMatrix();lens.updateMatrixWorld();
      world.outside.visible=!!(establishing||detail||aspect<.42||aspect>2.15||level<5);
      world.fans.visible=level>=4;
      scene.fog.density=detail ? .011:0;
      marker.visible=!detail&&!establishing;
      const p=ball.position;
      ground.ballShadow.position.set(p.x,.018,p.z);
      ground.ballShadow.material.opacity=.6/(1+p.y);
      for(const side of SIDES)for(const a of players[side].values())a.rings.visible=marker.visible;
      // The overview camera never moves. Reuse the fixed stadium, with live 3D players,
      // lights and ball. Render the complete scene for shots (net motion and depth).
      if(detail||establishing||active?.shot){
        renderer.render(scene,lens);
      }else{
        if(!backdrop){
          actorsLayer.visible=false;
          renderer.render(scene,lens);
          actorsLayer.visible=true;
          backdrop=new THREE.FramebufferTexture(canvas.width,canvas.height);
          screen.material.uniforms.picture.value=backdrop;
          renderer.copyFramebufferToTexture(backdrop);
        }
        site.visible=false;screen.visible=true;
        renderer.render(scene,lens);
        site.visible=true;screen.visible=false;
      }
    }
    const unit=t=>clamp(t,0,1);
    const pendingGoal=()=>active?.result==='goal'&&!active.crossed;
    function frameShot(m,ms){
      const {d,goalZ,from,to,result}=m;
      const q=unit((ms-m.contact)/m.travel);
      const scored=result==='goal',caught=result==='save';
      const after=Math.max(0,ms-m.contact-m.travel);
      const settle=unit(after/650);
      const reach=ease(unit((q-.16)/.76))*(1-ease(unit((after-150)/490)));
      const celebration=scored?unit(after/1040):0;
      const jump=Math.abs(Math.sin(celebration*Math.PI*2));
      const dive=.94*reach,goalieLift=.20*reach;
      const goalieZ=.28*reach+(caught ? .22*settle:0);
      const goalieX=18.89-.19*reach-.18*settle;
      let x=lerp(from[0],to[0],q),y=.10+Math.sin(q*Math.PI)*.41+(caught ? .572:.66)*q,z=lerp(from[1],goalZ,q);
      // Aim at the mouth, not at the back net. At a sharp angle the two
      // targets give different outcomes, especially for a shot close to a post.
      if(!caught)z=lateralShot(from,d,goalZ,x);
      if(after>0&&scored){
        const rebound=unit(after/760);
        const stretch=Math.sin(Math.PI*unit(after/220))*.39;
        x=d*(20.38+stretch-.82*rebound);
        y=.10+.66*(1-unit(after/340)**2)+.24*Math.abs(Math.sin(2*Math.PI*unit((after-340)/500)))*(1-rebound);
        world.net(d,goalZ,stretch);
        world.fans.position.y=.23*jump;
      }else if(after>0&&caught){
        // The ball follows the keeper's local glove centre throughout recovery.
        x=d*(goalieX-.29);
        y=goalieLift+.8*Math.cos(dive);
        z=Math.sign(goalZ)*(goalieZ+.8*Math.sin(dive));
      }else if(after>0){
        x+=d*1.6*settle;y-=settle*.66;
      }
      ball.position.set(x,y,z);
      if(scored&&!m.crossed&&d*x>=19.1){m.crossed=true;onGoal?.();onEvent?.('goal');}
      if(caught&&q===1&&!m.saved){m.saved=true;onEvent?.('saved');}
      for(const a of m.actors){
        const p={...a.from};
        if(a===m.goalie){
          const side=Math.sign(goalZ)*(scored?-1:1);
          p.z=side*goalieZ;p.x=d*goalieX;
          pose(a.actor,p,{dive:-d*side*dive,raise:caught?0:.74*reach,lift:goalieLift,
            catching:caught?ease(unit((q-.49)/.48)):0});
        }else{
          const kick=a===m.kicker?kickAt(ms-m.contact):0;
          const happy=scored&&a.side===m.side;
          if(happy)p.yaw=arc(p.yaw,d===1?-1.95:1.19,ease(unit(celebration*2)));
          pose(a.actor,p,{kick,raise:happy?ease(unit(celebration*5)):0,lift:happy ? .29*jump:0});
        }
      }
    }
    function kickAt(ms){
      if(ms< -205||ms>270)return 0;
      if(ms< -75)return -.58*ease((ms+205)/130);
      if(ms<55)return lerp(-.58,1.12,ease((ms+75)/130));
      return 1.12*(1-ease((ms-55)/215));
    }
    function playFrame(now){
      frameId=0;
      if(stopped||fatal)return;
      try{
        if(!active||lastView.phase!=='play'){draw();return;}
        const m=active,ms=Math.max(0,now-m.start),t=unit(ms/m.duration);
        m.progress=ease(t);
        if(m.shot)frameShot(m,ms);
        else if(!m.intro){
          for(const a of m.actors){
            const kicker=m.kicker===a;
            const f=ease(unit((ms-(kicker?m.contact:0))/(m.duration-(kicker?m.contact:0))));
            const distance=Math.hypot(a.from.x-a.to.x,a.from.z-a.to.z);
            const steps=Math.min(5,Math.max(1,Math.round(distance/.95)));
            const stride=Math.sin(f*steps*Math.PI*2)*unit(distance)*Math.sin(f*Math.PI);
            const yaw=arc(a.from.yaw,a.to.yaw,f);
            const heading=aim(a.to.x-a.from.x,a.to.z-a.from.z);
            pose(a.actor,{x:lerp(a.from.x,a.to.x,f),z:lerp(a.from.z,a.to.z,f),
              yaw:arc(yaw,heading,unit(distance/2)*Math.sin(Math.PI*f))},
              {stride,kick:kicker?kickAt(ms-m.contact):0,lift:Math.abs(stride)*.052});
          }
          const q=unit((ms-m.contact)/m.travel);
          ball.position.set(lerp(m.from[0],m.to[0],q),.10+Math.sin(q*Math.PI)*m.arc,lerp(m.from[1],m.to[1],q));
        }
        if(!m.intro)ball.rotation.z=-Math.sign(m.to[0]-m.from[0])*unit((ms-m.contact)/m.travel)*17;
        if(t===1){active=null;fixed(lastView);onEvent?.(null);}
        else request();
        draw();
      }catch(err){notify(err);}
    }
    function request(){if(!frameId&&!stopped&&!fatal)frameId=requestAnimationFrame(playFrame);}
    function paint(view,events=[]){
      if(stopped||fatal)return;
      try{
        assertView(view);
        const reset=round!==view.roundId,prev=lastView;
        round=view.roundId;lastView=view;
        if(reset)eventMark=0;
        const fresh=events.filter(e=>Number.isSafeInteger(e?.id)&&e.id>eventMark).sort((a,b)=>a.id-b.id);
        for(const e of view.events??[])if(Number.isSafeInteger(e?.id))eventMark=Math.max(eventMark,e.id);
        const still=noMotion();
        if(!reset&&!boot&&prev.phase==='play'&&view.phase==='play'&&!fresh.length&&!(still&&active))return;
        layout=targets(view);
        syncActors(view,reset);
        if(view.phase!=='play'||still||boot||reset){
          active=null;fixed(view);onEvent?.(null);
          if(boot&&!still&&view.phase==='play'&&view.elapsedMs===0&&view.revision===0){
            active={start:time(),duration:2040,hold:true,intro:true};onEvent?.('start');
          }
          boot=false;request();return;
        }
        const last=fresh.slice().reverse().find(e=>e.type==='pass'||e.type==='shot');
        const actors=[];
        for(const side of SIDES)for(const [id,actor] of players[side]){
          actors.push({id,side,actor,from:currentPose(actor),to:layout[side].get(id)});
        }
        const m={actors,from:[ball.position.x,ball.position.z],to:[view.ball.x,view.ball.y],contact:0,
          duration:660,travel:590,arc:.055,start:time()};
        if(last&&SIDES.includes(last.side)&&pair(last.from)&&pair(last.to)){
          const d=dir(last.side),shot=last.type==='shot',penalty=last.method==='penalty';
          const kicker=actors.find(a=>a.side===last.side&&a.id===(shot?last.shooter:last.passer));
          const [x,z]=last.from;
          Object.assign(m,{kicker,d,side:last.side,from:last.from,to:last.to,shot,
            contact:158,travel:635,duration:870,arc:last.method==='long'?1.45:last.method==='cross' ? .98:.135});
          if(shot){
            const result=fresh.find(e=>e.id>last.id&&['save','miss','goal'].includes(e.type))?.type;
            const goalie=actors.find(a=>a.side!==last.side&&a.actor.role==='keeper');
            const side=last.id%2?d:-d;
            const goalZ=result==='miss'?last.to[1]:side*(result==='goal'?1.04:.926);
            const to=[d*(result==='save'?18.41:20.38),goalZ];
            const detail=(penalty||last.method==='freeKick')&&d*x>=4&&Math.abs(z)<=7?{x,z,d}:null;
            const contact=detail?840:235,travel=detail?675:520;
            Object.assign(m,{result,goalie,goalZ,to,detail,contact,travel,hold:true,
              duration:contact+travel+(result==='goal'?1130:740)});
            if(goalie)goalie.from={x:18.89*d,z:0,yaw:d===1?Math.PI:0};
            for(const a of actors)if(a!==kicker&&a!==goalie){
              if(penalty)a.from.x=d*Math.min(11.25,d*a.from.x);
              if(detail&&Math.abs(a.from.z-z)<2.2&&d*(a.from.x-x)>-5&&d*(a.from.x-x)<.4)
                a.from.z=clamp(z+(a.from.z<z?-3.3:3.3),-10.4,10.4);
            }
            if(detail)onEvent?.(last.method);
          }
          if(kicker){
            const targetX=shot&&m.result!=='save'?19*d:m.to[0];
            const yaw=aim(targetX-x,m.to[1]-z);
            kicker.from={x:x-.465*Math.cos(yaw)-.13*Math.sin(yaw),z:z+.465*Math.sin(yaw)-.13*Math.cos(yaw),yaw};
          }
        }
        active=m;request();
      }catch(err){notify(err);}
    }

    if(typeof ResizeObserver==='function'){observer=new ResizeObserver(request);observer.observe(canvas);}
    else {
      const win=canvas.ownerDocument.defaultView;
      win?.addEventListener('resize',request);removeWindowResize=()=>win?.removeEventListener('resize',request);
    }
    paint(initialView,[]);
    if(fatal)throw new Error('Football initial presentation failed');
    return {paint,dispose,pendingGoal,holding:()=>!!active?.hold};
  }catch(error){
    notify(error);
    dispose();
    throw error;
  }
}
