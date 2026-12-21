"use strict";

// Loses only the current run. Independent of K29 rewards and storage.
// Call only after the current attempt has been atomically consumed.
const MestoGarazSeria = Object.freeze({
  odpoved({stupen, seria}, spravna, maxStupen=5, partial=false) {
    if (!Number.isSafeInteger(maxStupen)||maxStupen<1||
        !Number.isSafeInteger(stupen)||stupen<0||stupen>maxStupen||
        !Number.isInteger(seria)||seria<0||seria>2||typeof spravna!=="boolean"||
        (stupen===maxStupen&&seria!==0)) {
      throw new TypeError("Neplatný postup úprav auta.");
    }
    if(partial)return {stupen,seria,pridana:false};
    const pridana = stupen<maxStupen && spravna && seria===2;
    return {
      stupen: stupen + Number(pridana),
      seria: stupen===maxStupen || !spravna || pridana ? 0 : seria+1,
      pridana
    };
  }
});
