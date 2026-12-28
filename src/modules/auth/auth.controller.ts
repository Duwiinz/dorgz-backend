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
} from "./auth.validator";

import { RefreshTokenRepository } from "../refresh-tokens/refresh-token.repository";
import { DeviceSessionRepository } from "../device-sessions/device-session.repository";

import {
  emailVerificationService,
} from "../email-verifications/email-verification.service";

import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";


const authService = new AuthService(
  new UserRepository(db),
  new MembershipRepository(db),
  new OrganizationRepository(db),
  new AuditLogRepository(db),
  new RefreshTokenRepository(db),
  new DeviceSessionRepository(db),
  emailVerificationService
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
}
