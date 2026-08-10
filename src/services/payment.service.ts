/**
 * src/services/payment.service.ts
 *
 * Payment orchestration and persistence.
 */

import * as admin from "firebase-admin";
import { v4 as uuidv4 } from "uuid";

import { AppError } from "../shared/errors/app-error";
import { Collections } from "../models/collections";
import { OrganizationService } from "./organization.service";
import { paystackService } from "./paystack.service";
import { logger } from "../utils/logger";
import {
  BillingCycle,
  Payment,
  PaymentProvider,
  PaymentStatus,
  PaystackInitializeData,
  PaystackVerifyData,
  PLAN_PRICING,
  SubscriptionPlan,
} from "../types";

const CHECKOUT_EXPIRY_MS = 24 * 60 * 60 * 1000;
const PAYSTACK_PAYMENT_PROVIDER: PaymentProvider = "paystack";

/**
 * Input required to initialize a Paystack payment for an existing organization.
 */
export interface InitializePaymentInput {
  email: string;
  organizationId: string;
  planId: SubscriptionPlan;
  billingCycle: BillingCycle;
}
/**
 * Response returned to clients after Paystack successfully initializes payment.
 */
export interface InitializePaymentResult {
  paymentId: string;
  reference: string;
  authorization_url: string;
  access_code: string;
}

/**
 * Input required to create a local pending payment audit record.
 */
export interface CreatePendingPaymentInput {
  organizationId: string;
  organizationName: string;
  email: string;
  amount: number;
  planId: SubscriptionPlan;
  billingCycle: BillingCycle;
  reference: string;
}

/**
 * Input required to update a payment status in Firestore.
 */
export interface UpdatePaymentStatusInput {
  paymentId: string;
  status: PaymentStatus;
  paystackResponse?: PaystackVerifyData;
}

interface PaystackInitializer {
  initializeTransaction(params: {
    email: string;
    amount: number;
    reference: string;
    metadata?: Record<string, unknown>;
    callback_url?: string;
  }): Promise<PaystackInitializeData>;
}

/**
 * Coordinates payment initialization and owns payment document persistence.
 */
export class PaymentService {
  constructor(
    private readonly db: admin.firestore.Firestore,
    private readonly organizationService = new OrganizationService(db),
    private readonly paystack: PaystackInitializer = paystackService
  ) {}

  /**
   * Initializes a subscription payment for an existing eligible organization.
   */
  async initializePayment(
    input: InitializePaymentInput
  ): Promise<InitializePaymentResult> {
    const organization =
      await this.organizationService.ensureEligibleForSubscription(
        input.organizationId
      );

    const amount = PLAN_PRICING[input.planId][input.billingCycle];
    let pendingPayment = await this.findPendingPayment(input);
    const reusingPendingPayment = pendingPayment !== null;

    if (pendingPayment) {
      const {
        id: paymentId,
        reference,
        authorization_url,
        access_code,
      } = pendingPayment;

      logger.info(
        {
          paymentId,
          reference,
          organizationId: input.organizationId,
          planId: input.planId,
          billingCycle: input.billingCycle,
        },
        "[payment] Existing pending payment found"
      );

      if (authorization_url && access_code) {
        if (this.isCheckoutExpired(pendingPayment)) {
          logger.info(
            {
              paymentId,
              reference,
            },
            "[payment] Existing checkout expired - generating a fresh Paystack checkout"
          );
        } else {
          logger.info(
            {
              paymentId,
              reference,
            },
            "[payment] Reusing existing Paystack checkout"
          );

          return {
            paymentId,
            reference,
            authorization_url,
            access_code,
          };
        }
      }
    }

    const reference = pendingPayment?.reference ?? this.generateReference();

    logger.info(
      {
        reference,
        organizationId: input.organizationId,
        planId: input.planId,
        billingCycle: input.billingCycle,
        amount,
      },
      "[payment] Initialising payment"
    );

    if (!pendingPayment) {
      pendingPayment = await this.createPendingPayment({
        organizationId: input.organizationId,
        organizationName: organization.organizationName,
        email: input.email,
        amount,
        planId: input.planId,
        billingCycle: input.billingCycle,
        reference,
      });
    }

    try {
      const paystackData = await this.paystack.initializeTransaction({
        email: input.email,
        amount,
        reference,
        metadata: this.buildPaystackMetadata({
          organizationId: input.organizationId,
          organizationName: pendingPayment.organizationName,
          planId: input.planId,
          billingCycle: input.billingCycle,
          paymentId: pendingPayment.id,
        }),
      });

      await this.saveCheckoutDetails(
        pendingPayment.id,
        paystackData
      );

      if (reusingPendingPayment) {
        logger.info(
          {
            paymentId: pendingPayment.id,
            reference,
          },
          "[payment] Regenerated checkout using existing payment reference"
        );
      }

      logger.info(
        {
          paymentId: pendingPayment.id,
          organizationId: input.organizationId,
          reference,
        },
        "[payment] Payment initialised"
      );

      return {
        paymentId: pendingPayment.id,
        reference: paystackData.reference,
        authorization_url: paystackData.authorization_url,
        access_code: paystackData.access_code,
      };
    } catch (err) {
      await this.updatePaymentStatus({
        paymentId: pendingPayment.id,
        status: PaymentStatus.FAILED,
      }).catch((updateErr: unknown) => {
        logger.error(
          {
            err: updateErr,
            paymentId: pendingPayment.id,
          },
          "[payment] Failed to update payment status"
        );
      });

      throw err;
    }
  }

  /**
   * Persists a pending payment record before external Paystack initialization.
   */
  async createPendingPayment(
    input: CreatePendingPaymentInput
  ): Promise<Payment> {
    const ref = this.db.collection(Collections.PAYMENTS).doc();
    const now = admin.firestore.FieldValue.serverTimestamp();

    const payment = {
      id: ref.id,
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
      paymentProvider: PAYSTACK_PAYMENT_PROVIDER,
      createdAt: now,
      updatedAt: now,
    };

    await ref.set(payment);

    logger.info(
      {
        paymentId: ref.id,
        reference: input.reference,
        organizationId: input.organizationId,
      },
      "[payment] Pending payment record created"
    );

    return {
      id: ref.id,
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
      paymentProvider: PAYSTACK_PAYMENT_PROVIDER,
      createdAt: admin.firestore.Timestamp.now(),
      updatedAt: admin.firestore.Timestamp.now(),
    };
  }

  private async findPendingPayment(
    input: InitializePaymentInput
  ): Promise<Payment | null> {
    const snapshot = await this.db
      .collection(Collections.PAYMENTS)
      .where("organizationId", "==", input.organizationId)
      .where("status", "==", PaymentStatus.PENDING)
      .where("planId", "==", input.planId)
      .where("billingCycle", "==", input.billingCycle)
      .where("email", "==", input.email)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    const doc = snapshot.docs[0];

    return { id: doc.id, ...doc.data() } as Payment;
  }

  private async saveCheckoutDetails(
    paymentId: string,
    paystackData: PaystackInitializeData
  ): Promise<void> {
    await this.db
      .collection(Collections.PAYMENTS)
      .doc(paymentId)
      .update({
        authorization_url: paystackData.authorization_url,
        access_code: paystackData.access_code,
        updatedAt:
          admin.firestore.FieldValue.serverTimestamp(),
      });
  }

  private isCheckoutExpired(payment: Payment): boolean {
    if (
        !(payment.createdAt instanceof admin.firestore.Timestamp)
    ) {
        return true;
    }

    return (
        Date.now() - payment.createdAt.toMillis() >
        CHECKOUT_EXPIRY_MS
    );
}

  /**
   * Finds a payment by its Paystack reference.
   */
  async findPaymentByReference(
    reference: string
  ): Promise<Payment | null> {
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

    return { id: doc.id, ...doc.data() } as Payment;
  }

  /**
   * Checks whether a reference already belongs to a successful payment.
   */
  async isDuplicatePayment(reference: string): Promise<boolean> {
    const payment = await this.findPaymentByReference(reference);
    return payment?.status === PaymentStatus.SUCCESS;
  }

  /**
   * Updates a payment status and optionally stores the Paystack verification.
   */
  async updatePaymentStatus(
    input: UpdatePaymentStatusInput
  ): Promise<void> {
    const ref = this.db
      .collection(Collections.PAYMENTS)
      .doc(input.paymentId);

    try {
      await ref.update({
        status: input.status,
        paystackResponse: input.paystackResponse ?? null,
        updatedAt:
          admin.firestore.FieldValue.serverTimestamp(),
      });
    } catch (error) {
      throw new AppError(
        `Payment ${input.paymentId} not found`,
        404,
        "PAYMENT_NOT_FOUND"
      );
    }

    logger.info(
      {
        paymentId: input.paymentId,
        status: input.status,
      },
      "[payment] Payment status updated"
    );
  }

  private generateReference(): string {
    return `DORGZ-PAY-${uuidv4()}`;
  }

  private buildPaystackMetadata(input: {
    organizationId: string;
    organizationName: string;
    planId: SubscriptionPlan;
    billingCycle: BillingCycle;
    paymentId: string;
  }): Record<string, unknown> {
    return {
      organizationId: input.organizationId,
      organizationName: input.organizationName,
      planId: input.planId,
      billingCycle: input.billingCycle,
      paymentId: input.paymentId,
      custom_fields: [
        {
          display_name: "Organization",
          variable_name: "organization_name",
          value: input.organizationName,
        },
        {
          display_name: "Plan",
          variable_name: "plan",
          value: input.planId,
        },
        {
          display_name: "Billing Cycle",
          variable_name: "billing_cycle",
          value: input.billingCycle,
        },
      ],
    };
  }
}
