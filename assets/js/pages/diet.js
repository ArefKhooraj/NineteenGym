/* =============================================================
   سازنده‌ی برنامه‌ی غذایی (پنل مربی)

   - هدف کالری و ماکرو از قد، وزن، سن و هدف شاگرد پیشنهاد می‌شود
   - نوار «چقدر مانده» همیشه بالای صفحه است
   - مقدار با واحد آشنا (قاشق، کفگیر، عدد…) و معادل گرمی دیده می‌شود
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, esc = GP.esc, icon = GP.icon, fa = GP.fa;

  var prog = GP.loadProgram();
  var student = GP.student(prog.studentId);

  var cur = null;       // { mi, ii, item, isNew }
  var pf = { cat: 'freq', q: '', mi: 0 };
  var tg = null;        // پیش‌نویس هدف‌ها

  /* ---------- ذخیره ---------- */
  var saveTimer;
  function save() {
    GP.saveProgram(prog);
    var s = $('#save-state');
    s.innerHTML = icon('refresh') + 'ذخیره…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { s.innerHTML = icon('check') + 'ذخیره شد'; }, 600);
  }

  /* ---------- سربرگ و نوار هدف ---------- */
  function renderHeader() {
    var v = GP.bmi(student.h, student.w), info = GP.bmiInfo(v);
    $('#tb-sub').textContent = student.name + ' · ' + prog.period.title;
    $('#who').innerHTML =
      '<span class="avatar" data-tone="' + student.tone + '">' + esc(GP.initials(student.name)) + '</span>' +
      '<div class="grow"><div class="who__name">' + esc(student.name) + '</div>' +
      '<div class="who__meta">' + esc(student.goal) + ' · ' + fa(student.h) + ' سانت · ' + fa(student.w) + ' کیلو</div></div>' +
      '<span class="pill pill--' + info.tone + '">BMI ' + fa(v) + '</span>';
    var lim = $('#limit');
    lim.hidden = !student.limit;
    if (student.limit) lim.innerHTML = icon('alert') + '<div><b>محدودیت:</b> ' + esc(student.limit) + '</div>';
  }

  function renderFuel() {
    $('#fuel').innerHTML = GP.fuelHTML(GP.dayMacros(prog.meals), prog.targets);
  }

  /* ---------- وعده‌ها ---------- */
  function renderMeals() {
    if (!prog.meals.length) {
      $('#meals').innerHTML =
        '<div class="empty"><div class="empty__icon">' + icon('utensils', 'i--lg') + '</div>' +
        '<div class="empty__title">هنوز وعده‌ای ندارد</div>' +
        '<p class="empty__text">از یک قالب غذایی شروع کنید یا وعده‌ها را یکی‌یکی بسازید.</p>' +
        '<div class="empty__actions"><button class="btn btn--primary" data-open-sheet="sheet-meal">' + icon('plus') + 'افزودن وعده</button></div></div>';
      return;
    }
    $('#meals').innerHTML = prog.meals.map(function (meal, mi) {
      var m = GP.mealMacros(meal), fz = GP.isFasted(meal.name);
      return '<section class="meal' + (fz ? ' meal--fasted' : '') + '">' +
        '<header class="meal__head"><span class="meal__name">' + (fz ? icon('sunrise') : '') + esc(meal.name) + '</span>' +
        '<span class="meal__kcal">' + fa(m.cal, 0) + ' <small>کالری</small></span>' +
        '<button class="icon-btn icon-btn--sm" data-meal-menu="' + mi + '" aria-label="گزینه‌های وعده">' + icon('more') + '</button></header>' +
        meal.items.map(function (it, ii) { return GP.foodRowHTML(it, mi, ii, false); }).join('') +
        '<button class="meal__add" data-add-food="' + mi + '">' + icon('plus') + 'افزودن غذا به ' + esc(meal.name) + '</button>' +
        '</section>';
    }).join('');
  }

  function renderAll() { renderFuel(); renderMeals(); }

  /* ---------- انتخاب غذا ---------- */
  function openFoodPicker(mi) {
    pf = { cat: 'freq', q: '', mi: mi };
    $('#pf-search').value = '';
    $('#pf-title').textContent = 'افزودن غذا · ' + prog.meals[mi].name;
    renderFoodChips();
    renderFoodList();
    GP.openSheet('sheet-food-picker');
  }

  function renderFoodChips() {
    var list = [['freq', 'پرکاربرد من', 'star']].concat(GP.FOOD_CATS.map(function (c) { return [c, c]; }));
    $('#pf-chips').innerHTML = list.map(function (c) {
      return '<button class="chip' + (pf.cat === c[0] && !pf.q ? ' is-on' : '') + '" data-pf-cat="' + c[0] + '">' + (c[2] ? icon(c[2]) : '') + c[1] + '</button>';
    }).join('');
  }

  function renderFoodList() {
    var q = GP.norm(pf.q), list;
    if (q) list = GP.FOODS.filter(function (f) { return GP.norm(f.n + f.c).indexOf(q) >= 0; });
    else if (pf.cat === 'freq') list = GP.FREQUENT_FOODS.map(GP.food);
    else list = GP.FOODS.filter(function (f) { return f.c === pf.cat; });

    $('#pf-list').innerHTML = list.length ? list.map(function (f) {
      var u = f.u[0];
      var perUnit = Math.round(f.m[0] * u[1] / 100);
      return '<button class="pick" data-pf="' + f.id + '">' +
        '<span class="row__icon">' + icon(f.c === 'پروتئین' ? 'flame' : 'utensils') + '</span>' +
        '<span class="pick__body"><span class="pick__name">' + esc(f.n) + '</span>' +
        '<span class="pick__meta">' + esc(f.c) + ' · هر ' + (u[0] === 'گرم' ? '۱۰۰ گرم' : esc(u[0])) + ' ' + fa(u[0] === 'گرم' ? f.m[0] : perUnit, 0) + ' کالری</span></span>' +
        icon('plus', 'muted') + '</button>';
    }).join('') : '<div class="empty mt-4"><div class="empty__title">غذایی پیدا نشد</div><p class="empty__text">در نسخه‌ی کامل، مربی می‌تواند غذای جدید با ماکروهایش تعریف کند.</p></div>';
  }

  /* ---------- مقدار و واحد ---------- */
  function openAmount(mi, ii, item, isNew) {
    cur = { mi: mi, ii: ii, item: item, isNew: isNew };
    renderAmount();
    GP.openSheet('sheet-amount');
  }

  function stepFor(u) { return u === 'گرم' ? 10 : /قاشق|عدد|برش|کف دست|قوطی|اسکوپ|کفگیر/.test(u) ? 1 : 0.5; }

  function renderAmount() {
    var it = cur.item, f = GP.food(it.f), m = GP.macros(it), g = GP.grams(it);
    $('#am-title').textContent = f.n;
    $('#am-sub').textContent = cur.isNew ? 'افزودن به ' + prog.meals[cur.mi].name : prog.meals[cur.mi].name;

    $('#am-body').innerHTML =
      '<div class="sheet__section" style="text-align:center">' +
      '<div class="stepper"><button class="stepper__btn" data-am-step="-1" aria-label="کمتر">' + icon('minus') + '</button>' +
      '<span class="stepper__val" id="am-val">' + fa(it.a) + '</span>' +
      '<button class="stepper__btn" data-am-step="1" aria-label="بیشتر">' + icon('plus') + '</button></div>' +
      '<div class="gram-eq" id="am-eq">' + esc(it.u) + (it.u !== 'گرم' ? ' · معادل <b>' + fa(g, 0) + ' گرم</b>' : '') + '</div></div>' +

      '<div class="sheet__section"><div class="sheet__label">واحد</div><div class="chips">' +
      f.u.map(function (u) {
        return '<button class="chip chip--accent' + (u[0] === it.u ? ' is-on' : '') + '" data-am-unit="' + esc(u[0]) + '">' + esc(u[0]) +
          (u[0] !== 'گرم' ? ' <span class="muted tiny">' + fa(u[1]) + 'گ</span>' : '') + '</button>';
      }).join('') + '</div></div>' +

      '<div class="sheet__section"><div class="mgrid" id="am-macros">' + macroGrid(m) + '</div></div>';

    $('#am-del').hidden = cur.isNew;
    $('#am-done').innerHTML = icon('check') + (cur.isNew ? 'افزودن به وعده' : 'تمام');
  }

  function macroGrid(m) {
    return '<div class="mgrid__cell mgrid__cell--cal"><b>' + fa(m.cal, 0) + '</b><span>کالری</span></div>' +
      '<div class="mgrid__cell"><b>' + fa(m.p, 0) + '</b><span>پروتئین g</span></div>' +
      '<div class="mgrid__cell"><b>' + fa(m.c, 0) + '</b><span>کربو g</span></div>' +
      '<div class="mgrid__cell"><b>' + fa(m.f, 0) + '</b><span>چربی g</span></div>';
  }

  function refreshAmount() {
    var it = cur.item, g = GP.grams(it);
    $('#am-val').textContent = fa(it.a);
    $('#am-eq').innerHTML = esc(it.u) + (it.u !== 'گرم' ? ' · معادل <b>' + fa(g, 0) + ' گرم</b>' : '');
    $('#am-macros').innerHTML = macroGrid(GP.macros(it));
    if (!cur.isNew) { save(); renderAll(); }
  }

  /* ---------- هدف کالری ---------- */
  var SPLITS = [
    { id: 'hp', name: 'پروتئین بالا', p: .35, c: .35, f: .30 },
    { id: 'bal', name: 'متعادل', p: .30, c: .40, f: .30 },
    { id: 'lc', name: 'کم‌کربو', p: .40, c: .20, f: .40 },
    { id: 'bulk', name: 'حجم', p: .25, c: .50, f: .25 }
  ];

  function openTargets() {
    tg = GP.clone(prog.targets);
    renderTargets();
    GP.openSheet('sheet-targets');
  }

  function fromSplit(cal, s) {
    return { cal: cal, p: Math.round(cal * s.p / 4), c: Math.round(cal * s.c / 4), f: Math.round(cal * s.f / 9) };
  }

  function renderTargets() {
    var sug = GP.suggestTargets(student);
    $('#tg-body').innerHTML =
      '<div class="callout callout--accent mb-4">' + icon('zap') + '<div><b>پیشنهاد سیستم: ' + fa(sug.cal, 0) + ' کالری</b><br>' +
      '<span class="tiny text-2">متابولیسم پایه ' + fa(sug.bmr, 0) + ' · مصرف روزانه با فعالیت متوسط ' + fa(sug.tdee, 0) +
      (sug.adj ? ' · ' + (sug.adj < 0 ? 'کسری ' : 'مازاد ') + fa(Math.abs(sug.adj)) + ' برای «' + esc(student.goal) + '»' : '') + '</span>' +
      '<div class="mt-2"><button class="btn btn--sm btn--primary" data-tg-suggest>اعمال پیشنهاد</button></div></div></div>' +

      '<div class="sheet__section stepper-row"><div class="label">کالری روزانه</div>' +
      '<div class="stepper"><button class="stepper__btn" data-tg-cal="-50" aria-label="کمتر">' + icon('minus') + '</button>' +
      '<span class="stepper__val" style="min-width:96px">' + fa(tg.cal, 0) + '</span>' +
      '<button class="stepper__btn" data-tg-cal="50" aria-label="بیشتر">' + icon('plus') + '</button></div></div>' +

      '<div class="sheet__section"><div class="sheet__label">تقسیم ماکروها</div><div class="chips">' +
      SPLITS.map(function (s) {
        return '<button class="chip chip--accent" data-tg-split="' + s.id + '">' + s.name + ' <span class="tiny">' +
          fa(s.p * 100) + '/' + fa(s.c * 100) + '/' + fa(s.f * 100) + '</span></button>';
      }).join('') + '</div></div>' +

      '<div class="sheet__section"><div class="mgrid">' + macroGrid(tg) + '</div>' +
      '<p class="hint mt-2">پروتئین پیشنهادی برای این شاگرد حدود ' + fa(sug.p) + ' گرم (۲ گرم به ازای هر کیلو وزن) است.</p></div>';
  }

  /* ---------- رویدادها ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target, el, it;

    if ((el = t.closest('[data-food]'))) {
      var p = el.dataset.food.split(':');
      openAmount(+p[0], +p[1], prog.meals[+p[0]].items[+p[1]], false);
      return;
    }
    if ((el = t.closest('[data-add-food]'))) { openFoodPicker(+el.dataset.addFood); return; }
    if ((el = t.closest('[data-meal-menu]'))) {
      var mi = +el.dataset.mealMenu;
      $('#mm-title').textContent = prog.meals[mi].name;
      $('#mm-del').dataset.mi = mi;
      $('#mm-copy').dataset.mi = mi;
      GP.openSheet('sheet-meal-menu');
      return;
    }

    /* انتخاب غذا */
    if ((el = t.closest('[data-pf-cat]'))) {
      pf.cat = el.dataset.pfCat; pf.q = ''; $('#pf-search').value = '';
      renderFoodChips(); renderFoodList();
      return;
    }
    if ((el = t.closest('[data-pf]'))) {
      var f = GP.food(+el.dataset.pf);
      openAmount(pf.mi, -1, { f: f.id, a: f.d, u: f.u[0][0] }, true);
      return;
    }

    /* مقدار */
    if (cur && (el = t.closest('[data-am-step]'))) {
      it = cur.item;
      var step = stepFor(it.u);
      it.a = Math.max(step, Math.round(((+it.a) + (+el.dataset.amStep) * step) * 10) / 10);
      refreshAmount();
      return;
    }
    if (cur && (el = t.closest('[data-am-unit]'))) {
      it = cur.item;
      var food = GP.food(it.f);
      var grams = GP.grams(it);
      it.u = el.dataset.amUnit;
      /* با عوض شدن واحد، مقدار طوری تنظیم می‌شود که وزن تقریباً ثابت بماند */
      var per = GP.unitGrams(food, it.u), st = stepFor(it.u);
      it.a = Math.max(st, Math.round(grams / per / st) * st);
      renderAmount();
      if (!cur.isNew) { save(); renderAll(); }
      return;
    }
    if ((el = t.closest('#am-done'))) {
      if (cur.isNew) {
        var added = cur;   // بستن شیت، cur را خالی می‌کند
        prog.meals[added.mi].items.push(added.item);
        save();
        GP.closeAllSheets();
        renderAll();
        GP.toast(GP.food(added.item.f).n + ' به ' + prog.meals[added.mi].name + ' اضافه شد');
      } else {
        GP.closeSheet($('#sheet-amount'));
      }
      return;
    }
    if ((el = t.closest('#am-del'))) {
      prog.meals[cur.mi].items.splice(cur.ii, 1);
      save();
      GP.closeSheet($('#sheet-amount'));
      renderAll();
      GP.toast('حذف شد');
      return;
    }

    /* وعده */
    if ((el = t.closest('[data-meal-name]'))) {
      var name = el.dataset.mealName;
      /* «صبح ناشتا» همیشه اول روز می‌آید */
      var at = GP.isFasted(name) ? 0 : prog.meals.length;
      prog.meals.splice(at, 0, { name: name, items: [] });
      save();
      GP.closeAllSheets();
      renderAll();
      openFoodPicker(at);
      return;
    }
    if ((el = t.closest('#meal-custom-add'))) {
      var v = $('#meal-custom').value.trim();
      if (!v) return;
      prog.meals.push({ name: v, items: [] });
      $('#meal-custom').value = '';
      save(); GP.closeAllSheets(); renderAll();
      return;
    }
    if ((el = t.closest('#mm-del'))) {
      var di = +el.dataset.mi;
      if (!confirm('وعده‌ی «' + prog.meals[di].name + '» حذف شود؟')) return;
      prog.meals.splice(di, 1);
      save(); GP.closeAllSheets(); renderAll();
      return;
    }
    if ((el = t.closest('#mm-copy'))) {
      var ci = +el.dataset.mi;
      var copy = GP.clone(prog.meals[ci]);
      copy.name = copy.name + ' (کپی)';
      prog.meals.splice(ci + 1, 0, copy);
      save(); GP.closeAllSheets(); renderAll();
      GP.toast('وعده کپی شد');
      return;
    }

    /* هدف‌ها */
    if (t.closest('[data-open-targets]')) { openTargets(); return; }
    if (tg && (el = t.closest('[data-tg-cal]'))) {
      var ratio = { p: tg.p * 4 / tg.cal, c: tg.c * 4 / tg.cal, f: tg.f * 9 / tg.cal };
      tg = fromSplit(Math.max(1000, tg.cal + (+el.dataset.tgCal)), ratio);
      renderTargets();
      return;
    }
    if (tg && (el = t.closest('[data-tg-split]'))) {
      var s = SPLITS.find(function (x) { return x.id === el.dataset.tgSplit; });
      tg = fromSplit(tg.cal, s);
      renderTargets();
      return;
    }
    if (tg && t.closest('[data-tg-suggest]')) {
      var sug = GP.suggestTargets(student);
      tg = { cal: sug.cal, p: sug.p, c: sug.c, f: sug.f };
      renderTargets();
      return;
    }
    if (tg && t.closest('#tg-save')) {
      prog.targets = tg;
      save(); GP.closeAllSheets(); renderAll();
      GP.toast('هدف روزانه به‌روز شد');
      return;
    }

    if ((el = t.closest('[data-act="reset-demo"]'))) { GP.resetProgram(); location.reload(); }
    if ((el = t.closest('[data-act="save-tpl"]'))) { GP.closeAllSheets(); GP.toast('به «قالب‌های من» اضافه شد'); }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'pf-search') { pf.q = e.target.value; renderFoodChips(); renderFoodList(); }
  });

  $('#sheet-amount').addEventListener('sheet:close', function () { cur = null; });
  $('#sheet-targets').addEventListener('sheet:close', function () { tg = null; });

  /* چیپ‌های نام وعده */
  $('#meal-names').innerHTML = GP.MEAL_NAMES.map(function (n) {
    var fz = GP.isFasted(n);
    return '<button class="chip' + (fz ? ' chip--fasted' : '') + '" data-meal-name="' + esc(n) + '">' + (fz ? icon('sunrise') : '') + esc(n) + '</button>';
  }).join('');

  renderHeader();
  renderAll();
})();
