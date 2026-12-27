"use strict";
function pripravitMestoPanel({read,write,writeTown,writeCar,canWriteCar,renderCatalogue}){
  const dialog=document.getElementById("mesto-dialog");
  const body=document.getElementById("extra-body"), helpBox=document.getElementById("extra-help");
  const info=document.getElementById("extra-info"), title=document.getElementById("extra-title");
  let saving=false,lastKey="";
  let carMarketHost=null,carMarket=null;
  let category="town",townPanel="",townCatalogue="",nameDraft,colorDraft,townFeedback="",townWallet=null;
  let preview,previewId=0;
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
  document.getElementById("extra-close").onclick=close;
  function openShop(){
    if(!read()?.nastavenia?.vek)return;
    lastKey="";category="town";townPanel="";townCatalogue="";nameDraft=colorDraft=undefined;townFeedback="";
    setHelpOpen(false);
    if(!dialog.open)dialog.showModal();
    sync();
  }
  const shopHelp=["Leto máš zadarmo. Kúpené témy sa zapnú automaticky, keď príde jar, jeseň alebo zima. Ostatné ozdoby môžeš zapínať a vypínať.","Summer is free. Spring, autumn and winter themes turn on automatically in their season if you own them. You can turn other decorations on or off."];
  function wallet(){
    if(!dialog.open)return;
    const p=read().priebeh,b=dialog.querySelector("[data-balance]");if(b)b.textContent=coin(p.mince || 0);
    for(const a of dialog.querySelectorAll("button[data-cost]"))a.disabled=(p.mince || 0)<Number(a.dataset.cost);
    townWallet?.(p);
    if(category==="cars"&&carMarket){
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
      const img=el("img");img.alt="";img.width=230;img.height=120;
      img.src="../assets2k/shop/ikona_auta.webp";a.prepend(img);return;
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
        category=key;townCatalogue="";lastKey="";sync();
      },"shop-"+key);
      a.dataset.shopCategory=key;a.setAttribute("aria-pressed",String(category===key));
      a.append(el("span",w[key]));categoryArt(a,key,p,time);nav.append(a);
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
  function catalogueArt(id){
    const art=canvas("market-city-art"),ctx=art.getContext("2d");
    art.width=88;art.height=58;
    const plot=({breh:1,pristav:2,okruh:3,trening:4})[id]||0;
    const district=({sever:1,juhozapad:2,juhovychod:3})[id]||0;
    function trace(color,pts){
      ctx.beginPath();ctx.moveTo(...pts[0]);for(const pt of pts.slice(1))ctx.lineTo(...pt);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    // A compact plan view for districts and plots without a standalone sprite.
    trace(plot===1||plot===2?"#63a9b0":"#b9cc9b",[[5,32],[44,12],[83,31],[45,52]]);
    trace("#719976",[[5,32],[45,52],[45,56],[5,36]]);
    trace("#547d66",[[45,52],[83,31],[83,35],[45,56]]);
    trace("#e6d2a6",[[15,31],[43,17],[72,31],[44,46]]);
    if(district){
      const roofs=["#a15e54","#9b7860","#6f8890"];
      for(const [x,y] of [[34,25],[51,30],[40,36]]){
        trace("#fcf1d5",[[x-5,y],[x+5,y],[x+5,y+6],[x-5,y+6]]);
        trace(roofs[district-1],[[x-7,y],[x,y-6],[x+7,y]]);
      }
    }else if(plot===1){
      // Three broad stepped levels of an industrial loading ramp.
      trace("#717d79",[[16,28],[40,16],[57,24],[57,29],[32,41],[16,34]]);
      trace("#b4b1a3",[[16,28],[40,16],[47,20],[23,32]]);
      trace("#96998e",[[23,33],[47,21],[53,24],[29,36]]);
      trace("#e6bc6c",[[29,37],[53,25],[58,28],[34,40]]);
    }else if(plot===2){
      // Small cargo boat and a crane on the quay.
      trace("#a58257",[[16,31],[39,19],[53,26],[29,38]]);
      ctx.beginPath();ctx.moveTo(29,30);ctx.lineTo(29,16);ctx.lineTo(52,19);
      ctx.lineTo(52,25);ctx.lineWidth=2;ctx.strokeStyle="#73583c";ctx.stroke();
      trace("#ad5d50",[[42,35],[65,24],[77,27],[72,35],[52,44],[44,41]]);
      trace("#f8e6bf",[[43,35],[63,25],[73,27],[53,38]]);
      trace("#678486",[[52,31],[60,27],[65,29],[57,34]]);
    }else if(plot===3){
      ctx.save();ctx.translate(44,32);ctx.scale(1,.48);
      ctx.beginPath();ctx.ellipse(0,0,20,20,0,0,2*Math.PI);ctx.lineWidth=7;ctx.strokeStyle="#626e6b";ctx.stroke();ctx.restore();
    }else if(plot===4){
      trace("#83ae6d",[[23,31],[43,21],[65,31],[44,42]]);
      ctx.beginPath();ctx.moveTo(33,26);ctx.lineTo(54,37);ctx.strokeStyle="#fff6de";ctx.stroke();
    }
    const overview=id==="overview";
    if(overview){
      // Keep a visible plot next to the original house, not a second house-only tab.
      trace("#9eba79",[[43,35],[61,26],[75,33],[57,43]]);
      trace("#688c61",[[50,35],[63,29],[66,31],[53,37]]);
      trace("#688c61",[[54,38],[67,32],[70,34],[57,40]]);
      trace("#f6e5bb",[[25,31],[35,25],[43,31],[43,40],[25,40]]);
      trace("#ac6655",[[22,31],[35,21],[46,31]]);
    }
    const thumb2k={
      breh:"extensions/breh_full.webp",
      pristav:"extensions/pristav_s4.webp",
      okruh:"extensions/okruh_full.webp",
      trening:"extensions/trening_full.webp",
      sever:"parcels/01_L4.webp",
      juhozapad:"parcels/15_L3.webp",
      juhovychod:"parcels/25_L3.webp",
    }[id];
    if(thumb2k && window.MESTO_DATA?.v2k && MestoOstrov.picture2k){
      MestoOstrov.picture2k(thumb2k,false).then(icon=>{
        if(!icon)return;
        const iw=icon.naturalWidth||icon.width, ih=icon.naturalHeight||icon.height;
        const sc=Math.min(82/iw,52/ih);
        const dw=iw*sc, dh=ih*sc;
        ctx.clearRect(0,0,88,58);
        ctx.drawImage(icon,(88-dw)/2,(58-dh)/2,dw,dh);
      }).catch(()=>{});
    }else if(!plot&&!district)MestoOstrov.sitePicture(overview?"06":id).then(icon=>{
      if(!icon)return;
      if(overview)ctx.drawImage(icon,0,-1,50,43);
      else {ctx.clearRect(0,0,88,58);ctx.drawImage(icon,0,0);}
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
      preview=canvas("market-town-preview");preview.width=240;preview.height=114;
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
    const key=JSON.stringify([category,st.nastavenia,p.ozdoby,townCatalogue,townCatalogue?[p.vystavba,p.mince]:null,sky.season,sky.night>=.5]);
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
  document.addEventListener("mesto:mini",e=>{
    if(e.detail==="TR" && K8Pohar.canEnter(read()))location.assign("../preteky/index.html?v=vlna4-b2");
    if(e.detail==="STD")globalThis.MestoFutbalVstup?.open(read());
  });
  document.addEventListener("mesto:cas",()=>{
    updateSky(document.getElementById("stavba-obsah"));
    if(dialog.open)sync();
  });
  return {sync,wallet,city};
}
