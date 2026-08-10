/**
 * src/services/paystack.service.ts
 *
 * The ONLY layer in the codebase that communicates with the Paystack REST API.
 *
 * Responsibilities:
 * - initializeTransaction()       — create a Paystack checkout session
 * - verifyTransaction()           — verify a completed transaction
 * - validateWebhookSignature()    — verify HMAC-SHA512 signature on webhook events
 *
 * Design principles:
 * - No Express imports — this service is purely a TypeScript module.
 * - All Axios errors are caught, enriched, and re-thrown as AppError.
 * - HMAC verification uses timing-safe comparison (crypto.timingSafeEqual)
 *   to prevent timing attacks.
 * - The service class is instantiated once and exported as a singleton.
 */

import axiosRetry from "axios-retry";
import axios, {
  AxiosInstance,
  AxiosError,
} from "axios";
import crypto from "crypto";

import { config } from "../config/env";
import { logger } from "../utils/logger";
import { AppError } from "../shared/errors/app-error";

import {
  PaystackInitializeData,
  PaystackInitializeResponse,
  PaystackVerifyData,
  PaystackVerifyResponse,
} from "../types";

// ─── Types ────────────────────────────────────────────────────────────────────

interface InitializeTransactionParams {
  email: string;
  amount: number; // in kobo
  reference: string;
  metadata?: Record<string, unknown>;
  callback_url?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

class PaystackService {
  private readonly client: AxiosInstance;

  private readonly baseUrl = "https://api.paystack.co";

  constructor(secretKey: string) {
    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
      },
      timeout: 10000, // 10 second timeout
    });

    axiosRetry(this.client, {
      retries: 2,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => {
        return (
          axiosRetry.isNetworkError(error) ||
          error.code === "ECONNABORTED" ||
          (error.response?.status !== undefined &&
            error.response.status >= 500)
        );
      },
    });

    // Log outgoing requests in development.
    this.client.interceptors.request.use((config) => {
      config.headers = config.headers ?? {};

      config.headers["x-start-time"] =
        Date.now().toString();

      logger.debug(
        {
          method: config.method?.toUpperCase(),
          url: config.url,
        },
        "[paystack] Outgoing request"
      );

      return config;
    });

    this.client.interceptors.response.use(
      (response) => {
        const started = Number(
          response.config.headers["x-start-time"]
        );

        const duration = Date.now() - started;

        logger.info(
          {
            method:
              response.config.method?.toUpperCase(),
            url: response.config.url,
            status: response.status,
            durationMs: duration,
          },
          "[paystack] Request completed"
        );

        return response;
      },
      (error) => Promise.reject(error)
    );
  }

  // ─── Initialize Transaction ────────────────────────────────────────────────

  /**
   * Creates a Paystack checkout session for the given transaction details.
   * Returns the authorization URL, access code, and the reference.
   */
  async initializeTransaction(
    params: InitializeTransactionParams
  ): Promise<PaystackInitializeData> {
    try {
      logger.info(
        {
          reference: params.reference,
          amount: params.amount,
          email: params.email,
        },
        "[paystack] Initialising transaction"
      );

      const response =
        await this.client.post<PaystackInitializeResponse>(
          "/transaction/initialize",
          {
            email: params.email,
            amount: params.amount,
            reference: params.reference,
            metadata: params.metadata ?? {},
            callback_url: params.callback_url,
          }
        );

      if (!response.data.status) {
        throw new AppError(
          `Paystack initialization failed: ${response.data.message}`,
          502,
          "PAYSTACK_INIT_FAILED"
        );
      }

      logger.info(
        {
          reference: params.reference,
        },
        "[paystack] Transaction initialised successfully"
      );

      return response.data.data;
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }

      throw this.handleAxiosError(
        err as AxiosError,
        "initializeTransaction"
      );
    }
  }

  // ─── Verify Transaction ────────────────────────────────────────────────────

  /**
   * Verifies the status of a transaction using its reference.
   *
   * Always call this to confirm a webhook event —
   * never trust the webhook body alone.
   */
  async verifyTransaction(
    reference: string
  ): Promise<PaystackVerifyData> {
    try {
      logger.info(
        { reference },
        "[paystack] Verifying transaction"
      );

      const response =
        await this.client.get<PaystackVerifyResponse>(
          `/transaction/verify/${encodeURIComponent(
            reference
          )}`
        );

      if (!response.data.status) {
        throw new AppError(
          `Paystack verification failed: ${response.data.message}`,
          502,
          "PAYSTACK_VERIFY_FAILED"
        );
      }

      const {
        status,
        reference: ref,
      } = response.data.data;

      logger.info(
        {
          reference: ref,
          status,
        },
        "[paystack] Transaction verification complete"
      );

      return response.data.data;
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }

      throw this.handleAxiosError(
        err as AxiosError,
        "verifyTransaction"
      );
    }
  }

  // ─── Validate Webhook Signature ────────────────────────────────────────────

  /**
   * Verifies the HMAC-SHA512 signature on an incoming Paystack webhook request.
   *
   * Uses crypto.timingSafeEqual to prevent timing-based attacks.
   *
   * @param rawBody
   * The raw request body Buffer
   * (must be captured before JSON parsing).
   *
   * @param signature
   * The value of the x-paystack-signature header.
   *
   * @returns
   * true if valid, false if invalid.
   */
  validateWebhookSignature(
    rawBody: Buffer,
    signature: string
  ): boolean {
    const hash = crypto
      .createHmac(
        "sha512",
        config.paystack.webhookSecret
      )
      .update(rawBody)
      .digest("hex");

    const hashBuffer = Buffer.from(
      hash,
      "hex"
    );

    const signatureBuffer = Buffer.from(
      signature,
      "hex"
    );

    // Length must match before calling timingSafeEqual.
    if (
      hashBuffer.length !==
      signatureBuffer.length
    ) {
      logger.warn(
        "[paystack] Webhook signature length mismatch"
      );

      return false;
    }

    return crypto.timingSafeEqual(
      hashBuffer,
      signatureBuffer
    );
  }

  // ─── Error Handling ────────────────────────────────────────────────────────

  private handleAxiosError(
    err: AxiosError,
    context: string
  ): AppError {
    const status =
      err.response?.status ?? 500;

    const responseData = err.response?.data as
      | {
          message?: string;
          status?: boolean;
        }
      | undefined;

    const message =
      responseData?.message ??
      err.message ??
      "Unknown Paystack API error";

    // IMPORTANT:
    // We deliberately do NOT log the Authorization header
    // or the Paystack secret key.
    logger.error(
      {
        context,
        status,
        message,
        paystackStatus:
          responseData?.status,
        code: err.code,
      },
      "[paystack] API error"
    );

    if (status === 401) {
      return new AppError(
        "Invalid Paystack secret key. Check your configuration.",
        502,
        "PAYSTACK_AUTH_ERROR"
      );
    }

    if (status === 404) {
      return new AppError(
        "Paystack resource not found.",
        404,
        "PAYSTACK_NOT_FOUND"
      );
    }

    return new AppError(
      `Paystack API error (${context}): ${message}`,
      502,
      "PAYSTACK_API_ERROR"
    );
  }
}

// ─── Singleton Export ─────────────────────────────────────────────────────────

export const paystackService =
  new PaystackService(
    config.paystack.secretKey
  );
  