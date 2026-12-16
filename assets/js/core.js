/* =============================================================
   هسته: توابع خالص و مشترک
   قالب‌بندی عدد فارسی، BMI، ماکرو، گروه‌بندی سوپرست، ذخیره‌ی دمو.
   هیچ تابعی در این فایل به DOM دست نمی‌زند.
   ============================================================= */
(function () {
  var GP = window.GP;

  /* ---------- متن و عدد ---------- */
  var FA = '۰۱۲۳۴۵۶۷۸۹';

  GP.faDigits = function (s) {
    return String(s == null ? '' : s).replace(/[0-9]/g, function (d) { return FA[d]; });
  };

  GP.fa = function (n, digits) {
    return Number(n || 0).toLocaleString('fa-IR', { maximumFractionDigits: digits == null ? 1 : digits });
  };

  GP.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  GP.icon = function (name, cls) {
    return '<svg class="i ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  };

  /* حروف اول نام — با نیم‌فاصله تا حروف فارسی به هم نچسبند */
  GP.initials = function (name) {
    var p = String(name).trim().split(/\s+/);
    return p.length > 1 ? p[0][0] + '‌' + p[p.length - 1][0] : p[0][0];
  };

  /* جست‌وجوی فارسی: ی/ک عربی، نیم‌فاصله و فاصله نادیده گرفته می‌شوند */
  GP.norm = function (s) {
    return String(s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\s‌‌-]/g, '').toLowerCase();
  };

  GP.restLabel = function (sec) {
    if (!sec) return '';
    if (sec <= 90) return GP.fa(sec) + ' ثانیه';
    return GP.fa(sec / 60) + ' دقیقه';
  };
  GP.restShort = function (sec) {
    if (!sec) return 'بدون';
    if (sec <= 90) return GP.fa(sec) + ' ثانیه';
    return GP.fa(sec / 60) + ' دقیقه';
  };

  /* ---------- تاریخ ---------- */
  /* ایندکس روز هفته‌ی ایرانی: شنبه = ۰ */
  GP.todayIdx = function () { return (new Date().getDay() + 1) % 7; };

  GP.todayLabel = function () {
    try {
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    } catch (e) { return ''; }
  };

  /* ---------- شاگرد و BMI ---------- */
  GP.student = function (id) { return GP.STUDENTS.find(function (s) { return s.id === +id; }); };

  GP.bmi = function (h, w) { var m = h / 100; return Math.round(w / (m * m) * 10) / 10; };

  GP.bmiInfo = function (v) {
    var pos = Math.max(2, Math.min(98, (v - 15) / 25 * 100));   // مقیاس ۱۵ تا ۴۰
    if (v < 18.5) return { label: 'کمبود وزن', tone: 'info', pos: pos };
    if (v < 25)   return { label: 'نرمال', tone: 'ok', pos: pos };
    if (v < 30)   return { label: 'اضافه وزن', tone: 'warn', pos: pos };
    return { label: 'چاقی', tone: 'danger', pos: pos };
  };

  /* بازه‌ی وزن سالم (BMI ۱۸٫۵ تا ۲۴٫۹) */
  GP.healthyRange = function (h) {
    var m2 = Math.pow(h / 100, 2);
    return [Math.round(18.5 * m2), Math.round(24.9 * m2)];
  };

  /* کالری پیشنهادی: میفلین-سنت جئور × فعالیت متوسط، با تعدیل بر اساس هدف */
  GP.suggestTargets = function (s) {
    var bmr = 10 * s.w + 6.25 * s.h - 5 * s.age + (s.sex === 'زن' ? -161 : 5);
    var tdee = bmr * 1.55;
    var adj = /کاهش/.test(s.goal) ? -500 : /افزایش|حجم/.test(s.goal) ? 350 : 0;
    var cal = Math.round((tdee + adj) / 50) * 50;
    var p = Math.round(s.w * 2);
    var f = Math.round(cal * 0.27 / 9);
    var c = Math.max(0, Math.round((cal - p * 4 - f * 9) / 4));
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), adj: adj, cal: cal, p: p, c: c, f: f };
  };

  /* ---------- حرکات ---------- */
  GP.ex = function (id) { return GP.EXERCISES.find(function (e) { return e.id === +id; }); };

  /* حرکات پشت‌سرهم با ss یکسان، یک بلوک سوپرست می‌سازند */
  GP.blocks = function (items) {
    var out = [];
    items.forEach(function (it, i) {
      var last = out[out.length - 1];
      if (it.ss != null && last && last.ss === it.ss) last.items.push({ it: it, i: i });
      else out.push({ ss: it.ss, items: [{ it: it, i: i }] });
    });
    return out;
  };
  GP.isSuperset = function (b) { return b.ss != null && b.items.length > 1; };

  /* عضو تنهامانده‌ی یک سوپرست دیگر سوپرست نیست */
  GP.normalize = function (items) {
    GP.blocks(items).forEach(function (b) {
      if (b.items.length < 2) b.items.forEach(function (x) { x.it.ss = null; });
    });
  };

  /* نمایش «۴ × ۱۲» — امضای بصری اپ.
     تکرار عددی: ست × تکرار. هرمی: ست + توالی. متنی (۲۰ دقیقه، تا ناتوانی): متن. */
  GP.doseHTML = function (it) {
    var reps = GP.faDigits(it.reps || '—');
    var isNum = /^[۰-۹]+$/.test(reps);
    if (isNum) {
      return '<div class="dose"><b>' + GP.fa(it.sets) + '</b><i>×</i><b>' + reps + '</b></div>';
    }
    if (+it.sets <= 1) {
      return '<div class="dose dose--text"><b>' + GP.esc(reps) + '</b></div>';
    }
    /* توالی هرمی (۱۲-۱۰-۸-۶) راست‌به‌چپ خوانده می‌شود: اولین عدد سمت راست */
    return '<div class="dose dose--stack"><span><b>' + GP.fa(it.sets) + '</b> ست</span><small>' + GP.esc(reps) + '</small></div>';
  };

  /* متن ساده برای PDF و جاهای کم‌جا */
  GP.doseText = function (it) {
    var reps = GP.faDigits(it.reps || '—');
    if (/^[۰-۹]+$/.test(reps)) return GP.fa(it.sets) + ' × ' + reps;
    if (+it.sets <= 1) return reps;
    return GP.fa(it.sets) + ' ست · ' + reps;
  };

  /* ---------- غذا و ماکرو ---------- */
  GP.food = function (id) { return GP.FOODS.find(function (f) { return f.id === +id; }); };

  GP.unitGrams = function (food, unit) {
    var u = food && food.u.find(function (x) { return x[0] === unit; });
    return u ? u[1] : 1;
  };

  GP.grams = function (it) { return (+it.a || 0) * GP.unitGrams(GP.food(it.f), it.u); };

  GP.macros = function (it) {
    var f = GP.food(it.f);
    if (!f) return { cal: 0, p: 0, c: 0, f: 0 };
    var k = GP.grams(it) / 100;
    return { cal: f.m[0] * k, p: f.m[1] * k, c: f.m[2] * k, f: f.m[3] * k };
  };

  GP.sum = function (list) {
    return list.reduce(function (a, m) {
      return { cal: a.cal + m.cal, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f };
    }, { cal: 0, p: 0, c: 0, f: 0 });
  };
  GP.mealMacros = function (meal) { return GP.sum(meal.items.map(GP.macros)); };
  GP.dayMacros = function (meals) { return GP.sum(meals.map(GP.mealMacros)); };

  /* «۶ قاشق غذاخوری» */
  GP.amountLabel = function (it) { return GP.fa(it.a) + ' ' + it.u; };

  /* ---------- ذخیره‌ی دمو ----------
     تغییرات مربی در مرورگر ذخیره می‌شود تا در پنل شاگرد و PDF هم دیده شود. */
  var KEY = 'gp-demo-program-v2';
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  /* فیلدهای تازه را به برنامه‌های قدیمی‌تر اضافه می‌کند */
  function upgrade(p) {
    p.supps = p.supps || [];
    p.customSupps = p.customSupps || [];
    p.days.forEach(function (d) { d.fasted = d.fasted || []; });
    /* مکمل‌های شخصی مربی به کتابخانه اضافه می‌شوند */
    if (GP.SUPPS) p.customSupps.forEach(function (c) { if (!GP.supp(c.id)) GP.SUPPS.push(c); });
    return p;
  }

  GP.clone = clone;
  GP.loadProgram = function () {
    try { var s = localStorage.getItem(KEY); if (s) return upgrade(JSON.parse(s)); } catch (e) {}
    return upgrade(clone(GP.PROGRAM));
  };

  /* ---------- مکمل و ویتامین ---------- */
  GP.supp = function (id) { return (GP.SUPPS || []).find(function (x) { return x.id === id; }); };

  /* ترتیب زمانی: زمان‌های پیش‌فرض به ترتیب روز، زمان‌های دلخواه آخر */
  GP.timeRank = function (t) {
    var i = (GP.SUPP_TIMES || []).indexOf(t);
    return i < 0 ? 99 : i;
  };
  GP.sortTimes = function (list) {
    return list.slice().sort(function (a, b) { return GP.timeRank(a) - GP.timeRank(b); });
  };
  /* ترتیب آیتم‌ها بر اساس اولین زمان مصرفشان */
  GP.suppOrder = function (a, b) {
    var ra = Math.min.apply(null, (a.t.length ? a.t : ['']).map(GP.timeRank));
    var rb = Math.min.apply(null, (b.t.length ? b.t : ['']).map(GP.timeRank));
    return ra - rb;
  };

  /* وعده‌ی «صبح ناشتا» همیشه اولِ روز است */
  GP.isFasted = function (name) { return name === GP.FASTED; };
  GP.saveProgram = function (p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
  };
  GP.resetProgram = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
  };
})();
