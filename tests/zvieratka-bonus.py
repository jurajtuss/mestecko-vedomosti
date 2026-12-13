"""Use the live save API in an isolated in-memory v7 profile. No transfers."""
from zvieratka_podklady import enter, mode, race, srv, sync_playwright

SCENARIO = r"""async ({active,frames,language})=>{
  const check=(x,msg)=>{if(!x)throw Error(msg)};
  const records = new Map(), storage = {
    getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)
  };
  let id=0, randomState=2345, save, tasks=[];
  const oldRandom=Math.random, oldId=vytvoritIdPokusu;
  // Hold time and non-game identifiers fixed too, to compare the entire save byte for byte.
  Math.random=()=>((randomState=Math.imul(randomState,1664525)+1013904223>>>0)/4294967296);
  vytvoritIdPokusu=()=>String(++id).padStart(32,'0');
  async function load(){
    save=vytvoritUlozenieHry({ziskatUlozisko:()=>storage,ziskatZamky:()=>({request:(k,o,fn)=>fn()})});
    const result=await save.inicializovat();
    check(result.stavUlozenia==='dostupne' && result.stav.verzia===7,'v7');
    return result.stav;
  }
  async function restart(st){
    const fresh=await load();
    check(JSON.stringify(st)===JSON.stringify(fresh),'save changed');
    return fresh;
  }
  try{
    await load();
    await save.nastavit({jazyk:language,jazykRozhrania:language,zvolenyJazyk:true,vek:8,rocnik:3});
    if(active)await save.upravitPriebeh(s=>({...s.priebeh,dom06:{level:1,activated:true,firstPet:false,pets:[]}}));
    const answer=async s=>{
      const a=aktivnaMatematika(s);
      tasks.push(a.zadanie.idOtazky);
      const q=MestoOdpovede.math(a.zadanie,language,a.id,3);
      const r=await save.potvrditPokus(a.id,t=>vyhodnotitMatematickuOdpoved(t,q.answers.slice(0,q.required)));
      check(r.vysledok==='potvrdene' && r.stav.posledne[a.druh].vysledok.spravna,'answer '+a.id);
      return r.stav;
    };
    let s;
    for(let i=0;i<10;i++){
      const attempt=await save.otvoritPokus('otazka',s=>vytvoritBezneZadanie(s));
      s=await answer(attempt.stav);
      check(s.priebeh.prvyDom===i+1 && Boolean(s.cakajuce.bonus)===(i===9),'house count '+i);
    }
    const token=s.cakajuce.bonus.id;
    s=await restart(s);
    for(let i=0;i<frames;i++)testPet.advance(1/30,false);
    s=await answer(s);
    check(s.priebeh.prvyDom==null,'complete');
    check(active?s.priebeh.dom06.pets.length===1 && s.priebeh.dom06.firstPet:s.priebeh.veci.length===1,'first reward');
    s=await restart(s);
    const duplicate=await save.potvrditPokus(token,()=>{throw Error('repeated reward')});
    check(duplicate.vysledok==='opakovane'&&JSON.stringify(duplicate.stav)===JSON.stringify(s),'duplicate');
    const subject='prirodoveda',key='draha',conf=MestoPredmety.settings(s);
    for(let i=0;i<11;i++){
      const fb=MestoPredmety.stateFor(s.priebeh,subject).feedback;
      const p=MestoPredmety.open(s,subject,key,fb?.id??null);
      check(p,'branch '+i);
      s.priebeh=p;
      const rec=MestoPredmety.stateFor(p,subject),t=rec.pending;
      check(t.kind===(i===10?'bonus':'regular') && t.route.jazyk===language && t.route.rocnik===3,'subject '+i);
      const q=MestoPredmety.shown(t,subject,rec,conf);
      tasks.push(q.task.idOtazky);
      if(i===10)check(MestoPredmety.bonusPool(subject,t.task.uroven,rec.uroven,conf).some(x=>x.idOtazky===t.task.idOtazky),'bonus pool');
      s.priebeh=MestoPredmety.submit(s,subject,t.token,q.answers.slice(0,q.required),miestnyDatum(),q.task.idOtazky,key);
      check(s.priebeh && MestoPredmety.stateFor(s.priebeh,subject).feedback.spravna,'submit '+i);
    }
    return JSON.stringify({tasks,stored:storage.getItem(KLUC_ULOZENIA_HRY),next:s,randomState});
  }finally{Math.random=oldRandom;vytvoritIdPokusu=oldId}
}"""

with sync_playwright() as pw:
    b=pw.webkit.launch() if mode=='webkit' else race.boot(pw)
    try:
        c,p,errors=enter(b,2,'detska',1)
        for lang in ['sk','en']:
            for active in (False,True):
                snapshots=[p.evaluate(SCENARIO,dict(frames=n,active=active,language=lang)) for n in (0,67,1800)]
                assert snapshots[0]==snapshots[1]==snapshots[2],(lang,active,'different states')
                print('PASS',mode,lang,active,'first house + bonus + restore + repeated submit + subject bonus + RNG')
        assert not errors,errors
        c.close()
    finally:
        b.close()
        srv.shutdown()
