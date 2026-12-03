import { Router } from "express";
import healthController from "../controllers/health.controller.js";

const router = Router();

/**
 * @openapi
 * /api/health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Check API availability
 *     description: Returns the current status and active runtime environment of ApiCenar.
 *     security: []
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 service:
 *                   type: string
 *                   example: apicenar-api
 *                 environment:
 *                   type: string
 *                   example: development
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *             example:
 *               status: ok
 *               service: apicenar-api
 *               environment: development
 *               timestamp: "2026-12-03T14:00:00.000Z"
 */
router.get("/", healthController.check);

export default router;
