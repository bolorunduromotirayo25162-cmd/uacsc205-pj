// Firebase modules are loaded from Google's browser CDN so this static site
// can run without a bundler or local package installation.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAnalytics,
  logEvent,
  setUserId,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// This object identifies the existing Firebase project. Security is enforced
// by Firebase Authentication and Firestore Rules, not by hiding these values.
const firebaseConfig = {
  apiKey: "AIzaSyBbUZFdOxA504kcC_-E9IlwLqCripWkPYE",
  authDomain: "uniabuja-restaurant.firebaseapp.com",
  projectId: "uniabuja-restaurant",
  storageBucket: "uniabuja-restaurant.firebasestorage.app",
  messagingSenderId: "187526129326",
  appId: "1:187526129326:web:336634ff64b81ad1776f3f",
  measurementId: "G-3H8NXJWM4M",
};
// Create the shared Firebase application and the services used by both pages.
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// Analytics is optional because it may not work on a local file:// page.
let analytics = null;
try {
  analytics = getAnalytics(app);
} catch {
  /* Analytics may be unavailable in local development. */
}

// Export one consistent service layer for the public and admin scripts.
export {
  app,
  auth,
  db,
  analytics,
  logEvent,
  setUserId,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
};
