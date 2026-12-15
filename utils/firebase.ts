import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";

let app: FirebaseApp | undefined;
let db: Firestore | undefined;

export function getFirebaseApp(): FirebaseApp {
  if (!import.meta.client) {
    throw new Error("Firebase is only available in the browser");
  }

  if (app) return app;

  const existing = getApps()[0];
  if (existing) {
    app = existing;
    return app;
  }

  const config = useRuntimeConfig().public.firebase;
  const projectId = String(config?.projectId || "").trim();
  const apiKey = String(config?.apiKey || "").trim();
  const appId = String(config?.appId || "").trim();

  if (!projectId || !apiKey || !appId) {
    throw new Error(
      "Firebase client is not configured. Set NUXT_PUBLIC_FIREBASE_API_KEY, NUXT_PUBLIC_FIREBASE_PROJECT_ID, and NUXT_PUBLIC_FIREBASE_APP_ID.",
    );
  }

  app = initializeApp({
    apiKey,
    authDomain:
      String(config?.authDomain || "").trim() || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket:
      String(config?.storageBucket || "").trim() ||
      `${projectId}.appspot.com`,
    messagingSenderId: String(config?.messagingSenderId || "").trim(),
    appId,
  });

  return app;
}

export function getVetoFirestore(): Firestore {
  if (db) return db;
  db = getFirestore(getFirebaseApp());
  return db;
}

/** Keep legacy Firestore collection paths so existing stream data stays intact. */
export const VETO_COLLECTION = "fatwatEntries";
export const VETO_SETTINGS_COLLECTION = "fatwatSettings";
export const VETO_OBS_SETTINGS_DOC = "obs";
export const VETO_LOG_COLLECTION = "fatwatActionLogs";

export type VetoEntry = {
  id: string;
  name: string;
  score: number;
  createdAt: number;
  /** When false, name is hidden from the OBS ticker. Default true. */
  visible: boolean;
};

export function mapVetoEntry(
  id: string,
  data: Record<string, unknown>,
): VetoEntry {
  return {
    id,
    name: String(data.name ?? ""),
    score: Number(data.score ?? 0),
    createdAt: Number(data.createdAt ?? 0),
    visible: data.visible === false ? false : true,
  };
}

export function firebaseErrorMessage(error: unknown): string {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error);

  if (/PERMISSION_DENIED|Missing or insufficient permissions/i.test(message)) {
    return "لا توجد صلاحية للوصول إلى Firestore. راجع قواعد الأمان في Firebase.";
  }
  if (/not configured|Firebase client is not configured/i.test(message)) {
    return "إعدادات Firebase غير مكتملة";
  }
  return message.slice(0, 300) || "فشل طلب Firebase";
}
