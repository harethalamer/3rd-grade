/*
 * diagrams/autonomic.js | محاكي الجهاز العصبي الذاتي: الودي وجار الودي
 * للاطلاع: محاكاة توضيحية لنص صفحة ٨
 *
 * يُضاف إلى index.html بعد سطر app.js. السطر جاهز في index-line-autonomic.txt
 *
 * أسماء الجهازين ووظائفهما وأمثلتهما تُقرأ من جدول المقارنة في data.js.
 * ما ليس في نص الكتاب، مثل تضيق البؤبؤ، يحمل شارة "(شرح توضيحي مختصر)".
 * الرسم كله متجهات، بلا صور خارجية. مساحة الرسم 1200 × 1270.
 */
(function () {
  "use strict";

  const FIG = "autonomic";
  const W = 1200;
  const H = 1270;
  const TAG = "(شرح توضيحي مختصر)";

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

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }

  function path(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || "") + "/>"; }

  function stroke(d, color, width, opacity, extra) {
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + opacity + '"' + (extra || "") + "/>";
  }

  // طبقات متداخلة من الحافة الداكنة إلى المركز المضيء. make(k) يعيد الشكل بنسبة k من حجمه
  function layered(count, colors, from, to, make) {
    let out = "";
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      out += path(make(1 - t, t), ramp(colors, from + (to - from) * t));
    }
    return out;
  }

  // شكل مغلق ينكمش نحو نقطة الإضاءة
  function shrink(pts, focus, k) {
    return smoothClosed(pts.map(function (p) { return [focus[0] + (p[0] - focus[0]) * k, focus[1] + (p[1] - focus[1]) * k]; }));
  }

  function blob(pts, focus, colors, count, min, from, to) {
    const dense = closedCurve(pts);
    return layered(count || 14, colors, from === undefined ? 0.1 : from, to === undefined ? 0.86 : to, function (f) { return shrink(dense, focus, min + (1 - min) * f); });
  }

  function closedCurve(pts) {
    const n = pts.length;
    const out = [];
    for (let i = 0; i < n; i++) {
      const p = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
      for (let s = 0; s < 5; s++) {
        const t = s / 5;
        const at = function (k) {
          return 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t);
        };
        out.push([at(0), at(1)]);
      }
    }
    return out;
  }

  // وعاء أسطواني مع فتحة مقطوعة في طرفه
  function vessel(points, width, colors, open) {
    const line = curve(points, 4);
    const w = typeof width === "function" ? width : function () { return width; };
    let out = layered(11, colors, 0.08, 0.93, function (f, t) {
      const size = 0.1 + 0.9 * f;
      return ribbon(line.map(function (p, i) {
        const s = w(i / (line.length - 1)) * 0.3 * t * Math.min(1, (line.length - 1 - i) / 6);
        return [p[0] + LIGHT[0] * s, p[1] + LIGHT[1] * s];
      }), w, size);
    });
    if (open) {
      const n = line.length - 1;
      const a = (Math.atan2(line[n][1] - line[n - 2][1], line[n][0] - line[n - 2][0]) * 180) / Math.PI;
      const r = w(1);
      out += '<g transform="translate(' + r1(line[n][0]) + " " + r1(line[n][1]) + ") rotate(" + r1(a) + ')"><ellipse rx="' + r1(r * 0.36) + '" ry="' + r1(r) + '" fill="' + colors[4] + '" stroke="' + colors[1] + '" stroke-width="1.2"/><ellipse rx="' +
        r1(r * 0.24) + '" ry="' + r1(r * 0.74) + '" fill="' + colors[0] + '"/><ellipse cx="' + r1(-r * 0.06) + '" cy="' + r1(r * 0.2) + '" rx="' + r1(r * 0.12) + '" ry="' + r1(r * 0.42) + '" fill="' + colors[1] + '" opacity=".7"/></g>';
    }
    return out;
  }

  // ==================== القلب (من الأمام) ====================

  const MUSCLE = ["#2E0A0C", "#5E1A1C", "#8E2E2C", "#B24A41", "#CB6A5B", "#E09482", "#F6CDBE"];
  const ATRIUM = ["#33100F", "#6A2826", "#96463F", "#B66659", "#CC8776", "#E0AB99", "#F6DACD"];
  const ARTERY = ["#450C0E", "#8A2220", "#BC3D35", "#D9614F", "#EA8B74", "#F6BBA5", "#FFEDE3"];
  const VEIN = ["#141B3C", "#2C3C72", "#4A61A0", "#6B84C0", "#93A9D8", "#BFCDEC", "#F1F5FF"];
  const FAT = ["#7A5210", "#B4862E", "#D9B154", "#EBCB7C", "#F5DFA3", "#FBEFCB", "#FFFBEE"];

  const VENTRICLES = [[-98, -58], [-50, -92], [8, -112], [62, -106], [108, -84], [142, -34], [159, 32], [154, 98], [130, 156], [98, 190], [66, 190], [24, 172], [-32, 148], [-86, 118], [-122, 74], [-124, 8]];
  const RIGHT_ATRIUM = [[-152, -84], [-118, -118], [-84, -108], [-72, -62], [-82, -8], [-98, 44], [-120, 88], [-150, 76], [-172, 30], [-176, -30]];

  const LAD = [[52, -96], [58, -50], [50, 0], [62, 54], [84, 104], [98, 150], [92, 184]];
  const RCA = [[-28, -88], [-66, -66], [-88, -24], [-98, 26], [-104, 72], [-78, 108], [-38, 130]];

  function heartArt() {
    const v = closedCurve(VENTRICLES);
    const edge = smoothClosed(v);
    const rnd = random(21);

    // ألياف العضلة: خطوط مائلة خافتة تتبع التفاف البطينين
    let fibres = "";
    for (let i = 0; i < 46; i++) {
      const y = -110 + i * 7;
      const wave = rnd() * 6;
      fibres += smoothOpen(curve([[-140, y + 34 + wave], [-60, y + 6], [30, y - 4 + wave], [100, y - 26], [170, y - 66]], 26));
    }

    const branches = [
      { p: [[53, -20], [84, 6], [110, 48], [124, 92]], w: 2.6 }, { p: [[58, 44], [92, 74], [118, 116]], w: 2.3 }, { p: [[52, 8], [26, 34], [8, 70]], w: 2 },
      { p: [[70, 74], [44, 98], [30, 130]], w: 1.9 }, { p: [[100, 32], [128, 40], [146, 66]], w: 1.6 }, { p: [[88, 114], [70, 140], [62, 164]], w: 1.5 },
      { p: [[106, 92], [128, 112], [134, 134]], w: 1.4 }, { p: [[-96, 20], [-64, 34], [-34, 68]], w: 2.2 }, { p: [[-103, 66], [-66, 78], [-30, 104], [6, 124]], w: 2.4 },
      { p: [[-54, 41], [-44, 20], [-22, 12]], w: 1.4 }, { p: [[-80, -44], [-50, -34], [-28, -8]], w: 1.6 }
    ];
    const tree = function (shift, scale) {
      const move = function (p) { return [p[0] + shift, p[1] + shift * 0.3]; };
      return [{ p: LAD, w: 5 }, { p: RCA, w: 4.8 }].concat(branches).map(function (b) {
        return { line: curve(b.p.map(move), 3), w: b.w * scale };
      });
    };
    const draw = function (list, colors) {
      return stroke(list.map(function (b) { return smoothOpen(b.line); }).join(""), "#2A0508", 7, 0.2, ' transform="translate(2 3)"') + layered(5, colors, 0.14, 0.86, function (f) {
        return list.map(function (b) { return ribbon(b.line, function (t) { return b.w * (1 - 0.62 * t); }, 0.2 + 0.8 * f); }).join("");
      });
    };
    const fat = function (points, w, seed) {
      const line = curve(points, 4);
      return layered(6, FAT, 0.22, 0.8, function (f) {
        return ribbon(line, function (t) { return w * (1 - 0.65 * t) * (1 + 0.28 * Math.sin(t * 30 + seed) + 0.16 * Math.sin(t * 71)); }, 0.25 + 0.75 * f);
      });
    };
    const shine = function (x, y, rx, ry, a, o) {
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + a + " " + x + " " + y + ')" fill="url(#f14-shine)" opacity="' + o + '"/>';
    };

    return '<g transform="translate(6 12)" opacity=".25" filter="url(#f14-soft)">' + path(edge, "#0B1B2B") + "</g>" +
      // خلف القلب
      vessel([[112, -92], [150, -104], [192, -116]], 11, ARTERY, true) + vessel([[116, -70], [156, -72], [198, -72]], 11, ARTERY, true) +
      vessel([[-140, -74], [-176, -86], [-206, -94]], 10, ARTERY, true) + vessel([[-140, -48], [-178, -48], [-208, -46]], 10, ARTERY, true) +
      vessel([[-40, -142], [-100, -146], [-150, -152], [-190, -164]], 15, VEIN, true) +
      vessel([[-134, 60], [-132, 110], [-126, 156]], 21, VEIN, true) +
      // الأبهر وقوسه وفروعه
      vessel([[4, -206], [-10, -246], [-22, -288]], 13, ARTERY, true) + vessel([[40, -218], [40, -256], [40, -294]], 10, ARTERY, true) + vessel([[74, -212], [86, -250], [100, -286]], 10.5, ARTERY, true) +
      vessel([[-22, -60], [-32, -120], [-22, -176], [18, -212], [68, -212], [106, -182], [116, -132], [112, -80]], 30, ARTERY) +
      // الوريد الأجوف العلوي
      vessel([[-116, -70], [-114, -130], [-108, -190], [-104, -244]], function (t) { return 23 + 4 * Math.pow(1 - t, 3); }, VEIN, true) +
      // الجذع الرئوي
      vessel([[26, -58], [28, -104], [44, -144], [82, -166], [130, -170], [180, -184]], function (t) { return 34 - 16 * t; }, VEIN, true) +
      // الأذين الأيمن
      blob(RIGHT_ATRIUM, [-138, -36], ATRIUM, 14, 0.2) +
      // البطينان
      blob(VENTRICLES, [-22, -4], MUSCLE, 20, 0.12, 0.12, 0.8) + '<clipPath id="f14-heart-clip"><path d="' + edge + '"/></clipPath><g clip-path="url(#f14-heart-clip)">' +
      '<ellipse cx="104" cy="44" rx="74" ry="142" transform="rotate(-14 104 44)" fill="url(#f14-left)"/>' + '<ellipse cx="-30" cy="26" rx="100" ry="120" fill="url(#f14-right)"/>' +
      stroke(fibres, "#3E0C0C", 2, 0.09) + stroke(fibres, "#FFD9C8", 1.2, 0.09, ' transform="translate(0 2.6)"') +
      stroke(smoothOpen(curve(LAD, 4)), "#2A0508", 30, 0.14) + path(edge, "url(#f14-heart-edge)") + "</g>" +
      // الدهن في الأخاديد، ثم الأوعية التاجية
      fat([[-34, -98], [-70, -74], [-92, -28], [-101, 24], [-108, 74], [-84, 110]], 11, 1) + fat([[40, -102], [56, -56], [50, 0], [62, 54], [84, 104]], 10, 4) +
      '<g clip-path="url(#f14-heart-clip)">' + draw(tree(7, 0.8), VEIN) + draw(tree(0, 1), ARTERY) + "</g>" +
      // الأذينتان
      blob([[-122, -104], [-92, -132], [-54, -134], [-22, -114], [-14, -92], [-36, -80], [-62, -84], [-90, -70], [-112, -78]], [-76, -110], ATRIUM, 12, 0.2) +
      blob([[84, -96], [92, -124], [118, -132], [146, -112], [150, -78], [134, -52], [116, -62], [108, -80]], [114, -102], ATRIUM, 12, 0.2) +
      stroke("M-108 -92q10 -8 14 6M-90 -98q8 -14 18 0M-66 -98q10 -14 20 0M-42 -98q8 -8 14 2M102 -110q8 6 2 14M118 -114q10 8 4 20M134 -100q8 10 0 20", "#3A1110", 2, 0.45) +
      shine(-52, -38, 40, 17, -34, 0.6) + shine(-12, 66, 34, 11, 20, 0.28) + shine(102, -44, 11, 30, -20, 0.5) + shine(122, 40, 7, 34, -8, 0.3) + shine(-148, -50, 9, 26, 12, 0.45) + shine(-6, -196, 18, 6, -44, 0.5);
  }

  function heartOutline() {
    return smoothClosed(closedCurve(VENTRICLES)) + smoothClosed(closedCurve(RIGHT_ATRIUM)) + ribbon(curve([[-22, -60], [-32, -120], [-22, -176], [18, -212], [68, -212], [106, -182], [116, -132], [112, -80]], 4), function () { return 30; }) +
      ribbon(curve([[-116, -70], [-114, -130], [-108, -190], [-104, -244]], 4), function () { return 23; }) + ribbon(curve([[26, -58], [28, -104], [44, -144], [80, -166], [178, -182]], 4), function () { return 24; });
  }

  // ==================== العين (من الأمام) ====================

  const EYE = [900, 270];
  const IRIS = 116;
  const PUPIL = { rest: 50, wide: 80, small: 26 };
  const UPPER = curve([[-226, 26], [-180, -34], [-104, -88], [-6, -108], [92, -88], [168, -40], [218, -2]], 5);
  const LOWER = curve([[218, -2], [170, 52], [96, 88], [4, 98], [-94, 80], [-172, 48], [-226, 26]], 5);

  function eyeOpening() { return smoothClosed(UPPER.concat(LOWER.slice(1, -1))); }

  function polar(r, a) { return r1(Math.cos(a) * r) + " " + r1(Math.sin(a) * r); }

  function irisArt() {
    const rnd = random(8);
    const tones = [["#2A1206", 0.5], ["#E9B565", 0.5], ["#8C5220", 0.55], ["#F7D592", 0.38], ["#4A230C", 0.5]];
    const groups = tones.map(function () { return ""; });
    for (let i = 0; i < 260; i++) {
      const a = (i / 260) * Math.PI * 2 + rnd() * 0.02;
      const from = 24 + rnd() * 22;
      const to = 84 + rnd() * 28;
      const bend = (rnd() - 0.5) * 0.09;
      groups[Math.floor(rnd() * tones.length)] += "M" + polar(from, a) + "Q" + polar((from + to) / 2, a + bend) + " " + polar(to, a + bend * 0.3);
    }
    let crypts = "";
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + rnd() * 0.16;
      const r = 72 + rnd() * 22;
      const s = 0.03 + rnd() * 0.03;
      crypts += "M" + polar(r - 9, a) + "Q" + polar(r, a - s) + " " + polar(r + 11, a) + "Q" + polar(r, a + s) + " " + polar(r - 9, a) + "Z";
    }
    return '<circle r="' + IRIS + '" fill="url(#f14-iris)"/>' + groups.map(function (d, i) { return stroke(d, tones[i][0], i % 2 ? 1.1 : 1.6, tones[i][1]); }).join("") + path(crypts, "#2A1206", ' opacity=".35"') +
      '<circle r="' + (IRIS - 5) + '" fill="none" stroke="#1E0D05" stroke-width="13" opacity=".35"/><circle r="' + (IRIS - 1) + '" fill="none" stroke="#140803" stroke-width="5" opacity=".7"/>';
  }

  // البؤبؤ وما حوله يتمدد معاً. الرسم هنا بنصف قطر 50
  function pupilArt() {
    const rnd = random(31);
    let ruff = "";
    let folds = "";
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      ruff += "M" + polar(49, a) + "L" + polar(53 + rnd() * 2, a);
      folds += "M" + polar(55, a + 0.02) + "L" + polar(62 + rnd() * 8, a + 0.02 + (rnd() - 0.5) * 0.05);
    }
    return '<circle r="70" fill="url(#f14-collar)"/>' + stroke(folds, "#F3CB80", 1.1, 0.5) + '<circle r="53" fill="#1A0A04"/>' + stroke(ruff, "#5A3012", 1.6, 0.9) +
      // البؤبؤ وحافة العدسة خلفه
      '<circle r="50" fill="url(#f14-pupil)"/><circle r="44" fill="none" stroke="#6F93B8" stroke-width="1.4" opacity=".5"/><path d="M-31 -31A44 44 0 0 1 20 -39" fill="none" stroke="#A9CBE8" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>';
  }

  function eyeArt() {
    const open = eyeOpening();
    const rnd = random(14);
    const skin = ["#7A4A34", "#A46C50", "#C48E70", "#D9AB8D", "#E8C5AA", "#F3DBC7", "#FFF3E8"];
    const up = function (d) { return UPPER.map(function (p, i) { const t = i / (UPPER.length - 1); return [p[0] * (1 + d * 0.0006), p[1] - d * Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * t)), 0.7)]; }); };
    const down = function (d) { return LOWER.map(function (p, i) { const t = i / (LOWER.length - 1); return [p[0] * (1 + d * 0.0005), p[1] + d * Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * t)), 0.7)]; }); };
    // أوعية دقيقة في الصلبة
    let veins = "";
    [[-214, 22, 1], [-206, 34, 1], [-196, 6, 1], [206, 0, -1], [196, 18, -1], [190, -14, -1]].forEach(function (s) {
      let x = s[0];
      let y = s[1];
      veins += "M" + x + " " + y;
      for (let i = 0; i < 5; i++) {
        x += s[2] * (8 + rnd() * 9);
        y += (rnd() - 0.5) * 12;
        veins += "L" + r1(x) + " " + r1(y);
        if (i === 2) veins += "l" + r1(s[2] * 14) + " " + r1((rnd() - 0.5) * 22) + "M" + r1(x) + " " + r1(y);
      }
    });
    const lashes = function (line, from, to, count, size, dir) {
      let d = "";
      for (let i = 0; i < count; i++) {
        const t = from + (to - from) * (i / (count - 1));
        const p = pointAt(line, t);
        const lean = (t - 0.5) * 1.5 * (dir < 0 ? 1 : -1);
        const l = size * (0.75 + rnd() * 0.4);
        const tip = [p[0] + lean * l, p[1] + dir * l * (0.95 - Math.abs(lean) * 0.35)];
        const c = [p[0] + lean * l * 0.2, p[1] + dir * l * 0.62];
        d += "M" + r1(p[0] - 1.5) + " " + r1(p[1]) + "Q" + r1(c[0]) + " " + r1(c[1]) + " " + r1(tip[0]) + " " + r1(tip[1]) + "Q" + r1(c[0] + 2.4) + " " + r1(c[1]) + " " + r1(p[0] + 1.8) + " " + r1(p[1]) + "Z";
      }
      return path(d, "#1D120E");
    };
    return '<ellipse cx="-4" cy="-6" rx="262" ry="166" fill="url(#f14-skin)"/>' +
      stroke(smoothOpen(up(38)), skin[0], 5, 0.45) + stroke(smoothOpen(up(34)), skin[6], 5, 0.4) + stroke(smoothOpen(up(42)), skin[1], 14, 0.14) +
      stroke(smoothOpen(down(30)), skin[1], 5, 0.25) + stroke(smoothOpen(down(34)), skin[6], 6, 0.28) +
      stroke(smoothOpen(up(7)), skin[1], 16, 0.4) + stroke(smoothOpen(down(7)), skin[2], 14, 0.45) +
      '<clipPath id="f14-eye-clip"><path d="' + open + '"/></clipPath><g clip-path="url(#f14-eye-clip)">' + path(open, "url(#f14-sclera)") + stroke(veins, "#C2473F", 1.3, 0.42) +
      '<g transform="translate(0 -8)">' + '<circle r="' + (IRIS + 7) + '" fill="#3A2A2A" opacity=".18"/>' + irisArt() + '<g class="f14-pupil">' + pupilArt() + "</g>" +
      // لمعان القرنية
      '<circle r="' + IRIS + '" fill="url(#f14-cornea)"/><path d="M-66 -62Q-50 -84 -22 -88L-14 -52Q-38 -48 -50 -32Z" fill="#FFFFFF" opacity=".88"/><path d="M-10 -89L4 -88L10 -54L-3 -54Z" fill="#FFFFFF" opacity=".6"/><ellipse cx="50" cy="54" rx="20" ry="8" transform="rotate(-42 50 54)" fill="#FFFFFF" opacity=".28"/></g>' +
      // اللحيمة في زاوية العين
      '<path d="M-228 26Q-206 6 -186 16Q-176 28 -190 38Q-210 42 -228 26Z" fill="#D98A80"/><ellipse cx="-203" cy="24" rx="9" ry="6" fill="#F4C3B8" opacity=".8"/>' +
      stroke(smoothOpen(UPPER), "#120A10", 52, 0.1) + stroke(smoothOpen(UPPER), "#120A10", 30, 0.16) + stroke(smoothOpen(UPPER), "#120A10", 12, 0.25) + stroke(smoothOpen(LOWER), "#5A2E28", 16, 0.12) + "</g>" +
      stroke(smoothOpen(LOWER), "#E2A393", 6, 0.9) + stroke(smoothOpen(LOWER), "#FFFFFF", 1.8, 0.55) + stroke(smoothOpen(UPPER), "#2A1713", 7, 0.92) +
      lashes(UPPER, 0.14, 0.97, 52, 40, -1) + lashes(LOWER, 0.05, 0.8, 34, 17, 1);
  }

  // ==================== جذع الدماغ والحبل الشوكي ====================

  const NEURAL = ["#4A3A34", "#80695C", "#AE9584", "#CDB7A5", "#E3D2C2", "#F2E7DB", "#FFFCF7"];
  const AXIS = curve([[392, 84], [384, 130], [378, 200], [368, 270], [362, 330], [364, 470], [374, 660], [370, 850], [360, 1010], [356, 1130]], 5);

  function axisWidth(t) {
    const y = pointAt(AXIS, t)[1];
    const bump = function (c, s, h) { return h * Math.exp(-Math.pow((y - c) / s, 2)); };
    return (23 + bump(100, 34, 14) + bump(182, 40, 25) + bump(272, 34, 9) + bump(410, 60, 5) + bump(925, 70, 5)) * (y > 1030 ? Math.sqrt(Math.max(0.01, 1 - Math.pow((y - 1030) / 101, 2))) : 1);
  }

  // مناطق المنشأ على الحبل: القسم الوسطي (ودي)، والجزء السفلي (جار ودي)
  function axisSpan(y0, y1) { return AXIS.filter(function (p) { return p[1] >= y0 && p[1] <= y1; }); }

  function axisX(y) {
    const p = AXIS.find(function (q) { return q[1] >= y; });
    return p[0];
  }

  const MID = [500, 850];
  const LOW = [960, 1090];

  function axisArt() {
    const cb = [[350, 158], [322, 134], [282, 124], [242, 134], [214, 162], [208, 198], [224, 230], [256, 248], [292, 250], [322, 262], [346, 244], [354, 206]];
    let leaves = "";
    for (let i = 0; i < 15; i++) {
      const a = Math.PI * (0.62 + (i / 14) * 0.8);
      const c = [344, 200];
      const e = [c[0] + Math.cos(a) * 128, c[1] - Math.sin(a) * 82];
      leaves += "M" + c.join(" ") + "Q" + r1((c[0] + e[0]) / 2) + " " + r1((c[1] + e[1]) / 2 - 12 + i * 1.7) + " " + r1(e[0]) + " " + r1(e[1]);
    }
    const cbEdge = smoothClosed(closedCurve(cb));
    // حلقات القطع والجذور على جانبي الحبل
    let rings = "";
    const roots = [];
    for (let y = 338, i = 0; y < 1085; y += 25, i++) {
      const x = axisX(y);
      const near = AXIS.findIndex(function (p) { return p[1] >= y; });
      const w = axisWidth(near / (AXIS.length - 1));
      rings += "M" + r1(x - w * 0.92) + " " + (y - 3) + "Q" + r1(x) + " " + (y + 7) + " " + r1(x + w * 0.92) + " " + (y - 3);
      [-1, 1].forEach(function (s) { roots.push(curve([[x + s * w * 0.5, y - 8], [x + s * (w + 8), y + 2], [x + s * (w + 24), y + 13]], 4)); });
    }
    const body = layered(16, NEURAL, 0.1, 0.92, function (f, t) {
      return ribbon(AXIS.map(function (p) { return [p[0] - 7 * t, p[1]]; }), axisWidth, 0.1 + 0.9 * f);
    });
    return '<g transform="translate(6 9)" opacity=".2" filter="url(#f14-soft)">' + path(ribbon(AXIS, axisWidth) + cbEdge, "#0B1B2B") + "</g>" +
      layered(5, NEURAL, 0.12, 0.8, function (f) { return roots.map(function (l) { return ribbon(l, function (t) { return 5 - 1.6 * t; }, 0.25 + 0.75 * f); }).join(""); }) +
      blob(cb, [282, 180], NEURAL, 12, 0.2, 0.08, 0.8) + '<clipPath id="f14-cb-clip"><path d="' + cbEdge + '"/></clipPath><g clip-path="url(#f14-cb-clip)">' + stroke(leaves, NEURAL[0], 3, 0.5) + stroke(leaves, NEURAL[6], 2, 0.5, ' transform="translate(1 4)"') + "</g>" +
      body + stroke(rings, NEURAL[1], 1.8, 0.45) + stroke(rings, NEURAL[6], 1.6, 0.5, ' transform="translate(0 2.6)"') + stroke("M352 152Q388 164 416 152M346 238Q382 250 404 234M362 120Q390 128 418 116", NEURAL[0], 2.4, 0.4) +
      stroke(smoothOpen(offsetLine(axisSpan(300, 1070), 5)), NEURAL[1], 1.6, 0.4);
  }

  // ==================== المسارات العصبية ====================

  const SYSTEMS = ["sy", "pa"];
  const CHAIN = [536, 598, 660, 722, 784, 846];

  const NERVES = (function () {
    const right = 470;
    const left = 272;
    const top = [456, 404];
    const sy = [];
    CHAIN.forEach(function (y) {
      const x = axisX(y - 26);
      sy.push(curve([[x + 8, y - 26], [x + 44, y - 18], [right, y]], 4));
      sy.push(curve([[x - 8, y - 26], [x - 44, y - 18], [left, y]], 4));
    });
    const chainLeft = curve([[left, 846], [left - 2, 690], [left, 536]], 5);
    const chainRight = curve([[right, 846], [right + 2, 690], [right, 536], [464, 470], top], 5);
    const heart = [
      curve([[right, 536], [560, 566], [660, 640], [752, 724], [840, 752]], 5),
      curve([[right, 598], [560, 634], [660, 706], [744, 764], [812, 796]], 5),
      curve([[right, 660], [560, 704], [650, 770], [736, 812], [796, 850]], 5)
    ];
    const eye = [curve([top, [520, 360], [590, 338], [650, 312], [690, 296]], 5)];
    const pEye = [curve([[404, 112], [480, 128], [548, 172], [604, 220]], 5), curve([[604, 220], [640, 236], [684, 268]], 5), curve([[604, 220], [650, 226], [700, 244]], 5)];
    const pHeart = [
      curve([[384, 272], [440, 320], [520, 420], [610, 520], [710, 620], [796, 700]], 5),
      curve([[796, 700], [830, 730], [870, 770]], 5), curve([[796, 700], [806, 740], [812, 772]], 5)
    ];
    const pLow = [
      curve([[362, 980], [410, 1010], [470, 1070], [520, 1096]], 5), curve([[360, 1016], [410, 1046], [470, 1082], [520, 1096]], 5), curve([[358, 1052], [410, 1078], [468, 1096], [520, 1096]], 5),
      curve([[520, 1096], [566, 1106], [604, 1138]], 5), curve([[520, 1096], [556, 1124], [576, 1168]], 5), curve([[520, 1096], [576, 1094], [626, 1106]], 5)
    ];
    return {
      sy: { lines: sy.concat([chainLeft, chainRight], heart, eye), knots: CHAIN.map(function (y) { return [right, y, 11]; }).concat(CHAIN.map(function (y) { return [left, y, 11]; }), [[top[0], top[1], 13]]) },
      pa: { lines: pEye.concat(pHeart, pLow), knots: [[604, 220, 11], [796, 700, 11], [520, 1096, 11]] }
    };
  })();

  const NERVE_COLORS = {
    sy: ["#4A1210", "#8A2B28", "#C84B4B", "#E27A5C", "#F2A877", "#FBD3AC", "#FFF3E2"],
    pa: ["#08283F", "#114A70", "#1D6FA5", "#3F96BE", "#74BDD6", "#B0DEEA", "#EFFBFF"]
  };

  function nerveArt(id) {
    const n = NERVES[id];
    const c = NERVE_COLORS[id];
    const all = n.lines.map(smoothOpen).join("");
    const span = id === "sy" ? [MID] : [LOW, [96, 290]];
    const zone = span.map(function (s) {
      const part = axisSpan(s[0], s[1]);
      return ribbon(part, function (t) { return axisWidth((AXIS.indexOf(part[0]) + t * (part.length - 1)) / (AXIS.length - 1)) * 0.96; });
    }).join("");
    return '<g class="f14-nerve" data-sys="' + id + '">' + path(zone, c[2], ' class="f14-zone"') + '<g class="f14-halo">' + stroke(all, c[2], 20, 0.16) + stroke(all, c[3], 12, 0.26) + "</g>" +
      stroke(all, "#0B1B2B", 7, 0.14, ' transform="translate(2 4)"') + layered(5, c, 0.18, 0.78, function (f) { return n.lines.map(function (l) { return ribbon(l, function () { return 3.6; }, 0.2 + 0.8 * f); }).join(""); }) +
      n.knots.map(function (k) {
        return blob([[k[0] - k[2], k[1]], [k[0] - k[2] * 0.6, k[1] - k[2] * 1.2], [k[0] + k[2] * 0.6, k[1] - k[2] * 1.2], [k[0] + k[2], k[1]], [k[0] + k[2] * 0.6, k[1] + k[2] * 1.2], [k[0] - k[2] * 0.6, k[1] + k[2] * 1.2]], [k[0] - 3, k[1] - 4], c, 7, 0.15, 0.1, 0.9);
      }).join("") + '<path class="f14-signal" d="' + all + '"/></g>';
  }

  // ==================== بناء الرسم ====================

  const HEART = { x: 916, y: 868, k: 1.08 };

  function stop(at, color, opacity) { return '<stop offset="' + at + '" stop-color="' + color + '"' + (opacity === undefined ? "" : ' stop-opacity="' + opacity + '"') + "/>"; }

  function radial(id, stops, at) { return '<radialGradient id="f14-' + id + '"' + (at || "") + ">" + stops + "</radialGradient>"; }

  function defs() {
    return "<defs>" + radial("shine", stop(0, "#FFFFFF", 0.95) + stop(0.4, "#FFFFFF", 0.4) + stop(1, "#FFFFFF", 0)) +
      radial("left", stop(0, "#E9A08C", 0.6) + stop(0.55, "#B24A41", 0.22) + stop(1, "#B24A41", 0), ' cx=".42" cy=".35"') + radial("right", stop(0, "#F0B19E", 0.35) + stop(1, "#C05A4C", 0), ' cx=".4" cy=".3"') +
      radial("heart-edge", stop(0.55, "#22060A", 0) + stop(1, "#22060A", 0.5), ' cx=".44" cy=".42" r=".62"') +
      radial("iris", stop(0.2, "#C98F42") + stop(0.45, "#A8692A") + stop(0.75, "#7C4718") + stop(1, "#3A1C0A")) + radial("collar", stop(0.72, "#D59A4B") + stop(0.86, "#B87A34", 0.7) + stop(1, "#A8692A", 0)) +
      radial("pupil", stop(0, "#0D1420") + stop(0.7, "#04060A") + stop(1, "#000000")) + radial("cornea", stop(0, "#FFFFFF", 0) + stop(0.75, "#FFFFFF", 0) + stop(1, "#BFD9EE", 0.28), ' cx=".5" cy=".6"') +
      radial("sclera", stop(0, "#FFFFFF") + stop(0.55, "#F7F2EF") + stop(0.82, "#E3D3CC") + stop(1, "#C4A39A"), ' cx=".5" cy=".5" r=".56"') +
      radial("skin", stop(0.4, "#DDB093") + stop(0.7, "#D3A285", 0.85) + stop(1, "#C48E70", 0)) +
      '<filter id="f14-soft" x="-20%" y="-10%" width="140%" height="125%"><feGaussianBlur stdDeviation="9"/></filter></defs>';
  }

  function svg(body, extra) { return '<svg class="f14-svg" viewBox="0 0 ' + W + " " + H + '"' + (extra || ' aria-hidden="true"') + ">" + body + "</svg>"; }

  function artHtml() {
    return "<div>" + svg(defs() + '<g class="f14-part" data-part="path">' + axisArt() + SYSTEMS.map(nerveArt).join("") + '</g><g class="f14-part" data-part="eye" transform="translate(' + EYE.join(" ") + ')">' + eyeArt() + "</g>") + "</div>" +
      '<div class="f14-part f14-heart" data-part="heart">' + svg('<g transform="translate(' + HEART.x + " " + HEART.y + ") scale(" + HEART.k + ')">' + heartArt() + "</g>") + "</div>";
  }

  // ---------- التسميات ومناطق الضغط ----------

  const PART = { heart: 2, eye: 3, path: 4 };

  function text(cls, x, y, content) { return '<text class="' + cls + '" x="' + x + '" y="' + y + '" dy=".32em">' + content + "</text>"; }

  function leader(points) {
    const d = "M" + points.map(function (p) { return p.join(" "); }).join("L");
    const tip = points[points.length - 1];
    return '<path class="f14-line-halo" d="' + d + '"/><path class="f14-line" d="' + d + '"/><circle class="f14-tip" cx="' + tip[0] + '" cy="' + tip[1] + '" r="6"/>';
  }

  // نبضات مخطط القلب: كل نبضة بعرض 150
  function tracePath() {
    let d = "M0 0";
    for (let i = 0; i < 5; i++) d += "h34q9 -13 18 0h10l6 6 9 -46 10 62 8 -22h12q13 -20 26 0H" + 150 * (i + 1);
    return d;
  }

  function overlayHtml() {
    const hit = function (part, d, move) {
      return '<g class="f14-hit" data-hotspot="' + PART[part] + '" data-part="' + part + '"' + (move ? ' transform="' + move + '"' : "") + '><path class="f14-glow" d="' + d + '"/><path class="f14-area" d="' + d + '"/></g>';
    };
    const nerves = SYSTEMS.map(function (id) { return NERVES[id].lines.map(smoothOpen).join(""); }).join("");
    const mark = function (part, name, x, y, line) {
      const w = name.length * 21 + 24;
      return '<g class="f14-mark" data-hotspot="' + PART[part] + '" data-part="' + part + '" role="button" tabindex="0" aria-label="' + name + '">' + leader(line) + '<rect class="f14-area" x="' + (x - w / 2) + '" y="' + (y - 38) + '" width="' + w + '" height="76"/>' + text("dg-label", x, y, name) + "</g>";
    };
    return "<div>" + svg('<g class="f14-hit f14-wires" data-hotspot="4" data-part="path"><path class="f14-area" d="' + nerves + '"/></g>' + hit("path", ribbon(AXIS, axisWidth)) +
      hit("eye", eyeOpening(), "translate(" + EYE.join(" ") + ")") + hit("heart", heartOutline(), "translate(" + HEART.x + " " + HEART.y + ") scale(" + HEART.k + ")") +
      '<g class="f14-origin" data-sys="pa">' + text("dg-label", 170, 44, "بعض مناطق") + text("dg-label", 170, 90, "الدماغ") + text("dg-label", 148, 1006, "الجزء السفلي") + text("dg-label", 148, 1052, "للحبل الشوكي") + "</g>" +
      '<g class="f14-origin" data-sys="sy">' + text("dg-label", 128, 650, "القسم") + text("dg-label", 128, 696, "الوسطي من") + text("dg-label", 128, 742, "الحبل الشوكي") + "</g>" +
      '<g class="f14-notes">' + leader([[654, 96], [728, 96], [886, 258]]) + text("dg-label f14-small", 590, 96, "البؤبؤ") + leader([[1080, 604], [992, 640]]) + text("dg-label f14-small", 1126, 590, "الأبهر") + "</g>" +
      mark("eye", "العين", 1130, 96, [[1086, 124], [1030, 262]]) + mark("heart", "القلب", 1130, 1062, [[1076, 1046], [1022, 984]]) + mark("path", "المسار العصبي", 598, 938, [[508, 908], [470, 846]]) +
      '<g class="f14-read">' + text("f14-state f14-eye-state", EYE[0], 446, "") + text("f14-tagline", EYE[0], 488, TAG) + text("f14-state f14-heart-state", HEART.x, 1138, "") + "</g>", ' role="group" aria-label="محاكي الجهاز العصبي الودي وجار الودي"') + "</div>" +
      '<svg class="f14-trace" viewBox="0 -50 450 80" aria-hidden="true"><g><path d="' + tracePath() + '"/></g></svg>';
  }

  // ==================== التنسيق ====================

  const CSS = `
.diagram.has-f14 { --sy: #B53C3C; --pa: #1D6FA5; }
[data-theme="dark"] .diagram.has-f14 { --sy: #F29A8C; --pa: #7DBDE8; }
.diagram.has-f14 .diagram-view { aspect-ratio: 1200 / 1270; }
.f14 { container-type: size; width: 100%; height: 100%; display: grid; place-items: center; }
.f14-art { position: relative; width: 100%; width: min(100cqw, 94.488cqh); aspect-ratio: 1200 / 1270; --now: var(--sy); }
.f14-art[data-mode="pa"] { --now: var(--pa); }
.f14-art > div { position: absolute; inset: 0; }
.f14-svg { display: block; width: 100%; height: 100%; overflow: visible; }
.f14-heart { transform-origin: 78% 66%; pointer-events: none; }
.f14-pupil { transition: transform 1.3s cubic-bezier(.3, .1, .2, 1); }
.f14-svg text { font-family: var(--font); font-size: 40px; font-weight: 600; text-anchor: middle; direction: rtl; fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 8px; stroke-linejoin: round; pointer-events: none; }
.f14-svg text.f14-small { font-size: 35px; font-weight: 500; fill: var(--muted); }
.f14-svg text.f14-state { font-size: 42px; font-weight: 700; fill: var(--now); }
.f14-svg text.f14-tagline { font-size: 32px; font-weight: 500; fill: var(--muted); }
.f14-origin { transition: opacity .3s; }
.f14-svg .f14-origin[data-sys="sy"] text { font-size: 37px; fill: var(--sy); }
.f14-svg .f14-origin[data-sys="pa"] text { font-size: 37px; fill: var(--pa); }
.f14-part, .f14-mark, .f14-nerve, .f14-notes, .f14-read, .f14-trace { transition: opacity .3s; }
.f14-zone { opacity: 0; transition: opacity .3s; mix-blend-mode: multiply; }
.f14-halo, .f14-signal { opacity: 0; }
.f14-nerve.is-off { opacity: .2; }
.f14-origin.is-off { opacity: .45; }
.f14-nerve.is-live .f14-zone { opacity: .5; }
.f14-nerve.is-live .f14-halo { opacity: 1; }
.f14-signal { fill: none; stroke: #FFFFFF; stroke-width: 5.5; stroke-linecap: round; stroke-dasharray: 1 47; }
.f14-nerve.is-live .f14-signal { opacity: .95; animation: f14-run 1s linear infinite; }
.f14-nerve[data-sys="pa"].is-live .f14-signal { animation-duration: 1.8s; }
@keyframes f14-run { from { stroke-dashoffset: 48; } to { stroke-dashoffset: 0; } }
.f14-trace { position: absolute; left: 60.5%; top: 92%; width: 32%; height: 6.6%; }
.f14-trace path { fill: none; stroke: var(--now); stroke-width: 4; stroke-linejoin: round; stroke-linecap: round; }
.f14-hit, .f14-mark { cursor: pointer; }
.f14-mark:focus { outline: none; }
.f14-mark:focus-visible text { text-decoration: underline; }
.f14-area { fill: transparent; pointer-events: all; }
.f14-wires .f14-area { fill: none; stroke: transparent; stroke-width: 34; pointer-events: stroke; }
.f14-glow { fill: none; stroke: #22D3F5; stroke-width: 8; stroke-linejoin: round; opacity: 0; pointer-events: none; transition: opacity .2s; }
@media (hover: hover) { .f14-hit:hover .f14-glow { opacity: .4; } }
.f14-hit.is-on .f14-glow { opacity: .9; }
.f14-hit[data-part="heart"].is-on .f14-glow, .f14-hit[data-part="heart"]:hover .f14-glow { opacity: 0; }
.f14-heart.is-on { filter: drop-shadow(0 0 5px #22D3F5) drop-shadow(0 0 2px #22D3F5); }
.f14-line-halo { fill: none; stroke: var(--bg); stroke-width: 8; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
.f14-line { fill: none; stroke: var(--text); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.f14-tip { fill: var(--text); stroke: var(--bg); stroke-width: 2.5; }
.f14-notes { pointer-events: none; }
.f14-notes .f14-line { stroke: var(--muted); stroke-width: 2.5; }
.f14-notes .f14-tip { fill: var(--muted); }
.f14-svg .f14-mark.is-on text { fill: var(--accent); }
.f14-mark.is-on .f14-line { stroke: var(--accent); stroke-width: 4.5; }
.f14-mark.is-on .f14-tip { fill: var(--accent); }
.f14-part.is-dim { opacity: .25; }
.f14-mark.is-dim { opacity: .45; }
.labels-hidden .f14-mark path, .labels-hidden .f14-mark circle, .labels-hidden .f14-notes path, .labels-hidden .f14-notes circle { visibility: hidden; }

.f14-switch, .f14-panel { font-size: 15px; line-height: 1.7; }
.f14-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 12px 14px; }
.f14-switch button, .f14-row button { min-height: 44px; border: 1px solid var(--border); border-radius: 12px; background: var(--card); color: var(--text); font-size: 15px; line-height: 1.5; }
.f14-switch button { padding: 8px 6px; border-width: 2px; }
.f14-switch strong { display: block; font-size: 16px; }
.f14-switch button[data-f14="sy"][aria-pressed="true"] { background: #B53C3C; border-color: #B53C3C; color: #FFFFFF; }
.f14-switch button[data-f14="pa"][aria-pressed="true"] { background: #1D6FA5; border-color: #1D6FA5; color: #FFFFFF; }
@media (hover: hover) { .f14-switch button:not([aria-pressed="true"]):hover, .f14-row button:not([aria-pressed="true"]):hover { background: var(--mint); } }
.f14-panel { padding: 12px 14px 14px; border-block-start: 1px solid var(--border); }
.f14-panel dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 0; }
.f14-panel dt { color: var(--muted); }
.f14-panel dd { margin: 0; }
.f14-row { display: flex; flex-wrap: wrap; gap: 6px; margin-block-end: 10px; }
.f14-row button { padding: 4px 12px; }
.f14-row button[aria-pressed="true"] { background: var(--primary); border-color: var(--primary); color: var(--on-primary); font-weight: 600; }
.f14-compare { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; margin-block-start: 12px; }
.f14-compare h3 { font-size: 16px; padding-block-end: 6px; border-block-end: 3px solid; }
.f14-compare h3:nth-of-type(1) { color: var(--sy); }
.f14-compare h3:nth-of-type(2) { color: var(--pa); }
.f14-compare p { margin: 0; padding-block: 8px; border-block-end: 1px solid var(--border); }
.f14-compare p span { display: block; color: var(--muted); font-size: 13px; }
.f14-source { grid-column: 1 / -1; margin: 0; text-align: center; color: var(--muted); font-size: 13px; }
.is-presenting[data-kind="text"] .f14-switch, .is-presenting[data-kind="text"] .f14-panel { display: none; }
.is-presenting[data-kind="diagram"] .diagram.has-f14 .diagram-view { aspect-ratio: auto; height: max(400px, calc(100dvh - 400px)); }
@media (prefers-reduced-motion: reduce) { .f14 * { animation: none !important; transition: none !important; } }
.f14-art.is-paused .f14-signal { animation-play-state: paused; }
`;

  function addStyle() {
    if (document.getElementById("f14-style")) return;
    const el = document.createElement("style");
    el.id = "f14-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  // ==================== نصوص الكتاب ====================

  const lesson = window.CHAPTER1_DATA.lessons.find(function (l) { return l.diagramRef === FIG; });
  const table = lesson.comparisons.find(function (c) { return c.id === "cmp-sympathetic-parasympathetic"; });

  function cell(aspect, i) { return table.rows.find(function (r) { return r.aspect === aspect; }).values[i]; }

  function buildLabels() {
    const terms = ["Sympathetic nervous System", "Parasympathetic nervous System"];
    const speak = function (term) {
      const t = lesson.englishTerms.find(function (e) { return e.term === term; });
      return t ? t.speak : term;
    };
    return table.columns.map(function (name, i) {
      return {
        label: name,
        desc: "مجموعة من الأعصاب الدقيقة، تتفرع من " + cell("المنشأ", i) + ".",
        function: cell("الوظيفة", i) + "، مثل " + cell("مثال", i) + ".",
        term: terms[i], speak: speak(terms[i]), textbookBased: true
      };
    }).concat([
      {
        label: "القلب",
        desc: "عضو عضلي يضخ الدم إلى الجسم. يظهر في الرسم البطينان والأذينان والأبهر، والأوعية التاجية على سطحه.",
        function: "ينظم الجهاز العصبي الذاتي ضربات القلب تلقائياً. الودي: زيادة ضربات القلب. جار الودي: تقليل معدل ضربات القلب.",
        term: null, speak: null, textbookBased: false
      },
      {
        label: "العين",
        desc: "يظهر في الرسم البؤبؤ، وهو الفتحة الداكنة التي يدخل منها الضوء، وحوله القزحية الملونة.",
        function: "الودي: توسع بؤبؤ العين، وهو مثال الكتاب. جار الودي: تضيق بؤبؤ العين، ولا يذكره الكتاب بالنص.",
        term: null, speak: null, textbookBased: false
      },
      {
        label: "المسار العصبي",
        desc: "الجهاز العصبي الذاتي مكون من مجموعة من الألياف تتصل بها عقد عصبية، يمتد جنباً إلى جنب مع الجهاز العصبي المحيطي، ويتصل بالجهاز العصبي المركزي.",
        function: "يتفرع الودي من " + cell("المنشأ", 0) + ". ويتفرع جار الودي من " + cell("المنشأ", 1) + ".",
        term: "Autonomic Nervous System", speak: speak("Autonomic Nervous System"), textbookBased: true
      }
    ]);
  }

  const MODES = {
    sy: { i: 0, other: "(العطوف / السمبثاوي)", mood: "حالة الخطر والخوف", rate: 2.1, pupil: PUPIL.wide, pulse: "معدل النبض: مرتفع", eye: "توسع بؤبؤ العين" },
    pa: { i: 1, other: "(الباراسمبثاوي)", mood: "حالة الراحة والهدوء", rate: 0.85, pupil: PUPIL.small, pulse: "معدل النبض: هادئ / طبيعي", eye: "تضيق بؤبؤ العين" }
  };

  // ==================== التركيب داخل الموقع ====================

  let cache = null; // الرسم ثابت، فيُبنى مرة واحدة

  // إن رُسمت الأزرار قبل تحميل هذا الملف، نضيف أزرار القلب والعين والمسار
  function addMissingChips(figure, labels) {
    const chips = figure.parentElement.querySelector(".chips");
    if (!chips) return;
    for (let i = chips.children.length; i < labels.length; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.dataset.action = "hotspot";
      b.dataset.hotspot = i;
      b.setAttribute("aria-pressed", "false");
      b.textContent = labels[i].label;
      chips.appendChild(b);
    }
  }

  function mountFigure(mount) {
    addStyle();
    if (!cache) cache = artHtml() + overlayHtml();
    mount.innerHTML = '<div class="f14"><div class="f14-art">' + cache + "</div></div>";
    const root = mount.firstElementChild;
    const art = root.firstElementChild;
    const figure = mount.closest(".diagram");
    figure.classList.add("has-f14");
    addMissingChips(figure, window.CHAPTER1_DATA.hotspots[FIG].labels);

    figure.querySelectorAll(".f14-switch, .f14-panel").forEach(function (el) { el.remove(); });
    const switcher = document.createElement("div");
    switcher.className = "f14-switch";
    switcher.setAttribute("role", "group");
    switcher.setAttribute("aria-label", "اختيار الجهاز العصبي");
    switcher.innerHTML = SYSTEMS.map(function (id) {
      const m = MODES[id];
      return '<button type="button" data-f14="' + id + '"><strong>' + esc(table.columns[m.i]) + "</strong>" + m.other + "<br>" + m.mood + "</button>";
    }).join("") + '<p class="f14-source">للاطلاع — محاكاة توضيحية لنص صفحة ٨</p>';
    figure.querySelector(".diagram-view").before(switcher);
    const panel = document.createElement("div");
    panel.className = "f14-panel";
    figure.querySelector(".diagram-tools").after(panel);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const view = { mode: "sy", focus: null, compare: false, paused: false };

    // ---------- النبض ----------
    // نبضة واحدة في الثانية، وتتغير السرعة مع الجهاز المختار بلا قفزة

    const beats = still ? [] : [
      root.querySelector(".f14-heart").animate([
        { transform: "scale(1)", offset: 0, easing: "ease-in" }, { transform: "scale(.985)", offset: 0.1, easing: "ease-in-out" }, { transform: "scale(.93) rotate(-1.4deg)", offset: 0.3, easing: "ease-out" },
        { transform: "scale(1.022)", offset: 0.56, easing: "ease-in-out" }, { transform: "scale(1)", offset: 0.78 }, { transform: "scale(1)", offset: 1 }
      ], { duration: 1000, iterations: Infinity }),
      root.querySelector(".f14-trace g").animate([{ transform: "translateX(0)" }, { transform: "translateX(-150px)" }], { duration: 1000, iterations: Infinity })
    ];

    // ---------- العرض ----------

    function paint() {
      const m = MODES[view.mode];
      art.dataset.mode = view.mode;
      art.classList.toggle("is-paused", view.paused);
      switcher.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.f14 === view.mode)); });
      root.querySelectorAll(".f14-nerve, .f14-origin").forEach(function (el) {
        el.classList.toggle("is-live", el.dataset.sys === view.mode);
        el.classList.toggle("is-off", el.dataset.sys !== view.mode);
      });
      root.querySelector(".f14-pupil").style.transform = "scale(" + m.pupil / 50 + ")";
      root.querySelector(".f14-heart-state").textContent = m.pulse;
      root.querySelector(".f14-eye-state").textContent = m.eye;
      root.querySelector(".f14-tagline").style.display = view.mode === "pa" ? "" : "none";
      beats.forEach(function (a) {
        a.updatePlaybackRate(m.rate);
        if (view.paused) a.pause();
        else if (a.playState === "paused") a.play();
      });
      root.querySelectorAll(".f14-part, .f14-hit, .f14-mark").forEach(function (el) {
        const on = el.dataset.part === view.focus;
        el.classList.toggle("is-on", on);
        el.classList.toggle("is-dim", view.focus !== null && !on);
      });
      paintPanel();
    }

    function paintPanel() {
      const active = document.activeElement;
      const key = active && panel.contains(active) ? active.dataset.f14 : null;
      const i = MODES[view.mode].i;
      panel.innerHTML = '<div class="f14-row"><button type="button" data-f14="compare" aria-pressed="' + view.compare + '">مقارنة متجاورة</button>' +
        (still ? "" : '<button type="button" data-f14="pause" aria-pressed="' + view.paused + '">إيقاف الحركة</button>') +
        (view.focus ? '<button type="button" data-f14="all">إظهار الشكل كاملاً</button>' : "") + "</div>" + (view.compare
        ? '<div class="f14-compare">' + table.columns.map(function (c) { return "<h3>" + esc(c) + "</h3>"; }).join("") + table.rows.map(function (r) {
          return r.values.map(function (v) { return "<p><span>" + esc(r.aspect) + "</span>" + esc(v) + "</p>"; }).join("");
        }).join("") + "</div>"
        : "<dl>" + ["المنشأ", "الوظيفة", "مثال"].map(function (a) { return "<dt>" + a + "</dt><dd>" + esc(cell(a, i)) + "</dd>"; }).join("") + "</dl>");
      if (key !== null) (panel.querySelector('[data-f14="' + key + '"]') || panel.querySelector("button")).focus({ preventScroll: true });
    }

    // التسميتان 0 و1 للجهازين، وما بعدهما للأعضاء
    function choose(index) {
      if (index < 2) {
        view.mode = SYSTEMS[index];
        view.focus = null;
      } else view.focus = Object.keys(PART).find(function (k) { return PART[k] === index; });
      paint();
    }

    // ---------- الأحداث ----------

    root.addEventListener("click", function (event) {
      const el = event.target.closest("[data-hotspot]");
      if (!el) return;
      // app.js يتجاهل الضغطة إذا كانت سحباً، فنقرأ النتيجة بعده
      setTimeout(function () {
        if (root.isConnected && el.classList.contains("is-selected")) choose(Number(el.dataset.hotspot));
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
      const el = event.target.closest(".f14-mark");
      if (!el || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      window.BioApp.selectHotspot(Number(el.dataset.hotspot));
      choose(Number(el.dataset.hotspot));
    });

    switcher.addEventListener("click", function (event) {
      const b = event.target.closest("button");
      if (!b) return;
      const index = SYSTEMS.indexOf(b.dataset.f14);
      window.BioApp.selectHotspot(index);
      choose(index);
    });

    panel.addEventListener("click", function (event) {
      const b = event.target.closest("[data-f14]");
      if (!b) return;
      if (b.dataset.f14 === "compare") view.compare = !view.compare;
      else if (b.dataset.f14 === "pause") view.paused = !view.paused;
      else view.focus = null;
      paint();
    });

    paint();
  }

  // ==================== التسجيل ====================

  if (!window.CHAPTER1_DATA.hotspots[FIG]) {
    window.CHAPTER1_DATA.hotspots[FIG] = { caption: lesson.diagramCaption, status: lesson.diagramStatus, page: "8", labels: buildLabels() };
  }

  function register() { window.BioApp.registerDiagram(FIG, mountFigure); }

  // يعمل مع defer أو بدونه
  if (window.BioApp) register();
  else document.addEventListener("DOMContentLoaded", register);
})();
