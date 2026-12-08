"use strict";
// Additional Slovak mother-tongue questions for construction only.
const MestoRodnySkBank = (() => {
  const PREFIX="rodny-sk/atlas-v1/";
  const GRADE_COUNTS=Object.freeze({"1":11,"3":33,"4":24,"5":28,"6":22,"7":52,"8":52,"9":51});
  const FAMILIES=Object.freeze(["vocabulary","grammar","reading","dialogue","sentence","meaning"]);
  const isId=id=>typeof id==="string"&&id.startsWith(PREFIX);
  const isLevel=n=>Number.isInteger(n)&&n>=1&&n<=9;
  const text=(s,n)=>typeof s==="string"&&s===s.trim()&&s.length>0&&s.length<=n;
  const norm=s=>s.normalize("NFKC").replace(/\s+/gu," ").toLowerCase();
  function locale(settings){
    // The native save validator accepts an absent UI locale in already selected older Slovak profiles.
    return settings?.jazyk==="sk" && settings.zvolenyJazyk===true &&
      (settings.jazykRozhrania===undefined || settings.jazykRozhrania==="sk")?"sk":null;
  }
  const bank=typeof RODNY_SK_ATLAS_V1_DATA==="undefined"?null:RODNY_SK_ATLAS_V1_DATA;
  const validSource=typeof bank?.version==="string" && /^RODNY-SK-V1-[0-9a-f]{64}$/.test(bank.version);
  const cells=new Map(),index=new Map();
  for(const grade of Object.keys(GRADE_COUNTS).map(Number)){
    const rows=validSource?bank.grades?.[String(grade)]:null;
    if(!Array.isArray(rows)||rows.length!==GRADE_COUNTS[grade])continue;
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
  const reviewCounts=Object.freeze({1:29,2:20,3:29});
  const reviews=typeof RODNY_SK123_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_SK123_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(reviewCounts)){
    const grade=Number(gradeText), prior=cells.get(grade)??[], rows=reviews?.[gradeText];
    if(!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id)[0])));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.sk, id=PREFIX+"g"+grade+"/review-sk123-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"sk")||
        !Array.isArray(item)||item.length!==3||!text(item[0],240)||!text(item[2],300)||
        !Array.isArray(item[1])||item[1].length!==4||!item[1].every(s=>text(s,100))||
        new Set(item[1].map(norm)).size!==4||prompts.has(norm(item[0])))break;
      prompts.add(norm(item[0]));local.set(id,item);
    }
    if(local.size!==rows.length)continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  const review45Counts=Object.freeze({4:52,5:26});
  const reviews45=typeof RODNY_SK45_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_SK45_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(review45Counts)){
    const grade=Number(gradeText), prior=cells.get(grade)??[], rows=reviews45?.[gradeText];
    if(!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id)[0])));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.sk, id=PREFIX+"g"+grade+"/review-sk45-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"sk")||
        !Array.isArray(item)||item.length!==3||!text(item[0],240)||!text(item[2],300)||
        !Array.isArray(item[1])||item[1].length!==4||!item[1].every(s=>text(s,100))||
        new Set(item[1].map(norm)).size!==4||prompts.has(norm(item[0])))break;
      prompts.add(norm(item[0]));local.set(id,item);
    }
    if(local.size!==rows.length)continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  const review6Counts=Object.freeze({6:57});
  const reviews6=typeof RODNY_SK6_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_SK6_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(review6Counts)){
    const grade=Number(gradeText), prior=cells.get(grade)??[], rows=reviews6?.[gradeText];
    if(!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id)[0])));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.sk, id=PREFIX+"g"+grade+"/review-sk6-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"sk")||
        !Array.isArray(item)||item.length!==3||!text(item[0],240)||!text(item[2],300)||
        !Array.isArray(item[1])||item[1].length!==4||!item[1].every(s=>text(s,100))||
        new Set(item[1].map(norm)).size!==4||prompts.has(norm(item[0])))break;
      prompts.add(norm(item[0]));local.set(id,item);
    }
    if(local.size!==rows.length)continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  const review789Counts=Object.freeze({7:27,8:27,9:37});
  const reviews789=typeof RODNY_SK789_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_SK789_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(review789Counts)){
    const grade=Number(gradeText), prior=cells.get(grade)??[], rows=reviews789?.[gradeText];
    if(!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id)[0])));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.sk, id=PREFIX+"g"+grade+"/review-sk789-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"sk")||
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
