// firebase-app.js — зв'язок сайту (script.js) із Firebase.
// Підключається в index.html:  <script type="module" src="firebase-app.js"></script>
import { auth, db } from "./firebase-config.js";
import {
  collection, doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch,
  query, where, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged,
  GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail, signOut
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";

const googleProvider = new GoogleAuthProvider();

let isCreatingAccount = false;
let unsubProfile = null, unsubApps = null, unsubOrgInit = null, unsubOrgApps = null;
let orgActive = false;

// ------------------------------------------------------------------
// Профіль
// ------------------------------------------------------------------
async function getUserProfile(firebaseUser) {
  const ref = doc(db, "users", firebaseUser.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return { uid: firebaseUser.uid, ...snap.data(), email: firebaseUser.email || "" };
  }
  // перший вхід (наприклад через Google) — створюємо профіль волонтера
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
    organizerStatus: "none",
    bonus: 0,
    lifetimeEarned: 0,
    hours: 0,
    banned: false
  };
  await setDoc(ref, { ...profile, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return profile;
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
  }
});

// ------------------------------------------------------------------
// Автентифікація
// ------------------------------------------------------------------
window.firebaseRegister = async (profile, password) => {
  isCreatingAccount = true;
  try {
    const cred = await createUserWithEmailAndPassword(auth, profile.email, password);
    await setDoc(doc(db, "users", cred.user.uid), {
      ...profile,
      uid: cred.user.uid,
      email: cred.user.email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    startListeners(cred.user);
    return { ...profile, uid: cred.user.uid, email: cred.user.email };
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
