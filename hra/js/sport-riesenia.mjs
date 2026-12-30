// Explanations stay outside the seven stamped fields and outside the v7 profile.
export function missing(q,source,reason='missingWhy'){
 const entry={id:q.id,source,lang:q.locale,grade:q.grade,reason,timestamp:Date.now()};
 try{
  const k='mestecko-diagnostika-otazok',rows=JSON.parse(localStorage.getItem(k)||'[]');
  localStorage.setItem(k,JSON.stringify([...rows.slice(-39),entry]));
 }catch{/* No access to diagnostics must never change a save. */}
 return null;
}
export function reserveWhy(q){
 const type=q.id.split('/')[3],ans=q.options[q.correctIndex],s=q.prompt;
 const seq=s.split('…')[0].match(/\d+/g)?.map(Number)||[];
 const [a,b,c]=seq;
 const eq=expr=>expr+' = '+ans;
 const decimal=s.match(/\d+(?:[.,]\d+)?/g)||[];
 if(type.startsWith('series-')){
  const x=seq.at(-1),y=seq.at(-2),n=seq.length;
  switch(type){
   case 'series-1':case 'series-2':return eq(x+' + '+(x-y));
   case 'series-3':return eq(x+' − '+(y-x));
   case 'series-4':return eq(x+' + '+n);
   case 'series-5':return eq(x+' × 2');
   case 'series-6':return eq(x+(n%2?' + 2':' − 1'));
   case 'series-7':return eq(y+' + '+x);
   case 'series-8':return eq(x+' × 3 + 1');
   case 'series-9':return eq(x+' + '+n+'²');
  }
 }
 switch(type){
  case 'add':case 'add-tens':case 'decimal-add':return ans+' − '+decimal[1]+' = '+decimal[0];
  case 'missing-add':case 'linear-add':return eq(b+' − '+a);
  case 'sub':case 'decimal-sub':return ans+' + '+decimal[1]+' = '+decimal[0];
  case 'divide':return b+' × '+ans+' = '+a;
  case 'linear':case 'missing-factor':return eq(b+' ÷ '+a);
  case 'times':return eq(Array(b).fill(a).join(' + '));
  case 'order':return eq(a+' + ('+b+' × '+c+') = '+a+' + '+b*c);
  case 'round':return a+' = '+(a-a%10)+' + '+a%10+'   →   '+a%10+(a%10>=5?' ≥ 5':' < 5')+'   →   '+ans;
  case 'decimal-times10':return ans+' ÷ 10 = '+decimal[0];
  case 'percent':return eq(a+' × '+b+' ÷ 100');
  case 'frac-sum':return eq('('+a+' + '+c+') / '+b);
  case 'frac-part':{
   const [whole,num,den]=q.locale==='ja'?[a,c,b]:['hi','zh-Hans'].includes(q.locale)?[a,b,c]:[c,a,b];
   return eq(whole+' ÷ '+den+' × '+num);
  }
  case 'signed-sum':return eq(s.replace(/\s*=\s*\?$/u,'').replace('+ (−','− ').replace(')',''));
  case 'expression':return eq(b+' × '+a+' + '+c+' = '+b*a+' + '+c);
  case 'square':return eq(a+' × '+a);
  case 'sqrt':return ans+' × '+ans+' = '+a;
 }
 return null;
}
export async function explanations(rows,saved,source){
 const out={},pending=[];
 let legacy;
 for(const q of rows){
  let why=q.why||saved?.[q.id];
  if(!why?.trim()&&q.id.startsWith('V8/'))why=reserveWhy(q);
  if(!why?.trim()){
   legacy??=await import('../data/sport-legacy.mjs?v=vlna-a-20261230-1').then(m=>m.legacy).catch(()=>({}));
   const prefix=q.locale+'/'+q.grade+'/';
   why=legacy[q.id.startsWith(prefix)?q.id:prefix+q.id];
  }
  if(why?.trim())out[q.id]=why;
  else pending.push(q);
 }
 if(!pending.length)return out;
 // Old unstamped explanations can only be supplemented from the same grade and locale.
 const {locale:l,grade:g}=pending[0];
 const key='mestecko-stare-vysvetlenia-'+source;
 // Only one open match and one open race per profile. Keep their verified
 // supplements outside the immutable snapshots, even across a page reload.
 const ids=JSON.stringify([l,g,...pending.map(q=>q.id)]);
 try{
  const memo=JSON.parse(localStorage.getItem(key));
  if(memo?.ids===ids&&pending.every(q=>typeof memo.why?.[q.id]==='string'&&memo.why[q.id].trim()))
   return {...out,...memo.why};
 }catch{/* Storage is optional. */}
 let index;
 try{
  const [{prepareUpgradeCatalogue},{MATH}]=await Promise.all([
   import('./garaz-kos.mjs?v=vlna-a-20261230-1'),import('../../preteky/matematika-kos.mjs?v=vlna4-b2')]);
  const bank=await prepareUpgradeCatalogue({jazyk:l==='sk'?'sk':'en',jazykRozhrania:l,rocnik:g,zvolenyJazyk:true});
  index=new Map([...bank.items.map(q=>[q.id,q.why]),...MATH[l+'/'+g].map(q=>[q[0],q[4]])]);
 }catch{/* Retry when the exact bank is available. */}
 for(const q of pending){
  const why=index?.get(q.id);
  if(!why?.trim())return missing(q,q.id.startsWith('V8/')?'rezerva':index?source:'offline');
  out[q.id]=why;
 }
 try{localStorage.setItem(key,JSON.stringify({ids,why:Object.fromEntries(pending.map(q=>[q.id,out[q.id]]))}));}
 catch{/* In-memory explanations still cover the current session. */}
 return out;
}
