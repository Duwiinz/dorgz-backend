/**
 * src/config/env.ts
 */

import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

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

  // Paystack
  PAYSTACK_SECRET_KEY: z.string().min(1),
  PAYSTACK_WEBHOOK_SECRET: z.string().min(1),

  JWT_SECRET: z.string().min(1),

  // Local development
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().optional(),

  // Production / Render
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

console.log("[paystack] Secret key check:", {
  exists: Boolean(raw.PAYSTACK_SECRET_KEY),
  startsWithTest: raw.PAYSTACK_SECRET_KEY.startsWith("sk_test_"),
  length: raw.PAYSTACK_SECRET_KEY.length,
});

export const config = {
  port: raw.PORT,
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === "production",
  isDevelopment: raw.NODE_ENV === "development",
  isTest: raw.NODE_ENV === "test",
  appBaseUrl: raw.APP_BASE_URL,
  logLevel: raw.LOG_LEVEL,

  jwtSecret: raw.JWT_SECRET,

  paystack: {
    secretKey: raw.PAYSTACK_SECRET_KEY,
    webhookSecret: raw.PAYSTACK_WEBHOOK_SECRET,
  },

  firebase: {
    serviceAccountPath: raw.FIREBASE_SERVICE_ACCOUNT_PATH,

    projectId: raw.FIREBASE_PROJECT_ID,
    clientEmail: raw.FIREBASE_CLIENT_EMAIL,
    privateKey: raw.FIREBASE_PRIVATE_KEY,
  },
} as const;

export type Config = typeof config;
