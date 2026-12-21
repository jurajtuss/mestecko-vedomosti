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
const {pool,view,proofFor}=run('MestoUcivo');
const early=run('('+read('hra/data/ucivo.js').match(/const earlyRows = (\{[\s\S]*?\n  \});/)[1]+')');
const translate=run(`(id,word,l,g)=>{
 if(l==='sk'||l==='en')return word;
 const raw=ucivoPodlaId[id]?.[word]?.[jazykovyStlpec[l]];
 if(!raw&&!/^(?:[0-9]+(?: A| g| °C)?|H₂O|HO₂|H₂O₂|OH|NaCl|KCl|NaOH|HCl|CO₂|CO|C₂O|O₂|I = [VR] [×÷] [RV])$/.test(word))return null;
 return MestoPrekladUloh.display(id,word,l,g);
}`);
let changes={};
for(const l of LOCALES)for(const g of [1,2,6,7,8,9]){
 if(g<3&&l!=='sk')continue;
 const entry=index.cells[l+'/'+g],path=folder+entry.path,data=JSON.parse(read(path));
 const c=config(l,g,6),items=data.items.filter(q=>!(g<3&&q.subject==='anglictina'));
 const rows=new Map(items.map(q=>[q.id,q]));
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
 changes[l+'/'+g]=items.filter(q=>q.levels.includes(6)&&/^(chemia|fyzika)\//.test(q.id)).length;
 emit(path,body);
}
index.revision='KOS-V1-'+hash(JSON.stringify(index.cells));
const body=JSON.stringify(index,null,2)+'\n';
emit(folder+'index.json',body);
for(const path of ['hra/js/garaz-kos.mjs','hra/js/pravidla/garaz-upravy.js']){
 const code=read(path).replace(/KOS-V1-[0-9a-f]{64}/g,index.revision).replace(/const indexDigest='[0-9a-f]+'/,"const indexDigest='"+hash(body)+"'");
 emit(path,code);
}
console.log(index.revision,changes);
