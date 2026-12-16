/* =============================================================
   تم — باید در <head> و قبل از CSS اجرا شود تا صفحه پرش رنگ نداشته باشد.
   اولویت: انتخاب ذخیره‌شده‌ی کاربر ← تنظیم سیستم.
   ============================================================= */
(function () {
  var KEY = 'gp-theme';
  var t = null;
  try { t = localStorage.getItem(KEY); } catch (e) {}
  if (t !== 'dark' && t !== 'light') {
    t = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  document.documentElement.setAttribute('data-theme', t);

  window.gpToggleTheme = function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
  };
})();
