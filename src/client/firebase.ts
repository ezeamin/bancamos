"use client";
import { getApps, initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  connectAuthEmulator,
  initializeAuth,
  signInAnonymously,
  type Auth,
} from "firebase/auth";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";

export type WebConfig = {
  projectId: string;
  apiKey: string;
  emulators: boolean;
  /** Test mode: simulated players and made-up cards. */
  debug: boolean;
};

let client: { auth: Auth; db: Firestore } | null = null;

export function firebase(config: WebConfig) {
  if (client) return client;
  const app = getApps()[0] ?? initializeApp(config);
  const auth = initializeAuth(app, { persistence: browserLocalPersistence });
  const db = getFirestore(app);
  if (config.emulators) {
    const host = window.location.hostname;
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, 8085);
  }
  return (client = { auth, db });
}

/** The guest identity: created silently once per browser. */
export async function guest(config: WebConfig) {
  const { auth } = firebase(config);
  await auth.authStateReady();
  return auth.currentUser ?? (await signInAnonymously(auth)).user;
}
