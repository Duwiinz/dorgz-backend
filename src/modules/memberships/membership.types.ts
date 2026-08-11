/**
 * src/modules/memberships/membership.types.ts
 *
 * Membership domain model.
 *
 * A Membership represents a user's relationship with a specific organization.
 *
 * A single User can have multiple Memberships across different organizations.
 */

import type { Timestamp } from "firebase-admin/firestore";

/**
 * Membership lifecycle.
 */
export enum MembershipStatus {
  PENDING = "pending",
  ACTIVE = "active",
  REJECTED = "rejected",
  SUSPENDED = "suspended",
  INACTIVE = "inactive",
}

export enum MembershipRole {
  MEMBER = "member",
  EXECUTIVE = "executive",
  SECRETARY = "secretary",
  ASSISTANTSECRETARY = "assistant secretary",
  FINANCIALSECRETARY = "financial secretary",
  PRO = "pro",
  ASSISTANTPRO = "assistant pro",
  PRESIDENT = "president",
  VICEPRESIDENT = "vice president",
  PROVOST = "provost",
  ASSISTANTPROVOST = "assistant provost",
  TREASURER = "treasurer",
  ASSISTANTTREASURER = "assistant treasurer",
  PASTOR = "pastor",
  CHAPLAIN = "chaplain",
  PARISHPRIEST = "parish priest",
  ADMIN = "admin",
}

/**
 * Membership entity.
 */
export interface Membership {
  // ─────────────────────────────
  // Identity
  // ─────────────────────────────
  id: string;

  userId: string;

  organizationId: string;

  // ─────────────────────────────
  // Organization Structure
  // ─────────────────────────────
  membershipStatus: MembershipStatus;

  role: MembershipRole;

  roleId?: string;

  positionId?: string;

  departmentId?: string;

  branchId?: string;

  membershipNumber?: string;

  isExecutive: boolean;
  // ─────────────────────────────
  // Approval
  // ─────────────────────────────
  approvedBy?: string;
  approvedAt?: Timestamp;

  rejectionReason?: string;
  rejectedBy?: string;
  rejectedAt?: Timestamp;
  // ─────────────────────────────
  // Audit
  // ─────────────────────────────
  joinedAt: Timestamp;

  createdAt: Timestamp;

  updatedAt: Timestamp;

    // ─────────────────────────────
  // Archive
  // ─────────────────────────────
  archivedAt?: Timestamp;

  archivedBy?: string;
}
