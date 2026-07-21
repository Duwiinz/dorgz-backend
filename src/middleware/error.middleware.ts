/**
 * src/middleware/error.middleware.ts
 *
 * Centralised Express error handling.
 *
 * AppError  — typed operational error (known failure conditions).
 *           Controllers & services throw this; the handler responds with the
 *           appropriate HTTP status code and structured JSON.
 *
 * Unknown Error — programming error (bug). Returns 500 and hides the stack
 *                 trace in production.
 *
 * notFoundHandler — catches all unmatched routes (register after all routes).
 * globalErrorHandler — must be registered last; Express detects it by its
 *                      4-argument signature.
 */

import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";
import { config } from "../config/env";

// ─── AppError ─────────────────────────────────────────────────────────────────

/**
 * Throw from any service or controller to produce a structured HTTP error.
 *
 * @example
 *   throw new AppError("Payment already processed", 409, "DUPLICATE_PAYMENT");
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean = true;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = "INTERNAL_ERROR"
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

// ─── 404 Handler ──────────────────────────────────────────────────────────────

export function notFoundHandler(
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`,
    code: "NOT_FOUND",
  });
}

// ─── Global Error Handler ─────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function globalErrorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const isAppError = err instanceof AppError;

  const statusCode = isAppError ? err.statusCode : 500;
  const code = isAppError ? err.code : "INTERNAL_SERVER_ERROR";
  const message = isAppError
    ? err.message
    : "An unexpected error occurred. Please try again later.";

  // Log full error server-side — always.
  logger.error(
    {
      err: {
        message: err.message,
        stack: err.stack,
        code,
        statusCode,
      },
      req: {
        method: req.method,
        url: req.originalUrl,
        ip: req.ip,
      },
    },
    `[${code}] ${err.message}`
  );

  res.status(statusCode).json({
    success: false,
    message,
    code,
    // Expose stack trace only in non-production for debugging.
    ...(config.isProduction ? {} : { stack: err.stack }),
  });
}
