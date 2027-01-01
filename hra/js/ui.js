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
  const zvuk = pripravitZvuk(
    prvok("hudba"),
    ()=>menenyZvuk ?? stav?.nastavenia.zvuk,
    ()=>menenaHudba ?? (stav?.nastavenia.hudba !== false)
  );
  const prepinac = prvok("zvuk");
  const prepinacHudby = prvok("prepinac-hudby");
  const instalovatTlacidlo = prvok("nainstalovat-hru");
  const instalaciaNavod = prvok("instalacia-navod");
  const napovedaDialog = prvok("napoveda");
  const volbaJazyka = prvok("jazyk");
  const vek = prvok("vek");
  const pwaInstall = (() => {
    let deferredPrompt = null;
    const standaloneQuery = window.matchMedia?.("(display-mode: standalone)");
    let installed = Boolean(standaloneQuery?.matches || window.navigator.standalone === true);
    const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const syncUi = () => {
      if (instalovatTlacidlo) instalovatTlacidlo.hidden = installed;
      if (installed && instalaciaNavod && instalaciaNavod.dataset.stav !== "nainstalovane") {
        instalaciaNavod.hidden = true;
        instalaciaNavod.textContent = "";
        delete instalaciaNavod.dataset.stav;
      }
      const parentBtn = document.querySelector('#rodic-dialog [data-instalacia="rodic"]');
      if (parentBtn && installed) parentBtn.hidden = true;
    };
    window.addEventListener("beforeinstallprompt", (udalost) => {
      udalost.preventDefault();
      deferredPrompt = udalost;
      syncUi();
    });
    window.addEventListener("appinstalled", () => {
      installed = true;
      deferredPrompt = null;
      syncUi();
    });
    standaloneQuery?.addEventListener?.("change", (udalost) => {
      if (udalost.matches) {
        installed = true;
        deferredPrompt = null;
        syncUi();
      }
    });
    return {
      isInstalled: () => installed,
      isIos,
      syncUi,
      async trigger() {
        if (installed) return { status: "installed" };
        if (deferredPrompt) {
          const promptEvent = deferredPrompt;
          deferredPrompt = null;
          try {
            await promptEvent.prompt();
            const choice = await promptEvent.userChoice;
            if (choice?.outcome === "accepted") {
              installed = true;
              syncUi();
              return { status: "accepted" };
            }
            return { status: "dismissed" };
          } catch {
            // Prehliadač odmietol priamy prompt – zobrazíme stručný návod.
          }
        }
        return { status: "guide", ios: isIos() };
      },
    };
  })();
  let stav;
  let tabProfileId = null;
  let profilPrepnutyVInomOkne = false;
  let lastOfflinePrvyDom = undefined;
  const precachedUrls = new Set();
  let offlineSyncTimer = null;
  let offlineSyncChain = Promise.resolve(null);
  let swRegPromise = null;
  let stavUlozenia;
  let miesto = "hra";
  let meniUvodnyJazyk = false;
  let ukladaUvodnyJazyk = false;
  let potvrdzujeVek = false;
  let startOdoslany = false;

  const panel=pripravitOtazkovyDialog(()=>stav,()=>ukazatMiesto("hra"));
  function skrytVarovanieInyProfil() {
    const box = prvok("ulozenie-varovanie");
    if (!box || box.dataset.zdroj !== "profil-ina-karta") return;
    box.hidden = true;
    delete box.dataset.zdroj;
    box.replaceChildren();
  }
  function zobrazitVarovanieInyProfil(kod) {
    const box = prvok("ulozenie-varovanie");
    if (!box) return;
    const pt = typeof MestoProfilyText !== "undefined" ? MestoProfilyText.get(kod) : null;
    const msg = pt?.inaKartaZmena || "Another player was selected in another tab. Writes in this tab are paused.";
    const btnLbl = pt?.inaKartaNacitat || "Load active player";
    const text = document.createElement("span");
    text.textContent = msg;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.profilInaKartaNacitat = "1";
    btn.textContent = btnLbl;
    btn.setAttribute("style", "margin-inline-start:.65rem;padding:.25rem .65rem;border-radius:.5rem;border:1px solid #b58932;background:#fffaf0;color:#5d360f;font:600 .9em system-ui,sans-serif;cursor:pointer");
    btn.onclick = () => {
      try {
        const aktId = typeof MestoProfily !== "undefined" ? (MestoProfily.active?.()?.id || null) : null;
        if (aktId && typeof MestoProfily.markSessionPicked === "function") MestoProfily.markSessionPicked(aktId);
      } catch {}
      location.reload();
    };
    box.replaceChildren(text, btn);
    box.dataset.zdroj = "profil-ina-karta";
    box.hidden = false;
  }
  function oznacitInyProfil(activeId = null) {
    const prvyRaz = !profilPrepnutyVInomOkne;
    profilPrepnutyVInomOkne = true;
    if (stav) zobrazitVarovanieInyProfil(kodRozhrania(stav.nastavenia));
    if (prvyRaz) {
      document.dispatchEvent(new CustomEvent("mesto:profil-zmeneny", { detail: { expected: tabProfileId, active: activeId } }));
    }
  }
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
    if (profilPrepnutyVInomOkne) return false;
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
    }, { ocakavanyProfilId: tabProfileId });
    if (snapshot.vysledok === "inyProfil") {
      oznacitInyProfil(snapshot.aktivnyProfilId || null);
      return false;
    }
    if(snapshot.stav.revizia>=stav.revizia)stav=snapshot.stav;
    return seen(snapshot.stav.priebeh);
  });
  function overitVlastnikaKarty(opts) {
    if (profilPrepnutyVInomOkne) {
      const akt = typeof MestoProfily !== "undefined" ? (MestoProfily.active?.()?.id || null) : null;
      if (opts?.out) Object.assign(opts.out, { vysledok: "inyProfil", stavUlozenia, aktivnyProfilId: akt });
      oznacitInyProfil(akt);
      return { ok: false, ownerId: tabProfileId };
    }
    if (tabProfileId && opts?.ownerProfileId && opts.ownerProfileId !== tabProfileId) {
      if (opts?.out) Object.assign(opts.out, { vysledok: "inyProfil", stavUlozenia, aktivnyProfilId: opts.ownerProfileId });
      oznacitInyProfil(opts.ownerProfileId);
      return { ok: false, ownerId: tabProfileId };
    }
    return { ok: true, ownerId: tabProfileId ?? opts?.ownerProfileId ?? null };
  }
  const ulozitMinihru = async (change, opts = {}) => {
    const check = overitVlastnikaKarty(opts);
    if (!check.ok) return false;
    const snapshot = await ulozenie.upravitPriebeh(change, { ocakavanyProfilId: check.ownerId });
    if (opts?.out) Object.assign(opts.out, { vysledok: snapshot.vysledok, stavUlozenia: snapshot.stavUlozenia, aktivnyProfilId: snapshot.aktivnyProfilId });
    if (snapshot.vysledok === "inyProfil") {
      oznacitInyProfil(snapshot.aktivnyProfilId || null);
      return false;
    }
    if (!stav || snapshot.stav.revizia >= stav.revizia) vykreslit(snapshot);
    return snapshot.vysledok === "ulozene" || snapshot.vysledok === "docasne";
  };
  const ulozitTrvalo = async (change, opts = {}) => {
    const check = overitVlastnikaKarty(opts);
    if (!check.ok) return false;
    const snapshot = await ulozenie.upravitPriebeh(change, {
      lenTrvalo: true,
      znovaOverit: true,
      ocakavanyProfilId: check.ownerId,
    });
    if (opts?.out) Object.assign(opts.out, { vysledok: snapshot.vysledok, stavUlozenia: snapshot.stavUlozenia, aktivnyProfilId: snapshot.aktivnyProfilId, stav: snapshot.stav });
    if (snapshot.vysledok === "inyProfil") {
      oznacitInyProfil(snapshot.aktivnyProfilId || null);
      return false;
    }
    if (!stav || snapshot.stav.revizia >= stav.revizia) vykreslit(snapshot);
    return snapshot.vysledok === "ulozene";
  };
  FactoryWorkshop.bind(() => stav, ulozitMinihru);
  PortGame.bind(() => stav, ulozitMinihru);
  if (typeof MestoUlohyObyvatelov !== "undefined") {
    MestoUlohyObyvatelov.bind(() => stav, ulozitTrvalo, () => document.dispatchEvent(new Event("mesto:ulohy")));
  }
  if (typeof MestoSlavnosti !== "undefined") {
    MestoSlavnosti.bind(() => stav, ulozitTrvalo, () => document.dispatchEvent(new Event("mesto:ulohy")));
  }
  if (typeof MestoKronika !== "undefined") {
    MestoKronika.bind(() => stav);
  }
  if (typeof MestoVyskusajRodica !== "undefined") {
    MestoVyskusajRodica.bind(() => stav, ulozitTrvalo);
  }
  if (typeof MestoHudobnaSkola !== "undefined") {
    MestoHudobnaSkola.bind(() => stav, ulozitTrvalo, {
      onEditorChange: (open) => zvuk.setEditorOpen(open),
      syncMusic: () => zvuk.syncTownMusic(stav?.priebeh),
    });
  }
  if (typeof MestoAtelier !== "undefined") {
    MestoAtelier.bind(() => stav, ulozitTrvalo, {
      onArtChange: () => { if (stav) vykreslit(); },
    });
  }
  if (typeof MestoLaboratorium !== "undefined") {
    MestoLaboratorium.bind(() => stav, ulozitTrvalo);
  }
  const stavebnyPanel=pripravitStavebnyPanel({
    panel, appearance:(body,p)=>extra.city(body,p), read:()=>stav, write:async (change,durable)=>{
      const snap=durable?await ulozenie.upravitPriebeh(change,{lenTrvalo:true,znovaOverit:true,ocakavanyProfilId:tabProfileId}):
        await povolitDocasnuZmenu(()=>ulozenie.upravitPriebeh(change,{ocakavanyProfilId:tabProfileId}));
      if(snap.vysledok==="inyProfil"){oznacitInyProfil(snap.aktivnyProfilId||null);return snap;}
      vykreslit(snap);return snap;
    },
    questionChange:async change=>{
      const snap=await povolitDocasnuZmenu(()=>ulozenie.upravitOtazky(change));
      if(snap.vysledok==="inyProfil"){oznacitInyProfil(snap.aktivnyProfilId||null);return snap;}
      vykreslit(snap);
      return snap;
    }
  });
  MestoGarazL1.bind?.(async (change,model)=>{
    const snap=model==="roadster"?
      await povolitDocasnuZmenu(()=>ulozenie.upravitPriebeh(change,{ocakavanyProfilId:tabProfileId})):
      await ulozenie.upravitPriebeh(change,{lenTrvalo:true,znovaOverit:true,ocakavanyProfilId:tabProfileId});
    if(snap.vysledok==="inyProfil"){oznacitInyProfil(snap.aktivnyProfilId||null);return false;}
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
    if(snap.vysledok==="inyProfil"){oznacitInyProfil(snap.aktivnyProfilId||null);return snap.vysledok;}
    vykreslit(snap);
    return snap.vysledok;
  });
  async function changeHome(change, opts = {}){
    const check=overitVlastnikaKarty(opts);
    if(!check.ok)return false;
    const snap=await ulozenie.upravitPriebeh(change,{ocakavanyProfilId:check.ownerId});
    if(opts?.out)Object.assign(opts.out,{vysledok:snap.vysledok,stavUlozenia:snap.stavUlozenia,aktivnyProfilId:snap.aktivnyProfilId});
    if(snap.vysledok==="inyProfil"){oznacitInyProfil(snap.aktivnyProfilId||null);return false;}
    vykreslit(snap);return snap.vysledok==="ulozene" || snap.vysledok==="docasne";
  }
  const parentZone=prepareParent({
    read:()=>stav,
    update:async change=>{
      const snap=await ulozenie.zmenitDom(change);
      if(snap.vysledok==="inyProfil"){oznacitInyProfil(snap.aktivnyProfilId||null);return false;}
      vykreslit(snap);
      return snap.vysledok==="ulozene" || snap.vysledok==="docasne";
    },
    restore:async (raw, opts = {})=>{
      const check = overitVlastnikaKarty(opts);
      if (!check.ok) return false;
      const ownerId = check.ownerId;
      const snap=await ulozenie.obnovitZalohu(raw,{lenTrvalo:true,znovaOverit:true,ocakavanyProfilId:ownerId});
      if(opts?.out)Object.assign(opts.out,{vysledok:snap.vysledok,stavUlozenia:snap.stavUlozenia,aktivnyProfilId:snap.aktivnyProfilId});
      if(snap.vysledok==="inyProfil"){
        oznacitInyProfil(snap.aktivnyProfilId||null);
        return false;
      }
      if(snap.vysledok==="ulozene"){
        if(typeof MestoProfily!=="undefined"){
          await MestoProfily.syncActive(snap.stav,{saveSnapshot:true,expectedProfileId:ownerId});
        }
        vykreslit(snap);
        return true;
      }
      vykreslit(snap);
      return false;
    },
    install:pwaInstall,
    profiles:{
      canManage:()=>stavUlozenia==="dostupne",
      onChange:()=>vykreslit(),
      openNew:()=>{
        if(!stav)return;
        profilySpusteneRucne=true;
        profilyNovyRezim=true;
        miesto="profily";
        pripravitNovyFormular();
        vykreslit();
        const karta=document.querySelector('[data-obrazovka="profily"] .uvod-profil-karta');
        if(karta)karta.scrollTop=0;
        prvok("novy-profil-nadpis")?.focus();
      }
    }
  });
  const houseApi=prepareHouse({read:()=>stav,write:changeHome,writeStrict:ulozitTrvalo,goHome:()=>{if(prvok("stavba-panel").open)prvok("stavba-panel").close();ukazatMiesto("dom");}});
  document.addEventListener("mesto:otvor-izbu",ev=>{
    if(!stav || !ev?.detail)return;
    houseApi?.openRoom?.(ev.detail);
    ukazatMiesto("dom");
  });
  const extra=pripravitMestoPanel({read:()=>stav,write:changeHome,
    renderCatalogue:stavebnyPanel.catalogue,
    writeTown:async change=>{
      const snap=await ulozenie.upravitPriebeh(change,{lenTrvalo:true,znovaOverit:true,ocakavanyProfilId:tabProfileId});
      if(snap.vysledok==="inyProfil"){oznacitInyProfil(snap.aktivnyProfilId||null);return false;}
      vykreslit(snap);
      return snap.vysledok==="ulozene";
    },
    canWriteCar:()=>stavUlozenia==="dostupne",
    writeCar:async claim=>{
      const snap=await ulozenie.potvrditObchodGaraze(claim);
      if(snap.vysledok==="inyProfil"){oznacitInyProfil(snap.aktivnyProfilId||null);return snap.vysledok;}
      vykreslit(snap);
      return snap.vysledok;
    }
  });
  let zvukSkusany = false;
  let menenyZvuk = null;
  let menenaHudba = null;
  let profilySpusteneRucne = false;
  let profilyNovyRezim = false;
  let prepinaProfil = false;
  let zvolenyUvodAvatar = typeof MestoProfily !== "undefined" ? MestoProfily.AVATARY[0] : "🦊";
  let zvolenyNovyAvatar = zvolenyUvodAvatar;

  function naplnitAvatary(kontajner, ziskat, nastavit) {
    if (!kontajner || typeof MestoProfily === "undefined") return;
    kontajner.replaceChildren();
    for (const av of MestoProfily.AVATARY) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = av;
      b.dataset.avatar = av;
      b.setAttribute("aria-pressed", String(av === ziskat()));
      b.addEventListener("click", () => {
        nastavit(av);
        for (const x of kontajner.querySelectorAll("button")) {
          x.setAttribute("aria-pressed", String(x.dataset.avatar === av));
        }
      });
      kontajner.append(b);
    }
  }

  function pripravitNovyFormular() {
    const kod = stav ? kodRozhrania(stav.nastavenia) : "sk";
    const jSel = prvok("novy-profil-jazyk");
    const mInp = prvok("novy-profil-meno");
    const vInp = prvok("novy-profil-vek");
    const rSel = prvok("novy-profil-rocnik");
    const stEl = prvok("novy-profil-stav");
    if (jSel && Object.hasOwn(MestoJazyky, kod)) jSel.value = kod;
    if (mInp) mInp.value = "";
    if (vInp) { vInp.value = ""; vInp.setCustomValidity(""); }
    if (rSel) rSel.value = "1";
    if (stEl) { stEl.hidden = true; stEl.textContent = ""; }
    const idx = typeof MestoProfily !== "undefined" ? MestoProfily.list() : null;
    const pouzite = new Set((idx?.profily || []).map((p) => p.avatar));
    const volny = (typeof MestoProfily !== "undefined" ? MestoProfily.AVATARY : ["🦊"]).find((a) => !pouzite.has(a));
    zvolenyNovyAvatar = volny || (typeof MestoProfily !== "undefined" ? MestoProfily.AVATARY[0] : "🦊");
    naplnitAvatary(prvok("novy-profil-avatary"), () => zvolenyNovyAvatar, (v) => { zvolenyNovyAvatar = v; });
  }

  function aktualizovatHlavickuProfilu(kod) {
    const btn = prvok("otvor-profily");
    if (!btn || typeof MestoProfily === "undefined") return;
    const pt = MestoProfilyText.get(kod);
    const idx = MestoProfily.list?.();
    const akt = (tabProfileId && idx?.profily?.find((p) => p.id === tabProfileId)) || MestoProfily.active();
    const meno = akt?.meno || stav?.priebeh?.mesto?.meno || pt.predvoleneMeno.replace("{n}", "1");
    const av = akt?.avatar || MestoProfily.AVATARY[0];
    const avEl = prvok("profil-avatar");
    const mEl = prvok("profil-meno");
    if (avEl) avEl.textContent = av;
    if (mEl) mEl.textContent = meno;
    const aria = pt.tlacidloAria.replace("{meno}", meno);
    btn.setAttribute("aria-label", aria);
    btn.title = aria;
  }

  function vykreslitObrazovkuProfilov(kod) {
    if (typeof MestoProfily === "undefined" || typeof MestoProfilyText === "undefined") return;
    const pt = MestoProfilyText.get(kod);
    const vyber = prvok("profily-vyber");
    const formEl = prvok("profily-novy-form");
    if (vyber) vyber.hidden = profilyNovyRezim;
    if (formEl) formEl.hidden = !profilyNovyRezim;

    prvok("profily-nadpis").textContent = pt.nadpis;
    prvok("profily-podnadpis").textContent = pt.podnadpis;
    prvok("profily-novy").textContent = pt.novy;
    const spatMesto = prvok("profily-spat-mesto");
    spatMesto.textContent = pt.spatDoMesta;
    spatMesto.hidden = !profilySpusteneRucne || stav?.nastavenia.vek === null;

    prvok("novy-profil-nadpis").textContent = pt.vytvoritNadpis;
    prvok("novy-profil-meno-label").textContent = pt.menoLabel;
    prvok("novy-profil-meno").placeholder = pt.menoPlaceholder;
    prvok("novy-profil-avatar-label").textContent = pt.avatarLabel;
    prvok("novy-profil-jazyk-label").textContent = pt.jazykLabel;
    prvok("novy-profil-vek-label").textContent = pt.vekLabel;
    prvok("novy-profil-rocnik-label").textContent = pt.rocnikLabel;
    prvok("novy-profil-ulozit").textContent = pt.vytvoritAkcia;
    prvok("novy-profil-spat").textContent = pt.spat;

    if (profilyNovyRezim) return;

    const zoznam = prvok("profily-zoznam");
    const stavEl = prvok("profily-stav");
    const novyBtn = prvok("profily-novy");
    zoznam.replaceChildren();
    stavEl.hidden = true;
    stavEl.textContent = "";

    const idx = MestoProfily.list();
    const polozky = idx?.profily || [];
    const mozeUkladat = stavUlozenia === "dostupne";
    const mozePridat = mozeUkladat && polozky.length < MestoProfily.MAX_PROFILOV;
    novyBtn.disabled = !mozePridat;
    if (!mozeUkladat) {
      stavEl.textContent = pt.bezUlozenia;
      stavEl.hidden = false;
    } else if (polozky.length >= MestoProfily.MAX_PROFILOV) {
      stavEl.textContent = pt.limitDosiahnuty.replace("{max}", String(MestoProfily.MAX_PROFILOV));
      stavEl.hidden = false;
    }

    for (const p of polozky) {
      const isAkt = p.id === idx.aktivnyId;
      const karta = document.createElement("button");
      karta.type = "button";
      karta.className = "profil-karta" + (isAkt ? " aktivny" : "");
      karta.dataset.profilId = p.id;
      const av = document.createElement("span");
      av.className = "profil-karta-avatar";
      av.setAttribute("aria-hidden", "true");
      av.textContent = p.avatar;
      const info = document.createElement("span");
      info.className = "profil-karta-info";
      const hlava = document.createElement("span");
      hlava.className = "profil-karta-hlava";
      const meno = document.createElement("span");
      meno.className = "profil-karta-meno";
      meno.textContent = p.meno;
      hlava.append(meno);
      if (isAkt) {
        const stitok = document.createElement("span");
        stitok.className = "profil-karta-stitok";
        stitok.textContent = pt.aktivnyStitok;
        hlava.append(stitok);
      }
      const detaily = document.createElement("span");
      detaily.className = "profil-karta-detaily";
      detaily.textContent =
        pt.rocnikSkratka.replace("{n}", String(p.rocnik)) + " · " +
        p.mince.toLocaleString(kod) + " ✦ · " +
        pt.domySkratka.replace("{n}", String(p.domy));
      info.append(hlava, detaily);
      karta.append(av, info);
      karta.addEventListener("click", async () => {
        if (prepinaProfil) return;
        if (!mozeUkladat && !isAkt) {
          stavEl.textContent = pt.bezUlozenia;
          stavEl.hidden = false;
          return;
        }
        prepinaProfil = true;
        try {
          const res = await MestoProfily.selectProfile(p.id);
          if (!res.ok) {
            stavEl.textContent = pt.chybaZapisu;
            stavEl.hidden = false;
            return;
          }
          if (res.reloaded || (tabProfileId && p.id !== tabProfileId)) {
            location.reload();
            return;
          }
          if (tabProfileId && p.id === tabProfileId) {
            profilPrepnutyVInomOkne = false;
            skrytVarovanieInyProfil();
          }
          miesto = "hra";
          profilySpusteneRucne = false;
          profilyNovyRezim = false;
          vykreslit();
          if (!document.hidden) await income("enter");
        } finally {
          prepinaProfil = false;
        }
      });
      zoznam.append(karta);
    }
  }

  let lastBankKey = "";
  function vykreslit(prehlad = { stav, stavUlozenia }) {
    if (stav && prehlad.stav.revizia < stav.revizia && prehlad.stavUlozenia === stavUlozenia) return;
    const zvukBolZapnuty = stav?.nastavenia.zvuk;
    const hudbaBolaZapnuta = stav?.nastavenia.hudba !== false;
    ({ stav, stavUlozenia } = prehlad);
    const { zvuk: zapnuty, zvolenyJazyk, vek: ulozenyVek } = stav.nastavenia;
    const hudbaZapnuta = stav.nastavenia.hudba !== false;
    const kod = kodRozhrania(stav.nastavenia);
    const jazyk = kod === "sk" ? "sk" : "en";
    const uvod = MestoJazyky[kod];
    MestoCas.setPlace(stav.priebeh.rodic?.miesto);
    const texty = Object.hasOwn(jazykovyStlpec,kod) ? prekladyMatematiky(kod) : jazyk==="en" ? textyEn : textySk;
    const obrazovka = miesto === "profily"
      ? "profily"
      : (!zvolenyJazyk || (ulozenyVek === null && meniUvodnyJazyk) ? "jazyk" : ulozenyVek === null ? "vek" : miesto);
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
      if (typeof MestoProfilyText !== "undefined") {
        const pt = MestoProfilyText.get(kod);
        const h = document.querySelector('[data-uvod="vek"]');
        const ml = prvok("uvod-meno-label");
        const mi = prvok("meno-hraca");
        const al = prvok("uvod-avatar-label");
        if (h) h.textContent = pt.vytvoritNadpis;
        if (ml) ml.textContent = pt.menoLabel;
        if (mi) mi.placeholder = pt.menoPlaceholder;
        if (al) al.textContent = pt.avatarLabel;
      }
    }
    if (obrazovka === "profily") vykreslitObrazovkuProfilov(kod);
    if (ulozenyVek !== null && stavUlozenia === "dostupne" && !profilPrepnutyVInomOkne && typeof MestoProfily !== "undefined") {
      MestoProfily.syncActive(stav, { expectedProfileId: tabProfileId });
    }
    if (ulozenyVek !== null && typeof MestoBanky !== "undefined") {
      const bankKey = kod + "/" + (stav.nastavenia.rocnik || MestoUcivo.grade(ulozenyVek));
      if (bankKey !== lastBankKey) {
        lastBankKey = bankKey;
        MestoBanky.ensureFor(stav).then(() => {
          scheduleOfflineSync(120);
        }).catch(() => { if (lastBankKey === bankKey) lastBankKey = ""; });
      }
    }
    if (lastOfflinePrvyDom !== undefined && lastOfflinePrvyDom !== null && stav.priebeh.prvyDom == null) {
      scheduleOfflineSync(600);
    }
    lastOfflinePrvyDom = stav.priebeh.prvyDom ?? null;
    aktualizovatHlavickuProfilu(kod);
    prepinac.textContent = zapnuty ? uvod.zvukAno : uvod.zvukNie;
    prepinac.setAttribute("aria-label", prepinac.textContent);
    prepinac.title = prepinac.textContent;
    prepinac.setAttribute("aria-pressed", String(zapnuty));
    if (prepinacHudby) {
      prepinacHudby.textContent = hudbaZapnuta ? uvod.hudbaAno : uvod.hudbaNie;
      prepinacHudby.setAttribute("aria-pressed", String(hudbaZapnuta));
      prepinacHudby.disabled = !zapnuty;
    }
    if (instalovatTlacidlo) {
      instalovatTlacidlo.textContent = uvod.instalovat;
      instalovatTlacidlo.hidden = pwaInstall.isInstalled();
    }
    if (instalaciaNavod && !instalaciaNavod.hidden && instalaciaNavod.dataset.stav) {
      instalaciaNavod.textContent = uvod[instalaciaNavod.dataset.stav] || "";
    }
    const varovanie = prvok("ulozenie-varovanie");
    if (stavUlozenia !== "dostupne" && varovanie.dataset.zdroj !== "profil-ina-karta") {
      delete varovanie.dataset.zdroj;
      varovanie.textContent = lokalizovat(kod, texty[stavUlozenia] ?? "");
      varovanie.hidden = false;
    } else if (varovanie.dataset.zdroj !== "minihra-offline" && varovanie.dataset.zdroj !== "mapa-offline" && varovanie.dataset.zdroj !== "profil-ina-karta") {
      varovanie.textContent = "";
      varovanie.hidden = true;
    }
    if (zvukBolZapnuty && !zapnuty && menenyZvuk !== true) zvuk.zastavit();
    else if (hudbaBolaZapnuta !== hudbaZapnuta && menenaHudba === null) zvuk.syncMusic();
    zvuk.syncTownMusic?.(stav.priebeh);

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
    if (uvodny) {
      const zaciatok = buduje && !priebeh.prvyDom && !stav.cakajuce.otazka && !priebeh.mix?.order;
      prvok("uvitanie-nadpis").textContent = buduje ? (zaciatok ? uv.title : uv.building) : uv.ready;
      prvok("uvitanie-text").textContent = zaciatok ? uv.welcome : buduje ? priebeh.prvyDom + " / 10" : uv.bonusHint;
      prvok("uvitanie-postup").hidden = !buduje || zaciatok;
      prvok("uvitanie-postup").value = priebeh.prvyDom;
      prvok("uvitanie-postup").setAttribute("aria-label", uv.building);
      prvok("uvitanie-zacat").textContent = buduje ? (zaciatok ? uv.start : uv.resume) : uv.bonus;
      prvok("uvitanie-byvat").hidden = buduje;
      prvok("uvitanie-byvat").textContent = uv.move;
    }
    prvok("krok-postup").textContent = (buduje ? priebeh.prvyDom : MestoStavba.city(priebeh).partial.domy || 0) + "/10";
    prvok("bonus-postup").textContent = MestoMix.counter(stav) + "/10";
    prvok("cena").textContent = textOdmeny(priebeh,pravidla,kod);

    FactoryWorkshop.refreshMap();
    parentZone.sync();extra.sync();
    stavebnyPanel.render();
    // Rendering can close the dialog after moving in or changing school settings.
    const otvorena = obrazovka === "hra" && panel.mode==="school";
    prvok("uvitanie-dom").hidden = !uvodny || otvorena || obrazovka !== "hra";
    const garageShop=MestoGarazObchodAuta.view(stav);
    const garageCars=Object.fromEntries(garageShop.owned.map(({id})=>[id,{progress:MestoGarazUpravy.view(stav,id),paint:MestoGarazLak.view(stav,id)}]));
    const mesto=MestoStavba.view(priebeh);
    mesto.vzhlad.raceOpen=K8Pohar.canEnter(stav);
    document.dispatchEvent(new CustomEvent("mestecko:stav", {
      detail: { jazyk, jazykRozhrania:kod, obrazovka, matematikaOtvorena: otvorena, mince, hviezdy, uroven: mat.uroven,
        postaveneDomy, walkPet: HouseRules.walkPet(priebeh), townCrest: typeof AtelierRules !== "undefined" ? AtelierRules.activeIslandCrest(priebeh) : null, garazL1:MestoGarazUpravy.view(stav), garageExpansion:stavebnyPanel.garageExpansion(), lakGaraze:MestoGarazLak.view(stav), garageShop, garageCars, lakUkladanie:stavUlozenia==="dostupne", prvyDom:priebeh.prvyDom, staveniska:MestoStavba.staveniska(stav), meno:priebeh.mesto?.meno, mesto, veci, zbierka },
    }));
  }

  async function povolitDocasnuZmenu(operacia) {
    let prehlad = await operacia();
    if (prehlad.vysledok === "neulozene") prehlad = await operacia();
    return prehlad;
  }

  function nastavit(zmeny) {
    return povolitDocasnuZmenu(() => ulozenie.nastavit(zmeny));
  }

  function nastavitAkciu(akcia, spustit) {
    for (const tlacidlo of sAkciou(akcia)) tlacidlo.addEventListener("click", spustit);
  }

  function ukazatMiesto(nove) {
    if (nove === "dom" && MestoStavba.staviaDom(stav.priebeh)) {
      sAkciou("matematika")[0].click(); return;
    }
    miesto = nove;
    vykreslit();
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
    const novyOpt = new Option(texty.meno, kod);
    novyOpt.lang = kod;
    prvok("novy-profil-jazyk")?.add(novyOpt);
  }
  naplnitAvatary(prvok("uvod-avatary"), () => zvolenyUvodAvatar, (v) => { zvolenyUvodAvatar = v; });
  document.querySelector('[data-uvod="spat"]').onclick = () => {
    if (potvrdzujeVek) return;
    meniUvodnyJazyk = true;
    vykreslit();
    sAkciou("jazyk-" + kodRozhrania(stav.nastavenia))[0].focus();
  };
  volbaJazyka.addEventListener("change", async () => {
    if (!stav || stav.nastavenia.vek === null) return;
    const kod = volbaJazyka.value;
    const prehlad = await nastavit(nastavenieJazyka(kod));
    if (prehlad.vysledok === "inyProfil") {
      oznacitInyProfil(prehlad.aktivnyProfilId || null);
      return;
    }
    vykreslit(prehlad);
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
      if (prehlad.vysledok === "ulozene" && typeof MestoProfily !== "undefined") {
        const reg = await MestoProfily.registerInitialProfile(prehlad.stav, prvok("meno-hraca")?.value, zvolenyUvodAvatar);
        if (reg?.ok && reg.id) {
          tabProfileId = reg.id;
          ulozenie.nastavitVlastnikaProfilu(tabProfileId);
          if (typeof MestoZapis !== "undefined" && typeof MestoZapis.setTabProfileId === "function") MestoZapis.setTabProfileId(tabProfileId);
        }
      }
      miesto = "hra"; vykreslit(prehlad);
      const zvoleny = selectedGrade();
      MestoPocet.rocnik(zvoleny.rocnik ?? prehlad.stav.nastavenia.rocnik);
      if (!startOdoslany) { startOdoslany = true; MestoPocet.start(kodRozhrania(prehlad.stav.nastavenia)); }
      await income("enter");
    } finally { potvrdzujeVek = false; }
  });

  const novyVekEl = prvok("novy-profil-vek");
  const novyRocnikEl = prvok("novy-profil-rocnik");
  const selectedNewGrade = novyVekEl && novyRocnikEl ? MestoUcivo.bindGrade(novyVekEl, novyRocnikEl) : null;
  const neplatnyNovyVek = () => novyVekEl?.setCustomValidity(MestoJazyky[kodRozhrania(stav.nastavenia)].platnyVek);
  novyVekEl?.addEventListener("invalid", neplatnyNovyVek);
  novyVekEl?.addEventListener("input", () => novyVekEl.setCustomValidity(""));

  prvok("otvor-profily")?.addEventListener("click", async () => {
    if (!stav || stav.nastavenia.vek === null || prepinaProfil) return;
    if (stavUlozenia === "dostupne" && !profilPrepnutyVInomOkne && typeof MestoProfily !== "undefined") {
      await MestoProfily.syncActive(stav, { saveSnapshot: true, expectedProfileId: tabProfileId });
    }
    profilySpusteneRucne = true;
    profilyNovyRezim = false;
    miesto = "profily";
    vykreslit();
    prvok("profily-nadpis")?.focus();
  });

  prvok("profily-novy")?.addEventListener("click", () => {
    if (!stav || stavUlozenia !== "dostupne") return;
    profilyNovyRezim = true;
    pripravitNovyFormular();
    vykreslit();
    const karta = document.querySelector('[data-obrazovka="profily"] .uvod-profil-karta');
    if (karta) karta.scrollTop = 0;
    prvok("novy-profil-nadpis")?.focus();
  });

  prvok("profily-spat-mesto")?.addEventListener("click", async () => {
    if (!stav || stav.nastavenia.vek === null) return;
    miesto = "hra";
    profilySpusteneRucne = false;
    profilyNovyRezim = false;
    vykreslit();
    if (!document.hidden) await income("enter");
  });

  prvok("novy-profil-spat")?.addEventListener("click", () => {
    profilyNovyRezim = false;
    vykreslit();
    const karta = document.querySelector('[data-obrazovka="profily"] .uvod-profil-karta');
    if (karta) karta.scrollTop = 0;
    prvok("profily-nadpis")?.focus();
  });

  prvok("profily-novy-form")?.addEventListener("submit", async (udalost) => {
    udalost.preventDefault();
    if (!stav || prepinaProfil || stavUlozenia !== "dostupne" || typeof MestoProfily === "undefined") return;
    const cislo = novyVekEl.valueAsNumber;
    if (!Number.isSafeInteger(cislo) || cislo <= 0) {
      neplatnyNovyVek();
      novyVekEl.reportValidity();
      return;
    }
    const kod = kodRozhrania(stav.nastavenia);
    const pt = MestoProfilyText.get(kod);
    const stavEl = prvok("novy-profil-stav");
    prepinaProfil = true;
    try {
      const gr = selectedNewGrade ? selectedNewGrade() : { rocnik: MestoUcivo.grade(cislo), vlastnyRocnik: false };
      const res = await MestoProfily.createProfile({
        meno: prvok("novy-profil-meno")?.value,
        avatar: zvolenyNovyAvatar,
        jazykRozhrania: prvok("novy-profil-jazyk")?.value || kod,
        vek: cislo,
        rocnik: gr.rocnik,
        vlastnyRocnik: gr.vlastnyRocnik,
      });
      if (!res.ok) {
        if (stavEl) {
          stavEl.textContent = res.reason === "limit"
            ? pt.limitDosiahnuty.replace("{max}", String(MestoProfily.MAX_PROFILOV))
            : pt.chybaZapisu;
          stavEl.hidden = false;
        }
        return;
      }
      location.reload();
    } finally {
      prepinaProfil = false;
    }
  });

  nastavitAkciu("mesto", () => ukazatMiesto("hra"));
  nastavitAkciu("moj-dom", () => ukazatMiesto("dom"));
  nastavitAkciu("schranka", () => ukazatMiesto("dom"));
  nastavitAkciu("matematika", () => {
    miesto="hra";
    stavebnyPanel.openHome();
  });

  prvok("uvitanie-zacat").onclick = () => sAkciou("matematika")[0].click();
  prvok("uvitanie-byvat").onclick = () => ukazatMiesto("dom");

  function skusitZvuk() {
    zvukSkusany = true;
    zvuk.prehrat();
  }

  function prehratPriGeste(udalost, ovladaZvuk) {
    const hudbaMaHrat = menenaHudba ?? (stav?.nastavenia.hudba !== false);
    if (udalost.isTrusted && !ovladaZvuk && (!zvukSkusany || (hudbaMaHrat && !zvuk.isMusicPlaying())) &&
        (menenyZvuk ?? stav?.nastavenia.zvuk)) skusitZvuk();
  }

  document.addEventListener("click", (udalost) => {
    prehratPriGeste(udalost, prepinac.contains(udalost.target) || Boolean(prepinacHudby?.contains(udalost.target)));
  });

  document.addEventListener("keydown", (udalost) => {
    const ovladaZvuk = (prepinac.contains(udalost.target) || Boolean(prepinacHudby?.contains(udalost.target))) &&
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
    if (prehlad.vysledok === "inyProfil") { oznacitInyProfil(prehlad.aktivnyProfilId || null); return; }
    vykreslit(prehlad);
  });

  prepinacHudby?.addEventListener("click", async (udalost) => {
    if (!stav || menenaHudba !== null || !stav.nastavenia.zvuk) return;
    menenaHudba = stav.nastavenia.hudba === false;
    if (udalost.isTrusted) skusitZvuk();
    else zvuk.syncMusic();
    const prehlad = await nastavit({ hudba: menenaHudba });
    menenaHudba = null;
    if (prehlad.vysledok === "inyProfil") { oznacitInyProfil(prehlad.aktivnyProfilId || null); return; }
    vykreslit(prehlad);
  });

  instalovatTlacidlo?.addEventListener("click", async () => {
    if (!stav) return;
    const res = await pwaInstall.trigger();
    const uvod = MestoJazyky[kodRozhrania(stav.nastavenia)] || MestoJazyky.en;
    if (!instalaciaNavod) return;
    if (res.status === "accepted" || res.status === "installed") {
      instalaciaNavod.dataset.stav = "nainstalovane";
      instalaciaNavod.textContent = uvod.nainstalovane;
      instalaciaNavod.hidden = false;
    } else if (res.status === "guide") {
      const kluc = res.ios ? "instalovatIos" : "instalovatMenu";
      instalaciaNavod.dataset.stav = kluc;
      instalaciaNavod.textContent = uvod[kluc];
      instalaciaNavod.hidden = false;
    }
  });

  napovedaDialog?.addEventListener("close", () => {
    if (!instalaciaNavod) return;
    instalaciaNavod.hidden = true;
    instalaciaNavod.textContent = "";
    delete instalaciaNavod.dataset.stav;
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) zvuk.zastavit();
  });

  function obnovitPenazenky() {
    const {priebeh,nastavenia}=stav;
    prvok("mince").textContent=(priebeh.mince || 0).toLocaleString(kodRozhrania(nastavenia));
    FactoryWorkshop.refreshMap();
    stavebnyPanel.wallet();extra.wallet();
    MestoGarazL1.refreshPaintWallet(priebeh.mince??0,stavUlozenia==="dostupne");
    if (stavUlozenia === "dostupne" && !profilPrepnutyVInomOkne && typeof MestoProfily !== "undefined") {
      MestoProfily.syncActive(stav, { expectedProfileId: tabProfileId });
    }
  }

  function skontrolovatInyProfilVOknach() {
    if (!tabProfileId || typeof MestoProfily === "undefined") return false;
    const aktId = MestoProfily.active?.()?.id || null;
    if (aktId && aktId !== tabProfileId) {
      oznacitInyProfil(aktId);
      return true;
    }
    if (profilPrepnutyVInomOkne && aktId === tabProfileId) {
      profilPrepnutyVInomOkne = false;
      skrytVarovanieInyProfil();
      document.dispatchEvent(new CustomEvent("mesto:profil-obnoveny", { detail: { active: aktId } }));
    }
    return false;
  }
  document.addEventListener("mesto:skontroluj-profil", () => skontrolovatInyProfilVOknach());

  const priprava = ulozenie.inicializovat();
  window.addEventListener("storage", async (udalost) => {
    if (udalost.key === "mestecko-vedomosti-profily") {
      await priprava;
      if (skontrolovatInyProfilVOknach()) return;
      if (stav) vykreslit();
      return;
    }
    if (udalost.key === KLUC_ULOZENIA_HRY || udalost.key === null) {
      await priprava;
      if (skontrolovatInyProfilVOknach()) return;
      const snapshot=await ulozenie.nacitat();
      if (snapshot.vysledok === "inyProfil") {
        oznacitInyProfil(snapshot.aktivnyProfilId || null);
        return;
      }
      if (skontrolovatInyProfilVOknach()) return;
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
    }
  });
  const uvodnyPrehlad = await priprava;
  const bootProfilov = typeof MestoProfily !== "undefined"
    ? await MestoProfily.bootstrapOnStart(uvodnyPrehlad.stav, uvodnyPrehlad.stavUlozenia)
    : { showPicker: false };
  tabProfileId = bootProfilov.activeId || (typeof MestoProfily !== "undefined" ? (MestoProfily.active?.()?.id || null) : null);
  ulozenie.nastavitVlastnikaProfilu(tabProfileId);
  if (typeof MestoZapis !== "undefined" && typeof MestoZapis.setTabProfileId === "function") MestoZapis.setTabProfileId(tabProfileId);
  if (tabProfileId && typeof MestoProfily !== "undefined" && typeof MestoProfily.markSessionPicked === "function") {
    try {
      const curSid = window.sessionStorage?.getItem("mestecko-profil-vybrany");
      if ((!curSid && !bootProfilov.showPicker) || (curSid && curSid !== tabProfileId)) MestoProfily.markSessionPicked(tabProfileId);
    } catch {}
  }
  if (bootProfilov.showPicker) {
    miesto = "profily";
    profilySpusteneRucne = false;
    profilyNovyRezim = false;
  }
  vykreslit(uvodnyPrehlad);
  if (bootProfilov.showPicker) prvok("profily-nadpis")?.focus();
  if (!startOdoslany && stav?.nastavenia.vek !== null) {
    startOdoslany = true;
    MestoPocet.start(kodRozhrania(stav.nastavenia));
  }
  if (typeof MestoMotivacia !== "undefined" && MestoMotivacia.startBreakMonitor) {
    MestoMotivacia.startBreakMonitor(() => stav);
  }
  const incomeTab=vytvoritIdPokusu();
  async function income(event) {
    if(!stav || stav.nastavenia.vek===null || miesto==="profily" || profilPrepnutyVInomOkne || (event==="tick" && document.hidden))return;
    if (skontrolovatInyProfilVOknach()) return;
    const snapshot=await ulozenie.upravitPriebeh(current=>{
      const p=current.priebeh;
      const now=Date.now();
      MestoPrijem.update(p,now,event,incomeTab);
      for(const id of FactoryRules.ids){
        const f=p.tovarne3d?.[id];
        if(f?.active)FactoryRules.settle(f,id,FactoryRules.level(p,id),now);
      }
      return p;
    }, { ocakavanyProfilId: tabProfileId });
    if (snapshot.vysledok === "inyProfil") {
      oznacitInyProfil(snapshot.aktivnyProfilId || null);
      return;
    }
    if (!stav || snapshot.stav.revizia>=stav.revizia) {
      stav=snapshot.stav;
      obnovitPenazenky();
    }
  }
  if(!document.hidden && miesto!=="profily") await income("enter");
  if(new URLSearchParams(location.search).get("draha")==="preteky")stavebnyPanel.openTrack();
  setInterval(()=>income("tick"),20000);
  document.addEventListener("visibilitychange",()=>income(document.hidden?"leave":"enter"));
  window.addEventListener("pagehide",()=>income("leave"));
  window.addEventListener("pageshow",e=>{if(e.persisted)income("enter");});

  function collectOfflineUrls(currentState) {
    const out = new Set();
    const addUrl = (raw) => {
      if (!raw || typeof raw !== "string") return;
      try {
        const u = new URL(raw, document.baseURI);
        if (u.origin !== location.origin) return;
        u.hash = "";
        if (u.pathname.endsWith("/sw.js")) return;
        if (u.pathname.includes("/data/miesta/")) return;
        out.add(u.href);
      } catch { /* ignore invalid URL */ }
    };
    addUrl(location.href);
    addUrl("index.html");
    addUrl("manifest.webmanifest");
    for (const el of document.querySelectorAll('script[src], link[rel="stylesheet"][href], link[rel="manifest"][href], link[rel="apple-touch-icon"][href]')) {
      addUrl(el.getAttribute("src") || el.getAttribute("href"));
    }
    try {
      for (const entry of performance.getEntriesByType("resource")) {
        if (entry?.name) addUrl(entry.name);
      }
    } catch { /* ignore */ }
    addUrl("../assets2k/V0_start_leto.webp");
    addUrl("../assets2k/parcels/06_Site.webp");
    addUrl("../assets2k/ikony/dok/uloha_pekar.webp?v=ikony-b2-20261227-1");
    addUrl("../assets2k/ikony/dok/uloha_kapitan.webp?v=ikony-b2-20261227-1");
    addUrl("../assets2k/ikony/dok/uloha_babka.webp?v=vlna-b1-20261230-1");
    addUrl("../assets2k/ikony/dok/uloha_dievca.webp?v=vlna-b1-20261230-1");
    addUrl("../assets2k/sviatky/plaz_svetla.webp?v=vlna-d1b-20261231-1");
    addUrl("../assets2k/sviatky/plaz_jar.webp?v=vlna-d1b-20261231-1");
    addUrl("../assets2k/sviatky/plaz_tradicia.webp?v=vlna-d1b-20261231-1");
    addUrl("../assets2k/sviatky/plaz_zima.webp?v=vlna-d1b-20261231-1");
    addUrl("../assets2k/ikony/dok/dok_minihry.webp?v=ikony-jednotne-20270101-1");
    addUrl("../assets2k/ikony/obchod/hudba.webp?v=ikony-jednotne-20270101-1");
    addUrl("../assets2k/ikony/obchod/atelier.webp?v=ikony-jednotne-20270101-1");
    addUrl("../assets2k/ikony/obchod/kronika.webp?v=ikony-jednotne-20270101-1");
    addUrl("../assets2k/ikony/obchod/veda.webp?v=ikony-jednotne-20270101-1");
    addUrl("../assets2k/ikony/obchod/sviatky.webp?v=ikony-jednotne-20270101-1");
    addUrl("../assets2k/ikony/obchod/ucitel.webp?v=ikony-jednotne-20270101-1");
    try {
      if (typeof MestoCas !== "undefined" && typeof MestoCas.here === "function") {
        const sea = MestoCas.here()?.season;
        if (sea && ["jar", "leto", "jesen", "zima"].includes(sea)) {
          addUrl(`../assets2k/V0_start_${sea}.webp`);
        }
      }
    } catch { /* ignore */ }
    if (currentState?.nastavenia?.vek != null && typeof MestoBanky !== "undefined" && typeof MestoBanky.urlsFor === "function") {
      for (const u of MestoBanky.urlsFor(currentState)) addUrl(u);
    }
    return [...out];
  }

  function postPrecacheUrls(target, urls) {
    if (!target || !urls.length) return Promise.resolve({ ok: true, cached: 0, skipped: 0, failed: 0, total: 0, okUrls: [] });
    return new Promise((resolve) => {
      let settled = false;
      const done = (val) => { if (!settled) { settled = true; resolve(val); } };
      const timer = setTimeout(() => done({ ok: false, timeout: true, total: urls.length, okUrls: [] }), 15000);
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = (ev) => {
          clearTimeout(timer);
          done(ev.data || { ok: false, okUrls: [] });
        };
        target.postMessage({ type: "PRECACHE_URLS", urls }, [ch.port2]);
      } catch {
        clearTimeout(timer);
        done({ ok: false, total: urls.length, okUrls: [] });
      }
    });
  }

  function ensureSwRegistration() {
    if (swRegPromise) return swRegPromise;
    if (!("serviceWorker" in navigator) || !(location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      swRegPromise = Promise.resolve(null);
      return swRegPromise;
    }
    swRegPromise = navigator.serviceWorker.register("../sw.js", { scope: "../" })
      .then(() => navigator.serviceWorker.ready)
      .catch(() => null);
    return swRegPromise;
  }

  function syncOfflineCache(force = false) {
    offlineSyncChain = offlineSyncChain.then(async () => {
      const reg = await ensureSwRegistration();
      const target = reg?.active || navigator.serviceWorker?.controller;
      if (!target) return null;
      const all = collectOfflineUrls(stav);
      const pending = force ? all : all.filter((u) => !precachedUrls.has(u));
      if (!pending.length) return { ok: true, cached: 0, skipped: all.length, failed: 0, total: all.length };
      const ack = await postPrecacheUrls(target, pending);
      if (Array.isArray(ack?.okUrls)) {
        for (const u of ack.okUrls) precachedUrls.add(u);
      }
      return ack;
    }).catch(() => null);
    window.__mestoOfflineReady = offlineSyncChain;
    return offlineSyncChain;
  }

  function scheduleOfflineSync(delayMs = 250) {
    if (!("serviceWorker" in navigator)) return;
    clearTimeout(offlineSyncTimer);
    offlineSyncTimer = setTimeout(() => { syncOfflineCache(false); }, delayMs);
  }

  window.__mestoSyncOfflineCache = () => syncOfflineCache(false);
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.addEventListener("controllerchange", () => scheduleOfflineSync(150));
    if (document.readyState === "complete") {
      scheduleOfflineSync(200);
      setTimeout(() => scheduleOfflineSync(200), 1500);
    } else {
      window.addEventListener("load", () => {
        scheduleOfflineSync(200);
        setTimeout(() => scheduleOfflineSync(200), 1500);
      }, { once: true });
    }
    ensureSwRegistration().then(() => scheduleOfflineSync(100));
  }
  document.addEventListener("mesto:offline-sync", () => scheduleOfflineSync(100));

  window.MestoMinihraOffline = (() => {
    const getLang = (locale) => MestoJazyky[locale] || MestoJazyky[kodRozhrania(stav?.nastavenia)] || MestoJazyky.en;
    const message = (locale) => getLang(locale).minihraOffline || MestoJazyky.en.minihraOffline;
    function clear() {
      const box = prvok("ulozenie-varovanie");
      if (!box || box.dataset.zdroj !== "minihra-offline") return;
      box.hidden = true;
      delete box.dataset.zdroj;
      box.replaceChildren();
    }
    function notify(locale) {
      const box = prvok("ulozenie-varovanie");
      if (!box) return;
      const text = document.createElement("span");
      text.textContent = message(locale);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = getLang(locale).zavriet || MestoJazyky.en.zavriet;
      btn.setAttribute("style", "margin-inline-start:.65rem;padding:.2rem .6rem;border-radius:.5rem;border:1px solid #b58932;background:#fffaf0;color:#5d360f;font:600 .9em system-ui,sans-serif;cursor:pointer");
      btn.onclick = clear;
      box.replaceChildren(text, btn);
      box.dataset.zdroj = "minihra-offline";
      box.hidden = false;
    }
    async function hasValidCache(url) {
      if (!("caches" in window)) return false;
      try {
        const hit = await caches.match(url, { ignoreSearch: true });
        return Boolean(hit && hit.ok && hit.headers.get("X-Mesto-Offline") !== "1");
      } catch {
        return false;
      }
    }
    const PRETEKY_ASSETS = Object.freeze([
      "../preteky/k5.js?v=vlna-a-20261230-1",
      "../preteky/k5.css",
      "../preteky/render.js",
      "../preteky/engine.js",
      "../preteky/vendor.js",
      "../preteky/k4-scena.js",
      "../preteky/trasa.js",
      "../preteky/auta.js",
      "../preteky/auta-render.js",
      "../preteky/stav-otazok-kos.js",
      "../preteky/stav-kola.js",
      "../preteky/pohyb.js",
      "../preteky/panel.js",
      "../preteky/ulozenie-k5.js",
      "../preteky/vylepsenie.js",
      "../preteky/k7-i18n.js",
      "../preteky/k8-pohar.js",
      "../preteky/ukazky/horizont.mjs",
      "../preteky/ukazky/ostrov.mjs",
    ]);
    async function canOpen(entryUrl, requiredAssets = []) {
      const urls = [entryUrl, ...requiredAssets].map((u) => new URL(u, location.href).href);
      if (navigator.onLine === false) {
        for (const u of urls) {
          if (!(await hasValidCache(u))) return false;
        }
        return true;
      }
      const probe = [entryUrl, ...requiredAssets.slice(0, 1)].map((u) => new URL(u, location.href).href);
      try {
        for (const u of probe) {
          const res = await fetch(u, { method: "GET", credentials: "same-origin" });
          if (!res.ok || res.headers.get("X-Mesto-Offline") === "1") return false;
        }
        return true;
      } catch {
        return false;
      }
    }
    async function ensure(entryUrl, requiredAssets, locale) {
      if (await canOpen(entryUrl, requiredAssets)) {
        clear();
        return true;
      }
      notify(locale);
      return false;
    }
    window.addEventListener("online", clear);
    return Object.freeze({ canOpen, ensure, notify, clear, message, PRETEKY_ASSETS });
  })();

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
  new MutationObserver(later).observe(strip, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "data-tab", "data-zbalene"]});
  if (window.ResizeObserver) new ResizeObserver(later).observe(strip);
  later();
})();



