import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createGarageLoader} from '../hra/js/garaz-kos.mjs';
import '../preteky/stav-otazok-kos.js';
import {MATH} from '../preteky/matematika-kos.mjs';
const {project,freezeQuestions}=await import('../preteky/kos-preteky.mjs');
const loader=createGarageLoader(path=>readFile(new URL('../hra/garaz-kos/'+path,import.meta.url)));
// Check the arithmetic actually shown to the child, in every locale.
// Evaluate only numbers, grouping and the elementary operators used in MATH.
function verifySteps(text,row){
 const val=exp=>{
   const tokens=exp.replace(/(?: cm| m²?| €)/gu,'').replaceAll(',','.').replaceAll(' ','').match(/\d+(?:\.\d+)?|./gu);
   function atom(){
     const head=tokens.shift();
     let n;
     if(head==='√')n=Math.sqrt(atom());
     else if(head==='('){n=sum();assert.equal(tokens.shift(),')');}
     else {n=Number(head);assert.ok(Number.isFinite(n),exp);}
     if(tokens[0]==='²'){tokens.shift();n*=n;}
     return n;
   }
   function product(){
     let v=atom();
     while(['×','÷'].includes(tokens[0]))v*=tokens.shift()==='×'?atom():1/atom();
     return v;
   }
   function sum(){
     let v=product();
     while(['+','−'].includes(tokens[0]))v+=(tokens.shift()==='+'?1:-1)*product();
     return v;
   }
   const v=sum();assert.equal(tokens.length,0,exp);return v;
 };
 // A1 also gives a localized hint. Check the worked calculation after it,
 // independently from the answer derived from the input in vlna1-a1.mjs.
 if(/^mat-\d-a-/.test(row[0])){
   const answer=Number(row[2][row[3]]);
   const work=text.match(/(?:^| )([0-9°()<>≈→▲■ +×÷−=]+)$/u)?.[1].trim();
   assert.ok(work,text);
   if(work.includes(' < ')){
     const cells=work.split(' < ').map(Number);
     assert.ok(cells.length===3&&cells[0]<cells[1]&&cells[1]<cells[2]);
     assert.equal(answer,row[0].includes('-min-')?cells[0]:cells[2]);
   }else if(work.includes(' ≈ ')){
     const [a,b]=work.split(' ≈ ').map(Number);
     assert.equal(Math.round(a/10)*10,b);assert.equal(answer,b);
   }else if(work.includes(' → ')){
     assert.equal(Number(work.split(' → ').at(-1)),answer);
   }else{
     const [a,b]=work.replaceAll('°','').split(' = ');
     assert.equal(val(a),answer,text);assert.equal(val(b),answer,text);
   }
   return;
 }
 const stripped=text.replace(/^.*?[.。।]\s+/u,'');
 for(const step of stripped.split('→')){
   const terms=step.trim().replace(/^x = /,'').split('=').map(s=>s.trim());
   if(terms.length>1){
     const n=val(terms[0]);
     for(const side of terms.slice(1))assert.ok(Math.abs(n-val(side))<1e-8,text);
   }else if(/[<>≥]/u.test(step)){
     const [a,op,b]=step.trim().split(' ');
     assert.ok(op==='>'?+a>+b:op==='<'?+a<+b:+a>=+b,text);
   }
 }
 const answer=row[2][row[3]];
 if(row[0].includes('-zaokruhlovanie-')){
   assert.equal(Math.round(parseInt(text)/10)*10,Number(answer));assert.ok(text.endsWith('→   '+answer));
 }
 const rad=row[0].match(/√(\d+)/)?.[1];
 if(row[0].includes('-odmocnina-'))assert.ok((text.includes('√')&&text.endsWith('= '+answer))||(rad&&stripped===`${answer} × ${answer} = ${rad}`),text);
}
let count=0,math=0,missing=0;
for(const cell of Object.keys(MATH)){
 const [l,g]=cell.split('/'),grade=+g;
 const bank=await loader.prepare({jazyk:l==='sk'?'sk':'en',jazykRozhrania:l,rocnik:grade,zvolenyJazyk:true});
 const source=new Map(bank.items.map(v=>[v.id,v]));
 const rows=project(bank);
 for(const q of rows){
   assert.equal(q.locale,l);assert.equal(q.grade,grade);
   if(q.subject==='matematika'){
     const v=MATH[cell].find(r=>r[0]===q.id);
     assert.equal(v[4],q.why);verifySteps(q.why,v);assert.doesNotMatch(q.why,/undefined|NaN/);math++;
   }else{
     const v=source.get(q.id);
     assert.equal(v.why,q.why);assert.equal(v.answers[0],q.options[q.correctIndex]);count++;
   }
   if(!q.why?.trim()){if(!missing)console.log(q);missing++;}
 }
 const seq=new Set();
 for(let j=0;j<20;j++){
   const {questionSnapshot:{items}}=freezeQuestions(bank,'test-'+j);
   assert.equal(items.length,10);
   assert.equal(new Set(items.map(x=>x.subject)).size,new Set(rows.map(x=>x.subject)).size);
   assert.ok(items.every((x,k)=>!k||items[k-1].subject!==x.subject));
   seq.add(items.map(x=>x.subject).join());
 }
 assert.ok(seq.size>1);
}
console.log({cells:Object.keys(MATH).length,count,math,missing});assert.equal(missing,0);
