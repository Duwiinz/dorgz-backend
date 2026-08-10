/**
 * src/shared/errors/app-error.ts
 *
 * Base application error.
 *
 * All business errors thrown within the application
 * should extend or use this class.
 */

import { ErrorCodes } from "./error-codes";
import type { ErrorCode } from "./error-codes";

export class AppError extends Error {
    public readonly statusCode: number;

    public readonly code: ErrorCode

    public readonly isOperational: boolean;

    constructor(
        message: string,
        statusCode = 500,
        code: ErrorCode = ErrorCodes.INTERNAL_SERVER_ERROR
    ) {
        super(message);

        this.name = "AppError";
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}
