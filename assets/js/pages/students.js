/* =============================================================
   لیست شاگردان — رندر از داده و فیلتر زنده (فیلتر در ui.js)
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, esc = GP.esc, icon = GP.icon, fa = GP.fa;

  var rows = GP.STUDENTS.map(function (s) {
    var v = GP.bmi(s.h, s.w), info = GP.bmiInfo(v), st = GP.STATUS[s.status];
    return '<a class="row s-row" href="student.html" data-search="' + esc(s.name + ' ' + s.goal + ' ' + s.phone) + '" data-status="' + s.status + '">' +
      '<span class="avatar" data-tone="' + s.tone + '">' + esc(GP.initials(s.name)) + '</span>' +
      '<div class="row__main"><div class="row__title">' + esc(s.name) + '</div>' +
      '<div class="row__sub"><span class="tone-' + info.tone + '">BMI ' + fa(v) + '</span> · ' + esc(s.goal) + '</div></div>' +
      '<div class="row__end"><span class="pill pill--' + st.tone + '"><span class="pill__dot"></span>' + st.label + '</span>' +
      icon('chevron-left', 'desktop-only') + '</div></a>';
  }).join('');
  $('#student-list').insertAdjacentHTML('afterbegin', rows);

  /* شمارش هر وضعیت روی چیپ‌ها */
  GP.$$('[data-filter-value]').forEach(function (c) {
    var v = c.dataset.filterValue;
    var n = v ? GP.STUDENTS.filter(function (s) { return s.status === v; }).length : GP.STUDENTS.length;
    c.insertAdjacentHTML('beforeend', '<span class="chip__count">' + fa(n) + '</span>');
  });
  $('#count').textContent = fa(GP.STUDENTS.length) + ' شاگرد';

  /* students.html#waiting ← فیلتر از پیش انتخاب‌شده */
  var h = location.hash.slice(1);
  var chip = h && $('[data-filter-value="' + h + '"]');
  if (chip) chip.click();
})();
