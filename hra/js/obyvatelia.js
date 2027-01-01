"use strict";

/**
 * Z01 · Chodci — Ambient painted 2K residents walking strictly along revealed
 * sidewalks (`MestoChodza.streets2K`), pausing at visible stops, respecting
 * reduced motion and building/decoration changes, and never blocking map taps.
 */
const MestoObyvatelia = (() => {
  const ROSTER = [
    { id: "pekar",   speed: 1.02, pauseMin: 1.8, pauseMax: 3.6 },
    { id: "dievca",  speed: 1.08, pauseMin: 1.5, pauseMax: 3.2 },
    { id: "pan",     speed: 0.98, pauseMin: 1.8, pauseMax: 3.8 },
    { id: "babka",   speed: 0.88, pauseMin: 2.3, pauseMax: 4.4 },
    { id: "pani",    speed: 0.96, pauseMin: 2.0, pauseMax: 4.0 },
    { id: "chlapec", speed: 1.12, pauseMin: 1.4, pauseMax: 3.0 },
  ];

  const TOTAL_BUILDINGS = 37;
  const RESIDENTIAL_RE = /^(?:0[1-9]|[12]\d|30)$/;
  const FACILITY_IDS = new Set(["GAR", "TR", "F1", "F2", "F3", "F4", "STD"]);

  function countBuildings(levels) {
    if (!levels || typeof levels !== "object") return 0;
    let built = 0;
    for (const [id, v] of Object.entries(levels)) {
      if ((RESIDENTIAL_RE.test(id) || FACILITY_IDS.has(id)) && (Number(v) || 0) > 0) {
        built++;
      }
    }
    return built;
  }

  // Organic daytime-only crowd density: Day 1 (06 unbuilt) and Night keep 0 residents outside.
  // Scales gradually with built buildings (30 residential + 7 facilities = 37 total).
  function targetCount(levels, night) {
    if (!levels || !((Number(levels["06"]) || 0) > 0) || night) return 0;
    const built = countBuildings(levels);
    let count;
    if (built <= 2) count = 1;
    else if (built <= 9) count = 2;
    else if (built <= 15) count = 3;
    else if (built <= 23) count = 4;
    else if (built <= 36) count = 5;
    else count = 6;
    if (count < 2 && ((Number(levels["02"]) || 0) > 0 || (Number(levels["04"]) || 0) > 0)) {
      count = 2;
    }
    return Math.min(ROSTER.length, count);
  }

  function makeRng(seed) {
    let s = (seed >>> 0) || 0x5a01c40d;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function viewFromHeading(angle) {
    const a = Math.atan2(Math.sin(angle), Math.cos(angle));
    const sector = Math.min(4, Math.max(0, Math.round(Math.abs(a) / (Math.PI / 4))));
    return { view: "d" + sector, facing: (sector > 0 && sector < 4 && a < 0) ? -1 : 1 };
  }

  function create(seed = 20261222) {
    const rand = makeRng(seed);
    let grid = null;
    let canStopFn = null;
    let stops = [];
    let residents = [];
    let isNight = false;
    let doorEnterCb = null;

    const cycle = MestoChodza.cycle || 175.8173081863607;
    const depth = MestoChodza.depth || (25 / 59);

    function pickSpreadStop(avoidList, minDist = 110) {
      if (!stops.length) return null;
      let best = null, bestScore = -1;
      const tries = Math.min(28, stops.length);
      for (let i = 0; i < tries; i++) {
        const pt = stops[Math.floor(rand() * stops.length)];
        let nearestD = Infinity;
        for (const a of avoidList) {
          const d = Math.hypot(pt[0] - a[0], pt[1] - a[1]);
          if (d < nearestD) nearestD = d;
        }
        if (nearestD >= minDist) return pt;
        if (nearestD > bestScore) { bestScore = nearestD; best = pt; }
      }
      return best;
    }

    function pickDestination(r) {
      if (!grid || stops.length < 2) return false;
      const others = residents.filter(o => o !== r).map(o => o.goal || [o.x, o.y]);
      const minD = stops.length > 40 ? 180 : 75;
      for (let attempt = 0; attempt < 14; attempt++) {
        const cand = stops[Math.floor(rand() * stops.length)];
        const dSelf = Math.hypot(cand[0] - r.x, cand[1] - r.y);
        if (attempt < 10 && dSelf < minD) continue;
        if (attempt < 8 && others.some(o => Math.hypot(cand[0] - o[0], cand[1] - o[1]) < 70)) continue;
        const pts = MestoChodza.findPath(grid, r.x, r.y, cand[0], cand[1], 24, canStopFn);
        if (pts && pts.length >= 2) {
          r.path = pts;
          r.index = 1;
          r.goal = pts[pts.length - 1];
          r.wait = 0;
          return true;
        }
      }
      return false;
    }

    function pathStillValid(r) {
      if (!grid || !r.path.length) return false;
      for (let i = Math.max(0, r.index - 1); i < r.path.length; i++) {
        if (!MestoChodza.isWalkable(grid, r.path[i][0], r.path[i][1])) return false;
      }
      if (canStopFn && r.goal && !r.goingHome && !canStopFn(r.goal[0], r.goal[1])) return false;
      return true;
    }

    function assignHomePath(r, doors) {
      if (!grid || !doors || !doors.length) return false;
      const ranked = doors
        .map(d => ({ d, dist: Math.hypot(d.stopX - r.x, d.stopY - r.y) }))
        .sort((a, b) => a.dist - b.dist);
      for (let i = 0; i < Math.min(5, ranked.length); i++) {
        const door = ranked[i].d;
        const near = MestoChodza.nearestPoint(grid, door.stopX, door.stopY, 95, null) ||
          MestoChodza.nearestPoint(grid, door.x, door.y + 8, 95, null);
        if (!near) continue;
        if (Math.hypot(near[0] - r.x, near[1] - r.y) <= 18) {
          r.homeDoor = door;
          r.path = []; r.index = 0; r.goal = near;
          return true;
        }
        const pts = MestoChodza.findPath(grid, r.x, r.y, near[0], near[1], 36, null);
        if (pts && pts.length >= 2) {
          r.homeDoor = door;
          r.path = pts; r.index = 1; r.goal = pts[pts.length - 1];
          return true;
        }
      }
      r.homeDoor = ranked[0].d;
      return false;
    }

    function sendHome(doorTargets, onEnterDoor) {
      doorEnterCb = onEnterDoor || doorEnterCb;
      if (!residents.length) return 0;
      const doors = Array.isArray(doorTargets) ? doorTargets : [];
      if (!doors.length) {
        residents = [];
        return 0;
      }
      let count = 0;
      for (let i = 0; i < residents.length; i++) {
        const r = residents[i];
        if (r.goingHome) { count++; continue; }
        r.cheer = 0;
        r.cheerTarget = null;
        r.goingHome = "walk";
        r.homeDelay = i * 0.45 + rand() * 0.35;
        r.homeClock = 0;
        r.enterT = 0;
        r.enterFrom = null;
        r.alpha = 1;
        if (!assignHomePath(r, doors)) {
          r.path = []; r.index = 0; r.goal = null;
        }
        count++;
      }
      return count;
    }

    function setStreets(nextGrid, count, canStop, night = false, reducedMotion = false, keepGoingHome = false) {
      isNight = Boolean(night);
      canStopFn = canStop || null;
      const want = Math.max(0, Math.min(ROSTER.length, count | 0));
      if (!nextGrid || (want === 0 && (!keepGoingHome || !residents.length || reducedMotion))) {
        grid = nextGrid || null;
        stops = [];
        residents = [];
        return;
      }
      const changed = nextGrid !== grid;
      grid = nextGrid;
      if (changed || !stops.length) {
        stops = MestoChodza.sampleStops(grid, canStopFn, 6);
        if (!stops.length) stops = MestoChodza.sampleStops(grid, null, 6);
      }
      if (want === 0 && keepGoingHome) {
        // Keep current residents alive so sendHome() can dispatch them into house doors
        return;
      }
      if (!stops.length) {
        residents = [];
        return;
      }

      // Daytime restored: cancel any in-progress dusk walk home
      for (const r of residents) {
        if (r.goingHome) {
          r.goingHome = null;
          r.homeDoor = null;
          r.alpha = 1;
          r.enterT = 0;
          r.path = []; r.index = 0; r.goal = null;
          r.wait = 0.4 + rand() * 0.8;
        }
      }

      // Trim excess residents cleanly when layout reduces count
      if (residents.length > want) residents.length = want;

      // Validate existing residents against updated streets / newly placed decorations
      for (const r of residents) {
        const onValid = MestoChodza.isWalkable(grid, r.x, r.y) &&
          (r.path.length > 0 || !canStopFn || canStopFn(r.x, r.y));
        if (!onValid) {
          const safe = MestoChodza.nearestPoint(grid, r.x, r.y, 120, canStopFn) ||
            pickSpreadStop(residents.filter(o => o !== r).map(o => [o.x, o.y]), 60);
          if (safe) { r.x = safe[0]; r.y = safe[1]; }
          r.path = []; r.index = 0; r.goal = null;
          r.wait = 0.8 + rand() * 1.6;
        } else if (r.path.length && !pathStillValid(r)) {
          r.path = []; r.index = 0; r.goal = null;
          r.wait = 0.6 + rand() * 1.4;
        }
      }

      // Spawn missing residents well distributed across visible sidewalks
      while (residents.length < want) {
        const spec = ROSTER[residents.length];
        const avoid = [MestoChodza.origin, ...residents.map(o => [o.x, o.y])];
        const spot = pickSpreadStop(avoid, 120) || stops[Math.floor(rand() * stops.length)];
        const initHeading = (rand() - 0.5) * Math.PI * 2;
        const r = {
          id: spec.id,
          speed: spec.speed,
          pauseMin: spec.pauseMin,
          pauseMax: spec.pauseMax,
          x: spot[0],
          y: spot[1],
          heading: initHeading,
          phase: rand() * Math.PI * 2,
          idlePhase: rand() * Math.PI * 2,
          stride: 0,
          path: [],
          index: 0,
          goal: null,
          wait: reducedMotion ? 99 : (residents.length * 0.45 + rand() * 1.4),
          cheer: 0,
          cheerDur: 2.2,
          cheerPhase: 0,
          cheerTarget: null,
          goingHome: null,
          homeDoor: null,
          homeDelay: 0,
          homeClock: 0,
          enterT: 0,
          enterFrom: null,
          alpha: 1,
        };
        if (!reducedMotion && residents.length % 2 === 0) pickDestination(r);
        residents.push(r);
      }

      if (reducedMotion) settle();
    }

    function cheerAt(tx, ty, duration = 2.2, radius = 440) {
      const avail = residents.filter(r => !r.goingHome);
      if (!avail.length) return 0;
      const ranked = avail
        .map(r => ({ r, dist: Math.hypot(r.x - tx, r.y - ty) }))
        .sort((a, b) => a.dist - b.dist);
      const nearby = ranked.filter(o => o.dist <= radius).slice(0, 3);
      const chosen = nearby.length >= 2 ? nearby : ranked.slice(0, Math.min(2, ranked.length));
      for (const { r } of chosen) {
        r.path = []; r.index = 0; r.goal = null;
        r.heading = Math.atan2(tx - r.x, (ty - r.y) / depth);
        const dur = duration * (0.92 + rand() * 0.14);
        r.cheer = dur;
        r.cheerDur = dur;
        r.cheerPhase = rand() * 1.1;
        r.cheerTarget = [tx, ty];
        r.wait = 0.5 + rand() * 0.9;
      }
      return chosen.length;
    }

    function clearCheer() {
      for (const r of residents) {
        r.cheer = 0;
        r.cheerTarget = null;
      }
    }

    function settle() {
      if (isNight) {
        residents = [];
        return;
      }
      residents = residents.filter(r => !r.goingHome);
      for (const r of residents) {
        r.path = []; r.index = 0; r.goal = null;
        r.stride = 0;
        r.phase = 0;
        r.idlePhase = 0;
        r.cheer = 0; r.cheerTarget = null;
        r.alpha = 1;
        r.wait = Math.max(r.wait, 1.5);
        if (grid && (!MestoChodza.isWalkable(grid, r.x, r.y) || (canStopFn && !canStopFn(r.x, r.y)))) {
          const safe = MestoChodza.nearestPoint(grid, r.x, r.y, 120, canStopFn);
          if (safe) { r.x = safe[0]; r.y = safe[1]; }
        }
      }
    }

    function beginDoorEntry(r) {
      r.goingHome = "entering";
      r.path = []; r.index = 0; r.goal = null;
      r.enterT = 0;
      r.enterFrom = [r.x, r.y];
      if (r.homeDoor && Math.hypot(r.homeDoor.x - r.x, r.homeDoor.y - r.y) <= 140) {
        r.heading = Math.atan2(r.homeDoor.x - r.x, (r.homeDoor.y - r.y) / depth);
        if (doorEnterCb) doorEnterCb(r.homeDoor.id);
      } else {
        r.homeDoor = null;
      }
    }

    function advance(dt, night = isNight) {
      if (!grid || !residents.length || !(dt > 0)) return;
      isNight = Boolean(night);
      const stepDt = Math.min(0.05, dt);

      for (let idx = residents.length - 1; idx >= 0; idx--) {
        const r = residents[idx];
        if (r.goingHome === "entering") {
          r.enterT = Math.min(1, r.enterT + stepDt / 0.65);
          const u = r.enterT;
          if (r.homeDoor && r.enterFrom) {
            const ease = u * u * (3 - 2 * u);
            r.x = r.enterFrom[0] + (r.homeDoor.x - r.enterFrom[0]) * ease * 0.72;
            r.y = r.enterFrom[1] + (r.homeDoor.y - r.enterFrom[1]) * ease * 0.72;
          }
          r.alpha = Math.max(0, 1 - u * 1.15);
          r.phase = (r.phase + (Math.PI * 2 * 1.6) * stepDt) % (Math.PI * 2);
          if (r.enterT >= 1) residents.splice(idx, 1);
          continue;
        }

        if (r.goingHome === "walk") {
          if (r.homeDelay > 0) {
            r.homeDelay = Math.max(0, r.homeDelay - stepDt);
            continue;
          }
          r.homeClock += stepDt;
          if (r.homeClock > 18 || (!r.path.length)) {
            beginDoorEntry(r);
            continue;
          }
        }

        if (r.cheer > 0) {
          r.cheer = Math.max(0, r.cheer - stepDt);
          r.cheerPhase = (r.cheerPhase + stepDt * 9.6) % (Math.PI * 2);
          if (r.cheer === 0) r.cheerTarget = null;
          continue;
        }
        if (!r.path.length) {
          r.idlePhase = ((r.idlePhase || 0) + stepDt * 2.2) % (Math.PI * 2);
          r.wait -= stepDt;
          if (r.wait <= 0) {
            if (!pickDestination(r)) r.wait = 1.5 + rand() * 2.0;
          }
          continue;
        }

        let rem = stepDt;
        while (r.path.length && rem > 1e-6) {
          const wp = r.path[r.index];
          const vx = wp[0] - r.x, vy = wp[1] - r.y;
          const length = Math.hypot(vx, vy / depth);
          if (length < 1e-4) {
            r.x = wp[0]; r.y = wp[1];
            r.index++;
            if (r.index >= r.path.length) {
              if (r.goingHome === "walk") { beginDoorEntry(r); break; }
              r.path = []; r.index = 0; r.goal = null;
              r.wait = r.pauseMin + rand() * (r.pauseMax - r.pauseMin);
            }
            continue;
          }

          // Gentle personal-space courtesy slow-down when passing another resident ahead
          let slow = r.goingHome ? 1.18 : 1.0;
          if (!r.goingHome) {
            for (const other of residents) {
              if (other === r) continue;
              const ox = other.x - r.x, oy = other.y - r.y;
              const d = Math.hypot(ox, oy);
              if (d > 0.1 && d < 22 && (ox * vx + oy * vy) > 0) {
                slow *= 0.68;
                break;
              }
            }
          }

          const speed = cycle * MestoChodza.scaleAt(r.y) * r.speed * slow;
          const travel = Math.min(length, speed * rem);
          const time = travel / speed;
          const nx = r.x + (travel * vx) / length;
          const ny = r.y + (travel * vy) / length;

          // Hard invariant: never step off the walkable sidewalk grid while walking
          if (!MestoChodza.isWalkable(grid, nx, ny)) {
            if (r.goingHome === "walk") { beginDoorEntry(r); break; }
            r.path = []; r.index = 0; r.goal = null;
            r.wait = 0.8 + rand() * 1.2;
            break;
          }

          const targetHeading = Math.atan2(vx, vy / depth);
          const diff = Math.atan2(Math.sin(targetHeading - r.heading), Math.cos(targetHeading - r.heading));
          const maxTurn = 8.0 * time;
          r.heading += Math.max(-maxTurn, Math.min(maxTurn, diff));
          r.x = nx; r.y = ny;
          r.stride += travel;
          const strideLen = Math.max(12, cycle * MestoChodza.scaleAt(r.y) * 0.92);
          r.phase = (r.phase + (Math.PI * 2 * travel) / strideLen) % (Math.PI * 2);
          rem -= time;

          if (travel >= length - 1e-4) {
            r.x = wp[0]; r.y = wp[1];
            r.index++;
            if (r.index >= r.path.length) {
              if (r.goingHome === "walk") { beginDoorEntry(r); break; }
              r.path = []; r.index = 0; r.goal = null;
              r.wait = r.pauseMin + rand() * (r.pauseMax - r.pauseMin);
            }
          }
        }
      }
    }

    function poses() {
      return residents.map(r => {
        const cheering = !r.goingHome && r.cheer > 0;
        const moving = !cheering && (r.path.length > 0 || r.goingHome === "entering");
        let view = "d0", facing = 1;
        if (cheering) {
          const dx = (r.cheerTarget ? r.cheerTarget[0] : r.x) - r.x;
          const dy = (r.cheerTarget ? r.cheerTarget[1] : r.y) - r.y;
          ({ view, facing } = viewFromHeading(Math.atan2(dx, Math.max(0.1, dy / depth))));
        } else {
          ({ view, facing } = viewFromHeading(r.heading));
        }
        const normPhase = ((r.phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        return {
          id: r.id,
          x: r.x,
          y: r.y,
          view,
          facing,
          moving,
          phase: r.phase,
          walkFrame: Math.floor((normPhase / (Math.PI * 2)) * 8) % 8,
          idleBreath: (moving || cheering) ? 0 : Math.sin(r.idlePhase || 0),
          stride: r.stride,
          alpha: r.alpha == null ? 1 : r.alpha,
          goingHome: Boolean(r.goingHome),
          enteringDoor: r.goingHome === "entering" ? (r.homeDoor?.id || null) : null,
          cheering,
          cheerProgress: cheering ? Math.min(1, 1 - r.cheer / Math.max(0.01, r.cheerDur)) : 0,
          cheerHop: cheering ? Math.abs(Math.sin(r.cheerPhase)) : 0,
          cheerPhase: cheering ? r.cheerPhase : 0,
        };
      });
    }

    return { setStreets, advance, settle, poses, cheerAt, clearCheer, sendHome, count: () => residents.length };
  }

  return { create, targetCount, countBuildings, TOTAL_BUILDINGS, ROSTER };
})();
