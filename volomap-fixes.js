/* ==========================================================================
   VOLOMAP — volomap-fixes.js
   Підключається ПІСЛЯ index.js, fx2.js, fx3.js, fx4.js (див. інструкцію).
   1) Робоче меню на телефоні (кнопка-«бургер»).
   2) Відновлює кубик 🎲 «Добра справа дня» (картка більше не закривається одразу).
   ========================================================================== */
(function () {
  'use strict';
  var doc = document;

  /* ---------- 1. Стилі мобільного меню (перекривають !important з index.js) ---------- */
  var st = doc.createElement('style');
  st.id = 'volomap-fixes-css';
  st.textContent = [
    '.deed-btn svg{pointer-events:none}',
    '@media (max-width:960px){',
    '  header .nav-wrapper{height:64px!important;padding:0 14px!important;gap:10px!important;justify-content:flex-start!important;flex-wrap:nowrap!important}',
    '  header .nav-wrapper .brand-title{font-size:20px!important}',
    '  header .nav-wrapper .btn-header-vol{margin-left:auto!important;padding:9px 14px!important;font-size:12px!important}',
    '  header .nav-wrapper .nav-toggle{display:inline-flex!important;width:46px;height:46px}',
    '  header .nav-wrapper #main-nav{position:absolute!important;top:100%!important;left:0!important;right:0!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:2px!important;padding:10px 12px 18px!important;border-radius:0 0 24px 24px!important;background:#fffdfa!important;border:0!important;border-top:1px solid rgba(18,29,44,.08)!important;box-shadow:0 20px 36px rgba(18,29,44,.16)!important;max-height:calc(100vh - 64px)!important;overflow-y:auto!important;opacity:0!important;visibility:hidden!important;pointer-events:none!important;transform:translateY(-10px)!important;transition:opacity .22s ease,transform .22s ease,visibility .22s!important}',
    '  header.nav-open .nav-wrapper #main-nav{opacity:1!important;visibility:visible!important;pointer-events:auto!important;transform:none!important}',
    '  header .nav-wrapper #main-nav a{padding:15px 16px!important;font-size:16px!important;border-radius:14px!important;width:100%!important;justify-content:flex-start!important}',
    '  header .nav-wrapper #main-nav a.active{background:rgba(234,86,64,.10)!important}',
    '  header .nav-wrapper #main-nav .nav-magic-pill{display:none!important}',
    '  .nav-pill{display:none!important}',
    '  .fab{right:16px!important;bottom:18px!important}',
    '  .deed-btn{right:16px!important;bottom:86px!important}',
    '  .deed-card{right:16px!important;bottom:150px!important;width:min(270px,calc(100vw - 32px))!important}',
    '}'
  ].join('\n');
  doc.head.appendChild(st);

  /* ---------- 2. Запасна логіка меню (якщо її немає в script.js) ---------- */
  if (typeof window.toggleMobileNav !== 'function') {
    window.toggleMobileNav = function (force) {
      var header = doc.querySelector('header');
      var btn = doc.getElementById('nav-toggle');
      if (!header || !btn) return;
      var open = typeof force === 'boolean' ? force : !header.classList.contains('nav-open');
      header.classList.toggle('nav-open', open);
      btn.setAttribute('aria-expanded', String(open));
    };
    doc.addEventListener('click', function (e) {
      var header = doc.querySelector('header');
      if (!header || !header.classList.contains('nav-open')) return;
      if (e.target.closest('#main-nav a, .brand-logo, .btn-header-vol') || !e.target.closest('header')) window.toggleMobileNav(false);
    });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') window.toggleMobileNav(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) window.toggleMobileNav(false); });
  }

  /* ---------- 3. Кубик «Добра справа дня» ----------
     Причина збою: всередині кнопки тепер SVG, тому «клік поза карткою» вважав
     клік по кубику кліком не по кнопці й одразу ховав картку. Зупиняємо спливання. */
  var dice = doc.querySelector('.deed-btn');
  if (dice) {
    dice.addEventListener('click', function (e) { e.stopPropagation(); });
  }
})();
