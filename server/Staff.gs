/**
 * كرم ستور — الموظفة، المهام، تيليغرام، وواجهة التطبيق المستقل
 * ------------------------------------------------------------
 * هذا الملف ما بيلمس الحسابات أبداً. بيقرأ ويكتب بس بهالأوراق:
 *   «الدوام» (موجودة من قبل، انضافلها 3 أعمدة للإضافي)
 *   «المهام» و«رواتب الموظفة» (جداد)
 * والمبيعات والعمليات بيمرّرها لنفس الدوال القديمة (api_submitSales / api_submitOps) بدون تغيير.
 *
 * التطبيق المستقل (GitHub) بيحكي مع هالملف عن طريق doPost.
 */

var STAFF = {
  TASKS: 'المهام',
  PAY: 'رواتب الموظفة',
  WEEK_DAYS: [6, 0, 1, 2, 3, 4],              // السبت ← الخميس (الجمعة عطلة)
  DAY_NAMES: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  KEEP_WEEKS: 2                                // كم أسبوع مثبّت بتضل أيامه التفصيلية بورقة الدوام
};

/* ============================================================
 *  1) الموجّه: كل طلبات التطبيق بتجي من هون
 * ============================================================ */
var API_ROUTES = {
  // شاشة البيع (رمز البيع)
  api_login: function (a) { return api_login(a[0], a[1]); },
  api_items: function (a) { return api_items(a[0]); },
  api_customers: function (a) { return api_customers(a[0]); },
  api_submitSales: function (a) { return api_submitSales(a[0], a[1]); },
  api_submitOps: function (a) { return api_submitOps(a[0], a[1]); },
  api_profile: function (a) { return staffProfile_(a[0]); },
  api_attToday: function (a) { return staffAttToday_(a[0]); },
  api_clockSync: function (a) { return staffClockSync_(a[0], a[1]); },
  api_overtime: function (a) { return staffOvertime_(a[0], a[1]); },
  api_tasks: function (a) { return staffTasks_(a[0]); },
  api_taskDone: function (a) { return staffTaskDone_(a[0], a[1]); },
  api_drawer: function (a) { return staffDrawer_(a[0]); },
  api_myWeek: function (a) { checkPin_(a[0], 'sale'); var w = weekCalc_(weekStartOf_(todayDay_())); return { worked: w.counted, required: w.required }; },
  // صفحة المدير (رمز لوحة التحكم)
  adm_overview: function (a) { return admOverview_(a[0]); },
  adm_addTask: function (a) { return admAddTask_(a[0], a[1], a[2]); },
  adm_delTask: function (a) { return admDelTask_(a[0], a[1]); },
  adm_otDecide: function (a) { return admOtDecide_(a[0], a[1], a[2]); },
  adm_closeWeek: function (a) { return admCloseWeek_(a[0], a[1]); },
  adm_saveSettings: function (a) { return admSaveSettings_(a[0], a[1]); },
  adm_setToken: function (a) { return admSetToken_(a[0], a[1]); },
  adm_tgTest: function (a) { return admTgTest_(a[0]); },
  adm_setShopLocation: function (a) { return api_setShopLocation(a[0], a[1], a[2]); },
  adm_setAtt: function (a) { return admSetAtt_(a[0], a[1], a[2], a[3]); },
  adm_tgReset: function (a) { return admTgReset_(a[0], a[1]); },
  api_tgStatus: function (a) { return staffTgStatus_(a[0]); },
  api_tgTest: function (a) { return staffTgTest_(a[0]); },
  api_checkDone: function (a) { return staffCheckDone_(a[0], a[1]); },
  dash_data: function (a) { return dashData_(a[0]); },
  // شاشة البيع للمدير (نفس التطبيق برابط ?m=owner): نفس دوال البيع، بس بتتعلّم «شاشة المدير»
  adm_items: function (a) { return api_items(asSale_(a[0])); },
  adm_customers: function (a) { return api_customers(asSale_(a[0])); },
  adm_drawer: function (a) { checkPin_(a[0], 'owner'); return drawerExpected_(); },
  adm_submitSales: function (a) { return ownerSales_(a[0], a[1]); },
  adm_submitOps: function (a) { return ownerOps_(a[0], a[1]); }
};

/* ============================================================
 *  1-ب) بيع المدير: بيمرق على نفس دوال البيع القديمة بدون أي تغيير عليها،
 *  وبعدين بيغيّر علامة المصدر من «شاشة البيع» لـ«شاشة المدير» مشان اللون بالجدول.
 * ============================================================ */
function asSale_(pin) { checkPin_(pin, 'owner'); return salePin_(); }
function ownerSales_(pin, lines) {
  var res = api_submitSales(asSale_(pin), lines), want = {};
  (lines || []).forEach(function (l) { if (l && l.id) want[String(l.id)] = 1; });
  var sh = sh_(SH.SALES), last = sh.getLastRow(); if (last < 2) return res;
  var from = Math.max(2, last - 400), ids = sh.getRange(from, 14, last - from + 1, 1).getValues();
  ids.forEach(function (r, i) { if (want[String(r[0])]) sh.getRange(from + i, 15).setValue('شاشة المدير'); });
  return res;
}
function ownerOps_(pin, ops) {
  var res = api_submitOps(asSale_(pin), ops);
  (ops || []).forEach(function (o) {
    var tag = String(o.id || '').replace(/[^0-9a-z]/gi, '').toLowerCase().slice(0, 8); if (tag.length < 8) return;
    [[SH.PEOPLE, 'شاشة البيع #' + tag, 'شاشة المدير #' + tag], [SH.CASH, 'الموظفة #' + tag, 'المدير #' + tag]].forEach(function (x) {
      sh_(x[0]).createTextFinder(x[1]).matchEntireCell(false).replaceAllWith(x[2]);
    });
  });
  return res;
}
/** ألوان بورقة المبيعات: أول 3 خانات بتتلوّن حسب مين دخّل البيعة (رغد = وردي، المدير = أزرق). باقي ألوان الأيام بتضل متل ما هي. */
function ensureSaleColors_() {
  var sh = sh_(SH.SALES); if (!sh) return;
  var rg = sh.getRange(2, 1, sh.getMaxRows() - 1, 3);
  var others = sh.getConditionalFormatRules().filter(function (r) { var b = r.getBooleanCondition(); return !(b && /شاشة البيع|شاشة المدير/.test(String(b.getCriteriaValues()[0]))); });
  var mine = [
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$O2="شاشة البيع"').setBackground('#f9d3e6').setRanges([rg]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$O2="شاشة المدير"').setBackground('#cfe8f1').setRanges([rg]).build()];
  sh.setConditionalFormatRules(mine.concat(others));
}
/** روابط التطبيق الجديد بورقة الإعدادات، تحت روابط النظام القديمة (P4 لـ R7) */
var APP_BASE = 'https://adnan-bishr7.github.io/karam-store/';
function writeAppLinks_() {
  var sh = sh_(SH.SET), L = [['التطبيق الجديد', '', ''], ['تطبيق رغد', '', APP_BASE + 'index.html'], ['شاشة البيع (المدير)', '', APP_BASE + 'owner.html'], ['صفحة الإدارة', '', APP_BASE + 'admin.html']];
  sh.getRange('P5:R8').setValues(L);
  for (var i = 1; i < 4; i++) sh.getRange(5 + i, 17).setFormula('=HYPERLINK("' + L[i][2] + '";"فتح ' + L[i][0] + '")');
  sh.getRange('P5').setFontWeight('bold');
}
/** شغّلها مرة وحدة من المحرّر بعد ما تضيف هالملف: بتجهّز الأوراق والألوان والروابط والمشغّل، وبتطلب الأذونات */
function setupStaff() {
  ensureStaffSettings_(); attSheet2_(); taskSheet_(); paySheet_(); ensureSaleColors_(); writeAppLinks_(); installStaffTrigger_();
  setSetting_('رفض التسجيل من خارج المحل', 'نعم');
  UrlFetchApp.fetch('https://api.telegram.org', { muteHttpExceptions: true });   // مشان يطلب إذن الاتصال بالنت
  DriveApp.getRootFolder();                                                       // ومشان يطلب إذن النسخ الاحتياطية
  return 'تمام ✓';
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents || '{}');
    var fn = API_ROUTES[req.fn];
    if (!fn) throw new Error('طلب غير معروف');
    out = { ok: true, result: fn(req.args || []) };
  } catch (err) {
    out = { ok: false, error: err && err.message ? err.message : String(err) };
    if (/الرمز/.test(out.error)) badPin_(); else logErr_('api', err);
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** رمز غلط: تأخير ثانيتين (بيبطّئ أي حدا عم يجرّب أرقام)، وإذا تكرر 10 مرات بالساعة بيوصلك تنبيه */
function badPin_() {
  Utilities.sleep(2000);
  var c = CacheService.getScriptCache(), n = Number(c.get('BADPIN') || 0) + 1;
  c.put('BADPIN', String(n), 3600);
  if (n === 10) tgBoss_('⚠ في حدا جرّب رمز غلط 10 مرات بآخر ساعة على تطبيق كرم ستور. إذا مو إنت أو رغد، غيّر الرموز من ورقة الإعدادات.');
}

/* ============================================================
 *  2) الإعدادات الخاصة بالموظفة
 * ============================================================ */
function staffSettings_() {
  ensureStaffSettings_();
  var S = readSettings_(), map = {};
  rowsAt_(SH.SET, 1, 2).forEach(function (r) { if (s_(r.v[0])) map[s_(r.v[0])] = r.v[1]; });
  S.staffName = s_(map['اسم الموظفة']) || 'رغد';
  S.goal = n_(map['هدف المبيعات اليومي']) || 1000000;
  S.salary = n_(map['راتب الموظفة الأسبوعي $']) || 25;
  if (!(S.shiftHours > 0 && S.shiftHours < 16)) S.shiftHours = 8;   // حماية: إذا الخلية انقلبت لتاريخ/وقت
  return S;
}
function ensureStaffSettings_() {
  if (prop_('STAFF_SET_OK', '') === '3') return;
  var sh = sh_(SH.SET), rows = rowsAt_(SH.SET, 1, 2), last = 1, have = {};
  rows.forEach(function (r) { if (s_(r.v[0])) { have[s_(r.v[0])] = 1; if (r.row > last) last = r.row; } });
  [['اسم الموظفة', 'رغد'], ['هدف المبيعات اليومي', 1000000], ['راتب الموظفة الأسبوعي $', 25]]
    .forEach(function (x) { if (!have[x[0]]) { last++; sh.getRange(last, 1, 1, 2).setValues([x]); } });
  setProp_('STAFF_SET_OK', '3');
}
function setSetting_(key, val) {
  ensureStaffSettings_();
  var done = false;
  rowsAt_(SH.SET, 1, 2).forEach(function (r) { if (!done && s_(r.v[0]) === key) { sh_(SH.SET).getRange(r.row, 2).setValue(val); done = true; } });
  if (!done) { var sh = sh_(SH.SET), last = 1; rowsAt_(SH.SET, 1, 1).forEach(function (r) { if (s_(r.v[0])) last = r.row; }); sh.getRange(last + 1, 1, 1, 2).setValues([[key, val]]); }
}

function staffProfile_(pin) {
  checkPin_(pin, 'sale');
  var S = staffSettings_();
  return { name: S.staffName, goal: S.goal, workStart: S.workStart, clockFrom: S.clockFrom, shiftHours: S.shiftHours,
    shop: { lat: S.shopLat || 0, lng: S.shopLng || 0, radius: S.radius, strict: S.geoStrict },
    workDays: STAFF.WEEK_DAYS, tg: prop_('TG_STAFF', '') ? '' : tgLink_('s') };
}

/* ============================================================
 *  3) الدوام
 *  ورقة «الدوام»: التاريخ | الدخول | الخروج | ساعات العمل | ساعات إضافية | مسافة الدخول | مسافة الخروج | ملاحظة
 *                 | طلب إضافي حتى | الإضافي المعتمد (دقيقة) | حالة الإضافي
 * ============================================================ */
function attSheet2_() {
  var sh = attSheet_();
  if (s_(sh.getRange(1, 9).getValue()) !== 'طلب إضافي حتى') {
    sh.getRange(1, 9, 1, 3).setValues([['طلب إضافي حتى', 'الإضافي المعتمد (دقيقة)', 'حالة الإضافي']])
      .setFontWeight('bold').setBackground(CLR.outHead).setFontColor('#ffffff');
  }
  return sh;
}
function attAll_() {
  var sh = attSheet2_(), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 11).getDisplayValues().map(function (v, i) { return { row: i + 2, v: v }; })
    .filter(function (r) { return r.v[0]; });
}
function attFind_(day) { return attAll_().filter(function (r) { return r.v[0] === day; })[0] || null; }
function hmOf_(m) { m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
function endOf_(inHm, S) { return Math.max(mins_(inHm), mins_(S.workStart)) + S.shiftHours * 60; }

function staffAttToday_(pin) {
  checkPin_(pin, 'sale');
  var S = staffSettings_(), r = attFind_(todayDay_());
  if (!r || !r.v[1]) return { in: '', out: r ? r.v[2] : '', end: '', outFrom: '' };
  var end = endOf_(r.v[1], S);
  return { in: r.v[1], out: r.v[2], end: hmOf_(end), outFrom: hmOf_(end - 120), otUntil: r.v[8] };
}

/** events: [{id, kind:'in'|'out', ts, pos:{lat,lng,acc}|null}] — بتنبعت فوراً أو بعد ما يرجع النت */
function staffClockSync_(pin, events) {
  checkPin_(pin, 'sale');
  var S = staffSettings_(), accepted = [];
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = attSheet2_(), seen = JSON.parse(prop_('CLOCK_IDS', '[]'));
    (events || []).sort(function (a, b) { return Number(a.ts) - Number(b.ts); }).forEach(function (ev) {
      var id = s_(ev.id); if (!id) return; accepted.push(id);
      if (seen.indexOf(id) >= 0) return; seen.push(id);
      var when = new Date(Number(ev.ts) || Date.now()), day = Utilities.formatDate(when, TZ, 'yyyy-MM-dd'), hm = Utilities.formatDate(when, TZ, 'HH:mm');
      var notes = [], dist = '', pos = ev.pos;
      var lag = Math.round((Date.now() - when.getTime()) / 60000);
      if (lag > 10) notes.push('سُجّل بدون نت، وصل بعد ' + lag + ' دقيقة');
      if (pos && pos.lat && pos.lng && S.shopLat && S.shopLng) {
        dist = distM_(S.shopLat, S.shopLng, Number(pos.lat), Number(pos.lng));
        if (dist > S.radius + (pos.acc && pos.acc < 500 ? pos.acc : 0)) notes.push('⚠ خارج المحل (' + dist + ' م)');
      } else notes.push('بدون موقع');
      var r = attFind_(day);
      if (ev.kind === 'out' && (!r || !r.v[1])) {                    // دوام بلّش مبارح وخلص بعد نص الليل
        var y = attFind_(addDays_(day, -1)); if (y && y.v[1] && !y.v[2]) r = y;
      }
      if (ev.kind === 'in') {
        if (r && r.v[1]) return;
        if (mins_(hm) > mins_(S.workStart) + 5) notes.push('تأخير ' + (mins_(hm) - mins_(S.workStart)) + ' دقيقة');
        var row = [day, hm, '', '', '', dist, '', notes.join(' — '), '', '', ''];
        if (r) sh.getRange(r.row, 1, 1, 11).setNumberFormat('@').setValues([row]);
        else sh.getRange(Math.max(2, sh.getLastRow() + 1), 1, 1, 11).setNumberFormat('@').setValues([row]);
        tgBoss_('🟢 ' + S.staffName + ' سجّلت دخول الساعة ' + hm + (notes.length ? '\n' + notes.join('\n') : ''));
        return;
      }
      // خروج
      if (!r || !r.v[1]) {
        var row2 = [day, '', hm, '', '', '', dist, ['خروج بدون دخول'].concat(notes).join(' — '), '', '', ''];
        if (r) sh.getRange(r.row, 1, 1, 11).setNumberFormat('@').setValues([row2]);
        else sh.getRange(Math.max(2, sh.getLastRow() + 1), 1, 1, 11).setNumberFormat('@').setValues([row2]);
        return;
      }
      if (r.v[2]) return;
      var start = Math.max(mins_(r.v[1]), mins_(S.workStart)), end = endOf_(r.v[1], S), outM = mins_(hm);
      if (outM < mins_(r.v[1])) outM += 1440;                       // بعد نص الليل
      var total = Math.max(0, outM - start), extra = Math.max(0, outM - end);
      var otState = extra > 5 ? 'بانتظار الموافقة' : '';
      var nt = [r.v[7], notes.join(' — ')].filter(String).join(' — ');
      sh.getRange(r.row, 3, 1, 9).setNumberFormat('@').setValues([[hm, (total / 60).toFixed(2), (extra / 60).toFixed(2), r.v[5], dist, nt, r.v[8], '', otState]]);
      tgBoss_('🔴 ' + S.staffName + ' سجّلت خروج الساعة ' + hm + ' — ' + hmOf_(total).replace(/^0/, '') + ' ساعة' +
        (extra > 5 ? '\n⏳ في ' + extra + ' دقيقة إضافي بانتظار موافقتك' : ''));
    });
    setProp_('CLOCK_IDS', JSON.stringify(seen.slice(-200)));
  } finally { lock.releaseLock(); }
  return { accepted: accepted };
}

function staffOvertime_(pin, untilHm) {
  checkPin_(pin, 'sale');
  var r = attFind_(todayDay_()); if (!r) return false;
  attSheet2_().getRange(r.row, 9).setNumberFormat('@').setValue(s_(untilHm));
  var S = staffSettings_();
  tgBoss_('⏰ ' + S.staffName + ' اختارت دوام إضافي لحتى ' + untilHm);
  return true;
}

/* ============================================================
 *  4) حساب الأسبوع والراتب
 *  الأسبوع: السبت ← الخميس، 6 أيام × ساعات الدوام.
 *  اللي بينحسب = ساعات الدوام العادي + الإضافي المعتمد بس. الفرق عن المطلوب بينخصم أو بيندفع بسعر الساعة.
 * ============================================================ */
function weekStartOf_(day) {
  var d = new Date(day + 'T12:00:00'), back = (d.getDay() + 1) % 7;   // السبت = 0
  d.setDate(d.getDate() - back); return Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
}
/** يوم الأسبوع بتوقيت دمشق (الأحد = 0) — منطقة المشروع ممكن تكون غير */
function dowTZ_() { return Number(Utilities.formatDate(new Date(), TZ, 'u')) % 7; }
function addDays_(day, n) { var d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function dayMinutes_(r, S, isToday) {
  // يرجّع {base, extra, approved, state, note}
  if (!r || !r.v[1]) return { base: 0, extra: 0, approved: 0, state: r ? 'خروج بدون دخول' : 'غياب', note: r ? r.v[7] : '' };
  var start = Math.max(mins_(r.v[1]), mins_(S.workStart)), end = endOf_(r.v[1], S);
  if (!r.v[2]) {
    if (isToday) {
      var now = mins_(Utilities.formatDate(new Date(), TZ, 'HH:mm'));
      return { base: Math.max(0, Math.min(now, end) - start), extra: 0, approved: 0, state: 'بالدوام', note: r.v[7], live: true };
    }
    return { base: Math.max(0, end - start), extra: 0, approved: 0, state: 'ما سجّلت خروج (انحسب لنهاية الدوام)', note: r.v[7] };
  }
  var outM = mins_(r.v[2]); if (outM < mins_(r.v[1])) outM += 1440;
  var base = Math.max(0, Math.min(outM, end) - start), extra = Math.max(0, outM - end);
  var appr = r.v[10] === 'معتمد' ? (n_(r.v[9]) || extra) : 0;
  return { base: base, extra: extra, approved: appr, state: r.v[10] || 'مكتمل', note: r.v[7] };
}
function weekCalc_(sat) {
  var S = staffSettings_(), all = attAll_(), today = todayDay_(), days = [], counted = 0, base = 0, approved = 0, pendingOt = 0;
  for (var i = 0; i < 6; i++) {
    var day = addDays_(sat, i), r = all.filter(function (x) { return x.v[0] === day; })[0] || null;
    var m = day > today ? { base: 0, extra: 0, approved: 0, state: 'جاي', note: '' } : dayMinutes_(r, S, day === today);
    days.push({ day: day, name: STAFF.DAY_NAMES[new Date(day + 'T12:00:00').getDay()], in: r ? r.v[1] : '', out: r ? r.v[2] : '',
      base: m.base, extra: m.extra, approved: m.approved, state: m.state, note: m.note, future: day > today, today: day === today });
    base += m.base; approved += m.approved; if (m.state === 'بانتظار الموافقة') pendingOt += m.extra;
  }
  counted = base + approved;
  var required = 6 * S.shiftHours * 60, rate = S.salary / (required / 60), diff = counted - required;
  var pay = Math.round((S.salary + (diff / 60) * rate) * 100) / 100;
  return { sat: sat, thu: addDays_(sat, 5), days: days, base: base, approved: approved, counted: counted, required: required,
    diff: diff, rate: Math.round(rate * 1000) / 1000, salary: S.salary, pay: Math.max(0, pay), pendingOt: pendingOt };
}
function paySheet_() {
  var ss = ss_(), sh = ss.getSheetByName(STAFF.PAY);
  if (!sh) {
    sh = ss.insertSheet(STAFF.PAY);
    sh.getRange(1, 1, 1, 12).setValues([['من (السبت)', 'إلى (الخميس)', 'تفاصيل الأيام', 'الساعات المحسوبة', 'المطلوب', 'الفرق (ساعة)',
      'إضافي معتمد (ساعة)', 'الراتب الأساسي $', 'الصافي $', 'أيام التأخير', 'تاريخ التثبيت', 'ملاحظة']])
      .setFontWeight('bold').setBackground('#882b64').setFontColor('#ffffff');
    sh.setFrozenRows(1); sh.setRightToLeft(true); sh.setColumnWidth(3, 420); sh.setTabColor('#882b64');
  }
  return sh;
}
function payRows_() {
  var sh = paySheet_(), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 12).getDisplayValues().filter(function (v) { return v[0]; });
}
function closeWeek_(sat, by) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (payRows_().some(function (v) { return v[0] === sat; })) return { already: true };
    var w = weekCalc_(sat), late = 0;
    var det = w.days.map(function (d) {
      if (/تأخير/.test(d.note)) late++;
      return d.name + ' ' + (d.in ? d.in + '→' + (d.out || '؟') + ' = ' + hmOf_(d.base + d.approved) : d.state);
    }).join(' | ');
    paySheet_().appendRow([sat, w.thu, det, (w.counted / 60).toFixed(2), (w.required / 60).toFixed(0), (w.diff / 60).toFixed(2),
      (w.approved / 60).toFixed(2), w.salary, w.pay.toFixed(2), late, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), by || '']);
    trimAttendance_();
    return { pay: w.pay, counted: w.counted, required: w.required };
  } finally { lock.releaseLock(); }
}
/** بيشيل أيام الأسابيع المثبّتة القديمة من ورقة الدوام (تفاصيلها محفوظة بورقة الرواتب) */
function trimAttendance_() {
  var closed = payRows_().map(function (v) { return v[0]; }).sort();
  if (closed.length <= STAFF.KEEP_WEEKS) return;
  var cutoff = addDays_(closed[closed.length - STAFF.KEEP_WEEKS], 0), sh = attSheet2_();
  attAll_().filter(function (r) { return r.v[0] < cutoff; }).map(function (r) { return r.row; }).sort(function (a, b) { return b - a; })
    .forEach(function (row) { sh.deleteRow(row); });
}

/* ============================================================
 *  5) المهام — ورقة «المهام»: المعرّف | المهمة | التكرار | التاريخ | آخر إنجاز
 * ============================================================ */
function taskSheet_() {
  var ss = ss_(), sh = ss.getSheetByName(STAFF.TASKS);
  if (!sh) {
    sh = ss.insertSheet(STAFF.TASKS);
    sh.getRange(1, 1, 1, 5).setValues([['المعرّف', 'المهمة', 'التكرار', 'التاريخ', 'آخر إنجاز']])
      .setFontWeight('bold').setBackground('#882b64').setFontColor('#ffffff');
    sh.setFrozenRows(1); sh.setRightToLeft(true); sh.setColumnWidth(2, 320); sh.setTabColor('#882b64');
  }
  return sh;
}
function taskRows_() {
  var sh = taskSheet_(), last = sh.getLastRow(); if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 5).getDisplayValues().map(function (v, i) { return { row: i + 2, v: v }; }).filter(function (r) { return r.v[0]; });
}
function tasksToday_() {
  var today = todayDay_();
  return taskRows_().filter(function (r) {
    if (r.v[2] === 'كل يوم') return true;
    return r.v[3] <= today && (!r.v[4] || r.v[4].slice(0, 10) === today);   // مهمة مرة وحدة: بتضل لحتى تنعمل
  }).map(function (r) {
    return { id: r.v[0], name: r.v[1], repeat: r.v[2], done: r.v[4].slice(0, 10) === today, doneAt: r.v[4].slice(11) };
  });
}
function staffTasks_(pin) { checkPin_(pin, 'sale'); return tasksToday_(); }
function staffTaskDone_(pin, id) {
  checkPin_(pin, 'sale');
  var r = taskRows_().filter(function (x) { return x.v[0] === s_(id); })[0];
  if (r) {
    var at = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
    taskSheet_().getRange(r.row, 5).setNumberFormat('@').setValue(at);
    tgBoss_('✅ ' + staffSettings_().staffName + ' خلّصت: ' + r.v[1]);
  }
  return tasksToday_();
}
function admAddTask_(pin, name, repeat) {
  checkPin_(pin, 'admin');
  name = s_(name); if (!name) throw new Error('اكتب اسم المهمة');
  var id = Utilities.getUuid().slice(0, 8);
  taskSheet_().appendRow([id, name, repeat === 'كل يوم' ? 'كل يوم' : 'مرة وحدة', todayDay_(), '']);
  return tasksToday_();
}
function admDelTask_(pin, id) {
  checkPin_(pin, 'admin');
  var r = taskRows_().filter(function (x) { return x.v[0] === s_(id); })[0];
  if (r) taskSheet_().deleteRow(r.row);
  return tasksToday_();
}

/* ============================================================
 *  6) الدرج المتوقع (قراءة بس من الحساب الموجود)
 * ============================================================ */
function drawerExpected_() {
  var c = CacheService.getScriptCache(), hit = c.get('DRAWER_EXP');
  if (hit !== null) return JSON.parse(hit);
  // أسرع: نفس الرقم اللي مكتوب بالرئيسية بعد آخر حساب (الخلية M5)، إذا انحسب اليوم
  var v = null;
  try {
    var vals = sh_(SH.MAIN).getRange('A2:M5').getValues(), up = s_(vals[0][0]).match(/[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}/), amt = vals[3][12];
    if (up && up[0].slice(0, 10) === todayDay_() && typeof amt === 'number') v = { expected: amt, at: up[0].slice(11) };
  } catch (e) { }
  if (!v) { var R = recalc_(false), t = R.summary && R.summary.drawerToday; v = { expected: t ? Number(t.expected) || 0 : 0, at: Utilities.formatDate(new Date(), TZ, 'HH:mm') }; }
  c.put('DRAWER_EXP', JSON.stringify(v), 90);
  return v;
}
function staffDrawer_(pin) { checkPin_(pin, 'sale'); return drawerExpected_(); }

/* ============================================================
 *  7) صفحة المدير
 * ============================================================ */
function admOverview_(pin) {
  checkPin_(pin, 'admin');
  try { if (prop_('TG_TOKEN', '') && (!prop_('TG_BOSS', '') || !prop_('TG_STAFF', ''))) tgPoll_(); } catch (e) { }
  var S = staffSettings_(), today = todayDay_(), r = attFind_(today), sat = weekStartOf_(today);
  var pend = attAll_().filter(function (x) { return x.v[10] === 'بانتظار الموافقة'; }).map(function (x) {
    return { day: x.v[0], in: x.v[1], out: x.v[2], minutes: Math.round(n_(x.v[4]) * 60), until: x.v[8] };
  });
  var todayAtt = r && r.v[1] ? { in: r.v[1], out: r.v[2], end: hmOf_(endOf_(r.v[1], S)), otUntil: r.v[8], note: r.v[7] } : { in: '', out: '' };
  var lastSat = addDays_(sat, -7), closed = payRows_();
  var url = webUrl_().replace(/\/dev$/, '/exec');
  return {
    now: Utilities.formatDate(new Date(), TZ, 'HH:mm'), today: today,
    staff: { name: S.staffName, goal: S.goal, salary: S.salary, workStart: S.workStart, shiftHours: S.shiftHours },
    att: todayAtt, drawer: drawerExpected_(), tasks: tasksToday_(), week: weekCalc_(sat), pendingOt: pend,
    lastWeekOpen: !closed.some(function (v) { return v[0] === lastSat; }) ? lastSat : '',
    weeks: closed.slice(-16).map(function (v) { return { sat: v[0], thu: v[1], hours: n_(v[3]), required: n_(v[4]), diff: n_(v[5]), ot: n_(v[6]), pay: n_(v[8]), late: n_(v[9]) }; }),
    tg: { token: !!prop_('TG_TOKEN', ''), staff: !!prop_('TG_STAFF', ''), boss: !!prop_('TG_BOSS', ''), staffLink: tgLink_('s'), bossLink: tgLink_('b') },
    links: { sheet: ss_().getUrl(), oldSale: url, oldDash: url + '?p=dash' }
  };
}
function admOtDecide_(pin, day, approve) {
  checkPin_(pin, 'admin');
  var r = attFind_(s_(day)); if (!r) throw new Error('ما لقيت هاليوم');
  attSheet2_().getRange(r.row, 10, 1, 2).setNumberFormat('@').setValues([[approve ? String(Math.round(n_(r.v[4]) * 60)) : '0', approve ? 'معتمد' : 'مرفوض']]);
  return admOverview_(pin);
}
function admCloseWeek_(pin, sat) {
  checkPin_(pin, 'admin');
  if (s_(sat) >= weekStartOf_(todayDay_()) && dowTZ_() !== 4 && dowTZ_() !== 5) throw new Error('الأسبوع لسا ما خلص — التثبيت بيصير الخميس بعد الدوام أو الجمعة.');
  closeWeek_(s_(sat), 'المدير');
  return admOverview_(pin);
}
function admSaveSettings_(pin, o) {
  checkPin_(pin, 'admin');
  if (o.name) setSetting_('اسم الموظفة', s_(o.name));
  if (n_(o.goal) > 0) setSetting_('هدف المبيعات اليومي', n_(o.goal));
  if (n_(o.salary) > 0) setSetting_('راتب الموظفة الأسبوعي $', n_(o.salary));
  return admOverview_(pin);
}

/* ============================================================
 *  8) تيليغرام
 *  التوكن بينحفظ بخصائص المشروع (مش بالجدول) مشان ما يشوفه حدا.
 *  رغد والمدير بيربطوا حالهم بالضغط على رابط فيه رمز سري (start=s… أو b…).
 * ============================================================ */
function admSetToken_(pin, token) {
  checkPin_(pin, 'admin');
  token = s_(token);
  var res = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getMe', { muteHttpExceptions: true }).getContentText() || '{}');
  if (!res.ok) throw new Error('التوكن غلط — انسخه كامل من BotFather');
  setProp_('TG_TOKEN', token); setProp_('TG_BOT', res.result.username);
  setProp_('TG_CODE_S', Utilities.getUuid().slice(0, 10).replace(/-/g, '')); setProp_('TG_CODE_B', Utilities.getUuid().slice(0, 10).replace(/-/g, ''));
  installStaffTrigger_();
  return admOverview_(pin);
}
function tgLink_(who) {
  var bot = prop_('TG_BOT', ''), code = prop_(who === 's' ? 'TG_CODE_S' : 'TG_CODE_B', '');
  return bot && code ? 'https://t.me/' + bot + '?start=' + who + code : '';
}
function tgSend_(chat, text) {
  var tok = prop_('TG_TOKEN', ''); if (!tok || !chat) return false;
  try {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + tok + '/sendMessage', { method: 'post', muteHttpExceptions: true,
      payload: { chat_id: String(chat), text: text } });
    return true;
  } catch (e) { logErr_('tg', e); return false; }
}
function tgStaff_(t) { return tgSend_(prop_('TG_STAFF', ''), t); }
function tgBoss_(t) { return tgSend_(prop_('TG_BOSS', ''), t); }
function tgPoll_() {
  var tok = prop_('TG_TOKEN', ''); if (!tok) return;
  var off = n_(prop_('TG_OFFSET', '0'));
  var res = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + tok + '/getUpdates?timeout=0&offset=' + off, { muteHttpExceptions: true }).getContentText() || '{}');
  (res.result || []).forEach(function (u) {
    setProp_('TG_OFFSET', u.update_id + 1);
    var m = u.message; if (!m || !m.text) return;
    var t = m.text.trim(), S = staffSettings_();
    if (t === '/start s' + prop_('TG_CODE_S', '-')) { setProp_('TG_STAFF', m.chat.id); tgSend_(m.chat.id, 'أهلاً ' + S.staffName + ' 🌷\nمن هلأ بوصلك تذكير قبل الدوام بنص ساعة، وتنبيه نهاية الدوام ومطابقة الدرج.'); tgBoss_('🔗 ' + S.staffName + ' ربطت تيليغرام.'); }
    else if (t === '/start b' + prop_('TG_CODE_B', '-')) { setProp_('TG_BOSS', m.chat.id); tgSend_(m.chat.id, 'تم ربطك كمدير كرم ستور ✅\nبوصلك دخول وخروج ' + S.staffName + ' والإضافي والتنبيهات.'); }
  });
}
function admTgTest_(pin) {
  checkPin_(pin, 'admin');
  try { tgPoll_(); } catch (e) { }                 // يربط فوراً اللي ضغط Start من شوي
  return { staff: tgStaff_('🔔 تجربة من كرم ستور — إذا وصلتك هالرسالة، التنبيهات شغّالة.'), boss: tgBoss_('🔔 تجربة — التنبيهات شغّالة.') };
}
function installStaffTrigger_() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'tickStaff'; });
  if (!has) ScriptApp.newTrigger('tickStaff').timeBased().everyMinutes(5).create();
}

/** كل 5 دقايق: تذكير قبل الدوام، نهاية الدوام، مطابقة الدرج، وتثبيت الأسبوع يوم الجمعة */
function tickStaff() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    tgPoll_();
    var S = staffSettings_(), now = new Date(), day = todayDay_(), dow = dowTZ_(), nm = mins_(Utilities.formatDate(now, TZ, 'HH:mm'));
    if (prop_('TGF_LASTDAY', '') !== day) {                         // تنظيف علامات الأيام الماضية
      var P = PropertiesService.getScriptProperties(), all = P.getProperties();
      Object.keys(all).forEach(function (k) { if (k.indexOf('TGF_') === 0 && k.indexOf('TGF_' + day) !== 0 && k !== 'TGF_LASTDAY') P.deleteProperty(k); });
      setProp_('TGF_LASTDAY', day);
    }
    var flag = function (k) { var key = 'TGF_' + day + '_' + k; if (prop_(key, '')) return false; setProp_(key, '1'); return true; };
    var r = attFind_(day), ws = mins_(S.workStart);
    if (STAFF.WEEK_DAYS.indexOf(dow) >= 0) {
      if ((!r || !r.v[1]) && nm >= ws - 30 && nm < ws && flag('rem')) tgStaff_('صباح الخير ' + S.staffName + ' 🌷\nبعد نص ساعة بيبلش دوامك بكرم ستور. يعطيكِ العافية!');
      if ((!r || !r.v[1]) && nm >= ws + 15 && nm < ws + 60 && flag('nolate')) tgBoss_('⚠ ' + S.staffName + ' لسا ما سجّلت دخول (الساعة ' + hmOf_(nm) + ').');
    }
    if (r && r.v[1] && !r.v[2]) {
      var end = endOf_(r.v[1], S), ee = /^[0-9]{1,2}:[0-9]{2}$/.test(r.v[8]) ? Math.max(end, mins_(r.v[8])) : end, since = nm - mins_(r.v[1]);
      if (nm >= ee) {
        var n = n_(prop_('TGF_' + day + '_endn', '0'));
        if (n < 24) { tgStaff_('⏰ خلص دوامك يا ' + S.staffName + '.\nافتحي التطبيق: يا دوام إضافي يا تسجيل خروج.'); setProp_('TGF_' + day + '_endn', n + 1); }
        if (n === 3) tgBoss_('⚠ ' + S.staffName + ' خلص دوامها من 15 دقيقة وما سجّلت خروج.');
      }
      var due = Math.floor(since / 180);
      if (due >= 1 && flag('drawer' + due)) {
        var d = drawerExpected_();
        tgStaff_('💰 وقت مطابقة الدرج.\nالمتوقع: ' + Math.round(d.expected).toLocaleString('en-US') + ' ل.س\nإذا في زيادة، سجّلي البيعة اللي نسيتيها.');
      }
    }
    // تذكير بالمهام اللي لسا ما خلصت: كل ساعتين وقت الدوام
    if (r && r.v[1] && !r.v[2]) {
      var leftT = tasksToday_().filter(function (x) { return !x.done; }), slot = Math.floor((nm - mins_(r.v[1])) / 120);
      if (leftT.length && slot >= 1 && flag('task' + slot)) tgStaff_('✨ عندك ' + leftT.length + ' مهام لسا ما خلصت:\n' + leftT.map(function (x) { return '• ' + x.name; }).join('\n') + '\nلما تخلصي وحدة اضغطي «تم ✓» بالتطبيق.');
    }
    // مرة وحدة بعد هالتحديث: ورقة الروابط + فك روابط تيليغرام القديمة
    if (prop_('LINKS_V', '') !== '4') { try { writeLinksSheet(); setProp_('LINKS_V', '4'); } catch (e3) { logErr_('links', e3); } }
    try { tgSheetSync_(); } catch (e4) { logErr_('tgSheet', e4); }
    if (!prop_('FIX_ATT_1208', '')) {                                    // رغد طلعت 18:30 يوم 8/12 وما سجّلت خروج (بطلب المدير)
      var f8 = attFind_('2026-12-08'); if (f8 && f8.v[1]) setAttDay_('2026-12-08', f8.v[1], '18:30', 'المدير (طلب)');
      setProp_('FIX_ATT_1208', '1');
    }
    if (prop_('TG_RESET_V', '') !== '1') { tgReset_('all'); setProp_('TG_RESET_V', '1'); }
    // الجمعة الصبح: تثبيت الأسبوع اللي خلص وبعت الملخّص
    if (dow === 5 && nm >= 9 * 60 && flag('close')) {
      var sat = weekStartOf_(addDays_(day, -1)), res = closeWeek_(sat, 'تلقائي');
      if (!res.already) tgBoss_('📋 أسبوع ' + S.staffName + ' انثبّت:\nالساعات ' + (res.counted / 60).toFixed(1) + ' من ' + (res.required / 60) + '\nالصافي: ' + res.pay.toFixed(2) + ' $');
    }
    if (dow === 5 && nm >= 9 * 60 && flag('backup')) weeklyBackup_();
    if (flag('colors')) ensureSaleColors_();
    try { renderStaffSheet_(); } catch (e2) { logErr_('staffView', e2); }
  } catch (e) { logErr_('tickStaff', e); } finally { lock.releaseLock(); }
}

/* ============================================================
 *  9) نسخة احتياطية كل جمعة: نسخة كاملة من الجدول بمجلد «نسخ كرم ستور» على Drive
 *  بيضل آخر 8 نسخ، والأقدم بتروح عالسلة (بتنرجع منها 30 يوم).
 * ============================================================ */
function weeklyBackup_() {
  var it = DriveApp.getFoldersByName('نسخ كرم ستور'), folder = it.hasNext() ? it.next() : DriveApp.createFolder('نسخ كرم ستور');
  DriveApp.getFileById(ss_().getId()).makeCopy('كرم ستور — نسخة ' + todayDay_(), folder);
  var files = [], f = folder.getFiles();
  while (f.hasNext()) files.push(f.next());
  files.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  files.slice(8).forEach(function (x) { x.setTrashed(true); });
  tgBoss_('💾 انعملت نسخة احتياطية من الجدول (مجلد «نسخ كرم ستور» على Drive).');
}
function backupNow() { weeklyBackup_(); }

/* ============================================================
 *  10) ورقة «رغد»: الورقة الوحيدة الظاهرة للموظفة
 *  بتنكتب لحالها كل 5 دقايق (ومن صفحة الإدارة). أوراق البيانات («الدوام»، «المهام»، «رواتب الموظفة») مخبّاية.
 *  لا تكتب فيها بإيدك: أي تعديل بيمحيه التحديث الجاي.
 * ============================================================ */
var STAFF_VIEW = 'رغد';
function renderStaffSheet_() {
  var ss = ss_(), sh = ss.getSheetByName(STAFF_VIEW), S = staffSettings_();
  if (!sh) { sh = ss.insertSheet(STAFF_VIEW); sh.setRightToLeft(true); sh.setTabColor('#882b64'); }
  var w = weekCalc_(weekStartOf_(todayDay_())), tasks = tasksToday_(), pays = payRows_().slice(-12).reverse();
  var H = function (m) { m = Math.round(m || 0); var s = m < 0 ? '-' : ''; m = Math.abs(m); return s + Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); };
  sh.clear(); sh.getCharts().forEach(function (c) { sh.removeChart(c); });
  sh.setColumnWidths(1, 8, 110); sh.setColumnWidth(1, 130);
  var P = '#882b64', L = '#fbeaf3', G = '#f3f3f3';
  sh.getRange('A1:H1').merge().setValue(S.staffName + ' — الدوام والمهام والراتب').setFontSize(16).setFontWeight('bold').setFontColor('#fff').setBackground(P).setHorizontalAlignment('center');
  sh.getRange('A2:H2').merge().setValue('آخر تحديث ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm') + ' · هالورقة بتتحدّث لحالها. التعديل من صفحة الإدارة.').setFontColor('#6e5772').setHorizontalAlignment('center');
  // الأسبوع
  sh.getRange('A4:H4').merge().setValue('الأسبوع ' + w.sat + ' ← ' + w.thu + ' (القبض الخميس)').setFontWeight('bold').setBackground(L);
  var rows = [['', 'اليوم', 'التاريخ', 'دخول', 'خروج', 'محسوب', 'إضافي', 'الحالة']];
  w.days.forEach(function (d) { rows.push(['', d.name, d.day, d.in, d.out, d.future ? '' : H(d.base + d.approved), d.extra ? H(d.extra) : '', d.future ? 'جاي' : d.state]); });
  sh.getRange(5, 1, rows.length, 8).setValues(rows);
  sh.getRange('B5:H5').setFontWeight('bold').setBackground(G);
  var left = w.required - w.counted;
  var sum = [['المحسوب لهلأ', H(w.counted), 'المطلوب', H(w.required), 'الباقي', left > 0 ? H(left) : 'كمّلت ✓', 'سعر الساعة $', w.rate]];
  sh.getRange(12, 1, 1, 8).setValues(sum).setFontWeight('bold');
  sh.getRange('A12:H12').setBackground(L);
  if (w.pendingOt) sh.getRange('A13:H13').merge().setValue('⏳ في ' + H(w.pendingOt) + ' إضافي بانتظار موافقتك (من صفحة الإدارة)').setFontColor('#b26a00');
  // المهام
  sh.getRange('A15:H15').merge().setValue('مهام اليوم').setFontWeight('bold').setBackground(L);
  var tr = [['', 'المهمة', '', '', 'التكرار', 'الحالة', 'الوقت', '']];
  tasks.forEach(function (x) { tr.push(['', x.name, '', '', x.repeat, x.done ? '✓ خلصت' : 'لسا', x.doneAt || '', '']); });
  if (tasks.length === 0) tr.push(['', 'ما في مهام اليوم', '', '', '', '', '', '']);
  sh.getRange(16, 1, tr.length, 8).setValues(tr);
  sh.getRange('B16:H16').setFontWeight('bold').setBackground(G);
  // الرواتب
  var r0 = 17 + tr.length;
  sh.getRange(r0, 1, 1, 8).merge().setValue('الأسابيع المثبّتة (آخر 12)').setFontWeight('bold').setBackground(L);
  var pr = [['من', 'إلى', 'الساعات', 'المطلوب', 'الفرق', 'إضافي', 'تأخير (أيام)', 'الصافي $']];
  pays.forEach(function (v) { pr.push([v[0], v[1], n_(v[3]), n_(v[4]), n_(v[5]), n_(v[6]), n_(v[9]), n_(v[8])]); });
  if (!pays.length) pr.push(['أول أسبوع بينثبّت الجمعة الصبح', '', '', '', '', '', '', '']);
  sh.getRange(r0 + 1, 1, pr.length, 8).setValues(pr);
  sh.getRange(r0 + 1, 1, 1, 8).setFontWeight('bold').setBackground(G);
  if (pays.length > 1) {
    var cr = sh.newChart().asColumnChart().addRange(sh.getRange(r0 + 1, 1, pr.length, 1)).addRange(sh.getRange(r0 + 1, 3, pr.length, 2))
      .setOption('title', 'الساعات بكل أسبوع مقابل المطلوب').setOption('legend', { position: 'bottom' }).setOption('colors', ['#882b64', '#cfcfcf'])
      .setNumHeaders(1).setPosition(r0, 10, 0, 0).build();
    sh.insertChart(cr);
  }
  sh.getRange(1, 1, sh.getMaxRows(), 8).setFontFamily('Tahoma').setVerticalAlignment('middle');
  sh.setFrozenRows(2);
}
/** مرة وحدة: ورقة «رغد» + تخبئة أوراق البيانات + نقل مهام ChatGPT المفتوحة وحذف أوراقه */
function mergeStaffSheets() {
  var ss = ss_(), out = {};
  var old = ss.getSheetByName('مهام رغد');
  if (old && old.getLastRow() > 1) {
    var have = taskRows_().map(function (r) { return r.v[1]; }), n = 0;
    old.getRange(2, 1, old.getLastRow() - 1, 6).getValues().forEach(function (v) {
      if (v[2] === true && !v[3] && s_(v[0]) && have.indexOf(s_(v[0])) < 0) { taskSheet_().appendRow([Utilities.getUuid().slice(0, 8), s_(v[0]), 'مرة وحدة', todayDay_(), '']); n++; }
    });
    out.movedTasks = n;
  }
  ['دوام رغد', 'مهام رغد', 'أرشيف دوام رغد', 'أسبوعية دوام رغد'].forEach(function (nm) { var s = ss.getSheetByName(nm); if (s) { ss.deleteSheet(s); (out.deleted = out.deleted || []).push(nm); } });
  // عمود «إدارة دوام رغد» تبع ChatGPT بورقة الدوام (روابط لأوراقه اللي انحذفت)
  var a = attSheet2_(); if (s_(a.getRange(1, 12).getValue()) === 'إدارة دوام رغد') { a.getRange(1, 12, a.getMaxRows(), 1).clearContent(); out.clearedCol = 12; }
  renderStaffSheet_();
  [STAFF.TASKS, STAFF.PAY, 'الدوام'].forEach(function (nm) { var s = ss.getSheetByName(nm); if (s) s.hideSheet(); });
  ss.setActiveSheet(ss.getSheetByName(STAFF_VIEW));
  Logger.log(JSON.stringify(out)); return out;
}

/* ============================================================
 *  11) تعديل الدوام من صفحة المدير (نسيت تسجّل خروج، أو وقت غلط)
 *  بيكتب سطر اليوم بورقة «الدوام» وبيعيد حساب الساعات، وبيترك ملاحظة «عدّلها المدير» مع الوقت القديم.
 * ============================================================ */
function admSetAtt_(pin, day, inHm, outHm) {
  checkPin_(pin, 'admin');
  setAttDay_(day, inHm, outHm, 'المدير');
  return admOverview_(pin);
}
function setAttDay_(day, inHm, outHm, by) {
  day = s_(day); inHm = s_(inHm); outHm = s_(outHm);
  var hm = function (x) { return /^[0-9]{1,2}:[0-9]{2}$/.test(x); };
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(day)) throw new Error('التاريخ غلط');
  if (!hm(inHm)) throw new Error('اكتب وقت الدخول متل 11:00');
  if (outHm && !hm(outHm)) throw new Error('اكتب وقت الخروج متل 18:30');
  inHm = hmOf_(mins_(inHm)); if (outHm) outHm = hmOf_(mins_(outHm));
  var S = staffSettings_(), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = attSheet2_(), r = attFind_(day), tot = '', ex = '', st = '';
    if (outHm) {
      var start = Math.max(mins_(inHm), mins_(S.workStart)), outM = mins_(outHm);
      if (outM < mins_(inHm)) outM += 1440;
      var total = Math.max(0, outM - start), extra = Math.max(0, outM - endOf_(inHm, S));
      tot = (total / 60).toFixed(2); ex = (extra / 60).toFixed(2); st = extra > 5 ? 'بانتظار الموافقة' : '';
    }
    var old = r ? r.v : [day, '', '', '', '', '', '', '', '', '', ''];
    var stamp = 'عدّلها ' + (by || 'المدير') + ' ' + Utilities.formatDate(new Date(), TZ, 'MM-dd HH:mm') + ' (كان ' + (old[1] || '—') + '→' + (old[2] || '—') + ')';
    var row = [day, inHm, outHm, tot, ex, old[5], old[6], [old[7], stamp].filter(String).join(' — '), hm(old[8]) ? old[8] : '', '', st];
    if (r) sh.getRange(r.row, 1, 1, 11).setNumberFormat('@').setValues([row]);
    else sh.getRange(Math.max(2, sh.getLastRow() + 1), 1, 1, 11).setNumberFormat('@').setValues([row]);
  } finally { lock.releaseLock(); }
  try { renderStaffSheet_(); } catch (e) { }
}

/** الشاشة القديمة (رابط script.google.com) صارت توجّه للتطبيق الجديد، مشان ما يضل حدا يبيع أو يسجّل دوام منها */
function newAppRedirect_(owner) {
  var url = APP_BASE + (owner === 'dash' ? 'dash.html' : owner ? 'owner.html' : 'index.html');
  return HtmlService.createHtmlOutput('<div dir="rtl" style="font-family:Tahoma;text-align:center;padding:40px 16px"><h2>انتقلنا للتطبيق الجديد 🌷</h2><p>هالشاشة القديمة وقفت. افتح التطبيق الجديد من هون:</p><p><a target="_top" style="display:inline-block;background:#882b64;color:#fff;padding:14px 22px;border-radius:12px;text-decoration:none;font-size:18px" href="' + url + '">فتح التطبيق الجديد</a></p><p style="color:#777;font-size:13px;direction:ltr">' + url + '</p></div>')
    .setTitle('كرم ستور').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** هالنسخة من doGet بتغطّي على القديمة بملف الرمز.gs (آخر ملف بيربح):
 *  لوحة التحكم القديمة (?p=dash) بتضل متل ما هي، وشاشة البيع القديمة صارت بتوجّه للتطبيق الجديد. */
function doGet(e) {
  var route = e && e.parameter && e.parameter.p;
  if (route !== 'dash') return newAppRedirect_(route === 'owner');
  if (!(e.parameter.old === '1')) return newAppRedirect_('dash');   // لوحة الحسابات صارت على GitHub (أرقام بس)
  return HtmlService.createHtmlOutputFromFile('Dashboard').setTitle('لوحة تحكم المحل').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ============================================================
 *  12) فحص التطبيق من موبايل الموظفة، تيليغرام، تذكير المهام، وورقة الروابط
 * ============================================================ */
function staffTgStatus_(pin) {
  checkPin_(pin, 'sale');
  try { if (prop_('TG_TOKEN', '') && !prop_('TG_STAFF', '')) tgPoll_(); } catch (e) { }
  return { linked: !!prop_('TG_STAFF', ''), link: prop_('TG_STAFF', '') ? '' : tgLink_('s') };
}
function staffTgTest_(pin) {
  checkPin_(pin, 'sale');
  try { tgPoll_(); } catch (e) { }
  return tgStaff_('🔔 تجربة من كرم ستور يا ' + staffSettings_().staffName + ' 🌷\nإذا وصلتك هالرسالة، تنبيهات تيليغرام شغّالة.');
}
function checkSheet_() {
  var ss = ss_(), sh = ss.getSheetByName('فحص التطبيق');
  if (!sh) {
    sh = ss.insertSheet('فحص التطبيق');
    sh.getRange(1, 1, 1, 5).setValues([['الوقت', 'الموظفة', 'النتيجة', 'الملاحظات', 'الجهاز']]).setFontWeight('bold').setBackground('#882b64').setFontColor('#ffffff');
    sh.setRightToLeft(true); sh.setFrozenRows(1); sh.setColumnWidth(3, 420); sh.setColumnWidth(4, 320); sh.hideSheet();
  }
  return sh;
}
/** رغد ضغطت «تأكدت من كل شي»: بينكتب بورقة «فحص التطبيق» وبيوصلك عالتيليغرام مع ملاحظاتها */
function staffCheckDone_(pin, rep) {
  checkPin_(pin, 'sale');
  var S = staffSettings_(), items = (rep && rep.items) || [], notes = s_(rep && rep.notes).slice(0, 1500);
  var bad = items.filter(function (x) { return !x.ok; });
  var line = items.map(function (x) { return (x.ok ? '✅ ' : '❌ ') + s_(x.name); }).join('\n');
  checkSheet_().appendRow([Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), S.staffName, line, notes, s_(rep && rep.device).slice(0, 200)]);
  setProp_('STAFF_CHECK', todayDay_());
  tgBoss_((bad.length ? '⚠ ' + S.staffName + ' خلّصت فحص التطبيق، وفي ' + bad.length + ' شي ما زبط معها:'
    : '✅ ' + S.staffName + ' تأكدت من كل شي بالتطبيق وأمورها تمام.\nمنبلّش بكرا عالنظام بالأوقات المتفق عليها.') + '\n\n' + line + (notes ? '\n\n📝 ملاحظاتها:\n' + notes : ''));
  return { ok: true, boss: !!prop_('TG_BOSS', '') };
}
/** فك ربط تيليغرام وعمل رابط جديد ('s' الموظفة، 'b' المدير، 'all' الاتنين): الروابط القديمة بتبطل تشتغل */
function tgReset_(who) {
  var P = PropertiesService.getScriptProperties();
  if (who === 's' || who === 'all') { P.deleteProperty('TG_STAFF'); setProp_('TG_CODE_S', Utilities.getUuid().replace(/-/g, '').slice(0, 10)); }
  if (who === 'b' || who === 'all') { P.deleteProperty('TG_BOSS'); setProp_('TG_CODE_B', Utilities.getUuid().replace(/-/g, '').slice(0, 10)); }
}
function admTgReset_(pin, who) { checkPin_(pin, 'admin'); try { tgPoll_(); } catch (e) { } tgReset_(who === 'b' ? 'b' : 's'); return admOverview_(pin); }
/** من المحرّر: فك كل الروابط وعمل روابط جديدة (بتنكتب بالسجل) */
function tgResetAll() { try { tgPoll_(); } catch (e) { } tgReset_('all'); Logger.log('المدير: ' + tgLink_('b')); Logger.log('الموظفة: ' + tgLink_('s')); }

/* ============================================================
 *  13) ورقة «🔗 الروابط»: كل الروابط والرموز وروابط المحل والدليل بمكان واحد
 *  العمود A (مخفي) فيه مفتاح كل سطر. الرمز بالعمود E: غيّره من هون وبيتغيّر عالشاشة فوراً (خلال نص دقيقة).
 * ============================================================ */
var LINKS_SHEET = '🔗 الروابط';
var PIN_IDS = { sale: 'ragad', admin: 'admin', owner: 'owner', dash: 'dash' };
var GUIDE_PDF = APP_BASE + 'docs/guide.pdf';

/** كل القيم اللي بتنكتب بإيد المدير بالورقة (الرموز وروابط المحل): مفتاح ← قيمة */
function linkVals_() {
  var c = CacheService.getScriptCache(), hit = c.get('LINK_VALS'); if (hit) return JSON.parse(hit);
  var out = {}, sh = ss_().getSheetByName(LINKS_SHEET);
  if (sh && sh.getLastRow() >= 4) sh.getRange(4, 1, sh.getLastRow() - 3, 5).getDisplayValues().forEach(function (v) { if (v[0]) out[v[0]] = s_(v[0].indexOf('shop_') === 0 ? v[3] : v[4]); });
  c.put('LINK_VALS', JSON.stringify(out), 30);
  return out;
}
/** نسخة جديدة من checkPin_ (بتغطّي على القديمة): كل شاشة إلها رمزها من ورقة الروابط */
function checkPin_(pin, kind) {
  var want = linkVals_()[PIN_IDS[kind] || kind];
  if (!want) { var S = readSettings_(); want = kind === 'sale' ? S.salePin : S.dashPin; }       // احتياط إذا الورقة انمسحت
  if (!want || !/^[0-9]{4,}$/.test(want) || String(pin) !== String(want)) throw new Error('الرمز غير صحيح');
}
function salePin_() { return linkVals_().ragad || readSettings_().salePin; }
/** روابط المحل (فيسبوك، إنستغرام…) للوحة الحسابات */
function shopLinks_() {
  var v = linkVals_();
  return [['fb', 'فيسبوك'], ['ig', 'إنستغرام'], ['wa', 'واتساب'], ['web', 'الموقع'], ['map', 'الموقع عالخريطة']]
    .map(function (x) { var m = String(v['shop_' + x[0]] || '').match(/https?:\/\/[^\s]+/); return { id: x[0], name: x[1], url: m ? m[0] : '' }; }).filter(function (x) { return x.url; });   // بياخد الرابط حتى لو في كلام قبلو
}

function writeLinksSheet() {
  var ss = ss_(), sh = ss.getSheetByName(LINKS_SHEET), keep = {};
  if (sh && sh.getLastRow() >= 4) sh.getRange(4, 1, sh.getLastRow() - 3, 5).getDisplayValues().forEach(function (v) { if (v[0]) keep[v[0]] = v[0].indexOf('shop_') === 0 ? v[3] : v[4]; });
  if (!sh) sh = ss.insertSheet(LINKS_SHEET, 0);
  var S = readSettings_(), exec = webUrl_().replace(/\/dev$/, '/exec');
  // أول مرة: الرموز بتنتقل من ورقة الإعدادات
  if (!keep.ragad) keep.ragad = S.salePin; if (!keep.admin) keep.admin = S.dashPin; if (!keep.owner) keep.owner = S.dashPin; if (!keep.dash) keep.dash = S.dashPin;
  sh.clear(); sh.clearFormats(); sh.getImages && sh.getImages().forEach(function (im) { im.remove(); });
  sh.setRightToLeft(true); sh.setTabColor('#173841'); sh.setHiddenGridlines(true);
  [24, 54, 210, 330, 120, 140].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  var NAVY = '#173841', SOFT = '#e3eef2', MUTE = '#4f6a73', r = 1;
  var title = function (t, sub) {
    sh.getRange(r, 2, 1, 5).merge().setValue(t).setFontSize(15).setFontWeight('bold').setFontColor('#ffffff').setBackground(NAVY).setHorizontalAlignment('right');
    sh.setRowHeight(r, 34); r++;
    if (sub) { sh.getRange(r, 2, 1, 5).merge().setValue(sub).setFontColor(MUTE).setWrap(true); sh.setRowHeight(r, 30); r++; }
  };
  sh.getRange('B1:F1').merge().setValue('كرم ستور — الروابط والرموز').setFontSize(20).setFontWeight('bold').setFontColor('#ffffff').setBackground(NAVY).setHorizontalAlignment('center');
  sh.setRowHeight(1, 52);
  sh.getRange('B2:F2').merge().setValue('اضغط اسم الشاشة ليفتح، أو صوّر رمز الـQR بكاميرا الموبايل. الرمز بتغيّره من هون مباشرة (4 أرقام أو أكتر) وبيتغيّر عالشاشة خلال نص دقيقة.')
    .setFontColor(MUTE).setHorizontalAlignment('center').setWrap(true);
  sh.setRowHeight(2, 34);
  sh.getRange('B3:F3').setValues([['', 'الشاشة', 'شو هي', 'الرمز', 'افتح عالموبايل']]).setFontWeight('bold').setBackground(SOFT).setHorizontalAlignment('center');
  var L = [
    ['ragad', '📱', 'تطبيق رغد', 'البيع والدوام والمهام. أيقونة وحدة على موبايل رغد بس.', APP_BASE + 'index.html'],
    ['admin', '🏠', 'تطبيقي — المدير', 'أيقونة وحدة على موبايلك والآيباد واللابتوب. منها بتتنقّل لكل الشاشات بالأزرار فوق.', APP_BASE + 'admin.html'],
    ['owner', '🧾', 'شاشة البيع — إلك', 'بتفتح من جوّا تطبيقك بزر 🧾. البيعات بتتلوّن أزرق بورقة المبيعات.', APP_BASE + 'owner.html'],
    ['dash', '📈', 'لوحة الحسابات', 'أرقام بس، بدون أي زر بيغيّر شي — إلك وللشريكة (أيقونة وحدة على موبايلها). بتفتح من تطبيقك بزر 📈.', APP_BASE + 'dash.html'],
    ['sheet', '📊', 'هالجدول', 'الدفتر الأساسي. محمي بحساب جوجل، ما إلو رمز.', ss.getUrl()]];
  r = 4;
  L.forEach(function (x, i) {
    sh.getRange(r, 1).setValue(x[0]);
    sh.getRange(r, 2).setValue(x[1]).setFontSize(26).setHorizontalAlignment('center');
    sh.getRange(r, 3).setFormula('=HYPERLINK("' + x[4] + '";"' + x[2] + '")').setFontSize(14).setFontWeight('bold');
    sh.getRange(r, 4).setValue(x[3]).setWrap(true).setFontColor(MUTE);
    var pc = sh.getRange(r, 5).setNumberFormat('@').setHorizontalAlignment('center').setFontSize(16).setFontWeight('bold');
    if (x[0] === 'sheet') pc.setValue('—').setFontColor(MUTE); else pc.setValue(keep[x[0]] || '').setBackground('#fff6d6').setFontColor('#6b4b00');
    sh.getRange(r, 6).setFormula('=IMAGE("https://quickchart.io/qr?size=220&margin=1&text=' + encodeURIComponent(x[4]) + '")');
    sh.setRowHeight(r, 118);
    sh.getRange(r, 2, 1, 4).setVerticalAlignment('middle'); if (i % 2) sh.getRange(r, 2, 1, 4).setBackground('#f7fbfc');
    if (x[0] !== 'sheet') sh.getRange(r, 5).setBackground('#fff6d6');
    r++;
  });
  sh.getRange(3, 2, L.length + 1, 5).setBorder(true, true, true, true, true, true, '#cfe0e6', SpreadsheetApp.BorderStyle.SOLID);
  var pinProt = sh.getRange(4, 5, 4, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireFormulaSatisfied('=REGEXMATCH(TO_TEXT(E4);"^[0-9]{4,}$")').setAllowInvalid(false).setHelpText('الرمز: أرقام بس، 4 أو أكتر').build());

  // روابط المحل
  r += 1;
  title('🌐 روابط المحل', 'حط الروابط بالعمود الأصفر. بتطلع أيقونات بلوحة الحسابات، والشريكة بتقدر تشاركها مع صحابها. السطر الفاضي ما بيطلع.');
  sh.getRange(r, 2, 1, 4).setValues([['', 'الحساب', 'الرابط', '']]).setFontWeight('bold').setBackground(SOFT); r++;
  [['shop_fb', '📘', 'فيسبوك'], ['shop_ig', '📸', 'إنستغرام'], ['shop_wa', '💬', 'واتساب (مثلاً https://wa.me/9639xxxxxxxx)'], ['shop_web', '🌐', 'الموقع'], ['shop_map', '📍', 'الموقع عالخريطة']].forEach(function (x) {
    sh.getRange(r, 1).setValue(x[0]);
    sh.getRange(r, 2).setValue(x[1]).setFontSize(18).setHorizontalAlignment('center');
    sh.getRange(r, 3).setValue(x[2]).setFontWeight('bold');
    sh.getRange(r, 4, 1, 2).merge(); sh.getRange(r, 5).setValue('');
    sh.getRange(r, 4).setValue(keep[x[0]] || '').setBackground('#fff6d6').setFontColor('#15566d');
    sh.setRowHeight(r, 30); r++;
  });
  // تيليغرام
  r += 1;
  title('🤖 تنبيهات تيليغرام', 'البوت بيبعت لشخصين بس: إنت والموظفة. الحالة بتتحدّث لحالها. علّم المربع وبيتنفّذ خلال 5 دقايق.');
  [['tg_boss', '👤', 'المدير (إنت)', ''], ['tg_staff', '👩', 'الموظفة', ''],
   ['tg_reset_s', '🔄', 'فك ربط الموظفة ورابط جديد', 'box'], ['tg_reset_b', '🔄', 'فك ربطي أنا ورابط جديد', 'box'], ['tg_test', '🔔', 'ابعت رسالة تجربة للاتنين', 'box']].forEach(function (x) {
    sh.getRange(r, 1).setValue(x[0]);
    sh.getRange(r, 2).setValue(x[1]).setFontSize(18).setHorizontalAlignment('center');
    sh.getRange(r, 3).setValue(x[2]).setFontWeight('bold');
    if (x[3] === 'box') { sh.getRange(r, 4).setValue('علّم المربع ←').setFontColor(MUTE).setHorizontalAlignment('left'); sh.getRange(r, 5).insertCheckboxes().setHorizontalAlignment('center'); sh.getRange(r, 6).setFontColor(MUTE).setFontSize(9).setWrap(true); }
    sh.setRowHeight(r, 32); r++;
  });
  // الدليل
  r += 1;
  title('📖 الدليل', '');
  sh.getRange(r, 2).setValue('📄').setFontSize(18).setHorizontalAlignment('center');
  sh.getRange(r, 3, 1, 2).merge().setFormula('=HYPERLINK("' + GUIDE_PDF + '";"افتح الدليل كملف PDF (فيه روابط بتنضغط)")').setFontWeight('bold'); sh.setRowHeight(r, 30); r++;
  var G = [
    ['كم أيقونة على كل موبايل؟', 'أيقونة وحدة لكل شخص، وما في شي ينزل من المتجر. إنت: افتح «تطبيقي — المدير» ← (⋮) ← «تثبيت التطبيق» (آيفون/آيباد: زر المشاركة ← «إضافة إلى الشاشة الرئيسية»). رغد: «تطبيق رغد» بنفس الطريقة. امسح أي أيقونة قديمة.'],
    ['التنقّل جوّا تطبيقك', 'أزرار فوق: 🏠 الإدارة · 🧾 البيع · 📈 الحسابات · 📊 الجدول. ومن شاشة البيع بترجع بزر 🏠.'],
    ['تيليغرام', 'البوت بيبعت لشخصين بس: إنت والموظفة. صفحة الإدارة ← «تنبيهات تيليغرام»: رابط ربطك، ونسخ رابط الموظفة، وزرين «فك الربط ورابط جديد» إذا تبدّل موبايل.'],
    ['إذا تبدّلت الموظفة', '١) صفحة الإدارة ← الإعدادات: الاسم والراتب. ٢) هون: غيّر رمز «تطبيق رغد». ٣) صفحة الإدارة ← تيليغرام ← «فك ربط الموظفة ورابط جديد». ٤) ابعتلها الرابط والرمز، وبتعمل «فحص التطبيق» للآخر، وبيوصلك عالتيليغرام. الرواتب القديمة محفوظة.'],
    ['نسيت تسجّل خروج', 'صفحة الإدارة ← تحت «الأسبوع» ← اضغط اليوم ← اكتب الخروج ← «حفظ الدوام». الساعات بتنحسب من جديد وبيضل مكتوب إنك عدّلتها.'],
    ['إذا وقف التطبيق', 'رغد بترجع للدفتر الورقي (الصنف، الكمية، السعر، الوقت)، وإنت بتدخّلهم بورقة «المبيعات» بعدين. نسخة احتياطية من الجدول بتنعمل لحالها كل جمعة بمجلد «نسخ كرم ستور» على Drive.']];
  G.forEach(function (x) {
    sh.getRange(r, 3).setValue(x[0]).setFontWeight('bold').setVerticalAlignment('top');
    sh.getRange(r, 4, 1, 3).merge().setValue(x[1]).setWrap(true).setFontColor('#28434b').setVerticalAlignment('top');
    sh.setRowHeight(r, 54); r++;
  });
  sh.getRange(1, 1, r + 2, 6).setFontFamily('Tahoma');
  sh.hideColumns(1);
  var prot = sh.protect().setDescription('ورقة الروابط: بتتعدّل الرموز وروابط المحل بس'); prot.setUnprotectedRanges([sh.getRange(4, 5, 4, 1)].concat(rowsOf_(sh, 'shop_').map(function (rr) { return sh.getRange(rr, 4, 1, 2); })).concat(rowsOf_(sh, 'tg_').map(function (rr) { return sh.getRange(rr, 5); })));
  prot.setWarningOnly(true);
  CacheService.getScriptCache().remove('LINK_VALS');
  cleanSettingsLinks_();
  try { tgSheetSync_(); } catch (e) { logErr_('tgSheet', e); }
  return 'تمام ✓';
}
function rowsOf_(sh, prefix) { var v = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(), out = []; v.forEach(function (x, i) { if (String(x[0]).indexOf(prefix) === 0) out.push(i + 1); }); return out; }
/** تنظيف ورقة الإعدادات: الروابط القديمة والرموز صارت بورقة الروابط */
function cleanSettingsLinks_() {
  var st = sh_(SH.SET);
  st.getRange('P1:T12').breakApart().clearContent().clearFormat().clearDataValidations();
  rowsAt_(SH.SET, 1, 2).forEach(function (rw) {
    var k = s_(rw.v[0]);
    if (k === 'رمز شاشة البيع' || k === 'رمز لوحة التحكم') st.getRange(rw.row, 2).setValue('← صار بورقة «🔗 الروابط»').setFontColor('#4f6a73');
  });
}

/* ============================================================
 *  14) لوحة الحسابات الجديدة (dash.html على GitHub): أرقام بس، بلا أي زر بيغيّر شي
 * ============================================================ */
function dashData_(pin) {
  checkPin_(pin, 'dash');
  var d = api_dashboard(pin);
  delete d.sheetUrl; delete d.backupUrl;                 // الشريكة ما بتفوت عالجدول
  d.shopLinks = shopLinks_();
  return d;
}

/* ============================================================
 *  15) تيليغرام من ورقة الروابط: الحالة بتتحدّث لحالها، والمربعات بتنفّذ خلال 5 دقايق
 * ============================================================ */
function tgSheetSync_() {
  var sh = ss_().getSheetByName(LINKS_SHEET); if (!sh || sh.getLastRow() < 4) return;
  var ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(function (x) { return String(x[0]); });
  var row = function (id) { var i = ids.indexOf(id); return i < 0 ? 0 : i + 1; };
  var now = Utilities.formatDate(new Date(), TZ, 'MM-dd HH:mm'), S = staffSettings_();
  [['tg_reset_s', function () { tgReset_('s'); return 'انفك ربط ' + S.staffName + '. رابطها الجديد بيطلعلها جوّا التطبيق.'; }],
   ['tg_reset_b', function () { tgReset_('b'); return 'انفك ربطك. اضغط رابطك تحت واضغط Start.'; }],
   ['tg_test', function () { var b = tgBoss_('🔔 تجربة من كرم ستور — التنبيهات شغّالة.'), s = tgStaff_('🔔 تجربة من كرم ستور يا ' + S.staffName + ' 🌷'); return 'إلك: ' + (b ? 'وصلت ✓' : 'ما وصلت') + ' — ' + S.staffName + ': ' + (s ? 'وصلت ✓' : 'ما وصلت'); }]
  ].forEach(function (x) {
    var r = row(x[0]); if (!r) return;
    if (sh.getRange(r, 5).getValue() === true) { var msg = x[1](); sh.getRange(r, 5).setValue(false); sh.getRange(r, 6).setValue(now + ' — ' + msg); }
  });
  var rb = row('tg_boss'), rs = row('tg_staff'), boss = !!prop_('TG_BOSS', ''), staff = !!prop_('TG_STAFF', '');
  if (rb) {
    sh.getRange(rb, 4).setValue(boss ? '✅ مربوط' : '⏳ لسا — اضغط الرابط من موبايلك وبتيليغرام اضغط Start').setFontColor(boss ? '#137333' : '#b26a00');
    var lb = sh.getRange(rb, 5, 1, 2); if (boss) lb.breakApart().setValue(''); else { lb.merge(); sh.getRange(rb, 5).setFormula('=HYPERLINK("' + tgLink_('b') + '";"رابط ربطك")'); }
  }
  if (rs) {
    sh.getRange(rs, 4).setValue(staff ? '✅ مربوطة' : '⏳ لسا — بتربط من جوّا التطبيق (فحص التطبيق)').setFontColor(staff ? '#137333' : '#b26a00');
    var ls2 = sh.getRange(rs, 5, 1, 2); if (staff) ls2.breakApart().setValue(''); else { ls2.merge(); sh.getRange(rs, 5).setFormula('=HYPERLINK("' + tgLink_('s') + '";"رابطها (إذا بدك تبعتو)")'); }
  }
}
