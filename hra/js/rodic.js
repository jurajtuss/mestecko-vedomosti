"use strict";
function prepareParent({read,update,restore,install,profiles}) {
  const dialog=document.getElementById("rodic-dialog"),{element,button,panel}=K16UI;
  function tr(sk,en) {
    const settings=read().nastavenia;
    const column=jazykovyStlpec[kodRozhrania(settings)];
    return textyRodica[en]?.[column] ?? hernyText(settings,sk,en);
  }
  const parent=state=>state.priebeh.rodic || {};
  const fingerprint=state=>parent(state).pin?.digest || "";
  const lang=()=>kodRozhrania(read().nastavenia);
  const number=value=>value.toLocaleString(lang());
  let displayedLanguage, refresh;
  let grant=null, epoch=0, retryTimer=0, saving=false;
  const subjectNames={matematika:["Matematika","Mathematics"],slovencina:["Slovenčina","English"],anglictina:["Angličtina","English vocabulary (SK)"],logika:["Logika","Logic"],prirodoveda:["Prírodoveda","Science"],fyzika:["Fyzika","Physics"],chemia:["Chémia","Chemistry"]};
  const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
  async function pinDigest(pin,salt) {
    const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(pin),"PBKDF2",false,["deriveBits"]);
    const bytes=Uint8Array.from(salt.match(/../g),s=>parseInt(s,16));
    return hex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:bytes,iterations:100000},key,256));
  }
  function field(target,title,input) {
    const label=element("label");label.append(element("span",title),input);target.append(label);return input;
  }
  function iconBtn(icon,text,fn) {
    const b=button(text,fn);
    b.dataset.ikona=icon;
    return b;
  }
  function input(type="text"){
    const el=element("input");el.type=type;el.autocomplete="off";el.required=true;return el;
  }
  function pinInput() {const el=input("password");el.inputMode="numeric";el.pattern="[0-9]{4}";el.maxLength=4;return el;}
  function select(options,value){const s=element("select");for(const [key,label] of options)s.add(new Option(label,key));s.value=String(value);return s;}
  function selectNumber(min,max,value){return select(Array.from({length:max-min+1},(_,i)=>[i+min,String(i+min)]),value);}
  function form(target,submit,action){
    const f=element("form");target.append(f);const next=element("button",submit);next.type="submit";next.className="hlavne";
    f.onsubmit=async e=>{e.preventDefault();if(saving)return;saving=true;next.disabled=true;try{await action();}catch{notice(tr("Zmenu sa nepodarilo uložiť.","The change could not be saved."));}finally{saving=false;next.disabled=false;}};
    return [f,next];
  }
  function notice(msg){let n=dialog.querySelector('[role="status"]');if(!n){n=element("p");n.setAttribute("role","status");dialog.append(n);}n.textContent=msg;}
  function start(title,helpText){
    clearTimeout(retryTimer);
    displayedLanguage=dialog.lang=lang();
    panel(dialog,title,tr("Zavrieť","Close"),helpText);
  }
  function valid(s){return dialog.open && grant && grant.fingerprint===fingerprint(s);}
  function change(action){
    const stamp=epoch;
    return update(st=>stamp===epoch && valid(st) && action(st));
  }
  function authentication(message="") {
    grant=null;refresh=authentication;
    const current=read(),auth=parent(current),isPin=Boolean(auth.pin),kind=isPin?"pin":"gate";
    const mark=fingerprint(current),stamp=epoch;
    const title=tr("Pre rodičov","For parents");
    const until=auth[kind+"Until"] || 0;
    if(until>Date.now()){
      start(title,isPin
        ? tr("Po skončení odpočtu môžete znova zadať svoj štvormiestny PIN.",
             "When the countdown ends, you can enter your four-digit PIN again.")
        : tr("Po skončení odpočtu sa zobrazia dva nové príklady. Vyriešte oba a zvoľte Pokračovať.",
             "When the countdown ends, two new problems will appear. Solve both and choose Continue."));
      const timer=element("p");
      timer.setAttribute("role","timer");
      dialog.append(timer);
      function updateCountdown(){
        if(!dialog.open || stamp!==epoch)return;
        const latest=read(), remaining=until-Date.now();
        if(remaining<=0 || fingerprint(latest)!==mark || parent(latest)[kind+"Until"]!==until){
          authentication();return;
        }
        timer.textContent=tr("Ďalší pokus o {n} s.","Try again in {n} s.").replace("{n}",number(Math.ceil(remaining/1000)));
        retryTimer=setTimeout(updateCountdown,Math.min(1000,remaining));
      }
      updateCountdown();return;
    }
    start(title,isPin
      ? tr("Zadajte štvormiestny PIN nastavený pre túto hru a zvoľte Pokračovať.",
           "Enter the four-digit PIN you set for this game and choose Continue.")
      : tr("Do prvého poľa napíšte výsledok násobenia a do druhého výsledok odčítania. Potom zvoľte Pokračovať.",
           "Enter the multiplication result in the first box and the subtraction result in the second. Then choose Continue."));
    const rnd=(lo,hi)=>lo+Math.floor(Math.random()*(hi-lo+1));
    const a=rnd(13,29),b=rnd(6,9),c=rnd(312,894),d=rnd(57,198);
    let first,second;
    const [f,submit]=form(dialog,tr("Pokračovať","Continue"),async()=>{
      const ok=isPin?(await pinDigest(first.value,auth.pin.salt))===mark:Number(first.value)===a*b && Number(second.value)===c-d;
      if(!dialog.open || epoch!==stamp)return;
      let accepted=false,offerPin=false;
      const saved=await update(st=>{
        const data={...parent(st)};
        if(fingerprint(st)!==mark || (data[kind+"Until"]||0)>Date.now())return false;
        const count=ok?0:(data[kind+"Bad"]||0)+1, blocked=count>=(isPin?5:3);
        data[kind+"Bad"]=blocked?0:count;data[kind+"Until"]=blocked?Date.now()+(isPin?30000:300000):0;
        offerPin=ok && !isPin && !data.pinSetupOffered;
        if(offerPin)data.pinSetupOffered=true;
        st.priebeh.rodic=data;accepted=ok;return true;
      });
      if(!dialog.open || epoch!==stamp)return;
      if(accepted && saved && fingerprint(read())===mark){
        grant={fingerprint:mark};
        if(offerPin)pinSettings(true);
        else overview();
      }
      else authentication(tr("Overenie neprešlo.","Verification was unsuccessful."));
    });
    if(isPin)first=field(f,tr("Štvormiestny PIN","Four-digit PIN"),pinInput());
    else{
      f.append(element("p",tr("Ak chcete vstúpiť, vyriešte oba príklady.","Solve both problems to enter.")));
      first=field(f,a+" × "+b,input("number"));second=field(f,c+" − "+d,input("number"));
      first.inputMode=second.inputMode="numeric";
    }
    f.append(submit);if(message)notice(message);first.focus();
  }
  function manual(st,id,level){
    const math=id==="matematika";
    const rec=math?stavMatematiky(st.priebeh):MestoPredmety.stateFor(st.priebeh,id);
    if(rec.uroven===level)return;
    obnovitPocitadlaUrovne(rec,level);
    // Previously earned bonuses and exams retain their attempt; ordinary tasks use the new level.
    if((st.cakajuce.otazka?.subject||"matematika")===id)st.cakajuce.otazka=null;
    if(st.priebeh.mix?.feedback?.subject===id && st.priebeh.mix.feedback.kind==="regular")st.priebeh.mix.feedback=null;
    if(math){if(rec.pokracovanie?.druh==="otazka")rec.pokracovanie=null;st.priebeh.matematika=rec;}
    else {
      if(rec.pending?.kind==="regular")rec.pending=null;
      if(rec.feedback?.kind==="regular")rec.feedback=null;
      st.priebeh.ucivo={...st.priebeh.ucivo,[id]:rec};
    }
  }
  function settings() {
    if(!valid(read()))return authentication();
    refresh=settings;
    const st=read(),n=MestoPredmety.settings(st);
    start(tr("Nastavenia učenia","Learning settings"),
      tr("Po zmene veku skontrolujte navrhnutý ročník. Ročník určuje, aké učivo dieťa dostane. Stupeň precvičovania 1 až 9 mení náročnosť v jeho rámci. Postup o jeden stupeň si dieťa môže vybrať po 100 bežných odpovediach na aktuálnom stupni v predmete, ak z posledných 30 zvládne aspoň 26. Zmeny potvrďte tlačidlom Uložiť.",
         "After changing the age, check the suggested school grade. The school grade sets the scope of the lessons. Practice levels 1 to 9 adjust difficulty within that scope. After 100 regular answers at the current level in a subject, a child can move up one level with at least 26 correct in the last 30. Choose Save to apply your changes."));
    const fields={};const [f,save]=form(dialog,tr("Uložiť","Save"),async()=>{
      const changes={jazykRozhrania:language.value,vek:Number(age.value),...selectedGrade(),fyzikaOd:Number(phy.value),chemiaOd:Number(chem.value),hudba:musicField.value==="1",casovyLimitMin:Number(breakField.value)};
      if(!Number.isSafeInteger(changes.vek) || changes.vek<1)return;
      const levels=Object.entries(fields).filter(([,v])=>v.input.value!==v.initial);
      // Merge only fields changed by this parent with the latest locked state.
      const applied=await change(s=>{
        if(changes.vek!==initial.vek || changes.rocnik!==initial.rocnik || changes.vlastnyRocnik!==initial.vlastnyRocnik){
          Object.assign(s.nastavenia,{vek:changes.vek,rocnik:changes.rocnik,vlastnyRocnik:changes.vlastnyRocnik});
        }
        if (changes.jazykRozhrania !== initial.jazykRozhrania) Object.assign(s.nastavenia, nastavenieJazyka(changes.jazykRozhrania));
        if (changes.hudba !== initial.hudba) s.nastavenia.hudba = changes.hudba;
        if (changes.casovyLimitMin !== initial.casovyLimitMin) s.priebeh.rodic = {...parent(s), casovyLimitMin: changes.casovyLimitMin};
        for(const k of ["fyzikaOd","chemiaOd"])if(changes[k]!==initial[k])s.nastavenia[k]=changes[k];
        for(const [id,v] of levels)manual(s,id,Number(v.input.value));
        return true;
      });
      if(applied){
        if(changes.jazykRozhrania!==initial.jazykRozhrania)MestoPocet.jazyk(changes.jazykRozhrania);
        if(changes.rocnik!==initial.rocnik)MestoPocet.rocnik(changes.rocnik);
        if(typeof MestoBanky!=="undefined"&&MestoBanky.ensureFor)MestoBanky.ensureFor(read()).catch(()=>{});
        overview(tr("Nastavenia sú uložené.","Settings saved."));
      }else authentication();
    });
    const language=field(f,tr("Jazyk hry","Game language"),select(Object.entries(MestoJazyky).map(([kod,t])=>[kod,t.meno]),kodRozhrania(n)));
    for(const option of language.options) option.lang=option.value;
    const age=field(f,tr("Vek","Age"),input("number"));age.min=1;age.step=1;age.value=n.vek;
    const grade=field(f,tr("Školský ročník","School grade"),selectNumber(1,9,n.rocnik));
    const custom=n.vlastnyRocnik ?? n.rocnik!==MestoUcivo.grade(n.vek);
    const selectedGrade=MestoUcivo.bindGrade(age,grade,custom);
    const musicOn=n.hudba!==false;
    const musicField=field(f,tr("Hudba v pozadí","Background music"),select([
      ["1",tr("Zapnutá (spolu so zvukmi)","On (with sound effects)")],
      ["0",tr("Vypnutá (iba efekty a zvuky mesta)","Off (sound effects and town ambience only)")],
    ],musicOn?"1":"0"));
    const mt=typeof MestoMotivacia!=="undefined"?MestoMotivacia.textFor(lang()):null;
    const limitVal=Number(parent(st).casovyLimitMin || 0);
    const breakField=field(f,mt?mt.breakLimit:tr("Denná pripomienka prestávky","Daily break reminder"),select([
      ["0",mt?mt.breakOff:tr("Vypnutá","Off")],
      ["15","15 min"],
      ["30","30 min"],
      ["45","45 min"],
    ],String(limitVal)));
    const phy=field(f,tr("Fyzika od ročníka a úrovne","Physics from grade and level"),selectNumber(6,7,n.fyzikaOd || 6));
    const chem=field(f,tr("Chémia od ročníka a úrovne","Chemistry from grade and level"),selectNumber(6,7,n.chemiaOd || 7));
    const initial={jazykRozhrania:kodRozhrania(n),vek:n.vek,rocnik:n.rocnik,vlastnyRocnik:custom,hudba:musicOn,casovyLimitMin:limitVal,fyzikaOd:n.fyzikaOd||6,chemiaOd:n.chemiaOd||7};
    f.append(element("h3",tr("Stupeň precvičovania podľa predmetu","Practice level by subject")));
    for(const [id,pair] of Object.entries(subjectNames)){
      if(id==="anglictina" && lang()==="hi")continue;
      const l=(id==="matematika"?stavMatematiky(st.priebeh):MestoPredmety.stateFor(st.priebeh,id)).uroven;
      const el=field(f,tr(...pair),selectNumber(1,9,l));fields[id]={input:el,initial:String(l)};
    }
    f.append(save);
  }
  let placesIndex=null,placesIndexLoader=null;
  const countryCache=new Map();
  function loadPlacesIndex(){
    if(placesIndex)return Promise.resolve(placesIndex);
    if(placesIndexLoader)return placesIndexLoader;
    placesIndexLoader=fetch("data/miesta/index.json?v=vlna-b-20261226-1").then(r=>{
      if(!r.ok)throw new Error("missing places index");
      return r.json();
    }).then(data=>{
      if(!data||!Array.isArray(data.pasma)||!data.krajiny)throw new Error("invalid places index");
      placesIndex=data;return data;
    }).catch(err=>{placesIndexLoader=null;throw err;});
    return placesIndexLoader;
  }
  function loadCountryRows(code){
    if(!code)return Promise.resolve("");
    if(countryCache.has(code))return countryCache.get(code);
    const p=fetch("data/miesta/"+encodeURIComponent(code)+".txt?v=vlna-b-20261226-1").then(r=>{
      if(!r.ok)throw new Error("missing country "+code);
      return r.text();
    }).catch(err=>{countryCache.delete(code);throw err;});
    countryCache.set(code,p);
    return p;
  }
  function placeSettings(){
    if(!valid(read()))return authentication();
    refresh=placeSettings;
    const heading=tr("Miesto a čas","Place and time");
    if(!placesIndex){
      const stamp=epoch;
      start(heading,tr("Po presťahovaní alebo na cestách tu môžete zvoliť nové miesto.","You can choose a new place here if you move or travel."));
      const status=element("p",tr("Načítavam zoznam obcí a miest…","Loading the list of towns and cities…"));
      status.setAttribute("role","status");
      dialog.append(status,button(tr("Späť","Back"),()=>overview()));
      loadPlacesIndex().then(()=>{
        if(stamp===epoch && valid(read()) && refresh===placeSettings)placeSettings();
      }).catch(()=>{
        if(stamp===epoch && valid(read()) && refresh===placeSettings){
          status.textContent=tr("Zoznam miest sa nepodarilo načítať. Skúste to znova s pripojením na internet.","Could not load the list of places. Please try again with an internet connection.");
        }
      });
      return;
    }
    const why=tr(
      "Vyberte obec, kde sa dieťa nachádza. Podľa nej hra nastaví hodiny, dátum, svitanie, súmrak aj ročné obdobie. VPN môže ukazovať inú krajinu. Hra preto používa váš výber. Nezisťuje adresu IP ani polohu cez GPS.",
      "Choose the town where your child is. It sets the clock, date, dawn, dusk and season. A VPN can show a different country, so the game uses your choice. It does not look up your IP address or use GPS.");
    start(heading,why+" "+tr("Po presťahovaní alebo na cestách tu môžete zvoliť nové miesto.","You can choose a new place here if you move or travel."));
    const previous=parent(read()).miesto;
    function zoneLabel(zone) {
      const supported = MestoCas.supportedZone(zone);
      if (!supported) return "";
      const formatter = new Intl.DateTimeFormat(lang(), {timeZone:supported,timeZoneName:"long"});
      return formatter.formatToParts(new Date()).find(part => part.type==="timeZoneName")?.value || "";
    }
    const currentPlace=element("p",previous?tr("Používané miesto","Current place")+" · "+previous.name+" · "+zoneLabel(previous.zone):
      tr("Zatiaľ sa používa čas a dátum zariadenia.","Currently using the device's time and date."));
    currentPlace.className="rodic-stav-karta";
    dialog.append(currentPlace);
    let rows=[],byId=new Map(),countrySeq=0;
    const [f,apply]=form(dialog,tr("Uložiť miesto","Save place"),async()=>{
      const place=byId.get(results.value);if(!place || !MestoCas.supportedZone(place.zone))return;
      const saved=await change(st=>{st.priebeh.rodic={...parent(st),miesto:place};return true;});
      if(saved)overview(tr("Miesto je uložené","Place saved")+" · "+place.name);
    });
    const language=lang(), column=jazykovyStlpec[language];
    const countries=Object.entries(placesIndex.krajiny).map(([code,names])=>
      [code,krajinyRodica[code]?.[column] ?? names[language==="sk"?0:1]]);
    const collator=new Intl.Collator(language);
    countries.sort((a,b)=>collator.compare(a[1],b[1]));
    const country=field(f,tr("Krajina","Country"),select([["",tr("Vyberte krajinu","Choose a country")],...countries],previous?.country || (language==="sk"?"SK":"")));
    country.id="miesto-krajina";
    const search=field(f,tr("Názov obce alebo mesta","Town or city name"),input("search"));
    search.id="miesto-hladanie";search.required=false;
    const results=field(f,tr("Vyberte miesto","Choose a place"),select([],""));
    results.id="miesto-vysledky";results.required=true;
    const hint=element("small");
    hint.textContent=tr("Ak svoju obec nenájdete, vyberte najbližšie mesto v rovnakom časovom pásme. Stačí názov obce, adresu nezadávajte.",
      "If your town is missing, choose a nearby town in the same time zone. Only the town is needed, so leave out your street address.");
    const detail=element("output");detail.className="miesto-detail";f.append(hint,detail,apply);
    const fold=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
    function selected(){
      const place=byId.get(results.value);
      const zone=place && MestoCas.supportedZone(place.zone);
      apply.disabled=!zone;
      detail.textContent=place?(zone?place.name+" · "+zoneLabel(place.zone):tr("Toto pásmo prehliadač nepodporuje. Skúste ho aktualizovať.","Your browser does not support this time zone. Try updating it.")):"";
    }
    function filter(){
      const q=fold(search.value),matches=[],near=[];
      for(const row of rows){
        if(!q || row.match.startsWith(q)){matches.push(row);if(matches.length===60)break;}
        else if(near.length<60 && (row.match.includes(q) || row.areaMatch.includes(q)))near.push(row);
      }
      const visible=matches.concat(near).slice(0,60);
      results.replaceChildren(new Option(visible.length?tr("Zvoľte zo zoznamu","Select from the list"):tr("Žiadna zhoda","No match"),""));
      const counts=new Map();
      for(const r of visible)counts.set(r.match,(counts.get(r.match) || 0)+1);
      for (const r of visible) {
        const parts=[r.name];
        if (r.districtPart) parts.push(tr("mestská časť","city district"));
        if (r.municipality || counts.get(r.match)>1) {
          if (r.municipality) parts.push(r.municipality);
          if (r.district) parts.push(tr("okres {name}","district of {name}").replace("{name}",r.district));
          if (!r.municipality && !r.district) parts.push(r.lat+"°, "+r.lon+"°");
        }
        results.add(new Option(parts.join(" · "),r.id));
      }
      results.disabled=!visible.length;
      if (visible.length===1 && q) results.value=visible[0].id;
      selected();
    }
    async function loadCountry(prefill=false){
      const seq=++countrySeq;
      const code=country.value;
      const stamp=epoch;
      rows=[];byId=new Map();
      search.disabled=true;search.value="";
      results.replaceChildren(new Option(code?tr("Načítavam zoznam obcí a miest…","Loading the list of towns and cities…"):tr("Žiadna zhoda","No match"),""));
      results.disabled=true;apply.disabled=true;detail.textContent="";
      if(!code)return;
      try{
        const raw=await loadCountryRows(code);
        if(seq!==countrySeq || stamp!==epoch || !dialog.open || refresh!==placeSettings)return;
        if(raw)for(const line of raw.split("\n")){
          if(!line)continue;
          const [id,name,lat,lon,zone,municipality,district,districtPart]=line.split("\t");
          const place={id,name,country:code,lat:Number(lat),lon:Number(lon),zone:placesIndex.pasma[Number(zone)]};
          byId.set(id,place);rows.push({...place,municipality,district,districtPart,match:fold(name),areaMatch:municipality?.startsWith("Bratislava-") ? fold(municipality) : ""});
        }
        search.disabled=!raw;
        if(prefill && previous && previous.country===code){
          search.value=previous.name;filter();results.value=String(previous.id);selected();
        }else filter();
      }catch{
        if(seq!==countrySeq || stamp!==epoch || !dialog.open || refresh!==placeSettings)return;
        results.replaceChildren(new Option(tr("Žiadna zhoda","No match"),""));
        detail.textContent=tr("Zoznam miest sa nepodarilo načítať. Skúste to znova s pripojením na internet.","Could not load the list of places. Please try again with an internet connection.");
      }
    }
    country.onchange=()=>loadCountry(false);search.oninput=filter;results.onchange=selected;
    loadCountry(true);
    const credits=element("small",tr("Údaje o mestách","City data")+" · ");
    const source=element("a","GeoNames");source.href="https://www.geonames.org/";source.target="_blank";source.rel="noopener noreferrer";
    const license=element("a","CC BY 4.0");license.href="https://creativecommons.org/licenses/by/4.0/";license.target="_blank";license.rel="noopener noreferrer";
    credits.className="miesto-zdroj";
    credits.append(source," · ",license);
    dialog.append(button(tr("Späť","Back"),()=>overview()),credits);
  }
  function pinSettings(firstVisit=false) {
    if(!valid(read()))return authentication();
    refresh=()=>pinSettings(firstVisit);
    const had=Boolean(parent(read()).pin);
    start(had?tr("Zmeniť PIN","Change PIN"):tr("Nastaviť PIN","Set PIN"),had
      ? tr("Nový štvormiestny PIN napíšte do oboch polí a zvoľte Uložiť PIN. Pri ďalšom vstupe už použijete nový PIN.",
           "Enter the new four-digit PIN in both boxes and choose Save PIN. Use the new PIN the next time you enter.")
      : tr("Vyberte si štvormiestny PIN, napíšte ho do oboch polí a zvoľte Uložiť PIN. Nabudúce ním otvoríte rodičovskú zónu.",
           "Choose a four-digit PIN, enter it in both boxes and choose Save PIN. Next time, use it to open the parent zone."));
    if(firstVisit)dialog.append(element("p",tr("Príklady ste vyriešili. Nastavte si štvormiestny PIN a nabudúce ním otvoríte rodičovskú zónu.",
      "You solved both problems. Set a four-digit PIN to open the parent zone next time.")));
    const [f,save]=form(dialog,tr("Uložiť PIN","Save PIN"),async()=>{
      if(code.value!==again.value){notice(tr("Do oboch polí zadajte rovnaký PIN.","Both PIN entries must match."));return;}
      const stamp=epoch,salt=hex(crypto.getRandomValues(new Uint8Array(16)));
      const digest=await pinDigest(code.value,salt);
      if(stamp!==epoch || !grant)return;
      const done=await change(st=>{st.priebeh.rodic={...parent(st),pin:{salt,digest},pinSetupOffered:true,pinBad:0,pinUntil:0};return true;});
      if(done && dialog.open && stamp===epoch){grant={fingerprint:digest};overview(tr("PIN je uložený.","PIN saved."));}
    });
    const code=field(f,tr("Nový štvormiestny PIN","New four-digit PIN"),pinInput());
    const again=field(f,tr("Zopakovať PIN","Repeat PIN"),pinInput());f.append(save);
    if(firstVisit)dialog.append(button(tr("Teraz nie","Not now"),()=>overview()));
    code.focus();
    if(had) dialog.append(button(tr("Zrušiť PIN","Remove PIN"),confirmRemoval));
    function confirmRemoval(){
      refresh=confirmRemoval;
      start(tr("Zrušiť PIN?","Remove PIN?"),
        tr("Tlačidlo Potvrdiť zrušenie odstráni PIN a zatvorí rodičovskú zónu. Získané zvieratká vám zostanú. Ak ste aktivovali kód zvieratiek, ostane aktívny.",
           "Choose Confirm removal to remove the PIN and close the parent zone. You keep any pets you have earned. If you have activated the pet code, it stays active."));
      dialog.append(element("p",tr("Pri ďalšom vstupe budete riešiť dva príklady.","Next time you will enter by solving two problems.")),
        button(tr("Potvrdiť zrušenie","Confirm removal"),async()=>{
          if(await change(st=>{st.priebeh.rodic={...parent(st),pin:null,pinSetupOffered:true,pinBad:0,pinUntil:0};return true;})){
            grant=null;dialog.close();
          }
        }));
    }
  }
  function errorTrend(){
    const section=element("section");
    section.className="graf-chybovosti";
    const title=element("h3",tr("Chybovosť v čase","Error rate over time"));
    const filters=element("div");
    filters.className="graf-volby";
    const period=field(filters,tr("Obdobie","Period"),select([
      ["7",tr("7 dní","7 days")],["30",tr("30 dní","30 days")]],"7"));
    const subjects=[["",tr("Všetky predmety","All subjects")],
      ...Object.entries(subjectNames).map(([id,name])=>[id,tr(...name)])];
    const subject=field(filters,tr("Školský predmet","Subject"),select(subjects,""));
    const result=element("div");
    section.append(title,filters,result);

    const dates=new Intl.DateTimeFormat(lang(),{day:"numeric",month:"numeric",timeZone:"UTC"});
    function draw(){
      const days=HouseRules.daysInPeriod(read().priebeh,Number(period.value)).map(({day,subjects})=>{
        const counts=subject.value ? [subjects[subject.value]].filter(Boolean) : Object.values(subjects);
        const answered=counts.reduce((n,row)=>n+row.answered,0);
        const partial=counts.reduce((n,row)=>n+HouseRules.counts(row).partial,0);
        const wrong=answered-partial-counts.reduce((n,row)=>n+HouseRules.counts(row).correct,0);
        return {label:dates.format(new Date(day+"T00:00:00Z")),answered,wrong,partial};
      });
      const played=days.filter(d=>d.answered>0);
      result.replaceChildren();
      if(!played.length){
        result.append(element("p",tr("Za zvolené obdobie tu ešte nie sú zaznamenané bežné odpovede.",
          "There are no recorded regular answers for this selection yet.")));
        return;
      }
      const wrong=played.reduce((n,d)=>n+d.wrong,0),answered=played.reduce((n,d)=>n+d.answered,0);
      const percent=new Intl.NumberFormat(lang(),{style:"percent",maximumFractionDigits:1});
      result.append(element("p","½ · "+number(played.reduce((n,d)=>n+d.partial,0))));
      result.append(element("p",tr("Chybné odpovede","Incorrect answers")+" · "+number(wrong)+" / "+number(answered)+" ("+percent.format(wrong/answered)+")"));

      function svgNode(tag,attributes,text){
        const node=document.createElementNS("http://www.w3.org/2000/svg",tag);
        for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
        if(text!==undefined)node.textContent=text;
        return node;
      }
      const chart=svgNode("svg",{viewBox:"0 0 360 148",role:"img","aria-label":title.textContent});
      const left=56,right=342,top=14,bottom=116;
      for(const tick of [0,50,100]){
        const y=bottom-(bottom-top)*tick/100;
        chart.append(svgNode("line",{x1:left,x2:right,y1:y,y2:y,class:"graf-os"}),
          svgNode("text",{x:left-6,y:y+4,"text-anchor":"end"},percent.format(tick/100)));
      }
      let path="",previous=false;
      const dots=[];
      days.forEach((day,i)=>{
        const x=left+(right-left)*i/(days.length-1);
        if(i===0 || i===Math.floor(days.length/2) || i===days.length-1)
          chart.append(svgNode("text",{x,y:139,"text-anchor":i===0?"start":i===days.length-1?"end":"middle"},day.label));
        if(!day.answered){previous=false;return;}
        const y=bottom-(bottom-top)*day.wrong/day.answered;
        path+=(previous?" L":" M")+x+" "+y;
        previous=true;
        dots.push(svgNode("circle",{cx:x,cy:y,r:days.length===7?3.6:2.6}));
      });
      chart.append(svgNode("path",{d:path,class:"graf-ciara"}),...dots);
      const explanation=element("p",tr("Každý bod ukazuje podiel chybných bežných odpovedí za deň. Medzera znamená deň bez zaznamenaných odpovedí.",
        "Each dot shows the share of regular answers that were incorrect that day. A gap means no answers were recorded."));
      const details=element("details"),wrap=element("div"),table=element("table");
      wrap.className="rodic-tabulka-obal";table.className="rodic-tabulka";
      const head=table.createTHead().insertRow();
      for(const label of [tr("Dátum","Date"),tr("Chyby","Errors"),tr("Odpovede","Answers"),tr("Chybovosť","Error rate")]){
        const cell=element("th",label);cell.scope="col";head.append(cell);
      }
      const rows=table.createTBody();
      for(const day of played){
        const row=rows.insertRow();
        for(const value of [day.label,number(day.wrong),number(day.answered),percent.format(day.wrong/day.answered)])
          row.insertCell().textContent=value;
      }
      wrap.append(table);
      details.append(element("summary",tr("Denné výsledky v číslach","Daily results in numbers")),wrap);
      result.append(chart,explanation,details);
    }
    period.onchange=subject.onchange=draw;
    draw();return section;
  }
  function stats(weekly) {
    if(!valid(read()))return authentication();
    refresh=()=>stats(weekly);
    const p=read().priebeh;
    start(weekly?tr("Posledných 7 dní","Last 7 days"):tr("Miestne štatistiky","Local statistics"),weekly
      ? tr("Prehľad zahŕňa dnešok a šesť predchádzajúcich dní. Pri každom školskom predmete s bežnými odpoveďami vidíte, koľko ich bolo správnych a koľko ich bolo spolu.",
           "This report covers today and the previous six days. For each subject with regular answers, it shows how many were correct and how many were answered in total.")
      : tr("Tu vidíte celkový počet správnych bežných odpovedí, úroveň domu a počet vecí na tejto úrovni. V grafe si môžete vybrať obdobie aj školský predmet.",
           "Here you can see the total number of correct regular answers, the house level and the number of items on that level. Choose a period and a subject in the chart."));
    if(weekly){
      const rows=HouseRules.week(p);
      if(!Object.keys(rows).length)dialog.append(element("p",tr("Za toto obdobie ešte nie sú zaznamenané bežné odpovede.","No regular answers have been recorded for this period yet.")));
      else{
        const wrap=element("div"),table=element("table");
        wrap.className="rodic-tabulka-obal";table.className="rodic-tabulka";
        const head=element("tr");[tr("Školský predmet","Subject"),tr("Správne","Correct"),"½",tr("Odpovede","Answers")].forEach(v=>head.append(element("th",v)));table.append(head);
        for(const [id,row] of Object.entries(rows)){const r=element("tr");r.append(element("td",tr(...subjectNames[id])),element("td",number(row.correct)),element("td",number(row.partial)),element("td",number(row.answered)));table.append(r);}
        wrap.append(table);dialog.append(wrap);
      }
    } else {
      const metrics=element("div");metrics.className="rodic-metriky";
      for(const [ico,val,label] of [
        ["★",number(p.hviezdy || 0),tr("Správne bežné odpovede spolu","Total correct regular answers")],
        ["🏠","L"+HouseRules.home(p).level,tr("Úroveň domu","House level")],
        ["🛋",HouseRules.collection(p).length+"/44",tr("Veci na tejto úrovni","Items on this level")]
      ]){
        const card=element("div");card.className="rodic-metrika";
        const icon=element("span",ico);icon.className="rodic-metrika-ikona";icon.setAttribute("aria-hidden","true");
        card.append(icon,element("strong",val),element("span",label));
        metrics.append(card);
      }
      const weakSec = typeof MestoMotivacia !== "undefined" ? (() => {
        const mt = MestoMotivacia.textFor(lang());
        const items = MestoMotivacia.weakSpots(read());
        const box = element("section");
        box.className = "rodic-slabe";
        box.dataset.rodicSlabe = "1";
        box.append(element("h3", "🧩 " + mt.weakTitle));
        if (!items.length) {
          box.append(element("p", mt.weakEmpty));
          return box;
        }
        const hint = element("p", mt.weakHint);
        hint.className = "rodic-poznamka";
        box.append(hint);
        const list = element("ul");
        list.className = "rodic-slabe-zoznam";
        for (const row of items) {
          const li = element("li");
          const pair = subjectNames[row.subject];
          li.append(element("small", pair ? tr(...pair) : row.subject));
          li.append(element("span", row.prompt));
          if (row.answer) {
            const ans = element("span", mt.weakAnswer + ": " + row.answer);
            ans.className = "rodic-slabe-odpoved";
            li.append(ans);
          }
          list.append(li);
        }
        box.append(list);
        return box;
      })() : null;
      dialog.append(metrics,errorTrend(),...(weakSec?[weakSec]:[]),iconBtn("📅",tr("Zobraziť týždenný prehľad","Show weekly report"),()=>stats(true)));
    }
    dialog.append(button(tr("Späť","Back"),()=>overview()));
  }
  function backupSettings() {
    if(!valid(read()))return authentication();
    refresh=backupSettings;
    const backupOwnerId=typeof MestoZapis!=="undefined"?MestoZapis.readActiveProfileId():null;
    const heading=tr("Záloha mesta","Town backup");
    const desc=tr(
      "Uložte si kópiu mesta dieťaťa do súboru, aby ste ho mohli preniesť na iné zariadenie alebo neskôr obnoviť. Obnovenie nahradí terajšie mesto na tomto zariadení.",
      "Save a copy of your child's town to a file so you can move it to another device or restore it later. Restoring replaces the current town on this device.");
    start(heading,desc);

    const downloadBtn=iconBtn("⬇",tr("Stiahnuť zálohu","Download backup"),()=>{
      const st=read();
      const day=typeof miestnyDatum==="function"?miestnyDatum():new Date().toISOString().slice(0,10);
      const blob=new Blob([JSON.stringify(st,null,2)],{type:"application/json"});
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");
      a.href=url;a.download=`mestecko-vedomosti-zaloha-${day}.json`;
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      notice(tr("Záloha bola stiahnutá.","Backup downloaded."));
    });
    downloadBtn.className="svetle hlavne";
    downloadBtn.dataset.zaloha="export";
    const backupCard=element("div");backupCard.className="rodic-zaloha-karta";
    backupCard.append(downloadBtn);
    if(typeof MestoProfily!=="undefined"&&MestoProfily.hasProfiles()){
      const mt=typeof MestoMotivacia!=="undefined"?MestoMotivacia.textFor(lang()):null;
      const famBtn=iconBtn("👨‍👩‍👧",mt?mt.familyExport:tr("Stiahnuť zálohu všetkých profilov","Download backup of all profiles"),()=>{
        const bundle=MestoProfily.exportFamily();
        if(!bundle){notice(tr("Zmenu sa nepodarilo uložiť.","The change could not be saved."));return;}
        const day=typeof miestnyDatum==="function"?miestnyDatum():new Date().toISOString().slice(0,10);
        const blob=new Blob([JSON.stringify(bundle,null,2)],{type:"application/json"});
        const url=URL.createObjectURL(blob);
        const a=document.createElement("a");
        a.href=url;a.download=`mestecko-vedomosti-rodina-${day}.json`;
        document.body.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1500);
        notice(mt?mt.familyExportDone:tr("Rodinná záloha bola stiahnutá.","Family backup downloaded."));
      });
      famBtn.className="svetle";
      famBtn.dataset.zaloha="export-rodina";
      backupCard.append(famBtn);
    }
    dialog.append(backupCard);

    const importHead=element("h3","⬆ "+tr("Obnoviť zo zálohy","Restore from backup"));
    const fileLabel=element("label");
    fileLabel.append(element("span",tr("Vyberte súbor zálohy (.json)","Choose a backup file (.json)")));
    const fileInput=element("input");
    fileInput.type="file";
    fileInput.accept="application/json,.json";
    fileInput.dataset.zaloha="import";
    fileLabel.append(fileInput);
    const preview=element("div");
    preview.className="zaloha-nahlad";
    dialog.append(importHead,fileLabel,preview);

    fileInput.addEventListener("change",async()=>{
      preview.replaceChildren();
      const file=fileInput.files?.[0];
      if(!file)return;
      let parsed;
      try{
        parsed=JSON.parse(await file.text());
      }catch{
        notice(tr("Tento súbor nie je platná záloha Mestečka vedomostí.","This file is not a valid Town of Knowledge backup."));
        return;
      }
      if(typeof MestoProfily!=="undefined"&&parsed?.typ==="mestecko-rodinna-zaloha"&&parsed.verzia===1&&
          Array.isArray(parsed.profily)&&parsed.profily.length>=1&&parsed.profily.length<=MestoProfily.MAX_PROFILOV&&
          parsed.profily.every(x=>typeof platnyHernyStav==="function"&&platnyHernyStav(x?.stav,7))){
        const mt=typeof MestoMotivacia!=="undefined"?MestoMotivacia.textFor(lang()):null;
        const names=parsed.profily.map(x=>`${x?.meta?.avatar||"🦊"} ${x?.meta?.meno||"?"}`).join(", ");
        preview.append(
          element("p",(mt?mt.familyFound.replace("{n}",String(parsed.profily.length)):`Family backup (${parsed.profily.length})`)+": "+names),
          element("p",mt?mt.familyReplace:tr("Nahradiť všetky profily na tomto zariadení touto rodinnou zálohou?","Replace all profiles on this device with this family backup?"))
        );
        const confirmFam=button(tr("Potvrdiť obnovenie","Confirm restore"),async()=>{
          if(saving)return;
          saving=true;confirmFam.disabled=true;
          try{
            const res=await MestoProfily.importFamily(parsed);
            if(res?.ok){location.reload();return;}
            notice(tr("Zmenu sa nepodarilo uložiť.","The change could not be saved."));
          }finally{saving=false;confirmFam.disabled=false;}
        });
        confirmFam.className="hlavne";
        confirmFam.dataset.zaloha="potvrdit-rodina";
        const cancelFam=button(tr("Zrušiť","Cancel"),()=>{fileInput.value="";preview.replaceChildren();});
        preview.append(confirmFam,cancelFam);
        return;
      }
      if(typeof platnyHernyStav!=="function" || !platnyHernyStav(parsed,7)){
        notice(tr("Tento súbor nie je platná záloha Mestečka vedomostí.","This file is not a valid Town of Knowledge backup."));
        return;
      }
      const p=parsed.priebeh || {};
      const townName=p.mesto?.meno || MestoObchodText.get(lang()).defaultName;
      const lvl=HouseRules.home(p).level;
      const houses=Array.isArray(p.postaveneDomy)?p.postaveneDomy.length:0;
      const coins=number(p.mince || 0);
      preview.append(
        element("p",`${tr("Nájdená záloha","Found backup")}: ${townName} · L${lvl} · ${tr("Domy","Houses")}: ${number(houses)} · ${tr("Mince","Coins")}: ${coins}`),
        element("p",tr("Nahradiť terajšie mesto na tomto zariadení touto zálohou?","Replace the current town on this device with this backup?"))
      );
      const confirmBtn=button(tr("Potvrdiť obnovenie","Confirm restore"),async()=>{
        if(!restore || saving)return;
        saving=true;confirmBtn.disabled=true;
        try{
          const out={};
          const ok=await restore(parsed,{ownerProfileId:backupOwnerId,out});
          if(ok){
            grant={fingerprint:fingerprint(read())};
            overview(tr("Mesto bolo obnovené zo zálohy.","Town restored from backup."));
          }else if(out.vysledok==="inyProfil"){
            const pt=typeof MestoProfilyText!=="undefined"?MestoProfilyText.get(lang()):null;
            notice(pt?.chybaInyProfil || tr("Zmenu sa nepodarilo uložiť.","The change could not be saved."));
          }else{
            notice(tr("Zmenu sa nepodarilo uložiť.","The change could not be saved."));
          }
        }finally{saving=false;confirmBtn.disabled=false;}
      });
      confirmBtn.className="hlavne";
      confirmBtn.dataset.zaloha="potvrdit";
      const cancelBtn=button(tr("Zrušiť","Cancel"),()=>{fileInput.value="";preview.replaceChildren();});
      preview.append(confirmBtn,cancelBtn);
    });

    dialog.append(button(tr("Späť","Back"),()=>overview()));
  }
  function profileSettings(message="") {
    if(!valid(read()))return authentication();
    refresh=profileSettings;
    const pt=MestoProfilyText.get(lang());
    start(pt.rodicNadpis,pt.rodicPomoc);
    if(typeof MestoProfily==="undefined" || !profiles?.canManage?.()){
      dialog.append(element("p",pt.bezUlozenia),button(tr("Späť","Back"),()=>overview()));
      return;
    }
    const idx=MestoProfily.list();
    if(!idx || !idx.profily.length){
      dialog.append(button(tr("Späť","Back"),()=>overview()));
      return;
    }
    const listWrap=element("div");
    listWrap.className="rodic-profily-zoznam";
    const statusArea=element("div");
    dialog.append(listWrap,statusArea);

    function renderEditForm(p) {
      statusArea.replaceChildren();
      let chosenAvatar=p.avatar;
      const box=element("div");
      box.className="rodic-profil-riadok";
      const [f,submit]=form(box,pt.ulozit,async()=>{
        const res=await MestoProfily.renameProfile(p.id,nameInp.value,chosenAvatar);
        if(!dialog.open || !valid(read()))return;
        if(res.ok){
          profiles?.onChange?.();
          profileSettings(pt.ulozene);
        }else{
          notice(res.reason==="empty"?pt.zadajMeno:pt.chybaZapisu);
        }
      });
      const nameInp=field(f,pt.menoLabel,input("text"));
      nameInp.maxLength=24;nameInp.value=p.meno;
      const avWrap=element("div");
      avWrap.className="avatar-volba";
      for(const av of MestoProfily.AVATARY){
        const b=element("button",av);
        b.type="button";
        b.setAttribute("aria-pressed",String(av===chosenAvatar));
        b.onclick=()=>{
          chosenAvatar=av;
          for(const x of avWrap.querySelectorAll("button"))x.setAttribute("aria-pressed",String(x===b));
        };
        avWrap.append(b);
      }
      f.append(element("span",pt.avatarLabel),avWrap,submit,button(pt.zrusit,()=>statusArea.replaceChildren()));
      statusArea.append(box);
      nameInp.focus();
    }

    function renderDeleteConfirm(p) {
      statusArea.replaceChildren();
      const box=element("div");
      box.className="rodic-profil-nebezpecie";
      box.append(element("p",pt.potvrditZmazanie.replace("{meno}",p.meno)));
      const actions=element("div");
      actions.className="rodic-profil-akcie";
      const delBtn=button(pt.anoZmazat,async()=>{
        delBtn.disabled=true;
        const res=await MestoProfily.deleteProfile(p.id);
        if(!res.ok){
          delBtn.disabled=false;
          notice(res.reason==="last"?pt.poslednyNemozno:pt.chybaZapisu);
          return;
        }
        if(res.switched){
          location.reload();
          return;
        }
        profiles?.onChange?.();
        profileSettings(pt.zmazane.replace("{meno}",res.deletedName || p.meno));
      });
      delBtn.className="rodic-profil-zmazat";
      delBtn.dataset.profilPotvrditZmazat=p.id;
      actions.append(delBtn,button(pt.zrusit,()=>statusArea.replaceChildren()));
      box.append(actions);
      statusArea.append(box);
    }

    for(const p of idx.profily){
      const isAkt=p.id===idx.aktivnyId;
      const row=element("div");
      row.className="rodic-profil-riadok"+(isAkt?" aktivny":"");
      row.dataset.profilRiadok=p.id;
      const head=element("div");
      head.className="rodic-profil-hlava";
      const av=element("span",p.avatar);
      av.className="profil-karta-avatar";av.setAttribute("aria-hidden","true");
      const info=element("div");
      info.className="profil-karta-info";
      const titleRow=element("div");
      titleRow.className="profil-karta-hlava";
      const nm=element("span",p.meno);
      nm.className="profil-karta-meno";
      titleRow.append(nm);
      if(isAkt){
        const badge=element("span",pt.aktivnyStitok);
        badge.className="profil-karta-stitok";
        titleRow.append(badge);
      }
      const det=element("span",
        pt.rocnikSkratka.replace("{n}",String(p.rocnik))+" · "+
        number(p.mince)+" ✦ · "+
        pt.domySkratka.replace("{n}",String(p.domy)));
      det.className="profil-karta-detaily";
      info.append(titleRow,det);
      head.append(av,info);

      const actions=element("div");
      actions.className="rodic-profil-akcie";
      if(!isAkt){
        const playBtn=button(pt.prepinat,async()=>{
          playBtn.disabled=true;
          const res=await MestoProfily.selectProfile(p.id);
          if(res.ok){location.reload();return;}
          playBtn.disabled=false;
          notice(pt.chybaZapisu);
        });
        playBtn.className="hlavne";
        playBtn.dataset.profilHrat=p.id;
        actions.append(playBtn);
      }
      const editBtn=button(pt.upravit,()=>renderEditForm(p));
      editBtn.dataset.profilUpravit=p.id;
      actions.append(editBtn);
      if(idx.profily.length>1){
        const rmBtn=button(pt.zmazat,()=>renderDeleteConfirm(p));
        rmBtn.className="rodic-profil-zmazat";
        rmBtn.dataset.profilZmazat=p.id;
        actions.append(rmBtn);
      }
      row.append(head,actions);
      listWrap.append(row);
    }

    if(idx.profily.length<MestoProfily.MAX_PROFILOV){
      const addBtn=button(pt.novy,()=>{dialog.close();profiles?.openNew?.();});
      addBtn.className="hlavne";
      addBtn.dataset.profilNovy="rodic";
      dialog.append(addBtn);
    }else{
      dialog.append(element("p",pt.limitDosiahnuty.replace("{max}",String(MestoProfily.MAX_PROFILOV))));
    }
    if(idx.profily.length<=1)dialog.append(element("p",pt.poslednyNemozno));
    dialog.append(button(tr("Späť","Back"),()=>overview()));
    if(message)notice(message);
  }
  function overview(message="") {
    if(!valid(read()))return authentication();
    refresh=overview;
    const st=read(),hasPin=Boolean(parent(st).pin);
    start(tr("Pre rodičov","For parents"),
      tr("V Nastaveniach učenia upravíte učivo dieťaťa. V Miestnych štatistikách nájdete jeho výsledky aj týždenný prehľad. Tu môžete spravovať aj PIN pre vstup.",
         "Open Learning settings to adjust what your child practises. Local statistics shows their results and weekly report. You can also manage the PIN for the parent zone here."));
    const grid=element("div");grid.className="rodic-mriezka";
    const profBtn=typeof MestoProfilyText!=="undefined"
      ? iconBtn("👥",MestoProfilyText.get(lang()).rodicTlacidlo,()=>profileSettings())
      : null;
    if(profBtn)profBtn.dataset.profilyRodic="1";
    grid.append(
      iconBtn("🕒",tr("Miesto a čas","Place and time"),placeSettings),
      iconBtn("🎓",tr("Nastavenia učenia","Learning settings"),settings),
      iconBtn("📊",tr("Miestne štatistiky","Local statistics"),()=>stats(false)),
      ...(profBtn?[profBtn]:[]),
      iconBtn("💾",tr("Záloha mesta","Town backup"),backupSettings)
    );
    if(install && !install.isInstalled()){
      const copy=MestoJazyky[lang()] || MestoJazyky.en;
      const installBtn=iconBtn("📲",copy.instalovat,async()=>{
        const res=await install.trigger();
        const t=MestoJazyky[lang()] || MestoJazyky.en;
        if(res.status==="accepted" || res.status==="installed"){
          installBtn.hidden=true;
          notice(t.nainstalovane);
        }else if(res.status==="guide"){
          notice(res.ios?t.instalovatIos:t.instalovatMenu);
        }
      });
      installBtn.dataset.instalacia="rodic";
      grid.append(installBtn);
    }
    grid.append(iconBtn("🔐",hasPin?tr("Spravovať PIN","Manage PIN"):tr("Nastaviť PIN","Set PIN"),()=>pinSettings()));
    dialog.append(grid);
    const support=element("div");
    support.className="kofi-podpora";
    const link=element("a",tr("Podporiť hru na Ko-fi","Support the game on Ko-fi"));
    link.href="https://ko-fi.com/jurajtuss";link.target="_blank";link.rel="noopener noreferrer";
    link.addEventListener("click",()=>MestoPocet.kofi());
    const gift=element("p",tr(
      "Za dobrovoľnú podporu vám v poďakovaní na Ko-fi pošleme kód na zvieratká. Nastavte si rodičovský PIN a kód tu aktivujte. Za najbližšiu správnu bonusovú odpoveď dieťa získa jedno náhodné zvieratko. Ďalšie môže získať v bonusoch spolu s vecami do domu.",
      "As a thank-you for your support, your Ko-fi message includes a pet code. Set a parent PIN and activate the code here. Your child's next correct bonus answer earns one random pet. Later bonus answers can earn more pets or items for the house."));
    gift.id="kofi-zvieratka";gift.hidden=true;
    const about=button("i",()=>{
      gift.hidden=!gift.hidden;
      about.setAttribute("aria-expanded",String(!gift.hidden));
    });
    about.setAttribute("aria-label",tr("Ako získame zvieratká?","How do we get pets?"));
    about.setAttribute("aria-controls",gift.id);about.setAttribute("aria-expanded","false");
    support.append(link,about);dialog.append(support,gift);
    if(hasPin){
      if(HouseRules.home(st.priebeh).activated)dialog.append(element("p",tr("Kód zvieratiek je aktívny.","The pet code is active.")));
      else {
        const [f,submit]=form(dialog,tr("Aktivovať kód","Activate code"),async()=>{
          if(!HOUSE_SETTINGS.activationDigest){notice(tr("Aktivačný kód pre túto zostavu zatiaľ nebol nastavený.","An activation code has not yet been configured for this build."));return;}
          const stamp=epoch;
          const digest=hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code.value.trim())));
          if(stamp!==epoch || !valid(read()))return;
          if(digest!==HOUSE_SETTINGS.activationDigest){notice(tr("Kód sa nezhoduje.","The code did not match."));return;}
          const saved=await change(s=>{const h=HouseRules.home(s.priebeh);if(!parent(s).pin || h.activated)return false;s.priebeh.dom06={...h,activated:true};return true;});
          if(saved)overview();
        });
        const code=field(f,tr("Kód z poďakovania Ko-fi","Code from your Ko-fi thank-you message"),input());f.append(submit);
      }
    }
    const privacy=element("p",tr(
      "Hra zbiera len anonymné štatistiky návštevnosti, bez súborov cookie a bez osobných údajov.",
      "The game collects only anonymous visit statistics, with no cookies and no personal data."));
    privacy.className="rodic-poznamka";
    dialog.append(privacy);
    if(typeof MestoMotivacia!=="undefined"){
      const aboutUrls={
        sk:"https://www.projektz.sk/mestecko/",
        en:"https://www.projektz.sk/en/mestecko/",
        de:"https://www.projektz.sk/de/mestecko/",
        ru:"https://www.projektz.sk/ru/mestecko/",
        "zh-Hans":"https://www.projektz.sk/zh-cn/mestecko/",
      };
      const aboutLink=element("a",MestoMotivacia.textFor(lang()).aboutLink);
      aboutLink.href=aboutUrls[lang()]||"https://www.projektz.sk/en/mestecko/";
      aboutLink.target="_blank";aboutLink.rel="noopener noreferrer";
      aboutLink.className="rodic-o-hre-odkaz";
      dialog.append(aboutLink);
    }
    if(message)notice(message);
  }
  dialog.addEventListener("invalid",event=>{
    const control=event.target;
    if(!control.form)return;
    event.preventDefault();
    if(control.form.querySelector(":invalid")!==control)return;
    let message;
    if(control.type==="password")message=tr("Zadajte štyri číslice od 0 do 9.","Enter four digits from 0 to 9.");
    else if(control.type==="number")message=control.min==="1" ? MestoJazyky[lang()].platnyVek : tr("Zadajte celé číslo.","Enter a whole number.");
    else if(control.id==="miesto-vysledky")message=tr("Vyberte miesto","Choose a place");
    else message=tr("Zadajte kód zo správy Ko-fi.","Enter the code from your Ko-fi message.");
    notice(message);control.focus();
  },true);
  dialog.addEventListener("close",()=>{grant=null;epoch++;clearTimeout(retryTimer);dialog.replaceChildren();});
  document.getElementById("otvor-rodic").onclick=()=>{epoch++;MestoPocet.rodicia();authentication();};
  document.getElementById("zmenit-vek").onclick=()=>{document.getElementById("napoveda").close();epoch++;authentication();};
  return {sync(){
    if(!dialog.open)return;
    if(grant && !valid(read()))return authentication();
    if(displayedLanguage===lang() || saving)return;
    // A different tab can change the language while this dialog is open.
    const hadHelp=dialog.querySelector("header [aria-expanded]")?.getAttribute("aria-expanded")==="true";
    const scroll=dialog.scrollTop;
    if(!grant)return authentication();
    const controls=()=>Array.from(dialog.querySelectorAll("input,select"));
    const previous=controls();
    const values=previous.map(el=>el.value);
    const focus=previous.indexOf(document.activeElement);
    refresh();
    controls().forEach((el,i)=>{
      const value=values[i];
      if(value===undefined || el.value===value || (el.tagName==="SELECT" && !Array.from(el.options).some(o=>o.value===value)))return;
      // A saved language change from another tab is already reflected in this list.
      if(el.tagName==="SELECT" && el.querySelector("option[lang]"))return;
      el.value=value;
      el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input"));
    });
    if(hadHelp)dialog.querySelector("header [aria-expanded]")?.click();
    controls()[focus]?.focus();dialog.scrollTop=scroll;
  }};
}
