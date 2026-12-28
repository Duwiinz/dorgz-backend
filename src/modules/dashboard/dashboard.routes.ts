/**
 * src/modules/dashboard/dashboard.routes.ts
 *
 * Member dashboard routes.
 */

import { Router } from "express";

import { authenticate } from "../../shared/middleware/authenticate";
import { requireActiveMembership } from "../../shared/middleware/authorize";
import { asyncHandler } from "../../utils/asyncHandler";
import { dashboardController } from "./dashboard.controller";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Dashboard
 *     description: Aggregated member home dashboard data
 */

/**
 * @swagger
 * /api/v1/dashboard/{organizationId}:
 *   get:
 *     summary: Get the authenticated member's dashboard for an organization
 *     description: >
 *       Returns all sections needed to render the member Home screen in a
 *       single request. Requires a valid Bearer access token and an ACTIVE
 *       membership in the specified organization.
 *
 *       `user` and `activeOrganization` are populated with live Firestore data.
 *       `notifications`, `attendance`, `duesSummary`, `upcomingMeetings`, and
 *       `recentPayments` return stable empty/zero defaults until their
 *       respective modules are implemented.
 *     tags:
 *       - Dashboard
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
 *         description: Dashboard retrieved successfully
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
 *                   example: Dashboard retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           example: usr_123
 *                         firstName:
 *                           type: string
 *                           example: Tunde
 *                         lastName:
 *                           type: string
 *                           example: Adeyemi
 *                         profilePhotoUrl:
 *                           type: string
 *                           nullable: true
 *                           example: null
 *                     activeOrganization:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           example: org_123
 *                         name:
 *                           type: string
 *                           example: Lagos Professional Hub
 *                         organizationCode:
 *                           type: string
 *                           example: DORGZ-ABC123
 *                         isVerified:
 *                           type: boolean
 *                           example: true
 *                         membershipNumber:
 *                           type: string
 *                           nullable: true
 *                           example: "44092"
 *                         membershipStatus:
 *                           type: string
 *                           example: active
 *                         role:
 *                           type: string
 *                           example: member
 *                         isExecutive:
 *                           type: boolean
 *                           example: false
 *                     notifications:
 *                       type: object
 *                       properties:
 *                         unreadCount:
 *                           type: integer
 *                           example: 0
 *                     attendance:
 *                       type: object
 *                       properties:
 *                         percentage:
 *                           type: number
 *                           example: 0
 *                         deltaPercent:
 *                           type: number
 *                           example: 0
 *                         attendedCount:
 *                           type: integer
 *                           example: 0
 *                         totalSessions:
 *                           type: integer
 *                           example: 0
 *                     duesSummary:
 *                       type: object
 *                       properties:
 *                         paidMonths:
 *                           type: integer
 *                           example: 0
 *                         fiscalYear:
 *                           type: integer
 *                           example: 2026
 *                         pendingAmount:
 *                           type: number
 *                           example: 0
 *                         currency:
 *                           type: string
 *                           example: NGN
 *                         nextDueDate:
 *                           type: string
 *                           nullable: true
 *                           example: null
 *                         dueInDays:
 *                           type: integer
 *                           nullable: true
 *                           example: null
 *                     upcomingMeetings:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           title:
 *                             type: string
 *                           startsAt:
 *                             type: string
 *                             format: date-time
 *                           location:
 *                             type: string
 *                           rsvpRequired:
 *                             type: boolean
 *                           userRsvpStatus:
 *                             type: string
 *                             nullable: true
 *                             enum:
 *                               - going
 *                               - not_going
 *                               - maybe
 *                     recentPayments:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           title:
 *                             type: string
 *                           category:
 *                             type: string
 *                             enum:
 *                               - dues
 *                               - donation
 *                               - levy
 *                               - other
 *                           amount:
 *                             type: number
 *                           currency:
 *                             type: string
 *                           paidAt:
 *                             type: string
 *                             format: date-time
 *       401:
 *         description: Authentication required or access token is invalid
 *       403:
 *         description: No active membership for this organization
 *       404:
 *         description: User or organization not found
 */
router.get(
  "/:organizationId",
  authenticate,
  requireActiveMembership("organizationId"),
  asyncHandler(dashboardController.getDashboard)
);

export default router;
