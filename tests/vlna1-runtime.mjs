import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export const root = fileURLToPath(new URL('../',import.meta.url));
export const read = file=>fs.readFileSync(path.join(root,file),'utf8');
export function runtime(seed=1234) {
 const ctx=vm.createContext({document:{addEventListener(){}},console,Intl,structuredClone,crypto:globalThis.crypto,TextEncoder,TextDecoder,Date,URL});
 ctx.window=ctx; ctx.navigator=globalThis.navigator;ctx.isSecureContext=true;ctx.MestoCas={boundary:(start,end)=>end,day:d=>d.toISOString().slice(0,10)};
 const run=(s,f)=>vm.runInContext(s,ctx,{filename:f});
 const bankLoader=read('hra/js/banky-loader.js');
 const lazyFiles=[...new Set([...bankLoader.matchAll(/"(data\/[^"?]+\.js)/g)].map(m=>m[1]))];
 const rawLibs=[...read('hra/index.html').matchAll(/<script defer src="([^"?]+\.js)/g)].map(m=>m[1]);
 const ucivoIdx=rawLibs.indexOf('data/ucivo.js');
 const domRuleIdx=rawLibs.indexOf('js/pravidla/dom.js');
 const questionLazy=lazyFiles.filter(x=>x!=='data/dom.js');
 const bIdx=questionLazy.indexOf('data/vlna1-b-v1-otazky.js');
 if(bIdx>0)questionLazy.unshift(...questionLazy.splice(bIdx,1));
 const ordered=[...rawLibs];
 if(ucivoIdx>=0)ordered.splice(ucivoIdx,0,...questionLazy);
 const domPos=ordered.indexOf('js/pravidla/dom.js');
 if(domPos>=0&&lazyFiles.includes('data/dom.js'))ordered.splice(domPos,0,'data/dom.js');
 const libs=ordered.filter(x=>/^(?:otazky|lang\/(?:jazyky|mesto|spolocne-ucivo|oblasti|en_otazky)|data\/(?:dom|dom-config|matematika|veci-l1|vystavba|rodne-jazyky|materinsky|volby-slovnik|dvojice|ucivo|.*-v1(?:-otazky)?)|js\/(?:odpovede|ulozenie|pravidla\/(?:historia|prijem|dom|vystavba|predmety|matematika|prah-predmetov|garaz-upravy|garaz-seria|garaz-obchod-auta)))\.js$/.test(x));
 for (const f of libs)run(read('hra/'+f),f);
 run('Math.random=nahodaSoSemienkom('+seed+')');
 return {ctx,run};
}
export function config(l,g,L=1,chemiaOd=6,fyzikaOd=6) {
 return {jazyk:l==='sk'?'sk':'en',jazykRozhrania:l,rocnik:g,zvolenyJazyk:true,vek:g+5,chemiaOd,fyzikaOd,subjectPractice:Object.fromEntries(['matematika','slovencina','anglictina','logika','prirodoveda','fyzika','chemia'].map(k=>[k,L]))};
}
export function storage(){
 const data=new Map();
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
}
export function evidence(name,rows){
 if(!process.argv[2])return;
 fs.mkdirSync(process.argv[2],{recursive:true});
 fs.writeFileSync(path.join(process.argv[2],name+'.json'),JSON.stringify(rows,null,1)+'\n');
}
