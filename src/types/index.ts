/**
 * src/types/index.ts
 *
 * Shared TypeScript interfaces and enums — the domain vocabulary of D'Orgz.
 *
 * Rules:
 *   - No imports from Express here (service-layer independence).
 *   - Every Firestore document maps 1:1 to an interface below.
 *   - Enums drive Zod schemas and Firestore field values — single source of truth.
 */

import type { Request } from "express";
import type * as FirebaseFirestore from "@google-cloud/firestore";

// ─────────────────────────────────────────────────────────────────────────────
// Enums
// ─────────────────────────────────────────────────────────────────────────────

export enum OrganizationStatus {
  PENDING = "pending",
  ACTIVE = "active",
  SUSPENDED = "suspended",
  INACTIVE = "inactive",
}

export enum SubscriptionStatus {
  PENDING = "pending",
  ACTIVE = "active",
  EXPIRED = "expired",
  CANCELLED = "cancelled",
}

export enum PaymentStatus {
  PENDING = "pending",
  SUCCESS = "success",
  FAILED = "failed",
  ABANDONED = "abandoned",
}

export enum SubscriptionPlan {
  BASIC = "basic",
  PRO = "pro",
}

export enum BillingCycle {
  MONTHLY = "monthly",
  YEARLY = "yearly",
}

// ─────────────────────────────────────────────────────────────────────────────
// Pricing (Amounts in Kobo)
// ─────────────────────────────────────────────────────────────────────────────

export const PLAN_PRICING: Record<
  SubscriptionPlan,
  Record<BillingCycle, number>
> = {
  [SubscriptionPlan.BASIC]: {
    [BillingCycle.MONTHLY]: 500000, // ₦5,000
    [BillingCycle.YEARLY]: 5000000, // ₦50,000
  },

  [SubscriptionPlan.PRO]: {
    [BillingCycle.MONTHLY]: 800000, // ₦8,000
    [BillingCycle.YEARLY]: 9000000, // ₦90,000
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Subscription Duration
// ─────────────────────────────────────────────────────────────────────────────

export const PLAN_DURATION_DAYS: Record<BillingCycle, number> = {
  [BillingCycle.MONTHLY]: 30,
  [BillingCycle.YEARLY]: 365,
};

// ─────────────────────────────────────────────────────────────────────────────
// Firestore Document Interfaces
// ─────────────────────────────────────────────────────────────────────────────

export interface Organization {
  id: string;
  name: string;
  ownerId: string | null;
  ownerEmail: string;
  status: OrganizationStatus;
  subscriptionId: string | null;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

export interface Subscription {
  id: string;
  organizationId: string;
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  status: SubscriptionStatus;
  startDate: FirebaseFirestore.Timestamp;
  expiryDate: FirebaseFirestore.Timestamp;
  paymentReference: string;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

export interface Payment {
  id: string;
  organizationId: string;
  organizationName: string;
  reference: string;
  amount: number; // Kobo
  currency: string;
  email: string;
  planId: SubscriptionPlan;
  billingCycle: BillingCycle;
  status: PaymentStatus;
  paystackResponse: Record<string, unknown> | null;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
  organizationId: string | null;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}

// ─────────────────────────────────────────────────────────────────────────────
// Request Payloads
// ─────────────────────────────────────────────────────────────────────────────

export interface InitializePaymentPayload {
  email: string;
  organizationId: string;
  organizationName: string;
  planId: SubscriptionPlan;
  billingCycle: BillingCycle;
}

// ─────────────────────────────────────────────────────────────────────────────
// Paystack Types
// ─────────────────────────────────────────────────────────────────────────────

export interface PaystackInitializeData {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackInitializeResponse {
  status: boolean;
  message: string;
  data: PaystackInitializeData;
}

export interface PaystackVerifyData {
  id: number;
  reference: string;
  amount: number;
  currency: string;
  status: "success" | "failed" | "abandoned";
  customer: {
    email: string;
    customer_code: string;
  };
  paid_at: string;
  metadata: Record<string, unknown>;
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: PaystackVerifyData;
}

export interface PaystackWebhookPayload {
  event: string;
  data: {
    reference: string;
    amount: number;
    currency: string;
    status: string;
    customer: {
      email: string;
    };
    metadata?: Record<string, unknown>;
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// API Responses
// ─────────────────────────────────────────────────────────────────────────────

export interface ApiSuccess<T = unknown> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  code: string;
  details?: unknown;
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError;

// ─────────────────────────────────────────────────────────────────────────────
// Express Extensions
// ─────────────────────────────────────────────────────────────────────────────

export interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}
