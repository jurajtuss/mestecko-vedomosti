// The mainland is west (-X), the town road north (-Z), the headland drops to the sea on the east.
export function surroundings(T,scene,pitch,stadium,level,darkness){
  const n=Math.max(0,Math.min(1,Number(darkness)||0));
  const color=(day,night)=>new T.Color(day).lerp(new T.Color(night),n);
  scene.background=color(0xade0f2,0x182b54);
  scene.fog=new T.FogExp2(scene.background,0); // enabled only for the low camera
  const sky=new T.HemisphereLight(color(0xfffaf0,0x94baff),color(0xc7d7df,0x877ea1),1.96-.83*n);
  const sun=new T.DirectionalLight(color(0xfffaf0,0xc0d9ff),2.3-1.42*n);
  sun.position.set(6,17,-11);scene.add(sky,sun);
  if(n>0){
    const flood=new T.SpotLight(0xfff3db,1150*n,58,.93,.43,2);
    flood.position.set(0,24,1);scene.add(flood,flood.target);
  }
  stadium.traverse(o=>{
    if(o.material?.name==='Rast · bledé svetlá'){
      o.material.emissive.set(0xffe6b4);o.material.emissiveIntensity=n*3;
    }
  });
  const grass=[0x47975c,0x348952,0x378c55,0x499b60];
  const nets=[];
  pitch.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    if(m.name.startsWith('Pruh trávy')){
      m.color.set(grass[Number(m.name.slice(-1))]);m.roughness=1;
    }else if(m.name.includes('Teplá biela')){
      m.color.set(0xfffdf0);m.emissive.set(0xfffffa).multiplyScalar(.45);
    }else if(m.name==='Krémová sieť'){
      const pos=o.geometry.attributes.position;
      nets.push({pos,base:pos.array.slice(),direction:Math.sign(pos.getX(0))});
    }
  });
  function net(d=0,z=0,push=0){
    for(const {pos,base,direction} of nets){
      if(d!==0&&direction!==d)continue;
      for(let i=0;i<base.length;i+=3){
        const flex=Math.max(0,Math.abs(base[i])-19)/1.53;
        const radius=(base[i+1]-.85)**2+(base[i+2]-z)**2;
        pos.array[i]=base[i]+push*d*flex*Math.exp(-radius*1.35);
      }
      pos.needsUpdate=true;
    }
  }
  // Decoration has a private seed, independent of questions and the match RNG.
  let seed=593;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const outside=new T.Group(),fans=new T.Group();
  scene.add(outside,fans);
  const batches=new Map(),tmp=new T.Object3D();
  function add(shape,x,y,z,w,h,b,c,rot=0){
    if(!batches.has(shape))batches.set(shape,[]);
    tmp.position.set(x,y,z);tmp.rotation.set(0,rot,0);tmp.scale.set(w,h,b);tmp.updateMatrix();
    batches.get(shape).push([tmp.matrix.clone(),new T.Color(c)]);
  }
  const fan=(x,y,z)=>{
    const shirt=pick([0x1465b0,0xffb835,0xe45337,0x2888ad,0x275163,0xfff0d7,0xf57b49,0x60ab7d]);
    const k=.88+rand()*.19;
    add('fan',x,y+.29*k,z,.234,.32*k,.24,shirt);
    add('fan',x,y+.65*k,z,.18,.19*k,.18,pick([0xdda67b,0x9d6841,0x734131,0xeeb990]));
    add('fan',x,y+.76*k,z,.185,.115,.182,pick([0x382a27,0x743f18,0x332220,0x2b2627,0xe7b45a,shirt]));
  };
  if(level===5){
    // Sample the top of each tread, leaving the access aisles clear.
    const rows=Array.from({length:5},()=>[]);
    stadium.traverse(o=>{
      if(!o.material?.name.startsWith('Rast · červené sedadlá'))return;
      const p=o.geometry.attributes.position,ix=o.geometry.index;
      for(let j=0;j<ix.count;j+=3){
        const a=ix.getX(j),b=ix.getX(j+1),c=ix.getX(j+2);
        const y=p.getY(a),i=Math.round((y-.54)/.86);
        if(!rows[i]||Math.abs(y-p.getY(b))>.002||Math.abs(y-p.getY(c))>.002)continue;
        rows[i].push([p.getX(a),p.getZ(a)],[p.getX(b),p.getZ(b)],[p.getX(c),p.getZ(c)]);
      }
    });
    for(const [i,row] of rows.entries()){
      // Intersect angular rays with the inner and outer lip of each seat ring.
      const bins=new Map();
      for(const [x,z] of row){
        const a=Math.round(Math.atan2(z/16,x/24)*60);
        if(!bins.has(a))bins.set(a,[]);
        bins.get(a).push([x,z]);
      }
      const path=[...bins.keys()].sort((a,b)=>a-b).map(k=>{
        const pts=bins.get(k);
        return [0,1].map(s=>pts.reduce((a,p)=>a+p[s],0)/pts.length);
      });
      let distance=0,j=0;
      for(const [idx,[x,z]] of path.entries()){
        const [u,v]=path[(idx+1)%path.length],length=Math.hypot(u-x,v-z);
        for(;distance<length;distance+=.565,j++){
          const tx=x+(u-x)*distance/length,tz=z+(v-z)*distance/length;
          if(length>5||j%16===0||Math.abs(tz)<.57||Math.abs(tx)<.6||rand()<.055)continue;
          fan(tx,.547+.86*i,tz);
        }
        distance-=length;
      }
    }
  }else if(level===4){
    for(let i=0;i<5;i++)for(let j=-19;j<=19;j++)
      if(j%10&&rand()>.16)fan(j*.586,.37+.386*i,-12.64-i*.81);
  }
  const box=(...a)=>add('box',...a),rock=(...a)=>add('rock',...a);
  const base=-.32;
  // Irregular shoreline built up from overlapping banks and pale stone.
  box(0,-4.55,0,560,.32,540,0x238bb9);
  box(-100,-2.61,0,227,4.54,390,0x83a957);
  for(let i=-24;i<=24;i++){
    const z=i*4,edge=36+2.6*Math.cos(.11*z)+1.5*Math.sin(.28*z)-Math.max(0,Math.abs(z)-28)*.27;
    box(edge-17,-2.69,z,34,4.65,4.02,0x8db25c);
    rock(edge+.7,-4.38,z,5+rand()*2,.36,5,0x48c1c6);
    for(let j=0;j<4;j++){
      const x=edge-1.1+rand()*1.8;
      rock(x,-2.9,z+j-1.5,2.1+rand(),2.45+rand()*.47,2.45,pick([0xd4bb92,0xb7a58d,0xe5cc9d,0x928e84]),rand());
      rock(x-.8,-.52,z+j-1.5,2,.52,1.9,pick([0x98b863,0xa9c265,0x6a9856]),rand());
      rock(x+3.1,-4.08,z+j-1.5,.9,.09,1.25,0xbbf0df,rand());
    }
  }
  for(let i=0;i<190;i++)rock(42+rand()*50,-4.34,rand()*140-70,rand()*1.7+.3,.07,.17,0x81d8df);
  function segment(x,z,u,v,width,y,paint){
    box((x+u)/2,y,(z+v)/2,Math.hypot(u-x,v-z)+.19,.08,width,paint,-Math.atan2(v-z,u-x));
  }
  for(const [w,y,c] of [[5.3,-.29,0xe4cc99],[3.3,-.235,0xb6a48c]]){
    segment(-100,-25,-30,-25,w,y,c);
    segment(-30,-25,19,-37,w,y,c);
    segment(-36,-25,-36,38,w,y,c);
    segment(-36,32,14,32,w,y,c);
    segment(-54,-25,-54,56,w,y,c);
    segment(-78,30,-36,30,w,y,c);
    segment(-72,-8,-54,-8,w,y,c);
    segment(-54,50,12,50,w,y,c);
  }
  segment(0,18,0,31,4.1,-.28,0xe5c99a);
  function tree(x,z,k=1){
    rock(x-.52,base,z+.5,k*1.65,.18,k*1.17,0x5d8747);
    box(x,base+1*k,z,.35*k,2.4*k,.36*k,0x885735);
    const pink=rand()<.13;
    for(let i=0;i<4;i++){
      const leaf=pink?[0xc46b89,0xe4889d,0xeb9ead,0xffb5c2]:[0x428354,0x639947,0x98b740,0xb5c952];
      rock(x+.66*k*Math.sin(2*i),base+(1.77+i*.38)*k,z+.5*k*Math.cos(2*i),1.23*k,1.06*k,1.16*k,leaf[i],i);
    }
  }
  const roof=[0xb94531,0x267d86,0xc87535,0x685374];
  function house(x,z,i){
    const h=3.6+1.6*(i%2),c=roof[i%4];
    box(x-.8,base,z+.3,6.6,.15,5.4,0x6e904b);
    box(x,h/2+base,z,5.3,h,4.6,pick([0xffdb94,0xede3c3,0xe8a575,0x98c5b7]));
    box(x,h-.41,z,5.85,.32,5.06,0xffedc4);
    add('roof',x,h+.63,z,4.26,2,3.8,c,Math.PI/4);
    box(x+1.62,h+.83,z-.32,.6,1.75,.71,0xeac498);
    box(x,.66,z+2.31,.86,1.94,.18,0x763e36);
    for(const side of [-1,1])for(const offset of [-1.12,1.12]){
      add('light',x+side*2.675,1.38,z+offset,.12,1.3,.96,color(0x37657a,0xffcb69));
      box(x+side*2.705,.68,z+offset,.23,.15,1.18,0xfff4c9);
    }
    for(let j=-1;j<=1;j++)for(let l=0;l<=i%2;l++){
      if(j===0&&!l)continue;
      add('light',x+j*1.67,1.14+1.94*l,z+2.35,.86,1.17,.13,color(0x37657a,0xffcb69));
      box(x+j*1.67,.51+1.94*l,z+2.36,1.17,.19,.3,0xfff4c9);
    }
  }
  for(let i=0;i<10;i++){
    const x=17-8*i,z=-43+Math.min(i*2,11);
    house(x,z,i);tree(x-4,z+1,.9);
    if(i>0){house(x,39,i+1);tree(x-3,35,.85);}
    if(i<6){
      house(-45,-19+i*8,i);tree(-41,-17+i*8);
      segment(-42,-19+i*8,-37,-19+i*8,1.55,-.26,0xe4cc99);
      segment(-48,-19+i*8,-53,-19+i*8,1.35,-.26,0xd7bd88);
    }
    if(i<5){
      house(-62,-3+i*7,i+3);tree(-59,i*7,.95);
      if(i<4){house(-62,-36+i*8,i);tree(-57,-37+i*8);}
      rock(-73,-1.7,-23+11*i,9,6,9,0x629857);
    }
    segment(x,z+2,x,z+6.2,1.5,-.285,0xe1c48f);
    if(i>0)segment(x,36.8,x,33,1.5,-.285,0xe1c48f);
    rock(x,-1.7,z-12,9,4+rand()*5,10,0x659759);
  }
  for(let i=-4;i<=4;i++){
    tree(i*6,-21-Math.max(0,i)*1.3,.73+rand()*.5);
    if(i)tree(i*6,27.2,.82+rand()*.38);
    if(Math.abs(i)<4)tree(-32.8,i*6,.83+rand()*.47);
  }
  for(let i=0;i<75;i++){
    const a=rand()*Math.PI*2;
    rock(Math.cos(a)*33,-.12,Math.sin(a)*24,.98,.46,.73,pick([0x47835b,0x78a747,0xa8ba58,0xe09298]));
  }
  for(let i=0;i<36;i++){
    const a=2*Math.PI*i/36,x=34.3*Math.cos(a),z=25.3*Math.sin(a);
    if(Math.abs(x)<4||Math.abs(z)>23||x< -32)continue;
    box(x,.71,z,.117,2.1,.117,0x354854);
    add('light',x,1.89,z,.41,.53,.41,color(0xfaf1d9,0xffdc7c));
    box(x,2.22,z,.52,.13,.52,0x314558);
  }
  for(let i=0;i<90;i++){
    const x=-76+rand()*108,z=pick([-1,1])*(44+rand()*22);
    if(Math.abs(z-50)<3)continue;
    rock(x,-.56,z,3+rand()*3,.58+rand()*.31,2,0x759d4b);
    if(i%3===0)tree(x,z,.87);
  }
  for(const [x,z] of [[53,-7],[61,18],[76,-16],[46,42]]){
    box(x,-4.03,z,1.67,.66,4.8,0xb05538);
    box(x,-3.66,z,1.54,.16,4.64,0xfff1cd);
    box(x,-1.33,z,.11,4.68,.11,0x875630);
    add('roof',x,-1.6,z,.29,4.26,1.87,0xffefd4,.38);
  }
  for(const [shape,items] of batches){
    const geo=shape==='box'||shape==='light'?new T.BoxGeometry():shape==='roof'?new T.ConeGeometry(1,1,4):new T.IcosahedronGeometry(1,shape==='rock'?1:0);
    const mat=shape==='light'?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshLambertMaterial({flatShading:true});
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c);});
    (shape==='fan'?fans:outside).add(mesh);
  }
  return {fans,net,outside};
}
