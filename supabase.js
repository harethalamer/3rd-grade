/*
 * supabase.js
 * الاتصال بقاعدة البيانات لموقع الفصل الأول: الجهاز العصبي
 *
 * يُحمّل بعد مكتبة @supabase/supabase-js@2 في index.html.
 * إذا تُرك SUPABASE_URL أو SUPABASE_ANON_KEY فارغاً يعمل الموقع في الوضع التجريبي
 * المحلي (localStorage) بلا أخطاء.
 *
 * كل دالة غير متزامنة ترجع: { ok, data, messageAr, code }
 */

const CONFIG = {
  SCHOOL_NAME: "ثانوية جعفر الطيار للمتفوقين",
  TEACHER_NAME: "الست زينب خالد حسين",

  // الرمزان التاليان للوضع التجريبي فقط. في الوضع المباشر يتحقق الخادم من الرموز.
  // هذا الملف يراه كل زائر، فلا تكتب هنا رمز المدرّسة الحقيقي.
  DEFAULT_CLASS_PIN: "BIO-409",
  DEFAULT_TEACHER_PIN: "ZAINAB-2027",

  // من Supabase: عنوان المشروع والمفتاح العام (anon أو publishable).
  // لا تضع هنا مفتاح service_role أو secret أبداً.
  SUPABASE_URL: "https://xnovkglkycpyolpvhoji.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_TXIgbuO7CZlP7t4O3aszRw_4e2siUbs",

  SCHOOL_LOGO_URL: ""
};

window.CONFIG = CONFIG;

window.SupabaseService = (function () {
  "use strict";

  const PREFIX = "bio3ch1_";
  const KEYS = {
    device: PREFIX + "device_token",
    student: PREFIX + "student",
    pending: PREFIX + "pending_progress",
    demo: PREFIX + "demo_db"
  };
  const REQUEST_TIMEOUT_MS = 12000;
  const ONLINE_WINDOW_MS = 2 * 60 * 1000;
  const MAX_DEMO_LOGS = 100;

  const MESSAGES = {
    ok: "تم بنجاح.",
    wrong_class_pin: "رمز الصف غير صحيح.",
    wrong_teacher_pin: "رمز المدرّسة غير صحيح.",
    rate_limited: "محاولات خاطئة كثيرة. انتظر عشر دقائق ثم حاول مرة أخرى.",
    invalid_input: "اكتب اسمك الكامل والشعبة بصورة صحيحة.",
    not_approved: "اسمك غير موجود في قائمة الطلاب. راجع الست زينب.",
    wrong_student_code: "رمز الطالب غير صحيح.",
    student_code_required: "اكتب رمز الطالب الخاص بك.",
    replaced: "تم تسجيل الدخول بحسابك من جهاز آخر.",
    no_session: "انتهت جلستك. سجّل الدخول مرة أخرى.",
    teacher_required: "أدخل رمز المدرّسة أولاً.",
    invalid_settings: "تحقق من القيم: رمز الصف 4 أحرف على الأقل، ورمز المدرّسة 8 على الأقل، والأسماء غير فارغة.",
    too_large: "بيانات التقدم أكبر من الحد المسموح.",
    network: "تعذر الاتصال بالإنترنت. حاول مرة أخرى.",
    saved_offline: "لا يوجد اتصال. حُفظ تقدمك على هذا الجهاز وسيُرسل عند عودة الاتصال.",
    server: "حدث خطأ في الخادم. حاول مرة أخرى.",
    secret_key: "المفتاح الموضوع في SUPABASE_ANON_KEY سري ولا يجوز استعماله في الموقع. استعمل المفتاح العام."
  };

  let client = null;
  let detected = false;
  let secretKeyFound = false;
  let teacherPin = null; // في الذاكرة فقط، ويُطلب من جديد عند تحديث الصفحة
  const memoryStore = {}; // بديل إذا منع المتصفح localStorage

  // ---------- النتائج ----------

  function result(code, data, extra) {
    const ok = code === "ok";
    return Object.assign(
      { ok: ok, data: data === undefined ? null : data, messageAr: MESSAGES[code] || MESSAGES.server, code: code },
      extra || {}
    );
  }

  // ---------- التخزين المحلي ----------

  function readStore(key) {
    let raw = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch (e) {
      raw = null;
    }
    if (raw === null && key in memoryStore) raw = memoryStore[key];
    if (raw === null) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function writeStore(key, value) {
    const raw = JSON.stringify(value);
    try {
      window.localStorage.setItem(key, raw);
      delete memoryStore[key];
    } catch (e) {
      memoryStore[key] = raw;
    }
  }

  function removeStore(key) {
    delete memoryStore[key];
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      /* التخزين غير متاح */
    }
  }

  function createToken() {
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  function getDeviceToken() {
    let token = readStore(KEYS.device);
    if (typeof token !== "string" || token.length < 16) {
      token = createToken();
      writeStore(KEYS.device, token);
    }
    return token;
  }

  // ---------- توحيد النص (مطابق لدالة private.normalize_text في SQL) ----------

  function normalizeText(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u2066-\u2069\uFEFF]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function cleanSpaces(value) {
    return String(value === null || value === undefined ? "" : value).replace(/\s+/g, " ").trim();
  }

  // ---------- تحديد الوضع ----------

  function isSecretKey(key) {
    if (key.indexOf("sb_secret_") === 0) return true;
    try {
      const part = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(window.atob(part)).role === "service_role";
    } catch (e) {
      return false;
    }
  }

  function detectMode() {
    detected = true;
    client = null;
    secretKeyFound = false;
    const url = cleanSpaces(CONFIG.SUPABASE_URL);
    const key = cleanSpaces(CONFIG.SUPABASE_ANON_KEY);
    if (!/^https?:\/\/\S+$/i.test(url) || !key) return;
    if (isSecretKey(key)) {
      secretKeyFound = true;
      return;
    }
    if (!window.supabase || typeof window.supabase.createClient !== "function") return;
    try {
      client = window.supabase.createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
    } catch (e) {
      client = null;
    }
  }

  function isLiveMode() {
    if (!detected) detectMode();
    return client !== null;
  }

  // يستدعي دالة في الخادم ويرجع { ok, code, data } دائماً
  async function rpc(name, params) {
    let timer;
    try {
      const timeout = new Promise(function (resolve) {
        timer = setTimeout(function () { resolve({ timedOut: true }); }, REQUEST_TIMEOUT_MS);
      });
      const res = await Promise.race([client.rpc(name, params || {}), timeout]);
      if (res.timedOut) return { ok: false, code: "network" };
      if (res.error) return { ok: false, code: res.status ? "server" : "network" };
      return res.data && res.data.code ? res.data : { ok: false, code: "server" };
    } catch (e) {
      return { ok: false, code: "network" };
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- قاعدة الوضع التجريبي ----------

  function readDemo() {
    const db = readStore(KEYS.demo) || {};
    return {
      settings: Object.assign(
        {
          schoolName: CONFIG.SCHOOL_NAME,
          teacherName: CONFIG.TEACHER_NAME,
          activePin: CONFIG.DEFAULT_CLASS_PIN,
          adminPin: CONFIG.DEFAULT_TEACHER_PIN,
          updatedAt: null
        },
        db.settings
      ),
      sessions: db.sessions || {},
      progress: db.progress || {},
      logs: db.logs || []
    };
  }

  function writeDemo(db) {
    writeStore(KEYS.demo, db);
  }

  function addDemoLog(db, eventType, student, details) {
    const last = db.logs[0];
    db.logs.unshift({
      id: last ? last.id + 1 : 1,
      eventType: eventType,
      studentKey: student ? student.studentKey || null : null,
      fullName: student ? student.fullName || null : null,
      section: student ? student.section || null : null,
      details: details,
      createdAt: new Date().toISOString()
    });
    db.logs = db.logs.slice(0, MAX_DEMO_LOGS);
  }

  function demoCheckClassPin(db, pin, student) {
    if (normalizeText(pin) === normalizeText(db.settings.activePin)) return "ok";
    addDemoLog(db, "wrong_class_pin", student, "محاولة دخول برمز صف خاطئ");
    writeDemo(db);
    return "wrong_class_pin";
  }

  function demoCheckTeacherPin(db, pin) {
    if (normalizeText(pin) === normalizeText(db.settings.adminPin)) return "ok";
    addDemoLog(db, "wrong_teacher_pin", null, "محاولة دخول إلى لوحة المدرّسة برمز خاطئ");
    writeDemo(db);
    return "wrong_teacher_pin";
  }

  function demoSessionState(db, student) {
    const session = db.sessions[student.studentKey];
    if (!session) return "no_session";
    if (session.deviceToken === getDeviceToken()) {
      session.lastSeen = new Date().toISOString();
      writeDemo(db);
      return "active";
    }
    addDemoLog(db, "session_kicked", student, "أُخرج الجهاز السابق بعد الدخول من جهاز آخر");
    writeDemo(db);
    return "replaced";
  }

  function publicSettings(settings) {
    return {
      activePin: settings.activePin,
      schoolName: settings.schoolName,
      teacherName: settings.teacherName,
      updatedAt: settings.updatedAt
    };
  }

  // ---------- الطالب الحالي ----------

  function getCurrentStudent() {
    const student = readStore(KEYS.student);
    // جلسة الوضع التجريبي لا تصلح للوضع المباشر، والعكس
    return student && student.live === isLiveMode() ? student : null;
  }

  // نتيجة موحدة عندما لا تكون الجلسة فعالة
  function sessionFailure(code) {
    if (code === "replaced" || code === "no_session") removeStore(KEYS.student);
    return result(code, null, { kicked: code === "replaced" });
  }

  function emptyProgress() {
    return { completedLessons: [], indicatorsChecked: [], labelQuizScores: {}, reviewScores: {}, updatedAt: null };
  }

  function pickProgress(payload) {
    const picked = {};
    ["completedLessons", "indicatorsChecked", "labelQuizScores", "reviewScores"].forEach(function (field) {
      if (payload && payload[field] !== undefined && payload[field] !== null) picked[field] = payload[field];
    });
    return picked;
  }

  function readPending(student) {
    const pending = readStore(KEYS.pending);
    return pending && pending.studentKey === student.studentKey ? pending.progress : null;
  }

  // ---------- الدوال العامة ----------

  // 1) تهيئة الخدمة وجلب اسم المدرسة والمدرّسة
  async function init() {
    detectMode();
    getDeviceToken();
    if (!isLiveMode()) {
      const settings = readDemo().settings;
      const data = {
        live: false,
        schoolName: settings.schoolName,
        teacherName: settings.teacherName,
        student: getCurrentStudent()
      };
      return secretKeyFound ? result("secret_key", data) : result("ok", data);
    }
    const res = await rpc("app_public_settings");
    const remote = res.ok && res.data ? res.data : {};
    return result(res.code, {
      live: true,
      schoolName: remote.schoolName || CONFIG.SCHOOL_NAME,
      teacherName: remote.teacherName || CONFIG.TEACHER_NAME,
      student: getCurrentStudent()
    });
  }

  // 2) التحقق من رمز الصف
  async function verifyClassPin(pin) {
    if (!isLiveMode()) return result(demoCheckClassPin(readDemo(), pin, null));
    const res = await rpc("app_verify_class_pin", { p_pin: String(pin || "") });
    return result(res.code);
  }

  // 3) دخول الطالب وقفل الحساب على هذا الجهاز
  async function loginStudent(input) {
    const form = input || {};
    const fullName = cleanSpaces(form.fullName);
    const section = cleanSpaces(form.section);
    const studentCode = cleanSpaces(form.studentCode);
    if (fullName.length < 3 || fullName.length > 80 || !section || section.length > 30 || studentCode.length > 40) {
      return result("invalid_input");
    }

    let data;
    if (isLiveMode()) {
      const res = await rpc("app_login_student", {
        p_full_name: fullName,
        p_section: section,
        p_pin: String(form.pin || ""),
        p_student_code: studentCode,
        p_device_token: getDeviceToken()
      });
      if (!res.ok) return result(res.code);
      data = res.data;
    } else {
      const db = readDemo();
      const code = normalizeText(studentCode);
      const student = {
        studentKey: code ? "code:" + code : "name:" + normalizeText(fullName) + "|" + normalizeText(section),
        fullName: fullName,
        section: section
      };
      const check = demoCheckClassPin(db, form.pin, { fullName: fullName, section: section });
      if (check !== "ok") return result(check);

      const old = db.sessions[student.studentKey];
      const token = getDeviceToken();
      const replaced = Boolean(old && old.deviceToken !== token);
      if (replaced) addDemoLog(db, "duplicate_device", student, "دخول من جهاز جديد");
      db.sessions[student.studentKey] = {
        fullName: fullName,
        section: section,
        deviceToken: token,
        lastSeen: new Date().toISOString()
      };
      writeDemo(db);
      data = Object.assign({ replacedOtherDevice: replaced }, student);
    }

    writeStore(KEYS.student, {
      studentKey: data.studentKey,
      fullName: data.fullName,
      section: data.section,
      live: isLiveMode()
    });
    return result("ok", data, { messageAr: "أهلاً " + data.fullName + "، تم تسجيل الدخول." });
  }

  // 4) هل ما زال هذا الجهاز هو الجهاز الفعال؟
  //    kicked: true عند الدخول من جهاز آخر فقط. انقطاع الإنترنت (code: "network") لا يُخرج الطالب.
  async function checkSessionHeartbeat() {
    const student = getCurrentStudent();
    if (!student) return sessionFailure("no_session");
    const code = isLiveMode()
      ? (await rpc("app_heartbeat", { p_student_key: student.studentKey, p_device_token: getDeviceToken() })).code
      : demoSessionState(readDemo(), student);
    return code === "active" ? result("ok", student, { kicked: false }) : sessionFailure(code);
  }

  // 5) حفظ التقدم. الحقول غير المرسلة تبقى كما هي.
  //    { completedLessons, indicatorsChecked, labelQuizScores, reviewScores }
  async function saveProgress(progressPayload) {
    const student = getCurrentStudent();
    if (!student) return sessionFailure("no_session");
    const progress = pickProgress(progressPayload);

    if (!isLiveMode()) {
      const db = readDemo();
      const state = demoSessionState(db, student);
      if (state !== "active") return sessionFailure(state);
      const saved = Object.assign(emptyProgress(), db.progress[student.studentKey], progress, {
        fullName: student.fullName,
        section: student.section,
        updatedAt: new Date().toISOString()
      });
      db.progress[student.studentKey] = saved;
      writeDemo(db);
      return result("ok", null, { messageAr: "تم حفظ تقدمك." });
    }

    // يُحفظ محلياً أولاً حتى لا يضيع إذا انقطع الاتصال
    const merged = Object.assign({}, readPending(student), progress);
    const pendingId = createToken();
    writeStore(KEYS.pending, { id: pendingId, studentKey: student.studentKey, progress: merged });

    const res = await rpc("app_save_progress", {
      p_student_key: student.studentKey,
      p_device_token: getDeviceToken(),
      p_completed_lessons: merged.completedLessons === undefined ? null : merged.completedLessons,
      p_indicators_checked: merged.indicatorsChecked === undefined ? null : merged.indicatorsChecked,
      p_label_quiz_scores: merged.labelQuizScores === undefined ? null : merged.labelQuizScores,
      p_review_scores: merged.reviewScores === undefined ? null : merged.reviewScores
    });

    if (res.code === "network" || res.code === "server") {
      return result("saved_offline", null, { kicked: false, savedOnDevice: true });
    }
    // لا يُمسح إلا إذا لم يبدأ حفظ أحدث في هذه الأثناء
    const latest = readStore(KEYS.pending);
    if (latest && latest.id === pendingId) removeStore(KEYS.pending);
    if (!res.ok) return sessionFailure(res.code);
    return result("ok", null, { messageAr: "تم حفظ تقدمك." });
  }

  async function loadProgress() {
    const student = getCurrentStudent();
    if (!student) return sessionFailure("no_session");

    if (!isLiveMode()) {
      const db = readDemo();
      const state = demoSessionState(db, student);
      if (state !== "active") return sessionFailure(state);
      const saved = db.progress[student.studentKey] || {};
      return result("ok", Object.assign(emptyProgress(), pickProgress(saved), { updatedAt: saved.updatedAt || null }));
    }

    // إرسال ما حُفظ أثناء انقطاع الاتصال أولاً
    if (readPending(student)) {
      const flushed = await saveProgress({});
      if (!flushed.ok && !flushed.savedOnDevice) return flushed;
    }
    const res = await rpc("app_load_progress", {
      p_student_key: student.studentKey,
      p_device_token: getDeviceToken()
    });
    if (res.ok) return result("ok", Object.assign(emptyProgress(), res.data));
    if (res.code === "network" || res.code === "server") {
      return result(res.code, Object.assign(emptyProgress(), readPending(student)), { kicked: false });
    }
    return sessionFailure(res.code);
  }

  // 6) المدرّسة: التحقق من الرمز وتعديل الإعدادات
  async function verifyTeacherPin(adminPin) {
    const pin = String(adminPin || "");
    const code = isLiveMode()
      ? (await rpc("app_teacher_verify", { p_admin_pin: pin })).code
      : demoCheckTeacherPin(readDemo(), pin);
    teacherPin = code === "ok" ? pin : null;
    return result(code);
  }

  // newAdminPin اختياري: لتغيير رمز المدرّسة من لوحة التحكم
  async function updateClassSettings(input) {
    if (teacherPin === null) return result("teacher_required");
    const changes = {};
    ["activePin", "schoolName", "teacherName", "newAdminPin"].forEach(function (field) {
      const value = input ? input[field] : undefined;
      if (value !== undefined && value !== null) changes[field] = cleanSpaces(value);
    });
    const limits = { activePin: [4, 40], newAdminPin: [8, 60], schoolName: [1, 120], teacherName: [1, 120] };
    const valid = Object.keys(changes).every(function (field) {
      return changes[field].length >= limits[field][0] && changes[field].length <= limits[field][1];
    });
    if (!valid) return result("invalid_settings");

    let data;
    if (isLiveMode()) {
      const res = await rpc("app_teacher_update_settings", {
        p_admin_pin: teacherPin,
        p_active_pin: changes.activePin || null,
        p_school_name: changes.schoolName || null,
        p_teacher_name: changes.teacherName || null,
        p_new_admin_pin: changes.newAdminPin || null
      });
      if (!res.ok) return result(res.code);
      data = res.data;
    } else {
      const db = readDemo();
      const check = demoCheckTeacherPin(db, teacherPin);
      if (check !== "ok") return result(check);
      const adminPin = changes.newAdminPin || db.settings.adminPin;
      delete changes.newAdminPin;
      Object.assign(db.settings, changes, { adminPin: adminPin, updatedAt: new Date().toISOString() });
      writeDemo(db);
      data = publicSettings(db.settings);
    }
    if (input && input.newAdminPin) teacherPin = cleanSpaces(input.newAdminPin);
    return result("ok", data, { messageAr: "تم حفظ الإعدادات." });
  }

  // 7) بيانات لوحة المدرّسة: { settings, students[], activeStudents[], securityLogs[] }
  async function fetchTeacherDashboardData() {
    if (teacherPin === null) return result("teacher_required");
    let data;
    if (isLiveMode()) {
      const res = await rpc("app_teacher_dashboard", { p_admin_pin: teacherPin });
      if (!res.ok) return result(res.code);
      data = res.data;
    } else {
      const db = readDemo();
      const check = demoCheckTeacherPin(db, teacherPin);
      if (check !== "ok") return result(check);
      const keys = Array.from(new Set(Object.keys(db.progress).concat(Object.keys(db.sessions))));
      data = {
        settings: publicSettings(db.settings),
        students: keys.map(function (key) {
          const p = db.progress[key] || {};
          const s = db.sessions[key] || {};
          return Object.assign(emptyProgress(), pickProgress(p), {
            updatedAt: undefined,
            studentKey: key,
            fullName: p.fullName || s.fullName,
            section: p.section || s.section,
            isOnline: Boolean(s.lastSeen) && Date.now() - Date.parse(s.lastSeen) < ONLINE_WINDOW_MS,
            lastSeen: s.lastSeen || null,
            progressUpdatedAt: p.updatedAt || null
          });
        }),
        securityLogs: db.logs
      };
      data.students.forEach(function (s) { delete s.updatedAt; });
    }
    data.activeStudents = data.students.filter(function (s) { return s.isOnline; });
    return result("ok", data);
  }

  // 8) الخروج: يمسح جلسة الطالب ورمز المدرّسة من هذا المتصفح، ولا يمسح التقدم
  async function logout() {
    teacherPin = null;
    const student = getCurrentStudent();
    removeStore(KEYS.student);
    if (student) {
      if (isLiveMode()) {
        await rpc("app_logout", { p_student_key: student.studentKey, p_device_token: getDeviceToken() });
      } else {
        const db = readDemo();
        const session = db.sessions[student.studentKey];
        if (session && session.deviceToken === getDeviceToken()) {
          delete db.sessions[student.studentKey];
          writeDemo(db);
        }
      }
    }
    return result("ok", null, { messageAr: "تم تسجيل الخروج." });
  }

  return {
    init: init,
    isLiveMode: isLiveMode,
    getCurrentStudent: getCurrentStudent,
    verifyClassPin: verifyClassPin,
    loginStudent: loginStudent,
    checkSessionHeartbeat: checkSessionHeartbeat,
    saveProgress: saveProgress,
    loadProgress: loadProgress,
    verifyTeacherPin: verifyTeacherPin,
    updateClassSettings: updateClassSettings,
    fetchTeacherDashboardData: fetchTeacherDashboardData,
    logout: logout
  };
})();
