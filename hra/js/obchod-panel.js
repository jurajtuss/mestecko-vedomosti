"use strict";
function pripravitMestoPanel({read,write,writeTown,writeCar,canWriteCar,renderCatalogue}){
  const dialog=document.getElementById("mesto-dialog");
  const body=document.getElementById("extra-body"), helpBox=document.getElementById("extra-help");
  const info=document.getElementById("extra-info"), title=document.getElementById("extra-title");
  let saving=false,lastKey="";
  let carMarketHost=null,carMarket=null;
  let category="town",townPanel="",townCatalogue="",nameDraft,colorDraft,townFeedback="",townWallet=null;
  let preview,previewId=0;
  let stadiumRole="keeper",stadiumPrice="",stadiumStatus="",stadiumCatalog=null,stadiumLoading=null;
  const FIREWORKS_COST=2500,STADIUM_ROLES=["keeper","defense","midfield","attack"],STADIUM_PRICES=[300,600,1200,2400];
  const shopText=()=>MestoObchodText.get(kodRozhrania(read().nastavenia));
  const stadiumText=()=>MestoObchodText.stadium(kodRozhrania(read().nastavenia));
  function makeEpoch(){
    return globalThis.crypto?.randomUUID?crypto.randomUUID():("st-"+Date.now()+"-"+Math.random().toString(36).slice(2));
  }
  function stadiumRecord(priebeh){
    const value=priebeh?.futbal3dV1;
    if(value===undefined)return {version:1,epoch:null,clubRevision:0,owned:[],round:null,wins:{},last:null};
    if(!value||typeof value!=="object"||Array.isArray(value)||value.version!==1
      ||typeof value.epoch!=="string"||!value.epoch||value.epoch.length>120
      ||!Array.isArray(value.owned)||value.clubRevision!==value.owned.length
      ||(Object.hasOwn(value,"fireworksUnlocked")&&value.fireworksUnlocked!==true))return null;
    return value;
  }
  function loadStadiumCatalog(){
    if(stadiumCatalog)return Promise.resolve(stadiumCatalog);
    if(!stadiumLoading){
      const base=document.baseURI;
      stadiumLoading=Promise.all([
        import(new URL("../futbal/katalog-hracov.mjs",base).href),
        import(new URL("../futbal/trener.mjs",base).href),
      ]).then(([cat,trMod])=>{
        stadiumCatalog={catalog:cat.CATALOG,portrait:trMod.portrait};
        return stadiumCatalog;
      }).catch(err=>{
        stadiumLoading=null;
        throw err;
      });
    }
    return stadiumLoading;
  }
  function checkInactiveProfile(){
    if(typeof MestoZapis!=="undefined"&&typeof MestoZapis.isTabProfileActive==="function"&&!MestoZapis.isTabProfileActive()){
      if(dialog.open)dialog.close();
      document.dispatchEvent(new Event("mesto:skontroluj-profil"));
      return true;
    }
    return false;
  }
  async function commitStadium(kind,player){
    if(saving)return;
    const sw=stadiumText();
    saving=true;stadiumStatus="";wallet();
    try{
      const saved=await writeTown(st=>{
        const cur=stadiumRecord(st.priebeh);
        if(!cur)return null;
        const coins=st.priebeh.mince??0;
        if(kind==="fireworks"){
          if(cur.fireworksUnlocked===true||coins<FIREWORKS_COST)return null;
          return {...st.priebeh,mince:coins-FIREWORKS_COST,futbal3dV1:{...cur,epoch:cur.epoch||makeEpoch(),fireworksUnlocked:true}};
        }
        if(kind==="player"&&player){
          if(cur.owned.includes(player.id)||coins<player.price)return null;
          const owned=[...cur.owned,player.id];
          return {...st.priebeh,mince:coins-player.price,futbal3dV1:{...cur,epoch:cur.epoch||makeEpoch(),clubRevision:owned.length,owned}};
        }
        return null;
      });
      if(!saved){
        if(checkInactiveProfile())return;
        stadiumStatus=sw.saveError;
      }
    }catch(error){
      console.error(error);stadiumStatus=sw.saveError;
    }finally{
      saving=false;
      if(dialog.open && category==="stadium"){lastKey="";sync();}
    }
  }
  dialog.addEventListener("close",()=>{if(!dialog.open)carMarket?.reset();});
  const tr=(sk,en)=>hernyText(read().nastavenia,sk,en);
  function el(tag,text,cls){const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a;}
  function btn(title,fn,key){const a=el("button",title);a.type="button";a.onclick=fn;if(key)a.dataset.key=key;return a;}
  function coin(n){return pocetMinci(n,kodRozhrania(read().nastavenia));}
  async function save(fn,after){
    if(saving)return;saving=true;wallet();
    try{
      const ok=await write(fn);
      if(ok)after?.();
      else checkInactiveProfile();
    }finally{saving=false;wallet();}
  }
  function close(){dialog.close();}
  function setHelpOpen(open){
    helpBox.hidden=!open;
    info.setAttribute("aria-expanded",String(open));
  }
  info.onclick=()=>setHelpOpen(helpBox.hidden);
  document.getElementById("extra-close").onclick=close;
  function openShop(){
    if(!read()?.nastavenia?.vek)return;
    lastKey="";category="town";townPanel="";townCatalogue="";nameDraft=colorDraft=undefined;townFeedback="";
    stadiumRole="keeper";stadiumPrice="";stadiumStatus="";
    setHelpOpen(false);
    if(!dialog.open)dialog.showModal();
    sync();
  }
  const shopHelp=["Leto máš zadarmo. Kúpené témy sa zapnú automaticky, keď príde jar, jeseň alebo zima. Ostatné ozdoby môžeš zapínať a vypínať.","Summer is free. Spring, autumn and winter themes turn on automatically in their season if you own them. You can turn other decorations on or off."];
  function wallet(){
    if(!dialog.open)return;
    const p=read().priebeh,b=dialog.querySelector("[data-balance]");if(b)b.textContent=coin(p.mince || 0);
    for(const a of dialog.querySelectorAll("button[data-cost]"))a.disabled=saving||(p.mince || 0)<Number(a.dataset.cost);
    townWallet?.(p);
    if(category==="cars"&&carMarket){
      const st=read(),lang=kodRozhrania(st.nastavenia);
      const access=MestoGarazObchodAuta.view(st);
      const note=dialog.querySelector(".market-garage-build");
      if(note)note.hidden=access.visible;
      carMarketHost.hidden=!access.visible;
      if(access.visible)carMarket.set({lang,shop:access,coins:p.mince??0,
        writeable:canWriteCar(),getStage:id=>MestoGarazUpravy.view(st,id).stupen});
      updateCarsHint(p);
    }
  }
  function canvas(cls=""){
    const c=el("canvas",undefined,cls);c.width=288;c.height=192;c.setAttribute("aria-hidden","true");return c;
  }
  function stockPreview(c,item,time,p){
    return MestoKresba.load().then(()=>Promise.resolve(MestoKresba.preview(c.getContext("2d"),item,{
      moonlight:time.night>=.5,winter:time.season==="zima",season:MestoCas.theme(p.ozdoby,time.season)
    }))).catch(()=>{c.hidden=true;});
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
  const STREET_CARS_HINT={
    sk:"Na preteky máš autá hneď. V uliciach mestečka začnú jazdiť, keď postavíš všetkých 30 domov ({n}/30).",
    en:"Your cars are ready for races right away. They start driving on town streets once all 30 houses are built ({n}/30).",
    de:"Deine Autos sind sofort für Rennen bereit. Auf den Straßen der Stadt fahren sie, sobald alle 30 Häuser stehen ({n}/30).",
    ru:"Машины сразу готовы к гонкам. По улицам городка они поедут, когда будут построены все 30 домов ({n}/30).",
    "zh-Hans":"赛车可立即用于比赛；建好全部 30 座房屋后，汽车就会在小岛街道上行驶（{n}/30）。",
    ja:"車はすぐにレースで使えるよ。30けんの家がすべて建つと、町の道路を走り始めるよ（{n}/30）。",
    hi:"गाड़ियाँ रेस के लिए तुरंत तैयार हैं। सभी 30 घर बन जाने पर वे नगर की सड़कों पर चलने लगेंगी ({n}/30)।",
  };
  function builtResidentialCount(p){
    const arr=Array.isArray(p?.postaveneDomy)?p.postaveneDomy:[];
    let c=0;for(let i=1;i<=30;i++){if(arr.includes(String(i).padStart(2,"0")))c++;}
    return c;
  }
  function updateCarsHint(p){
    const hint=dialog.querySelector("[data-cars-streets-hint]");if(!hint)return;
    const count=builtResidentialCount(p);
    hint.hidden=count>=30;
    if(count<30){
      const lang=kodRozhrania(read().nastavenia);
      hint.textContent=(STREET_CARS_HINT[lang]||STREET_CARS_HINT.en).replace("{n}",String(count));
    }
  }
  function cars(host){
    const lang=kodRozhrania(read().nastavenia),auto=MestoSpojenyObchodText(lang);
    if(!carMarketHost){
      carMarketHost=el("div",undefined,"market-garage-cars");
      carMarket=MestoGarazShopUI.mount(carMarketHost,{onClaim:writeCar});
    }
    const hint=el("p",undefined,"kronika-poznamka");
    hint.dataset.carsStreetsHint="1";
    host.append(el("h3",auto[1],"market-cars-title"),el("p",auto[2],"market-garage-build"),hint,carMarketHost);
    updateCarsHint(read().priebeh);
  }
  function stadiumStore(host,p){
    const sw=stadiumText(),lang=kodRozhrania(read().nastavenia);
    const fmt=new Intl.NumberFormat(lang);
    const cur=stadiumRecord(p);
    const unlocked=cur?.fireworksUnlocked===true;
    const owned=cur?.owned??[];
    const validSave=cur!==null;

    // 1. Fireworks unlock card
    const feature=el("article",undefined,"market-stadium-feature");
    const fwCanvas=canvas("market-stadium-art");
    MestoKresba.shopIcon(fwCanvas.getContext("2d"),"stadion_ohnostroj").catch(()=>{fwCanvas.hidden=true;});
    const fwInfo=el("div",undefined,"market-stadium-feature-body");
    fwInfo.append(el("h3",sw.fireworksTitle),el("p",sw.fireworksDesc));
    if(unlocked){
      fwInfo.append(el("strong",sw.fireworksUnlocked,"market-stadium-owned"));
    }else{
      const buyFw=btn(sw.buy,()=>commitStadium("fireworks"),"stadion-ohnostroj");
      buyFw.dataset.cost=String(FIREWORKS_COST);
      buyFw.setAttribute("aria-label",sw.buy+" · "+sw.fireworksTitle+" · "+coin(FIREWORKS_COST));
      if(!validSave)buyFw.disabled=true;
      fwInfo.append(el("small",coin(FIREWORKS_COST)),buyFw);
    }
    feature.append(fwCanvas,fwInfo);
    host.append(feature);

    // 2. Team players store (lazy-loaded 52-player catalog)
    const wrap=el("div",undefined,"market-stadium-players-wrap");
    const total=stadiumCatalog?stadiumCatalog.catalog.length:52;
    wrap.append(el("h3",sw.playersTitle+" · "+owned.length+"/"+total));
    const status=el("p",stadiumStatus,"market-stadium-status");
    status.setAttribute("role","status");status.hidden=!stadiumStatus;
    wrap.append(status);

    const filters=el("div",undefined,"market-stadium-filters");
    const roleLabel=el("label",undefined),roleSel=el("select");
    roleLabel.append(el("span",sw.roleLabel),roleSel);
    roleSel.dataset.stadiumRole="";
    for(const r of STADIUM_ROLES){
      const o=el("option",sw.roles[r]);o.value=r;roleSel.append(o);
    }
    roleSel.value=stadiumRole;
    roleSel.onchange=()=>{stadiumRole=roleSel.value;stadiumStatus="";lastKey="";sync();};

    const priceLabel=el("label",undefined),priceSel=el("select");
    priceLabel.append(el("span",sw.priceLabel),priceSel);
    priceSel.dataset.stadiumPrice="";
    const allOpt=el("option",sw.allPrices);allOpt.value="";priceSel.append(allOpt);
    for(const pr of STADIUM_PRICES){
      const o=el("option",fmt.format(pr));o.value=String(pr);priceSel.append(o);
    }
    priceSel.value=stadiumPrice;
    priceSel.onchange=()=>{stadiumPrice=priceSel.value;stadiumStatus="";lastKey="";sync();};
    filters.append(roleLabel,priceLabel);
    wrap.append(filters);

    if(!stadiumCatalog){
      wrap.append(el("p",sw.loading,"market-stadium-loading"));
      loadStadiumCatalog().then(()=>{
        if(dialog.open && category==="stadium"){lastKey="";sync();}
      }).catch(()=>{
        if(dialog.open && category==="stadium"){stadiumStatus=sw.saveError;lastKey="";sync();}
      });
      host.append(wrap);
      return;
    }

    const filtered=stadiumCatalog.catalog.filter(pl=>pl.role===stadiumRole&&(!stadiumPrice||pl.price===Number(stadiumPrice)));
    if(!filtered.length){
      wrap.append(el("p",sw.noPlayers));
      host.append(wrap);
      return;
    }

    const grid=el("div",undefined,"market-grid market-stadium-players");
    for(const pl of filtered){
      const card=el("article",undefined,"market-player-card");
      card.dataset.role=pl.role;
      const portWrap=el("div",undefined,"market-player-portrait");
      portWrap.append(stadiumCatalog.portrait(document,pl.id,pl.role));
      const dl=el("dl",undefined,"market-player-stats");
      const statKeys=pl.role==="keeper"?["stamina","passing","shot","reflex"]:["stamina","passing","shot"];
      for(const sk of statKeys){
        const val=pl[sk];
        const dt=el("dt",sw.stats[sk]),dd=el("dd");
        const bar=el("span",undefined,"market-player-bar");
        const fill=el("i");fill.style.setProperty("--v",String(Math.round(val/5*100))+"%");
        bar.append(fill);
        dd.append(bar,el("span",val+"/5"));
        dl.append(dt,dd);
      }
      card.append(portWrap,el("h4",pl.name),dl);
      if(owned.includes(pl.id)){
        card.append(el("strong",sw.inSquad,"market-stadium-owned"));
      }else{
        const buyBtn=btn(sw.buy,()=>commitStadium("player",pl),"stadion-hrac-"+pl.id);
        buyBtn.dataset.cost=String(pl.price);
        buyBtn.setAttribute("aria-label",sw.buy+" · "+pl.name+" · "+coin(pl.price));
        if(!validSave)buyBtn.disabled=true;
        card.append(el("small",coin(pl.price)),buyBtn);
      }
      grid.append(card);
    }
    wrap.append(grid);
    host.append(wrap);
  }
  function categoryArt(a,key){
    const iconKey=({town:"kat_mesto",cars:"kat_auta",character:"kat_postavicka",stadium:"kat_stadion"})[key];
    const url=iconKey && MestoKresba.shopIconUrl?.(iconKey);
    if(url){
      const img=el("img");img.alt="";img.width=288;img.height=192;img.decoding="async";
      img.src=url;a.prepend(img);return;
    }
    const c=canvas();a.prepend(c);
    MestoOstrov.sitePicture(key==="town"?"06":"STD").then(icon=>{
      if(icon)c.getContext("2d").drawImage(icon,0,0,c.width,c.height);
      else c.hidden=true;
    }).catch(()=>{c.hidden=true;});
  }
  function shop(host,p){
    const w=shopText(),balance=el("output",undefined,"market-balance");balance.dataset.balance="";
    balance.setAttribute("aria-label",w.balance);host.append(balance);
    const nav=el("nav",undefined,"market-categories");
    nav.setAttribute("aria-label",w.categories);
    for(const key of ["town","cars","character","stadium"]){
      const a=btn(undefined,()=>{
        if(category===key)return;
        if(category==="cars")carMarket?.reset();
        category=key;townCatalogue="";stadiumStatus="";lastKey="";sync();
      },"shop-"+key);
      a.dataset.shopCategory=key;a.setAttribute("aria-pressed",String(category===key));
      a.append(el("span",w[key]));categoryArt(a,key);nav.append(a);
    }
    host.append(nav);
    const section=el("section",undefined,"market-section");section.dataset.shopSection=category;host.append(section);
    if(category==="town"){
      if(townCatalogue)showCatalogue(section,w);
      else {
        townEditor(section,p);
        const buildings=btn(undefined,()=>selectCatalogue("buildings"),"shop-buildings");
        buildings.dataset.shopBuildings="";
        buildings.append(catalogueArt("overview"),el("span",w.buildings),el("span","›","market-city-chevron"));
        buildings.lastElementChild.setAttribute("aria-hidden","true");
        section.append(buildings);
        stock(section,p,[0,3]);
      }
    }else if(category==="cars"){
      cars(section);
    }else if(category==="character"){
      stock(section,p,[1]);
    }else{
      stadiumStore(section,p);
    }
    wallet();
  }
  function catalogueArt(id){
    const art=canvas("market-city-art"),ctx=art.getContext("2d");
    art.width=288;art.height=192;
    const iconKey=id==="overview"?"kat_stavby":id==="STD"?"kat_stadion":id;
    if(MestoKresba.shopIconUrl?.(iconKey)){
      MestoKresba.shopIcon(ctx,iconKey).catch(()=>{});
      return art;
    }
    MestoOstrov.sitePicture(id==="overview"?"06":id).then(icon=>{
      if(!icon)return;
      const iw=icon.naturalWidth||icon.width,ih=icon.naturalHeight||icon.height;
      const sc=Math.min(264/iw,168/ih);
      const dw=iw*sc,dh=ih*sc;
      ctx.clearRect(0,0,288,192);
      ctx.drawImage(icon,(288-dw)/2,(192-dh)/2,dw,dh);
    }).catch(()=>{});
    return art;
  }
  function selectCatalogue(section){
    townCatalogue=section;lastKey="";sync();dialog.scrollTop=0;
    dialog.querySelector(section?"[data-town-catalogue][aria-pressed=true]":"[data-shop-buildings]")?.focus({preventScroll:true});
  }
  function showCatalogue(section,w){
    const controls=el("div",undefined,"market-city-controls");
    const back=btn("‹ "+w.catalogueBack,()=>selectCatalogue(""),"catalogue-back");
    back.dataset.townCatalogueBack="";controls.append(back);
    const tabs=el("div",undefined,"market-city-tabs");
    tabs.setAttribute("role","group");tabs.setAttribute("aria-label",w.buildings);
    for(const [key,label] of [["buildings",w.catalogueBuildings],["plots",w.cataloguePlots]]){
      const a=btn(label,()=>{if(key!==townCatalogue)selectCatalogue(key);},"catalogue-"+key);
      a.dataset.townCatalogue=key;a.setAttribute("aria-pressed",String(key===townCatalogue));tabs.append(a);
    }
    controls.append(tabs);
    const items=el("div",undefined,"market-city-catalogue");items.dataset.townCatalogueContent=townCatalogue;
    section.append(controls,items);renderCatalogue(items,townCatalogue,catalogueArt);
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
      }else if(checkInactiveProfile()){
        return;
      }
      townFeedback=saved?"saved":"notSaved";
    }catch(error){
      console.error(error);townFeedback="notSaved";
    }finally{
      saving=false;
      if(dialog.open && category==="town"){
        const focused=document.activeElement?.dataset.key;
        sync();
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
    // Keep the last painted canvas even if a purchase rebuilds the product grid.
    if(!preview){
      preview=canvas("market-town-preview");preview.width=360;preview.height=180;
      preview.removeAttribute("aria-hidden");preview.setAttribute("role","img");preview.dataset.townPreview="";
    }
    const colorApply=btn(undefined,()=>commitTown("farba",currentColor()),"town-color-submit");colorApply.dataset.townColorSubmit="";
    const status=el("p",undefined,"market-town-status");status.setAttribute("role","status");
    function currentColor(){return colorDraft===undefined?(read().priebeh.mesto?.farba??null):colorDraft;}
    function drawColour(){
      const value=currentColor(),name=colors[MestoTovar.colors.indexOf(value)]??w.original;
      preview.setAttribute("aria-label",w.preview+" · "+name);
      if(preview.dataset.selectedColor===(value??"original"))return;
      const serial=++previewId;
      preview.dataset.selectedColor=value??"original";
      MestoKresba.housePreview(preview.getContext("2d"),value,()=>serial===previewId)
        .catch(()=>{if(serial===previewId)delete preview.dataset.selectedColor;});
    }
    function swatch(value,name){
      const code=value??"original";
      const a=btn(value?"":name,()=>{colorDraft=value;townFeedback="";wallet();},"town-color-"+code);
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
    }
    const icons={name:"town_meno",colour:"town_farba"};
    for(const [key,label] of [["name",w.name],["colour",w.colour]]){
      const a=btn(undefined,()=>{
        if(saving)return;
        townPanel=townPanel===key?"":key;
        townFeedback="";showEditor();wallet();
      },"town-open-"+key);
      a.dataset.townEditorOpen=key;
      a.setAttribute("aria-controls",card.id);
      const art=el("img",undefined,"market-town-icon market-town-icon-img");
      art.alt="";art.width=288;art.height=192;art.decoding="async";art.setAttribute("aria-hidden","true");
      const url=MestoKresba.shopIconUrl?.(icons[key]);
      if(url)art.src=url;
      a.append(art,el("span",label),el("small",coin(MestoObchod.townPrice)));
      actionsBar.append(a);
    }
    showEditor();
    const updateButton=(button,label,quote,coins)=>{
      button.textContent=label+(quote?" · "+(quote.cost?coin(quote.cost):w.free):"");
      button.disabled=saving||!quote||coins<quote.cost;
    };
    townWallet=latest=>{
      if(nameDraft===undefined && input.value!==(latest.mesto?.meno??""))input.value=latest.mesto?.meno??"";
      if(townPanel==="colour")drawColour();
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
      document.getElementById("stavba-panel").close();openShop();
    },"town-shop"));
    updateSky(host);
  }
  function updateSky(container){
    const node=container.querySelector("[data-obloha]");if(!node)return;
    const sky=MestoCas.here();
    const source=sky.place?sky.place.name:tr("podľa zariadenia","from device settings");
    node.textContent=tr(...MestoCas.labels[sky.phase])+" · "+source;
  }
  function sync(){
    if(!dialog.open)return;
    const st=read();if(!st?.nastavenia.vek){close();return;}
    const p=st.priebeh,sky=MestoCas.here();
    // Name and colour are live editor values. Saving them only updates the wallet,
    // the editor and its feedback, never the surrounding shop.
    const key=JSON.stringify([category,st.nastavenia,p.ozdoby,townCatalogue,townCatalogue?[p.vystavba,p.mince]:null,category==="stadium"?[p.futbal3dV1?.fireworksUnlocked===true,p.futbal3dV1?.clubRevision??0,stadiumRole,stadiumPrice,Boolean(stadiumCatalog),stadiumStatus]:null,sky.season,sky.night>=.5]);
    if(key===lastKey){wallet();return;}lastKey=key;
    const scroll=dialog.scrollTop,focused=document.activeElement?.dataset.key;
    title.textContent=shopText().shop;
    townWallet=null;body.replaceChildren();
    helpBox.textContent=tr(...shopHelp);
    shop(body,p);
    if(focused){
      const target=[...dialog.querySelectorAll("[data-key]")].find(a=>a.dataset.key===focused);
      if(target&&!target.disabled)target.focus({preventScroll:true});
      else if(focused.startsWith("catalogue-")&&focused.includes(":")){
        const id=focused.slice("catalogue-".length).split(":")[0];
        dialog.querySelector('[data-town-catalogue-item="'+id+'"]')?.focus({preventScroll:true});
      }
    }
    dialog.scrollTop=scroll;
  }
  document.getElementById("otvor-obchod").onclick=openShop;
  let launchingRace=false;
  document.addEventListener("mesto:mini",async e=>{
    if(e.detail==="TR" && K8Pohar.canEnter(read()) && !launchingRace){
      launchingRace=true;
      try{
        if(typeof MestoZapis!=="undefined"&&typeof MestoZapis.isTabProfileActive==="function"&&!MestoZapis.isTabProfileActive()){
          document.dispatchEvent(new Event("mesto:skontroluj-profil"));
          return;
        }
        const ok=typeof MestoMinihraOffline==="undefined" || await MestoMinihraOffline.ensure("../preteky/index.html?v=audit-v52-balik2-20270101-1",MestoMinihraOffline.PRETEKY_ASSETS,kodRozhrania(read().nastavenia));
        if(ok){
          if(typeof MestoZapis!=="undefined"&&typeof MestoZapis.isTabProfileActive==="function"&&!MestoZapis.isTabProfileActive()){
            document.dispatchEvent(new Event("mesto:skontroluj-profil"));
            return;
          }
          location.assign("../preteky/index.html?v=audit-v52-balik2-20270101-1");
        }
      }finally{launchingRace=false;}
    }
    if(e.detail==="STD")globalThis.MestoFutbalVstup?.open(read());
  });
  document.addEventListener("mesto:cas",()=>{
    updateSky(document.getElementById("stavba-obsah"));
    if(dialog.open)sync();
  });
  return {sync,wallet,city};
}
