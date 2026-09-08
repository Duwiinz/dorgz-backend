import { Router } from "express";

import { membershipController } from "./membership.controller";
import { asyncHandler } from "../../utils/asyncHandler";

import { authenticate } from "../../shared/middleware/authenticate";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Memberships
 *     description: Organization membership management
 */

/**
 * @swagger
 * /api/v1/memberships/pending:
 *   get:
 *     summary: Get pending memberships for an organization
 *     tags:
 *       - Memberships
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         example: vMyMYwE2cyKbYoMVoQsV
 *     responses:
 *       200:
 *         description: Pending memberships retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       userId:
 *                         type: string
 *                       organizationId:
 *                         type: string
 *                       membershipStatus:
 *                         type: string
 *                         example: pending
 */
router.get(
  "/pending",
  asyncHandler(membershipController.pending)
);

/**
 * @swagger
 * /api/v1/memberships/organization/{organizationId}:
 *   get:
 *     summary: Get all memberships for an organization
 *     tags:
 *       - Memberships
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         example: vMyMYwE2cyKbYoMVoQsV
 *     responses:
 *       200:
 *         description: Memberships retrieved successfully
 *       401:
 *         description: Authentication required or access token is invalid
 */
router.get(
  "/organization/:organizationId",
  authenticate,
  asyncHandler(
    membershipController.organizationMembers
  )
);

/**
 * @swagger
 * /api/v1/memberships/{membershipId}/approve:
 *   patch:
 *     summary: Approve a pending membership
 *     tags:
 *       - Memberships
 *     parameters:
 *       - in: path
 *         name: membershipId
 *         required: true
 *         schema:
 *           type: string
 *         example: mbr_05b37e5b-deac-4c22-bcdf-758e54c4711f
 *     responses:
 *       200:
 *         description: Membership approved successfully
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
 *                   example: Member approved successfully
 *       404:
 *         description: Membership not found
 *       409:
 *         description: Membership is not pending approval
 */
router.patch(
    "/:membershipId/approve",
    asyncHandler(membershipController.approve)
);

/**
 * @swagger
 * /api/v1/memberships/{membershipId}/reject:
 *   patch:
 *     summary: Reject a pending membership
 *     tags:
 *       - Memberships
 *     parameters:
 *       - in: path
 *         name: membershipId
 *         required: true
 *         schema:
 *           type: string
 *         example: mbr_05b37e5b-deac-4c22-bcdf-758e54c4711f
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 example: Incomplete registration information
 *     responses:
 *       200:
 *         description: Membership rejected successfully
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
 *                   example: Member rejected successfully
 *       404:
 *         description: Membership not found
 *       409:
 *         description: Membership is not pending approval
 */
router.patch(
  "/:membershipId/reject",
  asyncHandler(membershipController.reject)
);

export default router;
