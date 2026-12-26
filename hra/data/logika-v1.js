"use strict";
// Bounded exact-language Logic supplement. Original bank is loaded separately.
const MestoLogikaBank = (() => {
  const PREFIX="logika-nove/atlas-v1/";
  const FAMILIES=Object.freeze(["series","classify","order","deduction","space","conditions"]);
  const CODES=Object.freeze(["sk","en","de","ru","zh-Hans","ja","hi"]);
  const isId=id=>typeof id==="string"&&id.startsWith(PREFIX);
  const isGrade=n=>Number.isInteger(n)&&n>=1&&n<=9;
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
  const cells=new Map(),index=new Map();
  const firstLocales=Object.freeze(["de","ru","zh-Hans","ja","hi"]);
  const firstIds=[];
  let built=false;
  function ensureBuilt(){
    if(built)return true;
    const bank=typeof LOGIKA_ATLAS_V1_DATA==="undefined"?null:LOGIKA_ATLAS_V1_DATA;
    if(!bank)return false;
    built=true;
    for(let grade=1;grade<=9;grade++){
      const base=bank?.grades?.[String(grade)];
      if(!Array.isArray(base)||base.length!==70)continue;
      const extra=typeof LOGIKA_A2==='undefined'?[]:(LOGIKA_A2.grades[grade]??[]);
      if(!Array.isArray(extra)||extra.length!==0&&(grade>4||extra.length!==40))continue;
      const rows=base.concat(extra);
      const local=new Map(),families=new Set(),prompts=Object.fromEntries(CODES.map(code=>[code,new Set()]));
      for(const row of rows){
        const slug=row?.id;
        if(typeof slug!=="string"||!/^[a-z0-9][a-z0-9-]{2,63}$/.test(slug)||!FAMILIES.includes(row.family)||!row.texts||
          Object.keys(row.texts).length!==CODES.length||local.has(slug)||
          !CODES.every(code=>Object.hasOwn(row.texts,code)&&valid(row.texts[code])&&
            !prompts[code].has(normalized(row.texts[code][0]))))break;
        for(const code of CODES)prompts[code].add(normalized(row.texts[code][0]));
        families.add(row.family);local.set(slug,row);
      }
      // Never serve a partial locale or cells with internally repeated prompts.
      if(local.size!==rows.length||families.size<4)continue;
      const ids=[];
      for(const [slug,row] of local){
        const id=PREFIX+"g"+grade+"/"+slug;
        ids.push(id);index.set(id,{grade,family:row.family,translations:row.texts});
      }
      cells.set(grade,Object.freeze(ids));
    }
    const first=typeof LOGIKA_FIRST_EXTRA_DATA==="undefined"?null:LOGIKA_FIRST_EXTRA_DATA;
    if(Array.isArray(first)&&first.length===5){
      const checked=new Map(), families=new Set();
      const seen=Object.fromEntries(firstLocales.map(code=>[code,new Set((cells.get(1)??[]).map(id=>normalized(index.get(id).translations[code][0])))]));
      for(const row of first){
        const slug=row?.id, family=typeof slug==="string"?slug.split("-")[0]:null;
        const id=PREFIX+"g1/review-g1-"+slug;
        if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||!FAMILIES.includes(family)||
          index.has(id)||checked.has(id)||!row.texts||Object.keys(row.texts).length!==firstLocales.length||
          !firstLocales.every(code=>Object.hasOwn(row.texts,code)&&valid(row.texts[code])&&!seen[code].has(normalized(row.texts[code][0]))))break;
        for(const code of firstLocales)seen[code].add(normalized(row.texts[code][0]));
        families.add(family);
        checked.set(id,{grade:1,family,translations:row.texts});
      }
      if(checked.size===5&&families.size===5)for(const [id,row] of checked){firstIds.push(id);index.set(id,row);}
    }
    return true;
  }
  function tasks(grade,level,code) {
    ensureBuilt();
    if(!isGrade(grade)||!isLevel(level)||!isCode(code))return [];
    const ids=cells.get(grade)??[];
    return (grade===1&&firstLocales.includes(code)?[...ids,...firstIds]:ids).map(idOtazky=>({idOtazky,uroven:level,narocnost:1}));
  }
  function view(id,code) {
    ensureBuilt();
    if(!isCode(code))return null;
    const row=index.get(id),item=row?.translations[code];
    if(!item)return null;
    const [prompt,options,why]=item;
    return {sourceLang:code,prompt,answers:[options[0]],options:[...options],why,required:1};
  }
  const family=id=>{ensureBuilt();return index.get(id)?.family??null;};
  return Object.freeze({isId,locale,tasks,view,family});
})();
