"use strict";

/**
 * Z02 · Zvieratká — Ambient painted 2K outdoor animals moving naturally and
 * irregularly strictly within their bounded island habitats (fenced parks P1–P3,
 * garden ponds, central fountain plaza paving, and open sunny meadows), never
 * crossing fences/walls/roads, pausing on reduced motion, and never blocking taps.
 */
const MestoZvieratka = (() => {
  // Exact pixel-verified interior polygons/ellipses on the 2720×1530 2K island.
  // Park polygons are inset cleanly inside stone balustrades/hedges and north of foreground roofs.
  const POLYS = {
    park_P1:  [[904, 768], [992, 768], [988, 812], [904, 812]],
    park_P2:  [[1558, 774], [1636, 774], [1636, 804], [1558, 804]],
    park_P3:  [[1712, 758], [1814, 758], [1814, 786], [1712, 786]],
    luka_jz:  [[522, 1112], [690, 1118], [686, 1164], [514, 1158]],
    luka_juh: [[884, 1116], [1048, 1116], [1042, 1156], [892, 1158]],
    luka_jv:  [[1488, 1112], [1648, 1112], [1642, 1146], [1492, 1146]],
  };

  const PONDS = {
    P1_L4_a: { cx: 940, cy: 803, rx: 10, ry: 4.5 },
    P1_L4_b: { cx: 1003, cy: 811, rx: 12, ry: 4.5 },
    P1_L5_a: { cx: 1004, cy: 803, rx: 11, ry: 4.5 },
    P1_L5_b: { cx: 1057, cy: 783, rx: 10, ry: 4.5 },
    H18_low: { cx: 1041, cy: 1055, rx: 10, ry: 5.5 },
    H18_L4:  { cx: 1038, cy: 1044, rx: 13, ry: 9.0 },
    H18_L5:  { cx: 1006, cy: 1055, rx: 12, ry: 6.5 },
  };

  const PLAZA = { cx: 1360, cy: 826, innerRx: 90, innerRy: 55, outerRx: 123, outerRy: 74 };

  const SPECIES = {
    holub: { speed: 18, hop: 1.4, hopHz: 3.4, stepMin: 16, stepMax: 44, waitMin: 1.4, waitMax: 4.2, water: false },
    psik:  { speed: 28, hop: 2.3, hopHz: 2.9, stepMin: 18, stepMax: 52, waitMin: 1.5, waitMax: 4.4, water: false },
    macka: { speed: 20, hop: 1.0, hopHz: 2.1, stepMin: 14, stepMax: 42, waitMin: 2.4, waitMax: 6.0, water: false },
    zajac: { speed: 26, hop: 5.2, hopHz: 2.3, stepMin: 20, stepMax: 58, waitMin: 1.8, waitMax: 5.0, water: false },
    kacka: { speed: 9.5, hop: 0.6, hopHz: 1.1, stepMin: 6, stepMax: 18, waitMin: 1.2, waitMax: 3.6, water: true },
  };

  function makeRng(seed) {
    let s = (seed >>> 0) || 0x5a02a117;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pointInPoly(poly, x, y) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > y) !== (yj > y)) &&
        (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function polyBounds(poly) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of poly) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    return { minX, maxX, minY, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
  }

  function pointInEllipse(e, x, y) {
    const dx = (x - e.cx) / e.rx, dy = (y - e.cy) / e.ry;
    return dx * dx + dy * dy <= 1.0;
  }

  function inPlaza(x, y, grid) {
    const ox = (x - PLAZA.cx) / PLAZA.outerRx, oy = (y - PLAZA.cy) / PLAZA.outerRy;
    if (ox * ox + oy * oy > 1.0) return false;
    const ix = (x - PLAZA.cx) / PLAZA.innerRx, iy = (y - PLAZA.cy) / PLAZA.innerRy;
    if (ix * ix + iy * iy < 1.0) return false;
    if (grid && typeof MestoChodza !== "undefined" && !MestoChodza.isWalkable(grid, x, y)) return false;
    return true;
  }

  function inZone(zone, x, y, grid) {
    if (!zone) return false;
    if (zone.kind === "poly") return pointInPoly(zone.poly, x, y);
    if (zone.kind === "pond") return pointInEllipse(zone.ellipse, x, y);
    if (zone.kind === "plaza") return inPlaza(x, y, grid);
    return false;
  }

  function samplePoint(zone, rand, grid) {
    if (zone.kind === "poly") {
      const b = zone.bounds;
      for (let i = 0; i < 40; i++) {
        const x = b.minX + rand() * (b.maxX - b.minX);
        const y = b.minY + rand() * (b.maxY - b.minY);
        if (pointInPoly(zone.poly, x, y)) return [x, y];
      }
      return [b.cx, b.cy];
    }
    if (zone.kind === "pond") {
      const e = zone.ellipse;
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.85;
      return [e.cx + Math.cos(a) * e.rx * r, e.cy + Math.sin(a) * e.ry * r];
    }
    if (zone.kind === "plaza") {
      for (let i = 0; i < 60; i++) {
        const a = rand() * Math.PI * 2;
        const u = 0.2 + rand() * 0.72;
        const rx = PLAZA.innerRx + u * (PLAZA.outerRx - PLAZA.innerRx);
        const ry = PLAZA.innerRy + u * (PLAZA.outerRy - PLAZA.innerRy);
        const x = PLAZA.cx + Math.cos(a) * rx;
        const y = PLAZA.cy + Math.sin(a) * ry;
        if (inPlaza(x, y, grid)) return [x, y];
      }
      return [PLAZA.cx, PLAZA.cy + (PLAZA.innerRy + PLAZA.outerRy) * 0.5];
    }
    return null;
  }

  function segmentClear(zone, x0, y0, x1, y1, grid) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.ceil(dist / 5));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!inZone(zone, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, grid)) return false;
    }
    return true;
  }

  function buildSpecs(levels, parkLevels, night) {
    // Day 1 (House 06 unbuilt): keep first-house focus calm (0 animals, 0 atlas RAM).
    if (!levels || !levels["06"]) return [];
    const specs = [];

    // 1. Doves on central fountain plaza (daytime only; roost at night)
    if (!night) {
      specs.push({ uid: "holub_1", species: "holub", zoneId: "namestie", zone: { kind: "plaza" } });
      specs.push({ uid: "holub_2", species: "holub", zoneId: "namestie", zone: { kind: "plaza" } });
    }

    // 2. Meadow bunnies on permanently open green coastal grass (fewer at night)
    specs.push({ uid: "zajac_1", species: "zajac", zoneId: "luka_jz", zone: { kind: "poly", poly: POLYS.luka_jz, bounds: polyBounds(POLYS.luka_jz) } });
    specs.push({ uid: "zajac_2", species: "zajac", zoneId: "luka_juh", zone: { kind: "poly", poly: POLYS.luka_juh, bounds: polyBounds(POLYS.luka_juh) } });
    if (!night) {
      specs.push({ uid: "zajac_3", species: "zajac", zoneId: "luka_jv", zone: { kind: "poly", poly: POLYS.luka_jv, bounds: polyBounds(POLYS.luka_jv) } });
    }

    // 3. Fenced park P1: puppy + level-exact turquoise pond ducks (L4–L5)
    const p1 = parkLevels?.P1 || 0;
    if (p1 > 0) {
      specs.push({ uid: "psik_p1", species: "psik", hostId: "P1", zoneId: "park_P1", zone: { kind: "poly", poly: POLYS.park_P1, bounds: polyBounds(POLYS.park_P1) } });
      if (p1 === 4) {
        specs.push({ uid: "kacka_p1a", species: "kacka", hostId: "P1", zoneId: "jazierko_P1_a", zone: { kind: "pond", ellipse: PONDS.P1_L4_a } });
        if (!night) specs.push({ uid: "kacka_p1b", species: "kacka", hostId: "P1", zoneId: "jazierko_P1_b", zone: { kind: "pond", ellipse: PONDS.P1_L4_b } });
      } else if (p1 >= 5) {
        specs.push({ uid: "kacka_p1a", species: "kacka", hostId: "P1", zoneId: "jazierko_P1_a", zone: { kind: "pond", ellipse: PONDS.P1_L5_a } });
        if (!night) specs.push({ uid: "kacka_p1b", species: "kacka", hostId: "P1", zoneId: "jazierko_P1_b", zone: { kind: "pond", ellipse: PONDS.P1_L5_b } });
      }
    }

    // 4. Fenced parks P2 and P3: village cats strictly inside stone balustrades
    if ((parkLevels?.P2 || 0) > 0) {
      specs.push({ uid: "macka_p2", species: "macka", hostId: "P2", zoneId: "park_P2", zone: { kind: "poly", poly: POLYS.park_P2, bounds: polyBounds(POLYS.park_P2) } });
    }
    if ((parkLevels?.P3 || 0) > 0) {
      specs.push({ uid: "macka_p3", species: "macka", hostId: "P3", zoneId: "park_P3", zone: { kind: "poly", poly: POLYS.park_P3, bounds: polyBounds(POLYS.park_P3) } });
    }

    // 5. House 18 (Záhradné jazierko): duck strictly inside front garden pond
    const h18 = levels["18"] || 0;
    if (h18 > 0) {
      const pond = h18 >= 5 ? PONDS.H18_L5 : h18 === 4 ? PONDS.H18_L4 : PONDS.H18_low;
      specs.push({ uid: "kacka_18", species: "kacka", hostId: "18", zoneId: "jazierko_18", zone: { kind: "pond", ellipse: pond } });
    }

    return specs;
  }

  function hasAny(levels, parkLevels, night) {
    return buildSpecs(levels, parkLevels, night).length > 0;
  }

  function create(seed = 20261223) {
    const rand = makeRng(seed);
    let grid = null;
    let animals = [];
    let byUid = new Map();
    let isNight = false;

    function pickTarget(a) {
      const sp = SPECIES[a.species];
      for (let attempt = 0; attempt < 22; attempt++) {
        const pt = samplePoint(a.zone, rand, grid);
        if (!pt) return false;
        const d = Math.hypot(pt[0] - a.x, pt[1] - a.y);
        if (attempt < 14 && (d < sp.stepMin || d > sp.stepMax)) continue;
        if (d < 3) continue;
        if (!segmentClear(a.zone, a.x, a.y, pt[0], pt[1], grid)) continue;
        a.tx = pt[0];
        a.ty = pt[1];
        a.moving = true;
        a.speedMul = 0.82 + rand() * 0.36;
        return true;
      }
      return false;
    }

    function setContext(nextGrid, levels, parkLevels, night = false, reducedMotion = false) {
      grid = nextGrid || null;
      isNight = Boolean(night);
      const specs = buildSpecs(levels, parkLevels, isNight);
      if (!specs.length) {
        animals = [];
        byUid.clear();
        return;
      }

      const nextList = [];
      const nextMap = new Map();
      for (let idx = 0; idx < specs.length; idx++) {
        const spec = specs[idx];
        const prev = byUid.get(spec.uid);
        if (prev && prev.species === spec.species) {
          prev.zone = spec.zone;
          prev.zoneId = spec.zoneId;
          prev.hostId = spec.hostId || null;
          if (!inZone(prev.zone, prev.x, prev.y, grid)) {
            const pt = samplePoint(prev.zone, rand, grid);
            prev.x = pt[0]; prev.y = pt[1];
            prev.moving = false; prev.tx = null; prev.ty = null;
            prev.wait = 0.8 + rand() * 1.8;
          } else if (prev.moving && (prev.tx == null || !segmentClear(prev.zone, prev.x, prev.y, prev.tx, prev.ty, grid))) {
            prev.moving = false; prev.tx = null; prev.ty = null;
            prev.wait = 0.6 + rand() * 1.4;
          }
          nextList.push(prev);
          nextMap.set(spec.uid, prev);
        } else {
          const pt = samplePoint(spec.zone, rand, grid);
          const sp = SPECIES[spec.species];
          const a = {
            uid: spec.uid,
            species: spec.species,
            hostId: spec.hostId || null,
            zoneId: spec.zoneId,
            zone: spec.zone,
            water: sp.water,
            x: pt[0],
            y: pt[1],
            tx: null,
            ty: null,
            facing: rand() < 0.5 ? 1 : -1,
            moving: false,
            phase: rand() * Math.PI * 2,
            speedMul: 1,
            wait: reducedMotion ? 99 : (0.3 + (idx % 3) * 0.55 + rand() * 1.5),
            idleTick: rand() * 10,
          };
          if (!reducedMotion && idx % 2 === 0) pickTarget(a);
          nextList.push(a);
          nextMap.set(spec.uid, a);
        }
      }

      animals = nextList;
      byUid = nextMap;
      if (reducedMotion) settle();
    }

    function settle() {
      for (const a of animals) {
        a.moving = false;
        a.tx = null;
        a.ty = null;
        a.phase = 0;
        a.idleTick = 0;
        a.wait = Math.max(a.wait, 1.5);
        if (!inZone(a.zone, a.x, a.y, grid)) {
          const pt = samplePoint(a.zone, rand, grid);
          if (pt) { a.x = pt[0]; a.y = pt[1]; }
        }
      }
    }

    function advance(dt, night = isNight) {
      if (!animals.length || !(dt > 0)) return;
      isNight = Boolean(night);
      const stepDt = Math.min(0.05, dt);

      for (const a of animals) {
        const sp = SPECIES[a.species];
        a.idleTick += stepDt;
        if (!a.moving || a.tx == null) {
          a.wait -= stepDt;
          if (a.wait <= 0) {
            if (!pickTarget(a)) a.wait = 1.0 + rand() * 1.8;
          }
          continue;
        }

        const dx = a.tx - a.x, dy = a.ty - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.5) {
          a.x = a.tx; a.y = a.ty;
          a.moving = false; a.tx = null; a.ty = null;
          a.wait = sp.waitMin + rand() * (sp.waitMax - sp.waitMin);
          continue;
        }

        const nightSlow = isNight ? 0.78 : 1.0;
        const v = sp.speed * a.speedMul * nightSlow;
        const move = Math.min(dist, v * stepDt);
        const nx = a.x + (dx / dist) * move;
        const ny = a.y + (dy / dist) * move;

        // Hard boundary invariant: never cross fences, pond banks, or out of habitat!
        if (!inZone(a.zone, nx, ny, grid)) {
          a.moving = false; a.tx = null; a.ty = null;
          a.wait = 0.7 + rand() * 1.5;
          continue;
        }

        if (Math.abs(dx) > 0.4) a.facing = dx >= 0 ? 1 : -1;
        a.x = nx;
        a.y = ny;
        a.phase = (a.phase + Math.PI * 2 * sp.hopHz * stepDt * a.speedMul) % (Math.PI * 2);

        if (move >= dist - 0.15) {
          a.moving = false; a.tx = null; a.ty = null;
          a.wait = sp.waitMin + rand() * (sp.waitMax - sp.waitMin);
        }
      }
    }

    function poses() {
      return animals.map(a => {
        const sp = SPECIES[a.species];
        const s = a.moving ? Math.abs(Math.sin(a.phase)) : 0;
        // Bunnies leap in distinct hops; doves bob softly; ducks glide with tiny wave bob.
        const lift = a.moving ? -(sp.hop * s) : (a.water ? Math.sin(a.idleTick * 2.2) * 0.45 : 0);
        return {
          uid: a.uid,
          species: a.species,
          hostId: a.hostId,
          zoneId: a.zoneId,
          water: a.water,
          x: a.x,
          y: a.y,
          facing: a.facing,
          moving: a.moving,
          pose: a.moving ? "walk" : "idle",
          lift,
          phase: a.phase,
          idleTick: a.idleTick,
        };
      });
    }

    function inOwnZone(uid, x, y) {
      const a = byUid.get(uid);
      return a ? inZone(a.zone, x, y, grid) : false;
    }

    return { setContext, advance, settle, poses, inOwnZone };
  }

  return { create, hasAny, POLYS, PONDS, PLAZA, pointInPoly, pointInEllipse, inPlaza };
})();
