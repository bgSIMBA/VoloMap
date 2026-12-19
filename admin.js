// admin.js — логіка адмін-панелі VOLOMAP
import { auth, db } from "./firebase-config.js";
import {
  signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";
import {
  collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch,
  increment, serverTimestamp, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";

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

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const MULT = { 'Легко': 1, 'Середньо': 1.5, 'Складно': 2 };
const STATUS_UA = { pending: 'Очікує', confirmed: 'Підтверджено', completed: 'Завершено', rejected: 'Відхилено' };

let users = [];
let apps = [];

// ------------------------------------------------------------------
// Вхід / вихід
// ------------------------------------------------------------------
async function checkAdmin(user) {
  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    if (snap.exists()) return { ok: true };
    return {
      ok: false,
      reason: `Ви увійшли як ${user.email}. Документ admins/${user.uid} не знайдено. ` +
              `Перевірте, що ID документа в колекції admins збігається з вашим UID: ${user.uid}`
    };
  } catch (e) {
    return {
      ok: false,
      reason: `Не вдалося прочитати колекцію admins (${e.code || e.message}). ` +
              `Ваш UID: ${user.uid}. Найімовірніше, правила Firestore не опубліковані або блокують читання.`
    };
  }
}

function showMsg(text) {
  const b = $('a-msg');
  b.textContent = text;
  b.style.display = 'block';
}

$('admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('a-msg').style.display = 'none';
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, $('a-email').value.trim(), $('a-pass').value);
  } catch (err) {
    console.error(err);
    showMsg('Неправильний email або пароль (' + (err.code || err.message) + ').');
    return;
  }
  const res = await checkAdmin(cred.user);
  if (!res.ok) {
    showMsg(res.reason);
    console.warn(res.reason);
  }
});

$('a-logout').onclick = () => signOut(auth);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    stopWatching();
    $('admin-login').style.display = 'block';
    $('admin-panel').style.display = 'none';
    return;
  }
  const res = await checkAdmin(user);
  if (res.ok) {
    $('admin-login').style.display = 'none';
    $('admin-panel').style.display = 'block';
    setupPhotoPreview('ai-');
    setupPhotoPreview('as-', 400);          // логотипи спонсорів — менший розмір
    startWatching();                         // живі оновлення: users, applications, initiatives
  } else {
    stopWatching();
    $('admin-login').style.display = 'block';
    $('admin-panel').style.display = 'none';
    showMsg(res.reason);
  }
});

// ------------------------------------------------------------------
// Живі оновлення (без перезавантаження сторінки)
// ------------------------------------------------------------------
let unsubs = [];

function watchError(bodyId, cols, what, err) {
  console.error(what, err);
  $(bodyId).innerHTML = `<tr><td colspan="${cols}" style="padding:24px; color:#b91c1c;">Не вдалося завантажити ${what}: ${esc(err.code || err.message)}. Перевірте правила Firestore.</td></tr>`;
}

function startWatching() {
  stopWatching();
  unsubs.push(onSnapshot(collection(db, "users"), (snap) => {
    users = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    renderUsers();
  }, (err) => watchError('users-body', 5, 'користувачів', err)));

  unsubs.push(onSnapshot(collection(db, "applications"), (snap) => {
    apps = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => ((b.appliedAt && b.appliedAt.seconds) || 0) - ((a.appliedAt && a.appliedAt.seconds) || 0));
    renderApps();
  }, (err) => watchError('apps-body', 7, 'заявки', err)));

  unsubs.push(onSnapshot(collection(db, "initiatives"), (snap) => {
    allInits = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.deadline || '').localeCompare(String(a.deadline || '')));
    renderInitiatives();
  }, (err) => watchError('inits-body', 7, 'ініціативи', err)));

  unsubs.push(onSnapshot(collection(db, "discounts"), (snap) => {
    allDiscounts = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (Number(a.cost) || 0) - (Number(b.cost) || 0));
    renderDiscounts();
  }, (err) => watchError('discs-body', 6, 'знижки', err)));

  unsubs.push(onSnapshot(collection(db, "sponsors"), (snap) => {
    allSponsors = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => ((Number(a.order) || 0) - (Number(b.order) || 0)) || String(a.name || '').localeCompare(String(b.name || ''), 'uk'));
    renderSponsors();
  }, (err) => watchError('sponsors-body', 6, 'спонсорів', err)));

  unsubs.push(onSnapshot(doc(db, "stats", "rockets"), (d) => {
    $('stat-rockets').textContent = ((d.exists() && Number(d.data().count)) || 0).toLocaleString('uk-UA');
  }, (err) => { $('stat-rockets').textContent = '—'; console.error(err); }));

  unsubs.push(onSnapshot(collection(db, "teamStats"), (snap) => {
    const names = { angelina: 'Борецька Ангеліна', dariia: 'Вертепна Дарія', valentyn: 'Опря Валентин', vladyslav: 'Рибка Владислав' };
    const c = {}; snap.forEach(d => { c[d.id] = Number(d.data().count) || 0; });
    $('stat-team-body').innerHTML = Object.keys(names).map(k =>
      `<tr><td>${esc(names[k])}</td><td><b>${c[k] || 0}</b></td></tr>`).join('');
  }, (err) => console.error(err)));

  unsubs.push(onSnapshot(collection(db, "messages"), (snap) => {
    allMessages = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
    renderMessages();
  }, (err) => watchError('messages-body', 7, 'звернення', err)));
}

function stopWatching() {
  unsubs.forEach(u => u());
  unsubs = [];
}

// ------------------------------------------------------------------
// Вкладки
// ------------------------------------------------------------------
document.querySelectorAll('.admin-tabs button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-tabs button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ['users', 'apps', 'discounts', 'promocodes', 'sponsors', 'messages', 'stats', 'tools'].forEach(t => {
      $('pane-' + t).style.display = (t === btn.dataset.tab) ? 'block' : 'none';
    });
  });
});

// ------------------------------------------------------------------
// Користувачі
// ------------------------------------------------------------------
async function loadUsers() {
  try {
    const snap = await getDocs(collection(db, "users"));
    users = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    renderUsers();
  } catch (e) {
    console.error(e);
    $('users-body').innerHTML = `<tr><td colspan="5" style="padding:24px; color:#b91c1c;">Не вдалося завантажити користувачів: ${esc(e.code || e.message)}. Перевірте правила Firestore.</td></tr>`;
  }
}

function isPendingOrg(u) {
  // враховуємо й старі акаунти, де role='organizer' без схвалення
  return u.organizerStatus === 'pending' || (u.role === 'organizer' && u.organizerStatus !== 'approved');
}
function isRealOrg(u) {
  return u.role === 'organizer' && u.organizerStatus === 'approved';
}

function hasData(u) { return !!(u.email || u.name || u.surname); }

function renderUsers() {
  const q = $('a-search').value.toLowerCase().trim();
  const f = $('a-filter').value;
  const me = auth.currentUser ? auth.currentUser.uid : '';

  const emptyCount = users.filter(u => !hasData(u) && u.uid !== me).length;
  const cleanBtn = $('a-clean');
  cleanBtn.textContent = `🧹 Видалити порожні профілі (${emptyCount})`;
  cleanBtn.disabled = emptyCount === 0;

  const list = users.filter(u => {
    const text = `${u.name || ''} ${u.surname || ''} ${u.email || ''} ${u.uid}`.toLowerCase();
    if (q && !text.includes(q)) return false;
    if (f === 'pending') return isPendingOrg(u);
    if (f === 'organizer') return isRealOrg(u);
    if (f === 'volunteer') return !isRealOrg(u);
    if (f === 'banned') return u.banned === true;
    if (f === 'empty') return !hasData(u);
    return true;
  }).sort((a, b) => {
    // спочатку профілі з даними (за іменем), порожні — в кінець
    if (hasData(a) !== hasData(b)) return hasData(a) ? -1 : 1;
    return `${a.name || ''} ${a.surname || ''}`.localeCompare(`${b.name || ''} ${b.surname || ''}`, 'uk');
  });

  $('users-body').innerHTML = list.map(u => {
    const empty = !hasData(u);
    const nameCell = empty
      ? `<b style="color: var(--gray-muted);">Профіль без даних</b><br><small>UID: ${esc(u.uid)}</small>`
      : `<b>${esc(u.name)} ${esc(u.surname)}</b><br><small>${esc(u.email)}</small>`;
    return `
    <tr class="${u.banned ? 'banned' : ''}">
      <td>${nameCell}</td>
      <td>${isRealOrg(u) ? 'Організатор' : 'Волонтер'}${isPendingOrg(u) ? ' <span class="app-status-badge status-wait">чекає схвалення</span>' : ''}${u.banned ? ' <span class="app-status-badge status-done">заблокований</span>' : ''}</td>
      <td><b>${Number(u.bonus) || 0}</b><br><small>всього: ${Number(u.lifetimeEarned) || 0}</small></td>
      <td>${Number(u.hours) || 0}</td>
      <td>
        ${empty ? '' : `<button class="btn-outline" data-a="bonus" data-id="${esc(u.uid)}">± Бонуси</button>`}
        ${isPendingOrg(u) ? `<button class="btn-coral" data-a="approve" data-id="${esc(u.uid)}">Схвалити організатора</button>` : ''}
        ${empty ? '' : (isRealOrg(u)
          ? `<button class="btn-outline" data-a="tovol" data-id="${esc(u.uid)}">→ Волонтер</button>`
          : (isPendingOrg(u) ? '' : `<button class="btn-outline" data-a="toorg" data-id="${esc(u.uid)}">→ Організатор</button>`))}
        ${empty ? '' : `<button class="btn-outline" data-a="ban" data-id="${esc(u.uid)}">${u.banned ? 'Розблокувати' : 'Заблокувати'}</button>`}
        ${u.uid === me ? '' : `<button class="btn-outline" data-a="delete" data-id="${esc(u.uid)}">Видалити профіль</button>`}
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="5" style="text-align:center; padding:24px;">Нікого не знайдено</td></tr>';
}

$('a-search').oninput = renderUsers;
$('a-filter').onchange = renderUsers;

$('users-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-a]');
  if (!btn) return;
  const u = users.find(x => x.uid === btn.dataset.id);
  if (!u) return;
  const ref = doc(db, "users", u.uid);
  const stamp = { updatedAt: serverTimestamp() };

  try {
    switch (btn.dataset.a) {
      case 'bonus':
        await adjustBonus(u);
        return;
      case 'delete': {
        const label = hasData(u) ? `${u.name || ''} ${u.surname || ''} (${u.email || ''})`.trim() : `UID ${u.uid}`;
        if (!confirm(`Видалити профіль ${label} із бази?\n\nУвага: обліковий запис для входу (Authentication) цим НЕ видаляється. Видаліть його окремо у Firebase Console → Authentication, інакше при вході профіль створиться знову.`)) return;
        await deleteDoc(doc(db, "users", u.uid));
        return;
      }
      case 'approve':
      case 'toorg':
        await updateDoc(ref, { role: 'organizer', organizerStatus: 'approved', ...stamp });
        break;
      case 'tovol':
        await updateDoc(ref, { role: 'volunteer', organizerStatus: 'none', ...stamp });
        break;
      case 'ban':
        if (!confirm(`${u.banned ? 'Розблокувати' : 'Заблокувати'} ${u.email}?`)) return;
        await updateDoc(ref, { banned: !u.banned, ...stamp });
        break;
    }
    await loadUsers();
  } catch (err) {
    console.error(err);
    alert('Помилка: ' + err.message);
  }
});

async function adjustBonus(u) {
  const raw = prompt(`Скільки бонусів додати (+) або забрати (−) у ${u.name} ${u.surname}?\nПоточний баланс: ${u.bonus ?? 0}\n\nПриклад: 50 або -30`);
  if (raw === null) return;
  const delta = parseInt(raw, 10);
  if (!Number.isFinite(delta) || delta === 0) { alert('Введіть ціле число, наприклад 50 або -30'); return; }
  if ((u.bonus ?? 0) + delta < 0) { alert("Баланс не може бути від'ємним."); return; }

  const reason = (prompt("Причина (обов'язково):") || '').trim();
  if (!reason) { alert("Причина обов'язкова."); return; }

  const b = writeBatch(db);
  b.update(doc(db, "users", u.uid), {
    bonus: increment(delta),
    ...(delta > 0 ? { lifetimeEarned: increment(delta) } : {}),
    updatedAt: serverTimestamp()
  });
  b.set(doc(collection(db, "bonusTransactions")), {
    userId: u.uid, amount: delta, type: 'admin_adjust', reason,
    by: auth.currentUser.uid, createdAt: serverTimestamp()
  });
  await b.commit();
  await loadUsers();
}

// ------------------------------------------------------------------
// Заявки та бонуси
// ------------------------------------------------------------------
async function loadApps() {
  try {
    const snap = await getDocs(collection(db, "applications"));
    apps = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => ((b.appliedAt && b.appliedAt.seconds) || 0) - ((a.appliedAt && a.appliedAt.seconds) || 0));
    renderApps();
  } catch (e) {
    console.error(e);
    $('apps-body').innerHTML = `<tr><td colspan="7" style="padding:24px; color:#b91c1c;">Не вдалося завантажити заявки: ${esc(e.code || e.message)}. Перевірте правила Firestore.</td></tr>`;
  }
}

function renderApps() {
  const f = $('apps-filter').value;
  const list = apps.filter(a => {
    if (f === 'all') return true;
    if (f === 'unawarded') return a.status === 'completed' && !a.bonusAwarded;
    return a.status === f;
  });

  $('apps-body').innerHTML = list.map(a => {
    const id = esc(a.id);
    let actions = '';
    if (a.status === 'pending') {
      actions = `<button class="btn-coral" data-a="confirm" data-id="${id}">Підтвердити</button>
                 <button class="btn-outline" data-a="reject" data-id="${id}">Відхилити</button>`;
    } else if (a.status === 'confirmed') {
      actions = `<button class="btn-coral" data-a="complete" data-id="${id}">Завершити</button>`;
    } else if (a.status === 'completed' && !a.bonusAwarded) {
      actions = `<button class="btn-coral" data-a="award" data-id="${id}">Нарахувати бонус</button>`;
    }
    if (a.rating) {
      actions += ` <button class="btn-outline" data-a="unrate" data-id="${id}">Прибрати з рейтингу</button>`;
    }
    return `<tr>
      <td><b>${esc(a.volunteerName)}</b><br><small>${esc(a.volunteerPhone)}</small></td>
      <td>${esc(a.initiativeTitle)}</td>
      <td>${STATUS_UA[a.status] || esc(a.status)}</td>
      <td>${Number(a.hours) || 0}</td>
      <td>${a.bonusAwarded ? '+' + (a.bonusAmount || 0) : '—'}</td>
      <td>${a.rating ? `<span title="${esc(a.ratingComment)}">★ ${esc(a.rating)}</span><br><small>${esc(String(a.ratingComment || '').slice(0, 60))}</small>` : '—'}</td>
      <td>${actions}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="7" style="text-align:center; padding:24px;">Заявок немає</td></tr>';
}

$('apps-filter').onchange = renderApps;

function calcBonus(initiative, hours) {
  if (initiative && initiative.format === 'Онлайн') return 30;
  return Math.round(hours * 10 * (MULT[initiative && initiative.difficulty] || 1));
}

async function awardApplication(a) {
  if (a.bonusAwarded) { alert('Бонус уже нараховано.'); return; }

  // складність і формат беремо з ініціативи, а не із заявки (заявку міг підробити користувач)
  const initSnap = await getDoc(doc(db, "initiatives", String(a.initiativeId)));
  const init = initSnap.exists() ? initSnap.data() : null;
  const hours = Math.min(Number(a.hours) || 0, 8);
  const amount = calcBonus(init, hours);

  if (amount <= 0) { alert('Нуль бонусів. Перевірте, що вказано години.'); return; }
  if (!confirm(`Нарахувати ${amount} бонусів користувачу ${a.volunteerName} за ${hours} год?`)) return;

  const b = writeBatch(db);
  b.update(doc(db, "applications", a.id), { bonusAwarded: true, bonusAmount: amount });
  b.update(doc(db, "users", a.userId), {
    bonus: increment(amount),
    lifetimeEarned: increment(amount),
    hours: increment(hours),
    updatedAt: serverTimestamp()
  });
  b.set(doc(collection(db, "bonusTransactions")), {
    userId: a.userId, amount, type: 'participation',
    reason: `Участь: ${a.initiativeTitle} (${hours} год)`,
    by: auth.currentUser.uid, createdAt: serverTimestamp()
  });
  await b.commit();
}

$('apps-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-a]');
  if (!btn) return;
  const a = apps.find(x => x.id === btn.dataset.id);
  if (!a) return;
  const ref = doc(db, "applications", a.id);

  try {
    switch (btn.dataset.a) {
      case 'confirm': await updateDoc(ref, { status: 'confirmed' }); break;
      case 'reject': await updateDoc(ref, { status: 'rejected' }); break;
      case 'complete': {
        const raw = prompt('Скільки годин відпрацював волонтер? (від 0.5 до 8)');
        if (raw === null) return;
        const hours = Number(String(raw).replace(',', '.'));
        if (!Number.isFinite(hours) || hours <= 0 || hours > 8) { alert('Введіть число від 0.5 до 8.'); return; }
        await updateDoc(ref, { status: 'completed', hours });
        break;
      }
      case 'award': await awardApplication(a); break;
      case 'unrate':
        if (!confirm('Прибрати цього волонтера з публічного рейтингу за цю участь?\n(Коментар і оцінка в заявці збережуться.)')) return;
        await deleteDoc(doc(db, "reviews", a.id));
        break;
    }
    await loadApps();
    await loadUsers();
  } catch (err) {
    console.error(err);
    alert('Помилка: ' + err.message);
  }
});

// ------------------------------------------------------------------
// Демо-ініціативи (разовий запуск)
// ------------------------------------------------------------------
function isoInDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEMO = [
  { id: 1, title: "Допомога сім'ям з дітьми у Вінниці", category: "Збір речей", city: "Вінниця", format: "Офлайн", days: 3, difficulty: "Легко", image: "photo_2026-11-05_21-09-44.jpg", address: "м. Вінниця, вул. Соборна, 25", coords: [49.232, 28.468] },
  { id: 2, title: "Психологічна підтримка для постраждалих", category: "Психологічна підтримка", city: "Онлайн", format: "Онлайн", days: 5, difficulty: "Середньо", image: "photo_2026-11-05_21-09-47.jpg", address: "Дистанційно (Zoom / Meet)", coords: null },
  { id: 3, title: "Збір продуктів для ВПО", category: "Продукти", city: "Вінниця", format: "Офлайн", days: 7, difficulty: "Легко", image: "photo_2026-11-05_21-09-52.jpg", address: "м. Вінниця, Хмельницьке шосе, 14", coords: [49.238, 28.455] },
  { id: 4, title: "Підтримка літніх людей у Вінниці", category: "Допомога людям", city: "Вінниця", format: "Офлайн", days: 12, difficulty: "Складно", image: "photo_2026-11-05_21-09-49.jpg", address: "м. Вінниця, вул. Келецька, 82", coords: [49.225, 28.420] },
  { id: 5, title: "Прибирання територій після обстрілів", category: "Екологія", city: "Вінниця", format: "Офлайн", days: 15, difficulty: "Середньо", image: "https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?w=500", address: "м. Вінниця, Замостянський район", coords: [49.245, 28.489] },
  { id: 6, title: "Теплі речі для ВПО", category: "Збір речей", city: "Вінниця", format: "Офлайн", days: 20, difficulty: "Легко", image: "photo_2026-11-05_21-09-54.jpg", address: "м. Вінниця, вул. Пирогова, 47", coords: [49.229, 28.450] }
];

$('seed-btn').addEventListener('click', async () => {
  const msg = $('seed-msg');
  if (!confirm('Завантажити 6 демо-ініціатив?')) return;
  msg.style.color = 'inherit';
  msg.textContent = 'Завантаження...';
  try {
    for (const d of DEMO) {
      const { id, days, ...rest } = d;
      await setDoc(doc(db, "initiatives", String(id)), {
        ...rest,
        deadline: isoInDays(days),
        description: 'Демонстраційна ініціатива. Опис буде додано організатором.',
        ownerId: auth.currentUser.uid,
        ownerName: 'VOLOMAP',
        status: 'active',
        createdAt: serverTimestamp()
      });
    }
    msg.style.color = '#15803d';
    msg.textContent = 'Готово: 6 ініціатив додано.';
  } catch (err) {
    console.error(err);
    msg.style.color = '#b91c1c';
    msg.textContent = 'Помилка: ' + err.message;
  }
});


// ------------------------------------------------------------------
// Додавання ініціативи вручну + список усіх ініціатив
// ------------------------------------------------------------------
let allInits = [];

function showInitMsg(text, ok) {
  const b = $('ai-msg');
  b.textContent = text;
  b.style.display = 'block';
  b.style.color = ok ? '#15803d' : '#b91c1c';
  b.style.background = ok ? '#f0fdf4' : '#fef2f2';
}

let editingId = null;

function setEditMode(i) {
  editingId = i ? i.id : null;
  $('ai-form-title').textContent = i ? `Редагування: ${i.title}` : 'Додати ініціативу';
  $('ai-form-sub').textContent = i
    ? 'Змініть потрібні поля й натисніть «Зберегти зміни». Поточне фото збережеться, якщо не обирати нове.'
    : "Ініціатива одразу з'явиться на мапі й на головній сторінці.";
  $('ai-submit').textContent = i ? 'Зберегти зміни →' : 'Опублікувати ініціативу →';
  $('ai-cancel-edit').style.display = i ? 'flex' : 'none';
}

function startEdit(i) {
  fillInitiativeForm('ai-', i);                       // initiative-tools.js
  $('ai-owner').value = i.ownerName || 'VOLOMAP';
  $('ai-msg').style.display = 'none';
  setEditMode(i);
  $('ai-form-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelEdit() {
  resetInitiativeForm('ai-', $('admin-init-form'));
  $('ai-owner').value = 'VOLOMAP';
  setEditMode(null);
}

$('ai-cancel-edit').addEventListener('click', () => {
  cancelEdit();
  $('ai-msg').style.display = 'none';
});

$('admin-init-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('ai-submit');
  $('ai-msg').style.display = 'none';

  let payload;
  try {
    payload = buildInitiativePayload('ai-', { allowPast: !!editingId });   // initiative-tools.js
    applyCoordsFromForm(payload, 'ai-');
  } catch (err) {
    showInitMsg(err.message, false);
    return;
  }

  const owner = $('ai-owner').value.trim() || 'VOLOMAP';
  const wasEditing = !!editingId;
  btn.disabled = true;
  btn.textContent = 'Збереження...';

  try {
    if (wasEditing) {
      await updateDoc(doc(db, "initiatives", editingId), {
        ...payload,
        ownerName: owner,
        updatedAt: serverTimestamp()
      });
      cancelEdit();
      showInitMsg('Зміни збережено.', true);
    } else {
      const id = Date.now();                           // числовий id, як і на сайті
      await setDoc(doc(db, "initiatives", String(id)), {
        ...payload,
        ownerId: auth.currentUser.uid,
        ownerName: owner,
        status: 'active',
        createdAt: serverTimestamp()
      });
      resetInitiativeForm('ai-', $('admin-init-form'));
      $('ai-owner').value = 'VOLOMAP';
      showInitMsg('Ініціативу опубліковано. Вона вже на мапі.', true);
    }
    await loadInitiatives();
  } catch (err) {
    console.error(err);
    showInitMsg('Помилка: ' + (err.code || err.message), false);
  } finally {
    btn.disabled = false;
    btn.textContent = editingId ? 'Зберегти зміни →' : 'Опублікувати ініціативу →';
  }
});

async function loadInitiatives() {
  try {
    const snap = await getDocs(collection(db, "initiatives"));
    allInits = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.deadline || '').localeCompare(String(a.deadline || '')));
    renderInitiatives();
  } catch (e) {
    console.error(e);
    $('inits-body').innerHTML = `<tr><td colspan="7" style="padding:24px; color:#b91c1c;">Не вдалося завантажити ініціативи: ${esc(e.code || e.message)}</td></tr>`;
  }
}

function renderInitiatives() {
  $('inits-body').innerHTML = allInits.map(i => {
    const active = i.status === 'active';
    return `<tr>
      <td><b>${esc(i.title)}</b></td>
      <td>${esc(i.category)}</td>
      <td>${esc(i.city)}</td>
      <td>${esc(i.deadline)}</td>
      <td><span class="app-status-badge ${active ? 'status-confirmed' : 'status-done'}">${active ? 'Активна' : 'Закрита'}</span></td>
      <td>${esc(i.ownerName)}</td>
      <td>
        <button class="btn-coral" data-a="edit" data-id="${esc(i.id)}">Редагувати</button>
        <button class="btn-outline" data-a="toggle" data-id="${esc(i.id)}">${active ? 'Закрити' : 'Відкрити'}</button>
        <button class="btn-outline" data-a="delete" data-id="${esc(i.id)}">Видалити</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="7" style="text-align:center; padding:24px;">Ініціатив ще немає</td></tr>';
}

$('inits-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-a]');
  if (!btn) return;
  const i = allInits.find(x => x.id === btn.dataset.id);
  if (!i) return;
  if (btn.dataset.a === 'edit') { startEdit(i); return; }
  try {
    if (btn.dataset.a === 'reply') {
      showReplyModal(m);
    } else if (btn.dataset.a === 'toggle') {
      await updateDoc(doc(db, "initiatives", i.id), { status: i.status === 'active' ? 'closed' : 'active' });
    } else if (btn.dataset.a === 'delete') {
      if (!confirm(`Видалити ініціативу «${i.title}» назавжди?`)) return;
      await deleteDoc(doc(db, "initiatives", i.id));
      if (editingId === i.id) cancelEdit();
    }
    await loadInitiatives();
  } catch (err) {
    console.error(err);
    alert('Помилка: ' + (err.code || err.message));
  }
});


// ------------------------------------------------------------------
// Масове очищення порожніх профілів
// ------------------------------------------------------------------
$('a-clean').addEventListener('click', async () => {
  const me = auth.currentUser ? auth.currentUser.uid : '';
  const empties = users.filter(u => !hasData(u) && u.uid !== me);
  if (empties.length === 0) { alert('Порожніх профілів немає.'); return; }
  if (!confirm(`Видалити ${empties.length} порожніх профілів (без імені та email)?`)) return;

  try {
    for (let i = 0; i < empties.length; i += 400) {
      const b = writeBatch(db);
      empties.slice(i, i + 400).forEach(u => b.delete(doc(db, "users", u.uid)));
      await b.commit();
    }
  } catch (err) {
    console.error(err);
    alert('Помилка: ' + (err.code || err.message));
  }
});


// ------------------------------------------------------------------
// ЗНИЖКИ (бонуси → знижка)
// ------------------------------------------------------------------
let allDiscounts = [];
let editingDiscountId = null;

function showDiscMsg(text, ok) {
  const b = $('ad-msg');
  b.textContent = text;
  b.style.display = 'block';
  b.style.color = ok ? '#15803d' : '#b91c1c';
  b.style.background = ok ? '#f0fdf4' : '#fef2f2';
}

function setDiscountMode(d) {
  editingDiscountId = d ? d.id : null;
  $('ad-form-title').textContent = d ? `Редагування: ${d.title}` : 'Додати знижку';
  $('ad-submit').textContent = d ? 'Зберегти зміни →' : 'Додати знижку →';
  $('ad-cancel').style.display = d ? 'flex' : 'none';
}

function cancelDiscountEdit() {
  $('admin-disc-form').reset();
  $('ad-active').checked = true;
  setDiscountMode(null);
}

$('ad-cancel').addEventListener('click', () => { cancelDiscountEdit(); $('ad-msg').style.display = 'none'; });

$('admin-disc-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('ad-msg').style.display = 'none';

  const title = $('ad-title').value.trim();
  const description = $('ad-desc').value.trim();
  const tag = $('ad-tag').value.trim();
  const cost = Number($('ad-cost').value);

  if (!title) { showDiscMsg('Вкажіть назву знижки.', false); return; }
  if (!Number.isInteger(cost) || cost < 1 || cost > 100000) { showDiscMsg('Вартість має бути цілим числом від 1 до 100000.', false); return; }

  const link = $('ad-link').value.trim();
  if (link && !/^https:\/\/[^\s]+$/i.test(link)) { alert('Вкажіть коректне HTTPS-посилання'); return; }
  const data = { title, description, tag, cost, link, active: $('ad-active').checked };
  const wasEditing = !!editingDiscountId;
  const btn = $('ad-submit');
  btn.disabled = true;

  try {
    if (wasEditing) {
      await updateDoc(doc(db, "discounts", editingDiscountId), { ...data, updatedAt: serverTimestamp() });
      cancelDiscountEdit();
      showDiscMsg('Зміни збережено.', true);
    } else {
      await setDoc(doc(db, "discounts", String(Date.now())), { ...data, createdAt: serverTimestamp() });
      cancelDiscountEdit();
      showDiscMsg('Знижку додано.', true);
    }
  } catch (err) {
    console.error(err);
    showDiscMsg('Помилка: ' + (err.code || err.message), false);
  } finally {
    btn.disabled = false;
  }
});

function renderDiscounts() {
  $('discs-body').innerHTML = allDiscounts.map(d => `
    <tr>
      <td><b>${esc(d.title)}</b></td>
      <td>${esc(d.description)}</td>
      <td>${esc(d.tag)}</td>
      <td><b>${Number(d.cost) || 0}</b></td>
      <td><span class="app-status-badge ${d.active !== false ? 'status-confirmed' : 'status-done'}">${d.active !== false ? 'Показується' : 'Прихована'}</span></td>
      <td>
        <button class="btn-coral" data-a="edit" data-id="${esc(d.id)}">Редагувати</button>
        <button class="btn-outline" data-a="toggle" data-id="${esc(d.id)}">${d.active !== false ? 'Сховати' : 'Показати'}</button>
        <button class="btn-outline" data-a="delete" data-id="${esc(d.id)}">Видалити</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="6" style="text-align:center; padding:24px;">Знижок ще немає</td></tr>';
}

$('discs-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-a]');
  if (!btn) return;
  const d = allDiscounts.find(x => x.id === btn.dataset.id);
  if (!d) return;

  if (btn.dataset.a === 'edit') {
    $('ad-title').value = d.title || '';
    $('ad-desc').value = d.description || '';
    $('ad-link').value = d.link || '';
    $('ad-tag').value = d.tag || '';
    $('ad-cost').value = d.cost || '';
    $('ad-active').checked = d.active !== false;
    $('ad-msg').style.display = 'none';
    setDiscountMode(d);
    $('ad-form-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  try {
    if (btn.dataset.a === 'toggle') {
      await updateDoc(doc(db, "discounts", d.id), { active: d.active === false, updatedAt: serverTimestamp() });
    } else if (btn.dataset.a === 'delete') {
      if (!confirm(`Видалити знижку «${d.title}» назавжди?`)) return;
      await deleteDoc(doc(db, "discounts", d.id));
      if (editingDiscountId === d.id) cancelDiscountEdit();
    }
  } catch (err) {
    console.error(err);
    alert('Помилка: ' + (err.code || err.message));
  }
});

// ------------------------------------------------------------------
// СПОНСОРИ
// ------------------------------------------------------------------
let allSponsors = [];
let editingSponsorId = null;

function showSpMsg(text, ok) {
  const b = $('as-msg');
  b.textContent = text;
  b.style.display = 'block';
  b.style.color = ok ? '#15803d' : '#b91c1c';
  b.style.background = ok ? '#f0fdf4' : '#fef2f2';
}

function setSponsorMode(sp) {
  editingSponsorId = sp ? sp.id : null;
  $('as-form-title').textContent = sp ? `Редагування: ${sp.name}` : 'Додати спонсора';
  $('as-submit').textContent = sp ? 'Зберегти зміни →' : 'Додати спонсора →';
  $('as-cancel').style.display = sp ? 'flex' : 'none';
}

function cancelSponsorEdit() {
  resetInitiativeForm('as-', $('admin-sp-form'));     // initiative-tools.js: чистить форму й фото
  setSponsorMode(null);
}

$('as-cancel').addEventListener('click', () => { cancelSponsorEdit(); $('as-msg').style.display = 'none'; });

$('admin-sp-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('as-msg').style.display = 'none';

  const name = $('as-name').value.trim();
  if (!name) { showSpMsg('Вкажіть назву спонсора.', false); return; }

  const link = $('as-link').value.trim();
  if (link && !/^https?:\/\//i.test(link)) { showSpMsg('Посилання має починатися з https://', false); return; }

  const logoUrl = $('as-photo-url').value.trim();
  let logo = '';
  if (initPhotoState['as-']) {
    logo = initPhotoState['as-'];
  } else if (logoUrl) {
    if (!/^https?:\/\//i.test(logoUrl)) { showSpMsg('Посилання на логотип має починатися з https://', false); return; }
    logo = logoUrl;
  } else if (initExistingImage['as-'] && !$('as-remove-logo').checked) {
    logo = initExistingImage['as-'];
  }

  const orderRaw = $('as-order').value.trim();
  const data = {
    name,
    description: $('as-desc').value.trim(),
    tier: $('as-tier').value,
    order: orderRaw === '' ? 0 : Math.trunc(Number(orderRaw)) || 0,
    link,
    logo
  };

  const wasEditing = !!editingSponsorId;
  const btn = $('as-submit');
  btn.disabled = true;

  try {
    if (wasEditing) {
      await updateDoc(doc(db, "sponsors", editingSponsorId), { ...data, updatedAt: serverTimestamp() });
      cancelSponsorEdit();
      showSpMsg('Зміни збережено.', true);
    } else {
      await setDoc(doc(db, "sponsors", String(Date.now())), { ...data, createdAt: serverTimestamp() });
      cancelSponsorEdit();
      showSpMsg('Спонсора додано.', true);
    }
  } catch (err) {
    console.error(err);
    showSpMsg('Помилка: ' + (err.code || err.message), false);
  } finally {
    btn.disabled = false;
  }
});

function renderSponsors() {
  $('sponsors-body').innerHTML = allSponsors.map(sp => `
    <tr>
      <td>${sp.logo ? `<img class="admin-thumb" src="${esc(sp.logo)}" alt="">` : '—'}</td>
      <td><b>${esc(sp.name)}</b></td>
      <td>${esc(sp.description)}</td>
      <td>${sp.tier === 'general' ? 'Генеральний партнер' : 'Партнер'}</td>
      <td>${Number(sp.order) || 0}</td>
      <td>
        <button class="btn-coral" data-a="edit" data-id="${esc(sp.id)}">Редагувати</button>
        <button class="btn-outline" data-a="delete" data-id="${esc(sp.id)}">Видалити</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="6" style="text-align:center; padding:24px;">Спонсорів ще немає</td></tr>';
}

$('sponsors-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-a]');
  if (!btn) return;
  const sp = allSponsors.find(x => x.id === btn.dataset.id);
  if (!sp) return;

  if (btn.dataset.a === 'edit') {
    $('as-name').value = sp.name || '';
    $('as-desc').value = sp.description || '';
    $('as-tier').value = sp.tier === 'general' ? 'general' : 'partner';
    $('as-order').value = sp.order ? sp.order : '';
    $('as-link').value = sp.link || '';
    $('as-photo').value = '';
    $('as-photo-url').value = '';
    $('as-remove-logo').checked = false;
    initPhotoState['as-'] = null;
    initExistingImage['as-'] = sp.logo || null;
    const prev = $('as-photo-preview');
    if (sp.logo) { prev.src = sp.logo; prev.classList.add('has-img'); }
    else { prev.removeAttribute('src'); prev.classList.remove('has-img'); }
    $('as-msg').style.display = 'none';
    setSponsorMode(sp);
    $('as-form-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  try {
    if (btn.dataset.a === 'delete') {
      if (!confirm(`Видалити спонсора «${sp.name}» назавжди?`)) return;
      await deleteDoc(doc(db, "sponsors", sp.id));
      if (editingSponsorId === sp.id) cancelSponsorEdit();
    }
  } catch (err) {
    console.error(err);
    alert('Помилка: ' + (err.code || err.message));
  }
});


// ------------------------------------------------------------------
// Стартові знижки й спонсори (разовий запуск, фіксовані id — дублів не буде)
// ------------------------------------------------------------------
const SEED_DISCOUNTS = [
  { id: 'seed-d1', title: 'Знижка 10%', description: "на дитячі товари у мережі «Дитячий світ»", tag: "Діти та сім'я", cost: 200 },
  { id: 'seed-d2', title: 'Знижка 15%', description: "на медичні послуги у клініці «Здоров'я»", tag: "Здоров'я", cost: 300 },
  { id: 'seed-d3', title: 'Знижка 20%', description: 'на одяг у магазині «Ukrainian Brand»', tag: 'Одяг', cost: 400 }
];
const SEED_SPONSORS = [
  { id: 'seed-s1', name: 'Vinnytsia IT Cluster', description: 'Генеральний технологічний партнер', tier: 'general', order: 1 },
  { id: 'seed-s2', name: 'Фонд «Поділля Разом»', description: 'Гуманітарне фінансування та хаби', tier: 'general', order: 2 },
  { id: 'seed-s3', name: 'Nova Poshta Humanitarian', description: 'Безкоштовна логістика гумдопомоги', tier: 'general', order: 3 },
  { id: 'seed-s4', name: 'Вінницька міська рада', description: 'Підтримка молоді', tier: 'partner', order: 1 },
  { id: 'seed-s5', name: 'Мережа «Аврора»', description: 'Товари для притулків', tier: 'partner', order: 2 },
  { id: 'seed-s6', name: "Кав'ярня «Чорний кіт»", description: 'Бонуси за каву', tier: 'partner', order: 3 },
  { id: 'seed-s7', name: "Клініка «Здоров'я»", description: 'Медичний супровід', tier: 'partner', order: 4 }
];

$('seed-ds-btn').addEventListener('click', async () => {
  const msg = $('seed-ds-msg');
  if (!confirm('Завантажити 3 знижки та 7 спонсорів?')) return;
  msg.style.color = 'inherit';
  msg.textContent = 'Завантаження...';
  try {
    const b = writeBatch(db);
    SEED_DISCOUNTS.forEach(({ id, ...d }) => b.set(doc(db, "discounts", id), { ...d, active: true, createdAt: serverTimestamp() }));
    SEED_SPONSORS.forEach(({ id, ...s }) => b.set(doc(db, "sponsors", id), { ...s, link: '', logo: '', createdAt: serverTimestamp() }));
    await b.commit();
    msg.style.color = '#15803d';
    msg.textContent = 'Готово: знижки й спонсорів додано.';
  } catch (err) {
    console.error(err);
    msg.style.color = '#b91c1c';
    msg.textContent = 'Помилка: ' + (err.code || err.message);
  }
});


// ------------------------------------------------------------------
// ЗВЕРНЕННЯ З САЙТУ (зв'язок, заявки спонсорів, підписки)
// ------------------------------------------------------------------
let allMessages = [];
const MSG_TYPES = { contact: "Зв'язок", sponsor: 'Спонсор', subscribe: 'Підписка' };

function replyAddress(m) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (m.email && re.test(String(m.email).trim())) return String(m.email).trim();
  if (m.contact && re.test(String(m.contact).trim())) return String(m.contact).trim();
  return '';
}

// Вікно відповіді: працює і без налаштованої поштової програми (Gmail у браузері, копіювання)
function showReplyModal(m) {
  const to = replyAddress(m);
  const subject = 'Відповідь: ' + (m.subject || 'VOLOMAP');
  const old = $('reply-modal'); if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'reply-modal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
  ov.innerHTML = `
    <div style="background:#fff;border-radius:20px;max-width:560px;width:100%;padding:26px;max-height:92vh;overflow:auto">
      <h3 style="margin:0 0 4px">Відповідь на звернення</h3>
      <p style="margin:0 0 14px;color:#666;font-size:14px">Кому: <b>${esc(to)}</b></p>
      ${m.message ? `<div style="background:#f4f1ec;border-radius:12px;padding:12px;font-size:13px;white-space:pre-wrap;max-height:140px;overflow:auto;margin-bottom:14px"><b>${esc(m.subject || '')}</b>\n${esc(m.message)}</div>` : ''}
      <textarea id="reply-text" class="input-volo" rows="6" placeholder="Текст відповіді…" style="width:100%;box-sizing:border-box"></textarea>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button class="btn-coral" id="rp-gmail" type="button">Відкрити в Gmail</button>
        <button class="btn-outline" id="rp-mailto" type="button">Поштова програма</button>
        <button class="btn-outline" id="rp-copy-mail" type="button">Скопіювати email</button>
        <button class="btn-outline" id="rp-copy-text" type="button">Скопіювати текст</button>
        <button class="btn-outline" id="rp-close" type="button" style="margin-left:auto">Закрити</button>
      </div>
    </div>`;
  document.body.append(ov);
  const body = () => $('reply-text').value;
  const flashBtn = (b, t) => { const o = b.textContent; b.textContent = t; setTimeout(() => b.textContent = o, 1500); };
  const copy = (b, txt) => navigator.clipboard.writeText(txt).then(() => flashBtn(b, '✓ Скопійовано')).catch(() => prompt('Скопіюйте вручну:', txt));
  $('rp-gmail').onclick = () => window.open(
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body())}`, '_blank', 'noopener');
  $('rp-mailto').onclick = () => { location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body())}`; };
  $('rp-copy-mail').onclick = (e) => copy(e.currentTarget, to);
  $('rp-copy-text').onclick = (e) => copy(e.currentTarget, body());
  $('rp-close').onclick = () => ov.remove();
  ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
}

function renderMessages() {
  const fs = $('msg-filter-status').value;
  const ft = $('msg-filter-type').value;

  const newCount = allMessages.filter(m => m.status !== 'done').length;
  $('tab-messages').textContent = newCount ? `Звернення (${newCount})` : 'Звернення';

  const list = allMessages.filter(m => {
    if (fs === 'new' && m.status === 'done') return false;
    if (fs === 'done' && m.status !== 'done') return false;
    if (ft !== 'all' && m.type !== ft) return false;
    return true;
  });

  $('messages-body').innerHTML = list.map(m => {
    const isDone = m.status === 'done';
    const date = (m.createdAt && m.createdAt.seconds)
      ? new Date(m.createdAt.seconds * 1000).toLocaleString('uk-UA', { dateStyle: 'short', timeStyle: 'short' })
      : '—';
    const who = `<b>${esc(m.name || m.org || '—')}</b>${m.org && m.name ? `<br><small>${esc(m.org)}</small>` : ''}`;
    const contactParts = [];
    if (m.email) contactParts.push(`<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>`);
    if (m.contact && m.contact !== m.email) contactParts.push(esc(m.contact));
    const contact = contactParts.join('<br>') || '—';
    const body = m.message
      ? `<details><summary><b>${esc(m.subject || 'Без теми')}</b></summary><div style="white-space: pre-wrap; margin-top: 6px; max-width: 420px;">${esc(m.message)}</div></details>`
      : `<b>${esc(m.subject || '—')}</b>`;
    const reply = replyAddress(m)
      ? `<button class="btn-coral" data-a="reply" data-id="${esc(m.id)}">Відповісти</button>`
      : '';
    return `<tr>
      <td style="white-space: nowrap;">${esc(date)}</td>
      <td>${esc(MSG_TYPES[m.type] || m.type)}</td>
      <td>${who}</td>
      <td>${contact}</td>
      <td>${body}</td>
      <td><span class="app-status-badge ${isDone ? 'status-confirmed' : 'status-wait'}">${isDone ? 'Опрацьовано' : 'Нове'}</span></td>
      <td>
        ${reply}
        <button class="btn-outline" data-a="toggle" data-id="${esc(m.id)}">${isDone ? 'Повернути в нові' : 'Опрацьовано ✓'}</button>
        <button class="btn-outline" data-a="delete" data-id="${esc(m.id)}">Видалити</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="7" style="text-align:center; padding:24px;">Звернень немає</td></tr>';
}

$('msg-filter-status').onchange = renderMessages;
$('msg-filter-type').onchange = renderMessages;

$('messages-body').addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-a]');
  if (!btn) return;
  const m = allMessages.find(x => x.id === btn.dataset.id);
  if (!m) return;
  try {
    if (btn.dataset.a === 'toggle') {
      await updateDoc(doc(db, "messages", m.id), { status: m.status === 'done' ? 'new' : 'done' });
    } else if (btn.dataset.a === 'delete') {
      if (!confirm('Видалити це звернення назавжди?')) return;
      await deleteDoc(doc(db, "messages", m.id));
    }
  } catch (err) {
    console.error(err);
    alert('Помилка: ' + (err.code || err.message));
  }
});

// Історія виданих промокодів (тільки адміністратор)
let promoItems = [];
function promoRender() {
 const q = ($('promo-search')?.value || '').toLowerCase().trim();
 const rows = promoItems.filter(p => [p.userEmail,p.userName,p.code,p.title].some(x => String(x||'').toLowerCase().includes(q)));
 $('promo-body').innerHTML = rows.length ? rows.map(p => {
 const date = p.createdAt?.toDate?.().toLocaleString('uk-UA') || '—';
 const link = /^https:\/\//i.test(p.link||'') ? `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Перейти ↗</a>` : '—';
 return `<tr><td>${esc(p.userName || '')}<br><small>${esc(p.userEmail || p.userId)}</small></td><td>${esc(p.title)}</td><td><code>${esc(p.code)}</code></td><td>${Number(p.cost)||0}</td><td>${esc(date)}</td><td>${link}</td></tr>`;
 }).join('') : '<tr><td colspan="6">Промокодів немає</td></tr>';
}
$('promo-search').addEventListener('input', promoRender);
onAuthStateChanged(auth, async user => {
 if (!user || !(await checkAdmin(user)).ok) return;
 const unsub = onSnapshot(collection(db,'redemptions'), snap => {
   promoItems = snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));promoRender();
 },err=>{ $('promo-body').innerHTML = `<tr><td colspan="6">${esc(err.message)}</td></tr>`; });
 const stop = onAuthStateChanged(auth, u => {if (!u) {unsub();stop();}});
});
