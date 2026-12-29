import "server-only";
import type { WebConfig } from "@/client/firebase";
import { debugOn } from "@/server/debug";

/** Public Firebase settings, read when the page is served so the image fits any project. */
export function webConfig(): WebConfig {
  const projectId = process.env.GCP_PROJECT_ID ?? "demo-bancamos";
  return {
    projectId,
    apiKey: process.env.FIREBASE_API_KEY ?? "demo",
    emulators: !!process.env.FIRESTORE_EMULATOR_HOST,
    debug: debugOn(),
  };
}
