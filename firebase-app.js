// firebase-app.js — зв'язок сайту (script.js) із Firebase.
// Підключається в index.html:  <script type="module" src="firebase-app.js"></script>
import { app, auth, db } from "./firebase-config.js";
import {
  collection, doc, addDoc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch,
  query, where, onSnapshot, serverTimestamp, increment, runTransaction, getDocs
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged,
  GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail, signOut
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";

const googleProvider = new GoogleAuthProvider();

let isCreatingAccount = false;
let unsubProfile = null, unsubApps = null, unsubRefs = null, unsubOrgInit = null, unsubOrgApps = null;
let orgActive = false;

// ------------------------------------------------------------------
// Бонус за реєстрацію (+20) та реферальна програма (+50 тому, хто запросив)
// ------------------------------------------------------------------
const WELCOME_BONUS = 20;
const REFERRAL_BONUS = 50;

function getStoredRef() {
  try { return localStorage.getItem("volo_ref") || ""; } catch (e) { return ""; }
}
function clearStoredRef() {
  try { localStorage.removeItem("volo_ref"); } catch (e) { /* ignore */ }
}
function shortPublicName(p) {
  const n = String(p.name || "").trim();
  const s = String(p.surname || "").trim();
  return ((n + (s ? " " + s[0].toUpperCase() + "." : "")).trim() || "Волонтер").slice(0, 40);
}

// Створює профіль, нараховує +20 і (якщо є валідний код запрошення) +50 запрошувачу — одним атомарним записом.
// Усі суми жорстко перевіряються правилами Firestore, тож підробити їх з консолі не можна.
async function createProfileWithBonuses(user, profile) {
  const refCode = getStoredRef();
  const base = {
    ...profile,
    uid: user.uid,
    email: user.email || profile.email || "",
    role: "volunteer",
    bonus: WELCOME_BONUS,
    lifetimeEarned: WELCOME_BONUS,
    hours: 0,
    banned: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const build = (withRef) => {
    const batch = writeBatch(db);
    batch.set(doc(db, "users", user.uid), base);
    batch.set(doc(db, "bonusTransactions", "welcome_" + user.uid), {
      userId: user.uid, amount: WELCOME_BONUS, type: "registration",
      reason: "Бонус за реєстрацію", by: user.uid, createdAt: serverTimestamp()
    });
    if (withRef) {
      const name = shortPublicName(profile);
      batch.set(doc(db, "referrals", user.uid), {
        inviterId: refCode, inviteeId: user.uid, inviteeName: name, createdAt: serverTimestamp()
      });
      batch.update(doc(db, "users", refCode), {
        bonus: increment(REFERRAL_BONUS), lifetimeEarned: increment(REFERRAL_BONUS)
      });
      batch.set(doc(db, "bonusTransactions", "ref_" + user.uid), {
        userId: refCode, amount: REFERRAL_BONUS, type: "referral",
        reason: `Запрошений друг зареєструвався (${name})`, by: user.uid, createdAt: serverTimestamp()
      });
    }
    return batch;
  };

  try {
    if (refCode && refCode !== user.uid && /^[A-Za-z0-9]{20,40}$/.test(refCode)) {
      try {
        await build(true).commit();
        return { referred: true };
      } catch (e) {
        // код недійсний (такого користувача немає) — реєструємо без запрошення, але з бонусом +20
        console.warn("Реферальний код не прийнято, реєстрація без нього:", e.code || e.message);
      }
    }
    await build(false).commit();
    return { referred: false };
  } finally {
    clearStoredRef();
  }
}

// ------------------------------------------------------------------
// Профіль
// ------------------------------------------------------------------
async function getUserProfile(firebaseUser) {
  const ref = doc(db, "users", firebaseUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return { uid: firebaseUser.uid, ...snap.data(), email: firebaseUser.email || "" };
  }
  // перший вхід (наприклад через Google) — створюємо профіль волонтера (+20 бонусів, +50 тому, хто запросив)
  const parts = (firebaseUser.displayName || "").trim().split(/\s+/);
  const profile = {
    uid: firebaseUser.uid,
    name: parts[0] || "",
    surname: parts.slice(1).join(" "),
    email: firebaseUser.email || "",
    phone: firebaseUser.phoneNumber || "",
    city: "",
    bio: "",
    role: "volunteer",
    organizerStatus: "none"
  };
  await createProfileWithBonuses(firebaseUser, profile);
  return { ...profile, bonus: WELCOME_BONUS, lifetimeEarned: WELCOME_BONUS, hours: 0, banned: false, justRegistered: true };
}

// щоб два паралельні виклики не створювали профіль двічі
const profileJobs = {};
function ensureProfile(firebaseUser) {
  if (!profileJobs[firebaseUser.uid]) {
    profileJobs[firebaseUser.uid] = getUserProfile(firebaseUser)
      .finally(() => { delete profileJobs[firebaseUser.uid]; });
  }
  return profileJobs[firebaseUser.uid];
}

// ------------------------------------------------------------------
// Слухачі (живі оновлення)
// ------------------------------------------------------------------
function stopOrg() {
  if (unsubOrgInit) { unsubOrgInit(); unsubOrgInit = null; }
  if (unsubOrgApps) { unsubOrgApps(); unsubOrgApps = null; }
  orgActive = false;
  if (window.setOrgData) window.setOrgData([], []);
}

function startOrg(uid) {
  orgActive = true;
  let inits = [], apps = [];
  const push = () => { if (window.setOrgData) window.setOrgData(inits, apps); };

  unsubOrgInit = onSnapshot(
    query(collection(db, "initiatives"), where("ownerId", "==", uid)),
    (s) => { inits = s.docs.map((d) => ({ docId: d.id, ...d.data() })); push(); },
    (e) => console.error("Ініціативи організатора:", e)
  );
  unsubOrgApps = onSnapshot(
    query(collection(db, "applications"), where("organizerId", "==", uid)),
    (s) => { apps = s.docs.map((d) => ({ docId: d.id, ...d.data() })); push(); },
    (e) => console.error("Заявки організатора:", e)
  );
}

function stopAll() {
  if (unsubProfile) { unsubProfile(); unsubProfile = null; }
  if (unsubApps) { unsubApps(); unsubApps = null; }
  if (unsubRefs) { unsubRefs(); unsubRefs = null; }
  stopOrg();
}

function startListeners(fu) {
  stopAll();

  unsubProfile = onSnapshot(doc(db, "users", fu.uid), (snap) => {
    if (!snap.exists()) return;
    const data = snap.data();
    window.setAuthenticatedUser({ uid: snap.id, ...data, email: fu.email || data.email || "" });

    const isOrg = data.role === "organizer" && data.organizerStatus === "approved" && data.banned !== true;
    if (isOrg && !orgActive) startOrg(fu.uid);
    if (!isOrg && orgActive) stopOrg();
  }, (e) => console.error("Профіль:", e));

  unsubApps = onSnapshot(
    query(collection(db, "applications"), where("userId", "==", fu.uid)),
    (s) => { window.setUserApplications(s.docs.map((d) => ({ docId: d.id, ...d.data() }))); },
    (e) => console.error("Мої заявки:", e)
  );

  // запрошені мною друзі (для лічильника в кабінеті)
  unsubRefs = onSnapshot(
    query(collection(db, "referrals"), where("inviterId", "==", fu.uid)),
    (s) => { if (window.setReferrals) window.setReferrals(s.docs.map((d) => ({ docId: d.id, ...d.data() }))); },
    (e) => console.error("Запрошені:", e)
  );
}

// Публічні ініціативи — бачать усі (навіть без входу)
onSnapshot(
  query(collection(db, "initiatives"), where("status", "==", "active")),
  (s) => { window.setInitiatives(s.docs.map((d) => ({ docId: d.id, ...d.data() }))); },
  (e) => console.error("Ініціативи:", e)
);

// Знижки та спонсори — бачать усі (керуються з адмін-панелі)
onSnapshot(
  query(collection(db, "discounts"), where("active", "==", true)),
  (s) => { if (window.setDiscounts) window.setDiscounts(s.docs.map((d) => ({ docId: d.id, ...d.data() }))); },
  (e) => console.error("Знижки:", e)
);
onSnapshot(
  collection(db, "sponsors"),
  (s) => { if (window.setSponsors) window.setSponsors(s.docs.map((d) => ({ docId: d.id, ...d.data() }))); },
  (e) => console.error("Спонсори:", e)
);

// Відгуки (оцінки) для публічного рейтингу волонтерів: тільки ім'я, години й зірки, без коментарів
onSnapshot(
  collection(db, "reviews"),
  (s) => { if (window.setReviews) window.setReviews(s.docs.map((d) => ({ docId: d.id, ...d.data() }))); },
  (e) => console.error("Рейтинг:", e)
);

onAuthStateChanged(auth, async (fu) => {
  if (fu) {
    if (isCreatingAccount) return;     // реєстрація сама запустить слухачі
    try {
      await ensureProfile(fu);
      startListeners(fu);
    } catch (e) {
      console.error("Не вдалося завантажити профіль:", e);
    }
  } else {
    stopAll();
    window.setAuthenticatedUser(null);
    window.setUserApplications([]);
    if (window.setReferrals) window.setReferrals([]);
  }
});

// ------------------------------------------------------------------
// Автентифікація
// ------------------------------------------------------------------
window.firebaseRegister = async (profile, password) => {
  isCreatingAccount = true;
  try {
    const cred = await createUserWithEmailAndPassword(auth, profile.email, password);
    await createProfileWithBonuses(cred.user, profile);     // +20 бонусів (+50 тому, хто запросив)
    startListeners(cred.user);
    return {
      ...profile,
      uid: cred.user.uid,
      email: cred.user.email,
      bonus: WELCOME_BONUS,
      lifetimeEarned: WELCOME_BONUS,
      hours: 0,
      banned: false
    };
  } finally {
    isCreatingAccount = false;
  }
};

window.firebaseLogin = async (email, password) => {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return await ensureProfile(cred.user);
};

window.firebaseGoogleLogin = async () => {
  const result = await signInWithPopup(auth, googleProvider);
  return await ensureProfile(result.user);
};

window.firebaseResetPassword = (email) => sendPasswordResetEmail(auth, email);
window.firebaseLogout = () => signOut(auth);

// Користувач може змінювати лише ці поля (так само вимагають Rules)
window.firebaseSaveProfile = async (p) => {
  const u = auth.currentUser;
  if (!u) throw new Error("Користувач не авторизований.");
  const upd = {
    name: p.name || "",
    surname: p.surname || "",
    phone: p.phone || "",
    city: p.city || "",
    bio: p.bio || ""
  };
  await updateDoc(doc(db, "users", u.uid), { ...upd, updatedAt: serverTimestamp() });
  return upd;
};

// ------------------------------------------------------------------
// Заявки волонтера
// ------------------------------------------------------------------
window.firebaseApply = async ({ initiative, name, phone, email }) => {
  const u = auth.currentUser;
  if (!u) throw new Error("Увійдіть в акаунт, щоб подати заявку.");
  // детермінований id: одна заявка на одну ініціативу
  const id = `${u.uid}_${initiative.id}`;
  await setDoc(doc(db, "applications", id), {
    userId: u.uid,
    volunteerName: name,
    volunteerPhone: phone,
    volunteerEmail: email || "",
    initiativeId: initiative.id,
    initiativeTitle: initiative.title,
    organizerId: initiative.ownerId,
    city: initiative.city,
    initiativeDate: initiative.deadline || "",
    status: "pending",
    hours: 0,
    bonusAwarded: false,
    bonusAmount: 0,
    appliedAt: serverTimestamp()
  });
};

window.firebaseCancelApplication = (docId) => deleteDoc(doc(db, "applications", docId));

// ------------------------------------------------------------------
// Організатор
// ------------------------------------------------------------------
window.firebaseCreateInitiative = async (data) => {
  const u = auth.currentUser;
  if (!u) throw new Error("Користувач не авторизований.");
  const id = Date.now();                       // числовий id → script.js не ламається
  await setDoc(doc(db, "initiatives", String(id)), {
    ...data,
    ownerId: u.uid,
    status: "active",
    createdAt: serverTimestamp()
  });
  return id;
};

window.firebaseCloseInitiative = (docId) =>
  updateDoc(doc(db, "initiatives", docId), { status: "closed" });

window.firebaseUpdateApplication = (docId, fields) =>
  updateDoc(doc(db, "applications", docId), fields);

// Завершення участі ТІЛЬКИ разом з оцінкою та поясненням (одним атомарним записом)
window.firebaseCompleteAndRate = async ({ appId, userId, volunteerName, hours, rating, comment }) => {
  if (!auth.currentUser) throw new Error("Користувач не авторизований.");
  const batch = writeBatch(db);
  batch.update(doc(db, "applications", appId), {
    status: "completed", hours, rating, ratingComment: comment, ratedAt: serverTimestamp()
  });
  batch.set(doc(db, "reviews", appId), {
    appId, volunteerId: userId, displayName: volunteerName, hours, rating, createdAt: serverTimestamp()
  });
  await batch.commit();
};

// Оцінка вже завершеної участі (якщо вона була завершена без оцінки)
window.firebaseRateCompleted = async ({ appId, userId, volunteerName, hours, rating, comment }) => {
  if (!auth.currentUser) throw new Error("Користувач не авторизований.");
  const batch = writeBatch(db);
  batch.update(doc(db, "applications", appId), { rating, ratingComment: comment, ratedAt: serverTimestamp() });
  batch.set(doc(db, "reviews", appId), {
    appId, volunteerId: userId, displayName: volunteerName, hours, rating, createdAt: serverTimestamp()
  });
  await batch.commit();
};

// ------------------------------------------------------------------
// КРОК 9 (необов'язковий): обмін бонусів через Cloud Function.
// Розкоментуйте ПІСЛЯ деплою функцій (див. інструкцію).
// ------------------------------------------------------------------
// import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-functions.js";
// import { app } from "./firebase-config.js";
// const functions = getFunctions(app);
// window.firebaseRedeem = async (discountId) => {
//   const res = await httpsCallable(functions, "redeemDiscount")({ discountId });
//   return res.data;   // { ok: true, code: "VM-XXXXXX" }
// };


// ------------------------------------------------------------------
// Звернення з сайту (зв'язок, заявка спонсора, підписка): видно лише адміну
// ------------------------------------------------------------------
window.firebaseSaveMessage = async (m) => {
  const cut = (v, n) => String(v || "").slice(0, n);
  await addDoc(collection(db, "messages"), {
    type: m.type,
    name: cut(m.name, 100),
    org: cut(m.org, 150),
    contact: cut(m.contact, 150),
    email: cut(m.email, 120),
    subject: cut(m.subject, 150),
    message: cut(m.message, 3000),
    status: "new",
    createdAt: serverTimestamp()
  });
};


// Обмін балів на знижку: одна атомарна транзакція Firestore (списання балів + створення промокоду).
// Суму списання, вартість знижки та формат коду жорстко перевіряють правила Firestore (див. firestore.rules).
function makePromoCode() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return 'VM-' + Array.from(b, x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}
function redeemError(msg, code) { const e = new Error(msg); e.userMessage = msg; e.code = code || 'redeem'; return e; }

window.firebaseRedeem = async (discountId) => {
  const user = auth.currentUser;
  if (!user) throw redeemError('Увійдіть в акаунт', 'unauth');
  if (typeof discountId !== 'string' || !discountId || discountId.startsWith('seed-')) {
    throw redeemError('Знижка ще не додана в базу', 'no-discount');
  }
  const userRef = doc(db, 'users', user.uid);
  const discRef = doc(db, 'discounts', discountId);
  const code = makePromoCode();
  const redRef = doc(db, 'redemptions', code);
  await runTransaction(db, async (tx) => {
    const [us, ds] = await Promise.all([tx.get(userRef), tx.get(discRef)]);
    if (!us.exists()) throw redeemError('Профіль не знайдено', 'no-profile');
    if (!ds.exists() || ds.get('active') === false) throw redeemError('Знижка недоступна', 'no-discount');
    const cost = ds.get('cost');
    const bonus = Number(us.get('bonus')) || 0;
    if (!Number.isInteger(cost) || cost <= 0) throw redeemError('Некоректна вартість знижки', 'bad-cost');
    if (bonus < cost) throw redeemError('Недостатньо балів', 'no-bonus');
    tx.update(userRef, { bonus: bonus - cost, lastRedemption: code });
    tx.set(redRef, {
      userId: user.uid,
      userEmail: String(user.email || '').slice(0, 120),
      userName: String(us.get('name') || '').slice(0, 80),
      discountId,
      title: ds.get('title') || 'Знижка',
      description: ds.get('description') || '',
      cost,
      link: ds.get('link') || '',
      code,
      status: 'issued',
      createdAt: serverTimestamp()
    });
  });
  return { ok: true, code };
};
let unsubPromo = null;
onAuthStateChanged(auth, user => {
 if (unsubPromo) {unsubPromo();unsubPromo=null;}
 const box = document.getElementById('my-promocodes');
 if (!box) return;
 if (!user) {box.textContent='Увійдіть, щоб переглянути промокоди.';return;}
 unsubPromo = onSnapshot(query(collection(db,'redemptions'),where('userId','==',user.uid)), snap => {
  const items=snap.docs.map(d=>d.data()).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
  box.replaceChildren();
  if (!items.length) {box.textContent='Ви ще не обмінювали бали на знижки.';return;}
  for(const p of items) {
   const card=document.createElement('div');card.className='discount-card';
   const title=document.createElement('h3');title.textContent=p.title||'Знижка';card.append(title);
   const code=document.createElement('strong');code.textContent=p.code;card.append(code);
   const info=document.createElement('p');info.textContent=`Витрачено ${p.cost||0} балів`;card.append(info);
   const copy=document.createElement('button');copy.type='button';copy.className='btn-coral';copy.textContent='📋 Скопіювати код';
   copy.onclick=()=>navigator.clipboard.writeText(p.code).then(()=>copy.textContent='✓ Скопійовано').catch(()=>alert('Скопіюйте код вручну'));card.append(copy);
   if (/^https:\/\/[^\s]+$/i.test(p.link||'')) {const a=document.createElement('a');a.href=p.link;a.target='_blank';a.rel='noopener noreferrer';a.textContent='🔗 Перейти на сайт партнера ↗';a.style.display='block';a.style.marginTop='12px';card.append(a);}
   box.append(card);
  }
 },err=>box.textContent='Не вдалося завантажити промокоди: '+err.message);
});


// ===== Глобальний лічильник ракет (stats/rockets) =====
window.firebaseRocket = (n) => {
  n = Math.max(1, Math.min(50, Math.floor(Number(n) || 1)));
  return setDoc(doc(db, 'stats', 'rockets'), { count: increment(n) }, { merge: true });
};

// ===== Лайки команди «Про нас»: 1 лайк від акаунта на кожного учасника =====
// Кнопки малюються SVG-серцем (не смайликом) і відновлюються після перебудови карток у index.js.
(function teamLikes() {
  const cards = () => Array.from(document.querySelectorAll('.team-member-card[data-member]'));
  if (!document.getElementById('team-like-css')) {
    const st = document.createElement('style'); st.id = 'team-like-css';
    st.textContent =
      '.team-member-card .team-like-btn{position:absolute;top:36px;right:20px;z-index:6;display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border:0;border-radius:999px;background:rgba(255,255,255,.96);color:#1b2a47;font:800 13px/1 inherit;font-family:inherit;cursor:pointer;box-shadow:0 6px 16px rgba(18,29,44,.22);pointer-events:auto;transition:transform .2s,background .2s,color .2s}'
      + '.team-member-card .team-like-btn:hover{transform:translateY(-2px) scale(1.05)}'
      + '.team-member-card .team-like-btn svg{width:16px;height:16px;display:block}'
      + '.team-member-card .team-like-btn.liked{background:#ea5640;color:#fff}';
    document.head.appendChild(st);
  }
  const HEART_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>';
  const HEART_ON = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>';
  const counts = {}; const mine = new Set();

  const paint = () => cards().forEach(c => {
    const id = c.dataset.member; let b = c.querySelector('.team-like-btn');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'team-like-btn';
      b.addEventListener('click', (e) => { e.stopPropagation(); like(id); });
      c.appendChild(b);
    }
    const liked = mine.has(id);
    const sig = (liked ? '1' : '0') + ':' + (counts[id] || 0);
    if (b.dataset.sig !== sig) {          // не чіпаємо DOM без потреби (щоб не зациклити MutationObserver)
      b.dataset.sig = sig;
      b.classList.toggle('liked', liked);
      b.innerHTML = (liked ? HEART_ON : HEART_OFF) + '<span>' + (counts[id] || 0) + '</span>';
      b.title = liked ? 'Натисніть, щоб забрати лайк' : 'Поставити лайк';
    }
  });

  async function load() {
    try {
      const s = await getDocs(collection(db, 'teamStats'));
      s.forEach(d => { counts[d.id] = Number(d.data().count) || 0; });
    } catch (e) { console.warn('teamStats', e.code); }
    mine.clear();
    if (auth.currentUser) {
      try {
        const l = await getDocs(query(collection(db, 'teamLikes'), where('userId', '==', auth.currentUser.uid)));
        l.forEach(d => mine.add(d.data().memberId));
      } catch (e) { console.warn('teamLikes', e.code); }
    }
    paint();
  }

  async function like(id) {
    const msg = (t) => (window.showToast ? window.showToast(t) : alert(t));
    const u = auth.currentUser;
    if (!u) { msg('Увійдіть в акаунт, щоб поставити лайк'); return; }
    const likeRef = doc(db, 'teamLikes', u.uid + '_' + id);
    const statRef = doc(db, 'teamStats', id);
    try {
      const b = writeBatch(db);
      if (mine.has(id)) {
        b.delete(likeRef);
        b.set(statRef, { count: increment(-1) }, { merge: true });
        await b.commit();
        mine.delete(id); counts[id] = Math.max(0, (counts[id] || 1) - 1); paint();
        return;
      }
      b.set(likeRef, { userId: u.uid, memberId: id, createdAt: serverTimestamp() });
      b.set(statRef, { count: increment(1) }, { merge: true });
      await b.commit();
      mine.add(id); counts[id] = (counts[id] || 0) + 1; paint();
    } catch (e) { console.error(e); msg('Не вдалося поставити лайк'); }
  }

  onAuthStateChanged(auth, () => load());
  document.addEventListener('DOMContentLoaded', load);
  window.addEventListener('volomap:team-ready', paint);          // index.js перебудував картки команди
  const about = document.getElementById('screen-about');
  if (about) {
    new MutationObserver(() => { if (cards().some(c => !c.querySelector('.team-like-btn'))) paint(); })
      .observe(about, { childList: true, subtree: true });
  }
  load();
})();


// Аватарка профілю: стиснуте фото (data URL, до ~150 КБ) у полі users/{uid}.avatar
window.firebaseSaveAvatar = async (dataUrl) => {
  const u = auth.currentUser;
  if (!u) throw new Error("Користувач не авторизований.");
  await updateDoc(doc(db, "users", u.uid), { avatar: dataUrl || "", updatedAt: serverTimestamp() });
};
