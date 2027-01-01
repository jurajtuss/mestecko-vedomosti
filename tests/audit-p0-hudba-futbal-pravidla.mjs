import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
}

function loadContext({ localStorage, sessionStorage } = {}) {
  const ls = localStorage || makeStorage();
  const ss = sessionStorage || makeStorage();
  const ctx = {
    globalThis: null,
    console,
    Set,
    Map,
    Date,
    Math,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    RegExp,
    Promise,
    KLUC_ULOZENIA_HRY: 'mestecko-vedomosti-stav',
    K8Pohar: { key: 'preteky3dV1', record: () => null, canEnter: () => false, locked: () => false, day: () => '2027-01-01' },
    platnyHernyStav: () => true,
    localStorage: ls,
    sessionStorage: ss,
    navigator: { locks: { request: (_k, _o, fn) => Promise.resolve(fn()) } },
    isSecureContext: true,
    crypto: { randomUUID: () => 'uuid-1' },
    window: { localStorage: ls, sessionStorage: ss },
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const rel of [
    '../hra/js/pravidla/zapis-ochrana.js',
    '../hra/js/pravidla/hudba.js',
    '../hra/js/pravidla/atelier.js',
    '../preteky/ulozenie-k5.js',
  ]) {
    vm.runInContext(fs.readFileSync(new URL(rel, import.meta.url), 'utf8'), ctx, { filename: rel });
  }
  return {
    ...vm.runInContext('({ MestoZapis, MusicRules, AtelierRules, K5Save })', ctx),
    ls,
    ss,
  };
}

// 1. P0-A: MusicRules.saveSong rejects locked explicit slot without mutating priebeh or overwriting s1
{
  const { MusicRules } = loadContext();
  const s1Steps = [0, 2, 4, 2, 0, 1, 2, 4]; // 8 notes (all >= 0)
  const priebeh = {
    postaveneDomy: ['06', '01', '02', '04'],
    hudba: {
      v: 2,
      level: 1,
      useTown: false,
      activeId: 's1',
      songs: [{ id: 's1', steps: s1Steps.slice(), bpm: 108, instrument: 'bell', scale: 'pentatonic', rhythm: 'none', chords: ['none'] }],
      guidedDone: [],
      guidedCount: 0,
      challengesDone: 0,
    },
  };
  const before = JSON.stringify(priebeh);
  assert.equal(MusicRules.saveSong(priebeh, { id: 's2', steps: [0, -1, -1, -1, -1, -1, -1, -1], bpm: 148 }), null);
  assert.equal(MusicRules.saveSong(priebeh, { id: 'bad-slot', steps: [0, 1, -1, -1, -1, -1, -1, -1] }), null);
  assert.equal(JSON.stringify(priebeh), before, 'Rejected saveSong must not touch s1 or mutate priebeh');

  // Empty priebeh with locked explicit id must stay untouched
  const emptyPriebeh = { postaveneDomy: ['06', '01'] };
  assert.equal(MusicRules.saveSong(emptyPriebeh, { id: 's2', steps: [0, 1, -1, -1, -1, -1, -1, -1] }), null);
  assert.equal(emptyPriebeh.hudba, undefined, 'Rejected saveSong must not call ensure() before validating explicit id');
}

// 2. P0-A twin: AtelierRules.savePicture rejects invalid explicit slot without overwriting gallery[0]
{
  const { AtelierRules } = loadContext();
  const p = {
    postaveneDomy: ['06', '01'],
    atelier: {
      crest: { shape: 'shield', pat: 'half', c1: 'teal', c2: 'gold', sym: 'star', border: 'plain' },
      crestSaved: true,
      activeArtId: 'a1',
      hangInHome: true,
      gallery: [
        { id: 'a1', sky: 'sunny', land: 'hills', motif: 'house', extra: 'sun', c1: 'teal', c2: 'gold', frame: 'wood' },
        { id: 'a2', sky: 'dawn', land: 'sea', motif: 'boat', extra: 'none', c1: 'blue', c2: 'cream', frame: 'wood' },
        { id: 'a3', sky: 'night', land: 'peaks', motif: 'tree', extra: 'stars', c1: 'red', c2: 'gold', frame: 'gold' },
      ],
      challengesDone: 0,
      solvedTypes: [],
    },
  };
  const before = JSON.stringify(p);
  assert.equal(AtelierRules.savePicture(p, { id: 'a99', sky: 'night' }, true), false);
  assert.equal(JSON.stringify(p), before, 'Invalid art slot must never mutate priebeh or overwrite gallery[0]');
}

// 3. P0-C: MestoZapis tab-bound profile helpers (validated session + explicit binding + legacy fallback)
{
  const idx = {
    verzia: 1,
    aktivnyId: 'p2',
    profily: [{ id: 'p1', meno: 'Mia' }, { id: 'p2', meno: 'Leo' }],
  };
  const { MestoZapis, ls, ss } = loadContext({
    localStorage: makeStorage({ 'mestecko-vedomosti-profily': idx }),
    sessionStorage: makeStorage({ 'mestecko-profil-vybrany': 'p1' }),
  });
  assert.equal(MestoZapis.readTabProfileId(), 'p1', 'Must read validated session profile id, not p2 from localStorage');
  assert.equal(MestoZapis.isTabProfileActive(), false, 'Tab p1 must detect localStorage switched to p2');

  // Invalid legacy sentinel in sessionStorage safely falls back to active index
  ss.setItem('mestecko-profil-vybrany', 'mesto-1');
  assert.equal(MestoZapis.readTabProfileId(), 'p2');
  assert.equal(MestoZapis.isTabProfileActive(), true);

  // Explicit setTabProfileId takes precedence when no custom storage arguments are passed
  MestoZapis.setTabProfileId('p1');
  assert.equal(MestoZapis.readTabProfileId(), 'p1');
  assert.equal(MestoZapis.isTabProfileActive(), false);
  // Restore active index back to p1
  ls.setItem('mestecko-vedomosti-profily', JSON.stringify({ ...idx, aktivnyId: 'p1' }));
  assert.equal(MestoZapis.isTabProfileActive(), true);
}

// 4. P0-B helper: umelecka-skola.js slot superseding removes stale queued entries only for matching slot
{
  const { MestoZapis } = loadContext();
  const q = MestoZapis.createRetryQueue({ ownerProfileId: 'p1' });
  q.set({ key: 'town:night:s1', label: 'Noc S1', meta: { slotId: 's1' }, apply: () => true });
  q.set({ key: 'song:s2', label: 'S2', meta: { slotId: 's2' }, apply: () => true });
  for (const e of q.entries()) {
    if (e.meta?.slotId === 's1') q.remove(e.key);
  }
  assert.equal(q.has('town:night:s1'), false);
  assert.equal(q.has('song:s2'), true, 'Dropping stale s1 entry must preserve unrelated s2 entry');

  // Also ensure umelecka-skola.js wires dropStaleForSlot & explicit saveSong checks
  const uiSrc = fs.readFileSync(new URL('../hra/js/umelecka-skola.js', import.meta.url), 'utf8');
  assert.ok(uiSrc.includes('dropStaleForSlot(slotId)'), 'umelecka-skola.js must drop stale slot entries');
  assert.ok(uiSrc.includes('supersedesKeys: ["town:restore"]'), 'town saves must supersede stale town:restore');
  assert.ok(uiSrc.includes('const saved = MusicRules.saveSong(st.priebeh, snap);'), 'town/day/night must abort if saveSong returns null');
  // Also verify writeQueue.flush skips entries removed by an earlier entry's onSuccess (Red-Team P1-2)
  const fq = MestoZapis.createRetryQueue({ ownerProfileId: null });
  const executed = [];
  fq.set({
    key: 'art:a1',
    label: 'A1',
    apply: () => true,
    onSuccess: () => { executed.push('art:a1'); fq.remove('takedown'); },
  });
  fq.set({
    key: 'takedown',
    label: 'TD',
    apply: () => { executed.push('takedown-apply'); return true; },
    onSuccess: () => { executed.push('takedown'); },
  });
  const fRes = await fq.flush(async (mut, opts) => {
    const res = mut({ priebeh: {} });
    opts.out.vysledok = res === null ? 'bezZmeny' : 'ulozene';
    return res !== null;
  }, { atomic: false });
  assert.equal(fRes.ok, true);
  assert.deepEqual(executed, ['art:a1'], 'flush() must skip entries removed by an earlier onSuccess');
  assert.equal(fq.size(), 0);
}

// 5. P0-C twin: K5Save (Preteky) blocks writes when session tab profile differs from active localStorage profile
{
  const idx = {
    verzia: 1,
    aktivnyId: 'p2',
    profily: [{ id: 'p1', meno: 'Mia' }, { id: 'p2', meno: 'Leo' }],
  };
  const { K5Save, ls } = loadContext({
    localStorage: makeStorage({
      'mestecko-vedomosti-profily': idx,
      'mestecko-vedomosti-stav': { verzia: 7, revizia: 1, priebeh: { mince: 2202 } },
    }),
    sessionStorage: makeStorage({ 'mestecko-profil-vybrany': 'p1' }),
  });
  const pickRes = await K5Save.pick('roadster', 0);
  const buyRes = await K5Save.buyTrack('okruh');
  assert.equal(pickRes.reason, 'profile-changed');
  assert.equal(buyRes.reason, 'profile-changed');
  assert.equal(JSON.parse(ls.getItem('mestecko-vedomosti-stav')).priebeh.mince, 2202);
}

console.log('PASS tests/audit-p0-hudba-futbal-pravidla.mjs (P0-A, P0-A twin, P0-B, P0-C, P1-2 flush skip, K5Save twin OK)');
