/**
 * src/utils/response.ts
 *
 * Typed HTTP response helpers.
 *
 * Every endpoint produces the same JSON envelope:
 *   { success: boolean, message: string, data?: T, code?: string }
 *
 * Controllers call these helpers instead of constructing raw JSON objects.
 */

import { Response } from "express";
import { ApiSuccess, ApiError } from "../types";

// ─── Success ──────────────────────────────────────────────────────────────────

export function sendOk<T>(res: Response, message: string, data: T): Response {
  const body: ApiSuccess<T> = { success: true, message, data };
  return res.status(200).json(body);
}

export function sendCreated<T>(
  res: Response,
  message: string,
  data: T
): Response {
  const body: ApiSuccess<T> = { success: true, message, data };
  return res.status(201).json(body);
}

// ─── Client Errors ────────────────────────────────────────────────────────────

export function sendBadRequest(
  res: Response,
  message: string,
  details?: unknown
): Response {
  const body: ApiError = {
    success: false,
    message,
    code: "BAD_REQUEST",
    details,
  };
  return res.status(400).json(body);
}

export function sendUnauthorized(
  res: Response,
  message = "Unauthorized"
): Response {
  const body: ApiError = { success: false, message, code: "UNAUTHORIZED" };
  return res.status(401).json(body);
}

export function sendForbidden(
  res: Response,
  message = "Forbidden"
): Response {
  const body: ApiError = { success: false, message, code: "FORBIDDEN" };
  return res.status(403).json(body);
}

export function sendNotFound(
  res: Response,
  message = "Resource not found"
): Response {
  const body: ApiError = { success: false, message, code: "NOT_FOUND" };
  return res.status(404).json(body);
}

export function sendConflict(
  res: Response,
  message: string,
  details?: unknown
): Response {
  const body: ApiError = {
    success: false,
    message,
    code: "CONFLICT",
    details,
  };
  return res.status(409).json(body);
}

export function sendUnprocessable(
  res: Response,
  message: string,
  details?: unknown
): Response {
  const body: ApiError = {
    success: false,
    message,
    code: "UNPROCESSABLE_ENTITY",
    details,
  };
  return res.status(422).json(body);
}

// ─── Server Error ─────────────────────────────────────────────────────────────

export function sendInternalError(
  res: Response,
  message = "An unexpected error occurred",
  details?: unknown,
  isProduction = false
): Response {
  const body: ApiError = {
    success: false,
    message,
    code: "INTERNAL_SERVER_ERROR",
    details: isProduction ? undefined : details,
  };
  return res.status(500).json(body);
}
