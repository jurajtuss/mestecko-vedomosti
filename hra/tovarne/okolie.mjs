// Skyline and green belt behind the industrial road. Draw once per view.
export function grounds(T,scene,textures) {
  const cv=document.createElement("canvas"), c=cv.getContext("2d");
  const sky=new T.CanvasTexture(cv);
  sky.colorSpace=T.SRGBColorSpace;sky.generateMipmaps=false;sky.minFilter=T.LinearFilter;
  textures.push(sky);scene.background=sky;
  let key="";
  return function update(w,h,half,dark){
    const tag=[w,h,half,dark].join("/");
    if(!w||!h||tag===key)return;
    key=tag;
    const px=Math.min(2,Math.max(1,devicePixelRatio));
    const width=Math.round(w*px),height=Math.round(h*px);
    // Rotation changes the immutable WebGL allocation, even with the guide open.
    if(cv.width!==width||cv.height!==height)sky.dispose();
    cv.width=width;cv.height=height;
    c.scale(px,px);
    const unit=h/(2*half), horizon=Math.max(0,(h/2-3.05*unit)*.69);
    let seed=187;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const hue=(a,b)=>"#"+new T.Color(a).lerp(new T.Color(b),dark).getHexString();
    function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b);}
    function oval(x,y,a,b,color){c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
    function poly(color,...pt){
      c.beginPath();for(let i=0;i<pt.length;i+=2)c.lineTo(pt[i],pt[i+1]);
      c.closePath();c.fillStyle=color;c.fill();
    }
    function wash(y,end,...cols){
      const g=c.createLinearGradient(0,y,0,end);
      cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));
      rect(0,y,w,end-y,g);
    }
    const nx=w*.71;
    wash(0,horizon+1,hue(0x71c8ee,0x10254b),hue(0xafedef,0x35548b),hue(0xffedc4,0xb87a85));
    if(horizon>6){
      const r=Math.min(horizon*.17,w*.048);
      for(let i=1;i<=5;i++)oval(nx,.38*horizon,r*i*.82,r*i*.82,"#fff4c124");
      oval(nx,.38*horizon,r,r,hue(0xfffee4,0xffedc2));
      if(dark>.6){
        for(let i=0;i<85;i++)oval(random()*w,random()*horizon,.6,.6,"#fff9d6ce");
      }else{
        for(let i=0;i<12;i++){
          const x=w*random(),y=horizon*(.16+random()*.56),a=r*(.6+random());
          for(let j=0;j<5;j++)oval(x+j*a*.7,y-a*random()*.25,a,a*random()*.38,"#fffeef77");
        }
      }
      for(let i=0;i<3;i++){
        c.beginPath();c.moveTo(0,horizon);
        for(let x=0;x<=w+3;x+=2){
          const t=x/w;
          c.lineTo(x,horizon*(.66+i*.095+.058*Math.cos(23*t+i*2)+.048*Math.sin(49*t+i)+.18*Math.sin(t*3.4)+random()*.024));
        }
        c.lineTo(w,horizon);c.fillStyle=[hue(0x91c9ce,0x415381),hue(0x63acb3,0x2d4566),hue(0x437e85,0x1e354c)][i];c.fill();
      }
    }
    wash(horizon,h,hue(0xacc765,0x405946),hue(0x799a45,0x283944),hue(0x6c933e,0x1e3741));
    const u=Math.min(w/375,horizon/48,2);
    if(u>.08){
      c.save();c.translate(0,horizon);c.scale(u,u);
      const plaster=hue(0xffdfaa,0x625e70),wall=hue(0xc38357,0x434661),trim=hue(0xfff1ca,0x9a8474);
      const glass=hue(0x487487,0xffcb71),tile=hue(0x37716a,0x243546);
      // The centre of town is west of the four workshops.
      for(const [x,a,b] of [[-6,23,27],[12,21,39],[39,16,30],[54,21,21],[70,16,34],[89,13,16],[104,17,14]]){
        rect(x,-b,a,b+5,plaster);rect(x+.72*a,-b,.28*a,b+5,wall);
        for(let j=2;j<b;j+=6){
          for(let i=3;i<a-3;i+=4)rect(x+i,-b+j,2.2,3.8,glass);
          rect(x,-b+j+4,a,.7,trim);
        }
        rect(x+1.5,-b-3,a-3,3,wall);rect(x-1,-b,a+2,1.8,trim);
        poly(tile,x+1,-b-3,x+a*.42,-b-8,x+a-1,-b-3);
        if(b>32)rect(x+a*.42,-b-13,1.1,7,wall);
      }
      c.restore();
    }
    const scale=unit/40;
    function tree(x,y,k){
      c.save();c.translate(x,y);c.scale(k,k);
      oval(5,0,14,4,"#253d333b");
      rect(-1.6,-21,3.2,21,hue(0x8e5732,0x383142));
      for(const [dx,dy,a,col] of [[0,-19,11,0],[-7,-18,8,1],[7,-21,8,1],[-3,-25,9,2],[-8,-24,5,3],[2,-29,5,3]]){
        oval(dx,dy,a,a*.88,[hue(0x305b42,0x142d3e),hue(0x4d843a,0x224448),hue(0x84a83a,0x315946),hue(0xb9c953,0x516844)][col]);
      }
      c.restore();
    }
    for(let i=0;i<80;i++){
      const x=random()*w;
      oval(x,horizon+scale*4,scale*12,scale*(3+random()*11),hue(i%3?0x568946:0x709741,0x274448));
    }
    for(let i=0;i<2;i++){
      for(let x=0;x<w+22*scale;x+=(16+random()*29)*scale)
        tree(x,horizon+scale*(10+17*i+random()*7),scale*(.48+i*.34+random()*.38));
    }
    for(let i=0;i<500;i++){
      const x=random()*w,y=horizon+random()*(h-horizon);
      oval(x,y,scale*(.8+random()*1.5),scale*1.1,["#ffe9b680","#ffb33f96","#d838518e","#37663054"][i%4]);
    }
    for(let x=0;x<w+unit;x+=unit*.94)tree(x,h/2+unit*(6.26+.5*random()),scale*(1.4+random()*.8));
    sky.needsUpdate=true;
  };
}

// Instancing leaves each machine's picking model intact. Only the instances are
// rendered. The original, detached group is used for accurate touch hit tests.
export function batch(T,source,solid){
  const result=new T.Group(),shapes=new Map();
  source.updateMatrixWorld(true);
  source.traverse(o=>{
    if(!o.isMesh&&!o.isSprite)return;
    if(o.isSprite||o.material.map||o.material.isMeshBasicMaterial){
      const single=o.clone();
      o.matrixWorld.decompose(single.position,single.quaternion,single.scale);
      result.add(single);return;
    }
    if(!shapes.has(o.geometry))shapes.set(o.geometry,[]);
    shapes.get(o.geometry).push(o);
  });
  for(const [geometry,items] of shapes){
    const set=new T.InstancedMesh(geometry,solid,items.length);
    items.forEach((o,i)=>{set.setMatrixAt(i,o.matrixWorld);set.setColorAt(i,o.material.color);});
    result.add(set);
  }
  return result;
}
export function clearBatch(group){
  for(const child of group.children)if(child.isInstancedMesh)child.dispose();
  group.removeFromParent();
}

// A small baked light map gives each object a contact shadow without a second
// scene pass. It changes only on edits or when the time of day changes.
export function lightMap(T,scene,textures) {
  const cv=document.createElement("canvas"),c=cv.getContext("2d");
  cv.width=640;cv.height=400;
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);
  const surface=new T.Mesh(new T.PlaneGeometry(8,5),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
  surface.rotation.x=-Math.PI/2;surface.position.y=.001;scene.add(surface);
  const shade=(x,y,w,h,near,far)=>{
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,.03,0,0,.99);g.addColorStop(0,near);g.addColorStop(1,far);
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  };
  return {
    paint(f,id,dark){
      c.clearRect(0,0,640,400);
      for(const x of [0,640]){
        const edge=c.createLinearGradient(x,0,x?596:44,0);
        edge.addColorStop(0,"#61321962");edge.addColorStop(1,"#61321900");
        c.fillStyle=edge;c.fillRect(x?596:0,0,44,400);
      }
      const top=c.createLinearGradient(0,0,0,54);
      top.addColorStop(0,"#4f2c166b");top.addColorStop(1,"#4f2c1600");
      c.fillStyle=top;c.fillRect(0,0,640,54);
      if(dark>0){
        c.globalAlpha=dark;
        for(const x of [120,520])shade(x,38,172,212,"#ffdf89c7","#ffb65c00");
        c.globalAlpha=1;
      }
      for(let i=0;i<40;i++){
        const part=f.cells[i]?.kind||FactoryRules.endpoints[id][i];if(!part)continue;
        const x=i%8*80+40,y=Math.floor(i/8)*80+40;
        shade(x+5,y+5,57,51,"#35170ebb","#35170e00");
        if(part!=="belt")shade(x+11,y-6,57,40,"#391c1682","#391c1600");
      }
      tex.needsUpdate=true;
    },
    dispose(){surface.geometry.dispose();surface.material.dispose();}
  };
}
