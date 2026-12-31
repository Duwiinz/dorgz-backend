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
  ResendVerificationRequest,
  RefreshTokenRequest,
  RefreshTokenResponse,
  LogoutRequest,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  VerifyResetOtpRequest,
  VerifyResetOtpResponse,
  ResetPasswordRequest,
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
  verifyRefreshToken,
} from "../../shared/security/jwt";

import { hashToken } from "../../shared/security/crypto";

import { EmailVerificationService } from "../email-verifications/email-verification.service";
import {
  OTP_EXPIRY_SECONDS,
  PasswordResetService,
  RESEND_COOLDOWN_SECONDS,
} from "../password-resets/password-reset.service";
import { emailService } from "../../shared/email/email.service";

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly membershipRepository: MembershipRepository,
    private readonly organizationRepository: OrganizationRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly deviceSessionRepository: DeviceSessionRepository,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService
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

      ...(input.gender !== undefined && {
        gender: input.gender,
      }),

      ...(input.dateOfBirth !== undefined && {
        dateOfBirth: input.dateOfBirth,
      }),

      ...(input.address !== undefined && {
        address: input.address,
      }),

      ...(input.occupation !== undefined && {
        occupation: input.occupation,
      }),

      passwordHash,

      provider: LoginProvider.EMAIL,

      emailVerified: false,

      // New registrations must wait for email verification.
      status: UserStatus.PENDING,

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

    const verificationToken =
      await this.emailVerificationService.createVerification(
        userId,
        input.email
      );

    await emailService.sendVerificationEmail(
      input.email,
      verificationToken
    );

    return {
      success: true,
      message:
        "Registration submitted successfully. Your membership is awaiting approval.",
      data: {
        userId,
        membershipId,
        organizationId: organization.id,
      },
    };
  }

  async login(
    input: LoginRequest
  ): Promise<LoginResponse> {
    // ── Gate 1: credentials ────────────────────────────────────────────────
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

    // ── Gate 2: account-level status ──────────────────────────────────────
    //
    // SUSPENDED / DEACTIVATED = admin action; reject immediately.
    // PENDING / ACTIVE = continue to email/membership checks.

    if (
      user.status === UserStatus.SUSPENDED ||
      user.status === UserStatus.DEACTIVATED
    ) {
      throw new AppError(
        "Your account has been suspended or deactivated. Please contact support.",
        403,
        ErrorCodes.ACCOUNT_SUSPENDED
      );
    }

    // ── Gate 3: email verification ────────────────────────────────────────
    if (!user.emailVerified) {
      throw new AppError(
        "Please verify your email address before logging in.",
        403,
        ErrorCodes.EMAIL_NOT_VERIFIED
      );
    }

    // ── Gate 4: organization membership ───────────────────────────────────
    //
    // Login is organization-specific.
    // The organizationId is supplied by the app based on the
    // organization the member is trying to access.
    //
    // The user must have an ACTIVE membership for THIS organization.
    const membership =
      await this.membershipRepository.findByUserAndOrganization(
        user.id,
        input.organizationId
      );

    if (!membership) {
      throw new AppError(
        "You are not a member of this organization.",
        403,
        ErrorCodes.NO_ACTIVE_MEMBERSHIP
      );
    }

    if (
      membership.membershipStatus !==
      MembershipStatus.ACTIVE
    ) {
      throw new AppError(
        "Your membership is awaiting organization approval.",
        403,
        ErrorCodes.NO_ACTIVE_MEMBERSHIP
      );
    }

    // ── Issue tokens ──────────────────────────────────────────────────────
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
      organizationId: membership.organizationId,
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
      organizationId: membership.organizationId,
    };
  }

  /**
   * Resends the email verification link.
   *
   * Returns the same success message whether the email is registered or not,
   * to avoid exposing user data. Returns 409 AppError if already verified.
   * Does not change membershipStatus.
   */
  async resendVerification(
    input: ResendVerificationRequest
  ): Promise<{ success: boolean; message: string }> {
    const AMBIGUOUS_MESSAGE =
      "If that email is registered and unverified, a new verification link has been sent.";

    // Returns null when user not found — we still respond with the same
    // message to avoid leaking whether the email is registered.
    const rawToken =
      await this.emailVerificationService.resendVerification(
        input.email
      );

    if (rawToken !== null) {
      await emailService.sendVerificationEmail(
        input.email,
        rawToken
      );
    }

    return {
      success: true,
      message: AMBIGUOUS_MESSAGE,
    };
  }

  /**
   * Issues a new access token and rotates the refresh token.
   */
  async refreshToken(
    input: RefreshTokenRequest
  ): Promise<RefreshTokenResponse> {
    let payload: ReturnType<typeof verifyRefreshToken>;

    try {
      payload = verifyRefreshToken(input.refreshToken);
    } catch {
      throw new AppError(
        "Invalid or expired refresh token",
        401,
        ErrorCodes.UNAUTHORIZED
      );
    }

    if (payload.type !== "refresh" || !payload.sub) {
      throw new AppError(
        "Invalid or expired refresh token",
        401,
        ErrorCodes.UNAUTHORIZED
      );
    }

    const storedToken =
      await this.refreshTokenRepository.findByHashedToken(
        hashToken(input.refreshToken)
      );

    if (
      !storedToken ||
      storedToken.isRevoked ||
      storedToken.userId !== payload.sub ||
      storedToken.expiresAt.toDate() <= new Date()
    ) {
      throw new AppError(
        "Invalid or expired refresh token",
        401,
        ErrorCodes.UNAUTHORIZED
      );
    }

    const user = await this.userRepository.findById(
      storedToken.userId
    );

    if (!user) {
      throw new AppError(
        "Invalid or expired refresh token",
        401,
        ErrorCodes.UNAUTHORIZED
      );
    }

    if (
      user.status === UserStatus.SUSPENDED ||
      user.status === UserStatus.DEACTIVATED
    ) {
      throw new AppError(
        "Your account has been suspended or deactivated. Please contact support.",
        403,
        ErrorCodes.ACCOUNT_SUSPENDED
      );
    }

    const accessToken = generateAccessToken(
      user.id,
      user.email
    );

    const newRefreshTokenValue = generateRefreshToken(
      user.id
    );

    const now = Timestamp.now();

    const newRefreshToken: RefreshToken = {
      id: `rft_${uuid()}`,
      userId: user.id,
      deviceSessionId: storedToken.deviceSessionId,
      hashedToken: hashToken(newRefreshTokenValue),
      expiresAt: Timestamp.fromDate(
        new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        )
      ),
      isRevoked: false,
      createdAt: now,
      updatedAt: now,
    };

    await Promise.all([
      this.refreshTokenRepository.update(storedToken.id, {
        isRevoked: true,
        revokedAt: now,
        updatedAt: now,
      }),
      this.refreshTokenRepository.createToken(
        newRefreshToken
      ),
      this.deviceSessionRepository.update(
        storedToken.deviceSessionId,
        {
          lastSeenAt: now,
          updatedAt: now,
        }
      ),
    ]);

    return {
      accessToken,
      refreshToken: newRefreshTokenValue,
      tokenType: "Bearer",
      expiresIn: 900,
    };
  }

  /**
   * Revokes the given refresh token and marks its device session inactive.
   * Idempotent: returns success even if the token is missing or already revoked.
   */
  async logout(
    input: LogoutRequest
  ): Promise<{ success: boolean; message: string }> {
    const storedToken =
      await this.refreshTokenRepository.findByHashedToken(
        hashToken(input.refreshToken)
      );

    if (storedToken && !storedToken.isRevoked) {
      const now = Timestamp.now();

      await Promise.all([
        this.refreshTokenRepository.update(storedToken.id, {
          isRevoked: true,
          revokedAt: now,
          updatedAt: now,
        }),
        this.deviceSessionRepository.update(
          storedToken.deviceSessionId,
          {
            isCurrent: false,
            updatedAt: now,
          }
        ),
      ]);
    }

    return {
      success: true,
      message: "Logged out successfully",
    };
  }

  /**
   * Initiates the 3-step forgot-password flow by sending a 6-digit OTP email.
   * Always returns the same 200 response regardless of whether the email exists,
   * is suspended, or is within the silent 60-second resend cooldown.
   */
  async forgotPassword(
    input: ForgotPasswordRequest
  ): Promise<ForgotPasswordResponse> {
    const issued =
      await this.passwordResetService.requestPasswordReset(
        input.email
      );

    if (issued !== null) {
      await emailService.sendPasswordResetOtpEmail(
        issued.email,
        issued.otp,
        Math.floor(OTP_EXPIRY_SECONDS / 60)
      );
    }

    return {
      success: true,
      message:
        "If an account exists with this email, a reset code has been sent.",
      data: {
        expiresInSeconds: OTP_EXPIRY_SECONDS,
        resendCooldownSeconds: RESEND_COOLDOWN_SECONDS,
      },
    };
  }

  /**
   * Verifies a 6-digit password reset OTP and returns a short-lived reset token.
   */
  async verifyResetOtp(
    input: VerifyResetOtpRequest
  ): Promise<VerifyResetOtpResponse> {
    return this.passwordResetService.verifyResetOtp(
      input.email,
      input.otp
    );
  }

  /**
   * Resets the user's password using a valid one-time reset token and revokes
   * all active sessions.
   */
  async resetPassword(
    input: ResetPasswordRequest
  ): Promise<{ success: boolean; message: string }> {
    await this.passwordResetService.resetPassword(
      input.resetToken,
      input.newPassword
    );

    return {
      success: true,
      message:
        "Password reset successfully. Please sign in with your new password.",
    };
  }

}
