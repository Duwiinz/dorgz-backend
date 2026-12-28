/**
 * src/modules/dashboard/dashboard.controller.ts
 *
 * Member dashboard HTTP controller.
 */

import type { Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";
import { dashboardService } from "./dashboard.service";

export const dashboardController = {
  async getDashboard(
    req: Request,
    res: Response
  ): Promise<void> {
    if (!req.user?.id) {
      throw new AppError(
        "Authentication required",
        401,
        ErrorCodes.UNAUTHORIZED
      );
    }

    if (!req.membership) {
      throw new AppError(
        "You do not have an active membership for this organization",
        403,
        ErrorCodes.NO_ACTIVE_MEMBERSHIP
      );
    }

    const data = await dashboardService.getDashboard(
      req.user.id,
      req.membership
    );

    res.status(200).json({
      success: true,
      message: "Dashboard retrieved successfully",
      data,
    });
  },
};
