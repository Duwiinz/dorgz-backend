/**
 * src/controllers/payment.controller.ts
 *
 * Handles payment HTTP requests.
 */

import { Request, Response } from "express";

import { db } from "../config/firebase";
import { PaymentService } from "../services/payment.service";
import { InitializePaymentBody } from "../validators/payment.validator";
import { sendCreated } from "../utils/response";

const paymentService = new PaymentService(db);

export const paymentController = {
  /**
   * Initializes a subscription payment.
   */
  async initialize(
  req: Request<{}, {}, InitializePaymentBody>,
  res: Response
): Promise<void> {
    const result = await paymentService.initializePayment(req.body);

    sendCreated(res, "Payment initialised successfully", result);
  },
};
