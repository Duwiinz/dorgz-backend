/**
 * src/middleware/validate.middleware.ts
 *
 * Zod-based request validation middleware factory.
 *
 * Usage in routes:
 *   router.post("/initialize", validateBody(initializePaymentSchema), asyncHandler(controller));
 *
 * On validation failure → 422 Unprocessable Entity with field-level errors.
 * On success           → validated + typed data is attached to req.body.
 *
 * Design: keeps all validation logic out of controllers so controllers only
 * deal with already-validated, typed data.
 */

import { Request, Response, NextFunction, RequestHandler } from "express";
import { ZodSchema, ZodError } from "zod";

// ─── Body Validator ───────────────────────────────────────────────────────────

/**
 * Returns middleware that validates `req.body` against the given Zod schema.
 * Replaces req.body with the parsed (coerced + stripped) result on success.
 */
export function validateBody<T>(schema: ZodSchema<T>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const fieldErrors = formatZodErrors(result.error);
      res.status(422).json({
        success: false,
        message: "Validation failed. Check the errors field for details.",
        code: "VALIDATION_ERROR",
        errors: fieldErrors,
      });
      return;
    }

    // Replace req.body with the safe, parsed output (strips unknown fields).
    req.body = result.data;
    next();
  };
}

// ─── Query Validator ──────────────────────────────────────────────────────────

/**
 * Returns middleware that validates `req.query` against the given Zod schema.
 */
export function validateQuery<T>(schema: ZodSchema<T>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const fieldErrors = formatZodErrors(result.error);
      res.status(422).json({
        success: false,
        message: "Invalid query parameters.",
        code: "VALIDATION_ERROR",
        errors: fieldErrors,
      });
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (req as any).validatedQuery = result.data;
    next();
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatZodErrors(error: ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}
