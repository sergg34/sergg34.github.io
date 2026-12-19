/* Comportamiento propio de la web: animaciones con pausa, visor de capturas y gráfico del caso 2. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tr = function (k, en) { return window.tr ? window.tr(k, en) : en; };

  // animaciones: se reproducen solo mientras se ven, y nunca con movimiento reducido
  var io = 'IntersectionObserver' in window && new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && !v.dataset.userPaused) v.play().catch(function () {});
      else v.pause();
    });
  }, { threshold: 0.35 });
  document.querySelectorAll('video[data-auto]').forEach(function (v) {
    var b = v.parentElement.querySelector('[data-pause]');
    if (reduce) v.dataset.userPaused = '1';
    var sync = function () {
      b.classList.toggle('is-paused', v.paused);
      b.setAttribute('aria-label', v.paused ? tr('play', 'Play the animation') : tr('pause', 'Pause the animation'));
    };
    v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
    b.addEventListener('click', function () {
      if (v.paused) { delete v.dataset.userPaused; v.play(); } else { v.dataset.userPaused = '1'; v.pause(); }
    });
    if (io) io.observe(v);
  });

  // menú: al elegir un enlace, el desplegable se cierra aunque la página no cambie (mismo documento, otro #ancla)
  var shut = function (it) {
    it.classList.add('is-shut');
    it.addEventListener('mouseleave', function () { it.classList.remove('is-shut'); }, { once: true });
  };
  // al llegar desde el menú de otra página, el ratón sigue encima: que no se vuelva a abrir solo
  var shutHovered = function () { document.querySelectorAll('.nav__item').forEach(function (it) { if (it.matches(':hover')) shut(it); }); };
  shutHovered(); setTimeout(shutHovered, 250);
  document.querySelectorAll('.nav__menu a').forEach(function (l) {
    l.addEventListener('click', function () {
      var it = l.closest('.nav__item'), nav = l.closest('.nav');
      shut(it); l.blur();
      if (nav && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); var t = nav.querySelector('.nav__toggle'); if (t) t.setAttribute('aria-expanded', 'false'); }
    });
  });

  // galería: al pulsar una miniatura, se ve grande arriba (el original solo se oculta, para no perder sus controles)
  document.querySelectorAll('.proj__media').forEach(function (box) {
    var stage = box.querySelector('.stage');
    if (!stage || !box.querySelector('.thumb')) return;
    var orig = stage.firstElementChild, big = null;
    box.querySelectorAll('.thumb').forEach(function (t) {
      t.addEventListener('click', function () {
        box.querySelectorAll('.thumb').forEach(function (o) { o.classList.toggle('is-on', o === t); });
        var v = orig.querySelector ? (orig.matches('video') ? orig : orig.querySelector('video')) : null;
        if (t.hasAttribute('data-orig')) {
          if (big) big.hidden = true;
          orig.hidden = false;
          if (v && v.hasAttribute('data-auto') && !v.dataset.userPaused) v.play().catch(function () {});
          return;
        }
        if (v) v.pause();
        if (!big) { big = new Image(); big.className = 'shot'; stage.appendChild(big); }
        orig.hidden = true; big.hidden = false;
        big.src = t.dataset.src; big.width = t.dataset.w; big.height = t.dataset.h; big.alt = t.querySelector('img').alt;
      });
    });
  });

  // visor de capturas (y de las capturas de Power BI)
  var dlg = document.querySelector('dialog.lb');
  if (dlg) {
    var img = dlg.querySelector('img'), cnt = dlg.querySelector('.lb__count'), set = [], i = 0;
    var show = function () {
      var s = set[i];
      img.src = s[0]; img.width = s[1]; img.height = s[2]; img.alt = s[3] || '';
      cnt.textContent = set.length > 1 ? (i + 1) + ' / ' + set.length : '';
      dlg.querySelectorAll('.lb__prev, .lb__next').forEach(function (b) { b.hidden = set.length < 2; });
    };
    var step = function (d) { i = (i + d + set.length) % set.length; show(); };
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-lb], [data-lb-set]');
      if (!t) return;
      if (t.dataset.lbSet) {
        set = JSON.parse(t.dataset.lbSet).map(function (x) { return [x[0], x[1], x[2], t.textContent.trim()]; }); i = 0;
      } else {
        set = Array.prototype.map.call(document.querySelectorAll('[data-lb="' + t.dataset.lb + '"]'), function (b) {
          return [b.dataset.src, b.dataset.w, b.dataset.h, b.querySelector('img').alt];
        });
        i = +t.dataset.i;
      }
      show(); dlg.showModal();
    });
    dlg.querySelector('.lb__prev').addEventListener('click', function () { step(-1); });
    dlg.querySelector('.lb__next').addEventListener('click', function () { step(1); });
    dlg.querySelector('.lb__close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (set.length < 2) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
  }

  // gráfico: línea vertical y valores de la semana bajo el puntero
  document.querySelectorAll('[data-chart]').forEach(function (fig) {
    var d = JSON.parse(fig.dataset.chart), svg = fig.querySelector('svg'), tip = fig.querySelector('.chart__tip');
    var cross = svg.querySelector('.ch-cross'), W = svg.viewBox.baseVal.width;
    var loc = document.documentElement.lang === 'en' ? 'en' : 'es';
    var fmt = function (v) { return v.toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
    svg.addEventListener('pointermove', function (e) {
      var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, k = 0;
      d.x.forEach(function (xx, j) { if (Math.abs(xx - x) < Math.abs(d.x[k] - x)) k = j; });
      cross.setAttribute('x1', d.x[k]); cross.setAttribute('x2', d.x[k]); cross.style.display = '';
      var filas = Object.keys(d.serie).sort(function (a, b) { return d.serie[b][k] - d.serie[a][k]; }).map(function (m) {
        return '<span' + (m === 'CNC-03' ? ' class="is-key"' : '') + '>' + m + '<b>' + fmt(d.serie[m][k]) + ' %</b></span>';
      }).join('');
      tip.innerHTML = '<strong>' + tr('chart.week', 'Week of') + ' ' + d.semanas[k] + '</strong>' + filas;
      tip.hidden = false;
      var left = (svg.offsetLeft + d.x[k] / W * r.width) + 14;
      if (left + tip.offsetWidth > fig.clientWidth - 8) left -= tip.offsetWidth + 28;
      tip.style.left = left + 'px';
    });
    svg.addEventListener('pointerleave', function () { tip.hidden = true; cross.style.display = 'none'; });
  });
})();
