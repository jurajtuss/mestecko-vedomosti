"use strict";

/**
 * Mestečko vedomostí · Vložené SVG diagramy do otázok (0 MiB bitmapovej RAM).
 * Pravidlo: NIKDY neprezrádzať správnu odpoveď v diagrame — kresliť iba zadané údaje
 * a neznámu hodnotu označiť znakom ? / ?° / ? cm / r = ?.
 */
const MestoDiagramy = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const COL = Object.freeze({
    ink: "#17493e",
    inkSoft: "#5b706b",
    gold: "#d49f2a",
    goldSoft: "#fae7b0",
    terra: "#c96747",
    terraSoft: "#f6d4c8",
    blue: "#2c6a9e",
    blueSoft: "#cde3f5",
    emeraldSoft: "#cfe8dc",
    cream: "#fffdf6",
    creamDark: "#efe4c8",
    line: "#8ea19c",
  });
  const FONT = "system-ui, -apple-system, sans-serif";

  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    if (text !== null && text !== undefined) node.textContent = String(text);
    return node;
  }

  function txt(x, y, text, attrs = {}) {
    return el("text", {
      x, y,
      "font-family": FONT,
      "font-size": 12,
      "font-weight": 700,
      fill: COL.ink,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      ...attrs,
    }, text);
  }

  function makeSvg() {
    return el("svg", {
      viewBox: "0 0 320 112",
      width: 320,
      height: 112,
      role: "img",
      "aria-hidden": "true",
    });
  }

  function parseDecimal(s) {
    return Number(String(s).replace("−", "-").replace(",", "."));
  }

  function fmtNum(n) {
    return String(n).replace("-", "−");
  }

  function drawShape(svg, glyph, cx, cy, r = 13) {
    if (glyph === "▲" || glyph === "△" || glyph === "t") {
      const filled = glyph !== "△";
      const pts = `${cx},${cy - r} ${cx + r * 1.02},${cy + r * 0.85} ${cx - r * 1.02},${cy + r * 0.85}`;
      svg.append(el("polygon", {
        points: pts,
        fill: filled ? COL.terra : COL.cream,
        stroke: COL.terra,
        "stroke-width": filled ? 1.5 : 2.2,
        "stroke-linejoin": "round",
      }));
    } else if (glyph === "■" || glyph === "□" || glyph === "s") {
      const filled = glyph !== "□";
      const s = r * 1.65;
      svg.append(el("rect", {
        x: cx - s / 2, y: cy - s / 2, width: s, height: s, rx: 3,
        fill: filled ? COL.ink : COL.cream,
        stroke: COL.ink,
        "stroke-width": filled ? 1.2 : 2.2,
      }));
    } else if (glyph === "◆") {
      const pts = `${cx},${cy - r} ${cx + r * 0.92},${cy} ${cx},${cy + r} ${cx - r * 0.92},${cy}`;
      svg.append(el("polygon", {
        points: pts,
        fill: COL.blue,
        stroke: COL.blue,
        "stroke-width": 1.2,
        "stroke-linejoin": "round",
      }));
    } else if (glyph === "★") {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const ang = (-Math.PI / 2) + i * (Math.PI / 5);
        const rad = i % 2 === 0 ? r * 1.08 : r * 0.46;
        pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`);
      }
      svg.append(el("polygon", {
        points: pts.join(" "),
        fill: COL.gold,
        stroke: "#9a6c0f",
        "stroke-width": 1.1,
        "stroke-linejoin": "round",
      }));
    } else {
      const filled = glyph !== "○";
      svg.append(el("circle", {
        cx, cy, r: r * 0.88,
        fill: filled ? COL.gold : COL.cream,
        stroke: "#a77715",
        "stroke-width": filled ? 1.3 : 2.2,
      }));
    }
  }

  function drawAnalogClock(svg, cx, cy, r, hour, minute, { shadeFromTop = false, caption = "" } = {}) {
    svg.append(el("circle", { cx, cy, r, fill: COL.cream, stroke: COL.ink, "stroke-width": 2.4 }));
    if (shadeFromTop && minute > 0) {
      const frac = Math.min(1, minute / 60);
      if (frac >= 0.999) {
        svg.append(el("circle", { cx, cy, r: r - 3, fill: COL.goldSoft }));
      } else {
        const ang = -Math.PI / 2 + frac * Math.PI * 2;
        const ex = cx + Math.cos(ang) * (r - 2.5);
        const ey = cy + Math.sin(ang) * (r - 2.5);
        const large = frac > 0.5 ? 1 : 0;
        const d = `M ${cx} ${cy} L ${cx} ${cy - r + 2.5} A ${r - 2.5} ${r - 2.5} 0 ${large} 1 ${ex.toFixed(2)} ${ey.toFixed(2)} Z`;
        svg.append(el("path", { d, fill: COL.goldSoft, opacity: 0.92 }));
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 6;
      const major = i % 3 === 0;
      const r1 = r - (major ? 6.5 : 4.2);
      svg.append(el("line", {
        x1: (cx + Math.cos(a) * r1).toFixed(2),
        y1: (cy + Math.sin(a) * r1).toFixed(2),
        x2: (cx + Math.cos(a) * (r - 1.2)).toFixed(2),
        y2: (cy + Math.sin(a) * (r - 1.2)).toFixed(2),
        stroke: COL.ink,
        "stroke-width": major ? 2 : 1.1,
        "stroke-linecap": "round",
      }));
    }
    if (!shadeFromTop) {
      const ha = -Math.PI / 2 + (((hour % 12) + minute / 60) * Math.PI) / 6;
      const ma = -Math.PI / 2 + (minute * Math.PI) / 30;
      svg.append(el("line", {
        x1: cx, y1: cy,
        x2: (cx + Math.cos(ha) * r * 0.5).toFixed(2),
        y2: (cy + Math.sin(ha) * r * 0.5).toFixed(2),
        stroke: COL.ink, "stroke-width": 3.2, "stroke-linecap": "round",
      }));
      svg.append(el("line", {
        x1: cx, y1: cy,
        x2: (cx + Math.cos(ma) * r * 0.74).toFixed(2),
        y2: (cy + Math.sin(ma) * r * 0.74).toFixed(2),
        stroke: COL.terra, "stroke-width": 2.2, "stroke-linecap": "round",
      }));
    } else {
      const ma = -Math.PI / 2 + (minute * Math.PI) / 30;
      svg.append(el("line", {
        x1: cx, y1: cy, x2: cx, y2: cy - r * 0.72,
        stroke: COL.inkSoft, "stroke-width": 1.6, "stroke-dasharray": "3 2",
      }));
      svg.append(el("line", {
        x1: cx, y1: cy,
        x2: (cx + Math.cos(ma) * r * 0.74).toFixed(2),
        y2: (cy + Math.sin(ma) * r * 0.74).toFixed(2),
        stroke: COL.terra, "stroke-width": 2.4, "stroke-linecap": "round",
      }));
    }
    svg.append(el("circle", { cx, cy, r: 2.8, fill: COL.ink }));
    if (caption) svg.append(txt(cx, cy + r + 13, caption, { "font-size": 12.5 }));
  }

  function pipCoords(count, x, y, w, h) {
    const lx = x + w * 0.27, mx = x + w * 0.5, rx = x + w * 0.73;
    const ty = y + h * 0.25, my = y + h * 0.5, by = y + h * 0.75;
    const table = {
      1: [[mx, my]],
      2: [[lx, ty], [rx, by]],
      3: [[lx, ty], [mx, my], [rx, by]],
      4: [[lx, ty], [rx, ty], [lx, by], [rx, by]],
      5: [[lx, ty], [rx, ty], [mx, my], [lx, by], [rx, by]],
      6: [[lx, ty], [rx, ty], [lx, my], [rx, my], [lx, by], [rx, by]],
      7: [[lx, ty], [rx, ty], [lx, my], [mx, my], [rx, my], [lx, by], [rx, by]],
    };
    return table[count] || [];
  }

  function drawAngleArc(svg, vx, vy, p1, p2, radius, color) {
    const a1 = Math.atan2(p1[1] - vy, p1[0] - vx);
    const a2 = Math.atan2(p2[1] - vy, p2[0] - vx);
    let diff = a2 - a1;
    while (diff <= -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    const sweep = diff >= 0 ? 1 : 0;
    const sx = vx + Math.cos(a1) * radius, sy = vy + Math.sin(a1) * radius;
    const ex = vx + Math.cos(a2) * radius, ey = vy + Math.sin(a2) * radius;
    svg.append(el("path", {
      d: `M ${vx} ${vy} L ${sx.toFixed(1)} ${sy.toFixed(1)} A ${radius} ${radius} 0 0 ${sweep} ${ex.toFixed(1)} ${ey.toFixed(1)} Z`,
      fill: color, opacity: 0.45,
    }));
    svg.append(el("path", {
      d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${radius} ${radius} 0 0 ${sweep} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
      fill: "none", stroke: COL.ink, "stroke-width": 1.4, opacity: 0.75,
    }));
  }

  function match(id, promptText, subject) {
    const s = String(id || "");
    const p = String(promptText || "");
    let m;

    // 1. Number line (pred / za)
    if ((m = /^mat-1-a-(pred|za)-(\d+)$/.exec(s))) {
      return { kind: "number-line", dir: m[1], n: Number(m[2]) };
    }
    // 2. Shape count (troj)
    if ((m = /^mat-1-a-troj-([ost]+)$/.exec(s))) {
      return { kind: "shape-count", seq: m[1] };
    }
    // 3. Shape position (poz)
    if ((m = /^mat-1-a-poz-([os]+)$/.exec(s))) {
      return { kind: "shape-pos", seq: m[1] };
    }
    // 4. Domino tile (domino)
    if ((m = /^mat-1-a-domino-(o+)-(o+)$/.exec(s))) {
      return { kind: "domino", left: m[1].length, right: m[2].length };
    }
    // 4b. Grade 2 place value (tens & ones, zero spoiler)
    if (s.startsWith("mat-2-desiatky-") && (m = /\b(\d{2})\b/.exec(s))) {
      const n = Number(m[1]);
      if (n >= 10 && n <= 99) return { kind: "place-tens", n };
    }
    // 4c. Grade 2 adding multiples of ten (base-10 rods, zero spoiler)
    if (s.startsWith("mat-2-scitanie-desiatok-") && (m = /(\d+)\s*\+\s*(\d+)/.exec(s))) {
      const a = Number(m[1]), b = Number(m[2]);
      if (a >= 10 && b >= 10 && a % 10 === 0 && b % 10 === 0 && a + b <= 100) {
        return { kind: "add-tens", a, b };
      }
    }
    // 5. Clock hours + minutes (minuty)
    if ((m = /^mat-3-a-minuty-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "hour-min", h: Number(m[1]), m: Number(m[2]) };
    }
    // 6. Dual analog clocks (cesta)
    if ((m = /^mat-4-a-cesta-(\d+)-(\d+)-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "dual-clock", h1: Number(m[1]), m1: Number(m[2]), h2: Number(m[3]), m2: Number(m[4]) };
    }
    // 7. Rectangle perimeter (obdlznik / mat-5-obvod)
    if ((m = /^mat-4-a-obdlznik-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "rect-perim", a: Number(m[1]), b: Number(m[2]), unit: "cm" };
    }
    if (s.startsWith("mat-5-obvod-") && (m = /(\d+)\s*(cm|m)\s+a\s+(\d+)\s*(cm|m)/i.exec(s))) {
      return { kind: "rect-perim", a: Number(m[1]), b: Number(m[3]), unit: m[2] };
    }
    // 8. Rectangle area (mat-6-obsah)
    if (s.startsWith("mat-6-obsah-") && (m = /(\d+)\s*(cm|m)\s+a\s+(\d+)\s*(cm|m)/i.exec(s))) {
      return { kind: "rect-area", a: Number(m[1]), b: Number(m[3]), unit: m[2] };
    }
    // 9. SSS Triangle perimeter (trojuholnik)
    if ((m = /^mat-4-a-trojuholnik-(\d+)-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "tri-perim", a: Number(m[1]), b: Number(m[2]), c: Number(m[3]) };
    }
    // 10. Triangle interior angles (uhol)
    if ((m = /^mat-6-a-uhol-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "tri-angles", a: Number(m[1]), b: Number(m[2]) };
    }
    // 11. Fraction addition bar (mat-5-zlomky)
    if ((m = /^mat-5-zlomky-(\d+)\/(\d+)\s*\+\s*(\d+)\/(\d+)/.exec(s))) {
      const a = Number(m[1]), d1 = Number(m[2]), b = Number(m[3]), d2 = Number(m[4]);
      if (d1 === d2 && d1 >= 2 && d1 <= 16 && a + b <= d1) {
        return { kind: "frac-add", a, b, d: d1 };
      }
    }
    // 12. Fraction of whole (mat-6-cast)
    if (s.startsWith("mat-6-cast-") && (m = /(\d+)\/(\d+)\s+z\s+(\d+)/.exec(s))) {
      const k = Number(m[1]), d = Number(m[2]), n = Number(m[3]);
      if (d >= 2 && d <= 12 && k >= 1 && k < d) {
        return { kind: "frac-of", k, d, n };
      }
    }
    // 13. Percentage / Discount bar
    if (/^mat-[67]-percenta-/.test(s) && (m = /(\d+)\s*%\s+z\s+(\d+)/.exec(s))) {
      const pct = Number(m[1]), n = Number(m[2]);
      if (pct > 0 && pct < 100) return { kind: "pct-bar", pct, n };
    }
    if (s.startsWith("mat-9-zlava-") && (m = /(\d+)\s*€.*?(\d+)\s*%/.exec(s))) {
      const price = Number(m[1]), disc = Number(m[2]);
      if (disc > 0 && disc < 100) return { kind: "discount", price, disc };
    }
    // 14. Ratio bar model (pomer)
    if ((m = /^mat-7-a-pomer-(\d+)-(\d+)-(\d+)$/.exec(s))) {
      const a = Number(m[1]), b = Number(m[2]), c = Number(m[3]);
      if (a >= 1 && b >= 1 && a <= 8 && b <= 8) return { kind: "ratio", a, b, c };
    }
    // 15. 3D Cuboid volume (kvader)
    if ((m = /^mat-7-a-kvader-(\d+)-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "cuboid", a: Number(m[1]), b: Number(m[2]), c: Number(m[3]) };
    }
    // 16. Triangle area with altitude (trojobsah)
    if ((m = /^mat-8-a-trojobsah-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "tri-area", b: Number(m[1]), h: Number(m[2]) };
    }
    // 17. Trapezium area (lichobeznik)
    if ((m = /^mat-8-a-lichobeznik-(\d+)-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "trapezium", a: Number(m[1]), b: Number(m[2]), h: Number(m[3]) };
    }
    // 18. Quadrilateral 4th angle (stvrty)
    if ((m = /^mat-8-a-stvrty-(\d+)-(\d+)-(\d+)$/.exec(s))) {
      return { kind: "quad-angles", a: Number(m[1]), b: Number(m[2]), c: Number(m[3]) };
    }
    // 19. Circle diameter & radius (polomer)
    if ((m = /^mat-8-a-polomer-(\d+)$/.exec(s))) {
      return { kind: "circle-d", d: Number(m[1]) };
    }
    // 20. Right triangle Pythagoras (mat-9-prepona)
    if (s.startsWith("mat-9-prepona-") && (m = /(\d+)\s*cm\s+a\s+(\d+)\s*cm/i.exec(s))) {
      return { kind: "pythagoras", p: Number(m[1]), q: Number(m[2]) };
    }
    // 21. Thermometer temperature change (science subjects, exactly 2 distinct readings)
    if (subject === "fyzika" || subject === "prirodoveda" || subject === "chemia") {
      const temps = [...p.matchAll(/([+−-]?\d+(?:[.,]\d+)?)\s*°C/g)].map(x => parseDecimal(x[1]));
      const allNumbersInTempList = p.match(/\d+\s*,\s*\d+\s*(?:,|a|and|und|и|和|と|और)\s*\d+\s*°C/i);
      if (!allNumbersInTempList && temps.length === 2 && temps[0] !== temps[1] &&
          temps.every(v => Number.isFinite(v) && v >= -50 && v <= 120)) {
        return { kind: "thermometer", t1: temps[0], t2: temps[1] };
      }
    }
    // 22. Logic shape pattern strip
    if (subject === "logika") {
      const seqMatch = /((?:[●▲■★◆○△□]\s*){3,10})/.exec(p);
      if (seqMatch) {
        const glyphs = [...seqMatch[1].matchAll(/[●▲■★◆○△□]/g)].map(x => x[0]);
        if (glyphs.length >= 3 && glyphs.length <= 10) {
          const tail = p.slice(seqMatch.index + seqMatch[0].length, seqMatch.index + seqMatch[0].length + 6);
          const hasMissing = /(?:…|\.\.\.|\?)/.test(tail);
          return { kind: "logic-seq", glyphs, hasMissing };
        }
      }
    }
    return null;
  }

  function renderSpec(svg, spec) {
    switch (spec.kind) {
      case "number-line": {
        const { dir, n } = spec;
        const target = dir === "pred" ? n - 1 : n + 1;
        const start = Math.max(0, Math.min(n - 2, target - 1));
        const count = 5;
        const x0 = 42, x1 = 278, y = 68;
        svg.append(el("line", { x1: x0 - 16, y1: y, x2: x1 + 16, y2: y, stroke: COL.ink, "stroke-width": 2.4, "stroke-linecap": "round" }));
        svg.append(el("polygon", { points: `${x1 + 22},${y} ${x1 + 12},${y - 5} ${x1 + 12},${y + 5}`, fill: COL.ink }));
        let nx = 0, tx = 0;
        for (let i = 0; i < count; i++) {
          const val = start + i;
          const x = x0 + (i * (x1 - x0)) / (count - 1);
          svg.append(el("line", { x1: x, y1: y - 7, x2: x, y2: y + 7, stroke: COL.ink, "stroke-width": 2 }));
          if (val === n) {
            nx = x;
            svg.append(el("circle", { cx: x, cy: y, r: 12, fill: COL.ink }));
            svg.append(txt(x, y, val, { fill: "#fffdf6", "font-size": 12.5 }));
          } else if (val === target) {
            tx = x;
            svg.append(el("circle", { cx: x, cy: y, r: 13, fill: COL.goldSoft, stroke: COL.gold, "stroke-width": 2.2 }));
            svg.append(txt(x, y, "?", { fill: "#6e4b00", "font-size": 14 }));
          } else {
            svg.append(txt(x, y + 23, val, { "font-size": 12.5, fill: COL.inkSoft }));
          }
        }
        if (nx && tx) {
          const mx = (nx + tx) / 2;
          svg.append(el("path", {
            d: `M ${nx} ${y - 16} Q ${mx} ${y - 46} ${tx} ${y - 19}`,
            fill: "none", stroke: COL.terra, "stroke-width": 2.4, "stroke-linecap": "round",
          }));
          const ang = Math.atan2((y - 19) - (y - 46), tx - mx);
          const ax1 = tx - Math.cos(ang - 0.55) * 7, ay1 = (y - 19) - Math.sin(ang - 0.55) * 7;
          const ax2 = tx - Math.cos(ang + 0.55) * 7, ay2 = (y - 19) - Math.sin(ang + 0.55) * 7;
          svg.append(el("polyline", { points: `${ax1.toFixed(1)},${ay1.toFixed(1)} ${tx},${y - 19} ${ax2.toFixed(1)},${ay2.toFixed(1)}`, fill: "none", stroke: COL.terra, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
        }
        return;
      }
      case "shape-count":
      case "shape-pos": {
        const seq = [...spec.seq];
        const len = seq.length;
        const leftPad = spec.kind === "shape-pos" ? 44 : 24;
        const rightPad = 24;
        const avail = 320 - leftPad - rightPad;
        const step = len > 1 ? avail / (len - 1) : 0;
        const r = Math.min(13, Math.max(7.5, step * 0.38));
        if (spec.kind === "shape-pos") {
          svg.append(txt(19, 56, "1 →", { "font-size": 12.5, fill: COL.terra }));
        }
        seq.forEach((g, i) => {
          const cx = len === 1 ? 160 : leftPad + i * step;
          drawShape(svg, g, cx, 56, r);
        });
        return;
      }
      case "domino": {
        const x = 64, y = 18, w = 192, h = 76;
        svg.append(el("rect", { x, y, width: w, height: h, rx: 12, fill: COL.cream, stroke: COL.ink, "stroke-width": 2.6 }));
        svg.append(el("line", { x1: 160, y1: y + 8, x2: 160, y2: y + h - 8, stroke: COL.gold, "stroke-width": 2.4, "stroke-linecap": "round" }));
        for (const [px, py] of pipCoords(spec.left, x + 6, y + 2, w / 2 - 12, h - 4)) {
          svg.append(el("circle", { cx: px, cy: py, r: 6.2, fill: COL.ink }));
        }
        for (const [px, py] of pipCoords(spec.right, x + w / 2 + 6, y + 2, w / 2 - 12, h - 4)) {
          svg.append(el("circle", { cx: px, cy: py, r: 6.2, fill: COL.terra }));
        }
        return;
      }
      case "hour-min": {
        const count = Math.min(4, Math.max(1, spec.h));
        const bx = count === 1 ? [86] : count === 2 ? [62, 114] : [48, 88, 128];
        bx.forEach((cx) => {
          svg.append(el("circle", { cx, cy: 52, r: 22, fill: COL.goldSoft, stroke: COL.gold, "stroke-width": 2.2 }));
          svg.append(txt(cx, 52, "1 h", { "font-size": 11.5, fill: "#5c3f00" }));
        });
        svg.append(txt(166, 52, "+", { "font-size": 22, fill: COL.ink }));
        drawAnalogClock(svg, 232, 46, 36, 0, spec.m, { shadeFromTop: true, caption: `${spec.m} min` });
        return;
      }
      case "dual-clock": {
        const pad = n => String(n).padStart(2, "0");
        drawAnalogClock(svg, 86, 46, 36, spec.h1, spec.m1, { caption: `${pad(spec.h1)}:${pad(spec.m1)}` });
        svg.append(el("line", { x1: 138, y1: 46, x2: 178, y2: 46, stroke: COL.gold, "stroke-width": 3, "stroke-linecap": "round" }));
        svg.append(el("polygon", { points: "184,46 173,39 173,53", fill: COL.gold }));
        drawAnalogClock(svg, 234, 46, 36, spec.h2, spec.m2, { caption: `${pad(spec.h2)}:${pad(spec.m2)}` });
        return;
      }
      case "rect-perim":
      case "rect-area": {
        const ratio = Math.max(0.45, Math.min(2.2, spec.a / Math.max(1, spec.b)));
        let w = 148, h = w / ratio;
        if (h > 64) { h = 64; w = h * ratio; }
        w = Math.max(76, w); h = Math.max(46, h);
        const x = (320 - w) / 2, y = (112 - h) / 2 + 2;
        if (spec.kind === "rect-area") {
          svg.append(el("rect", { x, y, width: w, height: h, fill: COL.emeraldSoft, stroke: COL.ink, "stroke-width": 2.4 }));
          for (let gx = x + 18; gx < x + w - 4; gx += 18) {
            svg.append(el("line", { x1: gx, y1: y, x2: gx, y2: y + h, stroke: COL.ink, "stroke-width": 0.6, opacity: 0.25 }));
          }
          for (let gy = y + 16; gy < y + h - 4; gy += 16) {
            svg.append(el("line", { x1: x, y1: gy, x2: x + w, y2: gy, stroke: COL.ink, "stroke-width": 0.6, opacity: 0.25 }));
          }
          svg.append(txt(x + w / 2, y + h / 2, `? ${spec.unit}²`, { "font-size": 13, fill: COL.ink }));
        } else {
          svg.append(el("rect", { x, y, width: w, height: h, fill: COL.cream, stroke: COL.ink, "stroke-width": 2.4, "stroke-dasharray": "7 3" }));
          svg.append(el("polyline", { points: `${x},${y + h - 10} ${x + 10},${y + h - 10} ${x + 10},${y + h}`, fill: "none", stroke: COL.gold, "stroke-width": 1.6 }));
        }
        svg.append(txt(x + w / 2, y - 12, `${spec.a} ${spec.unit}`, { "font-size": 12.5 }));
        svg.append(txt(x + w + 28, y + h / 2, `${spec.b} ${spec.unit}`, { "font-size": 12.5 }));
        return;
      }
      case "tri-perim": {
        const { a, b, c } = spec;
        // Law of cosines with base c along bottom
        const xc = (c * c + a * a - b * b) / (2 * c);
        const ycSq = Math.max(0.01, a * a - xc * xc);
        const yc = Math.sqrt(ycSq);
        const minX = Math.min(0, c, xc), maxX = Math.max(0, c, xc);
        const scale = Math.min(168 / Math.max(1, maxX - minX), 66 / Math.max(1, yc));
        const ox = 160 - ((minX + maxX) / 2) * scale;
        const oy = 88;
        const A = [ox, oy], B = [ox + c * scale, oy], C = [ox + xc * scale, oy - yc * scale];
        svg.append(el("polygon", {
          points: `${A[0].toFixed(1)},${A[1].toFixed(1)} ${B[0].toFixed(1)},${B[1].toFixed(1)} ${C[0].toFixed(1)},${C[1].toFixed(1)}`,
          fill: COL.emeraldSoft, stroke: COL.ink, "stroke-width": 2.4, "stroke-linejoin": "round",
        }));
        const labelEdge = (p1, p2, label, outSign) => {
          const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
          const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * outSign, ny = (dx / len) * outSign;
          const anchor = nx < -0.35 ? "end" : nx > 0.35 ? "start" : "middle";
          const dist = anchor === "middle" ? 15 : 10;
          svg.append(txt(mx + nx * dist, my + ny * dist, label, { "font-size": 11.5, "text-anchor": anchor }));
        };
        const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3;
        const outDir = (p1, p2) => {
          const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
          const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
          return (-dy * (mx - cx) + dx * (my - cy)) >= 0 ? 1 : -1;
        };
        labelEdge(A, B, `${c} cm`, outDir(A, B));
        labelEdge(A, C, `${a} cm`, outDir(A, C));
        labelEdge(B, C, `${b} cm`, outDir(B, C));
        return;
      }
      case "tri-angles": {
        const A = [74, 88], B = [246, 88];
        const aRad = (Math.min(82, Math.max(22, spec.a)) * Math.PI) / 180;
        const bRad = (Math.min(82, Math.max(22, spec.b)) * Math.PI) / 180;
        const ta = Math.tan(aRad), tb = Math.tan(bRad);
        const rawX = (tb / (ta + tb)) * (B[0] - A[0]);
        const rawH = Math.min(68, Math.max(38, rawX * ta));
        const C = [Math.max(92, Math.min(228, A[0] + rawX)), A[1] - rawH];
        svg.append(el("polygon", {
          points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0].toFixed(1)},${C[1].toFixed(1)}`,
          fill: COL.cream, stroke: COL.ink, "stroke-width": 2.3, "stroke-linejoin": "round",
        }));
        drawAngleArc(svg, A[0], A[1], B, C, 22, COL.blueSoft);
        drawAngleArc(svg, B[0], B[1], C, A, 22, COL.emeraldSoft);
        drawAngleArc(svg, C[0], C[1], A, B, 20, COL.goldSoft);
        svg.append(txt(A[0] - 20, A[1] - 9, `${spec.a}°`, { "font-size": 12, fill: COL.blue }));
        svg.append(txt(B[0] + 20, B[1] - 9, `${spec.b}°`, { "font-size": 12, fill: COL.ink }));
        svg.append(txt(C[0], C[1] - 11, "?°", { "font-size": 13, fill: "#8c5c00" }));
        return;
      }
      case "frac-add": {
        const { a, b, d } = spec;
        const x = 40, y = 40, w = 240, h = 34;
        const sw = w / d;
        svg.append(el("rect", { x, y, width: w, height: h, rx: 4, fill: COL.cream, stroke: COL.ink, "stroke-width": 2 }));
        for (let i = 0; i < d; i++) {
          const fill = i < a ? COL.ink : i < a + b ? COL.gold : "transparent";
          if (fill !== "transparent") {
            svg.append(el("rect", { x: x + i * sw + 1, y: y + 1, width: Math.max(1, sw - 2), height: h - 2, fill, opacity: i < a ? 0.85 : 0.9 }));
          }
          if (i > 0) svg.append(el("line", { x1: x + i * sw, y1: y, x2: x + i * sw, y2: y + h, stroke: COL.ink, "stroke-width": 1.2 }));
        }
        const ax = x + (a * sw) / 2, bx = x + (a + b / 2) * sw;
        svg.append(el("line", { x1: x, y1: y - 10, x2: x + a * sw, y2: y - 10, stroke: COL.ink, "stroke-width": 2 }));
        svg.append(txt(ax, y - 22, `${a}/${d}`, { "font-size": 12.5, fill: COL.ink }));
        svg.append(el("line", { x1: x + a * sw, y1: y + h + 10, x2: x + (a + b) * sw, y2: y + h + 10, stroke: "#9b6d08", "stroke-width": 2 }));
        svg.append(txt(bx, y + h + 23, `+ ${b}/${d}`, { "font-size": 12.5, fill: "#805800" }));
        return;
      }
      case "frac-of": {
        const { k, d, n } = spec;
        const x = 40, y = 42, w = 240, h = 32;
        const sw = w / d;
        svg.append(el("line", { x1: x, y1: y - 12, x2: x + w, y2: y - 12, stroke: COL.ink, "stroke-width": 2 }));
        svg.append(el("line", { x1: x, y1: y - 16, x2: x, y2: y - 8, stroke: COL.ink, "stroke-width": 2 }));
        svg.append(el("line", { x1: x + w, y1: y - 16, x2: x + w, y2: y - 8, stroke: COL.ink, "stroke-width": 2 }));
        svg.append(txt(160, y - 26, String(n), { "font-size": 13.5 }));
        svg.append(el("rect", { x, y, width: w, height: h, rx: 4, fill: COL.cream, stroke: COL.ink, "stroke-width": 2 }));
        for (let i = 0; i < d; i++) {
          if (i < k) svg.append(el("rect", { x: x + i * sw + 1, y: y + 1, width: Math.max(1, sw - 2), height: h - 2, fill: COL.goldSoft }));
          if (i > 0) svg.append(el("line", { x1: x + i * sw, y1: y, x2: x + i * sw, y2: y + h, stroke: COL.ink, "stroke-width": 1.3 }));
        }
        const kw = k * sw;
        svg.append(el("line", { x1: x, y1: y + h + 10, x2: x + kw, y2: y + h + 10, stroke: COL.gold, "stroke-width": 2.2 }));
        svg.append(txt(x + kw / 2, y + h + 23, `${k}/${d} = ?`, { "font-size": 12.5, fill: "#7a5300" }));
        return;
      }
      case "pct-bar": {
        const { pct, n } = spec;
        const x = 40, y = 42, w = 240, h = 30;
        const pw = (w * pct) / 100;
        svg.append(txt(160, y - 22, `${n}  (100 %)`, { "font-size": 12.5 }));
        svg.append(el("line", { x1: x, y1: y - 9, x2: x + w, y2: y - 9, stroke: COL.inkSoft, "stroke-width": 1.6 }));
        svg.append(el("rect", { x, y, width: w, height: h, rx: 5, fill: COL.cream, stroke: COL.ink, "stroke-width": 2 }));
        svg.append(el("rect", { x: x + 1, y: y + 1, width: Math.max(2, pw - 2), height: h - 2, rx: 4, fill: COL.gold }));
        svg.append(txt(Math.max(x + 28, Math.min(x + w - 28, x + pw / 2)), y + h + 19, `${pct} % = ?`, { "font-size": 12.5, fill: "#7a5300" }));
        return;
      }
      case "discount": {
        const { price, disc } = spec;
        const x = 40, y = 42, w = 240, h = 32;
        const dw = (w * disc) / 100;
        const keepW = w - dw;
        svg.append(txt(160, y - 22, `${price} €  (100 %)`, { "font-size": 12.5 }));
        svg.append(el("line", { x1: x, y1: y - 9, x2: x + w, y2: y - 9, stroke: COL.inkSoft, "stroke-width": 1.6 }));
        svg.append(el("rect", { x, y, width: keepW, height: h, rx: 4, fill: COL.emeraldSoft, stroke: COL.ink, "stroke-width": 2 }));
        svg.append(el("rect", { x: x + keepW, y, width: dw, height: h, rx: 4, fill: COL.terraSoft, stroke: COL.terra, "stroke-width": 2, "stroke-dasharray": "4 2" }));
        svg.append(txt(x + keepW / 2, y + h / 2, "? €", { "font-size": 13.5, fill: COL.ink }));
        svg.append(txt(x + keepW + dw / 2, y + h + 18, `−${disc} %`, { "font-size": 12, fill: COL.terra }));
        return;
      }
      case "ratio": {
        const { a, b, c } = spec;
        const maxParts = Math.max(a, b);
        const pw = Math.min(30, 198 / maxParts);
        const x0 = 42;
        for (let i = 0; i < a; i++) {
          svg.append(el("rect", { x: x0 + i * (pw + 3), y: 24, width: pw, height: 26, rx: 4, fill: COL.blue, stroke: COL.ink, "stroke-width": 1.2 }));
        }
        svg.append(txt(x0 + a * (pw + 3) + 22, 37, `= ${c}`, { "font-size": 13, fill: COL.blue, "text-anchor": "start" }));
        for (let i = 0; i < b; i++) {
          svg.append(el("rect", { x: x0 + i * (pw + 3), y: 62, width: pw, height: 26, rx: 4, fill: COL.cream, stroke: COL.ink, "stroke-width": 1.8 }));
        }
        svg.append(txt(x0 + b * (pw + 3) + 22, 75, "= ?", { "font-size": 13, fill: "#7a5300", "text-anchor": "start" }));
        return;
      }
      case "cuboid": {
        // Isometric cuboid with clean outer labels
        const x = 104, y = 40, w = 86, h = 48, dx = 34, dy = -22;
        svg.append(el("polygon", {
          points: `${x},${y} ${x + dx},${y + dy} ${x + w + dx},${y + dy} ${x + w},${y}`,
          fill: COL.goldSoft, stroke: COL.ink, "stroke-width": 2, "stroke-linejoin": "round",
        }));
        svg.append(el("polygon", {
          points: `${x + w},${y} ${x + w + dx},${y + dy} ${x + w + dx},${y + h + dy} ${x + w},${y + h}`,
          fill: COL.emeraldSoft, stroke: COL.ink, "stroke-width": 2, "stroke-linejoin": "round",
        }));
        svg.append(el("rect", {
          x, y, width: w, height: h,
          fill: COL.cream, stroke: COL.ink, "stroke-width": 2,
        }));
        svg.append(txt(x + w / 2, y + h + 13, `${spec.a} cm`, { "font-size": 12 }));
        svg.append(txt(x + w + dx / 2 + 22, y + h + dy / 2 + 12, `${spec.b} cm`, { "font-size": 12 }));
        svg.append(txt(x + w + dx + 26, y + dy + h / 2, `${spec.c} cm`, { "font-size": 12 }));
        return;
      }
      case "tri-area": {
        const A = [78, 86], B = [242, 86], C = [194, 24];
        svg.append(el("polygon", {
          points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}`,
          fill: COL.emeraldSoft, stroke: COL.ink, "stroke-width": 2.3, "stroke-linejoin": "round",
        }));
        svg.append(el("line", { x1: C[0], y1: C[1], x2: C[0], y2: A[1], stroke: COL.terra, "stroke-width": 2.2, "stroke-dasharray": "5 3" }));
        svg.append(el("polyline", { points: `${C[0] - 9},${A[1]} ${C[0] - 9},${A[1] - 9} ${C[0]},${A[1] - 9}`, fill: "none", stroke: COL.terra, "stroke-width": 1.6 }));
        svg.append(txt((A[0] + B[0]) / 2, A[1] + 14, `${spec.b} cm`, { "font-size": 12.5 }));
        svg.append(txt(C[0] + 24, (C[1] + A[1]) / 2, `${spec.h} cm`, { "font-size": 12, fill: COL.terra }));
        return;
      }
      case "trapezium": {
        const bL = 70, bR = 250, tL = 112, tR = 208, yTop = 28, yBot = 86;
        svg.append(el("polygon", {
          points: `${bL},${yBot} ${bR},${yBot} ${tR},${yTop} ${tL},${yTop}`,
          fill: COL.emeraldSoft, stroke: COL.ink, "stroke-width": 2.3, "stroke-linejoin": "round",
        }));
        svg.append(el("line", { x1: tL, y1: yTop, x2: tL, y2: yBot, stroke: COL.terra, "stroke-width": 2.1, "stroke-dasharray": "5 3" }));
        svg.append(el("polyline", { points: `${tL},${yBot - 9} ${tL + 9},${yBot - 9} ${tL + 9},${yBot}`, fill: "none", stroke: COL.terra, "stroke-width": 1.6 }));
        svg.append(txt(160, yTop - 13, `${spec.a} cm`, { "font-size": 12.5 }));
        svg.append(txt(160, yBot + 14, `${spec.b} cm`, { "font-size": 12.5 }));
        svg.append(txt(tL + 24, (yTop + yBot) / 2, `${spec.h} cm`, { "font-size": 11.5, fill: COL.terra }));
        return;
      }
      case "quad-angles": {
        const P = [[82, 86], [238, 86], [218, 28], [108, 22]];
        svg.append(el("polygon", {
          points: P.map(p => p.join(",")).join(" "),
          fill: COL.cream, stroke: COL.ink, "stroke-width": 2.3, "stroke-linejoin": "round",
        }));
        drawAngleArc(svg, P[0][0], P[0][1], P[1], P[3], 18, COL.blueSoft);
        drawAngleArc(svg, P[1][0], P[1][1], P[2], P[0], 18, COL.emeraldSoft);
        drawAngleArc(svg, P[2][0], P[2][1], P[3], P[1], 18, COL.terraSoft);
        drawAngleArc(svg, P[3][0], P[3][1], P[0], P[2], 18, COL.goldSoft);
        svg.append(txt(P[0][0] - 24, P[0][1] - 4, `${spec.a}°`, { "font-size": 11.5, fill: COL.blue }));
        svg.append(txt(P[1][0] + 24, P[1][1] - 4, `${spec.b}°`, { "font-size": 11.5, fill: COL.ink }));
        svg.append(txt(P[2][0] + 24, P[2][1] + 4, `${spec.c}°`, { "font-size": 11.5, fill: COL.terra }));
        svg.append(txt(P[3][0] - 24, P[3][1] + 4, "?°", { "font-size": 12.5, fill: "#8c5c00" }));
        return;
      }
      case "circle-d": {
        const cx = 160, cy = 58, r = 38;
        svg.append(el("circle", { cx, cy, r, fill: COL.emeraldSoft, stroke: COL.ink, "stroke-width": 2.4 }));
        svg.append(el("line", { x1: cx - r, y1: cy, x2: cx + r, y2: cy, stroke: COL.blue, "stroke-width": 2, "stroke-dasharray": "5 3" }));
        const rx = cx + Math.cos(-0.65) * r, ry = cy + Math.sin(-0.65) * r;
        svg.append(el("line", { x1: cx, y1: cy, x2: rx.toFixed(1), y2: ry.toFixed(1), stroke: COL.gold, "stroke-width": 3, "stroke-linecap": "round" }));
        svg.append(el("circle", { cx, cy, r: 3.2, fill: COL.ink }));
        svg.append(txt(cx, 12, `d = ${spec.d} mm`, { "font-size": 12.5, fill: COL.blue }));
        svg.append(txt(cx + r + 30, cy - 18, "r = ?", { "font-size": 13, fill: "#8c5c00" }));
        return;
      }
      case "pythagoras": {
        const { p, q } = spec;
        const scale = Math.min(130 / Math.max(p, q), 64 / Math.min(p, q));
        const w = Math.max(66, Math.min(144, Math.max(p, q) * scale * 0.9));
        const h = Math.max(46, Math.min(68, Math.min(p, q) * scale * 0.9));
        const A = [88, 88], B = [88 + w, 88], C = [88, 88 - h];
        svg.append(el("polygon", {
          points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}`,
          fill: COL.cream, stroke: COL.ink, "stroke-width": 2.3, "stroke-linejoin": "round",
        }));
        svg.append(el("line", { x1: B[0], y1: B[1], x2: C[0], y2: C[1], stroke: COL.gold, "stroke-width": 3.4, "stroke-linecap": "round" }));
        svg.append(el("polyline", { points: `${A[0]},${A[1] - 10} ${A[0] + 10},${A[1] - 10} ${A[0] + 10},${A[1]}`, fill: "none", stroke: COL.ink, "stroke-width": 1.6 }));
        svg.append(txt(A[0] - 26, (A[1] + C[1]) / 2, `${Math.min(p, q)} cm`, { "font-size": 12 }));
        svg.append(txt((A[0] + B[0]) / 2, A[1] + 14, `${Math.max(p, q)} cm`, { "font-size": 12 }));
        svg.append(txt((B[0] + C[0]) / 2 + 24, (B[1] + C[1]) / 2 - 8, "? cm", { "font-size": 13, fill: "#8c5c00" }));
        return;
      }
      case "thermometer": {
        const { t1, t2 } = spec;
        const lo = Math.min(t1, t2, 0) - 5;
        const hi = Math.max(t1, t2, 0) + 5;
        const x0 = 42, x1 = 278, y = 60;
        const mapX = v => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
        svg.append(el("rect", { x: x0, y: y - 7, width: x1 - x0, height: 14, rx: 7, fill: COL.creamDark, stroke: COL.ink, "stroke-width": 1.8 }));
        const z = mapX(0);
        svg.append(el("line", { x1: z, y1: y - 13, x2: z, y2: y + 13, stroke: COL.blue, "stroke-width": 2 }));
        svg.append(txt(z, y + 25, "0 °C", { "font-size": 11, fill: COL.blue }));
        const xA = mapX(t1), xB = mapX(t2);
        const rising = t2 > t1;
        const arrowCol = rising ? COL.terra : COL.blue;
        svg.append(el("line", { x1: xA, y1: y - 24, x2: xB, y2: y - 24, stroke: arrowCol, "stroke-width": 2.6, "stroke-linecap": "round" }));
        const dir = rising ? 1 : -1;
        svg.append(el("polygon", { points: `${xB + dir * 3},${y - 24} ${xB - dir * 6},${y - 29} ${xB - dir * 6},${y - 19}`, fill: arrowCol }));
        svg.append(el("circle", { cx: xA, cy: y, r: 7, fill: t1 < 0 ? COL.blue : COL.terra, stroke: "#fffdf6", "stroke-width": 1.5 }));
        svg.append(el("circle", { cx: xB, cy: y, r: 7, fill: t2 < 0 ? COL.blue : COL.terra, stroke: "#fffdf6", "stroke-width": 1.5 }));
        const sep = Math.abs(xB - xA) < 42;
        svg.append(txt(xA - (sep ? (xA < xB ? 16 : -16) : 0), y - 40, `${fmtNum(t1)} °C`, { "font-size": 12 }));
        svg.append(txt(xB + (sep ? (xB > xA ? 16 : -16) : 0), y - 40, `${fmtNum(t2)} °C`, { "font-size": 12, fill: arrowCol }));
        return;
      }
      case "logic-seq": {
        const glyphs = spec.glyphs;
        const total = glyphs.length + (spec.hasMissing ? 1 : 0);
        const avail = 280;
        const step = Math.min(36, avail / Math.max(1, total));
        const r = Math.min(12.5, Math.max(8, step * 0.36));
        const startX = 160 - ((total - 1) * step) / 2;
        glyphs.forEach((g, i) => {
          const cx = startX + i * step;
          svg.append(el("rect", { x: cx - step * 0.43, y: 36, width: step * 0.86, height: 40, rx: 8, fill: COL.cream, stroke: "rgba(23,73,62,.2)", "stroke-width": 1.2 }));
          drawShape(svg, g, cx, 56, r);
        });
        if (spec.hasMissing) {
          const cx = startX + glyphs.length * step;
          svg.append(el("rect", { x: cx - step * 0.43, y: 36, width: step * 0.86, height: 40, rx: 8, fill: COL.goldSoft, stroke: COL.gold, "stroke-width": 2, "stroke-dasharray": "4 2" }));
          svg.append(txt(cx, 56, "?", { "font-size": 15, fill: "#7a5300" }));
        }
        return;
      }
      case "place-tens": {
        const n = spec.n;
        const x1 = 26, x2 = 294, w = x2 - x1, y = 38;
        const xn = x1 + (n / 100) * w;
        svg.append(el("rect", { x: x1, y: y - 5, width: w, height: 10, rx: 5, fill: COL.cream, stroke: COL.ink, "stroke-width": 1.6 }));
        svg.append(el("rect", { x: x1 + 1, y: y - 4, width: Math.max(4, xn - x1 - 1), height: 8, rx: 4, fill: COL.emeraldSoft }));
        for (let t = 0; t <= 100; t += 10) {
          const tx = x1 + (t / 100) * w;
          const major = t % 20 === 0;
          svg.append(el("line", { x1: tx, y1: y - (major ? 8 : 5), x2: tx, y2: y + (major ? 8 : 5), stroke: COL.ink, "stroke-width": major ? 1.6 : 1.1 }));
          if (major) svg.append(txt(tx, 56, String(t), { "font-size": 10.5, fill: COL.inkSoft }));
        }
        svg.append(el("circle", { cx: xn, cy: y, r: 5.5, fill: COL.gold, stroke: COL.ink, "stroke-width": 1.6 }));
        svg.append(txt(Math.max(x1 + 12, Math.min(x2 - 12, xn)), 17, String(n), { "font-size": 13, fill: "#8c5c00" }));
        // Place-value boxes: tens digit hidden as "?", ones digit shown
        svg.append(txt(96, 88, "10×", { "font-size": 10.5, "text-anchor": "end", fill: COL.inkSoft }));
        svg.append(el("rect", { x: 104, y: 72, width: 52, height: 32, rx: 7, fill: COL.goldSoft, stroke: COL.gold, "stroke-width": 2 }));
        svg.append(txt(130, 88, "?", { "font-size": 15, fill: "#6e4b00" }));
        svg.append(el("rect", { x: 164, y: 72, width: 52, height: 32, rx: 7, fill: COL.cream, stroke: COL.ink, "stroke-width": 1.8 }));
        svg.append(txt(190, 88, String(n % 10), { "font-size": 14, fill: COL.ink }));
        svg.append(txt(224, 88, "1×", { "font-size": 10.5, "text-anchor": "start", fill: COL.inkSoft }));
        return;
      }
      case "add-tens": {
        const ta = spec.a / 10, tb = spec.b / 10;
        const rw = Math.min(13, Math.floor(175 / (ta + tb)));
        const rg = 3, rh = 50, ry = 38;
        const wA = ta * rw + (ta - 1) * rg;
        const wB = tb * rw + (tb - 1) * rg;
        const plusW = 24, eqW = 38;
        const totalW = wA + plusW + wB + eqW;
        const startX = (320 - totalW) / 2;
        const drawRod = (x, fillCol, strokeCol) => {
          svg.append(el("rect", { x, y: ry, width: rw, height: rh, rx: 2, fill: fillCol, stroke: strokeCol, "stroke-width": 1.3 }));
          for (let k = 1; k <= 4; k++) {
            const ly = ry + (k * rh) / 5;
            svg.append(el("line", { x1: x + 1, y1: ly, x2: x + rw - 1, y2: ly, stroke: strokeCol, "stroke-width": 0.7, opacity: 0.45 }));
          }
        };
        for (let i = 0; i < ta; i++) drawRod(startX + i * (rw + rg), COL.goldSoft, "#9e6b00");
        svg.append(el("line", { x1: startX, y1: 28, x2: startX + wA, y2: 28, stroke: "#9e6b00", "stroke-width": 1.6 }));
        svg.append(el("line", { x1: startX, y1: 28, x2: startX, y2: 33, stroke: "#9e6b00", "stroke-width": 1.6 }));
        svg.append(el("line", { x1: startX + wA, y1: 28, x2: startX + wA, y2: 33, stroke: "#9e6b00", "stroke-width": 1.6 }));
        svg.append(txt(startX + wA / 2, 16, String(spec.a), { "font-size": 12.5, fill: "#805800" }));
        svg.append(txt(startX + wA + plusW / 2, ry + rh / 2, "+", { "font-size": 18, fill: COL.ink }));
        const xB = startX + wA + plusW;
        for (let i = 0; i < tb; i++) drawRod(xB + i * (rw + rg), COL.emeraldSoft, COL.ink);
        svg.append(el("line", { x1: xB, y1: 28, x2: xB + wB, y2: 28, stroke: COL.ink, "stroke-width": 1.6 }));
        svg.append(el("line", { x1: xB, y1: 28, x2: xB, y2: 33, stroke: COL.ink, "stroke-width": 1.6 }));
        svg.append(el("line", { x1: xB + wB, y1: 28, x2: xB + wB, y2: 33, stroke: COL.ink, "stroke-width": 1.6 }));
        svg.append(txt(xB + wB / 2, 16, String(spec.b), { "font-size": 12.5, fill: COL.ink }));
        svg.append(txt(xB + wB + eqW / 2 + 2, ry + rh / 2, "= ?", { "font-size": 15, fill: "#7a5300" }));
        return;
      }
      default:
        return;
    }
  }

  function supports(idOtazky, promptText, subject) {
    return match(idOtazky, promptText, subject)?.kind || null;
  }

  function create(idOtazky, promptText, subject) {
    if (typeof document === "undefined") return null;
    const spec = match(idOtazky, promptText, subject);
    if (!spec) return null;
    const fig = document.createElement("figure");
    fig.className = "otazka-diagram";
    fig.dataset.diagram = spec.kind;
    fig.setAttribute("aria-hidden", "true");
    const svg = makeSvg();
    renderSpec(svg, spec);
    fig.append(svg);
    return fig;
  }

  return Object.freeze({ create, supports });
})();
if (typeof globalThis !== "undefined") globalThis.MestoDiagramy = MestoDiagramy;
