/* =============================================================
   مربی‌های باشگاه: کارت عملکرد، سهم از شهریه، دعوت و حذف
   coaches.html#c2 → شیت مربی ۲ باز می‌شود | #invite → شیت دعوت
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, $$ = GP.$$, fa = GP.fa, esc = GP.esc, icon = GP.icon;
  var SPLITS = [40, 50, 60, 70];
  var cur = null, inviteSplit = GP.gym().settings.split;

  function splitChips(val, attr) {
    var list = SPLITS.indexOf(val) < 0 ? SPLITS.concat(val).sort() : SPLITS;
    return list.map(function (v) {
      return '<button class="chip chip--accent' + (v === val ? ' is-on' : '') + '" type="button" ' + attr + '="' + v + '">' + fa(v) + '٪ مربی</button>';
    }).join('');
  }

  function monthShare(c) {
    var g = GP.gym(), month = GP.GYM_TODAY.slice(0, 7);
    return g.payments.filter(function (p) { return p.coachId === c.id && p.paid && p.date.slice(0, 7) === month; })
      .reduce(function (a, p) { return a + p.amount * c.split / 100; }, 0);
  }

  function render() {
    var g = GP.gym();
    var act = g.coaches.filter(function (c) { return c.status === 'active'; }).length;
    $('#count').textContent = fa(act) + ' مربی فعال' + (g.coaches.length > act ? ' · ' + fa(g.coaches.length - act) + ' دعوت در انتظار' : '');
    $('#coach-cards').innerHTML = g.coaches.map(function (c) {
      var cs = GP.gCoachStats(c);
      if (c.status === 'invited') {
        return '<div class="coach-card coach-card--invited">' +
          '<div class="coach-card__head">' + GP.gAvatar(c) + '<div class="grow"><b>' + esc(c.name) + '</b><small>' + GP.faDigits(c.phone) + '</small></div><span class="pill">دعوت شده</span></div>' +
          '<div class="row-flex mt-3"><button class="btn btn--secondary btn--sm grow" type="button" data-resend="' + c.id + '">' + icon('send') + 'ارسال دوباره</button>' +
          '<button class="btn btn--ghost btn--sm" type="button" data-cancel="' + c.id + '">لغو دعوت</button></div></div>';
      }
      return '<button class="coach-card" type="button" data-coach-open="' + c.id + '">' +
        '<span class="coach-card__head">' + GP.gAvatar(c) + '<span class="grow"><b>' + esc(c.name) + '</b><small>' + esc(c.spec) + '</small></span>' +
          (cs.late ? '<span class="pill pill--danger">' + fa(cs.late) + ' دیر</span>' : '<span class="pill pill--ok">' + icon('check') + 'به‌موقع</span>') + '</span>' +
        '<span class="coach-card__stats">' +
          '<span><b>' + fa(cs.active) + '</b>شاگرد</span>' +
          '<span><b class="' + (cs.waiting ? 'tone-accent' : '') + '">' + fa(cs.waiting) + '</b>منتظر</span>' +
          '<span><b>' + fa(cs.avgDelivery, 1) + '</b>روز تا تحویل</span>' +
          '<span><b class="tone-' + (c.renewRate >= 70 ? 'ok' : c.renewRate >= 60 ? 'warn' : 'danger') + '">' + fa(c.renewRate) + '٪</b>تمدید</span>' +
        '</span>' +
        '<span class="coach-card__foot"><span>سهم ' + fa(c.split) + '٪</span><span>این ماه: <b>' + GP.money(monthShare(c)) + '</b></span></span>' +
      '</button>';
    }).join('');
  }

  function openCoach(id) {
    cur = GP.gCoach(id);
    if (!cur || cur.status !== 'active') return;
    renderSheet();
    GP.openSheet('sheet-coach');
  }
  function renderSheet() {
    var c = cur, cs = GP.gCoachStats(c);
    $('#coach-body').innerHTML =
      '<div class="gm-head">' + GP.gAvatar(c, 'avatar--lg') + '<div class="grow"><div class="gm-head__name">' + esc(c.name) + '</div>' +
        '<a class="gm-head__phone" href="tel:' + GP.toEn(c.phone).replace(/\s/g, '') + '">' + icon('phone') + GP.faDigits(c.phone) + '</a></div></div>' +
      '<div class="gm-grid">' +
        '<div><small>شاگرد فعال</small><b>' + fa(cs.active) + '</b></div>' +
        '<div><small>منتظر برنامه</small><b class="' + (cs.late ? 'tone-danger' : '') + '">' + fa(cs.waiting) + (cs.late ? ' (' + fa(cs.late) + ' دیر)' : '') + '</b></div>' +
        '<div><small>میانگین تا تحویل برنامه</small><b>' + fa(cs.avgDelivery, 1) + ' روز</b></div>' +
        '<div><small>نرخ تمدید شاگردان</small><b>' + fa(c.renewRate) + '٪</b></div>' +
      '</div>' +
      '<div class="sheet__label mt-4">سهم مربی از شهریه</div>' +
      '<div class="chips" id="c-split">' + splitChips(c.split, 'data-split') + '</div>' +
      '<p class="hint mt-2">از هر ' + GP.money(1800000) + ': مربی ' + GP.money(1800000 * c.split / 100) + ' · باشگاه ' + GP.money(1800000 * (100 - c.split) / 100) + '. فقط روی ثبت‌نام‌های بعدی اثر دارد.</p>' +
      '<div class="menu mt-4">' +
        '<a class="menu__item" href="members.html#c' + c.id + '"><span class="row__icon">' + icon('users') + '</span><span class="grow">شاگردان ' + esc(c.name) + '<small>' + fa(cs.members.length) + ' نفر با سابقه</small></span>' + icon('chevron-left', 'muted') + '</a>' +
        '<a class="menu__item" href="register.html?coach=' + c.id + '"><span class="row__icon">' + icon('user-plus') + '</span><span class="grow">ثبت‌نام شاگرد برای این مربی</span>' + icon('chevron-left', 'muted') + '</a>' +
        '<button class="menu__item menu__item--danger" type="button" data-remove="' + c.id + '"><span class="row__icon">' + icon('trash') + '</span><span class="grow">حذف از باشگاه<small>شاگردانش در باشگاه می‌مانند و به مربی دیگری سپرده می‌شوند</small></span></button>' +
      '</div>';
  }

  document.addEventListener('click', function (e) {
    var g = GP.gym(), b;
    if ((b = e.target.closest('[data-coach-open]'))) openCoach(b.dataset.coachOpen);
    else if ((b = e.target.closest('[data-split]'))) {
      cur.split = +b.dataset.split; GP.gymSave(); renderSheet(); render();
      GP.toast('سهم ' + cur.name + ': ' + fa(cur.split) + '٪');
    } else if ((b = e.target.closest('[data-isplit]'))) {
      inviteSplit = +b.dataset.isplit;
      $('#i-split').innerHTML = splitChips(inviteSplit, 'data-isplit');
    } else if ((b = e.target.closest('[data-resend]'))) {
      GP.toast('پیامک دعوت دوباره برای ' + GP.gCoach(b.dataset.resend).name + ' رفت');
    } else if ((b = e.target.closest('[data-cancel]'))) {
      var ci = g.coaches.findIndex(function (c) { return c.id === +b.dataset.cancel; });
      var snap = GP.clone(g.coaches);
      var nm = g.coaches[ci].name;
      g.coaches.splice(ci, 1); GP.gymSave(); render();
      GP.undoToast('دعوت ' + nm + ' لغو شد', function () { g.coaches = snap; GP.gymSave(); render(); });
    } else if ((b = e.target.closest('[data-remove]'))) {
      removeCoach(+b.dataset.remove);
    } else if (e.target.closest('#i-send')) invite();
  });

  /* حذف مربی: شاگردانش به کم‌بارترین مربی دیگر سپرده می‌شوند (قابل برگشت) */
  function removeCoach(id) {
    var g = GP.gym(), others = g.coaches.filter(function (c) { return c.id !== id && c.status === 'active'; });
    if (!others.length) { GP.toast('باشگاه باید دست‌کم یک مربی فعال داشته باشد'); return; }
    var to = others.map(function (c) { return { c: c, n: GP.gCoachStats(c).active }; }).sort(function (a, b) { return a.n - b.n; })[0].c;
    var snapC = GP.clone(g.coaches), snapM = GP.clone(g.members), name = GP.gCoach(id).name, moved = 0;
    g.members.forEach(function (m) { if (m.coachId === id) { m.coachId = to.id; moved++; } });
    g.coaches = g.coaches.filter(function (c) { return c.id !== id; });
    GP.gymSave(); GP.closeAllSheets(); render();
    GP.undoToast(name + ' حذف شد · ' + fa(moved) + ' شاگرد به ' + to.name + ' رسید', function () {
      g.coaches = snapC; g.members = snapM; GP.gymSave(); render();
    });
  }

  function invite() {
    var g = GP.gym(), name = $('#i-name').value.trim(), phone = GP.toEn($('#i-phone').value).replace(/\D/g, '');
    if (!name) { $('#i-name').focus(); GP.toast('نام مربی را بنویسید'); return; }
    if (!/^09\d{9}$/.test(phone)) { $('#i-phone').focus(); GP.toast('شماره موبایل ۱۱ رقمی و با ۰۹ شروع می‌شود'); return; }
    g.coaches.push({ id: GP.gNextId(g.coaches), name: name, phone: phone.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3'),
      spec: 'مربی', tone: (g.coaches.length % 5) + 1, split: inviteSplit, status: 'invited', renewRate: 0 });
    GP.gymSave(); render(); GP.closeAllSheets();
    $('#i-name').value = ''; $('#i-phone').value = '';
    GP.toast('پیامک دعوت برای ' + name + ' رفت');
  }

  $('#i-split').innerHTML = splitChips(inviteSplit, 'data-isplit');
  render();
  var h = location.hash;
  if (h === '#invite') GP.openSheet('sheet-invite');
  else if (/^#c\d+$/.test(h)) openCoach(h.slice(2));
})();
