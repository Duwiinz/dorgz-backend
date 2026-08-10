/**
 * src/routes/payment.routes.ts
 *
 * Payment routes.
 */

import { Router } from "express";

import { paymentController } from "../controllers/payment.controller";
import { validateBody } from "../middleware/validate.middleware";
import { asyncHandler } from "../utils/asyncHandler";
import { initializePaymentSchema } from "../validators/payment.validator";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Payments
 *     description: Subscription payment initialization
 */

/**
 * @swagger
 * /api/v1/payments/initialize:
 *   post:
 *     summary: Initialize a subscription payment
 *     description: >
 *       Creates a pending payment record for an existing eligible organization,
 *       calculates the subscription amount on the server, and initializes a
 *       Paystack checkout transaction.
 *     tags:
 *       - Payments
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - organizationId
 *               - planId
 *               - billingCycle
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: owner@example.com
 *               organizationId:
 *                 type: string
 *                 example: org_123
 *               planId:
 *                 type: string
 *                 enum:
 *                   - basic
 *                   - pro
 *                 example: basic
 *               billingCycle:
 *                 type: string
 *                 enum:
 *                   - monthly
 *                   - yearly
 *                 example: monthly
 *     responses:
 *       201:
 *         description: Payment initialised successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Payment initialised successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     paymentId:
 *                       type: string
 *                       example: pay_abc123
 *                     reference:
 *                       type: string
 *                       example: DORGZ-PAY-550e8400-e29b-41d4-a716-446655440000
 *                     authorization_url:
 *                       type: string
 *                       format: uri
 *                       example: https://checkout.paystack.com/xxxxxxxx
 *                     access_code:
 *                       type: string
 *                       example: ACCESS_xxxxxxxxx
 *       400:
 *         description: Validation failed.
 *       404:
 *         description: Organization not found.
 *       409:
 *         description: Organization already has an active subscription.
 *       500:
 *         description: Internal server error.
 *       502:
 *         description: Paystack initialization failed.
 */
router.post(
  "/initialize",
  validateBody(initializePaymentSchema),
  asyncHandler(paymentController.initialize)
);

export default router;
