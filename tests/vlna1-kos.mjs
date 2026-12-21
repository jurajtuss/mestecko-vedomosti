// Rebuild only the affected cells from existing native sources. Run from repo root.
// Grade 9 scope: measurement, circuits, Ohm's law, magnets (ŠVP Physics pp. 10–11)
// https://www.minedu.sk/data/att/c00/22674.336eff.pdf
// Hydrocarbons, derivatives, sugars, polymers (ŠVP Chemistry, Zlúčeniny uhlíka)
// https://www.statpedu.sk/files/articles/dokumenty/inovovany-statny-vzdelavaci-program/chemia_nsv_2014.pdf
import {runtime,read,config} from './vlna1-runtime.mjs';
import {LOCALES,gradeProof} from '../hra/garaz-kos/grade-proof.mjs';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {run,ctx}=runtime();
const hash=v=>createHash('sha256').update(v).digest('hex');
const folder='hra/garaz-kos/',index=JSON.parse(read(folder+'index.json'));
const write=process.argv.includes('--write');
const emit=(path,body)=>write?writeFileSync(path,body):assert.equal(hash(read(path)),hash(body),path);
const {regularPool}=run('MestoPredmety');
const {pool,view,proofFor}=run('MestoUcivo');
const early=run('('+read('hra/data/ucivo.js').match(/const earlyRows = (\{[\s\S]*?\n  \});/)[1]+')');
const translate=run(`(id,word,l,g)=>{
 if(l==='sk'||l==='en')return word;
 const raw=ucivoPodlaId[id]?.[word]?.[jazykovyStlpec[l]];
 if(!raw&&!/^(?:[0-9]+(?: A| g| °C)?|H₂O|HO₂|H₂O₂|OH|NaCl|KCl|NaOH|HCl|CO₂|CO|C₂O|O₂|I = [VR] [×÷] [RV])$/.test(word))return null;
 return MestoPrekladUloh.display(id,word,l,g);
}`);
// Sport-only compact variants keep full lesson text, proof, options and IDs.
const short = new Map([
 ['de/logika-nove/atlas-v1/g6/g6-kit-legal','Wähle 4 verschiedene Teile aus A–H, genau 2 davon aus C, D, E, H. Verbotene Paare sind AB, BC, CE, CF, CG, EF. Welche Auswahl passt?'],
 ['zh-Hans/logika-nove/atlas-v1/g6/g6-code-move-first','将 CACBAC 的首字母移到末尾，其余顺序不变。再删去所有 B，最后添一个 B。结果是什么？'],
 ['zh-Hans/logika-nove/atlas-v1/g8/g8-valid-order-1','X<Y 表示 X 在 Y 前。D<E，E<F，F<A，B<D，D<C。哪种顺序符合全部条件？'],
 ['zh-Hans/logika/l9/31','依次做 A、B、C、D 四项任务。A 在 B 和 C 之前，D 在 B 和 C 之后。共有几种顺序？'],
 ['zh-Hans/logika-nove/atlas-v1/g9/g9-combined-label-2','A★+，B◇★+△，C△‖◇，D+○★‖。哪项同时含有★△◇，且不含‖或×？'],
 ['zh-Hans/logika-nove/atlas-v1/g9/g9-valid-order-3','X<Y 表示 X 在 Y 前。D<A，D<B，F<C，F<G，D<G。哪种顺序符合全部条件？']
]);
let changes={};
for(const l of LOCALES)for(const g of [1,2,3,4,5,6,7,8,9]){
 const entry=index.cells[l+'/'+g],path=folder+entry.path,data=JSON.parse(read(path));
 const c=config(l,g,6);
 // Rebuild only the new extension. Never accumulate old localized text or levels.
 const items=data.items.filter(q=>!q.id.includes("/b-")&&!(g<3&&q.subject==='anglictina')&&
   !/^(?:logika-nove|prirodoveda)\/atlas-v1\/g[1-4]\/a2-/.test(q.id));
 if(g<=4)for(const subject of ['logika','prirodoveda']){
   const batch=new Map(),source='hra/data/'+subject+'-a-v1-otazky.js';
   for(let level=1;level<=9;level++){
     const cfg=config(l,g,level);
     const tasks=pool(subject,level,level,cfg).filter(q=>q.idOtazky.includes('/a2-'));
     assert.equal(tasks.length,subject==='logika'||level>=6?40:level===5?20:0,[l,g,level,subject].join('/'));
     for(const q of tasks){
       const id=q.idOtazky;
       if(batch.has(id)){batch.get(id).levels.push(level);continue;}
       const proof=proofFor(q,subject,cfg);
       assert.ok(proof&&proof===gradeProof({id,subject,grade:g,locale:l,early}),id);
       const {prompt,options,answers,why,sourceLang}=view(q,l);
       assert.equal(sourceLang,l);assert.equal(options.length,4);assert.equal(answers.length,1);
       assert.ok(options.includes(answers[0]));
       batch.set(id,{id,sourceId:id,source,proof,locale:l,grade:g,subject,format:'choice-one',
         difficulty:q.narocnost,levels:[level],prompt,options,answers,why});
     }
   }
   assert.equal(batch.size,40);items.push(...batch.values());
 }
 const subjects=g>=7?['fyzika','chemia']:[];
 if(l==='sk'&&g>=3)subjects.push('anglictina');
 if(g>=7&&!['sk','en'].includes(l))subjects.push('slovencina');
 for(const subject of subjects){
   const batch=new Map(),source='hra/data/vlna1-b-v1-otazky.js';
   const science=subject==='fyzika'||subject==='chemia';
   for(let level=1;level<=9;level++){
     const cfg=config(l,g,level,6,6);
     const tasks=regularPool(subject,{uroven:level},cfg).filter(q=>q.idOtazky.includes('/b-'));
     assert.equal(tasks.length,science&&level<6?0:30,[l,g,level,subject].join('/'));
     for(const q of tasks){
       const id=q.idOtazky;
       if(batch.has(id)){batch.get(id).levels.push(level);continue;}
       const proof=proofFor(q,subject,cfg);
       assert.ok(proof&&proof===gradeProof({id,subject,grade:g,locale:l,early}),id);
       const {prompt,options,answers,why,sourceLang}=view(q,l);
       assert.equal(sourceLang,l);assert.equal(options.length,4);assert.equal(answers.length,1);
       assert.ok(options.includes(answers[0]));
       batch.set(id,{id,sourceId:id,source,proof,locale:l,grade:g,subject,format:'choice-one',
         difficulty:q.narocnost,levels:[level],prompt,options,answers,why});
     }
   }
   assert.equal(batch.size,30);items.push(...batch.values());
 }
 const rows=new Map(items.map(q=>[q.id,q]));
 for(const q of items){
   const key=l+'/'+q.id;
   if(!short.has(key))continue;
   q.sportPrompt=short.get(key);
   const max=l==='de'?145:60;
   assert.ok(q.subject==='logika'&&q.prompt.length>max&&q.sportPrompt.length<=max);
   short.delete(key);
 }
 for(const subject of g===9?['fyzika','chemia']:g>=6?['chemia']:[]){
  for(let level=6;level<=9;level++)for(const q of pool(subject,level,level,c)){
   const id=q.idOtazky;
   if(!id.startsWith(subject+'/'))continue;
   const old=rows.get(id);
   if(old){if(!old.levels.includes(level))old.levels.push(level);continue;}
   // These shared answers are unit symbols and formulae. The prompts and
   // explanations still require an authored translation in every locale.
   if((g===7||g===8) && !/^chemia\/(?:g7\/(?:21|33)|g89\/(?:11|12|13))$/.test(id))continue;
   const proof=proofFor(q,subject,c);
   assert.ok(proof && proof===gradeProof({id,subject,grade:g,locale:l,early}));
   const v=view(q,c.jazyk),tr=t=>translate(id,t,l,g);
   const options=v.options.map(tr),answers=v.answers.map(tr),prompt=tr(v.prompt),why=tr(v.why);
   assert.ok([prompt,why,...options,...answers].every(Boolean),l+' '+id);
   assert.ok(options.length>=2&&options.length<=4&&answers.length===1&&options.includes(answers[0]));
   const row={id,sourceId:id,source:l==='sk'?'hra/otazky.js':'hra/lang/en_otazky.js',proof,locale:l,grade:g,subject,
    format:'choice-one',difficulty:q.narocnost,levels:[level],prompt,options,answers,why};
   if(l!=='sk'&&l!=='en')row.localizationSource='hra/lang/spolocne-ucivo.js';
   rows.set(id,row);items.push(row);
  }
 }
 for(const q of items)q.levels.sort((a,b)=>a-b);
 data.items=items;
 const body=JSON.stringify(data)+'\n';
 entry.count=items.length;
 entry.oneTap=items.filter(q=>q.format==='choice-one'&&q.options.length===4).length;
 entry.sha256=hash(body);
 changes[l+'/'+g]=items.filter(q=>q.id.includes('/b-')).length;
 emit(path,body);
}
assert.equal(short.size,0);
index.revision='KOS-V1-'+hash(JSON.stringify(index.cells));
const body=JSON.stringify(index,null,2)+'\n';
emit(folder+'index.json',body);
for(const path of ['hra/js/garaz-kos.mjs','hra/js/pravidla/garaz-upravy.js']){
 const code=read(path).replace(/KOS-V1-[0-9a-f]{64}/g,index.revision).replace(/const indexDigest='[0-9a-f]+'/,"const indexDigest='"+hash(body)+"'");
 emit(path,code);
}
console.log(index.revision,changes);
