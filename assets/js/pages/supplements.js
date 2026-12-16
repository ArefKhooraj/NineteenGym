/* =============================================================
   مکمل و ویتامین (پنل مربی)

   - مکمل‌ها و ویتامین‌ها دو بخش جدا هستند
   - روی هر مورد بزنید → همان‌جا دوز، زمان مصرف، تکرار و نکته
   - زمان‌ها دکمه‌اند (صبح ناشتا، بعد از صبحانه، قبل تمرین…)؛
     زمان پیشنهادیِ هر مکمل از قبل انتخاب شده و زمان دلخواه هم می‌شود نوشت
   - هر موردی که اضافه شد از لیست انتخاب حذف می‌شود تا مربی ببیند
     چه چیزهایی هنوز مانده
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, esc = GP.esc, icon = GP.icon, fa = GP.fa;

  var prog = GP.loadProgram();
  var student = GP.student(prog.studentId);

  /* انتخاب‌گر: type نوع، cat گروه، q جست‌وجو، open شناسه‌ی باز، cfg تنظیم در حال ساخت */
  var pk = { type: 'supp', cat: 'freq', q: '', open: null, cfg: null, added: 0 };
  var editI = null;

  /* زمان‌های دلخواهی که مربی ساخته، برای دفعه‌های بعد هم می‌ماند */
  var TIMES_KEY = 'gp-custom-times';
  function customTimes() {
    try { return JSON.parse(localStorage.getItem(TIMES_KEY)) || []; } catch (e) { return []; }
  }
  function rememberTime(t) {
    var list = customTimes();
    if (list.indexOf(t) < 0 && GP.SUPP_TIMES.indexOf(t) < 0) {
      list.push(t);
      try { localStorage.setItem(TIMES_KEY, JSON.stringify(list)); } catch (e) {}
    }
  }
  function allTimes() { return GP.SUPP_TIMES.concat(customTimes()); }

  /* ---------- ذخیره ---------- */
  var saveTimer;
  function save() {
    GP.saveProgram(prog);
    var s = $('#save-state');
    s.innerHTML = icon('refresh') + 'ذخیره…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { s.innerHTML = icon('check') + 'ذخیره شد'; }, 600);
  }

  /* ---------- سربرگ ---------- */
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

  function renderSections() {
    $('#sp-sections').innerHTML = GP.suppSectionsHTML(prog.supps, {});
  }

  /* ---------- فرم تنظیم (مشترک بین انتخاب‌گر و ویرایش) ---------- */
  function chips(list, isOn, attr) {
    return list.map(function (v) {
      return '<button class="chip chip--accent' + (isOn(v) ? ' is-on' : '') + '" ' + attr + '="' + esc(v) + '">' + esc(v) + '</button>';
    }).join('');
  }

  function cfgHTML(c, s, mode) {
    var customDose = s.ds.indexOf(c.d) < 0 ? c.d : '';
    var times = allTimes();
    /* زمانی که روی همین مورد دستی نوشته شده ولی در لیست نیست */
    c.t.forEach(function (t) { if (times.indexOf(t) < 0) times.push(t); });

    return '<div class="sp-cfg" data-cfg="' + mode + '">' +
      '<div class="pick-cfg__label">دوز</div>' +
      '<div class="chips pick-cfg__chips">' + chips(s.ds, function (v) { return v === c.d; }, 'data-c-dose') + '</div>' +
      '<input class="input pick-cfg__input" data-c-dose-input value="' + esc(customDose) + '" placeholder="دوز دیگر، مثلاً ۴ عدد یا ۷ گرم">' +

      '<div class="pick-cfg__label">زمان مصرف <span class="muted">· چند زمان هم می‌شود</span></div>' +
      '<div class="chips pick-cfg__chips">' + times.map(function (t) {
        var on = c.t.indexOf(t) >= 0;
        return '<button class="chip chip--accent' + (on ? ' is-on' : '') + (GP.isFasted(t) ? ' chip--fasted' : '') + '" data-c-time="' + esc(t) + '">' +
          (on ? icon('check') : '') + esc(t) + (t === s.tm ? ' <span class="chip__hint">پیشنهاد</span>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="sp-cfg__add-time">' +
        '<input class="input" data-c-time-input placeholder="زمان دیگر، مثلاً ۳۰ دقیقه قبل از هوازی">' +
        '<button class="btn btn--secondary btn--sm" data-c-time-add>' + icon('plus') + 'افزودن</button>' +
      '</div>' +

      '<div class="pick-cfg__label">تکرار</div>' +
      '<div class="chips pick-cfg__chips">' + chips(GP.SUPP_FREQS, function (v) { return v === c.fq; }, 'data-c-fq') + '</div>' +

      '<div class="pick-cfg__label">نکته برای شاگرد</div>' +
      '<div class="chips pick-cfg__chips">' + chips(GP.SUPP_NOTES, function (v) { return v === c.note; }, 'data-c-note') + '</div>' +
      '<input class="input pick-cfg__input" data-c-note-input value="' + esc(GP.SUPP_NOTES.indexOf(c.note) < 0 ? c.note : '') + '" placeholder="نکته‌ی دلخواه…">' +

      (mode === 'pick'
        ? '<div class="pick-cfg__foot"><span class="hint" data-c-warn>' + (c.t.length ? '' : 'حداقل یک زمان مصرف انتخاب کنید') + '</span>' +
          '<button class="btn btn--primary btn--sm" data-c-add' + (c.t.length ? '' : ' disabled') + '>' + icon('plus') + 'افزودن به برنامه</button></div>'
        : '') +
    '</div>';
  }

  /* ---------- انتخاب‌گر ---------- */
  function addedIds() { return prog.supps.map(function (x) { return x.s; }); }

  function openPicker(type) {
    pk = { type: type, cat: 'freq', q: '', open: null, cfg: null, added: 0 };
    $('#sp-search').value = '';
    renderPickerHead();
    renderPickerChips();
    renderPicker();
    GP.openSheet('sheet-sp-picker');
  }

  function renderPickerHead() {
    var T = GP.SUPP_TYPES[pk.type];
    $('#sp-title').textContent = 'افزودن ' + T.one;
    var left = GP.SUPPS.filter(function (s) { return s.t === pk.type && addedIds().indexOf(s.id) < 0; }).length;
    var have = prog.supps.filter(function (x) { var s = GP.supp(x.s); return s && s.t === pk.type; }).length;
    $('#sp-sub').textContent = fa(have) + ' مورد در برنامه · ' + fa(left) + ' مورد دیگر در لیست';
    $('#sp-type').innerHTML = ['supp', 'vit'].map(function (t) {
      return '<button class="seg__btn' + (t === pk.type ? ' is-on' : '') + '" data-sp-type="' + t + '">' + icon(GP.SUPP_TYPES[t].icon) + GP.SUPP_TYPES[t].one + '</button>';
    }).join('');
    $('#sp-done').textContent = pk.added ? 'تمام · ' + fa(pk.added) + ' مورد اضافه شد' : 'تمام';
  }

  function renderPickerChips() {
    var list = [['freq', 'پرکاربرد'], ['all', 'همه']].concat(GP.SUPP_GROUPS[pk.type].map(function (g) { return [g, g]; }));
    $('#sp-chips').innerHTML = list.map(function (c) {
      return '<button class="chip' + (pk.cat === c[0] && !pk.q ? ' is-on' : '') + '" data-sp-cat="' + esc(c[0]) + '">' +
        (c[0] === 'freq' ? icon('star') : '') + esc(c[1]) + '</button>';
    }).join('');
  }

  function rowHTML(s) {
    var open = pk.open === s.id;
    return '<div class="pick-item' + (open ? ' is-on is-open' : '') + '" data-sp-item="' + s.id + '">' +
      '<button class="pick" data-sp-pick="' + s.id + '" aria-expanded="' + open + '">' +
        '<span class="row__icon' + (s.t === 'vit' ? ' row__icon--info' : '') + '">' + icon(s.t === 'vit' ? 'shield' : 'pill') + '</span>' +
        '<span class="pick__body"><span class="pick__name">' + esc(s.n) + '</span>' +
        '<span class="pick__meta">' + esc(s.en) + ' · پیشنهاد: ' + esc(s.tm) + '</span></span>' +
        icon(open ? 'chevron-down' : 'plus', 'muted') +
      '</button>' +
      (open ? cfgHTML(pk.cfg, s, 'pick') : '') +
    '</div>';
  }

  function renderPicker() {
    var q = GP.norm(pk.q), have = addedIds();
    var base = GP.SUPPS.filter(function (s) { return s.t === pk.type && have.indexOf(s.id) < 0; });
    var list;
    if (q) list = base.filter(function (s) { return GP.norm(s.n + ' ' + s.en + ' ' + s.g).indexOf(q) >= 0 || s.en.toLowerCase().indexOf(pk.q.trim().toLowerCase()) >= 0; });
    else if (pk.cat === 'freq') list = GP.FREQUENT_SUPPS[pk.type].map(GP.supp).filter(function (s) { return have.indexOf(s.id) < 0; });
    else if (pk.cat === 'all') list = base;
    else list = base.filter(function (s) { return s.g === pk.cat; });

    var html = '';
    if (!q && pk.cat === 'all') {
      var last = '';
      list.forEach(function (s) {
        if (s.g !== last) { html += '<div class="pick-group">' + esc(s.g) + '</div>'; last = s.g; }
        html += rowHTML(s);
      });
    } else {
      html = list.map(rowHTML).join('');
    }

    if (!list.length && !q) {
      html = '<div class="empty mt-4"><div class="empty__icon">' + icon('check', 'i--lg') + '</div>' +
        '<div class="empty__title">همه‌ی این گروه اضافه شده</div><p class="empty__text">گروه دیگری را ببینید یا جست‌وجو کنید.</p></div>';
    }
    if (q && !GP.SUPPS.some(function (s) { return GP.norm(s.n) === q; })) {
      html += '<button class="pick pick--new" data-sp-custom><span class="check">' + icon('plus') + '</span>' +
        '<span class="pick__body"><span class="pick__name">افزودن «' + esc(pk.q.trim()) + '»</span>' +
        '<span class="pick__meta">به‌عنوان ' + GP.SUPP_TYPES[pk.type].one + ' شخصی شما ذخیره می‌شود</span></span></button>';
    }
    $('#sp-list').innerHTML = html;
  }

  function newCfg(s) {
    return { d: s.ds[0], t: [s.tm], fq: 'هر روز', note: '' };
  }

  function openItem(id) {
    if (pk.open === id) { pk.open = null; pk.cfg = null; }
    else { pk.open = id; pk.cfg = newCfg(GP.supp(id)); }
    renderPicker();
    var el = $('[data-sp-item="' + id + '"]');
    if (el && pk.open === id && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function refreshOpen() {
    var el = $('[data-sp-item="' + pk.open + '"]');
    if (el) el.outerHTML = rowHTML(GP.supp(pk.open));
  }

  function addOpen() {
    var s = GP.supp(pk.open), c = pk.cfg;
    if (!c.t.length) return;
    prog.supps.push({ s: s.id, d: c.d, t: GP.sortTimes(c.t), fq: c.fq, note: c.note });
    pk.added++;
    pk.open = null;
    pk.cfg = null;
    save();
    renderSections();
    renderPickerHead();
    renderPicker();     // مورد اضافه‌شده دیگر در لیست نیست
    GP.toast('«' + s.n + '» اضافه شد');
  }

  /* ---------- ویرایش ---------- */
  function openEdit(i) {
    editI = i;
    renderEdit();
    GP.openSheet('sheet-sp-edit');
  }
  function renderEdit() {
    var it = prog.supps[editI], s = GP.supp(it.s);
    $('#spe-title').textContent = s.n;
    $('#spe-sub').textContent = GP.SUPP_TYPES[s.t].one + ' · ' + s.g;
    $('#spe-body').innerHTML = cfgHTML(it, s, 'edit');
  }

  /* کدام تنظیم در حال تغییر است؟ */
  function cfgOf(el) {
    var box = el.closest('[data-cfg]');
    if (!box) return null;
    return box.dataset.cfg === 'edit' ? prog.supps[editI] : pk.cfg;
  }
  function rerender(el) {
    var mode = el.closest('[data-cfg]').dataset.cfg;
    if (mode === 'edit') { renderEdit(); save(); renderSections(); }
    else refreshOpen();
  }

  /* ---------- رویدادها ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target, el, c;

    if ((el = t.closest('[data-sp-open]'))) { openPicker(el.dataset.spOpen); return; }
    if ((el = t.closest('[data-sp]'))) { openEdit(+el.dataset.sp); return; }

    if ((el = t.closest('[data-sp-type]'))) {
      pk.type = el.dataset.spType; pk.cat = 'freq'; pk.open = null; pk.cfg = null;
      renderPickerHead(); renderPickerChips(); renderPicker();
      return;
    }
    if ((el = t.closest('[data-sp-cat]'))) {
      pk.cat = el.dataset.spCat; pk.q = ''; $('#sp-search').value = '';
      renderPickerChips(); renderPicker();
      $('#sp-list').parentElement.scrollTop = 0;
      return;
    }
    if ((el = t.closest('[data-sp-pick]'))) { openItem(+el.dataset.spPick); return; }
    if (t.closest('[data-sp-custom]')) {
      var name = pk.q.trim();
      var id = Math.max.apply(null, GP.SUPPS.map(function (x) { return x.id; }).concat([999])) + 1;
      var item = { id: id, t: pk.type, g: 'شخصی', n: name, en: '', ds: ['۱ عدد', '۲ عدد'], tm: 'بعد از صبحانه' };
      GP.SUPPS.push(item);
      prog.customSupps.push(item);
      save();
      pk.q = ''; $('#sp-search').value = '';
      pk.cat = 'all';
      renderPickerChips();
      openItem(id);
      return;
    }

    /* تنظیمات */
    c = cfgOf(t);
    if (!c) return;
    if ((el = t.closest('[data-c-dose]'))) { c.d = el.dataset.cDose; rerender(el); return; }
    if ((el = t.closest('[data-c-time]'))) {
      var v = el.dataset.cTime, k = c.t.indexOf(v);
      if (k >= 0) c.t.splice(k, 1); else c.t.push(v);
      c.t = GP.sortTimes(c.t);
      rerender(el);
      return;
    }
    if ((el = t.closest('[data-c-time-add]'))) {
      var inp = el.parentElement.querySelector('[data-c-time-input]');
      var nt = inp.value.trim();
      if (!nt) { inp.focus(); return; }
      rememberTime(nt);
      if (c.t.indexOf(nt) < 0) c.t.push(nt);
      c.t = GP.sortTimes(c.t);
      rerender(el);
      return;
    }
    if ((el = t.closest('[data-c-fq]'))) { c.fq = el.dataset.cFq; rerender(el); return; }
    if ((el = t.closest('[data-c-note]'))) { c.note = c.note === el.dataset.cNote ? '' : el.dataset.cNote; rerender(el); return; }
    if (t.closest('[data-c-add]')) { addOpen(); return; }
  });

  /* ورودی‌های متنی: بدون رندر دوباره تا کیبورد بسته نشود */
  document.addEventListener('input', function (e) {
    var t = e.target, c;
    if (t.id === 'sp-search') { pk.q = t.value; pk.open = null; renderPickerChips(); renderPicker(); return; }
    c = cfgOf(t);
    if (!c) return;
    var box = t.closest('[data-cfg]');
    if (t.hasAttribute('data-c-dose-input')) {
      var s = GP.supp(box.dataset.cfg === 'edit' ? prog.supps[editI].s : pk.open);
      c.d = GP.faDigits(t.value.trim()) || s.ds[0];
      GP.$$('[data-c-dose]', box).forEach(function (b) { b.classList.toggle('is-on', b.dataset.cDose === c.d); });
    } else if (t.hasAttribute('data-c-note-input')) {
      c.note = t.value.trim();
      GP.$$('[data-c-note]', box).forEach(function (b) { b.classList.remove('is-on'); });
    } else return;
    if (box.dataset.cfg === 'edit') { save(); renderSections(); }
  });

  /* Enter در «زمان دیگر» = افزودن */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-c-time-input')) {
      e.preventDefault();
      e.target.parentElement.querySelector('[data-c-time-add]').click();
    }
  });

  $('#spe-del').addEventListener('click', function () {
    var s = GP.supp(prog.supps[editI].s);
    prog.supps.splice(editI, 1);
    save();
    GP.closeSheet($('#sheet-sp-edit'));
    renderSections();
    GP.toast('«' + s.n + '» حذف شد و دوباره در لیست انتخاب هست');
  });
  $('#sheet-sp-edit').addEventListener('sheet:close', function () {
    /* زمانی نماند → همان زمان پیشنهادی */
    var it = prog.supps[editI];
    if (it && !it.t.length) { it.t = [GP.supp(it.s).tm]; save(); renderSections(); }
    editI = null;
  });

  renderHeader();
  renderSections();
  if (/#add-vit/.test(location.hash)) openPicker('vit');
  else if (/#add/.test(location.hash)) openPicker('supp');
})();
