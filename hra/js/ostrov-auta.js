"use strict";

/**
 * Z03 · Autá — Ambient painted 2K Mediterranean vehicles driving strictly along
 * revealed arterial island roads (`roads.segments`), reserving junctions so cars
 * never overlap each other or buildings, smoothly yielding to the player and Z01
 * pedestrians, pausing on reduced motion, and never blocking map taps.
 */
const MestoAuta = (() => {
  const FLEET = [
    { id: "kabrio",  speed: 62 },
    { id: "hatch",   speed: 55 },
    { id: "bus",     speed: 46 },
    { id: "dodavka", speed: 50 },
  ];

  // Wide arterial driving segments (excludes narrow 12px house alleys, dead-end spurs, and pedestrian fountain ring).
  const DRIVING_IDS = new Set([
    "west_roundabout_to_north",
    "north_front_west",
    "north_front_east",
    "ne_harbor_drop",
    "sw_promenade",
    "se_promenade",
    "east_boulevard",
    "ne_factory_connector",
    "ne_factory_spine",
    "ne_factory_lower_loop",
    "north_mid_west",
    "north_mid_05",
    "north_mid_08",
    "north_mid_east",
  ]);

  const JUNCTION_RADIUS = 48;
  const FOLLOW_GAP = 70;
  const CAR_CLEARANCE = 52;
  const PED_AHEAD = 68;
  const PED_LATERAL = 26;
  const PED_NEAR = 40;
  const TURN_RATE = 5.4; // rad/s (~0.29 s for 90°, ~0.58 s for 180°)
  const BLINK_DIST = 68;

  function makeRng(seed) {
    let s = (seed >>> 0) || 0x5a03ca75;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function viewForAngle(ang) {
    const a = wrapAngle(ang);
    const sector = Math.min(8, Math.max(0, Math.round(Math.abs(a) / (Math.PI / 8))));
    return { view: "a" + sector, flip: sector > 0 && sector < 8 && a < 0 };
  }

  function sampleCurve(pts, stepsPerSeg = 14) {
    const raw = (typeof MestoChodza !== "undefined" && MestoChodza.catmullPoints)
      ? MestoChodza.catmullPoints(pts, stepsPerSeg)
      : pts;
    const cum = [0];
    for (let i = 1; i < raw.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    }
    return { pts: raw, cum, len: cum[cum.length - 1] };
  }

  function pointOnCurve(curve, dist) {
    const d = Math.max(0, Math.min(curve.len, dist));
    const { pts, cum } = curve;
    let lo = 0, hi = cum.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= d) lo = mid;
      else hi = mid;
    }
    const segLen = Math.max(1e-6, cum[hi] - cum[lo]);
    const u = (d - cum[lo]) / segLen;
    const x = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * u;
    const y = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * u;
    const dx = (pts[hi][0] - pts[lo][0]) / segLen;
    const dy = (pts[hi][1] - pts[lo][1]) / segLen;
    return { x, y, dx, dy };
  }

  // Build connected road graph strictly from currently revealed arterial segments.
  function buildGraph(revealedSegments, hasSmallFountain) {
    const segMap = new Map();
    for (const s of revealedSegments || []) {
      if (DRIVING_IDS.has(s.id) && s.pts?.length >= 2) segMap.set(s.id, s);
    }
    if (!segMap.size) return null;

    const rawEdges = [];
    const addEdge = (id, pts) => {
      if (!pts || pts.length < 2) return;
      const curve = sampleCurve(pts, 12);
      if (curve.len >= 35) rawEdges.push({ id, curve });
    };

    for (const [id, s] of segMap.entries()) {
      if (id === "east_boulevard") {
        // Keep only the eastern harbor-to-stadium leg so cars never enter the pedestrian fountain plaza;
        // terminate cleanly west of the stadium small fountain (2085, 956) when that decoration is active.
        const endPt = hasSmallFountain ? [2042, 956] : [2062, 956];
        addEdge("east_bvd_e", [[1954, 888], [2010, 916], endPt]);
      } else if (id === "se_promenade") {
        const pts = s.pts.map(p => [...p]);
        if (hasSmallFountain) pts[pts.length - 1] = [2042, 960];
        addEdge(id, pts);
      } else if (id === "ne_factory_connector") {
        // Split cleanly at the lower-loop fork [1945, 616]
        addEdge("ne_fact_s", [[1905, 676], [1945, 616]]);
        addEdge("ne_fact_n", [[1945, 616], [1958, 554]]);
      } else {
        addEdge(id, s.pts);
      }
    }

    // Add short paved boulevard links across central south & north avenues when BOTH sides are revealed!
    if (segMap.has("sw_promenade") && segMap.has("se_promenade")) {
      addEdge("south_avenue_link", [[1325, 1106], [1360, 1106], [1395, 1106]]);
    }
    if (segMap.has("north_front_west") && segMap.has("north_front_east")) {
      const nw = segMap.get("north_front_west").pts;
      const ne = segMap.get("north_front_east").pts;
      const nwEnd = nw[nw.length - 1], neStart = ne[0];
      if (Math.hypot(nwEnd[0] - neStart[0], nwEnd[1] - neStart[1]) > 24) {
        addEdge("north_avenue_link", [nwEnd, [1360, 744], neStart]);
      }
    }
    // Link NW corner [812, 718] -> north_mid_west [788, 636] when both are revealed (same path as mountain road start)
    if (segMap.has("north_mid_west") && (segMap.has("west_roundabout_to_north") || segMap.has("north_front_west"))) {
      addEdge("nw_mid_link", [[812, 718], [788, 636]]);
    }

    if (!rawEdges.length) return null;

    // Cluster endpoints within 22 px into shared junction nodes
    const nodes = [];
    function getNode(pt) {
      for (const n of nodes) {
        if (Math.hypot(n.x - pt[0], n.y - pt[1]) <= 22) return n;
      }
      const n = { id: nodes.length, x: pt[0], y: pt[1], edges: [] };
      nodes.push(n);
      return n;
    }

    const edges = [];
    for (const re of rawEdges) {
      const p0 = re.curve.pts[0];
      const p1 = re.curve.pts[re.curve.pts.length - 1];
      const a = getNode(p0);
      const b = getNode(p1);
      if (a === b) continue;
      // Snap curve endpoints smoothly onto exact node centers so turns never jump
      const snapped = re.curve.pts.map(p => [p[0], p[1]]);
      snapped[0] = [a.x, a.y];
      snapped[snapped.length - 1] = [b.x, b.y];
      const cum = [0];
      for (let i = 1; i < snapped.length; i++) {
        cum.push(cum[i - 1] + Math.hypot(snapped[i][0] - snapped[i - 1][0], snapped[i][1] - snapped[i - 1][1]));
      }
      const edge = { idx: edges.length, id: re.id, a, b, curve: { pts: snapped, cum, len: cum[cum.length - 1] } };
      edges.push(edge);
      a.edges.push({ edge, dir: 1, to: b });
      b.edges.push({ edge, dir: -1, to: a });
    }

    const totalLen = edges.reduce((s, e) => s + e.curve.len, 0);
    if (totalLen < 420) return null;

    // Prefer largest connected component so cars roam a rich continuous network
    const visited = new Set();
    let bestComp = [];
    for (const start of nodes) {
      if (visited.has(start)) continue;
      const comp = [];
      const stack = [start];
      visited.add(start);
      while (stack.length) {
        const cur = stack.pop();
        comp.push(cur);
        for (const adj of cur.edges) {
          if (!visited.has(adj.to)) { visited.add(adj.to); stack.push(adj.to); }
        }
      }
      if (comp.length > bestComp.length) bestComp = comp;
    }
    const keepNodes = new Set(bestComp);
    const keepEdges = edges.filter(e => keepNodes.has(e.a) && keepNodes.has(e.b));
    const keepLen = keepEdges.reduce((s, e) => s + e.curve.len, 0);
    if (keepLen < 420) return null;

    const junctions = bestComp.filter(n => n.edges.length >= 2);
    return { nodes: bestComp, edges: keepEdges, junctions, totalLen: keepLen };
  }

  const RESIDENTIAL_IDS = Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, "0"));

  function allResidentialBuilt(levels) {
    if (!levels || typeof levels !== "object") return false;
    return RESIDENTIAL_IDS.every(id => (Number(levels[id]) || 0) > 0);
  }

  function targetCount(revealedSegments, levels, night, hasSmallFountain) {
    if (!allResidentialBuilt(levels)) return 0;
    const g = buildGraph(revealedSegments, hasSmallFountain);
    if (!g) return 0;
    // Scale organically with revealed arterial road length
    const dayCount = g.totalLen >= 2600 ? 4 : g.totalLen >= 1300 ? 3 : 2;
    return night ? Math.max(1, Math.floor(dayCount / 2)) : dayCount;
  }

  function create(seed = 20261223) {
    const rand = makeRng(seed);
    let graph = null;
    let cars = [];
    let isNight = false;

    function posOf(car, distOverride) {
      const e = car.edge;
      const s = distOverride != null ? distOverride : car.s;
      const curveDist = car.dir > 0 ? s : (e.curve.len - s);
      const pt = pointOnCurve(e.curve, curveDist);
      const dx = car.dir > 0 ? pt.dx : -pt.dx;
      const dy = car.dir > 0 ? pt.dy : -pt.dy;
      // Subtle 2.6 px right-hand lane bias (tapers to 0 near junctions) so oncoming cars pass cleanly while staying < 4 px on-road
      const endMargin = Math.min(s, e.curve.len - s);
      const laneWeight = Math.min(1, Math.max(0, (endMargin - 14) / 26));
      const lane = 2.6 * laneWeight;
      return { x: pt.x - dy * lane, y: pt.y + dx * lane, dx, dy };
    }

    function targetNode(car) {
      return car.dir > 0 ? car.edge.b : car.edge.a;
    }

    function hasOncoming(edge, dir, self) {
      for (const o of cars) {
        if (o === self) continue;
        if (o.edge === edge && o.dir === -dir) return true;
      }
      return false;
    }

    function edgeEntryClear(opt, self, minDist = 64) {
      const probe = posOf({ edge: opt.edge, dir: opt.dir, s: Math.min(26, opt.edge.curve.len * 0.45) });
      for (const o of cars) {
        if (o === self) continue;
        if (Math.hypot(o.x - probe.x, o.y - probe.y) < minDist) return false;
      }
      return true;
    }

    function pickNextEdge(car, node) {
      const options = node.edges.filter(opt => opt.edge !== car.edge);
      const clearSafe = options.filter(opt => !hasOncoming(opt.edge, opt.dir, car) && edgeEntryClear(opt, car, 62));
      if (clearSafe.length) return clearSafe[Math.floor(rand() * clearSafe.length)];
      const safe = options.filter(opt => !hasOncoming(opt.edge, opt.dir, car));
      if (safe.length) return safe[Math.floor(rand() * safe.length)];
      const clearAny = options.filter(opt => edgeEntryClear(opt, car, 54));
      if (clearAny.length) return clearAny[Math.floor(rand() * clearAny.length)];
      if (options.length) return options[Math.floor(rand() * options.length)];
      // Dead end on a partial mid-game road: cleanly reverse
      const rev = node.edges.find(opt => opt.edge === car.edge);
      return rev || null;
    }

    function reverseCar(car, allowJunctionEscape = true) {
      car.lockedNode = null;
      car.stuckTime = 0;
      car.yielding = false;
      car.escapeGrace = 0.95;
      car.plannedNext = null;
      car.blinker = 0;
      car.turns = (car.turns || 0) + 1;

      // If sitting right at a multi-arm junction, prefer escaping down an open alternative arm
      if (allowJunctionEscape) {
        const dest = targetNode(car);
        if (dest && dest.edges.length >= 2 && (car.edge.curve.len - car.s) <= 28) {
          const freeArms = dest.edges.filter(opt => opt.edge !== car.edge && edgeEntryClear(opt, car, 58));
          if (freeArms.length) {
            const pick = freeArms[Math.floor(rand() * freeArms.length)];
            car.edge = pick.edge;
            car.dir = pick.dir;
            car.s = Math.min(12, car.edge.curve.len * 0.25);
            car.curSpeed = Math.max(car.curSpeed, car.maxSpeed * 0.45);
            const p = posOf(car);
            car.x = p.x; car.y = p.y; car.dx = p.dx; car.dy = p.dy;
            return;
          }
        }
      }

      // Clean U-turn along current road
      car.dir = -car.dir;
      car.s = Math.max(0, Math.min(car.edge.curve.len, car.edge.curve.len - car.s));
      car.curSpeed = Math.max(car.curSpeed, car.maxSpeed * 0.48);
      const p = posOf(car);
      car.x = p.x; car.y = p.y; car.dx = p.dx; car.dy = p.dy;
    }

    function setRoads(revealedSegments, levels, night = false, reducedMotion = false, hasSmallFountain = false) {
      isNight = Boolean(night);
      const want = targetCount(revealedSegments, levels, isNight, hasSmallFountain);
      if (want === 0) {
        graph = null;
        cars = [];
        return;
      }
      const nextGraph = buildGraph(revealedSegments, hasSmallFountain);
      if (!nextGraph) {
        graph = null;
        cars = [];
        return;
      }

      // Preserve existing cars if the graph topology is unchanged; otherwise respawn well-spaced
      const sameTopo = graph &&
        graph.edges.length === nextGraph.edges.length &&
        graph.edges.every((e, i) => e.id === nextGraph.edges[i].id && Math.abs(e.curve.len - nextGraph.edges[i].curve.len) < 2);
      if (sameTopo && cars.length === want) {
        if (reducedMotion) settle();
        return;
      }

      graph = nextGraph;
      cars = [];

      // Choose long well-separated edges so spawned cars never start near each other or inside junctions
      const longEdges = [...graph.edges].sort((a, b) => b.curve.len - a.curve.len);
      for (let i = 0; i < want; i++) {
        const spec = FLEET[i % FLEET.length];
        let chosen = null;
        for (let attempt = 0; attempt < 24; attempt++) {
          const edge = longEdges[(i * 2 + attempt) % longEdges.length];
          const dir = attempt % 2 === 0 ? 1 : -1;
          if (cars.some(c => c.edge === edge && c.dir === -dir)) continue;
          const margin = Math.min(44, edge.curve.len * 0.25);
          const s = margin + (edge.curve.len - 2 * margin) * (0.2 + rand() * 0.6);
          const tmp = { edge, dir, s };
          const p = posOf(tmp);
          const clearCars = cars.every(o => Math.hypot(o.x - p.x, o.y - p.y) >= 115);
          const clearJunctions = graph.junctions.every(j => Math.hypot(j.x - p.x, j.y - p.y) >= JUNCTION_RADIUS + 4);
          if (clearCars && (clearJunctions || attempt > 14)) {
            chosen = { edge, dir, s, p };
            break;
          }
        }
        if (!chosen) {
          const edge = longEdges[i % longEdges.length];
          const dir = 1;
          const s = edge.curve.len * 0.5;
          chosen = { edge, dir, s, p: posOf({ edge, dir, s }) };
        }
        cars.push({
          idx: i,
          id: spec.id,
          maxSpeed: spec.speed,
          curSpeed: reducedMotion ? 0 : spec.speed * 0.6,
          edge: chosen.edge,
          dir: chosen.dir,
          s: chosen.s,
          x: chosen.p.x,
          y: chosen.p.y,
          dx: chosen.p.dx,
          dy: chosen.p.dy,
          heading: Math.atan2(chosen.p.dx, chosen.p.dy),
          wheelDist: rand() * 12.6,
          pitch: 0,
          roll: 0,
          plannedNext: null,
          blinker: 0,
          blinkPhase: rand() * Math.PI * 2,
          yielding: false,
          bobPhase: rand() * Math.PI * 2,
          lockedNode: null,
          stuckTime: 0,
          escapeGrace: 0,
          nudge: 0,
          turns: 0,
        });
      }

      if (reducedMotion) settle();
    }

    function settle() {
      for (const c of cars) {
        c.curSpeed = 0;
        c.yielding = false;
        c.heading = Math.atan2(c.dx, c.dy);
        c.pitch = 0;
        c.roll = 0;
        c.blinker = 0;
        c.blinkPhase = 0;
        c.plannedNext = null;
        c.bobPhase = 0;
        c.stuckTime = 0;
        c.escapeGrace = 0;
        c.nudge = 0;
      }
    }

    function pedestrianBlocking(car, peds) {
      if (!peds || !peds.length) return false;
      for (const p of peds) {
        if (!p || p.x == null || p.y == null) continue;
        const rx = p.x - car.x, ry = p.y - car.y;
        const dist = Math.hypot(rx, ry);
        if (dist > PED_AHEAD + 8) continue;
        const ahead = rx * car.dx + ry * car.dy;
        const lateral = Math.abs(rx * (-car.dy) + ry * car.dx);
        if ((ahead > -4 && ahead < PED_AHEAD && lateral < PED_LATERAL) || (dist < PED_NEAR && ahead > -10)) {
          return true;
        }
      }
      return false;
    }

    function carBlocking(car, nx, ny, nextNode) {
      const escaping = car.escapeGrace > 0;
      for (const o of cars) {
        if (o === car) continue;
        const rx = o.x - car.x, ry = o.y - car.y;
        const dist = Math.hypot(rx, ry);
        const nextDist = Math.hypot(o.x - nx, o.y - ny);
        const ahead = rx * car.dx + ry * car.dy;
        const lateral = Math.abs(rx * (-car.dy) + ry * car.dx);

        // During escape grace (just reversed / tapped), only stop for a car directly in front of our new bumper
        if (escaping) {
          if (ahead > 2 && ahead < CAR_CLEARANCE + 4 && lateral < 15 && nextDist < dist - 0.05) return true;
          continue;
        }

        // 1. Hard minimum separation if moving closer to another car
        if (nextDist < CAR_CLEARANCE && nextDist < dist - 0.05) return true;

        // 2. Following car ahead on same or crossing path (narrower lateral envelope for oncoming passing)
        const dirDot = car.dx * o.dx + car.dy * o.dy;
        const latLimit = dirDot < -0.55 ? 14 : 20;
        if (ahead > 0 && ahead < FOLLOW_GAP && lateral < latLimit) return true;

        // 3. Single-car junction reservation (never mutually yield to a car that is itself yielding outside the lock!)
        if (nextNode && nextNode.edges.length >= 2) {
          const myD = Math.hypot(nextNode.x - nx, nextNode.y - ny);
          if (myD < JUNCTION_RADIUS) {
            if (o.lockedNode === nextNode) return true;
            const otherD = Math.hypot(nextNode.x - o.x, nextNode.y - o.y);
            if (!o.yielding && otherD < JUNCTION_RADIUS + 4 &&
                (otherD < myD - 2 || (Math.abs(otherD - myD) <= 2 && o.idx < car.idx))) {
              return true;
            }
          }
        }
      }
      return false;
    }

    function tapAt(wx, wy, pad = 26, reducedMotion = false) {
      if (!cars.length) return null;
      let best = null, bestD = pad;
      for (const c of cars) {
        const d = Math.hypot(c.x - wx, c.y - wy);
        if (d <= bestD) {
          bestD = d;
          best = c;
        }
      }
      if (!best) return null;
      reverseCar(best, false);
      best.nudge = reducedMotion ? 0 : 0.45;
      if (reducedMotion) {
        best.curSpeed = 0;
        best.heading = Math.atan2(best.dx, best.dy);
      }
      return { idx: best.idx, id: best.id, x: best.x, y: best.y, dx: best.dx, dy: best.dy, turns: best.turns };
    }

    function updateKinematics(c, prevSpeed, prevHeading, stepDt) {
      const targetHeading = Math.atan2(c.dx, c.dy);
      const diff = wrapAngle(targetHeading - c.heading);
      const maxTurn = TURN_RATE * stepDt;
      c.heading = wrapAngle(c.heading + Math.max(-maxTurn, Math.min(maxTurn, diff)));
      const accel = (c.curSpeed - prevSpeed) / stepDt;
      const turnRate = wrapAngle(c.heading - prevHeading) / stepDt;
      const targetPitch = Math.max(-0.026, Math.min(0.026, -accel * 0.00016));
      const targetRoll = Math.max(-0.024, Math.min(0.024, turnRate * 0.006));
      const damp = Math.min(1, stepDt * 10);
      c.pitch += (targetPitch - c.pitch) * damp;
      c.roll += (targetRoll - c.roll) * damp;
    }

    function edgeStartTangent(opt) {
      const p0 = posOf({ edge: opt.edge, dir: opt.dir, s: Math.min(14, opt.edge.curve.len * 0.35) });
      return { dx: p0.dx, dy: p0.dy };
    }

    function advance(dt, night = isNight, pedestrians = null) {
      if (!graph || !cars.length || !(dt > 0)) return;
      isNight = Boolean(night);
      const stepDt = Math.min(0.05, dt);

      // Update timers and junction ownership locks first
      for (const c of cars) {
        if (c.escapeGrace > 0) c.escapeGrace = Math.max(0, c.escapeGrace - stepDt);
        if (c.nudge > 0) c.nudge = Math.max(0, c.nudge - stepDt);
        if (c.lockedNode) {
          const d = Math.hypot(c.lockedNode.x - c.x, c.lockedNode.y - c.y);
          if (d > JUNCTION_RADIUS + 6) c.lockedNode = null;
        }
      }

      for (const c of cars) {
        const prevSpeed = c.curSpeed;
        const prevHeading = c.heading;
        c.blinkPhase = (c.blinkPhase + stepDt * 7.8) % (Math.PI * 2);

        const destNode = targetNode(c);
        const distToDest = c.edge.curve.len - c.s;
        if (distToDest <= BLINK_DIST && destNode.edges.length >= 2) {
          if (!c.plannedNext || c.plannedNext.node !== destNode) {
            const opt = pickNextEdge(c, destNode);
            c.plannedNext = opt ? { node: destNode, opt } : null;
          }
          if (c.plannedNext && c.plannedNext.opt) {
            const nt = edgeStartTangent(c.plannedNext.opt);
            const dot = c.dx * nt.dx + c.dy * nt.dy;
            const cross = c.dx * nt.dy - c.dy * nt.dx;
            c.blinker = dot < 0.88 ? (cross >= 0 ? 1 : -1) : 0;
          } else {
            c.blinker = 0;
          }
        } else if (distToDest > BLINK_DIST + 12) {
          c.plannedNext = null;
          c.blinker = 0;
        }

        const targetSpd = c.maxSpeed * (isNight ? 0.85 : 1.0);
        const pedBlocked = pedestrianBlocking(c, pedestrians);

        // Preview step to check junction & car clearance
        const probeMove = Math.max(4, Math.min(c.edge.curve.len - c.s, Math.max(c.curSpeed, targetSpd * 0.5) * stepDt));
        const probePos = posOf(c, c.s + probeMove);
        const trafficBlocked = carBlocking(c, probePos.x, probePos.y, destNode);

        if (pedBlocked) {
          c.yielding = true;
          c.curSpeed = Math.max(0, c.curSpeed - 180 * stepDt);
          updateKinematics(c, prevSpeed, prevHeading, stepDt);
          continue;
        }

        if (trafficBlocked) {
          c.yielding = true;
          c.curSpeed = Math.max(0, c.curSpeed - 180 * stepDt);
          c.stuckTime += stepDt;
          // Automatic staggered deadlock breaker: untangles any 2/3/4-car jam smoothly without manual intervention
          const breakAfter = 1.6 + (c.idx % 4) * 0.45;
          if (c.stuckTime >= breakAfter) {
            reverseCar(c, true);
          }
          updateKinematics(c, prevSpeed, prevHeading, stepDt);
          continue;
        }

        c.yielding = false;
        c.stuckTime = Math.max(0, c.stuckTime - stepDt * 2.5);
        c.curSpeed = Math.min(targetSpd, c.curSpeed + 85 * stepDt);
        const move = c.curSpeed * stepDt;
        if (move <= 1e-4) {
          updateKinematics(c, prevSpeed, prevHeading, stepDt);
          continue;
        }

        // Claim junction lock once entering its reservation circle
        if (c.escapeGrace <= 0 && destNode.edges.length >= 2 && distToDest - move < JUNCTION_RADIUS) {
          if (!cars.some(o => o !== c && o.lockedNode === destNode)) {
            c.lockedNode = destNode;
          } else {
            c.yielding = true;
            c.curSpeed = 0;
            c.stuckTime += stepDt;
            const breakAfter = 1.6 + (c.idx % 4) * 0.45;
            if (c.stuckTime >= breakAfter) reverseCar(c, true);
            updateKinematics(c, prevSpeed, prevHeading, stepDt);
            continue;
          }
        }

        let nextS = c.s + move;
        c.wheelDist += move;
        if (nextS >= c.edge.curve.len) {
          const overshoot = nextS - c.edge.curve.len;
          const planned = c.plannedNext && c.plannedNext.node === destNode ? c.plannedNext.opt : null;
          const validPlanned = planned && destNode.edges.some(o => o.edge === planned.edge && o.dir === planned.dir);
          const nextChoice = validPlanned ? planned : pickNextEdge(c, destNode);
          c.plannedNext = null;
          c.blinker = 0;
          if (!nextChoice) {
            c.s = Math.max(0, c.edge.curve.len - 2);
            c.curSpeed = 0;
            c.yielding = true;
            c.stuckTime += stepDt;
            if (c.stuckTime >= 1.2) reverseCar(c, false);
          } else {
            c.edge = nextChoice.edge;
            c.dir = nextChoice.dir;
            c.s = Math.min(c.edge.curve.len * 0.5, overshoot);
          }
        } else {
          c.s = nextS;
        }

        const p = posOf(c);
        c.x = p.x;
        c.y = p.y;
        c.dx = p.dx;
        c.dy = p.dy;
        c.bobPhase = (c.bobPhase + stepDt * 18) % (Math.PI * 2);
        updateKinematics(c, prevSpeed, prevHeading, stepDt);
      }
    }

    function poses() {
      return cars.map(c => {
        const { view, flip } = viewForAngle(c.heading);
        const nudgeHop = c.nudge > 0 ? Math.sin((c.nudge / 0.45) * Math.PI) * 3.2 : 0;
        return {
          idx: c.idx,
          id: c.id,
          edgeId: c.edge.id,
          x: c.x,
          y: c.y,
          dx: c.dx,
          dy: c.dy,
          heading: c.heading,
          view,
          flip,
          wheelFrame: Math.floor(c.wheelDist / 4.2) % 3,
          pitch: Math.round(c.pitch * 1000) / 1000,
          roll: Math.round(c.roll * 1000) / 1000,
          blinker: c.blinker,
          blinkOn: c.blinker !== 0 && Math.sin(c.blinkPhase) > 0,
          speed: c.curSpeed,
          moving: c.curSpeed > 1.5,
          yielding: c.yielding,
          stuckTime: Math.round(c.stuckTime * 100) / 100,
          nudge: c.nudge > 0 ? Math.round((c.nudge / 0.45) * 100) / 100 : 0,
          turns: c.turns || 0,
          bob: (c.curSpeed > 1.5 ? Math.sin(c.bobPhase) * 0.28 : 0) - nudgeHop,
        };
      });
    }

    function onRoad(x, y, maxErr = 4) {
      if (!graph) return false;
      for (const e of graph.edges) {
        const pts = e.curve.pts;
        for (let i = 1; i < pts.length; i++) {
          const ax = pts[i - 1][0], ay = pts[i - 1][1];
          const bx = pts[i][0], by = pts[i][1];
          const vx = bx - ax, vy = by - ay;
          const len2 = vx * vx + vy * vy || 1e-9;
          const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len2));
          if (Math.hypot(x - (ax + vx * t), y - (ay + vy * t)) <= maxErr) return true;
        }
      }
      return false;
    }

    return { setRoads, advance, settle, poses, onRoad, tapAt };
  }

  return { create, targetCount, buildGraph, RESIDENTIAL_IDS, allResidentialBuilt, DRIVING_IDS, CAR_CLEARANCE, JUNCTION_RADIUS };
})();
