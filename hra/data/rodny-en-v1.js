"use strict";
// Additional English mother-tongue questions for construction only.
const MestoRodnyEnBank = (() => {
  const PREFIX="rodny-en/atlas-v1/";
  const GRADE_COUNTS=Object.freeze({"1":11,"3":33,"4":24,"5":27,"6":20,"7":52,"8":52,"9":51});
  const FAMILIES=Object.freeze(["vocabulary","grammar","reading","dialogue","sentence","meaning"]);
  const isId=id=>typeof id==="string"&&id.startsWith(PREFIX);
  const isLevel=n=>Number.isInteger(n)&&n>=1&&n<=9;
  const text=(s,n)=>typeof s==="string"&&s===s.trim()&&s.length>0&&s.length<=n;
  const norm=s=>s.normalize("NFKC").replace(/\s+/gu," ").toLowerCase();
  function locale(settings){
    // The base en language is shared by other UI locales; require explicitly selected English.
    return settings?.jazyk==="en" && settings.jazykRozhrania==="en" && settings.zvolenyJazyk===true?"en":null;
  }
  const bank=typeof RODNY_EN_ATLAS_V1_DATA==="undefined"?null:RODNY_EN_ATLAS_V1_DATA;
  const validSource=typeof bank?.version==="string" && /^RODNY-EN-V1-[0-9a-f]{64}$/.test(bank.version);
  const cells=new Map(),index=new Map();
  for(const grade of Object.keys(GRADE_COUNTS).map(Number)){
    const rows=validSource?bank.grades?.[String(grade)]:null;
    if(!Array.isArray(rows)||rows.length!==GRADE_COUNTS[grade])continue;
    const local=new Map(),prompts=new Set(),families=new Set();
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.en;
      if(typeof slug!=="string"||!/^[a-z0-9][a-z0-9-]{2,63}$/.test(slug)||
        !FAMILIES.includes(row.family)||local.has(slug)||
        !set||!Object.hasOwn(set,"en")||Object.keys(set).length!==1||
        !item||typeof item!=="object"||Object.keys(item).length!==4||!text(item.prompt,240)||!text(item.why,300)||
        !Array.isArray(item.options)||item.options.length!==4||!item.options.every(s=>text(s,100))||
        !Number.isInteger(item.correct)||item.correct<0||item.correct>=4||
        new Set(item.options.map(norm)).size!==4||prompts.has(norm(item.prompt)))break;
      prompts.add(norm(item.prompt));families.add(row.family);local.set(slug,item);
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
  const review123Counts=Object.freeze({1:29,2:20,3:29});
  const reviews123=typeof RODNY_EN123_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_EN123_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(review123Counts)){
    const grade=Number(gradeText), prior=cells.get(grade)??[], rows=reviews123?.[gradeText];
    if(!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id).prompt)));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.en, id=PREFIX+"g"+grade+"/review-en123-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"en")||
        !item||typeof item!=="object"||Object.keys(item).length!==4||!text(item.prompt,240)||!text(item.why,300)||item.correct!==0||
        !Array.isArray(item.options)||item.options.length!==4||!item.options.every(s=>text(s,100))||
        new Set(item.options.map(norm)).size!==4||prompts.has(norm(item.prompt)))break;
      prompts.add(norm(item.prompt));local.set(id,item);
    }
    if(local.size!==rows.length)continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  const review45Counts=Object.freeze({4:55,5:27});
  const reviews45=typeof RODNY_EN45_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_EN45_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(review45Counts)){
    const grade=Number(gradeText), prior=cells.get(grade)??[], rows=reviews45?.[gradeText];
    if(!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id).prompt)));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.en, id=PREFIX+"g"+grade+"/review-en45-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"en")||
        !item||typeof item!=="object"||Object.keys(item).length!==4||!text(item.prompt,240)||!text(item.why,300)||item.correct!==0||
        !Array.isArray(item.options)||item.options.length!==4||!item.options.every(s=>text(s,100))||
        new Set(item.options.map(norm)).size!==4||prompts.has(norm(item.prompt)))break;
      prompts.add(norm(item.prompt));local.set(id,item);
    }
    if(local.size!==rows.length)continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  const review67Counts=Object.freeze({6:59,7:27});
  const reviews67=typeof RODNY_EN67_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_EN67_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(review67Counts)){
    const grade=Number(gradeText), prior=cells.get(grade)??[], rows=reviews67?.[gradeText];
    if(!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id).prompt)));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.en, id=PREFIX+"g"+grade+"/review-en67-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"en")||
        !item||typeof item!=="object"||Object.keys(item).length!==4||!text(item.prompt,240)||!text(item.why,300)||item.correct!==0||
        !Array.isArray(item.options)||item.options.length!==4||!item.options.every(s=>text(s,100))||
        new Set(item.options.map(norm)).size!==4||prompts.has(norm(item.prompt)))break;
      prompts.add(norm(item.prompt));local.set(id,item);
    }
    if(local.size!==rows.length)continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  const review89Counts=Object.freeze({8:27,9:37});
  const reviews89=typeof RODNY_EN89_EXTRA_REVIEW_DATA==="undefined"?null:RODNY_EN89_EXTRA_REVIEW_DATA;
  for(const [gradeText,count] of Object.entries(review89Counts)){
    const grade=Number(gradeText), prior=cells.get(grade)??[], rows=reviews89?.[gradeText];
    if(!Array.isArray(rows)||rows.length!==count)continue;
    const local=new Map(), prompts=new Set(prior.map(id=>norm(index.get(id).prompt)));
    for(const row of rows){
      const slug=row?.id, set=row?.texts, item=set?.en, id=PREFIX+"g"+grade+"/review-en89-"+slug;
      if(typeof slug!=="string"||!(/^[a-z0-9][a-z0-9-]{2,52}$/).test(slug)||
        index.has(id)||local.has(id)||!set||Object.keys(set).length!==1||!Object.hasOwn(set,"en")||
        !item||typeof item!=="object"||Object.keys(item).length!==4||!text(item.prompt,240)||!text(item.why,300)||item.correct!==0||
        !Array.isArray(item.options)||item.options.length!==4||!item.options.every(s=>text(s,100))||
        new Set(item.options.map(norm)).size!==4||prompts.has(norm(item.prompt)))break;
      prompts.add(norm(item.prompt));local.set(id,item);
    }
    if(local.size!==rows.length)continue;
    for(const [id,item] of local)index.set(id,item);
    cells.set(grade,Object.freeze([...prior,...local.keys()]));
  }
  function tasks(grade,level,code) {
    if(code!=="en"||!isLevel(level))return [];
    return (cells.get(grade)??[]).map(idOtazky=>({idOtazky,uroven:level,narocnost:1}));
  }
  function view(id,code) {
    if(code!=="en"||!index.has(id))return null;
    const {prompt,options,correct,why}=index.get(id);
    return {sourceLang:"en",prompt,answers:[options[correct]],options:[...options],why,required:1};
  }
  return Object.freeze({isId,locale,tasks,view});
})();
