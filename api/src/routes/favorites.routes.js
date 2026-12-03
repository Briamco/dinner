import { Router } from "express";
import favoritesController from "../controllers/favorites.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  createFavoriteValidator,
  favoriteCommerceIdParamValidator,
  listFavoritesQueryValidator,
} from "../validators/favorites.validator.js";

const router = Router();

router.use(authenticateJwt, authorizeRoles(USER_ROLES.CLIENT));

/**
 * @openapi
 * /api/favorites:
 *   get:
 *     tags:
 *       - Favorites
 *     summary: List the authenticated client's favorite commerces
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
 *     responses:
 *       200:
 *         description: Paginated list of favorite commerces
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       commerceId:
 *                         type: string
 *                       commerce:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           description:
 *                             type: string
 *                           logo:
 *                             type: string
 *                           phone:
 *                             type: string
 *                           openingTime:
 *                             type: string
 *                           closingTime:
 *                             type: string
 *                           commerceTypeId:
 *                             type: string
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                       updatedAt:
 *                         type: string
 *                         format: date-time
 *                 pagination:
 *                   $ref: "#/components/schemas/PaginationMeta"
 *             example:
 *               items:
 *                 - id: 64b000000000000000000050
 *                   commerceId: 64b000000000000000000010
 *                   commerce:
 *                     id: 64b000000000000000000010
 *                     name: Sample Restaurant
 *                     description: Fresh meals prepared daily
 *                     logo: /uploads/commerces/sample.png
 *                     phone: "8095550103"
 *                     openingTime: "08:00"
 *                     closingTime: "22:00"
 *                     commerceTypeId: 64b000000000000000000003
 *                   createdAt: "2026-12-03T14:00:00.000Z"
 *                   updatedAt: "2026-12-03T14:00:00.000Z"
 *               pagination:
 *                 page: 1
 *                 pageSize: 10
 *                 total: 1
 *                 totalPages: 1
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/BadRequestResponse"
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get(
  "/",
  listFavoritesQueryValidator,
  validateRequest,
  favoritesController.list,
);

/**
 * @openapi
 * /api/favorites:
 *   post:
 *     tags:
 *       - Favorites
 *     summary: Add a commerce to the authenticated client's favorites
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - commerceId
 *             properties:
 *               commerceId:
 *                 type: string
 *                 example: 64b000000000000000000010
 *     responses:
 *       201:
 *         description: Favorite created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 commerceId:
 *                   type: string
 *                 commerce:
 *                   type: object
 *             example:
 *               id: 64b000000000000000000050
 *               commerceId: 64b000000000000000000010
 *               commerce:
 *                 id: 64b000000000000000000010
 *                 name: Sample Restaurant
 *                 description: Fresh meals prepared daily
 *                 logo: /uploads/commerces/sample.png
 *                 commerceTypeId: 64b000000000000000000003
 *       400:
 *         description: Invalid commerce identifier
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/BadRequestResponse"
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Commerce not found or inactive
 *       409:
 *         description: Commerce is already in favorites
 */
router.post(
  "/",
  createFavoriteValidator,
  validateRequest,
  favoritesController.create,
);

/**
 * @openapi
 * /api/favorites/{commerceId}:
 *   delete:
 *     tags:
 *       - Favorites
 *     summary: Remove a commerce from the authenticated client's favorites
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commerceId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Favorite deleted
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Favorite not found
 */
router.delete(
  "/:commerceId",
  favoriteCommerceIdParamValidator,
  validateRequest,
  favoritesController.remove,
);

export default router;
