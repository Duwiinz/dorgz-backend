/**
 * src/config/firebase.ts
 *
 * Firebase Admin SDK — initialised exactly once.
 *
 * Supports:
 * 1. Local development via service-account.json
 * 2. Production (Render/Railway/Cloud Run) via environment variables
 */

import * as admin from "firebase-admin";
import fs from "fs";
import path from "path";
import { config } from "./env";
import { logger } from "../utils/logger";

if (admin.apps.length === 0) {
  const {
    serviceAccountPath,
    projectId,
    clientEmail,
    privateKey,
  } = config.firebase;

  // Production (Render, Railway, etc.)
  if (projectId && clientEmail && privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, "\n"),
      }),
    });

    logger.info("[firebase] Initialised using environment variables.");
  }

  // Local development
  else if (serviceAccountPath) {
    const resolvedPath = path.resolve(__dirname, "../../", serviceAccountPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(
        `[firebase] Service account file not found at: ${resolvedPath}`
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const serviceAccount = require(resolvedPath) as admin.ServiceAccount;

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    logger.info("[firebase] Initialised using service-account.json.");
  }

  else {
    throw new Error(
      "Firebase credentials not found. Configure either FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_PROJECT_ID/FIREBASE_CLIENT_EMAIL/FIREBASE_PRIVATE_KEY."
    );
  }
}

export const db = admin.firestore();
export const auth: admin.auth.Auth = admin.auth();
export { admin };
