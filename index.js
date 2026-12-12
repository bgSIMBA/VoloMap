/* VOLOMAP — index.js (ефекти)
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


/* ---------- Зум мапи на головній ---------- */
(function () {
  'use strict';
  var wrap = document.querySelector('.hero-map-decor');
  var el = document.getElementById('hero-map-container');
  if (!wrap || !el) return;
  function map() { return typeof heroMap !== 'undefined' ? heroMap : null; }

  var box = document.createElement('div');
  box.className = 'map-zoom';
  [['+', 'Наблизити', function (m) { m.zoomIn(); }],
   ['−', 'Віддалити', function (m) { m.zoomOut(); }],
   ['➤', 'До центру Вінниці', function (m) { m.flyTo([49.2331, 28.4682], 12); }]
  ].forEach(function (d) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = d[0];
    b.title = d[1];
    b.setAttribute('aria-label', d[1]);
    b.onclick = function () { if (map()) d[2](map()); };
    box.appendChild(b);
  });
  wrap.appendChild(box);

  /* коліщатко зумить лише після кліку по мапі, щоб не заважати гортати сторінку */
  el.addEventListener('click', function () { if (map()) map().scrollWheelZoom.enable(); });
  el.addEventListener('mouseleave', function () { if (map()) map().scrollWheelZoom.disable(); });
})();

/* ---------- «Яку добру справу зробити сьогодні?» ---------- */
(function () {
  'use strict';
  var DEEDS = [
    ['🧺', 'Принеси теплі речі', 'Збір речей'],
    ['🥫', 'Збери продуктовий набір', 'Продукти'],
    ['🤝', 'Допоможи літній людині', 'Допомога людям'],
    ['💬', 'Підтримай того, кому важко', 'Психологічна підтримка'],
    ['🌳', 'Прибери парк разом з іншими', 'Екологія']
  ];
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'deed-btn';
  btn.textContent = '🎲';
  btn.title = 'Добра справа дня';
  var card = document.createElement('div');
  card.className = 'deed-card';
  card.hidden = true;
  card.innerHTML = '<small>Твоя добра справа</small><div class="deed-icon"></div><div class="deed-text"></div><button type="button" class="btn-coral">Знайти на мапі →</button>';
  document.body.appendChild(card);
  document.body.appendChild(btn);

  var current = DEEDS[0], timer;
  function show(d) {
    current = d;
    card.querySelector('.deed-icon').textContent = d[0];
    card.querySelector('.deed-text').textContent = d[1];
  }
  function spin(n) {
    show(DEEDS[(DEEDS.indexOf(current) + 1 + (Math.random() * 4 | 0)) % DEEDS.length]);
    if (n > 0) timer = setTimeout(function () { spin(n - 1); }, 60 + (14 - n) * 14);
    else card.classList.add('deed-done');
  }
  btn.onclick = function () {
    clearTimeout(timer);
    card.hidden = false;
    card.classList.remove('deed-done');
    spin(14);
  };
  card.querySelector('.btn-coral').onclick = function () {
    card.hidden = true;
    navigateTo('screen-map');
    chooseCategory(current[2]);
  };
  document.addEventListener('click', function (e) {
    if (!card.contains(e.target) && e.target !== btn) card.hidden = true;
  });
})();

/* ---------- Жива мережа волонтерів на фоні ---------- */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var c = document.createElement('canvas');
  c.className = 'net-bg';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  var x = c.getContext('2d'), w, h, dots, mouse = { x: -999, y: -999 };

  function resize() {
    var r = window.devicePixelRatio || 1;
    w = window.innerWidth;
    h = window.innerHeight;
    c.width = w * r;
    c.height = h * r;
    x.setTransform(r, 0, 0, r, 0, 0);
    dots = [];
    for (var i = 0, n = Math.min(70, w * h / 20000); i < n; i++) {
      dots.push({ x: Math.random() * w, y: Math.random() * h, dx: Math.random() * .5 - .25, dy: Math.random() * .5 - .25 });
    }
  }
  function line(a, b, max, rgb, strength) {
    var d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > max) return;
    x.strokeStyle = 'rgba(' + rgb + ',' + (1 - d / max) * strength + ')';
    x.beginPath();
    x.moveTo(a.x, a.y);
    x.lineTo(b.x, b.y);
    x.stroke();
  }
  function frame() {
    x.clearRect(0, 0, w, h);
    x.font = '14px sans-serif';
    dots.forEach(function (p, i) {
      p.x = (p.x + p.dx + w) % w;
      p.y = (p.y + p.dy + h) % h;
      for (var j = i + 1; j < dots.length; j++) line(p, dots[j], 130, '90,130,200', .35);
      line(p, mouse, 180, '234,86,64', .7);
      if (i % 7 === 0) {
        x.fillStyle = 'rgba(234,86,64,.55)';
        x.fillText('♥\uFE0E', p.x - 5, p.y + 5);
      } else {
        x.fillStyle = 'rgba(27,42,71,.25)';
        x.beginPath();
        x.arc(p.x, p.y, 2.2, 0, 7);
        x.fill();
      }
    });
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', resize);
  document.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  resize();
  frame();
})();


/* ---------- Цікавинки на кожній вкладці ---------- */
(function () {
  'use strict';
  function $(s) { return document.querySelector(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; }

  /* ГОЛОВНА: стікери на мапі рухаються слідом за курсором */
  var hero = $('.hero-map-decor');
  if (hero) {
    var items = hero.querySelectorAll('.badge-pop, .glass');
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      items.forEach(function (it, i) {
        var d = 10 + (i % 3) * 8;
        it.style.transform = 'translate(' + (-x * d).toFixed(1) + 'px,' + (-y * d).toFixed(1) + 'px)';
      });
    });
    hero.addEventListener('mouseleave', function () { items.forEach(function (it) { it.style.transform = ''; }); });
  }

  /* МАПА: кнопка «Біля мене» */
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

  /* БОНУСИ: калькулятор (10 б. × години × складність, 1 бонус = 1 грн) */
  var grid = document.getElementById('discounts-public-grid');
  if (grid && grid.previousElementSibling) {
    var calc = el('div', 'h-card calc',
      '<div><b class="calc__t">🧮 Скільки бонусів я отримаю?</b><label class="calc__r">Годин волонтерства: <b id="calc-h">3</b><input type="range" id="calc-range" min="1" max="12" value="3"></label></div>' +
      '<div class="calc__d"><button type="button" data-m="1" class="on">Легко ×1</button><button type="button" data-m="1.5">Середньо ×1.5</button><button type="button" data-m="2">Складно ×2</button></div>' +
      '<div class="calc__out"><b id="calc-b">30</b><span>бонусів ≈ <i id="calc-uah" style="font-style:normal">30</i> ₴ знижки</span></div>');
    grid.parentNode.insertBefore(calc, grid.previousElementSibling);
    var mult = 1, range = calc.querySelector('#calc-range');
    var upd = function () {
      var n = Math.round(10 * range.value * mult), b = calc.querySelector('#calc-b');
      calc.querySelector('#calc-h').textContent = range.value;
      b.textContent = n;
      calc.querySelector('#calc-uah').textContent = n;
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    };
    range.addEventListener('input', upd);
    calc.querySelectorAll('.calc__d button').forEach(function (b) {
      b.onclick = function () {
        calc.querySelectorAll('.calc__d button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        mult = parseFloat(b.dataset.m);
        upd();
      };
    });
  }

  /* КАБІНЕТ: думка дня */
  var menu = $('.cab-nav-menu');
  if (menu) {
    var Q = ['Маленька допомога сьогодні — велика зміна завтра.', 'Добро не потребує причини, лише рук.', 'Одна година твого часу може змінити чийсь день.',
      'Разом ми сильніші, ніж здається.', 'Найкращий час допомогти — зараз.', 'Турбота починається з уваги до людей поруч.', 'Кожна ініціатива починається з однієї людини.'];
    menu.parentNode.appendChild(el('div', 'quote-day', '<small>💡 Думка дня</small><p>' + Q[Math.floor(Date.now() / 864e5) % Q.length] + '</p>'));
  }

  /* СПОНСОРИ: печатка з текстом по колу */
  var seal = $('#screen-sponsors .sponsors-layout > div:first-child > div:nth-child(2)');
  if (seal) {
    seal.classList.add('seal-wrap');
    seal.innerHTML = '<svg viewBox="0 0 120 120"><defs><path id="sealp" d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0"/></defs><text><textPath href="#sealp" textLength="290">ДЯКУЄМО • ЗА ПІДТРИМКУ •</textPath></text></svg><span>♥</span>';
  }

  /* ПРО НАС: числа «рахуються» при появі */
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var b = e.target, raw = b.__raw || (b.__raw = b.textContent), to = parseInt(raw.replace(/\D/g, ''), 10), t0 = null;
        var tail = raw.replace(/[\d\s\u00A0]/g, '');
        (function step(ts) {
          t0 = t0 || ts;
          var p = Math.min((ts - t0) / 1200, 1), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
          b.textContent = (p < 1 ? v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + tail : raw);
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    }, { threshold: .6 });
    document.querySelectorAll('#screen-about .values-cards-row > div:last-child b').forEach(function (b) { cio.observe(b); });
  }

  /* РЕЄСТРАЦІЯ: надійність пароля */
  var pw = document.getElementById('reg-password');
  if (pw) {
    var meter = el('div', 'pw-meter', '<span></span><span></span><span></span><span></span><em></em>');
    pw.parentNode.appendChild(meter);
    var L_ = ['', 'Слабкий', 'Середній', 'Хороший', 'Надійний'];
    pw.addEventListener('input', function () {
      var v = pw.value, s = 0;
      if (v.length >= 6) s++;
      if (v.length >= 10) s++;
      if (/\p{Ll}/u.test(v) && /\p{Lu}/u.test(v)) s++;
      if (/\d/.test(v) && /[^\p{L}\d\s]/u.test(v)) s++;
      meter.dataset.s = v ? s : 0;
      meter.querySelector('em').textContent = v ? L_[s] || 'Короткий' : '';
    });
  }

  /* КОНТАКТИ: лічильник символів */
  var ta = $('#screen-contact textarea');
  if (ta) {
    ta.maxLength = 500;
    var cc = el('small', 'char-count', '0 / 500');
    ta.parentNode.appendChild(cc);
    ta.addEventListener('input', function () { cc.textContent = ta.value.length + ' / 500'; });
  }
})();
