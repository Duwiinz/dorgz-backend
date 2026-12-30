/**
 * src/app.ts
 *
 * Express application factory.
 *
 * Exports `createApp()` — never calls `app.listen()`.
 * This separation allows the same app to be used by:
 *   - server.ts   → standalone Express server (current)
 *   - functions/  → Firebase Cloud Functions onRequest(createApp()) (future)
 */

import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";

import { config } from "./config/env";
import { logger } from "./utils/logger";
import {
  globalErrorHandler,
  notFoundHandler,
} from "./middleware/error.middleware";
import { RawBodyRequest } from "./types";

import { swaggerSpec } from "./config/swagger";

import healthRoutes from "./routes/health.routes";
import paymentRoutes from "./routes/payment.routes";
import webhookRoutes from "./routes/webhook.routes";
import bankRoutes from "./routes/bank.routes";
import organizationRoutes from "./routes/organization.routes";
import organizationModuleRoutes from "./modules/organizations/organization.routes";
import authRoutes from "./modules/auth/auth.routes";
import membershipRoutes from "./modules/memberships/membership.routes";
import userRoutes from "./modules/users/user.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";

export function createApp(): Application {
  const app = express();

  /**
   * Express is running behind a proxy
   */
  app.set("trust proxy", 1);

  // ---------------------------------------------------------------------------
  // Swagger Documentation
  // ---------------------------------------------------------------------------

  app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
  );

  // ---------------------------------------------------------------------------
  // 1. Security Headers
  // ---------------------------------------------------------------------------

  app.use(
    helmet({
      contentSecurityPolicy: config.isProduction,
    })
  );

  // ---------------------------------------------------------------------------
  // 2. CORS
  // ---------------------------------------------------------------------------

  app.use(
    cors({
      origin: (_origin, callback) => {
        callback(null, true);
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "x-api-key",
      ],
      credentials: true,
    })
  );

  // ---------------------------------------------------------------------------
  // 3. Compression
  // ---------------------------------------------------------------------------

  app.use(compression());

  // ---------------------------------------------------------------------------
  // 4. HTTP Logging
  // ---------------------------------------------------------------------------

  app.use(
    pinoHttp({
      logger,

      autoLogging: {
        ignore: (req) => req.url === "/health",
      },

      customLogLevel: (_req, res) => {
        if (res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
    })
  );

  // ---------------------------------------------------------------------------
  // 5. Body Parser
  // ---------------------------------------------------------------------------

  app.use(
    express.json({
      limit: "10mb",

      verify: (req: RawBodyRequest, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  app.use(
    express.urlencoded({
      extended: true,
      limit: "10mb",
    })
  );

  // ---------------------------------------------------------------------------
  // Health Route
  // ---------------------------------------------------------------------------

  app.use("/health", healthRoutes);

  // ---------------------------------------------------------------------------
// API Routes
// ---------------------------------------------------------------------------

app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/banks", bankRoutes);

app.use("/api/v1/organizations", organizationModuleRoutes);

app.use("/api/v1/organizations", organizationRoutes);

app.use("/api/v1/payments", paymentRoutes);

app.use("/api/v1/webhooks", webhookRoutes);

app.use("/api/v1/memberships", membershipRoutes);

app.use("/api/v1/users", userRoutes);

app.use("/api/v1/dashboard", dashboardRoutes);

  // ---------------------------------------------------------------------------
  // 404 Handler
  // ---------------------------------------------------------------------------

  app.use(notFoundHandler);

  // ---------------------------------------------------------------------------
  // Global Error Handler
  // ---------------------------------------------------------------------------

  app.use(globalErrorHandler);

  return app;
}
