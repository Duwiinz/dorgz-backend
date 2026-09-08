/**
 * src/shared/middleware/authenticate.ts
 *
 * JWT authentication middleware.
 *
 * Verifies the access token and attaches the authenticated
 * user's identity to the Express request.
 */

import type { NextFunction, Request, Response } from "express";

import {
  verifyAccessToken,
  type AccessTokenPayload,
} from "../security/jwt";

import { AppError } from "../errors/app-error";
import { ErrorCodes } from "../errors/error-codes";

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authorization = req.headers.authorization;

  if (!authorization) {
    next(
      new AppError(
        "Authentication required",
        401,
        ErrorCodes.UNAUTHORIZED
      )
    );
    return;
  }

  const [scheme, token] = authorization.split(" ");

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token
  ) {
    next(
      new AppError(
        "Invalid authorization header",
        401,
        ErrorCodes.UNAUTHORIZED
      )
    );
    return;
  }

  try {
    const payload: AccessTokenPayload =
      verifyAccessToken(token);

    if (
      payload.type !== "access" ||
      !payload.sub ||
      !payload.email
    ) {
      next(
        new AppError(
          "Invalid access token",
          401,
          ErrorCodes.UNAUTHORIZED
        )
      );
      return;
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
    };

    next();
  } catch {
    next(
      new AppError(
        "Invalid or expired access token",
        401,
        ErrorCodes.UNAUTHORIZED
      )
    );
  }
}
