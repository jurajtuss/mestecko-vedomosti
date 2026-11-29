"use strict";

const MestoPredmety = (() => {
  const names = {slovencina:["Slovenčina","English"], anglictina:["Angličtina","English vocabulary"],
    logika:["Logika","Logic"], prirodoveda:["Prírodoveda","Science"], fyzika:["Fyzika","Physics"], chemia:["Chémia","Chemistry"]};
  function offered(lang, grade) {
    return ["slovencina", ...(lang==="sk"?["anglictina"]:[]), "logika", ...(grade>=5?["fyzika","chemia"]:["prirodoveda"])];
  }
  function settings(state) {
    const n = state.nastavenia;
    return {...n, rocnik:n.rocnik || MestoUcivo.grade(n.vek)};
  }
  function stateFor(p, subject) {
    const key = subject;
    return stavMatematiky({matematika:p.ucivo?.[key]});
  }
  function store(p,subject,rec) { p.ucivo = {...p.ucivo, [subject]:rec}; return p; }
  function pack(task,kind) {
    return {kind,token:vytvoritIdPokusu(),task,shuffle:Math.random()};
  }
  function available(state,subject) {
    const conf=settings(state);
    return conf.vek!==null && offered(conf.jazyk,conf.rocnik).includes(subject);
  }
  function allowedTask(task,subject,rec,conf) {
    if (task.legacy || subject === 'logika' || task.idOtazky.includes('/common')) return task;
    const bucket = MestoUcivo.bucket(subject,task.uroven,rec.uroven,conf);
    const [,original,index] = task.idOtazky.split('/');
    // Finish questions already saved before primary science gained grade-specific sets.
    if (original === bucket) return task;
    if (subject === 'prirodoveda' && original === 'zaklad' &&
        (!task.skupinaUciva || task.skupinaUciva === bucket)) return task;
    const pool = MestoUcivo.pool(subject,task.uroven,rec.uroven,conf);
    // If a parent changes the gate during a test, preserve the answer index and
    // use every question in the admissible set before cycling through it.
    const position=task.skuska ? task.skuska.odpovede.length : Number(index);
    return {...task, ...pool[position%pool.length]};
  }
  function shown(pending,subject,rec,conf) {
    const task = allowedTask(pending.task,subject,rec,conf);
    const text = MestoUcivo.view(task,conf.jazyk);
    const options = text.options.slice();
    let seed = Math.floor(pending.shuffle*4294967296);
    for(let i=options.length-1;i>0;i--) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=Math.floor(seed/4294967296*(i+1));
      [options[i],options[j]]=[options[j],options[i]];
    }
    return {...text,options,task};
  }
  function open(state,subject,feedbackId=null,day=miestnyDatum()) {
    if(!available(state,subject)) return null;
    const p={...state.priebeh}, rec=stateFor(p,subject), conf=settings(state);
    if(rec.pending?.kind==="regular" && rec.pending.task.uroven!==rec.uroven) rec.pending=null;
    if(rec.pending || (rec.feedback && rec.feedback.id!==feedbackId)) return null;
    rec.feedback=null;
    if(rec.bonus || rec.exam) {
      const kind=rec.bonus?'bonus':'exam';
      rec.pending=rec[kind];rec[kind]=null;
    } else if(rec.legacyPending?.[conf.jazyk]?.task.uroven===rec.uroven) {
      rec.pending=rec.legacyPending[conf.jazyk];
      rec.legacyPending={...rec.legacyPending}; delete rec.legacyPending[conf.jazyk];
    } else if(!rec.ponukaUrovne) {
      const ordinal=rec.poradie+1;
      const eligible=task=>task.uroven===rec.uroven && (!task.legacyLang || task.legacyLang===conf.jazyk)
        && allowedTask(task,subject,rec,conf).idOtazky===task.idOtazky;
      const soon=rec.skoro.find(e=>e.po<=ordinal && eligible(e.otazka));
      const later=rec.dalsiDen.find(e=>e.datum<day && eligible(e.otazka));
      let task;
      if (soon || later) task={...(soon || later).otazka, navrat:soon?'skoro':'dalsiDen'};
      else {
        const pool=MestoUcivo.pool(subject,rec.uroven,rec.uroven,conf);
        const avoid=new Set([...rec.nedavne.slice(-Math.min(20,pool.length-1 || 1)),...rec.skoro.filter(e=>e.otazka.uroven===rec.uroven).map(e=>e.otazka.idOtazky)]);
        const fresh=pool.filter(q=>!avoid.has(q.idOtazky));
        task=vyberNahodne(fresh.length?fresh:pool,Math.random);
      }
      rec.pending=pack(task,'regular');
    }
    return store(p,subject,rec);
  }
  function matches(value,expected) {
    const norm=s=>String(s).normalize('NFC').toLocaleLowerCase().trim().replace(/\s+/gu,' ');
    return norm(value)===norm(expected) || spravnaMatematickaOdpoved(String(value),String(expected));
  }
  function submit(state,subject,token,value,day=miestnyDatum(),expected=null) {
    if(!available(state,subject)) return null;
    const p={...state.priebeh}, rec=stateFor(p,subject), conf=settings(state);
    const pending=rec.pending;
    if(!pending || pending.token!==token || !String(value).trim())return null;
    if(pending.kind==="regular" && pending.task.uroven!==rec.uroven)return null;
    const {task,answers,why}=shown(pending,subject,rec,conf);
    if(expected && task.idOtazky!==expected)return null;
    const result={id:token,spravna:answers.some(a=>matches(value,a)),odpoved:String(value),zadanie:task};
    rec.pending=null;
    if(pending.kind!=='regular') MestoPrijem.update(p, Date.now(), 'answer', null);
    if(pending.kind==='regular') {
      const key=MestoUcivo.slot(subject);
      const rules={subject,lang:conf.jazyk,band:MestoUcivo.band(subject,rec.uroven),badgeKey:key==='fyzika'?'priroda':key,
        pool:level=>subject==="slovencina" ? MestoMaterinsky.pool(level) : MestoUcivo.pool(subject,level,rec.uroven,conf)};
      for(const next of vyhodnotitBezneZadanie(p,rec,task,result,day,Math.random,rules)) {
        const kind=next.druh==='skuska'?'exam':'bonus';
        rec[kind]=pack(next.zadanie,kind);
      }
    } else if(pending.kind==='bonus') vyhodnotitBonusoveZadanie(p,rec,result,Math.random);
    else {
      const next=vyhodnotitSkuskoveZadanie(rec,task,result)[0];
      if(next) rec.exam=pack(next.zadanie,'exam');
    }
    const {zadanie, ...feedback}=result;
    rec.feedback={...feedback,kind:pending.kind,questionId:task.idOtazky,answer:answers[0],why,lang:conf.jazyk};
    return store(p,subject,rec);
  }
  function feedbackFor(rec, subject, lang) {
    const f=rec.feedback;
    if (!f || f.spravna || !f.lang || f.lang===lang) return f;
    const id=f.questionId || (f.kind==='regular' && rec.nedavne[rec.nedavne.length-1]);
    const translated=MestoUcivo.translatedFeedback(subject,f,id,lang);
    if (translated) return {...f,...translated};
    // Keep the correct answer to the question that was actually submitted.
    const why=lang==='en' ? 'Switch back to Slovak to read the explanation for this question.'
                          : 'Vysvetlenie tejto otázky si môžeš prečítať po prepnutí späť na angličtinu.';
    return {...f,why};
  }
  function decide(state,subject,id,yes) {
    if(!available(state,subject)) return null;
    const p={...state.priebeh}, rec=stateFor(p,subject), offer=rec.ponukaUrovne;
    if(!offer || offer.id!==id || rec.pending || rec.feedback || rec.bonus || rec.exam) return null;
    if(yes) obnovitPocitadlaUrovne(rec,offer.ciel);
    else {
      if(offer.ciel>rec.uroven) rec.odmietnutePostupy++;
      rec.ponukaUrovne=null;
    }
    return store(p,subject,rec);
  }
  function migrate(p) {
    const city=p.vystavba;
    if(!city) return p;
    for(const [name,old] of Object.entries(city.subjects || {})) {
      const [lang,subject]=name.split('/');
      if(!names[subject]) continue;
      const rec=stateFor(p,subject);
      rec.poradie+=old.answered || 0;
      rec.odpovedeUrovne+=old.answered || 0;
      const legacy=q=>({legacy:q,legacyLang:lang,uroven:1,idOtazky:'k11/'+lang+'/'+q.key,narocnost:1});
      for(const entry of old.queue || []) {
        const task=legacy(entry.task);
        rec.skoro.push({otazka:task,po:rec.poradie+Math.max(0,entry.due-old.answered)});
        rec.dalsiDen.push({otazka:task,datum:miestnyDatum()});
      }
      if(old.pending) {
        const task=legacy(old.pending);
        if(old.pending.retry)task.navrat='skoro';
        rec.legacyPending={...rec.legacyPending,[lang]:{token:old.pending.token,kind:'regular',task,shuffle:0}};
      }
      const band=MestoUcivo.band(subject,1);
      const key=(MestoUcivo.slot(subject)==='fyzika'?'priroda':subject)+'/'+band;
      if(city.tasks.badges.includes(key)) rec.odznaky=[band];
      rec.seriePodlaPasma[band]=city.streakByBand?.[key] || 0;
      store(p,subject,rec);
    }
    return p;
  }
  return {matches, names, offered, settings, stateFor, open, submit, shown, feedbackFor, decide, migrate};
})();
