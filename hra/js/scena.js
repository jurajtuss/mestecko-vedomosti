"use strict";

(() => {
  const ostrov = document.getElementById("ostrov");
  const info = document.getElementById("napoveda");
  let current = {jazyk: "sk", obrazovka: "jazyk", postaveneDomy: ["06"], zbierka: []};
  function buildLandscape() {
    const canvas=ostrov.querySelector("canvas");
    const button=ostrov.querySelector("[data-akcia=schranka]");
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
      if (/^D\d+$/.test(id)) return (en ? "Neighbouring tower " : "Susedná veža ") + Number(id.slice(1));
      return en ? namesEn[id] || houseNamesEn[Number(id)-1] || "Building" : name;
    }
    window.aktivnyOstrov=window.MestoOstrov.create(canvas,(id,name,detail)=>{
      if(current.obrazovka!=="hra")return;
      label.hidden=!id;
      if(!id)return;
      if(["GAR","TR","STD"].includes(id))document.dispatchEvent(new CustomEvent("mesto:mini",{detail:id}));
      if(detail.mailbox){label.hidden=true;button.click();return;}
      const title=titleFor(id,name);
      if(id==="06"){
        label.textContent=detail.level ? title+" · L"+detail.level : title;
        return;
      }
      if(Object.hasOwn(VYROBA_TOVARNI,id)){
        const language=current.jazyk==="en"?1:0;
        const stage=current.mesto?.vzhlad?.stages[id];
        const status=stavTovarne(id,stage);
        label.textContent=[title,detail.level && "L"+detail.level,status?.[language]].filter(Boolean).join(" · ");
        if(stage===3){
          const sample=document.createElement("canvas");
          sample.width=30;sample.height=20;sample.setAttribute("aria-hidden","true");
          sample.getContext("2d").drawImage(MestoKresba.product(id),0,0,sample.width,sample.height);
          label.prepend(sample);
        }
        return;
      }
      if(id==="plaz" || id.startsWith("ozdoba/")){
        label.textContent=title+" · "+(current.jazyk==="en"?"Shop decoration":"Ozdoba z obchodu");
        return;
      }
      const region=PARCELY.find(p=>p.id===id);
      if(region){
        const status=popisPriebehuParcely(region,current.mesto?.rozvoj?.land || [],current.jazyk);
        label.textContent=status?title+" · "+status:title;
        return;
      }
      label.textContent=title+(detail.level?" · L"+detail.level:"");
    },"cover");
    let previousOptions = "";
    function refreshPicker() {
      if (current.obrazovka !== "hra") return;
      const objects = window.aktivnyOstrov.selectableObjects();
      const key = JSON.stringify([current.jazyk, objects.map(item => item.id)]);
      if (key === previousOptions) return;
      previousOptions = key;
      const previous = select.value;
      const options = objects.map(({id, name}) => new Option(titleFor(id, name), id));
      options.sort((a,b) => a.text.localeCompare(b.text,current.jazyk));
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
  function translate(lang) {
    const key=lang==="en"?"en":"sk";
    document.querySelectorAll("[data-sk][data-en]").forEach(el=>{el.textContent=el.dataset[key];});
    document.querySelectorAll("[data-label-sk]").forEach(el=>{el.setAttribute("aria-label",key==="en"?el.dataset.labelEn:el.dataset.labelSk);});
    ostrov.querySelector("canvas").setAttribute("aria-label",key==="sk"?"Ostrov s námestím":"Town square on the island");
    ostrov.querySelector("[data-akcia=schranka]").setAttribute("aria-label",key==="sk"?"Schránka – Môj dom":"Mailbox – My house");
  }
  const help = {
    jazyk:["Vyber si jazyk, v ktorom chceš hrať.","Choose the language you would like to play in."],
    vek:["Zadaj svoj vek a skontroluj školský ročník. V každom predmete začínaš na úrovni 1.","Enter your age and check your school grade. Each subject starts at level 1."],
    hra:["Ťukni na Úroveň, vyber si školský predmet a stlač Precvičovať. V matematike za prvých desať správnych bežných odpovedí postavíš nový dom. Každých desať správnych bežných odpovedí ti prinesie bonusovú otázku. Pri chybe ostane počet správnych odpovedí do bonusu rovnaký. Do svojho domu vstúpiš cez schránku s vlajočkou alebo cez Môj dom.","Tap Level, choose a school subject and tap Practise. In mathematics, your first ten correct answers to regular questions build a new house. Every ten correct answers to regular questions earn a bonus question. If you make a mistake, you keep your progress towards the bonus. Open your house using the mailbox with a flag or the My house button."],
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
    document.getElementById("zmenit-vek").hidden=!["hra","dom"].includes(current.obrazovka);
    if(!info.open)info.showModal();
  }
  const refreshPicker = buildLandscape();
  translate("sk");renderTown(["06"]);camera();
  document.body.dataset.pohlad="jazyk";
  document.addEventListener("mestecko:stav",e=>{
    const previous=current;current=e.detail;
    if(previous.jazyk!==current.jazyk)translate(current.jazyk);
    document.body.dataset.pohlad=current.obrazovka;
    document.body.classList.toggle("math-open",current.matematikaOtvorena);
    ostrov.hidden=current.obrazovka==="dom";
    ostrov.querySelector("canvas").tabIndex = current.obrazovka === "hra" ? 0 : -1;
    document.getElementById("mapa-vyber").hidden = current.obrazovka !== "hra";
    ostrov.setAttribute("inert", "");if(current.obrazovka==="hra")ostrov.removeAttribute("inert");
    if(current.meno)document.getElementById("nazov").textContent=current.meno;
    renderTown(current.postaveneDomy||["06"]);camera();
    if (previous.jazyk !== current.jazyk || previous.obrazovka !== current.obrazovka) refreshPicker();
  });
  ostrov.setAttribute("inert","");
  document.getElementById("pomoc").addEventListener("click",showHelp);
  document.getElementById("zmenit-vek").addEventListener("click",()=>info.close());
  document.addEventListener("mesto:cas",()=>{if(current.obrazovka!=="dom")renderTown(current.postaveneDomy||["06"],true);});
  window.addEventListener("resize",camera);
})();
