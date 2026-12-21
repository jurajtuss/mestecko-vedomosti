import {openCatalogue} from '../garaz-kos/catalogue.mjs?v=vlna1-m4-20261221';
import {LOCALES,SUBJECTS} from '../garaz-kos/grade-proof.mjs?v=vlna1-m4-20261221';
export const revision='KOS-V1-92e181741f45334eaa885e33be71266c54ca2519750cce18aeb8f14a8391273d';
const indexDigest='e101b1c2c19390d64d62fb32411275a8a81d9e2587ca4b906081bae2f2d9277c';
const cellBase=new URL('../garaz-kos/',import.meta.url);
const hash=async b=>[...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function verified(raw,digest,max){
  const b=raw instanceof Uint8Array?raw:raw instanceof ArrayBuffer?new Uint8Array(raw):null;
  if(!b||b.byteLength===0||b.byteLength>max||typeof digest!=='string'||await hash(b)!==digest)throw new RangeError('Garage catalogue digest mismatch');
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
}
function scope(conf){
  const locale=conf?.jazykRozhrania===undefined?conf?.jazyk:conf.jazykRozhrania,grade=conf?.rocnik;
  if(conf?.zvolenyJazyk!==true||!LOCALES.includes(locale)||conf.jazyk!==(locale==='sk'?'sk':'en')||
    !Number.isInteger(grade)||grade<1||grade>9)throw new RangeError('Unavailable exact upgrade scope');
  return {locale,grade};
}
export function createGarageLoader(read){
  if(typeof read!=='function')throw new TypeError('An exact byte reader is required');
  let manifest=null, cell=null;
  function header(){
    if(!manifest)manifest=Promise.resolve().then(()=>read('index.json')).then(raw=>verified(raw,indexDigest,64000)).then(d=>{
      if(d.schema!==1||d.revision!==revision)throw new RangeError('Unknown Garage catalogue revision');
      return d;
    }).catch(error=>{manifest=null;throw error;});
    return manifest;
  }
  async function prepare(conf){
    const {locale,grade}=scope(conf), k=locale+'/'+grade;
    if(cell?.key===k)return cell.promise;
    const path='cells/'+k+'.json';
    const promise=header().then(async d=>{
      const description=d.cells[k];
      if(description?.path!==path)throw new RangeError('Missing exact upgrade cell');
      const catalogue=openCatalogue({schema:1,revision:d.revision,cells:{[k]:description}},async p=>{
        if(p!==path)throw new RangeError('Unexpected upgrade shard');
        return verified(await read(p),description.sha256,640000);
      });
      const lists=await Promise.all(SUBJECTS.filter(subject=>subject!=='matematika').map(subject=>catalogue.list({locale,grade,subject})));
      const items=Object.freeze(lists.flat());
      if(items.length!==description.count)throw new RangeError('Garage catalogue count mismatch');
      return Object.freeze({locale,grade,revision,items});
    }).catch(error=>{if(cell?.promise===promise)cell=null;throw error;});
    cell={key:k,promise};
    return promise;
  }
  return Object.freeze({prepare});
}
async function getBytes(p){
  const u=new URL(p,cellBase);u.searchParams.set('v',indexDigest.slice(0,16));
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),8000);
  try{
    const response=await fetch(u,{mode:'same-origin',credentials:'same-origin',redirect:'error',signal:stop.signal});
    if(!response.ok)throw new Error('Garage catalogue is not available');
    return await response.arrayBuffer();
  }finally{clearTimeout(timer);}
}
const singleton=createGarageLoader(getBytes);
export const prepareUpgradeCatalogue=conf=>singleton.prepare(conf);
