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

  function zapisOverene(ulozisko, kluc, hodnota) {
    try {
      ulozisko.setItem(kluc, hodnota);
      return ulozisko.getItem(kluc) === hodnota;
    } catch {
      return false;
    }
  }

  function ulozExtraPre(ulozisko, id) {
    const bag = {};
    for (const k of EXTRA_KLUCE) {
      try {
        const v = ulozisko.getItem(k);
        if (v !== null) bag[k] = v;
      } catch {
        // ignore
      }
    }
    try {
      if (Object.keys(bag).length) ulozisko.setItem(PREFIX_PROFILU + id + "-ui", JSON.stringify(bag));
      else ulozisko.removeItem(PREFIX_PROFILU + id + "-ui");
    } catch {
      // voliteľná UI preferencia garáže – neblokuje prepnutie profilu
    }
  }

  function obnovExtraPre(ulozisko, id) {
    let bag = null;
    try {
      const raw = ulozisko.getItem(PREFIX_PROFILU + id + "-ui");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (jeZaznamUlozenia(parsed)) bag = parsed;
      }
    } catch {
      bag = null;
    }
    for (const k of EXTRA_KLUCE) {
      try {
        if (bag && typeof bag[k] === "string") ulozisko.setItem(k, bag[k]);
        else ulozisko.removeItem(k);
      } catch {
        // ignore
      }
    }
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
          if (!zapisOverene(ulozisko, PREFIX_PROFILU + id, JSON.stringify(aktualny))) return { ok: false };
          if (!zapisOverene(ulozisko, KLUC_INDEXU, JSON.stringify(novyIndex))) return { ok: false };
          ulozExtraPre(ulozisko, id);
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
        if (idx && idx.profily.length > 0) {
          const akt = idx.profily.find((p) => p.id === idx.aktivnyId) || idx.profily[0];
          akt.meno = cisteMeno(meno, akt.meno);
          akt.avatar = cistyAvatar(avatar);
          akt.naposledy = teraz;
          Object.assign(akt, m);
          if (!zapisOverene(ulozisko, PREFIX_PROFILU + akt.id, JSON.stringify(aktualny))) return { ok: false, reason: "storage" };
          if (!zapisOverene(ulozisko, KLUC_INDEXU, JSON.stringify(idx))) return { ok: false, reason: "storage" };
          oznacitRelaciu(akt.id);
          return { ok: true, id: akt.id };
        }
        const id = vytvorId();
        const cMeno = cisteMeno(meno, predvoleneMenoPre(m.jazyk, 1));
        const novyIndex = {
          verzia: VERZIA_INDEXU,
          aktivnyId: id,
          profily: [{ id, meno: cMeno, avatar: cistyAvatar(avatar), vytvoreny: teraz, naposledy: teraz, ...m }],
        };
        if (!zapisOverene(ulozisko, PREFIX_PROFILU + id, JSON.stringify(aktualny))) return { ok: false, reason: "storage" };
        if (!zapisOverene(ulozisko, KLUC_INDEXU, JSON.stringify(novyIndex))) return { ok: false, reason: "storage" };
        ulozExtraPre(ulozisko, id);
        oznacitRelaciu(id);
        return { ok: true, id };
      });
    },

    async syncActive(stav, { saveSnapshot = false } = {}) {
      if (!stav || stav.nastavenia?.vek === null) return false;
      const ulozisko = ziskajUlozisko();
      const idx = nacitajIndex(ulozisko);
      if (!idx) return false;
      const akt = idx.profily.find((p) => p.id === idx.aktivnyId);
      if (!akt) return false;
      const trebaZapis = aktualizujMetrikyPolozky(akt, stav);
      if (!trebaZapis && !saveSnapshot) return true;
      return await podZamkom(() => {
        const u = ziskajUlozisko();
        const cur = nacitajIndex(u);
        if (!cur) return false;
        const p = cur.profily.find((x) => x.id === cur.aktivnyId);
        if (!p) return false;
        const live = nacitajAktivnyStav(u) || stav;
        const zmena = aktualizujMetrikyPolozky(p, live);
        if (saveSnapshot) {
          zapisOverene(u, PREFIX_PROFILU + p.id, JSON.stringify(live));
          ulozExtraPre(u, p.id);
        }
        if (zmena || saveSnapshot) {
          return zapisOverene(u, KLUC_INDEXU, JSON.stringify(cur));
        }
        return true;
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
          if (curLive) {
            aktualizujMetrikyPolozky(ciel, curLive);
            zapisOverene(ulozisko, PREFIX_PROFILU + targetId, JSON.stringify(curLive));
          }
          ciel.naposledy = Date.now();
          zapisOverene(ulozisko, KLUC_INDEXU, JSON.stringify(idx));
          oznacitRelaciu(targetId);
          return { ok: true, reloaded: false };
        }

        // 1. Najprv bezpečne zazálohuj práve aktívny profil.
        const stary = idx.profily.find((p) => p.id === idx.aktivnyId);
        if (stary && curLive) {
          aktualizujMetrikyPolozky(stary, curLive);
          if (!zapisOverene(ulozisko, PREFIX_PROFILU + stary.id, JSON.stringify(curLive))) {
            return { ok: false, reason: "storage" };
          }
          ulozExtraPre(ulozisko, stary.id);
        }

        // 2. Načítaj cieľový profil a zvýš revíziu monotónne.
        const cielStav = nacitajStavProfilu(ulozisko, targetId);
        if (!cielStav) return { ok: false, reason: "corrupt" };
        const dalsiStav = {
          ...cielStav,
          revizia: Math.max(curRev, cielStav.revizia) + 1,
        };
        if (!platnyHernyStav(dalsiStav)) return { ok: false, reason: "corrupt" };

        // 3. Zapíš do aktívneho slotu a aktualizuj index.
        if (!zapisOverene(ulozisko, KLUC_ULOZENIA_HRY, JSON.stringify(dalsiStav))) {
          return { ok: false, reason: "storage" };
        }
        zapisOverene(ulozisko, PREFIX_PROFILU + targetId, JSON.stringify(dalsiStav));
        obnovExtraPre(ulozisko, targetId);
        ciel.naposledy = Date.now();
        aktualizujMetrikyPolozky(ciel, dalsiStav);
        idx.aktivnyId = targetId;
        if (!zapisOverene(ulozisko, KLUC_INDEXU, JSON.stringify(idx))) {
          return { ok: false, reason: "storage" };
        }
        oznacitRelaciu(targetId);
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

        // Ak existuje nezaradený starý stav, zachovaj ho najprv ako Profil 1.
        if (!idx && curLive && curLive.nastavenia.vek !== null) {
          const m1 = ziskajMetriky(curLive);
          const id1 = vytvorId();
          const t1 = Date.now();
          if (!zapisOverene(ulozisko, PREFIX_PROFILU + id1, JSON.stringify(curLive))) {
            return { ok: false, reason: "storage" };
          }
          ulozExtraPre(ulozisko, id1);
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
            if (!zapisOverene(ulozisko, PREFIX_PROFILU + stary.id, JSON.stringify(curLive))) {
              return { ok: false, reason: "storage" };
            }
            ulozExtraPre(ulozisko, stary.id);
          }
        }

        if (!idx) idx = { verzia: VERZIA_INDEXU, aktivnyId: "", profily: [] };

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
        if (!platnyHernyStav(novyStav)) return { ok: false, reason: "invalid" };

        const newId = vytvorId();
        const teraz = Date.now();
        const poradie = idx.profily.length + 1;
        const cMeno = cisteMeno(meno, predvoleneMenoPre(kod, poradie));
        const av = cistyAvatar(avatar);
        const novyJson = JSON.stringify(novyStav);

        // 1. Zapíš nový profil do jeho kľúča ešte pred prepísaním aktívneho slotu.
        if (!zapisOverene(ulozisko, PREFIX_PROFILU + newId, novyJson)) {
          return { ok: false, reason: "storage" };
        }
        // 2. Aktivuj nový profil v hlavnom slote v7.
        if (!zapisOverene(ulozisko, KLUC_ULOZENIA_HRY, novyJson)) {
          try { ulozisko.removeItem(PREFIX_PROFILU + newId); } catch {}
          return { ok: false, reason: "storage" };
        }
        obnovExtraPre(ulozisko, newId);

        idx.profily.push({
          id: newId,
          meno: cMeno,
          avatar: av,
          vytvoreny: teraz,
          naposledy: teraz,
          ...ziskajMetriky(novyStav),
        });
        idx.aktivnyId = newId;
        if (!zapisOverene(ulozisko, KLUC_INDEXU, JSON.stringify(idx))) {
          return { ok: false, reason: "storage" };
        }
        oznacitRelaciu(newId);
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
        if (!zapisOverene(ulozisko, KLUC_INDEXU, JSON.stringify(idx))) {
          return { ok: false, reason: "storage" };
        }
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

        if (bolAktivny) {
          const dalsi = zostatok[0];
          const dalsiStav = nacitajStavProfilu(ulozisko, dalsi.id);
          if (!dalsiStav) return { ok: false, reason: "corrupt" };
          const obnoveny = {
            ...dalsiStav,
            revizia: Math.max(curRev, dalsiStav.revizia) + 1,
          };
          if (!platnyHernyStav(obnoveny)) return { ok: false, reason: "corrupt" };
          if (!zapisOverene(ulozisko, KLUC_ULOZENIA_HRY, JSON.stringify(obnoveny))) {
            return { ok: false, reason: "storage" };
          }
          zapisOverene(ulozisko, PREFIX_PROFILU + dalsi.id, JSON.stringify(obnoveny));
          obnovExtraPre(ulozisko, dalsi.id);
          dalsi.naposledy = Date.now();
          aktualizujMetrikyPolozky(dalsi, obnoveny);
          idx.aktivnyId = dalsi.id;
          oznacitRelaciu(dalsi.id);
        }

        idx.profily = zostatok;
        if (!zapisOverene(ulozisko, KLUC_INDEXU, JSON.stringify(idx))) {
          return { ok: false, reason: "storage" };
        }
        try {
          ulozisko.removeItem(PREFIX_PROFILU + targetId);
          ulozisko.removeItem(PREFIX_PROFILU + targetId + "-ui");
        } catch {
          // ignore
        }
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
        if (isAkt) ulozExtraPre(ulozisko, p.id);
        let uiBag = null;
        try {
          const rawUi = ulozisko.getItem(PREFIX_PROFILU + p.id + "-ui");
          if (rawUi) {
            const parsed = JSON.parse(rawUi);
            if (jeZaznamUlozenia(parsed)) uiBag = parsed;
          }
        } catch {
          uiBag = null;
        }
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

        // Snapshot every key we might touch so any failure rolls back byte-for-byte.
        const readRaw = (k) => {
          try {
            const v = ulozisko.getItem(k);
            return typeof v === "string" ? v : null;
          } catch {
            return null;
          }
        };
        const safeSetRaw = (k, v) => {
          try {
            if (readRaw(k) === v) return;
            if (v !== null) ulozisko.setItem(k, v);
            else ulozisko.removeItem(k);
          } catch { /* best-effort rollback */ }
        };
        const safeRemove = (k) => {
          try { ulozisko.removeItem(k); } catch { /* ignore */ }
        };
        const writeVerified = (k, v) => {
          ulozisko.setItem(k, v);
          if (ulozisko.getItem(k) !== v) throw new Error("storage-verify-failed");
        };

        const oldIndexRaw = readRaw(KLUC_INDEXU);
        const oldActiveRaw = readRaw(KLUC_ULOZENIA_HRY);
        const oldExtra = EXTRA_KLUCE.map((k) => [k, readRaw(k)]);
        const oldProfileKeys = new Map();
        const snapshotIds = new Set();
        if (oldIdx?.profily) {
          for (const old of oldIdx.profily) snapshotIds.add(old.id);
        }
        for (const item of prepared) snapshotIds.add(item.id);
        for (const id of snapshotIds) {
          const pk = PREFIX_PROFILU + id;
          const uk = pk + "-ui";
          oldProfileKeys.set(pk, readRaw(pk));
          oldProfileKeys.set(uk, readRaw(uk));
        }

        const txPrefix = "mestecko-vedomosti-import-tmp-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "-";
        const createdKeys = [];
        const tempKeys = [];

        const rollback = () => {
          // Remove newly created and staging keys first to free quota before restoring originals.
          for (const k of tempKeys) safeRemove(k);
          for (const k of createdKeys) safeRemove(k);
          for (const [k, v] of oldProfileKeys.entries()) safeSetRaw(k, v);
          for (const [k, v] of oldExtra) safeSetRaw(k, v);
          safeSetRaw(KLUC_ULOZENIA_HRY, oldActiveRaw);
          safeSetRaw(KLUC_INDEXU, oldIndexRaw);
        };

        try {
          // Phase 1: Prepare and verify all new payloads WITHOUT modifying or deleting any existing key.
          for (const item of prepared) {
            if (oldProfileKeys.get(item.pk) === null) {
              createdKeys.push(item.pk);
              writeVerified(item.pk, item.stavJson);
            } else {
              const tk = txPrefix + item.id;
              tempKeys.push(tk);
              writeVerified(tk, item.stavJson);
            }
            if (item.uiJson !== null) {
              if (oldProfileKeys.get(item.uk) === null) {
                createdKeys.push(item.uk);
                writeVerified(item.uk, item.uiJson);
              } else {
                const tuk = txPrefix + item.id + "-ui";
                tempKeys.push(tuk);
                writeVerified(tuk, item.uiJson);
              }
            }
          }

          // Phase 2: Commit colliding targets, active save, active UI keys, and index LAST.
          for (const item of prepared) {
            if (oldProfileKeys.get(item.pk) !== null) {
              writeVerified(item.pk, item.stavJson);
            }
            if (item.uiJson !== null && oldProfileKeys.get(item.uk) !== null) {
              writeVerified(item.uk, item.uiJson);
            }
          }
          writeVerified(KLUC_ULOZENIA_HRY, activeJson);
          for (const k of EXTRA_KLUCE) {
            if (activeUi && typeof activeUi[k] === "string") {
              writeVerified(k, activeUi[k]);
            } else if (oldExtra.some(([ok, ov]) => ok === k && ov !== null)) {
              ulozisko.removeItem(k);
            }
          }
          writeVerified(KLUC_INDEXU, indexJson);
        } catch {
          rollback();
          return { ok: false, reason: "storage" };
        }

        // Phase 3: Only after KLUC_INDEXU is committed and verified, delete staging and obsolete keys.
        for (const k of tempKeys) safeRemove(k);
        if (oldIdx?.profily) {
          for (const old of oldIdx.profily) {
            if (!seen.has(old.id)) {
              safeRemove(PREFIX_PROFILU + old.id);
              safeRemove(PREFIX_PROFILU + old.id + "-ui");
            }
          }
        }
        for (const item of prepared) {
          if (item.uiJson === null && oldProfileKeys.get(item.uk) !== null) {
            safeRemove(item.uk);
          }
        }

        oznacitRelaciu(targetId);
        return { ok: true, count: newIndex.profily.length, activeId: targetId };
      });
    },
  };
})();
