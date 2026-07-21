/**
 * src/routes/payment.routes.ts
 *
 * Thin routing layer — no business logic.
 * Routes call validation middleware, then controllers.
 *
 * POST /payments/initialize
 */

import { Router } from "express";
import { paymentController } from "../controllers/payment.controller";
import { initializePaymentSchema } from "../validators/payment.validator";
import { validateBody } from "../middleware/validate.middleware";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

/**
 * POST /payments/initialize
 * Body: { email, amount, organizationId, organizationName, planId }
 */
router.post(
  "/initialize",
  validateBody(initializePaymentSchema),
  asyncHandler(paymentController.initialize)
);

export default router;
