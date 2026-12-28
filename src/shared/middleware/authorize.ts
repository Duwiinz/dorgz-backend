/**
 * src/shared/middleware/authorize.ts
 *
 * Organization-scoped authorization middleware.
 *
 * Keeps JWT authentication user-scoped while verifying that the
 * authenticated user holds an ACTIVE membership in the requested
 * organization and attaching it to `req.membership`.
 */

import type {
  NextFunction,
  Request,
  Response,
} from "express";

import { MembershipStatus } from "../../modules/memberships/membership.types";
import { membershipRepository } from "../container";
import { AppError } from "../errors/app-error";
import { ErrorCodes } from "../errors/error-codes";

export function requireActiveMembership(
  paramName = "organizationId"
) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user?.id) {
        next(
          new AppError(
            "Authentication required",
            401,
            ErrorCodes.UNAUTHORIZED
          )
        );
        return;
      }

      const rawOrganizationId = req.params[paramName];
      const organizationId =
        typeof rawOrganizationId === "string"
          ? rawOrganizationId.trim()
          : "";

      if (!organizationId) {
        next(
          new AppError(
            "Organization ID is required",
            400,
            ErrorCodes.VALIDATION_ERROR
          )
        );
        return;
      }

      const membership =
        await membershipRepository.findByUserAndOrganization(
          req.user.id,
          organizationId
        );

      if (
        !membership ||
        membership.membershipStatus !==
          MembershipStatus.ACTIVE
      ) {
        next(
          new AppError(
            "You do not have an active membership for this organization",
            403,
            ErrorCodes.NO_ACTIVE_MEMBERSHIP
          )
        );
        return;
      }

      req.membership = membership;
      next();
    } catch (error) {
      next(error);
    }
  };
}
