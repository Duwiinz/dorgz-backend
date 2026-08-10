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
import { registerSchema } from "./auth.validator";

import { RefreshTokenRepository } from "../refresh-tokens/refresh-token.repository";
import { DeviceSessionRepository } from "../device-sessions/device-session.repository";

import { loginSchema } from "./auth.validator";

const authService = new AuthService(
  new UserRepository(db),
  new MembershipRepository(db),
  new OrganizationRepository(db),
  new AuditLogRepository(db),
  new RefreshTokenRepository(db),
  new DeviceSessionRepository(db)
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
}
