import { Router } from "express";
import configurationsController from "../controllers/configurations.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  configurationKeyParamValidator,
  listConfigurationsQueryValidator,
  updateConfigurationValidator,
} from "../validators/admin.validator.js";

const router = Router();

router.use(authenticateJwt, authorizeRoles(USER_ROLES.ADMIN));

/**
 * @openapi
 * /api/configurations:
 *   get:
 *     tags:
 *       - Configurations
 *     summary: List system configurations
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [number, string, boolean, json]
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [key, createdAt, updatedAt]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Paginated list of configurations
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                 pagination:
 *                   $ref: "#/components/schemas/PaginationMeta"
 *             example:
 *               items:
 *                 - id: 64b000000000000000000060
 *                   key: ITBIS
 *                   value: "18"
 *                   parsedValue: 18
 *                   type: number
 *                   description: Tax percentage applied to orders
 *                   updatedAt: "2026-12-03T14:00:00.000Z"
 *               pagination:
 *                 page: 1
 *                 pageSize: 10
 *                 total: 1
 *                 totalPages: 1
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get(
  "/",
  listConfigurationsQueryValidator,
  validateRequest,
  configurationsController.list,
);

/**
 * @openapi
 * /api/configurations/{key}:
 *   get:
 *     tags:
 *       - Configurations
 *     summary: Get a configuration by key
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Configuration entry
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 key:
 *                   type: string
 *                 value:
 *                   type: string
 *                 parsedValue:
 *                   type: number
 *                 type:
 *                   type: string
 *                 description:
 *                   type: string
 *             example:
 *               id: 64b000000000000000000060
 *               key: ITBIS
 *               value: "18"
 *               parsedValue: 18
 *               type: number
 *               description: Tax percentage applied to orders
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Configuration not found
 */
router.get(
  "/:key",
  configurationKeyParamValidator,
  validateRequest,
  configurationsController.getByKey,
);

/**
 * @openapi
 * /api/configurations/{key}:
 *   put:
 *     tags:
 *       - Configurations
 *     summary: Update a configuration value by key
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - value
 *             properties:
 *               key:
 *                 type: string
 *                 example: ITBIS
 *               value:
 *                 type: string
 *                 example: "18"
 *               description:
 *                 type: string
 *                 example: Tax percentage applied to orders
 *     responses:
 *       200:
 *         description: Configuration updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 key:
 *                   type: string
 *                 value:
 *                   type: string
 *                 parsedValue:
 *                   type: number
 *                 type:
 *                   type: string
 *                 description:
 *                   type: string
 *             example:
 *               id: 64b000000000000000000060
 *               key: ITBIS
 *               value: "18"
 *               parsedValue: 18
 *               type: number
 *               description: Tax percentage applied to orders
 *       400:
 *         description: Invalid value or key mismatch
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Configuration not found
 */
router.put(
  "/:key",
  updateConfigurationValidator,
  validateRequest,
  configurationsController.updateByKey,
);

export default router;
