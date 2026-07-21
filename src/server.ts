/**
 * src/server.ts
 *
 * HTTP server entry point — the only file that calls app.listen().
 *
 * Boot sequence:
 *   1. env.ts validates all environment variables (process.exit(1) on failure).
 *   2. firebase.ts initialises the Admin SDK singleton.
 *   3. createApp() builds the configured Express application.
 *   4. app.listen() opens the TCP socket.
 *
 * Cloud Functions migration path (Blaze plan):
 *   Replace this file with:
 *
 *     import { onRequest } from "firebase-functions/v2/https";
 *     import { createApp } from "./app";
 *     export const api = onRequest(createApp());
 *
 *   Zero changes required to any service, controller, or route.
 */

// env.ts MUST be imported first — validates all variables before anything else.
import { config } from "./config/env";

// Initialise Firebase Admin SDK singleton.
import "./config/firebase";

import { createApp } from "./app";
import { logger } from "./utils/logger";

// ─── Start Server ─────────────────────────────────────────────────────────────

const app = createApp();

const server = app.listen(config.port, () => {
  logger.info(
    {
      service: "dorgz-backend",
      port: config.port,
      environment: config.nodeEnv,
      health: `http://localhost:${config.port}/health`,
    },
    `🚀 D'Orgz API running on port ${config.port} [${config.nodeEnv}]`
  );
});

// ─── Graceful Shutdown ────────────────────────────────────────────────────────

function shutdown(signal: string): void {
  logger.info({ signal }, "Shutdown signal received — closing server gracefully");

  server.close(() => {
    logger.info("HTTP server closed. Exiting.");
    process.exit(0);
  });

  // Force exit if graceful shutdown hangs beyond 10 seconds.
  setTimeout(() => {
    logger.error("Graceful shutdown timed out. Forcing exit.");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// ─── Safety Nets ──────────────────────────────────────────────────────────────

process.on("unhandledRejection", (reason: unknown) => {
  logger.fatal({ reason }, "Unhandled promise rejection — exiting");
  process.exit(1);
});

process.on("uncaughtException", (error: Error) => {
  logger.fatal({ err: error }, "Uncaught exception — exiting");
  process.exit(1);
});

export { server };
