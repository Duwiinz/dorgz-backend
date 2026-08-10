import { admin } from "../setup/firebase";
import {
  BillingCycle,
  Organization,
  OrganizationStatus,
  Payment,
  PaymentStatus,
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
  User,
} from "../../src/types";

const now = (): FirebaseFirestore.Timestamp =>
  admin.firestore.Timestamp.now();

export function createOrganization(
  overrides: Partial<Organization> = {}
): Organization {
  const timestamp = now();

  return {
    id: "org_test",
    organizationCode: "ORG-TEST",
    organizationName: "D'Orgz Test Organization",
    organizationShortName: "DTO",
    organizationSlug: "dorgz-test-organization",
    organizationEmail: "info@example.com",
    category: "Association",
    description: "A test organization.",
    logo: {
      url: null,
      uploadedAt: null,
    },
    location: {
      country: "Nigeria",
      state: "Lagos",
      lga: "Ikeja",
      city: "Lagos",
      landmark: "Test Landmark",
      address: "1 Test Street",
    },
    bank: {
      bankName: "Access Bank",
      bankCode: "044",
      accountNumber: "0123456789",
      accountName: "D'Orgz Test Organization",
    },
    executive: {
      name: "Test Owner",
      email: "owner@example.com",
      phoneNumber: "+2348012345678",
    },
    ownerId: "user_owner",
    ownerEmail: "owner@example.com",
    subscriptionId: null,
    subscriptionStatus: SubscriptionStatus.PENDING,
    subscriptionStartedAt: null,
    subscriptionExpiresAt: null,
    gracePeriodEndsAt: null,
    status: OrganizationStatus.PENDING,
    isVerified: false,
    isActive: false,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

export function createPendingPayment(
  overrides: Partial<Payment> = {}
): Payment {
  const timestamp = now();

  return {
    id: "pay_test",
    organizationId: "org_test",
    organizationName: "D'Orgz Test Organization",
    reference: "DORGZ-PAY-test",
    paymentProvider: "paystack",
    amount: 500000,
    currency: "NGN",
    email: "owner@example.com",
    planId: SubscriptionPlan.BASIC,
    billingCycle: BillingCycle.MONTHLY,
    status: PaymentStatus.PENDING,
    paystackResponse: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

export function createSubscription(
  overrides: Partial<Subscription> = {}
): Subscription {
  const timestamp = now();

  return {
    id: "sub_test",
    organizationId: "org_test",
    plan: SubscriptionPlan.BASIC,
    billingCycle: BillingCycle.MONTHLY,
    status: SubscriptionStatus.ACTIVE,
    startDate: timestamp,
    expiryDate: admin.firestore.Timestamp.fromMillis(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ),
    paymentReference: "DORGZ-PAY-test",
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

export function createUser(overrides: Partial<User> = {}): User {
  const timestamp = now();

  return {
    id: "user_owner",
    email: "owner@example.com",
    displayName: "Test Owner",
    organizationId: "org_test",
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}
