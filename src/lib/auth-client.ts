"use client";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type UserCredential,
} from "firebase/auth";
import { getFirebaseAuth, googleProvider } from "@/lib/firebase/client";

async function establishSession(credential: UserCredential) {
  const idToken = await credential.user.getIdToken();
  const res = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) throw new Error("Sitzung konnte nicht erstellt werden.");
}

export async function registerWithEmail(name: string, email: string, password: string) {
  const credential = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password);
  if (name) await updateProfile(credential.user, { displayName: name });
  await establishSession(credential);
}

export async function loginWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  await establishSession(credential);
}

export async function loginWithGoogle() {
  const credential = await signInWithPopup(getFirebaseAuth(), googleProvider);
  await establishSession(credential);
}

export async function logout() {
  await fetch("/api/session", { method: "DELETE" });
  await firebaseSignOut(getFirebaseAuth());
}

export function friendlyAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  const map: Record<string, string> = {
    "auth/email-already-in-use": "Diese E-Mail-Adresse wird bereits verwendet.",
    "auth/invalid-email": "Ungültige E-Mail-Adresse.",
    "auth/weak-password": "Das Passwort muss mindestens 6 Zeichen lang sein.",
    "auth/user-not-found": "Kein Konto mit dieser E-Mail-Adresse gefunden.",
    "auth/wrong-password": "Falsches Passwort.",
    "auth/invalid-credential": "E-Mail oder Passwort ist falsch.",
    "auth/too-many-requests": "Zu viele Versuche. Bitte später erneut versuchen.",
    "auth/popup-closed-by-user": "Anmeldung abgebrochen.",
    "auth/invalid-api-key": "Firebase ist noch nicht konfiguriert. Bitte .env prüfen.",
  };
  if (code) return map[code] ?? "Etwas ist schiefgelaufen. Bitte versuche es erneut.";
  if (error instanceof Error && error.message.includes("Firebase ist nicht konfiguriert")) {
    return "Firebase ist noch nicht konfiguriert. Bitte .env prüfen.";
  }
  return "Etwas ist schiefgelaufen. Bitte versuche es erneut.";
}
