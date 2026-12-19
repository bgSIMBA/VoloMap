// firebase-config.js — єдине місце, де ініціалізується Firebase.
// Його імпортують і сайт (firebase-app.js), і адмін-панель (admin.js).
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDbZ7ulyyTDtwifltQwVC3VrhFvDoyRobw",
  authDomain: "volomap-57bea.firebaseapp.com",
  projectId: "volomap-57bea",
  storageBucket: "volomap-57bea.firebasestorage.app",
  messagingSenderId: "1090207410336",
  appId: "1:1090207410336:web:cc1d74b3eefe04d06041c5"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

