import * as T from '../../futbal/three/three.module.mjs';

const palette={F1:0x9c5e40,F2:0xb16573,F3:0x378888,F4:0x526fa0};
export const symbols={
  source:"▤",sourceB:"▥",exit:"▦",power:"ϟ",belt:"➜",wire:"ϟ",mix:"◉",pour:"▼",cool:"❄",wrap:"▧",cut:"✂",sew:"✣",fill:"◒",check:"✓",finish:"✤",bow:"⋈",
  frame:"△",paint:"◐",wheel:"◎",pump:"↥",joinBike:"⚙",rollers:"◉",body:"▣",chip:"▦",joinBot:"⚙",charge:"ϟ",track:"⚑"
};
export function createScene(host,id,onCell,isMoving) {
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.8));
  renderer.outputColorSpace=T.SRGBColorSpace;
  host.prepend(renderer.domElement);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-5,5,4,-4,.1,80);
  const ambient=new T.HemisphereLight(0xfffaf0,0x829eaa,2.1);
  const sun=new T.DirectionalLight(0xffeed9,2.4);sun.position.set(-5,12,8);
  scene.add(ambient,sun);
  const blue=0x326074,teal=0x498c82,brass=0xe6b365,cream=0xffe6b1,iron=0x4c6770,wood=0xb98251;
  const materials=new Map(), geometries=new Map(), textures=[];
  function mat(c){
    if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));
    return materials.get(c);
  }
  function geometry(id,create){if(!geometries.has(id))geometries.set(id,create());return geometries.get(id);}
  function mesh(parent,g,c,x,y,z,sx=1,sy=1,sz=1){
    const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
  }
  const cube=geometry("cube",()=>new T.BoxGeometry(1,1,1));
  const tube=geometry("tube",()=>new T.CylinderGeometry(.5,.5,1,16));
  const ball=geometry("ball",()=>new T.SphereGeometry(.5,14,10));
  const cone=geometry("cone",()=>new T.CylinderGeometry(.5,.22,1,14));
  const ring=geometry("ring",()=>new T.TorusGeometry(.36,.085,6,20));
  const box=(p,c,x,y,z,w,h,d)=>mesh(p,cube,c,x,y,z,w,h,d);
  const cyl=(p,c,x,y,z,w,h)=>mesh(p,tube,c,x,y,z,w,h,w);
  const orb=(p,c,x,y,z,w,h=w,d=w)=>mesh(p,ball,c,x,y,z,w,h,d);
  const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g;};
  const base=group(scene), parts=group(scene), cargo=group(scene), waiting=group(scene);
  const pts=i=>[i%8-3.5,Math.floor(i/8)-2];
  const tiles=[];
  const glass=new T.MeshStandardMaterial({color:0xc8e6e1,roughness:.65});
  const dayGlass=new T.Color(0xc8e6e1),nightGlass=new T.Color(0x456479);
  const mint=0x70b6a8,rust=0xb4553d,steel=0xaac7ca,lilac=0x8980ab;
  function rod(p,c,a,b,r=.04){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),v=to.clone().sub(from);
    const m=cyl(p,c,0,0,0,r*2,v.length());
    m.position.copy(from).lerp(to,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    return m;
  }
  const finished={F1:"wrap",F2:"bow",F3:"rollers",F4:"track"}[id];
  box(base,0xc0ad8e,0,-.23,0,8.65,.35,5.55);
  box(base,0xc5c8ae,0,.79,-2.72,8.65,1.75,.15);
  box(base,0x729187,0,.12,-2.62,8.55,.29,.12);
  for(const x of [-3.1,-1.55,0,1.55,3.1]){
    box(base,wood,x,1.05,-2.59,1.32,.93,.12);
    box(base,0xc8e6e1,x,1.05,-2.50,1.16,.78,.08).material=glass;
    box(base,0xffedc9,x,1.05,-2.43,.047,.79,.05);
    box(base,0xffedc9,x,1.06,-2.43,1.17,.045,.05);
  }
  box(base,blue,0,1.72,-2.67,8.7,.12,.25);
  // Low side wall and fixed fittings frame the work floor without hiding the inlet.
  box(base,0xaeaf98,-4.29,.40,-.7,.12,.87,3.8);
  box(base,teal,-4.29,.87,-.7,.17,.10,3.8);
  for(const x of [-3.92,-2.30,-.76,.76,2.30,3.92]){
    box(base,teal,x,.82,-2.58,.075,1.76,.18);
  }
  for(const x of [-2.32,2.32]){
    box(base,iron,x,1.83,-2.45,.14,.12,.28);
    mesh(base,cone,brass,x,1.71,-2.34,.4,.18,.4).rotation.z=Math.PI;
    cyl(base,cream,x,1.61,-2.34,.33,.045);
  }
  for(let i=0;i<40;i++){
    const [x,z]=pts(i);
    tiles.push(box(base,0xe9dfca,x,-.045,z,.965,.085,.965));
  }
  const labelCache=new Map();
  function badge(g,kind,h,size=.34,color="#193c49"){
    if(!labelCache.has(kind)){
      const cv=document.createElement("canvas");cv.width=cv.height=96;
      const ctx=cv.getContext("2d");ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(2,2,92,92,25);ctx.fill();
      ctx.strokeStyle="#f2d89e";ctx.lineWidth=5;ctx.stroke();ctx.fillStyle="#fff6de";
      ctx.font="bold 60px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(symbols[kind] || kind,48,48);
      const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;textures.push(map);
      labelCache.set(kind,new T.SpriteMaterial({map,depthWrite:false,transparent:true}));
    }
    const sign=new T.Sprite(labelCache.get(kind));sign.scale.set(size,size,1);sign.position.set(0,h,.04);g.add(sign);return sign;
  }
  const inspection=group(scene);
  const passSignal=badge(inspection,"✓",0,.45,"#286a49");
  const retrySignal=badge(inspection,"!",0,.45,"#963e1f");
  inspection.visible=false;
  function arrow(g,dir,color=cream,offset=.26){
    const a=group(g);a.rotation.y=-dir*Math.PI/2;
    box(a,color,.16,offset,.02,.28,.022,.075);
    const head=mesh(a,geometry("arrow",()=>new T.ConeGeometry(.15,.23,3)),color,.34,offset,.02);
    head.rotation.z=-Math.PI/2;
  }
  function machine(pos,k,dir,live,color,entry){
    const [x,z]=pts(pos), g=group(parts,x,.01,z);g.userData.tile=pos;
    if(k==="source"||k==="sourceB"||k==="exit"){
      for(const dz of [-.29,0,.29])box(g,wood,0,.09,dz,.85,.16,.17);
      if(k!=="exit"){
        box(g,brass,-.1,.27,0,.60,.29,.55);
        if(id==="F3" || id==="F4"){
          const material=product(g,k,color);
          material.position.set(-.10,.44,0);material.scale.setScalar(1.05);
          badge(g,id==="F3"?(k==="source"?"△":"◎"):(k==="source"?"▣":"▦"),1.03,.39);
        }else box(g,cream,-.1,.43,0,.10,.018,.55);
        arrow(g,0,teal,.24);
      }
      else{
        box(g,teal,0,.22,-.32,.8,.26,.09);
        const sample=product(g,finished,color);sample.position.set(0,.35,-.3);sample.scale.setScalar(.85);
      }
      return;
    }
    if(k==="power"){
      box(g,brass,0,.28,0,.68,.5,.5);cyl(g,iron,-.18,.56,0,.12,.13);cyl(g,iron,.18,.56,0,.12,.13);badge(g,k,.72);return;
    }
    if(k==="belt"){
      if(entry!=null && entry%2!==dir%2){
        // Two half-belts meet at the corner. The arrow shows the outgoing leg.
        for(const heading of [(entry+2)%4,dir]){
          const arm=group(g);arm.rotation.y=-heading*Math.PI/2;
          box(arm,blue,.23,.09,0,.54,.16,.54);
          for(const dx of [.16,.36]){const r=cyl(arm,0x92a6a2,dx,.17,0,.09,.48);r.rotation.x=Math.PI/2;}
        }
        cyl(g,blue,0,.13,0,.52,.11);arrow(g,dir,cream,.24);
      }else{
        g.rotation.y=-dir*Math.PI/2;
        box(g,blue,0,.09,0,.96,.16,.57);
        for(const dx of [-.38,-.2,0,.2,.38]){const roll=cyl(g,0x92a6a2,dx,.17,0,.09,.51);roll.rotation.x=Math.PI/2;}
        arrow(g,0,cream,.235);
      }
      return;
    }
    // Each silhouette depicts the action the machine performs.
    orb(g,0xc8b995,.04,.012,.05,.92,.026,.81);
    box(g,iron,0,.09,0,.78,.13,.65);
    box(g,palette[id],0,.19,0,.67,.15,.57);
    switch(k){
      case "mix":
        mesh(g,cone,steel,0,.41,0,.59,.32,.56);
        cyl(g,0x684233,0,.57,0,.47,.035);
        rod(g,brass,[-.27,.79,-.08],[.06,.54,.07],.04);orb(g,cream,.08,.56,.05,.13);break;
      case "pour":
      case "fill":
        if(k==="fill")orb(g,cream,-.11,.63,-.06,.43,.42,.41);
        else mesh(g,cone,rust,-.09,.61,0,.48,.35,.47);
        box(g,blue,-.26,.43,-.11,.08,.42,.12);
        cyl(g,brass,.02,.42,.05,.10,.23);box(g,steel,.10,.28,.13,.32,.045,.22);break;
      case "cool":
        box(g,0x72b5c7,0,.52,-.21,.70,.47,.12);box(g,0x72b5c7,0,.51,.23,.70,.45,.10);
        box(g,steel,0,.74,0,.76,.10,.59);
        for(const x of [-.22,0,.22])box(g,cream,x,.79,0,.08,.04,.42);break;
      case "wrap":
        box(g,lilac,-.11,.46,-.08,.46,.32,.24);
        for(const x of [-.23,.13]){const roll=cyl(g,x<0?color:cream,x,.58,.13,.25,.29);roll.rotation.x=Math.PI/2;}
        box(g,color,.17,.34,.08,.29,.07,.29);break;
      case "cut":
        box(g,cream,0,.35,0,.65,.08,.45);
        for(const turn of [-.66,.66]){const blade=box(g,steel,0,.54,0,.55,.09,.08);blade.rotation.z=turn;}
        orb(g,brass,0,.55,.04,.10);break;
      case "sew": case "finish":
        box(g,k==="sew"?teal:lilac,-.23,.46,-.08,.14,.47,.26);
        box(g,k==="sew"?teal:lilac,-.03,.68,-.08,.51,.13,.26);
        cyl(g,iron,.18,.52,-.07,.05,.27);cyl(g,k==="sew"?cream:rust,-.12,.8,-.08,.17,.13);
        box(g,steel,.10,.3,.04,.43,.06,.36);break;
      case "check":
        box(g,cream,.02,.36,.03,.43,.09,.44);cyl(g,brass,.02,.46,.03,.31,.14);
        box(g,blue,0,.65,-.19,.47,.38,.12);orb(g,0x8befa8,0,.68,-.10,.18);break;
      case "bow":
        for(const x of [-.16,.16])orb(g,rust,x,.53,0,.34,.27,.15);
        orb(g,brass,0,.5,.04,.17);box(g,cream,0,.37,0,.18,.18,.12);break;
      case "frame":
        rod(g,mint,[-.29,.29,.05],[-.12,.72,.05]);rod(g,mint,[-.12,.72,.05],[.28,.35,.05]);rod(g,mint,[.28,.35,.05],[-.29,.29,.05]);
        break;
      case "paint":
        box(g,teal,0,.50,-.22,.64,.48,.09);
        for(const [i,c] of [rust,brass,mint].entries())cyl(g,c,-.19+i*.19,.40,.11,.14,.29);break;
      case "wheel":
        mesh(g,ring,blue,0,.50,0,.76,.76,.76);
        for(const angle of [0,.78,1.56,2.34])box(g,steel,0,.50,0,.5,.035,.04).rotation.z=angle;break;
      case "pump":
        cyl(g,teal,-.08,.44,0,.19,.4);cyl(g,steel,-.08,.67,0,.07,.25);
        box(g,rust,-.08,.80,0,.45,.085,.12);rod(g,iron,[.02,.32,.13],[.28,.45,.16]);break;
      case "joinBike":
        for(const x of [-.25,.25])rod(g,blue,[x,.28,.07],[0,.66,.07],.055);
        box(g,brass,0,.68,.07,.54,.10,.14);break;
      case "rollers":
        for(const x of [-.22,0,.22]){const roller=cyl(g,steel,x,.32,.01,.23,.55);roller.rotation.x=Math.PI/2;}
        break;
      case "body":
        box(g,steel,0,.48,0,.45,.4,.32);box(g,blue,0,.73,0,.36,.17,.31);
        for(const x of [-.16,.16])cyl(g,brass,x,.82,0,.07,.09);break;
      case "chip":
        box(g,teal,0,.46,0,.55,.10,.48);box(g,iron,0,.55,0,.30,.11,.24);
        for(const x of [-.21,-.07,.07,.21])for(const z of [-.23,.23])box(g,brass,x,.54,z,.06,.055,.12);break;
      case "joinBot":
        rod(g,brass,[-.25,.26,.08],[-.20,.69,.08],.08);rod(g,rust,[-.20,.69,.08],[.17,.54,.08],.07);
        orb(g,steel,-.20,.69,.08,.20);box(g,blue,.18,.46,.08,.14,.19,.17);break;
      case "charge":
        cyl(g,steel,0,.33,0,.57,.11);box(g,teal,-.02,.55,-.19,.43,.48,.11);
        for(const x of [-.10,.10])cyl(g,brass,x,.43,.04,.07,.16);break;
      case "track":
        box(g,teal,0,.3,0,.79,.07,.43);
        for(const z of [-.23,.23]){cyl(g,brass,-.19,.51,z,.065,.51);box(g,rust,-.10,.76,z,.23,.17,.055);}
        break;
    }
    const output=group(g);
    output.rotation.y=-dir*Math.PI/2;output.position.y=.02;
    arrow(output,0,0xffedb5,.28);
    if(k==="check"){
      const turn=group(g);turn.rotation.y=-(dir+1)*Math.PI/2;
      turn.position.set(.13*Math.cos(turn.rotation.y),.33,-.13*Math.sin(turn.rotation.y));
      arrow(turn,0,0xf57727,.20);
    }
    if(k==="joinBike"||k==="joinBot"||k==="fill"){
      const entry=group(g);entry.rotation.y=-dir*Math.PI/2;
      for(const z of [-.39,.39])box(entry,0x68d1c5,0,.13,z,.25,.10,.14);
    }
    if(k==="chip"||k==="charge"){
      const lamp=orb(g,live?0xffe84b:0x5e6167,.26,.7,.12,.17);
      lamp.scale.y*=1.35;
    }
    const sign=badge(g,k,.91,.29);sign.position.x=-.26;
  }
  function product(parent,stage,color){
    const g=group(parent), choc=0x6c382d;
    if(id==="F1"){
      if(["cool","wrap"].includes(stage)){
        box(g,stage==="wrap"?color:choc,0,.12,0,.39,.17,.29);
        if(stage==="wrap")box(g,cream,0,.213,0,.12,.018,.3);
        else for(const x of [-.1,.1])for(const z of [-.07,.07])box(g,choc,x,.22,z,.14,.045,.09);
      }else if(stage==="pour"){box(g,iron,0,.05,0,.43,.09,.31);box(g,choc,0,.13,0,.34,.07,.23);}
      else orb(g,choc,0,.14,0,.28,.23,.28);
    }else if(id==="F2"){
      const c=0xbd8254;
      orb(g,c,0,.19,0,.3,.36,.25);orb(g,c,0,.4,0,.32);
      for(const x of [-.14,.14]){orb(g,c,x,.54,0,.13);orb(g,iron,x*.48,.44,.145,.035);}
      if(stage==="bow"){orb(g,0xc75665,-.06,.27,.15,.14,.07,.07);orb(g,0xc75665,.06,.27,.15,.14,.07,.07);}
      if(["source","cut","sew"].includes(stage))g.scale.z=.28;
      if(stage==="underfilled"){
        g.scale.set(1.35,.67,1);
        const warning=badge(g,"!",1.05,.48,"#963e1f");warning.scale.y=.83;
      }
    }else if(id==="F3"){
      if(["frameWaiting","oneWheel","joinBike","rollers"].includes(stage)){
        for(const x of [-.22,.22]){
          const wheel=group(g,x,.18,0);wheel.name="wheel";
          if(stage==="frameWaiting" || (stage==="oneWheel" && x>0)){
            for(let i=0;i<8;i++){const a=i*Math.PI/4;orb(wheel,0xf68738,.18*Math.cos(a),.18*Math.sin(a),0,.067);}
            continue;
          }
          mesh(wheel,ring,iron,0,0,0,.48,.48,.48);
          box(wheel,cream,0,0,0,.35,.025,.025);box(wheel,cream,0,0,0,.025,.35,.025);
        }
        box(g,teal,0,.27,0,.47,.07,.09).rotation.z=.22;box(g,brass,-.12,.34,0,.07,.2,.08);
        box(g,iron,.16,.39,0,.05,.22,.06);box(g,cream,.16,.5,0,.10,.045,.15);
      }else if(["sourceB","wheel","pump"].includes(stage))mesh(g,ring,iron,0,.19,0,.47,.47,.47);
      else{
        rod(g,mint,[-.24,.12,.02],[.23,.24,.02],.052);
        rod(g,steel,[-.22,.22,-.07],[.23,.34,-.07],.05);
      }
    }else{
      if(["chip","sourceB"].includes(stage)){box(g,teal,0,.1,0,.34,.12,.3);box(g,iron,0,.18,0,.15,.055,.15);}
      else{
        box(g,0x759fbe,0,.21,0,.29,.30,.23);box(g,blue,0,.42,0,.35,.21,.26);
        for(const x of [-.09,.09]){
          const eye=orb(g,stage==="track"||stage==="charge"?0xb6ff30:0x9babb0,x,.445,.148,.086,.092,.049);eye.name="eye";
          orb(g,iron,x,.04,0,.14);
        }
        box(g,brass,-.19,.25,0,.09,.23,.1);
        const arm=box(g,brass,.21,stage==="track"?.39:.25,0,.09,.25,.1);arm.name="arm";
      }
    }
    return g;
  }
  function draw(){renderer.render(scene,camera);}
  let previousStage,previousColor,previousWaiting;
  function corners(pos,color){
    const [x,z]=pts(pos);
    for(const dx of [-1,1])for(const dz of [-1,1]){
      box(parts,color,x+dx*.38,.10,z+dz*.46,.23,.13,.07);
      box(parts,color,x+dx*.46,.10,z+dz*.38,.07,.13,.23);
    }
  }
  function show(f,selected,error,night){
    const dark=Math.min(1,Math.max(0,Number(night)||0));
    scene.background=new T.Color(0xe4efea).lerp(new T.Color(0x41586b),dark);
    glass.color.copy(dayGlass).lerp(nightGlass,dark);
    ambient.intensity=2.1-.72*dark;sun.intensity=2.4-1.05*dark;
    parts.clear();cargo.visible=false;waiting.visible=false;inspection.visible=false;
    const live=FactoryRules.energized(f);
    tiles.forEach((tile,i)=>{
      tile.material=mat(i===error?.pos?0xf49b78:i===selected?0x9aceb7:(i+Math.floor(i/8))%2?0xefdfbd:0xf6ebd0);
      if(f.wires.includes(i)){
        const [x,z]=pts(i),c=live.has(i)?0xffc837:0x96814f;
        box(parts,c,x,.06,z,.27,.07,.27);
        for(let d=0;d<4;d++){
          const j=FactoryRules.step(i,d);
          const socket=live.has(i)&&live.has(j)&&["chip","charge"].includes(f.cells[j]?.kind);
          if(f.wires.includes(j)||j===39||socket){
            const [xx,zz]=pts(j),reach=(socket||j===39)&&!f.wires.includes(j)?1:.5;
            box(parts,c,x+(xx-x)*reach/2,.065,z+(zz-z)*reach/2,d%2?.1:reach+.03,.07,d%2?reach+.03:.1);
          }
        }
      }
      const fixed=FactoryRules.endpoints[id][i],cell=f.cells[i];
      if(fixed || cell)machine(i,fixed||cell.kind,cell?.dir||0,live.has(i),FactoryRules.colors[f.color],cell?.kind==="belt"?(cell.entry??FactoryRules.beltEntry(f,id,i)):null);
    });
    if(selected!=null)corners(selected,0x25816c);
    if(error?.pos>=0){
      corners(error.pos,0xcc5730);
      const [x,z]=pts(error.pos),mark=group(parts,x,1.17,z+.18);
      if(error.key==="missingWheel"){
        const model=product(mark,"oneWheel",FactoryRules.colors[f.color]);model.scale.setScalar(1.64);
      }else if(error.key==="soft"){
        orb(mark,0x733e29,0,.03,0,.59,.10,.40);
        for(const dx of [-.15,.18])orb(mark,0x8e4a2d,dx,-.04,.12,.13,.24,.13);
        badge(mark,"!",.35,.36,"#943e29");
      }else badge(mark,error.key==="noPower"?"ϟ":"!",.09,.46,"#943e29");
    }
    if(f.active){
      const level=Number(host.dataset.level)||1;
      const stock=FactoryRules.stockAt(f,id,level,Date.now());
      const n=Math.min(5,Math.ceil(stock/(24*3600000*FactoryRules.rate(id,level))*5));
      const [x,z]=pts(id==="F1"||id==="F2"?23:15);
      for(let i=0;i<n;i++){
        const item=product(parts,finished,FactoryRules.colors[f.color]);
        item.scale.setScalar(.56);item.position.set(x+(i%2-.5)*.30,.18+Math.floor(i/2)*.13,z+.16);
      }
    }
    draw();
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const aspect=w/h, half=Math.max(3.13,4.92/aspect);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    camera.position.set(1.15,10.7,9.1);camera.lookAt(0,.51,-.20);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    renderer.setSize(w,h,false);draw();
  }
  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
  function floorAt(clientX,clientY){
    const r=renderer.domElement.getBoundingClientRect();
    if(!r.width||!r.height)return null;
    ray.setFromCamera(new T.Vector2((clientX-r.left)/r.width*2-1,1-2*(clientY-r.top)/r.height),camera);
    const v=ray.ray.intersectPlane(floor,new T.Vector3());if(!v)return null;
    const x=Math.floor(v.x+4),z=Math.floor(v.z+2.5);
    return x>=0&&x<8&&z>=0&&z<5?z*8+x:null;
  }
  function tileAt(x,y){
    const floorPos=floorAt(x,y);
    // A tap on the model selects its machine. Dragging belts uses floorAt directly.
    if(isMoving()&&floorPos!=null)return floorPos;
    for(const hit of ray.intersectObjects(parts.children,true)){
      if(hit.object.isSprite)continue;
      let node=hit.object;while(node&&node.parent!==parts)node=node.parent;
      if(Number.isInteger(node?.userData.tile))return node.userData.tile;
    }
    return floorPos;
  }
  function click(e){const at=tileAt(e.clientX,e.clientY);if(at!=null)onCell(at);}
  renderer.domElement.addEventListener("click",click);
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  function animate(from,to,fraction,color,action,dwell,reduced){
    const stage=fraction<.6?from.product:to.product;
    if(previousStage!==stage || previousColor!==color){
      cargo.clear();product(cargo,stage,color);previousStage=stage;previousColor=color;
    }
    waiting.visible=to.waitingAt!=null;
    if(waiting.visible){
      if(previousWaiting!==to.waitingProduct){
        waiting.clear();product(waiting,to.waitingProduct,color);previousWaiting=to.waitingProduct;
      }
      const [wx,wz]=pts(to.waitingAt);waiting.position.set(wx,.82,wz);
    }
    inspection.visible=action==="check";
    if(inspection.visible){
      const [x,z]=pts(to.pos);inspection.position.set(x-.36,1.22,z+.28);
      retrySignal.visible=to.product==="underfilled";passSignal.visible=!retrySignal.visible;
    }
    const model=cargo.children[0];
    if(action==="rollers")for(const wheel of model.children.filter(p=>p.name==="wheel"))wheel.rotation.z=-dwell*Math.PI*4;
    if(action==="track")model.getObjectByName("arm").rotation.z=-.85+.65*Math.sin(dwell*Math.PI*4);
    if(action==="charge" || action==="track"){
      for(const eye of model.children.filter(p=>p.name==="eye"))eye.scale.set(.13,.14,.06);
    }
    cargo.visible=true;
    const [x,z]=pts(from.pos),[xx,zz]=pts(to.pos);
    cargo.scale.setScalar(["rollers","charge","track","check"].includes(action)?1.45:1.13);
    cargo.position.set(x+(xx-x)*fraction,.92+(reduced?0:.05*Math.sin(fraction*Math.PI)),z+(zz-z)*fraction+.07);
    cargo.rotation.y=action==="track"?-.18+.32*Math.sin(dwell*Math.PI):0;draw();
  }
  const traceOverlay=group(scene);
  function preview(path){
    traceOverlay.clear();
    for(const i of path){
      const [x,z]=pts(i);box(traceOverlay,0x50ac91,x,.16,z,.82,.055,.82);
    }
    draw();
  }
  return {show,animate,resize,floorAt,tileAt,preview,dispose(){
    observer.disconnect();renderer.domElement.removeEventListener("click",click);
    for(const g of geometries.values())g.dispose();
    for(const m of [...materials.values(),...labelCache.values()])m.dispose();
    glass.dispose();textures.forEach(t=>t.dispose()); renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }};
}
