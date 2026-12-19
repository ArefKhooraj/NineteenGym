/* =============================================================
   سازنده‌ی برنامه‌ی تمرینی (پنل مربی)

   اصل طراحی: مربی با گوشی، وسط باشگاه، در کمترین لمس برنامه بسازد.
   - انتخاب چند حرکت با هم، با پیش‌فرض ست و تکرار خود مربی
   - سوپرست: چند حرکت را انتخاب کن ← «سوپرست کن» (یا لمس طولانی)
   - ست / تکرار / استراحت با چیپ و استپر، بدون کیبورد
   - کپی روز، شروع از قالب، ذخیره‌ی خودکار
   ============================================================= */
(function () {
  var GP = window.GP, $ = GP.$, esc = GP.esc, icon = GP.icon, fa = GP.fa;

  var prog = GP.loadProgram();
  var student = GP.student(prog.studentId);
  var dayIdx = GP.todayIdx();

  var selecting = false;
  var picked = [];
  var editI = null;
  var pk = { sel: [], muscle: 'freq', q: '' };
  var copyMode = 'to';
  var copySel = [];

  var day = function () { return prog.days[dayIdx]; };

  /* هر روز دو بخش دارد: «صبح ناشتا» (d.fasted) و تمرین اصلی (d.items).
     sec می‌گوید انتخاب، ویرایش و افزودن روی کدام بخش است. */
  var sec = 'main';
  function items(d) { d = d || day(); return sec === 'fasted' ? d.fasted : d.items; }
  function setItems(a) { if (sec === 'fasted') day().fasted = a; else day().items = a; }
  function secOf(el) { var box = el.closest('[data-sec]'); return box ? box.dataset.sec : 'main'; }

  /* ---------- ذخیره‌ی خودکار ---------- */
  var saveTimer;
  function save() {
    GP.saveProgram(prog);
    var s = $('#save-state');
    s.innerHTML = icon('refresh') + 'ذخیره…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { s.innerHTML = icon('check') + 'ذخیره شد'; }, 600);
  }

  /* ---------- سربرگ ---------- */
  function renderHeader() { GP.builderHeader(student, prog, 'برنامه‌ی تمرینی'); }

  /* ---------- نوار روزها ---------- */
  function renderDays() {
    var today = GP.todayIdx();
    $('#days').innerHTML = prog.days.map(function (d, i) {
      var cls = 'day' +
        (d.rest ? ' day--rest' : '') +
        (!d.rest && !d.items.length ? ' day--empty' : '') +
        (i === dayIdx ? ' is-on' : '') +
        (i === today ? ' is-today' : '');
      return '<button class="' + cls + '" data-day="' + i + '" role="tab" aria-selected="' + (i === dayIdx) + '">' +
        '<span class="day__name">' + GP.DAYS[i] + '</span><span class="day__meta">' + GP.dayMeta(d) + '</span></button>';
    }).join('');
    var on = $('.day.is-on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  /* ---------- بدنه‌ی روز ---------- */
  function renderBody() {
    var d = day();
    $('#day-label').textContent = GP.DAYS[dayIdx] + (dayIdx === GP.todayIdx() ? ' · امروز' : '');

    var t = $('#day-title');
    t.value = d.rest ? 'روز استراحت' : (d.title || '');
    t.disabled = d.rest;

    var html, fz = fastedHTML(d);
    if (d.rest) {
      html = fz +
        '<div class="restday"><div class="restday__icon">' + icon('moon') + '</div>' +
        '<div class="restday__title">روز استراحت</div>' +
        '<p class="muted small">شاگرد این روز را صریحاً «استراحت» می‌بیند — نه یک روز جاافتاده.</p>' +
        '<button class="btn btn--secondary mt-2" data-act="toggle-rest">' + icon('dumbbell') + 'تبدیل به روز تمرین</button></div>';
    } else if (!d.items.length) {
      html = fz +
        '<div class="empty"><div class="empty__icon">' + icon('dumbbell', 'i--lg') + '</div>' +
        '<div class="empty__title">' + GP.DAYS[dayIdx] + ' هنوز خالی است</div>' +
        '<p class="empty__text">حرکت اضافه کنید، از روز دیگری کپی کنید، یا اگر تمرین ندارد استراحتش بزنید.</p>' +
        '<div class="empty__actions">' +
        '<button class="btn btn--primary" data-act="open-picker">' + icon('plus') + 'افزودن حرکت</button>' +
        '<button class="btn btn--secondary" data-act="copy-from">' + icon('copy') + 'کپی از روز دیگر</button>' +
        '<button class="btn btn--ghost" data-act="toggle-rest">' + icon('moon') + 'روز استراحت</button>' +
        '</div></div>';
    } else {
      html = fz + (d.fasted.length ? '<div class="main-head">' + icon('dumbbell') + 'تمرین اصلی</div>' : '') +
        '<div class="ex-list" data-sec="main">' + GP.blocksHTML(d.items, { selecting: selecting && sec === 'main', picked: picked }) + '</div>' +
        ssHintHTML(d) +
        (selecting ? '' : '<button class="add-inline" data-act="open-picker">' + icon('plus') + 'افزودن حرکت</button>');
    }
    $('#day-body').innerHTML = html;
  }

  /* راهنمای یک‌باره: لمس طولانی برای سوپرست را مربی خودش کشف نمی‌کند.
     با بستن، یا اولین بار که انتخاب/سوپرست را استفاده کند، دیگر نمی‌آید. */
  var HINT_KEY = 'gp-hint-superset';
  function hintSeen() { try { return !!localStorage.getItem(HINT_KEY); } catch (e) { return true; } }
  function markHint() { try { localStorage.setItem(HINT_KEY, '1'); } catch (e) {} }
  function ssHintHTML(d) {
    if (selecting || hintSeen() || d.items.length < 2) return '';
    return '<div class="tip" role="note">' + icon('link') +
      '<p><b>نکته:</b> انگشتت را روی یک حرکت نگه دار تا چند حرکت را با هم انتخاب کنی و <b>سوپرست</b> بسازی.</p>' +
      '<button class="icon-btn icon-btn--sm" data-act="hint-close" aria-label="بستن راهنما">' + icon('x') + '</button></div>';
  }

  /* بخش «صبح ناشتا»: هوازی ناشتا و… جدا از جلسه‌ی اصلی.
     بیشتر روزها ناشتا ندارند، پس تا خالی است جایی نمی‌گیرد و
     از منوی ⋮ روز اضافه می‌شود. */
  function fastedHTML(d) {
    if (!d.fasted.length) return '';
    return '<section class="fasted"><div class="fasted__head">' + icon('sunrise') + 'صبح ناشتا <small>قبل از صبحانه</small></div>' +
      '<div class="ex-list" data-sec="fasted">' + GP.blocksHTML(d.fasted, { selecting: selecting && sec === 'fasted', picked: picked }) + '</div>' +
      (selecting ? '' : '<button class="add-inline" data-act="open-picker" data-sec="fasted">' + icon('plus') + 'افزودن به ناشتا</button>') +
      '</section>';
  }

  /* ---------- نوار عمل پایین ---------- */
  function renderActions() {
    var d = day(), a = $('#actions');
    if (selecting) {
      var n = picked.length;
      a.innerHTML =
        '<button class="btn btn--secondary" data-act="sel-cancel">لغو</button>' +
        '<button class="icon-btn icon-btn--filled btn--danger" data-act="sel-delete" aria-label="حذف انتخاب‌شده‌ها"' + (n ? '' : ' disabled') + '>' + icon('trash') + '</button>' +
        '<button class="btn btn--primary" data-act="sel-superset"' + (n < 2 ? ' disabled' : '') + '>' + icon('link') +
        (n < 2 ? 'حداقل ۲ حرکت انتخاب کنید' : GP.supersetName(n) + ' کن (' + fa(n) + ')') + '</button>';
      return;
    }
    var canSelect = !d.rest && d.items.length > 1;
    a.innerHTML =
      (canSelect ? '<button class="btn btn--secondary btn--lg" data-act="sel-start" aria-label="انتخاب چند حرکت">' + icon('select') + '<span class="desktop-only">انتخاب</span></button>' : '') +
      '<button class="btn btn--primary btn--lg" data-act="open-picker">' + icon('plus') + 'افزودن حرکت</button>';
  }

  /* ---------- منوی روز ---------- */
  function menuItem(ic, title, sub, act, disabled, danger) {
    return '<button class="menu__item' + (danger ? ' menu__item--danger' : '') + '" data-act="' + act + '"' + (disabled ? ' disabled' : '') + '>' +
      '<span class="row__icon">' + icon(ic) + '</span><span class="grow">' + title + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>';
  }

  function renderDayMenu() {
    var d = day();
    $('#day-sheet-title').textContent = GP.DAYS[dayIdx] + (d.title && !d.rest ? ' · ' + d.title : '');
    $('#day-menu').innerHTML =
      (d.fasted.length ? '' : menuItem('sunrise', 'افزودن تمرین صبح ناشتا', 'مثلاً هوازی ناشتا، جدا از جلسه‌ی اصلی', 'add-fasted')) +
      menuItem('copy', 'کپی این روز به…', 'مثلاً همین تمرین برای روز دوم سینه', 'copy-to', d.rest || !d.items.length) +
      menuItem('refresh', 'جایگزینی با روز دیگر', 'محتوای یک روز دیگر اینجا کپی می‌شود', 'copy-from') +
      menuItem(d.rest ? 'dumbbell' : 'moon', d.rest ? 'تبدیل به روز تمرین' : 'تبدیل به روز استراحت', '', 'toggle-rest') +
      ((d.items.length && !d.rest) || d.fasted.length ? menuItem('trash', 'پاک کردن همه‌ی حرکات', 'تمرین اصلی و صبح ناشتا', 'clear-day', false, true) : '');
  }

  function renderAll() {
    renderDays();
    renderBody();
    renderActions();
    renderDayMenu();
  }

  function exitSelect() { selecting = false; picked = []; }

  /* قبل از هر حذف، از روز فعلی عکس می‌گیریم تا «برگردان» آن را برگرداند.
     پیام بعد از رندر نشان داده می‌شود (setTimeout) تا روی تغییرات بیاید. */
  function undoDay(msg) {
    var di = dayIdx, snap = GP.clone(prog.days[di]);
    setTimeout(function () {
      GP.undoToast(msg, function () {
        prog.days[di] = snap;
        dayIdx = di;
        sec = 'main';
        exitSelect();
        save();
        renderAll();
      });
    });
  }

  /* ---------- سوپرست ---------- */
  function makeSuperset() {
    var list = items();
    var idx = picked.slice().sort(function (a, b) { return a - b; });
    if (idx.length < 2) return;

    var id = Math.max.apply(null, [0].concat(list.map(function (x) { return x.ss || 0; }))) + 1;
    var moving = idx.map(function (i) { return list[i]; });
    var rest = list.filter(function (_, i) { return idx.indexOf(i) < 0; });
    var pos = list.slice(0, idx[0]).filter(function (_, i) { return idx.indexOf(i) < 0; }).length;

    moving.forEach(function (m, k) {
      m.ss = id;
      if (k < moving.length - 1) m.rest = 0;   // بین اعضای سوپرست استراحت نیست
    });
    Array.prototype.splice.apply(rest, [pos, 0].concat(moving));
    GP.normalize(rest);
    setItems(rest);

    exitSelect();
    save();
    renderAll();
    GP.toast(GP.supersetName(moving.length) + ' ساخته شد');
  }

  /* جابه‌جایی: حرکت تکی کل بلوکش را جابه‌جا می‌کند؛ عضو سوپرست فقط داخل سوپرست */
  function move(i, dir) {
    var list = items(), it = list[i];
    var blocks = GP.blocks(list);
    var bi = blocks.findIndex(function (b) { return b.items.some(function (x) { return x.i === i; }); });
    var b = blocks[bi];

    if (GP.isSuperset(b)) {
      var k = b.items.findIndex(function (x) { return x.i === i; });
      var k2 = k + dir;
      if (k2 < 0 || k2 >= b.items.length) return i;
      var j = b.items[k2].i;
      var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
      return j;
    }
    var bj = bi + dir;
    if (bj < 0 || bj >= blocks.length) return i;
    var t = blocks[bi]; blocks[bi] = blocks[bj]; blocks[bj] = t;
    list = blocks.reduce(function (acc, x) { return acc.concat(x.items.map(function (y) { return y.it; })); }, []);
    setItems(list);
    return list.indexOf(it);
  }

  /* ---------- انتخاب‌گر حرکت ---------- */
  /* pk.sel: ترتیب انتخاب · pk.cfg[id]: ست/تکرار/استراحت هر حرکت · pk.open: حرکتی که تنظیماتش باز است */
  function openPicker() {
    pk = { sel: [], cfg: {}, open: null, muscle: 'freq', q: '' };
    $('#pk-search').value = '';
    $('#pk-ss').checked = false;
    $('#pk-title').textContent = 'افزودن حرکت · ' + GP.DAYS[dayIdx] + (sec === 'fasted' ? ' · صبح ناشتا' : '');
    renderPickerChips();
    renderPicker();
    GP.openSheet('sheet-picker');
  }

  function renderPickerChips() {
    var list = [['freq', 'پرکاربرد من', 'star'], ['all', 'همه']].concat(GP.MUSCLES.map(function (m) { return [m, m]; }));
    $('#pk-chips').innerHTML = list.map(function (c) {
      return '<button class="chip' + (pk.muscle === c[0] && !pk.q ? ' is-on' : '') + '" data-pk-muscle="' + c[0] + '">' +
        (c[2] ? icon(c[2]) : '') + c[1] + '</button>';
    }).join('');
  }

  /* مقدار اولیه‌ی حرکت تازه‌انتخاب‌شده: اگر مربی قبلاً همین حرکت را در برنامه
     داده، همان ست و تکرار؛ وگرنه پیش‌فرض‌های مربی */
  function startConfig(id) {
    var found = null;
    prog.days.forEach(function (d) { d.items.concat(d.fasted).forEach(function (it) { if (it.ex === id) found = it; }); });
    if (found) {
      return { sets: found.sets, reps: found.reps, rest: found.rest || GP.DEFAULTS.rest, from: 'last' };
    }
    return { sets: GP.DEFAULTS.sets, reps: GP.DEFAULTS.reps, rest: GP.DEFAULTS.rest, from: 'default' };
  }

  /* پنل تنظیم داخل لیست: همان‌جا که حرکت انتخاب می‌شود */
  function pickCfgHTML(id) {
    var c = pk.cfg[id];
    var isPreset = GP.REP_PRESETS.indexOf(c.reps) >= 0;
    return '<div class="pick-cfg">' +
      '<div class="pick-cfg__row">' +
        '<span class="pick-cfg__label">تعداد ست</span>' +
        '<div class="stepper stepper--sm">' +
          '<button class="stepper__btn" data-pk-sets="-1" aria-label="یک ست کمتر">' + icon('minus') + '</button>' +
          '<span class="stepper__val">' + fa(c.sets) + '</span>' +
          '<button class="stepper__btn" data-pk-sets="1" aria-label="یک ست بیشتر">' + icon('plus') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="pick-cfg__label">تکرار</div>' +
      '<div class="chips pick-cfg__chips">' + GP.REP_PRESETS.map(function (r) {
        return '<button class="chip chip--accent' + (r === c.reps ? ' is-on' : '') + '" data-pk-reps="' + esc(r) + '">' + esc(r) + '</button>';
      }).join('') + '</div>' +
      '<input class="input pick-cfg__input" data-pk-reps-input value="' + (isPreset ? '' : esc(c.reps)) + '" placeholder="یا بنویسید: ۲۰ دقیقه، ۴۵ ثانیه، ۱۲ هر طرف…">' +
      '<div class="pick-cfg__label">استراحت</div>' +
      '<div class="chips pick-cfg__chips">' + GP.REST_PRESETS.map(function (r) {
        return '<button class="chip chip--accent' + (r === (+c.rest || 0) ? ' is-on' : '') + '" data-pk-rest="' + r + '">' + GP.restShort(r) + '</button>';
      }).join('') + '</div>' +
      '<div class="pick-cfg__foot"><span class="hint">' + (c.from === 'last' ? 'مثل آخرین باری که این حرکت را دادید' : 'از پیش‌فرض‌های شما') + '</span>' +
      '<button class="btn btn--ghost btn--sm" data-pk-close>' + icon('check') + 'تأیید</button></div>' +
    '</div>';
  }

  function pickRow(e) {
    var k = pk.sel.indexOf(e.id), on = k >= 0, open = on && pk.open === e.id;
    var dose = on ? '<span class="pick__dose">' + esc(GP.doseText(pk.cfg[e.id])) + icon(open ? 'chevron-down' : 'edit', 'i--sm') + '</span>' : '';
    return '<div class="pick-item' + (on ? ' is-on' : '') + (open ? ' is-open' : '') + '" data-pk-item="' + e.id + '">' +
      '<button class="pick' + (on ? ' is-on' : '') + '" data-pk="' + e.id + '" aria-expanded="' + open + '">' +
        '<span class="check' + (on ? ' is-on' : '') + '" data-pk-toggle title="' + (on ? 'برداشتن از انتخاب' : 'انتخاب') + '">' + (on ? fa(k + 1) : '') + '</span>' +
        GP.exThumbHTML(e, 'ex-thumb--sm') +
        '<span class="pick__body"><span class="pick__name">' + esc(e.n) + '</span>' +
        '<span class="pick__meta">' + esc(e.m) + ' · ' + esc(e.g) + '</span></span>' + dose +
      '</button>' +
      (open ? pickCfgHTML(e.id) : '') +
    '</div>';
  }

  function refreshPickItem(id) {
    var el = $('[data-pk-item="' + id + '"]');
    if (el) el.outerHTML = pickRow(GP.ex(id));
    updatePickerFoot();
  }

  function renderPicker() {
    var q = GP.norm(pk.q), list, html = '';

    if (q) list = GP.EXERCISES.filter(function (e) { return GP.norm(e.n + ' ' + e.m + ' ' + e.g).indexOf(q) >= 0; });
    else if (pk.muscle === 'freq') list = GP.FREQUENT.map(GP.ex);
    else if (pk.muscle === 'all') list = GP.EXERCISES;
    else list = GP.EXERCISES.filter(function (e) { return e.m === pk.muscle; });

    if (!q && pk.muscle === 'all') {
      var last = '';
      list.forEach(function (e) {
        if (e.m !== last) { html += '<div class="pick-group">' + esc(e.m) + '</div>'; last = e.m; }
        html += pickRow(e);
      });
    } else {
      html = list.map(pickRow).join('');
    }

    if (q && !list.some(function (e) { return GP.norm(e.n) === q; })) {
      html += '<button class="pick pick--new" data-act="pk-custom"><span class="check">' + icon('plus') + '</span>' +
        '<span class="pick__body"><span class="pick__name">افزودن «' + esc(pk.q.trim()) + '»</span>' +
        '<span class="pick__meta">به‌عنوان حرکت شخصی شما ذخیره می‌شود</span></span></button>';
    }
    $('#pk-list').innerHTML = html;
    updatePickerFoot();
  }

  function updatePickerFoot() {
    var n = pk.sel.length, ss = $('#pk-ss').checked;
    $('#pk-ss-wrap').hidden = n < 2;
    var b = $('#pk-add');
    b.disabled = !n;
    b.innerHTML = n
      ? icon('plus') + 'افزودن ' + fa(n) + ' حرکت' + (ss && n > 1 ? ' · ' + GP.supersetName(n) : '')
      : 'حرکت‌ها را انتخاب کنید';
  }

  function pickerAdd() {
    var d = day(), list = items();
    if (sec === 'main') d.rest = false;   // ناشتا روی روز استراحت هم مجاز است
    var n = pk.sel.length;
    var ss = null;
    if ($('#pk-ss').checked && n > 1) {
      ss = Math.max.apply(null, [0].concat(list.map(function (x) { return x.ss || 0; }))) + 1;
    }
    pk.sel.forEach(function (id, k) {
      var c = pk.cfg[id];
      list.push({
        ex: id,
        sets: c.sets,
        reps: c.reps,
        rest: ss && k < n - 1 ? 0 : c.rest,   // بین اعضای سوپرست استراحت نیست
        note: '',
        ss: ss
      });
    });
    save();
    GP.closeSheet($('#sheet-picker'));
    renderAll();
    GP.toast(fa(n) + ' حرکت' + (sec === 'fasted' ? ' به صبح ناشتا' : '') + ' اضافه شد' + (ss ? ' به‌صورت ' + GP.supersetName(n) : ''));
  }

  /* ---------- ویرایش یک حرکت ---------- */
  function openEdit(i) {
    editI = i;
    renderEdit();
    GP.openSheet('sheet-edit');
  }

  function chipRow(list, cur, attr, label) {
    return list.map(function (v) {
      return '<button class="chip chip--accent' + (v === cur ? ' is-on' : '') + '" ' + attr + '="' + esc(v) + '">' + esc(label ? label(v) : v) + '</button>';
    }).join('');
  }

  function renderEdit() {
    var it = items()[editI];
    if (!it) return;
    var ex = GP.ex(it.ex);

    $('#edit-body').innerHTML =
      '<div class="edit-hero"><span class="row__icon row__icon--accent">' + icon('dumbbell') + '</span>' +
      '<div class="grow"><div class="edit-hero__name">' + esc(ex.n) + '</div>' +
      '<div class="muted tiny">' + esc(ex.m) + ' · ' + esc(ex.g) + (it.ss != null ? ' · عضو سوپرست' : '') + (sec === 'fasted' ? ' · صبح ناشتا' : '') + '</div></div></div>' +

      '<div class="dose-preview" id="ed-preview">' + GP.doseHTML(it) + '</div>' +

      '<div class="sheet__section stepper-row"><div><div class="label">تعداد ست</div>' +
      '<div class="hint">' + (it.ss != null ? 'هر عضو سوپرست ست خودش را دارد' : 'پیش‌فرض شما: ' + fa(GP.DEFAULTS.sets) + ' ست') + '</div></div>' +
      '<div class="stepper"><button class="stepper__btn" data-ed-sets="-1" aria-label="یک ست کمتر">' + icon('minus') + '</button>' +
      '<span class="stepper__val" id="ed-sets">' + fa(it.sets) + '</span>' +
      '<button class="stepper__btn" data-ed-sets="1" aria-label="یک ست بیشتر">' + icon('plus') + '</button></div></div>' +

      '<div class="sheet__section"><div class="sheet__label">تکرار</div>' +
      '<div class="chips">' + chipRow(GP.REP_PRESETS, it.reps, 'data-ed-reps') + '</div>' +
      '<input class="input mt-2" id="ed-reps-input" value="' + esc(it.reps) + '" placeholder="یا بنویسید: ۲۰ دقیقه، ۴۵ ثانیه، ۱۲ هر طرف…"></div>' +

      '<div class="sheet__section"><div class="sheet__label">استراحت بعد از هر ست</div>' +
      '<div class="chips">' + GP.REST_PRESETS.map(function (r) {
        return '<button class="chip chip--accent' + (r === (+it.rest || 0) ? ' is-on' : '') + '" data-ed-rest="' + r + '">' + GP.restShort(r) + '</button>';
      }).join('') + '</div></div>' +

      '<div class="sheet__section"><div class="sheet__label">یادداشت برای شاگرد</div>' +
      '<div class="chips">' + chipRow(GP.NOTE_PRESETS, it.note, 'data-ed-note') + '</div>' +
      '<input class="input mt-2" id="ed-note-input" value="' + esc(it.note) + '" placeholder="یادداشت دلخواه…"></div>';
  }

  function afterEdit(full) {
    var it = items()[editI];
    $('#ed-preview').innerHTML = GP.doseHTML(it);
    if (full) renderEdit();
    renderBody();
    save();
  }

  /* ---------- کپی روز ---------- */
  function openCopy(mode) {
    copyMode = mode;
    copySel = [];
    renderCopy();
    GP.closeSheet($('#sheet-day'));
    GP.openSheet('sheet-copy');
  }

  function renderCopy() {
    var src = GP.DAYS[dayIdx];
    $('#copy-title').textContent = copyMode === 'to' ? 'کپی «' + src + '» به…' : 'کدام روز به «' + src + '» کپی شود؟';
    $('#copy-list').innerHTML = prog.days.map(function (d, i) {
      if (i === dayIdx) return '';
      var disabled = copyMode === 'from' && (d.rest || !d.items.length);
      var on = copySel.indexOf(i) >= 0;
      var lead = copyMode === 'to'
        ? '<span class="check' + (on ? ' is-on' : '') + '">' + icon('check') + '</span>'
        : '<span class="row__icon">' + icon(d.rest ? 'moon' : 'dumbbell') + '</span>';
      var warn = copyMode === 'to' && d.items.length && !d.rest ? '<span class="pick__end">جایگزین می‌شود</span>' : '';
      return '<button class="pick' + (on ? ' is-on' : '') + '" data-copy="' + i + '"' + (disabled ? ' disabled' : '') + '>' + lead +
        '<span class="pick__body"><span class="pick__name">' + GP.DAYS[i] + '</span>' +
        '<span class="pick__meta">' + (d.title && !d.rest ? esc(d.title) + ' · ' : '') + GP.dayMeta(d) + '</span></span>' + warn + '</button>';
    }).join('');

    $('#copy-foot').hidden = copyMode !== 'to';
    var b = $('#copy-apply');
    b.disabled = !copySel.length;
    b.textContent = copySel.length ? 'کپی به ' + fa(copySel.length) + ' روز' : 'روزها را انتخاب کنید';
  }

  /* ---------- قالب‌ها ---------- */
  function renderTemplates() {
    $('#tpl-list').innerHTML = GP.TEMPLATES.filter(function (t) { return t.type === 'training'; }).map(function (t) {
      return '<button class="menu__item" data-act="tpl-apply" data-tpl="' + t.id + '"><span class="row__icon row__icon--accent">' + icon('layers') + '</span>' +
        '<span class="grow">' + esc(t.name) + '<small>' + esc(t.meta) + ' · ' + esc(t.level) + ' · ' + fa(t.used) + ' بار استفاده</small></span>' +
        icon('chevron-left', 'muted') + '</button>';
    }).join('');
  }

  function applyTemplate(id) {
    var t = GP.TEMPLATES.find(function (x) { return x.id === id; });
    var has = prog.days.some(function (d) { return d.items.length; });
    if (has && !confirm('برنامه‌ی فعلی با قالب «' + t.name + '» جایگزین شود؟')) return;
    prog.days = GP.clone(t.days || GP.PROGRAM.days);
    prog.days.forEach(function (x) { x.fasted = x.fasted || []; });
    dayIdx = prog.days.findIndex(function (d) { return !d.rest; });
    save();
    GP.closeAllSheets();
    renderAll();
    GP.toast('قالب «' + t.name + '» اعمال شد');
  }

  /* ---------- لینک تحویل ---------- */
  function studentLink() { return new URL('../student/index.html', location.href).href; }

  function copyLink() {
    var url = studentLink();
    var done = function () { GP.toast('لینک برنامه کپی شد'); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done);
    else done();
  }

  /* ---------- رویدادها ---------- */
  function act(a, el) {
    var d = day(), it, n;
    switch (a) {
      case 'open-picker': exitSelect(); sec = (el && el.dataset.sec) || 'main'; renderAll(); openPicker(); break;
      case 'pk-add': pickerAdd(); break;
      case 'add-fasted': GP.closeAllSheets(); exitSelect(); sec = 'fasted'; renderAll(); openPicker(); break;
      case 'pk-custom': {
        var name = pk.q.trim();
        var id = Math.max.apply(null, GP.EXERCISES.map(function (x) { return x.id; })) + 1;
        GP.EXERCISES.push({ id: id, n: name, m: 'حرکت شخصی', g: '—' });
        pk.sel.push(id);
        pk.cfg[id] = startConfig(id);
        pk.open = id;          // همان‌جا تنظیماتش باز می‌شود
        renderPicker();
        GP.toast('«' + name + '» به حرکات شما اضافه شد');
        break;
      }

      case 'toggle-rest':
        d.rest = !d.rest;
        save();
        GP.closeAllSheets();
        renderAll();
        GP.toast(d.rest ? GP.DAYS[dayIdx] + ' روز استراحت شد' : GP.DAYS[dayIdx] + ' روز تمرین شد');
        break;
      case 'copy-to': openCopy('to'); break;
      case 'copy-from': openCopy('from'); break;
      case 'copy-apply':
        copySel.forEach(function (i) { prog.days[i] = GP.clone(d); });
        n = copySel.length;
        save();
        GP.closeAllSheets();
        renderAll();
        GP.toast(GP.DAYS[dayIdx] + ' به ' + fa(n) + ' روز کپی شد');
        break;
      case 'clear-day':
        undoDay('همه‌ی حرکات ' + GP.DAYS[dayIdx] + ' پاک شد');
        d.items = [];
        d.fasted = [];
        save();
        GP.closeAllSheets();
        renderAll();
        break;

      case 'hint-close': markHint(); renderBody(); break;
      case 'sel-start': markHint(); sec = 'main'; selecting = true; picked = []; renderAll(); break;
      case 'sel-cancel': exitSelect(); renderAll(); break;
      case 'sel-delete':
        n = picked.length;
        undoDay(fa(n) + ' حرکت حذف شد');
        var kept = items().filter(function (_, i) { return picked.indexOf(i) < 0; });
        GP.normalize(kept);
        setItems(kept);
        exitSelect();
        save();
        renderAll();
        break;
      case 'sel-superset': makeSuperset(); break;

      case 'ed-done': GP.closeSheet($('#sheet-edit')); break;
      case 'ed-del':
        undoDay('«' + ((GP.ex(items()[editI].ex) || {}).n || 'حرکت') + '» حذف شد');
        items().splice(editI, 1);
        GP.normalize(items());
        save();
        GP.closeSheet($('#sheet-edit'));
        renderAll();
        break;
      case 'ed-up':
      case 'ed-down':
        editI = move(editI, a === 'ed-up' ? -1 : 1);
        save();
        renderAll();
        break;

      case 'tpl-apply': applyTemplate(el.dataset.tpl); break;
      case 'save-tpl': GP.closeAllSheets(); GP.toast('به «قالب‌های من» اضافه شد'); break;
      case 'copy-link': copyLink(); break;
      case 'share-link':
        if (navigator.share) navigator.share({ title: 'برنامه‌ی تمرینی', url: studentLink() }).catch(function () {});
        else copyLink();
        break;
      case 'reset-demo': GP.resetProgram(); location.reload(); break;
    }
  }

  /* لمس طولانی روی حرکت ← حالت انتخاب */
  var lpTimer = null, lpFired = false;
  document.addEventListener('pointerdown', function (e) {
    var r = e.target.closest('.ex[data-i]');
    if (!r || selecting) return;
    lpFired = false;
    lpTimer = setTimeout(function () {
      lpFired = true;
      markHint();
      sec = secOf(r);
      selecting = true;
      picked = [+r.dataset.i];
      if (navigator.vibrate) navigator.vibrate(15);
      renderAll();
    }, 480);
  });
  ['pointerup', 'pointercancel', 'scroll'].forEach(function (ev) {
    document.addEventListener(ev, function () { clearTimeout(lpTimer); }, true);
  });

  document.addEventListener('click', function (e) {
    var t = e.target, el, it;
    if (lpFired) { lpFired = false; if (t.closest('.ex[data-i]')) return; }

    if ((el = t.closest('[data-day]'))) {
      dayIdx = +el.dataset.day;
      sec = 'main';
      exitSelect();
      renderAll();
      return;
    }
    if ((el = t.closest('[data-unlink]'))) {
      var g = +el.dataset.unlink;
      var us = secOf(el), ul = us === 'fasted' ? day().fasted : day().items;
      ul.forEach(function (x) { if (x.ss === g) x.ss = null; });
      save();
      renderAll();
      GP.toast('سوپرست جدا شد');
      return;
    }
    if ((el = t.closest('.ex[data-i]'))) {
      var i = +el.dataset.i, rs = secOf(el);
      if (selecting) {
        if (rs !== sec) return;   // انتخاب فقط داخل یک بخش
        var k = picked.indexOf(i);
        if (k >= 0) picked.splice(k, 1); else picked.push(i);
        renderBody();
        renderActions();
      } else {
        sec = rs;
        openEdit(i);
      }
      return;
    }

    /* انتخاب‌گر */
    /* لمس حرکت انتخاب‌نشده: انتخاب + باز شدن تنظیمات همان‌جا.
       لمس حرکت انتخاب‌شده: باز/بسته کردن تنظیمات. لمس دایره: برداشتن از انتخاب. */
    if ((el = t.closest('[data-pk]'))) {
      var id = +el.dataset.pk, p = pk.sel.indexOf(id);
      if (p < 0) {
        pk.sel.push(id);
        pk.cfg[id] = startConfig(id);
        pk.open = id;
      } else if (t.closest('[data-pk-toggle]')) {
        pk.sel.splice(p, 1);
        delete pk.cfg[id];
        if (pk.open === id) pk.open = null;
      } else {
        pk.open = pk.open === id ? null : id;
      }
      renderPicker();
      var item = $('[data-pk-item="' + id + '"]');
      if (item && pk.open === id && item.scrollIntoView) item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    var pItem = t.closest('[data-pk-item]');
    if (pItem) {
      var cid = +pItem.dataset.pkItem, cfg = pk.cfg[cid];
      if (cfg && (el = t.closest('[data-pk-sets]'))) {
        cfg.sets = Math.max(1, Math.min(10, cfg.sets + (+el.dataset.pkSets)));
        refreshPickItem(cid);
        return;
      }
      if (cfg && (el = t.closest('[data-pk-reps]'))) { cfg.reps = el.dataset.pkReps; refreshPickItem(cid); return; }
      if (cfg && (el = t.closest('[data-pk-rest]'))) { cfg.rest = +el.dataset.pkRest; refreshPickItem(cid); return; }
      if (t.closest('[data-pk-close]')) { pk.open = null; refreshPickItem(cid); return; }
    }
    if ((el = t.closest('[data-pk-muscle]'))) {
      pk.muscle = el.dataset.pkMuscle;
      pk.q = '';
      $('#pk-search').value = '';
      renderPickerChips();
      renderPicker();
      $('#pk-list').parentElement.scrollTop = 0;
      return;
    }

    /* کپی */
    if ((el = t.closest('[data-copy]'))) {
      var c = +el.dataset.copy;
      if (copyMode === 'to') {
        var ci = copySel.indexOf(c);
        if (ci >= 0) copySel.splice(ci, 1); else copySel.push(c);
        renderCopy();
      } else {
        prog.days[dayIdx] = GP.clone(prog.days[c]);
        save();
        GP.closeAllSheets();
        renderAll();
        GP.toast(GP.DAYS[c] + ' کپی شد');
      }
      return;
    }

    /* ویرایش */
    it = editI != null ? items()[editI] : null;
    if (it && (el = t.closest('[data-ed-sets]'))) {
      it.sets = Math.max(1, Math.min(10, (+it.sets || 1) + (+el.dataset.edSets)));
      $('#ed-sets').textContent = fa(it.sets);
      afterEdit(false);
      return;
    }
    if (it && (el = t.closest('[data-ed-reps]'))) { it.reps = el.dataset.edReps; afterEdit(true); return; }
    if (it && (el = t.closest('[data-ed-rest]'))) { it.rest = +el.dataset.edRest; afterEdit(true); return; }
    if (it && (el = t.closest('[data-ed-note]'))) {
      it.note = it.note === el.dataset.edNote ? '' : el.dataset.edNote;
      afterEdit(true);
      return;
    }

    if ((el = t.closest('[data-act]'))) act(el.dataset.act, el);
  });

  document.addEventListener('keydown', function (e) {
    var r = e.target.closest && e.target.closest('.ex[data-i]');
    if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); }
  });

  document.addEventListener('input', function (e) {
    var id = e.target.id;
    var it = editI != null ? items()[editI] : null;
    if (id === 'day-title') { day().title = e.target.value; save(); return; }
    if (id === 'pk-search') { pk.q = e.target.value; renderPickerChips(); renderPicker(); return; }
    if (e.target.hasAttribute('data-pk-reps-input')) {
      /* تکرار دلخواه: بدون رندر دوباره تا فوکوس کیبورد از دست نرود */
      var row = e.target.closest('[data-pk-item]'), c = pk.cfg[+row.dataset.pkItem];
      c.reps = GP.faDigits(e.target.value.trim()) || GP.DEFAULTS.reps;
      GP.$$('[data-pk-reps]', row).forEach(function (b) { b.classList.toggle('is-on', b.dataset.pkReps === c.reps); });
      var d = $('.pick__dose', row);
      if (d) d.firstChild.textContent = GP.doseText(c);
      return;
    }
    if (it && id === 'ed-reps-input') { it.reps = GP.faDigits(e.target.value); afterEdit(false); return; }
    if (it && id === 'ed-note-input') { it.note = e.target.value; afterEdit(false); }
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'pk-ss') updatePickerFoot();
  });

  $('#sheet-edit').addEventListener('sheet:close', function () { editI = null; renderDays(); });

  /* ---------- شروع ---------- */
  renderHeader();
  renderTemplates();
  renderAll();
})();
