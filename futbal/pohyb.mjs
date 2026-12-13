// The goal plane is at ±19 m. After passing it, a shot travels into the net or wide.
export function lateralShot(from,direction,targetZ,x){
  const remaining=19-direction*from[0];
  const fraction=remaining<=0?1:Math.max(0,Math.min(1,direction*(x-from[0])/remaining));
  return from[1]+(targetZ-from[1])*fraction;
}

// The approved GLB has no skeleton. Bind its original vertices to pivots in model space.
// Players face +X. Split at the hips and shoulders, keeping the head and chest rigid.
export function bindPlayer(T,root){
  const limbs=[];
  root.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,src=g.attributes.position;
    const weights=[];
    for(let i=0;i<src.count;i++){
      const x=src.getX(i),y=src.getY(i),z=src.getZ(i),az=Math.abs(z);
      const arm=az>.194&&y<1.04&&y>.39;
      if(!arm&&y>.55)continue;
      weights.push({i,x,y,z,side:z>0?1:-1,arm,
        weight:arm?Math.min(1,(az-.194)*12+(1-Math.min(1,y/.9))):Math.min(1,(.55-y)*9)});
    }
    if(!weights.length)return;
    o.geometry=g.clone();
    const pos=o.geometry.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);
    limbs.push({pos,weights});
    o.frustumCulled=false;
  });
  let resting=true;
  return function move(stride=0,kick=0,raise=0,catching=0){
    const rest=!stride&&!kick&&!raise&&!catching;
    if(rest&&resting)return;
    resting=rest;
    for(const {pos,weights} of limbs){
      for(const {i,x,y,z,side,arm,weight} of weights){
        let X=x,Y=y,Z=z;
        if(arm){
          const angle=raise*1.67,dy=y-.935,dz=z*side-.207;
          Y=.935+dy*Math.cos(angle)+dz*Math.sin(angle);
          Z=side*(.207+dz*Math.cos(angle)-dy*Math.sin(angle));
          if(catching){
            // Fold both forearms towards the chest. Keep the glove centres a ball apart.
            const grip=catching*Math.min(1,Math.max(0,dz/.21));
            X+=grip*.19;Y+=grip*.13;Z-=side*grip*.335;
          }
        }else if(y<.285){
          const knee=Math.max(0,-side*stride)*.68+Math.max(0,-kick)*.62*(side>0?1:0);
          const dx=x-.026,dy=y-.285;
          X=.026+Math.cos(knee)*dx+Math.sin(knee)*dy;
          Y=.285-Math.sin(knee)*dx+Math.cos(knee)*dy;
        }
        const pivot=arm ? .93:.515;
        const turn=arm?-.55*stride*side-kick*.34*side:.57*stride*side+(side>0?kick:0);
        const dx=X,dy=Y-pivot;
        X=dx*Math.cos(turn)-dy*Math.sin(turn);
        Y=pivot+dx*Math.sin(turn)+dy*Math.cos(turn);
        pos.setXYZ(i,x+(X-x)*weight,y+(Y-y)*weight,z+(Z-z)*weight);
      }
      pos.needsUpdate=true;
    }
  };
}

export function grounding(T,scene){
  const disk=new T.CircleGeometry(1,24);
  const plane=(root,geo,color,height,opacity)=>{
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,toneMapped:false}));
    m.rotation.x=-Math.PI*.5;m.position.y=height;root.add(m);return m;
  };
  const ballShadow=plane(scene,disk,0x162f27,.018,.57);
  ballShadow.scale.set(.13,.115,1);
  const outer=new T.RingGeometry(.45,.61,36),inner=new T.RingGeometry(.48,.57,36);
  function circle(){
    const base=new T.Group(),rings=new T.Group();
    scene.add(base);base.add(rings);
    plane(base,disk,0x162f27,.014,.17).scale.set(.49,.30,1);
    plane(base,disk,0x162f27,.016,.28).scale.set(.32,.19,1);
    const shadow=plane(base,disk,0x162f27,.013,.17);
    shadow.scale.set(.23,.55,1);shadow.position.set(-.2,.013,.34);shadow.rotateZ(.59);
    plane(rings,outer,0x1a413c,.025,.78);
    const stripe=plane(rings,inner,0xffffff,.027,.985);
    return {base,rings,stripe};
  }
  return {circle,ballShadow};
}
