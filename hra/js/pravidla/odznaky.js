"use strict";

const MestoOdznaky = (() => {
  const categories = ["ucenie", "mesto", "dom", "sport"];
  const rankThresholds = [0, 4, 11, 22, 34];

  const defs = [
    // 1. Learning & grit
    { id: "hviezdy", cat: "ucenie", goals: [25, 120, 350], rewards: [40, 100, 200],
      value: (p) => p.hviezdy || 0 },
    { id: "serie", cat: "ucenie", goals: [1, 3, 10], rewards: [50, 120, 250],
      value: (_p, c) => c.tasks?.runs || 0 },
    { id: "opravy", cat: "ucenie", goals: [5, 25, 60], rewards: [40, 100, 200],
      value: (_p, c) => c.tasks?.fixes || 0 },
    { id: "opakovania", cat: "ucenie", goals: [5, 15, 25], rewards: [40, 100, 200],
      value: (_p, c) => c.tasks?.repeats || 0 },
    { id: "majster", cat: "ucenie", goals: [1, 5, 10], rewards: [50, 120, 250],
      value: (_p, c) => (c.tasks?.badges || []).length },

    // 2. Town builder
    { id: "prvy_dom", cat: "mesto", goals: [1], rewards: [50], single: true,
      value: (p) => (p.prvyDom == null ? 1 : 0) },
    { id: "domy", cat: "mesto", goals: [5, 15, 30], rewards: [50, 120, 250],
      value: (p, c) => (p.prvyDom != null ? 0 : 1 + Math.min(29, c.steps?.domy || 0)) },
    { id: "tovarne", cat: "mesto", goals: [1, 2, 4], rewards: [50, 100, 200],
      value: (_p, c) => MestoStavba.factoryCount(c) },
    { id: "velkomesto", cat: "mesto", goals: [2, 3, 5], rewards: [60, 140, 300],
      value: (_p, c) => Math.max(1, ...Object.values(c.district || {}), ...Object.values(c.levels || {})) },
    { id: "pobrezie", cat: "mesto", goals: [1, 2, 4], rewards: [60, 140, 250],
      value: (_p, c) => {
        const valid = new Set(PARCELY.map(l => l.id));
        return (c.land || []).filter(l => valid.has(l.id)).length;
      } },

    // 3. My house & collector
    { id: "zbierka", cat: "dom", goals: [5, 20, 44], rewards: [40, 100, 220],
      value: (p) => {
        const h = HouseRules.home(p);
        return Math.max(0, (h.level - 1) * 31) + HouseRules.collection(p).length;
      } },
    { id: "zvieratka", cat: "dom", goals: [1, 3, 5], rewards: [50, 120, 250],
      value: (p) => (HouseRules.home(p).pets || []).length },
    { id: "prerabka", cat: "dom", goals: [2, 3, 5], rewards: [80, 160, 300],
      value: (p) => HouseRules.home(p).level || 1 },
    { id: "ozdoby", cat: "dom", goals: [1, 4, 8], rewards: [40, 100, 200],
      // Retired summer purchases still count toward earned and pending tiers.
      value: (p) => Object.keys(p.ozdoby || {}).filter(k => k === "leto" || MestoTovar.items.some(i => i.id === k)).length },

    // 4. Minigame champion
    { id: "preteky", cat: "sport", goals: [1, 3, 10], rewards: [60, 150, 300],
      value: (p) => Object.keys(p.preteky3dV1?.wins || {}).length },
    { id: "futbal", cat: "sport", goals: [1, 3, 10], rewards: [60, 150, 300],
      value: (p) => Object.keys(p.futbal3dV1?.wins || {}).length }
  ];

  function claimedSet(priebeh) {
    const list = priebeh?.odznakyMesta?.vyzdvihnute;
    return new Set(Array.isArray(list) ? list.filter(k => typeof k === "string") : []);
  }

  function evaluate(state) {
    const p = state?.priebeh || {};
    const c = MestoStavba.city(p);
    const claimed = claimedSet(p);
    const items = [];
    const unclaimed = [];
    let earnedCount = 0;
    let totalTiers = 0;
    let closest = null;

    for (const def of defs) {
      const val = Math.max(0, Math.floor(Number(def.value(p, c)) || 0));
      totalTiers += def.goals.length;
      let reached = 0;
      const badgeUnclaimed = [];
      for (let i = 0; i < def.goals.length; i++) {
        if (val >= def.goals[i]) {
          reached = i + 1;
          earnedCount++;
          const tier = def.single ? 3 : i + 1;
          const key = def.id + ":" + tier;
          if (!claimed.has(key)) {
            const entry = { key, id: def.id, tier, reward: def.rewards[i] };
            badgeUnclaimed.push(entry);
            unclaimed.push(entry);
          }
        }
      }
      const visualTier = reached === 0 ? 0 : def.single ? 3 : reached;
      const maxReached = reached >= def.goals.length;
      const nextIndex = maxReached ? def.goals.length - 1 : reached;
      const nextGoal = def.goals[nextIndex];
      const nextReward = def.rewards[nextIndex];
      const prevGoal = !maxReached && reached > 0 ? def.goals[reached - 1] : 0;
      const ratio = maxReached ? 1 : Math.max(0, Math.min(1, (val - prevGoal) / Math.max(1, nextGoal - prevGoal)));

      const item = {
        id: def.id,
        cat: def.cat,
        single: Boolean(def.single),
        goals: def.goals,
        rewards: def.rewards,
        value: val,
        reached,
        tier: visualTier,
        maxReached,
        nextGoal,
        nextTier: maxReached ? visualTier : (def.single ? 3 : reached + 1),
        nextReward,
        ratio,
        unclaimed: badgeUnclaimed,
        unclaimedCoins: badgeUnclaimed.reduce((sum, u) => sum + u.reward, 0)
      };
      items.push(item);

      if (!maxReached && val > 0) {
        const remaining = nextGoal - val;
        if (!closest || ratio > closest.ratio || (ratio === closest.ratio && remaining < closest.remaining)) {
          closest = { item, ratio, remaining };
        }
      }
    }

    if (!closest) {
      const firstOpen = items.find(i => !i.maxReached);
      if (firstOpen) closest = { item: firstOpen, ratio: 0, remaining: firstOpen.nextGoal - firstOpen.value };
    }

    let rank = 0;
    for (let i = 0; i < rankThresholds.length; i++) {
      if (earnedCount >= rankThresholds[i]) rank = i;
    }
    const nextRankAt = rank + 1 < rankThresholds.length ? rankThresholds[rank + 1] : null;
    const prevRankAt = rankThresholds[rank];
    const rankProgress = nextRankAt == null ? 1 : (earnedCount - prevRankAt) / Math.max(1, nextRankAt - prevRankAt);
    const totalUnclaimedCoins = unclaimed.reduce((sum, u) => sum + u.reward, 0);

    return {
      items,
      categories,
      unclaimed,
      totalUnclaimedCoins,
      earnedCount,
      totalTiers,
      rank,
      nextRankAt,
      rankProgress,
      closest
    };
  }

  function claim(state, keys) {
    const summary = evaluate(state);
    const wanted = keys ? new Set(keys) : null;
    const toClaim = summary.unclaimed.filter(u => !wanted || wanted.has(u.key));
    if (!toClaim.length) return null;
    const p = state.priebeh;
    const reward = toClaim.reduce((sum, u) => sum + u.reward, 0);
    const balance = p.mince ?? 0;
    if (!Number.isFinite(balance) || balance < 0 || balance + reward > Number.MAX_SAFE_INTEGER) return null;
    const existing = [...claimedSet(p)];
    for (const u of toClaim) if (!existing.includes(u.key)) existing.push(u.key);
    return {
      ...p,
      mince: balance + reward,
      odznakyMesta: { ...(p.odznakyMesta || {}), vyzdvihnute: existing }
    };
  }

  // Crisp thematic inline SVG emblems for every badge and medal tier (0=locked, 1=bronze, 2=silver, 3=gold).
  const emblemGlyphs = {
    hviezdy: "<path d='M32 16l4.6 9.3 10.3 1.5-7.4 7.2 1.8 10.2L32 39.4l-9.3 4.8 1.8-10.2-7.4-7.2 10.3-1.5z' fill='currentColor'/>",
    serie: "<path d='M35 14L20 34h10l-3 16 17-21H34z' fill='currentColor'/>",
    opravy: "<path d='M32 15l13 5v11c0 9-5.8 14.8-13 18-7.2-3.2-13-9-13-18V20z' fill='none' stroke='currentColor' stroke-width='3.4' stroke-linejoin='round'/><path d='M25.5 32.5l4.5 4.5 9-9.5' fill='none' stroke='currentColor' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/>",
    opakovania: "<path d='M19 23c0-3 3-5 7-5s6 1.5 6 4v21c0-2-2.5-3.5-6-3.5s-7 1.5-7 3.5zm26 0c0-3-3-5-7-5s-6 1.5-6 4v21c0-2 2.5-3.5 6-3.5s7 1.5 7 3.5z' fill='none' stroke='currentColor' stroke-width='3.2' stroke-linejoin='round'/>",
    majster: "<path d='M18 41l3-17 7 7 4-11 4 11 7-7 3 17zm2 4h24' fill='currentColor' stroke='currentColor' stroke-width='2.4' stroke-linejoin='round' stroke-linecap='round'/>",
    prvy_dom: "<path d='M17 31l15-13 15 13M22 28v16h20V28' fill='none' stroke='currentColor' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'/><rect x='29' y='34' width='6' height='10' rx='1' fill='currentColor'/>",
    domy: "<path d='M15 44h34M18 44V30l7-6 7 6v14M32 44V24l7-6 7 6v20' fill='none' stroke='currentColor' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/><rect x='23' y='35' width='4' height='4' fill='currentColor'/><rect x='37' y='29' width='4' height='4' fill='currentColor'/><rect x='37' y='36' width='4' height='4' fill='currentColor'/>",
    tovarne: "<path d='M17 44V28l9 5v-5l9 5V21h8v23z' fill='none' stroke='currentColor' stroke-width='3.2' stroke-linejoin='round'/><path d='M38 17c1.8-2 4.5-2 6 0' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'/>",
    velkomesto: "<path d='M17 45h30M21 45V25h9v20M30 45V17h12v28M36 17v-4' fill='none' stroke='currentColor' stroke-width='3.1' stroke-linecap='round' stroke-linejoin='round'/><path d='M24 30h2M24 35h2M34 23h4M34 29h4M34 35h4' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'/>",
    pobrezie: "<path d='M32 16v26M27 21h10M21 35c0 6 5 10 11 10s11-4 11-10' fill='none' stroke='currentColor' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'/><circle cx='32' cy='15' r='2.5' fill='currentColor'/>",
    zbierka: "<rect x='19' y='26' width='26' height='18' rx='2.5' fill='none' stroke='currentColor' stroke-width='3.2'/><path d='M17 26h30M32 26v18M25 26c-2-5 3-8 7-3 4-5 9-2 7 3' fill='none' stroke='currentColor' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/>",
    zvieratka: "<circle cx='22' cy='27' r='3.5' fill='currentColor'/><circle cx='29' cy='21' r='3.5' fill='currentColor'/><circle cx='36' cy='21' r='3.5' fill='currentColor'/><circle cx='43' cy='27' r='3.5' fill='currentColor'/><path d='M24 38c0-5 3.6-8 8-8s8 3 8 8c0 3.2-2.6 5-5.5 4.5-1.7-.3-3.3-.3-5 0C26.6 43 24 41.2 24 38z' fill='currentColor'/>",
    prerabka: "<path d='M20 43l16-16M33 21l7 7 5-5-7-7zM19 37l8 8' fill='none' stroke='currentColor' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/>",
    ozdoby: "<path d='M32 15c2.2 10 6.8 14.8 17 17-10.2 2.2-14.8 6.8-17 17-2.2-10.2-6.8-14.8-17-17 10.2-2.2 14.8-7 17-17z' fill='currentColor'/>",
    preteky: "<path d='M22 18h20v8c0 7-4.4 12-10 12s-10-5-10-12zm-4 2h4v6c-2.8 0-4-1.6-4-4zm28 0h-4v6c2.8 0 4-1.6 4-4zM32 38v6m-7 2h14' fill='none' stroke='currentColor' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/>",
    futbal: "<circle cx='32' cy='32' r='14' fill='none' stroke='currentColor' stroke-width='3.2'/><path d='M32 25l6 4.4-2.3 7.1h-7.4L26 29.4z' fill='currentColor'/><path d='M32 18v7m12 4.5-6 0m1 12-3.3-5M25 41.5l3.3-5M20 29.5l6 0' stroke='currentColor' stroke-width='2.3' stroke-linecap='round'/>"
  };

  const tierPalettes = {
    0: { rim: "#c4cab9", bg1: "#ecefe4", bg2: "#dfe4d5", ribbon: "#b5bcae", ink: "#8f9887" },
    1: { rim: "#b56a38", bg1: "#f7d5b4", bg2: "#d89563", ribbon: "#9a4f2d", ink: "#5f2d14" },
    2: { rim: "#7c93a8", bg1: "#f4f8fc", bg2: "#bccbd8", ribbon: "#456882", ink: "#294154" },
    3: { rim: "#c48a1c", bg1: "#fff2b3", bg2: "#ebb43c", ribbon: "#17493e", ink: "#5b3b06" }
  };

  let svgSeq = 0;
  function medalElement(id, tier, size = 56) {
    const pal = tierPalettes[tier] || tierPalettes[0];
    const glyph = emblemGlyphs[id] || emblemGlyphs.hviezdy;
    const uid = "mgrad_" + (++svgSeq);
    const wrap = document.createElement("span");
    wrap.className = "odznak-medaila";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML =
      `<svg width="${size}" height="${size}" viewBox="0 0 64 72" fill="none" xmlns="http://www.w3.org/2000/svg">` +
      `<defs><linearGradient id="${uid}" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">` +
      `<stop offset="0%" stop-color="${pal.bg1}"/><stop offset="100%" stop-color="${pal.bg2}"/>` +
      `</linearGradient></defs>` +
      `<path d="M21 50l-5 19 9-4 5 5 2-15M43 50l5 19-9-4-5 5-2-15" fill="${pal.ribbon}" opacity="${tier ? ".92" : ".45"}"/>` +
      `<circle cx="32" cy="31" r="25" fill="url(#${uid})" stroke="${pal.rim}" stroke-width="3.2"/>` +
      `<circle cx="32" cy="31" r="20.5" fill="none" stroke="${pal.rim}" stroke-opacity=".45" stroke-width="1.3" stroke-dasharray="${tier ? "none" : "3 3"}"/>` +
      `<g color="${pal.ink}" transform="translate(0,-1)">${glyph}</g>` +
      `</svg>`;
    return wrap;
  }

  const subjectIcons = {
    matematika: "±",
    slovencina: "Aa",
    anglictina: "EN",
    prirodoveda: "🌿",
    fyzika: "⚡",
    chemia: "⚗",
    logika: "◈"
  };

  function subjectIcon(id) {
    return subjectIcons[id] || "★";
  }

  return Object.freeze({
    defs,
    categories,
    rankThresholds,
    evaluate,
    claim,
    medalElement,
    subjectIcon
  });
})();
