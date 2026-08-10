/**
 * src/modules/refresh-tokens/refresh-token.repository.ts
 */

import type { Firestore } from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { RefreshToken } from "./refresh-token.types";

export class RefreshTokenRepository extends BaseRepository<RefreshToken> {
  constructor(db: Firestore) {
    super(db, Collections.REFRESH_TOKENS);
  }

  async findByHashedToken(
    hashedToken: string
  ): Promise<RefreshToken | null> {
    const snapshot = await this.collection
      .where("hashedToken", "==", hashedToken)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    return snapshot.docs[0].data() as RefreshToken;
  }

  async findByUser(
    userId: string
  ): Promise<RefreshToken[]> {
    const snapshot = await this.collection
      .where("userId", "==", userId)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as RefreshToken
    );
  }

  async createToken(
    token: RefreshToken
  ): Promise<void> {
    await this.collectionRef.doc(token.id).set(token);
  }
}
