/* =============================================================
   رفتارهای مشترک رابط کاربری
   همه با data-attribute فعال می‌شوند تا صفحات HTML بدون JS اختصاصی
   هم کار کنند:

   data-open-sheet="id"     باز کردن شیت
   data-close-sheet         بستن نزدیک‌ترین شیت
   data-theme-toggle        تغییر تم
   data-tabs + data-tab="#panel"   کنترل سگمنتی/تب
   data-chips="single|multi"       گروه چیپ
   data-filter="#list"      فیلتر زنده‌ی لیست (روی input)
   data-filter-chips="#list" + data-filter-value   فیلتر با چیپ
   data-today               نوشتن تاریخ شمسی امروز
   data-toast="متن"         نمایش توست
   data-print               چاپ / ذخیره‌ی PDF با پنجره‌ی چاپ
   data-pdf (روی <a> به print.html)  ساخت و دانلود مستقیم فایل PDF
   ============================================================= */
(function () {
  var GP = window.GP;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  GP.$ = $;
  GP.$$ = $$;

  /* ---------- شیت ---------- */
  var stack = [];

  GP.openSheet = function (el) {
    el = typeof el === 'string' ? document.getElementById(el) : el;
    if (!el) return;
    el.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-open'); }); });
    if (stack.indexOf(el) < 0) stack.push(el);
    document.body.classList.add('is-locked');
    var f = el.querySelector('[data-autofocus]');
    if (f && matchMedia('(min-width: 960px)').matches) setTimeout(function () { f.focus(); }, 250);
  };

  GP.closeSheet = function (el) {
    el = el || stack[stack.length - 1];
    if (!el) return;
    el.classList.remove('is-open');
    stack = stack.filter(function (x) { return x !== el; });
    setTimeout(function () { if (!el.classList.contains('is-open')) el.hidden = true; }, 320);
    if (!stack.length) document.body.classList.remove('is-locked');
    el.dispatchEvent(new CustomEvent('sheet:close'));
  };

  GP.closeAllSheets = function () { stack.slice().forEach(function (s) { GP.closeSheet(s); }); };

  /* ---------- توست ---------- */
  var toastTimer;
  /* opt: { action: 'برگردان', onAction: fn }  → توست چند ثانیه بیشتر می‌ماند */
  GP.toast = function (msg, opt) {
    var t = $('#gp-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'gp-toast';
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    var act = opt && opt.action;
    t.classList.toggle('toast--action', !!act);
    t.innerHTML = GP.icon(act ? 'trash' : 'check') + '<span>' + GP.esc(msg) + '</span>' +
      (act ? '<button class="toast__btn" type="button">' + GP.icon('refresh') + GP.esc(act) + '</button>' : '');
    if (act) {
      t.querySelector('.toast__btn').onclick = function () {
        clearTimeout(toastTimer);
        t.classList.remove('is-on');
        opt.onAction();
      };
    }
    requestAnimationFrame(function () { t.classList.add('is-on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, act ? 5000 : 2200);
  };

  /* حذف قابل برگشت: پیام با دکمه‌ی «برگردان» که restore را صدا می‌زند */
  GP.undoToast = function (msg, restore) {
    GP.toast(msg, { action: 'برگردان', onAction: function () { restore(); GP.toast('برگردانده شد'); } });
  };

  /* ---------- لایه‌ی «در حال انجام» ---------- */
  GP.busy = function (msg) {
    var b = $('#gp-busy');
    if (msg === false) { if (b) b.classList.remove('is-on'); return; }
    if (!b) {
      b = document.createElement('div');
      b.id = 'gp-busy';
      b.className = 'busy';
      b.setAttribute('role', 'status');
      b.innerHTML = '<div class="busy__box"><span class="spinner"></span><span class="busy__msg"></span></div>';
      document.body.appendChild(b);
    }
    b.querySelector('.busy__msg').textContent = msg || 'لطفاً صبر کنید…';
    requestAnimationFrame(function () { b.classList.add('is-on'); });
  };

  /* ---------- ذخیره‌ی فایل ---------- */
  GP.savePdf = function (blob, name) {
    blob = new Blob([blob], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name || 'program.pdf';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  };

  /* دانلود مستقیم PDF از هر صفحه، بدون رفتن به صفحه‌ی چاپ:
     print.html در iframe پنهان ساخته و فایلش همین‌جا ذخیره می‌شود. */
  var pdfBusy = false;
  GP.pdfFromPage = function (href) {
    if (pdfBusy) return;
    pdfBusy = true;
    GP.busy('در حال ساخت فایل PDF…');
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.style.cssText = 'position:fixed;top:0;left:-12000px;width:1000px;height:1400px;border:0;pointer-events:none';
    var done = function (ok) {
      pdfBusy = false;
      GP.busy(false);
      setTimeout(function () { f.remove(); }, 1000);
      if (!ok) location.href = href;   /* اگر نشد: همان صفحه‌ی پیش‌نمایش و چاپ */
    };
    f.onload = function () {
      var w = f.contentWindow;
      if (!w || !w.GP || !w.GP.makePdf) return done(false);
      w.GP.makePdf(function (i, n) {
        GP.busy('در حال ساخت فایل PDF… صفحه‌ی ' + GP.fa(i) + ' از ' + GP.fa(n));
      }).then(function (r) {
        GP.savePdf(r.blob, r.name);
        GP.toast('فایل PDF دانلود شد');
        done(true);
      }).catch(function (err) { console.error(err); done(false); });
    };
    f.src = href;
    document.body.appendChild(f);
  };

  /* ---------- کلیک‌های سراسری ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var el;

    if ((el = t.closest('[data-open-sheet]'))) { e.preventDefault(); GP.openSheet(el.dataset.openSheet); return; }
    if ((el = t.closest('[data-close-sheet]'))) { e.preventDefault(); GP.closeSheet(el.closest('.sheet')); return; }
    if (t.classList && t.classList.contains('sheet')) { GP.closeSheet(t); return; }

    if ((el = t.closest('[data-theme-toggle]'))) { window.gpToggleTheme(); return; }
    if ((el = t.closest('[data-print]'))) { window.print(); return; }
    if ((el = t.closest('[data-pdf]'))) { e.preventDefault(); GP.pdfFromPage(el.getAttribute('href')); return; }
    if ((el = t.closest('[data-toast]'))) { GP.toast(el.dataset.toast); }

    /* تب / سگمنت */
    if ((el = t.closest('[data-tab]'))) {
      var group = el.closest('[data-tabs]');
      if (group) {
        $$('[data-tab]', group).forEach(function (b) {
          var on = b === el;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-selected', on);
          var p = b.dataset.tab ? $(b.dataset.tab) : null;   // بدون پنل = فقط انتخاب
          if (p) p.hidden = !on;
        });
        group.dispatchEvent(new CustomEvent('tabs:change', { detail: el.dataset.tab }));
      }
    }

    /* گروه چیپ */
    if ((el = t.closest('.chip')) && el.parentElement && el.parentElement.dataset.chips) {
      var mode = el.parentElement.dataset.chips;
      if (mode === 'single') $$('.chip', el.parentElement).forEach(function (c) { c.classList.toggle('is-on', c === el); });
      else el.classList.toggle('is-on');
      el.parentElement.dispatchEvent(new CustomEvent('chips:change', { bubbles: true }));
    }

    /* استپر عمومی */
    if ((el = t.closest('[data-step]')) && el.closest('.stepper[data-generic]')) {
      var st = el.closest('.stepper');
      var v = st.querySelector('.stepper__val');
      var cur = +(v.dataset.val || 0) + (+el.dataset.step) * (+(st.dataset.stepSize || 1));
      cur = Math.max(+(st.dataset.min || 0), Math.min(+(st.dataset.max || 999), cur));
      v.dataset.val = cur;
      v.textContent = GP.fa(cur);
      st.dispatchEvent(new CustomEvent('stepper:change', { bubbles: true, detail: cur }));
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && stack.length) GP.closeSheet();
  });

  /* ---------- فیلتر زنده‌ی لیست ---------- */
  function runFilter(listSel) {
    var list = $(listSel);
    if (!list) return;
    var input = $('[data-filter="' + listSel + '"]');
    var chips = $('[data-filter-chips="' + listSel + '"]');
    var q = GP.norm(input ? input.value : '');
    var on = chips ? $('.chip.is-on', chips) : null;
    var val = on ? on.dataset.filterValue : '';
    var shown = 0;

    $$('[data-search]', list).forEach(function (item) {
      var okText = !q || GP.norm(item.dataset.search).indexOf(q) >= 0;
      var okChip = !val || (item.dataset.status || '').split(' ').indexOf(val) >= 0;
      item.hidden = !(okText && okChip);
      if (!item.hidden) shown++;
    });
    var empty = $('[data-filter-empty="' + listSel + '"]');
    if (empty) empty.hidden = shown > 0;
  }

  document.addEventListener('input', function (e) {
    if (e.target.dataset && e.target.dataset.filter) runFilter(e.target.dataset.filter);
  });
  document.addEventListener('chips:change', function (e) {
    var c = e.target.dataset && e.target.dataset.filterChips;
    if (c) runFilter(c);
  });

  /* ---------- مقداردهی اولیه ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    var d = GP.todayLabel();
    $$('[data-today]').forEach(function (el) { if (d) el.textContent = d; });
  });
})();
