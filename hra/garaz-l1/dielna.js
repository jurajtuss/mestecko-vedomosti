"use strict";
// Distant scenery painted once per viewport. The workshop, roundabout, trees and cars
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
  const ridge=Math.min(.215*h,.37*w+24),unit=Math.min(w,ridge*3.1)/380;
  const sun=.73*w;
  rect(0,0,w,h,night?gradient(0,ridge,'#122543','#405d88','#d68c71'):gradient(0,ridge,'#76c4ea','#c2eeef','#fff0ca'));
  if(night)for(let i=0;i<120;i++)oval(r()*w,r()*ridge,.28+r()*.8,.68,'#fff9d8bd');
  const halo=c.createRadialGradient(sun,.38*ridge,0,sun,.38*ridge,ridge*.6);
  halo.addColorStop(0,color('#fffad9','#fff1bb85'));halo.addColorStop(1,'#ffeeaf00');
  rect(0,0,w,ridge,halo);oval(sun,.38*ridge,ridge*.111,ridge*.111,color('#fffbe2','#fff8d8'));
  for(let i=0;i<14;i++){
   const x=r()*w,y=(.14+r()*.49)*ridge,a=unit*(14+r()*31);
   for(let j=0;j<7;j++)oval(x+r()*a*1.6,y-a*r()*.18,a*(.2+.65*r()),a*(.06+r()*.14),color('#fffaf05c','#c3c0e41c'));
  }
  // The rocky hills behind the western bend of the track.
  const span=Math.max(380,144*w/(1.32*ridge));
  c.save();c.scale(w/span,ridge/144);
  function peak(x,y,k,back){
   c.save();c.translate(x,y);c.scale(k,k);
   const rock=back?color('#87aba7','#43557b'):color('#658a83','#2d4466');
   const face=back?color('#aec9bc','#626689'):color('#cbac80','#635c72');
   const warm=back?color('#dedac2','#84809c'):color('#ffe2a6','#a88581');
   poly(rock,-121,102,-71,62,-60,43,-39,33,-29,18,-23,19,-7,4,0,0,16,12,22,12,36,33,49,41,63,64,100,103);
   poly(face,0,0,16,12,22,12,36,33,49,41,63,64,98,102,12,86,24,71,7,57,9,40,-7,53,4,22,-1,18);
   poly(warm,0,0,16,12,22,12,36,33,23,26,38,53,13,23,17,36,5,17);
   poly(face,-60,43,-39,33,-29,18,-21,20,-28,31,-31,47,-48,66,-40,40);
   poly(warm,-29,18,-22,19,-27,34,-32,37);
   poly(rock,34,32,49,41,63,64,47,51,46,57);
   poly(color('#fff4d7','#afabc1'),-23,19,-7,4,0,0,16,12,10,10,12,15,1,7,-4,11,-4,8,-14,19,-14,14);
   c.restore();
  }
  for(let x=390;x<span+100;x+=132){
   peak(x,55+r()*24,1.08,true);peak(x-51,68+r()*34,1,false);
  }
  peak(95,46,.99,true);peak(216,74,.86,true);peak(310,88,.78,true);
  peak(40,76,.84,false);peak(145,59,1,false);peak(76,110,.65,false);
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(0,198);
   for(let x=0;x<=span+2;x+=2){
    c.lineTo(x,122+i*13+9*Math.sin(x*.022+i*2)+6*Math.sin(x*.052-i)+3*r());
   }
   c.lineTo(span,198);c.fillStyle=(night?['#2b4860','#2b4952','#2b4843']:['#688e66','#88a24c','#bdc95f'])[i];c.fill();
  }
  rect(0,165,span,1450,night?gradient(165,300,'#2b4843','#253b38'):gradient(165,300,'#bdc95f','#92b149'));
  function tree(x,y,k){
   c.save();c.translate(x,y);c.scale(k,k);
   oval(-3,0,10,2,'#18272940');rect(-1.2,-11,2.4,11,color('#805c35','#322e34'));
   oval(0,-12,11,7,color('#305b3b','#1d333e'));oval(-5,-15,6,6,color('#51833d','#234443'));
   oval(4,-16,8,7,color('#79993b','#2d5449'));oval(7,-18,4,4,color('#b5c94b','#41644b'));
   c.restore();
  }
  for(let i=0;i<span*.31;i++){
   const x=r()*span;
   tree(x,157+7*Math.sin(x/22)+r()*11,.23+r()*.36);
  }
  // Art Deco towers at the city end of the approach.
  c.save();c.translate(span-380,0);
  for(const [x,a,b] of [[351,33,112],[327,18,76],[302,21,59],[367,21,60],[281,16,42]]){
   const y=180-b,wall=color('#e09e60','#485171'),edge=color('#ffe0a2','#807081');
   for(let j=0;j<3;j++){
    const dx=j*3;rect(x+dx,y-6*j,a-2*dx,6+j*2,edge);
   }
   rect(x+a*.5,y-23,1,14,wall);
   rect(x,y,a,b,wall);rect(x+.66*a,y,.34*a,b,color('#976748','#343b54'));
   for(let j=0;j<a-3;j+=5){
    rect(x+j,y,1.5,b,edge);
    for(let i=5;i<b;i+=8)rect(x+j+1.6,y+i,3,5,night&&r()>.35?'#ffd477':'#3e5b68');
   }
   rect(x-1,y,a+2,3,edge);rect(x-1,y+b*.6,a+2,2,edge);
  }
  c.restore();
  for(let i=0;i<span*1.4;i++)oval(r()*span,161+r()*176,.7+1.6*r(),.65,color(i%2?'#ffeb855c':'#37672e46','#81964d33'));
  // Only a glimpse of the neighbouring circuit. The pit apron stays left of the garage.
  c.beginPath();c.moveTo(-14,180);
  c.bezierCurveTo(32,152,152,167,154,187);
  c.bezierCurveTo(158,207,70,201,60,220);
  c.bezierCurveTo(49,240,157,243,108,264);
  c.bezierCurveTo(52,284,24,237,-21,244);
  for(const [b,col,dash] of [[22,color('#889349','#293f40'),[]],[17,'#f5e5bb',[]],[17,'#d24731',[10,10]],[12,color('#525b60','#313546'),[]]]){
   c.lineWidth=b;c.strokeStyle=col;c.setLineDash(dash);c.stroke();
  }
  c.setLineDash([]);
  for(let i=0;i<3;i++){
   const x=6+23*i;
   rect(x,190,20,11,color('#ffe0b0','#626276'));rect(x+2,193,16,8,color('#395965','#cc9460'));
   poly(i===1?'#e7e2bb':'#c9422b',x-3,191,x+10,181,x+23,191);
   rect(x+10,174,1,8,'#5b402e');poly('#d43626',x+11,174,x+19,176,x+11,179);
  }
  for(let i=0;i<span*.083;i++)tree(177+r()*(span-175),179+r()*26,.5+.55*r());
  for(let i=0;i<span*.14;i++){
   const x=r()*span,y=231+18*Math.sin(i)+r()*60;
   tree(x,x<136?Math.max(y,279+19*r()):y,.64+.92*r());
  }
  c.restore();
 }
 function build(T,scene,view,level,bays){
  const backdrop=document.createElement('canvas');backdrop.className='hills';backdrop.setAttribute('aria-hidden','true');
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
  function forecourt(host,w,front){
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
  // Continuous land under the garage and the roundabout in front of its doors.
  // All paving and kerbs share the 3D camera, including both extreme angles.
  block(root,0,-.725,34,136,1.15,79,'#82a147');
  block(root,0,-.108,5.61,120,.066,1.25,'#d7bc91');
  for(let i=-34;i<=34;i++)block(root,i*1.12,-.092,6.11,1.103,.094,.28,i%2?'#e1c393':'#f1d7ad');
  const centre=12.62;
  const meadow=[[-15.1,24.6],[-10.8,26.8],[10.5,25.3],[15.2,28.2],[-24,32.6],[23,31.8],
   [-16.7,34.8],[1.6,34.6],[-2.8,37.3],[6.3,36.8],[18.9,39.3],[-32,40.5],
   [9.6,45.6],[-7.6,48],[-2.1,46.1],[-29,48.2],[32.5,46.4],[-41.5,51],[1.7,55.8]];
  plane(root,104,96,0,-.14,42.5,(p,w,h)=>{
   p.translate(w/2,centre+5.5);
   p.fillStyle='#82a147';p.fillRect(-w/2,-centre-5.5,w,h);
   const rnd=rng(5212);
   for(let i=0;i<11900;i++){
    p.fillStyle=i%2?'#54793831':'#ffdf6930';p.beginPath();
    p.ellipse((rnd()-.5)*w,rnd()*h-centre-5.5,.075+.31*rnd(),.06+.13*rnd(),0,0,2*pi);p.fill();
   }
   function line(points,st,width,dash=[]){
    p.setLineDash(dash);p.strokeStyle=st;p.lineWidth=width;p.beginPath();
    for(let i=0;i<points.length;i+=2)p.lineTo(points[i],points[i+1]);
    p.stroke();p.setLineDash([]);
   }
   function disc(radius,fill){
    p.fillStyle=fill;p.beginPath();p.arc(0,0,radius,0,2*pi);p.fill();
   }
   // Roads towards the centre and the track. The exit through the meadow
   // curves towards the residential quarter, like the approach on the map.
   const cross=[-53,0,53,0],exit=[0,0,0,6,-3.6,15,-9,24,-22,46,-46,80];
   p.lineJoin='round';
   for(const [color,r,d] of [['#b39a79',7.72,7.35],['#eed5b2',7.59,7.1],['#a78e70',6.77,5.48],['#ffedcb',6.63,5.24],['#69767d',6.41,4.87]]){
    disc(r,color);
    line(cross,color,d);line(exit,color,d);
   }
   for(const s of [-1,1])line([s*6,0,s*53,0],'#fff4cf',.12,[1.34,1.25]);
   line([0,5.9,-3.6,15,-9,24,-22,46,-46,80],'#fff4cf',.12,[1.34,1.25]);
   disc(3.84,'#554f47');disc(3.74,'#f3d9ae');disc(3.42,'#bd956c');disc(3.34,'#e2ba82');
   for(let n=0;n<40;n++){
    p.rotate(pi/20);line([0,2.25,0,3.39],'#ba916a',.046);
    if(!(n%2))line([0,.31,0,2.2],'#ba916a',.037);
   }
   for(const rad of [2.26,1.65,.43]){
    p.strokeStyle='#bc8f5d';p.lineWidth=.066;p.beginPath();p.arc(0,0,rad,0,2*pi);p.stroke();
   }
   for(let i=0;i<8;i++){
    p.rotate(pi/4);p.fillStyle=i%2?'#fff1c4':'#c48f55';p.beginPath();
    p.moveTo(-.32,.42);p.lineTo(0,i%2?1.52:2.08);p.lineTo(.32,.42);p.fill();
   }
   disc(.42,'#fff1c4');
   // Contact shade beneath the trees in the foreground.
   for(const [x,z] of meadow){
    p.fillStyle='#25371248';p.beginPath();p.ellipse(x-.48,z-centre-.92,2.1,1.55,-.33,0,2*pi);p.fill();
   }
  });
  const garden=rng(423);
  for(const [x,z] of meadow){
   add(root,'pot',x,.89,z,.164,2.1,.164,'#795338');
   for(let j=0;j<6;j++){
    const a=pi*j/3;
    leaf(root,x+.87*Math.cos(a),1.96+garden()*.52,z+.85*Math.sin(a),1.22,.84,1.08,j%2?'#659343':'#397345');
   }
   leaf(root,x+.16,2.96,z,1.56,.84,1.48,'#8eac45');
   for(let j=0;j<7;j++){
    const u=x+garden()*2.9-1.45,v=z+garden()*.81;
    leaf(root,u,.18,v,.45,.48,.46,'#59863e');
    leaf(root,u,.56,v,.157,.15,.15,j%2?'#ffe695':'#ff748b');
   }
  }
  for(const s of [-1,1]){
   for(let i=0;i<24;i++){
    const x=s*(4.4+i*.85),z=centre+Math.max(4.29,Math.sqrt(Math.max(0,8.35**2-x*x)));
    leaf(root,x,.195,z,.57,.45,.53,i%2?'#608539':'#7d9e4e');
    for(let j=0;j<4;j++)leaf(root,x+garden()-.5,.49+garden()*.18,z+garden()*.52-.26,.11,.11,.093,j%2?'#ed5349':'#ffb853');
   }
   for(let i=0;i<18;i++){
    const z=centre+7+i*.93,x=-.44*(z-centre-6)+s*(4.7+garden()*.8);
    leaf(root,x,.15,z,.76,.35+garden()*.31,.81,i%3?'#5e8837':'#9ba63e');
    for(let j=0;j<4;j++)leaf(root,x+garden()-.5,.45+garden()*.16,z+garden()*.7-.35,.15,.13,.14,j%2?'#ff8b89':'#fff0ad');
   }
  }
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
  forecourt(inside,half+.96,4.98);forecourt(outside,half+1.49,6.58);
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
   const c=document.createElement('canvas');c.width=Math.min(1280,Math.round(96*w));c.height=Math.min(1280,Math.round(96*h));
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
