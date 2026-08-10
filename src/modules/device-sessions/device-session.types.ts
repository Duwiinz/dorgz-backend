/**
 * src/modules/device-sessions/device-session.types.ts
 *
 * Device Session domain model.
 *
 * Tracks authenticated devices for a user.
 */

import type { Timestamp } from "firebase-admin/firestore";

export enum DevicePlatform {
    ANDROID = "android",
    IOS = "ios",
    WEB = "web",
    WINDOWS = "windows",
    MACOS = "macos",
    LINUX = "linux",
}

export interface DeviceSession {
    // ─────────────────────────────
    // Identity
    // ─────────────────────────────
    id: string;

    userId: string;

    // ─────────────────────────────
    // Device Information
    // ─────────────────────────────
    manufacturer?: string;

    model?: string;

    deviceName: string;

    deviceId: string;

    platform: DevicePlatform;

    appVersion?: string;

    pushToken?: string;

    ipAddress?: string;

    userAgent?: string;

    // ─────────────────────────────
    // Session
    // ─────────────────────────────
    lastSeenAt: Timestamp;

    isCurrent: boolean;

    // ─────────────────────────────
    // Audit
    // ─────────────────────────────
    createdAt: Timestamp;

    updatedAt: Timestamp;
}
