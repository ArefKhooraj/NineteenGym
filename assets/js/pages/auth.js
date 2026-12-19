/* =============================================================
   ورود / ثبت‌نام با شماره موبایل و کد یک‌بارمصرف
   (دمو: هر کدی پذیرفته می‌شود)
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, $$ = GP.$$;

  /* مرحله‌ها: [data-step="phone"] ← [data-step="code"] */
  function go(step) {
    $$('[data-step]').forEach(function (s) { s.hidden = s.dataset.step !== step; });
    if (step === 'code') {
      var first = $('.otp input');
      if (first) first.focus();
      startTimer();
    }
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-go]');
    if (el) { e.preventDefault(); go(el.dataset.go); }

    var role = e.target.closest('.role-card');
    if (role) {
      $$('.role-card').forEach(function (r) { r.classList.toggle('is-on', r === role); r.setAttribute('aria-checked', r === role); });
      $$('[data-role-only]').forEach(function (x) { x.hidden = x.dataset.roleOnly !== role.dataset.role; });
      var next = $('#after-code');
      if (next) next.setAttribute('href', { coach: '../coach/index.html', student: '../student/index.html', gym: '../gym/index.html' }[role.dataset.role]);
    }
  });

  /* کد یک‌بارمصرف: با تایپ هر رقم به خانه‌ی بعد می‌رود */
  $$('.otp input').forEach(function (inp, i, all) {
    inp.addEventListener('input', function () {
      inp.value = GP.faDigits(inp.value.replace(/[^0-9۰-۹]/g, '').slice(-1));
      if (inp.value && all[i + 1]) all[i + 1].focus();
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Backspace' && !inp.value && all[i - 1]) all[i - 1].focus();
    });
  });

  var timer;
  function startTimer() {
    var left = 90, out = $('#timer');
    if (!out) return;
    clearInterval(timer);
    timer = setInterval(function () {
      left--;
      out.textContent = GP.fa(Math.floor(left / 60)) + ':' + GP.faDigits(String(left % 60).padStart(2, '0'));
      if (left <= 0) clearInterval(timer);
    }, 1000);
  }
})();
