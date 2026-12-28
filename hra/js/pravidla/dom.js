"use strict";
const HouseRules = (() => {
  const pets = ["rybicky", "skrecok", "macka", "psik", "papagaj"];
  const items = new Set(katalogVeciL1.map(item => item.id));
  const getArt = () => typeof K16_ART === "undefined" ? null : K16_ART;
  function home(progress) {
    return {level: progress.urovenDomu || progress.mesto?.urovneObjektov?.["06"] || 1, pets: [], activated: false, firstPet: false, bought: {}, paint: {}, ...progress.dom06};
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
  return {home,collection,choices,roomAt,give,applyColor,eligible,renovate,record,counts,daysInPeriod,week};
})();
