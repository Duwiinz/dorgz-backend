/**
 * src/controllers/webhook.controller.ts
 *
 * Handles POST /webhooks/paystack.
 */

import { Request, Response } from "express";

import { db } from "../config/firebase";
import { WebhookService } from "../services/webhook.service";

const webhookService = new WebhookService(db);

export const webhookController = {
  /**
   * POST /webhooks/paystack
   */
  async handlePaystack(req: Request, res: Response): Promise<void> {
    const result = await webhookService.handlePaystack(req);

    res.status(200).json(result);
  },
};
