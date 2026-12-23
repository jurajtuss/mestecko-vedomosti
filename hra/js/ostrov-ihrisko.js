"use strict";

/**
 * Z05 · Ihrisko — Painted 2K B1 children playing tag, hopping, and passing a
 * bouncing playground ball strictly inside the fenced lawn of parcel 14
 * ("Detská záhrada") across levels L1–L5, respecting every per-level fixture
 * (sandbox, swing, slide, treehouse, carousel), resting quietly at night,
 * pausing on reduced motion, and never intercepting map taps.
 */
const MestoIhrisko = (() => {
  const KIDS_ROSTER = [
    { id: "dievcatko", speed: 27 },
    { id: "chlapcek",  speed: 30 },
    { id: "skokanka",  speed: 28 },
    { id: "futbalista", speed: 31 },
  ];

  // Shared inner fenced yard of parcel 14 (inset ~5 px inside painted stone/wood fence)
  const YARD_POLY = [
    [1084, 916],
    [1166, 914],
    [1170, 964],
    [1088, 965],
  ];

  // Per-level solid equipment exclusions [cx, cy, rx, ry] & guaranteed-clear play waypoints
  const LEVEL_CFG = {
    1: {
      count: 2,
      obs: [
        [1098, 938, 17, 13], // sandbox
        [1160, 949, 17, 16], // swing set
        [1128, 906, 22, 12], // cottage front
      ],
      spots: [
        [1124, 922], [1138, 924], [1132, 936], [1124, 948],
        [1135, 958], [1110, 958], [1096, 958], [1139, 945],
      ],
    },
    2: {
      count: 2,
      obs: [
        [1108, 934, 15, 16], // red/blue slide
        [1156, 926, 16, 14], // swing set
        [1152, 954, 16, 12], // sandbox
      ],
      spots: [
        [1130, 920], [1132, 934], [1129, 948], [1126, 960],
        [1104, 956], [1096, 954], [1118, 956], [1136, 941],
      ],
    },
    3: {
      count: 3,
      obs: [
        [1147, 930, 21, 18], // treehouse slide
        [1154, 956, 15, 10], // seesaw
        [1100, 914, 18, 10], // porch hedge
      ],
      spots: [
        [1106, 925], [1120, 928], [1098, 938], [1114, 940],
        [1126, 944], [1102, 952], [1118, 956], [1131, 958], [1110, 961],
      ],
    },
    4: {
      count: 3,
      obs: [
        [1104, 934, 19, 20], // twin-tower slide
        [1156, 947, 18, 16], // carousel
        [1162, 922, 14, 12], // pink blossom tree
      ],
      spots: [
        [1134, 918], [1128, 928], [1138, 930], [1130, 942],
        [1128, 956], [1136, 960], [1116, 960], [1124, 948],
      ],
    },
    5: {
      count: 4,
      obs: [
        [1109, 944, 19, 17], // royal carousel
        [1161, 934, 16, 16], // cherry-blossom playhouse
        [1124, 912, 24, 8],  // castle steps
      ],
      spots: [
        [1139, 920], [1131, 924], [1144, 924], [1136, 932],
        [1143, 934], [1131, 941], [1142, 942], [1146, 946], [1128, 933],
      ],
    },
  };

  function makeRng(seed) {
    let s = (seed >>> 0) || 0x5a05f1a9;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const hit = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  function inBoundsForLevel(level, x, y) {
    const cfg = LEVEL_CFG[level];
    if (!cfg || !pointInPoly(x, y, YARD_POLY)) return false;
    for (const [cx, cy, rx, ry] of cfg.obs) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy < 1) return false;
    }
    return true;
  }

  function segmentClear(level, x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.ceil(dist / 4));
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      if (!inBoundsForLevel(level, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u)) return false;
    }
    return true;
  }

  function hasAny(levels, night) {
    return Boolean(!night && levels && levels["14"] >= 1);
  }

  function create(seed = 20261224) {
    const rand = makeRng(seed);
    let level = 0;
    let kids = [];
    let ball = null;

    function pickSpot(kid) {
      const cfg = LEVEL_CFG[level];
      if (!cfg) return null;
      const cands = cfg.spots.filter(([sx, sy]) => {
        if (Math.hypot(sx - kid.x, sy - kid.y) < 10) return false;
        if (!segmentClear(level, kid.x, kid.y, sx, sy)) return false;
        return kids.every(o => o === kid || Math.hypot(o.x - sx, o.y - sy) >= 10);
      });
      if (cands.length) return cands[Math.floor(rand() * cands.length)];
      // Fallback: any clear reachable spot
      const fallback = cfg.spots.filter(([sx, sy]) => segmentClear(level, kid.x, kid.y, sx, sy));
      return fallback.length ? fallback[Math.floor(rand() * fallback.length)] : null;
    }

    function launchBall(fromIdx) {
      if (kids.length < 2) { ball = null; return; }
      const others = kids.map((_, i) => i).filter(i => i !== fromIdx);
      const toIdx = others[Math.floor(rand() * others.length)];
      const a = kids[fromIdx], b = kids[toIdx];
      ball = {
        fromIdx,
        toIdx,
        sx: a.x, sy: a.y,
        tx: b.x, ty: b.y,
        x: a.x, y: a.y, z: 0,
        t: 0,
        dur: 0.72 + Math.min(0.45, Math.hypot(b.x - a.x, b.y - a.y) / 65),
        spin: 0,
        pause: 0.45 + rand() * 0.55,
      };
    }

    function setContext(levels, night = false, reducedMotion = false) {
      const nextLevel = hasAny(levels, night) ? Math.min(5, Math.max(1, levels["14"] | 0)) : 0;
      if (nextLevel === 0) {
        level = 0;
        kids = [];
        ball = null;
        return;
      }
      if (nextLevel === level && kids.length === LEVEL_CFG[level].count) {
        if (reducedMotion) settle();
        return;
      }
      level = nextLevel;
      const cfg = LEVEL_CFG[level];
      kids = [];
      for (let i = 0; i < cfg.count; i++) {
        const spec = KIDS_ROSTER[i % KIDS_ROSTER.length];
        const spot = cfg.spots[(i * 2) % cfg.spots.length];
        kids.push({
          uid: `kid_${spec.id}`,
          id: spec.id,
          speed: spec.speed,
          x: spot[0],
          y: spot[1],
          tx: spot[0],
          ty: spot[1],
          facing: i % 2 === 0 ? 1 : -1,
          state: i % 2 === 0 ? "play" : "front", // "run" | "play" | "front"
          timer: 0.4 + rand() * 1.1,
          phase: rand() * Math.PI * 2,
          lift: 0,
          poseSwitches: 0,
        });
      }
      launchBall(0);
      if (reducedMotion) settle();
    }

    function cheer(duration = 2.0) {
      for (const k of kids) {
        k.cheer = duration * (0.9 + rand() * 0.15);
        k.cheerDur = k.cheer;
        k.state = "play";
      }
    }

    function clearCheer() {
      for (const k of kids) k.cheer = 0;
    }

    function settle() {
      const cfg = LEVEL_CFG[level];
      if (!cfg) return;
      for (let i = 0; i < kids.length; i++) {
        const k = kids[i];
        k.state = i % 2 === 0 ? "play" : "front";
        k.tx = k.x;
        k.ty = k.y;
        k.lift = 0;
        k.phase = 0;
        k.cheer = 0;
      }
      if (ball && kids.length >= 2) {
        const a = kids[0], b = kids[1];
        const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
        if (inBoundsForLevel(level, mx, my)) {
          ball.x = mx; ball.y = my;
        } else {
          ball.x = a.x; ball.y = a.y;
        }
        ball.z = 0;
      }
    }

    function setState(k, next) {
      if (k.state !== next) {
        k.state = next;
        k.poseSwitches++;
      }
    }

    function advance(dt) {
      if (!level || !kids.length || !(dt > 0)) return;
      const step = Math.min(0.05, dt);

      for (const k of kids) {
        if (k.cheer > 0) {
          k.cheer = Math.max(0, k.cheer - step);
          k.phase = (k.phase + step * 10.5) % (Math.PI * 2);
          k.lift = -Math.abs(Math.sin(k.phase)) * 5.2;
          setState(k, "play");
          continue;
        }
        if (k.state === "run") {
          const dx = k.tx - k.x, dy = k.ty - k.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 1.8) {
            k.x = k.tx; k.y = k.ty; k.lift = 0;
            setState(k, rand() < 0.62 ? "play" : "front");
            k.timer = 0.8 + rand() * 1.25;
            continue;
          }
          const move = Math.min(dist, k.speed * step);
          const nx = k.x + (dx / dist) * move;
          const ny = k.y + (dy / dist) * move;
          if (inBoundsForLevel(level, nx, ny)) {
            k.x = nx; k.y = ny;
            if (Math.abs(dx) > 0.4) k.facing = dx >= 0 ? 1 : -1;
            k.phase = (k.phase + step * 11.5) % (Math.PI * 2);
            k.lift = -Math.abs(Math.sin(k.phase)) * 1.6;
          } else {
            k.lift = 0;
            setState(k, "play");
            k.timer = 0.7 + rand() * 0.8;
          }
        } else {
          k.timer -= step;
          k.phase = (k.phase + step * (k.state === "play" ? 7.8 : 2.2)) % (Math.PI * 2);
          k.lift = k.state === "play" ? -Math.abs(Math.sin(k.phase)) * 3.4 : 0;
          if (k.timer <= 0) {
            if (rand() < 0.74) {
              const next = pickSpot(k);
              if (next) {
                k.tx = next[0]; k.ty = next[1];
                setState(k, "run");
                continue;
              }
            }
            setState(k, k.state === "play" ? "front" : "play");
            k.timer = 0.85 + rand() * 1.1;
          }
        }
      }

      // Advance bouncing playground ball cleanly between kids (staying strictly inside yard polygon!)
      if (ball && kids.length >= 2) {
        if (ball.pause > 0) {
          ball.pause -= step;
          const holder = kids[ball.fromIdx];
          if (holder) {
            const bx = holder.x + holder.facing * 5;
            const by = holder.y + 1;
            if (inBoundsForLevel(level, bx, by)) { ball.x = bx; ball.y = by; }
            else { ball.x = holder.x; ball.y = holder.y; }
            ball.sx = ball.x; ball.sy = ball.y;
            const target = kids[ball.toIdx];
            if (target) { ball.tx = target.x; ball.ty = target.y; }
          }
          ball.z = Math.abs(Math.sin(ball.pause * 6)) * 2.2;
        } else {
          ball.t += step / ball.dur;
          const u = Math.min(1, ball.t);
          const nx = ball.sx + (ball.tx - ball.sx) * u;
          const ny = ball.sy + (ball.ty - ball.sy) * u;
          if (pointInPoly(nx, ny, YARD_POLY)) {
            ball.x = nx; ball.y = ny;
          }
          // Smooth parabolic toss arc
          ball.z = 11.5 * 4 * u * (1 - u);
          ball.spin = (ball.spin + step * 7.5) % (Math.PI * 2);
          if (ball.t >= 1) {
            const receiver = kids[ball.toIdx];
            if (receiver && receiver.state !== "run") {
              setState(receiver, "play");
              receiver.timer = Math.max(receiver.timer, 0.75);
            }
            launchBall(ball.toIdx);
          }
        }
      }
    }

    function poses() {
      if (!level || !kids.length) return [];
      const out = kids.map(k => ({
        uid: k.uid,
        id: k.id,
        kind: "kid",
        hostId: "14",
        level,
        x: k.x,
        y: k.y,
        facing: k.facing,
        pose: k.state === "run" ? "run" : k.state === "play" ? "play" : "front",
        moving: k.state === "run",
        lift: k.lift,
        phase: k.phase,
        poseSwitches: k.poseSwitches,
        cheering: (k.cheer || 0) > 0,
        cheerProgress: (k.cheer || 0) > 0 ? Math.min(1, 1 - k.cheer / Math.max(0.01, k.cheerDur || 2)) : 0,
      }));
      if (ball) {
        out.push({
          uid: "kid_lopta",
          id: "lopta",
          kind: "ball",
          hostId: "14",
          level,
          x: ball.x,
          y: ball.y,
          z: ball.z,
          spin: ball.spin,
        });
      }
      return out;
    }

    function inBounds(x, y) {
      return level ? inBoundsForLevel(level, x, y) : false;
    }

    function inYard(x, y) {
      return pointInPoly(x, y, YARD_POLY);
    }

    return { setContext, advance, settle, poses, inBounds, inYard, cheer, clearCheer };
  }

  return { create, hasAny, inBoundsForLevel, pointInPoly, YARD_POLY, LEVEL_CFG };
})();
