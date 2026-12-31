/*
 * sw.js | يفتح الموقع بسرعة ويعمل عند ضعف الإنترنت أو انقطاعه
 *
 * - ملفات الموقع: تُعرض من الذاكرة فوراً، وتُحدَّث في الخلفية للفتحة التالية.
 * - عرض السبورة: لا يُحمَّل مع الموقع لأنه كبير، ويُحفظ عند أول فتح ثم يعمل دون إنترنت.
 * - طلبات Supabase: لا يلمسها هذا الملف أبداً، فتذهب إلى الخادم مباشرة.
 * - عند رفع نسخة جديدة من الموقع: ارفع الرقم في CACHE (مثلاً v4)، فتُحذف النسخة القديمة.
 */
"use strict";

const PREFIX = "bio-ch1-";
const CACHE = PREFIX + "v3";
const FONTS = PREFIX + "fonts-v1";

// "./" هو index.html
const CORE = [
  "./",
  "style.css",
  "vendor/supabase-js.js",
  "supabase.js",
  "data.js",
  "app.js",
  "diagrams/fig1-1.js",
  "diagrams/fig1-2.js",
  "diagrams/fig1-3.js",
  "diagrams/autonomic.js",
  "diagrams/fig1-4.js",
  "diagrams/fig1-5.js",
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
const CORE_URLS = CORE.map(function (path) { return new URL(path, self.registration.scope).href; });
const HOME = CORE_URLS[0];
const LESSON = new URL("smartboard-lesson.html", self.registration.scope).href;
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(CORE_URLS.map(function (url) { return new Request(url, { cache: "reload" }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.filter(function (name) {
        return name.indexOf(PREFIX) === 0 && name !== CACHE && name !== FONTS;
      }).map(function (name) { return caches.delete(name); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// من الذاكرة أولاً، مع تحديث في الخلفية
function fromCore(event, url) {
  const fresh = caches.open(CACHE).then(function (cache) {
    return fetch(url, { cache: "no-cache" }).then(function (res) {
      if (!res.ok || res.redirected) return res;
      return cache.put(url, res.clone()).then(function () { return res; });
    });
  });
  event.waitUntil(fresh.catch(function () { /* لا إنترنت: تبقى النسخة المحفوظة */ }));
  return caches.match(url, { cacheName: CACHE }).then(function (saved) { return saved || fresh; });
}

// قد يحوّل الخادم الرابط إلى نسخة بلا ‎.html، والمتصفح يرفض رداً محوَّلاً لفتح صفحة، فنعيد بناءه
function fromLesson(event) {
  const fresh = fetch(LESSON, { cache: "no-cache" }).then(function (res) {
    if (!res.ok) return res;
    const page = res.redirected ? new Response(res.body, { status: 200, headers: res.headers }) : res;
    const copy = page.clone();
    return caches.open(CACHE).then(function (cache) { return cache.put(LESSON, copy); })
      .catch(function () { /* تعذر الحفظ: يُعرض دون حفظ */ })
      .then(function () { return page; });
  });
  event.waitUntil(fresh.catch(function () { /* لا إنترنت: تبقى النسخة المحفوظة */ }));
  return caches.match(LESSON, { cacheName: CACHE }).then(function (saved) { return saved || fresh; });
}

// الخطوط لا تتغير، فتُحفظ بعد أول تحميل
function fromFonts(url) {
  return caches.open(FONTS).then(function (cache) {
    return cache.match(url).then(function (saved) {
      return saved || fetch(url, { mode: "cors", credentials: "omit" }).then(function (res) {
        return res.ok ? cache.put(url, res.clone()).then(function () { return res; }) : res;
      });
    });
  });
}

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.hostname === "supabase.co" || url.hostname.endsWith(".supabase.co")) return;
  if (FONT_HOSTS.indexOf(url.hostname) >= 0) return event.respondWith(fromFonts(url.href));
  if (url.origin !== self.location.origin) return;

  const clean = url.origin + url.pathname;
  if (clean === HOME || clean === HOME + "index.html") event.respondWith(fromCore(event, HOME));
  else if (clean === LESSON || clean + ".html" === LESSON) event.respondWith(fromLesson(event));
  else if (CORE_URLS.indexOf(clean) >= 0) event.respondWith(fromCore(event, clean));
});
