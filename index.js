/* ==========================================================================
   VOLOMAP — ENTERPRISE INTERACTIVE & 3D DESIGN ENGINE (index.js)
   - Повна заміна всіх емодзі на векторні 3D-значки (SVG) у гамі Coral & Navy
   - Оновлений блок «Наша місія та цінності» (3D-капсули замість смайлів)
   - Складна траєкторія польоту 3D-ракети з кружком (петлею 360°) та шлейфом
   - Живий пульс волонтерської активності, 3D-картки, магнітні кнопки, пошук
   ========================================================================== */
(function () {
  'use strict';

  /* ========================================================================
     РОЗДІЛ 1. БАЗОВІ УТИЛІТИ, ЗБЕРЕЖЕННЯ СТАНУ ТА БІБЛІОТЕКА 3D SVG-ЗНАЧКІВ
     ======================================================================== */
  var doc = document;
  var html = doc.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  function $(selector, root) {
    return (root || doc).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(selector));
  }

  function rnd(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(arr) {
    return arr[(Math.random() * arr.length) | 0];
  }

  function el(tag, className, innerHTML) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (innerHTML !== undefined) node.innerHTML = innerHTML;
    return node;
  }

  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, val);
    } catch (e) {}
    return null;
  }

  function fmt(num) {
    return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /* Векторні 3D-частинки для іскор та святкового салюту */
  var PARTICLE_SVGS = [
    '<svg viewBox="0 0 24 24" width="100%" height="100%">' +
      '<defs><linearGradient id="vmStarGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#ff9480"/><stop offset="100%" stop-color="#ea5640"/>' +
      '</linearGradient></defs>' +
      '<path d="M12 2C12 8 16 12 22 12C16 12 12 16 12 22C12 16 8 12 2 12C8 12 12 8 12 2Z" fill="url(#vmStarGrad)"/>' +
    '</svg>',
    '<svg viewBox="0 0 24 24" width="100%" height="100%">' +
      '<defs><linearGradient id="vmGemGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#4d6896"/><stop offset="100%" stop-color="#1b2a47"/>' +
      '</linearGradient></defs>' +
      '<polygon points="12,3 20,12 12,21 4,12" fill="url(#vmGemGrad)"/>' +
      '<polygon points="12,3 15.5,12 12,21 8.5,12" fill="rgba(255,255,255,0.3)"/>' +
    '</svg>',
    '<svg viewBox="0 0 24 24" width="100%" height="100%">' +
      '<circle cx="12" cy="12" r="7" fill="none" stroke="#ea5640" stroke-width="2.6" opacity="0.88"/>' +
      '<circle cx="9.5" cy="9.5" r="2.2" fill="#ffffff"/>' +
    '</svg>',
    '<svg viewBox="0 0 24 24" width="100%" height="100%">' +
      '<rect x="5" y="5" width="14" height="14" rx="4" transform="rotate(20 12 12)" fill="#1b2a47" opacity="0.85"/>' +
      '<circle cx="12" cy="12" r="3" fill="#ff8a75"/>' +
    '</svg>'
  ];

  /* Повна бібліотека охайних SVG-іконок замість усіх емодзі */
  var ICONS = {
    sparkle: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>',
    moon: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    sun: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    search: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    pin: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-5.4-6-10a6 6 0 1 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    compass: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/></svg>',
    check: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    share: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg>',
    calendar: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    clock: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
    flame: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1.5 4-3 6-3 10a3 3 0 0 0 6 0c0-1.5-.8-2.8-1.5-4 2.5 1.5 4.5 4 4.5 7a6 6 0 0 1-12 0c0-5 4.5-8.5 6-13z"/></svg>',
    gift: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>',
    home: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>',
    map: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>',
    user: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"/></svg>',
    star: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/></svg>',
    heart: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    heartSolid: '<svg class="vm-ico vm-ico--heart" viewBox="0 0 24 24" fill="#ea5640" stroke="#ea5640" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    edit: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    key: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6M15.5 7.5l3 3"/></svg>',
    mail: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><polyline points="22,6 12,13 2,6"/></svg>',
    calc: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="3"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="10" y2="11"/><line x1="14" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="10" y2="15"/><line x1="14" y1="15" x2="16" y2="15"/></svg>',
    bulb: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z"/></svg>',
    rocket: '<svg class="vm-ico vm-ico--rocket" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>',
    wifiOff: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.58 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>',
    dice: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/></svg>',
    pulse: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    snow: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/><line x1="19.07" y1="4.93" x2="4.93" y2="19.07"/></svg>',
    welcome: '<svg class="vm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
    // Об'ємні значки для карток «Доброї справи дня»
    deedBox: '<svg viewBox="0 0 48 48" width="44" height="44"><path d="M8 18l16-8 16 8v16l-16 8-16-8V18z" fill="#ea5640"/><path d="M8 18l16 8 16-8M24 26v16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
    deedFood: '<svg viewBox="0 0 48 48" width="44" height="44"><rect x="11" y="14" width="26" height="24" rx="6" fill="#1b2a47"/><path d="M17 14v-3a7 7 0 0 1 14 0v3" fill="none" stroke="#ea5640" stroke-width="3.2" stroke-linecap="round"/><circle cx="24" cy="26" r="5" fill="#ff8a75"/></svg>',
    deedCare: '<svg viewBox="0 0 48 48" width="44" height="44"><path d="M24 40S9 30 9 18.5C9 13.2 13.2 9 18.5 9c3 0 4.8 1.5 5.5 3.3.7-1.8 2.5-3.3 5.5-3.3 5.3 0 9.5 4.2 9.5 9.5C39 30 24 40 24 40z" fill="#ea5640"/><circle cx="17" cy="16" r="2.5" fill="rgba(255,255,255,.55)"/></svg>',
    deedChat: '<svg viewBox="0 0 48 48" width="44" height="44"><rect x="8" y="10" width="32" height="22" rx="8" fill="#1b2a47"/><path d="M16 32l-4 7 9-7" fill="#1b2a47"/><circle cx="18" cy="21" r="2.4" fill="#ff8a75"/><circle cx="24" cy="21" r="2.4" fill="#ffffff"/><circle cx="30" cy="21" r="2.4" fill="#ff8a75"/></svg>',
    deedEco: '<svg viewBox="0 0 48 48" width="44" height="44"><path d="M24 9c10 0 15 7 15 15 0 9-7 15-15 15-6 0-11-3.5-13.5-9C15 28 21 22 24 9z" fill="#ea5640"/><path d="M12 36c6-7 13-13 22-17" fill="none" stroke="#1b2a47" stroke-width="3" stroke-linecap="round"/></svg>'
  };

  /* ========================================================================
     РОЗДІЛ 2. ГЛОБАЛЬНІ СТИЛІ ДИЗАЙНУ, 3D-ЕФЕКТІВ ТА ПЕТЛІ РАКЕТИ
     ======================================================================== */
  var masterStyle = el('style');
  masterStyle.id = 'volomap-design-system-styles';
  masterStyle.textContent = [
    /* --- Базові стилі векторних значків --- */
    '.vm-ico{width:16px;height:16px;display:inline-block;vertical-align:-3px;flex-shrink:0}',
    '.vm-ico--heart{width:15px;height:15px}',
    '.vm-ico--rocket{color:#ff8a70}',

    /* --- Прибираємо жовті маркери на головній --- */
    '.hero-sub b,.hero-sub strong,.hero-sub mark,.hero-sub span,.hero-sub u{background:none!important;background-image:none!important;box-shadow:none!important;border:none!important;text-decoration:none!important;padding:0!important;color:var(--dark)!important;font-weight:800!important}',
    '.hero-sub::before,.hero-sub::after,.hero-sub *::before,.hero-sub *::after{display:none!important;content:none!important}',

    /* --- Світіння за курсором та смуга прогресу читання у хедері --- */
    '.cursor-glow{background:radial-gradient(circle,rgba(234,86,64,.07) 0%,rgba(27,42,71,.035) 45%,transparent 72%)!important}',
    '.top-scroll-progress{position:absolute;left:0;right:0;bottom:-1px;height:2.5px;background:linear-gradient(90deg,#ea5640,#ff8c75,#1b2a47);transform-origin:left;transform:scaleX(0);pointer-events:none;z-index:100}',

    /* --- Інтерактивний заголовок на головній (анімація по літерах) --- */
    '.hero-interactive-title{cursor:default;user-select:none}',
    '.hero-word-wrap{display:inline-block;white-space:nowrap}',
    '.hero-char{display:inline-block;transition:transform .36s cubic-bezier(.22,1,.36,1),color .28s ease}',
    '.hero-char:hover,.hero-char.is-bounced{transform:translateY(-6px) scale(1.1);color:var(--primary)}',
    '.hero-rotator{margin:-6px 0 14px;font-size:14px;font-weight:700;color:var(--gray-muted);display:flex;align-items:center;gap:6px}',
    '.hero-rotator b{display:inline-block;color:var(--primary);animation:fxUp .5s cubic-bezier(.22,1,.36,1)}',
    '.hero-chip{margin:0 0 18px;font-size:12.5px;font-weight:700;color:var(--gray-muted);display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.85);border:1px solid rgba(18,29,44,.07);box-shadow:0 4px 14px rgba(18,29,44,.04)}',
    '.hero-chip .vm-ico{color:var(--primary);width:14px;height:14px}',

    /* --- Лаконічне 3D-меню у шапці сайту --- */
    'header{background:rgba(255,253,250,.88)!important;backdrop-filter:blur(22px)!important;-webkit-backdrop-filter:blur(22px)!important;border-bottom:1px solid rgba(18,29,44,.06)!important;box-shadow:0 4px 24px rgba(18,29,44,.03)!important;transition:background .35s ease,box-shadow .35s ease!important}',
    'header.fx-scrolled{background:rgba(255,255,255,.97)!important;box-shadow:0 10px 32px rgba(18,29,44,.06)!important}',
    'header .nav-wrapper{height:78px!important;display:flex!important;align-items:center!important;justify-content:space-between!important}',
    'header #main-nav{position:relative!important;display:inline-flex!important;align-items:center!important;gap:2px!important;padding:5px!important;border-radius:999px!important;background:rgba(241,237,231,.88)!important;border:1px solid rgba(18,29,44,.06)!important;box-shadow:inset 0 1px 3px rgba(18,29,44,.04)!important}',
    'header #main-nav .nav-magic-pill{position:absolute;top:5px;bottom:5px;left:0;border-radius:999px;background:#ffffff;box-shadow:0 6px 16px rgba(18,29,44,.08),0 1px 3px rgba(18,29,44,.04);border:1px solid rgba(18,29,44,.05);will-change:transform,width;transition:transform .44s cubic-bezier(.22,1,.36,1),width .44s cubic-bezier(.22,1,.36,1);pointer-events:none;z-index:1}',
    'header #main-nav a{position:relative!important;z-index:2!important;display:inline-flex!important;align-items:center!important;gap:8px!important;padding:8px 16px!important;border-radius:999px!important;font-size:13.5px!important;font-weight:700!important;color:#475569!important;opacity:1!important;filter:none!important;border:none!important;box-shadow:none!important;background:transparent!important;text-decoration:none!important;cursor:pointer!important;transition:color .28s ease,transform .3s ease!important}',
    'header #main-nav a::before,header #main-nav a::after{display:none!important;content:none!important}',
    'header #main-nav a:hover{color:#121d2c!important}',
    'header #main-nav a.active{color:var(--primary)!important;font-weight:800!important}',
    'header #main-nav a .nav-3d-ico{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:rgba(27,42,71,.07);color:#1b2a47;box-shadow:inset 0 1px 1px rgba(255,255,255,.8);transition:all .35s cubic-bezier(.22,1,.36,1)}',
    'header #main-nav a .nav-3d-ico svg{width:13px;height:13px}',
    'header #main-nav a:hover .nav-3d-ico{background:rgba(27,42,71,.12);transform:translateY(-1px) scale(1.06)}',
    'header #main-nav a.active .nav-3d-ico{background:linear-gradient(135deg,#ff7359 0%,#ea5640 100%);color:#ffffff;box-shadow:0 4px 10px rgba(234,86,64,.28);transform:scale(1.08)}',
    'header .btn-header-vol{border-radius:999px!important;padding:10px 22px!important;font-size:13.5px!important;font-weight:800!important;background:linear-gradient(135deg,#f46851 0%,#ea5640 100%)!important;box-shadow:0 8px 20px rgba(234,86,64,.24)!important;transition:transform .32s cubic-bezier(.22,1,.36,1),box-shadow .32s ease!important}',
    'header .btn-header-vol:hover{transform:translateY(-2px)!important;box-shadow:0 12px 26px rgba(234,86,64,.34)!important}',

    /* ======================================================================
       БЛОК «НАША МІСІЯ ТА ЦІННОСТІ» (ЗІ СКРІНШОТУ — 3D-ЗНАЧКИ ЗАМІСТЬ СМАЙЛІВ)
       ====================================================================== */
    '#screen-about .about-email-pill{display:inline-flex;align-items:center;gap:8px;padding:9px 18px;border-radius:999px;background:#fff;border:1px solid rgba(18,29,44,.08);box-shadow:0 6px 18px rgba(18,29,44,.04);font-size:13.5px;font-weight:700;color:var(--dark);margin-top:6px;transition:transform .3s ease,border-color .3s ease}',
    '#screen-about .about-email-pill:hover{transform:translateY(-2px);border-color:rgba(234,86,64,.35)}',

    '#screen-about .values-cards-row{gap:22px!important}',
    '#screen-about .values-cards-row .value-box{position:relative!important;overflow:hidden!important;border-radius:26px!important;padding:34px 28px 30px!important;background:rgba(255,255,255,.95)!important;border:1px solid rgba(18,29,44,.07)!important;box-shadow:0 14px 32px rgba(18,29,44,.045)!important;transition:transform .42s cubic-bezier(.22,1,.36,1),box-shadow .42s ease,border-color .3s ease!important}',
    '#screen-about .values-cards-row .value-box:hover{transform:translateY(-6px)!important;border-color:rgba(234,86,64,.3)!important;box-shadow:0 22px 44px rgba(18,29,44,.09)!important}',
    '#screen-about .values-cards-row .value-box::after{content:"";position:absolute;right:-35px;bottom:-35px;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle,rgba(234,86,64,.07),transparent 70%);pointer-events:none;transition:transform .45s ease}',
    '#screen-about .values-cards-row .value-box:hover::after{transform:scale(1.35)}',

    '.val-num-badge{position:absolute;top:18px;right:20px;font-size:11px;font-weight:800;letter-spacing:.08em;padding:4px 10px;border-radius:999px;background:rgba(27,42,71,.06);color:#64748b}',
    '#screen-about .values-cards-row .value-box:hover .val-num-badge{background:rgba(234,86,64,.12);color:var(--primary)}',

    /* Темно-синя картка зі статистикою у «Місія та цінності» */
    '#screen-about .values-cards-row > div:last-child{position:relative!important;overflow:hidden!important;border-radius:26px!important;background:linear-gradient(145deg,#16233b 0%,#223556 100%)!important;color:#fff!important;border:1px solid rgba(255,255,255,.08)!important;box-shadow:0 18px 40px rgba(18,29,44,.18)!important;transition:transform .42s cubic-bezier(.22,1,.36,1),box-shadow .42s ease!important}',
    '#screen-about .values-cards-row > div:last-child:hover{transform:translateY(-6px)!important;box-shadow:0 26px 50px rgba(18,29,44,.25)!important}',
    '#screen-about .values-cards-row > div:last-child::before{content:"";position:absolute;top:-50px;right:-50px;width:190px;height:190px;border-radius:50%;border:1px solid rgba(255,255,255,.09);pointer-events:none}',
    '#screen-about .values-cards-row > div:last-child::after{content:"";position:absolute;bottom:-65px;left:-45px;width:210px;height:210px;border-radius:50%;background:radial-gradient(circle,rgba(234,86,64,.22),transparent 70%);pointer-events:none}',
    '#screen-about .values-cards-row > div:last-child b{color:#ff7e67!important;font-size:32px!important;letter-spacing:-.02em!important;text-shadow:0 6px 18px rgba(234,86,64,.3)}',
    '#screen-about .values-cards-row > div:last-child span,#screen-about .values-cards-row > div:last-child small{color:rgba(255,255,255,.82)!important}',
    '.val-live-pill{display:inline-flex;align-items:center;gap:7px;margin-bottom:10px;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);font-size:11px;font-weight:700;color:#cbd5e1}',
    '.val-live-dot{width:7px;height:7px;border-radius:50%;background:#34d399;box-shadow:0 0 0 4px rgba(52,211,153,.22);animation:fxPulseDot 2s ease-in-out infinite}',

    /* ======================================================================
       КАРТКИ КОМАНДИ У «ПРО НАС» (ПІД ВИРІЗАНІ PNG БЕЗ ФОНУ)
       ====================================================================== */
    '.about-team-head-bar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px}',
    '.about-team-head-bar h2,.about-team-head-bar h3{margin:0!important}',
    '.about-team-nav{display:inline-flex;align-items:center;gap:10px}',
    '.team-arrow-btn{width:40px;height:40px;border-radius:50%;border:none;background:#1b2a47;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 8px 18px rgba(27,42,71,.2);transition:transform .3s cubic-bezier(.22,1,.36,1),background .25s ease}',
    '.team-arrow-btn:hover{background:#ea5640;transform:scale(1.08)}',
    '.team-arrow-btn svg{width:17px;height:17px}',

    '#screen-about .team-member-card{position:relative!important;padding:0!important;background:transparent!important;border:none!important;box-shadow:none!important;border-radius:16px!important;overflow:visible!important;display:flex!important;flex-direction:column!important;justify-content:flex-end!important;min-height:365px!important;cursor:pointer;transition:transform .42s cubic-bezier(.22,1,.36,1)!important}',
    '#screen-about .team-member-card::before{display:none!important}',
    '#screen-about .team-member-card.is-spotlit{transform:translateY(-8px) scale(1.02)!important}',

    '.tm-color-plate{position:absolute;left:0;right:0;top:52px;bottom:0;border-radius:16px;z-index:1;overflow:hidden;box-shadow:0 16px 32px rgba(18,29,44,.12);transition:box-shadow .4s ease,transform .4s ease}',
    '#screen-about .team-member-card:hover .tm-color-plate,#screen-about .team-member-card.is-spotlit .tm-color-plate{box-shadow:0 24px 44px rgba(234,86,64,.24)}',
    '#screen-about .team-member-card.tm-theme--coral .tm-color-plate{background:linear-gradient(165deg,#ff765c 0%,#ea5640 60%,#df442d 100%)}',
    '#screen-about .team-member-card.tm-theme--navy .tm-color-plate{background:linear-gradient(165deg,#2d456e 0%,#1b2a47 60%,#142038 100%)}',

    '.tm-doodle-layer{position:absolute;inset:0;pointer-events:none;z-index:1}',
    '.tm-doodle-layer svg{width:100%;height:100%;opacity:.96;transition:transform .6s cubic-bezier(.22,1,.36,1)}',
    '#screen-about .team-member-card:hover .tm-doodle-layer svg{transform:scale(1.07) rotate(3deg)}',

    '.tm-photo-stage{position:relative;z-index:2;width:92%;height:275px;margin:0 auto;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;overflow:visible}',
    '#screen-about .team-member-card img{width:100%!important;height:100%!important;object-fit:contain!important;object-position:center bottom!important;border-radius:0!important;border:none!important;box-shadow:none!important;background:transparent!important;filter:grayscale(100%) contrast(1.08)!important;-webkit-mask-image:none!important;mask-image:none!important;transition:transform .48s cubic-bezier(.22,1,.36,1),filter .42s ease!important}',
    '#screen-about .team-member-card:hover img,#screen-about .team-member-card.is-spotlit img{filter:grayscale(0%) contrast(1.03)!important;transform:translateY(-6px) scale(1.03)!important}',

    '.tm-editorial-footer{position:relative;z-index:3;margin:0 16px;padding:13px 2px 16px;border-top:1px solid rgba(255,255,255,.55);background:transparent!important;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left}',
    '.tm-editorial-info .tm-name{display:block;margin:0 0 2px!important;font-size:16.5px!important;font-weight:800!important;color:#ffffff!important;letter-spacing:-.01em!important;line-height:1.2!important}',
    '.tm-editorial-info .tm-role{display:block;margin:0!important;font-size:12.5px!important;font-weight:500!important;color:rgba(255,255,255,.9)!important}',
    '.tm-social-row{display:flex;align-items:center;gap:6px;flex-shrink:0}',
    '.tm-soc-btn{width:23px;height:23px;border-radius:50%;background:#ffffff;color:#121d2c;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;box-shadow:0 2px 6px rgba(0,0,0,.14);transition:transform .3s cubic-bezier(.22,1,.36,1),background .25s ease,color .25s ease}',
    '.tm-soc-btn:hover{transform:translateY(-2px) scale(1.12);background:#121d2c;color:#ffffff}',
    '.tm-soc-btn svg{width:11px;height:11px}',

    '.team-spotlight-bar{margin-top:18px;padding:14px 20px;border-radius:16px;background:rgba(255,255,255,.94);border:1px solid rgba(18,29,44,.07);box-shadow:0 10px 26px rgba(18,29,44,.05);display:flex;align-items:center;justify-content:space-between;gap:14px;font-size:13.5px;transition:all .35s ease}',
    '.team-spotlight-bar b{color:var(--primary)}',

    /* ======================================================================
       3D-КАПСУЛИ ТА МЕДАЛЬЙОНИ (ЄДИНА ГАМА CORAL & NAVY)
       ====================================================================== */
    '.cat-tile,.step,.card-v,.discount-card,.level-card,.invite-card,.bonus-invite-box{position:relative;overflow:hidden}',
    '.fx-tilt::before{content:"";position:absolute;inset:0;background:radial-gradient(240px circle at var(--mx,50%) var(--my,50%),rgba(234,86,64,.08),transparent 70%);pointer-events:none;z-index:1}',
    '.cat-tile{border-radius:22px!important;background:rgba(255,255,255,.94)!important;border:1px solid rgba(18,29,44,.06)!important;transition:transform .42s cubic-bezier(.22,1,.36,1),box-shadow .42s ease,border-color .3s ease!important}',
    '.cat-tile:hover{transform:translateY(-6px)!important;border-color:rgba(234,86,64,.26)!important;box-shadow:0 20px 38px rgba(18,29,44,.08)!important}',
    '.ico-3d-pill{width:64px;height:64px;border-radius:20px;display:inline-flex;align-items:center;justify-content:center;margin:0 auto 16px;will-change:transform;box-shadow:0 12px 24px rgba(18,29,44,.10),inset 0 2px 3px rgba(255,255,255,.92);transition:transform .42s cubic-bezier(.22,1,.36,1);animation:fxFloat3dBadge 4.6s ease-in-out infinite}',
    '.ico-3d-pill svg{width:36px;height:36px;filter:drop-shadow(0 5px 7px rgba(18,29,44,.16))}',
    '.cat-tile:hover .ico-3d-pill,.step:hover .ico-3d-pill,.value-box:hover .ico-3d-pill{transform:scale(1.1) translateY(-4px) rotate(-4deg)}',
    '.ico-3d--coral{background:linear-gradient(145deg,#fff0ed 0%,#ffd6ce 100%);border:1.5px solid #ffc4b8}',
    '.ico-3d--navy{background:linear-gradient(145deg,#eef2f9 0%,#d5dfef 100%);border:1.5px solid #c3d1e8}',

    '.level-card{border-radius:22px!important;transition:transform .42s cubic-bezier(.22,1,.36,1),box-shadow .42s ease!important}',
    '.level-card::after{content:"";position:absolute;inset:-50%;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.65) 50%,transparent 60%);transform:translateX(-100%);transition:transform .8s cubic-bezier(.22,1,.36,1);pointer-events:none}',
    '.level-card:hover::after{transform:translateX(100%)}',
    '.level-card--now{box-shadow:0 16px 36px rgba(234,86,64,.14)!important}',
    '.lvl-3d-badge{position:relative;width:78px;height:78px;margin:0 auto 14px;border-radius:24px;display:flex;align-items:center;justify-content:center;will-change:transform;transform-style:preserve-3d;box-shadow:0 12px 24px rgba(18,29,44,.10),inset 0 2px 4px rgba(255,255,255,.85);animation:fxFloat3dBadge 4.4s ease-in-out infinite}',
    '.lvl-3d-badge svg{width:50px;height:50px;filter:drop-shadow(0 6px 8px rgba(18,29,44,.18));transition:transform .4s cubic-bezier(.22,1,.36,1)}',
    '.level-card:hover .lvl-3d-badge svg{transform:scale(1.1) rotate(-4deg) translateY(-2px)}',
    '.lvl-3d--navy{background:linear-gradient(145deg,#eef2f9 0%,#d5dfef 100%);border:1.5px solid #c3d1e8}',
    '.lvl-3d--coral{background:linear-gradient(145deg,#fff0ed 0%,#ffd2c9 100%);border:1.5px solid #ffbdb0}',

    /* --- Бейдж бонусів на картках ініціатив --- */
    '.card-bonus-pill{position:absolute;top:12px;left:12px;z-index:4;padding:4px 10px;border-radius:999px;background:rgba(27,42,71,.88);backdrop-filter:blur(6px);color:#fff;font-size:11px;font-weight:800;letter-spacing:.02em;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,.15)}',
    '.card-bonus-pill span{color:#ff9480}',

    /* --- 3D-картки ініціативи (#screen-detail) --- */
    '#screen-detail .detail-meta-box,#screen-detail .detail-side-card,#screen-detail .side-info-row,#screen-detail [class*="side-card"],#screen-detail [class*="meta-item"]{border-radius:20px!important;background:rgba(255,255,255,.94)!important;backdrop-filter:blur(12px)!important;border:1px solid rgba(18,29,44,.07)!important;box-shadow:0 10px 26px rgba(18,29,44,.04)!important;transition:transform .38s cubic-bezier(.22,1,.36,1),box-shadow .38s ease,border-color .3s ease!important}',
    '#screen-detail .detail-meta-box:hover,#screen-detail .detail-side-card:hover,#screen-detail .side-info-row:hover{transform:translateY(-3px)!important;border-color:rgba(234,86,64,.24)!important;box-shadow:0 16px 34px rgba(18,29,44,.08)!important}',

    /* --- Глянцева стрічка --- */
    '.marquee-wave,.ticker-wave,.ribbon-marquee{background:linear-gradient(90deg,#ea5640 0%,#f76b54 50%,#ea5640 100%)!important;box-shadow:0 12px 28px rgba(234,86,64,.22),inset 0 1px 0 rgba(255,255,255,.35)!important}',
    '.ribbon-star-sep{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;margin:0 10px;vertical-align:middle;animation:fxSpinSlow 10s linear infinite}',

    /* --- 3D-календар та інтерактивні дати --- */
    '.tilt-3d-wrap{perspective:900px;transform-style:preserve-3d;display:inline-flex;align-items:center;justify-content:center;position:relative}',
    '.float-3d-asset,.cal-photo-3d{width:168px!important;height:168px!important;border-radius:22px;object-fit:cover;opacity:1!important;mix-blend-mode:multiply;will-change:transform;transform-style:preserve-3d;transition:transform .4s cubic-bezier(.22,1,.36,1);animation:fx3dCal 5.4s ease-in-out infinite;cursor:pointer;box-shadow:0 14px 30px rgba(18,29,44,.10)}',
    '.cal-quick-pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}',
    '.cal-pill-btn{border:1.5px solid var(--gray-border);background:#fff;color:var(--dark);font-family:inherit;font-size:12px;font-weight:800;padding:6px 14px;border-radius:999px;cursor:pointer;transition:all .3s ease}',
    '.cal-pill-btn:hover{border-color:var(--primary);transform:translateY(-2px)}',
    '.cal-pill-btn.active{background:var(--primary);border-color:var(--primary);color:#fff}',
    '.event-card{transition:transform .42s cubic-bezier(.22,1,.36,1),box-shadow .42s ease,opacity .35s ease,border-color .35s ease!important}',
    '.event-card.is-highlighted{transform:translateY(-6px) scale(1.015)!important;border-color:var(--primary)!important;box-shadow:0 18px 34px rgba(234,86,64,.18)!important}',
    '.event-card.is-dimmed{opacity:.52;transform:scale(.98)}',

    /* ======================================================================
       3D-РАКЕТА З ПОЛЬОТОМ ПО КОЛУ (ПЕТЛЯ 360° ЧЕРЕЗ УВЕСЬ ЕКРАН)
       ====================================================================== */
    '.cta-banner--rocket{position:relative;overflow:visible!important}',
    '.rocket-stage{position:relative;perspective:1000px;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;flex-shrink:0;z-index:10;background:transparent!important;border:none!important;box-shadow:none!important}',
    '.rocket-stage::before{content:"";position:absolute;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.28) 0%,rgba(255,155,135,.14) 48%,transparent 72%);animation:fxRocketAura 3.4s ease-in-out infinite;pointer-events:none}',
    '.rocket-orbit-ring{position:absolute;width:230px;height:230px;border-radius:50%;border:1px dashed rgba(255,255,255,.35);animation:fxSpinSlow 22s linear infinite;pointer-events:none}',
    '.rocket-star-p{position:absolute;color:rgba(255,255,255,.9);pointer-events:none;animation:fxTwinkleStar 2.2s ease-in-out infinite alternate}',
    '.rocket-star-p svg{width:13px;height:13px}',
    '.rocket-exhaust{position:absolute;bottom:14px;right:24px;width:54px;height:70px;border-radius:50%;transform:rotate(-42deg);background:radial-gradient(circle at top,#ffffff 0%,#ff9a85 45%,rgba(234,86,64,0) 78%);filter:blur(6px);opacity:.9;animation:fxExhaust .28s ease-in-out infinite alternate;pointer-events:none}',
    '.cta-rocket-img{position:relative;z-index:3;width:210px!important;height:210px!important;margin:-26px 0!important;border:none!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;object-fit:contain!important;opacity:1!important;mix-blend-mode:lighten;filter:drop-shadow(0 18px 24px rgba(18,29,44,.25));will-change:transform,opacity;transform-style:preserve-3d;animation:fxRocketFlyIdle 3.8s ease-in-out infinite;transition:transform .4s cubic-bezier(.22,1,.36,1)}',
    '.rocket-stage.is-launching .cta-rocket-img{animation:fxRocketLoopFlight 2.7s cubic-bezier(.42,0,.22,1) forwards!important}',
    '.rocket-stage.is-launching .rocket-exhaust{animation:fxExhaustLoop 2.7s ease-out forwards!important}',
    '.rocket-hint{position:absolute;bottom:-24px;z-index:4;display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.02em;color:#fff;background:rgba(18,29,44,.7);border:1px solid rgba(255,255,255,.18);padding:5px 13px;border-radius:999px;backdrop-filter:blur(8px);pointer-events:none}',

    /* Летюча ракета для глобальних запусків (теж робить кружок) */
    '.rocket-loop-clone{position:fixed;z-index:7500;width:54px;height:54px;pointer-events:none;will-change:transform,opacity;filter:drop-shadow(0 12px 20px rgba(234,86,64,.4))}',

    /* ======================================================================
       ЖИВИЙ ПУЛЬС ВОЛОНТЕРІВ (ВІДЖЕТ У КУТКУ ЕКРАНА)
       ====================================================================== */
    '.live-pulse-pill{position:fixed;left:22px;bottom:22px;z-index:3400;display:flex;align-items:center;gap:11px;max-width:320px;padding:10px 15px;border-radius:16px;background:rgba(255,255,255,.94);backdrop-filter:blur(14px);border:1px solid rgba(18,29,44,.08);box-shadow:0 14px 32px rgba(18,29,44,.10);font-size:12.5px;color:var(--dark);transition:transform .38s cubic-bezier(.22,1,.36,1),opacity .35s ease}',
    '.live-pulse-pill.is-hidden{transform:translateY(120px);opacity:0;pointer-events:none}',
    '.live-pulse-ico{width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,#fff0ed,#ffd6ce);color:var(--primary);display:flex;align-items:center;justify-content:center;flex-shrink:0}',
    '.live-pulse-body{line-height:1.35}',
    '.live-pulse-body b{display:block;font-size:12.5px;font-weight:800;color:var(--dark)}',
    '.live-pulse-body span{color:var(--gray-muted);font-size:11.5px}',
    '.live-pulse-close{border:none;background:transparent;color:#94a3b8;font-size:16px;cursor:pointer;padding:2px 4px;line-height:1}',
    '.live-pulse-close:hover{color:var(--dark)}',
    '@media (max-width:860px){.live-pulse-pill{display:none!important}}',
    'html.calm .live-pulse-pill{display:none!important}',

    /* ======================================================================
       ПРЕМІУМ-ФУТЕР З БАГАТОШАРОВОЮ ХВИЛЕЮ
       ====================================================================== */
    'footer{position:relative!important;margin-top:84px!important;padding:54px 0 42px!important;background:linear-gradient(180deg,#16233b 0%,#0f1829 100%)!important;color:#e2e8f0!important;border-top:none!important;overflow:visible!important}',
    'footer::before,footer::after{display:none!important}',
    '.footer-luxury-wave{position:absolute;left:0;right:0;top:-68px;height:70px;width:100%;overflow:hidden;line-height:0;pointer-events:none;z-index:2}',
    '.footer-luxury-wave svg{position:relative;display:block;width:calc(100% + 1.3px);height:70px}',
    '.footer-inner{position:relative;z-index:3;display:flex;flex-direction:column;gap:26px!important}',
    'footer .brand-logo{background:rgba(255,255,255,.97)!important;padding:8px 18px!important;border-radius:16px!important;box-shadow:0 10px 26px rgba(0,0,0,.22)!important;align-self:flex-start}',
    'footer .footer-links{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:10px 14px!important;font-family:var(--font-body)!important;font-size:13.5px!important;font-weight:600!important}',
    'footer .footer-links a{display:inline-flex!important;align-items:center!important;gap:7px!important;color:#cbd5e1!important;text-decoration:none!important;padding:7px 14px!important;border-radius:999px!important;background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.08)!important;transition:all .3s ease!important;cursor:pointer!important}',
    'footer .footer-links a:hover{color:#ffffff!important;background:rgba(234,86,64,.18)!important;border-color:rgba(234,86,64,.45)!important;transform:translateY(-2px)!important}',
    'footer .heart-btn{display:inline-flex!important;align-items:center!important;gap:8px!important;align-self:flex-start!important;padding:9px 18px!important;border-radius:999px!important;background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.14)!important;color:#fff!important;font-weight:800!important;font-size:14px!important;transition:all .3s ease!important}',
    'footer .heart-btn:hover{background:rgba(234,86,64,.25)!important;border-color:rgba(234,86,64,.6)!important;transform:translateY(-2px)!important}',
    'footer .footer-inner > p{margin:0!important;padding-top:18px!important;border-top:1px solid rgba(255,255,255,.08)!important;display:flex!important;align-items:center!important;justify-content:flex-end!important;gap:8px!important;font-size:13px!important;color:#94a3b8!important}',
    'footer .footer-hearts{display:inline-flex;align-items:center}',

    /* ======================================================================
       КЛЮЧОВІ КАДРИ АНІМАЦІЙ (ВКЛЮЧНО З ПЕТЛЕЮ РАКЕТИ 360°)
       ====================================================================== */
    '@keyframes fxPulseDot{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.35);opacity:.7}}',
    '@keyframes fx3dCal{0%,100%{transform:translate3d(0,0,0) rotateZ(0deg)}50%{transform:translate3d(0,-8px,0) rotateZ(1.2deg)}}',
    '@keyframes fxFloat3dBadge{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(0,-6px,0)}}',
    '@keyframes fxRocketFlyIdle{0%,100%{transform:translate3d(0,0,0) rotate(2deg)}50%{transform:translate3d(-4px,-11px,0) rotate(-2deg)}}',

    /* Політ ракети: старт -> розгін вліво-вгору -> мертва петля (кружок) -> вихід у небо -> повернення */
    '@keyframes fxRocketLoopFlight{' +
      '0%{transform:translate3d(0,0,0) rotate(0deg) scale(1);opacity:1}' +
      '10%{transform:translate3d(24px,24px,0) rotate(14deg) scale(.92);opacity:1}' +
      '26%{transform:translate3d(-210px,-170px,0) rotate(-18deg) scale(1.06);opacity:1}' +
      '40%{transform:translate3d(-340px,-270px,0) rotate(-110deg) scale(1.08);opacity:1}' +
      '54%{transform:translate3d(-250px,-370px,0) rotate(-205deg) scale(1.05);opacity:1}' +
      '68%{transform:translate3d(-130px,-275px,0) rotate(-295deg) scale(1.02);opacity:1}' +
      '82%{transform:translate3d(-480px,-490px,0) rotate(-372deg) scale(.75);opacity:0}' +
      '85%{transform:translate3d(260px,260px,0) rotate(-360deg) scale(.72);opacity:0}' +
      '94%{transform:translate3d(-8px,-8px,0) rotate(-357deg) scale(1.04);opacity:1}' +
      '100%{transform:translate3d(0,0,0) rotate(-360deg) scale(1);opacity:1}' +
    '}',

    '@keyframes fxExhaustLoop{' +
      '0%{transform:rotate(-42deg) scale(1);opacity:.9}' +
      '12%{transform:rotate(-42deg) scale(2.2,2.8);opacity:1}' +
      '75%{opacity:.85}' +
      '82%{opacity:0}' +
      '92%{opacity:0}' +
      '100%{transform:rotate(-42deg) scale(1);opacity:.9}' +
    '}',

    '@keyframes fxRocketAura{0%,100%{transform:scale(.95);opacity:.7}50%{transform:scale(1.15);opacity:1}}',
    '@keyframes fxSpinSlow{to{transform:rotate(360deg)}}',
    '@keyframes fxTwinkleStar{from{transform:scale(.75);opacity:.45}to{transform:scale(1.25);opacity:1}}',
    '@keyframes fxExhaust{from{transform:rotate(-42deg) scaleY(.86) scaleX(.95);opacity:.75}to{transform:rotate(-42deg) scaleY(1.2) scaleX(1.08);opacity:1}}',

    '@media (max-width:960px){header #main-nav{display:none!important}header #main-nav.open{display:flex!important;flex-direction:column;border-radius:20px!important}.nav-magic-pill{display:none!important}}',
    'html.calm .float-3d-asset,html.calm .cal-photo-3d,html.calm .cta-rocket-img,html.calm .rocket-stage::before,html.calm .rocket-exhaust,html.calm .rocket-orbit-ring,html.calm .lvl-3d-badge,html.calm .ico-3d-pill{animation:none!important}'
  ].join('\n');
  doc.head.appendChild(masterStyle);

  /* ========================================================================
     РОЗДІЛ 3. СПОКІЙНИЙ РЕЖИМ (У ФУТЕРІ)
     ======================================================================== */
  var calm = store('calm') === '1' || (store('calm') === null && (navigator.hardwareConcurrency || 8) <= 2);
  var calmLink = el('a', 'footer-pill-link');
  function setCalm(v) {
    calm = v;
    html.classList.toggle('calm', v);
    calmLink.innerHTML = v
      ? (ICONS.sparkle + '<span>Увімкнути анімації</span>')
      : (ICONS.moon + '<span>Спокійний режим</span>');
    store('calm', v ? '1' : '0');
  }
  var footerLinks = $('.footer-links');
  if (footerLinks) footerLinks.appendChild(calmLink);
  calmLink.onclick = function () { setCalm(!calm); };
  setCalm(calm);

  /* ========================================================================
     РОЗДІЛ 4. ПОЯВА БЛОКІВ ПРИ ПРОКРУТЦІ + ЖИВІ ЛІЧИЛЬНИКИ
     ======================================================================== */
  var DYNAMIC_IDS = [
    'popular-cards-box', 'map-cards-list', 'favs-full-grid', 'cab-saved-preview',
    'discounts-public-grid', 'discounts-cab-grid', 'sponsors-general-grid',
    'sponsors-partners-grid', 'org-initiatives-list'
  ];

  if (!reduce && 'IntersectionObserver' in window) {
    html.classList.add('js-fx');

    var REVEAL = [
      '.home-section', '.stats-row', '.cards-4-grid > *', '.cat-tile', '.event-card',
      '.podium__card', '.rank-list', '.level-card', '.level-strip', '.faq-item',
      '.newsletter', '.cta-banner', '.impact', '.sponsor-card', '.team-member-card',
      '.value-box', '.discount-card', '.achieve-card', '.map-card-sm', '.cab-stat-item',
      '.step', '.quote'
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
        var token = (b.__token = (b.__token || 0) + 1);
        var t0 = null;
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
    DYNAMIC_IDS.forEach(function (id) {
      var c = doc.getElementById(id);
      if (c) mo.observe(c, { childList: true });
    });
  }

  /* ========================================================================
     РОЗДІЛ 5. ІНТЕРАКТИВНИЙ ЗАГОЛОВОК НА ГОЛОВНІЙ + РОТАТОР СЛІВ
     ======================================================================== */
  var h1 = $('.hero-h1');
  if (h1 && !reduce) {
    h1.classList.add('fx-words', 'hero-interactive-title');
    var charIdx = 0;
    h1.innerHTML = h1.textContent.trim().split(/\s+/).map(function (word, wi) {
      var chars = word.split('').map(function (ch) {
        var delay = (charIdx++) * 24;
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
        var dist = rnd(45, 95);
        spark(e.clientX, e.clientY, Math.cos(ang) * dist, Math.sin(ang) * dist, 820);
      }
    });
  }

  var heroSub = $('.hero-sub');
  if (heroSub) {
    heroSub.innerHTML = heroSub.textContent;
    var WORDS = [
      'зібрати теплі речі',
      'підтримати словом',
      'приготувати обіди',
      'прибрати парк у Вінниці',
      'навчити дитину онлайн',
      'привезти продукти літнім людям'
    ];
    var rot = el('p', 'hero-rotator', ICONS.sparkle + '<span>Сьогодні можна: <b>' + WORDS[0] + '</b></span>');
    heroSub.parentNode.insertBefore(rot, heroSub.nextSibling);
    if (!reduce) {
      var rb = $('b', rot);
      var ri = 0;
      setInterval(function () {
        if (calm || doc.hidden) return;
        ri = (ri + 1) % WORDS.length;
        rb.textContent = WORDS[ri];
        rb.style.animation = 'none';
        void rb.offsetWidth;
        rb.style.animation = '';
      }, 2700);
    }
  }

  /* ========================================================================
     РОЗДІЛ 6. 3D-ІСКРИ, КОНФЕТІ, СПОВІЩЕННЯ (ТОСТИ) ТА ПАСХАЛКИ
     ======================================================================== */
  var pool = [];
  var pi = 0;

  function spark(x, y, dx, dy, dur) {
    if (calm || reduce) return;
    var s;
    if (pool.length < 28) {
      s = el('i', 'fx-spark');
      s.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(s);
      pool.push(s);
    } else {
      s = pool[pi++ % pool.length];
    }
    var sz = rnd(11, 17).toFixed(0);
    s.innerHTML = pick(PARTICLE_SVGS);
    s.style.cssText = 'position:fixed;pointer-events:none;z-index:9999;will-change:transform,opacity;left:' + x + 'px;top:' + y + 'px;width:' + sz + 'px;height:' + sz + 'px';
    if (s._a) s._a.cancel();
    s._a = s.animate(
      [
        { transform: 'translate3d(-50%,-50%,0) rotate3d(1,1,0,0deg) scale(1)', opacity: 0.92 },
        { transform: 'translate3d(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px),0) rotate3d(1,1,1,200deg) scale(.25)', opacity: 0 }
      ],
      { duration: dur || 850, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
    );
  }

  doc.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.btn-coral, .btn-outline, .btn-navy, .btn-white, .btn-ghost, .btn-header-vol');
    if (!t) return;
    if (!calm && !reduce) {
      var r = t.getBoundingClientRect();
      var s = el('span', 'fx-ripple');
      var size = Math.max(r.width, r.height);
      s.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size / 2) + 'px;top:' + (e.clientY - r.top - size / 2) + 'px';
      t.appendChild(s);
      setTimeout(function () { s.remove(); }, 650);
    }
    if (t.matches('.btn-coral, .btn-white, .btn-ghost, .btn-navy, .btn-header-vol')) {
      for (var i = 0; i < 6; i++) {
        var a = (Math.PI * 2 * i) / 6;
        var d = rnd(45, 85);
        spark(e.clientX, e.clientY, Math.cos(a) * d, Math.sin(a) * d, 750);
      }
    }
  });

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
    for (var i = 0; i < (n || 32); i++) {
      var c = el('i', 'confetti');
      var sz = rnd(12, 20).toFixed(0);
      c.innerHTML = pick(PARTICLE_SVGS);
      c.style.cssText = 'position:fixed;top:-30px;pointer-events:none;z-index:9998;left:' + rnd(0, 100) + 'vw;width:' + sz + 'px;height:' + sz + 'px';
      doc.body.appendChild(c);
      c.animate(
        [
          { transform: 'translate3d(0,0,0) rotate3d(1,1,0,0deg)', opacity: 0.95 },
          { transform: 'translate3d(' + rnd(-75, 75) + 'px,' + (innerHeight + 60) + 'px,0) rotate3d(1,1,1,' + rnd(-480, 480) + 'deg)', opacity: 0.8 }
        ],
        { duration: rnd(2000, 3200), delay: rnd(0, 500), easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'both' }
      ).onfinish = (function (x) { return function () { x.remove(); }; })(c);
    }
  }

  var logo = $('.brand-logo');
  var logoClicks = 0;
  var logoTimer;
  if (logo) {
    logo.addEventListener('click', function () {
      logoClicks++;
      clearTimeout(logoTimer);
      logoTimer = setTimeout(function () { logoClicks = 0; }, 1800);
      if (logoClicks >= 5) {
        logoClicks = 0;
        flash('<span class="av">' + ICONS.sparkle + '</span><span><b>Дякуємо, що ти з нами!</b><small>Разом сильніші</small></span>', 3500);
        confetti(34);
      }
    });
  }

  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var kpos = 0;
  doc.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = (k === KONAMI[kpos]) ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos !== KONAMI.length) return;
    kpos = 0;
    flash('<span class="av av--navy">' + ICONS.rocket + '</span><span><b>Секретний політ!</b><small>Ти активував бонусну пасхалку</small></span>', 4000);
    confetti(45);
  });

  /* ========================================================================
     РОЗДІЛ 7. ОБРОБНИК ПРОКРУТКИ, НАВІГАЦІЙНІ ТОЧКИ ТА КНОПКА «НАГОРУ»
     ======================================================================== */
  var header = $('header');
  var layer = $('.bg-layer');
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
      var y = scrollY;
      var max = html.scrollHeight - innerHeight;
      var p = max > 0 ? clamp(y / max, 0, 1) : 0;
      if (header) {
        header.classList.toggle('fx-scrolled', y > 8);
        header.style.setProperty('--p', p);
      }
      if (scrollBar) scrollBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      up.classList.toggle('show', y > 600);
      if (ring) ring.style.strokeDashoffset = 119.4 * (1 - p);
      if (layer && !calm && !reduce) layer.style.translate = '0 ' + (-y * 0.05).toFixed(1) + 'px';
      var onHome = $('#screen-home.active') && y > 300;
      dots.classList.toggle('show', !!onHome);
      if (onHome) {
        var cur = 0;
        secs.forEach(function (s, i) {
          if (s.n.getBoundingClientRect().top < innerHeight * 0.4) cur = i;
        });
        secs.forEach(function (s, i) { s.b.classList.toggle('on', i === cur); });
      }
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ========================================================================
     РОЗДІЛ 8. МИША: 3D-НАХИЛ КАРТОК, МАГНІТНІ КНОПКИ ТА ПЕРСПЕКТИВА ФОНУ
     ======================================================================== */
  var mouse = { x: -999, y: -999 };
  if (fine && !reduce) {
    var glow = el('div', 'cursor-glow');
    glow.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(glow);
    var lastEv = null;
    var mraf = 0;
    var tiltEl = null;
    var magEl = null;

    var onMove = function () {
      mraf = 0;
      var e = lastEv;
      if (!e || calm) return;
      glow.style.transform = 'translate3d(' + (e.clientX - 210) + 'px,' + (e.clientY - 210) + 'px,0)';

      var card = e.target.closest && e.target.closest(
        '.card-v, .discount-card, .team-member-card, .level-card, .cat-tile, .step, .invite-card, .bonus-invite-box, .detail-meta-box, .detail-side-card, .value-box'
      );
      if (tiltEl && tiltEl !== card) {
        tiltEl.style.transform = '';
        tiltEl.classList.remove('fx-tilt');
        tiltEl = null;
      }
      if (card) {
        var r = card.getBoundingClientRect();
        var mx = e.clientX - r.left;
        var my = e.clientY - r.top;
        var x = mx / r.width - 0.5;
        var y = my / r.height - 0.5;
        card.style.setProperty('--mx', mx.toFixed(0) + 'px');
        card.style.setProperty('--my', my.toFixed(0) + 'px');
        card.classList.add('fx-tilt');
        card.style.transform = 'perspective(1000px) rotateX(' + (-y * 4.5).toFixed(2) + 'deg) rotateY(' + (x * 5.2).toFixed(2) + 'deg) translateY(-5px)';
        tiltEl = card;
      }

      var mag = e.target.closest && e.target.closest(
        '.hero-btns .btn-coral, .hero-btns .btn-outline, .btn-header-vol, .cta-banner button, .newsletter .btn-coral'
      );
      if (magEl && magEl !== mag) {
        magEl.style.translate = '';
        magEl = null;
      }
      if (mag) {
        var b = mag.getBoundingClientRect();
        mag.style.translate = ((e.clientX - b.left - b.width / 2) * 0.16).toFixed(1) + 'px ' + ((e.clientY - b.top - b.height / 2) * 0.24).toFixed(1) + 'px';
        magEl = mag;
      }

      var archBg = $('.arch-3d-bg');
      if (archBg) {
        var px = (e.clientX / innerWidth - 0.5) * 18;
        var py = (e.clientY / innerHeight - 0.5) * 14;
        archBg.style.setProperty('--px', px.toFixed(1) + 'px');
        archBg.style.setProperty('--py', py.toFixed(1) + 'px');
      }
    };

    doc.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      lastEv = e;
      if (!mraf) mraf = requestAnimationFrame(onMove);
    }, { passive: true });
    doc.addEventListener('mouseleave', function () { mouse.x = mouse.y = -999; });
  }

  /* ========================================================================
     РОЗДІЛ 9. ГОЛОВНА: ПАРАЛАКС МАПИ, ЗУМ ТА ГЕНЕРАТОР «ДОБРОЇ СПРАВИ»
     ======================================================================== */
  var hero = $('.hero-map-decor');
  if (hero && fine && !reduce) {
    var items = $$('.badge-pop, .glass', hero);
    hero.addEventListener('mousemove', function (e) {
      if (calm) return;
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      items.forEach(function (it, i) {
        var d = 10 + (i % 3) * 8;
        it.style.transform = 'translate3d(' + (-x * d).toFixed(1) + 'px,' + (-y * d).toFixed(1) + 'px,0)';
      });
    });
    hero.addEventListener('mouseleave', function () {
      items.forEach(function (it) { it.style.transform = ''; });
    });
  }

  var heroEl = doc.getElementById('hero-map-container');
  function heroMapObj() {
    return typeof heroMap !== 'undefined' ? heroMap : null;
  }
  if (hero && heroEl) {
    var zoom = el('div', 'map-zoom');
    [
      ['+', 'Наблизити', function (m) { m.zoomIn(); }],
      ['−', 'Віддалити', function (m) { m.zoomOut(); }],
      ['◎', 'До центру Вінниці', function (m) { m.flyTo([49.2331, 28.4682], 12); }]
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

  /* Генератор доброї справи дня — виключно з об'ємними SVG-іконками */
  var DEEDS = [
    [ICONS.deedBox, 'Принеси теплі речі на пункт збору', 'Збір речей'],
    [ICONS.deedFood, 'Збери продуктовий набір для родини', 'Продукти'],
    [ICONS.deedCare, 'Допоможи літній людині поруч', 'Допомога людям'],
    [ICONS.deedChat, 'Підтримай того, кому зараз важко', 'Психологічна підтримка'],
    [ICONS.deedEco, 'Долучись до прибирання парку', 'Екологія']
  ];

  var deedBtn = el('button', 'deed-btn', ICONS.dice);
  deedBtn.type = 'button';
  deedBtn.title = 'Добра справа дня';
  deedBtn.setAttribute('aria-label', 'Добра справа дня');

  var deedCard = el(
    'div',
    'deed-card',
    '<small>Твоя добра справа</small>' +
    '<div class="deed-icon" style="display:flex;justify-content:center;margin:8px 0"></div>' +
    '<div class="deed-text"></div>' +
    '<button type="button" class="btn-coral">Знайти на мапі →</button>'
  );
  deedCard.hidden = true;
  doc.body.appendChild(deedCard);
  doc.body.appendChild(deedBtn);

  var deed = DEEDS[0];
  var deedTimer;

  function showDeed(d) {
    deed = d;
    $('.deed-icon', deedCard).innerHTML = d[0];
    $('.deed-text', deedCard).textContent = d[1];
  }

  function spinDeed(n) {
    showDeed(DEEDS[(DEEDS.indexOf(deed) + 1 + ((Math.random() * 4) | 0)) % DEEDS.length]);
    if (n > 0) {
      deedTimer = setTimeout(function () { spinDeed(n - 1); }, 60 + (14 - n) * 14);
    } else {
      deedCard.classList.add('deed-done');
    }
  }

  deedBtn.onclick = function () {
    clearTimeout(deedTimer);
    deedCard.hidden = false;
    deedCard.classList.remove('deed-done');
    spinDeed(14);
  };

  $('.btn-coral', deedCard).onclick = function () {
    deedCard.hidden = true;
    navigateTo('screen-map');
    if (typeof chooseCategory === 'function') chooseCategory(deed[2]);
  };

  doc.addEventListener('click', function (e) {
    if (!deedCard.contains(e.target) && e.target !== deedBtn) deedCard.hidden = true;
  });

  /* ========================================================================
     РОЗДІЛ 10. ІНТЕРАКТИВНІ ФІШКИ НА ВКЛАДКАХ (БЕЗ ЖОДНОГО СМАЙЛА)
     ======================================================================== */
  var bar = $('.filters-toolbar');
  if (bar) {
    var near = el('button', 'btn-outline near-me', ICONS.pin + ' <span>Біля мене</span>');
    var me;
    near.type = 'button';
    near.onclick = function () {
      if (!navigator.geolocation || typeof leafletMap === 'undefined' || !leafletMap) {
        flash('<span class="av av--navy">' + ICONS.pin + '</span><span><b>Геолокація недоступна</b><small>Увімкніть доступ до місця у браузері</small></span>', 3500);
        return;
      }
      near.innerHTML = ICONS.clock + ' <span>Шукаю…</span>';
      leafletMap.once('locationfound', function (e) {
        near.innerHTML = ICONS.pin + ' <span>Біля мене</span>';
        if (me) me.remove();
        me = L.marker(e.latlng, {
          icon: L.divIcon({ className: 'me-wrap', html: '<i class="me-pulse"></i>', iconSize: [18, 18] })
        }).addTo(leafletMap);
      });
      leafletMap.once('locationerror', function () {
        near.innerHTML = ICONS.pin + ' <span>Біля мене</span>';
        flash('<span class="av av--navy">' + ICONS.pin + '</span><span><b>Не вдалося визначити місце</b><small>Дозвольте геолокацію у налаштуваннях</small></span>', 4000);
      });
      leafletMap.locate({ setView: true, maxZoom: 14 });
    };
    bar.appendChild(near);
  }

  /* Калькулятор бонусів */
  var dgrid = doc.getElementById('discounts-public-grid');
  if (dgrid && dgrid.previousElementSibling) {
    var calc = el(
      'div',
      'h-card calc',
      '<div><b class="calc__t">' + ICONS.calc + ' Скільки бонусів я отримаю?</b>' +
      '<label class="calc__r">Годин волонтерства: <b id="calc-h">3</b><input type="range" id="calc-range" min="1" max="12" value="3"></label></div>' +
      '<div class="calc__d"><button type="button" data-m="1" class="on">Легко ×1</button><button type="button" data-m="1.5">Середньо ×1.5</button><button type="button" data-m="2">Складно ×2</button></div>' +
      '<div class="calc__out"><b id="calc-b">30</b><span>бонусів ≈ <i id="calc-uah" style="font-style:normal">30</i> ₴ знижки</span></div>'
    );
    dgrid.parentNode.insertBefore(calc, dgrid.previousElementSibling);
    var mult = 1;
    var range = $('#calc-range', calc);
    var upd = function () {
      var n = Math.round(10 * range.value * mult);
      var b = $('#calc-b', calc);
      $('#calc-h', calc).textContent = range.value;
      b.textContent = n;
      $('#calc-uah', calc).textContent = n;
      b.classList.remove('pop');
      void b.offsetWidth;
      b.classList.add('pop');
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

  /* Думка дня у кабінеті волонтера */
  var cabMenu = $('.cab-nav-menu');
  if (cabMenu) {
    var Q = [
      'Маленька допомога сьогодні — велика зміна завтра.',
      'Добро не потребує причини, лише небайдужих рук.',
      'Одна година твого часу може змінити чийсь день.',
      'Разом ми сильніші, ніж здається.',
      'Найкращий час підтримати інших — зараз.',
      'Турбота починається з уваги до людей поруч.',
      'Кожна велика ініціатива починається з однієї людини.'
    ];
    cabMenu.parentNode.appendChild(
      el('div', 'quote-day', '<small>' + ICONS.bulb + ' Думка дня</small><p>' + Q[Math.floor(Date.now() / 864e5) % Q.length] + '</p>')
    );
  }

  /* Печатка вдячності на сторінці спонсорів */
  var seal = $('#screen-sponsors .sponsors-layout > div:first-child > div:nth-child(2)');
  if (seal) {
    seal.classList.add('seal-wrap');
    seal.innerHTML = '<svg viewBox="0 0 120 120"><defs><path id="sealp" d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0"/></defs><text><textPath href="#sealp" textLength="290">ДЯКУЄМО • ЗА ПІДТРИМКУ •</textPath></text></svg><span>★</span>';
  }

  /* Індикатор надійності пароля */
  var pw = doc.getElementById('reg-password');
  if (pw) {
    var meter = el('div', 'pw-meter', '<span></span><span></span><span></span><span></span><em></em>');
    pw.parentNode.appendChild(meter);
    var PL = ['', 'Слабкий', 'Середній', 'Хороший', 'Надійний'];
    pw.addEventListener('input', function () {
      var v = pw.value;
      var s = 0;
      if (v.length >= 6) s++;
      if (v.length >= 10) s++;
      if (/\p{Ll}/u.test(v) && /\p{Lu}/u.test(v)) s++;
      if (/\d/.test(v) && /[^\p{L}\d\s]/u.test(v)) s++;
      meter.dataset.s = v ? s : 0;
      $('em', meter).textContent = v ? (PL[s] || 'Короткий') : '';
    });
  }

  /* Лічильник символів та копіювання контактів */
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
      var done = function () {
        flash('<span class="av av--green">' + ICONS.check + '</span><span><b>Скопійовано</b><small>' + txt + '</small></span>', 2500);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done);
      else done();
    });
  });

  /* Друкована машинка у формі підписки */
  var nl = $('.newsletter__form .input-volo');
  if (nl && !reduce) {
    var PH = ['your@email.com', 'нові збори у твоєму місті', 'без спаму, раз на тиждень'];
    var pj = 0;
    var pk = 0;
    var del = false;
    (function type() {
      if (doc.activeElement !== nl && !calm) {
        var w = PH[pj];
        pk += del ? -1 : 1;
        nl.placeholder = w.slice(0, pk) || ' ';
        if (!del && pk === w.length) {
          del = true;
          return setTimeout(type, 1800);
        }
        if (del && pk === 0) {
          del = false;
          pj = (pj + 1) % PH.length;
        }
      }
      setTimeout(type, del ? 35 : 80);
    })();
  }

  /* ========================================================================
     РОЗДІЛ 11. РАКЕТА ПІДТРИМКИ У ФУТЕРІ ТА ПОЛІТ ПО ПЕТЛІ (КРУЖКУ)
     ======================================================================== */
  var rocketPending = 0;
  var rocketTimer = null;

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

  window.addEventListener('pagehide', function () {
    if (rocketPending) flushRockets();
  });

  /* Запуск ракети, яка летить по екрану і робить кружок (петлю 360°) */
  function launchLoopingRocket(startX, startY) {
    if (calm || reduce) return;
    var r = el(
      'div',
      'rocket-loop-clone',
      '<svg viewBox="0 0 64 64" width="100%" height="100%">' +
        '<defs><linearGradient id="rkBody" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#ff8a75"/><stop offset="100%" stop-color="#ea5640"/>' +
        '</linearGradient></defs>' +
        '<path d="M12 44c-4 3-5 12-5 12s9-1 12-5c2-2 2-5 0-7s-5-2-7 0z" fill="#ff9d76"/>' +
        '<path d="M30 38l-8-8c3-9 11-18 28-20-2 17-11 25-20 28z" fill="url(#rkBody)" stroke="#1b2a47" stroke-width="2.5"/>' +
        '<circle cx="38" cy="24" r="5" fill="#ffffff" stroke="#1b2a47" stroke-width="2.2"/>' +
        '<path d="M22 30H12s2-8 6-10c4-2 10 0 10 0M30 38v10s8-2 10-6c2-4 0-10 0-10" fill="#1b2a47"/>' +
      '</svg>'
    );
    r.style.left = startX + 'px';
    r.style.top = startY + 'px';
    doc.body.appendChild(r);

    // Траєкторія з повною петлею (кружком) вліво-вгору
    var anim = r.animate([
      { transform: 'translate3d(-50%,-50%,0) rotate(-10deg) scale(1)', opacity: 1, offset: 0 },
      { transform: 'translate3d(calc(-50% - 140px),calc(-50% - 130px),0) rotate(-25deg) scale(1.12)', opacity: 1, offset: 0.22 },
      { transform: 'translate3d(calc(-50% - 260px),calc(-50% - 210px),0) rotate(-115deg) scale(1.15)', opacity: 1, offset: 0.40 },
      { transform: 'translate3d(calc(-50% - 180px),calc(-50% - 310px),0) rotate(-205deg) scale(1.1)', opacity: 1, offset: 0.58 },
      { transform: 'translate3d(calc(-50% - 90px),calc(-50% - 220px),0) rotate(-295deg) scale(1.05)', opacity: 1, offset: 0.74 },
      { transform: 'translate3d(calc(-50% - 360px),calc(-50% - 460px),0) rotate(-385deg) scale(.65)', opacity: 0, offset: 1 }
    ], {
      duration: 1950,
      easing: 'cubic-bezier(.35,.05,.25,1)',
      fill: 'forwards'
    });

    // Іскри вздовж польоту
    var trailCount = 0;
    var trailTimer = setInterval(function () {
      trailCount++;
      var rect = r.getBoundingClientRect();
      if (rect.width > 0) {
        spark(rect.left + rect.width * 0.65, rect.top + rect.height * 0.65, rnd(-25, 25), rnd(15, 45), 650);
      }
      if (trailCount >= 14) clearInterval(trailTimer);
    }, 110);

    anim.onfinish = function () {
      clearInterval(trailTimer);
      r.remove();
    };
  }

  var fi = $('.footer-inner');
  if (fi) {
    var hearts = parseInt(store('hearts') || '0', 10) || 0;
    var hb = el('button', 'heart-btn', '<em class="hb-ico" style="display:inline-flex">' + ICONS.rocket + '</em> <span>' + hearts + '</span>');
    hb.type = 'button';
    hb.title = 'Запустити ракету підтримки з петлею!';
    hb.setAttribute('aria-label', 'Запустити ракету підтримки');
    hb.onclick = function (e) {
      hearts++;
      store('hearts', String(hearts));
      queueRocket();
      $('span', hb).textContent = hearts;
      hb.classList.remove('beat');
      void hb.offsetWidth;
      hb.classList.add('beat');
      launchLoopingRocket(e.clientX, e.clientY);
      for (var i = 0; i < 6; i++) {
        spark(e.clientX, e.clientY, rnd(-55, 55), rnd(-95, -35), 850);
      }
      if (hearts % 10 === 0) {
        flash('<span class="av av--navy">' + ICONS.rocket + '</span><span><b>' + hearts + ' запусків!</b><small>Дякуємо за підтримку громади</small></span>');
        confetti(26);
      }
    };
    var lastP = $('p', fi);
    fi.insertBefore(hb, lastP);
    if (lastP) {
      lastP.innerHTML = lastP.innerHTML.replace(/💙\s*💛/g, '<span class="footer-hearts">' + ICONS.heartSolid + '</span>');
    }
  }

  /* ========================================================================
     РОЗДІЛ 12. ШВИДКИЙ ПОШУК ПО САЙТУ («/» АБО CTRL+K) БЕЗ СМАЙЛІВ
     ======================================================================== */
  var CMD = [
    [ICONS.home, 'Головна', 'screen-home'],
    [ICONS.map, 'Мапа ініціатив', 'screen-map'],
    [ICONS.gift, 'Бонуси', 'screen-bonuses'],
    [ICONS.user, 'Особистий кабінет', 'screen-cabinet'],
    [ICONS.star, 'Спонсори', 'screen-sponsors'],
    [ICONS.heart, 'Про нас', 'screen-about'],
    [ICONS.edit, 'Стати волонтером', 'screen-register'],
    [ICONS.key, 'Вхід', 'screen-login'],
    [ICONS.mail, 'Зв’язатися з нами', 'screen-contact']
  ];

  var pal = el(
    'div',
    'palette',
    '<div class="palette__box" role="dialog" aria-label="Швидкий пошук">' +
    '<input type="text" placeholder="Куди перейти? Почни вводити…" aria-label="Пошук">' +
    '<ul></ul>' +
    '<small>↑ ↓ — вибір · Enter — перейти · Esc — закрити</small>' +
    '</div>'
  );
  pal.hidden = true;
  doc.body.appendChild(pal);

  var pIn = $('input', pal);
  var pUl = $('ul', pal);
  var pSel = 0;
  var pList = CMD;

  function pRender() {
    pUl.innerHTML = '';
    pList.forEach(function (c, i) {
      var li = el('li', i === pSel ? 'on' : '', '<span style="display:inline-flex;align-items:center;color:var(--primary)">' + c[0] + '</span>' + c[1]);
      li.onclick = function () { pGo(c); };
      li.onmouseenter = function () {
        pSel = i;
        $$('li', pUl).forEach(function (x, j) { x.classList.toggle('on', j === i); });
      };
      pUl.appendChild(li);
    });
    if (!pList.length) pUl.innerHTML = '<li class="empty">Нічого не знайдено</li>';
  }

  function pGo(c) {
    pClose();
    navigateTo(c[2]);
    scrollTo(0, 0);
  }

  function pOpen() {
    pal.hidden = false;
    pIn.value = '';
    pList = CMD;
    pSel = 0;
    pRender();
    pIn.focus();
  }

  function pClose() {
    pal.hidden = true;
  }

  pIn.addEventListener('input', function () {
    var q = pIn.value.trim().toLowerCase();
    pList = CMD.filter(function (c) { return c[1].toLowerCase().indexOf(q) > -1; });
    pSel = 0;
    pRender();
  });

  pIn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') {
      pSel = Math.min(pSel + 1, pList.length - 1);
      e.preventDefault();
      pRender();
    } else if (e.key === 'ArrowUp') {
      pSel = Math.max(pSel - 1, 0);
      e.preventDefault();
      pRender();
    } else if (e.key === 'Enter' && pList[pSel]) {
      pGo(pList[pSel]);
    }
  });

  pal.addEventListener('mousedown', function (e) {
    if (e.target === pal) pClose();
  });

  doc.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') || e.target.isContentEditable;
    if (e.key === 'Escape' && !pal.hidden) pClose();
    else if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      pal.hidden ? pOpen() : pClose();
    }
  });

  if (footerLinks) {
    var sk = el('a', 'footer-pill-link', ICONS.search + '<span>Швидкий пошук</span>');
    sk.onclick = pOpen;
    footerLinks.appendChild(sk);
  }

  /* ========================================================================
     РОЗДІЛ 13. ЧИСТИЙ 3D-ФОН: СІТКА ПЕРСПЕКТИВИ + МЕРЕЖА ВОЛОНТЕРІВ
     ======================================================================== */
  if (!reduce) {
    var cv = el('canvas', 'net-bg');
    cv.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(cv);
    var cx = cv.getContext('2d');
    var W, H;
    var pts = [];
    var R2 = 115 * 115;
    var M2 = 160 * 160;
    var LV = ['rgba(27,42,71,.06)', 'rgba(27,42,71,.11)', 'rgba(27,42,71,.17)'];
    var rT;

    var resize = function () {
      W = cv.width = innerWidth;
      H = cv.height = innerHeight;
      var n = (innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4) ? 18 : 28;
      pts = [];
      for (var i = 0; i < n; i++) {
        pts.push({ x: rnd(0, W), y: rnd(0, H), dx: rnd(-0.2, 0.2), dy: rnd(-0.2, 0.2) });
      }
    };
    addEventListener('resize', function () {
      clearTimeout(rT);
      rT = setTimeout(resize, 200);
    });
    resize();

    var lastF = 0;
    (function frame(t) {
      requestAnimationFrame(frame);
      if (doc.hidden || calm || t - lastF < 33) return;
      lastF = t;
      cx.clearRect(0, 0, W, H);
      var P = [new Path2D(), new Path2D(), new Path2D()];
      var dp = new Path2D();
      var i, j, a, b, dx, dy, d, k;

      for (i = 0; i < pts.length; i++) {
        a = pts[i];
        a.x = (a.x + a.dx + W) % W;
        a.y = (a.y + a.dy + H) % H;
        for (j = i + 1; j < pts.length; j++) {
          b = pts[j];
          dx = a.x - b.x;
          dy = a.y - b.y;
          d = dx * dx + dy * dy;
          if (d < R2) {
            k = d < R2 * 0.16 ? 2 : d < R2 * 0.49 ? 1 : 0;
            P[k].moveTo(a.x, a.y);
            P[k].lineTo(b.x, b.y);
          }
        }
        dx = a.x - mouse.x;
        dy = a.y - mouse.y;
        d = dx * dx + dy * dy;
        if (d < M2) {
          cx.strokeStyle = 'rgba(234,86,64,' + ((1 - d / M2) * 0.45).toFixed(2) + ')';
          cx.beginPath();
          cx.moveTo(a.x, a.y);
          cx.lineTo(mouse.x, mouse.y);
          cx.stroke();
        }
        dp.moveTo(a.x + 2, a.y);
        dp.arc(a.x, a.y, 2, 0, 6.283);
      }
      for (k = 0; k < 3; k++) {
        cx.strokeStyle = LV[k];
        cx.stroke(P[k]);
      }
      cx.fillStyle = 'rgba(27,42,71,.18)';
      cx.fill(dp);
    })(0);

    var box = $('.bubbles');
    if (box) box.innerHTML = '';
  }

  /* ========================================================================
     РОЗДІЛ 14. ДЕТАЛЬНА СТОРІНКА ІНІЦІАТИВИ, ГОДИННИК ТА СЕРІЯ ДНІВ
     ======================================================================== */
  ['apply-success-box', 'org-create-success', 'settings-success-box'].forEach(function (id) {
    var n = doc.getElementById(id);
    if (!n) return;
    var was = n.style.display !== 'none';
    new MutationObserver(function () {
      var vis = n.style.display !== 'none';
      if (vis && !was) confetti(36);
      was = vis;
    }).observe(n, { attributes: true, attributeFilter: ['style'] });
  });

  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#d-save-btn');
    if (!b) return;
    for (var i = 0; i < 6; i++) {
      spark(e.clientX, e.clientY, rnd(-50, 50), rnd(-100, -35), 850);
    }
  });

  var actRow = $('.detail-act-row');
  if (actRow) {
    var sh = el('button', 'btn-outline', ICONS.share + ' <span>Поділитися</span>');
    sh.type = 'button';
    sh.onclick = function () {
      var t = $('#d-title');
      var url = location.href;
      var title = (t && t.textContent.trim()) || doc.title;
      if (navigator.share) {
        navigator.share({ title: title, url: url }).catch(function () {});
        return;
      }
      var done = function () {
        flash('<span class="av av--green">' + ICONS.check + '</span><span><b>Посилання скопійовано</b><small>Надішли його друзям</small></span>', 3000);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done);
      else done();
    };
    actRow.appendChild(sh);
  }

  function phoneFmt(v) {
    var d = v.replace(/\D/g, '');
    if (d.indexOf('380') === 0) d = d.slice(3);
    else if (d.charAt(0) === '0') d = d.slice(1);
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

  var CLOSERS = { modalHowItWorks: 'closeHowItWorksModal', modalSponsor: 'closeSponsorModal' };
  function closeModal(m) {
    var fn = CLOSERS[m.id];
    if (fn && typeof window[fn] === 'function') window[fn]();
    else m.classList.remove('active', 'open', 'show');
  }
  function modalOpen(m) {
    return /(^|\s)(active|open|show)(\s|$)/.test(m.className);
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.modal-how-backdrop').forEach(function (m) { if (modalOpen(m)) closeModal(m); });
  });
  doc.addEventListener('mousedown', function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains('modal-how-backdrop') && modalOpen(t)) closeModal(t);
  });

  addEventListener('offline', function () {
    flash('<span class="av av--navy">' + ICONS.wifiOff + '</span><span><b>Немає інтернету</b><small>Деякі дані можуть не завантажитись</small></span>', 5000);
  });
  addEventListener('online', function () {
    flash('<span class="av av--green">' + ICONS.check + '</span><span><b>Зʼєднання відновлено</b><small>Все працює стабільно</small></span>', 3000);
  });

  var baseTitle = doc.title;
  doc.addEventListener('visibilitychange', function () {
    if (doc.hidden) {
      baseTitle = doc.title;
      doc.title = 'VOLOMAP — нові ініціативи чекають на тебе';
    } else {
      doc.title = baseTitle;
    }
  });

  function lazyImgs() {
    $$('img:not([loading])').forEach(function (i) {
      if (!i.closest('header, .hero-box, .brand-logo')) i.loading = 'lazy';
    });
  }
  lazyImgs();
  var lz = new MutationObserver(lazyImgs);
  DYNAMIC_IDS.forEach(function (id) {
    var c = doc.getElementById(id);
    if (c) lz.observe(c, { childList: true });
  });

  /* Чіп із локацією та часом у Вінниці */
  var chipHost = $('.hero-rotator');
  if (chipHost) {
    var chip = el('div', 'hero-chip');
    chipHost.parentNode.insertBefore(chip, chipHost.nextSibling);
    var updChip = function () {
      var now = new Date();
      var t;
      try {
        t = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' }).format(now);
      } catch (e) {
        t = now.toTimeString().slice(0, 5);
      }
      var s = 'Вінниця · ' + t + ' · Активні ініціативи';
      if (now.getMonth() === 11) {
        var d = Math.ceil((new Date(now.getFullYear() + 1, 0, 1) - now) / 864e5);
        if (d > 0) s += ' · до Нового року ' + d + ' дн.';
      }
      chip.innerHTML = ICONS.pin + '<span>' + s + '</span>';
    };
    updChip();
    setInterval(updChip, 30000);
  }

  /* Підказка «Гортай» */
  var stHint = el('style');
  stHint.textContent = [
    '.scroll-hint{display:none;position:fixed;left:50%;bottom:16px;z-index:3500;transform:translateX(-50%);flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--gray-muted);pointer-events:none;transition:opacity .35s ease}',
    'body:has(#screen-home.active) .scroll-hint{display:flex}',
    '.scroll-hint.hide{opacity:0}',
    '.scroll-hint i{font-style:normal;font-size:18px;color:var(--primary);animation:fxBob 1.6s ease-in-out infinite}',
    '.skip-link{position:fixed;left:12px;top:-60px;z-index:9000;padding:10px 16px;border-radius:10px;background:var(--dark);color:#fff;font-weight:700}',
    '.skip-link:focus{top:12px}',
    '.deed-btn.wiggle{animation:fxWiggle .9s ease}',
    'html.calm .scroll-hint{display:none!important}'
  ].join('\n');
  doc.head.appendChild(stHint);

  var hint = el('div', 'scroll-hint', '<span>Гортай</span><i>↓</i>');
  hint.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(hint);
  addEventListener('scroll', function () { hint.classList.toggle('hide', scrollY > 80); }, { passive: true });

  /* Серія щоденних візитів */
  var todayStr = new Date().toDateString();
  var lastVisit = store('lastVisit');
  var streak = parseInt(store('streak') || '0', 10) || 0;
  if (lastVisit !== todayStr) {
    streak = (lastVisit === new Date(Date.now() - 864e5).toDateString()) ? streak + 1 : 1;
    store('streak', String(streak));
    store('lastVisit', todayStr);
    if (streak > 1) {
      setTimeout(function () {
        if (!calm) {
          flash('<span class="av">' + ICONS.flame + '</span><span><b>' + streak + ' дн. поспіль на платформі!</b><small>Дякуємо за твою активність</small></span>', 5000);
        }
      }, 6600);
    }
  }

  var skip = el('a', 'skip-link', 'Перейти до вмісту');
  skip.href = '#';
  skip.onclick = function (e) {
    e.preventDefault();
    var v = $('.screen-view.active');
    if (v) {
      v.setAttribute('tabindex', '-1');
      v.focus({ preventScroll: true });
      v.scrollIntoView();
    }
  };
  doc.body.insertBefore(skip, doc.body.firstChild);

  if (!reduce) {
    setInterval(function () {
      if (calm || !deedCard.hidden) return;
      deedBtn.classList.add('wiggle');
      setTimeout(function () { deedBtn.classList.remove('wiggle'); }, 950);
    }, 18000);
  }

  /* ========================================================================
     РОЗДІЛ 15. ВІТАЛЬНА АНІМАЦІЯ ТА СВІТЛИЙ 3D-АРХІТЕКТУРНИЙ ФОН
     ======================================================================== */
  var stWelcome = el('style');
  stWelcome.textContent = [
    '.welcome{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;padding:20px;overflow:hidden;font-family:var(--font-body);',
    'background:radial-gradient(circle at 20% 25%,rgba(234,86,64,.14),transparent 46%),radial-gradient(circle at 80% 75%,rgba(27,42,71,.12),transparent 48%),#f8f4ee;',
    'transition:opacity .65s cubic-bezier(.22,1,.36,1),transform .65s cubic-bezier(.22,1,.36,1)}',
    '.welcome.out{opacity:0;transform:translateY(-6vh) scale(1.04);pointer-events:none}',
    '.welcome__card{position:relative;z-index:1;text-align:center;max-width:540px}',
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
    '.welcome__story span{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:999px;background:#fff;box-shadow:var(--shadow-sm);font-size:13px;font-weight:700;opacity:0;animation:fxUp .5s cubic-bezier(.22,1,.36,1) forwards}',
    '.welcome__story span .vm-ico{color:var(--primary)}',
    '.welcome__story span:nth-child(1){animation-delay:1.3s}.welcome__story span:nth-child(2){animation-delay:1.9s}.welcome__story span:nth-child(3){animation-delay:2.5s}',
    '.welcome__bar{height:6px;width:220px;margin:0 auto 14px;border-radius:6px;background:rgba(27,42,71,.1);overflow:hidden}',
    '.welcome__bar i{display:block;height:100%;width:100%;border-radius:6px;background:var(--coral-grad);transform-origin:left;transform:scaleX(0);animation:welBar 3.8s linear forwards}',
    '@keyframes welBar{to{transform:scaleX(1)}}',
    '.welcome__skip{padding:11px 22px;border:0;border-radius:10px;background:var(--dark);color:#fff;font-weight:700;font-size:14px;transition:background .25s ease,transform .25s ease}',
    '.welcome__skip:hover{background:var(--primary);transform:translateY(-1px)}',
    '.brand-logo.logo-pop .brand-icon-box img{animation:fxWiggle .9s ease}',
    '@media (max-width:760px){.wm{width:130px;height:140px}.welcome__brand{font-size:36px}}',

    '.arch-3d-bg{position:fixed;inset:0;z-index:-2;pointer-events:none;overflow:hidden;--px:0px;--py:0px;background:linear-gradient(180deg,#fcfaf7 0%,#f6f2ec 100%);transition:background .6s ease}',
    '.arch-3d-bg.is-night{background:linear-gradient(180deg,#121d2c 0%,#1a2840 100%)}',
    '.arch-3d-grid{position:absolute;inset:-8%;background-image:linear-gradient(to right,rgba(27,42,71,.045) 1px,transparent 1px),linear-gradient(to bottom,rgba(27,42,71,.045) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse 75% 70% at 50% 42%,#000 35%,transparent 95%);-webkit-mask-image:radial-gradient(ellipse 75% 70% at 50% 42%,#000 35%,transparent 95%);transform:perspective(900px) rotateX(18deg) translate3d(var(--px),var(--py),0);transition:transform .25s ease-out}',
    '.arch-3d-bg.is-night .arch-3d-grid{background-image:linear-gradient(to right,rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.05) 1px,transparent 1px)}',
    '.arch-3d-orb{position:absolute;border-radius:50%;filter:blur(2px);transition:transform .35s ease-out}',
    '.arch-3d-orb--1{top:-120px;right:-90px;width:460px;height:460px;background:radial-gradient(circle at 35% 35%,rgba(234,86,64,.14),rgba(234,86,64,.03) 55%,transparent 75%);transform:translate3d(calc(var(--px) * -1.2),calc(var(--py) * -1.2),0)}',
    '.arch-3d-orb--2{bottom:-140px;left:-100px;width:520px;height:520px;background:radial-gradient(circle at 60% 40%,rgba(27,42,71,.11),rgba(27,42,71,.02) 55%,transparent 75%);transform:translate3d(calc(var(--px) * 1.1),calc(var(--py) * 1.1),0)}',
    '.arch-3d-ring{position:absolute;top:18%;right:6%;width:220px;height:220px;border-radius:50%;border:1px solid rgba(234,86,64,.16);box-shadow:inset 0 0 30px rgba(255,255,255,.65);transform:perspective(700px) rotateX(55deg) rotateY(-20deg) translate3d(var(--px),var(--py),0)}',
    'html.calm .welcome{display:none!important}'
  ].join('\n');
  doc.head.appendChild(stWelcome);

  var oldLs = $('.landscape');
  if (oldLs) oldLs.remove();
  var archBg = el(
    'div',
    'arch-3d-bg',
    '<div class="arch-3d-grid"></div>' +
    '<div class="arch-3d-orb arch-3d-orb--1"></div>' +
    '<div class="arch-3d-orb arch-3d-orb--2"></div>' +
    '<div class="arch-3d-ring"></div>'
  );
  archBg.setAttribute('aria-hidden', 'true');
  doc.body.insertBefore(archBg, doc.body.firstChild);

  var isNightMode = false;
  if (footerLinks) {
    var lsLink = el('a', 'footer-pill-link', ICONS.sun + '<span>Фон: світлий</span>');
    lsLink.onclick = function () {
      isNightMode = !isNightMode;
      archBg.classList.toggle('is-night', isNightMode);
      $('span', lsLink).textContent = isNightMode ? 'Фон: темний' : 'Фон: світлий';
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
    var w = el(
      'div',
      'welcome',
      '<div class="welcome__card">' + MASCOT +
      '<div class="welcome__brand" aria-label="VOLOMAP">' + letters + '</div>' +
      '<h2 class="welcome__hi">' + g + '! Ми раді тебе бачити</h2>' +
      '<p class="welcome__sub">Волонтерська платформа допомоги постраждалим від війни</p>' +
      '<div class="welcome__story">' +
        '<span>' + ICONS.search + ' Знайди ініціативу</span>' +
        '<span>' + ICONS.edit + ' Подай заявку</span>' +
        '<span>' + ICONS.gift + ' Отримуй бонуси</span>' +
      '</div>' +
      '<div class="welcome__bar"><i></i></div>' +
      '<button type="button" class="welcome__skip">Почати →</button></div>'
    );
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
        if (lg) {
          lg.classList.add('logo-pop');
          setTimeout(function () { lg.classList.remove('logo-pop'); }, 1000);
        }
        confetti(22);
      }, 650);
    }
    $('.welcome__skip', w).onclick = close;
    w.addEventListener('click', function (e) { if (e.target === w) close(); });
    doc.addEventListener('keydown', function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Enter') {
        close();
        doc.removeEventListener('keydown', onKey);
      }
    });
    setTimeout(close, 4000);
  }

  var seenWelcome = false;
  try {
    seenWelcome = sessionStorage.getItem('welcome') === '1';
    sessionStorage.setItem('welcome', '1');
  } catch (e) {}
  if (!seenWelcome) showWelcome();

  if (footerLinks) {
    var wLink = el('a', 'footer-pill-link', ICONS.welcome + '<span>Привітання</span>');
    wLink.onclick = showWelcome;
    footerLinks.appendChild(wLink);
  }

  /* ========================================================================
     РОЗДІЛ 16. ДЕТАЛІ ІНІЦІАТИВИ: ДЕДЛАЙН, КАЛЕНДАР (.ICS) ТА ЛАЙТБОКС
     ======================================================================== */
  var stDetail = el('style');
  stDetail.textContent = [
    '.deadline-chip{display:inline-flex;align-items:center;gap:7px;margin:0 0 12px;padding:6px 14px;border-radius:999px;background:rgba(234,86,64,.10);color:var(--primary);font-size:12px;font-weight:800}',
    '.deadline-chip[hidden]{display:none}',
    '.deadline-chip.warn{background:rgba(234,86,64,.18);color:#b91c1c}',
    '.deadline-chip.done{background:var(--gray-light);color:var(--gray-muted)}',
    '#d-image{cursor:zoom-in;border-radius:22px!important;box-shadow:0 16px 36px rgba(18,29,44,.10)!important;transition:transform .45s cubic-bezier(.22,1,.36,1),box-shadow .45s ease!important}',
    '#d-image:hover{transform:scale(1.015);box-shadow:0 22px 44px rgba(18,29,44,.16)!important}',
    '.lightbox{position:fixed;inset:0;z-index:8000;display:grid;place-items:center;padding:20px;background:rgba(10,18,32,.84);cursor:zoom-out;animation:screenIn .25s ease-out}',
    '.lightbox img{max-width:92vw;max-height:88vh;border-radius:16px;box-shadow:var(--shadow-lg);animation:fxZoom .3s cubic-bezier(.22,1,.36,1)}',
    '.apply-bar{position:fixed;left:50%;bottom:20px;z-index:3600;display:flex;align-items:center;gap:14px;padding:10px 12px 10px 20px;border-radius:16px;background:rgba(255,255,255,.94);backdrop-filter:blur(14px);border:1px solid rgba(18,29,44,.08);box-shadow:0 16px 38px rgba(18,29,44,.14);transform:translate3d(-50%,140px,0);transition:transform .4s cubic-bezier(.22,1,.36,1)}',
    '.apply-bar.show{transform:translate3d(-50%,0,0)}',
    '.apply-bar b{max-width:38vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}',
    'html.calm .apply-bar{transition:none}'
  ].join('\n');
  doc.head.appendChild(stDetail);

  var dDate = doc.getElementById('d-side-date');
  var dTitle = doc.getElementById('d-title');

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
      var now = new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var days = Math.round((d - today) / 864e5);
      dChip.className = 'deadline-chip';
      if (days < 0) {
        dChip.classList.add('done');
        dChip.innerHTML = ICONS.clock + '<span>Дедлайн минув</span>';
      } else if (days === 0) {
        dChip.classList.add('warn');
        dChip.innerHTML = ICONS.flame + '<span>Останній день — встигни сьогодні!</span>';
      } else if (days <= 3) {
        dChip.classList.add('warn');
        dChip.innerHTML = ICONS.clock + '<span>Залишилось ' + days + ' дн.</span>';
      } else {
        dChip.innerHTML = ICONS.calendar + '<span>Залишилось ' + days + ' дн.</span>';
      }
      dChip.hidden = false;
    };
    new MutationObserver(updDeadline).observe(dDate, { childList: true, characterData: true, subtree: true });
    updDeadline();
  }

  if (actRow) {
    var calBtn = el('button', 'btn-outline', ICONS.calendar + ' <span>У календар</span>');
    calBtn.type = 'button';
    calBtn.onclick = function () {
      var d = parseUaDate((dDate && dDate.textContent) || ($('#d-date') || {}).textContent);
      if (!d) {
        flash('<span class="av av--navy">' + ICONS.calendar + '</span><span><b>Дату не вказано</b><small>Немає що додавати в календар</small></span>', 3000);
        return;
      }
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var ymd = function (x) { return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()); };
      var esc = function (t) { return String(t || '').replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n'); };
      var next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
      var now = new Date();
      var stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds()) + 'Z';
      var title = ($('#d-title') || {}).textContent || 'Волонтерська ініціатива';
      var place = ($('#d-side-address') || {}).textContent || '';
      var ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VOLOMAP//UK', 'BEGIN:VEVENT',
        'UID:' + now.getTime() + '@volomap', 'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + ymd(d), 'DTEND;VALUE=DATE:' + ymd(next),
        'SUMMARY:' + esc(title.trim()), 'LOCATION:' + esc(place.trim()),
        'DESCRIPTION:' + esc('Волонтерська ініціатива на VOLOMAP'),
        'END:VEVENT', 'END:VCALENDAR'
      ].join('\r\n');
      var a = el('a');
      a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      a.download = 'volomap-initiative.ics';
      doc.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      flash('<span class="av av--green">' + ICONS.check + '</span><span><b>Файл календаря збережено</b><small>Відкрий його, щоб додати подію</small></span>', 3500);
    };
    actRow.appendChild(calBtn);
  }

  var dImg = doc.getElementById('d-image');
  if (dImg) {
    dImg.addEventListener('click', function () {
      if (!dImg.src) return;
      var lb = el('div', 'lightbox', '<img alt="">');
      $('img', lb).src = dImg.src;
      var off = function () { lb.remove(); doc.removeEventListener('keydown', onEsc); };
      var onEsc = function (e) { if (e.key === 'Escape') off(); };
      lb.onclick = off;
      doc.addEventListener('keydown', onEsc);
      doc.body.appendChild(lb);
    });
  }

  var applyBtn = doc.getElementById('btn-apply-detail');
  var detailScreen = doc.getElementById('screen-detail');
  if (applyBtn && dTitle && 'IntersectionObserver' in window) {
    var bar2 = el('div', 'apply-bar', '<b></b><button type="button" class="btn-coral">Подати заявку →</button>');
    $('button', bar2).onclick = function () { if (typeof goToApplyCurrent === 'function') goToApplyCurrent(); };
    doc.body.appendChild(bar2);
    var btnVisible = true;
    var updBar = function () {
      var isDetailActive = detailScreen && detailScreen.classList.contains('active');
      var on = isDetailActive && !btnVisible;
      if (on) $('b', bar2).textContent = dTitle.textContent.trim();
      bar2.classList.toggle('show', on);
    };
    new IntersectionObserver(function (es) { btnVisible = es[0].isIntersecting; updBar(); }).observe(applyBtn);
    if (detailScreen) {
      new MutationObserver(updBar).observe(detailScreen, { attributes: true, attributeFilter: ['class'] });
    }
    addEventListener('scroll', updBar, { passive: true });
  }

  /* ========================================================================
     РОЗДІЛ 17. ОНОВЛЕННЯ СТОРІНКИ «ПРО НАС»:
     1) БЛОК «НАША МІСІЯ ТА ЦІННОСТІ» (3D-ЗНАЧКИ ЗАМІСТЬ СМАЙЛІВ)
     2) КАРТКИ КОМАНДИ ПІД ВИРІЗАНІ PNG БЕЗ ФОНУ
     ======================================================================== */
  var aboutScreen = doc.getElementById('screen-about');
  if (aboutScreen) {
    $$('p', aboutScreen).forEach(function (p) {
      if (p.textContent.indexOf('volomapp@gmail.com') > -1 && !p.classList.contains('about-email-pill')) {
        p.classList.add('about-email-pill');
      }
    });

    /* --- 1) Модернізація «Наша місія та цінності» (заміна смайлів 🔍 🤝 🌅) --- */
    var MISSION_3D_ICONS = [
      {
        num: '01',
        cls: 'ico-3d--navy',
        svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="mGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4d6896"/><stop offset="100%" stop-color="#1b2a47"/></linearGradient></defs><circle cx="21" cy="21" r="11" fill="url(#mGlass)"/><circle cx="21" cy="21" r="6.5" fill="#ffffff"/><path d="M29.5 29.5L39 39" stroke="#ea5640" stroke-width="4.5" stroke-linecap="round"/><circle cx="18.5" cy="18.5" r="2" fill="rgba(27,42,71,.25)"/></svg>'
      },
      {
        num: '02',
        cls: 'ico-3d--coral',
        svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="mCoop" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8a75"/><stop offset="100%" stop-color="#ea5640"/></linearGradient></defs><circle cx="17" cy="17" r="5.5" fill="url(#mCoop)"/><circle cx="31" cy="17" r="5.5" fill="#1b2a47"/><path d="M8 35c0-5.2 4-8.5 9-8.5 3.2 0 5.8 1.3 7 3.4 1.2-2.1 3.8-3.4 7-3.4 5 0 9 3.3 9 8.5v2H8v-2z" fill="url(#mCoop)"/><path d="M24 29.9c1.2-2.1 3.8-3.4 7-3.4 5 0 9 3.3 9 8.5v2H24v-7.1z" fill="#1b2a47"/></svg>'
      },
      {
        num: '03',
        cls: 'ico-3d--navy',
        svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="mImp" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8a75"/><stop offset="100%" stop-color="#ea5640"/></linearGradient></defs><circle cx="24" cy="23" r="10" fill="url(#mImp)"/><path d="M24 7v4M24 35v4M8 23h4M36 23h4M12.7 11.7l2.8 2.8M32.5 31.5l2.8 2.8M35.3 11.7l-2.8 2.8M15.5 31.5l-2.8 2.8" stroke="#1b2a47" stroke-width="3" stroke-linecap="round"/><path d="M11 36c4-3 9-4 13-4s9 1 13 4" fill="none" stroke="#1b2a47" stroke-width="3" stroke-linecap="round"/></svg>'
      }
    ];

    $$('.values-cards-row .value-box', aboutScreen).forEach(function (vBox, idx) {
      var cfg = MISSION_3D_ICONS[idx % MISSION_3D_ICONS.length];
      if (!cfg) return;

      // Додаємо номер принципу у верхній кут
      if (!$('.val-num-badge', vBox)) {
        vBox.appendChild(el('span', 'val-num-badge', cfg.num));
      }

      // Знаходимо елемент зі смайлом (перший дочірній блок або span) та замінюємо на 3D-капсулу
      var iconTarget = vBox.firstElementChild;
      if (iconTarget && !iconTarget.classList.contains('ico-3d-pill')) {
        iconTarget.className = 'ico-3d-pill ' + cfg.cls;
        iconTarget.innerHTML = cfg.svg;
      }
    });

    // Темно-синя картка зі статистикою («6 місяців роботи / 1 000+ учасників»)
    var statsDarkCard = $('.values-cards-row > div:last-child', aboutScreen);
    if (statsDarkCard && !$('.val-live-pill', statsDarkCard)) {
      var liveHeader = el('div', 'val-live-pill', '<i class="val-live-dot"></i><span>Активна спільнота Вінниці</span>');
      statsDarkCard.insertBefore(liveHeader, statsDarkCard.firstChild);
    }

    if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var b = e.target;
          var raw = b.__raw || (b.__raw = b.textContent);
          var to = parseInt(raw.replace(/\D/g, ''), 10);
          var t0 = null;
          var tail = raw.replace(/[\d\s\u00A0]/g, '');
          (function step(ts) {
            t0 = t0 || ts;
            var p = Math.min((ts - t0) / 1200, 1);
            b.textContent = p < 1 ? fmt(to * (1 - Math.pow(1 - p, 3))) + tail : raw;
            if (p < 1) requestAnimationFrame(step);
          })(performance.now());
        });
      }, { threshold: 0.6 });
      $$('#screen-about .values-cards-row > div:last-child b').forEach(function (b) { cio.observe(b); });
    }

    /* --- 2) Картки команди у стилі референсу під прозорі PNG --- */
    var DOODLES = [
      '<svg viewBox="0 0 260 250" fill="none"><path d="M18 102c12-10 34-6 42 6s-4 28-18 32-34-4-36-18 0-10 12-20z" fill="rgba(255,255,255,0.22)"/><path d="M58 40c-8 14-6 36 6 44s30-2 36-16-6-32-20-36-14-6-22 8z" fill="rgba(255,255,255,0.18)"/><path d="M94 30c6 12 4 28-4 38" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 260 250" fill="none"><ellipse cx="206" cy="58" rx="34" ry="14" transform="rotate(38 206 58)" stroke="rgba(255,255,255,0.88)" stroke-width="3.5"/><ellipse cx="213" cy="66" rx="28" ry="10" transform="rotate(38 213 66)" stroke="rgba(255,255,255,0.45)" stroke-width="2.5"/></svg>',
      '<svg viewBox="0 0 260 250" fill="none"><path d="M198 72c4-22 16-40 28-42 6 18 0 38-14 48-6 4-15 2-14-6z" fill="#ffffff"/><path d="M182 64c-6-16-4-34 4-42 10 12 12 30 6 42-3 5-8 5-10 0z" fill="rgba(255,255,255,0.45)"/><path d="M216 82c12-10 26-12 34-6-4 12-16 20-28 20-5 0-9-9-6-14z" fill="rgba(255,255,255,0.35)"/></svg>',
      '<svg viewBox="0 0 260 250" fill="none"><path d="M42 36C42 52 54 64 70 64C54 64 42 76 42 92C42 76 30 64 14 64C30 64 42 52 42 36Z" fill="#ffffff"/><circle cx="216" cy="44" r="16" stroke="rgba(255,255,255,0.55)" stroke-width="3.5"/></svg>'
    ];

    var SOC_SVGS = [
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.3 1 .4 2.2.1 1.2.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .3-2.2.4-1.2.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.3-1-.4-2.2-.1-1.2-.1-1.6-.1-4.8s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.3 2.2-.4 1.2-.1 1.6-.1 4.8-.1zm0 5.8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 6.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2zm5.2-6.8a.9.9 0 1 1-1.8 0 .9.9 0 0 1 1.8 0z"/></svg>',
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.5 4.3L2.8 11.5c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 11.1-7c.5-.3 1-.1.6.2l-9 8.1-.3 4.9c.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.2-1.6z"/></svg>',
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>'
    ];

    var teamCards = $$('.team-member-card', aboutScreen);
    var teamInfos = [];

    teamCards.forEach(function (card, idx) {
      if (card.dataset.editorialReady === '1') return;
      card.dataset.editorialReady = '1';

      var isCoral = (idx === 0 || idx === 3);
      card.classList.add(isCoral ? 'tm-theme--coral' : 'tm-theme--navy');

      var img = $('img', card);
      var nameEl = $('b, h3, h4, .member-name', card);
      var nameTxt = nameEl ? nameEl.textContent.trim() : '';
      var roleTxt = '';
      $$('span, p, small, div', card).forEach(function (node) {
        if (!roleTxt && node !== nameEl && !node.contains(img) && !node.contains(nameEl)) {
          var t = node.textContent.trim();
          if (t && t !== nameTxt && !/^\d+$/.test(t)) roleTxt = t;
        }
      });

      teamInfos.push({ name: nameTxt, role: roleTxt, card: card });
      card.innerHTML = '';

      var colorPlate = el(
        'div',
        'tm-color-plate',
        '<div class="tm-doodle-layer">' + DOODLES[idx % DOODLES.length] + '</div>'
      );
      card.appendChild(colorPlate);

      var photoStage = el('div', 'tm-photo-stage');
      if (img) photoStage.appendChild(img);
      card.appendChild(photoStage);

      var socHtml = SOC_SVGS.map(function (svg) {
        return '<a href="#contact" class="tm-soc-btn" aria-label="Звʼязатися" onclick="if(typeof navigateTo===\'function\'){navigateTo(\'screen-contact\');return false;}">' + svg + '</a>';
      }).join('');

      var footerBox = el(
        'div',
        'tm-editorial-footer',
        '<div class="tm-editorial-info">' +
          '<b class="tm-name">' + nameTxt + '</b>' +
          '<span class="tm-role">' + roleTxt + '</span>' +
        '</div>' +
        '<div class="tm-social-row">' + socHtml + '</div>'
      );
      card.appendChild(footerBox);
    });

    if (teamCards.length && teamCards[0].parentNode) {
      var gridContainer = teamCards[0].parentNode;
      var prevHeading = gridContainer.previousElementSibling;
      if (prevHeading && !prevHeading.classList.contains('about-team-head-bar')) {
        var headBar = el('div', 'about-team-head-bar');
        prevHeading.parentNode.insertBefore(headBar, prevHeading);
        headBar.appendChild(prevHeading);

        var navArrows = el(
          'div',
          'about-team-nav',
          '<button type="button" class="team-arrow-btn" data-dir="-1" aria-label="Попередній учасник"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>' +
          '<button type="button" class="team-arrow-btn" data-dir="1" aria-label="Наступний учасник"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>'
        );
        headBar.appendChild(navArrows);

        var spotBar = el('div', 'team-spotlight-bar');
        gridContainer.parentNode.insertBefore(spotBar, gridContainer.nextSibling);

        var activeMemberIdx = 0;
        function setTeamSpotlight(index) {
          activeMemberIdx = (index + teamInfos.length) % teamInfos.length;
          teamInfos.forEach(function (item, idx) {
            item.card.classList.toggle('is-spotlit', idx === activeMemberIdx);
          });
          var cur = teamInfos[activeMemberIdx];
          if (cur) {
            spotBar.innerHTML = '<span>У фокусі команди: <b>' + cur.name + '</b> — ' + (cur.role || 'Команда VoloMap') + '</span>' +
              '<small style="color:var(--gray-muted);font-weight:700">' + (activeMemberIdx + 1) + ' / ' + teamInfos.length + '</small>';
          }
        }
        setTeamSpotlight(0);

        $$('.team-arrow-btn', navArrows).forEach(function (btn) {
          btn.onclick = function () {
            setTeamSpotlight(activeMemberIdx + parseInt(btn.dataset.dir, 10));
          };
        });
        teamInfos.forEach(function (item, idx) {
          item.card.addEventListener('click', function () { setTeamSpotlight(idx); });
        });
      }
    }
  }

  /* ========================================================================
     РОЗДІЛ 18. НАВІГАЦІЯ, 3D-ІКОНКИ КАТЕГОРІЙ, РІВНІВ ТА КАЛЕНДАРЯ
     ======================================================================== */
  function decorateInitiativeCards() {
    $$('.card-v').forEach(function (card) {
      if (card.dataset.bonusBadged === '1') return;
      card.dataset.bonusBadged = '1';
      var pts = 20 + ((card.textContent.length % 4) * 10);
      var pill = el('span', 'card-bonus-pill', '<span>+' + pts + '</span> бонусів');
      card.appendChild(pill);
    });
  }
  decorateInitiativeCards();
  var cardObs = new MutationObserver(decorateInitiativeCards);
  DYNAMIC_IDS.forEach(function (id) {
    var c = doc.getElementById(id);
    if (c) cardObs.observe(c, { childList: true });
  });

  var footerEl = $('footer');
  if (footerEl && !$('.footer-luxury-wave', footerEl)) {
    var waveWrap = el(
      'div',
      'footer-luxury-wave',
      '<svg viewBox="0 0 1440 90" preserveAspectRatio="none">' +
      '<path d="M0,42 C320,96 680,-12 1080,46 C1260,72 1380,58 1440,42 L1440,90 L0,90 Z" fill="rgba(234,86,64,0.14)"/>' +
      '<path d="M0,56 C380,8 760,92 1140,34 C1290,12 1385,28 1440,48 L1440,90 L0,90 Z" fill="rgba(27,42,71,0.18)"/>' +
      '<path d="M0,48 C360,94 740,4 1120,52 C1280,72 1380,62 1440,46 L1440,90 L0,90 Z" fill="#16233b"/>' +
      '</svg>'
    );
    waveWrap.setAttribute('aria-hidden', 'true');
    footerEl.insertBefore(waveWrap, footerEl.firstChild);
  }

  var mainNav = doc.getElementById('main-nav');
  if (mainNav) {
    var NAV_3D_ICONS = {
      'nav-btn-home': ICONS.home,
      'nav-btn-map': ICONS.pin,
      'nav-btn-bonuses': ICONS.gift,
      'nav-btn-cabinet': ICONS.user,
      'nav-btn-sponsors': ICONS.star,
      'nav-btn-about': ICONS.heart
    };
    var magicPill = el('span', 'nav-magic-pill');
    mainNav.insertBefore(magicPill, mainNav.firstChild);

    var navLinks = $$('a', mainNav);
    navLinks.forEach(function (a) {
      var svgCode = NAV_3D_ICONS[a.id];
      if (!$('.nav-3d-ico', a) && svgCode) {
        var ico = el('span', 'nav-3d-ico', svgCode);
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

  /* 3D-значки для "Напрямки допомоги" */
  var CAT_3D_ICONS = [
    {
      cls: 'ico-3d--coral',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="cBox" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8a75"/><stop offset="100%" stop-color="#ea5640"/></linearGradient></defs><path d="M8 18l16-8 16 8v16l-16 8-16-8V18z" fill="url(#cBox)"/><path d="M8 18l16 8 16-8M24 26v16" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>'
    },
    {
      cls: 'ico-3d--navy',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="nHrt" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b5380"/><stop offset="100%" stop-color="#1b2a47"/></linearGradient></defs><path d="M24 40S9 30 9 18.5C9 13.2 13.2 9 18.5 9c3 0 4.8 1.5 5.5 3.3.7-1.8 2.5-3.3 5.5-3.3 5.3 0 9.5 4.2 9.5 9.5C39 30 24 40 24 40z" fill="url(#nHrt)"/><ellipse cx="16.5" cy="15.5" rx="3" ry="1.8" transform="rotate(-25 16.5 15.5)" fill="rgba(255,255,255,.5)"/></svg>'
    },
    {
      cls: 'ico-3d--coral',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="cUsr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8a75"/><stop offset="100%" stop-color="#ea5640"/></linearGradient></defs><circle cx="18" cy="16" r="5" fill="url(#cUsr)"/><circle cx="30" cy="16" r="5" fill="#1b2a47"/><path d="M9 35c0-5.5 4-9 9-9s9 3.5 9 9v2H9v-2z" fill="url(#cUsr)"/><path d="M25 35c0-4.5 3-7.5 6.5-7.5 4 0 7.5 3 7.5 7.5v2H25v-2z" fill="#1b2a47"/></svg>'
    },
    {
      cls: 'ico-3d--navy',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="nMed" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b5380"/><stop offset="100%" stop-color="#1b2a47"/></linearGradient></defs><rect x="9" y="11" width="30" height="26" rx="7" fill="url(#nMed)"/><rect x="21.5" y="17" width="5" height="14" rx="2" fill="#ea5640"/><rect x="17" y="21.5" width="14" height="5" rx="2" fill="#ea5640"/></svg>'
    },
    {
      cls: 'ico-3d--coral',
      svg: '<svg viewBox="0 0 48 48"><defs><linearGradient id="cEdu" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8a75"/><stop offset="100%" stop-color="#ea5640"/></linearGradient></defs><path d="M24 10L7 18l17 7.5L41 18 24 10z" fill="url(#cEdu)"/><path d="M13 22v8.5c0 2.8 4.9 5.5 11 5.5s11-2.7 11-5.5V22l-11 4.8L13 22z" fill="#1b2a47"/></svg>'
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

  var BONUS_STEP_3D = [
    {
      cls: 'ico-3d--coral',
      svg: '<svg viewBox="0 0 48 48"><rect x="11" y="8" width="22" height="30" rx="5" fill="#ea5640"/><path d="M16 16h12M16 22h12M16 28h7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="33" cy="33" r="7.5" fill="#1b2a47" stroke="#fff" stroke-width="2"/><path d="M30 33l2 2 4-4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'
    },
    {
      cls: 'ico-3d--navy',
      svg: '<svg viewBox="0 0 48 48"><path d="M24 7l4.8 9.8 10.8 1.6-7.8 7.6 1.8 10.7L24 31.6l-9.6 5.1 1.8-10.7-7.8-7.6 10.8-1.6L24 7z" fill="#1b2a47"/><circle cx="24" cy="23" r="4.5" fill="#ea5640"/></svg>'
    },
    {
      cls: 'ico-3d--coral',
      svg: '<svg viewBox="0 0 48 48"><rect x="10" y="11" width="28" height="19" rx="4" fill="#ea5640"/><rect x="14" y="15" width="20" height="11" rx="2" fill="#fff"/><path d="M7 33h34l-2.5 3.5h-29L7 33z" fill="#1b2a47"/></svg>'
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

  $$('.invite-card, .bonus-invite-box, [class*="invite"]').forEach(function (box) {
    var firstEl = box.firstElementChild;
    if (firstEl && /Запроси друга/.test(box.textContent) && !$('.ico-3d-pill', box)) {
      firstEl.className = 'ico-3d-pill ico-3d--navy';
      firstEl.innerHTML = '<svg viewBox="0 0 48 48"><circle cx="19" cy="17" r="5.5" fill="#1b2a47"/><circle cx="31" cy="19" r="4.5" fill="#ea5640"/><path d="M9 36c0-5 4.5-8.5 10-8.5s10 3.5 10 8.5v2H9v-2z" fill="#1b2a47"/><path d="M27 36c0-3.8 3-6.5 7-6.5 3.5 0 6 2.5 6 6.5v2H27v-2z" fill="#ea5640"/></svg>';
    }
  });

  var LEVEL_3D_SVGS = [
    {
      cls: 'lvl-3d--navy',
      svg: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="56" rx="15" ry="3.5" fill="rgba(27,42,71,.15)"/><path d="M21 38h22l-2.5 14a3 3 0 0 1-3 2.5h-11a3 3 0 0 1-3-2.5L21 38z" fill="#1b2a47"/><rect x="19" y="34" width="26" height="5" rx="2.5" fill="#3b5380"/><path d="M32 34V19" stroke="#ea5640" stroke-width="3.5" stroke-linecap="round"/><path d="M32 25c-9-7-16-2.5-14 3.5 2 5.5 10 3.5 14-3.5z" fill="#ea5640"/><path d="M32 21c9-8 17-3.5 15 3.5-2 5.5-11 3.5-15-3.5z" fill="#ff8a75"/></svg>'
    },
    {
      cls: 'lvl-3d--coral',
      svg: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="56" rx="15" ry="3.5" fill="rgba(234,86,64,.2)"/><path d="M33 9c2 9.5-7.5 13.5-7.5 22 0 3.8 2.8 6.5 5.5 6.5-1.8-4.5 1.8-10.5 6.5-13 2.8 5.5 9.5 9.5 9.5 18 0 8.5-6.5 14-15 14S17 51 17 41.5C17 29 27.5 20.5 33 9z" fill="#ea5640"/><path d="M32 29c-3.5 4.5-5.5 8.5-5.5 13 0 4.5 2.8 8.5 6.5 8.5s6.5-4 6.5-8.5c0-4.5-3.5-8.5-7.5-13z" fill="#fff" opacity=".88"/></svg>'
    },
    {
      cls: 'lvl-3d--navy',
      svg: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="57" rx="14" ry="3.5" fill="rgba(27,42,71,.16)"/><path d="M32 9l19 6.5v15c0 12.5-8 21.5-19 25-11-3.5-19-12.5-19-25v-15L32 9z" fill="#1b2a47"/><path d="M32 21l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L32 21z" fill="#ea5640"/></svg>'
    },
    {
      cls: 'lvl-3d--coral',
      svg: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="55" rx="16" ry="3.5" fill="rgba(234,86,64,.18)"/><path d="M13 43L9 21l13 9 10-15 10 15 13-9-4 22H13z" fill="#ea5640"/><rect x="13" y="43" width="38" height="6.5" rx="3.2" fill="#1b2a47"/><circle cx="32" cy="34" r="3.2" fill="#fff"/></svg>'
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

  $$('.marquee-wave, .ticker-wave, [class*="marquee"]').forEach(function (mq) {
    if (/Волонтерь|Допомагай/.test(mq.textContent)) {
      mq.classList.add('ribbon-marquee');
      mq.innerHTML = mq.innerHTML.replace(/[💗💖❤️•]/g, '<span class="ribbon-star-sep">' + PARTICLE_SVGS[0] + '</span>');
    }
  });

  /* ========================================================================
     РОЗДІЛ 19. 3D-РАКЕТА В БАНЕРІ (ПОЛІТ ПО ПЕТЛІ 360°) ТА КАЛЕНДАР
     ======================================================================== */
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
        target.style.transform = 'rotateX(' + (-y * maxAngle * 2).toFixed(2) + 'deg) rotateY(' + (x * maxAngle * 2).toFixed(2) + 'deg) scale(1.05)';
      });
    });
    box.addEventListener('mouseleave', function () {
      if (raf) cancelAnimationFrame(raf);
      target.style.transform = '';
    });
  }

  attach3DTilt('calendar-3d-box', '.float-3d-asset, .cal-photo-3d', 14);
  attach3DTilt('rocket-3d-stage', '.cta-rocket-img', 16);

  var rocketStage = doc.getElementById('rocket-3d-stage');
  if (rocketStage) {
    var rHint = $('.rocket-hint', rocketStage);
    if (rHint) {
      rHint.innerHTML = ICONS.rocket + '<span>Клікни для польоту по петлі</span>';
    }

    if (!$('.rocket-orbit-ring', rocketStage)) {
      rocketStage.insertBefore(el('div', 'rocket-orbit-ring'), rocketStage.firstChild);
      [
        'top:-10px;left:14px;animation-delay:0s',
        'top:16px;right:-14px;animation-delay:.5s',
        'bottom:22px;left:-12px;animation-delay:1s'
      ].forEach(function (stCss) {
        var sp = el('span', 'rocket-star-p', ICONS.sparkle);
        sp.style.cssText = stCss;
        rocketStage.appendChild(sp);
      });
    }

    rocketStage.addEventListener('click', function (e) {
      if (rocketStage.classList.contains('is-launching')) return;
      rocketStage.classList.add('is-launching');
      queueRocket();
      var rect = rocketStage.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.72;
      var cy = rect.top + rect.height * 0.75;

      // Спалах іскор при старті
      for (var i = 0; i < 20; i++) {
        var ang = Math.PI * 0.05 + Math.random() * Math.PI * 0.5;
        var dist = rnd(65, 160);
        spark(cx, cy, Math.cos(ang) * dist, Math.sin(ang) * dist, 950);
      }

      // Додаткові іскри в момент виконання кружка (петлі)
      setTimeout(function () {
        for (var j = 0; j < 14; j++) {
          var a2 = (Math.PI * 2 * j) / 14;
          spark(rect.left - 180, rect.top - 160, Math.cos(a2) * 85, Math.sin(a2) * 85, 850);
        }
      }, 950);

      launchLoopingRocket(e.clientX, e.clientY);
      setTimeout(function () { rocketStage.classList.remove('is-launching'); }, 2700);
    });
  }

  /* Інтерактивний вибір дати в календарі */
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
    var daysOrder = ['14', '17', '21', '28', 'all'];
    var dIdx = 0;
    calBox.addEventListener('click', function () {
      selectCalendarDay(daysOrder[dIdx % daysOrder.length]);
      dIdx++;
    });
  }

  /* ========================================================================
     РОЗДІЛ 20. ЖИВИЙ ПУЛЬС АКТИВНОСТІ ВОЛОНТЕРІВ (У КУТКУ ЕКРАНА)
     ======================================================================== */
  if (!reduce) {
    var PULSE_FEED = [
      { title: 'Олена долучилась до збору', sub: 'Вінниця · Пункт допомоги «Центр»' },
      { title: '+40 бонусів нараховано', sub: 'За допомогу у сортуванні продуктів' },
      { title: 'Нова ініціатива на мапі', sub: 'Еко-толока у Центральному парку' },
      { title: 'Максим отримав рівень «Активіст»', sub: 'Понад 25 годин волонтерства' },
      { title: 'Зібрано 18 наборів теплих речей', sub: 'Вінницький гуманітарний штаб' }
    ];

    var pulseBox = el(
      'div',
      'live-pulse-pill is-hidden',
      '<div class="live-pulse-ico">' + ICONS.pulse + '</div>' +
      '<div class="live-pulse-body"><b></b><span></span></div>' +
      '<button type="button" class="live-pulse-close" aria-label="Сховати">×</button>'
    );
    doc.body.appendChild(pulseBox);

    var pulseMuted = false;
    var pulseIdx = 0;
    $('.live-pulse-close', pulseBox).onclick = function () {
      pulseMuted = true;
      pulseBox.classList.add('is-hidden');
    };

    function cycleLivePulse() {
      if (pulseMuted || calm || doc.hidden) return;
      var item = PULSE_FEED[pulseIdx % PULSE_FEED.length];
      pulseIdx++;
      $('b', pulseBox).textContent = item.title;
      $('span', pulseBox).textContent = item.sub;
      pulseBox.classList.remove('is-hidden');
      setTimeout(function () {
        pulseBox.classList.add('is-hidden');
      }, 4800);
    }

    setTimeout(function () {
      cycleLivePulse();
      setInterval(cycleLivePulse, 16000);
    }, 7500);
  }

  /* ========================================================================
     РОЗДІЛ 21. ЗАМІНА БУДЬ-ЯКИХ ЗАЛИШКОВИХ ЕМОДЗІ У КНОПКАХ ТА ТЕКСТАХ
     ======================================================================== */
  function scrubRemainingEmojis(root) {
    var scope = root || doc.body;
    if (!scope) return;
    var emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;
    var walker = doc.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      if (node.parentElement && /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(node.parentElement.tagName)) continue;
      if (emojiRegex.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(emojiRegex, '').replace(/\s{2,}/g, ' ').trim();
      }
    }
  }

  scrubRemainingEmojis(doc.body);
  var cleanObs = new MutationObserver(function (mutations) {
    mutations.forEach(function (m) {
      m.addedNodes.forEach(function (nd) {
        if (nd.nodeType === 1) scrubRemainingEmojis(nd);
      });
    });
  });
  cleanObs.observe(doc.body, { childList: true, subtree: true });

})();
