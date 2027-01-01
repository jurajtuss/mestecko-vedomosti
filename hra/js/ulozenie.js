"use strict";

const KLUC_ULOZENIA_HRY = "mestecko-vedomosti-stav";
const KLUC_ULOZENIA_K02 = "mestecko-vedomosti-k02";
const VERZIA_ULOZENIA_HRY = 7;
const DRUHY_POKUSOV = Object.freeze(["otazka", "bonus", "skuska", "nakup"]);

function jeZaznamUlozenia(hodnota) {
  return hodnota !== null && typeof hodnota === "object" && !Array.isArray(hodnota);
}

function skopirovatJson(hodnota) {
  return JSON.parse(JSON.stringify(hodnota, (_kluc, polozka) => {
    if (polozka === undefined || typeof polozka === "function" ||
        typeof polozka === "symbol" || (typeof polozka === "number" && !Number.isFinite(polozka))) {
      throw new TypeError("Herný stav musí obsahovať údaje vo formáte JSON.");
    }
    return polozka;
  }));
}

function prazdneSlotyPokusov() {
  return Object.fromEntries(DRUHY_POKUSOV.map((druh) => [druh, null]));
}

function novyHernyStav() {
  return {
    verzia: VERZIA_ULOZENIA_HRY,
    revizia: 0,
    nastavenia: { jazyk: "sk", zvuk: true, zvolenyJazyk: false, vek: null },
    odpovedK02: null,
    cakajuce: prazdneSlotyPokusov(),
    posledne: prazdneSlotyPokusov(),
    priebeh: {},
  };
}

function platneNastaveniaUlozenia(nastavenia) {
  return jeZaznamUlozenia(nastavenia) &&
    (nastavenia.jazyk === "sk" || nastavenia.jazyk === "en") &&
    typeof nastavenia.zvuk === "boolean";
}

function jeIdPokusu(id) {
  return typeof id === "string" && id.length > 0;
}

function platneNastaveniaHry(nastavenia) {
  return platneNastaveniaUlozenia(nastavenia) &&
    (nastavenia.jazykRozhrania === undefined || (Object.hasOwn(MestoJazyky, nastavenia.jazykRozhrania) &&
      nastavenieJazyka(nastavenia.jazykRozhrania).jazyk === nastavenia.jazyk)) &&
    (nastavenia.hudba === undefined || typeof nastavenia.hudba === "boolean") &&
    (nastavenia.vlastnyRocnik === undefined || typeof nastavenia.vlastnyRocnik === "boolean") &&
    (nastavenia.rocnik === undefined || (Number.isInteger(nastavenia.rocnik) && nastavenia.rocnik>=1 && nastavenia.rocnik<=9)) &&
    [nastavenia.fyzikaOd,nastavenia.chemiaOd].every(v=>v===undefined || v===6 || v===7) &&
    typeof nastavenia.zvolenyJazyk === "boolean" &&
    (nastavenia.vek === null ||
      (nastavenia.zvolenyJazyk && Number.isSafeInteger(nastavenia.vek) && nastavenia.vek > 0));
}

function platnyHernyStav(stav, verzia = VERZIA_ULOZENIA_HRY) {
  if (!jeZaznamUlozenia(stav) || stav.verzia !== verzia ||
      !Number.isSafeInteger(stav.revizia) || stav.revizia < 0 ||
      !(verzia === 1 ? platneNastaveniaUlozenia(stav.nastavenia) : platneNastaveniaHry(stav.nastavenia)) ||
      !(stav.odpovedK02 === null || typeof stav.odpovedK02 === "string") ||
      !jeZaznamUlozenia(stav.cakajuce) || !jeZaznamUlozenia(stav.posledne) ||
      !jeZaznamUlozenia(stav.priebeh)) return false;

  const ids = new Set();
  return DRUHY_POKUSOV.every((druh) => {
    const caka = stav.cakajuce[druh];
    const hotovo = stav.posledne[druh];
    return [[caka, "zadanie"], [hotovo, "vysledok"]].every(([polozka, kluc]) => {
      if (polozka === null) return true;
      if (!jeZaznamUlozenia(polozka) || !jeIdPokusu(polozka.id) ||
          !jeZaznamUlozenia(polozka[kluc]) || ids.has(polozka.id)) return false;
      ids.add(polozka.id);
      return true;
    });
  });
}

function migrovatK02(zapis) {
  const stav = novyHernyStav();
  if (zapis === null) return stav;
  const data = JSON.parse(zapis);
  if (!platneNastaveniaUlozenia(data) || Object.hasOwn(data, "verzia") ||
      !(data.odpoved === null || typeof data.odpoved === "string")) {
    throw new Error("Neplatné uloženie K02.");
  }
  stav.nastavenia.jazyk = data.jazyk;
  stav.nastavenia.zvuk = data.zvuk;
  stav.odpovedK02 = data.odpoved;
  return stav;
}

function migrovatBonusZVerzie2(stav) {
  const matematika = stav.priebeh.matematika;
  if (!jeZaznamUlozenia(matematika)) return stav.priebeh;

  // Starý bonus uzatváral každú desiatku bežných odpovedí vrátane chýb.
  const { poradie, odpovedeUrovne } = matematika;
  const rozpracovane = Number.isSafeInteger(poradie) && poradie > 0 ? poradie % 10 : 0;
  const naUrovni = Number.isSafeInteger(odpovedeUrovne) && odpovedeUrovne >= 0
    ? Math.min(rozpracovane, odpovedeUrovne) : rozpracovane;
  let spravneDoBonusu = 0;

  if (rozpracovane > 0) {
    // Všetky tri polia končia tým istým výsledkom a pri zmene úrovne sa nulujú.
    const historie = [matematika.poslednych40, matematika.blok30, matematika.blok20]
      .filter((polozky) => Array.isArray(polozky) && polozky.every((polozka) => typeof polozka === "boolean"));
    const najdlhsia = historie.reduce((dlhsia, polozky) => polozky.length > dlhsia.length ? polozky : dlhsia, []);
    if (naUrovni > 0 && najdlhsia.length > 0) {
      spravneDoBonusu = najdlhsia.slice(-naUrovni).filter(Boolean).length;
    } else {
      // Keď história chýba, započítame nanajvýš poslednú doloženú správnu odpoveď.
      const posledna = stav.posledne.otazka?.vysledok;
      if (posledna?.druh === "otazka" && posledna.zadanie?.skolskyPredmet === "matematika" &&
          posledna.spravna === true) spravneDoBonusu = 1;
    }
  }

  return { ...stav.priebeh, matematika: { ...matematika, spravneDoBonusu } };
}

function migrovatSerieMatematiky(priebeh) {
  if (!jeZaznamUlozenia(priebeh.matematika)) return priebeh;
  // Staré uloženie pozná iba sériu práve zvolenej úrovne.
  const { seria, ...matematika } = priebeh.matematika;
  const { uroven } = matematika;
  const seriePodlaPasma = {};
  if (Number.isInteger(uroven) && uroven >= 1 && uroven <= 9 &&
      Number.isSafeInteger(seria) && seria > 0) {
    seriePodlaPasma[uroven] = Math.min(5, seria);
  }
  return { ...priebeh, matematika: { ...matematika, seriePodlaPasma } };
}

function vytvoritIdPokusu() {
  const bajty = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bajty, (bajt) => bajt.toString(16).padStart(2, "0")).join("");
}

// Retire old purchases and rounds together in a single save revision.
function upravitStareNakupyAHry(stav) {
  const p=stav.priebeh,n={...p};
  let changed=false;
  if(p.minihra?.kind==="zapas" || p.minihra?.kind==="vystava"){delete n.minihra;changed=true;}
  if(Object.hasOwn(p,"futbal2dArchivV1")){delete n.futbal2dArchivV1;changed=true;}
  if(jeZaznamUlozenia(p.vystavba) && Object.hasOwn(p.vystavba,"players")){
    n.vystavba={...p.vystavba};delete n.vystavba.players;changed=true;
  }
  if(jeZaznamUlozenia(p.ozdoby)){
    // Ownership is recorded by key, independently of the active season.
    // Keep the receipt for badges and for older clients that still list summer.
    const refund=5000;
    if(Object.hasOwn(p.ozdoby,"leto") && typeof p.ozdoby.leto==="boolean" &&
       p.vrateneZaLeto!==true && Number.isFinite(p.mince) &&
       p.mince>=0 && p.mince<=Number.MAX_SAFE_INTEGER-refund){
      n.mince=p.mince+refund;
      n.vrateneZaLeto=true;
      changed=true;
    }
    const keys=["dres","tribuny","ohnostroj","maskot"].filter(k=>Object.hasOwn(p.ozdoby,k));
    if(keys.length){n.ozdoby={...p.ozdoby};for(const k of keys)delete n.ozdoby[k];changed=true;}
  }
  // The cut-over is part of the same exclusive transaction as other v7 migrations.
  const next={...stav,priebeh:n};
  if(typeof MestoMix!=="undefined" && !p.spolocnyBonus?.migrovane) {
    const copy=skopirovatJson(next);
    MestoMix.migrate(copy);
    return copy;
  }
  return changed?next:null;
}

function vytvoritUlozenieHry({
  ziskatUlozisko = () => window.localStorage,
  ziskatZamky = () => globalThis.navigator?.locks,
  docasnaUkazka = false,
} = {}) {
  let stav = novyHernyStav();
  let ulozisko;
  let zamky;
  let inicializacia;
  let stavUlozenia = "neoverene";
  let idUkazky = 0;
  let vlastnikProfilu = null;

  function aktivnyProfilZUloziska() {
    try {
      const store = ulozisko || ziskatUlozisko();
      const raw = store?.getItem?.("mestecko-vedomosti-profily");
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && typeof data === "object" && typeof data.aktivnyId === "string" && data.aktivnyId.length > 0
        ? data.aktivnyId
        : null;
    } catch {
      return null;
    }
  }

  function prehlad(vysledok = "nacitane", extra = null) {
    const out = { vysledok, stavUlozenia, stav: skopirovatJson(stav) };
    if (extra && typeof extra === "object") Object.assign(out, extra);
    return out;
  }

  function nacitatZapis(kluc) {
    try {
      return { zapis: ulozisko.getItem(kluc) };
    } catch {
      stavUlozenia = "odmietnute";
      return null;
    }
  }

  function zapisat(kluc, zapis) {
    try {
      ulozisko.setItem(kluc, zapis);
      if (ulozisko.getItem(kluc) !== zapis) throw new Error("Zápis sa nezachoval.");
      return true;
    } catch {
      stavUlozenia = "odmietnute";
      return false;
    }
  }

  // Called only inside the existing exclusive native-profile Web Lock.
  function ulozitMigracie(povinne=false,jeMigraciaV6=false) {
    const vycisteny=upravitStareNakupyAHry(stav);
    if(!vycisteny && !povinne)return "bezZmeny";
    const novy=vycisteny||jeMigraciaV6?{...(vycisteny??stav),revizia:stav.revizia+1}:stav;
    if(!platnyHernyStav(novy)){stavUlozenia="odmietnute";return null;}
    if(!zapisat(KLUC_ULOZENIA_HRY,JSON.stringify(novy)))return null;
    stav=novy;
    return "ulozene";
  }

  function nacitatHernyStav(zapis, povolitMigraciu = false) {
    const result=dekodovatHernyStav(zapis,povolitMigraciu);
    if (!result) return result;
    const n=stav.nastavenia;
    // Staršie verzie označili aj predvolený jazyk za vybraný. Klik na vlajku ukladá jazykRozhrania.
    if (n.vek === null && n.zvolenyJazyk && n.jazykRozhrania === undefined) {
      n.zvolenyJazyk = false;
      result.migrovane = true;
    }
    if (n.vek>14 && n.rocnik && n.rocnik!==9 && !n.vlastnyRocnik) {
      n.rocnik=9;
      n.vlastnyRocnik=false;
      obnovitPocitadlaRocnika(stav.priebeh);
      result.migrovane=true;
    }
    // Cancel unresolved attempts from the removed activity without resetting
    // any subject history, accumulated progress, or earned coins.
    if(MestoPredmety.retireCoinAttempts(stav.priebeh,n.jazyk))result.migrovane=true;
    return result;
  }

  function obnovitPocitadlaRocnika(priebeh) {
    for (const rec of [priebeh.matematika,...Object.values(priebeh.ucivo || {})]) {
      if (rec) obnovitPocitadlaUrovne(rec,rec.uroven || 1);
    }
  }

  function dekodovatHernyStav(zapis, povolitMigraciu) {
    try {
      const data = JSON.parse(zapis);
      if (jeZaznamUlozenia(data) && Number.isInteger(data.verzia) && data.verzia > VERZIA_ULOZENIA_HRY) {
        stavUlozenia = "novsiaVerzia";
        return false;
      }
      if (povolitMigraciu && platnyHernyStav(data, 1)) {
        // Zachováme čakajúce zadania, ID pokusov aj už uložené výsledky K04.
        stav = {
          ...data,
          verzia: VERZIA_ULOZENIA_HRY,
          nastavenia: { ...data.nastavenia, zvolenyJazyk: false, vek: null },
          priebeh: migrovatSerieMatematiky(data.priebeh),
        };
        return { migrovane: true };
      }
      if (povolitMigraciu && (data?.verzia === 2 || data?.verzia === 3) && platnyHernyStav(data, data.verzia)) {
        const priebeh = data.verzia === 2 ? migrovatBonusZVerzie2(data) : data.priebeh;
        stav = { ...data, verzia: VERZIA_ULOZENIA_HRY, priebeh: migrovatSerieMatematiky(priebeh) };
        return { migrovane: true };
      }
      if (povolitMigraciu && data?.verzia===4 && platnyHernyStav(data,4)) {
        stav={...data, verzia:VERZIA_ULOZENIA_HRY, priebeh:MestoPredmety.migrate(data.priebeh)};
        return {migrovane:true};
      }
      if (povolitMigraciu && data?.verzia === 5 && platnyHernyStav(data,5)) {
        const settings=data.nastavenia;
        const grade=settings.rocnik || MestoUcivo.grade(settings.vek);
        const previous=data.priebeh.ucivo?.fyzika;
        if(previous && grade<5){
          data.priebeh.ucivo.prirodoveda=previous;
          delete data.priebeh.ucivo.fyzika;
        }
        stav = {...data, verzia: VERZIA_ULOZENIA_HRY};
        return {migrovane: true};
      }
      if (povolitMigraciu && platnyHernyStav(data, 6)) {
        // Same native key and Web Lock; do not shadow or lower any durable profile.
        stav = {...data, verzia:VERZIA_ULOZENIA_HRY};
        return {migrovane:true, jeMigraciaV6:true};
      }
      if (!platnyHernyStav(data)) throw new Error("Neplatný herný stav.");
      stav = data;
      return { migrovane: false };
    } catch {
      stavUlozenia = "poskodene";
      return false;
    }
  }

  function nacitatPriStarte() {
    const ulozeny = nacitatZapis(KLUC_ULOZENIA_HRY);
    if (!ulozeny) return null;
    if (ulozeny.zapis !== null) {
      const nahraty = nacitatHernyStav(ulozeny.zapis, true);
      return nahraty ? { ...ulozeny, ...nahraty } : null;
    }

    const stary = nacitatZapis(KLUC_ULOZENIA_K02);
    if (!stary) return null;
    try {
      stav = migrovatK02(stary.zapis);
    } catch {
      stavUlozenia = "poskodene";
      return null;
    }
    return ulozeny;
  }

  async function pripravitUlozenie() {
    try {
      ulozisko = ziskatUlozisko();
      zamky = ziskatZamky();
      if (typeof zamky?.request !== "function") {
        if (nacitatPriStarte()) stavUlozenia = "bezZamku";
        return;
      }

      await zamky.request(KLUC_ULOZENIA_HRY, { mode: "exclusive" }, () => {
        const ulozeny = nacitatPriStarte();
        if (!ulozeny) return;

        // First save/old schema migration and retirement share one durable write.
        const migracia=ulozitMigracie(ulozeny.zapis===null || ulozeny.migrovane,ulozeny.jeMigraciaV6===true);
        if(!migracia)return;
        if(migracia==="bezZmeny"){
          // Overíme zápis pred hraním, pričom existujúca uložená hra zostane nedotknutá.
          const sonda = KLUC_ULOZENIA_HRY + "-sonda-" + vytvoritIdPokusu();
          if (!zapisat(sonda, "1")) return;
          ulozisko.removeItem(sonda);
        }
        stavUlozenia = "dostupne";
      });
    } catch {
      stavUlozenia = "odmietnute";
    } finally {
      // A storage-denied demo still uses the same transient question rules.
      if(stavUlozenia!=="dostupne" && docasnaUkazka && typeof MestoMix!=="undefined")MestoMix.migrate(stav);
    }
  }

  function pripravitRaz() {
    if (inicializacia == null) inicializacia = pripravitUlozenie();
    return inicializacia;
  }

  function inicializovat() {
    return pripravitRaz().then(() => prehlad());
  }

  function upravit(uprava, trvalo) {
    const navrh = skopirovatJson(stav);
    const vysledok = uprava(navrh);
    if (!vysledok) return prehlad("bezZmeny");
    if (typeof vysledok === "string") return prehlad(vysledok);
    // Old cached rules can run beside the new saver; reject retired writes and debits together.
    if (upravitStareNakupyAHry(navrh)) return prehlad("neulozene");

    // After changing school year, keep the town and the practice levels.
    // Evidence for the next promotion must come from the new curriculum.
    // A valid full backup restore brings its own consistent counters and routes.
    if (stav.nastavenia.vek !== null && vysledok.zachovatStavZalohy !== true) {
      const inyRocnik=MestoPredmety.settings(stav).rocnik!==MestoPredmety.settings(navrh).rocnik;
      const inyJazyk=kodRozhrania(stav.nastavenia)!==kodRozhrania(navrh.nastavenia);
      if(inyRocnik)obnovitPocitadlaRocnika(navrh.priebeh);
      if(inyRocnik||inyJazyk)MestoPredmety.invalidateRoutes(navrh.priebeh);
    }
    navrh.revizia += 1;
    if (!platnyHernyStav(navrh)) throw new TypeError("Neplatný návrh uloženia.");
    if (trvalo && !zapisat(KLUC_ULOZENIA_HRY, JSON.stringify(navrh))) {
      return prehlad("neulozene");
    }
    stav = navrh;
    return prehlad(trvalo ? vysledok.uspech : "docasne");
  }

  async function vykonat(uprava, { lenTrvalo = false, znovaOverit = false, ocakavanyProfilId = undefined } = {}) {
    await pripravitRaz();
    const cielovyProfil = ocakavanyProfilId !== undefined ? ocakavanyProfilId : vlastnikProfilu;
    let vZamku = false;
    try {
      if (stavUlozenia === "dostupne") {
        return await zamky.request(KLUC_ULOZENIA_HRY, { mode: "exclusive" }, () => {
          vZamku = true;
          if (stavUlozenia !== "dostupne") return prehlad("neulozene");
          const aktualnyProfil = aktivnyProfilZUloziska();
          if (cielovyProfil && aktualnyProfil && aktualnyProfil !== cielovyProfil) {
            return prehlad("inyProfil", { aktivnyProfilId: aktualnyProfil });
          }
          const ulozeny = nacitatZapis(KLUC_ULOZENIA_HRY);
          if (!ulozeny) return prehlad("neulozene");
          if (ulozeny.zapis === null) {
            stavUlozenia = "odmietnute";
            return prehlad("neulozene");
          }
          if (!nacitatHernyStav(ulozeny.zapis) || !ulozitMigracie()) return prehlad("neulozene");
          return uprava ? upravit(uprava, true) : prehlad();
        });
      }
      if (lenTrvalo && znovaOverit && stavUlozenia === "odmietnute" && typeof zamky?.request === "function") {
        return await zamky.request(KLUC_ULOZENIA_HRY, { mode: "exclusive" }, () => {
          vZamku = true;
          const aktualnyProfil = aktivnyProfilZUloziska();
          if (cielovyProfil && aktualnyProfil && aktualnyProfil !== cielovyProfil) {
            return prehlad("inyProfil", { aktivnyProfilId: aktualnyProfil });
          }
          const ulozeny = nacitatZapis(KLUC_ULOZENIA_HRY);
          if (!ulozeny || ulozeny.zapis === null) return prehlad("neulozene");
          if (!nacitatHernyStav(ulozeny.zapis) || !ulozitMigracie()) return prehlad("neulozene");
          const res = uprava ? upravit(uprava, true) : prehlad();
          const trvaloZapisane = res.vysledok === "ulozene" || res.vysledok === "garazLakPotvrdeny" ||
            res.vysledok === "obchodKupene" || res.vysledok === "obchodPredane" || res.vysledok === "obchodVratene";
          if (trvaloZapisane) {
            stavUlozenia = "dostupne";
            return { ...res, stavUlozenia };
          }
          stavUlozenia = "odmietnute";
          return res.vysledok === "neulozene" ? prehlad("neulozene") : res;
        });
      }
    } catch (chyba) {
      if (vZamku) throw chyba;
      stavUlozenia = "odmietnute";
      return prehlad("neulozene");
    }
    if (!uprava) return prehlad();
    if (cielovyProfil) {
      const aktualnyProfil = aktivnyProfilZUloziska();
      if (aktualnyProfil && aktualnyProfil !== cielovyProfil) {
        return prehlad("inyProfil", { aktivnyProfilId: aktualnyProfil });
      }
    }
    return !lenTrvalo && docasnaUkazka ? upravit(uprava, false) : prehlad("neulozene");
  }

  function vytvoritPokus(navrh, druh, zadanie) {
    if (!DRUHY_POKUSOV.includes(druh) || !jeZaznamUlozenia(zadanie) || navrh.cakajuce[druh]) {
      throw new TypeError("Neplatné alebo obsadené zadanie pokusu.");
    }
    const id = stavUlozenia === "dostupne" ? vytvoritIdPokusu() : "docasny-" + ++idUkazky;
    navrh.cakajuce[druh] = { id, zadanie: skopirovatJson(zadanie) };
  }

  return {
    inicializovat,
    nacitat: () => vykonat(),
    nastavitVlastnikaProfilu(id) {
      vlastnikProfilu = typeof id === "string" && id.length > 0 ? id : null;
    },
    vlastnikProfilu: () => vlastnikProfilu,

    nastavit(zmeny, {zachovatUlozenyVek = false} = {}) {
      const kluce = ["jazyk", "jazykRozhrania", "zvuk", "hudba", "zvolenyJazyk", "vek","rocnik","vlastnyRocnik","fyzikaOd","chemiaOd"];
      const zadane = Object.entries(zmeny).filter(([, hodnota]) => hodnota !== undefined);
      if (zadane.some(([kluc]) => !kluce.includes(kluc))) throw new TypeError("Neznáme nastavenie hry.");
      return vykonat((navrh) => {
        const zmenene = zachovatUlozenyVek && navrh.nastavenia.vek !== null
          ? zadane.filter(([kluc]) => !["vek","rocnik","vlastnyRocnik"].includes(kluc)) : zadane;
        if (zmenene.every(([kluc, hodnota]) => navrh.nastavenia[kluc] === hodnota)) return null;
        const nove = { ...navrh.nastavenia, ...Object.fromEntries(zmenene) };
        if (!platneNastaveniaHry(nove)) throw new TypeError("Neplatné nastavenia hry.");
        // Start the new house only when a player actually finishes registration.
        // K24 profiles that already lived in town keep their existing house.
        if (navrh.nastavenia.vek === null && nove.vek !== null &&
            !navrh.priebeh.postaveneDomy?.includes("06") && !navrh.priebeh.vystavba &&
            !navrh.priebeh.matematika && !navrh.priebeh.dom06 && !navrh.priebeh.veci?.length) {
          navrh.priebeh.prvyDom = 0;
          navrh.priebeh.postaveneDomy = [];
        }
        navrh.nastavenia = nove;
        if(typeof MestoMix!=="undefined")MestoMix.translateFeedback(navrh);
        return { uspech: "ulozene" };
      });
    },

    // Keep settings, parent credentials and affected lesson attempts in one revision.
    zmenitDom(uprava) {
      return vykonat(navrh => uprava(navrh) ? {uspech: "ulozene"} : null);
    },

    // Validate and restore a full v7 backup file atomically under the profile Web Lock.
    obnovitZalohu(surovy, moznosti = {}) {
      return vykonat((navrh) => {
        if (!jeZaznamUlozenia(surovy)) return "neplatny";
        let kopia;
        try { kopia = skopirovatJson(surovy); } catch { return "neplatny"; }
        if (!platnyHernyStav(kopia, VERZIA_ULOZENIA_HRY)) return "neplatny";
        const upraveny = upravitStareNakupyAHry(kopia) || kopia;
        if (!platnyHernyStav(upraveny, VERZIA_ULOZENIA_HRY)) return "neplatny";
        navrh.nastavenia = upraveny.nastavenia;
        navrh.odpovedK02 = upraveny.odpovedK02;
        navrh.cakajuce = upraveny.cakajuce;
        navrh.posledne = upraveny.posledne;
        navrh.priebeh = upraveny.priebeh;
        navrh.revizia = Math.max(navrh.revizia, upraveny.revizia);
        return { uspech: "ulozene", zachovatStavZalohy: true };
      }, { lenTrvalo: true, znovaOverit: true, ...moznosti });
    },

    // A question and its reward must change the pending slot and progress together.
    upravitOtazky(zmena) {
      return vykonat(navrh => zmena(navrh) ? {uspech:"ulozene"} : null);
    },

    upravitPriebeh(vypocitat, moznosti) {
      return vykonat((navrh) => {
        const priebeh = vypocitat(skopirovatJson(navrh));
        if (priebeh === null) return null;
        if (priebeh === "konflikt") return priebeh;
        if (!jeZaznamUlozenia(priebeh)) throw new TypeError("Neplatný priebeh hry.");
        navrh.priebeh = skopirovatJson(priebeh);
        return { uspech: "ulozene" };
      },moznosti);
    },

    potvrditLakGaraze(kod, ocakavanaRevizia, model, lot) {
      // The action-specific result is acknowledged only after the locked, persistent write.
      return vykonat((navrh) => {
        const {status, priebeh}=MestoGarazLak.quote(navrh,kod,ocakavanaRevizia,model,lot);
        if(status!=="garazLakPotvrdeny")return status;
        navrh.priebeh=priebeh;
        return {uspech:status};
      },{lenTrvalo:true,znovaOverit:true});
    },

    potvrditObchodGaraze(claim) {
      return vykonat(navrh=>{
        const {status,priebeh}=MestoGarazObchodAuta.quote(navrh,claim);
        if(!priebeh)return status;
        navrh.priebeh=priebeh;
        return {uspech:status};
      },{lenTrvalo:true,znovaOverit:true});
    },

    // Výrobca zadania sa spustí až po zamknutom načítaní prázdneho slotu.
    otvoritPokus(druh, vytvoritZadanie) {
      if (!DRUHY_POKUSOV.includes(druh)) throw new TypeError("Neznámy druh pokusu.");
      return vykonat((navrh) => {
        if (navrh.cakajuce[druh]) return "obnovene";
        const pracovny = skopirovatJson(navrh);
        const zadanie = vytvoritZadanie(pracovny);
        if (zadanie === null) return null;
        // A new math (or other) question may also advance the saved deck.
        navrh.priebeh = skopirovatJson(pracovny.priebeh);
        vytvoritPokus(navrh, druh, zadanie);
        return { uspech: "otvorene" };
      });
    },

    // Synchrónne pravidlá vrátia { vysledok, priebeh, dalsiePokusy? }.
    // Zvuk a animácia patria volajúcemu po výsledku "potvrdene".
    potvrditPokus(id, vyhodnotit) {
      if (!jeIdPokusu(id)) throw new TypeError("Chýba ID pokusu.");
      return vykonat((navrh) => {
        if (DRUHY_POKUSOV.some((druh) => navrh.posledne[druh]?.id === id)) return "opakovane";
        const druh = DRUHY_POKUSOV.find((nazov) => navrh.cakajuce[nazov]?.id === id);
        if (!druh) return "neplatny";

        const vyhodnotenie = vyhodnotit({
          druh,
          ...skopirovatJson(navrh.cakajuce[druh]),
          stav: skopirovatJson(navrh),
        });
        if (vyhodnotenie === null) return "neplatny";
        const { vysledok, priebeh, dalsiePokusy = [] } = vyhodnotenie;
        if (!jeZaznamUlozenia(vysledok) || !jeZaznamUlozenia(priebeh) || !Array.isArray(dalsiePokusy)) {
          throw new TypeError("Neplatný výsledok pokusu.");
        }

        navrh.cakajuce[druh] = null;
        navrh.posledne[druh] = { id, vysledok: skopirovatJson(vysledok) };
        navrh.priebeh = skopirovatJson(priebeh);
        for (const dalsi of dalsiePokusy) {
          vytvoritPokus(navrh, dalsi.druh, dalsi.zadanie);
        }
        return { uspech: "potvrdene" };
      });
    },
  };
}
