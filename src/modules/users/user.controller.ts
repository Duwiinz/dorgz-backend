/**
 * src/modules/users/user.controller.ts
 *
 * User HTTP controller.
 */

import type { Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";
import { userService } from "./user.service";

export const userController = {
  async me(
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

    const profile = await userService.getCurrentUser(
      req.user.id
    );

    res.status(200).json({
      success: true,
      message: "User profile retrieved successfully",
      data: profile,
    });
  },
};
