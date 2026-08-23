/**
 * src/modules/email-verifications/email-verification.repository.ts
 *
 * Firestore repository for email verification records.
 */

import {
  Timestamp,
  type Firestore,
} from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { EmailVerification } from "./email-verification.types";

export class EmailVerificationRepository
  extends BaseRepository<EmailVerification> {

  constructor(db: Firestore) {
    super(db, Collections.EMAIL_VERIFICATIONS);
  }

  /**
   * Find a verification record by its hashed token.
   */
  async findByTokenHash(
    tokenHash: string
  ): Promise<EmailVerification | null> {
    const snapshot = await this.collection
      .where("tokenHash", "==", tokenHash)
      .where("used", "==", false)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    return snapshot.docs[0].data() as EmailVerification;
  }

  /**
   * Find the most recent verification
   * record for a user.
   */
  async findLatestByUser(
    userId: string
  ): Promise<EmailVerification | null> {
    const snapshot = await this.collection
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    return snapshot.docs[0].data() as EmailVerification;
  }

  /**
   * Mark a verification token as used.
   */
  async markAsVerified(
  verificationId: string
): Promise<void> {
  const now = Timestamp.now();

  await this.collection
    .doc(verificationId)
    .update({
      used: true,
      verifiedAt: now,
      updatedAt: now,
    });
}
}
