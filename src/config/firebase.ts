/**
 * src/config/firebase.ts
 *
 * Firebase Admin SDK — initialised exactly once.
 *
 * Local development:  reads FIREBASE_SERVICE_ACCOUNT_PATH from env → loads JSON credential.
 * Cloud Functions:    path is empty → Admin SDK uses Application Default Credentials (ADC).
 *
 * The `admin.apps.length === 0` guard prevents double-initialisation if this
 * module is imported by multiple entry points (e.g., test harnesses).
 */

import * as admin from "firebase-admin";
import path from "path";
import fs from "fs";
import { config } from "./env";
import { logger } from "../utils/logger";

// ─── Initialisation ───────────────────────────────────────────────────────────

if (admin.apps.length === 0) {
  const serviceAccountPath = config.firebase.serviceAccountPath;

  if (serviceAccountPath) {
    const resolvedPath = path.resolve(__dirname, "../../", serviceAccountPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(
        `[firebase] Service account file not found at: ${resolvedPath}\n` +
        `Set FIREBASE_SERVICE_ACCOUNT_PATH correctly in your .env file.\n` +
        `Download from: Firebase Console → Project Settings → Service Accounts.`
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const serviceAccount = require(resolvedPath) as admin.ServiceAccount;
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    logger.info("[firebase] Initialised with explicit service account.");
  } else {
    // Running inside Firebase Cloud Functions — use default credentials.
    admin.initializeApp();
    logger.info(
      "[firebase] Initialised with Application Default Credentials."
    );
  }
}

// ─── Exports — use these everywhere, never call admin.initializeApp() again ──

/** Firestore database instance */
export const db = admin.firestore();

/** Firebase Auth instance */
export const auth = admin.auth();

/** Raw admin namespace — prefer named exports above */
export { admin };
