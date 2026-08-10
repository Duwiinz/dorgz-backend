/**
 * src/modules/device-sessions/device-session.repository.ts
 */

import type { Firestore } from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { DeviceSession } from "./device-session.types";

export class DeviceSessionRepository extends BaseRepository<DeviceSession> {
  constructor(db: Firestore) {
    super(db, Collections.DEVICE_SESSIONS);
  }

  async findByUser(
    userId: string
  ): Promise<DeviceSession[]> {
    const snapshot = await this.collection
      .where("userId", "==", userId)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as DeviceSession
    );
  }

  async findCurrentSession(
    userId: string
  ): Promise<DeviceSession | null> {
    const snapshot = await this.collection
      .where("userId", "==", userId)
      .where("isCurrent", "==", true)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    return snapshot.docs[0].data() as DeviceSession;
  }

  async createSession(
    session: DeviceSession
  ): Promise<void> {
    await this.collectionRef.doc(session.id).set(session);
  }
}
