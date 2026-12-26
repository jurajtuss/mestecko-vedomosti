// The map's north points towards -Z. Everything here is outside the fence.
// The circuit and its islands of planting keep their own scale and random seed.
export function mainland({T,group,garage,night,season='leto',box,shape,v,beam,shade,grass}){
  let seed=3129;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const pi=Math.PI,{sin,cos}=Math;
  const sKey=season==='jar'||season==='jesen'||season==='zima'?season:'leto';
  const isWinter=sKey==='zima',isAutumn=sKey==='jesen',isSpring=sKey==='jar';
  const pickS=(jar,leto,jesen,zima)=>isWinter?zima:isAutumn?jesen:isSpring?jar:leto;

  const stone='#ffdfab',cream='#fff0c9',ochre='#d69750',teal='#2a5960',wood='#845332';
  const leaf=(x,y,z,a,b,c,k)=>shape('leaf',v(x,y,z),[a,b,c],k,rand()*pi);
  let onRoad=()=>false;

  const groveMid=pickS(
    ['#68a244','#599a48','#7db24a','#8ec052'],
    ['#728e3b','#629246','#7c9a40','#88a446'],
    ['#b5732a','#c98830','#9c5c26','#d9a03b'],
    ['#4a6861','#58786e','#3f5b56','#647f78']
  );
  const groveDark=pickS('#2c613f','#38643d','#6e4226','#2c4542');
  const groveHi=pickS('#a8d158','#afba50','#e6b244','#e8eff6');
  const slimDark=pickS('#235c47','#285947','#545c34','#2d4745');

  function grove(x,z,h,y=0,slim=false){
    if(y===0 && onRoad(x,z))return;
    if(y===0)shade(v(x,0,z),h*1.14,h*.69);
    box(v(x,y+h*.29,z),h*.066,h*.62,h*.066,wood);
    const k=pick(groveMid);
    if(slim){
      leaf(x,y+h*.52,z,h*.139,h*.52,h*.14,slimDark);
      leaf(x+.07,y+h*.69,z-.12,h*.116,h*.42,h*.123,k);
      if(isWinter)leaf(x,y+h*.96,z,h*.10,h*.14,h*.10,'#edf4fa');
    }else{
      leaf(x,y+h*.72,z,h*.53,h*.36,h*.5,groveDark);
      for(const d of [-1,1]){
        leaf(x+d*h*.19,y+h*(.87+.05*d),z,h*.37,h*.28,h*.4,k);
        leaf(x+d*h*.19,y+h*(.98+.05*d),z-.07*h,h*.25,h*.18,h*.31,groveHi);
      }
      if(isSpring&&rand()>.65)leaf(x,y+h*1.04,z,h*.24,h*.16,h*.24,'#f5b6cb');
    }
  }
  function flowers(x,z,r){
    if(isWinter||onRoad(x,z))return;
    leaf(x,.29*r,z,r,.74*r,.85*r,isAutumn?'#8f6e34':'#5e852c');
    const k=pick(isSpring?['#ff9eb8','#ffe878','#fff5d6','#ff6d80']:isAutumn?['#e68b38','#f5c14d','#c95432']:['#f76760','#ffd13c','#fff0b5','#ed6c88']);
    for(let i=0;i<5;i++)leaf(x+(.65-rand()*1.3)*r,(.74+rand()*.32)*r,z+(.52-rand())*r,.24*r,.21*r,.25*r,k);
  }

  // Two overlapping ridges. The low apron sinks below the grass at its toe.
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
  const lowTint=new T.Color(pickS('#eefad8','#fffbdf','#fae6be','#eef4fa'));
  const highTint=new T.Color(pickS('#68a993','#6eaa9b','#9a8a68','#b8cce0'));
  for(let j=0;j<=34;j++)for(let i=0;i<=64;i++){
    const x=-60+4*i+(i>0&&i<64?(rand()-.5)*2.5:0),d=j*4+(j?(rand()-.5)*2.3:0);
    const y=relief(x,d),z=toe(x)-d;
    pts.push(x,y,z);uv.push(x/19,z/19);
    const tint=lowTint.clone().lerp(highTint,blend((y-1)/22));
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
      shape('clump',v(a,e-r*.26,toe(a)-b),[4+rand()*3,r,5+rand()*3],pick(isWinter?['#b6c2cf','#d4dde6','#9aa9b8']:['#ba9867','#cdb283','#d8bc84','#968669']),j*.51,.21,j*.055);
      if(e+r>(isWinter?24:45))shape('clump',v(a,e+r*.44,toe(a)-b),[4.9,r*.33,5.1],isWinter?'#f2f7fc':'#fff4d7',j*.51,.21,j*.055);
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
  for(let i=0;i<25;i++){
    const x=33+i*6.7,z=136+sin(i*.46)*8;
    leaf(x,0,z,12,6+rand()*8,14,pickS('#689e42','#7c9843','#9a7f3c','#cfdbe8'));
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

  function pane(x,y,z,w,h,angle,lit){
    const color=new T.Color(teal).lerp(new T.Color(lit?'#ffcd72':'#18314e'),night);
    shape('lit',v(x,y,z),[w,h,1],color,angle);
  }
  c.resetTransform();
  onRoad=(x,z)=>{
    if(Math.hypot(cx-x,cz-z)<12.65)return true;
    c.lineWidth=9.6;
    if(c.isPointInStroke(lanes,x,z))return true;
    c.lineWidth=8.3;
    return c.isPointInStroke(approach,x,z);
  };

  // Rebuilt distant garage depot matching deployed Etapa 2 GAR_L1–L5 silhouettes.
  function depot(){
    const x=106,z=-4,angle=-.41;
    const local=(a,y,b)=>v(x+cos(angle)*a+sin(angle)*b,y,z-sin(angle)*a+cos(angle)*b);
    const block=(a,y,b,s,t,u,k,rx=0,rz=0)=>box(local(a,y,b),s,t,u,k,angle,rx,rz);
    const w=garage===1?11:garage===2?16:21,d=12;
    shade(v(x,0,z),w*1.65,d*2.1);

    if(garage===1){
      // L1: Rustic timber plank cabin, silver/rust corrugated roof, chimney, open bay
      block(0,2.8,0,w,5.6,d,'#9c683d');
      block(0,1.9,d/2+.1,5.2,3.8,.3,'#4a3221');
      for(const side of [-1,1]){
        block(side*3.2,2.8,d/2+.12,3.6,5.6,.22,'#8b5a32');
        block(side*(w/4+.15),6.6,0,w/2+1.2,.45,d+1.2,side>0?'#9ea7ad':'#b86036',0,-side*.42);
        if(isWinter)block(side*(w/4+.15),6.95,0,w/2+1.1,.25,d+1.1,'#eef4fa',0,-side*.42);
      }
      shape('tube',local(-2.5,8.2,-1.5),[.45,2.2,.45],'#464b52',angle);
    }else if(garage===2){
      // L2: Tuscan red-brick 2-bay garage, terracotta roof, red-and-white striped awning
      block(0,2.8,0,w,5.6,d,'#c2613b');
      block(0,5.9,0,w+.2,1.2,d+.2,'#f2dfba');
      for(const side of [-1,1]){
        block(side*(w/4+.1),7.3,0,w/2+1.2,.45,d+1.2,'#c95c2f',0,-side*.36);
        if(isWinter)block(side*(w/4+.1),7.6,0,w/2+1.1,.22,d+1.1,'#eef4fa',0,-side*.36);
      }
      for(let i=0;i<10;i++)block(-w/2+.8+i*(w-1.6)/9,4.7,d/2+1.1,(w-1.6)/10,.28,2.6,i%2?'#faf3e3':'#d63b2c',.35);
      for(const bx of [-3.6,3.6])block(bx,2.0,d/2+.12,4.4,4.0,.25,'#423125');
      block(4.5,8.4,-1,1.2,2.1,1.2,'#f0ddb6');
    }else if(garage===3){
      // L3: Sandstone workshop with stepped turquoise parapet gable & terracotta eave
      block(0,3.2,0,w,6.4,d,'#ecd8b2');
      block(0,6.8,d/2-.3,w+.4,1.1,.7,'#eedbb7');
      block(0,7.5,d/2-.3,w+.7,.35,.9,'#3ca39c');
      block(0,8.2,d/2-.3,9.2,1.4,.8,'#f1e2c5');
      block(0,9.0,d/2-.3,9.6,.35,.9,'#3ca39c');
      shape('tube',local(0,8.9,d/2-.3),[2.4,.7,2.4],'#3ca39c',angle,pi/2);
      if(isWinter)block(0,7.7,0,w+.2,.3,d+.2,'#eef4fa');
      block(0,4.8,d/2+.8,w-.8,.35,1.8,'#c4572c',.35);
      for(const bx of [-6.2,0,6.2]){
        block(bx,2.1,d/2+.12,4.4,4.2,.25,'#3d3328');
        block(bx,4.3,d/2+.18,4.9,.4,.35,'#2e8c87');
      }
    }else if(garage===4){
      // L4: 2-story sandstone villa, terracotta-roofed left tower & dark glass showroom
      block(0,3.0,0,w,6.0,d,'#ebd4a9');
      block(0,6.2,0,w+.6,.4,d+.6,'#dfc292');
      block(-7.0,8.1,-1.0,6.8,3.8,9.0,'#ecd5aa');
      shape('cone',local(-7.0,11.2,-1.0),[5.2,2.8,6.2],isWinter?'#eef4fa':'#c95b2f',angle+pi/4);
      block(3.4,7.8,0,12.8,3.0,8.2,night>.25?'#f5c56b':'#3d5a68');
      block(3.4,9.4,0,13.2,.3,8.6,'#2b3238');
      for(const bx of [-6.2,0,6.2])block(bx,2.1,d/2+.12,4.4,4.2,.25,'#3a3026');
    }else{
      // L5: Sleek curved ivory-and-gold modernist pavilion
      block(0,3.0,0,w,6.0,d,'#f6f0e4');
      block(0,6.2,0,w+1.8,.6,d+1.4,'#f7f2e7');
      block(0,6.35,0,w+2.0,.2,d+1.6,'#dfa942');
      block(0,7.5,0,w+.2,2.0,d-.2,night>.25?'#ffd27a':'#d9c59d');
      block(0,8.8,0,w+1.0,.5,d+.6,'#f7f2e7');
      block(0,8.9,0,w+1.2,.2,d+.8,'#dfa942');
      block(0,9.8,-.4,w-3.2,1.6,d-2.4,night>.25?'#ffd27a':'#e3d1ab');
      block(0,10.7,-.4,w-2.4,.45,d-1.8,isWinter?'#eef4fa':'#f7f2e7');
      for(const bx of [-6.2,0,6.2])block(bx,2.1,d/2+.12,4.5,4.2,.25,night>.25?'#f2ba68':'#3d342b');
    }
    for(const side of [-1,1]){
      const tree=local(side*(w/2+1.8),0,5.2);
      grove(tree.x,tree.z,6.5,0,true);
    }
  }
  if(garage)depot();

  // Mediterranean hillside town replacing ALL 9 Art-Deco skyscrapers!
  function hillVilla(x,z,w,d,h,wallCol,cupola=false){
    shade(v(x,0,z),w*1.7,d*2.0);
    // Stone retaining terrace + main plaster villa body
    box(v(x,0.7,z),w+1.2,1.6,d+1.2,'#d4bd97');
    box(v(x,1.4+h/2,z),w,h,d,wallCol);
    box(v(x,1.4+h,z),w+.6,.45,d+.6,cream);
    // Warm shuttered windows glowing at night
    const rows=Math.max(1,Math.floor(h/3.5));
    for(let r=0;r<rows;r++){
      const wy=2.8+r*3.3;
      for(const dx of [-w*.28,0,w*.28]){
        for(const s of [-1,1]){
          pane(x+dx,wy,z+s*(d/2+.06),1.15,1.65,s<0?pi:0,(r+Math.round(dx))%2===0||rand()>.4);
        }
        pane(x-w/2-.06,wy,z+dx*.6,1.1,1.6,-pi/2,rand()>.35);
      }
    }
    if(cupola){
      // Signature turquoise-domed town chapel / bell tower matching the 2K island
      const ty=1.4+h;
      box(v(x,ty+2.8,z),w*.58,5.6,d*.58,cream);
      box(v(x,ty+5.8,z),w*.64,.45,d*.64,stone);
      shape('ball',v(x,ty+6.2,z),[w*.36,w*.32,d*.36],isWinter?'#dce6f0':'#3ea49d');
      shape('tube',v(x,ty+8.8,z),[.22,1.6,.22],'#dfa942');
      // Adjacent nave terracotta pitched roof
      for(const side of [-1,1]){
        box(v(x+side*w*.26,ty+1.0,z),w*.56,.45,d+1.0,isWinter?'#eef4fa':'#c25831',0,0,-side*.36);
      }
    }else{
      // Pitched terracotta barrel-tile roof
      const ry=1.4+h+.85;
      for(const side of [-1,1]){
        box(v(x+side*w*.26,ry,z),w*.62,.48,d+1.1,isWinter?'#eef4fa':pick(['#c4572c','#b84e28','#cf6634']),0,0,-side*.36);
      }
      box(v(x,ry+.8,z),.45,.55,d+1.15,isWinter?'#f4f8fc':'#a64522');
      box(v(x+w*.24,ry+1.6,z+.3),1.1,2.2,1.1,cream);
    }
    grove(x-w*.72,z+d*.3,6.2+rand()*2.5,0,true);
  }
  const villas=[
    [152,-28,11,9,7.5,'#f3e1bd',false],
    [164,-17,12,10,9.5,'#ecd1a6',false],
    [149,-6,10,8.5,6.8,'#f5e7ca',false],
    [179,-3,13,12,11.5,'#f6e9ce',true],
    [166,11,12,9.5,8.5,'#ebd4ac',false],
    [152,13,9.5,8,6.5,'#e8b891',false],
    [171,31,12,10,8.2,'#f2dfba',false],
    [183,46,13,10,9.8,'#ecd2a8',false],
    [160,62,10,8.5,6.2,'#f0dbb6',false],
  ];
  for(const [vx,vz,vw,vd,vh,col,cup] of villas)hillVilla(vx+10,vz,vw,vd,vh,col,cup);

  function cottage(x,z,r,k){
    const h=4.2*r,w=6*r,d=5*r;
    shade(v(x,0,z),w*1.85,d*2.45);
    box(v(x,h/2,z),w,h,d,k);
    for(const side of [-1,1]){
      box(v(x+side*w*.25,h+.6*r,z),w*.61,.32*r,d+.8*r,isWinter?'#eef4fa':'#b8462a',0,0,-side*.41);
      for(const i of [-1,1])pane(x+i*w*.28,h*.57,z+side*(d/2+.03),1.01*r,1.55*r,side<0?pi:0,i===1);
    }
    box(v(x,h+.37*r,z),w*.56,.86*r,d,'#ffe7a9');
    box(v(x,h*.31,z-d*.5),1.07*r,h*.62,.19,'#3ca39c');
    box(v(x+w*.28,h+1.49*r,z),.73*r,2*r,.73*r,stone);
  }
  for(const [x,z] of [[42,78],[55,77],[68,78],[81,78],[94,76],[108,76],[49,102],[65,104],[83,101],[98,104],[115,102],[142,82]]){
    cottage(x,z,.92+rand()*.46,pick([stone,cream,'#efa477','#f3dec0']));grove(x-5.3,z-1,5.2);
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
    box(v(x,1.66,z),5.72,1.52,3.17,'#3ca39c');
    for(let i=-3;i<=3;i++)box(v(x+i*.9,2.91,z),.91,.54,4.11,i%2?cream:'#c55139');
    box(v(x,3.34,z),6.64,.42,4.24,isWinter?'#eef4fa':'#ad4830');
  }
}
