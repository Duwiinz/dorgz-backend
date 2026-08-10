/**
 * src/types/webhook.types.ts
 *
 * Shared webhook types.
 */

export interface PaystackWebhookEvent {
  event: string;
  data: {
    reference: string;
  };
}

export type PaystackWebhookResult =
  | { received: true }
  | { received: true; duplicate: true }
  | { received: true; processed: true }
  | { received: true; error: "processing_failed" };
