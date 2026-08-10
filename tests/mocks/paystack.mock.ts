import type {
  PaystackInitializeData,
  PaystackVerifyData,
} from "../../src/types";

export const mockPaystackInitializeTransaction = jest.fn(
  async (params: { reference: string }): Promise<PaystackInitializeData> => ({
    authorization_url: `https://checkout.paystack.com/${params.reference}`,
    access_code: `ACCESS_${params.reference}`,
    reference: params.reference,
  })
);

export const mockPaystackVerifyTransaction = jest.fn(
  async (reference: string): Promise<PaystackVerifyData> => ({
    id: 1,
    reference,
    amount: 500000,
    currency: "NGN",
    status: "success",
    customer: {
      email: "owner@example.com",
      customer_code: "CUS_test",
    },
    paid_at: new Date().toISOString(),
    metadata: {},
  })
);

export const mockValidateWebhookSignature = jest.fn(() => true);

export function resetPaystackMocks(): void {
  mockPaystackInitializeTransaction.mockClear();
  mockPaystackVerifyTransaction.mockClear();
  mockValidateWebhookSignature.mockClear();
}

jest.mock("../../src/services/paystack.service", () => ({
  paystackService: {
    initializeTransaction: mockPaystackInitializeTransaction,
    verifyTransaction: mockPaystackVerifyTransaction,
    validateWebhookSignature: mockValidateWebhookSignature,
  },
}));
