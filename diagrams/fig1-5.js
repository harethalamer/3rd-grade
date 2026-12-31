/*
 * diagrams/fig1-5.js | شكل (١-٥) وخريطة تأثير أمراض الجهاز العصبي الخمسة (للاطلاع)
 *
 * يُضاف إلى index.html بعد سطر app.js. السطر جاهز في index-line-fig1-5.txt
 *
 * نصوص الأمراض كلها تُقرأ من CHAPTER1_DATA.diseases، ولا يُعاد كتابتها هنا.
 * ما يوضحه الرسم وحده ولا يذكره الكتاب يحمل شارة "(شرح توضيحي مختصر)".
 * الرسم كله متجهات، بلا صور خارجية. مساحة الرسم 1200 × 1250.
 */
(function () {
  "use strict";

  const FIG = "fig1-5";
  const W = 1200;
  const H = 1250;
  const TAG = "(شرح توضيحي مختصر)";
  const DISEASES = window.CHAPTER1_DATA.diseases;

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

  function points(text) {
    const n = text.split(" ").map(Number);
    const out = [];
    for (let i = 0; i < n.length; i += 2) out.push([n[i], n[i + 1]]);
    return out;
  }

  function tubes(list, colors, count) {
    return layered(count || 10, colors, 0.1, 0.9, function (f) {
      return list.map(function (b) { return ribbon(b.line, b.width, 0.12 + 0.88 * f); }).join("");
    });
  }

  function shadowOf(d) { return '<g transform="translate(6 10)" opacity=".2" filter="url(#f16-soft)">' + path(d, "#0B1B2B") + "</g>"; }

  function shine(x, y, rx, ry, a, o) {
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + a + " " + x + " " + y + ')" fill="url(#f16-gloss)" opacity="' + o + '"/>';
  }

  function narrow(from, to) { return function (t) { return from + (to - from) * t; }; }

  // عرض مستدير الطرفين
  function capsule(w, size) {
    return function (t) {
      const d = Math.min(t, 1 - t);
      return d < size ? w * Math.sqrt(Math.max(0.01, 1 - Math.pow(1 - d / size, 2))) : w;
    };
  }

  // ==================== الألوان ====================

  const SKIN = ["#7A4A34", "#A86F52", "#C89072", "#DCAD8E", "#EAC7AB", "#F4DDC8", "#FFF4EA"];
  const FLESH = ["#4E1518", "#8C3233", "#B95853", "#D68378", "#E9ABA0", "#F6D1C8", "#FFF0EB"];
  const MUSCLE = ["#3D0C0F", "#7A2023", "#AE3B39", "#CF5E55", "#E48878", "#F3B5A4", "#FDE3D9"];
  const BONE = ["#4A3418", "#8C6B3E", "#BD9A66", "#DCC094", "#EBD8B6", "#F6EAD2", "#FFFCF3"];
  const CORD_COLOR = ["#5A2E10", "#9A5C1C", "#CF9233", "#EAB955", "#F6D585", "#FCEBBB", "#FFFBEA"];
  const BLUE = ["#1C2A55", "#2F4684", "#4A69AE", "#6C8FD0", "#93B2E6", "#B9D0F4", "#DCE9FC"];
  const VIOLET = ["#33184F", "#5A3283", "#8154AE", "#A57CCB", "#C5A4E0", "#DFCBF0", "#F6EEFC"];

  // ==================== الدماغ ====================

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

  function stemWidth(t) { return 25 + 25 * Math.exp(-Math.pow((t - 0.32) / 0.22, 2)) + 6 * Math.exp(-Math.pow((t - 0.7) / 0.12, 2)) - 7 * t; }

  const HEAD = { x: 150 - 175 * 0.57, y: 150 - 185 * 0.57, k: 0.57 };

  function placed(line) { return line.map(function (p) { return [HEAD.x + p[0] * HEAD.k, HEAD.y + p[1] * HEAD.k]; }); }

  function inHead(body) { return '<g transform="translate(' + r1(HEAD.x) + " " + r1(HEAD.y) + ") scale(" + HEAD.k + ')">' + body + "</g>"; }

  const BRAIN_PATH = smoothClosed(BRAIN_EDGE);
  const CB_PATH = smoothClosed(CEREBELLUM);
  const STEM_PATH = ribbon(STEM, stemWidth);
  const WRAP = BRAIN_PATH + CB_PATH + smoothOpen(STEM.slice(20));

  // الجمجمة ثم أغشية السحايا: خطوط متحدة المركز حول الدماغ، الأوسع أولاً
  function skullArt() {
    return stroke(WRAP, BONE[1], 122, 1) + stroke(WRAP, BONE[4], 114, 1) + stroke(WRAP, BONE[3], 96, 1) + stroke(WRAP, BONE[5], 88, 0.7, ' stroke-dasharray="2 13"') + stroke(WRAP, BONE[1], 80, 1);
  }

  function meningesArt() {
    return stroke(WRAP, "#8C3A3C", 75, 1) + stroke(WRAP, "#E3A79C", 69, 1) + stroke(WRAP, "#F6D3C9", 60, 1) + stroke(WRAP, "#A65A58", 54, 1) + stroke(WRAP, "#D9EAF2", 49, 1) + stroke(WRAP, "#F3FAFD", 36, 1) +
      stroke(WRAP, "#E9BDB2", 14, 1) + stroke(WRAP, "#9A4A4C", 7, 0.8);
  }

  function brainArt() {
    const c = ["#43201F", "#87504C", "#B67E76", "#D3A298", "#E6C2B7", "#F4DFD6", "#FFF8F4"];
    const grooves = BRAIN_FOLDS.map(smoothOpen).join("") + BRAIN_PATH;
    let brain = path(BRAIN_PATH, "url(#f16-brain)");
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      brain += stroke(grooves, ramp(c, 0.42 - 0.34 * t), r1(29 - 25 * t), r1(10 * (0.12 + 0.13 * t)) / 10, ' transform="translate(-2.5 -3.5)"');
    }
    brain += stroke(grooves, c[6], 11, 0.15, ' transform="translate(5 6.5)"') + stroke(grooves, c[6], 5, 0.26, ' transform="translate(5 6.5)"') + stroke(grooves, c[1], 6.5, 0.5) + stroke(grooves, c[0], 3.4, 0.85) + path(BRAIN_PATH, "url(#f16-brainshade)");
    let folia = "";
    const rim = curve(CEREBELLUM.slice(1, 17), 5);
    for (let i = 1; i < 26; i++) {
      const e = pointAt(rim, i / 26);
      const from = i % 3 ? 0.35 : 0.12;
      const bow = 30 * Math.cos((Math.PI * i) / 26) + 8;
      const p = function (q) { return r1(632 + (e[0] - 632) * q) + " " + r1(556 + (e[1] - 556) * q - Math.sin(Math.PI * q) * bow); };
      folia += "M" + p(from) + "Q" + p(from + 0.3) + " " + p(0.8) + "T" + p(1);
    }
    return '<clipPath id="f16-cb"><path d="' + CB_PATH + '"/></clipPath><g clip-path="url(#f16-cb)">' + path(CB_PATH, "#C6A9A0") + stroke(folia, "#6B3F3A", 4, 0.45) + stroke(folia, "#FFF3EC", 3, 0.5, ' transform="translate(.6 4)"') + stroke(folia, "#43201F", 1.5, 0.75) + stroke(CB_PATH, "#43201F", 20, 0.2) + "</g>" + stroke(CB_PATH, "#43201F", 3, 0.85) +
      '<clipPath id="f16-brainclip"><path d="' + BRAIN_PATH + '"/></clipPath><g clip-path="url(#f16-brainclip)">' + brain + "</g>" + stroke(BRAIN_PATH, c[0], 3, 0.9);
  }

  function stemArt() {
    return layered(14, ["#3B2A20", "#75594A", "#A58674", "#C7AC9A", "#DFCBBC", "#F1E5DB", "#FFFBF7"], 0.08, 0.92, function (f, t) { return ribbon(STEM.map(function (p) { return [p[0] - 5 * t, p[1] + 2 * t]; }), stemWidth, 0.12 + 0.88 * f); });
  }

  // ==================== العمود الفقري والحبل الشوكي ====================

  const NECK = placed([STEM[STEM.length - 1]])[0];
  const SPINE = curve([NECK, [NECK[0] + 1, 530], [NECK[0] + 9, 604], [522, 696], [546, 800], [552, 910], [534, 1030], [512, 1140], [512, 1290]], 4);
  const CANAL = 13;

  function frameAt(t) {
    const p = pointAt(SPINE, t);
    const a = pointAt(SPINE, Math.max(0, t - 0.012));
    const b = pointAt(SPINE, Math.min(1, t + 0.012));
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    return function (x, y) { return [p[0] + u[1] * x + u[0] * y, p[1] - u[0] * x + u[1] * y]; };
  }

  // العنقية والصدرية وما يظهر من القطنية
  const VERTEBRAE = (function () {
    const list = [];
    const sizes = [];
    for (let i = 0; i < 22; i++) sizes.push(i < 7 ? 1 + i * 0.02 : i < 19 ? 1.16 + (i - 7) * 0.035 : 1.68 + (i - 19) * 0.06);
    const sum = sizes.reduce(function (a, b) { return a + b; }, 0);
    let at = 0.03;
    sizes.forEach(function (s, i) {
      const h = (s / sum) * 0.97;
      list.push({ i: i, mid: Math.min(0.999, at + h / 2), end: Math.min(0.999, at + h), h: h * SPINE.total, depth: i < 7 ? 25 + i * 1.6 : i < 19 ? 36 + (i - 7) * 1.4 : 54 });
      at += h;
    });
    return list;
  })();

  function shape(place, pts) { return smoothClosed(pts.map(function (p) { return place(p[0], p[1]); })); }

  function bodyShape(v, k) {
    const h = (v.h / 2 - 2.2) * k;
    const x0 = -CANAL - v.depth * (0.5 + 0.5 * k);
    const x1 = -CANAL - v.depth * (0.5 - 0.5 * k);
    const m = (x1 - x0) * 0.09;
    return shape(frameAt(v.mid), [[x0, -h], [x0 + m, -h], [(x0 + x1) / 2, -h * 0.93], [x1 - m, -h], [x1, -h], [x1, -h * 0.8], [x1 - m, 0], [x1, h * 0.8], [x1, h], [x1 - m, h], [(x0 + x1) / 2, h * 0.93], [x0 + m, h], [x0, h], [x0, h * 0.8], [x0 + m * 1.3, 0], [x0, -h * 0.8]]);
  }

  // القوس والناتئ الشوكي خلف القناة
  function archShape(v, k) {
    const c = v.i < 7 ? [30 + (v.i === 6 ? 14 : v.i * 1.5), 7] : v.i < 19 ? [44, 20 - Math.abs(v.i - 13) * 1.3] : [46, 5];
    const h = v.h * (v.i > 18 ? 0.36 : 0.3) * k;
    const s = CANAL + 4 * (1 - k);
    const e = s + c[0] * (0.25 + 0.75 * k);
    return shape(frameAt(v.mid), [[s, -h], [s + 7, -h * 1.05], [s + c[0] * 0.5, -h * 0.6 + c[1] * 0.42], [e - 4, c[1] - h * 0.75], [e, c[1]], [e - 4, c[1] + h * 0.75], [s + c[0] * 0.5, h * 0.8 + c[1] * 0.42], [s + 7, h * 1.1], [s, h]]);
  }

  function discShape(v, k) {
    const x0 = -CANAL - v.depth;
    return shape(frameAt(v.end), [[x0 - 1 * k, 0], [x0 + 3, -3.4 * k], [-CANAL - 3, -3.4 * k], [-CANAL + 1 * k, 0], [-CANAL - 3, 3.4 * k], [x0 + 3, 3.4 * k]]);
  }

  function spineArt() {
    const arches = layered(6, BONE, 0.12, 0.86, function (f) { return VERTEBRAE.map(function (v) { return archShape(v, 0.35 + 0.65 * f); }).join(""); });
    const bodies = layered(8, BONE, 0.14, 0.92, function (f) { return VERTEBRAE.map(function (v) { return bodyShape(v, 0.5 + 0.5 * f); }).join(""); });
    const discs = layered(4, ["#3B5566", "#7C9DAE", "#B9D2DC", "#EAF5F8"], 0.1, 0.9, function (f) { return VERTEBRAE.map(function (v) { return discShape(v, 0.3 + 0.7 * f); }).join(""); });
    return arches + discs + bodies + layered(4, ["#8A4C52", "#C98F8C", "#EBC9C0", "#FBEDE6"], 0.1, 0.9, function (f) { return ribbon(SPINE, function () { return CANAL * (0.75 + 0.25 * f); }); });
  }

  const CORD = SPINE;

  function cordWidth() { return 8.5; }

  function cordArt() {
    const roots = VERTEBRAE.map(function (v) {
      const a = frameAt(Math.max(0, v.end - 0.02));
      const b = frameAt(v.end);
      return [curve([a(-6, 0), b(-CANAL, -2), b(-CANAL - 16, 5)], 3), curve([a(6, 0), b(CANAL, -2), b(CANAL + 15, 7)], 3)];
    });
    const lines = [].concat.apply([], roots).map(function (l) { return { line: l, width: narrow(2.6, 1.5) }; });
    return tubes(lines, CORD_COLOR, 4) + layered(11, CORD_COLOR, 0.08, 0.95, function (f, t) { return ribbon(CORD.map(function (p) { return [p[0] - 2 * t, p[1]]; }), cordWidth, 0.12 + 0.88 * f); });
  }

  // ==================== الجسم: مقطع جانبي للرأس وأعلى الجذع ====================

  const PROFILE = [[338, 72], [226, 92], [142, 154], [104, 240], [101, 300], [114, 334], [98, 372], [66, 414], [62, 434], [84, 446], [92, 456], [74, 476], [80, 492], [94, 500], [78, 514], [80, 530], [96, 542], [84, 566], [92, 594], [124, 612], [186, 616], [252, 622], [294, 650], [306, 700], [286, 752], [232, 806], [186, 880], [168, 962], [176, 1050], [190, 1140], [194, 1300], [640, 1300], [636, 1140], [656, 1030], [668, 920], [650, 820], [606, 744], [564, 668], [552, 596], [570, 524], [600, 460], [622, 376], [624, 290], [598, 196], [530, 116], [436, 76]];
  const BODY = closedCurve(PROFILE);
  const BODY_PATH = smoothClosed(BODY);

  function bodyArt() {
    // أضلاع خافتة تنزل من العمود إلى الأمام
    const ribs = [];
    for (let i = 0; i < 8; i++) {
      const y = 772 + i * 44;
      const x = pointAt(SPINE, 0.36 + i * 0.05)[0] - 34;
      ribs.push({ line: curve([[x, y - 8], [x - 90, y - 14 + i * 2], [x - 190, y + 22], [Math.max(226, 262 - i * 6), y + 62]], 5), width: capsule(8, 0.05) });
    }
    return shadowOf(BODY_PATH) + path(BODY_PATH, "url(#f16-body)") + '<clipPath id="f16-bodyclip"><path d="' + BODY_PATH + '"/></clipPath><g clip-path="url(#f16-bodyclip)">' +
      // الجلد ثم طبقة تحته
      stroke(BODY_PATH, SKIN[1], 34, 1) + stroke(BODY_PATH, SKIN[3], 28, 1) + stroke(BODY_PATH, SKIN[4], 16, 0.8) + stroke(BODY_PATH, "#F3D9A8", 8, 0.0) +
      '<g opacity=".7">' + tubes(ribs, BONE, 8) + "</g>" + faceArt() + "</g>" + stroke(BODY_PATH, SKIN[0], 2.6, 0.7);
  }

  // تجويف الأنف واللسان والبلعوم والقصبة
  function faceArt() {
    const nasal = [[88, 432], [104, 400], [134, 384], [188, 382], [236, 396], [258, 424], [236, 438], [180, 440], [120, 442]];
    const mouth = [[98, 496], [112, 470], [160, 456], [222, 456], [262, 470], [274, 510], [262, 552], [212, 566], [150, 558], [112, 540]];
    const tongue = [[116, 506], [140, 480], [186, 472], [232, 484], [256, 520], [246, 556], [202, 562], [152, 552], [124, 534]];
    const throat = curve([[258, 420], [280, 460], [292, 520], [306, 580], [336, 640], [350, 720], [346, 800], [338, 860]], 5);
    let rings = "";
    for (let i = 0; i < 11; i++) { const p = pointAt(throat, 0.52 + i * 0.044); rings += "M" + r1(p[0] - 17) + " " + r1(p[1] - 3) + "q17 9 34 0"; }
    return blob(nasal, [160, 414], FLESH, 9, 0.2, 0.12, 0.5) + tubes([[[120, 404], [170, 396], [226, 408]], [[118, 422], [170, 416], [230, 424]]].map(function (p) { return { line: curve(p, 4), width: capsule(7, 0.2) }; }), FLESH, 7) +
      tubes([{ line: curve([[98, 450], [160, 446], [232, 450], [268, 470]], 4), width: narrow(6, 4) }], BONE, 6) + blob(mouth, [180, 510], FLESH, 6, 0.3, 0.02, 0.2) + blob(tongue, [180, 500], FLESH, 13, 0.15, 0.3, 0.86) +
      path("M100 462h11l2 20q-7 5-12 0ZM101 522q6-5 12 0l-2 18h-9Z", "#FFFDF6", ' stroke="#8C6B3E" stroke-width="1.6"') +
      tubes([{ line: throat, width: narrow(15, 17) }], ["#5A1F22", "#8E4745", "#BD7C74", "#DDA99D", "#EEC9BF", "#F8E3DC", "#FFF8F5"], 10) + stroke(rings, "#F7EDE4", 6, 0.7) + stroke(rings, "#8E4745", 1.4, 0.5, ' transform="translate(0 4)"') +
      // العين من الجانب
      '<path d="M112 336Q134 316 166 330Q162 356 132 360Q118 352 112 336Z" fill="#FBF6F2" stroke="#6B3F2E" stroke-width="2.6"/><ellipse cx="124" cy="341" rx="8" ry="13" fill="#7C4718"/><ellipse cx="121.5" cy="341" rx="4" ry="7" fill="#0B0605"/><circle cx="121" cy="336" r="2.4" fill="#FFFFFF"/>' + stroke("M108 334Q132 312 168 328", "#3A1C12", 4, 0.9) + stroke("M106 306Q134 290 172 304", "#4B2A1C", 7, 0.8);
  }

  // المريء والمعدة والأمعاء
  const GULLET = curve([[312, 596], [364, 700], [384, 820], [372, 940], [348, 1000]], 5);

  const STOMACH = [[346, 978], [386, 986], [416, 1026], [410, 1078], [366, 1108], [312, 1108], [276, 1092], [270, 1070], [296, 1058], [320, 1040], [334, 1010]];

  function gutArt() {
    const loops = curve([[284, 1088], [262, 1118], [300, 1138], [380, 1130], [420, 1146], [396, 1170], [310, 1168], [262, 1180], [270, 1206], [350, 1204], [420, 1200], [430, 1226], [340, 1240], [260, 1238], [250, 1290]], 5);
    return tubes([{ line: GULLET, width: capsule(11, 0.04) }], FLESH, 9) + tubes([{ line: loops, width: function (t) { return 15 * (1 + 0.09 * Math.sin(t * 150)); } }], FLESH, 11) + blob(STOMACH, [362, 1048], FLESH, 14, 0.12, 0.14, 0.86) + shine(382, 1026, 12, 26, -18, 0.55) +
      stroke("M392 1012q-18 40-60 64M404 1042q-20 32-56 46", FLESH[1], 1.8, 0.35);
  }

  // عضلات الرقبة والظهر والبطن
  const MUSCLES = [
    { id: "neck", line: curve([[566, 500], [538, 580], [552, 660], [590, 742]], 5), w: 17 },
    { id: "neck", line: curve([[420, 512], [390, 590], [356, 660], [316, 742]], 5), w: 17 },
    { id: "back", line: curve([[612, 760], [634, 860], [636, 960], [618, 1070], [600, 1180], [600, 1300]], 5), w: 20 },
    { id: "belly", line: curve([[204, 950], [206, 1040], [216, 1130], [222, 1300]], 5), w: 19 }
  ];

  function muscleWidth(m) { return function (t) { return m.w * Math.max(0.1, Math.pow(Math.sin(Math.PI * Math.min(1, 0.01 + 0.94 * t)), 0.55)); }; }

  function musclesArt() {
    return MUSCLES.map(function (m) {
      const w = muscleWidth(m);
      let strands = "";
      for (let k = -3; k <= 3; k++) strands += smoothOpen(m.line.map(function (p, i) { const q = offsetLine([m.line[Math.max(0, i - 1)], p, m.line[Math.min(m.line.length - 1, i + 1)]], (k / 4) * w(i / (m.line.length - 1)))[1]; return q; }));
      let bands = "";
      if (m.id === "belly") for (let i = 1; i < 6; i++) { const p = pointAt(m.line, i / 6); bands += "M" + r1(p[0] - 17) + " " + r1(p[1]) + "q17 7 34 0"; }
      return layered(11, MUSCLE, 0.1, 0.86, function (f, t) { return ribbon(m.line.map(function (p) { return [p[0] - 4 * t, p[1]]; }), w, 0.08 + 0.92 * f); }) + stroke(strands, MUSCLE[0], 1.5, 0.45) + stroke(strands, "#FFD9CC", 1, 0.4, ' transform="translate(1.6 0)"') + stroke(bands, "#F6E3D6", 5, 0.85);
    }).join("");
  }

  // ==================== المكبرات ====================

  const LENS = { x: 934, y: 452, r: 214 };

  // الفيروس: قفيصة عشرينية الأوجه تُحسب نقاطها في ثلاثة أبعاد
  function virusArt() {
    const g = (1 + Math.sqrt(5)) / 2;
    const base = [];
    [-1, 1].forEach(function (a) { [-g, g].forEach(function (b) { base.push([0, a, b], [a, b, 0], [b, 0, a]); }); });
    const unit = function (v) { const l = Math.hypot(v[0], v[1], v[2]); return v.map(function (c) { return c / l; }); };
    const five = base.map(unit);
    const dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
    const faces = [];
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (dist(five[i], five[j]) < 1.1 && dist(five[j], five[k]) < 1.1 && dist(five[i], five[k]) < 1.1) faces.push([five[i], five[j], five[k]]);
    const three = faces.map(function (f) { return unit([0, 1, 2].map(function (c) { return f[0][c] + f[1][c] + f[2][c]; })); });
    const seen = {};
    const n = 7;
    faces.forEach(function (f) {
      for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) {
        const p = unit([0, 1, 2].map(function (c) { return (f[0][c] * a + f[1][c] * b + f[2][c] * (n - a - b)) / n; }));
        seen[p.map(function (v) { return Math.round(v * 1000); }).join()] = p;
      }
    });
    const turn = function (v) {
      const a = 0.42;
      const b = 0.3;
      const x = v[0] * Math.cos(a) + v[2] * Math.sin(a);
      const z = -v[0] * Math.sin(a) + v[2] * Math.cos(a);
      return [x, v[1] * Math.cos(b) - z * Math.sin(b), v[1] * Math.sin(b) + z * Math.cos(b)];
    };
    const near = function (p, list) { return Math.min.apply(null, list.map(function (q) { return dist(p, q); })); };
    const rnd = random(5);
    const SEA = ["#04202E", "#0A3F57", "#126683", "#1F8CA8", "#4DB4C6", "#97DAE0", "#E8FBFB"];
    const SUN = ["#3A2A05", "#6E5410", "#A88620", "#CFAE3A", "#E6CD68", "#F5E7A6", "#FFFBE6"];
    const balls = Object.keys(seen).map(function (key) {
      const p = seen[key];
      const d5 = near(p, five);
      const d3 = near(p, three);
      // نتوء عند المحور الخماسي، ثم أخدود حوله، ثم نتوء عند المحور الثلاثي
      const height = 1 + 0.075 * Math.exp(-Math.pow(d5 / 0.17, 2)) - 0.055 * Math.exp(-Math.pow((d5 - 0.3) / 0.1, 2)) + 0.05 * Math.exp(-Math.pow(d3 / 0.2, 2));
      const q = turn(p);
      return { x: q[0] * height, y: q[1] * height, z: q[2], gold: d5 < 0.18 || (d3 < 0.12 && rnd() > 0.3), h: height };
    }).filter(function (b) { return b.z > -0.12; }).sort(function (a, b) { return a.z - b.z; });
    const R = 148;
    return '<ellipse cx="10" cy="166" rx="120" ry="18" fill="#0B1B2B" opacity=".22" filter="url(#f16-soft)"/><circle r="142" fill="#062B3C"/>' + balls.map(function (b) {
      const c = b.gold ? SUN : SEA;
      const light = Math.max(0, Math.min(1, 0.4 + 0.3 * b.z - 0.32 * b.x * 0.7 - 0.4 * b.y + (b.h - 1) * 2.6));
      const r = 14.5 * (0.72 + 0.28 * Math.max(0, b.z)) * (b.h > 1.03 ? 1.12 : 1) * (0.94 + rnd() * 0.12);
      const x = b.x * R;
      const y = b.y * R;
      const dot = function (dx, dy, k, t, o) { return '<circle cx="' + r1(x + dx * r) + '" cy="' + r1(y + dy * r) + '" r="' + r1(r * k) + '" fill="' + ramp(c, Math.min(1, t)) + '"' + (o ? ' opacity="' + o + '"' : "") + "/>"; };
      return dot(0.08, 0.1, 1.06, 0.06 + light * 0.1) + dot(0, 0, 0.94, 0.14 + light * 0.36) + dot(-0.12, -0.14, 0.7, 0.2 + light * 0.46) + dot(-0.22, -0.26, 0.42, 0.28 + light * 0.56) + dot(-0.3, -0.36, 0.16, 0.5 + light * 0.5, 0.85);
    }).join("") + '<circle r="156" fill="url(#f16-orb)"/>';
  }

  // البكتريا العصوية، وفي طرف بعضها بوغ منتفخ
  function bacilliArt() {
    const ROD = ["#2B0F3A", "#56246E", "#8646A0", "#AE73C4", "#CFA2DF", "#E8CDF1", "#FBF1FE"];
    const rods = [[-120, -96, 24, 116, 1], [-6, -134, -32, 104, 0], [104, -84, 62, 118, 1], [-138, 26, -52, 112, 0], [-26, -12, 14, 136, 1], [112, 48, -22, 122, 0], [-72, 118, 8, 118, 1], [54, 128, 38, 104, 1], [22, 66, -64, 86, 0]];
    const rnd = random(9);
    return rods.map(function (r) {
      const half = r[3] / 2;
      const line = curve([[-half, 0], [-half / 3, -3], [half / 3, 3], [half, 0]], 3);
      let hairs = "";
      for (let i = 0; i < 9; i++) {
        const x = -half + (r[3] * i) / 8;
        const s = i % 2 ? 1 : -1;
        hairs += "M" + r1(x) + " " + s * 9 + "q" + r1(rnd() * 14 - 7) + " " + s * 12 + " " + r1(rnd() * 16 - 8) + " " + r1(s * (22 + rnd() * 10));
      }
      const spore = r[4] ? blob([[half - 12, 0], [half - 6, -14], [half + 8, -18], [half + 22, -11], [half + 27, 0], [half + 22, 11], [half + 8, 18], [half - 6, 14]], [half + 3, -6], ["#1E3A2A", "#3F6E50", "#6CA07C", "#9CC7A6", "#C6E2CB", "#E6F4E8", "#FFFFFF"], 9, 0.12, 0.1, 0.95) : "";
      return '<g transform="translate(' + r[0] + " " + r[1] + ") rotate(" + r[2] + ')"><g transform="translate(5 9)" opacity=".2">' + path(ribbon(line, capsule(14, 0.13)), "#0B1B2B") + "</g>" + stroke(hairs, "#8646A0", 1.4, 0.45) +
        layered(11, ROD, 0.1, 0.92, function (f, t) { return ribbon(line.map(function (p) { return [p[0], p[1] - 4 * t]; }), capsule(14, 0.13), 0.08 + 0.92 * f); }) + spore + "</g>";
    }).join("");
  }

  // رذاذ متطاير من فم المريض، وفي القطرات الكبيرة جراثيم
  const DROPS = [[-96, -44, 40], [-124, 52, 31], [-20, 76, 28], [-34, -108, 23], [16, -34, 17], [-172, -10, 16], [-66, 134, 15], [40, 34, 11], [-134, -112, 13], [52, -8, 7], [62, 16, 6], [-58, 24, 9], [30, -78, 8], [-6, 20, 7]];

  function dropletsArt() {
    const face = [[236, -190], [150, -186], [128, -150], [112, -104], [84, -66], [92, -48], [116, -42], [104, -22], [114, -4], [130, 4], [114, 16], [104, 36], [122, 54], [112, 84], [128, 116], [176, 136], [240, 140]];
    const rnd = random(17);
    return blob(face, [220, -40], SKIN, 14, 0.4, 0.16, 0.74) + '<path d="M112 -2Q140 -6 158 6Q140 18 112 14Z" fill="#5A1418"/>' + DROPS.map(function (d) {
      let germs = "";
      if (d[2] > 20) for (let i = 0; i < Math.round(d[2] / 7); i++) {
        const a = i * 2.4 + d[2];
        const q = Math.sqrt((i + 0.3) / Math.round(d[2] / 7)) * d[2] * 0.66;
        const x = r1(d[0] + Math.cos(a) * q);
        const y = r1(d[1] + Math.sin(a) * q);
        germs += '<g transform="translate(' + x + " " + y + ") rotate(" + Math.round(rnd() * 180) + ')"><ellipse cx="-4.2" rx="5" ry="5.6" fill="#8E2A3C"/><ellipse cx="4.2" rx="5" ry="5.6" fill="#8E2A3C"/><ellipse cx="-5" cy="-1.6" rx="2.2" ry="2" fill="#F2A3AE"/><ellipse cx="3.4" cy="-1.6" rx="2.2" ry="2" fill="#F2A3AE"/></g>';
      }
      return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="' + d[2] + '" fill="url(#f16-drop)" stroke="#5C9DBA" stroke-width="1.6"/>' + germs + '<ellipse cx="' + r1(d[0] - d[2] * 0.36) + '" cy="' + r1(d[1] - d[2] * 0.44) + '" rx="' + r1(d[2] * 0.3) + '" ry="' + r1(d[2] * 0.17) + '" transform="rotate(-34 ' + r1(d[0] - d[2] * 0.36) + " " + r1(d[1] - d[2] * 0.44) + ')" fill="#FFFFFF" opacity=".9"/>';
    }).join("");
  }

  // وصلة عصبية هادئة: ناقلات قليلة في الفراغ
  const UPPER_END = [[-34, -230], [34, -230], [40, -150], [86, -108], [112, -64], [96, -30], [40, -20], [0, -18], [-40, -20], [-96, -30], [-112, -64], [-86, -108], [-40, -150]];
  const LOWER_END = [[-120, 58], [-60, 44], [0, 40], [60, 44], [120, 58], [128, 90], [86, 126], [48, 166], [40, 232], [-40, 232], [-48, 166], [-86, 126], [-128, 90]];

  function synapseArt() {
    const balls = [[-58, -72], [-18, -58], [28, -78], [64, -56], [-8, -104], [-44, -44]];
    let cups = "";
    for (let x = -84; x <= 84; x += 28) cups += "M" + (x - 8) + " " + r1(44 + Math.abs(x) * 0.1) + "q2 14 8 14t8 -14";
    return blob(LOWER_END, [-10, 90], VIOLET, 28, 0.15, 0.12, 0.9) + stroke(cups, "#33184F", 6, 0.8) + stroke(cups, "#DFCBF0", 2.6, 0.95) + blob(UPPER_END, [-14, -96], BLUE, 28, 0.15, 0.12, 0.9) + balls.map(function (b) {
      return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="13" fill="url(#f16-vesicle)" stroke="#2F4684" stroke-width="1.6"/><circle cx="' + (b[0] - 3) + '" cy="' + (b[1] + 2) + '" r="2.6" fill="#C98D2E"/><circle cx="' + (b[0] + 4) + '" cy="' + (b[1] - 1) + '" r="2.6" fill="#C98D2E"/>';
    }).join("");
  }

  // موجتان: منتظمة، وأخرى مضطربة
  function wave(kind) {
    const line = [];
    for (let x = -206; x <= 206; x += 4) line.push([x, kind ? 76 + 46 * Math.sin(x / 19 + 1.6 * Math.sin(x / 37)) * (0.45 + 0.55 * Math.sin(x / 53 + 1)) + 13 * Math.sin(x / 6.5) : -84 + 38 * Math.sin(x / 24)]);
    line.total = curve(line, 4).total;
    return line;
  }
  const WAVES = [wave(0), wave(1)];

  function wavesArt() {
    const colors = [["#083B3E", "#17646A", "#2A9096", "#57B9BB", "#93D9D6", "#C9F0EC", "#F0FFFC"], ["#4B1030", "#8A2A5C", "#B94A84", "#D67CA9", "#EBACC9", "#F8D6E5", "#FFF4F9"]];
    const enzyme = function (x, y, k, a, c) {
      return '<g transform="translate(' + x + " " + y + ") rotate(" + a + ") scale(" + k + ')">' + blob([[-30, -6], [-20, -26], [4, -30], [24, -22], [30, -4], [12, 0], [14, 12], [30, 14], [16, 28], [-8, 30], [-26, 18]], [-8, -8], c, 9, 0.15, 0.12, 0.92) + "</g>";
    };
    return WAVES.map(function (w, i) { return stroke(smoothOpen(w), "#0B1B2B", 12, 0.1, ' transform="translate(3 7)"') + tubes([{ line: w, width: function () { return 5.5; } }], colors[i], 8); }).join("") +
      enzyme(-104, -12, 0.95, 0, colors[0]) + enzyme(-6, -6, 0.95, 30, colors[0]) + enzyme(92, -14, 0.95, -20, colors[0]) + enzyme(-86, 152, 0.8, 80, colors[1]) + enzyme(40, 160, 1, 200, colors[1]);
  }

  const LENS_ART = { meningitis: dropletsArt, polio: virusArt, tetanus: bacilliArt, depression: synapseArt, schizophrenia: wavesArt };

  // ==================== ما يظهر لكل مرض ====================

  function stemPoint(t) { return placed([pointAt(STEM, t)])[0]; }

  // نقطة على وسط السحايا، خارج حافة الدماغ
  function ringPoint(t) {
    const ring = curve(BRAIN_EDGE.concat([BRAIN_EDGE[0]]), 12);
    const p = pointAt(ring, t);
    const len = Math.hypot(p[0] - 440, p[1] - 380);
    return placed([[p[0] + ((p[0] - 440) / len) * 20, p[1] + ((p[1] - 380) / len) * 20]])[0];
  }

  // on: الأجزاء المضاءة. lens: نقطة الجسم التي يخرج منها المكبر. notes: توضيحات بلا بطاقة
  const PLATES = {
    meningitis: {
      color: "#D4574F", on: ["meninges"], lens: [82, 434], lensText: ["الرذاذ المتطاير من فم المريض"], spray: [[14, 424, 6], [28, 446, 8], [12, 468, 7], [40, 470, 5], [46, 428, 4], [30, 492, 5]],
      marks: [{ text: [["الخلايا السحائية", 934, 74], ["المحيطة بالدماغ", 934, 122]], line: [[782, 98], [690, 98], ringPoint(0.5)] }],
      notes: [{ text: [["الأنف", 46, 340]], line: [[48, 368], [74, 414]] }]
    },
    polio: {
      color: "#1787A6", on: ["stem", "cord", "gut"], lens: stemPoint(0.86), lensText: ["الفيروس المسبب", "لمرض شلل الأطفال"], virus: true,
      marks: [{ text: [["النخاع المستطيل", 934, 84]], line: [[790, 84], [690, 84], stemPoint(0.72)] }, { text: [["الحبل الشوكي", 940, 930]], line: [[806, 930], [556, 912]] }, { text: [["تأثيرات شلل الأطفال", 924, 1160]], line: [[726, 1160], [512, 1160]], card: 1 }],
      notes: [{ text: [["الجهاز الهضمي", 940, 1045]], line: [[816, 1045], [396, 1056]] }]
    },
    tetanus: {
      color: "#C06A17", on: ["brain", "stem", "cord", "muscles"], lens: [552, 860], lensText: ["البكتريا العصوية"],
      marks: [{ text: [["الجهاز العصبي المركزي", 934, 84]], line: [[708, 84], [680, 84], [500, 250]] }],
      notes: [{ text: [["عضلات الرقبة", 940, 880]], line: [[822, 880], [590, 726]] }, { text: [["عضلات الظهر", 940, 980]], line: [[826, 980], [634, 980]] }, { text: [["عضلات", 82, 1010], ["البطن", 82, 1056]], line: [[136, 1034], [206, 1050]] }]
    },
    depression: {
      color: "#4F5BA6", on: ["brain"], lens: [440, 260], lensText: ["إشارات أقل بين خليتين"], tagged: true,
      marks: [{ text: [["الدماغ", 934, 84]], line: [[860, 84], [690, 84], [520, 230]], tag: true }], notes: []
    },
    schizophrenia: {
      color: "#8A4A9E", on: ["brain", "stem", "cord"], lens: [440, 260], lensText: ["الانزيمات والناقلات العصبية"], tagged: true,
      marks: [{ text: [["الجهاز العصبي المركزي", 934, 84]], line: [[708, 84], [680, 84], [520, 230]] }], notes: []
    }
  };

  // ==================== تجميع الرسم ====================

  function stop(at, color, opacity) { return '<stop offset="' + at + '" stop-color="' + color + '"' + (opacity === undefined ? "" : ' stop-opacity="' + opacity + '"') + "/>"; }

  function grad(kind, id, stops, extra) { return "<" + kind + 'Gradient id="f16-' + id + '"' + (extra || "") + ">" + stops + "</" + kind + "Gradient>"; }

  function defs() {
    return "<defs>" + grad("radial", "gloss", stop(0, "#FFFFFF", 0.95) + stop(0.45, "#FFFFFF", 0.4) + stop(1, "#FFFFFF", 0)) +
      grad("linear", "body", stop(0, "#F3D9CC") + stop(0.45, "#EDC9BB") + stop(1, "#DDAE9F"), ' x1="0" y1="0" x2="1" y2="1"') +
      grad("linear", "brain", stop(0, "#F0D3C9") + stop(0.55, "#DDB0A5") + stop(1, "#C08E84"), ' x1=".15" y1="0" x2=".7" y2="1"') + grad("radial", "brainshade", stop(0, "#FFFFFF", 0.2) + stop(0.4, "#FFFFFF", 0) + stop(1, "#1B0F2A", 0.42), ' cx=".4" cy=".35" r=".68"') +
      grad("radial", "orb", stop(0, "#FFFFFF", 0.14) + stop(0.5, "#FFFFFF", 0) + stop(0.86, "#021019", 0.2) + stop(0.95, "#021019", 0.22) + stop(1, "#021019", 0), ' fx=".34" fy=".28"') +
      grad("radial", "drop", stop(0, "#FFFFFF", 0.55) + stop(0.55, "#CDE9F4", 0.6) + stop(0.88, "#8CC3DB", 0.75) + stop(1, "#4E93B4", 0.9), ' fx=".36" fy=".3"') +
      grad("radial", "vesicle", stop(0, "#FFFFFF") + stop(0.6, "#DDE8FA") + stop(1, "#93B2E6")) + grad("radial", "field", stop(0, "#FFFFFF") + stop(0.7, "#F3F7F9") + stop(1, "#D9E4EA")) +
      '<clipPath id="f16-lensclip"><circle r="' + (LENS.r - 4) + '"/></clipPath><filter id="f16-soft" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="8"/></filter></defs>';
  }

  function svg(body, extra) { return '<svg class="f16-svg" viewBox="0 0 ' + W + " " + H + '"' + (extra || ' aria-hidden="true"') + ">" + body + "</svg>"; }

  // جزء من الجسم: رسمه، وفوقه لون المرض، وتوهج على حافته
  function site(id, body, shape, wrap) {
    const tint = '<path class="f16-tint" d="' + shape + '"/>';
    return (wrap ? inHead(path(shape, "#F0DDD4")) : "") + '<g class="f16-site" data-site="' + id + '">' + (wrap ? inHead(body + tint) : body + tint) + "</g>";
  }

  function plateSvg() {
    const muscle = MUSCLES.map(function (m) { return ribbon(m.line, muscleWidth(m)); }).join("");
    const cord = ribbon(CORD, cordWidth);
    return svg(defs() + '<g class="f16-body">' + bodyArt() + inHead(skullArt()) + "</g>" + '<g clip-path="url(#f16-bodyclip)">' + site("gut", gutArt(), "") + site("muscles", musclesArt(), muscle) + '<g class="f16-body">' + spineArt() + "</g>" +
      '<g class="f16-site f16-ring" data-site="meninges">' + inHead(meningesArt() + '<path class="f16-tint" d="' + WRAP + '"/>') + "</g>" + site("cord", cordArt(), cord) + site("stem", stemArt(), STEM_PATH, true) + site("brain", brainArt(), BRAIN_PATH + CB_PATH, true) + "</g>");
  }

  function text(cls, x, y, content) { return '<text class="' + cls + '" x="' + x + '" y="' + y + '" dy=".32em">' + content + "</text>"; }

  function linePath(pts) { return "M" + pts.map(function (p) { return r1(p[0]) + " " + r1(p[1]); }).join("L"); }

  function leader(pts) {
    const tip = pts[pts.length - 1];
    return '<path class="f16-line-halo" d="' + linePath(pts) + '"/><path class="f16-line" d="' + linePath(pts) + '"/><circle class="f16-tip" cx="' + r1(tip[0]) + '" cy="' + r1(tip[1]) + '" r="6"/>';
  }

  function lensSvg(id) {
    const p = PLATES[id];
    const at = p.lens;
    const d = Math.atan2(LENS.y - at[1], LENS.x - at[0]);
    const edge = [-1, 1].map(function (s) { return [LENS.x - Math.sin(d) * LENS.r * s * 0.94 - Math.cos(d) * LENS.r * 0.34, LENS.y + Math.cos(d) * LENS.r * s * 0.94 - Math.sin(d) * LENS.r * 0.34]; });
    // الرذاذ يصل من خارج الجسم، فلا مخروط تكبير يعبر الوجه بل قطرات أمام الأنف
    const cone = p.spray ? p.spray.map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="url(#f16-drop)" stroke="#5C9DBA" stroke-width="1.4"/>'; }).join("") : '<path class="f16-cone" d="M' + at.map(r1).join(" ") + "L" + edge[0].map(r1).join(" ") + "L" + edge[1].map(r1).join(" ") + 'Z"/>';
    return cone + '<circle class="f16-source" cx="' + r1(at[0]) + '" cy="' + r1(at[1]) + '" r="13"/>' +
      '<g transform="translate(' + LENS.x + " " + LENS.y + ')"><circle r="' + (LENS.r + 4) + '" cy="8" fill="#0B1B2B" opacity=".16" filter="url(#f16-soft)"/><circle r="' + LENS.r + '" fill="url(#f16-field)"/><g clip-path="url(#f16-lensclip)">' + LENS_ART[id]() + '</g><circle class="f16-rim" r="' + LENS.r + '"/></g>';
  }

  // أرقام البطاقات: 0 و1 من data.js، ثم الأمراض الخمسة بترتيب الكتاب
  const FIRST = 2;

  function cardOf(id) { return FIRST + DISEASES.findIndex(function (d) { return d.id === id; }); }

  function overlaySvg(id) {
    const p = PLATES[id];
    const card = cardOf(id);
    const shapes = { meninges: "", stem: smoothOpen(placed(STEM)), cord: smoothOpen(CORD), brain: "", muscles: MUSCLES.map(function (m) { return smoothOpen(m.line); }).join(""), gut: smoothOpen(GULLET) };
    const head = smoothClosed(placed(BRAIN_EDGE));
    const hits = (p.on.indexOf("brain") >= 0 || p.on.indexOf("meninges") >= 0 ? '<path class="f16-area" d="' + head + '"/><path class="f16-wire" d="' + head + '"/>' : "") + '<path class="f16-wire" d="' + p.on.map(function (s) { return shapes[s]; }).join("") + '"/>';
    const marks = p.marks.map(function (m) {
      return '<g class="f16-mark" data-hotspot="' + (m.card === undefined ? card : m.card) + '" role="button" tabindex="0" aria-label="' + m.text.map(function (t) { return t[0]; }).join(" ") + '">' + leader(m.line) + m.text.map(function (t) {
        const w = t[0].length * 18 + 24;
        return '<rect class="f16-area" x="' + (t[1] - w / 2) + '" y="' + (t[2] - 34) + '" width="' + w + '" height="68"/>' + text("dg-label", t[1], t[2], t[0]);
      }).join("") + (m.tag ? text("dg-label f16-tag", m.text[0][1], m.text[0][2] + 46, TAG) : "") + "</g>";
    }).join("");
    const notes = p.notes.map(function (m) { return leader(m.line) + m.text.map(function (t) { return text("dg-label f16-small", t[1], t[2], t[0]); }).join(""); }).join("");
    let y = LENS.y + LENS.r + 48;
    const under = p.lensText.map(function (l, i) { return text("dg-label f16-lens-name", LENS.x, y + i * 46, l); }).join("");
    y += p.lensText.length * 46;
    const disease = DISEASES[card - FIRST];
    const extra = disease.incubation ? text("dg-label f16-incubation", LENS.x, y + 8, "فترة الحضانة: " + esc(disease.incubation)) : p.tagged ? text("dg-label f16-tag", LENS.x, y, TAG) : "";
    return svg('<g class="f16-hit" data-hotspot="' + card + '">' + hits + "</g>" + '<g class="f16-hit" data-hotspot="' + (p.virus ? 0 : card) + '"><circle class="f16-area" cx="' + LENS.x + '" cy="' + LENS.y + '" r="' + LENS.r + '"/></g>' + '<g class="f16-notes">' + notes + under + extra + "</g>" + marks, ' role="group" aria-label="' + esc(disease.name) + '"');
  }

  function stageHtml() {
    return "<div>" + plateSvg() + "</div>" + DISEASES.map(function (d) { return '<div class="f16-lens" data-id="' + d.id + '">' + svg(lensSvg(d.id)) + "</div>"; }).join("") +
      '<canvas class="f16-pulse" width="' + W + '" height="' + H + '"></canvas>' + DISEASES.map(function (d) { return '<div class="f16-over" data-id="' + d.id + '">' + overlaySvg(d.id) + "</div>"; }).join("");
  }

  // ==================== الحركة ====================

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

  const NOSE_ROUTE = curve([[2, 452], [40, 444], [86, 432], [160, 412], [232, 404], [262, 372], [330, 360]], 5);
  const GUT_ROUTE = curve([[366, 1040], [420, 1010], [486, 984], [546, 950]], 5);
  const CORD_UP = CORD.filter(function (p) { return p[1] < 952; }).reverse();
  const HEAD_RING = placed(curve(BRAIN_EDGE.concat([BRAIN_EDGE[0]]), 12));
  const NERVES_OUT = [[[466, 560], [510, 570], [546, 610]], [[468, 566], [430, 576], [392, 590]], [[550, 860], [596, 862], [634, 880]], [[548, 940], [596, 950], [634, 970]], [[540, 1000], [400, 1040], [212, 1060]]].map(function (p) { return curve(p, 4); });

  function inLens(p) { return [LENS.x + p[0], LENS.y + p[1]]; }

  const LOOPS = {
    meningitis: {
      length: 5,
      draw: function (p, t) {
        DROPS.forEach(function (d, i) { const k = (t / 5 + i * 0.137) % 1; p.glow(inLens([110 - 300 * k, d[1] * k]), 7 + (i % 3) * 2, 0.6 * Math.sin(Math.PI * k)); });
        p.run(NOSE_ROUTE, t, 0.2, 2.2, 17);
        for (let i = 0; i < 26; i++) { const k = i / 26; p.glow(pointAt(HEAD_RING, k), 26, t > 2.1 ? 0.5 * Math.sin(Math.PI * Math.min(1, (t - 2.1) / 2.6)) * (0.6 + 0.4 * Math.sin(i * 2 + t * 5)) : 0); }
      }
    },
    polio: {
      length: 5.4,
      draw: function (p, t) {
        p.flash([366, 1050], t, 0, 1, 60);
        p.run(GUT_ROUTE, t, 0.6, 1.6, 18);
        p.run(CORD_UP, t, 1.6, 3.6, 20);
        p.flash(stemPoint(0.76), t, 3.4, 5, 66);
      }
    },
    tetanus: {
      length: 4,
      draw: function (p, t) {
        p.run(CORD.slice(0, -20), t, 0, 1.8, 19);
        NERVES_OUT.forEach(function (l, i) { p.run(l, t, 0.4 + Math.min(i, 4) * 0.28, 1.4 + Math.min(i, 4) * 0.28, 14); });
        // شد العضلات: ارتعاش ضوئي على طولها
        MUSCLES.forEach(function (m, i) { const a = t > 1.5 ? Math.sin((Math.PI * (t - 1.5)) / 2.5) : 0; for (let k = 0.1; k < 0.95; k += 0.14) p.glow(pointAt(m.line, k), 22, a * (0.35 + 0.25 * Math.sin(t * 26 + k * 20 + i))); });
      }
    },
    depression: {
      length: 7,
      draw: function (p, t) {
        [[-40, 0], [18, 2.4], [58, 4.6]].forEach(function (d) { const k = (t - d[1]) / 2.2; if (k > 0 && k < 1) p.glow(inLens([d[0], -18 + 62 * k]), 13, 0.85 * Math.sin(Math.PI * k)); });
        p.flash([350, 260], t, 1, 6, 80);
      }
    },
    schizophrenia: {
      length: 5,
      draw: function (p, t) {
        const k = t / 5;
        for (let i = 0; i < 3; i++) p.glow(inLens(pointAt(WAVES[0], (k + i / 3) % 1)), 17, 0.95);
        for (let i = 0; i < 4; i++) p.glow(inLens(pointAt(WAVES[1], (k * (i % 2 ? 2 : 1) + i * 0.21 + 0.06 * Math.sin(t * 9 + i)) % 1)), 11 + 6 * Math.abs(Math.sin(t * 7 + i * 2)), 0.9);
        p.flash([290, 230], t, 0, 1.5, 62);
        p.flash([430, 270], t, 1, 1.9, 56);
        p.flash([350, 290], t, 2.7, 4.4, 66);
      }
    }
  };

  // ==================== البطاقات، بنص الكتاب من data.js ====================

  function sentenceFrom(d, start) {
    const all = d.textbookText.join(" ");
    const i = all.indexOf(start);
    return i < 0 ? all : all.slice(i);
  }

  const CARD_TEXT = {
    meningitis: function (d) { return [d.cause + ".", d.transmission]; },
    polio: function (d) { return [d.cause + ".", d.transmission + "."]; },
    tetanus: function (d) { return [d.cause + ".", sentenceFrom(d, "مرض خطير يصيب")]; },
    depression: function (d) { return [d.textbookText[0], d.textbookText[1] + " ولا يحدد الكتاب موقعاً معيناً لهذا المرض " + TAG + "."]; },
    schizophrenia: function (d) { return [d.textbookText[0], d.textbookText[1]]; }
  };

  // العلاج والوقاية كما فصلهما الكتاب أو جمعهما
  function careOf(d) {
    const list = function (title, items) { return items && items.length ? "<h3>" + title + "</h3><ul>" + items.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" : ""; };
    return d.combinedRemedyPrevention ? list("العلاج والوقاية", d.remedy && d.remedy.length ? d.remedy : d.prevention) : list("العلاج", d.remedy) + list("الوقاية", d.prevention);
  }

  function buildLabels() {
    return DISEASES.map(function (d) {
      const t = CARD_TEXT[d.id](d);
      return { label: d.name, desc: t[0], function: t[1], term: d.englishTerm.term, speak: d.englishTerm.speak, textbookBased: true };
    });
  }

  // ==================== التنسيق ====================

  const CSS = `
.diagram.has-f16 .diagram-view { aspect-ratio: 1200 / 1250; }
.f16 { container-type: size; width: 100%; height: 100%; display: grid; place-items: center; }
.f16-art { position: relative; width: 100%; width: min(100cqw, 96cqh); aspect-ratio: 1200 / 1250; --now: #1787A6; --name: var(--now); }
[data-theme="dark"] .f16-art { --name: color-mix(in srgb, var(--now) 50%, #FFFFFF); }
.f16-art > div, .f16-pulse { position: absolute; inset: 0; width: 100%; height: 100%; }
.f16-art { overflow: hidden; }
.f16-svg { display: block; width: 100%; height: 100%; }
.f16-pulse { pointer-events: none; }
.f16-lens, .f16-over { visibility: hidden; opacity: 0; transition: opacity .35s, visibility .35s; }
.f16-lens { pointer-events: none; }
.f16-lens.is-open, .f16-over.is-open { visibility: visible; opacity: 1; }
.f16-site { transition: opacity .35s; opacity: .3; }
.f16-ring { opacity: .7; }
.f16-site.is-on { opacity: 1; }
.f16-tint { fill: var(--now); stroke: var(--now); stroke-width: 7; stroke-linejoin: round; opacity: 0; transition: opacity .35s; }
.f16-site.is-on .f16-tint { fill-opacity: .3; stroke-opacity: .75; opacity: 1; }
.f16-ring .f16-tint { fill: none; stroke-width: 74; }
.f16-ring.is-on .f16-tint { stroke-opacity: .5; }
.f16-cone { fill: var(--now); opacity: .13; }
.f16-source { fill: none; stroke: var(--now); stroke-width: 5; }
.f16-rim { fill: none; stroke: var(--now); stroke-width: 7; }
.f16-svg text { font-family: var(--font); font-size: 40px; font-weight: 600; text-anchor: middle; direction: rtl; fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 8px; stroke-linejoin: round; pointer-events: none; }
.f16-svg text.f16-small { font-size: 35px; font-weight: 500; fill: var(--muted); }
.f16-svg text.f16-lens-name { font-size: 38px; fill: var(--name); }
.f16-svg text.f16-incubation { font-size: 40px; font-weight: 700; }
.f16-svg text.f16-tag { font-size: 32px; font-weight: 500; fill: var(--muted); }
.f16-hit, .f16-mark { cursor: pointer; }
.f16-mark:focus { outline: none; }
.f16-mark:focus-visible text { text-decoration: underline; }
.f16-area { fill: transparent; pointer-events: all; }
.f16-wire { fill: none; stroke: transparent; stroke-width: 44; pointer-events: stroke; }
.f16-notes { pointer-events: none; }
.f16-line-halo { fill: none; stroke: var(--bg); stroke-width: 8; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
.f16-line { fill: none; stroke: var(--text); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.f16-tip { fill: var(--text); stroke: var(--bg); stroke-width: 2.5; }
.labels-hidden .f16-mark path, .labels-hidden .f16-mark circle, .labels-hidden .f16-notes path, .labels-hidden .f16-notes circle { visibility: hidden; }

.f16-tabs, .f16-panel { font-size: 15px; line-height: 1.8; }
.f16-tabs { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; padding: 12px 14px; }
.f16-tabs button { grid-column: span 2; }
.f16-tabs button:nth-child(n + 4) { grid-column: span 3; }
.f16-tabs button, .f16-panel button { min-height: 44px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); color: var(--text); font-size: 15px; line-height: 1.5; }
.f16-tabs button { padding: 6px 4px; }
.f16-tabs strong { display: block; font-weight: 600; }
.f16-tabs span { display: block; direction: ltr; font-size: 12.5px; }
@media (hover: hover) { .f16-tabs button:not([aria-pressed="true"]):hover, .f16-panel button:hover { background: var(--mint); } }
.f16-tabs button[aria-pressed="true"] { background: var(--primary); border-color: var(--primary); color: var(--on-primary); }
.f16-panel { padding: 12px 14px 14px; border-block-start: 1px solid var(--border); }
.f16-panel button { padding: 4px 14px; margin-block-end: 10px; }
.f16-panel p { margin: 0 0 8px; }
.f16-panel h3 { margin: 10px 0 4px; font-size: 16px; color: var(--primary); }
.f16-panel ul { margin: 0; padding-inline-start: 20px; }
.f16-panel small { color: var(--muted); font-size: 13px; }
.is-presenting[data-kind="text"] .f16-tabs, .is-presenting[data-kind="text"] .f16-panel { display: none; }
.is-presenting[data-kind="diagram"] .f16-tabs { grid-template-columns: repeat(5, 1fr); }
.is-presenting[data-kind="diagram"] .f16-tabs button { grid-column: auto; }
.is-presenting[data-kind="diagram"] .diagram.has-f16 .diagram-view { aspect-ratio: auto; height: max(400px, calc(100dvh - 370px)); }
@media (prefers-reduced-motion: reduce) { .f16 * { transition: none !important; } }
`;

  function addStyle() {
    if (document.getElementById("f16-style")) return;
    const el = document.createElement("style");
    el.id = "f16-style";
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
    mount.innerHTML = '<div class="f16"><div class="f16-art">' + cache + "</div></div>";
    const root = mount.firstElementChild;
    const figure = mount.closest(".diagram");
    figure.classList.add("has-f16");
    addMissingChips(figure, window.CHAPTER1_DATA.hotspots[FIG].labels);

    figure.querySelectorAll(".f16-tabs, .f16-panel").forEach(function (el) { el.remove(); });
    const tabs = document.createElement("div");
    tabs.className = "f16-tabs";
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "أمراض الجهاز العصبي");
    tabs.innerHTML = DISEASES.map(function (d) { return '<button type="button" data-f16="' + d.id + '"><strong>' + esc(d.name) + "</strong><span>" + esc(d.englishTerm.term) + "</span></button>"; }).join("");
    figure.querySelector(".diagram-view").before(tabs);
    const panel = document.createElement("div");
    panel.className = "f16-panel";
    figure.querySelector(".diagram-tools").after(panel);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // يبدأ بشلل الأطفال، لأنه موضوع شكل (١-٥) في الكتاب
    const view = { id: "polio", playing: !still, time: 0 };

    // ---------- العرض ----------

    function paint() {
      const plate = PLATES[view.id];
      root.firstElementChild.style.setProperty("--now", plate.color);
      tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.f16 === view.id)); });
      root.querySelectorAll(".f16-lens, .f16-over").forEach(function (el) { el.classList.toggle("is-open", el.dataset.id === view.id); });
      root.querySelectorAll(".f16-site").forEach(function (el) { el.classList.toggle("is-on", plate.on.indexOf(el.dataset.site) >= 0); });
      const d = DISEASES.find(function (x) { return x.id === view.id; });
      panel.innerHTML = (still ? "" : '<button type="button">' + (view.playing ? "إيقاف الحركة" : "تشغيل الحركة") + "</button>") + d.textbookText.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
        "<h3>الأعراض</h3><ul>" + d.symptoms.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" + careOf(d) + "<p><small>النص من صفحة " + esc(d.pages) + "، والرسم والحركة للتوضيح " + TAG + "</small></p>";
      if (view.playing) play();
    }

    // ---------- الحركة ----------

    const ctx = root.querySelector(".f16-pulse").getContext("2d");
    const brush = painter(ctx, glowSprite());
    let running = false;
    let last = 0;

    function frame(now) {
      if (!root.isConnected || !view.playing) {
        running = false;
        return;
      }
      // لا رسم وهو مخفي، مثل قسم "الشرح" على الهاتف
      if (root.offsetWidth) {
        const loop = LOOPS[view.id];
        view.time = (view.time + Math.min(60, now - last) / 1000) % loop.length;
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);
        loop.draw(brush, view.time);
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

    // التسميتان 0 و1 عن فيروس شلل الأطفال وتأثيراته
    function choose(index) {
      const id = index < FIRST ? "polio" : DISEASES[index - FIRST].id;
      if (id === view.id) return;
      view.id = id;
      view.time = 0;
      paint();
    }

    root.addEventListener("click", function (event) {
      const el = event.target.closest("[data-hotspot]");
      if (!el) return;
      // app.js يتجاهل الضغطة إذا كانت سحباً، فنقرأ النتيجة بعده
      setTimeout(function () { if (root.isConnected && el.classList.contains("is-selected")) choose(Number(el.dataset.hotspot)); }, 0);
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
      const el = event.target.closest(".f16-mark");
      if (!el || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      window.BioApp.selectHotspot(Number(el.dataset.hotspot));
    });

    tabs.addEventListener("click", function (event) {
      const b = event.target.closest("button");
      if (!b) return;
      const index = cardOf(b.dataset.f16);
      window.BioApp.selectHotspot(index);
      choose(index);
    });

    panel.addEventListener("click", function (event) {
      if (!event.target.closest("button")) return;
      view.playing = !view.playing;
      paint();
      panel.querySelector("button").focus({ preventScroll: true });
    });

    paint();
  }

  // ==================== التسجيل ====================

  const labels = window.CHAPTER1_DATA.hotspots[FIG].labels;
  buildLabels().forEach(function (extra) {
    if (!labels.some(function (l) { return l.label === extra.label; })) labels.push(extra);
  });

  function register() { window.BioApp.registerDiagram(FIG, mountFigure); }

  // يعمل مع defer أو بدونه
  if (window.BioApp) register();
  else document.addEventListener("DOMContentLoaded", register);
})();
