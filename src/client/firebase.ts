"use client";
import { getApps, initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  connectAuthEmulator,
  initializeAuth,
  signInAnonymously,
  type Auth,
  type User,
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

/**
 * The sign-in library waits up to a minute for a connection that died, and has no setting for it.
 * Its requests get a short limit here; `guest` and `act` ask again.
 */
const SIGN_IN_MS = 6000;
function limitSignIn() {
  const original = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!/\/(identitytoolkit|securetoken)\.googleapis\.com\//.test(url)) {
      return original(input, init);
    }
    return original(input, { ...init, signal: AbortSignal.timeout(SIGN_IN_MS) });
  };
}

/** Runs it again when it fails, with a short pause. The last failure is thrown. */
export async function retry<T>(times: number, run: () => Promise<T>): Promise<T> {
  for (let left = times - 1; ; left--) {
    try {
      return await run();
    } catch (e) {
      if (left <= 0) throw e;
      await new Promise((r) => setTimeout(r, 400));
    }
  }
}

let client: { auth: Auth; db: Firestore } | null = null;

export function firebase(config: WebConfig) {
  if (client) return client;
  limitSignIn();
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
export function guest(config: WebConfig) {
  const { auth } = firebase(config);
  // one sign-in at a time: two at once would leave this phone with two identities
  return (entering ??= (async () => {
    await auth.authStateReady();
    return auth.currentUser ?? (await retry(3, () => signInAnonymously(auth))).user;
  })().finally(() => (entering = null)));
}
let entering: Promise<User> | null = null;
