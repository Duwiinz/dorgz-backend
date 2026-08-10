/**
 * src/modules/permissions/permission.types.ts
 *
 * Permission domain model.
 *
 * Permissions represent the smallest unit of authorization.
 *
 * Roles are simply collections of permissions.
 */

import type { Timestamp } from "firebase-admin/firestore";

/**
 * Groups permissions by feature/module.
 */
export enum PermissionCategory {
  ORGANIZATION = "organization",
  MEMBER = "member",
  ROLE = "role",
  ATTENDANCE = "attendance",
  EVENT = "event",
  FINANCE = "finance",
  DOCUMENT = "document",
  REPORT = "report",
  NOTIFICATION = "notification",
  SUBSCRIPTION = "subscription",
  SETTINGS = "settings",
}

/**
 * Permission entity.
 */
export interface Permission {
  // ─────────────────────────────
  // Identity
  // ─────────────────────────────
  id: string;

  // ─────────────────────────────
  // Permission Information
  // ─────────────────────────────
  displayName: string;

  slug: string;

  description: string;

  category: PermissionCategory;

  // ─────────────────────────────
  // Behaviour
  // ─────────────────────────────
  isSystemPermission: boolean;

  // ─────────────────────────────
  // Audit
  // ─────────────────────────────
  createdAt: Timestamp;

  updatedAt: Timestamp;
}
