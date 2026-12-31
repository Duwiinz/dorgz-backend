/**
 * src/modules/password-resets/password-reset.repository.ts
 *
 * Firestore repository for password reset OTP records.
 *
 * All queries use single-field equality filters to avoid requiring
 * composite Firestore indexes.
 */

import {
  Timestamp,
  type Firestore,
} from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { PasswordReset } from "./password-reset.types";

export class PasswordResetRepository extends BaseRepository<PasswordReset> {
  constructor(db: Firestore) {
    super(db, Collections.PASSWORD_RESETS);
  }

  /**
   * Fetch all password reset records for an email address.
   */
  async findByEmail(
    email: string
  ): Promise<PasswordReset[]> {
    const snapshot = await this.collection
      .where("email", "==", email)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as PasswordReset
    );
  }

  /**
   * Find a password reset record by the SHA-256 hash of its reset token.
   */
  async findByResetTokenHash(
    resetTokenHash: string
  ): Promise<PasswordReset | null> {
    const snapshot = await this.collection
      .where("resetTokenHash", "==", resetTokenHash)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    return snapshot.docs[0].data() as PasswordReset;
  }

  /**
   * Invalidate all unused OTP records for the given email.
   */
  async invalidateUnusedByEmail(
    email: string
  ): Promise<void> {
    const records = await this.findByEmail(email);
    const unused = records.filter((record) => !record.used);

    if (unused.length === 0) {
      return;
    }

    const now = Timestamp.now();
    const batch = this.db.batch();

    for (const record of unused) {
      batch.update(this.collection.doc(record.id), {
        used: true,
        updatedAt: now,
      });
    }

    await batch.commit();
  }
}
