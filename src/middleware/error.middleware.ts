/**
 * src/middleware/error.middleware.ts
 *
 * Global Express error middleware.
 */

import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { ZodError } from "zod";

import { AppError } from "../shared/errors/app-error";
import { logger } from "../utils/logger";

export function notFoundHandler(
  _req: Request,
  res: Response
): void {
  res.status(404).json({
    success: false,
    message: "Route not found",
    code: "ROUTE_NOT_FOUND",
  });
}

export function globalErrorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Zod validation errors
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      errors: error.flatten(),
    });

    return;
  }

  // Application/business errors
  if (error instanceof AppError) {
    logger.warn(
      {
        code: error.code,
        statusCode: error.statusCode,
      },
      error.message
    );

    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
    });

    return;
  }

  // Unexpected errors
  logger.error(error);

  res.status(500).json({
    success: false,
    message:
      "An unexpected error occurred. Please try again later.",
    code: "INTERNAL_SERVER_ERROR",
  });
}
