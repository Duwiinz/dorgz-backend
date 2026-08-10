/**
 * src/services/organization.service.ts
 *
 * Organization domain service.
 *
 * Responsibilities:
 *   - Retrieve organizations.
 *   - Validate subscription eligibility.
 *   - Build organization activation payload.
 *   - Update organization owner.
 *
 * NOTE:
 * Organization creation is handled exclusively by
 * organization_registration.service.ts.
 */

import * as admin from "firebase-admin";

import { logger } from "../utils/logger";
import { AppError } from "../shared/errors/app-error";
import { Collections } from "../models/collections";
import {
  Organization,
  OrganizationStatus,
  SubscriptionStatus,
} from "../types";

export class OrganizationService {
  constructor(
    private readonly db: admin.firestore.Firestore
  ) {}

  /**
   * Returns an organization by ID.
   */
  async findById(
    organizationId: string
  ): Promise<Organization> {
    const doc = await this.db
      .collection(Collections.ORGANIZATIONS)
      .doc(organizationId)
      .get();

    if (!doc.exists) {
      throw new AppError(
        "Organization not found.",
        404,
        "ORGANIZATION_NOT_FOUND"
      );
    }

    return doc.data() as Organization;
  }

  /**
   * Ensures the organization is eligible to
   * start a subscription payment.
   */
  async ensureEligibleForSubscription(
    organizationId: string
  ): Promise<Organization> {
    const organization =
      await this.findById(organizationId);

    if (
      organization.status === OrganizationStatus.ACTIVE &&
      organization.subscriptionStatus ===
        SubscriptionStatus.ACTIVE
    ) {
      throw new AppError(
        "Organization already has an active subscription.",
        409,
        "SUBSCRIPTION_ALREADY_ACTIVE"
      );
    }

    return organization;
  }

  /**
   * Payload used inside the webhook transaction
   * after a successful payment.
   */
  buildActivationUpdate(params: {
    subscriptionId: string;
    subscriptionStartedAt: admin.firestore.Timestamp;
    subscriptionExpiresAt: admin.firestore.Timestamp;
    gracePeriodEndsAt: admin.firestore.Timestamp;
  }) {
    return {
      status: OrganizationStatus.ACTIVE,

      subscriptionId: params.subscriptionId,

      subscriptionStatus: SubscriptionStatus.ACTIVE,

      subscriptionStartedAt:
        params.subscriptionStartedAt,

      subscriptionExpiresAt:
        params.subscriptionExpiresAt,

      gracePeriodEndsAt:
        params.gracePeriodEndsAt,

      isActive: true,

      updatedAt:
        admin.firestore.FieldValue.serverTimestamp(),
    };
  }

  /**
   * Updates the Firebase owner UID after
   * registration.
   */
  async updateOwner(
    organizationId: string,
    ownerId: string
  ): Promise<void> {
    const ref = this.db
      .collection(Collections.ORGANIZATIONS)
      .doc(organizationId);

    const doc = await ref.get();

    if (!doc.exists) {
      throw new AppError(
        "Organization not found.",
        404,
        "ORGANIZATION_NOT_FOUND"
      );
    }

    await ref.update({
      ownerId,
      updatedAt:
        admin.firestore.FieldValue.serverTimestamp(),
    });

    logger.info(
      {
        organizationId,
        ownerId,
      },
      "[organization] Owner updated"
    );
  }
}
