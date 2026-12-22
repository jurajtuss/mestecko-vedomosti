"use strict";

globalThis.MestoPrahPredmetov=(()=>{
  // Match the native city's threshold vocabulary without importing the full city
  // question engine into the race. Only the original preparation rows are exempt.
  const defaults=Object.freeze({fyzika:6,chemia:7});
  const level=n=>Number.isInteger(n)&&n>=1&&n<=9?n:1;
  const cutoff=(subject,conf)=>{
    const value=conf?.[subject+"Od"];
    return value===6||value===7?value:defaults[subject];
  };
  function unlocked(subject,grade,practice,conf){
    const start=cutoff(subject,conf);
    return grade>=start&&level(practice)>=start;
  }
  function allowed(row,practice,conf){
    const {id,grade,subject,levels}=row;
    if(grade===1&&row.locale!=="sk"&&row.locale!=="en"&&/^logika\/l1\/3[4-9]$/.test(id))return false;
    if(subject==="anglictina"&&grade<3)return false;
    if(!Array.isArray(levels)||!levels.includes(level(practice)))return false;
    if(!Object.hasOwn(defaults,subject))return true;
    const attained=level(practice);
    if(!Number.isInteger(grade)||grade<5||grade>9||typeof id!=="string")return false;
    if(id.startsWith(subject+"-priprava/atlas-v1/g"+grade+"/"))
      return !id.includes("/b-")||unlocked(subject,grade,attained,conf);
    if(!unlocked(subject,grade,attained,conf))return false;
    const group=grade>=8?"g89":subject==="fyzika"?"g67":grade===6?"u6":"g7";
    const prefix=subject+"/"+group+"/";
    return id.startsWith(prefix)&&/^\d+$/.test(id.slice(prefix.length));
  }
  function raceScope(settings,progress){
    const subjectPractice=Object.freeze(Object.fromEntries(
      ["slovencina","anglictina","logika","prirodoveda","fyzika","chemia"].map(s=>[s,level(progress.ucivo?.[s]?.uroven)])
    ));
    const history=globalThis.MestoHistoria.history(progress);
    return Object.freeze({fyzikaOd:cutoff("fyzika",settings),chemiaOd:cutoff("chemia",settings),subjectPractice,history});
  }
  return Object.freeze({allowed,unlocked,raceScope});
})();
