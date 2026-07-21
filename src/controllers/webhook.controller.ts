/**
 * src/controllers/webhook.controller.ts
 *
 * Handles POST /webhooks/paystack
 *
 * Security & reliability flow:
 *   1. Validate HMAC-SHA512 signature → reject with 401 if invalid.
 *   2. Only process `charge.success` events — return 200 for all others
 *      (Paystack retries unacknowledged webhooks; we must always return 200).
 *   3. Idempotency check: look up the payment by reference.
 *      If already SUCCESS → return 200 immediately (no duplicate processing).
 *   4. Call Paystack verifyTransaction — NEVER trust the webhook body alone.
 *   5. Guard: if Paystack verification returns non-success → return 200 (log it).
 *   6. Atomically update payment + create subscription + activate organization
 *      inside a single Firestore transaction. If any step fails → full rollback.
 *
 * Why always return 200?
 *   Paystack interprets any non-2xx response as a failure and retries the
 *   webhook. Returning 200 (even for invalid signatures or ignored events)
 *   avoids infinite retry loops. We log the rejection internally.
 */

import { Request, Response } from "express";
import * as admin from "firebase-admin";
import { db } from "../config/firebase";
import { paystackService } from "../services/paystack.service";
import { PaymentService } from "../services/payment.service";
import { OrganizationService } from "../services/organization.service";
import { SubscriptionService } from "../services/subscription.service";
import { Collections } from "../models/collections";
import { PaymentStatus, RawBodyRequest } from "../types";
import { logger } from "../utils/logger";


// ─── Service Instances ────────────────────────────────────────────────────────

const paymentService = new PaymentService(db);
const organizationService = new OrganizationService(db);
const subscriptionService = new SubscriptionService();

// ─── Controller ───────────────────────────────────────────────────────────────

export const webhookController = {
  /**
   * POST /webhooks/paystack
   *
   * Receives, validates, and processes Paystack webhook events.
   * Always returns 200 to prevent Paystack retry loops.
   */
  async handlePaystack(req: Request, res: Response): Promise<void> {
    const signature = req.headers["x-paystack-signature"] as string | undefined;
    const rawBody = (req as RawBodyRequest).rawBody;

    // ── 1. Validate signature ─────────────────────────────────────────────────
    if (!signature || !rawBody) {
      logger.warn("[webhook] Missing signature or raw body — rejecting silently");
      // Return 200 to stop Paystack from retrying a permanently invalid request.
      res.status(200).json({ received: true });
      return;
    }

    const isValid = paystackService.validateWebhookSignature(rawBody, signature);
    if (!isValid) {
      logger.warn(
        { signature: signature.slice(0, 8) + "..." },
        "[webhook] Invalid HMAC signature"
      );
      res.status(200).json({ received: true });
      return;
    }

    interface PaystackWebhookEvent {
      event: string;
      data: {
        reference: string;
      };
    }

    // ── 2. Parse event ────────────────────────────────────────────────────────
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const event = req.body as PaystackWebhookEvent;
    const eventType: string = event?.event ?? "";
    const reference: string = event?.data?.reference ?? "";

    logger.info({ eventType, reference }, "[webhook] Event received");

    // Only process charge.success — acknowledge everything else.
    if (eventType !== "charge.success") {
      logger.info({ eventType }, "[webhook] Ignoring non-charge.success event");
      res.status(200).json({ received: true });
      return;
    }

    if (!reference) {
      logger.error("[webhook] charge.success event missing reference");
      res.status(200).json({ received: true });
      return;
    }

    // ── 3. Idempotency check ──────────────────────────────────────────────────
    const isDuplicate = await paymentService.isDuplicatePayment(reference);
    if (isDuplicate) {
      logger.info(
        { reference },
        "[webhook] Duplicate event — payment already processed, skipping"
      );
      res.status(200).json({ received: true, duplicate: true });
      return;
    }

    // ── 4. Find pending payment ───────────────────────────────────────────────
    const payment = await paymentService.findPaymentByReference(reference);
    if (!payment) {
      logger.error(
        { reference },
        "[webhook] No payment record found for reference — possible race condition or manual charge"
      );
      res.status(200).json({ received: true });
      return;
    }

    // ── 5. Verify with Paystack (never trust the webhook body alone) ──────────
    let verifyData;
    try {
      verifyData = await paystackService.verifyTransaction(reference);
    } catch (err) {
      logger.error(
        { err, reference },
        "[webhook] Paystack verification failed"
      );
      res.status(200).json({ received: true });
      return;
    }

    if (verifyData.status !== "success") {
      logger.warn(
        { reference, paystackStatus: verifyData.status },
        "[webhook] Paystack verification returned non-success status"
      );

      // Update the local record to match Paystack's status.
      await paymentService.updatePaymentStatus({
        paymentId: payment.id,
        status:
          verifyData.status === "abandoned"
            ? PaymentStatus.ABANDONED
            : PaymentStatus.FAILED,
        paystackResponse: verifyData,
      });

      res.status(200).json({ received: true });
      return;
    }

    // ── 6. Atomic Firestore transaction ───────────────────────────────────────
    // All three writes must succeed together or fully roll back.
    try {
      await db.runTransaction(async (transaction) => {
        // ─ References ─────────────────────────────────────────────────────────
        const paymentRef = db.collection(Collections.PAYMENTS).doc(payment.id);
        const subscriptionRef = subscriptionService.newSubscriptionRef(db);
        const subscriptionId = subscriptionRef.id;
        const orgRef = db
          .collection(Collections.ORGANIZATIONS)
          .doc(payment.organizationId);

        // ─ Reads (must come before writes in Firestore transactions) ──────────
        const [paymentSnap, orgSnap] = await Promise.all([
          transaction.get(paymentRef),
          transaction.get(orgRef),
        ]);

        // ─ Re-check idempotency inside the transaction ─────────────────────────
        const currentStatus = paymentSnap.data()?.status as string | undefined;
        if (currentStatus === PaymentStatus.SUCCESS) {
          logger.info(
            { reference, paymentId: payment.id },
            "[webhook] Transaction-level idempotency: already SUCCESS, aborting"
          );
          return; // Transaction commits as a no-op.
        }

        const now = admin.firestore.Timestamp.now();

        // ─ Write 1: Update payment to SUCCESS ─────────────────────────────────
        transaction.update(paymentRef, {
          status: PaymentStatus.SUCCESS,
          paystackResponse: verifyData,
          updatedAt: now,
        });

        // ─ Write 2: Create subscription ───────────────────────────────────────
        const subscriptionData = subscriptionService.buildSubscriptionData(
          payment.organizationId,
          payment.planId,
          payment.billingCycle,
          reference,
          subscriptionId
        );
        transaction.set(subscriptionRef, subscriptionData);

        // ─ Write 3: Activate organization ─────────────────────────────────────
        const activationUpdate =
          organizationService.buildActivationUpdate(subscriptionId);

        if (orgSnap.exists) {
          transaction.update(orgRef, activationUpdate);
        } else {
          // Org was not pre-created (edge case) — create it now.
          transaction.set(orgRef, {
            id: payment.organizationId,
            name: payment.organizationName,
            ownerEmail: payment.email,
            ownerId: null,
            ...activationUpdate,
            createdAt: now,
          });
        }

        logger.info(
          {
            paymentId: payment.id,
            subscriptionId,
            organizationId: payment.organizationId,
            reference,
          },
          "[webhook] Firestore transaction prepared"
        );
      });

      logger.info(
        { reference, organizationId: payment.organizationId },
        "[webhook] ✅ Organization activated successfully"
      );
    } catch (err) {
      logger.error(
        { err, reference, paymentId: payment.id },
        "[webhook] Firestore transaction failed — rolling back"
      );
      // Still return 200 — Paystack will retry if we return non-2xx.
      // Log the error for manual investigation.
      res.status(200).json({ received: true, error: "processing_failed" });
      return;
    }

    res.status(200).json({ received: true, processed: true });
  },
};
