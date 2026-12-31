/**
 * src/modules/password-resets/password-reset.service.ts
 *
 * Handles the 3-step mobile Forgot Password flow:
 *   1. Request 6-digit OTP (HMAC-SHA256 hashed, 10m expiry, 60s silent cooldown)
 *   2. Verify OTP (max 5 attempts, transactional lockout, issues 10m resetToken)
 *   3. Reset password (atomic token consumption, revokes all active sessions)
 */

import {
  Timestamp,
  type DocumentData,
  type Firestore,
  type UpdateData,
} from "firebase-admin/firestore";
import { v4 as uuid } from "uuid";

import { config } from "../../config/env";
import { Collections } from "../../constants/collections";
import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";
import {
  generateRandomToken,
  generateVerificationCode,
  hashToken,
  hmacHash,
  timingSafeEqualHex,
} from "../../shared/security/crypto";
import { hashPassword } from "../../shared/security/password";
import type { DeviceSessionRepository } from "../device-sessions/device-session.repository";
import type { RefreshTokenRepository } from "../refresh-tokens/refresh-token.repository";
import type { UserRepository } from "../users/user.repository";
import { UserStatus, type User } from "../users/user.types";
import type { PasswordResetRepository } from "./password-reset.repository";
import type { PasswordReset } from "./password-reset.types";

export const OTP_EXPIRY_SECONDS = 600;
export const RESET_TOKEN_EXPIRY_SECONDS = 600;
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_OTP_ATTEMPTS = 5;

type VerifyOtpTransactionResult =
  | { ok: true; resetToken: string }
  | { ok: false; message: string };

export class PasswordResetService {
  constructor(
    private readonly db: Firestore,
    private readonly repository: PasswordResetRepository,
    private readonly userRepository: UserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly deviceSessionRepository: DeviceSessionRepository
  ) {}

  private hashOtp(
    id: string,
    email: string,
    otp: string
  ): string {
    return hmacHash(
      `${id}:${email}:${otp}`,
      config.jwtSecret
    );
  }

  /**
   * Generates and stores a new 6-digit reset OTP if the account is eligible.
   * Returns `null` when the email is unregistered, suspended/deactivated,
   * or still inside the 60s silent resend cooldown so the caller can return
   * a uniform 200 response without leaking account existence.
   */
  async requestPasswordReset(
    email: string
  ): Promise<{ otp: string; email: string } | null> {
    const user = await this.userRepository.findByEmail(email);

    if (
      !user ||
      user.status === UserStatus.SUSPENDED ||
      user.status === UserStatus.DEACTIVATED
    ) {
      return null;
    }

    const existing = await this.repository.findByEmail(
      user.email
    );

    if (existing.length > 0) {
      const latest = existing.reduce((a, b) =>
        b.createdAt.toMillis() > a.createdAt.toMillis() ? b : a
      );

      if (
        Date.now() - latest.createdAt.toMillis() <
        RESEND_COOLDOWN_SECONDS * 1000
      ) {
        return null;
      }
    }

    await this.repository.invalidateUnusedByEmail(user.email);

    const id = `pwr_${uuid()}`;
    const otp = generateVerificationCode(6);
    const now = Timestamp.now();
    const expiresAt = Timestamp.fromDate(
      new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000)
    );

    const record: PasswordReset = {
      id,
      userId: user.id,
      email: user.email,
      otpHash: this.hashOtp(id, user.email, otp),
      expiresAt,
      attempts: 0,
      used: false,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      resetTokenUsed: false,
      createdAt: now,
      updatedAt: now,
    };

    await this.repository.create(record);

    return { otp, email: user.email };
  }

  /**
   * Verifies a 6-digit OTP atomically inside a Firestore transaction.
   * Never throws inside the transaction for invalid/expired/locked states
   * so that attempt increments and lockouts are committed durably.
   */
  async verifyResetOtp(
    email: string,
    otp: string
  ): Promise<{ resetToken: string; expiresInSeconds: number }> {
    const records = await this.repository.findByEmail(email);
    const unused = records
      .filter((record) => !record.used)
      .sort(
        (a, b) =>
          b.createdAt.toMillis() - a.createdAt.toMillis()
      );

    if (unused.length === 0) {
      throw new AppError(
        "Invalid or expired reset code.",
        400,
        ErrorCodes.INVALID_OPERATION
      );
    }

    const latestRef = this.repository.collectionRef.doc(
      unused[0].id
    );

    const result =
      await this.db.runTransaction<VerifyOtpTransactionResult>(
        async (transaction) => {
          const snapshot = await transaction.get(latestRef);

          if (!snapshot.exists) {
            return {
              ok: false,
              message: "Invalid or expired reset code.",
            };
          }

          const record = snapshot.data() as PasswordReset;
          const now = Timestamp.now();

          if (record.used) {
            return {
              ok: false,
              message: "Invalid or expired reset code.",
            };
          }

          if (record.expiresAt.toMillis() <= now.toMillis()) {
            transaction.update(latestRef, {
              used: true,
              updatedAt: now,
            });
            return {
              ok: false,
              message:
                "Reset code has expired. Please request a new one.",
            };
          }

          if (record.attempts >= MAX_OTP_ATTEMPTS) {
            transaction.update(latestRef, {
              used: true,
              updatedAt: now,
            });
            return {
              ok: false,
              message:
                "Too many invalid attempts. Please request a new reset code.",
            };
          }

          const expectedHash = this.hashOtp(
            record.id,
            record.email,
            otp
          );

          if (!timingSafeEqualHex(expectedHash, record.otpHash)) {
            const nextAttempts = record.attempts + 1;
            const locked = nextAttempts >= MAX_OTP_ATTEMPTS;

            transaction.update(latestRef, {
              attempts: nextAttempts,
              used: locked,
              updatedAt: now,
            });

            return {
              ok: false,
              message: locked
                ? "Too many invalid attempts. Please request a new reset code."
                : `Invalid reset code. ${
                    MAX_OTP_ATTEMPTS - nextAttempts
                  } attempt(s) remaining.`,
            };
          }

          const rawResetToken = generateRandomToken(32);
          const resetTokenHash = hashToken(rawResetToken);
          const resetTokenExpiresAt = Timestamp.fromDate(
            new Date(
              Date.now() + RESET_TOKEN_EXPIRY_SECONDS * 1000
            )
          );

          transaction.update(latestRef, {
            used: true,
            verifiedAt: now,
            resetTokenHash,
            resetTokenExpiresAt,
            resetTokenUsed: false,
            updatedAt: now,
          });

          return {
            ok: true,
            resetToken: rawResetToken,
          };
        }
      );

    if (!result.ok) {
      throw new AppError(
        result.message,
        400,
        ErrorCodes.INVALID_OPERATION
      );
    }

    return {
      resetToken: result.resetToken,
      expiresInSeconds: RESET_TOKEN_EXPIRY_SECONDS,
    };
  }

  /**
   * Resets a user's password using a one-time reset token and revokes
   * all active refresh tokens and device sessions for that user.
   */
  async resetPassword(
    resetToken: string,
    newPassword: string
  ): Promise<void> {
    const record = await this.repository.findByResetTokenHash(
      hashToken(resetToken)
    );

    if (!record) {
      throw new AppError(
        "Invalid or expired reset token. Please restart the password reset process.",
        400,
        ErrorCodes.INVALID_OPERATION
      );
    }

    // Hash password outside the Firestore transaction to keep it fast.
    const newPasswordHash = await hashPassword(newPassword);

    const resetRef = this.repository.collectionRef.doc(
      record.id
    );
    const userRef = this.db
      .collection(Collections.USERS)
      .doc(record.userId);

    await this.db.runTransaction(async (transaction) => {
      const [resetSnap, userSnap] = await Promise.all([
        transaction.get(resetRef),
        transaction.get(userRef),
      ]);

      if (!resetSnap.exists) {
        throw new AppError(
          "Invalid or expired reset token. Please restart the password reset process.",
          400,
          ErrorCodes.INVALID_OPERATION
        );
      }

      const current = resetSnap.data() as PasswordReset;
      const now = Timestamp.now();

      if (
        !current.used ||
        current.resetTokenUsed ||
        !current.resetTokenExpiresAt ||
        current.resetTokenExpiresAt.toMillis() <=
          now.toMillis()
      ) {
        throw new AppError(
          "Invalid or expired reset token. Please restart the password reset process.",
          400,
          ErrorCodes.INVALID_OPERATION
        );
      }

      if (!userSnap.exists) {
        throw new AppError(
          "User not found",
          404,
          ErrorCodes.USER_NOT_FOUND
        );
      }

      const user = userSnap.data() as User;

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

      transaction.update(resetRef, {
        resetTokenUsed: true,
        passwordResetAt: now,
        updatedAt: now,
      });

      const userUpdate: UpdateData<DocumentData> = {
        passwordHash: newPasswordHash,
        updatedAt: now,
      };

      if (user.status === UserStatus.PENDING) {
        userUpdate.emailVerified = true;
        userUpdate.status = UserStatus.ACTIVE;
      }

      transaction.update(userRef, userUpdate);
    });

    // Revoke all active refresh tokens and mark device sessions inactive.
    const now = Timestamp.now();
    const [tokens, sessions] = await Promise.all([
      this.refreshTokenRepository.findByUser(record.userId),
      this.deviceSessionRepository.findByUser(record.userId),
    ]);

    await Promise.all([
      ...tokens
        .filter((token) => !token.isRevoked)
        .map((token) =>
          this.refreshTokenRepository.update(token.id, {
            isRevoked: true,
            revokedAt: now,
            updatedAt: now,
          })
        ),
      ...sessions
        .filter((session) => session.isCurrent)
        .map((session) =>
          this.deviceSessionRepository.update(session.id, {
            isCurrent: false,
            updatedAt: now,
          })
        ),
    ]);
  }
}
