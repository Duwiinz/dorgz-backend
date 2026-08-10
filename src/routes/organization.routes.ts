import { Router } from "express";
import { createOrganization } from "../controllers/organization.controller";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Organizations
 *     description: Organization registration and management
 */

/**
 * @swagger
 * /api/v1/organizations/register:
 *   post:
 *     summary: Register a new organization
 *     description: >
 *       Registers a new organization, creates the executive owner in Firebase Authentication,
 *       and stores the organization record in Firestore with a pending subscription status.
 *     tags:
 *       - Organizations
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organizationName
 *               - organizationShortName
 *               - organizationEmail
 *               - category
 *               - description
 *               - country
 *               - state
 *               - lga
 *               - city
 *               - landmark
 *               - address
 *               - bankName
 *               - bankCode
 *               - accountNumber
 *               - accountName
 *               - executiveName
 *               - executiveEmail
 *               - phoneNumber
 *               - password
 *               - confirmPassword
 *             properties:
 *               organizationName:
 *                 type: string
 *                 example: Grace Community Church
 *               organizationShortName:
 *                 type: string
 *                 example: GCC
 *               organizationEmail:
 *                 type: string
 *                 format: email
 *                 example: info@gcc.org
 *               category:
 *                 type: string
 *                 example: Church
 *               description:
 *                 type: string
 *                 example: Grace Community Church is a vibrant Christian church.
 *               country:
 *                 type: string
 *                 example: Nigeria
 *               state:
 *                 type: string
 *                 example: Lagos
 *               lga:
 *                 type: string
 *                 example: Ikeja
 *               city:
 *                 type: string
 *                 example: Lagos
 *               landmark:
 *                 type: string
 *                 example: Allen Avenue
 *               address:
 *                 type: string
 *                 example: 12 Allen Avenue, Ikeja
 *               bankName:
 *                 type: string
 *                 example: Access Bank
 *               bankCode:
 *                 type: string
 *                 example: "044"
 *               accountNumber:
 *                 type: string
 *                 example: "0123456789"
 *               accountName:
 *                 type: string
 *                 example: Grace Community Church
 *               executiveName:
 *                 type: string
 *                 example: John Doe
 *               executiveEmail:
 *                 type: string
 *                 format: email
 *                 example: john.doe@example.com
 *               phoneNumber:
 *                 type: string
 *                 example: "+2348012345678"
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123!
 *               confirmPassword:
 *                 type: string
 *                 format: password
 *                 example: Password123!
 *
 *     responses:
 *       201:
 *         description: Organization created successfully.
 *
 *       400:
 *         description: Validation failed.
 *
 *       409:
 *         description: Organization or executive email already exists.
 *
 *       500:
 *         description: Internal server error.
 */
router.post("/register", createOrganization);

export default router;