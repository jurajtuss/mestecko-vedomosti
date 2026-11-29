"use strict";
const PODKLADY_STAVBY = {
  "o3": [
    {
      "uroven": 1,
      "kroky_spolu": 0,
      "cena_minci": 0
    },
    {
      "uroven": 2,
      "kroky_spolu": 12,
      "cena_minci": 300
    },
    {
      "uroven": 3,
      "kroky_spolu": 24,
      "cena_minci": 600
    },
    {
      "uroven": 4,
      "kroky_spolu": 40,
      "cena_minci": 1000
    },
    {
      "uroven": 5,
      "kroky_spolu": 60,
      "cena_minci": 1500
    }
  ],
  "parky": {
    "P1": {
      "kotva": [
        420,
        433
      ],
      "poradie": 1
    },
    "P2": {
      "kotva": [
        1075,
        612
      ],
      "poradie": 2
    },
    "P3": {
      "kotva": [
        1444,
        500
      ],
      "poradie": 3
    }
  },
  "susedia": {
    "uroven_podla": "Sever",
    "objekty": [
      "D01",
      "D02",
      "D03",
      "D04",
      "D05",
      "D06",
      "D07",
      "D08",
      "D09",
      "D10",
      "D11",
      "D12",
      "D13",
      "D14",
      "D15",
      "D16",
      "D17"
    ]
  }
};

const VETVY = {
  domy: ["Matematika", "Mathematics"], auto: ["Slovenčina", "English"],
  draha: ["Prírodoveda / Fyzika", "Science / Physics"], tovarne: ["Angličtina", "Logic"],
  stadion: ["Chémia", "Chemistry"], logika: ["Logika", "Logic"],
};
const OBVODY = { sever: ["Sever", "North"], juhozapad: ["Juhozápad", "Southwest"],
  juhovychod: ["Juhovýchod", "Southeast"] };
const PRAHY_STVRTI = [[32,1,500],[48,2,800],[64,3,1300],[80,4,2000]];
const PRAHY_STADIONA = [[15,1200],[30,2000],[55,3500],[80,5500]];
const CENY_UZEMI = [1500,2500,3500,5000];
const PREVADZKY = { GAR:"auto", TR:"draha", F1:"tovarne", F2:"tovarne", F3:"tovarne", F4:"tovarne", STD:"stadion" };
const NAZVY_PREVADZOK = {GAR:["Garáž","Garage"],TR:["Pretekárska dráha","Race track"],
 F1:["Čokoládovňa","Chocolate factory"],F2:["Továreň na hračky","Toy factory"],F3:["Továreň na bicykle","Bicycle factory"],
 F4:["Továreň na roboty","Robot factory"],STD:["Futbalový štadión","Football stadium"]};
const VYROBA_TOVARNI = {
  F1: ["Vyrába čokoládu", "Making chocolate"],
  F2: ["Vyrába hračky", "Making toys"],
  F3: ["Vyrába bicykle", "Making bicycles"],
  F4: ["Vyrába roboty", "Making robots"]
};
function stavTovarne(id, krok) {
  if (krok === 1) return ["Hala postavená", "Hall built"];
  if (krok === 2) return ["Stroje osadené", "Machinery installed"];
  if (krok === 3) return VYROBA_TOVARNI[id];
  return null;
}
const CASTI_AUTA = [
 ["Podvozok","Chassis"],["Kolesá","Wheels"],["Karoséria","Body"],["Motor","Engine"],["Okná","Windows"],
 ["Svetlá","Lights"],["Lak","Paint"],["Spojler","Spoiler"],["Výfuk","Exhaust"],["Závodné číslo","Racing number"],
];
const CASTI_DRAHY = [
 ["Asfalt","Tarmac"],["Obrubníky","Kerbs"],["Tribúna","Grandstand"],["Štartová brána","Starting gate"],
 ["Vlajky a osvetlenie","Flags and lights"],["Druhá tribúna","Second stand"],["Šesť lámp","Six lamps"],
 ["27 divákov","27 spectators"],["Tri boxy","Three pit boxes"],["Veľká obrazovka","Big screen"],
];
const CASTI_STADIONA = [["Ihrisko","Pitch"],["Tribúny","Stands"],["Reflektory","Floodlights"],
 ["Svetelná tabuľa","Scoreboard"],["Šatne a vlajky","Changing rooms and flags"]];
const HRACI = [["Brankár","Goalkeeper"],["Ľavý obranca","Left defender"],["Pravý obranca","Right defender"],["Záložník","Midfielder"],["Útočník","Striker"]];
const KROKY_PARCELY = 12;
const PARCELY = [
 {id:"breh",meno:["Priemyselný breh","Industrial shore"],vetva:"tovarne",prah:12,stavby:[["Nakladacia rampa","Loading ramp"]]},
 {id:"pristav",meno:["Prístav","Harbour"],vetva:"tovarne",prah:16,stavby:[["Mólo","Pier"],["Žeriav","Crane"],["Nákladná loď","Cargo ship"],["Debny s nákladom","Cargo crates"]]},
 {id:"okruh",meno:["Testovací okruh","Test circuit"],vetva:"draha",prah:10,stavby:[["Asfaltová skúšobná slučka","Asphalt test loop"]]},
 {id:"trening",meno:["Tréningové centrum","Training centre"],vetva:"stadion",prah:10,stavby:[["Tréningové ihrisko","Training pitch"]]},
];
const STAVY_TRENINGOVEHO_CENTRA = [
  ["Lúka pri štadióne je získaná. Nasleduje vymeranie ihriska.", "Stadium meadow acquired. The pitch will be marked out next."],
  ["Ihrisko je vytýčené. Pripravuje sa peší vstup.", "Pitch marked out. Preparing the pedestrian entrance."],
  ["Vstup z promenády je hotový. Nasleduje úprava terénu.", "Promenade path complete. Ground levelling is next."],
  ["Vyrovnáva sa plocha ihriska.", "Levelling the pitch."],
  ["Plocha je rovná. Nasleduje trávnik.", "Ground levelled. Turf is next."],
  ["Pokladá sa trávnik.", "Laying the turf."],
  ["Trávnik je položený. Nasleduje vyznačenie čiar.", "Turf laid. Pitch markings are next."],
  ["Obvodové čiary sú hotové. Vyznačuje sa priestor pred bránkou.", "Touchlines complete. Marking the goal area."],
  ["Čiary sú hotové. Nasleduje bránka.", "Pitch markings complete. The goal is next."],
  ["Rám bránky je osadený. Pripevňuje sa sieť bránky.", "Goal frame installed. Attaching the goal net."],
  ["Bránka je hotová. Nasledujú stĺpiky záchytnej siete.", "Goal complete. Ball-stop posts are next."],
  ["Stĺpiky sú osadené. Napína sa sieť pozdĺž útesu a za bránkou.", "Posts installed. Fitting the ball-stop net along the cliff and behind the goal."]
];
const STAVY_TESTOVACIEHO_OKRUHU = [
  ["Lúka je získaná. Nasleduje vymeranie vjazdu.", "Meadow acquired. Next up is marking the entrance."],
  ["Vjazd je vytýčený. Pripravuje sa príjazd.", "The entrance is marked. Work is starting on the access road."],
  ["Upravuje sa príjazd z cesty za areálom.", "Grading the access road behind the race track."],
  ["Spevňuje sa podklad slučky.", "Laying the base for the loop."],
  ["Príjazd a podklad sú hotové. Nasleduje asfalt.", "Access road and base complete. Paving is next."],
  ["Asfaltuje sa prvý oblúk.", "Paving the first bend."],
  ["Asfaltuje sa slalomová rovinka.", "Paving the slalom straight."],
  ["Asfaltová slučka je hotová. Nasleduje značenie.", "Asphalt loop complete. Road markings are next."],
  ["Značenie je hotové. Nasledujú slalomové kužele.", "Road markings complete. Slalom cones are next."],
  ["Rozmiestňujú sa kužele na slalom.", "Setting out the slalom cones."],
  ["Slalom je hotový. Nasleduje cieľová čiara.", "Slalom complete. The finish line is next."],
  ["Cieľová čiara je hotová. Nasledujú snímače.", "Finish line complete. The timing sensors are next."]
];
function popisPriebehuParcely(parcela, pozemky, jazyk) {
  const en = jazyk === "en";
  const jazykIndex = en ? 1 : 0;
  const pozemok = pozemky.find(p => p.id === parcela.id);
  if (!pozemok) return "";
  if (pozemok.progress >= KROKY_PARCELY) {
    if (parcela.id === "trening") return en ? "The training pitch is complete." : "Tréningové ihrisko je hotové.";
    if (parcela.id === "okruh") return en ? "The test circuit is complete." : "Testovací okruh je hotový.";
    if (parcela.id === "breh") return en ? "The loading ramp is complete." : "Nakladacia rampa je hotová.";
    return en ? "Plot complete" : "Parcela dokončená";
  }

  const naRade = pozemky.find(p => {
    const opis = PARCELY.find(v => v.id === p.id);
    return opis?.vetva === parcela.vetva && p.progress < KROKY_PARCELY;
  });
  if (naRade.id !== parcela.id) {
    const nazov = PARCELY.find(p => p.id === naRade.id).meno[jazykIndex];
    return (en ? "Waiting for completion of " : "Čaká na dokončenie parcely ") + nazov;
  }

  if (parcela.id === "trening") return STAVY_TRENINGOVEHO_CENTRA[pozemok.progress][jazykIndex];
  if (parcela.id === "okruh") {
    return STAVY_TESTOVACIEHO_OKRUHU[pozemok.progress][jazykIndex];
  }
  if (parcela.id === "breh") {
    const step = pozemok.progress;
    if (step === 0) return en ? "Shore acquired. Next up is the access road." : "Breh je získaný. Nasleduje príjazd k rampe.";
    if (step < 4) return en ? "Preparing the access road and laying its base." : "Pripravuje sa príjazd a spevňuje sa podklad.";
    if (step === 4) return en ? "Access road complete. The ramp foundation is next." : "Príjazd je hotový. Nasledujú základy rampy.";
    if (step < 8) return en ? "Building the foundation and supporting wall." : "Stavajú sa základy a oporný múr rampy.";
    if (step === 8) return en ? "The platform is in place. The loading edge is next." : "Plošina je osadená. Nasleduje nakladacia hrana.";
    if (step === 9) return en ? "Loading platform complete. The guardrail is next." : "Plošina je hotová. Nasleduje zábradlie.";
    if (step === 10) return en ? "Guardrail posts are in place." : "Stĺpiky zábradlia sú osadené.";
    return en ? "Finishing the guardrail along the cliff." : "Dokončuje sa zábradlie pri útese.";
  }
  if (parcela.id === "pristav" && pozemok.progress >= 6) {
    const stavy = [
      ["Žeriav je hotový. Očakávame nákladnú loď.", "Crane complete. Awaiting the cargo ship."],
      ["Nákladná loď pripláva.", "The cargo ship is approaching."],
      ["Nákladná loď pristáva pri nábreží.", "The cargo ship is coming alongside."],
      ["Nákladná loď je priviazaná. Nasleduje vykládka.", "The cargo ship is moored. Unloading is next."],
      ["Prebieha vykládka nákladu.", "Cargo is being unloaded."],
      ["Vykládka sa dokončuje.", "Unloading is nearly complete."]
    ];
    return stavy[pozemok.progress - 6][jazykIndex];
  }
  const hotove = Math.floor(pozemok.progress / 3);
  const nazov = parcela.stavby[hotove][jazykIndex];
  const faza = pozemok.progress % 3;
  if (faza === 1) return (en ? "Under construction – " : "Stavia sa – ") + nazov;
  if (faza === 2) return (en ? "Finishing – " : "Dokončuje sa – ") + nazov;
  const posledna = hotove > 0 ? (en ? "Completed – " : "Hotovo – ") + parcela.stavby[hotove - 1][jazykIndex] + ". " : "";
  return posledna + (en ? "Next build – " : "Ďalšia stavba – ") + nazov;
}
