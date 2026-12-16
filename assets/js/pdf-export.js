/* =============================================================
   ساخت مستقیم فایل PDF (بدون پنجره‌ی چاپ)
   هر صفحه‌ی A4 (.pg) با html2canvas به تصویر تبدیل و با jsPDF
   در یک فایل PDF گذاشته می‌شود. چون متن را خود مرورگر رسم می‌کند،
   فونت وزیرمتن و اتصال حروف فارسی دقیقاً مثل پیش‌نمایش درمی‌آید.

   GP.makePdf()  → Promise<{ blob, name }>
   GP.savePdf(blob, name)
   این فایل فقط در student/print.html بارگذاری می‌شود؛ صفحه‌های دیگر
   از طریق data-pdf (ui.js) همین صفحه را در iframe پنهان باز می‌کنند.
   کتابخانه‌ها (MIT) در assets/vendor هستند و فقط موقع نیاز لود می‌شوند.
   ============================================================= */
(function () {
  var GP = window.GP;
  var SRC = (document.currentScript && document.currentScript.src) || '';
  var BASE = SRC.replace(/assets\/js\/pdf-export\.js.*$/, '');
  /* وضوح: ۱ پیکسل CSS = ۱/۹۶ اینچ؛ ۴× یعنی ~۳۸۰dpi تا با زوم روی گوشی و
     چاپ، حروف تیز بمانند (۲× = ~۱۹۰dpi با زوم تار می‌شد). سقف اندازه‌ی بوم در
     iOS حدود ۱۶.۷ میلیون پیکسل است و A4 در ۴× حدود ۱۴.۳ میلیون؛ برای صفحه‌ی
     بلندتر (pg--grow) مقیاس خودکار کم می‌شود. */
  var SCALE = 4;
  var MAX_PIXELS = 16000000;
  var QUALITY = 0.92;
  var BASELINE_FIX = 1;     /* پیکسل CSS */

  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = BASE + src;
      s.onload = res;
      s.onerror = function () { rej(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
  }

  var libs;
  function loadLibs() {
    return libs || (libs = Promise.all([
      window.html2canvas ? 0 : load('assets/vendor/html2canvas.min.js'),
      window.jspdf ? 0 : load('assets/vendor/jspdf.umd.min.js')
    ]));
  }

  /* html2canvas هر <svg> را جدا سریالایز می‌کند؛ پس <use> اسپرایت و
     استایل‌های CSS آیکون باید داخل خود svg نوشته شوند. */
  function inlineIcons(doc) {
    Array.prototype.forEach.call(doc.querySelectorAll('svg use'), function (u) {
      var id = (u.getAttribute('href') || u.getAttribute('xlink:href') || '').replace(/^#/, '');
      var sym = id && doc.getElementById(id);
      var svg = u.closest('svg');
      if (!sym || !svg) return;
      var cs = doc.defaultView.getComputedStyle(svg);
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      svg.setAttribute('viewBox', sym.getAttribute('viewBox') || '0 0 24 24');
      svg.setAttribute('width', svg.getBoundingClientRect().width);
      svg.setAttribute('height', svg.getBoundingClientRect().height);
      svg.setAttribute('fill', cs.fill === 'none' ? 'none' : cs.fill);
      svg.setAttribute('stroke', cs.stroke);
      svg.setAttribute('stroke-width', cs.strokeWidth);
      svg.setAttribute('stroke-linecap', cs.strokeLinecap);
      svg.setAttribute('stroke-linejoin', cs.strokeLinejoin);
      svg.innerHTML = sym.innerHTML.replace(/currentColor/g, cs.color);
    });
  }

  /* html2canvas پس‌زمینه و متن هر عنصر را با هم می‌کشد؛ پس پس‌زمینه‌ی ردیف
     بعدی، پایینِ حروف فارسی ردیف قبل را (که کمی از ارتفاع خط بیرون می‌زند)
     می‌پوشاند. مثل خود مرورگر، دو لایه می‌کشیم: اول همه‌ی پس‌زمینه‌ها و
     خط‌ها، بعد فقط متن و آیکون‌ها روی آن. html2canvas متن را ۱-۲ پیکسل پایین‌تر
     می‌کشد؛ برای همین در لایه‌ی متن، بریدن (overflow) کادرهای داخلی هم برداشته
     می‌شود (نه خود صفحه، چون چیدمان flex آن عوض می‌شود). */
  var PASS_CSS = {
    boxes: '*,*::before,*::after{color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important}',
    text: '*,*::before,*::after{background:transparent!important;border-color:transparent!important;box-shadow:none!important;outline:0!important}' +
          '.pg__body *{overflow:visible!important}.doc-head,.doc-student,.doc-note{overflow:visible!important}' +
          'img{visibility:hidden!important}'
  };

  /* کپی صفحه در iframe تازه‌ای ساخته می‌شود که فونت‌ها را دوباره لود می‌کند؛
     تا همه‌ی وزن‌های وزیرمتن آماده نشوند رسم نمی‌کنیم، وگرنه چیدمان با فونت
     جایگزین اندازه‌گیری می‌شود. */
  function fontSpecs() {
    if (!document.fonts) return [];
    var out = [];
    document.fonts.forEach(function (f) {
      if (f.status === 'loaded') out.push(f.style + ' ' + f.weight + ' 16px "' + f.family.replace(/"/g, '') + '"');
    });
    return out;
  }

  function renderPass(pg, pass, scale) {
    var specs = fontSpecs();
    return window.html2canvas(pg, {
      scale: scale,
      backgroundColor: pass === 'boxes' ? '#ffffff' : null,
      logging: false,
      useCORS: true,
      onclone: function (doc) {
        var st = doc.createElement('style');
        st.textContent = PASS_CSS[pass];
        doc.head.appendChild(st);
        inlineIcons(doc);
        if (!doc.fonts) return;
        return Promise.all(specs.map(function (s) { return doc.fonts.load(s, 'سلام Ab ۱۲'); }))
          .then(function () { return doc.fonts.ready; })
          .catch(function () {});
      }
    });
  }

  function release(c) { c.width = c.height = 0; }   /* حافظه‌ی گوشی زود آزاد شود */

  /* لایه‌ی متن روی لایه‌ی پس‌زمینه کشیده می‌شود و یک بوم برمی‌گردد */
  function renderPage(pg) {
    var scale = Math.min(SCALE, Math.sqrt(MAX_PIXELS / (pg.offsetWidth * pg.offsetHeight)));
    return renderPass(pg, 'boxes', scale).then(function (base) {
      return renderPass(pg, 'text', scale).then(function (top) {
        var ctx = base.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);   /* html2canvas مقیاس/جابه‌جایی‌اش را روی context جا می‌گذارد */
        /* فرمول خط پایه‌ی html2canvas (offsetTop تصویر ۱px + ۲) متن را ۱px پایین‌تر می‌گذارد */
        ctx.drawImage(top, 0, -scale * BASELINE_FIX);
        release(top);
        return base;
      });
    });
  }

  GP.renderPdfPage = renderPage;   /* برای تست/پیش‌نمایش تصویر یک صفحه */

  function imagesReady() {
    return Promise.all(GP.$$('.pg img').map(function (img) {
      if (img.complete) return 0;
      return new Promise(function (r) { img.onload = img.onerror = r; });
    }));
  }

  function fileName() {
    var t = (document.title || 'برنامه').replace(/\s*—\s*/g, ' - ').replace(/[\\/:*?"<>|]+/g, ' ').trim();
    return t + '.pdf';
  }

  /* onProgress(i, n): قبل از ساخت صفحه‌ی i از n صدا زده می‌شود */
  GP.makePdf = function (onProgress) {
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var root = document.documentElement;

    return Promise.all([loadLibs(), fonts]).then(function () {
      /* کاغذ با اندازه‌ی واقعی (بدون کوچک‌نمایی موبایل) گرفته می‌شود */
      root.classList.add('is-capturing');
      if (GP.fitPdfPages) GP.fitPdfPages();
      return imagesReady();
    }).then(function () {
      var JsPDF = window.jspdf.jsPDF, pdf = null;
      var pages = GP.$$('.pg');

      return pages.reduce(function (chain, pg, i) {
        return chain.then(function () {
          if (onProgress) onProgress(i + 1, pages.length);
          return renderPage(pg).then(function (canvas) {
            var w = 210, h = Math.round(210 * canvas.height / canvas.width * 100) / 100;
            var fmt = [w, Math.max(h, 1)];
            if (!pdf) pdf = new JsPDF({ unit: 'mm', format: fmt, orientation: 'portrait', compress: true });
            else pdf.addPage(fmt, 'portrait');
            /* JPEG با کیفیت بالا؛ PNG در jsPDF چند برابر کندتر است */
            pdf.addImage(canvas.toDataURL('image/jpeg', QUALITY), 'JPEG', 0, 0, w, h, undefined, 'FAST');
            release(canvas);
          });
        });
      }, Promise.resolve()).then(function () {
        pdf.setProperties({ title: document.title, creator: 'NineteenGym' });
        return { blob: pdf.output('blob'), name: fileName() };
      });
    }).finally(function () {
      root.classList.remove('is-capturing');
      if (GP.fitPdfPages) GP.fitPdfPages();
    });
  };

  /* روی همین صفحه: دکمه‌ی «دانلود PDF» */
  GP.downloadPdfHere = function () {
    GP.busy('در حال ساخت فایل PDF…');
    return GP.makePdf(function (i, n) {
      GP.busy('در حال ساخت فایل PDF… صفحه‌ی ' + GP.fa(i) + ' از ' + GP.fa(n));
    }).then(function (r) {
      GP.savePdf(r.blob, r.name);
      GP.busy(false);
      GP.toast('فایل PDF دانلود شد');
    }).catch(function (err) {
      console.error(err);
      GP.busy(false);
      GP.toast('ساخت فایل نشد؛ از پنجره‌ی چاپ ذخیره کنید');
      setTimeout(function () { window.print(); }, 600);
    });
  };

  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-pdf-here]')) { e.preventDefault(); GP.downloadPdfHere(); }
  });

  if (/[?&]download=1/.test(location.search) && window.parent === window) {
    window.addEventListener('load', function () { GP.downloadPdfHere(); });
  }
})();
