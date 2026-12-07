"use strict";
function pripravitMestoPanel({read,write,panel,writeCar,canWriteCar}){
  const dialog=document.getElementById("mesto-dialog");
  const body=document.getElementById("extra-body"), helpBox=document.getElementById("extra-help");
  const info=document.getElementById("extra-info"), title=document.getElementById("extra-title");
  let mode="shop",saving=false,lastKey="",focusGame=null,celebration=null;
  let carMarketHost=null,carMarket=null;
  dialog.addEventListener("close",()=>{if(!dialog.open)carMarket?.reset();});
  const tr=(sk,en)=>hernyText(read().nastavenia,sk,en);
  function el(tag,text,cls){const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a;}
  function btn(title,fn,key){const a=el("button",title);a.type="button";a.onclick=fn;if(key)a.dataset.key=key;return a;}
  function coin(n){return pocetMinci(n,kodRozhrania(read().nastavenia));}
  async function save(fn,after){
    if(saving)return;saving=true;
    try{if(await write(fn))after?.();}finally{saving=false;}
  }
  function close(){dialog.close();}
  function setHelpOpen(open){
    helpBox.hidden=!open;
    info.setAttribute("aria-expanded",String(open));
  }
  info.onclick=()=>setHelpOpen(helpBox.hidden);
  function dismiss(){
    const g=MestoMini.active(read()?.priebeh);
    if(mode==="games" && g?.index===3){
      save(s=>MestoMini.finish(s.priebeh,g.id),close);
    } else close();
  }
  document.getElementById("extra-close").onclick=dismiss;
  dialog.addEventListener("cancel",event=>{event.preventDefault();dismiss();});
  function open(which,chosen=null){
    if(!read()?.nastavenia?.vek)return;
    mode=which;focusGame=chosen;lastKey="";
    title.textContent=tr(...titles[mode]);
    setHelpOpen(false);
    if(!dialog.open)dialog.showModal();
    sync();
  }
  const titles={shop:["Obchod","Shop"],city:["Moje mesto","My town"],games:["Minihry","Minigames"]};
  const help={shop:["Kúpené sezónne témy sa striedajú podľa dátumu. Ostatné ozdoby môžeš zapínať a vypínať.","Purchased season themes follow the date. You can turn other decorations on or off."],
    city:["Svetlo sleduje miestny čas. Ročné obdobie určuje dátum a pologuľa. Ak túto tému ešte nemáš, ostrov má pôvodný vzhľad.","The light follows local time. The date and hemisphere determine the season. Until you own its theme, the island keeps its original colours."]};
  function wallet(){
    if(!dialog.open)return;
    const p=read().priebeh,b=dialog.querySelector("[data-balance]");if(b)b.textContent=coin(p.mince || 0);
    for(const a of dialog.querySelectorAll("button[data-cost]"))a.disabled=(p.mince || 0)<Number(a.dataset.cost);
    if(mode==="shop"&&carMarket){
      const st=read(),lang=kodRozhrania(st.nastavenia);
      const access=MestoGarazObchodAuta.view(st);
      const note=dialog.querySelector(".market-garage-build");
      if(note)note.hidden=access.visible;
      carMarketHost.hidden=!access.visible;
      if(access.visible)carMarket.set({lang,shop:access,coins:p.mince??0,
        writeable:canWriteCar(),getStage:id=>MestoGarazUpravy.view(st,id).stupen});
    }
  }
  function shop(body,p){
    const balance=el("output");balance.dataset.balance="";body.append(balance);
    const lang=kodRozhrania(read().nastavenia),auto=MestoSpojenyObchodText(lang);
    const jump=btn(auto[0],()=>{
      const section=dialog.querySelector("#obchod-auto");
      section?.focus({preventScroll:true});section?.scrollIntoView({block:"start"});
    },"obchod-auto");
    jump.className="market-auto-jump";body.append(jump);
    const time=MestoCas.here();
    for(const [i,group] of MestoTovar.groups.entries()){
      const heading=el("h3",group[0]==="Auto"?auto[0]:tr(...group.slice(0,2)));
      const isCars=group[0]==="Auto";
      if(isCars){
        heading.id="obchod-auto";heading.tabIndex=-1;body.append(heading);
        if(!carMarketHost){
          carMarketHost=el("div",undefined,"market-garage-cars");
          carMarket=MestoGarazShopUI.mount(carMarketHost,{onClaim:writeCar});
        }
        // Keep the catalogue and its guarded quote alive through ordinary wallet refreshes.
        body.append(el("h4",auto[1],"market-cars-title"),el("p",auto[2],"market-garage-build"),carMarketHost);
        continue;
      }else body.append(heading);
      const grid=el("div",undefined,"market-grid");body.append(grid);
      for(const item of MestoTovar.items.filter(o=>o.group===i)){
        const card=el("article"),c=el("canvas");c.width=120;c.height=82;c.setAttribute("aria-hidden","true");
        MestoKresba.load().then(()=>MestoKresba.preview(c.getContext("2d"),item,{moonlight:time.night>=.5,season:MestoCas.theme(p.ozdoby,time.season)})).catch(()=>{c.hidden=true;});
        const owned=Object.hasOwn(p.ozdoby || {},item.id),on=p.ozdoby?.[item.id];
        if(owned && MestoTovar.seasons.includes(item.id)){
          card.append(c,el("h4",tr(...item.name)),el("small",tr("Kúpené","Owned")),el("strong",item.id===time.season?tr("Práve v meste","In town now"):tr("Aktivuje sa v sezóne","Active in season")));
          grid.append(card);continue;
        }
        const a=btn(owned?(on?tr("Vypnúť","Turn off"):tr("Zapnúť","Turn on")):tr("Kúpiť","Buy"),()=>save(st=>MestoObchod.change(st.priebeh,item.id,owned?!on:"buy"), owned?undefined:()=>MestoPocet.nakup(item.id)),item.id);
        if(owned)a.setAttribute("aria-pressed",String(on));else a.dataset.cost=item.price;
        a.setAttribute("aria-label",a.textContent+" · "+tr(...item.name));card.append(c,el("h4",tr(...item.name)),el("small",owned?tr("Kúpené","Owned"):coin(item.price)),a);
        if(item.id==="lanovka")card.append(el("small",tr("Na mape vľavo hore, nad pretekárskym okruhom.","Upper left on the map, above the racetrack.")));
        grid.append(card);
      }
    }
    wallet();
  }
  function city(body,p){
    const form=el("form"),label=el("label",tr("Názov mesta","Town name")),input=el("input");
    input.maxLength=40;input.value=p.mesto?.meno || "";input.placeholder=tr("Mestečko vedomostí","Know-It Town");input.dataset.key="meno";
    const apply=el("button",tr("Uložiť názov","Save name"));form.onsubmit=e=>{e.preventDefault();save(st=>MestoObchod.town(st.priebeh,"meno",input.value));};
    label.append(input);form.append(label,apply);body.append(form,el("h3",tr("Farba domov","House colour")));
    const palette=el("div",undefined,"palette"),names=["Sand","Rose","Gold","Green","Mint","Blue","Violet","Grey"].map((en,i)=>tr(["Piesková","Ružová","Zlatá","Zelená","Mätová","Modrá","Fialová","Sivá"][i],en));
    MestoTovar.colors.forEach((color,i)=>{
      const a=btn("",()=>save(st=>MestoObchod.town(st.priebeh,"farba",color)),color);a.style.background=color;
      a.setAttribute("aria-label",names[i]);a.title=names[i];a.setAttribute("aria-pressed",String(p.mesto?.farba===color));palette.append(a);
    });
    body.append(palette,btn(tr("Pôvodné farby","Original colours"),()=>save(st=>MestoObchod.town(st.priebeh,"farba",null)),"povodne"),el("h3",tr("Pohľad na ostrov","Island view")));
    const status=el("p");status.dataset.obloha="";body.append(status);
    updateSky(body);
  }
  function updateSky(container){
    const node=container.querySelector("[data-obloha]");if(!node)return;
    const sky=MestoCas.here();
    const source=sky.place?sky.place.name:tr("podľa zariadenia","from device settings");
    node.textContent=tr(...MestoCas.labels[sky.phase])+" · "+source;
  }
  function scene(body,kind,city,p,result){
    const c=el("canvas");c.width=480;c.height=144;c.className="game-banner";c.setAttribute("aria-hidden","true");body.append(c);
    const m=p.ozdoby || {},g=c.getContext("2d");
    MestoKresba.load().then(()=>{
      const pitch=kind==="zapas";const grad=g.createLinearGradient(0,0,0,144);grad.addColorStop(0,pitch?"#b3ceaf":"#e3d3ab");grad.addColorStop(1,pitch?"#6e986b":"#bba887");g.fillStyle=grad;g.fillRect(0,0,480,144);
      if(pitch){
        g.strokeStyle="#ecedcd";g.lineWidth=2;g.strokeRect(13,15,454,113);g.beginPath();g.arc(240,72,28,0,2*Math.PI);g.stroke();g.fillRect(239,15,1,113);
        MestoKresba.sprite(g,15,230,127,50,m);if(m.maskot)MestoKresba.sprite(g,14,78,125,49,m);
        if(result && celebration===p.minihra?.id && m.ohnostroj)MestoKresba.bursts(g,287,40,.43);
      }else{
        g.fillStyle="#a28f77";g.fillRect(0,107,480,4);
        MestoKresba.exhibit(g,245,114,200,Math.min(10,city.steps.auto));
      }
    });
    if(kind==="vystava"){const n=Math.min(10,city.steps.auto);body.append(el("p",tr("Diely auta","Car parts")+" · "+n+"/10 · "+CASTI_AUTA.slice(0,n).map(a=>tr(...a)).join(", ")));}
    if(kind==="zapas")body.append(el("p",tr("Tvoj tím","Your team")+" "+MestoStavba.teamStrength(city)+" · "+tr("Sila súpera","Opponent strength")+" 7"));
  }
  function games(body,st){
    const p=st.priebeh,g=MestoMini.active(p),city=MestoStavba.city(p);
    const code=kodRozhrania(st.nastavenia), grade=MestoPredmety.settings(st).rocnik;
    const instruction=(sk,en)=>citanieSpolocneJa(tr(sk,en),code,grade);
    if(!g){
      const cupRow=el("section",undefined,"stavba-riadok"),cup=btn(K7Text.t("cupTitle",{},code),openCup,"preteky3d");
      cup.disabled=!K8Pohar.canEnter(st);
      cupRow.append(el("strong",K7Text.t("cupTitle",{},code)),el("small",K7Text.t(cup.disabled?"track-locked":"cupRules",{},code)),cup);
      body.append(cupRow);
      const entries=Object.entries(MestoMini.kinds).sort(([a],[b])=>Number(b===focusGame)-Number(a===focusGame));
      for(const [id,k] of entries){
        const n=city.steps[k.branch],a=btn(tr("Hrať","Play"),()=>save(s=>MestoMini.start(s,id)),id);
        a.setAttribute("aria-label",a.textContent+" · "+tr(...k.name));
        a.disabled=n<k.need;const row=el("section",undefined,"stavba-riadok");
        row.append(el("strong",tr(...k.name)),el("small",tr("Stavebné kroky","Building steps")+" "+Math.min(n,k.need)+"/"+k.need),a);body.append(row);
      }
      return instruction("Stavebnými krokmi odomykáš minihry. Pri každej vidíš svoj postup. Vyber si dostupnú hru a stlač Hrať. Čakajú ťa tri otázky.",
        "Building steps unlock minigames. You can see your progress next to each one. Choose an unlocked game and select Play. Each game has three questions.");
    }
    const context=el("div",undefined,"minihra-scena");
    const play=el("div",undefined,"minihra-uloha");
    body.append(context,play);
    const k=MestoMini.kinds[g.kind];
    
    scene(context,g.kind,city,p,g.index===3);
    if(g.index){
      const notice=el("p",instruction("Správne!","Correct!"));
      if(!g.lastGood){
        const correction=g.correction;
        const nativeHistory=g.school==="slovencina" && correction &&
          (Object.hasOwn(jazykovyStlpec,correction.lang) || MestoRodnyJazyk.active(g.school,st.nastavenia));
        const switched=correction && correction.lang!==(nativeHistory ? kodRozhrania(st.nastavenia) : st.nastavenia.jazyk);
        let label=g.lastKind==="chyba"?instruction("Slovo s chybou","Word with the mistake"):g.lastRequired===2?instruction("Správne odpovede","Correct answers"):instruction("Správna odpoveď","Correct answer");
        if(switched && nativeHistory){
          label+=" ("+MestoJazyky[correction.lang].meno+")";
        }else if(switched && correction.translated==null && g.lastKind!=="chyba"){
          label=correction.lang==="sk"?tr("Odpoveď v slovenčine","Answer in Slovak"):tr("Odpoveď v angličtine","Answer in English");
        }
        if(g.lastPartial)label=instruction("Jedna z dvoch správne","One of two correct")+" · +"+coin(g.lastQuestionCoins)+" · "+label;
        const hasTranslation=switched && !nativeHistory && correction.translated!=null;
        const sourceLanguage=hasTranslation ? st.nastavenia.jazyk : (correction?.lang || st.nastavenia.jazyk);
        const previousId=correction?.questionId || g.questions[g.index-1]?.idOtazky;
        const code=sourceLanguage==="en" && MestoPrekladUloh.common(previousId)?kodRozhrania(st.nastavenia):sourceLanguage;
        const answer=el("span",MestoPrekladUloh.answers(previousId,hasTranslation ? correction.translated : g.lastAnswer,code,grade));
        answer.lang=code;
        notice.replaceChildren(label+" · ",answer);
      }
      notice.setAttribute("role","status");context.append(notice);
    }
    if(g.index===3){
      play.append(el("h3",g.won?instruction("Výhra!","You won!"):instruction("Skús to znova","Try again")),el("p",g.score.toLocaleString(kodRozhrania(st.nastavenia))+"/3 · +"+coin(g.coins)),btn(instruction("Späť na minihry","Back to minigames"),()=>save(s=>MestoMini.finish(s.priebeh,g.id)),"finish"));
      if(g.coinLimit)play.append(el("p",(kodRozhrania(st.nastavenia)===st.nastavenia.jazyk
        ? tr("Odmenu obmedzil denný limit ","The reward was limited by the daily cap of ")+coin(g.coinLimit)+"."
        : tr("Denný limit odmeny","Daily reward cap")+" · "+coin(g.coinLimit))));
      return instruction("Pri skóre vidíš počet správnych odpovedí z troch a získané mince. Za správnu odpoveď môžeš získať až 5 mincí a za každú z prvých piatich výhier dňa až 15 navyše. Stlač Späť na minihry a vyber si ďalšiu hru.",
        "Your score shows how many of the three questions you got right. Next to it are the coins you earned. You can earn up to 5 coins per correct answer and up to 15 extra for each of your first five wins of the day. Select Back to minigames to choose another game.");
    }
    const q=MestoMini.question(st);
    const goal=MestoMini.wins(g.kind,2,city)
      ? instruction("Na výhru potrebuješ aspoň 2 body z 3.","Score at least 2 out of 3 points to win.")
      : instruction("Na výhru potrebuješ všetky 3 správne odpovede.","Answer all 3 questions correctly to win.");
    const goalText=el("p",goal,"minihra-ciel");context.append(goalText);
    const question=el("h4",MestoPrekladUloh.display(q.task.idOtazky,q.prompt,code,grade));
    question.lang=q.sourceLang || (MestoPrekladUloh.common(q.task.idOtazky)?code:st.nastavenia.jazyk);
    play.append(el("small",(g.index+1)+"/3"),question);
    const answer=value=>save(s=>MestoMini.answer(s,g.id,g.index,q.task.idOtazky,value,miestnyDatum(),st.nastavenia.jazyk),()=>{
      const next=read().priebeh.minihra;
      if(next?.id!==g.id)return;
      MestoPocet.otazka(q.school, Boolean(next.lastGood));
      document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:next.won?"vyhra":(next.lastGood || next.lastPartial)?"spravne":"chyba"}));
      if(next.won && next.kind==="zapas" && read().priebeh.ozdoby?.ohnostroj){
        celebration=g.id;lastKey="";sync();document.dispatchEvent(new Event("mesto:ohnostroj"));
      }
    });
    const choices=el("div");
    play.append(choices);
    MestoOdpovede.render(choices,q,st.nastavenia.jazyk,g.id+"/"+g.index,answer,code,grade);
    return tr(...MestoPredmety.names[q.school])+" · "+(q.kind==="chyba" ? instruction("Ťukni na slovo s chybou.","Tap the word with the mistake.")
      : q.kind==="poskladaj" ? instruction("Ťukaj na slová v správnom poradí.","Tap the words in the correct order.")
      : q.kind==="slabiky" ? instruction("Ťukni medzi písmená a rozdeľ slovo.","Tap between the letters to split the word.")
      : q.required===2 ? instruction("Vyber dve odpovede a potvrď výber.","Choose two answers and confirm your selection.")
      : instruction("Vyber jednu odpoveď.","Choose one answer."))+" "+goal;
  }
  function sync(){
    if(!dialog.open && panel.mode!=="mini")return;
    const st=read();if(!st?.nastavenia.vek){close();return;}
    const p=st.priebeh,buildings=p.vystavba;
    if(mode==="games" && MestoMini.active(p)){
      if(dialog.open)dialog.close();
      panel.show("mini",()=>{
        const g=MestoMini.active(read()?.priebeh);
        if(g?.index===3)save(s=>MestoMini.finish(s.priebeh,g.id));
      });
    }else if(panel.mode==="mini"){
      panel.hide();if(!dialog.open)dialog.showModal();
    }
    const gameStats=mode==="games" && buildings
      ? [buildings.steps,buildings.players,buildings.levels?.STD] : null;
    const sky=mode==="shop"?MestoCas.here():null;
    const key=JSON.stringify([mode,st.nastavenia,p.mesto,p.ozdoby,p.minihra,gameStats,sky?.season,sky?sky.night>=.5:null]);
    if(key===lastKey){wallet();return;}lastKey=key;
    if(panel.mode==="mini"){
      const host=document.getElementById("mini-uloha"),g=p.minihra;host.replaceChildren();
      const guidance=games(host,st);
      panel.describe(tr(...MestoMini.kinds[g.kind].name)+" · "+g.score+"/3",guidance);
      return;
    }
    const scroll=dialog.scrollTop,focused=document.activeElement?.dataset.key;
    title.textContent=tr(...titles[mode]);
    body.replaceChildren();
    dialog.classList.toggle("aktivna-minihra",mode==="games" && Boolean(MestoMini.active(p)));
    if(mode==="games"){
      helpBox.textContent=games(body,st);
    }else{
      helpBox.textContent=tr(...help[mode]);
      if(mode==="shop")shop(body,p);else city(body,p);
    }
    if(focused)[...dialog.querySelectorAll("[data-key]")].find(a=>a.dataset.key===focused)?.focus({preventScroll:true});dialog.scrollTop=scroll;
  }
  document.getElementById("otvor-obchod").onclick=()=>open("shop");
  function openCup(){
    if(!K8Pohar.canEnter(read())){open("games");return;}
    location.assign("../preteky/index.html");
  }
  document.addEventListener("mesto:mini",e=>{
    if(e.detail==="TR"){openCup();return;}
    open("games",({GAR:"vystava",STD:"zapas"})[e.detail]);
  });
  document.addEventListener("mesto:cas",()=>{
    updateSky(document.getElementById("stavba-obsah"));
    if(dialog.open && mode==="shop")sync();
  });
  return {sync,wallet,city};
}
