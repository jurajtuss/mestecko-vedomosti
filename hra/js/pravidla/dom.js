"use strict";
const HouseRules = (() => {
  const pets = ["rybicky", "skrecok", "macka", "psik", "papagaj"];
  const items = new Set(katalogVeciL1.map(item => item.id));
  const getArt = () => typeof K16_ART === "undefined" ? null : K16_ART;
  function home(progress) {
    const base = {pets: [], activated: false, firstPet: false, bought: {}, paint: {}, ...progress.dom06};
    const lvl = Number(base.level) || Number(progress.urovenDomu) || Number(progress.mesto?.urovneObjektov?.["06"]) || 1;
    return {...base, level: Math.max(1, Math.min(5, Math.floor(lvl)))};
  }
  function collection(progress) {
    return [...new Set(progress.veci || [])].filter(id => items.has(id));
  }
  function choices(level) { return (getArt()?.paleta || []).map(entry => entry[1]).slice(0, 5 + 3 * level); }
  function roomAt(level, id) {
    return getArt()?.miestnosti?.find(r => r.uroven === level && r.id === id);
  }
  function give(progress, outcome, random) {
    const h = home(progress);
    const owned = collection(progress);
    const missingItems = [...items].filter(id => !owned.includes(id));
    const missingPets = h.activated ? pets.filter(id => !h.pets.includes(id)) : [];
    const pool = h.activated && !h.firstPet && missingPets.length ? missingPets : [...missingItems, ...missingPets];
    if (!pool.length) {
      progress.mince = (progress.mince || 0) + 10;
      outcome.zmenaMinci = 10;
      return;
    }
    const id = vyberNahodne(pool, random);
    if (pets.includes(id)) {
      progress.dom06 = {...h, pets: [...h.pets, id], firstPet: true};
      outcome.zvieratko = id;
    } else {
      progress.veci = [...owned, id];
      outcome.vec = id;
      if (owned.length === 30 && h.level < 5) progress.dom06 = {...h, notice: true};
    }
  }
  function applyColor(state, level, room, color) {
    const p = state.priebeh;
    const h = home(p);
    if (level !== h.level || !roomAt(level,room)?.maska || (color && !choices(level).includes(color))) return null;
    const bought = h.bought[room] || [];
    const price = color && !bought.includes(color) ? 100 : 0;
    if ((p.mince || 0) < price || (!price && (h.paint[room] || "") === color)) return null;
    p.dom06 = {...h, paint: {...h.paint,[room]:color}, bought: {...h.bought,[room]:price ? [...bought,color] : bought}};
    p.mince = (p.mince || 0) - price;
    return p;
  }
  function eligible(progress) { return home(progress).level < 5 && collection(progress).length >= 31; }
  function renovate(state, expectedLevel, quoted) {
    const p = state.priebeh;
    const h = home(p);
    const price = HOUSE_SETTINGS.renovation[h.level - 1];
    if (!eligible(p) || expectedLevel !== h.level || !Number.isInteger(price) || price < 0 ||
        quoted !== price || (p.mince || 0) < price) return null;
    p.dom06 = {...h, level:h.level + 1, notice:false};
    p.urovenDomu = h.level + 1;
    p.veci = [];
    p.mince = (p.mince || 0) - price;
    return p;
  }
  function counts(row={}) {
    // Older factories saved fractional correct counts. Recover an unambiguous half.
    const half=Number(row.correct % 1===0.5);
    return {answered:row.answered||0,correct:Math.floor(row.correct||0),partial:(row.partial||0)+half};
  }
  function shiftDay(iso, delta) {
    const ms = Date.parse(iso + "T00:00:00Z");
    if (!Number.isFinite(ms)) return iso;
    return new Date(ms + delta * 86400000).toISOString().slice(0, 10);
  }
  function activeDay(subjects) {
    if (!subjects || typeof subjects !== "object") return false;
    let total = 0;
    for (const row of Object.values(subjects)) total += Number(row?.answered || 0);
    return total >= 1;
  }
  function record(progress, subject, correct, date, partial=false) {
    const days = progress.dniUcenia || {};
    const current = days[date] || {};
    const count = counts(current[subject]);
    const updated = {...days,[date]:{...current,[subject]:{answered:count.answered + 1, correct:count.correct + Number(correct===true && !partial), partial:count.partial + Number(partial)}}};
    // Moving the clock back must not discard days that will become visible again.
    const datesThroughToday = Object.keys(updated).filter(day => day <= date).sort();
    for (const expired of datesThroughToday.slice(0, -30)) delete updated[expired];
    progress.dniUcenia = updated;
    // Track streak separately so streaks above 30 days and best record survive pruning.
    let runEndingAtDate = 0;
    let cursor = date;
    while (activeDay(updated[cursor])) {
      runEndingAtDate++;
      cursor = shiftDay(cursor, -1);
    }
    let longestInMap = 0, run = 0, prevDay = null;
    for (const d of Object.keys(updated).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && activeDay(updated[k])).sort()) {
      if (prevDay && shiftDay(prevDay, 1) === d) run++;
      else run = 1;
      if (run > longestInMap) longestInMap = run;
      prevDay = d;
    }
    const prev = progress.dennaSeria && typeof progress.dennaSeria === "object" ? progress.dennaSeria : null;
    let last = typeof prev?.poslednyDen === "string" ? prev.poslednyDen : null;
    let cur = Math.max(0, Number(prev?.aktualna || 0));
    let best = Math.max(0, Number(prev?.najlepsia || 0));
    if (last && date < last) {
      best = Math.max(best, cur, longestInMap);
    } else if (last === date) {
      cur = Math.max(cur, runEndingAtDate, 1);
      best = Math.max(best, cur, longestInMap);
    } else if (last && shiftDay(last, 1) === date) {
      cur = Math.max(cur + 1, runEndingAtDate);
      last = date;
      best = Math.max(best, cur, longestInMap);
    } else {
      cur = Math.max(1, runEndingAtDate);
      last = date;
      best = Math.max(best, cur, longestInMap);
    }
    progress.dennaSeria = { poslednyDen: last, aktualna: cur, najlepsia: best };
  }
  function daysInPeriod(progress,length,today=new Date()) {
    const localDay=MestoCas.day(today,progress.rodic?.miesto || null);
    const end=Date.parse(localDay+"T00:00:00Z");
    return Array.from({length},(_,index)=>{
      const day=new Date(end-(length-1-index)*86400000).toISOString().slice(0,10);
      return {day,subjects:progress.dniUcenia?.[day] || {}};
    });
  }
  function week(progress,today=new Date()) {
    const summary = {};
    for (const {subjects} of daysInPeriod(progress,7,today)) {
      for (const [subject,count] of Object.entries(subjects)) {
        if (!summary[subject]) summary[subject] = {answered:0,correct:0,partial:0};
        const row = summary[subject];
        const day=counts(count);
        row.answered += day.answered; row.correct += day.correct; row.partial+=day.partial;
      }
    }
    return summary;
  }
  const ROOM_META = Object.freeze({
    obyvacka: ["Obývačka", "Living room"],
    detska: ["Detská izba", "Children’s room"],
    spalna: ["Spálňa", "Bedroom"],
    predsien: ["Predsieň", "Hall"],
    kuchyna: ["Kuchyňa", "Kitchen"],
    zahrada: ["Záhradka", "Garden"],
    balkon: ["Balkón", "Balcony"],
  });
  const REWARD_META = Object.freeze({
    "obyvacka-04": ["obyvacka", "Knižnica s knihami", "Bookshelf"],
    "obyvacka-05": ["obyvacka", "Glóbus", "Globe"],
    "obyvacka-06": ["obyvacka", "Izbová rastlina", "Houseplant"],
    sachy: ["obyvacka", "Šachy", "Chess set"],
    "obyvacka-07": ["obyvacka", "Nástenné hodiny", "Wall clock"],
    "obyvacka-08": ["obyvacka", "Pianíno", "Upright piano"],
    "obyvacka-09": ["obyvacka", "Koberec s mapou", "Map rug"],
    televizor: ["obyvacka", "Televízor", "Television"],
    "hracia-konzola": ["obyvacka", "Hracia konzola", "Games console"],
    "detska-01": ["detska", "Stolná lampa", "Desk lamp"],
    "detska-02": ["detska", "Mikroskop", "Microscope"],
    "detska-03": ["detska", "Ďalekohľad na statíve", "Telescope"],
    "detska-04": ["detska", "Model slnečnej sústavy", "Solar system model"],
    "detska-05": ["detska", "Kriedová tabuľa", "Chalkboard"],
    "detska-06": ["detska", "Náučný plagát", "Learning poster"],
    "detska-07": ["detska", "Stavebnica z kociek", "Building blocks"],
    "spalna-01": ["spalna", "Budík", "Alarm clock"],
    "spalna-02": ["spalna", "Knihy na dobrú noc", "Bedtime books"],
    "spalna-03": ["spalna", "Hviezdna obloha", "Starry sky"],
    "spalna-04": ["spalna", "Rodokmeň", "Family tree"],
    "spalna-05": ["spalna", "Zrkadlo", "Mirror"],
    "spalna-06": ["spalna", "Izbový teplomer", "Room thermometer"],
    "spalna-07": ["spalna", "Levanduľa", "Lavender"],
    "predsien-01": ["predsien", "Kalendár ročných období", "Seasonal calendar"],
    "predsien-02": ["predsien", "Nástenka s rozvrhom", "Timetable"],
    "predsien-03": ["predsien", "Barometer", "Barometer"],
    "predsien-04": ["predsien", "Zbierka kameňov", "Rock collection"],
    "predsien-05": ["predsien", "Batoh s mapou", "Backpack with a map"],
    "predsien-06": ["predsien", "Prilba a kolobežka", "Helmet and scooter"],
    "predsien-07": ["predsien", "Lekárnička", "First aid kit"],
    "kuchyna-01": ["kuchyna", "Kuchynská váha", "Kitchen scales"],
    "kuchyna-02": ["kuchyna", "Kniha receptov", "Cookbook"],
    "kuchyna-03": ["kuchyna", "Odmerky", "Measuring cups"],
    "kuchyna-04": ["kuchyna", "Bylinky", "Herbs"],
    "kuchyna-05": ["kuchyna", "Magnetky", "Fridge magnets"],
    "kuchyna-06": ["kuchyna", "Misa s ovocím", "Fruit bowl"],
    "kuchyna-07": ["kuchyna", "Klíčiace semienka", "Sprouting seeds"],
    "zahrada-01": ["zahrada", "Záhon so zeleninou", "Vegetable bed", "balkon", "Debnička s kvetmi", "Flower box"],
    "zahrada-02": ["zahrada", "Jabloň", "Apple tree", "balkon", "Meteostanica", "Weather station"],
    "zahrada-03": ["zahrada", "Vtáčia búdka", "Birdhouse", "balkon", "Paradajky v kvetináči", "Potted tomatoes"],
    "zahrada-04": ["zahrada", "Hmyzí hotel", "Insect hotel", "balkon", "Jahody v kvetináči", "Strawberries"],
    "zahrada-05": ["zahrada", "Zrážkomer", "Rain gauge", "balkon", "Kŕmidlo pre vtáky", "Bird feeder"],
    "zahrada-06": ["zahrada", "Slnečné hodiny", "Sundial", "balkon", "Atlas vtákov", "Bird atlas"],
    "zahrada-07": ["zahrada", "Jazierko so žabkou", "Frog pond", "balkon", "Solárna lampička", "Solar light"],
  });
  const PET_META = Object.freeze({
    rybicky: ["obyvacka", "Rybičky v akváriu", "Aquarium fish"],
    skrecok: ["detska", "Škrečok", "Hamster"],
    macka: ["spalna", "Mačička", "Cat"],
    psik: ["zahrada", "Psík", "Dog", "predsien", "Psík", "Dog"],
    papagaj: ["kuchyna", "Papagáj", "Parrot"],
  });
  const WALKABLE_PETS = Object.freeze(["psik", "macka"]);
  const MAX_TREATS = 15;
  const ANSWERS_PER_TREAT = 3;
  const MAX_PET_NAME = 16;
  function petName(progress, petId) {
    const raw = home(progress).petNames?.[petId];
    return typeof raw === "string" ? raw : "";
  }
  function petTreats(progress) {
    const n = Number(home(progress).petTreats);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.min(MAX_TREATS, Math.floor(n));
  }
  function petTreatStep(progress) {
    const n = Number(home(progress).petTreatStep);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.min(ANSWERS_PER_TREAT - 1, Math.floor(n));
  }
  function petCareCount(progress, petId) {
    const n = Number(home(progress).petCare?.[petId]);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.floor(n);
  }
  function walkPet(progress) {
    const h = home(progress);
    return h.activated && WALKABLE_PETS.includes(h.walkPet) && h.pets.includes(h.walkPet) ? h.walkPet : null;
  }
  function setPetName(progress, petId, rawName) {
    const h = home(progress);
    if (!h.activated || !h.pets.includes(petId)) return null;
    const cleaned = String(rawName ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    const safe = Array.from(cleaned).slice(0, MAX_PET_NAME).join("").trim();
    const nextNames = h.petNames && typeof h.petNames === "object" ? { ...h.petNames } : {};
    if (safe) nextNames[petId] = safe;
    else delete nextNames[petId];
    const next = { ...h };
    if (Object.keys(nextNames).length) next.petNames = nextNames;
    else delete next.petNames;
    progress.dom06 = next;
    return progress;
  }
  function addTreatProgress(progress) {
    const h = home(progress);
    if (!h.activated || !h.pets.length) return false;
    let step = petTreatStep(progress) + 1;
    let treats = petTreats(progress);
    if (step >= ANSWERS_PER_TREAT) {
      step = 0;
      treats = Math.min(MAX_TREATS, treats + 1);
    }
    progress.dom06 = { ...h, petTreatStep: step, petTreats: treats };
    return true;
  }
  function giveTreat(progress, petId) {
    const h = home(progress);
    const treats = petTreats(progress);
    if (!h.activated || !h.pets.includes(petId) || treats < 1) return null;
    const nextCare = h.petCare && typeof h.petCare === "object" ? { ...h.petCare } : {};
    nextCare[petId] = petCareCount(progress, petId) + 1;
    progress.dom06 = { ...h, petTreats: treats - 1, petCare: nextCare };
    return progress;
  }
  function setWalkPet(progress, petId) {
    const h = home(progress);
    if (petId == null || petId === "") {
      if (!Object.hasOwn(h, "walkPet") || h.walkPet == null) return null;
      const next = { ...h };
      delete next.walkPet;
      progress.dom06 = next;
      return progress;
    }
    if (!h.activated || !WALKABLE_PETS.includes(petId) || !h.pets.includes(petId)) return null;
    progress.dom06 = { ...h, walkPet: petId };
    return progress;
  }
  function rewardInfo(id, isPet, level = 1) {
    const row = isPet ? PET_META[id] : REWARD_META[id];
    if (!row) return null;
    const upper = level >= 3 && row.length === 6;
    const roomId = upper ? row[3] : row[0];
    const sk = upper ? row[4] : row[1];
    const en = upper ? row[5] : row[2];
    const room = ROOM_META[roomId] || ["", ""];
    return { id, isPet: Boolean(isPet), roomId, sk, en, roomSk: room[0], roomEn: room[1] };
  }
  return {home,collection,choices,roomAt,give,applyColor,eligible,renovate,record,counts,daysInPeriod,week,rewardInfo,
    WALKABLE_PETS,MAX_TREATS,ANSWERS_PER_TREAT,MAX_PET_NAME,
    petName,petTreats,petTreatStep,petCareCount,walkPet,setPetName,addTreatProgress,giveTreat,setWalkPet};
})();
