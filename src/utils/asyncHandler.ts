/**
 * src/utils/asyncHandler.ts
 *
 * Wraps async Express route handlers so any rejected promise is forwarded
 * to the global error handler via `next(error)`.
 *
 * Without this, unhandled async errors would silently hang the request in
 * Express 4. Express 5 handles this natively, but we target Express 4 for
 * maximum compatibility with Firebase Functions.
 *
 * Usage:
 *   router.post("/initialize", asyncHandler(paymentController.initialize));
 */

import { Request, Response, NextFunction, RequestHandler } from "express";

type AsyncHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void | Response>;

export function asyncHandler(fn: AsyncHandler): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
