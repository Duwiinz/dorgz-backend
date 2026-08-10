/**
 * src/modules/roles/role.types.ts
 *
 * Role domain model.
 *
 * A Role defines a set of permissions that can be assigned to
 * organization memberships.
 */

import type { Timestamp } from "firebase-admin/firestore";

/**
 * Role source.
 *
 * SYSTEM
 *  - Built into D'Orgz.
 *
 * CUSTOM
 *  - Created by an organization.
 */
export enum RoleType {
    SYSTEM = "system",
    CUSTOM = "custom",
}

/**
 * Role entity.
 */
export interface Role {
    // ─────────────────────────────
    // Identity
    // ─────────────────────────────
    id: string;

    organizationId?: string;

    // ─────────────────────────────
    // Role Information
    // ─────────────────────────────
    displayName: string;

    slug: string;

    description?: string;

    type: RoleType;

    permissionIds: string[];

    // ─────────────────────────────
    // Behaviour
    // ─────────────────────────────
    isDefault: boolean;

    isEditable: boolean;

    isSystemRole: boolean;

    priority: number;

    // ─────────────────────────────
    // Audit
    // ─────────────────────────────
    createdAt: Timestamp;

    updatedAt: Timestamp;
}
