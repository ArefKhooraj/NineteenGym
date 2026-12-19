/* =============================================================
   مالی باشگاه: جمع ماه، تسویه با هر مربی، پرداخت‌ها
   سهم مربی فقط از شهریه‌های پرداخت‌شده حساب می‌شود.
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, $$ = GP.$$, fa = GP.fa, esc = GP.esc, icon = GP.icon;
  var g = GP.gym();
  var cur = GP.GYM_TODAY.slice(0, 7), onlyDebt = false;

  /* ماه‌هایی که پرداخت دارند، تازه‌ترین اول (حداکثر ۳) */
  var months = [];
  g.payments.forEach(function (p) { var k = p.date.slice(0, 7); if (months.indexOf(k) < 0) months.push(k); });
  if (months.indexOf(cur) < 0) months.push(cur);
  months = months.sort().reverse().slice(0, 3).reverse();

  function key(c) { return c.id + '-' + cur.slice(5); }

  function render() {
    $('#months').innerHTML = months.map(function (m) {
      return '<button class="seg__btn' + (m === cur ? ' is-on' : '') + '" type="button" data-month="' + m + '" role="tab" aria-selected="' + (m === cur) + '">' +
        GP.jMonthName(m.slice(5)) + (m === GP.GYM_TODAY.slice(0, 7) ? ' (جاری)' : '') + '</button>';
    }).join('');

    var pays = g.payments.filter(function (p) { return p.date.slice(0, 7) === cur; });
    var paid = pays.filter(function (p) { return p.paid; });
    var total = paid.reduce(function (a, p) { return a + p.amount; }, 0);
    var coachShare = paid.reduce(function (a, p) { var c = GP.gCoach(p.coachId); return a + p.amount * (c ? c.split : 50) / 100; }, 0);
    var debt = pays.filter(function (p) { return !p.paid; }).reduce(function (a, p) { return a + p.amount; }, 0);

    $('#totals').innerHTML =
      '<div class="metric"><div class="metric__label">دریافتی</div><div class="metric__val">' + GP.moneyShort(total) + '</div><div class="metric__sub">' + fa(paid.length) + ' پرداخت</div></div>' +
      '<div class="metric metric--accent"><div class="metric__label">سهم باشگاه</div><div class="metric__val">' + GP.moneyShort(total - coachShare) + '</div></div>' +
      '<div class="metric"><div class="metric__label">سهم مربی‌ها</div><div class="metric__val">' + GP.moneyShort(coachShare) + '</div></div>' +
      '<div class="metric"><div class="metric__label">پرداخت‌نشده</div><div class="metric__val' + (debt ? ' tone-danger' : '') + '">' + GP.moneyShort(debt) + '</div>' +
        '<div class="metric__sub">' + fa(pays.length - paid.length) + ' شاگرد</div></div>';

    /* ---- تسویه ---- */
    var coaches = g.coaches.filter(function (c) { return pays.some(function (p) { return p.coachId === c.id; }); });
    var open = 0;
    $('#settle').innerHTML = coaches.length ? coaches.map(function (c) {
      var mine = paid.filter(function (p) { return p.coachId === c.id; });
      var amt = mine.reduce(function (a, p) { return a + p.amount * c.split / 100; }, 0);
      var done = !!g.settled[key(c)];
      if (!done && amt) open++;
      return '<div class="row">' + GP.gAvatar(c) +
        '<span class="row__main"><span class="row__title">' + esc(c.name) + '</span>' +
        '<span class="row__sub">' + fa(mine.length) + ' شهریه · سهم ' + fa(c.split) + '٪ · <b class="text">' + GP.money(amt) + '</b></span></span>' +
        '<span class="row__end">' + (done ? '<span class="pill pill--ok">' + icon('check') + 'تسویه شد</span>' :
          amt ? '<button class="btn btn--secondary btn--sm" type="button" data-settle="' + c.id + '">تسویه</button>' : '<span class="pill">چیزی نیست</span>') + '</span></div>';
    }).join('') : '<div class="empty" style="border:0"><div class="empty__text">در این ماه پرداختی ثبت نشده.</div></div>';
    $('#settle-hint').textContent = open ? fa(open) + ' تسویه مانده' : coaches.length ? 'همه تسویه شده' : '';

    /* ---- پرداخت‌ها ---- */
    var list = pays.filter(function (p) { return !onlyDebt || !p.paid; }).sort(function (a, b) { return (a.paid - b.paid) || (a.date < b.date ? 1 : -1); });
    $('#payments').innerHTML = list.length ? list.map(function (p) {
      var m = GP.gMember(p.memberId) || { name: 'شاگرد حذف‌شده', tone: 1 }, c = GP.gCoach(p.coachId), plan = GP.gPlan(p.plan);
      return '<div class="row">' + GP.gAvatar(m, 'avatar--sm') +
        '<span class="row__main"><span class="row__title">' + esc(m.name) + '</span>' +
        '<span class="row__sub">' + GP.jLabel(p.date) + ' · ' + (p.kind === 'renew' ? 'تمدید ' : '') + esc(plan ? plan.label : '') + ' · ' + esc(c ? c.name : '—') + '</span></span>' +
        '<span class="row__end pay-end"><b>' + GP.moneyShort(p.amount) + '</b>' +
          (p.paid ? '<small class="muted">' + esc(p.method) + '</small>' : '<button class="btn btn--secondary btn--sm" type="button" data-pay="' + p.id + '">ثبت پرداخت</button>') + '</span></div>';
    }).join('') : '<div class="empty" style="border:0"><div class="empty__text">' + (onlyDebt ? 'پرداخت‌نشده‌ای نیست.' : 'پرداختی نیست.') + '</div></div>';
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-month]'))) { cur = b.dataset.month; render(); }
    else if ((b = e.target.closest('[data-settle]'))) {
      var c = GP.gCoach(b.dataset.settle), k = key(c);
      g.settled[k] = GP.GYM_TODAY; GP.gymSave(); render();
      GP.undoToast('تسویه با ' + c.name + ' ثبت شد', function () { delete g.settled[k]; GP.gymSave(); render(); });
    } else if ((b = e.target.closest('[data-pay]'))) {
      var p = g.payments.find(function (x) { return x.id === +b.dataset.pay; });
      p.paid = true; p.method = p.method || g.methods[0]; GP.gymSave(); render();
      GP.undoToast('پرداخت ' + (GP.gMember(p.memberId) || {}).name + ' ثبت شد', function () { p.paid = false; GP.gymSave(); render(); });
    } else if ((b = e.target.closest('#pay-filter .chip'))) {
      onlyDebt = b.dataset.v === 'debt';
      setTimeout(render);
    }
  });
  render();
})();
