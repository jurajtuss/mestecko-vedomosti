// Fixed scenery stays outside all 40 editable tiles.
export function hall({T,base,id,box,orb,cyl,mesh,geometry,rod,group,brass,cream,iron,product}){
  const red=0xb44a30,ivory=0xffedc4,blue=0x164855,stone=0xaf9071;
  const accent={F1:0xad4933,F2:0xb53762,F3:0x08776c,F4:0x24528c}[id];
  const glass=new T.MeshBasicMaterial(),lamp=new T.MeshBasicMaterial();
  const leaf=geometry("leaf",()=>new T.IcosahedronGeometry(.5,0));

  const arch=geometry("arch",()=>{
    const s=new T.Shape();
    s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(.5,.62);s.absellipse(0,.62,.5,.38,0,Math.PI,false);
    return new T.ShapeGeometry(s,10);
  });
  // The workshop floor meets a paved apron and the shared access road.
  const roof={F1:[red,0xd26536,0xbf4f29,0xd97448],F2:[0x428076,0x68a596,0x529185,0x397363],
    F3:[0x285678,0x356e93,0x4b81a0,0x407da2],F4:[0xb27b26,0xdb982c,0xedb245,0xd58722]}[id];
  box(base,0x657077,0,-.27,.85,38,.22,10.36);
  box(base,stone,0,-.13,0,8.48,.21,5.46);
  box(base,0xc0ad8e,0,-.089,0,8.17,.142,5.15);
  for(const z of [-3.7,3.12]){
    box(base,0x9a8b7b,0,-.118,z,38,.111,.93);
    for(let i=-20;i<=20;i++){
      box(base,i%2?0xdfc79e:0xe9d5b5,i*.95,-.066,z,.941,.044,.86);
      box(base,ivory,i*.95,-.073,z+.49,.94,.069,.14);
    }
  }
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const x=d*(1.85+i*.78);
      box(base,0xfff7dc,x,-.15,4.37,.055,.01,1.08).rotation.y=-.43;
    }
    for(let i=0;i<10;i++){
      box(base,0xecd9b6,d*(5.6+i*.94),-.1,-.28,.92,.097,5.13);
      box(base,0xb7ac94,d*(5.6+i*.94),-.105,2.4,.93,.1,.19);
    }
  }
  for(let i=-16;i<=16;i++)box(base,ivory,i*1.25,-.149,5.49,.62,.01,.055);
  for(let i=-3;i<=3;i++)box(base,0xffe6bc,i*.47,-.004,2.65,.462,.056,.34);
  // A low brick boundary with two garden beds flanks the delivery gate.
  for(const d of [-1,1]){
    const x=d*3.06;
    box(base,0x94452c,x,.03,3.29,2.6,.24,.42);
    box(base,0xffdfae,x,.173,3.29,2.63,.068,.47);
    for(let i=0;i<10;i++){
      const dx=x+(i-4.5)*.24;
      mesh(base,leaf,i%2?0x4b883e:0x829e39,dx,.255,3.29,.44,.33,.41);
      mesh(base,leaf,[0xf77d25,0xfff7ac,0xe73957][i%3],dx,.38,3.37,.129,.15,.13);
    }
    for(const dx of [1.73,4.33]){
      box(base,accent,d*dx,.194,3.31,.29,.55,.31);
      box(base,ivory,d*dx,.492,3.31,.34,.087,.38);
      if(dx===1.73){
        cyl(base,blue,d*dx,.595,3.31,.165,.2);
        orb(base,cream,d*dx,.757,3.31,.26).material=lamp;
        cyl(base,blue,d*dx,.877,3.31,.27,.055);
      }
    }
  }
  if(id==="F1"){
    cyl(base,0xa84b2a,-3.62,1.63,-3.48,.48,3.56);
    for(const y of [2.28,2.98,3.27,3.42])cyl(base,y<3.3?0xffbe80:0x8e3724,-3.62,y,-3.48,.542,.085);
    cyl(base,0x513534,-3.62,3.47,-3.48,.346,.041);
  }
  // Stucco, arched opaque windows, sills and individually profiled roof tiles.
  box(base,0xf4c477,0,.91,-2.75,8.5,1.94,.27);
  box(base,blue,0,.15,-2.58,8.55,.29,.12);
  box(base,accent,0,.335,-2.57,8.57,.095,.15);
  box(base,0x763a24,0,1.91,-2.72,8.74,.14,.56);
  box(base,ivory,0,1.82,-2.495,8.66,.095,.14);
  for(let i=0;i<44;i++){
    const x=(i-21.5)*.199;
    const tile=cyl(base,roof[i%4],x,2,-2.76,.206,.73);
    tile.rotation.x=Math.PI/2-.23;
  }
  rod(base,roof[0],[-4.43,2.095,-3.09],[4.43,2.095,-3.09],.073);
  if(id==="F4"){
    for(const x of [-2.7,0,2.7]){
      const panel=group(base,x,2.13,-2.76);
      panel.rotation.x=-.23;
      box(panel,ivory,0,0,0,1.97,.055,.61);
      for(let j=0;j<5;j++)for(const dz of [-.137,.137])
        box(panel,j%2?0x385b83:0x416997,(j-2)*.377,.042,dz,.357,.043,.249);
    }
  }
  const xwall=-2.565;
  for(const x of [-3.28,-1.68,1.68,3.28]){
    for(const [w,h,z,col] of [[1.41,1.314,0,ivory],[1.22,1.19,.018,blue],[1.08,1.09,.033,blue]]){
      const o=mesh(base,arch,col,x,.475,xwall+z,w,h,1);
      if(z>.03)o.material=glass;
    }
    for(const dx of [-.18,.18])box(base,blue,x+dx,1.0,-2.519,.045,1.07,.037);
    box(base,blue,x,1.15,-2.505,1.13,.056,.04);
    box(base,0xffefca,x,.48,-2.51,1.48,.12,.19);
    for(let i=-2;i<=2;i++)box(base,ivory,x+i*.24,1.74-.07*i*i,-2.53,.145,.16,.075).rotation.z=-i*.34;
  }
  for(const x of [-4.13,-2.5,-.87,.87,2.5,4.13]){
    box(base,blue,x,.94,-2.56,.13,1.88,.18);
    for(const y of [.23,1.63])box(base,brass,x,y,-2.535,.205,.135,.234);
    if(Math.abs(x)!==2.5)continue;
    rod(base,iron,[x,1.86,-2.5],[x,1.86,-2.15],.04);
    cyl(base,iron,x,1.76,-2.15,.095,.21);
    cyl(base,brass,x,1.625,-2.15,.29,.105);
    cyl(base,blue,x,1.57,-2.15,.4,.06);
    orb(base,cream,x,1.506,-2.15,.32,.16,.32).material=lamp;
  }
  // The workshop can be identified by its product, even without reading the title.
  box(base,accent,0,1.055,-2.54,1.53,1.45,.12);
  for(const dx of [-.69,.69])box(base,brass,dx,1.05,-2.467,.032,1.33,.036);
  for(const [s,z,col] of [[1.36,-2.43,0x713b27],[1.29,-2.4,0xffc448],[1.1,-2.38,blue]]){
    cyl(base,col,0,1.23,z,s,.065).rotation.x=Math.PI/2;
  }
  const sample=product(base,{F1:"wrap",F2:"bow",F3:"rollers",F4:"track"}[id],"#f23e39");
  sample.scale.setScalar({F1:2.1,F2:1.55,F3:1.13,F4:1.5}[id]);
  const medallion=group(base,0,1.33,-2.11);
  medallion.add(sample);
  sample.position.set(0,-({F1:.12,F2:.28,F3:.25,F4:.26}[id])*sample.scale.x,0);
  sample.rotation.x=0;medallion.rotation.x=-.5;
  if(id==="F1")medallion.rotation.set(.27,0,.27);
  for(const d of [-1,1]){
    const x=d*4.135;
    box(base,accent,x,.052,0,.202,.16,5.1);
    box(base,ivory,x,.15,0,.21,.047,5.1);
    for(const z of [-2.32,-1.05,.26,1.58,2.33]){
      box(base,blue,x,.16,z,.215,.32,.21);
      box(base,brass,x,.333,z,.22,.056,.218);
    }
    // Paved service paths and crates outside the playing field.
    box(base,stone,d*4.74,-.154,0,1.1,.14,5.42);
    for(let i=0;i<15;i++)box(base,i%2?0xeed9b7:0xd9bf9f,d*4.74,-.072,-2.52+i*.36,1.07,.05,.35);
    for(const z of [-2.19,1.68]){
      cyl(base,red,d*4.72,.13,z,.59,.45);
      cyl(base,0xffb166,d*4.72,.32,z,.67,.092);
      for(let j=0;j<3;j++){
        const a=.87-.165*j;
        mesh(base,leaf,[0x286b4c,0x508942,0x90b844][j],d*4.73,.65+.34*j,z,a,.84,a);
      }
    }
    for(const z of [-1.23,.88]){
      box(base,red,d*4.65,.13,z,.55,.44,.53);
      for(let i=0;i<10;i++){
        const a=i*2.4,xx=d*4.67+.26*Math.cos(a),zz=z+.24*Math.sin(a);
        mesh(base,leaf,i%2?0x619c41:0x337044,xx,.39,zz,.34,.36,.33);
        mesh(base,leaf,[0xffb82b,0xfff0cf,0xff4768][i%3],xx,.555,zz,.17,.18,.17);
      }
    }
    for(const z of [-.49,.18]){
      const x=d*4.76;
      box(base,0xbc7544,x,.23,z,.7,.62,.62);
      for(const ofs of [-.25,.25]){
        box(base,0x794833,x,.23,z+ofs,.72,.68,.054);
        box(base,0xe2a05c,x+ofs,.23,z,.06,.65,.63);
      }
      box(base,0xf5c379,x,.56,z,.69,.038,.079).rotation.y=.74;
    }
  }
  return {light(dark){
    glass.color.set(0xb7e6ea).lerp(new T.Color(0xffbf55),dark);
    lamp.color.set(0xfff4bc).lerp(new T.Color(0xffdf7c),dark);
  },dispose(){glass.dispose();lamp.dispose();}};
}
