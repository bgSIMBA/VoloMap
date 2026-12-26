// ==========================================================================
// VOLOMAP — script.js
// Дані (ініціативи, заявки, профіль, бонуси) приходять з Firestore
// через firebase-app.js. Тут — лише відображення та взаємодія.
// ==========================================================================

// ---------- Допоміжне ----------
const now = new Date();
const currentYear = now.getFullYear();
const currentMonth = now.getMonth();
const currentDay = now.getDate();

const monthNamesUa = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
const DEFAULT_IMG = "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=500";
const STATUS_UA = { pending: 'Очікує', confirmed: 'Підтверджено', completed: 'Завершено', rejected: 'Відхилено' };
const DIFF_DOTS = { 'Легко': '●○○', 'Середньо': '●●○', 'Складно': '●●●' };
const LEVEL_NAMES = ['🌱 Новачок', '🔥 Активіст', '⭐ Герой'];

// Екранування тексту з бази (захист від XSS)
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function pad(n) { return n < 10 ? '0' + n : String(n); }
function toIso(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function isoToUa(iso) {
  if (!iso || iso.indexOf('-') === -1) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.innerText = text;
}
function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem('currentUser')); } catch (e) { return null; }
}
function isApprovedOrganizer(u) {
  return !!u && u.role === 'organizer' && u.organizerStatus === 'approved';
}

// ---------- Стан ----------
let allInitiatives = [];   // усі активні (для пошуку за id)
let initiatives = [];      // активні й не прострочені (для показу)
let userApplications = []; // мої заявки (з Firestore)
let savedFavIds = JSON.parse(localStorage.getItem('volo_favs')) || [];
let userBonusCount = 0;
let selectedInitId = null;
let currentAppFilter = 'all';

let selectedCity = 'Усі міста';
let selectedCategory = 'Усі напрями';
let selectedDiff = 'Будь-яка';
let selectedDateMode = 'all';
let selectedExactDate = null;

let calViewYear = currentYear;
let calViewMonth = currentMonth;

let leafletMap = null;
let markersLayer = null;
let heroMap = null;
let heroMarkersLayer = null;

let myOrgInitiatives = [];
let volunteerApplications = [];

// ==========================================
// ДАНІ З FIRESTORE
// ==========================================
function parseCoords(v) {
  if (v == null || v === '') return null;
  let lat, lng;
  if (Array.isArray(v)) { lat = v[0]; lng = v[1]; }
  else if (typeof v === 'string') {
    let t = v.replace(/[()\[\]]/g, ' ').trim();
    if (!t) return null;
    if (t.includes(';')) t = t.split(';').map(x => x.trim().replace(',', '.')).join(' ');
    else if (/^-?\d+,\d+\s+-?\d+,\d+$/.test(t)) t = t.replace(/,/g, '.');
    const m = t.match(/-?\d+(?:\.\d+)?/g);
    if (!m || m.length !== 2) return null;
    lat = m[0]; lng = m[1];
  } else if (typeof v === 'object') {
    lat = v.lat !== undefined ? v.lat : v.latitude;
    lng = v.lng !== undefined ? v.lng : (v.lon !== undefined ? v.lon : v.longitude);
  }
  lat = Number(lat); lng = Number(lng);
  if (!isFinite(lat) || !isFinite(lng)) return null;
  if (Math.abs(lat) > 90 && Math.abs(lng) <= 90) { const t = lat; lat = lng; lng = t; }
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return [lat, lng];
}
// Координати беремо прямо з поля форми, щоб значок на мапі з'являвся завжди
function applyCoordsFromForm(payload, prefix) {
  const inp = document.getElementById(prefix + 'coords');
  const raw = inp ? inp.value.trim() : '';
  if (!raw) { payload.coords = null; return payload; }
  const c = parseCoords(raw);
  if (!c) throw new Error('Координати мають бути у форматі: 49.2331, 28.4682');
  payload.coords = c;
  return payload;
}

function mapInitiative(x) {
  const ua = isoToUa(x.deadline);
  return {
    id: Number(x.docId),
    docId: x.docId,
    ownerId: x.ownerId || '',
    ownerName: x.ownerName || '',
    title: x.title || '',
    category: x.category || '',
    city: x.city || '',
    format: x.format || 'Офлайн',
    difficulty: x.difficulty || 'Легко',
    description: x.description || '',
    address: x.address || '',
    timeStart: x.timeStart || '',
    timeEnd: x.timeEnd || '',
    needed: Array.isArray(x.needed) ? x.needed : [],
    skills: x.skills || '',
    contactPhone: x.contactPhone || '',
    contactEmail: x.contactEmail || '',
    image: x.image || DEFAULT_IMG,
    coords: parseCoords(x.coords !== undefined ? x.coords : (x.coordinates !== undefined ? x.coordinates : (x.latlng !== undefined ? x.latlng : (x.location !== undefined ? x.location : (x.lat !== undefined ? { lat: x.lat, lng: x.lng !== undefined ? x.lng : x.lon } : null))))),
    deadline: x.deadline || '',
    date: ua ? `До ${ua}` : '',
    targetDate: ua
  };
}

function setInitiatives(rawList) {
  allInitiatives = rawList.map(mapInitiative);
  const today = toIso(new Date());
  initiatives = allInitiatives
    .filter(i => !i.deadline || i.deadline >= today)
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));

  renderHomeCards();
  renderMapCards();
  renderHeroMapMarkers();
  renderSavedFullGrid();
  renderCabinetApps();
  if (window.location.hash.startsWith('#initiative-')) handleHashRouting();
}

function setUserApplications(list) {
  userApplications = list.map(a => ({
    id: a.docId,
    title: a.initiativeTitle || '',
    city: a.city || '',
    deadline: a.initiativeDate || '',
    rawStatus: a.status || 'pending',
    hours: Number(a.hours) || 0,
    bonusAmount: Number(a.bonusAmount) || 0,
    initId: Number(a.initiativeId),
    rating: Number(a.rating) || 0,
    ratingComment: a.ratingComment || '',
    appliedAt: (a.appliedAt && a.appliedAt.seconds) ? a.appliedAt.seconds : Date.now() / 1000
  })).sort((a, b) => b.appliedAt - a.appliedAt);

  renderCabinetApps();
  renderHistory();
  updateMyRatingInfo();
  updateApplyButton();
}

function setOrgData(inits, apps) {
  volunteerApplications = apps.map(a => ({
    docId: a.docId,
    userId: a.userId || '',
    rating: Number(a.rating) || 0,
    ratingComment: a.ratingComment || '',
    initiativeId: Number(a.initiativeId),
    initTitle: a.initiativeTitle || '',
    volName: a.volunteerName || '',
    volPhone: a.volunteerPhone || '',
    status: a.status || 'pending',
    hours: Number(a.hours) || 0,
    bonusAwarded: a.bonusAwarded === true
  }));
  myOrgInitiatives = inits.map(x => ({
    docId: x.docId,
    id: Number(x.docId),
    title: x.title || '',
    category: x.category || '',
    deadline: x.deadline || '',
    status: x.status || 'active'
  }));
  renderOrgInitiatives();
  renderOrgApplications();
}

// ==========================================
// РІВНІ ТА БОНУСИ
// ==========================================
function getLevel(lifetime) {
  const l = Number(lifetime) || 0;
  if (l >= 400) return { index: 2, next: null, left: 0, percent: 100 };
  if (l >= 100) return { index: 1, next: 'Герой', left: 400 - l, percent: Math.round((l - 100) / 300 * 100) };
  return { index: 0, next: 'Активіст', left: 100 - l, percent: Math.round(l / 100 * 100) };
}

function updateBonusUI(user) {
  const bonus = user ? (Number(user.bonus) || 0) : 0;
  userBonusCount = bonus;

  document.querySelectorAll('#bonuses-live-val-public, #cab-bonus-val').forEach(el => { el.innerText = bonus; });

  const lvl = getLevel(user ? user.lifetimeEarned : 0);
  setText('lvl-title', `🏆 Ваш рівень: ${LEVEL_NAMES[lvl.index].replace(/^\S+\s/, '')}`);
  setText('lvl-left', lvl.next ? `До рівня «${lvl.next}»: ще ${lvl.left} бонусів` : 'Максимальний рівень 🎉');
  const bar = document.getElementById('lvl-bar');
  if (bar) bar.style.width = lvl.percent + '%';
  const pills = document.getElementById('lvl-pills');
  if (pills) {
    pills.innerHTML = LEVEL_NAMES.map((n, i) => {
      const reached = i <= lvl.index;
      return `<span class="level-pill ${reached ? 'active' : 'locked'}">${n}${reached ? ' ✓' : ' 🔒'}</span>`;
    }).join('');
  }

  const hours = user ? (Number(user.hours) || 0) : 0;
  setText('hours-total', hours);
  setText('st-hours', hours);
}

async function redeemDiscount(btn, cost, title, id) {
  if (btn.disabled) return;
  const user = getCurrentUser();
  if (!user) {
    alert('Увійдіть в акаунт, щоб обміняти бонуси.');
    navigateTo('screen-login');
    return;
  }
  if (!btn.dataset.defaultText) btn.dataset.defaultText = btn.innerText;
  const defaultText = btn.dataset.defaultText;

  if (isApprovedOrganizer(user)) {
    alert('Ви організатор і не можете обмінювати бонуси на знижки. Ця функція доступна лише волонтерам.');
    return;
  }

  const flash = (text, bg) => {
    btn.innerText = text;
    btn.style.background = bg;
    btn.style.color = 'white';
    setTimeout(() => { btn.innerText = defaultText; btn.style.background = ''; btn.style.color = ''; }, 2500);
  };

  // Обмін виконує сервер (Cloud Function). Поки її немає — кнопка неактивна.
  if (typeof window.firebaseRedeem !== 'function') {
    flash('Скоро буде доступно', 'var(--dark)');
    return;
  }
  if (userBonusCount < cost) {
    flash(`Недостатньо (${userBonusCount}/${cost})`, '#e65135');
    return;
  }
  btn.disabled = true;
  try {
    const res = await window.firebaseRedeem(id);
    flash('Обміняно ✓', 'var(--badge-green-text)');
    if (res && res.code) showPromoModal(title, res.code);
  } catch (err) {
    console.error(err);
    flash(err && err.userMessage ? err.userMessage : (err && err.code === 'permission-denied' ? 'Немає дозволу (перевірте правила)' : 'Помилка обміну'), '#e65135');
  } finally {
    btn.disabled = false;
  }
}


function showPromoModal(title, code) {
  const old = document.getElementById('promo-modal'); if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'promo-modal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
  const box = document.createElement('div');
  box.style.cssText = 'background:#fff;color:#222;border-radius:20px;max-width:420px;width:100%;padding:28px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.35);';
  const h = document.createElement('h3'); h.textContent = '🎉 Ваш промокод'; h.style.margin = '0 0 6px';
  const t = document.createElement('p'); t.textContent = title; t.style.cssText = 'margin:0 0 16px;color:#555;';
  const c = document.createElement('div'); c.textContent = code;
  c.style.cssText = 'font:700 22px monospace;letter-spacing:1px;background:#f4f1ec;border-radius:12px;padding:14px;word-break:break-all;user-select:all;';
  const hint = document.createElement('p'); hint.textContent = 'Код збережено у кабінеті → Промокоди.'; hint.style.cssText = 'font-size:13px;color:#777;margin:14px 0;';
  const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'btn-coral'; copy.textContent = '📋 Скопіювати код';
  copy.style.cssText = 'width:100%;justify-content:center;margin-bottom:10px;';
  copy.onclick = () => navigator.clipboard.writeText(code).then(() => copy.textContent = '✓ Скопійовано').catch(() => alert('Скопіюйте код вручну'));
  const go = document.createElement('button'); go.type = 'button'; go.className = 'btn-navy'; go.textContent = 'Перейти до кабінету';
  go.style.cssText = 'width:100%;justify-content:center;margin-bottom:10px;';
  go.onclick = () => { ov.remove(); navigateTo('screen-cabinet'); switchCabTab('promocodes'); };
  const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Закрити';
  close.style.cssText = 'background:none;border:0;color:#777;cursor:pointer;padding:6px;';
  close.onclick = () => ov.remove();
  box.append(h, t, c, hint, copy, go, close); ov.append(box);
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  document.body.append(ov);
}

function redeemFromBtn(btn) {
  redeemDiscount(btn, Number(btn.dataset.cost) || 0, btn.dataset.title || '', btn.dataset.id || '');
}

// ==========================================
// ЗНИЖКИ ТА СПОНСОРИ (керуються з адмін-панелі)
// ==========================================
let discounts = [];
let sponsors = [];

const TAG_COLORS = [
  { bg: '#fdf2f2', fg: '#ef4444' }, { bg: '#f0fdf4', fg: '#22c55e' },
  { bg: '#eff6ff', fg: '#3b82f6' }, { bg: '#fef3c7', fg: '#d97706' },
  { bg: '#f5f3ff', fg: '#7c3aed' }
];
function tagStyle(text) {
  let hash = 0;
  for (const ch of String(text || '')) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const c = TAG_COLORS[hash % TAG_COLORS.length];
  return `background: ${c.bg}; color: ${c.fg};`;
}

function setDiscounts(list) {
  discounts = list.map(x => ({
    id: x.docId,
    title: x.title || '',
    description: x.description || '',
    tag: x.tag || '',
    cost: Number(x.cost) || 0,
    active: x.active !== false, link: x.link || ''
  })).filter(d => d.active && d.cost > 0).sort((a, b) => a.cost - b.cost);
  renderDiscounts();
}

function renderDiscounts() {
  const pub = document.getElementById('discounts-public-grid');
  if (pub) {
    pub.innerHTML = discounts.length === 0
      ? '<p class="empty-state" style="grid-column: 1 / -1;">Знижок поки немає. Загляньте пізніше.</p>'
      : discounts.map(d => `
        <div class="discount-card">
          <div>
            ${d.tag ? `<span class="tag-badge" style="${tagStyle(d.tag)}">${esc(d.tag)}</span>` : ''}
            <h3 style="font-size: 20px; font-weight: 900; margin: 8px 0;">${esc(d.title)}</h3>
            <p style="font-size: 12px; color: var(--gray-muted);">${d.description ? esc(d.description) + ' ' : ''}Від ${d.cost} бонусів.</p>
          </div>
          <button class="btn-navy" style="margin-top: 24px; justify-content: center;" data-id="${esc(d.id)}" data-cost="${d.cost}" data-title="${esc(d.title)}" onclick="redeemFromBtn(this)">Обміняти (${d.cost} б.)</button>
        </div>`).join('') + `
        <div class="discount-card" style="background: transparent; border: none; padding-top: 40px;">
          <h3 style="font-size: 18px; font-weight: 900; margin-bottom: 6px;">Твоя допомога має значення</h3>
          <p style="font-size: 13px; color: var(--gray-muted); margin-bottom: 20px;">Разом ми змінюємо українське суспільство.</p>
          <div style="font-size: 40px; color: var(--dark-navy);">🖤</div>
        </div>`;
  }

  const cab = document.getElementById('discounts-cab-grid');
  if (cab) {
    cab.innerHTML = discounts.length === 0
      ? '<p class="empty-state" style="grid-column: 1 / -1;">Знижок поки немає.</p>'
      : discounts.map(d => `
        <div class="discount-card">
          <div>
            <h3 style="font-size: 18px; font-weight: 900; margin-bottom: 6px;">${esc(d.title)}</h3>
            <p style="font-size: 12px; color: var(--gray-muted);">${esc(d.description)}</p>
            <div style="font-size: 12px; font-weight: 700; color: var(--dark); margin-top: 10px;">Від ${d.cost} бонусів</div>
          </div>
          <button class="btn-coral" style="margin-top: 20px; justify-content: center; width: 100%;" data-id="${esc(d.id)}" data-cost="${d.cost}" data-title="${esc(d.title)}" onclick="redeemFromBtn(this)">Отримати</button>
        </div>`).join('');
  }
}

function setSponsors(list) {
  sponsors = list.map(x => ({
    id: x.docId,
    name: x.name || '',
    description: x.description || '',
    tier: x.tier === 'general' ? 'general' : 'partner',
    logo: x.logo || '',
    link: x.link || '',
    order: Number(x.order) || 0
  })).sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name, 'uk'));
  renderSponsors();
}

function sponsorCardHtml(sp, small) {
  const logo = sp.logo
    ? `<div class="sponsor-logo-placeholder has-logo"${small ? ' style="height: 60px;"' : ''}><img src="${esc(sp.logo)}" alt="${esc(sp.name)}"></div>`
    : `<div class="sponsor-logo-placeholder"${small ? ' style="height: 60px;"' : ''}>LOGO</div>`;
  const inner = `${logo}<b>${esc(sp.name)}</b><p style="font-size: ${small ? 11 : 12}px; color: var(--gray-muted); margin-top: 4px;">${esc(sp.description)}</p>`;
  return /^https?:\/\//i.test(sp.link)
    ? `<a class="sponsor-card" href="${esc(sp.link)}" target="_blank" rel="noopener noreferrer" style="display: block;">${inner}</a>`
    : `<div class="sponsor-card">${inner}</div>`;
}

function renderSponsors() {
  const gen = sponsors.filter(x => x.tier === 'general');
  const par = sponsors.filter(x => x.tier !== 'general');
  const show = (id, on) => { const el = document.getElementById(id); if (el) el.style.display = on ? '' : 'none'; };

  const genGrid = document.getElementById('sponsors-general-grid');
  const parGrid = document.getElementById('sponsors-partners-grid');
  if (genGrid) genGrid.innerHTML = gen.map(x => sponsorCardHtml(x, false)).join('');
  if (parGrid) parGrid.innerHTML = par.map(x => sponsorCardHtml(x, true)).join('');

  show('sponsors-general-title', gen.length > 0);
  show('sponsors-general-grid', gen.length > 0);
  show('sponsors-partners-title', par.length > 0);
  show('sponsors-partners-grid', par.length > 0);
  show('sponsors-empty', sponsors.length === 0);
}

// ==========================================
// РЕФЕРАЛЬНА ПРОГРАМА (+50 бонусів за кожного, хто зареєструвався за твоїм посиланням)
// ==========================================
let myReferrals = [];

function getReferralLink() {
  const u = getCurrentUser();
  if (!u || !u.uid) return '';
  const base = location.origin + location.pathname.replace(/index\.html$/, '');
  return `${base}?ref=${encodeURIComponent(u.uid)}`;
}

// Якщо людина прийшла за посиланням ?ref=... — запам'ятовуємо код до реєстрації
function captureRefParam() {
  try {
    const url = new URL(window.location.href);
    const code = url.searchParams.get('ref');
    if (!code) return;
    if (/^[A-Za-z0-9]{20,40}$/.test(code) && !getCurrentUser()) {
      localStorage.setItem('volo_ref', code);
    }
    url.searchParams.delete('ref');
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  } catch (e) { /* ignore */ }
}

function showToast(message) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = message;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('toast--in'));
  setTimeout(() => { t.classList.remove('toast--in'); setTimeout(() => t.remove(), 400); }, 5000);
}

function copyReferralLink(btn) {
  const link = getReferralLink();
  if (!link) {
    alert('Увійдіть в акаунт, щоб отримати своє реферальне посилання.');
    navigateTo('screen-login');
    return;
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link).catch(() => {});
  } else {
    const ta = document.createElement('textarea');
    ta.value = link;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  if (btn) {
    if (!btn.dataset.defaultText) btn.dataset.defaultText = btn.innerText;
    const ogText = btn.dataset.defaultText;
    btn.innerText = "Скопійовано ✓";
    btn.style.borderColor = "var(--badge-green-text)";
    btn.style.color = "var(--badge-green-text)";
    setTimeout(() => { btn.innerText = ogText; btn.style.borderColor = ""; btn.style.color = ""; }, 2500);
  }
}

function setReferrals(list) {
  myReferrals = list.map(x => ({
    id: x.docId,
    name: x.inviteeName || 'Волонтер',
    ts: (x.createdAt && x.createdAt.seconds) ? x.createdAt.seconds * 1000 : Date.now()
  })).sort((a, b) => b.ts - a.ts);
  updateReferralUI();
}

function updateReferralUI() {
  const input = document.getElementById('ref-link-input');
  if (input) input.value = getReferralLink() || 'Увійдіть, щоб отримати посилання';
  setText('ref-count', myReferrals.length);
  setText('ref-earned', myReferrals.length * 50);
  const list = document.getElementById('ref-list');
  if (list) {
    list.innerHTML = myReferrals.slice(0, 5).map(r =>
      `<div class="ref-item"><span>👤 ${esc(r.name)}</span><b>+50</b></div>`).join('');
  }
}

// Картка з посиланням у вкладці «Бонуси» кабінету + підказка на сторінці реєстрації
function initReferralUI() {
  const pane = document.getElementById('cab-pane-bonuses');
  if (pane && !document.getElementById('ref-card')) {
    const card = document.createElement('div');
    card.id = 'ref-card';
    card.className = 'ref-card';
    card.innerHTML = `
      <div class="ref-card__head">
        <b>👥 Запроси друга — +50 бонусів</b>
        <span>За кожного, хто зареєструється за твоїм посиланням, ти отримуєш +50 бонусів, а друг — +20 за реєстрацію.</span>
      </div>
      <div class="ref-card__row">
        <input type="text" id="ref-link-input" class="input-volo" readonly value="">
        <button type="button" class="btn-coral" onclick="copyReferralLink(this)">Скопіювати</button>
      </div>
      <div class="ref-card__stats">
        <span>Запрошено: <b id="ref-count">0</b></span>
        <span>Зароблено: <b id="ref-earned">0</b> бонусів</span>
      </div>
      <div class="ref-list" id="ref-list"></div>`;
    const anchor = pane.querySelector('.bonus-split');
    if (anchor) anchor.insertAdjacentElement('afterend', card);
    else pane.appendChild(card);
  }

  const form = document.getElementById('register-form');
  if (form && !document.getElementById('ref-invite-note') && localStorage.getItem('volo_ref')) {
    const note = document.createElement('div');
    note.id = 'ref-invite-note';
    note.className = 'ref-note';
    note.textContent = '🎁 Вас запросив друг! Після реєстрації ви отримаєте +20 бонусів, а він — +50.';
    form.parentNode.insertBefore(note, form);
  }
  updateReferralUI();
}

// ==========================================
// КОРИСТУВАЧ ТА РОЛІ
// ==========================================
// Показує/ховає кнопки залежно від того, чи користувач увійшов
function updateAuthButtons(user) {
  document.querySelectorAll('.guest-only').forEach(el => { el.style.display = user ? 'none' : ''; });
  document.querySelectorAll('.user-only').forEach(el => { el.style.display = user ? 'inline-flex' : 'none'; });
}

function setAuthenticatedUser(user) {
  if (user) localStorage.setItem('currentUser', JSON.stringify(user));
  else localStorage.removeItem('currentUser');

  updateProfileDisplay();
  updateBonusUI(user);
  updateAuthButtons(user);
  updateReferralUI();

  if (!user && document.getElementById('screen-cabinet').classList.contains('active')) {
    navigateTo('screen-login');
  }
}

function updateProfileDisplay() {
  const user = getCurrentUser() || { name: '', surname: '', email: '', city: '', bio: '', phone: '', role: 'volunteer' };

  const fullName = `${user.name || ''} ${user.surname || ''}`.trim() || 'Користувач';
  const initials = `${(user.name || 'К')[0]}${(user.surname || '')[0] || ''}`.toUpperCase();

  setText('cab-profile-name', fullName);
  setText('cab-profile-email', user.email || 'Увійдіть, щоб переглянути профіль');
  ['cab-sidebar-avatar', 'settings-avatar'].forEach(id => {
    const a = document.getElementById(id);
    if (!a) return;
    if (user.avatar) {
      a.textContent = '';
      a.style.backgroundImage = `url("${user.avatar}")`;
      a.style.backgroundSize = 'cover';
      a.style.backgroundPosition = 'center';
    } else {
      a.textContent = initials;
      a.style.backgroundImage = '';
    }
  });

  const fields = { 'set-name': user.name, 'set-surname': user.surname, 'set-email': user.email, 'set-city': user.city, 'set-bio': user.bio, 'set-phone': user.phone };
  Object.keys(fields).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = fields[id] || '';
  });

  updateRoleUI(user);
}

function updateRoleUI(user) {
  const isOrg = isApprovedOrganizer(user);

  document.querySelectorAll('.vol-only').forEach(el => el.style.display = isOrg ? 'none' : 'flex');
  document.querySelectorAll('.org-only').forEach(el => el.style.display = isOrg ? 'flex' : 'none');

  const banner = document.getElementById('org-pending-banner');
  if (banner) banner.style.display = (user && user.organizerStatus === 'pending') ? 'block' : 'none';

  const active = document.querySelector('.cab-nav-item.active');
  if (isOrg && (!active || active.classList.contains('vol-only'))) switchCabTab('org-initiatives');
  else if (!isOrg && active && active.classList.contains('org-only')) switchCabTab('apps');
}

function init() {
  captureRefParam();
  initContactForms();
  initRatingFeature();
  initReferralUI();
  updateProfileDisplay();
  updateBonusUI(getCurrentUser());
  updateAuthButtons(getCurrentUser());
  renderHomeCards();
  initHeroMap();
  renderMapCards();
  renderCabinetApps();
  renderSavedFullGrid();
  renderHistory();
  renderCalendar();

  if (typeof setupPhotoPreview === 'function') setupPhotoPreview('org-init-');

  const applyForm = document.getElementById('apply-form');
  if (applyForm) applyForm.addEventListener('submit', handleApplySubmit);

  if (!window.location.hash) {
    history.replaceState({ screen: 'screen-home' }, '', '#home');
  }
  handleHashRouting();
}

// ==========================================
// ОРГАНІЗАТОР
// ==========================================
function renderOrgInitiatives() {
  const list = document.getElementById('org-initiatives-list');
  if (!list) return;

  if (myOrgInitiatives.length === 0) {
    list.innerHTML = '<p class="empty-state">У вас ще немає ініціатив. Натисніть «Створити нову».</p>';
    return;
  }

  list.innerHTML = myOrgInitiatives.map(init => {
    const isActive = init.status === 'active';
    const badgeClass = isActive ? 'status-confirmed' : 'status-done';
    const applicants = volunteerApplications.filter(a => a.initiativeId === init.id).length;
    return `
      <div style="background: white; border: 1px solid var(--gray-border); border-radius: var(--radius-md); padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
        <div>
          <span class="tag-badge" style="margin-bottom: 6px;">${esc(init.category)}</span>
          <b style="font-size: 16px; display: block; margin-bottom: 4px;">${esc(init.title)}</b>
          <div style="font-size: 12px; color: var(--gray-muted);">📅 Дедлайн: ${esc(isoToUa(init.deadline))} • 👥 Заявок: ${applicants}</div>
        </div>
        <div style="display: flex; align-items: center; gap: 10px;">
          <span class="app-status-badge ${badgeClass}">${isActive ? 'Активна' : 'Закрита'}</span>
          <button class="btn-outline" style="padding: 6px 14px; font-size: 12px;" onclick="switchCabTab('org-apps')">Заявки</button>
          ${isActive ? `<button class="btn-outline" style="padding: 6px 14px; font-size: 12px; color: #b91c1c; border-color: #b91c1c;" onclick="closeInitiative('${esc(init.docId)}')">Закрити</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

async function closeInitiative(docId) {
  if (!confirm('Закрити ініціативу? Вона зникне з мапи.')) return;
  try {
    await window.firebaseCloseInitiative(docId);
  } catch (e) {
    console.error(e);
    alert(getFirebaseErrorMessage(e));
  }
}

async function handleCreateInitiative(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const user = getCurrentUser();

  if (!isApprovedOrganizer(user)) {
    alert('Створювати ініціативи можуть лише організатори, схвалені адміністратором.');
    return;
  }

  let payload;
  try {
    payload = buildInitiativePayload('org-init-');   // initiative-tools.js
    applyCoordsFromForm(payload, 'org-init-');
  } catch (err) {
    alert(err.message);
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Публікація...';

  try {
    await window.firebaseCreateInitiative(Object.assign({
      ownerName: `${user.name || ''} ${user.surname || ''}`.trim()
    }, payload));

    const successBox = document.getElementById('org-create-success');
    successBox.style.display = 'block';
    setTimeout(() => {
      successBox.style.display = 'none';
      resetInitiativeForm('org-init-', form);
      switchCabTab('org-initiatives');
    }, 1500);
  } catch (err) {
    console.error(err);
    alert(getFirebaseErrorMessage(err));
  } finally {
    btn.disabled = false;
    btn.textContent = 'Опублікувати ініціативу →';
  }
}

function renderOrgApplications() {
  const list = document.getElementById('org-volunteers-list');
  if (!list) return;

  if (volunteerApplications.length === 0) {
    list.innerHTML = '<p class="empty-state">Заявок поки немає.</p>';
    return;
  }

  list.innerHTML = volunteerApplications.map(app => {
    const badgeClass = app.status === 'pending' ? 'status-wait' : (app.status === 'confirmed' ? 'status-confirmed' : (app.status === 'rejected' ? 'status-rejected' : 'status-done'));
    const id = esc(app.docId);
    let actions = '';
    if (app.status === 'pending') {
      actions = `
        <button class="btn-coral" style="padding: 6px 14px; font-size: 12px;" onclick="setAppStatus('${id}', 'confirmed')">Підтвердити ✓</button>
        <button class="btn-outline" style="padding: 6px 14px; font-size: 12px; color: #b91c1c; border-color: #b91c1c;" onclick="setAppStatus('${id}', 'rejected')">Відхилити ✕</button>`;
    } else if (app.status === 'confirmed') {
      actions = `<button class="btn-coral" style="padding: 6px 14px; font-size: 12px;" onclick="openRateModal('${id}', 'complete')">Завершити й оцінити</button>`;
    } else if (app.status === 'completed') {
      actions = `<small>${app.hours} год • ${app.bonusAwarded ? 'бонус нараховано' : 'бонус очікує'}</small>`;
      if (!app.rating) {
        actions += `<button class="btn-coral" style="padding: 6px 14px; font-size: 12px;" onclick="openRateModal('${id}', 'rate')">Оцінити волонтера</button>`;
      }
    }
    const feedback = app.rating
      ? `<div class="org-feedback">${starsHtml(app.rating)}${esc(app.ratingComment)}</div>`
      : '';
    return `
      <div style="background: white; border: 1px solid var(--gray-border); border-radius: var(--radius-md); padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
        <div>
          <b style="font-size: 15px; display: block; margin-bottom: 2px;">${esc(app.volName)}</b>
          <div style="font-size: 12px; color: var(--gray-muted); margin-bottom: 6px;">📞 ${esc(app.volPhone)}</div>
          <div style="font-size: 13px; font-weight: 700; color: var(--dark);">🎯 ${esc(app.initTitle)}</div>
          ${feedback}
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: flex-end;">
          <span class="app-status-badge ${badgeClass}">${STATUS_UA[app.status] || app.status}</span>
          ${actions}
        </div>
      </div>
    `;
  }).join('');
}

async function setAppStatus(docId, status) {
  try {
    await window.firebaseUpdateApplication(docId, { status });
  } catch (e) {
    console.error(e);
    alert(getFirebaseErrorMessage(e));
  }
}

// сумісність зі старими викликами
function completeApplication(docId) { openRateModal(docId, 'complete'); }

// ==========================================
// ОЦІНКА ВОЛОНТЕРА ТА РЕЙТИНГ
// ==========================================
const STAR_LABELS = ['', 'Дуже погано', 'Погано', 'Нормально', 'Добре', 'Відмінно'];
let rateCtx = null;
let reviews = [];
let lbPeriod = 'month';   // 'month' | 'all'
let lbSort = 'score';     // 'score' | 'hours' | 'rating'

function starsHtml(n) {
  n = Math.max(0, Math.min(5, Math.round(n)));
  return `<span class="stars-inline" aria-label="${n} з 5">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;
}

// «Іван Петренко» → «Іван П.» (у публічному рейтингу показуємо лише так)
function shortName(full) {
  const parts = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Волонтер';
  const first = parts[0];
  return (parts[1] ? `${first} ${parts[1][0].toUpperCase()}.` : first).slice(0, 40);
}

function ensureRateModal() {
  if (document.getElementById('modalRate')) return;
  const wrap = document.createElement('div');
  wrap.className = 'modal-how-backdrop';
  wrap.id = 'modalRate';
  wrap.innerHTML = `
    <div class="modal-how-card" style="max-width: 520px;">
      <button class="modal-close-x" type="button" onclick="closeRateModal()">✕</button>
      <h2 id="rate-title" style="font-size: 26px; font-weight: 900; margin-bottom: 4px;">Оцінка волонтера</h2>
      <p id="rate-sub" style="color: var(--gray-muted); font-size: 13px; margin-bottom: 20px;"></p>
      <form id="rate-form" onsubmit="submitRate(event)">
        <div class="form-group-item" id="rate-hours-group">
          <label for="rate-hours">Скільки годин відпрацював волонтер? *</label>
          <input type="number" id="rate-hours" class="input-volo" min="0.5" max="8" step="0.5" placeholder="Наприклад: 4">
          <p class="form-hint">Від 0.5 до 8 годин. Від цього залежать бонуси та місце в рейтингу.</p>
        </div>
        <div class="form-group-item">
          <label>Оцінка *</label>
          <div class="star-pick" id="rate-stars">
            ${[1, 2, 3, 4, 5].map(v => `<button type="button" data-v="${v}" onclick="pickStar(${v})" aria-label="${v} з 5">★</button>`).join('')}
          </div>
          <p class="form-hint" id="rate-star-label">Оберіть від 1 до 5 зірок</p>
        </div>
        <div class="form-group-item">
          <label for="rate-reason">Чому така оцінка? * (мінімум 10 символів)</label>
          <textarea id="rate-reason" class="input-volo" rows="4" maxlength="500" placeholder="Наприклад: прийшов вчасно, швидко опанував завдання, допомагав іншим..."></textarea>
          <p class="form-hint"><span id="rate-count">0</span>/500. Волонтер побачить цей коментар у своєму кабінеті.</p>
        </div>
        <div class="rate-error" id="rate-error"></div>
        <button type="submit" id="rate-submit" class="btn-coral" style="width: 100%; justify-content: center; padding: 14px;">Зберегти оцінку</button>
      </form>
    </div>`;
  document.body.appendChild(wrap);
  document.getElementById('rate-reason').addEventListener('input', (e) => {
    document.getElementById('rate-count').textContent = e.target.value.length;
  });
}

function openRateModal(docId, mode) {
  const app = volunteerApplications.find(a => a.docId === docId);
  if (!app) return;
  ensureRateModal();
  rateCtx = { docId, mode, app, rating: 0 };

  document.getElementById('rate-title').textContent = mode === 'complete' ? 'Завершити участь і оцінити' : 'Оцінка волонтера';
  document.getElementById('rate-sub').textContent = `${app.volName} • ${app.initTitle}`;
  document.getElementById('rate-hours-group').style.display = mode === 'complete' ? 'block' : 'none';
  document.getElementById('rate-hours').value = '';
  document.getElementById('rate-reason').value = '';
  document.getElementById('rate-count').textContent = '0';
  document.getElementById('rate-error').style.display = 'none';
  document.getElementById('rate-submit').disabled = false;
  document.getElementById('rate-submit').textContent = mode === 'complete' ? 'Завершити й зберегти оцінку' : 'Зберегти оцінку';
  pickStar(0);
  document.getElementById('modalRate').classList.add('open');
}

function closeRateModal() {
  const m = document.getElementById('modalRate');
  if (m) m.classList.remove('open');
  rateCtx = null;
}

function pickStar(v) {
  if (rateCtx) rateCtx.rating = v;
  document.querySelectorAll('#rate-stars button').forEach(b => b.classList.toggle('on', Number(b.dataset.v) <= v));
  const label = document.getElementById('rate-star-label');
  if (label) label.textContent = v ? `${v} з 5 — ${STAR_LABELS[v]}` : 'Оберіть від 1 до 5 зірок';
}

async function submitRate(e) {
  e.preventDefault();
  const ctx = rateCtx;
  if (!ctx) return;
  const errBox = document.getElementById('rate-error');
  const fail = (msg) => { errBox.textContent = msg; errBox.style.display = 'block'; };
  errBox.style.display = 'none';

  let hours = ctx.app.hours;
  if (ctx.mode === 'complete') {
    hours = Number(String(document.getElementById('rate-hours').value).replace(',', '.'));
    if (!Number.isFinite(hours) || hours <= 0 || hours > 8) { fail('Вкажіть кількість годин від 0.5 до 8.'); return; }
  }
  if (!ctx.rating) { fail('Оберіть оцінку від 1 до 5 зірок.'); return; }
  const comment = document.getElementById('rate-reason').value.trim();
  if (comment.length < 10) { fail('Поясніть оцінку: щонайменше 10 символів.'); return; }
  if (comment.length > 500) { fail('Пояснення задовге (максимум 500 символів).'); return; }
  if (!ctx.app.userId) { fail('Не вдалося визначити волонтера. Оновіть сторінку.'); return; }

  const btn = document.getElementById('rate-submit');
  btn.disabled = true;
  btn.textContent = 'Збереження...';

  const payload = {
    appId: ctx.docId,
    userId: ctx.app.userId,
    volunteerName: shortName(ctx.app.volName),
    hours,
    rating: ctx.rating,
    comment
  };
  try {
    if (ctx.mode === 'complete') await window.firebaseCompleteAndRate(payload);
    else await window.firebaseRateCompleted(payload);
    closeRateModal();
  } catch (err) {
    console.error(err);
    fail(err.code === 'permission-denied'
      ? 'Не вдалося зберегти: перевірте, що заявка підтверджена, і що правила Firestore оновлено.'
      : getFirebaseErrorMessage(err));
    btn.disabled = false;
    btn.textContent = ctx.mode === 'complete' ? 'Завершити й зберегти оцінку' : 'Зберегти оцінку';
  }
}

// ---------- рейтинг волонтерів (за оцінкою та годинами) ----------
function setReviews(list) {
  reviews = list.map(x => ({
    volunteerId: x.volunteerId || '',
    displayName: x.displayName || 'Волонтер',
    hours: Number(x.hours) || 0,
    rating: Number(x.rating) || 0,
    ts: (x.createdAt && x.createdAt.seconds) ? x.createdAt.seconds * 1000 : Date.now()
  })).filter(r => r.volunteerId && r.rating >= 1 && r.rating <= 5);
  renderLeaderboard();
  updateMyRatingInfo();
}

// бали = години × середня оцінка ÷ 5
function computeLeaderboard(period, sort) {
  const now = new Date();
  const map = new Map();
  reviews.forEach(r => {
    if (period === 'month') {
      const d = new Date(r.ts);
      if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) return;
    }
    let e = map.get(r.volunteerId);
    if (!e) { e = { volunteerId: r.volunteerId, name: r.displayName, hours: 0, ratingSum: 0, count: 0 }; map.set(r.volunteerId, e); }
    e.hours += r.hours;
    e.ratingSum += r.rating;
    e.count += 1;
    e.name = r.displayName || e.name;
  });
  const rows = Array.from(map.values()).map(e => {
    const avg = e.ratingSum / e.count;
    return Object.assign({}, e, { avg, score: e.hours * avg / 5 });
  });
  rows.sort((a, b) => {
    if (sort === 'hours') return (b.hours - a.hours) || (b.avg - a.avg);
    if (sort === 'rating') return (b.avg - a.avg) || (b.hours - a.hours);
    return (b.score - a.score) || (b.hours - a.hours);
  });
  return rows;
}

function ensureLeaderboardSection() {
  if (document.getElementById('leaderboard-board')) return;
  const title = Array.from(document.querySelectorAll('.home-section__title')).find(el => /Топ волонтерів/.test(el.textContent));
  const section = title && title.closest('.home-section');
  if (!section) return;
  section.innerHTML = `
    <div class="home-section__head">
      <h2 class="home-section__title" id="lb-title">Топ волонтерів місяця</h2>
      <div class="lb-filters">
        <span class="lb-group" id="lb-period">
          <button type="button" class="toggle-cap-btn active" data-v="month" onclick="setLbPeriod('month')">Цього місяця</button>
          <button type="button" class="toggle-cap-btn" data-v="all" onclick="setLbPeriod('all')">За весь час</button>
        </span>
        <span class="lb-group" id="lb-sort">
          <button type="button" class="toggle-cap-btn active" data-v="score" onclick="setLbSort('score')">За балами</button>
          <button type="button" class="toggle-cap-btn" data-v="hours" onclick="setLbSort('hours')">За годинами</button>
          <button type="button" class="toggle-cap-btn" data-v="rating" onclick="setLbSort('rating')">За оцінкою</button>
        </span>
      </div>
    </div>
    <div class="board" id="leaderboard-board"></div>
    <p class="lb-note">Бали = відпрацьовані години × середня оцінка організаторів ÷ 5. Рейтинг рахується лише за завершеними участями з оцінкою.</p>`;
}

function setLbPeriod(v) { lbPeriod = v; renderLeaderboard(); }
function setLbSort(v) { lbSort = v; renderLeaderboard(); }

const AV_CLASSES = ['', 'av--navy', 'av--green', 'av--purple'];
function avClass(id) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AV_CLASSES[h % AV_CLASSES.length];
}
function r1(x) { return Math.round(x * 10) / 10; }

function renderLeaderboard() {
  const board = document.getElementById('leaderboard-board');
  if (!board) return;

  document.querySelectorAll('#lb-period button').forEach(b => b.classList.toggle('active', b.dataset.v === lbPeriod));
  document.querySelectorAll('#lb-sort button').forEach(b => b.classList.toggle('active', b.dataset.v === lbSort));
  setText('lb-title', lbPeriod === 'month' ? 'Топ волонтерів місяця' : 'Топ волонтерів за весь час');

  const rows = computeLeaderboard(lbPeriod, lbSort);
  if (rows.length === 0) {
    board.innerHTML = '<p class="empty-state">Поки що немає оцінених участей. Рейтинг з’явиться, коли організатори завершать перші заходи й виставлять оцінки.</p>';
    return;
  }

  const metric = (r) => lbSort === 'hours' ? r.hours : (lbSort === 'rating' ? r.avg : r.score);
  const top = rows.slice(0, 3);
  const rest = rows.slice(3, 10);
  const maxMetric = metric(rows[0]) || 1;
  const sub = (r) => lbSort === 'hours' ? `★ ${r1(r.avg).toFixed(1)}` : (lbSort === 'rating' ? `${r1(r.hours)} год` : `${r1(r.score)} балів`);

  const slots = [
    { r: top[1], medal: '🥈', first: false },
    { r: top[0], medal: '🥇', first: true },
    { r: top[2], medal: '🥉', first: false }
  ].filter(x => x.r);

  const podium = slots.map(x => `
    <div class="h-card podium__card${x.first ? ' podium__card--first' : ''}">
      <div class="podium__medal">${x.medal}</div>
      <span class="av ${avClass(x.r.volunteerId)} ${x.first ? 'av--lg' : 'av--md'}">${esc(x.r.name[0] || '?')}</span>
      <div class="podium__name">${esc(x.r.name)}</div>
      <span class="podium__hours">${r1(x.r.hours)} год · ★ ${r1(x.r.avg).toFixed(1)}</span>
      <div class="lb-sub">${sub(x.r)}</div>
      <div class="podium__base"></div>
    </div>`).join('');

  const list = rest.length === 0 ? '' : `
    <div class="h-card rank-list">
      <div class="rank-list__title">ІНШІ ЛІДЕРИ</div>
      ${rest.map((r, i) => `
        <div class="rank">
          <span class="rank__pos">${i + 4}</span>
          <span class="av ${avClass(r.volunteerId)}">${esc(r.name[0] || '?')}</span>
          <div class="rank__info">${esc(r.name)}<div class="rank__bar"><i style="width: ${Math.max(6, Math.round(metric(r) / maxMetric * 100))}%"></i></div></div>
          <span class="rank__hours">${r1(r.hours)} год · ★${r1(r.avg).toFixed(1)}</span>
        </div>`).join('')}
    </div>`;

  board.innerHTML = `<div class="podium">${podium}</div>${list}`;
}

// «Моя оцінка» в історії участі
function updateMyRatingInfo() {
  const el = document.getElementById('st-rating');
  if (!el) return;
  const rated = userApplications.filter(a => a.rawStatus === 'completed' && a.rating > 0);
  if (rated.length === 0) { el.textContent = 'Оцінок від організаторів поки немає.'; return; }
  const avg = rated.reduce((s, a) => s + a.rating, 0) / rated.length;
  const u = getCurrentUser();
  const rows = computeLeaderboard('all', 'score');
  const idx = u ? rows.findIndex(r => r.volunteerId === u.uid) : -1;
  el.innerHTML = `⭐ Середня оцінка: <b>${avg.toFixed(1)}</b> (оцінок: ${rated.length})${idx >= 0 ? ` • Місце в рейтингу: <b>#${idx + 1}</b>` : ''}`;
}

function initRatingFeature() {
  // стилі (окремий файл, підключається автоматично)
  if (!document.querySelector('link[href="rating.css"]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'rating.css';
    document.head.appendChild(l);
  }
  ensureRateModal();
  ensureLeaderboardSection();

  const list = document.getElementById('history-items-list');
  if (list && !document.getElementById('st-rating')) {
    const box = document.createElement('div');
    box.id = 'st-rating';
    box.className = 'hist-summary';
    box.textContent = 'Оцінок від організаторів поки немає.';
    list.parentNode.insertBefore(box, list);
  }
  renderLeaderboard();
}

// ==========================================
// КАРТА
// ==========================================
function buildPopupHtml(item) {
  return `
    <div style="font-family: 'Plus Jakarta Sans', sans-serif;">
      <b style="font-size: 14px;">${esc(item.title)}</b>
      <div style="font-size: 12px; color: #707b8b; margin: 4px 0;">📍 ${esc(item.address)}</div>
      <button onclick="openDetailView(${item.id})" style="background: #e65135; color: white; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 12px; font-weight: 700; width: 100%;">Детальніше</button>
    </div>
  `;
}

function initHeroMap() {
  const el = document.getElementById('hero-map-container');
  if (!el || heroMap) return;

  heroMap = L.map(el, { scrollWheelZoom: false, zoomControl: false }).setView([49.2331, 28.4682], 12);
  L.control.zoom({ position: 'bottomright' }).addTo(heroMap);

  L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors, Humanitarian OpenStreetMap Team'
  }).addTo(heroMap);

  heroMarkersLayer = L.layerGroup().addTo(heroMap);
  renderHeroMapMarkers();
}

function renderHeroMapMarkers() {
  if (!heroMarkersLayer) return;
  heroMarkersLayer.clearLayers();
  initiatives.forEach(item => {
    if (item.coords) L.marker(item.coords).addTo(heroMarkersLayer).bindPopup(buildPopupHtml(item));
  });
}

function initRealMap() {
  if (leafletMap) {
    leafletMap.invalidateSize();
    return;
  }
  leafletMap = L.map('real-map-container').setView([49.2331, 28.4682], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors, Humanitarian OpenStreetMap Team'
  }).addTo(leafletMap);
  markersLayer = L.layerGroup().addTo(leafletMap);
  renderMapCards();
}

function updateMapMarkers(filtered) {
  if (!markersLayer) return;
  markersLayer.clearLayers();
  filtered.forEach(item => {
    if (item.coords) L.marker(item.coords).addTo(markersLayer).bindPopup(buildPopupHtml(item));
  });
}

// ==========================================
// КАЛЕНДАР
// ==========================================
function renderCalendar() {
  const labelHeader = document.getElementById('label-date-val');
  const monthTitle = document.getElementById('cal-month-year-title');

  if (monthTitle) monthTitle.innerText = `${monthNamesUa[calViewMonth]} ${calViewYear}`;
  if (labelHeader && selectedDateMode === 'all') labelHeader.innerText = `${monthNamesUa[calViewMonth]} ${calViewYear}`;

  const grid = document.getElementById('calendar-days-mock');
  if (!grid) return;

  const daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
  const firstDayIndex = (new Date(calViewYear, calViewMonth, 1).getDay() + 6) % 7;

  let html = '';
  for (let i = 0; i < firstDayIndex; i++) html += `<div></div>`;

  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = (day === currentDay && calViewMonth === currentMonth && calViewYear === currentYear);
    const dateStr = `${pad(day)}.${pad(calViewMonth + 1)}.${calViewYear}`;
    const isSelected = (selectedDateMode === 'exact' && selectedExactDate === dateStr);

    let style = "width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; margin: 0 auto; cursor: pointer; border-radius: 50%; font-size: 12px;";
    if (isSelected) style += "background: var(--primary); color: white; font-weight: 800;";
    else if (isToday) style += "border: 1px solid var(--primary); color: var(--primary); font-weight: 700;";

    html += `<div style="${style}" onclick="selectExactCalendarDay(${day})">${day}</div>`;
  }
  grid.innerHTML = html;
}

function calPrevMonth(e) {
  e.stopPropagation();
  calViewMonth--;
  if (calViewMonth < 0) { calViewMonth = 11; calViewYear--; }
  renderCalendar();
}

function calNextMonth(e) {
  e.stopPropagation();
  calViewMonth++;
  if (calViewMonth > 11) { calViewMonth = 0; calViewYear++; }
  renderCalendar();
}

function selectExactCalendarDay(day) {
  selectedExactDate = `${pad(day)}.${pad(calViewMonth + 1)}.${calViewYear}`;
  selectedDateMode = 'exact';
  document.getElementById('label-date-val').innerText = selectedExactDate;
  renderCalendar();
  closeAllDropdownMenus();
  renderMapCards();
}

function chooseDateFilter(mode) {
  selectedDateMode = mode;
  const labelHeader = document.getElementById('label-date-val');

  if (mode === 'today') {
    selectedExactDate = `${pad(currentDay)}.${pad(currentMonth + 1)}.${currentYear}`;
    labelHeader.innerText = "Сьогодні";
  } else if (mode === 'week') {
    labelHeader.innerText = "Цього тижня";
  } else if (mode === 'month') {
    labelHeader.innerText = "Цього місяця";
  } else if (mode === 'all') {
    selectedExactDate = null;
    labelHeader.innerText = `${monthNamesUa[calViewMonth]} ${calViewYear}`;
  }

  renderCalendar();
  closeAllDropdownMenus();
  renderMapCards();
}

// Фільтр за датою: порівнюємо ISO-рядки yyyy-mm-dd (так порівняння працює правильно)
function matchesDate(item) {
  if (selectedDateMode === 'all') return true;
  if (!item.deadline) return false;

  const today = new Date();
  const todayIso = toIso(today);

  if (selectedDateMode === 'exact' && selectedExactDate) {
    return item.deadline >= selectedExactDate.split('.').reverse().join('-');
  }
  if (selectedDateMode === 'today') return item.deadline >= todayIso;
  if (selectedDateMode === 'week') {
    const end = new Date(); end.setDate(end.getDate() + 7);
    return item.deadline >= todayIso && item.deadline <= toIso(end);
  }
  if (selectedDateMode === 'month') {
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return item.deadline >= todayIso && item.deadline <= toIso(end);
  }
  return true;
}

function renderMapCards() {
  const container = document.getElementById('map-cards-list');
  if (!container) return;

  const filtered = initiatives.filter(item => {
    const c1 = selectedCity === 'Усі міста' || item.city === selectedCity;
    const c2 = selectedCategory === 'Усі напрями' || item.category === selectedCategory;
    const c3 = selectedDiff === 'Будь-яка' || item.difficulty === selectedDiff;
    return c1 && c2 && c3 && matchesDate(item);
  });

  if (filtered.length === 0) {
    container.innerHTML = '<p class="empty-state">За обраними фільтрами ініціатив не знайдено.</p>';
    updateMapMarkers([]);
    return;
  }

  container.innerHTML = filtered.map(item => {
    const heartColor = savedFavIds.includes(item.id) ? 'var(--primary)' : 'var(--gray-muted)';
    return `
      <div class="map-card-sm" onclick="openDetailView(${item.id})">
        <img src="${esc(item.image)}" alt="${esc(item.title)}">
        <div style="flex: 1; position: relative;">
          <div style="position: absolute; top: 0; right: 0; color: ${heartColor}; font-size: 16px;">❤</div>
          <span class="tag-badge">${esc(item.category)}</span>
          <div style="font-size: 14px; font-weight: 800; line-height: 1.25; margin: 2px 0; padding-right: 16px;">${esc(item.title)}</div>
          <div style="font-size: 11px; color: var(--gray-muted);">📍 ${esc(item.city)} • 📅 ${esc(item.date)}</div>
          <div style="font-size: 11px; margin-top: 4px;">Складність: <b>${esc(item.difficulty)}</b></div>
        </div>
      </div>
    `;
  }).join('');

  updateMapMarkers(filtered);
}

// ==========================================
// НАВІГАЦІЯ
// ==========================================
function navigateTo(screenId) {
  const hashes = {
    'screen-home': '#home', 'screen-map': '#map', 'screen-bonuses': '#bonuses',
    'screen-cabinet': '#cabinet', 'screen-sponsors': '#sponsors', 'screen-about': '#about',
    'screen-register': '#register', 'screen-login': '#login', 'screen-contact': '#contact',
    'screen-apply': '#apply', 'screen-detail': '#initiative-' + selectedInitId
  };
  document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
  history.pushState({ screen: screenId }, '', hashes[screenId] || '#home');
  showScreen(screenId);
}

function showScreen(screenId) {
  // Увійшли в акаунт — реєстрація та вхід більше не потрібні
  if ((screenId === 'screen-register' || screenId === 'screen-login') && getCurrentUser()) {
    navigateTo('screen-cabinet');
    return;
  }

  // Кабінет — лише для авторизованих
  if (screenId === 'screen-cabinet' && !getCurrentUser()) {
    navigateTo('screen-login');
    return;
  }

  document.querySelectorAll('.screen-view').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) target.classList.add('active');

  document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
  const navMap = {
    'screen-home': 'nav-btn-home', 'screen-map': 'nav-btn-map', 'screen-bonuses': 'nav-btn-bonuses',
    'screen-cabinet': 'nav-btn-cabinet', 'screen-sponsors': 'nav-btn-sponsors', 'screen-about': 'nav-btn-about'
  };
  if (navMap[screenId]) document.getElementById(navMap[screenId]).classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (screenId === 'screen-map') setTimeout(initRealMap, 100);
  if (screenId === 'screen-home') setTimeout(() => { if (heroMap) heroMap.invalidateSize(); }, 100);
  if (screenId === 'screen-cabinet') updateRoleUI(getCurrentUser());
}

window.addEventListener('popstate', () => handleHashRouting());

function handleHashRouting() {
  const hash = window.location.hash;
  const simple = {
    '#map': 'screen-map', '#bonuses': 'screen-bonuses', '#cabinet': 'screen-cabinet',
    '#sponsors': 'screen-sponsors', '#about': 'screen-about', '#register': 'screen-register',
    '#login': 'screen-login', '#contact': 'screen-contact', '#apply': 'screen-apply'
  };
  if (simple[hash]) showScreen(simple[hash]);
  else if (hash.startsWith('#initiative-')) {
    const id = parseInt(hash.split('-')[1], 10);
    if (id) openDetailView(id, false);
  } else showScreen('screen-home');
}

// ==========================================
// ФІЛЬТРИ
// ==========================================
function toggleDropdownMenu(menuId) {
  const menu = document.getElementById(menuId);
  const isOpen = menu.classList.contains('open');
  closeAllDropdownMenus();
  if (!isOpen) {
    menu.classList.add('open');
    if (menuId === 'menu-city') document.getElementById('search-city-input').focus();
  }
}

function closeAllDropdownMenus() {
  document.querySelectorAll('.dropdown-popup-list').forEach(m => m.classList.remove('open'));
}

window.addEventListener('click', (e) => {
  if (!e.target.closest('.dropdown-widget')) closeAllDropdownMenus();
});

function chooseCity(city) {
  selectedCity = city;
  document.getElementById('label-city-val').innerText = city;
  updateDropdownSelectedVisual('menu-city', city);
  closeAllDropdownMenus();
  document.getElementById('search-city-input').value = '';
  filterCityDropdown('');
  renderMapCards();
}

function filterCityDropdown(search) {
  const term = search.toLowerCase().trim();
  document.querySelectorAll('#city-options-container .dropdown-option').forEach(opt => {
    const rawText = opt.innerText.replace('✓', '').trim();
    opt.style.display = (term === '' || rawText.toLowerCase().includes(term)) ? 'flex' : 'none';
  });
}

function chooseCategory(cat) {
  selectedCategory = cat;
  document.getElementById('label-cat-val').innerText = cat;
  updateDropdownSelectedVisual('menu-cat', cat);
  closeAllDropdownMenus();
  renderMapCards();
}

function chooseDifficulty(diff) {
  selectedDiff = diff;
  document.getElementById('label-diff-val').innerText = diff;
  updateDropdownSelectedVisual('menu-diff', diff);
  closeAllDropdownMenus();
  renderMapCards();
}

function updateDropdownSelectedVisual(menuId, val) {
  document.querySelectorAll(`#${menuId} .dropdown-option`).forEach(opt => {
    const rawText = opt.innerText.replace('✓', '').trim();
    if (rawText === val || (rawText.startsWith(val) && val !== 'Усі міста')) {
      opt.classList.add('selected');
      if (!opt.innerHTML.includes('<span>✓</span>')) opt.innerHTML = `${rawText} <span>✓</span>`;
    } else {
      opt.classList.remove('selected');
      opt.innerHTML = rawText;
    }
  });
}

// ==========================================
// ГОЛОВНА ТА ДЕТАЛІ ІНІЦІАТИВИ
// ==========================================
function renderHomeCards() {
  const container = document.getElementById('popular-cards-box');
  if (!container) return;

  if (initiatives.length === 0) {
    container.innerHTML = '<p class="empty-state" style="grid-column: 1 / -1;">Актуальних ініціатив поки немає.</p>';
    return;
  }

  container.innerHTML = initiatives.slice(0, 4).map(item => `
    <div class="card-v" onclick="openDetailView(${item.id})">
      <img src="${esc(item.image)}" class="card-v-img" alt="${esc(item.title)}">
      <div class="card-v-pad">
        <span class="tag-badge">${esc(item.category)}</span>
        <div class="card-v-title">${esc(item.title)}</div>
        <div style="font-size: 12px; color: var(--gray-muted);">📍 ${esc(item.city)}</div>
        <div style="font-size: 12px; color: var(--gray-muted); margin-bottom: 12px;">📅 ${esc(item.date)}</div>
        <div style="margin-top: auto; display: flex; justify-content: space-between; font-size: 12px;">
          <span>Складність:</span>
          <b>${esc(item.difficulty)}</b>
        </div>
      </div>
    </div>
  `).join('');
}

function openDetailView(id, pushHistory = true) {
  const item = allInitiatives.find(i => i.id === id);
  if (!item) {
    if (pushHistory) alert('Ця ініціатива вже закрита або завершена.');
    return;
  }
  selectedInitId = id;

  document.getElementById('d-image').src = item.image;
  setText('d-title', item.title);
  setText('d-badge', item.category);
  setText('d-loc', `📍 ${item.city}`);
  setText('d-date', `📅 ${item.date}`);
  setText('d-format', item.format);
  setText('d-diff', `${item.difficulty} ${DIFF_DOTS[item.difficulty] || ''}`);
  setText('d-desc', item.description || 'Організатор ще не додав опис.');
  setText('d-owner', item.ownerName || 'Організатор');
  setText('d-side-address', item.address);
  setText('d-side-date', item.date);
  setText('d-side-city', item.city);
  setText('d-side-diff', `${DIFF_DOTS[item.difficulty] || ''} ${item.difficulty}`);

  // час
  const timeText = item.timeStart ? (item.timeEnd ? `${item.timeStart} – ${item.timeEnd}` : `з ${item.timeStart}`) : '';
  const timeEl = document.getElementById('d-time');
  timeEl.style.display = timeText ? 'block' : 'none';
  timeEl.innerText = `⏱️ ${timeText}`;

  // що потрібно
  const neededBlock = document.getElementById('d-needed-block');
  neededBlock.style.display = item.needed.length ? 'block' : 'none';
  document.getElementById('d-needed').innerHTML = item.needed.map(n => `<li>➔ ${esc(n)}</li>`).join('');

  // навички
  document.getElementById('d-side-skills-card').style.display = item.skills ? 'block' : 'none';
  setText('d-side-skills', item.skills);

  // контакти організатора
  const contacts = [item.contactPhone, item.contactEmail].filter(Boolean).join(' • ');
  setText('d-owner-contact', contacts ? `Контакти: ${contacts}` : 'Контакти координатор надішле після підтвердження заявки.');

  updateSaveBtnState();
  updateApplyButton();

  if (pushHistory) navigateTo('screen-detail');
  else showScreen('screen-detail');
}

function updateApplyButton() {
  const btn = document.getElementById('btn-apply-detail');
  if (!btn || selectedInitId === null) return;

  const existing = userApplications.find(a => a.initId === selectedInitId);
  btn.classList.remove('btn-coral', 'btn-outline');

  if (existing) {
    btn.innerText = 'Заявку подано ✓';
    btn.classList.add('btn-outline');
    btn.onclick = () => { navigateTo('screen-cabinet'); switchCabTab('apps'); };
  } else {
    btn.innerText = 'Подати заявку →';
    btn.classList.add('btn-coral');
    btn.onclick = goToApplyCurrent;
  }
}

function goToApplyCurrent() {
  const user = getCurrentUser();
  if (!user) {
    alert('Щоб подати заявку, увійдіть в акаунт.');
    navigateTo('screen-login');
    return;
  }
  const item = allInitiatives.find(i => i.id === selectedInitId);
  if (!item) return;

  if (isApprovedOrganizer(user)) {
    alert('Ви організатор і не можете подавати заявки на ініціативи. Це доступно лише волонтерам.');
    return;
  }

  if (item.ownerId === user.uid) {
    alert('Ви не можете подати заявку на власну ініціативу.');
    return;
  }

  document.getElementById('form-initiative').value = item.title;
  document.getElementById('form-city').value = item.city;
  document.getElementById('form-date').value = isoToUa(item.deadline);
  document.getElementById('form-address').value = item.address;
  document.getElementById('form-name').value = `${user.name || ''} ${user.surname || ''}`.trim();
  document.getElementById('form-email').value = user.email || '';
  if (user.phone) document.getElementById('form-phone').value = user.phone;

  document.getElementById('apply-error-box').style.display = 'none';
  document.getElementById('apply-form').style.display = 'block';
  document.getElementById('apply-lead-text').style.display = 'block';
  document.getElementById('apply-lead-text').innerText = 'Заповни форму, щоб долучитися до ініціативи';
  document.getElementById('apply-success-box').style.display = 'none';
  navigateTo('screen-apply');
}

async function handleApplySubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const btn = form.querySelector('button[type="submit"]');
  const errorBox = document.getElementById('apply-error-box');
  errorBox.style.display = 'none';

  if (isApprovedOrganizer(getCurrentUser())) {
    errorBox.textContent = 'Ви організатор і не можете подавати заявки на ініціативи.';
    errorBox.style.display = 'block';
    return;
  }

  const item = allInitiatives.find(i => i.id === selectedInitId);
  if (!item) {
    errorBox.textContent = 'Ініціативу не знайдено. Поверніться до каталогу й спробуйте ще раз.';
    errorBox.style.display = 'block';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Відправка...';

  try {
    await window.firebaseApply({
      initiative: item,
      name: document.getElementById('form-name').value.trim(),
      phone: document.getElementById('form-phone').value.trim(),
      email: document.getElementById('form-email').value.trim()
    });
    onApplied();
  } catch (err) {
    console.error('Помилка збереження заявки:', err);
    errorBox.textContent = err.code === 'permission-denied'
      ? 'Не вдалося подати заявку: ви вже подавали її на цю ініціативу або акаунт заблоковано.'
      : getFirebaseErrorMessage(err);
    errorBox.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Відправити заявку →';
  }
}

function onApplied() {
  document.getElementById("apply-form").style.display = "none";
  document.getElementById("apply-lead-text").style.display = "none";
  document.getElementById('apply-success-box').style.display = 'block';

  setTimeout(() => {
    navigateTo('screen-cabinet');
    switchCabTab('apps');
  }, 1500);
}

function toggleSaveCurrent() {
  if (savedFavIds.includes(selectedInitId)) savedFavIds = savedFavIds.filter(i => i !== selectedInitId);
  else savedFavIds.push(selectedInitId);

  localStorage.setItem('volo_favs', JSON.stringify(savedFavIds));
  updateSaveBtnState();
  renderSavedFullGrid();
  renderCabinetApps();
  if (document.getElementById('screen-map').classList.contains('active')) renderMapCards();
}

function updateSaveBtnState() {
  const btn = document.getElementById('d-save-btn');
  if (savedFavIds.includes(selectedInitId)) {
    btn.innerHTML = '❤️ Збережено';
    btn.style.borderColor = 'var(--primary)';
    btn.style.color = 'var(--primary)';
  } else {
    btn.innerHTML = '🔖 Зберегти';
    btn.style.borderColor = 'var(--dark)';
    btn.style.color = 'var(--dark)';
  }
}

// ==========================================
// ОСОБИСТИЙ КАБІНЕТ
// ==========================================
function switchCabTab(tab) {
  document.querySelectorAll('.cab-pane-view').forEach(p => p.style.display = 'none');
  document.querySelectorAll('.cab-nav-item').forEach(b => b.classList.remove('active'));

  const pane = document.getElementById('cab-pane-' + tab);
  if (pane) pane.style.display = 'block';
  const btn = document.getElementById('tab-btn-' + tab);
  if (btn) btn.classList.add('active');

  if (tab === 'org-initiatives') renderOrgInitiatives();
  if (tab === 'org-apps') renderOrgApplications();
}

function filterAppStatus(status) {
  currentAppFilter = status;
  document.querySelectorAll('#cab-pane-apps .toggle-cap-btn').forEach(b => b.classList.remove('active'));

  const ids = { 'all': 'filter-app-all', 'Очікує': 'filter-app-wait', 'Підтверджено': 'filter-app-conf', 'Завершено': 'filter-app-done' };
  if (ids[status]) document.getElementById(ids[status]).classList.add('active');
  renderCabinetApps();
}

async function cancelApplication(docId) {
  if (!confirm('Скасувати заявку?')) return;
  try {
    await window.firebaseCancelApplication(docId);
  } catch (e) {
    console.error(e);
    alert(getFirebaseErrorMessage(e));
  }
}

function renderCabinetApps() {
  const appList = document.getElementById('cab-my-apps-list');
  if (!appList) return;

  const withUa = userApplications.map(a => Object.assign({}, a, { statusUa: STATUS_UA[a.rawStatus] || 'Очікує' }));
  const filtered = withUa.filter(a => currentAppFilter === 'all' || a.statusUa === currentAppFilter);

  setText('cnt-app-all', withUa.length);
  setText('cnt-app-wait', withUa.filter(a => a.rawStatus === 'pending').length);
  setText('cnt-app-conf', withUa.filter(a => a.rawStatus === 'confirmed').length);
  setText('cnt-app-done', withUa.filter(a => a.rawStatus === 'completed').length);

  if (filtered.length === 0) {
    appList.innerHTML = '<p class="empty-state">Заявок поки немає. Знайдіть ініціативу на мапі й подайте заявку.</p>';
  } else {
    appList.innerHTML = filtered.map(app => {
      let badgeClass = 'status-wait';
      if (app.rawStatus === 'confirmed') badgeClass = 'status-confirmed';
      if (app.rawStatus === 'completed') badgeClass = 'status-done';
      if (app.rawStatus === 'rejected') badgeClass = 'status-rejected';
      const init = allInitiatives.find(i => i.id === app.initId);
      const img = init ? init.image : DEFAULT_IMG;

      return `
        <div style="background: white; border: 1px solid var(--gray-border); border-radius: var(--radius-md); padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
          <div style="display: flex; align-items: center; gap: 14px;">
            <img src="${esc(img)}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;" alt="">
            <div>
              <b style="font-size: 15px;">${esc(app.title)}</b>
              <div style="font-size: 12px; color: var(--gray-muted);">${esc(app.city)} • ${esc(isoToUa(app.deadline))}</div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="app-status-badge ${badgeClass}">${app.statusUa}</span>
            <button class="btn-outline" style="padding: 6px 14px; font-size: 12px;" onclick="openDetailView(${app.initId})">Детальніше</button>
            ${app.rawStatus === 'pending' ? `<button class="btn-outline" style="padding: 6px 14px; font-size: 12px; color: var(--primary); border-color: var(--primary);" onclick="cancelApplication('${esc(app.id)}')">Скасувати</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  const favPreview = document.getElementById('cab-saved-preview');
  if (favPreview) {
    const saved = initiatives.filter(i => savedFavIds.includes(i.id)).slice(0, 2);
    favPreview.innerHTML = saved.length === 0
      ? '<p style="color: var(--gray-muted); font-size: 13px;">Збережених ініціатив поки немає.</p>'
      : saved.map(item => `
        <div style="background: white; border: 1px solid var(--gray-border); border-radius: var(--radius-md); padding: 14px; display: flex; align-items: center; justify-content: space-between; cursor: pointer;" onclick="openDetailView(${item.id})">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="${esc(item.image)}" style="width: 44px; height: 44px; border-radius: 8px; object-fit: cover;" alt="">
            <div>
              <b style="font-size: 14px;">${esc(item.title)}</b>
              <div style="font-size: 11px; color: var(--gray-muted);">📍 ${esc(item.city)}</div>
            </div>
          </div>
          <span>❤️</span>
        </div>
      `).join('');
  }
}

function renderSavedFullGrid() {
  const grid = document.getElementById('favs-full-grid');
  if (!grid) return;
  const savedItems = initiatives.filter(i => savedFavIds.includes(i.id));

  setText('fav-count-lead', savedItems.length);

  grid.innerHTML = savedItems.map(item => `
    <div class="card-v">
      <img src="${esc(item.image)}" class="card-v-img" alt="">
      <div class="card-v-pad">
        <span class="tag-badge">${esc(item.category)}</span>
        <div class="card-v-title">${esc(item.title)}</div>
        <div style="font-size: 12px; color: var(--gray-muted);">📍 ${esc(item.city)} • 📅 ${esc(item.date)}</div>
        <button class="btn-coral" style="margin-top: 14px; width: 100%; justify-content: center;" onclick="openDetailView(${item.id})">Детальніше</button>
      </div>
    </div>
  `).join('');
}

function renderHistory() {
  const container = document.getElementById('history-items-list');
  if (!container) return;

  const done = userApplications.filter(a => a.rawStatus === 'completed');
  setText('st-done', done.length);
  setText('st-bonus', done.reduce((s, a) => s + a.bonusAmount, 0));

  if (done.length === 0) {
    container.innerHTML = '<p class="empty-state">Завершених участей поки немає.</p>';
    return;
  }

  container.innerHTML = done.map(h => {
    const init = allInitiatives.find(i => i.id === h.initId);
    const img = init ? init.image : DEFAULT_IMG;
    const feedback = h.rating
      ? `<div class="hist-rating">${starsHtml(h.rating)} <b>Оцінка організатора:</b> ${esc(h.ratingComment)}</div>`
      : '<div class="hist-rating hist-rating--wait">Оцінку організатор ще не виставив</div>';
    return `
      <div style="background: white; border: 1px solid var(--gray-border); border-radius: var(--radius-md); padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
        <div style="display: flex; align-items: flex-start; gap: 16px;">
          <img src="${esc(img)}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;" alt="">
          <div>
            <b style="font-size: 15px;">${esc(h.title)}</b>
            <div style="font-size: 12px; color: var(--gray-muted);">📍 ${esc(h.city)} • 📅 ${esc(isoToUa(h.deadline))}</div>
            <div style="font-size: 11px; color: #1d9255; font-weight: 700;">Статус: Завершено ✓</div>
            ${feedback}
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-weight: 900; font-size: 15px; color: var(--primary);">+${h.hours} год</div>
          <div style="font-size: 12px; color: var(--gray-muted);">${h.bonusAmount > 0 ? '+' + h.bonusAmount + ' бонусів' : 'бонуси очікують'}</div>
        </div>
      </div>
    `;
  }).join('');
}

// ==========================================
// РЕЄСТРАЦІЯ, АВТОРИЗАЦІЯ ТА ПРОФІЛЬ
// ==========================================
function showAuthMessage(type, message, isError = true) {
  const box = document.getElementById(type === 'register' ? 'register-message' : 'login-message');
  if (!box) return;
  box.textContent = message;
  box.style.display = 'block';
  box.style.color = isError ? '#b91c1c' : '#15803d';
  box.style.background = isError ? '#fef2f2' : '#f0fdf4';
}

function getFirebaseErrorMessage(error) {
  const code = error && error.code ? error.code : '';
  const messages = {
    'auth/email-already-in-use': 'Цей email уже зареєстрований. Увійдіть у свій акаунт.',
    'auth/invalid-email': 'Введіть коректну адресу електронної пошти.',
    'auth/weak-password': 'Пароль має містити щонайменше 6 символів.',
    'auth/invalid-credential': 'Неправильний email або пароль.',
    'auth/user-not-found': 'Акаунт із таким email не знайдено.',
    'auth/wrong-password': 'Неправильний пароль.',
    'auth/too-many-requests': 'Забагато спроб. Спробуйте пізніше.',
    'auth/network-request-failed': 'Немає з’єднання з інтернетом. Перевірте мережу.',
    'permission-denied': 'Недостатньо прав для цієї дії (або акаунт заблоковано).',
    'auth/popup-closed-by-user': 'Вікно входу Google було закрито.'
  };
  return messages[code] || (error && error.message) || 'Сталася невідома помилка. Перевірте консоль браузера.';
}

async function handleRegistration(e) {
  e.preventDefault();

  const form = e.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const roleInput = document.querySelector('input[name="role"]:checked');

  if (!roleInput) { showAuthMessage('register', 'Оберіть тип акаунта.'); return; }
  if (!window.firebaseRegister) { showAuthMessage('register', 'Firebase ще завантажується. Оновіть сторінку та спробуйте ще раз.'); return; }

  // Роль завжди «волонтер». Бажання стати організатором — лише запит, його схвалює адміністратор.
  const wantsOrg = roleInput.value === 'organizer';
  const profile = {
    name: document.getElementById('reg-name').value.trim(),
    surname: document.getElementById('reg-surname').value.trim(),
    email: document.getElementById('reg-email').value.trim(),
    phone: document.getElementById('reg-phone').value.trim(),
    city: document.getElementById('reg-city').value,
    bio: '',
    role: 'volunteer',
    organizerStatus: wantsOrg ? 'pending' : 'none',
    bonus: 0,
    lifetimeEarned: 0,
    hours: 0,
    banned: false
  };
  const password = document.getElementById('reg-password').value;

  button.disabled = true;
  button.textContent = 'Створення акаунта...';
  const box = document.getElementById('register-message');
  if (box) box.style.display = 'none';

  try {
    const savedProfile = await window.firebaseRegister(profile, password);
    setAuthenticatedUser(savedProfile);
    const note = document.getElementById('ref-invite-note');
    if (note) note.remove();
    showToast('🎁 Вітаємо! Вам нараховано 20 бонусів за реєстрацію');
    form.reset();
    navigateTo('screen-cabinet');
  } catch (error) {
    console.error('Помилка реєстрації:', error);
    showAuthMessage('register', getFirebaseErrorMessage(error));
  } finally {
    button.disabled = false;
    button.textContent = 'Зареєструватися →';
  }
}

async function handleLogin(e) {
  if (e) e.preventDefault();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const form = document.getElementById('login-form');
  const button = form ? form.querySelector('button[type="submit"]') : null;

  if (!window.firebaseLogin) { showAuthMessage('login', 'Firebase ще завантажується. Оновіть сторінку та спробуйте ще раз.'); return; }

  if (button) { button.disabled = true; button.textContent = 'Вхід...'; }
  const box = document.getElementById('login-message');
  if (box) box.style.display = 'none';

  try {
    const profile = await window.firebaseLogin(email, password);
    setAuthenticatedUser(profile);
    navigateTo('screen-cabinet');
  } catch (error) {
    console.error('Помилка входу:', error);
    showAuthMessage('login', getFirebaseErrorMessage(error));
  } finally {
    if (button) { button.disabled = false; button.textContent = 'Увійти →'; }
  }
}

async function handleGoogleLogin() {
  if (!window.firebaseGoogleLogin) { showAuthMessage('login', 'Firebase ще завантажується. Оновіть сторінку та спробуйте ще раз.'); return; }
  try {
    const result = await window.firebaseGoogleLogin();
    const justRegistered = !!(result && result.justRegistered);
    const profile = Object.assign({}, result);
    delete profile.justRegistered;
    setAuthenticatedUser(profile);
    if (justRegistered) showToast('🎁 Вітаємо! Вам нараховано 20 бонусів за реєстрацію');
    navigateTo('screen-cabinet');
  } catch (error) {
    console.error('Помилка входу через Google:', error);
    showAuthMessage('login', getFirebaseErrorMessage(error));
  }
}

async function handlePasswordReset(emailOverride) {
  const fromSettings = typeof emailOverride === 'string' && emailOverride.trim() !== '';
  const email = (fromSettings ? emailOverride : document.getElementById('login-email').value).trim();

  if (!email) {
    showAuthMessage('login', 'Спочатку введіть email, на який надіслати посилання для відновлення пароля.');
    return;
  }
  try {
    await window.firebaseResetPassword(email);
    if (fromSettings) alert('Посилання для зміни пароля надіслано на вашу пошту.');
    else showAuthMessage('login', 'Посилання для відновлення пароля надіслано на вашу пошту.', false);
  } catch (error) {
    console.error('Помилка відновлення пароля:', error);
    if (fromSettings) alert(getFirebaseErrorMessage(error));
    else showAuthMessage('login', getFirebaseErrorMessage(error));
  }
}

async function handleLogout() {
  try {
    await window.firebaseLogout();
    setAuthenticatedUser(null);
    navigateTo('screen-home');
  } catch (error) {
    console.error('Помилка виходу:', error);
    alert(getFirebaseErrorMessage(error));
  }
}

async function saveProfileSettings(e) {
  e.preventDefault();
  const user = getCurrentUser();
  if (!user || !window.firebaseSaveProfile) { alert('Спочатку увійдіть у свій акаунт.'); return; }

  const updated = {
    name: document.getElementById('set-name').value.trim(),
    surname: document.getElementById('set-surname').value.trim(),
    city: document.getElementById('set-city').value.trim(),
    bio: document.getElementById('set-bio').value.trim(),
    phone: document.getElementById('set-phone').value.trim()
  };

  const button = e.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Збереження...';

  try {
    const saved = await window.firebaseSaveProfile(updated);
    setAuthenticatedUser(Object.assign({}, user, saved));   // зберігаємо бонуси й роль із поточного профілю

    const box = document.getElementById('settings-success-box');
    box.textContent = 'Профіль успішно збережено!';
    box.style.display = 'block';
    setTimeout(() => box.style.display = 'none', 3000);
  } catch (error) {
    console.error('Помилка збереження профілю:', error);
    alert(getFirebaseErrorMessage(error));
  } finally {
    button.disabled = false;
    button.textContent = 'Зберегти зміни';
  }
}

// ==========================================
// КОНТАКТНА ФОРМА ТА МОДАЛЬНІ ВІКНА
// ==========================================
function openHowItWorksModal() { document.getElementById('modalHowItWorks').classList.add('open'); }
function closeHowItWorksModal() { document.getElementById('modalHowItWorks').classList.remove('open'); }
function openSponsorModal() { document.getElementById('modalSponsor').classList.add('open'); }
function closeSponsorModal() { document.getElementById('modalSponsor').classList.remove('open'); }

// ==========================================
// ЗВЕРНЕННЯ: зв'язок, заявка спонсора, підписка
// Зберігаються в базі й видно в адмін-панелі (вкладка «Звернення»).
// Обов'язково вказується email або телефон, щоб можна було зв'язатися.
// ==========================================
const SITE_EMAIL = 'volomapp@gmail.com';

function looksLikeEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()); }
function looksLikePhone(v) {
  const t = String(v || '').trim();
  const digits = t.replace(/\D/g, '');
  return /^[+\d\s()\-]+$/.test(t) && digits.length >= 9 && digits.length <= 15;
}
function isValidContact(v) { return looksLikeEmail(v) || looksLikePhone(v); }

function isHoneypotFilled(form) {
  const hp = form.querySelector('input[name="website"]');
  return !!(hp && hp.value.trim());
}

async function submitSiteMessage(payload) {
  if (!window.firebaseSaveMessage) throw new Error('Firebase ще завантажується');
  await window.firebaseSaveMessage(payload);
}

async function runSiteSubmit(form, payload, okLabel, after) {
  const btn = form.querySelector('button[type="submit"]');
  const og = btn.innerText;

  if (isHoneypotFilled(form)) {            // бот: вдаємо успіх, нічого не зберігаємо
    form.reset(); if (after) after();
    return;
  }
  btn.disabled = true;
  btn.innerText = 'Надсилання...';
  try {
    await submitSiteMessage(payload);
    btn.innerText = okLabel;
    btn.style.background = 'var(--badge-green-text)';
    showToast('✅ Дякуємо! Ми отримали ваше звернення і зв’яжемося з вами');
    setTimeout(() => {
      form.reset();
      btn.disabled = false;
      btn.innerText = og;
      btn.style.background = '';
      if (after) after();
    }, 2500);
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    btn.innerText = og;
    showToast('❌ Не вдалося надіслати. Спробуйте ще раз або напишіть на ' + SITE_EMAIL);
  }
}

function fv(form, key) {
  const el = form.querySelector(`[data-f="${key}"]`);
  return el ? el.value.trim() : '';
}

function handleContactSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const name = fv(form, 'name');
  const email = fv(form, 'email');
  const phone = fv(form, 'phone');
  const subject = fv(form, 'subject');
  const message = fv(form, 'message');

  if (!email && !phone) { showToast('Вкажіть email або телефон, щоб ми могли з вами зв’язатися'); return; }
  if (email && !looksLikeEmail(email)) { showToast('Перевірте email: він виглядає неправильно'); return; }
  if (phone && !looksLikePhone(phone)) { showToast('Перевірте телефон: вкажіть номер у форматі +380...'); return; }

  runSiteSubmit(form, {
    type: 'contact', name, org: '', contact: phone || email, email, subject, message
  }, 'Надіслано ✓');
}

function handleSponsorSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const org = fv(form, 'org');
  const person = fv(form, 'person');
  const contact = fv(form, 'contact');
  const format = fv(form, 'format');

  if (!isValidContact(contact)) { showToast('Вкажіть коректний телефон або email для зв’язку'); return; }

  runSiteSubmit(form, {
    type: 'sponsor', name: person, org, contact, email: looksLikeEmail(contact) ? contact : '', subject: format, message: ''
  }, 'Запит надіслано ✓', closeSponsorModal);
}

async function handleNewsletterSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const input = form.querySelector('input[type="email"]');
  const btn = form.querySelector('button');
  const email = input.value.trim();
  if (!looksLikeEmail(email)) { showToast('Введіть коректний email'); return; }
  if (isHoneypotFilled(form)) { form.reset(); return; }
  btn.disabled = true;
  try {
    await submitSiteMessage({ type: 'subscribe', name: '', org: '', contact: email, email, subject: 'Підписка на новини', message: '' });
    showToast('✅ Дякуємо! Ви підписані на новини');
    form.reset();
  } catch (err) {
    console.error(err);
    showToast('❌ Не вдалося підписатися. Спробуйте пізніше.');
  } finally {
    btn.disabled = false;
  }
}

// Замінює будь-який старий email @volomap.ua на SITE_EMAIL у тексті й посиланнях
function replaceOldEmails() {
  const re = /[A-Za-z0-9._%+-]+@volomap\.ua/gi;
  document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
    if (re.test(a.getAttribute('href'))) a.setAttribute('href', 'mailto:' + SITE_EMAIL);
    re.lastIndex = 0;
  });
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n => { if (re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, SITE_EMAIL); re.lastIndex = 0; });
}

// Єдина адреса для зв'язку, поля форм, захисне приховане поле від ботів
function initContactForms() {
  replaceOldEmails();

  // картка «Email» на сторінці контактів
  document.querySelectorAll('.contact-info-card b').forEach(b => {
    if (b.textContent.indexOf('@') !== -1) {
      b.innerHTML = `<a href="mailto:${SITE_EMAIL}" style="color: inherit;">${SITE_EMAIL}</a>`;
    }
  });

  // сторінка «Про нас»: рядок із поштою під вступним текстом
  const aboutIntro = document.querySelector('#screen-about .about-top-grid p');
  if (aboutIntro && !document.getElementById('about-contact')) {
    const p = document.createElement('p');
    p.id = 'about-contact';
    p.className = 'about-contact';
    p.innerHTML = `✉️ Пишіть нам: <a href="mailto:${SITE_EMAIL}">${SITE_EMAIL}</a>`;
    aboutIntro.insertAdjacentElement('afterend', p);
  }

  // футер
  const links = document.querySelector('.footer-links');
  if (links && !links.querySelector('.footer-mail')) {
    const a = document.createElement('a');
    a.className = 'footer-mail';
    a.href = 'mailto:' + SITE_EMAIL;
    a.textContent = SITE_EMAIL;
    links.appendChild(a);
  }

  // форма «Зв'язатися з нами»: ім'я, email, [телефон], тема, повідомлення
  const cf = document.querySelector('#screen-contact form');
  if (cf && !cf.querySelector('[data-f="name"]')) {
    const f = cf.querySelectorAll('input, select, textarea');
    f[0].dataset.f = 'name';
    f[1].dataset.f = 'email';
    f[2].dataset.f = 'subject';
    f[3].dataset.f = 'message';
    f[1].required = false;                      // достатньо email АБО телефону
    f[1].placeholder = 'Введіть email';
    const emailGroup = f[1].closest('.form-group-item');
    if (emailGroup) {
      emailGroup.querySelector('label').textContent = 'Email (або телефон нижче) *';
      const phoneGroup = document.createElement('div');
      phoneGroup.className = 'form-group-item';
      phoneGroup.innerHTML = '<label>Телефон (або email вище) *</label><input type="text" class="input-volo" data-f="phone" placeholder="+380 (__) ___-__-__">';
      emailGroup.insertAdjacentElement('afterend', phoneGroup);
    }
  }

  // заявка спонсора: компанія, контактна особа, телефон або email, формат
  const sf = document.querySelector('#modalSponsor form');
  if (sf && !sf.querySelector('[data-f="org"]')) {
    const f = sf.querySelectorAll('input, select, textarea');
    f[0].dataset.f = 'org';
    f[1].dataset.f = 'person';
    f[2].dataset.f = 'contact';
    f[3].dataset.f = 'format';
  }

  ['#screen-contact form', '#modalSponsor form', '.newsletter__form'].forEach(sel => {
    const form = document.querySelector(sel);
    if (form && !form.querySelector('input[name="website"]')) {
      const wrap = document.createElement('div');
      wrap.className = 'hp-wrap';
      wrap.setAttribute('aria-hidden', 'true');
      wrap.innerHTML = '<input type="text" name="website" class="hp-field" tabindex="-1" autocomplete="off">';
      form.appendChild(wrap);
    }
  });

  const nf = document.querySelector('.newsletter__form');
  if (nf) nf.onsubmit = handleNewsletterSubmit;
}

init();


// ==========================================
// АВАТАРКА ПРОФІЛЮ
// ==========================================
function resizeImageToDataUrl(file, size) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не вдалося прочитати зображення')); };
    img.src = url;
  });
}

async function saveAvatar(dataUrl) {
  const user = getCurrentUser();
  if (!user || !window.firebaseSaveAvatar) { alert('Спочатку увійдіть у свій акаунт.'); return; }
  try {
    await window.firebaseSaveAvatar(dataUrl);
    setAuthenticatedUser(Object.assign({}, user, { avatar: dataUrl }));
  } catch (err) {
    console.error('Помилка збереження аватарки:', err);
    alert('Не вдалося зберегти фото. Перевірте правила Firestore.');
  }
}

async function pickAvatar(input) {
  const file = input.files && input.files[0];
  input.value = '';
  if (!file) return;
  if (!/^image\//.test(file.type)) { alert('Оберіть файл із зображенням (JPG, PNG, WebP).'); return; }
  if (file.size > 15 * 1024 * 1024) { alert('Файл завеликий (максимум 15 МБ).'); return; }
  try {
    await saveAvatar(await resizeImageToDataUrl(file, 256));
  } catch (err) { alert(err.message); }
}

async function removeAvatar() {
  if (!getCurrentUser() || !getCurrentUser().avatar) return;
  await saveAvatar('');
}


// ==========================================
// МОБІЛЬНЕ МЕНЮ
// ==========================================
function toggleMobileNav(force) {
  const header = document.querySelector('header');
  const btn = document.getElementById('nav-toggle');
  if (!header || !btn) return;
  const open = typeof force === 'boolean' ? force : !header.classList.contains('nav-open');
  header.classList.toggle('nav-open', open);
  btn.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (e) => {
  const header = document.querySelector('header');
  if (!header || !header.classList.contains('nav-open')) return;
  if (e.target.closest('#main-nav a, .brand-logo, .btn-header-vol') || !e.target.closest('header')) toggleMobileNav(false);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleMobileNav(false); });
window.addEventListener('resize', () => { if (window.innerWidth > 900) toggleMobileNav(false); });
