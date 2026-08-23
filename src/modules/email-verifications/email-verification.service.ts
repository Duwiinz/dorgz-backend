/**
 * src/modules/email-verifications/email-verification.service.ts
 *
 * Handles member email verification.
 */

import { Timestamp } from "firebase-admin/firestore";
import { randomBytes } from "crypto";
import { v4 as uuid } from "uuid";

import { EmailVerificationRepository } from "./email-verification.repository";
import type { EmailVerification } from "./email-verification.types";

import { hashToken } from "../../shared/security/crypto";
import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";
import { UserRepository } from "../users/user.repository";
import { UserStatus } from "../users/user.types";

export class EmailVerificationService {
  constructor(
    private readonly repository: EmailVerificationRepository,
    private readonly userRepository: UserRepository
  ) {}

  /**
   * Creates a new email verification token.
   *
   * The raw token is returned so it can later be
   * sent to the user's email.
   *
   * Only the hashed token is stored in Firestore.
   */
  async createVerification(
    userId: string,
    email: string
  ): Promise<string> {
    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = hashToken(rawToken);

    const now = Timestamp.now();

    const expiresAt = Timestamp.fromDate(
      new Date(
        Date.now() + 30 * 60 * 1000
      )
    );

    const verification: EmailVerification = {
      id: `emv_${uuid()}`,
      userId,
      email,
      tokenHash,
      expiresAt,
      used: false,
      createdAt: now,
      updatedAt: now,
    };

    await this.repository.create(verification);

    return rawToken;
  }

  /**
   * Verifies a user's email using the raw token supplied via the
   * GET /api/v1/auth/verify-email?token=... query parameter.
   *
   * Does NOT change membershipStatus — email verification and
   * membership approval are independent states.
   */
  async verifyEmail(
    rawToken: string
  ): Promise<EmailVerification> {
    const tokenHash = hashToken(rawToken);

    const verification =
      await this.repository.findByTokenHash(tokenHash);

    if (!verification) {
      throw new AppError(
        "Invalid or expired verification token.",
        400,
        ErrorCodes.INVALID_OPERATION
      );
    }

    // Guard: already used
    if (verification.used) {
      throw new AppError(
        "Verification token has already been used.",
        400,
        ErrorCodes.INVALID_OPERATION
      );
    }

    // Guard: expired
    const now = Timestamp.now();

    if (
      verification.expiresAt.toMillis() <=
      now.toMillis()
    ) {
      throw new AppError(
        "Verification token has expired. Please request a new one.",
        400,
        ErrorCodes.INVALID_OPERATION
      );
    }

    await this.repository.markAsVerified(
      verification.id
    );

    // Mark email as verified and activate the user account.
    //
    // user.status = ACTIVE means: "this is a confirmed, real D'Orgz account".
    // It does NOT mean any organization has approved the membership.
    // Membership approval is tracked separately on each Membership record.
    await this.userRepository.update(
      verification.userId,
      {
        emailVerified: true,
        status: UserStatus.ACTIVE,
        updatedAt: now,
      }
    );

    return {
      ...verification,
      used: true,
      verifiedAt: now,
      updatedAt: now,
    };
  }

  /**
   * Generates a fresh verification token for the user
   * identified by the given email.
   *
   * Returns the raw token so the caller can send it via email.
   * Returns null if no user exists for that email (caller should
   * still return a success response to avoid leaking user existence).
   * Throws AppError(409) if the email is already verified.
   *
   * Does NOT change membershipStatus.
   */
  async resendVerification(
    email: string
  ): Promise<string | null> {
    const user =
      await this.userRepository.findByEmail(email);

    if (!user) {
      // Return null — caller must still respond with a vague success
      // message to avoid exposing whether the email is registered.
      return null;
    }

    if (user.emailVerified) {
      throw new AppError(
        "This email address is already verified.",
        409,
        ErrorCodes.INVALID_OPERATION
      );
    }

    return this.createVerification(user.id, user.email);
  }
}

/**
 * Lazily-resolved singleton — avoids circular initialisation issues
 * while keeping a single shared instance across controllers.
 */
let _instance: EmailVerificationService | null = null;

export function getEmailVerificationService(): EmailVerificationService {
  if (!_instance) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { db } = require("../../config/firebase") as { db: import("firebase-admin/firestore").Firestore };
    _instance = new EmailVerificationService(
      new EmailVerificationRepository(db),
      new UserRepository(db)
    );
  }
  return _instance;
}

/**
 * @deprecated Import getEmailVerificationService() instead for new code.
 * Kept for backward-compatibility with existing auth.controller.ts imports.
 */
export const emailVerificationService = new Proxy(
  {} as EmailVerificationService,
  {
    get(_target, prop: string) {
      const svc = getEmailVerificationService();
      return (svc as unknown as Record<string, unknown>)[prop];
    },
  }
);
