/* ==========================================================================
   VOLOMAP — index.js (ПОВНА ВЕРСІЯ — повністю замінює старий index.js)
   Усе в одному файлі: ефекти появи, лічильники, паралакс, мережа на фоні,
   літачок (CSS), зум мапи, «добра справа», калькулятор бонусів, світло за курсором,
   магнітні кнопки, швидкий пошук (/ або Ctrl+K), точки-навігація, лічильник 💙,
   Konami-код, друкарський placeholder, копіювання контактів, спокійний режим.
   РОЗДІЛ 14: 3D-паралакс для calendar.jpg та rocket.jpg, інтерактивний запуск
   ракети з реактивним сяйвом та іскрами, інтерактивний вибір дати в календарі.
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

  var GLYPHS = ['✦', '✿', '★', '❀'];
  var COLORS = ['#ea5640', '#ff8c60', '#5a82c8', '#f5b82e'];

  /* ======================================================================
0. СПОКІЙНИЙ РЕЖИМ (вимикає всі анімації; сам вмикається на слабких ПК)
     ====================================================================== */
  var calm = store('calm') === '1' || (store('calm') === null && (navigator.hardwareConcurrency || 8) <= 2);
  var calmLink = el('a');
  function setCalm(v) {
    calm = v;
    html.classList.toggle('calm', v);
    calmLink.textContent = v ? '✨ Увімкнути анімації' : '🐢 Спокійний режим';
    store('calm', v ? '1' : '0');
  }
  var footerLinks = $('.footer-links');
  if (footerLinks) footerLinks.appendChild(calmLink);
  calmLink.onclick = function () { setCalm(!calm); };
  setCalm(calm);

  /* ======================================================================
1. ПОЯВА БЛОКІВ ПРИ ПРОКРУТЦІ + ЛІЧИЛЬНИКИ
     ====================================================================== */
  var DYNAMIC_IDS = ['popular-cards-box', 'map-cards-list', 'favs-full-grid', 'cab-saved-preview', 'discounts-public-grid',
    'discounts-cab-grid', 'sponsors-general-grid', 'sponsors-partners-grid', 'org-initiatives-list'];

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
2. ЗАГОЛОВОК ПО СЛОВАХ
     ====================================================================== */
  var h1 = $('.hero-h1');
  if (h1 && !reduce) {
    h1.classList.add('fx-words');
    h1.innerHTML = h1.textContent.trim().split(/\s+/).map(function (w, i) {
      return '<span class="fx-w" style="animation-delay:' + (i * 90) + 'ms">' + w + '</span>';
    }).join(' ');
  }

  /* ======================================================================
3. ІСКРИ (пул із 20 елементів), САЛЮТ ПРИ КЛІКУ, ХВИЛЯ НА КНОПКАХ
     ====================================================================== */
  var pool = [], pi = 0;
  function spark(x, y, dx, dy, dur) {
    if (calm || reduce) return;
    var s;
    if (pool.length < 20) {
      s = el('i', 'fx-spark');
      s.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(s);
      pool.push(s);
    } else s = pool[pi++ % pool.length];
    s.textContent = pick(GLYPHS);
    s.style.cssText = 'left:' + x + 'px;top:' + y + 'px;font-size:' + rnd(10, 18) + 'px;color:' + pick(COLORS);
    if (s._a) s._a.cancel();
    s._a = s.animate(
      [{ transform: 'translate(0,0) scale(1)', opacity: 1 },
       { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(90deg) scale(.3)', opacity: 0 }],
      { duration: dur || 800, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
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
        var a = Math.PI * 2 * i / 8, d = rnd(50, 90);
        spark(e.clientX, e.clientY, Math.cos(a) * d, Math.sin(a) * d, 700);
      }
    }
  });

  /* ======================================================================
4. ТОСТ, КОНФЕТІ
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
  function confetti(n, glyphs) {
    if (reduce || calm) return;
    var list = glyphs || ['🚀', '⭐', '✨'];
    for (var i = 0; i < (n || 36); i++) {
      var c = el('i', 'confetti');
      c.textContent = pick(list);
      c.style.left = rnd(0, 100) + 'vw';
      c.style.fontSize = rnd(14, 28) + 'px';
      doc.body.appendChild(c);
      c.animate(
        [{ transform: 'translateY(0) rotate(0)', opacity: 1 },
         { transform: 'translateY(' + (innerHeight + 60) + 'px) rotate(' + rnd(-360, 360) + 'deg)', opacity: .8 }],
        { duration: rnd(1800, 3200), delay: rnd(0, 600), easing: 'ease-in', fill: 'both' }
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
      flash('<span class="av">🚀</span><span><b>Дякуємо, що ти з нами!</b><small>Разом сильніші 🚀</small></span>', 3500);
      confetti(36);
    }
  });

  /* Konami-код: ↑↑↓↓←→←→ B A */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], kpos = 0;
  doc.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = (k === KONAMI[kpos]) ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos !== KONAMI.length) return;
    kpos = 0;
    flash('<span class="av av--navy">✈️</span><span><b>Секретний політ!</b><small>Ти знайшов пасхалку 🎉</small></span>', 4000);
    confetti(50, ['✈️', '🚀', '🕊️', '⭐']);
    if (!reduce && !calm) {
      var p = el('i', 'konami-plane', '✈️');
      doc.body.appendChild(p);
      p.animate([{ transform: 'translate(-80px,0) rotate(-8deg)' }, { transform: 'translate(' + (innerWidth + 80) + 'px,-120px) rotate(-8deg)' }],
        { duration: 2600, easing: 'ease-in-out' }).onfinish = function () { p.remove(); };
    }
  });

  /* ======================================================================
5. ЄДИНИЙ ОБРОБНИК ПРОКРУТКИ (шапка, «вгору», паралакс, точки-навігація)
     ====================================================================== */
  var header = $('header'), layer = $('.bg-layer');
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
6. МИША: світло за курсором, 3D-нахил карток, магнітні кнопки, слід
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
      glow.style.transform = 'translate(' + (e.clientX - 210) + 'px,' + (e.clientY - 210) + 'px)';

      var now = performance.now();
      if (now - lastSpark > 110 && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 24) {
        lastSpark = now; sx = e.clientX; sy = e.clientY;
        spark(sx, sy, rnd(-16, 16), 44, 800);
      }

      var card = e.target.closest && e.target.closest('.card-v, .discount-card, .team-member-card');
      if (tiltEl && tiltEl !== card) { tiltEl.style.transform = ''; tiltEl.classList.remove('fx-tilt'); tiltEl = null; }
      if (card) {
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        card.classList.add('fx-tilt');
        card.style.transform = 'perspective(800px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateY(-4px)';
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
        it.style.transform = 'translate(' + (-x * d).toFixed(1) + 'px,' + (-y * d).toFixed(1) + 'px)';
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
  var deedBtn = el('button', 'deed-btn', '🎲');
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
8. ЦІКАВИНКИ НА ВКЛАДКАХ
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

  var fi = $('.footer-inner');
  if (fi) {
    var hearts = parseInt(store('hearts') || '0', 10) || 0;
    var hb = el('button', 'heart-btn', '<em class="hb-ico">🚀</em> <span>' + hearts + '</span>');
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
      for (var i = 0; i < 6; i++) spark(e.clientX, e.clientY, rnd(-50, 50), rnd(-110, -50), 900);
      if (hearts % 10 === 0) { flash('<span class="av av--navy">🚀</span><span><b>' + hearts + ' запусків!</b><small>Дякуємо за енергію 💪</small></span>'); confetti(24, ['🌻', '🌼', '✨']); }
    };
    var lastP = $('p', fi);
    fi.insertBefore(hb, lastP);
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
    var sk = el('a', '', '⌨ Швидкий пошук');
    sk.onclick = pOpen;
    footerLinks.appendChild(sk);
  }

  /* ======================================================================
10. МЕРЕЖА ВОЛОНТЕРІВ НА ФОНІ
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
      for (var i = 0; i < n; i++) pts.push({ x: rnd(0, W), y: rnd(0, H), dx: rnd(-.25, .25), dy: rnd(-.25, .25) });
      cx.font = '14px sans-serif';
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
        for (j = i + 1; j < pts.length; j++) {
          b = pts[j]; dx = a.x - b.x; dy = a.y - b.y; d = dx * dx + dy * dy;
          if (d < R2) { k = d < R2 * .16 ? 2 : d < R2 * .49 ? 1 : 0; P[k].moveTo(a.x, a.y); P[k].lineTo(b.x, b.y); }
        }
        dx = a.x - mouse.x; dy = a.y - mouse.y; d = dx * dx + dy * dy;
        if (d < M2) {
          cx.strokeStyle = 'rgba(234,86,64,' + ((1 - d / M2) * .7).toFixed(2) + ')';
          cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(mouse.x, mouse.y); cx.stroke();
        }
        if (i % 7 === 0) { cx.fillStyle = 'rgba(234,86,64,.55)'; cx.fillText('\u273F', a.x - 5, a.y + 5); }
        else { dp.moveTo(a.x + 2.2, a.y); dp.arc(a.x, a.y, 2.2, 0, 6.283); }
      }
      for (k = 0; k < 3; k++) { cx.strokeStyle = LV[k]; cx.stroke(P[k]); }
      cx.fillStyle = 'rgba(27,42,71,.25)';
      cx.fill(dp);
    })(0);

    var box = $('.bubbles');
    if (box) for (var q = 0; q < 6; q++) {
      var bb = el('i');
      bb.textContent = GLYPHS[q % 4];
      bb.style.cssText = 'left:' + (8 + q * 15 + rnd(0, 6)) + '%;font-size:' + rnd(10, 20) + 'px;animation-duration:' + rnd(18, 32) + 's;animation-delay:-' + rnd(0, 20) + 's';
      if (q % 3 === 0) bb.className = 'y';
      box.appendChild(bb);
    }
  }

  /* ======================================================================
11. НОВЕ: рядок у hero, конфеті після заявки, «Зберегти», «Поділитися»,
         маска телефону, сніг, модалки, online/offline, вкладка, lazy
     ====================================================================== */
  var st = el('style');
  st.textContent = [
    '.hero-rotator{margin:-6px 0 18px;font-size:14px;font-weight:700;color:var(--gray-muted)}',
    '.hero-rotator b{display:inline-block;color:var(--primary);animation:fxUp .5s cubic-bezier(.2,.8,.2,1)}',
    '.snow{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}',
    '.snow[hidden]{display:none}',
    '.snow i{position:absolute;top:-30px;font-style:normal;color:#9fb8e0;animation:snowFall linear infinite}',
    '@keyframes snowFall{to{transform:translate(40px,110vh) rotate(360deg)}}',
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
      if (vis && !was) confetti(40);
      was = vis;
    }).observe(n, { attributes: true, attributeFilter: ['style'] });
  });

  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#d-save-btn');
    if (!b) return;
    for (var i = 0; i < 7; i++) spark(e.clientX, e.clientY, rnd(-60, 60), rnd(-120, -40), 900);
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
    for (var sn = 0; sn < 26; sn++) {
      var f = el('i');
      f.textContent = '❄';
      f.style.cssText = 'left:' + rnd(0, 100).toFixed(1) + '%;font-size:' + rnd(10, 22).toFixed(0) + 'px;opacity:' + rnd(.4, .9).toFixed(2) +
        ';animation-duration:' + rnd(9, 18).toFixed(1) + 's;animation-delay:-' + rnd(0, 18).toFixed(1) + 's';
      snow.appendChild(f);
    }
    snow.hidden = store('snow') === '0';
    doc.body.appendChild(snow);
    if (footerLinks) {
      var snowLink = el('a');
      var setSnow = function () { snowLink.textContent = snow.hidden ? '❄ Увімкнути сніг' : '❄ Вимкнути сніг'; };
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
    if (doc.hidden) { baseTitle = doc.title; doc.title = '💙 Повертайся — тебе чекають!'; }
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
    '.scroll-hint{display:none;position:fixed;left:50%;bottom:16px;z-index:3500;transform:translateX(-50%);flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--gray-muted);pointer-events:none;transition:opacity .3s}',
    'body:has(#screen-home.active) .scroll-hint{display:flex}',
    '.scroll-hint.hide{opacity:0}',
    '.scroll-hint i{font-style:normal;font-size:20px;color:var(--primary);animation:fxBob 1.6s ease-in-out infinite}',
    '.skip-link{position:fixed;left:12px;top:-60px;z-index:9000;padding:10px 16px;border-radius:10px;background:var(--dark);color:#fff;font-weight:700}',
    '.skip-link:focus{top:12px}',
    '.deed-btn.wiggle{animation:fxWiggle .9s ease}',
    'html.calm .scroll-hint{display:none!important}'
  ].join('\n');
  doc.head.appendChild(st2);

  var DECO = ['✿', '✦', '❀', '★'];
  $$('.bubbles i, .bg-layer .heart').forEach(function (n) { if (/♥/.test(n.textContent)) n.textContent = pick(DECO); });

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
        s += ' · 🎄 до Нового року ' + d + ' дн.';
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
      if (!calm) flash('<span class="av">🔥</span><span><b>' + streak + ' дн. поспіль!</b><small>Не перериваймо серію 🌻</small></span>', 5000);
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
            confetti(40);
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
    'transition:opacity .6s ease,transform .6s cubic-bezier(.6,0,.4,1)}',
    '.welcome.out{opacity:0;transform:translateY(-6vh) scale(1.04);pointer-events:none}',
    '.welcome__card{position:relative;z-index:1;text-align:center;max-width:520px}',
    '.wm{width:170px;height:180px;animation:fxFloat 3.4s ease-in-out infinite}',
    '.wm-eye{transform-box:fill-box;transform-origin:center;animation:wmBlink 3.6s infinite}',
    '.wm-hand{transform-origin:118px 134px;animation:wmWave 1s ease-in-out infinite}',
    '@keyframes wmWave{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(20deg)}}',
    '@keyframes wmBlink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}',
    '.welcome__brand{margin:6px 0 2px;font-size:46px;font-weight:800;letter-spacing:-.01em;color:var(--dark)}',
    '.welcome__brand span{display:inline-block;opacity:0;transform:translateY(24px) scale(.6);animation:letterIn .55s cubic-bezier(.3,1.6,.5,1) forwards;animation-delay:calc(var(--i)*70ms + 250ms)}',
    '.welcome__brand .m{color:var(--primary)}',
    '@keyframes letterIn{to{opacity:1;transform:none}}',
    '.welcome__hi{margin:0;font-size:22px;font-weight:800;animation:fxUp .6s ease .9s backwards}',
    '.welcome__sub{margin:6px 0 18px;font-size:14px;color:var(--gray-muted);animation:fxUp .6s ease 1.05s backwards}',
    '.welcome__story{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-bottom:22px}',
    '.welcome__story span{padding:8px 14px;border-radius:999px;background:#fff;box-shadow:var(--shadow-sm);font-size:13px;font-weight:700;opacity:0;animation:fxUp .5s cubic-bezier(.2,.8,.2,1) forwards}',
    '.welcome__story span:nth-child(1){animation-delay:1.3s}.welcome__story span:nth-child(2){animation-delay:1.9s}.welcome__story span:nth-child(3){animation-delay:2.5s}',
    '.welcome__bar{height:6px;width:220px;margin:0 auto 14px;border-radius:6px;background:rgba(27,42,71,.1);overflow:hidden}',
    '.welcome__bar i{display:block;height:100%;width:100%;border-radius:6px;background:var(--coral-grad);transform-origin:left;transform:scaleX(0);animation:welBar 3.8s linear forwards}',
    '@keyframes welBar{to{transform:scaleX(1)}}',
    '.welcome__skip{padding:11px 22px;border:0;border-radius:10px;background:var(--dark);color:#fff;font-weight:700;font-size:14px}',
    '.welcome__skip:hover{background:var(--primary)}',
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
    var lsLink = el('a', '', '🌗 Час доби: авто');
    lsLink.onclick = function () {
      lsi = (lsi + 1) % LS_MODES.length;
      lsManual = LS_MODES[lsi];
      lsLink.textContent = '🌗 Час доби: ' + LS_NAMES[lsi];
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
        confetti(18, ['🌻', '✨', '🌼']);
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
    var wLink = el('a', '', '👋 Привітання');
    wLink.onclick = showWelcome;
    footerLinks.appendChild(wLink);
  }

  /* ======================================================================
13. РАКЕТА В ФУТЕРІ, СТОРІНКА ІНІЦІАТИВИ (ДЕДЛАЙН, КАЛЕНДАР, ЛАЙТБОКС)
     ====================================================================== */
  var st4 = el('style');
  st4.textContent = [
    '.rocket-fly,.float-emoji{position:fixed;z-index:6000;font-style:normal;pointer-events:none;line-height:1}',
    '.rocket-fly{font-size:30px}',
    '.hb-ico{display:inline-block;font-style:normal;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}',
    '.heart-btn:hover .hb-ico{transform:translate(2px,-3px) rotate(-8deg) scale(1.25)}',
    '.deadline-chip{display:inline-flex;align-items:center;gap:6px;margin:0 0 12px;padding:6px 12px;border-radius:999px;background:var(--pink);color:var(--primary);font-size:12px;font-weight:800}',
    '.deadline-chip[hidden]{display:none}',
    '.deadline-chip.warn{background:#ffecbe;color:#965f00}',
    '.deadline-chip.done{background:var(--gray-light);color:var(--gray-muted)}',
    '#d-image{cursor:zoom-in}',
    '.lightbox{position:fixed;inset:0;z-index:8000;display:grid;place-items:center;padding:20px;background:rgba(10,18,32,.84);cursor:zoom-out;animation:screenIn .2s ease-out}',
    '.lightbox img{max-width:92vw;max-height:88vh;border-radius:16px;box-shadow:var(--shadow-lg);animation:fxZoom .25s ease-out}',
    '.apply-bar{position:fixed;left:50%;bottom:20px;z-index:3600;display:flex;align-items:center;gap:14px;padding:10px 12px 10px 20px;border-radius:16px;background:#fff;box-shadow:var(--shadow-lg);transform:translate(-50%,140px);transition:transform .35s cubic-bezier(.3,1.4,.5,1)}',
    '.apply-bar.show{transform:translate(-50%,0)}',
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
    r.animate([
      { transform: 'translate(-50%,-50%) rotate(-45deg) scale(1)', opacity: 1 },
      { transform: 'translate(-50%,calc(-50% - 65vh)) rotate(-45deg) scale(1.6)', opacity: 0 }
    ], { duration: 1200, easing: 'cubic-bezier(.5,0,.8,.4)' }).onfinish = function () { r.remove(); };
    for (var k = 0; k < 8; k++) setTimeout(function () { spark(x + rnd(-8, 8), y - rnd(20, 300), rnd(-10, 10), 30, 600); }, k * 110);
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
14. НОВЕ: 3D-ПАРАЛАКС КАЛЕНДАРЯ ТА РАКЕТИ, ІНТЕРАКТИВНИЙ ЗАПУСК РАКЕТИ
         ТА ІНТЕРАКТИВНИЙ ФІЛЬТР КАЛЕНДАРЯ НА ГОЛОВНІЙ
     ====================================================================== */
  var st5 = el('style');
  st5.textContent = [
    '.tilt-3d-wrap{perspective:900px;transform-style:preserve-3d;display:inline-flex;align-items:center;justify-content:center;position:relative}',
    '.float-3d-asset{width:158px!important;height:158px!important;border-radius:22px;mix-blend-mode:multiply;will-change:transform;transform-style:preserve-3d;transition:transform .28s cubic-bezier(.22,1,.36,1),filter .3s ease;animation:fx3dCal 5s ease-in-out infinite;cursor:pointer}',
    '.tilt-3d-wrap:hover .float-3d-asset{animation-play-state:paused;filter:drop-shadow(0 22px 32px rgba(234,86,64,.28))}',
    '.cal-quick-pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}',
    '.cal-pill-btn{border:1.5px solid var(--gray-border);background:#fff;color:var(--dark);font-family:inherit;font-size:12px;font-weight:800;padding:6px 14px;border-radius:999px;cursor:pointer;transition:all .25s cubic-bezier(.22,1,.36,1)}',
    '.cal-pill-btn:hover{border-color:var(--primary);transform:translateY(-2px)}',
    '.cal-pill-btn.active{background:var(--primary);border-color:var(--primary);color:#fff;box-shadow:0 8px 18px rgba(234,86,64,.28)}',
    '.event-card{transition:transform .35s cubic-bezier(.22,1,.36,1),box-shadow .35s cubic-bezier(.22,1,.36,1),opacity .3s ease,border-color .3s ease!important}',
    '.event-card.is-highlighted{transform:translateY(-8px) scale(1.02)!important;border-color:var(--primary)!important;box-shadow:0 20px 38px rgba(234,86,64,.22)!important}',
    '.event-card.is-dimmed{opacity:.52;transform:scale(.98)}',
    '.rocket-stage{position:relative;perspective:1000px;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none}',
    '.rocket-stage::before{content:"";position:absolute;width:170px;height:170px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.42) 0%,rgba(255,214,102,.18) 45%,transparent 72%);animation:fxRocketAura 2.8s ease-in-out infinite;pointer-events:none}',
    '.rocket-exhaust{position:absolute;bottom:-14px;width:44px;height:54px;border-radius:50%;background:radial-gradient(circle at top,#fff7ed 0%,#fbbf24 45%,rgba(234,86,64,0) 75%);filter:blur(6px);opacity:.85;animation:fxExhaust .35s ease-in-out infinite alternate;pointer-events:none}',
    '.cta-rocket-img{position:relative;z-index:2;width:184px!important;height:184px!important;margin:-28px 0!important;border-radius:26px;object-fit:cover;will-change:transform;transform-style:preserve-3d;box-shadow:0 22px 40px rgba(18,29,44,.34);border:3px solid rgba(255,255,255,.35);animation:fxRocketHover 3.6s ease-in-out infinite;transition:transform .28s cubic-bezier(.22,1,.36,1),box-shadow .3s ease}',
    '.rocket-stage:hover .cta-rocket-img{animation-play-state:paused;box-shadow:0 28px 48px rgba(18,29,44,.45)}',
    '.rocket-stage.is-launching .cta-rocket-img{animation:fxRocketLaunch .95s cubic-bezier(.22,1,.36,1) forwards!important}',
    '.rocket-hint{position:absolute;bottom:-26px;font-size:11px;font-weight:800;color:rgba(255,255,255,.95);background:rgba(18,29,44,.52);padding:3px 10px;border-radius:999px;backdrop-filter:blur(6px);pointer-events:none}',
    '@keyframes fx3dCal{0%,100%{transform:translateY(0) rotateZ(0deg)}50%{transform:translateY(-10px) rotateZ(1.5deg)}}',
    '@keyframes fxRocketHover{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-12px) rotate(1.5deg)}}',
    '@keyframes fxRocketAura{0%,100%{transform:scale(.95);opacity:.7}50%{transform:scale(1.18);opacity:1}}',
    '@keyframes fxExhaust{from{transform:scaleY(.85) scaleX(.95);opacity:.75}to{transform:scaleY(1.22) scaleX(1.08);opacity:1}}',
    '@keyframes fxRocketLaunch{0%{transform:translateY(0) scale(1)}20%{transform:translateY(12px) scale(.94)}65%{transform:translate(40px,-140px) rotate(14deg) scale(1.08);opacity:1}100%{transform:translate(0,0) rotate(0) scale(1);opacity:1}}',
    'html.calm .float-3d-asset,html.calm .cta-rocket-img,html.calm .rocket-stage::before,html.calm .rocket-exhaust{animation:none!important}'
  ].join('\n');
  doc.head.appendChild(st5);

  function attach3DTilt(boxId, imgSel, maxAngle) {
    var box = doc.getElementById(boxId);
    if (!box || !fine || reduce) return;
    var target = $(imgSel, box);
    if (!target) return;
    var raf = 0;
    box.addEventListener('mousemove', function (e) {
      if (calm) return;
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

  attach3DTilt('calendar-3d-box', '.float-3d-asset', 14);
  attach3DTilt('rocket-3d-stage', '.cta-rocket-img', 16);

  var rocketStage = doc.getElementById('rocket-3d-stage');
  if (rocketStage) {
    rocketStage.addEventListener('click', function (e) {
      if (rocketStage.classList.contains('is-launching')) return;
      rocketStage.classList.add('is-launching');
      queueRocket();
      var rect = rocketStage.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height * 0.75;
      for (var i = 0; i < 14; i++) {
        var ang = Math.PI * 0.15 + Math.random() * Math.PI * 0.7;
        var dist = rnd(45, 115);
        spark(cx, cy, Math.cos(ang) * dist * (Math.random() > 0.5 ? 1 : -1), Math.sin(ang) * dist, 750);
      }
      launchRocket(e.clientX, e.clientY);
      setTimeout(function () { rocketStage.classList.remove('is-launching'); }, 1000);
    });
  }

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
