/**
 * src/modules/audit-logs/audit-log.types.ts
 *
 * Audit Log domain model.
 *
 * Records important actions performed within D'Orgz.
 */

import type { Timestamp } from "firebase-admin/firestore";

export enum AuditEntity {
    ORGANIZATION = "organization",
    USER = "user",
    MEMBERSHIP = "membership",
    ROLE = "role",
    PERMISSION = "permission",
    ATTENDANCE = "attendance",
    EVENT = "event",
    FINANCE = "finance",
    PAYMENT = "payment",
    SUBSCRIPTION = "subscription",
    DOCUMENT = "document",
    NOTIFICATION = "notification",
}

export enum AuditAction {
    CREATE = "create",
    UPDATE = "update",
    DELETE = "delete",
    APPROVE = "approve",
    REJECT = "reject",
    LOGIN = "login",
    LOGOUT = "logout",
    EXPORT = "export",
    TRANSFER = "transfer",
}

export interface AuditLog {
    // ─────────────────────────────
    // Identity
    // ─────────────────────────────
    id: string;

    organizationId: string;

    userId: string;

    // ─────────────────────────────
    // Activity
    // ─────────────────────────────
    action: AuditAction;

    entity: AuditEntity;

    entityId: string;

    metadata?: Record<string, unknown>;

    // ─────────────────────────────
    // Request Context
    // ─────────────────────────────
    deviceSessionId?: string;
    
    ipAddress?: string;

    userAgent?: string;

    // ─────────────────────────────
    // Audit
    // ─────────────────────────────
    createdAt: Timestamp;
}
