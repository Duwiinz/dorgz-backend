/**
 * src/modules/audit-logs/audit-log.repository.ts
 */

import type { Firestore } from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { AuditLog } from "./audit-log.types";
import { AuditAction, AuditEntity } from "./audit-log.types";

export class AuditLogRepository extends BaseRepository<AuditLog> {
  constructor(db: Firestore) {
    super(db, Collections.AUDIT_LOGS);
  }

  async findByUser(
    userId: string
  ): Promise<AuditLog[]> {
    const snapshot = await this.collection
      .where("userId", "==", userId)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as AuditLog
    );
  }

  async findByOrganization(
    organizationId: string
  ): Promise<AuditLog[]> {
    const snapshot = await this.collection
      .where("organizationId", "==", organizationId)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as AuditLog
    );
  }

  async findByAction(
    action: AuditAction
  ): Promise<AuditLog[]> {
    const snapshot = await this.collection
      .where("action", "==", action)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as AuditLog
    );
  }

  async findByEntity(
    entity: AuditEntity
  ): Promise<AuditLog[]> {
    const snapshot = await this.collection
      .where("entity", "==", entity)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as AuditLog
    );
  }

  async createLog(
    log: AuditLog
  ): Promise<void> {
    await this.collectionRef.doc(log.id).set(log);
  }
}
