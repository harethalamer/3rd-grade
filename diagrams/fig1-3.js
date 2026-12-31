/*
 * diagrams/fig1-3.js | شكل (١-٣) أقسام الدماغ + الحبل الشوكي (للاطلاع)
 *
 * يُضاف إلى index.html بعد سطر app.js. السطر جاهز في index-line-fig1-3.txt
 *
 * يعتمد على BioApp (app.js) و CHAPTER1_DATA.hotspots["fig1-3"] (data.js).
 * الكتاب يضع 6 تسميات على الشكل. "المخ" و"الحبل الشوكي" يضيفهما هذا الملف
 * بنص الكتاب في صفحتي 7 و8، من دون تعديل data.js.
 * الرسم كله متجهات، بلا صور خارجية. مساحة الرسم 1200 × 1450.
 */
(function () {
  "use strict";

  const FIG = "fig1-3";
  const W = 1200;
  const H = 1450;

  const EXTRA_LABELS = [
    {
      label: "المخ",
      desc: "أكبر أجزاء الدماغ، يتكون من نصفين يفصلهما من الأعلى شق عميق، ويكون سطحه متعرجاً.",
      function: "يسيطر المخ على مراكز الحواس، وعلى الحركات الإرادية، ومختلف الفعاليات العضلية والإنفعالات النفسية.",
      term: "Cerebrum",
      speak: "Cerebrum",
      textbookBased: true
    },
    {
      label: "الحبل الشوكي",
      desc: "تركيب على شكل حبل أسطواني يبلغ معدل طوله (٤٥) سم، من نهاية النخاع المستطيل، وينتهي بمستوى الفقرة القطنية الأخيرة.",
      function: "يقع الحبل الشوكي داخل قناة عظمية تكونها الفقرات المتصلة مع بعضها عن طريق أنسجة متينة.",
      term: "Spinal cord",
      speak: "Spinal cord",
      textbookBased: true
    }
  ];

  // أرقام التسميات كما في data.js، ثم الإضافتان
  const PART = { frontal: 0, parietal: 1, occipital: 2, temporal: 3, cerebellum: 4, medulla: 5, cerebrum: 6, cord: 7 };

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

  function attrs(o) { return Object.keys(o).map(function (k) { return " " + k + '="' + o[k] + '"'; }).join(""); }

  function path(d, o) { return '<path d="' + d + '"' + attrs(o) + "/>"; }

  const NOFILL = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };

  function stroke(d, color, width, opacity, extra) {
    return path(d, Object.assign({ stroke: color, "stroke-width": width, opacity: opacity }, NOFILL, extra || {}));
  }

  // نقاط مضغوطة: "x y x y ..."
  function points(text) {
    const n = text.split(" ").map(Number);
    const out = [];
    for (let i = 0; i < n.length; i += 2) out.push([n[i], n[i + 1]]);
    return out;
  }

  // ==================== فصوص المخ ====================
  // المحيط يتبع نسب شكل صفحة 7، والأخاديد خطوط تلتف بين التلافيف

  const LOBES = [
    {
      id: "parietal",
      edge: points("750 404 744 403 738 401 731 401 724 401 717 401 710 400 703 399 697 398 691 397 685 396 679 394 672 393 666 391 661 389 655 387 649 386 644 384 639 381 634 377 632 373 630 367 629 361 626 356 622 352 618 350 611 348 605 348 599 350 592 351 586 352 579 353 572 353 565 354 558 354 550 354 544 355 537 356 532 359 527 361 522 363 515 365 509 366 504 368 499 371 494 373 487 374 484 371 481 366 478 361 476 356 474 350 473 344 473 337 476 332 479 327 483 324 487 321 492 317 495 314 498 308 499 302 497 296 495 291 492 286 489 281 487 275 487 268 489 262 492 257 494 253 498 248 500 243 503 239 507 235 511 231 515 228 519 225 523 221 526 216 528 211 529 204 531 199 535 196 540 193 546 192 553 191 560 190 566 190 574 191 580 192 586 194 592 195 598 196 604 198 610 199 616 201 623 202 629 203 636 204 642 205 649 206 656 207 663 208 668 209 674 211 681 213 687 214 692 216 697 218 703 220 709 222 715 223 721 225 728 226 734 227 740 229 745 232 749 235 753 238 757 242 761 245 766 248 772 249 779 250 784 252 789 255 794 258 799 260 805 262 810 264 815 266 820 269 825 272 830 274 835 277 840 280 844 284 846 288 848 294 850 300 848 306 847 312 847 319 845 326 844 331 842 338 841 344 839 350 836 354 833 359 829 363 825 366 820 369 815 371 810 373 805 376 801 379 796 382 792 386 788 389 784 392 779 396 775 399 770 401 763 402 755 402"),
      folds: [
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
        "655 352 662 358 670 362 678 364 686 363 694 358 703 346 709 340 715 337 722 337 727 340 731 344 734 349 733 354 726 365 715 374"
      ].map(points)
    },
    {
      id: "frontal",
      edge: points("289 510 282 510 276 509 273 504 271 499 267 495 262 493 256 491 250 489 245 487 239 485 233 484 227 482 221 481 215 478 211 476 206 472 202 469 199 465 196 461 193 456 189 451 187 447 184 442 181 437 179 431 178 425 178 418 180 412 182 406 184 401 185 395 186 388 187 382 188 375 189 368 191 363 194 358 197 354 201 350 206 347 210 344 214 340 217 336 220 331 223 327 225 321 227 316 230 311 233 306 236 302 240 298 244 294 248 291 253 288 257 285 262 282 266 279 271 276 276 274 281 271 286 269 291 266 296 264 300 260 305 257 309 254 314 251 318 248 324 246 329 243 334 241 339 238 343 235 348 232 352 229 357 226 362 224 367 222 373 219 378 217 384 215 389 213 394 210 400 209 406 207 413 206 419 205 424 203 430 201 435 199 441 197 448 196 456 196 463 196 470 195 476 194 482 193 489 192 496 191 503 192 509 193 515 194 521 197 526 199 529 203 528 210 526 216 523 220 520 224 516 228 511 231 507 235 503 238 500 243 498 248 495 252 492 257 489 262 487 268 487 275 489 281 492 286 494 290 497 295 499 301 498 308 496 313 492 317 488 320 483 324 480 327 476 331 474 336 473 343 474 350 476 355 478 360 481 365 483 370 484 376 479 379 474 381 468 382 462 385 458 387 454 391 449 394 445 397 440 399 435 402 429 404 424 406 419 408 414 411 409 414 405 418 401 422 397 425 393 429 390 434 388 439 385 443 381 447 377 450 372 453 368 456 364 460 361 465 359 471 358 477 357 483 355 488 352 493 347 496 342 498 336 501 331 503 325 504 317 504 310 505 304 506 298 508 293 510"),
      folds: [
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
        "298 450 290 449 280 451 270 458 260 466"
      ].map(points)
    },
    {
      id: "occipital",
      edge: points("816 468 808 468 801 468 794 468 787 467 781 466 774 465 768 464 762 462 757 459 752 457 747 454 743 451 739 448 736 442 734 437 732 431 732 425 734 420 738 416 742 413 745 408 749 404 755 402 762 402 769 402 774 399 779 396 783 393 787 390 792 386 796 383 800 380 804 376 809 374 814 371 820 369 824 366 829 363 833 359 836 355 839 350 841 345 842 339 843 332 845 326 846 320 847 313 848 307 853 304 859 305 865 308 870 310 874 313 878 316 882 319 886 323 891 327 895 330 899 334 903 337 907 341 910 345 912 350 914 356 916 361 918 367 919 374 919 382 918 388 917 395 916 401 914 408 913 413 911 419 909 424 907 430 904 435 901 440 897 443 893 447 889 450 885 454 881 457 876 460 870 461 864 463 858 464 851 465 844 466 838 467 831 467 823 468 816 468"),
      folds: [
        "844 443 871 430 877 424 882 418 887 406 889 394 890 372 890 359",
        "826 418 848 411 854 407 858 401 861 391 863 364 868 340",
        "824 419 822 431 819 437 814 441 808 443 801 441 795 437 793 431 791 419",
        "824 416 813 408 806 406"
      ].map(points)
    },
    {
      id: "temporal",
      edge: points("465 569 457 569 450 569 444 568 437 566 432 565 426 562 421 560 416 558 409 556 403 556 396 555 389 554 384 552 378 550 372 548 367 546 363 543 359 539 356 535 353 530 351 524 351 517 352 511 354 505 354 498 353 492 356 487 357 482 359 475 360 469 362 463 365 458 369 455 374 452 378 450 382 446 386 441 388 437 391 432 395 428 398 424 403 420 406 417 411 413 415 410 420 408 425 406 431 403 436 401 441 399 446 396 451 393 455 390 459 387 464 384 470 382 476 381 481 378 486 375 492 374 498 372 502 369 507 366 514 365 519 364 525 362 530 360 535 357 541 355 548 354 556 354 563 354 570 353 577 353 583 352 590 351 597 350 603 349 609 348 615 349 621 351 625 355 628 359 630 365 631 371 634 376 637 380 642 383 647 385 653 387 659 389 665 390 671 392 676 394 682 395 689 396 695 398 702 399 708 400 715 401 722 401 729 401 736 401 742 402 746 406 744 410 740 414 737 418 733 422 732 428 733 434 735 440 737 445 734 450 729 453 725 456 721 461 718 464 713 468 709 471 703 473 697 474 692 476 686 477 680 480 675 482 670 485 664 486 657 487 650 487 643 488 635 488 628 488 620 488 613 488 606 489 600 490 594 492 588 494 583 496 578 499 573 501 568 504 564 508 561 511 557 515 554 520 552 525 549 530 546 534 542 539 538 542 533 544 527 546 521 547 514 548 508 549 503 551 498 555 494 558 489 561 484 564 479 566 473 568 466 569"),
      folds: [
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
        "542 482 561 477 571 471"
      ].map(points)
    }
  ];

  const LOBE_COLORS = {
    frontal: ["#3F0E1E", "#8A2C4A", "#C25A7C", "#DE839D", "#EFA9BB", "#F9CFD8", "#FFF1F3"],
    parietal: ["#4A2C04", "#8F5E0C", "#C68F1E", "#E2B23C", "#F1CC68", "#F9E3A0", "#FFF8DF"],
    occipital: ["#1A1740", "#3C3878", "#625FA6", "#8482C2", "#A5A5D8", "#CBCBEC", "#F1F1FC"],
    temporal: ["#0C2A14", "#22562D", "#3F7F48", "#5F9E64", "#85B985", "#B2D6AE", "#EAF6E6"]
  };

  function lobePath(l) { return smoothClosed(l.edge); }

  function lobeArt(l) {
    const c = LOBE_COLORS[l.id];
    const edge = lobePath(l);
    const folds = l.folds.map(function (f) { return smoothOpen(f); }).join("");
    const grooves = folds + edge;
    let out = path(edge, { fill: "url(#f13-" + l.id + ")" });
    // انحدار التلافيف نحو الأخاديد: طبقات تضيق وتغمق، مزاحة نحو الظل
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      out += stroke(grooves, ramp(c, 0.42 - 0.34 * t), r1(30 - 25.5 * t), r1(10 * (0.11 + 0.12 * t)) / 10, { transform: "translate(-2.5 -3.5)" });
    }
    // حافة مضيئة على الجهة المقابلة للضوء من كل تلفيف
    [[12, 0.14], [7, 0.18], [3, 0.3]].forEach(function (s) {
      out += stroke(grooves, c[6], s[0], s[1], { transform: "translate(5 6.5)" });
    });
    out += stroke(grooves, c[1], 6.5, 0.5) + stroke(grooves, c[0], 3.4, 0.85);
    out += path(edge, { fill: "url(#f13-round)" });
    return '<g class="f13-part" data-part="' + PART[l.id] + '"><clipPath id="f13-clip-' + l.id + '"><path d="' + edge + '"/></clipPath><g clip-path="url(#f13-clip-' + l.id + ')">' + out + "</g>" +
      stroke(edge, c[0], 2.4, 0.9) + "</g>";
  }

  // ==================== المخيخ ====================

  const CEREBELLUM = [[598, 500], [640, 482], [700, 470], [760, 462], [820, 460], [872, 462], [884, 486], [881, 512], [872, 544], [854, 572], [832, 592], [806, 606], [776, 620], [744, 630], [712, 632], [684, 624], [660, 604], [640, 582], [620, 552], [604, 524]];
  const HILUM = [632, 556];

  // وريقات المخيخ: أقواس متوازية متقاربة تنتشر من الأمام إلى الحافة الخلفية
  function folia() {
    const rim = curve(CEREBELLUM.slice(1, 17), 4);
    const list = [];
    const count = 46;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const end = pointAt(rim, t);
      const dx = end[0] - HILUM[0];
      const dy = end[1] - HILUM[1];
      const bow = 34 * Math.cos(Math.PI * t) + 10;
      const deep = i % 9 === 4;
      const from = deep ? 0.05 : i % 3 === 0 ? 0.2 : i % 3 === 1 ? 0.42 : 0.3;
      const line = [];
      for (let k = 0; k <= 16; k++) {
        const q = from + (1.04 - from) * (k / 16);
        const b = Math.sin(Math.PI * Math.min(1, q)) * bow;
        line.push([HILUM[0] + dx * q + b * 0.25, HILUM[1] + dy * q - b + Math.sin(q * 11 + i * 0.35) * 1.5]);
      }
      list.push({ d: smoothOpen(line), deep: deep });
    }
    return list;
  }

  function cerebellumArt() {
    const c = ["#241F22", "#514A4E", "#7F777B", "#A79FA2", "#C8C1C2", "#E3DEDD", "#FAF8F6"];
    const edge = smoothClosed(CEREBELLUM);
    const all = folia();
    const thin = all.map(function (f) { return f.d; }).join("");
    const deep = all.filter(function (f) { return f.deep; }).map(function (f) { return f.d; }).join("");
    const out = path(edge, { fill: "url(#f13-cerebellum)" }) +
      stroke(thin, c[2], 6, 0.4, { transform: "translate(-.4 -1.2)" }) + stroke(thin, c[6], 2.6, 0.55, { transform: "translate(.6 3)" }) +
      stroke(thin, c[1], 2, 0.5) + stroke(thin, c[0], 0.9, 0.7) +
      stroke(deep, c[1], 9, 0.25) + stroke(deep, c[0], 5, 0.35) + stroke(deep, c[0], 2.4, 0.85) +
      stroke(edge, c[1], 22, 0.16) + stroke(edge, c[1], 12, 0.22) + stroke(edge, c[0], 5, 0.4) + path(edge, { fill: "url(#f13-ball)" });
    return '<g class="f13-part" data-part="4"><clipPath id="f13-clip-cb"><path d="' + edge + '"/></clipPath><g clip-path="url(#f13-clip-cb)">' + out + "</g>" + stroke(edge, c[0], 2.2, 0.9) + "</g>";
  }

  // ==================== النخاع المستطيل والحبل الشوكي ====================

  const STEM = curve([[588, 430], [602, 496], [630, 552], [664, 602], [704, 640], [736, 676], [758, 716], [768, 744]], 5);

  function stemWidth(t) {
    return 25 + 25 * Math.exp(-Math.pow((t - 0.32) / 0.22, 2)) + 6 * Math.exp(-Math.pow((t - 0.7) / 0.12, 2)) - 7 * t;
  }

  const SPINE = curve([[768, 744], [774, 780], [774, 830], [778, 880], [796, 950], [808, 1020], [802, 1100], [782, 1170], [764, 1235], [764, 1300], [784, 1352], [822, 1402]], 4);
  const CORD_END = 0.815; // مستوى الفقرة القطنية الأخيرة، كما في الكتاب

  function cordWidth(t) {
    return (13 + 3.6 * Math.exp(-Math.pow((t - 0.13) / 0.08, 2)) + 3 * Math.exp(-Math.pow((t - 0.62) / 0.09, 2))) * (t > 0.78 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.78) / 0.22, 2))) : 1);
  }

  const CORD = (function () {
    const line = [];
    for (let i = 0; i <= 120; i++) line.push(pointAt(SPINE, (CORD_END * i) / 120));
    return line;
  })();
  CORD.total = SPINE.total * CORD_END;

  // إحداثيات محلية عند نسبة من طول العمود: x نحو الخلف، y نحو الأسفل
  function frameAt(t) {
    const p = pointAt(SPINE, t);
    const a = pointAt(SPINE, Math.max(0, t - 0.012));
    const b = pointAt(SPINE, Math.min(1, t + 0.012));
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    return function (x, y) { return [p[0] + u[1] * x + u[0] * y, p[1] - u[0] * x + u[1] * y]; };
  }

  // 7 عنقية و12 صدرية و5 قطنية
  const VERTEBRAE = (function () {
    const list = [];
    const sizes = [];
    for (let i = 0; i < 24; i++) sizes.push(i < 7 ? 1 + i * 0.015 : i < 19 ? 1.12 + (i - 7) * 0.026 : 1.55 + (i - 19) * 0.05);
    const sum = sizes.reduce(function (a, b) { return a + b; }, 0);
    let at = 0.028;
    sizes.forEach(function (s, i) {
      const h = (s / sum) * (CORD_END + 0.01 - 0.028);
      list.push({ i: i, mid: at + h / 2, end: at + h, h: h * SPINE.total, depth: i < 7 ? 31 + i * 1.6 : i < 19 ? 42 + (i - 7) * 1.1 : 57 + (i - 19) * 1.5 });
      at += h;
    });
    return list;
  })();
  const CANAL = 21;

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

  // العجز والعصعص أسفل الفقرات القطنية
  function sacrumShape(k) {
    const top = frameAt(0.835);
    const mid = frameAt(0.91);
    const low = frameAt(0.985);
    const pts = [top(-CANAL - 58, 0), top(-CANAL - 28, -5), top(-CANAL + 4, 0), top(CANAL + 6, 0), top(CANAL + 24, 8), mid(CANAL + 14, 0), low(16, -8), low(8, 22), low(-6, 20), low(-15, -8), mid(-38, 0), top(-CANAL - 52, 22)];
    const c = [774, 1368];
    return smoothClosed(pts.map(function (p) { return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; }));
  }

  // 31 زوجاً: 8 عنقية و12 صدرية و5 قطنية و5 عجزية و1 عصعصي
  function nerveLines() {
    const levels = [0.022].concat(VERTEBRAE.map(function (v) { return v.end; }));
    const front = [];
    const back = [];
    levels.forEach(function (t, i) {
      const drop = Math.min(0.012 + i * 0.0022, 0.06);
      const from = Math.min(CORD_END - 0.03, Math.max(0.004, t - drop));
      const a = frameAt(from);
      const b = frameAt(t);
      const v = VERTEBRAE[Math.max(0, i - 1)];
      const w = cordWidth(from / CORD_END) * 0.75;
      front.push(curve([a(-w, 0), b(-CANAL + 3, -4), b(-CANAL - v.depth * 0.55, 0), b(-CANAL - v.depth - 5, 3), b(-CANAL - v.depth - 25, 10 + (i % 3) * 2)], 4));
      back.push(curve([a(w, 0), b(CANAL - 4, -3), b(CANAL + 12, 0), b(CANAL + 27, 8)], 4));
    });
    for (let i = 0; i < 6; i++) {
      const t = 0.855 + i * 0.026;
      const a = frameAt(CORD_END - 0.035 + i * 0.004);
      const b = frameAt(t);
      front.push(curve([a(-3 + i, 0), frameAt((CORD_END + t) / 2)(-6, 0), b(-14, 0), b(-46 + i * 5, 16)], 4));
    }
    return { front: front, back: back };
  }

  const NERVES = nerveLines();
  const BONE = ["#4A3418", "#8C6B3E", "#BD9A66", "#DCC094", "#EBD8B6", "#F6EAD2", "#FFFCF3"];
  const CORD_COLOR = ["#5A2E10", "#9A5C1C", "#CF9233", "#EAB955", "#F6D585", "#FCEBBB", "#FFFBEA"];
  const STEM_COLOR = ["#2C2530", "#5E5260", "#8D7F8B", "#B4A7B0", "#D2C8CD", "#E9E2E3", "#FCFAF8"];

  const CORD_LAYERS = 12;

  function layered(count, colors, from, to, d, extra) {
    let out = "";
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      out += path(d(1 - t, t), Object.assign({ fill: ramp(colors, from + (to - from) * t) }, extra || {}));
    }
    return out;
  }

  function spineArt() {
    const canal = ribbon(SPINE, function (t) { return t > 0.84 ? CANAL * (1 - (t - 0.84) * 4.2) : CANAL; });
    const arches = layered(6, BONE, 0.12, 0.86, function (f) { return VERTEBRAE.map(function (v) { return archShape(v, 0.35 + 0.65 * f); }).join(""); });
    const bodies = layered(8, BONE, 0.14, 0.92, function (f) { return VERTEBRAE.map(function (v) { return bodyShape(v, 0.5 + 0.5 * f); }).join(""); });
    const discs = layered(4, ["#3B5566", "#7C9DAE", "#B9D2DC", "#EAF5F8"], 0.1, 0.9, function (f) { return VERTEBRAE.map(function (v) { return discShape(v, 0.3 + 0.7 * f); }).join(""); });
    const sacrum = layered(16, BONE, 0.14, 0.8, function (f) { return sacrumShape(0.62 + 0.38 * f); });
    const lines = [0.872, 0.9, 0.927, 0.953].map(function (t) { const f = frameAt(t); const w = 40 - (t - 0.87) * 260; return smoothOpen([f(-w - 6, -3), f(-w / 2 - 6, 0), f(-13, 0)]); }).join("");
    // نسيج إسفنجي دقيق داخل العظم
    const rnd = random(5);
    let pores = "";
    VERTEBRAE.forEach(function (v) {
      const f = frameAt(v.mid);
      for (let i = 0; i < 9; i++) {
        const p = f(-CANAL - v.depth * (0.15 + rnd() * 0.7), (rnd() - 0.5) * v.h * 0.55);
        pores += '<ellipse cx="' + r1(p[0]) + '" cy="' + r1(p[1]) + '" rx="' + r1(0.8 + rnd() * 1.3) + '" ry="' + r1(0.6 + rnd() * 0.6) + '"/>';
      }
    });
    return '<g transform="translate(7 9)" opacity=".2" filter="url(#f13-soft)">' + path(VERTEBRAE.map(function (v) { return bodyShape(v, 1) + archShape(v, 1); }).join("") + sacrumShape(1), { fill: "#0B1B2B" }) + "</g>" +
      sacrum + stroke(lines, BONE[1], 3, 0.6) + stroke(lines, BONE[6], 1.4, 0.7, { transform: "translate(0 2.4)" }) + arches + discs + bodies + '<g fill="#8A6A3C" opacity=".4">' + pores + "</g>" +
      path(canal, { fill: "#6E3A41" }) + layered(5, ["#8A4C52", "#C98F8C", "#EBC9C0", "#FBEDE6"], 0.1, 0.9, function (f) { return ribbon(SPINE, function (t) { return (t > 0.84 ? CANAL * (1 - (t - 0.84) * 4.2) : CANAL) * (0.8 + 0.14 * f); }); });
  }

  function cordArt() {
    const nerve = function (list) {
      const taper = function (f) { return list.map(function (l) { return ribbon(l, function (t) { return 3.4 - 2.2 * t * t; }, f); }).join(""); };
      return stroke(list.map(function (l) { return smoothOpen(l); }).join(""), "#3A1E08", 5, 0.2, { transform: "translate(.8 2)" }) + layered(4, CORD_COLOR, 0.12, 0.86, function (f) { return taper(0.25 + 0.75 * f); });
    };
    let cord = "";
    for (let i = 0; i < CORD_LAYERS; i++) {
      const t = i / (CORD_LAYERS - 1);
      cord += path(ribbon(CORD.map(function (p) { return [p[0] - 2.4 * t, p[1]]; }), function (s) { return cordWidth(s) * (1 - 0.88 * t) + (s < 0.03 ? (0.03 - s) * 120 * (1 - t) : 0); }), { fill: "url(#f13-cord-" + i + ")" });
    }
    const groove = smoothOpen(offsetLine(CORD.slice(2, 100), 3.4));
    return nerve(NERVES.back) + stroke(smoothOpen(CORD), "#3A1410", 34, 0.12) + cord + stroke(groove, CORD_COLOR[1], 1.3, 0.55) + nerve(NERVES.front);
  }

  function stemArt() {
    const body = layered(14, STEM_COLOR, 0.08, 0.93, function (f, t) {
      return ribbon(STEM.map(function (p) { return [p[0] - 5 * t, p[1] + 2 * t]; }), function (s) { return stemWidth(s) * (0.12 + 0.88 * f); });
    });
    const fibres = [-0.62, -0.38, 0.3, 0.55].map(function (k) {
      return smoothOpen(STEM.map(function (p, i) { return offsetLine([STEM[Math.max(0, i - 1)], p, STEM[Math.min(STEM.length - 1, i + 1)]], stemWidth(i / (STEM.length - 1)) * k)[1]; }).filter(function (p, i) { return i > 4 && i % 3 === 0; }));
    }).join("");
    return '<g class="f13-part" data-part="5">' + path(ribbon(STEM, stemWidth), { fill: "#0B1B2B", opacity: 0.18, filter: "url(#f13-soft)", transform: "translate(5 8)" }) + body + stroke(fibres, STEM_COLOR[1], 1.5, 0.4) + stroke(fibres, STEM_COLOR[6], 1.2, 0.5, { transform: "translate(-1.6 1.6)" }) + "</g>";
  }

  // ==================== بناء الرسم ====================

  function defs() {
    const g = LOBES.map(function (l) {
      const c = LOBE_COLORS[l.id];
      return '<linearGradient id="f13-' + l.id + '" x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="' + ramp(c, 0.74) + '"/><stop offset=".5" stop-color="' + ramp(c, 0.62) + '"/><stop offset="1" stop-color="' + ramp(c, 0.5) + '"/></linearGradient>';
    }).join("");
    // يتدرج لون الحبل من لون النخاع المستطيل، فيبدو امتداداً له
    let cord = "";
    for (let i = 0; i < CORD_LAYERS; i++) {
      const t = 0.08 + 0.88 * (i / (CORD_LAYERS - 1));
      cord += '<linearGradient id="f13-cord-' + i + '" gradientUnits="userSpaceOnUse" x1="0" y1="742" x2="0" y2="800"><stop offset="0" stop-color="' + ramp(STEM_COLOR, t) + '"/><stop offset="1" stop-color="' + ramp(CORD_COLOR, t) + '"/></linearGradient>';
    }
    return "<defs>" + g + cord +
      '<radialGradient id="f13-round" gradientUnits="userSpaceOnUse" cx="470" cy="290" r="520" gradientTransform="translate(0 100) scale(1 .66)"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".2"/><stop offset=".38" stop-color="#FFFFFF" stop-opacity="0"/>' +
      '<stop offset=".7" stop-color="#1B0F2A" stop-opacity=".08"/><stop offset="1" stop-color="#1B0F2A" stop-opacity=".42"/></radialGradient>' +
      '<linearGradient id="f13-cerebellum" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#CFC8C9"/><stop offset=".55" stop-color="#B3ABAE"/><stop offset="1" stop-color="#8B8387"/></linearGradient>' +
      '<radialGradient id="f13-ball" cx=".5" cy=".45" r=".62" fx=".4" fy=".4"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".22"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#17101C" stop-opacity=".5"/></radialGradient>' +
      '<filter id="f13-soft" x="-15%" y="-10%" width="130%" height="125%"><feGaussianBlur stdDeviation="8"/></filter></defs>';
  }

  function artSvg() {
    const all = LOBES.map(lobePath).join("");
    return '<svg class="f13-svg" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + defs() +
      '<g class="f13-part" data-part="7">' + spineArt() + cordArt() + "</g>" + stemArt() + cerebellumArt() +
      '<g class="f13-part" data-part="6">' + path(all, { fill: "#0B1B2B", opacity: 0.32, filter: "url(#f13-soft)", transform: "translate(5 12)" }) + "</g>" +
      LOBES.map(lobeArt).join("") + "</svg>";
  }

  // ---------- طبقة التسميات ومناطق الضغط ----------

  const MARKS = [
    { part: 0, text: [["الفص الجبهي", 315, 146]], line: [[315, 178], [315, 296]] },
    { part: 1, text: [["الفص الجداري", 781, 146]], line: [[781, 178], [781, 268]] },
    { part: 2, text: [["الفص القفوي", 1072, 418]], line: [[950, 418], [884, 418]] },
    { part: 3, text: [["الفص الصدغي", 176, 560]], line: [[298, 558], [382, 532]] },
    { part: 4, text: [["المخيخ", 1072, 530]], line: [[1006, 530], [846, 530]] },
    { part: 5, text: [["النخاع المستطيل", 410, 652]], line: [[552, 652], [704, 652]] },
    { part: 6, text: [["المخ", 548, 36]], line: [[178, 104], [178, 76], [918, 76], [918, 104]], plain: true },
    { part: 7, text: [["الحبل الشوكي", 1055, 760]], line: [[922, 762], [776, 790]] }
  ];

  function linePath(pts) { return "M" + pts.map(function (p) { return p.join(" "); }).join("L"); }

  function leader(m) {
    const tip = m.line[m.line.length - 1];
    return '<path class="f13-line-halo" d="' + linePath(m.line) + '"/><path class="f13-line" d="' + linePath(m.line) + '"/>' + (m.plain ? "" : '<circle class="f13-tip" cx="' + tip[0] + '" cy="' + tip[1] + '" r="6"/>');
  }

  function textAt(t, cls) { return '<text class="dg-label' + (cls ? " " + cls : "") + '" x="' + t[1] + '" y="' + t[2] + '" dy=".32em">' + t[0] + "</text>"; }

  // توضيحات على الحبل الشوكي: الطول ومستوى النهاية وما حوله
  function notes() {
    const last = VERTEBRAE[23];
    const v = frameAt(last.mid)(-CANAL - last.depth * 0.6, 0);
    const y0 = r1(CORD[0][1]);
    const y1 = r1(CORD[CORD.length - 1][1]);
    const bone = frameAt(VERTEBRAE[9].mid)(CANAL + 26, 9);
    const nerve = NERVES.back[17];
    const n = nerve[nerve.length - 2];
    const x = 612;
    return '<g class="f13-notes"><g class="f13-measure"><path d="M' + x + " " + y0 + "V" + y1 + "M" + (x - 14) + " " + y0 + "h28M" + (x - 14) + " " + y1 + "h28M" + (x - 8) + " " + (y0 + 14) + "l8-13 8 13M" + (x - 8) + " " + (y1 - 14) + 'l8 13 8-13"/>' +
      '<path class="f13-dash" d="M' + (x + 22) + " " + y0 + "H" + r1(CORD[0][0] - 24) + '"/></g>' +
      leader({ line: [[560, y1], [r1(v[0]), y1]] }) + leader({ line: [[934, 930], [r1(bone[0]), r1(bone[1])]] }) + leader({ line: [[908, 1128], [r1(n[0]), r1(n[1])]] }) +
      textAt(["معدل طوله", 506, 962], "f13-small") + textAt(["٤٥ سم", 506, 1012], "f13-strong") + textAt(["الفقرة القطنية", 440, y1 - 22], "f13-small") + textAt(["الأخيرة", 440, y1 + 20], "f13-small") +
      textAt(["العمود الفقري", 1040, 930], "f13-small") + textAt(["الأعصاب الشوكية", 1045, 1130], "f13-small") + "</g>";
  }

  function overlaySvg() {
    const area = function (part, d) {
      return '<g class="f13-hit" data-hotspot="' + part + '" data-part="' + part + '"><path class="f13-glow" d="' + d + '"/><path class="f13-area" d="' + d + '"/></g>';
    };
    const spine = VERTEBRAE.map(function (v) { return bodyShape(v, 1) + archShape(v, 1); }).join("") + sacrumShape(1) + ribbon(SPINE, function () { return CANAL; });
    const marks = MARKS.map(function (m) {
      return '<g class="f13-mark" data-hotspot="' + m.part + '" role="button" tabindex="0" aria-label="' + esc(m.text[0][0]) + '">' + leader(m) +
        m.text.map(function (t) {
          const w = t[0].length * 19 + 20;
          return '<rect class="f13-area" x="' + (t[1] - w / 2) + '" y="' + (t[2] - 36) + '" width="' + w + '" height="72"/>' + textAt(t);
        }).join("") + "</g>";
    }).join("");
    return '<svg class="f13-svg" viewBox="0 0 ' + W + " " + H + '" role="group" aria-label="شكل (١-٣) أقسام الدماغ والحبل الشوكي">' +
      '<g class="f13-hit" data-hotspot="7" data-part="7"><path class="f13-glow" d="' + ribbon(CORD, cordWidth) + '"/><path class="f13-area" d="' + spine + '"/></g>' +
      area(5, ribbon(STEM, stemWidth)) + area(4, smoothClosed(CEREBELLUM)) +
      LOBES.map(function (l) { return area(PART[l.id], lobePath(l)); }).join("") + notes() + marks + "</svg>";
  }

  // ==================== التنسيق ====================

  const CSS = `
.diagram.has-f13 .diagram-view { aspect-ratio: 1200 / 1450; }
.f13 { container-type: size; width: 100%; height: 100%; display: grid; place-items: center; }
.f13-art { position: relative; width: 100%; width: min(100cqw, 82.758cqh); aspect-ratio: 1200 / 1450; }
.f13-art > * { position: absolute; inset: 0; width: 100%; height: 100%; }
.f13-svg { display: block; width: 100%; height: 100%; overflow: visible; }
.f13-svg text { font-family: var(--font); font-size: 40px; font-weight: 600; text-anchor: middle; direction: rtl; fill: var(--text); paint-order: stroke; stroke: var(--bg); stroke-width: 8px; stroke-linejoin: round; pointer-events: none; }
.f13-svg text.f13-small { font-size: 35px; font-weight: 500; fill: var(--muted); }
.f13-svg text.f13-strong { font-size: 46px; font-weight: 700; fill: var(--primary); }
.f13-part, .f13-mark, .f13-notes { transition: opacity .25s; }
.f13-hit, .f13-mark { cursor: pointer; }
.f13-mark:focus { outline: none; }
.f13-mark:focus-visible text { text-decoration: underline; }
.f13-area { fill: transparent; stroke: none; pointer-events: all; }
.f13-glow { fill: none; stroke: #22D3F5; stroke-width: 9; stroke-linejoin: round; opacity: 0; pointer-events: none; transition: opacity .2s; }
@media (hover: hover) { .f13-hit:hover .f13-glow { opacity: .45; } }
.f13-hit.is-on .f13-glow { opacity: .95; animation: f13-breathe 1.6s ease-in-out infinite alternate; }
@keyframes f13-breathe { from { opacity: .6; } to { opacity: 1; } }
.f13-line-halo { fill: none; stroke: var(--bg); stroke-width: 8; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
.f13-line { fill: none; stroke: var(--text); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.f13-tip { fill: var(--text); stroke: var(--bg); stroke-width: 2.5; }
.f13-notes { pointer-events: none; }
.f13-notes .f13-line { stroke: var(--muted); stroke-width: 2.5; }
.f13-notes .f13-tip { fill: var(--muted); }
.f13-measure path { fill: none; stroke: var(--primary); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.f13-measure .f13-dash { stroke-width: 2.5; stroke-dasharray: 7 8; }
.f13-svg .f13-mark.is-on text { fill: var(--accent); }
.f13-mark.is-on .f13-line { stroke: var(--accent); stroke-width: 4.5; }
.f13-mark.is-on .f13-tip { fill: var(--accent); }
.f13-part.is-dim { opacity: .22; }
.f13-mark.is-dim, .f13-notes.is-dim { opacity: .4; }
.labels-hidden .f13-mark path, .labels-hidden .f13-mark circle, .labels-hidden .f13-notes path, .labels-hidden .f13-notes circle { visibility: hidden; }
.f13-panel { padding: 10px 14px; border-block-start: 1px solid var(--border); }
.f13-panel[hidden] { display: none; }
.f13-panel button { min-height: 44px; padding: 4px 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); color: var(--text); font-size: 15px; }
@media (hover: hover) { .f13-panel button:hover { background: var(--mint); } }
.is-presenting[data-kind="text"] .f13-panel { display: none; }
.is-presenting[data-kind="diagram"] .diagram.has-f13 .diagram-view { aspect-ratio: auto; height: max(380px, calc(100dvh - 370px)); }
@media (prefers-reduced-motion: reduce) { .f13 * { animation: none !important; transition: none !important; } }
`;

  function addStyle() {
    if (document.getElementById("f13-style")) return;
    const el = document.createElement("style");
    el.id = "f13-style";
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  // ==================== التركيب داخل الموقع ====================

  let cache = null; // الرسم ثابت، فيُبنى مرة واحدة

  // إن رُسمت الأزرار قبل تحميل هذا الملف، نضيف زري التسميتين الجديدتين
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
    if (!cache) cache = "<div>" + artSvg() + "</div><div>" + overlaySvg() + "</div>";
    mount.innerHTML = '<div class="f13"><div class="f13-art">' + cache + "</div></div>";
    const root = mount.firstElementChild;
    const figure = mount.closest(".diagram");
    figure.classList.add("has-f13");
    addMissingChips(figure, window.CHAPTER1_DATA.hotspots[FIG].labels);

    const old = figure.querySelector(".f13-panel");
    if (old) old.remove();
    const panel = document.createElement("div");
    panel.className = "f13-panel";
    panel.hidden = true;
    panel.innerHTML = '<button type="button">إظهار الشكل كاملاً</button>';
    figure.querySelector(".diagram-tools").after(panel);

    // ---------- الإضاءة والتركيز ----------

    function choose(index) {
      const lit = function (part) {
        // "المخ" هو الفصوص الأربعة معاً
        return index === null || part === index || (index === PART.cerebrum && part < 4);
      };
      root.querySelectorAll(".f13-part").forEach(function (el) {
        const part = Number(el.dataset.part);
        // ظل المخ يبقى مع أي فص مضاء
        el.classList.toggle("is-dim", !(lit(part) || (part === PART.cerebrum && index < 4)));
      });
      root.querySelectorAll(".f13-hit").forEach(function (el) { el.classList.toggle("is-on", index !== null && lit(Number(el.dataset.part))); });
      root.querySelectorAll(".f13-mark").forEach(function (el) {
        const part = Number(el.dataset.hotspot);
        el.classList.toggle("is-on", part === index);
        el.classList.toggle("is-dim", !lit(part));
      });
      root.querySelector(".f13-notes").classList.toggle("is-dim", !lit(PART.cord));
      panel.hidden = index === null;
    }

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
      const el = event.target.closest(".f13-mark");
      if (!el || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      window.BioApp.selectHotspot(Number(el.dataset.hotspot));
      choose(Number(el.dataset.hotspot));
    });

    panel.addEventListener("click", function (event) { if (event.target.closest("button")) choose(null); });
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
