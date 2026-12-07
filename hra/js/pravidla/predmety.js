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
  function regularPool(subject,rec,conf) {
    const core=MestoUcivo.pool(subject,rec.uroven,rec.uroven,conf);
    const pairs=MestoDvojice.pool(subject,rec.uroven,conf.rocnik,conf);
    const seen=new Set(core.map(q=>q.idOtazky));
    return [...core,...pairs.filter(q=>!seen.has(q.idOtazky))];
  }
  function available(state,subject) {
    const conf=settings(state);
    return state.priebeh.prvyDom == null && conf.vek!==null && offered(conf.jazyk,conf.rocnik).includes(subject);
  }
  function allowedTask(task,subject,rec,conf,kind='regular') {
    const level = Math.min(9,rec.uroven + (kind === 'bonus' ? 1 : 0));
    const pool = MestoUcivo.pool(subject,level,rec.uroven,conf,kind !== "regular");
    const pairs = kind === 'regular' ? MestoDvojice.pool(subject,level,conf.rocnik,conf) : [];
    const same = pool.find(q=>q.idOtazky === task.idOtazky) || pairs.find(q=>q.idOtazky === task.idOtazky);
    const position = task.skuska?.odpovede.length ?? MestoOdpovede.seed(task.idOtazky);
    // A pending native task keeps its grade and slot across languages when available.
    const oldNative = MestoRodnyJazyk.view(task.idOtazky);
    const equivalent = !same && oldNative && MestoRodnyJazyk.active(subject,conf)
      ? [...pool,...pairs].find(q => q.idOtazky.split("/").slice(2).join("/") === task.idOtazky.split("/").slice(2).join("/"))
      : null;
    const result = {...(same || equivalent || pool[position % pool.length])};
    if (same && task.navrat) result.navrat = task.navrat;
    if (task.skuska) result.skuska = task.skuska;
    return result;
  }
  function shown(pending,subject,rec,conf) {
    const task = allowedTask(pending.task,subject,rec,conf,pending.kind);
    const text = MestoUcivo.view(task,conf.jazyk);
    return {...MestoOdpovede.question(text,task.idOtazky,conf.jazyk,pending.shuffle), task};
  }
  function retireCoinRecord(rec,lang) {
    // Older v6 SK Logic could only have opened the removed activity; its task
    // had no route tag. Explicit construction tasks keep their own route.
    let changed=false;
    const pending=rec?.pending;
    if(pending && (pending.route?.vetva==="logika" || (!pending.route && lang==="sk"))) {
      rec.pending=null;
      changed=true;
    }
    if(rec?.legacyPending && Object.hasOwn(rec.legacyPending,"sk")) {
      rec.legacyPending={...rec.legacyPending};
      delete rec.legacyPending.sk;
      changed=true;
    }
    return changed;
  }
  function retireCoinAttempts(priebeh,lang) {
    return retireCoinRecord(priebeh.ucivo?.logika,lang);
  }
  function open(state,subject,vetva,feedbackId=null,day=miestnyDatum()) {
    if(!available(state,subject)) return null;
    const route=MestoStavba.route(state,subject,vetva);
    if(!route)return null;
    const p={...state.priebeh}, rec=stateFor(p,subject), conf=settings(state);
    if(subject==="logika")retireCoinRecord(rec,conf.jazyk);
    // "Next" must still refer to the feedback that opened it. In particular,
    // a stale timer from a different target cannot take over a pending task.
    if(feedbackId!==null &&
       (rec.feedback?.id!==feedbackId || !MestoStavba.sameBranch(rec.feedback.route,route)))return null;
    if(rec.pending?.kind==="regular" && rec.pending.task.uroven!==rec.uroven) rec.pending=null;
    if(rec.pending) {
      if(feedbackId!==null || MestoStavba.sameRoute(rec.pending.route,route))return null;
      // Preserve the unsolved task and shuffle when the child explicitly
      // chooses another project. Its old submit token is no longer valid.
      const task=allowedTask(rec.pending.task,subject,rec,conf,rec.pending.kind);
      rec.pending={...rec.pending,task,token:vytvoritIdPokusu(),route};
      return store(p,subject,rec);
    }
    if(rec.feedback && feedbackId===null && MestoStavba.sameBranch(rec.feedback.route,route))return null;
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
      if (soon || later) {
        task={...(soon || later).otazka, navrat:soon?'skoro':'dalsiDen'};
        vyhoditZBalicka(rec, task.idOtazky);
      } else {
        const sada=regularPool(subject,rec,conf);
        const kluc=subject+"/"+conf.rocnik+"/"+rec.uroven;
        task=vytiahnutZBalicka(rec,sada,Math.random,1,kluc);
      }
      rec.pending=pack(task,'regular');
    }
    if(rec.pending)rec.pending={...rec.pending,route};
    return store(p,subject,rec);
  }
  function invalidateRoutes(priebeh) {
    // A settings round-trip must not make an older open tab's token valid
    // again. Preserve its task; a new explicit choice can restore the view.
    for(const rec of Object.values(priebeh.ucivo || {})) {
      if(rec?.pending && typeof rec.pending.token==="string") {
        rec.pending={...rec.pending,token:vytvoritIdPokusu()};
      }
    }
  }
  function matches(value,expected) {
    const norm=s=>String(s).normalize('NFC').toLocaleLowerCase().trim().replace(/\s+/gu,' ');
    return norm(value)===norm(expected) || spravnaMatematickaOdpoved(String(value),String(expected));
  }
  function submit(state,subject,token,value,day=miestnyDatum(),expected=null,vetva=null) {
    if(!available(state,subject)) return null;
    const route=MestoStavba.route(state,subject,vetva);
    const p={...state.priebeh}, rec=stateFor(p,subject), conf=settings(state);
    const pending=rec.pending;
    if(!pending || pending.token!==token || !MestoStavba.sameRoute(pending.route,route) || !String(value).trim())return null;
    if(pending.kind==="regular" && pending.task.uroven!==rec.uroven)return null;
    const q=shown(pending,subject,rec,conf);
    const {task,answers,why}=q;
    const credit=MestoOdpovede.grade(q,value);
    if(credit===null)return null;
    if(task.idOtazky!==expected)return null;
    const result={id:token,spravna:credit===1,ciastocna:credit===0.5,odpoved:[].concat(value).join(" · "),zadanie:task};
    rec.pending=null;
    if (subject==='logika') rec.historiaLogiky=[...(rec.historiaLogiky || rec.nedavne),task.idOtazky].slice(-20);
    if(pending.kind!=='regular') MestoPrijem.update(p, Date.now(), 'answer', null);
    if(pending.kind==='regular') {
      const key=MestoUcivo.slot(subject);
      const rules={subject,vetva:route.vetva,band:MestoUcivo.band(subject,rec.uroven),badgeKey:key==='fyzika'?'priroda':key,
        pool:level=>MestoUcivo.pool(subject,level,rec.uroven,conf,true)};
      if (subject==='logika') rules.pickBonus=(pool,random)=>MestoUcivo.pickLogic(pool,rec.historiaLogiky,random);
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
    rec.feedback={...feedback,kind:pending.kind,route,typ:q.kind||null,questionId:task.idOtazky,required:q.required,answer:answers.join(" · "),why,lang:q.sourceLang || conf.jazyk};
    return store(p,subject,rec);
  }
  function feedbackFor(rec, subject, lang, displayLang=lang) {
    const f=rec.feedback;
    // Independently authored native exercises have no translated twin.
    if (subject==="slovencina" && (Object.hasOwn(jazykovyStlpec,displayLang) || Object.hasOwn(jazykovyStlpec,f?.lang))) return f;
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
      if(offer.ciel>rec.uroven) {
        rec.odmietnutePostupy++;
        rec.dalsiaPonukaOd = rec.odpovedeUrovne + 30;
      }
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
  return {matches, names, offered, settings, stateFor, open, submit, shown, feedbackFor, decide, migrate, invalidateRoutes, retireCoinAttempts};
})();
