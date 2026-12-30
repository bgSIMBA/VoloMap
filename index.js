/* ==========================================================================
   VOLOMAP — index.js (TRENDY 3D & GLASSMORPHISM EDITION — 100% ФУНКЦІОНАЛУ)
   Усе в одному файлі: 3D-іконки меню, 3D-картки напрямків та бонусів,
   3D-конфеті та зірочки замість квіточок, діагональний зліт 3D-ракети,
   глянцева преміум-стрічка, інтерактивний заголовок Hero, світлові картки,
   мережа на фоні, швидкий пошук, калькулятор бонусів, вітальний маскот,
   пейзаж (день/ніч) та стильний футер.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document, html = doc.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function el(tag, cls, inner) { var e = doc.createElement(tag); e.className = cls || ''; if (inner) e.innerHTML = inner; return e; }
  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
    return null;
  }
  function fmt(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0'); }

  /* 3D-конфеті, зірочки та кристали замість квіточок */
  var PARTICLE_SVGS = [
    '<svg viewBox="0 0 24 24" width="100%" height="100%"><defs><linearGradient id="stG1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff3a1"/><stop offset="50%" stop-color="#f5b82e"/><stop offset="100%" stop-color="#ea5640"/></linearGradient></defs><path d="M12 2l2.6 6.8L22 9.5l-5.5 4.7 1.7 7.1L12 17.5l-6.2 3.8 1.7-7.1L2 9.5l7.4-.7L12 2z" fill="url(#stG1)"/></svg>',
    '<svg viewBox="0 0 24 24" width="100%" height="100%"><defs><linearGradient id="gemG1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#93c5fd"/><stop offset="50%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><polygon points="12,2 21,9 12,22 3,9" fill="url(#gemG1)"/><polygon points="12,2 16,9 12,22 8,9" fill="rgba(255,255,255,0.35)"/></svg>',
    '<svg viewBox="0 0 24 24" width="100%" height="100%"><defs><linearGradient id="spG1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff9a62"/><stop offset="100%" stop-color="#ea5640"/></linearGradient></defs><path d="M12 1C12 7.5 16.5 12 23 12C16.5 12 12 16.5 12 23C12 16.5 7.5 12 1 12C7.5 12 12 7.5 12 1Z" fill="url(#spG1)"/></svg>',
    '<svg viewBox="0 0 24 24" width="100%" height="100%"><rect x="4" y="7" width="16" height="10" rx="3" transform="rotate(-18 12 12)" fill="#fbbf24"/><rect x="6" y="8.5" width="12" height="3" rx="1.5" transform="rotate(-18 12 12)" fill="rgba(255,255,255,0.65)"/></svg>'
  ];

  /* Міні-іконки для футера */
  var SVG_ICO = {
    calmOn: '<svg class="f-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    calmOff: '<svg class="f-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    search: '<svg class="f-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    snow: '<svg class="f-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/><line x1="19.07" y1="4.93" x2="4.93" y2="19.07"/></svg>',
    dayNight: '<svg class="f-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    welcome: '<svg class="f-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 14a4 4 0 0 1-3.46-2h6.92A4 4 0 0 1 12 16zm-2.5-6a1.5 1.5 0 1 1 1.5-1.5A1.5 1.5 0 0 1 9.5 10zm5 0a1.5 1.5 0 1 1 1.5-1.5A1.5 1.5 0 0 1 14.5 10z"/></svg>',
    rocket: '<svg class="f-svg f-svg--rocket" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>',
    heart: '<svg class="f-svg f-svg--heart" viewBox="0 0 24 24" fill="#ea5640" stroke="#ea5640" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>'
  };

  /* ======================================================================
     0. СПОКІЙНИЙ РЕЖИМ (вимикає всі анімації; сам вмикається на слабких ПК)
     ====================================================================== */
  var calm = store('calm') === '1' || (store('calm') === null && (navigator.hardwareConcurrency || 8) <= 2);
  var calmLink = el('a', 'footer-pill-link');
  function setCalm(v) {
    calm = v;
    html.classList.toggle('calm', v);
    calmLink.innerHTML = v ? (SVG_ICO.calmOn + '<span>Увімкнути анімації</span>') : (SVG_ICO.calmOff + '<span>Спокійний режим</span>');
    store('calm', v ? '1' : '0');
  }
  var footerLinks = $('.footer-links');
  if (footerLinks) footerLinks.appendChild(calmLink);
  calmLink.onclick = function () { setCalm(!calm); };
  setCalm(calm);

  /* ======================================================================
     1. ПОЯВА БЛОКІВ ПРИ ПРОКРУТЦІ + ЛІЧИЛЬНИКИ
     ====================================================================== */
  var DYNAMIC_IDS = [
    'popular-cards-box', 'map-cards-list', 'favs-full-grid', 'cab-saved-preview', 'discounts-public-grid',
    'discounts-cab-grid', 'sponsors-general-grid', 'sponsors-partners-grid', 'org-initiatives-list'
  ];

  if (!reduce && 'IntersectionObserver' in window) {
    html.classList.add('js-fx');

    var REVEAL = [
      '.home-section', '.stats-row', '.cards-4-grid > *', '.cat-tile', '.event-card', '.podium__card',
      '.rank-list', '.level-card', '.level-strip', '.faq-item', '.newsletter', '.cta-banner', '.impact',
      '.sponsor-card', '.team-member-card', '.value-box', '.discount-card', '.achieve-card',
      '.map-card-sm', '.cab-stat-item', '.step', '.quote'
    ].join(',');

    var counters = function (root) {
      if (root.matches('.stats-row')) return $$('.stat-single b', root);
      if (root.matches('.impact')) return $$('.impact__number', root);
      return [];
    };
    var countUp = function (root) {
      counters(root).forEach(function (b) {
        if (b.__raw === undefined) b.__raw = b.textContent;
        var target = parseInt(b.__raw.replace(/\D/g, ''), 10);
        if (!target) return;
        var token = (b.__token = (b.__token || 0) + 1), t0 = null;
        (function step(ts) {
          if (b.__token !== token) return;
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / 1400, 1);
          b.textContent = p < 1 ? fmt(target * (1 - Math.pow(1 - p, 3))) : b.__raw;
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    };

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var n = e.target;
        if (e.isIntersecting && e.intersectionRatio >= 0.12) {
          n.classList.add('fx-in');
          countUp(n);
          io.unobserve(n);
        }
      });
    }, { threshold: [0, 0.12], rootMargin: '0px 0px -40px 0px' });

    var register = function (root) {
      $$(REVEAL, root).forEach(function (n) {
        if (n.__fx) return;
        n.__fx = true;
        n.classList.add('fx-reveal');
        n.style.setProperty('--fx-delay', Math.min(Array.prototype.indexOf.call(n.parentNode.children, n), 6) * 70 + 'ms');
        io.observe(n);
      });
    };
    register(doc);

    var mo = new MutationObserver(function () { register(doc); });
    DYNAMIC_IDS.forEach(function (id) { var c = doc.getElementById(id); if (c) mo.observe(c, { childList: true }); });
  }

  /* ======================================================================
     2. ІНТЕРАКТИВНИЙ ЗАГОЛОВОК НА ГОЛОВНІЙ (ПО ЛІТЕРАХ ТА СЛОВАХ)
     ====================================================================== */
  var h1 = $('.hero-h1');
  if (h1 && !reduce) {
    h1.classList.add('fx-words', 'hero-interactive-title');
    var charIdx = 0;
    h1.innerHTML = h1.textContent.trim().split(/\s+/).map(function (word, wi) {
      var chars = word.split('').map(function (ch) {
        var delay = (charIdx++) * 26;
        return '<span class="hero-char" style="animation-delay:' + delay + 'ms">' + ch + '</span>';
      }).join('');
      return '<span class="hero-word-wrap" data-w="' + wi + '">' + chars + '</span>';
    }).join(' ');

    h1.addEventListener('mouseover', function (e) {
      var ch = e.target.closest && e.target.closest('.hero-char');
      if (!ch || calm) return;
      ch.classList.remove('is-bounced');
      void ch.offsetWidth;
      ch.classList.add('is-bounced');
    });

    h1.addEventListener('click', function (e) {
      if (calm) return;
      for (var i = 0; i < 12; i++) {
        var ang = (Math.PI * 2 * i) / 12;
        var dist = rnd(45, 105);
        spark(e.clientX, e.clientY, Math.cos(ang) * dist, Math.sin(ang) * dist, 850);
      }
    });
  }

  /* ======================================================================
     3. 3D-КОНФЕТІ ТА ЗІРОЧКИ ЗАМІСТЬ КВІТОЧОК (пул із 30 елементів)
     ====================================================================== */
  var pool = [], pi = 0;
  function spark(x, y, dx, dy, dur) {
    if (calm || reduce) return;
    var s;
    if (pool.length < 30) {
      s = el('i', 'fx-spark');
      s.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(s);
      pool.push(s);
    } else s = pool[pi++ % pool.length];
    var sz = rnd(12, 20).toFixed(0);
    s.innerHTML = pick(PARTICLE_SVGS);
    s.style.cssText = 'position:fixed;pointer-events:none;z-index:9999;will-change:transform,opacity;left:' + x + 'px;top:' + y + 'px;width:' + sz + 'px;height:' + sz + 'px;filter:drop-shadow(0 4px 8px rgba(18,29,44,.16))';
    if (s._a) s._a.cancel();
    s._a = s.animate(
      [{ transform: 'translate3d(-50%,-50%,0) rotate3d(1,1,0,0deg) scale(1)', opacity: 1 },
       { transform: 'translate3d(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px),0) rotate3d(1,1,1,240deg) scale(.35)', opacity: 0 }],
      { duration: dur || 900, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
  }

  doc.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.btn-coral, .btn-outline, .btn-navy, .btn-white, .btn-ghost, .btn-header-vol');
    if (!t) return;
    if (!calm && !reduce) {
      var r = t.getBoundingClientRect(), s = el('span', 'fx-ripple'), size = Math.max(r.width, r.height);
      s.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size / 2) + 'px;top:' + (e.clientY - r.top - size / 2) + 'px';
      t.appendChild(s);
      setTimeout(function () { s.remove(); }, 650);
    }
    if (t.matches('.btn-coral, .btn-white, .btn-ghost, .btn-navy, .btn-header-vol')) {
      for (var i = 0; i < 8; i++) {
        var a = Math.PI * 2 * i / 8, d = rnd(50, 95);
        spark(e.clientX, e.clientY, Math.cos(a) * d, Math.sin(a) * d, 800);
      }
    }
  });

  /* ======================================================================
     4. ТОСТ, 3D-КОНФЕТІ, ПАСХАЛКА ЛОГО ТА KONAMI-КОД
     ====================================================================== */
  var toast = el('div', 'live-toast');
  toast.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(toast);
  var toastTimer;
  function flash(inner, ms) {
    toast.innerHTML = inner;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, ms || 4500);
  }
  function confetti(n) {
    if (reduce || calm) return;
    for (var i = 0; i < (n || 38); i++) {
      var c = el('i', 'confetti');
      var sz = rnd(14, 24).toFixed(0);
      c.innerHTML = pick(PARTICLE_SVGS);
      c.style.cssText = 'position:fixed;top:-30px;pointer-events:none;z-index:9998;left:' + rnd(0, 100) + 'vw;width:' + sz + 'px;height:' + sz + 'px;filter:drop-shadow(0 6px 10px rgba(18,29,44,.18))';
      doc.body.appendChild(c);
      c.animate(
        [{ transform: 'translate3d(0,0,0) rotate3d(1,1,0,0deg)', opacity: 1 },
         { transform: 'translate3d(' + rnd(-80, 80) + 'px,' + (innerHeight + 60) + 'px,0) rotate3d(1,1,1,' + rnd(-540, 540) + 'deg)', opacity: .85 }],
        { duration: rnd(2000, 3400), delay: rnd(0, 600), easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'both' }
      ).onfinish = (function (x) { return function () { x.remove(); }; })(c);
    }
  }

  /* пасхалка: 5 кліків по логотипу */
  var logo = $('.brand-logo'), logoClicks = 0, logoTimer;
  if (logo) logo.addEventListener('click', function () {
    logoClicks++;
    clearTimeout(logoTimer);
    logoTimer = setTimeout(function () { logoClicks = 0; }, 1800);
    if (logoClicks >= 5) {
      logoClicks = 0;
      flash('<span class="av">✦</span><span><b>Дякуємо, що ти з нами!</b><small>Разом сильніші</small></span>', 3500);
      confetti(40);
    }
  });

  /* Konami-код: ↑↑↓↓←→←→ B A */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], kpos = 0;
  doc.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = (k === KONAMI[kpos]) ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos !== KONAMI.length) return;
    kpos = 0;
    flash('<span class="av av--navy">✦</span><span><b>Секретний політ!</b><small>Ти знайшов пасхалку</small></span>', 4000);
    confetti(55);
  });

  /* ======================================================================
     5. ЄДИНИЙ ОБРОБНИК ПРОКРУТКИ (шапка, прогрес-бар, «вгору», точки-навігація)
     ====================================================================== */
  var header = $('header'), layer = $('.bg-layer');
  var scrollBar = el('div', 'top-scroll-progress');
  if (header) header.appendChild(scrollBar);

  var up = el('button', 'to-top', '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/></svg><span>↑</span>');
  up.type = 'button';
  up.setAttribute('aria-label', 'Нагору');
  up.onclick = function () { scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
  doc.body.appendChild(up);
  var ring = $('circle', up);

  var dots = el('nav', 'sec-dots');
  dots.setAttribute('aria-label', 'Секції головної');
  doc.body.appendChild(dots);
  var secs = [];
  function buildDots() {
    var items = [{ t: 'Початок', n: $('.hero-box') }];
    $$('#screen-home .home-section').forEach(function (s) {
      var h = $('.home-section__title', s);
      if (h) items.push({ t: h.textContent, n: s });
    });
    secs = items.filter(function (i) { return i.n; });
    dots.innerHTML = '';
    secs.forEach(function (s) {
      var b = el('button', '', '<span>' + s.t + '</span>');
      b.type = 'button';
      b.setAttribute('aria-label', s.t);
      b.onclick = function () { s.n.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); };
      s.b = b;
      dots.appendChild(b);
    });
  }
  buildDots();

  var scrollBusy = false;
  function onScroll() {
    if (scrollBusy) return;
    scrollBusy = true;
    requestAnimationFrame(function () {
      scrollBusy = false;
      var y = scrollY, max = html.scrollHeight - innerHeight, p = max > 0 ? Math.min(y / max, 1) : 0;
      if (header) { header.classList.toggle('fx-scrolled', y > 8); header.style.setProperty('--p', p); }
      if (scrollBar) scrollBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      up.classList.toggle('show', y > 600);
      if (ring) ring.style.strokeDashoffset = 119.4 * (1 - p);
      if (layer && !calm && !reduce) layer.style.translate = '0 ' + (-y * 0.06).toFixed(1) + 'px';
      var onHome = $('#screen-home.active') && y > 300;
      dots.classList.toggle('show', !!onHome);
      if (onHome) {
        var cur = 0;
        secs.forEach(function (s, i) { if (s.n.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
        secs.forEach(function (s, i) { s.b.classList.toggle('on', i === cur); });
      }
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ======================================================================
     6. МИША: світло за курсором, 3D-нахил карток, світловий відблиск (Spotlight)
     ====================================================================== */
  var mouse = { x: -999, y: -999 };
  if (fine && !reduce) {
    var glow = el('div', 'cursor-glow');
    glow.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(glow);
    var lastEv = null, mraf = 0, tiltEl = null, magEl = null, lastSpark = 0, sx = 0, sy = 0;

    var onMove = function () {
      mraf = 0;
      var e = lastEv;
      if (!e || calm) return;
      glow.style.transform = 'translate3d(' + (e.clientX - 210) + 'px,' + (e.clientY - 210) + 'px,0)';

      var now = performance.now();
      if (now - lastSpark > 125 && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 26) {
        lastSpark = now; sx = e.clientX; sy = e.clientY;
        spark(sx, sy, rnd(-18, 18), 46, 850);
      }

      var card = e.target.closest && e.target.closest('.card-v, .discount-card, .team-member-card, .level-card, .cat-tile, .step, .invite-card, .bonus-invite-box');
      if (tiltEl && tiltEl !== card) { tiltEl.style.transform = ''; tiltEl.classList.remove('fx-tilt'); tiltEl = null; }
      if (card) {
        var r = card.getBoundingClientRect();
        var mx = e.clientX - r.left, my = e.clientY - r.top;
        var x = mx / r.width - .5, y = my / r.height - .5;
        card.style.setProperty('--mx', mx.toFixed(0) + 'px');
        card.style.setProperty('--my', my.toFixed(0) + 'px');
        card.classList.add('fx-tilt');
        card.style.transform = 'perspective(900px) rotateX(' + (-y * 5.2).toFixed(2) + 'deg) rotateY(' + (x * 6.2).toFixed(2) + 'deg) translateY(-6px)';
        tiltEl = card;
      }

      var mag = e.target.closest && e.target.closest('.hero-btns .btn-coral, .hero-btns .btn-outline, .btn-header-vol, .cta-banner button, .newsletter .btn-coral');
      if (magEl && magEl !== mag) { magEl.style.translate = ''; magEl = null; }
      if (mag) {
        var b = mag.getBoundingClientRect();
        mag.style.translate = ((e.clientX - b.left - b.width / 2) * .18).toFixed(1) + 'px ' + ((e.clientY - b.top - b.height / 2) * .28).toFixed(1) + 'px';
        magEl = mag;
      }
    };
    doc.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY; lastEv = e;
      if (!mraf) mraf = requestAnimationFrame(onMove);
    }, { passive: true });
    doc.addEventListener('mouseleave', function () { mouse.x = mouse.y = -999; });
  }

  /* ======================================================================
     7. ГОЛОВНА: паралакс стікерів на мапі, зум мапи, «добра справа»
     ====================================================================== */
  var hero = $('.hero-map-decor');
  if (hero && fine && !reduce) {
    var items = $$('.badge-pop, .glass', hero);
    hero.addEventListener('mousemove', function (e) {
      if (calm) return;
      var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      items.forEach(function (it, i) {
        var d = 10 + (i % 3) * 8;
        it.style.transform = 'translate3d(' + (-x * d).toFixed(1) + 'px,' + (-y * d).toFixed(1) + 'px,0)';
      });
    });
    hero.addEventListener('mouseleave', function () { items.forEach(function (it) { it.style.transform = ''; }); });
  }

  var heroEl = doc.getElementById('hero-map-container');
  function heroMapObj() { return typeof heroMap !== 'undefined' ? heroMap : null; }
  if (hero && heroEl) {
    var zoom = el('div', 'map-zoom');
    [['+', 'Наблизити', function (m) { m.zoomIn(); }],
     ['−', 'Віддалити', function (m) { m.zoomOut(); }],
     ['➤', 'До центру Вінниці', function (m) { m.flyTo([49.2331, 28.4682], 12); }]
    ].forEach(function (d) {
      var b = el('button');
      b.type = 'button';
      b.textContent = d[0];
      b.title = d[1];
      b.setAttribute('aria-label', d[1]);
      b.onclick = function () { var m = heroMapObj(); if (m) d[2](m); };
      zoom.appendChild(b);
    });
    hero.appendChild(zoom);
    heroEl.addEventListener('click', function () { var m = heroMapObj(); if (m) m.scrollWheelZoom.enable(); });
    heroEl.addEventListener('mouseleave', function () { var m = heroMapObj(); if (m) m.scrollWheelZoom.disable(); });
  }

  var DEEDS = [
    ['🧺', 'Принеси теплі речі', 'Збір речей'],
    ['🥫', 'Збери продуктовий набір', 'Продукти'],
    ['🤝', 'Допоможи літній людині', 'Допомога людям'],
    ['💬', 'Підтримай того, кому важко', 'Психологічна підтримка'],
    ['🌳', 'Прибери парк разом з іншими', 'Екологія']
  ];
  var deedBtn = el('button', 'deed-btn', '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/></svg>');
  deedBtn.type = 'button';
  deedBtn.title = 'Добра справа дня';
  deedBtn.setAttribute('aria-label', 'Добра справа дня');
  var deedCard = el('div', 'deed-card', '<small>Твоя добра справа</small><div class="deed-icon"></div><div class="deed-text"></div><button type="button" class="btn-coral">Знайти на мапі →</button>');
  deedCard.hidden = true;
  doc.body.appendChild(deedCard);
  doc.body.appendChild(deedBtn);
  var deed = DEEDS[0], deedTimer;
  function showDeed(d) {
    deed = d;
    $('.deed-icon', deedCard).textContent = d[0];
    $('.deed-text', deedCard).textContent = d[1];
  }
  function spinDeed(n) {
    showDeed(DEEDS[(DEEDS.indexOf(deed) + 1 + (Math.random() * 4 | 0)) % DEEDS.length]);
    if (n > 0) deedTimer = setTimeout(function () { spinDeed(n - 1); }, 60 + (14 - n) * 14);
    else deedCard.classList.add('deed-done');
  }
  deedBtn.onclick = function () { clearTimeout(deedTimer); deedCard.hidden = false; deedCard.classList.remove('deed-done'); spinDeed(14); };
  $('.btn-coral', deedCard).onclick = function () {
    deedCard.hidden = true;
    navigateTo('screen-map');
    if (typeof chooseCategory === 'function') chooseCategory(deed[2]);
  };
  doc.addEventListener('click', function (e) { if (!deedCard.contains(e.target) && e.target !== deedBtn) deedCard.hidden = true; });

  /* ======================================================================
     8. ЦІКАВИНКИ НА ВКЛАДКАХ (Геолокація, Калькулятор бонусів, Ракета в футері тощо)
     ====================================================================== */
  var bar = $('.filters-toolbar');
  if (bar) {
    var near = el('button', 'btn-outline near-me', '📍 Біля мене'), me;
    near.type = 'button';
    near.onclick = function () {
      if (!navigator.geolocation || typeof leafletMap === 'undefined' || !leafletMap) { alert('Геолокація недоступна'); return; }
      near.textContent = '⏳ Шукаю…';
      leafletMap.once('locationfound', function (e) {
        near.textContent = '📍 Біля мене';
        if (me) me.remove();
        me = L.marker(e.latlng, { icon: L.divIcon({ className: 'me-wrap', html: '<i class="me-pulse"></i>', iconSize: [18, 18] }) }).addTo(leafletMap);
      });
      leafletMap.once('locationerror', function () {
        near.textContent = '📍 Біля мене';
        alert('Не вдалося визначити місце. Дозвольте доступ до геолокації в браузері.');
      });
      leafletMap.locate({ setView: true, maxZoom: 14 });
    };
    bar.appendChild(near);
  }

  var dgrid = doc.getElementById('discounts-public-grid');
  if (dgrid && dgrid.previousElementSibling) {
    var calc = el('div', 'h-card calc',
      '<div><b class="calc__t">🧮 Скільки бонусів я отримаю?</b><label class="calc__r">Годин волонтерства: <b id="calc-h">3</b><input type="range" id="calc-range" min="1" max="12" value="3"></label></div>' +
      '<div class="calc__d"><button type="button" data-m="1" class="on">Легко ×1</button><button type="button" data-m="1.5">Середньо ×1.5</button><button type="button" data-m="2">Складно ×2</button></div>' +
      '<div class="calc__out"><b id="calc-b">30</b><span>бонусів ≈ <i id="calc-uah" style="font-style:normal">30</i> ₴ знижки</span></div>');
    dgrid.parentNode.insertBefore(calc, dgrid.previousElementSibling);
    var mult = 1, range = $('#calc-range', calc);
    var upd = function () {
      var n = Math.round(10 * range.value * mult), b = $('#calc-b', calc);
      $('#calc-h', calc).textContent = range.value;
      b.textContent = n;
      $('#calc-uah', calc).textContent = n;
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    };
    range.addEventListener('input', upd);
    $$('.calc__d button', calc).forEach(function (b) {
      b.onclick = function () {
        $$('.calc__d button', calc).forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        mult = parseFloat(b.dataset.m);
        upd();
      };
    });
  }

  var cabMenu = $('.cab-nav-menu');
  if (cabMenu) {
    var Q = ['Маленька допомога сьогодні — велика зміна завтра.', 'Добро не потребує причини, лише рук.', 'Одна година твого часу може змінити чийсь день.',
      'Разом ми сильніші, ніж здається.', 'Найкращий час допомогти — зараз.', 'Турбота починається з уваги до людей поруч.', 'Кожна ініціатива починається з однієї людини.'];
    cabMenu.parentNode.appendChild(el('div', 'quote-day', '<small>💡 Думка дня</small><p>' + Q[Math.floor(Date.now() / 864e5) % Q.length] + '</p>'));
  }

  var seal = $('#screen-sponsors .sponsors-layout > div:first-child > div:nth-child(2)');
  if (seal) {
    seal.classList.add('seal-wrap');
    seal.innerHTML = '<svg viewBox="0 0 120 120"><defs><path id="sealp" d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0"/></defs><text><textPath href="#sealp" textLength="290">ДЯКУЄМО • ЗА ПІДТРИМКУ •</textPath></text></svg><span>★</span>';
  }

  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var b = e.target, raw = b.__raw || (b.__raw = b.textContent), to = parseInt(raw.replace(/\D/g, ''), 10), t0 = null;
        var tail = raw.replace(/[\d\s\u00A0]/g, '');
        (function step(ts) {
          t0 = t0 || ts;
          var p = Math.min((ts - t0) / 1200, 1);
          b.textContent = p < 1 ? fmt(to * (1 - Math.pow(1 - p, 3))) + tail : raw;
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    }, { threshold: .6 });
    $$('#screen-about .values-cards-row > div:last-child b').forEach(function (b) { cio.observe(b); });
  }

  var pw = doc.getElementById('reg-password');
  if (pw) {
    var meter = el('div', 'pw-meter', '<span></span><span></span><span></span><span></span><em></em>');
    pw.parentNode.appendChild(meter);
    var PL = ['', 'Слабкий', 'Середній', 'Хороший', 'Надійний'];
    pw.addEventListener('input', function () {
      var v = pw.value, s = 0;
      if (v.length >= 6) s++;
      if (v.length >= 10) s++;
      if (/\p{Ll}/u.test(v) && /\p{Lu}/u.test(v)) s++;
      if (/\d/.test(v) && /[^\p{L}\d\s]/u.test(v)) s++;
      meter.dataset.s = v ? s : 0;
      $('em', meter).textContent = v ? PL[s] || 'Короткий' : '';
    });
  }

  var ta = $('#screen-contact textarea');
  if (ta) {
    ta.maxLength = 500;
    var cc = el('small', 'char-count', '0 / 500');
    ta.parentNode.appendChild(cc);
    ta.addEventListener('input', function () { cc.textContent = ta.value.length + ' / 500'; });
  }
  $$('.contact-info-card').forEach(function (c) {
    var b = $('b', c);
    if (!b) return;
    c.classList.add('copyable');
    c.title = 'Натисни, щоб скопіювати';
    c.addEventListener('click', function () {
      var txt = b.textContent.trim();
      var done = function () { flash('<span class="av av--green">✓</span><span><b>Скопійовано</b><small>' + txt + '</small></span>', 2500); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done); else done();
    });
  });

  var nl = $('.newsletter__form .input-volo');
  if (nl && !reduce) {
    var PH = ['your@email.com', 'нові збори у твоєму місті', 'без спаму, раз на тиждень'], pj = 0, pk = 0, del = false;
    (function type() {
      if (doc.activeElement !== nl && !calm) {
        var w = PH[pj];
        pk += del ? -1 : 1;
        nl.placeholder = w.slice(0, pk) || ' ';
        if (!del && pk === w.length) { del = true; return setTimeout(type, 1800); }
        if (del && pk === 0) { del = false; pj = (pj + 1) % PH.length; }
      }
      setTimeout(type, del ? 35 : 80);
    })();
  }

  var rocketPending = 0, rocketTimer = null;
  function flushRockets() {
    rocketTimer = null;
    if (!rocketPending || typeof window.firebaseRocket !== 'function') return;
    var n = Math.min(rocketPending, 50);
    rocketPending -= n;
    Promise.resolve(window.firebaseRocket(n)).catch(function () { rocketPending += n; });
    if (rocketPending) rocketTimer = setTimeout(flushRockets, 2000);
  }
  function queueRocket() {
    rocketPending++;
    if (!rocketTimer) rocketTimer = setTimeout(flushRockets, 2000);
  }
  window.addEventListener('pagehide', function () { if (rocketPending) flushRockets(); });

  /* Кнопка лічильника запусків у футері */
  var fi = $('.footer-inner');
  if (fi) {
    var hearts = parseInt(store('hearts') || '0', 10) || 0;
    var hb = el('button', 'heart-btn', '<em class="hb-ico">' + SVG_ICO.rocket + '</em> <span>' + hearts + '</span>');
    hb.type = 'button';
    hb.title = 'Додай енергії проєкту — запусти ракету!';
    hb.setAttribute('aria-label', 'Запустити ракету підтримки');
    hb.onclick = function (e) {
      hearts++;
      store('hearts', String(hearts));
      queueRocket();
      $('span', hb).textContent = hearts;
      hb.classList.remove('beat'); void hb.offsetWidth; hb.classList.add('beat');
      launchRocket(e.clientX, e.clientY);
      for (var i = 0; i < 8; i++) spark(e.clientX, e.clientY, rnd(-60, 60), rnd(-120, -40), 900);
      if (hearts % 10 === 0) { flash('<span class="av av--navy">✦</span><span><b>' + hearts + ' запусків!</b><small>Дякуємо за енергію</small></span>'); confetti(28); }
    };
    var lastP = $('p', fi);
    fi.insertBefore(hb, lastP);
    if (lastP) {
      lastP.innerHTML = lastP.innerHTML.replace(/💙\s*💛/g, '<span class="footer-hearts">' + SVG_ICO.heart + '</span>');
    }
  }

  /* ======================================================================
     9. ШВИДКИЙ ПОШУК ПО САЙТУ: «/» або Ctrl+K
     ====================================================================== */
  var CMD = [
    ['🏠', 'Головна', 'screen-home'], ['🗺️', 'Мапа ініціатив', 'screen-map'], ['🎁', 'Бонуси', 'screen-bonuses'],
    ['👤', 'Особистий кабінет', 'screen-cabinet'], ['🤝', 'Спонсори', 'screen-sponsors'], ['💙', 'Про нас', 'screen-about'],
    ['📝', 'Стати волонтером', 'screen-register'], ['🔑', 'Вхід', 'screen-login'], ['✉️', 'Зв’язатися з нами', 'screen-contact']
  ];
  var pal = el('div', 'palette', '<div class="palette__box" role="dialog" aria-label="Швидкий пошук"><input type="text" placeholder="Куди перейти? Почни вводити…" aria-label="Пошук"><ul></ul><small>↑ ↓ — вибір · Enter — перейти · Esc — закрити</small></div>');
  pal.hidden = true;
  doc.body.appendChild(pal);
  var pIn = $('input', pal), pUl = $('ul', pal), pSel = 0, pList = CMD;
  function pRender() {
    pUl.innerHTML = '';
    pList.forEach(function (c, i) {
      var li = el('li', i === pSel ? 'on' : '', '<span>' + c[0] + '</span>' + c[1]);
      li.onclick = function () { pGo(c); };
      li.onmouseenter = function () { pSel = i; $$('li', pUl).forEach(function (x, j) { x.classList.toggle('on', j === i); }); };
      pUl.appendChild(li);
    });
    if (!pList.length) pUl.innerHTML = '<li class="empty">Нічого не знайдено</li>';
  }
  function pGo(c) { pClose(); navigateTo(c[2]); scrollTo(0, 0); }
  function pOpen() { pal.hidden = false; pIn.value = ''; pList = CMD; pSel = 0; pRender(); pIn.focus(); }
  function pClose() { pal.hidden = true; }
  pIn.addEventListener('input', function () {
    var q = pIn.value.trim().toLowerCase();
    pList = CMD.filter(function (c) { return c[1].toLowerCase().indexOf(q) > -1; });
    pSel = 0; pRender();
  });
  pIn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { pSel = Math.min(pSel + 1, pList.length - 1); e.preventDefault(); pRender(); }
    else if (e.key === 'ArrowUp') { pSel = Math.max(pSel - 1, 0); e.preventDefault(); pRender(); }
    else if (e.key === 'Enter' && pList[pSel]) pGo(pList[pSel]);
  });
  pal.addEventListener('mousedown', function (e) { if (e.target === pal) pClose(); });
  doc.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.target.isContentEditable;
    if (e.key === 'Escape' && !pal.hidden) pClose();
    else if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); pal.hidden ? pOpen() : pClose(); }
  });
  if (footerLinks) {
    var sk = el('a', 'footer-pill-link', SVG_ICO.search + '<span>Швидкий пошук</span>');
    sk.onclick = pOpen;
    footerLinks.appendChild(sk);
  }

  /* ======================================================================
     10. МЕРЕЖА ВОЛОНТЕРІВ НА ФОНІ + 3D-ЧАСТИНКИ ЗАМІСТЬ КВІТОЧОК
     ====================================================================== */
  if (!reduce) {
    var cv = el('canvas', 'net-bg');
    cv.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(cv);
    var cx = cv.getContext('2d'), W, H, pts = [];
    var R2 = 120 * 120, M2 = 170 * 170, LV = ['rgba(90,130,200,.12)', 'rgba(90,130,200,.22)', 'rgba(90,130,200,.34)'], rT;
    var resize = function () {
      W = cv.width = innerWidth;
      H = cv.height = innerHeight;
      var n = (innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4) ? 20 : 34;
      pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: rnd(0, W), y: rnd(0, H), dx: rnd(-.25, .25), dy: rnd(-.25, .25), ang: rnd(0, 6.28) });
    };
    addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(resize, 200); });
    resize();
    var lastF = 0;
    (function frame(t) {
      requestAnimationFrame(frame);
      if (doc.hidden || calm || t - lastF < 33) return;
      lastF = t;
      cx.clearRect(0, 0, W, H);
      var P = [new Path2D(), new Path2D(), new Path2D()], dp = new Path2D(), i, j, a, b, dx, dy, d, k;
      for (i = 0; i < pts.length; i++) {
        a = pts[i];
        a.x = (a.x + a.dx + W) % W;
        a.y = (a.y + a.dy + H) % H;
        a.ang += 0.015;
        for (j = i + 1; j < pts.length; j++) {
          b = pts[j]; dx = a.x - b.x; dy = a.y - b.y; d = dx * dx + dy * dy;
          if (d < R2) { k = d < R2 * .16 ? 2 : d < R2 * .49 ? 1 : 0; P[k].moveTo(a.x, a.y); P[k].lineTo(b.x, b.y); }
        }
        dx = a.x - mouse.x; dy = a.y - mouse.y; d = dx * dx + dy * dy;
        if (d < M2) {
          cx.strokeStyle = 'rgba(234,86,64,' + ((1 - d / M2) * .7).toFixed(2) + ')';
          cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(mouse.x, mouse.y); cx.stroke();
        }
        /* Замість квіточок малюємо 3D-грановані зірки та ромбики конфеті */
        if (i % 6 === 0) {
          cx.save();
          cx.translate(a.x, a.y);
          cx.rotate(a.ang);
          cx.fillStyle = i % 12 === 0 ? 'rgba(245,184,46,.65)' : 'rgba(234,86,64,.55)';
          cx.beginPath();
          cx.moveTo(0, -6); cx.lineTo(4.5, 0); cx.lineTo(0, 6); cx.lineTo(-4.5, 0);
          cx.closePath();
          cx.fill();
          cx.restore();
        } else {
          dp.moveTo(a.x + 2.2, a.y); dp.arc(a.x, a.y, 2.2, 0, 6.283);
        }
      }
      for (k = 0; k < 3; k++) { cx.strokeStyle = LV[k]; cx.stroke(P[k]); }
      cx.fillStyle = 'rgba(27,42,71,.25)';
      cx.fill(dp);
    })(0);

    /* Заміна фонових плаваючих квіточок на об'ємні 3D-зірки та конфеті */
    var box = $('.bubbles');
    if (box) {
      box.innerHTML = '';
      for (var q = 0; q < 10; q++) {
        var bb = el('i', 'floating-3d-confetti');
        var bsz = rnd(14, 24).toFixed(0);
        bb.innerHTML = pick(PARTICLE_SVGS);
        bb.style.cssText = 'left:' + (6 + q * 9.5 + rnd(-2, 2)) + '%;width:' + bsz + 'px;height:' + bsz + 'px;animation-duration:' + rnd(16, 28) + 's;animation-delay:-' + rnd(0, 20) + 's';
        box.appendChild(bb);
      }
    }
  }

  /* ======================================================================
     11. НОВЕ: рядок у hero, конфеті після заявки, «Зберегти», «Поділитися»,
         маска телефону, сніг, модалки, online/offline, вкладка, lazy
     ====================================================================== */
  var st = el('style');
  st.textContent = [
    '.hero-rotator{margin:-6px 0 18px;font-size:14px;font-weight:700;color:var(--gray-muted)}',
    '.hero-rotator b{display:inline-block;color:var(--primary);animation:fxUp .5s cubic-bezier(.22,1,.36,1)}',
    '.snow{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}',
    '.snow[hidden]{display:none}',
    '.snow i{position:absolute;top:-30px;font-style:normal;color:#9fb8e0;animation:snowFall linear infinite}',
    '@keyframes snowFall{to{transform:translate3d(40px,110vh,0) rotate(360deg)}}',
    'html.calm .snow{display:none}'
  ].join('\n');
  doc.head.appendChild(st);

  var heroSub = $('.hero-sub');
  if (heroSub) {
    var WORDS = ['зібрати теплі речі', 'підтримати словом', 'приготувати їжу', 'прибрати парк', 'навчити дитину', 'допомогти онлайн', 'привезти продукти'];
    var rot = el('p', 'hero-rotator', 'Сьогодні можна: <b>' + WORDS[0] + '</b>');
    heroSub.parentNode.insertBefore(rot, heroSub.nextSibling);
    if (!reduce) {
      var rb = $('b', rot), ri = 0;
      setInterval(function () {
        if (calm || doc.hidden) return;
        ri = (ri + 1) % WORDS.length;
        rb.textContent = WORDS[ri];
        rb.style.animation = 'none'; void rb.offsetWidth; rb.style.animation = '';
      }, 2600);
    }
  }

  ['apply-success-box', 'org-create-success', 'settings-success-box'].forEach(function (id) {
    var n = doc.getElementById(id);
    if (!n) return;
    var was = n.style.display !== 'none';
    new MutationObserver(function () {
      var vis = n.style.display !== 'none';
      if (vis && !was) confetti(45);
      was = vis;
    }).observe(n, { attributes: true, attributeFilter: ['style'] });
  });

  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#d-save-btn');
    if (!b) return;
    for (var i = 0; i < 8; i++) spark(e.clientX, e.clientY, rnd(-60, 60), rnd(-120, -40), 900);
  });

  var actRow = $('.detail-act-row');
  if (actRow) {
    var sh = el('button', 'btn-outline', '🔗 Поділитися');
    sh.type = 'button';
    sh.onclick = function () {
      var t = $('#d-title'), url = location.href, title = (t && t.textContent.trim()) || doc.title;
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      var done = function () { flash('<span class="av av--green">✓</span><span><b>Посилання скопійовано</b><small>Надішли його друзям 💙</small></span>', 3000); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
    };
    actRow.appendChild(sh);
  }

  function phoneFmt(v) {
    var d = v.replace(/\D/g, '');
    if (d.indexOf('380') === 0) d = d.slice(3); else if (d.charAt(0) === '0') d = d.slice(1);
    d = d.slice(0, 9);
    if (!d) return '';
    var o = '+380 (' + d.slice(0, 2);
    if (d.length > 2) o += ') ' + d.slice(2, 5);
    if (d.length > 5) o += '-' + d.slice(5, 7);
    if (d.length > 7) o += '-' + d.slice(7, 9);
    return o;
  }
  ['form-phone', 'reg-phone', 'org-init-phone', 'set-phone'].forEach(function (id) {
    var inp = doc.getElementById(id);
    if (!inp) return;
    inp.addEventListener('input', function () {
      if (inp.readOnly) return;
      var f = phoneFmt(inp.value);
      if (f !== inp.value) inp.value = f;
    });
  });

  var month = new Date().getMonth();
  if (month === 11 || month === 0) {
    var snow = el('div', 'snow');
    snow.setAttribute('aria-hidden', 'true');
    for (var sn = 0; sn < 22; sn++) {
      var f = el('i');
      f.textContent = '✦';
      f.style.cssText = 'left:' + rnd(0, 100).toFixed(1) + '%;font-size:' + rnd(10, 18).toFixed(0) + 'px;opacity:' + rnd(.35, .8).toFixed(2) +
        ';animation-duration:' + rnd(10, 20).toFixed(1) + 's;animation-delay:-' + rnd(0, 18).toFixed(1) + 's';
      snow.appendChild(f);
    }
    snow.hidden = store('snow') === '0';
    doc.body.appendChild(snow);
    if (footerLinks) {
      var snowLink = el('a', 'footer-pill-link');
      var setSnow = function () {
        snowLink.innerHTML = SVG_ICO.snow + '<span>' + (snow.hidden ? 'Увімкнути іскри' : 'Вимкнути іскри') + '</span>';
      };
      snowLink.onclick = function () { snow.hidden = !snow.hidden; store('snow', snow.hidden ? '0' : '1'); setSnow(); };
      setSnow();
      footerLinks.appendChild(snowLink);
    }
  }

  var CLOSERS = { modalHowItWorks: 'closeHowItWorksModal', modalSponsor: 'closeSponsorModal' };
  function closeModal(m) {
    var fn = CLOSERS[m.id];
    if (fn && typeof window[fn] === 'function') window[fn]();
    else m.classList.remove('active', 'open', 'show');
  }
  function modalOpen(m) { return /(^|\s)(active|open|show)(\s|$)/.test(m.className); }
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.modal-how-backdrop').forEach(function (m) { if (modalOpen(m)) closeModal(m); });
  });
  doc.addEventListener('mousedown', function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains('modal-how-backdrop') && modalOpen(t)) closeModal(t);
  });

  addEventListener('offline', function () { flash('<span class="av av--navy">📡</span><span><b>Немає інтернету</b><small>Деякі дані можуть не завантажитись</small></span>', 5000); });
  addEventListener('online', function () { flash('<span class="av av--green">✓</span><span><b>Зʼєднання відновлено</b><small>Все працює 💙</small></span>', 3000); });

  var baseTitle = doc.title;
  doc.addEventListener('visibilitychange', function () {
    if (doc.hidden) { baseTitle = doc.title; doc.title = '✦ Повертайся — тебе чекають!'; }
    else doc.title = baseTitle;
  });

  function lazyImgs() {
    $$('img:not([loading])').forEach(function (i) { if (!i.closest('header, .hero-box, .brand-logo')) i.loading = 'lazy'; });
  }
  lazyImgs();
  var lz = new MutationObserver(lazyImgs);
  DYNAMIC_IDS.forEach(function (id) { var c = doc.getElementById(id); if (c) lz.observe(c, { childList: true }); });

  /* ======================================================================
     11б. ГОДИННИК, ПІДКАЗКА «ГОРТАЙ», СЕРІЯ ДНІВ, ДОСЯГНЕННЯ
     ====================================================================== */
  var st2 = el('style');
  st2.textContent = [
    '.hero-chip{margin:-10px 0 18px;font-size:12px;font-weight:700;color:var(--gray-muted)}',
    '.scroll-hint{display:none;position:fixed;left:50%;bottom:16px;z-index:3500;transform:translateX(-50%);flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--gray-muted);pointer-events:none;transition:opacity .35s ease}',
    'body:has(#screen-home.active) .scroll-hint{display:flex}',
    '.scroll-hint.hide{opacity:0}',
    '.scroll-hint i{font-style:normal;font-size:20px;color:var(--primary);animation:fxBob 1.6s ease-in-out infinite}',
    '.skip-link{position:fixed;left:12px;top:-60px;z-index:9000;padding:10px 16px;border-radius:10px;background:var(--dark);color:#fff;font-weight:700}',
    '.skip-link:focus{top:12px}',
    '.deed-btn.wiggle{animation:fxWiggle .9s ease}',
    'html.calm .scroll-hint{display:none!important}'
  ].join('\n');
  doc.head.appendChild(st2);

  /* Замінюємо всі старі квіточки у DOM на золоті зірочки */
  $$('.bubbles i, .bg-layer .heart').forEach(function (n) {
    if (/[♥✿❀]/.test(n.textContent)) n.textContent = pick(['✦', '★', '◆']);
  });

  var chipHost = $('.hero-rotator');
  if (chipHost) {
    var chip = el('p', 'hero-chip');
    chipHost.parentNode.insertBefore(chip, chipHost.nextSibling);
    var updChip = function () {
      var now = new Date(), t;
      try { t = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' }).format(now); }
      catch (e) { t = now.toTimeString().slice(0, 5); }
      var s = '📍 Вінниця · ' + t;
      if (now.getMonth() === 11) {
        var d = Math.ceil((new Date(now.getFullYear() + 1, 0, 1) - now) / 864e5);
        s += ' · до Нового року ' + d + ' дн.';
      }
      chip.textContent = s;
    };
    updChip();
    setInterval(updChip, 30000);
  }

  var hint = el('div', 'scroll-hint', '<span>Гортай</span><i>↓</i>');
  hint.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(hint);
  addEventListener('scroll', function () { hint.classList.toggle('hide', scrollY > 80); }, { passive: true });

  var todayStr = new Date().toDateString(), lastVisit = store('lastVisit'), streak = parseInt(store('streak') || '0', 10) || 0;
  if (lastVisit !== todayStr) {
    streak = (lastVisit === new Date(Date.now() - 864e5).toDateString()) ? streak + 1 : 1;
    store('streak', String(streak));
    store('lastVisit', todayStr);
    if (streak > 1) setTimeout(function () {
      if (!calm) flash('<span class="av">🔥</span><span><b>' + streak + ' дн. поспіль!</b><small>Не перериваймо серію</small></span>', 5000);
    }, 6600);
  }

  if (typeof window.navigateTo === 'function') {
    var origNav = window.navigateTo, seen = {}, seenN = 0, gotExplorer = store('ach_explorer') === '1';
    window.navigateTo = function (id) {
      var r = origNav.apply(this, arguments);
      if (!gotExplorer && id && !seen[id]) {
        seen[id] = 1; seenN++;
        if (seenN >= 5) {
          gotExplorer = true;
          store('ach_explorer', '1');
          setTimeout(function () {
            flash('<span class="av av--navy">🏅</span><span><b>Досягнення: Дослідник!</b><small>Ти відвідав 5 розділів</small></span>', 5000);
            confetti(45);
          }, 600);
        }
      }
      return r;
    };
  }

  var skip = el('a', 'skip-link', 'Перейти до вмісту');
  skip.href = '#';
  skip.onclick = function (e) {
    e.preventDefault();
    var v = $('.screen-view.active');
    if (v) { v.setAttribute('tabindex', '-1'); v.focus({ preventScroll: true }); v.scrollIntoView(); }
  };
  doc.body.insertBefore(skip, doc.body.firstChild);

  if (!reduce) setInterval(function () {
    if (calm || !deedCard.hidden) return;
    deedBtn.classList.add('wiggle');
    setTimeout(function () { deedBtn.classList.remove('wiggle'); }, 950);
  }, 18000);

  /* ======================================================================
     12. ВІТАЛЬНА АНІМАЦІЯ + ДИНАМІЧНИЙ ФОН-ПЕЙЗАЖ
     ====================================================================== */
  var st3 = el('style');
  st3.textContent = [
    '.welcome{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;padding:20px;overflow:hidden;font-family:var(--font-body);',
    'background:radial-gradient(circle at 18% 22%,rgba(234,86,64,.20),transparent 42%),radial-gradient(circle at 82% 78%,rgba(90,130,200,.24),transparent 46%),#f8f4ee;',
    'transition:opacity .65s cubic-bezier(.22,1,.36,1),transform .65s cubic-bezier(.22,1,.36,1)}',
    '.welcome.out{opacity:0;transform:translateY(-6vh) scale(1.04);pointer-events:none}',
    '.welcome__card{position:relative;z-index:1;text-align:center;max-width:520px}',
    '.wm{width:170px;height:180px;animation:fxFloat 3.4s ease-in-out infinite}',
    '.wm-eye{transform-box:fill-box;transform-origin:center;animation:wmBlink 3.6s infinite}',
    '.wm-hand{transform-origin:118px 134px;animation:wmWave 1s ease-in-out infinite}',
    '@keyframes wmWave{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(20deg)}}',
    '@keyframes wmBlink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}',
    '.welcome__brand{margin:6px 0 2px;font-size:46px;font-weight:800;letter-spacing:-.01em;color:var(--dark)}',
    '.welcome__brand span{display:inline-block;opacity:0;transform:translateY(24px) scale(.6);animation:letterIn .55s cubic-bezier(.22,1,.36,1) forwards;animation-delay:calc(var(--i)*70ms + 250ms)}',
    '.welcome__brand .m{color:var(--primary)}',
    '@keyframes letterIn{to{opacity:1;transform:none}}',
    '.welcome__hi{margin:0;font-size:22px;font-weight:800;animation:fxUp .6s ease .9s backwards}',
    '.welcome__sub{margin:6px 0 18px;font-size:14px;color:var(--gray-muted);animation:fxUp .6s ease 1.05s backwards}',
    '.welcome__story{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-bottom:22px}',
    '.welcome__story span{padding:8px 14px;border-radius:999px;background:#fff;box-shadow:var(--shadow-sm);font-size:13px;font-weight:700;opacity:0;animation:fxUp .5s cubic-bezier(.22,1,.36,1) forwards}',
    '.welcome__story span:nth-child(1){animation-delay:1.3s}.welcome__story span:nth-child(2){animation-delay:1.9s}.welcome__story span:nth-child(3){animation-delay:2.5s}',
    '.welcome__bar{height:6px;width:220px;margin:0 auto 14px;border-radius:6px;background:rgba(27,42,71,.1);overflow:hidden}',
    '.welcome__bar i{display:block;height:100%;width:100%;border-radius:6px;background:var(--coral-grad);transform-origin:left;transform:scaleX(0);animation:welBar 3.8s linear forwards}',
    '@keyframes welBar{to{transform:scaleX(1)}}',
    '.welcome__skip{padding:11px 22px;border:0;border-radius:10px;background:var(--dark);color:#fff;font-weight:700;font-size:14px;transition:background .25s ease,transform .25s ease}',
    '.welcome__skip:hover{background:var(--primary);transform:translateY(-1px)}',
    '.brand-logo.logo-pop .brand-icon-box img{animation:fxWiggle .9s ease}',
    '@media (max-width:760px){.wm{width:130px;height:140px}.welcome__brand{font-size:36px}}',
    '.landscape{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;--h1:#cfe3c4;--h2:#b9d6b0;--h3:#a3c79c;--orb:#f7c948;--cloud:rgba(255,255,255,.75);--sky:linear-gradient(180deg,rgba(120,170,230,.12),transparent 55%)}',
    '.landscape.t-dawn{--h1:#f6cdb8;--h2:#efb7a3;--h3:#e0a090;--orb:#ffb36b;--cloud:rgba(255,230,215,.8);--sky:linear-gradient(180deg,rgba(255,170,120,.20),transparent 60%)}',
    '.landscape.t-sunset{--h1:#f4b8a0;--h2:#e69a8a;--h3:#c97d7a;--orb:#ff8c60;--cloud:rgba(255,215,200,.75);--sky:linear-gradient(180deg,rgba(255,120,100,.20),rgba(255,180,120,.08) 60%,transparent)}',
    '.landscape.t-night{--h1:#8fa3c8;--h2:#6c82ae;--h3:#4d6490;--orb:#f3f0d8;--cloud:rgba(200,215,240,.22);--sky:linear-gradient(180deg,rgba(27,42,71,.30),rgba(27,42,71,.06) 70%,transparent)}',
    '.ls-sky{position:absolute;inset:0;background:var(--sky);transition:background 2s}',
    '.ls-stars{position:absolute;inset:0 0 40% 0;opacity:0;transition:opacity 2s}',
    '.t-night .ls-stars{opacity:1}',
    '.ls-stars i{position:absolute;width:3px;height:3px;border-radius:50%;background:#fff;animation:twinkle 3.2s ease-in-out infinite}',
    '.ls-orb{position:absolute;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;background:var(--orb);box-shadow:0 0 60px 22px rgba(255,200,100,.35);transition:left 2.5s ease,top 2.5s ease,background 2s}',
    '.ls-orb.moon{box-shadow:0 0 44px 12px rgba(200,215,255,.30)}',
    '.ls-cloud{position:absolute;left:-240px;width:170px;height:52px;border-radius:60px;background:var(--cloud);animation:cloudMove 140s linear infinite}',
    '.ls-cloud::before,.ls-cloud::after{content:"";position:absolute;background:inherit;border-radius:50%}',
    '.ls-cloud::before{width:70px;height:70px;left:26px;top:-32px}',
    '.ls-cloud::after{width:52px;height:52px;left:92px;top:-22px}',
    '.ls-cloud.c1{top:12vh}.ls-cloud.c2{top:26vh;animation-duration:190s;animation-delay:-70s;transform-origin:left;scale:.75}.ls-cloud.c3{top:38vh;animation-duration:240s;animation-delay:-150s;scale:.55}',
    '@keyframes cloudMove{to{transform:translateX(calc(100vw + 480px))}}',
    '.ls-hills{position:absolute;left:0;right:0;bottom:0;width:100%;height:34vh}',
    '.ls-hills path{transition:fill 2s}',
    '.ls-hills .h1 path{fill:var(--h1)}.ls-hills .h2 path{fill:var(--h2)}.ls-hills .h3 path{fill:var(--h3)}',
    '.ls-hills g{animation:hillSway 40s ease-in-out infinite alternate}',
    '.ls-hills .h2{animation-duration:55s;animation-direction:alternate-reverse}.ls-hills .h3{animation-duration:34s}',
    '@keyframes hillSway{from{transform:translateX(-30px)}to{transform:translateX(30px)}}',
    '@media (max-width:760px){.ls-hills{height:24vh}}',
    'html.calm .welcome{display:none!important}'
  ].join('\n');
  doc.head.appendChild(st3);

  var ls = el('div', 'landscape t-day');
  ls.setAttribute('aria-hidden', 'true');
  var starsHtml = '';
  for (var si = 0; si < 18; si++) starsHtml += '<i style="left:' + rnd(2, 98).toFixed(1) + '%;top:' + rnd(2, 90).toFixed(1) + '%;animation-delay:-' + rnd(0, 3).toFixed(1) + 's"></i>';
  ls.innerHTML = '<div class="ls-sky"></div><div class="ls-stars">' + starsHtml + '</div><div class="ls-orb"></div>' +
    '<i class="ls-cloud c1"></i><i class="ls-cloud c2"></i><i class="ls-cloud c3"></i>' +
    '<svg class="ls-hills" viewBox="0 0 1440 320" preserveAspectRatio="none">' +
    '<g class="h1"><path d="M0 200C200 120 380 150 560 190S960 250 1160 170S1380 120 1440 150V320H0Z"/></g>' +
    '<g class="h2"><path d="M0 240C160 190 360 200 540 230S900 280 1100 220S1360 190 1440 210V320H0Z"/></g>' +
    '<g class="h3"><path d="M0 285C220 250 420 262 640 280S1040 306 1240 272S1400 262 1440 272V320H0Z"/></g></svg>';
  doc.body.insertBefore(ls, doc.body.firstChild);
  var orb = $('.ls-orb', ls);
  var lsManual = null;
  function lsUpdate() {
    var d = new Date(), h = lsManual !== null ? lsManual : d.getHours() + d.getMinutes() / 60;
    var day = h >= 6 && h < 20;
    var cls = (h >= 5 && h < 8) ? 't-dawn' : (h >= 8 && h < 17) ? 't-day' : (h >= 17 && h < 20) ? 't-sunset' : 't-night';
    var p = day ? (h - 6) / 14 : ((h >= 20 ? h - 20 : h + 4) / 10);
    ls.className = 'landscape ' + cls;
    orb.className = 'ls-orb' + (day ? '' : ' moon');
    orb.style.left = (8 + p * 84).toFixed(1) + 'vw';
    orb.style.top = (66 - Math.sin(Math.PI * p) * 50).toFixed(1) + 'vh';
  }
  lsUpdate();
  setInterval(lsUpdate, 60000);
  if (footerLinks) {
    var LS_MODES = [null, 5.8, 12, 18.5, 23], LS_NAMES = ['авто', 'світанок', 'день', 'захід', 'ніч'], lsi = 0;
    var lsLink = el('a', 'footer-pill-link', SVG_ICO.dayNight + '<span>Час доби: авто</span>');
    lsLink.onclick = function () {
      lsi = (lsi + 1) % LS_MODES.length;
      lsManual = LS_MODES[lsi];
      $('span', lsLink).textContent = 'Час доби: ' + LS_NAMES[lsi];
      lsUpdate();
    };
    footerLinks.appendChild(lsLink);
  }

  var MASCOT = '<svg viewBox="0 0 160 170" class="wm" aria-hidden="true">' +
    '<ellipse cx="80" cy="162" rx="44" ry="6" fill="rgba(27,42,71,.12)"/>' +
    '<path d="M36 158c3-26 20-36 44-36s41 10 44 36z" fill="#ea5640" stroke="#1b2a47" stroke-width="4" stroke-linejoin="round"/>' +
    '<text x="80" y="150" text-anchor="middle" font-size="16" fill="#fff">★</text>' +
    '<circle cx="80" cy="80" r="44" fill="#ffd9b8" stroke="#1b2a47" stroke-width="4"/>' +
    '<path d="M36 76c0-30 20-44 44-44s44 14 44 44c-8-12-22-18-44-18S44 64 36 76z" fill="#1b2a47"/>' +
    '<circle class="wm-eye" cx="64" cy="84" r="4.5" fill="#1b2a47"/><circle class="wm-eye" cx="96" cy="84" r="4.5" fill="#1b2a47"/>' +
    '<circle cx="54" cy="96" r="6" fill="#ff9d8a" opacity=".6"/><circle cx="106" cy="96" r="6" fill="#ff9d8a" opacity=".6"/>' +
    '<path d="M66 102q14 14 28 0" fill="none" stroke="#1b2a47" stroke-width="4" stroke-linecap="round"/>' +
    '<g class="wm-hand"><path d="M118 134C132 126 136 110 134 96" fill="none" stroke="#ea5640" stroke-width="13" stroke-linecap="round"/>' +
    '<circle cx="134" cy="88" r="13" fill="#ffd9b8" stroke="#1b2a47" stroke-width="4"/></g></svg>';

  function showWelcome() {
    if (reduce || calm || $('.welcome')) return;
    var hr = new Date().getHours();
    var g = hr < 5 ? 'Доброї ночі' : hr < 12 ? 'Доброго ранку' : hr < 18 ? 'Доброго дня' : 'Доброго вечора';
    var letters = 'VOLOMAP'.split('').map(function (c, i) {
      return '<span class="' + (i > 3 ? 'm' : '') + '" style="--i:' + i + '">' + c + '</span>';
    }).join('');
    var w = el('div', 'welcome',
      '<div class="welcome__card">' + MASCOT +
      '<div class="welcome__brand" aria-label="VOLOMAP">' + letters + '</div>' +
      '<h2 class="welcome__hi">' + g + '! Ми раді тебе бачити</h2>' +
      '<p class="welcome__sub">Волонтерська платформа допомоги постраждалим від війни</p>' +
      '<div class="welcome__story"><span>🔍 Знайди ініціативу</span><span>📝 Подай заявку</span><span>🎁 Отримуй бонуси</span></div>' +
      '<div class="welcome__bar"><i></i></div>' +
      '<button type="button" class="welcome__skip">Почати →</button></div>');
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-label', 'Вітання');
    doc.body.appendChild(w);
    html.style.overflow = 'hidden';
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      w.classList.add('out');
      html.style.overflow = '';
      setTimeout(function () {
        w.remove();
        var lg = $('.brand-logo');
        if (lg) { lg.classList.add('logo-pop'); setTimeout(function () { lg.classList.remove('logo-pop'); }, 1000); }
        confetti(24);
      }, 650);
    }
    $('.welcome__skip', w).onclick = close;
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    doc.addEventListener('keydown', function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter') { close(); doc.removeEventListener('keydown', onKey); } });
    setTimeout(close, 4000);
  }

  var seenWelcome = false;
  try { seenWelcome = sessionStorage.getItem('welcome') === '1'; sessionStorage.setItem('welcome', '1'); } catch (e) {}
  if (!seenWelcome) showWelcome();
  if (footerLinks) {
    var wLink = el('a', 'footer-pill-link', SVG_ICO.welcome + '<span>Привітання</span>');
    wLink.onclick = showWelcome;
    footerLinks.appendChild(wLink);
  }

  /* ======================================================================
     13. РАКЕТА В ФУТЕРІ, СТОРІНКА ІНІЦІАТИВИ (ДЕДЛАЙН, КАЛЕНДАР, ЛАЙТБОКС)
     ====================================================================== */
  var st4 = el('style');
  st4.textContent = [
    '.rocket-fly,.float-emoji{position:fixed;z-index:6000;font-style:normal;pointer-events:none;line-height:1;will-change:transform,opacity}',
    '.rocket-fly{font-size:30px}',
    '.hb-ico{display:inline-flex;align-items:center;font-style:normal;transition:transform .35s cubic-bezier(.22,1,.36,1)}',
    '.heart-btn:hover .hb-ico{transform:translate(2px,-3px) rotate(-8deg) scale(1.2)}',
    '.deadline-chip{display:inline-flex;align-items:center;gap:6px;margin:0 0 12px;padding:6px 12px;border-radius:999px;background:var(--pink);color:var(--primary);font-size:12px;font-weight:800}',
    '.deadline-chip[hidden]{display:none}',
    '.deadline-chip.warn{background:#ffecbe;color:#965f00}',
    '.deadline-chip.done{background:var(--gray-light);color:var(--gray-muted)}',
    '#d-image{cursor:zoom-in}',
    '.lightbox{position:fixed;inset:0;z-index:8000;display:grid;place-items:center;padding:20px;background:rgba(10,18,32,.84);cursor:zoom-out;animation:screenIn .25s ease-out}',
    '.lightbox img{max-width:92vw;max-height:88vh;border-radius:16px;box-shadow:var(--shadow-lg);animation:fxZoom .3s cubic-bezier(.22,1,.36,1)}',
    '.apply-bar{position:fixed;left:50%;bottom:20px;z-index:3600;display:flex;align-items:center;gap:14px;padding:10px 12px 10px 20px;border-radius:16px;background:#fff;box-shadow:var(--shadow-lg);transform:translate3d(-50%,140px,0);transition:transform .4s cubic-bezier(.22,1,.36,1)}',
    '.apply-bar.show{transform:translate3d(-50%,0,0)}',
    '.apply-bar b{max-width:38vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}',
    'html.calm .apply-bar{transition:none}'
  ].join('\n');
  doc.head.appendChild(st4);

  function launchRocket(x, y) {
    if (calm || reduce) return;
    var r = el('i', 'rocket-fly', '🚀');
    r.style.left = x + 'px';
    r.style.top = y + 'px';
    doc.body.appendChild(r);
    /* Політ по діагоналі вправо-вгору ("навхрест") */
    r.animate([
      { transform: 'translate3d(-50%,-50%,0) rotate(0deg) scale(1)', opacity: 1 },
      { transform: 'translate3d(calc(-50% + 45vw),calc(-50% - 65vh),0) rotate(12deg) scale(1.65)', opacity: 0 }
    ], { duration: 1350, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = function () { r.remove(); };
    for (var k = 0; k < 8; k++) setTimeout(function () { spark(x + rnd(-10, 40), y - rnd(20, 260), rnd(-15, 25), 35, 700); }, k * 105);
  }

  var dDate = doc.getElementById('d-side-date'), dTitle = doc.getElementById('d-title');
  function parseUaDate(str) {
    var m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(str || '');
    return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
  }
  if (dDate && dTitle) {
    var dChip = el('div', 'deadline-chip');
    dChip.hidden = true;
    dTitle.parentNode.insertBefore(dChip, dTitle);
    var updDeadline = function () {
      var d = parseUaDate(dDate.textContent);
      if (!d) { dChip.hidden = true; return; }
      var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var days = Math.round((d - today) / 864e5);
      dChip.className = 'deadline-chip';
      if (days < 0) { dChip.classList.add('done'); dChip.textContent = '⌛ Дедлайн минув'; }
      else if (days === 0) { dChip.classList.add('warn'); dChip.textContent = '🔥 Останній день — встигни сьогодні!'; }
      else if (days <= 3) { dChip.classList.add('warn'); dChip.textContent = '⏳ Залишилось ' + days + ' дн.'; }
      else dChip.textContent = '📅 Залишилось ' + days + ' дн.';
      dChip.hidden = false;
    };
    new MutationObserver(updDeadline).observe(dDate, { childList: true, characterData: true, subtree: true });
    updDeadline();
  }

  if (actRow) {
    var calBtn = el('button', 'btn-outline', '📆 У календар');
    calBtn.type = 'button';
    calBtn.onclick = function () {
      var d = parseUaDate((dDate && dDate.textContent) || ($('#d-date') || {}).textContent);
      if (!d) { flash('<span class="av av--navy">📆</span><span><b>Дату не вказано</b><small>Немає що додавати в календар</small></span>', 3000); return; }
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var ymd = function (x) { return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()); };
      var esc = function (t) { return String(t || '').replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n'); };
      var next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      var now = new Date(), stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds()) + 'Z';
      var title = ($('#d-title') || {}).textContent || 'Волонтерська ініціатива';
      var place = ($('#d-side-address') || {}).textContent || '';
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VOLOMAP//UK', 'BEGIN:VEVENT', 'UID:' + now.getTime() + '@volomap',
        'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + ymd(d), 'DTEND;VALUE=DATE:' + ymd(next),
        'SUMMARY:' + esc(title.trim()), 'LOCATION:' + esc(place.trim()), 'DESCRIPTION:' + esc('Волонтерська ініціатива на VOLOMAP'),
        'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var a = el('a');
      a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      a.download = 'volomap-initiative.ics';
      doc.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      flash('<span class="av av--green">✓</span><span><b>Файл календаря збережено</b><small>Відкрий його, щоб додати подію</small></span>', 3500);
    };
    actRow.appendChild(calBtn);
  }

  var dImg = doc.getElementById('d-image');
  if (dImg) dImg.addEventListener('click', function () {
    if (!dImg.src) return;
    var lb = el('div', 'lightbox', '<img alt="">');
    $('img', lb).src = dImg.src;
    var off = function () { lb.remove(); doc.removeEventListener('keydown', onEsc); };
    var onEsc = function (e) { if (e.key === 'Escape') off(); };
    lb.onclick = off;
    doc.addEventListener('keydown', onEsc);
    doc.body.appendChild(lb);
  });

  var applyBtn = doc.getElementById('btn-apply-detail');
  if (applyBtn && dTitle && 'IntersectionObserver' in window) {
    var bar2 = el('div', 'apply-bar', '<b></b><button type="button" class="btn-coral">Подати заявку →</button>');
    $('button', bar2).onclick = function () { if (typeof goToApplyCurrent === 'function') goToApplyCurrent(); };
    doc.body.appendChild(bar2);
    var btnVisible = true;
    var updBar = function () {
      var on = !btnVisible && !!$('#screen-detail.active');
      if (on) $('b', bar2).textContent = dTitle.textContent.trim();
      bar2.classList.toggle('show', on);
    };
    new IntersectionObserver(function (es) { btnVisible = es[0].isIntersecting; updBar(); }).observe(applyBtn);
    addEventListener('scroll', updBar, { passive: true });
  }

  /* ======================================================================
     14. TRENDY 3D UI: 3D-ІКОНКИ В МЕНЮ, НАПРЯМКАХ ТА БОНУСАХ,
         ДІАГОНАЛЬНИЙ ЗЛІТ 3D-РАКЕТИ БЕЗ КВАДРАТА, ГЛЯНЦЕВА СТРІЧКА,
         СВІТЛОВИЙ БЛІК НА КАРТКАХ ТА ПРЕМІУМ-ФУТЕР
     ====================================================================== */
  var st5 = el('style');
  st5.textContent = [
    /* --- Прогрес-бар читання під хедером --- */
    '.top-scroll-progress{position:absolute;left:0;right:0;bottom:-1px;height:2.5px;background:linear-gradient(90deg,#ea5640,#ff9a62,#f5b82e);transform-origin:left;transform:scaleX(0);pointer-events:none;z-index:100}',

    /* --- Інтерактивний заголовок на головній (Hero H1) --- */
    '.hero-interactive-title{cursor:default;user-select:none}',
    '.hero-word-wrap{display:inline-block;white-space:nowrap}',
    '.hero-char{display:inline-block;transition:transform .38s cubic-bezier(.22,1,.36,1),color .3s ease,text-shadow .3s ease}',
    '.hero-char:hover,.hero-char.is-bounced{transform:translateY(-8px) scale(1.15) rotate(-3deg);color:var(--primary);text-shadow:0 12px 24px rgba(234,86,64,.26)}',

    /* --- Сучасна капсульна менюшка з 3D-значками (без червоної смужки знизу) --- */
    'header{background:rgba(255,252,248,.92)!important;backdrop-filter:blur(20px)!important;-webkit-backdrop-filter:blur(20px)!important;border-bottom:1px solid rgba(18,29,44,.06)!important;box-shadow:0 8px 30px rgba(18,29,44,.04)!important;transition:background .4s ease,box-shadow .4s ease!important}',
    'header.fx-scrolled{background:rgba(255,255,255,.97)!important;box-shadow:0 12px 36px rgba(18,29,44,.08)!important}',
    'header .nav-wrapper{height:80px!important;display:flex!important;align-items:center!important;justify-content:space-between!important}',
    'header #main-nav{position:relative!important;display:inline-flex!important;align-items:center!important;gap:4px!important;padding:6px!important;border-radius:999px!important;background:linear-gradient(180deg,#f5f1eb 0%,#ece6dd 100%)!important;border:1px solid rgba(18,29,44,.07)!important;box-shadow:inset 0 2px 5px rgba(18,29,44,.05)!important}',
    'header #main-nav .nav-magic-pill{position:absolute;top:6px;bottom:6px;left:0;border-radius:999px;background:linear-gradient(135deg,#ffffff 0%,#fff6f4 100%);box-shadow:0 6px 18px rgba(234,86,64,.16),0 2px 6px rgba(18,29,44,.06);border:1px solid rgba(234,86,64,.20);will-change:transform,width;transition:transform .46s cubic-bezier(.22,1,.36,1),width .46s cubic-bezier(.22,1,.36,1);pointer-events:none;z-index:1}',
    'header #main-nav a{position:relative!important;z-index:2!important;display:inline-flex!important;align-items:center!important;gap:8px!important;padding:8px 16px!important;border-radius:999px!important;font-size:13.5px!important;font-weight:700!important;color:#334155!important;opacity:1!important;filter:none!important;border:none!important;box-shadow:none!important;background:transparent!important;text-decoration:none!important;cursor:pointer!important;transition:color .3s ease,transform .35s cubic-bezier(.22,1,.36,1)!important}',
    'header #main-nav a::before,header #main-nav a::after{display:none!important;content:none!important}',
    'header #main-nav a:hover{color:#121d2c!important;transform:translateY(-1px)}',
    'header #main-nav a.active{color:var(--primary)!important;font-weight:800!important;border-bottom:none!important}',
    'header #main-nav a .nav-3d-ico{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 3px 8px rgba(18,29,44,.14);transition:transform .4s cubic-bezier(.22,1,.36,1)}',
    'header #main-nav a .nav-3d-ico svg{width:14px;height:14px}',
    'header #main-nav a:hover .nav-3d-ico,header #main-nav a.active .nav-3d-ico{transform:scale(1.16) rotate(-6deg) translateY(-1px)}',
    'header .btn-header-vol{border-radius:999px!important;padding:11px 24px!important;font-size:13.5px!important;font-weight:800!important;background:linear-gradient(135deg,#ff6b52 0%,#ea5640 100%)!important;box-shadow:0 10px 22px rgba(234,86,64,.28)!important;transition:transform .35s cubic-bezier(.22,1,.36,1),box-shadow .35s ease!important}',
    'header .btn-header-vol:hover{transform:translateY(-2px) scale(1.03)!important;box-shadow:0 14px 28px rgba(234,86,64,.38)!important}',

    /* --- 3D-капсули для "Напрямки допомоги" та "Як отримати бонуси?" --- */
    '.cat-tile,.step,.card-v,.discount-card,.level-card,.invite-card,.bonus-invite-box{position:relative;overflow:hidden}',
    '.fx-tilt::before{content:"";position:absolute;inset:0;background:radial-gradient(260px circle at var(--mx,50%) var(--my,50%),rgba(234,86,64,.12),transparent 70%);pointer-events:none;z-index:1}',
    '.cat-tile{border-radius:24px!important;border:1px solid rgba(18,29,44,.06)!important;transition:transform .45s cubic-bezier(.22,1,.36,1),box-shadow .45s ease,border-color .35s ease!important}',
    '.cat-tile:hover{transform:translateY(-8px) scale(1.02)!important;border-color:rgba(234,86,64,.3)!important;box-shadow:0 22px 42px rgba(18,29,44,.10)!important}',
    '.ico-3d-pill{width:64px;height:64px;border-radius:20px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px;will-change:transform;box-shadow:0 12px 24px rgba(18,29,44,.12),inset 0 2px 4px rgba(255,255,255,.85);transition:transform .45s cubic-bezier(.22,1,.36,1),box-shadow .45s ease;animation:fxFloat3dBadge 4.4s ease-in-out infinite}',
    '.ico-3d-pill svg{width:38px;height:38px;filter:drop-shadow(0 6px 8px rgba(18,29,44,.18));transition:transform .45s cubic-bezier(.22,1,.36,1)}',
    '.cat-tile:hover .ico-3d-pill,.step:hover .ico-3d-pill{transform:scale(1.12) translateY(-4px) rotate(-4deg);box-shadow:0 18px 30px rgba(234,86,64,.22),inset 0 2px 5px rgba(255,255,255,.95)}',
    '.ico-3d--coral{background:linear-gradient(145deg,#ffe4de 0%,#ffb4a6 100%);border:1.5px solid #ffd0c7}',
    '.ico-3d--violet{background:linear-gradient(145deg,#ede9fe 0%,#c4b5fd 100%);border:1.5px solid #ddd6fe}',
    '.ico-3d--amber{background:linear-gradient(145deg,#fef3c7 0%,#fcd34d 100%);border:1.5px solid #fde68a}',
    '.ico-3d--blue{background:linear-gradient(145deg,#dbeafe 0%,#93c5fd 100%);border:1.5px solid #bfdbfe}',
    '.ico-3d--emerald{background:linear-gradient(145deg,#d1fae5 0%,#6ee7b7 100%);border:1.5px solid #a7f3d0}',

    /* --- 3D-медальйони для рівнів волонтера --- */
    '.level-card{border-radius:24px!important;transition:transform .45s cubic-bezier(.22,1,.36,1),box-shadow .45s ease!important}',
    '.level-card::after{content:"";position:absolute;inset:-50%;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.75) 50%,transparent 60%);transform:translateX(-100%);transition:transform .85s cubic-bezier(.22,1,.36,1);pointer-events:none}',
    '.level-card:hover::after{transform:translateX(100%)}',
    '.level-card--now{box-shadow:0 18px 40px rgba(234,86,64,.16)!important;animation:fxActiveCardGlow 3.6s ease-in-out infinite}',
    '.lvl-3d-badge{position:relative;width:82px;height:82px;margin:0 auto 14px;border-radius:26px;display:flex;align-items:center;justify-content:center;will-change:transform;transform-style:preserve-3d;box-shadow:0 14px 28px rgba(18,29,44,.14),inset 0 2px 4px rgba(255,255,255,.8);animation:fxFloat3dBadge 4.2s ease-in-out infinite}',
    '.lvl-3d-badge svg{width:54px;height:54px;filter:drop-shadow(0 8px 10px rgba(18,29,44,.22));transition:transform .45s cubic-bezier(.22,1,.36,1)}',
    '.level-card:hover .lvl-3d-badge svg{transform:scale(1.12) rotate(-5deg) translateY(-3px)}',
    '.lvl-3d--sprout{background:linear-gradient(145deg,#dcfce7 0%,#86efac 100%);border:2px solid #bbf7d0}',
    '.lvl-3d--fire{background:linear-gradient(145deg,#ffedd5 0%,#fdba74 55%,#fb7185 100%);border:2px solid #fed7aa;box-shadow:0 16px 32px rgba(234,86,64,.28),inset 0 2px 5px rgba(255,255,255,.9)}',
    '.lvl-3d--shield{background:linear-gradient(145deg,#e0e7ff 0%,#93c5fd 100%);border:2px solid #c7d2fe}',
    '.lvl-3d--crown{background:linear-gradient(145deg,#fef9c3 0%,#fde047 60%,#f59e0b 100%);border:2px solid #fef08a}',

    /* --- ГЛЯНЦЕВА ПРЕМІУМ-СТРІЧКА (Marquee Ribbon) --- */
    '.marquee-wave,.ticker-wave,.ribbon-marquee{background:linear-gradient(90deg,#ea5640 0%,#ff7354 50%,#ea5640 100%)!important;box-shadow:0 14px 32px rgba(234,86,64,.26),inset 0 2px 0 rgba(255,255,255,.32),inset 0 -2px 0 rgba(18,29,44,.14)!important;border-top:1px solid rgba(255,255,255,.35)!important;border-bottom:1px solid rgba(255,255,255,.2)!important}',
    '.ribbon-star-sep{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin:0 10px;vertical-align:middle;filter:drop-shadow(0 2px 6px rgba(255,240,150,.6));animation:fxSpinSlow 9s linear infinite}',

    /* --- 3D-календар та інтерактивні дати --- */
    '.tilt-3d-wrap{perspective:900px;transform-style:preserve-3d;display:inline-flex;align-items:center;justify-content:center;position:relative}',
    '.float-3d-asset,.cal-photo-3d{width:168px!important;height:168px!important;border-radius:22px;object-fit:cover;opacity:1!important;mix-blend-mode:multiply;will-change:transform;transform-style:preserve-3d;transition:transform .4s cubic-bezier(.22,1,.36,1),filter .4s ease;animation:fx3dCal 5.4s ease-in-out infinite;cursor:pointer;box-shadow:0 16px 34px rgba(18,29,44,.12)}',
    '.tilt-3d-wrap:hover .float-3d-asset,.cal-visual-card:hover .cal-photo-3d{animation-play-state:paused;filter:drop-shadow(0 22px 32px rgba(234,86,64,.26))}',
    '.cal-quick-pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}',
    '.cal-pill-btn{border:1.5px solid var(--gray-border);background:#fff;color:var(--dark);font-family:inherit;font-size:12px;font-weight:800;padding:6px 14px;border-radius:999px;cursor:pointer;transition:all .32s cubic-bezier(.22,1,.36,1)}',
    '.cal-pill-btn:hover{border-color:var(--primary);transform:translateY(-2px)}',
    '.cal-pill-btn.active{background:var(--primary);border-color:var(--primary);color:#fff;box-shadow:0 8px 18px rgba(234,86,64,.26)}',
    '.event-card{transition:transform .45s cubic-bezier(.22,1,.36,1),box-shadow .45s cubic-bezier(.22,1,.36,1),opacity .35s ease,border-color .35s ease!important}',
    '.event-card.is-highlighted{transform:translateY(-8px) scale(1.02)!important;border-color:var(--primary)!important;box-shadow:0 20px 38px rgba(234,86,64,.22)!important}',
    '.event-card.is-dimmed{opacity:.52;transform:scale(.98)}',

    /* --- 3D-РАКЕТА БЕЗ КВАДРАТА + ДІАГОНАЛЬНИЙ ПОЛІТ НАВХРЕСТ --- */
    '.cta-banner--rocket{position:relative;overflow:visible!important}',
    '.rocket-stage{position:relative;perspective:1000px;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;flex-shrink:0;z-index:10;background:transparent!important;border:none!important;box-shadow:none!important}',
    '.rocket-stage::before{content:"";position:absolute;width:210px;height:210px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.35) 0%,rgba(255,214,102,.18) 45%,transparent 72%);animation:fxRocketAura 3.2s ease-in-out infinite;pointer-events:none}',
    '.rocket-orbit-ring{position:absolute;width:236px;height:236px;border-radius:50%;border:1.5px dashed rgba(255,255,255,.32);animation:fxSpinSlow 20s linear infinite;pointer-events:none}',
    '.rocket-star-p{position:absolute;color:#fef08a;font-size:14px;pointer-events:none;animation:fxTwinkleStar 2.2s ease-in-out infinite alternate}',
    '.rocket-exhaust{position:absolute;bottom:-14px;width:58px;height:74px;border-radius:50%;background:radial-gradient(circle at top,#ffffff 0%,#fde047 38%,#fb923c 68%,rgba(234,86,64,0) 80%);filter:blur(6px);opacity:.95;transition:transform .45s cubic-bezier(.22,1,.36,1),opacity .45s ease;animation:fxExhaust .28s ease-in-out infinite alternate;pointer-events:none}',
    '.cta-rocket-img{position:relative;z-index:3;width:216px!important;height:216px!important;margin:-28px 0!important;border:none!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;object-fit:contain!important;opacity:1!important;mix-blend-mode:lighten;filter:drop-shadow(0 20px 26px rgba(18,29,44,.28));will-change:transform,opacity;transform-style:preserve-3d;animation:fxRocketFlyIdle 3.8s ease-in-out infinite;transition:transform .42s cubic-bezier(.22,1,.36,1),filter .42s ease}',
    '.rocket-stage:hover .cta-rocket-img{filter:drop-shadow(0 26px 34px rgba(18,29,44,.38))}',
    /* Ракета летить навхрест: розгін знизу-зліва -> стрімкий діагональний проліт у правий верхній кут -> вихід з іншого боку */
    '.rocket-stage.is-launching .cta-rocket-img{animation:fxRocketCrossFlight 1.95s cubic-bezier(.32,.02,.2,1) forwards!important}',
    '.rocket-stage.is-launching .rocket-exhaust{animation:fxExhaustCross 1.95s ease-out forwards!important}',
    '.rocket-hint{position:absolute;bottom:-26px;z-index:4;display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:800;letter-spacing:.02em;color:#fff;background:rgba(18,29,44,.65);border:1px solid rgba(255,255,255,.18);padding:5px 14px;border-radius:999px;backdrop-filter:blur(8px);pointer-events:none;animation:fxPulseHint 2.2s ease-in-out infinite}',

    /* --- ПРЕМІУМ-ФУТЕР: БАГАТОШАРОВА ХВИЛЯ + СТИЛЬНІ ШРИФТИ ТА БЕЗ СМАЙЛИКІВ --- */
    'footer{position:relative!important;margin-top:84px!important;padding:54px 0 42px!important;background:linear-gradient(180deg,#16233b 0%,#0f1829 100%)!important;color:#e2e8f0!important;border-top:none!important;overflow:visible!important}',
    'footer::before,footer::after{display:none!important}',
    '.footer-luxury-wave{position:absolute;left:0;right:0;top:-68px;height:70px;width:100%;overflow:hidden;line-height:0;pointer-events:none;z-index:2}',
    '.footer-luxury-wave svg{position:relative;display:block;width:calc(100% + 1.3px);height:70px}',
    '.footer-inner{position:relative;z-index:3;display:flex;flex-direction:column;gap:26px!important}',
    'footer .brand-logo{background:rgba(255,255,255,.97)!important;padding:8px 18px!important;border-radius:16px!important;box-shadow:0 10px 26px rgba(0,0,0,.22)!important;align-self:flex-start}',
    'footer .footer-links{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:10px 14px!important;font-family:var(--font-body)!important;font-size:13.5px!important;font-weight:600!important;letter-spacing:.01em!important}',
    'footer .footer-links a{display:inline-flex!important;align-items:center!important;gap:7px!important;color:#cbd5e1!important;text-decoration:none!important;padding:7px 14px!important;border-radius:999px!important;background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.08)!important;transition:all .3s cubic-bezier(.22,1,.36,1)!important;cursor:pointer!important}',
    'footer .footer-links a:hover{color:#ffffff!important;background:rgba(234,86,64,.18)!important;border-color:rgba(234,86,64,.45)!important;transform:translateY(-2px)!important;box-shadow:0 6px 16px rgba(234,86,64,.20)!important}',
    'footer .f-svg{width:15px;height:15px;flex-shrink:0;opacity:.9;transition:transform .3s ease}',
    'footer .footer-links a:hover .f-svg{transform:scale(1.15);opacity:1}',
    'footer .heart-btn{display:inline-flex!important;align-items:center!important;gap:8px!important;align-self:flex-start!important;padding:9px 18px!important;border-radius:999px!important;background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.14)!important;color:#fff!important;font-weight:800!important;font-size:14px!important;letter-spacing:.02em!important;backdrop-filter:blur(8px)!important;transition:all .3s cubic-bezier(.22,1,.36,1)!important}',
    'footer .heart-btn:hover{background:rgba(234,86,64,.25)!important;border-color:rgba(234,86,64,.6)!important;transform:translateY(-2px)!important}',
    'footer .f-svg--rocket{color:#ff8c60}',
    'footer .footer-inner > p{margin:0!important;padding-top:18px!important;border-top:1px solid rgba(255,255,255,.08)!important;display:flex!important;align-items:center!important;justify-content:flex-end!important;gap:8px!important;font-size:13px!important;font-weight:500!important;letter-spacing:.03em!important;color:#94a3b8!important}',
    'footer .footer-hearts{display:inline-flex;align-items:center}',
    'footer .f-svg--heart{width:15px;height:15px}',

    /* --- 3D-частинки конфеті в .bubbles --- */
    '.floating-3d-confetti{position:absolute;bottom:-40px;font-style:normal;pointer-events:none;filter:drop-shadow(0 6px 12px rgba(18,29,44,.15));animation:confettiFloatUp linear infinite}',
    '@keyframes confettiFloatUp{0%{transform:translate3d(0,0,0) rotate3d(1,1,0,0deg);opacity:0}15%{opacity:.95}85%{opacity:.95}100%{transform:translate3d(35px,-105vh,0) rotate3d(1,1,1,360deg);opacity:0}}',

    '@keyframes fx3dCal{0%,100%{transform:translate3d(0,0,0) rotateZ(0deg)}50%{transform:translate3d(0,-10px,0) rotateZ(1.4deg)}}',
    '@keyframes fxFloat3dBadge{0%,100%{transform:translate3d(0,0,0) rotateZ(0deg)}50%{transform:translate3d(0,-7px,0) rotateZ(1.5deg)}}',
    '@keyframes fxActiveCardGlow{0%,100%{box-shadow:0 16px 36px rgba(234,86,64,.14)}50%{box-shadow:0 22px 46px rgba(234,86,64,.26)}}',
    '@keyframes fxRocketFlyIdle{0%,100%{transform:translate3d(0,0,0) rotate(-2deg)}50%{transform:translate3d(0,-14px,0) rotate(2deg)}}',
    /* Політ ракети навхрест: відтяжка вниз-ліворуч -> простріл по діагоналі вправо-вгору -> вихід знизу-зліва */
    '@keyframes fxRocketCrossFlight{0%{transform:translate3d(0,0,0) rotate(0deg) scale(1);opacity:1}15%{transform:translate3d(-24px,24px,0) rotate(-14deg) scale(.92);opacity:1}52%{transform:translate3d(420px,-420px,0) rotate(24deg) scale(.75);opacity:0}56%{transform:translate3d(-340px,340px,0) rotate(24deg) scale(.7);opacity:0}88%{transform:translate3d(10px,-10px,0) rotate(-3deg) scale(1.04);opacity:1}100%{transform:translate3d(0,0,0) rotate(0deg) scale(1);opacity:1}}',
    '@keyframes fxExhaustCross{0%{transform:scale(1);opacity:.9}15%{transform:scale(2.2,2.8) translate(-18px,18px);opacity:1}52%{transform:translate(380px,-380px) scale(1.6,3.2);opacity:0}56%{opacity:0}100%{transform:scale(1);opacity:.95}}',
    '@keyframes fxRocketAura{0%,100%{transform:scale(.95);opacity:.7}50%{transform:scale(1.18);opacity:1}}',
    '@keyframes fxSpinSlow{to{transform:rotate(360deg)}}',
    '@keyframes fxTwinkleStar{from{transform:scale(.7) rotate(0deg);opacity:.4}to{transform:scale(1.3) rotate(22deg);opacity:1}}',
    '@keyframes fxPulseHint{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}',
    '@keyframes fxExhaust{from{transform:scaleY(.86) scaleX(.95);opacity:.75}to{transform:scaleY(1.25) scaleX(1.1);opacity:1}}',

    '@media (max-width:960px){header #main-nav{display:none!important}header #main-nav.open{display:flex!important;flex-direction:column;border-radius:20px!important}.nav-magic-pill{display:none!important}}',
    'html.calm .float-3d-asset,html.calm .cal-photo-3d,html.calm .cta-rocket-img,html.calm .rocket-stage::before,html.calm .rocket-exhaust,html.calm .rocket-orbit-ring,html.calm .lvl-3d-badge,html.calm .ico-3d-pill,html.calm .floating-3d-confetti{animation:none!important}'
  ].join('\n');
  doc.head.appendChild(st5);

  /* --- Вставка багатошарової хвилі у футер --- */
  var footerEl = $('footer');
  if (footerEl && !$('.footer-luxury-wave', footerEl)) {
    var waveWrap = el('div', 'footer-luxury-wave',
      '<svg viewBox="0 0 1440 90" preserveAspectRatio="none">' +
      '<path d="M0,42 C320,96 680,-12 1080,46 C1260,72 1380,58 1440,42 L1440,90 L0,90 Z" fill="rgba(234,86,64,0.16)"/>' +
      '<path d="M0,56 C380,8 760,92 1140,34 C1290,12 1385,28 1440,48 L1440,90 L0,90 Z" fill="rgba(90,130,200,0.22)"/>' +
      '<path d="M0,48 C360,94 740,4 1120,52 C1280,72 1380,62 1440,46 L1440,90 L0,90 Z" fill="#16233b"/>' +
      '</svg>'
    );
    waveWrap.setAttribute('aria-hidden', 'true');
    footerEl.insertBefore(waveWrap, footerEl.firstChild);
  }

  /* --- Ініціалізація верхнього меню з 3D-значками та магнітним бігунком --- */
  var mainNav = doc.getElementById('main-nav');
  if (mainNav) {
    var NAV_3D_ICONS = {
      'nav-btn-home': {
        bg: 'linear-gradient(135deg,#ff8c60,#ea5640)',
        svg: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 11L12 4l8 7v8a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1v-8z" fill="#fff"/></svg>'
      },
      'nav-btn-map': {
        bg: 'linear-gradient(135deg,#60a5fa,#2563eb)',
        svg: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3a6 6 0 0 0-6 6c0 4.5 6 12 6 12s6-7.5 6-12a6 6 0 0 0-6-6zm0 8.2a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4z" fill="#fff"/></svg>'
      },
      'nav-btn-bonuses': {
        bg: 'linear-gradient(135deg,#fbbf24,#f59e0b)',
        svg: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="10" width="16" height="10" rx="2" fill="#fff"/><path d="M3 7h18v3H3V7zm9 0v13" stroke="#d97706" stroke-width="2"/></svg>'
      },
      'nav-btn-cabinet': {
        bg: 'linear-gradient(135deg,#a78bfa,#7c3aed)',
        svg: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" fill="#fff"/><path d="M5 19c0-3.3 3.1-5 7-5s7 1.7 7 5" fill="#fff"/></svg>'
      },
      'nav-btn-sponsors': {
        bg: 'linear-gradient(135deg,#34d399,#059669)',
        svg: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2l2.6 5.5L20 8.3l-4 4 .9 5.7-4.9-2.7-4.9 2.7.9-5.7-4-4 5.4-.8L12 2z" fill="#fff"/></svg>'
      },
      'nav-btn-about': {
        bg: 'linear-gradient(135deg,#f472b6,#db2777)',
        svg: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#fff"/></svg>'
      }
    };
    var magicPill = el('span', 'nav-magic-pill');
    mainNav.insertBefore(magicPill, mainNav.firstChild);

    var navLinks = $$('a', mainNav);
    navLinks.forEach(function (a) {
      var cfg = NAV_3D_ICONS[a.id];
      if (!$('.nav-3d-ico', a) && cfg) {
        var ico = el('span', 'nav-3d-ico', cfg.svg);
        ico.style.background = cfg.bg;
        a.insertBefore(ico, a.firstChild);
      }
    });

    function moveNavPill(targetLink) {
      if (!targetLink || !mainNav.offsetParent) return;
      var navRect = mainNav.getBoundingClientRect();
      var linkRect = targetLink.getBoundingClientRect();
      if (!linkRect.width) return;
      magicPill.style.width = linkRect.width + 'px';
      magicPill.style.transform = 'translate3d(' + (linkRect.left - navRect.left) + 'px,0,0)';
    }

    function syncActiveNavPill() {
      var activeLink = $('a.active', mainNav) || navLinks[0];
      moveNavPill(activeLink);
    }

    navLinks.forEach(function (link) {
      link.addEventListener('mouseenter', function () { moveNavPill(link); });
      link.addEventListener('click', function () { setTimeout(syncActiveNavPill, 30); });
    });
    mainNav.addEventListener('mouseleave', syncActiveNavPill);
    addEventListener('resize', syncActiveNavPill);
    setTimeout(syncActiveNavPill, 80);

    new MutationObserver(syncActiveNavPill).observe(mainNav, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  /* --- 3D-значки для "Напрямки допомоги" (5 карток) --- */
  var CAT_3D_ICONS = [
    {
      cls: 'ico-3d--coral',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="box3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8c60"/><stop offset="100%" stop-color="#c2410c"/></linearGradient></defs><path d="M8 18l16-8 16 8v16l-16 8-16-8V18z" fill="url(#box3d)"/><path d="M8 18l16 8 16-8" fill="none" stroke="#ffedd5" stroke-width="2.5"/><path d="M24 26v16" stroke="#ffedd5" stroke-width="2.5"/><path d="M16 14l16 8" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/></svg>'
    },
    {
      cls: 'ico-3d--violet',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="hrt3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f472b6"/><stop offset="55%" stop-color="#a855f7"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient></defs><path d="M24 41S8 30.5 8 18.5C8 12.8 12.5 8.5 18 8.5c3.2 0 5.1 1.6 6 3.5.9-1.9 2.8-3.5 6-3.5 5.5 0 10 4.3 10 10C40 30.5 24 41 24 41z" fill="url(#hrt3d)"/><ellipse cx="16.5" cy="15.5" rx="3.5" ry="2" transform="rotate(-25 16.5 15.5)" fill="rgba(255,255,255,.65)"/></svg>'
    },
    {
      cls: 'ico-3d--amber',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="hands3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs><circle cx="17" cy="15" r="5.5" fill="url(#hands3d)"/><circle cx="31" cy="15" r="5.5" fill="url(#hands3d)"/><path d="M8 35c0-6 4.5-10 9-10 2.8 0 5.2 1.2 7 3.2 1.8-2 4.2-3.2 7-3.2 4.5 0 9 4 9 10v3H8v-3z" fill="url(#hands3d)"/><path d="M24 21l2.2 2.2L24 25.4l-2.2-2.2L24 21z" fill="#fff"/></svg>'
    },
    {
      cls: 'ico-3d--blue',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="med3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><rect x="8" y="10" width="32" height="28" rx="8" fill="url(#med3d)"/><rect x="21" y="16" width="6" height="16" rx="2" fill="#fff"/><rect x="16" y="21" width="16" height="6" rx="2" fill="#fff"/></svg>'
    },
    {
      cls: 'ico-3d--emerald',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="edu3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs><path d="M24 10L6 18l18 8 18-8-18-8z" fill="url(#edu3d)"/><path d="M12 22v9c0 3 5.4 6 12 6s12-3 12-6v-9l-12 5.3L12 22z" fill="#065f46"/><path d="M40 19v11" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="31" r="2.5" fill="#fbbf24"/></svg>'
    }
  ];

  $$('.cat-tile').forEach(function (tile, idx) {
    var iconEl = $('.cat-tile__icon', tile) || tile.firstElementChild;
    var cfg = CAT_3D_ICONS[idx % CAT_3D_ICONS.length];
    if (iconEl && cfg) {
      iconEl.className = 'ico-3d-pill ' + cfg.cls;
      iconEl.innerHTML = cfg.svg;
    }
  });

  /* --- 3D-значки для "Як отримати бонуси?" + картка "Запроси друга" --- */
  var BONUS_STEP_3D = [
    {
      cls: 'ico-3d--coral',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="reg3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8c60"/><stop offset="100%" stop-color="#ea5640"/></linearGradient></defs><rect x="10" y="7" width="24" height="32" rx="5" fill="url(#reg3d)"/><path d="M16 16h12M16 22h12M16 28h7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="34" cy="34" r="8" fill="#10b981" stroke="#fff" stroke-width="2"/><path d="M30.5 34l2.3 2.3 4.7-4.7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    {
      cls: 'ico-3d--amber',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="part3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><path d="M24 6l5.2 10.6 11.7 1.7-8.5 8.2 2 11.6L24 32.6l-10.4 5.5 2-11.6-8.5-8.2 11.7-1.7L24 6z" fill="url(#part3d)"/><circle cx="24" cy="23" r="5" fill="#fff" opacity=".8"/></svg>'
    },
    {
      cls: 'ico-3d--blue',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="onl3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs><rect x="9" y="10" width="30" height="21" rx="4" fill="url(#onl3d)"/><rect x="13" y="14" width="22" height="13" rx="2" fill="#dbeafe"/><path d="M6 34h36l-3 4H9l-3-4z" fill="#1e3a8a"/><path d="M24 17l1.8 3.2 3.2 1.8-3.2 1.8L24 27l-1.8-3.2L19 22l3.2-1.8L24 17z" fill="#2563eb"/></svg>'
    }
  ];

  $$('.step').forEach(function (stEl, idx) {
    var iconBox = $('.step__icon', stEl) || stEl.firstElementChild;
    var cfg = BONUS_STEP_3D[idx % BONUS_STEP_3D.length];
    if (iconBox && cfg) {
      iconBox.className = 'ico-3d-pill ' + cfg.cls;
      iconBox.innerHTML = cfg.svg;
    }
  });

  /* Заміна іконки у картці "Запроси друга +50 бонусів" */
  $$('.invite-card, .bonus-invite-box, [class*="invite"]').forEach(function (box) {
    var firstEl = box.firstElementChild;
    if (firstEl && /Запроси друга/.test(box.textContent) && !$('.ico-3d-pill', box)) {
      firstEl.className = 'ico-3d-pill ico-3d--violet';
      firstEl.innerHTML = '<svg viewBox="0 0 48 48"><defs><linearGradient id="inv3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c084fc"/><stop offset="100%" stop-color="#7e22ce"/></linearGradient></defs><circle cx="19" cy="17" r="6" fill="url(#inv3d)"/><circle cx="31" cy="19" r="5" fill="#a855f7"/><path d="M9 36c0-5.5 4.5-9 10-9s10 3.5 10 9v2H9v-2z" fill="url(#inv3d)"/><path d="M27 36c0-4 3-7 7-7 3.5 0 6 2.5 6 7v2H27v-2z" fill="#9333ea"/><circle cx="36" cy="12" r="5" fill="#fbbf24"/><path d="M36 9.5v5M33.5 12h5" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
    }
  });

  /* --- Заміна іконок у «Рівні волонтера» на об'ємні 3D-медальйони --- */
  var LEVEL_3D_SVGS = [
    {
      cls: 'lvl-3d--sprout',
      svg: '<svg viewBox="0 0 64 64"><defs><linearGradient id="pot3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#c2410c"/></linearGradient><linearGradient id="leaf3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4ade80"/><stop offset="100%" stop-color="#15803d"/></linearGradient></defs><ellipse cx="32" cy="56" rx="16" ry="4" fill="rgba(15,23,42,.18)"/><path d="M20 38h24l-3 15a3 3 0 0 1-3 2H26a3 3 0 0 1-3-2l-3-15z" fill="url(#pot3d)"/><rect x="18" y="34" width="28" height="6" rx="3" fill="#fdba74"/><path d="M32 34V18" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/><path d="M32 24c-10-8-18-3-16 4 2 6 11 4 16-4z" fill="url(#leaf3d)"/><path d="M32 20c10-9 19-4 17 4-2 6-12 4-17-4z" fill="url(#leaf3d)"/></svg>'
    },
    {
      cls: 'lvl-3d--fire',
      svg: '<svg viewBox="0 0 64 64"><defs><linearGradient id="fireOut" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="45%" stop-color="#fb923c"/><stop offset="100%" stop-color="#dc2626"/></linearGradient><linearGradient id="fireIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#fef08a"/></linearGradient></defs><ellipse cx="32" cy="56" rx="16" ry="4" fill="rgba(220,38,38,.25)"/><path d="M33 8c2 10-8 14-8 23 0 4 3 7 6 7-2-5 2-11 7-14 3 6 10 10 10 19 0 9-7 15-16 15S16 52 16 42c0-13 11-22 17-34z" fill="url(#fireOut)"/><path d="M32 29c-4 5-6 9-6 14 0 5 3 9 7 9s7-4 7-9c0-5-4-9-8-14z" fill="url(#fireIn)"/></svg>'
    },
    {
      cls: 'lvl-3d--shield',
      svg: '<svg viewBox="0 0 64 64"><defs><linearGradient id="sh3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#60a5fa"/><stop offset="55%" stop-color="#2563eb"/><stop offset="100%" stop-color="#1e3a8a"/></linearGradient></defs><ellipse cx="32" cy="57" rx="15" ry="4" fill="rgba(30,58,138,.22)"/><path d="M32 8l20 7v16c0 13-8.5 22.5-20 26-11.5-3.5-20-13-20-26V15l20-7z" fill="url(#sh3d)" stroke="#bfdbfe" stroke-width="2.5"/><path d="M32 14l13 4.5v11.5c0 9-5.5 15.5-13 18.5-7.5-3-13-9.5-13-18.5V18.5L32 14z" fill="rgba(255,255,255,.18)"/><path d="M32 21l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L32 35.3l-5.6 2.9 1.1-6.2-4.5-4.4 6.2-.9L32 21z" fill="#fde047"/></svg>'
    },
    {
      cls: 'lvl-3d--crown',
      svg: '<svg viewBox="0 0 64 64"><defs><linearGradient id="cr3d" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#facc15"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs><ellipse cx="32" cy="55" rx="18" ry="4" fill="rgba(180,83,9,.22)"/><path d="M12 44L8 20l14 10 10-16 10 16 14-10-4 24H12z" fill="url(#cr3d)" stroke="#fef9c3" stroke-width="2" stroke-linejoin="round"/><rect x="12" y="44" width="40" height="7" rx="3.5" fill="#b45309"/><circle cx="8" cy="18" r="3.5" fill="#fde047"/><circle cx="32" cy="12" r="4" fill="#fde047"/><circle cx="56" cy="18" r="3.5" fill="#fde047"/><circle cx="32" cy="34" r="3.5" fill="#ef4444"/><circle cx="21" cy="36" r="2.5" fill="#3b82f6"/><circle cx="43" cy="36" r="2.5" fill="#3b82f6"/></svg>'
    }
  ];

  $$('.level-row .level-card').forEach(function (card, idx) {
    var iconBox = $('.level-card__icon', card);
    var cfg = LEVEL_3D_SVGS[idx];
    if (iconBox && cfg) {
      iconBox.className = 'lvl-3d-badge ' + cfg.cls;
      iconBox.innerHTML = cfg.svg;
    }
  });

  /* --- Осучаснення хвилястої стрічки (заміна емодзі на 3D-зірки) --- */
  $$('.marquee-wave, .ticker-wave, [class*="marquee"]').forEach(function (mq) {
    if (/Волонтерь|Допомагай/.test(mq.textContent)) {
      mq.classList.add('ribbon-marquee');
      mq.innerHTML = mq.innerHTML.replace(/[💗💖❤️•]/g, '<span class="ribbon-star-sep">' + PARTICLE_SVGS[0] + '</span>');
    }
  });

  /* --- 3D-паралакс календаря та ракети --- */
  function attach3DTilt(boxId, imgSel, maxAngle) {
    var box = doc.getElementById(boxId);
    if (!box || !fine || reduce) return;
    var target = $(imgSel, box);
    if (!target) return;
    var raf = 0;
    box.addEventListener('mousemove', function (e) {
      if (calm || box.classList.contains('is-launching')) return;
      var r = box.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        target.style.transform = 'rotateX(' + (-y * maxAngle * 2).toFixed(2) + 'deg) rotateY(' + (x * maxAngle * 2).toFixed(2) + 'deg) scale(1.06)';
      });
    });
    box.addEventListener('mouseleave', function () {
      if (raf) cancelAnimationFrame(raf);
      target.style.transform = '';
    });
  }

  attach3DTilt('calendar-3d-box', '.float-3d-asset, .cal-photo-3d', 14);
  attach3DTilt('rocket-3d-stage', '.cta-rocket-img', 16);

  /* --- Інтерактивний діагональний політ 3D-ракети ("навхрест") + орбіта зірок --- */
  var rocketStage = doc.getElementById('rocket-3d-stage');
  if (rocketStage) {
    var rHint = $('.rocket-hint', rocketStage);
    if (rHint) {
      rHint.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M7 7h10v10"/></svg><span>Клікни для запуску</span>';
    }

    if (!$('.rocket-orbit-ring', rocketStage)) {
      rocketStage.insertBefore(el('div', 'rocket-orbit-ring'), rocketStage.firstChild);
      [
        'top:-12px;left:12px;animation-delay:0s',
        'top:16px;right:-16px;animation-delay:.5s',
        'bottom:22px;left:-14px;animation-delay:1s',
        'top:-6px;right:24px;animation-delay:1.4s'
      ].forEach(function (stCss) {
        var sp = el('span', 'rocket-star-p', '✦');
        sp.style.cssText = stCss;
        rocketStage.appendChild(sp);
      });
    }

    rocketStage.addEventListener('click', function (e) {
      if (rocketStage.classList.contains('is-launching')) return;
      rocketStage.classList.add('is-launching');
      queueRocket();
      var rect = rocketStage.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height * 0.78;
      for (var i = 0; i < 24; i++) {
        var ang = Math.PI * 0.1 + Math.random() * Math.PI * 0.85;
        var dist = rnd(65, 165);
        spark(cx, cy, Math.cos(ang) * dist * (Math.random() > 0.5 ? 1 : -1), Math.sin(ang) * dist, 950);
      }
      launchRocket(e.clientX, e.clientY);
      setTimeout(function () { rocketStage.classList.remove('is-launching'); }, 1950);
    });
  }

  /* --- Інтерактивний вибір дати в календарі на головній --- */
  var pillsWrap = doc.getElementById('cal-quick-pills');
  var eventCards = $$('#home-events-row .event-card');
  var calBox = doc.getElementById('calendar-3d-box');

  function selectCalendarDay(day) {
    if (!pillsWrap) return;
    $$('.cal-pill-btn', pillsWrap).forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.day === day);
    });
    eventCards.forEach(function (card) {
      card.classList.remove('is-highlighted', 'is-dimmed');
      if (day !== 'all') {
        if (card.dataset.eventDay === day) card.classList.add('is-highlighted');
        else card.classList.add('is-dimmed');
      }
    });
  }

  if (pillsWrap) {
    pillsWrap.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.cal-pill-btn');
      if (btn) selectCalendarDay(btn.dataset.day);
    });
  }

  if (calBox && pillsWrap) {
    var daysOrder = ['14', '17', '21', '28', 'all'], dIdx = 0;
    calBox.addEventListener('click', function () {
      selectCalendarDay(daysOrder[dIdx % daysOrder.length]);
      dIdx++;
    });
  }

})();
