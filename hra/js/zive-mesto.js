"use strict";
const MestoKresba = (() => {
  const cells=[[5, 39, 246, 212], [337, 5, 93, 246], [517, 72, 246, 179], [781, 5, 229, 246], [12, 261, 232, 246], [305, 261, 157, 246], [544, 261, 191, 246], [773, 273, 246, 234], [41, 517, 174, 246], [284, 517, 200, 246], [517, 664, 246, 99], [773, 664, 246, 99], [80, 773, 95, 246], [327, 773, 113, 246], [567, 773, 146, 246], [851, 773, 90, 246]];
  let sheet,loading;
  const frameCache=new Map(),layers=new Map();
  let outfit='',generation=0,images=[];
  function wardrobe(items){
    const keys=[items.kostym?'moon':items.tricko?'lagoon':'ochre'];
    if(items.ciapka && !items.kostym)keys.push('cap');
    if(items.okuliare)keys.push(items.kostym?'visor':'glasses');
    return keys;
  }
  function dressed(items){return outfit===wardrobe(items).join('/');}
  // Load only the worn layers. Keep the original painted figure usable if
  // a request fails, and never apply late responses to a newer selection.
  async function dress(items){
    const keys=wardrobe(items),stamp=++generation;
    for(const key of layers.keys())if(!keys.includes(key))layers.delete(key);
    if(dressed(items))return true;
    try{
      const selected=await Promise.all(keys.map(key=>{
        if(!layers.has(key))layers.set(key,MestoOstrov.picture('chodec-'+key));
        return layers.get(key);
      }));
      if(stamp!==generation)return false;
      for(const [i,image] of selected.entries()){
        if(image.frames?.length!==1461 || !image.frames.every(rect=>{
          if(!rect)return i>0;
          const [x,y,w,h,l,t]=rect;
          return x>=0 && y>=0 && l>=0 && t>=0 && w>0 && h>0 && x+w<=image.naturalWidth &&
            y+h<=image.naturalHeight && l+w<=120 && t+h<=156;
        }))throw Error('Neplatný atlas postavičky');
      }
      outfit=keys.join('/');images=selected;frameCache.clear();
      return true;
    }catch(error){
      if(stamp===generation){layers.clear();outfit='';images=[];frameCache.clear();}
      return false;
    }
  }
  function walkerFrame(i){
    if(!frameCache.has(i)){
      const oldest=frameCache.size>=24?frameCache.keys().next().value:null;
      const canvas=oldest===null?document.createElement('canvas'):frameCache.get(oldest);
      if(oldest!==null)frameCache.delete(oldest);
      else {canvas.width=120;canvas.height=156;}
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.clearRect(0,0,120,156);
      for(const image of images){
        const rect=image.frames[i];
        if(!rect)continue;
        const [x,y,w,h,l,t]=rect;
        ctx.drawImage(image,x,y,w,h,l,t,w,h);
      }
      frameCache.set(i,canvas);
    }
    return frameCache.get(i);
  }
  const cache=new Map();
  function load(){
    if (!loading) {
      loading = MestoOstrov.picture("ozdoby").then(image => { sheet = image; })
        .catch(error => { loading = null; throw error; });
    }
    return loading;
  }
  function oval(c,x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  function stroke(c,points,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.stroke();
  }
  // V37. Pás v pravom prízemnom okne haly. Kresba i pohyb používajú tie isté
  // rozmery, takže ani na najnižšej úrovni výrobok nepretne rám okna.
  function linka37(c,a,night,time,reduced,staticka){
    const {x,y,w,h,n,stage}=a,r=w/2,b=h/2,ink='#372f38',cream='#ffedbe',steel='#355369',brass='#d39349';
    c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round';
    const fill=(f,s,d=.19)=>{if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=d;c.stroke()}};
    const box=(x,y,w,h,f,s,k=.2,d=.19)=>{c.beginPath();c.roundRect(x,y,w,h,k);fill(f,s,d)};
    const dot=(x,y,r,f,s,d=.18,v=r)=>{c.beginPath();c.ellipse(x,y,r,v,0,0,Math.PI*2);fill(f,s,d)};
    const line=(s,d,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);fill(null,s,d)};
    const shade=(y1,y2,...list)=>{const g=c.createLinearGradient(0,y1,0,y2);list.forEach((v,i)=>g.addColorStop(i/(list.length-1),v));return g};
    const floor=b-2.27;
    if(staticka){
      // Zachovať klenbu vrátane odlesku. Za pásom je presvetlená dielňa.
      c.beginPath();c.roundRect(-r,-b,w,h,[n===2?3.9:.64,n===2?3.9:.64,.25,.25]);
      fill(night?shade(-b,b,'#9b6447','#ffcf75','#ffe692','#bb7445'):shade(-b,b,'#537489','#acdedf','#e3f3e5','#689497'),night?'#82594a':steel,.27);
      c.clip();
      for(const i of [-1,1]){
        const v=i*r*.55;line('#ffffff4a',.24,v,-b,v,floor);
        line('#fefdeb45',1,v-.1,-b,v-3,-b+5);
        box(i>0?r-1.6:-r,-b,1.6,h,shade(-b,b,'#3b4959','#658585','#38495c'),ink,.14);
        line('#f9c97e',.28,i*(r-1.55),-b,i*(r-1.55),b-1.8);
        for(let l=-1;l<=1;l++)dot(i*(r-.79),l*b*.49,.18,cream)
      }
      line('#34283f37',.52,-r,-b+.4,r,-b+.4);
      box(-r+.16,floor,w-.32,2.1,shade(floor,b,'#6b8882','#374859','#1d374d'),ink,.87);
      line(cream,.23,-r+.78,floor+.12,r-.78,floor+.12);
      for(const i of [-1,1]){
        dot(i*(r-1),floor+1.01,.71,brass,ink);
        dot(i*(r-1),floor+1.01,.32,cream,ink,.12)
      }
      line('#849495',.33,-r+2.32,floor+1.13,r-2.32,floor+1.13);
      dot(r-.76,-b+2.76,.49,stage>=3?'#7ceea9':'#ffaf4e',ink,.22);
      c.restore();return
    }
    const phase=reduced?.5:(time*.24+a.offset)%1;
    const scale=Math.min(1,(w-3.85)/10.48,(h-3.36)/7.75);
    const reach=r-1.93-5.22*scale;
    const px=(2*phase-1)*reach;
    // Rýchlosť remeňa a výrobku je zhodná. Na oboch koncoch sa výrobok stratí v bočných šachtách.
    const spacing=1.48;
    for(let i=-r+2.44+(reduced?0:(time*.48*reach)%spacing);i<=r-2.3;i+=spacing)
      line('#f6d79c',.23,i-.2,floor+.78,i+.2,floor+1.42);
    c.globalAlpha*=Math.min(1,phase*9,(1-phase)*9);
    c.translate(px,floor-.2);c.scale(scale,scale);
    dot(0,-.08,n===3?4.7:3.74,'#33223155',null,0,.39);
    if(n===1){
      c.translate(-.25,-2.62);c.transform(1,-.12,-.17,.92,0,0);
      box(-4.16,-2.07,8.32,4.52,'#572e27','#402028',.29,.34);
      line('#ce8055',.19,-3.93,2.06,3.8,2.06);
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        const u=-3.88+1.96*i,v=-1.87+1.89*j;
        box(u,v,1.76,1.66,shade(v,v+1.66,'#ce8653','#96422d','#63322a'),ink,.21,.15);
        line('#ffc483',.16,u+.25,v+.87,u+.25,v+.24,u+1.37,v+.24)
      }
    }else if(n===2){
      const fur=shade(-7,0,'#ffe2a1','#da914b','#aa552d');
      for(const i of [-1,1]){
        dot(1.81*i,-6.06,1.03,fur,ink,.26);dot(1.81*i,-6.06,.57,'#ac6542');
        dot(1.87*i,-2.41,.84,fur,ink,.22,1.17)
      }
      dot(0,-2.1,1.77,fur,ink,.23,1.88);dot(0,-1.91,1.12,'#ffdea2');
      for(const i of [-1,1]){dot(1.32*i,-.88,.97,fur,ink,.24,.84);dot(1.32*i,-.82,.5,'#81402d')}
      dot(0,-5,2.35,fur,ink,.28,1.99);dot(0,-4.41,1.13,'#fff0c1',null,0,.85);
      for(const i of [-1,1]){
        dot(i*1.04,-5.36,.27,ink);dot(i*1.09,-5.45,.077,'white');
        line('#b33435',.61,0,-3.25,.84*i,-3.45,.86*i,-2.99,0,-3.24)
      }
      dot(0,-4.67,.43,ink,null,0,.29);line(ink,.13,-.36,-4.13,0,-4.01,.36,-4.13);dot(0,-3.21,.34,'#ed5f50',ink,.13)
    }else if(n===3){
      for(const i of [-1,1]){
        c.save();c.translate(2.94*i,-2.03);
        dot(0,0,1.93,'#f1ffff55',ink,.44);
        c.rotate(reduced?0:time*reach*.48/1.93);
        for(let j=0;j<4;j++){line('#346375',.12,-1.72,0,1.72,0);c.rotate(Math.PI/4)}
        dot(0,0,.38,cream,steel);c.restore()
      }
      const frame=[-2.94,-2.03,-1.17,-4.38,1.97,-4.38,-.4,-2.03,-2.94,-2.03];
      for(const [color,d]of [[ink,.61],['#db5540',.32]]){
        line(color,d,...frame);line(color,d,-.4,-2.03,-1.46,-5.51);line(color,d,2.94,-2.03,1.68,-5.68,2.53,-5.8)
      }
      line(ink,.56,-2.28,-5.61,-.7,-5.61);line(ink,.36,1.98,-5.78,2.89,-5.92);
      dot(-.4,-2.03,.59,brass,ink,.21);line(ink,.24,-.39,-2,.18,-1.42,.65,-1.42)
    }else{
      const metal=shade(-7,0,'#fff2c4','#9cd8d0','#4c8b9b');
      for(let i of [-1,1]){
        box(i*1.14-.92,-1.04,1.84,.99,steel,ink);
        box(i*2.35-.42,-3.65,.84,2.24,brass,ink,.31);
        dot(i*2.35,-1.45,.57,metal,ink);
        dot(i*2.15,-5.02,.58,brass,ink)
      }
      box(-1.73,-3.97,3.46,2.93,metal,ink,.45,.26);
      line(ink,.29,0,-6.24,0,-7.03);dot(0,-7.04,.43,'#e64a38',ink);
      box(-2.17,-6.46,4.34,2.99,metal,ink,.68,.26);
      box(-1.75,-5.95,3.5,1.73,'#233c54',ink,.65);
      for(let i of [-1,1])dot(i*.83,-5.14,.33,'#f6ffe4');
      box(-1.13,-2.96,2.26,1.23,'#354658',ink);
      dot(-.49,-2.35,.27,'#faaa51');line('#c9efbc',.19,.08,-2.35,.74,-2.35)
    }
    c.restore()
  }

  // Jemná para má spoločné ústie a oddelené prúdy. Ich horný okraj sa
  // rozpúšťa skôr, než ďalší obláčik začne v komíne.
  function para37(c,x,y,night,t){
    c.save();c.translate(x,y-.16);
    const base=c.globalAlpha;
    const tuft=(u,v,r,alpha,turn)=>{
      c.save();c.translate(u,v);c.rotate(turn);c.scale(r,.88*r);
      const g=c.createRadialGradient(-.26,-.39,.09,0,0,1);
      const colors=night?['#c8ddeb','#8595b0','#53668496','#73859a00']:['#fff9e1','#f5e8ce','#c2b9aeaa','#aab8bf00'];
      g.addColorStop(0,colors[0]);g.addColorStop(.52,colors[1]);g.addColorStop(.83,colors[2]);g.addColorStop(1,colors[3]);
      c.globalAlpha=base*alpha*(night?.65:1);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    };
    c.beginPath();c.moveTo(-6,-28);c.lineTo(39,-28);c.lineTo(39,-2);c.lineTo(2.83,-.25);
    c.quadraticCurveTo(0,1.18,-2.83,-.25);c.closePath();c.clip();
    for(let j=10;j>=0;j--){
      const p=((t*.31+j/11)%1),a=p*6.2832,k=t*1.31-a*.79;
      const u=22*p*p+.91*Math.sin(k*1.3)*p, v=-18.7*p+3.46*p*p+1.39*Math.sin(k)*p;
      const r=2.15+5.33*p,opacity=(1-p*p)*Math.min(1,p*16)*.76;
      tuft(u,v,r,opacity,.26*Math.cos(k));
      tuft(u+r*.43*Math.cos(k),v-.53*r,r*.59,opacity*.85,-.35);
      tuft(u-r*.48,v+r*.03,r*.53,opacity*.65,.3)
    }
    tuft(0,-.54,2.41,.78,0);c.restore()
  }

  const products=new Map();
  function product(id){
    if(products.has(id))return products.get(id);
    const canvas=document.createElement("canvas");canvas.width=90;canvas.height=60;
    const c=canvas.getContext("2d");c.scale(3,3);
    const ink="#514439",gold="#d6a34f",blue="#367c84",light="#ecddaf";
    if(id==="F1"){
      c.translate(2,5);c.transform(1,-.09,-.12,1,0,0);
      c.fillStyle="#65402c";c.fillRect(1,1,24,12);
      for(let row=0;row<2;row++)for(let col=0;col<4;col++){
        const x=2+col*5.7,y=2+row*5;
        c.fillStyle="#a16442";c.fillRect(x,y,4.8,4);
        c.fillStyle="#c78e61";c.fillRect(x,y,4,.8);
      }
    }else if(id==="F2"){
      for(const x of [10,20])oval(c,x,3.5,2.7,2.7,ink);
      oval(c,15,13,5.3,5.3,gold);
      for(const x of [8,22])oval(c,x,12,2,3,gold);
      for(const x of [11,19])oval(c,x,17,2.9,2.1,ink);
      oval(c,15,6.5,6,5,gold);oval(c,15,8.5,3,2,light);
      for(const x of [13,17])oval(c,x,6,.7,.8,ink);
      oval(c,15,8,1,.7,ink);
    }else if(id==="F3"){
      for(const x of [7,23]){
        c.strokeStyle=ink;c.lineWidth=1.6;c.beginPath();c.arc(x,13,4.8,0,2*Math.PI);c.stroke();
      }
      stroke(c,[[7,13],[11,6],[15,13],[7,13]],blue,1.6);
      stroke(c,[[15,13],[20,6],[23,13]],blue,1.6);
      stroke(c,[[11,7],[20,6],[19,3],[22,3]],blue,1.3);
      stroke(c,[[8.5,5],[12,5]],ink,1.6);
    }else if(id==="F4"){
      stroke(c,[[15,4],[15,1.8]],ink,1.3);oval(c,15,1.5,1.2,1.2,gold);
      stroke(c,[[9,12],[6,15]],ink,2);stroke(c,[[21,12],[24,10]],ink,2);
      for(const x of [12,18])stroke(c,[[x,15],[x,18],[x-1.5,18]],ink,2);
      c.fillStyle=blue;c.fillRect(9.5,10,11,6);
      c.fillStyle=ink;c.fillRect(8,3.4,14,7.5);c.fillStyle="#81b3ae";c.fillRect(9,4.4,12,5);
      for(const x of [12,18])oval(c,x,6.5,1,1,ink);
      c.fillStyle=gold;c.fillRect(12,11.8,2.2,1.7);
    }
    products.set(id,canvas);return canvas;
  }
  function moonlight(c,spriteIndex){
    const {width,height}=c.canvas,im=c.getImageData(0,0,width,height),p=im.data;
    // Colour transfer sampled from corresponding pixels on the painted east coast by day and night.
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const j=4*(y*width+x);
      if(!p[j+3])continue;
      const r=p[j],g=p[j+1],b=p[j+2];
      p[j]=.51*r-.29*g+.29*b+1;
      p[j+1]=.07*r+.41*g+.18*b+1;
      p[j+2]=.09*r+.05*g+.64*b+12;
      // Keep the painted glass luminous while retaining the dark metal dividers.
      if(spriteIndex===6){
        const d=(x-95.5)/71,h=(y-170)/105;
        const inner=.62*Math.max(0,1-d*d-h*h)**2*Math.min(1,Math.max(0,(188-y)/18));
        p[j]+=(r-p[j])*inner;p[j+1]+=(g-p[j+1])*inner*.88;p[j+2]+=(b-p[j+2])*inner*.72
      }
      let light=0;
      if(spriteIndex===7 && x>=98 && x<=124 && y>=24 && y<=37){
        light=Math.max(0,Math.min(1,(g-100)/67,(g-r+36)/35));
      }else if(spriteIndex===1 && x>=44 && x<=86 && y>=57 && y<=86){
        light=Math.max(0,Math.min(1,(g-97)/75,(r-145)/65));
      }
      if(light){
        p[j]+=(255-p[j])*light;p[j+1]+=(219-p[j+1])*light;p[j+2]+=(147-p[j+2])*light;
      }
    }
    c.putImageData(im,0,0);
  }
  // RGB multipliers and offsets preserve the brushwork and shadows of each painted surface.
  const leafPalettes={
    jar:{day:[.83,1.13,.58,22,24,13],night:[.80,1.10,.70,6,9,9]},
    leto:{day:[.53,.97,.45,13,10,3],night:[.48,.94,.64,4,5,7]},
    jesen:{day:[1.28,.89,.45,0,0,0],night:[1.28,.89,.45,0,0,0]},
    zima:{day:[.64,.70,.78,99,99,99],night:[.64,.70,.78,35,35,35]}
  };
  function tintPlantPixel(p,j,palette,coverage){
    const l=.32*p[j]+.57*p[j+1]+.11*p[j+2];
    for(let channel=0;channel<3;channel++){
      const target=l*palette[channel]+palette[channel+3];
      p[j+channel]+=(target-p[j+channel])*coverage;
    }
  }
  function blossom(c,x,y,size,night){
    const petals=night?["#a494ac","#82778f"]:["#ffe1dc","#ecb3bd"];
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5-.7;
      oval(c,x+Math.cos(a)*size*.50,y+Math.sin(a)*size*.43,size*.44,size*.40,petals[i%2]);
    }
    oval(c,x,y,size*.24,size*.22,night?"#a9957e":"#e7b35b");
  }
  function coverFruit(c,night,spring){
    // Cover all six fruits with foliage from the same tree. Only spring adds blossoms.
    const leaf=document.createElement("canvas");leaf.width=87;leaf.height=29;
    const brush=leaf.getContext("2d");
    for(const [i,x,y] of [[0,111,46],[1,121,100],[2,174,85]]){
      brush.drawImage(c.canvas,x-14,y-14,29,29,i*29,0,29,29);
    }
    c.save();c.globalCompositeOperation="source-atop";
    for(const [x,y,r,i] of [[90,60,5,0],[156,143,4,1],[140,64,16,0],[93,87,15,2],[77,90,15,1],[164,116,16,1],[39,122,15,2],[178,137,12,0]]){
      c.save();c.beginPath();c.ellipse(x,y,r,r*1.05,0,0,Math.PI*2);c.clip();
      c.drawImage(leaf,i*29,0,29,29,x-r,y-r*1.05,2*r,2.1*r);c.restore();
      if(!spring || r<10)continue;
      blossom(c,x-r*.41,y+r*.18,r*.52,night);
      blossom(c,x+r*.37,y-r*.31,r*.40,night);
    }
    c.restore();
  }
  // Select leaves and grass in the matching daylight painting, even when shading the night version.
  function tintVegetation(c,reference,season,night,tree){
    const im=c.getImageData(0,0,reference.width,reference.height),pixels=im.data,day=reference.data;
    const redRatio=tree ? .88 : .75,palette=leafPalettes[season][night?"night":"day"];
    for(let j=0;j<pixels.length;j+=4){
      if(pixels[j+3]<192)continue;
      const r=day[j],g=day[j+1],b=day[j+2];
      const coverage=Math.min(1,(pixels[j+3]-192)/56,(g-redRatio*r)/Math.max(6,r*.11),
        (g*.68-b)/Math.max(8,g*.22));
      if(coverage<=0)continue;
      tintPlantPixel(pixels,j,palette,coverage);
    }
    c.putImageData(im,0,0);
  }
  const grounds=new Map();
  function seasonalGround(season,night){
    const key=season+(night?"-noc":"-den");
    if(!grounds.has(key)){
      const day=MestoOstrov.picture("rozsirenia-den");
      const painting=night?MestoOstrov.picture("rozsirenia-noc"):day;
      const prepared=Promise.all([day,painting]).then(([dayAtlas,atlas])=>{
        const tile=document.createElement("canvas");tile.width=168;tile.height=70;
        const c=tile.getContext("2d");c.drawImage(dayAtlas,0,70,168,70,0,0,168,70);
        const daylight=c.getImageData(0,0,168,70);
        if(night){c.clearRect(0,0,168,70);c.drawImage(atlas,0,70,168,70,0,0,168,70);}
        tintVegetation(c,daylight,season,night,false);
        return tile;
      }).catch(err=>{grounds.delete(key);throw err;});
      grounds.set(key,prepared);
    }
    return grounds.get(key);
  }
  // The decoration keeps its original carved stone and alpha silhouette.
  // Replace only the planting, before the existing day/night conversion.
  function winterPlanter(c){
    const {width:w,height:h}=c.canvas;
    const im=c.getImageData(0,0,w,h),a=im.data;
    const rim=x=>101.5-18*((x-120)/118)**2-.032*(x-120);
    for(let y=0;y<118;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      if(!a[i+3])continue;
      const lip=rim(x);
      if(y>lip && !(y<lip+15 && x>18 && x<103 && a[i+1]>a[i]*.87 && a[i+2]<a[i+1]*.65))continue;
      const tone=Math.max(0,Math.min(1,(a[i+1]+a[i]*.32)/310));
      a[i]=17+36*tone;a[i+1]=52+54*tone;a[i+2]=50+42*tone;
    }
    c.putImageData(im,0,0);
    let seed=470953;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function dab(x,y,rx,ry,r,color){
      c.beginPath();c.ellipse(x,y,rx,ry,r,0,Math.PI*2);c.fillStyle=color;c.fill()
    }
    c.save();c.globalCompositeOperation="source-atop";
    // Layer low fir tips from back to front. Snow settles on the upper side.
    for(const [x,y,r] of [[63,29,30],[110,20,34],[151,31,29],[198,42,31],[26,61,29],
      [80,55,33],[128,57,38],[171,62,27],[211,71,26],[52,82,27],[99,83,27],[153,82,26]]){
      for(let j=0;j<21;j++){
        const angle=(j/20-.5)*3.2;
        const dx=Math.sin(angle),dy=-Math.cos(angle);
        const length=r*(.54+.63*random());
        const sx=x+dx*length,sy=y+dy*length;
        dab((x+sx)/2,(y+sy)/2,length*.59,3.8,angle-Math.PI/2,["#1e5249","#386d58","#4a8069","#245e56"][j%4]);
        for(let i=1;i<=5;i++){
          const xx=x+dx*length*i/6,yy=y+dy*length*i/6;
          for(const dir of [-1,1])dab(xx+dx*2-dy*dir*2,yy+dy*2+dx*dir*2,5.5,1.35,
            angle-Math.PI/2+dir*.62,dir>0?"#598a6d":"#2f6456")
        }
      }
      const top=y-r*.53;
      const caps=Array.from({length:5},(_,j)=>[x+(j-2)*r*.31,top+(j-2)**2*r*.06+random()*3,r*(.26+random()*.17),r*(.14+random()*.18)]);
      for(const [dy,col] of [[3,"#8cb1bd"],[0,"#d1e4ee"],[-2,"#f7fcff"]]){
        for(const [u,v,a,b] of caps)dab(u,v+dy,a,dy<0?b*.74:b,(u-x)*.009,col);
      }
    }
    c.restore()
    // Some compositors round the edge alpha on each source-atop operation.
    // Preserve the purchased item's original silhouette down to the last byte.
    const top=c.getImageData(0,0,w,118),p=top.data;
    let changed=false;
    for(let i=3;i<p.length;i+=4)if(p[i]!==a[i]){p[i]=a[i];changed=true}
    if(changed)c.putImageData(top,0,0)
  }
  function tile(i,mods={}){
    const season=(i===3||i===2) ? mods.season || MestoTovar.selectedSeason(mods) : null;
    const winter=(i===3||i===2) && (season==="zima" || (!season && mods.winter));
    const relevant=i===12?["ciapka","tricko","okuliare"]:i===13?["okuliare"]:(i<=8)?["moonlight"]:[];
    const key=i+":"+relevant.filter(k=>mods[k]).join(",")+(i===2?(winter?":snow":season==="jesen"?":jesen":""):season?":"+season:winter?":winter-plain":"");
    if(cache.has(key)){
      const used=cache.get(key);cache.delete(key);cache.set(key,used);return used
    }
    const [x,y,w,h]=cells[i],can=document.createElement("canvas");can.width=w;can.height=h;
    const c=can.getContext("2d");c.drawImage(sheet,x,y,w,h,0,0,w,h);
    if(i===0){
      // Back the wooden slats inside the seat, keeping the open legs and pavement transparent.
      c.save();c.globalCompositeOperation="destination-over";c.fillStyle="#754724";
      c.beginPath();c.moveTo(65,123);c.lineTo(178,104);c.lineTo(222,120);c.lineTo(86,151);
      c.closePath();c.fill();c.restore();
    }
    if(mods.tricko && i===12){
      const im=c.getImageData(0,0,w,h),d=im.data;
      for(let j=0;j<d.length;j+=4){
        if(d[j+3]<60)continue;
        const u=(j/4%w)/w,v=Math.floor(j/4/w)/h,r=d[j],g=d[j+1],b=d[j+2];
        if(u>.31 && u<.7 && v>.32 && v<.57 && g>b*1.15 && r>g*.85){
          const l=.52*r+.37*g+.11*b;
          [d[j],d[j+1],d[j+2]]=[l*.46,l*1.08,l*1.20];
        }
      }
      c.putImageData(im,0,0);
    }
    if(i===2 && winter)winterPlanter(c);
    if(i===2&&season==='jesen'&&!winter){
      const autumn=c.getImageData(0,0,w,h),a=autumn.data;
      for(let k=0;k<4*w*Math.floor(h*.62);k+=4){
        if(!a[k+3])continue;
        const r=a[k],g=a[k+1],b=a[k+2];
        if(g>r*.94&&g>b*1.36){a[k]=g*1.33+14;a[k+1]=g*.76;a[k+2]=b*.83+6}
        else if(r>g*1.66&&r>b*1.4){a[k]=r*.94;a[k+1]=g*1.14+16;a[k+2]=b*.73}
      }
      c.putImageData(autumn,0,0)
    }
    if(i!==3 && i<=8 && mods.moonlight)moonlight(c,i);
    if(i===3 && (mods.moonlight || season || winter)){
      const reference=season && c.getImageData(0,0,w,h);
      if(mods.moonlight)moonlight(c,i);
      if(reference)tintVegetation(c,reference,season,mods.moonlight,true);
      if(season==="jar" || winter)coverFruit(c,mods.moonlight,!winter);
    }
    c.scale(w/100,h/100);
    if(i===12 && mods.ciapka){oval(c,50,9,19,6,"#245e78");oval(c,59,12,17,2,"#327e94");}
    if((i===12||i===13) && mods.okuliare){const y=i===13?21:18;for(const x of [43,57])oval(c,x,y,6.5,3,"#394c4d");stroke(c,[[43,y],[56,y]],"#604b37",1);}
    if(cache.size>=100)cache.clear();cache.set(key,can);return can;
  }
  function sprite(c,i,x,y,width,mods={},angle=0){
    if(!sheet)return;
    const s=tile(i,mods),height=width*s.height/s.width;
    c.save();c.translate(x,y);if(angle)c.rotate(angle);
    c.drawImage(s,-width/2,-height,width,height);c.restore();
  }
  function hangingCabin(c,x,y,width,night){
    // The underside of the two painted wheels crosses the centre at row 30 of 246.
    const image=tile(8,{moonlight:night}),scale=width/image.width;
    c.drawImage(image,x-width/2,y-30*scale,width,image.height*scale);
  }
  // Ground coordinates in the day/night island painting, from the author's placement map.
  const terminals={lower:{x:328,y:197,scale:1},upper:{x:448,y:89,scale:.76}};
  function polygon(c,points,fill){
    c.beginPath();c.moveTo(...points[0]);
    for(const point of points.slice(1))c.lineTo(...point);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  // The wheel centres in cell 8 are at (70,26) and (118,14).
  // Only the carriage follows the tangent. The suspension hangs vertically.
  function suspendedCabin(c,x,y,width,night,slope){
    const art=tile(8,{moonlight:night}),k=width/art.width;
    c.save();
    c.translate(x,y);
    c.scale(k,k);
    c.drawImage(art,0,42,art.width,art.height-42,-87,12,art.width,art.height-42);
    if(night){
      // Soft interior light through the original painted panes.
      c.save();c.translate(-87,-30);
      for(const [a,b,d,e] of [[15,29,10,26],[35,47,32,46],[60,95,59,96],[110,130,113,133],[139,155,142,161]]){
        polygon(c,[[a,123],[b,122],[e,174],[d,175]],"rgba(255,179,73,.56)");
        stroke(c,[[a+1,126],[b-1,125]],"rgba(255,221,139,.75)",3);
      }
      glow(c,86,149,98,47,"255,169,63",.18);
      c.restore();
    }
    stroke(c,[[1,-9],[1,15]],night?"#252b35":"#493b34",16);
    stroke(c,[[-3,-7],[-3,14]],night?"#697787":"#b7996a",3);
    c.rotate(Math.atan(slope)-Math.atan2(-12,48));
    c.drawImage(art,0,0,art.width,42,-87,-30,art.width,42);
    c.restore();
  }

  const chaletLayers=new Map();
  function mountainTerminal(c,point,night){
    const summit=point===terminals.upper,key=Number(summit)*2+Number(night);
    if(!chaletLayers.has(key)){
      const layer=document.createElement("canvas");
      layer.width=42*10;layer.height=32*10;
      const ctx=layer.getContext("2d");
      ctx.scale(10,10);ctx.translate(21,21);
      // The mountain platform faces the downhill approach.
      if(summit){ctx.translate(4.4,0);ctx.scale(-1,1);}
      paintChalet(ctx,summit,night);
      chaletLayers.set(key,layer);
    }
    const s=point.scale;
    c.drawImage(chaletLayers.get(key),point.x-21*s,point.y-21*s,42*s,32*s);
  }
  function paintChalet(c,summit,night){
    const tint=(a,b)=>night?b:a;
    const poly=(q,col)=>polygon(c,q,col),line=(q,col,w)=>stroke(c,q,col,w);
    const timber=tint("#754328","#373243"),sun=tint("#f9d18c","#a67c63");
    const edge=tint("#543523","#23293a"),snow=tint("#fffbed","#ccdbec");
    const stone=tint("#988674","#505570"),shade=tint("#72665b","#373e59");
    const glass=tint("#8ec9d5","#ffc05c"),cream=tint("#ffebba","#f1b067");
    const ramp=(a,b,top,base)=>{
      const fill=c.createLinearGradient(0,a,0,b);fill.addColorStop(0,top);fill.addColorStop(1,base);return fill;
    };
    c.lineJoin="round";
    if(summit){
// Lom skalného chrbta sa postupne stratí v pôvodnom snehu pod hornou stanicou.
const stone23=c.createLinearGradient(0,.3,0,10.76);
for(const [v,k] of [[0,1],[.55,1],[.88,.41],[1,0]])stone23.addColorStop(v,'rgba('+(night?'32,52,84,':'85,102,127,')+k+')');
poly([[-15.03,.22],[-10.6,1],[11,1],[16,1.52],[19,4.76],[15.4,6.65],[13.2,10.76],[-6.3,10.76],[-15,6.45],[-16.36,5.9]],stone23);
poly([[-15.4,2.1],[-13.65,.23],[-7.5,2.8],[-13.73,3.54],[-16.28,5.11]],snow);
poly([[-12.7,3.44],[-5,4.7],[-2.2,7.23],[-9.5,6.2]],shade);
poly([[6.4,4.8],[13.48,.5],[17.7,3.71],[14.5,2.9],[13.2,4.72],[9.2,4.98],[7,7.66]],snow);
line([[-14.5,4.6],[-11.3,4],[-8.75,4.48]],snow,.57);
    }
    // A low rock terrace beneath the suspended car, with the ground contact in shadow.
    oval(c,.4,2.1,14.8,3.8,night?"rgba(18,24,44,.45)":"rgba(62,43,30,.32)");
    poly([[-14,.2],[-9,-3],[10,-4],[14,1],[9,6],[1,7.9],[-6,6.1],[-12,4]],shade);
    for(const [x,y,w,h] of [[-12,2,4,3.6],[-8,4,4,3],[-3,5.4,4,3.3],[2,5.8,3,3.1],[6,5.5,4,2.5],[10,4,3,3.3],[13,1.3,2.3,2.9]]){
      poly([[x-w,y+.4],[x-w*.5,y-h*.61],[x+.6,y-h],[x+w,y-.35],[x+w*.48,y+h*.54],[x-1,y+h*.5]],stone);
      poly([[x-w,y+.4],[x-w*.5,y-h*.61],[x+.6,y-h],[x-.2,y-.6]],summit?snow:tint("#dfba7d","#6c738a"));
      poly([[x+.7,y-h],[x+w,y-.35],[x+w*.48,y+h*.54],[x-.3,y+h*.46],[x+.4,y-.6]],shade);
    }
    function pine(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      line([[0,0],[0,-5]],timber,.9);
      for(let j=0;j<3;j++){
        const a=-1.1-j*2.7,w=3.1-j*.55;
        poly([[-w,a-.4],[0,a-6.5],[w,a-.5],[0,a+.55]],tint("#285347","#152e42"));
        poly([[-w,a-.4],[0,a-6.5],[-.2,a-1.6],[-1.3,a-.7]],tint("#65935a","#46677b"));
        line([[-w+.3,a-.8],[-1.2,a-1.2]],tint("#bbba63","#547d8a"),.24);
      }
      c.restore();
    }
    if(!summit){pine(-13,0,1.25);pine(-14.7,1.8,.67);pine(12.2,-2,.68);}
    // The small gable faces the viewer, the long wall recedes to the right.
    poly([[-12,-1],[-12,-10],[-5.7,-16.2],[1,-10],[1,1]],ramp(-11,1,tint("#c3844b","#544353"),tint("#ffe1a0","#9c745a")));
    poly([[1,1],[1,-10],[11,-12],[11,-2]],tint("#a65d36","#443848"));
    for(let i=0;i<6;i++)line([[-11.9,-8.6+1.35*i],[1,-7+1.35*i],[10.9,-9.6+1.35*i]],night?"rgba(34,28,44,.32)":"rgba(146,81,39,.32)",.21);
    for(const [x,y] of [[-11.7,-1],[-.1,.5],[10.6,-2]]){
      line([[x,y],[x,y-9.6]],timber,1.05);line([[x-.35,y],[x-.35,y-9.6]],sun,.24);
    }
    poly([[1.7,-8.4],[9.6,-10.5],[9.6,-2],[1.7,.3]],edge);
    for(let i=0;i<3;i++)line([[2.5+i*2.1,-.4-i*.5],[2.5+i*2.1,-7.7-i*.5]],tint("#494643","#212738"),.28);
    line([[2.2,-6.8],[9.2,-8.6]],timber,.52);
    line([[9,-1.7],[9,-8.5]],timber,.55);
    line([[8.4,-8.55],[8.4,-6.8]],edge,.39);
    oval(c,8.4,-6.5,.72,.92,edge);oval(c,8.4,-6.5,.51,.69,cream);
    if(night)glow(c,8.4,-6.5,3.8,4,"255,173,68",.56);
    function pane(x,y,w,h){
      c.save();c.translate(x,y);c.transform(1,.119,0,1,0,0);
      c.fillStyle=edge;c.fillRect(-.44,-.45,w+.88,h+.94);
      c.fillStyle=ramp(0,h,glass,night?"#ffe99b":"#4d8697");c.fillRect(0,0,w,h);
      line([[.2,h*.51],[w*.58,.2]],night?"#ffeda1":"#d7f0e2",.33);
      line([[w*.5,0],[w*.5,h]],timber,.29);line([[0,h*.45],[w,h*.45]],timber,.29);
      line([[-.7,h+.5],[w+.68,h+.5]],cream,.43);
      if(night)glow(c,w/2,h/2,w*1.25,h*1.16,"255,169,59",.26);
      c.restore();
    }
    pane(-10.2,-7.9,3.55,3.94);pane(-5.3,-7.26,3.45,3.89);
    line([[-11.8,-9.6],[.6,-8.1]],timber,.92);
    line([[-11.6,-9.03],[.3,-7.65]],sun,.18);
    line([[-5.8,-15.4],[-5.8,-9.1]],timber,.69);
    for(const x of [-10.7,-.9])line([[x,-9.4],[-5.8,-12.4]],timber,.6);
    oval(c,-5.8,-11.3,1.48,1.48,edge);oval(c,-5.8,-11.3,1.06,1.06,glass);
    line([[-6.85,-11.3],[-4.8,-11.3]],timber,.3);line([[-5.8,-12.35],[-5.8,-10.3]],timber,.3);
    const roof=tint("#b74727","#6a3941"),tileLight=tint("#ff9752","#a96358");
    const ridge=[-6,-16.9],peak=[4.8,-19.1],hip=[13.2,-11.1],eave=[1.6,-8.5];
    poly([[-14,-9.7],ridge,peak,hip,eave,[-6,-15.9]],edge);
    poly([ridge,peak,hip,eave],ramp(-18,-9,tileLight,roof));
    for(let i=1;i<=5;i++){
      const u=i/5,ax=-6+u*7.6,ay=-16.9+u*8.4;
      line([[ax,ay],[4.8+8.4*u,-19.1+8*u]],tint("#973722","#482e40"),.28);
      line([[ax,ay-.3],[4.8+8.4*u,-19.4+8*u]],tileLight,.15);
      for(let j=0;j<6;j++){
        let dx=1.3+j*1.78-(i%2)*.7;
        line([[ax+dx,ay-dx*.218],[ax+dx-1.1,ay-dx*.218-1.17]],roof,.18);
      }
    }
    line([[-14,-9.4],ridge,eave,hip],edge,1.34);
    line([[-14,-9.85],ridge,eave,hip],sun,.59);
    line([ridge,peak],tileLight,.84);
    if(summit){
      poly([[-6,-16.8],[4.9,-19.5],[9.9,-14.4],[8.4,-14.6],[6.1,-15.2],[4,-13.6],[1.7,-14.1],[-.5,-12.6],[-2.4,-12.9]],tint("#d9e7ea","#849ebc"));
      line([[-13.9,-10.2],[-6.1,-17.35],[4.7,-19.65],[8,-16.2]],snow,1.1);
      line([[-5.9,-17.1],[-2.4,-13.4]],snow,.85);
      line([[-3.4,-15.8],[1,-16.95],[5.3,-17.7]],snow,.35);
      line([[2.1,-15.4],[5.2,-16.1]],snow,.32);
      line([[3.5,-9.5],[6.2,-10],[9.1,-10.5]],snow,.69);
    }
    // A timber landing below the open cable entrance.
    poly([[-12.6,-1.7],[.7,.15],[12.5,-2.8],[12.6,1.5],[4.4,4.35],[-12.6,1.7]],timber);
    poly([[-12.6,-1.7],[.7,.15],[12.5,-2.8],[12.6,.6],[4.4,3.3],[-12.6,.75]],sun);
    for(let i=0;i<7;i++)line([[-11+i*2,-1+i*.12],[-9+i*2,1.1+i*.31]],timber,.19);
    for(const x of [-12.2,-9.2,-6.2,-3.2,-.2])line([[x,.9+(x+12)*.15],[x,-1.35+(x+12)*.15]],edge,.53);
    line([[-12.45,-1.58],[-.1,.27]],timber,.75);line([[-12.45,-1.86],[-.1,-.01]],cream,.27);
    line([[-12.5,1.6],[4.4,4.28],[12.5,1.55]],edge,.65);
    for(const x of [9.6,12.36])line([[x,1.58-(x-9.6)*.31],[x,-.3-(x-9.6)*.31]],timber,.48);
    line([[9.5,-.35],[12.48,-1.34]],timber,.59);
    line([[9.5,-.5],[12.48,-1.49]],summit?snow:cream,.25);
    if(!summit)pine(-10.5,3.1,.57);
  }
  function cableCar(c,p,night){
    const {lower,upper}=terminals;
    const ax=lower.x+5,ay=lower.y-8,bx=upper.x,by=upper.y-7;
    const span=bx-ax,rise=by-ay,sag=3;
    c.save();
    mountainTerminal(c,upper,night);
    mountainTerminal(c,lower,night);
    c.beginPath();c.moveTo(ax,ay);
    c.quadraticCurveTo(ax+span/2,ay+rise/2+2*sag,bx,by);
    c.strokeStyle=night?"#273344":"#3f3934";c.lineWidth=.99;c.stroke();
    c.strokeStyle=night?"#879fb6":"#b09876";c.lineWidth=.31;c.stroke();
    for(const [x,y,r] of [[ax,ay,1],[bx,by,.76]]){
      oval(c,x,y,1.56*r,1.56*r,night?"#252438":"#4b382d");
      oval(c,x,y,1.17*r,1.17*r,night?"#7a8399":"#bd9165");
      oval(c,x,y,.66*r,.66*r,night?"#424153":"#874e2f");
    }
    const dock=1-Math.min(1,Math.min(p,1-p)*16);
    if(dock>0){
      const high=p>.5;
      c.save();c.globalAlpha=.38*dock;
      oval(c,high?bx:ax,high?by+10.8:ay+13.6,high?4.7:5.6,high ? .92 : 1.15,"#302135");
      c.restore();
    }
    suspendedCabin(c,ax+span*p,ay+rise*p+4*sag*p*(1-p),11.5-2.7*p,night,(rise+4*sag*(1-2*p))/span);
    c.restore();
  }
  // Use the same tower and launch apron at every stage of the town's development.
  const launchSite={x:771,y:178,towerUnit:window.MESTO_DATA.parts["05/5/body"].h*.75};
  const launchArt=new Map();
  function northernHeadland(c,night){
    // Push the existing painted shore into the sea. Its rock, grass, night palette
    // and waterline stay continuous at both ends and across the neck of the headland.
    const x0=737,y0=156,w=62,h=56;
    const original=c.getImageData(x0,y0,w,h),land=c.createImageData(w,h);
    for(let x=0;x<w;x++){
      const edge=Math.max(0,Math.min(1,x/14,(w-1-x)/7));
      const extension=(19.5+1.5*Math.sin(x*.18))*edge*edge*(3-2*edge);
      let shore=0;
      const waterContrast=night?34:19;
      while(shore<h-1){
        const row=(shore*w+x)*4;
        if(original.data[row+2]-original.data[row+1]<waterContrast)break;
        shore++;
      }
      for(let y=0;y<h;y++){
        const envelope=y<12 ? y/12 : (h-1-y)/(h-1-12);
        const sample=Math.min(h-1,y+extension*envelope);
        const row=Math.floor(sample),a=(row*w+x)*4,b=(Math.min(row+1,h-1)*w+x)*4;
        const dest=(y*w+x)*4,f=sample-row;
        const cover=Math.max(0,Math.min(1,sample-shore+1));
        for(let k=0;k<4;k++){
          const raised=original.data[a+k]*(1-f)+original.data[b+k]*f;
          land.data[dest+k]=original.data[dest+k]*(1-cover)+raised*cover;
        }
      }
    }
    c.putImageData(land,x0,y0);
    // Both northern road paintings share this paved junction. Fade the last
    // few cobbles into the original road, keeping its painted southern edge.
    c.save();
    const pavement=c.createLinearGradient(777,185,796,207);
    pavement.addColorStop(0,night?"#718094":"#d1bf9f");
    pavement.addColorStop(.73,night?"#68788d":"#d8c3a1");
    pavement.addColorStop(1,night?"rgba(104,120,141,0)":"rgba(216,195,161,0)");
    c.beginPath();c.moveTo(772,177.8);
    c.bezierCurveTo(773,186.5,777.8,190.3,783.8,194.3);
    c.bezierCurveTo(790,198.6,792,201.8,792.8,206.1);
    c.lineTo(797.2,206.6);
    c.bezierCurveTo(796.5,199,791,195.5,786.5,192.5);
    c.bezierCurveTo(780.3,188.3,776.8,184.8,776.3,177.5);
    c.closePath();c.fillStyle=pavement;c.fill();
    c.beginPath();c.moveTo(772.4,179);
    c.bezierCurveTo(773.2,186,777.6,190.3,784.3,194.8);
    c.quadraticCurveTo(791.8,200.1,792.7,204.8);
    c.strokeStyle=night?"rgba(139,157,167,.57)":"rgba(249,221,172,.85)";c.lineWidth=.8;c.stroke();
    c.restore();
  }
  function spaceport(night,scale=4,detail=false){
    const key=scale+(night?'n':'d')+(detail?'map':'');
    if(launchArt.has(key))return launchArt.get(key);
    const art=document.createElement("canvas"),h=launchSite.towerUnit;
    art.width=60*scale;art.height=Math.ceil(h+27)*scale;
    const c=art.getContext("2d");c.scale(scale,scale);c.translate(30,h+17);
    const shadow=night?"#324053":"#586568",steel=night?"#7e929e":"#acb6b4";
    const brace=night?"#879aa1":"#a4b0b0",concrete=night?"#6a7984":"#cfbf9e";
    // Only the paved apron is under the buildings. The headland itself belongs to the map.
    polygon(c,[[-23,1],[-16,-5.5],[11,-6.4],[22,-2],[18,2.7],[-4,4.2],[-18,3.1]],concrete);
    stroke(c,[[-20,1.5],[-5,3.2],[16,2]],night?"#7e8b94":"#e2d2b4",.7);
    if(detail){
      c.save();c.lineJoin="round";
      polygon(c,[[-23,1],[-16,-5.5],[11,-6.4],[22,-2],[18,2.7],[-4,4.2],[-18,3.1]],concrete);
      c.strokeStyle=night?"#27394d":"#856448";c.lineWidth=.27;c.stroke();c.clip();
      const shade=c.createLinearGradient(-7,-6,-6,4);
      shade.addColorStop(0,night?"#c3d6e855":"#ffffdf9c");
      shade.addColorStop(1,night?"#222e4c4a":"#674f3526");
      c.fillStyle=shade;c.fillRect(-24,-7,48,12);
      const joint=night?"#2d405975":"#75583970";
      for(let j=-4;j<4;j+=2.6)stroke(c,[[-23,j+.6],[23,j-.6]],joint,.14);
      for(let i=-16;i<=17;i+=5.5)stroke(c,[[i,-6],[i+1,4]],joint,.13);
      stroke(c,[[-22,.3],[-17,2.15],[-4,3.35],[17.5,1.9],[21.4,-2]],night?"#dbb97c":"#fff0c1",.39);
      polygon(c,[[-18,-2],[-12,-2],[1,1],[-5,2],[-20,0]],"#1727384a");
      c.restore()
    }
    for(const [x,y] of [[10,.5],[14,.2],[18,-.3]]){
      c.fillStyle=steel;c.fillRect(x-1.45,y-5.2,2.9,5.2);
      oval(c,x,y-5.2,1.45,1,night?"#9ba9ae":"#e1ded1");
      stroke(c,[[x+.8,y-4.3],[x+.8,y-.2]],shadow,.5);
    }
    polygon(c,[[-24,-2],[-19,-3.4],[-14,-2],[-14,.8],[-20,2],[-24,.6]],shadow);
    polygon(c,[[-24,-2],[-19,-4],[-14,-2.3],[-20,-.9]],steel);
    // Four columns, crossed braces, lift rails and the two projecting catch arms.
    const towerTop=-h*1.035;
    polygon(c,[[-19.8,towerTop],[-17,towerTop-1.5],[-12,towerTop],[-12,-1],[-19,-1]],night?"#364b5d":"#6a7b80");
    for(let y=-4;y>towerTop+6;y-=6.7){
      stroke(c,[[-19.1,y],[-12.8,y-6.2],[-19.1,y-6.2],[-12.8,y]],brace,.56);
      stroke(c,[[-19.5,y],[-12.1,y]],shadow,.72);
    }
    for(const x of [-19.6,-16.7,-12.1])stroke(c,[[x,-1],[x,towerTop]],x===-19.6?steel:shadow,.92);
    stroke(c,[[-20.3,towerTop-.8],[-11.6,towerTop-.8]],steel,1.8);
    stroke(c,[[-18,towerTop-1],[-18,towerTop-5]],shadow,.7);
    // The long, open service platform crosses the upper ship in the IFT-5 reference.
    const deck=-h*.91;
    stroke(c,[[-16,deck],[11,deck]],shadow,1.2);
    stroke(c,[[-15,deck+3.5],[10,deck+3.5]],brace,.72);
    for(let x=-14;x<10;x+=4.8)stroke(c,[[x,deck],[x+4.4,deck+3.4],[x+4.4,deck]],shadow,.59);
    stroke(c,[[-13,deck+11],[-6,deck+3.5]],steel,.85);
    polygon(c,[[-18,-h*.65],[-10,-h*.65],[-4,-h*.59],[-3.8,-h*.575],[-12,-h*.62],[-18,-h*.62]],shadow);
    stroke(c,[[-16,-h*.63],[-9,-h*.62],[-3,-h*.59]],steel,1);
    // The apron stays visible below the engines. The side arm carries the stack above it.
    const clearance=13,stackScale=.86,seatY=-clearance-5.5*stackScale;
    oval(c,1,.8,5.8,1.05,night?"rgba(23,36,48,.49)":"rgba(86,78,66,.30)");
    polygon(c,[[-17,seatY+1],[-15,seatY+8.5],[-5,seatY+1.7],[-4.6,seatY],[-14.5,seatY+5.4]],shadow);
    polygon(c,[[-16.8,seatY-1.7],[5.5,seatY-2.5],[6.3,seatY-.5],[-16.8,seatY+1.2]],steel);
    c.save();c.translate(0,-clearance);c.scale(stackScale,stackScale);
    // Full Starship stack. A continuous steel cylinder joins the ship and Super Heavy.
    const body=c.createLinearGradient(-6.2,0,6.2,0);
    const colors=night?["#556c7e","#9eafba","#c5ced0","#8299a9","#526679"]:["#748991","#b4c3c5","#f4f2d8","#aab8bb","#687c85"];
    [0,.17,.35,.7,1].forEach((at,i)=>body.addColorStop(at,colors[i]));
    const split=-h*.57,base=-2.2,cap=-h;
    const shield=c.createLinearGradient(-1,0,6.3,0);
    shield.addColorStop(0,night?"#4c626f":"#68777e");
    shield.addColorStop(.35,night?"#304250":"#3c4a52");
    shield.addColorStop(1,night?"#222f40":"#2e3942");
    const shieldEdge=night?"#526575":"#687880";
    const presah=detail?.5:0;
    c.fillStyle=body;c.fillRect(-6.2,split-presah,12.4,base-split+presah);
    c.beginPath();c.moveTo(-6.2,split);c.lineTo(-6.2,cap+20);
    c.bezierCurveTo(-6.2,cap+12,-3.1,cap+4.1,.2,cap);
    c.bezierCurveTo(3.9,cap+4.9,6.2,cap+13,6.2,cap+20);
    c.lineTo(6.2,split);c.closePath();c.fillStyle=body;c.fill();
    c.beginPath();c.moveTo(.2,cap);c.bezierCurveTo(-2.8,cap+5.5,-1.3,cap+14,-1.05,cap+22);
    c.lineTo(.8,split-.9);c.lineTo(6.2,split-.9);c.lineTo(6.2,cap+20);
    c.bezierCurveTo(6.2,cap+13,3.9,cap+4.9,.2,cap);c.fillStyle=shield;c.fill();
    // The small forward flaps and broad aft flaps define the silhouette at map scale.
    for(const side of [-1,1]){
      const flap=side===1?shield:steel,edge=side===1?shieldEdge:shadow;
      polygon(c,[[side*4.2,cap+10],[side*8.4,cap+17],[side*9.5,cap+22],[side*5.5,cap+19]],flap);
      stroke(c,[[side*4.2,cap+10],[side*8.4,cap+17],[side*9.5,cap+22]],edge,.58);
      polygon(c,[[side*5.7,split-22],[side*9.4,split-15],[side*13,split-2.3],[side*11.9,split+.7],[side*5.7,split-3]],flap);
      stroke(c,[[side*5.7,split-22],[side*9.4,split-15],[side*13,split-2.3]],edge,.82);
    }
    for(let y=cap+24;y<base-1;y+=3.15){
      const metalWidth=y<split?.3:5.8;
      stroke(c,[[-5.8,y],[metalWidth,y+.1]],night?"rgba(48,69,85,.34)":"rgba(66,88,94,.34)",.40);
    }
    // Open band at stage separation and a pair of folded grid fins below it.
    c.fillStyle=shadow;c.fillRect(-6.2,split,12.4,2.9);
    for(let x=-5;x<5.5;x+=2.1)stroke(c,[[x,split+.35],[x,split+2.6]],steel,.65);
    for(const side of [-1,1]){
      polygon(c,[[side*5.6,split+4.5],[side*8,split+5.5],[side*8.4,split+10],[side*5.8,split+8.2]],shadow);
    }
    stroke(c,[[-4.6,split+12],[-4.6,base-4]],steel,.65);
    for(const x of [-4,0,4])polygon(c,[[x-.65,base],[x+.65,base],[x+1.05,0],[x-1.05,0]],shadow);
    c.restore();
    stroke(c,[[-16.7,seatY-.6],[-8,seatY+.2],[-4,seatY+1.1],[-1.2,seatY+.7]],shadow,1.65);
    stroke(c,[[-16.7,seatY-1.2],[-8,seatY-.6],[-3.8,seatY+.3]],steel,.65);
    if(night){
      oval(c,-18,towerTop-5,.75,.65,"#e98767");
      for(const x of [-21,13,18])oval(c,x,-.6,.53,.5,"#f2ce8c");
    }
    launchArt.set(key,art);return art;
  }
// Pobrežie a priestorový objekt majú oddelené plátna. Oceán, oblaky a pohyb
// na oblohe sú za nimi, mestské budovy a ich vybavenie ostávajú vpredu.
function pripravBreh(m){
  const n=m.night,items=m.options.items,season=MestoTovar.selectedSeason(items),
    ice=season==='zima'||(!season&&m.options.winter),autumn=season==='jesen';
  const hd=3,x0=729,y0=154,w=103,h=61;
  const cape=document.createElement('canvas');cape.width=w*hd;cape.height=h*hd;
  const g=cape.getContext('2d');g.setTransform(hd,0,0,hd,-x0*hd,-y0*hd);
  g.lineJoin='round';g.lineCap='round';
  const C=(day,night)=>n?night:day,stone=C('#836348','#30364e'),sand=C('#ecc899','#66708b'),
    chalk=ice?C('#f7fbff','#a2b9d1'):C('#ffe7b0','#929ab1'),dark=C('#60492f','#202539');
  const paint=(path,f,s,d=.25)=>{
    const p=new Path2D(path);
    if(f){g.fillStyle=f;g.fill(p)}
    if(s){g.lineWidth=d;g.strokeStyle=s;g.stroke(p)}
    return p;
  };
  const grad=(x,y,j,k,...colors)=>{
    const a=g.createLinearGradient(x,y,j,k);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
  };
  let seed=38127;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Koniec hlavnej ulice pod prípojkou. Obruba sleduje pobrežie až za odbočku.
  if(m.levels['09']){
    const rim='M796.3 185 Q800 192 808 191.5 Q819 190.6 830 193';
    const end=paint(rim+' L831 206 L793 212 L793 188Z',grad(811,191,812,210,
      C('#f4d5a4','#66718f'),C('#e6bb90','#535f7e'),C('#deb785','#546483')));
    g.save();g.clip(end);
    for(let i=0;i<6;i++)for(let j=0;j<7;j++){
      const x=796+j*5.45+i%2*2.7-i*.78,y=191.5+i*3;
      const tile='M'+x+' '+y+'l5.45 0 -.74 3 -5.46 0Z';
      paint(tile,(j+2*i)%5===0?'#ffe9b530':'#6d403508',C('#8a5f4145','#222c463d'),.14)
    }
    g.restore();
    paint(rim,null,stone,1.94);paint(rim,null,chalk,1.4);
    g.setLineDash([.15,3.8]);paint(rim,null,stone,1.38);g.setLineDash([]);
  }
  const lip='M735 193 L741 186 L742 181 L745 178 L745 175 Q748 170 751 169 L757 167 L766 167 L769 165.8 L781 165.6 L788 167 L792 169 L794 174 L796 176 L796.5 180 L799 183 Q800 190 809 193';
  paint(lip,null,C('#cee9d9a6','#56759a96'),2.15);
  paint(lip,null,C('#fffcdaa8','#8ca8ba86'),1);
  // Sklon pobrežia za terasou.
  const rock=paint(lip+' Q800 200 793 203 L739 199Z',grad(743,168,746,196,C('#caa774','#515973'),C('#756552','#2d3852'),C('#9f865f','#3c4259')),dark,.32);
  g.save();g.clip(rock);
  for(let i=0;i<64;i++){
    const x=735+rnd()*72,y=166+rnd()*31,w=1+rnd()*3,h=1.6+rnd()*4;
    polygon(g,[[x-w,y+h*.55],[x-w*.6,y],[x,y-h*.26],[x+w*.7,y+h*.15],[x+w,y+h],[x-w,y+h]],C('#66523e','#222f44'));
    polygon(g,[[x-w,y+h*.55],[x-w*.6,y],[x,y-h*.26],[x+w*.7,y+h*.15],[x,y+h*.31]],ice?chalk:C('#e7c591','#69738d'));
    polygon(g,[[x-w,y+h*.55],[x,y+h*.31],[x-w*.25,y+h],[x-w,y+h]],C('#ab936b','#485469'));
  }
  g.restore();
  const grass=ice?[C('#fbffff','#aabbd2'),C('#c8dfea','#728bac'),C('#e3edf3','#899fb5')]:
    autumn?[C('#e6ad3b','#99744c'),C('#a0762c','#735342'),C('#bb9d44','#875c38')]:
    [C('#b5bd46','#486455'),C('#6e9037','#25433f'),C('#acb34a','#455848')];
  const lawn=paint('M734 193 Q741 191 744 184 Q749 169 763 169 Q789 166 792 174 Q796 191 806 194 Q802 201 797 208 L787 211 L736 204Z',grad(773,171,770,205,...grass),C('#746134','#263043'),.29);
  g.save();g.clip(lawn);
  for(let i=0;i<295;i++){
    const x=736+rnd()*68,y=169+rnd()*40;
    oval(g,x,y,rnd()*1.02+.14,.12+rnd()*.23,i%2?'#ffedbd42':'#202f441f')
  }
  const route='M774 178 C776 191 794 187.5 799 200 Q800 203 800 208';
  paint(route,null,dark,5.63);paint(route,null,chalk,5.18);paint(route,null,stone,4.14);paint(route,null,sand,3.84);
  g.lineCap='butt';g.setLineDash([.16,1.97]);paint(route,null,C('#976635a6','#343e58'),3.66);g.setLineDash([]);g.lineCap='round';
  paint('M774 178 L774.7 184',null,'#261e3e32',5.2);
  g.restore();
  // Nízke trsy okolo chodníka a hrany ostrohu.
  const bush=(x,y,r)=>{
    oval(g,x+.5,y,r*1.24,r*.38,'#1c231f61');
    const leaf=ice?[C('#435959','#314356'),C('#afced3','#587394'),chalk]:autumn?[C('#654628','#463047'),C('#bf6227','#7f4645'),C('#ffb645','#bb7657')]:[C('#344e2b','#192633'),C('#588233','#284b4b'),C('#a9bb43','#607c67')];
    for(let i=0;i<26;i++){
      const a=i/26,dx=(rnd()*2-1)*r*Math.sqrt(1-a*a);
      oval(g,x+dx,y-.3-r*a,.24+r*.28,.19+r*.19,leaf[Math.min(2,Math.floor(a*2.7+rnd()*.6))])
    }
  };
  for(const [x,y,r] of [[742,191,2.1],[746,189,2.6],[751,192,1.8],[750,184,1.4],[756,187,1.9],[763,191,2.5],[767,188,1.8],[773,196,2.3],[780,197,1.6],[788,186,1.5],[793,187,2.1],[795,189,1.6],[799,192,2.2]])bush(x,y,r);
  // Spevnený kraj s viditeľnou čelnou stenou a plynulým nájazdom.
  const edge='M748 179 L753 181.1 L767 182.2 L772 182.1 M777 181.9 L789 180.7 L793 176';
  if(items.raketa){
    paint('M746.8 178 L748 181 L753 183.1 L768 184.3 L772 184.1 L772 181 L748 178Z',stone,dark,.24);
    paint('M777 181.6 L777.6 183.8 L789.5 182.7 L793 178.2 L793 175.8Z',stone,dark,.25);
    for(const [x,y] of [[749,180],[753,181.1],[758,181.6],[763,182],[768,182.2],[782,181.4],[787,181]])stroke(g,[[x,y],[x+.25,y+1.91]],dark,.21);
    paint(edge,null,chalk,.91);
  }
  g.globalCompositeOperation='destination-in';
  g.fillStyle=grad(735,196,735,208,'#000','#0009','#0000');g.fillRect(x0,y0,w,h);
  g.fillStyle=grad(734,175,746,175,'#0000','#000');g.fillRect(x0,y0,w,h);
  g.fillStyle=grad(820,179,830,179,'#000','#0000');g.fillRect(x0,y0,w,h);
  const structure=items.raketa?spaceport(n,hd,true):null;
  const {x,y,towerUnit}=launchSite;
  return {cape,structure,hd,draw(out,v){
    if(v&&(v.left>x0+w||v.right<x0||v.top>y0+h))return;
    out.save();out.imageSmoothingEnabled=true;out.imageSmoothingQuality='medium';
    if(!v||v.bottom>=y0)out.drawImage(cape,x0,y0,w,h);
    if(structure)out.drawImage(structure,x-30,y-(towerUnit+17),structure.width/hd,structure.height/hd);
    out.restore()
  }}
}
  function drawSpaceport(c,night){
    const art=spaceport(night),{x,y,towerUnit}=launchSite;
    c.drawImage(art,x-30,y-(towerUnit+17),art.width/4,art.height/4);
  }
  function glow(c,x,y,rx,ry,rgb,strength){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const fade=c.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,"rgba("+rgb+","+strength+")");
    fade.addColorStop(.48,"rgba("+rgb+","+strength*.45+")");
    fade.addColorStop(1,"rgba("+rgb+",0)");
    c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore();
  }
  // Coordinates in the painted 175 × 111 public fountain, with the origin at the jet's base.
  function squareLighting(c,fountain){
    c.save();c.translate(fountain.x+fountain.w/2,fountain.y+fountain.h*.60);
    c.scale(fountain.w/175,fountain.h/111);
    // Warm festive wash across the surrounding circular cobble plaza.
    c.save();c.globalCompositeOperation="screen";
    glow(c,0,10,168,58,"255,184,82",.34);
    glow(c,0,4,104,36,"62,226,204",.32);
    c.restore();
    // Submerged lights brighten the painted water while keeping the stone lip in front.
    c.save();c.beginPath();c.ellipse(0,.5,71.5,21.3,0,0,Math.PI*2);c.clip();
    c.globalCompositeOperation="screen";
    glow(c,0,1,72,25,"46,214,200",.84);
    for(const x of [-52,-25,0,25,52]){
      const y=x===0?13:Math.abs(x)===25?11:6;
      glow(c,x,y,25,8,"110,252,222",.84);
      oval(c,x,y,2.9,.8,"rgba(218,255,240,.88)");
    }
    c.restore();
    // Eight flush amber fittings ring the plaza and cast rich golden pools across the cobbles.
    for(const [x,y] of [[-108,-4],[108,-4],[-94,20],[94,20],[-52,38],[52,38],[-64,-28],[64,-28]]){
      c.save();c.globalCompositeOperation="screen";
      glow(c,x,y,26,10.5,"255,182,76",.88);
      glow(c,x,y,10,4.2,"255,226,148",.62);
      c.restore();
      oval(c,x,y,2.3,1.15,"#9a7445");oval(c,x,y-.18,1.6,.72,"#ffe9b2");
    }
    c.restore();
  }
  // Transparent animated water over the existing public fountain, in its painted coordinates.
  const spray=Array.from({length:96},(_,i)=>{
    const h=k=>{const s=Math.sin((i+17)*k)*43758.5453;return s-Math.floor(s);};
    const a=2.39996323*i;
    const height=i<34?44+12*h(3):i<65?23+21*h(3):6+15*h(3);
    const reach=i<34?8+13*h(5):i<65?14+13*h(5):15+17*h(5);
    return {x:Math.cos(a)*reach,y:.32*Math.sin(a)*reach,peak:height,offset:h(11),
      size:.36+.74*h(23),duration:Math.sqrt(8*height/390),phase:h(37)*6.283};
  });
  function fountainWater(c,f,t,night,litPool){
    c.save();
    c.translate(f.x+f.w/2,f.y+f.h*.60);c.scale(f.w/175,f.h/111);
    const alpha=c.globalAlpha;
    const bright=litPool?"#d9fff6":night?"#c5ecff":"#fffef3";
    const tint=litPool?"#64f5da":night?"#77badd":"#99e3ea";
    const mist=litPool?"137,255,226":night?"124,203,255":"212,251,255";
    const pulse=.5+.5*Math.sin(2.7*t+.33*Math.sin(3.9*t));
    const head=50+7*pulse+1.35*Math.sin(5.4*t);
    const light=night&&!litPool ? .82 : 1;
    c.lineCap="round";
    // Reflection broken by the surface. Keep the stone lip and the outer plaza dry.
    c.save();c.beginPath();c.ellipse(0,1.5,68,19.5,0,0,Math.PI*2);
    c.moveTo(-11.3,4.5);c.bezierCurveTo(-11.3,9.7,12.7,9.7,12.7,4.5);
    c.lineTo(8.9,-4.5);c.bezierCurveTo(8.9,-8.4,-7.65,-8.4,-7.65,-4.5);c.closePath();c.clip('evenodd');
    for(let i=0;i<32;i++){
      const radius=11+(i*19)%54,a=2.39996*i;
      const x=Math.cos(a)*radius+1.6*Math.sin(t*2+a);
      const y=1+.283*radius*Math.sin(a)+.9*Math.sin(2.9*t+i);
      const flash=.5+.5*Math.sin(3.1*t+a+Math.sin(1.7*t+i));
      c.globalAlpha=alpha*light*(.04+.45*flash*flash);
      oval(c,x,y,(.6+flash)*(1+i%4*.5),.18+flash*.31,i%3===0?tint:bright);
    }
    for(let i=0;i<20;i++){
      const p=(t*.63+i*.381966)%1, a=2.39996*i+.07*Math.sin(2*t+i);
      const r=9+51*p;
      c.globalAlpha=alpha*light*(.21+.21*(i%3===1))*Math.sin(Math.PI*p);
      c.beginPath();c.ellipse(0,1.65,r,.315*r,0,a,a+.14+(i%4)*.072);
      c.lineWidth=.5+(1-p)*.7;c.strokeStyle=i%4?bright:tint;c.stroke();
    }
    for(let i=0;i<12;i++){
      const y=8.5+i*1.21,u=Math.sin(t*5-i*1.6);
      c.globalAlpha=alpha*light*(.55-.03*i)*(.75+.25*u);
      oval(c,1.6*u,y,3.8+1.4*Math.cos(4*t+i),.63,bright);
    }
    c.restore();
    // Štyri nízke oblúky od samostatných bočných dýz. Výška prúdu
    // sa mení s tlakom a odraz na hladine sleduje skutočný bod dopadu.
    for(const sy of [-1,1])for(const sx of [-1,1]){
      const phase=t*1.72+sy*.58+sx*.23;
      const from=.7+sx*43.2,base=2.33+sy*10.4;
      const x=.7+sx*(16+1.6*Math.sin(phase-.73)),y=2.65+sy*7.7;
      const h=sy<0?22.4+1.83*Math.sin(phase):14.9+1.21*Math.sin(phase);
      const jet=(u,off=0)=>[from+(x-from)*u,base+(y-base)*u-4*h*u*(1-u)+off];
      const stroke=(w,dy,col,a)=>{
        c.beginPath();c.moveTo(from,base+dy);
        c.quadraticCurveTo((from+x)*.5,(base+y)*.5-2*h+dy,x,y+dy);
        c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=alpha*light*a;c.stroke()
      };
      stroke(1.38,.23,night?'#339fd1':'#167485',.40);
      stroke(1.06,0,tint,.76);stroke(.43,-.25,bright,.93);
      for(let j=0;j<7;j++){
        const u=(t*1.46+j*.143+sy*.22+sx*.16+1)%1;
        const [u0,v0]=jet(u,-.28),[u1,v1]=jet(Math.min(1,u+.033),-.28);
        c.beginPath();c.moveTo(u0,v0);c.lineTo(u1,v1);
        c.globalAlpha=alpha*light*(.67+.27*Math.sin(phase+j));c.lineWidth=.69;c.stroke();
        if(j%2)oval(c,u0+sx*.91,v0-.76*Math.sin(Math.PI*u),.26,.39,bright)
      }
      glow(c,x,y,6.4,2.37,mist,.47);
      for(let j=0;j<3;j++){
        const u=(t*1.59+j/3+.36*sy+1)%1;
        c.globalAlpha=alpha*light*(1-u)*.92;
        c.beginPath();c.ellipse(x,y,1+u*5.7,.45+u*1.9,0,.37*j,5.96+.37*j);
        c.strokeStyle=bright;c.lineWidth=.51-u*.23;c.stroke();
        oval(c,x+(j-1)*u*4,y-Math.sin(u*Math.PI)*2.41,.4,.65,bright)
      }
    }
    // At impact, a broken ring travels out from the actual point of entry.
    for(let i=0;i<spray.length;i+=6){
      const d=spray[i],u=(t/d.duration+d.offset)%1,r=1.1+u*7.5;
      c.globalAlpha=alpha*light*(1-u)*.74;
      c.lineWidth=.38+.62*(1-u);c.strokeStyle=bright;
      c.beginPath();c.ellipse(d.x,d.y,r,r*.34,0,d.phase,d.phase+3.8);c.stroke();
      if(u<.55)oval(c,d.x+u*3*Math.sin(d.phase),d.y-3.8*Math.sin(u*5.71),.76,.86,bright);
    }
    c.globalAlpha=alpha;
    glow(c,.7,-5.7,11,3.62,mist,.39);
    glow(c,.65*Math.sin(4*t),-head+5,9.5,12,mist,.42);
    // One column, with overlapping, differently lit strands breaking into spray.
    for(let k=0;k<8;k++){
      const side=k%2?-1:1,ph=k*2.39996;
      const x=side*(.7+k*.61),h=head-k*(3.3+1.1*Math.sin(3*t+ph));
      const end=x*(1.1+.36*Math.sin(2.5*t+ph))+.62*Math.sin(5*t+ph);
      c.globalAlpha=alpha*light*(k<4 ? .35 : .23);
      c.fillStyle=k%2 ? bright : tint;
      c.beginPath();c.moveTo(.7+.23*x,-5.7);
      c.quadraticCurveTo(x*.34+.65,-h*.78,end,-h);
      c.quadraticCurveTo(end+side*2.45,-h*1.015,end+side*2.8,-h+3.7);
      c.bezierCurveTo(end+side*.65,-h-1,side*1.35,-h*.84,x*.23+side*1.27+.7,-5.7);
      c.fill();
    }
    // Project each droplet's parabolic path, and align its highlight with its velocity.
    for(let i=0;i<spray.length;i++){
      const d=spray[i], u=(t/d.duration+d.offset)%1;
      const pressure=.93+.091*Math.sin(2.7*(t-u*d.duration)+d.phase*.14);
      const x=.7+(d.x-.7)*u,y=-5.7+(d.y+5.7)*u-4*d.peak*pressure*u*(1-u);
      const dx=d.x-.7,dy=d.y+5.7-4*d.peak*pressure*(1-2*u);
      const len=Math.min(1-u,.032*d.size*(i<34 ? 1.05 : .95)*(1-.44*u));
      const a=light*alpha*Math.min(1,u*7,(1-u)*19)*(.66+.26*Math.cos(d.phase+t*4));
      c.globalAlpha=a*.84;c.lineWidth=d.size*.76;c.strokeStyle=i%8===0?tint:bright;
      if(i%3){
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*len*.26,y+dy*len*.26,x+dx*len*.52,y+dy*len*.52+d.peak*len*len);c.stroke()
      }else{
        oval(c,x,y,d.size*.49,d.size*.64,bright);
        c.globalAlpha=a*.19;oval(c,x,y,d.size*1.17,d.size*1.32,tint)
      }
      if(i%4===0){
        c.globalAlpha=a*.65;
        oval(c,x-dx*.014,y-dy*.014,.46,.54,bright);
      }
    }
    // Small returning drops at the base scatter onto the pool.
    for(let i=0;i<19;i++){
      const u=(t*1.9+i*.618034)%1,a=2.4*i,r=3+u*11;
      c.globalAlpha=alpha*light*(1-u)*.84;
      oval(c,r*Math.cos(a),r*.3*Math.sin(a)-12*u*(1-u),.76+(i%3)*.4,.74,bright);
    }
    c.restore();
  }
  function lampLight(c,x,y,width,enhanced=false){
    c.save();c.translate(x,y);c.scale(width/10,width/10);
    c.globalCompositeOperation="screen";
    if(enhanced){
      // Soft downward light cone from the lantern glass to the pavement.
      const cone=c.createLinearGradient(2,-18,2,1);
      cone.addColorStop(0,"rgba(255,220,136,.36)");
      cone.addColorStop(.55,"rgba(255,186,84,.16)");
      cone.addColorStop(1,"rgba(255,172,68,0)");
      c.fillStyle=cone;
      c.beginPath();c.moveTo(-.6,-17.5);c.lineTo(4.6,-17.5);c.lineTo(14,1.5);c.lineTo(-10,1.5);c.closePath();c.fill();
      glow(c,1.5,-.2,22,7.8,"255,178,72",.72);
      glow(c,1.5,-.3,10.5,3.8,"255,224,142",.66);
      // Centre of the hanging glass in the original 93 × 246 painting.
      glow(c,2,-18.8,8.8,9.6,"255,202,102",.78);
      glow(c,2,-18.8,3.4,3.8,"255,244,198",.84);
    }else{
      glow(c,1.5,-.3,10,3.3,"255,176,75",.49);
      glow(c,2,-18.8,4.2,4.7,"255,189,91",.40);
    }
    c.restore();
  }
  function drawGarland(c,x1,y1,x2,y2,sag,bulbs,time,alpha=1){
    c.save();
    const mx=(x1+x2)/2, my=(y1+y2)/2+sag;
    c.strokeStyle=`rgba(48,39,35,${(.89*alpha).toFixed(3)})`;
    c.lineWidth=.74;
    c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(mx,my,x2,y2);c.stroke();
    c.globalCompositeOperation="screen";
    for(let i=1;i<bulbs;i++){
      const u=i/bulbs, inv=1-u;
      const bx=inv*inv*x1+2*inv*u*mx+u*u*x2;
      const by=inv*inv*y1+2*inv*u*my+u*u*y2;
      const pulse=.72+.28*Math.sin(time*1.9+bx*.09+i*1.3);
      const warm=i%3===0?"255,232,162":i%3===1?"255,196,98":"255,214,126";
      glow(c,bx,by,5.4*pulse,5.4*pulse,warm,.58*alpha*pulse);
      oval(c,bx,by,1.05,1.05,`rgba(255,248,214,${(.92*alpha*pulse).toFixed(3)})`);
    }
    c.restore();
  }
  async function nightLightsPreview(c){
    const f=window.MESTO_DATA.parts.fontana,atlas=await MestoOstrov.picture(f.bank+"-noc");
    const w=c.canvas.width,h=c.canvas.height,scale=Math.min(w/255,h/150);
    c.save();
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#162638");sky.addColorStop(1,"#2f4659");
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);c.scale(scale,scale);
    c.translate(-f.x-f.w/2,-f.y-f.h*.58);
    c.drawImage(atlas,f.u,f.v,f.w,f.h,f.x,f.y,f.w,f.h);
    squareLighting(c,f);
    const lx=f.x-16, rx=f.x+f.w+16, ly=f.y+f.h*.74;
    for(const px of [lx,rx]){
      lampLight(c,px,ly,14,true);
      sprite(c,1,px,ly,14,{moonlight:true});
    }
    drawGarland(c,lx+3,ly-25,rx-3,ly-25,18,11,0,.95);
    c.restore();
  }
  async function seasonPreview(c,season,night){
    const ground=await seasonalGround(season,night),w=c.canvas.width,h=c.canvas.height;
    c.save();c.scale(w/120,h/82);
    c.drawImage(ground,2,40,116,41);
    sprite(c,3,62,65,56,{season,moonlight:night});
    c.restore();
  }
  async function housePreview(c,color,stillCurrent=()=>true){
    const key="06-pilot",data=window.MESTO_DATA,f=data.parts[key],atlas=await MestoOstrov.picture(f.bank+"-den");
    if(!stillCurrent())return;
    const sample=document.createElement("canvas");sample.width=f.w;sample.height=f.h;
    sample.getContext("2d").drawImage(atlas,f.u,f.v,f.w,f.h,0,0,f.w,f.h);
    if(color){
      const mask=atob(data.hits[key]||"");
      recolor(sample,{items:{},color},[{id:"06",x:0,y:0,w:f.w,h:f.h}],(x,y)=>{
        const i=y*f.w+x;
        return mask.charCodeAt(i>>3)&(128>>(i%8))?"06":null;
      },false);
    }
    const w=c.canvas.width,h=c.canvas.height,scale=Math.min((w-10)/f.w,(h-10)/f.h);
    c.clearRect(0,0,w,h);
    c.drawImage(sample,(w-scale*f.w)/2,(h-scale*f.h)/2,scale*f.w,scale*f.h);
  }
  function preview(c,item,options={}){
    c.clearRect(0,0,c.canvas.width,c.canvas.height);if(!sheet)return;
    if(item.id==="noc")return nightLightsPreview(c);
    if(MestoTovar.seasons.includes(item.id))return seasonPreview(c,item.id,options.moonlight);
    const w=c.canvas.width,h=c.canvas.height,m={...options,[item.id]:true};
    c.save();c.scale(w/120,h/82);
    if(item.id==="lampa"){
      for(const [x,y,width] of [[37,66,17],[79,75,22]]){
        if(options.moonlight)lampLight(c,x,y,width,false);
        sprite(c,1,x,y,width,m);
      }
    }else if(item.id==="lanovka"){
      stroke(c,[[8,27],[112,2.3]],options.moonlight?"#85888a":"#80776a",1.5);
      hangingCabin(c,54,27-(54-8)*.237,42,options.moonlight);
    }else if(item.id==="raketa"){
      const art=spaceport(Boolean(options.moonlight));
      const height=77,width=height*art.width/art.height;
      c.drawImage(art,60-width/2,2,width,height);
    }else if(item.sprite>=0){
      const s=tile(item.sprite,m);sprite(c,item.sprite,60,74,Math.min(96,66*s.width/s.height),m);

    }
    c.restore();
  }
  // Fruit is also part of the residential garden paintings. Restrict the
  // winter pass to measured crowns, before the seasonal tint and lights.
  const gardenCrowns=[
    [286,572,19,12],[394,577,17,14],[461,608,15,13],[530,562,17,14],[555,572,9,6],
    [625,568,16,10],[667,588,11,5],[391,502,9,8],[434,483,17,12],
    [495,456,10,8],[533,437,11,10],[555,435,18,14],[562,479,8,4],
    [583,477,6,5],[603,487,9,7],[619,461,20,16],[670,500,14,12],[675,524,11,9],
    [881,534,18,14],[943,522,14,12],[955,470,9,8],[1019,435,4,6],
    [1061,422,20,12],[1203,429,11,10],[1366,538,7,8],
    [902,567,8,7],[934,577,16,13],[973,570,8,6],[1005,590,11,8],
    [1046,596,18,14],[1133,625,15,9],[1184,612,20,15],[1209,584,3,3],[1238,586,11,9],
    [1275,571,10,7],[1313,611,15,12],[1340,612,7,5],[1342,579,16,12],[1356,569,7,6]
  ];
  function winterCrowns(front,park){
    const crowns=front.some(f=>/^(?:1[1-9]|2\d|30)\/5\/body$/.test(f.key))?gardenCrowns.slice():[];
    // P2 reuses the two lowest branches of the final panorama even in a new town.
    // The park layer sits above the unfinished lots and has its own visibility.
    if(park || crowns.length){
      const layer=park?"P2":undefined;
      crowns.push([1058,604,4,3,layer],[1096,619,6,4,layer]);
    }
    // In the small villa paintings the trees belong to the house's own
    // click mask. Each pair is registered to that level, not to the final garden.
    const villa=front.find(f=>f.id==="15");
    const pairs=[[[317,577,5,4],[344,576,3,3]],[[313,571,6,5],[356,573,6,5]],
      [[315,572,8,6],[354,574,7,5]],[[318,575,8,6],[352,576,7,5]]];
    const pair=villa && pairs[Number(villa.key.split("/")[1])-1];
    if(pair)for(const crown of pair)crowns.push([...crown,"15"]);
    if(front.some(f=>/^14\/[1-4]\/body$/.test(f.key)))crowns.push([461,610,10,9,"14"]);
    return crowns;
  }
  function winterGardens(im,crowns,pick,night){
    const d=im.data,w=im.width;
    for(const [cx,cy,rx,ry,owner] of crowns){
      // Include the bright rim around a warm centre. Sample the untouched
      // foliage before writing any pixels in this crown.
      const fill=new Map();
      for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++){
        if(((x-cx)/rx)**2+((y-cy)/ry)**2>1)continue;
        const j=4*(y*w+x),r=d[j],g=d[j+1],b=d[j+2];
        if(r<g*1.25 || r<b*(night?1.35:2) || r<(night?24:50))continue;
        for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
          const k=j+4*(v*w+u);
          const weight=u || v ? (u && v ? .20 : .48) : 1;
          fill.set(k,Math.max(weight,fill.get(k)||0));
        }
      }
      for(const [j,weight] of fill){
        const x=(j/4)%w,y=Math.floor(j/4/w);
        const id=pick(x,y);
        if(id && id!==owner)continue;
        let sumR=0,sumG=0,sumB=0,n=0;
        for(let radius=3;radius<=6 && n<3;radius+=3){
          for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
            const k=j+4*(v*w+u);
            if(d[k+1]<=d[k] || d[k+1]<d[k+2]*1.12 || fill.has(k))continue;
            sumR+=d[k];sumG+=d[k+1];sumB+=d[k+2];n++;
          }
        }
        if(n>=3){
          const shade=.67+.58*(.3*d[j]+.6*d[j+1]+.1*d[j+2])/(night?90:160);
          const mix=shade*weight/n;
          d[j]=d[j]*(1-weight)+mix*sumR;
          d[j+1]=d[j+1]*(1-weight)+mix*sumG;
          d[j+2]=d[j+2]*(1-weight)+mix*sumB;
        }
      }
    }
  }
  // Všetky plochy zostávajú v pôvodnom súradnicovom systéme. Bez zmien
  // v mriežke, snímke modelu či maskách. Kresbu nerasterizovať druhýkrát na 1x.
  function pobrezie(scene,growth,night,park,options,atlas,parkSite,siteAnchor){
    const find=id=>growth.land.find(l=>l.id===id)?.progress;
    const hd=3,list=[],season=MestoTovar.selectedSeason(options.items)||(options.winter?'zima':'leto');
    const ctx=scene.getContext('2d');
    for(const [id,mod] of [['trening',MestoTreningoveCentrum],['breh',MestoPriemyselnyBreh],['okruh',MestoTestovaciOkruh]]){
      const step=find(id);if(!step)continue;
      const item=mod.build(scene,step,...(id==='breh'?[atlas(id),night]:[night]),hd);
      const {left,top,width,height}=item;
      // Preserve bare ground at its native spacing, under the separate art.
      item.clean=document.createElement('canvas');item.clean.width=width;item.clean.height=height;
      item.clean.getContext('2d').drawImage(scene,left,top,width,height,0,0,width,height);
      list.push({...item,id})
    }
    const garden=park?cliffPark(season,night,hd):null;
    if(garden)list.push(garden);
    const site=options.staveniska?.find(s=>s.id==='P3'&&!s.stoji);
    if(site){
      const [x,y]=siteAnchor(site),image=document.createElement('canvas'),width=24,height=22;
      image.width=width*hd;image.height=height*hd;const g=image.getContext('2d');
      g.scale(hd,hd);parkSite(g,site,12,19,night);
      list.push({id:'stavba/P3',image,left:x-12,top:y-19,width,height})
    }
    if(!list.length)return null;
    return {list,separate(){
      for(const item of list){
        const {clean,width,height,left,top}=item;
        if(!clean)continue;
        // Obnoviť pozadie výlučne pod kresbou pôvodného doplnku, s jedným
        // vzorkovacím bodom navyše pre bilineárny filter pri zmene mierky.
        const c=clean.getContext('2d'),im=c.getImageData(0,0,width,height);
        const before=new Uint32Array(im.data.buffer),after=new Uint32Array(ctx.getImageData(left,top,width,height).data.buffer);
        const keep=new Uint8Array(before.length);
        for(let i=0;i<before.length;i++)if(before[i]!==after[i]){
          const x=i%width,y=(i-x)/width;
          for(let t=Math.max(0,y-1);t<=Math.min(height-1,y+1);t++){
            keep.fill(1,t*width+Math.max(0,x-1),t*width+Math.min(width,x+2))
          }
        }
        for(let i=0;i<keep.length;i++)if(!keep[i])before[i]=0;
        c.putImageData(im,0,0)
      }
    },tint(land,sw,palette){
      // Aplikovať rovnakú sezónnu paletu len na terén, nikdy na biele čiary a sieť.
      for(const {clean,width,height,left,top}of list){
        if(!clean)continue;
        const c=clean.getContext('2d'),im=c.getImageData(0,0,width,height),d=im.data;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          const j=4*(width*y+x),a=land[4*(sw*(top+y)+left+x)+3],r=d[j],g=d[j+1],b=d[j+2];
          if(a && g>=r*.96 && g>b*1.28 && r>b*1.2 && g-b>15)tintPlantPixel(d,j,palette,a/255)
        }
        c.putImageData(im,0,0)
      }
    },draw(c,view,street){
      c.save();c.imageSmoothingEnabled=true;
      for(const {left,top,width,height,image,clean} of list){
        if(view&&(left>view.right||top>view.bottom||left+width<view.left||top+height<view.top))continue;
        if(clean)c.drawImage(clean,left,top,width,height);
      }
      street?.draw(c,view);
      for(const {left,top,width,height,image} of list){
        if(view&&(left>view.right||top>view.bottom||left+width<view.left||top+height<view.top))continue;
        c.drawImage(image,left,top,width,height)
      }
      c.restore()
    }}
  }
  // P3 si zachováva svoju lúku ako podklad. Výsadba sa viaže na tú istú
  // kotvu, leží pri prístupovom chodníku, mimo hracej plochy aj plota.
  function cliffPark(season,night,hd){
    const [ax,ay]=PODKLADY_STAVBY.parky.P3.kotva;
    const left=ax-47,top=ay-32,width=75,height=43,image=document.createElement('canvas');
    image.width=width*hd;image.height=height*hd;
    const g=image.getContext('2d');g.scale(hd,hd);g.translate(ax-left,ay-top);
    let seed=311;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const winter=season==='zima',fall=season==='jesen',spring=season==='jar';
    const ink=color=>{
      if(!night)return '#'+color;
      const v=parseInt(color,16);return 'rgb('+[Math.round((v>>16)*.35+6),Math.round((v>>8&255)*.43+8),Math.round((v&255)*.63+27)].join(',')+')'
    };
    const green=(winter?['293e3b','39534d','50685a','729388','b9d1c9','f0f8fc']:
      fall?['432f20','6c4821','a25a19','cc7023','ee9734','f9c455']:
      spring?['274331','34632f','528637','82ae3c','adcc4d','dae989']:
      ['1c3b2b','235329','3f7627','619633','91b942','c4d657']).map(ink);
    function oval(x,y,rx,ry,col,angle=0){
      g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fillStyle=col;g.fill()
    }
    function bush(x,y,w,h,flowers){
      g.save();g.translate(x,y);
      const shade=g.createRadialGradient(.1*w,.08*h,0,.1*w,.08*h,1.3*w);
      shade.addColorStop(0,'#1c200fed');shade.addColorStop(1,'#1c200f00');
      g.save();g.scale(1,.40);oval(.3*w,0,w*1.5,w*1.1,shade);g.restore();
      oval(0,-h*.35,w*.94,h*.52,green[0]);
      const dots=[];
      for(let k=0;k<34;k++){
        const a=rnd()*Math.PI*2,r=Math.sqrt(rnd()),xx=Math.cos(a)*r,yy=Math.sin(a)*r;
        dots.push([xx,yy,.18+rnd()*.16])
      }
      dots.sort((a,b)=>a[1]-b[1]);
      for(const [u,v,q]of dots){
        const xx=u*w*.86,yy=(v*.43-.53)*h,s=q*w;
        const l=Math.max(0,Math.min(3,Math.floor(1.38-u*.87-v*1.54+rnd()*.65)));
        oval(xx,yy,s,s*.8,green[l]);oval(xx-.09*s,yy-.26*s,s*.94,s*.58,green[l+1]);
        for(let j=0;j<5;j++)oval(xx+(rnd()-.55)*s*1.55,yy-(rnd()*.91)*s,s*.33,s*.155,green[l+(rnd()>.5?1:2)],rnd()*2-1);
        if(winter&&v<.35)oval(xx-.05*s,yy-.51*s,s*.93,s*.49,green[v<-.16?5:4]);
      }
      if(!winter&&!fall&&flowers)for(let k=0;k<Math.round(1.6*w);k++){
        const xx=(rnd()-.5)*w*1.62,yy=(-.37-.5*rnd())*h+.16*Math.abs(xx),s=.26+.17*rnd();
        oval(xx,yy+.15,s*1.2,s,green[0]);
        for(let j=0;j<5;j++)oval(xx+.65*s*Math.cos(j*1.257),yy+.58*s*Math.sin(j*1.257),.63*s,.61*s,ink(j>2?flowers[0]:flowers[1]));
        oval(xx,yy,.45*s,.37*s,ink('ffdf69'))
      }
      g.restore()
    }
    const rose=spring?['fff5f3','fdbbbb']:['ffb2bd','db4262'],cream=['ffffea','ffd57a'];
    // Nižšie kry majú spoločnú pôdu s vyššími kríkmi. Prieluka medzi nimi ostáva otvorená.
    for(const [x,y,r,d] of [[-32,-4,9.3,.07],[-25,4.4,8.35,.17],[-1,-17.5,15.2,-.26]]){
      g.save();g.translate(x,y);g.rotate(d);
      oval(0,0,r,2.4,ink('785936'));oval(0,-.55,r,2.2,green[0]);
      for(let j=0;j<15;j++){
        const a=Math.PI*j/14,xx=(r-.1)*Math.cos(a),yy=2.15*Math.sin(a);
        oval(xx,yy,r*.119,.62,ink('715030'));oval(xx,yy-.34,r*.115,.56,ink(winter?'d6e0e5':j%3?'dab688':'b9956c'));
      }
      g.restore();
    }
    for(const [x,y,w,h,p]of [[11,-17,4.6,3.8,0],[4,-15,4,4.3,1],[-1,-13.8,4,3.8,2],[-7,-12.1,3.5,2.9,1],[-13,-11,3.6,3,0],
       [-37,-4,4.2,5.7,0],[-32,-4.7,5.6,7.3,0],[-26,-5.7,3.4,4.9,2],[-29,-2.7,3.7,3.3,1],[-35,-2,3.5,2.8,2],
       [-30,4.5,4.9,3.5,0],[-24,4.6,4.2,4.3,1],[-19,6,3.4,3.2,2]]){
      bush(x,y-(y<=-11?3.5:0),w,h,[null,rose,cream][p])
    }
    return {id:'P3',image,left,top,width,height};
  }

  function recolor(scene,options,front,pick,night,park,detail){
    const {items:m,color}=options;
    const season=MestoTovar.selectedSeason(m);
    const winter=season==="zima" || (!season && options.winter);
    const crowns=winter?winterCrowns(front,park):[];
    if(!season && !color && !crowns.length)return;
    const c=scene.getContext("2d"),im=c.getImageData(0,0,scene.width,scene.height),d=im.data,sw=im.width;
    if(crowns.length)winterGardens(im,crowns,pick,night);
    if(season){
      const palette=leafPalettes[season][night?"night":"day"];
      // Only vegetated land is seasonal. The sea, playing surface and racetrack
      // keep their painted colours even where sand or reflections look green.
      const mask=document.createElement("canvas");mask.width=sw;mask.height=im.height;
      const shore=mask.getContext("2d");
      const coast=[[20,341],[76,267],[155,203],[94,159],[179,109],[357,62],[506,74],
        [636,146],[769,213],[1042,224],[1190,211],[1387,193],[1501,221],[1520,259],[1478,297],
        [1557,332],[1612,375],[1645,430],[1634,471],[1554,518],[1468,554],[1484,619],[1546,674],
        [1518,731],[1374,712],[1230,680],[1051,663],[823,676],[629,681],[448,707],[294,737],
        [145,758],[96,700],[143,635],[150,569],[115,513],[82,484],[45,444],[28,398]];
      shore.filter="blur(6px)";shore.beginPath();coast.forEach(([x,y],i)=>i?shore.lineTo(x,y):shore.moveTo(x,y));shore.closePath();shore.fill();
      shore.globalCompositeOperation="destination-out";
      for(const f of front.filter(o=>o.id==="STD")){
        shore.filter="blur(1px)";shore.beginPath();shore.ellipse(f.x+f.w*.51,f.y+f.h*.51,f.w*.37,f.h*.21,0,0,2*Math.PI);shore.fill();
      }
      const land=shore.getImageData(0,0,sw,im.height).data;
      detail?.tint(land,sw,palette);
      for(let y=60;y<Math.min(760,im.height);y++)for(let x=0;x<sw;x++){
        const j=4*(sw*y+x),r=d[j],g=d[j+1],b=d[j+2];
        // Na hornom okraji lúky 06 sa cez dlaždice postupne objavuje
        // pôvodný svah. Plynulá váha farby odstráni tvrdé škvrny v tráve.
        if(x>807&&x<1110&&y>195&&y<304&&land[j+3]){
          const weight=Math.max(0,Math.min(1,(x-807)/36,(1110-x)/45,(y-195)/23,(304-y)/22));
          const plant=Math.max(0,Math.min(1,(g-r*.73)/41,(g-b*1.23)/44,(r-b)/53,(g-b-12)/46));
          const prior=+(g>=r*.96&&g>b*1.28&&r>b*1.2&&g-b>15);
          tintPlantPixel(d,j,palette,land[j+3]/255*(prior+(plant-prior)*weight));
        }else if(land[j+3] && g>=r*.96 && g>b*1.28 && r>b*1.2 && g-b>15){
          tintPlantPixel(d,j,palette,land[j+3]/255);
        }
      }
    }
    if(color){
      const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
      for(const f of front.filter(e=>/^\d\d$/.test(e.id))){
        for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++){
          const j=4*(y*sw+x),r=d[j],g=d[j+1],b=d[j+2],dy=(y-f.y)/f.h;
          const wall=dy>.25 && dy<.84 && r>g*.99 && r<g*1.35 && g>b && g<b*1.61 && r>65;
          if(!wall || pick(x,y)!==f.id)continue;
          const l=(r*.45+g*.45+b*.1);
          for(let k=0;k<3;k++)d[j+k]=d[j+k]*.24+rgb[k]*(l/176)*.76;
        }
      }
    }
    c.putImageData(im,0,0);
  }
  // V38. Na mape vlastní cieľ iba pevná silueta. Štyri maliarske vrstvy
  // zložíme pri príprave scény, iba konštrukcia poskytuje masku pre výber.
  const atelier38=new Map();
  function prepareBeach(active){
    const night=active.night,season=active.squareDecorations.season||'zaklad';
    const key=season+Number(night);
    let set=atelier38.get(key);
    if(!set){
      set=malujMajak38(night,season);
      if(atelier38.size>=2)atelier38.delete(atelier38.keys().next().value);
      atelier38.set(key,set)
    }
    active.beach=set.picture;
    active.regions.push(set.region)
  }
  function malujMajak38(night,season){
    const left=337,top=693,width=126,height=120,k=width/246,d=4;
    const canvas=()=>{const t=document.createElement('canvas');t.width=d*width;t.height=d*height;return t};
    const image=canvas(),pevne=canvas();
    let c;
    function use(t){
      c=t.getContext('2d');c.setTransform(k*d,0,0,k*d,0,0);c.lineJoin='round';c.lineCap='round'
    }
    let seed=38152;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const col=(s,n)=>night?n:s,stone=col('#f7deb0','#96a1b1'),paper=col('#fff6d5','#c1ccdc'),ink=col('#653b29','#182336');
    const slate=col('#374e55','#192136'),wood=col('#82422b','#3e2e3b'),brass=col('#e3a04c','#a98053'),red=col('#b73422','#742737');
    const paint=(f,s,w=.38)=>{if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}};
    const path=(p,f,s,w)=>{const a=new Path2D(p);if(f){c.fillStyle=f;c.fill(a)}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(a)}return a};
    const line=(p,s,w=.38)=>path(p,null,s,w);
    const oval=(x,y,w,h,f,s,l=.36,a=0)=>{c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);paint(f,s,l)};
    const rect=(x,y,w,h,f,s,r=.1,l=.38)=>{c.beginPath();c.roundRect(x,y,w,h,r);paint(f,s,l)};
    const grad=(x,y,X,Y,...stops)=>{const g=c.createLinearGradient(x,y,X,Y);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g};
    const clip=(p,fn)=>{c.save();c.clip(p);fn();c.restore()};
    function wash(x,y,rx,ry,rgb,alpha){
      c.save();c.translate(x,y);c.scale(rx,ry);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.51,'rgba('+rgb+','+alpha*.41+')');g.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    const winter=season==='zima',spring=season==='jar',fall=season==='jesen';
    use(image);
    // Piesok, skalky, tieň a vegetácia. Sú nekontaktné a zostávajú za stavbou.
    wash(119,127,82,9,'78,48,42',.46);wash(153,123,70,8,'40,34,41',.48);
    wash(90,132,52,7,'60,36,33',.35);wash(166,187,39,7,'63,42,38',.28);
    oval(162,186.1,26.9,3.8,night?'#1824354a':'#70473442',null,0,-.06);
    line('M177 187L162 183.3',night?'#14233a88':'#63402d70',.94);
    function rock(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      path('M-8 0L-5 -4L-1 -5.8L4 -4.7L8 -.4L4 1.1L-4 .8Z',grad(-4,-6,3,1,col('#c2a073','#616682'),col('#7c5743','#2c3750')),ink,.27);
      path('M-8 0L-5 -4L-1 -5.8L4 -4.7L-.2 -3.2L-3.1 -.7Z',winter?paper:stone);
      line('M-4.1 -3.4L-1 -5.2L1.1 -5',paper,.44);c.restore()
    }
    function bush(x,y,w,h){
      const base=night?'#192e38':winter?'#48626a':fall?'#79442b':'#42512d';
      const tones=night?['#29484f','#36605b','#63776c']:fall?['#a75026','#d07d2b','#efac46']:winter?['#687762','#78918b','#b7c8bb']:['#587427','#86a437','#b4c955'];
      oval(x,y-h*.42,w*.91,h*.46,base);
      for(let j=0;j<125;j++){
        const a=rnd()*Math.PI,t=Math.sqrt(rnd()),u=x+Math.cos(a)*w*t,v=y-Math.sin(a)*h*t;
        const i=Math.floor(rnd()*1.34+.85*(y-v)/h);
        oval(u,v,1.3+rnd()*1.26,.69+rnd()*.8,tones[i],null,0,-.9+rnd()*1.8);
        if(winter&&t>.78&&v<y-h*.49)oval(u,v-1.08,2.1,1.04,paper);
        if(!winter&&j%9===1){
          const tone=night?'#ae8587':spring?'#ec7190':fall?'#f4cb70':'#fff3c1';
          for(let a=0;a<6.2;a+=1.57)oval(u+Math.cos(a)*.69,v+Math.sin(a)*.69,.55,.49,tone);
          oval(u,v,.44,.44,brass)
        }
      }
    }
    bush(79,121,15,34);bush(63,126,14,18);bush(192,121,16,30);bush(204,127,13,16);
    for(const entry of [[49,130,1.2],[65,129,.75],[76,128,.48],[212,131,.59],[89,130,.4],[33,134,.56]])rock(...entry);
    for(let i=0;i<180;i++){
      const x=45+rnd()*176,y=126+rnd()*13;
      oval(x,y,rnd()*.88+.13,.14,(i%3?col('#9851245a','#24304c77'):col('#fff9cef0','#b9bfd2aa')))
    }
    // Na páse piesku pokračuje útly kamenný prah pod oboma dverami.
    for(const [x,y,w,h] of [[121,130,6,1.1],[121,133.6,4.7,1.25],[126,137,3.8,1.37],[159,126.3,6,1.33],[156,130.3,4.6,1.3],[151,133.3,3.5,1.19]]){
      oval(x-1,y+.67,w*1.25,h*1.1,'#40233446');
      oval(x,y,w,h,col('#ba905c','#424e65'),wood,.13,-.09);
      oval(x+.28,y-.46,w*.96,h*.82,col('#f2cd88','#727e94'),null,0,-.09);
      oval(x+1.1,y-.81,w*.62,h*.33,col('#ffe4ac','#98a3b6'),null,0,-.09)
    }
    for(const [x,y,scale] of [[67,130,1.1],[80,127,.77],[88,128,1],[94,130,.63],[138,128,.72],[180,124,.64],[185,126,.66],[198,130,1.1]]){
      const leaf=night?'#445864':winter?'#748a88':fall?'#9e682b':'#748834';
      oval(x-1.6,y+.37,scale*4,.91,'#30263155');
      for(let j=-3;j<=3;j++)oval(x+j*scale,y-1.5*scale,.57*scale,(2.3+Math.cos(j*2.7)*.55)*scale,j%2===0?leaf:col('#aca44c','#6a7382'),null,0,.33*j);
      if(winter)oval(x,y-2.42,scale*2.7,.91,paper)
    }
    use(pevne);
    function door(x,y,w,h){
      c.save();c.translate(x,y);c.scale(w/10,h/18);
      const p=path('M-5 0V-12.6C-5 -19.8 5 -19.8 5 -12.6V0Z',grad(-5,0,5,0,col('#1e433b','#172636'),col('#518766','#356062'),col('#28594d','#1b353b')),ink,.66);
      clip(p,()=>{
        for(let i=-4;i<5;i+=2){
          rect(i,-18,.32,19,'#19222791');rect(i+.32,-18,.16,19,'#efefb15c')
        }
        for(const v of [-10.6,-2.8])rect(-4.75,v,9.5,.7,col('#355441','#242935'),ink,.07,.17)
      });
      line('M-5.8 .2V-12.3C-5.8 -20.9 5.8 -20.9 5.8 -12.3V.2',stone,1.54);
      line('M-6.35 0V-12.7C-6.35 -21.4 6.35 -21.4 6.35 -12.7V0',ink,.33);
      for(let j=1;j<=7;j++){
        const a=j*Math.PI/8;
        line('M'+(-5.3*Math.cos(a))+' '+(-12.55-5.3*Math.sin(a))+'L'+(-6.48*Math.cos(a))+' '+(-12.55-6.5*Math.sin(a)),ink,.33)
      }
      path('M-3.6 -12.3C-3.6 -17.9 3.6 -17.9 3.6 -12.3Z',night?'#ffcd70':'#cfe7d3',slate,.39);
      line('M0 -12.3V-16',slate,.32);oval(2.93,-6.7,.76,.76,brass,ink,.31);oval(3.12,-6.98,.25,.23,paper);
      rect(-6.1,-.38,12.4,1.11,stone,ink,.26,.23);c.restore()
    }
    function pane(x,y,w,h){
      c.save();c.translate(x,y);c.scale(w/4,h/8);
      rect(-2,-4,4,8,night?grad(0,-4,0,4,'#ffb449','#fff0ad','#eda24b'):grad(0,-4,0,4,'#244759','#538984','#adc6aa'),wood,.42,.66);
      line('M-1.86 -.54H1.86 M0 -3.97V3.9',slate,.49);
      line('M-1.5 -1.3L-.6 -2.6 M.47 2.44L1.4 1.2','#f7f5cac0',.3);
      rect(-2.87,3.93,5.74,.81,stone,ink,.16,.28);c.restore()
    }
    // Domček strážcu. Dve steny, podbitie a šesť radov pálených škridiel.
    path('M125 86L141 75L153 91V128L126 124Z',col('#b58d67','#44506a'),ink,.64);
    path('M143 95L180 89V122L143 128Z',grad(143,97,145,124,col('#bc8250','#3d4056'),stone,paper),ink,.62);
    path('M143 96L180 90V95L143 101Z','#54221945');
    path('M143 124L180 118.3V122L143 128Z',col('#bc8d66','#505670'),ink,.27);
    line('M144 124L179 118.8',paper,.44);
    c.save();c.transform(1,-.154,0,1,143,128);
    door(16,-.95,9.7,21);pane(29,-14.5,5.5,9.2);
    for(let i=0;i<3;i++){rect(3,-18+i*5,1.55,3.36,stone,wood,.14,.25)}
    line('M7.5 -19V-22L9 -21.5',slate,.56);rect(6.6,-19.8,1.88,2.86,night?'#ffdc80':'#f4d186',slate,.5,.5);
    c.restore();
    path('M122 77L171 71L188 90L142 98Z',wood,ink,.8);
    c.save();c.transform(1,-.148,.83,1,126.5,78);
    for(let j=5;j>=0;j--){
      for(let i=0;i<10;i++){
        c.save();c.translate(i*4.29,j*2.83);
        path('M0 0H4.4V3.1Q2.2 4.5 0 3.1Z',grad(0,0,4.35,0,wood,col('#c9542a','#813b42'),col('#f78942','#a35c58'),red),ink,.3);
        line('M1.05 2.98L3.23 3.09',col('#ffb666','#b8765b'),.26);c.restore()
      }
    }
    c.restore();
    line('M127 77.3L169.4 71.4L185.8 89',red,2);
    line('M127 76.72L169.4 70.7L185.8 88.34',paper,.51);
    if(winter)path('M130 75.8L169.5 69.8L177 77Q168 75 163 78T150 79L140 82Z',paper,stone,.42);
    // Kužeľová stena. Všetky škáry aj farebné pásy rešpektujú oblúk prierezu.
    const wall=path('M96.1 50H128L134.4 124Q114.8 133 89.5 125Z',grad(90,0,134,0,col('#ae855f','#49506a'),stone,paper,col('#f4daab','#8c96ae'),col('#c18e60','#48516f')),ink,.76);
    const ruby=grad(90,0,134,0,col('#782521','#431f32'),red,col('#ed6239','#a84545'),col('#d44225','#773040'),col('#8e271c','#471f36'));
    clip(wall,()=>{
      path('M88 74Q112 80 136 74V93Q112 99 88 93Z',ruby,wood,.37);
      line('M88 74.4Q112 80.4 136 74.4',col('#ffbd75','#b4685c'),.6);
      path('M88 120Q112 127 136 120V131H88Z',col('#be9c7a','#50516a'),wood,.42);
      for(let j=0;j<17;j++){
        const y=55+4.4*j;
        line('M89 '+y+'Q112 '+(y+6.6)+' 135 '+y,'#63342b32',.28);
        for(let i=-3;i<4;i++){
          const x=112+(i+(j%2)*.5)*7.8,v=y+3.3-.006*(x-112)**2;
          line('M'+x+' '+v+'l-.18 4.39','#4c242526',.24)
        }
      }
      for(let i=0;i<620;i++)oval(90+rnd()*44,52+rnd()*77,.1+rnd()*.61,.18,i%2?'#77454123':'#fff4cf34');
      path('M90 50H132V60Q108 63 89 58Z','#471d2b44')
    });
    line('M144 126.6L178.7 121.26',stone,.48);
    line('M143.2 127.9L180.3 122.11',wood,.51);
    pane(118.8,67.1,3.65,8.94);pane(99.1,110.9,2.9,7.77);door(120.5,128.2,9.65,20.36);
    // Galéria, podpery, otvorené zábradlie a lucerna so stálym svetlom.
    path('M90.2 46Q112 51.7 133.8 46L127 55.8Q112 59.4 96.4 55.8Z',ruby,ink,.72);
    for(let i=-2;i<=2;i++){const x=112+7.61*i;line('M'+x+' 49l'+(-i*1.22)+' 6.7',wood,1.5)}
    oval(112,46.6,22.07,4.34,ruby,ink,.74);oval(112,45.46,21.88,3.8,col('#9e4832','#46283c'),ink,.5);
    path('M97 19H127V44Q112 48.7 97 44Z',ruby,ink,.72);
    const glass=path('M98.2 20.7H125.8V36Q112 39.9 98.2 36Z',grad(98,0,126,0,slate,col('#84c6c8','#f7b755'),col('#fffad0','#fffde8'),col('#f7c96a','#ffd176'),slate),ink,.53);
    clip(glass,()=>{
      oval(112,30.9,4.8,7.3,'#fff6bb','#e59945',.64);
      for(let j=0;j<9;j++)line('M106.7 '+(26.6+j*1.08)+'h10.6','#d5853f97',.39);
      oval(112,30.9,3.3,4.67,'#fffde1');
      for(const x of [100,109,120])line('M'+x+' 31l5 -7','#f7ffffae',.83)
    });
    for(const u of [-14,-8,0,8,14]){
      const x=112+u;
      line('M'+x+' 20V37.7',wood,1.11);line('M'+(x+.33)+' 21V36.9',brass,.3)
    }
    line('M97 36Q112 40 127 36',ink,1.31);line('M97 36Q112 39.6 127 36',brass,.43);
    for(let j=-5;j<=5;j++){
      const u=Math.sin(j*.312),x=112+21.4*u,y=45.4+3.45*Math.cos(j*.312);
      line('M'+x+' '+y+'v-8.8',slate,.96);
      oval(x,y-8.8,.71,.64,brass,ink,.27)
    }
    line('M90.6 36.6Q111.5 43.8 133.4 36.6 M90.6 41Q111.5 48.1 133.4 41',slate,.83);
    line('M90 47.6Q112 54 134 47.6',brass,.62);
    const dome=path('M95 19Q98 10 110 8.6V6H114V8.6Q126 10 129 19Q112 22.7 95 19Z',ruby,ink,.64);
    clip(dome,()=>{
      for(let j=-3;j<=3;j++)line('M112 7Q'+(112+j*4.3)+' 11 '+(112+j*4.29)+' 21',wood,.42);
      path('M113.6 9.16Q120 9.96 121 16.89L118 17.8Q118 13 113.6 9.16Z','#ffd39970')
    });
    oval(112,5,2.85,2.76,grad(109,3,115,7,wood,brass,red),ink,.61);oval(111.2,4.04,.81,.62,paper);
    line('M95.1 19.34Q112 22.85 128.9 19.34',ink,1.84);line('M95.2 18.95Q112 22.3 128.8 18.95',brass,.65);
    if(winter)path('M99 13.9Q104 8.69 110.45 8L113 7.98Q118 8.43 122.8 11.59L118 11.16Q116 12.9 113 12L107 13L103.5 12.49Z',paper,stone,.28);
    // Slnečník. Rovnaká päta aj sklon drevenej tyče ako na pôvodnom mieste.
    line('M177 186.5L183.2 145.4',wood,2.42);line('M177.57 185.8L183.57 146.4',brass,.86);
    oval(183.6,137.4,1.72,1.86,brass,wood,.45);
    const segments=[[152,155,164.1,139],[160.3,158.8,165,142.8],[175.4,161.5,179.6,142.7],[192.9,161,190.5,143.5],[207.3,158,202.1,141],[215.1,154.6,203.5,138]];
    for(let j=0;j<5;j++){
      const [x,y,a,b]=segments[j],[u,v,l,h]=segments[j+1];
      const mid=(x+u)*.5,warm=j%2===0;
      const base=warm?grad(x,y,u,v,wood,red,col('#ed653c','#af4d51'),red):grad(x,y,u,v,col('#cfa36e','#737f97'),paper,stone);
      path('M183.6 138Q'+a+' '+b+' '+x+' '+y+'Q'+mid+' '+(Math.max(y,v)+3.6)+' '+u+' '+v+'Q'+l+' '+h+' 183.6 138Z',base,wood,.37);
      line('M183.6 138.29Q'+a+' '+b+' '+x+' '+y,col('#ffce8d','#be8f86'),.39);
      line('M'+x+' '+y+'Q'+mid+' '+(Math.max(y,v)+1.08)+' '+u+' '+v,stone,.54);
      oval(x,y+.38,.58,.76,brass,ink,.27)
    }
    // Odčítanie masky pred spojením s pozadím a svetlom v mierke kresby.
    const fine=MestoPobrezie.paintedMask('plaz',0,0,c,103);
    use(image);c.setTransform(1,0,0,1,0,0);c.drawImage(pevne,0,0);
    c.setTransform(k*d,0,0,k*d,0,0);
    if(night){
      c.save();c.globalCompositeOperation='screen';
      wash(112,30,31,26,'255,172,46',.34);wash(112,30,17,12,'255,192,62',.62);
      wash(173,112,11,11,'255,169,61',.27);wash(150.7,109.5,7,8,'255,159,33',.35);
      wash(155,127,19,4.4,'255,169,71',.25);c.restore()
    }
    const mask=new Uint8Array(Math.ceil(width*height/8)),mid=Math.floor(d/2);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=y*width+x,b=(y*d+mid)*fine.width+x*d+mid;
      if(fine.mask[b>>3]&(1<<(b&7)))mask[i>>3]|=1<<(i&7)
    }
    const region={id:'plaz',left,top,width,height,mask,detail38:fine,scale38:d};
    pevne.width=pevne.height=1;
    return {picture:{image,left,top,width,height},region}
  }

  // The central public fountain has its own map ID; purchases carry a separate pick ID.
  const squareLamps=[[747,380],[819,380]];
  const squareLayout=[
    ["ovocny_strom",3,431,434,30],["socha",5,458,377,17],
    ...squareLamps.map(([x,y])=>["lampa",1,x,y,10]),
    ["lavicka",0,660,398,18],["zahon",2,953,398,20],["fontana",4,1290,646,14.8]
  ];
  const avenue=[[761,536],[861,544],[751,591],[866,606],[743,639],[867,641]];
  const ring=[[650,426],[931,426],[690,498],[908,498]];
  const residential=[
    [588,553],[1007,567],[487,558],[1222,582],
    [282,553],[421,575],[1095,587],[1330,570],
    [297,486],[1355,495],[821,301],[743,260],[1136,347],[1248,312]
  ];

  // Ground anchors, from the west bend to the east gardens. Each pair marks
  // a clear verge in the base and the completed painting, away from the piers.
  const waterfront=[
    [[282,604],[282,612]], [[364,655],[364,659]], [[469,665],[469,669]],
    [[530,659],[530,655]], [[624,652],[617,658]], [[952,635],[952,633]],
    [[1014,631],[1005,640]], [[1115,638],[1104,649]], [[1203,650],[1197,661]],
    [[1301,650],[1301,652]]
  ];

  // Spoločný geometrický profil počas pilotného overenia.
  const rails=[
    [
      [[343,662],[348,660],[354,662],[356,664],[380,670],[420,674],[423,671],[432,670],[435,675],
       [461,675],[498,672],[500,669],[510,669],[513,671],[550,665],[594,660],[635,658],[637,650],
       [647,649],[650,656],[718,655],[720,646],[730,646]],
      [[884,646],[895,644],[898,651],[947,647],[981,644],[983,636],[993,635],[995,642],[1045,642],
       [1120,649],[1122,643],[1133,644],[1136,651],[1190,658],[1230,663],[1232,656],[1242,657],
       [1245,664],[1280,664],[1317,659],[1318,653],[1328,652],[1330,657],[1354,645]]
    ],
    [
      [[341,665],[345,663],[352,662],[355,667],[385,674],[416,676],[420,672],[429,671],[432,677],
       [465,676],[494,673],[496,669],[506,669],[509,672]],
      [[633,660],[636,652],[647,651],[650,657],[716,654],[719,645],[729,644]],
      [[887,642],[901,640],[904,644],[947,640],[981,637],[983,634],[987,630],[990,630],[995,635]],
      [[1230,660],[1233,656],[1242,656],[1245,660],[1283,659],[1319,657],[1322,654],[1332,654],[1335,656],[1354,646]]
    ]
  ];
  function railProfile(lines){
    const row=new Uint16Array(window.MESTO_DATA.w);
    for(const line of lines)for(let i=1;i<line.length;i++){
      const [x0,y0]=line[i-1],[x1,y1]=line[i];
      for(let x=x0;x<x1;x++)row[x]=Math.round(y0+(y1-y0)*(x+.5-x0)/(x1-x0));
    }
    return row;
  }
  const baseRail=railProfile(rails[0]);
  function foreground(){return baseRail}
  // Share the same street-side silhouette between lamps, light pools,
  // pedestrian and hit tests. Leave the map and its walking graph intact.
  function streetWindow(edge,x,y){
    if(edge?.line){
      const {d,L,R,line,base}=edge;
      if(x+31<=L||x-31>=R)return streetWindow(base,x,y);
      const left=Math.floor(x)-30,right=left+60,top=Math.floor(y)-36,bottom=top+48;
      const path=new Path2D();path.moveTo(left,top);path.lineTo(right,top);
      let last=top;
      for(let j=right*d-1;j>=left*d;j--){
        const level=j>=L*d&&j<R*d?line[j-L*d]:base[Math.floor(j/d)];
        const row=Math.min(bottom,level||bottom);
        if(last!==row){path.lineTo((j+1)/d,last);path.lineTo((j+1)/d,row);last=row}
      }
      path.lineTo(left,last);path.closePath();return path
    }
    x=Math.floor(x);y=Math.floor(y);
    const left=x-30,right=x+30,top=y-36,bottom=y+12;
    if(!edge.subarray(left,right).some(row=>row && row<bottom))return null;
    const path=new Path2D();
    path.moveTo(left,top);path.lineTo(right,top);
    let last=top;
    for(let col=right-1;col>=left;col--){
      const row=Math.min(bottom,edge[col] || bottom);
      if(row!==last){
        path.lineTo(col+1,last);path.lineTo(col+1,row);last=row;
      }
    }
    path.lineTo(left,last);path.closePath();
    return path;
  }
  function overRail(edge,x,y){
    const row=edge?.line?(x>=edge.L&&x<edge.R?edge.line[Math.floor(x*edge.d)-edge.L*edge.d]:
      edge.base[Math.floor(x)]):edge?.[Math.floor(x)];
    return row && y>=row;
  }
  function streetLights(active){
    const coast=waterfront.map(([base,finished])=>{
      const [x,y]=base;
      // The pole sits 2.5 units left of the centre of its hanging lantern sprite.
      return [x+2,y];
    });
    // Derive both ends from the poles actually present in this scene.
    const wire=(a,b,sag,n)=>{
      const shore=coast.includes(a),dx=shore?2:-2.5,dy=shore?19:23.4;
      active.garlands.push([a[0]+dx,a[1]-dy,b[0]+dx,b[1]-dy,sag,n])
    };
    if(active.squareDecorations.lampa){
      wire(ring[0],squareLamps[0],11,7);wire(squareLamps[1],ring[1],11,7);
    }
    wire(ring[0],ring[2],10,6);wire(ring[1],ring[3],10,6);
    wire(avenue[0],avenue[1],11,8);wire(avenue[2],avenue[3],12,8);wire(avenue[4],avenue[5],12,9);
    for(const [i,sag,count] of [[0,7,6],[1,8,6],[2,10,9],[3,8,6],[5,8,7],[6,10,9],[7,8,7],[8,8,7]]){
      wire(coast[i],coast[i+1],sag,count);
    }
    return [...avenue,...ring,...coast,...residential].map(p=>["noc",1,...p,10,coast.includes(p)]);
  }
  function cityNightLighting(c,active){
    c.save();
    c.globalCompositeOperation="screen";
    // Warm golden boulevard wash down the central avenue to the beach steps and along the promenade.
    glow(c,808,582,82,92,"255,176,74",.32);
    glow(c,808,658,125,38,"255,186,86",.34);
    glow(c,535,668,185,34,"255,178,76",.24);
    glow(c,1115,664,195,36,"255,178,76",.24);
    // Warm uplights into the two public square trees.
    for(const t of active.front.filter(f=>f.id==="strom-zapad" || f.id==="strom-vychod")){
      glow(c,t.x+t.w*.5,t.y+t.h*.58,t.w*.58,t.h*.46,"255,194,96",.38);
    }
    // Architectural night lighting for all built houses, towers, stadium, racetrack, garage and factories.
    const highTowers=[];
    for(const f of active.front){
      const cx=f.x+f.w*.5, cy=f.y+f.h*.52;
      if(/^(?:\d\d|D\d+)$/.test(f.id)){
        const tall=f.h>95;
        // Ground-floor warm spill and facade uplighting.
        glow(c,cx,f.y+f.h*.78,Math.max(24,f.w*.68),Math.max(16,f.h*.34),"255,184,78",tall?.42:.34);
        glow(c,cx,cy,Math.max(20,f.w*.58),Math.max(18,f.h*.44),"255,204,110",tall?.36:.26);
        if(tall){
          // Skyscraper crown accent and subtle vertical architectural light wash.
          glow(c,cx,f.y+f.h*.16,f.w*.52,f.h*.24,"255,216,136",.36);
          highTowers.push(f.id);
        }
      }else if(f.id==="STD"){
        // Iconic bright stadium floodlights illuminating the pitch and arena rim.
        glow(c,cx,f.y+f.h*.48,f.w*.48,f.h*.34,"255,248,218",.68);
        glow(c,cx,f.y+f.h*.46,f.w*.64,f.h*.48,"255,222,148",.38);
        for(const [ux,uy] of [[.18,.28],[.82,.26],[.22,.70],[.78,.68]]){
          glow(c,f.x+f.w*ux,f.y+f.h*uy,26,18,"255,244,200",.62);
        }
      }else if(f.id==="TR"){
        // Warm racetrack floodlights around the circuit.
        glow(c,cx,cy,f.w*.54,f.h*.48,"255,198,104",.36);
        for(const [ux,uy] of [[.22,.35],[.52,.25],[.78,.42],[.35,.72],[.68,.70]]){
          glow(c,f.x+f.w*ux,f.y+f.h*uy,34,18,"255,212,126",.34);
        }
      }else if(f.id==="GAR"){
        glow(c,cx,f.y+f.h*.72,f.w*.62,f.h*.42,"255,202,108",.46);
      }else if(/^F[1-4]$/.test(f.id)){
        glow(c,cx,f.y+f.h*.68,f.w*.56,f.h*.40,"255,186,84",.40);
      }
    }
    // Harbour quay floodlights and warm reflection on the bay water when built.
    if(active.harbour || active.growth?.land?.some(plot=>plot.id==="pristav"&&plot.progress>0)){
      for(const [hx,hy] of [[1072,732],[1175,716],[1295,708],[1395,720]]){
        glow(c,hx,hy,36,16,"255,198,98",.46);
        glow(c,hx,hy+36,28,22,"255,182,82",.22);
      }
    }
    c.restore();
    return highTowers;
  }
  const squareMasks=new Map();
  function prepareSquare(active,c){
    const mods=active.squareDecorations;
    active.squareItems=[];
    active.garlands=[];
    const layout=mods.noc ? squareLayout.concat(streetLights(active)) : squareLayout;
    const edge=active.rail=foreground(active);
    for(const [id,i,x,y,width,promenade=false] of layout){
      if(!mods[id])continue;
      const image=tile(i,mods),height=width*image.height/image.width;
      if(!squareMasks.has(i)){
        const left=Math.floor(-width/2),top=Math.floor(-height),surface=document.createElement("canvas");
        surface.width=Math.ceil(width/2)-left;surface.height=-top;
        const ink=surface.getContext("2d");
        ink.drawImage(tile(i),-width/2-left,-height-top,width,height);
        squareMasks.set(i,MestoPobrezie.paintedMask(id,left,top,ink,id==="lavicka"?8:64));
      }
      const item={id,image,x,y,width,height,hit:squareMasks.get(i)};
      if(i===1)item.footX=x-2.5;
      if(promenade){
        item.rail=edge;
        item.window=streetWindow(edge,x,y);
      }
      active.squareItems.push(item);
      if(i===1 && active.night){
        c.save();
        if(item.window)c.clip(item.window);
        lampLight(c,x,y,width,Boolean(mods.noc));
        c.restore();
      }
    }
    active.lamps=active.squareItems.filter(item=>item.footX!==undefined);
  }
  function insideFixture(item,dx,dy){
    const hit=item.hit,x=Math.floor(dx)-hit.left,y=Math.floor(dy)-hit.top;
    if(x<0 || x>=hit.width || y<0 || y>=hit.height)return false;
    if(overRail(item.rail,item.x+dx,item.y+dy))return false;
    const bit=y*hit.width+x;
    return Boolean(hit.mask[bit>>3] & (1<<(bit&7)));
  }
  function pickSquare(active,wx,wy){
    if(active.vychod?.mailboxHit?.(wx,wy))return '06';
    const items=active.squareItems;
    if(!items)return null;
    for(let i=items.length-1;i>=0;i--){
      const item=items[i];
      if(item.vUlici)continue;
      let dx=wx-item.x,dy=wy-item.y;
      if(item.id==="ovocny_strom" && (active.treeAngle || active.treeSkew)){
        if(active.treeSkew)dx-=active.treeSkew*dy;
        if(active.treeAngle){
          const cos=Math.cos(active.treeAngle),sin=Math.sin(active.treeAngle);
          [dx,dy]=[cos*dx+sin*dy,-sin*dx+cos*dy];
        }
      }
      if(insideFixture(item,dx,dy))return "ozdoba/"+item.id;
    }
    return null;
  }
  const mistByLight=new Map();
  function paintedSeaMist(scene,night){
    if(mistByLight.has(night))return mistByLight.get(night);
    // Compress brushwork from the open sky into a low bank above the sea.
    const mist=document.createElement("canvas");
    mist.width=290;mist.height=30;
    const ink=mist.getContext("2d"),w=mist.width,h=mist.height;
    ink.drawImage(scene,8,10,388,64,0,0,w,h);
    const im=ink.getImageData(0,0,w,h),pixels=im.data;
    const tint=night?[148,176,201]:[239,241,230];
    for(let x=0;x<w;x++){
      const u=(x+.5)/w,ends=Math.sin(Math.PI*u)**1.6;
      const middle=.54+.09*Math.sin(8*u)+.035*Math.sin(24*u);
      for(let y=0;y<h;y++){
        const i=(y*w+x)*4;
        const brush=Math.max(0,Math.min(1,night?(pixels[i+1]-18)/38:(pixels[i]-116)/119));
        const v=((y+.5)/h-middle)/(.18+.11*brush);
        pixels[i]=tint[0];pixels[i+1]=tint[1];pixels[i+2]=tint[2];
        pixels[i+3]=Math.round((night?86:111)*ends*Math.exp(-v*v)*(.16+.84*brush));
      }
    }
    ink.putImageData(im,0,0);mistByLight.set(night,mist);return mist;
  }
  function drawSeaMist(c,mist,time){
    const drift=Math.sin(time*.052);
    c.drawImage(mist,1347+12*drift,150,294,30);
    c.save();c.globalAlpha*=.72;
    c.drawImage(mist,1479+7*Math.sin(time*.059+.8),163,180,20);
    c.restore();
  }
  // Centres and half-extents of painted sprays, in the coordinates of their source.
  // Leave trunks, pots, paths and gaps between the boughs in the still painting.
  const westPines=[
    [165,513,14,9],[185,505,13,9],[201,494,16,10],[218,492,17,10],
    [235,494,14,9],[210,503,13,7],[249,504,17,7],[267,512,7,5],
    [141,527,12,7],[161,533,16,9],[181,533,13,7],[193,533,7,5],
    [118,546,13,9],[133,550,15,9],[153,542,15,8],[106,567,11,7],[87,575,12,9]
  ];
  const cliffGarden=[
    [207,660,12,7],[219,652,12,8],[229,648,9,7],[247,662,12,9],
    [262,659,10,8],[275,665,12,7],[254,674,9,6]
  ];
  const squareSprays=[[.52,.17,.20,.17],[.37,.30,.18,.17],[.67,.28,.16,.17],
    [.17,.52,.16,.16],[.42,.50,.18,.18],[.81,.51,.16,.16],[.74,.65,.13,.10],[.27,.64,.14,.12]];
  const orchardSprays=[[55,51,26,22],[87,37,24,23],[129,30,27,22],[165,48,27,23],
    [139,65,21,21],[84,87,29,25],[44,85,24,21],[39,122,22,22],
    [189,84,24,22],[166,116,24,23],[194,133,19,18],[64,137,19,14]];
  const flowerSprays=[[48,79,31,26],[77,46,29,25],[120,44,32,28],[166,55,33,26],[204,79,27,22]];
  // Short, tapered strokes along the tips of the sunlit branches. Keep both
  // the hue and shade from the underlying season, including the night lights.
  function leafTips(sheet,sprays){
    const rgba=sheet.getContext("2d").getImageData(0,0,sheet.width,sheet.height).data;
    const tips=document.createElement("canvas");
    tips.width=sheet.width*3;tips.height=sheet.height*3;
    const c=tips.getContext("2d");c.scale(3,3);
    for(const {u,w,h,phase} of sprays){
      const k=((2+h/2)*sheet.width+u+w/2)*4;
      if(rgba[k+3]<150)continue;
      const r=rgba[k],g=rgba[k+1],b=rgba[k+2];
      const dark=`rgba(${r*.57},${g*.60},${b*.64},.52)`;
      const light=`rgba(${Math.min(255,r*1.23+g*.18)},${Math.min(255,g*1.27)},${b*1.15+g*.18},.72)`;
      for(let j=0;j<9;j++){
        const a=phase+j*2.40,radius=.07+.029*j;
        const x=u+w*(.48+radius*Math.cos(a)),y=2+h*(.43+.75*radius*Math.sin(a));
        const l=Math.min(1.95,w*.12)*(.76+.22*Math.cos(a*3));
        c.save();c.translate(x,y);c.rotate(-.8+.76*Math.sin(phase+j));
        c.beginPath();c.moveTo(-l,0);c.quadraticCurveTo(-l*.2,-l*.92,l,-l*.12);
        c.quadraticCurveTo(l*.28,l*.83,-l,0);c.fillStyle=j%3?light:dark;c.fill();c.restore();
      }
    }
    return tips;
  }
  // A soft edge keeps the original brush strokes continuous across overlapping branches.
  // Build once per scene from the current lit and seasonally tinted artwork.
  function foliage(source,regions,x,y,strength,scale=1,detail=false,phaseScale=1){
    const sheet=document.createElement("canvas");
    sheet.width=regions.reduce((w,r)=>w+2*Math.ceil(r[2])+4,0);
    sheet.height=2*Math.ceil(Math.max(...regions.map(r=>r[3])))+4;
    const c=sheet.getContext("2d"),sprays=[];
    let u=2;
    for(const [cx,cy,a,b] of regions){
      const rx=Math.ceil(a),ry=Math.ceil(b),w=2*rx,h=2*ry;
      const left=Math.round(cx)-rx,top=Math.round(cy)-ry;
      c.drawImage(source,left,top,w,h,u,2,w,h);
      c.save();c.beginPath();c.rect(u,2,w,h);c.clip();
      c.translate(u+rx,2+ry);c.scale(rx,ry);
      const mask=c.createRadialGradient(0,0,0,0,0,1);
      mask.addColorStop(0,"#000");mask.addColorStop(.52,"#000");mask.addColorStop(1,"transparent");
      c.globalCompositeOperation="destination-in";c.fillStyle=mask;
      c.fillRect(-1,-1,2,2);c.restore();
      // Veterná fáza má vlastnú mierku. Výmena textúry nesmie meniť
      // časovanie a amplitúdu pohybu jednotlivých konárov.
      const phase=cx*phaseScale*.47+cy*phaseScale*.31;
      sprays.push({u,w,h,dx:(left+rx)*scale,dy:(top+ry)*scale,phase,reach:(.82+.18*Math.cos(phase))*strength});
      u+=w+4;
    }
    return {sheet,sprays,x,y,scale,tips:detail?leafTips(sheet,sprays):null};
  }
  function drawFoliage(c,group,time,wind,view){
    const {sheet,sprays,x,y,scale,tips}=group;
    for(const sp of sprays){
      const {dx,dy,phase,reach,u,w,h}=sp;
      // Cull offscreen branches at high zoom, allowing room for sway and rotation.
      const pad=(w+h)*scale*.5+6;
      if(view && (x+dx+pad<view.left || x+dx-pad>view.right ||
          y+dy+pad<view.top || y+dy-pad>view.bottom))continue;
      // Gusts move inland. Branches lag the gust and the tips spring back a little faster.
      const t=time-(x+dx)*.007-dy*.012;
      const gust=.63+.23*Math.sin(.71*t)+.14*Math.sin(1.13*t+.8);
      const sway=gust*(.76*Math.sin(t*1.78)+.24*Math.sin(t*2.83+.8));
      const flutter=Math.sin(t*3.84+phase)+.42*Math.sin(t*5.31+phase*1.6);
      const bend=wind*reach*(sway+.21*flutter);
      // Each cluster follows an arc about its attachment to a larger limb.
      const arm=9+reach*3,side=arm*.46*Math.cos(phase),angle=bend/arm;
      c.save();c.translate(x+dx-side,y+dy+arm);c.rotate(angle);
      c.translate(side,-arm);
      const width=w*scale,height=h*scale;
      c.drawImage(sheet,u,2,w,h,-width/2,-height/2,width,height);
      if(tips){
        c.rotate(wind*flutter*.11);
        c.globalAlpha*=.78+.14*flutter;
        c.drawImage(tips,u*3,6,w*3,h*3,-width/2,-height/2,width,height);
      }
      c.restore();
    }
  }
  // Vybavenie južného predpolia patrí do pôvodnej maľby final, iba STD L5.
  // Pôvodný 1672 × 941 podklad slúži pre chodníky, masky a výber aj po doplnení detailu.
  const stadionCache=new Map(),namestieCache=new Map(),fontanaCache=new Map(),lipaCache=new Map(),bicykelCache=new Map(),vstupyCache=new Map(),atriumCache=new Map(),okolieCache=new Map();
  const zapadCache=new Map(),arenaCache=new Map();
  const dvorCache=new Map(),terasaCache=new Map();
  // The day and night scenes can share a plate. Release it after the last user has retired.
  const platesByModel=new WeakMap();
  function retain(model,entry){
    if(!platesByModel.has(model))platesByModel.set(model,new Set());
    const held=platesByModel.get(model);
    if(!held.has(entry)){held.add(entry);entry.refs++}
    return entry
  }
  function retire(...models){
    for(const model of models){
      const held=platesByModel.get(model);
      if(!held)continue;
      for(const entry of held)if(--entry.refs===0)entry.dispose();
      platesByModel.delete(model)
    }
    for(const [id,m] of okolieCache)if(!m.size)okolieCache.delete(id)
  }
  function stadionPredpolie(active,west=false,hit,drawSite,court=false,decor=null,terrace=false,east=false,square=0,under=null){
    if(square||east?false:terrace?!active.levels['07']:court?!active.levels['07']&&!['28','29','30'].some(id=>active.levels[id]===5):active.levels.STD!==5)return null;
    const night=active.night,season=active.squareDecorations.season||(active.options.winter?'zima':'leto');
    const shelf=!active.growth || active.growth.land.some(p=>p.id==='trening');
    if(square===6&&!okolieCache.has(under.id))okolieCache.set(under.id,new Map());
    const cache=square===7?arenaCache:square===6?okolieCache.get(under.id):square===5?atriumCache:square===4?vstupyCache:square===3?bicykelCache:square===1?fontanaCache:square===2?lipaCache:east?namestieCache:terrace?terasaCache:court?dvorCache:west?zapadCache:stadionCache;
    const houses=court?['06','07','08','STD']:[];
    const sites=west||court?(active.options.staveniska||[]).filter(s=>houses.includes(s.id)&&!s.stoji):[];
    const lowD17=terrace&&active.front.some(f=>f.id==='D17'&&f.y+f.h>335);
    const home=active.levels['06']||0;
    const northStreet=!!(active.levels['07']||active.levels['08']||active.levels['09']);
    const paved=!!(home&&northStreet);
    const extraLamp=home===5&&active.levels['07']===5;
    const lit=!!(night&&active.options.items.noc);
    const urban=square===2&&active.levels['01']===5&&active.levels['02']===5;
    const joint=square===2&&!!(active.levels['01']&&active.levels['02']);
    const pedal=square===3&&active.front.find(f=>f.id==='bicykel');
    const bikeRack=square===3&&active.front.find(f=>f.id==='stojan');
    const shop=active.levels['02']||0;
    const byD13=square===4&&active.front.some(t=>t.id==='D13');
    const store=active.levels['01']||0;
    const steps=!!(store===5&&shop===5&&home===5&&active.levels['07']===5);
    const brick=active.levels['03']||0;
    const stateSTD=active.levels.STD||0,stepSTD=active.options.stages?.STD||0;
    const key=(active.dual?"dual/":"solo/")+(square===7?JSON.stringify([stateSTD,stepSTD,season,night,lit]):square===6?JSON.stringify([active.levels[under.id],season,night,under.runs]):square===5?JSON.stringify([brick,season,night,under?.runs]):square===4?[season,night,shop,store,steps,byD13].join('/'):square===3?[season,night,lit,shop,pedal.key,bikeRack.key].join('/'):square===1?[night,lit,season==='zima',season].join('/'):
      square===2?[urban,joint,season,night,lit].join('/'):east?JSON.stringify([home,paved,extraLamp,season,night,active.levels['07']===5]):terrace?JSON.stringify([active.levels['07'],season,night,lowD17]):court?JSON.stringify([season,night,houses.map(id=>active.levels[id]||0),active.options.color,sites]):west?[season,night,...houses.map(id=>active.levels[id]||0),
      ...sites.map(s=>s.id+'-'+s.postup)].join('/'):
      [season,night,shelf].join('/'));
    if(cache.has(key)){
      const used=cache.get(key);cache.delete(key);cache.set(key,used);return retain(active,used)
    }
    const winter=season==='zima',fall=season==='jesen',spring=season==='jar';
    const hd=square===7||east||square===1?4:3,list=[],pi=Math.PI;
    const windScale=active.dual?4:5;
    let seed=41271,g,maskOnly=false;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const palette=new Map();
    function color(c){
      if(typeof c!=='string'||c[0]==='#'||!night)return typeof c==='string' && c[0]!=='#'?'#'+c:c;
      if(palette.has(c))return palette.get(c);
      const n=parseInt(c.slice(0,6),16),v=[(n>>16)*.39+6,((n>>8)&255)*.48+10,(n&255)*.67+31];
      const a='#'+v.map(i=>Math.round(i).toString(16).padStart(2,'0')).join('')+c.slice(6);
      palette.set(c,a);return a
    }
    function grad(x,y,u,v,...cs){
      const a=g.createLinearGradient(x,y,u,v);cs.forEach((c,i)=>a.addColorStop(i/(cs.length-1),color(c)));return a
    }
    const [left,top,width,height,baseZ]=square===7?[1230,304,330,128,300]:square===6?under.box:square===5?[580,238,136,107,234]:square===4?[464,296,296,102,294]:square===3?[489,351,192,87,350]:square===1?[668,354,270,158,350]:square===2?[598,310,78,87,300]:east?[812,301,165,104,300]:terrace?[948,310,149,87,308]:court?(['28','29','30'].some(id=>active.levels[id]===5)?[930,360,254,147,350]:[960,373,106,43,350]):west?[1100,278,230,178,280]:[1279,358,347,180,350];
    const plate=document.createElement('canvas');
    plate.width=width*hd;plate.height=height*hd;
    const ctx=plate.getContext('2d');
    // Farba sa zloží raz. Mapa hĺbky uchováva iba siluety potrebné pre prechod postavičky.
    const depthWidth=plate.width,depthHeight=plate.height;
    let zmap=new Uint8Array(depthWidth*depthHeight);
    const depthAt=(x,y)=>{
      const u=Math.floor((x-left)*hd),v=Math.floor((y-top)*hd);
      return u>=0&&u<depthWidth&&v>=0&&v<depthHeight&&zmap[u+v*depthWidth]?baseZ+zmap[u+v*depthWidth]:0
    };
    let mailboxHit;
    const lightMasks=[];
    function tile(id,x,y,w,h,depth,paint){
      const image=document.createElement('canvas');image.width=w*hd;image.height=h*hd;
      g=image.getContext('2d',{willReadFrequently:true});g.scale(hd,hd);g.translate(-x,-y);
      const initial=seed;
      g.lineCap='round';g.lineJoin='round';paint();
      const ox=(x-left)*hd,oy=(y-top)*hd;
      if(ox<0||oy<0||ox+image.width>plate.width||oy+image.height>plate.height)throw Error('Mimo vrstvy '+id);
      ctx.drawImage(image,ox,oy);
      const data=g.getImageData(0,0,image.width,image.height).data;
      // Opakovaná kresba len pre masku. Používa ten istý seed, no vynechá tiene a žiaru.
      let solid=null;
      const isBox=id==='vychod-schranka-06',isLight=id.startsWith('std-svetlo-');
      // Jemný raster potrebujú len malá schránka a štyri lampy, nie celé námestie.
      const maskD=isBox||isLight?7:hd, stride=w*maskD, rows=h*maskD;
      if(depth){
        const next=seed;
        seed=initial;maskOnly=true;
        if(maskD!==hd){
          const fine=document.createElement('canvas');
          fine.width=stride;fine.height=rows;
          g=fine.getContext('2d',{willReadFrequently:true});
          g.setTransform(maskD,0,0,maskD,-x*maskD,-y*maskD);
          g.lineCap='round';g.lineJoin='round';
        }else g.clearRect(x,y,w,h);
        paint();
        solid=g.getImageData(0,0,stride,rows).data;
        if(maskD!==hd)g.canvas.width=g.canvas.height=1;
        maskOnly=false;seed=next
      }
      if(isBox||isLight){
        const mask=new Uint8Array(Math.ceil(stride*rows/8));
        for(let i=0;i<stride*rows;i++)if(solid[4*i+3]>128)mask[i>>3]|=1<<(i&7);
        const inside=(px,py)=>{
          const u=Math.floor((px-x)*maskD),v=Math.floor((py-y)*maskD),i=v*stride+u;
          return u>=0&&u<stride&&v>=0&&v<rows&&!!(mask[i>>3]&(1<<(i&7)))
        };
        if(isBox)mailboxHit=inside;else lightMasks.push(inside)
      }
      let minX=image.width,maxX=-1,minY=image.height,maxY=-1,n=0,shadow=0;
      for(let v=0;v<image.height;v++){
        for(let u=0,i=v*image.width*4+3;u<image.width;u++,i+=4){
          if(data[i]<=10)continue;
          if(depth){
            const k=maskD===hd?i:4*(Math.floor((v+.5)*maskD/hd)*stride+Math.floor((u+.5)*maskD/hd))+3;
            if(data[i]>128&&solid[k]<=128)shadow++;
            if(solid[k]>128)zmap[ox+u+(oy+v)*plate.width]=depth-baseZ;
          }
          minX=Math.min(minX,u);minY=Math.min(minY,v);maxX=Math.max(maxX,u);maxY=Math.max(maxY,v);n++
        }
      }
      const margins=[minX,minY,image.width-1-maxX,image.height-1-maxY];
      list.push({id,box:[x,y,w,h],depth,interactive:false,px:n,excludedShade:shadow,margins});
      image.width=image.height=1;g=null
    }
    function path(d,c,edge,w=.16){
      const a=typeof d==='string'?new Path2D(d):d;
      if(c){g.fillStyle=color(c);g.fill(a)}
      if(edge){g.lineWidth=w;g.strokeStyle=color(edge);g.stroke(a)}
    }
    function line(p,c,w=.18){
      const a=new Path2D();for(const t of p)a.lineTo(...t);path(a,null,c,w)
    }
    function poly(p,c,e,w){
      const a=new Path2D();for(const t of p)a.lineTo(...t);a.closePath();path(a,c,e,w)
    }
    function dot(x,y,r,h,c,angle=0,e,w){
      const a=new Path2D();a.ellipse(x,y,r,h,angle,0,2*pi);path(a,c,e,w)
    }
    function box(x,y,w,h,c,edge,d,r=0){
      const a=new Path2D();a.roundRect(x,y,w,h,r);path(a,c,edge,d)
    }
    function shade(x,y,r,h,c='4d2b24',density=.52,angle=0){
      if(maskOnly)return;
      g.save();g.translate(x,y);g.rotate(angle);g.scale(r,h);
      const gr=g.createRadialGradient(0,0,.08,0,0,1);
      const a=color(c);gr.addColorStop(0,a);gr.addColorStop(.58,a+'ad');gr.addColorStop(1,a+'00');
      g.globalAlpha*=density;dot(0,0,1,1,gr);g.restore()
    }
    const leaves=winter?['253b39','36534a','54736a','829d93','b2cbc5','e5f2ee','fffefd']:
     fall?['572b1c','88401d','b95117','d8741b','ef9927','ffbf42','ffe185']:
     spring?['21391c','315c25','4c8126','78a92f','a1c43d','c4d942','edec89']:
     ['1c351c','284f22','3e6e22','65912a','92ad28','bbca33','ece270'];
    const flowers=['fcf8de','fff8cb','f48394','cf416d','ffadb2','f8ca49'];
    function flower(x,y,r,c){
      for(let j=0;j<5;j++){
        const a=j*1.257;dot(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.51,r*.51,r*.35,c,a)
      }
      dot(x,y,r*.33,r*.29,'ffce4d')
    }
    function tuft(x,y,r,h,k,bloom=false){
      const dark=leaves[Math.max(0,k-1)],mid=leaves[k],pale=leaves[k+1];
      dot(x,y,r,h,grad(x-r*.4,y-h,x+r*.35,y+h,pale,mid,dark,leaves[0]));
      for(let j=0;j<Math.ceil(r*6.5);j++){
        const a=rnd()*pi*2,d=Math.sqrt(rnd()),u=Math.cos(a)*d,v=Math.sin(a)*d;
        const l=Math.max(0,Math.min(5,Math.round(k-.85*u-1.6*v+rnd()*1.8-1)));
        const xx=x+r*u,yy=y+h*v,b=(.05+rnd()*.16)*r;
        dot(xx,yy,b*1.25,b*.76,leaves[l],a+.3);
        dot(xx-b*.38,yy-b*.5,b*.87,b*.41,leaves[l+1],a-.5);
        if(winter && v<-.45)dot(xx,yy-.3,b*1.45,b*.9,'f3f6fa',a*.05);
        if(!winter&&bloom&&j%5===0)flower(xx,yy,.37+rnd()*.44,flowers[~~(rnd()*5)])
      }
    }
    function hedge(x,y,w,h,ang,bloom){
      g.save();g.translate(x,y);g.rotate(ang);
      shade(1,1,w*1.25,h*.8,'302218',.75);
      dot(0,-h*.22,w*.96,h*.49,grad(0,-h*.28,0,h*.36,leaves[0],leaves[1],leaves[0]+'50'));
      for(let j=0;j<w*3.4;j++){
        const u=rnd()*2-1;
        const yy=(rnd()*.47-.18)*h*Math.sqrt(1-u*u);
        dot(u*w,yy,.52+rnd()*.81,.38+rnd()*.61,leaves[1+~~(rnd()*2)],u);
        if(bloom&&!winter&&j%6===0)flower(u*w,yy,.38+rnd()*.38,flowers[~~(rnd()*6)])
      }
      const n=Math.ceil(w/2.1);
      for(let j=0;j<n;j++){
        const u=(j+.5)/n*2-1;
        tuft(u*w*.94,-h*(.25+.32*(1-u*u)+rnd()*.18),2.3+rnd()*1.65,h*(.45+rnd()*.18),2+~~(rnd()*2),bloom&&j%3===0)
      }
      g.restore()
    }
    function rosette(x,y,r){
      g.save();g.translate(x,y);g.scale(1,.51);
      for(const [a,w,c]of [[1,1.3,'ffe6b7'],[.93,.23,'c38559'],[.74,.65,'ffd7a3'],[.43,.95,'ffebb9'],[.33,.24,'b9694c']])
        dot(0,0,a*r,a*r,null,0,c,w);
      for(let i=0;i<32;i++){
        g.rotate(pi/16);line([[.74*r,0],[.95*r,0]],'be825750',.13);
        if(i%4===0)poly([[.18*r,0],[.42*r,-1.2],[.67*r,0],[.42*r,1.2]],'fff1c4','e7a980',.13)
      }
      dot(0,0,r*.18,r*.18,'d58a57',0,'fff1c7',.65);g.restore()
    }
    function plaza(){
      // Tvar lemuje pätu arény a pôvodný oblúk zábradlia. Otvorený pri schodoch.
      const area=new Path2D('M1317 436 Q1323 429 1337 429 Q1363 431 1382 430 Q1429 431 1450 428 Q1485 427 1516 422 Q1541 417 1554 410 Q1574 418 1586 431 C1562 452 1519 461 1486 472 Q1440 488 1402 480 Q1373 478 1349 472 L1322 461Z');
      g.save();g.clip(area);
      box(1316,404,280,86,grad(1391,420,1407,485,'ce8e67','f3bf89','f8ca94','e5a678'));
      for(let j=0;j<23;j++){
        for(let i=0;i<42;i++){
          let x=1311+i*7.1+(j%2)*3.55,y=410+j*3.55;
          box(x,y,7.1,3.55,['fbd8a248','edb3804d','ffdead52','c582632a','e5956726'][~~(rnd()*5)],'ad6b493d',.13,.14);
          line([[x+.3,y+.21],[x+6.85,y+.21]],'fff4c35a',.14)
        }
      }
      for(let i=0;i<4400;i++)dot(1315+rnd()*277,409+rnd()*79,.03+rnd()*.21,.04+rnd()*.11,i%2?'86412729':'fff7cf56');
      rosette(1396.6,447.4,22);rosette(1365,470.4,21);rosette(1491,459.7,14);
      path('M1396 433 L1396 438 M1378 453 L1372 459 M1413 454 L1422 459',null,'ffebbe',1.3);
      shade(1365,430,89,6,'714532',.56);shade(1494,424,68,6,'794032',.52,-.122);
      // Vytratenie okrajov do existujúcej dlažby.
      g.globalCompositeOperation='destination-out';
      g.strokeStyle='#00000061';for(const w of [5,3,1.6,.9]){g.lineWidth=w;g.stroke(area)}
      g.restore()
    }
    function rail(){
      const point=(t,z)=>[1487+107*t,473.2-27.8*t-3.1*t*t-9.16*t*t*t-z];
      for(let j=0;j<12;j++){
        const t=j/11,[x,y]=point(t,0);
        line([[x,y],[x,y-5.3]],'54453a',.65);
        line([[x-.16,y],[x-.16,y-5.3]],'efd69a',.21);
        dot(x,y,.76,.35,'726251');dot(x,y-5.4,.51,.42,'fce4a6',0,'655139',.16)
      }
      for(const z of [1.35,4.7,5.25]){
        const pts=Array.from({length:61},(_,i)=>point(i/60,z));
        line(pts,'635040',z>5?.67:.35);line(pts.map(([x,y])=>[x,y-.17]),'ffe1ad',.19)
      }
    }
    function wheel(x,y,r,tyre,thin=false){
      const w=thin?.51:.72;
      dot(x,y,r,r,null,0,tyre,w);
      dot(x,y,r-w*.57,r-w*.57,null,0,'fff3cc',thin?.17:.28);
      dot(x,y,r-w,r-w,null,0,'806653',.12);
      for(let j=0;j<14;j++){
        const a=pi*j/7;
        line([[x,y],[x+(r-w)*Math.cos(a),y+(r-w)*Math.sin(a)]],j%2?'645643a6':'ffeed5ce',thin?.095:.15)
      }
      dot(x,y,.49,.49,'403635',0,'ffe7af',.12)
    }
    function cycle(x,y,size,paint,bar,dir){
      g.save();g.translate(x,y);g.transform(dir*size,-.28*dir*size,0,size,0,0);
      shade(1.1,-.1,10.6,1.05,'574335',.54);
      for(const ax of [-5.25,5.25]){
        g.save();g.translate(ax,-3.3);g.transform(1,.21*dir,0,1,0,0);
        wheel(0,0,3.32,'252e37',true);
        path('M-3.54 -.86 A3.72 3.72 0 0 1 2.95 -2.22',null,'b78145',.29);
        g.restore()
      }
      const rear=[-5.25,-3.3],gear=[-.62,-3.2],seat=[-2,-7.42],fork=[3.03,-7.8],front=[5.25,-3.3];
      const frame=[rear,gear,[-2.35,-8.84],seat,rear,seat,bar?[2.67,-7.83]:[.06,-5.9],fork,gear,fork,front];
      line([rear,[-.5,-2.61],rear], '352d29',.24);
      line(frame,'3f3129',.71);line(frame,paint,.47);
      line(frame.map(([u,v])=>[u-.08,v-.12]),'fff1bcaf',.12);
      line([[3.09,-7.74],[2.65,-9.41],[3.73,-10.13],[4.53,-10.05]],'273638',.42);
      line([[2.89,-9.38],[3.74,-9.99]],'fce3a2',.15);
      line([[3.83,-10.16],[4.79,-10.12]],'783618',.47);
      path('M-3.92 -9 Q-3.7 -9.93 -2.27 -9.54 L-.7 -9.15 Q-.41 -8.67 -2.63 -8.56 Q-3.88 -8.36 -3.92 -9Z','64351e','452614',.17);
      line([[-3.55,-9.23],[-2.41,-9.21]],'ffbe6f',.21);
      dot(-.62,-3.2,1.02,1.02,'465757',0,'ffe6b4',.16);
      line([[-.76,-3.2],[.07,-1.91],[.91,-1.91]],'322921',.28);
      if(!bar){
        poly([[3.6,-8.58],[6.76,-8.73],[6.45,-6.84],[4.04,-6.85]],'bf7935','713b25',.2);
        for(let i=0;i<4;i++)line([[4+i*.71,-8.58],[4.4+i*.56,-6.96]],'ffce86',.16);
        line([[3.6,-8.65],[6.73,-8.79]],'ffe3af',.26)
      }
      g.restore()
    }
    function rack(x,y,n){
      g.save();g.translate(x,y);g.transform(1,-.28,0,1,0,0);
      for(let i=0;i<n;i++){
        const u=i*5.7;
        shade(u+2,0,3.8,.85,'53392d',.5);
        for(let k=0;k<2;k++){
          const a=k?-.14:0;g.save();g.translate(u+a,a);
          path('M0 0 L0 -5.8 Q0 -7.4 1.4 -7.4 L2.8 -7.4 Q4.25 -7.4 4.25 -6.1 L4.25 .12',null,k?'afc7c3':'35414a',k?.24:.74);
          g.restore()
        }
        for(const z of [u,u+4.25])dot(z,0,.73,.32,'40433c',0,'eedcb8',.08)
      }
      g.restore()
    }
    // Zmena mierky okolo dotyku kolies s dlažbou. Vrstva hĺbky sa vyrába z tej istej siluety.
    const cartScale=.5;
    function marketCart(x,y,scale,skew,style,sun=false){
      scale*=cartScale;
      g.save();g.translate(x,y);g.transform(scale,skew*scale,0,scale,0,0);
      const dark='62321e',rim='ffe0a2',trim=['a34827','24655e','236076'][style];
      const oak=grad(-15,0,14,0,'b0622e','f4b65b','e9a658','c47130','ac582c');
      const metal=grad(0,-4,0,-1,'694227','dda54c','6e3619');
      shade(6,0,28,5.7,'4d2a20',.63);shade(10,-2.8,24,7.3,'503536',.42);
      poly([[-17,-19],[14,-19],[15,-8],[-17,-8]],grad(0,-20,0,-7,'4d261a','8e4829','cc8541'),dark,.27);
      for(let i=-16;i<15;i+=3.4)line([[i,-18.5],[i,-7.8]],'67311e',.13);
      box(-16.5,-15.4,32,1.22,oak,dark,.24);
      for(let i=-15;i<=15;i+=2.14){
        const h=1.1+rnd()*1.7;
        box(i,-15.61-h,1.36,h,['ecbc67','b94d2b','4a8864','8eb4a3'][~~(rnd()*4)],'47281c',.16,.33);
        line([[i+.34,-15.85-h+.51],[i+.34,-15.91]],'fff4c2b8',.19);
        box(i+.23,-16.03-h,.9,.52,'ffe7b2')
      }
      if(night)shade(-3,-13.7,18,8,'#ffc554',.7);
      for(const u of [-17,16]){
        box(u-.48,-22,1.01,19.5,grad(u-.53,0,u+.58,0,'773616','f1b863','6e381e'),dark,.24);
        line([[u,-15],[u+(u<0?4:-4),-19.83]],'8a431e',.79)
      }
      poly([[-17.5,-9],[-14,-6.85],[-14,-1.04],[-17.6,-3.4]],'904824',dark,.25);
      box(-14.35,-7.58,31.25,6.35,oak,'5d291c',.33,.27);
      for(let i=0;i<3;i++){
        box(-13.63+9.97*i,-6.69,9.34,4.52,trim,dark,.2,.17);
        box(-13.18+9.97*i,-6.26,8.4,3.66,null,rim,.14,.12)
      }
      for(const i of [-16,-13,15.92])box(i,-8.7,.76,7.27,'eda551',dark,.16,.1);
      box(-14.41,-1.81,31.8,.66,metal,dark,.19);
      for(const a of [-11.64,13.43]){
        wheel(a,-2.92,2.77,'462b22');dot(a,-2.92,.88,.88,'c78b38',0,dark,.18);
        dot(a-.24,-3.21,.34,.34,'ffe7aa')
      }
      poly([[-18,-10.12],[13.62,-10.12],[17.74,-7.32],[-14.99,-7.32]],'ffda99',dark,.25);
      box(-15.27,-7.8,33.2,.96,'f8cc80','723a1e',.25,.18);
      for(let i=0;i<4;i++){
        let a=-15.81+i*7.58;
        const col=['e34e27','f5ae24','80ab32','cc4655'][i];
        box(a,-11.62,7.3,2.8,'8f4b25',dark,.17,.22);
        for(let j=0;j<7;j++){
          const px=a+.87+(j%4)*1.71+(j>3?.82:0),py=-10.64-(j>3?1.26:0)-rnd()*.32;
          if(style===0){
            dot(px,py,.86,1.81,'cd7629',.36,dark,.13);
            dot(px-.09,py-.33,.69,1.49,'f4b755',.36);
            for(let k=-1;k<=1;k++)line([[px-.42-k*.22,py+k*.66],[px+.28-k*.22,py+.12+k*.66]],'a75b2b',.15)
          }else if(style===1){
            dot(px,py,.97,.91,col,0,'783b22',.14);dot(px-.31,py-.32,.26,.2,'ffe9a3');
            dot(px+.35,py-.92,.56,.24,'537730',-.46)
          }else{
            const b=j>3?1:.9;
            box(px-.59,py-2*b,1.22,2.6*b,['2d817b','dd9848','c3533d','3b8991'][i],'482522',.12,.34);
            box(px-.24,py-2.57*b,.58,.68,'7c9f8c');box(px-.38,py-2.8*b,.78,.28,'f9d895');
            box(px-.56,py-b,1.17,.77,'f6de98');
            line([[px-.27,py-1.65*b],[px-.27,py-b]],'fff2c9',.18)
          }
        }
        box(a,-10.45,7.28,1.69,oak,dark,.17,.12);
        line([[a+.27,-10.12],[a+6.9,-10.12]],rim,.18)
      }
      // Markíza s oblým lemom. Chrbát striešky patrí pred spodnú hranu tribúny.
      poly([[-20,-20],[ -16,-30],[15.2,-30],[19.9,-20]],'8c3520',dark,.39);
      const N=13;
      for(let j=0;j<N;j++){
        const x1=-20+40*j/N,x2=-20+40*(j+1)/N;
        const a=-16.4+32.8*j/N,b=-16.4+32.8*(j+1)/N,red=!(j%2);
        const top=red?grad(a,-30,a+1,-20,'ff9c65','f76a3d','ea3b23','c0261e','ff6341'):
          grad(a,-30,a+1,-20,'fff9da','fffceb','fff4d5','f5d5a2','fff5cc');
        const panel=new Path2D();panel.moveTo(a,-30);panel.lineTo(b+.08,-30);panel.quadraticCurveTo(x2+.11,-24.12,x2+.06,-20.4);
        panel.lineTo(x1,-20.4);panel.quadraticCurveTo(x1,-24.1,a,-30);
        path(panel,sun&&red?grad(a,-30,a+1,-20,'fff4b6','f4c278','dc9451','bd6938','ffc96e'):top,'a748291f',.13);
        const scallop=new Path2D();scallop.moveTo(x1,-20.58);scallop.lineTo(x2,-20.58);scallop.lineTo(x2,-19.34);
        scallop.bezierCurveTo(x2,-17.57,x1,-17.57,x1,-19.34);scallop.closePath();
        path(scallop,red?(sun?'b26132':'c72f21'):'f1d197','8d3926',.18)
      }
      line([[-20,-20.58],[20,-20.58]],'ffe3a2',.31);
      line([[-16.4,-30],[16.4,-30]],'7a3925',.41);line([[-16.4,-30.26],[16.34,-30.26]],'ffcf76',.26);
      if(winter)line([[-16,-30.54],[16,-30.54]],'f4f9ff',.85);
      for(const a of [-16.1,16.1]){
        dot(a,-30.68,.7,.7,'d89041',0,dark,.18);dot(a-.16,-30.91,.29,.26,'fff5bc')
      }
      if(night)for(let j=-15;j<=16;j+=6){
        shade(j,-17.6,3.44,2.55,'#ffb638',.68);dot(j,-17.6,.41,.42,'#fff4b1')
      }
      g.restore()
    }
    function linden(){
      g.save();g.translate(1437,467);
      shade(12,2,29,11,'683d2c',.48);
      dot(0,1.3,23.2,10.6,grad(-21,2,18,8,'a66c3f','75402b','ad7551','734730'),0,'714730',.27);
      for(let j=0;j<20;j++){
        const a=pi*j/20;line([[23*Math.cos(a),10.5*Math.sin(a)],[23*Math.cos(a),1.37+10.53*Math.sin(a)]],'76422a',.17)
      }
      dot(0,-.17,23.14,10.63,'fce1a6',0,'be8746',.3);
      dot(0,-.26,21.57,9.54,'557124',0,'9c7142',.28);
      for(let j=0;j<=21;j++)tuft(Math.cos(j*.15)*18.7,-Math.sin(j*.15)*6.67-1.6,3.83,2.95,2,true);
      shade(-.65,0,10,3.3,'332515',.86);
      const bark=grad(-2,0,2.1,0,'69371c','b97537','764221','3c281c');
      path('M-3.34 .22 Q-.8 -3 -1.67 -13 Q-1.83 -18 -9 -24 L-12 -27 L-8 -25 L-6 -28 L-6.1 -24 Q-4.9 -21 -1 -19 L-2 -31 L1 -22 Q6 -24 9 -30 L8 -24 L13 -25 Q8 -22 5 -19 Q.53 -15 1.15 -10 Q1.12 -2 4.12 .26 Q-.32 -.61 -3.34 .22Z',bark,'4b2a1b',.32);
      path('M-1.83 -.46 Q.6 -8 -1.28 -15 Q-2.37 -19 -5.9 -21.9 M-.27 -13 Q1 -18 4 -19.48',null,'df9b4c',.29);
      for(let j=0;j<=18;j++){
        let a=j*pi/18;tuft(Math.cos(a)*17.53,Math.sin(a)*7.16-1.1,3.41,2.49,2+(j%2),true)
      }
      for(let j=0;j<20;j++){
        const a=j*pi/19;tuft(Math.cos(a)*12.6,Math.sin(a)*5.13-1.02,1.64,1.73,2,false);
        if(!winter)flower(Math.cos(a)*12.63,Math.sin(a)*5.13-1.87,.85+rnd()*.53,flowers[2+~~(rnd()*3)])
      }
      for(let i=0;i<42;i++){
        const a=rnd()*pi*2,r=3.25+rnd()*6.97;
        dot(r*Math.cos(a),r*Math.sin(a)*.35,.35+rnd()*.54,.15,leaves[rnd()>.5?2:3],a)
      }
      path('M-2.13 .05 Q-1 -1 -.64 -5.22 M1.9 -.14 Q.47 -1 .63 -4.42 M-.1 -2.54 L-.62 -1.51',null,'713418',.17);
      dot(0,-33,17.38,14.18,leaves[0]);
      const clusters=[[-13,-28,6.65,2],[-8,-24,5.51,2],[0,-25,6,2],[9,-24,6.12,1],[16,-26,5.67,1],[17,-33,4.2,1],[-13,-37,6.3,3],[11,-36,8.35,2],[4,-42,7.53,3],[-1,-35,7.72,3],[-7,-41,6.3,4],[-3,-47,5.7,4],[5,-29,5.58,2],[-8,-31,5.6,3],[-17,-33,4.68,3],[12,-42,4,3],[1,-38,3.9,4]];
      for(const [x,y,r,k] of clusters)tuft(x,y,r,r*.87,k,spring);
      g.restore()
    }

      // Malé stojany a kvetináče na hornej terase majú inú mierku ako stánky dole.
      function pot(x,y,scale,tree){
        g.save();g.translate(x,y);g.scale(scale,scale);
        shade(3,.9,11,2.4,'633728',.59);
        dot(0,-.7,6.65,2.41,grad(-6,-.7,6,.1,'e1a673','f1c493','b36f45','875537'),0,'8e5942',.22);
        dot(0,-1.7,6.65,2.36,'fff0bf',0,'af7856',.18);
        dot(0,-1.7,5.75,1.97,leaves[1]);
        if(tree){
          path('M-1.08 -1.4 Q0 -3.72 -.81 -6.45 L-4.7 -11 L-.38 -8.13 L.06 -13.1 L1.15 -7.3 L5 -10 L.78 -5.3 L1.01 -1.52Z',grad(-.7,0,.7,0,'ad672f','542a1c'),'633819',.14);
          for(const [x,y,a,l] of [[-4,-10,4,2],[4,-10,4,1],[-1,-10,4,3],[4,-14,4,2],[-3,-15,4,3],[.2,-19,3.8,4],[.9,-13,4,3]])tuft(x,y,a,a*.95,l,spring)
        }
        for(let i=0;i<6;i++)tuft((i-2.5)*1.65,-1.11-Math.abs(i-2.5)*.24,1.66,tree?.61:1.75,i%2+2,!tree);
        g.restore()
      }
    function terraceFront(){
      for(const [x,y] of [[1334,418],[1459,417.64]]){
        shade(x,y,11.3,4.18,'654c41',.44);
        g.save();g.translate(x,y);g.transform(.51,.034,0,.51,0,0);
        rack(-15,-1,6);cycle(-6,-1,.91,'cf4c21',true,1);cycle(9,-1,.88,'42758a',false,1);g.restore()
      }
      for(const [x,y,s] of [[1318,417,1.09],[1473.36,416.45,1.08],[1530,406.3,.99],[1536.8,388,.86]])pot(x,y,s,true);
      for(const [x,y,s]of [[1348,414.5,1.02],[1443,414.5,1.04],[1501,410,.79],[1520,408,.86]])pot(x,y,s,false);
      for(const [x,y,slope] of [[1294,412,.062],[1489.04,412.48,-.114]]){
        g.save();g.translate(x,y);g.transform(1,slope,0,1,0,0);
        shade(2,.34,9,1.7,'5b3421',.58);
        for(const a of [-4.18,4.18])line([[a,-4.1],[a+.44,0]],'563a2c',.66);
        for(let j=0;j<3;j++)box(-5.4,-5.24+j*.9,10.8,.78,grad(-6,0,6,0,'d08942','fac479','cb7435'),'713c20',.16,.19);
        poly([[-5.5,-2.61],[5.41,-2.61],[6.1,-1.76],[-4.8,-1.76]],'e59545','714923',.19);
        g.restore()
      }
      g.save();g.translate(1509.25,412.38);g.transform(1,.052,0,1,0,0);
      shade(2,.36,11,2.68,'683523',.48);
      box(-6.38,-9.6,12.6,9.43,grad(-6.5,0,6.2,0,'e7c983','fff0b5','deb26b'),'855339',.22);
      poly([[6.1,-9.4],[9.33,-12.1],[9.33,-2.45],[6.1,-.12]],'8a673d','5a3b2b',.18);
      box(-5.38,-7.77,10.5,4.2,night?'#f5ba66':'714126','af7c45',.22);
      for(let j=0;j<7;j++)box(-5.12+1.42*j,-5.75,1.05,2.18,['efb144','4f8e93','c96027'][j%3],'5e3931',.16,.24);
      box(-5.87,-3.93,11.64,.73,'c9864d','77412b',.15);
      for(let j=0;j<9;j++){
        const a=-7.65+1.65*j;
        poly([[a,-8.25],[a+1.69,-8.25],[a+5.33,-12.39],[a+3.69,-12.39]],j%2?'fff3cf':'f25b38','9f4726',.11);
        box(a,-8.58,1.67,1.17,j%2?'edd2a7':'c33a21','91401c',.08,.31)
      }
      g.restore()
    }
    function pinkTree(){
      g.save();g.translate(1574.5,413.1);
      shade(3,1,18,6,'4a3226',.59);
      hedge(9.47,3.21,11.3,4.7,-.5,true);
      path('M-3.1 .7 Q-1 -2 -1.5 -9 L-10 -18 L-11 -22 L-7 -17 L-1 -13 L-2 -23 L1 -16 L9 -22 L6 -16 L1 -11 Q0 -3 2.4 .3Z',grad(-1.5,0,1.3,0,'7b4627','ac6837','44281e'),'4d281b',.36);
      path('M-1.6 -.4 Q-.55 -5 -1.07 -10 L-5 -15',null,'df9555',.34);
      const blush=fall||winter?leaves:['743039','ae4853','d96577','f28b97','ffa7ad','ffc7bd','ffecdb'];
      for(const [x,y,a] of [[-11,-19,7.6],[2,-22,9],[12,-21,6.8],[-12,-27,6.6],[11,-27,6.7],[-3,-31,8.5],[5,-34,6.2],[-3,-24,7.6],[6,-26,5.9]]){
        dot(x,y,a,a*.91,grad(x,y-a,x,y+a,blush[5],blush[2],blush[0]));
        for(let j=0;j<93;j++){
          const t=rnd()*2*pi,v=Math.sqrt(rnd()),u=Math.cos(t)*v,b=Math.sin(t)*v;
          const i=Math.max(0,Math.min(5,Math.round(2.1-.78*u-2.27*b+rnd()*1.45)));
          const r=.41+rnd()*.82,px=x+a*u,py=y+a*.82*b;
          dot(px,py,r,r*.79,blush[i],t);dot(px-r*.2,py-.34,r*.76,r*.45,blush[i+1],t)
        }
      }
      for(let j=0;j<13;j++){
        const a=j*pi/13;tuft(1+Math.cos(a)*8.55,Math.sin(a)*3.31-1.42,2.1,1.83,2,true)
      }
      g.restore()
    }
    function turn(){
      const bend=(t,o)=>[1594+29*t-16.5*t*t+o*t,433.14-22.15*t-10.54*t*t+o*(1-t)];
      const row=(t,o)=>bend(t,o);
      for(let j=0;j<10;j++){
        g.save();g.globalAlpha=Math.min(1,(10-j)*.14);
        const a=j/10,b=(j+1)/10;
        for(const [lo,hi,fill]of [[-11.2,-2,'edbf8b'],[-2,1.02,'f9d79c'],[1.02,4.82,'b7835a']]){
          const dy=hi>1?1.32:0;
          const v=(t,h)=>{const [x,y]=row(t,h<0?h*(1-.83*t*t):h);return [x,y+(h>2?dy*t:0)]};
          poly([v(a,lo),v(b,lo),v(b,hi),v(a,hi)],fill,lo===-11.2?'bc79534a':'895339',.14)
        }
        g.restore()
      }
      for(let j=0;j<4;j++){
        const [x,y]=bend(j/4,0);line([[x,y],[x,y-5.3]],'54453a',.65);
        line([[x-.16,y],[x-.16,y-5.3]],'efd69a',.21);
        dot(x,y,.76,.35,'726251');dot(x,y-5.4,.51,.42,'fce4a6',0,'655139',.16)
      }
      for(const z of [1.35,4.7,5.25]){
        for(let j=0;j<20;j++){
          g.save();g.globalAlpha=Math.min(1,(20-j)*.13);
          const pts=[j/20,(j+1)/20].map(t=>{const [x,y]=bend(t,0);return [x,y-z]});
          line(pts,'635040',z>5?.67:.35);line(pts.map(([x,y])=>[x,y-.17]),'ffe1ad',.19);g.restore()
        }
      }
      hedge(1609.05,413.12,6.51,3.8,-1.23,false)
    }
    function curb(){
      // Líc kamenného múrika kopíruje stopu pôvodnej rozostretej zábrany.
      const pt=(t,v)=>[1487+107*t,473.2-27.8*t-3.1*t*t-9.16*t*t*t+v];
      const strip=(a,b,h,k,c,e,w)=>{
        const v=[];for(let i=0;i<=12;i++)v.push(pt(a+(b-a)*i/12,h));
        for(let i=12;i>=0;i--)v.push(pt(a+(b-a)*i/12,k));poly(v,c,e,w)
      };
      const fade=grad(1580,430,1594,430,'f4c38f','f4c38fd4','f4c38f00');
      strip(0,1,-11.2,4.2,fade);
      for(let j=1;j<26;j++)line([pt(j/27,-10.9),pt(j/27,-2)],'b8795237',.14);
      for(let j=1;j<3;j++)strip(0,.92,-2.16-j*3,-2.28-j*3,'b970483d');
      for(let j=0;j<27;j++){
        const a=j/27,b=(j+1)/27;
        strip(a,b,-.3,4.82,['b7865d','ba8055','b5815b'][j%3],'895339',.12);
        strip(a,b,-2,.75,j%3?'f4ce98':'ffe0a6','ab7051',.12);
        strip(a,b,.72,1.13,'ffe6b4')
      }
    }
      function strom(x,y,size,variant,scaleY=1){
        g.save();g.translate(x,y);g.scale(size,size*scaleY);
        shade(6,1,25,7,'4f3220',.57,.14);
        dot(0,-.52,16.75,7.44,grad(-16,0,17,0,'ce8051','efbc83','c4824e','925736'),0,'714932',.22);
        for(let i=0;i<16;i++){
          const a=i/16*pi;line([[16.65*Math.cos(a),7.4*Math.sin(a)-.45],[16.65*Math.cos(a),7.4*Math.sin(a)-2.34]],'8e5638',.22)
        }
        dot(0,-2.61,16.7,7.39,winter?'f4f2dc':'ffe6b5',0,'a06b41',.25);
        dot(0,-2.65,15.4,6.55,grad(0,-7,0,3,leaves[0],leaves[3],leaves[1]),0,'98603e',.24);
        for(let i=0;i<13;i++)tuft(Math.cos(i*.26)*13,-Math.sin(i*.26)*5.31-3.78,2.46+rnd(),2.33+rnd(),2,i%2===0);
        shade(2,-2.52,10,3.4,'241900',.79);
        path('M-3.7 -2 Q-1 -5 -1.78 -14 L-9 -21 L-11 -27 L-7 -22 L-2 -19 L-4 -28 L-.4 -22 L1 -31 L1.7 -16 L7 -21 L10 -25 L9 -21 L12 -22 L8 -19 L2 -14 Q.35 -7 3.26 -2 Q1 -2.69 .84 -3 L.47 -1.51 L-1 -3Z',grad(-2,0,2,0,'9b5128','cb8542','7f4227','493020'),'4e2c18',.35);
        path('M-2.31 -2.63 Q.22 -6 -1.05 -14.36 L-6.49 -20 M.54 -12.47 L1.36 -15.68 L5.3 -19',null,'ffd487',.26);
        for(let i=0;i<=17;i++){
          const a=i*pi/17;tuft(Math.cos(a)*12.84,Math.sin(a)*5.16-4,2.37,1.57+rnd()*.96,2+i%2,false);
          if(!winter&&i%2===variant%2)flower(12.32*Math.cos(a),Math.sin(a)*5.2-5.31,.69+rnd()*.57,flowers[(variant*2+i)%6])
        }
        g.save();g.translate(0,-25);g.scale(variant===1?1.12:1,variant===2?1.14:1);
        dot(0,0,12.71,10.75,leaves[0]);dot(-3,-6,9,8.52,leaves[1]);
        // Nerovnomerné trsy, jednotlivé presvetlené lístky a jemné odlesky.
        for(const [u,v,r,k] of [[-9,3,6.22,2],[5,4,6.53,1],[-2,5,5.69,2],[10,1,5.58,1],[-11,-2,5.95,2],[8,-5,6.48,2],[3,-9,6.41,3],[-7,-8,6.45,3],[.2,-4,7.22,3],[-3,-11,5.22,4],[12,-3,3.42,3],[-6,1,4.7,3],[6,1,4.86,2]]){
          const a=u+(rnd()-.5)*2,b=v+(rnd()-.5)*2,R=r*(.92+rnd()*.19);
          dot(a,b,R,R*.86,grad(a-2,b-R,a+2,b+R,leaves[k+1],leaves[k],leaves[1],leaves[0]));
          for(let j=0;j<77;j++){
            const t=rnd()*2*pi,d=Math.sqrt(rnd()),cx=Math.cos(t)*d,cy=Math.sin(t)*d;
            const px=a+cx*R,py=b+cy*R*.85,l=.38+rnd()*.96;
            const i=Math.max(0,Math.min(5,Math.round(k-.91*cx-1.66*cy+rnd()*1.42-.9)));
            const angle=t*.61+variant;
            dot(px,py,l,l*.59,leaves[i],angle);
            dot(px-.43*l,py-.38*l,l*.72,l*.36,leaves[i+1],angle+.54);
            if(winter&&cy<-.54)dot(px,py-.54,l*1.41,.84*l,'f2f7fa',angle*.08);
            if(spring&&j%13===1)flower(px,py,.55+rnd()*.35,variant%2?'f6bace':'fff9dd')
          }
        }
        g.restore();g.restore()
      }
    const shoots=[],arena=square===7?{level:stateSTD,step:stepSTD,heads:[],etfe:0,seats:0}:null;
    if(square===7){
      // Premietnutie štadióna podľa existujúcich piatich malieb. Kotva STD ostáva [1395,396].
      const L=stateSTD,phase=L===1?stepSTD:5,roof=L===5,cx=1396;
      const stone='875237',edge='523627',brass='edb858',brassHi='ffefbc',deep='25363c';
      function part(id,x,y,w,h,foot,paint){
        seed=Array.from(id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,L*901);
        tile('std-'+id,x,y,w,h,foot,paint)
      }
      function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
      function steps(n,f){return Array.from({length:n+1},(_,i)=>f(i/n))}
      // Ovál s dlhšími rovnými úsekmi v strede. Všetky prstence majú ten istý uhol.
      const loop=([y,a,b],t)=>{
        const u=Math.cos(t),v=Math.sin(t);
        return [cx+a*u*(1+.19*v*v),y+b*v*(1+.29*u*u)]
      };
      const arc=(shape,start=0,end=2*pi,n=144)=>steps(n,f=>loop(shape,start+f*(end-start)));
      function band(a,b,c,outline,w=.15,start=0,end=2*pi){
        const p=arc(a,start,end),q=arc(b,end,start);
        poly([...p,...q],c);
        if(outline){line(p,outline,w);line(q,outline,w)}
      }
      function disk(shape,c,edge,width=.19){poly(arc(shape),c,edge,width)}
      function quad(a,b,t,u,c,outline,w=.1){
        poly([loop(a,t),loop(a,u),loop(b,u),loop(b,t)],c,outline,w)
      }
      const topLip=[362.25,109.36,18.82],fascia=[370.57,133.54,33.48];
      const fieldY=roof?358.48:L<3?355.06:354.65,frontY=roof?386.98:L<3?383.65:382.48;
      const halfFar=roof?78.67:L<3?74.23:74.95,halfNear=roof?90.23:L<3?92.44:94.84;
      const pitch=(x,y)=>[cx+(halfFar+(halfNear-halfFar)*y)*x,fieldY+(frontY-fieldY)*y];
      arena.player=[cx,roof?375.35:372.15,2.4];
      arena.goalHeight=8.14;
      arena.pitch=[pitch(-1,0),pitch(1,0),pitch(1,1),pitch(-1,1)];
      const chalk=night?'#dcefd3':'fffcd2',grass=night?['#155349','#206c54','#33845b','#2d7550']:['467b25','619531','91b438','659129'];
      const glass=night?['#583729','#c47839','#ffdc78','#efae52']:['234453','397081','8fbabe','527881'];
      const sandstone=['b16d42','dd9c65','ffdfaa','e9b879'];
      const steel=night?['#172338','#54728a','#a7cdd5','#194052']:['38393a','95816d','ffe6ba','59514d'];
      function turf(){
        const apron=grad(1390,fieldY-5,1390,frontY+3,'98512f','d88a4e','f4c27e','e4ad70');
        const base=roof?[375,97,18.57]:[370,100.28,17.42];
        disk(base,apron,stone,.42);
        for(let i=0;i<3;i++)line(arc([base[0],base[1]-.97-i*1.67,base[2]-i*.54]),'ffe4ab',.16);
        const turfPath=arena.pitch;
        poly(turfPath,grad(cx,fieldY,cx,frontY,...grass),chalk,.24);
        for(let j=0;j<18;j++){
          const a=j/9-1,b=(j+1)/9-1;
          poly([pitch(a,0),pitch(b,0),pitch(b,1),pitch(a,1)],j%2?'f6e95025':'163b1928')
        }
        for(let j=0;j<2540;j++){
          const x=rnd()*2-1,y=rnd(),u=pitch(x,y);
          line([u,[u[0]+rnd()*.85-.4,u[1]-.11-rnd()*.23]],j%3?'f5eb974d':'2c551952',.08+rnd()*.08)
        }
        const draw=(pts,w=.28)=>line(pts.map(t=>pitch(...t)),chalk,w);
        draw([[-.963,.049],[.963,.049],[.963,.951],[-.963,.951],[-.963,.049]],.38);
        draw([[0,.049],[0,.951]],.33);
        const circle=(x,y,r,s,from,to)=>draw(steps(56,t=>[x+Math.cos(from+(to-from)*t)*r,y+Math.sin(from+(to-from)*t)*s]),.29);
        circle(0,.5,.136,.128,0,2*pi);
        dot(...pitch(0,.5),.64,.25,chalk);
        for(const sign of [-1,1]){
          const a=.963*sign;
          draw([[a,.223],[sign*.701,.223],[sign*.701,.777],[a,.777]]);
          draw([[a,.372],[sign*.873,.372],[sign*.873,.628],[a,.628]]);
          circle(sign*.798,.5,.134,.126,sign>0?pi-.764:-.764,sign>0?pi+.764:.764);
          dot(...pitch(.798*sign,.5),.47,.19,chalk);
          for(const y of [.049,.951]){
            const p=pitch(a,y);
            line([p,[p[0],p[1]-2.12]],'fff7bb',.16);
            poly([[p[0],p[1]-2.23],[p[0]-sign*1.45,p[1]-1.83],[p[0],p[1]-1.42]],'fcbc37',stone,.09)
          }
          // Siete sú v rovine kolmíc na pôvodné bránkové čiary.
          const p=(u,v,k=0)=>{const a=pitch(.963*sign,.393+.214*u);return [a[0]+sign*k*4.38,a[1]-v*arena.goalHeight+k*.16]};
          poly([p(0,0),p(1,0),p(1,0,1.43),p(0,0,1.47)],'23362b62');
          poly([p(0,0,1),p(1,0,1),p(1,.83,.88),p(0,.83,.88)],'2d444572');
          for(let j=0;j<=7;j++){
            const t=j/7;
            line([p(t,0,1),p(t,.83,.88),p(t,1)],'fff7d6c9',.126);
            line([p(0,t*.83,1-t*.12),p(1,t*.83,1-t*.12)],'fff7d6cd',.13)
          }
          for(const j of [0,1]){
            for(let k=0;k<5;k++)line([p(j,k*.2),p(j,k*.16,.92)],'fffce3a7',.11);
            line([p(j,0,1),p(j,.83,.88),p(j,1)],'f8edd3',.24)
          }
          const frame=[p(0,0),p(0,1),p(1,1),p(1,0)];
          line(frame,'48433b',.78);line(frame,'fffdf2',.51)
        }
        if(phase>=5){
          const [x,y]=arena.player;
          shade(x+.46,y,2.29,.43,'23391f',.78);
          shade(x+2.01,y-.11,1.07,.39,'1c3219',.91);
          dot(x+1.99,y-.55,.61,.61,grad(x+1.86,y-1.13,x+2.18,y-.08,'ffffff','fffdeb','adc1c5'),0,'2a3636',.11);
          for(const [a,b]of [[3.06,-.73],[2.21,-.96],[3.22,-1.54],[3.62,-.52],[2.53,-.2]])dot(x+a*.67,y+b*.67,.15,.14,'25343d')
        }
      }
      function flag(x,y,h,ink,sign=1){
        const m=grad(x-.33,0,x+.35,0,...steel);
        box(x-.41,y-h,.82,h,m,deep,.14,.18);
        dot(x,y,.99,.33,m,0,edge,.13);dot(x,y-h-.21,.49,.5,brass,0,edge,.12);
        g.save();g.translate(x+.3,y-h+.11);g.scale(sign,1);
        path('M0 .16 Q2.31 -.34 4.32 .42 T9 .78 L7.73 2.26 L9.22 3.74 Q6.85 4.2 4.41 3.65 T0 3.36Z',grad(0,0,9,1,ink,'6fbada',ink,'1b5681',ink),deep,.15);
        path('M.27 .49Q2.62 .12 4.33 .77 T8.5 1.07',null,'f7e9ae',.2);
        dot(2.42,1.84,.77,.84,brassHi);g.restore()
      }
      function scoreboard(x,y,s){
        g.save();g.translate(x,y);g.scale(s,s);
        for(const u of [-5.81,5.81])box(u-.34,-4,.68,4,deep,edge,.13);
        box(-8.73,-9.41,17.46,7.36,grad(-8,-9,4,-2,'d89a48','ffe2a4','885232'),edge,.29,.62);
        box(-8.11,-8.93,16.22,6.11,night?'#14283d':'173640','493e35',.19,.4);
        for(const d of [-3.61,3.61]){
          for(let i=0;i<4;i++)for(let j=0;j<6;j++)if(!i||!j||i===3||j===5)
            dot(d+(i-1.5)*.81,-7.76+j*.76,.29,.29,night?'#fff5ad':'ffdf7b')
        }
        for(const v of [-6.55,-5.09])dot(0,v,.32,.32,night?'#ffcd59':'ffc865');
        line([[-8.37,-9.39],[8.37,-9.39]],winter?'ffffff':'ffe2a4',winter?.62:.22);
        g.restore()
      }
      function light(x,y,w,h,foot,name,n=4){
        arena.heads.push([x,y,w,h,foot]);
        part('svetlo-'+name,Math.floor(x-w*.5)-6,Math.floor(y-h*.5)-5,Math.ceil(w)+14,Math.ceil(foot-y+h*.5)+10,foot,()=>{
          const m=grad(x-1.21,0,x+1.23,0,...steel),a=x-w*.5,b=y-h*.5;
          shade(x+.72,foot,3.85,.89,'352317',.71,-.13);
          box(x-.73,y,1.46,foot-y,m,deep,.15,.25);
          for(const k of [-1,1])line([[x,foot-(foot-y)*.51],[x+k*w*.31,y+h*.32]],deep,.36);
          for(const v of [foot-1.5,foot-.65,y+2.31])box(x-1.02,v-.2,2.04,.39,m,deep,.12,.1);
          dot(x,foot,1.99,.64,m,0,deep,.14);
          box(a,b,w,h,grad(a,b,a,b+h,...steel),deep,.26,.4);
          box(a+.25,b+.24,w-.5,h-.48,'28343c',null,0,.24);
          const rows=h>5?3:2,cw=(w-.65)/n,ch=(h-.61)/rows;
          for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
            const u=a+.33+i*cw,v=b+.31+j*ch;
            const lens=night?grad(u,v,u,v+ch,'#ffc752','#fffbe1','#ffdb95'):grad(u,v,u,v+ch,'d89e59','fff4c4','fffdf3','aa9a7d');
            box(u+.09,v+.08,cw-.18,ch-.16,lens,'4a433a',.1,.19);
            dot(u+cw*.44,v+ch*.36,cw*.22,ch*.23,night?'#fffcf0':'fffef8')
          }
          line([[a+.41,b],[a+w-.45,b]],winter?'fffef5':'e8ce9a',winter?.45:.16)
        })
      }
      // Dva rady oblúkov a podlubie pod vonkajšou membránou.
      function facade(){
        const floor=[382.12,131.72,29.61],top=[368.38,133.12,32.2];
        band(top,floor,grad(1265,370,1524,403,'855438','e9b46b','8e654b','70594e','885335'),edge,.23,0,pi);
        for(let j=0;j<44;j++){
          const a=j*pi/44,b=(j+1)*pi/44;
          const p=(u,v)=>mix(loop(top,a+(b-a)*u),loop(floor,a+(b-a)*u),v);
          const x=p(.5,.46)[0],y=p(.5,.46)[1];
          const glassTint=grad(x-1,y-4,x+2,y+7,...glass);
          quad(top,floor,a,b,glassTint,'533d2e',.27);
          poly([p(.03,.44),p(.83,.44),p(.36,.86),p(.02,.86)],night?'#ffe9a848':'e1efed39');
          for(const k of [.31,.66])line([p(k,.19),p(k,.99)],'53392e',.2);
          for(const k of [.54,.91])line([p(0,k),p(1,k)],'4c382c',.32);
          line([p(.03,.13),p(.03,1)],'72402b',1.31);
          line([p(.03,.13),p(.03,1)],'f3c282',.92);line([p(.06,.13),p(.06,.93)],'fff1ce',.25)
        }
        line(arc(floor,0,pi),'98603c',.58);
        line(arc([381.6,131.78,29.63],0,pi),'ffeac4',.43);
        for(const x of [1385.66,1406.88]){
          box(x-.72,401.1,1.44,10.25,grad(x-.72,0,x+.91,0,...sandstone),edge,.2,.11);
          box(x-.98,410.21,1.96,1.18,'cea772',stone,.14,.12)
        }
      }
      function seats(){
        disk(topLip,grad(cx,341,cx,384,'692e2d','823535','cc7044','6d312c'),edge,.22);
        const row=t=>[362.52+14.2*t,109.11-14.9*t,18.79-.38*t];
        const hall=grad(1288,350,1505,350,'6c3430','dd6b41','da7548','ac453d','662f30');
        for(let j=0;j<11;j++){
          const a=row(j/11),b=row((j+1)/11);
          band(a,b,j===5?'f0c697':hall,'723727',.11,pi*.855,pi*2.145);
          if(j===5)continue;
          for(let k=0;k<22;k++){
            const start=pi*(.856+k*.0585),end=start+.0585*pi;
            const count=Math.max(2,Math.floor(Math.abs(loop(a,start)[0]-loop(a,end)[0])/1.54));
            const delta=(end-start)/count;
            for(let i=0;i<count;i++){
              const u=start+(i+.04)*delta,v=u+.83*delta;
              const tint=['c43a30','cd4832','ce4734','bd302c','e45135'][Math.floor(rnd()*5)];
              quad(a,b,u,v,tint,'722b2a',.117);
              line([loop(a,u),loop(a,v)],j===0||j===6?'ffe397':'ff9571',.18);
              if(!maskOnly)arena.seats++
            }
          }
        }
        for(let k=0;k<=22;k++){
          const t=pi*(.856+k*.0585),w=.009+Math.abs(Math.cos(t))*.003;
          for(let j=0;j<11;j++){
            quad(row(j/11),row((j+1)/11),t-w,t+w,j===5?'fff2cf':'e6ac74','a27053',.12);
            line([loop(row(j/11),t-w),loop(row(j/11),t+w)],'ffebc1',.19)
          }
          if(k%2===1&&k!==11){
            const [x,y]=loop(row(.98),t);
            box(x-1.42,y-2.84,2.84,3.21,grad(0,y-3,0,y,deep,'794128'),stone,.17,.62);
            box(x-1.81,y-3.1,3.62,.44,'f3c48a',edge,.12,.17)
          }
        }
        for(const t of [.004,.46,.54,.999]){
          line(arc(row(t),pi*.855,pi*2.145),'643424',.45);
          line(arc(row(t),pi*.855,pi*2.145),'fff4c2',.21)
        }
      }
      // ETFE — kosoštvorce premietnuté na obal. Zaoblený odlesk je zvlášť pre každú bunku.
      function shell(){
        const out=new Path2D(),trace=(shape,d)=>{
          const p=arc(shape,0,2*pi,224);if(d)p.reverse();
          out.moveTo(...p[0]);for(const pt of p)out.lineTo(...pt);out.closePath()
        };
        trace(fascia,false);trace(topLip,true);
        const base=night?'#14b8a6':grad(1290,345,1518,388,'ffedc5','fffaf1','e7e5df','b6baca');
        path(out,base,night?'#204e57':'9a7958',.36);
        g.save();g.clip(out);
        const N=84,rows=7;
        function shellPoint(i,j){
          const a=i*2*pi/N,t=j/rows;
          return mix(loop(topLip,a),loop(fascia,a),t)
        }
        for(let j=0;j<=rows;j++){
          for(let k=0;k<N;k++){
            const i=k+(j%2)*.5;
            const a=shellPoint(i-.5,j),b=shellPoint(i,j-1),c=shellPoint(i+.5,j),d=shellPoint(i,j+1);
            const [x,y]=shellPoint(i,j);
            const sunny=(1-Math.cos(2*pi*i/N))*.5;
            const bright=night?'#b8fff0':sunny>.55?'fffdf4':'fffcf6';
            const middle=night?'#14b8a6':sunny>.6?'f9eacf':sunny>.24?'eae9e7':'d6e0e9';
            const shadeC=night?'#0c737b':sunny>.57?'cda884':sunny>.26?'afb3c0':'919cb2';
            const wire=night?'#124e5c':'9b8a7b';
            // Aj na bokoch je odlesk v súradniciach oboch uhlopriečok vankúša.
            const U=(c[0]-a[0])*.54,V=(c[1]-a[1])*.54,A=(d[0]-b[0])*.57,B=(d[1]-b[1])*.57,det=U*B-A*V;
            if(Math.abs(det)<.001)throw Error('ETFE');
            const tilePath=new Path2D();tilePath.moveTo(...a);tilePath.lineTo(...b);tilePath.lineTo(...c);tilePath.lineTo(...d);tilePath.closePath();
            g.save();g.transform(U,V,A,B,x,y);
            const gr=g.createRadialGradient(-.26,-.32,.04,.02,-.029,1.01);
            gr.addColorStop(0,color(bright));gr.addColorStop(.51,color(middle));gr.addColorStop(.94,color(shadeC));gr.addColorStop(1,color(wire));
            g.beginPath();
            for(const [p,q] of [a,b,c,d])g.lineTo(((p-x)*B-(q-y)*A)/det,((q-y)*U-(p-x)*V)/det);
            g.closePath();g.fillStyle=gr;g.fill();g.restore();
            path(tilePath,null,night?'#155966bc':'87776d9b',.15);
            line([mix(a,[x,y],.125),mix(b,[x,y],.118),mix(c,[x,y],.15)],night?'#a3ffe686':'fffcebaf',.117);
            if((j+2*k)%4===0)dot(x-.16,y-.11,.173,.132,night?'#b4fff6':'fffbe9');
            if(!maskOnly)arena.etfe++
          }
        }
        g.restore();
        for(const [shape,c,w] of [[fascia,night?'#18515c':'966747',.69],[[370.05,133.25,33.39],night?'#7bf8e1':'ffeabe',.35],[topLip,night?'#14566a':'7c5948',.57],[[362.4,109.9,19.24],night?'#b7fff8':'ffffec',.38]]){
          line(arc(shape),c,w)
        }
        // Vstup na osu schodov zostáva na pôvodnom mieste.
        const panel=grad(0,397.7,0,405.45,...steel);
        path('M1382.13 404.42L1384.31 400.82Q1396 398.11 1407.88 400.82L1410.26 404.42Z',panel,edge,.24);
        line([[1382.81,404.11],[1409.8,404.11]],night?'#ffe28a':'ffe3a2',.44);
        dot(cx,400.43,4.16,4.11,grad(cx-3,396,cx+2,404,'fff9d6','e7a744','905223'),0,edge,.22);
        dot(cx,400.29,3.47,3.48,night?'#0b5861':'164e58',0,'ffe7a4',.22);
        dot(cx,400.26,2.41,2.42,'fffbde');
        for(let i=0;i<5;i++){
          const t=i*pi*.4+.31;
          const point=(r,a)=>[cx+r*Math.cos(a),400.26+r*Math.sin(a)];
          poly([point(1,t),point(1,t+1.257),[cx,400.26]],deep);
          line([point(.91,t),point(2.29,t)],deep,.17);
          dot(...point(2.13,t),.45,.48,deep)
        }
      }
      if(roof){
        part('podlubie',1250,350,292,69,412,facade);
        part('hladisko',1281,335,230,57,361,seats);
        part('trava',1290,351,213,51,0,turf);
        part('tabula',1372,336,46,25,354,()=>scoreboard(cx,353.93,1.03));
        part('etfe',1255,329,282,84,404,shell);
        light(1320.06,333.7,10.64,4.86,344,'sz',5);
        light(1472.05,334.77,10.43,4.85,344,'sv',5);
        light(1300.09,368.17,8.48,4.31,378,'jz');
        light(1491.65,368.12,8.48,4.31,378,'jv')
      }
      else{
        const blue='216599',azure='64b4d2',red='b54422',wood=['6f3c21','d38038','f6b85d','b2682b'];
        const site=L===1&&phase<5,walkway=L>=3;
        const sand=gradSand=>grad(0,346,0,410,...(winter?['a7bbbe','fffaf1','e9e9de','b9d1da']:gradSand));
        const plaster=['b46f40','f7cd8b','ffe9b6','e8ac63'];
        function plinth(x,y,r){
          shade(x+.7,y+.43,r*1.52,1.52,'62401f',.68);
          const tone=grad(x-r,0,x+r,0,'853818','f7aa51','c56f33','763c25');
          poly([[x-r,y-2.84],[x+r,y-2.84],[x+r*.75,y],[x-r*.75,y]],tone,edge,.19);
          dot(x,y-2.88,r+.23,.92,'dd7735',0,edge,.18);dot(x,y-3.05,r-.18,.66,'55321c');
          tuft(x,y-3.96,r*1.08,1.79,3,true)
        }
        // Striedanie dvoch farieb strešných škridiel a rad pod odkvapom.
        function tiles(x,y,w,rise,h){
          const n=Math.ceil(w/2.09),len=w/n;
          const ridge=(f,j)=>[x+w*(f-.5),y+j*h-rise*(1-Math.abs(2*f-1))];
          poly([ridge(0,0),ridge(.5,0),ridge(1,0),ridge(1,1),ridge(.5,1),ridge(0,1)],red,edge,.26);
          for(let i=0;i<n;i++){
            const l=i/n,r=(i+1)/n;
            const glaze=grad(x-w*.5+len*i,0,x-w*.5+len*(i+1),0,'7e321b',i%3?'e57b36':'da5d29','ffc16c','a14420');
            poly([ridge(l,0),ridge(r,0),ridge(r,1),ridge(l,1)],glaze,edge,.08);
            for(let j=1;j<=3;j++)line([ridge(l,j/3),ridge(r,j/3)],j<3?'893e22':'fca464',.15)
          }
          line([ridge(0,0),ridge(.5,0),ridge(1,0)],winter?'f8fcff':'ed9851',winter?1.12:.45)
        }
        function gate(){
          const W=20.1+L*2.35,b=401.33,top=391.28;
          g.save();g.translate(cx,0);
          shade(2,b+.55,W+6,3.54,'5a2a19',.77);
          box(-W,top,W*2,b-top,grad(0,390,0,b,...plaster),edge,.28);
          box(-W,400.04,W*2,1.29,'ae7549',stone,.21);
          for(const s of [-1,1]){
            const x=s*(W-6.02);
            box(x-2.61,393.3,5.22,5.91,grad(0,393,0,399,...glass),stone,.44,1.88);
            line([[x,393.4],[x,399.22]],edge,.27);line([[x-2.54,396.12],[x+2.54,396.12]],edge,.26);
            box(x-3,398.98,6,.71,'fff0cd',stone,.22);
            if(L>1)plinth(x,401.96,3.67);
            if(L>2)box(s*(W-1.11)-.51,391.72,1.02,9.42,'ffd998',stone,.21)
          }
          tiles(0,385.57,W*2+3.26,.64,6.65);
          const w=9.02+L*1.45;
          poly([[-w,b],[-w,391.93],[0,388.18],[w,391.93],[w,b]],grad(-w,0,w,0,...plaster),edge,.25);
          tiles(0,386.45,2*w+3,3.76,5.93);
          path('M-6.63 401.4V396.36 C-6.6 390.87 6.6 390.87 6.63 396.36V401.4Z',grad(-6.3,0,6.3,0,...wood),stone,.36);
          path('M-5.62 401.39V396.41C-5.6 391.76 5.6 391.76 5.62 396.41V401.39Z',grad(0,393,0,402,...glass),edge,.25);
          for(let i=-1;i<=1;i++)line([[i*3.14,394.22],[i*3.14,401.32]],edge,.33);
          line([[-5.62,396.56],[5.62,396.56]],edge,.4);
          for(const s of [-1,1]){
            const x=s*(w-2.35);
            box(x-.87,393.88,1.74,2.52,night?'#ffe59c':'ffdd84',edge,.24,.37);
            poly([[x-1.31,393.95],[x,392.65],[x+1.31,393.95]],deep,edge,.15);
            dot(x,396.53,.39,.39,stone);dot(s*.79,399.12,.29,.33,brassHi);
            if(L>=3)box(s*(w-.61)-.62,392.5,1.24,8.88,'ffe8b1',stone,.18)
          }
          if(L>=2){
            dot(0,390,1.85,1.77,blue,0,brass,.3);
            dot(0,390,1.15,1.15,'fffddd');dot(0,390,.54,.51,deep)
          }
          g.restore()
        }
        // Stôl s dvojicou sedadiel. Konce zostávajú v osi štadióna.
        function table(x,y,ang,w){
          g.save();g.translate(x,y);g.rotate(ang);
          shade(.9,.6,w*.64,2.94,'3d2815',.82);
          for(let k=0;k<2;k++){
            const yy=k*2.51,span=w-k*2.63;
            for(const s of [-1,1])box(s*(span/2-2.45)-.49,yy-3.84,1.03,3.83,'834523',edge,.18);
            box(-span/2,yy-4.25,span,k?1.55:2.41,grad(0,yy-4.25,0,yy-1.92,...wood),edge,.21,.23);
            if(!k)line([[-span/2,yy-3.23],[span/2,yy-3.23]],stone,.18)
          }
          g.restore()
        }
        function vendor(x,y,sign,ink){
          g.save();g.translate(x,y);g.transform(1,sign*-.05,sign*.09,1,0,0);
          shade(1,0,18,3.2,'53311d',.73);
          box(-12,-9,24,8.96,grad(0,-8,0,0,'3a2a26','734021','91602c'),edge,.29);
          box(-11,-3.49,22,3.61,grad(0,-4,0,0,...wood),edge,.23);
          box(-7.3,-2.94,14.6,2.55,ink,brassHi,.29,.24);
          for(let i=-8;i<=8;i++){
            const u=i*1.18,b=-4.38-(i%3)*.33;
            box(u-.48,b-.65,.96,-b-4.1+.65,i%2?'f5ab40':i%3?'81b9bd':'c8352c',edge,.12,.19);
            box(u-.28,b-1.12,.56,.67,'fff2ad',edge,.09)
          }
          for(const s of [-1,1])box(s*11.87-.64,-10,1.28,10,grad(s*11.87-.68,0,s*11.87+.65,0,...wood),edge,.2);
          box(-12.4,-4.24,24.8,.82,brass,edge,.16);
          for(let i=0;i<11;i++){
            const a=-14+28*i/11,c=a+28/11;
            const top=i%2?'fffbda':ink,bottom=i%2?'ecc27c':ink===red?'8c3118':'183e6b';
            poly([[a*.88,-13.1],[c*.88,-13.1],[c,-8],[a,-8]],grad(0,-13.2,0,-8.2,top,i%2?'fffdec':ink===red?'ff7740':azure,top),bottom,.17);
            box(a,-8.24,c-a,1.88,grad(0,-8,0,-6.32,top,bottom),edge,.12,.67)
          }
          line([[-12.56,-13.17],[12.56,-13.17]],winter?'fffdf5':brassHi,winter?.81:.27);
          g.restore()
        }
        function stands(){
          const y=368.9,large=L===4;
          for(const s of [-1,1]){
            const base=s>0?0:pi,from=base-.72,to=base+.72;
            const row=i=>[y-i*1.04,104+i*3.15,20+i*.28];
            for(let i=6;i>0;i--){
              const a=row(i),b=row(i-1),c=[a[0]+1.02,a[1],a[2]];
              band(a,b,grad(0,350,0,389,...sandstone),stone,.23,from,to);
              band(a,c,i===6?'f8d7a1':'bf8657',stone,.15,from,to);
              const n=34+i*2;
              for(let j=0;j<n;j++){
                const t=from+(to-from)*j/n,u=t+(to-from)/n;
                if(i!==6&&j%10!==0){
                  quad(a,b,t+.003,u-.003,large?'fbda9d':'f9e5bc','ac6c42',.11);
                  if(!maskOnly)arena.seats++
                }
                line([loop(a,t),loop(c,t)],stone,.12)
              }
            }
          }
        }
        function grandstand(){
          const m=grad(1320,0,1467,0,stone,'efb966','fff1cd','da955c',stone);
          box(1326,338,140,13.8,m,edge,.25);
          for(let i=0;i<5;i++){
            const x=cx+27.1*(i-2);
            box(x-11.84,339,23.68,12.23,'173048',edge,.25);
            for(let j=0;j<5;j++){
              const y=341.67+j*1.89;
              box(x-11.7,y-.37,23.4,.61,'97613d');
              for(let k=0;k<11;k++){
                const u=x+(k-5)*2.09;
                box(u-.85,y-1.35,1.74,1.49,grad(0,y-1.34,0,y+.23,azure,blue,k%3===0?'2a77ba':'174975'),deep,.16,.28);
                line([[u-.69,y-.12],[u+.68,y-.12]],'83caec',.19);
                if(!maskOnly)arena.seats++
              }
            }
            for(const s of [-1,1])box(x+s*12.23-.43,339,.86,12.59,'f5ce94',edge,.17)
          }
          for(const x of [1361,1396,1431])flag(x,337,10.05,blue);
          path('M1323.42 340.47 Q1325.7 336.44 1333 336.11 Q1396 332.56 1459 336.11 Q1467 336.54 1468.58 340.47Z',grad(0,334,0,341,'749fbc','b5e1e2','408cb8','225078'),edge,.3);
          for(let j=-15;j<=15;j++){
            const x=cx+4.41*j;
            line([[x,334.5+j*j*.008],[x+j*.25,340.26]],'316086',.21)
          }
          box(1324.6,340.21,142.8,.77,'f6c471',stone,.22,.21)
        }
        // Stupne sú viazané na uložený postup. Prvá úroveň je do piateho kroku bez šatní.
        part('areal',1263,338,267,74,0,()=>{
          const oval=walkway?[369.78,124.91,22.94]:[370,121.73,21.88];
          const gravel=sand(['d89b55','ffe1a0','e6ab62','f9d897']);
          disk(oval,gravel,'a86534',.61);
          path('M1278.4 376.2Q1285 404.44 1353 405.9Q1396 409.39 1443 405.9Q1501 404.11 1513.98 376Z',gravel);
          for(let j=0;j<3700;j++){
            const t=rnd()*2*pi,v=.72+rnd()*.277,[x,y]=loop(oval,t);
            dot(cx+(x-cx)*v,370+(y-370)*v,.08+rnd()*.35,.05+rnd()*.17,j%3?'af663373':'ffebbac9')
          }
          for(let j=0;j<1970;j++){
            const t=rnd()*2*pi,v=rnd(),[x,y]=loop(oval,t);
            if(y<369||Math.abs(x-cx)>116)continue;
            dot(x,y+v*13.72,.09+rnd()*.41,.05+rnd()*.24,j%3?'be763677':'fff3bdb5')
          }
          if(walkway){
            for(let j=0;j<8;j++){
              const shape=[371.27+j*1.72,119.58-j*.42,23.11];
              line(arc(shape,.11*pi,.89*pi),'bc834f86',.17);
              for(let i=0;i<48;i++){
                const t=pi*(.127+(i+j%2*.5)*.0156),a=loop(shape,t);
                line([a,[a[0],a[1]+1.63]],'bd844b7e',.16)
              }
            }
          }
        });
        part('haj',1251,329,292,64,357,()=>{
          for(const s of [-1,1]){
            const x=cx+s*(L===1?90:104),y=L===1?354:356;
            for(let k=0;k<2;k++){
              const a=x+s*8.46*k,b=y+1.53*k;
              shade(a+2.69,b,7.44,1.71);
              box(a-.71,b-11.72,1.42,12.11,stone,edge,.24);
              for(let j=0;j<6;j++)tuft(a,b-j*(L===1?1.86:2.39)-3.4,5.56-.79*j,3.55,2+j%2)
            }
            for(let k=0;k<5;k++)hedge(cx+s*(115.1+k*2.99),354+k*4,7.52,5.23,s*.28,true)
          }
        });
        part('sever',1274,326,245,39,351,()=>{
          const b=[370,118.84,20.44],a=[365.91,118.84,20.44];
          if(walkway){
            band(a,b,grad(0,346,0,355,...sandstone),stone,.22,pi*1.235,pi*1.765);
            for(let i=0;i<48;i++)line([loop(a,pi*(1.235+i*.011)),loop(b,pi*(1.235+i*.011))],stone,.13)
          }else{
            for(let j=0;j<=32;j++){
              const [x,y]=loop(b,pi*(1.207+j*.0183));
              box(x-.39,y-3.23,.78,3.54,'ae6435',edge,.21)
            }
            for(const h of [367.35,369.16])line(arc([h,118.84,20.44],pi*1.207,pi*1.793),'784529',.39)
          }
          for(let i=0;i<9;i++){
            const x=cx+22.11*(i-4),y=345.14+(i-4)**2*.36;
            if(L!==4||i===0||i===8)hedge(x,y,7.23,3.92,0,true)
          }
        });
        if(phase>=2&&L<4){
          part('lavice',1267,339,259,50,354,()=>{
            for(const s of [-1,1]){
              const x=cx+s*10.94;
              for(let j=0;j<(L===1?2:3);j++)box(x-8.72,348+j*1.85,17.44,1.67,grad(0,348+j*1.85,0,350+j*1.85,...wood),edge,.21,.23)
            }
          })
        }
        if(L===2)part('bocne-lavice',1268,348,257,38,378,()=>{
          for(const s of [-1,1]){
            for(let j=0;j<5;j++){
              const x=cx+s*(98.11+j*3.66);
              const p=(u,v)=>[x+s*(u+9.91*v),356.78+20.31*v-j*.91];
              const planks=grad(x-2,352,x+12,378,...wood);
              for(const v of [.04,.87])line([p(-1.3,v),p(1.5,v)],edge,1.12);
              if(j===0)shade(x+s*9.41,375.6,13,3.3,'69432b',.65);
              const low=t=>{const [u,v]=p(t,1);return [u,v+j*.93+1.79]};
              poly([p(-1.67,1),p(1.67,1),low(1.67),low(-1.67)],stone,edge,.21);
              for(const v of [.05,.91])box(p(0,v)[0],p(0,v)[1],.94,1.96+j*.93,stone,edge,.24);
              poly([p(-1.67,0),p(1.67,0),p(1.67,1),p(-1.67,1)],planks,edge,.31);
              line([p(-1.34,.01),p(-1.34,.99)],brassHi,.29);
              for(let k=1;k<7;k++)line([p(-1.61,k/7),p(1.61,k/7)],stone,.16)
            }
          }
        });
        if(walkway)part('oblúky',1265,339,262,53,384,stands);
        if(L===4)part('strecha',1316,318,161,39,352,grandstand);
        if(!site&&L!==4)part('vlajky',1338,325,117,39,352,()=>{
          for(const x of (L===2?[1357.46,1426.71]:L===3?[1363.74,1427.23]:[1364,1428]))flag(x,350.48,L===1?9.38:L===2?16.63:18.09,blue)
        });
        part('trava',1290,345,213,50,0,turf);
        if(phase>=4)part('tabula',1372,330,64,32,354,()=>scoreboard(L===1?1418.23:cx,354.26,L===4?.94:L===3?.89:.78));
        if(phase>=3){
          if(L===4){
            light(1313.4,327.45,21.64,8.9,349,'z',6);light(1477.6,327.4,21.6,8.9,349,'v',6)
          }else{
            for(const s of [-1,1]){
              const h=7.68+L*1.34;
              light(cx+s*70,353-h,5.25+L,3.26+L*.29,353,'s'+s,3);
              light(cx+s*96.4,385-h,5.25+L,3.26+L*.29,385,'j'+s,3)
            }
          }
        }
        part('zabradlie',1260,359,273,46,395,()=>{
          const outer=[373.74,124.91,22.95],top=[368.01,124.91,22.95];
          if(walkway){
            band(top,outer,grad(1270,366,1520,390,'864525','d4975d','ffc588','bc7f4e','7b4024'),stone,.35,0,pi);
            for(let i=0;i<80;i++){
              const t=i*pi/80;line([loop(top,t),loop(outer,t)],'9a623f',.21);
              quad([367.49,125,23],[368.8,125,23],t,t+pi/80,winter?'fbffff':'ffe1b4',stone,.14)
            }
            line(arc([367.26,125,23],0,pi),'fff5d5',.34)
          }else{
            for(let j=0;j<=48;j++){
              const [x,y]=loop([371,121.89,21.88],pi*j/48);
              if(Math.abs(x-cx)<16)continue;
              box(x-.57,y-4.1,1.14,4.35,grad(x-.6,0,x+.6,0,...wood),edge,.21,.21)
            }
            for(const u of [0,.54*pi])for(const h of [367.9,369.84]){
              const pts=arc([h,121.89,21.88],u,u+.46*pi);
              line(pts,edge,.81);line(pts,'df9b53',.42)
            }
          }
        });
        if(!site)part('satne',1352,378,89,32,402,gate);
        part('boky',1250,353,292,53,390,()=>{
          for(const s of [-1,1]){
            const x=cx+s*125.2;
            shade(x+1.42,388.59,12.77,3.68);
            for(let i=0;i<4;i++)hedge(x+s*(i-2)*2.3,390-i*3.9,6.7,4.2,s*.28,true);
            if(L!==2){
              box(x-.93,376,1.86,12.55,grad(x-1,0,x+1,0,...wood),edge,.18);
              for(let j=0;j<5;j++){
                const q=x+(j-2)*3.31;
                line([[x,384],[q,377]],edge,.53);
                tuft(q,376.5-Math.sin(j*.81)*3.02,4.74,3.59,j%2+2,true)
              }
            }
          }
        });
        part('vstup',1262,370,269,51,406,()=>{
          if(L>=2){
            const rim=[378.7,126.23,L===4?30.18:28.65],end=[380.87,126.26,rim[2]];
            for(let i=0;i<72;i++){
              const t=(.104+i*.011)*pi,u=t+pi*.011;
              if(Math.abs(loop(rim,t)[0]-cx)<(L===2?21:28))continue;
              quad(rim,end,t,u,grad(0,loop(rim,t)[1],0,loop(end,t)[1],'fff3c8','d6a06b','9e693f'),stone,.17);
              line([loop(rim,t),loop(rim,u)],winter?'ffffff':'ffe2ae',.36)
            }
          }
          if(L===1){
            for(const s of [-1,1])table(cx+s*68,398.12,-s*.079,27.28)
          }else if(L===2){
            table(1341,398.13,.098,15.92);table(1462,397.41,-.119,23.61);
            vendor(1313.3,397.15,-1,red)
          }else{
            for(const s of [-1,1]){
              vendor(cx+s*79.65,401.84,s,L===3&&s<0?red:blue);
              const x=cx+s*59.75,ink=grad(x-1,0,x+1,0,...steel);
              dot(x,403.83,1.66,.56,ink,0,edge,.12);
              box(x-.44,378.15,.88,25.64,ink,edge,.16,.17);
              box(x-3.16,378.61,6.32,11.86,grad(x-3,0,x+3,0,blue,azure,blue),edge,.26,.29);
              dot(x,384,1.61,1.61,'fff9da',0,stone,.15);dot(x,384,.83,.83,deep)
            }
          }
          for(const s of [-1,1]){
            const x=cx+s*(L===4?42.34:36.71);
            if(!site)plinth(x,404.11,4.31);
            if(walkway){
              const tx=cx+s*42.02;
              if(L===4){
                box(tx-s*4.29-.67,395,1.34,6.59,stone,edge,.18);
                for(let j=0;j<5;j++)tuft(tx-s*4.29,397-j*2.83,4.45-j*.74,3.32,2+j%2);
                tuft(tx+s*6.58,401.91,5.54,3.72,3,true)
              }else {
                shade(tx+1.12,397.41,8.52,1.76);
                box(tx-.83,392,1.66,5.23,stone,edge,.17);
                tuft(tx,393.26,7.72,4.08,2,true)
              }
            }
            hedge(cx+s*110,392,9.82,5.12,-s*.19,true)
          }
        })
      }

    }else if(square===6){
      function seat(x,y,w,h){
        g.save();g.translate(x,y);g.scale(w/17,h/8.6);
        const edge='382d26',bronze=grad(-.9,0,1.3,0,'372820','b1824d','513c2b');
        shade(1.3,-.25,12.4,1.66,'301d15',.72,-.03);
        for(const x of [-7,7]){
          path('M'+x+' -8L'+x+' -3.1l-.49 2.92m.49 -2.92l1.2 2.32',null,edge,.66);
          dot(x-.54,-.27,.83,.31,bronze,0,edge,.14);
          dot(x,-8.22,.47,.47,'7c5833',0,edge,.21)
        }
        for(const v of [-8.32,-6.61,-4.88]){
          box(-8.39,v,16.78,1.57,grad(0,v,0,v+1.6,'ffce7e','d6833f','a3512b'),'793e26',.15,.22);
          line([[-7.95,v+.26],[7.98,v+.26]],winter?'fafaff':'ffe396',winter?.43:.15);
          for(const d of [-7,7])dot(d,v+.73,.18,.18,edge)
        }
        for(let i=0;i<3;i++){
          const v=-3.57+i*.54;
          box(-8.31-i*.15,v,16.62+i*.17,.65,grad(0,v,0,v+.65,'fbd592','c27235'),'824628',.12,.11)
        }
        box(-8.56,-2,16.88,.5,'854223',edge,.1,.24);
        for(const x of [-7.87,7.77]){
          g.save();g.translate(x,0);
          path('M.34 -4.78 Q-1 -5.74 -1.32 -4.24 C-1.42 -3.51 .27 -3.97 -.3 -2.13 M-.34 -2.12 Q-1.48 -1.35 -1.01 -.12',null,edge,.49);
          path('M.32 -4.88 Q-.85 -5.64 -1.28 -4.28',null,'d4b481',.17);
          dot(-1,-.15,.61,.21,'78512f',0,edge,.12);g.restore()
        }
        if(winter)line([[-8.23,-3.18],[8.18,-3.18]],'fcfdff',.82);
        g.restore()
      }
      function post(x,y,h){
        shade(x+1.59,y-.18,3.8,.66,'382018',.63,-.12);
        const metal=grad(x-.8,y,x+.83,y,'573b2c','d3a355','815533','362824');
        box(x-.59,y-h,1.18,h,metal,'382719',.15,.17);
        for(const [dy,w]of [[0,1.07],[-.65,.86],[-h+.7,.8],[-h,.87]])
          dot(x,y+dy,w,.32,metal,0,'472d20',.17);
        dot(x,y-h-.31,.7,.74,metal,0,'43281b',.15);
        dot(x-.17,y-h-.57,.28,.21,winter?'ffffff':'ffedb2')
      }
      function paving(id,l,r,y,h){
        detail(id,'prah',Math.floor(l)-6,Math.floor(y)-17,Math.ceil(r-l)+14,26,0,()=>{
          const d='M'+(l+2)+' '+(y-h)+' H'+(r+1.28)+' L'+r+' '+(y-.83)+' Q'+(r-.12)+' '+y+' '+(r-2)+' '+y+' H'+l+'Z';
          g.save();g.translate(.6,1.61);path(d,'6f3a268a','58331e65',1.25);g.restore();
          g.save();g.translate(0,1.14);path(d,'bc8159','774e35',.19);g.restore();
          path(d,grad(l,y-h,l,y,'bc865d','eabb8a','f6dab7'),'98653e',.19);
          g.save();g.clip(new Path2D(d));
          for(let k=0;k<4;k++)for(let j=0;j<(r-l)/6+2;j++){
            const x=l-5+j*6.28+(k%2)*2.87,v=y-3.52*k-3.58;
            poly([[x,v],[x+6.23,v],[x+5.51,v+3.46],[x-.72,v+3.46]],['fdedca71','ab724229','fff3cf49','ffd69f51'][~~(rnd()*4)],'86533251',.13);
            line([[x+.14,v+.18],[x+5.9,v+.18]],'fff7dbc3',.18);
            for(let u=0;u<3;u++)dot(x+rnd()*5.6,v+rnd()*3,.14,.08,'9c572c63')
          }
          g.restore();
          line([[l+.34,y-.28],[r-1.38,y-.28]],winter?'fbfbff':'fff0cd',.55);
          for(let j=l+3;j<r-1;j+=6.28)line([[j,y],[j,y+1.05]],'89563380',.18)
        })
      }
      function azalea(x,y,s,c){
        g.save();g.translate(x,y);g.scale(s,s);
        shade(1,.31,6.51,1.36,'3b241b',.68);
        const body=grad(-3.23,0,3.18,0,'713824','e38646','ffc581','d06639','772f21');
        path('M-3.53 -4.52L-2.42 -.37Q.1 .48 2.57 -.37L3.53 -4.52Z',body,'6b3b22',.21);
        dot(0,-4.37,3.83,1.05,body,0,'6b3b22',.2);
        dot(0,-4.74,3.83,.96,'f9c68a',0,'6b3b22',.14);
        dot(0,-4.73,3.45,.72,'4b281b');
        for(const [u,v,r]of [[0,-6.9,3.01],[-2.63,-5.45,2.1],[2.67,-5.41,1.94],[.03,-5.45,2.1]])
          tuft(u,v,r,r*.79,2+Math.floor(rnd()*1.41),false);
        if(!winter)for(let i=0;i<17;i++){
          const a=i*2.39,b=Math.sqrt(rnd());
          flower(Math.cos(a)*b*4,-7.59+Math.sin(a)*b*2.31,.45+rnd()*.62,i%4?c:'fff8d6')
        }
        g.restore()
      }
      function shrub(x,y,r,c){
        shade(x+1,y,r*1.41,.94,'45261d',.56);
        tuft(x,y-r*.55,r,.78*r,2,true);
        if(!winter)for(let j=0;j<12;j++)flower(x+(rnd()-.5)*r*1.51,y-r*(.43+.75*rnd()),.37+rnd()*.55,c)
      }
      function cone(x,y,w,h){
        shade(x+1.31,y,w*1.53,1.34,'3e2d17',.57);
        for(let i=0;i<6;i++){
          const r=w*(.94-i*.126);
          tuft(x+Math.sin(i)*.19,y-1.21-h*.164*i,r,h*.17,i>3?3:2,false)
        }
      }
      // Päta a koruna sú viazané na odlišné body. V L2/L3 pri 02 podklad medzi nimi chýbal.
      function tree(id,x,y,tx,ty,w,h,variant){
        detail(id,'strom',Math.floor(Math.min(x,tx)-w)-9,Math.floor(ty-h)-6,
          Math.ceil(w*2+Math.abs(tx-x))+23,Math.ceil(y-ty+h)+14,Math.round(y),()=>{
          shade(x+3.1,y-.42,10.96,2.14,'3e271b',.68,-.08);
          const wood=grad(x-1.57,y,x+1.44,y,'64381f','bc7031','925126','663316','422618');
          const mid=ty+(y-ty)*.43;
          const branch=(a,b,c,d,e,f,r)=>{
            const s='M'+a+' '+b+' Q'+c+' '+d+' '+e+' '+f;
            path(s,null,'4e2917',r+.46);path(s,null,'975523',r);
            g.save();g.translate(-r*.31,-.1);path(s,null,'e9ab5d',r*.18);g.restore()
          };
          for(const k of [-1,1]){
            branch(x,y-8,x+k*.31,mid+4,tx+k*w*.63,ty+h*.14,1.05);
            branch(x,mid,tx+k*2,mid-3,tx+k*w*.27,ty-1,.76)
          }
          path('M'+(x-2.45)+' '+y+' Q'+(x-1.16)+' '+(y-2.3)+' '+(x-1.16)+' '+(y-5.3)+' L'+(tx-.61)+' '+ty+' L'+(tx+.94)+' '+ty+' L'+(x+1.28)+' '+(y-5.55)+' Q'+(x+1.39)+' '+(y-1.51)+' '+(x+2.2)+' '+y+' Q'+x+' '+(y+.73)+' '+(x-2.45)+' '+y,wood,'502b17',.25);
          line([[x-1.52,y-.26],[x-.81,y-3.15],[x-.57,mid+2.3]],'f8be74',.16);
          for(let i=0;i<16;i++){
            const u=x-.94+rnd()*2.04,v=y-.8-rnd()*(y-mid-2.62);
            line([[u,v],[u+.056,v-1.02]],i%2?'f5ab4f89':'4d231884',.12)
          }
          g.save();g.translate(tx,ty);g.scale(w/15,h/12);
          const clusters=[[-4.8,4,6,2],[4.3,4.7,5.67,1],[-9.3,2.33,5.11,2],[9.74,1.77,4.8,2],[-8.24,-3,5.31,2],
            [6.8,-3.34,6.26,2],[.54,-6.31,5.98,3],[-1.3,-1.3,6.3,3],[-5.21,-5.6,4.51,3],[2.26,1.13,4.75,2],[-4.01,2.89,3.15,3]];
          for(const [u,v,r,k] of clusters){
            const dx=(variant===1?-u:u)*(id==='02'?.98:1.04),dy=v+Math.sin(u*variant)*.48+(id==='01'?1.06*Math.sin(u*.77):0);
            dot(dx,dy,r,r*.86,grad(dx-2,dy-r,dx+2,dy+r,leaves[k+1],leaves[k],leaves[1],leaves[0]));
            for(let j=0;j<86;j++){
              const a=rnd()*pi*2,d=Math.sqrt(rnd()),cx=Math.cos(a)*d,cy=Math.sin(a)*d;
              const xx=dx+cx*r,yy=dy+cy*r*.89,R=.28+rnd()*.89;
              const l=Math.max(0,Math.min(5,Math.round(k-.91*cx-1.66*cy+rnd()*1.42-.9)));
              dot(xx,yy,R,R*.63,leaves[l],a+.41);
              dot(xx-.31*R,yy-.44*R,.77*R,.43*R,leaves[l+1],a+.68);
              if(winter&&cy<-.54)dot(xx,yy-.53,1.39*R,.72*R,'f2f7fa',a*.081);
              if(spring&&j%13===1)flower(xx,yy,.53+rnd()*.23,variant===1?'ffe0d9':'fffadc')
            }
          }
          g.restore();
          if(id==='01'&&store===5){
            tuft(696.69,336.86,3.54,3.33,3);
            tuft(700.48,338.79,4.46,3.43,3);
            tuft(695.29,340.63,3.45,2.14,3)
          }
        });
        for(const [u,v,r]of [[-.46,-.19,.24],[.14,-.47,.23],[.55,.05,.22],[-.16,.33,.2]])
          shoots.push([tx+w*u,ty+h*v,w*r,h*r])
      }
      function lamp(x,y,z){
        g.save();g.translate(x,y);g.scale(z,z);
        shade(1.7,-.31,5.45,.96,'3d2721',.67,-.17);
        const metal=grad(-1.3,0,1.17,0,'3d2c24','906338','c79b54','694129','302628','483431');
        const edge='37251c';
        if(night&&!maskOnly){
          g.save();g.globalCompositeOperation='screen';
          shade(0,-.8,9.6,3.75,'#ffc056',.49);shade(0,-13.1,10,9,'#ffb039',.45);g.restore()
        }
        path('M-1.6 -.2 Q-1 -1 -.88 -3 L-.5 -10.6 L.5 -10.6 L.88 -3 Q1 -1 1.6 -.2Z',metal,edge,.18);
        for(const [v,w,h]of [[-.18,1.92,.47],[-.81,1.51,.34],[-2.8,1.08,.22],[-4.31,.91,.26],[-9.94,1.07,.23],[-10.5,1.28,.22]]){
          dot(0,v,w,h,metal,0,edge,.14);line([[-w*.67,v-.12],[w*.13,v-.1]],'f6c166',.13)
        }
        const glass=night?grad(0,-14.5,0,-10.65,'#ffb453','#fffbd2','#ffcf59'):grad(-1.7,-14,1.62,-10.6,'c98a43','ffecaf','ffd175','b67937');
        poly([[-1.85,-14.19],[1.85,-14.19],[1.17,-10.61],[-1.17,-10.61]],glass,edge,.26);
        for(const i of [-1,1])line([[i*.91,-14.1],[i*.58,-10.55]],'60432a',.19);
        path('M-2.27 -14.15 Q-2 -14.74 -.87 -15.44 L-.43 -16.14 H.43 L.87 -15.44 Q2 -14.74 2.27 -14.15Z',metal,edge,.21);
        line([[-1.96,-14.31],[1.98,-14.31]],'e0a757',.17);
        dot(0,-16.31,.47,.56,metal,0,edge,.15);
        dot(-.16,-16.51,.18,.17,'ffda7c');
        if(winter)path('M-2.15 -14.53 Q-1.25 -16.15 0 -15.93 Q1 -16.13 2.1 -14.45 Q1.36 -14.68 .3 -14.75 Q-.35 -14.18 -1 -14.66Z','effaff');
        if(night&&!maskOnly)shade(0,-12.1,4.7,5.1,'#ffdc7f',.36);
        g.restore()
      }
      // Vetvy a samostatné skupiny listov. Svetlo prichádza po uhlopriečke zľava.
      function pavers(d,x,y,w,h,dx,dy,pal,lineColor){
        g.save();g.clip(new Path2D(d));
        box(x,y,w,h,lineColor);
        for(let j=0;j<h/dy;j++)for(let i=-1;i<w/dx;i++){
          const a=x+i*dx+(j%2)*dx/2,b=y+j*dy;
          const tint=pal[Math.floor(rnd()*pal.length)];
          box(a+.07,b+.07,dx-.14,dy-.14,tint,null,0,.24);
          line([[a+.19,b+dy-.31],[a+.19,b+.2],[a+dx-.29,b+.2]],'fff5d682',.14);
          line([[a+.28,b+dy-.18],[a+dx-.24,b+dy-.18]],'8d543468',.11);
          for(let k=0;k<4;k++)dot(a+.37+rnd()*(dx-.85),b+.26+rnd()*(dy-.52),.08+rnd()*.16,.071,k%2?'fdf0be7a':'80442144')
        }
        g.restore()
      }
      const owner=under.id,L=active.levels[owner],rich=L===5;
      const pine='2c4233',iron='263530',gold='f2c578',rose='fe94ac',ivory='fffdeb',lilac='cc92fd';
      function detail(id,name,x,y,w,h,z,draw){
        const tag='okolie-'+id+'-'+name;
        seed=Array.from(tag).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,182+L);
        const u=Math.max(x,left),v=Math.max(y,top);
        tile(tag,u,v,Math.min(x+w,left+width)-u,Math.min(y+h,top+height)-v,z,draw)
      }
      function at(key,x,y,w,h,depth,f){
        detail(owner,key,Math.floor(x-w),Math.floor(y-h),Math.ceil(w*2)+2,Math.ceil(h)+9,depth,f)
      }
      function pot(key,x,y,s,c){at(key,x,y,10,16,Math.round(y),()=>azalea(x,y,s,c))}
      function lanternAt(x,y,h){at('lucerna',x,y,21,Math.ceil(h*22)+2,Math.round(y),()=>lamp(x,y,h))}
      function bench(key,x,y,w,h){at(key,x,y,16,14,Math.round(y),()=>seat(x,y,w,h))}
      function tub(key,x,y,r,c,n=1){
        at(key,x,y,r+5,16,Math.round(y),()=>{
          shade(x+.92,y+.45,r*1.35,1.3,'422217',.71,-.1);
          const edge=n===1?'6c3921':iron;
          const material=n===1?grad(x-r,y,x+r,y,'935433','fac985','e19a54','9f5a37'):grad(x-r,y,x+r,y,'183634','458174','236055','1f372f');
          box(x-r+.38,y-4.9,2*r-.76,5,material,edge,.24,.64);
          for(let u=x-r+1.23;u<x+r-.7;u+=1.46)line([[u,y-3.63],[u+.1,y-.62]],'633c2068',.22);
          box(x-r,y-4.89,r*2,1.2,material,edge,.24,.21);
          box(x-r+.05,y-4.8,r*2-.1,.21,n===1?'f5ce90':gold);
          box(x-r+.32,y-.94,r*2-.64,.72,material,edge,.17,.13);
          for(let j=0;j<4;j++)tuft(x+(j-1.5)*(r-1.32)*.54,y-5.3-rnd()*.79,1.65+rnd()*.69,1.74+rnd()*.94,2+j%2);
          if(!winter)for(let j=0;j<22;j++){
            const t=rnd()*2-1;
            flower(x+t*(r-.29),y-6.46+(rnd()-.5)*3.27*Math.sqrt(1-t*t),.39+rnd()*.56,j%6?c:'fff7bf')
          }
        })
      }
      // Dva mestské informačné stĺpy. Mosadzný lem, presklenie, odlišný plagát.
      function info(x,y,w,h,plan){
        at('vyveska',x,y,15,h+4,Math.round(y),()=>{
          g.save();g.translate(x,y);g.scale(w/13,h/25);
          shade(2,.11,9.43,1.6,'402618',.68);
          const frame=grad(-6,0,6,0,'152b29','507954','235046','113227','486653','1b302c');
          const trim=grad(-7,0,7,0,'6d4023','f4c778','fff3ac','b77832','6e3e22');
          box(-5.46,-18.96,10.92,18.43,frame,iron,.27,1.13);
          box(-4.39,-17.25,8.78,12.58,grad(-4,-17.3,3,-4.7,'f7dc9f','ffefc0','e8cb89'),iron,.22,.38);
          g.save();g.clip(new Path2D('M-4.13 -17H4.13V-5H-4.13Z'));
          if(plan){
            for(let i=0;i<4;i++)for(let j=0;j<4;j++){
              g.save();g.translate(-3.23+i*2.35,-15.58+j*3);g.rotate(.26);
              box(-1,-1.23,1.77,2.4,(j+i)%3?'e9b879':'91ac66',null,0,.2);g.restore()
            }
            path('M-4.7 -7Q-2.2 -9 .5 -9T5 -14',null,'519ca8',.81);
            path('M-4 -14L-1 -13L2 -15L3 -11L0 -9L3 -5',null,'bb4f32',.34);
            dot(.36,-9.41,.7,.7,'c64428',0,'fff3b7',.3)
          }else{
            for(let i=0;i<4;i++){
              box(-4.2,-16.98+3*i,8.43,2.91,i%2?'f5d091':'fceebf','795732',.14);
              dot(-2.87,-15.56+3*i,.62,.62,i%2?'c25435':'45765b');
              for(let j=0;j<3;j++)line([[-1.42,-16.26+3*i+j*.62],[3.56-rnd()*1.14,-16.26+3*i+j*.62]],'905536',.21)
            }
          }
          path('M-5 -14L0 -18H4L-5 -9ZM-1 -5L4 -11V-9L1 -5Z','ffffff52');g.restore();
          for(const d of [-5.37,5.37]){
            box(d-.43,-19,.86,18,frame,iron,.16);
            line([[d-.2,-17.9],[d-.2,-1.43]],'b2b273',.16);
            for(const v of [-18.1,-4,-1.37])box(d-.62,v,1.24,.52,trim,iron,.11,.14)
          }
          for(const [a,b,c] of [[-2.65,5.59,frame],[-1.41,6.21,frame],[-.64,6.56,trim],[-19.56,6.13,trim],[-20.37,6.8,frame]])
            box(-b,a,b*2,.88,c,iron,.17,.18);
          path('M-6.59 -20.39Q-5.35 -22.47 -1 -23.11L0 -24.21L1 -23.11Q5.3 -22.61 6.59 -20.39Z',frame,iron,.26);
          for(let j=-2;j<=2;j++)line([[0,-23.4],[2.5*j,-20.47]],j%2?'74926d':'c5a75f',.17);
          line([[-6.43,-20.31],[6.4,-20.31]],winter?'ffffff':gold,winter?.72:.24);
          dot(0,-24.14,.66,.71,trim,0,'593419',.17);
          dot(0,-3.22,.62,.59,trim,0,iron,.13);
          g.restore()
        })
      }
      if(owner==='04'){
        const [l,r,y,lx,ly,ax,ay,tx,ty,bx]=[null,
          [576.1,644.1,254.37,578.91,250.4,629,251.51,640.1,230.1,640.47],
          [574,639,254.2,575.48,250.74,622.81,251.31,635.4,230.8,635.2],
          [575.3,638.8,254.27,576.85,249.6,622.15,250.36,634,230.94,633.9],
          [580.6,635.81,253.14,582.4,249.91,620.57,250.26,630,231.54,630.62],
          [575.58,622.51,247.22,578.43,244.16,607.61,242.12,616.48,209.12,616.97]
        ][L];
        paving(owner,l,r,y,rich?9.63:5.86);
        tree(owner,bx,rich?238.6:248.53,tx,ty,rich?10.37:8.09,rich?10.5:7.31,1);
        if(!rich){
          at('boky',603,250.25,47,20,250,()=>{
            const a=[0,601.04,597.57,599.19,601.56][L],b=[0,617.34,613.67,613.71,614.23][L];
            cone(a,249.2,2.04,L<3?8.21:6.42);cone(b,249.24,2.02,L<3?8.28:6.28);
            shrub(590.62,251.02,5.15,rose);shrub(bx-.15,250,5.12,rose)
          })
        }
        if(L>=2)info(rich?585.64:L===2?584.81:L===3?585:590,rich?242.97:250.41,rich?12.42:10.4,rich?24.57:18.3,false);
        if(rich){pot('ruze',617.2,244.75,.92,rose);pot('mala',593.52,238.62,.49,ivory)}
        bench('lavicka',ax,ay,rich?10.89:12.06,rich?7.84:6.76);
        lanternAt(lx,ly,rich?1.58:1.55)
      }
      if(owner==='05'){
        const [l,r,y,a,b]=[null,[670.86,743.44,251.68,673.84,739.26],[671.24,741.24,252.91,676.26,737.27],
          [673.52,738.95,253.16,678.59,733.14],[676.18,736.14,252.84,682.66,730.93],[680.09,732.19,254.29,688.09,724.44]][L];
        paving(owner,l,r,y,rich?6.81:5.2);
        if(!rich)at('boky',704,248.3,43,28,248,()=>{
          for(const side of [-1,1]){
            const u=706.46+side*(L===1?12.67:11.35);
            cone(u,248.11,2.12,L<=2?7.77:5.06);
            const c=side===-1?a:b;
            tuft(c,235.06,5.71,6.58,2);tuft(c+side*2,237.07,4.7,3.8,2);
            shrub(c,248.25,5.71,rose)
          }
        });
        if(L<=2){
          bench('lavicka-z',682.2,249.72,12.43,6.9);
          if(L===2)bench('lavicka-v',729.67,249.99,12.1,6.77)
        }else for(const [k,x] of [['z',a],['v',b]]){
          if(rich)pot('ruze-'+k,x,250.75,1.04,'fa8397');
          else tub('ruze-'+k,x,250.22,5.2,rose)
        }
      }
      if(owner==='09'){
        const [l,r,y,a,b]=rich?[820.3,864,253.3,830.26,859.27]:[820.3,864,256.75,827.8,860.5];
        paving(owner,l,r,y,rich?6.76:5.52);
        for(const [k,x] of [['z',a],['v',b]]){
          if(rich){
            tub('zelen-'+k,x,245.12,5.64,ivory,2);
            at('sedadlo-'+k,x,249.04,10,14,249,()=>{
              g.save();g.translate(x,249.04);shade(.9,-.21,7.3,1.31);
              for(const i of [-4.18,4.18]){
                path('M'+i+' -6.68v4.21l'+i*.12+' 2.4',null,iron,.66);
                dot(i*1.12,-.19,.67,.23,'3c3128')
              }
              for(const v of [-7.3,-5.78,-4.26,-2.74])box(-5,v,10,1.52,grad(0,v,0,v+1.62,'699971','306853','173f36'),iron,.2,.29);
              line([[-4.7,-7.16],[4.7,-7.16]],winter?'ffffff':gold,winter?.56:.16);g.restore()
            })
          }else{
            at('zelene-'+k,x,253,12,25,253,()=>{
              tuft(x,246.17,4.58,4.77,2);tuft(x,251.53,5.61,4.32,2);
              tuft(x,241.35,3.86,3.62,3)
            });
            tub('ruze-'+k,x,255.74,5.9,rose,2);
            tub('buxus-'+k,x+(k==='z'?10.61:-10.61),254.55,4.94,ivory,2)
          }
        }
        if(L===1)bench('lavicka',823.9,257.24,10.69,5.55)
      }
      if(owner==='10'){
        const [l,r,y,a,b]=[null,[855.56,915.4,238.62,864.97,914.07],[856,915.1,239.36,866.94,913.18],
          [858,912.64,237.64,868.78,907.33],[864.79,911.32,239.4,873.16,906.49],[869.12,920.5,241.01,875.97,898.25]][L];
        paving(owner,l,r,y,rich?6.67:5.07);
        if(!rich){
          at('bocne',886,232.38,34,27,232,()=>{
            for(const d of [a-1.71,b+1.42]){tuft(d,225.7,4.62,4.29,2);tuft(d,219.23,4.63,4.44,3)}
          });
          tub('kvetiny-z',a,236.59,5.41,lilac,2);tub('kvetiny-v',b,235.61,5.24,lilac,2);
          if(L===1)bench('lavicka',870.26,236.82,11.31,5.8);
          else tub('kvetiny-s',a+10.06,236.68,5.36,lilac,2)
        }else{
          pot('fialky',a,237.19,1.14,lilac);pot('mala',b,236.36,.95,lilac);
          info(907.05,238.48,9.95,16.9,true);lanternAt(917.49,238.84,1.02)
        }
      }
      if(owner==='08'){
        const [a,y,b,ty,l,r]=[null,[917.42,301.73,970.15,269.52,908.7,986.22],[917.13,301.36,969.44,270.55,910.35,984.91],
          [917.87,303.12,968.91,271.39,910.1,982.54],[919.56,304.2,967.89,271.72,912.4,980.84],[924.4,307.41,966.81,271.33,918.14,974.83]][L];
        const d='M'+l+' '+(y-.83)+' L'+(l+1.6)+' '+(y-.97)+' H'+r+' L'+(r-.52)+' '+(y+3.01)+' L'+(r-13)+' '+(y+8.41)+' H'+(l+13)+' L'+l+' '+(y+3.22)+'Z';
        at('podesta',949,y+8.32,46,16,0,()=>{
          if(rich)pavers('M918 307H974.64L973.98 312.4H919Z',917,306,59,9,5.54,3.1,['e8ba86','e6bc96','f2cca2'],'b4805e');
          else pavers(d,l-1,y-2.61,r-l+4,13.2,6.1,3.62,['f8d3ad','ffdbac','f1bd8f','f5c69b'],'c0825b');
          const outline=rich?'M919 312.21H973.91':'M'+l+' '+(y+3.22)+' L'+(l+13)+' '+(y+8.41)+' H'+(r-13)+' L'+(r-.52)+' '+(y+3.01);
          path(outline,null,'89573b',1.36);g.save();g.translate(0,-.52);path(outline,null,winter?'fbfbff':'ffebca',.61);g.restore()
        });
        const front08=rich?312.2:y+8.41;
        at('schody',949,front08+3.72,16,12,Math.round(front08+3),()=>{
          shade(949,front08+3.42,10,1.18,'4f3625',.7);
          for(let j=0;j<3;j++){
            const t=front08-1.93+1.79*j,w=14.26+j*1.31;
            box(949-w/2,t,w,1.92,grad(0,t,0,t+1.92,'fff3cf','e5bd87','bc8051','855335'),'774c2d',.13,.14);
            line([[949-w/2+.24,t+.33],[949+w/2-.24,t+.33]],winter?'ffffff':'fff8db',.25)
          }
        });
        // Na podeste je menší stromček v širokej nádobe.
        tree(owner,b,rich?308.09:y-.32,b-.81,y-16.5,6.45,7.27,2);
        pot('pri-dverach',a,y,rich?.86:1.02,rose);
        tub('pod-stromom',b,rich?310.09:y+1.62,6.34,rose,2)
      }
      if(owner==='STD'){
        // Starý podklad obsahuje 2 krémové dodávky, modrú dvojicu, červené a časť okrového vozidla.
        at('spoj',1320,337,72,61,0,()=>{
          path('M1270 313L1339 281.5L1389 297L1389 320L1364 326L1324 336.9Q1299 326 1272 328Z',grad(1320,283,1336,337,'708d3e','acbc60',winter?'d0dede':'97b24b'));
          const d='M1269 322L1300 316L1352 316L1331 332L1315 335.6Q1302 330 1280 337L1269 332Z';
          pavers(d,1267,313,89,26,6.1,3.35,['ebbf92','f2cca2','f6cf9c','e4ad7e'],'c18d65');
          path('M1280 337Q1302 330 1315 335.6L1331 332L1352 316',null,'ffe4b2',.69);
          line([[1276,326.1],[1308,332.81],[1350,316.9]],'71492f73',1.14)
        });
        const area='M1271 311.5 L1331 285 Q1340 280 1348 282.6 L1388 297 Q1392 298 1389 301 L1384 305 L1389 313 L1370 319 L1350 318 L1314 332 Q1310 333 1304 331 L1275 320Z';
        at('povrch',1332,332,70,54,0,()=>{
          path(area,grad(1330,279,1330,333,'928374','aca292','847b6d'),'ddc39a',.67);
          g.save();g.clip(new Path2D(area));
          for(let i=0;i<3450;i++)dot(1265+rnd()*128,281+rnd()*51,.074+rnd()*.24,.06+rnd()*.13,i%2?'fce6b55b':'33221547');
          for(let j=0;j<5;j++){
            const x=1276.6+j*15.3,y=313.4-j*6.66;
            line([[x,y],[x+36.2,y+13.18]],'fff5d5',.66);
            line([[x,y],[x+3.32,y-1.42]],'fef2d4',.58);
            line([[x+36.2,y+13.18],[x+39.3,y+11.79]],'fdf4d3',.64)
          }
          for(let i=0;i<13;i++){
            const x=1275.04+i*5.39,y=312.57-i*2.39;
            poly([[x,y],[x+5.34,y-2.37],[x+6.6,y-1.99],[x+1.24,y+.57]],i%2?'f5ce92':'eed09f','92754e',.13)
          }
          line([[1335,320],[1356,311.27]],'faf2cb',.63);
          poly([[1353,311.1],[1357.31,310.46],[1355.08,312.61]],'fbebbf');
          g.restore()
        });
        // Vozidlá v rovnakej axonometrii ako čiary parkovacích miest. Kolesá majú samostatné lesky.
        function car(tag,x,y,s,van,paint){
          at(tag,x,y+11,25,30,Math.round(y+7.61*s),()=>{
            g.save();g.translate(x,y);g.scale(s,s);
            const [hi,base,dark,low]=paint,out='392b2b',tire='261f21';
            const metal=grad(4,-3,4,3,'f6fcf1','b0bfc0','55687a','e5e8d9','8d847b');
            const glass=grad(1,-10,5,-2,'283547','517389','9bcccd','41586c','222d3c');
            const body=grad(0,-6,0,4,hi,base,dark,low);
            const front=grad(8,-5,13,3,base,dark,low);
            shade(1,1.88,20.36,5.51,'2c2020',.79,.31);shade(0,2.41,17.74,4.87,'261713',.73,.34);
            function wheel(u,v){
              dot(u+.56,v-.12,1.97,2.23,tire,-.16,out,.14);
              dot(u,v,1.88,2.16,'211d22',-.19,'403638',.2);
              dot(u-.08,v,1.31,1.54,metal,-.21,tire,.17);
              dot(u-.12,v,.83,.98,'45515b',-.21,'f3e7d0',.13);
              for(let i=0;i<5;i++){
                const a=i*1.257;
                line([[u-.13,v],[u-.16+Math.cos(a)*.67,v+Math.sin(a)*.89]],'c8d1cd',.16)
              }
              dot(u-.17,v,.35,.43,'fff5d7')
            }
            wheel(12.81,1.69);wheel(-3.23,-4.55);
            path('M-16 -7.3L-9 -10.38L16 -1.32L16.34 1.77L9.2 5.26L-16 -3.72Z',low,out,.29);
            path('M-16.04 -8.67L8.7 .12L9.46 4.84L-15.91 -4.11Z',body,out,.22);
            const roof=van?'M-15.97 -7.61L-15.89 -12.91Q-15.77 -14.1 -14.29 -13.78L-.86 -9.03Q.13 -8.72 .53 -7.73L3.01 -2.35L8.43 -.45L8.88 1.16L-16.02 -7.51Z':'M-15.82 -7.64L-14.84 -9.13L-12.31 -8.31L-9.08 -11.65Q-8.42 -12.31 -7.32 -11.87L-1.07 -9.53Q-.32 -9.36 .61 -8.16L4.71 -2.28L8.46 -.59L8.88 1.18L-16.02 -7.54Z';
            path(roof,grad(-6,-12,-8,-4,hi,base,dark),out,.23);
            if(van){
              path('M-15.88 -13.39L-9.16 -16.37Q-8.36 -16.7 -7.51 -16.44L5.98 -11.52L-.19 -8.68Z',winter?'fffdfa':hi,out,.2);
              path('M-14.93 -12.69L-1.11 -7.84L.94 -3.65L-14.92 -9.07Z',glass,out,.15);
              for(const u of [-11.2,-7.16,-3.56])line([[u,-7.28+u*.36],[u,-3.98+u*.36]],base,.41);
              line([[-3.54,-8.7],[-3.54,-.22]],low,.15);
              line([[-14.91,-8.11],[-4.09,-4.21]],dark,.46)
            }else{
              path('M-9.01 -11.86L-2.69 -14.51Q-1.71 -14.82 -.65 -14.57L5.96 -12L-.19 -9.42Z',winter?'fffdfa':hi,out,.18);
              path('M-11.35 -7.79L-8.6 -11.11L-1.45 -8.58L3.02 -2.49Z',glass,out,.18);
              line([[-5.66,-10.29],[-5.66,-5.43]],base,.51);
              line([[-5.66,-5.67],[-5.66,-1.23]],low,.16);
              line([[-8.37,-10.71],[-2.3,-8.54]],'dcf4fc',.17)
            }
            const c=van?2.36:4.29;
            g.save();g.translate(c,-2.16);
            const top=van?-6.34:-7.13;
            poly([[0,0],[-c-.19,top],[6.06-c,top-2.7],[6.91,-2.83]],glass,out,.27);
            line([[-c+.28,top+.37],[5.72-c,top-2.09]],'d0f0ef',.31);
            line([[.58,-.59],[6.52,-2.98]],'34434b',.36);
            g.restore();
            path('M8.67 -.3L15.48 -3.22Q16.27 -2.81 16.4 -1.84L16.49 1.02L9.05 4.43Z',front,out,.18);
            poly([[c,-2.34],[c+6.9,-5.05],[15.67,-3.15],[8.73,-.19]],grad(7,-4,8,-.25,hi,base),out,.2);
            line([[-15.72,-6.58],[8.59,2.13]],hi,.26);
            line([[-15.72,-4.81],[8.83,3.98]],metal,.38);
            line([[-2.79,-2.98],[-1.71,-2.59]],out,.36);
            dot(.74,-3.14,.91,.51,metal,.14,out,.15);
            path('M10.6 .94L14.63 -.92V.94L10.77 2.71Z','3e3938',out,.19);
            for(let j=0;j<3;j++)line([[10.83,1.12+j*.53],[14.5,-.51+j*.53]],metal,.16);
            for(const t of [0,5.68]){
              dot(9.86+t,2.07-t*.45,.67,.91,night?'#ffd981':'fff0ae',.19,'554337',.18);
              dot(9.71+t,1.9-t*.45,.39,.61,'#fffce8')
            }
            line([[8.71,4.36],[16.53,.81]],out,1.05);line([[8.76,4.11],[16.41,.63]],metal,.61);
            line([[11.98,3.41],[13.93,2.55]],'fff6d8',.8);
            dot(-15.53,-6.49,.41,.83,'e5391e');
            wheel(-10.69,-2.26);wheel(5.1,3.55);
            g.restore()
          })
        }
        const cream=['fffce2','f6e5c4','c2a789','816653'];
        car('modre',1358.42,295.8,.82,0,['b8dffe','457caa','235384','153451']);
        car('dodavka',1343.13,300.38,.96,1,cream);
        car('cervene',1372.13,311.85,.75,0,['ffad70','f04b31','aa2924','591e20']);
        car('mikrobus',1319.27,310.76,.94,1,cream);
        car('sive',1302.53,317.21,.86,0,['e2f5fc','a7bdcb','53718f','344b5c']);
        car('okrove',1284.03,320.08,.71,0,['fff3bd','eda643','b9541d','753328']);
        at('travnik',1397,334,75,31,0,()=>{
          const d='M1327 335Q1359 313 1380 317Q1402 303 1429 310Q1445 313 1469 318L1471 332Q1412 329 1387 333T1327 335Z';
          g.save();g.clip(new Path2D(d));
          box(1326,304,149,33,grad(1400,308,1400,332,leaves[2],leaves[3],winter?'eaf4f5':'9eb945'));
          for(let i=0;i<1450;i++){
            const x=1338+rnd()*136,y=309+rnd()*22;
            line([[x,y],[x-.2+rnd()*.5,y-.23-rnd()*.67]],leaves[1+Math.floor(rnd()*5)]+'99',.24)
          }
          g.restore();
          path('M1327.6 334.7Q1353 318.5 1373 317',null,'90643e',.87);
          path('M1327.6 334.1Q1353 318 1373 316.48',null,'f0cf99',.71)
        });
        at('pesi',1308,336,43,20,0,()=>{
          pavers('M1289.5 328L1302.3 322.69L1307.11 325.6L1294 331.6Z',1287,322,25,11,4.35,2.24,['eab885','efc49a','f5d6a5'],'b9865f');
          path('M1296 325.41L1304.7 322.62L1309.61 325.26L1299.66 329.64Z','af9585','d6b68b',.31);
          for(let j=0;j<4;j++)line([[1297.5+j*1.98,325.4-j*.77],[1300.4+j*1.98,327.67-j*.77]],'f8ebd3',.76)
        });
        tree(owner,1398.2,322.76,1398.25,298.07,14.22,12.77,1);
        list[list.length-1].id+='-zapad';
        at('alej',1400,325,72,29,325,()=>{
          hedge(1371,321.56,13.2,4.49,-.21,true);
          hedge(1427.23,320.75,16.56,6.11,.22,true);
          shrub(1349.96,323.54,7.35,ivory);
          for(const [x,y,r] of [[1389.12,324,4.11],[1406.25,321,6.3],[1419.29,317.2,5.38],[1430.36,321.06,5.71],[1440,324.59,4.61]])
            shrub(x,y,r,x>1411?lilac:rose)
        });
        tree(owner,1445.51,327.67,1445.7,310.09,12.62,9.52,2);
        list[list.length-1].id+='-vychod';
        at('dolny-okraj',1398,335,72,16,334,()=>{
          for(let j=0;j<10;j++){
            const x=1335+j*13.47,y=331.48+1.62*Math.cos(j*.8);
            hedge(x,y,6.53+rnd(),2.45+rnd(),.04*Math.sin(j),j%3===0)
          }
          shrub(1345,330,3.8,rose);shrub(1390.6,330.49,3.71,ivory);shrub(1440.72,330.28,3.77,rose)
        })
      // Pôvodný reflektor na severnom okraji tribúny je pred parkoviskom.
        ctx.save();ctx.scale(hd,hd);ctx.translate(-left,-top);
        ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';
        ctx.fill(new Path2D('M1315.4 332.6 Q1315.3 331.3 1317.7 331.38 L1323 331.24 Q1324.7 331.18 1324.7 333.15 V335.6 H1321.57 V342.6 H1318.6 V335.7 H1315.4Z'));
        ctx.restore()
      }
      // Zhodná viditeľnosť farby a masky chôdze. Predné objekty zostanú nedotknuté.
      for(const [x,y,w]of under.runs){
        const i=(x-left)*hd,j=(y-top)*hd;
        ctx.clearRect(i,j,w*hd,hd);
        for(let h=j;h<j+hd;h++)zmap.fill(0,h*plate.width+i,h*plate.width+i+w*hd)
      }

    }else if(square===5){
      function azalea(x,y,s,c){
        g.save();g.translate(x,y);g.scale(s,s);
        shade(1,.31,6.51,1.36,'3b241b',.68);
        const body=grad(-3.23,0,3.18,0,'713824','e38646','ffc581','d06639','772f21');
        path('M-3.53 -4.52L-2.42 -.37Q.1 .48 2.57 -.37L3.53 -4.52Z',body,'6b3b22',.21);
        dot(0,-4.37,3.83,1.05,body,0,'6b3b22',.2);
        dot(0,-4.74,3.83,.96,'f9c68a',0,'6b3b22',.14);
        dot(0,-4.73,3.45,.72,'4b281b');
        for(const [u,v,r]of [[0,-6.9,3.01],[-2.63,-5.45,2.1],[2.67,-5.41,1.94],[.03,-5.45,2.1]])
          tuft(u,v,r,r*.79,2+Math.floor(rnd()*1.41),false);
        if(!winter)for(let i=0;i<17;i++){
          const a=i*2.39,b=Math.sqrt(rnd());
          flower(Math.cos(a)*b*4,-7.59+Math.sin(a)*b*2.31,.45+rnd()*.62,i%4?c:'fff8d6')
        }
        g.restore()
      }
      // Body sú merané v herných jednotkách, na každej úrovni zvlášť.
      const [lx,ly,ax,ay,lpot,rpot,rim,edge,tx,ty,rx,ry,end]=[null,
        [612.7,301.4,623,302.8,634.6,669.8,607,306.6,621.3,263,688,277.3,693.4],
        [614.8,301.4,624.8,303,636.5,669.8,609,306.8,621,262,688,277,691.4],
        [616,302.4,625.9,304,636.6,665.5,611,307.5,624,255.7,683.8,272,689],
        [622.1,303,631.1,305.2,641.3,662,617.6,308,630,263,678.5,278,684.7],
        [628.3,304,635.8,307,643.6,661.6,622.8,310.5,632.1,262.8,676,286,674.2]
      ][brick];
      const rich=brick===5,step=edge-1.42;
      const stone='986148',wood='533527';
      function part(name,depth,paint){
        seed=Array.from(name).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,3321+brick);
        const boxByName={
          dlazba:[587,282,119,63],terasa:[600,285,106,35],lampa:[Math.floor(lx)-16,254,32,58],
          plastika:[Math.floor(ax)-13,272,36,41],zelene:[597,242,109,76],nadoby:[619,277,84,34],
          'kos-l':[613,303,25,26],'kos-p':[649,303,25,26],kvetinac:[653,298,49,31],
          zahony:[585,304,40,26],miska:[610,303,30,26]
        };
        tile('atrium-'+name,...boxByName[name],depth,paint)
      }
      function pavers(d,x,y,w,h,dx,dy,pal,lineColor){
        g.save();g.clip(new Path2D(d));
        box(x,y,w,h,lineColor);
        for(let j=0;j<h/dy;j++)for(let i=-1;i<w/dx;i++){
          const a=x+i*dx+(j%2)*dx/2,b=y+j*dy;
          const tint=pal[Math.floor(rnd()*pal.length)];
          box(a+.07,b+.07,dx-.14,dy-.14,tint,null,0,.24);
          line([[a+.19,b+dy-.31],[a+.19,b+.2],[a+dx-.29,b+.2]],'fff5d682',.14);
          line([[a+.28,b+dy-.18],[a+dx-.24,b+dy-.18]],'8d543468',.11);
          for(let k=0;k<4;k++)dot(a+.37+rnd()*(dx-.85),b+.26+rnd()*(dy-.52),.08+rnd()*.16,.071,k%2?'fdf0be7a':'80442144')
        }
        g.restore()
      }
      function cast(x,y,r,h,tilt=-.1){
        shade(x,y,r,h,'4a251b',night?.77:.59,tilt)
      }
      part('dlazba',0,()=>{
        const a=rich?613.7:brick<=2?598:595,b=rich?689.62:698;
        const top=rich?300.68:301.22,base=rich?335.8:324.8;
        const d='M'+(a+1.6)+' '+top+' H'+(b+1)+' L'+b+' '+(base-3)+' Q'+b+' '+base+' '+(b-4)+' '+base+' H'+(a+3)+' Q'+(a-2)+' '+base+' '+(a-1)+' '+(base-4)+'Z';
        g.save();g.translate(.45,1.14);path(d,'72402bae','723c276f',.57);g.restore();
        path(d,'f7c882','99572f',.39);
        pavers(d,a-6,top-1,b-a+12,base-top+3,7.56,4.14,
         brick<3?['e4b585','e7be8d','edc695','dbab7a','edc99a']:['f8d5a5','f5c99a','f5c89c','f8d0a6','eac092','f7cfa3'],'c09168');
        g.save();g.clip(new Path2D(d));
        for(const [dy,w,c]of [[3.46,.52,'b87443'],[2.62,.92,'fff0c1'],[1.93,.36,'9b663b'],[.47,.38,'ffe4a3']])
          line([[a-1,base-dy],[b,base-dy]],c,w);
        if(brick>=3){
          for(let x=a+1;x<b;x+=3.8)poly([[x-.79,base-1.15],[x,base-1.79],[x+.79,base-1.15],[x,base-.59]],'b76846');
          if(rich){
            for(const [r,c,w] of [[7.35,'bd7547',.38],[6.68,'fff0c7',.64],[6.05,'ca794d',.25]])dot(645,320.9,r,.52*r,null,0,c,w);
            g.save();g.translate(645,320.9);g.scale(1,.52);
            for(let k=0;k<8;k++){
              const r=k%2?4.1:5.68;
              poly([[0,0],[-1.28,-1.7],[0,-r],[1.28,-1.7]],'bf7147');
              poly([[0,0],[0,-r],[1.28,-1.7]],'fff2c4');g.rotate(pi/4)
            }
            dot(0,0,.88,.88,'ffedc5',0,'b36c39',.35);g.restore()
          }
        }
        g.restore();path(d,null,'a76747',.24);
        if(winter)line([[a+2,base-.33],[b-2,base-.33]],'f8f6fc',.86);
        if(rich){
          cast(617.4,317,7,23,.075);cast(686.01,318,6,20,-.05);
          line([[616,304.5],[615.58,330.87]],'ffe7b5',.44);
          line([[687.9,305.6],[687.3,330.87]],'ffe7b5',.44)
        }
        cast(652,edge+.67,(end-rim)*.61,3.55,-.015)
      });
      part('terasa',0,()=>{
        const back=[0,296.1,296.86,297.35,299.33,300.55][brick];
        const d='M'+(rim+4.4)+' '+(back-2.36)+' L'+(lpot-4)+' '+(back-2.36)+' L'+(lpot+1.6)+' '+back+' H'+(rpot+2.7)+' L'+(end+5.73)+' '+(back-3.85)+' L'+(end+1.64)+' '+(step-2.19)+' Q'+end+' '+step+' '+(end-2.51)+' '+step+' H'+(rim+2.2)+' Q'+(rim-1.43)+' '+(step-.17)+' '+rim+' '+(step-2.3)+'Z';
        g.save();g.translate(.54,2.4);path(d,'76442792','66381e63',.67);g.restore();
        g.save();g.translate(0,1.65);path(d,'c88a60','784328',.47);
        for(let x=rim+4;x<end-2;x+=6.52)line([[x,step-1.64],[x,step]],'885031',.16);
        g.restore();path(d,'e6a16c','8c4f30',.38);
        pavers(d,rim-1,back-4,end-rim+8,step-back+5,4.58,2.29,
         ['de8059','e68a5f','e2885c','ed9066','dd7951','ea9066','e6805a'],'b25f3f');
        g.save();g.clip(new Path2D(d));
        for(const [v,c,w] of [[0,'ffe3ab',2.4],[-1.52,'b15939',.38],[-1.99,'ffbc78',.32]]){
          g.save();g.translate(0,v);path(d,null,c,w);g.restore()
        }
        g.restore();
        path(d,null,stone,.22);
        if(winter)line([[rim+2.28,step-.57],[end-2.75,step-.57]],'fffbf6',1.04);
        const a=lpot+3.1,b=rpot-3.1;
        box(a,back-.32,b-a,.79,'825239',wood,.11,.14);
        box(a-.41,back+.36,b-a+.86,.57,'ffdda9',stone,.13,.12);
        cast(lpot+1.15,back+.4,9,1.83);cast(rpot+2,back+.64,9,1.84)
      });
      function laurel(x,top,base,r){
        const h=base-top;
        cast(x+1.35,base,r*1.41,1.54);
        path('M'+x+' '+base+' l.6 -'+(h*.73),null,'6d4029',1.11);
        for(let i=0;i<9;i++){
          const dx=Math.cos(i*3.1)*(.46+r*.17),w=r*(1-i*.066);
          const cy=base-3.54-(h-6.1)*i/8;
          tuft(x+dx,cy,w,w*1.16,i>3?3:2);
          tuft(x-dx*1.82,cy+.8,w*.67,w*.88,2);
          if(!winter&&i%2===0&&brick>1)for(let k=0;k<4;k++)flower(x+dx+(rnd()-.5)*w*1.28,cy+rnd()*2,.46+rnd()*.35,spring?'ffe2e9':'ffce65')
        }
      }
      part('zelene',Math.round(ly-4),()=>{
        laurel(tx,ty,ly-3.48,brick===1?4.46:rich?5.89:5.45);
        laurel(rx,ry,ly-5.22,rich?3.27:brick===4?3.97:4.63);
        if(rich){tuft(635.81,265.4,2.41,3.44,2);tuft(627.76,278.3,4.64,4.02,3);tuft(625.9,271.5,4.14,3.31,3);tuft(629,267.45,3.81,3.66,3)}
      });
      for(const [u,v]of [[-.76,3.8],[1.71,8.48],[-2.17,12.27]])shoots.push([tx+u,ty+v,1.91,2.56]);
      part('lampa',Math.round(ly),()=>{
        g.save();g.translate(lx,ly);
        const h=brick<4?31.37:brick===4?26.4:28.9;
        const copper=grad(-.81,0,.92,0,'271d18','c18c4e','775139','342824');
        cast(2.58,-.16,6.27,1.08,-.14);
        path('M-1.6 0 L-.92 -3 L-.5 -24H.5L.93 -3L1.61 0Z',copper,wood,.25);
        for(const [v,r]of [[0,2.1],[-.81,1.84],[-3.4,1.52],[-5,1.25],[8-h,1.24],[7-h,1.47]]){
          dot(0,v-.33,r,.45,copper,0,'351e13',.17);
          line([[-r*.67,v-.48],[r*.24,v-.48]],'ffdf78',.12)
        }
        g.translate(0,-h);g.scale(1.16,1.16);
        const glass=grad(-1,5,1.3,2,night?'#ffd548':'e18839',night?'#fffee9':'fff6bd',night?'#ffdd8f':'ffcd78');
        poly([[-2.08,2.7],[2.08,2.7],[1.24,6.19],[-1.24,6.19]],glass,'4f3227',.23);
        for(const i of [-1,1])line([[i*.91,2.7],[i*.65,6.13]],'614331',.17);
        path('M-2.57 2.64Q-2.23 1.77 -.48 .58L.48 .58Q2.26 1.75 2.57 2.64Z',copper,'3e281b',.18);
        dot(0,.15,.44,.68,'a87031',0,'3e281b',.2);
        line([[-2.24,2.45],[1.82,2.45]],'ffdb89',.14);
        if(winter)path('M-2.12 2.04Q-.12 -.9 2.16 2.04Z','f5fafb');
        if(night&&!maskOnly){shade(0,4.4,9.25,9.3,'#ffb13c',.47);shade(0,4,3.98,4.48,'#fff291',.42)}
        g.restore()
      });
      part('plastika',Math.round(ay),()=>{
        g.save();g.translate(ax,ay);const size=[0,1.12,1.08,1.05,.91,.83][brick];g.scale(size,size);
        cast(3.84,-.64,11.8,1.76,-.133);
        const side=grad(2,-7,6,0,'a67965','76564d','80564a');
        const marble=grad(-5,0,3,-4,'dfb393','ffe0bb','f6cb9e');
        poly([[-5,-7.42],[3,-7.42],[3,0],[-5,0]],marble,stone,.17);
        poly([[3,-7.42],[6.02,-8.99],[6.02,-1.69],[3,0]],side,wood,.2);
        poly([[-5,-7.42],[-2.51,-9.12],[6.02,-9.12],[3,-7.42]],'ffdfac',stone,.21);
        box(-5.3,-.74,8.52,.98,'d09765',stone,.17,.13);
        box(-5.23,-7.45,8.38,.63,'ffe6c0',stone,.14,.13);
        const brass=grad(-4,-5,2,-2,'8b5021','f8ca6c','c78534','8b4e23');
        box(-3.1,-5.51,4.2,2.77,brass,wood,.17,.21);
        for(const y of [-4.62,-3.96,-3.48])line([[-2.54,y],[.38,y]],'693910',.13);
        for(const x of [-2.84,.77])dot(x,-4.36,.15,.15,'ffeeb6');
        dot(.32,-8.31,2.78,.73,brass,0,'573015',.26);
        // Zatočený pás bronzu a jeho vlastný odlesk na hrane.
        function ribbon(d,x1,y1,x2,y2){
          const gold=grad(x1,y1,x2,y2,'693512','b45c20','ffe58a','f4b24f','a54e12','5a2c15','de8c2f','ffcf61');
          path(d,null,'542d14',2.77);path(d,null,gold,2.24);
          g.save();g.translate(-.38,-.47);path(d,null,'ffe8a5',.31);g.restore()
        }
        ribbon('M.27 -9.1C-7.12 -13.49 -5.15 -23.76 .27 -21.33 C6.44 -18.54 7.79 -13.42 .27 -9.1',-5,-21,5,-11);
        ribbon('M.27 -9.1C-8.51 -14.27 8.19 -18.05 3.19 -21.57 Q1.81 -22.66 -.6 -21.67',-2,-23,2,-9);
        if(winter)path('M-3.1 -21Q.55 -24.85 3.86 -21.3',null,'fdfaf7',.97);
        g.restore()
      });
      part('nadoby',Math.round(ly-1),()=>{
        const s=[0,1.29,1.22,1.23,.99,.94][brick],c=spring?'ff9eb9':fall?'ffb441':'9aa6ff';
        azalea(lpot,ly-2.23,s,c);azalea(rpot,ly-1.67,s,c);
        if(!rich){
          const x=(rx+rpot)*.5;
          azalea(x,ly-2.56,.82,'ffc9ce');azalea(rx+.64,ly-2.92,.93,'c7a6e9')
        }else azalea(674,299.18,.71,'f49eaa')
      });
      function basket(x,y){
        g.save();g.translate(x,y);
        const edge='1d332a',brass=grad(-3,0,3,0,'996326','efc270','b07937','6f4318');
        const enamel=grad(-3.31,0,3.35,0,'122e2b','437162','34594c','1e4238','132a25');
        cast(3.68,-.58,8.53,1.52,-.13);
        dot(0,-.32,3.34,.77,enamel,0,edge,.24);
        path('M-3.23 -9.61 L-2.8 -.51 Q0 .43 2.8 -.51 L3.23 -9.61Z',enamel,edge,.29);
        for(let i=-2;i<3;i++)line([[i*1.14,-8.61],[i*1.02,-1.31]],i<1?'74a184':'0d3024',.16);
        for(const h of [-1.76,-8.32])path('M-3 '+h+' q3.1 .73 6 0',null,brass,.39);
        dot(0,-9.44,3.74,1.01,enamel,0,edge,.25);
        path('M-3.8 -10.19 Q0 -13.26 3.8 -10.19L3.66 -9.51 Q0 -8.14 -3.76 -9.51Z',enamel,edge,.22);
        dot(0,-10.51,3.61,.91,brass,0,edge,.2);
        dot(0,-10.48,2.77,.56,'101f1b');
        dot(0,-4.93,1.64,1.6,'264533',0,brass,.21);
        path('M-.98 -4.11 Q-1.27 -5.56 .91 -5.98 Q1.17 -3.83 -.98 -4.11','bfcf70');
        line([[-1,-3.91],[.36,-5.33]],'4f672a',.19);
        if(winter)path('M-3.64 -10.71Q-.18 -12.64 3.67 -10.68',null,'f7f8ff',.91);
        g.restore()
      }
      function trough(x,y,w){
        g.save();g.translate(x,y);
        cast(1,-.28,w*.78,2.31);
        const l=-w*.5,r=w*.5,edge='885137';
        box(l,-6.14,w,6.14,grad(0,-6,0,0,'8e5539','e9b87f','ffd8a1','be8053'),edge,.26,.56);
        for(let i=1;i<4;i++)line([[l+w*i*.25,-5.23],[l+w*i*.25,-.4]],'b47149',.15);
        for(let i=0;i<4;i++){
          const cx=l+w*(i+.5)*.25;
          box(cx-w*.09,-4.76,w*.18,3.61,'cf925e','ffe0ac',.18,.21);
          box(cx-w*.09+.24,-4.47,w*.18-.48,3.05,'f5cb92','a2693d',.13,.14);
          poly([[cx,-4.12],[cx+.68,-2.91],[cx,-1.89],[cx-.68,-2.91]],'c58651','fff0c1',.12)
        }
        box(l-.47,-6.57,w+.94,1.35,'f3cb93',edge,.21,.23);
        box(l+.33,-7.09,w-.66,1.44,'503427',edge,.18,.39);
        for(let i=0;i<7;i++){
          const u=l+1.47+(w-2.94)*i/6,v=-7.6-1.67*Math.sin(pi*i/6);
          tuft(u,v,2.69,2.35,i%2?2:3);
          if(!winter)for(let k=0;k<8;k++)flower(u-2+4*rnd(),v-2+2.9*rnd(),.44+rnd()*.62,k%3?'fffde7':spring?'ff9aaf':'ffcb44')
        }
        if(winter)line([[l,-6.36],[r,-6.36]],'f8fafd',.64);
        g.restore()
      }
      if(rich){
        part('kos-l',322,()=>basket(622.05,321.83));
        part('kos-p',322,()=>basket(658.51,321.83));
        part('kvetinac',322,()=>{
          tuft(682.01,312.72,3.68,3.76,2);
          tuft(682.65,309.54,3.12,3,2);
          tuft(682.27,307.19,2.52,2.18,3);
          trough(675.12,321.92,19.02)
        })
      }else if(brick>=2){
        if(brick>2)part('zahony',321,()=>trough(604.7,321.23,17.41));
        part('miska',321,()=>{
          cast(624.6,320.65,10.72,1.54);
          dot(623,318.76,8.2,2.62,'b57249',0,stone,.25);
          dot(623,317.21,8.6,2.77,'ffe2a1',0,stone,.22);
          dot(623,317.32,7.77,2.31,'6c4a26');
          for(let i=0;i<5;i++){
            const x=617+i*3;
            tuft(x,315.66,2.22,2.27,3);
            if(!winter)for(let j=0;j<6;j++)flower(x-1.64+rnd()*3.05,313.46+rnd()*2.9,.61+rnd()*.61,j%3?'ffd445':'fff7b2')
          }
        })
      }
      // Zhodná viditeľnosť farby a masky chôdze. Predné objekty zostanú nedotknuté.
      for(const [x,y,w]of under.runs){
        const i=(x-left)*hd,j=(y-top)*hd;
        ctx.clearRect(i,j,w*hd,hd);
        for(let h=j;h<j+hd;h++)zmap.fill(0,h*plate.width+i,h*plate.width+i+w*hd)
      }

    }else if(square===4){
      function lamp(x,y,z){
        g.save();g.translate(x,y);g.scale(z,z);
        shade(1.7,-.31,5.45,.96,'3d2721',.67,-.17);
        const metal=grad(-1.3,0,1.17,0,'3d2c24','906338','c79b54','694129','302628','483431');
        const edge='37251c';
        if(night&&!maskOnly){
          g.save();g.globalCompositeOperation='screen';
          shade(0,-.8,9.6,3.75,'#ffc056',.49);shade(0,-13.1,10,9,'#ffb039',.45);g.restore()
        }
        path('M-1.6 -.2 Q-1 -1 -.88 -3 L-.5 -10.6 L.5 -10.6 L.88 -3 Q1 -1 1.6 -.2Z',metal,edge,.18);
        for(const [v,w,h]of [[-.18,1.92,.47],[-.81,1.51,.34],[-2.8,1.08,.22],[-4.31,.91,.26],[-9.94,1.07,.23],[-10.5,1.28,.22]]){
          dot(0,v,w,h,metal,0,edge,.14);line([[-w*.67,v-.12],[w*.13,v-.1]],'f6c166',.13)
        }
        const glass=night?grad(0,-14.5,0,-10.65,'#ffb453','#fffbd2','#ffcf59'):grad(-1.7,-14,1.62,-10.6,'c98a43','ffecaf','ffd175','b67937');
        poly([[-1.85,-14.19],[1.85,-14.19],[1.17,-10.61],[-1.17,-10.61]],glass,edge,.26);
        for(const i of [-1,1])line([[i*.91,-14.1],[i*.58,-10.55]],'60432a',.19);
        path('M-2.27 -14.15 Q-2 -14.74 -.87 -15.44 L-.43 -16.14 H.43 L.87 -15.44 Q2 -14.74 2.27 -14.15Z',metal,edge,.21);
        line([[-1.96,-14.31],[1.98,-14.31]],'e0a757',.17);
        dot(0,-16.31,.47,.56,metal,0,edge,.15);
        dot(-.16,-16.51,.18,.17,'ffda7c');
        if(winter)path('M-2.15 -14.53 Q-1.25 -16.15 0 -15.93 Q1 -16.13 2.1 -14.45 Q1.36 -14.68 .3 -14.75 Q-.35 -14.18 -1 -14.66Z','effaff');
        if(night&&!maskOnly)shade(0,-12.1,4.7,5.1,'#ffdc7f',.36);
        g.restore()
      }
      // Vetvy a samostatné skupiny listov. Svetlo prichádza po uhlopriečke zľava.
      function light(x,y,w,h,opacity){
        if(!night||maskOnly)return;
        g.save();g.globalCompositeOperation='screen';shade(x,y,w,h,'#ffb355',opacity);g.restore()
      }
      function lantern(x,y,s){
        g.save();g.translate(x,y);g.scale(s,s);
        line([[0,-4],[0,-3]],'47261e',.38);dot(0,-4,.56,.58,'714624',0,'3f241c',.16);
        poly([[-1.28,-2.61],[1.28,-2.61],[.88,.69],[-.88,.69]],grad(-1,-2,1,.6,night?'#fffde3':'fff6b8',night?'#ffdb74':'ffcd5f','ce7430'),'442520',.32);
        line([[-.38,-2.57],[-.23,.59]],'5a2c22',.16);
        poly([[-1.69,-2.45],[0,-3.39],[1.69,-2.45]],'906039','472820',.25);
        dot(0,.92,.6,.36,'a16836',0,'4f2c1c',.14);light(0,-1,6.34,6.07,.68);
        g.restore()
      }
      function planter(x,y,size,pink){
        g.save();g.translate(x,y);g.scale(size,size);
        shade(1,0,6.6,1.76,'382316',.74);
        const clay=grad(-4,0,4,.5,'723b23','da8551','ffb574','b85836','703420');
        dot(0,-.54,2.81,.92,clay,0,'673829',.11);
        path('M-3.85 -5.7 H3.85 Q3.33 1.24 0 -.16 Q-3.2 .53 -3.85 -5.7',clay,'793c27',.17);
        dot(0,-4.8,4,1.08,clay,0,'884327',.22);dot(0,-5.45,4.24,1.3,'ffd295',0,'723b24',.17);
        dot(0,-5.52,3.8,.93,'4c2b1d');
        for(let i=0;i<8;i++){
          const u=Math.cos(.83*i)*3.21,v=-6.5-rnd()*2.9;
          line([[0,-5],[u,v-1.6]],'4c6628',.22);tuft(u,v,1.5+rnd(),2.33,2+i%2,false)
        }
        tuft(0,-9,3.16,3.13,3,false);
        if(!winter)for(let i=0;i<23;i++){
          const ang=rnd()*pi*2,d=Math.sqrt(rnd()),u=Math.cos(ang)*4.65*d,v=Math.sin(ang)*3.25*d-9.16;
          const c=pink?['f85a89','ff9aa1','fff4d5','f38fba']:['ffce74','fff5cc','fffada','ffbca3'];
          shade(u+.2,v+.3,1.23,.9,'43271b',.58);flower(u,v,.53+rnd()*.65,c[i%4])
        }
        g.restore()
      }
      // Vonkajšie vybavenie pri dverách. Každý riadok je meraný na svojej budove,
      // preto vývoj budov nezväčšuje aj človeka, sedadlá a kovanie.
      function detail(id,name,x,y,w,h,z,draw){
        const key='vstup-'+id+'-'+name;
        seed=Array.from(key).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,182);
        tile(key,x,y,w,h,z,draw)
      }
      function seat(x,y,w,h){
        g.save();g.translate(x,y);g.scale(w/17,h/8.6);
        const edge='382d26',bronze=grad(-.9,0,1.3,0,'372820','b1824d','513c2b');
        shade(1.3,-.25,12.4,1.66,'301d15',.72,-.03);
        for(const x of [-7,7]){
          path('M'+x+' -8L'+x+' -3.1l-.49 2.92m.49 -2.92l1.2 2.32',null,edge,.66);
          dot(x-.54,-.27,.83,.31,bronze,0,edge,.14);
          dot(x,-8.22,.47,.47,'7c5833',0,edge,.21)
        }
        for(const v of [-8.32,-6.61,-4.88]){
          box(-8.39,v,16.78,1.57,grad(0,v,0,v+1.6,'ffce7e','d6833f','a3512b'),'793e26',.15,.22);
          line([[-7.95,v+.26],[7.98,v+.26]],winter?'fafaff':'ffe396',winter?.43:.15);
          for(const d of [-7,7])dot(d,v+.73,.18,.18,edge)
        }
        for(let i=0;i<3;i++){
          const v=-3.57+i*.54;
          box(-8.31-i*.15,v,16.62+i*.17,.65,grad(0,v,0,v+.65,'fbd592','c27235'),'824628',.12,.11)
        }
        box(-8.56,-2,16.88,.5,'854223',edge,.1,.24);
        for(const x of [-7.87,7.77]){
          g.save();g.translate(x,0);
          path('M.34 -4.78 Q-1 -5.74 -1.32 -4.24 C-1.42 -3.51 .27 -3.97 -.3 -2.13 M-.34 -2.12 Q-1.48 -1.35 -1.01 -.12',null,edge,.49);
          path('M.32 -4.88 Q-.85 -5.64 -1.28 -4.28',null,'d4b481',.17);
          dot(-1,-.15,.61,.21,'78512f',0,edge,.12);g.restore()
        }
        if(winter)line([[-8.23,-3.18],[8.18,-3.18]],'fcfdff',.82);
        g.restore()
      }
      function post(x,y,h){
        shade(x+1.59,y-.18,3.8,.66,'382018',.63,-.12);
        const metal=grad(x-.8,y,x+.83,y,'573b2c','d3a355','815533','362824');
        box(x-.59,y-h,1.18,h,metal,'382719',.15,.17);
        for(const [dy,w]of [[0,1.07],[-.65,.86],[-h+.7,.8],[-h,.87]])
          dot(x,y+dy,w,.32,metal,0,'472d20',.17);
        dot(x,y-h-.31,.7,.74,metal,0,'43281b',.15);
        dot(x-.17,y-h-.57,.28,.21,winter?'ffffff':'ffedb2')
      }
      function paving(id,l,r,y,h){
        detail(id,'prah',Math.floor(l)-6,Math.floor(y)-17,Math.ceil(r-l)+14,26,0,()=>{
          const d='M'+(l+2)+' '+(y-h)+' H'+(r+1.28)+' L'+r+' '+(y-.83)+' Q'+(r-.12)+' '+y+' '+(r-2)+' '+y+' H'+l+'Z';
          g.save();g.translate(.6,1.61);path(d,'6f3a268a','58331e65',1.25);g.restore();
          g.save();g.translate(0,1.14);path(d,'bc8159','774e35',.19);g.restore();
          path(d,grad(l,y-h,l,y,'bc865d','eabb8a','f6dab7'),'98653e',.19);
          g.save();g.clip(new Path2D(d));
          for(let k=0;k<4;k++)for(let j=0;j<(r-l)/6+2;j++){
            const x=l-5+j*6.28+(k%2)*2.87,v=y-3.52*k-3.58;
            poly([[x,v],[x+6.23,v],[x+5.51,v+3.46],[x-.72,v+3.46]],['fdedca71','ab724229','fff3cf49','ffd69f51'][~~(rnd()*4)],'86533251',.13);
            line([[x+.14,v+.18],[x+5.9,v+.18]],'fff7dbc3',.18);
            for(let u=0;u<3;u++)dot(x+rnd()*5.6,v+rnd()*3,.14,.08,'9c572c63')
          }
          g.restore();
          line([[l+.34,y-.28],[r-1.38,y-.28]],winter?'fbfbff':'fff0cd',.55);
          for(let j=l+3;j<r-1;j+=6.28)line([[j,y],[j,y+1.05]],'89563380',.18)
        })
      }
      function azalea(x,y,s,c){
        g.save();g.translate(x,y);g.scale(s,s);
        shade(1,.31,6.51,1.36,'3b241b',.68);
        const body=grad(-3.23,0,3.18,0,'713824','e38646','ffc581','d06639','772f21');
        path('M-3.53 -4.52L-2.42 -.37Q.1 .48 2.57 -.37L3.53 -4.52Z',body,'6b3b22',.21);
        dot(0,-4.37,3.83,1.05,body,0,'6b3b22',.2);
        dot(0,-4.74,3.83,.96,'f9c68a',0,'6b3b22',.14);
        dot(0,-4.73,3.45,.72,'4b281b');
        for(const [u,v,r]of [[0,-6.9,3.01],[-2.63,-5.45,2.1],[2.67,-5.41,1.94],[.03,-5.45,2.1]])
          tuft(u,v,r,r*.79,2+Math.floor(rnd()*1.41),false);
        if(!winter)for(let i=0;i<17;i++){
          const a=i*2.39,b=Math.sqrt(rnd());
          flower(Math.cos(a)*b*4,-7.59+Math.sin(a)*b*2.31,.45+rnd()*.62,i%4?c:'fff8d6')
        }
        g.restore()
      }
      function shrub(x,y,r,c){
        shade(x+1,y,r*1.41,.94,'45261d',.56);
        tuft(x,y-r*.55,r,.78*r,2,true);
        if(!winter)for(let j=0;j<12;j++)flower(x+(rnd()-.5)*r*1.51,y-r*(.43+.75*rnd()),.37+rnd()*.55,c)
      }
      function cone(x,y,w,h){
        shade(x+1.31,y,w*1.53,1.34,'3e2d17',.57);
        for(let i=0;i<6;i++){
          const r=w*(.94-i*.126);
          tuft(x+Math.sin(i)*.19,y-1.21-h*.164*i,r,h*.17,i>3?3:2,false)
        }
      }
      // Päta a koruna sú viazané na odlišné body. V L2/L3 pri 02 podklad medzi nimi chýbal.
      function tree(id,x,y,tx,ty,w,h,variant){
        detail(id,'strom',Math.floor(Math.min(x,tx)-w)-9,Math.floor(ty-h)-6,
          Math.ceil(w*2+Math.abs(tx-x))+23,Math.ceil(y-ty+h)+14,Math.round(y),()=>{
          shade(x+3.1,y-.42,10.96,2.14,'3e271b',.68,-.08);
          const wood=grad(x-1.57,y,x+1.44,y,'64381f','bc7031','925126','663316','422618');
          const mid=ty+(y-ty)*.43;
          const branch=(a,b,c,d,e,f,r)=>{
            const s='M'+a+' '+b+' Q'+c+' '+d+' '+e+' '+f;
            path(s,null,'4e2917',r+.46);path(s,null,'975523',r);
            g.save();g.translate(-r*.31,-.1);path(s,null,'e9ab5d',r*.18);g.restore()
          };
          for(const k of [-1,1]){
            branch(x,y-8,x+k*.31,mid+4,tx+k*w*.63,ty+h*.14,1.05);
            branch(x,mid,tx+k*2,mid-3,tx+k*w*.27,ty-1,.76)
          }
          path('M'+(x-2.45)+' '+y+' Q'+(x-1.16)+' '+(y-2.3)+' '+(x-1.16)+' '+(y-5.3)+' L'+(tx-.61)+' '+ty+' L'+(tx+.94)+' '+ty+' L'+(x+1.28)+' '+(y-5.55)+' Q'+(x+1.39)+' '+(y-1.51)+' '+(x+2.2)+' '+y+' Q'+x+' '+(y+.73)+' '+(x-2.45)+' '+y,wood,'502b17',.25);
          line([[x-1.52,y-.26],[x-.81,y-3.15],[x-.57,mid+2.3]],'f8be74',.16);
          for(let i=0;i<16;i++){
            const u=x-.94+rnd()*2.04,v=y-.8-rnd()*(y-mid-2.62);
            line([[u,v],[u+.056,v-1.02]],i%2?'f5ab4f89':'4d231884',.12)
          }
          g.save();g.translate(tx,ty);g.scale(w/15,h/12);
          const clusters=[[-4.8,4,6,2],[4.3,4.7,5.67,1],[-9.3,2.33,5.11,2],[9.74,1.77,4.8,2],[-8.24,-3,5.31,2],
            [6.8,-3.34,6.26,2],[.54,-6.31,5.98,3],[-1.3,-1.3,6.3,3],[-5.21,-5.6,4.51,3],[2.26,1.13,4.75,2],[-4.01,2.89,3.15,3]];
          for(const [u,v,r,k] of clusters){
            const dx=(variant===1?-u:u)*(id==='02'?.98:1.04),dy=v+Math.sin(u*variant)*.48+(id==='01'?1.06*Math.sin(u*.77):0);
            dot(dx,dy,r,r*.86,grad(dx-2,dy-r,dx+2,dy+r,leaves[k+1],leaves[k],leaves[1],leaves[0]));
            for(let j=0;j<86;j++){
              const a=rnd()*pi*2,d=Math.sqrt(rnd()),cx=Math.cos(a)*d,cy=Math.sin(a)*d;
              const xx=dx+cx*r,yy=dy+cy*r*.89,R=.28+rnd()*.89;
              const l=Math.max(0,Math.min(5,Math.round(k-.91*cx-1.66*cy+rnd()*1.42-.9)));
              dot(xx,yy,R,R*.63,leaves[l],a+.41);
              dot(xx-.31*R,yy-.44*R,.77*R,.43*R,leaves[l+1],a+.68);
              if(winter&&cy<-.54)dot(xx,yy-.53,1.39*R,.72*R,'f2f7fa',a*.081);
              if(spring&&j%13===1)flower(xx,yy,.53+rnd()*.23,variant===1?'ffe0d9':'fffadc')
            }
          }
          g.restore();
          if(id==='01'&&store===5){
            tuft(696.69,336.86,3.54,3.33,3);
            tuft(700.48,338.79,4.46,3.43,3);
            tuft(695.29,340.63,3.45,2.14,3)
          }
        });
        for(const [u,v,r]of [[-.46,-.19,.24],[.14,-.47,.23],[.55,.05,.22],[-.16,.33,.2]])
          shoots.push([tx+w*u,ty+h*v,w*r,h*r])
      }
      function bed(x,y,r){
        shade(x+1.2,y+.46,r*1.42,1.77,'402317',.61);
        const bevel=grad(x-r,0,x+r,0,'a86541','ffde99','dca975','985031');
        box(x-r,y-2.31,r*2,3.36,bevel,'75432b',.21,.66);
        box(x-r-.17,y-3.12,r*2+.34,1.53,'f2bb7d','94532e',.21,.42);
        box(x-r+.42,y-3.05,r*2-.84,1.02,'604126',null,0,.33);
        for(let j=0;j<4;j++)tuft(x+(j-1.5)*(r-.95)*.54,y-3.11,1.59,1.42,2,true)
      }
      if(shop){
        const id='02';
        const [x,y,tx,ty,w,h,bx,by,bw,bh]=[null,
          [503.5,373.3,502,336,19.24,17.4,528.2,380.4,24.3,14.4],
          [520.8,365.5,520.23,333.03,14.77,14.07,538.33,366.97,18.11,9.74],
          [527.55,366.35,526.66,338.7,13.43,12.85,541.45,367.58,15.95,9.32],
          [529.11,366.15,528.94,339.48,13.39,12.85,541.29,368.33,15.51,9.22],
          [535.96,370.1,535.1,344.6,13.23,12.12,547.15,370.53,12.53,7.36]][shop];
        if(shop>=2){
          const l=[0,0,510,520,520.42,528.67][shop],r=[0,0,601.5,597.5,596,585.96][shop];
          paving(id,l,r,shop===5?372.57:369.83,shop===5?6.58:8.37)
        }else detail(id,'kamen',482,356,73,30,0,()=>{
          shade(522.12,375.38,24,5.51,'6e722a',.91);
          for(let i=0;i<32;i++)dot(501+rnd()*41,376.5+rnd()*4.21,.68,.21,'ffdf7b8f',rnd())
        });
        if(shop<5){
          // Kotvy na pilieroch prízemia 02 sú rovnaké aj pred dostavbou suseda.
          const [u,v,z]=shop===4?[538.06,575.53,347.9]:[537.75,574.35,350.9];
          detail(id,'svietidla',505,327,107,30,357,()=>{
            lantern(u,z,.97);lantern(v,z,.97)
          })
        }else{
          detail(id,'nadoby',527,351,52,24,366,()=>{
            azalea(538.84,365.3,.52,'ff878c');azalea(554.72,366.43,.57,'ffac72');
            azalea(567.6,366.43,.61,'fc898a')
          })
        }
        tree(id,x,y,tx,ty,w,h,shop%2);
        detail(id,'obruba',Math.floor(x)-16,Math.floor(y)-16,31,25,Math.round(y+1),()=>{
          if(shop===1){azalea(505.7,378.94,1.05,'fff2c4');shrub(496,375.67,4.76,'ffafa5')}
          else if(shop<5){bed(x,y+1.09,shop===2?6.65:4.7);shrub(x-3.98,y-.36,3.54,'f98480')}
          else {bed(x,370,4.53);post(529.6,371.13,4.78)}
        });
        detail(id,'lavicka',Math.floor(bx)-20,Math.floor(by)-20,42,26,Math.round(by),()=>seat(bx,by,bw,bh));
        if(shop===5){
          detail(id,'lampa',562,334,39,45,371,()=>{
            post(571.57,371.47,5.03);
            lamp(581.06,371.01,1.412)
          });
        }else{
          const [px,py,ps,ux,uy]=[null,[582.43,380.38,1.21,600.68,378.7],[575.66,366.82,.85,593.8,366],[572.9,367.28,.82,591,366],[575.5,368.25,.78,589,366]][shop];
          detail(id,'kvetiny',563,338,62,52,Math.round(py),()=>{
            cone(byD13&&shop===2?ux+7.9:ux+1.89,uy-3.35,4.21,shop===4?13.86:15.57);
            shrub(ux+3.46,uy-1.6,4.26,'fff1be');
            shrub(ux-1.1,uy-.9,5.33,'a9beff');
            shrub(ux+4.41,uy-3.81,4.59,'807ae3');
            if(shop===2)shrub(ux+1.15,uy-5.67,4.15,'fcbcdc');
            bed(ux-6.49,uy-.27,3.06);azalea(px,py,ps,shop===1?'90a8ed':'fbbcd7');
            if(shop===1){
              cone(612.45,368.74,4.44,12.49);
              shrub(609.16,370.23,5.94,'95addd');
              shrub(614.63,369.49,4.21,'fff2c0');
              shrub(611.49,374.84,4.53,'ffe8b5');
              azalea(589.94,383.39,.46,'ffecc1')
            }
          });
          if(shop>=3)detail(id,'cyprus',594,338,26,40,368,()=>{
            cone(606.39,367,3.25,15.17);
            for(let i=0;i<6;i++)dot(603.39+rnd()*6,366+rnd()*1.7,1.02,.7,winter?'f0f8ff':'ffe1b6',.4,'8b653d',.13)
          });
        }
      }
      if(store){
        const id='01';
        const [x,y,tx,ty,w,h]=[null,[676.84,375.7,674.2,334.35,15.44,14.96],
          [681.2,367.97,681.16,328.38,17.29,16.35],[681.91,368.4,683.37,327.77,20.42,16.3],
          [684.3,369.41,687.16,330.63,20.6,16.57],[692,375.41,693.10,348.88,16.76,11.38]][store];
        if(store===1){
          detail(id,'trava',655,350,55,42,0,()=>{
            shade(682,375.59,21,7.88,'6e8f26',.86);
            for(let i=0;i<130;i++){
              const x=666+rnd()*34,y=377.7+rnd()*5.13;
              line([[x,y],[x+rnd()-.68,y-.11-rnd()*.82]],winter?'e7f5ea87':i%3?'5575278a':'e4d650a9',.22)
            }
          })
        }else if(store<5){
          detail(id,'chodnik',692,363,36,33,0,()=>{
            for(let j=0;j<5;j++){
              const u=(store===2?703.74:700.14)-j*.26,v=374.53+j*3.07;
              const a=store===2?10.86:11.13;
              box(u,v,a,3.22,grad(u,v,u,v+3.46,'ffe2af','debc92','c29967'),'9c704a',.19,.25);
              line([[u+.3,v+.21],[u+a-.11,v+.21]],'fff5d6',.23);
              const f=u+(j%2?7.88:3.71);
              line([[f,v+.15],[f,v+3.11]],'a4714c96',.17)
            }
          })
        }
        if(store!==1)paving(id,store===5?680.66:665.23,738.59,store===5?376.6:373.98,store===5?4.56:6.69);
        if(store===5){
          detail(id,'kamen',655,367,91,30,0,()=>{
            // Vo vyššom parteri už schody patria k budove.
            if(!steps)for(let j=0;j<4;j++){
              const x=704.36-j*.37,y=376.32+j*3.13;
              box(x,y,10.36,3.33,grad(x,y,x,y+3.46,'ffe2af','debc92','c29967'),'9c704a',.19,.25);
              line([[x+.3,y+.21],[x+10.11,y+.21]],'fff5d6',.23)
            }
          });
          detail(id,'murek',656,356,65,41,379,()=>{
            shade(676,380.19,13.4,2.86,'53301b',.58,-.26);
            const face='M667 377.6 Q675 374 683.9 373.4 L684 377 Q675 377.9 667.6 381.2 Q665.3 381.3 665.3 379.7 L665.3 377.8Z';
            path(face,grad(675,374,676,381,'e9bb80','cb965f','985d3e'),'865031',.2);
            for(let j=0;j<4;j++){
              const x=667+j*4.13,y=377.7-j*1.7+.17*j*j;
              line([[x,y],[x,y+3.15]],'90553899',.18)
            }
            path('M665.5 377 Q672 372 682 371.4 Q685 371.2 684.4 373.8 Q675.4 374.8 667.3 378.4 Q664.7 378.6 665.5 377Z','f5cf93','986343',.21);
            path('M666.2 377.96 Q676 373.5 684 373.4',null,'fff6d4',.43);
            for(let j=0;j<6;j++)shrub(666.79+j*2.88,376.5-j*1.38+j*j*.1,3.55,j%2?'f8a38b':'fff4bd')
          });
        }
        tree(id,x,y,tx,ty,w,h,store%2);
        detail(id,'pata',658,349,47,38,Math.round(y+1),()=>{
          if(store===1){
            for(const a of [-1,1])line([[x+a*1.62,366.7],[x+a*2.63,375.63]],'895535',.55);
            shrub(x+1.63,y-1.2,3.73,'ffcd84');
            shrub(670.21,374.09,3.62,'fff0c1')
          }else{
            bed(x,y+.22,store===5?5.13:6.87);
            shrub(x-3.21,y-1,3.71,'ffe0cf');shrub(x+3.12,y-.86,3.87,'fb967b')
          }
          if(store<5)azalea(669.02,store===1?371.69:370.96,.79,'8296ec')
        });
        if(store===1){
          detail(id,'polica',675,352,34,32,377,()=>{
            shade(693.88,376.83,12.4,1.37,'3f271e',.69);
            box(684.8,365.86,16.18,10.64,'68452d','392617',.23,.31);
            for(let k=0;k<2;k++){
              const y=370.34+k*4.47;
              for(let i=0;i<11;i++){
                const u=685.87+i*1.27,h=2.27+rnd()*1.39;
                box(u,y-h,1.14,h,['9cd5d3','efaa53','81abbd','c85736','b4bb73'][~~(rnd()*5)],'5e3926',.12);
                line([[u+.26,y-.53],[u+.86,y-.53]],'ffe5aa',.19)
              }
              box(684.67,y,16.42,.89,'cb8342','493120',.14,.11)
            }
            box(684.5,365.03,16.88,1.07,'f1b66d','714429',.19,.23)
          })
        }
        if(store===3||store===4)detail(id,'zahon',655,366,34,25,383,()=>{
          bed(670.58,382.53,9.13);
          for(const d of [-5.7,-.31,5.45])shrub(670.58+d,379.37,3.81,'888ae7')
        });
        detail(id,'nadoby',688,350,62,38,store===5?375:372,()=>{
          const [p,q,y,r]=[null,[0,729.86,375.8,.96],[700.62,728.23,369.2,.91],
            [704.5,719.13,368.95,.74],[703.15,715.27,370.59,.66],[708.57,718.92,374.67,.61]][store];
          if(p)azalea(p,y,r,'ff8c77');
          azalea(q,y,r,'fff2d6');
          if(store>=3){
            if(store===4)shrub(734.09,370.12,3.74,'ffaf84');
            cone(736.88,y-.3,2.52,store===3?7.46:9.19);
            if(store===5)shrub(736.48,374.7,3.14,'f6e2bb')
          }
          if(store===5)for(const d of [697.28,705.14,723.89,731.38])post(d,375.28,3.78)
        })
        if(store===3||store===4)detail(id,'lavicky',675,356,63,26,372,()=>{
          seat(695.46,store===3?370.35:372.14,store===3?13.46:11.54,8.48);
          if(store===4)seat(724.39,372.14,12.17,8.54)
        });
      }

    }else if(square===3){
      // Spoločný mobiliár vychádza z presných variantov, ktoré hra používa pre výber.
      const level=pedal.key==='bicykel'?1:Number(pedal.key.slice(-1)),city=level===5;
      const deep=shop===5;
      function piece(name,x,y,w,h,z,paint){
        seed=Array.from(name).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,80173);
        tile('cyklo-'+name,x,y,w,h,z,paint)
      }
      function fade(area,scale=1){
        g.save();g.globalCompositeOperation='destination-out';g.strokeStyle='#00000036';
        for(const z of [16,14,12,10,8.5,7,6,5,4,3.3,2.7,2.2,1.8,1.4,1,.81,.62,.48,.34,.2]){g.lineWidth=z*scale;g.stroke(area)}
        g.restore()
      }
      function slabs(x,y,w,h,pal){
        box(x,y,w,h,grad(x,y,x+w*.35,y+h,...pal));
        g.save();g.translate(x,y);
        const tints=['b87a50','ffda9d','be754c','fff1c8','d49369','fbd5a4','f9e3bc'];
        g.transform(1,.018,-.22,.61,0,0);
        for(let j=-1;j<Math.ceil(h/.61/6.4)+2;j++)for(let i=-1;i<w/7.9+5;i++){
          const u=7.92*(i+(j%2)*.5),v=j*6.4;
          box(u,v,7.91,6.38,tints[~~(rnd()*7)]+'53','84422f58',.18,.44);
          line([[u+.22,v+5.88],[u+.21,v+.32],[u+7.61,v+.32]],'fff7d9bb',.24);
          if(rnd()<.36)line([[u+6.6,v+6.28],[u+6.12,v+5.72],[u+5.73,v+5.7]],'9455346b',.15)
        }
        g.restore();
        for(let i=0;i<w*h*.4;i++)dot(x+rnd()*w,y+rnd()*h,.045+rnd()*.213,.05+rnd()*.077,i%3?'fff0c568':'9041274f',rnd()*.85-.4)
      }
      function curb(d,w,metal=false){
        for(const [dy,c,a] of [[.64,'713a285c',w+.54],[.22,'9a553b',w+.26],[0,metal?'b47343':'edb471',w],[-.26,metal?'f1aa54':'ffe3a3',w*.72],[-w*.36,'fff3d4',.24]]){
          g.save();g.translate(0,dy);path(d,null,c,a);g.restore()
        }
      }
      function turf(u,v,w,h){
        const lawn=winter?['f0f7f7','dce7ea','b4cbd0']:fall?['dfbc53','c9962f','9e752b']:spring?['bfd450','93b338','6a9b32']:['c3bf43','a6ab2c','84972c'];
        box(u,v,w,h,grad(u,v,u+w*.12,v+h,...lawn));
        for(let i=0;i<500;i++){
          const x=u+rnd()*w,y=v+rnd()*h;
          shade(x,y,rnd()*4+.9,rnd()*1.23+.46,i%2?lawn[0]:lawn[2],.54,.18);
          dot(x,y,.23+rnd()*.54,.117+rnd()*.102,i%3?'4f733d47':'fff3a99a',rnd()-.56)
        }
      }
      function pathStone(){
        // Bicykel i stojan sú samostatné ciele. Poloha ich kolies a pätiek
        // zostáva rovnaká aj na prázdnej parcele bez hotovej terasy.
        const top=shop<2?
          'M536 406 Q546 405 551 398 Q555 394 565 394 Q574 394 577 390 Q582 386 594 387 Q603 387 607 392 Q611 393 622 391 Q640 389.5 652 388':
          'M536 406 Q552 404 604 399 Q632 391 652 388';
        const bottom='M536 406 Q544 414 564 413 Q602 413 633 409 Q641 408 645.2 412';
        const a=new Path2D(top+' L645.2 412 Q641 408 633 409 Q602 413 564 413 Q544 414 536 406Z');
        g.save();g.clip(a);
        slabs(530,383,142,36,['e4bc90','edc99c','f0cea4','d8b68e']);
        g.restore();
        g.save();g.lineCap='butt';curb(top,1.52);curb(bottom,1.52);
        for(let j=0;j<6;j++){
          const x=652-j*1.14,y=388.1+4*j;
          path('M'+x+' '+y+'l-1.14 4h-1.95l1.14 -4Z',j%2?'ebc49c':'e6c39b','ac7656',.15)
        }
        g.restore()
      }
      function lane(){
        const a=new Path2D('M501 379 L512 359 L520 364 L527 375 L605 374 Q617 371 633 371 L655 374 L676 387 L671 400 Q663 413 636 416 L550 422 L507 401 Z');
        g.save();g.clip(a);
        slabs(496,359,182,68,['e3bc94','eac499','efd0a7','e6c79c']);
        // Okraj chodníka pokračuje pod lavičkou, bez druhého obrubníka cez stojan.
        curb('M517 361 Q498 393 530 401 C553 407 598 409 639 408 Q654 407 674 396',2.45);
        {
          const d='M534 380 l-6 21';path(d,null,'a7634166',2.65);
          path(d,null,'ffda9d',2.11);path(d,null,'fff3cd',.46)
        }
        fade(a,1.2);g.restore()
      }
      // Leží pod oboma veľkosťami pôvodnej maľby. Inak z čiastočne odkrytej
      // terasy domu 02 vyčnieva druhé sedlo a konce pôvodného stojana.
      piece(city?'namestie':'chodnik',492,353,188,79,0,()=>{
        if(city)lane();
        else if(shop){
          const edge=shop===1?'M510 391Q559 380 574 384Q592 381 607 384Q615 388 619 403L513 413Z':
            // Otvorená spodná hrana. Clip ju uzatvorí, fade na spoji s dlažbou neuberie krytie.
            shop>=2?'M508 407L505 389Q511 372 528 371L591 371Q612 370 620 397L617 406':
            'M520 401Q520 373 570 379 Q610 372 614 407L520 412Z';
          const a=new Path2D(edge);g.save();g.clip(a);
          turf(499,369,163,50);
          if(shop>=2){
            const pad=new Path2D('M520 370L599 369Q613 387 606 404 L539 409Q510 408 520 370Z');
            g.save();g.clip(pad);
            slabs(509,368,114,49,['d7955e','edbe86','f7cd96','e1a36b']);
            curb('M513 387Q547 387 606 386',1.45);
            curb('M520 400 Q525 403 533 404 M603 399Q610 393 605 381',1.47);
            g.restore()
          }
          if(shop===1){
            for(let j=0;j<5;j++){
              const x=551-j*1.17,y=383+j*4.52;
              box(x-3.1,y,6.2,2.8,grad(x,y,x,y+2.75,'fff0bc','d8a675'),'8c603c',.19,.73)
            }
          }
          if(shop>=2){
            for(let j=0;j<8;j++){
              const x=551-j*.24,y=374+j*3.93;
              box(x,y,9.45,3.98,grad(x,y,x,y+4,'f9daad','e5bd89','d9aa79'),'996137',.19,.22);
              line([[x+.31,y+.36],[x+9.18,y+.36]],'fff4c2',.21);
              line([[x+2.6+(j%2)*4,y],[x+2.6+(j%2)*4,y+3.89]],'96654280',.15)
            }
          }
          fade(a,1.11);g.restore()
        }
        if(deep){
          shade(568,386,47,5.25,'582922',.63);shade(596,382,10.66,7.02,'49221d',.54,-.54)
        }
      });
      if(!city)piece('dlazba',492,377,182,49,0,pathStone);
      // Kryt nízkeho múrika. Pri nedokončenom okolí zachováva prístupový chodník k 02.
      function planter(x,u,y,h,flowersOn){
        const w=u-x;
        shade((x+u)*.5+1.3,y+h,w*.66,1.82,'3d2820',.7);
        const face=grad(x,y,x,y+h,'995734','d49155','e4ae72','a56b43','875335');
        box(x,y,w,h,face,'82482e',.25,.44);
        const n=Math.ceil(w/6.26);
        for(let j=0;j<n;j++){
          const tx=x+j*w/n;
          box(tx+.16,y+.29,w/n-.25,h-.7,(j%3?'ffe9b6':'c47343')+'41','9c663178',.21,.38);
          line([[tx+.32,y+h-.91],[tx+.34,y+.53],[tx+w/n-.51,y+.52]],'ffe3b68c',.24);
          for(let k=0;k<8;k++)dot(tx+.28+rnd()*(w/n-.55),y+.49+(h-1.6)*rnd(),.06+rnd()*.23,.09,k%2?'f8cd8e9d':'90402166',rnd()-.5)
        }
        box(x-.39,y-1.1,w+.78,1.95,grad(x,y-1.1,x,y+.82,'ffe2a3','fee7b5','b87647'),'905332',.19,.37);
        box(x+.35,y-2.44,w-.47,2.16,'694225',null,0,.62);
        const a=Math.round(w/3.3);
        for(let j=0;j<a;j++){
          const t=x+1.85+j*(w-3.65)/(a-1),r=2.19+rnd()*.39;
          tuft(t,y-2.01+rnd()*.41,r,1.72+rnd()*.47,2+Math.floor(rnd()*1.37),flowersOn&&j%3===0);
          if(flowersOn&&!winter&&j%3===1){
            for(let k=0;k<4;k++)flower(t-1.31+rnd()*2.38,y-2.5+rnd()*.88,.48+rnd()*.34,j%2?'fff1be':'e24a55')
          }
        }
        box(x-.21,y-.39,w+.42,.56,winter?'f2faff':'ffdd9e','b6754380',.11,.22)
      }
      if(deep){
        piece('murek',505,365,115,31,387,()=>{
          if(city)planter(527.1,596.1,379.94,7.31,true);
          else{
            planter(527.1,549.03,379.94,7.31,true);planter(560.18,596.1,379.94,7.31,true);
            for(let i=0;i<4;i++){
              const y=375.67+2.81*i,x=549.1-i*.27;
              box(x,y,10.96+i*.26,2.74,grad(x,y,x,y+2.83,'fbe4ba','efbb7f','ba7c4c'),'955731',.21,.16)
            }
          }
          tuft(591.26,374.81,3.65,4.32,2,true);
          tuft(592.91,376.5,2.88,2.44,2,true)
        })
      }else if(shop>=2){
        piece('kvetinace',503,371,111,25,384,()=>{
          planter(513.9,530.8,380.95,3.22,true);
          shade(590.8,385,4.6,.89,'482f1d',.62);
          poly([[587.34,381.74],[592.7,381.74],[591.91,385.39],[588.21,385.39]],grad(587,382,593,382,'9d4c30','f8ad5a','af5530','803624'),'893d20',.22);
          box(586.96,381.63,6.08,1.06,'e18f53','904328',.23,.25);
          tuft(590.19,380.54,3.18,2,2,true)
        })
      }
      // Obrubník kvetinového pásu mení smer pri vstupe na kruhovú časť námestia.
      if(city){
        piece('ostrovcek',492,363,158,73,0,()=>{
          const d='M500 377C501 404 542 405.9 564 408.6C586 411 633 412.6 635.82 422.2C637.4 430 618.3 428.6 595.7 426.2C527 419 486 408.9 500 377Z';
          g.save();g.translate(1,1.14);path(d,'7a4c34aa','603926a3',.68);g.restore();
          path(d,grad(514,396,515,427,'919333','657928','3f6626'),'a96b40',2.93);
          path(d,null,'f3c387',2.37);
          g.save();g.translate(-.21,-.35);path(d,null,winter?'eef8f7':'fff1c8',1.23);g.restore();
          for(let j=0;j<20;j++){
            const t=j/20,x=520+t*104,y=414.43+t*14.1-5.3*(1-t)**3;
            line([[x,y+.16],[x+.43,y-1.11]],'a770495e',.17)
          }
          g.save();g.clip(new Path2D(d));
          for(let j=0;j<470;j++)dot(501+rnd()*134,393+rnd()*35,.33+rnd()*.67,.12+rnd()*.17,j%2?'f5ce6c78':'14432f89',rnd()-.55);
          g.restore()
        });
        {
          // V zákrute sa mení y päty o vyše 30 jednotiek. Rozlíšime každú skupinu podľa výsadby.
          seed=Array.from('zahony-zapad').reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,80173);
          const plants=[[501,382.1,3.8,3.2],[499.8,386,3.98,3.16],[501.67,390,3.8,3.31],
           [504.1,394.72,4.22,3.45],[507,397.72,4.03,3.41],[510.94,400.25,4.34,3.37],
           [515.15,403,4.44,3.24],[520,404.11,4.62,3.01],[525,405.24,4.6,2.77],
           [531,406.82,5.15,3.58],[538.29,407,4.63,3.64],[543.4,407.64,5.53,4.81],
           [549.5,409,4.5,3.49],[555.57,411.05,5.83,3.43],[562.58,412.35,4.24,3.05]];
          plants.forEach(([x,y,a,b],i)=>{
            tile('cyklo-zahony-zapad-'+i,Math.floor(x)-9,Math.floor(y)-8,21,17,Math.round(y+b*.69),()=>{
              shade(x+2,y+2,a*1.22,b*.82,'281e18',.6);
              tuft(x,y,a,b,2+Math.floor(rnd()*1.41),true)
            })
          })
        }
        piece('zahony-vychod',553,397,92,37,418,()=>{
          for(let i=0;i<15;i++){
            const x=565.5+i*4.33,y=413.69+i*.54+Math.sin(i)*.78,r=3.09+1.25*rnd();
            shade(x+.52,y+1.25,r*1.26,1.64,'2d211b',.58);
            tuft(x,y,r,1.84+rnd()*1.47,2+Math.round(rnd()),i%2===1);
            if(i%3===0)tuft(x-1,y-2.09,2.39,2.61,3,true)
          }
          for(let i=0;i<16;i++){
            const x=563+i*3.99,y=416+i*.54;
            for(let j=0;j<5;j++){
              const u=x+rnd()*2.38,v=y-rnd()*1.94;
              dot(u,v,.96,.46,leaves[2+j%3],rnd()*1.68-.8);
              if(!winter&&j%2)flower(u,v-.46,.42+rnd()*.36,['f3543e','ffc447','ffecdb','ff9d98'][i%4])
            }
          }
        })
      }
      function post(x,y,s){
        g.save();g.translate(x,y);g.scale(s,s);
        shade(1.69,.06,4.16,.83,'452625',.59,-.15);
        const bronze=grad(-.95,0,.92,0,'382c29','94623d','d29b58','664330','272326');
        const gold=grad(-1,0,.95,0,'844e21','ffe992','b6782c','704127');
        box(-.73,-9.43,1.46,9.3,bronze,'35251e',.21,.26);
        for(const [v,r,h]of [[0,1.31,.49],[-.81,1.12,.39],[-2.15,.88,.25],[-7.91,.91,.42],[-8.75,1.03,.29],[-9.22,1.08,.33]])
          dot(0,v,r,h,v===-7.91||v===-2.15?gold:bronze,0,'332619',.15);
        dot(0,-10.04,.92,.99,bronze,0,'2f231d',.19);
        dot(-.28,-10.41,.4,.27,winter?'f6fbfb':'ffe9a4',-.37);
        if(winter)dot(-.13,-10.87,.94,.36,'f1f9ff');
        g.restore()
      }
      if(deep){
        piece('stlpik-1',525,371,22,25,390,()=>post(537.98,389.86,1.01));
        piece('stlpik-2',594,377,23,26,396,()=>post(605.91,395.74,1.016))
      }
      // Dva samostatné oceľové oblúky. Na prednej strane je viditeľná pätka aj matica.
      piece('stojan',542,382,40,34,bikeRack.z,()=>{
        g.save();g.translate(bikeRack.x,bikeRack.y);g.scale(bikeRack.w/15,bikeRack.h/11);
        const pipe=grad(.73,0,14.24,0,'424f58','97b4b8','496072','355062','bcd1d1','657582');
        const hoops=[[1.27,8.35],[5.41,10.26]];
        for(const [x,y]of hoops){
          shade(x+4.4,y-.77,8.07,1.09,'4b2b1d',.53,-.214);
          path('M'+(x+.5)+' '+y+'q4 -.07 6.46 -1.6l5.4 -.8',null,'5a322552',.44)
        }
        for(const [x,y]of hoops){
          g.save();g.translate(x,y);
          const d='M0 0 L0 -3.86 Q.14 -5.36 1.49 -5.91 L5.55 -7.21 C7.22 -7.8 7.98 -7 8.11 -5.76 L8.11 -2.04';
          for(const [u,v]of [[0,0],[8.11,-2.04]]){
            dot(u,v,1.13,.46,'2b3135',0,'483731',.143);
            dot(u,v-.15,1.03,.38,'79919b',0,'344355',.14);
            dot(u-.71,v-.11,.166,.146,'ffeeb6')
          }
          path(d,null,'233241',1.16);path(d,null,pipe,.82);
          g.save();g.translate(-.16,-.16);path(d,null,'cdf0ef',.25);g.restore();
          for(const [u,v]of [[0,-.55],[8.11,-2.53]]){
            dot(u,v,.63,.24,pipe,0,'233447',.13);
            line([[u-.5,v-.1],[u+.04,v-.1]],'fdf4d5',.11)
          }
          if(winter)path('M.48 -5.43 Q1.81 -6.73 5.86 -7.61 Q7 -7.96 7.61 -7.25',null,'f4fbff',.63);
          g.restore()
        }
        g.restore()
      });
      piece('bicykel',561,375,57,40,pedal.z,()=>{
        // Obe osi sú v sklone pôvodného bicykla. Kolesá majú rovnaký priemer.
        g.save();g.translate(pedal.x,pedal.y);g.scale(pedal.w/25,pedal.h/20);
        const rear=[5.62,10.82],front=[19.74,14.16],crank=[11.09,12.76],seat=[8.19,4.48],head=[16.01,5.87],fork=[16.67,8.22];
        const frame=['','417786','348193','237a85','148591','087786'][level];
        const edge='25323a',shine='cbffff',gold='f4ae45',silver='adc4c8';
        function bar(points,mid,w,glint=shine){
          line(points,edge,w+.35);line(points,mid,w);
          line(points.map(([u,v])=>[u-.086,v-.144]),glint,.144)
        }
        shade(13.71,17.33,15.78,1.39,'613721',.57,.23);
        shade(rear[0]+.34,16.05,4,.65,'453029',.88,.11);
        shade(front[0]+.34,19.41,4.42,.65,'453029',.88,.11);
        path('M5.51 16.13L16 14.57L21.68 19.17L10 15.43L15.56 13.47',null,'4a261a47',.37);
        for(const [cx,cy]of [rear,front]){
          g.save();g.translate(cx,cy);g.transform(.895,.133,0,1,0,0);
          dot(0,0,4.89,4.89,null,0,'202835',1.05);
          dot(0,0,4.89,4.89,null,0,'464f57',.53);
          dot(0,0,4.43,4.43,null,0,'f0d7a4',.29);
          dot(0,0,4.19,4.19,null,0,'626d76',.185);
          for(let i=0;i<18;i++){
            const t=i*pi/9+.22;
            line([[.29*Math.cos(t+1),.29*Math.sin(t+1)],[4.12*Math.cos(t),4.12*Math.sin(t)]],i%2?'585a59af':'6b6d6dca',.114)
          }
          const arc=new Path2D();arc.arc(0,0,5.09,3.2,5.57);
          path(arc,null,'82939b',.14);
          if(level>=3){
            const fender=new Path2D();fender.arc(0,0,5.78,cx<10?2.99:3.64,cx<10?5.27:5.82);
            path(fender,null,edge,.54);path(fender,null,'bdccd0',.29);
            g.save();g.translate(0,-.13);path(fender,null,winter?'ffffff':'ffe2ae',winter?.44:.12);g.restore()
          }
          dot(0,0,.76,.76,'36494b',0,'f5dd9b',.14);
          line([[-3.4,.8],[-3.22,1.41]],gold,.35);
          g.restore()
        }
        if(level>=4){
          line([[2.24,4.45],rear,[6.01,4.92]],edge,.27);
          bar([[.97,4.11],[6.68,5.21]],'77878b',.29);
          dot(1.36,4.12,.57,.45,'cd3a27',0,'542a21',.16)
        }
        // Reťaz, zadná stavba a kľuka ostanú čitateľné i pri nočnom svetle.
        line([[5.63,10.24],[11.03,11.43],[11.23,14.03],[5.53,11.51],rear,[5.63,10.24]],'384048',.26);
        line([[6.35,10.42],[10.61,11.4]],'fcd180',.104);
        bar([rear,seat,crank,rear],frame,.57);
        bar([crank,fork,head,seat],frame,.79);
        bar([fork,[18.48,13.43],front],frame,.60);
        bar([[8.28,4.47],[7.54,2.12]],silver,.42);
        path('M5.69 1.96 Q5.35 1.2 6.48 .99 L10.12 2.03 Q10.8 2.61 9.77 2.91 L6.54 2.81 Q5.91 2.73 5.69 1.96Z',grad(7,1,7,3,'f9aa58','b7612b','77311d'),'482717',.22);
        line([[6.21,1.47],[7.12,1.61],[9.2,2.19]],'ffdb88',.2);
        bar([head,[15.54,3.11],[17.52,1.37],[18.88,1.86]],silver,.43);
        line([[15.54,3.11],[14.07,3.65],[13.07,3.33]],edge,.41);
        for(const [a,b]of [[[12.72,3.18],[14.22,3.58]],[[17.53,1.42],[19.63,2.01]]]){
          line([a,b],'472518',.74);line([a,b],'b45b2e',.45)
        }
        path('M18.05 2 Q20.83 5.4 16.32 6.19 M14.15 3.63Q13.96 5.71 16.39 7.34',null,'3b3431',.18);
        dot(11.09,12.76,1.35,1.34,'3c4952',0,'e7c77f',.22);
        for(let i=0;i<5;i++){
          const a=pi*.4*i;dot(11.09+.8*Math.cos(a),12.76+.8*Math.sin(a),.24,.24,'b6c3bc')
        }
        bar([crank,[12.2,14.57]],silver,.3);line([[11.89,14.53],[13.41,14.81]],edge,.45);
        line([[10.63,13.57],[9.26,17.05],[8.74,17.19]],edge,.32);
        for(const [x,y]of [rear,front,crank])dot(x,y,.41,.42,'fee79b',0,'664729',.12);
        if(level>=3){
          line([[16.4,5.92],[18.15,5.74]],edge,.37);
          dot(18.64,5.74,.94,.85,'b58134',0,edge,.19);
          dot(19.05,5.65,.53,.58,night?'#ffe99d':'ffedc3');
          if(lit&&!maskOnly)shade(19.6,5.62,2.91,2.3,'#ffb838',.36)
        }
        if(winter)path('M5.94 1.33 Q6.18 .48 9.76 1.8',null,'f0fbff',.44);
        g.restore()
      });

    }else if(square===1){
      // Pôvodný stred trysky, rozmery bazéna a pôdorys ostávajú v súradniciach hry.
      const f=window.MESTO_DATA.parts.fontana,fx=f.x+f.w/2,fy=f.y+f.h*.60;
      
      const tau=pi*2,cs=Math.cos,sn=Math.sin;
      function piece(name,x,y,w,h,z,paint){
        tile('fontana-'+name,x,y,w,h,z,()=>{g.save();g.translate(fx,fy);paint();g.restore()})
      }
      function ring(r,h,y,a,b,r2,h2,y2){
        const p=new Path2D();
        p.ellipse(0,y,r,h,0,a,b);
        p.ellipse(0,y2,r2,h2,0,b,a,true);p.closePath();return p
      }
      function arc(r,h,y,a,b,c,w){
        const p=new Path2D();p.ellipse(0,y,r,h,0,a,b);path(p,null,c,w)
      }
      function grain(x,y,w,h,n){
        for(let i=0;i<n;i++){
          const a=x+rnd()*w,b=y+rnd()*h;
          dot(a,b,.055+.34*rnd(),.038+rnd()*.103,i%3?'fff6d36d':'692e1747',rnd()*.59-.3)
        }
      }
      // Zapustené dlaždice ležia v rovine prstenca. Bez vplyvu na
      // výber, pohyb a hĺbku postavy. Os je zhodná s polohou misy.
      piece('mozaika',671,384,262,118,0,()=>{
        g.save();g.translate(0,8.4);g.scale(1,.443);
        const polar=(a,r)=>[r*cs(a),r*sn(a)];
        for(const r of [98.7,102.8]){
          arc(r,r,0,0,tau,'9e693e90',.54);
          arc(r+.48,r+.48,0,0,tau,'fff2cdcb',.46)
        }
        for(let i=0;i<112;i++){
          const a=(i+.5)*tau/112;
          const p=ring(102.26,102.26,0,a-.025,a+.025,99.38,99.38,0);
          path(p,i%4===0?'3e8b83cd':i%4===2?'cf8b4db3':'fff0c1db','95663c82',.16);
          if(!(i%4))dot(...polar(a,100.8),.6,.56,'ffeabc')
        }
        for(const [cx,cy,r] of [[-114,0,14],[114,0,14],[0,115,13.4]]){
          g.save();g.translate(cx,cy);g.scale(r/14,r/14);
          for(const [radius,col] of [[14,'af794a'],[13.75,'fff0c3'],[12.86,'9e6d44'],[12.42,'ead0a1'],[11,'bb864c'],[10.55,'fff1d2']])dot(0,0,radius,radius,col);
          for(let j=0;j<24;j++){
            const a=tau*j/24;
            path(ring(12.35,12.35,0,a+.015,a+.24,11.15,11.15,0),j%3?'eab776':'42948a')
          }
          for(let j=0;j<8;j++){
            const a=j*pi/4,p=polar(a,j%2?7.54:10.47);
            poly([[0,0],polar(a-.39,3.97),p,polar(a+.39,3.97)],j%2?'c9793c':'256866','87542d',.18);
            poly([[0,0],p,polar(a+.39,3.97)],j%2?'efb355':'51a496');
            dot(...polar(a+.39,8.05),.47,.47,'ba823f')
          }
          dot(0,0,2.66,2.66,'efa448',0,'ffefba',.56);
          dot(-.35,-.35,1.36,1.36,'fff0b0');g.restore()
        }
        g.restore()
      });
      piece('misa',710,394,185,96,447,()=>{
        const rim=83.65,h=31.46;
        const skirt=ring(83.3,31.38,1.5,0,pi,83.3,31.38,12.05);
        path(skirt,grad(-83,0,84,0,'b67639','ffd682','efb569','d5974f','a66539','895239','a56c3b'),'854724',.33);
        g.save();g.clip(skirt);
        const n=19;
        for(let i=0;i<n;i++){
          const a=pi*i/n,b=pi*(i+1)/n;
          const cell=ring(83.3,31.38,1.6,a,b,83.3,31.38,12);
          path(cell,['ffe7a9','b06739','ffe2b3','c97342','ffeccc'][~~(rnd()*5)]+'4a','83442296',.19);
          const x=83.3*cs(a),y=31.38*sn(a);
          line([[x-.24,3+y],[x-.24,11.38+y]],'ffe3a599',.26);
          line([[x,3+y],[x,11.38+y]],'6e381f97',.21);
          if(i%2!==0){
            g.save();const t=(a+b)*.5;
            g.translate(83.3*cs(t),7.65+31.38*sn(t));g.transform(sn(t),-.377*cs(t),0,1,0,0);
            for(const [ox,oy,c]of [[.13,.3,'ffe6a285'],[0,0,'753e2078']]){
              g.save();g.translate(ox,oy);
              path('M-5.67 0Q-2.8 -.43 0 -2.54Q2.69 -.48 5.67 0Q2.57 .46 0 2.45Q-2.51 .51 -5.67 0Z',null,c,.29);
              dot(0,0,.92,.89,c);g.restore()
            }
            g.restore()
          }
        }
        grain(-85,0,170,45,3000);
        arc(83.3,31.38,4,0,pi,'5e301f8c',1.33);
        arc(83.3,31.38,11.15,0,pi,'7b482798',1.83);
        arc(83.3,31.38,10.05,0,pi,'ffda8399',.44);g.restore();
        const edge=grad(-85,0,84,0,'e7a24f','ffe3a1','f7c982','d69653','a36a38','8a5033');
        path(ring(84,31.57,0,0,pi,84,31.57,3.54),edge,'8b5636',.21);
        arc(84,31.57,2.96,0,pi,'ffdf98bc',.38);
        arc(84,31.57,1.97,0,pi,'7743229d',.29);
        dot(0,0,rim,h,grad(-77,0,76,0,'714a2d','633b23','8a502a','b77740','f7b861','c47b36'),0,'af7144',.25);
        for(let i=0;i<=26;i++){
          const t=pi+i*pi/26,u=74*cs(t),v=27.35*sn(t);
          line([[u,v],[u,v+11]],'5429125e',.23);
          line([[u+.35,v],[u+.35,v+11]],'ffeeb878',.22)
        }
        arc(73.77,27.4,1.06,pi,tau,'4828197b',2.2);
        // Hladina sa dotýka vnútornej steny v celej perspektívnej elipse.
        g.save();
        const water=new Path2D();water.ellipse(0,0,74.18,27.83,0,0,tau);
        g.clip(water);
        const surface=new Path2D();surface.ellipse(0,7.17,75.2,28.12,0,0,tau);
        g.clip(surface);
        box(-77,-27,154,58,grad(-28,-20,4,27,'18615d','178887','29afae','62d2bd','57bfaf'));
        shade(-58,-3,42,18,'164550',.55,-.26);
        shade(53,-4,43,17,'adf7b2',.59,.18);
        for(let j=0;j<16;j++)arc(6.2*j,2.29*j,7,0,tau,'0e636537',.32);
        for(let i=0;i<64;i++){
          const t=i*pi/32;
          line([[0,7],[79*cs(t),7+29*sn(t)]],'165e621f',.27)
        }
        for(let i=0;i<49;i++){
          const x=rnd()*142-71,y=rnd()*49-21;
          shade(x,y,5+rnd()*17,1.4+rnd()*3.05,['147280','e7ffbd','28a69d','06b6c1'][i%4],.15+rnd()*.3,.16*sn(x))
        }
        arc(75.16,28.17,7.2,pi,tau,'125354aa',2.16);
        arc(74.91,28.04,7.8,pi,tau,'beebae7d',.39);
        // Ondulujúce odlesky rôznej dĺžky. Medzi nimi prechádzajú živé vlny.
        for(let i=0;i<290;i++){
          const t=rnd()*tau,r=12+68*Math.sqrt(rnd()),d=.026+rnd()*.27;
          const x=cs(t)*r,y=sn(t)*r*.35+2;
          const a=new Path2D();a.moveTo(x,y);
          for(let j=1;j<=6;j++){
            const v=t+j*d/6;
            a.lineTo(cs(v)*r+.29*sn(i*j),2+sn(v)*r*.35+.24*sn(j*1.7+i))
          }
          path(a,null,['cefff790','f7ffdb69','0f555d47','fbffeb96','81fada86','1c958a7d'][i%6],.085+.43*rnd())
        }
        for(let i=0;i<440;i++){
          const x=rnd()*148-74,y=rnd()*50-22;
          dot(x,y,.23+rnd()*1.08,.04+rnd()*.163,i%3?'ffffff87':'1f716673',rnd()*.52-.26)
        }
        for(let i=0;i<60;i++){
          const t=rnd()*tau,r=7+rnd()*24;
          arc(r,.31*r,1.2,t,t+rnd()*.8,i%4?'f5fffc9a':'10647291',.13+rnd()*.77)
        }
        shade(1,2.05,20,5.56,'dafffc',.71);shade(1,2.55,9,2.8,'0f655d',.86);
        g.restore();
        // Päťstupňová päta pod hladinou a filigrán z patinovaného bronzu.
        // Vyústenie zostáva v pôvodnom bode (.7, -5.7).
        shade(2.4,3.8,16,5.1,'0e564f',.68);
        const brass=grad(-9,0,10,0,'744024','edac59','fff4bb','d9913e','744426','b68047');
        const patina=grad(-7,0,6,0,'143d41','389786','9ed8bb','478778','1c5556','163b43');
        for(const [y,r,h,co]of [[4.5,12,3.95,patina],[3.6,11.67,3.79,brass],[2.98,10.2,3.4,patina],[2.1,8.69,2.95,brass],[1.53,7.36,2.46,patina]]){
          dot(.7,y,r,h,co,0,'5a4733',.21);arc(r-.76,h-.07,y-.15,.6,2.76,'fff6c990',.19)
        }
        for(let i=0;i<9;i++){
          const a=pi*(i+.5)/9,x=.7+cs(a)*6.9,y=1.6+sn(a)*2.51;
          dot(x,y,.58,.44,'fff4ab',0,'ae743d',.13)
        }
        path('M-3.1 2.7 Q-5.7 0 -7.2 -4.6 Q.7 -7 8.6 -4.6 Q7.1 0 4.5 2.7 Q.7 4.38 -3.1 2.7Z',patina,'55412d',.2);
        for(let i=0;i<9;i++){
          let a=pi*i/8,r=cs(a);
          const leaf=new Path2D();leaf.moveTo(.7+3.46*r,2.2+sn(a));
          leaf.quadraticCurveTo(.7+5.25*r,-1.3,.7+7.61*r,-4.47+sn(a)*2.05);
          path(leaf,null,brass,.58)
        }
        dot(.7,-4.5,8.4,2.77,brass,0,'724632',.19);
        dot(.7,-4.95,7.74,2.51,patina,0,'fff2b6',.4);
        dot(.7,-4.98,6.52,1.9,'68cbc8',0,'1f6566',.3);
        dot(.7,-5.34,2.92,1.17,brass,0,'664231',.23);
        dot(.7,-5.73,2.18,.71,'ceffff');
        // Štyri odliatky s vlnovkou. Sú pod vodou, bez samostatnej dotykovej masky.
        for(const sx of [-1,1])for(const sy of [-1,1]){
          const x=.7+sx*43.2,y=3+sy*10.4;
          shade(x+.4,y+.6,4.87,1.77,'15534b',.64);
          dot(x,y,3.35,1.28,'225c59',0,'ced493',.36);
          dot(x,y-.47,2.58,.91,'cb913f',0,'734827',.16);
          dot(x,y-.67,1.79,.61,'affbf1',0,'fff2b1',.25)
        }
        // Rez kameňom nie je ohraničený parcelou. Všetky radiálne škáry majú vlastné skosenie.
        const border=ring(84,31.59,0,0,tau,74,27.64,0);
        path(border,grad(-82,0,82,0,'ffd881','fff5cc','ffe1a3','e9b975','c17c3d'),'8c5534',.24);
        for(let i=0;i<36;i++){
          const a=(i-.5)*tau/36,b=a+tau/36;
          const p=ring(83.94,31.5,0,a+.001,b-.001,74.13,27.7,0);
          path(p,['fff4c4','eabd75','fffbdd','ffe5a0','e6a959','fff5ba'][~~(rnd()*6)]+'83','92512696',.175);
          line([[74.4*cs(a+.004),27.92*sn(a+.004)],[83.4*cs(a+.004),31.26*sn(a+.004)]],'fff9d8bd',.311);
          arc(83.47,31.23,0,a+.004,b-.004,'ffffe9e2',.34);
          arc(75.14,28.16,0,a+.003,b-.003,'fff9d89e',.28);
          if(i%3===0){
            g.save();g.scale(1,.376);g.rotate(i*tau/36);g.translate(79,0);
            poly([[-3.63,0],[0,-4.95],[3.64,0],[0,4.95]],'955429','fff9db',.48);
            poly([[-2.81,0],[0,-3.86],[2.76,0],[0,3.86]],'2e8072','ffc051',.44);
            dot(-.17,-.21,.86,.98,'fff3b8');g.restore()
          }
        }
        g.save();g.clip(border);grain(-84,-32,168,64,4800);g.restore();
        arc(83.98,31.6,0,0,pi,'fff2c4',.56);
        if(winter){
          for(let i=0;i<80;i++){
            const a=i/80*tau;
            if(sn(3*a+1.23)<-.22)continue;
            arc(82,30.81,-.32,a,a+.045+rnd()*.09,'f6fcffdf',.73+.61*rnd())
          }
        }
      });
      // Svetlo patrí len novej maľbe. Nepridávame druhú žiaru v okolitých uliciach.
      if(lit){
        const q=document.createElement('canvas');q.width=plate.width;q.height=plate.height;
        const lamp=q.getContext('2d');lamp.scale(hd,hd);lamp.translate(-left,-top);
        squareLighting(lamp,f);ctx.save();ctx.globalCompositeOperation='source-atop';ctx.drawImage(q,0,0);ctx.restore();
        q.width=q.height=1
      }

    }else if(square===2){
function part(id,x,y,w,h,d,paint){
        seed=Array.from(id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,51719);
        tile('zapad-'+id,x,y,w,h,d,paint)
      }
      function blend(edge){
        g.globalCompositeOperation='destination-out';g.strokeStyle='#00000061';
        for(const z of [15,11,8,6,4.5,3.2,2.1,1.3,.7,.25]){g.lineWidth=z;g.stroke(edge)}
      }
      function stoneBed(){
        // Zaoblený kamenný lem má vlastnú hrúbku aj viditeľné čelo.
        shade(934,379,17,5.1,'4c251c',.66);
        const stone='M921 373 Q920 371 922 371 L938 371 Q939.6 371 940 372 L942 378 Q942.6 380 940 380 L924 380 Q922.4 380 922 378 Z';
        g.save();g.translate(0,1.25);
        path(stone,grad(922,371,941,380,'b57249','df9c66','995236','75412d'),'8b5035',.25);g.restore();
        path(stone,grad(923,372,928,381,'fff1c8','edba77','ffe6ae','dda060'),'955834',.22);
        line([[921.51,373.63],[923.43,379.46],[940.95,379.45]],'fff7d9',.33);
        poly([[922.41,372.03],[938.47,372.03],[940.35,378.45],[924.1,378.45]],grad(924,372,925,378,'492e20','77562b','654122'),'ac754b',.26);
        for(let i=0;i<6;i++)line([[924+i*3,379.99],[924+i*3,381.03]],'814427',.14);
        if(winter)line([[921.8,372.2],[923.7,379.35],[940.9,379.33]],'f8ffff',1.18)
      }
      function crown(city){
        const pal=winter?['1b3439','29474a','436261','62817d','8ca6a1','bfd4d1','edf6ef','ffffff']:
          fall?['592b24','78321d','ae451b','d3581f','e88825','fab63a','ffda63','fff0a4']:
          spring?['213b27','30592c','438031','65a036','89ba38','b7d94a','d5e970','fcf2a4']:
          city?['173126','22482a','346425','508629','7b9f24','a8b828','d0d337','fbef82']:
          ['18352b','1a492a','246033','3c7c34','689832','91b338','c0ce43','fbe07b'];
        const tone=i=>pal[Math.min(7,Math.max(0,i))];
        function spray(x,y,a,b,k){
          const q=grad(x-a*.62,y-b*.8,x+a*.23,y+b*.8,tone(k+1),tone(k),tone(k-1),tone(k-2));
          dot(x,y,a*.91,b*.89,q);
          for(let j=0;j<13;j++){
            const t=j*2*pi/13,z=.65+rnd()*.23;
            const u=Math.cos(t)*z,v=Math.sin(t)*z;
            dot(x+a*u,y+b*v,a*(.21+.14*rnd()),b*(.19+.23*rnd()),q,t*.48)
          }
          for(let j=0;j<Math.ceil(a*b*2.35);j++){
            const t=rnd()*2*pi,r=Math.sqrt(rnd())*1.04,u=r*Math.cos(t),v=r*Math.sin(t);
            const cx=x+u*a,cy=y+v*b,m=Math.round(k-.91*u-1.42*v+rnd()*1.58-1.18),sz=.33+rnd()*.63;
            const rot=rnd()*1.75+u*.71-.85;
            dot(cx,cy,sz*1.22,sz*.73,tone(m),rot);
            dot(cx-.19,cy-.28,sz*.87,sz*.43,tone(m+1),rot-.3);
            if(j%3===0)dot(cx+.36,cy-.51,sz*.58,sz*.32,tone(m+1),rot+.89);
            if(j%6===0&&v<.05)dot(cx-.44,cy-.53,.36,.15,tone(m+2),rot-.24);
            if(spring&&j%16===1&&v<.52)flower(cx,cy,.48+rnd()*.4,city?'ffe4cd':'ffafc0')
          }
          if(winter){
            for(let j=0;j<15;j++){
              const u=j/7-1,v=-Math.sqrt(1-u*u),cx=x+u*a*.89,cy=y+v*b*.78;
              const w=a*(.17+.12*rnd()),h=b*(.13+.13*rnd());
              dot(cx,cy,w,h,'a9c5d2',u*.37);dot(cx-.26,cy-.58,w,h*.85,'e4f2f7',u*.44);
              dot(cx-.39,cy-.8,w*.89,h*.63,'fffff8',u*.41)
            }
          }
        }
        // Koruna má nerovnú siluetu aj medzery medzi dolnými konármi.
        dot(.68,-33.5,13.8,11.4,tone(1));dot(-6,-31.25,8.48,8.32,tone(1));
        for(const [x,y,a,b,k] of [[-8.6,-25.1,5.63,4.72,2],[9.1,-25,6.17,4.5,1],
           [-1,-40,6.87,6.72,3],[7.28,-38.9,5.78,5,2],[-9,-37,6.28,5.73,3],
           [-14.14,-31.3,4.39,4.43,3],[13.17,-30.31,5.81,5.37,2],[3.57,-29.4,6.67,5.6,2],
           [-5.64,-30.46,6.28,5.23,3],[5.3,-36,6.27,5.24,2],[.4,-41,6.18,5.66,4],
           [-5.25,-37.72,4.3,4.51,4],[-1.3,-33.36,5.18,4.13,3],[-13.3,-27.1,4.84,3.8,4]]){
          if(city)spray(x,y,a,b,k);
          else spray(-x+.83*Math.sin(y),y+.61*Math.cos(x),a*.98,b*1.03,k)
        }
        if(city){
          spray(2.4,-45,5.86,5.98,4);spray(8.13,-40,5.75,5.57,3);
          spray(15,-31.25,5.63,5.62,2);spray(14.55,-24.3,4.24,3.8,1);
          spray(-1.34,-45.45,5.74,5.52,4);spray(-6.07,-41.28,5.9,5.21,4);
          spray(-10.31,-34.5,5.75,4.44,3);spray(5,-38.7,6.68,5.23,3);
          spray(-.67,-36.52,6.3,5.37,3);spray(-8.86,-24.76,4.15,4.03,2);
          spray(9.16,-23.32,5.65,4.31,1)
        }else{
          spray(-5.71,-33.95,6.7,5.56,3);spray(-9,-25.5,5.51,4.65,2);
          spray(4.05,-39.51,6.4,5.58,2)
        }
      }
      function wood(){
        const wood=grad(-2.2,-2,2.2,-2,'62321c','c08043','9c582b','693519','452616');
        const twig=(d,w)=>{path(d,null,'542d1a',w);g.save();g.translate(-.25,-.11);path(d,null,'bf8346',w*.42);g.restore()};
        twig('M.5 -13 Q-1 -17 -7 -22 Q-9 -24 -10.6 -30 M-5 -20 Q-5 -24 -2 -29',1.31);
        twig('M.3 -12 Q1.6 -18 9 -23 L14 -31 M6 -21 Q7 -27 4.7 -31',1.32);
        path('M-3.68 .2 C-1.11 -1.32 -2.13 -7 -1.52 -12.64 Q-2 -16 -7.52 -21.4 L-6.12 -21.83 L-1 -17.48 L-1.52 -26 L.23 -30 L1.18 -17.84 L6.31 -23.22 L7 -21 Q1.21 -16.3 1.21 -11 Q1 -2.5 3.75 -.2 L2.15 -.37 L.73 -.85 L-.1 .28 L-1.38 -.77Z',wood,'4c2b1d',.25);
        path('M-2.62 -.66 Q-.98 -1.72 -.81 -6 L-.91 -11 Q-.15 -14 -3.48 -18.39 M-.52 -17 L-.89 -21 M1 -15 L4.49 -20',null,'f6bc69',.29);
        path('M.69 -1 Q-.16 -6 .3 -8 L-.32 -11.67 M.59 -16 L.2 -20.51',null,'552b1a',.26);
        dot(.22,-7.39,.51,1.08,'60361c',-.18,'d48a4a',.17);
        for(let i=0;i<17;i++){
          const x=rnd()*2.2-1.11,y=-1.91-rnd()*11;
          path('M'+x+' '+y+'q-.14 -.6 .03 -1.12',null,i%2?'f5b77088':'411e127a',.074+rnd()*.1)
        }
        if(winter)path('M-5.7 -20 L-1 -15.24 M1.04 -16.45 L4.24 -20',null,'ebfaff',.52)
      }
      function garden(urban){
        for(let i=0;i<17;i++){
          const a=pi*(i/16),x=7*Math.cos(a)-.2,y=1.5*Math.sin(a)-.63;
          const size=(urban?1.26:1.04)*(.73+.37*rnd());
          if(Math.abs(x)<1.9)continue;
          dot(x,y,size,size*.78,grad(x,y-size,x,y+size,leaves[5],leaves[2],leaves[0]));
          for(let j=0;j<7;j++)dot(x+(rnd()-.5)*size*1.46,y-.2+rnd()*.55,size*.35,.27,leaves[1+~~(rnd()*4)],rnd()*2-1);
          if(!winter&&i%2===0)flower(x,y-size*.6,.54+rnd()*.27,flowers[(i*3+1)%5]);
          if(winter)dot(x-.23,y-.51,size,.46,'f7feff')
        }
      }
      function halo(x,y,scale){
        shade(x+10*scale,y-1.3,23*scale,5.6*scale,'402623',.53,-.075);
        for(let i=0;i<13;i++){
          const a=i/13*2*pi;shade(x+scale*(12+10*Math.cos(a)),y+scale*(-.94+2.67*Math.sin(a)),scale*(2+rnd()*3),scale*1.7,'321c23',.27)
        }
      }
            const tx=urban?635.45:633.6,ty=377.33;
      part(urban?'kamene':'korene',599,327,76,68,0,()=>{
        if(urban){
          const area=new Path2D('M600 337 L668 336 L672 368 L654 391 L608 390Z');
          g.save();g.clip(area);
          box(600,334,74,58,grad(638,348,636,390,'d78b5f','e4a77b','edb481','f7cd9e','e6aa80'));
          for(let j=0;j<15;j++)for(let i=0;i<11;i++){
            const x=600+7.61*i+(j%2)*3.81,y=334+j*4.16;
            box(x,y,7.57,4.13,['af6346','e5a377','fbe8c7','fdd9a9','bc7857','ffd6ad'][~~(rnd()*6)]+'47','87453250',.15,.42);
            line([[x+.22,y+3.83],[x+.22,y+.23],[x+7.29,y+.23]],'fff1d1b3',.21)
          }
          for(const [w,c] of [[2.34,'bc744e'],[1.82,'ffdfaf'],[.46,'fff1c8']]){
            for(const r of [20.6,14.4,6.6])
              line([[637-r,355],[637,355-.47*r],[637+r,355],[637,355+.47*r],[637-r,355]],c,w*(r<20?.53:1));
            line([[598,373],[673,373]],c,w)
          }
          for(let i=0;i<960;i++)dot(602+rnd()*68,335+rnd()*55,.06+rnd()*.23,.073,i%2?'fdf0be97':'842c213c',rnd()*.45);
          blend(area);g.restore()
        }
        halo(tx,ty,1);
        shade(tx,ty,10.6,1.95,'4b271c',.76)
      });
      if(urban)part('obruba',609,362,49,28,381,()=>{
        g.save();g.translate(tx,ty-.7);g.scale(-.95,1);g.translate(-931,-376);stoneBed();g.restore()
      });
      part('lipa',607,313,56,75,378,()=>{
        g.save();g.translate(tx,ty);
        wood();
        g.save();g.transform(urban?.944:.973,0,.006,urban?.985:1.054,0,urban?-1.35:0);
        crown(true);
        g.restore();garden(urban);g.restore()
      });
      if(joint&&!urban)part('zahony-01-02',609,361,30,30,384,()=>{
        for(const [x,y,a,b]of [[624.6,374.3,4.4,3.25],[621.9,376.5,4.86,3.22],[624.8,379.8,4.95,3.53],[628.5,381.74,3.48,2.4]]){
          shade(x+1.6,y+.94,a*1.6,b*.68,'422116',.56);
          tuft(x,y,a,b,2,true)
        }
      });

    }else if(east){
      // Pôvodná mapa obsahuje dva rôzne stromy. Verejný je na (931,376),
      // strom pri priečelí 06 mení kotvu a veľkosť s úrovňou domu.
      function part(id,x,y,w,h,d,paint){
        seed=Array.from(id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,51719);
        tile('vychod-'+id,x,y,w,h,d,paint)
      }
      function blend(edge){
        g.globalCompositeOperation='destination-out';g.strokeStyle='#00000061';
        for(const z of [15,11,8,6,4.5,3.2,2.1,1.3,.7,.25]){g.lineWidth=z;g.stroke(edge)}
      }
      function ground(){
        const x=home===1?917:home===2?913:home===5?900:908;
        const right=active.levels['07']===5?974:960;
        const area=new Path2D('M'+x+' 370 L'+(x+2)+' 346 L920 338 L950 335 L'+right+' 340 L'+right+' 387 L953 399 Q930 393 899 382 L875 373 L884 371 Z');
        g.save();g.clip(area);
        box(874,334,100,66,grad(922,338,923,395,'d99766','df9e6d','efb47d','f6cf9e','e6b07f'));
        g.save();g.translate(936,369);
        g.transform(1,.052,-.32,.56,0,0);
        const tints=['c07855','d8916a','fae3c2','fdd9a9','bc7857','ffd6ad'];
        for(let j=-13;j<=12;j++)for(let i=-11;i<10;i++){
          const x=(i+.5*(j&1))*7.75,y=j*6.8;
          box(x,y,7.74,6.76,tints[~~(rnd()*6)]+'47','8c4a352c',.15,.42);
          line([[x+.2,y+6.32],[x+.22,y+.4],[x+7.27,y+.4]],'ffffdcaa',.23)
        }
        g.restore();
        // Dve farby kameňa opakujú diagonály na pôvodnom dlaždenom poli.
        for(const [x,y]of [[949.5,351.6],[920,352.1]]){
          const diamond=(r,c,w)=>path('M'+x+' '+(y-r*.5)+'l'+r+' '+(r*.5)+'l-'+r+' '+(r*.5)+'l-'+r+' -'+(r*.5)+'Z',null,c,w);
          diamond(22.7,'a7603ea8',1.93);diamond(22.7,'ffdfb4',1.56);
          diamond(18.9,'fff0c8',.52);diamond(11,'fcddae',1.18);
          diamond(4.2,'a6573c',1.8);diamond(4.2,'ffedc2',1.36);
          dot(x,y,.93,.49,'98492f')
        }
        for(const [v,c,w] of [[368.6,'b16b4a',2.82],[368.25,'ffe3b0',2.18],[367.3,'fff5d6',.4],[370.22,'bf8357',.3]])
          line([[889,v],[977,v]],c,w);
        for(let j=0;j<1250;j++)dot(883+rnd()*85,337+rnd()*60,.04+rnd()*.19,.055+rnd()*.095,j%2?'fdf0be97':'842c213c',rnd()*.45);
        blend(area);g.restore()
      }
      function meadow(){
        const pal=winter?['edf5f2','dce5df','b0c5bf']:fall?['dfba49','ad8a27','896024']:spring?['bed757','92bc31','57902c']:['bfbd39','a0a626','63802b'];
        g.save();g.translate(932.6,376.5);g.scale(23,9.1);
        const a=g.createRadialGradient(0,0,.1,0,0,1);
        for(const [t,i,op] of [[0,0,'ff'],[.47,1,'ff'],[.63,1,'ed'],[.84,2,'63'],[1,2,'00']])a.addColorStop(t,color(pal[i]+op));
        dot(0,0,1,1,a);g.restore();
        for(let i=0;i<165;i++){
          const r=Math.sqrt(rnd()),t=rnd()*2*pi,u=932+r*Math.cos(t)*18.5,v=376+r*Math.sin(t)*6;
          dot(u,v,.15+rnd()*.56,.09+rnd()*.16,i%3?pal[2]+'64':winter?'ffffffaa':'fce46791',rnd()-.55)
        }
      }
      function stoneBed(){
        // Zaoblený kamenný lem má vlastnú hrúbku aj viditeľné čelo.
        shade(934,379,17,5.1,'4c251c',.66);
        const stone='M921 373 Q920 371 922 371 L938 371 Q939.6 371 940 372 L942 378 Q942.6 380 940 380 L924 380 Q922.4 380 922 378 Z';
        g.save();g.translate(0,1.25);
        path(stone,grad(922,371,941,380,'b57249','df9c66','995236','75412d'),'8b5035',.25);g.restore();
        path(stone,grad(923,372,928,381,'fff1c8','edba77','ffe6ae','dda060'),'955834',.22);
        line([[921.51,373.63],[923.43,379.46],[940.95,379.45]],'fff7d9',.33);
        poly([[922.41,372.03],[938.47,372.03],[940.35,378.45],[924.1,378.45]],grad(924,372,925,378,'492e20','77562b','654122'),'ac754b',.26);
        for(let i=0;i<6;i++)line([[924+i*3,379.99],[924+i*3,381.03]],'814427',.14);
        if(winter)line([[921.8,372.2],[923.7,379.35],[940.9,379.33]],'f8ffff',1.18)
      }
      function lamp(x,y,z){
        g.save();g.translate(x,y);g.scale(z,z);
        shade(1.7,-.31,5.45,.96,'3d2721',.67,-.17);
        const metal=grad(-1.3,0,1.17,0,'3d2c24','906338','c79b54','694129','302628','483431');
        const edge='37251c';
        if(night&&!maskOnly){
          g.save();g.globalCompositeOperation='screen';
          shade(0,-.8,9.6,3.75,'#ffc056',.49);shade(0,-13.1,10,9,'#ffb039',.45);g.restore()
        }
        path('M-1.6 -.2 Q-1 -1 -.88 -3 L-.5 -10.6 L.5 -10.6 L.88 -3 Q1 -1 1.6 -.2Z',metal,edge,.18);
        for(const [v,w,h]of [[-.18,1.92,.47],[-.81,1.51,.34],[-2.8,1.08,.22],[-4.31,.91,.26],[-9.94,1.07,.23],[-10.5,1.28,.22]]){
          dot(0,v,w,h,metal,0,edge,.14);line([[-w*.67,v-.12],[w*.13,v-.1]],'f6c166',.13)
        }
        const glass=night?grad(0,-14.5,0,-10.65,'#ffb453','#fffbd2','#ffcf59'):grad(-1.7,-14,1.62,-10.6,'c98a43','ffecaf','ffd175','b67937');
        poly([[-1.85,-14.19],[1.85,-14.19],[1.17,-10.61],[-1.17,-10.61]],glass,edge,.26);
        for(const i of [-1,1])line([[i*.91,-14.1],[i*.58,-10.55]],'60432a',.19);
        path('M-2.27 -14.15 Q-2 -14.74 -.87 -15.44 L-.43 -16.14 H.43 L.87 -15.44 Q2 -14.74 2.27 -14.15Z',metal,edge,.21);
        line([[-1.96,-14.31],[1.98,-14.31]],'e0a757',.17);
        dot(0,-16.31,.47,.56,metal,0,edge,.15);
        dot(-.16,-16.51,.18,.17,'ffda7c');
        if(winter)path('M-2.15 -14.53 Q-1.25 -16.15 0 -15.93 Q1 -16.13 2.1 -14.45 Q1.36 -14.68 .3 -14.75 Q-.35 -14.18 -1 -14.66Z','effaff');
        if(night&&!maskOnly)shade(0,-12.1,4.7,5.1,'#ffdc7f',.36);
        g.restore()
      }
      // Vetvy a samostatné skupiny listov. Svetlo prichádza po uhlopriečke zľava.
      function crown(city){
        const pal=winter?['1b3439','29474a','436261','62817d','8ca6a1','bfd4d1','edf6ef','ffffff']:
          fall?['592b24','78321d','ae451b','d3581f','e88825','fab63a','ffda63','fff0a4']:
          spring?['213b27','30592c','438031','65a036','89ba38','b7d94a','d5e970','fcf2a4']:
          city?['173126','22482a','346425','508629','7b9f24','a8b828','d0d337','fbef82']:
          ['18352b','1a492a','246033','3c7c34','689832','91b338','c0ce43','fbe07b'];
        const tone=i=>pal[Math.min(7,Math.max(0,i))];
        function spray(x,y,a,b,k){
          const q=grad(x-a*.62,y-b*.8,x+a*.23,y+b*.8,tone(k+1),tone(k),tone(k-1),tone(k-2));
          dot(x,y,a*.91,b*.89,q);
          for(let j=0;j<13;j++){
            const t=j*2*pi/13,z=.65+rnd()*.23;
            const u=Math.cos(t)*z,v=Math.sin(t)*z;
            dot(x+a*u,y+b*v,a*(.21+.14*rnd()),b*(.19+.23*rnd()),q,t*.48)
          }
          for(let j=0;j<Math.ceil(a*b*2.35);j++){
            const t=rnd()*2*pi,r=Math.sqrt(rnd())*1.04,u=r*Math.cos(t),v=r*Math.sin(t);
            const cx=x+u*a,cy=y+v*b,m=Math.round(k-.91*u-1.42*v+rnd()*1.58-1.18),sz=.33+rnd()*.63;
            const rot=rnd()*1.75+u*.71-.85;
            dot(cx,cy,sz*1.22,sz*.73,tone(m),rot);
            dot(cx-.19,cy-.28,sz*.87,sz*.43,tone(m+1),rot-.3);
            if(j%3===0)dot(cx+.36,cy-.51,sz*.58,sz*.32,tone(m+1),rot+.89);
            if(j%6===0&&v<.05)dot(cx-.44,cy-.53,.36,.15,tone(m+2),rot-.24);
            if(spring&&j%16===1&&v<.52)flower(cx,cy,.48+rnd()*.4,city?'ffe4cd':'ffafc0')
          }
          if(winter){
            for(let j=0;j<15;j++){
              const u=j/7-1,v=-Math.sqrt(1-u*u),cx=x+u*a*.89,cy=y+v*b*.78;
              const w=a*(.17+.12*rnd()),h=b*(.13+.13*rnd());
              dot(cx,cy,w,h,'a9c5d2',u*.37);dot(cx-.26,cy-.58,w,h*.85,'e4f2f7',u*.44);
              dot(cx-.39,cy-.8,w*.89,h*.63,'fffff8',u*.41)
            }
          }
        }
        // Koruna má nerovnú siluetu aj medzery medzi dolnými konármi.
        dot(.68,-33.5,13.8,11.4,tone(1));dot(-6,-31.25,8.48,8.32,tone(1));
        for(const [x,y,a,b,k] of [[-8.6,-25.1,5.63,4.72,2],[9.1,-25,6.17,4.5,1],
           [-1,-40,6.87,6.72,3],[7.28,-38.9,5.78,5,2],[-9,-37,6.28,5.73,3],
           [-14.14,-31.3,4.39,4.43,3],[13.17,-30.31,5.81,5.37,2],[3.57,-29.4,6.67,5.6,2],
           [-5.64,-30.46,6.28,5.23,3],[5.3,-36,6.27,5.24,2],[.4,-41,6.18,5.66,4],
           [-5.25,-37.72,4.3,4.51,4],[-1.3,-33.36,5.18,4.13,3],[-13.3,-27.1,4.84,3.8,4]]){
          if(city)spray(x,y,a,b,k);
          else spray(-x+.83*Math.sin(y),y+.61*Math.cos(x),a*.98,b*1.03,k)
        }
        if(city){
          spray(-1.34,-45.45,5.74,5.52,4);spray(-6.07,-41.28,5.9,5.21,4);
          spray(-10.31,-34.5,5.75,4.44,3);spray(5,-38.7,6.68,5.23,3);
          spray(-.67,-36.52,6.3,5.37,3);spray(-8.86,-24.76,4.15,4.03,2);
          spray(9.16,-23.32,5.65,4.31,1)
        }else{
          spray(-5.71,-33.95,6.7,5.56,3);spray(-9,-25.5,5.51,4.65,2);
          spray(4.05,-39.51,6.4,5.58,2)
        }
      }
      function wood(){
        const wood=grad(-2.2,-2,2.2,-2,'62321c','c08043','9c582b','693519','452616');
        const twig=(d,w)=>{path(d,null,'542d1a',w);g.save();g.translate(-.25,-.11);path(d,null,'bf8346',w*.42);g.restore()};
        twig('M.5 -13 Q-1 -17 -7 -22 Q-9 -24 -10.6 -30 M-5 -20 Q-5 -24 -2 -29',1.31);
        twig('M.3 -12 Q1.6 -18 9 -23 L14 -31 M6 -21 Q7 -27 4.7 -31',1.32);
        path('M-3.68 .2 C-1.11 -1.32 -2.13 -7 -1.52 -12.64 Q-2 -16 -7.52 -21.4 L-6.12 -21.83 L-1 -17.48 L-1.52 -26 L.23 -30 L1.18 -17.84 L6.31 -23.22 L7 -21 Q1.21 -16.3 1.21 -11 Q1 -2.5 3.75 -.2 L2.15 -.37 L.73 -.85 L-.1 .28 L-1.38 -.77Z',wood,'4c2b1d',.25);
        path('M-2.62 -.66 Q-.98 -1.72 -.81 -6 L-.91 -11 Q-.15 -14 -3.48 -18.39 M-.52 -17 L-.89 -21 M1 -15 L4.49 -20',null,'f6bc69',.29);
        path('M.69 -1 Q-.16 -6 .3 -8 L-.32 -11.67 M.59 -16 L.2 -20.51',null,'552b1a',.26);
        dot(.22,-7.39,.51,1.08,'60361c',-.18,'d48a4a',.17);
        for(let i=0;i<17;i++){
          const x=rnd()*2.2-1.11,y=-1.91-rnd()*11;
          path('M'+x+' '+y+'q-.14 -.6 .03 -1.12',null,i%2?'f5b77088':'411e127a',.074+rnd()*.1)
        }
        if(winter)path('M-5.7 -20 L-1 -15.24 M1.04 -16.45 L4.24 -20',null,'ebfaff',.52)
      }
      function garden(urban){
        for(let i=0;i<17;i++){
          const a=pi*(i/16),x=7*Math.cos(a)-.2,y=1.5*Math.sin(a)-.63;
          const size=(urban?1.26:1.04)*(.73+.37*rnd());
          if(Math.abs(x)<1.9)continue;
          dot(x,y,size,size*.78,grad(x,y-size,x,y+size,leaves[5],leaves[2],leaves[0]));
          for(let j=0;j<7;j++)dot(x+(rnd()-.5)*size*1.46,y-.2+rnd()*.55,size*.35,.27,leaves[1+~~(rnd()*4)],rnd()*2-1);
          if(!winter&&i%2===0)flower(x,y-size*.6,.54+rnd()*.27,flowers[(i*3+1)%5]);
          if(winter)dot(x-.23,y-.51,size,.46,'f7feff')
        }
      }
      function halo(x,y,scale){
        shade(x+10*scale,y-1.3,23*scale,5.6*scale,'402623',.53,-.075);
        for(let i=0;i<13;i++){
          const a=i/13*2*pi;shade(x+scale*(12+10*Math.cos(a)),y+scale*(-.94+2.67*Math.sin(a)),scale*(2+rnd()*3),scale*1.7,'321c23',.27)
        }
      }
      const near=home?[905.65,372.4,home===1?.51:.62,.89]:null;
      // Existujúca schránka s vlajočkou je súčasťou domu. Nepridáva nový cieľ.
      function schranka(x,y,s){
        g.save();g.translate(x,y);g.scale(s,s);
        shade(1.2,-.12,5.25,.84,'372019',.68);
        const c='6c2321',e='592a19',brass=grad(-.65,0,.8,0,'895027','ffe38a','c07c2f','683019');
        box(-.8,-6.14,1.71,6.17,grad(-.8,0,.85,0,'7e3022','f5934b','b54821','70291e'),e,.17,.23);
        box(-1.37,-.76,2.77,.84,brass,e,.21,.23);
        box(-3.37,-6,6.67,1,brass,e,.15,.23);
        path('M-3.98 -5.8 V-9.83 Q-3.72 -12.64 -1.26 -12.73 H1.97 Q4.36 -12.74 4.41 -10.21 V-5.8Z',grad(0,-12.74,0,-5.7,'ffb668','f45132','c32720','8d201b','ed4730'),c,.23);
        path('M-4.1 -5.8 V-10.07 C-4 -13.1 .47 -13.61 .68 -10.12 V-5.8Z',grad(-4,-10,1,-7,'ff7754','e53627','cb241d'),c,.22);
        box(-3.66,-10,3.8,.74,'49251e','ffb259',.14,.2);
        box(-3.18,-8.33,2.92,1.62,'fff0bc','782d17',.13,.14);
        line([[-3.14,-8.25],[-1.71,-7.38],[-.3,-8.25]],'b26c35',.14);
        g.save();
        if(home===5){g.translate(1.5,-.4);g.scale(-1,1)}
        line([[2.03,-8.23],[2.03,-14.54]],'661914',.86);
        line([[1.93,-8.52],[1.93,-14.62]],'ffd373',.45);
        path('M2 -14.67 Q3.47 -15.27 4.39 -14.64 L5.86 -14.73 L5.06 -13.6 L5.82 -12.63 Q4.95 -12.34 4.14 -12.68 Q3.24 -13 2 -12.55Z',grad(2,-14,5.8,-13.1,'ffaf33','e8431b','ef2e20','bb221a'),'861c13',.16);
        dot(2.04,-8.38,.54,.54,brass,0,'752518',.16);
        g.restore();
        if(winter)path('M-4 -11 C-3 -13.35 -2.13 -13.38 -.31 -13 L1.6 -13 L1.6 -12 Q-1 -11.92 -2 -12 Q-2.85 -11.58 -4 -11Z','f5fbff');
        g.restore()
      }
      function seat(x,y,w){
        g.save();g.translate(x,y);g.scale(w/11,1.46);
        shade(.72,-.25,8.05,1.56,'43291b',.59);
        const iron='423733',wood='70351e';
        for(const a of [-4.47,4.47]){
          box(a-.25,-6.32,.53,5.86,iron,'2f2625',.16,.19);
          line([[a,-2.16],[a-.54,-.27]],iron,.49);
          dot(a-.54,-.2,.54,.2,iron);
          dot(a,-.52,.5,.18,iron)
        }
        for(const t of [-6.19,-4.73]){
          box(-5.43,t,10.86,1.22,grad(0,t,0,t+1.2,'ffce87','c06b31','874024'),wood,.14,.18);
          line([[-5.19,t+.15],[5.16,t+.15]],winter?'ffffff':'ffe2a5',winter?.56:.19);
          for(const d of [-4.47,4.47])dot(d,t+.56,.15,.15,iron)
        }
        poly([[-5.33,-3.11],[5.33,-3.11],[4.85,-2],[-5.8,-2]],winter?'e8f4fa':'ec9a52',wood,.16);
        line([[-5.5,-2.58],[5.02,-2.58]],winter?'faffff':'aa5832',.14);
        box(-5.8,-2,10.65,.72,grad(0,-2,0,-1.28,'ce753b','81341f'),wood,.15,.1);
        for(const a of [-4.78,4.78]){
          line([[a,-4.33],[a-.59,-3.92],[a-.72,-3.48],[a-.57,-2.18]],iron,.43);
          line([[a+.03,-4.43],[a-.53,-4.08]],winter?'ffffff':'f7c373',.21)
        }
        g.restore()
      }
      function hedgeFoot(x,y,s){
        g.save();g.translate(x,y);g.scale(s,s);
        for(const [a,b,r]of [[3.5,-4,2.3],[2.34,-2.8,2.72],[4.13,-1,2.7],[.62,-1,2.3]])tuft(a,b,r,r*.89,2,true);
        g.restore()
      }
      if(home){
        const [fx,fy]=window.MESTO_DATA.objects['06'].anchor;
        part('zahradny-strom-06',814,316,37,44,355,()=>{
          shade(833.2,355.4,6.52,1.21,'492515',.76);
          g.save();g.translate(833.17,355.4);g.scale(.398+home*.005,.457+home*.012);
          wood();crown(false);g.restore()
        });
        const x=fx+10.8,y=fy+6.1,z=.72;
        if(home>=3){
          const sx=fx+24.5,sy=fy+10.4,sw=16.25;
          part('lavicka-06',871,348,38,38,Math.round(sy),()=>seat(sx,sy,sw))
        }
        if(home>1)part('kriky-06',879,341,39,41,Math.round(near[1]),()=>hedgeFoot(near[0],near[1]-.65,home===5?1.39:.93));
        part('schranka-06',862,340,36,42,Math.ceil(y),()=>schranka(x,y,z))
      }
      if(home>=4)part('lampa-06',885,340,36,43,376,()=>lamp(901.58,375,.94));
      if(extraLamp)part('lampa-namestie',944,340,32,40,368,()=>lamp(965.63,368.28,.94));
      if(near){
        const [x,y,s,t]=near;
        part('strom-06',868,303,60,78,Math.round(y+1),()=>{
          shade(x,y,9*s,1.23,'492515',.77);
          g.save();g.translate(x,y);g.scale(s,t);
          wood();
          g.save();
          if(home===2){g.translate(0,-7.2);g.scale(1,.8)}
          crown(false);g.restore();if(!paved)garden(false);g.restore();
        })
      }

      part('strom-vychod',905,314,57,76,377,()=>{
        g.save();g.translate(931.11,376.25);
        shade(0,.15,5.6,1.42,'3c2314',.89);
        wood();crown(true);if(!paved)garden(false);
        g.restore()
      });

    }else if(terrace){
      // Rozmery výkladu, prahu a terasy odčítané osobitne pre päť pôvodných kresieb.
      const level=active.levels['07'],high=level===5;
      const [x0,x1,door,span,y0,lintel,sill,a,b,front]=[
        null,[985.5,1039.6,1018.6,10.4,331.5,341.1,363.4,962.1,1058.6,369.3],
        [984.9,1038.7,1017.8,10.1,333.4,342.5,364.0,962.3,1058.8,370.1],
        [985.6,1035.8,1016.1,9.3,335.1,344.6,364.0,963.3,1056.3,370.8],
        [990.2,1032.3,1016.45,7.36,339.15,347.87,365.5,970.5,1050.5,371.8],
        [994.75,1027.9,1014.84,6.51,349.77,356.48,370.54,976.5,1044.1,374.56]
      ][level],scale=(x1-x0)/49,oak='5a3024';
      function layer(id,l,t,r,d,z,paint){
        seed=Array.from(id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,72389);
        tile('07-'+id,l,t,r-l,d-t,z,paint)
      }
      function light(x,y,w,h,opacity){
        if(!night||maskOnly)return;
        g.save();g.globalCompositeOperation='screen';shade(x,y,w,h,'#ffb355',opacity);g.restore()
      }
      function bread(x,y,r,angle,kind){
        g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);
        const glaze=grad(-.7,-1.3,1,1,'fff4ab','f9be55','d37426','99451d');
        if(kind===1){
          path('M-1.6 .8 Q-1.83 -.19 -.66 -.8 Q.19 -1.31 1.24 -.34 Q1.81 .23 1.33 .96 Q.8 .07 0 .31 Q-.86 .02 -1.6 .8Z',glaze,'7b3619',.12);
          for(let u=-1;u<=1;u++)line([[u*.7,-.81+.17*Math.abs(u)],[u*.45,.14]],'9c4a18',.14)
        }else{
          dot(0,0,kind===2?2:1.26,.9,glaze,0,'713215',.13);
          for(let i=-1;i<=1;i++)dot(.77*i-.12,-.23,.12,.43,'fff4b4',.51)
        }
        g.restore()
      }
      function windowCase(x,w){
        const y=lintel,h=sill-y,k=level>=3?3:2;
        box(x,y,w,h,grad(x,y,x+w,y+h,'542a1c','894326','713719','462518'),oak,.2,.26);
        box(x+.47,y+.34,w-.94,h*.83,grad(x,y,x,y+h,night?'#542728':'38272a',night?'#b46123':'724022',night?'#ffa72d':'955327'),'c3854a',.19,.18);
        for(let j=0;j<k;j++){
          const base=y+(j+1)*h*.82/k,r=Math.min(w/7.8,h*.27/k,1.52);
          const n=Math.max(2,Math.floor(w/(r*3.59))-(level===1?1:0));
          box(x+.65,base-1.11,w-1.3,1.39,grad(x,base-1.08,x,base+.22,'eba34e','8b4e23','673018'),oak,.09,.19);
          for(let i=0;i<n;i++){
            const cx=x+.83+(w-1.66)*(i+.5)/n;
            const t=(i+level+2*j)%3;
            bread(cx,base-r*(1.46+rnd()*.21),r*(.78+rnd()*.21),-.2+rnd()*.41,t);
            if(level>1&&t===0)bread(cx+r*.64,base-r*1.08,r*.69,.09,0)
          }
          box(x+.26,base-.25,w-.52,.81,grad(x,base-.26,x,base+.56,'ffc87a','aa622e','461e16'),'502e21',.1);
          if(level>=3)box(x+.87,base-.21,1.54,.56,'ffe5b6','864831',.07,.06);
          if(level>=4)line([[x+.35,base-.07],[x+w-.37,base-.07]],'ffda8899',.13)
        }
        g.save();g.clip(new Path2D('M'+(x+.5)+' '+(y+.6)+'h'+(w-1)+'v'+(h*.78)+'h-'+(w-1)+'Z'));
        for(let j=0;j<3;j++){
          const center=x+w*(.17+j*.48);
          poly([[center,y],[center+2,y],[center-3,y+h],[center-5,y+h]],night?'#fff5b21a':'fff8cd28')
        }
        g.restore();
        const n=Math.max(1,Math.round(w/9.3));
        for(let i=0;i<=n;i++){
          const u=x+i*w/n;
          line([[u,y],[u,y+h*.86]],'4c2b21',.78);
          line([[u-.21,y+.57],[u-.21,y+h*.82]],'cc8544',.14)
        }
        for(let i=0;i<n;i++){
          const u=x+(i+.5)*w/n;
          box(u-w/n*.41,y+h*.84+.68,w/n*.82,h*.16-.98,'753a1c','cf874b',.13,.14);
          light(u,y+h*.41,w/n*.73,h*.78,.44)
        }
        box(x-.27,y+h*.82,w+.54,.47,'ecaa60',oak,.11,.08)
      }
      function storefront(){
        const h=sill-lintel,u=door-span*.5;
        box(x0-.34,lintel-1,x1-x0+.68,h+1.45,'5c3424');
        windowCase(x0+.12,u-x0-.44);windowCase(u+span+.25,x1-u-span-.43);
        box(u,lintel-.23,span,h+.54,grad(u,lintel,u+span,lintel,'552918','bf7440','8e4a29','733823','41221c'),oak,.3);
        box(u+.42,lintel+.43,span-.84,h-.65,'633418','ffcd82',.13,.16);
        box(u+.87,lintel+1.11,span-1.74,h*.57,grad(u,lintel,u+span,sill,night?'#cc7930':'503129',night?'#ffde81':'a05f31',night?'#ea962c':'53301e'),'391e17',.27,.28);
        line([[door,lintel+1],[door,lintel+h*.57+1]],'743716',.38);
        for(const v of [.21,.42])line([[u+.74,lintel+h*v+1],[u+span-.74,lintel+h*v+1]],'64311b',.38);
        box(u+.82,sill-h*.274,span-1.64,h*.216,'8d4926','cb8240',.18,.19);
        box(u+span-1.28,sill-h*.46,.68,h*.18,'63341e','cb8542',.11,.22);
        line([[u+span-1.13,sill-h*.42],[u+span-1.13,sill-h*.33]],'ffe195',.32);
        dot(u+span-1.13,sill-h*.42,.29,.26,'ffc960',0,oak,.08);
        line([[u+1.31,lintel+1.58],[u+.98,lintel+1.92],[u+.98,sill-h*.38]],'ffe29998',.23);
        path('M'+(door-1.3)+' '+(lintel+1.25)+' l-1.2 3.13 h.7 l1.2 -3.13Z','fffede44');
        box(u-.63,sill-.38,span+1.26,.81,grad(u,sill-.4,u,sill+.43,'fff2c6','dca975','9f6135'),oak,.12,.15);
        light(door,lintel+h*.44,span*.7,h*.72,.41)
      }
      function canopy(){
        const r=x1-x0,h=lintel-y0,y=lintel-.93;
        shade((x0+x1)/2,y+.65,r*.68,3.8,'3f1e26',.57);
        const count=level<=2?7:9;
        for(let j=0;j<count;j++){
          const l=x0+.77+(r-1.54)*j/count,u=x0+.77+(r-1.54)*(j+1)/count;
          const p=x0-.74+(r+1.48)*j/count,q=x0-.74+(r+1.48)*(j+1)/count;
          const wine=j%2===0;
          poly([[l,y0],[u,y0],[q,y],[p,y]],grad(l,y0,p,y,'64152a',wine?'ab253e':'c33148',wine?'cf3a4b':'dd4957','9a2330','621425'),'711e2b',.12);
          line([[l+.14,y0+.3],[p+.14,y-.42]],'f8a47966',.13);
          const edge='M'+p+' '+y+'H'+q+'v.92 Q'+((p+q)/2)+' '+(y+2.49)+' '+p+' '+(y+.92)+'Z';
          path(edge,grad(l,y,l,y+1.53,'ae2433','b72a3c','811c31'),level>1?'ffca76':'631b1a',.12)
        }
        box(x0+.52,y0-.21,r-1.04,.55,'a05028','562619',.12,.16);
        line([[x0-.57,y-.52],[x1+.57,y-.52]],'ffd385',level>2?.26:.14);
        if(winter)path('M'+(x0+.38)+' '+(y0+.02)+' q3.5 .85 6 .3 h'+(r-8)+'l.7 -.67h-'+(r-2)+'Z','f5fbfb','ccd7e4',.09);
        if(level>=4){
          const u=(x0+x1)/2;
          dot(u,y0+h*.45,3.12,h*.3,'752235',0,'ffd384',.18);
          bread(u,y0+h*.48,1.31,0,1);
          for(const d of [-1,1])line([[u+3.46*d,y0+h*.45],[u+6.46*d,y0+h*.45]],'ffcd73',.14)
        }
      }
      function lantern(x,y,s){
        g.save();g.translate(x,y);g.scale(s,s);
        line([[0,-4],[0,-3]],'47261e',.38);dot(0,-4,.56,.58,'714624',0,'3f241c',.16);
        poly([[-1.28,-2.61],[1.28,-2.61],[.88,.69],[-.88,.69]],grad(-1,-2,1,.6,night?'#fffde3':'fff6b8',night?'#ffdb74':'ffcd5f','ce7430'),'442520',.32);
        line([[-.38,-2.57],[-.23,.59]],'5a2c22',.16);
        poly([[-1.69,-2.45],[0,-3.39],[1.69,-2.45]],'906039','472820',.25);
        dot(0,.92,.6,.36,'a16836',0,'4f2c1c',.14);light(0,-1,6.34,6.07,.68);
        g.restore()
      }
      function planter(x,y,size,pink){
        g.save();g.translate(x,y);g.scale(size,size);
        shade(1,0,6.6,1.76,'382316',.74);
        const clay=grad(-4,0,4,.5,'723b23','da8551','ffb574','b85836','703420');
        dot(0,-.54,2.81,.92,clay,0,'673829',.11);
        path('M-3.85 -5.7 H3.85 Q3.33 1.24 0 -.16 Q-3.2 .53 -3.85 -5.7',clay,'793c27',.17);
        dot(0,-4.8,4,1.08,clay,0,'884327',.22);dot(0,-5.45,4.24,1.3,'ffd295',0,'723b24',.17);
        dot(0,-5.52,3.8,.93,'4c2b1d');
        for(let i=0;i<8;i++){
          const u=Math.cos(.83*i)*3.21,v=-6.5-rnd()*2.9;
          line([[0,-5],[u,v-1.6]],'4c6628',.22);tuft(u,v,1.5+rnd(),2.33,2+i%2,false)
        }
        tuft(0,-9,3.16,3.13,3,false);
        if(!winter)for(let i=0;i<23;i++){
          const ang=rnd()*pi*2,d=Math.sqrt(rnd()),u=Math.cos(ang)*4.65*d,v=Math.sin(ang)*3.25*d-9.16;
          const c=pink?['f85a89','ff9aa1','fff4d5','f38fba']:['ffce74','fff5cc','fffada','ffbca3'];
          shade(u+.2,v+.3,1.23,.9,'43271b',.58);flower(u,v,.53+rnd()*.65,c[i%4])
        }
        g.restore()
      }
      function bagety(x,y,s){
        g.save();g.translate(x,y);g.scale(s,s);
        shade(1,0,6.48,1.08,'51241f',.82);
        dot(0,-5.7,4.43,1.34,'633624',0,'ce8434',.37);
        for(let j=level===1?1:0;j<(level<=2?6:7);j++){
          g.save();g.translate(-3+j+(j%2)*.34,-5.71+.6*(j%3));g.rotate((j-3)*.125+.04);
          const h=5.75+rnd()*3;
          box(-.87,-h,1.78,h+1,grad(-.86,-4,.86,-4,'cb601e','ffdc83','f1a441','b1511d'),'8a4218',.14,.86);
          for(let k=0;k<4;k++)dot(0,-h+1.24+k*1.41,.57,.17,k%2?'fff1af':'ffdf92',-.68);
          g.restore()
        }
        const outline='M-4.45 -5.67 Q0 -4.46 4.45 -5.67 L3.57 -.54 Q0 .68 -3.57 -.54Z';
        path(outline,grad(-4,0,4,0,'a45625','e7993c','ae5d21','763a24'),'633314',.21);
        g.save();g.clip(new Path2D(outline));
        for(let j=0;j<8;j++){
          const t=-5.85+.67*j;
          for(let i=-6;i<6;i++)dot(1.33*i+(j%2)*.67,t+.75-.047*i*i,.68,.23,'ffce76aa')
        }
        g.restore();
        path('M-4.39 -5.54 Q0 -4.25 4.39 -5.54 M-3.63 -.48 Q0 .5 3.63 -.48',null,'6b3b19',.54);
        path('M-4.39 -5.65 Q0 -4.36 4.39 -5.65 M-3.63 -.56 Q0 .42 3.63 -.56',null,'e7b262',.26);
        g.restore()
      }
      function menu(x,y,s){
        g.save();g.translate(x,y);g.transform(s,.08*s,0,s,0,0);
        shade(1,0,5.51,1.13,'38241b',.77);
        for(const u of [-2.57,2.57]){
          line([[u,-9.6],[u+2.35,-.84]],'663416',.68);
          line([[u,-9.6],[u-.56,0]],'563121',.73);line([[u-.21,-9.51],[u-.72,-.06]],'f1ac51',.25)
        }
        box(-3.3,-9.7,6.64,8.48,'b76032','562e21',.16,.24);
        box(-2.87,-9.28,5.78,7.44,'223c3e','ffc779',.12,.13);
        path('M-2 -6.9 Q-.91 -9.1 .05 -7.94 Q1.73 -8.13 2.01 -6.87 Q1.1 -6.4 .16 -6.16 Q-1 -6.28 -2 -6.9Z M-.94 -8.04 L-.57 -6.32 M.58 -7.84 L.83 -6.28',null,'fff7c0',.18);
        for(let i=0;i<3;i++)line([[-1.95,-5.13+i*.86],[i===1?1.12:1.9,-5.13+i*.86]],i===2?'ffc35c':'fffae5',.19);
        g.restore()
      }
      function sedadlo(x,y,s){
        g.save();g.translate(x,y);g.scale(s,s);
        shade(1,.08,12.41,2.43,'422118',.7);
        for(const u of [-8,8]){
          line([[u,-8.6],[u,-3.3],[u+.18,-.34]],'343134',.69);
          line([[u,-3.4],[u-.48,.08]],'513e2e',.47);
          dot(u,-.28,.79,.27,'463329')
        }
        for(const t of [-8.74,-6.8,-4.95,-3.54]){
          box(-9.68,t,19.36,t<-5?1.76:1.34,grad(0,t,0,t+1.68,'fad07a','cb7840','813f22'),'623522',.15,.18);
          for(const u of [-8,8])dot(u,t+.73,.14,.15,'553623')
        }
        for(const u of [-9.16,8.67])path('M'+u+' -3.4 q-.6 -3.95 1.4 -2.57 q.53 .52 .12 2.54',null,'494038',.35);
        g.restore()
      }
      function bicykel(x,y,s){
        // Držiak ostáva za bicyklom. Rám a kolesá sú v tesnom bočnom pohľade.
        g.save();g.translate(x,y);g.transform(s,-.022*s,0,s,0,0);
        shade(1.2,-.12,12.4,1.23,'302018',.75);
        for(const u of [-5.62,5.62]){
          wheel(u,-3.57,3.51,'252b33',true);
          g.save();g.translate(u,-3.57);
          path('M-3.62 -1.08 A3.78 3.78 0 0 1 3.01 -2.27',null,'754633',.36);
          path('M-3.54 -1.12 A3.69 3.69 0 0 1 2.92 -2.32',null,'fcd187',.16);
          g.restore()
        }
        const teal=level===3?'4f91b2':level===4?'117f88':'0097a0';
        const rear=[-5.62,-3.57],mid=[-.59,-3],post=[-2.27,-8.24],fork=[3.03,-8.16];
        line([rear,[-.65,-2.16],[-.72,-3.7],rear],'383b32',.21);
        const frame=[rear,post,mid,rear,mid,fork,post,fork,[5.62,-3.57]];
        line(frame,'3a3232',.81);line(frame,teal,.51);line(frame.map(([u,t])=>[u-.06,t-.15]),'8fe8dc',.13);
        line([post,[-2.65,-9.37]],'4f5759',.44);
        path('M-4.42 -9.46 Q-4.44 -10.16 -2.46 -9.86 L-.97 -9.56 Q-.43 -8.83 -2.43 -8.88 Q-4.37 -8.82 -4.42 -9.46Z','743919','312222',.2);
        line([[-4.02,-9.69],[-2.12,-9.56]],'edb061',.18);
        dot(-.59,-3,1.07,1.07,'464347',0,'dbb899',.18);
        line([mid,[.2,-1.62],[1.14,-1.62]],'37231c',.38);
        dot(-.59,-3,.34,.34,'e2b355');
        line([[3.09,-8.14],[2.65,-10.51],[3.72,-11.01],[4.95,-10.9]],'313034',.52);
        line([[2.91,-8.4],[2.48,-10.55],[3.78,-11.19]],'f9e6c6',.18);
        line([[4.11,-10.97],[5.41,-10.81]],'7a3822',.52);
        path('M3.55 -10.56 Q6.33 -9.21 4.3 -6.83',null,'2a3133',.13);
        if(level>=4){
          line([[-8.26,-7.76],[-3.65,-7.76],[-5.62,-3.57],[-7.93,-7.76]],'493a35',.23);
          box(-8.66,-8.05,5.32,.42,'af6838','523327',.13,.14);
          dot(-8.62,-7.79,.31,.33,'ec3826')
        }
        if(high){
          poly([[3.85,-9.44],[7.45,-9.44],[6.91,-7.15],[4.33,-7.15]],'bc7332','683520',.15);
          for(let i=0;i<5;i++)line([[4.06+i*.76,-9.29],[4.48+i*.56,-7.25]],'f8be66',.15);
          for(const v of [-9.4,-8.52,-7.65])line([[4,v],[7.13,v]],'834923',.14);
          dot(5.58,-9.42,1.97,.41,'623322',0,'edb565',.15);
          if(!winter)for(let i=0;i<8;i++)flower(4.09+rnd()*2.98,-9.59-rnd()*.77,.42,flowers[i%6])
        }
        g.restore()
      }
      function kamennaPlocha(x,y,w,h,ang){
        g.save();g.translate(x,y);g.rotate(ang);
        const area=new Path2D();area.roundRect(0,0,w,h,1.3);
        path(area,grad(0,0,0,h,'cb8f61','f7cd96','d79867'),'ad7544',.16);
        g.clip(area);
        for(let j=0;j<h/3;j++)for(let i=-1;i<w/6.6;i++){
          const u=i*6.6+(j%2)*3.3,v=j*3;
          box(u,v,6.54,2.95,['ffedbc95','eda86b78','f9c99583','e8ab765a'][~~(rnd()*4)],'aa744d66',.11,.22);
          line([[u+.14,v+2.75],[u+.14,v+.18],[u+6.32,v+.18]],'fff5ca83',.12);
          for(let k=0;k<4;k++)dot(u+rnd()*6.41,v+rnd()*2.9,.05+rnd()*.12,.07,k%2?'fdf9dd8b':'94431b47')
        }
        g.restore()
      }
      function rim(x,w){
        g.save();g.translate(x,376.65);
        shade(w*.5+1,7.81,w*.67,2.41,'573822',.76);
        box(0,.23,w,8.48,grad(0,.27,0,8.44,'87502e','b9764b','764331'),'743e25',.24,.47);
        for(let i=0;i<5;i++){
          const u=i*w/5;
          box(u+.08,1.12,w/5-.17,6.86,grad(u,1.46,u+.6,7.87,'b06b3a','e7a974','d59a68'),'743f25',.16,.21);
          box(u+.62,1.96,w/5-1.22,5.26,'d49561','ffd19a',.19,.25);
          if(i%2===1){
            const cx=u+w/10;
            poly([[cx,2.6],[cx+1.35,4.58],[cx,6.42],[cx-1.35,4.58]],'c38554','f9c990',.17);
            dot(cx,4.54,.51,.5,'ffdd9e')
          }else{
            const cx=u+w/10;dot(cx,4.52,1.84,1.81,'b77243',0,'efc289',.14);
            for(let k=0;k<6;k++)dot(cx+Math.cos(k*pi/3)*.84,4.52+Math.sin(k*pi/3)*.85,.72,.37,'ffcc8d',k*pi/3);
            dot(cx,4.54,.41,.42,'9a522e')
          }
        }
        box(-.44,7.85,w+.84,.81,'ad7143','70462a',.13,.14);
        box(-.69,-.94,w+1.26,2.26,grad(0,-.96,0,1.3,'fff5d3','efc98b','b47242'),'7e4c2b',.15,.27);
        box(-.32,-2.61,w+.54,2.96,winter?'fbfcfa':'ffe3b5','ad6b3b',.13,.49);
        box(.57,-2.52,w-1.14,1.94,'51311f',null,0,.4);
        for(let j=0;j<w/2.5;j++)tuft(1.7+j*2.39,-2.31-rnd()*.56,1.73,1.19+rnd(),2+(j%2),false);
        if(!winter)for(let i=0;i<w*.78;i++){
          const u=1.41+rnd()*(w-2.82),v=-2.25-rnd()*1.97;
          flower(u,v,.44+rnd()*.42,flowers[~~(rnd()*flowers.length)])
        }
        g.restore()
      }
      layer('chodnik',952,348,1095,396,0,()=>{
        if(high){
          kamennaPlocha(977,371.13,85.6,14.61,-.003);
          shade(1064,381.82,13.16,4.28,'42252a',.52,.04);
          for(let i=0;i<4;i++){
            const t=378+i*2.11,w=11.45+i*.89;
            box(door-w/2,t-.65,w,2.44,grad(0,t-.65,0,t+1.8,'ffe2a6','efbb7e','aa7043','845130'),'754534',.12,.22);
            line([[door-w/2+.24,t-.38],[door+w/2-.24,t-.38]],'fff8cc',.23)
          }
        }
        shade((a+b)*.5,front, (b-a)*.59,2.63,'40231a',.78);
        box(a,sill-1.05,b-a,front-sill+1.53,grad(0,front-2.11,0,front+.53,'be7d4a','9a653c','734632'),'674028',.16,1.3);
        kamennaPlocha(a-.45,sill-1.17,b-a+.86,front-sill+.17,0);
        line([[a+.41,front-1.22],[b-.51,front-1.22]],'ffe3b6',.53);
        if(!high){
          // Nízky sokel nad spoločnou dlažbou. Os vstupu sa mení s úrovňou.
          shade(door+.38,front+4.22,span*.86,1.42,'563523',.66);
          for(let i=0;i<3;i++){
            const t=front-1.24+i*1.78,w=span+1.86+i*1.1;
            box(door-w/2,t,w,2.04,grad(0,t,0,t+2.04,'fff0c6','f4d09a','c58b56','8f5632'),'86532f',.14,.24);
            line([[door-w/2+.24,t+.3],[door+w/2-.24,t+.3]],'fff6d8',.22)
          }
        }
        light(door,sill+1,14,4.6,.47)
      });
      if(high)layer('zahony',1024,328,1084,386,373,()=>{
        hedge(1047,369.57,9.23,6.88,.16,true);
        hedge(1051.32,373,6.19,3.54,-.27,true);
        // Lístie vyrastá v súvislom páse od päty steny po horné lístky.
        const ivy=[[1036.7,370],[1037.7,366],[1037.3,362.5]];
        for(const [u,v] of ivy)tuft(u,v,4.04,5,2+~~(rnd()*2),true);
        for(let i=0;i<3;i++)tuft(986.11+rnd()*1.23,362.73-i*3.68,2.77,3.8,2+~~(rnd()*2),true)
      });
      if(level===3||level===4)layer('bocne-kvety',1035,333,1079,380,361,()=>{
        shade(1057,361.61,8.43,2.86,'3d301a',.65);
        for(let i=0;i<5;i++){
          const u=1051+i*3.03;
          tuft(u,357.21+rnd()*1.25,2.75,3.18,2+i%2,true)
        }
        if(!winter)for(let i=0;i<21;i++){
          const u=1050.5+rnd()*13.84,v=349.42+rnd()*8.17;
          line([[1056+(u-1056)*.86,358.3],[u,v]],leaves[2],.18);
          flower(u,v,.71+rnd()*.68,flowers[2+i%3])
        }
      });
      layer('vyklad',975,324,1053,377,Math.round(sill),storefront);
      layer('markiza',966,321,1058,368,Math.round(sill),canopy);
      layer('svietidla',962,321,1062,368,Math.round(sill),()=>{
        // Konzoly siahajú po skutočný okraj markízy aj pri úzkej pekárni.
        const s=Math.min(1.05,scale*1.23),y=lintel+1.65,top=y-4*s;
        for(const [x,edge] of [[x0-3.77*scale,x0],[x1+3.99*scale,x1]]){
          const bracket=[[edge,top-1.42],[x,top-1.42],[x,top],[edge,top-1.42]];
          line(bracket,'4d3323',.49);line(bracket.slice(0,2),'ce924c',.19);
          lantern(x,y,s)
        }
      });
      const k=high?.84:Math.min(1.14,scale*1.036),lo=high?985.21:level===4?978.54:971.5,hi=high?1037.46:level===4?1044.05:1048.95;
      layer('ruze',953,331,1072,381,Math.round(sill+1),()=>{
        if(high)hedge(985.77,361.5,6.22,3.48,-1.47,false);
        planter(lo,sill+1.24,k*1.35,true);planter(hi,sill+1.25,k*1.31,false)
      });
      const sx=high?996.03:level===4?992.34:987.05;
      layer('bagety',968,334,1016,383,Math.round(sill+1),()=>bagety(sx,sill+1.22,k*(high?.81:.94)));
      layer('ponuka',981,343,1018,380,Math.round(sill+2),()=>menu(sx+7.1*k,sill+1.73,k*.95));
      if(level<3){
        layer('lavicka',1014,345,1064,380,366,()=>sedadlo(1038.39,sill+2.36,level===1?.96:1.04))
      }else{
        const cx=high?1025.36:level===4?1030.84:1033.75,cy=high?372.16:front-2.55,r=high?.88:level===4?1.08:1.26;
        layer('bicykel',1009,342,1061,384,Math.round(cy),()=>bicykel(cx,cy,r))
      }
      if(high)layer('murik',960,357,1088,393,385,()=>{
        rim(979.86,27.56);rim(1022.38,39.58)
      });
      else layer('nadoby',962,354,1064,392,381,()=>{
        const side=span/2+8.78;
        const base=front+(level>=3?9.66:7.88);
        planter(door-side,base,.91,true);
        if(level>1)planter(door+side,base,.91,true);
        if(level===4){
          box(970.71,383.52,16.9,2.43,grad(0,383.52,0,385.95,'e8ac72','9d5529'),'855136',.21,.17);
          hedge(978.94,383.46,7.92,4.87,.021,true);
          if(!winter)for(let i=0;i<17;i++)flower(972.1+rnd()*13.8,377.51+3.4*rnd(),.64+rnd()*.59,flowers[2+i%3])
        }
      });

    }else if(court){
      const l=active.levels,cuk=l['30']===5,obchod=l['29']===5,zahrada=l['28']===5;
      const spolocny=cuk&&obchod,slnecnik=[3,4].includes(l['30']);
      // Samostatné semená držia polohu listov pri zmene susedného domu.
      function part(id,x,y,w,h,z,paint){
        seed=Array.from(id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)>>>0,41371);
        tile('dvor-'+id,x,y,w,h,z,paint)
      }
      function travnik(x,y,w,h,ang=0){
        g.save();g.translate(x,y);g.rotate(ang);g.scale(w,h);
        const pal=winter?['f0f3e5','e4e9e3','acc7c5']:fall?['dfba49','ad8a27','866223']:spring?['bed757','88b632','5d9128']:['c1bf36','a8ad2d','698026'];
        const a=g.createRadialGradient(0,0,.1,0,0,1);
        for(const [t,i,op] of [[0,0,'ff'],[.47,1,'ff'],[.72,1,'fc'],[.92,2,'71'],[1,2,'00']])a.addColorStop(t,color(pal[i]+op));
        dot(0,0,1,1,a);
        for(let i=0;i<w*h*.5;i++){
          const r=Math.sqrt(rnd())*.97,a=rnd()*2*pi,u=Math.cos(a)*r,v=Math.sin(a)*r;
          const c=i%3?pal[2]+'55':winter?'ffffffaa':'fce46791';
          dot(u,v,(.12+1.51*rnd())/w,(.09+.29*rnd())/h,c,-.15+rnd()*.3)
        }
        g.restore()
      }
      function kamen(x,y,w,h,t){
        g.save();g.translate(x,y);g.rotate(t);
        const r=Math.min(w,h)*.32;
        shade(.8,.3,w*.71,h*.86,'47251d',.5);
        box(-w/2,-h/2+.24,w,h,'9c6443',null,0,r);
        box(-w/2,-h/2,w,h,grad(-2,-h/2,1,h/2,'ffedc5','f5cd91','e5ac71'),'b47d4a',.1,r);
        line([[-w*.44,0],[-w*.44,-h*.31],[-w*.33,-h*.39],[w*.32,-h*.39]],'fff3c9',.16);
        for(let j=0;j<w*h*.36;j++)dot((rnd()-.5)*w*.85,(rnd()-.5)*h*.7,.04+rnd()*.13,.09,j%2?'a267424d':'fff0cd99');
        g.restore()
      }
      function sad(x,y,s,v,sy=1){
        strom(x,y,s,v,sy);
        if(winter||spring||v===2)return;
        g.save();g.translate(x,y);g.scale(s,sy*s);g.translate(0,-25);g.scale(v===1?1.12:1,v===2?1.14:1);
        for(const [a,b] of [[-12,-3],[-10,2],[-7,-9],[-6,-4],[-3,5],[-3,-.6],[2,1.3],[6,-8],[9,1],[10,-3],[3,7],[-2,-10],[3,-5],[-6,6]]){
          if(s<.55&&a>0)continue;
          const u=a+rnd()*1.7-.85,t=b+rnd()*1.5-.75,r=.7+rnd()*.42;
          const red=fall||rnd()>.46;
          shade(u+.53,t+.71,r*1.41,r*1.29,'421608',.95);
          dot(u,t,r,r*.98,grad(u-.3,t-r,u+.42,t+r,'ffdf74',red?'f56325':'ffa717',red?'ba2512':'d65d07','8e2912'),0,'8c411b',.09);
          line([[u,t-r*.63],[u+.21,t-r*1.31]],'733013',.16);
          dot(u+.53,t-r*1.13,.53,.2,leaves[4],-.34);
          dot(u-r*.39,t-r*.43,r*.19,r*.26,'fffba6',.55)
        }
        g.restore()
      }
      function misa(x,y,s,hlina){
        g.save();g.translate(x,y);g.scale(s,s);
        shade(2,.3,17,5.6,'482a1d',.78);
        const cl=hlina?['ae593b','ec9664','d47049','923e2d','572f27']:['b58354','ffe1ad','ecb97a','ac724a','66432d'];
        const rim=grad(-11,0,11,.5,...cl),edge=cl[4];
        dot(0,-.8,9.3,3.54,rim,0,edge,.24);
        path('M-11.3 -6.1 Q-10.3 2 0 2.1 Q10.4 2.1 11.3 -6Z',rim,edge,.24);
        for(let j=1;j<12;j++){
          const a=j*pi/12,b=Math.cos(a);
          path('M'+(10.98*b)+' '+(-6+4*Math.sin(a))+' L'+(8.43*b)+' '+(-1.3+3.1*Math.sin(a)),null,'63371f99',.14)
        }
        dot(0,-5.43,11.62,4.52,rim,0,edge,.18);
        dot(0,-6.14,11.63,4.51,winter?'fffbed':hlina?'f6ab72':'ffe2ae',0,cl[2],.18);
        dot(0,-6.16,10.58,3.96,'552e1c',0,cl[0],.25);
        for(let j=0;j<12;j++){
          const a=j*pi/6;
          tuft(7.5*Math.cos(a),-7.8+2.42*Math.sin(a),2.3+rnd()*.73,2.4+rnd(),2,false)
        }
        for(const [u,t] of [[-6,-10],[5,-10],[-2,-12],[2,-9],[-3,-8],[.3,-7]])tuft(u,t,3.4,3.1,3);
        if(!winter)for(let i=0;i<50;i++){
          const a=rnd()*pi*2,r=Math.sqrt(rnd()),u=Math.cos(a)*r*9.39,v=-10+Math.sin(a)*r*4.52;
          const c=hlina?['ffce1f','ffad0a','fff386','fff3bb']:['ffaaba','f15e84','e73568','ffefe0'];
          shade(u+.1,v+.18,1.54,1.31,'613002',.65);
          flower(u,v,.54+rnd()*.78,c[~~(rnd()*4)]);dot(u-.11,v,.23,.22,'cd5811')
        }
        g.restore()
      }
      if(l['07']===5){
        // Dve dvojice na bokoch. V osi 07 ostáva voľný priechod
        // a dlažba pod kovom má rovnaké škáry ako celý dvor.
        for(let i=0;i<4;i++){
          const x=[979.5,990.6,1026.5,1037.6][i],y=400.42;
          part('obluk-'+i,Math.floor(x)-5,385,24,24,Math.round(y),()=>{
            g.save();g.translate(x,y);g.scale(.86,.85);
            shade(6,.3,9,1.22,'613725',.68);
            for(const a of [0,9.23]){
              dot(a,.05,1.2,.49,'413731',0,'795534',.14);
              dot(a,-.2,1.1,.38,'948174',0,'514639',.15);
              for(const b of [-.78,.78])dot(a+b,-.22,.13,.12,'ffd69a')
            }
            const arc='M0 -.31 L0 -8.13 Q0 -10.97 2.98 -10.97 H6.28 Q9.23 -10.97 9.23 -8.1 V-.32';
            path(arc,null,'282b30',1.22);path(arc,null,'61747a',.84);
            g.save();g.translate(-.25,-.22);path(arc,null,winter?'f4fbff':'c3d6c9',.23);g.restore();
            for(const a of [0,9.23]){
              box(a-.71,-1.62,1.42,1.36,grad(a-.7,0,a+.7,0,'514130','e0b667','91704b','4a4031'),'4d412e',.13,.14);
              line([[a-.66,-1.3],[a+.66,-1.3]],'f1ca7e',.17)
            }
            g.restore()
          })
        }
        part('stlpik-07',999,383,17,25,401,()=>{
          g.save();g.translate(1003,400.24);shade(1,.17,4.2,1.2);
          box(-.97,-9.6,1.94,9.6,grad(-1,0,1,0,'3a3532','777d70','3c3e3a','242935'),'313030',.2,.3);
          for(const [a,w] of [[-9.4,1.51],[-7.91,1.19],[-1.3,1.35],[-.35,1.69]])
            box(-w,a-.4,w*2,.88,grad(-w,0,w,0,'884427','ffda79','b77333','593927'),'633d27',.12,.24);
          dot(0,-10.71,1.31,1.33,grad(-1,-12,1,-9,'fff2b0','e6aa49','884222'),0,'53351d',.15);g.restore()
        })
      }else if(l['07']){
        // Zapustené záhony po stranách pokračujúcej dlažby.
        part('okraj-07',973,377,81,35,396,()=>{
          for(const [x,y] of [[993,395],[1030,395]]){
            shade(x+.61,y+.93,11.81,2.4,'513626',.67);
            box(x-10.1,y-4.1,20.2,5.1,grad(0,y-4.1,0,y+1,'f3c68c','b67b50','895332'),'875737',.18,1.2);
            box(x-10.36,y-4.24,20.72,1.18,winter?'ecfaff':'ffdda6','9a694b',.15,.28);
            for(let i=-2;i<=2;i++)tuft(x+i*3.48,y-5.22,2.84,2.61+.28*l['07'],2+(i+2)%2,true)
          }
        })
      }
      if(cuk)part('trava-30',934,405,144,99,0,()=>{
        // Vnútorná hrana zeleného pásu pod cestou pred pekárňou.
        g.save();g.beginPath();g.moveTo(958,426.7);
        g.bezierCurveTo(994,431.3,1034,434.7,1078,429.4);
        g.lineTo(1078,504);g.lineTo(934,504);g.lineTo(934,426.7);g.closePath();g.clip();
        travnik(992,452,38,31,-.26);travnik(963,475,22,12,-.15);
        travnik(1027,441,18,16,-.1);travnik(1044,464,27,17,.14);
        travnik(1022,469,18,10,.1)
        g.restore()
      });
      if(obchod)part('trava-29',1020,408,140,96,0,()=>{
        travnik(1069,457,26,21,.14);travnik(1057,476,25,11,.05);
        travnik(1085,476,20,13,.4);travnik(1111,484,28,10,.06);
        if(slnecnik)travnik(1058,469,12.4,12.7,.07);
        if(spolocny)travnik(1054,449,30,22,.35)
      });
      if(zahrada)part('trava-28',1108,416,71,81,0,()=>travnik(1143,458,28,18,-.21));
      function chodnik(x,y,n,angle){
        g.save();g.translate(x,y);g.rotate(angle);
        for(let i=0;i<n;i++)kamen(0,3.1*i,5.63,3.12,.01);
        g.restore()
      }
      if(cuk)part('vstup-30',965,457,81,39,0,()=>{
        chodnik(1005.5,468.5,l['21']?6:5,.043);
        for(let i=0;i<5;i++)kamen(982+i*5.09,472.4,5.05,2.85,.02);
        for(let i=0;i<4;i++)kamen(1011.4+i*6.23,474.6+i*.83,5.5,2.76,.08);
      });
      if(obchod)part('vstup-29',1075,465,67,41,0,()=>{
        chodnik(1108.4,478.2,7,.14);
        for(let i=0;i<7;i++)kamen(1092.7+i*5.12,482.55,5.07,3,.015)
      });
      if(zahrada)part('vstup-28',1142,452,40,52,0,()=>chodnik(1167.2,464.9,10,.024));
      if(cuk)part('zahon-30',944,392,128,73,435,()=>{
        hedge(970,447,17.4,7.4,-.79,true);
        if(spolocny){
          hedge(1027,420,12.76,8.85,-.051,false);
          hedge(1046,422,13.07,6.53,-.075,false)
        }
        hedge(1027,429,14.4,7.64,-.14,true);
        hedge(1043,426,spolocny?11.2:8.1,6.12,-.35,true);
        hedge(1023,443,11.9,6.3,-.21,true);
        if(!winter)for(let i=0;i<44;i++)flower(1018+rnd()*18,422+rnd()*6,.47+rnd()*.65,flowers[~~(rnd()*5)])
      });
      if(obchod){
        part('zahon-29',1052,395,61,65,438,()=>{
          hedge(1079.7,422.2,13.5,12.63,.43,false);hedge(1086,432.4,14.18,7.6,.1,true);
          hedge(1078,451,11.34,7.71,-.25,true)
        });
        part('ovocny-strom',1031,386,78,79,446,()=>sad(1063.62,446,1.12,1,.934))
      }
      if(zahrada){
        part('zahon-28',1110,416,63,56,455,()=>{
          hedge(1130.2,448.1,8.5,9.52,-.43,true);hedge(1137,451.1,13.26,9.6,-.41,true);
          hedge(1142,438.4,9,8.05,-.76,true)
        });
        if(obchod)part('kvety-28',1110,440,64,61,479,()=>hedge(1141.2,476.5,13.4,6.21,.07,true))
      }
      if(cuk&&obchod)part('luzne-kvety',949,410,222,93,0,()=>{
        for(const [x,y,r] of [[1037,436,3.54],[1030,468,6],[969,477,6],[1069,477,6],[1079,462,3],[1085,486,4],[1121,485,5],[1148,486,6],[1059,462,3]]){
          if(!zahrada&&x>1122)continue;
          shade(x+.4,y+.23,r*1.23,r*.68,'493317',.5);
          for(let j=0;j<68;j++){
            const a=rnd()*pi*2,d=Math.sqrt(rnd())*r;
            const u=x+d*Math.cos(a),t=y+d*.54*Math.sin(a);
            dot(u,t,.4+rnd(),.35,leaves[2+~~(rnd()*3)],rnd()*2);
            if(!winter&&j%6===0)flower(u,t,.44+rnd()*.44,flowers[~~(rnd()*6)])
          }
        }
      });
      if(obchod)part('kvety-29',1055,444,47,45,474,()=>hedge(1076,472,7.4,4.23,.09,true));
      if(cuk){
        part('kamenna-misa',1021,430,54,38,457,()=>misa(1046.27,457.3,1.024,false));
        part('kvety-30',949,435,35,42,465,()=>hedge(966.4,461.37,8.92,5.12,-.36,true));
        part('strom-zakruta',936,443,46,55,483,()=>sad(955.86,482.8,.59,0,1.095))
      }
      if(cuk||obchod){
        part('terakota',1021,445,68,49,478,()=>{
          if(slnecnik){
            misa(1064,478,.947,true)
          }else misa(1049,478,1.12,true)
        })
      }
      // Táto maska má rovnaký pôvod ako fasády a doplnky nižších úrovní.
      const fg=document.createElement('canvas');
      fg.width=width;fg.height=height;
      const ink=fg.getContext('2d',{willReadFrequently:true});ink.translate(-left,-top);
      if(decor)ink.drawImage(decor,0,0);
      for(const f of active.front){
        if(!houses.includes(f.id))continue;
        for(let y=Math.max(top,f.y);y<Math.min(top+height,f.y+f.h);y++)for(let x=Math.max(left,f.x);x<Math.min(left+width,f.x+f.w);x++){
          if(hit(f,x,y))ink.fillRect(x,y,1,1)
        }
      }
      for(const site of sites)drawSite(ink,site,night);
      const alpha=ink.getImageData(0,0,width,height).data;
      ctx.save();ctx.globalCompositeOperation='destination-out';ctx.imageSmoothingEnabled=true;
      ctx.drawImage(fg,0,0,width*hd,height*hd);ctx.restore();
      for(let y=0;y<height;y++)for(let u=0;u<width;u++)if(alpha[4*(y*width+u)+3]>127){
        for(let v=0;v<hd;v++){
          const i=hd*u+(hd*y+v)*plate.width;zmap.fill(0,i,i+hd)
        }
      }
      fg.width=fg.height=1;
      // Tieto dve koruny boli súčasťou masky fasády. Vlastný kmeň stojí pred ňou.
      if(zahrada)part('strom-28',1120,425,57,58,465,()=>{
        if(l['29']&&l['29']<5)sad(1148.16,464.18,.655,2,1.1);
        else sad(1145.73,464.73,.707,2,1.04)
      });
      if(cuk)part('strom-30',995,430,48,50,468,()=>sad(1017.04,467.75,.536,0,1.13));

    }else if(west){
      // Lokálne vrstvy L5 medzi bočným oblúkom tribúny a radom domov 26 až 28.
      // Kotvy sú v svetových súradniciach pôvodnej maľby 1672 × 941.
      function dlazba(){
        const area=new Path2D('M1119 395 Q1129 384 1136 370 L1189 349 L1221 333 L1264 328 Q1282 336 1304 332 L1303 334 Q1257 351 1245 369 Q1242 374 1238 380 C1236 403 1258 418 1308 426 L1310 441 Q1294 445 1263 437 L1233 426 Q1216 418 1179 418 Q1138 416 1119 395Z');
        g.save();g.clip(area);
        box(1110,325,204,120,grad(1175,352,1206,423,'e6a66f','f5c48d','ffd69d','e5a377'));
        g.save();g.translate(1185,383);g.transform(1,.24,-.56,.54,0,0);
        const tints=['f8c08a','fde3b0','d99369','ffe7bb','b36942','e69964'];
        for(let j=-22;j<=18;j++)for(let i=-16;i<23;i++){
          const x=(i+.5*(j&1))*6.4,y=j*5.8;
          box(x,y,6.39,5.78,tints[~~(rnd()*6)]+'4a','9a614039',.14,.42);
          line([[x+.23,y+5.23],[x+.23,y+.32],[x+5.96,y+.32]],'fff5ca88',.2)
        }
        g.restore();
        for(let j=0;j<3200;j++)dot(1118+rnd()*186,326+rnd()*116,.07+rnd()*.16,.07+rnd()*.09,j%3?'9b624435':'fff3c375');
        rosette(1216.5,383,12.6);rosette(1167,398.2,13.4);
        path('M1121 390 Q1141 412 1177 414 Q1211 415 1236 423 L1266 435 L1302 439',null,'a8674a',2.45);
        path('M1121 390 Q1141 412 1177 414 Q1211 415 1236 423 L1266 435 L1302 439',null,'ffe7b3',1.85);
        path('M1121 388 Q1141 410 1177 412 Q1211 413 1236 421 L1266 433 L1302 437',null,'fff7c9',.48);
        shade(1259,413,31,5.4,'6d3e2e',.52,.46);
        shade(1293,425,35,5.5,'583820',.56,.12);
        g.globalCompositeOperation='destination-out';g.strokeStyle='#00000061';
        for(const d of [5.1,3.8,2.2,1.3,.57]){g.lineWidth=d;g.stroke(area)}
        g.restore()
      }
      function tabula(){
        g.save();g.translate(1208.12,409.22);g.transform(.827,-.15,0,.93,0,0);
        shade(2,0,6.4,1.8,'38291c',.76);
        for(const u of [-3.6,3.6]){
          line([[u,-9.6],[u+2.6,-.7]],'623922',.81);line([[u,-10.51],[u-.44,0]],'563121',.9);
          line([[u-.14,-10.51],[u-.6,0]],'e49c4e',.22)
        }
        box(-4,-10.5,8,8.88,'cc7639','663320',.29,.34);
        box(-3.42,-9.91,6.84,7.68,'24473c','f5c27b',.18,.32);
        for(const u of [-2,0,2]){dot(u,-6.8,.93,.91,u===0?'ffbd42':'f85f46');dot(u+.47,-7.75,.58,.29,'9cc558',-.51)}
        for(const v of [-4.84,-3.93])line([[-2.23,v],[1.75,v]],'fff6ce',.21);
        g.restore()
      }
      tile('zapad-dlazba',1114,320,202,130,0,dlazba);
      tile('zapad-severny-zahon',1196,297,120,62,345,()=>{
        hedge(1233.1,338.96,19.36,5.85,-.41,true);
        hedge(1265,326.3,21.43,5.91,-.41,true);
        hedge(1254.3,340.8,9.76,6.15,-.25,true);
        hedge(1281.14,332.18,12.35,5.84,-.32,true)
      });
      tile('zapad-javor',1247,283,55,61,330,()=>strom(1269.25,330,.936,0));
      tile('zapad-brest',1212,294,57,67,346,()=>strom(1235.6,346.7,.986,1,.786));
      tile('zapad-zahon',1116,333,99,68,381,()=>{
        hedge(1151,367,21.5,6.56,-.39,false);hedge(1172.1,378.7,11.3,5.6,-.36,true);
        hedge(1137,383,10.25,5.35,-.73,false)
      });
      tile('zapad-alej-vpravo',1161,313,55,65,365,()=>strom(1184.6,365.5,.955,1));
      tile('zapad-alej-vlavo',1125,325,61,73,384,()=>strom(1151.3,384.35,1.068,2));
      tile('zapad-svetly-stanok',1194,328,66,61,372,()=>marketCart(1219.33,372.05,.906,.225,0,true));
      tile('zapad-okraj',1223,349,47,50,383,()=>{
        hedge(1246.99,373.12,12.96,5.78,-.62,false);hedge(1241.8,381.43,11.02,6.02,-.16,true)
      });
      tile('zapad-terasa-hore',1239,352,35,48,391,()=>pot(1255.39,391.03,1.052,true));
      tile('zapad-kvety',1263,388,31,24,405,()=>hedge(1279.61,404.11,9.62,3.28,.21,true));
      tile('zapad-terasa-dole',1247,364,42,50,406,()=>pot(1264.32,405.63,1.064,true));
      tile('zapad-ovocie',1162,360,76,61,405,()=>marketCart(1193.72,405.08,.84,.251,1));
      tile('zapad-tabula',1198,390,21,26,409,tabula);
      tile('zapad-pri-zakrute',1103,376,79,56,413,()=>{
        hedge(1121.33,401.8,9.6,5.37,.93,false);
        hedge(1138.61,413.66,17.4,7.61,.39,true);
        hedge(1153.82,418.4,9.35,4.62,-.13,false);
        hedge(1132.1,402.61,8.75,6.37,-.11,false)
      });
      tile('zapad-za-arkadou',1257,412,72,42,437,()=>{
        hedge(1289.54,433.43,16.1,6.51,.19,false);hedge(1306.1,438.4,11.18,6.14,.04,true);hedge(1310.83,433.9,8.19,4.29,-.15,false)
      });
      tile('zapad-za-obchodom',1202,367,86,74,401,()=>marketCart(1224.65,400.55,.86,.317,2));
      // Obrys popredia patrí do kresby. Pôvodný výber objektov ani kolízie sa nemenia.
      const fg=document.createElement('canvas'),y0=390;
      fg.width=width;fg.height=top+height-y0;
      const ink=fg.getContext('2d',{willReadFrequently:true});ink.translate(-left,-y0);
      for(const f of active.front){
        if(!houses.includes(f.id))continue;
        for(let y=f.y;y<Math.min(top+height,f.y+f.h);y++)for(let x=f.x;x<f.x+f.w;x++){
          // V plnej maľbe pôvodná dotyková maska 27 zahŕňa aj susednú pruhovanú strechu.
          if(f.id==='27'&&active.levels['27']===5&&y<428)continue;
          if(hit(f,x,y))ink.fillRect(x,y,1,1)
        }
      }
      for(const site of sites)drawSite(ink,site,night);
      const alpha=ink.getImageData(0,0,width,fg.height).data;
      ctx.save();ctx.globalCompositeOperation='destination-out';ctx.imageSmoothingEnabled=true;
      ctx.drawImage(fg,0,(y0-top)*hd,width*hd,fg.height*hd);ctx.restore();
      for(let y=y0;y<top+height;y++)for(let u=0;u<width;u++)if(alpha[4*((y-y0)*width+u)+3]>127){
        for(let v=0;v<hd;v++){
          const i=hd*u+(hd*(y-top)+v)*plate.width;zmap.fill(0,i,i+hd)
        }
      }
      fg.width=fg.height=1;

    }else{
    tile('dlazba',1315,405,274,83,0,plaza);
    // Kamenný okraj pod schodmi – spoločná plocha terénu, bez prekážok pre chodca.
    tile('lem-predpolia',1308,395,280,50,0,()=>{
      const runs=[
        [[1317.64,425.76],[1337.6,427.64],[1370.05,428.53],[1395.67,428.51]],
        [[1395.67,428.51],[1446.51,428.41],[1527.88,422.39],[1553.57,405.86]],
        [[1553.57,405.86],[1557.31,407.83],[1562.21,411.78],[1568.08,415.03]]
      ];
      const curve=(run,t,h=0)=>{
        const u=1-t,w=[u*u*u,3*t*u*u,3*u*t*t,t*t*t];
        return [0,1].map(i=>w.reduce((v,k,j)=>v+run[j][i]*k,i?h:0))
      };
      for(const [j,run] of runs.entries()){
        const pts=(h,n=32)=>Array.from({length:n+1},(_,i)=>curve(run,i/n,h));
        const first=pts(0),last=pts(6.52);
        poly([...first,...last.reverse()],'c18052');
        const n=[12,24,3][j];
        for(let i=0;i<n;i++){
          const a=i/n,b=(i+1)/n;
          const p=(u,v)=>curve(run,a+(b-a)*u,v);
          const [x,y]=p(.5,0);
          const step=(lo,hi,c,edge,width)=>poly([p(0,lo),p(.5,lo),p(1,lo),p(1,hi),p(.5,hi),p(0,hi)],c,edge,width);
          step(.03,2.1,grad(x,y,x,y+2.35,'d69c6c','fce1be','ffe2b7'),'b9805b',.13);
          step(2.1,4.23,grad(x,y+1.91,x,y+4.66,'db9f70','b27953','a36a4c'),'955b40',.13);
          step(4.23,6.52,grad(x,y+4.24,x,y+6.53,'b87348','e1a46e','f2bd88'),'ba805a',.12);
          line([p(.03,2.03),p(.5,2.03),p(.97,2.03)],winter?'fffcf5':'fff0cc',winter?.62:.35)
        }
        line(pts(.12),'bc7f5e',.19);line(pts(4.21),'875437',.26);
      }
      // Vrch schodiska sa napája na pôvodný vstup bez predĺženia budovy.
      const slab=(i,j)=>[1351.63+88.37*i+(2*i-1)*j*4.12,422.49+j*10.86-j*Math.pow(i-.31,2)*5.5];
      for(let j=0;j<4;j++)for(let i=0;i<12;i++){
        const a=i/12,b=(i+1)/12,v=j/4,w=(j+1)/4;
        const [x,y]=slab((a+b)/2,v);
        poly([slab(a,v),slab(b,v),slab(b,w),slab(a,w)],grad(x,y,x,y+2.81,'cd976c','f6d6ab','f1c090'),'ae7852',.14);
        line([slab(a,v+.038),slab(b,v+.038)],'ffe5b6',.18)
      }
    });
    tile('tiene',1301,410,294,72,0,()=>{
      // Rozptýlený tieň každej markízy sa zmenší okolo tej istej päty ako samotný stánok.
      for(const [x,y,dx,dy,s] of [[1343.6,457.3,.4,-4.3,0],[1480.4,450.3,-.4,-3.3,-.12],[1540,437.4,0,-1.4,-.24]]){
        g.save();g.translate(x,y);g.scale(cartScale,cartScale);
        shade(dx+11,dy,32,8.34,'513636',.47,s);shade(dx+4,dy,21,5,'43271e',.56,s);
        g.restore()
      }
    });
    tile('vstup',1321,394,172,46,0,()=>{
      const face=grad(0,411,0,423,'ead1a8','f8e1c0','e8c69f','cca17a');
      poly([[1359.13,411.35],[1432.3,411.35],[1440,422.56],[1351.63,422.56]],face,'a77c5c',.19);
      const side=(t,k)=>[1359.13-7.5*t+k*(73.17+15.2*t),411.35+11.21*t];
      for(let j=0;j<=7;j++){
        const a=j/7;
        line([side(a,0),side(a,1)],'ab8063',.48);
        line([side(a,0),side(a,1)],'ffe4bf',.22)
      }
      for(const k of [.017,.26,.74,.98]){
        for(let i=0;i<4;i++){const [x,y]=side(i/3,k);line([[x,y],[x,y-2.85]],'775748',.36)}
        const pts=[side(0,k),side(1,k)].map(([x,y])=>[x,y-2.9]);
        line(pts,'8e6e50',.58);line(pts.map(([x,y])=>[x-.13,y-.03]),'ffe4b9',.23)
      }
      for(let j=0;j<7;j++){
        const x=1386.48+j*2.85;
        box(x,404.72,2.77,6.51,grad(x,405,x+2,411,night?'#fcd386':'857468',night?'#ffc974':'d19a50','77573e'),'684832',.14);
        line([[x+.15,406.4],[x+2.55,406.4]],'fce4b2',.13);
        line([[x+.55,405],[x+.55,411]],'ffd48c',.17)
      }
      line([[1386.47,404.4],[1406.45,404.4]],'9c7047',.47);
      line([[1386.47,404.21],[1406.45,404.21]],'fff1cb',.21)
    });
    {
      const prior=seed;
      function borderPot(x,y){
        shade(x+1.12,y,9.87,2.1,'592f1d',.65);
        const terracotta=grad(x-6.3,0,x+6.6,0,'99572e','ffd293','ebb16d','8b4e31');
        dot(x,y-.51,5.63,1.71,'a76342',0,'834828',.19);
        box(x-5.67,y-3.63,11.34,3.55,terracotta,'915334',.18,.74);
        dot(x,y-3.4,6.35,2.26,terracotta,0,'985134',.2);
        dot(x,y-3.54,5.55,1.8,'5b3e22',0,'ffdfaf',.33);
        for(let i=-1;i<2;i++)tuft(x+i*3.07,y-4.81+Math.abs(i)*.56,2.82,2.31,i+2,true);
      }
      tile('lem-zapad',1304,417,30,24,433,()=>borderPot(1317.18,432.76));
      tile('lem-vychod',1555,402,30,26,421,()=>borderPot(1567.92,421.05));
      seed=prior;
    }
    tile('zahony',1310,411,266,70,0,()=>{
      hedge(1329,441,14,6,-.13,false);hedge(1352.62,434.40,8.31,4.05,.08,true);hedge(1419,441,7,5,.25,true);
      hedge(1451,440,13,6,-.14,false);hedge(1507.6,432,13.7,6,-.18,true);
      hedge(1555,424,10,5,-.4,false)
    });
    tile('horna-terasa',1279,361,277,68,416,terraceFront);
    tile('obrubnik',1483,414,116,68,0,curb);
    tile('kvitnuci-strom',1550,363,52,63,413,pinkTree);
    tile('zakruta',1581,386,45,63,434,turn);
    tile('napoje',1502,391,79,64,437,()=>marketCart(1540,437.4,1.12,-.214,2));
    tile('ovocie',1444,409,78,59,450,()=>marketCart(1480.4,450.3,1.035,-.107,1));
    tile('pecivo',1306,418,80,54,457,()=>marketCart(1343.6,457.3,1.084,.034,0));
    tile('stojany',1483,426,93,45,456,()=>{
      for(const [x,y] of [[1492,461.9],[1526.4,452.3]])rack(x,y,6)
    });
    tile('bicykle',1482,426,95,47,463,()=>{
      cycle(1554,445.8,.93,'ee7040',true,1);
      cycle(1534.5,452.1,1.04,'357474',false,-1);
      cycle(1515,458.1,.94,'d5492b',true,1);
      cycle(1499,463.36,1.012,'3e8598',false,-1)
    });
    tile('lipa',1407,408,75,77,467,linden);
    tile('zabradlie',1484,415,116,65,473,rail);
    tile('kry',1347,449,91,66,484,()=>{
      hedge(1409.8,477.1,15.92,8.52,-.23,true);
      hedge(1396,481.43,7.15,5.4,.15,false);
      hedge(1371,487.31,13.48,6.15,.17,false);
      hedge(1377.6,496.3,6.02,6.1,.26,true);hedge(1388.42,494.37,11.38,6.75,.28,true);
      hedge(1396.87,498.5,6.05,4.83,-.24,false)
    });
    if(shelf)tile('svah',1374,498,154,40,516,()=>{
      hedge(1411,524.25,15.89,8.9,.26,false);
      hedge(1430,528.13,13.3,6.6,-.22,true);
      hedge(1454,521,13.57,5.71,-.25,false);
      hedge(1483,512.16,19,5.86,-.25,false);
      hedge(1503,506.04,9.8,4.42,-.22,true)
    });
    tile('kraj',1531,430,77,47,455,()=>{
      hedge(1563.28,459.7,16.75,4.29,-.36,false);
      hedge(1584.76,449.51,10.06,5.63,-.49,true)
    });
    }
    // Kresba vzniká priamo v cieľovej mierke. Žiadne ďalšie plátno pri priblížení.
    const texture=plate,sample=hd;
    let buffer,previousPose;
    const result={list,key,plate:texture,sample,mailboxHit,refs:0,
      dispose(){
        if(cache.get(key)===this)cache.delete(key);
        for(const target of [texture,buffer])if(target)target.width=target.height=1;
        previousPose=null;zmap=buffer=null;this.wind=null
      },
      bytes:()=>texture.width*texture.height*4+(zmap?.length||0)+(buffer?buffer.width*buffer.height*4:0),behind(x,y,foot){return depthAt(x,y)>foot},draw(c,v){
      if(v&&(v.left>left+width||v.right<left||v.top>top+height||v.bottom<top))return;
      c.save();c.imageSmoothingEnabled=true;c.drawImage(texture,left,top,width,height);c.restore()
    },walk(c,walker,m,state){
      const x=Math.floor(walker.x)-16,y=Math.floor(walker.y)-32;
      // Only a settled pose is reusable. The token invalidates occlusion on a new scene
      // without retaining a reference to the old scene or its other backing stores.
      // The purchased fruit tree sways independently of a stationary walker.
      // Its hit mask in vybavenie39 changes on every tick. Never reuse that overlap.
      const fruit=state.fruit39;
      const wind=fruit && walker.y<fruit.y && x+32>=fruit.x-fruit.width/2-2 &&
        x<=fruit.x+fruit.width/2+2 && y+40>=fruit.y-fruit.height-2 && y<=fruit.y+2;
      const still=!wind&&!walker.target&&!walker.walking&&walker.wave==null;
      const key=still?[state.poseToken48??=Symbol(),generation,outfit,dressed(m),!!m.kostym,
        walker.x,walker.y,walker.facing,walker.cell,walker.lift,walker.offset,walker.heading]:null;
      if(key&&previousPose&&key.every((v,i)=>v===previousPose[i])){
        c.drawImage(buffer,x,y,32,40);return
      }
      previousPose=null;
      if(!state.predpolie.list.some(({depth,box:[u,v,w,h]})=>depth>walker.y && u<x+32&&u+w>x&&v<y+40&&v+h>y)){
        pedestrian(c,walker,m,state);return
      }
      if(!buffer){buffer=document.createElement('canvas');buffer.width=32*hd;buffer.height=40*hd}
      const q=buffer.getContext('2d',{willReadFrequently:true});
      q.save();q.clearRect(0,0,buffer.width,buffer.height);
      q.scale(hd,hd);q.translate(-x,-y);pedestrian(q,walker,m,state);q.restore();
      const d=q.getImageData(0,0,buffer.width,buffer.height);
      for(let v=0;v<buffer.height;v++)for(let u=0,i=4*v*buffer.width+3;u<buffer.width;u++,i+=4){
        if(d.data[i]&&state.predpolie.behind(x+(u+.5)/hd,y+(v+.5)/hd,walker.y))d.data[i]=0
      }
      q.putImageData(d,0,0);previousPose=key;c.drawImage(buffer,x,y,32,40)
    }};
    if(arena){
      result.info=arena;
      // Výber sa rozširuje iba na skutočnú kresbu rámu reflektora. Mimo neho platí pôvodný výber.
      result.lightHit=(x,y)=>arena.heads.some(([cx,cy,w,h,foot],index)=>{
        if(Math.abs(x-cx)>w*.5||Math.abs(y-cy)>h*.5)return false;
        return lightMasks[index](x,y)&&depthAt(x,y)<=foot
      });
    }
    if(cache.size>=2){
      const first=cache.get(cache.keys().next().value);
      if(!first.refs)first.dispose();else cache.delete(first.key)
    }
    if((square===4||square===5||square===6)&&shoots.length)result.wind=foliage(texture,shoots.map(([x,y,a,b])=>[(x-left)*sample,(y-top)*sample,a*sample,b*sample]),left,top,.96,1/sample,false,windScale/sample);
    cache.set(key,result);return retain(active,result)
  }

  function prepare(active,hit,drawSite){
    const c=active.scene.getContext("2d");
    const items=active.options.items;
    if(Object.hasOwn(items,"raketa")){
      active.vybezok=pripravBreh(active);
      active.vzorkaBreh=sample=>{
        const under=c.getImageData(736,0,66,214);
        try{
          c.save();northernHeadland(c,active.night);
          if(items.raketa)drawSpaceport(c,active.night);
          return sample()
        }finally{c.restore();c.putImageData(under,736,0)}
      };
    }
    active.seaMist=paintedSeaMist(active.scene,active.night);
    active.squareDecorations={...items,winter:active.options.winter,season:MestoTovar.selectedSeason(items),moonlight:active.night};
    const south=stadionPredpolie(active);
    if(south){
      const zapad=stadionPredpolie(active,true,hit,drawSite);
      active.predpolie={...south,zapad,list:[...south.list,...zapad.list],
        draw(c,v){zapad.draw(c,v);south.draw(c,v)},
        behind(x,y,foot){return zapad.behind(x,y,foot)||south.behind(x,y,foot)}
      };
    }else active.predpolie=null;
    active.finishCourt=decor=>{
      const dvor=stadionPredpolie(active,false,hit,drawSite,true,decor);
      if(!dvor)return;
      const tribuna=active.predpolie;
      active.dvor=dvor;
      active.predpolie=tribuna?{...tribuna,list:[...dvor.list,...tribuna.list],
        draw(c,v){dvor.draw(c,v);tribuna.draw(c,v)},
        behind(x,y,foot){return dvor.behind(x,y,foot)||tribuna.behind(x,y,foot)}
      }:dvor;
      const terasa=stadionPredpolie(active,false,hit,drawSite,false,null,true);
      if(!terasa)return;
      active.terasa=terasa;
      const below=active.predpolie;
      active.predpolie={...below,list:[...below.list,...terasa.list],
        draw(c,v){below.draw(c,v);terasa.draw(c,v)},
        behind(x,y,foot){return terasa.behind(x,y,foot)||below.behind(x,y,foot)}
      };
    };
    // Doplnenie až po výpočte pôvodných trás, aj keď chýba dvor či štadión.
    const buildRest=active.finishCourt;
    active.finishCourt=decor=>{
      buildRest(decor);
      const east=stadionPredpolie(active,false,hit,drawSite,false,null,false,true);
      active.vychod=east;
      const rest=active.predpolie;
      active.predpolie=rest?{...rest,list:[...east.list,...rest.list],
        draw(c,v){east.draw(c,v);rest.draw(c,v)},
        behind(x,y,foot){return east.behind(x,y,foot)||rest.behind(x,y,foot)}
      }:east;
      for(const tree of active.trees)if(tree.item.id==='strom-vychod'){
        const points=[[924,332,4.2,3.8],[939,340,4.8,4],[943,348,3.8,3.5],[919,345,4.3,4],[929,349,3.5,3]];
        const d=east.sample;
        tree.branches=foliage(east.plate,points.map(([x,y,a,b])=>[(x-812)*d,(y-301)*d,a*d,b*d]),812,301,1.08,1/d,false,7/d);
        tree.leaf=null
      }
    };
    // Fasády, chodníky, farby aj výber objektu sú už určené základnou scénou.
    const buildEast=active.finishCourt;
    active.finishCourt=decor=>{
      buildEast(decor);
      const rest=active.predpolie;
      const pool=active.fontanaHD=stadionPredpolie(active,false,hit,drawSite,false,null,false,false,1);
      const lime=active.lipa=stadionPredpolie(active,false,hit,drawSite,false,null,false,false,2);
      active.predpolie={...rest,list:[...pool.list,...lime.list,...rest.list],
        draw(c,v){pool.draw(c,v);lime.draw(c,v);rest.draw(c,v)},
        behind(x,y,foot){return pool.behind(x,y,foot)||lime.behind(x,y,foot)||rest.behind(x,y,foot)}
      };
      for(const tree of active.trees)if(tree.item.id==='strom-zapad'){
        const points=[[630,333,4,3.8],[639,337,4.7,4.21],[623,345,4.2,3.6],[647,347,3.74,3.58],[635,349,3.8,3.33]];
        const d=lime.sample;
        tree.branches=foliage(lime.plate,points.map(([x,y,a,b])=>[(x-598)*d,(y-310)*d,a*d,b*d]),598,310,1.08,1/d,false,7/d);
        tree.leaf=null
      }
    };
    const buildSquare=active.finishCourt;
    active.finishCourt=decor=>{
      buildSquare(decor);
      const rest=active.predpolie;
      const bikes=active.bicykle=stadionPredpolie(active,false,hit,drawSite,false,null,false,false,3);
      active.predpolie={...rest,list:[...bikes.list,...rest.list],
        draw(c,v){bikes.draw(c,v);rest.draw(c,v)},
        behind(x,y,foot){return bikes.behind(x,y,foot)||rest.behind(x,y,foot)}
      };
    };
    const buildBikes=active.finishCourt;
    active.finishCourt=decor=>{
      buildBikes(decor);
      if(!active.levels['01']&&!active.levels['02'])return;
      const rest=active.predpolie;
      const entry=active.vstupy=stadionPredpolie(active,false,hit,drawSite,false,null,false,false,4);
      active.predpolie={...rest,list:[...rest.list,...entry.list],
        draw(c,v){rest.draw(c,v);entry.draw(c,v)},
        behind(x,y,foot){return entry.behind(x,y,foot)||rest.behind(x,y,foot)}
      };
      if(entry.wind)active.grove.push(entry.wind)
    };
    const buildEntries=active.finishCourt;
    active.finishCourt=(decor,pickWorld)=>{
      buildEntries(decor);
      if(!active.levels['03'])return;
      // Výrez podľa skutočnej siluety zloženého mesta vrátane stavenísk.
      // Nevychádza z hraníc parcely. Zachová všetko, čo stojí pred 03.
      const rest=active.predpolie,runs=[];
      for(let y=238;y<345;y++){
        let start=-1;
        for(let x=580;x<=716;x++){
          const id=x<716&&pickWorld(x+.5,y+.5);
          const occupied=x<716&&(id&&id!=='03'||rest.behind(x+.5,y+.5,1));
          if(occupied&&start<0)start=x;
          if(!occupied&&start>=0){runs.push([start,y,x-start]);start=-1}
        }
      }
      const art=active.atrium=stadionPredpolie(active,false,hit,drawSite,false,null,false,false,5,{runs});
      active.predpolie={...rest,list:[...art.list,...rest.list],
        draw(c,v){art.draw(c,v);rest.draw(c,v)},
        behind(x,y,foot){return rest.behind(x,y,foot)||art.behind(x,y,foot)}
      };
      if(art.wind)active.grove.push(art.wind)
    };
    const buildAtrium=active.finishCourt;
    active.finishCourt=(decor,pickWorld)=>{
      buildAtrium(decor,pickWorld);
      const rest=active.predpolie,added=active.okolie={},art=[];
      const order=new Map(active.front.map((f,i)=>[f.id,i]));
      const zones={'04':[555,184,105,82,180],'05':[650,202,99,66,200],
        '09':[779,204,107,70,200],'10':[847,182,94,69,175],
        '08':[906,239,100,92,228],STD:[1254,269,223,74,259]};
      for(const [id,box] of Object.entries(zones)){
        if(!active.levels[id]||id==='STD'&&active.levels.STD!==5)continue;
        const [u,v,w,h]=box,runs=[];
        for(let y=v;y<v+h;y++){
          let start=-1;
          for(let x=u;x<=u+w;x++){
            const px=x+.5,py=y+.5,t=x<u+w&&pickWorld(px,py);
            const above=t&&t!==id&&(!order.has(t)||order.get(t)>order.get(id));
            const occupied=x<u+w&&(above||rest.behind(px,py,1));
            if(occupied&&start<0)start=x;
            if(!occupied&&start>=0){runs.push([start,y,x-start]);start=-1}
          }
        }
        const obj=added[id]=stadionPredpolie(active,false,hit,drawSite,false,null,false,false,6,{id,box,runs});
        art.push(obj);if(obj.wind)active.grove.push(obj.wind)
      }
      if(art.length)active.predpolie={...rest,list:[...art.flatMap(o=>o.list),...rest.list],
        draw(c,v){for(const o of art)o.draw(c,v);rest.draw(c,v)},
        behind(x,y,foot){return rest.behind(x,y,foot)||art.some(o=>o.behind(x,y,foot))}
      }
    };
    const buildStreet=active.finishCourt;
    active.finishCourt=(decor,pickWorld)=>{
      buildStreet(decor,pickWorld);
      if(!active.levels.STD)return;
      const rest=active.predpolie,field=active.tribuna=stadionPredpolie(active,false,hit,drawSite,false,null,false,false,7);
      active.predpolie={...rest,list:[...field.list,...rest.list],
        draw(c,v){
          field.draw(c,v);rest.draw(c,v);
          if(field.info.level!==5||v&&(v.left>1485||v.right<1310||v.top>339||v.bottom<322))return;
          // Hlavy severných reflektorov ležia pred okrajom parkoviska.
          for(const [x,y,w,h] of field.info.heads.slice(0,2)){
            const x0=Math.floor(x-w*.5)-1,y0=Math.floor(y-h*.5)-1;
            const d=field.sample;
            c.drawImage(field.plate,(x0-1230)*d,(y0-304)*d,(w+2)*d,(339-y0)*d,x0,y0,w+2,339-y0)
          }
        },
        behind(x,y,foot){return field.behind(x,y,foot)||rest.behind(x,y,foot)}
      };
    };
    if(items.plaz)prepareBeach(active);
    if(active.night && items.noc){
      squareLighting(c,window.MESTO_DATA.parts.fontana);
      active.kandidati39=cityNightLighting(c,{...active,front:active.front.map(f=>f.obnoveny && f.svetlo?{...f,...f.svetlo}:f)});
    }
    prepareSquare(active,c);
    active.production=active.front.filter(f=>VYROBA_TOVARNI[f.id] && active.options.factoryActive?.includes(f.id))
      .map(f=>({id:f.id,x:f.x+f.w*.70,y:f.y+f.h*.76,travel:f.w*.12}));
    active.wind=active.options.winter || active.squareDecorations.season==="zima" ? .52 : 1;
    active.grove=[foliage(active.scene,westPines,0,0,2.45,1,true),foliage(active.scene,cliffGarden,0,0,1.55)];
    for(const item of active.squareItems){
      const fruit=item.id==="ovocny_strom";
      if(!fruit && item.id!=="zahon")continue;
      item.sprays=foliage(item.image,fruit?orchardSprays:flowerSprays,
        item.x-item.width/2,item.y-item.height,fruit?1.06:.68,item.width/item.image.width);
    }
    active.trees=[];
    for(const item of active.front.filter(f=>f.id==="strom-zapad" || f.id==="strom-vychod")){
      const h=Math.floor(item.h*.72),im=c.getImageData(item.x,item.y,item.w,h),leaf=document.createElement("canvas");
      leaf.width=item.w;leaf.height=h;
      for(let y=0;y<h;y++)for(let x=0;x<item.w;x++)if(!hit(item,x+item.x,y+item.y))im.data[(y*item.w+x)*4+3]=0;
      const crown=leaf.getContext("2d");crown.putImageData(im,0,0);
      if(active.squareDecorations.season==="jar"){
        crown.globalCompositeOperation="source-atop";
        for(const [u,v] of [[.32,.46],[.39,.50],[.54,.27],[.63,.32],[.70,.62],[.49,.76],[.30,.72]]){
          blossom(crown,u*leaf.width,v*h,Math.max(1,leaf.width*.034),active.night);
        }
      }
      const regions=squareSprays.map(([x,y,a,b])=>[x*leaf.width,y*h,a*leaf.width,b*h]);
      active.trees.push({item,leaf,branches:foliage(leaf,regions,item.x,item.y+item.h*.72-h,1.85,1,true)});
    }
    const level=active.levels.STD;
    if(!level)return;
    const {x,y,w,h}=window.MESTO_DATA.parts["STD/"+level+"/body"];
    active.pitch=[x+w*.5,y+h*(level===5?.405:.52)];
  }
  function clipPedestrian(c,active,x,y,width,height,below){
    const left=Math.floor(x-width),right=Math.ceil(x+width);
    const top=Math.floor(y-height-2),bottom=Math.ceil(y+below);
    const walls=[...active.facades.values()].filter(wall=>MestoChodza.behindRoof(wall,y) &&
      wall.x<right && wall.x+wall.w>left && wall.y<bottom && wall.y+wall.h>top);
    // The pedestrian can pass behind a post or walk in front of it. Match
    // both the existing facade depth test and the visible part of each lamp.
    const lamps=active.predpolie?[]:active.squareItems.filter(f=>!f.vUlici&&y<f.y && f.x+f.width/2>left && f.x-f.width/2<right && f.y-f.height<bottom);
    if(!walls.length && !lamps.length)return;
    c.beginPath();
    for(let row=top;row<bottom;row++){
      let start=left;
      for(let col=left;col<=right;col++){
        if(col===right || walls.some(wall=>active.wallHit(wall,col,row)) ||
           lamps.some(f=>insideFixture(f,col-f.x,row-f.y))){
          if(col>start)c.rect(start,row,col-start,1);
          start=col+1;
        }
      }
    }
    c.clip();
  }
  const wavingSprites=new WeakMap();
  function wavingSprite(image,phase,costume){
    let rig=wavingSprites.get(image);
    if(!rig){
      // Trace the arm on the equipped atlas tile so sleeves, gloves and wristbands stay attached.
      const shoulder=costume?[91,89]:[72,84],elbow=costume?[96,121]:[79,119];
      const edge=costume?[[100,82],[91,85],[85,93],[82,106],[83,117],[87,130],[91,143],[89,154],[89,171]]
        :[[74,76],[70,80],[69,88],[70,107],[71,113],[73,125],[77,137],[78,148],[78,169]];
      function layer(width=image.width){
        const canvas=document.createElement("canvas");canvas.width=width;canvas.height=image.height;
        return canvas.getContext("2d");
      }
      const body=layer(),arm=layer(),frame=layer(image.width+image.height*.4);
      body.drawImage(image,0,0);
      const outline=new Path2D();outline.moveTo(...edge[0]);
      for(const point of edge.slice(1))outline.lineTo(...point);
      outline.lineTo(image.width,edge.at(-1)[1]);outline.lineTo(image.width,edge[0][1]);outline.closePath();
      arm.save();arm.clip(outline);arm.drawImage(image,0,0);arm.restore();
      body.globalCompositeOperation="destination-out";body.fill(outline);
      rig={body:body.canvas,arm:arm.canvas,frame,shoulder,elbow,last:null};
      wavingSprites.set(image,rig);
    }
    const {frame,shoulder,elbow,arm,body}=rig;
    if(rig.last===phase)return frame.canvas;
    rig.last=phase;
    const rise=Math.min(1,phase/.20,(1-phase)/.23);
    const lift=rise*rise*(3-2*rise);
    const swing=Math.sin(2*Math.PI*2.25*Math.max(0,phase-.20)/.57);
    const joint=elbow[1],w=image.width,h=image.height;
    frame.clearRect(0,0,frame.canvas.width,h);
    frame.save();frame.translate(...shoulder);frame.rotate(-1.57*lift);frame.translate(-shoulder[0],-shoulder[1]);
    frame.save();frame.translate(...elbow);frame.rotate((-1.13+.30*swing)*lift);frame.translate(-elbow[0],-elbow[1]);
    frame.drawImage(arm,0,joint-3,w,h-joint+3,0,joint-3,w,h-joint+3);frame.restore();
    frame.drawImage(arm,0,0,w,joint+3,0,0,w,joint+3);frame.restore();
    frame.drawImage(body,0,0);return frame.canvas;
  }
  function pedestrianFrame(pose,items){
    const scale=MestoChodza.scaleAt(pose.y),width=95*scale;
    if(dressed(items) && pose.cell!=null)
      return {image:walkerFrame(pose.cell),width,scale:scale*2,w:120,h:137,animated:true};
    const tileImage=tile(items.kostym?13:12,items);
    const image=pose.wave==null?tileImage:wavingSprite(tileImage,pose.wave,items.kostym);
    return {image,width,scale:width/tileImage.width,w:tileImage.width,h:tileImage.height};
  }
  // V39. Kresba a výber čítajú tú istú siluetu. Lampy už zaradené do
  // ulice majú presnú masku priamo v nej. Nepridávame druhý hrubý obrys.
  const pevne39=new WeakMap();
  function vybavenie39(m){
    const zoznam=m.squareItems.filter(t=>!t.vUlici);
    for(const f of zoznam){
      if(!pevne39.has(f.image))pevne39.set(f.image,MestoPobrezie.paintedMask(f.id,0,0,f.image.getContext('2d'),104));
      f.tvar39=pevne39.get(f.image)
    }
    function zasah(x,y,foot){
      for(let j=zoznam.length-1;j>=0;j--){
        const f=zoznam[j];
        if(foot>=f.y||Math.abs(x-f.x)>f.width/2+2||y<f.y-f.height-2||y>f.y+2)continue;
        if(f.rail&&overRail(f.rail,x,y))continue;
        let dx=x-f.x,dy=y-f.y;
        if(f.id==='ovocny_strom'&&m.treeAngle!=null){
          dx-=m.treeSkew*dy;
          const co=Math.cos(m.treeAngle),si=Math.sin(m.treeAngle);
          [dx,dy]=[co*dx+si*dy,-si*dx+co*dy]
        }
        const t=f.tvar39,u=Math.floor((dx/f.width+.5)*t.width),v=Math.floor((dy/f.height+1)*t.height);
        if(u<0||v<0||u>=t.width||v>=t.height)continue;
        const bit=v*t.width+u;
        if(t.mask[bit>>3]&(1<<(bit&7)))return f
      }
      return null
    }
    m.vybavenie39=zasah;
    m.fruit39=zoznam.find(t=>t.id==='ovocny_strom');
    const prev=m.predpolie;
    if(!prev)return;
    const boxes=zoznam.map(t=>({box:[t.x-t.width/2-2,t.y-t.height-2,t.width+4,t.height+4],depth:t.y,id:'vybavenie-'+t.id}));
    m.predpolie={...prev,list:prev.list.concat(boxes),
      behind(x,y,z){return prev.behind(x,y,z)||!!zasah(x,y,z)}}
  }
  function hitPedestrian(active,pose,wx,wy,padding,object,sign){
    if(!sheet || !active?.options || !pose)return false;
    const {image,scale,w,h,animated}=pedestrianFrame(pose,active.options.items);
    const ox=pose.x+(pose.offset||0),oy=pose.y+(pose.lift||0);
    const px=(wx-ox)*pose.facing/scale+w/2,py=(wy-oy)/scale+h;
    const reach=padding/scale;
    const inside=px>=0&&px<image.width&&py>=0&&py<image.height;
    const pad=!object&&padding>0&&px>=-reach&&py>=-reach&&px<image.width+reach&&py<image.height+reach;
    if(!inside&&!pad)return false;
    function visible(x,y){
      if(overRail(active.hrana35||active.rail,x,y) || active.predpolie?.behind(x,y,pose.y) || sign?.(x,y))return false;
      if(!active.predpolie&&active.squareItems.some(f=>!f.vUlici&&pose.y<f.y&&insideFixture(f,Math.floor(x)-f.x,Math.floor(y)-f.y)))return false;
      for(const wall of active.facades.values()){
        if(MestoChodza.behindRoof(wall,pose.y) && active.wallHit(wall,x,y))return false;
      }
      return true;
    }
    // Najprv kontrola miesta pod prstom vrátane prekrytia bez vlastnej akcie.
    if(!visible(wx,wy))return false;
    const ctx=image.getContext('2d');
    if(inside&&ctx.getImageData(Math.floor(px),Math.floor(py),1,1).data[3]>64)return true;
    if(!pad)return false;
    // Rezerva patrí len skutočne viditeľnej časti tela, aj pri mávaní.
    // Nehľadať tri pevné body na osi postavy. Snímky atlasu sa recyklujú.
    const d=ctx.getImageData(0,0,image.width,image.height).data;
    const radius=reach,r2=radius*radius;
    const a=Math.max(0,Math.floor(px-radius)),b=Math.min(image.width,Math.ceil(px+radius));
    for(let j=Math.max(0,Math.floor(py-radius));j<Math.min(image.height,py+radius);j++){
      const dy=j+.5-py;
      for(let i=a;i<b;i++){
        if(d[4*(j*image.width+i)+3]<128||(i+.5-px)**2+dy*dy>r2)continue;
        const x=ox+(i+.5-w/2)*scale*pose.facing,y=oy+(j+.5-h)*scale;
        if(visible(x,y))return true
      }
    }
    return false
  }
  function pedestrian(c,pose,items,active){
    const {x,y,facing,stride,target}=pose;
    const {image,width,scale,w,h,animated}=pedestrianFrame(pose,items);
    const phase=Math.sin(stride*.50);

    c.save();
    if(active.rail && y>618){
      const mask=streetWindow(active.hrana35||active.rail,x,y);
      if(mask)c.clip(mask);
    }
    if(active.facades)clipPedestrian(c,active,x,y,Math.max(width,(image.width-w/2)*scale)+1,h*scale+1,animated?5:1);
    if(animated){
      c.translate(x+(pose.offset||0),y+(pose.lift||0));c.scale(facing*scale,scale);
      const shade=c.createRadialGradient(0,0,0,0,0,1);
      shade.addColorStop(0,active.night?"rgba(23,18,34,.49)":"rgba(67,36,19,.43)");
      shade.addColorStop(1,"rgba(67,36,19,0)");
      c.save();
      const direction=pose.heading||0;
      const stretch=pose.walking?Math.abs(Math.sin(direction)):0;
      c.rotate(pose.walking?Math.atan2(25/59*Math.cos(direction),Math.abs(Math.sin(direction))):0);
      c.scale(pose.walking?16+stretch*13:22,pose.walking?9-stretch*4.5:5.25);c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
      c.drawImage(image,-w/2,-h);c.restore();return;
    }
    c.translate(x,y);c.scale(facing*scale,scale);
    if(!target || pose.wave!=null)c.drawImage(image,-w/2,-h);
    else {
      // Paint the two trouser legs from the equipped character, hinged below the shorts.
      const hip=Math.round(h*.73),half=Math.floor(w/2),bob=-Math.abs(phase)*2.8;
      c.translate(0,bob);
      for(const side of [-1,1]){
        const left=side<0?0:half, legWidth=side<0?half:w-half;
        const pivot=left+legWidth/2-w/2;
        c.save();c.translate(pivot,hip-h);c.rotate(phase*side*.15);
        c.drawImage(image,left,hip,legWidth,h-hip,-legWidth/2,0,legWidth,h-hip);c.restore();
      }
      c.drawImage(image,0,0,w,hip+1,-w/2,-h,w,hip+1);
    }
    c.restore();
  }
  // Night stars placed strictly on clear open sky (clear of mountains, L5 skyscrapers and the moon).
  const nightStars=[
    [28,24,1.1,.9],[64,52,.9,2.1],[96,18,1.25,3.4],[118,86,.85,1.5],[148,42,1.0,4.2],
    [186,16,1.15,5.1],[224,64,.9,2.7],[256,30,1.2,.4],[298,54,.85,3.9],[338,22,1.1,1.8],
    [376,48,.95,4.7],[422,19,1.2,2.4],[466,44,.9,5.5],
    [1102,26,1.15,1.1],[1138,68,.9,3.6],[1174,18,1.25,2.2],[1208,92,.85,4.9],[1244,44,1.1,.7],
    [1278,16,1.0,3.1],[1312,74,1.2,5.3],[1346,32,.95,1.6],[1382,104,.85,4.0],[1414,24,1.15,2.8],
    [1436,84,.9,5.8],[1566,22,1.1,1.9],[1592,66,.95,4.4],[1618,34,1.2,.6],[1642,96,.85,3.3],
    [1656,18,1.0,5.0],[1580,114,.9,2.5]
  ];
  // Dve čajky. Jedna vysoko pri horách, druhá nižšie nad morským obzorom.
  const gulls=[
    {start:120,y:106,speed:26,size:4.4,phase:.08,amp:6.5},
    {start:1610,y:168,speed:30,size:4.6,phase:.63,amp:4.8}
  ];
  // Meadow zones for night fireflies and daytime breeze motes.
  const fireflies=[
    [235,512,18,10,.45,.1],[312,480,22,12,.38,1.4],[420,254,24,11,.42,2.6],
    [336,640,20,10,.50,3.8],[462,654,18,9,.46,5.0],[1210,596,24,12,.40,.9],
    [1318,554,22,11,.44,2.1],[1384,618,18,9,.52,4.3],[1164,274,20,10,.39,3.2]
  ];
  // Follow the painted lip of the beach. The eastern shelf changes with
  // reclamation; the stone quay replaces it when the port is purchased.
  const westBeach=[[424,794],[460,784],[512,771],[563,766],[628,753],[692,751],[775,752],[848,756],[918,765],[974,771]];
  const eastBeach=[[974,771],[1040,786],[1120,806],[1200,826],[1270,822],[1320,795]];
  const eastShelf=[[974,771],[1028,765],[1088,753],[1148,746],[1225,739],[1294,738]];
  // Short water-facing contours, left to right. Never draw behind a rock.
  const rockEdges=[
    [[8,785],[31,798],[56,800],[82,790]],[[65,803],[119,819],[165,812]],
    [[167,867],[215,880],[263,873]],[[211,829],[269,840],[311,832]],
    [[296,837],[324,847],[352,842]],[[341,849],[384,861],[418,858],[462,844]],
    [[481,867],[524,880],[571,872]],[[1460,767],[1496,779],[1528,774]],
    [[1494,804],[1539,823],[1574,820],[1602,806]],[[1519,735],[1569,752],[1614,743]],
    [[1571,704],[1630,733],[1666,725]],[[1545,666],[1597,683],[1666,675]]
  ];
  // Store the brushwork in map units. Vary crest shape and timing
  // independently, with no new random samples between animation frames.
  function breaker(edge,x0,x1,seed,rock){
    let state=seed+71;
    const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    const face=new Path2D(),froth=new Path2D(),spray=new Path2D(),points=[];
    const width=x1-x0,steps=Math.ceil(width/1.5);
    let j=1,ripple=0;
    for(let i=0;i<=steps;i++){
      const u=i/steps,x=x0+u*width;
      while(j<edge.length-1 && x>edge[j][0])j++;
      const [ax,ay]=edge[j-1],[bx,by]=edge[j];
      const fade=Math.sin(u*Math.PI);
      const f=(x-ax)/(bx-ax),slope=(by-ay)/(bx-ax);
      // Rounded turns at rock corners, without extending foam inland.
      const prev=edge[j-2],next=edge[j+1];
      const start=rock && prev?(by-prev[1])/(bx-prev[0]):slope;
      const end=rock && next?(next[1]-ay)/(next[0]-ax):slope;
      const curve=f*(1-f)*(bx-ax)*((1-f)*(start-slope)-f*(end-slope));
      ripple=ripple*.64+(random()-.5)*1.6;
      const bend=rock?0:1.75*Math.sin(x*.076+seed)+1.4*Math.cos(x*.033-seed);
      const y=ay+(by-ay)*f+curve+bend+ripple+.5*Math.sin(.53*x);
      const thickness=fade*(.9+random()*1.8);
      points.push([x,y,fade]);
      if(i===0)face.moveTo(x,y);
      else {
        face.lineTo(x,y);
        const [px,py]=points[i-1];
        if(random()<.57+.38*fade && fade>.08){
          froth.moveTo(px-.2,py);froth.lineTo(x+.3,y);
          froth.lineTo(x,y+thickness);froth.lineTo(px,py+thickness*.5);froth.closePath();
        }
      }
      if(random()<fade*.87){
        const r=.3+random()*.86;
        const dy=thickness+random()**2*(rock?3.5:7);
        spray.moveTo(x+r,y+dy);spray.ellipse(x,y+dy,r,r*.65,0,0,Math.PI*2);
        if(random()>.5){
          spray.moveTo(x-1,y+dy+1);spray.lineTo(x+2.7,y+dy);
          spray.lineTo(x+1.3,y+dy+1.25);spray.closePath();
        }
      }
    }
    for(let i=steps;i>=0;i--){
      const [x,y,fade]=points[i];
      face.lineTo(x,y+fade*((rock?4:8)+random()*3));
    }
    face.closePath();
    const ys=points.map(point=>point[1]);
    return {face,froth,spray,rock,x0:x0-10,x1:x1+10,y0:Math.min(...ys)-6,y1:Math.max(...ys)+56,
      center:(x0+x1)/2,shift:random(),period:rock?3.1+random()*1.8:4.7+random()*1.45,
      reach:rock?6+random()*3:21+random()*10,drift:(random()-.5)*(rock?2:6)};
  }
  const breakers=new Map();
  function waveSet(active){
    const port=active.harbour || active.growth?.land?.some(plot=>plot.id==="pristav");
    const coast=port?westBeach:active.growth?eastShelf:eastBeach;
    if(breakers.has(coast))return breakers.get(coast);
    const waves=rockEdges.map((edge,i)=>breaker(edge,edge[0][0],edge[edge.length-1][0],i,true));
    function shore(edge){
      const end=edge[edge.length-1][0];
      for(let x=edge[0][0],i=0;x<end-24;i++){
        const span=95+(i*47)%63;
        waves.push(breaker(edge,x,Math.min(x+span,end),x,false));
        x+=Math.floor(span*.52);
      }
    }
    shore(westBeach);
    if(!port)shore(coast);
    breakers.set(coast,waves);
    return waves;
  }
  function drawCoastalSurf(c,active,time,night){
    // When zoomed, skip complete crests well outside the visible map.
    const m=c.getTransform(),aligned=m.a>0 && m.d>0 && !m.b && !m.c;
    const opacity=c.globalAlpha*(night ? .57 : 1);
    for(const w of waveSet(active)){
      if(aligned && (m.e+w.x1*m.a<0 || m.e+w.x0*m.a>c.canvas.width ||
        m.f+w.y1*m.d<0 || m.f+w.y0*m.d>c.canvas.height))continue;
      const p=(time/w.period+w.shift)%1;
      // The leading edge slows in the shallows. Small flecks lag behind
      // as the water draws back and the crest disappears.
      const rise=Math.max(0,1-p/.73),fall=Math.max(0,(p-.73)/.27);
      const y=1.6+w.reach*(rise**1.55+.25*fall*fall);
      const wash=Math.sin(p*Math.PI),strength=opacity*wash*(w.rock ? .83 : 1);
      const dx=w.drift*wash;
      // Let the wave break at one end first, then spread along shore.
      const skew=.037*wash*Math.sin(w.shift*17+p*3.2);
      c.save();
      c.transform(1,skew,0,1,dx,y-skew*w.center);
      c.fillStyle=night?"#65c6e7":"#62e3da";
      c.globalAlpha=strength*.27;c.fill(w.face);
      c.fillStyle=night?"#d1edff":"#fffef2";
      c.globalAlpha=strength*.95;c.fill(w.froth);
      const trail=wash*(w.rock?1.4:3.1);
      c.translate(-dx*.65,trail);
      c.globalAlpha=strength*(.41+.48*p);c.fill(w.spray);
      c.restore();
    }
  }
  // Tapered strokes and smaller neighbouring glints follow two overlapping
  // surface ripples. Keep them out of the harbour and the exposed rocks.
  function drawWaterShimmer(c,active,time,night,visible){
    // Bounds include motion, satellite flecks, glow and filtering.
    if(!visible(-20,775,1700,965)&&!visible(1040,130,1710,400)&&!visible(-20,490,105,635))return;
    c.save();
    const opacity=c.globalAlpha;
    c.globalCompositeOperation="screen";
    c.fillStyle=night?"#b9defa":"#fff5ce";
    function fleck(x,y,r,h){
      c.moveTo(x-r,y+.25);c.quadraticCurveTo(x,y-h,x+r,y-.18);
      c.quadraticCurveTo(x+.3*r,y+1.4*h,x-r,y+.25);
    }
    function glint(x,y,i,scale,power){
      if(!visible(x-26,y-26,x+26,y+26))return;
      const t=time*(1.46+i%5*.26)+i*2.39;
      const a=(.5+.5*Math.cos(t))**4*power;
      if(a<.018)return;
      x+=Math.sin(t*.51+y)*2.1*scale;
      y+=Math.sin(time*1.07+x*.08)*1.6*scale;
      const r=scale*(2.5+i%4+1.7*Math.sin(.78*t));
      c.globalAlpha=opacity*a;
      c.beginPath();fleck(x,y,r,scale*1.23);
      if(i%3)fleck(x+r*Math.sin(i),y-scale*2.3,r*.51,scale*.76);
      if(a>.23 && i%4)fleck(x+Math.cos(i)*r,y+scale*2.9,r*.65,scale*.95);
      c.fill();
    }
    for(let i=0;i<54;i++)glint(586+(i*173+29)%376,796+(i*89)%133,i,1.15,night ? .31 : .86);
    for(let i=0;i<44;i++)glint(19+(i*353)%1630,889+(i*19)%45,i+22,1.23,night ? .28 : .65);
    if(night){
      // Broken moonlight, broadening towards the viewer.
      for(let i=0;i<72;i++){
        const d=(i*41)%88;
        glint(1518+d*.14+Math.sin(i*3.71)*(8+d*.19),157+d,i,.88+d*.008,.83);
      }
      for(let i=0;i<15;i++)glint(1534+Math.sin(i*4.5)*15,271+i*1.07,i+4,1.22,.62);
      for(let i=0;i<18;i++)glint(1631+i*1.27+Math.sin(i*2.7)*10,328+i*1.94,i+11,1.25,.4);
    }else{
      // Even at L5 the skyline ends before x=1070. Keep distant flecks
      // between the horizon and the factory roofs on every island level.
      for(let i=0;i<19;i++)glint(1080+(i*211+37)%570,161+(i*17)%7,i,.75,.56);
      for(let i=0;i<15;i++)glint(1569+(i*37)%85,193+(i*29)%101,i+9,.91,.58);
      for(let i=0;i<10;i++)glint(14+(i*23)%58,515+(i*29)%85,i+1,.97,.56);
    }
    c.restore();
  }
  function hviezdy36(c,time){
    c.save();
      // Gently twinkling stars strictly in open night sky.
      for(let i=0;i<nightStars.length;i++){
        const [sx,sy,r,phase]=nightStars[i];
        const twinkle=.38+.62*Math.pow(.5+.5*Math.sin(time*(1.15+(i%5)*.28)+phase),2.2);
        c.fillStyle=`rgba(232,243,255,${(twinkle*.82).toFixed(3)})`;
        c.beginPath();c.arc(sx,sy,r*(.82+.25*twinkle),0,Math.PI*2);c.fill();
        if(r>1.12 && twinkle>.68){
          c.strokeStyle=`rgba(214,234,255,${((twinkle-.55)*.7).toFixed(3)})`;
          c.lineWidth=.55;
          c.beginPath();c.moveTo(sx-r*2.4,sy);c.lineTo(sx+r*2.4,sy);
          c.moveTo(sx,sy-r*2.4);c.lineTo(sx,sy+r*2.4);c.stroke();
        }
      }
    c.restore()
  }
  // V36. Dve krídla so samostatným pohybom pleca a letiek, pôvodná
  // dráha a frekvencia. Na hranici kĺzania je váha záberu aj jej derivácia nula.
  function let36(g,time){
    const span=1840,pos=((g.start+time*g.speed)%span+span)%span;
    const alpha=Math.max(0,Math.min(1,pos/130,(span-pos)/130));
    const u=(time*.21+g.phase)%1;
    const env=u<.44?Math.sin(u*Math.PI/.44)**2:0;
    const phase=time*6.2+g.phase*14,glide=Math.sin(time*.8+g.phase*6);
    const beat=Math.sin(phase),bank=.075*Math.sin(time*.94+g.phase*19);
    const gy=g.y+Math.sin(time*.36+g.phase*9)*g.amp+.45*glide*(1-env)-beat*env*.65;
    const lift=.12+.055*glide+env*(.53*beat+.08);
    return {x:pos-85,y:gy,alpha,lift,bank,bend:env*Math.sin(phase-.65),pitch:.045*glide+.048*env*Math.sin(phase+.3)}
  }
  const pierko36={
    telo:new Path2D('M-.42 .05 L-.58 -.085 Q-.4 -.04 -.18 -.10 Q.05 -.18 .185 -.135 C.25 -.25 .46 -.21 .465 -.075 Q.46 .04 .3 .105 C.105 .246 -.125 .19 -.30 .075 L-.526 .156 Z'),
    tien:new Path2D('M-.36 .047 Q.038 .135 .228 .046 Q.324 .012 .442 -.02 Q.354 .11 .114 .15 Q-.08 .193 -.3 .071 L-.51 .137 Z'),
    zobak:new Path2D('M.41 -.112 Q.59 -.137 .656 -.046 L.58 -.058 L.406 -.026 Z'),
    oko:new Path2D('M.374 -.113 A.026 .026 0 1 1 .322 -.113 A.026 .026 0 1 1 .374 -.113')
  };
  const perie36=[
    ['#385673','#fffdf1','#b6cedb','#e6eff1','#516881','#eda249','#192f48'],
    ['#233758','#bdd2e5','#6485a6','#9cbad3','#3d5d80','#cb945f','#172745']
  ];
  function cajka36(c,g,p,night){
    const [rim,light,shade,far,tip,bill,eye]=perie36[+night];
    c.save();c.translate(p.x,p.y);c.scale(g.size,g.size);c.rotate(p.pitch);
    c.globalAlpha*=p.alpha*(night?.83:1);
    c.lineJoin='round';c.lineCap='round';
    function wing(side){
      const later=side>0,d=later?.92:1;
      const arm=-.365-p.lift*.46+side*p.bank*.54;
      const end=-.22-p.lift+side*p.bank-p.bend*.08;
      const span=1.48-.12*Math.abs(p.lift);
      c.save();c.translate(later?.09:-.07,-.04);c.scale(side*d,1);
      c.beginPath();c.moveTo(-.11,.065);
      c.bezierCurveTo(.22,arm+.1,.51,arm-.135,.76,arm-.093);
      c.quadraticCurveTo(1.11,arm-.062,span,end);
      c.lineTo(span-.17,end-.005);c.lineTo(span-.212,end+.032);
      c.quadraticCurveTo(.87,arm+.105,.68,arm+.118);
      c.quadraticCurveTo(.42,arm+.142,.104,.11);
      c.closePath();c.fillStyle=later?far:light;c.fill();c.strokeStyle=rim;c.lineWidth=.060;c.stroke();
      c.beginPath();c.moveTo(.13,.047);c.quadraticCurveTo(.5,arm+.004,.75,arm+.037);
      c.lineTo(1.18,end*.45+arm*.55+.033);c.quadraticCurveTo(.73,arm+.075,.67,arm+.097);
      c.quadraticCurveTo(.42,arm+.12,.13,.047);c.fillStyle=shade;c.fill();
      c.beginPath();c.moveTo(1.05,arm*.7+end*.3-.053);c.quadraticCurveTo(1.23,arm*.41+end*.59-.043,span,end);
      c.lineTo(span-.18,end-.005);c.lineTo(span-.212,end+.025);
      c.lineTo(1.11,arm*.53+end*.47+.045);c.fillStyle=tip;c.fill();c.restore()
    }
    wing(1);
    const a=pierko36;
    c.lineWidth=.065;c.strokeStyle=rim;c.stroke(a.telo);c.fillStyle=light;c.fill(a.telo);
    c.fillStyle=shade;c.fill(a.tien);c.lineWidth=.028;c.stroke(a.zobak);c.fillStyle=bill;c.fill(a.zobak);
    c.fillStyle=eye;c.fill(a.oko);
    wing(-1);c.restore()
  }
  function drawSkyAtmosphere(c,time,night,visible){
    for(const g of gulls){
      const p=let36(g,time);
      if(p.alpha>.01&&visible(p.x-18,p.y-18,p.x+18,p.y+18))cajka36(c,g,p,night)
    }
  }
  function drawMeadowAtmosphere(c,time,night,visible){
    c.save();
    if(night){
      // A handful of warm fireflies drifting lazily over the meadows.
      c.globalCompositeOperation="screen";
      for(let i=0;i<fireflies.length;i++){
        const [bx,by,rx,ry,speed,phase]=fireflies[i];
        const fx=bx+Math.sin(time*speed+phase)*rx+Math.cos(time*speed*.6+i)*5;
        const fy=by+Math.cos(time*speed*.82+phase)*ry;
        if(!visible(fx-22,fy-22,fx+22,fy+22))continue;
        const pulse=Math.pow(Math.max(0,Math.sin(time*(1.1+(i%3)*.32)+phase*1.7)),2.4);
        if(pulse<=.02)continue;
        glow(c,fx,fy,6.5+3*pulse,6.5+3*pulse,"255,228,128",.34*pulse);
        oval(c,fx,fy,1.15+.35*pulse,1.15+.35*pulse,`rgba(255,248,196,${(.88*pulse).toFixed(3)})`);
      }
    }else{
      // Subtle warm sunlit breeze motes floating over the daytime meadows.
      for(let i=0;i<18;i++){
        const span=320;
        const baseX=170+((i*197)%1180);
        const baseY=235+((i*89)%415);
        const drift=((time*(9+(i%4)*2.6)+i*43)%span);
        const u=drift/span;
        const alpha=Math.sin(u*Math.PI)*(.22+(i%3)*.09);
        if(alpha<=.01)continue;
        const mx=baseX+drift-span*.5;
        if(!visible(mx-3,baseY-13,mx+3,baseY+13))continue;
        const my=baseY+Math.sin(time*(.7+(i%3)*.25)+i)*9;
        oval(c,mx,my,1.15+(i%2)*.45,1.05+(i%2)*.35,`rgba(255,250,224,${alpha.toFixed(3)})`);
      }
    }
    c.restore();
  }
  function drawNightLampGlow(c,active,time,enhanced,visible){
    c.save();
    c.globalCompositeOperation="screen";
    for(const item of active.squareItems){
      if(item.id!=="lampa" && item.id!=="noc")continue;
      const reach=item.width*4;
      if(!visible(item.x-reach,item.y-reach,item.x+reach,item.y+reach))continue;
      if(item.vUlici&&active.ulica.over(item.x,item.y-item.height*.8,item.y+.1))continue;
      const pulse=.5+.5*Math.sin(time*1.35+item.x*.07+item.y*.05);
      const scale=item.width/10;
      c.save();
      if(item.window)c.clip(item.window);
      c.translate(item.x,item.y);c.scale(scale,scale);
      if(enhanced){
        glow(c,2,-18.8,10.5+2.6*pulse,11.2+2.6*pulse,"255,204,108",.28+.24*pulse);
        glow(c,1.5,-.2,24+3.5*pulse,8.5+1.2*pulse,"255,180,74",.16+.16*pulse);
      }else{
        glow(c,2,-18.8,5.6+1.4*pulse,6.1+1.5*pulse,"255,196,104",.14+.16*pulse);
        glow(c,1.5,-.3,11.5+1.8*pulse,3.8+.6*pulse,"255,176,75",.08+.11*pulse);
      }
      c.restore();
    }
    c.restore();
  }
  function drawNightCityLights(c,active,time,visible){
    c.save();
    // Festive warm string lights spanning the square, avenue and seafront promenade.
    for(const [x1,y1,x2,y2,sag,bulbs] of active.garlands){
      if(!visible(Math.min(x1,x2)-25,Math.min(y1,y2)-25-Math.abs(sag),
         Math.max(x1,x2)+25,Math.max(y1,y2)+25+Math.abs(sag)))continue;
      drawGarland(c,x1,y1,x2,y2,sag,bulbs,time,.96);
    }
    c.globalCompositeOperation="screen";
    // Living stadium floodlight sky beams and perimeter light heads when the stadium is built.
    const stdLevel=active.levels?.STD;
    if(stdLevel){
      const std=window.MESTO_DATA.parts["STD/"+stdLevel+"/body"];
      if(std){
        const breath=.84+.16*Math.sin(time*.85);
        const heads=active.tribuna?.info.heads||[];
        for(const [sx,sy,w,h]of heads){
          if(!visible(sx-75,sy-136,sx+75,sy+22))continue;
          const dx=(sx<1396?-1:1)*(stdLevel===5?27:16);
          const beam=c.createLinearGradient(sx,sy,sx+dx,sy-128);
          beam.addColorStop(0,`rgba(255,248,214,${(.21*breath).toFixed(3)})`);
          beam.addColorStop(.45,`rgba(236,244,255,${(.08*breath).toFixed(3)})`);
          beam.addColorStop(1,"rgba(220,238,255,0)");
          c.fillStyle=beam;
          c.beginPath();c.moveTo(sx-w*.38,sy);c.lineTo(sx+w*.38,sy);
          c.lineTo(sx+dx+30,sy-128);c.lineTo(sx+dx-30,sy-128);c.closePath();c.fill();
          glow(c,sx,sy,12*breath,8*breath,"255,246,204",.48*breath);
          oval(c,sx,sy,2.1,1.6,`rgba(255,253,236,${(.92*breath).toFixed(3)})`);
        }
      }
    }
    // Harbour quay floodlights, crane beacon and warm reflections drawn over active.harbour.
    if(active.harbour || active.growth?.land?.some(plot=>plot.id==="pristav"&&plot.progress>0)){
      const hBreath=.86+.14*Math.sin(time*1.1);
      for(const [hx,hy] of [[1078,730],[1168,718],[1272,712],[1388,722]]){
        glow(c,hx,hy,40*hBreath,18*hBreath,"255,198,96",.54*hBreath);
        glow(c,hx,hy-10,12*hBreath,12*hBreath,"255,234,168",.64*hBreath);
        oval(c,hx,hy-10,1.6,1.6,"rgba(255,250,224,.92)");
        // Shimmering golden reflection cast onto the dark harbour bay water.
        const drift=Math.sin(time*1.6+hx*.05)*3;
        glow(c,hx+drift,hy+38,32,20,"255,184,78",.32*hBreath);
      }
    }
    // Gentle pulsing crown & aviation beacons on tall towers/skyscrapers.
    for(let i=0;i<(active.nightTowers?.length || 0);i++){
      const t=active.nightTowers[i];
      if(!visible(t.x-12,t.y-12,t.x+12,t.y+12))continue;
      if(t.clip39){c.save();c.clip(t.clip39)}
      const blink=.38+.62*Math.pow(.5+.5*Math.sin(time*1.8+t.phase*1.9),2);
      const color=t.phase%3===0?"255,148,112":"255,222,138";
      glow(c,t.x,t.y,8.5*blink,8.5*blink,color,.54*blink);
      oval(c,t.x,t.y,1.25,1.25,`rgba(255,244,218,${(.9*blink).toFixed(3)})`);
      if(t.clip39)c.restore();
    }
    // Warm living night city glow rising gently over the plaza, avenues and skyline.
    const skyPulse=.88+.12*Math.sin(time*.55);
    if(visible(468,215,1148,565))glow(c,808,390,340,175,"255,186,88",.15*skyPulse);
    if(visible(558,405,1058,635))glow(c,808,520,250,115,"255,180,78",.12*skyPulse);
    c.restore();
  }
  function cableProgress(time){
    // One 26 s trip, with zero speed only at each reversal.
    return .5-.5*Math.cos((time%26)*Math.PI/13);
  }
  // V54. Všetky doplnky používajú jediný čas mapy. Nepatria do
  // dotykovej masky a kreslia sa pred postavičkou aj jej cieľom.
  const petals54=[
    ['#363267','#536bd8','#a5dfff','#dcefff'],
    ['#693430','#e57a18','#ffd13f','#fff2ab'],
    ['#782e38','#cf3d52','#ff8876','#ffdbb0']
  ];
  function flight54(c,l,t){
    // Rozdielne letové dráhy nad ľavým, pravým a stredným trsom.
    // Pri klesaní k súkvetiu krídla na chvíľu spomalia.
    for(let i=0;i<Math.min(3,l-1);i++){
      const a=t*(1.12-.13*i)+i*2.1,hover=.5+.5*Math.sin(a);
      const x=(i===2?0:i===1?7.12:-7.12)+Math.sin(a*1.72+i)*(i===2?.62:1.13)+.24*Math.cos(3*a);
      const y=[-6.2,-6.5,-4.8][i]-hover*[4.6,6.3,3.8][i]+.38*Math.sin(4*a);
      const flap=.65+.35*Math.cos(19*t+i*1.6-2.6*Math.cos(a));
      const [edge,rim,inner,tip]=petals54[i];
      c.save();c.translate(x,y);c.rotate([-.35,.31,-.65][i]+.29*Math.sin(a*1.72));
      for(let d=-1;d<=1;d+=2){
        c.save();c.scale(d*flap,1);
        c.beginPath();c.moveTo(0,.14);c.bezierCurveTo(.47,-.28,1.76,-.22,1.28,.82);
        c.bezierCurveTo(.92,1.59,.18,1.23,0,.14);c.fillStyle=rim;c.fill();
        c.lineWidth=.14;c.strokeStyle=edge;c.stroke();
        c.beginPath();c.moveTo(.04,.04);c.bezierCurveTo(.14,-1.27,1.83,-2.16,1.84,-1.4);
        c.bezierCurveTo(1.86,-.38,1.08,.41,.04,.04);c.fillStyle=inner;c.fill();c.stroke();
        oval(c,1.39,-1.04,.21,.24,tip);oval(c,.83,.62,.2,.17,tip);c.restore();
      }
      oval(c,0,-.04,.19,.85,edge);oval(c,0,-.86,.24,.23,edge);
      c.beginPath();c.moveTo(-.52,-1.42);c.lineTo(0,-.89);c.lineTo(.52,-1.42);
      c.lineWidth=.11;c.strokeStyle=edge;c.stroke();c.restore();
    }
  }

  function pool54(c,t,night){
    // Súradnice hladiny a rebríka z feature(11). Odlesky, tieň a
    // dotyk lopty s vodou sú orezané vnútorným okrajom bazéna.
    const x=.08+2.35*Math.sin(t*.66)+.31*Math.sin(1.39*t);
    const y=-.15+.68*Math.sin(t*.92+.61),r=2.26;
    c.save();c.beginPath();c.roundRect(-6,-6.32,12.55,10.36,2.1);c.clip();
    for(let j=0;j<3;j++){
      const f=(t*.62+j/3)%1;
      c.beginPath();c.ellipse(x,y,1.6+f*2.15,.49+f*1.18,0,.09,Math.PI*1.92);
      c.strokeStyle=night?'#96caeb':'#f3ffff';c.globalAlpha=.78*(1-f);
      c.lineWidth=.24-.1*f;c.stroke();
    }
    c.globalAlpha=1;
    oval(c,x+.54,y,2.52,.83,night?'#1119359c':'#06496288');
    oval(c,x,y+.52,1.39,.33,night?'#9c586288':'#fb877797');
    c.translate(x,y-1.44+.14*Math.sin(t*2.6));
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=night?'#b4bada':'#fff6d8';
    c.fill();c.strokeStyle=night?'#1f263d':'#7a4c39';c.lineWidth=.17;c.stroke();c.clip();
    c.rotate(.39+.38*Math.sin(t*.89));
    for(let i=0;i<3;i++){
      c.rotate(2*Math.PI/3);c.beginPath();c.moveTo(-.18,-.34);
      c.quadraticCurveTo(-.03,-1.88,1.36,-2.38);c.lineTo(3,-.08);
      c.quadraticCurveTo(1.33,-1.12,-.18,-.34);
      c.fillStyle=night?['#a14b58','#cca266','#3966a0'][i]:['#f54a37','#ffbe1b','#2d8de2'][i];c.fill();
    }
    oval(c,-.18,-.34,.4,.4,night?'#dce4ef':'#fffbe6');
    const shade=c.createRadialGradient(-.7,-.86,.18,-.4,-.54,2.85);
    shade.addColorStop(0,'#ffffff8c');shade.addColorStop(.52,'#ffffff00');shade.addColorStop(1,'#29183791');
    c.fillStyle=shade;c.fillRect(-3,-3,6,6);c.restore();
  }

  // Papier je preložený cez hranu každej lopatky. Kolík, puzdro osi
  // a tieň ostávajú ukotvené medzi chodníkom a šmykľavkou.
  const folds54=[
    ['#fe6950','#b52f37','#ffb375'],['#ffd145','#d37624','#fff5a8'],
    ['#34c8be','#106b87','#9ef8de'],['#7399e9','#3a4b9e','#b6ddff']
  ];
  function wheel54(c,t,night,winter){
    const angle=.29+1.6*t+.7*Math.sin(1.23*t)+.18*Math.sin(t*2.75);
    c.save();c.translate(432.1,635.8);
    oval(c,1.32,.19,2.54,.56,night?'#08152a78':'#48351358');
    glow(c,3.28,-.35,3.72,1.22,'55,39,33',night?.14:.29);
    oval(c,0,0,1.09,.49,winter?(night?'#8a9dc4':'#eaf0fb'):night?'#394639':'#789839');
    c.fillStyle=night?'#362436':'#753d24';c.fillRect(-.44,-9.6,.88,9.7);
    c.fillStyle=night?'#a78366':'#ffce87';c.fillRect(-.24,-9.6,.4,9.7);
    c.translate(0,-9.35);c.scale(.89,.94);c.rotate(angle);
    c.lineJoin='round';c.lineWidth=.12;c.strokeStyle=night?'#171c35':'#693d34';
    for(const [face,back,fold] of folds54){
      c.rotate(Math.PI*.5);c.beginPath();c.moveTo(0,0);c.lineTo(-1.89,-3.69);
      c.bezierCurveTo(-.2,-3.41,2.92,-3.6,2.25,-1.83);
      c.quadraticCurveTo(1.83,-.83,0,0);const tone=c.createLinearGradient(-1.6,-3.69,1.58,-.2);
      tone.addColorStop(0,fold);tone.addColorStop(.37,face);tone.addColorStop(.76,face);tone.addColorStop(1,back);
      c.fillStyle=tone;c.fill();c.stroke();
      c.beginPath();c.moveTo(0,0);c.lineTo(-1.89,-3.69);
      c.quadraticCurveTo(1.13,-2.31,0,0);c.fillStyle=back;c.fill();
      c.beginPath();c.moveTo(-1.64,-3.42);c.quadraticCurveTo(.92,-2.13,.14,-.32);
      c.strokeStyle=fold;c.lineWidth=.14;c.stroke();c.strokeStyle=night?'#171c35':'#693d34';
      c.beginPath();c.moveTo(-1.67,-3.57);c.quadraticCurveTo(.45,-3.31,1.66,-3.02);
      c.quadraticCurveTo(.32,-2.91,-1.67,-3.57);c.fillStyle=fold;c.fill();
      if(night){c.beginPath();c.moveTo(0,0);c.lineTo(-1.89,-3.69);
        c.bezierCurveTo(-.2,-3.41,2.92,-3.6,2.25,-1.83);
        c.quadraticCurveTo(1.83,-.83,0,0);c.fillStyle='#13224f82';c.fill()}
    }
    c.rotate(-angle);oval(c,0,0,.82,.79,night?'#292345':'#914828');
    oval(c,-.06,-.07,.62,.61,night?'#aa8259':'#ffb838');
    oval(c,-.23,-.27,.26,.23,night?'#fff5b9':'#fff8dd');c.restore();
  }
  function gardens54(c,active,t,visible){
    const street=active.ulica;
    if(!street)return;
    const {garden54:g,season}=street;
    if(!g)return;
    const winter=season==='zima',night=active.night;
    if(g[14]&&visible(427,621,437,637))wheel54(c,t,night,winter);
    if(winter)return;
    if(g[11]&&visible(699,606,721,620)){
      const {x,y,s}=g[11];c.save();c.translate(x,y);c.scale(s,s);
      pool54(c,t,night);c.restore();
    }
    if(!night&&g[13]&&visible(474,605,496,620)){
      const {x,y,s,level}=g[13];c.save();c.translate(x,y);c.scale(s,s);
      flight54(c,level,t);c.restore();
    }
  }

  // Svetelný sektor mieri iba od lucerny k otvorenému moru. Rozptýlený
  // okraj mizne pred koncom kužeľa, svetlo na skle zostáva aj cez deň.
  function beacon54(c,beach,t,visible){
    const x=beach.left+112*beach.width/246,y=beach.top+30.9*beach.width/246;
    if(!visible(55,y-16,x+18,930))return;
    const sweep=Math.sin(t*.54);
    // Odraz zostáva za poslednou skalou aj pri krajnej polohe lúča.
    const dx=146+62*sweep-x,dy=890+27*sweep+3*Math.cos(t*.54)-y;
    const a=Math.atan2(dy,dx);
    c.save();c.globalCompositeOperation='screen';c.translate(x,y);
    // Viditeľná je krátka žiara pri optike, ďalej už iba stopa na
    // hladine. Nevkladáme žltý pás na svah, pláž ani predné útesy.
    c.save();c.rotate(a);
    const reach=43,light=c.createLinearGradient(0,0,reach,0);
    light.addColorStop(0,'#ffec9e9d');light.addColorStop(.22,'#ffe29456');
    light.addColorStop(.61,'#ffeec61a');light.addColorStop(1,'#ffefcc00');
    c.fillStyle=light;c.globalAlpha=.14;
    for(let j=0;j<10;j++){
      const h=3.55+j*.69;
      c.beginPath();c.moveTo(0,-1.42);c.lineTo(reach,-h);
      c.lineTo(reach,h);c.lineTo(0,1.42);c.closePath();c.fill();
    }
    c.restore();
    // Rozptyl je viazaný na voľnú vodu za skaliskami.
    glow(c,dx,dy,27,6.2,'255,199,89',.29);
    glow(c,dx,dy,14,3.8,'255,230,128',.22);
    for(let i=0;i<11;i++){
      const drift=Math.sin(t*(.94+.08*i)+i*4.2),u=dx+5.73*Math.sin(i*2.4)+drift*2.8;
      const v=dy+(i-5)*.8+.35*Math.cos(t*2+i);
      c.globalAlpha=(.38+.21*drift)*(1-Math.abs(i-5)/7);
      oval(c,u,v,3.24+2.13*Math.cos(i*4.33+t),.29,'#ffe9a4');
    }
    c.globalAlpha=1;
    glow(c,0,0,13,11,'255,197,85',.24+.07*Math.cos(t*1.08));
    glow(c,0,0,4.7,5.2,'255,241,165',.56);
    c.restore();
  }

  function draw(c,active,t,reducedMotion,walker,harbourPhase=1,harbourStep,view){
    if(!sheet)return;
    const {items:m,stages}=active.options,night=active.night;
    const time=reducedMotion ? 0 : t;
    const visible=(x0,y0,x1,y1)=>!view||x1+2>=view.left&&x0-2<=view.right&&y1+2>=view.top&&y0-2<=view.bottom;
    c.save();
    drawSkyAtmosphere(c,time,night,visible);
    drawMeadowAtmosphere(c,time,night,visible);
    active.vybezok?.draw(c,view);
    active.ulica?.draw(c,view,0,time,reducedMotion);
    if(active.detail)active.detail.draw(c,view,active.predpolie);
    else active.predpolie?.draw(c,view);
    active.ulica?.draw(c,view,1);
    gardens54(c,active,time,visible);
    if(visible(1320,145,1670,190))drawSeaMist(c,active.seaMist,time);
    drawCoastalSurf(c,active,time,night);
    drawWaterShimmer(c,active,time,night,visible);
    const pool=window.MESTO_DATA.parts.fontana;
    if(visible(pool.x,pool.y-pool.h*.25,pool.x+pool.w,pool.y+pool.h))
      fountainWater(c,pool,time,night,Boolean(night && m.noc));
    if(!reducedMotion)for(const group of active.grove)drawFoliage(c,group,time,active.wind,view);
    for(const {item:f,leaf,branches} of active.trees){
      if(leaf&&visible(f.x,f.y+f.h*.72-leaf.height,f.x+leaf.width,f.y+f.h*.72))c.drawImage(leaf,f.x,f.y+f.h*.72-leaf.height);
      if(!reducedMotion)drawFoliage(c,branches,time,active.wind,view);
    }
    // Include the moving ship, reflections, mast, ropes and swing of the crane.
    if(active.harbour && (harbourStep?visible(910,600,1490,906):visible(984,620,1485,882)))
      active.harbour.draw(c,harbourPhase,harbourStep);
    if(!harbourStep&&active.boats&&visible(1300,640,1500,885))
      active.boats(visible(1315,660,1485,865)?c:null,time);
    for(const line of active.production){
      if(line.vyklad||!visible(line.x-Math.abs(line.travel),line.y-8,line.x+Math.abs(line.travel)+10,line.y+2))continue;
      const phase=reducedMotion ? 0.5 : (time*.24+line.x*.01)%1;
      c.save();
      c.globalAlpha=Math.min(1,phase*12,(1-phase)*12)*(night ? 0.77 : 1);
      c.drawImage(product(line.id),line.x+line.travel*phase,line.y-5-phase,8,5.3);
      c.restore();
    }
    if(!active.ulica?.komin37)active.drawSmoke?.(c,time);
    const squareWind=reducedMotion ? 0 : Math.sin(time*.74)*.66+Math.sin(time*1.66+.9)*.34;
    active.treeAngle=squareWind*.014;
    active.treeSkew=squareWind*.022;
    for(const item of active.squareItems){
      if(item.vUlici)continue;
      const pad=item.width+item.height+10;
      if(!visible(item.x-pad,item.y-pad,item.x+pad,item.y+pad))continue;
      c.save();
      if(item.window)c.clip(item.window);
      c.translate(item.x,item.y);
      if(item.id==="ovocny_strom"){
        c.transform(1,0,active.treeSkew,1,0,0);
        c.rotate(active.treeAngle);
      }
      if(item.footX!==undefined){
        if(item.rail){
          // Broad contact shadow and a narrow stone footing on the verge.
          oval(c,-1.7,.1,4.7,1.35,night?"#130e2766":"#42281059");
          oval(c,-2.5,-.35,3.35,1.14,night?"#74625d":"#ab8155");
          oval(c,-2.5,-.72,3.25,.98,night?"#ba9666":"#f1d49a");
        }
        oval(c,-2.1,-.4,3.8,1,night?"#130f2454":"#3f2a1959");
      }
      c.drawImage(item.image,-item.width/2,-item.height,item.width,item.height);
      if(!reducedMotion && item.sprays){
        c.translate(-item.x,-item.y);
        drawFoliage(c,item.sprays,time,active.wind,view);
      }
      c.restore();
    }
    if(!night&&active.dual&&m.noc){
      c.save();c.lineWidth=.53;c.strokeStyle='rgba(62,48,31,.68)';
      for(const [a,b,x,y,sag] of active.garlands.slice(0,m.lampa?7:5)){
        c.beginPath();c.moveTo(a,b);c.quadraticCurveTo((a+x)/2,(b+y)/2+sag,x,y);c.stroke()
      }
      c.restore()
    }
    if(night){
      drawNightLampGlow(c,active,time,Boolean(m.noc),visible);
      if(m.noc)drawNightCityLights(c,active,time,visible);
    }
    if(walker){
      const target=walker.target;
    if(target){
      c.save();c.strokeStyle="#fff2c6";c.lineWidth=1.1;
      c.beginPath();c.ellipse(target[0],target[1],3.7,1.8,0,0,2*Math.PI);c.stroke();c.restore();
    }
      if(visible(walker.x-48,walker.y-64,walker.x+48,walker.y+32)){
        if(active.predpolie)active.predpolie.walk(c,walker,m,active);
        else pedestrian(c,walker,m,active);
      }
    }
    const stadium=active.pitch || [1390,374];
    if(stages.STD>=5){
      const sport=active.tribuna?.info;
      if(sport)sprite(c,15,sport.player[0],sport.player[1],sport.player[2],m);
      else sprite(c,15,stadium[0],stadium[1]+9,6,m)
    }
    if(m.balon){
      const bx=1118+56*Math.sin(time*.14)+12*Math.sin(time*.29+.8);
      const by=152+9.5*Math.sin(time*.21+.4)+3.2*Math.cos(time*.37);
      const tilt=reducedMotion ? 0 : Math.cos(time*.14)*.024;
      sprite(c,6,bx,by,51,{moonlight:night},tilt);
    }
    if(active.beach){
      const {image,left,top,width,height}=active.beach;
      if(visible(left,top,left+width,top+height))c.drawImage(image,left,top,width,height);
      if(night)beacon54(c,active.beach,time,visible);
    }
    if(m.lanovka&&visible(270,30,510,260))cableCar(c,reducedMotion ? .5 : cableProgress(time),night);
    c.restore();
  }
  function cacheInfo44(){
    const stores={stadionCache,namestieCache,fontanaCache,lipaCache,bicykelCache,vstupyCache,atriumCache,zapadCache,arenaCache,dvorCache,terasaCache};
    for(const [id,m]of okolieCache)stores['okolie-'+id]=m;
    return Object.fromEntries(Object.entries(stores).map(([k,m])=>[k,[m.size,[...m.values()].reduce((s,e)=>s+e.bytes(),0)]]))
  }
  return {retire,cacheInfo44,linka37,para37,hviezdy36,vybavenie39,pobrezie,load,dress,dressed,preview,housePreview,draw,recolor,prepare,sprite,product,pickSquare,hitPedestrian};
})();
