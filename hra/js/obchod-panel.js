"use strict";
function pripravitMestoPanel({read,write,writeTown,panel,writeCar,canWriteCar,openTown}){
  const dialog=document.getElementById("mesto-dialog");
  const body=document.getElementById("extra-body"), helpBox=document.getElementById("extra-help");
  const info=document.getElementById("extra-info"), title=document.getElementById("extra-title");
  let mode="shop",saving=false,lastKey="",focusGame=null;
  let carMarketHost=null,carMarket=null;
  let category="town",townPanel="",nameDraft,colorDraft,townFeedback="",townWallet=null;
  const shopText=()=>MestoObchodText.get(kodRozhrania(read().nastavenia));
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
    if(which==="shop"){category="town";townPanel="";nameDraft=colorDraft=undefined;townFeedback="";}
    title.textContent=mode==="shop"?shopText().shop:tr(...titles[mode]);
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
    townWallet?.(p);
    if(mode==="shop"&&category==="cars"&&carMarket){
      const st=read(),lang=kodRozhrania(st.nastavenia);
      const access=MestoGarazObchodAuta.view(st);
      const note=dialog.querySelector(".market-garage-build");
      if(note)note.hidden=access.visible;
      carMarketHost.hidden=!access.visible;
      if(access.visible)carMarket.set({lang,shop:access,coins:p.mince??0,
        writeable:canWriteCar(),getStage:id=>MestoGarazUpravy.view(st,id).stupen});
    }
  }
  function canvas(cls=""){
    const c=el("canvas",undefined,cls);c.width=120;c.height=82;c.setAttribute("aria-hidden","true");return c;
  }
  function stockPreview(c,item,time,p){
    return MestoKresba.load().then(()=>MestoKresba.preview(c.getContext("2d"),item,{
      moonlight:time.night>=.5,season:MestoCas.theme(p.ozdoby,time.season)
    })).catch(()=>{c.hidden=true;});
  }
  function stock(host,p,groups){
    const time=MestoCas.here();
    for(const i of groups){
      const group=MestoTovar.groups[i];
      if(groups.length>1)host.append(el("h3",tr(...group.slice(0,2))));
      const grid=el("div",undefined,"market-grid");host.append(grid);
      for(const item of MestoTovar.items.filter(o=>o.group===i).sort((a,b)=>a.price-b.price)){
        const card=el("article"),c=canvas();
        stockPreview(c,item,time,p);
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
  }
  function cars(host){
    const lang=kodRozhrania(read().nastavenia),auto=MestoSpojenyObchodText(lang);
    if(!carMarketHost){
      carMarketHost=el("div",undefined,"market-garage-cars");
      carMarket=MestoGarazShopUI.mount(carMarketHost,{onClaim:writeCar});
    }
    host.append(el("h3",auto[1],"market-cars-title"),el("p",auto[2],"market-garage-build"),carMarketHost);
  }
  function categoryArt(a,key,p,time){
    if(key==="cars"){
      const img=el("img");img.alt="";img.width=240;img.height=120;
      img.src="garaz-l1/katalog-aut/roadster.jpg";a.prepend(img);return;
    }
    const c=canvas();a.prepend(c);
    if(key==="character"){stockPreview(c,{id:"ciapka",sprite:12},time,p);return;}
    const id=key==="town"?"06":"STD";
    MestoOstrov.sitePicture(id).then(icon=>{
      if(icon)c.getContext("2d").drawImage(icon,0,0,c.width,c.height);
      else c.hidden=true;
    }).catch(()=>{c.hidden=true;});
  }
  function shop(host,p){
    const w=shopText(),balance=el("output",undefined,"market-balance");balance.dataset.balance="";
    balance.setAttribute("aria-label",w.balance);host.append(balance);
    const nav=el("nav",undefined,"market-categories");
    nav.setAttribute("aria-label",w.categories);
    const time=MestoCas.here();
    for(const key of ["town","cars","character","stadium"]){
      const a=btn(undefined,()=>{
        if(category===key)return;
        if(category==="cars")carMarket?.reset();
        category=key;lastKey="";sync();
      },"shop-"+key);
      a.dataset.shopCategory=key;a.setAttribute("aria-pressed",String(category===key));
      a.append(el("span",w[key]));categoryArt(a,key,p,time);nav.append(a);
    }
    host.append(nav);
    const section=el("section",undefined,"market-section");section.dataset.shopSection=category;host.append(section);
    if(category==="town"){
      townEditor(section,p);
      const buildings=btn(w.buildings,()=>{close();openTown();},"shop-buildings");
      buildings.dataset.shopBuildings="";
      stock(section,p,[0,3]);section.append(buildings);
    }else if(category==="cars"){
      cars(section);
    }else if(category==="character"){
      stock(section,p,[1]);
    }else{
      const card=el("article",undefined,"market-stadium");
      const c=canvas();c.width=240;c.height=115;
      MestoOstrov.sitePicture("STD").then(icon=>{
        if(icon)c.getContext("2d").drawImage(icon,0,0,c.width,c.height);
        else c.hidden=true;
      }).catch(()=>{c.hidden=true;});
      const status=el("p");status.setAttribute("role","status");status.hidden=true;
      const enter=btn(w.stadiumOpen,()=>{
        const opened=globalThis.MestoFutbalVstup?.open(read());
        status.hidden=Boolean(opened);status.textContent=opened?"":w.unavailable;
      },"shop-stadium-open");
      enter.className="hlavne";enter.dataset.shopStadiumOpen="";
      card.append(c,el("p",w.stadiumHint),enter,status);section.append(card);
    }
    wallet();
  }
  async function commitTown(field,rawValue){
    if(saving)return;
    const before=read(),locale=kodRozhrania(before.nastavenia),words=MestoObchodText.get(locale);
    const quote=MestoObchod.quoteTown(before.priebeh,field,rawValue,words.defaultName);
    if(!quote || (before.priebeh.mince??0)<quote.cost)return;
    saving=true;townFeedback="";wallet();
    try{
      const saved=await writeTown(st=>{
        if(kodRozhrania(st.nastavenia)!==locale)return null;
        return MestoObchod.town(st.priebeh,field,rawValue,words.defaultName);
      });
      if(saved){
        if(field==="meno")nameDraft=undefined;else colorDraft=undefined;
      }
      townFeedback=saved?"saved":"notSaved";
    }catch(error){
      console.error(error);townFeedback="notSaved";
    }finally{
      saving=false;
      if(dialog.open && mode==="shop" && category==="town"){
        const focused=document.activeElement?.dataset.key;
        lastKey="";sync();
        if(focused==="town-name-submit" || focused==="town-color-submit"){
          const target=dialog.querySelector(focused==="town-name-submit"?"[data-town-name]":"[data-town-color][aria-pressed=true]");
          if(document.activeElement===document.body)target?.focus({preventScroll:true});
        }
      }
    }
  }
  function townEditor(host,p){
    const w=shopText(),lang=kodRozhrania(read().nastavenia),colors=MestoObchodText.colors(lang);
    const actionsBar=el("div",undefined,"market-town-items");
    host.append(actionsBar);
    const card=el("div",undefined,"market-town-editor");
    card.id="shop-town-editor";
    const form=el("form"),label=el("label",w.name),input=el("input");
    input.maxLength=40;input.value=nameDraft??p.mesto?.meno??"";input.placeholder=w.defaultName;
    input.dataset.key="town-name";input.dataset.townName="";label.append(input);
    const apply=el("button");apply.dataset.key="town-name-submit";apply.dataset.townNameSubmit="";
    const reset=btn(w.original,()=>{nameDraft="";input.value="";townFeedback="";wallet();input.focus();},"town-name-reset");
    reset.dataset.townNameReset="";
    const actions=el("div",undefined,"market-town-actions");actions.append(apply,reset);form.append(label,actions);
    form.onsubmit=e=>{e.preventDefault();commitTown("meno",input.value);};
    input.oninput=()=>{nameDraft=input.value;townFeedback="";wallet();};
    const palette=el("div",undefined,"palette"),heading=el("h3",w.colour);
    palette.setAttribute("role","group");palette.setAttribute("aria-label",w.colour);
    const preview=canvas("market-town-preview");preview.width=240;preview.height=114;
    preview.removeAttribute("aria-hidden");preview.setAttribute("role","img");preview.dataset.townPreview="";
    const colorApply=btn(undefined,()=>commitTown("farba",currentColor()),"town-color-submit");colorApply.dataset.townColorSubmit="";
    const status=el("p",undefined,"market-town-status");status.setAttribute("role","status");
    function currentColor(){return colorDraft===undefined?(read().priebeh.mesto?.farba??null):colorDraft;}
    let previewId=0;
    function drawColour(){
      const value=currentColor(),serial=++previewId,name=colors[MestoTovar.colors.indexOf(value)]??w.original;
      preview.setAttribute("aria-label",w.preview+" · "+name);
      preview.dataset.selectedColor=value??"original";
      MestoKresba.housePreview(preview.getContext("2d"),value,p.ozdoby?.strechy,()=>serial===previewId)
        .catch(()=>{preview.hidden=true;});
    }
    function swatch(value,name){
      const code=value??"original";
      const a=btn(value?"":name,()=>{colorDraft=value;townFeedback="";drawColour();wallet();},"town-color-"+code);
      a.dataset.townColor=code;a.setAttribute("aria-label",name);a.title=name;
      if(value)a.style.background=value;
      else a.className="market-original";
      palette.append(a);
    }
    MestoTovar.colors.forEach((value,i)=>swatch(value,colors[i]));swatch(null,w.original);
    const colours=el("div",undefined,"market-town-colours");
    colours.append(heading,preview,palette,colorApply);
    card.append(el("p",w.price,"market-price-note"),form,colours,status);
    host.append(card);
    function showEditor(){
      card.hidden=!townPanel;
      form.hidden=townPanel!=="name";
      colours.hidden=townPanel!=="colour";
      for(const a of actionsBar.children)a.setAttribute("aria-expanded",String(a.dataset.townEditorOpen===townPanel));
      if(townPanel==="colour")drawColour();
    }
    const icons={
      name:"M4 5h16v10H4z M8 9h8 M8 12h5 M10 15v5 M14 15v5",
      colour:"M6 4h12v8H6z M6 8H3v7h9v2 M10 17h4v4h-4z"
    };
    for(const [key,label] of [["name",w.name],["colour",w.colour]]){
      const a=btn(undefined,()=>{
        if(saving)return;
        townPanel=townPanel===key?"":key;
        townFeedback="";showEditor();wallet();
      },"town-open-"+key);
      a.dataset.townEditorOpen=key;
      a.setAttribute("aria-controls",card.id);
      const ns="http://www.w3.org/2000/svg",art=document.createElementNS(ns,"svg"),shape=document.createElementNS(ns,"path");
      art.setAttribute("viewBox","0 0 24 24");art.setAttribute("class","market-town-icon");
      art.setAttribute("aria-hidden","true");shape.setAttribute("d",icons[key]);art.append(shape);
      a.append(art,el("span",label),el("small",coin(MestoObchod.townPrice)));
      actionsBar.append(a);
    }
    showEditor();
    const updateButton=(button,label,quote,coins)=>{
      button.textContent=label+(quote?" · "+(quote.cost?coin(quote.cost):w.free):"");
      button.disabled=saving||!quote||coins<quote.cost;
    };
    townWallet=latest=>{
      const coins=latest.mince??0;
      const nameQuote=MestoObchod.quoteTown(latest,"meno",input.value,w.defaultName);
      const colorQuote=MestoObchod.quoteTown(latest,"farba",currentColor(),w.defaultName);
      updateButton(apply,w.saveName,nameQuote,coins);
      updateButton(colorApply,w.applyColour,colorQuote,coins);
      reset.disabled=saving||!input.value;input.disabled=saving;
      for(const a of palette.children){
        a.disabled=saving;
        a.setAttribute("aria-pressed",String(a.dataset.townColor===(currentColor()??"original")));
      }
      status.textContent=townFeedback?w[townFeedback]:"";
    };
  }
  function city(host){
    const status=el("p");status.dataset.obloha="";host.append(status);
    host.append(btn(shopText().townShop,()=>{
      document.getElementById("stavba-panel").close();open("shop");
    },"town-shop"));
    updateSky(host);
  }
  function updateSky(container){
    const node=container.querySelector("[data-obloha]");if(!node)return;
    const sky=MestoCas.here();
    const source=sky.place?sky.place.name:tr("podľa zariadenia","from device settings");
    node.textContent=tr(...MestoCas.labels[sky.phase])+" · "+source;
  }
  function scene(body,city){
    const c=el("canvas");c.width=480;c.height=144;c.className="game-banner";c.setAttribute("aria-hidden","true");body.append(c);
    const g=c.getContext("2d");
    MestoKresba.load().then(()=>{
      const grad=g.createLinearGradient(0,0,0,144);grad.addColorStop(0,"#e3d3ab");grad.addColorStop(1,"#bba887");g.fillStyle=grad;g.fillRect(0,0,480,144);
      g.fillStyle="#a28f77";g.fillRect(0,107,480,4);
      MestoKresba.exhibit(g,245,114,200,Math.min(10,city.steps.auto));
    });
    const n=Math.min(10,city.steps.auto);body.append(el("p",tr("Diely auta","Car parts")+" · "+n+"/10 · "+CASTI_AUTA.slice(0,n).map(a=>tr(...a)).join(", ")));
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
    
    scene(context,city);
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
    if(!q){
      const message=instruction("Táto otázka už nie je v ponuke. Začni novú výstavu.","This question is no longer available. Start a new show.");
      play.append(el("p",message),btn(instruction("Späť na minihry","Back to minigames"),()=>save(s=>MestoMini.closeStale(s,g.id)),"finish"));
      return message;
    }
    const goal=MestoMini.wins(g.kind,2)
      ? instruction("Na výhru potrebuješ aspoň 2 body z 3.","Score at least 2 out of 3 points to win.")
      : instruction("Na výhru potrebuješ všetky 3 správne odpovede.","Answer all 3 questions correctly to win.");
    const goalText=el("p",goal,"minihra-ciel");context.append(goalText);
    const question=el("h4",MestoPrekladUloh.display(q.task.idOtazky,q.prompt,code,grade));
    question.lang=q.sourceLang || (MestoPrekladUloh.common(q.task.idOtazky)?code:st.nastavenia.jazyk);
    play.append(el("small",(g.index+1)+"/3"),question);
    const answer=value=>save(s=>MestoMini.answer(s,g.id,g.index,q.task.idOtazky,value,miestnyDatum(),st.nastavenia.jazyk),()=>{
      const next=MestoMini.active(read().priebeh);
      if(next?.id!==g.id)return;
      MestoPocet.otazka(q.school, Boolean(next.lastGood));
      document.dispatchEvent(new CustomEvent("mesto:zvuk",{detail:next.won?"vyhra":(next.lastGood || next.lastPartial)?"spravne":"chyba"}));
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
      ? [buildings.steps] : null;
    const sky=mode==="shop"?MestoCas.here():null;
    const key=JSON.stringify([mode,category,st.nastavenia,p.mesto,p.ozdoby,MestoMini.active(p),gameStats,sky?.season,sky?sky.night>=.5:null]);
    if(key===lastKey){wallet();return;}lastKey=key;
    if(panel.mode==="mini"){
      const host=document.getElementById("mini-uloha"),g=MestoMini.active(p);
      if(!g)return;
      host.replaceChildren();
      const guidance=games(host,st);
      panel.describe(tr(...MestoMini.kinds[g.kind].name)+" · "+g.score+"/3",guidance);
      return;
    }
    const scroll=dialog.scrollTop,focused=document.activeElement?.dataset.key;
    title.textContent=mode==="shop"?shopText().shop:tr(...titles[mode]);
    townWallet=null;body.replaceChildren();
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
    if(e.detail==="STD"){globalThis.MestoFutbalVstup?.open(read());return;}
    open("games",e.detail==="GAR"?"vystava":undefined);
  });
  document.addEventListener("mesto:cas",()=>{
    updateSky(document.getElementById("stavba-obsah"));
    if(dialog.open && mode==="shop")sync();
  });
  return {sync,wallet,city};
}
