import { Firestore } from "@google-cloud/firestore";
import { GoogleAuth, JWT } from "google-auth-library";

let db: Firestore | undefined;

function normalizePrivateKey(key: string): string {
  return key.replace(/\\n/g, "\n").trim();
}

function readFirebaseConfig() {
  const config = useRuntimeConfig();
  const projectId = String(config.firebaseProjectId || "").trim();
  const clientEmail = String(config.firebaseClientEmail || "").trim();
  const privateKey = normalizePrivateKey(
    String(config.firebasePrivateKey || ""),
  );

  if (!projectId || !clientEmail || !privateKey) {
    throw createError({
      statusCode: 500,
      statusMessage: "Firebase Admin is not configured",
    });
  }

  return { projectId, clientEmail, privateKey };
}

/**
 * Firestore via JWT authClient (avoids deprecated GoogleAuth `credentials` /
 * `keyFilename` options that firebase-admin's cert() still uses internally).
 */
export function getFatwatDb(): Firestore {
  if (db) return db;

  const { projectId, clientEmail, privateKey } = readFirebaseConfig();

  const authClient = new JWT({
    email: clientEmail,
    key: privateKey,
    scopes: [
      "https://www.googleapis.com/auth/cloud-platform",
      "https://www.googleapis.com/auth/datastore",
    ],
  });

  const auth = new GoogleAuth({
    authClient,
    projectId,
  });

  db = new Firestore({
    projectId,
    // Supported by google-gax; preferred over deprecated `credentials`.
    auth,
  } as ConstructorParameters<typeof Firestore>[0]);

  return db;
}

export const FATWAT_COLLECTION = "fatwatEntries";
export const FATWAT_SETTINGS_COLLECTION = "fatwatSettings";
export const FATWAT_OBS_SETTINGS_DOC = "obs";

export type FatwatEntry = {
  id: string;
  name: string;
  score: number;
  createdAt: number;
};

export function mapFirebaseError(error: unknown): never {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error);

  if (/PERMISSION_DENIED|SERVICE_DISABLED|has not been used/i.test(message)) {
    throw createError({
      statusCode: 503,
      statusMessage:
        "Cloud Firestore is disabled for this Firebase project. Enable Firestore in the Firebase console, then retry.",
      data: {
        enableUrl:
          "https://console.firebase.google.com/project/qydhanamesstream/firestore",
      },
    });
  }

  throw createError({
    statusCode: 500,
    statusMessage: "Firebase request failed",
    data: { detail: message.slice(0, 300) },
  });
}
