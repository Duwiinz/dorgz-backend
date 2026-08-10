/**
 * src/services/webhook.service.ts
 *
 * Paystack webhook business logic.
 */

import { Request } from "express";
import * as admin from "firebase-admin";

import { AppError } from "../shared/errors/app-error";
import { Collections } from "../models/collections";
import { OrganizationService } from "./organization.service";
import { PaymentService } from "./payment.service";
import { paystackService } from "./paystack.service";
import { SubscriptionService } from "./subscription.service";
import {
  Payment,
  PaymentStatus,
  PaystackVerifyData,
  RawBodyRequest,
} from "../types";
import {
  PaystackWebhookEvent,
  PaystackWebhookResult,
} from "../types/webhook.types";
import { logger } from "../utils/logger";

export class WebhookService {
  private readonly paymentService: PaymentService;
  private readonly organizationService: OrganizationService;
  private readonly subscriptionService: SubscriptionService;

  constructor(private readonly db: admin.firestore.Firestore) {
    this.paymentService = new PaymentService(db);
    this.organizationService = new OrganizationService(db);
    this.subscriptionService = new SubscriptionService();
  }

  /**
   * Receives, validates, and processes Paystack webhook events.
   * Always returns an acknowledgement body to prevent Paystack retry loops.
   */
  async handlePaystack(req: Request): Promise<PaystackWebhookResult> {
    const signature = req.headers["x-paystack-signature"] as string | undefined;
    const rawBody = (req as RawBodyRequest).rawBody;

    if (!this.validateSignature(signature, rawBody)) {
      return { received: true };
    }

    const { eventType, reference } = this.parseWebhookEvent(req);

    logger.info({ eventType, reference }, "[webhook] Event received");

    if (eventType !== "charge.success") {
      logger.info({ eventType }, "[webhook] Ignoring non-charge.success event");
      return { received: true };
    }

    if (!reference) {
      logger.error("[webhook] charge.success event missing reference");
      return { received: true };
    }

    const isDuplicate =
      await this.paymentService.isDuplicatePayment(reference);

    if (isDuplicate) {
      logger.info(
        { reference },
        "[webhook] Duplicate event — payment already processed, skipping"
      );
      return { received: true, duplicate: true };
    }

    const payment =
      await this.paymentService.findPaymentByReference(reference);

    if (!payment) {
      logger.error(
        { reference },
        "[webhook] No payment record found for reference — possible race condition or manual charge"
      );
      return { received: true };
    }

    const verifyData = await this.verifyTransaction(reference);

    if (!verifyData) {
      return { received: true };
    }

    if (verifyData.status !== "success") {
      logger.warn(
        { reference, paystackStatus: verifyData.status },
        "[webhook] Paystack verification returned non-success status"
      );

      await this.paymentService.updatePaymentStatus({
        paymentId: payment.id,
        status:
          verifyData.status === "abandoned"
            ? PaymentStatus.ABANDONED
            : PaymentStatus.FAILED,
        paystackResponse: verifyData,
      });

      return { received: true };
    }

    return this.processSuccessfulPayment(payment, reference, verifyData);
  }

  private validateSignature(
    signature: string | undefined,
    rawBody: Buffer | undefined
  ): boolean {
    if (!signature || !rawBody) {
      logger.warn("[webhook] Missing signature or raw body — rejecting silently");
      return false;
    }

    const isValid = paystackService.validateWebhookSignature(rawBody, signature);

    if (!isValid) {
      logger.warn(
        { signature: signature.slice(0, 8) + "..." },
        "[webhook] Invalid HMAC signature"
      );
      return false;
    }

    return true;
  }

  private parseWebhookEvent(req: Request): {
    eventType: string;
    reference: string;
  } {
    const event = req.body as PaystackWebhookEvent;

    return {
      eventType: event?.event ?? "",
      reference: event?.data?.reference ?? "",
    };
  }

  private async verifyTransaction(
    reference: string
  ): Promise<PaystackVerifyData | null> {
    try {
      return await paystackService.verifyTransaction(reference);
    } catch (err) {
      logger.error(
        { err, reference },
        "[webhook] Paystack verification failed"
      );
      return null;
    }
  }

  private async processSuccessfulPayment(
    payment: Payment,
    reference: string,
    verifyData: PaystackVerifyData
  ): Promise<PaystackWebhookResult> {
    try {
      await this.activateOrganization(payment, reference, verifyData);

      logger.info(
        { reference, organizationId: payment.organizationId },
        "[webhook] ✅ Organization activated successfully"
      );
    } catch (err) {
      logger.error(
        { err, reference, paymentId: payment.id },
        "[webhook] Firestore transaction failed — rolling back"
      );
      return { received: true, error: "processing_failed" };
    }

    return { received: true, processed: true };
  }

  private async activateOrganization(
    payment: Payment,
    reference: string,
    verifyData: PaystackVerifyData
  ): Promise<void> {
    await this.db.runTransaction(async (transaction) => {
      const paymentRef = this.db
        .collection(Collections.PAYMENTS)
        .doc(payment.id);
      const subscriptionRef =
        this.subscriptionService.newSubscriptionRef(this.db);
      const subscriptionId = subscriptionRef.id;
      const orgRef = this.db
        .collection(Collections.ORGANIZATIONS)
        .doc(payment.organizationId);

      const [paymentSnap, orgSnap] = await Promise.all([
        transaction.get(paymentRef),
        transaction.get(orgRef),
      ]);

      const currentStatus = paymentSnap.data()?.status as string | undefined;
      if (currentStatus === PaymentStatus.SUCCESS) {
        logger.info(
          { reference, paymentId: payment.id },
          "[webhook] Transaction-level idempotency: already SUCCESS, aborting"
        );
        return;
      }

      if (!orgSnap.exists) {
        throw new AppError(
          "Organization not found.",
          404,
          "ORGANIZATION_NOT_FOUND"
        );
      }

      const now = admin.firestore.Timestamp.now();
      const subscriptionDates =
        this.subscriptionService.calculateSubscriptionDates(
          payment.billingCycle
        );

      transaction.update(paymentRef, {
        status: PaymentStatus.SUCCESS,
        paystackResponse: verifyData,
        updatedAt: now,
      });

      const subscriptionData =
        this.subscriptionService.buildSubscriptionData(
          payment.organizationId,
          payment.planId,
          payment.billingCycle,
          reference,
          subscriptionId
        );
      subscriptionData.startDate =
        subscriptionDates.subscriptionStartedAt;
      subscriptionData.expiryDate =
        subscriptionDates.subscriptionExpiresAt;
      transaction.set(subscriptionRef, subscriptionData);

      const activationUpdate =
        this.organizationService.buildActivationUpdate({
          subscriptionId,
          ...subscriptionDates,
        });

      transaction.update(orgRef, activationUpdate);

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
  }
}
