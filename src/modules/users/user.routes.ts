/**
 * src/modules/users/user.routes.ts
 *
 * User routes.
 */

import { Router } from "express";

import { authenticate } from "../../shared/middleware/authenticate";
import { asyncHandler } from "../../utils/asyncHandler";
import { userController } from "./user.controller";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Users
 *     description: Authenticated user profile management
 */

/**
 * @swagger
 * /api/v1/users/me:
 *   get:
 *     summary: Get the authenticated user's profile
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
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
 *                   example: User profile retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       example: usr_123
 *                     firstName:
 *                       type: string
 *                       example: Tunde
 *                     lastName:
 *                       type: string
 *                       example: Adeyemi
 *                     email:
 *                       type: string
 *                       format: email
 *                       example: tunde@example.com
 *                     phoneNumber:
 *                       type: string
 *                       example: +2348012345678
 *                     profilePhotoUrl:
 *                       type: string
 *                       nullable: true
 *                       example: null
 *                     status:
 *                       type: string
 *                       example: active
 *                     emailVerified:
 *                       type: boolean
 *                       example: true
 *       401:
 *         description: Authentication required or access token is invalid
 *       404:
 *         description: User not found
 */
router.get(
  "/me",
  authenticate,
  asyncHandler(userController.me)
);

export default router;
