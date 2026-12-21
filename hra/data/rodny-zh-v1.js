"use strict";
// Additional Simplified Chinese mother-tongue questions for construction only.
const MestoRodnyZhBank = (() => {
  const PREFIX="rodny-zh/atlas-v1/";
  const GRADE_COUNTS=Object.freeze({"1":67,"2":61,"3":61,"4":61,"5":60,"6":63,"7":75,"8":75,"9":75});
  const FAMILIES=Object.freeze(["vocabulary","grammar","reading","dialogue","sentence","meaning"]);
  const isId=id=>typeof id==="string"&&id.startsWith(PREFIX);
  const isLevel=n=>Number.isInteger(n)&&n>=1&&n<=9;
  const text=(s,n)=>typeof s==="string"&&s===s.trim()&&s.length>0&&s.length<=n;
  const norm=s=>s.normalize("NFKC").replace(/\s+/gu," ").toLowerCase();
  function locale(settings){
    return settings?.jazyk==="en" && settings.jazykRozhrania==="zh-Hans" && settings.zvolenyJazyk===true?"zh-Hans":null;
  }
  const bank=typeof RODNY_ZH_ATLAS_V1_DATA==="undefined"?null:RODNY_ZH_ATLAS_V1_DATA;
  const validSource=typeof bank?.version==="string" && /^RODNY-ZH-V1-[0-9a-f]{64}$/.test(bank.version);
  const cells=new Map(),index=new Map();
  for(const grade of Object.keys(GRADE_COUNTS).map(Number)){
    const base=validSource?bank.grades?.[String(grade)]:null;
    if(!Array.isArray(base)||base.length!==GRADE_COUNTS[grade])continue;
    const extra=typeof VLNA1_B==="undefined"?[]:(VLNA1_B.zh[grade]??[]);
    if(extra.length&&extra.length!==30)continue;
    const rows=base.concat(extra);
    const local=new Map(),prompts=new Set(),families=new Set();
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.["zh-Hans"];
      if(typeof slug!=="string"||!/^[a-z0-9][a-z0-9-]{2,63}$/.test(slug)||
        !FAMILIES.includes(row.family)||local.has(slug)||
        !set||!Object.hasOwn(set,"zh-Hans")||Object.keys(set).length!==1||
        !Array.isArray(item)||item.length!==3||!text(item[0],240)||!text(item[2],300)||
        !Array.isArray(item[1])||item[1].length!==4||!item[1].every(s=>text(s,100))||
        new Set(item[1].map(norm)).size!==4||prompts.has(norm(item[0])))break;
      prompts.add(norm(item[0]));families.add(row.family);local.set(slug,item);
    }
    // A malformed grade never introduces a partial or borrowed bank.
    if(local.size!==rows.length||families.size<5)continue;
    const ids=[];
    for(const [slug,item] of local){
      const id=PREFIX+"g"+grade+"/"+slug;
      ids.push(id);index.set(id,item);
    }
    cells.set(grade,Object.freeze(ids));
  }
  const reviewCounts=Object.freeze({1:6,2:6,3:6,4:6,5:3,6:3});
  const reviews=typeof RODNY_ZH_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_ZH_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(reviewCounts)){
    const grade=Number(gradeText), prior=cells.get(grade), rows=reviews?.[gradeText];
    if(!prior||!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id)[0])));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.["zh-Hans"], id=PREFIX+"g"+grade+"/review-zh-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"zh-Hans")||
        !Array.isArray(item)||item.length!==3||!text(item[0],240)||!text(item[2],300)||
        !Array.isArray(item[1])||item[1].length!==4||!item[1].every(s=>text(s,100))||
        new Set(item[1].map(norm)).size!==4||prompts.has(norm(item[0])))break;
      prompts.add(norm(item[0]));local.set(id,item);
    }
    if(local.size!==rows.length)continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  function tasks(grade,level,code) {
    if(code!=="zh-Hans"||!isLevel(level))return [];
    return (cells.get(grade)??[]).map(idOtazky=>({idOtazky,uroven:level,narocnost:1}));
  }
  function view(id,code) {
    if(code!=="zh-Hans"||!index.has(id))return null;
    const [prompt,options,why]=index.get(id);
    return {sourceLang:"zh-Hans",prompt,answers:[options[0]],options:[...options],why,required:1};
  }
  return Object.freeze({isId,locale,tasks,view});
})();
