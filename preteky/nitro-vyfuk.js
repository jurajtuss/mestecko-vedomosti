"use strict";
const K10NitroVyfuk=(()=>{
 // Meters in the unchanged glTF car-root space: +Z is behind the car.
 // x, y, z at the outlet, flame radii x/y, maximum visible length.
 // K03 has no separate pipes: its central recessed rear channel is one emitter.
 const outlets={
  roadster:[[-.5397,.3061,1.850,.093,.083,.83],[.5397,.3061,1.850,.093,.083,.83]],
  k01:[-.232,-.091,.091,.232].map(x=>[x,.206,2.247,.068,.078,.79]),
  k02:[-.092,.092].map(x=>[x,.223,2.287,.081,.090,.90]),
  k03:[[0,.240,2.390,.139,.111,1.06]],
  k04:[[-.4245,.200,2.234,.117,.077,.96],[.4255,.200,2.234,.117,.077,.96]],
  k05:[[0,.185,2.289,.166,.094,1.05]],
  k06:[-.124,.124].map(x=>[x,.5762,2.201,.111,.111,1.06]),
 };
 const taper=[[0,.38],[.085,.76],[.22,1],[.42,.84],[.63,.65],[.82,.38],[.94,.17],[1,.002]];
 const warm=[0x86bdfa,0xffd468,0xff9a32,0xff7525,0xf75b20,0xff8a30,0xffaa52,0xffae59];
 const bright=[0xc4e4ff,0xffffd1,0xffffec,0xfff3a5,0xffce68,0xffa853,0xffc270,0xffd989];
 function plume(T,palette,ripple){
  const pos=[],rgb=[],idx=[],N=10;
  for(let i=0;i<taper.length;i++){
   const [distance,radius]=taper[i],color=new T.Color(palette[i]);
   for(let j=0;j<N;j++){
    const a=2*Math.PI*j/N,rr=radius*(1+ripple*Math.sin(3*a+1.9*i)*Math.min(1,distance*6));
    pos.push(rr*Math.cos(a)+.11*distance*distance,rr*Math.sin(a)+.33*distance*distance,distance);
    rgb.push(color.r,color.g,color.b);
    if(i>0){
     const n=i*N+j,k=i*N+(j+1)%N;
     idx.push(n-N,k-N,n,k-N,k,n);
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);
  return geo;
 }
 function create(T,car,id,reduced=false){
  const points=outlets[id]??[];
  if(!points.length)return {paint(){},inspect:()=>null,dispose(){}};
  const fin=plume(T,warm,.21),heart=plume(T,bright,.14);
  const color=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.91,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const light=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.99,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const group=new T.Group();
  group.name="K10_player_nitro_flames";group.visible=false;car.add(group);
  const jets=points.map(([x,y,z,rx,ry,L],i)=>{
   const flame=new T.Group(),outside=new T.Mesh(fin,color),inside=new T.Mesh(heart,light);
   outside.renderOrder=3;inside.renderOrder=4;
   inside.scale.set(.55,.55,.72);
   flame.name="K10_exhaust_"+(i+1);flame.position.set(x,y,z);
   flame.add(outside,inside);group.add(flame);return {flame,rx,ry,L};
  });
  const endsAt=.72;
  function paint(progress){
   group.visible=Number.isFinite(progress)&&progress>=0&&progress<endsAt;
   if(!group.visible)return;
   const t=progress/endsAt;
   const enter=Math.min(1,.62+t*6),tail=t<.69?1:1-T.MathUtils.smoothstep(t,.69,1);
   color.opacity=.91*tail;light.opacity=.99*tail;
   for(let i=0;i<jets.length;i++){
    const {flame,rx,ry,L}=jets[i],sway=reduced?0:Math.sin(t*16+i*1.7);
    flame.scale.set(rx*(.90+.10*enter),ry*(.92+.08*sway),L*enter*(.39+.61*tail)*(.94+.06*sway));
    flame.rotation.y=.024*sway;
   }
  }
  return {paint,inspect:()=>({model:id,count:points.length,active:group.visible,anchors:points.map(p=>p.slice(0,3))}),
   dispose(){group.removeFromParent();fin.dispose();heart.dispose();color.dispose();light.dispose();}};
 }
 return {create};
})();
