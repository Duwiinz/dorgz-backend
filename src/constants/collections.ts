/**
 * src/constants/collections.ts
 *
 * Central registry of all Firestore collections.
 *
 * Rules:
 * - Every Firestore collection name must be defined here.
 * - Never hardcode collection names elsewhere.
 * - Import this file wherever a Firestore collection is needed.
 */

export const Collections = {
  // Core Domain
  ORGANIZATIONS: "organizations",
  USERS: "users",
  MEMBERSHIPS: "memberships",

  // RBAC
  ROLES: "roles",
  PERMISSIONS: "permissions",

  // Authentication
  REFRESH_TOKENS: "refresh_tokens",
  DEVICE_SESSIONS: "device_sessions",
  EMAIL_VERIFICATIONS: "email_verifications",
  PASSWORD_RESETS: "password_resets",

  // Audit
  AUDIT_LOGS: "audit_logs",

  // Billing
  PAYMENTS: "payments",
  SUBSCRIPTIONS: "subscriptions",

  // Platform Features
  ATTENDANCE: "attendance",
  EVENTS: "events",
  DOCUMENTS: "documents",
  NOTIFICATIONS: "notifications",
  FINANCE: "finance",
} as const;

export type CollectionName =
  (typeof Collections)[keyof typeof Collections];
  