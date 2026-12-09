// functions/index.js — серверна логіка бонусів (потрібен тариф Blaze)
const { onDocumentUpdated, onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();
const { FieldValue } = admin.firestore;

const MULT = { 'Легко': 1, 'Середньо': 1.5, 'Складно': 2 };

// +20 бонусів за реєстрацію
exports.welcomeBonus = onDocumentCreated('users/{uid}', async (event) => {
  const uid = event.params.uid;
  const batch = db.batch();
  batch.update(db.doc(`users/${uid}`), { bonus: 20, lifetimeEarned: 20 });
  batch.set(db.collection('bonusTransactions').doc(), {
    userId: uid, amount: 20, type: 'registration', reason: 'Бонус за реєстрацію',
    by: 'system', createdAt: FieldValue.serverTimestamp()
  });
  await batch.commit();
});

// Бонус, коли організатор (або адмін) ставить статус «completed»
exports.awardOnComplete = onDocumentUpdated('applications/{id}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (before.status === after.status) return;
  if (after.status !== 'completed' || after.bonusAwarded) return;

  // складність і формат — з ініціативи, а не із заявки
  const initSnap = await db.doc(`initiatives/${after.initiativeId}`).get();
  const init = initSnap.exists ? initSnap.data() : {};

  const hours = Math.min(Number(after.hours) || 0, 8);
  const amount = init.format === 'Онлайн'
    ? 30
    : Math.round(hours * 10 * (MULT[init.difficulty] || 1));
  if (amount <= 0) return;

  const appRef = event.data.after.ref;
  await db.runTransaction(async (t) => {
    const fresh = await t.get(appRef);
    if (fresh.data().bonusAwarded) return;      // захист від подвійного нарахування

    t.update(db.doc(`users/${after.userId}`), {
      bonus: FieldValue.increment(amount),
      lifetimeEarned: FieldValue.increment(amount),
      hours: FieldValue.increment(hours)
    });
    t.set(db.collection('bonusTransactions').doc(), {
      userId: after.userId, amount, type: 'participation',
      reason: `Участь: ${after.initiativeTitle} (${hours} год)`,
      by: 'system', createdAt: FieldValue.serverTimestamp()
    });
    t.update(appRef, { bonusAwarded: true, bonusAmount: amount });
  });
});

// Обмін бонусів на знижку (ціна береться з бази, а не від клієнта)
exports.redeemDiscount = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Увійдіть в акаунт');
  const discountId = String((req.data && req.data.discountId) || '');
  if (!discountId) throw new HttpsError('invalid-argument', 'Не вказано знижку');

  const code = 'VM-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const userRef = db.doc(`users/${req.auth.uid}`);
  const discRef = db.doc(`discounts/${discountId}`);

  await db.runTransaction(async (t) => {
    const [userSnap, discSnap] = await Promise.all([t.get(userRef), t.get(discRef)]);
    if (!discSnap.exists || discSnap.data().active !== true) throw new HttpsError('not-found', 'Знижка недоступна');
    const cost = Number(discSnap.data().cost);
    if (!Number.isFinite(cost) || cost <= 0) throw new HttpsError('failed-precondition', 'Невірна ціна знижки');

    const user = userSnap.data() || {};
    if (user.banned === true) throw new HttpsError('permission-denied', 'Акаунт заблоковано');
    if ((user.bonus || 0) < cost) throw new HttpsError('failed-precondition', 'Недостатньо бонусів');

    t.update(userRef, { bonus: FieldValue.increment(-cost) });
    t.set(db.collection('bonusTransactions').doc(), {
      userId: req.auth.uid, amount: -cost, type: 'redeem',
      reason: `${String(discSnap.data().title || 'Обмін на знижку').slice(0, 80)} (${code})`,
      by: 'user', createdAt: FieldValue.serverTimestamp()
    });
  });
  return { ok: true, code };
});
