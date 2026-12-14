/* VOLOMAP — fx4.js: 3D-стрічка навколо мапи + акценти в hero. Підключати після index.js */
(function () {
  'use strict';
  var doc = document;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var TEXT = '★ ДОПОМАГАЙ РАЗОМ ★ VOLOMAP 🚀 ВІННИЦЯ ВОЛОНТЕРИТЬ ★ ЗНАЙДИ СВОЮ ІНІЦІАТИВУ 🚀 ';
  var SPEED = '16s'; /* менше число = крутиться швидше */

  var st = doc.createElement('style');
  st.textContent = [
    '.fx4-ring{position:absolute;left:46%;top:50%;width:0;height:0;z-index:4;perspective:1200px;pointer-events:none}',
    '.fx4-tilt,.fx4-spin{position:absolute;transform-style:preserve-3d}',
    '.fx4-tilt{transform:rotateZ(-12deg) rotateX(-14deg)}',
    '.fx4-spin{animation:fx4Spin ' + SPEED + ' linear infinite}',
    '@keyframes fx4Spin{to{transform:rotateY(-360deg)}}',
    '.fx4-spin span{position:absolute;top:-17px;height:34px;line-height:30px;text-align:center;white-space:pre;color:#fff;background:#ea5640;border-top:2px solid #fff;border-bottom:2px solid #fff;font-weight:800;backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '.hero-btns .btn-coral{animation:fxPulse 3.2s ease-out 1.2s infinite,fx4Nudge 3.2s ease-in-out 1.2s infinite}',
    '@keyframes fx4Nudge{0%,30%,100%{scale:1}10%{scale:1.08}20%{scale:.98}}',
    '.fx4-mark{color:var(--dark);background:linear-gradient(#ffd66b,#ffd66b) 0 90%/0 40% no-repeat;animation:fx4Mark 1s ease 1.2s forwards}',
    '@keyframes fx4Mark{to{background-size:100% 40%}}',
    '@media (max-width:760px){.fx4-ring{left:50%}}',
    'html.calm .fx4-ring{display:none}',
    'html.calm .fx4-mark{background-size:100% 40%}'
  ].join('');
  doc.head.appendChild(st);

  /* виділення ключових слів */
  var sub = doc.querySelector('.hero-sub');
  if (sub) sub.innerHTML = sub.innerHTML.replace('інтерактивна мапа волонтерських ініціатив', '<b class="fx4-mark">$&</b>');

  /* стрічка */
  var box = doc.querySelector('.hero-map-decor'), map = doc.getElementById('hero-map-container');
  if (!box || !map) return;
  var ring = doc.createElement('div');
  ring.className = 'fx4-ring';
  ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = '<div class="fx4-tilt"><div class="fx4-spin"></div></div>';
  box.appendChild(ring);
  var spin = ring.querySelector('.fx4-spin');
  var chars = Array.from(TEXT);
  var spans = chars.map(function (ch) {
    var s = doc.createElement('span');
    s.textContent = ch;
    spin.appendChild(s);
    return s;
  });

  function layout() {
    if (!map.offsetWidth) return;
    var R = map.offsetWidth / 2 + 28, w = 2 * Math.PI * R / chars.length;
    spans.forEach(function (s, i) {
      s.style.width = (w + 1) + 'px';
      s.style.left = (-(w + 1) / 2) + 'px';
      s.style.fontSize = Math.min(16, w * .95) + 'px';
      s.style.transform = 'rotateY(' + (i * 360 / chars.length) + 'deg) translateZ(' + R + 'px)';
    });
  }
  layout();
  addEventListener('resize', layout);
})();
