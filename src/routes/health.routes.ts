import { Router } from "express";
import { getHealth } from "../controllers/health.controller";

const router = Router();

/**
 * @swagger
 /**
 * @swagger
 * /health:
 *   get:
 *     summary: Check API Health
 *     description: Returns the current health status of the D'Orgz backend.
 *     tags:
 *       - Health
 *     responses:
 *       200:
 *         description: API is healthy.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               status: healthy
 *               service: dorgz-backend
 *               version: 1.0.0
 *               environment: production
 *               uptime: 120
 *               timestamp: "2026-07-22T12:00:00.000Z"
 */
router.get("/", getHealth);

export default router;
