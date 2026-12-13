/* ==========================================================================
   VOLOMAP — index.js (ПОВНА ВЕРСІЯ — повністю замінює старий index.js)
   Усе в одному файлі: ефекти появи, лічильники, паралакс, мережа на фоні,
   літачок (CSS), зум мапи, «добра справа», калькулятор бонусів, світло за курсором,
   магнітні кнопки, швидкий пошук (/ або Ctrl+K), точки-навігація, лічильник 💙,
   Konami-код, друкарський placeholder, копіювання контактів, спокійний режим.
   НОВЕ (розділ 11): рядок «Сьогодні можна…» у hero, конфеті після заявки,
   сердечка на «Зберегти», кнопка «Поділитися», маска телефону, привітання за часом доби,
   сніг узимку, Esc/клік поза вікном закриває модалки, тости online/offline,
   зміна заголовка вкладки, lazy-завантаження картинок.
   Стилі нового розділу вбудовані в цей файл — style.css міняти не треба.
   Не залежить від Firebase. Якщо не завантажиться — сайт працює як раніше.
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
  /* контейнери, які малює script.js (за ними стежать і reveal, і lazy-картинки) */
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
    var resetCounters = function (root) {
      counters(root).forEach(function (b) {
        b.__token = (b.__token || 0) + 1;
        if (b.__raw !== undefined) b.textContent = b.__raw;
      });
    };

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var n = e.target;
        if (e.isIntersecting && e.intersectionRatio >= 0.12) { n.classList.add('fx-in'); countUp(n); }
        else if (!e.isIntersecting) { n.classList.remove('fx-in'); resetCounters(n); }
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

    /* картки малює script.js — стежимо лише за потрібними контейнерами (без subtree на весь body) */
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
    /* ripple */
    if (!calm && !reduce) {
      var r = t.getBoundingClientRect(), s = el('span', 'fx-ripple'), size = Math.max(r.width, r.height);
      s.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size / 2) + 'px;top:' + (e.clientY - r.top - size / 2) + 'px';
      t.appendChild(s);
      setTimeout(function () { s.remove(); }, 650);
    }
    /* салют із сердечок */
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
    for (var i = 0; i < (n || 36); i++) {
      var c = el('i', 'confetti');
      c.textContent = pick(glyphs || ['🌻', '🕊️', '✨', '🎈', '⭐', '🌼']);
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
      flash('<span class="av">🌻</span><span><b>Дякуємо, що ти з нами!</b><small>Разом сильніші 🌻</small></span>', 3500);
      confetti(36);
    }
  });

  /* Konami-код: ↑↑↓↓←→←→ B A — літачок через увесь екран + дощ */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], kpos = 0;
  doc.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = (k === KONAMI[kpos]) ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos !== KONAMI.length) return;
    kpos = 0;
    flash('<span class="av av--navy">✈️</span><span><b>Секретний політ!</b><small>Ти знайшов пасхалку 🎉</small></span>', 4000);
    confetti(50, ['✈️', '🌻', '🕊️', '⭐']);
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

  /* точки-навігація по секціях головної */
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
    /* коліщатко зумить лише після кліку по мапі, щоб не заважати гортати сторінку */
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
  /* мапа: «Біля мене» */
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

  /* бонуси: калькулятор (10 б. × години × складність, 1 бонус = 1 грн) */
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

  /* кабінет: думка дня */
  var cabMenu = $('.cab-nav-menu');
  if (cabMenu) {
    var Q = ['Маленька допомога сьогодні — велика зміна завтра.', 'Добро не потребує причини, лише рук.', 'Одна година твого часу може змінити чийсь день.',
      'Разом ми сильніші, ніж здається.', 'Найкращий час допомогти — зараз.', 'Турбота починається з уваги до людей поруч.', 'Кожна ініціатива починається з однієї людини.'];
    cabMenu.parentNode.appendChild(el('div', 'quote-day', '<small>💡 Думка дня</small><p>' + Q[Math.floor(Date.now() / 864e5) % Q.length] + '</p>'));
  }

  /* спонсори: печатка з текстом по колу */
  var seal = $('#screen-sponsors .sponsors-layout > div:first-child > div:nth-child(2)');
  if (seal) {
    seal.classList.add('seal-wrap');
    seal.innerHTML = '<svg viewBox="0 0 120 120"><defs><path id="sealp" d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0"/></defs><text><textPath href="#sealp" textLength="290">ДЯКУЄМО • ЗА ПІДТРИМКУ •</textPath></text></svg><span>★</span>';
  }

  /* про нас: числа «рахуються» при появі */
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

  /* реєстрація: надійність пароля */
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

  /* контакти: лічильник символів + копіювання по кліку */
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

  /* підписка: друкується placeholder */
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

  /* футер: «Надіслати 💙» — особистий лічильник */
  var fi = $('.footer-inner');
  if (fi) {
    var hearts = parseInt(store('hearts') || '0', 10) || 0;
    var hb = el('button', 'heart-btn', '🌻 <span>' + hearts + '</span>');
    hb.type = 'button';
    hb.title = 'Надіслати підтримку';
    hb.setAttribute('aria-label', 'Надіслати підтримку');
    hb.onclick = function (e) {
      hearts++;
      store('hearts', String(hearts));
      $('span', hb).textContent = hearts;
      hb.classList.remove('beat'); void hb.offsetWidth; hb.classList.add('beat');
      for (var i = 0; i < 6; i++) spark(e.clientX, e.clientY, rnd(-50, 50), rnd(-110, -50), 900);
      if (hearts % 10 === 0) { flash('<span class="av">🌻</span><span><b>' + hearts + ' разів підтримки!</b><small>Дякуємо 🌼</small></span>'); confetti(24, ['🌻', '🌼', '✨']); }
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
     10. МЕРЕЖА ВОЛОНТЕРІВ НА ФОНІ (легка: ≤34 точок, 30 к/с, лінії пачками)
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

    /* ще бульбашок на фон */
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
         маска телефону, привітання, сніг, модалки, online/offline, вкладка, lazy
     ====================================================================== */

  /* --- стилі нового розділу (вбудовані, style.css міняти не треба) --- */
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

  /* --- «Сьогодні можна: …» під описом у hero --- */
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

  /* --- конфеті, коли з'являється повідомлення про успіх (заявка / ініціатива / профіль) --- */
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

  /* --- сердечка при натисканні «Зберегти» --- */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#d-save-btn');
    if (!b) return;
    for (var i = 0; i < 7; i++) spark(e.clientX, e.clientY, rnd(-60, 60), rnd(-120, -40), 900);
  });

  /* --- кнопка «Поділитися» на сторінці ініціативи --- */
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

  /* --- маска телефону: +380 (XX) XXX-XX-XX --- */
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

  /* --- привітання за часом доби (раз за сесію) --- */
  if (!reduce) {
    var greeted = false;
    try { greeted = sessionStorage.getItem('greeted') === '1'; sessionStorage.setItem('greeted', '1'); } catch (e) {}
    if (!greeted) {
      setTimeout(function () {
        if (calm) return;
        var hr = new Date().getHours();
        var g = hr < 5 ? 'Доброї ночі' : hr < 12 ? 'Доброго ранку' : hr < 18 ? 'Доброго дня' : 'Доброго вечора';
        flash('<span class="av">👋</span><span><b>' + g + '!</b><small>Знайди добру справу сьогодні 💙</small></span>', 4500);
      }, 1800);
    }
  }

  /* --- сніг узимку (грудень–січень), вимикається посиланням у футері --- */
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

  /* --- модальні вікна: Esc і клік поза вікном закривають --- */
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

  /* --- online / offline --- */
  addEventListener('offline', function () { flash('<span class="av av--navy">📡</span><span><b>Немає інтернету</b><small>Деякі дані можуть не завантажитись</small></span>', 5000); });
  addEventListener('online', function () { flash('<span class="av av--green">✓</span><span><b>Зʼєднання відновлено</b><small>Все працює 💙</small></span>', 3000); });

  /* --- заголовок вкладки, коли користувач пішов --- */
  var baseTitle = doc.title;
  doc.addEventListener('visibilitychange', function () {
    if (doc.hidden) { baseTitle = doc.title; doc.title = '💙 Повертайся — тебе чекають!'; }
    else doc.title = baseTitle;
  });

  /* --- lazy-завантаження картинок (крім шапки та hero) --- */
  function lazyImgs() {
    $$('img:not([loading])').forEach(function (i) { if (!i.closest('header, .hero-box, .brand-logo')) i.loading = 'lazy'; });
  }
  lazyImgs();
  var lz = new MutationObserver(lazyImgs);
  DYNAMIC_IDS.forEach(function (id) { var c = doc.getElementById(id); if (c) lz.observe(c, { childList: true }); });

  /* ======================================================================
     11б. НОВЕ: заміна сердечок у декорі, годинник/відлік, підказка «гортай»,
          серія днів, досягнення «Дослідник», пропуск до змісту, кубик «трясеться»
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

  /* сердечка в декорі (бульбашки та фонові «heart») -> квіточки й зірочки */
  var DECO = ['✿', '✦', '❀', '★'];
  $$('.bubbles i, .bg-layer .heart').forEach(function (n) { if (/♥/.test(n.textContent)) n.textContent = pick(DECO); });

  /* годинник Вінниці + відлік до Нового року (у грудні) */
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

  /* підказка «Гортай ↓» зникає після прокрутки */
  var hint = el('div', 'scroll-hint', '<span>Гортай</span><i>↓</i>');
  hint.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(hint);
  addEventListener('scroll', function () { hint.classList.toggle('hide', scrollY > 80); }, { passive: true });

  /* серія днів поспіль */
  var todayStr = new Date().toDateString(), lastVisit = store('lastVisit'), streak = parseInt(store('streak') || '0', 10) || 0;
  if (lastVisit !== todayStr) {
    streak = (lastVisit === new Date(Date.now() - 864e5).toDateString()) ? streak + 1 : 1;
    store('streak', String(streak));
    store('lastVisit', todayStr);
    if (streak > 1) setTimeout(function () {
      if (!calm) flash('<span class="av">🔥</span><span><b>' + streak + ' дн. поспіль!</b><small>Не перериваймо серію 🌻</small></span>', 5000);
    }, 6600);
  }

  /* досягнення «Дослідник»: відвідано 5 різних розділів */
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

  /* «Перейти до змісту» для клавіатури */
  var skip = el('a', 'skip-link', 'Перейти до вмісту');
  skip.href = '#';
  skip.onclick = function (e) {
    e.preventDefault();
    var v = $('.screen-view.active');
    if (v) { v.setAttribute('tabindex', '-1'); v.focus({ preventScroll: true }); v.scrollIntoView(); }
  };
  doc.body.insertBefore(skip, doc.body.firstChild);

  /* кубик 🎲 час від часу «трясеться», щоб його помітили */
  if (!reduce) setInterval(function () {
    if (calm || !deedCard.hidden) return;
    deedBtn.classList.add('wiggle');
    setTimeout(function () { deedBtn.classList.remove('wiggle'); }, 950);
  }, 18000);
})();
