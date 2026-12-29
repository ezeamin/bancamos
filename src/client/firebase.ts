"use client";
import { getApps, initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  connectAuthEmulator,
  initializeAuth,
  signInAnonymously,
  type Auth,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  disableNetwork,
  enableNetwork,
  initializeFirestore,
  type Firestore,
} from "firebase/firestore";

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
  // Safari can hold back a streamed update until the next one arrives, which froze the table.
  // With long polling every update closes its response, so nothing is left waiting.
  const safari = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent);
  const db = initializeFirestore(app, safari ? { experimentalForceLongPolling: true } : {});
  if (config.emulators) {
    const host = window.location.hostname;
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, 8085);
  }
  return (client = { auth, db });
}

/** Opens the live connection again. Used when it proves to be stuck. */
export async function reconnect(config: WebConfig) {
  const { db } = firebase(config);
  await disableNetwork(db);
  await enableNetwork(db);
}

/** The guest identity: created silently once per browser. */
export async function guest(config: WebConfig) {
  const { auth } = firebase(config);
  await auth.authStateReady();
  return auth.currentUser ?? (await signInAnonymously(auth)).user;
}
