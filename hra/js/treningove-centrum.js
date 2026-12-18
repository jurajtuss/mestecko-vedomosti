"use strict";

const MestoTreningoveCentrum = (() => {
  // World x, grass below the promenade, top of the cliff, waterline, missing strip.
  const coast = [
    [1414,490,546,586,0],[1424,488,538,578,10],[1437,485,530,566,25],
    [1450,482,523,557,31],[1467,477,514,550,30],[1480,475,509,547,28],
    [1494,473,506,545,27],[1507,470,503,545,26],[1524,466,498,545,26],
    [1543,461,491,545,24],[1555,457,484,545,17],[1566,453,476,544,10],
    [1577,448,470,542,5],[1591,443,465,540,0]
  ];
  function retreat(scene) {
    const left=coast[0][0], top=440, bottom=606;
    const tile=document.createElement("canvas");
    tile.width=coast[coast.length-1][0]-left;tile.height=bottom-top;
    tile.getContext("2d").drawImage(scene,left,top,tile.width,tile.height,0,0,tile.width,tile.height);
    const g=scene.getContext("2d");
    for(let k=1;k<coast.length;k++){
      const a=coast[k-1],b=coast[k];
      for(let x=a[0];x<b[0];x++){
        const t=(x-a[0])/(b[0]-a[0]);
        const at=i=>Math.round(a[i]+(b[i]-a[i])*t);
        const grass=at(1),rim=at(2),water=at(3),cut=at(4);
        if(!cut)continue;
        // The lip recedes farther than the foot; keep the natural rock and surf textures.
        const tideCut=Math.round(cut*.57), end=water+20;
        g.drawImage(tile,x-left,grass-top,1,rim-grass,x,grass,1,rim-grass-cut);
        g.drawImage(tile,x-left,rim-top,1,water-rim,x,rim-cut,1,water-rim+cut-tideCut);
        g.drawImage(tile,x-left,water-top,1,end-water,x,water-tideCut,1,end-water+tideCut);
      }
    }
  }
  // World coordinates on the grassy shelf below the stadium. The long axis follows the promenade.
  function turf(u,v){return [1427+106*u+16*v,493.5-30.2*u+20.4*v];}
  const footpath=[[1483,469.3],[1483.4,472.3],[1484.7,474.3],turf(.55,0)];
  const barrier=[turf(0,1.06),turf(1.03,1.06),turf(1.03,0)];
  const parcel=[turf(-.025,-.06),turf(1.05,-.06),turf(1.05,1.11),turf(-.025,1.11)];
  // Kosené pásy a štruktúra ostávajú na tej istej perspektívnej rovine.
  function finishGrass(g,turf,step,night){
    const end=step===5?.5:1;
    g.save();g.beginPath();for(const p of [turf(0,0),turf(end,0),turf(end,1),turf(0,1)])g.lineTo(...p);
    g.closePath();g.clip();
    const shade=g.createLinearGradient(1490,473,1498,501);
    shade.addColorStop(0,night?'#527472':'#a0bd53');shade.addColorStop(.52,night?'#3a695f':'#71a340');shade.addColorStop(1,night?'#284d4d':'#518636');
    g.fillStyle=shade;g.globalAlpha=.68;g.fill();g.globalAlpha=1;
    let seed=217;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<3200;i++){
      const u=rnd(),v=rnd();if(u>end)continue;
      const [x,y]=turf(u,v);
      g.fillStyle=rnd()>.48?(night?'#bce3de1a':'#eaffaa25'):'#172e291f';
      g.fillRect(x,y,.21+rnd()*.40,.12+rnd()*.17)
    }
    g.restore()
  }

  // Vstup do areálu sa pripája k obrubníku. Bočný rez kamennou terasou
  // zostáva pod trávnikom a pred skalným útesom, nezakrýva bránku.
  function terrace(g,turf,step,night){
    const c=night?['#252e3c','#495160','#626f7c','#90949a','#bcbfba']:['#664833','#ab7a49','#c99965','#e6bf8c','#fde2ae'];
    function shape(p,color,stroke,w){
      g.beginPath();for(const a of p)g.lineTo(...a);g.closePath();g.fillStyle=color;g.fill();
      if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
    }
    const a=[1481.35,466.7],b=[1484.65,465.8],e=turf(.532,.025),f=turf(.573,.025);
    const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
    const join=(t,u)=>mix(mix(a,e,t),mix(b,f,t),u);
    g.save();
    shape([a,b,f,e],c[1],c[0],.46);
    for(let i=0;i<6;i++)for(let j=0;j<2;j++){
      const lo=j?(.43+(i%2)*.21):0,hi=j?1:(.43+(i%2)*.21),pt=(t,u)=>join((i+t)/6,u);
      shape([pt(0,lo),pt(0,hi),pt(.96,hi),pt(.96,lo)],c[3+(i+j)%2],c[1],.11);
    }
    g.save();g.globalCompositeOperation='destination-out';
    const fade=g.createLinearGradient(1483,466.7,1484,471.6);
    fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
    g.fillStyle=fade;g.fillRect(1479,464,13,11);g.restore();
    if(step>2){
      const start=turf(0,1),stop=turf(step===3?.65:1,1);
      const side=(t,d)=>{const [x,y]=mix(start,stop,t);return [x,y+d]};
      const N=step===3?18:28;
      shape([side(0,0),side(1,0),side(1,2.1),side(0,2.4)],'#35251377');
      for(let i=0;i<N;i++){
        const s=(t,d)=>side((i+t)/N,d);
        shape([s(0,-.08),s(1,-.08),s(1,1.54),s(0,1.54)],c[1+i%2],c[0],.15);
        shape([s(0,-.3),s(1,-.3),s(1,.32),s(0,.32)],c[i%4?3:4],c[1],.095)
      }
    }
    g.restore()
  }

  function build(scene,step,night,detail=0) {
    const left=1421,top=453,width=137,height=67,scale=detail||3;
    const tile=document.createElement("canvas");tile.width=width*scale;tile.height=height*scale;
    const g=tile.getContext("2d");g.scale(scale,scale);g.translate(-left,-top);g.lineJoin="round";g.lineCap="round";
    function path(points,closed=false){
      g.beginPath();g.moveTo(...points[0]);
      for(const p of points.slice(1))g.lineTo(...p);
      if(closed)g.closePath();
    }
    function fill(points,color){path(points,true);g.fillStyle=color;g.fill();}
    function line(points,color,width,closed=false){
      path(points,closed);g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    function strip(start,end,color){
      fill([turf(start,0),turf(end,0),turf(end,1),turf(start,1)],color);
    }
    const ivory=night?"#c5d2bd":"#f2e8bf", dark=night?"#293d42":"#535c46";
    const gravel=night?"#777e7c":"#c0ab84", soil=night?"#63594c":"#a58c65";
    const metal=night?"#8b9a99":"#737d6c", cord=night?"rgba(174,189,180,.74)":"rgba(92,108,86,.76)";
    const boundary=[turf(0,0),turf(1,0),turf(1,1),turf(0,1)];
    if(step===1){
      for(const [x,y] of [...boundary,footpath[0]])line([[x,y],[x,y-2.3]],gravel,1.05);
    }
    if(step>=2){
      if(detail)terrace(g,turf,step,night);else{line(footpath,dark,2.7);line(footpath,gravel,2.1)}
    }
    if(step===3)strip(0,.65,soil);
    if(step>=4)strip(0,1,soil);
    if(step>=5){
      const count=step===5?4:8;
      for(let i=0;i<count;i++){
        const grass=i%2?(night?"#466649":"#81974c"):(night?"#405d43":"#748b43");
        strip(i/8,(i+1)/8,grass);
      }
    }
    if(step>=5){
      // Let the island's painted grass texture show lightly through the mown stripes.
      const end=step===5?.5:1;
      g.save();path([turf(0,0),turf(end,0),turf(end,1),turf(0,1)],true);g.clip();
      g.globalAlpha=.15;g.drawImage(scene,left,top,width,height,left,top,width,height);g.restore();
    }
    if(detail && step>=5) finishGrass(g,turf,step,night);
    if(step>=7)line([turf(.025,.07),turf(.975,.07),turf(.975,.93),turf(.025,.93)],ivory,detail?.61:.85,true);
    if(step>=8){
      line([turf(.974,.20),turf(.797,.20),turf(.797,.80),turf(.974,.80)],ivory,detail?.59:.82);
    }
    const goalHeight=5;
    if(step>=9){
      const far=turf(.975,.32),near=turf(.975,.68);
      const bar1=[far[0],far[1]-goalHeight],bar2=[near[0],near[1]-goalHeight];
      if(step>=10){
        const net=night?"rgba(195,210,203,.62)":"rgba(242,239,216,.78)";
        const backFar=turf(1.003,.32),backNear=turf(1.003,.68);
        if(detail){
          const dx=3.35,dy=-.89;
          const p=(u,v)=>[bar1[0]+(bar2[0]-bar1[0])*u+v*dx,bar1[1]+(bar2[1]-bar1[1])*u+v*dy];
          fill([p(0,1),p(1,1),[p(1,1)[0],p(1,1)[1]+5],[p(0,1)[0],p(0,1)[1]+5]],night?"#1a2e3b65":"#3249317a");
          for(let k=0;k<=6;k++){
            const l=p(k/6,1);line([p(k/6,0),l,[l[0],l[1]+5]],net,.16)
          }
          for(let i=0;i<=4;i++)line([p(0,1),p(1,1)].map(([x,y])=>[x,y+1.25*i]),net,.16);
        }else line([bar1,backFar,backNear,bar2],net,.7);
        if(!detail)line([[bar1[0]+1.5,bar1[1]+2.1],[bar2[0]+1.5,bar2[1]+2.1]],net,.47);
        if(!detail)for(let i=1;i<6;i++){
          const t=i/6,x=bar1[0]+t*(bar2[0]-bar1[0]),y=bar1[1]+t*(bar2[1]-bar1[1]);
          line([[x,y],[x+backFar[0]-far[0],y+backFar[1]-bar1[1]]],net,.43);
        }
      }
      if(detail){
        const shade=night?"#10233a70":"#28372662";
        fill([far,near,[near[0]+4,near[1]+.65],[far[0]+4,far[1]+.65]],shade);
      }
      const frame=[far,bar1,bar2,near];
      line(frame,night?"#20323b":"#405448",detail?1.27:1.85);line(frame,night?"#dae4df":"#fff9e4",detail?.78:1.13);
    }
    if(step>=11){
      for(let side=0;side<2;side++){
        const a=barrier[side],b=barrier[side+1],spans=side===0?10:3;
        for(let i=0;i<=spans;i++){
          if(side===1 && i===0)continue;
          const t=i/spans,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
          line([[x,y],[x,y-5.4]],metal,.78);
        }
        if(step===12){
          const mesh=night?"rgba(170,186,175,.38)":"rgba(89,107,85,.42)";
          fill([a,b,[b[0],b[1]-5.4],[a[0],a[1]-5.4]],night?"rgba(125,153,145,.10)":"rgba(84,103,83,.09)");
          for(const z of [1.3,2.65,4,5.4])line([[a[0],a[1]-z],[b[0],b[1]-z]],z===5.4?cord:mesh,z===5.4?.68:.37);
          for(let i=1;i<spans*4;i++){
            const t=i/(spans*4),x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
            line([[x,y-.15],[x+.13,y-5.3]],mesh,.32);
          }
        }
      }
    }
    if(detail)return {image:tile,left,top,width:tile.width/detail,height:tile.height/detail};
    scene.getContext("2d").drawImage(tile,left,top,width,height);
    fill(parcel,"#000");
    line(footpath,"#000",3.4);
    const mask=document.createElement("canvas");mask.width=width;mask.height=height;
    const ink=mask.getContext("2d");ink.drawImage(tile,0,0,width,height);
    return MestoPobrezie.paintedMask("trening",left,top,ink);
  }
  return {retreat,build};
})();
