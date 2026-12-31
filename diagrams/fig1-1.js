/*
 * diagrams/fig1-1.js | شكل (١-١) خلية عصبية نموذجية (للحفظ)
 *
 * يُضاف إلى index.html بعد سطر app.js:
 *   <script defer src="diagrams/fig1-1.js"></script>
 *
 * يعتمد على BioApp.registerDiagram (app.js) و CHAPTER1_DATA.hotspots["fig1-1"] (data.js).
 * الرسم كله متجهات تُبنى هنا، بلا صور خارجية. مساحة الرسم 1200 × 900.
 */
(function () {
  "use strict";

  const FIG = "fig1-1";
  const W = 1200;
  const H = 900;

  // ==================== أدوات هندسية ====================

  // اتجاه الضوء: من الأعلى واليسار
  const LIGHT = [-0.5, -0.86];

  function random(seed) {
    let s = seed;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function r1(v) { return Math.round(v * 10) / 10; }

  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const ch = [16, 8, 0].map(function (sh) {
      return Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
    });
    return "#" + ch.map(function (c) { return c.toString(16).padStart(2, "0"); }).join("");
  }

  // لون من سلم ألوان، t بين 0 و 1
  function ramp(stops, t) {
    const x = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1);
    const i = Math.floor(x);
    return mix(stops[i], stops[i + 1], x - i);
  }

  // منحنى Catmull-Rom يمر بكل النقاط، ثم عينات بمسافات متساوية
  function curve(points, step) {
    const dense = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      for (let j = 0; j < 24; j++) {
        const t = j / 24;
        const at = function (k) {
          return 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
            (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
        };
        dense.push([at(0), at(1)]);
      }
    }
    dense.push(points[points.length - 1].slice(0, 2));
    const lengths = [0];
    for (let i = 1; i < dense.length; i++) {
      lengths.push(lengths[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    }
    const total = lengths[lengths.length - 1];
    const count = Math.max(3, Math.round(total / (step || 9)));
    const out = [];
    let k = 0;
    for (let i = 0; i <= count; i++) {
      const s = (total * i) / count;
      while (k < lengths.length - 2 && lengths[k + 1] < s) k++;
      const f = (s - lengths[k]) / (lengths[k + 1] - lengths[k] || 1);
      out.push([dense[k][0] + (dense[k + 1][0] - dense[k][0]) * f, dense[k][1] + (dense[k + 1][1] - dense[k][1]) * f]);
    }
    out.total = total;
    return out;
  }

  // نقطة عند نسبة من طول المنحنى
  function pointAt(line, t) {
    const x = Math.min(1, Math.max(0, t)) * (line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(x));
    const f = x - i;
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f];
  }

  function normalAt(line, i) {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  }

  // محيط مغلق ناعم بمنحنيات Bézier تربيعية
  function smoothClosed(pts) {
    const mid = function (a, b) { return r1((a[0] + b[0]) / 2) + " " + r1((a[1] + b[1]) / 2); };
    let d = "M" + mid(pts[pts.length - 1], pts[0]);
    pts.forEach(function (p, i) {
      d += "Q" + r1(p[0]) + " " + r1(p[1]) + " " + mid(p, pts[(i + 1) % pts.length]);
    });
    return d + "Z";
  }

  function smoothOpen(pts) {
    let d = "M" + r1(pts[0][0]) + " " + r1(pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      d += "Q" + r1(pts[i][0]) + " " + r1(pts[i][1]) + " " + r1((pts[i][0] + pts[i + 1][0]) / 2) + " " + r1((pts[i][1] + pts[i + 1][1]) / 2);
    }
    const last = pts[pts.length - 1];
    return d + "L" + r1(last[0]) + " " + r1(last[1]);
  }

  // شريط حول منحنى. width(t) نصف العرض، و f نسبة الطبقة: 1 الحافة، وكلما صغرت اقتربت من اللمعة
  function ribbon(line, width, f) {
    const k = f === undefined ? 1 : f;
    const left = [];
    const right = [];
    const n = line.length - 1;
    line.forEach(function (p, i) {
      const w = width(i / n);
      const nrm = normalAt(line, i);
      const cx = p[0] + LIGHT[0] * w * (1 - k) * 0.55;
      const cy = p[1] + LIGHT[1] * w * (1 - k) * 0.55;
      left.push([cx + nrm[0] * w * k, cy + nrm[1] * w * k]);
      right.push([cx - nrm[0] * w * k, cy - nrm[1] * w * k]);
    });
    return smoothClosed(left.concat(right.reverse()));
  }

  function offsetLine(line, distance) {
    return line.map(function (p, i) {
      const n = normalAt(line, i);
      return [p[0] + n[0] * distance, p[1] + n[1] * distance];
    });
  }

  // ==================== هندسة الخلية (نسب شكل صفحة 6) ====================

  const SOMA = [318, 325];

  // [النقاط، نصف العرض عند البداية، نصف العرض عند النهاية]
  // الفرع الأول في كل مجموعة يخرج من الجسم، وما بعده يتفرع منه
  const DENDRITES = [
    // أعلى
    [[[316, 300], [312, 250], [306, 212], [313, 176], [310, 132]], 21, 2.6],
    [[[306, 214], [290, 194], [272, 178], [262, 152]], 7.5, 2],
    [[[312, 184], [326, 164], [331, 146]], 4.5, 1.6],
    // أعلى اليمين، يشير إليه خط التأشير
    [[[338, 300], [364, 254], [390, 228], [406, 200], [414, 158]], 20, 2.8],
    [[[392, 226], [386, 200], [374, 182]], 5.5, 1.7],
    // يمين أعلى
    [[[352, 306], [398, 272], [432, 244], [470, 222], [502, 178]], 20, 2.6],
    [[[434, 243], [448, 220], [452, 190]], 7, 2],
    [[[472, 221], [496, 214], [516, 206]], 4.5, 1.6],
    // أعلى اليسار
    [[[296, 302], [266, 256], [246, 220], [240, 190], [222, 158]], 21, 2.6],
    [[[250, 228], [220, 214], [196, 206], [168, 178]], 8, 2],
    [[[206, 209], [188, 212], [172, 208]], 4.5, 1.6],
    // يسار أعلى
    [[[284, 306], [230, 278], [190, 256], [158, 226], [138, 184]], 20, 2.6],
    [[[184, 252], [148, 250], [116, 244], [92, 220]], 8, 2],
    // يسار
    [[[280, 316], [222, 304], [172, 296], [122, 278], [66, 272]], 18, 2.4],
    [[[160, 292], [130, 302], [104, 304]], 6, 1.8],
    // يسار أسفل
    [[[276, 336], [222, 340], [170, 344], [116, 338], [60, 344]], 19, 2.4],
    [[[168, 344], [134, 358], [96, 374]], 7.5, 2],
    [[[196, 342], [168, 372], [150, 392], [126, 414]], 8, 2],
    // أسفل اليسار
    [[[288, 352], [240, 386], [204, 408], [170, 430], [138, 476]], 20, 2.6],
    [[[210, 404], [196, 440], [180, 484]], 8, 2.1],
    // أسفل
    [[[314, 360], [302, 416], [296, 462], [272, 502], [252, 556]], 21, 2.8],
    [[[297, 456], [318, 494], [342, 536]], 8.5, 2.1],
    [[[280, 490], [288, 520], [290, 546]], 5, 1.7],
    // أسفل اليمين
    [[[338, 354], [368, 404], [386, 444], [402, 486], [398, 552]], 20, 2.6],
    [[[392, 456], [420, 492], [452, 524]], 8, 2.1],
    [[[401, 510], [416, 536], [430, 560]], 4.5, 1.6]
  ].map(function (d, i) {
    const line = curve(d[0], 8);
    const wave = 0.5 + i * 1.7;
    return {
      line: line,
      isRoot: d[1] >= 18,
      width: function (t) {
        const flare = d[1] >= 18 ? 21 * Math.exp(-t * 6.5) : 0;
        const body = d[2] + (d[1] * 0.62 - d[2]) * Math.pow(1 - t, 1.25);
        return (body + flare) * (1 + 0.07 * Math.sin(t * 17 + wave)) * (t > 0.97 ? 0.6 : 1);
      }
    };
  });

  const AXON = curve([
    [350, 334], [400, 342], [446, 335], [493, 316], [549, 281], [600, 253], [655, 240], [712, 252],
    [752, 296], [770, 354], [763, 404], [746, 446], [738, 486], [752, 526], [788, 562], [828, 592]
  ], 6);

  function axonWidth(t) { return 8 + 30 * Math.exp(-t * 14); }

  const TERMINALS = [
    [[[815, 582], [850, 594], [892, 592], [940, 580], [990, 580], [1022, 592], [1040, 616]], 7, 3.6],
    [[[846, 594], [888, 612], [934, 628], [974, 648], [992, 676]], 6, 3.4],
    [[[815, 582], [826, 606], [806, 636], [780, 668], [742, 698], [690, 722], [634, 740], [570, 756], [512, 768], [470, 776]], 7.5, 3.6],
    [[[808, 632], [842, 642], [872, 668], [896, 698], [940, 706]], 6, 3.4],
    [[[780, 668], [796, 698], [792, 740], [806, 770], [838, 788]], 6, 3.4],
    [[[730, 704], [716, 736], [686, 762], [680, 790], [698, 816]], 6, 3.4],
    [[[626, 742], [588, 770], [546, 782], [512, 796], [498, 826]], 5.6, 3.4]
  ].map(function (d) {
    return {
      line: curve(d[0], 7),
      width: function (t) { return d[2] + (d[1] - d[2]) * Math.pow(1 - t, 0.9); }
    };
  });

  // قطع الغمد الدهني على امتداد المحور
  const SHEATH = (function () {
    const from = 0.262;
    const to = 0.868;
    const count = 6;
    const gap = 0.017;
    const size = (to - from - gap * (count - 1)) / count;
    const list = [];
    for (let i = 0; i < count; i++) {
      const a = from + i * (size + gap);
      const line = [];
      for (let j = 0; j <= 18; j++) line.push(pointAt(AXON, a + (size * j) / 18));
      list.push({
        a: a,
        b: a + size,
        line: line,
        width: function (t) {
          const e = Math.abs(2 * t - 1);
          return 27 * Math.sqrt(Math.max(0.12, 1 - Math.pow(e, 7))) * (1 + 0.025 * Math.sin(t * 9 + i));
        }
      });
    }
    return list;
  })();

  function somaPath(f) {
    const k = f === undefined ? 1 : f;
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = 80 + 5 * Math.sin(3 * a + 0.6) + 4 * Math.sin(5 * a + 2) + 2 * Math.sin(9 * a);
      pts.push([
        SOMA[0] + LIGHT[0] * 34 * (1 - k) + Math.cos(a) * r * 1.05 * k,
        SOMA[1] + LIGHT[1] * 34 * (1 - k) + Math.sin(a) * r * 0.96 * k
      ]);
    }
    return smoothClosed(pts);
  }

  const NUCLEUS = { x: 320, y: 322, rx: 51, ry: 46, tilt: -12 };
  const NUCLEOLUS = { x: 333, y: 328, r: 17 };

  function dendritePaths(f) {
    return DENDRITES.map(function (d) { return ribbon(d.line, d.width, f); }).join("");
  }

  function axonPaths(f) {
    return ribbon(AXON, axonWidth, f) + TERMINALS.map(function (t) { return ribbon(t.line, t.width, f); }).join("");
  }

  function sheathPaths(f) {
    return SHEATH.map(function (s) { return ribbon(s.line, s.width, f); }).join("");
  }

  const BULBS = TERMINALS.map(function (t) {
    const n = t.line.length - 1;
    const a = t.line[n - 1];
    const b = t.line[n];
    return { x: b[0], y: b[1], angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI };
  });

  // ==================== التأشيرات ====================
  // label: موضع الاسم. line: خط التأشير من الاسم إلى الجزء. الترتيب والأسماء من data.js

  const MARKS = {
    "التفرعات الشجيرية": { label: [262, 56], line: [[344, 84], [411, 168]] },
    "الغمد الدهني": { label: [738, 100], line: [[676, 126], [628, 232]] },
    "المحور": { label: [1030, 361], bracket: [[842, 232], [902, 232], [902, 490], [842, 490]], line: [[902, 361], [948, 361]] },
    "النوية": { label: [604, 410], line: [[534, 400], [338, 331]] },
    "النواة": { label: [604, 520], line: [[540, 502], [352, 350]] },
    "جسم الخلية": { label: [180, 628], line: [[196, 588], [256, 380]] }
  };

  // ==================== بناء الرسم ====================

  const BLUE = ["#1C2A55", "#2F4684", "#4A69AE", "#6C8FD0", "#93B2E6", "#B9D0F4", "#DCE9FC"];
  const GOLD = ["#5E3A0C", "#96621A", "#C98D2E", "#E8B650", "#F6D27F", "#FCE7B0", "#FFF7E0"];
  const ROSE = ["#6E3040", "#A2545F", "#CC8584", "#E5AEA5", "#F3CDBF", "#FBE4D8", "#FFF8F2"];

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }

  function defs(layers) {
    let g = "";
    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1);
      g += '<linearGradient id="f11-ax' + i + '" gradientUnits="userSpaceOnUse" x1="392" y1="0" x2="500" y2="0">' +
        '<stop offset="0" stop-color="' + ramp(BLUE, t) + '"/><stop offset=".45" stop-color="' + mix(ramp(BLUE, t), ramp(GOLD, t), 0.45) +
        '"/><stop offset="1" stop-color="' + ramp(GOLD, t) + '"/></linearGradient>';
    }
    return "<defs>" + g +
      '<radialGradient id="f11-cyto" gradientUnits="userSpaceOnUse" cx="296" cy="290" r="118">' +
      '<stop offset="0" stop-color="#F4F9FF" stop-opacity=".75"/><stop offset=".45" stop-color="#C3D8F8" stop-opacity=".35"/>' +
      '<stop offset=".8" stop-color="#5E7FC4" stop-opacity=".12"/><stop offset="1" stop-color="#22356E" stop-opacity=".06"/></radialGradient>' +
      '<radialGradient id="f11-nuc" cx=".5" cy=".5" r=".56" fx=".33" fy=".27">' +
      '<stop offset="0" stop-color="#C7A9EC"/><stop offset=".22" stop-color="#9468CB"/><stop offset=".52" stop-color="#5F379B"/>' +
      '<stop offset=".8" stop-color="#381A68"/><stop offset="1" stop-color="#1D0A3E"/></radialGradient>' +
      '<radialGradient id="f11-core" cx=".5" cy=".5" r=".54" fx=".34" fy=".3">' +
      '<stop offset="0" stop-color="#FFD3E4"/><stop offset=".25" stop-color="#E77CAB"/><stop offset=".6" stop-color="#A52B6C"/>' +
      '<stop offset="1" stop-color="#420A2E"/></radialGradient>' +
      '<radialGradient id="f11-bulb" cx=".5" cy=".5" r=".55" fx=".35" fy=".3">' +
      '<stop offset="0" stop-color="#FFF9E6"/><stop offset=".35" stop-color="#F6CF78"/><stop offset=".75" stop-color="#C88928"/>' +
      '<stop offset="1" stop-color="#6A420F"/></radialGradient>' +
      '<radialGradient id="f11-gloss"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="f11-halo"><stop offset=".62" stop-color="#140830" stop-opacity=".45"/><stop offset="1" stop-color="#140830" stop-opacity="0"/></radialGradient>' +
      '<filter id="f11-soft" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="9"/></filter>' +
      '<clipPath id="f11-somaclip"><path d="' + somaPath(0.98) + '"/></clipPath>' +
      '<clipPath id="f11-nucclip"><ellipse cx="0" cy="0" rx="' + (NUCLEUS.rx - 4) + '" ry="' + (NUCLEUS.ry - 4) + '"/></clipPath></defs>';
  }

  // عضيات دقيقة داخل السايتوبلازم
  function organelles() {
    const rnd = random(4211);
    let out = "";
    for (let i = 0; i < 210; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 52 + rnd() * 34;
      const x = SOMA[0] + Math.cos(a) * d * 1.05;
      const y = SOMA[1] + Math.sin(a) * d * 0.96;
      const dark = rnd() > 0.32;
      out += '<ellipse cx="' + r1(x) + '" cy="' + r1(y) + '" rx="' + r1(0.9 + rnd() * 2) + '" ry="' + r1(0.7 + rnd() * 1.1) + '" transform="rotate(' +
        Math.round(rnd() * 180) + " " + r1(x) + " " + r1(y) + ')" fill="' + (dark ? "#24397A" : "#FFFFFF") + '" opacity="' + r1(0.2 + rnd() * 0.3) + '"/>';
    }
    // الشبكة الإندوبلازمية حول النواة
    [62, 68, 74].forEach(function (r, i) {
      [[200, 262], [20, 74], [112, 166]].forEach(function (arc) {
        const pts = [];
        for (let a = arc[0] + i * 4; a <= arc[1] - i * 4; a += 6) {
          const q = (a * Math.PI) / 180;
          const w = r + 1.6 * Math.sin(a * 0.5 + i);
          pts.push([NUCLEUS.x + Math.cos(q) * w * 1.04, NUCLEUS.y + Math.sin(q) * w * 0.95]);
        }
        out += '<path d="' + smoothOpen(pts) + '" fill="none" stroke="#2C4488" stroke-width="1.6" stroke-linecap="round" opacity=".42"/>';
      });
    });
    // المايتوكوندريا
    [[266, 280, -38], [276, 376, 34], [372, 282, 60], [252, 334, 84], [330, 384, 4]].forEach(function (m) {
      out += '<g transform="translate(' + m[0] + " " + m[1] + ") rotate(" + m[2] + ')"><ellipse rx="10" ry="5" fill="#C9705F" stroke="#6E2C2C" stroke-width="1.2"/>' +
        '<path d="M-7 0q1.8-4 3.5 0t3.5 0 3.5 0 3.5 0" fill="none" stroke="#FBD9C8" stroke-width="1.2"/><ellipse cx="-2" cy="-2.6" rx="5" ry="1" fill="#FFFFFF" opacity=".5"/></g>';
    });
    return '<g clip-path="url(#f11-somaclip)">' + out + "</g>";
  }

  function nucleusArt() {
    const rnd = random(977);
    let chromatin = "";
    for (let i = 0; i < 15; i++) {
      let x = (rnd() - 0.5) * 76;
      let y = (rnd() - 0.5) * 66;
      const pts = [[x, y]];
      for (let j = 0; j < 4; j++) {
        x += (rnd() - 0.5) * 24;
        y += (rnd() - 0.5) * 20;
        pts.push([x, y]);
      }
      chromatin += '<path d="' + smoothOpen(pts) + '" fill="none" stroke="' + (i % 3 ? "#1B0A3C" : "#CDB2F0") + '" stroke-width="' + r1(1.4 + rnd() * 1.8) +
        '" stroke-linecap="round" opacity="' + (i % 3 ? 0.45 : 0.3) + '"/>';
    }
    const at = 'transform="translate(' + NUCLEUS.x + " " + NUCLEUS.y + ") rotate(" + NUCLEUS.tilt + ')"';
    const el = function (d, attrs) { return '<ellipse rx="' + (NUCLEUS.rx + d) + '" ry="' + (NUCLEUS.ry + d) + '" ' + attrs + "/>"; };
    return "<g " + at + ">" + el(13, 'fill="url(#f11-halo)"') + el(2, 'fill="#1B0B3A"') + el(0, 'fill="#B79ADF"') + el(-2.6, 'fill="url(#f11-nuc)"') +
      '<g clip-path="url(#f11-nucclip)">' + chromatin + "</g>" +
      // ثقوب الغلاف النووي
      el(-1, 'fill="none" stroke="#1B0B3A" stroke-width="3" stroke-dasharray="2.2 9" opacity=".8"') +
      el(-6, 'fill="none" stroke="#E2D0FA" stroke-width="1" opacity=".35"') +
      '<ellipse cx="-17" cy="-21" rx="22" ry="11" transform="rotate(-24 -17 -21)" fill="url(#f11-gloss)" opacity=".75"/></g>' +
      '<g transform="translate(' + NUCLEOLUS.x + " " + NUCLEOLUS.y + ')"><circle r="' + (NUCLEOLUS.r + 5) + '" fill="#12052B" opacity=".35"/>' +
      '<path d="M-16 -3C-17 -12 -8 -18 1 -17C11 -17 18 -9 17 1C17 11 9 18 -1 17C-10 17 -16 8 -16 -3Z" fill="url(#f11-core)" stroke="#33071F" stroke-width="1.5"/>' +
      '<path d="M-9 5q4 5 9 3M3 -9q6 1 7 6M-3 1q4 -3 7 0" fill="none" stroke="#FFD6E8" stroke-width="1.2" stroke-linecap="round" opacity=".45"/>' +
      '<ellipse cx="-5" cy="-8" rx="6" ry="3.4" transform="rotate(-28 -5 -8)" fill="#FFFFFF" opacity=".7"/></g>';
  }

  function sheathArt(layers) {
    let out = "";
    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1);
      out += '<path d="' + sheathPaths(1 - 0.86 * t) + '" fill="' + ramp(ROSE, t) + '"/>';
    }
    SHEATH.forEach(function (s) {
      const inner = s.line.slice(3, -3);
      // صفائح الغشاء المتراكبة
      [-22, -18.5, 17, 20.5, 23.2].forEach(function (d) {
        out += '<path d="' + smoothOpen(offsetLine(inner, d)) + '" fill="none" stroke="#7C3A48" stroke-width="1" opacity=".38" stroke-linecap="round"/>';
      });
      // ظل المحور داخل الغمد
      out += '<path d="' + smoothOpen(s.line) + '" fill="none" stroke="#C98D2E" stroke-width="11" opacity=".2"/>';
      // لمعة طولية تتبع جهة الضوء
      const shine = s.line.slice(3, -3).map(function (p) { return [p[0] + LIGHT[0] * 13, p[1] + LIGHT[1] * 13]; });
      out += '<path d="' + smoothOpen(shine) + '" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".6"/>' +
        '<path d="' + smoothOpen(shine.slice(1, -3)) + '" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".95"/>';
      // حافتا القطعة عند العقدتين
      [[0, 1], [s.line.length - 1, -1]].forEach(function (e) {
        [0.6, 1.5].forEach(function (k, n) {
          const p = pointAt(s.line, Math.abs(e[0] / (s.line.length - 1) - (k * 0.035)));
          const nrm = normalAt(s.line, e[0]);
          const h = 13 + n * 6;
          const dir = [nrm[1] * e[1], -nrm[0] * e[1]];
          out += '<path d="M' + r1(p[0] + nrm[0] * h) + " " + r1(p[1] + nrm[1] * h) + "Q" + r1(p[0] - dir[0] * 5) + " " + r1(p[1] - dir[1] * 5) + " " +
            r1(p[0] - nrm[0] * h) + " " + r1(p[1] - nrm[1] * h) + '" fill="none" stroke="#6E3040" stroke-width="1.3" opacity=".45"/>';
        });
      });
    });
    return out;
  }

  function artSvg() {
    const LAYERS = 14;
    let cell = "";
    for (let i = 0; i < LAYERS; i++) {
      const t = i / (LAYERS - 1);
      const f = 1 - 0.84 * t;
      const c = ramp(BLUE, Math.pow(t, 0.9));
      cell += '<path d="' + axonPaths(f) + '" fill="url(#f11-ax' + i + ')"/><path d="' + dendritePaths(f) + '" fill="' + c + '"/><path d="' +
        somaPath(1 - 0.34 * t) + '" fill="' + c + '"/>';
    }
    const bulbs = BULBS.map(function (b, i) {
      const rnd = random(31 + i * 17);
      let dots = "";
      for (let j = 0; j < 7; j++) {
        dots += '<circle cx="' + r1((rnd() - 0.3) * 13) + '" cy="' + r1((rnd() - 0.5) * 11) + '" r="1.5" fill="#7A4A10" opacity=".55"/>';
      }
      return '<g transform="translate(' + r1(b.x) + " " + r1(b.y) + ") rotate(" + r1(b.angle) + ')"><path d="M-9 -3.4C-4 -5 -3 -11 5 -11.5C13 -12 17 -6 17 0C17 6 13 12 5 11.5C-3 11 -4 5 -9 3.4Z" ' +
        'fill="url(#f11-bulb)" stroke="#5E3A0C" stroke-width="1.6"/>' + dots + "</g>";
    }).join("");
    return '<svg class="f11-svg" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + defs(LAYERS) +
      '<g transform="translate(9 15)" opacity=".2" filter="url(#f11-soft)" fill="#0B1B2B"><path d="' + somaPath() + '"/><path d="' + dendritePaths() + '"/><path d="' +
      axonPaths() + '"/><path d="' + sheathPaths() + '"/></g>' + cell +
      '<path d="' + somaPath(0.95) + '" fill="url(#f11-cyto)"/>' + organelles() + nucleusArt() + sheathArt(LAYERS) + bulbs + "</svg>";
  }

  // ---------- طبقة الأسماء ومناطق الضغط ----------

  function region(i, name, shapes) {
    return '<g class="f11-hit" data-hotspot="' + i + '" data-part="' + i + '" role="button" tabindex="0" aria-label="' + esc(name) + '">' +
      '<g class="f11-glow">' + shapes + '</g><g class="f11-area">' + shapes + "</g></g>";
  }

  function overlaySvg(labels) {
    const index = function (name) { return labels.findIndex(function (h) { return h.label === name; }); };
    const ell = function (o) {
      return '<ellipse cx="' + o.x + '" cy="' + o.y + '" rx="' + (o.rx || o.r) + '" ry="' + (o.ry || o.r) + '" transform="rotate(' + (o.tilt || 0) + " " + o.x + " " + o.y + ')"/>';
    };
    const parts = [
      ["المحور", '<path d="' + axonPaths() + '"/>' + BULBS.map(function (b) { return '<circle cx="' + r1(b.x) + '" cy="' + r1(b.y) + '" r="13"/>'; }).join("")],
      ["التفرعات الشجيرية", '<path d="' + dendritePaths() + '"/>'],
      ["جسم الخلية", '<path d="' + somaPath() + '"/>'],
      ["الغمد الدهني", '<path d="' + sheathPaths() + '"/>'],
      ["النواة", ell(NUCLEUS)],
      ["النوية", ell(NUCLEOLUS)]
    ].map(function (p) { return region(index(p[0]), p[0], p[1]); }).join("");

    const marks = labels.map(function (h, i) {
      const m = MARKS[h.label];
      if (!m) return "";
      const d = (m.bracket ? "M" + m.bracket.map(function (p) { return p.join(" "); }).join("L") : "") +
        "M" + m.line.map(function (p) { return p.join(" "); }).join("L");
      const tip = m.line[1];
      return '<g class="f11-mark" data-hotspot="' + i + '" data-part="' + i + '"><g class="f11-leader"><path class="f11-line-halo" d="' + d + '"/><path class="f11-line" d="' + d + '"/>' +
        (m.bracket ? "" : '<circle class="f11-tip" cx="' + tip[0] + '" cy="' + tip[1] + '" r="6"/>') + "</g>" +
        '<text class="f11-name dg-label" x="' + m.label[0] + '" y="' + m.label[1] + '" dy=".32em">' + esc(h.label) + "</text>" +
        '<g class="f11-pin" transform="translate(' + m.label[0] + " " + m.label[1] + ')"><circle class="f11-pin-hit" r="50"/><circle class="f11-pin-ring" r="38"/>' +
        '<circle class="f11-pin-dot" r="30"/><text dy=".34em">' + digits(i + 1) + "</text></g>" +
        '<text class="f11-result" x="' + m.label[0] + '" y="' + m.label[1] + '" dy=".32em">' + esc(h.label) + "</text></g>";
    }).join("");
    return '<svg class="f11-svg f11-over" viewBox="0 0 ' + W + " " + H + '" role="group" aria-label="شكل (١-١) خلية عصبية نموذجية">' + parts + marks + "</svg>";
  }

  function digits(v) { return String(v).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  // ---------- دليل الرسم خطوة بخطوة ----------

  const STEPS = [
    ["جسم الخلية والنواة والنوية", "ارسم جسم الخلية، وداخله النواة، وداخل النواة النوية."],
    ["التفرعات الشجيرية", "ارسم التفرعات حول الجسم: تبدأ عريضة وتنتهي رفيعة. امسح خط الجسم عند بداية كل تفرع."],
    ["المحور والغمد الدهني", "مُدّ المحور من الجسم، ثم ارسم قطع الغمد الدهني على جانبيه، واترك فراغاً صغيراً بين القطع."],
    ["التفرعات في نهاية المحور", "ارسم التفرعات التي ينتهي بها المحور، ولكل تفرع انتفاخ صغير في نهايته."],
    ["التأشيرات", "ارسم خطوط التأشير بالمسطرة، ثم اكتب الأسماء الستة كما في الكتاب."]
  ];

  function guideSvg(step, labels) {
    const cls = function (n) { return n === step ? "f11-now" : "f11-was"; };
    const shapes = [[1, somaPath()]];
    if (step >= 2) shapes.push([2, dendritePaths()]);
    if (step >= 3) shapes.push([3, ribbon(AXON, axonWidth)]);
    if (step >= 4) {
      shapes.push([4, TERMINALS.map(function (t) { return ribbon(t.line, t.width); }).join("")]);
    }
    const bulbs = step >= 4 ? BULBS.map(function (b) { return '<circle cx="' + r1(b.x) + '" cy="' + r1(b.y) + '" r="11"/>'; }).join("") : "";
    // الحدود أولاً ثم التعبئة، فتندمج الأجزاء في محيط واحد
    let out = shapes.map(function (s) { return '<path class="' + cls(s[0]) + ' f11-edge" d="' + s[1] + '"/>'; }).join("");
    if (bulbs) out += '<g class="' + cls(4) + ' f11-edge">' + bulbs + "</g>";
    out += '<g class="f11-paper">' + shapes.map(function (s) { return '<path d="' + s[1] + '"/>'; }).join("") + bulbs + "</g>";
    if (step >= 3) {
      out += '<path class="' + cls(3) + ' f11-edge" d="' + sheathPaths() + '"/><path class="f11-paper" d="' + sheathPaths() + '"/>' +
        [-8, 8].map(function (d) { return '<path class="' + cls(3) + ' f11-thin" d="' + smoothOpen(offsetLine(AXON, d).slice(24, -4)) + '"/>'; }).join("");
    }
    out += '<g class="' + cls(1) + ' f11-thin"><ellipse cx="' + NUCLEUS.x + '" cy="' + NUCLEUS.y + '" rx="' + NUCLEUS.rx + '" ry="' + NUCLEUS.ry + '" transform="rotate(' +
      NUCLEUS.tilt + " " + NUCLEUS.x + " " + NUCLEUS.y + ')"/><circle cx="' + NUCLEOLUS.x + '" cy="' + NUCLEOLUS.y + '" r="' + NUCLEOLUS.r + '"/></g>';
    if (step >= 5) {
      out += labels.map(function (h) {
        const m = MARKS[h.label];
        if (!m) return "";
        const d = (m.bracket ? "M" + m.bracket.map(function (p) { return p.join(" "); }).join("L") : "") + "M" + m.line.map(function (p) { return p.join(" "); }).join("L");
        return '<path class="f11-ruler" d="' + d + '"/><text class="f11-write" x="' + m.label[0] + '" y="' + m.label[1] + '" dy=".32em">' + esc(h.label) + "</text>";
      }).join("");
    }
    return '<svg class="f11-svg" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + out + "</svg>";
  }

  // ==================== الإيعاز العصبي المتحرك ====================

  // مواضع التوقف: خروج الإيعاز من الجسم، ثم العقد المكشوفة بين القطع، ثم نهاية المحور
  const STOPS = [0.05, SHEATH[0].a - 0.012].concat(
    SHEATH.slice(0, -1).map(function (s, i) { return (s.b + SHEATH[i + 1].a) / 2; }),
    [SHEATH[SHEATH.length - 1].b + 0.012, 0.985]
  );

  // المسارات التي يدخل منها الإيعاز: كل فرع رئيس من طرفه إلى الجسم
  const INPUTS = DENDRITES.filter(function (d) { return d.isRoot; }).map(function (d) { return d.line.slice().reverse(); });

  // الفرع الثانوي في نهاية المحور يبدأ بعد وصول الإيعاز إلى نقطة تفرعه
  const OUTPUTS = [[0, 0], [1, 0.12], [2, 0], [3, 0.12], [4, 0.2], [5, 0.3], [6, 0.48]].map(function (o) {
    return { line: TERMINALS[o[0]].line, delay: o[1] };
  });

  const PHASES = { input: 1.3, soma: 0.5, axon: 2.7, output: 1.3, rest: 0.8 };
  const CYCLE = PHASES.input + PHASES.soma + PHASES.axon + PHASES.output + PHASES.rest;

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function glowSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,250,170,.95)");
    g.addColorStop(0.42, "rgba(64,214,255,.6)");
    g.addColorStop(0.75, "rgba(20,150,255,.18)");
    g.addColorStop(1, "rgba(20,150,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return c;
  }

  function drawImpulse(ctx, sprite, time) {
    const glow = function (p, r, a) {
      if (a <= 0) return;
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(sprite, p[0] - r, p[1] - r, r * 2, r * 2);
    };
    const comet = function (line, t, tail, size) {
      for (let i = 9; i >= 0; i--) {
        const at = t - (tail * i) / 9;
        if (at >= 0) glow(pointAt(line, at), size * (1 - i * 0.06), i ? 0.42 * (1 - i / 10) : 1);
      }
    };
    ctx.clearRect(0, 0, W, H);
    let t = time;
    if (t < PHASES.input) {
      const k = t / PHASES.input;
      INPUTS.forEach(function (line, i) {
        const own = (k - (i % 3) * 0.08) / 0.84;
        if (own > 0 && own <= 1) comet(line, own, 0.22, 21);
      });
      return;
    }
    t -= PHASES.input;
    if (t < PHASES.soma) {
      const k = t / PHASES.soma;
      glow(SOMA, 90 + 50 * k, Math.sin(Math.PI * k) * 0.9);
      glow(pointAt(AXON, 0.05 * k), 34, k);
      return;
    }
    t -= PHASES.soma;
    if (t < PHASES.axon) {
      const hops = STOPS.length - 1;
      const x = (t / PHASES.axon) * hops;
      const n = Math.min(hops - 1, Math.floor(x));
      const f = x - n;
      const move = Math.min(1, f / 0.62); // قفزة ثم توقف قصير عند العقدة
      const at = STOPS[n] + (STOPS[n + 1] - STOPS[n]) * ease(move);
      comet(AXON, at, 0.05, 27);
      glow(pointAt(AXON, STOPS[n]), 36, 0.75 * (1 - f));
      if (move === 1) glow(pointAt(AXON, STOPS[n + 1]), 30 + 34 * ((f - 0.62) / 0.38), 1 - (f - 0.62) / 0.5);
      return;
    }
    t -= PHASES.axon;
    const k = t / PHASES.output;
    OUTPUTS.forEach(function (o) {
      const own = (k - o.delay) / (1 - o.delay);
      if (own > 0 && own < 1) comet(o.line, own, 0.18, 19);
      const after = (k - 1) * (PHASES.output / PHASES.rest);
      if (after >= 0 && after < 1) glow(o.line[o.line.length - 1], 26 + 20 * after, 1 - after);
    });
  }

  // ==================== التنسيق ====================

  const CSS = `
.f11 { container-type: size; width: 100%; height: 100%; display: grid; place-items: center; }
.f11-art { position: relative; width: 100%; width: min(100cqw, 133.333cqh); aspect-ratio: 4 / 3; }
.f11-art > * { position: absolute; inset: 0; width: 100%; height: 100%; }
.f11-svg { display: block; overflow: visible; }
.f11-pulse { pointer-events: none; }
.f11-svg text { font-family: var(--font); font-size: 41px; font-weight: 600; text-anchor: middle; direction: rtl; fill: var(--text); }
.f11-hit, .f11-mark { cursor: pointer; }
.f11-hit:focus { outline: none; }
.f11-area { fill: transparent; stroke: transparent; stroke-width: 12; pointer-events: all; }
.f11-glow { fill: #22D3F5; stroke: #22D3F5; stroke-width: 11; stroke-linejoin: round; opacity: 0; pointer-events: none; transition: opacity .2s; }
.f11-hit:hover .f11-glow { opacity: .22; }
.f11-hit:focus-visible .f11-glow { opacity: .35; }
.f11-hit.is-selected .f11-glow { opacity: .52; animation: f11-breathe 1.6s ease-in-out infinite alternate; }
@keyframes f11-breathe { from { opacity: .34; } to { opacity: .6; } }
.f11-line-halo { fill: none; stroke: var(--bg); stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
.f11-line { fill: none; stroke: var(--text); stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
.f11-tip { fill: var(--text); stroke: var(--bg); stroke-width: 3; }
.f11-name, .f11-result { paint-order: stroke; stroke: var(--bg); stroke-width: 9px; stroke-linejoin: round; }
.f11-svg .f11-mark.is-selected .f11-name { fill: var(--accent); font-weight: 700; }
.f11-mark.is-selected .f11-line { stroke: var(--accent); stroke-width: 5; }
.f11-mark.is-selected .f11-tip { fill: var(--accent); }
.labels-hidden .f11:not(.is-quiz) .f11-leader { visibility: hidden; }
.f11-pin, .f11-svg .f11-result { display: none; }

.f11.is-quiz .f11-name { display: none; }
.f11.is-quiz .f11-hit { pointer-events: none; }
.f11.is-quiz .f11-pin { display: inline; }
.f11.is-quiz .f11-hit.is-selected .f11-glow { opacity: 0; animation: none; }
.f11.is-quiz .f11-hit.is-current .f11-glow { opacity: .5; }
.f11.is-quiz .f11-mark .f11-line { stroke: var(--text); stroke-width: 3.4; }
.f11.is-quiz .f11-mark .f11-tip { fill: var(--text); }
.f11-pin-hit { fill: transparent; }
.f11-pin-dot { fill: #0F5C54; stroke: #FFFFFF; stroke-width: 3; }
.f11-pin-ring { fill: #22D3F5; opacity: .3; animation: f11-ring 1.5s ease-in-out infinite alternate; }
@keyframes f11-ring { from { opacity: .15; } to { opacity: .5; } }
.f11-svg .f11-pin text { fill: #FFFFFF; font-size: 38px; }
.f11-mark.is-current .f11-pin-dot { fill: #1D6FA5; stroke: #22D3F5; stroke-width: 7; }
.f11.is-quiz .f11-mark.is-done .f11-pin { display: none; }
.f11.is-quiz .f11-mark.is-done .f11-result { display: inline; }
.f11-svg .f11-mark.is-right .f11-result { fill: var(--good); }
.f11-svg .f11-mark.is-wrong .f11-result { fill: var(--bad); }

.f11-guide, .f11-ink { display: none; }
.f11.is-draw .f11-guide, .f11.is-draw .f11-ink { display: block; }
.f11.is-draw .f11-base, .f11.is-draw .f11-pulse, .f11.is-draw .f11-over { display: none; }
.f11-guide { background: #FDFEFD; }
.f11-guide svg { width: 100%; height: 100%; }
.f11-guide.is-off svg { visibility: hidden; }
.f11-now { stroke: #0F7A6E; }
.f11-was { stroke: #9DB0AC; }
.f11-edge { fill: none; stroke-width: 9; stroke-linejoin: round; }
.f11-now.f11-edge { stroke-dasharray: 16 7; }
.f11-paper { fill: #FDFEFD; stroke: none; }
.f11-thin { fill: none; stroke-width: 4; }
.f11-now.f11-thin { stroke-dasharray: 12 6; }
.f11-ruler { fill: none; stroke: #0F7A6E; stroke-width: 3.4; }
.f11-svg .f11-write { fill: #0F7A6E; }
.f11-ink { touch-action: none; cursor: crosshair; }
.f11-ink.is-move { pointer-events: none; }

.f11-panel { padding: 12px 14px 14px; border-block-start: 1px solid var(--border); font-size: 15px; line-height: 1.8; }
.f11-modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.f11-panel .f11-modes button { padding-inline: 4px; font-size: 14px; }
.f11-panel button { min-height: 44px; min-width: 44px; padding: 4px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); color: var(--text); font-size: 15px; line-height: 1.5; }
@media (hover: hover) { .f11-panel button:not(:disabled):not([aria-pressed="true"]):hover { background: var(--mint); } }
.f11-panel button:disabled { opacity: .5; cursor: default; }
.f11-panel button[aria-pressed="true"] { background: var(--primary); border-color: var(--primary); color: var(--on-primary); font-weight: 600; }
.f11-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-block-start: 10px; }
.f11-panel p { margin-block-start: 8px; }
.f11-choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 6px; margin-block-start: 8px; }
.f11-panel button.is-right { background: var(--good-bg); border-color: var(--good); color: var(--good); opacity: 1; }
.f11-panel button.is-wrong { background: var(--bad-bg); border-color: var(--bad); color: var(--bad); opacity: 1; }
.f11-score { margin-inline-start: auto; font-weight: 600; }
.lesson-aside.f11-busy .chips, .lesson-aside.f11-busy .inspector,
.lesson-aside.f11-busy [data-action="labels"] { display: none; }
.is-presenting[data-kind="text"] .f11-panel { display: none; }
.is-presenting[data-kind="diagram"] .diagram.has-f11 .diagram-view { height: max(320px, calc(100dvh - 520px)); }
@media (prefers-reduced-motion: reduce) { .f11 * { animation: none !important; transition: none !important; } }
`;

  function addStyle() {
    if (document.getElementById("f11-style")) return;
    const el = document.createElement("style");
    el.id = "f11-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  // ==================== التركيب داخل الموقع ====================

  let artCache = null; // الرسم ثابت، فيُبنى مرة واحدة

  function mountFigure(mount) {
    addStyle();
    const labels = window.CHAPTER1_DATA.hotspots[FIG].labels;
    if (!artCache) artCache = artSvg();

    mount.innerHTML = '<div class="f11"><div class="f11-art"><div class="f11-base">' + artCache + '</div><canvas class="f11-pulse" width="' + W + '" height="' + H +
      '"></canvas><div class="f11-labels">' + overlaySvg(labels) + '</div><div class="f11-guide"></div><canvas class="f11-ink" width="1600" height="1200"></canvas></div></div>';

    const root = mount.firstElementChild;
    const figure = mount.closest(".diagram");
    const aside = mount.closest(".lesson-aside");
    const old = figure.querySelector(".f11-panel");
    if (old) old.remove();
    const panel = document.createElement("div");
    panel.className = "f11-panel";
    figure.querySelector(".diagram-tools").after(panel);
    figure.classList.add("has-f11");

    const q = function (sel) { return root.querySelector(sel); };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const view = {
      mode: "explore",
      playing: !reduced,
      speed: 1,
      time: 0,
      quiz: null,
      step: 1,
      guide: true,
      tool: "pen",
      strokes: [],
      stroke: null
    };

    // ---------- الإيعاز ----------

    const pulse = q(".f11-pulse").getContext("2d");
    const sprite = glowSprite();
    let last = 0;
    let running = false;

    function frame(now) {
      if (!root.isConnected || !view.playing || view.mode !== "explore") {
        running = false;
        return;
      }
      // لا رسم وهو مخفي، مثل قسم "الشرح" على الهاتف
      if (root.offsetWidth) {
        view.time = (view.time + (Math.min(60, now - last) / 1000) * view.speed) % CYCLE;
        drawImpulse(pulse, sprite, view.time);
      }
      last = now;
      window.requestAnimationFrame(frame);
    }

    function play() {
      if (running) return;
      running = true;
      last = performance.now();
      window.requestAnimationFrame(frame);
    }

    // ---------- الاختبار ----------

    function shuffled(list) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const x = a[i];
        a[i] = a[j];
        a[j] = x;
      }
      return a;
    }

    function startQuiz() {
      view.quiz = { current: 0, answers: labels.map(function () { return null; }), options: shuffled(labels.map(function (h) { return h.label; })), saved: "" };
    }

    function quizScore() {
      return view.quiz.answers.filter(function (a, i) { return a === labels[i].label; }).length;
    }

    function quizDone() { return view.quiz.answers.every(function (a) { return a !== null; }); }

    function answer(name) {
      const z = view.quiz;
      if (z.answers[z.current] !== null) return;
      z.answers[z.current] = name;
      if (quizDone()) saveScore();
      update();
    }

    function nextPin() {
      const z = view.quiz;
      for (let i = 1; i <= labels.length; i++) {
        const n = (z.current + i) % labels.length;
        if (z.answers[n] === null) { z.current = n; return; }
      }
    }

    // تُحفظ أفضل نتيجة في تقدم الطالب، فتظهر في لوحة المدرّسة
    async function saveScore() {
      const api = window.SupabaseService;
      const z = view.quiz;
      if (!api || !api.getCurrentStudent()) return;
      const score = quizScore();
      const loaded = await api.loadProgress();
      let ok = false;
      if (loaded.ok) {
        const all = Object.assign({}, loaded.data.labelQuizScores);
        const best = Math.max(score, (all[FIG] && Number(all[FIG].correct)) || 0);
        all[FIG] = { correct: best, total: labels.length };
        const res = await api.saveProgress({ labelQuizScores: all });
        ok = res.ok || Boolean(res.savedOnDevice);
      }
      z.saved = ok ? "حُفظت نتيجتك." : "لم تُحفظ النتيجة. تحقق من الاتصال ثم أعد الاختبار.";
      if (root.isConnected && view.quiz === z && view.mode === "quiz") update();
    }

    // ---------- الرسم اليدوي ----------

    const canvas = q(".f11-ink");
    const ink = canvas.getContext("2d");

    function drawInk() {
      ink.setTransform(1, 0, 0, 1, 0, 0);
      ink.clearRect(0, 0, canvas.width, canvas.height);
      ink.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      ink.lineCap = "round";
      ink.lineJoin = "round";
      ink.strokeStyle = "#17233F";
      view.strokes.forEach(function (s) {
        ink.globalCompositeOperation = s.erase ? "destination-out" : "source-over";
        ink.lineWidth = s.erase ? 46 : 7;
        ink.beginPath();
        s.points.forEach(function (p, i) { if (i) ink.lineTo(p[0], p[1]); else ink.moveTo(p[0], p[1]); });
        if (s.points.length === 1) ink.lineTo(s.points[0][0] + 0.1, s.points[0][1]);
        ink.stroke();
      });
    }

    function inkPoint(event) {
      const box = canvas.getBoundingClientRect(); // يشمل التكبير
      return [((event.clientX - box.left) / box.width) * W, ((event.clientY - box.top) / box.height) * H];
    }

    canvas.addEventListener("pointerdown", function (event) {
      event.stopPropagation(); // حتى لا يتحرك الرسم مع القلم
      if (view.stroke || event.button > 0) return;
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      view.stroke = { id: event.pointerId, erase: view.tool === "eraser", points: [inkPoint(event)] };
      view.strokes.push(view.stroke);
      drawInk();
      updateInkButtons();
    });
    canvas.addEventListener("pointermove", function (event) {
      if (!view.stroke || view.stroke.id !== event.pointerId) return;
      const events = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
      (events.length ? events : [event]).forEach(function (e) { view.stroke.points.push(inkPoint(e)); });
      drawInk();
    });
    ["pointerup", "pointercancel"].forEach(function (type) {
      canvas.addEventListener(type, function (event) {
        if (view.stroke && view.stroke.id === event.pointerId) view.stroke = null;
      });
    });

    function updateInkButtons() {
      panel.querySelectorAll('[data-f11="undo"], [data-f11="clear"]').forEach(function (b) { b.disabled = !view.strokes.length; });
    }

    // ---------- لوحة التحكم ----------

    function button(action, text, attrs) { return '<button type="button" data-f11="' + action + '" ' + (attrs || "") + ">" + text + "</button>"; }
    function toggle(action, value, text, on) { return button(action, text, 'data-value="' + value + '" aria-pressed="' + on + '"'); }

    function explorePanel() {
      return '<div class="f11-row">' + button("play", view.playing ? "إيقاف الإيعاز" : "تشغيل الإيعاز") +
        '<span role="group" aria-label="سرعة الحركة" class="f11-row" style="margin:0">' +
        [["0.5", "بطيء"], ["1", "عادي"], ["2", "سريع"]].map(function (s) { return toggle("speed", s[0], s[1], view.speed === Number(s[0])); }).join("") + "</span></div>" +
        "<p>سرعة انتقال الإيعازات في جسم الإنسان (٩٠ متر/ ثانية). الحركة هنا مبطأة للتوضيح.</p>";
    }

    function quizPanel() {
      const z = view.quiz;
      const chosen = z.answers[z.current];
      const right = labels[z.current].label;
      const pins = '<div class="f11-row" role="group" aria-label="أرقام التأشيرات">' + labels.map(function (h, i) {
        const a = z.answers[i];
        return button("pin", digits(i + 1), 'data-value="' + i + '" aria-pressed="' + (i === z.current) + '" class="' +
          (a === null || i === z.current ? "" : a === h.label ? "is-right" : "is-wrong") + '" aria-label="التأشيرة رقم ' + digits(i + 1) + '"');
      }).join("") + '<span class="f11-score" role="status">النتيجة: ' + digits(quizScore()) + " من " + digits(labels.length) + "</span></div>";
      const choices = '<div class="f11-choices">' + z.options.map(function (name) {
        const mark = chosen === null ? "" : name === right ? "is-right" : name === chosen ? "is-wrong" : "";
        return button("choose", esc(name), 'data-value="' + esc(name) + '" class="' + mark + '"' + (chosen === null ? "" : " disabled"));
      }).join("") + "</div>";
      let foot = "";
      if (chosen !== null) {
        foot = '<p role="status">' + (chosen === right ? "صحيح: " : "الجواب الصحيح: ") + "<strong>" + esc(right) + "</strong></p>";
      }
      if (quizDone()) {
        foot += "<p><strong>" + (quizScore() === labels.length ? "ممتاز، حفظت التأشيرات كلها." : "راجع التأشيرات الحمراء ثم أعد الاختبار.") + "</strong> " + z.saved + "</p>" +
          '<div class="f11-row">' + button("retry", "إعادة الاختبار") + "</div>";
      } else if (chosen !== null) foot += '<div class="f11-row">' + button("next-pin", "التأشيرة التالية") + "</div>";
      return pins + "<p>ما اسم الجزء رقم " + digits(z.current + 1) + "؟</p>" + choices + foot;
    }

    function drawPanel() {
      const s = STEPS[view.step - 1];
      return '<p role="status"><strong>الخطوة ' + digits(view.step) + " من " + digits(STEPS.length) + ": " + s[0] + "</strong><br>" + s[1] + "</p>" +
        '<div class="f11-row">' + button("step", "السابقة", 'data-value="-1"' + (view.step === 1 ? " disabled" : "")) +
        button("step", "التالية", 'data-value="1"' + (view.step === STEPS.length ? " disabled" : "")) +
        button("guide", view.guide ? "إخفاء الدليل" : "إظهار الدليل") + "</div>" +
        '<div class="f11-row" role="group" aria-label="أدوات الرسم">' + toggle("tool", "pen", "قلم", view.tool === "pen") + toggle("tool", "eraser", "ممحاة", view.tool === "eraser") +
        toggle("tool", "move", "تحريك", view.tool === "move") + button("undo", "تراجع") + button("clear", "مسح الكل") + "</div>" +
        "<p>تتبّع الخط المتقطع بإصبعك أو بالقلم، أو انقله إلى دفترك.</p>";
    }

    function update() {
      const focused = document.activeElement && panel.contains(document.activeElement) ? document.activeElement : null;
      const key = focused && [focused.dataset.f11, focused.dataset.value];

      root.classList.toggle("is-quiz", view.mode === "quiz");
      root.classList.toggle("is-draw", view.mode === "draw");
      if (aside) aside.classList.toggle("f11-busy", view.mode !== "explore");

      panel.innerHTML = '<div class="f11-modes" role="group" aria-label="طريقة استعمال الشكل">' + toggle("mode", "explore", "استكشاف الشكل", view.mode === "explore") +
        toggle("mode", "quiz", "اختبر تأشيراتك", view.mode === "quiz") + toggle("mode", "draw", "وضع التدريب على الرسم", view.mode === "draw") + "</div>" +
        (view.mode === "quiz" ? quizPanel() : view.mode === "draw" ? drawPanel() : explorePanel());

      root.querySelectorAll("[data-part]").forEach(function (el) {
        const i = Number(el.dataset.part);
        const z = view.mode === "quiz" ? view.quiz : null;
        const a = z ? z.answers[i] : null;
        el.classList.toggle("is-current", Boolean(z) && z.current === i);
        el.classList.toggle("is-done", a !== null);
        el.classList.toggle("is-right", a !== null && a === labels[i].label);
        el.classList.toggle("is-wrong", a !== null && a !== labels[i].label);
        if (el.classList.contains("f11-hit")) el.setAttribute("tabindex", z ? "-1" : "0");
      });

      if (view.mode === "draw") {
        q(".f11-guide").innerHTML = guideSvg(view.step, labels);
        q(".f11-guide").classList.toggle("is-off", !view.guide);
        canvas.classList.toggle("is-move", view.tool === "move");
        updateInkButtons();
      }
      if (view.mode === "explore" && view.playing) play();
      else if (view.mode !== "explore") pulse.clearRect(0, 0, W, H);

      if (key) {
        const again = Array.from(panel.querySelectorAll("[data-f11]")).find(function (b) {
          return b.dataset.f11 === key[0] && b.dataset.value === key[1] && !b.disabled;
        });
        (again || panel.querySelector('[data-f11="next-pin"], [data-f11="retry"], [data-f11="step"]:not(:disabled)') || panel.querySelector("button")).focus({ preventScroll: true });
      }
    }

    const actions = {
      mode: function (v) {
        view.mode = v;
        if (v === "quiz") startQuiz();
      },
      play: function () { view.playing = !view.playing; },
      speed: function (v) { view.speed = Number(v); },
      pin: function (v) { view.quiz.current = Number(v); },
      choose: answer,
      "next-pin": nextPin,
      retry: startQuiz,
      step: function (v) { view.step = Math.min(STEPS.length, Math.max(1, view.step + Number(v))); },
      guide: function () { view.guide = !view.guide; },
      tool: function (v) { view.tool = v; },
      undo: function () { view.strokes.pop(); drawInk(); },
      clear: function () { view.strokes = []; drawInk(); }
    };

    panel.addEventListener("click", function (event) {
      const b = event.target.closest("[data-f11]");
      if (!b || b.disabled) return;
      actions[b.dataset.f11](b.dataset.value);
      update();
    });

    // أثناء الاختبار تختار الضغطة رقماً ولا تفتح بطاقة الاسم
    root.addEventListener("click", function (event) {
      if (view.mode !== "quiz") return;
      event.stopPropagation();
      const mark = event.target.closest(".f11-mark");
      if (!mark) return;
      view.quiz.current = Number(mark.dataset.part);
      update();
    });
    root.addEventListener("keydown", function (event) {
      const hit = event.target.closest(".f11-hit");
      if (!hit || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      window.BioApp.selectHotspot(Number(hit.dataset.hotspot));
    });

    update();
  }

  function register() { window.BioApp.registerDiagram(FIG, mountFigure); }

  // يعمل مع defer أو بدونه
  if (window.BioApp) register();
  else document.addEventListener("DOMContentLoaded", register);
})();
