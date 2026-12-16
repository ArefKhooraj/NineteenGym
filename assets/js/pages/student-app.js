/* =============================================================
   پنل شاگرد
   همان برنامه‌ای را نشان می‌دهد که مربی در سازنده نوشته
   (در دمو از ذخیره‌ی مرورگر خوانده می‌شود).
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, esc = GP.esc, icon = GP.icon, fa = GP.fa;

  var prog = GP.loadProgram();
  var s = GP.student(prog.studentId);
  var today = GP.todayIdx();
  var dayIdx = today;

  /* زمان تقریبی جلسه، برای حس آمادگی */
  function minutes(d) {
    var m = d.items.reduce(function (acc, it) {
      var reps = String(it.reps);
      var mm = reps.match(/([۰-۹0-9]+)\s*دقیقه/);
      if (mm) return acc + +mm[1].replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
      return acc + (+it.sets || 1) * (0.8 + (+it.rest || 0) / 60);
    }, 0);
    return Math.max(10, Math.round(m / 5) * 5);
  }

  /* ---------- سلام و کارت امروز ---------- */
  function renderHello() {
    $('#hello-name').textContent = 'سلام ' + s.name.split(' ')[0];
    $('#hello-coach').innerHTML = icon('shield') + 'مربی شما: ' + esc(GP.COACH.name) + ' · ' + esc(prog.period.title);

    var d = prog.days[today];
    var el = $('#today');
    var fz = d.fasted.length ? '<span>' + icon('sunrise') + 'صبح ناشتا: ' + d.fasted.map(function (it) { return (GP.ex(it.ex) || {}).n + ' ' + GP.doseText(it); }).join('، ') + '</span>' : '';
    if (d.rest || !d.items.length) {
      el.className = 'today today--rest';
      el.innerHTML = '<div class="today__label">امروز · ' + GP.DAYS[today] + '</div>' +
        '<div class="today__title">' + (d.rest ? 'روز استراحت' : 'تمرینی ندارید') + '</div>' +
        '<div class="today__meta">' + fz + '<span>' + (d.rest ? 'بدنت امروز ریکاوری می‌کند. آب کافی بخور و خوب بخواب.' : 'مربی برای امروز تمرینی ننوشته است.') + '</span></div>';
      return;
    }
    var ss = GP.blocks(d.items).filter(GP.isSuperset).length;
    el.className = 'today';
    el.innerHTML = '<div class="today__label">تمرین امروز · ' + GP.DAYS[today] + '</div>' +
      '<div class="today__title">' + esc(d.title || 'تمرین') + '</div>' +
      '<div class="today__meta"><span>' + icon('dumbbell') + fa(d.items.length) + ' حرکت</span>' +
      (ss ? '<span>' + icon('link') + fa(ss) + ' سوپرست</span>' : '') +
      '<span>' + icon('clock') + 'حدود ' + fa(minutes(d)) + ' دقیقه</span>' + fz + '</div>' +
      '<button class="btn btn--sm" data-goto-today>' + icon('chevron-left') + 'شروع تمرین</button>';
  }

  /* ---------- تمرین ---------- */
  function renderTraining() {
    $('#st-days').innerHTML = prog.days.map(function (d, i) {
      var cls = 'day' + (d.rest ? ' day--rest' : '') + (!d.rest && !d.items.length ? ' day--empty' : '') +
        (i === dayIdx ? ' is-on' : '') + (i === today ? ' is-today' : '');
      return '<button class="' + cls + '" data-st-day="' + i + '"><span class="day__name">' + GP.DAYS[i] + '</span>' +
        '<span class="day__meta">' + GP.dayMeta(d) + '</span></button>';
    }).join('');

    var d = prog.days[dayIdx];
    $('#st-day-title').textContent = d.rest ? 'استراحت' : (d.title || GP.DAYS[dayIdx]);
    $('#st-day-sub').textContent = GP.DAYS[dayIdx] + (dayIdx === today ? ' · امروز' : '');

    var html, fz = GP.fastedHTML(d);
    if (d.rest) {
      html = fz + '<div class="restday"><div class="restday__icon">' + icon('moon') + '</div><div class="restday__title">روز استراحت</div>' +
        '<p class="muted small">ریکاوری بخشی از برنامه است. امروز تمرین نکن.</p></div>';
    } else if (!d.items.length) {
      html = fz || '<div class="empty"><div class="empty__title">برنامه‌ای برای این روز نیست</div></div>';
    } else {
      html = fz + (fz ? '<div class="main-head">' + icon('dumbbell') + 'تمرین اصلی</div>' : '') +
        '<div class="ex-list">' + GP.blocksHTML(d.items, { readonly: true }) + '</div>';
    }
    var hasEx = (d.fasted && d.fasted.length) || (!d.rest && d.items.length);
    $('#st-day-body').innerHTML = (hasEx ? '<p class="ex-hint">' + icon('info', 'i--sm') + 'حرکتی را نمی‌شناسی؟ روی تصویرش بزن تا بزرگ ببینی.</p>' : '') + html;

    var on = $('#st-days .is-on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  /* ---------- تغذیه ---------- */
  function renderDiet() {
    $('#st-fuel').innerHTML = GP.fuelHTML(GP.dayMacros(prog.meals), prog.targets);
    $('#st-meals').innerHTML = prog.meals.map(function (meal, mi) {
      var m = GP.mealMacros(meal), fz = GP.isFasted(meal.name);
      return '<section class="meal' + (fz ? ' meal--fasted' : '') + '"><header class="meal__head"><span class="meal__name">' + (fz ? icon('sunrise') : '') + esc(meal.name) + '</span>' +
        '<span class="meal__kcal">' + fa(m.cal, 0) + ' <small>کالری</small></span></header>' +
        meal.items.map(function (it, ii) { return GP.foodRowHTML(it, mi, ii, true); }).join('') + '</section>';
    }).join('');
  }

  /* ---------- مکمل و ویتامین ---------- */
  function renderSupps() {
    $('#st-supps-body').innerHTML = prog.supps.length
      ? GP.suppSectionsHTML(prog.supps, { readonly: true })
      : '<div class="empty"><div class="empty__icon">' + icon('pill', 'i--lg') + '</div><div class="empty__title">مکمل یا ویتامینی ندارید</div>' +
        '<p class="empty__text">اگر مربی چیزی بنویسد، اینجا با زمان مصرفش می‌آید.</p></div>';
  }

  /* ---------- پروفایل ---------- */
  function renderProfile() {
    var v = GP.bmi(s.h, s.w), info = GP.bmiInfo(v), r = GP.healthyRange(s.h);
    $('#st-metrics').innerHTML =
      '<div class="metric"><div class="metric__label">قد</div><div class="metric__val">' + fa(s.h) + ' <small>سانت</small></div></div>' +
      '<div class="metric"><div class="metric__label">وزن</div><div class="metric__val">' + fa(s.w) + ' <small>کیلو</small></div></div>' +
      '<div class="metric"><div class="metric__label">BMI</div><div class="metric__val tone-' + info.tone + '">' + fa(v) + '</div><div class="tiny muted">' + info.label + '</div></div>' +
      '<div class="metric"><div class="metric__label">وزن سالم</div><div class="metric__val">' + fa(r[0]) + '–' + fa(r[1]) + ' <small>کیلو</small></div></div>';
    $('#st-bmi').innerHTML =
      '<div class="bmi-scale__marker" style="--pos:' + info.pos + '%">' + fa(v) + '</div>' +
      '<div class="bmi-scale__track"><span></span><span></span><span></span><span></span></div>' +
      '<div class="bmi-scale__legend"><span>کمبود</span><span>نرمال</span><span>اضافه</span><span>چاقی</span></div>';
  }

  /* ---------- رویدادها ---------- */
  document.addEventListener('click', function (e) {
    var el;
    if ((el = e.target.closest('[data-st-day]'))) { dayIdx = +el.dataset.stDay; renderTraining(); return; }
    if (e.target.closest('[data-goto-today]')) {
      dayIdx = today;
      $('[data-tab="#st-training"]').click();
      renderTraining();
      $('#st-days').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  $('#coach-note').innerHTML = icon('message') + '<div><b>یادداشت مربی</b>' + esc(prog.coachNote) + '</div>';
  renderHello();
  renderTraining();
  renderDiet();
  renderSupps();
  renderProfile();
})();
