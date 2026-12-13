"use strict";
// Atlas coordinates use the unscaled Blender render. Routes below use room pixels.
const PET_ART = {
  psik: {src:"animacia/psik.webp",w:240,h:184,base:151,stride:64.0,
    cells:{pokoj:[0,20],vstan:[20,10],krok:[30,32],rozbeh:[62,6],zastav:[68,6],skok:[74,12],cuch:[86,16],obrat:[102,20]}},
  macka: {src:"animacia/macka.webp",w:256,h:160,base:132,stride:64,
    cells:{pokoj:[0,20],vstan:[20,16],krok:[36,32],rozbeh:[68,6],zastav:[74,6],skok:[80,12],cuch:[92,22],obrat:[114,20]}},
  skrecok: {src:"animacia/skrecok.webp",w:144,h:112,base:91,stride:36.0,
    cells:{pokoj:[0,20],krok:[20,16],rozbeh:[36,4],zastav:[40,4],skok:[44,12],cuch:[56,16],obrat:[72,20],cisti:[92,18]}},
  papagaj: {src:"animacia/papagaj.webp",w:144,h:144,base:106,stride:0,
    cells:{pokoj:[0,18],hlada:[18,24],kridla:[42,16],prelet:[58,10]}},
  rybicky: {src:"animacia/rybicky.webp",w:104,h:72,base:36,stride:0,
    cells:{plav0:[0,16],obrat0:[16,16],plav1:[32,16],obrat1:[48,16],plav2:[64,16],obrat2:[80,16]}},
};
// Floor rectangles constrain contact points. The zone also includes the head,
// tail and the arc over the lip. Higher furniture is already part of the background.
const PET_ROUTES = (()=>{
  const routes={};
  function floor(level,room,id,home,landing,scale,cycles,zone,edge,feet){
    routes['L'+level+'/'+room+'/pozadie.webp']={id,home,landing,scale,cycles,zone,
      bed:!!edge,edge,feet,ground:[zone[0],landing[1]-10,zone[2],landing[1]+10]};
  }
  const garden={jablon:22,zahon:9,zrazkomer:9,jazierko:11,'slnecne-hodiny':15};
  floor(1,'zahrada','psik',[508,763],[508,763],.87,[4,3,5],[115,614,617,788],null,garden);
  floor(2,'zahrada','psik',[507,806],[507,806],.87,[4,3,5],[112,659,615,832],null,garden);
  for(const [level,cx] of [[3,1266],[4,1265],[5,1266]]){
    floor(level,'predsien','psik',[cx,935],[1148,963],.96,[4,3,5],
      [712,735,1382,990],[940,.005,74],{kolobezka:10});
  }
  floor(1,'spalna','macka',[1064,802],[953,915],.875,[4,3,5],
    [545,633,1180,945],[806,.0046,72],{});
  for(const [level,y] of [[2,938],[3,944],[4,948],[5,940]]){
    floor(level,'spalna','macka',[1097,853],[971,y],.89,[4,3,5],
      [559,670,1214,978],[858,.0045,74],{});
  }
  for(const level of [1,2,3,4,5]){
    const first=level===1;
    routes['L'+level+'/detska/pozadie.webp']=first?
      {id:'skrecok',home:[755,747],scale:.46,wheel:[840,701,32],rim:[840,732],
        zone:[710,650,886,769],cycles:[4]}:
      {id:'skrecok',home:[780,849],scale:.37,wheel:[845,812,23],rim:[845,834],
        zone:[748,779,881,860],cycles:[4]};
    const y=[0,521,535,535,543,543][level],cx=first?1339:1324;
    routes['L'+level+'/kuchyna/pozadie.webp']={
      id:'papagaj',home:[cx,y],scale:first ? .535:.445,perch:first?20:16,
      bars:first?[30,49,76,101,117]:[23,39,63,84,98],
      zone:[cx-(first?54:46),y-(first?71:62),cx+(first?54:46),y+(first?31:24)]};
    const surface=[0,471,495,481,486,487][level];
    const water=first?[887,surface,1000,526]:[878,surface,972,surface+46];
    routes['L'+level+'/obyvacka/pozadie.webp']={id:'rybicky',water,zone:water,
      home:[(water[0]+water[2])/2,(water[1]+water[3])/2],scale:first ? .394:.333};
  }
  return routes;
})();
