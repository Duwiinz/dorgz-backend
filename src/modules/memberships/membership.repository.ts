/**
 * src/modules/memberships/membership.repository.ts
 *
 * Membership Firestore repository.
 */

import type { Firestore } from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { Membership } from "./membership.types";
import { MembershipStatus } from "./membership.types";

export class MembershipRepository extends BaseRepository<Membership> {
  constructor(db: Firestore) {
    super(db, Collections.MEMBERSHIPS);
  }

  /**
   * Find a membership by user and organization.
   */
  async findByUserAndOrganization(
    userId: string,
    organizationId: string
  ): Promise<Membership | null> {
    const snapshot = await this.collection
      .where("userId", "==", userId)
      .where("organizationId", "==", organizationId)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    return snapshot.docs[0].data() as Membership;
  }

  /**
   * Get all memberships belonging to a user.
   */
  async findByUser(userId: string): Promise<Membership[]> {
    const snapshot = await this.collection
      .where("userId", "==", userId)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Membership
    );
  }

  /**
   * Get all members of an organization.
   */
  async findByOrganization(
    organizationId: string
  ): Promise<Membership[]> {
    const snapshot = await this.collection
      .where("organizationId", "==", organizationId)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Membership
    );
  }

  /**
   * Get memberships by status.
   */
  async findByStatus(
    status: MembershipStatus
  ): Promise<Membership[]> {
    const snapshot = await this.collection
      .where("status", "==", status)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Membership
    );
  }

  /**
   * Get pending memberships for an organization.
   */
  async findPendingByOrganization(
    organizationId: string
  ): Promise<Membership[]> {
    const snapshot = await this.collection
      .where("organizationId", "==", organizationId)
      .where("status", "==", MembershipStatus.PENDING)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Membership
    );
  }
}
