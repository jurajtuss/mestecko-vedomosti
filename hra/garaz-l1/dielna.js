"use strict";
// Distant scenery painted once per viewport. The workshop, quay, trees and cars
// are in metre space and turn together. No animation loop on an idle phone.
const Dielna=(()=>{
 function rng(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 }
 function panorama(canvas,w,h,night){
  const r=rng(4321),d=Math.min(devicePixelRatio||1,2),c=canvas.getContext("2d");
  canvas.width=w*d;canvas.height=h*d;c.scale(d,d);
  const color=(day,dark)=>night?dark:day;
  const gradient=(a,b,...colors)=>{
   const g=c.createLinearGradient(0,a,0,b);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  };
  const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
  function oval(x,y,a,b,col){
   c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();
  }
  function poly(col,...pts){
   c.fillStyle=col;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
   c.closePath();c.fill();
  }
  const sea=Math.min(.215*h,.37*w+24),unit=Math.min(w,sea*3.1)/380;
  const sun=.73*w;
  rect(0,0,w,h,night?gradient(0,sea,'#112743','#385783','#d38472'):gradient(0,sea,'#77c5e3','#c1ecea','#ffedc5'));
  if(night)for(let i=0;i<120;i++)oval(r()*w,r()*sea,.28+r()*.8,.68,'#fff9d8bd');
  const halo=c.createRadialGradient(sun,.42*sea,0,sun,.42*sea,sea*.6);
  halo.addColorStop(0,color('#fffad9','#fff1bb85'));halo.addColorStop(1,'#ffeeaf00');
  rect(0,0,w,sea,halo);oval(sun,.42*sea,sea*.111,sea*.111,color('#fffbe2','#fff8d8'));
  for(let i=0;i<14;i++){
   const x=r()*w,y=(.17+r()*.55)*sea,a=unit*(14+r()*31);
   for(let j=0;j<7;j++)oval(x+r()*a*1.6,y-a*r()*.18,a*(.2+.65*r()),a*(.06+r()*.14),color('#fffaf05c','#c3c0e41c'));
  }
  for(let i=0;i<3;i++){
   let f=0;const shade=night?['#5d6182','#344c6a','#213f55']:['#a8c6c5','#72abad','#528f8d'];
   c.beginPath();c.moveTo(0,sea);
   for(let x=0;x<=w+3;x+=2){
    f=f*.86+r()-.5;const t=x/w;
    c.lineTo(x,sea*(.72+.115*i+.082*Math.cos(t*18+i*5)+.058*Math.sin(t*46+i*3)+.042*f+.13*Math.sin(t*Math.PI)));
   }
   c.lineTo(w,sea);c.fillStyle=shade[i];c.fill();
  }
  rect(0,sea,w,h-sea,night?gradient(sea,h,'#42678e','#215372','#143b52','#0c2e44'):
    gradient(sea,h,'#5fafc2','#65d7cd','#29aaa9','#167e92'));
  for(let i=0;i<1450;i++){
   const x=r()*w,t=r(),y=sea+t*(h-sea),a=2+t*18*r();
   rect(x,y,a,.4+t,color(r()<.7?'#d9fff736':'#09638222','#99d4e81c'));
   if(Math.abs(x-sun)<(11+r()*t*80)*unit)rect(x,y,a,.9,'#ffecb85c');
  }
  // Old harbour on the distant headland.
  c.save();c.translate(0,sea);c.scale(unit,unit);
  for(let i=0;i<40;i++){
   const x=r()*116,y=-Math.max(0,27-x*.25)*r(),a=4+r()*7,b=3+r()*8;
   if(i%3===0)oval(x,y,1+r(),4+r()*6,color('#477958','#213a49'));
   rect(x,y,a,b,color(i%2?'#fbdfa9':'#ffeec7','#5c5865'));
   rect(x+a*.7,y,a*.3,b,color('#d6a475','#40475f'));
   poly(color('#bb6142','#473f51'),x-1,y,x+a*.46,y-a*.37,x+a+1,y);
   rect(x+a*.28,y+1.6,1.3,1.8,color('#547783','#ffca73'));
  }
  oval(48,6,85,6,color('#718b65','#2c4650'));rect(0,10,140,1,'#fffcdd90');
  c.restore();
  function sail(x,y,k){
   c.save();c.translate(x,y);c.scale(k,k);
   oval(0,3,19,1,'#fdfde4aa');oval(-3,6,10,.65,'#e1fff57c');
   poly('#784e3e',-14,-2,14,-2,8,2,-10,2);rect(-1,-33,1.3,31,'#69524b');
   poly(color('#fffbe0','#b9d1da'),0,-31,12,-4,0,-4);
   poly(color('#ffcc81','#b77b64'),-3,-26,-3,-4,-12,-4);
   c.restore();
  }
  sail(.84*w,sea*1.21,.91*unit);sail(.45*w,sea*1.095,.56*unit);
 }
 function build(T,scene,view,level,bays){
  const backdrop=document.createElement('canvas');backdrop.className='coast';backdrop.setAttribute('aria-hidden','true');
  view.prepend(backdrop);
  let stamp='';
  const r=rng(1041),pi=Math.PI,wide=level>1,half=[0,2.6,4.6,6.33,6.33,6.33][level];
  const root=new T.Group(),inside=new T.Group(),outside=new T.Group(),marker=new T.Group();
  scene.add(root);root.add(inside,outside,marker);
  const batch=new Map(),tmp=new T.Object3D();
  const shapes={block:new T.BoxGeometry(),leaf:new T.IcosahedronGeometry(1,1),bud:new T.IcosahedronGeometry(1,0),pot:new T.CylinderGeometry(1,.74,1,12)};
  const matte=new T.MeshStandardMaterial({roughness:.88}),lit=new T.MeshBasicMaterial({toneMapped:false});
  function add(host,shape,x,y,z,w,h,d,tint,angle=0,glow=false){
   if(shape==='leaf'&&w<.2)shape='bud';
   const key=host.id+'-'+shape+'-'+glow;
   if(!batch.has(key))batch.set(key,{host,shape,glow,items:[]});
   tmp.position.set(x,y,z);tmp.rotation.set(0,angle,0);tmp.scale.set(w,h,d);tmp.updateMatrix();
   batch.get(key).items.push([tmp.matrix.clone(),new T.Color(tint)]);
  }
  const block=(host,...a)=>add(host,'block',...a),leaf=(host,...a)=>add(host,'leaf',...a);
  function plant(host,x,y,z,k){
   add(host,'pot',x,y+.2*k,z,.34*k,.4*k,.34*k,'#ab5035');
   add(host,'pot',x,y+.405*k,z,.385*k,.095*k,.385*k,'#da784b');
   for(let i=0;i<11;i++){
    const a=2*pi*i/11,u=x+.29*k*Math.sin(a),v=z+.23*k*Math.cos(a);
    leaf(host,u,y+k*(.48+r()*.13),v,k*.22,k*.18,k*.22,i%2?'#426e38':'#7b963a');
    leaf(host,u,y+k*(.62+r()*.17),v,k*.116,k*.106,k*.12,['#f55a51','#fff0ad','#ce3761'][i%3]);
   }
  }
  function cypress(x,z,h){
   add(root,'pot',x,.48,z,.12,1.2,.12,'#745037');
   for(let i=0;i<5;i++){
    const a=(.112-.013*i)*h;
    leaf(root,x+.035*Math.sin(i),(.30+i*.125)*h,z,a,h*.21,a,['#244b42','#2e624c','#42734c','#527f47','#71944a'][i]);
   }
  }
  const stone=['#c89764','#dfb685','#e6c499','#d6ae81','#f1cd9b'];
  function wharf(host,w,front){
   const back=-4.5,length=front-back,mid=(front+back)/2;
   block(host,0,-.16,mid,w*2,.087,length,'#846855');
   block(host,0,-.18,mid,2*w+.035,.16,length+.04,'#dfbe8b');
   for(const side of [-1,1]){
    for(let i=0;i<8;i++){
     const x=side*(w-.37),z=back+.54+i*(length-.96)/8;
     leaf(host,x,.04,z,.52,.24+r()*.21,.64,i%2?'#5c843a':'#779239');
     for(let j=0;j<5;j++)leaf(host,x+r()*.54-.27,.34+r()*.14,z+r()*.64-.32,.089,.092,.084,j%2?'#ffcd68':'#e75d57');
    }
    plant(host,side*(w-.73),-.095,front-.53,1.09);
   }
   for(let j=0;j<Math.ceil(w*2);j++){
    const n=Math.ceil(w*2);
    block(host,-w+(j+.5)*w*2/n,-.09,front-.14,w*2/n-.014,.12,.34,'#f4d39c');
   }
  }
  // Road along the front of the property. Keep the centre clear for all bays.
  block(root,0,-.72,4.32,108,1.15,19.65,'#82a147');
  block(root,0,-.139,13.69,108,.104,.93,'#e6bf8e');
  for(let i=-34;i<=34;i++){
   block(root,i*1.12,-.29,14.04,1.105,.52,.33,'#f1cb91');
   for(let j=0;j<3;j++)
    block(root,i*1.12+j%2*.56,-.63-.36*j,14.08,1.097,.34,.18,stone[(i+35+j)%5]);
  }
  for(const x of [-6.4,6.4]){
   add(root,'pot',x,.34,14.38,.14,1.95,.14,'#88552f');
   add(root,'pot',x,1.32,14.38,.217,.14,.217,'#f2d6ad');
   for(let i=0;i<3;i++)add(root,'pot',x,1.06-i*.09,14.38,.175,.064,.175,'#dfa86c');
  }
  block(root,0,-.146,9.34,120,.042,6.26,'#758183');
  for(const z of [6.45,12.16])block(root,0,-.115,z,120,.016,.074,'#f8eaca');
  for(let i=-21;i<=21;i++)block(root,i*2.7,-.115,9.3,1.3,.018,.099,'#fff2c6');
  block(root,0,-.108,5.61,120,.066,1.25,'#d7bc91');
  for(const z of [6.11,12.59])for(let i=-34;i<=34;i++)
   block(root,i*1.12,-.092,z,1.103,.094,.28,i%2?'#e1c393':'#f1d7ad');
  for(const side of [-1,1]){
   for(let i=0;i<18;i++){
    const x=side*(half+1.6+i*.97);
    block(root,x,.22,-4.76,.963,.735,.46,stone[i%5]);
    block(root,x,.628,-4.76,.967,.1,.57,'#eed0a6');
    if(i%3===2)cypress(x,-3.94,2.2+1.18*r());
    for(const z of [-3.53,4.54]){
     const y=.18+.22*r();
     leaf(root,x,y,z,.72,y+.19,.68,i%3?'#578140':'#809746');
     for(let j=0;j<4;j++)leaf(root,x+r()-.5,2*y+.085,z+r()*.7-.35,.108,.103,.119,j%2?'#e44a6b':'#ffa956');
    }
   }
   for(let i=0;i<3;i++){
    const x=side*(half+4.25+i*5.4),z=1.3-r()*1.7;
    add(root,'pot',x,1.21,z,.147,2.68,.147,'#83603d');
    for(let j=0;j<8;j++){
     const a=j*pi/4;
     leaf(root,x+1.07*Math.sin(a),2.65+r()*.36,z+.97*Math.cos(a),1.22,.65,1.15,j%3?'#487546':'#7e993a');
    }
    leaf(root,x,3.54,z,1.6,.67,1.5,'#85a03d');
   }
  }
  for(let i=-23;i<=23;i++){
   const x=i*.83;
   leaf(root,x,.24,13.21,.66,.47,.52,i%2?'#608539':'#7d9e4e');
   for(let j=0;j<5;j++)leaf(root,x+r()-.5,.55+r()*.18,13.1+r()*.52-.26,.11,.11,.093,j%2?'#e15349':'#ffb853');
  }
  wharf(inside,half+.96,4.98);wharf(outside,half+1.49,6.58);
  for(const s of [-1,1]){
   cypress(s*(half+.26),-3.63,4.52);
   cypress(s*(half-.48),-3.94,3.83);
   if(!wide&&s>0)continue;
   block(inside,s*(half-.11),3.14,0,.29,.12,6.62,'#9b5035');
   block(inside,s*(half-.11),1.52,3.21,.29,3.07,.23,'#386a66');
   block(inside,s*(half-.11),.19,3.22,.34,.38,.28,'#cf954b');
  }
  block(inside,0,3.14,-3.18,2*half,.14,.29,'#ac5934');
  block(inside,0,2.89,-3.035,2*half-.42,.28,.086,level<4?'#85502f':'#225253');
  if(level>=4)block(inside,0,3.01,-2.985,2*half-.42,.034,.06,'#f8b54d');
  // Tiled epoxy floor and subtle contact darkening under each car. No edits to the GLBs.
  function plane(host,w,h,x,y,z,paint,opacity=1){
   const c=document.createElement('canvas');c.width=Math.min(1280,Math.round(96*w));c.height=Math.round(96*h);
   const p=c.getContext('2d');p.scale(c.width/w,c.height/h);paint(p,w,h);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const opts={map,transparent:opacity<1,opacity,depthWrite:opacity===1};
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),opacity===1?new T.MeshStandardMaterial(opts):new T.MeshBasicMaterial({...opts,toneMapped:false}));
   mesh.rotation.x=-pi/2;mesh.position.set(x,y,z);mesh.receiveShadow=opacity===1;host.add(mesh);return mesh;
  }
  function simplePad(p,mid){
   p.fillStyle='#9e937e';p.fillRect(mid-1.397,0,2.794,5.69);
   p.fillStyle='#b9ac92';p.fillRect(mid-1.33,.07,2.66,5.55);
   for(const side of [-1,1]){
    p.fillStyle='#f8eed5';p.fillRect(mid+side*1.288-.029,.16,.058,5.3);
   }
  }
  // The spare L2 bay stays plain until the player parks a second car.
  const optionalPad=level===2?plane(inside,2.794,5.69,bays[1],.008,.275,(p,w)=>simplePad(p,w/2)):null;
  plane(inside,half*2-.5,6.30,0,.003,.13,(p,w,h)=>{
   const n=Math.round(w/.65),d=w/n;
   p.fillStyle='#aa957f';p.fillRect(0,0,w,h);
   for(let i=0;i<n;i++)for(let j=0;j<10;j++){
    p.fillStyle=['#d8cbb1','#cebea4','#d6c6aa','#e0cfaf'][Math.floor(r()*4)];
    p.fillRect(i*d+.008,j*.63+.008,d-.016,.614);
   }
   for(const x of bays){
    if(level<4){
     if(level!==2||x!==bays[1]){
      p.save();p.translate(0,.45);simplePad(p,w/2+x);p.restore();
     }
     continue;
    }
    p.fillStyle='#255758';p.fillRect(w/2+x-1.397,.45,2.794,5.69);
    p.fillStyle='#d5b078';p.fillRect(w/2+x-1.35,.49,2.7,5.61);
    p.fillStyle='#617a79';p.fillRect(w/2+x-1.31,.53,2.62,5.53);
    if(level===4){
     p.fillStyle='#d5b078';p.fillRect(w/2+x-1.15,5.827,2.3,.092);
     continue;
    }
    for(let i=0;i<12;i++){
     p.fillStyle=i%2?'#37535a':'#efdfba';
     p.fillRect(w/2+x-1.26+i*.21,5.775,.21,.211);
    }
   }
  });
  plane(root,40,2.1,0,-1.4,14.86,(p,w,h)=>{
   const g=p.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#123b4c');g.addColorStop(1,'#0c617400');
   p.fillStyle=g;p.fillRect(0,0,w,h);
  },.48);
  const pads=bays.map(x=>plane(root,3.18,5.51,x,.014,.23,(p,w,h)=>{
   p.scale(w,h);const g=p.createRadialGradient(.5,.5,.18,.5,.5,.5);
   g.addColorStop(0,'#091a23');g.addColorStop(.7,'#16212a98');g.addColorStop(1,'#20263300');
   p.fillStyle=g;p.fillRect(0,0,1,1);
  },.66));
  for(const x of bays){
   block(inside,x,2.65,-2.95,1.95,.16,.29,'#3b5556');
   block(inside,x,2.62,-2.792,1.72,.079,.047,'#ffe9a8',0,true);
  }
  for(const side of [-1,1])for(const z of [-2.27,2.71]){
   block(marker,side*1.382,.036,z,.095,.044,.76,'#ffc549',0,true);
   block(marker,side*1.092,.036,z+Math.sign(z)*.348,.67,.044,.1,'#ffc549',0,true);
  }
  block(marker,0,.058,3.54,1.48,.10,.46,'#184850');
  for(const s of [-1,1])block(marker,s*.158,.12,3.54,.399,.037,.106,'#ffda56',-s*.52,true);
  for(const {host,shape,items,glow} of batch.values()){
   const mesh=new T.InstancedMesh(shapes[shape],glow?lit:matte,items.length);
   items.forEach(([m,k],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,k)});
   mesh.receiveShadow=!glow;mesh.castShadow=!glow&&shape!=='block';
   host.add(mesh);
  }
  const light=new T.PointLight('#ffce8c',0,6.2,1.7);root.add(light);
  function sync(plan,selected,out,dark){
   const active=plan.find(car=>car.id===selected);
   inside.visible=!out;outside.visible=out;
   if(optionalPad)optionalPad.visible=plan.some(car=>car.slot===1);
   marker.visible=!!active&&(!out||level===5);
   if(active)marker.position.set(bays[active.slot],0,out?1.99:0);
   pads.forEach((pad,i)=>pad.visible=(!out||level===5)&&plan.some(car=>car.slot===i));
   const facade=out&&level<5;
   light.position.set(marker.visible?marker.position.x:0,3.05,facade?5.36:1);
   light.intensity=facade?(dark?17:0):dark?14:3;
  }
  function size(w,h,night){
   const key=[w,h,night].join('/');
   if(stamp!==key){panorama(backdrop,w,h,night);stamp=key;}
  }
  return {sync,size};
 }
 return {build};
})();
