/**
 * src/modules/users/user.types.ts
 *
 * User domain model.
 *
 * A User represents a person's identity within D'Orgz.
 *
 * IMPORTANT:
 * - Users are NOT tied directly to an organization.
 * - Organization-specific information belongs to Memberships.
 */

import type { Timestamp } from "firebase-admin/firestore";

/**
 * User account lifecycle.
 */
export enum UserStatus {
    PENDING = "pending",
    ACTIVE = "active",
    SUSPENDED = "suspended",
    DEACTIVATED = "deactivated",
}

export enum LoginProvider {
    EMAIL = "email",
    GOOGLE = "google",
    APPLE = "apple",
    MICROSOFT = "microsoft",
}

/**
 * Supported authentication providers.
 *
 * Additional providers can be added later without changing the User model.
 */

/**
 * User entity.
 */
export interface User {
    id: string;

    firstName: string;

    lastName: string;

    email: string;

    phoneNumber: string;

    gender?: string;
    dateOfBirth?: string;
    address?: string;
    occupation?: string;

    profilePhoto?: {
        url: string;
        uploadedAt: Timestamp;
    };

    status: UserStatus;

    provider: LoginProvider;

    emailVerified: boolean;

    passwordHash: string;

    lastLoginAt?: Timestamp;

    createdAt: Timestamp;

    updatedAt: Timestamp;
}

/**
 * Sanitized user profile returned to authenticated clients.
 * Never includes `passwordHash`.
 */
export interface PublicUserProfile
    extends Omit<User, "passwordHash"> {
    profilePhotoUrl: string | null;
}
