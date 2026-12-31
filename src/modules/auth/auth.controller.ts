/**
 * src/modules/auth/auth.controller.ts
 *
 * Authentication HTTP controller.
 */

import type { Request, Response, NextFunction } from "express";

import { db } from "../../config/firebase";

import { UserRepository } from "../users/user.repository";
import { MembershipRepository } from "../memberships/membership.repository";
import { OrganizationRepository } from "../organizations/organization.repository";
import { AuditLogRepository } from "../audit-logs/audit-log.repository";

import { AuthService } from "./auth.service";
import {
  registerSchema,
  loginSchema,
  resendVerificationSchema,
  refreshTokenSchema,
  logoutSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema,
} from "./auth.validator";

import { RefreshTokenRepository } from "../refresh-tokens/refresh-token.repository";
import { DeviceSessionRepository } from "../device-sessions/device-session.repository";
import { PasswordResetRepository } from "../password-resets/password-reset.repository";
import { PasswordResetService } from "../password-resets/password-reset.service";

import {
  emailVerificationService,
} from "../email-verifications/email-verification.service";

import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";


const userRepository = new UserRepository(db);
const refreshTokenRepository = new RefreshTokenRepository(db);
const deviceSessionRepository = new DeviceSessionRepository(db);
const passwordResetService = new PasswordResetService(
  db,
  new PasswordResetRepository(db),
  userRepository,
  refreshTokenRepository,
  deviceSessionRepository
);

const authService = new AuthService(
  userRepository,
  new MembershipRepository(db),
  new OrganizationRepository(db),
  new AuditLogRepository(db),
  refreshTokenRepository,
  deviceSessionRepository,
  emailVerificationService,
  passwordResetService
);

export class AuthController {
  static async register(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const payload = registerSchema.parse(req.body);

      const result = await authService.register(payload);

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async login(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const input = loginSchema.parse(req.body);

      const result = await authService.login(input);

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/auth/verify-email?token=<raw_token>
   *
   * Verifies the member's email address.
   * Does NOT activate the membership — that requires separate admin approval.
   */
  static async verifyEmail(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const token = req.query.token as string | undefined;

      if (!token || token.trim() === "") {
        throw new AppError(
          "Verification token is required.",
          400,
          ErrorCodes.VALIDATION_ERROR
        );
      }

      const verification =
        await emailVerificationService.verifyEmail(token.trim());

      res.status(200).json({
        success: true,
        message: "Email verified successfully. Your membership is awaiting approval.",
        data: {
          userId: verification.userId,
          email: verification.email,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/resend-verification
   *
   * Sends a new verification email. Deliberately vague in its response
   * to avoid exposing whether an email address is registered.
   */
  static async resendVerification(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const input = resendVerificationSchema.parse(req.body);

      const result = await authService.resendVerification(input);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/refresh
   *
   * Issues a new access token and rotates the refresh token.
   */
  static async refresh(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const input = refreshTokenSchema.parse(req.body);

      const result = await authService.refreshToken(input);

      res.status(200).json({
        success: true,
        message: "Token refreshed successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/logout
   *
   * Revokes the provided refresh token and ends the device session.
   */
  static async logout(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const input = logoutSchema.parse(req.body);

      const result = await authService.logout(input);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/forgot-password
   *
   * Sends a 6-digit password reset OTP if the account exists and is eligible.
   */
  static async forgotPassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const input = forgotPasswordSchema.parse(req.body);

      const result = await authService.forgotPassword(input);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/verify-reset-otp
   *
   * Verifies a 6-digit reset OTP and returns a short-lived one-time reset token.
   */
  static async verifyResetOtp(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const input = verifyResetOtpSchema.parse(req.body);

      const result = await authService.verifyResetOtp(input);

      res.status(200).json({
        success: true,
        message: "OTP verified successfully",
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/reset-password
   *
   * Resets a user's password with a valid one-time reset token and revokes
   * all active refresh tokens.
   */
  static async resetPassword(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const input = resetPasswordSchema.parse(req.body);

      const result = await authService.resetPassword(input);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
