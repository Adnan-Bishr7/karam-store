/* كرم ستور — بيخلّي التطبيق يفتح بدون نت.
 * بيحفظ ملفات الواجهة عالجهاز أول مرة. أي تحديث جديد: غيّر رقم النسخة تحت. */
var VERSION = 'karam-v6';
var FILES = ['./', 'index.html', 'admin.html', 'api.js', 'config.js', 'icons/mark.png', 'icons/logo.jpg', 'icons/icon-192.png', 'icons/icon-512.png',
  'owner.html', 'dash.html', 'manifest-dash.webmanifest', 'manifest-sale.webmanifest', 'manifest-admin.webmanifest', 'manifest-owner.webmanifest',
  'sounds/pre.mp3', 'sounds/welcome.mp3', 'sounds/task.mp3', 'sounds/goal.mp3', 'sounds/out.mp3', 'sounds/alarm.mp3', 'sounds/sale.mp3'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* ملفات الواجهة: من النت إذا موجود (لتوصل التحديثات)، وإلا من المحفوظ.
 * طلبات النظام (script.google.com) ما بتنحفظ أبداً. */
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res.status === 200) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copy); }); }
      return res;
    }).catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match(/admin\.html$/.test(u.pathname) ? 'admin.html' : /owner\.html$/.test(u.pathname) ? 'owner.html' : /dash\.html$/.test(u.pathname) ? 'dash.html' : 'index.html'); }); })   // كل صفحة بترجع لحالها، مش لتطبيق رغد
  );
});
