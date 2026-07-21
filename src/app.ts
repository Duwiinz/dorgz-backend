/**
 * src/app.ts
 *
 * Express application factory.
 *
 * Exports `createApp()` — never calls `app.listen()`.
 * This separation allows the same app to be used by:
 *   - server.ts   → standalone Express server (current)
 *   - functions/  → Firebase Cloud Functions onRequest(createApp()) (future)
 *
 * Middleware registration order:
 *   1. Helmet
 *   2. CORS
 *   3. Compression
 *   4. Pino HTTP Logger
 *   5. Body Parser + Raw Body Capture
 *   6. Routes
 *   7. 404 Handler
 *   8. Global Error Handler
 */

import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import pinoHttp from "pino-http";

import { config } from "./config/env";
import { logger } from "./utils/logger";
import {
  globalErrorHandler,
  notFoundHandler,
} from "./middleware/error.middleware";
import { RawBodyRequest } from "./types";

import paymentRoutes from "./routes/payment.routes";
import webhookRoutes from "./routes/webhook.routes";

const { version } = require("../package.json") as { version: string };

export function createApp(): Application {
  const app = express();

  /**
   * Express is running behind a proxy
   * (Cloud Run, Render, Railway, Firebase Hosting, Nginx, etc.)
   */
  app.set("trust proxy", 1);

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
        // TODO: Restrict this in production.
        callback(null, true);
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "x-api-key"],
      credentials: true,
    })
  );

  // ---------------------------------------------------------------------------
  // 3. Compression
  // ---------------------------------------------------------------------------

  app.use(compression());

  // ---------------------------------------------------------------------------
  // 4. HTTP Request Logging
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
  // 5. Body Parsing + Raw Body Capture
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
  // Health Check
  // ---------------------------------------------------------------------------

  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      status: "healthy",
      service: "dorgz-backend",
      version,
      environment: config.nodeEnv,
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // ---------------------------------------------------------------------------
  // API Routes
  // ---------------------------------------------------------------------------

  app.use("/api/v1/payments", paymentRoutes);
  app.use("/api/v1/webhooks", webhookRoutes);

  // ---------------------------------------------------------------------------
  // 404 Handler
  // ---------------------------------------------------------------------------

  app.use(notFoundHandler);

  // ---------------------------------------------------------------------------
  // Global Error Handler (Must Be Last)
  // ---------------------------------------------------------------------------

  app.use(globalErrorHandler);

  return app;
}
