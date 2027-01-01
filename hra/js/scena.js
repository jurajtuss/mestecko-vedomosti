"use strict";

(() => {
  const ostrov = document.getElementById("ostrov");
  const info = document.getElementById("napoveda");
  const uvodnyJazyk = jazykZariadenia();
  let current = {jazyk: uvodnyJazyk === "sk" ? "sk" : "en", jazykRozhrania: uvodnyJazyk, obrazovka: "jazyk", postaveneDomy: [], zbierka: []};
  const kod = () => current.jazykRozhrania || current.jazyk;
  const preklad = text => lokalizovat(kod(), text);
  function buildLandscape() {
    const canvas=ostrov.querySelector("canvas");
    const houseButton=document.querySelector(".dok [data-akcia=moj-dom]");
    const label=document.getElementById("ostrov-popis");
    const picker=document.getElementById("mapa-vyber");
    const select=document.getElementById("mapa-objekt");
    const namesEn={fontana:"Fountain",bicykel:"Bicycle",stojan:"Bicycle rack","zahony-01-02":"Shared flower bed"};
    function titleFor(id, name) {
      if(id.startsWith("uloha/")&&typeof MestoUlohyObyvatelov!=="undefined")return MestoUlohyObyvatelov.titleFor(id.slice(6),kod());
      if(id==="slavnost"&&typeof MestoSlavnosti!=="undefined")return MestoSlavnosti.mapTitle(kod());
      if(id==="GAR"&&MestoGarazL1.accepts(current))return nazovStavby("GAR",current)+" · 3D";
      if(id==="01"&&typeof MestoKronika!=="undefined"&&MestoKronika.isUnlocked(current))return MestoKronika.mapTitle(kod());
      if(id==="02"&&typeof MestoHudobnaSkola!=="undefined"&&MestoHudobnaSkola.hasBellTower(current))return MestoHudobnaSkola.mapTitle(kod());
      if(id==="26"&&typeof MestoAtelier!=="undefined"&&MestoAtelier.hasArtHouse(current))return MestoAtelier.mapTitle(kod());
      if(id==="09"&&typeof MestoLaboratorium!=="undefined"&&MestoLaboratorium.isUnlocked(current))return MestoLaboratorium.mapTitle(kod());
      if (FactoryRules.ids.includes(id) && current.mesto?.vzhlad?.stages[id]===3)
        return FactoryWorkshop.mapTitle(id);
      if (id.startsWith("stavba/")) {
        const objekt=id.slice(7);
        if (objekt==="06") return uvodDomu[kod()].building;
        const site=current.staveniska?.find(item=>item.id===objekt);
        const lvTag=site?.prestavba ? " · L"+site.prestavba.from+" → L"+site.prestavba.to : site?.parcela ? " · "+site.faza+"/"+site.celkom : "";
        return uvodDomu[kod()].resume+" · "+nazovStavby(objekt,current)+lvTag;
      }
      if(["GAR","TR","STD"].includes(id) && current.staveniska?.some(site=>site.id===id)){
        const label=hernyText(current,"Hrať minihry","Play minigames");
        return label+" · "+nazovStavby(id,current);
      }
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
      const clearCanvasFocus=()=>{if(document.activeElement===canvas)canvas.blur();};
      if(id.startsWith("uloha/")&&typeof MestoUlohyObyvatelov!=="undefined"){label.hidden=true;clearCanvasFocus();MestoUlohyObyvatelov.open(id.slice(6));return;}
      if(id==="slavnost"&&typeof MestoSlavnosti!=="undefined"){label.hidden=true;clearCanvasFocus();MestoSlavnosti.open();return;}
      if(id==="pristav"&&PortGame.available()){label.hidden=true;PortGame.open();return;}
      if(id==="GAR"&&MestoGarazL1.open(current)){label.hidden=true;return;}
      if(id.startsWith("stavba/")) {
        label.hidden=true;
        const site=current.staveniska?.find(item=>item.id===id.slice(7));
        if(site)document.dispatchEvent(new CustomEvent("mesto:vyber-stavbu",{detail:site.kluc || site.id}));
        return;
      }
      if(id==="TR"||id==="STD")document.dispatchEvent(new CustomEvent("mesto:mini",{detail:id}));
      if(id==="06"){
        label.hidden=true;
        houseButton.click();
        return;
      }
      if(id==="01"&&typeof MestoKronika!=="undefined"&&MestoKronika.isUnlocked(current)){
        label.hidden=true;
        clearCanvasFocus();
        MestoKronika.open();
        return;
      }
      if(id==="02"&&typeof MestoHudobnaSkola!=="undefined"&&MestoHudobnaSkola.hasBellTower(current)){
        label.hidden=true;
        clearCanvasFocus();
        MestoHudobnaSkola.open();
        return;
      }
      if(id==="26"&&typeof MestoAtelier!=="undefined"&&MestoAtelier.hasArtHouse(current)){
        label.hidden=true;
        clearCanvasFocus();
        MestoAtelier.open();
        return;
      }
      if(id==="09"&&typeof MestoLaboratorium!=="undefined"&&MestoLaboratorium.isUnlocked(current)){
        label.hidden=true;
        clearCanvasFocus();
        MestoLaboratorium.open();
        return;
      }
      if(id==="07"&&detail.level>0&&typeof MestoAtelier!=="undefined"&&typeof MestoAtelier.activeBakerSign==="function"&&MestoAtelier.activeBakerSign()){
        showBakerThankYou(detail.level);
        return;
      }
      delete label.dataset.pekarPodakovanie;
      const title=titleFor(id,name);
      if(Object.hasOwn(VYROBA_TOVARNI,id)){
        const stage=current.mesto?.vzhlad?.stages[id];
        if(stage===3){ label.hidden=true; FactoryWorkshop.open(id); return; }
        const status=stavTovarne(id,stage);
        label.textContent=[title,status && preklad(status[current.jazyk==="en"?1:0])].filter(Boolean).join(" · ");
        return;
      }
      if(id==="plaz" || id.startsWith("ozdoba/")){
        if(id==="ozdoba/raketa")window.aktivnyOstrov?.triggerRocketFire?.(true);
        else if(id==="ozdoba/balon")window.aktivnyOstrov?.triggerBalloonFlame?.(true);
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
      const key = JSON.stringify([kod(), objects.map(item => titleFor(item.id,item.name))]);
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
  const bakerThanksText={
    sk:"{title} · 🥖 Tvoja výveska ({motif}) už visí nad vchodom! Pekár ti ďakuje.",
    en:"{title} · 🥖 Your sign ({motif}) hangs above the door! The baker thanks you.",
    de:"{title} · 🥖 Dein Schild ({motif}) hängt über der Tür! Der Bäcker dankt dir.",
    ru:"{title} · 🥖 Твоя вывеска ({motif}) уже висит над входом! Пекарь благодарит тебя.",
    "zh-Hans":"{title} · 🥖 你的招牌（{motif}）已挂在门上方！面包师谢谢你。",
    ja:"{title} · 🥖 きみの看板（{motif}）が入り口の上にかかっているよ！パン屋さんがありがとうって言っているよ。",
    hi:"{title} · 🥖 तुम्हारा चिह्न ({motif}) दरवाज़े के ऊपर टंगा है! नानबाई तुम्हें धन्यवाद देता है।",
  };
  function showBakerThankYou(level) {
    const label=document.getElementById("ostrov-popis");
    if(!label)return;
    const sign=typeof MestoAtelier!=="undefined"&&typeof MestoAtelier.activeBakerSign==="function"?MestoAtelier.activeBakerSign():null;
    if(!sign)return;
    const lv=Number.isInteger(level)&&level>0?level:(Number(current.mesto?.urovneObjektov?.["07"])||0);
    if(lv<=0)return;
    const lang=kod();
    const motifLabel=MestoAtelier.textFor?.(lang)?.bakerMotifs?.[sign.motif]||sign.motif;
    const baseName=preklad(window.MESTO_DATA?.objects?.["07"]?.name || "Pekáreň");
    const title=baseName+" · L"+lv;
    const tpl=bakerThanksText[lang]||bakerThanksText.en;
    label.textContent=tpl.replace("{title}",title).replace("{motif}",motifLabel);
    label.dataset.pekarPodakovanie="1";
    label.hidden=false;
  }
  document.addEventListener("mesto:pekar-podakovanie",()=>{if(current.obrazovka==="hra")showBakerThankYou();});
  function renderTown(fromClock=false) {
    // Registration can carry legacy profile defaults. Only show the original terrain here.
    const preview=current.obrazovka==="jazyk" || current.obrazovka==="vek";
    const city=preview ? {} : current.mesto || {};
    const ids=preview ? [] : current.postaveneDomy || [];
    const allowed=new Set([...ids,...(Array.isArray(city.postaveneObjekty)?city.postaveneObjekty:[])]);
    const level=n=>Number.isInteger(n) && n>=1 && n<=5 ? n : 1;
    const levels=Object.fromEntries(window.MESTO_DATA.main.filter(k=>allowed.has(k)).map(k=>[k,level(city.urovneObjektov?.[k])]));
    const parks={};
    for(const id of ["P1","P2","P3"])if(city.parky?.[id])parks[id]=level(city.parky[id]);
    const sky=MestoCas.here();
    const activeTheme=MestoCas.theme(city.vzhlad?.items,sky.season) || "";
    const bakerSign=preview ? null : (typeof MestoAtelier!=="undefined" && typeof MestoAtelier.activeBakerSign==="function" ? MestoAtelier.activeBakerSign() : null);
    const appearance=city.vzhlad && {...city.vzhlad,phase:sky.phase,season:activeTheme || "leto",winter:sky.season==="zima",walkPet:current.walkPet || null,townCrest:preview ? null : (current.townCrest || null),bakerSign,staveniska:current.staveniska || [],factoryActive:FactoryWorkshop.activeIds(),items:MestoCas.appearance(city.vzhlad.items,sky.season)};
    const light=sky.night===0?"den":sky.night===1?"noc":"prechod";
    ostrov.dataset.svetlo=sky.phase;
    ostrov.dataset.tema=activeTheme;
    if(!fromClock){
      const lbl=document.getElementById("ostrov-popis");
      lbl.hidden=true;
      delete lbl.dataset.pekarPodakovanie;
    }
    window.aktivnyOstrov.compose(levels,light,parks,city.rozvoj,appearance,sky.night).then(()=>{
      const message=document.getElementById("ulozenie-varovanie");
      if(message && message.dataset.zdroj==="mapa-offline"){
        message.hidden=true;
        delete message.dataset.zdroj;
      }
    }).catch(()=>{
      const message=document.getElementById("ulozenie-varovanie");
      if(!message)return;
      const t=MestoJazyky[kod()] || MestoJazyky.en;
      message.textContent=t.mapaOffline;
      message.dataset.zdroj="mapa-offline";
      message.hidden=false;
    });
  }
  function camera() {window.aktivnyOstrov.paint();}
  function translate() {
    const key=current.jazyk, lang=kod();

    for (const el of document.querySelectorAll("[data-sk][data-en]")) el.textContent=preklad(el.dataset[key]);
    for (const el of document.querySelectorAll("[data-label-sk]")) el.setAttribute("aria-label",preklad(key==="en"?el.dataset.labelEn:el.dataset.labelSk));
    document.getElementById("island-subjects").setAttribute("aria-label",vyberStavby[lang][0]);
    ostrov.querySelector("canvas").setAttribute("aria-label",preklad(key==="sk"?"Ostrov s námestím":"Town square on the island"));
    const box=ostrov.querySelector("[data-akcia=schranka]");
    box.setAttribute("aria-label",box.textContent);
    for(const el of document.querySelectorAll("#interier,#dom-dialog,#mesto-dialog,#stavba-panel,#rodic-dialog,#otazkovy-dialog"))el.lang=lang;
    document.getElementById("extra-info").setAttribute("aria-label",MestoJazyky[lang].pomoc);
    document.getElementById("stavba-info").setAttribute("aria-label",MestoJazyky[lang].pomoc);
    document.querySelector("#stavba-panel .zavri").setAttribute("aria-label",preklad(key==="sk"?"Zavrieť":"Close"));
  }
  function showHelp() {
    const screen=current.matematikaOtvorena && current.obrazovka==="hra"?"otazka":current.obrazovka;
    const code=kod(), t=MestoJazyky[code], hints=napovedaMesta[code];
    const detail=document.getElementById("pomoc-text"), controls=document.getElementById("mapa-ovladanie");
    info.lang=code;
    info.querySelector("h2").textContent=t.pomoc;
    info.querySelector("form button").textContent=t.zavriet;
    controls.hidden=screen!=="hra";
    if(!info.open)controls.open=false;
    if(screen==="hra"){
      if(current.prvyDom===10)detail.textContent=hints.prvyBonus;
      else if(current.prvyDom!=null)detail.textContent=hints.zaciatok+" "+uvodDomu[code].help;
      else detail.textContent=current.staveniska?.length?vyberStavby[code][3]:hints.dalej;
      controls.querySelector("summary").textContent=hints.mapa;
      document.getElementById("mapa-dotyk").textContent=preklad(current.jazyk==="sk"
        ?"Ťukni na cestu alebo námestie a postavička tam prejde po cestách. Ťukni na postavičku a zamáva ti. Potiahnutím posunieš mapu."
        :"Tap a road or the square to walk there along the roads. Tap your character to wave. Drag to pan the map.");
      document.getElementById("pomoc-mapa-klavesy").textContent=hints.klavesy;
    }else if(screen==="dom"){
      detail.textContent=preklad(current.jazyk==="sk"
        ?"Vyber si izbu. Uvidíš v nej veci, ktoré si získal za správne bonusové odpovede."
        :"Choose a room to see the items you have earned by answering bonus questions correctly.");
    }else if(screen==="otazka")detail.textContent=document.getElementById("otazka-tip").textContent;
    else if(screen==="profily" && typeof MestoProfilyText!=="undefined")detail.textContent=MestoProfilyText.get(code).pomoc;
    else detail.textContent=screen==="jazyk"?t.vyber:t.pokyn;
    const ageButton=document.getElementById("zmenit-vek");
    ageButton.textContent=lokalizovat(code,ageButton.dataset[current.jazyk]);
    document.getElementById("zmenit-vek").hidden=!["hra","dom"].includes(current.obrazovka);
    if(!info.open)info.showModal();
  }
  document.body.dataset.pohlad=current.obrazovka;
  const refreshPicker = buildLandscape();
  translate();renderTown();camera();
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
    renderTown();camera();
    if (jazykZmeneny || previous.obrazovka !== current.obrazovka) refreshPicker();
  });
  ostrov.setAttribute("inert","");
  document.getElementById("pomoc").addEventListener("click",showHelp);
  document.getElementById("zmenit-vek").addEventListener("click",()=>info.close());
  document.addEventListener("mesto:cas",()=>{if(current.obrazovka!=="dom")renderTown(true);});
  document.addEventListener("mesto:ulohy",()=>{if(current.obrazovka==="hra"){refreshPicker();camera();}});
  document.addEventListener("mesto:atelier",()=>{if(current.obrazovka==="hra"){refreshPicker();renderTown();camera();}});
  window.addEventListener("resize",camera);
})();
