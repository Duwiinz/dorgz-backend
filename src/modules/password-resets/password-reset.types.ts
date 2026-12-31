/**
 * src/modules/password-resets/password-reset.types.ts
 *
 * Password reset OTP and reset-token domain types.
 */

import type { Timestamp } from "firebase-admin/firestore";

export interface PasswordReset {
  id: string;

  userId: string;

  email: string;

  otpHash: string;

  expiresAt: Timestamp;

  attempts: number;

  used: boolean;

  verifiedAt?: Timestamp;

  resetTokenHash: string | null;

  resetTokenExpiresAt: Timestamp | null;

  resetTokenUsed: boolean;

  passwordResetAt?: Timestamp;

  createdAt: Timestamp;

  updatedAt: Timestamp;
}
