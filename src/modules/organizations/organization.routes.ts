/**
 * src/modules/organizations/organization.routes.ts
 *
 * Public organization discovery routes.
 */

import { Router } from "express";

import { asyncHandler } from "../../utils/asyncHandler";
import { organizationModuleController } from "./organization.controller";

const router = Router();

/**
 * @swagger
 * /api/v1/organizations:
 *   get:
 *     summary: List active organizations for discovery
 *     description: >
 *       Public endpoint returning active organizations with safe public fields
 *       and live active member counts. Never exposes bank details, executive
 *       contacts, owner IDs, or emails.
 *
 *       Uses the stored `memberCount` field when present, and falls back to a
 *       server-side Firestore aggregation count for older documents that lack it.
 *     tags:
 *       - Organizations
 *     parameters:
 *       - in: query
 *         name: search
 *         required: false
 *         schema:
 *           type: string
 *         description: Case-insensitive search across name, short name, category, description, city, and state.
 *         example: Lagos
 *       - in: query
 *         name: category
 *         required: false
 *         schema:
 *           type: string
 *         description: Case-insensitive exact category filter.
 *         example: Professional
 *     responses:
 *       200:
 *         description: Active organizations retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Organizations retrieved successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         example: org_123
 *                       name:
 *                         type: string
 *                         example: Lagos Professional Hub
 *                       shortName:
 *                         type: string
 *                         example: LPH
 *                       organizationCode:
 *                         type: string
 *                         example: DORGZ-ABC123
 *                       category:
 *                         type: string
 *                         example: Professional
 *                       description:
 *                         type: string
 *                         example: A network of professionals in Lagos.
 *                       logoUrl:
 *                         type: string
 *                         nullable: true
 *                         example: null
 *                       location:
 *                         type: object
 *                         properties:
 *                           city:
 *                             type: string
 *                             example: Lagos
 *                           state:
 *                             type: string
 *                             example: Lagos
 *                           country:
 *                             type: string
 *                             example: Nigeria
 *                       isVerified:
 *                         type: boolean
 *                         example: true
 *                       subscriptionStatus:
 *                         type: string
 *                         nullable: true
 *                         example: active
 *                       memberCount:
 *                         type: integer
 *                         example: 42
 */
router.get(
  "/",
  asyncHandler(organizationModuleController.listPublic)
);

export default router;
