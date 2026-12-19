/* =============================================================
   پنل باشگاه — داده‌ی نمونه، ذخیره و کمک‌تابع‌های مشترک
   ساختار داده آماده‌ی بک‌اند است:
     coach   { id, name, phone, spec, tone, split (درصد سهم مربی), status: active|invited, renewRate }
     member  { id, name, phone, sex, tone, coachId, plan, start, end, prog (تاریخ تحویل برنامه یا null) }
     payment { id, memberId, coachId, plan, amount, date, paid, method, kind: new|renew }
   تاریخ‌ها شمسی و به شکل «1405/09/25» (رقم لاتین) نگه داشته می‌شوند.
   باشگاه محتوای برنامه را نمی‌بیند؛ فقط این‌که برنامه تحویل شده یا نه.
   ============================================================= */
(function () {
  var GP = window.GP, fa = GP.fa;

  var KEY = 'gp-gym-v1';
  var SEED_DAY = '1405/09/25';   // داده‌ی نمونه برای این روز نوشته شده و با امروز واقعی جابه‌جا می‌شود

  /* امروز به شمسی (اگر مرورگر تقویم فارسی نداشت، همان روز نمونه) */
  GP.GYM_TODAY = (function () {
    try {
      var p = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
      var get = function (t) { return p.find(function (x) { return x.type === t; }).value.replace(/\D/g, ''); };
      var v = get('year') + '/' + get('month') + '/' + get('day');
      return /^\d{4}\/\d{2}\/\d{2}$/.test(v) ? v : SEED_DAY;
    } catch (e) { return SEED_DAY; }
  })();

  var SEED = {
    settings: {
      name: 'باشگاه آرنا',
      phone: '021 2233 4455',
      address: 'تهران، سعادت‌آباد، خیابان سرو',
      split: 50,          // سهم پیش‌فرض مربی (٪)
      qcDays: 3,          // بعد از چند روز بی‌برنامه، هشدار کیفیت
      renewDays: 7,       // چند روز مانده به پایان، یادآوری تمدید
      smsWelcome: true,
      smsRenew: true,
      smsCoach: true,
      plans: [
        { id: 'm1', months: 1, label: 'یک‌ماهه',  price: 1800000 },
        { id: 'm3', months: 3, label: 'سه‌ماهه',  price: 4800000 },
        { id: 'm6', months: 6, label: 'شش‌ماهه', price: 8700000 }
      ]
    },
    coaches: [
      { id: 1, name: 'رضا کاظمی',   phone: '0912 111 2233', spec: 'بدنسازی و تغذیه',   tone: 1, split: 50, status: 'active',  renewRate: 74 },
      { id: 2, name: 'نیلوفر امینی', phone: '0935 444 1290', spec: 'فیتنس بانوان',       tone: 2, split: 60, status: 'active',  renewRate: 81 },
      { id: 3, name: 'بهزاد صالحی', phone: '0919 230 7788', spec: 'قدرتی و کراس‌فیت',   tone: 3, split: 50, status: 'active',  renewRate: 58 },
      { id: 4, name: 'سینا رحیمی',  phone: '0901 765 4321', spec: 'حرکات اصلاحی',       tone: 5, split: 50, status: 'invited', renewRate: 0 }
    ],
    members: [
      { id: 1,  name: 'علی رضایی',     phone: '0912 345 6789', sex: 'مرد', tone: 1, coachId: 1, plan: 'm3', start: '1405/07/15', prog: '1405/07/16' },
      { id: 2,  name: 'سارا محمدی',    phone: '0935 221 4408', sex: 'زن',  tone: 2, coachId: 2, plan: 'm1', start: '1405/08/30', prog: '1405/09/01' },
      { id: 3,  name: 'محمد کریمی',    phone: '0919 884 1203', sex: 'مرد', tone: 4, coachId: 1, plan: 'm3', start: '1405/06/28', prog: '1405/06/29' },
      { id: 4,  name: 'نگار احمدی',    phone: '0901 455 7781', sex: 'زن',  tone: 3, coachId: 1, plan: 'm1', start: '1405/09/22', prog: null },
      { id: 5,  name: 'امیر حسینی',    phone: '0912 760 3314', sex: 'مرد', tone: 5, coachId: 3, plan: 'm1', start: '1405/08/27', prog: '1405/08/28' },
      { id: 6,  name: 'مریم صادقی',    phone: '0936 109 5520', sex: 'زن',  tone: 2, coachId: 2, plan: 'm1', start: '1405/09/23', prog: null },
      { id: 7,  name: 'حسین نوری',     phone: '0912 902 6417', sex: 'مرد', tone: 3, coachId: 1, plan: 'm3', start: '1405/07/05', prog: '1405/07/06' },
      { id: 8,  name: 'زهرا جعفری',    phone: '0902 337 8860', sex: 'زن',  tone: 4, coachId: 2, plan: 'm1', start: '1405/09/10', prog: '1405/09/11' },
      { id: 9,  name: 'پریسا کامرانی', phone: '0938 412 7765', sex: 'زن',  tone: 1, coachId: 2, plan: 'm1', start: '1405/09/19', prog: null },
      { id: 10, name: 'رضا توکلی',     phone: '0912 650 1122', sex: 'مرد', tone: 2, coachId: 3, plan: 'm6', start: '1405/06/01', prog: '1405/06/03' },
      { id: 11, name: 'فاطمه نادری',   phone: '0935 870 2214', sex: 'زن',  tone: 5, coachId: 2, plan: 'm1', start: '1405/08/10', prog: '1405/08/11' },
      { id: 12, name: 'کامران شریفی',  phone: '0919 301 4458', sex: 'مرد', tone: 4, coachId: 3, plan: 'm1', start: '1405/09/18', prog: null },
      { id: 13, name: 'الهام رستمی',   phone: '0901 225 9087', sex: 'زن',  tone: 3, coachId: 2, plan: 'm3', start: '1405/09/02', prog: '1405/09/04' },
      { id: 14, name: 'مهدی یزدانی',   phone: '0912 118 6640', sex: 'مرد', tone: 1, coachId: 1, plan: 'm1', start: '1405/08/20', prog: '1405/08/21' },
      { id: 15, name: 'شیما اکبری',    phone: '0936 552 0713', sex: 'زن',  tone: 5, coachId: 2, plan: 'm3', start: '1405/09/05', prog: '1405/09/06' },
      { id: 16, name: 'آرش فرهادی',    phone: '0919 774 3302', sex: 'مرد', tone: 2, coachId: 3, plan: 'm1', start: '1405/09/24', prog: null }
    ],
    unpaid: [8, 16],                  // شاگردانی که شهریه‌ی دوره‌ی فعلی را نداده‌اند
    methods: ['کارت‌خوان', 'کارت به کارت', 'نقدی'],
    settled: {},
    reminded: {},
    nudged: {}
  };

  /* ---------- تاریخ شمسی ساده (برای نمونه؛ سال کبیسه نادیده) ---------- */
  function parts(s) { return String(s).split('/').map(Number); }
  function mlen(m) { return m <= 6 ? 31 : m <= 11 ? 30 : 29; }
  function dayNo(s) {
    var p = parts(s);
    return p[0] * 365 + (p[1] <= 6 ? (p[1] - 1) * 31 : 186 + (p[1] - 7) * 30) + p[2];
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  GP.jAddMonths = function (s, n) {
    var p = parts(s), y = p[0], m = p[1] + n;
    while (m > 12) { m -= 12; y++; }
    return y + '/' + pad(m) + '/' + pad(Math.min(p[2], mlen(m)));
  };
  GP.jDiff = function (a, b) { return dayNo(a) - dayNo(b); };   // a − b به روز
  GP.jAddDays = function (s, n) {
    var x = dayNo(s) + n, y = Math.floor((x - 1) / 365), r = x - y * 365, m, d;
    if (r <= 186) { m = Math.ceil(r / 31); d = r - (m - 1) * 31; }
    else { r -= 186; m = 7 + Math.floor((r - 1) / 30); d = r - (m - 7) * 30; }
    return y + '/' + pad(m) + '/' + pad(d);
  };
  /* همه‌ی تاریخ‌های داده را n روز جابه‌جا می‌کند تا نمونه همیشه «امروزی» بماند */
  function shift(st, n) {
    if (!n) return;
    st.members.forEach(function (m) {
      m.start = GP.jAddDays(m.start, n); m.end = GP.jAddDays(m.end, n);
      if (m.prog) m.prog = GP.jAddDays(m.prog, n);
    });
    st.payments.forEach(function (p) { p.date = GP.jAddDays(p.date, n); });
  }
  GP.jValid = function (s) {
    var p = parts(GP.toEn(s));
    return p.length === 3 && p[0] > 1300 && p[1] >= 1 && p[1] <= 12 && p[2] >= 1 && p[2] <= mlen(p[1]);
  };
  var MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  GP.jMonthName = function (m) { return MONTHS[+m - 1]; };
  GP.jLabel = function (s) { var p = parts(s); return fa(p[2]) + ' ' + MONTHS[p[1] - 1]; };
  GP.jFa = function (s) { return GP.faDigits(s); };

  GP.toEn = function (s) {
    return String(s == null ? '' : s).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace('٫', '.');
  };
  GP.toNum = function (s) { return +GP.toEn(s).replace(/[^\d.]/g, '') || 0; };

  /* ---------- پول ---------- */
  GP.money = function (n) { return fa(Math.round(n), 0) + ' تومان'; };
  GP.moneyShort = function (n) {
    if (n >= 1e6) return fa(n / 1e6, 1) + ' میلیون';
    if (n >= 1e3) return fa(Math.round(n / 1e3), 0) + ' هزار';
    return fa(n, 0);
  };

  /* ---------- ذخیره ---------- */
  function build() {
    var st = GP.clone(SEED), pid = 1;
    st.payments = [];
    st.members.forEach(function (m) {
      var plan = st.settings.plans.find(function (p) { return p.id === m.plan; });
      m.end = GP.jAddMonths(m.start, plan.months);
      st.payments.push({
        id: pid++, memberId: m.id, coachId: m.coachId, plan: m.plan, amount: plan.price, date: m.start,
        paid: st.unpaid.indexOf(m.id) < 0, method: st.methods[m.id % 3], kind: m.id % 4 === 0 ? 'renew' : 'new'
      });
    });
    delete st.unpaid;
    st.day = SEED_DAY;
    return st;
  }
  var cache;
  GP.gym = function () {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(KEY)); } catch (e) { cache = null; }
    var fresh = !cache || !cache.members;
    if (fresh) cache = build();
    if (cache.day !== GP.GYM_TODAY) {
      shift(cache, GP.jDiff(GP.GYM_TODAY, cache.day || SEED_DAY));
      cache.day = GP.GYM_TODAY;
      GP.gymSave();
    }
    if (fresh) {
      /* ماه قبل با همه تسویه شده؛ ماه جاری هنوز نه */
      var pm = +GP.GYM_TODAY.slice(5, 7) - 1 || 12;
      cache.settled = {};
      cache.coaches.forEach(function (c) { cache.settled[c.id + '-' + pad(pm)] = true; });
    }
    return cache;
  };
  GP.gymSave = function () { try { localStorage.setItem(KEY, JSON.stringify(GP.gym())); } catch (e) {} };
  GP.gymReset = function () { cache = null; try { localStorage.removeItem(KEY); } catch (e) {} };

  GP.gCoach = function (id) { return GP.gym().coaches.find(function (c) { return c.id === +id; }); };
  GP.gMember = function (id) { return GP.gym().members.find(function (m) { return m.id === +id; }); };
  GP.gPlan = function (id) { return GP.gym().settings.plans.find(function (p) { return p.id === id; }); };
  GP.gNextId = function (list) { return list.reduce(function (a, x) { return Math.max(a, x.id); }, 0) + 1; };

  /* وضعیت شاگرد از روی تاریخ‌ها و پرداخت (نه ذخیره‌شده) */
  GP.gState = function (m) {
    var g = GP.gym(), s = g.settings, today = GP.GYM_TODAY;
    var left = GP.jDiff(m.end, today);
    var since = GP.jDiff(today, m.start);
    var debt = g.payments.some(function (p) { return p.memberId === m.id && !p.paid; });
    var r = { left: left, since: since, debt: debt, tags: [] };
    if (left < 0) r.key = 'expired';
    else if (!m.prog) r.key = since >= s.qcDays ? 'late' : 'waiting';
    else if (left <= s.renewDays) r.key = 'ending';
    else r.key = 'active';
    r.tags.push(r.key === 'late' ? 'waiting late' : r.key);
    if (debt) r.tags.push('debt');
    return r;
  };
  GP.G_STATE = {
    active:  { label: 'فعال',              tone: 'ok' },
    waiting: { label: 'منتظر برنامه',      tone: 'accent' },
    late:    { label: 'دیر شده',           tone: 'danger' },
    ending:  { label: 'رو به پایان',       tone: 'warn' },
    expired: { label: 'تمام شده',          tone: '' }
  };
  /* متن کوتاه وضعیت با روز */
  GP.gStateText = function (m, st) {
    st = st || GP.gState(m);
    if (st.key === 'expired') return fa(-st.left) + ' روز است تمام شده';
    if (st.key === 'late' || st.key === 'waiting') return st.since ? fa(st.since) + ' روز منتظر برنامه' : 'امروز ثبت‌نام کرد';
    if (st.key === 'ending') return st.left ? fa(st.left) + ' روز مانده' : 'امروز تمام می‌شود';
    return fa(st.left) + ' روز مانده';
  };

  /* آمار مربی */
  GP.gCoachStats = function (c) {
    var g = GP.gym(), list = g.members.filter(function (m) { return m.coachId === c.id; });
    var st = list.map(GP.gState);
    var deliveries = list.filter(function (m) { return m.prog; }).map(function (m) { return Math.max(0, GP.jDiff(m.prog, m.start)); });
    return {
      members: list,
      active: st.filter(function (s) { return s.key !== 'expired'; }).length,
      waiting: st.filter(function (s) { return s.key === 'waiting' || s.key === 'late'; }).length,
      late: st.filter(function (s) { return s.key === 'late'; }).length,
      avgDelivery: deliveries.length ? deliveries.reduce(function (a, b) { return a + b; }, 0) / deliveries.length : 0
    };
  };

  /* پیام بعد از رفتن به صفحه‌ی دیگر (مثلاً بعد از ثبت‌نام) */
  GP.flash = function (msg) { try { sessionStorage.setItem('gp-flash', msg); } catch (e) {} };
  document.addEventListener('DOMContentLoaded', function () {
    var m; try { m = sessionStorage.getItem('gp-flash'); sessionStorage.removeItem('gp-flash'); } catch (e) {}
    if (m) setTimeout(function () { GP.toast(m); }, 250);
  });

  /* ---------- قطعه‌های HTML مشترک ---------- */
  var esc = GP.esc, icon = GP.icon;
  GP.gAvatar = function (p, cls) {
    return '<span class="avatar' + (cls ? ' ' + cls : '') + '" data-tone="' + p.tone + '">' + esc(GP.initials(p.name)) + '</span>';
  };
  GP.gPill = function (st) {
    var d = GP.G_STATE[st.key];
    return '<span class="pill' + (d.tone ? ' pill--' + d.tone : '') + '"><span class="pill__dot"></span>' + d.label + '</span>';
  };
  GP.gMemberRow = function (m, opt) {
    opt = opt || {};
    var st = GP.gState(m), c = GP.gCoach(m.coachId);
    var tone = { late: 'danger', waiting: 'accent', ending: 'warn', expired: 'muted' }[st.key];
    return '<div class="row g-row" role="button" tabindex="0" data-member="' + m.id + '" data-search="' + esc(m.name + ' ' + m.phone + ' ' + GP.toEn(m.phone).replace(/\s/g, '')) + '" data-status="' + st.tags.join(' ') + '" data-coach="' + m.coachId + '">' +
      GP.gAvatar(m) +
      '<span class="row__main"><span class="row__title">' + esc(m.name) + (st.debt ? ' <span class="tag tag--danger">بدهکار</span>' : '') + '</span>' +
      '<span class="row__sub">' + (opt.noCoach ? '' : esc(c ? c.name : 'بدون مربی') + ' · ') +
      '<span class="' + (tone ? 'tone-' + tone : '') + '">' + GP.gStateText(m, st) + '</span></span></span>' +
      '<span class="row__end">' + (opt.end ? opt.end(m, st) : GP.gPill(st)) + '</span>' +
    '</div>';
  };
})();

/* =============================================================
   شیت جزئیات شاگرد (داشبورد و لیست شاگردان)
   باشگاه: تاریخ‌ها، شهریه، مربی و «برنامه تحویل شد یا نه» —
   محتوای برنامه را نمی‌بیند.
   ============================================================= */
(function () {
  var GP = window.GP, fa = GP.fa, esc = GP.esc, icon = GP.icon;
  var cur = null, mode = '', onChange = function () {};

  function sheet() {
    var el = document.getElementById('sheet-member');
    if (el) return el;
    document.body.insertAdjacentHTML('beforeend',
      '<div class="sheet" id="sheet-member" hidden><div class="sheet__panel" role="dialog" aria-modal="true" aria-label="جزئیات شاگرد">' +
      '<div class="sheet__grab"></div><div class="sheet__body" id="gm-body"></div></div></div>');
    el = document.getElementById('sheet-member');
    el.addEventListener('click', onClick);
    el.addEventListener('sheet:close', function () { mode = ''; });
    return el;
  }

  function item(act, ic, title, sub, cls) {
    return '<button class="menu__item' + (cls ? ' ' + cls : '') + '" type="button" data-ma="' + act + '"><span class="row__icon">' + icon(ic) + '</span>' +
      '<span class="grow">' + title + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + icon('chevron-left', 'muted') + '</button>';
  }

  function render() {
    var g = GP.gym(), m = cur, st = GP.gState(m), c = GP.gCoach(m.coachId), plan = GP.gPlan(m.plan);
    var pay = g.payments.filter(function (p) { return p.memberId === m.id; }).pop();
    var h =
      '<div class="gm-head">' + GP.gAvatar(m, 'avatar--lg') +
        '<div class="grow"><div class="gm-head__name">' + esc(m.name) + '</div>' +
        '<a class="gm-head__phone" href="tel:' + esc(GP.toEn(m.phone).replace(/\s/g, '')) + '">' + icon('phone') + GP.faDigits(m.phone) + '</a></div>' +
        GP.gPill(st) +
      '</div>';

    if (mode === 'coach') {
      h += '<div class="sheet__label">مربی جدید ' + esc(m.name) + '</div><div class="menu">' +
        g.coaches.filter(function (x) { return x.status === 'active'; }).map(function (x) {
          var cs = GP.gCoachStats(x);
          return '<button class="menu__item' + (x.id === m.coachId ? ' is-on' : '') + '" type="button" data-ma="set-coach" data-id="' + x.id + '">' +
            GP.gAvatar(x, 'avatar--sm') + '<span class="grow">' + esc(x.name) + '<small>' + fa(cs.active) + ' شاگرد · ' + fa(cs.waiting) + ' منتظر برنامه</small></span>' +
            (x.id === m.coachId ? '<span class="pill">فعلی</span>' : icon('chevron-left', 'muted')) + '</button>';
        }).join('') + '</div>' +
        '<p class="hint mt-3">سابقه و پرداخت‌های قبلی سر جایش می‌ماند؛ از این به بعد شاگرد برای مربی جدید حساب می‌شود.</p>' +
        '<button class="btn btn--ghost btn--block mt-3" type="button" data-ma="back">انصراف</button>';
    } else if (mode === 'renew') {
      var from = st.left >= 0 ? m.end : GP.GYM_TODAY;
      h += '<div class="sheet__label">تمدید از ' + GP.jLabel(from) + '</div><div class="plan-picks">' +
        g.settings.plans.map(function (p) {
          return '<button class="plan-pick' + (p.id === m.plan ? ' is-on' : '') + '" type="button" data-ma="pick-plan" data-id="' + p.id + '">' +
            '<b>' + esc(p.label) + '</b><span>' + GP.moneyShort(p.price) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="seg mt-3" id="gm-paid"><button class="seg__btn is-on" type="button" data-ma="paid" data-v="1">' + icon('check') + 'پرداخت شد</button>' +
        '<button class="seg__btn" type="button" data-ma="paid" data-v="0">بعداً می‌پردازد</button></div>' +
        '<div class="row-flex mt-4"><button class="btn btn--ghost grow" type="button" data-ma="back">انصراف</button>' +
        '<button class="btn btn--primary grow" type="button" data-ma="do-renew">' + icon('refresh') + 'تمدید</button></div>';
    } else {
      h += '<div class="gm-grid">' +
          '<div><small>مربی</small><b>' + esc(c ? c.name : '—') + '</b></div>' +
          '<div><small>دوره</small><b>' + esc(plan ? plan.label : '') + '</b></div>' +
          '<div><small>شروع</small><b>' + GP.jLabel(m.start) + '</b></div>' +
          '<div><small>پایان</small><b class="' + (st.key === 'ending' ? 'tone-warn' : st.key === 'expired' ? 'tone-danger' : '') + '">' + GP.jLabel(m.end) + '</b></div>' +
          '<div><small>شهریه</small><b>' + (pay ? GP.money(pay.amount) : '—') + '</b></div>' +
          '<div><small>پرداخت</small><b class="' + (st.debt ? 'tone-danger' : 'tone-ok') + '">' + (st.debt ? 'پرداخت نشده' : 'پرداخت شده · ' + esc(pay ? pay.method : '')) + '</b></div>' +
        '</div>' +
        '<div class="gm-prog' + (m.prog ? '' : st.key === 'late' ? ' gm-prog--late' : ' gm-prog--wait') + '">' + icon(m.prog ? 'check' : 'clock') +
          '<div><b>' + (m.prog ? 'برنامه تحویل شد · ' + GP.jLabel(m.prog) : 'هنوز برنامه‌ای تحویل نشده') + '</b>' +
          '<small>' + (m.prog ? 'شاگرد برنامه‌اش را در پنل خودش می‌بیند. محتوای برنامه فقط بین مربی و شاگرد است.' :
            (st.since ? fa(st.since) + ' روز از ثبت‌نام گذشته' : 'امروز ثبت‌نام کرده') + (st.key === 'late' ? ' — بیشتر از ' + fa(g.settings.qcDays) + ' روز مجاز' : '')) + '</small></div></div>' +
        '<div class="menu mt-4">' +
          (!m.prog && st.key !== 'expired' ? item('nudge', 'bell', 'پیگیری از مربی', g.nudged[m.id] ? 'پیام رفته — دوباره بفرست' : 'به ' + esc(c ? c.name : 'مربی') + ' یادآوری می‌شود') : '') +
          (st.key === 'ending' || st.key === 'expired' ? item('remind', 'send', 'یادآوری تمدید', g.reminded[m.id] ? 'پیامک رفته — دوباره بفرست' : 'پیامک برای شاگرد') : '') +
          (st.debt ? item('pay', 'check', 'ثبت پرداخت', 'شهریه‌ی این دوره دریافت شد') : '') +
          item('renew', 'refresh', 'تمدید دوره', 'دوره‌ی بعد با همین مربی') +
          item('coach', 'users', 'تغییر مربی', '') +
        '</div>';
    }
    document.getElementById('gm-body').innerHTML = h;
  }

  var renewPlan, renewPaid;
  function onClick(e) {
    var b = e.target.closest('[data-ma]');
    if (!b) return;
    var g = GP.gym(), m = cur, a = b.dataset.ma, c = GP.gCoach(m.coachId);
    switch (a) {
      case 'back': mode = ''; render(); break;
      case 'coach': mode = 'coach'; render(); break;
      case 'renew': mode = 'renew'; renewPlan = m.plan; renewPaid = true; render(); break;
      case 'pick-plan':
        renewPlan = b.dataset.id;
        b.parentElement.querySelectorAll('.plan-pick').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        break;
      case 'paid':
        renewPaid = b.dataset.v === '1';
        b.parentElement.querySelectorAll('.seg__btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        break;
      case 'do-renew':
        var p = GP.gPlan(renewPlan), from = GP.gState(m).left >= 0 ? m.end : GP.GYM_TODAY;
        m.plan = p.id; m.start = from; m.end = GP.jAddMonths(from, p.months); m.prog = null;
        g.payments.push({ id: GP.gNextId(g.payments), memberId: m.id, coachId: m.coachId, plan: p.id, amount: p.price,
          date: GP.GYM_TODAY, paid: renewPaid, method: g.methods[0], kind: 'renew' });
        delete g.reminded[m.id];
        done(m.name + ' تا ' + GP.jLabel(m.end) + ' تمدید شد');
        break;
      case 'set-coach':
        var nc = GP.gCoach(b.dataset.id);
        if (nc.id === m.coachId) { mode = ''; render(); break; }
        var old = m.coachId;
        m.coachId = nc.id;
        mode = '';
        GP.gymSave(); render(); onChange();
        GP.undoToast('مربی ' + m.name + ': ' + nc.name, function () { m.coachId = old; GP.gymSave(); render(); onChange(); });
        break;
      case 'nudge':
        g.nudged[m.id] = GP.GYM_TODAY;
        done('به ' + (c ? c.name : 'مربی') + ' یادآوری شد که برنامه‌ی ' + m.name + ' را بنویسد', true);
        break;
      case 'remind':
        g.reminded[m.id] = GP.GYM_TODAY;
        done('پیامک تمدید برای ' + m.name + ' فرستاده شد', true);
        break;
      case 'pay':
        g.payments.forEach(function (p) { if (p.memberId === m.id) p.paid = true; });
        done('پرداخت ' + m.name + ' ثبت شد', true);
        break;
    }
  }
  function done(msg, stay) {
    mode = '';
    GP.gymSave();
    render();
    onChange();
    if (!stay) GP.closeSheet(document.getElementById('sheet-member'));
    GP.toast(msg);
  }

  GP.gOpenMember = function (id, cb) {
    cur = GP.gMember(id);
    if (!cur) return;
    onChange = cb || function () {};
    mode = '';
    var el = sheet();
    render();
    GP.openSheet(el);
  };

  /* هر ردیف data-member در هر صفحه‌ای شیت را باز می‌کند؛ صفحه با رویداد gym:change دوباره رندر می‌کند */
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-member]')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-member]');
    if (!r || e.target.closest('[data-stop]')) return;
    GP.gOpenMember(r.dataset.member, function () { document.dispatchEvent(new CustomEvent('gym:change')); });
  });
})();
