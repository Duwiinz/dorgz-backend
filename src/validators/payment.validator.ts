import { z } from "zod";
import { SubscriptionPlan, BillingCycle } from "../types";

export const initializePaymentSchema = z.object({
  email: z.string().email("A valid email address is required"),

  organizationId: z
    .string()
    .min(1, "organizationId is required"),

  organizationName: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters")
    .max(100, "Organization name must be at most 100 characters"),

  planId: z.nativeEnum(SubscriptionPlan, {
    errorMap: () => ({
      message: `planId must be one of: ${Object.values(
        SubscriptionPlan
      ).join(", ")}`,
    }),
  }),

  billingCycle: z.nativeEnum(BillingCycle, {
    errorMap: () => ({
      message: `billingCycle must be one of: ${Object.values(
        BillingCycle
      ).join(", ")}`,
    }),
  }),
});

export type InitializePaymentBody = z.infer<
  typeof initializePaymentSchema
>;
