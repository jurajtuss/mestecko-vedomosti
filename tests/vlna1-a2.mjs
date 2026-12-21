// Phase A: independently evaluate all offered answers, then follow each source ID into play.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runtime,config,evidence} from './vlna1-runtime.mjs';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import {gradeProof,LOCALES} from '../hra/garaz-kos/grade-proof.mjs';

const {run,ctx}=runtime();
// Exercise the production answer renderer without relying on a browser layout in Node.
function node(){
 return {children:[],append(...children){this.children.push(...children)},
   replaceChildren(...children){this.children=children},setAttribute(name,value){this[name]=value}};
}
ctx.document.createElement=node;
const {U,P,A,H,logic,science,rng}=run('({U:MestoUcivo,P:MestoPredmety,A:MestoOdpovede,H:MestoHistoria,logic:LOGIKA_A2,science:PRIRODOVEDA_A2,rng:nahodaSoSemienkom})');
const count=(s,t)=>[...s].filter(k=>k===t).length;
const numbers=s=>s.match(/\d+/g)?.map(Number)??[];
const list=s=>s.split(' ');
const asc=(x,y)=>x-y;
const valid={
 101:(r,a)=>count(a,r)===1,
 102:(r,a)=>a.split(' / ').filter(p=>p[0]===p[1]).length===+r,
 103:(r,a)=>list(a).at(-2)===r,
 104:(r,a,b)=>a.includes(r+' '+b),
 105:(r,a,b)=>a.includes(r)&&!b.includes(r),
 106:(r,a,b)=>r<a&&r>b,
 107:(r,a,b,c)=>list(b)[list(a).indexOf(c)]===r,
 108:(r,a,b,c)=>a.includes(c==='→'?b+' '+r:r+' '+b),
 109:(r,a)=>r.startsWith(a)&&r.endsWith(a),
 110:(r,a,b)=>r.includes(a)&&!r.includes(b),
 201:(r,a)=>numbers(r).every(n=>n%2===0)&&numbers(r).reduce((x,y)=>x+y)===a,
 202:(r,a)=>Math.floor(+r/10)%10===a,
 203:(r,a)=>{const [w,x,y,z]=list(a);return r===y+x+w+z},
 204:(r,a)=>numbers(a).filter(n=>n<r).length===1,
 205:(r,a,b)=>b+Number(r)===a,
 206:(r,a)=>2*r===a,
 207:(r,a,b,c)=>numbers(a)[numbers(b).indexOf(c)]===+r,
 208:(r,a,b)=>a+count(b,'→')-count(b,'←')===+r,
 209:(r,a,b)=>r.length===2&&r>a&&+r%10===b,
 210:(r,a,b,c,d,e)=>count(e,a)*b+count(e,c)*d===+r,
 301:(r,a,b)=>r%a===0&&r%b===0,
 302:(r,a,b)=>count(r,a)===count(r,b),
 303:(r,a)=>numbers(a).sort(asc).slice(1)[1]===+r,
 304:(r,a)=>numbers(a).sort((x,y)=>y-x).join('')===r,
 305:(r,a,b)=>r*a===b,
 306:(r,a,b,c)=>b+Number(r)-1===c&&c<=a,
 307:(r,a,b)=>b+Number(r)===a,
 308:(r,a,b,c)=>c+numbers(b)[numbers(a).indexOf(c)]===+r,
 309:(r,a,b)=>count(r,a)===2&&!r.includes(b),
 310:(r,a,b)=>Math.min(...numbers(a).filter(x=>x>b))===+r,
 401:(r,a)=>Math.round(r/100)*100===a,
 402:(r,a,b)=>count(a,r)===2&&count(b,r)===1,
 403:(r,a,b,c)=>list(a).filter(x=>x!==c).join('').includes(b+r),
 404:(r,a,b,c,d)=>r.indexOf(a)<r.indexOf(b)&&r.endsWith(c)&&r.includes(a+d),
 405:(r,a,b)=>Number(r)+3*b===a,
 406:(r,a,b)=>r-a===a+b,
 407:(r,a,b)=>Number(r)+b===a*b,
 408:(r,a)=>a*a-(a-1)**2===+r,
 409:(r,a,b)=>r>a&&r<b&&r%2===1,
 410:(r,a,b)=>r/b===a
};
// Evaluate the actual alternatives for each of the 160 different problems.
const matches={
 '101-1':r=>valid[101](r,"▲●■▲■"),
 '101-2':r=>'●▲'.includes(r)&&'◆▲'.includes(r),
 '101-3':r=>!'■●▲'.includes(r),
 '101-4':r=>count('●■▲■◆■',r)===3,
 '102-1':r=>valid[102](r,"●▲ / ■● / ▲◆"),
 '102-2':r=>'●●●▲▲'.replaceAll('●','').length===+r,
 '102-3':r=>+r+3===4,
 '102-4':r=>count(r,'●')>count(r,'▲'),
 '103-1':r=>valid[103](r,"● ▲ ■ ◆","◆"),
 '103-2':r=>r==='▲◆■●'.at(-1),
 '103-3':r=>+r==='●X◆▲'.indexOf('X')+1,
 '103-4':r=>r===[...'●▲■'].reverse().join(''),
 '104-1':r=>valid[104](r,"◆ ■ ▲ ●","▲"),
 '104-2':r=>r==='●▲◆'[1],
 '104-3':r=>+r==='■▲●◆'.slice(1,-1).length,
 '104-4':r=>r==='▲●◆■'.slice(1)[1],
 '105-1':r=>valid[105](r,"● ▲ ◆ ■","▲ ◆ ■"),
 '105-2':r=>+r===2+3,
 '105-3':r=>+r*1===4,
 '105-4':r=>+r+2===5,
 '106-1':r=>valid[106](r,3,1),
 '106-2':r=>+r===3*1,
 '106-3':r=>+r>5,
 '106-4':r=>+r===2-2,
 '107-1':r=>valid[107](r,"● ▲","■ ◆","●"),
 '107-2':r=>'■◆'.includes(r)&&r!=='■',
 '107-3':r=>r==='●▲◆■'.at(-1),
 '107-4':r=>r==='▲●'[1],
 '108-1':r=>valid[108](r,"● ▲ ■ ◆","●","→"),
 '108-2':r=>'↑→↓←'.indexOf(r)===('↑→↓←'.indexOf('↓')+2)%4,
 '108-3':r=>+r===3-1+1,
 '108-4':r=>r==="→↑←".replace("→","").replace("←",""),
 '109-1':r=>valid[109](r,"●"),
 '109-2':r=>[...r].map(x=>({'▲':'jump','●':'clap'}[x])).join(' ')==='jump clap clap',
 '109-3':r=>r.startsWith('◆')&&r.endsWith('■'),
 '109-4':r=>r.includes('●●'),
 '110-1':r=>valid[110](r,"▲","■"),
 '110-2':r=>+r>3,
 '110-3':r=>/●(?!▲)/.test(r),
 '110-4':r=>/^[●■]+$/.test(r),
 '201-1':r=>valid[201](r,10),
 '201-2':r=>Math.abs(numbers(r)[0]-numbers(r)[1])===9,
 '201-3':r=>r%2===0,
 '201-4':r=>numbers(r).reduce((s,x)=>s+x%10,0)>=10,
 '202-1':r=>valid[202](r,2),
 '202-2':r=>r[0]===r[1],
 '202-3':r=>+r[0]+ +r[1]===5,
 '202-4':r=>r[1]-r[0]===2,
 '203-1':r=>valid[203](r,"● ▲ ■ ◆"),
 '203-2':r=>r===('ABCD'.slice(1)+'A').at(-1),
 '203-3':r=>['BA','AC','CD'].every(pair=>pair[1]!==r),
 '203-4':r=>7- +r===3-1,
 '204-1':r=>valid[204](r,"9, 13, 5, 11","5, 9, 11, 13"),
 '204-2':r=>Math.abs(r-20)===Math.min(...[18,30,12,25].map(x=>Math.abs(x-20))),
 '204-3':r=>numbers(r).sort(asc).join()===[21,17,26,15].sort(asc).slice(-2).join(),
 '204-4':r=>+r===Math.min(...[32,48,16,24].filter(x=>x>=25)),
 '205-1':r=>valid[205](r,15,9),
 '205-2':r=>r-6===13,
 '205-3':r=>2*(r-3)===8,
 '205-4':r=>+r===9-1,
 '206-1':r=>valid[206](r,12),
 '206-2':r=>+r+3===10,
 '206-3':r=>+r+(r-1)===17,
 '206-4':r=>+r===30-2*12,
 '207-1':r=>valid[207](r,"3 7 5 8","4 2 9 1",4),
 '207-2':r=>+r===[[12,13,14],[22,23,24]].at(-1).at(-1),
 '207-3':r=>r===[...'▲■●◆'].reverse()[0],
 '207-4':r=>numbers(r).join('/')==='10 12 14 16'.split(' ').slice(1,3).join('/'),
 '208-1':r=>valid[208](r,15,"→→←","16 17 16"),
 '208-2':r=>+r+3===28,
 '208-3':r=>count(r,'→')===count(r,'←')&&count(r,'↑')===count(r,'↓'),
 '208-4':r=>+r===2+3,
 '209-1':r=>valid[209](r,94,7),
 '209-2':r=>numbers(r).reduce((x,y)=>x+y)===16,
 '209-3':r=>![8,9,10,11,12,14,15,16,17,18].includes(+r),
 '209-4':r=>numbers(r).every(x=>x>=8)&&numbers(r).reduce((x,y)=>x+y)>=20,
 '210-1':r=>valid[210](r,"●",2,"▲",5,"●●▲","2 + 2 + 5"),
 '210-2':r=>+r===3*4-2,
 '210-3':r=>+r+5-2===19,
 '210-4':r=>+r===6+2*(6/2),
 '301-1':r=>valid[301](r,2,3,3,2),
 '301-2':r=>r%4===0&&r%3!==0,
 '301-3':r=>Number.isInteger(Math.sqrt(+r)),
 '301-4':r=>r%5===2,
 '302-1':r=>valid[302](r,"●","▲"),
 '302-2':r=>[...r].every(t=>count(r,t)===2),
 '302-3':r=>new Set('ABC'+'BD').size===+r,
 '302-4':r=>r<=50&&r%10!==0,
 '303-1':r=>valid[303](r,"8, 9, 12, 15","9, 12, 15"),
 '303-2':r=>+r===[10,25,40,55].find(x=>x>26)-26,
 '303-3':r=>(2+ +r)%7===0,
 '303-4':r=>+r===3*6+(3-1)*2,
 '304-1':r=>valid[304](r,"2, 6, 3"),
 '304-2':r=>+r===Math.min(...[407,470,704,740]),
 '304-3':r=>+r===Math.min(...[314,341,413,431].filter(x=>x>341)),
 '304-4':r=>Number('5827'.replace(r,''))===Math.max(...[...'5827'].map(x=>Number('5827'.replace(x,'')))),
 '305-1':r=>valid[305](r,2,14),
 '305-2':r=>+r+11===6*2,
 '305-3':r=>+r===Math.ceil(17/4),
 '305-4':r=>3*2+4*r===14,
 '306-1':r=>valid[306](r,20,5,12),
 '306-2':r=>+r===Array.from({length:10},(_,i)=>i+1).filter(x=>x%2===0).length,
 '306-3':r=>+r===40-3*8,
 '306-4':r=>+r===5-13%5,
 '307-1':r=>valid[307](r,20,7),
 '307-2':r=>+r===2*3-1,
 '307-3':r=>r==='ABCD'[(1+6)%4],
 '307-4':r=>+r===Math.ceil(21/8),
 '308-1':r=>valid[308](r,"31 18 40 52","12 16 21 23",31,12),
 '308-2':r=>6+ +r+9===20,
 '308-3':r=>r==='ABCDEFGHI'[6-3+2],
 '308-4':r=>+r+2===7,
 '309-1':r=>valid[309](r,"●","▲"),
 '309-2':r=>r[0]===r[2]&&r[1]-r[0]===1,
 '309-3':r=>r.indexOf('■')-r.indexOf('▲')>1,
 '309-4':r=>r.length===4&&r[0]==='2'&&r[2]==='0',
 '310-1':r=>valid[310](r,"9, 17, 11, 6",10,"11, 17"),
 '310-2':r=>r>100&&r-100===100-94,
 '310-3':r=>![1,2,3,4,5,6].some(x=>r-x>=1&&r-x<=6),
 '310-4':r=>numbers(r).reduce((a,b)=>a+b)<=90,
 '401-1':r=>valid[401](r,300,250,349),
 '401-2':r=>Math.round(r/100)===20&&Math.round(r/1000)===2,
 '401-3':r=>Math.floor(r/100)%10===6,
 '401-4':r=>Math.round(r/10)*10-r===3,
 '402-1':r=>valid[402](r,"●■▲●■◆","◆■◆●▲●"),
 '402-2':r=>15+13-r===24,
 '402-3':r=>[...'ABCDE'].filter(x=>'ABCD'.includes(x)!=='BCE'.includes(x)).length===+r,
 '402-4':r=>new Set(numbers(r)).size>1,
 '403-1':r=>valid[403](r,"A F C B","A","F","A C B"),
 '403-2':r=>r.indexOf('D')<r.indexOf('C')&&r.indexOf('C')<r.indexOf('A')&&r.indexOf('A')<r.indexOf('B'),
 '403-3':r=>+r===['A','X','B','C'].indexOf('X')+1,
 '403-4':r=>+r+6+1===18,
 '404-1':r=>valid[404](r,"●","▲","■","◆"),
 '404-2':r=>+r===['ABC','ACB','BAC','BCA','CAB','CBA'].filter(s=>Math.abs(s.indexOf('A')-s.indexOf('B'))===1).length,
 '404-3':r=>r==='ACBD'[1],
 '404-4':r=>r.includes('◆▲')&&r.slice(1,-1).includes('●'),
 '405-1':r=>valid[405](r,25,6,18),
 '405-2':r=>+r===36-30,
 '405-3':r=>+r===(8-2)*6,
 '405-4':r=>+r+380-40===1000,
 '406-1':r=>valid[406](r,15,6,21),
 '406-2':r=>(38+5)-(9+5)===+r,
 '406-3':r=>2*r+ +r===27,
 '406-4':r=>2*r+7===25,
 '407-1':r=>valid[407](r,5,6),
 '407-2':r=>+r===(5-2)**2,
 '407-3':r=>numbers(r).reduce((a,b)=>a*b)!==12,
 '407-4':r=>+r===4+4*2,
 '408-1':r=>valid[408](r,4),
 '408-2':r=>+r===6*2*2/8,
 '408-3':r=>2*(8+ +r)===26,
 '408-4':r=>+r===4*(6-6/2),
 '409-1':r=>valid[409](r,113,117),
 '409-2':r=>r>=60&&r<=80&&r%7===0&&r%5===0,
 '409-3':r=>(r<40)!==(r%2===0),
 '409-4':r=>r>500&&r[0]>r[1]&&r[1]>r[2]&&[...r].reduce((s,c)=>s+ +c,0)===12,
 '410-1':r=>valid[410](r,5,6),
 '410-2':r=>+r===4*3/2,
 '410-3':r=>+r===4*(4-1),
 '410-4':r=>+r===3+1,
};
assert.equal(Object.keys(matches).length,160);
for(const source of Object.values(logic.grades).flat()){
 const key=source.id.slice(-5),options=Array.from(source.texts.sk[1]);
 assert.deepEqual(options.filter(matches[key]),[options[0]],source.id+' '+options);
}
const loader=createGarageLoader(p=>readFile(new URL('../hra/garaz-kos/'+p,import.meta.url)));
const scripts={sk:/[a-z]/i,en:/[a-z]/i,de:/[a-zäöü]/i,ru:/\p{Script=Cyrillic}/u,
 'zh-Hans':/\p{Script=Han}/u,ja:/[ぁ-ヿ]/u,hi:/\p{Script=Devanagari}/u};
const added=q=>q.idOtazky.includes('/a2-');
const cards=[],stats=[],sets=[],traces=[],cycles=[];
const numeric=v=>numbers(v.join(' ')).sort(asc);
const unitCounts=v=>v.join(' ').replaceAll('мл','ml').replaceAll('см','cm').match(/°C|(?<=\d\s?)(?:cm|ml)/gu)?.sort()??[];
for(const l of LOCALES)for(const g of [1,2,3,4]){
 const cfg=config(l,g,6),{items}=await loader.prepare(cfg);
 const bank=new Map(items.filter(q=>q.id.includes('/a2-')).map(q=>[q.id,q]));
 assert.equal(bank.size,80);
 if(l==='sk'&&g<=2){
   assert.ok(!P.offered(l,g).includes('anglictina'));
   assert.ok(!items.some(r=>r.subject==='anglictina'));
 }
 for(const subject of ['logika','prirodoveda']){
   const isLogic=subject==='logika',src=isLogic?logic.grades[g]:science[g];
   const introduced=new Map(),families=new Map(),counts=[],bonuses=[];
   for(let L=1;L<=9;L++){
     const conf=config(l,g,L),all=P.regularPool(subject,{uroven:L},conf);
     const extra=all.filter(added),expected=src.filter(x=>isLogic||x.minLevel<=L);
     assert.equal(extra.length,isLogic||L>=6?40:L===5?20:0);
     assert.deepEqual(new Set(extra.map(q=>q.idOtazky.split('/').at(-1))),new Set(expected.map(x=>x.id)));
     counts.push(extra.length);
     if(!isLogic){
       const level=Math.min(L+1,9),bonus=P.bonusPool(subject,level,L,conf).filter(added);
       assert.deepEqual(new Set(bonus.map(q=>q.idOtazky)),new Set([...bank.values()].filter(q=>q.subject===subject&&q.levels.includes(level)).map(q=>q.id)));
       bonuses.push(bonus.length);
     }
     if(L===(isLogic?1:6)){
       const pool=all.map(q=>({...q,prompt:U.view(q,l)?.prompt})).filter(q=>q.prompt);
       const words=rows=>new Set(rows.map(H.wording)).size;
       assert.equal(words(pool)-words(pool.filter(q=>!added(q))),40,l+g+subject);
       if(l==='sk')sets.push({subject,g,L,scope:'regular',pool});
     }
     if(l==='sk'&&(isLogic?L===1:L===5||L===6)){
       sets.push({subject,g,L,scope:'new',pool:extra.map(q=>({...q,prompt:U.view(q,l).prompt}))});
       if(L===5)sets.push({subject,g,L,scope:'regular',pool:all.map(q=>({...q,prompt:U.view(q,l)?.prompt})).filter(q=>q.prompt)});
     }
     for(const task of extra){
       const id=task.idOtazky,k=l+' '+id,row=bank.get(id);
       assert.ok(row?.levels.includes(L),k);
       if(introduced.has(id))continue;
       introduced.set(id,L);
       const family=H.family(task),source=src.find(x=>x.id===id.split('/').at(-1));
       assert.ok(family&&family===H.family({id})&&family!=='series'&&family!=='pattern',k);
       families.set(family,(families.get(family)??0)+1);
       const proof=U.proofFor(task,subject,conf);
       const check={id,grade:g,locale:l,subject};
       assert.ok(proof&&proof===gradeProof(check)&&proof===row.proof,k);
       assert.ok(!gradeProof({...check,grade:g+1})&&!gradeProof({...check,subject:isLogic?'prirodoveda':'logika'}),k);
       assert.ok(!U.proofFor(task,subject,config(l,g+1,L)),k);
       assert.equal(row.sourceId,id);assert.equal(row.subject,subject);
       assert.deepEqual([...row.levels],Array.from({length:10-L},(_,i)=>L+i));
       const v=P.shown({task,kind:'regular',shuffle:.14},subject,{uroven:L},conf);
       assert.equal(v.sourceLang,l,k);assert.equal(v.required,1,k);
       const {prompt,why,options,answers}=v;
       const native=source.texts[l],base=source.texts.sk;
       assert.equal(prompt,native[0],k);assert.equal(why,native[2],k);
       assert.deepEqual([...answers],[native[1][0]],k);
       assert.ok(scripts[l].test(prompt)&&scripts[l].test(why),k+' '+why);
       assert.ok(!/undefined|NaN|@\d|\uFFFD|\{[a-z]\}/.test([prompt,why,...options].join(' ')),k);
       assert.deepEqual(numeric(native),numeric(base),k);
       if(source.id.endsWith('-204-1'))assert.ok([prompt,why].every(t=>/cm|сантиметр|厘米/u.test(t)),k);
       if(!isLogic)assert.deepEqual(unitCounts(native),unitCounts(base),k);
       const symbols=t=>t.match(/[●▲■◆↑↓←→]/gu)?.sort()??[];
       if(isLogic)for(const col of [0,2]){
         assert.deepEqual(symbols(native[col]),symbols(base[col]),k);
         assert.deepEqual(numbers(native[col]).sort(asc),numbers(base[col]).sort(asc),k);
       }
       if(l!=='en')assert.notEqual(prompt,source.texts.en[0],k);
       assert.equal(row.prompt,prompt,k);assert.equal(row.why,why,k);
       assert.equal(new Set(options).size,4,k);
       assert.deepEqual([...row.answers],[...answers],k);
       assert.deepEqual([...row.options].sort(),[...options].sort(),k);
       const host=node(),submitted=[];
       A.render(host,v,cfg.jazyk,id,opt=>submitted.push(opt),l,g);
       const grid=host.children[0].children[0];
       assert.equal(grid.className.includes('volba-prirodoveda'),!isLogic,k);
       assert.equal(grid.children.length,4,k);
       for(const [index,b] of grid.children.entries()){
         assert.equal(b.children[1].textContent,options[index],k);
         b.onclick();
         assert.equal(submitted[index],options[index],k);
         assert.equal(A.grade(v,submitted[index]),Number(options[index]===answers[0]),k);
       }
       cards.push({g,l,id,L,subject,family,prompt,why,choices:[...options],s:answers[0]});
     }
   }
   assert.equal(introduced.size,40);assert.equal(families.size,5);
   assert.ok([...families.values()].every(x=>x===8));
   stats.push({l,g,subject,counts,bonuses,families:Object.fromEntries(families)});
 }
}
assert.equal(cards.length,2240);
evidence('m3-cards',cards);

// The same IDs and families serve all translations. Use SK for the ordering traces.
// Keep close returns forced by the remaining pool separate from avoidable ones.
for(const {pool,subject,g,L,scope} of sets)for(const seed of [173,947]){
 const s={},random=rng(seed),last=new Map(),types=new Map(),trace=[];
 const size=new Set(pool.map(H.wording)).size;
 const passes=[new Set(),new Set()],gap=Math.min(20,Math.floor(pool.length/2));
 let min=Infinity,immediate=0,afterTwo=0,forced=0,avoidable=0,minFamily=Infinity;
 for(let i=0;i<2*size;i++){
   const h=H.history(s),q=H.order(pool,h,random)[0],id=q.idOtazky,key=H.wording(q),f=H.family(q);
   const distance=i-Math.max(last.get(id)??-Infinity,last.get(key)??-Infinity);
   const familyGap=f?i-(types.get(f)??-Infinity):Infinity;
   if(distance===1)immediate++;
   if(distance===2)afterTwo++;
   if(familyGap<=2){
     const u=H.usage(q,h);
     if(pool.some(t=>{
       const v=H.usage(t,h);
       return v.count===u.count&&v.age>gap&&i-(types.get(H.family(t))??-Infinity)>2;
     }))avoidable++;
     else forced++;
   }
   min=Math.min(min,distance);minFamily=Math.min(minFamily,familyGap);
   passes[Math.floor(i/size)].add(key);
   last.set(id,i);last.set(key,i);if(f)types.set(f,i);
   trace.push([id,key,f,distance,familyGap]);
   assert.ok(H.record(s,q,'m3-'+i,'otazka'));
 }
 const distinct=passes.map(pass=>pass.size);
 const row={g,subject,L,scope,seed,rows:pool.length,size,distinct,min,immediate,afterTwo,minFamily,forced,avoidable,trace:traces.length};
 cycles.push(row);traces.push(trace);
 assert.equal(immediate+afterTwo+avoidable,0,JSON.stringify(row));
 assert.deepEqual(distinct,[size,size],JSON.stringify(row));
}
evidence('m3-cycles',traces);
evidence('m3',{stats,cycles});
console.log('PASS logic solutions',Object.keys(matches).length,'localized cards',cards.length,'cycles',cycles.length,'min',Math.min(...cycles.map(x=>x.min)),'forced',cycles.reduce((s,x)=>s+x.forced,0));
