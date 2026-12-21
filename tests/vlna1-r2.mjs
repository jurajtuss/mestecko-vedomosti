// Target only the four findings from M2 R1. Run with Node 24.
import assert from 'node:assert/strict';
import {runtime,storage,read,config} from './vlna1-runtime.mjs';
const ui=read('hra/js/ui.js'),entry=read('futbal/vstup.mjs');
function part(code,begin,end){
 const a=code.indexOf(begin),b=code.indexOf(end,a+begin.length);
 assert.ok(a>=0&&b>a,begin);
 return code.slice(a,b);
}
const {ctx,run}=runtime();
ctx.localStorage=storage();ctx.document=new EventTarget();
run(read('hra/tovarne/pravidla.js'));
const db=run('vytvoritUlozenieHry()'),H=run('MestoHistoria');
await db.inicializovat();
const {subjectPractice,...settings}=config('sk',1);
await db.nastavit(settings);
const {stav}=await db.upravitPriebeh(s=>{
 const city=run('MestoStavba').city({});city.steps.domy=16;
 return {vystavba:city,mince:2.5,tovarne3d:{F1:{active:true,stock:10,time:Date.now()-4000,groups:1}}};
});
Object.assign(ctx,{stav,ulozenie:db,obnovitPenazenky(){}});
run(part(ui,'  function displayContext(','  const ulozitMinihru ='));
run(part(ui,'  const incomeTab=','  if(!document.hidden) await income('));
run(part(ui,'  document.addEventListener("visibilitychange",()=>income','  window.addEventListener("pagehide",'));
const node={isConnected:true,closest:()=>null,getClientRects:()=>[{}]};
const current=async()=>(await db.nacitat()).stav;
for(const [n,mode] of ['otazka','tovaren/F1','pristav'].entries()){
 const q={id:'card'+n,token:'token'+n},item=n?q:null;
 ctx.document.hidden=true;
 const pending=H.observe(q,q.token,mode,item,node);
 const before=await current();
 assert.equal(before.priebeh.historiaOtazok?.n??0,n);
 ctx.document.hidden=false;
 ctx.document.dispatchEvent(new Event('visibilitychange')); // income("enter") registered first
 assert.equal(await pending,true);
 const after=await current();
 assert.equal(after.revizia,before.revizia+2);
 assert.equal(after.priebeh.historiaOtazok.n,n+1);
 if(item)assert.equal(after.priebeh.otvoreneMini[mode].token,q.token);
 ctx.stav=before; // concurrent tab received the same question
 assert.ok(await H.observe(q,q.token,mode,item,node));
 assert.equal((await current()).revizia,after.revizia);
}
assert.ok((await current()).priebeh.tovarne3d.F1.stock>10);
const tick=run('income("tick")');
assert.ok(await H.observe({id:'tick'},'tick','otazka'));await tick;
for(const change of [s=>{s.priebeh.tovarne3d.F1.groups++;return s.priebeh;},s=>({...s.priebeh,otvoreneMini:{}})]){
 await db.upravitPriebeh(change);
 assert.equal(await H.observe({id:'late'},'other','tovaren/F1',{token:'other'}),false);
}
await db.nastavit({rocnik:2});
assert.equal(await H.observe({id:'late'},'other','otazka'),false);
assert.equal((await current()).priebeh.historiaOtazok.n,4);
console.log('PASS P1.1 • enter × 3, tick, stock, idempotent lock, stale attempt/grade rejected');

const invoke=run('(native,lease)=>{let {held,epoch,generation}=lease;'+
 part(entry,'   async function onShown(','   async function checkpt(')+'return onShown("r","p",4);}');
const lease={held:true,epoch:1,generation:1};
for(const [cases,expected,calls] of [[['stale','ok'],true,2],[['stale','stale','ok'],true,3],
 [['stale','stale','stale'],false,3],[['unavailable'],false,1],[['replaced'],false,1]]){
 let rev=5,count=0;
 const state={phase:'question',roundId:'r',pending:{id:'p'},revision:4};
 const ack=await invoke({view:()=>({state,nativeRevision:rev}),async shown(id,prompt,revision,nativeRevision){
  assert.deepEqual([id,prompt,revision,nativeRevision],['r','p',4,rev++]);
  const v=cases[count++];
  if(v==='replaced')state.pending.id='new';
  return v==='ok'?{ok:true}:{ok:false,reason:v==='replaced'?'stale':v};
 }},lease);
 assert.equal(ack.ok,expected);assert.equal(count,calls);
}
assert.match(entry,/onShown,\s+onExit:/);
console.log('PASS P1.2 • fresh revision, up to three tries, no retry after a different question or non-stale error');

const html=read('hra/index.html'),css=read('hra/css/styl.css');
assert.match(css,/#matematika-obsah\.ma-vysledok #otazka-form\s*\{display:none/);
assert.match(html,/<div id="otazka-form">\s*<h3[^>]*><\/h3>\s*<div id="mat-volby"><\/div>\s*<\/div>\s*<p id="vysledok"[^>]*><\/p>\s*<div id="mat-cvicenie"><\/div>/);
const hosts={'mat-volby':{replaceChildren(){}},'mat-cvicenie':{replaceChildren(){this.nodes=[];},append(...nodes){this.nodes.push(...nodes);}}};
ctx.document.createElement=()=>({});
const draw=run('(prvok,vysledok)=>{const moznoOdpovedat=false,jazyk="sk",code="sk",grade=5;'+
 part(ui,'    const host=prvok("mat-volby")','    prvok("cena").hidden')+'}');
const task=run('matematikaPreRocnik(1,5).find(q=>Number(q.spravnaOdpoved)>=6)');
draw(id=>hosts[id],{id:'p',ciastocna:true,zadanie:{...task,dveMoznosti:true}});
const [button]=hosts['mat-cvicenie'].nodes;
assert.equal(button.textContent,'Precvičiť bez odmeny');assert.equal(typeof button.onclick,'function');
draw(id=>hosts[id],null);assert.equal(hosts['mat-cvicenie'].nodes.length,0);
console.log('PASS P1.3 • practice is outside hidden form, has click handler and clears on change');
const relevant=run('('+part(ui,'        const relevant=',';\n        if(relevant(').split('const relevant=')[1]+')');
for(const k of ['historiaOtazok','preteky3dV1','futbal3dV1','mince']){
 assert.equal(relevant(stav),relevant({...stav,priebeh:{...stav.priebeh,[k]:123}}));
}
assert.notEqual(relevant(stav),relevant({...stav,cakajuce:{otazka:{id:'new'}}}));
console.log('PASS P2 • wallet-only refresh for journal and sports, changed attempt still redraws');
