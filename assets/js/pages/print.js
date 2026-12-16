/* =============================================================
   رندر PDF برنامه — دو صفحه‌ی A4
   صفحه‌ی ۱: کل برنامه‌ی تمرینی هفته · صفحه‌ی ۲: برنامه‌ی غذایی
   خروجی PDF با چاپ مرورگر ساخته می‌شود («ذخیره به‌صورت PDF»).
   در نسخه‌ی تولیدی می‌توان همین HTML را سمت سرور با موتور
   Chromium (مثلاً Puppeteer) مستقیم به فایل PDF تبدیل کرد.
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, esc = GP.esc, fa = GP.fa, icon = GP.icon;

  var prog = GP.loadProgram();
  var s = GP.student(prog.studentId);
  var c = GP.COACH;
  var v = GP.bmi(s.h, s.w), info = GP.bmiInfo(v);
  var LETTERS = 'ABCDEF';
  var issued = GP.todayLabel();

  document.title = 'برنامه ' + s.name + ' — ' + prog.period.title;

  /* ---------- صفحه‌ی ۱: تمرین ---------- */
  /* تصویر کوچک حرکت برای چاپ (بدون lazy تا قبل از چاپ بارگذاری شود) */
  function thumbHTML(ex) {
    if (ex.img) return '<span class="pthumb"><img src="' + GP.exImg(ex) + '" alt=""></span>';
    if (ex.ico) return '<span class="pthumb pthumb--ico">' + icon('ex-' + ex.ico) + '</span>';
    return '<span class="pthumb pthumb--none"></span>';
  }

  function rowsHTML(list) {
    var rows = '';
    GP.blocks(list).forEach(function (b, bi) {
      var ss = GP.isSuperset(b);
      if (ss) {
        rows += '<tr class="ss-label"><td></td><td colspan="4">' + GP.supersetName(b.items.length) + ' — پشت سر هم، بدون استراحت</td></tr>';
      }
      b.items.forEach(function (x, k) {
        var it = x.it, ex = GP.ex(it.ex) || { n: '—', m: '', g: '' };
        rows += '<tr class="' + (ss ? 'ss' : '') + '">' +
          '<td class="c-no">' + (ss ? fa(bi + 1) + LETTERS[k] : fa(bi + 1)) + '</td>' +
          '<td class="c-name"><div class="c-ex">' + thumbHTML(ex) + '<div>' + esc(ex.n) + '<small>' + esc(ex.m) + ' · ' + esc(ex.g) + '</small>' +
            (it.note ? '<em>' + esc(it.note) + '</em>' : '') + '</div></div></td>' +
          '<td class="c-dose">' + esc(GP.doseText(it)) + '</td>' +
          '<td class="c-rest">' + (it.rest ? GP.restShort(it.rest) : '—') + '</td>' +
          '<td class="c-check"><span></span></td></tr>';
      });
    });
    return rows;
  }

  function dayHTML(d, i) {
    var main = !d.rest && d.items.length, rows = '';
    if (d.fasted.length) {
      rows += '<tr class="part part--fasted"><td colspan="5">☀ صبح ناشتا — قبل از صبحانه</td></tr>' + rowsHTML(d.fasted);
      if (main) rows += '<tr class="part"><td colspan="5">تمرین اصلی</td></tr>';
    }
    if (main) rows += rowsHTML(d.items);
    return '<section class="doc-day"><div class="doc-day__head">' +
      '<span class="doc-day__name">' + GP.DAYS[i] + '</span>' +
      '<span class="doc-day__title">' + (d.rest ? 'استراحت' : esc(d.title || '')) + '</span>' +
      '<span class="doc-day__meta">' + GP.dayMeta(d) + '</span></div>' +
      '<table class="doc-table"><thead><tr><th class="c-no">#</th><th>حرکت</th><th>ست × تکرار</th><th>استراحت</th><th class="c-check">✓</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></section>';
  }

  function trainingPage(n) {
    var work = [], off = [];
    prog.days.forEach(function (d, i) {
      var has = (!d.rest && d.items.length) || d.fasted.length;
      if (has) work.push(dayHTML(d, i)); else off.push(GP.DAYS[i]);
    });
    return '<section class="pg" data-fit>' +
      '<header class="doc-head">' +
        '<div><div class="doc-kicker">' + esc(prog.period.title) + '</div>' +
        '<div class="doc-title">برنامه‌ی تمرینی ' + esc(s.name) + '</div>' +
        '<div class="doc-period">' + esc(prog.period.from) + ' تا ' + esc(prog.period.to) + '</div></div>' +
        coachHTML() +
      '</header>' +
      '<section class="doc-student">' +
        kv('سن', fa(s.age) + ' سال') + kv('قد', fa(s.h) + ' سانت') + kv('وزن', fa(s.w) + ' کیلو') +
        kv('BMI', fa(v) + ' · ' + info.label) +
        kv('هدف', esc(s.goal)) +
        kv('محدودیت', s.limit ? esc(s.limit) : 'ندارد', !!s.limit) +
      '</section>' +
      (prog.coachNote ? '<div class="doc-note"><b>یادداشت مربی: </b>' + esc(prog.coachNote) + '</div>' : '') +
      '<h2 class="doc-h">برنامه‌ی تمرینی هفتگی <small>' + fa(prog.days.filter(function (d) { return !d.rest && d.items.length; }).length) + ' جلسه در هفته</small></h2>' +
      '<div class="pg__body"><div class="doc-days">' +
        work.join('') +
        (off.length ? '<div class="doc-off"><b>استراحت:</b> ' + off.join('، ') + '</div>' : '') +
      '</div><p class="doc-credit">تصاویر حرکات: Everkinetic — CC BY-SA 4.0</p></div>' +
      footHTML(n) +
    '</section>';
  }

  /* ---------- صفحه‌ی ۲: تغذیه ---------- */
  function mealHTML(meal) {
    var m = GP.mealMacros(meal);
    var rows = meal.items.map(function (it) {
      var f = GP.food(it.f) || { n: '—' }, mm = GP.macros(it);
      return '<tr><td class="c-name">' + esc(f.n) + '</td>' +
        '<td class="c-amt">' + GP.amountLabel(it) + (it.u !== 'گرم' ? ' <small>(' + fa(GP.grams(it), 0) + ' گرم)</small>' : '') + '</td>' +
        '<td class="c-cal">' + fa(mm.cal, 0) + '</td>' +
        '<td class="c-num">' + fa(mm.p, 0) + '</td><td class="c-num">' + fa(mm.c, 0) + '</td><td class="c-num">' + fa(mm.f, 0) + '</td></tr>';
    }).join('');
    return '<section class="doc-meal' + (GP.isFasted(meal.name) ? ' doc-meal--fasted' : '') + '"><div class="doc-meal__head"><span class="doc-meal__name">' + (GP.isFasted(meal.name) ? '☀ ' : '') + esc(meal.name) + '</span>' +
      '<span class="doc-meal__sum">' + fa(m.cal, 0) + ' کالری · پروتئین ' + fa(m.p, 0) + 'g</span></div>' +
      '<table class="doc-table"><thead><tr><th>غذا</th><th>مقدار</th><th class="c-cal">کالری</th><th class="c-num">پروتئین</th><th class="c-num">کربو</th><th class="c-num">چربی</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></section>';
  }

  /* مکمل‌ها و ویتامین‌ها: یک جدول با دو بخش، به ترتیب زمان مصرف */
  function suppsHTML() {
    if (!prog.supps.length) return '';
    var body = ['supp', 'vit'].map(function (type) {
      var list = prog.supps.filter(function (x) { var s = GP.supp(x.s); return s && s.t === type; }).sort(GP.suppOrder);
      if (!list.length) return '';
      return '<tr class="part"><td colspan="4">' + GP.SUPP_TYPES[type].name + '</td></tr>' + list.map(function (it) {
        var s = GP.supp(it.s);
        return '<tr><td class="c-name">' + esc(s.n) + (it.note ? '<em>' + esc(it.note) + '</em>' : '') + '</td>' +
          '<td class="c-dose c-dose--sm">' + esc(it.d) + '</td>' +
          '<td class="c-time">' + GP.sortTimes(it.t).map(esc).join('، ') + '</td>' +
          '<td class="c-freq">' + esc(it.fq || '') + '</td></tr>';
      }).join('');
    }).join('');
    return '<h2 class="doc-h">مکمل‌ها و ویتامین‌ها</h2>' +
      '<table class="doc-table doc-supps"><thead><tr><th>نام</th><th>دوز</th><th>زمان مصرف</th><th>تکرار</th></tr></thead><tbody>' + body + '</tbody></table>';
  }

  function dietPage(n) {
    var total = GP.dayMacros(prog.meals);
    var meals = prog.meals.filter(function (m) { return m.items.length; });
    return '<section class="pg" data-fit>' +
      '<header class="doc-head doc-head--mini">' +
        '<div><div class="doc-kicker">' + esc(prog.period.title) + '</div>' +
        '<div class="doc-title">' + (meals.length ? 'برنامه‌ی غذایی' + (prog.supps.length ? ' و مکمل' : '') : 'مکمل و ویتامین') + ' ' + esc(s.name) + '</div></div>' +
        coachHTML() +
      '</header>' +
      (meals.length ? '<h2 class="doc-h">جمع روزانه</h2>' +
      '<div class="doc-fuel">' +
        '<div class="doc-fuel__cell doc-fuel__cell--cal"><b>' + fa(total.cal, 0) + '</b><span>کالری در روز</span></div>' +
        '<div class="doc-fuel__cell"><b>' + fa(total.p, 0) + 'g</b><span>پروتئین</span></div>' +
        '<div class="doc-fuel__cell"><b>' + fa(total.c, 0) + 'g</b><span>کربوهیدرات</span></div>' +
        '<div class="doc-fuel__cell"><b>' + fa(total.f, 0) + 'g</b><span>چربی</span></div>' +
      '</div>' +
      '<h2 class="doc-h">وعده‌ها <small>' + fa(meals.length) + ' وعده</small></h2>' : '') +
      '<div class="pg__body"><div class="doc-meals">' + meals.map(mealHTML).join('') + '</div>' + suppsHTML() + '</div>' +
      footHTML(n) +
    '</section>';
  }

  /* ---------- اجزای مشترک ---------- */
  function coachHTML() {
    return '<div class="doc-coach"><div><div class="doc-coach__name">' + esc(c.name) + '</div>' +
      '<div class="doc-coach__meta">' + esc(c.title) + '<br>' + esc(c.gym) + ' · ' + esc(c.phone) + '</div></div>' +
      '<span class="doc-coach__mark">' + GP.icon('logo') + '</span></div>';
  }
  function footHTML(n) {
    return '<footer class="doc-foot"><span>تهیه‌شده توسط ' + esc(c.name) + ' با NineteenGym · ' + esc(issued) + '</span>' +
      '<span>صفحه‌ی ' + fa(n) + ' از ' + fa(pageCount) + '</span></footer>';
  }
  function kv(k, val, warn) {
    return '<div class="doc-kv"><span class="doc-kv__k">' + k + '</span>' +
      '<span class="doc-kv__v' + (warn ? ' doc-kv__v--warn' : '') + '">' + val + '</span></div>';
  }

  /* اگر یکی از دو برنامه خالی باشد، فقط صفحه‌ی دیگری ساخته می‌شود */
  var hasTraining = prog.days.some(function (d) { return (!d.rest && d.items.length) || d.fasted.length; });
  var hasDiet = (prog.meals || []).some(function (m) { return m.items.length; }) || prog.supps.length > 0;
  var pageCount = (hasTraining ? 1 : 0) + (hasDiet ? 1 : 0);
  $('#paper').innerHTML =
    (hasTraining ? trainingPage(1) : '') +
    (hasDiet ? dietPage(hasTraining ? 2 : 1) : '');

  /* ---------- جا دادن هر بخش در یک صفحه ----------
     اگر محتوای صفحه بیرون بزند، متن همان صفحه قدم‌به‌قدم کوچک می‌شود.
     برای غذا، اگر متن زیادی کوچک شد، وعده‌ها دوستونه می‌شوند. */
  var BASE = 10, MIN = 6.2, STEP = 0.2;
  function overflows(body) { return body.scrollHeight > body.clientHeight + 1; }
  function fitPage(pg) {
    var body = pg.querySelector('.pg__body'), meals = pg.querySelector('.doc-meals');
    var size = BASE;
    pg.classList.remove('pg--grow');
    if (meals) meals.classList.remove('doc-meals--2');
    pg.style.fontSize = size + 'pt';
    while (overflows(body) && size > MIN) {
      size = Math.round((size - STEP) * 10) / 10;
      if (meals && size < 8 && !meals.classList.contains('doc-meals--2')) {
        meals.classList.add('doc-meals--2');
        size = BASE;
      }
      pg.style.fontSize = size + 'pt';
    }
    pg.dataset.fontPt = size;
    /* حالت خیلی نادر: حتی با کوچک‌ترین متن جا نشد → صفحه بلند می‌شود تا چیزی بریده نشود */
    pg.classList.toggle('pg--grow', overflows(body));
  }
  function fitAll() { GP.$$('[data-fit]').forEach(fitPage); }
  GP.fitPdfPages = fitAll;
  fitAll();
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  fontsReady.then(fitAll);

  /* در موبایل کاغذ A4 به عرض صفحه کوچک‌نمایی می‌شود */
  function fit() {
    var w = window.innerWidth;
    document.documentElement.style.setProperty('--paper-zoom', w < 840 ? ((w - 16) / 794).toFixed(3) : '1');
  }
  fit();
  window.addEventListener('resize', fit);

  /* موقع چاپ کاغذ با اندازه‌ی واقعی (بدون کوچک‌نمایی موبایل) دوباره جا داده می‌شود */
  window.addEventListener('beforeprint', function () {
    document.documentElement.style.setProperty('--paper-zoom', '1');
    fitAll();
  });
  window.addEventListener('afterprint', function () { fit(); fitAll(); });

  if (/[?&]print=1/.test(location.search)) {
    fontsReady.then(function () { fitAll(); setTimeout(function () { window.print(); }, 300); });
  }
})();
