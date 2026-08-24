/**
 * src/modules/users/user.repository.ts
 *
 * User Firestore repository.
 */

import type { Firestore } from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { User } from "./user.types";
import { UserStatus } from "./user.types";

export class UserRepository extends BaseRepository<User> {
  constructor(db: Firestore) {
    super(db, Collections.USERS);
  }

  /**
   * Finds a user by email.
   */
  async findByEmail(email: string): Promise<User | null> {
    const snapshot = await this.collectionRef
      .where("email", "==", email)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    const doc = snapshot.docs[0];

    return {
      ...doc.data(),
      id: doc.id,
    } as User;
  }

  /**
   * Checks whether an email already exists.
   */
  async existsByEmail(email: string): Promise<boolean> {
    return (await this.findByEmail(email)) !== null;
  }

  /**
   * Finds a user by phone number.
   */
  async findByPhoneNumber(phoneNumber: string): Promise<User | null> {
  const snapshot = await this.collection
    .where("phoneNumber", "==", phoneNumber)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const doc = snapshot.docs[0];

  return {
    ...doc.data(),
    id: doc.id,
  } as User;
}

  /**
   * Finds users by status.
   */
  async findByStatus(status: UserStatus): Promise<User[]> {
  const snapshot = await this.collection
    .where("status", "==", status)
    .get();

  return snapshot.docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }) as User);
}
}
