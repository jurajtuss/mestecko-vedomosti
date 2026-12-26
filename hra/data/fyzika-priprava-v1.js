"use strict";

const MestoFyzikaPripravaBank = (() => {
  const PREFIX="fyzika-priprava/atlas-v1/";
  const CODES=Object.freeze(["sk","en","de","ru","zh-Hans","ja","hi"]);
  const n=s=>s.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu," ");
  const text=(s,max)=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=max;
  function rawFor(grade){
    if(grade===5)return typeof FYZIKA_PRIPRAVA_V1_DATA==="undefined"?null:FYZIKA_PRIPRAVA_V1_DATA;
    if(grade===6)return typeof FYZIKA_PRIPRAVA_G6_V1_DATA==="undefined"?null:FYZIKA_PRIPRAVA_G6_V1_DATA;
    if(grade===7)return typeof FYZIKA_PRIPRAVA_G7_V1_DATA==="undefined"?null:FYZIKA_PRIPRAVA_G7_V1_DATA;
    if(grade===8)return typeof FYZIKA_PRIPRAVA_G8_V1_DATA==="undefined"?null:FYZIKA_PRIPRAVA_G8_V1_DATA;
    if(grade===9)return typeof FYZIKA_PRIPRAVA_G9_V1_DATA==="undefined"?null:FYZIKA_PRIPRAVA_G9_V1_DATA;
    return null;
  }
  function verify(rows,grade){
    const prefix=PREFIX+"g"+grade+"/";
    if(!Array.isArray(rows)||rows.length!==(grade===8?82:grade===7?77:100))return null;
    const extra=typeof VLNA1_B==="undefined"?[]:(VLNA1_B.f[grade]??[]);
    if(extra.length&&extra.length!==30)return null;
    rows=rows.concat(extra);
    const all=new Map(), seen=Object.fromEntries(CODES.map(code=>[code,new Set()]));
    for(const row of rows){
      const slug=row?.id, translations=row?.texts;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,63}$/).test(slug)||
        all.has(prefix+slug)||!translations||Object.keys(translations).length!==7)return null;
      const verified={};
      for(const code of CODES){
        const t=translations[code];
        if(!Array.isArray(t)||t.length!==3)return null;
        const [p,o,w]=t;
        if(!text(p,170)||!Array.isArray(o)||o.length!==4||!o.every(s=>text(s,85))||
          new Set(o.map(n)).size!==4||!text(w,280)||seen[code].has(n(p)))return null;
        seen[code].add(n(p));verified[code]=[p,[...o],w];
      }
      all.set(prefix+slug,verified);
    }
    return all;
  }
  const banks=new Map();
  function bankFor(grade){
    if(banks.has(grade))return banks.get(grade);
    const raw=rawFor(grade);
    if(!raw)return null;
    const built=verify(raw,grade);
    if(built)banks.set(grade,built);
    return built;
  }
  function locale(conf){
    if(!conf||conf.zvolenyJazyk!==true)return null;
    const code=conf.jazykRozhrania===undefined?conf.jazyk:conf.jazykRozhrania;
    return CODES.includes(code)&&conf.jazyk===(code==="sk"?"sk":"en")?code:null;
  }
  const allowed=(g,u,l)=>(g===5||g===6||g===7||g===8||g===9)&&Number.isInteger(u)&&u>=1&&u<=9&&CODES.includes(l);
  const eligible=(id,g,u,conf)=>!id.includes("/b-")||MestoPrahPredmetov.unlocked("fyzika",g,u,conf);
  function task(id,g,u,l,conf){
    return allowed(g,u,l)&&bankFor(g)?.has(id)&&eligible(id,g,u,conf)?{idOtazky:id,uroven:u,narocnost:1}:null;
  }
  function tasks(g,u,l,conf,attained=u){
    const bank=allowed(g,u,l)?bankFor(g):null;
    // A bonus can target the next level before the player reaches it.
    const available=Math.min(u,attained);
    return bank?[...bank.keys()].filter(id=>eligible(id,g,available,conf)).map(idOtazky=>({idOtazky,uroven:u,narocnost:1})):[];
  }
  function view(id,code){
    const grade=typeof id==="string"&&id.startsWith(PREFIX)?Number(id.charAt(PREFIX.length+1)):0;
    const t=CODES.includes(code)?bankFor(grade)?.get(id)?.[code]:null;
    return t?{sourceLang:code,prompt:t[0],options:[...t[1]],answers:[t[1][0]],why:t[2],required:1}:null;
  }
  return Object.freeze({locale,task,tasks,view});
})();
