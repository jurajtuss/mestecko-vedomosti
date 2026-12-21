"use strict";

(async () => {
  const textySk = {
    nazov: "Mestečko vedomostí",
    zvukZapnuty: "Zvuk zapnutý",
    zvukVypnuty: "Zvuk vypnutý",
    matematika: "Matematika",
    bonus: "Bonusová otázka",
    skuska: "Krátka skúška",
    urovenNazov: "Úroveň",
    spravne: "Správne!",
    nespravne: "Správna odpoveď",
    zopakovanie: "Táto otázka sa ti o chvíľu vráti.",
    odznak: "Majster témy!",
    dom: "Pribudol nový dom.",
    novaVec: "★ Výborne! Niečo nové pribudlo v tvojom dome.",
    bonusMince: "★ Výborne! Získavaš 10 mincí.",
    koniecSkusky: (spravne, uroven) => `Výsledok skúšky ${spravne}/10. Stupeň precvičovania v matematike je ${uroven}.`,
    ponukaUrovne: (uroven) => `Chceš skúsiť stupeň ${uroven}?`,
    odmietnute: "Prehliadač odmietol uloženie. Neuložené zmeny sa po zatvorení tejto karty stratia.",
    bezZamku: "Prehliadač nevie bezpečne uložiť hru pri viacerých kartách. Neuložené zmeny sa po zatvorení tejto karty stratia.",
    poskodene: "Uloženú hru sa nepodarilo načítať. Neuložené zmeny sa po zatvorení tejto karty stratia.",
    novsiaVerzia: "Uložená hra je z novšej verzie. Neuložené zmeny sa po zatvorení tejto karty stratia.",
  };

  const prvok = (id) => document.getElementById(id);
  const sAkciou = (akcia) => document.querySelectorAll('[data-akcia="' + akcia + '"]');
  const ulozenie = vytvoritUlozenieHry({ docasnaUkazka: true });
  const zvuk = pripravitZvuk(prvok("hudba"),()=>menenyZvuk ?? stav?.nastavenia.zvuk);
  const prepinac = prvok("zvuk");
  const volbaJazyka = prvok("jazyk");
  const vek = prvok("vek");
  let stav;
  let stavUlozenia;
  let miesto = "hra";
  let meniUvodnyJazyk = false;
  let ukladaUvodnyJazyk = false;
  let potvrdzujeVek = false;
  let matematikaOtvorena = false;
  let otvaraSaOtazka = false;
  let odosiela = false;
  let startOdoslany = false;

  let oneskorenyVysledok = null;
  let casovac;
  const panel=pripravitOtazkovyDialog(()=>stav,()=>ukazatMiesto("hra"));
  // Called by rendered questions, never by pack construction. Avoid repainting
  // (which would discard a selection) when only the display journal changes.
  // A heartbeat can win the Web Lock while a hidden question is resuming.
  // Ignore only income and timed stock. Keep settings, attempts and factory progress.
  function displayContext(s){
    const {prijemBudov,mince,tovarne3d,...progress}=s.priebeh;
    const factories=Object.entries(tovarne3d||{}).map(([id,f])=>{
      const {stock,time,...work}=f||{};
      return [id,work];
    });
    return JSON.stringify([s.nastavenia,s.cakajuce,s.posledne,progress,factories]);
  }
  MestoHistoria.bind(async (q,token,mode,item)=>{
    const seen=p=>MestoHistoria.recorded(p.historiaOtazok,q.idOtazky||q.id,token);
    if(seen(stav.priebeh))return true;
    const initial=stav;
    const snapshot=await ulozenie.upravitPriebeh(latest=>{
      const p=latest.priebeh;
      if(seen(p))return null; // Another tab already recorded this token.
      if(latest.revizia!==initial.revizia && displayContext(latest)!==displayContext(initial))return null;
      if(!MestoHistoria.record(p,q,token,mode))return null;
      if(item)p.otvoreneMini={...p.otvoreneMini,[mode]:item};
      return p;
    },{lenTrvalo:true});
    if(snapshot.stav.revizia>=stav.revizia)stav=snapshot.stav;
    return seen(snapshot.stav.priebeh);
  });
  const ulozitMinihru = async change => {
    const snapshot = await ulozenie.upravitPriebeh(change);
    if (!stav || snapshot.stav.revizia >= stav.revizia) vykreslit(snapshot);
    return snapshot.vysledok === "ulozene" || snapshot.vysledok === "docasne";
  };
  FactoryWorkshop.bind(() => stav, ulozitMinihru);
  PortGame.bind(() => stav, ulozitMinihru);
  const stavebnyPanel=pripravitStavebnyPanel({
    panel, appearance:(body,p)=>extra.city(body,p), read:()=>stav, write:async (change,durable)=>{
      const snap=durable?await ulozenie.upravitPriebeh(change,{lenTrvalo:true}):
        await povolitDocasnuZmenu(()=>ulozenie.upravitPriebeh(change));
      vykreslit(snap);return snap;
    },
    math:()=>sAkciou("matematika")[0].click()
  });
  MestoGarazL1.bind?.(async (change,model)=>{
    const snap=model==="roadster"?
      await povolitDocasnuZmenu(()=>ulozenie.upravitPriebeh(change)):
      await ulozenie.upravitPriebeh(change,{lenTrvalo:true});
    vykreslit(snap);
    return snap.vysledok==="ulozene" || (model==="roadster"&&snap.vysledok==="docasne");
  },()=>{
    if(!Number.isSafeInteger(stav?.revizia))return null;
    const revision=stav.revizia,snapshot=JSON.stringify(stav);
    return {revision,matches:current=>current?.revizia===revision&&JSON.stringify(current)===snapshot};
  });
  MestoGarazL1.bindExpansion(stavebnyPanel.expandGarage);
  MestoGarazL1.bindPaint(async (kod,rev,model,lot)=>{
    const snap=await ulozenie.potvrditLakGaraze(kod,rev,model,lot);
    vykreslit(snap);
    return snap.vysledok;
  });
  async function changeHome(change){
    const snap=await ulozenie.upravitPriebeh(change);
    vykreslit(snap);return snap.vysledok==="ulozene" || snap.vysledok==="docasne";
  }
  const parentZone=prepareParent({read:()=>stav,update:async change=>{
    const snap=await ulozenie.zmenitDom(change);vykreslit(snap);
    return snap.vysledok==="ulozene" || snap.vysledok==="docasne";
  }});
  prepareHouse({read:()=>stav,write:changeHome,goHome:()=>{if(prvok("stavba-panel").open)prvok("stavba-panel").close();ukazatMiesto("dom");}});
  const extra=pripravitMestoPanel({read:()=>stav,write:changeHome,
    renderCatalogue:stavebnyPanel.catalogue,
    writeTown:async change=>{
      const snap=await ulozenie.upravitPriebeh(change,{lenTrvalo:true});
      vykreslit(snap);
      return snap.vysledok==="ulozene";
    },
    canWriteCar:()=>stavUlozenia==="dostupne",
    writeCar:async claim=>{
      const snap=await ulozenie.potvrditObchodGaraze(claim);
      vykreslit(snap);
      return snap.vysledok;
    }
  });
  let zvukSkusany = false;
  let menenyZvuk = null;

  function zobrazenaMatematika() {
    if (oneskorenyVysledok) return { druh: "vysledok", vysledok: oneskorenyVysledok };
    return aktivnaMatematika(stav);
  }

  function textVysledku(vysledok, texty, jazyk) {
    const { spravna, druh, zadanie, zmenaMinci, koniecSkusky } = vysledok;
    const spravnaOdpoved = zadanie.spravnaOdpoved.replace("-", "−");
    const code=kodRozhrania(stav.nastavenia);
    const sentenceEnd=code==="hi"?"।":".";
    const questionText=value=>MestoPrekladUloh.display(zadanie.idOtazky,value,code,MestoPredmety.settings(stav).rocnik);
    const cislo=questionText(jazyk==="sk" ? spravnaOdpoved.replace(".",",") : spravnaOdpoved);
    const vysvetlenie = zadanie.vysvetlenie?.[jazyk] ??
      (zadanie.idOtazky === "mat-ukazka-01" ? "2 + 3 = 5." : "");
    const vety = [];
    if (spravna) {
      if (vysledok.vec || vysledok.zvieratko) vety.push(texty.novaVec);
      else if (druh === "bonus" && zmenaMinci === 10) vety.push(texty.bonusMince);
      else vety.push(texty.spravne);
      if (vysledok.motivacia) vety.push("★ "+texty.urovenNazov+" "+zadanie.uroven+" · +10 🪙");
      if (vysledok.odznak) vety.push(texty.odznak);
      if(vysledok.stavba)vety.push(spravaStavby(vysledok.stavba,stav.nastavenia));
      else if(vysledok.dom)vety.push(texty.dom);
      const parcela=spravaParcely(vysledok,stav.nastavenia);
      if(parcela)vety.push(parcela);
    } else {
      if(vysledok.ciastocna)vety.push(lokalizovat(code,jazyk==="sk"?"Jedna správna odpoveď z dvoch · polovica odmeny.":"One of two correct · half reward."));
      const riesenie=zadanie.dveMoznosti?MestoOdpovede.math(zadanie,jazyk,vysledok.id).answers.join(" · "):cislo;
      const label=zadanie.dveMoznosti ? (jazyk==="sk"?"Správne odpovede":"Correct answers") : texty.nespravne;
      vety.push(lokalizovat(code,label) + ": " + riesenie + sentenceEnd);
      if (vysvetlenie) vety.push(questionText(vysvetlenie));
      if (druh === "otazka" && !vysledok.ciastocna) vety.push(texty.zopakovanie);
    }
    const bezMotivacie=zmenaMinci-(vysledok.motivacia||0);
    if (druh === "otazka" && bezMotivacie) {
      vety.push((bezMotivacie > 0 ? "+" : "") + pocetMinci(bezMotivacie,code) + sentenceEnd);
    }
    if (koniecSkusky) vety.push(hernyText(stav.nastavenia,"Výsledok skúšky","Test result")+" "+koniecSkusky.spravne+"/10 · "+hernyText(stav.nastavenia,"Stupeň","Practice level")+" "+koniecSkusky.uroven);
    return vety.join(" ");
  }

  function skrytAkcie(akcia, skryt) {
    for (const tlacidlo of sAkciou(akcia)) tlacidlo.hidden = skryt;
  }

  function vykreslitMatematiku(texty, jazyk, otvorena) {
    const code=kodRozhrania(stav.nastavenia);
    const grade=MestoPredmety.settings(stav).rocnik;
    if(!otvorena){if(panel.mode==="math")panel.hide();return;}
    panel.show("math");
    const aktivna = zobrazenaMatematika();
    const vysledok = aktivna?.vysledok;
    prvok("matematika-obsah").classList.toggle("ma-vysledok",Boolean(vysledok));
    const zadanie = aktivna?.zadanie ?? vysledok?.zadanie;
    const druh = vysledok?.druh ?? aktivna?.druh;
    const moznoOdpovedat = otvorena && Boolean(aktivna?.zadanie);
    let nadpis = nazovTreningu("matematika",stav.nastavenia);
    if (druh === "bonus") nadpis = texty.bonus;
    if (druh === "skuska" && zadanie?.skuska) {
      const { odpovede, otazky } = zadanie.skuska;
      nadpis = texty.skuska + " · " + (odpovede.length + 1) + "/" + otazky.length;
    }
    if (MestoStavba.staviaDom(stav.priebeh)) nadpis = uvodDomu[code].building;
    const domov=MestoStavba.ciele(stav).find(ciel=>ciel.predmet==="matematika");
    prvok("krok-postup").parentElement.hidden=!domov || domov.id==="k-parkom";
    if(stav.nastavenia.vek!=null && stav.priebeh.prvyDom==null && druh!=="bonus" && druh!=="skuska"){
      const id=vysledok?.stavba?.id || domov?.id;
      nadpis=id?nazovStavby(id,stav.nastavenia):nazovTreningu("matematika",stav.nastavenia);
    }
    const hint=hernyText(stav.nastavenia,"Matematika","Mathematics")+" · "+popisStupna(stav,stavMatematiky(stav.priebeh).uroven);
    panel.describe(nadpis,hint+" · "+(MestoStavba.staviaDom(stav.priebeh)?uvodDomu[code].help:napovedaOtazky(stav,druh,Boolean(aktivna?.zadanie?.dveMoznosti))));
    prvok("otazka-text").textContent = MestoPrekladUloh.display(zadanie?.idOtazky,zadanie?.texty?.[jazyk] || "",code,grade);
    prvok("vysledok").textContent = vysledok ? textVysledku(vysledok, texty, jazyk)
      : druh === "ponuka" ? texty.ponukaUrovne(aktivna.ciel) : "";

    const host=prvok("mat-volby"),practice=prvok("mat-cvicenie");
    practice.replaceChildren();
    if(moznoOdpovedat){
      const q=MestoOdpovede.math(zadanie,jazyk,aktivna.id,MestoPredmety.settings(stav).rocnik);
      prvok("otazka-text").textContent=MestoPrekladUloh.display(zadanie.idOtazky,q.prompt,code,grade);
      MestoOdpovede.render(host,q,jazyk,aktivna.id,value=>odoslat(aktivna.id,value,jazyk,zadanie.idOtazky),code,grade);
      MestoHistoria.observe(zadanie,aktivna.id,druh,null,host);
    }else {
      host.replaceChildren();
      if(vysledok?.ciastocna && vysledok.zadanie?.dveMoznosti)
        MestoOdpovede.practice(practice,MestoOdpovede.math(vysledok.zadanie,jazyk,vysledok.id,grade),code,grade);
    }
    prvok("cena").hidden = druh === "bonus" || druh === "skuska";
    skrytAkcie("dalsia", !otvorena || aktivna?.druh !== "vysledok" || Boolean(oneskorenyVysledok));
    skrytAkcie("prijat-uroven", !otvorena || druh !== "ponuka");
    skrytAkcie("ostat-na-urovni", !otvorena || druh !== "ponuka");
  }

  function zrusitOneskorenie() {
    clearTimeout(casovac);
    oneskorenyVysledok = null;
  }

  function vykreslit(prehlad = { stav, stavUlozenia }) {
    if (stav && prehlad.stav.revizia < stav.revizia && prehlad.stavUlozenia === stavUlozenia) return;
    const zvukBolZapnuty = stav?.nastavenia.zvuk;
    ({ stav, stavUlozenia } = prehlad);
    if (oneskorenyVysledok && stav.posledne[oneskorenyVysledok.druh]?.id !== oneskorenyVysledok.id) {
      zrusitOneskorenie();
    }
    const { zvuk: zapnuty, zvolenyJazyk, vek: ulozenyVek } = stav.nastavenia;
    const kod = kodRozhrania(stav.nastavenia);
    const jazyk = kod === "sk" ? "sk" : "en";
    const uvod = MestoJazyky[kod];
    MestoCas.setPlace(stav.priebeh.rodic?.miesto);
    const texty = Object.hasOwn(jazykovyStlpec,kod) ? prekladyMatematiky(kod) : jazyk==="en" ? textyEn : textySk;
    const obrazovka = !zvolenyJazyk || (ulozenyVek === null && meniUvodnyJazyk) ? "jazyk" : ulozenyVek === null ? "vek" : miesto;
    const otvorena = obrazovka === "hra" && matematikaOtvorena;
    document.documentElement.lang = kod;
    document.title = lokalizovat(kod, texty.nazov);
    for (const panel of document.querySelectorAll("[data-obrazovka]")) {
      panel.hidden = panel.dataset.obrazovka !== obrazovka;
    }
    const nazov = prvok("nazov");
    if (nazov) nazov.textContent = stav.priebeh.mesto?.meno || MestoObchodText.get(kod).defaultName;
    volbaJazyka.value = kod;
    if (obrazovka === "jazyk") prvok("pokyn-vyber-jazyka").textContent = uvod.vyber;
    if (obrazovka === "vek") {
      for (const el of document.querySelectorAll("[data-uvod]")) el.textContent = uvod[el.dataset.uvod] || "";
      document.querySelector('[data-uvod="ukazka"]').hidden = !uvod.ukazka;
    }
    prepinac.textContent = zapnuty ? uvod.zvukAno : uvod.zvukNie;
    prepinac.setAttribute("aria-label", prepinac.textContent);
    prepinac.title = prepinac.textContent;
    prepinac.setAttribute("aria-pressed", String(zapnuty));
    const varovanie = prvok("ulozenie-varovanie");
    varovanie.textContent = lokalizovat(kod, texty[stavUlozenia] ?? "");
    varovanie.hidden = stavUlozenia === "dostupne";
    if (zvukBolZapnuty && !zapnuty && menenyZvuk !== true) zvuk.zastavit();

    const { priebeh } = stav;
    const mat = stavMatematiky(priebeh);
    const pravidla = pravidlaOdmenMatematiky(mat);
    const mince = priebeh.mince ?? 0;
    const hviezdy = priebeh.hviezdy ?? 0;
    const postaveneDomy = priebeh.postaveneDomy ?? ["06"];
    const veci = priebeh.veci ?? [];
    const zbierka = veci.map((id) => katalogVeciL1.find((vec) => vec.id === id)).filter(Boolean);
    prvok("mince").textContent = mince.toLocaleString(kod);
    prvok("pokrok-text").textContent=slovaNavigacie[kod].progress;
    const uvodny = priebeh.prvyDom != null;
    const buduje = MestoStavba.staviaDom(priebeh);
    const uv = uvodDomu[kod];
    document.body.dataset.prvyDom = buduje ? "stavba" : uvodny ? "bonus" : "";
    if(buduje)prvok("krok-postup").style.setProperty("--built",priebeh.prvyDom);
    const bublina = prvok("uvitanie-dom");
    bublina.hidden = !uvodny || otvorena || obrazovka !== "hra";
    if (uvodny) {
      const zaciatok = buduje && !stav.cakajuce.otazka && !mat.poradie;
      prvok("uvitanie-nadpis").textContent = buduje ? (zaciatok ? uv.title : uv.building) : uv.ready;
      prvok("uvitanie-text").textContent = zaciatok ? uv.welcome : buduje ? priebeh.prvyDom + " / 10" : uv.bonusHint;
      prvok("uvitanie-postup").hidden = !buduje || zaciatok;
      prvok("uvitanie-postup").value = priebeh.prvyDom;
      prvok("uvitanie-postup").setAttribute("aria-label", uv.building);
      prvok("uvitanie-zacat").textContent = buduje ? (zaciatok ? uv.start : uv.resume) : uv.bonus;
      prvok("uvitanie-byvat").hidden = buduje;
      prvok("uvitanie-byvat").textContent = uv.move;
    }
    prvok("krok-postup").textContent = buduje ? priebeh.prvyDom + "/10" : mat.spravneDoKroku + "/" + pravidla.prahKroku;
    const bonusPostup = stav.cakajuce.bonus ? SPRAVNE_NA_BONUS : mat.spravneDoBonusu;
    prvok("bonus-postup").textContent = bonusPostup + "/" + SPRAVNE_NA_BONUS;
    prvok("cena").textContent = textOdmeny(priebeh,pravidla,kod);
    vykreslitMatematiku(texty, jazyk, otvorena);

    FactoryWorkshop.refreshMap();
    parentZone.sync();extra.sync();
    stavebnyPanel.render();
    const garageShop=MestoGarazObchodAuta.view(stav);
    const garageCars=Object.fromEntries(garageShop.owned.map(({id})=>[id,{progress:MestoGarazUpravy.view(stav,id),paint:MestoGarazLak.view(stav,id)}]));
    const mesto=MestoStavba.view(priebeh);
    mesto.vzhlad.raceOpen=K8Pohar.canEnter(stav);
    document.dispatchEvent(new CustomEvent("mestecko:stav", {
      detail: { jazyk, jazykRozhrania:kod, obrazovka, matematikaOtvorena: otvorena, mince, hviezdy, uroven: mat.uroven,
        postaveneDomy, garazL1:MestoGarazUpravy.view(stav), garageExpansion:stavebnyPanel.garageExpansion(), lakGaraze:MestoGarazLak.view(stav), garageShop, garageCars, lakUkladanie:stavUlozenia==="dostupne", prvyDom:priebeh.prvyDom, staveniska:MestoStavba.staveniska(stav), meno:priebeh.mesto?.meno, mesto, veci, zbierka },
    }));
  }

  async function povolitDocasnuZmenu(operacia) {
    let prehlad = await operacia();
    if (prehlad.vysledok === "neulozene") prehlad = await operacia();
    return prehlad;
  }

  async function otvoritOtazkuAkTreba() {
    if (!matematikaOtvorena || otvaraSaOtazka || zobrazenaMatematika()) return;
    otvaraSaOtazka = true;
    try {
      const prehlad = await povolitDocasnuZmenu(() => ulozenie.otvoritPokus("otazka", vytvoritBezneZadanie));
      vykreslit(prehlad);
    } finally {
      otvaraSaOtazka = false;
    }
  }

  function nastavit(zmeny) {
    return povolitDocasnuZmenu(() => ulozenie.nastavit(zmeny));
  }

  function nastavitAkciu(akcia, spustit) {
    for (const tlacidlo of sAkciou(akcia)) tlacidlo.addEventListener("click", spustit);
  }

  function ukazatMiesto(nove) {
    mestoBezMatematiky();
    if (nove === "dom" && MestoStavba.staviaDom(stav.priebeh)) {
      sAkciou("matematika")[0].click(); return;
    }
    miesto = nove;
    vykreslit();
  }

  function mestoBezMatematiky() {
    matematikaOtvorena = false;
    zrusitOneskorenie();
  }

  for (const [kod, texty] of Object.entries(MestoJazyky)) {
    const volba = document.createElement("button");
    volba.type = "button"; volba.className = "svetle"; volba.lang = kod;
    volba.dataset.akcia = "jazyk-" + kod;
    volba.title = texty.vyber;
    const vlajka = document.createElement("span");
    vlajka.className = "jazyk-vlajka";
    vlajka.setAttribute("aria-hidden", "true");
    const meno = document.createElement("span");
    meno.textContent = texty.meno;
    volba.append(vlajka, meno);
    volba.addEventListener("click", async () => {
      if (ukladaUvodnyJazyk || !stav || stav.nastavenia.vek !== null) return;
      ukladaUvodnyJazyk = true;
      try {
        const prehlad = await nastavit(nastavenieJazyka(kod));
        meniUvodnyJazyk = false;
        vek.setCustomValidity("");
        MestoPocet.jazyk(kod);
        vykreslit(prehlad);
        document.querySelector('[data-uvod="vek"]').focus();
      } finally { ukladaUvodnyJazyk = false; }
    });
    prvok("uvod-jazyky").append(volba);
    const opt = new Option(kod === "zh-Hans" ? "ZH" : kod.toUpperCase(), kod);
    opt.title = texty.meno; opt.lang = kod; volbaJazyka.add(opt);
  }
  document.querySelector('[data-uvod="spat"]').onclick = () => {
    if (potvrdzujeVek) return;
    meniUvodnyJazyk = true;
    vykreslit();
    sAkciou("jazyk-" + kodRozhrania(stav.nastavenia))[0].focus();
  };
  volbaJazyka.addEventListener("change", async () => {
    if (!stav || stav.nastavenia.vek === null) return;
    const kod = volbaJazyka.value;
    vykreslit(await nastavit(nastavenieJazyka(kod)));
    MestoPocet.jazyk(kod);
  });
  const selectedGrade=MestoUcivo.bindGrade(vek,prvok("rocnik"));
  const neplatnyVek = () => vek.setCustomValidity(MestoJazyky[kodRozhrania(stav.nastavenia)].platnyVek);
  vek.addEventListener("invalid", neplatnyVek);
  vek.addEventListener("input", () => vek.setCustomValidity(""));
  prvok("vek-form").addEventListener("submit", async (udalost) => {
    udalost.preventDefault();
    if (!stav?.nastavenia.zvolenyJazyk || stav.nastavenia.vek !== null || potvrdzujeVek) return;
    const cislo = vek.valueAsNumber;
    if (!Number.isSafeInteger(cislo) || cislo <= 0) { neplatnyVek(); vek.reportValidity(); return; }
    potvrdzujeVek = true;
    try {
      const prehlad = await povolitDocasnuZmenu(() => ulozenie.nastavit({vek:cislo,...selectedGrade()}, {zachovatUlozenyVek:true}));
      miesto = "hra"; vykreslit(prehlad);
      const zvoleny = selectedGrade();
      MestoPocet.rocnik(zvoleny.rocnik ?? prehlad.stav.nastavenia.rocnik);
      if (!startOdoslany) { startOdoslany = true; MestoPocet.start(kodRozhrania(prehlad.stav.nastavenia)); }
      await income("enter");
    } finally { potvrdzujeVek = false; }
  });
  nastavitAkciu("mesto", () => ukazatMiesto("hra"));
  nastavitAkciu("moj-dom", () => ukazatMiesto("dom"));
  nastavitAkciu("schranka", () => ukazatMiesto("dom"));
  nastavitAkciu("matematika", async () => {
    miesto = "hra";
    matematikaOtvorena = true;
    let prehlad = await ulozenie.nacitat();
    // K26 (N1): a newly opened window starts with a fresh question, not the earlier bonus result.
    const pokracovanie = stavMatematiky(prehlad.stav.priebeh).pokracovanie;
    if (!oneskorenyVysledok && pokracovanie?.druh === "bonus" && prehlad.stav.posledne.bonus?.id === pokracovanie.id) {
      prehlad = await povolitDocasnuZmenu(() =>
        ulozenie.upravitPriebeh((aktualny) => pokracovatVMatematike(aktualny, pokracovanie.id)));
    }
    vykreslit(prehlad);
    await otvoritOtazkuAkTreba();
  });

  prvok("uvitanie-zacat").onclick = () => sAkciou("matematika")[0].click();
  prvok("uvitanie-byvat").onclick = () => ukazatMiesto("dom");

  function skusitZvuk() {
    zvukSkusany = true;
    zvuk.prehrat();
  }

  function prehratPriGeste(udalost, ovladaZvuk) {
    if (udalost.isTrusted && !ovladaZvuk && (!zvukSkusany || prvok("hudba").paused) &&
        (menenyZvuk ?? stav?.nastavenia.zvuk)) skusitZvuk();
  }

  document.addEventListener("click", (udalost) => {
    prehratPriGeste(udalost, prepinac.contains(udalost.target));
  });

  document.addEventListener("keydown", (udalost) => {
    const ovladaZvuk = prepinac.contains(udalost.target) &&
      (udalost.key === "Enter" || udalost.key === " ");
    prehratPriGeste(udalost, ovladaZvuk);
  });

  prepinac.addEventListener("click", async (udalost) => {
    if (!stav || menenyZvuk !== null) return;
    menenyZvuk = !stav.nastavenia.zvuk;
    if (!menenyZvuk) zvuk.zastavit();
    else if (udalost.isTrusted) skusitZvuk();
    const prehlad = await nastavit({ zvuk: menenyZvuk });
    menenyZvuk = null;
    vykreslit(prehlad);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) zvuk.zastavit();
  });

  function zobrazitSpravnuOdpoved(vysledok) {
    oneskorenyVysledok = vysledok;
    const trvanie = vysledok.krok ? 2600 : vysledok.odznak ? 1400 : 850;
    casovac = setTimeout(async () => {
      oneskorenyVysledok = null;
      vykreslit();
      await otvoritOtazkuAkTreba();
    }, trvanie);
  }

  async function odoslat(id,zadana,jazyk,zobrazeneId){
    const aktivna=zobrazenaMatematika();
    if(odosiela || !matematikaOtvorena || aktivna?.id!==id || !aktivna.zadanie)return;
    odosiela = true;
    try {
      const prehlad = await ulozenie.potvrditPokus(aktivna.id,
        (pokus) => pokus.stav.nastavenia.jazyk===jazyk ? vyhodnotitMatematickuOdpoved(pokus, zadana, miestnyDatum(), Math.random, zobrazeneId) : null);
      if (prehlad.vysledok === "potvrdene" || prehlad.vysledok === "docasne") {
        const vysledok = prehlad.stav.posledne[aktivna.druh].vysledok;
        MestoPocet.otazka("matematika", Boolean(vysledok?.spravna));
        zvuk.effect(zvukOdpovede(vysledok));
        const mat = stavMatematiky(prehlad.stav.priebeh);
        if (vysledok.nastahovanie) mestoBezMatematiky();
        else if (matematikaOtvorena && vysledok.spravna && mat.pokracovanie === null) {
          zobrazitSpravnuOdpoved(vysledok);
        }
      }
      vykreslit(prehlad);
    } finally {
      odosiela = false;
    }
    await otvoritOtazkuAkTreba();
  }

  nastavitAkciu("dalsia", async () => {
    const aktivna = zobrazenaMatematika();
    if (oneskorenyVysledok || aktivna?.druh !== "vysledok") return;
    const prehlad = await povolitDocasnuZmenu(() =>
      ulozenie.upravitPriebeh((aktualny) => pokracovatVMatematike(aktualny, aktivna.id)));
    vykreslit(prehlad);
    await otvoritOtazkuAkTreba();
  });

  for (const [akcia, prijat] of [["prijat-uroven", true], ["ostat-na-urovni", false]]) {
    nastavitAkciu(akcia, async () => {
      const aktivna = zobrazenaMatematika();
      if (aktivna?.druh !== "ponuka") return;
      vykreslit(await povolitDocasnuZmenu(() =>
        ulozenie.upravitPriebeh((aktualny) => rozhodnutOUrovni(aktualny, aktivna.id, prijat))));
      await otvoritOtazkuAkTreba();
    });
  }

  function obnovitPenazenky() {
    const {priebeh,nastavenia}=stav;
    prvok("mince").textContent=(priebeh.mince || 0).toLocaleString(kodRozhrania(nastavenia));
    if(!prvok("matematika-obsah").hidden){
      const rules=pravidlaOdmenMatematiky(stavMatematiky(priebeh));
      prvok("cena").textContent=textOdmeny(priebeh,rules,kodRozhrania(nastavenia));
    }
    FactoryWorkshop.refreshMap();
    stavebnyPanel.wallet();extra.wallet();
    MestoGarazL1.refreshPaintWallet(priebeh.mince??0,stavUlozenia==="dostupne");
  }

  const priprava = ulozenie.inicializovat();
  window.addEventListener("storage", async (udalost) => {
    if (udalost.key === KLUC_ULOZENIA_HRY || udalost.key === null) {
      await priprava;
      const snapshot=await ulozenie.nacitat();
      if(stav && snapshot.stav.revizia>=stav.revizia) {
        const relevant=s=>{
          const {prijemBudov,mince,futbal3dV1,historiaOtazok,preteky3dV1,...pokrok}=s.priebeh;
          return JSON.stringify([s.nastavenia,s.cakajuce,s.posledne,pokrok]);
        };
        if(relevant(snapshot.stav)===relevant(stav)){
          stav=snapshot.stav;obnovitPenazenky();return;
        }
      }
      vykreslit(snapshot);
      await otvoritOtazkuAkTreba();
    }
  });
  vykreslit(await priprava);
  if (!startOdoslany && stav?.nastavenia.vek !== null) {
    startOdoslany = true;
    MestoPocet.start(kodRozhrania(stav.nastavenia));
  }
  const incomeTab=vytvoritIdPokusu();
  async function income(event) {
    if(!stav || stav.nastavenia.vek===null || (event==="tick" && document.hidden))return;
    const snapshot=await ulozenie.upravitPriebeh(current=>{
      const p=current.priebeh;
      const now=Date.now();
      MestoPrijem.update(p,now,event,incomeTab);
      for(const id of FactoryRules.ids){
        const f=p.tovarne3d?.[id];
        if(f?.active)FactoryRules.settle(f,id,FactoryRules.level(p,id),now);
      }
      return p;
    });
    if (!stav || snapshot.stav.revizia>=stav.revizia) {
      stav=snapshot.stav;
      obnovitPenazenky();
    }
  }
  if(!document.hidden) await income("enter");
  if(new URLSearchParams(location.search).get("draha")==="preteky")stavebnyPanel.openTrack();
  setInterval(()=>income("tick"),20000);
  document.addEventListener("visibilitychange",()=>income(document.hidden?"leave":"enter"));
  window.addEventListener("pagehide",()=>income("leave"));
  window.addEventListener("pageshow",e=>{if(e.persisted)income("enter");});
  volbaJazyka.disabled = false;
  prepinac.disabled = false;
})();

/* K26: scrollable button strip above the island; the arrow hints that it scrolls and scrolls it. */
(() => {
  const nav = document.querySelector(".dok-pas .dok"), arrow = document.querySelector(".dok-pas .dok-sipka");
  if (!nav || !arrow) return;
  const atEnd = () => nav.scrollLeft + nav.clientWidth >= nav.scrollWidth - 2;
  function update() {
    const overflow = nav.clientWidth > 0 && nav.scrollWidth > nav.clientWidth + 2;
    arrow.hidden = !overflow;
    const end = overflow && atEnd();
    arrow.textContent = end ? "‹" : "›";
    arrow.classList.toggle("spat", end);
  }
  const visible = () => [...nav.querySelectorAll("button")].filter(b => b.offsetWidth > 0);
  function snapNearest() {
    const left = nav.scrollLeft, base = nav.getBoundingClientRect().left - left;
    let best = 0, dist = Infinity;
    for (const b of visible()) { const x = b.getBoundingClientRect().left - base; const d = Math.abs(x - left); if (d < dist) { dist = d; best = x; } }
    nav.scrollTo({left: Math.min(best, nav.scrollWidth - nav.clientWidth), behavior: "smooth"});
  }
  arrow.addEventListener("click", () => {
    if (atEnd()) nav.scrollTo({left: 0, behavior: "smooth"});
    else nav.scrollBy({left: nav.clientWidth, behavior: "smooth"});
  });
  // Mouse: drag to scroll; vertical wheel scrolls sideways.
  let drag = null;
  nav.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag = {x: e.clientX, left: nav.scrollLeft, moved: false, id: e.pointerId};
  });
  nav.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; nav.classList.add("tahanie"); nav.setPointerCapture?.(e.pointerId); }
    if (drag.moved) nav.scrollLeft = drag.left - dx;
  });
  const endDrag = () => {
    if (!drag) return;
    const moved = drag.moved; drag = null;
    if (!moved) return;
    nav.classList.remove("tahanie");
    nav.addEventListener("click", ev => { ev.stopPropagation(); ev.preventDefault(); }, {capture: true, once: true});
    snapNearest();
  };
  nav.addEventListener("pointerup", endDrag);
  nav.addEventListener("pointercancel", endDrag);
  nav.addEventListener("wheel", e => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || nav.scrollWidth <= nav.clientWidth + 2) return;
    e.preventDefault(); nav.scrollBy({left: e.deltaY, behavior: "auto"});
  }, {passive: false});
  nav.addEventListener("scroll", update, {passive: true});
  window.addEventListener("resize", update);
  if (window.ResizeObserver) { const ro = new ResizeObserver(update); ro.observe(nav); for (const b of nav.querySelectorAll("button")) ro.observe(b); }
  new MutationObserver(update).observe(document.body, {attributes: true, attributeFilter: ["data-prvy-dom", "data-pohlad", "class"]});
  new MutationObserver(update).observe(document.documentElement, {attributes: true, attributeFilter: ["data-pohlad", "lang"]});
  update();
})();

/* K26: a building name that would not fit gets a smaller font instead of breaking inside a word. */
(() => {
  const strip = document.getElementById("island-subjects");
  if (!strip) return;
  let pending = false;
  function fit() {
    pending = false;
    for (const el of strip.querySelectorAll(".ciel-meno")) {
      el.style.fontSize = "";
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 0.5 && size > 8) {
        size -= 0.5; el.style.fontSize = size + "px";
      }
    }
  }
  const later = () => { if (!pending) { pending = true; requestAnimationFrame(fit); } };
  new MutationObserver(later).observe(strip, {childList: true, subtree: true, characterData: true});
  if (window.ResizeObserver) new ResizeObserver(later).observe(strip);
  later();
})();
