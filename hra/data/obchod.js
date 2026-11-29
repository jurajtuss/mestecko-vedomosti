"use strict";
const MestoTovar = (() => {
  const groups = [
    ["Dekorácie","Decorations",[
      ["lavicka","Lavička","Bench",400,0],["lampa","Lampy na námestí","Square lamps",400,1],
      ["zahon","Kvetinový záhon","Flower bed",500,2],["ovocny_strom","Ovocný strom","Fruit tree",500,3],
      ["fontana","Malá fontána","Little fountain",1200,4],["socha","Socha","Statue",1800,5]]],
    ["Postavička","Character",[
      ["ciapka","Čiapka","Cap",500,12],["tricko","Tričko","T-shirt",500,12],["okuliare","Okuliare","Glasses",600,12],["kostym","Kostým astronauta","Astronaut suit",4000,13]]],
    ["Auto","Car",[
      ["lak","Zlatý lak","Gold paint",600,10],["nalepky","Nálepky","Decals",800,10],["disky","Zlaté disky","Gold rims",1200,10],
      ["podsvietenie","Svetlá pod autom","Underglow lights",2000,10],["karoseria","Karoséria formuly","Formula body",3500,11]]],
    ["Štadión","Stadium",[
      ["dres","Nový dres tímu","Team kit",1200,15],["tribuny","Farba tribún","Seat colours",1500,15],
      ["ohnostroj","Ohňostroj po výhre","Victory fireworks",2500,15],["maskot","Maskot","Mascot",3500,14]]],
    ["Mesto","Town",[
      ["strechy","Farby striech","Roof colours",2000,-1],["noc","Nočné osvetlenie","Decorative night lights",4000,-1],
      ["jar","Jarná téma","Spring theme",5000,-1],["leto","Letná téma","Summer theme",5000,-1],
      ["jesen","Jesenná téma","Autumn theme",5000,-1],["zima","Zimná téma","Winter theme",5000,-1],
      ["balon","Teplovzdušný balón","Hot-air balloon",6000,6],["plaz","Pláž s majákom","Lighthouse beach",8000,7],
      ["lanovka","Lanovka","Cable car",10000,8],["raketa","Raketa","Rocket",15000,9]]]
  ];
  const items=groups.flatMap(([sk,en,entries],group)=>entries.map(([id,skName,enName,price,sprite])=>({id,group,name:[skName,enName],price,sprite})));
  const colors=["#dfb68a","#e0a196","#edca87","#c1cc94","#97c8b6","#99bddb","#afa4ce","#d3ccc0"];
  const seasons=["jar","leto","jesen","zima"];
  function selectedSeason(items){
    return seasons.find(id=>items?.[id]) || null;
  }
  return {groups,items,colors,seasons,selectedSeason};
})();
