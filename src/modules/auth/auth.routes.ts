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
 *               gender:
 *                 type: string
 *                 example: Male
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *                 example: 1995-08-20
 *               address:
 *                 type: string
 *                 example: 12 Example Street, Lagos
 *               occupation:
 *                 type: string
 *                 example: Software Engineer
 *               organizationCode:
 *                 type: string
 *                 example: DORGZ-XYL6RR
 *     responses:
 *       201:
 *         description: Registration submitted successfully. Verification email sent.
 *       409:
 *         description: Email already registered.
 *       404:
 *         description: Organization not found.
 */
router.post(
  "/register",
  AuthController.register
);

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Authenticate a member for a specific organization and return tokens.
 *     description: >
 *       Login is gated in this order:
 *
 *       1. **Wrong credentials** → 401 USER_NOT_FOUND
 *
 *       2. **Account suspended/deactivated** → 403 ACCOUNT_SUSPENDED
 *
 *       3. **Email not verified** → 403 EMAIL_NOT_VERIFIED
 *
 *       4. **No active membership for the requested organization** → 403 NO_ACTIVE_MEMBERSHIP
 *
 *       On success, returns JWT tokens and the active `organizationId`.
 *       Access tokens remain user-scoped (15m expiry); use `POST /api/v1/auth/refresh`
 *       to renew them with the `refreshToken`.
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
 *               - organizationId
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: evans@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password@123
 *               organizationId:
 *                 type: string
 *                 example: vMyMYwE2cyKbYoMVoQsV
 *     responses:
 *       200:
 *         description: Login successful.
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
 *                   example: Login successful
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                     refreshToken:
 *                       type: string
 *                     tokenType:
 *                       type: string
 *                       example: Bearer
 *                     expiresIn:
 *                       type: integer
 *                       example: 900
 *                     organizationId:
 *                       type: string
 *                       example: vMyMYwE2cyKbYoMVoQsV
 *       401:
 *         description: Invalid email or password.
 *       403:
 *         description: >
 *           One of: ACCOUNT_SUSPENDED, EMAIL_NOT_VERIFIED, NO_ACTIVE_MEMBERSHIP.
 *           Check the `code` field in the response body to distinguish.
 */
router.post(
  "/login",
  AuthController.login
);

/**
 * @swagger
 * /api/v1/auth/verify-email:
 *   get:
 *     summary: Verify a member's email address via link in the verification email.
 *     description: >
 *       Called when the member clicks the link in the verification email.
 *       The raw token is passed as a query parameter.
 *       Email verification does NOT activate the membership; membership approval
 *       is a separate step performed by an organization admin.
 *     tags:
 *       - Authentication
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Raw verification token from the email link.
 *         example: "a1b2c3d4e5f6..."
 *     responses:
 *       200:
 *         description: Email verified successfully.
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
 *                   example: "Email verified successfully. Your membership is awaiting approval."
 *                 data:
 *                   type: object
 *                   properties:
 *                     userId:
 *                       type: string
 *                     email:
 *                       type: string
 *       400:
 *         description: Invalid, expired, or already-used token.
 */
router.get(
  "/verify-email",
  AuthController.verifyEmail
);

/**
 * @swagger
 * /api/v1/auth/resend-verification:
 *   post:
 *     summary: Resend a verification email to an unverified member.
 *     description: >
 *       Generates a new 30-minute verification token and sends it via email.
 *       Returns the same success message whether or not the email is registered,
 *       to avoid exposing user data. Returns 409 if the email is already verified.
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
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: evans@gmail.com
 *     responses:
 *       200:
 *         description: Resend request processed (ambiguous by design).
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
 *                   example: "If that email is registered and unverified, a new verification link has been sent."
 *       409:
 *         description: Email address is already verified.
 *       400:
 *         description: Validation error (invalid email format).
 */
router.post(
  "/resend-verification",
  AuthController.resendVerification
);

/**
 * @swagger
 * /api/v1/auth/refresh:
 *   post:
 *     summary: Refresh an expired access token using a refresh token.
 *     description: >
 *       Verifies the provided refresh token, revokes it, and issues a new
 *       access token (15m) plus a rotated refresh token (30d).
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Token refreshed successfully.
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
 *                   example: Token refreshed successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                     refreshToken:
 *                       type: string
 *                     tokenType:
 *                       type: string
 *                       example: Bearer
 *                     expiresIn:
 *                       type: integer
 *                       example: 900
 *       400:
 *         description: Validation error (missing refreshToken).
 *       401:
 *         description: Invalid, revoked, or expired refresh token.
 *       403:
 *         description: Account suspended or deactivated.
 */
router.post(
  "/refresh",
  AuthController.refresh
);

/**
 * @swagger
 * /api/v1/auth/logout:
 *   post:
 *     summary: Log out and revoke the given refresh token.
 *     description: >
 *       Revokes the refresh token and marks its device session as no longer
 *       current. Idempotent — returns 200 even if the token is already revoked
 *       or not found.
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Logged out successfully.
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
 *                   example: Logged out successfully
 *       400:
 *         description: Validation error (missing refreshToken).
 */
router.post(
  "/logout",
  AuthController.logout
);

/**
 * @swagger
 * /api/v1/auth/forgot-password:
 *   post:
 *     summary: Request a 6-digit password reset OTP via email.
 *     description: >
 *       Public endpoint. Generates a cryptographically random 6-digit OTP
 *       (HMAC-SHA256 hashed, 10-minute expiry), invalidates any prior unused
 *       OTP for the email, and enforces a silent 60-second resend cooldown.
 *
 *       Always returns 200 with a generic message even if the email does not
 *       exist to prevent email enumeration.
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
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: evans@gmail.com
 *     responses:
 *       200:
 *         description: Reset code request processed (generic response).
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
 *                   example: "If an account exists with this email, a reset code has been sent."
 *                 data:
 *                   type: object
 *                   properties:
 *                     expiresInSeconds:
 *                       type: integer
 *                       example: 600
 *                     resendCooldownSeconds:
 *                       type: integer
 *                       example: 60
 *       400:
 *         description: Validation error (invalid email format).
 */
router.post(
  "/forgot-password",
  AuthController.forgotPassword
);

/**
 * @swagger
 * /api/v1/auth/verify-reset-otp:
 *   post:
 *     summary: Verify a 6-digit password reset OTP and issue a one-time reset token.
 *     description: >
 *       Public endpoint. Validates the latest unused OTP for the email using
 *       constant-time comparison inside a Firestore transaction. Locks and
 *       invalidates the OTP after 5 failed attempts. On success, issues a
 *       short-lived one-time `resetToken` (valid for 10 minutes).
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
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: evans@gmail.com
 *               otp:
 *                 type: string
 *                 pattern: "^[0-9]{6}$"
 *                 example: "482910"
 *     responses:
 *       200:
 *         description: OTP verified successfully.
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
 *                   example: OTP verified successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     resetToken:
 *                       type: string
 *                     expiresInSeconds:
 *                       type: integer
 *                       example: 600
 *       400:
 *         description: Invalid, expired, or locked OTP, or validation error.
 */
router.post(
  "/verify-reset-otp",
  AuthController.verifyResetOtp
);

/**
 * @swagger
 * /api/v1/auth/reset-password:
 *   post:
 *     summary: Reset password using a verified one-time reset token.
 *     description: >
 *       Public endpoint. Validates that `resetToken` is unused and unexpired,
 *       enforces the same password policy as `/api/v1/auth/register` (min 8
 *       characters, uppercase, lowercase, number, and special character),
 *       updates the user's password hash atomically, consumes the reset token,
 *       and revokes all active refresh tokens and device sessions for that user.
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - resetToken
 *               - newPassword
 *             properties:
 *               resetToken:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 example: NewPassword@123
 *     responses:
 *       200:
 *         description: Password reset successfully.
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
 *                   example: Password reset successfully. Please sign in with your new password.
 *       400:
 *         description: Invalid/expired/used reset token or weak password.
 *       403:
 *         description: Account suspended or deactivated.
 *       404:
 *         description: User not found.
 */
router.post(
  "/reset-password",
  AuthController.resetPassword
);

export default router;
