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
    coords: (Array.isArray(x.coords) && x.coords.length === 2) ? x.coords : null,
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
    appliedAt: (a.appliedAt && a.appliedAt.seconds) ? a.appliedAt.seconds : Date.now() / 1000
  })).sort((a, b) => b.appliedAt - a.appliedAt);

  renderCabinetApps();
  renderHistory();
  updateApplyButton();
}

function setOrgData(inits, apps) {
  volunteerApplications = apps.map(a => ({
    docId: a.docId,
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
  const user = getCurrentUser();
  if (!user) {
    alert('Увійдіть в акаунт, щоб обміняти бонуси.');
    navigateTo('screen-login');
    return;
  }
  if (!btn.dataset.defaultText) btn.dataset.defaultText = btn.innerText;
  const defaultText = btn.dataset.defaultText;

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
  try {
    const res = await window.firebaseRedeem(id);
    flash('Обміняно ✓', 'var(--badge-green-text)');
    if (res && res.code) alert(`${title}\nВаш код знижки: ${res.code}\nПокажіть його партнеру.`);
  } catch (err) {
    console.error(err);
    flash('Помилка обміну', '#e65135');
  }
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
    active: x.active !== false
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

function copyReferralLink(btn) {
  const user = getCurrentUser() || {};
  const refLink = `https://volomap.ua/ref/${encodeURIComponent(user.uid || 'guest')}`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(refLink);
  } else {
    const ta = document.createElement('textarea');
    ta.value = refLink;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  if (!btn.dataset.defaultText) btn.dataset.defaultText = btn.innerText;
  const ogText = btn.dataset.defaultText;
  btn.innerText = "Скопійовано ✓";
  btn.style.borderColor = "var(--badge-green-text)";
  btn.style.color = "var(--badge-green-text)";
  setTimeout(() => {
    btn.innerText = ogText;
    btn.style.borderColor = "";
    btn.style.color = "";
  }, 2500);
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
  setText('cab-sidebar-avatar', initials);
  setText('settings-avatar', initials);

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
      actions = `<button class="btn-coral" style="padding: 6px 14px; font-size: 12px;" onclick="completeApplication('${id}')">Завершити участь</button>`;
    } else if (app.status === 'completed') {
      actions = `<small>${app.hours} год • ${app.bonusAwarded ? 'бонус нараховано' : 'бонус очікує'}</small>`;
    }
    return `
      <div style="background: white; border: 1px solid var(--gray-border); border-radius: var(--radius-md); padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
        <div>
          <b style="font-size: 15px; display: block; margin-bottom: 2px;">${esc(app.volName)}</b>
          <div style="font-size: 12px; color: var(--gray-muted); margin-bottom: 6px;">📞 ${esc(app.volPhone)}</div>
          <div style="font-size: 13px; font-weight: 700; color: var(--dark);">🎯 ${esc(app.initTitle)}</div>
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

async function completeApplication(docId) {
  const raw = prompt('Скільки годин відпрацював волонтер? (від 0.5 до 8)');
  if (raw === null) return;
  const hours = Number(String(raw).replace(',', '.'));
  if (!Number.isFinite(hours) || hours <= 0 || hours > 8) {
    alert('Введіть число від 0.5 до 8.');
    return;
  }
  try {
    await window.firebaseUpdateApplication(docId, { status: 'completed', hours });
  } catch (e) {
    console.error(e);
    alert(getFirebaseErrorMessage(e));
  }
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
    return `
      <div style="background: white; border: 1px solid var(--gray-border); border-radius: var(--radius-md); padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
        <div style="display: flex; align-items: center; gap: 16px;">
          <img src="${esc(img)}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;" alt="">
          <div>
            <b style="font-size: 15px;">${esc(h.title)}</b>
            <div style="font-size: 12px; color: var(--gray-muted);">📍 ${esc(h.city)} • 📅 ${esc(isoToUa(h.deadline))}</div>
            <div style="font-size: 11px; color: #1d9255; font-weight: 700;">Статус: Завершено ✓</div>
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
    const profile = await window.firebaseGoogleLogin();
    setAuthenticatedUser(profile);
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
function handleContactSubmit(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  const ogText = btn.innerText;
  btn.innerText = "Надіслано ✓";
  btn.style.background = "var(--badge-green-text)";
  setTimeout(() => {
    e.target.reset();
    btn.innerText = ogText;
    btn.style.background = "var(--primary)";
  }, 3000);
}

function openHowItWorksModal() { document.getElementById('modalHowItWorks').classList.add('open'); }
function closeHowItWorksModal() { document.getElementById('modalHowItWorks').classList.remove('open'); }
function openSponsorModal() { document.getElementById('modalSponsor').classList.add('open'); }
function closeSponsorModal() { document.getElementById('modalSponsor').classList.remove('open'); }

function handleSponsorSubmit(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.innerText = "Запит надіслано ✓";
  btn.style.background = "var(--badge-green-text)";
  setTimeout(() => {
    closeSponsorModal();
    btn.innerText = "Надіслати запит →";
    btn.style.background = "var(--primary)";
    e.target.reset();
  }, 2000);
}

init();
