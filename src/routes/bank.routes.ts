import { Router } from "express";
import { getAllBanks } from "../controllers/bank.controller";

const router = Router();

/**
 * @swagger
 * /api/v1/banks:
 *   get:
 *     summary: Get Supported Banks
 *     description: Returns the list of supported Nigerian banks.
 *     tags:
 *       - Banks
 *     responses:
 *       200:
 *         description: Banks retrieved successfully.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Banks retrieved successfully.
 *               data:
 *                 - name: Access Bank
 *                   code: "044"
 *                 - name: GTBank
 *                   code: "058"
 *                 - name: Zenith Bank
 *                   code: "057"
 */
router.get("/", getAllBanks);

export default router;
