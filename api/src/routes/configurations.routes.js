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
 *     responses:
 *       200:
 *         description: Configuration updated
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
