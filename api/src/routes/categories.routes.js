import { Router } from "express";
import categoriesController from "../controllers/categories.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  categoryIdParamValidator,
  createCategoryValidator,
  listCategoriesQueryValidator,
  updateCategoryValidator,
} from "../validators/categories.validator.js";

const router = Router();

router.use(authenticateJwt, authorizeRoles(USER_ROLES.COMMERCE));

/**
 * @openapi
 * /api/categories:
 *   get:
 *     tags:
 *       - Categories
 *     summary: List categories owned by the authenticated commerce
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
 *         description: Paginated categories with associated product counts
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
 *                       commerceId:
 *                         type: string
 *                       productsCount:
 *                         type: integer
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
 *                 - id: 64b000000000000000000020
 *                   name: Main dishes
 *                   description: Popular dishes
 *                   commerceId: 64b000000000000000000010
 *                   productsCount: 3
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
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Commerce profile not found
 */
router.get(
  "/",
  listCategoriesQueryValidator,
  validateRequest,
  categoriesController.list,
);

/**
 * @openapi
 * /api/categories/{id}:
 *   get:
 *     tags:
 *       - Categories
 *     summary: Get a category owned by the authenticated commerce
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Category details with associated product count
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 name:
 *                   type: string
 *                 description:
 *                   type: string
 *                 commerceId:
 *                   type: string
 *                 productsCount:
 *                   type: integer
 *             example:
 *               id: 64b000000000000000000020
 *               name: Main dishes
 *               description: Popular dishes
 *               commerceId: 64b000000000000000000010
 *               productsCount: 3
 *       400:
 *         description: Invalid category identifier
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Category not found
 */
router.get(
  "/:id",
  categoryIdParamValidator,
  validateRequest,
  categoriesController.getById,
);

/**
 * @openapi
 * /api/categories:
 *   post:
 *     tags:
 *       - Categories
 *     summary: Create a category for the authenticated commerce
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *             properties:
 *               name:
 *                 type: string
 *                 example: Main dishes
 *               description:
 *                 type: string
 *                 example: Popular dishes
 *     responses:
 *       201:
 *         description: Category created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 name:
 *                   type: string
 *                 description:
 *                   type: string
 *                 commerceId:
 *                   type: string
 *                 productsCount:
 *                   type: integer
 *             example:
 *               id: 64b000000000000000000020
 *               name: Main dishes
 *               description: Popular dishes
 *               commerceId: 64b000000000000000000010
 *               productsCount: 0
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Commerce profile not found
 */
router.post(
  "/",
  createCategoryValidator,
  validateRequest,
  categoriesController.create,
);

/**
 * @openapi
 * /api/categories/{id}:
 *   put:
 *     tags:
 *       - Categories
 *     summary: Update a category owned by the authenticated commerce
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *               - name
 *               - description
 *             properties:
 *               name:
 *                 type: string
 *                 example: Main dishes
 *               description:
 *                 type: string
 *                 example: Popular dishes
 *     responses:
 *       200:
 *         description: Category updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 name:
 *                   type: string
 *                 description:
 *                   type: string
 *                 commerceId:
 *                   type: string
 *                 productsCount:
 *                   type: integer
 *             example:
 *               id: 64b000000000000000000020
 *               name: Main dishes
 *               description: Popular dishes
 *               commerceId: 64b000000000000000000010
 *               productsCount: 3
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Category not found
 */
router.put(
  "/:id",
  updateCategoryValidator,
  validateRequest,
  categoriesController.update,
);

/**
 * @openapi
 * /api/categories/{id}:
 *   delete:
 *     tags:
 *       - Categories
 *     summary: Delete a category without associated products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Category deleted
 *       400:
 *         description: Invalid category identifier
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Category not found
 *       409:
 *         description: Category has associated products
 */
router.delete(
  "/:id",
  categoryIdParamValidator,
  validateRequest,
  categoriesController.remove,
);

export default router;
