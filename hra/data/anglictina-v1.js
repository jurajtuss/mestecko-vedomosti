"use strict";
// Slovak construction-English supplement. The instructions are in Slovak.
// A question can use English or Slovak choices according to the exercise.
const MestoAnglictinaBank = (() => {
  const PREFIX="anglictina-nova/atlas-v1/";
  const GRADE_COUNTS=Object.freeze({"1":65,"2":34,"3":80,"4":62,"5":80,"6":58,"7":80,"8":66,"9":58});
  const FAMILIES=Object.freeze(["vocabulary","grammar","reading","dialogue","sentence","meaning"]);
  const isId=id=>typeof id==="string"&&id.startsWith(PREFIX);
  const isLevel=n=>Number.isInteger(n)&&n>=1&&n<=9;
  const text=(s,n)=>typeof s==="string"&&s===s.trim()&&s.length>0&&s.length<=n;
  const norm=s=>s.normalize("NFKC").replace(/\s+/gu," ").toLowerCase();
  function locale(settings){
    return settings?.jazyk==="sk" && settings.zvolenyJazyk!==false &&
      (settings.jazykRozhrania??settings.jazyk)==="sk"?"sk":null;
  }
  const bank=typeof ANGLICTINA_ATLAS_V1_DATA==="undefined"?null:ANGLICTINA_ATLAS_V1_DATA;
  const validSource=typeof bank?.version==="string" && /^ANGLICTINA-V1-[0-9a-f]{64}$/.test(bank.version);
  const cells=new Map(),index=new Map();
  for(let grade=1;grade<=9;grade++){
    const base=validSource?bank.grades?.[String(grade)]:null;
    if(!Array.isArray(base)||base.length!==GRADE_COUNTS[grade])continue;
    const extra=typeof VLNA1_B==="undefined"?[]:(VLNA1_B.esl[grade]??[]);
    if(extra.length&&extra.length!==30)continue;
    const rows=base.concat(extra);
    const local=new Map(),prompts=new Set(),families=new Set();
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.sk;
      if(typeof slug!=="string"||!/^[a-z0-9][a-z0-9-]{2,63}$/.test(slug)||
        !FAMILIES.includes(row.family)||local.has(slug)||
        !set||!Object.hasOwn(set,"sk")||Object.keys(set).length!==1||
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
  const reviewCounts=Object.freeze({4:38,6:42,8:2,9:42});
  const reviews=typeof ANGLICTINA_EXTRA_REVIEW_DATA==="undefined"?null:ANGLICTINA_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(reviewCounts)){
    const grade=Number(gradeText), prior=cells.get(grade), rows=reviews?.[gradeText];
    if(!prior||!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), families=new Set(), prompts=new Set(prior.map(id=>norm(index.get(id)[0])));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.sk, id=PREFIX+"g"+grade+"/review-esl-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||!FAMILIES.includes(row.family)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"sk")||
        !Array.isArray(item)||item.length!==3||!text(item[0],190)||!text(item[2],170)||
        !Array.isArray(item[1])||item[1].length!==4||!item[1].every(s=>text(s,65))||
        new Set(item[1].map(norm)).size!==4||prompts.has(norm(item[0])))break;
      prompts.add(norm(item[0]));families.add(row.family);local.set(id,item);
    }
    if(local.size!==rows.length||families.size<(grade===8?2:4))continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  function tasks(grade,level,code) {
    if(code!=="sk"||!isLevel(level))return [];
    return (cells.get(grade)??[]).map(idOtazky=>({idOtazky,uroven:level,narocnost:1}));
  }
  function view(id,code) {
    if(code!=="sk"||!index.has(id))return null;
    const [prompt,options,why]=index.get(id);
    return {sourceLang:"sk",prompt,answers:[options[0]],options:[...options],why,required:1};
  }
  return Object.freeze({isId,locale,tasks,view});
})();
