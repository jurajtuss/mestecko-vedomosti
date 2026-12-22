"use strict";
globalThis.K5QuestionSnapshot=(()=>{
  const revision='race-catalogue-v1';
  const locales=['sk','en','de','ru','zh-Hans','ja','hi'];
  const subjects=['matematika','slovencina','anglictina','logika','prirodoveda','fyzika','chemia'];
  const norm=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
  const distinct=a=>new Set(a).size===a.length;
  const clean=(s,max)=>typeof s==='string'&&s.length>0&&s.length<=max&&s.trim()===s;
  const scoped=(l,g)=>locales.includes(l)&&Number.isInteger(g)&&g>=1&&g<=9;
  const seedOK=s=>clean(s,80);
  const catalogueOK=s=>typeof s==='string'&&/^KOS-V1-[0-9a-f]{64}$/.test(s);
  function row(q,l,g,legacy=false){
    const [maxPrompt,maxOption,sumOptions]=l==='zh-Hans'?[60,22,72]:l==='ja'?[93,26,84]:[145,60,130];
    return q?.locale===l&&(legacy&&q.why===undefined||typeof q.why==="string"&&!!q.why.trim())&&q.grade===g&&subjects.includes(q.subject)&&clean(q.subjectLabel,40)&&clean(q.id,180)&&
      (q.subject!=='anglictina'||l==='sk')&&(q.subject!=='prirodoveda'||g<=4)&&
      (!['fyzika','chemia'].includes(q.subject)||g>=5)&&clean(q.prompt,maxPrompt)&&
      Array.isArray(q.options)&&q.options.length===4&&q.options.every(v=>clean(v,maxOption))&&
      q.options.reduce((n,v)=>n+v.length,0)<=sumOptions&&distinct(q.options.map(norm))&&
      Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<4;
  }
  // Checks stored consistency only, not a cryptographic signature against profile editing.
  function seal(seed,catalogue,items){
    let v=2166136261;
    for(const c of JSON.stringify([revision,seed,catalogue,items]))v=Math.imul(v^c.codePointAt(0),16777619)>>>0;
    return v.toString(16).padStart(8,'0');
  }
  function good(r){
    if(r?.qrev!==revision||!scoped(r.lang,r.grade)||!seedOK(r.seed))return false;
    const z=r.questionSnapshot;
    if(!catalogueOK(z?.catalogue)||!Array.isArray(z.items)||z.items.length!==10||
       !Array.isArray(r.questionIds)||r.questionIds.length!==10||!distinct(r.questionIds)||
       !z.items.every((q,i)=>row(q,r.lang,r.grade,z.explained!==true)&&q.id===r.questionIds[i])||
       !distinct(z.items.map(q=>norm(q.prompt)))||new Set(z.items.map(q=>q.subject)).size<3)return false;
    return z.seal===seal(r.seed,z.catalogue,z.items);
  }
  const qFor=(r,n=r.index)=>r.questionSnapshot?.items?.[n];
  return Object.freeze({revision,norm,scoped,seedOK,catalogueOK,row,seal,good,qFor});
})();
