import {CATALOG} from './katalog-hracov.mjs';
export const SHAPES=Object.freeze({'2-1-1':[2,1,1],'1-2-1':[1,2,1],'1-1-2':[1,1,2]});
export const ROLES=['keeper','defense','midfield','attack'];
export const PRICES=[300,600,1200,2400];
const player=(id,role)=>Object.freeze({id,name:id,role,stamina:3,passing:3,shot:3,...(role==='keeper'?{reflex:3}:{})});
const FREE=Object.freeze([player('Mia','keeper'),player('Tobi','defense'),player('Max','defense'),player('Filip','defense'),player('Nina','midfield'),player('Leo','attack'),player('Ela','attack')]);
const index=new Map(CATALOG.map(p=>[p.id,p]));
if(index.size!==52||FREE.some(p=>index.has(p.id))||CATALOG.some(p=>!ROLES.includes(p.role)||!PRICES.includes(p.price)))throw new Error('Invalid approved football catalog');
export const stock=()=>CATALOG;
export const roster=owned=>[...FREE,...owned.map(id=>index.get(id)).filter(Boolean)];
export function slots(formation){
 if(!Object.hasOwn(SHAPES,formation))return [];
 const [d,m,a]=SHAPES[formation];
 return [{role:'keeper'},...Array.from({length:d},()=>({role:'defense'})),...Array.from({length:m},()=>({role:'midfield'})),...Array.from({length:a},()=>({role:'attack'})),{role:'attack',bench:true},{role:'defense',bench:true}];
}
export function validPlan(list,formation,ids){
 const targets=slots(formation);
 if(targets.length!==7||!Array.isArray(ids)||ids.length!==7||new Set(ids).size!==7)return false;
 const byId=new Map(list.map(p=>[p.id,p]));
 return targets.every((slot,i)=>byId.get(ids[i])?.role===slot.role);
}
export function pickPlan(list,formation,preferred=[]){
 if(!Object.hasOwn(SHAPES,formation))return null;
 const byId=new Map(list.map(p=>[p.id,p])), used=new Set();
 const ordered=i=>[preferred[i],...preferred,...byId.keys()];
 const ids=slots(formation).map((slot,i)=>{
  const id=ordered(i).find(id=>!used.has(id)&&byId.get(id)?.role===slot.role);if(id)used.add(id);return id;
 });
 return validPlan(list,formation,ids)?ids:null;
}
export function changeSlot(list,formation,ids,index,id){
 const out=ids.slice(), pos=out.indexOf(id);
 if(!Number.isInteger(index)||index<0||index>=out.length)return null;
 if(pos>=0)[out[index],out[pos]]=[out[pos],out[index]];
 else out[index]=id;
 return validPlan(list,formation,out)?out:null;
}
export function ownTeam(list,formation,ids,kit){
 if(!validPlan(list,formation,ids))return null;
 const byId=new Map(list.map(p=>[p.id,p])), all=ids.map(id=>({...byId.get(id)}));
 return {kit,on:all.slice(0,5),bench:all.slice(5)};
}
