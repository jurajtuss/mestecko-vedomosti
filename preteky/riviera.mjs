import {mainland} from './krajina.mjs?v=zapad-2';

// Shared shapes and finishes from the approved coastal scene, on the full ring.
export function circuit({T,group,level,night,scenery,roadDistance,clear,lamps,lightUp,add,box,ball,pole,shade,beam,path,edge,facing,pine,bush,boat,stand,mast,rope,villa,shape,v,draw,choice,L,light}){
  const red='#bd4936',wood='#75452a',ivory='#fff1cc',blue='#397e88',gold='#ffbf39',dark='#153c42';
  const colors=[red,blue,ivory,'#e99825'],flowers=['#fff5bf','#ff8584','#ffcb3e','#ee5063'];
  const pi=Math.PI;
  const busy=s=>s<25||s>L-35||s>200&&s<230||s>143&&s<167;
  for(let s=1;s<L;s+=2.2){
    if(s>=184&&s<=325)continue;
    for(const side of [-1,1]){
      const p=edge(s,side,2.08,0);
      if(!busy(s)&&draw()<.68)bush(p,.47+draw()*.47,choice(flowers));
    }
  }
  scenery(mainland);
  for(const [x,z,r] of [[-102,12,2],[-105,46,3],[-85,67,2.5],[-63,85,3],[-23,102,2.2],[-38,66,2.8],[-8,81,1.8]])boat(x,z,r);
  for(const [x,z] of [[-67,30],[-60,37],[-20,18],[2,12],[15,11],[22,4],[9,-11],[65,11],[40,-13],[57,-11],[-28,-15]]){
    const p=v(x,0,z);
    if(!clear(p,5))continue;
    const h=1+draw()*1.7;
    ball(p,5.5,h,4.7,'#879d49');villa(x,h-.63,z,1.15);
    for(const d of [-1,1])pine(add(p,3.8*d,h*.47,1),4.6+draw(),true);
  }
  for(let s=12;s<490;s+=9.7){
    const d=draw()>.51?1:-1;
    if(s>182&&s<321||busy(s)||s>32&&s<46)continue;
    const p=edge(s,d,4.4,0);
    if(clear(p,2.4)){
      pine(p,3.5+draw()*1.8,s%3>1.3);
      pine(edge(s+2,d,5.4,0),5,true);
    }
  }
  for(let s=4;s<L;s+=12){
    if(s>=194&&s<304||s>L-30||s<21)continue;
    const d=s%24<12?-1:1;
    const p=edge(s,d,1.53,0);
    if(!clear(p,.23))continue;
    mast(s,d,3.36);pole(add(p,0,2.76,0),.18,.12,dark);
    pole(add(p,0,2.98,0),.139,.34,ivory);
    shape('cone',add(p,0,3.23,0),[.25,.214,.25],dark);
    lightUp(add(p,0,2.98,0));
  }
  // Start grid, finish ribbon and the timber, stone or gold timing gate.
  for(let k=0;k<3;k++)for(let j=0;j<20;j++)
    box(path((k-1)*.233,(j-9.5)*.23,.019),.233,.024,.24,(j+k)%2?ivory:dark,facing(0));
  for(const [s,d] of [[-3.4,1],[-4.65,-1],[-9.1,1],[-10.35,-1]]){
    box(path(s+1.92,d*1.1,.017),1.82,.017,.09,ivory,facing(s));
    for(const q of [-1,1])box(path(s+1.63,d*1.1+q*.87,.017),.07,.017,.64,ivory,facing(s));
  }
  const gate=level===5?gold:level>=4?ivory:wood;
  for(const d of [-1,1]){
    const x=d*3.55;
    box(path(0,x,2.7),.48,5.4,.62,gate,facing(0));
    box(path(0,x,.68),.7,1.36,.77,'#dca571',facing(0));
    beam(path(0,x,3.5),path(0,x*.62,5.17),.25,.31,gate);
    for(const y of [1.32,4.72,5.55])box(path(0,x,y),.66,.14,.72,ivory,facing(0));
  }
  box(path(0,0,5.24),8.06,.87,.61,gate,facing(0));
  box(path(0,0,5.76),8.5,.18,.91,level===5?gold:red,facing(0));
  for(let k=0;k<3;k++)for(let j=0;j<28;j++)
    box(path(-.33,(j-13.5)*.237,5.24+(k-1)*.224),.24,.226,.06,(j+k)%2?ivory:dark,facing(0));
  if(level>=2){
    for(let j=-2;j<=2;j++){
      const p=path(0,j*.45,4.58);
      box(p,.45,.48,.5,dark,facing(0));ball(path(-.28,j*.45,4.58),.14,.14,.09,'#85ee68');
    }
    for(const s of [-26,13,143,339,439])rope(s,5.45);
  }
  if(level>=3){
    stand(156);
    for(let j=0;j<5;j++){
      const s=L-26+j*4.3,a=facing(s);
      box(path(s,6.6,1.35),4.1,2.7,4.39,ivory,a);
      box(path(s,6.46,2.89),5.14,.32,4.46,red,a);
      box(path(s,4.51,1.1),.1,2.2,3.55,blue,a);
      for(let k=0;k<7;k++)box(path(s,4.43,.2+k*.29),.08,.04,3.56,dark,a);
      box(path(s,4.43,2.48),.17,.29,3.65,colors[j%4],a);
    }
    const p=v(2,18,-6);
    ball(p,3.3,4,3.3,red);
    for(let j=0;j<8;j++){
      const a=j*pi/4;
      ball(add(p,1.51*Math.sin(a),0,1.51*Math.cos(a)),1.92,4.06,1.92,j%2?ivory:'#ed872d');
    }
    box(add(p,0,-5,0),1.54,1.36,1.46,wood);pole(add(p,0,-4,0),.13,1.4,dark);
    for(let j=0;j<4;j++){
      const s=174+j*6,p=edge(s,-1,2,1.56),a=facing(s)+.8;
      box(p,3.9,1.77,.16,colors[j],a);pole(add(p,0,-.8,0),.1,1.57,wood);
      const canvas=document.createElement('canvas');canvas.width=192;canvas.height=80;
      const c=canvas.getContext('2d');c.fillStyle=dark;c.fillRect(0,0,192,80);
      c.fillStyle=ivory;c.font='bold 54px sans-serif';c.fillText('F'+(j+1),95,60);
      c.fillStyle=colors[j];c.fillRect(15,35,62,32);c.fillRect(19,12,12,43);c.fillRect(47,20,12,31);
      const label=new T.Mesh(new T.PlaneGeometry(3.64,1.52),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),side:T.DoubleSide}));
      label.rotation.y=a;label.position.copy(add(p,.1*Math.sin(a),0,.1*Math.cos(a)));group.add(label);
    }
  }
  let drawTime=()=>{};
  if(level>=4){
    const board=document.createElement('canvas');board.width=384;board.height=80;
    const ctx=board.getContext('2d'),texture=new T.CanvasTexture(board);
    texture.colorSpace=T.SRGBColorSpace;
    const timer=new T.Mesh(new T.PlaneGeometry(3.92,.8),new T.MeshBasicMaterial({map:texture}));
    timer.position.copy(path(-.4,0,5.25));timer.rotation.y=facing(0);group.add(timer);
    let shown=-1;
    drawTime=tenths=>{
      if(shown===tenths)return;
      shown=tenths;
      ctx.fillStyle='#102f32';ctx.fillRect(0,0,384,80);ctx.fillStyle='#ffdc64';
      ctx.font='bold 64px monospace';ctx.textAlign='center';ctx.fillText(K7Text.time(tenths),192,62);
      texture.needsUpdate=true;
    };
    for(const d of [-1,1]){
      box(path(0,3.54*d,3.37),.82,3.93,1.18,gate,facing(0));
      box(path(0,3.54*d,4.87),.97,.2,1.34,red,facing(0));
    }
    box(path(0,0,5.91),8.56,.22,1.52,level===5?gold:ivory,facing(0));
    const a=facing(-3);
    box(path(-3,6.43,3.88),3.37,7.76,3.55,ivory,a);
    box(path(-3,6.43,7.76),4.47,1.94,4.31,blue,a);
    for(const y of [6.76,8.8])box(path(-3,6.43,y),4.98,.33,4.73,red,a);
    for(const s of [11,72,151,192,237,309,342,424,454,484]){
      const p=edge(s,-1,2.15,0);
      if(!clear(p,.3))continue;
      pole(add(p,0,4.23,0),.094,8.46,dark);
      box(add(p,0,8.65,0),2.3,.96,.29,dark,facing(s));
      for(let k=-2;k<=2;k++)for(const h of [8.44,8.86]){
        const q=edge(s-.18,-1,2.15+k*.425,h);
        ball(q,.184,.174,.18,ivory);if(!k)lightUp(q);
      }
    }
  }
  if(level===5){
    for(const s of [12,185,439])stand(s);
    for(let j=0;j<12;j++){
      const s=L-51+j*3.98,p=mast(s,-1,4.17);
      box(add(p,0,3.6,.01),1.14,.77,.053,colors[j%4],facing(s)+.81);
    }
    const p=path(-3,6.43,9.33);
    pole(p,.73,.6,dark);pole(add(p,0,.81,0),.24,1.28,gold);
    shape('cone',add(p,0,2.04,0),[1.13,2.24,1.13],gold,0,pi);
    pole(add(p,0,3.14,0),1.17,.18,ivory);
    for(const d of [-1,1])for(let n=0;n<10;n++)
      ball(add(p,0,2.33+.63*Math.cos(n*pi/9),d*(.66+.9*Math.sin(n*pi/9))),.14,.16,.14,gold);
  }
  // Light pools share a texture. No unbounded set of dynamic point lights.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'#fffae5');g.addColorStop(.24,'#ffcf6988');g.addColorStop(1,'#ffb24c00');
  c.fillStyle=g;c.fillRect(0,0,64,64);
  const texture=new T.CanvasTexture(canvas);
  const glow=new T.SpriteMaterial({map:texture,blending:T.AdditiveBlending,transparent:true,opacity:night,depthWrite:false});
  if(night>.05)for(const p of [...lamps,add(light,0,12.41,0)]){
    const sprite=new T.Sprite(glow);sprite.position.copy(p);sprite.scale.setScalar(p.y>6?5:2.6);group.add(sprite);
  }
  const birds=[];
  for(let i=0;i<7;i++){
    const gull=new T.Group();
    for(const d of [-1,1]){
      const wing=new T.Mesh(new T.ConeGeometry(.15,1.48,4),new T.MeshBasicMaterial({color:ivory}));
      wing.rotation.z=d*1.27;wing.position.x=-d*.68;gull.add(wing);
    }
    group.add(gull);birds.push(gull);
  }
  return (time,split)=>{
    drawTime(split);
    birds.forEach((g,i)=>{
    const a=i*.095+time*.062;
    g.position.set(-68+Math.sin(a)*23,9+Math.sin(2*i+time)*1.3,-36+Math.cos(a)*9);
    g.rotation.y=a;g.children.forEach((w,k)=>w.rotation.z=(k?1:-1)*(1.3+.24*Math.cos(i+time*5)));
    });
  };
}
