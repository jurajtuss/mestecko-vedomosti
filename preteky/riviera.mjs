import {mainland} from './krajina.mjs?v=etapa3-draha-3d-1';

// Level-matched TR_L1–L5 Mediterranean circuit architecture, seasonal props & live race screen.
export function circuit({T,group,level,night,season='leto',scenery,roadDistance,clear,lamps,lightUp,add,box,ball,pole,shade,beam,path,edge,facing,pine,bush,boat,stand,mast,rope,villa,shape,v,draw,choice,L,light}){
  const red='#cf4432',wood='#7a4a2c',ivory='#fff2d2',blue='#2f7ca8',gold='#eab444',dark='#193c42',teal='#3ca39c';
  const colors=[red,blue,ivory,'#f0ad38'],flowers=['#fff5bf','#ff8584','#ffcb3e','#ee5063'];
  const isWinter=season==='zima',isSpring=season==='jar',isAutumn=season==='jesen';
  const pi=Math.PI;
  const busy=s=>s<25||s>L-35||s>200&&s<230||s>143&&s<167;

  // Roadside seasonal flower bushes (suppressed blooms in winter)
  for(let s=1;s<L;s+=2.2){
    if(s>=184&&s<=325)continue;
    for(const side of [-1,1]){
      const p=edge(s,side,2.08,0);
      if(!busy(s)&&draw()<.68)bush(p,.47+draw()*.47,isWinter?null:choice(flowers));
    }
  }
  scenery(mainland);
  for(const [x,z,r] of [[-102,12,2],[-105,46,3],[-85,67,2.5],[-63,85,3],[-23,102,2.2],[-38,66,2.8],[-8,81,1.8]])boat(x,z,r);
  for(const [x,z] of [[-67,30],[-60,37],[-20,18],[2,12],[15,11],[22,4],[9,-11],[65,11],[40,-13],[57,-11],[-28,-15]]){
    const p=v(x,0,z);
    if(!clear(p,5))continue;
    const h=1+draw()*1.7;
    ball(p,5.5,h,4.7,isWinter?'#d4e0eb':isAutumn?'#a38f48':isSpring?'#7fb04c':'#879d49');
    villa(x,h-.63,z,1.15);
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

  // Helper: tire barrier stack matching TR_L1 / TR_L3 sprites
  function tireBarrier(s,side,count,palette){
    const base=edge(s,side,1.45,0);
    if(!clear(base,.9))return;
    const a=facing(s);
    for(let i=0;i<count;i++){
      const tp=edge(s+i*.78,side,1.55,.22);
      shape('tube',tp,[.34,.44,.34],palette[i%palette.length],a);
      shape('tube',add(tp,0,.23,0),[.16,.05,.16],'#202428',a);
    }
  }

  // Helper: modern crisp white-and-red pit garage matching TR_L4 / TR_L5 sprites
  function pitGarage(s,side=1,dist=6.6){
    const a=facing(s),p=path(s,side*dist,1.35);
    if(!clear(path(s,side*dist,0),2.2))return;
    box(p,4.2,2.7,4.6,'#f4eee2',a);
    box(path(s,side*dist,2.85),4.65,.52,5.1,'#cf3c2c',a);
    if(isWinter)box(path(s,side*dist,3.18),4.7,.16,5.15,'#eef4fa',a);
    box(path(s,side*(dist-2.12),1.05),.16,2.1,3.7,night>.25?'#f7ca72':'#283740',a);
    box(path(s,side*(dist-2.16),2.28),.22,.28,4.1,'#cf3c2c',a);
    // White fascia signage strip above each bay
    box(path(s,side*(dist-2.34),2.86),.14,.22,2.8,'#faf5ea',a);
  }

  // Start grid painted markings (shared across all levels)
  for(let k=0;k<3;k++)for(let j=0;j<20;j++)
    box(path((k-1)*.233,(j-9.5)*.23,.019),.233,.024,.24,(j+k)%2?ivory:dark,facing(0));
  for(const [s,d] of [[-3.4,1],[-4.65,-1],[-9.1,1],[-10.35,-1]]){
    box(path(s+1.92,d*1.1,.017),1.82,.017,.09,ivory,facing(s));
    for(const q of [-1,1])box(path(s+1.63,d*1.1+q*.87,.017),.07,.017,.64,ivory,facing(s));
  }

  // Start/finish timing gate tailored by level (TR_L1 timber -> TR_L4 orange -> TR_L5 gold)
  const gate=level===5?gold:level===4?'#dc6232':level>=2?ivory:wood;
  const gateTop=level===5?gold:level===4?'#e0582e':level>=2?dark:wood;
  for(const d of [-1,1]){
    const x=d*3.55;
    box(path(0,x,2.7),.48,5.4,.62,gate,facing(0));
    box(path(0,x,.68),.7,1.36,.77,level===1?'#6a3f22':'#dca571',facing(0));
    beam(path(0,x,3.5),path(0,x*.62,5.17),.25,.31,gate);
    for(const y of [1.32,4.72,5.55])box(path(0,x,y),.66,.14,.72,ivory,facing(0));
  }
  box(path(0,0,5.24),8.06,.87,.61,level===1?wood:gate,facing(0));
  box(path(0,0,5.76),8.5,.18,.91,gateTop,facing(0));
  if(isWinter)box(path(0,0,5.94),8.55,.14,.94,'#f0f6fb',facing(0));
  if(level>=2){
    for(let k=0;k<3;k++)for(let j=0;j<28;j++)
      box(path(-.33,(j-13.5)*.237,5.24+(k-1)*.224),.24,.226,.06,(j+k)%2?ivory:dark,facing(0));
  }

  // TR_L1: Rustic wooden starter's hut + red/white tire barrier stacks
  if(level===1){
    const hs=7,hd=6.2,ha=facing(hs);
    const hp=path(hs,hd,0);
    if(clear(hp,1.6)){
      shade(hp,4.6,4.2);
      for(const dx of [-1.05,1.05])for(const dz of [-.92,.92])
        box(path(hs+dx,hd+dz,1.15),.22,2.3,.22,wood,ha);
      box(path(hs,hd,.56),2.1,1.12,2.4,'#9c6a3e',ha);
      box(path(hs,hd+.92,1.45),.16,1.8,2.3,'#845430',ha);
      for(const sgn of [-1,1]){
        box(path(hs,hd+sgn*.68,2.56),1.62,.16,2.85,isWinter?'#eef4fa':'#a46c3e',ha,0,sgn*.36);
      }
      box(path(hs,hd,2.86),.22,.16,2.9,'#6a4224',ha);
    }
    for(const s of [28,92,165,225,345,435])tireBarrier(s,1,4,[red,ivory,'#2a2e33']);
  }

  // TR_L2+: Timber grandstand, control tower, start lights, bunting, colorful paddock tents
  if(level>=2){
    const mainStyle=level===5?'vip':level===4?'rainbow':level===3?'redstripe':'timber';
    stand(217,mainStyle);
    for(let j=-2;j<=2;j++){
      const p=path(0,j*.45,4.58);
      box(p,.45,.48,.5,dark,facing(0));ball(path(-.28,j*.45,4.58),.14,.14,.09,'#85ee68');
    }
    for(const s of [-26,13,143,339,439])rope(s,5.45);
  }

  if(level===2){
    // 3 colorful paddock tents (white, turquoise, yellow) on visible pit edge
    const tentCols=[ivory,teal,'#f0b938'];
    for(let j=0;j<3;j++){
      const ts=14+j*6.8,tl=-6.8,ta=facing(ts);
      const tp=path(ts,tl,0);
      if(!clear(tp,1.8))continue;
      shade(tp,5.2,5.2);
      for(const dx of [-1.6,1.6])for(const dz of [-1.6,1.6])
        pole(path(ts+dx,tl+dz,1.15),.08,2.3,'#5c4a38');
      shape('cone',path(ts,tl,2.95),[2.55,1.55,2.55],isWinter?'#edf4fa':tentCols[j],ta+pi/4);
      box(path(ts,tl,2.22),3.4,.28,3.4,tentCols[j],ta);
    }
    // Sandstone & turquoise control tower at start straight
    const a=facing(-3);
    box(path(-3,6.43,3.2),3.2,6.4,3.4,'#f0dec0',a);
    box(path(-3,6.9,6.6),4.1,1.65,3.9,teal,a);
    box(path(-3,7.9,6.6),4.6,.3,4.3,isWinter?'#eef4fa':'#c95c2f',a);
    for(const s of [11,151,237,424]){
      const p=edge(s,-1,2.15,0);
      if(!clear(p,.3))continue;
      pole(add(p,0,4.23,0),.094,8.46,dark);
      box(add(p,0,8.65,0),2.3,.96,.29,dark,facing(s));
      lightUp(add(p,0,8.6,0));
    }
  }

  // TR_L3: Red-and-white + blue-and-white striped stands, tire stacks, scoreboard & podium, balloon, F1-F4 billboards
  if(level>=3){
    stand(156,level===5?'vip':level===4?'rainbow':'bluestripe');
    if(level===3){
      for(let j=0;j<5;j++){
        const s=L-26+j*4.3,a=facing(s);
        box(path(s,6.6,1.35),4.1,2.7,4.39,ivory,a);
        box(path(s,6.46,2.89),5.14,.32,4.46,isWinter?'#eef4fa':red,a);
        box(path(s,4.51,1.1),.1,2.2,3.55,blue,a);
        box(path(s,4.43,2.48),.17,.29,3.65,colors[j%4],a);
      }
      // Colorful tire barrier stacks matching TR_L3.webp
      for(const s of [44,112,188,268,365])tireBarrier(s,1,5,[red,ivory,blue]);
      // Infield checkered scoreboard & red podium visible past start gate
      const ps=14,pl=-7.2,pp=path(ps,pl,0);
      if(clear(pp,1.5)){
        const pa=facing(ps)-.22,cx=Math.cos(pa),sx=Math.sin(pa);
        const pt=(lx,ly,lz)=>v(pp.x+lx*cx+lz*sx,ly,pp.z-lx*sx+lz*cx);
        box(pt(0,.38,0),4.2,.76,2.2,red,pa);
        box(pt(0,1.15,0),1.2,.9,1.2,'#f2c54a',pa);
        for(const d of [-1,1])box(pt(d*1.2,.96,0),1.1,.52,1.1,ivory,pa);
        box(pt(0,2.35,-1.05),4.6,2.1,.28,dark,pa);
        for(let k=0;k<8;k++)box(pt(-1.75+k*.5,2.35,-.90),.46,.42,.08,k%2?ivory:dark,pa);
      }
    }else{
      // TR_L4 & TR_L5: 3 crisp white-and-red modern pit garages
      for(let j=0;j<3;j++)pitGarage(L-24+j*6.8,1,6.6);
    }

    // Hot-air balloon floating above the coast
    const bp=v(2,18,-6);
    ball(bp,3.3,4,3.3,red);
    for(let j=0;j<8;j++){
      const a=j*pi/4;
      ball(add(bp,1.51*Math.sin(a),0,1.51*Math.cos(a)),1.92,4.06,1.92,j%2?ivory:'#ed872d');
    }
    box(add(bp,0,-5,0),1.54,1.36,1.46,wood);pole(add(bp,0,-4,0),.13,1.4,dark);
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

  // TR_L4 & TR_L5: Live lap timer on gantry + control tower + 10 stadium floodlights
  let drawTime=()=>{};
  let drawScreen=()=>{};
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
      box(path(0,3.54*d,4.87),.97,.2,1.34,gateTop,facing(0));
    }
    box(path(0,0,5.91),8.56,.22,1.52,level===5?gold:ivory,facing(0));
    const a=facing(-3);
    box(path(-3,6.43,3.88),3.37,7.76,3.55,ivory,a);
    box(path(-3,6.43,7.76),4.47,1.94,4.31,level===5?teal:blue,a);
    for(const y of [6.76,8.8])box(path(-3,6.43,y),4.98,.33,4.73,level===5?gold:red,a);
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

  // TR_L5: 2 more VIP grandstands, giant LED screen, Mediterranean fountain parterre, flags & golden trophy spire
  if(level===5){
    for(const s of [12,439])stand(s,'vip');
    for(let j=0;j<12;j++){
      const s=L-51+j*3.98,p=mast(s,-1,4.17);
      box(add(p,0,3.6,.01),1.14,.77,.053,colors[j%4],facing(s)+.81);
    }
    // Giant stadium LED race screen (safe open infield past start straight!)
    const screenC=document.createElement('canvas');screenC.width=512;screenC.height=256;
    const sCtx=screenC.getContext('2d'),sTex=new T.CanvasTexture(screenC);
    sTex.colorSpace=T.SRGBColorSpace;
    let screenShown=-1;
    drawScreen=tenths=>{
      if(screenShown===tenths)return;
      screenShown=tenths;
      const gr=sCtx.createLinearGradient(0,0,512,256);
      gr.addColorStop(0,'#174552');gr.addColorStop(.55,'#23787d');gr.addColorStop(1,'#c74a34');
      sCtx.fillStyle=gr;sCtx.fillRect(0,0,512,256);
      // Stylized racing stripe + checkered edge
      sCtx.fillStyle='#f6ca4d';sCtx.beginPath();sCtx.moveTo(0,180);sCtx.lineTo(512,72);sCtx.lineTo(512,118);sCtx.lineTo(0,224);sCtx.closePath();sCtx.fill();
      for(let i=0;i<16;i++){
        sCtx.fillStyle=i%2?'#fff6dc':'#162a30';
        sCtx.fillRect(i*32,0,32,20);
        sCtx.fillRect(i*32,236,32,20);
      }
      sCtx.fillStyle='#fff6dc';sCtx.font='bold 42px sans-serif';sCtx.textAlign='center';
      sCtx.fillText('GRAND PRIX · L5',256,82);
      sCtx.fillStyle='#10282c';sCtx.fillRect(118,108,276,82);
      sCtx.fillStyle='#ffd65a';sCtx.font='bold 56px monospace';
      sCtx.fillText(K7Text.time(tenths||0),256,166);
      sTex.needsUpdate=true;
    };
    drawScreen(0);
    // Position LED screen past start straight facing the start camera (s=22, lane=-8.8 -> rd=8.80 > 5.45)
    const sp=path(22,-8.8,0);
    if(clear(sp,2.0)){
      const sa=facing(22)-.24,cx=Math.cos(sa),sx=Math.sin(sa);
      pole(add(sp,-2.5*cx,1.35,2.5*sx),.24,2.7,dark);
      pole(add(sp,2.5*cx,1.35,-2.5*sx),.24,2.7,dark);
      box(add(sp,0,4.1,0),7.8,3.9,.58,dark,sa);
      box(add(sp,0,6.12,0),8.0,.20,.68,gold,sa);
      box(add(sp,0,2.08,0),8.0,.20,.68,gold,sa);
      const led=new T.Mesh(new T.PlaneGeometry(7.3,3.55),new T.MeshBasicMaterial({map:sTex,side:T.DoubleSide}));
      led.position.set(sp.x+.33*sx,4.1,sp.z+.33*cx);
      led.rotation.y=sa;
      group.add(led);
    }

    // Manicured Mediterranean infield parterre garden + central sandstone fountain
    const fp=path(18,-16.5,0);
    if(clear(fp,4.0)){
      shape('tube',add(fp,0,.08,0),[4.2,.16,4.2],'#eedbb9');
      shape('tube',add(fp,0,.18,0),[3.5,.10,3.5],isWinter?'#d4e3ee':'#6fa146');
      shape('tube',add(fp,0,.48,0),[1.55,.68,1.55],'#ebd4ac');
      shape('tube',add(fp,0,.84,0),[1.30,.12,1.30],isWinter?'#b8d4e8':'#399ab8');
      shape('tube',add(fp,0,1.15,0),[.28,.75,.28],'#f4e4c4');
      shape('ball',add(fp,0,1.65,0),[.42,.38,.42],isWinter?'#dcecf7':'#7bd4e6');
      for(let i=0;i<8;i++){
        const fa=i*pi/4;
        const bx=fp.x+Math.cos(fa)*2.65,bz=fp.z+Math.sin(fa)*2.65;
        bush(v(bx,.16,bz),.42,isWinter?null:colors[i%4]);
      }
    }

    // Golden champion trophy spire crowning control tower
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
    drawScreen(split);
    birds.forEach((g,i)=>{
      const a=i*.095+time*.062;
      g.position.set(-68+Math.sin(a)*23,9+Math.sin(2*i+time)*1.3,-36+Math.cos(a)*9);
      g.rotation.y=a;g.children.forEach((w,k)=>w.rotation.z=(k?1:-1)*(1.3+.24*Math.cos(i+time*5)));
    });
  };
}
