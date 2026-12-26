// Vzdialená obloha a vrchy na kruhovom horizonte, pohyblivá hladina priamo v scéne.
export function background({T,group,sharp,night=0,dawn=false,level=0,season='leto'}){
  let seed=488;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const s=season==='jar'||season==='jesen'||season==='zima'?season:'leto';
  const pick=(jar,leto,jesen,zima)=>s==='zima'?zima:s==='jesen'?jesen:s==='jar'?jar:leto;
  const isWinter=s==='zima';
  const W=6144,H=960,Y=730;
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  const sky=c.createLinearGradient(0,0,0,Y);
  const skyStops=[
    [0,sharp?'#2875c2':pick('#499ad8','#508ed0','#6c8eb0','#7c9db9')],
    [.47,sharp?'#56c7eb':pick('#82d0ef','#84c6ea','#b8b7b2','#b8cfe0')],
    [.86,sharp?'#b8eff4':pick('#cef0ee','#c8e3ee','#e8cfa8','#dde9f2')],
    [1,pick('#fff5dc','#ffedcd','#f5cca0','#edf3f8')],
  ];
  for(const [a,b] of skyStops)sky.addColorStop(a,b);
  c.fillStyle=sky;c.fillRect(0,0,W,H);
  function oval(x,y,w,h,k){
    c.fillStyle=k;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  }
  function poly(p,k){
    c.fillStyle=k;c.beginPath();
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fill();
  }
  for(let n=0;n<56;n++){
    const x=rand()*W,y=Y-110-rand()*350,size=35+rand()*90;
    const cloud=Array.from({length:11},(_,i)=>[x+size*(i/5-1),y,size*(.21+rand()*.31),size*(.15+rand()*.35)*(1.12-.13*Math.abs(i-5))]);
    for(const [dx,dy,w,h] of cloud)oval(dx,dy-h*.48,w,h,pick('#e2f0f5','#daebf2','#dfd6cc','#d2dde8'));
    for(const [dx,dy,w,h] of cloud)oval(dx-3,dy-h*.79,w,h*.81,pick('#fffdf4','#fff9e8','#fff0d8','#f5f8fc'));
    oval(x,y+size*.08,1.31*size,size*.12,pick('#e8f4f2','#e4f0ef','#e6d9c8','#e4edf5'));
    if(!sharp)for(let k=0;k<110;k++){
      const dx=rand()*2.9-1.45;
      oval(x+dx*size,y-size*(rand()*.54*(1-Math.abs(dx)/1.5)-.15),1+rand()*15,rand()*2,'#fffbe490');
    }
  }
  // Rozčlenené hrebene nad zálivmi.
  const peaks=[[-30,235],[300,194],[750,250],[1150,80],[1590,147],[1940,210],[2300,160],[2750,130],[3270,235],[3680,138],[4000,60],[4400,108],[4860,230],[5340,100],[5580,42],[5950,168],[6114,235]];
  const layerBases=pick(
    ['#7fb0bc','#5e949a','#427e6f'],
    ['#81aac2','#608fa8','#447a87'],
    ['#9c9d96','#877f6e','#6e6a4e'],
    ['#a7bdd0','#8aa3b8','#6f8a9f']
  );
  for(let layer=0;layer<3;layer++){
    const ridge=[];
    const step=sharp?21:6;
    for(let i=0;i<W+step;i+=step){
      const h=Math.max(0,...peaks.map(([x,y])=>y*(1-.23*layer)-Math.abs(i-x-90*layer)*.64));
      const d=(Math.sin(i/61+layer)*18+Math.sin(i/16+layer)*6+Math.sin(i/6+layer)*5+rand()*8);
      ridge.push([i,Y-Math.max(0,h+d-23)]);
    }
    const base=layerBases[layer];
    c.beginPath();c.moveTo(0,Y);
    for(const [x,y] of ridge)c.lineTo(x,y);
    c.lineTo(W,Y);c.closePath();c.fillStyle=base;c.fill();c.save();c.clip();
    for(let j=1;j<ridge.length;j++){
      const [x,y]=ridge[j],[a,b]=ridge[j-1],slope=b-y;
      const rock=isWinter?(layer===2?'#d6e2ec':'#edf4fa'):layer===2?pick('#8ca96e','#8ca076','#aa8d56','#cedce8'):pick('#b6c8c0','#b0c1c6','#c9b393','#e4edf5');
      if(slope>0)poly([a,b,x,y,x-26,Y,x-72,Y],rock);
      if((Y-y>(isWinter?72:148)&&layer===0)||(isWinter&&Y-y>52&&layer===1))poly([a,b,x,y,x-9,y+8+rand()*27,a-26,b+15+rand()*14],isWinter?'#f4f8fc':'#fdf5df');
      if(!sharp)for(let k=0;k<13;k++){
        const dy=rand()*103;
        poly([x-dy*.54,y+dy,x-dy*.54+8,y+dy-5,x-dy*.54+4,y+dy+1,x-dy*.54-7,y+dy+8],slope>0?'#ffe9c340':'#3957822e');
      }
    }
    c.restore();
  }
  const mist=c.createLinearGradient(0,Y-160,0,Y);
  mist.addColorStop(0,'#edf6ff00');mist.addColorStop(1,pick('#cfece694','#b3d3de94','#e2cfb494','#d8e5f09e'));
  c.fillStyle=mist;c.fillRect(0,Y-160,W,160);
  c.fillStyle=pick('#3595b0','#378aab','#46788e','#4d7a99');c.fillRect(0,Y,W,H-Y);
  if(night>0){
    c.globalAlpha=night;
    c.fillStyle=isWinter?'#122758':'#102553';c.globalCompositeOperation='multiply';c.fillRect(0,0,W,H);
    c.globalCompositeOperation='source-over';
    const haze=c.createLinearGradient(0,Y-450,0,Y);
    haze.addColorStop(0,'#00000000');haze.addColorStop(1,dawn?'#f8bc84':'#ff7160');
    c.globalAlpha=3.1*night*(1-night);c.fillStyle=haze;c.fillRect(0,Y-450,W,450);
    c.globalAlpha=night;
    for(let i=0;i<580;i++)oval(rand()*W,rand()*(Y-230),1.6,1.6,'#fffada');
    oval(W*.64,Y-365,48,48,'#fff0c9');c.globalAlpha=1;
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const r=310;
  // Only the cloud band drifts. Mountain crests remain fixed on the horizon.
  texture.wrapS=T.RepeatWrapping;
  const drift={value:0};
  const skyDome=new T.Mesh(new T.CylinderGeometry(r,r,H*2*Math.PI*r/W,192,1,true),
    new T.MeshBasicMaterial({map:texture,side:T.BackSide,fog:false,depthWrite:false}));
  if(level)skyDome.material.onBeforeCompile=shader=>{
    shader.uniforms.drift=drift;
    shader.fragmentShader='uniform float drift;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 cloudUV=vMapUv;
      cloudUV.x+=drift*smoothstep(.57,.74,cloudUV.y);
      diffuseColor*=texture2D(map,cloudUV);
    `);
  };
  skyDome.renderOrder=-2;group.add(skyDome);
  const water=new T.ShaderMaterial({
    uniforms:{
      dark:{value:night},u:{value:0},ink:{value:sharp?1:0},
      shallowCol:{value:new T.Color(pick('#26cfc9','#1cccb9','#3fa0a8','#5aa6ba'))},
      deepCol:{value:new T.Color(pick('#0c7db5','#0975b3','#215e87','#2e5c82'))},
      fogCol:{value:new T.Color(pick('#5aa2c2','#408cb0','#64859d','#87a6bd'))},
    },
    vertexShader:`varying vec3 world;
      void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 world;uniform float u,ink,dark;uniform vec3 shallowCol,deepCol,fogCol;
      float random(vec2 p){return fract(sin(dot(mod(p,173.),vec2(12.9898,4.1414)))*4375.5);}
      void main(){
        float dist=length(world-cameraPosition);
        vec2 p=world.xz;
        vec2 a=vec2(p.x*3.+sin(p.y*2.+u),p.y*.65+u*.36);
        float s=random(floor(a));
        float w=sin(u*2.+p.x*4.+p.y*.3)+sin(p.x+p.y*.78-u);
        float glint=smoothstep(.78,.97,s)*smoothstep(.0,.8,w)*clamp(1.7-dist*.018,0.,1.);
        vec3 col=mix(shallowCol,deepCol,smoothstep(20.,100.,dist));
        col+=vec3(.035,.045,.04)*w*clamp(1.35-dist*.014,0.,1.)+vec3(.8,.71,.55)*glint;
        gl_FragColor=vec4(mix(col,fogCol,smoothstep(72.,230.,dist))*mix(vec3(1.),vec3(.17,.28,.48),dark),1.);
      }`
  });
  const sea=new T.Mesh(new T.PlaneGeometry(810,810),water);sea.rotation.x=-Math.PI/2;sea.position.y=-3.3;group.add(sea);
  return (cam,t)=>{
    skyDome.position.copy(cam.position);skyDome.position.y+=(Y-H/2)*r*2*Math.PI/W-5;
    drift.value=t*.00058;water.uniforms.u.value=t;
  };
}
