/* VOLOMAP — fx3.js: ракети й зірки. Підключати після fx2.js */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var STARS = ['✦', '★', '✧', '⭐'], COLORS = ['#ea5640', '#ff8c60', '#f5b82e', '#5a82c8'];
  function off() { return html.classList.contains('calm') || doc.hidden; }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function add(parent, cls, text) {
    var e = doc.createElement('i');
    e.className = cls;
    e.textContent = text || '';
    parent.appendChild(e);
    return e;
  }

  var st = doc.createElement('style');
  st.textContent = [
    '.fx3{position:fixed;z-index:6000;pointer-events:none;font-style:normal;line-height:1}',
    '.fx3-shoot{width:130px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,#f5b82e,#ea5640)}',
    '.fx3-shoot::after{content:"★";position:absolute;right:-6px;top:-8px;font-size:16px;color:#ea5640}',
    '.fx3-ride{position:absolute;bottom:-11px;left:calc(var(--p,0) * (100% - 22px));font-style:normal;font-size:18px;line-height:1;rotate:45deg;pointer-events:none}',
    '.fx3-sky{position:absolute;font-style:normal;color:#ffe08a;pointer-events:none;animation:fx3Blink 3s ease-in-out infinite}',
    '@keyframes fx3Blink{0%,100%{opacity:.15;transform:scale(.7)}50%{opacity:.9;transform:scale(1.2)}}',
    '.home-section__title::before{content:"✦";position:absolute;right:-28px;top:0;font-size:20px;color:#f5b82e;animation:fx3Blink 2.2s ease-in-out infinite}',
    'html.calm .fx3,html.calm .fx3-sky,html.calm .fx3-ride{display:none}'
  ].join('');
  doc.head.appendChild(st);

  function burst(x, y, n, dist) {
    if (off()) return;
    for (var i = 0; i < n; i++) {
      var s = add(doc.body, 'fx3', pick(STARS));
      s.style.cssText = 'left:' + (x - 8) + 'px;top:' + (y - 8) + 'px;color:' + pick(COLORS) + ';font-size:' + (10 + Math.random() * 12) + 'px';
      var a = 6.283 * i / n, d = dist * (.5 + Math.random() * .5);
      s.animate(
        [{ transform: 'translate(0,0) scale(1)', opacity: 1 },
         { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d + 25) + 'px) rotate(180deg) scale(.3)', opacity: 0 }],
        { duration: 800, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }
      ).onfinish = s.remove.bind(s);
    }
  }

  /* 1. Падаючі зірки */
  setInterval(function () {
    if (off()) return;
    var s = add(doc.body, 'fx3 fx3-shoot');
    s.style.left = (Math.random() * 70) + 'vw';
    s.style.top = (10 + Math.random() * 35) + 'vh';
    s.animate(
      [{ transform: 'rotate(25deg) translateX(-80px)', opacity: 0 },
       { opacity: 1, offset: .25 },
       { transform: 'rotate(25deg) translateX(420px)', opacity: 0 }],
      { duration: 1300, easing: 'ease-in', fill: 'forwards' }
    ).onfinish = s.remove.bind(s);
  }, 4000);

  /* 2. Ракета летить по смужці прокрутки в шапці */
  var header = doc.querySelector('header');
  if (header) add(header, 'fx3-ride', '🚀');

  /* 3. Кнопка «нагору» запускає ракету */
  var up = doc.querySelector('.to-top');
  if (up) up.addEventListener('click', function () {
    if (off()) return;
    var r = up.getBoundingClientRect(), x = r.left + 8, y = r.top;
    var rocket = add(doc.body, 'fx3', '🚀');
    rocket.style.cssText = 'left:' + x + 'px;top:' + y + 'px;font-size:42px;rotate:-45deg';
    rocket.animate(
      [{ translate: '0 0' }, { translate: '0 -' + (y + 80) + 'px' }],
      { duration: 1100, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards' }
    ).onfinish = rocket.remove.bind(rocket);
    burst(x + 16, y + 30, 14, 90);
  });

  /* 4. Зоряний вибух при кліку на порожнє місце */
  var BUSY = 'a,button,input,textarea,select,label,summary,[onclick],.card-v,.h-card,.discount-card,.leaflet-container,.coin3d';
  doc.addEventListener('click', function (e) {
    if (!e.target.closest(BUSY)) burst(e.clientX, e.clientY, 10, 70);
  });

  /* 5. Зірочки з-під карток при наведенні */
  var CARDS = '.cat-tile,.step,.level-card,.card-v,.discount-card,.event-card,.sponsor-card';
  doc.addEventListener('mouseover', function (e) {
    var c = e.target.closest(CARDS);
    if (!c || c.contains(e.relatedTarget)) return;
    var r = c.getBoundingClientRect();
    burst(r.left + 20, r.top + 10, 5, 40);
    burst(r.right - 20, r.top + 10, 5, 40);
  });

  /* 6. Мерехтливі зорі у футері */
  var footer = doc.querySelector('footer');
  if (footer) for (var i = 0; i < 24; i++) {
    var f = add(footer, 'fx3-sky', pick(['✦', '★', '✧']));
    f.style.cssText = 'left:' + (Math.random() * 98) + '%;top:' + (Math.random() * 85) + '%;font-size:' + (8 + Math.random() * 10) + 'px;animation-delay:-' + (Math.random() * 3) + 's';
  }
})();
