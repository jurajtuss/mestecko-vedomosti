"use strict";

const MestoProfily = (() => {
  const KLUC_INDEXU = "mestecko-vedomosti-profily";
  const PREFIX_PROFILU = "mestecko-vedomosti-profil-";
  const KLUC_RELACIE = "mestecko-profil-vybrany";
  const EXTRA_KLUCE = Object.freeze([
    KLUC_ULOZENIA_HRY + "-garaz-vyber",
    KLUC_ULOZENIA_HRY + "-vyber",
  ]);
  const MAX_PROFILOV = 6;
  const AVATARY = Object.freeze(["🦊", "🦉", "🦁", "🐼", "🐰", "🐱", "🐶", "🦄"]);
  const VERZIA_INDEXU = 1;

  function cisteMeno(raw, fallback) {
    const t = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ").slice(0, 24) : "";
    return t || fallback;
  }

  function cistyAvatar(raw) {
    return AVATARY.includes(raw) ? raw : AVATARY[0];
  }

  function vytvorId() {
    return "p_" + vytvoritIdPokusu().slice(0, 12);
  }

  function predvoleneMenoPre(kod, poradie = 1) {
    return MestoProfilyText.get(kod).predvoleneMeno.replace("{n}", String(poradie));
  }

  function ziskajMetriky(stav) {
    const n = stav?.nastavenia || {};
    const p = stav?.priebeh || {};
    const kod = kodRozhrania(n);
    const rocnik = Number.isInteger(n.rocnik)
      ? n.rocnik
      : (Number.isSafeInteger(n.vek) && n.vek > 0 ? MestoUcivo.grade(n.vek) : 1);
    const mince = Number.isFinite(p.mince) ? Math.max(0, Math.floor(p.mince)) : 0;
    let domy = 0;
    try {
      if (typeof MestoStavba !== "undefined" && p.prvyDom == null) {
        const city = MestoStavba.city(p);
        domy = Object.values(city?.built || {}).filter((v) => v > 0).length;
      } else if (Array.isArray(p.postaveneDomy)) {
        domy = p.postaveneDomy.length;
      }
    } catch {
      domy = 0;
    }
    return { rocnik, mince, domy, jazyk: kod };
  }

  function ziskajUlozisko() {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  function nacitajIndex(ulozisko = ziskajUlozisko()) {
    if (!ulozisko) return null;
    try {
      const raw = ulozisko.getItem(KLUC_INDEXU);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!jeZaznamUlozenia(data) || data.verzia !== VERZIA_INDEXU || !Array.isArray(data.profily)) return null;
      const profily = data.profily
        .filter((p) => jeZaznamUlozenia(p) && typeof p.id === "string" && p.id.length > 0 && typeof p.meno === "string" && p.meno.trim().length > 0)
        .map((p) => ({
          id: p.id,
          meno: p.meno.trim().slice(0, 24),
          avatar: cistyAvatar(p.avatar),
          vytvoreny: Number.isFinite(p.vytvoreny) ? p.vytvoreny : 0,
          naposledy: Number.isFinite(p.naposledy) ? p.naposledy : 0,
          rocnik: Number.isInteger(p.rocnik) && p.rocnik >= 1 && p.rocnik <= 9 ? p.rocnik : 1,
          mince: Number.isFinite(p.mince) && p.mince >= 0 ? Math.floor(p.mince) : 0,
          domy: Number.isFinite(p.domy) && p.domy >= 0 ? Math.floor(p.domy) : 0,
          jazyk: Object.hasOwn(MestoJazyky, p.jazyk) ? p.jazyk : "sk",
        }));
      if (!profily.length) return null;
      const aktivnyId = profily.some((p) => p.id === data.aktivnyId) ? data.aktivnyId : profily[0].id;
      return { verzia: VERZIA_INDEXU, aktivnyId, profily };
    } catch {
      return null;
    }
  }

  function readRaw(ulozisko, kluc) {
    try {
      const v = ulozisko.getItem(kluc);
      return typeof v === "string" ? v : null;
    } catch {
      return null;
    }
  }

  function safeRemove(ulozisko, kluc) {
    try {
      ulozisko.removeItem(kluc);
    } catch {
      // best-effort cleanup
    }
  }

  function writeVerified(ulozisko, kluc, hodnota) {
    ulozisko.setItem(kluc, hodnota);
    if (ulozisko.getItem(kluc) !== hodnota) {
      throw new Error("storage-verify-failed");
    }
  }

  function zbalExtraBag(ulozisko) {
    const bag = {};
    for (const k of EXTRA_KLUCE) {
      const v = readRaw(ulozisko, k);
      if (v !== null) bag[k] = v;
    }
    return bag;
  }

  function citajExtraBag(ulozisko, id) {
    try {
      const raw = readRaw(ulozisko, PREFIX_PROFILU + id + "-ui");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (jeZaznamUlozenia(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted ui bag
    }
    return {};
  }

  function pripravExtraZapisy(bag, writes, removes) {
    for (const k of EXTRA_KLUCE) {
      if (bag && typeof bag[k] === "string") writes.push([k, bag[k]]);
      else removes.push(k);
    }
  }

  function obnovKluceShrinkFirst(ulozisko, oldMap, extraTempKeys = []) {
    // 1. Najprv odstráň dočasné a novovytvorené kľúče, aby sa uvoľnila kvóta.
    for (const k of extraTempKeys) safeRemove(ulozisko, k);
    for (const [k, oldVal] of oldMap.entries()) {
      if (oldVal === null) safeRemove(ulozisko, k);
    }
    // 2. Potom skráť kľúče, ktoré sa zväčšili, nech uvoľnia miesto pre pôvodné dáta.
    for (const [k, oldVal] of oldMap.entries()) {
      if (oldVal === null) continue;
      const cur = readRaw(ulozisko, k);
      if (cur === oldVal) continue;
      if (cur !== null && oldVal.length <= cur.length) {
        try {
          ulozisko.setItem(k, oldVal);
        } catch {
          // best-effort rollback
        }
      }
    }
    // 3. Nakoniec obnov zostávajúce kľúče (napr. skôr skrátené alebo odstránené).
    for (const [k, oldVal] of oldMap.entries()) {
      if (oldVal === null) continue;
      if (readRaw(ulozisko, k) === oldVal) continue;
      try {
        ulozisko.setItem(k, oldVal);
      } catch {
        // best-effort rollback
      }
    }
  }

  function citajRelaciuRaw() {
    try {
      const v = window.sessionStorage?.getItem(KLUC_RELACIE);
      return typeof v === "string" ? v : null;
    } catch {
      return null;
    }
  }

  function obnovRelaciuRaw(oldVal) {
    try {
      if (typeof oldVal === "string") window.sessionStorage?.setItem(KLUC_RELACIE, oldVal);
      else window.sessionStorage?.removeItem(KLUC_RELACIE);
    } catch {
      // strict private mode
    }
  }

  function vykonajTransakciu(ulozisko, { writes = [], removes = [], sessionId = undefined } = {}) {
    const writeKeys = new Set(writes.map(([k]) => k));
    const uniqueRemoves = [...new Set(removes)].filter((k) => !writeKeys.has(k));
    const oldMap = new Map();
    for (const [k] of writes) {
      if (!oldMap.has(k)) oldMap.set(k, readRaw(ulozisko, k));
    }
    for (const k of uniqueRemoves) {
      if (!oldMap.has(k)) oldMap.set(k, readRaw(ulozisko, k));
    }
    const oldSessionRaw = sessionId !== undefined ? citajRelaciuRaw() : null;
    try {
      for (const [k, v] of writes) {
        writeVerified(ulozisko, k, v);
      }
    } catch {
      obnovKluceShrinkFirst(ulozisko, oldMap);
      if (sessionId !== undefined) obnovRelaciuRaw(oldSessionRaw);
      return { ok: false, reason: "storage" };
    }
    // Mazanie a označenie relácie až po úspešnom overenom zápise indexu.
    for (const k of uniqueRemoves) safeRemove(ulozisko, k);
    if (sessionId !== undefined) oznacitRelaciu(sessionId);
    return { ok: true };
  }

  async function podZamkom(fn) {
    const zamky = globalThis.navigator?.locks;
    if (typeof zamky?.request === "function") {
      return await zamky.request(KLUC_ULOZENIA_HRY, { mode: "exclusive" }, fn);
    }
    return await fn();
  }

  function jeRelaciaVybrana() {
    try {
      const id = window.sessionStorage?.getItem(KLUC_RELACIE);
      return Boolean(id && id.length > 0);
    } catch {
      return false;
    }
  }

  function oznacitRelaciu(id) {
    try {
      if (id) window.sessionStorage?.setItem(KLUC_RELACIE, id);
      else window.sessionStorage?.removeItem(KLUC_RELACIE);
    } catch {
      // strict private mode
    }
  }

  function nacitajAktivnyStav(ulozisko) {
    try {
      const raw = ulozisko.getItem(KLUC_ULOZENIA_HRY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return platnyHernyStav(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function nacitajStavProfilu(ulozisko, id) {
    try {
      const raw = ulozisko.getItem(PREFIX_PROFILU + id);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return platnyHernyStav(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function aktualizujMetrikyPolozky(polozka, stav) {
    const m = ziskajMetriky(stav);
    const zmena = polozka.rocnik !== m.rocnik || polozka.mince !== m.mince ||
      polozka.domy !== m.domy || polozka.jazyk !== m.jazyk;
    if (zmena) Object.assign(polozka, m);
    return zmena;
  }

  return {
    MAX_PROFILOV,
    AVATARY,

    hasProfiles() {
      return Boolean(nacitajIndex());
    },

    list() {
      return nacitajIndex();
    },

    active() {
      const idx = nacitajIndex();
      if (!idx) return null;
      return idx.profily.find((p) => p.id === idx.aktivnyId) || idx.profily[0] || null;
    },

    isSessionPicked: jeRelaciaVybrana,
    markSessionPicked: oznacitRelaciu,

    async bootstrapOnStart(stav, stavUlozenia) {
      const maUlozenie = stavUlozenia === "dostupne";
      const zUrlDrahy = (() => {
        try { return new URLSearchParams(location.search).has("draha"); } catch { return false; }
      })();

      if (!maUlozenie) {
        return { showPicker: false, migrated: false, activeId: null };
      }

      if (stav.nastavenia.vek === null) {
        const idx = nacitajIndex();
        if (idx && idx.profily.length > 0 && !jeRelaciaVybrana() && !zUrlDrahy) {
          return { showPicker: true, migrated: false, activeId: idx.aktivnyId };
        }
        return { showPicker: false, migrated: false, activeId: idx?.aktivnyId || null };
      }

      const existujuci = nacitajIndex();
      if (!existujuci) {
        // Prvé spustenie s existujúcim mestom pred pridaním profilov:
        // potichu vytvoríme Profil 1 a pustíme hráča rovno do mesta (od ďalšieho spustenia sa už ukáže „Kto hrá?“).
        const res = await podZamkom(() => {
          const ulozisko = ziskajUlozisko();
          if (!ulozisko) return { ok: false };
          const uz = nacitajIndex(ulozisko);
          if (uz) return { ok: true, id: uz.aktivnyId, migrated: false };
          const aktualny = nacitajAktivnyStav(ulozisko) || stav;
          const m = ziskajMetriky(aktualny);
          const id = vytvorId();
          const teraz = Date.now();
          const meno = cisteMeno(aktualny.priebeh?.mesto?.meno, predvoleneMenoPre(m.jazyk, 1));
          const novyIndex = {
            verzia: VERZIA_INDEXU,
            aktivnyId: id,
            profily: [{ id, meno, avatar: AVATARY[0], vytvoreny: teraz, naposledy: teraz, ...m }],
          };
          const writes = [[PREFIX_PROFILU + id, JSON.stringify(aktualny)]];
          const removes = [];
          const bag = zbalExtraBag(ulozisko);
          if (Object.keys(bag).length) writes.push([PREFIX_PROFILU + id + "-ui", JSON.stringify(bag)]);
          else removes.push(PREFIX_PROFILU + id + "-ui");
          writes.push([KLUC_INDEXU, JSON.stringify(novyIndex)]);
          const tx = vykonajTransakciu(ulozisko, { writes, removes });
          if (!tx.ok) return { ok: false };
          return { ok: true, id, migrated: true };
        });
        if (res.ok && res.migrated) {
          oznacitRelaciu(res.id);
          return { showPicker: false, migrated: true, activeId: res.id };
        }
        if (res.ok) {
          const skip = jeRelaciaVybrana() || zUrlDrahy;
          return { showPicker: !skip, migrated: false, activeId: res.id };
        }
        return { showPicker: false, migrated: false, activeId: null };
      }

      // Profily už existujú: zosynchronizuj živé metriky aktívneho profilu.
      await this.syncActive(stav, { saveSnapshot: true });
      const skip = jeRelaciaVybrana() || zUrlDrahy;
      return { showPicker: !skip, migrated: false, activeId: existujuci.aktivnyId };
    },

    async registerInitialProfile(stav, meno, avatar) {
      return await podZamkom(() => {
        const ulozisko = ziskajUlozisko();
        if (!ulozisko) return { ok: false, reason: "storage" };
        const aktualny = nacitajAktivnyStav(ulozisko) || stav;
        const m = ziskajMetriky(aktualny);
        const idx = nacitajIndex(ulozisko);
        const teraz = Date.now();
        const writes = [];
        const removes = [];
        if (idx && idx.profily.length > 0) {
          const akt = idx.profily.find((p) => p.id === idx.aktivnyId) || idx.profily[0];
          akt.meno = cisteMeno(meno, akt.meno);
          akt.avatar = cistyAvatar(avatar);
          akt.naposledy = teraz;
          Object.assign(akt, m);
          writes.push([PREFIX_PROFILU + akt.id, JSON.stringify(aktualny)]);
          writes.push([KLUC_INDEXU, JSON.stringify(idx)]);
          const tx = vykonajTransakciu(ulozisko, { writes, removes, sessionId: akt.id });
          if (!tx.ok) return tx;
          return { ok: true, id: akt.id };
        }
        const id = vytvorId();
        const cMeno = cisteMeno(meno, predvoleneMenoPre(m.jazyk, 1));
        const novyIndex = {
          verzia: VERZIA_INDEXU,
          aktivnyId: id,
          profily: [{ id, meno: cMeno, avatar: cistyAvatar(avatar), vytvoreny: teraz, naposledy: teraz, ...m }],
        };
        const bag = zbalExtraBag(ulozisko);
        writes.push([PREFIX_PROFILU + id, JSON.stringify(aktualny)]);
        if (Object.keys(bag).length) writes.push([PREFIX_PROFILU + id + "-ui", JSON.stringify(bag)]);
        else removes.push(PREFIX_PROFILU + id + "-ui");
        writes.push([KLUC_INDEXU, JSON.stringify(novyIndex)]);
        const tx = vykonajTransakciu(ulozisko, { writes, removes, sessionId: id });
        if (!tx.ok) return tx;
        return { ok: true, id };
      });
    },

    async syncActive(stav, { saveSnapshot = false, expectedProfileId = null } = {}) {
      if (!stav || stav.nastavenia?.vek === null) return false;
      const ulozisko = ziskajUlozisko();
      const idx = nacitajIndex(ulozisko);
      if (!idx) return false;
      if (expectedProfileId && idx.aktivnyId !== expectedProfileId) return false;
      const akt = idx.profily.find((p) => p.id === idx.aktivnyId);
      if (!akt) return false;
      const trebaZapis = aktualizujMetrikyPolozky(akt, stav);
      if (!trebaZapis && !saveSnapshot) return true;
      return await podZamkom(() => {
        const u = ziskajUlozisko();
        const cur = nacitajIndex(u);
        if (!cur) return false;
        if (expectedProfileId && cur.aktivnyId !== expectedProfileId) return false;
        const p = cur.profily.find((x) => x.id === cur.aktivnyId);
        if (!p) return false;
        const live = nacitajAktivnyStav(u) || stav;
        const zmena = aktualizujMetrikyPolozky(p, live);
        if (!zmena && !saveSnapshot) return true;
        const writes = [];
        const removes = [];
        if (saveSnapshot) {
          writes.push([PREFIX_PROFILU + p.id, JSON.stringify(live)]);
          const bag = zbalExtraBag(u);
          if (Object.keys(bag).length) writes.push([PREFIX_PROFILU + p.id + "-ui", JSON.stringify(bag)]);
          else removes.push(PREFIX_PROFILU + p.id + "-ui");
        }
        writes.push([KLUC_INDEXU, JSON.stringify(cur)]);
        return vykonajTransakciu(u, { writes, removes }).ok;
      });
    },

    async selectProfile(targetId) {
      return await podZamkom(() => {
        const ulozisko = ziskajUlozisko();
        if (!ulozisko) return { ok: false, reason: "storage" };
        const idx = nacitajIndex(ulozisko);
        if (!idx) return { ok: false, reason: "missing" };
        const ciel = idx.profily.find((p) => p.id === targetId);
        if (!ciel) return { ok: false, reason: "missing" };

        const curLive = nacitajAktivnyStav(ulozisko);
        const curRev = curLive?.revizia ?? 0;

        if (targetId === idx.aktivnyId) {
          const writes = [];
          const removes = [];
          if (curLive) {
            aktualizujMetrikyPolozky(ciel, curLive);
            writes.push([PREFIX_PROFILU + targetId, JSON.stringify(curLive)]);
            const bag = zbalExtraBag(ulozisko);
            if (Object.keys(bag).length) writes.push([PREFIX_PROFILU + targetId + "-ui", JSON.stringify(bag)]);
            else removes.push(PREFIX_PROFILU + targetId + "-ui");
          }
          ciel.naposledy = Date.now();
          writes.push([KLUC_INDEXU, JSON.stringify(idx)]);
          const tx = vykonajTransakciu(ulozisko, { writes, removes, sessionId: targetId });
          if (!tx.ok) return tx;
          return { ok: true, reloaded: false };
        }

        // 1. Priprav a over cieľový profil skôr, než siahneme na úložisko.
        const cielStav = nacitajStavProfilu(ulozisko, targetId);
        if (!cielStav) return { ok: false, reason: "corrupt" };
        const dalsiStav = {
          ...cielStav,
          revizia: Math.max(curRev, cielStav.revizia) + 1,
        };
        if (!platnyHernyStav(dalsiStav, 7)) return { ok: false, reason: "corrupt" };
        const dalsiJson = JSON.stringify(dalsiStav);
        const cielBag = citajExtraBag(ulozisko, targetId);

        const writes = [];
        const removes = [];

        // 2. Zálohuj práve aktívny profil v rámci tej istej transakcie.
        const stary = idx.profily.find((p) => p.id === idx.aktivnyId);
        if (stary && curLive) {
          aktualizujMetrikyPolozky(stary, curLive);
          writes.push([PREFIX_PROFILU + stary.id, JSON.stringify(curLive)]);
          const staryBag = zbalExtraBag(ulozisko);
          if (Object.keys(staryBag).length) writes.push([PREFIX_PROFILU + stary.id + "-ui", JSON.stringify(staryBag)]);
          else removes.push(PREFIX_PROFILU + stary.id + "-ui");
        }

        // 3. Aktivuj cieľový profil, priprav extra kľúče a index zapíš ako POSLEDNÝ.
        writes.push([KLUC_ULOZENIA_HRY, dalsiJson]);
        writes.push([PREFIX_PROFILU + targetId, dalsiJson]);
        pripravExtraZapisy(cielBag, writes, removes);
        ciel.naposledy = Date.now();
        aktualizujMetrikyPolozky(ciel, dalsiStav);
        idx.aktivnyId = targetId;
        writes.push([KLUC_INDEXU, JSON.stringify(idx)]);

        const tx = vykonajTransakciu(ulozisko, { writes, removes, sessionId: targetId });
        if (!tx.ok) return tx;
        return { ok: true, reloaded: true };
      });
    },

    async createProfile({ meno, avatar, jazykRozhrania, vek, rocnik, vlastnyRocnik }) {
      if (!Number.isSafeInteger(vek) || vek <= 0) return { ok: false, reason: "invalid" };
      const kod = Object.hasOwn(MestoJazyky, jazykRozhrania) ? jazykRozhrania : "sk";
      const cielRocnik = Number.isInteger(rocnik) && rocnik >= 1 && rocnik <= 9 ? rocnik : MestoUcivo.grade(vek);

      return await podZamkom(() => {
        const ulozisko = ziskajUlozisko();
        if (!ulozisko) return { ok: false, reason: "storage" };
        let idx = nacitajIndex(ulozisko);
        const curLive = nacitajAktivnyStav(ulozisko);
        const curRev = curLive?.revizia ?? 0;

        if (idx && idx.profily.length >= MAX_PROFILOV) {
          return { ok: false, reason: "limit" };
        }

        const novyStav = novyHernyStav();
        novyStav.revizia = curRev + 1;
        novyStav.nastavenia = {
          ...novyStav.nastavenia,
          ...nastavenieJazyka(kod),
          zvuk: true,
          hudba: true,
          vek,
          rocnik: cielRocnik,
          vlastnyRocnik: Boolean(vlastnyRocnik),
        };
        if (typeof MestoMix !== "undefined") MestoMix.migrate(novyStav);
        if (!platnyHernyStav(novyStav, 7)) return { ok: false, reason: "invalid" };

        const writes = [];
        const removes = [];

        // Ak existuje nezaradený starý stav, zachovaj ho najprv ako Profil 1 v tej istej transakcii.
        if (!idx && curLive && curLive.nastavenia.vek !== null) {
          const m1 = ziskajMetriky(curLive);
          const id1 = vytvorId();
          const t1 = Date.now();
          writes.push([PREFIX_PROFILU + id1, JSON.stringify(curLive)]);
          const bag1 = zbalExtraBag(ulozisko);
          if (Object.keys(bag1).length) writes.push([PREFIX_PROFILU + id1 + "-ui", JSON.stringify(bag1)]);
          else removes.push(PREFIX_PROFILU + id1 + "-ui");
          idx = {
            verzia: VERZIA_INDEXU,
            aktivnyId: id1,
            profily: [{
              id: id1,
              meno: cisteMeno(curLive.priebeh?.mesto?.meno, predvoleneMenoPre(m1.jazyk, 1)),
              avatar: AVATARY[0],
              vytvoreny: t1,
              naposledy: t1,
              ...m1,
            }],
          };
        } else if (idx && curLive) {
          const stary = idx.profily.find((p) => p.id === idx.aktivnyId);
          if (stary) {
            aktualizujMetrikyPolozky(stary, curLive);
            writes.push([PREFIX_PROFILU + stary.id, JSON.stringify(curLive)]);
            const staryBag = zbalExtraBag(ulozisko);
            if (Object.keys(staryBag).length) writes.push([PREFIX_PROFILU + stary.id + "-ui", JSON.stringify(staryBag)]);
            else removes.push(PREFIX_PROFILU + stary.id + "-ui");
          }
        }

        if (!idx) idx = { verzia: VERZIA_INDEXU, aktivnyId: "", profily: [] };

        const newId = vytvorId();
        const teraz = Date.now();
        const poradie = idx.profily.length + 1;
        const cMeno = cisteMeno(meno, predvoleneMenoPre(kod, poradie));
        const av = cistyAvatar(avatar);
        const novyJson = JSON.stringify(novyStav);

        idx.profily.push({
          id: newId,
          meno: cMeno,
          avatar: av,
          vytvoreny: teraz,
          naposledy: teraz,
          ...ziskajMetriky(novyStav),
        });
        idx.aktivnyId = newId;

        writes.push([PREFIX_PROFILU + newId, novyJson]);
        writes.push([KLUC_ULOZENIA_HRY, novyJson]);
        // Nový profil má prázdne extra kľúče — vymaž ich až po úspešnom zápise indexu.
        pripravExtraZapisy({}, writes, removes);
        writes.push([KLUC_INDEXU, JSON.stringify(idx)]);

        const tx = vykonajTransakciu(ulozisko, { writes, removes, sessionId: newId });
        if (!tx.ok) return tx;
        return { ok: true, id: newId };
      });
    },

    async renameProfile(targetId, meno, avatar) {
      const cMeno = typeof meno === "string" ? meno.trim().replace(/\s+/g, " ").slice(0, 24) : "";
      if (!cMeno) return { ok: false, reason: "empty" };
      return await podZamkom(() => {
        const ulozisko = ziskajUlozisko();
        if (!ulozisko) return { ok: false, reason: "storage" };
        const idx = nacitajIndex(ulozisko);
        if (!idx) return { ok: false, reason: "missing" };
        const p = idx.profily.find((x) => x.id === targetId);
        if (!p) return { ok: false, reason: "missing" };
        p.meno = cMeno;
        if (avatar !== undefined) p.avatar = cistyAvatar(avatar);
        const tx = vykonajTransakciu(ulozisko, { writes: [[KLUC_INDEXU, JSON.stringify(idx)]] });
        if (!tx.ok) return tx;
        return { ok: true, profile: { ...p } };
      });
    },

    async deleteProfile(targetId) {
      return await podZamkom(() => {
        const ulozisko = ziskajUlozisko();
        if (!ulozisko) return { ok: false, reason: "storage" };
        const idx = nacitajIndex(ulozisko);
        if (!idx) return { ok: false, reason: "missing" };
        if (idx.profily.length <= 1) return { ok: false, reason: "last" };
        const ciel = idx.profily.find((p) => p.id === targetId);
        if (!ciel) return { ok: false, reason: "missing" };

        const bolAktivny = idx.aktivnyId === targetId;
        const zostatok = idx.profily.filter((p) => p.id !== targetId);
        const curLive = nacitajAktivnyStav(ulozisko);
        const curRev = curLive?.revizia ?? 0;

        const writes = [];
        const removes = [PREFIX_PROFILU + targetId, PREFIX_PROFILU + targetId + "-ui"];
        let nextSessionId = undefined;

        if (bolAktivny) {
          const dalsi = zostatok[0];
          const dalsiStav = nacitajStavProfilu(ulozisko, dalsi.id);
          if (!dalsiStav) return { ok: false, reason: "corrupt" };
          const obnoveny = {
            ...dalsiStav,
            revizia: Math.max(curRev, dalsiStav.revizia) + 1,
          };
          if (!platnyHernyStav(obnoveny, 7)) return { ok: false, reason: "corrupt" };
          const obnovenyJson = JSON.stringify(obnoveny);
          const dalsiBag = citajExtraBag(ulozisko, dalsi.id);
          writes.push([KLUC_ULOZENIA_HRY, obnovenyJson]);
          writes.push([PREFIX_PROFILU + dalsi.id, obnovenyJson]);
          pripravExtraZapisy(dalsiBag, writes, removes);
          dalsi.naposledy = Date.now();
          aktualizujMetrikyPolozky(dalsi, obnoveny);
          idx.aktivnyId = dalsi.id;
          nextSessionId = dalsi.id;
        }

        idx.profily = zostatok;
        writes.push([KLUC_INDEXU, JSON.stringify(idx)]);

        const tx = vykonajTransakciu(ulozisko, { writes, removes, sessionId: nextSessionId });
        if (!tx.ok) return tx;
        return { ok: true, switched: bolAktivny, deletedName: ciel.meno, activeId: idx.aktivnyId };
      });
    },

    exportFamily() {
      const ulozisko = ziskajUlozisko();
      if (!ulozisko) return null;
      const idx = nacitajIndex(ulozisko);
      if (!idx || !idx.profily.length) return null;
      const live = nacitajAktivnyStav(ulozisko);
      const profily = [];
      for (const p of idx.profily) {
        const isAkt = p.id === idx.aktivnyId;
        const stav = (isAkt && live && platnyHernyStav(live, 7)) ? live : nacitajStavProfilu(ulozisko, p.id);
        if (!stav || !platnyHernyStav(stav, 7)) continue;
        // Pre aktívny profil čítame extra kľúče priamo z pamäte bez zápisu, aby export fungoval aj pri plnej kvóte.
        const rawBag = isAkt ? zbalExtraBag(ulozisko) : citajExtraBag(ulozisko, p.id);
        const uiBag = Object.keys(rawBag).length ? rawBag : null;
        profily.push({
          meta: { id: p.id, meno: p.meno, avatar: p.avatar, naposledy: p.naposledy || Date.now() },
          stav,
          ...(uiBag ? { ui: uiBag } : {}),
        });
      }
      if (!profily.length) return null;
      return {
        typ: "mestecko-rodinna-zaloha",
        verzia: 1,
        exportovane: new Date().toISOString(),
        aktivnyId: profily.some((x) => x.meta.id === idx.aktivnyId) ? idx.aktivnyId : profily[0].meta.id,
        profily,
      };
    },

    async importFamily(bundle) {
      return await podZamkom(async () => {
        if (!bundle || bundle.typ !== "mestecko-rodinna-zaloha" || bundle.verzia !== 1 ||
            !Array.isArray(bundle.profily) || bundle.profily.length < 1 || bundle.profily.length > MAX_PROFILOV) {
          return { ok: false, reason: "invalid" };
        }
        const seen = new Set();
        const validEntries = [];
        for (let i = 0; i < bundle.profily.length; i++) {
          const item = bundle.profily[i];
          const id = item?.meta?.id;
          const meno = typeof item?.meta?.meno === "string" ? item.meta.meno.trim().slice(0, 24) : "";
          const avatar = cistyAvatar(item?.meta?.avatar);
          if (typeof id !== "string" || !id || seen.has(id) || !meno || !platnyHernyStav(item?.stav, 7)) {
            return { ok: false, reason: "invalid" };
          }
          seen.add(id);
          const m = ziskajMetriky(item.stav);
          validEntries.push({
            id,
            meta: { id, meno, avatar, naposledy: Number(item.meta.naposledy) || Date.now(), ...m },
            stav: item.stav,
            ui: jeZaznamUlozenia(item.ui) ? item.ui : null,
          });
        }
        const ulozisko = ziskajUlozisko();
        if (!ulozisko) return { ok: false, reason: "storage" };
        const oldIdx = nacitajIndex(ulozisko);
        const curLive = nacitajAktivnyStav(ulozisko);
        const curRev = curLive?.revizia ?? 0;

        const targetId = validEntries.some((x) => x.id === bundle.aktivnyId) ? bundle.aktivnyId : validEntries[0].id;
        const activeEntry = validEntries.find((x) => x.id === targetId);
        const activeState = {
          ...activeEntry.stav,
          revizia: Math.max(curRev, activeEntry.stav.revizia || 0) + 1,
        };
        if (!platnyHernyStav(activeState, 7)) return { ok: false, reason: "invalid" };

        const newIndex = {
          verzia: 1,
          aktivnyId: targetId,
          profily: validEntries.map((x) => x.meta),
        };
        // Pre-serialize all target payloads in memory before touching localStorage.
        const prepared = validEntries.map((entry) => {
          const toStore = entry.id === targetId ? activeState : entry.stav;
          const uiBag = entry.ui && Object.keys(entry.ui).length ? entry.ui : null;
          return {
            id: entry.id,
            pk: PREFIX_PROFILU + entry.id,
            uk: PREFIX_PROFILU + entry.id + "-ui",
            stavJson: JSON.stringify(toStore),
            uiBag,
            uiJson: uiBag ? JSON.stringify(uiBag) : null,
          };
        });
        const activeJson = JSON.stringify(activeState);
        const indexJson = JSON.stringify(newIndex);
        const activeUi = activeEntry.ui && Object.keys(activeEntry.ui).length ? activeEntry.ui : null;

        // Snapshot every key we might touch so any failure rolls back byte-for-byte (shrink-first).
        const oldMap = new Map();
        oldMap.set(KLUC_INDEXU, readRaw(ulozisko, KLUC_INDEXU));
        oldMap.set(KLUC_ULOZENIA_HRY, readRaw(ulozisko, KLUC_ULOZENIA_HRY));
        for (const k of EXTRA_KLUCE) oldMap.set(k, readRaw(ulozisko, k));
        const snapshotIds = new Set();
        if (oldIdx?.profily) {
          for (const old of oldIdx.profily) snapshotIds.add(old.id);
        }
        for (const item of prepared) snapshotIds.add(item.id);
        for (const id of snapshotIds) {
          const pk = PREFIX_PROFILU + id;
          const uk = pk + "-ui";
          oldMap.set(pk, readRaw(ulozisko, pk));
          oldMap.set(uk, readRaw(ulozisko, uk));
        }
        const oldSessionRaw = citajRelaciuRaw();

        const txPrefix = "mestecko-vedomosti-import-tmp-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "-";
        const tempKeys = [];

        const rollback = () => {
          obnovKluceShrinkFirst(ulozisko, oldMap, tempKeys);
          obnovRelaciuRaw(oldSessionRaw);
        };

        try {
          // Phase 1: Prepare and verify all new payloads WITHOUT modifying or deleting any existing key.
          for (const item of prepared) {
            if (oldMap.get(item.pk) === null) {
              writeVerified(ulozisko, item.pk, item.stavJson);
            } else {
              const tk = txPrefix + item.id;
              tempKeys.push(tk);
              writeVerified(ulozisko, tk, item.stavJson);
            }
            if (item.uiJson !== null) {
              if (oldMap.get(item.uk) === null) {
                writeVerified(ulozisko, item.uk, item.uiJson);
              } else {
                const tuk = txPrefix + item.id + "-ui";
                tempKeys.push(tuk);
                writeVerified(ulozisko, tuk, item.uiJson);
              }
            }
          }

          // Phase 2: Commit colliding targets, active save, active UI keys, and index LAST.
          for (const item of prepared) {
            if (oldMap.get(item.pk) !== null) {
              writeVerified(ulozisko, item.pk, item.stavJson);
            }
            if (item.uiJson !== null && oldMap.get(item.uk) !== null) {
              writeVerified(ulozisko, item.uk, item.uiJson);
            }
          }
          writeVerified(ulozisko, KLUC_ULOZENIA_HRY, activeJson);
          for (const k of EXTRA_KLUCE) {
            if (activeUi && typeof activeUi[k] === "string") {
              writeVerified(ulozisko, k, activeUi[k]);
            }
          }
          writeVerified(ulozisko, KLUC_INDEXU, indexJson);
        } catch {
          rollback();
          return { ok: false, reason: "storage" };
        }

        // Phase 3: Only after KLUC_INDEXU is committed and verified, delete staging and obsolete keys.
        for (const k of tempKeys) safeRemove(ulozisko, k);
        for (const k of EXTRA_KLUCE) {
          if (!(activeUi && typeof activeUi[k] === "string") && oldMap.get(k) !== null) {
            safeRemove(ulozisko, k);
          }
        }
        if (oldIdx?.profily) {
          for (const old of oldIdx.profily) {
            if (!seen.has(old.id)) {
              safeRemove(ulozisko, PREFIX_PROFILU + old.id);
              safeRemove(ulozisko, PREFIX_PROFILU + old.id + "-ui");
            }
          }
        }
        for (const item of prepared) {
          if (item.uiJson === null && oldMap.get(item.uk) !== null) {
            safeRemove(ulozisko, item.uk);
          }
        }

        oznacitRelaciu(targetId);
        return { ok: true, count: newIndex.profily.length, activeId: targetId };
      });
    },
  };
})();
