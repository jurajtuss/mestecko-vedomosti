// Geometria krajiny v metroch. Tvar dráhy aj miestne šírky pochádzajú z ROUTE_K5.
export function buildIsland({T,group,pos,half,forward,v,sharp,contact,level=0,garage=0,night=0,season='leto',extras}){
  let seed=84608;
  const draw=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const choice=a=>a[Math.floor(draw()*a.length)];
  const pi=Math.PI;
  const sKey=season==='jar'||season==='jesen'||season==='zima'?season:'leto';
  const isWinter=sKey==='zima',isAutumn=sKey==='jesen',isSpring=sKey==='jar';
  const pickS=(jar,leto,jesen,zima)=>isWinter?zima:isAutumn?jesen:isSpring?jar:leto;
  const full=level>0;
  const roadDistance=p=>Math.sqrt(ROUTE_K5.centers.reduce((m,[x,y])=>Math.min(m,(x-p.x)**2+(y+p.z)**2),Infinity));
  const clear=(p,r)=>!full||roadDistance(p)>r+3.45;
  const lamps=[];
  const lightUp=p=>lamps.push(p);

  const gold='#efac37',cream='#fff0c8',red=sharp?'#e34236':'#bf4834',dark='#204954',blue=sharp?'#0c94ac':'#5288a1';
  const green=sharp?'#68a750':pickS('#82b44c','#93a748','#a9914b','#dce6f0');
  const geom={leaf:new T.IcosahedronGeometry(1,0),lit:new T.PlaneGeometry(),box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,full?7:9,full?5:6),clump:new T.DodecahedronGeometry(1,0),
    tube:new T.CylinderGeometry(1,1,1,10),cone:new T.ConeGeometry(1,1,12),disc:new T.PlaneGeometry()};
  // Zoskupenie opakujúcich sa detailov podľa tvaru a polohy.
  const batches=new Map(),tmp=new T.Object3D();
  let district=false;
  function shape(key,p,sc,c,ry=0,rx=0,rz=0){
    const small=full&&!district&&key!=='disc'&&Math.max(...sc)<.5;
    const bucket=district ? key+'_district_'+Math.floor((p.x+85)/75)+'_'+Math.floor((p.z+150)/84) : key+'_'+Math.floor(p.x/33)+'_'+Math.floor(p.z/38)+(small?'_detail':'');
    if(!batches.has(bucket))batches.set(bucket,{key,small,parts:[]});
    tmp.position.copy(p);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(...sc);tmp.updateMatrix();
    batches.get(bucket).parts.push([tmp.matrix.clone(),new T.Color(c)]);
  }
  const add=(p,x,y,z)=>v(p.x+x,p.y+y,p.z+z);
  const box=(p,w,h,d,c,a=0,rx=0,rz=0)=>shape('box',p,[w,h,d],c,a,rx,rz);
  const ball=(p,w,h,d,c)=>shape('ball',p,[w,h,d],c);
  const pole=(p,r,h,c)=>shape('tube',p,[r,h,r],c);
  const shade=(p,a,b)=>shape('disc',v(p.x-.18,.011,p.z+.22),[a,b],'#ffffff',0,-pi/2);
  const beam=(p,q,w,h,c)=>{
    const step=q.clone().sub(p);box(p.clone().lerp(q,.5),w,h,step.length()+.01,c,Math.atan2(step.x,step.z),-Math.atan2(step.y,Math.hypot(step.x,step.z)));
  };
  const path=(s,l,h=0)=>pos(s,l,h);
  const edge=(s,side,l,h)=>path(s,side*(half(s)+l),h);
  const facing=s=>{const d=forward(s);return Math.atan2(-d.x,-d.z)};
  const mat=new T.MeshLambertMaterial();
  // Jemná lazúra iba na riviére. Súradnice ťahov zostávajú pevné na povrchu.
  if(!sharp){
    const paper=document.createElement('canvas');paper.width=paper.height=512;
    const brush=paper.getContext('2d',{willReadFrequently:true});
    brush.fillStyle='#a5a59c';brush.fillRect(0,0,512,512);
    for(let i=0;i<11020;i++){
      const x=draw()*512,y=draw()*512;
      const w=(i<2000?20:5)*draw()+2;
      brush.fillStyle=choice(['#f8eabd88','#57577463','#fffeff71','#78645751']);
      brush.beginPath();brush.ellipse(x,y,w,w*.32,draw()-.6,0,pi*2);brush.fill();
    }
    const ink=new T.CanvasTexture(paper);
    ink.wrapT=ink.wrapS=T.RepeatWrapping;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.brush={value:ink};
      shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n site=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='uniform sampler2D brush; varying vec3 site;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        `#include <color_fragment>
        vec2 uvp=vec2(site.x*.72+site.z*.59,site.y+site.z*.31-site.x*.34);
        vec3 pigment=texture2D(brush,uvp*.22).rgb;
        float age=texture2D(brush,uvp*.035).r;
        diffuseColor.rgb*=clamp(.37+pigment*.76+age*.24,.65,1.3);`);
    };
  }
  const faint=new T.MeshBasicMaterial({map:contact,transparent:true,opacity:.37,depthWrite:false});
  function bake(){
    const warm=new T.MeshBasicMaterial();
    for(const {key,small,parts} of batches.values()){
      const batch=new T.InstancedMesh(geom[key],key==='disc'?faint:key==='lit'?warm:mat,parts.length);
      parts.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c);});
      if(key!=='disc'){batch.castShadow=true;batch.receiveShadow=true;}
      batch.computeBoundingSphere();group.add(batch);
      if(small)batch.userData.detail=true;
    }
    batches.clear();
  }
  // Maliarsky podklad trávy a vozovky, odolný voči mihotaniu v diaľke.
  function surface(grass){
    const can=document.createElement('canvas');can.width=can.height=512;
    const c=can.getContext('2d',{willReadFrequently:true});
    c.fillStyle=grass?green:sharp?'#505c73':'#6e6c6d';c.fillRect(0,0,512,512);
    for(let i=0;i<22000;i++){
      const x=draw()*512,y=draw()*512;
      c.globalAlpha=draw()*(sharp?.09:grass?.25:.14);
      const grassCols=pickS(['#b8e45d','#46782a','#ffd8e8','#fff199'],['#f8d64f','#603f11','#f9d890','#305834'],['#d89238','#8c5222','#f2cb64','#63562e'],['#b4c8da','#ffffff','#9fb4c7','#e6eff7']);
      c.fillStyle=grass?choice(grassCols):choice(['#353742','#2f2536','#f5e2c2']);
      c.fillRect(x,y,grass?14*draw():2,grass?5*draw():3);
    }
    if(!grass){
      for(const x of [70,192,320,442]){
        const gr=c.createLinearGradient(x-41,0,x+41,0);
        gr.addColorStop(0,'#1c243200');gr.addColorStop(.5,'#30212329');gr.addColorStop(1,'#27213600');
        c.globalAlpha=.9;c.fillStyle=gr;c.fillRect(x-41,0,82,512);
      }
    }
    const tex=new T.CanvasTexture(can);tex.wrapT=tex.wrapS=T.RepeatWrapping;
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return tex;
  }
  const grass=surface(true);
  function ribbon(lo,hi,n,f,material){
    const pts=[],uv=[],tri=[];
    for(let j=0;j<=n;j++){
      const s=lo+(hi-lo)*j/n;
      for(let k=0;k<2;k++){
        const [p,u,b]=f(s,k);pts.push(p.x,p.y,p.z);uv.push(u,b);
      }
      const i=j*2;
      if(j)tri.push(i-2,i-1,i,i,i-1,i+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(tri);g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({...material,side:T.DoubleSide}));m.receiveShadow=true;group.add(m);
  }
  const N=ROUTE_K5.centers.length*2,L=K5Motion.T;
  ribbon(0,L,N,(s,k)=>[path(s,(2*k-1)*half(s)),k,s/6],{map:surface(false)});
  for(const a of [-1,1]){
    ribbon(0,L,N,(s,k)=>[edge(s,a,k*.095-.185,.009),k,s],{color:cream});
    ribbon(0,L,N,(s,k)=>[edge(s,a,k*.45-.03,-.014),k,s],{color:'#dbb887'});
  }
  // The original short art demo has its own outline. In the full race only
  // the west and southwest form a shore. The other edges lie beyond the hills.
  const shore=[[-71,-152],[-61,-109],[-68,-72],[-60,-49],[-63,-32],[-71,-22],
    [-80,-13],[-86,0],[-89,7],[-83,21],[-78,28],[-74,43],[-63,51],[-49,53],
    [-29,48],[-15,51],[1,62],[12,80],[17,109],[31,152]];
  const outline=full?[...shore,[45,300],[325,300],[325,-300],[-58,-300]]:
    [[-86,9],[-82,18],[-79,21],[-72,46],[-69,61],[-5,72],[62,52],[97,24],[89,-7],[77,-35],[50,-48],[-4,-45],[-20,-39],[-52,-29],[-69,-19],[-79,-12],[-85,1]];
  function floor(points,h,top,map){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    const g=new T.ShapeGeometry(shape),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/15,uv.getY(i)/15);
    const m=new T.Mesh(g,new T.MeshLambertMaterial({color:top,map,side:T.DoubleSide}));
    m.rotation.x=-pi/2;m.position.y=h;m.receiveShadow=true;group.add(m);
  }
  floor(outline,-.034,0xffffff,grass);
  floor(outline.map(([x,z])=>[x*1.065,z*1.12]),-3.1,'#f3d28d',null);
  for(let i=0;i<(full?shore.length-1:outline.length);i++){
    const [x,z]=outline[i],[x1,z1]=outline[(i+1)%outline.length];
    const a=v(x,0,z),b=v(x1,0,z1);
    for(let t=0;t<1;t+=1.8/a.distanceTo(b)){
      const p=a.clone().lerp(b,t);
      shape('clump',add(p,0,-2.14,0),[2.7+draw(),2.45+draw(),2.78],choice(['#c38f61','#e0ba81','#b99871','#f1cd92']),draw()*pi);
      ball(p,2.1,draw()*.8,1.5,choice(['#b6ad49','#95a54c','#71924c']));
    }
  }
  // Keep the approved circuit's planting and spectators independent of the shoreline.
  if(full)seed=460846136;
  for(let j=full?0:160;j<(full?Math.ceil(L):355);j++){
    for(const side of [1,-1]){
      const curb=(x,h)=>edge(x,side,.135,h);
      beam(curb(j,.033),curb(full?Math.min(j+1,L):j+1,.033),level===1?.19:.32,.091,j%2?red:cream);
      if(j%2===0){
        const p=edge(j,side,1,.26),q=edge(full?Math.min(j+2,L):j+2,side,1,.26);
        if(full&&side===1&&roadDistance(p)<2.95)continue;
        if(level===1&&(j<178||j>318)){
          pole(p,.09,.83,'#875437');
          for(const y of [.04,.36])beam(add(p,0,y,0),add(q,0,y,0),.12,.14,'#bb8351');
          continue;
        }
        beam(p,q,.32,.52,sharp?(j%4?cream:red):choice(['#ebca94','#f4ddab','#e9c18c']));
        beam(add(p,0,.276,0),add(q,0,.276,0),.36,.07,cream);
        if(!sharp){
          box(p,.40,.65,.38,'#d7ad73',facing(j));
          box(add(p,0,.36,0),.46,.096,.44,cream,facing(j));
          beam(add(p,0,.51,0),add(q,0,.51,0),.085,.087,'#74543a');
          pole(add(p,0,.19,0),.067,.78,'#755434');
        }else{
          beam(add(p,0,.44,0),add(q,0,.44,0),.115,.12,dark);
          pole(add(p,0,.2,0),.06,.7,dark);
        }
      }
    }
  }

  function pine(p,h,tall=false){
    if(!clear(p,tall?.85:1.55))return;
    shade(p,h*.96,h*.82);
    const wood='#775035';
    pole(add(p,0,h*.24,0),h*.044,h*.52,wood);
    if(tall){
      if(sharp)shape('cone',add(p,0,h*.61,0),[h*.15,h*.91,h*.15],pickS('#25886c','#207c69','#586d42','#3d6664'));
      else{
        ball(add(p,0,h*.54,0),h*.128,h*.48,h*.13,pickS('#2a6646','#285947','#4d5736','#335152'));
        ball(add(p,h*.013,h*.70,-h*.017),h*.108,h*.43,h*.108,pickS('#4d944a','#478440','#7d7a36','#507072'));
        ball(add(p,.04,h*.84,-.09),h*.073,h*.29,h*.073,pickS('#7db24a','#7c9f39','#a88c38',isWinter?'#e6f0f7':'#7c9f39'));
        if(isWinter)ball(add(p,0,h*.98,0),h*.068,h*.11,h*.068,'#f2f7fc');
        for(let i=0;i<12;i++){
          const a=i*2.35,b=h*(.34+.055*i),r=h*(.091-i*.003);
          const cyPal=isWinter?['#385a5e','#4a6d72','#62848a','#dbe8f2']
            :isAutumn?['#4c5e35','#6d6f32','#9c7834','#b5883a']
            :isSpring?['#35744a','#4b8e42','#6ca648','#89bc55']
            :['#306242','#3d7435','#55843e','#779237'];
          ball(add(p,Math.cos(a)*r,b,Math.sin(a)*r),r*.85,h*.17,r*.72,choice(cyPal));
        }
      }
    }else if(sharp){
      const shPal=isWinter?[[.62,.33,'#3e6d70'],[.82,.33,'#7da1ab'],[.992,.24,'#e8f1f8']]
        :isAutumn?[[.62,.33,'#7d5326'],[.82,.33,'#c87b2d'],[.992,.24,'#ebb33d']]
        :isSpring?[[.62,.33,'#349664'],[.82,.33,'#74c45c'],[.992,.24,'#f3a9bd']]
        :[[.62,.33,'#2c8a65'],[.82,.33,'#6ebf58'],[.992,.24,'#a4d64f']];
      for(const [a,b,x] of shPal)
        ball(add(p,0,h*a,0),h*b,h*.225,h*b,x);
    }else{
      const k=draw()*pi;
      const basePal=isWinter?['#426468','#4e7276','#3a5960']
        :isAutumn?['#8c4d26','#a8612b','#7a4b2a']
        :isSpring?['#3d783c','#498a42','#3b6e3c']
        :['#405d31','#446d33','#38683c'];
      const midPal=isWinter?['#7c9ba6','#95b0ba','#c9dce8']
        :isAutumn?['#cc782c','#d89234','#b85c28']
        :isSpring?['#7cb548','#92c456','#f2a6be']
        :['#8b9b37','#81a543','#81a636'];
      const topCol=isWinter?'#edf4fa':isAutumn?'#ecb440':isSpring?'#f8c6d4':'#aac046';
      const leafPal=isWinter?['#d8e6f0','#eef5fa','#88a5b0','#688994','#b8cddb']
        :isAutumn?['#d8882e','#e4a83a','#b54e28','#c86e2a','#9e7c34']
        :isSpring?['#7fb84e','#a3cc5e','#62a046','#f4b4c6','#8ec255']
        :['#9aaa36','#a7b745','#618732','#8c9c24','#679237'];
      for(let j=0;j<7;j++){
        const d=j*pi*.333+k,rad=j===6?0:h*.325;
        const x=add(p,Math.cos(d)*rad,h*(.78+draw()*.17+(j===6?.145:0)),Math.sin(d)*rad);
        if(j%2===0)beam(add(p,0,h*.29,0),x,h*.048,h*.058,wood);
        const b=h*(.25+draw()*.09);
        ball(x,b,h*.151,b,choice(basePal));
        ball(add(x,.09,h*.073,-.03),b*.93,h*.142,b*.97,choice(midPal));
        ball(add(x,.125,h*.148,-.12),b*.58,h*.085,b*.63,topCol);
        for(let i=0;i<(full?3:9);i++){
          const a=i*2.4,r=b*(.13+draw()*.39);
          const leaf=add(x,Math.sin(a)*b*.81,h*(.04+draw()*.137),Math.cos(a)*b*.82);
          ball(leaf,r,.74*r,r,choice(leafPal));
        }
      }
    }
  }
  function bush(p,r,flower){
    if(!clear(p,r*.9))return;
    shade(p,2.4*r,2.2*r);
    const bushBase=sharp?pickS('#349664','#308760','#8a5c30','#4d7276'):pickS('#447838','#537530','#7a5832','#49676b');
    const bushPal=isWinter?['#9cb6c4','#c2d5e2','#e8f1f7']
      :isAutumn?['#b87c32','#cf8f3a','#9e5d2c']
      :isSpring?['#7cb44c','#95c956','#abd462']
      :['#99ae3e','#87a138','#bcc945'];
    ball(p,r,.79*r,r,bushBase);
    for(let i=0;i<6;i++){
      const a=i/6*pi*2;
      const t=add(p,r*.63*Math.sin(a),(.3+draw()*.29)*r,r*.63*Math.cos(a));
      ball(t,.49*r,.4*r,.51*r,sharp?pickS('#72c04e','#73b440','#c98838','#d7e6f0'):choice(bushPal));
      if(flower&&!isWinter)for(let k=0;k<(full?2:3);k++){
        const q=add(t,.55*r*(draw()-.5),r*.35,.7*r*(draw()-.5));
        ball(q,.084*r,.091*r,.091*r,flower);
      }
    }
    if(isWinter)ball(add(p,0,.68*r,0),.72*r,.24*r,.72*r,'#f1f7fc');
  }
  for(const s of [192,199,207,244,251,260,266,317,324]){
    pine(edge(s,1,3.8,0),3.7+(s%4)*.36,s%3===0);
    pine(edge(s+2,1,5.6,0),5,true);
  }
  for(const s of [191,206,270,303,311])pine(edge(s,-1,3.3,0),4.4,s===246);
  for(let s=184;s<327;s+=1.36)for(const side of [1,-1]){
    if(side===-1&&s%8>6||side===1&&s>274&&s<311)continue;
    const r=.45+draw()*.46;
    bush(edge(s,side,1.95,0),r,choice(['#ffe65e','#ff9eba','#f96875','#fff9cd',null]));
  }
  function boat(x,z,r){
    const p=v(x,-3.18,z);
    ball(p,r*1.35,r*.26,.48*r,'#fff8cd');
    pole(add(p,0,1.22*r,0),r*.029,r*2.7,dark);
    for(const d of [1,-1]){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([x+.065*r*d,p.y+.32*r,z,x+1*r*d,p.y+.32*r,z,x+.065*r*d,p.y+(d>0?2.45:1.75)*r,z],3));
      const sail=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,color:d>0?'#fff5cd':red}));
      g.translate(-x,0,-z);sail.position.set(x,0,z);sail.rotation.y=-.85;group.add(sail);
    }
  }
  for(const [x,z,r] of [[-98,-46,2],[-121,-77,3],[-81,-58,2.1],[-120,-21,1.7],full?[-98,-96,3.2]:[-63,-98,3.2]])boat(x,z,r);
  const light=v(-104,0,-33);
  for(let k=0;k<17;k++)
    shape('clump',add(light,draw()*14-7,-3,draw()*11-5),[3,3+draw()*1.7,3.2],choice(['#95724f','#c89c6d','#f7d794']),k);
  for(let n=0;n<5;n++)pole(add(light,0,1.7+n*2.21,0),2.02-.146*n,2.25,n%2?red:cream);
  pole(add(light,0,11.44,0),2,.41,dark);
  pole(add(light,0,12.41,0),1.25,1.7,'#ffde84');
  for(let j=0;j<8;j++)pole(add(light,Math.cos(j*pi/4)*1.24,12.4,Math.sin(j*pi/4)*1.24),.094,1.84,dark);
  shape('cone',add(light,0,14.04,0),[1.82,1.76,1.82],red);
  pole(add(light,0,15,0),.074,1.7,dark);
  ball(add(light,0,16,0),.2,.2,.2,gold);
  // Tribúna na vnútornej strane. Obe verzie majú rovnaký počet sedadiel.
  const banners=[red,cream,blue,gold,cream];
  const tiles=sharp?'#257b9b':'#b54a29',frame=sharp?'#29475d':'#7f482c';
  function stand(mid,style='terracotta'){
    const ang=facing(mid),origin=path(mid,5.15);
    const pt=(x,y,z)=>add(origin,x*Math.sin(ang)+z*Math.cos(ang),y,x*Math.cos(ang)-z*Math.sin(ang));
    const bx=(x,y,z,a,b,c,k,rx=0)=>box(pt(x,y,z),c,b,a,k,ang,rx);
    const line=(x,y,z,X,Y,Z,r,c)=>beam(pt(x,y,z),pt(X,Y,Z),r,r,c);
    const isVip=style==='vip',isTimber=style==='timber',isRedStripe=style==='redstripe',isBlueStripe=style==='bluestripe',isRainbow=style==='rainbow';
    const baseWall=isVip?'#f6ecd4':isTimber?'#8a5a36':cream;
    const stepCol=isVip?'#dfcca0':isTimber?'#6e472c':frame;
    const postCol=isVip?'#d9b25a':isTimber?'#644128':frame;
    const rainbowCols=[red,'#ee9b34','#f1cb44','#4ea460',blue,'#7c5ca6'];
    const stripeCol=(i)=>{
      if(isVip)return i%2?'#faf1da':gold;
      if(isTimber)return i%2?'#9d6b43':'#7c5232';
      if(isRedStripe)return i%2?red:'#faf2df';
      if(isBlueStripe)return i%2?blue:'#faf2df';
      if(isRainbow)return rainbowCols[i%rainbowCols.length];
      return i%2?'#cf6034':'#e17b43';
    };
    const tiers=isVip?6:4;
    bx(0,.52,-1.88,12.92,1.03,4.15,baseWall);
    if(isVip)bx(0,1.2,-3.95,13.1,2.4,.55,'#e9d8b3');
    for(let i=0;i<tiers;i++){
      const y=isVip?1.08+.48*i:1.1+.44*i,z=isVip?-i*.72:-i*.86;
      bx(0,y,z,13,isVip?.46:.44,isVip?.96:1.1,stepCol);
      bx(0,y+.24,z,13,.076,isVip?.96:1.1,isVip?gold:cream);
      for(let j=0;j<20;j++){
        const x=-6.06+j*.64;
        if(j===9||j===10||draw()<(isVip?.06:.095))continue;
        const h=.29+draw()*.08;
        const coat=choice([cream,blue,red,gold,'#e4784c','#257060','#4971a8']);
        const skin=choice(['#f8b989','#e79b66','#af6546','#ffce94']);
        ball(pt(x,y+.48,z),.216,h,.17,coat);
        ball(pt(x,y+.53+h,z+.035),.146,.162,.148,skin);
        ball(pt(x,y+.6+h,z),.161,.12,.166,choice([frame,'#34253b','#d88d38',blue,red]));
        if(j%3===0)line(x+.13,y+.55,z,x+.25,y+.87,z+.095,.076,skin);
      }
    }
    const roofY=isVip?6.15:4.86;
    const postH=isVip?6.1:4.84;
    for(let x=-6.32;x<=6.33;x+=3.16){
      bx(x,postH*.5,-3.4,.16,postH,.22,postCol);
      bx(x,isVip?3.38:2.74,.47,isVip?.18:.12,isVip?5.4:4,isVip?.18:.12,postCol);
      line(x,roofY-1.06,.47,x,roofY-.34,-.54,.12,postCol);
      if(!sharp)bx(x,1,.46,.32,1.9,.26,baseWall);
      pole(pt(x,roofY+.62,-1.47),.033,1.64,frame);
      bx(x+.35,roofY+1.2,-1.48,.76,.44,.03,isVip?(x>1?gold:blue):x>1?red:blue);
    }
    if(!sharp){
      for(const d of [1,-1]){
        bx(0,roofY,-1.45+d*1.52,14,.19,3.22,isVip?'#e8d5ae':isTimber?'#7c5030':tiles,0);
        for(let n=0;n<11;n++){
          const z=-1.45+d*n*.3;
          bx(0,roofY+.6-.052*n,z,14,.105,.36,isWinter?'#edf4fa':stripeCol(n));
        }
      }
      for(let i=0;i<22;i++)bx(i*.62-6.50,roofY-.21,1.41,.63,.36,.15,isVip?(i%2?gold:'#f8f0d8'):isTimber?(i%2?'#8c5a34':'#f0dfc2'):stripeCol(i));
      bx(0,roofY+.68,-1.45,14.18,.18,.31,isVip?gold:cream);
      if(isWinter)bx(0,roofY+.81,-1.45,14.22,.14,.42,'#f2f7fc');
      if(isVip){
        // Middle VIP balcony cornice & cream colonnade trim
        bx(0,3.24,.56,13.6,.22,.28,gold);
        bx(0,3.44,.58,13.4,.12,.14,'#faf2dc');
        for(let j=-6;j<=6;j+=1.5)bx(j,3.55,.58,.14,.65,.14,'#faf2dc');
      }
    }else{
      bx(0,roofY-.08,-1.4,14,.33,6.2,isVip?gold:blue);
      bx(0,roofY+.19,-1.65,13.4,.27,5.49,isWinter?'#eef4fa':cream);
      bx(0,roofY-.07,1.77,14.08,.38,.16,isVip?gold:red);
      bx(0,roofY-.34,1.74,14.12,.13,.21,gold);
    }
    bx(0,1.61,.62,13,.068,.07,postCol);
    bx(0,.66,.54,13,.58,.14,isVip?'#e9d8b3':sharp?blue:baseWall);
    for(let j=-6;j<=6;j+=1.5){
      bx(j,.78,.64,.68,.42,.092,isVip?gold:isBlueStripe?blue:isTimber?cream:red);
      if(sharp||isVip)bx(j,.52,.65,.68,.11,.11,gold);
    }
    shade(origin,18,10);
  }
  if(!extras&&(!full||level>=2))stand(217);
  // Zástavky a značenie v rovnakých bodoch trasy.
  function mast(s,side,h){
    const base=edge(s,side,1.47,0);
    pole(add(base,0,h*.5,0),.067,h,frame);
    pole(add(base,0,.49,0),.148,.98,cream);
    pole(add(base,0,1,0),.159,.11,gold);
    ball(add(base,0,h+.075,0),.122,.141,.122,gold);
    return base;
  }
  function rope(s,h){
    // At full lock the portrait camera rises to 5.3 m. Allow another
    // 1.43 m for the fixing, sag and cloth, even at the centre of the span.
    if(full)h=Math.max(h,6.85);
    const a=add(mast(s,1,h),0,h-.12,0),b=add(mast(s,-1,h),0,h-.12,0);
    const pt=t=>add(a.clone().lerp(b,t),0,-.8*Math.sin(t*pi),0);
    for(let i=0;i<17;i++){
      const p=pt(i/17),q=pt((i+1)/17);
      beam(p,q,.021,.023,frame);
      const points=[p.clone().lerp(q,.09),p.clone().lerp(q,.91),add(p.clone().lerp(q,.5),.05,-.51,0)];
      const g=new T.BufferGeometry().setFromPoints(points);
      group.add(new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,color:banners[(i+s)%5]})));
    }
  }
  function arch(s){
    const at=(lane,h)=>path(s,lane,h),a=facing(s);
    for(const d of [-1,1]){
      const x=3.68*d;
      box(at(x,2.37),.58,4.74,.75,blue,a);
      box(at(x,1.1),.68,2.16,.85,dark,a);
      box(at(x,2.43),.69,.16,.84,cream,a);
      beam(at(x,3.25),at(x*.66,4.69),.51,.49,blue);
      for(const z of [-1,0,1])box(path(s-.41,x,2.91+z*.22),.6,.11,.04,gold,a,0,.22*d);
    }
    box(at(0,4.93),8.35,1.2,.92,blue,a);
    box(at(0,5.55),8.5,.12,1,cream,a);box(at(0,4.29),8.5,.13,.98,gold,a);
    for(let j=0;j<32;j++){
      const x=(j-15.5)*.25;
      for(let k=0;k<3;k++)box(path(s-.47,x,4.94+(k-1)*.25),.252,.251,.06,(k+j)%2?dark:cream,a);
    }
    const dot=(y,r,c)=>shape('tube',path(s-.55-y,0,4.94),[r,.1,r],c,a,pi/2);
    dot(0,.94,gold);dot(.07,.82,red);
    const star=new T.Shape();
    for(let i=0;i<10;i++){
      const radius=i%2?.28:.64;
      const x=Math.sin(i*pi/5)*radius,y=Math.cos(i*pi/5)*radius;
      if(i)star.lineTo(x,y);else star.moveTo(x,y);
    }
    const medal=new T.Mesh(new T.ShapeGeometry(star),new T.MeshBasicMaterial({color:'#ffef9e',side:T.DoubleSide}));
    medal.position.copy(path(s-.74,0,4.94));medal.rotation.y=a;group.add(medal);
  }
  if(full&&level===1){}else if(sharp){arch(211);arch(260);}else{rope(211,4.8);rope(218,5.05);rope(260,5.05);}
  for(const s of [200,206,222,228,234,240,246,252,268,274,280,286,292,298]){
    const p=mast(s,-1,sharp?3.68:3.26),a=facing(s);
    if(sharp){
      const color=banners[(s/2)%5];
      box(add(p,0,2.68,0),.58,1.78,.036,color,a+.56);
      for(let i=0;i<3;i++)box(add(p,.028,2.31+i*.21,.014),.54,.091,.044,color===cream?blue:cream,a+.56,0,.37);
    }else{
      pole(add(p,0,2.74,0),.176,.12,dark);
      lightUp(add(p,0,2.95,0));
      pole(add(p,0,2.95,0),.139,.34,'#fff4ad');
      shape('cone',add(p,0,3.19,0),[.25,.214,.25],dark);
    }
  }
  for(const s of [258,262,266,270,274,278,282,286,290,294,298]){
    const a=facing(s)-.23,p=edge(s,-1,1.69,1.21);
    pole(add(p,0,-.58,0),.054,1.28,frame);
    box(p,1.06,1.06,.104,sharp?dark:cream,a);
    for(const d of [1,-1]){
      const q=add(p,.085*Math.cos(a)+.082*Math.sin(a),d*.182,-.085*Math.sin(a)+.082*Math.cos(a));
      box(q,.62,.18,.042,sharp?gold:red,a,0,d*.76);
    }
  }
  for(let s=229;s<280;s+=1.38){
    if(s>254&&s<269)continue;
    const p=edge(s,1,3.8+draw()*1.8,0);
    bush(p,draw()*.52+.64,sharp?null:choice(['#fc7462','#eb4776','#fee242']));
  }
  // Mestské vily na skalnatom brehu v diaľke.
  function villa(x,y,z,size){
    if(!clear(v(x,0,z),3*size))return;
    const height=3.5*size,d=2.3*size;
    box(v(x,y+height/2,z),d*2,height,d*1.55,choice(['#f3d09e','#f3ab7c','#ffefc2','#f7dfb4']));
    box(v(x,y+height+.03,z),d*2.13,.14*size,d*1.68,cream);
    box(v(x,y+height+.21*size,z),d*1.33,.42*size,d*1.55,'#ecc078');
    box(v(x,y+height+.46*size,z),d*.76,.37*size,d*1.55,'#ecc078');
    box(v(x,y+.24*size,z),d*2.08,.46*size,d*1.58,'#b88d65');
    box(v(x+d+.04,y+.81*size,z),.14,1.6*size,.84*size,frame);
    if(!sharp){
      for(const side of [1,-1]){
        for(const row of [1.32,2.7]){
          for(let n=-1;n<=1;n++){
            box(v(x+n*1.41*size,y+row*size,z+side*d*.79),.66*size,.88*size,.11,'#385d63');
            box(v(x+n*1.41*size,y+(row-.48)*size,z+side*d*.81),.84*size,.13*size,.17,cream);
          }
        }
      }
    }
    for(const side of [-1,1]){
      box(v(x+side*d*.53,y+height+.32*size,z),d*1.26,.24*size,d*1.8,tiles,0,0,-.32*side);
      for(let k=0;k<2;k++){
        box(v(x+d+.01,y+(1.36+k*1.45)*size,z+side*1.02*size),.08,.87*size,.68*size,dark);
        if(!sharp)for(const e of [-1,1])box(v(x+d+.1,y+(1.36+k*1.45)*size,z+side*1.02*size+e*.49*size),.11,.94*size,.21*size,'#538482');
        box(v(x+d+.05,y+(.89+k*1.45)*size,z+side*1.02*size),.19,.13*size,.92*size,cream);
      }
    }
    box(v(x-d*.48,y+height+.95*size,z+.59),.4*size,1.2*size,.47*size,cream);
  }
  if(!full)for(let i=0;i<14;i++){
    const x=-101+Math.sin(i*.68)*6,z=10+i*4.68,h=1.3+Math.sin(i*.31)*3.1+i*.36;
    shape('clump',v(x,-2,z),[12,h+3,11],choice(['#ad875f','#bf9a6f','#dcb579']),.23);
    ball(v(x,h-.63,z),9,1.6,8,green);
    for(let k=0;k<8;k++){
      const p=v(x+6+draw()*5,draw()*h*.56,z+draw()*5);
      shape('clump',p,[draw()*2+1,1+draw()*2,draw()*2.2+1],choice(['#eac794','#b59168','#d9b07c']),draw()*pi);
      ball(add(p,0,1.71,0),1.64,.85,1.87,choice([green,'#739139','#62833e']));
    }
    villa(x,h,z,1+draw()*.48);
    pine(v(x+3.46,h-.34,z+2.35),5.6,true);
  }
  for(const [x,z] of [[-60,18],[-55,22],[-47,16],[-34,15],[-38,12],[-59,27]]){
    villa(x,0,z,1.55);pine(v(x-4,0,z-2),6,true);
  }
  // Use coarser instancing batches for the landscape beyond the safety fences.
  const scenery=build=>{
    district=true;
    build({T,group,garage,night,season:sKey,box,shape,v,beam,shade,grass});
    district=false;
  };
  const animate=extras?.({T,group,level,night,season:sKey,scenery,roadDistance,clear,lamps,lightUp,add,box,ball,pole,shade,beam,path,edge,facing,pine,bush,boat,stand,mast,rope,villa,shape,v,draw,choice,L,light});
  bake();
  return animate??(()=>{});
}
