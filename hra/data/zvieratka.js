"use strict";
// Kotvy labiek a bezpečné trasy odmerané na pozadiach konkrétnych izieb.
// Do ďalších úrovní sa pilot nerozširuje automaticky.
const PET_ART = {
  psik: { src:"animacia/psik.webp", w:240,h:184,base:151,stride:56.6834,
    cells:{pokoj:[0,16],vstan:[16,7],krok:[23,16],cuch:[39,12],obrat:[51,11]} },
  skrecok: {src:"animacia/skrecok.webp",w:144,h:112,base:91,stride:36.484,
    cells:{pokoj:[0,16],krok:[16,16],cuch:[32,12],obrat:[44,11]} }
};
const PET_ROUTES = {
  "L2/zahrada/pozadie.webp":{id:"psik",home:[507,800],via:[444,832],
    goals:[[281,858],[346,876],[310,827]],scale:.87},
  "L3/predsien/pozadie.webp":{id:"psik",home:[1266,935],via:[1150,964],
    goals:[[889,951],[995,929],[933,976]],scale:.96,bed:true},
  "L2/detska/pozadie.webp":{id:"skrecok",home:[780,849],wheel:[845,812,23],
    goals:[[845,834]],scale:.37}
};
