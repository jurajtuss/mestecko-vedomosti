"use strict";

// Each row gives the two correct choices first, then two distractors.
const MestoDvojice = (() => {
  const bank = {
    logika: [
      [5, ["Ktoré čísla sú násobkami čísla 6?", "12", "30", "16", "32", "12 = 2 × 6 a 30 = 5 × 6."],
          ["Which numbers are multiples of 6?", "12", "30", "16", "32", "12 = 2 × 6 and 30 = 5 × 6."]],
      [5, ["Ktoré útvary majú presne štyri strany?", "kosoštvorec", "lichobežník", "päťuholník", "trojuholník", "Kosoštvorec aj lichobežník sú štvoruholníky."],
          ["Which shapes have exactly four sides?", "rhombus", "trapezium", "pentagon", "triangle", "A rhombus and a trapezium both have four sides."]],
      [7, ["V škatuli sú iba červené a modré kocky. Ktoré tvrdenia musia platiť?", "Každá kocka má jednu z týchto dvoch farieb.", "V škatuli nie je zelená kocka.", "Polovica kociek je modrá.", "Červených kociek je viac.", "Poznáš možné farby, ale zo zadania nevieš počet kociek každej farby."],
          ["A box contains only red and blue cubes. Which statements must be true?", "Each cube is one of those two colours.", "The box contains no green cube.", "Half of the cubes are blue.", "There are more red cubes.", "You know the possible colours, but you do not know how many cubes there are of either colour."]]
    ],
    chemia: [
      [5, ["V ktorých prípadoch sa ľad alebo voda mení iba na iné skupenstvo?", "topenie ľadu", "mrznutie vody", "hrdzavenie železa", "horenie papiera", "Pri topení a mrznutí zostáva látkou voda."],
          ["Which changes are changes of state of water?", "ice melting", "water freezing", "iron rusting", "paper burning", "Melting and freezing change the state of water."]],
      [6, ["Ktoré z uvedených látok sú zmesi?", "vzduch", "slaná voda", "čisté zlato", "čistý kyslík", "Vzduch obsahuje viac plynov. V slanej vode je rozpustená soľ."],
          ["Which of these are mixtures?", "air", "salt water", "pure gold", "pure oxygen", "Air contains several gases. Salt water contains both salt and water."]],
      [8, ["Ktoré značky označujú chemické prvky?", "Fe", "Na", "CO₂", "H₂O", "Fe je železo a Na je sodík. Ďalšie dva vzorce označujú zlúčeniny."],
          ["Which symbols stand for chemical elements?", "Fe", "Na", "CO₂", "H₂O", "Fe is iron and Na is sodium. The other two formulas stand for compounds."]]
    ],
    fyzika: [
      [5, ["Čím môžeš merať dĺžku zošita?", "pravítkom", "krajčírskym metrom", "stopkami", "teplomerom", "Pravítko aj krajčírsky meter majú stupnicu na meranie dĺžky."],
          ["Which tools could you use to measure the length of a notebook?", "a ruler", "a tape measure", "a stopwatch", "a thermometer", "A ruler and a tape measure both have scales for measuring length."]],
      [5, ["Ktoré veličiny vyčítaš zo záznamu „jazda trvala 2 minúty a merala 300 metrov“?", "čas", "dráhu", "hmotnosť", "teplotu", "Minúty sú jednotkou času a metre jednotkou dĺžky."],
          ["A ride lasted 2 minutes and covered 300 metres. Which quantities does this record give directly?", "time", "distance", "mass", "temperature", "Minutes measure time and metres measure distance."]],
      [8, ["Ktoré jednotky vyjadrujú rýchlosť?", "m/s", "km/h", "m²", "kg", "Pri rýchlosti delíme dráhu časom."],
          ["Which units measure speed?", "m/s", "km/h", "m²", "kg", "Speed is distance divided by time."]]
    ],
    anglictina: [
      [5, ["Ktoré anglické slová pomenúvajú dni v týždni?", "Thursday", "Sunday", "April", "winter", "Thursday je štvrtok a Sunday je nedeľa."],
          ["Which words name days of the week?", "Thursday", "Sunday", "April", "winter", "Thursday and Sunday are days of the week."]],
      [6, ["Ktoré tvary sú minulé časy anglických slovies?", "went", "saw", "going", "seeing", "Went je minulý čas od go, saw od see."],
          ["Which forms are in the simple past?", "went", "saw", "going", "seeing", "Went is the simple past of go, and saw is the simple past of see."]]
    ],
    slovencina: [
      [5, ["Ktoré slová sú prídavné mená?", "drevený", "okrúhly", "kresliť", "papier", "Drevený a okrúhly opisujú vlastnosť veci."],
          ["Which words are adjectives?", "wooden", "round", "quickly", "pencil", "Wooden and round describe what something is like."]],
      [5, ["Vo vete „Zajtra sestra prinesie bratovi knihu“ vyber obe pomenovania osôb.", "sestra", "bratovi", "zajtra", "knihu", "Sestra je osoba, ktorá knihu prinesie. Brat je osoba, ktorá ju dostane."],
          ["In “Tomorrow my sister will bring my brother a book”, which words name people?", "sister", "brother", "tomorrow", "book", "The sister brings the book and the brother receives it."]],
      [7, ["Ktoré vety obsahujú sloveso v minulom čase?", "Včera snežilo.", "Luna už prišla.", "Zajtra odletíme.", "Zvony zvonia.", "Tvary snežilo a prišla vyjadrujú minulý dej."],
          ["Which sentences contain a verb in the past tense?", "It snowed yesterday.", "Luna arrived early.", "We will leave tomorrow.", "The bells ring.", "Snowed and arrived both describe past events."]]
    ]
  };
  function pool(subject, level, grade, settings={}) {
    if (MestoRodnyJazyk.active(subject,settings)) return MestoRodnyJazyk.pool(level,settings,true);
    const threshold = subject === "fyzika" ? settings.fyzikaOd || 6 : settings.chemiaOd || 7;
    const science = subject === "fyzika" || subject === "chemia";
    return (bank[subject] || []).flatMap(([min], i) => grade >= min &&
      (!science || min === 5 || (level >= threshold && grade >= threshold))
      ? [{idOtazky:subject + "/dvojice/" + i, uroven:level, narocnost:2}] : []);
  }
  function view(id, lang) {
    const [subject, group, index] = id.split("/");
    if (group !== "dvojice") return null;
    const [prompt, a, b, c, d, why] = bank[subject][index][lang === "en" ? 2 : 1];
    return {prompt, answers:[a,b], options:[a,b,c,d], required:2, why};
  }
  return {pool,view};
})();
