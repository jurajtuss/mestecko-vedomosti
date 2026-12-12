// The map's north points towards -Z. Everything here is outside the fence.
// The circuit and its islands of planting keep their own scale and random seed.
export function mainland({T,group,garage,night,box,shape,v,beam,shade,grass}){
  let seed=3129;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const pi=Math.PI,{sin,cos}=Math;
  const stone='#ffdfab',cream='#fff0c9',ochre='#d69750',teal='#2a5960',green='#55805d',wood='#845332';
  const leaf=(x,y,z,a,b,c,k)=>shape('leaf',v(x,y,z),[a,b,c],k,rand()*pi);
  let onRoad=()=>false;
  function grove(x,z,h,y=0,slim=false){
    if(y===0 && onRoad(x,z))return;
    if(y===0)shade(v(x,0,z),h*1.14,h*.69);
    box(v(x,y+h*.29,z),h*.066,h*.62,h*.066,wood);
    const k=pick(['#728e3b','#629246','#7c9a40','#88a446']);
    if(slim){
      leaf(x,y+h*.52,z,h*.139,h*.52,h*.14,'#285947');
      leaf(x+.07,y+h*.69,z-.12,h*.116,h*.42,h*.123,k);
    }else{
      leaf(x,y+h*.72,z,h*.53,h*.36,h*.5,'#38643d');
      for(const d of [-1,1]){
        leaf(x+d*h*.19,y+h*(.87+.05*d),z,h*.37,h*.28,h*.4,k);
        leaf(x+d*h*.19,y+h*(.98+.05*d),z-.07*h,h*.25,h*.18,h*.31,'#afba50');
      }
    }
  }
  function flowers(x,z,r){
    if(onRoad(x,z))return;
    leaf(x,.29*r,z,r,.74*r,.85*r,'#5e852c');
    const k=pick(['#f76760','#ffd13c','#fff0b5','#ed6c88']);
    for(let i=0;i<5;i++)leaf(x+(.65-rand()*1.3)*r,(.74+rand()*.32)*r,z+(.52-rand())*r,.24*r,.21*r,.25*r,k);
  }

  // Two overlapping ridges. The low apron sinks below the grass at its toe.
  // Shared vertices give the slopes continuous light up to the rocky outcrops.
  const blend=n=>Math.min(1,Math.max(0,n));
  function relief(x,d){
    const t=blend(d/21);
    const rolling=5+3*sin(x*.112+d*.093)+1.2*sin(x*.29-d*.117)+.63*cos(x*.43+d*.23);
    const peaks=Math.max(0,39-.75*Math.abs(x-12)-.68*Math.abs(d-68),
      28-.69*Math.abs(x+35)-.56*Math.abs(d-57),34-.65*Math.abs(x-69)-.66*Math.abs(d-90),
      19-.41*Math.abs(x-124)-.5*Math.abs(d-55));
    return -.53+t*(rolling+peaks*(.93+.055*sin(x*.57+d*.33)))+blend(d/90)*5;
  }
  const toe=x=>-43-2.7*sin(x*.065)+Math.max(-x-26,0)*.32;
  const pts=[],uv=[],colors=[],faces=[];
  for(let j=0;j<=34;j++)for(let i=0;i<=64;i++){
    const x=-60+4*i+(i>0&&i<64?(rand()-.5)*2.5:0),d=j*4+(j?(rand()-.5)*2.3:0);
    const y=relief(x,d),z=toe(x)-d;
    pts.push(x,y,z);uv.push(x/19,z/19);
    const tint=new T.Color('#fffbdf').lerp(new T.Color('#6eaa9b'),blend((y-1)/22));
    colors.push(...tint.multiplyScalar(.84+.19*rand()).toArray());
    if(i&&j){
      const k=j*65+i;
      faces.push(k-66,k-65,k,k-66,k,k-1);
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [['position',pts,3],['uv',uv,2],['color',colors,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setIndex(faces);g.computeVertexNormals();
  const ridge=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:grass,side:T.DoubleSide}));
  ridge.name='Severné svahy';group.add(ridge);
  for(const [x,d,h] of [[-45,53,16],[-16,32,8],[12,64,21],[59,77,19],[91,47,10],[113,32,6]]){
    for(let j=-4;j<=4;j++){
      const a=x+j*2.52,b=d+rand()*5,e=relief(a,b),r=h*(1-Math.abs(j)*.12);
      shape('clump',v(a,e-r*.26,toe(a)-b),[4+rand()*3,r,5+rand()*3],pick(['#ba9867','#cdb283','#d8bc84','#968669']),j*.51,.21,j*.055);
      if(e+r>45)shape('clump',v(a,e+r*.44,toe(a)-b),[4.9,r*.33,5.1],'#fff4d7',j*.51,.21,j*.055);
    }
  }
  for(let i=0;i<116;i++){
    const x=-55+rand()*193,d=9+rand()*32;
    grove(x,toe(x)-d,2.4+rand()*4.6,relief(x,d)-.94,rand()>.42);
  }
  for(let i=0;i<32;i++){
    const x=-53+rand()*115;
    grove(x,toe(x)+.4+rand()*2.2,2.5+rand()*4,0,i%5===0);
  }
  // The southern lane leads to the first residential plots across the meadow.
  for(let i=0;i<25;i++){
    const x=33+i*6.7,z=136+sin(i*.46)*8;
    leaf(x,0,z,12,6+rand()*8,14,'#7c9843');
    grove(x,z-13,5+rand()*4);
  }

  // Draw only the surface markings into a single high-resolution ground plane.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1536;
  const c=canvas.getContext('2d');c.scale(8,8);c.translate(16,65);
  c.lineCap=c.lineJoin='round';
  function stroke(path,w,k){c.lineWidth=w;c.strokeStyle=k;c.stroke(path);}
  const lanes=new Path2D('M 104 25 C 129 25 134 16 127 -6 S 109 -31 74 -33 M 123 22 C 148 28 156 24 165 26 C 175 33 170 63 129 74 M 104 25 C 102 53 130 50 129 74 S 82 92 43 90 C 25 89 26 69 44 66 S 102 65 119 56');
  const approach=new Path2D('M 104 25 C 85 25 75 44 55 44 S 22 47 17 35');
  function street(path,width){
    for(const [dx,k] of [[2.6,'#a08756'],[2.2,'#edd3a1'],[.7,'#fff3cf'],[0,'#939387']])stroke(path,width+dx,k);
  }
  street(lanes,5.1);street(approach,3.8);

  function disk(x,z,r,k){c.fillStyle=k;c.beginPath();c.arc(x,z,r,0,2*pi);c.fill();}
  const cx=104,cz=25;
  if(garage){
    c.fillStyle='#edd8b3';c.fillRect(91,1,27,15);
    c.fillStyle='#a5a498';c.fillRect(100,9,8,11);
    for(let i=0;i<10;i++){c.fillStyle='#dfc393';c.fillRect(93+i*2.7,1,.08,9);}
  }
  for(const [r,k] of [[11.7,'#ad9769'],[11.36,stone],[10.5,cream],[10,'#929382']])disk(cx,cz,r,k);
  for(const [path,w] of [[lanes,5.1],[approach,3.8]])stroke(path,w,'#929382');
  c.setLineDash([1.55,2.4]);stroke(lanes,.115,'#fff2c6');c.setLineDash([]);
  for(const [r,k] of [[6.5,cream],[6,'#daa957'],[5.7,'#fbd99a'],[4.85,'#d7a250'],[4.63,'#f2cd84']])disk(cx,cz,r,k);
  c.save();c.translate(cx,cz);c.fillStyle='#fff4cc';
  for(let i=0;i<8;i++){
    c.rotate(pi/4);c.beginPath();c.ellipse(2,0,1.97,.55,0,0,2*pi);c.fill();
  }
  c.restore();disk(cx,cz,.85,'#d7a155');
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const roads=new T.Mesh(new T.PlaneGeometry(192,192),new T.MeshLambertMaterial({map:tex,alphaTest:.4}));
  roads.rotation.x=-pi/2;roads.position.set(80,-.012,31);roads.name='Cesta a kruhový objazd';group.add(roads);

  // The garage is a distance model. Its entrance faces the roundabout and
  // its long side faces the approaching cars on the eastern bend.
  function pane(x,y,z,w,h,angle,lit){
    const color=new T.Color(teal).lerp(new T.Color(lit?'#ffcd72':'#18314e'),night);
    shape('lit',v(x,y,z),[w,h,1],color,angle);
  }
  // The paths and the planting mask share metre coordinates. Keep the
  // canopy bases off the kerbs, including the ring around the rose.
  c.resetTransform();
  onRoad=(x,z)=>{
    if(Math.hypot(cx-x,cz-z)<12.65)return true;
    c.lineWidth=9.6;
    if(c.isPointInStroke(lanes,x,z))return true;
    c.lineWidth=8.3;
    return c.isPointInStroke(approach,x,z);
  };
  function depot(){
    const x=106,z=-4,n=Math.min(3,garage),angle=-.41;
    const w=12+3*n,d=13,h=6+.32*garage;
    const wall=garage===1?'#e7b679':'#ebc585';
    const local=(a,y,b)=>v(x+cos(angle)*a+sin(angle)*b,y,z-sin(angle)*a+cos(angle)*b);
    const block=(a,y,b,s,t,u,k)=>box(local(a,y,b),s,t,u,k,angle);
    shade(v(x,0,z),w*1.77,d*2.35);
    block(0,h/2,0,w,h,d,wall);
    for(const [y,t,k] of [[.38,.8,'#b17f53'],[1,.16,stone],[h-.53,.31,ochre],[h,.39,cream]])
      block(0,y,0,w+.44,t,d+.42,k);
    for(let j=0;j<7;j++){
      block(0,h+.3+j*.43,0,w+1-j*.97,.48,d+1-j*1.6,j%2?'#638352':'#507454');
      block(0,h+.11+j*.43,0,w+1.07-j*.97,.11,d+1.08-j*1.6,'#a6a550');
    }
    block(0,h+3.36,0,w*.51,.95,2.88,teal);
    block(0,h+3.97,0,w*.57,.28,3.32,green);
    for(let i=-2;i<=2;i++)block(i*w*.1,h+3.41,1.48,.13,.86,.12,stone);
    for(let j=0;j<n;j++){
      const a=(j-(n-1)/2)*5.75;
      block(a,2.22,6.53,4.59,4.4,.15,teal);
      for(let k=0;k<8;k++)block(a,.3+k*.48,6.64,4.41,.054,.06,'#598989');
      block(a,3.07,6.69,4.12,.84,.05,'#b8ddc8');
      for(const side of [-1,1])block(a+side*2.43,2.25,6.73,.45,4.5,.51,cream);
      for(let i=0;i<12;i++){
        const point=k=>local(a+2.42*cos(k*pi/12),4.4+1.67*sin(k*pi/12),6.71);
        beam(point(i),point(i+1),.47,.42,cream);
      }
    }
    for(const side of [-1,1]){
      const a=side*w/2;
      for(let j=-2;j<=2;j++){
        const b=j*2.49,p=local(a+side*.12,3.32,b);
        block(a,3.32,b,.18,3.44,1.9,cream);
        pane(p.x,p.y,p.z,1.52,3.1,angle+side*pi/2,j!==1);
        block(a,3.82,b,.32,.11,1.77,stone);
        block(a,3.32,b,.32,3.1,.09,stone);
        block(a,1.65,b,.46,.25,2.1,ochre);
        block(a,5.06,b,.53,.26,2.01,cream);
        block(a,5.31,b,.32,.23,1.64,green);
      }
      for(const end of [-1,1])block(a,h/2,end*6.33,.75,h,.75,stone);
      const tree=local(a+side*1.2,0,6.9);
      grove(tree.x,tree.z,6.3,0,true);
      for(let k=0;k<5;k++){
        const p=local(a-1.6+.81*k,0,8.37);flowers(p.x,p.z,.81);
      }
    }
    // A winged wheel over the western windows identifies the workshop
    // from the course even when only the side of the building is in view.
    const a=-w/2,y=h-.76;
    for(let i=0;i<3;i++)block(a-.28,y+.16-i*.31,0,.37,.22,8-i*1.5,i===1?cream:teal);
    for(const [depth,r,k] of [[.54,1.23,cream],[.64,1.04,teal],[.72,.72,ochre],[.78,.52,teal],[.82,.22,cream]])
      shape('tube',local(a-depth,y,0),[r,.14,r],k,angle,0,pi/2);
    for(let i=0;i<3;i++){
      const point=s=>local(a-.87,y+s*.62*cos(i*pi/3),s*.62*sin(i*pi/3));
      beam(point(-1),point(1),.09,.1,stone);
    }
    for(let i=-5;i<=5;i++){
      const p=local(a-.68,0,i*1.05);flowers(p.x,p.z,.93);
    }
  }
  if(garage)depot();

  // Art Deco towers at the foot of the hills. Lighted windows use a shared
  // unlit material, so the night scene needs no additional point lights.
  function tower(x,z,w,h,wall){
    h*=.78;
    const step=h/9;
    box(v(x,h/2,z),w,h,w,wall);
    for(let i=0;i<3;i++){
      const size=w*(1.09-.25*i);
      box(v(x,h+step*.52*i,z),size,step*.54,size,i===0?stone:wall);
      box(v(x,h+step*(.52*i+.23),z),size+.45,.41,size+.45,cream);
    }
    box(v(x,h+step*1.72,z),.34,step*1.18,.34,ochre);
    for(let y=2.6;y<h-1;y+=3.8)box(v(x,y-1.47,z),w+.59,.33,w+.59,wall);
    for(const f of [.17,.62,.9])box(v(x,h*f,z),w+.68,.48,w+.68,stone);
    for(const [dx,dz] of [[-1,0],[0,1],[0,-1]]){
      for(let i=-2;i<=2;i++){
        const u=i*w*.19;
        const a=x+dx*(w*.5+.03)+dz*u,b=z+dz*(w*.5+.03)-dx*u;
        box(v(a,h*.53,b),dx?.41:w*.123,h*.89,dx?w*.123:.41,'#496677');
        for(let y=2.6;y<h-1;y+=3.8)
          if(rand()>.26 && night>.08)pane(a+dx*.27,y,b+dz*.27,w*.11,1.87,Math.atan2(dx,dz),true);
      }
    }
  }
  for(const [x,z,w,h,k] of [[151,-31,11,22,stone],[164,-19,14,39,'#e3a571'],[146,-7,11,26,stone],[182,-2,18,53,'#bf865c'],[169,9,12,31,stone],[151,10,9,20,'#d59361'],[171,32,12,28,stone],[185,48,13,39,'#c38b65'],[160,64,10,15,'#deb880']])
    tower(x+11,z,w,h,k);

  function cottage(x,z,r,k){
    const h=4.2*r,w=6*r,d=5*r;
    shade(v(x,0,z),w*1.85,d*2.45);
    box(v(x,h/2,z),w,h,d,k);
    for(const side of [-1,1]){
      box(v(x+side*w*.25,h+.6*r,z),w*.61,.32*r,d+.8*r,'#b8462a',0,0,-side*.41);
      for(const i of [-1,1])pane(x+i*w*.28,h*.57,z+side*(d/2+.03),1.01*r,1.55*r,side<0?pi:0,i===1);
    }
    box(v(x,h+.37*r,z),w*.56,.86*r,d,'#ffe7a9');
    box(v(x,h*.31,z-d*.5),1.07*r,h*.62,.19,teal);
    box(v(x+w*.28,h+1.49*r,z),.73*r,2*r,.73*r,stone);
  }
  for(const [x,z] of [[42,78],[55,77],[68,78],[81,78],[94,76],[108,76],[49,102],[65,104],[83,101],[98,104],[115,102],[142,82]]){
    cottage(x,z,.92+rand()*.46,pick([stone,cream,'#efa477','#8cc3aa']));grove(x-5.3,z-1,5.2);
  }
  for(const [x,z] of [[69,27],[82,18],[88,10],[89,-16],[96,-19],[120,-18],[122,-5],[137,-14],[141,16],[123,35],[114,41],[71,51],[51,51],[30,55],[14,52],[36,61],[60,59],[94,54],[114,87],[138,62]]){
    grove(x,z,3.8+rand()*2.8);
    grove(x+2.34,z-1.46,4+rand()*3,0,true);
  }
  for(let i=0;i<27;i++){
    const x=-48+i*4.09;
    flowers(x,toe(x)+4.8+sin(x*.36),.71+rand()*.56);
  }
  for(let i=0;i<16;i++)flowers(22+i*2.81,39.1+sin(i*.31),.72+rand()*.5);
  for(let i=0;i<13;i++)grove(143+sin(i*.74)*3,-32+7*i,4+rand()*3,0,i%3===0);
  for(let i=0;i<7;i++)grove(72+i*3.6,42+rand()*2.2,2.7+rand()*1.8);
  for(let i=0;i<15;i++)flowers(85+i*1.35,39.7-.18*i,.67+rand()*.45);
  for(const [x,z] of [[74,-33],[17,35]]){
    const p=v(x,0,z);shade(p,9,6);
    box(v(x,1.4,z),5.65,2.8,3.1,stone);
    box(v(x,1.66,z),5.72,1.52,3.17,teal);
    for(let i=-3;i<=3;i++)box(v(x+i*.9,2.91,z),.91,.54,4.11,i%2?cream:'#c55139');
    box(v(x,3.34,z),6.64,.42,4.24,'#ad4830');
  }
}
