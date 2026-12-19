/* =============================================================
   ثبت‌نام شاگرد در باشگاه: دوره، تاریخ، مربی، شهریه و سهم‌ها
   مربی پیشنهادی = کم‌بارترین مربی (کمترین شاگرد منتظر، بعد کمترین شاگرد فعال)
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, $$ = GP.$$, fa = GP.fa, esc = GP.esc, icon = GP.icon;
  var g = GP.gym(), s = g.settings;

  var f = { sex: 'مرد', plan: 'm1', coach: 0, paid: true, method: g.methods[0], priceTouched: false };
  $('#gym-name').textContent = s.name;

  /* ---- دوره‌ها ---- */
  $('#r-plans').innerHTML = s.plans.map(function (p) {
    return '<button class="plan-pick" type="button" data-plan="' + p.id + '"><b>' + esc(p.label) + '</b><span>' + GP.moneyShort(p.price) + '</span></button>';
  }).join('');

  /* ---- مربی‌ها، کم‌بارترین اول ---- */
  var coaches = g.coaches.filter(function (c) { return c.status === 'active'; }).map(function (c) {
    return { c: c, st: GP.gCoachStats(c) };
  }).sort(function (a, b) { return (a.st.waiting - b.st.waiting) || (a.st.active - b.st.active); });
  f.coach = coaches[0].c.id;
  /* از صفحه‌ی مربی: register.html?coach=2 */
  var qc = +(new URLSearchParams(location.search).get('coach') || 0);
  if (coaches.some(function (x) { return x.c.id === qc; })) f.coach = qc;

  $('#r-coaches').innerHTML = coaches.map(function (x, i) {
    return '<button class="menu__item coach-pick" type="button" data-coach="' + x.c.id + '" role="radio">' +
      GP.gAvatar(x.c, 'avatar--sm') +
      '<span class="grow">' + esc(x.c.name) + (i === 0 ? ' <span class="tag tag--ok">کم‌بارتر</span>' : '') +
      '<small>' + esc(x.c.spec) + ' · ' + fa(x.st.active) + ' شاگرد · ' + fa(x.st.waiting) + ' منتظر</small></span>' +
      '<span class="check">' + icon('check') + '</span></button>';
  }).join('');

  $('#r-method').innerHTML = g.methods.map(function (m, i) {
    return '<button class="chip' + (i === 0 ? ' is-on' : '') + '" type="button" data-method="' + esc(m) + '">' + esc(m) + '</button>';
  }).join('');

  $('#r-start').value = GP.faDigits(GP.GYM_TODAY);

  function price() { return GP.toNum($('#r-price').value); }
  function plan() { return GP.gPlan(f.plan); }

  function sync() {
    $$('[data-plan]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.plan === f.plan); });
    $$('[data-coach]').forEach(function (b) {
      var on = +b.dataset.coach === f.coach;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on);
    });
    if (!f.priceTouched) $('#r-price').value = fa(plan().price, 0);

    var start = GP.toEn($('#r-start').value).trim();
    var okDate = GP.jValid(start);
    $('#r-start').classList.toggle('is-invalid', !okDate);
    $('#r-end').innerHTML = okDate ? 'تا ' + GP.jLabel(GP.jAddMonths(start, plan().months)) : '<span class="tone-danger">تاریخ مثل ۱۴۰۵/۰۹/۲۵</span>';

    var pr = price(), diff = plan().price - pr;
    $('#r-price-hint').textContent = diff > 0 ? 'تخفیف ' + GP.money(diff) + ' از قیمت دوره' : diff < 0 ? 'بیشتر از قیمت دوره' : 'قیمت دوره از تنظیمات باشگاه';

    var c = GP.gCoach(f.coach), cs = Math.round(pr * c.split / 100);
    $('#r-split').innerHTML =
      '<div class="split-bar"><span style="width:' + c.split + '%"></span></div>' +
      '<div class="split-box__row"><span>' + GP.gAvatar(c, 'avatar--sm') + 'سهم ' + esc(c.name) + ' <small>' + fa(c.split) + '٪</small></span><b>' + GP.money(cs) + '</b></div>' +
      '<div class="split-box__row"><span><span class="avatar avatar--sm gym-mark">' + icon('home') + '</span>سهم باشگاه <small>' + fa(100 - c.split) + '٪</small></span><b>' + GP.money(pr - cs) + '</b></div>' +
      (f.paid ? '' : '<p class="hint tone-warn mt-2">تا پرداخت نشود، در فهرست «بدهکار» می‌ماند و در تسویه‌ی مربی حساب نمی‌شود.</p>');
    $('#r-method').hidden = !f.paid;
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-plan]'))) { f.plan = b.dataset.plan; f.priceTouched = false; sync(); }
    else if ((b = e.target.closest('[data-coach]'))) { f.coach = +b.dataset.coach; sync(); }
    else if ((b = e.target.closest('#r-sex .seg__btn'))) {
      f.sex = b.dataset.v;
      $$('#r-sex .seg__btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
    } else if ((b = e.target.closest('#r-paid .seg__btn'))) {
      f.paid = b.dataset.v === '1';
      $$('#r-paid .seg__btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      sync();
    } else if ((b = e.target.closest('[data-method]'))) { f.method = b.dataset.method; }
    else if (e.target.closest('#r-save')) save();
  });
  $('#r-price').addEventListener('input', function () { f.priceTouched = true; sync(); });
  $('#r-price').addEventListener('blur', function () { if (price()) $('#r-price').value = fa(price(), 0); });
  $('#r-start').addEventListener('input', sync);

  function bad(sel, msg) { var el = $(sel); el.classList.add('is-invalid'); el.focus(); GP.toast(msg); return false; }
  $$('#r-name, #r-phone').forEach(function (el) { el.addEventListener('input', function () { el.classList.remove('is-invalid'); }); });

  function save() {
    var name = $('#r-name').value.trim();
    var phone = GP.toEn($('#r-phone').value).replace(/\D/g, '');
    var start = GP.toEn($('#r-start').value).trim();
    if (!name) return bad('#r-name', 'نام شاگرد را بنویسید');
    if (!/^09\d{9}$/.test(phone)) return bad('#r-phone', 'شماره موبایل ۱۱ رقمی و با ۰۹ شروع می‌شود');
    if (!GP.jValid(start)) return bad('#r-start', 'تاریخ شروع درست نیست');
    if (!price()) return bad('#r-price', 'شهریه را بنویسید');

    var id = GP.gNextId(g.members), p = plan();
    g.members.push({
      id: id, name: name, phone: phone.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3'), sex: f.sex, tone: (id % 5) + 1,
      coachId: f.coach, plan: p.id, start: start, end: GP.jAddMonths(start, p.months), prog: null
    });
    g.payments.push({ id: GP.gNextId(g.payments), memberId: id, coachId: f.coach, plan: p.id, amount: price(),
      date: start, paid: f.paid, method: f.paid ? f.method : '', kind: 'new' });
    GP.gymSave();
    var c = GP.gCoach(f.coach);
    GP.flash(name + ' ثبت شد' + ($('#r-sms').checked ? ' · پیامک برای شاگرد و ' + c.name + ' رفت' : ''));
    location.href = 'members.html';
  }

  sync();
})();
