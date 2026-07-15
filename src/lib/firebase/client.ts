"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let cachedAuth: Auth | null = null;

/**
 * Lazily creates the Firebase Auth instance on first use, in the browser
 * only. Firebase validates the API key eagerly and throws if it's missing
 * or malformed, so this must never run at module-evaluation time — doing so
 * would crash every page (including ones that don't need auth) whenever
 * NEXT_PUBLIC_FIREBASE_* env vars aren't configured yet.
 */
export function getFirebaseAuth(): Auth {
  if (!isFirebaseConfigured) {
    throw new Error(
      "Firebase ist nicht konfiguriert. Bitte NEXT_PUBLIC_FIREBASE_* Variablen in .env setzen."
    );
  }
  if (cachedAuth) return cachedAuth;
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  cachedAuth = getAuth(app);
  return cachedAuth;
}

export const googleProvider = new GoogleAuthProvider();
