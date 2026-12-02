"use strict";

// Explanations for older Slovak rows in the bilingual question catalogue.
const DOPLNENE_RADY = {
  'anglictina/g34': [
    'Pri I má sloveso be tvar am.', 'Pri she má sloveso be tvar is.',
    'Pri they má sloveso be tvar are.', 'Pri we používame are.',
    'Pravidelné množné číslo tvoríme pridaním -s.', 'Po koncovom x pridávame -es.',
    'Child má nepravidelné množné číslo children.', 'Pri mouse sa v množnom čísle mení aj samohláska.',
    'Man a men rozlišuje samohláska uprostred slova.', 'Vo vete My brother is here hovoríme o bratovi.',
    'Vo vete My sister is here hovoríme o sestre.'
  ],
  'anglictina/g56': [
    'Pri she pridávame v prítomnom jednoduchom čase ku go koncovku -es.', 'Pri he pridávame ku play koncovku -s.',
    'Look! nás upozorňuje na dej práve teraz. Použijeme is a sloveso s -ing.', 'Now označuje prebiehajúci dej. S I použijeme am a sloveso s -ing.',
    'Last year označuje minulosť. K they patrí were.', 'Yesterday je v minulosti. Pri I má be tvar was.',
    'Go je nepravidelné sloveso. V minulom čase sa zmení na went.', 'See je nepravidelné. V minulom čase má tvar saw.',
    'V minulom čase sa eat mení na ate.', 'Pri nepravidelnom have použijeme minulý tvar had.',
    'Play je pravidelné sloveso, preto pridáme -ed.'
  ],
  'anglictina/g79': [
    'Already vyjadruje, že sa niečo už stalo.', 'Po have používame tretí tvar slovesa be, teda been.',
    'Since označuje začiatok obdobia, napríklad konkrétny rok.', 'For označuje dĺžku obdobia, v tomto prípade päť rokov.',
    'Ago umiestni udalosť o daný čas pred dnešok.', 'Pri stupňovaní big zdvojíme g a pridáme -er.',
    'Good má nepravidelné tvary better a the best.', 'Bad má nepravidelný druhý stupeň worse.',
    'Dlhšie prídavné mená často stupňujeme slovom more.', 'Than uvádza porovnanie. Pri tall pridáme -er.',
    'Pri tejto reálnej podmienke použijeme v hlavnej vete will a základný tvar slovesa.'
  ],
  'fyzika/zaklad': [
    'Pri bežnom tlaku sa čistá voda mení na ľad pri nule stupňov Celzia.', 'Pri bežnom tlaku vrie čistá voda pri sto stupňoch Celzia.',
    'Pri izbovej teplote voda tečie a prispôsobí sa tvaru nádoby.', 'Železo patrí medzi materiály, ktoré magnet priťahuje.',
    'Zem pôsobí na predmet gravitačnou silou.', 'Zem je planéta slnečnej sústavy a obieha našu hviezdu.',
    'Jedno otočenie Zeme spôsobí striedanie dňa a noci.', 'Rok je čas jedného obehu Zeme okolo Slnka.',
    'Rastlina potrebuje vodu, svetlo a oxid uhličitý zo vzduchu.', 'Po jari prichádza leto, potom jeseň a zima.'
  ],
  'chemia/zaklad': [
    'Ľad si drží vlastný tvar, čo je vlastnosť pevnej látky.', 'Vodná para je voda v plynnom stave.',
    'Mlieko tečie a má tvar nádoby, do ktorej ho nalejeme.', 'Vzduch tvorí zmes plynov.',
    'Pri rozpúšťaní sa cukor rozptýli v celej vode.', 'Voda pretečie cez filter, zrnká piesku na ňom ostanú.',
    'Voda sa odparuje, rozpustená soľ v nádobe zostáva.', 'Zmes obsahuje aspoň dve rôzne látky.',
    'Morská voda obsahuje vodu aj rozpustené soli.'
  ],
  'chemia/g7': ['Názov oxygenium dal kyslíku značku O.', 'Značka H pochádza zo slova hydrogenium.',
    'Značka C pochádza z názvu carboneum.', 'Fe sú prvé dve písmená názvu ferrum.',
    'Sodík má latinský názov natrium.', 'Zlato dostalo značku Au z názvu aurum.',
    'Pri striebre pochádza Ag z názvu argentum.', 'Cu sú prvé dve písmená názvu cuprum.',
    'Dusík má medzinárodný názov nitrogenium.', 'Ca je skratka názvu calcium.', 'Značka síry pochádza z názvu sulfur.'],
  'chemia/g89': ['Pri reakcii sa atómy preskupia a vytvoria nové látky.', 'Horením vznikajú iné látky, napríklad oxid uhličitý.',
    'Reakčná šípka vedie od reaktantov k produktom.', 'Produkty zapisujeme napravo od reakčnej šípky.',
    'Molekulu vody tvoria dva atómy vodíka a jeden atóm kyslíka.', 'V bežných podmienkach je neutrálna hodnota uprostred stupnice pH, pri 7.',
    'Hodnoty pH menšie než 7 označujú kyslý roztok.', 'Hodnoty pH nad 7 označujú zásaditý roztok.']
};

const EXTRA_HINTS = {
  'fyzika/zaklad': ['At ordinary pressure, pure water turns into ice at zero degrees Celsius.', 'At ordinary pressure, pure water boils at one hundred degrees Celsius.', 'Water flows and takes the shape of its container at room temperature.', 'Iron is one of the materials attracted by magnets.', 'Earth exerts a gravitational force on the object.', 'Earth is a planet orbiting our star, the Sun.', 'One rotation of Earth gives us day and night.', 'One year is the time it takes Earth to go around the Sun.', 'A plant needs water, light and carbon dioxide from the air.', 'Summer follows spring, then autumn and winter.'],
  'chemia/zaklad': ['Ice keeps its own shape, a property of solids.', 'Water vapour is water in its gaseous state.', 'Milk flows and takes the shape of its container.', 'Air is a mixture of gases.', 'The sugar spreads throughout the water as it dissolves.', 'Water passes through the filter while sand grains stay behind.', 'Water evaporates but the dissolved salt stays in the container.', 'A mixture contains at least two different substances.', 'Seawater contains both water and dissolved salts.'],
  'chemia/g7': ['O is the first letter of oxygen.', 'H is the first letter of hydrogen.', 'C is the first letter of carbon.', 'Fe comes from the Latin name ferrum.', 'Na comes from the name natrium.', 'Au comes from the Latin name aurum.', 'Ag comes from argentum, the Latin name for silver.', 'Cu comes from cuprum, the Latin name for copper.', 'N is the first letter of nitrogen.', 'Ca begins the name calcium.', 'S is the first letter of sulfur.'],
  'chemia/g89': ['During a reaction atoms rearrange to form new substances.', 'Burning produces new substances such as carbon dioxide.', 'The reaction arrow points from the reactants to the products.', 'Products appear on the right of the reaction arrow.', 'A water molecule consists of two hydrogen atoms and one oxygen atom.', 'At room temperature pH 7 is neutral.', 'A pH below 7 indicates an acidic solution.', 'A pH above 7 indicates an alkaline solution.']
};

const MestoUcivo = (() => {
  function grade(age) { return Math.max(1, Math.min(9, age - 5)); }
  // Recalculate from the submitted age even when a browser autofills the field
  // without an input event. An explicit choice applies only to that same age.
  function bindGrade(age, select, initialCustom=false) {
    let selectedFor = initialCustom ? age.valueAsNumber : null;
    function suggest() {
      selectedFor=null;
      if (age.valueAsNumber > 0) select.value=String(grade(age.valueAsNumber));
    }
    age.addEventListener("input", suggest);
    age.addEventListener("change", () => {
      if (selectedFor !== age.valueAsNumber) suggest();
    });
    select.addEventListener("change", () => { selectedFor=age.valueAsNumber; });
    return () => {
      const recommended=grade(age.valueAsNumber);
      const custom=selectedFor === age.valueAsNumber && Number(select.value) !== recommended;
      return {rocnik:custom ? Number(select.value) : recommended, vlastnyRocnik:custom};
    };
  }
  function slot(subject) { return subject === 'prirodoveda' ? 'fyzika' : subject; }
  function band(subject, level) {
    if (subject === 'logika') return String(level);
    if (slot(subject) === 'fyzika') return level < 6 ? '1-5' : level < 8 ? '6-7' : '8-9';
    if (subject === 'chemia') return level < 7 ? '1-6' : level === 7 ? '7' : '8-9';
    return level < 3 ? '1-2' : level < 5 ? '3-4' : level < 7 ? '5-6' : '7-9';
  }
  function bucket(subject, target, attained, settings) {
    const schoolGrade = settings.rocnik;
    if (subject === 'prirodoveda') {
      if (target <= 2 && schoolGrade <= 2) return 'u' + schoolGrade;
      const group = target <= 4 ? 'a' : target <= 6 ? 'b' : target <= 8 ? 'c' : 'd';
      return 'priroda' + schoolGrade + group;
    }
    if (subject === 'logika') return 'l' + schoolGrade;
    if (subject === 'fyzika' || subject === 'chemia') {
      const physics = subject === 'fyzika';
      const threshold = physics ? settings.fyzikaOd || 6 : settings.chemiaOd || 7;
      if (schoolGrade < threshold || attained < threshold || target < threshold) {
        return 'zaklad';
      }
      if (!physics && schoolGrade === 6) return 'u6';
      return schoolGrade >= 8 ? 'g89' : physics ? 'g67' : 'g7';
    }
    return schoolGrade <= 2 ? 'u' + schoolGrade : 'g' + band(subject,schoolGrade).replace('-', '');
  }
  function decode(row, fallback) {
    const [body, hint] = row.replace(/^\[[^\]]+\]\s*/, '').split('#');
    const kind = MestoTypyOtazok.tag(row)?.kind;
    if (kind && MestoTypyOtazok.tap.includes(kind)) {
      const [prompt, first, second] = body.split('|');
      return MestoTypyOtazok.build(kind, prompt, first || '', second || '', hint || fallback || '');
    }
    const typed = body.startsWith('T:');
    const [prompt, correct, ...wrong] = body.replace(/^T:/, '').split('|');
    return {prompt, answers:typed ? correct.split(';') : [correct], options:typed ? [] : [...new Set([correct,...wrong])], why:hint || fallback || ''};
  }
  // Saved number-series questions keep their original indices. Authored logic questions follow them.
  const seriesPerLevel = 24;
  function logicFamily(id) {
    const [subject,group,index]=id.split('/');
    if (subject!=='logika') return '';
    if (group==='dvojice') return Number(index)<2 ? 'classify' : 'deduction';
    if (Number(index)<seriesPerLevel) return 'series';
    const row=window.OTAZKY.logika[group]?.[Number(index)-seriesPerLevel];
    return row?.match(/^\[([a-z]+)\]/)?.[1] || '';
  }

  function pickLogic(pool,history,random) {
    const families=new Map();
    for (const task of pool) {
      const family=logicFamily(task.idOtazky);
      if (!families.has(family)) families.set(family,[]);
      families.get(family).push(task);
    }
    let choices=[...families.keys()];
    for (const id of history.slice(-2).reverse()) {
      const others=choices.filter(f=>f!==logicFamily(id));
      if (others.length) choices=others;
    }
    const recent=history.slice(-8);
    const freshFamilies=choices.filter(f=>families.get(f).some(q=>!recent.includes(q.idOtazky)));
    const family=vyberNahodne(freshFamilies.length ? freshFamilies : choices,random);
    const variants=families.get(family);
    const oldest=Math.min(...variants.map(q=>history.lastIndexOf(q.idOtazky)));
    return vyberNahodne(variants.filter(q=>history.lastIndexOf(q.idOtazky)===oldest),random);
  }

  function logicCount(level) {
    return seriesPerLevel + window.OTAZKY.logika['l' + level].length;
  }
  function logic(level, i, lang) {
    const sk = lang === 'sk', n = i + 1, step = 1 + n % 4;
    let series, rule;
    switch(level) {
      case 1: series = [n,n+1,n+2,n+3]; rule = sk?'Vždy pridaj 1.':'Add 1 each time.'; break;
      case 2: series = [n,n+2,n+4,n+6]; rule = sk?'Postupuj po dvoch.':'Count in twos.'; break;
      case 3: series = [n+3*step,n+2*step,n+step,n]; rule = (sk?'Vždy odčítaj ':'Subtract ')+step+(sk?'.':' each time.'); break;
      case 4: series = [n,n+1,n+3,n+6,n+10]; rule = sk?'Postupne pripočítaj 1, 2, 3 a 4.':'Add 1, then 2, then 3, then 4.'; break;
      case 5: series = [n,2*n,4*n,8*n]; rule = sk?'Každé číslo zdvojnásob.':'Double each number.'; break;
      case 6: series = [n,n+2,n+1,n+3,n+2]; rule = sk?'Striedaj +2 a −1.':'Alternate +2 and −1.'; break;
      case 7: series = [n,n+1,2*n+1,3*n+2,5*n+3]; rule = sk?'Sčítaj dve predchádzajúce čísla.':'Add the two previous numbers.'; break;
      case 8: series = [n,3*n+1,9*n+4,27*n+13]; rule = sk?'Vynásob číslom 3 a pripočítaj 1.':'Multiply by 3 and add 1.'; break;
      default: series = [n,n+1,n+5,n+14,n+30]; rule = sk?'Prírastky sú druhé mocniny 1, 4, 9, 16.':'The increments are squares: 1, 4, 9, 16.';
    }
    const answer = String(series.pop());
    const prompt = (sk?'Ktoré číslo nasleduje? ':'Which number comes next? ')+series.join(', ')+', …';
    return {prompt, answers:[answer], options:i%2?[]:[answer,String(+answer+2),String(+answer-1)], why:rule};
  }
  function view(q, lang) {
    if (q.legacy) return q.legacy;
    const native = MestoRodnyJazyk.view(q.idOtazky);
    if (native) return native;
    const revised=MestoUpravyOtazok[lang+":"+q.idOtazky];
    if(revised)return revised;
    const pair = MestoDvojice.view(q.idOtazky,lang);
    if (pair) return pair;
    const [subject, group, idx] = q.idOtazky.split('/');
    if (group.startsWith('common')) return MestoMaterinsky.view(Number(group.slice(6)),+idx,lang);
    const table = lang === 'sk' ? window.OTAZKY : window.OTAZKY_EN;
    if (subject === 'logika') {
      if (+idx < seriesPerLevel) return logic(Number(group.slice(1)),+idx,lang);
      return decode(table.logika[group][Number(idx) - seriesPerLevel]);
    }
    return decode(table[subject][group][idx], (lang==='sk' ? DOPLNENE_RADY : EXTRA_HINTS)[subject+'/'+group]?.[idx]);
  }

  // Ordinary native-language exercises use separate SK and EN curricula.
  // Only these question families have two versions of the same exercise.
  function translatedFeedback(subject, feedback, questionId, lang) {
    const subjectKey = slot(subject);
    function render(id) {
      const pair=MestoDvojice.view(id,lang);
      if(pair)return {answer:pair.answers.join(' · '),why:pair.why};
      const [key, group, index] = id.split('/');
      if (key !== subjectKey || !/^\d+$/.test(index)) return null;
      const level = (key === 'slovencina' ? /^common([1-9])$/ : /^l([1-9])$/).exec(group);
      const generated = level && (key === 'logika' || key === 'slovencina');
      const science = key === 'fyzika' || key === 'chemia';
      if (!generated && !science) return null;
      const rowCount = generated ? generatedLength(key,Number(level[1])) : window.OTAZKY[key]?.[group]?.length;
      if (!(Number(index) < rowCount)) return null;
      if (science && !window.OTAZKY_EN[key]?.[group]?.[index]) return null;
      const task = {idOtazky:id, uroven:level ? Number(level[1]) : 1};
      const original = view(task, feedback.lang);
      if (original.answers[0] !== feedback.answer || original.why !== feedback.why) return null;
      const translated = view(task, lang);
      return translated.why ? {answer:translated.answers[0], why:translated.why} : null;
    }
    function generatedLength(key,level) {
      return key === 'logika' ? logicCount(level) : MestoMaterinsky.pool(level).length;
    }
    if (questionId) return render(questionId);

    // Old bonus and final exam results have no question ID. Recover a hint
    // only when all rows matching both saved fields agree on the translation.
    const groups = [];
    if (subjectKey === 'logika' || subjectKey === 'slovencina') {
      for (let level=1; level<=9; level++) {
        const prefix = subjectKey === 'logika' ? 'l' : 'common';
        groups.push([prefix+level,generatedLength(subjectKey,level)]);
      }
    } else if (subjectKey === 'fyzika' || subjectKey === 'chemia') {
      for (const [group, rows] of Object.entries(window.OTAZKY[subjectKey])) groups.push([group,rows.length]);
    }
    let match = null;
    for (const [group, length] of groups) {
      for (let i=0; i<length; i++) {
        const candidate = render(subjectKey+'/'+group+'/'+i);
        if (!candidate) continue;
        if (match && (candidate.answer !== match.answer || candidate.why !== match.why)) return null;
        match = candidate;
      }
    }
    return match;
  }
  // Keep the original primary questions available as grade-appropriate review.
  // Their original IDs also identify saved answers in both languages.
  const scienceReview = {
    priroda1a: [2, 9, 10, 13, 14, 15, 22, 25],
    priroda2a: [3, 8, 12, 17, 18, 26, 30, 31],
    priroda3a: [0, 1, 16, 19, 20, 21, 27, 29],
    priroda4a: [4, 5, 6, 7, 11, 23, 24, 28]
  };
  // Mixed-year sets contain different exercises in SK and EN. Admit only
  // reviewed rows in the younger year; later rows stay in the same catalogue.
  const earlyRows = {
    'slovencina/g34': {3:[0,1,2,3,4,5,6,7,12,13,14,18,19,20,23,24,25,26,27,28,29,33,34,35,36]},
    'slovencina/g56': {5:[0,1,2,3,4,6,8,10,11,12,14,15,16,17,24,25,26,27,28,30,32,33]},
    'slovencina/g79': {7:[0,1,2,8,9,10,11,12,13,14,15,18,19,22,23,24,27,28,29,31,32],
                       8:[0,1,2,3,4,5,6,8,9,10,11,12,13,14,15,18,19,20,22,23,24,27,28,29,31,32]},
    'anglictina/g34': {3:[0,1,2,3,4,5,9,10,11,12,13,14,15,16,17,20,21,22,23,24]},
    'anglictina/g56': {5:[0,1,2,3,10,11,12,13,14,15,16,17,18,19,20,32,33,34,35,38,39]},
    'anglictina/g79': {7:[4,5,6,7,8,9,14,18,19,20,21,25,26,27,28,32,34,35,37,38],
                       8:[0,1,2,3,4,5,6,7,8,9,10,14,17,18,19,20,21,22,23,24,25,26,27,28,31,32,33,34,35,37,38,39]},
    'fyzika/g67': {6:[0,1,2,4,5,6,7,8,9,10,11,30,31,32,34,40],
                   7:[0,1,2,4,5,6,7,8,9,10,11,23,24,25,26,27,28,30,31,32,34,35,37,38,39,40]},
    'fyzika/g89': {8:[0,1,8,9,10,11,12,13,14,17,26,27,28,29,30,31,32,33,37,38,39,40]},
    'chemia/g7': {7:[15,16,17,18,19,20,21,23,28,32,33,34,35,36,37,38,39,40]},
    'chemia/g89': {8:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,17,20,21,22,23,24,30,31,32,34,36,37,38]}
  };
  const cache = new Map();
  function pool(subject, target, attained, settings, commonOnly=false) {
    if (MestoRodnyJazyk.active(subject,settings)) return MestoRodnyJazyk.pool(target,settings);
    const schoolGrade = settings.rocnik;
    const group = bucket(subject,target,attained,settings);
    const key = slot(subject)+'/'+group;
    const cacheKey = [subject,group,schoolGrade,target,commonOnly].join('/');
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const length = subject === 'logika' ? logicCount(Number(group.slice(1))) : window.OTAZKY[slot(subject)][group].length;
    const allowed = earlyRows[key]?.[schoolGrade];
    const rows = [];
    for (let i=0; i<length; i++) {
      // K29 rows carry a kind tag and may name the grades they are written for.
      const tag = subject === 'slovencina' ? MestoTypyOtazok.tag(window.OTAZKY.slovencina?.[group]?.[i]) : null;
      if (tag && tag.from && (schoolGrade < tag.from || schoolGrade > tag.to)) continue;
      if (allowed && !allowed.includes(i) && !tag) continue;
      if (subject === 'logika' && schoolGrade === 1 && i < seriesPerLevel &&
          i > (target === 1 ? 5 : 14)) continue;
      if (key === 'anglictina/u1' && schoolGrade === 1 && target === 1 && i >= 52) continue;
      if (key === 'slovencina/u1' && schoolGrade === 1 &&
          ((i >= 27 && i <= 29) || (target === 1 && i >= 22 && i <= 43))) continue;
      const q = {idOtazky:key+'/'+i, uroven:target, narocnost:1};
      const texts = ['sk','en'].map(lang=>view(q,lang));
      if(texts.some(t=>!t.why || /obráz|(?:the|which|a) picture\b|čo na stránke je kresba/i.test(t.prompt))) continue;
      rows.push({...q,narocnost:texts[0].options.length ? 1 : 2});
    }
    for (const index of scienceReview[group] || []) {
      const review = {idOtazky:'fyzika/zaklad/'+index, uroven:target, skupinaUciva:group};
      rows.push({...review, narocnost:view(review,'sk').options.length ? 1 : 2});
    }
    if (subject === 'slovencina') {
      // Pick a native-language exercise appropriate to the year, even when
      // the player starts a new subject with a practice level of one.
      const families = [[1,2],[1,2],[2,3],[3,4],[3,4],[4,5],[5,7],[5,7],[7,9]];
      const family = families[schoolGrade-1][target >= 3 ? 1 : 0];
      rows.push(...MestoMaterinsky.pool(family).map(q=>({...q,uroven:target})));
    }
    const share=0.42 + 0.58*(target-1)/8;
    const candidates = commonOnly && subject === "slovencina" ? rows.filter(q => q.idOtazky.includes("/common")) : rows;
    function byShare(list) {
      if (subject==='logika') {
        // Keep previously offered series playable. Introduce word problems in
        // parallel, so their higher catalogue indices never hide an entire family.
        const series=list.filter(q=>logicFamily(q.idOtazky)==='series');
        const authored=list.slice(series.length);
        const count=Math.max(8,Math.ceil(list.length*share));
        const wordCount=target<3 ? 8 : target<6 ? 9 : authored.length;
        return [...series.slice(0,count),...authored.slice(0,wordCount)];
      }
      // Recognition and short prompts introduce a topic before longer tasks.
      function difficulty(q) {
        const sk = view(q,'sk'), en = view(q,'en');
        return q.narocnost * 1000 + Math.max(sk.prompt.length,en.prompt.length);
      }
      const ordered = list.map(q=>({q,rank:difficulty(q)})).sort((a,b)=>a.rank-b.rank);
      const n = Math.max(8,Math.ceil(ordered.length * share));
      return ordered.slice(0,n).map(row=>row.q);
    }
    function unique(list) {
      const seen=new Set(), out=[];
      for (const q of list) if (!seen.has(q.idOtazky)) { seen.add(q.idOtazky); out.push(q); }
      return out;
    }
    // K27: at practice level 1, drop the 42% cut and keep the whole year set
    // already collected in `rows` (bucket, earlyRows, no picture items).
    // Higher-year questions never enter that set. Later levels keep the
    // graduated cut, but never drop what level 1 already offered.
    let selected;
    if (target === 1) selected = candidates;
    else {
      const intro = pool(subject, 1, 1, settings, commonOnly);
      const introIds = new Set(intro.map(q => q.idOtazky));
      selected = unique([...candidates.filter(q => introIds.has(q.idOtazky)), ...byShare(candidates)]);
    }
    cache.set(cacheKey,selected);
    return selected;
  }
  return {grade, bindGrade, logicFamily, pickLogic, slot, band, bucket, pool, view, translatedFeedback};
})();
