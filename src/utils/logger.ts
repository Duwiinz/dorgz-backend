/**
 * src/utils/logger.ts
 *
 * Pino structured logger — shared singleton for the entire application.
 *
 * In production:    emits newline-delimited JSON — ingested by Cloud Logging,
 *                   Datadog, ELK, etc.
 * In development:   uses pino-pretty for coloured, human-readable output.
 *
 * Usage:
 *   import { logger } from "../utils/logger";
 *   logger.info({ organizationId }, "Organization activated");
 *   logger.error({ err }, "Paystack API error");
 */
import { config } from "../config/env";
import pino from "pino";

const isDevelopment = config.isDevelopment;
const logLevel = config.logLevel;

export const logger = pino({
  level: logLevel,

  // Redact sensitive fields from all log output.
  redact: {
    paths: [
      "*.secretKey",
      "*.authorization",
      "*.password",
      "*.token",
      "req.headers.authorization",
    ],
    censor: "[REDACTED]",
  },

  // Pretty-print in development only.
  ...(isDevelopment && {
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:HH:MM:ss",
        ignore: "pid,hostname",
        messageFormat: "{msg}",
      },
    },
  }),
});

export type Logger = typeof logger;
