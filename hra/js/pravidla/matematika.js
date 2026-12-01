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

function pravidlaOdmenMatematiky(matematika) {
  const opakuje = matematika.odmietnutePostupy >= 2 &&
    matematika.poslednych40.length === 40 && matematika.poslednych40.filter(Boolean).length >= 38;
  return opakuje
    ? { odmena: 3, prahKroku: 15, stropMinci: 400, stropKrokov: 6 }
    : { odmena: 5, prahKroku: 10, stropMinci: 800, stropKrokov: 12 };
}

function miestnyDatum(datum = new Date()) {
  return MestoCas.day(datum);
}

function vyberNahodne(zoznam, nahodne) {
  return zoznam[Math.floor(nahodne() * zoznam.length)];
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
  const sada = matematikaPreRocnik(stupen, rocnik);
  const povodne = pokus.zadanie;
  const index = povodne.skuska?.odpovede.length ?? MestoOdpovede.seed(pokus.id);
  const vybrane = sada.find(q => q.idOtazky === povodne.idOtazky) || sada[index % sada.length];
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
  const sada = uvod ? matematikaPreRocnik(1, rocnik).slice(0,20) : matematikaPreRocnik(mat.uroven, rocnik);
  const povolena = q => q.uroven === mat.uroven && sada.some(item => item.idOtazky === q.idOtazky);
  const skora = mat.skoro.find((chyba) => povolena(chyba.otazka) && chyba.po <= poradove);
  if (skora) return { ...skora.otazka, navrat: "skoro" };

  const starsia = mat.dalsiDen.find((chyba) => povolena(chyba.otazka) && chyba.datum < dnes);
  if (starsia) return { ...starsia.otazka, navrat: "dalsiDen" };

  const nove = sada.filter((otazka) => !mat.nedavne.includes(otazka.idOtazky));
  const task=vyberNahodne(nove.length ? nove : sada, nahodne);
  const starsi = !uvod && rocnik >= 5;
  return starsi && /^\d+$/.test(task.spravnaOdpoved) && Number(task.spravnaOdpoved)>=6 && nahodne()<0.15
    ? {...task,dveMoznosti:true} : task;
}

function vytvoritBonusoveZadanie(mat, nahodne, pool, pick=vyberNahodne) {
  const ciel = Math.min(mat.uroven + 1, 9);
  for (let uroven = ciel; uroven >= 1; uroven -= 1) {
    const sada = pool(uroven);
    if (sada.length === 0) continue;
    const bezChyby = sada.filter((otazka) => !Object.hasOwn(mat.chybyOtazok, otazka.idOtazky));
    if (bezChyby.length) {
      const najlahsia = Math.min(...bezChyby.map(({ narocnost }) => narocnost));
      return pick(bezChyby.filter(({ narocnost }) => narocnost === najlahsia), nahodne);
    }
    const najstarsia = Math.min(...sada.map(({ idOtazky }) => mat.chybyOtazok[idOtazky]));
    return pick(sada.filter(({ idOtazky }) => mat.chybyOtazok[idOtazky] === najstarsia), nahodne);
  }
  throw new Error("Chýba základná sada matematiky.");
}

function ciselneHodnoty(odpoved) {
  const text = odpoved.trim().replace(/[−–]/g, "-").replace(/\s+/g, " ").replace(/^([+-]) /, "$1");
  const moznosti = new Set();
  if (/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) {
    moznosti.add(Number(text.replace(",", ".")));
  }
  for (const [skupina, desatinna] of [[",", "."], [".", ","], [" ", "."], [" ", ","]]) {
    const znak = (s) => s === "." ? "\\." : s;
    const vzor = new RegExp("^[+-]?\\d{1,3}(?:" + znak(skupina) + "\\d{3})+(?:" +
      znak(desatinna) + "\\d+)?$");
    if (vzor.test(text)) moznosti.add(Number(text.split(skupina).join("").replace(desatinna, ".")));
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
    nedavne: [],
    odmietnutePostupy: 0,
    ponukaUrovne: null,
  });
}

function rovnakaOtazkaNaUrovni(a, b) {
  return a.idOtazky === b.idOtazky && a.uroven === b.uroven;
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
  const staviaPrvyDom = !predmet.subject && MestoStavba.staviaDom(priebeh);
  const dalsiePokusy = [];
  const predoslyDen = priebeh.denneOdmeny;
  const denne = predoslyDen && predoslyDen.datum >= datum
    ? { ...predoslyDen }
    : { datum, mince: 0, kroky: 0 };

  HouseRules.record(priebeh, predmet.subject || "matematika", spravna, datum);
  mat.poradie += 1;
  mat.odpovedeUrovne += 1;
  mat.poslednych40 = [...mat.poslednych40, spravna].slice(-40);
  mat.nedavne = [...mat.nedavne, zadanie.idOtazky].slice(-20);
  if (zadanie.navrat) {
    mat[zadanie.navrat] = mat[zadanie.navrat].filter(({ otazka }) => !rovnakaOtazkaNaUrovni(otazka, zadanie));
  }

  const pasmo = predmet.band ?? mat.uroven;
  const seria = spravna ? Math.min(5, (mat.seriePodlaPasma[pasmo] ?? 0) + 1) : 0;
  mat.seriePodlaPasma = { ...mat.seriePodlaPasma, [pasmo]: seria };
  if (spravna) {
    if (!staviaPrvyDom) mat.spravneDoBonusu += 1;
    if (seria === 5 && !mat.odznaky.includes(pasmo)) {
      mat.odznaky = [...mat.odznaky, pasmo];
      vysledok.odznak = true;
    }
  } else {
    zapisatChybuMatematiky(mat, zadanie, denne.datum);
  }
  Object.assign(vysledok, MestoStavba.answer(priebeh, predmet.subject || "matematika", predmet.lang || "sk", spravna, pravidla, datum, {
    badge: vysledok.odznak ? (predmet.badgeKey || "matematika") + "/" + pasmo : null,
    partial: vysledok.ciastocna === true, retry: Boolean(zadanie.navrat), fixed: zadanie.navrat === "skoro"
  }));
  // A capped answer can earn credit without advancing construction.
  if (staviaPrvyDom) mat.spravneDoBonusu = priebeh.prvyDom;
  const branch = MestoStavba.branch(predmet.subject || "matematika", predmet.lang || "sk");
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

  if (mat.spravneDoBonusu === SPRAVNE_NA_BONUS) {
    mat.spravneDoBonusu = 0;
    dalsiePokusy.push({ druh: "bonus", zadanie: vytvoritBonusoveZadanie(mat, nahodne, predmet.pool, predmet.pickBonus) });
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
