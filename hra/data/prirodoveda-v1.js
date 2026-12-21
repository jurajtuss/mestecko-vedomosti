"use strict";
// Bounded exact-language Science supplement. Original bank is loaded separately.
const MestoPrirodovedaBank = (() => {
  const PREFIX="prirodoveda/atlas-v1/";
  const CODES=Object.freeze(["sk","en","de","ru","zh-Hans","ja","hi"]);
  const isId=id=>typeof id==="string"&&id.startsWith(PREFIX);
  const isGrade=n=>Number.isInteger(n)&&n>=1&&n<=4;
  const isLevel=n=>Number.isInteger(n)&&n>=1&&n<=9;
  const isCode=code=>CODES.includes(code);
  const text=(s,n)=>typeof s==="string"&&s===s.trim()&&s.length>0&&s.length<=n;
  const normalized=s=>s.normalize("NFKC").trim().replace(/\s+/gu," ").toLowerCase();
  const valid=t=>Array.isArray(t)&&t.length===3&&text(t[0],320)&&Array.isArray(t[1])&&t[1].length===4&&
    t[1].every(x=>text(x,110))&&new Set(t[1].map(normalized)).size===4&&text(t[2],380);
  function locale(settings){
    if(!settings||settings.zvolenyJazyk===false)return null;
    const code=settings.jazykRozhrania??settings.jazyk;
    return isCode(code)?code:null;
  }
  const bank=typeof PRIRODOVEDA_ATLAS_V1_DATA==="undefined"?null:PRIRODOVEDA_ATLAS_V1_DATA;
  const cells=new Map(),index=new Map();
  for(let grade=1;grade<=4;grade++){
    const base=bank?.grades?.[String(grade)];
    if(!Array.isArray(base)||base.length<40)continue;
    const extra=typeof PRIRODOVEDA_A2==='undefined'?[]:(PRIRODOVEDA_A2[grade]??[]);
    if(!Array.isArray(extra)||extra.length!==0&&(grade>4||extra.length!==40))continue;
    const rows=base.concat(extra);
    const local=new Map(),prompts=Object.fromEntries(CODES.map(code=>[code,new Set()]));
    for(const row of rows){
      const slug=row?.id;
      if(typeof slug!=="string"||!/^[a-z0-9][a-z0-9-]{2,63}$/.test(slug)||!row.texts||
        Object.keys(row.texts).length!==CODES.length||local.has(slug)||
        !CODES.every(code=>Object.hasOwn(row.texts,code)&&valid(row.texts[code])&&
          !prompts[code].has(normalized(row.texts[code][0]))))break;
      for(const code of CODES)prompts[code].add(normalized(row.texts[code][0]));
      if(slug.startsWith("a2-")&&![5,6].includes(row.minLevel))break;
      local.set(slug,row);
    }
    // Never serve a partial locale or cells with internally repeated prompts.
    if(local.size!==rows.length)continue;
    const ids=[];
    for(const [slug,row] of local){
      const id=PREFIX+"g"+grade+"/"+slug;
      ids.push(id);index.set(id,{grade,translations:row.texts,minLevel:row.minLevel??1});
    }
    cells.set(grade,Object.freeze(ids));
  }
  function tasks(grade,level,code) {
    if(!isGrade(grade)||!isLevel(level)||!isCode(code))return [];
    return (cells.get(grade)??[]).filter(id=>index.get(id).minLevel<=level)
      .map(idOtazky=>({idOtazky,uroven:level,narocnost:index.get(idOtazky).minLevel===6?2:1}));
  }
  function view(id,code) {
    if(!isCode(code))return null;
    const row=index.get(id),item=row?.translations[code];
    if(!item)return null;
    const [prompt,options,why]=item;
    return {sourceLang:code,prompt,answers:[options[0]],options:[...options],why,required:1};
  }
  return Object.freeze({isId,locale,tasks,view});
})();
