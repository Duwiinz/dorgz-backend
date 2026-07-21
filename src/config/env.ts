/**
 * src/config/env.ts
 *
 * Single source of truth for all environment variables.
 *
 * Uses Zod to validate every variable at process startup.
 * Any missing or malformed variable produces a structured field-error table
 * and terminates the process — fail-fast before accepting any traffic.
 *
 * All process.env access is centralised here; nowhere else in the codebase
 * reads process.env directly.
 */

import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

// Load .env relative to the project root (dorgz_backend/) regardless of cwd.
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

// ─── Schema ───────────────────────────────────────────────────────────────────

const envSchema = z.object({
  // Server
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  APP_BASE_URL: z.string().url().default("http://localhost:3000"),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("info"),

  // Paystack — required
  PAYSTACK_SECRET_KEY: z
    .string()
    .min(1, "PAYSTACK_SECRET_KEY is required"),
  PAYSTACK_WEBHOOK_SECRET: z
    .string()
    .min(1, "PAYSTACK_WEBHOOK_SECRET is required"),

  // Firebase — optional locally (ADC used in Cloud Functions)
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().optional(),
});

// ─── Validation ───────────────────────────────────────────────────────────────

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Pretty-print validation errors so the operator knows exactly what to fix.
  console.error("\n❌  Invalid environment variables:\n");
  const errors = parsed.error.flatten().fieldErrors;
  Object.entries(errors).forEach(([field, messages]) => {
    console.error(`  ${field}: ${(messages ?? []).join(", ")}`);
  });
  console.error(
    "\nUpdate your .env file and restart the server. See .env.example for reference.\n"
  );
  process.exit(1);
}

// ─── Exported Config ──────────────────────────────────────────────────────────

const raw = parsed.data;

export const config = {
  port: raw.PORT,
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === "production",
  isDevelopment: raw.NODE_ENV === "development",
  appBaseUrl: raw.APP_BASE_URL,
  logLevel: raw.LOG_LEVEL,

  paystack: {
    secretKey: raw.PAYSTACK_SECRET_KEY,
    webhookSecret: raw.PAYSTACK_WEBHOOK_SECRET,
  },

  firebase: {
    serviceAccountPath: raw.FIREBASE_SERVICE_ACCOUNT_PATH,
  },
} as const;

export type Config = typeof config;
