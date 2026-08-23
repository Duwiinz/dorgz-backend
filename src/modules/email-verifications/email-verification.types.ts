/**
 * src/modules/email-verifications/email-verification.types.ts
 *
 * Email verification domain types.
 */

import type { Timestamp } from "firebase-admin/firestore";

export interface EmailVerification {
  id: string;

  userId: string;

  email: string;

  tokenHash: string;

  expiresAt: Timestamp;

  verifiedAt?: Timestamp;

  used: boolean;

  createdAt: Timestamp;

  updatedAt: Timestamp;
}
