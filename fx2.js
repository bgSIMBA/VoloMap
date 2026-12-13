/* VOLOMAP — fx2.js (виправлена версія). Підключати ПІСЛЯ index.js.
   Сам підключає fx2.css і змінний шрифт Nunito. */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function el(tag, cls, inner) { var e = doc.createElement(tag); if (cls) e.className = cls; if (inner) e.innerHTML = inner; return e; }
  function calm() { return html.classList.contains('calm'); }
  if (!reduce) html.classList.add('fx2');

  /* 0. Стилі */
  function addCss(href) { var l = el('link'); l.rel = 'stylesheet'; l.href = href; doc.head.appendChild(l); return l; }
  addCss('https://fonts.googleapis.com/css2?family=Nunito:wght@400..1000&display=swap');
  var css = $('link[href="fx2.css"]') || addCss('fx2.css');
  var fix = el('style');
  fix.textContent =
    '.brand-logo:hover .brand-icon-box{animation:fxWiggle .7s ease}' +
    '.brand-logo:hover .brand-icon-box svg{animation:logoIn .9s cubic-bezier(.3,1.6,.5,1) .15s backwards}' +
    '.h-card::before{background:radial-gradient(260px circle at var(--mx,50%) var(--my,50%),rgba(234,86,64,.12),transparent 62%)}';
  doc.head.appendChild(fix);

  /* 1. Анімований логотип */
  fetch('logo-icon.svg').then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
    var svg = t && $('svg', el('div', '', t));
    if (!svg) return;
    $$('script, metadata', svg).forEach(function (n) { n.remove(); });
    $$('.brand-icon-box img, .footer-logo img').forEach(function (img) {
      var s = svg.cloneNode(true);
      s.setAttribute('class', 'logo-svg');
      s.setAttribute('role', 'img');
      s.setAttribute('aria-label', 'VOLOMAP');
      if (img.getAttribute('style')) s.setAttribute('style', img.getAttribute('style'));
      var heart = $('path[fill="#EA5640"], path[fill="#ea5640"]', s);
      if (heart) heart.classList.add('logo-heart');
      img.replaceWith(s);
    });
  }).catch(function () {});

  /* 2. Заставка стискається в логотип */
  function watchWelcome(w) {
    var mo = new MutationObserver(function () {
      if (!w.classList.contains('out')) return;
      var lg = $('.brand-logo .brand-icon-box') || $('.brand-logo');
      if (lg) {
        var r = lg.getBoundingClientRect();
        w.style.setProperty('--cx', (r.left + r.width / 2) + 'px');
        w.style.setProperty('--cy', (r.top + r.height / 2) + 'px');
      }
      mo.disconnect();
    });
    mo.observe(w, { attributes: true, attributeFilter: ['class'] });
  }
  if ($('.welcome')) watchWelcome($('.welcome'));
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.classList && n.classList.contains('welcome')) watchWelcome(n);
      });
    });
  }).observe(doc.body, { childList: true });

  /* 3. Гортання сторінки */
  var LABELS = {
    'screen-home': 'Головна', 'screen-map': 'Мапа ініціатив', 'screen-detail': 'Ініціатива', 'screen-apply': 'Подати заявку',
    'screen-bonuses': 'Бонуси', 'screen-cabinet': 'Особистий кабінет', 'screen-sponsors': 'Спонсори', 'screen-about': 'Про нас',
    'screen-register': 'Стати волонтером', 'screen-login': 'Вхід', 'screen-contact': 'Зв’язатися з нами'
  };
  var ORDER = Object.keys(LABELS), busy = false;

  function flip(dir, label, mid) {
    var box = el('div', 'flip'), sheet = el('div', 'flip__sheet');
    sheet.style.transformOrigin = dir > 0 ? 'left center' : 'right center';
    sheet.innerHTML = '<span class="flip__label"><i>' + (dir > 0 ? '→' : '←') + '</i>' + label + '</span><i class="flip__shade"></i>';
    box.appendChild(sheet);
    doc.body.appendChild(box);
    var sign = dir > 0 ? -1 : 1, lab = $('.flip__label', sheet), shade = $('.flip__shade', sheet);
    sheet.animate(
      [{ opacity: 0, transform: 'rotateY(' + (-sign * 16) + 'deg)' }, { opacity: 1, transform: 'rotateY(0deg)' }],
      { duration: 260, easing: 'ease-out', fill: 'forwards' }
    ).onfinish = function () {
      mid();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          var turn = sheet.animate(
            [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(' + (sign * 180) + 'deg)' }],
            { duration: 780, easing: 'cubic-bezier(.62,0,.22,1)', fill: 'forwards' });
          lab.animate([{ opacity: 1 }, { opacity: 0, offset: .35 }, { opacity: 0 }], { duration: 780, fill: 'forwards' });
          shade.animate([{ opacity: 0 }, { opacity: .6, offset: .5 }, { opacity: 0 }], { duration: 780 });
          turn.onfinish = function () { box.remove(); busy = false; };
        });
      });
    };
    setTimeout(function () { if (box.parentNode) { box.remove(); busy = false; } }, 3200);
  }

  var origNav = window.navigateTo;
  if (typeof origNav === 'function') {
    window.navigateTo = function (id) {
      var cur = $('.screen-view.active'), self = this, args = arguments;
      if (!cur || !id || cur.id === id || busy || reduce || calm() || doc.hidden || $('.welcome') || !doc.getElementById(id)) {
        return origNav.apply(self, args);
      }
      busy = true;
      var dir = ORDER.indexOf(id) >= ORDER.indexOf(cur.id) ? 1 : -1;
      flip(dir, LABELS[id] || '', function () { origNav.apply(self, args); scrollTo({ top: 0, behavior: 'instant' }); });
    };
  }

  /* 4. Ковзна смужка в меню */
  var nav = $('header nav');
  if (nav) {
    var pill = el('i', 'nav-pill');
    nav.appendChild(pill);
    var place = function (a) {
      if (!a) { pill.style.opacity = 0; return; }
      pill.style.left = a.offsetLeft + 'px';
      pill.style.width = a.offsetWidth + 'px';
      pill.style.top = (a.offsetTop + a.offsetHeight + 3) + 'px';
      pill.style.opacity = '';
    };
    var sync = function () { place($('a.active', nav)); };
    sync();
    setTimeout(sync, 400);
    css.addEventListener('load', sync);
    addEventListener('resize', sync);
    if (doc.fonts) doc.fonts.ready.then(sync);
    new MutationObserver(function (ms) {
      if (ms.some(function (m) { return m.target !== pill; })) sync();
    }).observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'] });
    $$('a', nav).forEach(function (a) {
      a.addEventListener('mouseenter', function () { place(a); pill.classList.add('hover'); });
      a.addEventListener('mouseleave', function () { sync(); pill.classList.remove('hover'); });
    });
  }

  /* 5. Заголовок зі змінним шрифтом і 3D-мапа */
  var h1 = $('.hero-h1'), letters = [];
  function lockLines() {
    if (!h1.offsetWidth) return;
    $$('br.vf-br', h1).forEach(function (b) { b.remove(); });
    h1.style.whiteSpace = '';
    var ws = $$('.fx-w', h1), tops = ws.map(function (w) { return w.offsetTop; });
    ws.forEach(function (w, i) {
      if (i && tops[i] > tops[i - 1] + 4) w.parentNode.insertBefore(el('br', 'vf-br'), w);
    });
    h1.style.whiteSpace = 'nowrap';
  }
  function splitHero() {
    var i = 0, ws = $$('.fx-w', h1);
    if (!ws.length) return;
    ws.forEach(function (w) {
      var t = w.textContent;
      w.textContent = '';
      Array.from(t).forEach(function (ch) {
        var s = el('span', 'vfl');
        s.style.setProperty('--i', i++);
        s.textContent = ch;
        w.appendChild(s);
      });
    });
    letters = $$('.vfl', h1);
    lockLines();
    var rt, home = $('#screen-home');
    addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(lockLines, 200); });
    if (home) new MutationObserver(lockLines).observe(home, { attributes: true, attributeFilter: ['class'] });
    if (doc.fonts) doc.fonts.ready.then(lockLines);
  }
  if (h1 && !reduce) {
    setTimeout(splitHero, 60);
    var hb = $('.hero-box');
    if (fine && hb) {
      var mx = 0, my = 0, raf = 0;
      var upd = function () {
        raf = 0;
        letters.forEach(function (l) {
          var r = l.getBoundingClientRect();
          var d = Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2));
          l.style.fontVariationSettings = "'wght' " + Math.round(760 + 240 * Math.max(0, 1 - d / 170));
        });
      };
      hb.addEventListener('mousemove', function (e) {
        if (calm() || !letters.length) return;
        h1.classList.add('vf-live');
        mx = e.clientX; my = e.clientY;
        if (!raf) raf = requestAnimationFrame(upd);
      });
      hb.addEventListener('mouseleave', function () {
        h1.classList.remove('vf-live');
        letters.forEach(function (l) { l.style.fontVariationSettings = ''; });
      });
    }
  }

  var hm = $('.hero-map-decor'), mc = $('#hero-map-container');
  if (hm && mc && fine && !reduce) {
    hm.addEventListener('mousemove', function (e) {
      if (calm()) return;
      var r = hm.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      mc.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      mc.style.setProperty('--rx', (-y * 14).toFixed(2) + 'deg');
    });
    hm.addEventListener('mouseleave', function () { mc.style.setProperty('--ry', '0deg'); mc.style.setProperty('--rx', '0deg'); });
  }

  /* 7. Курсор-кільце */
  if (fine && !reduce) {
    var ring = el('div', 'cursor-ring');
    ring.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(ring);
    var tx = -100, ty = -100, rx = -100, ry = -100;
    doc.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      ring.classList.add('show');
      ring.classList.toggle('on', !!(e.target.closest && e.target.closest('a, button, [onclick], summary, label, select, .h-card, .card-v, .discount-card')));
    }, { passive: true });
    doc.addEventListener('mouseleave', function () { ring.classList.remove('show'); });
    doc.addEventListener('mousedown', function () { ring.classList.add('down'); });
    doc.addEventListener('mouseup', function () { ring.classList.remove('down'); });
    (function loop() {
      requestAnimationFrame(loop);
      if (calm()) return;
      rx += (tx - rx) * .22;
      ry += (ty - ry) * .22;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
    })();
  }

  /* 8. 3D-монета */
  $$('.bonus-balance-card').forEach(function (card) {
    var coin = el('div', 'coin3d', '<div class="coin3d__in"><i class="coin3d__f">♥</i><i class="coin3d__f coin3d__b">VM</i></div>');
    coin.title = 'Натисни — крутнеться!';
    coin.onclick = function () {
      coin.classList.remove('flipping'); void coin.offsetWidth; coin.classList.add('flipping');
    };
    card.appendChild(coin);
  });

  /* 9. 3D-нахил карток */
  if (fine && !reduce) {
    var card = null, tr = 0, last = null;
    var tilt = function () {
      tr = 0;
      if (!last || calm()) return;
      var c = last.target.closest && last.target.closest('.h-card:not(.faq-item):not(.level-strip):not(.rank-list):not(.calc)');
      if (card && card !== c) { card.classList.remove('tilting'); card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); }
      card = c;
      if (!c) return;
      var r = c.getBoundingClientRect(), x = (last.clientX - r.left) / r.width, y = (last.clientY - r.top) / r.height;
      c.classList.add('tilting');
      c.style.setProperty('--rx', ((.5 - y) * 8).toFixed(2) + 'deg');
      c.style.setProperty('--ry', ((x - .5) * 10).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    };
    doc.addEventListener('mousemove', function (e) { last = e; if (!tr) tr = requestAnimationFrame(tilt); }, { passive: true });
  }

  /* 10. Заголовки «розшифровуються» */
  if (!reduce && 'IntersectionObserver' in window) {
    var CH = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЮЯабвгдежзиклмнопрстуфхцчшщюя';
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        sio.unobserve(e.target);
        if (calm()) return;
        var node = e.target, final = node.textContent, n = final.length, t0 = null;
        (function step(ts) {
          t0 = t0 || ts;
          var p = Math.min((ts - t0) / 700, 1), out = '';
          for (var i = 0; i < n; i++) {
            var c = final.charAt(i);
            out += (c === ' ' || i < p * n) ? c : CH.charAt((Math.random() * CH.length) | 0);
          }
          node.textContent = p < 1 ? out : final;
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    }, { threshold: .6 });
    $$('.home-section__title').forEach(function (t) { sio.observe(t); });
  }

  /* 11. Стрічка нахиляється при прокрутці */
  var tk = $('.ticker');
  if (tk && !reduce) {
    var lastY = scrollY, sk = 0, tg = 0;
    addEventListener('scroll', function () {
      tg = Math.max(-8, Math.min(8, (scrollY - lastY) * .35));
      lastY = scrollY;
    }, { passive: true });
    (function loop() {
      requestAnimationFrame(loop);
      if (calm()) return;
      sk += (tg - sk) * .15;
      tg *= .9;
      tk.style.transform = Math.abs(sk) < .02 ? '' : 'skewX(' + (-sk).toFixed(2) + 'deg)';
    })();
  }
})();
