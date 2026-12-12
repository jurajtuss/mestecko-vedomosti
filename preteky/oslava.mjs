export function finishShow(T,scene,car,camera,renderer,sky,draw,available){
  let active=false,frame=0,audio=null,last='',elapsed=0,level=1;
  const party=new T.Group();scene.add(party);party.visible=false;
  const gold='#ffc041',ivory='#fff4c9',dark='#0f5862',red='#bf4430';
  function mesh(geo,color,x,y,z){
    const o=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
    o.position.set(x,y,z);party.add(o);return o;
  }
  const base=(r,h,y,k)=>mesh(new T.CylinderGeometry(r,r+.05,h,64),k,0,y,0);
  base(4,.54,.27,dark);base(3.96,.14,.56,gold);base(3.91,.1,.66,ivory);
  for(const [a,b,h,y,c] of [[.45,.48,.21,.81,dark],[.23,.36,.15,.98,gold],[.12,.12,.41,1.19,gold],[.55,.14,.81,1.77,gold],[.59,.59,.085,2.19,ivory]]){
    mesh(new T.CylinderGeometry(a,b,h,24),c,1.91,y,0);
  }
  for(const d of [-1,1])mesh(new T.TorusGeometry(.29,.048,8,20),gold,1.91+d*.44,1.84,0);
  mesh(new T.CylinderGeometry(.036,.05,3.55,9),dark,-1.89,2.48,-1.6);
  const flag=mesh(new T.PlaneGeometry(1.9,1.14,20,10),ivory,-.94,3.61,-1.6);
  const tex=document.createElement('canvas');tex.width=160;tex.height=100;
  const c=tex.getContext('2d');c.fillStyle='#fff9dc';c.fillRect(0,0,160,100);
  c.fillStyle='#16242d';for(let i=0;i<8;i++)for(let j=0;j<5;j++)if((i+j)%2)c.fillRect(i*20,j*20,20,20);
  flag.material.map=new T.CanvasTexture(tex);
  const count=140,dummy=new T.Object3D();
  const confetti=new T.InstancedMesh(new T.PlaneGeometry(.09,.16),new T.MeshBasicMaterial({side:T.DoubleSide}),count);
  const sparks=new T.InstancedMesh(new T.SphereGeometry(.077,5,3),new T.MeshBasicMaterial(),240);
  for(const batch of [confetti,sparks]){
    batch.frustumCulled=false;party.add(batch);
    for(let i=0;i<batch.count;i++)batch.setColorAt(i,new T.Color([red,ivory,gold,'#34c5ce','#ff6884'][i%5]));
  }
  function cheer(){
    if(!audio||!K5Save.raw()?.nastavenia.zvuk)return;
    const sr=audio.sampleRate,b=audio.createBuffer(1,sr*2,sr),a=b.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*Math.sin(i/a.length*Math.PI);
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1120;filter.Q.value=.74;
    src.buffer=b;src.connect(filter).connect(audio.destination);src.start();
    for(let i=0;i<23;i++){
      const voice=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime+Math.random()*.55;
      const base=260+Math.random()*490;voice.frequency.setValueAtTime(base,now);voice.frequency.linearRampToValueAtTime(base*1.58,now+.35);voice.frequency.linearRampToValueAtTime(base*.96,now+1.12);
      gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.013,now+.22);gain.gain.linearRampToValueAtTime(0,now+1.18);
      voice.connect(gain).connect(audio.destination);voice.start(now);voice.stop(now+1.2);
    }
  }
  function redraw(){
    const t=elapsed,angle=1.69*Math.PI*Math.min(1,t/5)+.52;
    const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
    camera.position.set(7.05*Math.sin(angle),23.65,7.05*Math.cos(angle));
    camera.lookAt(.2,21.48,0);camera.fov=w<h?64:45;camera.setViewOffset(w,h,w<h?0:w*.205,w<h?h*.035:0,w,h);
    sky(camera,t);
    const p=flag.geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,.15*(p.getX(i)+1)*Math.sin(5*p.getX(i)-6*t));p.needsUpdate=true;
    for(let i=0;i<count;i++){
      dummy.position.set(5*Math.sin(i*1.3+t*.34),6-(i*.37+1.38*t)%6,4*Math.cos(i*.84));
      dummy.rotation.set(i+t*2,t*3+i*.5,i);dummy.updateMatrix();confetti.setMatrixAt(i,dummy.matrix);
    }
    confetti.instanceMatrix.needsUpdate=true;sparks.visible=level===5;
    if(sparks.visible){
      for(let i=0;i<240;i++){
        const j=i%3,k=(t*.76+j/3)%1,r=Math.sqrt(k)*2.1,a=i*2.4;
        dummy.position.set(4.2*(j-1)+Math.cos(a)*r,4+j*.63+Math.sin(a)*r-1.3*k*k,-5+Math.cos(i)*r);
        dummy.scale.setScalar(1.5*(1-k));dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);
      }
      dummy.scale.setScalar(1);sparks.instanceMatrix.needsUpdate=true;
    }
    draw();
  }
  return {get active(){return active;},redraw,
    enableSound(){if(K5Save.raw()?.nastavenia.zvuk&&window.AudioContext){audio??=new AudioContext();audio.resume().catch(()=>{});}},
    start(token,l,calm){
      if(last===token)return;
      active=true;last=token;level=l;party.visible=true;party.position.y=20;
      car.position.set(-.37,20.72,.05);car.rotation.y=-.32;
      cheer();elapsed=calm?5:0;redraw();if(calm)return;
      let start;
      function turn(now){
        start??=now;elapsed=Math.min(5,(now-start)/1000);if(available()||elapsed===5)redraw();
        if(elapsed<5)frame=requestAnimationFrame(turn);
      }
      frame=requestAnimationFrame(turn);
    },
    stop(){cancelAnimationFrame(frame);active=false;party.visible=false;audio?.close();audio=null;}
  };
}
