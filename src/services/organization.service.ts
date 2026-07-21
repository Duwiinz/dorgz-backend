/**
 * src/services/organization.service.ts
 *
 * Responsible for:
 *   - createPendingOrganization()  — creates an org in PENDING state during payment init
 *   - buildActivationUpdate()      — builds the update payload used inside the webhook transaction
 *
 * Like SubscriptionService, the activation write is performed inside the
 * Firestore transaction in the webhook handler so all writes are atomic.
 */

import * as admin from "firebase-admin";
import { logger } from "../utils/logger";
import { AppError } from "../middleware/error.middleware";
import { Collections } from "../models/collections";
import { Organization, OrganizationStatus } from "../types";

// ─── Input Types ──────────────────────────────────────────────────────────────

export interface CreatePendingOrganizationInput {
  organizationId: string;
  organizationName: string;
  ownerEmail: string;
  ownerId?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export class OrganizationService {
  constructor(
    private readonly db: admin.firestore.Firestore
  ) { }

  /**
   * Creates an organization document in PENDING state.
   *
   * Called during POST /payments/initialize so there is a record of the org
   * before the payment completes. Uses `set(..., { merge: true })` so
   * calling this multiple times with the same ID is safe (idempotent).
   */
  async createPendingOrganization(
    input: CreatePendingOrganizationInput
  ): Promise<void> {
    const ref = this.db
      .collection(Collections.ORGANIZATIONS)
      .doc(input.organizationId);

    const now = admin.firestore.FieldValue.serverTimestamp()

    // merge: true — safe to call again if Flutter retries the init request.
    await ref.set(
      {
        id: input.organizationId,
        name: input.organizationName,
        ownerEmail: input.ownerEmail,
        ownerId: input.ownerId ?? null,
        status: OrganizationStatus.PENDING,
        subscriptionId: null,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    );

    logger.info(
      { organizationId: input.organizationId, name: input.organizationName },
      "[organization] Pending organization created/confirmed"
    );
  }

  /**
   * Retrieves an organization by ID. Throws AppError if not found.
   */
  async findById(organizationId: string): Promise<Organization> {
    const doc = await this.db
      .collection(Collections.ORGANIZATIONS)
      .doc(organizationId)
      .get();

    if (!doc.exists) {
      throw new AppError(
        `Organization ${organizationId} not found`,
        404,
        "ORGANIZATION_NOT_FOUND"
      );
    }

    return { id: doc.id, ...doc.data() } as Organization;
  }

  /**
   * Builds the update payload used inside the webhook Firestore transaction.
   * The actual write is done by the controller so all writes are in one transaction.
   */
  buildActivationUpdate(subscriptionId: string) {
    return {
      status: OrganizationStatus.ACTIVE,
      subscriptionId,
      updatedAt: admin.firestore.Timestamp.now(),
    };
  }

  /**
   * Updates the owner of an organization (call after user registration).
   */
  async updateOwner(organizationId: string, ownerId: string): Promise<void> {
    const ref = this.db
      .collection(Collections.ORGANIZATIONS)
      .doc(organizationId);

    const doc = await ref.get();
    if (!doc.exists) {
      throw new AppError(
        `Organization ${organizationId} not found`,
        404,
        "ORGANIZATION_NOT_FOUND"
      );
    }

    await ref.update({
      ownerId,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    logger.info(
      { organizationId, ownerId },
      "[organization] Owner updated"
    );
  }
}
