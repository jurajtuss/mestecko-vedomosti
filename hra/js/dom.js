"use strict";
const K16UI = (() => {
  function element(tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(text, run) {
    const b = element("button",text); b.type = "button"; b.className = "svetle"; b.onclick = run;
    return b;
  }
  function panel(dialog, title, close, helpText, onClose = () => dialog.close()) {
    const heading = element("h2",title);
    heading.id = dialog.id+"-title";
    dialog.setAttribute("aria-labelledby",heading.id);
    const help=element("p",helpText);
    help.id=dialog.id+"-help";
    help.hidden=true;
    const info=button("i",()=>{
      help.hidden=!help.hidden;
      info.setAttribute("aria-expanded",String(!help.hidden));
    });
    info.setAttribute("aria-label",MestoJazyky[dialog.lang || document.documentElement.lang].pomoc);
    info.setAttribute("aria-controls",help.id);
    info.setAttribute("aria-expanded","false");
    const header=element("header");header.append(heading,info,button(close,onClose));
    dialog.replaceChildren(header,help);
    if (!dialog.open) dialog.showModal();
  }
  return {element,button,panel};
})();
function prepareHouse({read,write,writeStrict,goHome}) {
  const $ = id => document.getElementById(id);
  const {element,button,panel} = K16UI;
  const tr = (sk,en) => hernyText(read().nastavenia,sk,en);
  const view = $("izba-kresba"), canvas = $("dom-platno"), ctx = canvas.getContext("2d");
  const selector = $("izba-volba"), dialog = $("dom-dialog"), caption = $("izba-veci");
  const roomsEn = ["Living room","Children’s room","Bedroom","Hall","Kitchen","Garden"];
  const roomIcons = {obyvacka:"🛋️", detska:"🧸", spalna:"🛏️", predsien:"🚪", kuchyna:"🍽️", zahrada:"🌻", balkon:"🪴"};
  const namesEn = {
    obyvacka:["Bookshelf","Globe","Houseplant","Chess set","Wall clock","Upright piano","Map rug","Television","Games console"],
    detska:["Desk lamp","Microscope","Telescope","Solar system model","Chalkboard","Learning poster","Building blocks"],
    spalna:["Alarm clock","Bedtime books","Starry sky","Family tree","Mirror","Room thermometer","Lavender"],
    predsien:["Seasonal calendar","Timetable","Barometer","Rock collection","Backpack with a map","Helmet and scooter","First aid kit"],
    kuchyna:["Kitchen scales","Cookbook","Measuring cups","Herbs","Fridge magnets","Fruit bowl","Sprouting seeds"],
    zahrada:["Vegetable bed","Apple tree","Birdhouse","Insect hotel","Rain gauge","Sundial","Frog pond"],
    balkon:["Flower box","Weather station","Potted tomatoes","Strawberries","Bird feeder","Bird atlas","Solar light"]
  };
  const petsSk = {psik:"Psík",macka:"Mačička",skrecok:"Škrečok",papagaj:"Papagáj",rybicky:"Rybičky v akváriu"};
  const petsEn = {skrecok:"Hamster", rybicky:"Aquarium fish",macka:"Cat",psik:"Dog",papagaj:"Parrot"};
  const colorsEn = ["Sea","Peach","Sage","Sky","Sand","Rose","Lavender","Mint","Honey","Azure","Rust","Olive","Lilac","Pearl","Teal","Apricot","Slate blue","Amber","Jade","Plum"];
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let room=null, key="", images=new Map(), layers=[], filled=null, sceneVersion=0, frame=0, selected=0;
  let preview=null, mode="", busy=false, lastNotice=0, lastTappedItem=null;
  const detailButton=$("dom-detail");
  let detailed=false, layingOut=false, layoutSeq=0, actor=null,actorKey="", light=null, intensity=0, homeImage=null, pendingFocus=null;
  let homeArtCanvas=null, homeArtRect=null, homeArtBadgePos=null;
  const positions = new Map();
  if (typeof MestoDomInterakcie !== "undefined") {
    MestoDomInterakcie.bind({
      read,
      write: writeStrict || write,
      goTown: () => document.querySelector('#interier [data-akcia="mesto"]')?.click(),
    });
  }
  function name(o) {
    const i = room.veci.indexOf(o);
    if (i >= 0) return tr(o.nazov,namesEn[room.id][i]);
    const petId = room.zvieratko.id;
    const base = tr(petsSk[petId],petsEn[petId]);
    const custom = HouseRules.petName ? HouseRules.petName(read().priebeh, petId) : "";
    return custom ? base + " · " + custom : base;
  }
  function renderInteractions(highlightKey = null) {
    const strip = $("dom-interakcia-pas");
    if (!strip || !room || typeof MestoDomInterakcie === "undefined") return;
    const st = read();
    if (!st) return;
    const p = st.priebeh, h = HouseRules.home(p);
    const code = kodRozhrania(st.nastavenia);
    const pills = [];
    if (room.id === "obyvacka" && typeof MestoAtelier !== "undefined" && MestoAtelier.hasEarlyAccess(st)) {
      const at = MestoAtelier.textFor(code);
      const ab = button(`🎨 ${at.wallAction} · ${at.wallVerb}`, () => MestoAtelier.open("picture"));
      ab.className = "dom-interakcia-pilulka" + (highlightKey === "home-art" ? " aktivna" : "");
      ab.dataset.domAkcia = "home-art";
      pills.push(ab);
    }
    for (const o of room.veci) {
      if (p.veci?.includes(o.idUlozenia) && MestoDomInterakcie.isInteractive(o.idUlozenia)) {
        const keyId = "item:" + o.idUlozenia;
        const verb = MestoDomInterakcie.itemActionLabel ? MestoDomInterakcie.itemActionLabel(o.idUlozenia, code) : "";
        const label = verb ? `${MestoDomInterakcie.ITEM_ICONS[o.idUlozenia]} ${MestoDomInterakcie.itemLabel(o.idUlozenia, code)} · ${verb}` : `${MestoDomInterakcie.ITEM_ICONS[o.idUlozenia]} ${MestoDomInterakcie.itemLabel(o.idUlozenia, code)}`;
        const b = button(label, () => MestoDomInterakcie.openItem(o.idUlozenia));
        b.className = "dom-interakcia-pilulka" + (highlightKey === keyId ? " aktivna" : "");
        b.dataset.domAkcia = keyId;
        pills.push(b);
      }
    }
    const pet = room.zvieratko;
    if (pet && h.activated && h.pets.includes(pet.id)) {
      const keyId = "pet:" + pet.id;
      const custom = HouseRules.petName(p, pet.id);
      const treats = HouseRules.petTreats(p);
      const walking = HouseRules.walkPet(p) === pet.id;
      const parts = [MestoDomInterakcie.PET_ICONS[pet.id] || "🐾", custom || MestoDomInterakcie.petLabel(pet.id, code)];
      const pVerb = MestoDomInterakcie.petActionLabel ? MestoDomInterakcie.petActionLabel(code) : "";
      if (pVerb) parts.push("· " + pVerb);
      if (walking) parts.push("🚶");
      if (treats > 0) parts.push("🦴" + treats);
      const b = button(parts.join(" "), () => MestoDomInterakcie.openPet(pet.id, () => {
        if (actor && !media.matches) actor.react?.();
      }));
      b.className = "dom-interakcia-pilulka dom-interakcia-zviera" + (highlightKey === keyId ? " aktivna" : "");
      b.dataset.domAkcia = keyId;
      pills.push(b);
    }
    strip.hidden = !pills.length;
    strip.replaceChildren(...pills);
  }
  function layout(reset=false) {
    if (!room || !view.clientWidth || !view.clientHeight) return;
    const seq = ++layoutSeq;
    layingOut = true;
    const w=view.clientWidth, h=view.clientHeight;
    const overview=Math.min(w/room.sirka,h/room.vyska);
    const detailScale=Math.min(h/room.vyska,overview*2.5);
    const canEnlarge=detailScale>overview*1.02;
    const scale=detailed && canEnlarge ? detailScale : overview;
    canvas.style.width=(room.sirka*scale)+"px";
    canvas.style.height=(room.vyska*scale)+"px";
    detailButton.hidden=!canEnlarge;
    detailButton.textContent=detailed ? tr("Celá izba","Whole room") : tr("Priblížiť","Zoom in");
    detailButton.setAttribute("aria-pressed",String(detailed && canEnlarge));
    if (reset && scale>overview) {
      let focus=positions.get(room.pozadie) ?? (room.vyrez.x+room.vyrez.sirka/2)*room.vyska/room.vyrez.vyskaPlatna;
      const st=read();
      const home=st ? HouseRules.home(st.priebeh) : null;
      if (pendingFocus && pendingFocus.roomId===room.id) {
        const target=pendingFocus.petId && room.zvieratko?.id===pendingFocus.petId
          ? room.zvieratko.zviera
          : room.veci.find(o=>o.idUlozenia===pendingFocus.itemId);
        if (target) focus=(target.x+target.w/2);
      } else if (!positions.has(room.pozadie) && room.zvieratko && home?.activated && home.pets.includes(room.zvieratko.id)) {
        const plan = typeof HousePets !== "undefined" ? HousePets.plan(room) : null;
        focus = plan?.path?.zone
          ? (plan.path.zone[0] + plan.path.zone[2]) / 2
          : room.zvieratko.zviera.x + room.zvieratko.zviera.w / 2;
      }
      view.scrollLeft=Math.max(0,Math.min(view.scrollWidth-w,focus*scale-w/2));
    }
    setTimeout(() => { if (layoutSeq === seq) layingOut = false; }, 60);
  }
  view.onscroll=()=>{
    if(!layingOut && room && detailed && view.scrollWidth>view.clientWidth+1){
      const scale=canvas.getBoundingClientRect().width/room.sirka;
      if(scale)positions.set(room.pozadie,(view.scrollLeft+view.clientWidth/2)/scale);
    }
  };
  detailButton.onclick=()=>{detailed=!detailed;layout(true);};
  // A small light map covers the whole painting, including collected items and moving pets.
  // Coordinates follow the artwork, so light stays in place when the player zooms or pans.
  function makeLightMap(r, items) {
    const map=element("canvas");
    map.width=384; map.height=Math.round(map.width*r.vyska/r.sirka);
    const light=map.getContext("2d");
    light.scale(map.width,map.height);
    function pool(x,y,rx,ry,color) {
      light.save();
      light.translate(x,y); light.scale(rx,ry);
      const glow=light.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,"rgba("+color+",1)");
      glow.addColorStop(.42,"rgba("+color+",.72)");
      glow.addColorStop(1,"rgba("+color+",0)");
      light.fillStyle=glow; light.fillRect(-1,-1,2,2);
      light.restore();
    }
    if(r.id==="zahrada" || r.id==="balkon") {
      const sky=light.createLinearGradient(0,0,0,1);
      sky.addColorStop(0,r.noc?"#8896ba":"#202f59");
      sky.addColorStop(r.noc ? .44 : .24,r.noc?"#7586ac":"#384b70");
      sky.addColorStop(1,"#526687");
      light.fillStyle=sky; light.fillRect(0,0,1,1);
      pool(.07,.59,.30,.52,"117,104,99");
    } else {
      light.fillStyle="#545770"; light.fillRect(0,0,1,1);
      const windowX={obyvacka:.13,detska:.16,spalna:.14,predsien:.15,kuchyna:.26}[r.id];
      pool(windowX,.36,.46,.80,"72,111,174");
      pool(.84,.40,.49,.73,"162,132,108");
    }
    const lamp=items.find(o=>o.id==="lampa" || o.id==="solarna-lampa");
    if(lamp)pool((lamp.x+lamp.w*.5)/r.sirka,(lamp.y+lamp.h*.30)/r.vyska,.20,.35,"238,190,126");
    return map;
  }
  function addStars(d,r,night) {
    if(r.id!=="zahrada" && r.id!=="balkon")return;
    // These bounds lie in the open sky in all five outdoor paintings.
    const top=r.id==="balkon" ? .39 : .19;
    const left=r.id==="balkon" ? .34 : .46;
    let seed=137;
    const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    d.save();
    d.fillStyle="#e1ecff";
    for(let i=0;i<(r.id==="balkon"?42:21);i++) {
      const x=(left+random()*(.99-left))*r.sirka, y=(.012+random()*(top-.012))*r.vyska;
      const radius=(.00045+random()*.00085)*r.sirka;
      d.globalAlpha=night*night*(.24+random()*.53);
      d.beginPath(); d.arc(x,y,radius,0,2*Math.PI); d.fill();
    }
    d.restore();
  }
  function litImage(source,map,night,object) {
    const lit=element("canvas");
    lit.width=source.width; lit.height=source.height;
    const d=lit.getContext("2d");
    d.drawImage(source,0,0);
    d.globalAlpha=night;
    d.globalCompositeOperation="multiply";
    d.drawImage(map,-(object?.x || 0),-(object?.y || 0),room.sirka,room.vyska);
    d.globalCompositeOperation="screen"; d.fillStyle="#0a1225";
    d.fillRect(0,0,lit.width,lit.height);
    d.globalAlpha=1;
    if(object) {
      d.globalCompositeOperation="destination-in"; d.drawImage(source,0,0);
    } else {
      d.globalCompositeOperation="source-over"; addStars(d,room,night);
    }
    return lit;
  }
  function paint(dt) {
    if(!filled || !room || document.hidden) return;
    ctx.drawImage(filled,0,0);
    if(actor){
      actor.advance(dt,media.matches);
      const idx=layers.findIndex(l=>l.o===room.zvieratko.zviera);
      const moving=layers[idx];
      if(moving?.floors){
        // Move only the animal. Never reorder unrelated items against each other.
        let pos=idx;
        for(let i=0;i<layers.length;i++){
          const o=layers[i].o;
          if(!moving.floors[o.id])continue;
          if(actor.depth>=o.y+o.h && i>idx)pos=Math.max(pos,i);
          if(actor.depth<o.y+o.h && i<idx)pos=Math.min(pos,i);
        }
        if(pos!==idx){layers.splice(idx,1);layers.splice(pos,0,moving);}
      }
    }
    const t=performance.now()/1000;
    for(const layer of layers) {
      const o=layer.o, p=room.zvieratko;
      if(actor && o===p.zviera){
        actor.draw(ctx,light,intensity,room,homeImage);
        layer.bounds=actor.bounds;
        continue;
      }
      let x=o.x,y=o.y,w=o.w,h=o.h;
      if(p && o===p.zviera && !media.matches) {
        const v=Math.sin(t*1.7);
        if(p.pohyb==="swim"){x+=Math.sin(t*.85)*6;y+=Math.sin(t*1.3)*2;}
        else {const scale=1+v*(p.pohyb==="perch"?.02:.012);y+=h*(1-scale);h*=scale;}
      }
      layer.bounds=[x,y,w,h]; ctx.drawImage(layer.image,x,y,w,h);
    }
    const rad=Math.max(18,Math.min(34,Math.round(Math.min(room.sirka,room.vyska)*0.032)));
    for(const layer of layers){
      if(!layer.badgeIcon || !layer.bounds){layer.badgePos=null;continue;}
      const [bx,by,bw,bh]=layer.bounds;
      const rx=layer.badgeKind==="pet"?bx+bw*0.5:bx+bw*0.84;
      const ry=layer.badgeKind==="pet"?by-rad*0.9:by+Math.max(rad*0.65,bh*0.14);
      const cx=Math.max(rad+6,Math.min(room.sirka-rad-6,rx));
      const cy=Math.max(rad+6,Math.min(room.vyska-rad-6,ry));
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx,cy,rad+2,0,Math.PI*2);
      ctx.fillStyle="rgba(255,249,232,0.92)";
      ctx.fill();
      ctx.lineWidth=Math.max(2,Math.round(rad*0.12));
      ctx.strokeStyle="#c99333";
      ctx.stroke();
      ctx.font=Math.round(rad*1.12)+"px system-ui,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
      ctx.textAlign="center";
      ctx.textBaseline="middle";
      ctx.fillStyle="#173c39";
      ctx.fillText(layer.badgeIcon,cx,cy+Math.round(rad*0.04));
      ctx.restore();
      layer.badgePos=[cx,cy,rad];
    }
    if(homeArtCanvas && homeArtRect){
      const [fx,fy,fw,fh]=homeArtRect;
      ctx.drawImage(homeArtCanvas,fx,fy,fw,fh);
      const bx=Math.min(room.sirka-rad-6,fx+fw-rad*0.25);
      const by=Math.max(rad+6,fy+rad*0.25);
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx,by,rad+2,0,Math.PI*2);
      ctx.fillStyle="rgba(255,249,232,0.92)";
      ctx.fill();
      ctx.lineWidth=Math.max(2,Math.round(rad*0.12));
      ctx.strokeStyle="#c99333";
      ctx.stroke();
      ctx.font=Math.round(rad*1.12)+"px system-ui,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
      ctx.textAlign="center";
      ctx.textBaseline="middle";
      ctx.fillStyle="#173c39";
      ctx.fillText("🎨",bx,by+Math.round(rad*0.04));
      ctx.restore();
      homeArtBadgePos=[bx,by,rad];
    }else{homeArtBadgePos=null;}
    if(actor && window.K16_PET_DEBUG)actor.debug(ctx);
  }
  function animate() {
    cancelAnimationFrame(frame);
    if(!room || !filled || document.hidden) return;
    let last=-Infinity;
    const moves=room.zvieratko && layers.some(l=>l.o===room.zvieratko.zviera) && !media.matches;
    function tick(now){
      if(now-last>=(actor?15:50)){
        paint(last===-Infinity?0:Math.min(.05,(now-last)/1000));
        last=now;
      }
      if(moves)frame=requestAnimationFrame(tick);
    }
    tick(performance.now());
  }
  function load(src) {
    return new Promise((ok,fail)=>{
      const im=new Image();im.onload=()=>ok([src,im]);im.onerror=()=>fail(Error(src));
      const v=src.startsWith("animacia/")
        ? "?v=3"
        : (src.startsWith("L2/") && (src.endsWith("/pozadie.webp") || src.endsWith("/maska.png"))
          ? "?v=l2-interier-20261228-1"
          : "");
      im.src=window.K16_IMAGES?.[src] || "dom/"+src+v;
    });
  }
  async function scene(night) {
    const p=read().priebeh,h=HouseRules.home(p);
    const items=room.veci.filter(o=>p.veci?.includes(o.idUlozenia));
    const pet=room.zvieratko;
    const owned=pet && h.activated && h.pets.includes(pet.id);
    const motion=owned ? HousePets.plan(room,items) : null;
    const poseKey=JSON.stringify([room.pozadie,owned,items.map(o=>o.subor)]);
    if(owned)items.push(pet.domov,pet.zviera);
    const bg=room.pozadie, nightBg=night>0 ? room.noc : null;
    const color=preview ?? h.paint[room.id] ?? "";
    const artSig=(room.id==="obyvacka" && typeof AtelierRules!=="undefined") ? AtelierRules.homePictureSignature(p) : "";
    const nextKey=JSON.stringify([bg,night,color,artSig,items.map(i=>i.subor)]);
    if(nextKey===key) return;
    key=nextKey;
    const version=++sceneVersion;
    // Retain the current frame while the same room changes lighting.
    if(!images.has(bg)){
      filled=null;cancelAnimationFrame(frame);layers=[];actor=light=homeImage=null;
    }
    if(canvas.width!==room.sirka)canvas.width=room.sirka;
    if(canvas.height!==room.vyska)canvas.height=room.vyska;
    // Only the original illustration is required to open and interact with a room.
    // Start the optional atlas afterwards, so it cannot starve the background on mobile.
    const asset=motion?.art.src;
    const cached=asset && images.get(asset);
    const needs=[bg,...(nightBg?[nightBg]:[]),...(color && room.maska?[room.maska]:[]),
      ...items.filter(o=>!cached || o!==pet.zviera).map(i=>i.subor)];
    try {
      const loaded=await Promise.all(needs.map(f=>images.has(f)?[f,images.get(f)]:load(f)));
      if(version!==sceneVersion) return;
      images=new Map(loaded);filled=images.get(bg);
      if(nightBg) {
        const outside=element("canvas"); outside.width=room.sirka; outside.height=room.vyska;
        const d=outside.getContext("2d"); d.drawImage(filled,0,0);
        d.globalAlpha=night; d.drawImage(images.get(nightBg),0,0); filled=outside;
      }
      if(color && room.maska) {
        const dest=element("canvas"),mask=element("canvas");dest.width=mask.width=room.sirka;dest.height=mask.height=room.vyska;
        const m=mask.getContext("2d");m.fillStyle=color;m.fillRect(0,0,mask.width,mask.height);m.globalCompositeOperation="destination-in";m.drawImage(images.get(room.maska),0,0);
        const d=dest.getContext("2d");d.drawImage(filled,0,0);d.globalCompositeOperation="color";d.globalAlpha=.88;d.drawImage(mask,0,0);filled=dest;
      }
      const lightMap=night>0 ? makeLightMap(room,items) : null;
      if(lightMap)filled=litImage(filled,lightMap,night);
      light=lightMap;intensity=night;homeImage=null;
      if(!cached || actorKey!==poseKey)actor=null;
      const hasDomUi=typeof MestoDomInterakcie!=="undefined";
      const badgeFor=o=>{
        if(!hasDomUi)return null;
        if(owned && o===pet?.zviera)return {badgeKind:"pet",badgeIcon:MestoDomInterakcie.PET_ICONS[pet.id]||"🐾"};
        if(o?.idUlozenia && p.veci?.includes(o.idUlozenia) && MestoDomInterakcie.isInteractive(o.idUlozenia))
          return {badgeKind:"item",badgeIcon:MestoDomInterakcie.ITEM_ICONS[o.idUlozenia]||"✨"};
        return null;
      };
      layers=items.sort((a,b)=>a.z-b.z).map(o=>{
        const meta=badgeFor(o);
        if(cached && o===pet.zviera)return {o,...(meta||{})};
        const raw=images.get(o.subor);
        const image=lightMap ? litImage(raw,lightMap,night,o) : raw;
        if(o===pet?.domov)homeImage=image;
        return {o,image,bits:Uint8Array.from(atob(o.hit),c=>c.charCodeAt(0)),bounds:[o.x,o.y,o.w,o.h],...(meta||{})};
      });
      if(room.id==="obyvacka" && typeof AtelierRules!=="undefined"){
        const aSt=AtelierRules.readState(p);
        const fx=Math.round(room.sirka*0.775), fy=Math.round(room.vyska*0.125);
        const fw=Math.round(room.sirka*0.140), fh=Math.round(room.vyska*0.180);
        const ac=element("canvas"); ac.width=fw; ac.height=fh;
        const ag=ac.getContext("2d");
        const pic=aSt.gallery.find(g=>g.id===aSt.activeArtId) || aSt.gallery[0];
        AtelierRules.drawPictureCanvas(ag,pic,0,0,fw,fh,!aSt.hangInHome);
        homeArtCanvas=lightMap ? litImage(ac,lightMap,night,{x:fx,y:fy,w:fw,h:fh}) : ac;
        homeArtRect=[fx,fy,fw,fh];
        canvas.dataset.homeArt=aSt.hangInHome ? aSt.activeArtId : "empty";
      }else{
        homeArtCanvas=null; homeArtRect=null; homeArtBadgePos=null;
        delete canvas.dataset.homeArt;
      }
      canvas.dataset.domBadges=String(layers.filter(l=>Boolean(l.badgeIcon)).length + (homeArtRect ? 1 : 0));
      if(!cached)animate();
      if(!asset)return;
      const atlas=cached || (await load(asset).catch(()=>null))?.[1];
      if(!atlas || version!==sceneVersion)return;
      // Do not change any shared scene state until the optional layer is ready.
      if(!actor){
        try {actor=HousePets.create(motion,atlas);}
        catch(error){
          if(!cached)return; // Keep a working static room on a decode/readback error.
          throw error;
        }
      }
      actorKey=poseKey;
      images.set(asset,atlas);
      images.delete(pet.zviera.subor);
      const index=layers.findIndex(l=>l.o===pet.zviera);
      const petMeta=badgeFor(pet.zviera);
      const petLayer={o:pet.zviera,bounds:actor.bounds,floors:motion.path.feet,...(petMeta||{})};
      layers[index]=petLayer;
      // Keep the rear of the cage (including the perch) behind the bird.
      if(motion.path.perch){
        layers.splice(index,1);
        layers.splice(layers.findIndex(l=>l.o===pet.domov)+1,0,petLayer);
      }
      canvas.dataset.domBadges=String(layers.filter(l=>Boolean(l.badgeIcon)).length + (homeArtRect ? 1 : 0));
      animate();
    } catch {if(version===sceneVersion){key="";caption.textContent=tr("Izbu sa nepodarilo načítať.","The room could not be loaded.");}}
  }
  function renderHouse(detail) {
    const p=read().priebeh,h=HouseRules.home(p);
    if(detail.obrazovka!=="dom") {
      if(room){++sceneVersion;cancelAnimationFrame(frame);room=null;key="";images.clear();layers=[];filled=actor=light=homeImage=null;}
    } else {
      if(typeof K16_ART==="undefined"){
        caption.textContent=tr("Načítavam izbu…","Loading room…");
        if(typeof MestoBanky!=="undefined"&&MestoBanky.ensureDom){
          MestoBanky.ensureDom().then(()=>{
            if(document.body.dataset.pohlad==="dom")renderHouse({obrazovka:"dom"});
          }).catch(()=>{
            if(document.body.dataset.pohlad==="dom")caption.textContent=tr("Izbu sa nepodarilo načítať.","The room could not be loaded.");
          });
        }
        return;
      }
      const entries=K16_ART.miestnosti.filter(r=>r.uroven===h.level);
      if(pendingFocus){
        const reqIdx=entries.findIndex(r=>r.id===pendingFocus.roomId);
        if(reqIdx>=0)selected=reqIdx;
      }
      if(selected>=entries.length)selected=0;
      const next=entries[selected], changed=room!==next;
      if(changed){
        caption.textContent="";preview=null;
        const portrait=view.clientHeight>view.clientWidth || (view.clientHeight===0 && window.innerHeight>window.innerWidth);
        detailed=portrait;
      }
      room=next;
      while(selector.children.length>entries.length)selector.lastElementChild.remove();
      entries.forEach((entry,i)=>{
        let choice=selector.children[i];
        if(!choice){
          choice=button("",()=>{selected=i;rerender();});
          const icon=element("span");
          icon.setAttribute("aria-hidden","true");
          choice.append(icon,element("span"));
          selector.append(choice);
        }
        choice.firstChild.textContent=roomIcons[entry.id];
        choice.lastChild.textContent=tr(entry.nazov,entry.id==="balkon"?"Balcony":roomsEn[i]);
        choice.setAttribute("aria-pressed",String(i===selected));
      });
      const houseWords={sk:"Dom",en:"House",de:"Haus",ru:"Дом","zh-Hans":"小屋",ja:"いえ",hi:"घर"};
      const hCode=kodRozhrania(read().nastavenia);
      $("dom-level").textContent="🏠 "+(houseWords[hCode]||houseWords.en)+" L"+h.level+" · "+HouseRules.collection(p).length+"/44";
      $("dom-level").setAttribute("aria-label",tr("Úroveň domu","House level")+" "+h.level+", "+(kodRozhrania(read().nastavenia)==="sk" ? "počet získaných vecí: "+HouseRules.collection(p).length+" zo 44" : HouseRules.collection(p).length+" "+tr("vecí zo 44","of 44 items")));
      $("dom-farby").hidden=!room.maska;$("dom-farby").textContent=tr("Farby stien","Wall colours");
      $("dom-prerob").hidden=!HouseRules.eligible(p);$("dom-prerob").textContent=tr("Prerobiť dom","Renovate my house");
      $("dom-zoznam").textContent=tr("Veci v izbe","Items in this room");
      const shelf=$("dom-trofeje");
      if(shelf){
        const code=kodRozhrania(read().nastavenia);
        const mot=typeof MestoMotivacia!=="undefined"?MestoMotivacia:null;
        const owned=mot?mot.ownedTrophies(p):[];
        const ownedItems=owned.length?mot.TROFEJE.filter(t=>owned.includes(t.id)):[];
        if(ownedItems.length){
          shelf.hidden=false;
          shelf.setAttribute("aria-label",mot.textFor(code).trophiesTitle);
          shelf.replaceChildren(...ownedItems.map(trf=>{
            const label=trf.names[code]||trf.names.en;
            const b=button(trf.icon,()=>{caption.textContent=trf.icon+" "+label;});
            b.className="dom-trofej-odznak";
            b.title=label;
            b.setAttribute("aria-label",label);
            return b;
          }));
        }else{
          shelf.hidden=true;
          shelf.replaceChildren();
        }
      }
      scene(MestoCas.here().night);layout(changed || Boolean(pendingFocus));
      renderInteractions();
      if(pendingFocus && pendingFocus.roomId===room.id){
        const target=pendingFocus.petId && room.zvieratko?.id===pendingFocus.petId
          ? room.zvieratko.zviera
          : room.veci.find(o=>o.idUlozenia===pendingFocus.itemId);
        if(target)focusItem(target);
        pendingFocus=null;
      }
    }
    if(h.notice && lastNotice!==h.level && !dialog.open && !$("rodic-dialog").open){
      lastNotice=h.level;offer(true);
    }
  }
  const rerender=()=>renderHouse({obrazovka:room?"dom":"hra",mesto:MestoStavba.view(read().priebeh)});
  function focusItem(o){
    const focus=actor && o===room.zvieratko.zviera?actor.x:o.x+o.w/2;
    caption.textContent=name(o);
    if(o===room.zvieratko?.zviera)renderInteractions("pet:"+room.zvieratko.id);
    else if(o?.idUlozenia && typeof MestoDomInterakcie!=="undefined" && MestoDomInterakcie.isInteractive(o.idUlozenia))renderInteractions("item:"+o.idUlozenia);
    if(detailed)positions.set(room.pozadie,focus);
    layout(true);
    if(view.scrollWidth>view.clientWidth){
      const visible=canvas.getBoundingClientRect().width;
      view.scrollLeft=Math.max(0,Math.min(view.scrollWidth-view.clientWidth,focus*visible/room.sirka-view.clientWidth/2));
    }
  }
  let start=null,dragged=false,touch=false;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary){dragged=true;return;}
    touch=e.pointerType==="touch";dragged=false;start=[e.clientX,e.clientY];
  };
  canvas.onpointermove=e=>{
    if(start && Math.hypot(e.clientX-start[0],e.clientY-start[1])>10)dragged=true;
  };
  canvas.onpointercancel=()=>{start=null;dragged=true;};
  canvas.onpointerup=e=>{canvas.onpointermove(e);start=null;};
  canvas.onclick=e=>{
    if(!room || (dragged && e.detail))return;
    const b=canvas.getBoundingClientRect(),scale=b.width/canvas.width;
    const px=(e.clientX-b.left)/scale,py=(e.clientY-b.top)*canvas.height/b.height;
    const pet=room.zvieratko;
    const finger=touch || e.pointerType==="touch";
    touch=false;
    if(homeArtRect && typeof MestoAtelier!=="undefined" && MestoAtelier.hasEarlyAccess(read())){
      const [fx,fy,fw,fh]=homeArtRect;
      const onBadge=homeArtBadgePos && Math.hypot(px-homeArtBadgePos[0],py-homeArtBadgePos[1])<=homeArtBadgePos[2]+6;
      const onFrame=px>=fx && px<=fx+fw && py>=fy && py<=fy+fh;
      if(onBadge || onFrame){
        renderInteractions("home-art");
        MestoAtelier.open("picture");
        return;
      }
    }
    if(typeof MestoDomInterakcie!=="undefined"){
      for(let n=layers.length-1;n>=0;n--){
        const l=layers[n],o=l.o,bp=l.badgePos;
        if(!bp || !l.badgeKind)continue;
        if(Math.hypot(px-bp[0],py-bp[1])<=bp[2]+6){
          if(l.badgeKind==="pet" && pet){
            caption.textContent=name(pet.zviera);
            if(actor && !media.matches)actor.react?.(px,py);
            lastTappedItem=null;
            renderInteractions("pet:"+pet.id);
            MestoDomInterakcie.openPet(pet.id,()=>{if(actor && !media.matches)actor.react?.();});
            return;
          }
          if(l.badgeKind==="item" && o?.idUlozenia){
            caption.textContent=name(o);
            lastTappedItem=o.idUlozenia;
            renderInteractions("item:"+o.idUlozenia);
            MestoDomInterakcie.openItem(o.idUlozenia);
            return;
          }
        }
      }
    }
    let near=false,fishPixel=false;
    for(let n=layers.length-1;n>=0;n--){
      const l=layers[n],o=l.o,[x,y,w,h]=l.bounds;
      const isPet=o===pet?.zviera;
      const cx=Math.floor((px-x)*o.w/w),cy=Math.floor((py-y)*o.h/h),i=cy*o.w+cx;
      const exact=actor && isPet?actor.hit(px,py):
        cx>=0 && cy>=0 && cx<o.w && cy<o.h && (l.bits[i>>3]&(1<<(i%8)));
      if(exact){
        if(!actor && o===pet?.domov && pet.id==="papagaj")continue;
        const hitPet=(isPet && actor) || (o===pet?.domov && fishPixel && actor);
        caption.textContent=o===pet?.domov?(fishPixel?name(pet.zviera):""):name(o);
        if(hitPet){
          if(!media.matches)actor.react?.(px,py);
          lastTappedItem=null;
          renderInteractions("pet:"+pet.id);
        }else if(o?.idUlozenia && typeof MestoDomInterakcie!=="undefined" && MestoDomInterakcie.isInteractive(o.idUlozenia)){
          const same=lastTappedItem===o.idUlozenia;
          lastTappedItem=o.idUlozenia;
          renderInteractions("item:"+o.idUlozenia);
          if(same)MestoDomInterakcie.openItem(o.idUlozenia);
        }else{
          lastTappedItem=null;
          renderInteractions();
        }
        return;
      }
      if(isPet && actor && finger){
        near=actor.near(px,py,scale);
        // A touch synthesized as a mouse click may lose subpixel coordinates.
        // On small tanks sample the tapped CSS pixel only. Empty water stays inert.
        if(actor.fish && scale<1){
          const x0=Math.floor(e.clientX)-b.left,y0=Math.floor(e.clientY)-b.top;
          for(let i=0;i<3 && !fishPixel;i++)for(let j=0;j<3;j++){
            if(actor.hit((x0+(i+.5)/3)/scale,(y0+(j+.5)/3)*canvas.height/b.height)){
              fishPixel=true;break;
            }
          }
        }
      }
    }
    if(near||fishPixel){
      caption.textContent=name(pet.zviera);
      if(actor && !media.matches)actor.react?.(px,py);
      lastTappedItem=null;
      renderInteractions("pet:"+pet.id);
    }else{
      caption.textContent="";
      lastTappedItem=null;
      renderInteractions();
    }
  };
  function open(title,type,helpText) {
    mode=type;
    const onClose=type==="celebrate" ? ()=>finishCelebration(false) : undefined;
    panel(dialog,title,tr("Zavrieť","Close"),helpText,onClose);
  }
  async function finishCelebration(showPrice) {
    if(busy || mode!=="celebrate") return;
    busy=true;
    const level=lastNotice;
    try {
      await write(st=>{
        const h=HouseRules.home(st.priebeh);
        if(!h.notice || h.level!==level) return null;
        st.priebeh.dom06={...h,notice:false};
        return st.priebeh;
      });
      if(showPrice && HouseRules.eligible(read().priebeh)) offer(false);
      else dialog.close();
    } finally {
      busy=false;
    }
  }
  function offer(first=false) {
    const p=read().priebeh,h=HouseRules.home(p);
    if(!HouseRules.eligible(p))return;
    const level=h.level,price=HOUSE_SETTINGS.renovation[level-1];
    if(first){
      open(tr("Máš už 31 vecí!","You have 31 items!"),"celebrate",
        tr("Ak chceš doplniť zbierku až na 44 vecí, vyber Zbierať ďalej. Tlačidlo Prerobiť dom ti najprv ukáže cenu. Nájdeš ho v dome aj neskôr.",
           "Choose Keep collecting if you want to find all 44 items. Renovate my house shows you the price first. You can also find it in your house later."));
      dialog.append(element("p",tr("Môžeš zbierať ďalej alebo prerobiť svoj dom.","You can keep collecting or renovate your house.")),
        button(tr("Zbierať ďalej","Keep collecting"),()=>finishCelebration(false)),button(tr("Prerobiť dom","Renovate my house"),()=>finishCelebration(true)));
      return;
    }
    const title=tr("Prerobiť dom","Renovate my house");
    if(!Number.isInteger(price)){
      open(title,"offer",tr("Ponuku môžeš zavrieť a ďalej zbierať veci do domu.",
                           "You can close this offer and keep collecting items for your house."));
      dialog.append(element("p",tr("Cena prerábky ešte čaká na schválenie.","The renovation price is awaiting approval.")));return;
    }
    const missing=price-(p.mince || 0);
    open(title,"offer",missing>0
      ? tr("Pri položke Chýbajúce mince vidíš, koľko ešte potrebuješ. Ponuku môžeš zavrieť a vrátiť sa, keď budeš mať dosť mincí.",
           "Coins still needed shows how much more you need. You can close the offer and come back when you have enough coins.")
      : tr("Tlačidlom Potvrdiť prerábku zaplatíš uvedenú cenu a dom sa posunie o jednu úroveň. Veci na novej úrovni začneš zbierať od nuly. Ak chceš zbierať ďalej na tejto úrovni, vyber Zavrieť.",
           "Choose Confirm renovation to pay the price shown and move your house up one level. You'll start collecting items from zero on the new level. Choose Close to keep collecting on this level."));
    dialog.append(element("p",tr("Cena prerábky","Renovation price")+" · "+pocetMinci(price,kodRozhrania(read().nastavenia))),
      element("p",tr("Všetky veci tejto úrovne sa stratia. Na novej úrovni začneš s prázdnym domom. Kúpené farby ostanú.","All items from this level will be lost. Your next level starts with an empty house. Purchased colours stay.")));
    if(h.pets.length)dialog.append(element("p",tr("Získané zvieratká ti ostanú.","You keep your pets.")));
    if(missing>0)dialog.append(element("p",tr("Chýbajúce mince","Coins still needed")+" · "+missing.toLocaleString(dialog.lang || "sk")));
    else dialog.append(button(tr("Potvrdiť prerábku","Confirm renovation"),async()=>{
      if(busy)return;busy=true;
      try{await write(st=>HouseRules.renovate(st,level,price));if(HouseRules.home(read().priebeh).level>level){dialog.close();goHome();}else offer();}
      finally{busy=false;}
    }));
  }
  function palette() {
    const p=read().priebeh,h=HouseRules.home(p),level=h.level,id=room.id;
    let chosen=preview ?? h.paint[id] ?? "";
    open(tr("Farby stien","Wall colours"),"paint",
      tr("Vyber farbu a pozri sa na steny. Náhľad je zadarmo. Novú farbu kúpiš do tejto izby za 100 mincí. Pôvodnú farbu aj farby, ktoré už v tejto izbe máš kúpené, môžeš použiť zadarmo. Tlačidlom Zavrieť náhľad zrušíš.",
         "Choose a colour to see it on the walls. The preview is free. A new colour costs 100 coins for this room. You can apply the original colour or a colour you already own for this room for free. Choose Close to cancel the preview."));
    const select=element("select");select.setAttribute("aria-label",tr("Farba","Colour"));
    select.add(new Option(tr("Pôvodná farba","Original colour"),""));
    K16_ART.paleta.slice(0,5+3*level).forEach(([label,color],i)=>select.add(new Option(tr(label,colorsEn[i]),color)));
    select.value=chosen;const note=element("p");
    const apply=button("",async()=>{if(busy)return;busy=true;try{await write(st=>HouseRules.applyColor(st,level,id,chosen));if((HouseRules.home(read().priebeh).paint[id] || "")===chosen)dialog.close();else update();}finally{busy=false;}});
    function update(){
      chosen=select.value;preview=chosen;rerender();
      const paid=chosen && !(h.bought[id]||[]).includes(chosen);
      note.textContent=paid?tr("Náhľad je zadarmo. Nová farba do tejto izby stojí 100 mincí.","Preview is free. A new colour for this room costs 100 coins."):tr("Použitie tejto farby je zadarmo.","You can use this colour for free.");
      const wallet=read().priebeh.mince || 0;
      const code=kodRozhrania(read().nastavenia);
      note.textContent+=" "+(code==="sk" || code==="en" ? tr("Zostatok: "+pocetMinci(wallet,"sk")+".","Your balance is "+wallet+" coins.")
        : tr("Zostatok","Balance")+" · "+pocetMinci(wallet,code));
      apply.disabled=Boolean(paid && wallet<100);
      apply.textContent=apply.disabled?tr("Chýbajúce mince","Coins needed")+" · "+(100-wallet).toLocaleString(dialog.lang || "sk"):paid?tr("Kúpiť za 100 mincí","Buy for 100 coins"):tr("Použiť farbu","Apply colour");
    }
    select.onchange=update;dialog.append(select,note,apply);update();
  }
  $("dom-zoznam").onclick=()=>{
    const p=read().priebeh;const items=room.veci.filter(o=>p.veci?.includes(o.idUlozenia));const pet=room.zvieratko,h=HouseRules.home(p);
    if(pet && h.activated && h.pets.includes(pet.id))items.push(pet.zviera);
    open(tr("Veci v izbe","Items in this room"),"items",items.length
      ? tr("Vyber zo zoznamu názov. Zoznam sa zavrie a názov uvidíš pod izbou. V priblíženom pohľade sa izba posunie k vybratej veci.",
           "Choose a name from the list. The list will close and the name will appear below the room. If you're zoomed in, the view will move to the item.")
      : tr("Keď získaš prvú vec do tejto izby, nájdeš ju v tomto zozname. Zatiaľ môžeš zoznam zavrieť a pozrieť si inú izbu.",
           "When you earn your first item for this room, you'll find it in this list. For now, you can close the list and explore another room."));
    if(!items.length)dialog.append(element("p",tr("Za správnu odpoveď na bonusovú otázku môžeš získať vec do tejto izby.","A correct bonus answer can earn you an item for this room.")));
    items.forEach(o=>dialog.append(button(name(o),()=>{dialog.close();focusItem(o);})));
  };
  dialog.addEventListener("cancel",event=>{
    if(mode==="celebrate") {
      event.preventDefault();
      finishCelebration(false);
    }
  });
  dialog.addEventListener("close",()=>{
    if(dialog.open) return;
    mode="";preview=null;
    if(room)rerender();
  });
  $("dom-farby").onclick=palette;$("dom-prerob").onclick=()=>offer(false);
  $("stavba-panel").addEventListener("close",()=>{if(read())rerender();});
  document.addEventListener("visibilitychange",animate);media.addEventListener("change",animate);
  document.addEventListener("mesto:cas",()=>{if(room)scene(MestoCas.here().night);});
  document.addEventListener("mesto:atelier",()=>{if(room)rerender();});
  let resizeTimer;
  new ResizeObserver(()=>{
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(()=>layout(true),0);
  }).observe(view);
  let lastLanguage;
  document.addEventListener("mestecko:stav",e=>{
    const code=kodRozhrania(read().nastavenia);
    const changed=lastLanguage && code!==lastLanguage;
    lastLanguage=code;
    renderHouse(e.detail);
    if(!changed) return;
    caption.textContent="";
    if(!dialog.open) return;
    const helpOpen=dialog.querySelector("header button")?.getAttribute("aria-expanded")==="true";
    const scroll=dialog.scrollTop;
    if(mode==="celebrate" || mode==="offer") offer(mode==="celebrate");
    else if(room && mode==="paint") palette();
    else if(room && mode==="items") $("dom-zoznam").click();
    if(helpOpen) dialog.querySelector("header button")?.click();
    dialog.scrollTop=scroll;
  });
  return {
    openRoom(detail){
      if(!detail?.roomId)return;
      pendingFocus={roomId:detail.roomId,itemId:detail.itemId||null,petId:detail.petId||null};
      if(document.body.dataset.pohlad==="dom")renderHouse({obrazovka:"dom"});
    }
  };
}
