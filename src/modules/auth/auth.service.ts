/**
 * src/modules/auth/auth.service.ts
 *
 * Authentication business logic.
 */

import { db } from "../../config/firebase";
import { UserRepository } from "../users/user.repository";
import { MembershipRepository } from "../memberships/membership.repository";
import { OrganizationRepository } from "../organizations/organization.repository";
import { AuditLogRepository } from "../audit-logs/audit-log.repository";

import type { User } from "../users/user.types";
import { UserStatus } from "../users/user.types";

import type { Membership } from "../memberships/membership.types";
import {
  MembershipStatus,
  MembershipRole,
} from "../memberships/membership.types";

import type { AuditLog } from "../audit-logs/audit-log.types";
import {
  AuditAction,
  AuditEntity,
} from "../audit-logs/audit-log.types";

import type {
  RegisterRequest,
  RegisterResponse,
  LoginRequest,
  LoginResponse,
} from "./auth.types";

import { hashPassword } from "../../shared/security/password";
import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";

import { Timestamp } from "firebase-admin/firestore";
import { v4 as uuid } from "uuid";
import { LoginProvider } from "../users/user.types";

import { RefreshTokenRepository } from "../refresh-tokens/refresh-token.repository";
import { DeviceSessionRepository } from "../device-sessions/device-session.repository";

import type { RefreshToken } from "../refresh-tokens/refresh-token.types";
import type { DeviceSession } from "../device-sessions/device-session.types";
import { DevicePlatform } from "../device-sessions/device-session.types";

import { verifyPassword } from "../../shared/security/password";

import {
  generateAccessToken,
  generateRefreshToken,
} from "../../shared/security/jwt";

import { hashToken } from "../../shared/security/crypto";

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly membershipRepository: MembershipRepository,
    private readonly organizationRepository: OrganizationRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly deviceSessionRepository: DeviceSessionRepository
  ) { }

  async register(
    input: RegisterRequest
  ): Promise<RegisterResponse> {
    const existingUser =
      await this.userRepository.findByEmail(input.email);

    if (existingUser) {
      throw new AppError(
        "Email already exists",
        409,
        ErrorCodes.EMAIL_ALREADY_EXISTS
      );
    }

    const organization =
      await this.organizationRepository.findByCode(
        input.organizationCode
      );

    if (!organization) {
      throw new AppError(
        "Organization not found",
        404,
        ErrorCodes.ORGANIZATION_NOT_FOUND
      );
    }

    const passwordHash = await hashPassword(
      input.password
    );

    const now = Timestamp.now();

    const userId = `usr_${uuid()}`;
    const membershipId = `mbr_${uuid()}`;
    const auditLogId = `adt_${uuid()}`;

    const user: User = {
      id: userId,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phoneNumber: input.phoneNumber,
      passwordHash,
      provider: LoginProvider.EMAIL,
      emailVerified: false,
      status: UserStatus.ACTIVE,
      createdAt: now,
      updatedAt: now,
    };

    const membership: Membership = {
      id: membershipId,
      userId,
      organizationId: organization.id,
      membershipStatus: MembershipStatus.PENDING,
      role: MembershipRole.MEMBER,
      joinedAt: now,
      isExecutive: false,
      createdAt: now,
      updatedAt: now,
    };

    const auditLog: AuditLog = {
      id: auditLogId,
      organizationId: organization.id,
      userId,
      action: AuditAction.CREATE,
      entity: AuditEntity.MEMBERSHIP,
      entityId: membershipId,
      metadata: {
        email: input.email,
        organizationName: organization.name,
      },
      createdAt: now,
    };

    await db.runTransaction(async (transaction) => {
      const userRef =
        this.userRepository.collectionRef.doc(userId)

      const membershipRef =
        this.membershipRepository.collectionRef.doc(membershipId)

      const auditLogRef =
        this.auditLogRepository.collectionRef.doc(auditLogId)

      transaction.set(userRef, user);
      transaction.set(membershipRef, membership);
      transaction.set(auditLogRef, auditLog);
    });

    return {
      success: true,
      message:
        "Registration submitted successfully. Your membership is awaiting approval.",
    };
  }

  async login(
    input: LoginRequest
  ): Promise<LoginResponse> {
    const user = await this.userRepository.findByEmail(
      input.email
    );

    if (!user) {
      throw new AppError(
        "Invalid email or password",
        401,
        ErrorCodes.USER_NOT_FOUND
      );
    }

    const passwordValid = await verifyPassword(
      user.passwordHash,
      input.password
    );

    if (!passwordValid) {
      throw new AppError(
        "Invalid email or password",
        401,
        ErrorCodes.USER_NOT_FOUND
      );
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new AppError(
        "Account is not active",
        403,
        ErrorCodes.PERMISSION_DENIED
      );
    }

    const accessToken = generateAccessToken(
      user.id,
      user.email
    );

    const refreshTokenValue = generateRefreshToken(
      user.id
    );

    const now = Timestamp.now();

    const deviceSessionId = `dvs_${uuid()}`;

    const refreshToken: RefreshToken = {
      id: `rft_${uuid()}`,
      userId: user.id,
      deviceSessionId,
      hashedToken: hashToken(refreshTokenValue),
      expiresAt: Timestamp.fromDate(
        new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        )
      ),
      isRevoked: false,
      createdAt: now,
      updatedAt: now,
    };

    const deviceSession: DeviceSession = {
      id: deviceSessionId,
      userId: user.id,
      deviceName: "Unknown Device",
      deviceId: deviceSessionId,
      platform: DevicePlatform.WEB,
      lastSeenAt: now,
      isCurrent: true,
      createdAt: now,
      updatedAt: now,
    };

    const auditLog: AuditLog = {
      id: `adt_${uuid()}`,
      organizationId: "system",
      userId: user.id,
      action: AuditAction.LOGIN,
      entity: AuditEntity.USER,
      entityId: user.id,
      metadata: {
        email: user.email,
      },
      createdAt: now,
    };

    await Promise.all([
      this.refreshTokenRepository.createToken(
        refreshToken
      ),
      this.deviceSessionRepository.createSession(
        deviceSession
      ),
      this.auditLogRepository.createLog(auditLog),
      this.userRepository.update(user.id, {
        lastLoginAt: now,
        updatedAt: now,
      }),
    ]);

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      tokenType: "Bearer",
      expiresIn: 900,
    };
  }

}
