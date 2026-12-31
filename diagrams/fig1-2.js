/*
 * diagrams/fig1-2.js | شكل (١-٢) أنواع الخلايا العصبية (للاطلاع)
 *
 * يُضاف إلى index.html بعد سطر app.js. السطر جاهز في index-line-fig1-2.txt
 *
 * يعتمد على BioApp (app.js) و CHAPTER1_DATA.hotspots["fig1-2"] (data.js).
 * الرسم كله متجهات تُبنى هنا، بلا صور خارجية. مساحة الرسم 1200 × 900.
 */
(function () {
  "use strict";

  const FIG = "fig1-2";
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

  // ==================== هندسة الخلايا الأربع (تخطيط شكل صفحة 7) ====================
  // الترتيب مطابق لأول أربع تسميات في data.js، ومن اليمين إلى اليسار في الرسم

  function taper(from, to, wave) {
    return function (t) {
      return (to + (from - to) * Math.pow(1 - t, 1.2)) * (1 + 0.06 * Math.sin(t * 15 + (wave || 0))) * (t > 0.97 ? 0.6 : 1);
    };
  }

  // فرع يخرج من الجسم: قاعدة عريضة ثم يضيق
  function rooted(from, to, wave) {
    const base = taper(from, to, wave);
    return function (t) { return base(t) + 9 * Math.exp(-t * 7); };
  }

  function branch(points, width) { return { line: curve(points, 6), width: width }; }

  // محيط الجسم. pulls: اتجاهات يمتد نحوها الجسم [زاوية بالدرجات، مقدار]
  function bodyPath(b, f) {
    const k = f === undefined ? 1 : f;
    const pts = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      let r = 1 + 0.025 * Math.sin(3 * a + b.x) + 0.02 * Math.sin(5 * a);
      b.pulls.forEach(function (p) {
        const d = Math.atan2(Math.sin(a - (p[0] * Math.PI) / 180), Math.cos(a - (p[0] * Math.PI) / 180));
        r += p[1] * Math.exp(-(d * d) / 0.1);
      });
      pts.push([
        b.x + LIGHT[0] * b.rx * 0.36 * (1 - k) + Math.cos(a) * b.rx * r * k,
        b.y + LIGHT[1] * b.ry * 0.36 * (1 - k) + Math.sin(a) * b.ry * r * k
      ]);
    }
    return smoothClosed(pts);
  }

  // قطع غمد دهني بين نسبتين من طول الامتداد
  function sheaths(line, from, to, count) {
    const gap = 9 / line.total;
    const size = (to - from - gap * (count - 1)) / count;
    const list = [];
    for (let i = 0; i < count; i++) {
      const a = from + i * (size + gap);
      const part = [];
      for (let j = 0; j <= 16; j++) part.push(pointAt(line, a + (size * j) / 16));
      list.push({
        line: part,
        width: function (t) {
          return 17 * Math.sqrt(Math.max(0.12, 1 - Math.pow(Math.abs(2 * t - 1), 8))) * (1 + 0.03 * Math.sin(t * 8 + i));
        }
      });
    }
    return list;
  }

  function fiber(from) { return function (t) { return 5.5 + from * Math.exp(-t * 16); }; }

  const NEURONS = [];

  // 0: متعددة الأقطاب
  (function () {
    const axon = curve([[986, 330], [986, 372], [990, 450], [999, 540], [1002, 620], [1000, 706]], 6);
    const dendrites = [
      branch([[986, 300], [990, 262], [1000, 230], [1001, 192]], rooted(9, 1.7, 0)),
      branch([[994, 246], [984, 222], [972, 204]], taper(4, 1.3, 1)),
      branch([[996, 306], [1030, 276], [1054, 250], [1084, 232]], rooted(9, 1.7, 2)),
      branch([[1046, 258], [1050, 236], [1062, 212]], taper(4, 1.3, 3)),
      branch([[1000, 314], [1044, 310], [1080, 300], [1118, 300]], rooted(8.5, 1.6, 4)),
      branch([[1066, 304], [1086, 318], [1106, 324]], taper(3.6, 1.3, 5)),
      branch([[996, 326], [1030, 354], [1058, 372], [1088, 404]], rooted(9, 1.7, 6)),
      branch([[1050, 367], [1078, 370], [1106, 366]], taper(4, 1.3, 7)),
      branch([[974, 304], [946, 272], [922, 250], [902, 214]], rooted(9, 1.7, 8)),
      branch([[930, 257], [908, 252], [884, 254]], taper(4, 1.3, 9)),
      branch([[970, 314], [930, 308], [894, 304], [858, 290]], rooted(8.5, 1.6, 10)),
      branch([[904, 305], [884, 318], [862, 326]], taper(3.6, 1.3, 11)),
      branch([[974, 326], [942, 350], [916, 372], [886, 396]], rooted(9, 1.7, 12)),
      branch([[928, 362], [922, 386], [908, 416]], taper(4, 1.3, 13)),
      branch([[922, 367], [898, 366], [872, 356]], taper(3.4, 1.2, 14))
    ];
    const ends = [
      branch([[1000, 702], [984, 734], [958, 762], [936, 808]], taper(5, 1.8, 0)),
      branch([[964, 754], [940, 756], [916, 774]], taper(3.6, 1.6, 1)),
      branch([[1000, 702], [1000, 746], [990, 786], [992, 834]], taper(5, 1.8, 2)),
      branch([[1000, 702], [1022, 736], [1044, 764], [1062, 812]], taper(5, 1.8, 3)),
      branch([[1036, 754], [1062, 758], [1088, 780]], taper(3.6, 1.6, 4)),
      branch([[1000, 744], [1016, 780], [1026, 822]], taper(3.6, 1.6, 5))
    ];
    NEURONS.push({
      column: [852, 278],
      title: [1010, 60],
      body: { x: 986, y: 312, rx: 45, ry: 44, pulls: [[90, 0.2]] },
      nucleus: [986, 310, 20],
      dendrites: dendrites,
      fibers: [{ line: axon, width: fiber(12) }].concat(ends),
      sheaths: sheaths(axon, 0.17, 0.965, 5),
      receptors: [],
      blend: { from: [0, 340], to: [0, 392], stops: [[0, 0], [1, 1]] },
      axon: axon,
      flow: {
        inputs: [0, 2, 4, 6, 8, 10, 12].map(function (i) { return dendrites[i].line.slice().reverse(); }),
        flash: [986, 312],
        trunk: axon,
        outputs: ends.map(function (e) { return e.line; })
      },
      arrows: [[1046, 470, 90], [1050, 590, 90]],
      text: "من التشجرات إلى جسم الخلية، ثم على طول المحور حتى تفرعاته."
    });
  })();

  // 1: ذات القطب الكاذب
  (function () {
    const main = curve([[748, 706], [747, 600], [744, 490], [738, 380], [732, 296], [722, 232]], 6);
    const neck = branch([[654, 366], [690, 374], [716, 392], [741, 440]], function (t) { return 5.5 + 13 * Math.exp(-t * 5); });
    const tops = [
      branch([[722, 236], [712, 206], [700, 176], [684, 148]], taper(5.5, 1.8, 0)),
      branch([[722, 236], [730, 200], [728, 168], [736, 134]], taper(5.5, 1.8, 1)),
      branch([[728, 216], [748, 200], [768, 196], [792, 178]], taper(4.4, 1.6, 2)),
      branch([[760, 197], [778, 206], [798, 210]], taper(3.4, 1.4, 3)),
      branch([[707, 194], [692, 190], [674, 192]], taper(3.4, 1.4, 4))
    ];
    const feet = [
      branch([[748, 700], [734, 726], [712, 744], [696, 756]], taper(5.5, 3, 0)),
      branch([[747, 712], [738, 748], [722, 780], [712, 806]], taper(5.5, 3, 1)),
      branch([[748, 706], [758, 744], [764, 780], [768, 816]], taper(5.5, 3, 2)),
      branch([[749, 700], [768, 730], [792, 756], [814, 780]], taper(5.5, 3, 3))
    ];
    NEURONS.push({
      column: [582, 254],
      title: [706, 60],
      body: { x: 640, y: 362, rx: 43, ry: 47, pulls: [[18, 0.32]] },
      nucleus: [636, 360, 20],
      dendrites: [],
      fibers: [neck],
      gold: [{ line: main, width: function () { return 6; } }].concat(tops, feet),
      sheaths: [],
      receptors: feet.map(function (f) { return { line: f.line, kind: "cup" }; }),
      blend: { from: [672, 0], to: [742, 0], stops: [[0, 0], [1, 1]] },
      flow: {
        inputs: feet.map(function (f) { return f.line.slice().reverse(); }),
        flash: null,
        trunk: main,
        outputs: tops.map(function (t) { return t.line; })
      },
      arrows: [[788, 610, -90], [784, 480, -90], [776, 340, -90]],
      text: "من المستقبلات الحسية صعوداً في الامتداد، مروراً بنقطة اتصاله بجسم الخلية، حتى الطرف الآخر."
    });
  })();

  // 2: ثنائية القطب
  (function () {
    const lower = curve([[443, 500], [443, 560], [440, 640], [438, 710], [439, 752]], 6);
    const upper = curve([[442, 480], [442, 420], [440, 350], [440, 262]], 6);
    const tops = [
      branch([[440, 268], [422, 236], [400, 210], [384, 168]], taper(5.5, 1.8, 0)),
      branch([[410, 222], [390, 218], [368, 222]], taper(3.6, 1.5, 1)),
      branch([[440, 268], [436, 226], [424, 190], [424, 142]], taper(5.5, 1.8, 2)),
      branch([[440, 268], [452, 226], [464, 190], [462, 146]], taper(5.5, 1.8, 3)),
      branch([[440, 268], [464, 238], [488, 214], [510, 176]], taper(5.5, 1.8, 4)),
      branch([[478, 224], [500, 224], [520, 232]], taper(3.6, 1.5, 5)),
      branch([[428, 206], [412, 184], [406, 160]], taper(3, 1.4, 6))
    ];
    NEURONS.push({
      column: [348, 190],
      title: [430, 60],
      body: { x: 443, y: 490, rx: 40, ry: 45, pulls: [[90, 0.34], [-90, 0.34]] },
      nucleus: [443, 488, 19],
      dendrites: [],
      fibers: [{ line: lower, width: fiber(10) }, { line: upper, width: fiber(10) }].concat(tops),
      sheaths: sheaths(lower, 0.27, 0.95, 3).concat(sheaths(upper, 0.3, 0.97, 2)),
      receptors: [{ line: lower, kind: "capsule" }],
      blend: { from: [0, 408], to: [0, 572], stops: [[0, 1], [0.3, 0], [0.7, 0], [1, 1]] },
      flow: {
        inputs: [],
        flash: [443, 490],
        trunk: lower.slice().reverse().concat(upper),
        outputs: tops.map(function (t) { return t.line; })
      },
      arrows: [[486, 650, -90], [484, 340, -90]],
      text: "من المستقبلات الحسية إلى جسم الخلية، ثم إلى التفرعات في الطرف الآخر."
    });
  })();

  // 3: أحادية القطب
  (function () {
    const axon = curve([[215, 226], [218, 276], [224, 350], [234, 440], [240, 530], [239, 620], [236, 706]], 6);
    const ends = [
      branch([[236, 702], [214, 732], [184, 750], [150, 762]], taper(5.5, 1.8, 0)),
      branch([[204, 740], [186, 770], [172, 812]], taper(4, 1.6, 1)),
      branch([[236, 702], [228, 744], [212, 784], [208, 834]], taper(5.5, 1.8, 2)),
      branch([[236, 702], [246, 748], [248, 790], [258, 832]], taper(5.5, 1.8, 3)),
      branch([[236, 702], [262, 730], [292, 750], [322, 774]], taper(5.5, 1.8, 4)),
      branch([[274, 739], [286, 772], [304, 812]], taper(4, 1.6, 5))
    ];
    NEURONS.push({
      column: [146, 196],
      title: [160, 60],
      body: { x: 214, y: 206, rx: 42, ry: 50, pulls: [[88, 0.3]] },
      nucleus: [214, 200, 20],
      dendrites: [],
      fibers: [{ line: axon, width: fiber(12) }].concat(ends),
      sheaths: sheaths(axon, 0.15, 0.965, 6),
      receptors: [],
      blend: { from: [0, 246], to: [0, 296], stops: [[0, 0], [1, 1]] },
      axon: axon,
      flow: {
        inputs: [],
        flash: [214, 206],
        trunk: axon,
        outputs: ends.map(function (e) { return e.line; })
      },
      arrows: [[284, 380, 86], [292, 560, 90]],
      text: "من جسم الخلية على طول المحور حتى تفرعاته."
    });
  })();

  // ==================== التسميات ====================
  // الترتيب من 4 إلى 8 مطابق لـ data.js. at: الخلية أو الخلايا التي يشير إليها خط الكتاب

  const TYPES = 4;
  const PART = { dendrites: 4, axon: 5, receptors: 6, body: 7, sheath: 8 };

  const MARKS = {
    4: { at: [0], text: [["تشجرات", 1112, 142]], lines: [[[1034, 142], [1001, 142], [1001, 208]]] },
    5: { at: [0], text: [["المحور", 868, 540]], lines: [[[962, 372], [944, 372], [944, 704], [962, 704]]], plain: true },
    6: { at: [1, 2], text: [["مستقبلات", 574, 672], ["حسية", 574, 720]], lines: [[[676, 676], [706, 676], [706, 750]], [[524, 724], [500, 724], [500, 772], [446, 772]]] },
    7: { at: [3], text: [["جسم", 82, 180], ["الخلية", 82, 228]], lines: [[[138, 206], [186, 206]]] },
    8: { at: [3], text: [["الغمد", 86, 520]], lines: [[[146, 520], [230, 520]]] }
  };

  // ==================== بناء الرسم ====================

  const BLUE = ["#1C2A55", "#2F4684", "#4A69AE", "#6C8FD0", "#93B2E6", "#B9D0F4", "#DCE9FC"];
  const GOLD = ["#5E3A0C", "#96621A", "#C98D2E", "#E8B650", "#F6D27F", "#FCE7B0", "#FFF7E0"];
  const ROSE = ["#6E3040", "#A2545F", "#CC8584", "#E5AEA5", "#F3CDBF", "#FBE4D8", "#FFF8F2"];
  const TEAL = ["#0D3B3E", "#17646A", "#2A9096", "#57B9BB", "#93D9D6", "#C9F0EC", "#F0FFFC"];
  const LAYERS = 12;

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }

  function ribbons(list, f) {
    return list.map(function (b) { return ribbon(b.line, b.width, f); }).join("");
  }

  // المستقبل الحسي عند طرف الليف: قرص مقعر، أو محفظة صفائحية
  function receptorShape(r, f) {
    const k = f === undefined ? 1 : f;
    const n = r.line.length - 1;
    const p = r.line[n];
    const q = r.line[n - 2];
    const a = Math.atan2(p[1] - q[1], p[0] - q[0]);
    const place = function (x, y) {
      const px = x * k - (1 - k) * 1.5;
      const py = y * k;
      return [p[0] + Math.cos(a) * px - Math.sin(a) * py + LIGHT[0] * 3 * (1 - k), p[1] + Math.sin(a) * px + Math.cos(a) * py + LIGHT[1] * 3 * (1 - k)];
    };
    const outline = r.kind === "cup"
      ? [[-8, -4], [0, -7], [8, -14], [15, -18], [18, -15], [13, -7], [11, 0], [13, 7], [18, 15], [15, 18], [8, 14], [0, 7], [-8, 4]]
      : [[-8, -8], [4, -14], [20, -17], [36, -15], [48, -8], [53, 0], [48, 8], [36, 15], [20, 17], [4, 14], [-8, 8]];
    return smoothClosed(outline.map(function (o) { return place(o[0], o[1]); }));
  }

  function receptorArt(r) {
    let out = "";
    for (let i = 0; i < LAYERS; i++) {
      const t = i / (LAYERS - 1);
      out += '<path d="' + receptorShape(r, 1 - 0.75 * t) + '" fill="' + ramp(TEAL, t) + '"/>';
    }
    if (r.kind === "capsule") {
      out += [0.84, 0.66, 0.48].map(function (f) {
        return '<path d="' + receptorShape(r, f) + '" fill="none" stroke="#0D3B3E" stroke-width="1" opacity=".5"/>';
      }).join("");
    }
    return out;
  }

  function nucleusArt(c, seed) {
    const rnd = random(seed);
    const r = c[2];
    let chromatin = "";
    for (let i = 0; i < 9; i++) {
      const x = (rnd() - 0.5) * r * 1.3;
      const y = (rnd() - 0.5) * r * 1.2;
      chromatin += '<path d="M' + r1(x) + " " + r1(y) + "q" + r1(rnd() * 6 - 3) + " " + r1(rnd() * 6 - 3) + " " + r1(rnd() * 9 - 4.5) + " " + r1(rnd() * 7 - 3.5) +
        '" fill="none" stroke="' + (i % 3 ? "#1B0A3C" : "#CDB2F0") + '" stroke-width="1.5" stroke-linecap="round" opacity=".45"/>';
    }
    return '<g transform="translate(' + c[0] + " " + c[1] + ')"><ellipse rx="' + (r + 6) + '" ry="' + (r + 5) + '" fill="url(#f12-halo)"/>' +
      '<ellipse rx="' + (r + 1.2) + '" ry="' + r + '" fill="#1B0B3A"/><ellipse rx="' + r + '" ry="' + (r - 1.2) + '" fill="#B79ADF"/><ellipse rx="' + (r - 1.6) + '" ry="' + (r - 2.8) +
      '" fill="url(#f12-nuc)"/>' + chromatin + '<ellipse rx="' + (r - 0.6) + '" ry="' + (r - 1.8) + '" fill="none" stroke="#1B0B3A" stroke-width="1.6" stroke-dasharray="1.4 4.6" opacity=".8"/>' +
      '<g transform="translate(4 3)"><circle r="7.5" fill="url(#f12-core)" stroke="#33071F" stroke-width="1"/><ellipse cx="-2.4" cy="-3" rx="2.6" ry="1.5" fill="#FFFFFF" opacity=".75"/></g>' +
      '<ellipse cx="-6" cy="-9" rx="9" ry="4.6" transform="rotate(-24 -6 -9)" fill="url(#f12-gloss)" opacity=".8"/></g>';
  }

  // حبيبات وعضيات دقيقة في السايتوبلازم
  function cytoplasm(n, seed) {
    const rnd = random(seed);
    const b = n.body;
    let out = "";
    for (let i = 0; i < 80; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 0.55 + rnd() * 0.42;
      const x = b.x + Math.cos(a) * b.rx * d;
      const y = b.y + Math.sin(a) * b.ry * d;
      out += '<ellipse cx="' + r1(x) + '" cy="' + r1(y) + '" rx="' + r1(0.7 + rnd() * 1.3) + '" ry="' + r1(0.6 + rnd() * 0.7) + '" fill="' + (rnd() > 0.3 ? "#24397A" : "#FFFFFF") +
        '" opacity="' + r1(0.2 + rnd() * 0.3) + '"/>';
    }
    [[-0.66, -0.4, -40], [0.7, 0.24, 70], [-0.3, 0.74, 20]].forEach(function (m) {
      out += '<g transform="translate(' + r1(b.x + m[0] * b.rx) + " " + r1(b.y + m[1] * b.ry) + ") rotate(" + m[2] + ')"><ellipse rx="5.5" ry="2.8" fill="#C9705F" stroke="#6E2C2C" stroke-width=".8"/>' +
        '<path d="M-3.5 0q1-2 2 0t2 0 2 0" fill="none" stroke="#FBD9C8" stroke-width=".8"/></g>';
    });
    return out;
  }

  function sheathArt(list) {
    let out = "";
    for (let i = 0; i < LAYERS; i++) {
      const t = i / (LAYERS - 1);
      out += '<path d="' + ribbons(list, 1 - 0.86 * t) + '" fill="' + ramp(ROSE, t) + '"/>';
    }
    list.forEach(function (s) {
      const inner = s.line.slice(3, -3);
      [-13.5, -11.2, 10.8, 13.2].forEach(function (d) {
        out += '<path d="' + smoothOpen(offsetLine(inner, d)) + '" fill="none" stroke="#7C3A48" stroke-width=".8" opacity=".4" stroke-linecap="round"/>';
      });
      out += '<path d="' + smoothOpen(s.line) + '" fill="none" stroke="#C98D2E" stroke-width="7" opacity=".2"/>';
      const shine = inner.map(function (p) { return [p[0] - 6.5, p[1] - 2]; });
      out += '<path d="' + smoothOpen(shine) + '" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" opacity=".65"/>';
      // نواة خلية الغمد على الجانب، كما في رسم الكتاب
      const mid = s.line[8];
      out += '<ellipse cx="' + r1(mid[0] + 13.5) + '" cy="' + r1(mid[1]) + '" rx="4" ry="8.5" fill="#5A2440" stroke="#35101F" stroke-width=".8"/>' +
        '<ellipse cx="' + r1(mid[0] + 12.5) + '" cy="' + r1(mid[1] - 3) + '" rx="1.3" ry="3" fill="#FFFFFF" opacity=".45"/>';
    });
    return out;
  }

  function neuronArt(n, index) {
    let out = '<g transform="translate(6 9)" opacity=".2" filter="url(#f12-soft)" fill="#0B1B2B"><path d="' + bodyPath(n.body) + '"/><path d="' + ribbons(n.dendrites) +
      ribbons(n.fibers.concat(n.gold || [])) + ribbons(n.sheaths) + '"/></g>';
    for (let i = 0; i < LAYERS; i++) {
      const t = i / (LAYERS - 1);
      const f = 1 - 0.84 * t;
      const c = ramp(BLUE, Math.pow(t, 0.9));
      out += '<path d="' + ribbons(n.fibers, f) + '" fill="url(#f12-b' + index + "-" + i + ')"/>' +
        (n.gold ? '<path d="' + ribbons(n.gold, f) + '" fill="' + ramp(GOLD, t) + '"/>' : "") +
        (n.dendrites.length ? '<path d="' + ribbons(n.dendrites, f) + '" fill="' + c + '"/>' : "") +
        '<path d="' + bodyPath(n.body, 1 - 0.46 * t) + '" fill="' + c + '"/>';
    }
    return '<g class="f12-neuron" data-n="' + index + '">' + out + cytoplasm(n, 500 + index * 91) + nucleusArt(n.nucleus, 40 + index * 7) + sheathArt(n.sheaths) +
      n.receptors.map(receptorArt).join("") + "</g>";
  }

  function defs() {
    let g = "";
    NEURONS.forEach(function (n, index) {
      const b = n.blend;
      for (let i = 0; i < LAYERS; i++) {
        const t = i / (LAYERS - 1);
        g += '<linearGradient id="f12-b' + index + "-" + i + '" gradientUnits="userSpaceOnUse" x1="' + b.from[0] + '" y1="' + b.from[1] + '" x2="' + b.to[0] + '" y2="' + b.to[1] + '">' +
          b.stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + ramp(s[1] ? GOLD : BLUE, t) + '"/>'; }).join("") + "</linearGradient>";
      }
    });
    return "<defs>" + g +
      '<radialGradient id="f12-nuc" cx=".5" cy=".5" r=".56" fx=".33" fy=".27"><stop offset="0" stop-color="#C7A9EC"/><stop offset=".22" stop-color="#9468CB"/>' +
      '<stop offset=".52" stop-color="#5F379B"/><stop offset=".8" stop-color="#381A68"/><stop offset="1" stop-color="#1D0A3E"/></radialGradient>' +
      '<radialGradient id="f12-core" cx=".5" cy=".5" r=".54" fx=".34" fy=".3"><stop offset="0" stop-color="#FFD3E4"/><stop offset=".25" stop-color="#E77CAB"/>' +
      '<stop offset=".6" stop-color="#A52B6C"/><stop offset="1" stop-color="#420A2E"/></radialGradient>' +
      '<radialGradient id="f12-gloss"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="f12-halo"><stop offset=".62" stop-color="#140830" stop-opacity=".4"/><stop offset="1" stop-color="#140830" stop-opacity="0"/></radialGradient>' +
      '<filter id="f12-soft" x="-20%" y="-10%" width="140%" height="125%"><feGaussianBlur stdDeviation="6"/></filter></defs>';
  }

  function artSvg() {
    return '<svg class="f12-svg" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + defs() + NEURONS.map(function (n, i) {
      return '<rect class="f12-column" data-n="' + i + '" x="' + n.column[0] + '" y="96" width="' + n.column[1] + '" height="768" rx="26"/>';
    }).join("") + NEURONS.map(neuronArt).join("") + "</svg>";
  }

  // ---------- طبقة التسميات ومناطق الضغط ----------

  function linePath(points) { return "M" + points.map(function (p) { return p.join(" "); }).join("L"); }

  function overlaySvg(labels) {
    const area = function (part, n, shape) {
      return '<g class="f12-hit" data-hotspot="' + part + '" data-n="' + n + '"><g class="f12-glow">' + shape + '</g><g class="f12-area">' + shape + "</g></g>";
    };
    const p = function (d) { return '<path d="' + d + '"/>'; };
    const areas = NEURONS.map(function (n, i) {
      const whole = '<rect class="f12-whole" data-hotspot="' + i + '" data-n="' + i + '" x="' + n.column[0] + '" y="96" width="' + n.column[1] + '" height="790"/>';
      return whole + (n.axon ? area(PART.axon, i, p(ribbon(n.fibers[0].line, function () { return 7; }))) : "") +
        (n.dendrites.length ? area(PART.dendrites, i, p(ribbons(n.dendrites))) : "") + area(PART.body, i, p(bodyPath(n.body))) +
        (n.sheaths.length ? area(PART.sheath, i, p(ribbons(n.sheaths))) : "") +
        (n.receptors.length ? area(PART.receptors, i, p(n.receptors.map(function (r) { return receptorShape(r); }).join(""))) : "");
    }).join("");

    const titles = NEURONS.map(function (n, i) {
      const w = labels[i].label.length * 18 + 24;
      return '<g class="f12-title" data-hotspot="' + i + '" data-n="' + i + '" role="button" tabindex="0" aria-label="' + esc(labels[i].label) + '"><rect x="' + (n.title[0] - w / 2) + '" y="' +
        (n.title[1] - 40) + '" width="' + w + '" height="80" class="f12-area"/><text class="dg-label" x="' + n.title[0] + '" y="' + n.title[1] + '" dy=".32em">' + esc(labels[i].label) + "</text></g>";
    }).join("");

    const marks = Object.keys(MARKS).map(function (key) {
      const m = MARKS[key];
      const name = labels[key].label;
      return '<g class="f12-mark" data-hotspot="' + key + '" data-at="' + m.at.join(" ") + '" role="button" tabindex="0" aria-label="' + esc(name) + '">' + m.lines.map(function (l) {
        const tip = l[l.length - 1];
        return '<path class="f12-line-halo" d="' + linePath(l) + '"/><path class="f12-line" d="' + linePath(l) + '"/>' +
          (m.plain ? "" : '<circle class="f12-tip" cx="' + tip[0] + '" cy="' + tip[1] + '" r="5.5"/>');
      }).join("") + m.text.map(function (t) {
        return '<rect class="f12-area" x="' + (t[1] - 74) + '" y="' + (t[2] - 32) + '" width="148" height="64"/><text class="dg-label" x="' + t[1] + '" y="' + t[2] + '" dy=".32em">' + t[0] + "</text>";
      }).join("") + "</g>";
    }).join("");

    const arrows = NEURONS.map(function (n, i) {
      return '<g class="f12-arrows" data-n="' + i + '">' + n.arrows.map(function (a) {
        return '<path transform="translate(' + a[0] + " " + a[1] + ") rotate(" + a[2] + ')" d="M-22 0H14M2-11L15 0L2 11"/>';
      }).join("") + "</g>";
    }).join("");

    return '<svg class="f12-svg" viewBox="0 0 ' + W + " " + H + '" role="group" aria-label="شكل (١-٢) أنواع الخلايا العصبية">' + areas + arrows + marks + titles + "</svg>";
  }

  // ==================== مسار الإيعاز ====================

  const PHASES = { inputs: 1, flash: 0.4, trunk: 2.2, outputs: 0.9, rest: 0.8 };

  // كل خلية تبدأ من مرحلتها الأولى الفعلية
  function flowLength(flow) {
    return (flow.inputs.length ? PHASES.inputs : 0) + PHASES.flash + PHASES.trunk + PHASES.outputs + PHASES.rest;
  }

  function glowSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,250,170,.95)");
    g.addColorStop(0.42, "rgba(64,214,255,.6)");
    g.addColorStop(0.75, "rgba(20,150,255,.18)");
    g.addColorStop(1, "rgba(20,150,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 96, 96);
    return c;
  }

  function drawFlow(ctx, sprite, flow, time) {
    const glow = function (p, r, a) {
      if (a <= 0) return;
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(sprite, p[0] - r, p[1] - r, r * 2, r * 2);
    };
    const comet = function (line, t, tail, size) {
      for (let i = 7; i >= 0; i--) {
        const at = t - (tail * i) / 7;
        if (at >= 0) glow(pointAt(line, at), size * (1 - i * 0.07), i ? 0.4 * (1 - i / 8) : 0.95);
      }
    };
    let t = time % flowLength(flow);
    if (flow.inputs.length) {
      if (t < PHASES.inputs) {
        flow.inputs.forEach(function (line) { comet(line, t / PHASES.inputs, 0.25, 15); });
        return;
      }
      t -= PHASES.inputs;
    }
    // توهج الجسم: في البداية لمن يبدأ عنده الإيعاز، وعند العبور في ثنائية القطب
    const startsAtBody = flow.flash && Math.hypot(flow.trunk[0][0] - flow.flash[0], flow.trunk[0][1] - flow.flash[1]) < 40;
    if (t < PHASES.flash) {
      if (startsAtBody) glow(flow.flash, 60, Math.sin((Math.PI * t) / PHASES.flash) * 0.85);
      else glow(flow.trunk[0], 12 + 14 * (t / PHASES.flash), t / PHASES.flash);
      return;
    }
    t -= PHASES.flash;
    if (t < PHASES.trunk) {
      const p = pointAt(flow.trunk, t / PHASES.trunk);
      comet(flow.trunk, t / PHASES.trunk, 0.09, 19);
      if (flow.flash && !startsAtBody) glow(flow.flash, 60, 0.85 * (1 - Math.hypot(p[0] - flow.flash[0], p[1] - flow.flash[1]) / 60));
      return;
    }
    t -= PHASES.trunk;
    if (t < PHASES.outputs) {
      flow.outputs.forEach(function (line) { comet(line, t / PHASES.outputs, 0.22, 14); });
      return;
    }
    const fade = (t - PHASES.outputs) / PHASES.rest;
    flow.outputs.forEach(function (line) { glow(line[line.length - 1], 16, 0.9 - fade * 1.4); });
  }

  // ==================== التنسيق ====================

  const CSS = `
.f12 { container-type: size; width: 100%; height: 100%; display: grid; place-items: center; }
.f12-art { position: relative; width: 100%; width: min(100cqw, 133.333cqh); aspect-ratio: 4 / 3; }
.f12-art > * { position: absolute; inset: 0; width: 100%; height: 100%; }
.f12-svg { display: block; overflow: visible; }
.f12-pulse { pointer-events: none; }
.f12-svg text { font-family: var(--font); font-size: 38px; font-weight: 600; text-anchor: middle; direction: rtl; fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 8px; stroke-linejoin: round; }
.f12-svg .f12-title text { fill: var(--primary); font-weight: 700; }
.f12-neuron, .f12-mark, .f12-title { transition: opacity .25s; }
.f12-column { fill: var(--mint); stroke: var(--mint-border); stroke-width: 2; opacity: 0; transition: opacity .25s; }
.f12-hit, .f12-mark, .f12-title, .f12-whole { cursor: pointer; }
.f12-mark:focus, .f12-title:focus { outline: none; }
.f12-mark:focus-visible text, .f12-title:focus-visible text { text-decoration: underline; }
.f12-whole, .f12-area { fill: transparent; stroke: transparent; pointer-events: all; }
.f12-hit .f12-area { stroke-width: 12; }
.f12-glow { fill: #22D3F5; stroke: #22D3F5; stroke-width: 9; stroke-linejoin: round; opacity: 0; pointer-events: none; transition: opacity .2s; }
@media (hover: hover) { .f12-hit:hover .f12-glow { opacity: .2; } }
.f12-hit.is-on .f12-glow { opacity: .5; animation: f12-breathe 1.6s ease-in-out infinite alternate; }
@keyframes f12-breathe { from { opacity: .34; } to { opacity: .6; } }
.f12-line-halo { fill: none; stroke: var(--bg); stroke-width: 8; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
.f12-line { fill: none; stroke: var(--text); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.f12-tip { fill: var(--text); stroke: var(--bg); stroke-width: 2.5; }
.f12-svg .f12-mark.is-on text { fill: var(--accent); }
.f12-mark.is-on .f12-line { stroke: var(--accent); stroke-width: 4.5; }
.f12-mark.is-on .f12-tip { fill: var(--accent); }
.f12-svg .f12-title.is-on text { fill: var(--accent); }
.f12-neuron.is-dim { opacity: .2; }
.f12-mark.is-dim, .f12-title.is-dim { opacity: .4; }
.f12-column.is-on { opacity: 1; }
.labels-hidden .f12-mark path, .labels-hidden .f12-mark circle { visibility: hidden; }
.f12-arrows { fill: none; stroke: var(--accent); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; visibility: hidden; pointer-events: none; }
.f12-arrows.is-on { visibility: visible; }

.f12-panel { padding: 12px 14px 14px; border-block-start: 1px solid var(--border); font-size: 15px; line-height: 1.8; }
.f12-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.f12-panel button { min-height: 44px; padding: 4px 10px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); color: var(--text); font-size: 15px; line-height: 1.5; }
@media (hover: hover) { .f12-panel button:not([aria-pressed="true"]):hover { background: var(--mint); } }
.f12-panel button[aria-pressed="true"] { background: var(--primary); border-color: var(--primary); color: var(--on-primary); font-weight: 600; }
.f12-row { display: flex; flex-wrap: wrap; gap: 6px; margin-block-start: 8px; }
.f12-panel p { margin-block-start: 8px; }
.f12-panel small { color: var(--muted); font-size: 12.5px; }
.is-presenting[data-kind="text"] .f12-panel { display: none; }
.is-presenting[data-kind="diagram"] .f12-tabs { grid-template-columns: repeat(4, 1fr); }
.is-presenting[data-kind="diagram"] .diagram.has-f12 .diagram-view { height: max(320px, calc(100dvh - 520px)); }
@media (prefers-reduced-motion: reduce) { .f12 * { animation: none !important; transition: none !important; } }
`;

  function addStyle() {
    if (document.getElementById("f12-style")) return;
    const el = document.createElement("style");
    el.id = "f12-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  // ==================== التركيب داخل الموقع ====================

  let artCache = null; // الرسم ثابت، فيُبنى مرة واحدة

  function mountFigure(mount) {
    addStyle();
    const labels = window.CHAPTER1_DATA.hotspots[FIG].labels;
    if (!artCache) artCache = artSvg();

    mount.innerHTML = '<div class="f12"><div class="f12-art"><div>' + artCache + '</div><canvas class="f12-pulse" width="' + W + '" height="' + H + '"></canvas><div class="f12-labels">' +
      overlaySvg(labels) + "</div></div></div>";
    const root = mount.firstElementChild;
    const figure = mount.closest(".diagram");
    const old = figure.querySelector(".f12-panel");
    if (old) old.remove();
    const panel = document.createElement("div");
    panel.className = "f12-panel";
    figure.querySelector(".diagram-tools").after(panel);
    figure.classList.add("has-f12");

    const view = {
      selected: null, // رقم التسمية المختارة
      focus: [],      // الخلايا الظاهرة بوضوح. فارغة: كلها
      pressed: null,  // الخلية التي ضُغط عليها داخل الرسم
      flow: false,
      time: 0
    };

    // ---------- التركيز والإضاءة ----------

    function choose(index) {
      const pressed = view.pressed;
      view.pressed = null;
      view.selected = index;
      if (index === null) view.focus = [];
      else if (index < TYPES) view.focus = [index];
      else view.focus = pressed === null ? MARKS[index].at : [pressed];
      view.time = 0;
      paint();
    }

    function paint() {
      const inFocus = function (n) { return !view.focus.length || view.focus.indexOf(n) >= 0; };
      const part = view.selected !== null && view.selected >= TYPES ? view.selected : null;
      root.querySelectorAll(".f12-neuron").forEach(function (el) { el.classList.toggle("is-dim", !inFocus(Number(el.dataset.n))); });
      root.querySelectorAll(".f12-column").forEach(function (el) { el.classList.toggle("is-on", view.selected === Number(el.dataset.n)); });
      root.querySelectorAll(".f12-hit").forEach(function (el) {
        el.classList.toggle("is-on", part === Number(el.dataset.hotspot) && inFocus(Number(el.dataset.n)));
      });
      root.querySelectorAll(".f12-title").forEach(function (el) {
        const n = Number(el.dataset.n);
        el.classList.toggle("is-on", view.selected === n);
        el.classList.toggle("is-dim", !inFocus(n));
      });
      root.querySelectorAll(".f12-mark").forEach(function (el) {
        const on = part === Number(el.dataset.hotspot);
        el.classList.toggle("is-on", on);
        el.classList.toggle("is-dim", !on && !el.dataset.at.split(" ").some(function (n) { return inFocus(Number(n)); }));
      });
      root.querySelectorAll(".f12-arrows").forEach(function (el) { el.classList.toggle("is-on", view.flow && inFocus(Number(el.dataset.n))); });
      paintPanel();
      if (view.flow) play();
      else pulse.clearRect(0, 0, W, H);
    }

    function paintPanel() {
      const active = document.activeElement;
      const key = active && panel.contains(active) ? active.dataset.f12 : null;
      const single = view.focus.length === 1 ? view.focus[0] : null;
      panel.innerHTML = '<div class="f12-tabs" role="group" aria-label="أنواع الخلايا العصبية">' + labels.slice(0, TYPES).map(function (h, i) {
        return '<button type="button" data-f12="' + i + '" aria-pressed="' + (single === i) + '">' + esc(h.label) + "</button>";
      }).join("") + '</div><div class="f12-row"><button type="button" data-f12="flow" aria-pressed="' + view.flow + '">مسار الإيعاز</button>' +
        (view.focus.length ? '<button type="button" data-f12="all">إظهار الأنواع كلها</button>' : "") + "</div>" +
        (view.flow ? "<p>" + (single === null ? "اختر نوعاً لتقرأ مساره." : esc(NEURONS[single].text) + " <small>(شرح توضيحي مختصر)</small>") + "</p>" : "");
      if (key !== null) (panel.querySelector('[data-f12="' + key + '"]') || panel.querySelector("button")).focus({ preventScroll: true });
    }

    // ---------- الحركة ----------

    const pulse = root.querySelector(".f12-pulse").getContext("2d");
    const sprite = glowSprite();
    let running = false;
    let last = 0;

    function frame(now) {
      if (!root.isConnected || !view.flow) {
        running = false;
        return;
      }
      // لا رسم وهو مخفي، مثل قسم "الشرح" على الهاتف
      if (root.offsetWidth) {
        view.time += Math.min(60, now - last) / 1000;
        pulse.clearRect(0, 0, W, H);
        NEURONS.forEach(function (n, i) {
          if (!view.focus.length || view.focus.indexOf(i) >= 0) drawFlow(pulse, sprite, n.flow, view.time);
        });
      }
      last = now;
      window.requestAnimationFrame(frame);
    }

    function play() {
      // مع تقليل الحركة تكفي الأسهم الثابتة
      if (running || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      running = true;
      last = performance.now();
      window.requestAnimationFrame(frame);
    }

    // ---------- الأحداث ----------

    // يصل الضغط إلى هنا قبل app.js، فنحفظ أي خلية ضُغطت، ثم نقرأ الاختيار بعده
    root.addEventListener("click", function (event) {
      const el = event.target.closest("[data-hotspot]");
      if (!el) return;
      view.pressed = el.classList.contains("f12-hit") ? Number(el.dataset.n) : null;
      const index = Number(el.dataset.hotspot);
      setTimeout(function () {
        // app.js يتجاهل الضغطة إذا كانت سحباً
        if (root.isConnected && el.classList.contains("is-selected")) choose(index);
        else view.pressed = null;
      }, 0);
    });

    // الاختيار من أزرار التسميات خارج الرسم
    document.addEventListener("click", function onChip(event) {
      if (!root.isConnected) {
        document.removeEventListener("click", onChip);
        return;
      }
      const chip = event.target.closest(".chip[data-hotspot]");
      if (chip) choose(Number(chip.dataset.hotspot));
    });

    root.addEventListener("keydown", function (event) {
      const el = event.target.closest(".f12-title, .f12-mark");
      if (!el || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      window.BioApp.selectHotspot(Number(el.dataset.hotspot));
      choose(Number(el.dataset.hotspot));
    });

    panel.addEventListener("click", function (event) {
      const b = event.target.closest("[data-f12]");
      if (!b) return;
      const action = b.dataset.f12;
      if (action === "flow") {
        view.flow = !view.flow;
        view.time = 0;
        paint();
      } else if (action === "all") choose(null);
      else {
        window.BioApp.selectHotspot(Number(action));
        choose(Number(action));
      }
    });

    paint();
  }

  function register() { window.BioApp.registerDiagram(FIG, mountFigure); }

  // يعمل مع defer أو بدونه
  if (window.BioApp) register();
  else document.addEventListener("DOMContentLoaded", register);
})();
