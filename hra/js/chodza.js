"use strict";

const MestoChodza = (() => {
  const is2K = Boolean(window.MESTO_DATA?.v2k);
  const W = window.MESTO_DATA.w;
  const H = window.MESTO_DATA.h;
  const cols = is2K ? 906 : 1100;
  const cell = W / cols; // ~3.0 px per cell on 2K (2720x1530) — crisp & 2.25x faster on mobile!
  const rows = Math.ceil(H / cell);
  const origin = is2K ? [1360, 898] : [797, 491];

  function gridCanvas() {
    const c = document.createElement("canvas");
    c.width = cols;
    c.height = rows;
    return c;
  }

  function catmullPoints(pts, steps = 14) {
    const n = pts.length;
    if (n < 3) return pts;
    const out = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(n - 1, i + 2)];
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        out.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    out.push(pts[n - 1]);
    return out;
  }

  const dx = [0, 1, 0, -1, 1, 1, -1, -1];
  const dy = [-1, 0, 1, 0, -1, 1, 1, -1];
  const offsets = dx.map((x, i) => x + dy[i] * cols);
  const idAt = (x, y) => {
    const col = Math.max(0, Math.min(cols - 1, Math.floor(x / cell)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(y / cell)));
    return row * cols + col;
  };
  const point = id => [(id % cols + 0.5) * cell, (Math.floor(id / cols) + 0.5) * cell];

  function nearest(allowed, x, y, radius, canStop) {
    let best = -1, bestD = radius * radius;
    let fallback = -1, fallbackD = bestD;
    const j0 = Math.max(0, Math.floor((y - radius) / cell));
    const j1 = Math.min(rows - 1, Math.floor((y + radius) / cell));
    const i0 = Math.max(0, Math.floor((x - radius) / cell));
    const i1 = Math.min(cols - 1, Math.floor((x + radius) / cell));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const id = j * cols + i;
        if (!allowed[id]) continue;
        const px = (i + 0.5) * cell, py = (j + 0.5) * cell;
        const d = (px - x) ** 2 + (py - y) ** 2;
        if (d > bestD) continue;
        if (canStop && !canStop(px, py)) {
          if (d <= fallbackD) { fallback = id; fallbackD = d; }
          continue;
        }
        best = id; bestD = d;
      }
    }
    // Keep an otherwise reachable destination if the entire lane is behind a roof.
    return best < 0 ? fallback : best;
  }

  function canStep(grid, id, k) {
    const col = id % cols + dx[k], row = Math.floor(id / cols) + dy[k];
    if (col < 0 || col >= cols || row < 0 || row >= rows) return false;
    return grid[id + offsets[k]] && (k < 4 || (grid[id + dx[k]] && grid[id + dy[k] * cols]));
  }

  const queue = new Int32Array(cols * rows);
  function flood(grid, start) {
    const visited = new Uint8Array(grid.length);
    let head = 0, tail = 0;
    queue[tail++] = start;
    visited[start] = 9;
    while (head < tail) {
      const id = queue[head++];
      for (let k = 0; k < 8; k++) {
        const next = id + offsets[k];
        if (canStep(grid, id, k) && !visited[next]) {
          visited[next] = k + 1;
          queue[tail++] = next;
        }
      }
    }
    return visited;
  }

  function clearLine(grid, from, to) {
    let id = from;
    const x = to % cols - from % cols;
    const y = Math.floor(to / cols) - Math.floor(from / cols);
    const ax = Math.abs(x), ay = Math.abs(y);
    const sx = Math.sign(x), sy = Math.sign(y) * cols;
    let ix = 0, iy = 0;
    while (id !== to) {
      const cross = (2 * ix + 1) * ay - (2 * iy + 1) * ax;
      if (!cross && (!grid[id + sx] || !grid[id + sy])) return false;
      if (cross <= 0) { id += sx; ix++; }
      if (cross >= 0) { id += sy; iy++; }
      if (!grid[id]) return false;
    }
    return true;
  }

  function corners(grid, route) {
    const result = [point(route[0])];
    for (let anchor = 0; anchor < route.length - 1;) {
      let next = anchor + 1;
      while (next + 1 < route.length && clearLine(grid, route[anchor], route[next + 1])) next++;
      result.push(point(route[next]));
      anchor = next;
    }
    return result;
  }

  // In 2K, each building has an exact foot baseline (`footY`).
  // A pedestrian standing north of `footY - 6` walks cleanly BEHIND the building's upper overhang!
  function behindRoof(wall, y) {
    if (is2K && Number.isFinite(wall?.footY)) return y < wall.footY - 6;
    return y < wall.y + wall.h * 0.59;
  }

  // First solid rows relative to the 2K shop sprites. A canopy, a lamp
  // post and the upper part of a statue can overhang the lane behind them.
  const baseRows = { ovocny_strom: 51, socha: 44, lampa: 84 };
  function blockShopBase(open, item, hit) {
    const top = item.y + (baseRows[item.id] || 0);
    const minX = Math.max(0, Math.floor((item.x - 3) / cell));
    const maxX = Math.min(cols - 1, Math.ceil((item.x + item.w + 3) / cell));
    const minY = Math.max(0, Math.floor((top - 2) / cell));
    const maxY = Math.min(rows - 1, Math.ceil((item.y + item.h + 2) / cell));
    for (let r = minY; r <= maxY; r++) {
      for (let k = minX; k <= maxX; k++) {
        const id = r * cols + k;
        if (!open[id]) continue;
        const [x, y] = point(id);
        // Cover the full grid cell plus clearance for the shoes. Use the
        // actual silhouette, including the gap between the pair of lamps.
        for (let v = Math.max(top, Math.floor(y) - 2); open[id] && v <= y + 2; v++) {
          for (let u = Math.floor(x) - 3; u <= x + 3; u++) {
            if (hit(item, u, v)) { open[id] = 0; break; }
          }
        }
      }
    }
  }

  /**
   * Builds the walkable grid dynamically from ONLY the currently revealed 2K road segments,
   * permanent Day-1 fountain + house-06 access, roundabout rings avoiding center trees,
   * and excluding building footprints & square fixtures.
   */
  function streets2K(revealedSegments, revealedPlazas, fixtures, obstacle, facades, hit) {
    const c = gridCanvas();
    const g = c.getContext("2d", { willReadFrequently: true });
    g.scale(1 / cell, 1 / cell);
    g.fillStyle = "#fff";
    g.strokeStyle = "#fff";
    g.lineCap = "round";
    g.lineJoin = "round";

    // 1. Permanent Day-1 walkable core: fountain plaza ring, central promenade to beach stairs, and 06 front gate!
    const fnt = window.MESTO_DATA.fountain || { cx: 1360, cy: 826, outerRx: 136, outerRy: 84, basinRx: 84, basinRy: 50 };
    g.beginPath();
    g.ellipse(fnt.cx, fnt.cy, fnt.outerRx - 4, fnt.outerRy - 4, 0, 0, Math.PI * 2);
    g.fill();

    // Central southern promenade to beach staircase
    g.lineWidth = 56;
    g.beginPath();
    g.moveTo(1360, 892);
    g.lineTo(1360, 1138);
    g.stroke();

    // End the path flush with the 06 gate. A rounded cap used to extend
    // 21 px into the yard, behind the parcel mask, even at the door anchor.
    g.save();
    g.lineWidth = 42;
    g.lineCap = "butt";
    g.beginPath();
    g.moveTo(1360, 766);
    g.lineTo(1360, window.MESTO_DATA.objects["06"].footY);
    g.stroke();
    g.restore();

    // 2. Currently revealed organic road segments (strictly from active buildings/sites!)
    for (const seg of revealedSegments || []) {
      const pts = catmullPoints(seg.pts, 14);
      g.lineWidth = Math.max(16, (seg.width || 18) + 6);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.stroke();
    }

    // 3. Currently revealed plazas / roundabouts (e.g. west_roundabout at GAR)
    for (const pl of revealedPlazas || []) {
      g.beginPath();
      g.ellipse(pl.cx, pl.cy, pl.rx, pl.ry, 0, 0, Math.PI * 2);
      g.fill();
    }

    // 4. Cut the solid islands after all incoming roads have been joined.
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.ellipse(fnt.cx, fnt.cy, fnt.basinRx + 6, fnt.basinRy + 6, 0, 0, Math.PI * 2);
    g.fill();

    const fountain = fixtures?.find(it => it.isShop && it.id === "fontana");
    for (const pl of revealedPlazas || []) {
      if (pl.inner_tree) {
        // Carve center tree island so character walks cleanly around the ring, NEVER through the trunk!
        g.beginPath();
        g.ellipse(pl.cx, pl.cy, 24, 15, 0, 0, Math.PI * 2);
        g.fill();
      } else if (pl.id === "std_entry_pad" && fountain) {
        // Leave room for the character's feet on either side of the rim.
        // With the decoration off, the whole paved circle is walkable again.
        g.beginPath();
        g.ellipse(pl.cx, pl.cy, fountain.w / 2 + 6, fountain.h / 2 + 2, 0, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 5. Convert canvas mask to walkable byte grid, excluding fixture bases & solid building ground footprints
    const rgba = g.getImageData(0, 0, cols, rows).data;
    const open = new Uint8Array(cols * rows);
    for (let id = 0; id < open.length; id++) {
      if (rgba[id * 4 + 3] >= 128) open[id] = 1;
    }

    // Both side paths continue along the lower arc of the painted pavement.
    // The original inset ellipse alone pinches shut at the bed and bench.
    const bed = fixtures?.some(it => it.id === "zahon");
    const bench = fixtures?.some(it => it.id === "lavicka");
    if (bed || bench) {
      const rx = fnt.outerRx + 4, ry = fnt.outerRy - 4, cy = fnt.cy + 12;
      for (let r = Math.floor((fnt.cy - 26) / cell); r * cell <= cy + ry; r++) {
        for (let k = Math.floor((fnt.cx - rx) / cell); k * cell <= fnt.cx + rx; k++) {
          const x = (k + .5) * cell - fnt.cx, y = (r + .5) * cell;
          if (x < 0 ? !bench : !bed) continue;
          const gap = x < 0 ? 2 : 6;
          if ((x / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 &&
              (x / (fnt.basinRx + gap)) ** 2 + ((y - fnt.cy) / (fnt.basinRy + gap)) ** 2 >= 1)
            open[r * cols + k] = 1;
        }
      }
    }

    // Fast bbox-scoped footprint check (only tests cells inside active building ground footprints!)
    if (obstacle && facades && facades.size) {
      for (const wall of facades.values()) {
        if (wall.isShop) continue;
        const yMin = Math.max(0, Math.floor(((wall.footY || wall.y + wall.h) - 10) / cell));
        const yMax = Math.min(rows - 1, Math.ceil((wall.y + wall.h) / cell));
        const xMin = Math.max(0, Math.floor(wall.x / cell));
        const xMax = Math.min(cols - 1, Math.ceil((wall.x + wall.w) / cell));
        for (let r = yMin; r <= yMax; r++) {
          for (let k = xMin; k <= xMax; k++) {
            const id = r * cols + k;
            if (!open[id]) continue;
            const [wx, wy] = point(id);
            if (behindRoof(wall, wy)) continue;
            if (obstacle(wx, wy) === wall.id) open[id] = 0;
          }
        }
      }
    }

    for (const obj of fixtures || []) {
      if (obj.isShop) {
        blockShopBase(open, obj, hit);
        continue;
      }
      const cx = obj.x, cy = obj.y - 2, rx = Math.max(4, obj.width * 0.34), ry = Math.max(3, rx * 0.38);
      for (let r = Math.max(0, Math.floor((cy - ry) / cell)); r <= Math.min(rows - 1, Math.floor((cy + ry) / cell)); r++) {
        for (let k = Math.max(0, Math.floor((cx - rx) / cell)); k <= Math.min(cols - 1, Math.floor((cx + rx) / cell)); k++) {
          if ((((k + 0.5) * cell - cx) / rx) ** 2 + (((r + 0.5) * cell - cy) / ry) ** 2 < 1) {
            open[r * cols + k] = 0;
          }
        }
      }
    }

    const start = nearest(open, ...origin, 48);
    return start < 0 ? new Uint8Array(open.length) : flood(open, start);
  }

  // Legacy signature adapter so existing callers never break
  function streets(scene, ground, final, night, fixtures, obstacle, facades, hit = scene?.wallHit) {
    // Older callers supply only the object picker, not the per-layer hit test.
    const contains = hit || ((item, x, y) => {
      const id = obstacle?.(x, y);
      return id != null && (id === item.pickId || id === item.id);
    });
    if (is2K && scene && Array.isArray(scene.revealedSegments)) {
      return streets2K(scene.revealedSegments, scene.revealedPlazas, fixtures, obstacle, facades, contains);
    }
    return streets2K([], [], fixtures, obstacle, facades, contains);
  }

  // Distances & gait rig preserved 100% from V55 Z1, scaled cleanly to 2K (2720x1530 vs 1672x941 = 1.627x)
  const kScale = is2K ? (W / 1672) : 1;
  const depth = 25 / 59;
  const cycle = 175.8173081863607;
  const sector = Math.PI / 8;
  const transition = is2K ? 0.18 : 0.35;
  const scaleAt = y => kScale * 8.2 * Math.max(0.70, Math.min(1.15, 0.68 + (y / kScale) * 0.00065)) / 95;
  const deltaAngle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  function create() {
    let grid = null, path = [], index = 0, target = null, stride = 0;
    let [x, y] = origin;
    let wave = null, phase = 0, heading = 0, entering = 0, stopping = 0, pivot = null;

    function direction() {
      const [a, b] = path[index];
      return Math.atan2(a - x, (b - y) / depth);
    }
    function plantFor(next) {
      const angle = Math.abs(deltaAngle(heading, next));
      if (angle < 0.03) return false;
      const t = ((Math.round(phase) + 8) % 16) / 32;
      const lever = Math.hypot(13.8, Math.abs(0.25 - t) * cycle);
      const limit = (t < 0.125 || t > 0.40625 ? 0.18 : 0.28) * kScale;
      return angle > sector || 2 * Math.sin(angle / 2) * lever * scaleAt(y) > limit;
    }
    function pose() {
      const state = { x, y, stride, target, wave, turning: stopping > 0 || !!pivot, phase, heading };
      let amount = entering ? 1 - entering / transition : stopping ? stopping / transition : target ? 1 : 0;
      if (pivot) {
        const edge = Math.min(pivot.elapsed, transition - pivot.elapsed) / transition;
        amount = 1 - 0.5 * Math.min(1, edge / 0.3);
      }
      if (wave != null) {
        const edge = 0.20, start = target || stopping ? edge : 0, end = target ? 1 - edge : 1;
        if (wave >= start && wave <= end) {
          return { ...state, cell: 657 + Math.round(35 * (wave - start) / (end - start)), facing: 1 };
        }
        amount *= wave < start ? 1 - wave / edge : 1 - (1 - wave) / edge;
      }
      const turn = Math.min(1, amount / 0.49);
      const angle = heading * turn;
      const bearing = Math.round(Math.abs(angle) / sector);
      const facing = angle < 0 ? -1 : 1;
      const base = bearing * 73;
      const frame = (phase + (facing < 0 ? 16 : 0)) % 32;
      const q = Math.round(frame), walkCell = base + q % 32;
      if (amount < 1 || !target) {
        const plant = Math.max(0, Math.min(6, Math.round((1 - amount) * 12)));
        const cellIdx = plant === 6 ? base + 72 : plant === 0 ? walkCell : base + 32 + (Math.round(frame / 4) % 8) * 5 + plant - 1;
        return { ...state, cell: cellIdx, facing };
      }
      const fine = Math.round(4 * Math.abs(heading) / sector);
      const sc = scaleAt(y), sampled = sector * fine * facing / 4;
      const row = fine % 4 === 0 ? base : 693 + (fine - 1 - Math.floor(fine / 4)) * 32;
      const ddx = Math.sin(heading), ddy = Math.cos(heading);
      const ax = ddx - Math.sin(sampled), ay = ddy - Math.cos(sampled);
      let along = 0, side = 0, total = 0;
      for (const leg of [-1, 1]) {
        const t = (q + 8 + (leg > 0 ? 16 : 0)) % 32 / 32;
        if (t >= 0.60) continue;
        const weight = Math.min(1, t / 0.10, (0.60 - t) / 0.10);
        along += weight * ((0.25 - t) * cycle + (t < 0.10 ? -10 : t > 0.415 ? 25 : 0));
        side += weight * leg * 13.8 * facing;
        total += weight;
      }
      const residual = (q - frame) * cycle / 32;
      const offset = sc * (residual * ddx + (along * ax + side * ay) / total);
      const lift = sc * depth * (residual * ddy + (along * ay - side * ax) / total);
      return { ...state, cell: row + q % 32, facing, walking: true, offset, lift };
    }
    function greet(still = false) { wave = still ? 0.5 : 0; }
    function finishWave() { if (wave !== null && !target) stopping = 0; wave = null; }
    function clearStart(to) {
      const vx = to[0] - x, vy = to[1] - y;
      const sx = Math.sign(vx), sy = Math.sign(vy);
      let id = idAt(x, y);
      const end = idAt(...to);
      const stepX = vx ? cell / Math.abs(vx) : Infinity;
      const stepY = vy ? cell / Math.abs(vy) : Infinity;
      let tx = vx ? ((Math.floor(x / cell) + (sx > 0)) * cell - x) / vx : Infinity;
      let ty = vy ? ((Math.floor(y / cell) + (sy > 0)) * cell - y) / vy : Infinity;
      while (id !== end) {
        const crossX = tx <= ty + 1e-10, crossY = ty <= tx + 1e-10;
        if (crossX && crossY && (!grid[id + sx] || !grid[id + sy * cols])) return false;
        if (crossX) { id += sx; tx += stepX; }
        if (crossY) { id += sy * cols; ty += stepY; }
        if (!grid[id]) return false;
      }
      return true;
    }
    function go(tx, ty, radius, canStop) {
      if (!grid || !grid[idAt(x, y)]) return false;
      const end = nearest(grid, tx, ty, radius * kScale, canStop);
      if (end < 0) return false;
      const start = idAt(x, y), via = flood(grid, start), route = [];
      if (!via[end]) return false;
      for (let id = end; id !== start; id -= offsets[via[id] - 1]) route.push(id);
      route.push(start);
      const moving = target && wave === null;
      path = corners(grid, route.reverse());
      index = 0;
      target = point(end);
      if (path.length > 1 && clearStart(path[1])) index++;
      if (Math.hypot(x - target[0], y - target[1]) < 1e-7) { settle(); return true; }
      const next = direction();
      if (!moving) {
        heading = next; phase = 0; entering = transition; stopping = 0; pivot = null;
      } else if (plantFor(next)) {
        pivot = { from: heading, to: next, elapsed: 0 }; entering = 0;
      } else pivot = null;
      return true;
    }
    function setStreets(next, canStop) {
      if (next === grid) return;
      grid = next;
      if (!grid[idAt(x, y)] || (!target && canStop && !canStop(x, y))) {
        let pos = nearest(grid, x, y, 120, canStop);
        if (pos < 0) pos = nearest(grid, ...origin, 60);
        if (pos < 0) { path = []; target = null; return; }
        [x, y] = point(pos);
      }
      if (target && !go(...target, 24, canStop)) { path = []; target = null; }
    }
    function settle() {
      if (target) [x, y] = target;
      path = []; index = 0; target = null; stride = 0;
      entering = stopping = phase = heading = 0; pivot = null;
    }
    function advance(dt) {
      if (wave !== null) {
        wave += dt / 1.45;
        if (wave >= 1) finishWave();
        return;
      }
      if (stopping > 0) { stopping = Math.max(0, stopping - dt); return; }
      if (entering > 0) {
        const elapsed = Math.min(dt, entering);
        entering -= elapsed; dt -= elapsed;
      }
      while (target && dt > 1e-8) {
        if (pivot) {
          const t = Math.min(dt, transition - pivot.elapsed);
          pivot.elapsed += t; dt -= t;
          const u = pivot.elapsed / transition;
          const blend = Math.min(1, Math.max(0, (u - 0.21) / 0.58));
          heading = pivot.from + deltaAngle(pivot.from, pivot.to) * blend * blend * (3 - 2 * blend);
          heading = Math.atan2(Math.sin(heading), Math.cos(heading));
          if (u >= 1 - 1e-8) { heading = pivot.to; pivot = null; }
          continue;
        }
        const [px, py] = path[index], vx = px - x, vy = py - y;
        const length = Math.hypot(vx, vy / depth), baseSpeed = cycle * scaleAt(y);
        let mult = is2K ? 1.9 : 1;
        if (is2K && length > 0) {
          let rem = length;
          for (let i = index; i + 1 < path.length; i++) {
            rem += Math.hypot(path[i + 1][0] - path[i][0], (path[i + 1][1] - path[i][1]) / depth);
          }
          if (rem > 220) mult = 1.9 + 0.35 * Math.min(1, (rem - 220) / 180);
        }
        const speed = baseSpeed * mult;
        const travel = Math.min(length, speed * Math.min(1 / 60, dt)), time = travel / speed;
        if (length > 0) {
          const turn = deltaAngle(heading, direction()), limit = 4 * Math.PI * mult * time;
          heading += Math.max(-limit, Math.min(limit, turn));
          heading = Math.atan2(Math.sin(heading), Math.cos(heading));
          x += travel * vx / length; y += travel * vy / length;
          stride += travel; phase = (phase + 32 * travel / baseSpeed) % 32; dt -= time;
        }
        if (travel >= length) {
          x = px; y = py; index++;
          if (index === path.length) {
            target = null; path = []; index = 0; stride = 0; stopping = transition;
          } else if (plantFor(direction())) {
            pivot = { from: heading, to: direction(), elapsed: 0 };
          }
        }
      }
    }
    function debugPath() { return path.map(p => [Math.round(p[0]), Math.round(p[1])]); }
    return { setStreets, go, advance, settle, greet, finishWave, pose, debugPath };
  }

  function isWalkable(grid, x, y) {
    return Boolean(grid && x >= 0 && x < W && y >= 0 && y < H && grid[idAt(x, y)]);
  }

  function nearestPoint(grid, x, y, radius = 120, canStop) {
    if (!grid) return null;
    const id = nearest(grid, x, y, radius * kScale, canStop);
    return id < 0 ? null : point(id);
  }

  function findPath(grid, sx, sy, tx, ty, radius = 48, canStop) {
    if (!grid || !isWalkable(grid, sx, sy)) return null;
    const end = nearest(grid, tx, ty, radius * kScale, canStop);
    if (end < 0) return null;
    const start = idAt(sx, sy);
    if (start === end) return null;
    const via = flood(grid, start);
    if (!via[end]) return null;
    const route = [];
    for (let id = end; id !== start; id -= offsets[via[id] - 1]) route.push(id);
    route.push(start);
    const pts = corners(grid, route.reverse());
    return pts.length >= 2 ? pts : null;
  }

  function sampleStops(grid, canStop, step = 6) {
    if (!grid) return [];
    const out = [];
    for (let r = 2; r < rows - 2; r += step) {
      for (let k = 2; k < cols - 2; k += step) {
        const id = r * cols + k;
        if (!grid[id]) continue;
        // Prefer interior sidewalk cells (all 4 cardinal neighbors open) so residents stay cleanly off curbs.
        if (!grid[id - 1] || !grid[id + 1] || !grid[id - cols] || !grid[id + cols]) continue;
        const pt = point(id);
        if (canStop && !canStop(pt[0], pt[1])) continue;
        out.push(pt);
      }
    }
    return out;
  }

  return {
    streets, streets2K, create, behindRoof, scaleAt, origin, catmullPoints,
    isWalkable, nearestPoint, findPath, sampleStops, cycle, depth,
  };
})();
