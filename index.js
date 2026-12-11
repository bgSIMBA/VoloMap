/* VOLOMAP — effects.js
   Легкі візуальні ефекти «туди-сюди»: блоки з'являються й зникають
   при прокрутці в обидва боки, лічильники й смуги проходять заново.
   Не залежить від script.js і Firebase. Якщо не завантажиться — сайт працює як раніше. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  document.documentElement.classList.add('js-fx');

  /* ---------- 1. Поява / зникнення блоків при прокрутці ---------- */
  var REVEAL = [
    '.home-section', '.stats-row', '.cards-4-grid > *', '.cat-tile', '.event-card', '.podium__card',
    '.rank-list', '.level-card', '.level-strip', '.faq-item', '.newsletter', '.cta-banner', '.impact',
    '.sponsor-card', '.team-member-card', '.value-box', '.discount-card', '.achieve-card',
    '.map-card-sm', '.cab-stat-item', '.step', '.quote'
  ].join(',');

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var el = e.target;
      if (e.isIntersecting && e.intersectionRatio >= 0.12) {
        /* звідки з'явився блок: зверху (скрол вгору) чи знизу (скрол вниз) */
        var fromTop = e.boundingClientRect.top < (e.rootBounds ? e.rootBounds.top + 40 : 40);
        el.classList.toggle('fx-top', fromTop);
        el.classList.add('fx-in');
        countUp(el);
      } else if (!e.isIntersecting) {
        /* повністю поза екраном — скидаємо, щоб при поверненні анімація пройшла знову */
        el.classList.remove('fx-in', 'fx-top');
        resetCounters(el);
      }
    });
  }, { threshold: [0, 0.12], rootMargin: '0px 0px -40px 0px' });

  function register(root) {
    var list = (root.querySelectorAll ? root.querySelectorAll(REVEAL) : []);
    Array.prototype.forEach.call(list, function (el) {
      if (el.__fx) return;
      el.__fx = true;
      el.classList.add('fx-reveal');
      var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--fx-delay', Math.min(idx, 6) * 70 + 'ms');
      io.observe(el);
    });
  }
  register(document);

  /* картки ініціатив малює script.js — стежимо за новими вузлами */
  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType === 1) { if (n.matches && n.matches(REVEAL)) register(n.parentNode); register(n); }
      });
    });
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- 2. Лічильники: рахують вгору при появі, повертаються при зникненні ---------- */
  function counters(root) {
    if (root.matches && root.matches('.stats-row')) return root.querySelectorAll('.stat-single b');
    if (root.matches && root.matches('.impact')) return root.querySelectorAll('.impact__number');
    return [];
  }
  function fmt(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0'); }

  function countUp(root) {
    Array.prototype.forEach.call(counters(root), function (b) {
      if (b.__raw === undefined) b.__raw = b.textContent;
      var target = parseInt(b.__raw.replace(/\D/g, ''), 10);
      if (!target) return;
      var token = (b.__token = (b.__token || 0) + 1);
      var t0 = null, dur = 1400;
      function step(ts) {
        if (b.__token !== token) return;               // скасовано
        if (!t0) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1);
        b.textContent = fmt(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step); else b.textContent = b.__raw;
      }
      requestAnimationFrame(step);
    });
  }
  function resetCounters(root) {
    Array.prototype.forEach.call(counters(root), function (b) {
      b.__token = (b.__token || 0) + 1;
      if (b.__raw !== undefined) b.textContent = b.__raw;
    });
  }

  /* ---------- 3. Тінь хедера при прокрутці ---------- */
  var header = document.querySelector('header');
  function onScroll() { if (header) header.classList.toggle('fx-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 4. Хвиля (ripple) на кнопках ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.btn-coral, .btn-outline, .btn-navy, .btn-white, .btn-ghost, .btn-header-vol');
    if (!btn) return;
    var r = btn.getBoundingClientRect();
    var s = document.createElement('span');
    s.className = 'fx-ripple';
    var size = Math.max(r.width, r.height);
    s.style.width = s.style.height = size + 'px';
    s.style.left = (e.clientX - r.left - size / 2) + 'px';
    s.style.top = (e.clientY - r.top - size / 2) + 'px';
    btn.appendChild(s);
    setTimeout(function () { s.remove(); }, 650);
  });

  /* ---------- 5. Легкий 3D-нахил карток під курсором ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('mousemove', function (e) {
      var card = e.target.closest && e.target.closest('.card-v, .discount-card, .team-member-card');
      document.querySelectorAll('.fx-tilt').forEach(function (c) {
        if (c !== card) { c.classList.remove('fx-tilt'); c.style.transform = ''; }
      });
      if (!card) return;
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add('fx-tilt');
      card.style.transform = 'perspective(800px) rotateX(' + (-y * 5) + 'deg) rotateY(' + (x * 6) + 'deg) translateY(-4px)';
    }, { passive: true });
  }
})();


/* ---------- Заголовок по словах і смуга прокрутки ---------- */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var h1 = document.querySelector('.hero-h1');
  if (h1) {
    h1.classList.add('fx-words');
    h1.innerHTML = h1.textContent.trim().split(/\s+/).map(function (w, i) {
      return '<span class="fx-w" style="animation-delay:' + (i * 90) + 'ms">' + w + '</span>';
    }).join(' ');
  }
  var header = document.querySelector('header');
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.style.setProperty('--p', max > 0 ? window.scrollY / max : 0);
  }
  window.addEventListener('scroll', progress, { passive: true });
  progress();
})();
/* ---------- Слід із сердечок, салют при кліку, паралакс, більше бульбашок ---------- */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var GLYPHS = ['♥︎', '✦', '●', '✿'];
  var COLORS = ['#ea5640', '#ff8c60', '#5a82c8', '#f5b82e'];
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function spark(x, y, cls, dx, dy) {
    var s = document.createElement('i');
    s.className = 'fx-spark ' + (cls || '');
    s.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    s.style.fontSize = rnd(10, 18) + 'px';
    s.style.color = COLORS[(Math.random() * COLORS.length) | 0];
    s.style.setProperty('--dx', dx + 'px');
    if (dy !== undefined) s.style.setProperty('--dy', dy + 'px');
    document.body.appendChild(s);
    s.addEventListener('animationend', function () { s.remove(); });
  }

  /* слід за курсором (тільки на пристроях з мишею) */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var last = 0;
    document.addEventListener('mousemove', function (e) {
      var now = Date.now();
      if (now - last < 70) return;
      last = now;
      spark(e.clientX, e.clientY, '', rnd(-18, 18));
    }, { passive: true });
  }

  /* салют із сердечок при кліку на кнопки */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.btn-coral, .btn-white, .btn-ghost, .btn-navy, .btn-header-vol');
    if (!btn) return;
    for (var i = 0; i < 10; i++) {
      var a = (Math.PI * 2 * i) / 10, r = rnd(50, 90);
      spark(e.clientX, e.clientY, 'fx-burst', Math.cos(a) * r, Math.sin(a) * r);
    }
  });

  /* паралакс кіл на фоні */
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      document.documentElement.style.setProperty('--sy', window.scrollY);
      ticking = false;
    });
  }, { passive: true });

  /* ще бульбашок: зірочки, квіточки, жовті крапки */
  var box = document.querySelector('.bubbles');
  if (box) {
    for (var k = 0; k < 8; k++) {
      var el = document.createElement('i');
      el.textContent = GLYPHS[k % 4];
      el.style.left = (5 + k * 12 + rnd(0, 6)) + '%';
      el.style.fontSize = rnd(10, 20) + 'px';
      el.style.animationDuration = rnd(18, 32) + 's';
      el.style.animationDelay = '-' + rnd(0, 20) + 's';
      if (k % 3 === 0) el.className = 'y';
      box.appendChild(el);
    }
  }
})();
