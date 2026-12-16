/* =============================================================
   رندر PDF برنامه
   خروجی PDF با چاپ مرورگر ساخته می‌شود («ذخیره به‌صورت PDF»).
   در نسخه‌ی تولیدی می‌توان همین HTML را سمت سرور با موتور
   Chromium (مثلاً Puppeteer) مستقیم به فایل PDF تبدیل کرد.
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, esc = GP.esc, fa = GP.fa;

  var prog = GP.loadProgram();
  var s = GP.student(prog.studentId);
  var c = GP.COACH;
  var v = GP.bmi(s.h, s.w), info = GP.bmiInfo(v);
  var LETTERS = 'ABCDEF';

  document.title = 'برنامه ' + s.name + ' — ' + prog.period.title;

  /* ---------- تمرین ---------- */
  function dayHTML(d, i) {
    if (d.rest || !d.items.length) {
      return '<section class="doc-day doc-day--rest"><div class="doc-day__head">' +
        '<span class="doc-day__name">' + GP.DAYS[i] + '</span><span class="doc-day__title">' + (d.rest ? 'استراحت' : '—') + '</span></div></section>';
    }
    var rows = '';
    GP.blocks(d.items).forEach(function (b, bi) {
      var ss = GP.isSuperset(b);
      if (ss) {
        rows += '<tr class="ss-label"><td></td><td colspan="5">' + GP.supersetName(b.items.length) + ' — پشت سر هم، بدون استراحت بین حرکات</td></tr>';
      }
      b.items.forEach(function (x, k) {
        var it = x.it, ex = GP.ex(it.ex) || { n: '—', m: '', g: '' };
        rows += '<tr class="' + (ss ? 'ss' : '') + '">' +
          '<td class="c-no">' + (ss ? fa(bi + 1) + LETTERS[k] : fa(bi + 1)) + '</td>' +
          '<td class="c-name">' + esc(ex.n) + '<small>' + esc(ex.m) + ' · ' + esc(ex.g) + '</small></td>' +
          '<td class="c-dose">' + esc(GP.doseText(it)) + '</td>' +
          '<td class="c-rest">' + (it.rest ? GP.restLabel(it.rest) : '—') + '</td>' +
          '<td class="c-note">' + esc(it.note || '') + '</td>' +
          '<td class="c-check"><span></span></td></tr>';
      });
    });
    return '<section class="doc-day"><div class="doc-day__head">' +
      '<span class="doc-day__name">' + GP.DAYS[i] + '</span>' +
      '<span class="doc-day__title">' + esc(d.title || '') + '</span>' +
      '<span class="doc-day__meta">' + fa(d.items.length) + ' حرکت</span></div>' +
      '<table class="doc-table"><thead><tr><th class="c-no">#</th><th>حرکت</th><th>ست × تکرار</th><th>استراحت</th><th>نکته</th><th class="c-check">انجام</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></section>';
  }

  /* ---------- تغذیه ---------- */
  function mealHTML(meal) {
    var m = GP.mealMacros(meal);
    var rows = meal.items.map(function (it) {
      var f = GP.food(it.f) || { n: '—' }, mm = GP.macros(it);
      return '<tr><td class="c-name">' + esc(f.n) + '</td>' +
        '<td class="c-amt">' + GP.amountLabel(it) + (it.u !== 'گرم' ? ' <small style="color:var(--ink-3)">(' + fa(GP.grams(it), 0) + ' گرم)</small>' : '') + '</td>' +
        '<td class="c-cal">' + fa(mm.cal, 0) + '</td>' +
        '<td class="c-num">' + fa(mm.p, 0) + '</td><td class="c-num">' + fa(mm.c, 0) + '</td><td class="c-num">' + fa(mm.f, 0) + '</td></tr>';
    }).join('');
    return '<section class="doc-meal"><div class="doc-meal__head"><span class="doc-meal__name">' + esc(meal.name) + '</span>' +
      '<span class="doc-meal__sum">' + fa(m.cal, 0) + ' کالری · پروتئین ' + fa(m.p, 0) + 'g</span></div>' +
      '<table class="doc-table"><thead><tr><th>غذا</th><th>مقدار</th><th class="c-cal">کالری</th><th class="c-num">پروتئین</th><th class="c-num">کربو</th><th class="c-num">چربی</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></section>';
  }

  var total = GP.dayMacros(prog.meals);
  var issued = GP.todayLabel();

  $('#paper').innerHTML =
    '<header class="doc-head">' +
      '<div><div class="doc-kicker">' + esc(prog.period.title) + '</div>' +
      '<div class="doc-title">برنامه‌ی ' + esc(s.name) + '</div>' +
      '<div class="doc-period">' + esc(prog.period.from) + ' تا ' + esc(prog.period.to) + '</div></div>' +
      '<div class="doc-coach"><div><div class="doc-coach__name">' + esc(c.name) + '</div>' +
      '<div class="doc-coach__meta">' + esc(c.title) + '<br>' + esc(c.gym) + ' · ' + esc(c.phone) + '</div></div>' +
      '<span class="doc-coach__mark">' + GP.icon('logo') + '</span></div>' +
    '</header>' +

    '<section class="doc-student">' +
      kv('سن', fa(s.age) + ' سال') + kv('قد', fa(s.h) + ' سانتی‌متر') + kv('وزن', fa(s.w) + ' کیلوگرم') +
      kv('BMI', fa(v) + ' — ' + info.label) +
      kv('هدف', esc(s.goal), true) +
      kv('محدودیت', s.limit ? esc(s.limit) : 'ندارد', true, !!s.limit) +
    '</section>' +

    (prog.coachNote ? '<div class="doc-note"><b>یادداشت مربی: </b>' + esc(prog.coachNote) + '</div>' : '') +

    '<h2 class="doc-h">برنامه‌ی تمرینی هفتگی</h2>' +
    prog.days.map(dayHTML).join('') +

    '<h2 class="doc-h doc-h--break">برنامه‌ی غذایی روزانه</h2>' +
    '<div class="doc-fuel">' +
      '<div class="doc-fuel__cell doc-fuel__cell--cal"><b>' + fa(total.cal, 0) + '</b><span>کالری در روز</span></div>' +
      '<div class="doc-fuel__cell"><b>' + fa(total.p, 0) + 'g</b><span>پروتئین</span></div>' +
      '<div class="doc-fuel__cell"><b>' + fa(total.c, 0) + 'g</b><span>کربوهیدرات</span></div>' +
      '<div class="doc-fuel__cell"><b>' + fa(total.f, 0) + 'g</b><span>چربی</span></div>' +
    '</div>' +
    prog.meals.map(mealHTML).join('') +

    '<footer class="doc-foot"><span>تهیه‌شده توسط ' + esc(c.name) + ' با جیم‌پلن</span><span>تاریخ صدور: ' + esc(issued) + '</span></footer>';

  function kv(k, val, wide, warn) {
    return '<div class="doc-kv' + (wide ? ' doc-kv--wide' : '') + '"><span class="doc-kv__k">' + k + '</span>' +
      '<span class="doc-kv__v' + (warn ? ' doc-kv__v--warn' : '') + '">' + val + '</span></div>';
  }

  /* در موبایل کاغذ A4 به عرض صفحه کوچک‌نمایی می‌شود */
  function fit() {
    var w = window.innerWidth;
    if (w < 840) document.documentElement.style.setProperty('--paper-zoom', ((w - 16) / 794).toFixed(3));
  }
  fit();
  window.addEventListener('resize', fit);

  if (/[?&]print=1/.test(location.search)) setTimeout(function () { window.print(); }, 600);
})();
