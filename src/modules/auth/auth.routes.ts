/**
 * src/modules/auth/auth.routes.ts
 *
 * Authentication routes.
 */

import { Router } from "express";
import { AuthController } from "./auth.controller";

const router = Router();

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new user and create a pending membership request.
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *               - phoneNumber
 *               - password
 *               - organizationCode
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Evans
 *               lastName:
 *                 type: string
 *                 example: Oseh
 *               email:
 *                 type: string
 *                 format: email
 *                 example: evans@gmail.com
 *               phoneNumber:
 *                 type: string
 *                 example: +2348012345678
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password@123
 *               organizationCode:
 *                 type: string
 *                 example: DORGZ-XYL6RR
 *     responses:
 *       201:
 *         description: Registration submitted successfully.
 */
router.post(
  "/register",
  AuthController.register
);

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Authenticate a user and return access and refresh tokens.
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: evans@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password@123
 *     responses:
 *       200:
 *         description: Login successful.
 *       401:
 *         description: Invalid credentials.
 */
router.post(
  "/login",
  AuthController.login
);

export default router;
