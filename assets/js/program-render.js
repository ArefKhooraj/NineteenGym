/* =============================================================
   رندر مشترک برنامه‌ی تمرینی و غذایی
   سازنده‌ی مربی (قابل ویرایش) و پنل شاگرد (فقط‌خواندنی) هر دو از
   همین توابع استفاده می‌کنند تا ظاهر برنامه همه‌جا یکی باشد.
   ============================================================= */
(function () {
  var GP = window.GP;
  var esc = GP.esc, icon = GP.icon, fa = GP.fa;
  var LETTERS = 'ABCDEF';

  GP.dayMeta = function (d) {
    if (d.rest) return 'استراحت';
    if (!d.items.length) return 'خالی';
    return fa(d.items.length) + ' حرکت';
  };

  /* o: { readonly, selecting, picked: [] } */
  GP.exRowHTML = function (it, i, label, o) {
    o = o || {};
    var ex = GP.ex(it.ex) || { n: 'حرکت حذف‌شده', m: '', g: '' };
    var on = o.picked && o.picked.indexOf(i) >= 0;

    var lead = o.selecting
      ? '<span class="check' + (on ? ' is-on' : '') + '">' + icon('check') + '</span>'
      : '<span class="ex__idx">' + label + '</span>';

    var meta = '<span class="tag">' + esc(ex.m) + '</span><span>' + esc(ex.g) + '</span>' +
      (it.rest ? '<span>' + icon('clock') + GP.restLabel(it.rest) + '</span>' : '');

    var note = it.note ? '<div class="ex__note">' + icon('zap') + esc(it.note) + '</div>' : '';

    var attrs = o.readonly
      ? 'class="ex ex--readonly"'
      : 'class="ex' + (on ? ' is-picked' : '') + '" data-i="' + i + '" role="button" tabindex="0"';

    return '<div ' + attrs + '>' + lead +
      '<div class="ex__body"><div class="ex__name">' + esc(ex.n) + '</div><div class="ex__meta">' + meta + '</div>' + note + '</div>' +
      GP.doseHTML(it) + '</div>';
  };

  GP.supersetName = function (n) { return n === 2 ? 'سوپرست' : n === 3 ? 'تری‌ست' : 'جاینت‌ست'; };

  GP.blocksHTML = function (items, o) {
    o = o || {};
    return GP.blocks(items).map(function (b, bi) {
      var no = fa(bi + 1);
      if (!GP.isSuperset(b)) return GP.exRowHTML(b.items[0].it, b.items[0].i, no, o);

      var head = '<header class="ss__head">' + icon('link') + GP.supersetName(b.items.length) + ' ' + no +
        '<span class="muted ellipsis">· پشت سر هم، بدون استراحت</span>' +
        (o.readonly || o.selecting ? '' : '<button class="ss__unlink" data-unlink="' + b.ss + '">جدا کن</button>') +
        '</header>';

      return '<section class="ss">' + head + b.items.map(function (x, k) {
        return GP.exRowHTML(x.it, x.i, LETTERS[k] || '', o);
      }).join('') + '</section>';
    }).join('');
  };

  /* ---------- غذا ---------- */
  GP.foodRowHTML = function (it, mi, ii, readonly) {
    var f = GP.food(it.f) || { n: '—' };
    var m = GP.macros(it);
    var g = GP.grams(it);
    var eq = it.u !== 'گرم' ? '<span class="muted">≈ ' + fa(g, 0) + ' گرم</span>' : '';
    var tag = readonly ? 'div' : 'button';
    return '<' + tag + ' class="food"' + (readonly ? '' : ' data-food="' + mi + ':' + ii + '"') + '>' +
      '<div class="food__body"><div class="food__name">' + esc(f.n) + '</div>' +
      '<div class="food__amt">' + GP.amountLabel(it) + eq + '</div></div>' +
      '<div class="food__end"><div class="food__kcal">' + fa(m.cal, 0) + ' <small class="muted tiny">کالری</small></div>' +
      '<div class="food__mpc"><span style="--c:var(--c-protein)">' + fa(m.p, 0) + '</span><span style="--c:var(--c-carb)">' + fa(m.c, 0) + '</span><span style="--c:var(--c-fat)">' + fa(m.f, 0) + '</span></div>' +
      '</div></' + tag + '>';
  };

  /* نوار هدف کالری و ماکرو — بالای سازنده‌ی غذایی و پنل شاگرد */
  GP.fuelHTML = function (total, targets) {
    var pct = function (v, t) { return t ? Math.min(100, v / t * 100) : 0; };
    var left = targets.cal - total.cal;
    var macro = function (cls, name, v, t, bar) {
      return '<div class="macro macro--' + cls + '"><div class="macro__top"><span class="macro__name">' + name + '</span>' +
        '<span class="macro__val">' + fa(v, 0) + '<small>/' + fa(t, 0) + 'g</small></span></div>' +
        '<div class="bar bar--' + bar + (v > t * 1.05 ? ' is-over' : '') + '"><i style="--v:' + pct(v, t) + '%"></i></div></div>';
    };
    return '<div class="fuel__top">' +
      '<div class="fuel__kcal"><b>' + fa(total.cal, 0) + '</b><span>از ' + fa(targets.cal, 0) + ' کالری</span></div>' +
      '<div class="fuel__left' + (left < 0 ? ' is-over' : '') + '">' +
      (left >= 0 ? '<b>' + fa(left, 0) + '</b> مانده' : '<b>' + fa(-left, 0) + '</b> بیشتر از هدف') + '</div></div>' +
      '<div class="bar' + (left < -targets.cal * 0.05 ? ' is-over' : '') + '"><i style="--v:' + pct(total.cal, targets.cal) + '%"></i></div>' +
      '<div class="macros3">' +
      macro('p', 'پروتئین', total.p, targets.p, 'protein') +
      macro('c', 'کربو', total.c, targets.c, 'carb') +
      macro('f', 'چربی', total.f, targets.f, 'fat') +
      '</div>';
  };
})();
