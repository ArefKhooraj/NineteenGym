/* =============================================================
   رندر مشترک برنامه‌ی تمرینی و غذایی
   سازنده‌ی مربی (قابل ویرایش) و پنل شاگرد (فقط‌خواندنی) هر دو از
   همین توابع استفاده می‌کنند تا ظاهر برنامه همه‌جا یکی باشد.
   ============================================================= */
(function () {
  var GP = window.GP;
  var esc = GP.esc, icon = GP.icon, fa = GP.fa;
  var LETTERS = 'ABCDEF';

  /* ---------- تصویر حرکات ----------
     مسیر پوشه‌ی تصاویر از آدرس همین اسکریپت ساخته می‌شود تا از هر عمق صفحه کار کند. */
  var SRC = (document.currentScript && document.currentScript.src) || '';
  var IMG_BASE = SRC.replace(/assets\/js\/program-render\.js.*$/, '') + 'assets/img/exercises/';

  /* frame: 1 = حالت شروع، 2 = اوج حرکت */
  GP.exImg = function (ex, frame) {
    return ex && ex.img ? IMG_BASE + ex.img + '-' + (frame || 2) + '.svg' : '';
  };

  /* تصویر کوچک کنار نام حرکت؛ لمسش پیش‌نمایش بزرگ را باز می‌کند */
  GP.exThumbHTML = function (ex, cls) {
    if (!ex || !(ex.img || ex.ico)) return '';
    var inner = ex.img
      ? '<img src="' + GP.exImg(ex) + '" alt="" loading="lazy" decoding="async">'
      : icon('ex-' + ex.ico);
    return '<span class="ex-thumb' + (ex.img ? '' : ' ex-thumb--ico') + (cls ? ' ' + cls : '') +
      '" data-ex-view="' + ex.id + '" role="button" tabindex="0" aria-label="نمایش حرکت ' + esc(ex.n) + '">' + inner + '</span>';
  };

  function viewSheet() {
    var s = document.getElementById('sheet-ex-view');
    if (s) return s;
    document.body.insertAdjacentHTML('beforeend',
      '<div class="sheet" id="sheet-ex-view" hidden><div class="sheet__panel" role="dialog" aria-modal="true" aria-labelledby="exv-title">' +
      '<div class="sheet__grab"></div><div class="sheet__body" id="exv-body"></div>' +
      '<div class="sheet__foot"><button class="btn btn--block" data-close-sheet>بستن</button></div></div></div>');
    return document.getElementById('sheet-ex-view');
  }

  GP.openExView = function (id) {
    var ex = GP.ex(id);
    if (!ex) return;
    var s = viewSheet();
    var pics = ex.img
      ? '<div class="exv__pics">' +
          '<figure><img src="' + GP.exImg(ex, 1) + '" alt="حالت شروع ' + esc(ex.n) + '"><figcaption>شروع حرکت</figcaption></figure>' +
          '<figure><img src="' + GP.exImg(ex, 2) + '" alt="اوج حرکت ' + esc(ex.n) + '"><figcaption>اوج حرکت</figcaption></figure>' +
        '</div>'
      : '<div class="exv__ico">' + icon('ex-' + ex.ico) + '</div>';
    s.querySelector('#exv-body').innerHTML =
      '<div class="exv__title" id="exv-title">' + esc(ex.n) + '</div>' +
      '<div class="exv__meta"><span class="tag">' + esc(ex.m) + '</span><span>' + esc(ex.g) + '</span></div>' + pics +
      (ex.img ? '<p class="exv__credit">تصویر: Everkinetic · CC BY-SA 4.0</p>' : '');
    GP.openSheet(s);
  };

  /* در فاز capture تا کلیک روی تصویر، ردیف را برای ویرایش باز نکند */
  function onView(e) {
    var t = e.target.closest && e.target.closest('[data-ex-view]');
    if (!t) return;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    GP.openExView(t.getAttribute('data-ex-view'));
  }
  document.addEventListener('click', onView, true);
  document.addEventListener('keydown', onView, true);

  /* ---------- سربرگ مشترک سازنده‌ها (تمرینی / غذایی / مکمل) ----------
     نام شاگرد فقط یک بار در نوار بالا می‌آید؛ زیرش یک خط باریک
     (محدودیت، هدف، BMI) که لمسش جزئیات کامل را در شیت باز می‌کند.
     هدف: فضای کار روی گوشی بیشتر شود. */
  GP.builderHeader = function (student, prog, kind) {
    var v = GP.bmi(student.h, student.w), info = GP.bmiInfo(v);
    var t = document.getElementById('tb-title');
    if (t) t.textContent = student.name;
    var sub = document.getElementById('tb-sub');
    if (sub) sub.textContent = kind + ' · ' + prog.period.title;

    var strip = document.getElementById('who');
    if (!strip) return;
    strip.className = 'ctx';
    strip.setAttribute('role', 'button');
    strip.setAttribute('tabindex', '0');
    strip.setAttribute('aria-label', 'مشخصات و محدودیت شاگرد');
    strip.innerHTML =
      (student.limit ? '<span class="ctx__chip ctx__chip--danger">' + icon('alert') + esc(student.limit) + '</span>' : '') +
      '<span class="ctx__chip">' + esc(student.goal) + '</span>' +
      '<span class="ctx__chip">' + fa(student.h) + ' سانت · ' + fa(student.w) + ' کیلو</span>' +
      '<span class="ctx__chip ctx__chip--' + info.tone + '">BMI ' + fa(v) + '</span>' +
      '<span class="ctx__more">' + icon('chevron-down') + '</span>';

    if (!document.getElementById('sheet-who')) {
      document.body.insertAdjacentHTML('beforeend',
        '<div class="sheet" id="sheet-who" hidden><div class="sheet__panel" role="dialog" aria-modal="true" aria-label="مشخصات شاگرد">' +
        '<div class="sheet__grab"></div><div class="sheet__body">' +
          '<div class="who"><span class="avatar avatar--lg" data-tone="' + student.tone + '">' + esc(GP.initials(student.name)) + '</span>' +
          '<div class="grow"><div class="who__name">' + esc(student.name) + '</div><div class="who__meta">' + esc(prog.period.title) + '</div></div></div>' +
          (student.limit ? '<div class="callout mb-4">' + icon('alert') + '<div><b>محدودیت:</b> ' + esc(student.limit) + '</div></div>' : '') +
          '<div class="who-grid">' +
            '<div><small>هدف</small><b>' + esc(student.goal) + '</b></div>' +
            '<div><small>سن</small><b>' + fa(student.age) + ' سال</b></div>' +
            '<div><small>قد</small><b>' + fa(student.h) + ' سانت</b></div>' +
            '<div><small>وزن</small><b>' + fa(student.w) + ' کیلو</b></div>' +
            '<div><small>BMI</small><b>' + fa(v) + ' · ' + esc(info.label) + '</b></div>' +
          '</div>' +
        '</div><div class="sheet__foot">' +
          '<a class="btn btn--secondary grow" href="student.html">' + icon('user') + 'پروفایل شاگرد</a>' +
          '<button class="btn btn--primary grow" data-close-sheet>بستن</button>' +
        '</div></div></div>');
    }
    if (!strip.dataset.bound) {
      strip.dataset.bound = '1';
      var open = function (e) {
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        GP.openSheet('sheet-who');
      };
      strip.addEventListener('click', open);
      strip.addEventListener('keydown', open);
    }
  };

  GP.dayMeta = function (d) {
    var f = d.fasted && d.fasted.length ? ' + ناشتا' : '';
    if (d.rest) return 'استراحت' + f;
    if (!d.items.length) return f ? 'فقط ناشتا' : 'خالی';
    return fa(d.items.length) + ' حرکت' + f;
  };

  /* بخش «صبح ناشتا» فقط‌خواندنی، برای پنل شاگرد */
  GP.fastedHTML = function (d) {
    if (!d.fasted || !d.fasted.length) return '';
    return '<section class="fasted"><div class="fasted__head">' + icon('sunrise') + 'صبح ناشتا <small>قبل از صبحانه</small></div>' +
      '<div class="ex-list">' + GP.blocksHTML(d.fasted, { readonly: true }) + '</div></section>';
  };

  /* o: { readonly, selecting, picked: [] } */
  GP.exRowHTML = function (it, i, label, o) {
    o = o || {};
    var ex = GP.ex(it.ex) || { n: 'حرکت حذف‌شده', m: '', g: '' };
    var on = o.picked && o.picked.indexOf(i) >= 0;

    var lead = o.selecting
      ? '<span class="check' + (on ? ' is-on' : '') + '">' + icon('check') + '</span>'
      : '<span class="ex__idx">' + label + '</span>';

    var meta = (o.readonly ? '<span class="tag">' + esc(ex.m) + '</span>' : '') + '<span>' + esc(ex.g) + '</span>' +
      (it.rest ? '<span>' + icon('clock') + GP.restLabel(it.rest) + '</span>' : '');

    var note = it.note ? '<div class="ex__note">' + icon('zap') + esc(it.note) + '</div>' : '';

    var attrs = o.readonly
      ? 'class="ex ex--readonly"'
      : 'class="ex' + (on ? ' is-picked' : '') + '" data-i="' + i + '" role="button" tabindex="0"';

    return '<div ' + attrs + '>' + lead + (o.selecting ? '' : GP.exThumbHTML(ex)) +
      '<div class="ex__body"><div class="ex__name">' + esc(ex.n) + '</div><div class="ex__meta">' + meta + '</div>' + note + '</div>' +
      GP.doseHTML(it) + '</div>';
  };

  GP.supersetName = function (n) { return n === 2 ? 'سوپرست' : n === 3 ? 'تری‌ست' : 'جاینت‌ست'; };

  GP.blocksHTML = function (items, o) {
    o = o || {};
    return GP.blocks(items).map(function (b, bi) {
      var no = fa(bi + 1);
      if (!GP.isSuperset(b)) return GP.exRowHTML(b.items[0].it, b.items[0].i, no, o);

      var head = '<header class="ss__head">' + icon('link') + GP.supersetName(b.items.length) + ' ' + no +
        '<span class="muted ellipsis">· پشت سر هم، بدون استراحت</span>' +
        (o.readonly || o.selecting ? '' : '<button class="ss__unlink" data-unlink="' + b.ss + '">جدا کن</button>') +
        '</header>';

      return '<section class="ss">' + head + b.items.map(function (x, k) {
        return GP.exRowHTML(x.it, x.i, LETTERS[k] || '', o);
      }).join('') + '</section>';
    }).join('');
  };

  /* ---------- غذا ---------- */
  GP.foodRowHTML = function (it, mi, ii, readonly) {
    var f = GP.food(it.f) || { n: '—' };
    var m = GP.macros(it);
    var g = GP.grams(it);
    var eq = it.u !== 'گرم' ? '<span class="muted">≈ ' + fa(g, 0) + ' گرم</span>' : '';
    var tag = readonly ? 'div' : 'button';
    return '<' + tag + ' class="food"' + (readonly ? '' : ' data-food="' + mi + ':' + ii + '"') + '>' +
      '<div class="food__body"><div class="food__name">' + esc(f.n) + '</div>' +
      '<div class="food__amt">' + GP.amountLabel(it) + eq + '</div></div>' +
      '<div class="food__end"><div class="food__kcal">' + fa(m.cal, 0) + ' <small class="muted tiny">کالری</small></div>' +
      '<div class="food__mpc"><span style="--c:var(--c-protein)">' + fa(m.p, 0) + '</span><span style="--c:var(--c-carb)">' + fa(m.c, 0) + '</span><span style="--c:var(--c-fat)">' + fa(m.f, 0) + '</span></div>' +
      '</div></' + tag + '>';
  };

  /* ---------- مکمل و ویتامین ---------- */
  GP.suppRowHTML = function (it, i, readonly) {
    var s = GP.supp(it.s) || { n: 'مورد حذف‌شده', t: 'supp' };
    var times = GP.sortTimes(it.t).map(function (t) {
      return '<span class="tchip' + (GP.isFasted(t) ? ' tchip--fasted' : '') + '">' + icon(GP.isFasted(t) ? 'sunrise' : 'clock') + esc(t) + '</span>';
    }).join('');
    var tag = readonly ? 'div' : 'button';
    return '<' + tag + ' class="sp"' + (readonly ? '' : ' data-sp="' + i + '"') + '>' +
      '<span class="row__icon' + (s.t === 'vit' ? ' row__icon--info' : ' row__icon--accent') + '">' + icon(s.t === 'vit' ? 'shield' : 'pill') + '</span>' +
      '<span class="sp__body"><span class="sp__name">' + esc(s.n) + '</span>' +
      '<span class="sp__meta"><b>' + esc(it.d) + '</b>' + (it.fq ? ' · ' + esc(it.fq) : '') + '</span>' +
      '<span class="sp__times">' + times + '</span>' +
      (it.note ? '<span class="sp__note">' + icon('info') + esc(it.note) + '</span>' : '') +
      '</span>' + (readonly ? '' : icon('edit', 'muted')) + '</' + tag + '>';
  };

  /* دو بخش جدا: مکمل‌ها و ویتامین‌ها، هر کدام به ترتیب زمان مصرف */
  GP.suppSectionsHTML = function (supps, o) {
    o = o || {};
    return ['supp', 'vit'].map(function (type) {
      var T = GP.SUPP_TYPES[type];
      var rows = supps.map(function (it, i) { return { it: it, i: i }; })
        .filter(function (x) { var s = GP.supp(x.it.s); return s && s.t === type; })
        .sort(function (a, b) { return GP.suppOrder(a.it, b.it); });
      if (!rows.length && o.readonly) return '';
      var body = rows.length
        ? '<div class="sp-list">' + rows.map(function (x) { return GP.suppRowHTML(x.it, x.i, o.readonly); }).join('') + '</div>'
        : '<button class="sp-empty" data-sp-open="' + type + '">' + icon('plus') + '<span><b>افزودن ' + T.one + '</b><small>' + T.ex + '</small></span></button>';
      return '<section class="sp-section">' +
        '<div class="section-head"><h2>' + icon(T.icon) + T.name + (rows.length ? ' <span class="chip__count">' + fa(rows.length) + '</span>' : '') + '</h2>' +
        (o.readonly || !rows.length ? '' : '<button class="btn btn--ghost btn--sm" data-sp-open="' + type + '">' + icon('plus') + 'افزودن</button>') +
        '</div>' + body + '</section>';
    }).join('');
  };

  /* نوار هدف کالری و ماکرو — بالای سازنده‌ی غذایی و پنل شاگرد */
  GP.fuelHTML = function (total, targets) {
    var pct = function (v, t) { return t ? Math.min(100, v / t * 100) : 0; };
    var left = targets.cal - total.cal;
    var macro = function (cls, name, v, t, bar) {
      return '<div class="macro macro--' + cls + '"><div class="macro__top"><span class="macro__name">' + name + '</span>' +
        '<span class="macro__val">' + fa(v, 0) + '<small>/' + fa(t, 0) + 'g</small></span></div>' +
        '<div class="bar bar--' + bar + (v > t * 1.05 ? ' is-over' : '') + '"><i style="--v:' + pct(v, t) + '%"></i></div></div>';
    };
    return '<div class="fuel__top">' +
      '<div class="fuel__kcal"><b>' + fa(total.cal, 0) + '</b><span>از ' + fa(targets.cal, 0) + ' کالری</span></div>' +
      '<div class="fuel__left' + (left < 0 ? ' is-over' : '') + '">' +
      (left >= 0 ? '<b>' + fa(left, 0) + '</b> مانده' : '<b>' + fa(-left, 0) + '</b> بیشتر از هدف') + '</div></div>' +
      '<div class="bar' + (left < -targets.cal * 0.05 ? ' is-over' : '') + '"><i style="--v:' + pct(total.cal, targets.cal) + '%"></i></div>' +
      '<div class="macros3">' +
      macro('p', 'پروتئین', total.p, targets.p, 'protein') +
      macro('c', 'کربو', total.c, targets.c, 'carb') +
      macro('f', 'چربی', total.f, targets.f, 'fat') +
      '</div>';
  };
})();
