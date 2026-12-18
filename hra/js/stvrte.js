"use strict";

// The town is painted once when its buildings change. Positions are in the
// 1672 × 941 island painting. No new objects are added to the selection map.
const MestoStvrte = (() => {
  // Plaster and roof pigments. The two sides of the square and the two
  // residential streets use different accents, even where roofs are alike.
  const pigments = {
    "01":["f6d990","31527b"], "02":["edd1a5","a34629"], "03":["d67448","75382b"],
    "04":["efd5b4","357479"], "05":["ffe5a0","e4a344"], "07":["c27c60","344b63"],
    "08":["ef9668","824331"], "09":["9ad2cc","248d95"], "10":["89c1d9","356589"],
    "11":["ffd097","bd5033"], "12":["ffc48a","b83928"], "13":["e4c5ec","6e5697"],
    "14":["ffdb63","d96627"], "15":["ffebc1","309598"], "16":["70c9b0","197774"],
    "17":["f2b17b","c54b38"], "18":["ffada4","365d82"], "19":["ade3dc","307b8c"],
    "20":["ffc09b","b34129"], "21":["ffce7e","284c70"], "22":["ff9269","405d87"],
    "23":["84cbd0","28617b"], "24":["e97e64","6a4046"], "25":["fadd99","3f5577"],
    "26":["b1d5b9","3a786a"], "27":["f89d68","444573"], "28":["94cfcc","247278"],
    "29":["ffbc72","bb4a29"], "30":["ffaac1","635583"],
    GAR:["fbd37e","3c8887"], F1:["d77044","a74028"], F2:["98d2a3","38806b"],
    F3:["8cc1de","365e8f"], F4:["ffd260","566b8c"]
  };
  const rgb = hex => [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
  const palettes = Object.fromEntries(Object.entries(pigments).map(([id,p])=>[id,p.map(rgb)]));
  const flowers = {
    rose:["842840","db4c71","f79aa5","ffefca"], coral:["b22e24","ef5934","ff9872","ffecc2"],
    violet:["513964","805598","c18bdf","ffdef9"], honey:["ac5d16","eeb328","ffda38","fff7ad"],
    cream:["af885d","f6c684","fff3c8","ffffff"], blue:["2b3972","5160a1","80acf0","e4e6fa"]
  };
  const greens = {
    jar:["244523","4f801b","94b826","cce95a"],
    leto:["183d24","396514","739713","c1c736"],
    jesen:["472d24","94501b","d08218","ffd251"],
    zima:["123734","2b5946","68916f","b9d1af"]
  };
  // Each row is a small planting plan. Each successive entry marks the
  // first level at which a feature is visible. Keep the centre paths open.
  // [foot x, foot y, motif, size]. Inherited plantings grow in their place.
  const plans = {
    "01":["blue",[669,370,"urn",6],null,[671,384,"box",10],null],
    "02":["cream",[590,386,"urn",6],[523,384,"box",10],[606,369,"cypress",21],[508,349,"cypress",25]],
    "03":["honey",null,[623,319,"bowl",9],[607,281,"cypress",21],null],
    "04":["violet",[584,264,"urn",6],null,[553,239,"cypress",19],null],
    "07":["rose",[989,381,"urn",6],[1042,381,"urn",6],[1057,361,"spire",12],[979,386,"box",10]],
    "08":["honey",[919,320,"urn",6],[966,323,"bowl",8],[909,295,"cypress",21],null],
    "09":["rose",[829,270,"urn",6],null,[876,270,"cypress",22],[845,272,"bowl",7]],
    "10":["blue",[885,255,"urn",6],[915,250,"urn",6],null,[860,230,"cypress",16]],
    "11":["coral",[639,640,"bowl",8],[712,626,"cypress",25],[636,597,"cypress",24],[697,648,"arc",16]],
    "12":["violet",[565,631,"urn",6],null,[610,636,"bowl",10],[547,615,"arbour",21]],
    "13":["rose",[521,626,"spire",11],[465,613,"spire",13],[536,630,"arc",14],[481,632,"bowl",13]],
    "14":["honey",[395,651,"urn",6],[444,656,"box",12],[377,634,"round",17],[451,627,"spire",14]],
    "15":["cream",[373,590,"bowl",8],[296,590,"round",17],[353,605,"urn",6],[366,610,"spire",11]],
    "16":["violet",[315,538,"bowl",10],[385,549,"box",10],[321,526,"cypress",24],[393,520,"spire",13]],
    "17":["coral",[457,546,"urn",7],[408,549,"bowl",9],[470,532,"arbour",20],[401,512,"cypress",23]],
    "18":["blue",[457,490,"spire",10],null,[473,508,"bowl",10],[513,517,"arc",15]],
    "19":["cream",[587,522,"urn",6],[538,526,"box",9],[594,510,"cypress",24],[527,491,"spire",13]],
    "20":["rose",[657,534,"box",9],[603,534,"box",9],[662,523,"round",18],[672,522,"spire",12]],
    "21":["honey",[979,543,"urn",7],[1025,542,"urn",7],[1037,514,"round",18],[961,546,"arc",13]],
    "22":["coral",[1097,562,"urn",6],[1140,562,"urn",6],[1066,553,"shade",13],[1084,564,"bowl",9]],
    "23":["violet",[1158,558,"urn",6],[1205,560,"urn",6],[1149,525,"cypress",21],[1164,569,"bowl",8]],
    "24":["cream",[1239,549,"urn",6],[1274,547,"urn",6],[1285,550,"spire",11],[1225,551,"box",10]],
    "25":["blue",[1293,535,"urn",6],[1351,545,"urn",6],[1359,526,"round",17],[1300,550,"box",11]],
    "26":["honey",[1280,497,"urn",6],[1323,479,"bowl",8],[1318,475,"cypress",20],[1293,501,"box",9]],
    "27":["coral",[1201,466,"urn",6],null,[1204,446,"cypress",18],[1220,481,"bowl",9]],
    "28":["violet",[1140,472,"urn",6],[1202,476,"bowl",8],null,[1182,479,"box",11]],
    "29":["honey",[1071,483,"urn",6],[1139,487,"box",9],[1070,474,"cypress",21],[1087,491,"bowl",11]],
    "30":["rose",[972,484,"urn",6],[1021,477,"urn",6],[1041,470,"shade",12],[1037,484,"arc",12]],
    "GAR":["honey",[398,358,"box",9],[444,358,"box",9],[481,340,"cypress",23],[464,364,"bowl",10]],
    "F1":["coral",[1097,321,"box",8],null,[1091,306,"cypress",22],[1116,323,"bowl",10]],
    "F2":["rose",[1182,274,"urn",6],[1263,286,"box",9],[1179,264,"cypress",18],[1200,286,"bowl",9]],
    "F3":["blue",null,[1334,262,"box",9],null,[1286,266,"bowl",9]],
    "F4":["honey",[1355,239,"urn",6],[1421,240,"box",9],[1350,229,"cypress",20],[1368,244,"bowl",9]],
    "TR":["coral",[143,382,"box",9],[282,405,"box",12],[317,405,"box",14],[131,313,"arc",13]],
    "STD":["rose",[1301,419,"box",10],[1499,418,"box",10],[1251,396,"spire",12],[1539,402,"spire",12]]
  };

  // Curved edges of the individual gardens in the two southern streets.
  // Pairs of low hedges end before the gate. L5 has its own painted planting.
  const borders = {
    "11":[[632,628,631,648,657,648],[679,649,710,653,716,631]],
    "12":[[548,619,547,642,577,641],[600,640,618,644,625,623]],
    "13":[[467,604,461,638,494,636],[518,633,544,633,546,620]],
    "14":[[377,635,374,651,405,658],[429,658,454,660,460,644]],
    "15":[[290,581,294,596,309,599],[342,607,370,617,381,603]],
    "16":[[309,526,306,540,343,543],[371,544,383,546,389,532]],
    "17":[[398,540,405,554,418,553],[441,552,468,555,475,534]],
    "18":[[456,486,457,513,479,516],[504,519,523,519,526,503]],
    "19":[[529,509,526,525,550,531],[572,527,590,530,595,514]],
    "20":[[596,519,599,531,616,533],[639,535,667,538,672,520]],
    "21":[[952,530,960,546,986,546],[1010,545,1036,545,1042,532]],
    "22":[[1055,547,1066,564,1104,567],[1127,566,1149,568,1150,551]],
    "23":[[1155,561,1159,571,1171,571],[1197,569,1217,568,1218,553]],
    "24":[[1217,543,1220,553,1240,556],[1263,551,1280,555,1285,544]],
    "25":[[1290,536,1292,548,1311,549],[1337,546,1351,549,1359,534]],
    "26":[[1300,496,1321,499,1324,477]],
    "27":[[1201,451,1202,471,1220,474]],
    "28":[[1175,476,1197,480,1200,463]],
    "29":[[1070,477,1073,494,1098,493]],
    "30":[[1010,481,1042,490,1054,477]]
  };

  // Draw at three times the map resolution to keep small petal and stone
  // highlights legible when the island canvas downsamples them.
  function nursery(season,night) {
    const cache=new Map();
    const ink=hex=>{
      if(!night)return "#"+hex;
      const [r,g,b]=rgb(hex);
      return "#"+[r*.44+4,g*.48+8,b*.59+22].map(v=>Math.round(v).toString(16).padStart(2,"0")).join("");
    };
    const green=greens[season].map(ink), pine=greens[season==="zima"?"zima":"leto"].map(ink);
    function make(kind,hue) {
      const key=kind+hue;
      if(cache.has(key))return cache.get(key);
      const canvas=document.createElement("canvas");
      canvas.width=180;canvas.height=132;
      const c=canvas.getContext("2d");
      c.scale(3,3);c.translate(30,36);c.lineCap="round";
      let n=671+17*key.charCodeAt(1)+13*key.charCodeAt(key.length-1);
      const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
      const petals=flowers[hue].map(ink),stone=["724329","a3683b","ce9c63","ffe2aa"].map(ink);
      const shade=night?"#0c182f88":"#35280c77";
      function oval(x,y,a,b,color,angle=0) {
        c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fill();
      }
      function line(x,y,u,v,size,color) {
        c.lineWidth=size;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
      }
      function shadow(x,y,r) {
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,shade);g.addColorStop(1,"#251e0800");
        c.save();c.translate(x+r*.16,y);c.scale(r*1.52,r*.48);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      }
      function leaves(x,y,w,h,tones,amount){
        const grad=c.createLinearGradient(x-w*.4,y-h,x+w*.4,y+h);
        grad.addColorStop(0,tones[3]);grad.addColorStop(.4,tones[2]);grad.addColorStop(1,tones[0]);
        oval(x,y,w,h,grad);
        for(let i=0;i<amount;i++){
          const a=rand()*6.283,r=Math.sqrt(rand()),dx=Math.cos(a)*r,dy=Math.sin(a)*r;
          const light=Math.max(0,Math.min(3,Math.floor(1.9-dx*.79-dy*1.36+(rand()-.6)*2.1)));
          oval(x+dx*w,y+dy*h,.5+rand()*1.3,.36+rand()*.78,tones[light],a);
        }
      }
      function blossom(x,y,r){
        if(season==="zima"){
          // Frost on the top surface of a clipped shrub. No fruit or blossom.
          oval(x,y,r,.42*r,ink("d8e6e1"),-.22);return;
        }
        const col=season==="jesen"?[stone[0],stone[1],petals[2],stone[3]]:petals;
        oval(x+.42,y+.6,r*1.26,r,col[0]);
        oval(x-.25,y,r,r*.79,col[1]);oval(x+.56*r,y-.38*r,r*.69,r*.68,col[2]);
        oval(x-r*.43,y-r*.64,r*.54,r*.52,col[3]);
      }
      function flowersAt(x,y,w,h,amount) {
        leaves(x,y,w,h,green,28);
        for(let i=0;i<amount;i++){
          const a=i*2.39,r=Math.sqrt((i+.5)/amount);
          blossom(x+Math.cos(a)*w*r,y+Math.sin(a)*h*r-1,1+rand()*1.1);
        }
      }
      function bowl(x,y,w){
        shadow(x,y,w);
        oval(x,y,w+1,w*.44,stone[0]);oval(x,y-.8,w+1,w*.41,stone[2]);
        oval(x,y-2.2,w+1,w*.41,stone[3]);oval(x,y-2,w-.65,w*.32,stone[0]);
        for(let j=1;j<8;j++){
          const a=j*Math.PI/8;
          line(x+Math.cos(a)*w,y-1+Math.sin(a)*w*.41,x+Math.cos(a)*w,y+.3+Math.sin(a)*w*.41,.55,stone[1]);
        }
      }
      if(kind==="hedge"){
        shadow(0,0,6);leaves(0,-3.3,4.9,3.4,green,28);
        leaves(-.8,-5.7,3.7,2.1,green,10);
      }else if(kind==="bowl"){
        bowl(0,0,10);flowersAt(0,-5,9.3,4.6,14);
      }else if(kind==="box"){
        shadow(0,0,12);
        c.fillStyle=stone[0];c.fillRect(-10,-5,20,5);c.fillStyle=stone[2];c.fillRect(-9.8,-4,19.5,3);
        line(-10,-4.8,10,-4.8,1.4,stone[3]);
        for(let i=-1;i<=1;i++)flowersAt(i*6,-7.2,3.8,3.4,5);
      }else if(kind==="urn"){
        shadow(0,0,8);
        oval(0,-1,5,1.4,stone[0]);oval(0,-2,4.5,1,stone[2]);
        oval(0,-7,5.9,5.8,stone[0]);oval(-.7,-7,5.1,5.6,stone[1]);
        oval(-2,-7,2.4,4.4,stone[2]);oval(0,-11,6.8,2,stone[3]);
        flowersAt(0,-14,7.8,4.9,11);
      }else if(kind==="cypress"){
        shadow(0,0,6);line(0,0,0,-12,2.5,stone[0]);
        for(let j=0;j<5;j++)leaves(0,-8-j*4.2,4.8-j*.76,5.6,pine,20);
        flowersAt(1,-2,5.2,2.2,5);
      }else if(kind==="round"){
        bowl(0,0,8);line(0,-1,0,-19,2.8,stone[0]);line(-.6,-2,-.6,-17,.95,stone[2]);
        leaves(0,-18,9.5,8,green,112);leaves(-3.2,-22,5.8,4.5,green,29);
        flowersAt(0,-3,6,2.2,6);
      }else if(kind==="arbour"){
        shadow(0,0,13);
        for(const x of [-9,9]){
          line(x,0,x,-18,3,stone[0]);line(x-.6,-1,x-.6,-18,1.5,stone[3]);
          flowersAt(x,-3,4.8,4,7);
        }
        for(let j=0;j<13;j++){
          const a=j*Math.PI/12,x=9*Math.cos(a),y=-17-7*Math.sin(a);
          leaves(x,y,3.9,3.2,green,9);
          for(let k=0;k<3;k++)blossom(x+rand()*2.2,y+rand()*4-2,1.45);
        }
      }else if(kind==="shade"){
        shadow(0,0,12);
        oval(0,0,12,4.4,stone[0]);oval(0,-1,12,4.4,stone[2]);oval(0,-1,10.5,3.8,stone[3]);
        oval(1,-2,9,3,shade);oval(0,-3,6,2.6,stone[3]);line(0,-1,0,-18,1.8,stone[0]);
        for(const x of [-7,7]){
          line(x,-1,x,-5,1.7,stone[0]);oval(x,-3,2.7,1.4,stone[1]);oval(x,-4,2.6,1.2,petals[2]);
        }
        const point=i=>[12*Math.cos(i*Math.PI/6),-15+4.4*Math.sin(i*Math.PI/6)];
        for(let j=0;j<12;j++){
          const [x,y]=point(j),[u,v]=point(j+1),col=j%2?petals[1]:ink("fff1cb");
          c.fillStyle=col;c.beginPath();c.moveTo(0,-21);c.lineTo(x,y);c.lineTo(u,v);c.closePath();c.fill();
          line(x,y,u,v,1.4,col);
        }
        oval(0,-21,1.1,1,stone[3]);
      }else if(kind==="arc"){
        for(let j=0;j<7;j++){
          const x=(j-3)*4,y=-.6*(j-3)**2;
          shadow(x,y,5);flowersAt(x,y-4,4.5,3.6,j%2?3:6);
        }
      }else if(kind==="spire"){
        shadow(0,0,9);leaves(0,-4,10,4.4,green,56);
        for(let j=-3;j<=3;j++){
          const x=j*2.5,h=10+rand()*10;
          line(x,-3,x*1.25,-h,1.15,green[1]);
          for(let k=0;k<4;k++)blossom(x*1.25+(k%2?-.7:.7),-h+k*1.9,.94+k*.26);
        }
      }
      cache.set(key,canvas);
      return canvas;
    }
    function border(c,[x0,y0,u,v,x1,y1]){
      const hedge=make("hedge","cream");
      const steps=Math.ceil((Math.hypot(u-x0,v-y0)+Math.hypot(x1-u,y1-v))/3.4);
      for(let j=0;j<=steps;j++){
        const t=j/steps,b=1-t,x=b*b*x0+2*b*t*u+t*t*x1,y=b*b*y0+2*b*t*v+t*t*y1;
        const s=.72+.12*Math.cos(3.13*x+y);
        c.drawImage(hedge,x-30*s,y-36*s,60*s,44*s);
      }
    }
    const nominal={cypress:29,round:22,arbour:24,urn:14,spire:16,arc:16};
    function plant(c,hue,[x,y,kind,size],age){
      const scale=size*(.82+.061*age)/(nominal[kind] || 11);
      const sprite=make(kind,hue);
      // A broken edge of grass around plantings ties the new beds to the
      // meadow. Keep shop terraces paved and their thresholds unobstructed.
      if(y>425 && x<730 && age>=2 && (y<536 || y>575)){
        c.save();c.translate(x,y-2);c.scale(1,.34);
        const lawn=c.createRadialGradient(0,0,1,0,0,17);
        lawn.addColorStop(0,green[0]+"ab");lawn.addColorStop(.54,green[2]+"4a");
        lawn.addColorStop(1,green[2]+"00");
        c.fillStyle=lawn;c.fillRect(-17,-17,34,34);c.restore();
      }
      c.globalAlpha=.94;
      c.drawImage(sprite,x-30*scale,y-36*scale,60*scale,44*scale);
      c.globalAlpha=1;
    }
    return {border,plant};
  }

  // Work from the individual painted facade, not a rectangle of the island.
  // Glazing, deep shadows, greenery, stone paving and transparent pixels keep
  // their original colours. The shop's custom colour takes precedence.
  function pigment(source,item,level,night) {
    const {id,u,v,w,h}=item;
    const [wall,roof]=palettes[id];
    // Give each facade a stable bitmap. WebKit may defer consuming these
    // draws until compositing and otherwise reuse the final facade on every lot.
    const imageCanvas=document.createElement("canvas");
    imageCanvas.width=w;imageCanvas.height=h;
    const tile=imageCanvas.getContext("2d",{willReadFrequently:true});
    tile.drawImage(source,u,v,w,h,0,0,w,h);
    const image=tile.getImageData(0,0,w,h),d=image.data;
    const tower=Number(id)<11, industrial=!Number(id);
    const roofLine=h*(industrial ? .39 : tower ? .19 : .30);
    const weight=[0,.5,.61,.65,.58][level];
    const apex=id==="05" || id==="09" || id==="10" || id==="04";
    for(let i=0;i<d.length;i+=4){
      const x=(i/4)%w, y=Math.floor(i/(w*4));
      const r=d[i],g=d[i+1],b=d[i+2],a=d[i+3];
      d[i+3]=0;
      if(a<90 || y>h*(tower ? .93 : .86))continue;
      if(id==="15" && (x<w*.34 || x>w*.66))continue; // keep the seasonally pruned trees
      if(id==="F1" && y<20 && x<25)continue; // moving chimney plume
      const light=(r*.34+g*.53+b*.13);
      if(light<(night?31:65))continue;
      const upper=y<roofLine;
      const clay=g<r*.73 && b<g*.85;
      const masonry=r>g*1.03 && g>b*.98;
      const slate=b>r*1.03 && b>g*.95;
      if(night){
        if(b>r*1.62 || g>r*1.28 || r>g*1.25)continue;
      }else if(!masonry && !(upper && slate) && !(industrial && b>=r && b>g))continue;
      const metal=apex && level>=3 && !upper && Math.abs(x-w*.5)<w*.36 && light>(night?70:162);
      const roofTile=upper && (slate || (clay && !tower && Number(id)<21)) && !industrial;
      const tint=roofTile?roof:wall;
      // Light sandstone ribs, cool glass and copper step back towards the
      // existing crown. No extra floors outside the approved silhouette.
      const band=metal ? Math.pow(Math.cos((x-w*.5)*Math.PI/(w*.145)),8)*.26 : 0;
      const value=light/(tint[0]*.34+tint[1]*.53+tint[2]*.13);
      for(let j=0;j<3;j++){
        const channel=night ? [.9,.92,1.17][j] : 1;
        d[i+j]=value*(tint[j]*(1-band)+[255,226,151][j]*band)*channel*(roofTile ? .96 : 1.025);
      }
      d[i+3]=a*weight*(night ? .52 : 1)*(industrial ? .57 : 1)*(tower && !apex ? .78 : 1);
    }
    tile.putImageData(image,0,0);
    return imageCanvas;
  }

  // Two existing storefront sprites are split across a row of paving.
  // Continue the painted doorjambs down to their stone steps, confined to
  // the shop front. Keep the pavement and selection mask as authored.
  function threshold(c,source,item,level,night) {
    const {id,x,y,u,v}=item;
    const yellowAwning=id==="27";
    const [left,right,top,bottom]=yellowAwning ?
      [[1222,1245,461,463],[1218,1246,460,463],[1213,1244,458,462],[1211,1243,459,462]][level-1]:
      [[1143,1184,456,459],[1144,1184,453,458],[1146,1184,454,458],[1145,1185,454,458]][level-1];
    // Repeat the lintel's last continuous row only in the horizontal seam.
    c.drawImage(source,u+left-x,v+top-y-1,right-left,1,left,top,right-left,bottom-top);
    c.fillStyle=night?"#15193161":"#4d321944";
    c.fillRect(left,bottom-1,right-left,1);
    c.fillStyle=night?"#a59c84":"#f5dab0";
    c.fillRect(left,bottom,right-left,1);
  }

  // Use solid runs from the existing bit masks. Antialiased edges alone
  // would let new paint bleed into a protected plot or the player's house.
  function runs(f,hit,draw) {
    for(let y=f.y;y<f.y+f.h;y++){
      let x=f.x;
      while(x<f.x+f.w){
        if(!hit(f,x,y)){x++;continue;}
        const start=x++;
        while(x<f.x+f.w && hit(f,x,y))x++;
        draw(start,y,x-start,1);
      }
    }
  }

  function paint(model,ground,sheet,hit) {

    const {front,levels,options,night,scene}=model;
    const built=front.filter(f=>(plans[f.id] || palettes[f.id]) && levels[f.id]>=1 && levels[f.id]<5);
    if(!built.length)return;
    const selected=MestoTovar.selectedSeason(options.items);
    const season=selected || (options.winter?"zima":"leto");
    const {plant,border}=nursery(season,night);
    const layer=document.createElement("canvas");
    layer.width=MESTO_DATA.w;layer.height=MESTO_DATA.h;
    const c=layer.getContext("2d");
    const beds=[];
    for(const f of built){
      if(!plans[f.id])continue;
      const level=levels[f.id], [hue,...features]=plans[f.id];
      if(level===4 && borders[f.id])for(const bed of borders[f.id])border(c,bed);
      for(let i=0;i<level;i++)if(features[i])beds.push({hue,plot:features[i],age:level-i});
    }
    beds.sort((a,b)=>a.plot[1]-b.plot[1]);
    for(const {hue,plot,age} of beds)plant(c,hue,plot,age);

    // Keep the original paving open and composite back-to-front. Neighbouring
    // towers, the player's house and public features mask the decoration.
    const clear=f=>{
      c.globalCompositeOperation="destination-out";
      c.drawImage(sheet(f),f.u,f.v,f.w,f.h,f.x,f.y,f.w,f.h);
      c.globalCompositeOperation="source-over";
    };
    for(const f of ground)if(f.key.endsWith("/path") || f.key.endsWith("-vstup"))clear(f);
    for(const f of front){
      clear(f);
      if((f.id==="27" || f.id==="28") && levels[f.id]<5 && !f.obnoveny)threshold(c,sheet(f),f,levels[f.id],night);
      if(!palettes[f.id] || !levels[f.id] || levels[f.id]>=5 || (options.color && Number(f.id)))continue;
      const tile=pigment(sheet(f),f,levels[f.id],night);
      c.drawImage(tile,f.x,f.y);
    }
    const erase=c.clearRect.bind(c);
    for(const f of front){
      if(f.id==="06" || f.key.endsWith("/5/body") || (options.color && /^\d{2}$/.test(f.id)))runs(f,hit,erase);
    }
    for(const site of options.staveniska || []){
      if(site.stoji)continue;
      const anchor=MESTO_DATA.objects[site.id]?.anchor || PODKLADY_STAVBY.parky[site.id]?.kotva;
      if(anchor)c.clearRect(anchor[0]-29,anchor[1]-31,58,35);
    }
    scene.getContext("2d").drawImage(layer,0,0);return layer;
  }
  return {paint};
})();
