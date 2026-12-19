/* =============================================================
   داشبورد باشگاه: آمار، کنترل کیفیت مربی‌ها، یادآوری تمدید، مربی‌ها
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, fa = GP.fa, esc = GP.esc, icon = GP.icon;

  function render() {
    var g = GP.gym(), s = g.settings, month = GP.GYM_TODAY.slice(0, 7);
    var rows = g.members.map(function (m) { return { m: m, st: GP.gState(m) }; });

    var late = rows.filter(function (r) { return r.st.key === 'late'; });
    var waiting = rows.filter(function (r) { return r.st.key === 'waiting'; });
    /* تمدید: رو به پایان، یا تا ۳۰ روز بعد از پایان (بعدش دیگر شاگرد رفته حساب می‌شود) */
    var renew = rows.filter(function (r) { return r.st.key === 'ending' || (r.st.key === 'expired' && r.st.left >= -30); })
      .sort(function (a, b) { return a.st.left - b.st.left; });
    var active = rows.filter(function (r) { return r.st.key !== 'expired'; }).length;
    var income = g.payments.filter(function (p) { return p.paid && p.date.slice(0, 7) === month; })
      .reduce(function (a, p) { return a + p.amount; }, 0);

    var todo = late.length + renew.filter(function (r) { return !g.reminded[r.m.id]; }).length;
    $('#hello').textContent = todo ? s.name + '، ' + fa(todo) + ' کار منتظر توست' : s.name + '، همه‌چیز مرتب است';

    $('#stats').innerHTML =
      '<a class="stat" href="members.html"><span class="stat__num">' + fa(active) + '</span><span class="stat__label">شاگرد فعال</span></a>' +
      '<a class="stat" href="finance.html"><span class="stat__num">' + GP.moneyShort(income).replace(' میلیون', '') + '<small>م</small></span><span class="stat__label">درآمد ' + GP.jMonthName(month.slice(5)) + ' (تومان)</span></a>' +
      '<a class="stat stat--warn" href="members.html#ending"><span class="stat__num">' + fa(renew.length) + '</span><span class="stat__label">نیاز به تمدید</span></a>';

    /* ---- کنترل کیفیت ---- */
    $('#qc').innerHTML = late.length ?
      '<div class="callout callout--danger mb-3">' + icon('alert') + '<div><b>' + fa(late.length) + ' شاگرد بیش از ' + fa(s.qcDays) + ' روز است منتظر برنامه‌اند.</b> ' +
        'شاگردی که روزهای اول برنامه نگیرد، معمولاً تمدید نمی‌کند.</div></div>' +
      '<div class="list">' + late.map(function (r) {
        return GP.gMemberRow(r.m, { end: function (m) {
          return g.nudged[m.id] ? '<span class="pill pill--ok">' + icon('check') + 'پیگیری شد</span>' :
            '<button class="btn btn--secondary btn--sm" type="button" data-stop data-nudge="' + m.id + '">' + icon('bell') + 'پیگیری</button>';
        } });
      }).join('') + '</div>' +
      (waiting.length ? '<p class="hint mt-2">' + fa(waiting.length) + ' شاگرد دیگر هم تازه ثبت‌نام کرده‌اند و هنوز در مهلت‌اند.</p>' : '')
      :
      '<div class="callout callout--ok">' + icon('check') + '<div><b>همه‌ی شاگردان به‌موقع برنامه گرفته‌اند.</b>' +
        (waiting.length ? ' ' + fa(waiting.length) + ' شاگرد تازه هنوز در مهلت ' + fa(s.qcDays) + ' روزه‌اند.' : '') + '</div></div>';

    /* ---- تمدید ---- */
    $('#remind-all').hidden = !renew.some(function (r) { return !g.reminded[r.m.id]; });
    $('#renew').innerHTML = renew.length ? '<div class="list">' + renew.map(function (r) {
      return GP.gMemberRow(r.m, { end: function (m) {
        return g.reminded[m.id] ? '<span class="pill pill--ok">' + icon('check') + 'پیامک رفت</span>' :
          '<button class="btn btn--secondary btn--sm" type="button" data-stop data-remind="' + m.id + '">' + icon('send') + 'یادآوری</button>';
      } });
    }).join('') + '</div>' :
      '<div class="callout">' + icon('check') + '<div>تا ' + fa(s.renewDays) + ' روز آینده دوره‌ی کسی تمام نمی‌شود.</div></div>';

    /* ---- مربی‌ها ---- */
    $('#coach-list').innerHTML = g.coaches.map(function (c) {
      var cs = GP.gCoachStats(c);
      var sub = c.status === 'invited' ? 'دعوت شده · هنوز نپذیرفته' :
        fa(cs.active) + ' شاگرد · ' + fa(cs.waiting) + ' منتظر · تمدید ' + fa(c.renewRate) + '٪';
      return '<a class="row" href="coaches.html#c' + c.id + '">' + GP.gAvatar(c) +
        '<span class="row__main"><span class="row__title">' + esc(c.name) + '</span><span class="row__sub">' + sub + '</span></span>' +
        '<span class="row__end">' + (cs.late ? '<span class="pill pill--danger">' + fa(cs.late) + ' دیر</span>' :
          c.status === 'invited' ? '<span class="pill">دعوت</span>' : '<span class="pill pill--ok">' + icon('check') + 'به‌موقع</span>') + '</span></a>';
    }).join('');
  }

  document.addEventListener('click', function (e) {
    var g = GP.gym(), b;
    if ((b = e.target.closest('[data-nudge]'))) {
      var m = GP.gMember(b.dataset.nudge), c = GP.gCoach(m.coachId);
      g.nudged[m.id] = GP.GYM_TODAY; GP.gymSave(); render();
      GP.toast('به ' + c.name + ' یادآوری شد که برنامه‌ی ' + m.name + ' را بنویسد');
    } else if ((b = e.target.closest('[data-remind]'))) {
      var r = GP.gMember(b.dataset.remind);
      g.reminded[r.id] = GP.GYM_TODAY; GP.gymSave(); render();
      GP.toast('پیامک تمدید برای ' + r.name + ' فرستاده شد');
    } else if (e.target.closest('#remind-all')) {
      var n = 0;
      g.members.forEach(function (m) {
        var st = GP.gState(m);
        if ((st.key === 'ending' || (st.key === 'expired' && st.left >= -30)) && !g.reminded[m.id]) { g.reminded[m.id] = GP.GYM_TODAY; n++; }
      });
      GP.gymSave(); render();
      GP.toast('پیامک تمدید برای ' + fa(n) + ' شاگرد فرستاده شد');
    }
  });
  document.addEventListener('gym:change', render);
  render();
})();
