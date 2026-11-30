"use strict";

(() => {
  const ostrov = document.getElementById("ostrov");
  const info = document.getElementById("napoveda");
  const uvodnyJazyk = jazykZariadenia();
  let current = {jazyk: uvodnyJazyk === "sk" ? "sk" : "en", jazykRozhrania: uvodnyJazyk, obrazovka: "jazyk", postaveneDomy: ["06"], zbierka: []};
  const kod = () => current.jazykRozhrania || current.jazyk;
  const preklad = text => lokalizovat(kod(), text);
  function buildLandscape() {
    const canvas=ostrov.querySelector("canvas");
    const houseButton=document.querySelector(".dok [data-akcia=moj-dom]");
    const label=document.getElementById("ostrov-popis");
    const picker=document.getElementById("mapa-vyber");
    const select=document.getElementById("mapa-objekt");
    const houseNamesEn=["Bookshop","Sloped-roof tower","Brick tower","Bell tower","Gold-spired tower","My house",
      "Bakery","Corner tower","Domed tower","Glass pyramid","Villa with a pool","Summer kitchen","Butterfly garden",
      "Children’s garden","Apple orchard","Herb garden","Pergola terrace","Garden pond","Villa with a greenhouse",
      "Terraced garden","Shop beneath the balconies","Corner café","Apartment block with loggias","Brick corner building",
      "Town residence","Arcaded house","Shop with a yellow awning","Rooftop garden","Shop in the arcade","Sweet shop under the awning"];
    const namesEn={fontana:"Fountain",bicykel:"Bicycle",stojan:"Bicycle rack","zahony-01-02":"Shared flower bed"};
    function titleFor(id, name) {
      if (/^D\d+$/.test(id)) return preklad(current.jazyk==="sk"?"Susedná veža {n}":"Neighbouring tower {n}").replace("{n}",Number(id.slice(1)));
      return preklad(baseTitle(id,name));
    }
    function baseTitle(id, name) {
      const en = current.jazyk === "en";
      const lang = en ? 1 : 0;
      if (id === "06") return en ? "My house" : "Môj dom";
      if (id === "strom-zapad") return en ? "Western tree" : "Západný strom";
      if (id === "strom-vychod") return en ? "Eastern tree" : "Východný strom";
      if (id === "plaz" || id.startsWith("ozdoba/")) {
        const key = id === "plaz" ? id : id.slice("ozdoba/".length);
        return MestoTovar.items.find(item => item.id === key).name[lang];
      }
      const region = PARCELY.find(p => p.id === id);
      if (region) return region.meno[lang];
      if (Object.hasOwn(NAZVY_PREVADZOK,id)) return NAZVY_PREVADZOK[id][lang];
      return en ? namesEn[id] || houseNamesEn[Number(id)-1] || "Building" : name;
    }
    window.aktivnyOstrov=window.MestoOstrov.create(canvas,(id,name,detail)=>{
      if(current.obrazovka!=="hra")return;
      label.hidden=!id;
      if(!id)return;
      if(["GAR","TR","STD"].includes(id))document.dispatchEvent(new CustomEvent("mesto:mini",{detail:id}));
      if(id==="06"){
        label.hidden=true;
        houseButton.click();
        return;
      }
      const title=titleFor(id,name);
      if(Object.hasOwn(VYROBA_TOVARNI,id)){
        const language=current.jazyk==="en"?1:0;
        const stage=current.mesto?.vzhlad?.stages[id];
        const status=stavTovarne(id,stage);
        label.textContent=[title,detail.level && "L"+detail.level,status && preklad(status[language])].filter(Boolean).join(" · ");
        if(stage===3){
          const sample=document.createElement("canvas");
          sample.width=30;sample.height=20;sample.setAttribute("aria-hidden","true");
          sample.getContext("2d").drawImage(MestoKresba.product(id),0,0,sample.width,sample.height);
          label.prepend(sample);
        }
        return;
      }
      if(id==="plaz" || id.startsWith("ozdoba/")){
        label.textContent=title+" · "+preklad(current.jazyk==="en"?"Shop decoration":"Ozdoba z obchodu");
        return;
      }
      const region=PARCELY.find(p=>p.id===id);
      if(region){
        const status=popisPriebehuParcely(region,current.mesto?.rozvoj?.land || [],current.jazyk);
        label.textContent=status?title+" · "+preklad(status):title;
        return;
      }
      label.textContent=title+(detail.level?" · L"+detail.level:"");
    },"cover");
    let previousOptions = "";
    function refreshPicker() {
      if (current.obrazovka !== "hra") return;
      const objects = window.aktivnyOstrov.selectableObjects();
      const key = JSON.stringify([kod(), objects.map(item => item.id)]);
      if (key === previousOptions) return;
      previousOptions = key;
      const previous = select.value;
      const options = objects.map(({id, name}) => new Option(titleFor(id, name), id));
      options.sort((a,b) => a.text.localeCompare(b.text,kod()));
      select.replaceChildren(...options);
      if (objects.some(item => item.id === previous)) select.value = previous;
      else if (objects.some(item => item.id === "fontana")) select.value = "fontana";
      picker.querySelector('[type="submit"]').disabled = !options.length;
    }
    ostrov.addEventListener("focusin", refreshPicker);
    canvas.addEventListener("mesto:hotovo", refreshPicker);
    canvas.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.repeat || current.obrazovka !== "hra") return;
      event.preventDefault();
      select.focus();
    });
    picker.addEventListener("submit", event => {
      event.preventDefault();
      if (current.obrazovka === "hra") window.aktivnyOstrov.selectObject(select.value);
    });
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape" && !event.defaultPrevented) canvas.focus();
    });
    return refreshPicker;
  }
  function renderTown(ids,fromClock=false) {
    const city=current.mesto||{};
    const allowed=new Set([...ids,...(Array.isArray(city.postaveneObjekty)?city.postaveneObjekty:[])]);
    const level=n=>Number.isInteger(n) && n>=1 && n<=5 ? n : 1;
    const levels=Object.fromEntries(window.MESTO_DATA.main.filter(k=>allowed.has(k)).map(k=>[k,level(city.urovneObjektov?.[k])]));
    const parks={};
    for(const id of ["P1","P2","P3"])if(city.parky?.[id])parks[id]=level(city.parky[id]);
    const sky=MestoCas.here();
    const appearance=city.vzhlad && {...city.vzhlad,items:MestoCas.appearance(city.vzhlad.items,sky.season)};
    const light=sky.night===0?"den":sky.night===1?"noc":"prechod";
    ostrov.dataset.svetlo=sky.phase;
    ostrov.dataset.tema=MestoCas.theme(city.vzhlad?.items,sky.season) || "";
    if(!fromClock)document.getElementById("ostrov-popis").hidden=true;
    window.aktivnyOstrov.compose(levels,light,parks,city.rozvoj,appearance,sky.night).catch(error=>{
      const message=document.getElementById("ulozenie-varovanie");
      message.textContent=error.message;message.hidden=false;
    });
  }
  function camera() {window.aktivnyOstrov.paint();}
  function translate() {
    const key=current.jazyk, lang=kod();

    for (const el of document.querySelectorAll("[data-sk][data-en]")) el.textContent=preklad(el.dataset[key]);
    for (const el of document.querySelectorAll("[data-label-sk]")) el.setAttribute("aria-label",preklad(key==="en"?el.dataset.labelEn:el.dataset.labelSk));
    ostrov.querySelector("canvas").setAttribute("aria-label",preklad(key==="sk"?"Ostrov s námestím":"Town square on the island"));
    const box=ostrov.querySelector("[data-akcia=schranka]");
    box.setAttribute("aria-label",box.textContent);
    for(const el of document.querySelectorAll("#interier,#dom-dialog,#mesto-dialog,#stavba-panel,#rodic-dialog,#otazka-panel"))el.lang=lang;
    document.getElementById("extra-info").setAttribute("aria-label",MestoJazyky[lang].pomoc);
    document.getElementById("stavba-info").setAttribute("aria-label",MestoJazyky[lang].pomoc);
    document.querySelector("#stavba-panel .zavri").setAttribute("aria-label",preklad(key==="sk"?"Zavrieť":"Close"));
  }
  const help = {
    jazyk:["Vyber si jazyk, v ktorom chceš hrať.","Choose the language you would like to play in."],
    vek:["Zadaj svoj vek a skontroluj školský ročník. V každom predmete začínaš na úrovni 1.","Enter your age and check your school grade. Each subject starts at level 1."],
    hra:["Ťukni na Úroveň, vyber si školský predmet a stlač Precvičovať. V matematike za prvých desať správnych bežných odpovedí postavíš nový dom. Každých desať správnych bežných odpovedí ti prinesie bonusovú otázku. Pri chybe ostane počet správnych odpovedí do bonusu rovnaký. Do domu vstúpiš ťuknutím na svoju budovu na mape alebo na tlačidlo Môj dom.","Tap Level, choose a school subject and tap Practise. In mathematics, your first ten correct answers to regular questions build a new house. Every ten correct answers to regular questions earn a bonus question. If you make a mistake, you keep your progress towards the bonus. Tap your house on the map or use the My house button to go inside."],
    otazka:["Vyber odpoveď A, B, C alebo D. Ak máš vybrať dve možnosti, označ ich a potvrď výber. Po chybe si prečítaj vysvetlenie a zvoľ Ďalšia otázka. Správny bonus ti môže priniesť vec do domu.","Choose A, B, C or D. When asked for two choices, select them and confirm. After a mistake, read the explanation and choose Next question. A correct bonus can earn an item for your house."],
    dom:["Vyber si izbu. Uvidíš v nej veci, ktoré si získal za správne bonusové odpovede.","Choose a room to see the items you have earned by answering bonus questions correctly."]
  };
  function showHelp() {
    const screen=current.matematikaOtvorena&&current.obrazovka==="hra"?"otazka":current.obrazovka;
    document.getElementById("pomoc-text").textContent=(help[screen]||help.hra)[current.jazyk==="en"?1:0];
    if (screen === "hra") {
      document.getElementById("pomoc-text").textContent += current.jazyk === "en"
        ? " With the keyboard, Tab to the map and press Enter. Choose an object with the arrow keys, then Tab to Open and confirm."
        : " Klávesom Tab prejdi na mapu a stlač Enter. Šípkami vyber objekt, potom prejdi klávesom Tab na Otvoriť a potvrď.";
    }
    const code=kod();
    const t=MestoJazyky[code], detail=document.getElementById("pomoc-text");
    info.lang=code;
    info.querySelector("h2").textContent=t.pomoc;
    info.querySelector("form button").textContent=t.zavriet;
    if(screen==="jazyk" || screen==="vek") detail.textContent = screen==="jazyk"?t.vyber:t.pokyn;
    if(screen==="hra" && code!==current.jazyk) detail.textContent=preklad("Town help");
    if(screen==="hra")detail.textContent+=" "+preklad(current.jazyk==="sk"
      ?"Ťukni na cestu alebo námestie a postavička tam prejde po cestách. Ťukni na postavičku a zamáva ti. Potiahnutím posunieš mapu."
      :"Tap a road or the square to walk there along the roads. Tap your character to wave. Drag to pan the map.");
    if(screen==="otazka" && code!==current.jazyk)detail.textContent=preklad("Math help");
    if(screen==="dom") detail.textContent=preklad(detail.textContent);
    const ageButton=document.getElementById("zmenit-vek");
    ageButton.textContent=lokalizovat(code,ageButton.dataset[current.jazyk]);
    document.getElementById("zmenit-vek").hidden=!["hra","dom"].includes(current.obrazovka);
    if(!info.open)info.showModal();
  }
  const refreshPicker = buildLandscape();
  translate();renderTown(["06"]);camera();
  document.body.dataset.pohlad="jazyk";
  document.addEventListener("mestecko:stav",e=>{
    const previous=current;current=e.detail;
    const jazykZmeneny=previous.jazyk!==current.jazyk || previous.jazykRozhrania!==current.jazykRozhrania;
    if(jazykZmeneny) { translate(); if(info.open)showHelp(); }
    document.getElementById("pomoc").setAttribute("aria-label",MestoJazyky[kod()].pomoc);
    document.body.dataset.pohlad=current.obrazovka;
    document.body.classList.toggle("math-open",current.matematikaOtvorena);
    ostrov.hidden=current.obrazovka==="dom";
    ostrov.querySelector("canvas").tabIndex = current.obrazovka === "hra" ? 0 : -1;
    document.getElementById("mapa-vyber").hidden = current.obrazovka !== "hra";
    ostrov.setAttribute("inert", "");if(current.obrazovka==="hra")ostrov.removeAttribute("inert");
    if(current.meno)document.getElementById("nazov").textContent=current.meno;
    renderTown(current.postaveneDomy||["06"]);camera();
    if (jazykZmeneny || previous.obrazovka !== current.obrazovka) refreshPicker();
  });
  ostrov.setAttribute("inert","");
  document.getElementById("pomoc").addEventListener("click",showHelp);
  document.getElementById("zmenit-vek").addEventListener("click",()=>info.close());
  document.addEventListener("mesto:cas",()=>{if(current.obrazovka!=="dom")renderTown(current.postaveneDomy||["06"],true);});
  window.addEventListener("resize",camera);
})();
