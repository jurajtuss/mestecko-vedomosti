"use strict";

/**
 * Mestečko vedomostí · Procedurálny ohňostroj (0 MiB bitmapovej RAM).
 * Používa sa pre víťazný ohňostroj v 3D futbale ("stadium3d") aj pre
 * slávnostný dozvuk nad štadiónom na 2K ostrove po návrate z výhry ("island").
 * Čisto deterministická funkcia času t — bez alokácií na snímku a bez blikania.
 */
const MestoOhnostroj = (() => {
  const STADIUM_DURATION = 4.9;
  const ISLAND_DURATION = 6.0;
  const CLIMB_TIME = 0.36;
  const SPARK_LIFE = 1.75;
  const DRAG_K = 2.2;

  const PALETTES = Object.freeze([
    { primary: "#ffd24a", secondary: "#fff3b0", core: "#fffdf2", rgb: "255,210,74" },   // Gold & Ivory
    { primary: "#ff4e42", secondary: "#ffae52", core: "#fff5d8", rgb: "255,98,74" },   // Coral-Red & Gold
    { primary: "#25e2b5", secondary: "#8ff7df", core: "#f2fffb", rgb: "37,226,181" },  // Turquoise & Mint
    { primary: "#48a6ff", secondary: "#9ed4ff", core: "#fff8dc", rgb: "72,166,255" },  // Royal Sky & Gold
    { primary: "#ff66b2", secondary: "#ffd066", core: "#fff4fa", rgb: "255,102,178" }, // Festive Rose & Amber
  ]);

  // Normalized coordinates (0..1) mapped onto the 3D football pitch canvas.
  const STADIUM_SHELLS = Object.freeze([
    { t0: 0.00, lx: 0.26, ly: 0.58, bx: 0.22, by: 0.28, pal: 0, count: 30, power: 1.00, finale: false },
    { t0: 0.34, lx: 0.74, ly: 0.58, bx: 0.78, by: 0.30, pal: 1, count: 30, power: 1.00, finale: false },
    { t0: 0.72, lx: 0.50, ly: 0.56, bx: 0.50, by: 0.19, pal: 2, count: 34, power: 1.08, finale: false },
    { t0: 1.15, lx: 0.34, ly: 0.60, bx: 0.30, by: 0.36, pal: 3, count: 28, power: 0.96, finale: false },
    { t0: 1.56, lx: 0.66, ly: 0.60, bx: 0.70, by: 0.35, pal: 4, count: 28, power: 0.96, finale: false },
    { t0: 2.02, lx: 0.24, ly: 0.57, bx: 0.26, by: 0.22, pal: 0, count: 30, power: 1.02, finale: false },
    { t0: 2.48, lx: 0.50, ly: 0.56, bx: 0.50, by: 0.24, pal: 1, count: 36, power: 1.22, finale: true, innerPal: 2, innerCount: 18 },
  ]);

  // Offsets in 2K island world units relative to stadium rim anchor (cx, cy).
  const ISLAND_SHELLS = Object.freeze([
    { t0: 0.12, lx: -70, ly: 5, bx: -95, by: -115, pal: 0, count: 28, power: 0.98, finale: false },
    { t0: 0.80, lx: 75, ly: 5, bx: 92, by: -125, pal: 1, count: 28, power: 0.98, finale: false },
    { t0: 1.55, lx: 0, ly: 0, bx: -10, by: -165, pal: 2, count: 32, power: 1.08, finale: false },
    { t0: 2.40, lx: -55, ly: 5, bx: -65, by: -140, pal: 3, count: 26, power: 0.94, finale: false },
    { t0: 3.25, lx: 55, ly: 5, bx: 68, by: -135, pal: 4, count: 26, power: 0.94, finale: false },
    { t0: 4.00, lx: 0, ly: 0, bx: 4, by: -155, pal: 0, count: 32, power: 1.20, finale: true, innerPal: 1, innerCount: 16 },
  ]);

  function hash(a, b) {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function clamp01(v) {
    return v <= 0 ? 0 : v >= 1 ? 1 : v;
  }

  function sparkPos(bx, by, vx, vy, gravity, age) {
    if (age <= 0) return [bx, by];
    const drag = (1 - Math.exp(-DRAG_K * age)) / DRAG_K;
    return [bx + vx * drag, by + vy * drag + 0.5 * gravity * age * age];
  }

  function drawAscent(ctx, lx, ly, bx, by, p, night, baseSize, pal) {
    const curveX = (lx + bx) * 0.5 + (bx - lx) * 0.12;
    const curveY = Math.min(ly, by) - Math.abs(by - ly) * 0.12;
    const pt = (u) => {
      const iu = 1 - u;
      return [
        iu * iu * lx + 2 * iu * u * curveX + u * u * bx,
        iu * iu * ly + 2 * iu * u * curveY + u * u * by,
      ];
    };
    const [hx, hy] = pt(p);
    const tailP = Math.max(0, p - 0.24);
    const [tx, ty] = pt(tailP);

    ctx.save();
    ctx.lineCap = "round";
    if (!night) {
      ctx.strokeStyle = "rgba(46, 26, 8, 0.36)";
      ctx.lineWidth = Math.max(2.2, baseSize * 0.055);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    }
    const grad = ctx.createLinearGradient(tx, ty, hx, hy);
    grad.addColorStop(0, "rgba(255, 224, 130, 0)");
    grad.addColorStop(0.65, pal.secondary);
    grad.addColorStop(1, pal.core);
    ctx.strokeStyle = grad;
    ctx.lineWidth = Math.max(1.8, baseSize * 0.038);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Three tiny trailing beads behind the ascending shell
    for (let i = 1; i <= 3; i++) {
      const bu = p - i * 0.055;
      if (bu <= 0) continue;
      const [sx, sy] = pt(bu);
      ctx.globalAlpha = 0.78 - i * 0.2;
      ctx.fillStyle = i === 1 ? pal.core : pal.primary;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.3, baseSize * (0.024 - i * 0.004)), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.core;
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(2.4, baseSize * 0.036), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRing(ctx, bx, by, age, count, pal, shellIdx, maxSpeed, gravity, night, baseSize, seedOffset) {
    const life = SPARK_LIFE;
    if (age < 0 || age >= life) return;
    const norm = age / life;
    const baseAlpha = Math.pow(1 - norm, 1.38);
    const trailDt = Math.min(0.18, 0.075 + norm * 0.105);
    const prevAge = Math.max(0, age - trailDt);
    const strokeW = Math.max(2.0, baseSize * (0.042 - norm * 0.016));
    const backW = strokeW + Math.max(1.5, baseSize * 0.020);

    for (let i = 0; i < count; i++) {
      const hA = hash(shellIdx + seedOffset, i * 3 + 1);
      const hS = hash(shellIdx + seedOffset, i * 3 + 2);
      const hT = hash(shellIdx + seedOffset, i * 3 + 3);
      const angle = (i / count) * Math.PI * 2 + (hA - 0.5) * 0.16;
      const speed = maxSpeed * (0.76 + hS * 0.34);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;

      // Authentic glittering crackle fade-out in final 35% of spark life
      let twinkle = 1;
      if (age > life * 0.62) {
        twinkle = Math.sin(age * 28 + i * 4.3 + hT * 6.28) > 0.1 ? 1.15 : 0.24;
      }
      const alpha = Math.min(1, baseAlpha * twinkle);
      if (alpha <= 0.03) continue;

      const [x1, y1] = sparkPos(bx, by, vx, vy, gravity, prevAge);
      const [x2, y2] = sparkPos(bx, by, vx, vy, gravity, age);

      if (!night) {
        ctx.globalAlpha = alpha * 0.36;
        ctx.strokeStyle = "#16202a";
        ctx.lineWidth = backW;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = i % 3 === 0 ? pal.secondary : pal.primary;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const tipR = Math.max(1.3, strokeW * (norm < 0.35 ? 0.85 : 0.62));
      ctx.fillStyle = norm < 0.45 ? pal.core : pal.secondary;
      ctx.beginPath();
      ctx.arc(x2, y2, tipR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBurst(ctx, bx, by, age, shell, shellIdx, radius, night, baseSize) {
    if (age < 0 || age >= SPARK_LIFE) return;
    const norm = age / SPARK_LIFE;
    const pal = PALETTES[shell.pal % PALETTES.length];
    const maxSpeed = radius * DRAG_K;
    const gravity = radius * 0.42;

    ctx.save();
    ctx.lineCap = "round";

    // Subtle dark-slate contrast puff in daytime so vivid sparks pop on grass & bright sky
    if (!night && age < 0.92) {
      const smokeAlpha = 0.24 * (1 - age / 0.92);
      const sr = radius * (0.48 + age * 0.68);
      const sg = ctx.createRadialGradient(bx, by, sr * 0.08, bx, by, sr);
      sg.addColorStop(0, `rgba(22, 34, 44, ${smokeAlpha.toFixed(3)})`);
      sg.addColorStop(1, "rgba(22, 34, 44, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(bx, by, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Luminous festival glow (stronger and warmer at night)
    const glowR = radius * (0.55 + Math.min(0.65, age * 0.95));
    const glowStrength = (night ? 0.56 : 0.30) * Math.pow(1 - norm, 1.8);
    if (glowStrength > 0.01) {
      if (night) ctx.globalCompositeOperation = "lighter";
      const gg = ctx.createRadialGradient(bx, by, 1, bx, by, glowR);
      gg.addColorStop(0, `rgba(255, 250, 224, ${glowStrength.toFixed(3)})`);
      gg.addColorStop(0.45, `rgba(${pal.rgb}, ${(glowStrength * 0.58).toFixed(3)})`);
      gg.addColorStop(1, `rgba(${pal.rgb}, 0)`);
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(bx, by, glowR, 0, Math.PI * 2);
      ctx.fill();
      if (night) ctx.globalCompositeOperation = "source-over";
    }

    // Crisp initial shock ring
    if (age < 0.24) {
      const rp = age / 0.24;
      ctx.globalAlpha = (1 - rp) * 0.72;
      ctx.strokeStyle = pal.core;
      ctx.lineWidth = Math.max(1.5, baseSize * 0.025 * (1 - rp * 0.5));
      ctx.beginPath();
      ctx.arc(bx, by, radius * (0.12 + rp * 0.44), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer chrysanthemum ring
    drawRing(ctx, bx, by, age, shell.count, pal, shellIdx, maxSpeed, gravity, night, baseSize, 1);

    // Grand Finale inner ring
    if (shell.finale && shell.innerCount) {
      const innerPal = PALETTES[(shell.innerPal ?? (shell.pal + 1)) % PALETTES.length];
      drawRing(ctx, bx, by, age, shell.innerCount, innerPal, shellIdx, maxSpeed * 0.56, gravity * 0.85, night, baseSize * 0.88, 100);
    }

    ctx.restore();
  }

  function draw(ctx, t, opts = {}) {
    if (!ctx || typeof t !== "number" || t < 0) return;
    const mode = opts.mode === "island" ? "island" : "stadium3d";
    const duration = mode === "island" ? ISLAND_DURATION : STADIUM_DURATION;
    if (t >= duration) return;
    const night = Boolean(opts.night);

    if (mode === "island") {
      const cx = opts.cx ?? 2245;
      const cy = opts.cy ?? 900;
      const scale = opts.scale ?? 1.0;
      const sx = (opts.spreadX ?? 165) / 165;
      const sy = (opts.spreadY ?? 165) / 165;
      const baseSize = 72 * scale;
      for (let i = 0; i < ISLAND_SHELLS.length; i++) {
        const sh = ISLAND_SHELLS[i];
        const localT = t - sh.t0;
        if (localT < 0 || localT >= CLIMB_TIME + SPARK_LIFE) continue;
        const lx = cx + sh.lx * sx;
        const ly = cy + sh.ly * sy;
        const bx = cx + sh.bx * sx;
        const by = cy + sh.by * sy;
        if (localT < CLIMB_TIME) {
          drawAscent(ctx, lx, ly, bx, by, clamp01(localT / CLIMB_TIME), night, baseSize, PALETTES[sh.pal]);
        } else {
          drawBurst(ctx, bx, by, localT - CLIMB_TIME, sh, i + 1, 76 * sh.power * scale, night, baseSize);
        }
      }
      return;
    }

    const w = opts.width || 390;
    const h = opts.height || 520;
    const minDim = Math.min(w, h);
    const baseSize = Math.max(52, Math.min(118, minDim * 0.22));
    const baseRadius = Math.max(56, Math.min(128, minDim * 0.245));
    for (let i = 0; i < STADIUM_SHELLS.length; i++) {
      const sh = STADIUM_SHELLS[i];
      const localT = t - sh.t0;
      if (localT < 0 || localT >= CLIMB_TIME + SPARK_LIFE) continue;
      const lx = sh.lx * w;
      const ly = sh.ly * h;
      const bx = sh.bx * w;
      const by = sh.by * h;
      if (localT < CLIMB_TIME) {
        drawAscent(ctx, lx, ly, bx, by, clamp01(localT / CLIMB_TIME), night, baseSize, PALETTES[sh.pal]);
      } else {
        drawBurst(ctx, bx, by, localT - CLIMB_TIME, sh, i + 1, baseRadius * sh.power, night, baseSize);
      }
    }
  }

  return Object.freeze({ STADIUM_DURATION, ISLAND_DURATION, draw });
})();
if (typeof globalThis !== "undefined") globalThis.MestoOhnostroj = MestoOhnostroj;
