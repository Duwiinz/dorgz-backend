/**
 * src/services/payment.service.ts
 *
 * Responsible for:
 *   - createPendingPayment()      — persist a payment record BEFORE calling Paystack
 *   - findPaymentByReference()    — idempotency lookup
 *   - updatePaymentStatus()       — mark as success/failed
 *   - isDuplicatePayment()        — guard against re-processing the same reference
 *
 * Design: No Express imports. Accepts a `db` parameter so it can be called
 * from a Cloud Function with zero changes.
 */

import { Firestore, FieldValue } from "@google-cloud/firestore";
import { logger } from "../utils/logger";
import { AppError } from "../middleware/error.middleware";
import { Collections } from "../models/collections";
import {
  BillingCycle,
  Payment,
  PaymentStatus,
  SubscriptionPlan,
  PaystackVerifyData,
} from "../types";

// ─── Payload Types ────────────────────────────────────────────────────────────

export interface CreatePendingPaymentInput {
  organizationId: string;
  organizationName: string;
  email: string;
  amount: number;
  planId: SubscriptionPlan;
  billingCycle: BillingCycle;
  reference: string;
}

export interface UpdatePaymentStatusInput {
  paymentId: string;
  status: PaymentStatus;
  paystackResponse?: PaystackVerifyData;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export class PaymentService {
  constructor(private readonly db: Firestore) { }

  /**
   * Persist a PENDING payment record to Firestore BEFORE calling Paystack.
   * This ensures an audit trail even if the Paystack API call fails.
   */
  async createPendingPayment(
    input: CreatePendingPaymentInput
  ): Promise<Payment> {
    const ref = this.db.collection(Collections.PAYMENTS).doc();
    const id = ref.id;
    const now = FieldValue.serverTimestamp();

    const payment: Omit<Payment, "createdAt" | "updatedAt"> & {
      createdAt: FieldValue;
      updatedAt: FieldValue;
    } = {
      id,
      organizationId: input.organizationId,
      organizationName: input.organizationName,
      reference: input.reference,
      amount: input.amount,
      currency: "NGN",
      email: input.email,
      planId: input.planId,
      billingCycle: input.billingCycle,
      status: PaymentStatus.PENDING,
      paystackResponse: null,
      createdAt: now,
      updatedAt: now,
    };

    await ref.set(payment);

    logger.info(
      { paymentId: id, reference: input.reference, organizationId: input.organizationId },
      "[payment] Pending payment record created"
    );

    // Return the document — timestamps will be server-side, cast is acceptable here.
    return { ...payment } as unknown as Payment;
  }

  /**
   * Look up a payment by Paystack reference.
   * Returns null if not found (caller decides how to handle).
   */
  async findPaymentByReference(reference: string): Promise<Payment | null> {
    const snapshot = await this.db
      .collection(Collections.PAYMENTS)
      .where("reference", "==", reference)
      .limit(1)
      .get();

    if (snapshot.empty) {
      logger.warn(
        { reference },
        "[payment] No payment found for supplied reference"
      );
      return null;
    }

    const doc = snapshot.docs[0];
    if (!doc) return null;

    return { id: doc.id, ...doc.data() } as Payment;
  }

  /**
   * Returns true if a payment with this reference already has SUCCESS status.
   * Used by the webhook handler to implement idempotency.
   */
  async isDuplicatePayment(reference: string): Promise<boolean> {
    const payment = await this.findPaymentByReference(reference);
    return payment?.status === PaymentStatus.SUCCESS;
  }

  /**
   * Update a payment's status and optionally attach the full Paystack response.
   * Called from the webhook handler — does NOT use a transaction (the webhook
   * handler uses a Firestore transaction that wraps this update itself).
   */
  async updatePaymentStatus(input: UpdatePaymentStatusInput): Promise<void> {
    const ref = this.db.collection(Collections.PAYMENTS).doc(input.paymentId);

    const doc = await ref.get();
    if (!doc.exists) {
      throw new AppError(
        `Payment ${input.paymentId} not found`,
        404,
        "PAYMENT_NOT_FOUND"
      );
    }

    await ref.update({
      status: input.status,
      paystackResponse: input.paystackResponse ?? null,
      updatedAt: FieldValue.serverTimestamp(),
    });

    logger.info(
      { paymentId: input.paymentId, status: input.status },
      "[payment] Payment status updated"
    );
  }
}
