/**
 * src/services/subscription.service.ts
 *
 * Responsible for:
 *   - buildSubscriptionData()  — constructs the subscription document (used inside transactions)
 *   - getExpiryDate()          — calculates expiry based on plan duration
 *
 * IMPORTANT: createSubscription writes are performed inside the Firestore
 * transaction in the webhook handler (webhook.controller.ts), not here.
 * This service exposes helpers that the controller uses within the transaction.
 * This keeps the transaction boundary in one place.
 */

import * as admin from "firebase-admin";
import { Collections } from "../models/collections";
import {
  BillingCycle,
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
  PLAN_DURATION_DAYS,
} from "../types";

export interface SubscriptionData
  extends Omit<Subscription, "startDate" | "expiryDate" | "createdAt" | "updatedAt"> {
  startDate: admin.firestore.Timestamp;
  expiryDate: admin.firestore.Timestamp;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export class SubscriptionService {

  /**
   * Returns the Firestore document reference for a new subscription.
   */
  newSubscriptionRef(
    db: admin.firestore.Firestore
  ): admin.firestore.DocumentReference {
    return db.collection(Collections.SUBSCRIPTIONS).doc();
  }

  /**
   * Builds the subscription document payload to be written inside a transaction.
   *
   * @param organizationId  — the org this subscription belongs to
   * @param plan            — chosen plan (basic / professional / enterprise)
   * @param paymentReference — the Paystack reference linking payment → subscription
   * @param subscriptionId  — pre-generated document ID
   */
  buildSubscriptionData(
    organizationId: string,
    plan: SubscriptionPlan,
    billingCycle: BillingCycle,
    paymentReference: string,
    subscriptionId: string
  ): SubscriptionData {
    const now = admin.firestore.Timestamp.now();

    const expiryDate = this.calculateExpiryDate(
      billingCycle,
      now.toDate()
    );

    return {
      id: subscriptionId,
      organizationId,
      plan,
      billingCycle,
      status: SubscriptionStatus.ACTIVE,
      startDate: now,
      expiryDate,
      paymentReference,
      createdAt: now,
      updatedAt: now,
    };
  }

  /**
 * Calculates the subscription expiry date based on the plan duration.
 */
  private calculateExpiryDate(
  billingCycle: BillingCycle,
  startDate: Date
): admin.firestore.Timestamp {
    const durationDays = PLAN_DURATION_DAYS[billingCycle];

    const expiry = new Date(startDate);

    expiry.setDate(expiry.getDate() + durationDays);

    return admin.firestore.Timestamp.fromDate(expiry);
  }
}
