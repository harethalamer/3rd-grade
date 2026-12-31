/*
 * app.js | الفصل الأول: الجهاز العصبي
 * يعتمد على: CHAPTER1_DATA (data.js) و CONFIG و SupabaseService (supabase.js)
 *
 * ربط رسوم الخطوة 5:
 *   BioApp.registerDiagram("fig1-1", "<svg>...</svg>");
 *   BioApp.registerDiagram("fig1-1", function (mount) { ... });
 *   - أي عنصر داخل الرسم يحمل data-hotspot="رقم التسمية" يفتح بطاقتها عند الضغط.
 *     الأرقام تبدأ من 0 بترتيب hotspots[figId].labels.
 *   - أي عنصر يحمل class="dg-label" يختفي مع زر "إخفاء التأشيرات".
 */
(function () {
  "use strict";

  const DATA = window.CHAPTER1_DATA;
  const CFG = window.CONFIG;
  const API = window.SupabaseService;

  const HEARTBEAT_MS = 45000;
  const SAVE_DELAY_MS = 700;
  const THEME_KEY = "bio3ch1_theme";
  const LAST_KEY = "bio3ch1_last_lesson";
  const SIMPLE_NOTE = "فهم سريع باللهجة العراقية — لا يُكتب نصاً بالامتحان الوزاري، اعتمد النص الرسمي أعلاه";

  const FIG_TITLES = {
    "fig1-1": "شكل ١-١",
    "fig1-2": "شكل ١-٢",
    "fig1-3": "شكل ١-٣",
    "fig1-4": "شكل ١-٤",
    "fig1-5": "شكل ١-٥",
    "autonomic": "الجهاز العصبي الذاتي"
  };

  const EVENT_NAMES = {
    duplicate_device: "دخول من جهاز آخر",
    session_kicked: "إخراج الجهاز السابق",
    wrong_class_pin: "رمز صف خاطئ",
    wrong_teacher_pin: "رمز مدرّسة خاطئ",
    not_approved: "اسم غير معتمد",
    wrong_student_code: "رمز طالب خاطئ"
  };

  const state = {
    settings: { schoolName: CFG.SCHOOL_NAME, teacherName: CFG.TEACHER_NAME },
    student: null,
    teacher: false,
    progress: blankProgress(),
    progressLoaded: false,
    dirty: {},
    route: { view: "home", lesson: 0, target: null },
    pane: "explain",
    hotspot: null,
    inspectorTab: "desc",
    labelsHidden: false,
    zoom: { k: 1, x: 0, y: 0 },
    presenting: false,
    slide: 0,
    revealed: {}
  };

  const diagrams = {};
  let saveTimer = null;
  let saveChain = Promise.resolve();
  let heartbeatTimer = null;

  // ==================== أدوات عامة ====================

  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.from((root || document).querySelectorAll(sel)); };

  function esc(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // أرقام عربية كما في الكتاب
  function num(value) {
    return String(value).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; });
  }

  function icon(name) {
    return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }

  function blankProgress() {
    return { completedLessons: [], indicatorsChecked: [], labelQuizScores: {}, reviewScores: {} };
  }

  function readLocal(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function writeLocal(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* التخزين غير متاح */ }
  }

  function formatDate(value) {
    if (!value) return "—";
    return new Date(value).toLocaleString("ar-IQ", {
      timeZone: "Asia/Baghdad", day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"
    });
  }

  let toastTimer = null;
  function toast(message) {
    const el = $("#toast");
    // النافذة المفتوحة تغطي ما خارجها، لذلك تنتقل الرسالة إلى داخلها
    ($("dialog[open]") || document.body).appendChild(el);
    el.textContent = message;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 3600);
  }

  function showMessage(el, text, good) {
    el.hidden = !text;
    el.textContent = text || "";
    el.classList.toggle("is-good", Boolean(good));
  }

  // ==================== المصطلحات والنطق ====================

  const TERMS = (function () {
    const map = new Map();
    function add(t) { if (t && t.term && !map.has(t.term)) map.set(t.term, t); }
    DATA.meta.englishTerms.forEach(add);
    DATA.lessons.forEach(function (l) { l.englishTerms.forEach(add); });
    DATA.diseases.forEach(function (d) { add(d.englishTerm); });
    return map;
  })();

  const TERM_PATTERN = new RegExp(
    Array.from(TERMS.keys())
      .sort(function (a, b) { return b.length - a.length; })
      .map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); })
      .join("|"), "g");
  const TERM_IN_TEXT = new RegExp("(\\(?)(" + TERM_PATTERN.source + ")(\\)?[:،.]*)", "g");

  function termButton(term, speak) {
    return '<button type="button" class="term" data-action="speak" data-speak="' + esc(speak || term) +
      '" data-term="' + esc(term) + '" aria-label="استمع إلى نطق ' + esc(term) + '"><bdi lang="en" dir="ltr">' +
      esc(term) + "</bdi>" + icon("speaker") + "</button>";
  }

  // نص الكتاب مع زر نطق بجانب كل مصطلح إنكليزي
  function rich(text) {
    return esc(text).replace(TERM_IN_TEXT, function (all, open, term, close) {
      return '<span class="term-wrap">' + open + termButton(term, TERMS.get(term).speak) + close + "</span>";
    });
  }

  const speech = { id: 0, button: null };

  function clearSpeaking() {
    if (speech.button) speech.button.classList.remove("is-speaking");
    speech.button = null;
  }

  function pickVoice() {
    const voices = window.speechSynthesis.getVoices();
    const find = function (lang) {
      return voices.find(function (v) { return v.lang.replace("_", "-").toLowerCase().indexOf(lang) === 0; });
    };
    return find("en-us") || find("en-gb") || find("en") || null;
  }

  function speak(button) {
    const term = button.dataset.term;
    const wasSpeaking = speech.button === button;
    const id = ++speech.id;
    clearSpeaking();
    if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") {
      toast("النطق الصوتي غير متاح في هذا المتصفح. المصطلح هو: " + term);
      return;
    }
    window.speechSynthesis.cancel();
    if (wasSpeaking) return; // الضغط مرة ثانية يوقف الصوت

    const utterance = new window.SpeechSynthesisUtterance(button.dataset.speak);
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice ? voice.lang.replace("_", "-") : "en-US";
    utterance.rate = 0.88;
    utterance.onend = function () { if (id === speech.id) clearSpeaking(); };
    utterance.onerror = function (event) {
      if (id !== speech.id) return;
      clearSpeaking();
      if (event.error !== "canceled" && event.error !== "interrupted") {
        toast("تعذر تشغيل النطق على هذا الجهاز. المصطلح هو: " + term);
      }
    };
    speech.button = button;
    speech.utterance = utterance; // يبقى مرجعاً حتى لا يحذفه المتصفح قبل انتهائه
    button.classList.add("is-speaking");
    window.speechSynthesis.speak(utterance);
  }

  // ==================== الهوية والعلامة المائية ====================

  function applyBranding() {
    $$("[data-school]").forEach(function (el) { el.textContent = state.settings.schoolName; });
    $$("[data-teacher]").forEach(function (el) { el.textContent = state.settings.teacherName; });
    document.title = "الجهاز العصبي | " + state.settings.schoolName;
    $$("[data-logo]").forEach(function (el) {
      el.innerHTML = '<svg aria-hidden="true"><use href="#i-crest"/></svg>';
      if (!CFG.SCHOOL_LOGO_URL) return;
      const img = new Image();
      img.alt = "شعار " + state.settings.schoolName;
      img.onload = function () { el.replaceChildren(img); };
      img.src = CFG.SCHOOL_LOGO_URL;
    });
    $$("[data-mode-badge]").forEach(function (el) { el.hidden = API.isLiveMode(); });

    const parts = [state.settings.schoolName, state.settings.teacherName];
    if (state.student) parts.push(state.student.fullName, state.student.section);
    const line = parts.join(" • ");
    const sheet = $(".watermark-sheet");
    sheet.replaceChildren();
    for (let i = 0; i < 16; i++) {
      const row = document.createElement("p");
      row.textContent = Array(6).fill(line).join("          ");
      sheet.appendChild(row);
    }
    $("#user-pill").textContent = state.student ? state.student.fullName + "، " + state.student.section
      : state.teacher ? state.settings.teacherName : "";
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const dark = theme === "dark";
    $('[data-action="theme"]').setAttribute("aria-pressed", String(dark));
    $("#theme-icon").setAttribute("href", dark ? "#i-sun" : "#i-moon");
    $('meta[name="theme-color"]').content = dark ? "#1A2429" : "#0F5C54";
  }

  // ==================== التقدم ====================

  function setStatus(text) { $("#save-status").textContent = text; }

  function markDirty(field) {
    if (!state.student) return;
    state.dirty[field] = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, SAVE_DELAY_MS);
  }

  function union(a, b) { return Array.from(new Set((a || []).concat(b || []))); }

  // يُحمّل التقدم المحفوظ، ويضيف إليه ما تغير هنا قبل اكتمال التحميل
  async function loadProgress() {
    const student = state.student;
    const res = await API.loadProgress();
    if (!student || state.student !== student) return false;
    if (handleSession(res)) return false;
    if (!res.ok) {
      setStatus("لا يوجد اتصال");
      return false;
    }
    const mine = state.progress;
    const dirty = state.dirty;
    const saved = Object.assign(blankProgress(), res.data);
    state.progress = {
      completedLessons: dirty.completedLessons ? union(saved.completedLessons, mine.completedLessons) : saved.completedLessons,
      indicatorsChecked: dirty.indicatorsChecked ? union(saved.indicatorsChecked, mine.indicatorsChecked) : saved.indicatorsChecked,
      labelQuizScores: dirty.labelQuizScores ? Object.assign({}, saved.labelQuizScores, mine.labelQuizScores) : saved.labelQuizScores,
      reviewScores: dirty.reviewScores ? Object.assign({}, saved.reviewScores, mine.reviewScores) : saved.reviewScores
    };
    state.progressLoaded = true;
    return true;
  }

  function flushSave() {
    clearTimeout(saveTimer);
    saveChain = saveChain.then(async function () {
      const student = state.student;
      if (!student || !Object.keys(state.dirty).length) return;
      // لا نحفظ فوق تقدم لم نقرأه بعد
      if (!state.progressLoaded && !(await loadProgress())) return;
      const fields = Object.keys(state.dirty);
      const payload = {};
      fields.forEach(function (f) { payload[f] = state.progress[f]; });
      state.dirty = {};
      setStatus("جارٍ الحفظ…");
      const res = await API.saveProgress(payload);
      if (state.student !== student || handleSession(res)) return;
      if (res.ok) setStatus("حُفظ تقدمك");
      else if (res.savedOnDevice) setStatus("محفوظ على جهازك");
      else {
        setStatus("لم يُحفظ");
        toast(res.messageAr);
      }
      // إعادة المحاولة مع النبضة التالية
      if (!res.ok) fields.forEach(function (f) { state.dirty[f] = true; });
    });
    return saveChain;
  }

  // ==================== الجلسة ====================

  // يرجع true إذا انتهت جلسة الطالب
  function handleSession(res) {
    if (res.kicked) {
      endSession();
      $("#kicked-text").textContent = res.messageAr;
      showScreen("kicked");
      return true;
    }
    if (res.code === "no_session") {
      endSession();
      showGate(res.messageAr);
      return true;
    }
    return false;
  }

  async function heartbeat() {
    if (!state.student || document.hidden) return;
    const student = state.student;
    const res = await API.checkSessionHeartbeat();
    if (state.student !== student || handleSession(res)) return;
    if (!res.ok) {
      setStatus("لا يوجد اتصال");
      return;
    }
    if (!state.progressLoaded) {
      if (await loadProgress()) render(true);
    }
    if (Object.keys(state.dirty).length) flushSave();
    else if ($("#save-status").textContent === "لا يوجد اتصال") setStatus("");
  }

  function endSession() {
    clearTimeout(saveTimer);
    clearInterval(heartbeatTimer);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (state.presenting) setPresenting(false);
    $$("dialog[open]").forEach(function (d) { d.close(); });
    state.student = null;
    state.teacher = false;
    state.progress = blankProgress();
    state.progressLoaded = false;
    state.dirty = {};
    state.revealed = {};
    setStatus("");
    $("#main").replaceChildren();
  }

  function showScreen(name) {
    $("#gate").hidden = name !== "gate";
    $("#kicked").hidden = name !== "kicked";
    $("#app").hidden = name !== "app";
    document.body.classList.toggle("is-locked", name !== "app");
    document.body.classList.remove("drawer-open");
    if (name === "kicked") $("#kicked button").focus();
  }

  function showGate(message) {
    showScreen("gate");
    showMessage($("#login-message"), message);
  }

  async function startStudent(student) {
    state.student = student;
    state.teacher = false;
    state.progress = blankProgress();
    state.progressLoaded = false;
    applyBranding();
    await loadProgress();
    if (state.student !== student) return; // انتهت الجلسة أثناء التحميل
    showScreen("app");
    readRoute();
    clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(heartbeat, HEARTBEAT_MS);
  }

  function startTeacher() {
    if (!state.student && !state.teacher) {
      state.teacher = true;
      applyBranding();
      showScreen("app");
      readRoute();
    }
  }

  async function onLogin(event) {
    event.preventDefault();
    const form = event.target;
    const button = $('button[type="submit"]', form);
    const message = $("#login-message");
    showMessage(message, "");
    button.disabled = true;
    button.textContent = "جارٍ الدخول…";
    const res = await API.loginStudent({
      fullName: form.elements.fullName.value,
      section: form.elements.section.value,
      pin: form.elements.pin.value,
      studentCode: form.elements.studentCode.value
    });
    button.disabled = false;
    button.textContent = "دخول";
    if (!res.ok) {
      showMessage(message, res.messageAr);
      const field = {
        wrong_class_pin: "pin", student_code_required: "studentCode", wrong_student_code: "studentCode"
      }[res.code];
      if (field) form.elements[field].focus();
      return;
    }
    form.elements.pin.value = "";
    form.elements.studentCode.value = "";
    await startStudent(API.getCurrentStudent());
    if (state.student) toast(res.messageAr);
  }

  async function logout() {
    await flushSave();
    await API.logout();
    endSession();
    applyBranding();
    showGate("");
  }

  // ==================== التنقل ====================

  function lessonHash(index, target) {
    return "#/lesson/" + DATA.lessons[index].id + (target ? "/" + target : "");
  }

  function parseHash() {
    const parts = window.location.hash.replace(/^#\/?/, "").split("/");
    if (parts[0] === "review") return { view: "review", lesson: state.route.lesson, target: parts[1] || null };
    if (parts[0] === "lesson") {
      const index = DATA.lessons.findIndex(function (l) { return l.id === parts[1]; });
      if (index >= 0) return { view: "lesson", lesson: index, target: parts[2] || null };
    }
    return { view: "home", lesson: state.route.lesson, target: null };
  }

  function go(hash) {
    if (window.location.hash === hash) readRoute();
    else window.location.hash = hash;
  }

  function readRoute() {
    if ($("#app").hidden) return;
    const route = parseHash();
    const changed = route.view !== state.route.view || route.lesson !== state.route.lesson;
    state.route = route;
    if (route.view === "lesson") writeLocal(LAST_KEY, DATA.lessons[route.lesson].id);
    if (changed) {
      state.hotspot = null;
      state.zoom = { k: 1, x: 0, y: 0 };
    }
    if (route.target) state.pane = "explain";
    document.body.classList.remove("drawer-open");
    if (state.presenting) {
      // انتقال بزر الرجوع أو برابط أثناء الشرح
      const current = SLIDES[state.slide];
      if (!current || current.hash !== baseHash()) state.slide = firstSlide();
    }
    render(false);
    if (route.target) flashTarget(route.target);
    else window.scrollTo(0, 0);
  }

  function flashTarget(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "start" });
    el.classList.add("is-flash");
    setTimeout(function () { el.classList.remove("is-flash"); }, 1900);
  }

  // ==================== العرض ====================

  function render(keepScroll) {
    const y = window.scrollY;
    const main = $("#main");
    if (state.route.view === "lesson") main.innerHTML = lessonView(DATA.lessons[state.route.lesson]);
    else if (state.route.view === "review") main.innerHTML = reviewView();
    else main.innerHTML = homeView();
    renderSidebar();
    updatePane();
    if (state.route.view === "lesson") mountDiagram();
    if (state.presenting) applySlide();
    if (keepScroll) window.scrollTo(0, y);
  }

  function isDone(id) { return state.progress.completedLessons.indexOf(id) >= 0; }

  function lessonLinks() {
    return DATA.lessons.map(function (l, i) {
      const current = state.route.view === "lesson" && state.route.lesson === i;
      const done = isDone(l.id);
      return '<a class="side-link' + (done ? " is-done" : "") + '" href="' + lessonHash(i) + '"' +
        (current ? ' aria-current="page"' : "") + '><span class="side-num">' + (done ? icon("check") : num(i + 1)) +
        "</span><span>" + esc(l.title) + "</span></a>";
    }).join("");
  }

  function renderSidebar() {
    const view = state.route.view;
    $("#side-links").innerHTML =
      '<a class="side-link" href="#/home"' + (view === "home" ? ' aria-current="page"' : "") + ">" + icon("list") +
      "<span>مؤشرات الأداء</span><span class=\"side-count\">" + num(state.progress.indicatorsChecked.length) + " من " +
      num(DATA.performanceIndicators.length) + "</span></a>" + lessonLinks() +
      '<a class="side-link" href="#/review"' + (view === "review" ? ' aria-current="page"' : "") + ">" + icon("quiz") +
      "<span>" + esc(DATA.reviewPage14.title) + '</span><span class="side-count">ص ' + num(DATA.reviewPage14.page) + "</span></a>";
    const done = DATA.lessons.filter(function (l) { return isDone(l.id); }).length;
    const total = DATA.lessons.length;
    $("#progress-text").textContent = num(done) + " من " + num(total) + " دروس";
    const bar = $("#progress-bar");
    bar.setAttribute("aria-valuemax", total);
    bar.setAttribute("aria-valuenow", done);
    $("i", bar).style.width = (done / total) * 100 + "%";
    $("#topbar-heading").textContent = view === "home" ? "الجهاز العصبي"
      : view === "review" ? DATA.reviewPage14.title : DATA.lessons[state.route.lesson].title;
  }

  function updatePane() {
    document.body.dataset.pane = state.route.view === "lesson" ? state.pane : "";
    $$(".bottom-nav button").forEach(function (b) {
      const on = state.route.view === "review" ? b.dataset.pane === "review"
        : state.route.view === "lesson" && b.dataset.pane === state.pane;
      if (on) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
  }

  function openPane(pane) {
    if (pane === "review") return go("#/review");
    state.pane = pane;
    if (state.route.view === "lesson") {
      if (state.route.target) window.history.replaceState(null, "", lessonHash(state.route.lesson));
      state.route.target = null;
      updatePane();
      window.scrollTo(0, 0);
      return;
    }
    const last = DATA.lessons.findIndex(function (l) { return l.id === readLocal(LAST_KEY); });
    go(lessonHash(Math.max(last, 0)));
  }

  // ---------- الصفحة الأولى ----------

  function homeView() {
    const m = DATA.meta;
    return '<div class="page page-narrow protected">' +
      '<header class="page-head"><h1>' + rich(m.chapterTitle) + '</h1><p class="page-meta"><span>' + esc(m.textbookTitle) +
      "</span><span>الصفحات " + num(m.pages) + "</span></p></header>" +
      '<section class="card" data-slide="indicators"><h2>' + rich(m.performanceTitle) + "</h2><p>" + esc(m.performanceIntro) +
      '</p><ul class="checks">' + DATA.performanceIndicators.map(function (text, i) {
        const on = state.progress.indicatorsChecked.indexOf(i) >= 0;
        return '<li><label class="check"><input type="checkbox" data-indicator="' + i + '"' + (on ? " checked" : "") +
          "><span>" + esc(text) + "</span></label></li>";
      }).join("") + "</ul></section>" +
      '<section class="card no-present"><h2>دروس الفصل</h2><div class="home-lessons">' + lessonLinks() +
      '<a class="side-link" href="#/review">' + icon("quiz") + "<span>" + esc(DATA.reviewPage14.title) + "</span></a></div></section></div>";
  }

  // ---------- الدرس ----------

  function simpleButton(id) {
    return '<button type="button" class="simple-btn" data-action="simple" aria-expanded="false" aria-controls="simple-' + id +
      '">' + icon("bulb") + "تبسيط الفكرة</button>";
  }

  function simpleCardInner(title, text) {
    return "<h4>" + esc(title) + "</h4><small>" + esc(SIMPLE_NOTE) + "</small><p>" + esc(text) + "</p>";
  }

  function simpleCard(id, text) {
    return '<div class="simple-wrap" id="simple-' + id + '"><div><div class="simple-card">' +
      simpleCardInner("تبسيط الفكرة", text) + "</div></div></div>";
  }

  function paragraphs(list) {
    return (list || []).map(function (p) { return "<p>" + rich(p) + "</p>"; }).join("");
  }

  function diseaseBody(section) {
    const d = DATA.diseases.find(function (x) { return x.id === section.diseaseId; });
    const stripNumber = function (list) {
      return '<div class="disease-block' + (d.combinedRemedyPrevention && list.items === section.lists[1].items ? " is-wide" : "") +
        '"><h4>' + esc(list.title) + " " + rich("(" + list.englishTerm + ")") + "</h4><ol>" +
        list.items.map(function (t) { return "<li>" + rich(t) + "</li>"; }).join("") + "</ol></div>";
    };
    return '<div class="disease-grid"><div class="disease-block is-wide prose"><h4>' +
      (d.transmission ? "السبب وطريقة الانتقال" : "السبب") + "</h4>" + paragraphs(section.paragraphs) +
      (d.incubation ? '<span class="pill">حضانة المرض: ' + esc(d.incubation) + "</span>" : "") + "</div>" +
      section.lists.map(stripNumber).join("") + "</div>";
  }

  function sectionView(s) {
    let body;
    let title = rich(s.title);
    if (s.diseaseId) {
      title = esc(s.title) + " " + rich("(" + s.englishTerm + ")");
      body = diseaseBody(s);
    } else {
      body = '<div class="prose">' + paragraphs(s.paragraphs) + "</div>";
      if (s.items) {
        body += (s.itemsTitle ? '<p class="items-title">' + esc(s.itemsTitle) + "</p>" : "") + '<ul class="items">' +
          s.items.map(function (it) { return "<li><h4>" + rich(it.title) + "</h4><p>" + rich(it.text) + "</p></li>"; }).join("") + "</ul>";
      }
    }
    return '<section class="card" id="' + s.id + '" data-slide="' + s.id + '"><div class="section-head"><h3>' + title + "</h3>" +
      (s.simpleIraqi ? simpleButton(s.id) : "") + "</div>" + body +
      (s.simpleIraqi ? simpleCard(s.id, s.simpleIraqi) : "") + "</section>";
  }

  function compareTable(columns, rows) {
    return '<table class="compare"><thead><tr><th scope="col">وجه المقارنة</th>' +
      columns.map(function (c) { return '<th scope="col">' + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) {
        return '<tr><th scope="row">' + esc(r.aspect) + "</th>" +
          r.values.map(function (v) { return "<td>" + rich(v) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table>";
  }

  function lessonView(l) {
    const index = DATA.lessons.indexOf(l);
    // تُجمع الأقسام تحت عنوانها الرئيس كما في الكتاب
    const groups = [];
    l.sections.forEach(function (s) {
      const last = groups[groups.length - 1];
      const title = s.parentTitle || null;
      if (last && last.title === title) last.sections.push(s);
      else groups.push({ title: title, sections: [s] });
    });
    const text = groups.map(function (g) {
      return '<div data-slide-group>' + (g.title ? '<h2 class="group-title">' + rich(g.title) + "</h2>" : "") +
        g.sections.map(sectionView).join("") + "</div>";
    }).join("");
    const comparisons = l.comparisons.map(function (c) {
      return '<section class="card" id="' + c.id + '" data-slide="' + c.id + '"><h3 class="table-title">مقارنة: ' + esc(c.title) +
        "</h3>" + compareTable(c.columns, c.rows) + "</section>";
    }).join("");
    const callouts = l.calloutBoxes.map(function (b, i) {
      const id = l.id + "-box-" + i;
      return '<section class="card callout" data-type="' + esc(b.type) + '" id="' + id + '" data-slide="' + id + '"><h3>' +
        esc(b.title) + "</h3>" + paragraphs(b.text) + "</section>";
    }).join("");
    const lessonSimple = '<section class="card no-present"><div class="section-head"><h3>الدرس كله باختصار</h3>' + simpleButton(l.id) +
      "</div><p>شرح سريع يجمع أفكار الدرس.</p>" + simpleCard(l.id, l.simpleIraqi) + "</section>";
    const terms = '<section class="card no-present" id="terms-' + l.id + '"><h3>مصطلحات الدرس</h3><ul class="terms">' +
      l.englishTerms.map(function (t) { return "<li>" + esc(t.ar) + termButton(t.term, t.speak) + "</li>"; }).join("") + "</ul></section>";
    const simplePane = '<div class="simple-pane"><div class="card simple-card">' + simpleCardInner("الدرس كله باختصار", l.simpleIraqi) + "</div>" +
      l.sections.filter(function (s) { return s.simpleIraqi; }).map(function (s) {
        return '<div class="card simple-card">' + simpleCardInner(s.title, s.simpleIraqi) + "</div>";
      }).join("") + "</div>";
    const next = index < DATA.lessons.length - 1
      ? '<a class="btn btn-primary" href="' + lessonHash(index + 1) + '">الدرس التالي' + icon("next") + "</a>"
      : '<a class="btn btn-primary" href="#/review">' + esc(DATA.reviewPage14.title) + icon("next") + "</a>";
    const prev = index > 0 ? '<a class="btn btn-outline" href="' + lessonHash(index - 1) + '">' + icon("prev") + "الدرس السابق</a>" : "<span></span>";

    return '<div class="page protected"><header class="page-head"><h1>' + esc(l.title) + '</h1><p class="page-meta"><span>الدرس ' +
      num(index + 1) + "</span><span>" + (/–/.test(l.pages) ? "الصفحات " : "الصفحة ") + num(l.pages) + "</span></p></header>" +
      '<div class="lesson-layout"><div class="lesson-text">' + text + comparisons + callouts + lessonSimple + terms +
      '<div class="pager">' + prev + completeButton(l.id) + next + "</div></div>" +
      '<aside class="lesson-aside" aria-label="الرسم التفاعلي">' + diagramView(l) + "</aside></div>" + simplePane + "</div>";
  }

  function completeButton(id) {
    const done = isDone(id);
    return '<button type="button" class="btn btn-outline" data-action="complete" data-lesson="' + id + '" aria-pressed="' + done + '">' +
      icon("check") + (done ? "أكملت الدرس" : "أنهيت قراءة الدرس") + "</button>";
  }

  // ---------- الرسم وبطاقة الفحص ----------

  function figureInfo(figId) {
    if (DATA.hotspots[figId]) return DATA.hotspots[figId];
    // الرسم الإضافي للجهاز الذاتي: تُبنى بطاقاته من جدول المقارنة في الكتاب
    const lesson = DATA.lessons.find(function (l) { return l.diagramRef === figId; });
    const cmp = lesson.comparisons.find(function (c) { return c.id === "cmp-sympathetic-parasympathetic"; });
    const cell = function (aspect, i) {
      return cmp.rows.find(function (r) { return r.aspect === aspect; }).values[i];
    };
    const names = ["Sympathetic nervous System", "Parasympathetic nervous System"];
    return {
      caption: lesson.diagramCaption,
      status: lesson.diagramStatus,
      labels: cmp.columns.map(function (label, i) {
        return {
          label: label,
          desc: "مجموعة من الأعصاب الدقيقة، تتفرع من " + cell("المنشأ", i) + ".",
          function: cell("الوظيفة", i) + "، مثل " + cell("مثال", i) + ".",
          term: names[i], speak: TERMS.get(names[i]).speak, textbookBased: true
        };
      })
    };
  }

  function diagramView(l) {
    const figId = l.diagramRef;
    const info = figureInfo(figId);
    const memorize = l.diagramStatus === "للحفظ";
    return '<figure class="diagram" data-figure="' + figId + '"><div class="diagram-head"><h2>' + esc(FIG_TITLES[figId]) + "</h2>" +
      '<span class="badge ' + (memorize ? "badge-memorize" : "badge-view") + '">' + esc(l.diagramStatus) + "</span></div>" +
      '<div class="diagram-view"><div class="diagram-stage"><div class="diagram-mount" id="diagram-mount-' + figId + '"></div></div></div>' +
      '<div class="diagram-tools" role="toolbar" aria-label="أدوات الرسم">' +
      '<button type="button" class="icon-btn" data-action="zoom-in" aria-label="تكبير" title="تكبير">' + icon("plus") + "</button>" +
      '<button type="button" class="icon-btn" data-action="zoom-out" aria-label="تصغير" title="تصغير">' + icon("minus") + "</button>" +
      '<button type="button" class="icon-btn" data-action="zoom-reset" aria-label="إعادة الحجم" title="إعادة الحجم">' + icon("reset") + "</button>" +
      '<button type="button" class="btn btn-quiet" data-action="labels">' + icon("label") + "<span data-labels-text></span></button></div>" +
      '<figcaption class="diagram-caption">' + esc(l.diagramCaption) + (l.diagramNote ? "<br>" + esc(l.diagramNote) : "") + "</figcaption></figure>" +
      '<div class="chips" role="group" aria-label="تأشيرات الشكل">' + info.labels.map(function (h, i) {
        return '<button type="button" class="chip" data-action="hotspot" data-hotspot="' + i + '" aria-pressed="false">' + esc(h.label) + "</button>";
      }).join("") + "</div>" + '<section id="inspector" class="card inspector" aria-label="بطاقة التسمية"></section>';
  }

  function mountDiagram() {
    const figId = DATA.lessons[state.route.lesson].diagramRef;
    const mount = document.getElementById("diagram-mount-" + figId);
    const source = diagrams[figId];
    if (typeof source === "function") source(mount);
    else if (source) mount.innerHTML = source;
    else {
      mount.innerHTML = '<div class="diagram-empty">' + icon("diagram") + "<strong>مساحة الرسم التفاعلي</strong><span>" +
        "سيظهر الرسم هنا قريباً. اضغط على التأشيرات لقراءة شرحها.</span></div>";
    }
    applyLabels();
    applyZoom();
    renderInspector();
  }

  function currentHotspots() {
    return figureInfo(DATA.lessons[state.route.lesson].diagramRef).labels;
  }

  function selectHotspot(index) {
    if (state.route.view !== "lesson" || !currentHotspots()[index]) return;
    state.hotspot = index;
    renderInspector();
  }

  function renderInspector() {
    const box = $("#inspector");
    if (!box) return;
    $$("[data-hotspot]").forEach(function (el) {
      const on = Number(el.dataset.hotspot) === state.hotspot;
      if (el.classList.contains("chip")) el.setAttribute("aria-pressed", String(on));
      else el.classList.toggle("is-selected", on);
    });
    const h = state.hotspot === null ? null : currentHotspots()[state.hotspot];
    if (!h) {
      box.innerHTML = '<div class="inspector-body"><p class="muted">اختر تسمية من الشكل لتقرأ وصفها ووظيفتها ومصطلحها.</p></div>';
      return;
    }
    const tab = state.inspectorTab;
    const tabs = [["desc", "التعريف والوصف"], ["function", "الوظيفة والموقع"], ["term", "المصطلح الوزاري والإنكليزي"]];
    const tag = h.textbookBased === false ? ' <span class="explain-tag">(شرح توضيحي مختصر)</span>' : "";
    let body;
    if (tab === "term") {
      body = "<p><strong>" + esc(h.label) + "</strong></p>" + (h.term
        ? "<p>" + termButton(h.term, h.speak) + "</p>"
        : '<p class="muted">لا يذكر الكتاب مصطلحاً إنكليزياً لهذه التسمية.</p>');
    } else {
      body = "<p>" + esc(h[tab]) + tag + "</p>";
    }
    box.innerHTML = '<h3 class="inspector-title">' + esc(h.label) + tag + "</h3>" +
      '<div class="tabs" role="tablist" aria-label="معلومات التسمية">' + tabs.map(function (t) {
        return '<button type="button" role="tab" id="it-' + t[0] + '" data-action="inspector-tab" data-tab="' + t[0] +
          '" aria-controls="inspector-body" aria-selected="' + (t[0] === tab) + '" tabindex="' + (t[0] === tab ? 0 : -1) + '">' + t[1] + "</button>";
      }).join("") + '</div><div class="inspector-body" id="inspector-body" role="tabpanel" aria-labelledby="it-' + tab + '">' + body + "</div>";
  }

  function applyLabels() {
    const hidden = state.labelsHidden;
    $$(".diagram-mount").forEach(function (m) { m.classList.toggle("labels-hidden", hidden); });
    $$(".lesson-aside").forEach(function (a) { a.classList.toggle("labels-hidden-ui", hidden); });
    $$("[data-labels-text]").forEach(function (el) { el.textContent = hidden ? "إظهار التأشيرات" : "إخفاء التأشيرات"; });
    $$('[data-action="labels"]').forEach(function (b) { b.setAttribute("aria-pressed", String(hidden)); });
    $$(".chip").forEach(function (c, i) {
      if (hidden) c.setAttribute("aria-label", "تسمية مخفية رقم " + num(i + 1));
      else c.removeAttribute("aria-label");
    });
  }

  function applyZoom() {
    const view = $(".diagram-view");
    if (!view) return;
    const z = state.zoom;
    z.k = Math.min(4, Math.max(1, z.k));
    z.x = Math.min(0, Math.max(view.clientWidth * (1 - z.k), z.x));
    z.y = Math.min(0, Math.max(view.clientHeight * (1 - z.k), z.y));
    $(".diagram-stage").style.transform = "translate(" + z.x + "px," + z.y + "px) scale(" + z.k + ")";
    view.classList.toggle("is-zoomed", z.k > 1);
  }

  // يكبّر حول نقطة داخل الإطار، والمركز هو الافتراضي
  function zoomBy(factor, px, py) {
    const view = $(".diagram-view");
    if (!view) return;
    const z = state.zoom;
    const cx = px === undefined ? view.clientWidth / 2 : px;
    const cy = py === undefined ? view.clientHeight / 2 : py;
    const k = Math.min(4, Math.max(1, z.k * factor));
    z.x = cx - (cx - z.x) * (k / z.k);
    z.y = cy - (cy - z.y) * (k / z.k);
    z.k = k;
    applyZoom();
  }

  const gesture = { points: new Map(), moved: false };

  function onDiagramPointer(event) {
    const type = event.type;
    if (type === "pointerdown") {
      const view = event.target.closest && event.target.closest(".diagram-view");
      if (!view) return;
      if (!gesture.points.size) gesture.moved = false;
      gesture.points.set(event.pointerId, { x: event.clientX, y: event.clientY });
      return;
    }
    const prev = gesture.points.get(event.pointerId);
    if (!prev) return;
    if (type !== "pointermove") {
      gesture.points.delete(event.pointerId);
      return;
    }
    const view = $(".diagram-view");
    if (!view) return;
    const now = { x: event.clientX, y: event.clientY };
    if (gesture.points.size === 1) {
      if (state.zoom.k > 1 && (gesture.moved || Math.hypot(now.x - prev.x, now.y - prev.y) > 4)) {
        gesture.moved = true;
        state.zoom.x += now.x - prev.x;
        state.zoom.y += now.y - prev.y;
        applyZoom();
        gesture.points.set(event.pointerId, now);
      }
      return;
    }
    const other = Array.from(gesture.points.entries()).find(function (e) { return e[0] !== event.pointerId; })[1];
    const before = Math.hypot(prev.x - other.x, prev.y - other.y);
    const after = Math.hypot(now.x - other.x, now.y - other.y);
    const box = view.getBoundingClientRect();
    gesture.moved = true;
    gesture.points.set(event.pointerId, now);
    if (before > 10) zoomBy(after / before, (now.x + other.x) / 2 - box.left, (now.y + other.y) / 2 - box.top);
  }

  // ==================== مراجعة صفحة 14 ====================

  function review() {
    const r = state.progress.reviewScores;
    return { answers: r.answers || {}, self: r.self || {}, skills: r.skills || {}, mcq: r.mcq || null };
  }

  function saveReview(next) {
    const items = DATA.reviewPage14.mcq.items;
    const answered = items.filter(function (q) { return next.answers[q.id] !== undefined; });
    next.mcq = {
      correct: answered.filter(function (q) { return next.answers[q.id] === q.correctIndex; }).length,
      answered: answered.length,
      total: items.length
    };
    state.progress.reviewScores = next;
    markDirty("reviewScores");
  }

  function questionHead(q, text) {
    return '<h3><span class="q-num">' + num(q.number) + ". </span>" + esc(text) + "</h3>";
  }

  function answerBody(q) {
    const a = q.answer;
    if (q.correction) {
      return "<p><strong>الخطأ:</strong> " + esc(q.wrongPart) + "</p><p><strong>التصحيح:</strong> " + rich(q.correction) + "</p>" +
        (q.explanation ? "<p>" + rich(q.explanation) + "</p>" : "");
    }
    if (typeof a === "string") return "<p>" + rich(a) + "</p>";
    if (a.columns) return compareTable(a.columns, a.rows);
    if (a[0].term) {
      return a.map(function (x) { return "<p><strong>" + esc(x.term) + ":</strong> " + rich(x.text) + "</p>"; }).join("");
    }
    return "<ol>" + a.map(function (x) { return "<li>" + rich(x) + "</li>"; }).join("") + "</ol>";
  }

  function revealButton(id) {
    return '<button type="button" class="btn btn-outline" data-action="reveal" data-q="' + id + '" aria-expanded="' +
      Boolean(state.revealed[id]) + '">' + (state.revealed[id] ? "إخفاء الجواب" : "إظهار الجواب") + "</button>";
  }

  // سؤال تحريري: يجيب الطالب في دفتره ثم يقارن
  function writtenQuestion(q) {
    const open = state.revealed[q.id];
    const mark = review().self[q.id];
    return '<article class="card question" id="q-' + q.id + '">' + questionHead(q, q.question || q.statement) +
      (open ? '<div class="answer">' + answerBody(q) + "</div>" : "") + '<div class="q-actions">' + revealButton(q.id) +
      (open ? '<button type="button" class="btn btn-outline self" data-action="self" data-q="' + q.id + '" data-value="1" aria-pressed="' + (mark === true) +
        '">جوابي صحيح</button><button type="button" class="btn btn-outline self" data-action="self" data-q="' + q.id +
        '" data-value="0" aria-pressed="' + (mark === false) + '">أحتاج مراجعة</button>' : "") + "</div></article>";
  }

  function mcqQuestion(q) {
    const chosen = review().answers[q.id];
    const done = chosen !== undefined;
    return '<article class="card question" id="q-' + q.id + '">' + questionHead(q, q.question) + '<div class="options">' +
      q.options.map(function (text, i) {
        const right = done && i === q.correctIndex;
        const wrong = done && i === chosen && !right;
        return '<button type="button" class="option' + (right ? " is-right" : "") + (wrong ? " is-wrong" : "") + '" data-action="answer" data-q="' + q.id +
          '" data-i="' + i + '"' + (done ? " disabled" : "") + "><b>" + q.optionLetters[i] + "-</b><span>" + esc(text) + "</span>" +
          (right ? '<span class="mark">الجواب الصحيح</span>' : wrong ? '<span class="mark">إجابتك</span>' : "") + "</button>";
      }).join("") + "</div>" + (done ? '<div class="answer"><p><strong>' + (chosen === q.correctIndex ? "أحسنت. " : "راجع الفكرة: ") + "</strong>" +
        num(esc(q.explanation)) + "</p></div>" : "") + "</article>";
  }

  function skillQuestion(q) {
    const open = state.revealed[q.id];
    return '<article class="card question" id="q-' + q.id + '"><label class="check"><input type="checkbox" data-skill="' + q.id + '"' +
      (review().skills[q.id] ? " checked" : "") + "><span><strong>" + num(q.number) + ". " + esc(q.question) + "</strong></span></label>" +
      (open ? '<div class="answer">' + answerBody(q) + "</div>" : "") + '<div class="q-actions"><button type="button" class="btn btn-outline" data-action="reveal" data-q="' +
      q.id + '" aria-expanded="' + Boolean(open) + '">' + (open ? "إخفاء الخطوات" : "إظهار الخطوات") + "</button></div></article>";
  }

  const WRITTEN = DATA.reviewPage14.testYourInfo.items.concat(DATA.reviewPage14.explain.items, DATA.reviewPage14.correctStatements.items);

  function questionHtml(id) {
    const R = DATA.reviewPage14;
    const find = function (list) { return list.find(function (q) { return q.id === id; }); };
    if (find(R.mcq.items)) return mcqQuestion(find(R.mcq.items));
    if (find(R.skills.items)) return skillQuestion(find(R.skills.items));
    return writtenQuestion(find(WRITTEN));
  }

  function refreshQuestion(id, focusSelector) {
    const el = document.getElementById("q-" + id);
    if (!el) return;
    el.outerHTML = questionHtml(id);
    const target = focusSelector && $("#q-" + id + " " + focusSelector);
    if (target) target.focus({ preventScroll: true });
    refreshReport();
  }

  function reportText() {
    const r = review();
    const mcq = r.mcq || { correct: 0, answered: 0, total: DATA.reviewPage14.mcq.items.length };
    const right = WRITTEN.filter(function (q) { return r.self[q.id] === true; }).length;
    const skills = DATA.reviewPage14.skills.items.filter(function (q) { return r.skills[q.id]; }).length;
    const lessons = DATA.lessons.filter(function (l) { return isDone(l.id); }).length;
    const of = function (a, b) { return num(a) + " من " + num(b); };
    return [
      "نتيجة مراجعة الفصل الأول: الجهاز العصبي",
      state.settings.schoolName,
      "إلى: " + state.settings.teacherName,
      "",
      "الاسم: " + (state.student ? state.student.fullName : "—"),
      "الشعبة: " + (state.student ? state.student.section : "—"),
      "الاختيار من متعدد: " + of(mcq.correct, mcq.total) + (mcq.answered < mcq.total ? " (أُجيب عن " + num(mcq.answered) + ")" : ""),
      "الأسئلة التحريرية (تقييم ذاتي): " + of(right, WRITTEN.length),
      "المهارات المنجزة: " + of(skills, DATA.reviewPage14.skills.items.length),
      "الدروس المكتملة: " + of(lessons, DATA.lessons.length),
      "التاريخ: " + formatDate(new Date())
    ].join("\n");
  }

  function refreshReport() {
    const el = $("#report-text");
    if (el) el.textContent = reportText();
  }

  async function copyReport() {
    const text = reportText();
    refreshReport();
    try {
      await navigator.clipboard.writeText(text);
      toast("نُسخ التقرير. الصقه في تيليغرام أو واتساب.");
      return;
    } catch (e) { /* نجرّب الطريقة القديمة */ }
    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    area.remove();
    toast(ok ? "نُسخ التقرير. الصقه في تيليغرام أو واتساب." : "تعذر النسخ التلقائي. حدد نص التقرير وانسخه يدوياً.");
  }

  function reviewView() {
    const R = DATA.reviewPage14;
    const group = function (key, extra) {
      return '<section class="review-group" data-slide="review-' + key + '"><h2>' + esc(R[key].title) + "</h2>" + (extra || "") +
        R[key].items.map(function (q) { return questionHtml(q.id); }).join("") + "</section>";
    };
    return '<div class="page page-narrow protected"><header class="page-head"><h1>' + esc(R.title) + '</h1><p class="page-meta"><span>الصفحة ' +
      num(R.page) + '</span></p></header>' +
      group("testYourInfo") + group("mcq", '<p class="note">' + esc(R.mcq.instruction) + "</p>") + group("explain") + group("correctStatements") + group("skills") +
      '<section class="card no-present review-group"><h2>تقرير النتيجة</h2><pre class="report-text" id="report-text">' + esc(reportText()) + "</pre>" +
      '<div class="q-actions"><button type="button" class="btn btn-primary" data-action="copy-report">' + icon("copy") + "نسخ تقرير النتيجة</button>" +
      '<button type="button" class="btn btn-outline" data-action="retry-mcq">' + icon("reset") + "إعادة أسئلة الاختيار</button></div></section></div>";
  }

  // ==================== البحث ====================

  const FOLD = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ة": "ه", "ؤ": "و", "ئ": "ي" };

  // يوحّد الكتابة ويحفظ موضع كل حرف في النص الأصلي لتظليل النتيجة
  function fold(text) {
    let out = "";
    const map = [];
    Array.from(String(text)).forEach(function (ch) {
      const at = map.next || 0;
      map.next = at + ch.length;
      if (/[\u064B-\u065F\u0670\u0640\u200B-\u200F]/.test(ch)) return;
      let c = FOLD[ch] || ch.toLowerCase();
      if (/[٠-٩]/.test(c)) c = String(c.charCodeAt(0) - 0x0660);
      if (/\s/.test(c)) c = " ";
      for (let i = 0; i < c.length; i++) { out += c[i]; map.push(at); }
    });
    return { text: out, map: map };
  }

  const INDEX = (function () {
    const list = [];
    const add = function (kind, title, text, hash) {
      list.push({ kind: kind, title: title, text: text, hash: hash, key: fold(title + " " + text).text });
    };
    DATA.lessons.forEach(function (l, i) {
      add("درس", l.title, "", lessonHash(i));
      l.englishTerms.forEach(function (t) {
        const owner = l.sections.find(function (s) {
          return s.englishTerm === t.term || (s.items || []).some(function (it) { return it.englishTerm === t.term; }) ||
            (s.paragraphs || []).some(function (p) { return p.indexOf(t.term) >= 0; });
        });
        add("مصطلح", t.ar, t.term, lessonHash(i, owner ? owner.id : "terms-" + l.id));
      });
      l.sections.forEach(function (s) {
        const kind = s.diseaseId ? "مرض" : "شرح";
        const name = s.diseaseId ? s.title + " (" + s.englishTerm + ")" : s.title;
        (s.paragraphs.length ? s.paragraphs : [""]).forEach(function (p) { add(kind, name, p, lessonHash(i, s.id)); });
        (s.items || []).forEach(function (it) { add(kind, it.title, it.text, lessonHash(i, s.id)); });
        (s.lists || []).forEach(function (g) {
          g.items.forEach(function (t) { add(kind, name + "، " + g.title, t, lessonHash(i, s.id)); });
        });
      });
      l.comparisons.forEach(function (c) {
        add("مقارنة", c.title, c.rows.map(function (r) { return r.aspect + ": " + r.values.join("، "); }).join(". "), lessonHash(i, c.id));
      });
      l.calloutBoxes.forEach(function (b, n) { add("نشاط وتفكير", b.title, b.text.join(" "), lessonHash(i, l.id + "-box-" + n)); });
    });
    const R = DATA.reviewPage14;
    ["testYourInfo", "mcq", "explain", "correctStatements", "skills"].forEach(function (key) {
      R[key].items.forEach(function (q) { add("سؤال مراجعة", R[key].title, q.question || q.statement, "#/review/q-" + q.id); });
    });
    DATA.performanceIndicators.forEach(function (t) { add("مؤشر أداء", "مؤشرات الأداء", t, "#/home"); });
    return list;
  })();

  function highlight(text, words, clip) {
    const f = fold(text);
    const flags = [];
    let first = -1;
    words.forEach(function (w) {
      let at = f.text.indexOf(w);
      while (at >= 0) {
        const from = f.map[at];
        const to = at + w.length < f.map.length ? f.map[at + w.length] : text.length;
        if (first < 0 || from < first) first = from;
        for (let i = from; i < to; i++) flags[i] = true;
        at = f.text.indexOf(w, at + w.length);
      }
    });
    let start = 0;
    let end = text.length;
    if (clip && text.length > 150) {
      start = Math.max(0, first - 50);
      if (start > 0) start = text.indexOf(" ", start) + 1;
      end = Math.min(text.length, start + 150);
      if (end < text.length) end = Math.max(text.lastIndexOf(" ", end), start + 1);
    }
    let html = start > 0 ? "… " : "";
    let on = false;
    for (let i = start; i < end; i++) {
      if (Boolean(flags[i]) !== on) { on = !on; html += on ? "<mark>" : "</mark>"; }
      html += esc(text[i]);
    }
    return html + (on ? "</mark>" : "") + (end < text.length ? " …" : "");
  }

  function runSearch() {
    const words = fold($("#search-input").value).text.split(" ").filter(Boolean);
    const box = $("#search-results");
    if (!words.length) {
      $("#search-count").textContent = "اكتب كلمة لتبحث في الدروس والمصطلحات والأمراض وأسئلة المراجعة.";
      box.replaceChildren();
      return;
    }
    const hits = INDEX.filter(function (e) { return words.every(function (w) { return e.key.indexOf(w) >= 0; }); })
      .map(function (e) {
        const title = fold(e.title).text;
        return { e: e, score: words.filter(function (w) { return title.indexOf(w) >= 0; }).length };
      })
      .sort(function (a, b) { return b.score - a.score; });
    const shown = hits.slice(0, 40);
    $("#search-count").textContent = !hits.length ? "لا توجد نتائج. جرّب كلمة أقصر."
      : "عدد النتائج: " + num(hits.length) + (hits.length > shown.length ? "، والمعروض أول " + num(shown.length) : "");
    box.innerHTML = shown.map(function (h) {
      return '<button type="button" class="hit" data-action="hit" data-hash="' + esc(h.e.hash) + '"><span class="hit-kind">' + esc(h.e.kind) +
        "</span><strong>" + highlight(h.e.title, words) + "</strong>" +
        (h.e.text ? '<span class="hit-text">' + highlight(h.e.text, words, true) + "</span>" : "") + "</button>";
    }).join("");
  }

  function openSearch() {
    if ($("dialog[open]") || $("#app").hidden) return;
    document.body.classList.remove("drawer-open");
    $("#search-dialog").showModal();
    runSearch();
    $("#search-input").select();
  }

  // ==================== وضع الشرح الصفي ====================

  // كل شريحة جزء من صفحة موجودة، فلا يتكرر المحتوى
  const SLIDES = (function () {
    const list = [{ hash: "#/home", key: "indicators", kind: "text" }];
    DATA.lessons.forEach(function (l, i) {
      const add = function (key, kind) { list.push({ hash: lessonHash(i), key: key, kind: kind }); };
      add("diagram", "diagram");
      l.sections.forEach(function (s) { add(s.id, "text"); });
      l.comparisons.forEach(function (c) { add(c.id, "text"); });
      l.calloutBoxes.forEach(function (b, n) { add(l.id + "-box-" + n, "text"); });
    });
    ["testYourInfo", "mcq", "explain", "correctStatements", "skills"].forEach(function (key) {
      list.push({ hash: "#/review", key: "review-" + key, kind: "text" });
    });
    return list;
  })();

  

  function baseHash() {
    return state.route.view === "lesson" ? lessonHash(state.route.lesson) : "#/" + state.route.view;
  }

  function firstSlide() {
    const hash = baseHash();
    const target = state.route.target;
    const exact = SLIDES.findIndex(function (s) { return s.hash === hash && s.key === target; });
    return exact >= 0 ? exact : SLIDES.findIndex(function (s) { return s.hash === hash; });
  }

  function applySlide() {
    const slide = SLIDES[state.slide];
    document.body.dataset.kind = slide.kind;
    $$("[data-slide]").forEach(function (el) { el.classList.toggle("is-slide", el.dataset.slide === slide.key); });
    $$("[data-slide-group]").forEach(function (g) { g.classList.toggle("has-slide", Boolean($(".is-slide", g))); });
    $("#slide-count").textContent = num(state.slide + 1) + " / " + num(SLIDES.length);
    $('[data-action="slide-prev"]').disabled = state.slide === 0;
    $('[data-action="slide-next"]').disabled = state.slide === SLIDES.length - 1;
    applyZoom();
    drawInk();
  }

  function moveSlide(step) {
    const next = state.slide + step;
    if (next < 0 || next >= SLIDES.length) return;
    state.slide = next;
    if (SLIDES[next].hash !== window.location.hash) go(SLIDES[next].hash);
    else {
      applySlide();
      window.scrollTo(0, 0);
    }
  }

  function setPresenting(on) {
    state.presenting = on;
    document.body.classList.toggle("is-presenting", on);
    document.body.classList.remove("drawer-open");
    $("#present-bar").hidden = !on;
    $("#ink").hidden = !on;
    setPen(false);
    if (on) {
      state.slide = firstSlide();
      // العنوان بلا قسم محدد، حتى تطابق كل شريحة عنوانها
      if (window.location.hash !== baseHash()) window.history.replaceState(null, "", baseHash());
      state.route.target = null;
      resizeInk();
      applySlide();
      window.scrollTo(0, 0);
    } else {
      delete document.body.dataset.kind;
      ink.pages = {};
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      applyZoom();
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (e) {
      toast("ملء الشاشة غير متاح في هذا المتصفح.");
    }
  }

  // ---------- قلم السبورة ----------
  // تُحفظ الخطوط لكل شريحة، بإحداثيات منسوبة إلى عرض الشاشة وتتحرك مع التمرير

  const ink = { pages: {}, active: false, eraser: false, color: "#D92D20", stroke: null };

  function inkPage() {
    const key = SLIDES[state.slide].hash + SLIDES[state.slide].key;
    return ink.pages[key] || (ink.pages[key] = []);
  }

  function resizeInk() {
    const canvas = $("#ink");
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    if (state.presenting) drawInk();
  }

  function drawInk() {
    const canvas = $("#ink");
    if (canvas.hidden) return;
    const ctx = canvas.getContext("2d");
    const ratio = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, -window.scrollY * ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    inkPage().forEach(function (s) {
      ctx.globalCompositeOperation = s.eraser ? "destination-out" : "source-over";
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size * w;
      ctx.beginPath();
      s.points.forEach(function (p, i) { if (i) ctx.lineTo(p[0] * w, p[1] * w); else ctx.moveTo(p[0] * w, p[1] * w); });
      if (s.points.length === 1) ctx.lineTo(s.points[0][0] * w + 0.1, s.points[0][1] * w);
      ctx.stroke();
    });
  }

  function inkPoint(event) {
    return [event.clientX / window.innerWidth, (event.clientY + window.scrollY) / window.innerWidth];
  }

  function onInk(event) {
    if (!ink.active) return;
    if (event.type === "pointerdown") {
      if (ink.stroke || event.button > 0) return;
      event.preventDefault();
      event.target.setPointerCapture(event.pointerId);
      const size = Number($("#pen-size").value) * (ink.eraser ? 5 : 1);
      ink.stroke = { id: event.pointerId, eraser: ink.eraser, color: ink.color, size: size / window.innerWidth, points: [inkPoint(event)] };
      inkPage().push(ink.stroke);
    } else if (!ink.stroke || ink.stroke.id !== event.pointerId) {
      return;
    } else if (event.type === "pointermove") {
      ink.stroke.points.push(inkPoint(event));
    } else {
      ink.stroke = null;
      return;
    }
    window.requestAnimationFrame(drawInk);
  }

  function setPen(on) {
    ink.active = on;
    ink.stroke = null;
    $("#ink").classList.toggle("is-active", on);
    $("#pen-tools").hidden = !on;
    $('[data-action="pen"]').setAttribute("aria-pressed", String(on));
    updatePenTools();
  }

  function updatePenTools() {
    $$(".swatch").forEach(function (b) {
      b.style.setProperty("--c", b.dataset.color);
      b.setAttribute("aria-pressed", String(!ink.eraser && b.dataset.color === ink.color));
    });
    $('[data-action="pen-eraser"]').setAttribute("aria-pressed", String(ink.eraser));
  }

  // ==================== لوحة المدرّسة ====================

  let teacherVerified = false;

  function openTeacher() {
    document.body.classList.remove("drawer-open");
    const live = API.isLiveMode();
    const dot = $("#live-dot");
    dot.classList.toggle("is-live", live);
    dot.textContent = live ? "متصل بقاعدة البيانات" : "وضع تجريبي محلي";
    $("#teacher-dialog").showModal();
    showTeacherPanel(teacherVerified);
    if (teacherVerified) refreshTeacher();
  }

  function showTeacherPanel(on) {
    $("#teacher-pin-form").hidden = on;
    $("#teacher-panel").hidden = !on;
    showMessage($("#teacher-pin-message"), "");
    // تُكتب بعد التحقق من الرمز فقط، ولا تظهر في واجهة الطالب
    $("#tp-notes").innerHTML = on ? teacherNotes() : "";
    if (on) teacherTab("students");
    else $("#teacher-pin-form").elements.adminPin.focus();
  }

  // نقاط تنتظر اعتماد المدرّسة، من data.js
  function teacherNotes() {
    const R = DATA.reviewPage14;
    const items = [];
    R.mcq.items.forEach(function (q) {
      if (!q.needsTeacherApproval) return;
      items.push("<strong>" + esc(R.mcq.title) + "، السؤال " + num(q.number) + ":</strong> " + esc(q.question) + "<br>الجواب المعتمد في الموقع: " +
        esc(q.options[q.correctIndex]) + "<br>" + num(esc(q.reviewReason)) + '<br><span class="note">' + esc(q.reviewNote) + "</span>");
    });
    Object.keys(DATA.hotspots).forEach(function (figId) {
      DATA.hotspots[figId].labels.forEach(function (l) {
        if (l.reviewNote) items.push("<strong>" + esc(FIG_TITLES[figId] || figId) + "، " + esc(l.label) + ':</strong><br><span class="note">' + esc(l.reviewNote) + "</span>");
      });
    });
    return "<p>" + num(esc(R.answersNote)) + "</p><ul>" + items.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
  }

  function teacherTab(name) {
    ["students", "logs", "notes", "settings"].forEach(function (t) {
      const tab = $("#tt-" + t);
      tab.setAttribute("aria-selected", String(t === name));
      tab.tabIndex = t === name ? 0 : -1;
      $("#tp-" + t).hidden = t !== name;
    });
  }

  async function onTeacherPin(event) {
    event.preventDefault();
    const form = event.target;
    const button = $('button[type="submit"]', form);
    button.disabled = true;
    const res = await API.verifyTeacherPin(form.elements.adminPin.value);
    button.disabled = false;
    if (!res.ok) {
      showMessage($("#teacher-pin-message"), res.messageAr);
      form.elements.adminPin.select();
      return;
    }
    form.reset();
    teacherVerified = true;
    startTeacher();
    showTeacherPanel(true);
    refreshTeacher();
  }

  // رمز لم يعد صالحاً، مثلاً بعد تغييره من جهاز آخر
  function teacherFailed(res, messageEl) {
    if (res.code === "wrong_teacher_pin" || res.code === "teacher_required") {
      teacherVerified = false;
      showTeacherPanel(false);
      showMessage($("#teacher-pin-message"), res.messageAr);
    } else showMessage(messageEl, res.messageAr);
  }

  async function refreshTeacher() {
    const button = $('[data-action="teacher-refresh"]');
    button.disabled = true;
    const res = await API.fetchTeacherDashboardData();
    button.disabled = false;
    if (!res.ok) return teacherFailed(res, $("#teacher-message"));
    showMessage($("#teacher-message"), "");
    renderTeacher(res.data);
  }

  function td(label, html) { return '<td data-label="' + esc(label) + '"><span>' + html + "</span></td>"; }

  function table(heads, rows) {
    return '<table class="data-table"><thead><tr>' + heads.map(function (h) { return '<th scope="col">' + esc(h) + "</th>"; }).join("") +
      "</tr></thead><tbody>" + rows.join("") + "</tbody></table>";
  }

  function quizSummary(scores) {
    const keys = Object.keys(scores || {});
    if (!keys.length) return "—";
    return keys.map(function (k) {
      const s = scores[k] || {};
      return esc(FIG_TITLES[k] || k) + ": " + num(Number(s.correct) || 0) + "/" + num(Number(s.total) || 0);
    }).join("، ");
  }

  function renderTeacher(data) {
    const of = function (list, total) { return num(Array.isArray(list) ? list.length : 0) + " من " + num(total); };
    const students = data.students.slice().sort(function (a, b) { return Number(b.isOnline) - Number(a.isOnline); });
    $("#tp-students").innerHTML = '<p class="stats"><span>المتصلون الآن: <strong>' + num(data.activeStudents.length) +
      "</strong></span><span>كل الطلاب: <strong>" + num(students.length) + "</strong></span></p>" + (students.length ? table(
        ["الطالب", "الشعبة", "آخر نشاط", "الدروس", "المؤشرات", "الاختيار من متعدد", "اختبار التأشيرات"],
        students.map(function (s) {
          const mcq = s.reviewScores && s.reviewScores.mcq;
          return "<tr>" + td("الطالب", '<i class="dot' + (s.isOnline ? " is-on" : "") + '"></i>' + esc(s.fullName)) + td("الشعبة", esc(s.section)) +
            td("آخر نشاط", s.isOnline ? "متصل الآن" : esc(formatDate(s.lastSeen || s.progressUpdatedAt))) +
            td("الدروس", of(s.completedLessons, DATA.lessons.length)) + td("المؤشرات", of(s.indicatorsChecked, DATA.performanceIndicators.length)) +
            td("الاختيار من متعدد", mcq && mcq.answered ? num(Number(mcq.correct) || 0) + " من " + num(Number(mcq.total) || 0) : "—") +
            td("اختبار التأشيرات", quizSummary(s.labelQuizScores)) + "</tr>";
        })) : '<p class="muted">لم يدخل أي طالب بعد.</p>');
    $("#tp-logs").innerHTML = data.securityLogs.length ? table(["الحدث", "الطالب", "الشعبة", "التفاصيل", "الوقت"],
      data.securityLogs.map(function (l) {
        return "<tr>" + td("الحدث", esc(EVENT_NAMES[l.eventType] || l.eventType)) + td("الطالب", esc(l.fullName || "—")) + td("الشعبة", esc(l.section || "—")) +
          td("التفاصيل", esc(l.details || "—")) + td("الوقت", esc(formatDate(l.createdAt))) + "</tr>";
      })) : '<p class="muted">لا توجد أحداث مسجلة.</p>';
    const form = $("#settings-form");
    // لا نستبدل ما تكتبه المدرّسة الآن
    if (!form.contains(document.activeElement)) fillSettings(data.settings);
  }

  function fillSettings(s) {
    const f = $("#settings-form").elements;
    f.activePin.value = s.activePin;
    f.schoolName.value = s.schoolName;
    f.teacherName.value = s.teacherName;
    f.newAdminPin.value = "";
  }

  async function onSettings(event) {
    event.preventDefault();
    const f = event.target.elements;
    const button = $('button[type="submit"]', event.target);
    const payload = { activePin: f.activePin.value, schoolName: f.schoolName.value, teacherName: f.teacherName.value };
    if (f.newAdminPin.value.trim()) payload.newAdminPin = f.newAdminPin.value;
    button.disabled = true;
    const res = await API.updateClassSettings(payload);
    button.disabled = false;
    if (!res.ok) return teacherFailed(res, $("#settings-message"));
    showMessage($("#settings-message"), res.messageAr, true);
    fillSettings(res.data);
    state.settings = { schoolName: res.data.schoolName, teacherName: res.data.teacherName };
    applyBranding();
  }

  // ==================== الأحداث ====================

  const actions = {
    speak: function (el) { speak(el); },
    theme: function () {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      setTheme(next);
      writeLocal(THEME_KEY, next);
    },
    skip: function (el, event) { event.preventDefault(); $("#main").focus(); },
    "drawer-open": function () { document.body.classList.add("drawer-open"); $("#sidebar .icon-btn").focus(); },
    "drawer-close": function () { document.body.classList.remove("drawer-open"); },
    pane: function (el) { openPane(el.dataset.pane); },
    simple: function (el) {
      const open = el.getAttribute("aria-expanded") !== "true";
      el.setAttribute("aria-expanded", String(open));
      document.getElementById(el.getAttribute("aria-controls")).classList.toggle("is-open", open);
    },
    complete: function (el) {
      const id = el.dataset.lesson;
      const list = state.progress.completedLessons;
      state.progress.completedLessons = isDone(id) ? list.filter(function (x) { return x !== id; }) : list.concat(id);
      markDirty("completedLessons");
      el.outerHTML = completeButton(id);
      $('[data-action="complete"]').focus({ preventScroll: true });
      renderSidebar();
    },
    hotspot: function (el) { selectHotspot(Number(el.dataset.hotspot)); },
    "inspector-tab": function (el) {
      state.inspectorTab = el.dataset.tab;
      renderInspector();
      $("#it-" + state.inspectorTab).focus({ preventScroll: true });
    },
    "zoom-in": function () { zoomBy(1.4); },
    "zoom-out": function () { zoomBy(1 / 1.4); },
    "zoom-reset": function () { state.zoom = { k: 1, x: 0, y: 0 }; applyZoom(); },
    labels: function () { state.labelsHidden = !state.labelsHidden; applyLabels(); },
    reveal: function (el) {
      const id = el.dataset.q;
      state.revealed[id] = !state.revealed[id];
      refreshQuestion(id, '[data-action="reveal"]');
    },
    self: function (el) {
      const r = review();
      r.self = Object.assign({}, r.self);
      r.self[el.dataset.q] = el.dataset.value === "1";
      saveReview(r);
      refreshQuestion(el.dataset.q, '[data-action="self"][data-value="' + el.dataset.value + '"]');
    },
    answer: function (el) {
      const r = review();
      if (r.answers[el.dataset.q] !== undefined) return;
      r.answers = Object.assign({}, r.answers);
      r.answers[el.dataset.q] = Number(el.dataset.i);
      saveReview(r);
      refreshQuestion(el.dataset.q);
    },
    "retry-mcq": function () {
      const r = review();
      r.answers = {};
      saveReview(r);
      DATA.reviewPage14.mcq.items.forEach(function (q) { refreshQuestion(q.id); });
      $('[data-slide="review-mcq"]').scrollIntoView();
    },
    "copy-report": copyReport,
    "search-open": openSearch,
    hit: function (el) { $("#search-dialog").close(); go(el.dataset.hash); },
    "dialog-close": function (el) { el.closest("dialog").close(); },
    "teacher-open": openTeacher,
    "teacher-tab": function (el) { teacherTab(el.dataset.tab); el.focus(); },
    "teacher-refresh": refreshTeacher,
    "teacher-present": function () { $("#teacher-dialog").close(); if (!state.presenting) setPresenting(true); },
    present: function () { setPresenting(!state.presenting); },
    "slide-prev": function () { moveSlide(-1); },
    "slide-next": function () { moveSlide(1); },
    fullscreen: toggleFullscreen,
    pen: function () { setPen(!ink.active); },
    "pen-color": function (el) { ink.color = el.dataset.color; ink.eraser = false; updatePenTools(); },
    "pen-eraser": function () { ink.eraser = !ink.eraser; updatePenTools(); },
    "pen-undo": function () { inkPage().pop(); drawInk(); },
    "pen-clear": function () { inkPage().length = 0; drawInk(); },
    logout: function () { teacherVerified = false; logout(); },
    "kicked-login": function () { applyBranding(); showGate(""); }
  };

  function bindEvents() {
    document.addEventListener("click", function (event) {
      const target = event.target.closest("[data-action], [data-hotspot]");
      if (!target) return;
      const inDiagram = target.closest(".diagram-view");
      if (inDiagram && gesture.moved) return; // كان سحباً لا ضغطة
      if (target.dataset.action) actions[target.dataset.action](target, event);
      else selectHotspot(Number(target.dataset.hotspot));
    });

    document.addEventListener("change", function (event) {
      const el = event.target;
      if (el.dataset.indicator !== undefined) {
        const i = Number(el.dataset.indicator);
        const list = state.progress.indicatorsChecked.filter(function (x) { return x !== i; });
        state.progress.indicatorsChecked = el.checked ? list.concat(i).sort(function (a, b) { return a - b; }) : list;
        markDirty("indicatorsChecked");
        renderSidebar();
      } else if (el.dataset.skill !== undefined) {
        const r = review();
        r.skills = Object.assign({}, r.skills);
        r.skills[el.dataset.skill] = el.checked;
        saveReview(r);
        refreshReport();
      }
    });

    $("#login-form").addEventListener("submit", onLogin);
    $("#teacher-pin-form").addEventListener("submit", onTeacherPin);
    $("#settings-form").addEventListener("submit", onSettings);
    $("#search-input").addEventListener("input", runSearch);
    $$("dialog").forEach(function (d) {
      d.addEventListener("click", function (event) { if (event.target === d) d.close(); });
    });

    document.addEventListener("keydown", function (event) {
      const typing = /^(INPUT|TEXTAREA)$/.test(event.target.tagName) && event.target.type !== "checkbox";
      const tab = event.target.closest && event.target.closest('[role="tab"]');
      if (tab && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        const tabs = $$('[role="tab"]', tab.parentElement);
        const step = event.key === "ArrowLeft" ? 1 : -1;
        tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length].click();
        event.preventDefault();
        return;
      }
      if (event.key === "Escape" && document.body.classList.contains("drawer-open")) actions["drawer-close"]();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
        return;
      }
      if (!state.presenting || typing || $("dialog[open]")) return;
      // الاتجاه من اليمين إلى اليسار: السهم الأيسر يتقدم
      if (event.key === "ArrowLeft" || event.key === "PageDown") { event.preventDefault(); moveSlide(1); }
      else if (event.key === "ArrowRight" || event.key === "PageUp") { event.preventDefault(); moveSlide(-1); }
      else if (event.key === "Escape") setPresenting(false);
    });

    ["pointerdown", "pointermove", "pointerup", "pointercancel"].forEach(function (type) {
      document.addEventListener(type, onDiagramPointer);
      $("#ink").addEventListener(type, onInk);
    });

    // حماية المحتوى: ردع بسيط، ولا يمنع تصوير الشاشة
    ["contextmenu", "copy", "cut", "dragstart"].forEach(function (type) {
      document.addEventListener(type, function (event) {
        const node = event.target.nodeType === 1 ? event.target : event.target.parentElement;
        if (node && node.closest(".protected") && !node.closest("input, textarea, .report-text")) event.preventDefault();
      });
    });

    window.addEventListener("hashchange", readRoute);
    window.addEventListener("resize", function () { applyZoom(); if (state.presenting) resizeInk(); });
    window.addEventListener("scroll", function () { if (state.presenting) drawInk(); }, { passive: true });
    window.addEventListener("online", heartbeat);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) flushSave();
      else heartbeat();
    });
  }

  // ==================== البداية ====================

  window.BioApp = {
    registerDiagram: function (figId, source) {
      diagrams[figId] = source;
      if (!$("#app").hidden && state.route.view === "lesson" && DATA.lessons[state.route.lesson].diagramRef === figId) mountDiagram();
    },
    selectHotspot: selectHotspot
  };

  async function boot() {
    let theme = readLocal(THEME_KEY);
    if (theme !== "dark" && theme !== "light") theme = "light";
    setTheme(theme);
    applyBranding();
    bindEvents();
    const res = await API.init();
    state.settings = { schoolName: res.data.schoolName, teacherName: res.data.teacherName };
    applyBranding();
    if (res.data.student) await startStudent(res.data.student);
    else if (!state.teacher && !state.student) showGate(res.ok ? "" : res.messageAr);
  }

  boot();
})();
