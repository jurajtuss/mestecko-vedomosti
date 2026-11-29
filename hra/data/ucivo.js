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
  function slot(subject) { return subject === 'prirodoveda' ? 'fyzika' : subject; }
  function band(subject, level) {
    if (subject === 'logika') return String(level);
    if (slot(subject) === 'fyzika') return level < 6 ? '1-5' : level < 8 ? '6-7' : '8-9';
    if (subject === 'chemia') return level < 7 ? '1-6' : level === 7 ? '7' : '8-9';
    return level < 3 ? '1-2' : level < 5 ? '3-4' : level < 7 ? '5-6' : '7-9';
  }
  function bucket(subject, target, attained, settings) {
    if (subject === 'logika') return 'l' + target;
    if (subject === 'prirodoveda' && target >= 3) {
      const schoolGrade = Math.max(1, Math.min(4, settings.rocnik));
      const group = target <= 4 ? 'a' : target <= 6 ? 'b' : target <= 8 ? 'c' : 'd';
      return 'priroda' + schoolGrade + group;
    }
    if (slot(subject) === 'fyzika' || subject === 'chemia') {
      const physics = slot(subject) === 'fyzika';
      const threshold = physics ? settings.fyzikaOd || 6 : settings.chemiaOd || 7;
      if (subject === 'prirodoveda' || settings.rocnik < threshold || attained < threshold || target < threshold) {
        return physics && target <= 2 ? 'u' + target : 'zaklad';
      }
      if (!physics && target === 6) return 'u6';
      return target >= 8 ? 'g89' : physics ? 'g67' : 'g7';
    }
    return target <= 2 ? 'u' + target : 'g' + band(subject, target).replace('-', '');
  }
  function decode(row, fallback) {
    const [body, hint] = row.replace(/^\[[^\]]+\]\s*/, '').split('#');
    const typed = body.startsWith('T:');
    const [prompt, correct, ...wrong] = body.replace(/^T:/, '').split('|');
    return {prompt, answers:typed ? correct.split(';') : [correct], options:typed ? [] : [...new Set([correct,...wrong])], why:hint || fallback || ''};
  }
  // Saved number-series questions keep their original indices. Authored logic questions follow them.
  const seriesPerLevel = 24;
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
    const revised=MestoUpravyOtazok[lang+":"+q.idOtazky];
    if(revised)return revised;
    const pair = MestoDvojice.view(q.idOtazky,lang);
    if (pair) return pair;
    const [subject, group, idx] = q.idOtazky.split('/');
    if (group.startsWith('common')) return MestoMaterinsky.view(q.uroven,+idx,lang);
    const table = lang === 'sk' ? window.OTAZKY : window.OTAZKY_EN;
    if (subject === 'logika') {
      if (+idx < seriesPerLevel) return logic(q.uroven,+idx,lang);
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
  const cache = new Map();
  function pool(subject, target, attained, settings) {
    const group = bucket(subject,target,attained,settings), key = slot(subject)+'/'+group;
    if (!cache.has(key)) {
      const length = subject==='logika' ? logicCount(target) : window.OTAZKY[slot(subject)][group].length;
      const rows = [];
      for(let i=0;i<length;i++) {
        const q = {idOtazky:key+'/'+i, uroven:target, narocnost:1};
        const texts = ['sk','en'].map(lang=>view(q,lang));
        if(texts.some(t=>!t.why || /obráz|(?:the|which|a) picture\b|čo na stránke je kresba/i.test(t.prompt))) continue;
        rows.push({...q,narocnost:texts[0].options.length ? 1 : 2});
      }
      for (const index of scienceReview[group] || []) {
        const review = {idOtazky:'fyzika/zaklad/'+index, uroven:target, skupinaUciva:group};
        rows.push({...review, narocnost:view(review,'sk').options.length ? 1 : 2});
      }
      cache.set(key,rows);
    }
    const native=cache.get(key).map(q=>({...q,uroven:target}));
    return subject==="slovencina" ? native.concat(MestoMaterinsky.pool(target)) : native;
  }
  return {grade, slot, band, bucket, pool, view, translatedFeedback};
})();
