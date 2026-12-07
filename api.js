/* كرم ستور — طبقة الاتصال المشتركة بين تطبيق رغد وصفحة المدير
 * كل طلب بيروح لـ doPost بملف Staff.gs. إذا ما في نت، الطلب بيفشل والتطبيق بيكمّل من المحفوظ عالجهاز. */
(function () {
  window.ls = function (k, v) {
    try {
      if (v === undefined) { var x = localStorage.getItem(k); return x ? JSON.parse(x) : null; }
      if (v === null) { localStorage.removeItem(k); return null; }
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { return null; }
  };
  window.call = function (fn, args) {
    if (window.MOCK_API) return window.MOCK_API(fn, args || []);
    var url = (window.KARAM || {}).API;
    if (!url || /PASTE/.test(url)) return Promise.reject(new Error('رابط النظام مو محطوط بملف config.js'));
    var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 30000) : 0;
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args || [] }),
      redirect: 'follow', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(timer); if (!j.ok) throw new Error(j.error || 'خطأ'); return j.result; })
      .catch(function (e) { clearTimeout(timer); if (e && e.name === 'AbortError') throw new Error('النت بطيء — جرّبي كمان شوي'); throw e; });
  };
  window.fmt = function (x) { return Math.round(Number(x) || 0).toLocaleString('en-US'); };
  window.uid = function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10); };
  // تثبيت التطبيق: يشتغل بدون نت بعد أول فتحة
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
})();
