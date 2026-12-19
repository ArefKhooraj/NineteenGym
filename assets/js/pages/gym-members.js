/* =============================================================
   شاگردان باشگاه: جست‌وجو، فیلتر وضعیت و فیلتر مربی
   members.html#waiting | #ending | #expired | #debt | #c2 (مربی ۲)
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, $$ = GP.$$, fa = GP.fa, esc = GP.esc;

  var STATES = [
    { v: '',        label: 'همه' },
    { v: 'waiting', label: 'منتظر برنامه' },
    { v: 'ending',  label: 'رو به پایان' },
    { v: 'expired', label: 'تمام شده' },
    { v: 'debt',    label: 'بدهکار' },
    { v: 'active',  label: 'فعال' }
  ];
  var state = '', coach = 0;

  var h = location.hash.slice(1);
  if (/^c\d+$/.test(h)) coach = +h.slice(1);
  else if (STATES.some(function (s) { return s.v === h; })) state = h;

  function order(m) {
    var st = GP.gState(m);
    return { late: 0, waiting: 1, ending: 2, active: 3, expired: 4 }[st.key] * 1000 + st.left;
  }

  function render() {
    var g = GP.gym();
    var list = g.members.slice().sort(function (a, b) { return order(a) - order(b); });
    $('#member-list').innerHTML = list.map(function (m) { return GP.gMemberRow(m); }).join('');
    $('#count').textContent = fa(list.filter(function (m) { return GP.gState(m).key !== 'expired'; }).length) + ' شاگرد فعال · ' + fa(list.length) + ' کل';

    var tags = list.map(function (m) { return GP.gState(m).tags.join(' ').split(' '); });
    $('#st-chips').innerHTML = STATES.map(function (s) {
      var n = s.v ? tags.filter(function (t) { return t.indexOf(s.v) >= 0; }).length : list.length;
      return '<button class="chip' + (s.v === state ? ' is-on' : '') + '" type="button" data-st="' + s.v + '">' + s.label + '<span class="chip__count">' + fa(n) + '</span></button>';
    }).join('');
    $('#coach-chips').innerHTML = '<button class="chip chip--accent' + (!coach ? ' is-on' : '') + '" type="button" data-co="0">همه‌ی مربی‌ها</button>' +
      g.coaches.filter(function (c) { return c.status === 'active'; }).map(function (c) {
        return '<button class="chip chip--accent' + (coach === c.id ? ' is-on' : '') + '" type="button" data-co="' + c.id + '">' + esc(c.name) + '</button>';
      }).join('');
    filter();
  }

  function filter() {
    var q = GP.norm(GP.toEn($('#q').value)), shown = 0;
    $$('#member-list [data-member]').forEach(function (r) {
      var ok = (!q || GP.norm(GP.toEn(r.dataset.search)).indexOf(q) >= 0) &&
        (!state || r.dataset.status.split(' ').indexOf(state) >= 0) &&
        (!coach || +r.dataset.coach === coach);
      r.hidden = !ok;
      if (ok) shown++;
    });
    $('#empty').hidden = shown > 0;
    $('#member-list').hidden = !shown;
  }

  $('#q').addEventListener('input', filter);
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-st]'))) {
      state = b.dataset.st;
      $$('[data-st]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      filter();
    } else if ((b = e.target.closest('[data-co]'))) {
      coach = +b.dataset.co;
      $$('[data-co]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      filter();
    }
  });
  document.addEventListener('gym:change', render);
  render();
})();
