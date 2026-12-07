"use strict";

// Authored map decoration only. Anchors use K4's model grid (0.62 model m / source pixel).
// K1 establishes relative placement, visible palettes and progression, not facility functions.
const K12TrackArt=(()=>{
 const scale=.8; // K14: same uniform visual scale for architecture and the race fleet.
 const ink={trim:'#f0dfb8',pale:'#ead3a3',white:'#f7f0d7',shadow:'#53625c',
  dark:'#495358',asphalt:'#777b74',stone:'#93968c',kerb:'#d3c09d',court:'#c4ad87',
  red:'#b84d49',redLite:'#e47763',orange:'#cf8748',gold:'#d5ae51',lilac:'#8b77a3',
  indigo:'#526d98',blue:'#6e9bac',sky:'#a7c7cd',glass:'#51696e',wood:'#866749',
  leaf:'#607b43',leaf2:'#7b934b',leaf3:'#92a852',grass:'#8f9e53',field:'#829747',
  beds:'#7a8945',path:'#a49780',edge:'#c0b38c'};
 const radians=d=>d*Math.PI/180;
 const at=(x,y)=>[(x-135)*.62,(54-y)*.62];
 const local=(x,y,a,b,R)=>[x+a*Math.cos(R)-b*Math.sin(R),y+a*Math.sin(R)+b*Math.cos(R)];

 function build(T,track,level,route){
  const extras=new T.Group();extras.name='TRACK_LEVEL_DECOR';track.add(extras);
  const own=[], resource=r=>(own.push(r),r);
  const art=track.children.filter(n=>n.name.startsWith("ART_K7_"));
  // Keep the approved reference asset unchanged. The former blue/white boxes,
  // red roofs and two little court huts remain in that archive, but the
  // scale-correct alternatives occupy their visual positions in the game.
  const replaced=/^ART_K7_(?:B(?:\d\d_|_spoj)|C(?:\d\d_|_spajaci)|A0[24]_)/;
  art.forEach(n=>{if(replaced.test(n.name)||level<4&&!(level>=3&&/^ART_K7_D\d\d_/.test(n.name)))n.visible=false;});
  // Imported service-room pieces are authored as sibling meshes. Shrink
  // each otherwise-visible assembly together from its existing ground footprint.
  // Leave the infield's painted bands, ground and vegetation alone.
  const artGroups={};
  for(const n of art.filter(n=>n.visible)){
   const id=n.name.match(/^ART_K7_(A0[13])_/)?.[1] ??
    n.name.match(/^ART_K7_(D\d\d)_farebny_detail/)?.[1];
   if(id)(artGroups[id]??=[]).push(n);
  }
  for(const [id,nodes] of Object.entries(artGroups)){
   const bounds=new T.Box3();
   for(const n of nodes)bounds.expandByObject(n,true);
   const p=bounds.getCenter(new T.Vector3());p.y=bounds.min.y;track.worldToLocal(p);
   const group=new T.Group();group.name="ARCHITEKTURA_K14_"+id;group.position.copy(p);track.add(group);
   for(const n of nodes){group.add(n);n.position.sub(p);}
   group.scale.setScalar(scale);
  }
  if(level<4){
   function recolor(root,palette){
    root?.traverse(o=>{
     if(!o.isMesh||!o.material)return;
     const pick=m=>{const c=palette(m.name);if(!c)return m;const p=resource(m.clone());p.color.set(c);return p;};
     o.material=Array.isArray(o.material)?o.material.map(pick):pick(o.material);
    });
   }
   for(const name of ["K4_EDGE_L","K4_EDGE_R"])recolor(track.getObjectByName(name),()=>"#666e76");
  }

  // This ring stays .78 m behind the original asphalt edge, before local safety margin.
  // Never create a piece that crosses it, including entire path-width and rotated model AABBs.
  const inner=route.centers.map((p,i)=>{
   const n=route.normals[i],h=route.half[i]+.78;
   return [p[0]+n[0]*h,p[1]+n[1]*h];
  });
  const seg=inner.map((a,i)=>{const b=inner[(i+1)%inner.length];return [a,b,b[0]-a[0],b[1]-a[1]];});
  function infield(x,y,margin=.13){
   let inside=false;
   for(const [[a,b],[c,d],u,v] of seg){
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
    if(Math.max(a,c)<x-margin||Math.min(a,c)>x+margin||Math.max(b,d)<y-margin||Math.min(b,d)>y+margin)continue;
    const l=u*u+v*v;if(!l)continue;
    const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/l));
    if((x-a-t*u)**2+(y-b-t*v)**2<margin**2)return false;
   }
   return inside;
  }
  function safe(pts,margin=.13){
   for(let i=0;i<pts.length;i++){
    const [x,y]=pts[i],[a,b]=pts[(i+1)%pts.length],n=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/.32));
    for(let k=0;k<n;k++)if(!infield(x+(a-x)*k/n,y+(b-y)*k/n,margin))return false;
   }
   return true;
  }
  const metrics={solids:0,triangles:0,discarded:0,patches:0,zones:{},bays:[]};
  const mark=zone=>{metrics.zones[zone]=(metrics.zones[zone]??0)+1;};
  const geometry=new Map(), surfaces=new Map(), bayExclusions=[];
  let pivot=null;
  function building(point,draw){
   const previous=pivot;pivot=point;
   try{return draw();}finally{pivot=previous;}
  }
  const shrink=(v,k)=>k+(v-k)*scale;
  function solid(type,zone,x,y,z,w,l,h,hue,ang=0,part=null){
   const f=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>local(x,y,u*w*.5,v*l*.5,ang));
   if(!safe(f)){metrics.discarded++;return false;}
   if(!geometry.has(type))geometry.set(type,[]);
   geometry.get(type).push([x,y,z,w,l,h,ink[hue]??hue,ang,part,pivot]);metrics.solids++;mark(zone);return true;
  }
  function box(zone,px,py,z,w,l,h,color,angle=0){return solid("box",zone,...at(px,py),z,w,l,h,color,radians(angle));}
  function oval(zone,px,py,z,w,l,h,color,angle=0){return solid("leaf",zone,...at(px,py),z,w,l,h,color,radians(angle));}
  function triangles(hue,verts){
   const col=ink[hue]??hue;
   if(!surfaces.has(col))surfaces.set(col,[]);
   surfaces.get(col).push(...(pivot?verts.flatMap(([x,z,y])=>[
    shrink(x,pivot[0]),shrink(z,pivot[2]),shrink(y,-pivot[1])
   ]):verts.flat()));
  }
  function flat(zone,pts,z,hue,boundary=false){
   if(!boundary&&!safe(pts)){metrics.discarded++;return false;}
   const points=pts.map(([x,y])=>new T.Vector2(x,y));
   const tris=T.ShapeUtils.triangulateShape(points,[]);
   const verts=tris.flatMap(f=>f.map(k=>[pts[k][0],z,-pts[k][1]]));
   if(verts.length){triangles(hue,verts);metrics.patches++;mark(zone);}
   return !!verts.length;
  }
  const poly=(zone,pts,z,hue)=>flat(zone,pts.map(p=>at(...p)),z,hue);
  function rect(zone,px,py,z,w,l,hue,angle=0){
   const [x,y]=at(px,py),R=radians(angle);
   return flat(zone,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>local(x,y,u*w*.5,v*l*.5,R)),z,hue);
  }
  function band(zone,points,w,z,hue){
   const curve=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(...at(x,y),0)),false,"centripetal");
   const steps=Math.max(8,Math.ceil(curve.getLength()/.53)), pts=curve.getPoints(steps), edges=h=>{
    const a=[],b=[];
    for(let i=0;i<pts.length;i++){
     const v=pts[i], p=pts[Math.max(0,i-1)],q=pts[Math.min(pts.length-1,i+1)];
     const d=Math.hypot(q.x-p.x,q.y-p.y),u=(p.y-q.y)*h/d,k=(q.x-p.x)*h/d;
     a.push([v.x+u,v.y+k]);b.push([v.x-u,v.y-k]);
    }
    return [...a,...b.reverse()];
   };
   const border=edges(w*.5+.15), center=edges(w*.5);
   if(!safe(border,.20)){metrics.discarded++;return false;}
   flat(zone,border,z-.002,"edge");return flat(zone,center,z,hue);
  }
  function disc(zone,px,py,w,l,z,hue,angle=0){
   const [x,y]=at(px,py),R=radians(angle);
   return flat(zone,Array.from({length:14},(_,i)=>local(x,y,Math.cos(i*Math.PI/7)*w*.5,Math.sin(i*Math.PI/7)*l*.5,R)),z,hue);
  }
  function plant(zone,px,py,size=1,variant=0,tree=false){
   const hues=["leaf","leaf2","leaf3"];
   const a=variant%3;
   if(tree){
    if(!oval(zone,px,py,.55*size,1.67*size,1.51*size,1.56*size,hues[a],variant*19))return;
    box(zone,px,py,.018,.12*size,.13*size,.89*size,"wood",8);
    disc(zone,px+.35,py+.17,1.7*size,1.4*size,.025,"beds",8);
   }else{
    oval(zone,px,py,.026,1.12*size,.8*size,.59*size,hues[a],variant*11);
    oval(zone,px+.66*size,py+.30*size,.018,.64*size,.64*size,.41*size,hues[(a+2)%3],15);
   }
  }
  function booth(zone,px,py,w,l,h,hue,angle){
   // Compact staffed kiosks are not car doors: closed person-sized slab,
   // raised transaction hatch, round handle and a small overhanging sun cap.
   const [x,y]=at(px,py),R=radians(angle), height=2.12+h*.12;
   building([x,y,.03],()=>{
   const place=(type,a,b,z,ww,ll,hh,hc)=>solid(type,zone,...local(x,y,a,b,R),z,ww,ll,hh,hc,R);
   if(!place("box",0,0,.03,w,l,.089,"shadow"))return;
   place("box",0,0,.119,w*.95,l*.90,height,"pale");
   place("box",0,0,height+.117,w*1.065,l*1.08,.14,hue);
   place("box",-.155*w,-l*.456,.12,.74,.042,1.91,"indigo");
   place("box",-.155*w,-l*.478,1.49,.47,.029,.37,"sky");
   place("box",-.155*w+.28,-l*.486,1.03,.047,.044,.055,"trim");
   place("box",.281*w,-l*.456,1.078,w*.32,.064,.66,"glass");
   place("box",.281*w,-l*.473,.997,w*.39,.152,.083,"wood");
   place("box",0,0,height+.258,w*.48,l*.60,.036,"trim");
   });
  }
  function pit(id,zone,px,py,angle,style){
   const [x,y]=at(px,py),R=radians(angle), F=.061, W=3.10, H=2.46, front=-3.12, rear=2.93;
   const outsideW=3.72,eavesW=4.10,eavesD=6.77, bodyH=2.60, ground=F-.058;
   building([x,y,ground],()=>{
   const envelope=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>local(x,y,u*eavesW/2,v*eavesD/2,R));
   if(!safe(envelope))throw Error("Vehicle bay no longer fits original infield: "+id);
   const p=(u,v,z)=>{const [a,b]=local(x,y,u,v,R);return [a,z,-b];};
   const block=(key,u,v,z,w,l,h,hue)=>{
    if(!solid("box",zone,...local(x,y,u,v,R),z,w,l,h,hue,R,id+"/"+key))throw Error("Missing vehicle bay geometry: "+id+"/"+key);
   };
   const frontW=style==="red"?"red":style==="blue"?"indigo":"wood";
   const body=style==="red"?"orange":style==="blue"?"pale":"trim";
   const k=style==="red"?["red","redLite"]:style==="blue"?["indigo","blue"]:["blue","sky"];
   block("floor",0,.01,F-.058,outsideW,6.31,.058,"stone");
   block("apron",0,front-.69,.015,outsideW,1.36,.030,"court");
   block("rear_wall",0,rear+.135,F,outsideW,.27,bodyH,"shadow");
   for(const sg of [-1,1]){
    const side=sg*((outsideW+W)*.25);
    block("wall_"+sg,side,(front+rear)/2,F,(outsideW-W)/2,rear-front,bodyH,body);
    block("jamb_"+sg,side,front-.038,F,(outsideW-W)/2,.22,H,frontW);
    block("kick_plate_"+sg,side,front-.16,F,.28,.041,.26,"dark");
    block("lantern_"+sg,side,front-.159,F+1.93,.11,.08,.23,"white");
   }
   block("header",0,front-.035,F+H,outsideW,.26,.18,frontW);
   block("light_above",0,front-.175,F+H+.046,1.05,.036,.048,"trim");
   block("ceiling",0,.012,F+2.56,outsideW,6.30,.082,"shadow");
   // Closed roof/gables above (never fill the opening). Color folds preserve K1.
   const base=F+2.642, ridge=base+(style==="red"?.52:.39), tx=eavesW/2,ty=eavesD/2;
   for(const sg of [-1,1]){
    const edge=sg*ty;
    const a=p(-tx,edge,base),b=p(tx,edge,base),c=p(tx,0,ridge),d=p(-tx,0,ridge);
    triangles(k[sg>0?0:1],[a,b,c,a,c,d]);mark(zone);
    if(style==="red"){
     for(const m of [-.24,.24]){
      const P=p(eavesW*(m-.17),edge*.96,base+.045),Q=p(eavesW*(m+.17),edge*.96,base+.045),Tt=p(eavesW*m,edge*.06,ridge+.013);
      triangles("white",[P,Q,Tt]);mark(zone);
     }
    }else{
     const u=p(-tx*.89,edge*.73,base+(ridge-base)*.27+.014),v=p(tx*.89,edge*.73,base+(ridge-base)*.27+.014),
      j=p(tx*.89,edge*.11,base+(ridge-base)*.89+.017),d=p(-tx*.89,edge*.11,base+(ridge-base)*.89+.017);
     triangles("white",[u,v,j,u,j,d]);mark(zone);
    }
    const a2=p(sg*tx,-ty,base),b2=p(sg*tx,ty,base),c2=p(sg*tx,0,ridge);
    triangles(body,[a2,b2,c2]);mark(zone);
   }
   });
   // Keep the old scenery exclusions as authored: don't reintroduce foliage
   // just because the opening shrank. Publish the *actual* scaled bay dimensions.
   bayExclusions.push({center:[x,F,-y],angle:R,clear:[W,H,rear-front],front,rear});
   metrics.bays.push({id,zone,style,center:[x,shrink(F,ground),-y],angle:R,
    clear:[W*scale,H*scale,(rear-front)*scale],front:front*scale,rear:rear*scale});
  }
  function rowEdge(zone,ports,thickness,hue){
   for(const [x,y,w,l,angle] of ports)rect(zone,x,y,.027,w,l,hue,angle);
   for(const [x,y,w,,angle] of ports)rect(zone,x,y,.032,w,thickness,"trim",angle);
  }
  // Sampled placement follows the original single terminal, red service row
  // and diagonal blue row. The same measured bay kit is used at every level.
  pit("B0","terminal",153,50,23,"warm");
  if(level>=2) {
   for(const [id,x,y,A] of [["C0",96,82,12],["C1",109,81,12],["C2",122,77,18]])
    pit(id,"red-canopies",x,y,A,"red");
   rect("center-accent",132.2,42,.026,2.35,1.35,"gold",8);
   building([...at(132.2,42),.032],()=>{
    box("center-accent",131.5,42.15,.032,.78,.70,.61,"lilac",8);
    box("center-accent",132.83,41.96,.032,.69,.70,.47,"orange",8);
    box("center-accent",132.46,41.83,.45,.68,.62,.10,"trim",8);
   });
  }
  if(level>=3){
   pit("B1","blue-row",164,45,21,"blue");
   pit("B2","blue-row",176,41,20,"blue");
   if(level>=4){
    pit("B3","blue-row",190,36,22,"blue");
    pit("B4","blue-row",201,32,22,"blue");
   }
   band("blue-row",level>=4?[[153,52],[164,47],[176,43],[190,38],[201,34]]:[[153,52],[164,47],[176,43]],
    1.15,.025,"court");
   band("west-strip",[[37,53],[51,46],[63,39],[77,32]],1.18,.020,"gold");
   for(const [x,y,hue,i] of [[42,49.4,"lilac",0],[53.5,43,"blue",1],[63.0,37.5,"orange",2],[74.1,32.1,"lilac",3]]){
    building([...at(x,y),.11],()=>{
     box("west-strip",x,y,.11,1.03,.86,.46,hue,31);
     box("west-strip",x+.25,y-.16,.52,.78,.68,.09,i%2?"trim":"gold",31);
    });
   }
  }
  if(level>=4){
   // Restrained weathered service-court embellishments on the approved L4 pad.
   rowEdge("upper-court",[[108,31.7,3.0,1.56,6],[128.4,26.2,2.82,1.45,3],[145.4,31.7,3.35,1.27,0],[157,30.9,3.12,1.43,8]],.055,"kerb");
   booth("upper-court",138.5,26.5,2.84,1.94,.78,"orange",5);
   booth("upper-court",114.9,32.55,2.32,1.72,.79,"red",0);
   booth("upper-court",120,28,2.68,1.93,.69,"red",4);
   booth("upper-court",151,28,2.66,1.78,.74,"orange",5);
   for(const [x,y,i] of [[101,26.4,1],[144,24.5,2],[159.6,33.2,3]])plant("upper-court",x,y,.60,i);
  }

  if(level===5){
   // The reference's L5 has its own planted pockets and internal paths, not a
   // larger playable road. Compose them around the protected K7 inner surfaces.
   flat("planted-ground",inner,.0062,"field",true);
   poly("west-garden",[[19,57],[29,48],[42,37],[59,29],[75,23],[94,21],[92,28],[78,32],[56,44],[31,55]],.0088,"grass");
   poly("north-garden",[[166,19],[186,19],[214,23],[236,29],[250,36],[242,38],[221,36],[205,27],[176,26]],.0094,"grass");
   poly("lower-garden",[[58,87],[67,80],[84,77],[96,78],[112,81],[105,89],[82,92],[65,91]],.0088,"grass");
   poly("lower-garden",[[180,82],[191,77],[202,77],[210,80],[210,82],[201,84],[184,86]],.0088,"grass");

   // A continuous service spine from the lower fork to the north, kept set back
   // from the existing blue row and both hooks of the racing surface.
   band("service-main",[[82,88],[101,89],[117,86],[135,81],[150,70],[164,59],[177,50],[189,43],[204,39],[215,37],[216,30],[208,25],[192,22]],2.30,.025,"asphalt");
   band("service-lower",[[150,70],[156,74],[166,78],[178,80],[187,79],[194,77]],1.86,.026,"asphalt");
   band("service-upper",[[177,50],[175,43],[174,34],[166,29],[163,27]],1.82,.026,"path");
   band("service-upper",[[171,30],[168,24],[158,21],[139,21],[117,22],[102,24]],1.40,.025,"path");
   band("west-garden",[[26,52],[41,45],[55,38],[69,32],[82,28],[96,28],[102,28]],1.07,.023,"gold");
   band("service-cap",[[213,31],[222,30],[233,34],[242,37],[249,37]],1.43,.023,"path");

   // K1's four occupied pockets, still visibly divided by connected paths.
   // West: colored low booths nestled into a continuous planted band.
   [[23,54,1.62,1.18,.61,"gold",23],[31,48.2,1.68,1.33,.88,"indigo",28],
    [48,42.9,1.70,1.34,.96,"orange",27],[60,33.4,1.94,1.29,.87,"blue",29],
    [71.5,29.3,1.63,1.36,.96,"lilac",26],[82.2,25.9,2.04,1.34,.93,"redLite",21]]
     .forEach(a=>booth("west-garden",...a));
   for(const [x,y,r,k,t] of [[21,52,1,1,0],[25,54,1.08,0,1],[34,47,1,2,1],[38,43,1,0,0],[47,39,1.2,1,1],
     [51,45,1.1,1,0],[57,39,1,2,0],[66,31,1,1,1],[73,35,.95,0,0],[76,29,1,1,1],[85,24,1,1,1],[90,25,.85,0,0],[96,25,1.05,2,1]])
     plant("west-garden",x,y,r,k,!!t);

   // Warm north court: perforated-looking grid of separated low volumes and pale bays.
   poly("upper-court",[[100,23],[114,20],[145,20],[164,23],[168,27],[162,32],[150,35],[114,34],[102,31]],.044,"court");
   [[108,25.1,2.84,1.47,.67,"gold",7],[121.5,23.1,2.96,1.65,.83,"orange",7],[129.2,31.3,2.62,1.98,.79,"redLite",2],
    [143,27.7,3.13,1.75,.74,"wood",2],[154.5,24.8,2.61,1.65,.82,"indigo",3]]
    .forEach(a=>booth("upper-court",...a));
   for(const x of [105,110,115,126,133,141,148,157])rect("upper-court",x,33.1,.050,.15,.78,"trim",3);
   for(const [x,y,k] of [[167,33,1],[156,20,2],[163,22,0],[170,22,2],[178,23,1]])plant("north-garden",x,y,.72,k,k!==1);

   // North-east cap: shallow roof rectangles, a stepped dark stand and a planted turnaround.
   poly("service-cap",[[216,25],[226,26],[239,31],[249,35],[249,37],[242,39],[232,38],[224,34],[217,33]],.028,"court");
   disc("service-cap",237,35.9,6.6,2.9,.034,"beds",8);
   [[207,26.6,2.73,1.61,.80,"gold",0],[221,29.4,2.33,1.61,.96,"indigo",22],
    [232,32.8,2.49,1.44,.78,"lilac",18],[244,36.1,2.24,1.25,.73,"orange",11]].forEach(a=>booth("service-cap",...a));
   building([...at(230.54,34.9),.049],()=>{
    for(let i=0;i<3;i++)box("service-cap",230.2+i*.34,35.15-i*.25,.049+i*.08,3.40,.31,.16,i===2?"stone":"shadow",23);
   });
   for(const [x,y,k] of [[224,27,0],[229,30,1],[237,35,2],[240,36,1],[245,38,0],[233,37,2],[220,36,1]])plant("north-garden",x,y,.85,k,k===0);

   // Connect the red bays with small staffed rooms behind their opening line.
   // The obvious foreground service boxes are two additional real vehicle bays.
   for(const [x,y,w,hue,angle] of [[102.4,80.8,2.85,"red",11],[115.4,78.6,2.67,"redLite",19],
    [129.8,72.7,2.4,"redLite",24],[140,68,1.9,"gold",26],[147,62,2.04,"pale",27],[154,57,2.22,"sky",27]])
    booth("blue-red-join",x,y,w,1.64,.83,hue,angle);
   pit("F1","lower-yard",173,73.6,18,"warm");
   pit("F2","lower-yard",186,77.1,13,"blue");
   poly("lower-yard",[[109,89],[121,82],[132,74],[149,67],[158,64],[169,65],[174,69],[176,74],
    [186,76],[195,79],[187,83],[168,85],[149,87],[132,91],[119,92]],.032,"asphalt");
   // Low planted fingers and colored infield boundaries under the foreground roofs.
   poly("lower-yard",[[119,86],[126,82],[132,80],[137,81],[131,85],[124,88]],.039,"grass");
   poly("lower-yard",[[159,74],[165,72],[170,72],[172,74],[168,76],[161,76]],.039,"grass");
   band("lower-yard",[[91,88.8],[105,89],[117,86],[129,82.4],[138,77.9]],.26,.040,"trim");
   band("lower-yard",[[139,90],[153,87.6],[169,85.8],[185,83.8],[198,82.1]],.21,.041,"trim");
   for(const [x,y,w,l,angle] of [[135,87.3,5.6,1.39,23],[148.3,84.6,5.15,1.37,21],
    [173,78.9,5.2,1.72,12],[184.3,78.4,4.14,1.33,9]])rect("lower-yard",x,y,.035,w,l,"stone",angle);
   for(const [x,y,k] of [[123,85,1],[128,82.8,2],[134,81.1,0],[162,74.9,1],[169,74.3,2],
     [186.7,83,2],[192,82.4,0],[196,81.2,1]])plant("lower-yard",x,y,.86,k,false);
   // Painted service markings, not navigable race grid nor additional player parking.
   for(const [cx,cy,a] of [[139,85,24],[150,81,25],[167,75,25],[171,81,9],[185,77,11]]){
    const [x,y]=at(cx,cy),R=radians(a);
    for(let i=0;i<4;i++){
     const [u,v]=local(x,y,(i-1.5)*.51,0,R);
     flat("lower-yard",[[-.057,-.51],[.057,-.51],[.057,.51],[-.057,.51]].map(([dd,ff])=>local(u,v,dd,ff,R)),.036,"trim");
    }
   }
   for(const [x,y,w,l,h,hue,ro] of [[153,75,2.80,1.30,.59,"orange",24],[160,78,2.68,1.33,.72,"red",24],
    [195,80,2.13,1.55,.65,"gold",9],[201,81.2,2.02,1.38,.53,"lilac",9]])
    booth("lower-yard",x,y,w,l,h,hue,ro);
   building([...at(130.88,87.45),.039],()=>{
    for(let i=0;i<3;i++)box("lower-yard",130.5+i*.38,87.6-i*.15,.039+i*.055,3.24,.37,.11,i===2?"kerb":"shadow",25);
   });
   for(const [x,y,z,k] of [[67,85,1.5,1],[72,83,1.2,2],[78,83,1.3,1],[78,88,1.3,0],[86,88,1.02,2],
     [92,86,1.0,1],[194,80,1.2,2],[199,80,1.0,1],[206,79,1.1,2],[208,82,1.1,0],
     [116,70,1,1],[121,70,.93,2],[143,53,1.0,1],[151,51,1.05,2],[162,53,1,0],
     [172,42,.98,0],[162,37,.9,1],[151,38,.96,2],[186,33,.88,1]])
     plant("lower-garden",x,y,z,k,k!==2);
  }

  // Keep the entire door opening, usable floor and the apron clear. Remove
  // only shrubs/props whose old footprints would conflict with the new bays.
  // Box projections deliberately overestimate the low-poly leaves.
  const spaces=bayExclusions.map(b=>{
   const yaw=b.angle,[x,h,z]=b.center,lo=b.front-1.42,hi=b.rear, mid=(lo+hi)*.5;
   return {xy:local(x,-z,0,mid,yaw),x:b.clear[0]*.5+.09,y:(hi-lo)*.5,yaw,floor:h};
  });
  const dir=a=>[Math.cos(a),Math.sin(a)];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
  function overlaps(A,B){
   const au=dir(A.yaw),av=dir(A.yaw+Math.PI*.5),bu=dir(B.yaw),bv=dir(B.yaw+Math.PI*.5),
    delta=A.xy.map((x,i)=>x-B.xy[i]);
   return [au,av,bu,bv].every(q=>Math.abs(dot(delta,q))<
    A.x*Math.abs(dot(au,q))+A.y*Math.abs(dot(av,q))+B.x*Math.abs(dot(bu,q))+B.y*Math.abs(dot(bv,q)));
  }
  metrics.clearanceRemoved={newProps:0,oldPlants:0};
  for(const [type,rows] of geometry){
   const rest=rows.filter(([x,y,z,w,l,h,hue,yaw,part])=>part||
     !spaces.some(b=>z+h>b.floor+.025&&overlaps(b,{xy:[x,y],x:w*.5,y:l*.5,yaw})));
   metrics.clearanceRemoved.newProps+=rows.length-rest.length;metrics.solids-=rows.length-rest.length;
   geometry.set(type,rest);
  }
  const bbox=new T.Box3();
  for(const n of art.filter(n=>n.visible&&/^ART_K7_KRICEK_/.test(n.name))){
   bbox.setFromObject(n,true);
   const p={xy:[(bbox.min.x+bbox.max.x)*.5,-(bbox.min.z+bbox.max.z)*.5],
    x:(bbox.max.x-bbox.min.x)*.5,y:(bbox.max.z-bbox.min.z)*.5,yaw:0};
   if(spaces.some(b=>bbox.max.y>b.floor+.025&&overlaps(b,p))){n.visible=false;metrics.clearanceRemoved.oldPlants++;}
  }

  // One draw for all low-poly meshes of each type, vertex-colored planar
  // surfaces batched into one draw. No texture/network or shadow-map budget.
  const object=new T.Object3D(), tint=new T.Color();
  const solidMat=resource(new T.MeshStandardMaterial({roughness:.91,metalness:0}));
  for(const [type,rows] of geometry){
   if(!rows.length)continue;
   const geo=resource(type==="box"?new T.BoxGeometry(1,1,1):new T.DodecahedronGeometry(.50,0));
   const mesh=new T.InstancedMesh(geo,solidMat,rows.length);mesh.name="ART_K12_L"+level+"_solid_"+type;
   mesh.userData.bayParts=rows.map(row=>row[8]);
   for(const [i,row] of rows.entries()){
    const [x,y,z,w,l,h,hue,R]=row,p=row[9];
    if(p){
     object.position.set(shrink(x,p[0]),shrink(z+h*.5,p[2]),-shrink(y,p[1]));
     object.scale.set(w*scale,h*scale,l*scale);
    }else{
     object.position.set(x,z+h*.5,-y);object.scale.set(w,h,l);
    }
    object.rotation.set(0,R,0);object.updateMatrix();
    if(!object.matrix.elements.every(Number.isFinite))throw Error("Invalid track scenery transform");
    mesh.setMatrixAt(i,object.matrix);mesh.setColorAt(i,tint.set(hue));
   }
   mesh.computeBoundingSphere();extras.add(mesh);
   metrics.triangles+=rows.length*(geo.index?.count??geo.attributes.position.count)/3;
  }
  if(surfaces.size){
   const coords=[],colors=[];
   for(const [hue,pos] of surfaces){
    coords.push(...pos);tint.set(hue);
    for(let i=0;i<pos.length;i+=3)colors.push(tint.r,tint.g,tint.b);
   }
   const geo=resource(new T.BufferGeometry());
   geo.setAttribute("position",new T.Float32BufferAttribute(coords,3));
   geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
   // Top-facing flat facets share one consistent upward normal and are double-sided
   // to match the fixed map camera. Transparent material or decals are not required.
   const mat=resource(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93}));
   const mesh=new T.Mesh(geo,mat);mesh.name="ART_K12_L"+level+"_surfaces";extras.add(mesh);
   metrics.triangles+=geo.attributes.position.count/3;
  }
  return {shown:art.filter(n=>n.visible).length,extraNodes:extras.children.length,metrics,
   dispose(){extras.removeFromParent();own.forEach(o=>o.dispose());}};
 }
 return {build,scale};
})();
