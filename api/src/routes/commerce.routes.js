import { Router } from "express";
import clientCatalogController from "../controllers/clientCatalog.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  commerceCatalogParamValidator,
  listCommercesQueryValidator,
} from "../validators/clientCatalog.validator.js";

const router = Router();

router.use(authenticateJwt, authorizeRoles(USER_ROLES.CLIENT));

/**
 * @openapi
 * /api/commerce:
 *   get:
 *     tags:
 *       - Commerce Catalog
 *     summary: List active commerces for clients
 *     description: Returns a paginated list of active commerces (active owner account and active commerce type), filterable by commerceTypeId and name search, indicating whether each commerce is favorited by the authenticated client.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: commerceTypeId
 *         schema:
 *           type: string
 *         description: Optional commerce type identifier filter
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Case-insensitive search by commerce name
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
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, createdAt, updatedAt]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Paginated list of active commerces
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
 *                       name:
 *                         type: string
 *                       description:
 *                         type: string
 *                       logo:
 *                         type: string
 *                       phone:
 *                         type: string
 *                       openingTime:
 *                         type: string
 *                       closingTime:
 *                         type: string
 *                       commerceTypeId:
 *                         type: string
 *                       commerceType:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           description:
 *                             type: string
 *                           icon:
 *                             type: string
 *                       isFavorite:
 *                         type: boolean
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
 *                 - id: 64b000000000000000000010
 *                   name: Sample Restaurant
 *                   description: Fresh meals prepared daily
 *                   logo: /uploads/commerces/sample.png
 *                   phone: "8095550103"
 *                   openingTime: "08:00"
 *                   closingTime: "22:00"
 *                   commerceTypeId: 64b000000000000000000003
 *                   commerceType:
 *                     id: 64b000000000000000000003
 *                     name: Restaurant
 *                     description: Prepared meals
 *                     icon: /uploads/commerce-types/restaurant.png
 *                   isFavorite: false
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
 *               $ref: "#/components/schemas/ValidationErrorResponse"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 *       403:
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.get(
  "/",
  listCommercesQueryValidator,
  validateRequest,
  clientCatalogController.getCommerces,
);

/**
 * @openapi
 * /api/commerce/{commerceId}/catalog:
 *   get:
 *     tags:
 *       - Commerce Catalog
 *     summary: Get active commerce product catalog grouped by categories
 *     description: Returns active products grouped by category for the specified active commerce. Returns 404 if the commerce does not exist or if its account or commerce type is inactive.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commerceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Commerce identifier
 *     responses:
 *       200:
 *         description: Commerce catalog grouped by categories
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 commerce:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     description:
 *                       type: string
 *                     logo:
 *                       type: string
 *                     phone:
 *                       type: string
 *                     openingTime:
 *                       type: string
 *                     closingTime:
 *                       type: string
 *                     commerceTypeId:
 *                       type: string
 *                     commerceType:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         name:
 *                           type: string
 *                         description:
 *                           type: string
 *                         icon:
 *                           type: string
 *                     isFavorite:
 *                       type: boolean
 *                 categories:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       description:
 *                         type: string
 *                       commerceId:
 *                         type: string
 *                       productsCount:
 *                         type: integer
 *                       products:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                             description:
 *                               type: string
 *                             price:
 *                               type: number
 *                             image:
 *                               type: string
 *                             categoryId:
 *                               type: string
 *                             commerceId:
 *                               type: string
 *                             isActive:
 *                               type: boolean
 *             example:
 *               commerce:
 *                 id: 64b000000000000000000010
 *                 name: Sample Restaurant
 *                 description: Fresh meals prepared daily
 *                 logo: /uploads/commerces/sample.png
 *                 phone: "8095550103"
 *                 openingTime: "08:00"
 *                 closingTime: "22:00"
 *                 commerceTypeId: 64b000000000000000000003
 *                 commerceType:
 *                   id: 64b000000000000000000003
 *                   name: Restaurant
 *                   description: Prepared meals
 *                   icon: /uploads/commerce-types/restaurant.png
 *                 isFavorite: false
 *               categories:
 *                 - id: 64b000000000000000000020
 *                   name: Main dishes
 *                   description: Popular dishes
 *                   commerceId: 64b000000000000000000010
 *                   productsCount: 1
 *                   products:
 *                     - id: 64b000000000000000000030
 *                       name: Chicken bowl
 *                       description: Grilled chicken with rice
 *                       price: 12.5
 *                       image: /uploads/products/chicken.png
 *                       categoryId: 64b000000000000000000020
 *                       commerceId: 64b000000000000000000010
 *                       isActive: true
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ValidationErrorResponse"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 *       403:
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 *       404:
 *         description: Commerce not found or inactive
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.get(
  "/:commerceId/catalog",
  commerceCatalogParamValidator,
  validateRequest,
  clientCatalogController.getCommerceCatalog,
);

export default router;
