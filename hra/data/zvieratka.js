"use strict";
// Kotvy labiek a bezpečné trasy odmerané na pozadiach konkrétnych izieb.
// Dĺžka trasy je celý počet cyklov. Po otočení sú obe labky opäť pri trupe.
const PET_ART = {
  psik: { src:"animacia/psik.webp",w:240,h:184,base:151,stride:64,
    cells:{pokoj:[0,20],vstan:[20,10],krok:[30,32],rozbeh:[62,6],zastav:[68,6],
      skok:[74,12],cuch:[86,16],obrat:[102,20]} },
  skrecok: {src:"animacia/skrecok.webp",w:144,h:112,base:91,stride:36,
    cells:{pokoj:[0,20],krok:[20,16],rozbeh:[36,4],zastav:[40,4],
      skok:[44,12],cuch:[56,16],obrat:[72,20]} }
};
const PET_ROUTES = {
  "L2/zahrada/pozadie.webp":{id:"psik",home:[507,806],cycles:[4,3,5],scale:.87},
  "L3/predsien/pozadie.webp":{id:"psik",home:[1266,935],landing:[1148,963],
    cycles:[4,3,5],scale:.96,bed:true},
  "L2/detska/pozadie.webp":{id:"skrecok",home:[780,849],wheel:[845,812,23],
    rim:[845,834],cycles:[4],scale:.37}
};
