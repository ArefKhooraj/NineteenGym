/* =============================================================
   تنظیمات باشگاه: مشخصات، قیمت دوره‌ها، سهم پیش‌فرض، هشدارها
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, $$ = GP.$$, fa = GP.fa, esc = GP.esc, icon = GP.icon;
  var g = GP.gym(), s = GP.clone(g.settings);

  $('#s-name').value = s.name;
  $('#s-phone').value = GP.faDigits(s.phone);
  $('#s-address').value = s.address;

  $('#s-plans').innerHTML = s.plans.map(function (p, i) {
    return '<div class="field"><label class="label" for="s-plan-' + i + '">' + esc(p.label) + ' <span class="muted">(' + fa(p.months) + ' ماه)</span></label>' +
      '<div class="input-wrap"><input class="input" id="s-plan-' + i + '" data-plan="' + i + '" inputmode="numeric" value="' + fa(p.price, 0) + '"><span class="input-wrap__suffix">تومان</span></div></div>';
  }).join('');

  function splits() {
    $('#s-split').innerHTML = [40, 50, 60, 70].map(function (v) {
      return '<button class="chip chip--accent' + (v === s.split ? ' is-on' : '') + '" type="button" data-split="' + v + '">' + fa(v) + '٪ مربی · ' + fa(100 - v) + '٪ باشگاه</button>';
    }).join('');
  }
  splits();

  $$('.mini-step').forEach(function (el) {
    var k = el.dataset.key;
    el.innerHTML = '<button class="icon-btn icon-btn--sm" type="button" data-step="-1" aria-label="کمتر">' + icon('minus') + '</button>' +
      '<b>' + fa(s[k]) + ' روز</b>' +
      '<button class="icon-btn icon-btn--sm" type="button" data-step="1" aria-label="بیشتر">' + icon('plus') + '</button>';
  });
  $$('[data-key]').forEach(function (el) { if (el.type === 'checkbox') el.checked = !!s[el.dataset.key]; });

  $$('[data-plan]').forEach(function (el) {
    el.addEventListener('blur', function () { var n = GP.toNum(el.value); if (n) el.value = fa(n, 0); });
  });

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-split]'))) { s.split = +b.dataset.split; splits(); }
    else if ((b = e.target.closest('[data-step]'))) {
      var box = b.closest('.mini-step'), k = box.dataset.key;
      s[k] = Math.max(1, Math.min(30, s[k] + +b.dataset.step));
      box.querySelector('b').textContent = fa(s[k]) + ' روز';
    } else if (e.target.closest('#s-save')) save();
    else if (e.target.closest('#s-reset')) {
      GP.gymReset();
      GP.flash('داده‌های نمونه برگشت');
      location.href = 'index.html';
    }
  });

  function save() {
    if (!$('#s-name').value.trim()) { $('#s-name').focus(); GP.toast('نام باشگاه را بنویسید'); return; }
    s.name = $('#s-name').value.trim();
    s.phone = GP.toEn($('#s-phone').value).trim();
    s.address = $('#s-address').value.trim();
    var bad = false;
    $$('[data-plan]').forEach(function (el) {
      var n = GP.toNum(el.value);
      if (!n) { bad = true; el.classList.add('is-invalid'); } else { el.classList.remove('is-invalid'); s.plans[+el.dataset.plan].price = n; }
    });
    if (bad) { GP.toast('قیمت دوره را بنویسید'); return; }
    $$('[data-key]').forEach(function (el) { if (el.type === 'checkbox') s[el.dataset.key] = el.checked; });
    g.settings = GP.clone(s);
    GP.gymSave();
    var brand = $('.brand__gym small');
    if (brand) brand.textContent = s.name;
    GP.toast('تنظیمات ذخیره شد');
  }

  $('#s-logo').addEventListener('change', function () {
    if (this.files[0]) GP.toast('لوگو انتخاب شد — در نسخه‌ی نهایی روی PDF شاگردان می‌نشیند');
  });
})();
