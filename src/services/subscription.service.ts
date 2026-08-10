/**
 * src/services/subscription.service.ts
 *
 * Subscription Domain Service.
 *
 * Responsibilities
 * ----------------
 * ✓ Create subscription payloads
 * ✓ Calculate subscription expiry
 * ✓ Calculate grace period
 * ✓ Build activation dates used by OrganizationService
 *
 * NOTE:
 * Firestore writes are NOT performed here.
 * The webhook transaction owns all writes.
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
  extends Omit<
    Subscription,
    "startDate" | "expiryDate" | "createdAt" | "updatedAt"
  > {
  startDate: admin.firestore.Timestamp;
  expiryDate: admin.firestore.Timestamp;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export interface SubscriptionDates {
  subscriptionStartedAt: admin.firestore.Timestamp;
  subscriptionExpiresAt: admin.firestore.Timestamp;
  gracePeriodEndsAt: admin.firestore.Timestamp;
}

export class SubscriptionService {
  /**
   * Creates a Firestore reference for a new subscription.
   */
  newSubscriptionRef(
    db: admin.firestore.Firestore
  ): admin.firestore.DocumentReference {
    return db.collection(Collections.SUBSCRIPTIONS).doc();
  }

  /**
   * Builds a subscription document.
   *
   * No Firestore writes happen here.
   */
  buildSubscriptionData(
    organizationId: string,
    plan: SubscriptionPlan,
    billingCycle: BillingCycle,
    paymentReference: string,
    subscriptionId: string
  ): SubscriptionData {
    const dates = this.calculateSubscriptionDates(
      billingCycle
    );

    return {
      id: subscriptionId,

      organizationId,

      plan,

      billingCycle,

      status: SubscriptionStatus.ACTIVE,

      startDate: dates.subscriptionStartedAt,

      expiryDate: dates.subscriptionExpiresAt,

      paymentReference,

      createdAt: admin.firestore.Timestamp.now(),

      updatedAt: admin.firestore.Timestamp.now(),
    };
  }

  /**
   * Calculates every important subscription date.
   *
   * Single source of truth.
   */
  calculateSubscriptionDates(
    billingCycle: BillingCycle
  ): SubscriptionDates {
    const start = new Date();

    const expiry = new Date(start);

    expiry.setDate(
      expiry.getDate() +
        PLAN_DURATION_DAYS[billingCycle]
    );

    const grace = new Date(expiry);

    grace.setDate(grace.getDate() + 7);

    return {
      subscriptionStartedAt:
        admin.firestore.Timestamp.fromDate(start),

      subscriptionExpiresAt:
        admin.firestore.Timestamp.fromDate(expiry),

      gracePeriodEndsAt:
        admin.firestore.Timestamp.fromDate(grace),
    };
  }
}
