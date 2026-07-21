/**
 * src/routes/webhook.routes.ts
 *
 * Webhook routes — intentionally minimal.
 *
 * IMPORTANT: the webhook endpoint must NOT use JSON body parsing middleware
 * that discards the raw body. Raw body capture is handled in app.ts via the
 * JSON parser's `verify` callback, attaching it as req.rawBody.
 *
 * POST /webhooks/paystack
 */

import { Router } from "express";
import { webhookController } from "../controllers/webhook.controller";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

/**
 * POST /webhooks/paystack
 * Header: x-paystack-signature (HMAC-SHA512)
 */
router.post(
  "/paystack",
  asyncHandler(webhookController.handlePaystack)
);

export default router;
