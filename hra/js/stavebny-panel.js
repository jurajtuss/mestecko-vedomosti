"use strict";

function pripravitStavebnyPanel({read,write,math}) {
  const dialog=document.getElementById("stavba-panel"), body=document.getElementById("stavba-obsah");
  const help=document.getElementById("stavba-pomoc"), info=document.getElementById("stavba-info");
  let tab="ucenie", subject=null, saving=false, timer;
  const list=dialog.querySelector(".stavba-list");
  const compact=matchMedia("(orientation: landscape) and (max-height: 550px)");
  let displayedTask="";
  function revealTask(){
    if(!compact.matches || !dialog.open || !help.hidden)return;
    const task=body.querySelector(".ucebna-uloha");
    if(!task)return;
    const bounds=task.getBoundingClientRect(), view=list.getBoundingClientRect();
    const top=view.top+list.querySelector("header").offsetHeight+4;
    if(bounds.top<top || bounds.bottom>view.bottom){
      list.scrollTop+=bounds.top-top;
    }
  }
  const questionHeader=list.querySelector("header");
  const listSize=new ResizeObserver(()=>{
    list.style.setProperty("--vyska-hlavicky",(questionHeader.offsetHeight+4)+"px");
    revealTask();
  });
  listSize.observe(list);
  listSize.observe(questionHeader);
  function node(tag,text,cls) {
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;
  }
  function action(title,fn,disabled=false){
    const button=node("button",title,"stavba-akcia");button.type="button";button.disabled=!!disabled;
    button.onclick=fn;return button;
  }
  function row(title,detail,...buttons){
    const li=node("section",undefined,"stavba-riadok"), text=node("div");text.append(node("h3",title));
    if(detail)text.append(node("p",detail));li.append(text);
    if(buttons.length){const div=node("div",undefined,"stavba-moznosti");div.append(...buttons);li.append(div);}
    body.append(li);
  }
  function tr(sk,en){return hernyText(read().nastavenia,sk,en);}
  function name(pair){return tr(...pair);}
  function money(n){return pocetMinci(n,kodRozhrania(read().nastavenia));}
  async function commit(change){
    if(saving)return;saving=true;
    try{return await write(change);}finally{saving=false;render();}
  }
  function purchase(type,id,method,price,expected){
    return ()=>commit(st=>MestoStavba.buy(st.priebeh,{type,id,method,price,expected}));
  }
  function learn(state,city){
    const conf=MestoPredmety.settings(state), lang=conf.jazyk, code=kodRozhrania(conf);
    if(subject && !MestoPredmety.offered(lang,conf.rocnik).includes(subject))subject=null;
    if(subject){
      const id=subject, rec=MestoPredmety.stateFor(state.priebeh,id);
      const rules=pravidlaOdmenMatematiky(rec), branch=MestoStavba.branch(id,lang);
      const current=change=>commit(st=>kodRozhrania(st.nastavenia)===code?change(st):null);
      const ask=(feedback=null)=>current(st=>MestoPredmety.open(st,id,feedback));
      body.append(action(tr("‹ Školské predmety","‹ School subjects"),()=>{subject=null;render();}));
      const header=node("p",name(MestoPredmety.names[id])+" · "+tr("Ročník","Grade")+" "+conf.rocnik+" · "+tr("Stupeň","Practice level")+" "+rec.uroven);
      body.append(header);
      if(rules.odmena===3) body.append(node("p",tr("Opakovanie zvládnutého učiva","Review of mastered topics")));
      const pending=rec.pending, raw=MestoPredmety.feedbackFor(rec,id,lang,code);
      const questionId=raw?.questionId || (raw?.kind==="regular" ? rec.nedavne[rec.nedavne.length-1] : null);
      const f=MestoPrekladUloh.feedback(raw,questionId,code,conf.rocnik);
      const task=node("div",undefined,"ucebna-uloha");
      task.dataset.attempt=[id,pending?.token,f?.id,rec.ponukaUrovne?.id].join("/");
      body.append(task);
      let hint="dalsia";
      if(pending){
        const q=MestoPredmety.shown(pending,id,rec,conf);
        const answer=async value=>{
          const snap=await current(st=>MestoPredmety.submit(st,id,pending.token,value,miestnyDatum(),q.task.idOtazky));
          const f=snap?.stav.priebeh.ucivo?.[id]?.feedback;
          if(f?.id===pending.token && ["ulozene","docasne"].includes(snap.vysledok))document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:zvukOdpovede(f)}));
        };
        if(pending.kind==="bonus")task.append(node("strong",tr("★ Bonusová otázka","★ Bonus question")));
        if(pending.kind==="exam")task.append(node("strong",tr("Krátka skúška","Quick test")+" · "+(q.task.skuska.odpovede.length+1)+"/10"));
        const prompt=node("h3",MestoPrekladUloh.display(q.task.idOtazky,q.prompt,code,conf.rocnik));
        prompt.lang=q.sourceLang || (MestoPrekladUloh.common(q.task.idOtazky)?code:lang);
        task.append(prompt);
        hint=q.required===2?"dveOdpovede":"vyberOdpoved";
        const choices=node("div");
        task.append(choices);
        MestoOdpovede.render(choices,q,lang,pending.token,answer,code,conf.rocnik);
      } else if(f) {
        const msg=node("div");msg.setAttribute("role","status");
        if(f.ciastocna)msg.append(node("strong",tr("Jedna z dvoch správne · polovica odmeny","One of two correct · half reward")));
        const answerTitle=node("h3",f.spravna?tr("Správne!","Correct!"):(f.required===2?tr("Správne odpovede","Correct answers"):tr("Správna odpoveď","Correct answer")));
        if(!f.spravna){
          const value=node("span",f.answer);
          value.lang=["slovencina","anglictina"].includes(id)?(raw.lang || lang):code;
          answerTitle.append(" · ",value);
        }
        msg.append(answerTitle);
        if(!f.spravna) {
          if(f.why)hint="oprava";
          const explanation=node("p",f.why);
          explanation.lang=["slovencina","anglictina"].includes(id)
            ? (raw===rec.feedback ? raw.lang || lang : lang) : code;
          msg.append(explanation);
          if(f.kind==="regular") msg.append(node("p",tr("Táto otázka sa ti o chvíľu vráti.",textyEn.zopakovanie)));
        }
        if(f.krok)msg.append(node("p",tr("Pribudol stavebný krok.","You earned a building step.")));
        if(f.odznak)msg.append(node("p",tr("Majster témy!","Topic master!")));
        if(f.kind==="regular" && f.zmenaMinci)msg.append(node("p",(f.zmenaMinci>0?"+":"")+money(f.zmenaMinci)));
        if(f.vec || f.zvieratko)msg.append(node("p",tr("★ Výborne! Niečo nové pribudlo v tvojom dome.","★ Well done! Something new has appeared in your house.")));
        if(f.kind==="bonus" && f.zmenaMinci===10)msg.append(node("p",tr("★ Výborne! Získavaš 10 mincí.","★ Well done! You earn 10 coins.")));
        if(f.koniecSkusky)msg.append(node("p",tr("Výsledok skúšky","Test result")+" "+f.koniecSkusky.spravne+"/10 · "+tr("Stupeň","Practice level")+" "+f.koniecSkusky.uroven));
        task.append(msg);
        if(f.spravna && f.kind!=="bonus" && !f.koniecSkusky) {
          hint="pokracovanie";
          timer=setTimeout(()=>{if(dialog.open && tab==="ucenie" && subject===id)ask(f.id);},f.krok?2600:f.odznak?1400:850);
        } else task.append(action(tr("Ďalšia otázka","Next question"),()=>ask(f.id)));
      } else if(rec.ponukaUrovne) {
        hint="ponukaUrovne";
        task.append(node("h3",tr("Vyskúšať stupeň","Try level")+" "+rec.ponukaUrovne.ciel+"?"));
        for(const [yes,title] of [[true,tr("Vyskúšať","Try it")],[false,tr("Ešte zostať","Stay here")]]) {
          task.append(action(title,()=>current(st=>{
            const p=MestoPredmety.decide(st,id,rec.ponukaUrovne.id,yes);
            return p ? MestoPredmety.open({...st,priebeh:p},id) || p : null;
          })));
        }
      } else task.append(action(tr("Ďalšia otázka","Next question"),()=>ask()));
      body.append(node("p",tr("Stavba","Building")+" "+(city.partial[branch] || 0)+"/"+rules.prahKroku+" · "+tr("Bonus","Bonus")+" "+(rec.bonus || pending?.kind==="bonus"?10:rec.spravneDoBonusu)+"/10"));
      if(pending?.kind==="regular" || f?.kind==="regular"){
        body.append(node("p",textOdmeny(state.priebeh,rules,code),"pravidlo"));
      }
      return hint;
    }
    body.append(node("p",tr("Školský ročník","School grade")+" "+conf.rocnik+" · ★ "+(state.priebeh.hviezdy || 0)));
    function subjectRow(label, level, detail, start) {
      const title = label + " · " + tr("Stupeň", "Practice level") + " " + level;
      const practice = action(tr("Precvičovať", "Practise"), start);
      practice.setAttribute("aria-label", practice.textContent + " · " + title);
      row(title, detail, practice);
    }
    subjectRow(tr("Matematika","Mathematics"), stavMatematiky(state.priebeh).uroven,
      tr("Domy a parky","Houses and parks")+" · "+city.steps.domy, ()=>{dialog.close();math();});
    for(const id of MestoPredmety.offered(lang,conf.rocnik)){
      const b=MestoStavba.branch(id,lang);
      const what={auto:["Garáž a auto","Garage and car"],draha:["Pretekárska dráha","Race track"],tovarne:["Štyri továrne","Four factories"],stadion:["Štadión a tím","Stadium and team"],logika:["Samostatné kroky logiky","Independent logic steps"]};
      subjectRow(name(MestoPredmety.names[id]), MestoPredmety.stateFor(state.priebeh,id).uroven,
        name(what[b])+" · "+city.steps[b], async()=>{
        subject=id;await commit(st=>st.nastavenia.jazyk===lang?MestoPredmety.open(st,id):null);
      });
    }
    const progress=node("details"), summary=node("summary",tr("Odznaky a úlohy","Badges and goals"));
    progress.append(summary);
    const tasks=city.tasks;
    for(const [label,total,goals] of [
      [tr("Majster témy · rôzne odznaky","Topic master · distinct badges"),tasks.badges.length,[5,10]],
      [tr("Správne pri továrňach","Correct factory answers"),tasks.factory,[150,300]],
      [tr("Správne v matematike","Correct mathematics answers"),tasks.math,[300]],
      [podmienkaChemie(state,tr("Správne v chémii","Correct chemistry answers"),tasks.chemistry<150),tasks.chemistry,[150]],
      [tr("Správne zopakované otázky","Correctly repeated questions"),tasks.repeats,[25]],
      [tr("Opravené chyby","Corrected mistakes"),tasks.fixes,[60]],
      [tr("Série desiatich správnych odpovedí","Runs of ten correct answers"),tasks.runs,[3]]
    ]) {
      const goal=goals.find(n=>n>total) || goals[goals.length-1];
      progress.append(node("p",label+" · "+Math.min(total,goal)+"/"+goal+(total>=goal?" ✓":"")));
    }
    body.append(progress);
  }
  function plots(state,s) {
    const coins=state.priebeh.mince || 0,price=MestoStavba.landPrice(s);
    body.append(node("p",tr("Stavebné povolenia","Building permits")+" · "+MestoStavba.permits(s)+"   ·   "+tr("Príplatok za krok","Extra per step")+" +"+MestoStavba.landBonus(s)));
    for(const land of PARCELY){
      const own=s.land.find(l=>l.id===land.id),title=name(land.meno);
      if(own){
        row(title,lokalizovat(kodRozhrania(state.nastavenia),popisPriebehuParcely(land,s.land,state.nastavenia.jazyk)));continue;
      }
      const ready=MestoStavba.unlocked(s,land);
      const count=s.steps[land.vetva];
      const detail=name(VETVY[land.vetva])+" · "+Math.min(count,land.prah)+"/"+land.prah;
      row(title,podmienkaChemie(state,detail,land.vetva==="stadion" && !ready),action(money(price),purchase("land",land.id,"coins",price),!ready || coins<price),
        action(tr("Povolenie","Permit"),purchase("land",land.id,"permit",0),!ready || !MestoStavba.permits(s)));
    }
  }
  function upgrades(state,s){
    const coins=state.priebeh.mince || 0;
    body.append(node("p",tr("Poukazy na štvrť","District vouchers")+" · "+MestoStavba.vouchers(s)));
    for(const [id,n] of Object.entries({...OBVODY,...NAZVY_PREVADZOK})){
      const next=MestoStavba.upgrade(s,id), district=Object.hasOwn(OBVODY,id);
      if(!next){row(name(n),"L5");continue;}
      const requirement=district?
        tr("Matematika","Math")+" "+Math.min(s.steps.domy,next.steps)+"/"+next.steps+" · "+tr("Továrne","Factories")+" "+Math.min(MestoStavba.factoryCount(s),next.factories)+"/"+next.factories:
        name(VETVY[PREVADZKY[id]])+" "+Math.min(s.steps[PREVADZKY[id]],next.steps)+"/"+next.steps;
      const buttons=[action(money(next.cost),purchase("upgrade",id,"coins",next.cost,next.level),!next.ready || coins<next.cost)];
      if(district)buttons.push(action(tr("Poukaz","Voucher"),purchase("upgrade",id,"voucher",0,next.level),!next.ready || !MestoStavba.vouchers(s)));
      row(name(n)+" · L"+next.level+" → L"+(next.level+1),podmienkaChemie(state,requirement,id==="STD" && !next.ready),...buttons);
    }
  }
  function structures(state,s){
    body.append(action(tr("Hrať minihry","Play minigames"),()=>{dialog.close();document.dispatchEvent(new Event("mesto:mini"));}));
    const city=MestoStavba.view(state.priebeh), coins=state.priebeh.mince || 0;
    row(tr("Domy","Houses"),(1+Math.min(29,s.steps.domy))+"/30 · "+tr("Parky","Parks")+" "+Object.keys(city.parky).length+"/3");
    for(const [id,labels] of Object.entries(NAZVY_PREVADZOK)){
      const n=MestoStavba.progress(s,id), isBuilt=MestoStavba.built(s,id);
      const list=id==="GAR"?CASTI_AUTA:id==="TR"?CASTI_DRAHY:id==="STD"?CASTI_STADIONA:null;
      const status=list?list[n-1]:stavTovarne(id,n);
      const detail=n+"/"+(list?list.length:3)+(status?" · "+name(status):"")+(isBuilt?" · L"+(s.levels[id] || 1):"");
      row(name(labels),podmienkaChemie(state,detail,id==="STD" && n<5));
    }
    const count=s.carUp,cost=MestoStavba.itemPrice(300,1.30,count);
    row(tr("Vylepšenia auta","Car upgrades"),count+"/8 · +"+(12*count)+" km/h",...(count<8?[action(money(cost),purchase("car","car","coins",cost,count),!MestoStavba.built(s,"GAR") || coins<cost)]:[]));
    if(s.steps.stadion>=5){
      row(tr("Futbalový tím","Football team"),tr("Sila tímu","Team strength")+" "+MestoStavba.teamStrength(s)+" · "+tr("Tréningy","Training")+" "+(s.steps.stadion-5));
      s.players.forEach((level,i)=>{
        const price=MestoStavba.itemPrice(150,1.35,level-1);
        row(name(HRACI[i]),"L"+level,...(level<10?[action(money(price),purchase("player",i,"coins",price,level),coins<price)]:[]));
      });
    }
  }
  function showSelectedSubject(container){
    const button=container.querySelector('[aria-pressed="true"]');
    if(!button || !container.clientWidth)return;
    const box=container.getBoundingClientRect(), item=button.getBoundingClientRect();
    if(item.right>box.right)container.scrollLeft+=item.right-box.right;
    else if(item.left<box.left)container.scrollLeft+=item.left-box.left;
  }
  const stripSize=new ResizeObserver(entries=>{
    for(const entry of entries)showSelectedSubject(entry.target);
  });
  for(const strip of document.querySelectorAll("nav.school-strip"))stripSize.observe(strip);
  function subjects(container,active){
    const conf=MestoPredmety.settings(read());
    const code=kodRozhrania(conf);
    const key=JSON.stringify([code,conf.rocnik]);
    if(container.dataset.key!==key){
      container.replaceChildren();
      container.lang=code;
      container.setAttribute("aria-label",hernyText(conf,"Školské predmety","School subjects"));
      for(const id of ["matematika",...MestoPredmety.offered(conf.jazyk,conf.rocnik)]){
        const label=id==="matematika"?hernyText(conf,"Matematika","Mathematics"):hernyText(conf,...MestoPredmety.names[id]);
        const b=action(label,async()=>{
          if(saving)return;
          if(id==="matematika"){if(dialog.open)dialog.close();math();return;}
          if(!document.getElementById("otazka-panel").hidden)document.querySelector('#otazka-panel [data-akcia="mesto"]').click();
          tab="ucenie";subject=id;openDialog();await commit(st=>MestoPredmety.open(st,id));
        });
        b.dataset.predmet=id;
        container.append(b);
      }
      container.dataset.key=key;
    }
    for(const button of container.children){
      button.setAttribute("aria-pressed",String(button.dataset.predmet===active));
    }
    if(active && container.dataset.aktivny!==active)showSelectedSubject(container);
    container.dataset.aktivny=active||"";
  }
  const hints={ucenie:["Pri každom predmete vidíš svoj stupeň precvičovania. Vyber si predmet a stlač Precvičovať.","You can see your level in each subject. Choose a subject and select Practise."],
    vyberOdpoved:["Vyber jednu z ponúknutých odpovedí. Hra ju hneď vyhodnotí.","Choose one of the answers. The game checks it straight away."],
    dveOdpovede:["Označ dve možnosti a potvrď výber. Za jednu správnu získaš polovicu odmeny.","Select two choices and confirm. One correct choice earns half the reward."],
    oprava:["Pozri si správnu odpoveď a vysvetlenie. Potom stlač Ďalšia otázka.","Read the correct answer and its explanation. Then select Next question."],
    pokracovanie:["O chvíľu hra pokračuje sama.","The game will continue on its own in a moment."],
    dalsia:["Keď chceš pokračovať, stlač Ďalšia otázka.","Select Next question when you’re ready to continue."],
    ponukaUrovne:["Stlač Vyskúšať, ak chceš skúsiť ponúknutý stupeň. Ak chceš pokračovať na svojom stupni, stlač Ešte zostať.","Select Try it to try the level on offer. To keep practising at your current level, select Stay here."],
    stavby:["Pozri si získané diely, hraj minihry a vylepšuj auto a tím.","View your parts, play minigames and upgrade the car and team."],
    uzemia:["Podmienky pri každej parcele ukazujú, kedy ju môžeš získať za mince alebo povolenie.","Each plot lists its requirements and price in coins or a permit."],
    urovne:["Pri budove uvidíš potrebné kroky a cenu jej ďalšej úrovne.","Each building shows the steps and price needed for its next level."]};
  function setHelpOpen(open){
    help.hidden=!open;
    info.setAttribute("aria-expanded",String(open));
  }
  info.onclick=()=>{
    setHelpOpen(help.hidden);
    if(compact.matches && dialog.classList.contains("otazka-predmetu")){
      if(help.hidden)revealTask();
      else list.scrollTop=0;
    }
  };
  function openDialog(){
    if(dialog.open)return;
    setHelpOpen(false);
    dialog.showModal();
  }
  function render(){
    clearTimeout(timer);
    const state=read();if(!state)return;
    const mathOpen=!document.getElementById("otazka-panel").hidden;
    const strip=document.getElementById("island-subjects");
    subjects(strip,mathOpen?"matematika":null);
    if(mathOpen)subjects(document.getElementById("math-subjects"),"matematika");
    if(!dialog.open)return;
    dialog.lang=kodRozhrania(state.nastavenia);
    body.lang=dialog.lang;
    if(!state.nastavenia.zvolenyJazyk || state.nastavenia.vek===null){dialog.close();return;}
    document.getElementById("stavba-nazov").textContent=hernyText(state.nastavenia,"Učenie a stavanie mesta","Learning and town building");
    dialog.classList.toggle("panel-ucenia",tab==="ucenie");
    const city=MestoStavba.city(state.priebeh);
    document.getElementById("stavba-mince").textContent=money(state.priebeh.mince || 0);
    const nav=dialog.querySelector("nav");nav.replaceChildren();
    for(const [id,labels] of Object.entries({ucenie:["Učenie","Learn"],stavby:["Stavby","Buildings"],uzemia:["Pozemky","Land"],urovne:["Úrovne","Upgrades"]})){
      const btn=action(hernyText(state.nastavenia,...labels),()=>{tab=id;subject=null;render();});btn.setAttribute("aria-pressed",String(id===tab));nav.append(btn);
    }
    body.replaceChildren();
    const hint=({ucenie:learn,stavby:structures,uzemia:plots,urovne:upgrades})[tab](state,city);
    help.textContent=name(hints[hint || tab]);
    const bar=document.getElementById("stavba-predmety");
    bar.hidden=!(tab==="ucenie" && subject);
    dialog.classList.toggle("otazka-predmetu",!bar.hidden);
    if(!bar.hidden){
      if(bar.dataset.aktivny!==subject)dialog.querySelector(".stavba-list").scrollTop=0;
      subjects(bar,subject);
    }
    else bar.dataset.aktivny="";
    const attempt=body.querySelector(".ucebna-uloha")?.dataset.attempt || "";
    if(attempt!==displayedTask)revealTask();
    displayedTask=attempt;
  }
  function wallet(){
    if(!dialog.open)return;
    const state=read();
    document.getElementById("stavba-mince").textContent=money(state.priebeh.mince || 0);
    const reward=body.querySelector(".pravidlo");
    if(reward && subject){
      const rules=pravidlaOdmenMatematiky(MestoPredmety.stateFor(state.priebeh,subject));
      reward.textContent=textOdmeny(state.priebeh,rules,kodRozhrania(state.nastavenia));
    }
  }
  function show(which){
    tab=which;subject=null;openDialog();render();
  }
  document.getElementById("otvor-stavbu").onclick=()=>show("urovne");
  document.getElementById("otvor-uzemia").onclick=()=>show("uzemia");
  document.getElementById("otvor-ucenie").onclick=()=>show("ucenie");
  dialog.addEventListener("close",()=>{
    if(dialog.open)return;
    displayedTask="";
    clearTimeout(timer);
    document.getElementById("stavba-predmety").dataset.aktivny="";
  });
  return {render,wallet};
}
