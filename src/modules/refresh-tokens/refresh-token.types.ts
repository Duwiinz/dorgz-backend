/**
 * src/modules/refresh-tokens/refresh-token.types.ts
 *
 * Refresh Token domain model.
 *
 * Refresh Tokens maintain authenticated sessions
 * without requiring users to log in repeatedly.
 */

import type { Timestamp } from "firebase-admin/firestore";

/**
 * Refresh Token entity.
 */
export interface RefreshToken {
  // ─────────────────────────────
  // Identity
  // ─────────────────────────────
  id: string;

  userId: string;

  deviceSessionId: string;

  hashedToken: string;

  // ─────────────────────────────
  // Status
  // ─────────────────────────────
  isRevoked: boolean;

  revokedAt?: Timestamp;

  expiresAt: Timestamp;

  // ─────────────────────────────
  // Audit
  // ─────────────────────────────
  createdAt: Timestamp;

  updatedAt: Timestamp;
}
