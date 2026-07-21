/**
 * src/controllers/payment.controller.ts
 *
 * Handles POST /payments/initialize
 */

import { Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/firebase";
import { paystackService } from "../services/paystack.service";
import { PaymentService } from "../services/payment.service";
import { OrganizationService } from "../services/organization.service";
import { logger } from "../utils/logger";
import { InitializePaymentBody } from "../validators/payment.validator";
import { sendCreated } from "../utils/response";
import {
  PaymentStatus,
  PLAN_PRICING,
} from "../types";

// ───────────────────────────────────────────────────────────────

const paymentService = new PaymentService(db);
const organizationService = new OrganizationService(db);

// ───────────────────────────────────────────────────────────────

export const paymentController = {
  async initialize(req: Request, res: Response): Promise<void> {
    const body = req.body as InitializePaymentBody;

    const {
      email,
      organizationId,
      organizationName,
      planId,
      billingCycle,
    } = body;

    // Backend calculates the amount.
    const amount = PLAN_PRICING[planId][billingCycle];

    const reference = `DORGZ-${uuidv4()}`;

    logger.info(
      {
        reference,
        organizationId,
        planId,
        billingCycle,
        amount,
      },
      "[payment] Initialising payment"
    );

    // Create pending organisation.
    await organizationService.createPendingOrganization({
      organizationId,
      organizationName,
      ownerEmail: email,
    });

    // Create pending payment.
    const pendingPayment =
      await paymentService.createPendingPayment({
        organizationId,
        organizationName,
        email,
        amount,
        planId,
        billingCycle,
        reference,
      });

    let paystackData;

    try {
      paystackData =
        await paystackService.initializeTransaction({
          email,
          amount,
          reference,
          metadata: {
            organizationId,
            organizationName,
            planId,
            billingCycle,
            paymentId: pendingPayment.id,
            custom_fields: [
              {
                display_name: "Organization",
                variable_name: "organization_name",
                value: organizationName,
              },
              {
                display_name: "Plan",
                variable_name: "plan",
                value: planId,
              },
              {
                display_name: "Billing Cycle",
                variable_name: "billing_cycle",
                value: billingCycle,
              },
            ],
          },
        });
    } catch (err) {
      await paymentService
        .updatePaymentStatus({
          paymentId: pendingPayment.id,
          status: PaymentStatus.FAILED,
        })
        .catch((updateErr) =>
          logger.error(
            {
              err: updateErr,
              paymentId: pendingPayment.id,
            },
            "[payment] Failed to update payment status"
          )
        );

      throw err;
    }

    logger.info(
      {
        paymentId: pendingPayment.id,
        organizationId,
        reference,
      },
      "[payment] Payment initialised"
    );

    sendCreated(res, "Payment initialised successfully", {
      paymentId: pendingPayment.id,
      reference: paystackData.reference,
      authorization_url: paystackData.authorization_url,
      access_code: paystackData.access_code,
    });
  },
};
