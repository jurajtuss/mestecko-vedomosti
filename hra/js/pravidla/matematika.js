"use strict";

const DOMY_MATEMATIKY = Array.from({ length: 30 }, (_, index) => String(index + 1).padStart(2, "0"))
  .filter((id) => id !== "06");
const SPRAVNE_NA_BONUS = 10;

function stavMatematiky(priebeh) {
  return {
    uroven: 1,
    poradie: 0,
    odpovedeUrovne: 0,
    dalsiaPonukaOd: 100,
    spravneDoKroku: 0,
    spravneDoBonusu: 0,
    kroky: 0,
    blok20: [],
    blok30: [],
    poslednych40: [],
    nedavne: [],
    chybyOtazok: {},
    skoro: [],
    dalsiDen: [],
    seriePodlaPasma: {},
    odznaky: [],
    odmietnutePostupy: 0,
    ponukaUrovne: null,
    pokracovanie: null,
    ...priebeh.matematika,
  };
}

function pravidlaOdmenMatematiky() {
  return {odmena:5, prahKroku:10, stropMinci:800, stropKrokov:12};
}

// This is profile progress, independent of the resettable promotion windows.
function odmenaZaStupen(priebeh,mat,subject,vysledok) {
  if (!vysledok.spravna || mat.uroven<2 || mat.uroven>9) return;
  const key=subject+"/"+mat.uroven;
  const bonus=priebeh.odmenyStupnov || {};
  const count=Number.isInteger(bonus[key])?Math.max(0,bonus[key]):0;
  if (count>=10) return;
  priebeh.odmenyStupnov={...bonus,[key]:count+1};
  if (count===9) {
    priebeh.mince+=10;
    vysledok.motivacia=10;
    vysledok.zmenaMinci+=10;
  }
}

function miestnyDatum(datum = new Date()) {
  return MestoCas.day(datum);
}

function vyberNahodne(zoznam, nahodne) {
  return zoznam[Math.floor(nahodne() * zoznam.length)];
}

function zamiesatZoznam(zoznam, nahodne) {
  const a = zoznam.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nahodne() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The shared history replaces per-building decks. A pending attempt is
// still frozen by its own token. Selection alone does not count as display.
function vybratZHistorie(priebeh,sada,nahodne,bonus=false) {
  return MestoHistoria.order(sada,MestoHistoria.history(priebeh),nahodne,bonus)[0] || null;
}

function aktivnaMatematika(stav) {
  const matematika = stavMatematiky(stav.priebeh);
  const { pokracovanie, ponukaUrovne } = matematika;
  if (pokracovanie) {
    const posledny = stav.posledne[pokracovanie.druh];
    if (posledny?.id === pokracovanie.id) return { druh: "vysledok", ...posledny };
  }
  const druh = stav.cakajuce.bonus ? "bonus" : stav.cakajuce.skuska ? "skuska" : "otazka";
  if (druh === "otazka" && ponukaUrovne) return { druh: "ponuka", ...ponukaUrovne };
  const pokus = stav.cakajuce[druh];
  if (!pokus) return null;
  const rocnik = MestoPredmety.settings(stav).rocnik;
  const stupen = MestoStavba.staviaDom(stav.priebeh) ? 1 : Math.min(9, matematika.uroven + (druh === "bonus" ? 1 : 0));
  let sada = matematikaPreRocnik(stupen, rocnik);
  for(let l=stupen-1;druh==="bonus"&&!sada.length&&l>=1;l--)sada=matematikaPreRocnik(l,rocnik);
  const povodne = pokus.zadanie;
  if (!sada.length) return null;
  // A remapped old attempt must not change after its display updates history.
  const stored=stav.priebeh.historiaOtazok;
  const fixed=stored?.math?.[druh];
  const seen=fixed?.token===pokus.id?fixed:stored?.tail?.findLast?.(e=>e.token===pokus.id);
  const random=nahodaSoSemienkom(MestoOdpovede.seed(pokus.id));
  const vybrane = sada.find(q => q.idOtazky === povodne.idOtazky) ||
    sada.find(q=>q.idOtazky===seen?.id) ||
    (druh==="bonus"?vytvoritBonusoveZadanie(matematika,random,l=>matematikaPreRocnik(l,rocnik),stav.priebeh)
      :vybratZHistorie(stav.priebeh,sada,random));
  if(!vybrane)return null;
  const zadanie = {...vybrane};
  if (povodne.skuska) zadanie.skuska = povodne.skuska;
  if (povodne.navrat && vybrane.idOtazky === povodne.idOtazky) zadanie.navrat = povodne.navrat;
  if (druh === "otazka" && povodne.dveMoznosti && rocnik >= 5 && /^\d+$/.test(zadanie.spravnaOdpoved) && Number(zadanie.spravnaOdpoved) >= 6) zadanie.dveMoznosti = true;
  return { druh, id:pokus.id, zadanie };
}

function vytvoritBezneZadanie(stav, dnes = miestnyDatum(), nahodne = Math.random) {
  if (stav.nastavenia.vek === null || aktivnaMatematika(stav)) return null;
  const mat = stavMatematiky(stav.priebeh);
  const poradove = mat.poradie + 1;
  const rocnik = MestoPredmety.settings(stav).rocnik;
  const uvod = MestoStavba.staviaDom(stav.priebeh);
  const sada = matematikaPreRocnik(uvod?1:mat.uroven, rocnik);
  if (!sada.length) return null;
  const povolena = q => sada.some(item => item.idOtazky === q.idOtazky);
  const skora = mat.skoro.find((chyba) => povolena(chyba.otazka) && chyba.po <= poradove);
  const starsia = mat.dalsiDen.find((chyba) => povolena(chyba.otazka) && chyba.datum < dnes);
  const zapisat = (task) => {
    stav.priebeh = { ...stav.priebeh, matematika: mat };
    return task;
  };
  if (skora) {
    return zapisat({ ...skora.otazka, uroven:mat.uroven, navrat: "skoro" });
  }
  if (starsia) {
    return zapisat({ ...starsia.otazka, uroven:mat.uroven, navrat: "dalsiDen" });
  }

  const task = vybratZHistorie(stav.priebeh,sada,nahodne);
  const starsi = !uvod && rocnik >= 5;
  return zapisat(starsi && /^\d+$/.test(task.spravnaOdpoved) && Number(task.spravnaOdpoved)>=6 && nahodne()<0.15
    ? {...task,dveMoznosti:true} : task);
}

function vytvoritBonusoveZadanie(mat, nahodne, pool, priebeh) {
  for (let level=Math.min(mat.uroven+1,9);level>=1;level--) {
    const sada=pool(level);
    if (!sada.length) continue;
    const safe=sada.filter(q=>MestoHistoria.usage(q,priebeh.historiaOtazok).age>2);
    const poolNow=safe.length?safe:sada;
    const clean=poolNow.filter(q=>!Object.hasOwn(mat.chybyOtazok,q.idOtazky));
    if (clean.length) return vybratZHistorie(priebeh,clean,nahodne,true);
    const oldest=Math.min(...poolNow.map(q=>mat.chybyOtazok[q.idOtazky]));
    return vybratZHistorie(priebeh,poolNow.filter(q=>mat.chybyOtazok[q.idOtazky]===oldest),nahodne,true);
  }
  return null;
}

function ciselneHodnoty(odpoved) {
  const text = odpoved.trim().replace(/[−–]/g, "-").replace(/\s+/g, " ").replace(/^([+-]) /, "$1");
  const moznosti = new Set();
  const clearThousands = /^[+-]?[1-9]\d{0,2}(?:([.,])\d{3})+$/.exec(text);
  if (clearThousands) {
    const sep = clearThousands[1];
    const groups = text.replace(/^[+-]/, "").split(sep);
    if (groups.length >= 3 || groups[1] === "000") {
      moznosti.add(Number(text.split(sep).join("")));
    }
  }
  for (const [skupina, desatinna] of [[",", "."], [".", ","], [" ", "."], [" ", ","]]) {
    const znak = (s) => s === "." ? "\\." : s;
    const vzor = new RegExp("^[+-]?[1-9]\\d{0,2}(?:" + znak(skupina) + "\\d{3})+(?:" +
      znak(desatinna) + "\\d+)?$");
    if (vzor.test(text)) moznosti.add(Number(text.split(skupina).join("").replace(desatinna, ".")));
  }
  if (/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) {
    const isPureThousands = clearThousands && (text.split(clearThousands[1]).length >= 3 || text.endsWith("000"));
    if (!isPureThousands) moznosti.add(Number(text.replace(",", ".")));
  }
  const zlomok = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(text);
  if (zlomok && Number(zlomok[2]) !== 0) moznosti.add(Number(zlomok[1]) / Number(zlomok[2]));
  return [...moznosti].filter(Number.isFinite);
}

function spravnaMatematickaOdpoved(odpoved, ocakavana) {
  const spravna = ciselneHodnoty(ocakavana)[0];
  return ciselneHodnoty(odpoved).includes(spravna);
}

function obnovitPocitadlaUrovne(mat, uroven) {
  Object.assign(mat, {
    uroven,
    odpovedeUrovne: 0,
    dalsiaPonukaOd: 100,
    blok20: [],
    blok30: [],
    poslednych40: [],
    balicek: null,
    balicekBonus: null,
    odmietnutePostupy: 0,
    ponukaUrovne: null,
  });
}

function rovnakaOtazkaNaUrovni(a, b) {
  return a.idOtazky === b.idOtazky;
}

function zapisatChybuMatematiky(mat, zadanie, datum) {
  const { navrat, ...otazka } = zadanie;
  if (otazka.uroven == null) otazka.uroven = mat.uroven;
  mat.chybyOtazok = { ...mat.chybyOtazok, [otazka.idOtazky]: mat.poradie };
  if (!mat.skoro.some((chyba) => rovnakaOtazkaNaUrovni(chyba.otazka, otazka))) {
    mat.skoro = [...mat.skoro, { otazka, po: mat.poradie + 4 }].slice(-20);
  }
  if (!mat.dalsiDen.some((chyba) => rovnakaOtazkaNaUrovni(chyba.otazka, otazka))) {
    mat.dalsiDen = [...mat.dalsiDen, { otazka, datum }].slice(-30);
  }
}

function vyhodnotitBezneZadanie(priebeh, mat, zadanie, vysledok, datum, nahodne, predmet = {}) {
  const pravidla = pravidlaOdmenMatematiky(mat);
  const { spravna } = vysledok;
  const staviaPrvyDom = MestoStavba.staviaDom(priebeh);
  const dalsiePokusy = [];
  const subject=predmet.subject || "matematika";
  const partial=vysledok.ciastocna===true;
  HouseRules.record(priebeh, subject, spravna, datum, partial);
  mat.poradie += 1;
  mat.nedavne = [...mat.nedavne, zadanie.idOtazky].slice(-20);
  if (zadanie.navrat) {
    mat[zadanie.navrat] = mat[zadanie.navrat].filter(({ otazka }) => !rovnakaOtazkaNaUrovni(otazka, zadanie));
  }
  if (partial) {
    Object.assign(vysledok,MestoStavba.answer(priebeh,subject,predmet.vetva ?? "domy",false,pravidla,datum,{partial:true}));
    return [];
  }
  mat.odpovedeUrovne += 1;
  mat.poslednych40 = [...mat.poslednych40, spravna].slice(-40);

  const pasmo = predmet.band ?? mat.uroven;
  const seria = spravna ? Math.min(5, (mat.seriePodlaPasma[pasmo] ?? 0) + 1) : 0;
  mat.seriePodlaPasma = { ...mat.seriePodlaPasma, [pasmo]: seria };
  const opakovanaChyba = Boolean(zadanie.navrat) || Object.hasOwn(mat.chybyOtazok || {}, zadanie.idOtazky);
  if (spravna) {
    if (!predmet.mixed && !staviaPrvyDom) mat.spravneDoBonusu += 1;
    if (seria === 5 && !mat.odznaky.includes(pasmo)) {
      mat.odznaky = [...mat.odznaky, pasmo];
      vysledok.odznak = true;
    }
  } else {
    if (predmet.mixed) mat.chybyOtazok[zadanie.idOtazky]=mat.poradie;
    else zapisatChybuMatematiky(mat, zadanie, priebeh.denneOdmeny?.datum>datum?priebeh.denneOdmeny.datum:datum);
  }
  const branch = predmet.vetva ?? "domy";
  Object.assign(vysledok, MestoStavba.answer(priebeh, predmet.subject || "matematika", branch, spravna, pravidla, datum, {
    badge: vysledok.odznak ? (predmet.badgeKey || "matematika") + "/" + pasmo : null,
    partial: vysledok.ciastocna === true,
    retry: Boolean(zadanie.navrat),
    fixed: zadanie.navrat === "skoro" || Boolean(zadanie.neopravena),
    noPenalty: opakovanaChyba,
  }));
  odmenaZaStupen(priebeh,mat,subject,vysledok);
  // A capped answer can earn credit without advancing construction.
  if (!predmet.mixed && staviaPrvyDom) mat.spravneDoBonusu = priebeh.prvyDom;
  mat.kroky = priebeh.vystavba.steps[branch];
  mat.spravneDoKroku = priebeh.vystavba.partial[branch] || 0;

  mat.blok20 = [...mat.blok20, spravna];
  if (mat.blok20.length === 20) {
    const spravne = mat.blok20.filter(Boolean).length;
    mat.blok20 = [];
    if (spravne < 10 && mat.uroven > 1) mat.ponukaUrovne = { id: vysledok.id, ciel: mat.uroven - 1 };
  }

  mat.blok30 = mat.poslednych40.slice(-30);
  if (mat.uroven < 9 && mat.odpovedeUrovne >= Math.max(100, mat.dalsiaPonukaOd) &&
      mat.blok30.length === 30 && mat.blok30.filter(Boolean).length >= 26) {
    mat.ponukaUrovne = { id: vysledok.id, ciel: mat.uroven + 1 };
    mat.dalsiaPonukaOd = mat.odpovedeUrovne + 30;
  }

  if (!predmet.mixed && mat.spravneDoBonusu >= SPRAVNE_NA_BONUS) {
    const bonus=vytvoritBonusoveZadanie(mat,nahodne,predmet.pool,priebeh);
    if (bonus) {
      mat.spravneDoBonusu -= SPRAVNE_NA_BONUS;
      dalsiePokusy.push({druh:"bonus",zadanie:bonus});
    }
  }
  return dalsiePokusy;
}

function vyhodnotitBonusoveZadanie(priebeh, mat, vysledok, nahodne) {
  if (!vysledok.spravna) {
    mat.chybyOtazok = { ...mat.chybyOtazok, [vysledok.zadanie.idOtazky]: mat.poradie };
    return;
  }

  HouseRules.give(priebeh, vysledok, nahodne);
}

function vyhodnotitSkuskoveZadanie(mat, zadanie, vysledok) {
  const skuska = zadanie.skuska;
  const odpovede = [...skuska.odpovede, { odpoved: vysledok.odpoved, spravna: vysledok.spravna }];
  if (odpovede.length < skuska.otazky.length) {
    return [{
      druh: "skuska",
      zadanie: { ...skuska.otazky[odpovede.length], skuska: { ...skuska, odpovede } },
    }];
  }

  const spravne = odpovede.filter(({ spravna }) => spravna).length;
  vysledok.koniecSkusky = { spravne, uroven: mat.uroven, odpovede };
  return [];
}

function vyhodnotitMatematickuOdpoved(pokus, odpoved, datum = miestnyDatum(), nahodne = Math.random, zobrazeneId = null) {
  const { druh, id, stav } = pokus;
  const aktualna = aktivnaMatematika(stav);
  if (stav.nastavenia.vek === null || aktualna?.id !== id || aktualna.druh !== druh) return null;
  const zadanie = aktualna.zadanie;
  if (zobrazeneId && zadanie.idOtazky !== zobrazeneId) return null;
  const rocnik = MestoPredmety.settings(stav).rocnik;
  const q = MestoOdpovede.math(zadanie,stav.nastavenia.jazyk,id,rocnik);
  const credit = MestoOdpovede.grade(q,odpoved);
  if(credit===null)return null;
  const spravna = credit===1;
  const priebeh = { ...stav.priebeh };
  MestoHistoria.record(priebeh,zadanie,id,druh);
  const mat = stavMatematiky(priebeh);
  const vysledok = { id, druh, odpoved:[].concat(odpoved).join(" · "), zadanie:zadanie.dveMoznosti && q.required===1 ? {...zadanie,dveMoznosti:false} : zadanie, spravna, ciastocna:credit===0.5 };
  let dalsiePokusy = [];

  if (druh !== "otazka") MestoPrijem.update(priebeh, Date.now(), "answer", null);
  if (druh === "otazka") {
    dalsiePokusy = vyhodnotitBezneZadanie(priebeh, mat, zadanie, vysledok, datum, nahodne, {pool:stupen => matematikaPreRocnik(stupen,rocnik)});
  } else if (druh === "bonus") {
    vyhodnotitBonusoveZadanie(priebeh, mat, vysledok, nahodne);
    if (priebeh.prvyDom === 10) delete priebeh.prvyDom;
  } else if (druh === "skuska") {
    dalsiePokusy = vyhodnotitSkuskoveZadanie(mat, zadanie, vysledok);
  }

  mat.pokracovanie = !spravna || druh === "bonus" || vysledok.koniecSkusky ? { druh, id } : null;
  priebeh.matematika = mat;
  return { vysledok, priebeh, dalsiePokusy };
}

function pokracovatVMatematike(stav, id) {
  const mat = stavMatematiky(stav.priebeh);
  if (mat.pokracovanie?.id !== id) return null;
  mat.pokracovanie = null;
  return { ...stav.priebeh, matematika: mat };
}

function rozhodnutOUrovni(stav, id, prijat) {
  const mat = stavMatematiky(stav.priebeh);
  const aktivna = aktivnaMatematika(stav);
  if (aktivna?.druh !== "ponuka" || aktivna.id !== id) return null;

  if (prijat) {
    obnovitPocitadlaUrovne(mat, aktivna.ciel);
  } else {
    if (aktivna.ciel > mat.uroven) {
      mat.odmietnutePostupy += 1;
      mat.dalsiaPonukaOd = mat.odpovedeUrovne + 30;
    }
    mat.ponukaUrovne = null;
  }
  return { ...stav.priebeh, matematika: mat };
}
