/*
 * diagrams/fig1-4.js | شكل (١-٤) الوصلة العصبية - العضلية (للاطلاع)
 *                      + الوصلة العصبية + القوس الإنعكاسي ومراكز الأفعال
 *
 * يُضاف إلى index.html بعد سطر app.js. السطر جاهز في index-line-fig1-4.txt
 *
 * التبويب الأول يتبع شكل صفحة ٩ بتسمياته المطبوعة، ومنها "النخاع المستطيل".
 * التبويبان الآخران رسمان توضيحيان لنص الصفحة نفسها، وتضاف بطاقاتهما من هذا الملف
 * من دون تعديل data.js. ما ليس في نص الكتاب يحمل شارة "(شرح توضيحي مختصر)".
 * الرسم كله متجهات، بلا صور خارجية. مساحة الرسم 1200 × 900.
 */
(function () {
  "use strict";

  const FIG = "fig1-4";
  const W = 1200;
  const H = 900;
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
    return '<g transform="translate(' + c[0] + " " + c[1] + ')"><ellipse rx="' + (r + 6) + '" ry="' + (r + 5) + '" fill="url(#f15-halo)"/>' +
      '<ellipse rx="' + (r + 1.2) + '" ry="' + r + '" fill="#1B0B3A"/><ellipse rx="' + r + '" ry="' + (r - 1.2) + '" fill="#B79ADF"/><ellipse rx="' + (r - 1.6) + '" ry="' + (r - 2.8) +
      '" fill="url(#f15-nuc)"/>' + chromatin + '<ellipse rx="' + (r - 0.6) + '" ry="' + (r - 1.8) + '" fill="none" stroke="#1B0B3A" stroke-width="1.6" stroke-dasharray="1.4 4.6" opacity=".8"/>' +
      '<g transform="translate(4 3)"><circle r="7.5" fill="url(#f15-core)" stroke="#33071F" stroke-width="1"/><ellipse cx="-2.4" cy="-3" rx="2.6" ry="1.5" fill="#FFFFFF" opacity=".75"/></g>' +
      '<ellipse cx="-6" cy="-9" rx="9" ry="4.6" transform="rotate(-24 -6 -9)" fill="url(#f15-gloss)" opacity=".8"/></g>';
  }

  function points(text) {
    const n = text.split(" ").map(Number);
    const out = [];
    for (let i = 0; i < n.length; i += 2) out.push([n[i], n[i + 1]]);
    return out;
  }

  // ==================== ألوان مشتركة ====================

  const BLUE = ["#1C2A55", "#2F4684", "#4A69AE", "#6C8FD0", "#93B2E6", "#B9D0F4", "#DCE9FC"];
  const VIOLET = ["#33184F", "#5A3283", "#8154AE", "#A57CCB", "#C5A4E0", "#DFCBF0", "#F6EEFC"];
  const GOLD = ["#4F330B", "#8A611C", "#BD9038", "#DBB45F", "#EBCF8C", "#F6E4B8", "#FFF9E8"];
  const NERVE = ["#1E1F55", "#3A3C8C", "#5A5DB4", "#7F83CE", "#A6AAE2", "#CDD0F2", "#F1F2FE"];
  const MUSCLE = ["#3D0C0F", "#7A2023", "#AE3B39", "#CF5E55", "#E48878", "#F3B5A4", "#FDE3D9"];
  const SKIN = ["#7A4A34", "#A86F52", "#C89072", "#DCAD8E", "#EAC7AB", "#F4DDC8", "#FFF4EA"];
  const SENSE = ["#08283F", "#114A70", "#1D6FA5", "#3F96BE", "#74BDD6", "#B0DEEA", "#EFFBFF"];
  const MOTOR = ["#4A1210", "#8A2B28", "#C84B4B", "#E27A5C", "#F2A877", "#FBD3AC", "#FFF3E2"];

  function tubes(list, colors, count) {
    return layered(count || 10, colors, 0.1, 0.9, function (f) {
      return list.map(function (b) { return ribbon(b.line, b.width, 0.12 + 0.88 * f); }).join("");
    });
  }

  function shadowOf(d) { return '<g transform="translate(6 10)" opacity=".2" filter="url(#f15-soft)">' + path(d, "#0B1B2B") + "</g>"; }

  function shine(x, y, rx, ry, a, o) {
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + a + " " + x + " " + y + ')" fill="url(#f15-gloss)" opacity="' + o + '"/>';
  }

  function narrow(from, to) { return function (t) { return from + (to - from) * t; }; }

  // ==================== المقطع العصبي بمادته الداخلية على شكل H ====================
  // إحداثيات محلية حول مركز الوجه العلوي

  const FACE = [[-146, 2], [-138, -34], [-104, -62], [-56, -74], [-16, -68], [0, -56], [16, -68], [56, -74], [104, -62], [138, -34], [146, 2], [136, 38], [100, 64], [52, 74], [14, 68], [3, 40], [-3, 40], [-14, 68], [-52, 74], [-100, 64], [-136, 38]];
  const HALF_H = [[0, -13], [22, -15], [38, -30], [52, -52], [66, -56], [70, -44], [62, -24], [66, -8], [84, 4], [92, 22], [82, 40], [60, 46], [42, 36], [32, 16], [18, 8], [0, 8]];
  const DORSAL = curve([[-62, -46], [-112, -52], [-168, -70], [-222, -44], [-268, 0]], 4);
  const VENTRAL = curve([[-78, 26], [-126, 50], [-184, 48], [-234, 24], [-268, 0]], 4);

  function sectionArt() {
    const h = HALF_H.concat(HALF_H.slice(1, -1).reverse().map(function (p) { return [-p[0], p[1]]; }));
    const rnd = random(52);
    const side = "M-146 0C-148 40 -147 80 -144 112C-130 146 -90 168 -52 170C-28 170 -10 162 -3 146L-3 40L3 40L3 146C10 162 28 170 52 170C90 168 130 146 144 112C147 80 148 40 146 0Z";
    const face = smoothClosed(closedCurve(FACE));
    const hEdge = smoothClosed(closedCurve(h));
    let grain = "";
    let cells = "";
    for (let i = 0; i < 90; i++) {
      const a = rnd() * Math.PI * 2;
      const k = 0.66 + rnd() * 0.3;
      grain += "M" + r1(Math.cos(a) * 140 * k) + " " + r1(Math.sin(a) * 68 * k) + "l" + r1(Math.cos(a) * 9) + " " + r1(Math.sin(a) * 5);
    }
    for (let i = 0; i < 70; i++) cells += '<ellipse cx="' + r1((rnd() - 0.5) * 180) + '" cy="' + r1((rnd() - 0.5) * 100) + '" rx="' + r1(1 + rnd() * 1.8) + '" ry="' + r1(0.8 + rnd() * 1.2) + '" fill="' + (rnd() > 0.4 ? "#2E140C" : "#E9C3A4") + '" opacity=".5"/>';
    const lines = [-128, -112, -92, -68, -40, 26, 48, 76, 100, 122, 136].map(function (x) { return "M" + x + " " + r1(66 - x * x * 0.0024) + "q2 44 0 " + r1(92 - x * x * 0.0014); }).join("");
    const rootlets = [[-132, -12], [-124, -26], [-112, -38]].map(function (p, i) { return { line: curve([p, [p[0] - 34, p[1] - 24 + i * 3], [-192, -62]], 4), width: narrow(4.5, 6) }; });
    const frontlets = [[-140, 72], [-134, 92], [-122, 112]].map(function (p) { return { line: curve([p, [p[0] - 26, p[1] - 14], [-196, 44]], 4), width: narrow(4.5, 6) }; });
    return shadowOf(side) + tubes(rootlets, GOLD, 6) +
      '<clipPath id="f15-side"><path d="' + side + '"/></clipPath><g clip-path="url(#f15-side)"><rect x="-150" y="-10" width="150" height="190" fill="url(#f15-column)"/><rect x="0" y="-10" width="152" height="190" fill="url(#f15-column)"/>' +
      stroke(lines, GOLD[1], 1.6, 0.35) + stroke(lines, GOLD[6], 1.4, 0.35, ' transform="translate(2.4 0)"') + '<rect x="-10" y="30" width="20" height="150" fill="url(#f15-cleft)"/></g>' + stroke(side, GOLD[1], 1.6, 0.6) +
      blob(FACE, [-30, -14], GOLD, 12, 0.25, 0.4, 0.92) + stroke(grain, "#A97C34", 1.2, 0.4) +
      '<clipPath id="f15-h"><path d="' + hEdge + '"/></clipPath>' + stroke(hEdge, "#8B5A34", 9, 0.25) +
      layered(10, ["#3E1A12", "#6B3A29", "#8F5A43", "#AE7B61", "#C99C82", "#E3C2AC", "#F8E9DE"], 0.12, 0.62, function (f) { return ribbonless(h, f); }) +
      '<g clip-path="url(#f15-h)">' + cells + "</g>" + '<ellipse cx="0" cy="-3" rx="5" ry="3.6" fill="#24100A" stroke="#E3C2AC" stroke-width="1.4"/>' +
      stroke("M0 -56V-20", GOLD[1], 2, 0.7) + stroke("M0 40V148", "#2A1406", 5, 0.8) + shine(-70, -56, 44, 9, -10, 0.7) + shine(72, -58, 34, 7, 10, 0.5) + shine(-104, 96, 12, 44, 4, 0.45) + shine(52, 112, 12, 44, 0, 0.45) +
      tubes(frontlets, GOLD, 6);
  }

  // انكماش المادة الداخلية نحو محورها، كي تبقى على شكل H
  function ribbonless(h, f) {
    const k = 0.72 + 0.28 * f;
    return smoothClosed(closedCurve(h.map(function (p) {
      const cx = p[0] === 0 ? 0 : Math.sign(p[0]) * Math.min(Math.abs(p[0]), 60);
      return [cx + (p[0] - cx) * k, p[1] * (0.6 + 0.4 * f) + (p[1] - p[1] * (0.6 + 0.4 * f)) * Math.min(1, Math.abs(p[0]) / 60)];
    })));
  }

  // الجذران الخلفي (وعليه العقدة) والأمامي حتى يلتقيا في العصب
  function rootsArt() {
    const dorsal = { line: DORSAL.filter(function (p) { return p[0] < -168; }), width: function (t) { return (10 + 12 * Math.exp(-Math.pow((t - 0.42) / 0.22, 2))) * rounded(t, 0.12); } };
    const ventral = { line: VENTRAL.filter(function (p) { return p[0] < -168; }), width: function (t) { return 12 * rounded(t, 0.12); } };
    return shadowOf(ribbon(dorsal.line, dorsal.width) + ribbon(ventral.line, ventral.width)) + tubes([ventral], GOLD, 12) + tubes([dorsal], GOLD, 12);
  }

  function shifted(line, x, y) {
    return line.map(function (p) { return [p[0] + x, p[1] + y]; });
  }

  // ==================== المشهد 1: شكل (١-٤) ====================

  const CORD1 = [962, 212];
  const JOIN1 = [CORD1[0] - 268, CORD1[1]];
  const FORK = [478, 512];
  const TRUNK = curve([JOIN1, [648, 226], [612, 286], [570, 346], [512, 398], [484, 452], FORK], 5);
  const ENDPLATE = [580, 684];

  const TERMINALS = [
    [FORK, [458, 556], [428, 592], [400, 622]], [[436, 582], [430, 604], [434, 626]],
    [FORK, [466, 580], [458, 640], [474, 700], [486, 748]], [[459, 640], [446, 672], [438, 694]], [[470, 694], [498, 716], [512, 726]],
    [FORK, [492, 560], [498, 600], [506, 634]],
    [FORK, [504, 566], [536, 622], [566, 664], ENDPLATE]
  ].map(function (p, i) { return { line: curve(p, 4), width: i === 1 || i === 3 || i === 4 ? narrow(3.6, 2) : narrow(6, 3) }; });

  // نهايات الوصلة: تفرعات صغيرة منتفخة على سطح الليف
  function endplate(x, y, k) {
    let twigs = [];
    [[-26, -8], [-18, 14], [4, 18], [24, 10], [30, -6], [8, -16]].forEach(function (e, i) {
      twigs.push({ line: curve([[x, y], [x + e[0] * 0.5 * k, y + e[1] * 0.7 * k + (i % 2 ? 3 : -3)], [x + e[0] * k, y + e[1] * k]], 3), width: narrow(3 * k, 2 * k) });
    });
    return '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="' + 40 * k + '" ry="' + 25 * k + '" fill="#5E1A2A" opacity=".45"/><ellipse cx="' + x + '" cy="' + y + '" rx="' + 36 * k + '" ry="' + 22 * k + '" fill="#F1A79A" opacity=".75"/>' +
      tubes(twigs, NERVE, 5) + twigs.map(function (t) { const p = t.line[t.line.length - 1]; return '<circle cx="' + r1(p[0]) + '" cy="' + r1(p[1]) + '" r="' + r1(5.4 * k) + '" fill="url(#f15-bouton)"/>'; }).join("");
  }

  const BUNDLE = { x: 336, y: 722, rx: 60, ry: 128, right: 886 };

  function muscleArt() {
    const b = BUNDLE;
    const rnd = random(64);
    const count = 7;
    const edgeAt = function (i) { return -Math.cos((Math.PI * i) / count); };
    let fibres = "";
    let outline = "";
    for (let i = 0; i < count; i++) {
      const y0 = b.y + b.ry * edgeAt(i);
      const y1 = b.y + b.ry * edgeAt(i + 1);
      const mid = (y0 + y1) / 2;
      const half = (y1 - y0) / 2 + 1.5;
      const off = Math.sqrt(Math.max(0, 1 - Math.pow((mid - b.y) / b.ry, 2)));
      const x0 = b.x + 4;
      const x1 = b.right + off * 42 + (i % 2 ? 7 : -5);
      const line = curve([[x0, mid], [x0 + 180, mid + (i % 2 ? 1.5 : -1.5)], [x1 - 160, mid + (i % 2 ? -2 : 1.5)], [x1, mid]], 5);
      const n = line.length;
      const width = function (t) { return half * (t > 0.965 ? Math.sqrt(Math.max(0.02, 1 - Math.pow((t - 0.965) / 0.035, 2))) : 1); };
      outline += ribbon(line, width);
      const light = 0.93 - 0.42 * Math.pow(i / (count - 1), 1.3);
      fibres += layered(9, MUSCLE, 0.12, light, function (f, t) {
        return ribbon(line.map(function (p) { return [p[0], p[1] - half * 0.28 * t]; }), width, 0.06 + 0.94 * f);
      });
      // تخطيط عرضي منحن يتبع استدارة الليف: حزمة داكنة وبجانبها حزمة فاتحة
      let dark = "";
      let pale = "";
      const clipX = b.x + b.rx * off * 0.6;
      for (let x = clipX; x < x1 - 10; x += 11) {
        const y = pointAt(line, (x - x0) / (x1 - x0))[1];
        dark += "M" + r1(x) + " " + r1(y - half + 2) + "q" + r1(half * 0.16 + 3) + " " + r1(half) + " 0 " + r1(half * 2 - 4);
        pale += "M" + r1(x + 5.5) + " " + r1(y - half + 2) + "q" + r1(half * 0.16 + 3) + " " + r1(half) + " 0 " + r1(half * 2 - 4);
      }
      fibres += stroke(dark, "#5A1014", 4.4, 0.34) + stroke(dark, "#3D0709", 1.4, 0.4) + stroke(pale, "#FFE4D8", 1.7, 0.36);
      // نوى مفلطحة عند حافة الليف
      for (let k = 0; k < 2; k++) {
        const x = 470 + rnd() * 180 + k * 210;
        const y = mid + half * (k ? 0.62 : -0.55);
        if (Math.abs(x - ENDPLATE[0]) < 60 && Math.abs(y - ENDPLATE[1]) < 40) continue;
        fibres += '<ellipse cx="' + r1(x) + '" cy="' + r1(y) + '" rx="19" ry="5.4" fill="#4B1B45"/><ellipse cx="' + r1(x) + '" cy="' + r1(y - 0.6) + '" rx="17" ry="4" fill="#8C4C86"/><ellipse cx="' + r1(x - 4) + '" cy="' + r1(y - 1.8) + '" rx="8" ry="1.3" fill="#F2D0EE" opacity=".8"/>';
      }
      fibres += stroke("M" + r1(clipX) + " " + r1(mid - half * 0.55) + "H" + r1(x1 - 26), "#FFFFFF", r1(half * 0.16), i < 4 ? 0.3 : 0.1) + stroke("M" + x0 + " " + r1(y1) + "H" + r1(x1 - 16), "#2C0608", 2.4, 0.55);
      if (i) fibres += stroke("M" + x0 + " " + r1(y0 + 2.4) + "H" + r1(x1 - 20), "#F7CBBB", 1.2, 0.5);
    }
    // الوجه المقطوع: ألياف متراصة، وداخل كل منها لييفات دقيقة
    const inFace = function (x, y) { return Math.pow((x - b.x) / b.rx, 2) + Math.pow((y - b.y) / b.ry, 2) < 1; };
    let cut = "";
    const cells = [[0, 0, 0.36]];
    for (let i = 0; i < 6; i++) cells.push([Math.cos(i * 1.047 + 0.5) * 0.62, Math.sin(i * 1.047 + 0.5) * 0.62, 0.35]);
    for (let i = 0; i < 12; i++) cells.push([Math.cos(i * 0.5236) * 0.93, Math.sin(i * 0.5236) * 0.93, 0.2]);
    cells.forEach(function (c, n) {
      const x = b.x + c[0] * b.rx;
      const y = b.y + c[1] * b.ry;
      const pts = [];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + n; pts.push([x + Math.cos(a) * b.rx * c[2] * (0.92 + rnd() * 0.18), y + Math.sin(a) * b.ry * c[2] * (0.92 + rnd() * 0.18)]); }
      cut += blob(pts, [x - 4, y - 8], MUSCLE, 7, 0.3, 0.28, 0.78);
      let dots = "";
      for (let i = 0; i < (c[2] > 0.3 ? 62 : 20); i++) {
        const a = rnd() * 6.283;
        const d = Math.sqrt(rnd()) * 0.86 * c[2];
        const px = x + Math.cos(a) * b.rx * d;
        const py = y + Math.sin(a) * b.ry * d;
        if (inFace(px, py)) dots += '<ellipse cx="' + r1(px) + '" cy="' + r1(py) + '" rx="1.7" ry="2.5"/>';
      }
      cut += '<g fill="' + (n % 2 ? "#8E2226" : "#9C2C2C") + '" opacity=".62">' + dots + '</g><g fill="#FFE1D6" opacity=".5" transform="translate(-1 -1.2) scale(1)">' + dots.replace(/rx="1.7" ry="2.5"/g, 'rx=".7" ry="1"') + "</g>";
    });
    const faceTag = '<ellipse cx="' + b.x + '" cy="' + b.y + '" rx="' + b.rx + '" ry="' + b.ry + '"';
    return shadowOf(outline) + '<clipPath id="f15-fibres"><path d="' + outline + '"/></clipPath>' + fibres + '<g clip-path="url(#f15-fibres)"><rect x="320" y="590" width="640" height="264" fill="url(#f15-round)"/></g>' +
      faceTag + ' fill="#5C1517"/>' + '<clipPath id="f15-cut">' + faceTag + '/></clipPath><g clip-path="url(#f15-cut)">' + cut + faceTag + ' fill="url(#f15-cutshade)"/></g>' + faceTag + ' fill="none" stroke="#F0C1B2" stroke-width="4"/>' + faceTag + ' fill="none" stroke="#5C1517" stroke-width="1.6"/>' +
      stroke(TERMINALS.map(function (t) { return smoothOpen(t.line); }).join(""), "#25060A", 9, 0.22, ' transform="translate(3 5)"') +
      endplate(400, 624, 0.55) + endplate(434, 628, 0.5) + endplate(486, 750, 0.8) + endplate(438, 696, 0.6) + endplate(512, 727, 0.55) + endplate(506, 636, 0.6) + endplate(ENDPLATE[0], ENDPLATE[1], 1.05) + tubes(TERMINALS, NERVE, 7);
  }

  function nerveArt() {
    const line = shifted(VENTRAL, CORD1[0], CORD1[1]).concat(TRUNK.slice(1));
    const axon = { line: line, width: function (t) { return t < 0.42 ? 3.4 : 3.4 + Math.min(1, (t - 0.42) / 0.05) * 5.6; } };
    const sleeve = { line: TRUNK.slice(0, 9), width: narrow(13, 10) };
    return tubes([sleeve], GOLD, 9) + stroke(smoothOpen(TRUNK), "#0B1B2B", 18, 0.12, ' transform="translate(5 8)"') + tubes([axon], NERVE, 11) +
      stroke(smoothOpen(offsetLine(TRUNK, 3)), NERVE[1], 1.2, 0.5) + stroke(smoothOpen(offsetLine(TRUNK, -3.6)), "#FFFFFF", 1.8, 0.55);
  }

  function at(p, body, k) { return '<g transform="translate(' + p.join(" ") + ")" + (k ? " scale(" + k + ")" : "") + '">' + body + "</g>"; }

  const FLOW1 = shifted(VENTRAL, CORD1[0], CORD1[1]).concat(TRUNK.slice(1));

  // ==================== المشهد 2: الوصلة العصبية ====================

  const CELL_A = { x: 196, y: 420, rx: 104, ry: 98, pulls: [[-8, 0.2], [-48, 0.16], [42, 0.16], [120, 0.12], [230, 0.14], [178, 0.12]] };
  const CELL_B = { x: 1010, y: 480, rx: 104, ry: 98, pulls: [[186, 0.16], [222, 0.12], [142, 0.12], [58, 0.22], [-60, 0.12], [0, 0.1]] };

  // بداية مستديرة تذوب داخل الجسم أو الفرع الأكبر
  function rounded(t, size) { return t < size ? Math.sqrt(Math.max(0.01, 1 - Math.pow(1 - t / size, 2))) : 1; }

  function limb(pts, from, to) {
    return { line: curve(pts, 4), width: function (t) { return ((to + (from - to) * Math.pow(1 - t, 1.3)) * (1 + 0.05 * Math.sin(t * 17 + from)) + (from > 9 ? 12 * Math.exp(-t * 9) : 0)) * rounded(t, from > 9 ? 0.09 : 0.06); } };
  }

  // الأزواج الثلاثة التي تلتقي أطرافها: تفرع شجيري ثم فرع دقيق من جسم الخلية الأخرى
  const PAIRS = [
    [limb([[250, 408], [350, 372], [450, 384], [540, 404], [580, 408]], 20, 14), limb([[950, 462], [860, 424], [760, 430], [680, 414], [632, 410]], 13, 9)],
    [limb([[250, 360], [330, 276], [430, 226], [520, 214]], 14, 7), limb([[950, 420], [860, 318], [750, 250], [640, 222], [564, 218]], 10, 5)],
    [limb([[250, 474], [330, 572], [430, 616], [508, 612]], 14, 7), limb([[948, 526], [860, 620], [740, 652], [630, 630], [552, 616]], 10, 5)]
  ];
  const TWIGS_A = [
    limb([[160, 350], [128, 264], [138, 190], [112, 128]], 14, 4), limb([[134, 220], [176, 172], [190, 130]], 6, 3), limb([[150, 490], [112, 580], [120, 660], [84, 740]], 14, 4), limb([[118, 640], [156, 690], [166, 748]], 6, 3),
    limb([[130, 420], [70, 410], [10, 430], [-40, 424]], 14, 8), limb([[390, 243], [428, 174], [470, 142]], 6, 2.6), limb([[404, 608], [440, 680], [486, 716]], 6, 2.6), limb([[440, 383], [482, 330], [528, 312]], 6, 2.6), limb([[420, 378], [462, 452], [512, 486]], 6, 2.6)
  ];
  const TWIGS_B = [
    limb([[1040, 420], [1076, 330], [1068, 250], [1104, 176]], 10, 3), limb([[1072, 290], [1032, 232], [1030, 180]], 5, 2.4), limb([[1080, 480], [1140, 470], [1190, 440], [1240, 444]], 10, 4),
    limb([[800, 284], [772, 200], [730, 168]], 5, 2.2), limb([[800, 640], [770, 712], [724, 744]], 5, 2.2), limb([[800, 428], [762, 356], [716, 330]], 5, 2.2), limb([[776, 430], [740, 500], [690, 526]], 5, 2.2)
  ];
  const AXON_B = limb([[1050, 550], [1092, 640], [1120, 740], [1180, 860], [1210, 920]], 15, 13);

  function cellArt(cell, limbs, colors, seed, nucleus) {
    const rnd = random(seed);
    let grains = "";
    for (let i = 0; i < 170; i++) {
      const a = rnd() * 6.283;
      const d = 0.42 + rnd() * 0.54;
      grains += '<ellipse cx="' + r1(cell.x + Math.cos(a) * cell.rx * d) + '" cy="' + r1(cell.y + Math.sin(a) * cell.ry * d) + '" rx="' + r1(1 + rnd() * 2.4) + '" ry="' + r1(0.8 + rnd() * 1.1) + '" fill="' + (rnd() > 0.35 ? colors[1] : "#FFFFFF") + '" opacity="' + r1(0.15 + rnd() * 0.35) + '"/>';
    }
    const organ = [[-0.62, -0.36, -40], [0.66, 0.3, 70], [-0.34, 0.7, 20], [0.3, -0.72, 10], [-0.72, 0.24, 80]].map(function (m) {
      return '<g transform="translate(' + r1(cell.x + m[0] * cell.rx) + " " + r1(cell.y + m[1] * cell.ry) + ") rotate(" + m[2] + ')"><ellipse rx="13" ry="6.4" fill="#C9705F" stroke="#6E2C2C" stroke-width="1.6"/><path d="M-9 0q2.4-5 4.6 0t4.6 0 4.6 0 4 0" fill="none" stroke="#FBD9C8" stroke-width="1.8"/></g>';
    }).join("");
    return shadowOf(bodyPath(cell) + limbs.map(function (b) { return ribbon(b.line, b.width); }).join("")) +
      layered(18, colors, 0.06, 0.9, function (f) { return bodyPath(cell, 0.4 + 0.6 * f); }) +
      // الفروع تظهر تدريجياً عند حافة الجسم، فتبدو امتداداً له
      '<radialGradient id="f15-fade' + seed + '" gradientUnits="userSpaceOnUse" cx="' + cell.x + '" cy="' + cell.y + '" r="140">' + stop(0.52, "#000000") + stop(0.84, "#FFFFFF") + '</radialGradient><mask id="f15-mask' + seed + '" maskUnits="userSpaceOnUse" x="-60" y="0" width="1320" height="960"><rect x="-60" width="1320" height="960" fill="url(#f15-fade' + seed + ')"/></mask><g mask="url(#f15-mask' + seed + ')">' +
      tubes(limbs, colors, 14) + "</g>" + grains + organ + at(nucleus, nucleusArt([0, 0, 20], seed), 2) + shine(cell.x - 40, cell.y - 62, 40, 15, -28, 0.55);
  }

  // انتفاخ الطرفين المتقابلين، وبينهما الفراغ
  function tipArt(p, side, k, colors) {
    const s = side;
    const pts = [[-34 * s, -9], [-16 * s, -14], [0, -20], [11 * s, -14], [15 * s, 0], [11 * s, 14], [0, 20], [-16 * s, 14], [-34 * s, 9]].map(function (q) { return [p[0] + q[0] * k, p[1] + q[1] * k]; });
    return blob(pts, [p[0] - 5 * k, p[1] - 5 * k], colors, 10, 0.15, 0.1, 0.9);
  }

  const GAPS = PAIRS.map(function (p) { return [p[0].line[p[0].line.length - 1], p[1].line[p[1].line.length - 1]]; });

  function synapseArt() {
    return tubes([AXON_B], GOLD, 12) + cellArt(CELL_A, PAIRS.map(function (p) { return p[0]; }).concat(TWIGS_A), BLUE, 91, [190, 424]) + cellArt(CELL_B, PAIRS.map(function (p) { return p[1]; }).concat(TWIGS_B), VIOLET, 37, [1016, 484]) +
      GAPS.map(function (g, i) { const k = i ? 0.72 : 1.35; return tipArt(g[0], 1, k, BLUE) + tipArt(g[1], -1, k * 0.86, VIOLET); }).join("");
  }

  // ==================== المشهد 3: القوس الإنعكاسي ====================

  const CORD3 = [962, 254];
  const JOIN3 = [CORD3[0] - 268, CORD3[1]];
  const ELBOW = [752, 792];
  const TIP = [172, 712];
  const SENSE_ARM = curve([TIP, [236, 696], [330, 690], [430, 712], [560, 744], [680, 772], ELBOW], 5);
  const SENSE_UP = curve([ELBOW, [700, 720], [640, 620], [612, 500], [628, 370], [664, 290], JOIN3], 5);
  const SENSE_IN = shifted(DORSAL, CORD3[0], CORD3[1]).reverse();
  const LINK = curve([[900, 208], [888, 232], [884, 258], [884, 280]], 3);
  const MOTOR_OUT = shifted(VENTRAL, CORD3[0], CORD3[1]);
  const MOTOR_DOWN = curve([JOIN3, [690, 320], [716, 420], [776, 520], [840, 590], [884, 648]], 5);
  const MOTOR_ENDS = [[[884, 648], [866, 672], [842, 690]], [[884, 648], [894, 674], [892, 700]], [[884, 648], [914, 664], [940, 670]]].map(function (p) { return curve(p, 3); });
  const BICEPS = { a: [1064, 588], b: [718, 752] };

  function skinTube(pts, width) {
    const line = curve(pts, 5);
    return layered(16, SKIN, 0.16, 0.84, function (f, t) {
      return ribbon(line.map(function (p) { return [p[0] - 5 * t, p[1] - width(0.5) * 0.3 * t]; }), width, 0.08 + 0.92 * f);
    });
  }

  function nail(x, y, a, k) {
    return '<g transform="translate(' + x + " " + y + ") rotate(" + a + ") scale(" + k + ')"><ellipse rx="13" ry="8" fill="#C98B78"/><ellipse cx="-1" cy="-.6" rx="11.6" ry="6.8" fill="#F7D3C6"/><ellipse cx="-4" cy="-2.4" rx="6" ry="2.2" fill="#FFFFFF" opacity=".7"/></g>';
  }

  function forearmArt() {
    const arm = function (t) { return 66 - 30 * Math.pow(t, 1.1) + 6 * Math.sin(t * 3.1); };
    const curl = function (pts, w) { return skinTube(pts, w); };
    const finger = function (a, b) { return function (t) { return (a + (b - a) * t) * (1 + 0.07 * Math.cos(t * 12.6)) * rounded(t, 0.2) * (t > 0.86 ? Math.sqrt(Math.max(0.05, 1 - Math.pow((t - 0.86) / 0.15, 2))) : 1); }; };
    const outline = ribbon(curve([ELBOW, [620, 760], [500, 728], [396, 702]], 5), arm);
    return shadowOf(outline) +
      // الأصابع المثنية خلف الكف
      curl([[330, 744], [288, 764], [262, 786], [286, 806], [318, 796]], finger(21, 17)) + curl([[318, 730], [262, 740], [226, 762], [244, 788], [280, 786]], finger(23, 18)) +
      skinTube([ELBOW, [620, 760], [500, 728], [396, 702]], arm) +
      // السبابة الممدودة
      curl([[352, 686], [272, 684], [222, 696], [168, 714]], finger(25, 16)) + nail(186, 699, -18, 0.95) +
      blob([[428, 668], [372, 654], [326, 654], [300, 668], [292, 700], [296, 740], [330, 762], [384, 758], [430, 742], [446, 706]], [340, 684], SKIN, 16, 0.12, 0.2, 0.84) +
      // الإبهام
      curl([[404, 728], [350, 742], [296, 736], [250, 726]], finger(27, 18)) + nail(264, 722, 10, 1.05) +
      stroke("M272 668q-4 12 2 26M228 680q-4 12 2 24M322 720q-6 10 -2 26M420 676q12 20 6 58M432 680q10 20 5 50", SKIN[0], 2, 0.35) + shine(520, 706, 120, 10, 14, 0.4) + shine(340, 666, 40, 8, -4, 0.45) + shine(240, 684, 36, 4, -12, 0.5);
  }

  // الجزء من العصب الحسي الذي يتحرك مع الساعد
  function armNerveArt() {
    return stroke(smoothOpen(SENSE_ARM), "#FFFFFF", 16, 0.35) + tubes([{ line: SENSE_ARM, width: narrow(3.4, 5.4) }], SENSE, 7) + tubes([[[TIP[0] + 10, TIP[1] - 2], [178, 704], [170, 700]], [[TIP[0] + 16, TIP[1] - 4], [178, 718], [168, 722]]].map(function (p) { return { line: curve(p, 2), width: narrow(2.6, 1.6) }; }), SENSE, 4);
  }

  function upperArmArt() {
    const width = function (t) { return (66 + 26 * t + 8 * Math.sin(t * 3.1)) * rounded(t, 0.1); };
    const line = [[708, 806], ELBOW, [900, 730], [1060, 650], [1250, 560]];
    return shadowOf(ribbon(curve(line, 5), width)) + skinTube(line, width) +
      stroke("M712 822q26 18 56 10M724 838q20 10 40 4", SKIN[0], 2.4, 0.35) +
      // فتحة تشريحية تظهر العضلة
      '<g transform="translate(891 670) rotate(-25.4)"><ellipse rx="206" ry="60" fill="' + SKIN[1] + '"/><ellipse rx="201" ry="55" fill="#F8DCC0"/><ellipse rx="196" ry="50" fill="#5A1A18"/></g>';
  }

  // العضلة في إحداثياتها المحلية، ثم تُدار مع العضد
  function bicepsArt() {
    const body = [];
    for (let i = 0; i <= 40; i++) body.push([-186 + (372 * i) / 40, 0]);
    const width = function (t) { return 5 + 40 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.06) / 0.88))), 0.75); };
    const rnd = random(12);
    let strands = "";
    let bands = "";
    for (let i = -7; i <= 7; i++) {
      strands += smoothOpen(body.map(function (p, k) { return [p[0], (i / 8) * width(k / 40)]; }));
    }
    for (let x = -140; x < 142; x += 8) {
      const w = width((x + 186) / 372) - 2;
      bands += "M" + x + " " + r1(-w) + "q" + r1(6 + rnd() * 2) + " " + r1(w) + " 0 " + r1(w * 2);
    }
    return layered(14, MUSCLE, 0.1, 0.84, function (f, t) { return ribbon(body.map(function (p) { return [p[0], p[1] - 12 * t]; }), width, 0.06 + 0.94 * f); }) + stroke(strands, MUSCLE[0], 1.8, 0.4) + stroke(strands, "#FFD9CC", 1.2, 0.35, ' transform="translate(0 2)"') +
      stroke(bands, "#4A0C0E", 2.2, 0.28) + shine(-20, -22, 110, 7, 0, 0.6) +
      tubes([{ line: curve([[-200, 0], [-170, 0], [-140, 0]], 4), width: narrow(8, 12) }, { line: curve([[200, 0], [170, 0], [140, 0]], 4), width: narrow(8, 12) }], ["#8A7A66", "#B5A48E", "#D3C5B1", "#E6DCCD", "#F2ECE2", "#FAF7F1", "#FFFFFF"], 7);
  }

  function pinArt() {
    const metal = ["#2E3840", "#5C6B76", "#8C9BA6", "#B8C4CC", "#DCE4E9", "#F2F6F8", "#FFFFFF"];
    return tubes([{ line: curve([[46, 628], [100, 666], [160, 708]], 4), width: function (t) { return 5.5 * (t > 0.6 ? 1 - (t - 0.6) * 2.4 : 1) + 0.4; } }], metal, 7) +
      blob([[28, 600], [48, 600], [60, 614], [56, 634], [38, 640], [22, 630], [18, 612]], [34, 612], ["#4A0D18", "#8E1C31", "#C2304A", "#DE5A6E", "#EF8E9B", "#F9C5CC", "#FFF1F3"], 12, 0.1, 0.15, 0.95);
  }

  function reflexNerves() {
    const sense = SENSE_UP.concat(SENSE_IN.slice(1));
    const motor = MOTOR_OUT.concat(MOTOR_DOWN.slice(1));
    return stroke(smoothOpen(SENSE_UP) + smoothOpen(MOTOR_DOWN), "#0B1B2B", 14, 0.13, ' transform="translate(4 7)"') + tubes([{ line: SENSE_UP.slice(-10).concat(), width: narrow(12, 13) }], GOLD, 7) +
      tubes([{ line: sense, width: narrow(6.4, 4.4) }], SENSE, 9) + tubes([{ line: motor, width: narrow(4.4, 6.4) }].concat(MOTOR_ENDS.map(function (l) { return { line: l, width: narrow(4.6, 2.4) }; })), MOTOR, 9) +
      tubes([{ line: LINK, width: narrow(2.6, 2.6) }], VIOLET, 5) + [[900, 206, SENSE], [884, 282, MOTOR]].map(function (k) {
        return blob([[-9, 0], [-4, -8], [5, -7], [9, 1], [4, 8], [-5, 7]].map(function (q) { return [k[0] + q[0], k[1] + q[1]]; }), [k[0] - 2, k[1] - 3], k[2], 7, 0.15, 0.1, 0.92);
      }).join("");
  }

  // ==================== المشهد 4: مراكز الأفعال ====================

  const BRAIN_EDGE = points("466 569 455 569 445 568 436 566 428 563 421 560 412 557 403 556 393 555 384 552 376 549 368 546 362 542 357 536 353 529 351 520 352 511 352 502 346 497 338 500 330 503 320 504 310 505 301 507 293 510 282 510 275 507 270 500 265 495 257 492 249 489 241 486 232 484 223 481 215 478 208 474 202 469 197 463 193 456 188 450 184 443 181 436 178 427 178 418 181 409 184 401 185 392 187 382 188 373 191 364 195 357 200 351 206 347 212 341 217 336 221 329 225 321 228 314 232 307 237 301 243 295 249 290 256 286 262 282 269 277 276 274 283 270 291 266 297 262 304 257 311 253 317 249 325 245 332 242 339 238 346 233 352 229 359 225 367 222 375 218 383 215 390 212 399 209 407 207 417 205 425 203 433 200 441 197 451 196 462 195 472 195 482 193 491 192 502 192 511 193 519 196 527 199 535 196 542 193 552 191 561 190 571 191 580 192 589 194 598 196 607 198 616 201 625 202 635 204 644 205 654 207 663 208 672 210 681 213 690 215 698 218 706 221 715 223 723 225 733 227 741 230 748 234 754 239 760 244 767 248 776 250 784 252 791 256 799 260 807 263 815 266 822 270 829 274 836 278 842 282 846 289 849 297 855 303 862 306 870 310 876 314 882 319 888 324 894 329 900 334 906 340 910 346 914 354 916 362 919 371 919 381 918 390 916 400 914 409 912 417 909 425 905 433 901 440 895 445 890 450 884 455 877 459 868 462 859 464 850 465 840 467 830 468 820 468 809 468 798 468 788 467 779 466 769 464 761 461 754 458 747 454 740 449 732 451 726 456 721 461 715 466 709 471 700 474 692 476 683 479 676 482 668 485 658 487 648 488 638 488 627 488 616 488 606 489 597 491 589 494 581 497 574 501 567 506 562 511 556 517 552 524 548 531 544 537 538 542 530 545 521 547 511 549 503 551 497 556 490 560 483 564 475 567 466 569");
  const BRAIN_FOLDS = [
    "312 399 288 416 263 426 236 448 231 449 226 449 218 444 210 434 207 424 207 416 210 411 218 408 228 409 236 413",
    "366 256 354 260 346 264 336 270 327 278",
    "446 320 459 308 463 300 464 290 459 283 451 280 443 281 438 284 426 296 419 300",
    "396 386 406 379 416 374 440 371",
    "324 364 334 376 340 386 342 392 343 408 344 416 348 424 354 433",
    "317 428 324 440 330 453 331 461 328 469 325 473 319 477 297 479 287 482",
    "327 280 330 287 331 298 330 303 323 322 324 362",
    "278 303 293 299 312 284 325 278",
    "460 350 428 344 423 342 419 338 416 334 415 329 418 302",
    "492 216 483 221 477 222 445 223",
    "416 300 408 299 399 299 393 301 386 305",
    "463 251 440 251 433 247 422 237 418 234 411 233 404 234 398 239 396 242 397 246 402 258 413 268",
    "357 290 367 299 382 305",
    "389 352 385 334 384 307",
    "384 278 367 256",
    "322 364 302 371 277 388 263 391 253 388 244 380 238 371 236 359 237 354 239 352 243 350 248 350 260 353 268 361",
    "369 377 359 361 355 352 352 322",
    "298 450 290 449 280 451 270 458 260 466",
    "550 275 544 243 544 235 547 228 551 222 557 219 562 219 566 221 569 225 576 250 579 261 579 286 581 293",
    "782 377 774 362 772 352 775 342 784 329",
    "519 305 532 301 544 302 552 306 569 320 574 321 582 322 592 321 600 318 605 313 609 305",
    "634 298 627 301 611 303",
    "782 307 787 300 790 293 790 287 789 282",
    "519 275 520 269 520 261 515 246",
    "609 302 607 288 609 280 615 276 628 270 641 260",
    "500 344 510 336 519 332 527 331 540 330",
    "784 327 782 308",
    "735 295 727 303 718 307 710 308 702 307 697 304 694 300 686 280 682 274 678 271 673 270 665 272 662 275 659 280 658 287 659 293 668 315 678 330",
    "818 298 815 320 812 327 806 329 786 329",
    "734 263 723 270 715 271 710 268 704 252 698 246 688 243 638 231 631 232 626 234 603 253",
    "781 307 771 303 765 298 762 292 760 278 756 272 750 268 737 263",
    "655 352 662 358 670 362 678 364 686 363 694 358 703 346 709 340 715 337 722 337 727 340 731 344 734 349 733 354 726 365 715 374",
    "614 399 624 403 630 407 633 411 633 418 631 423 626 428 608 437 602 442 598 450 596 465",
    "416 493 412 517 410 522 407 525 402 528 396 528 389 526 384 521 380 513 381 503 388 482 396 470",
    "705 426 703 436 698 443 680 452 665 461",
    "441 468 449 459 456 456 465 456 472 462 475 466 476 471 477 495 479 510 482 518 490 530",
    "477 431 463 426 453 426 436 432 423 440 420 445 418 450 418 455 420 459 426 465 440 468",
    "468 396 475 400 493 407 498 413 502 419 503 429 502 451 507 480 507 500 509 508 513 514 517 516 520 516 525 515 529 511 536 500 542 482",
    "613 399 606 405 599 408 581 411",
    "468 544 458 541 441 540 431 537",
    "676 419 666 425 660 430 640 456 624 463",
    "441 470 445 478 450 485",
    "613 398 611 391 608 384 604 381 598 378 591 378 567 381 561 383 557 386 555 391 553 404 551 411 546 417 535 428 531 440 531 450 534 461 537 471 542 482",
    "542 482 561 477 571 471",
    "844 443 871 430 877 424 882 418 887 406 889 394 890 372 890 359",
    "826 418 848 411 854 407 858 401 861 391 863 364 868 340",
    "824 419 822 431 819 437 814 441 808 443 801 441 795 437 793 431 791 419",
    "824 416 813 408 806 406",
    "528 210 526 216 523 220 520 224 516 228 511 231 507 235 503 238 500 243 498 248 495 252 492 257 489 262 487 268 487 275 489 281 492 286 494 290 497 295 499 301 498 308 496 313 492 317 488 320 483 324 480 327 476 331 474 336 473 343 474 350 476 355 478 360 481 365 483 370 484 376 479 379 474 381 468 382 462 385 458 387 454 391 449 394 445 397 440 399 435 402 429 404 424 406 419 408 414 411 409 414 405 418 401 422 397 425 393 429 390 434 388 439 385 443 381 447 377 450 372 453 368 456 364 460 361 465 359 471 358 477 357 483 355 488",
    "353 492 356 487 357 482 359 475 360 469 362 463 365 458 369 455 374 452 378 450 382 446 386 441 388 437 391 432 395 428 398 424 403 420 406 417 411 413 415 410 420 408 425 406 431 403 436 401 441 399 446 396 451 393 455 390 459 387 464 384 470 382 476 381 481 378 486 375 492 374 498 372 502 369 507 366 514 365 519 364 525 362 530 360 535 357 541 355 548 354 556 354 563 354 570 353 577 353 583 352 590 351 597 350 603 349 609 348 615 349 621 351 625 355 628 359 630 365 631 371 634 376 637 380 642 383 647 385 653 387 659 389 665 390 671 392 676 394 682 395 689 396 695 398 702 399 708 400 715 401 722 401 729 401 736 401 742 402 746 406 744 410 740 414 737 418 733 422 732 428 733 434 735 440",
    "734 437 732 431 732 425 734 420 738 416 742 413 745 408 749 404 755 402 762 402 769 402 774 399 779 396 783 393 787 390 792 386 796 383 800 380 804 376 809 374 814 371 820 369 824 366 829 363 833 359 836 355 839 350 841 345 842 339 843 332 845 326 846 320 847 313 848 307"
  ].map(points);
  const CEREBELLUM = [[598, 500], [640, 482], [700, 470], [760, 462], [820, 460], [872, 462], [884, 486], [881, 512], [872, 544], [854, 572], [832, 592], [806, 606], [776, 620], [744, 630], [712, 632], [684, 624], [660, 604], [640, 582], [620, 552], [604, 524]];
  const STEM = curve([[588, 430], [602, 496], [630, 552], [664, 602], [704, 640], [736, 676], [758, 716], [768, 744]], 5);
  const TAIL = curve([[768, 744], [776, 800], [778, 880], [774, 980], [772, 1060]], 5);
  const BRAIN_AT = { x: -98, y: -92, k: 0.86 };

  function stemWidth(t) { return 25 + 25 * Math.exp(-Math.pow((t - 0.32) / 0.22, 2)) + 6 * Math.exp(-Math.pow((t - 0.7) / 0.12, 2)) - 7 * t; }

  function placed(line) { return line.map(function (p) { return [BRAIN_AT.x + p[0] * BRAIN_AT.k, BRAIN_AT.y + p[1] * BRAIN_AT.k]; }); }

  function tailWidth(t) { return 18 - 3 * t; }

  function centresArt() {
    const c = ["#43201F", "#87504C", "#B67E76", "#D3A298", "#E6C2B7", "#F4DFD6", "#FFF8F4"];
    const g = ["#241F22", "#514A4E", "#7F777B", "#A79FA2", "#C8C1C2", "#E3DEDD", "#FAF8F6"];
    const edge = smoothClosed(BRAIN_EDGE);
    const grooves = BRAIN_FOLDS.map(smoothOpen).join("") + edge;
    let brain = path(edge, "url(#f15-brain)");
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      brain += stroke(grooves, ramp(c, 0.42 - 0.34 * t), r1(29 - 25 * t), r1(10 * (0.12 + 0.13 * t)) / 10, ' transform="translate(-2.5 -3.5)"');
    }
    brain += stroke(grooves, c[6], 11, 0.15, ' transform="translate(5 6.5)"') + stroke(grooves, c[6], 5, 0.26, ' transform="translate(5 6.5)"') + stroke(grooves, c[1], 6.5, 0.5) + stroke(grooves, c[0], 3.2, 0.85) + path(edge, "url(#f15-brainshade)");
    const cb = smoothClosed(CEREBELLUM);
    let folia = "";
    const rim = curve(CEREBELLUM.slice(1, 17), 5);
    for (let i = 1; i < 34; i++) {
      const e = pointAt(rim, i / 34);
      const from = i % 3 ? 0.35 : 0.12;
      const bow = 30 * Math.cos((Math.PI * i) / 34) + 8;
      const p = function (q) { return r1(632 + (e[0] - 632) * q) + " " + r1(556 + (e[1] - 556) * q - Math.sin(Math.PI * q) * bow); };
      folia += "M" + p(from) + "Q" + p(from + 0.3) + " " + p(0.8) + "T" + p(1);
    }
    let roots = "";
    for (let y = 800; y < 1050; y += 34) roots += "M762 " + y + "q-24 6 -42 24M790 " + y + "q24 6 42 24";
    const stem = layered(14, ["#3B2A20", "#75594A", "#A58674", "#C7AC9A", "#DFCBBC", "#F1E5DB", "#FFFBF7"], 0.08, 0.92, function (f, t) { return ribbon(STEM.map(function (p) { return [p[0] - 5 * t, p[1] + 2 * t]; }), stemWidth, 0.12 + 0.88 * f); });
    return '<g transform="translate(' + BRAIN_AT.x + " " + BRAIN_AT.y + ") scale(" + BRAIN_AT.k + ')"><g class="f15-centre" data-act="2">' + stroke(roots, GOLD[1], 8, 0.9) + stroke(roots, GOLD[4], 4.4, 1) + tubes([{ line: TAIL, width: tailWidth }], GOLD, 13) + '</g><g class="f15-centre" data-act="1">' + stem + "</g>" +
      '<g class="f15-centre" data-act="x"><clipPath id="f15-cb"><path d="' + cb + '"/></clipPath><g clip-path="url(#f15-cb)">' + path(cb, "#BBB2B4") + stroke(folia, g[1], 3.4, 0.4) + stroke(folia, g[6], 2.4, 0.5, ' transform="translate(.6 3)"') + stroke(folia, g[0], 1.1, 0.7) + stroke(cb, g[0], 18, 0.2) + "</g>" + stroke(cb, g[0], 2.2, 0.85) + "</g>" +
      '<g class="f15-centre" data-act="0">' + shadowOf(edge) + '<clipPath id="f15-brainclip"><path d="' + edge + '"/></clipPath><g clip-path="url(#f15-brainclip)">' + brain + "</g>" + stroke(edge, c[0], 2.4, 0.9) + "</g></g>";
  }

  const SECTION_OUTLINE = "M-146 0C-146 -36 -110 -74 -56 -74C-30 -74 -12 -68 0 -56C12 -68 30 -74 56 -74C110 -74 146 -36 146 0C148 40 147 80 144 112C130 146 90 168 52 170C28 170 10 162 0 148C-10 162 -28 170 -52 170C-90 168 -130 146 -144 112C-147 80 -148 40 -146 0Z";

  // ==================== تجميع المشاهد ====================

  function stop(at, color, opacity) { return '<stop offset="' + at + '" stop-color="' + color + '"' + (opacity === undefined ? "" : ' stop-opacity="' + opacity + '"') + "/>"; }

  function grad(kind, id, stops, extra) { return "<" + kind + 'Gradient id="f15-' + id + '"' + (extra || "") + ">" + stops + "</" + kind + "Gradient>"; }

  function defs() {
    return "<defs>" + grad("radial", "gloss", stop(0, "#FFFFFF", 0.95) + stop(0.45, "#FFFFFF", 0.4) + stop(1, "#FFFFFF", 0)) +
      grad("linear", "column", stop(0, "#7A5418") + stop(0.12, "#B88C3C") + stop(0.38, "#F0D79C") + stop(0.62, "#D2A957") + stop(1, "#6B4712")) + grad("linear", "cleft", stop(0, "#2A1406", 0) + stop(0.5, "#2A1406", 0.85) + stop(1, "#2A1406", 0)) +
      grad("radial", "bouton", stop(0, "#E4E6FB") + stop(0.45, "#7F83CE") + stop(1, "#2B2D70"), ' cx=".4" cy=".35"') + grad("linear", "round", stop(0, "#FFFFFF", 0.1) + stop(0.24, "#FFFFFF", 0.12) + stop(0.52, "#2C0608", 0) + stop(1, "#1E0305", 0.62), ' x1="0" y1="0" x2="0" y2="1"') +
      grad("radial", "cutshade", stop(0.4, "#2C0608", 0) + stop(1, "#2C0608", 0.42), ' cx=".42" cy=".4" r=".62"') +
      grad("radial", "nuc", stop(0, "#C7A9EC") + stop(0.22, "#9468CB") + stop(0.52, "#5F379B") + stop(0.8, "#381A68") + stop(1, "#1D0A3E"), ' cx=".5" cy=".5" r=".56" fx=".33" fy=".27"') +
      grad("radial", "core", stop(0, "#FFD3E4") + stop(0.25, "#E77CAB") + stop(0.6, "#A52B6C") + stop(1, "#420A2E"), ' cx=".5" cy=".5" r=".54" fx=".34" fy=".3"') + grad("radial", "halo", stop(0.62, "#140830", 0.4) + stop(1, "#140830", 0)) +
      grad("linear", "brain", stop(0, "#F0D3C9") + stop(0.55, "#DDB0A5") + stop(1, "#C08E84"), ' x1=".15" y1="0" x2=".7" y2="1"') + grad("radial", "brainshade", stop(0, "#FFFFFF", 0.2) + stop(0.4, "#FFFFFF", 0) + stop(1, "#1B0F2A", 0.42), ' cx=".4" cy=".35" r=".68"') +
      '<filter id="f15-soft" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="8"/></filter></defs>';
  }

  function svg(body, extra) { return '<svg class="f15-svg" viewBox="0 0 ' + W + " " + H + '"' + (extra || ' aria-hidden="true"') + ">" + body + "</svg>"; }

  function layer(name, body) { return '<div class="f15-layer' + (name ? " " + name : "") + '">' + svg(body) + "</div>"; }

  function part(id, body) { return '<g class="f15-part" data-part="' + id + '">' + body + "</g>"; }

  function text(cls, x, y, content) { return '<text class="dg-label' + (cls ? " " + cls : "") + '" x="' + x + '" y="' + y + '" dy=".32em">' + content + "</text>"; }

  function linePath(pts) { return "M" + pts.map(function (p) { return p.join(" "); }).join("L"); }

  function leader(pts) {
    const tip = pts[pts.length - 1];
    return '<path class="f15-line-halo" d="' + linePath(pts) + '"/><path class="f15-line" d="' + linePath(pts) + '"/><circle class="f15-tip" cx="' + tip[0] + '" cy="' + tip[1] + '" r="6"/>';
  }

  function hit(index, d, extra) {
    return '<g class="f15-hit" data-hotspot="' + index + '"' + (extra || "") + '><path class="f15-glow" d="' + d + '"/><path class="f15-area" d="' + d + '"/></g>';
  }

  // تسمية قابلة للضغط. lines: [نص، س، ص]
  function mark(index, lines, pointer) {
    return '<g class="f15-mark" data-hotspot="' + index + '" role="button" tabindex="0" aria-label="' + lines.map(function (l) { return l[0]; }).join(" ") + '">' + pointer + lines.map(function (l) {
      const w = l[0].length * 18 + 24;
      return '<rect class="f15-area" x="' + (l[1] - w / 2) + '" y="' + (l[2] - 32) + '" width="' + w + '" height="64"/>' + text("", l[1], l[2], l[0]);
    }).join("") + "</g>";
  }

  // أرقام البطاقات: 0-3 من data.js، والباقي يضيفه هذا الملف
  const CARD = { section: 0, nerve: 1, junction: 2, muscle: 3, synapse: 4, arc: 5, sense: 6, motor: 7 };

  // السهم الأخضر كما في رسم الكتاب
  function arrow(from, to) {
    const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const u = [Math.cos(a), Math.sin(a)];
    const p = function (along, across) { return r1(to[0] - u[0] * along - u[1] * across) + " " + r1(to[1] - u[1] * along + u[0] * across); };
    return '<path class="f15-arrow" d="M' + r1(from[0]) + " " + r1(from[1]) + "L" + p(34, 6) + "L" + p(38, 17) + "L" + p(0, 0) + "L" + p(38, -17) + "L" + p(34, -6) + 'Z"/>';
  }

  function placeOnArm(x, y) {
    const a = (-25.4 * Math.PI) / 180;
    return [891 + x * Math.cos(a) - y * Math.sin(a), 670 + x * Math.sin(a) + y * Math.cos(a)];
  }

  const SCENES = {
    junction: {
      art: function () {
        return layer("", part("0", at(CORD1, sectionArt() + rootsArt())) + part("1", nerveArt())) + layer("f15-muscle", part("3", muscleArt()));
      },
      overlay: function () {
        const b = BUNDLE;
        const muscle = "M" + b.x + " " + (b.y - b.ry) + "H" + (b.right + 10) + "Q" + (b.right + 72) + " " + b.y + " " + (b.right + 10) + " " + (b.y + b.ry) + "H" + b.x + "Q" + (b.x - b.rx * 1.9) + " " + b.y + " " + b.x + " " + (b.y - b.ry) + "Z";
        return hit(CARD.muscle, muscle) + hit(CARD.section, SECTION_OUTLINE, ' transform="translate(' + CORD1.join(" ") + ')"') + wire(CARD.nerve, smoothOpen(TRUNK) + smoothOpen(shifted(DORSAL, CORD1[0], CORD1[1]).slice(-24)) + smoothOpen(shifted(VENTRAL, CORD1[0], CORD1[1]).slice(-24)) + TERMINALS.map(function (t) { return smoothOpen(t.line.slice(0, 18)); }).join("")) +
          hit(CARD.junction, "M" + (ENDPLATE[0] - 46) + " " + ENDPLATE[1] + "a46 32 0 1 0 92 0a46 32 0 1 0 -92 0Z") +
          mark(CARD.section, [["النخاع المستطيل", 962, 52]], leader([[962, 84], [962, 176]])) + mark(CARD.nerve, [["عصب", 442, 316]], leader([[494, 316], [592, 316]])) +
          mark(CARD.junction, [["الوصلة العصبية - العضلية", 866, 480]], arrow([724, 520], [598, 664])) + mark(CARD.muscle, [["خلية عضلية", 116, 770]], leader([[216, 770], [328, 770]]));
      }
    },
    synapse: {
      art: function () { return layer("", part("4", synapseArt())); },
      overlay: function () {
        return hit(CARD.synapse, "M516 408a90 90 0 1 0 180 0a90 90 0 1 0 -180 0Z") + hit(CARD.synapse, "M490 216a52 52 0 1 0 104 0a52 52 0 1 0 -104 0Z") + hit(CARD.synapse, "M478 614a52 52 0 1 0 104 0a52 52 0 1 0 -104 0Z") +
          '<circle class="f15-ring" cx="606" cy="409" r="90"/>' + mark(CARD.synapse, [["الوصلة العصبية", 606, 54]], leader([[606, 88], [606, 378]])) +
          '<g class="f15-notes">' + leader([[330, 760], [440, 700], [440, 622]]) + text("f15-small f15-a", 262, 800, "التفرعات الشجيرية") + text("f15-small f15-a", 262, 846, "لخلية عصبية") + leader([[820, 760], [780, 726], [780, 654]]) + text("f15-small f15-b", 872, 800, "الفروع الدقيقة") + text("f15-small f15-b", 872, 846, "لجسم خلية عصبية أخرى") + "</g>";
      }
    },
    arc: {
      art: function () {
        return layer("", part("5", pinArt())) + layer("f15-forearm", part("6", forearmArt())) + layer("", part("5", upperArmArt())) + '<div class="f15-layer f15-biceps">' + svg(part("7", '<g transform="translate(891 670) rotate(-25.4)">' + bicepsArt() + "</g>")) + "</div>" +
          layer("f15-forearm", part("6", armNerveArt())) + layer("", part("5", at(CORD3, sectionArt().replace(/f15-(side|h)\b(?!alo)/g, "f15-$1b") + rootsArt())) + reflexParts());
      },
      overlay: function () {
        const sense = smoothOpen(SENSE_ARM) + smoothOpen(SENSE_UP) + smoothOpen(SENSE_IN);
        const motor = smoothOpen(MOTOR_OUT) + smoothOpen(MOTOR_DOWN);
        return hit(CARD.arc, SECTION_OUTLINE, ' transform="translate(' + CORD3.join(" ") + ')"') + wire(CARD.sense, sense) + wire(CARD.motor, motor) +
          mark(CARD.arc, [["النخاع الشوكي", 962, 40]], "") + '<g class="f15-notes">' + text("f15-small", 962, 90, "مركز الفعل الإنعكاسي") + leader([[962, 118], [962, 216]]) + text("f15-small", 126, 544, "وخز إبرة") + leader([[110, 574], [86, 640]]) +
          text("f15-small", 1066, 846, "العضلة") + leader([[1004, 836], [930, 690]]) + "</g>" +
          mark(CARD.sense, [["عصب حسي - وارد", 428, 440]], leader([[578, 440], [616, 456]])) + mark(CARD.motor, [["عصب حركي - صادر", 1012, 484]], leader([[846, 484], [756, 484]]));
      }
    },
    centres: {
      art: function () { return layer("", centresArt()); },
      overlay: function () {
        const rows = [
          { y: 150, tip: placed([[640, 250]])[0], lines: ["المشي والكلام والكتابة"] },
          { y: 420, tip: placed([[722, 662]])[0], lines: ["نبضات القلب والتنفس", "وعمل المعدة والأمعاء"] },
          { y: 700, tip: placed([[776, 930]])[0], lines: ["سحب اليد أو القدم لاإرادياً", "عند وخزها بإبرة أو دبوس"] }
        ];
        const shapes = [smoothClosed(placed(BRAIN_EDGE)), ribbon(placed(STEM), function (t) { return stemWidth(t) * BRAIN_AT.k; }), ribbon(placed(TAIL), function (t) { return 34; })];
        return shapes.map(function (d, i) { return '<g class="f15-hit" data-act="' + i + '"><path class="f15-glow" d="' + d + '"/><path class="f15-area" d="' + d + '"/></g>'; }).reverse().join("") + rows.map(function (r, i) {
          const start = 712;
          return '<g class="f15-row-mark" data-act="' + i + '" role="button" tabindex="0" aria-label="' + ACTIONS.columns[i] + '"><rect class="f15-card" x="' + start + '" y="' + (r.y - 74) + '" width="476" height="' + (150 + 46 * r.lines.length) + '" rx="22"/>' +
            leader([[start, r.y + 10], [r1(r.tip[0]), r1(r.tip[1])]]) + text("f15-title", 950, r.y - 30, ACTIONS.columns[i]) + text("f15-centre-name", 950, r.y + 24, ACTIONS.rows[0].values[i]) + r.lines.map(function (l, k) { return text("f15-small", 950, r.y + 78 + k * 46, l); }).join("") + "</g>";
        }).join("");
      }
    }
  };

  function wire(index, d) { return '<g class="f15-hit f15-wire" data-hotspot="' + index + '"><path class="f15-glow" d="' + d + '"/><path class="f15-area" d="' + d + '"/></g>'; }

  function reflexParts() { return part("5", reflexNerves()); }

  const NAMES = { junction: "شكل (١-٤) الوصلة العصبية - العضلية", synapse: "الوصلة العصبية", arc: "القوس الإنعكاسي", centres: "مراكز الأفعال العصبية" };

  function stageHtml() {
    // التدرجات خارج المشاهد، لأن المتصفح لا يطبق تدرجاً داخل عنصر مخفي
    return '<svg class="f15-defs" aria-hidden="true">' + defs() + "</svg>" + Object.keys(SCENES).map(function (id) {
      return '<div class="f15-scene" data-scene="' + id + '">' + SCENES[id].art() + '<canvas class="f15-pulse" width="' + W + '" height="' + H + '"></canvas><div class="f15-layer">' + svg(SCENES[id].overlay(), ' role="group" aria-label="' + NAMES[id] + '"') + "</div></div>";
    }).join("");
  }

  // ==================== حركة الإيعاز ====================

  function glowSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
    [[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,250,170,.95)"], [0.42, "rgba(64,214,255,.6)"], [0.75, "rgba(20,150,255,.18)"], [1, "rgba(20,150,255,0)"]].forEach(function (s) { g.addColorStop(s[0], s[1]); });
    x.fillStyle = g;
    x.fillRect(0, 0, 96, 96);
    return c;
  }

  function painter(ctx, sprite) {
    const glow = function (p, r, a) {
      if (a <= 0) return;
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(sprite, p[0] - r, p[1] - r, r * 2, r * 2);
    };
    return {
      glow: glow,
      // نبضة بذيل على خط، ضمن الزمن من a إلى b
      run: function (line, time, a, b, size) {
        const t = (time - a) / (b - a);
        if (t < 0 || t > 1.05) return;
        for (let i = 8; i >= 0; i--) {
          const q = t - i * 0.016;
          if (q >= 0 && q <= 1) glow(pointAt(line, q), size * (1 - i * 0.06), i ? 0.42 * (1 - i / 9) : 1);
        }
      },
      flash: function (p, time, a, b, size) {
        const t = (time - a) / (b - a);
        if (t > 0 && t < 1) glow(p, size, Math.sin(Math.PI * t) * 0.95);
      },
      // شرارة متعرجة تعبر الفراغ
      jump: function (from, to, time, a, b, size) {
        const t = (time - a) / (b - a);
        if (t < 0 || t > 1) return;
        const n = 6;
        const seed = Math.floor(time * 22);
        ctx.globalAlpha = 1 - Math.pow(2 * t - 1, 4);
        [["#22D3F5", 9 * size], ["#FFF7B0", 5 * size], ["#FFFFFF", 2.2 * size]].forEach(function (s) {
          ctx.strokeStyle = s[0];
          ctx.lineWidth = s[1];
          ctx.lineJoin = ctx.lineCap = "round";
          ctx.beginPath();
          for (let i = 0; i <= n; i++) {
            const k = i / n;
            const shake = i % n ? (((seed * 31 + i * 57) % 17) / 17 - 0.5) * 34 * size : 0;
            ctx.lineTo(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + shake);
          }
          ctx.stroke();
        });
        glow([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t], 34 * size, 1);
      }
    };
  }

  function ease(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }

  // قوة التقلص: يرتفع سريعاً ثم يرتخي
  function twitch(time, a, up, hold, down) { return ease((time - a) / up) * (1 - ease((time - a - up - hold) / down)); }

  const LOOPS = {
    junction: {
      length: 4.4,
      draw: function (p, t, move) {
        p.flash(FLOW1[0], t, 0, 0.5, 46);
        p.run(FLOW1, t, 0.3, 2.1, 22);
        [[0, 1], [2, 1], [5, 1], [6, 1]].forEach(function (k) { p.run(TERMINALS[k[0]].line, t, 2.1, 2.6, 16); });
        [ENDPLATE, [400, 624], [486, 750], [506, 636]].forEach(function (e, i) { p.flash(e, t, 2.5, 3.2, i ? 34 : 62); });
        const k = twitch(t, 2.75, 0.22, 0.2, 0.6);
        move(".f15-muscle", "scale(" + (1 - 0.045 * k) + "," + (1 + 0.035 * k) + ")");
      }
    },
    synapse: {
      length: 4.4,
      draw: function (p, t) {
        p.flash([CELL_A.x, CELL_A.y], t, 0, 0.7, 120);
        PAIRS.forEach(function (pair, i) {
          const size = i ? 17 : 25;
          p.run(pair[0].line, t, 0.4, 1.5, size);
          p.jump([GAPS[i][0][0] + (i ? 8 : 14), GAPS[i][0][1]], [GAPS[i][1][0] - (i ? 7 : 12), GAPS[i][1][1]], t, 1.45, 2.05, i ? 0.6 : 1);
          p.run(pair[1].line.slice().reverse(), t, 2, 3.1, size);
        });
        p.flash([CELL_B.x, CELL_B.y], t, 2.95, 3.8, 120);
      }
    },
    arc: {
      length: 6,
      draw: function (p, t, move, step) {
        const pull = twitch(t, 3.55, 0.25, 1.1, 0.01);
        const away = t < 3.55 ? 1 - ease(t / 0.8) : t < 4.9 ? ease((t - 3.55) / 0.3) : 1;
        move(".f15-forearm", "rotate(" + r1(9 * away * 10) / 10 + "deg)");
        const grip = Math.max(pull, t > 4.9 ? 1 - ease((t - 4.9) / 0.9) : 0);
        move(".f15-biceps", "rotate(-25.4deg) scale(" + (1 - 0.05 * grip) + "," + (1 + 0.24 * grip) + ") rotate(25.4deg)");
        p.flash(TIP, t, 0.75, 1.25, 56);
        p.run(SENSE_ARM, t, 0.95, 1.7, 20);
        p.run(SENSE_UP.concat(SENSE_IN), t, 1.7, 2.4, 20);
        p.flash([890, 246], t, 2.3, 2.9, 64);
        p.run(LINK, t, 2.4, 2.75, 15);
        p.run(MOTOR_OUT.concat(MOTOR_DOWN), t, 2.75, 3.4, 20);
        MOTOR_ENDS.forEach(function (l) { p.run(l, t, 3.4, 3.6, 14); });
        p.flash([884, 676], t, 3.45, 4, 70);
        step(t < 0.75 ? -1 : t < 1.1 ? 0 : t < 2.35 ? 1 : t < 2.75 ? 2 : t < 3.5 ? 3 : t < 5.4 ? 4 : -1);
      }
    },
    centres: {
      length: 3.6,
      draw: function (p, t, move, step, act) {
        const tail = placed(TAIL);
        if (act === 0) {
          const down = placed(curve([[560, 300], [590, 380], [602, 470]], 5)).concat(placed(STEM).slice(16), tail);
          p.flash(down[0], t, 0, 0.9, 110);
          p.run(down, t, 0.6, 2.8, 20);
        } else if (act === 1) {
          const centre = placed([[712, 650]])[0];
          p.flash(centre, t, 0, 0.9, 80);
          p.flash(centre, t, 1.6, 2.5, 80);
          p.run(placed(STEM).slice(-24).concat(tail), t, 0.6, 2.4, 18);
        }
      }
    }
  };

  // ==================== نصوص الكتاب ====================

  const lesson = window.CHAPTER1_DATA.lessons.find(function (l) { return l.diagramRef === FIG; });
  const ACTIONS = lesson.comparisons.find(function (c) { return c.id === "cmp-actions"; });

  const EXTRA_LABELS = [
    {
      label: "الوصلة العصبية",
      desc: "منطقة التقاء التفرعات الشجيرية لخلية عصبية مع الفروع الدقيقة لجسم خلية عصبية أخرى.",
      function: "نقطة انتقال الإيعاز العصبي بين خليتين.",
      term: "Synapses", speak: "Synapses", textbookBased: true
    },
    {
      label: "القوس الإنعكاسي",
      desc: "الأعصاب التي تنقل الإيعاز والتي ترد عليه في الأفعال الإنعكاسية، مثل سحب اليد أو القدم لاإرادياً عند وخزها بإبرة أو دبوس.",
      function: "مركز الأفعال الإنعكاسية في النخاع الشوكي.",
      term: null, speak: null, textbookBased: true
    },
    {
      label: "عصب حسي - وارد",
      desc: "العصب الأزرق في الرسم، يمتد من جلد الإصبع إلى النخاع الشوكي.",
      function: "ينقل الإيعاز الوارد، أي الحوافز والمؤثرات الخارجية، إلى الجهاز العصبي المركزي.",
      term: null, speak: null, textbookBased: false
    },
    {
      label: "عصب حركي - صادر",
      desc: "العصب الأحمر في الرسم، يمتد من النخاع الشوكي إلى العضلة.",
      function: "ينقل الإيعاز الصادر من الجهاز العصبي المركزي إلى العضلة، فتتقلص وتنسحب اليد.",
      term: null, speak: null, textbookBased: false
    }
  ];

  const STEPS = ["وخز إبرة", "عصب حسي - وارد", "النخاع الشوكي", "عصب حركي - صادر", "تتقلص العضلة وتنسحب اليد"];

  const TABS = [
    { id: "junction", title: "الوصلة العصبية - العضلية", note: "شكل (١-٤)" },
    { id: "synapse", title: "الوصلة العصبية", note: "(Synapses)" },
    { id: "arc", title: "القوس الإنعكاسي", note: "(Reflex Arc)" }
  ];

  const TEXTS = {
    junction: "أما الوصلة العصبية بين تفرعات خلية عصبية والعضلات فتسمى (الوصلة العضلية- العصبية) شكل (١-٤).",
    synapse: "إن منطقة التقاء التفرعات الشجيرية لخلية عصبية مع الفروع الدقيقة لجسم خلية عصبية أخرى تسمى الوصلة العصبية (Synapses) وهي في نفس الوقت نقطة انتقال الإيعاز العصبي بين خليتين."
  };

  // ==================== التنسيق ====================

  const CSS = `
.f15 { container-type: size; width: 100%; height: 100%; display: grid; place-items: center; }
.f15-art { position: relative; width: 100%; width: min(100cqw, 133.333cqh); aspect-ratio: 4 / 3; }
.f15-scene, .f15-layer, .f15-pulse { position: absolute; inset: 0; width: 100%; height: 100%; }
.f15-scene { display: none; overflow: hidden; }
.f15-scene.is-open { display: block; }
.f15-pulse { pointer-events: none; }
.f15-defs { position: absolute; width: 0; height: 0; }
.f15-svg { display: block; width: 100%; height: 100%; }
.f15-muscle { transform-origin: 39.83% 56.89%; }
.f15-forearm { transform-origin: 62.67% 88%; }
.f15-biceps { transform-origin: 74.25% 74.44%; }
.f15-svg text { font-family: var(--font); font-size: 40px; font-weight: 600; text-anchor: middle; direction: rtl; fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 8px; stroke-linejoin: round; pointer-events: none; }
.f15-svg text.f15-small { font-size: 35px; font-weight: 500; fill: var(--muted); }
.f15-svg text.f15-title { font-size: 38px; font-weight: 700; }
.f15-svg text.f15-centre-name { font-size: 38px; font-weight: 700; fill: var(--primary); }
.f15-part, .f15-mark, .f15-notes, .f15-centre, .f15-row-mark { transition: opacity .25s; }
.f15-hit, .f15-mark, .f15-row-mark { cursor: pointer; }
.f15-mark:focus, .f15-row-mark:focus { outline: none; }
.f15-mark:focus-visible text, .f15-row-mark:focus-visible .f15-title { text-decoration: underline; }
.f15-area { fill: transparent; pointer-events: all; }
.f15-wire .f15-area { fill: none; stroke: transparent; stroke-width: 44; pointer-events: stroke; }
.f15-glow { fill: none; stroke: #22D3F5; stroke-width: 8; stroke-linejoin: round; stroke-linecap: round; opacity: 0; pointer-events: none; transition: opacity .2s; }
.f15-wire .f15-glow { stroke-width: 24; }
@media (hover: hover) { .f15-hit:hover .f15-glow { opacity: .4; } }
.f15-hit.is-on .f15-glow { opacity: .85; }
.f15-wire.is-on .f15-glow { opacity: .45; }
.f15-ring { fill: none; stroke: var(--accent); stroke-width: 4; stroke-dasharray: 3 11; stroke-linecap: round; pointer-events: none; }
.f15-arrow { fill: #1E8E46; stroke: var(--bg); stroke-width: 3; stroke-linejoin: round; paint-order: stroke; }
.f15-line-halo { fill: none; stroke: var(--bg); stroke-width: 8; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
.f15-line { fill: none; stroke: var(--text); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.f15-tip { fill: var(--text); stroke: var(--bg); stroke-width: 2.5; }
.f15-notes { pointer-events: none; }
.f15-svg .f15-mark.is-on text { fill: var(--accent); }
.f15-mark.is-on .f15-line { stroke: var(--accent); stroke-width: 4.5; }
.f15-mark.is-on .f15-tip { fill: var(--accent); }
.f15-part.is-dim { opacity: .3; }
.f15-mark.is-dim, .f15-notes.is-dim { opacity: .5; }
.f15-centre.is-dim { opacity: .35; }
.f15-card { fill: transparent; stroke: transparent; stroke-width: 3; pointer-events: all; }
.f15-row-mark.is-on .f15-card { fill: var(--mint); stroke: var(--primary); }
.f15-row-mark.is-on text { stroke: var(--mint); }
.f15-row-mark.is-dim { opacity: .6; }
.labels-hidden .f15-mark path, .labels-hidden .f15-mark circle, .labels-hidden .f15-notes path, .labels-hidden .f15-notes circle, .labels-hidden .f15-row-mark { visibility: hidden; }

.f15-tabs, .f15-panel { font-size: 15px; line-height: 1.8; }
.f15-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 12px 14px; }
.f15-tabs button, .f15-panel button { min-height: 44px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); color: var(--text); font-size: 15px; line-height: 1.5; }
.f15-tabs button { padding: 6px 4px; }
.f15-tabs strong { display: block; font-weight: 600; }
.f15-tabs span { font-size: 13px; }
@media (hover: hover) { .f15-tabs button:not([aria-pressed="true"]):hover, .f15-panel button:not([aria-pressed="true"]):hover { background: var(--mint); } }
.f15-tabs button[aria-pressed="true"], .f15-panel button[aria-pressed="true"] { background: var(--primary); border-color: var(--primary); color: var(--on-primary); }
.f15-panel { padding: 12px 14px 14px; border-block-start: 1px solid var(--border); }
.f15-panel p { margin: 0 0 8px; }
.f15-panel small { color: var(--muted); font-size: 13px; }
.f15-acts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-block-end: 10px; }
.f15-acts button { padding: 6px 4px; }
.f15-acts span { display: block; font-size: 13px; }
.f15-steps { display: flex; flex-wrap: wrap; gap: 4px 6px; margin: 0 0 6px; padding: 0; list-style: none; counter-reset: f15; }
.f15-steps li { counter-increment: f15; padding: 1px 10px; border: 1px solid var(--border); border-radius: 99px; font-size: 14px; }
.f15-steps li::before { content: counter(f15, arabic-indic) ". "; }
.f15-steps li.is-now { background: var(--accent); border-color: var(--accent); color: var(--card); }
.f15-row { display: flex; flex-wrap: wrap; gap: 6px; margin-block-end: 10px; }
.f15-row button { padding: 4px 14px; }
.is-presenting[data-kind="text"] .f15-tabs, .is-presenting[data-kind="text"] .f15-panel { display: none; }
.is-presenting[data-kind="diagram"] .diagram.has-f15 .diagram-view { aspect-ratio: auto; height: max(380px, calc(100dvh - 420px)); }
@media (prefers-reduced-motion: reduce) { .f15 * { transition: none !important; } }
`;

  function addStyle() {
    if (document.getElementById("f15-style")) return;
    const el = document.createElement("style");
    el.id = "f15-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  // ==================== التركيب داخل الموقع ====================

  let cache = null; // الرسم ثابت، فيُبنى مرة واحدة

  // إن رُسمت الأزرار قبل تحميل هذا الملف، نضيف أزرار التسميات الجديدة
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
    if (!cache) cache = stageHtml();
    mount.innerHTML = '<div class="f15"><div class="f15-art">' + cache + "</div></div>";
    const root = mount.firstElementChild;
    const figure = mount.closest(".diagram");
    figure.classList.add("has-f15");
    addMissingChips(figure, window.CHAPTER1_DATA.hotspots[FIG].labels);

    figure.querySelectorAll(".f15-tabs, .f15-panel").forEach(function (el) { el.remove(); });
    const tabs = document.createElement("div");
    tabs.className = "f15-tabs";
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "أقسام الرسم");
    tabs.innerHTML = TABS.map(function (t) { return '<button type="button" data-f15="' + t.id + '"><strong>' + t.title + "</strong><span>" + t.note + "</span></button>"; }).join("");
    figure.querySelector(".diagram-view").before(tabs);
    const panel = document.createElement("div");
    panel.className = "f15-panel";
    figure.querySelector(".diagram-tools").after(panel);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // act: نوع الفعل في التبويب الثالث. 2 (الإنعكاسي) يعرض القوس، وغيره يعرض المراكز
    const view = { tab: "junction", act: 2, card: null, playing: !still, time: 0, step: -1 };

    function sceneId() { return view.tab === "arc" && view.act !== 2 ? "centres" : view.tab; }

    // ---------- العرض ----------

    function paint() {
      const id = sceneId();
      root.querySelectorAll(".f15-scene").forEach(function (el) { el.classList.toggle("is-open", el.dataset.scene === id); });
      tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.f15 === view.tab)); });
      const scene = root.querySelector('[data-scene="' + id + '"]');
      scene.querySelectorAll("[data-hotspot]").forEach(function (el) {
        const on = Number(el.dataset.hotspot) === view.card;
        el.classList.toggle("is-on", on);
        if (el.classList.contains("f15-mark")) el.classList.toggle("is-dim", id === "junction" && view.card !== null && !on);
      });
      // التعتيم في الشكل (١-٤) فقط. الوصلة تقع على العضلة وعند نهاية العصب، فيبقيان ظاهرين معها
      root.querySelectorAll('[data-scene="junction"] .f15-part').forEach(function (el) {
        const p = Number(el.dataset.part);
        el.classList.toggle("is-dim", view.card !== null && view.card !== p && !(view.card === CARD.junction && p !== CARD.section));
      });
      root.querySelectorAll('[data-scene="centres"] [data-act]').forEach(function (el) {
        const on = el.dataset.act === String(view.act);
        el.classList.toggle("is-on", on);
        el.classList.toggle("is-dim", !on);
      });
      paintPanel();
      if (view.playing) play();
    }

    function paintPanel() {
      const active = document.activeElement;
      const key = active && panel.contains(active) ? active.dataset.f15 : null;
      const id = sceneId();
      let html = '<div class="f15-row">' + (still ? "" : '<button type="button" data-f15="play">' + (view.playing ? "إيقاف الحركة" : "تشغيل الحركة") + "</button>") +
        (id === "junction" && view.card !== null ? '<button type="button" data-f15="all">إظهار الشكل كاملاً</button>' : "") + "</div>";
      if (view.tab === "arc") {
        const item = lesson.sections.find(function (s) { return s.id === "sec-actions"; }).items[view.act];
        html += '<div class="f15-acts" role="group" aria-label="أنواع الأفعال العصبية">' + ACTIONS.columns.map(function (c, i) {
          return '<button type="button" data-f15="act-' + i + '" aria-pressed="' + (view.act === i) + '">' + esc(c) + "<span>(" + esc(ACTIONS.rows[0].values[i]) + ")</span></button>";
        }).join("") + "</div>" + (id === "arc" ? '<ol class="f15-steps">' + STEPS.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol><p><small>" + TAG + "</small></p>" : "") + "<p>" + esc(item.text) + "</p>";
      } else html += "<p>" + esc(TEXTS[view.tab]) + "</p>" + (view.tab === "synapse" ? "<p><small>رسم توضيحي لنص صفحة ٩ " + TAG + "</small></p>" : "");
      panel.innerHTML = html;
      view.step = -1;
      if (key !== null) (panel.querySelector('[data-f15="' + key + '"]') || panel.querySelector("button")).focus({ preventScroll: true });
    }

    function markStep(n) {
      if (n === view.step) return;
      view.step = n;
      panel.querySelectorAll(".f15-steps li").forEach(function (li, i) { li.classList.toggle("is-now", i === n); });
    }

    // ---------- الحركة ----------

    const sprite = glowSprite();
    let running = false;
    let last = 0;

    function frame(now) {
      if (!root.isConnected || !view.playing) {
        running = false;
        return;
      }
      // لا رسم وهو مخفي، مثل قسم "الشرح" على الهاتف
      if (root.offsetWidth) {
        const id = sceneId();
        const scene = root.querySelector('[data-scene="' + id + '"]');
        const ctx = scene.querySelector(".f15-pulse").getContext("2d");
        view.time = (view.time + Math.min(60, now - last) / 1000) % LOOPS[id].length;
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);
        LOOPS[id].draw(painter(ctx, sprite), view.time, function (selector, value) {
          scene.querySelectorAll(selector).forEach(function (el) { if (el.style.transform !== value) el.style.transform = value; });
        }, markStep, view.act);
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

    // ---------- الاختيار ----------

    function open(tab, act) {
      if (tab !== view.tab || (act !== undefined && act !== view.act)) view.time = 0;
      view.tab = tab;
      if (act !== undefined) view.act = act;
    }

    // كل بطاقة تعرض تبويبها
    function choose(index) {
      if (index <= CARD.muscle) open("junction");
      else if (index === CARD.synapse) open("synapse");
      else open("arc", 2);
      view.card = index;
      paint();
    }

    function openCard(index) {
      window.BioApp.selectHotspot(index);
      choose(index);
    }

    function chooseAct(act) {
      if (act === 2) return openCard(CARD.arc);
      open("arc", act);
      view.card = null;
      paint();
    }

    root.addEventListener("click", function (event) {
      const el = event.target.closest("[data-hotspot]");
      const act = event.target.closest(".f15-hit[data-act], .f15-row-mark");
      if (!el && !act) return;
      // app.js يتجاهل الضغطة إذا كانت سحباً، فنقرأ النتيجة بعده
      if (el) setTimeout(function () { if (root.isConnected && el.classList.contains("is-selected")) choose(Number(el.dataset.hotspot)); }, 0);
      else if (!moved) chooseAct(Number(act.dataset.act));
    });

    // المراكز ليست تسميات في app.js، فنميز السحب عن الضغط هنا
    let start = null;
    let moved = false;
    root.addEventListener("pointerdown", function (event) { start = [event.clientX, event.clientY]; moved = false; });
    root.addEventListener("pointermove", function (event) { if (start && Math.hypot(event.clientX - start[0], event.clientY - start[1]) > 6) moved = true; });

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
      if (event.key !== "Enter" && event.key !== " ") return;
      const el = event.target.closest(".f15-mark, .f15-row-mark");
      if (!el) return;
      event.preventDefault();
      if (el.dataset.act) chooseAct(Number(el.dataset.act));
      else openCard(Number(el.dataset.hotspot));
    });

    tabs.addEventListener("click", function (event) {
      const b = event.target.closest("button");
      if (!b) return;
      if (b.dataset.f15 === "synapse") openCard(CARD.synapse);
      else if (b.dataset.f15 === "arc") openCard(CARD.arc);
      else {
        open("junction");
        view.card = null;
        paint();
      }
    });

    panel.addEventListener("click", function (event) {
      const b = event.target.closest("[data-f15]");
      if (!b) return;
      const action = b.dataset.f15;
      if (action === "play") view.playing = !view.playing;
      else if (action === "all") view.card = null;
      else return chooseAct(Number(action.slice(4)));
      paint();
    });

    paint();
  }

  // ==================== التسجيل ====================

  const labels = window.CHAPTER1_DATA.hotspots[FIG].labels;
  EXTRA_LABELS.forEach(function (extra) {
    if (!labels.some(function (l) { return l.label === extra.label; })) labels.push(extra);
  });

  function register() { window.BioApp.registerDiagram(FIG, mountFigure); }

  // يعمل مع defer أو بدونه
  if (window.BioApp) register();
  else document.addEventListener("DOMContentLoaded", register);
})();
