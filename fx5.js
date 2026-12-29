/* ==========================================================================
   VOLOMAP — fx5.js  (підключати ПІСЛЯ index.js і fx2.js)
   1  Автоперемикач «Легкий режим»: стежить за FPS і вимикає важкі ефекти, якщо сайт лагає
   2  М'яке конфеті (чистий canvas, без бібліотек) замість ракет і феєрверків
   3  «Світловий промінь» навколо чисел (canvas, зупиняється поза екраном)
   4  Секція «3D-моделі»: кубик, серце, глобус, монети (перетягни, щоб покрутити)
   API:  VoloConfetti.rain()  — м'який дощ згори
         VoloConfetti.sides() — м'яко з боків
         VoloConfetti.mix()   — і те, і інше
   ========================================================================== */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function el(tag, cls, inner) { var e = doc.createElement(tag); if (cls) e.className = cls; if (inner) e.innerHTML = inner; return e; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function calm() { return html.classList.contains('calm'); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

  /* ======================================================================
     1. ЛЕГКИЙ РЕЖИМ + СТОРОЖ FPS
     ====================================================================== */
  var footerLinks = $('.footer-links');
  var liteLink = el('a');
  function setLite(on, save) {
    html.classList.toggle('lite', on);
    liteLink.textContent = on ? '⚡ Повні ефекти' : '⚡ Легкий режим';
    if (save) store('volo_lite', on ? '1' : '0');
  }
  if (footerLinks) footerLinks.appendChild(liteLink);
  liteLink.onclick = function () { setLite(!html.classList.contains('lite'), true); };
  setLite(store('volo_lite') === '1', false);

  (function governor() {
    var frames = 0, t0 = 0, strikes = 0, warm = performance.now() + 5000;   // перші 5 с не міряємо (заставка, завантаження)
    function tick(t) {
      requestAnimationFrame(tick);
      if (doc.hidden) { t0 = 0; frames = 0; return; }
      if (t < warm) return;
      if (!t0) { t0 = t; frames = 0; return; }
      frames++;
      if (t - t0 < 2000) return;
      var fps = frames * 1000 / (t - t0);
      t0 = t; frames = 0;
      strikes = fps < 38 ? strikes + 1 : Math.max(0, strikes - 1);
      if (strikes >= 2 && !html.classList.contains('lite')) setLite(true, false);          // перший ступінь: легкий режим
      else if (strikes >= 5 && !calm()) {                                                      // другий ступінь: спокійний режим
        var cl = $$('.footer-links a').filter(function (a) { return /Спокійний/.test(a.textContent); })[0];
        if (cl) cl.click();
      }
    }
    requestAnimationFrame(tick);
  })();

  /* ======================================================================
     2. М'ЯКЕ КОНФЕТІ (canvas, ~140 частинок, зникає за 4–5 секунд)
        - падає з легким похитуванням і опором повітря
        - обертання в «3D»: частинка перевертається (cos нахилу)
        - форми: прямокутники, кружечки, стрічки
     ====================================================================== */
  window.VoloConfetti = (function () {
    var cv, ctx, W, H, dpr, parts = [], raf = 0, last = 0, spawnUntil = 0, acc = 0, mode = 'top', rate = 70, MAX = 160;
    var COLORS = ['#f7c948', '#fff6d6', '#ffd6e0', '#bfe3ff', '#cdf2dc', '#ffe0b3', '#c9b6ff', '#ea5640', '#5a82c8'];
    var SHAPES = ['rect', 'rect', 'circle', 'ribbon'];

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function ensure() {
      if (cv) return true;
      cv = el('canvas', 'vc-canvas');
      cv.setAttribute('aria-hidden', 'true');
      ctx = cv.getContext('2d');
      if (!ctx) { cv = null; return false; }
      doc.body.appendChild(cv);
      resize();
      addEventListener('resize', resize);
      return true;
    }
    function make(x, y, vx, vy) {
      var c = pick(COLORS);
      return { x: x, y: y, vx: vx, vy: vy, w: rnd(6, 11), h: rnd(9, 16), r: rnd(3, 5), shape: pick(SHAPES), c: c,
        light: c === '#fff6d6' || c === '#ffe0b3' || c === '#cdf2dc' || c === '#bfe3ff',
        rot: rnd(0, 6.28), vr: rnd(-.04, .04), tilt: rnd(0, 6.28), vt: rnd(.03, .07), ph: rnd(0, 6.28), pf: rnd(.0015, .003),
        amp: rnd(.25, .8), age: 0, life: rnd(3800, 5200) };
    }
    function spawn(n) {
      for (var i = 0; i < n && parts.length < MAX; i++) {
        var side = mode === 'sides' || (mode === 'mix' && Math.random() < .35);
        if (side) {
          var left = Math.random() < .5;
          parts.push(make(left ? -10 : W + 10, rnd(H * .08, H * .38), (left ? 1 : -1) * rnd(1.6, 3.2), rnd(-1.2, .2)));
        } else {
          parts.push(make(rnd(0, W), rnd(-40, -10), rnd(-.25, .25), rnd(.3, 1)));
        }
      }
    }
    function draw(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.tilt));          // «перевертання» у 3D-площині
      ctx.fillStyle = p.c;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        if (p.light) { ctx.strokeStyle = 'rgba(27,42,71,.14)'; ctx.lineWidth = 1; ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      } else if (p.shape === 'circle') {
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.283); ctx.fill();
      } else {
        ctx.strokeStyle = p.c; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-4.5, -6, 0, 0); ctx.quadraticCurveTo(4.5, 6, 9, 0); ctx.stroke();
      }
      ctx.restore();
    }
    function frame(ts) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(ts - last, 40); last = ts;
      var k = dt / 16.667;
      if (ts < spawnUntil) { acc += rate * dt / 1000; var n = acc | 0; if (n) { acc -= n; spawn(n); } }
      ctx.clearRect(0, 0, W, H);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.age += dt;
        if (p.age >= p.life || p.y > H + 40) { parts.splice(i, 1); continue; }
        p.vy = Math.min(p.vy + .028 * k, 1.5);                  // м'яка гравітація + гранична швидкість (опір повітря)
        p.vx *= Math.pow(.985, k);
        p.ph += p.pf * dt;
        p.x += (p.vx + Math.sin(p.ph * 60) * p.amp * .6) * k;  // похитування
        p.y += p.vy * k;
        p.rot += p.vr * k;
        p.tilt += p.vt * k;
        var fade = p.age > p.life - 1000 ? (p.life - p.age) / 1000 : 1;
        ctx.globalAlpha = fade < 0 ? 0 : fade;
        draw(p);
      }
      ctx.globalAlpha = 1;
      if (!parts.length && ts >= spawnUntil) {                  // усе зникло — прибираємо canvas, процесор спить
        cancelAnimationFrame(raf); raf = 0;
        removeEventListener('resize', resize);
        cv.remove(); cv = null;
      }
    }
    function start(m, ms, r) {
      if (reduce || calm() || html.classList.contains('lite') && m === 'mix') return;
      if (!ensure()) return;
      mode = m; rate = r || 70;
      spawnUntil = performance.now() + (ms || 2200);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    return {
      rain: function () { start('top', 2200, 70); },
      sides: function () { start('sides', 1600, 60); },
      mix: function () { start('mix', 2400, 80); }
    };
  })();

  /* Усі старі «конфеті-ракети» з index.js (емодзі 🚀⭐✨) замінюємо на м'яке конфеті */
  var cq = 0;
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType === 1 && n.classList && (n.classList.contains('confetti') || n.classList.contains('rocket-fly'))) {
          n.remove();
          if (n.classList.contains('confetti') && !cq) { cq = setTimeout(function () { cq = 0; }, 1000); window.VoloConfetti.rain(); }
        }
      });
    });
  }).observe(doc.body, { childList: true });

  /* кнопка у футері: 🚀 → 🎉, клік дає м'яке конфеті з боків */
  var hbIco = $('.heart-btn .hb-ico');
  if (hbIco) {
    hbIco.textContent = '🎉';
    var hb = hbIco.closest('.heart-btn');
    hb.title = 'Святкове конфеті — дякуємо за підтримку!';
    hb.setAttribute('aria-label', 'Запустити конфеті');
    hb.addEventListener('click', function () { window.VoloConfetti.sides(); });
  }
  if (footerLinks) {
    var cl = el('a', '', '🎊 Конфеті');
    cl.onclick = function () { window.VoloConfetti.mix(); };
    footerLinks.appendChild(cl);
  }

  /* ======================================================================
     3. «СВІТЛОВИЙ ПРОМІНЬ» (canvas): промені крутяться й тягнуться за курсором
        Використання: <span data-lightburst>Текст</span>  або  LightBurst(елемент, {rays: 14})
     ====================================================================== */
  function LightBurst(node, opts) {
    if (!node || node.__lb) return;
    node.__lb = true;
    opts = opts || {};
    var rays = opts.rays || 14, spread = opts.spread || .6, rgb = opts.color || '255,214,120';
    node.classList.add('lb');
    var cv = el('canvas', 'lb__cv'), ctx = cv.getContext('2d');
    if (!ctx) return;
    node.insertBefore(cv, node.firstChild);
    var w = 0, h = 0, pad = 0, dpr = Math.min(devicePixelRatio || 1, 1.5), tx = 0, ty = 0, cx = 0, cy = 0, visible = false, last = 0, rafId = 0;

    function size() {
      var r = node.getBoundingClientRect();
      pad = Math.max(r.width, r.height) * .9;
      w = r.width + pad * 2; h = r.height + pad * 2;
      cv.style.left = -pad + 'px'; cv.style.top = -pad + 'px';
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function frame(t) {
      rafId = requestAnimationFrame(frame);
      if (!visible || calm() || html.classList.contains('lite') || t - last < 33) return;   // 30 к/с, поза екраном — спимо
      last = t;
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      var ox = w / 2 + cx, oy = h / 2 + cy, R = Math.max(w, h) * .55;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < rays; i++) {
        var a = t * .00012 + i * 6.2832 / rays;
        var wedge = 6.2832 / rays * spread * (.55 + .45 * Math.sin(t * .0011 + i * 1.7));
        var len = R * (.6 + .4 * Math.sin(t * .0007 + i * 2.3));
        var g = ctx.createRadialGradient(ox, oy, 0, ox, oy, len);
        g.addColorStop(0, 'rgba(' + rgb + ',.55)');
        g.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(a - wedge / 2) * len, oy + Math.sin(a - wedge / 2) * len);
        ctx.lineTo(ox + Math.cos(a + wedge / 2) * len, oy + Math.sin(a + wedge / 2) * len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    size();
    addEventListener('resize', size);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(size);
    if (opts.pointer !== false && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var host = node.closest('.impact, .bonus-balance-card') || node;
      host.addEventListener('mousemove', function (e) {
        var r = node.getBoundingClientRect();
        tx = Math.max(-60, Math.min(60, (e.clientX - (r.left + r.width / 2)) * .25));
        ty = Math.max(-40, Math.min(40, (e.clientY - (r.top + r.height / 2)) * .25));
      }, { passive: true });
      host.addEventListener('mouseleave', function () { tx = ty = 0; });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(node);
    else visible = true;
    if (!reduce) rafId = requestAnimationFrame(frame);
  }
  window.LightBurst = LightBurst;
  $$('[data-lightburst], .impact__number, .bonus-balance-val').forEach(function (n) { LightBurst(n); });

  /* ======================================================================
     4. 3D-МОДЕЛІ (чистий CSS-3D; обертання — transform, без перерахунку розмітки)
     ====================================================================== */
  var anchor = $('.impact');
  anchor = anchor && anchor.closest('.home-section');
  if (anchor && !$('.m3d-grid')) {
    /* серце з 13 шарів: темніші ззаду, світліші спереду — з'являється «товщина» */
    var HEART = 'M50 86C10 56 0 36 0 22 0 9 10 0 24 0c9 0 20 5 26 14C56 5 67 0 76 0 90 0 100 9 100 22c0 14-10 34-50 64z';
    function mix(a, b, t) { return Math.round(a + (b - a) * t); }
    var hearts = '';
    for (var i = 0; i < 13; i++) {
      var t = i / 12, col = 'rgb(' + mix(150, 255, t) + ',' + mix(32, 140, t) + ',' + mix(24, 96, t) + ')';
      hearts += '<svg viewBox="0 0 100 88" style="transform:translateZ(' + ((i - 6) * 3) + 'px)"><path d="' + HEART + '" fill="' + col + '"' + (i === 12 ? ' stroke="rgba(255,255,255,.7)" stroke-width="2"' : '') + '/></svg>';
    }
    var cube = [['🧺', 'РЕЧІ'], ['🤝', 'ДОПОМОГА'], ['🎁', 'БОНУСИ'], ['📍', 'МАПА'], ['💬', 'ПІДТРИМКА'], ['🌳', 'ЕКОЛОГІЯ']]
      .map(function (c) { return '<div class="cube__f"><i>' + c[0] + '</i><b>' + c[1] + '</b></div>'; }).join('');
    var meridians = [0, 30, 60, 90, 120, 150].map(function (r) { return '<div class="globe3d__c" style="--r:' + r + 'deg"></div>'; }).join('');
    var coins = '';
    for (var k = 0; k < 7; k++) coins += '<div class="stack3d__coin" style="--i:' + k + '">' + (k === 6 ? '♥' : '') + '</div>';

    var MODELS = [
      { t: 'Кубик напрямків', d: 'Шість видів допомоги', body: '<div class="m3d__idle">' + cube + '</div>' },
      { t: 'Серце волонтерів', d: 'Добро має об’єм', body: '<div class="m3d__idle"><div class="heart3d">' + hearts + '</div></div>' },
      { t: 'Мережа добра', d: 'Від Вінниці — у весь світ', body: '<div class="m3d__idle"><div class="globe3d">' + meridians + '<div class="globe3d__eq"></div><div class="globe3d__core"></div><div class="globe3d__orb"><div class="globe3d__sat"><i></i></div></div></div></div>' },
      { t: 'Монети бонусів', d: 'Обмінюй години на знижки', body: '<div class="m3d__idle no-idle"><div class="stack3d"><div class="stack3d__spin">' + coins + '</div></div></div>' }
    ];

    var sec = el('div', 'home-section');
    sec.innerHTML = '<div class="home-section__head"><h2 class="home-section__title">3D-моделі</h2><span class="home-section__link" style="cursor:default">Потягни, щоб покрутити ↻</span></div><div class="m3d-grid"></div>';
    var grid = $('.m3d-grid', sec);
    MODELS.forEach(function (m) {
      var card = el('div', 'h-card m3d-card',
        '<div class="m3d-stage" role="img" aria-label="' + m.t + '"><div class="m3d__drag">' + m.body + '</div></div><h3>' + m.t + '</h3><p>' + m.d + '</p>');
      grid.appendChild(card);
      drag($('.m3d-stage', card), $('.m3d__drag', card));
    });
    anchor.parentNode.insertBefore(sec, anchor);
  }

  /* перетягування: обертаємо лише один елемент (transform), після відпускання — інерція */
  function drag(stage, node) {
    var rx = -18, ry = 28, vx = 0, vy = 0, down = false, lx = 0, ly = 0, raf = 0;
    function apply() { node.style.transform = 'rotateX(' + rx.toFixed(1) + 'deg) rotateY(' + ry.toFixed(1) + 'deg)'; }
    function inertia() {
      vx *= .94; vy *= .94;
      ry += vx; rx = Math.max(-80, Math.min(80, rx + vy));
      apply();
      raf = (Math.abs(vx) + Math.abs(vy) > .05 && !down) ? requestAnimationFrame(inertia) : 0;
    }
    stage.addEventListener('pointerdown', function (e) {
      down = true; lx = e.clientX; ly = e.clientY; vx = vy = 0;
      stage.classList.add('grab');
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - lx, dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      vx = dx * .6; vy = -dy * .6;
      ry += vx; rx = Math.max(-80, Math.min(80, rx + vy));
      apply();
    });
    function up() {
      if (!down) return;
      down = false;
      stage.classList.remove('grab');
      if (!raf) raf = requestAnimationFrame(inertia);
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { stage.classList.toggle('paused', !es[0].isIntersecting); }).observe(stage);
    }
    apply();
  }
})();
