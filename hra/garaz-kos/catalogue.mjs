import {LOCALES,SUBJECTS} from './grade-proof.mjs?v=vlna1-m3-20261221';
const formats=['choice-one','choice-many','written','tap-error','order','segments'];
const level=n=>Number.isInteger(n)&&n>=1&&n<=9;
const text=s=>typeof s==='string'&&s.length>0&&s===s.trim();
const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const unique=a=>new Set(a).size===a.length;
const canon=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
const strip=s=>s.normalize('NFC').replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu,'');
const scope=(k,g)=>'cells/'+k+'/'+g+'.json';
function freeze(x){
  if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x);}
  return x;
}
function validRow(r,l,g){
  if(!r||r.locale!==l||r.grade!==g||!SUBJECTS.includes(r.subject)||!text(r.id)||!text(r.sourceId)||!text(r.source)||!text(r.proof)||
    !text(r.prompt)||!text(r.why)||!formats.includes(r.format)||!Array.isArray(r.levels)||!r.levels.length||!unique(r.levels)||!r.levels.every(level)||
    !Number.isInteger(r.difficulty)||r.difficulty<1||!Array.isArray(r.options)||!r.options.every(text)||!unique(r.options.map(canon))||
    !Array.isArray(r.answers)||!r.answers.length||!unique(r.answers)||!r.answers.every(text))return false;
  if(r.format==='choice-one'||r.format==='choice-many')return r.options.length>=2&&r.options.length<=4&&r.answers.length===(r.format==='choice-one'?1:2)&&r.answers.every(x=>r.options.includes(x));
  if(r.format==='written')return r.options.length===0;
  if(!Array.isArray(r.tokens)||r.tokens.length<2||!r.tokens.every(text)||r.options.length!==0)return false;
  return r.format!=='tap-error'||r.answers.length===1&&r.tokens.filter(t=>strip(t)===r.answers[0]).length===1;
}
export function openCatalogue(index,readJson){
  if(index?.schema!==1||!text(index.revision)||!index.cells||typeof readJson!=='function')throw new TypeError('Invalid catalogue index');
  const paths=new Map();
  for(const l of LOCALES)for(let g=1;g<=9;g++){
    const k=l+'/'+g;if(!own(index.cells,k))continue;
    if(index.cells[k]?.path!==scope(l,g))throw new RangeError('Invalid catalogue scope path');
    paths.set(k,index.cells[k].path);
  }
  if(paths.size!==Object.keys(index.cells).length)throw new RangeError('Unknown catalogue scope');
  const limit=2, cache=new Map();
  function get(l,g){
    const k=l+'/'+g;
    if(cache.has(k)){const v=cache.get(k);cache.delete(k);cache.set(k,v);return v;}
    const v=Promise.resolve().then(()=>readJson(paths.get(k))).then(d=>{
      if(d?.schema!==1||d.locale!==l||d.grade!==g||!Array.isArray(d.items)||!d.items.every(r=>validRow(r,l,g))||!unique(d.items.map(r=>r.subject+'\u0000'+r.id)))throw new RangeError('Invalid catalogue scope or item');
      return freeze(structuredClone(d.items));
    }).catch(e=>{if(cache.get(k)===v)cache.delete(k);throw e;});
    cache.set(k,v);if(cache.size>limit)cache.delete(cache.keys().next().value);
    return v;
  }
  async function list(q){
    if(!q||!LOCALES.includes(q.locale)||!level(q.grade)||!SUBJECTS.includes(q.subject)||!paths.has(q.locale+'/'+q.grade)||
      (q.practiceLevel!==undefined&&!level(q.practiceLevel))||(q.oneTap!==undefined&&typeof q.oneTap!=='boolean'))throw new RangeError('Unavailable exact catalogue scope');
    const a=await get(q.locale,q.grade);
    return a.filter(r=>r.subject===q.subject&&(!q.practiceLevel||r.levels.includes(q.practiceLevel))&&(!q.oneTap||r.format==='choice-one'&&r.options.length===4));
  }
  async function lookup(q){
    if(!text(q?.id))throw new RangeError('Unavailable exact catalogue item');
    return (await list(q)).find(r=>r.id===q.id)??null;
  }
  return Object.freeze({revision:index.revision,list,lookup});
}
