/**
 * src/modules/memberships/membership.repository.ts
 *
 * Membership Firestore repository.
 */

import { randomInt } from "crypto";
import {
  FieldValue,
  Timestamp,
  type DocumentData,
  type Firestore,
  type UpdateData,
} from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { Membership } from "./membership.types";
import { MembershipStatus } from "./membership.types";

import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";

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
   * Get all ACTIVE memberships for a user across all organizations.
   *
   * Used during login to verify the user has at least one
   * approved organization membership.
   *
   * A user can belong to multiple organizations, so this may
   * return more than one record.
   */
  async findActiveByUser(userId: string): Promise<Membership[]> {
    const snapshot = await this.collection
      .where("userId", "==", userId)
      .where("membershipStatus", "==", MembershipStatus.ACTIVE)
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
      .where("membershipStatus", "==", status)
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
      .where(
        "membershipStatus",
        "==",
        MembershipStatus.PENDING
      )
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Membership
    );
  }

  /**
   * Count ACTIVE memberships for an organization using server-side aggregation.
   */
  async countActiveByOrganization(
    organizationId: string
  ): Promise<number> {
    const snapshot = await this.collection
      .where("organizationId", "==", organizationId)
      .where(
        "membershipStatus",
        "==",
        MembershipStatus.ACTIVE
      )
      .count()
      .get();

    return snapshot.data().count;
  }

  /**
   * Approve a membership and atomically increment the
   * organization's memberCount.
   *
   * memberCount only reflects ACTIVE memberships.
   */
  async approveMembership(
    membershipId: string,
    approvedBy: string,
    organizationId: string
  ): Promise<void> {
    const now = Timestamp.now();

    await this.db.runTransaction(async (transaction) => {
      const membershipRef = this.collection.doc(membershipId);

      const membershipSnapshot =
        await transaction.get(membershipRef);

      if (!membershipSnapshot.exists) {
        throw new AppError(
          "Membership not found",
          404,
          ErrorCodes.MEMBERSHIP_NOT_FOUND
        );
      }

      const membership =
        membershipSnapshot.data() as Membership;

      if (
        membership.membershipStatus !==
        MembershipStatus.PENDING
      ) {
        throw new AppError(
          "Membership is not pending approval",
          409,
          ErrorCodes.INVALID_OPERATION
        );
      }

      if (
        membership.organizationId !== organizationId
      ) {
        throw new AppError(
          "Membership does not belong to this organization",
          400,
          ErrorCodes.INVALID_OPERATION
        );
      }

      const orgRef = this.db
        .collection(Collections.ORGANIZATIONS)
        .doc(organizationId);

      const membershipNumber =
        membership.membershipNumber ??
        String(randomInt(10000, 100000));

      transaction.update(membershipRef, {
        membershipStatus: MembershipStatus.ACTIVE,
        membershipNumber,
        approvedBy,
        approvedAt: now,
        updatedAt: now,
      });

      transaction.update(orgRef, {
        memberCount: FieldValue.increment(1),
        updatedAt: now,
      });
    });
  }

  /**
   * Create a membership directly in ACTIVE status and atomically
   * increment the organization's stored memberCount.
   */
  async createActiveMembership(
    membership: Membership
  ): Promise<void> {
    const now = Timestamp.now();

    await this.db.runTransaction(async (transaction) => {
      const membershipRef = this.collection.doc(membership.id);
      const orgRef = this.db
        .collection(Collections.ORGANIZATIONS)
        .doc(membership.organizationId);

      const orgSnapshot = await transaction.get(orgRef);

      const membershipNumber =
        membership.membershipNumber ??
        String(randomInt(10000, 100000));

      transaction.set(membershipRef, {
        ...membership,
        membershipStatus: MembershipStatus.ACTIVE,
        membershipNumber,
        updatedAt: now,
      });

      if (orgSnapshot.exists) {
        transaction.update(orgRef, {
          memberCount: FieldValue.increment(1),
          updatedAt: now,
        });
      }
    });
  }

  /**
   * Transition a membership's status and atomically sync the
   * organization's stored memberCount (clamped >= 0).
   */
  async updateMembershipStatus(
    membershipId: string,
    newStatus: MembershipStatus,
    actorId: string,
    reason?: string
  ): Promise<void> {
    const now = Timestamp.now();

    await this.db.runTransaction(async (transaction) => {
      const membershipRef = this.collection.doc(membershipId);
      const membershipSnapshot =
        await transaction.get(membershipRef);

      if (!membershipSnapshot.exists) {
        throw new AppError(
          "Membership not found",
          404,
          ErrorCodes.MEMBERSHIP_NOT_FOUND
        );
      }

      const membership =
        membershipSnapshot.data() as Membership;

      if (membership.membershipStatus === newStatus) {
        return;
      }

      const orgRef = this.db
        .collection(Collections.ORGANIZATIONS)
        .doc(membership.organizationId);
      const orgSnapshot = await transaction.get(orgRef);

      const membershipUpdate: UpdateData<DocumentData> = {
        membershipStatus: newStatus,
        updatedAt: now,
      };

      if (newStatus === MembershipStatus.ACTIVE) {
        membershipUpdate.approvedBy = actorId;
        membershipUpdate.approvedAt = now;
        membershipUpdate.membershipNumber =
          membership.membershipNumber ??
          String(randomInt(10000, 100000));
      } else if (newStatus === MembershipStatus.REJECTED) {
        membershipUpdate.rejectedBy = actorId;
        membershipUpdate.rejectedAt = now;
        membershipUpdate.rejectionReason = reason ?? null;
      }

      transaction.update(membershipRef, membershipUpdate);

      if (orgSnapshot.exists) {
        const wasActive =
          membership.membershipStatus ===
          MembershipStatus.ACTIVE;
        const willBeActive =
          newStatus === MembershipStatus.ACTIVE;

        if (!wasActive && willBeActive) {
          transaction.update(orgRef, {
            memberCount: FieldValue.increment(1),
            updatedAt: now,
          });
        } else if (wasActive && !willBeActive) {
          const currentCount =
            typeof orgSnapshot.data()?.memberCount === "number"
              ? (orgSnapshot.data()!.memberCount as number)
              : 0;

          transaction.update(orgRef, {
            memberCount:
              currentCount > 0 ? FieldValue.increment(-1) : 0,
            updatedAt: now,
          });
        }
      }
    });
  }

  /**
   * Reject a membership.
   *
   * Pending members do not affect memberCount. If a previously ACTIVE
   * membership is rejected, memberCount is atomically decremented (clamped >= 0).
   */
  async rejectMembership(
    membershipId: string,
    rejectedBy: string,
    reason?: string
  ): Promise<void> {
    await this.updateMembershipStatus(
      membershipId,
      MembershipStatus.REJECTED,
      rejectedBy,
      reason
    );
  }

  /**
   * Remove a membership and atomically decrement the organization's
   * stored memberCount (clamped >= 0) if the removed membership was ACTIVE.
   */
  async removeMembership(
    membershipId: string
  ): Promise<void> {
    const now = Timestamp.now();

    await this.db.runTransaction(async (transaction) => {
      const membershipRef = this.collection.doc(membershipId);
      const membershipSnapshot =
        await transaction.get(membershipRef);

      if (!membershipSnapshot.exists) {
        throw new AppError(
          "Membership not found",
          404,
          ErrorCodes.MEMBERSHIP_NOT_FOUND
        );
      }

      const membership =
        membershipSnapshot.data() as Membership;

      const orgRef = this.db
        .collection(Collections.ORGANIZATIONS)
        .doc(membership.organizationId);
      const orgSnapshot = await transaction.get(orgRef);

      transaction.delete(membershipRef);

      if (
        membership.membershipStatus ===
          MembershipStatus.ACTIVE &&
        orgSnapshot.exists
      ) {
        const currentCount =
          typeof orgSnapshot.data()?.memberCount === "number"
            ? (orgSnapshot.data()!.memberCount as number)
            : 0;

        transaction.update(orgRef, {
          memberCount:
            currentCount > 0 ? FieldValue.increment(-1) : 0,
          updatedAt: now,
        });
      }
    });
  }

  async findById(id: string): Promise<Membership | null> {
    const doc = await this.collection.doc(id).get();

    if (!doc.exists) {
      return null;
    }

    return doc.data() as Membership;
  }
}
