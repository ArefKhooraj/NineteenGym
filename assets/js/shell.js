/* =============================================================
   پوسته‌ی پنل مربی
   نوار بالا، نوار تب پایین و شیت «ساختن» در یک جا تعریف می‌شوند تا
   همه‌ی صفحات یکسان بمانند. صفحه فقط این را اعلام می‌کند:
     <body data-shell="coach" data-page="home|students|templates|profile">
   ============================================================= */
(function () {
  var GP = window.GP, icon = GP.icon;
  var body = document.body;
  if (body.dataset.shell !== 'coach') return;

  var page = body.dataset.page;
  var NAV = [
    { id: 'home',      href: 'index.html',     icon: 'home',   label: 'امروز' },
    { id: 'students',  href: 'students.html',  icon: 'users',  label: 'شاگردان' },
    { id: 'templates', href: 'templates.html', icon: 'layers', label: 'قالب‌ها' },
    { id: 'profile',   href: 'profile.html',   icon: 'user',   label: 'من' }
  ];

  var link = function (n, cls) {
    var on = n.id === page;
    return '<a class="' + cls + (on ? ' is-on' : '') + '" href="' + n.href + '"' + (on ? ' aria-current="page"' : '') + '>' +
      icon(n.icon) + '<span>' + n.label + '</span></a>';
  };

  var topbar =
    '<header class="topbar">' +
      '<a class="brand" href="index.html"><span class="brand__mark">' + icon('logo') + '</span>NineteenGym</a>' +
      '<nav class="nav-desktop" aria-label="ناوبری اصلی">' + NAV.map(function (n) { return link(n, ''); }).join('') + '</nav>' +
      '<span class="topbar__spacer"></span>' +
      '<button class="btn btn--primary btn--sm desktop-only" data-open-sheet="sheet-create">' + icon('plus') + 'ساختن</button>' +
      '<button class="icon-btn" data-theme-toggle aria-label="تغییر تم">' +
        '<svg class="i only-dark" aria-hidden="true"><use href="#i-sun"></use></svg>' +
        '<svg class="i only-light" aria-hidden="true"><use href="#i-moon"></use></svg></button>' +
      '<button class="icon-btn icon-btn--dot" data-open-sheet="sheet-notifs" aria-label="اعلان‌ها">' + icon('bell') + '</button>' +
    '</header>';

  var tabbar =
    '<nav class="tabbar" aria-label="ناوبری اصلی">' +
      link(NAV[0], 'tabbar__item') + link(NAV[1], 'tabbar__item') +
      '<button class="tabbar__fab" data-open-sheet="sheet-create" aria-label="ساختن">' + icon('plus') + '</button>' +
      link(NAV[2], 'tabbar__item') + link(NAV[3], 'tabbar__item') +
    '</nav>';

  var item = function (href, ic, title, sub, accent) {
    return '<a class="menu__item" href="' + href + '"><span class="row__icon' + (accent ? ' row__icon--accent' : '') + '">' + icon(ic) + '</span>' +
      '<span class="grow">' + title + '<small>' + sub + '</small></span>' + icon('chevron-left', 'muted') + '</a>';
  };

  var createSheet =
    '<div class="sheet" id="sheet-create" hidden><div class="sheet__panel" role="dialog" aria-modal="true" aria-label="ساختن">' +
      '<div class="sheet__grab"></div>' +
      '<div class="sheet__head"><div class="sheet__title">چه چیزی بسازیم؟</div>' +
      '<button class="icon-btn" data-close-sheet aria-label="بستن">' + icon('x') + '</button></div>' +
      '<div class="sheet__body"><div class="menu">' +
        item('training.html', 'dumbbell', 'برنامه‌ی تمرینی', 'برای یکی از شاگردان، از صفر یا از قالب', true) +
        item('diet.html', 'utensils', 'برنامه‌ی غذایی', 'با محاسبه‌ی خودکار کالری و ماکرو', true) +
        item('student-new.html', 'user-plus', 'شاگرد جدید', 'خودتان وارد کنید یا لینک بفرستید') +
        item('templates.html', 'layers', 'قالب جدید', 'برای استفاده‌ی دوباره') +
      '</div></div></div></div>';

  var notifs =
    '<div class="sheet" id="sheet-notifs" hidden><div class="sheet__panel" role="dialog" aria-modal="true" aria-label="اعلان‌ها">' +
      '<div class="sheet__grab"></div>' +
      '<div class="sheet__head"><div class="sheet__title">اعلان‌ها</div>' +
      '<button class="icon-btn" data-close-sheet aria-label="بستن">' + icon('x') + '</button></div>' +
      '<div class="sheet__body"><div class="menu">' +
        item('student.html', 'user-plus', 'مریم صادقی ثبت‌نام کرد', 'از لینک دعوت شما · ۲ ساعت پیش', true) +
        item('student.html', 'eye', 'علی رضایی برنامه را دید', 'و PDF آن را دانلود کرد · دیروز') +
        item('students.html', 'clock', 'دوره‌ی امیر حسینی رو به پایان است', '۳ روز مانده · دوره‌ی بعد را آماده کنید') +
      '</div></div></div></div>';

  body.insertAdjacentHTML('afterbegin', topbar);
  body.insertAdjacentHTML('beforeend', tabbar + createSheet + notifs);
})();
