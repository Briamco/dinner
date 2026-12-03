import { Router } from "express";
import productsController from "../controllers/products.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { createSingleImageUpload } from "../middlewares/upload.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  createProductValidator,
  listProductsQueryValidator,
  productIdParamValidator,
  updateProductValidator,
} from "../validators/products.validator.js";

const router = Router();
const uploadProductImage = createSingleImageUpload("products");

router.use(authenticateJwt, authorizeRoles(USER_ROLES.COMMERCE));

/**
 * @openapi
 * /api/products:
 *   get:
 *     tags:
 *       - Products
 *     summary: List products owned by the authenticated commerce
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
 *         name: categoryId
 *         schema:
 *           type: string
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, price, createdAt, updatedAt, isActive]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Paginated products owned by the authenticated commerce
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
 *                       price:
 *                         type: number
 *                       image:
 *                         type: string
 *                       categoryId:
 *                         type: string
 *                       commerceId:
 *                         type: string
 *                       isActive:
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
 *                 - id: 64b000000000000000000030
 *                   name: Chicken bowl
 *                   description: Grilled chicken with rice
 *                   price: 12.5
 *                   image: /uploads/products/chicken.png
 *                   categoryId: 64b000000000000000000020
 *                   commerceId: 64b000000000000000000010
 *                   isActive: true
 *                   createdAt: "2026-12-03T14:00:00.000Z"
 *                   updatedAt: "2026-12-03T14:00:00.000Z"
 *               pagination:
 *                 page: 1
 *                 pageSize: 10
 *                 total: 1
 *                 totalPages: 1
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Commerce profile not found
 */
router.get(
  "/",
  listProductsQueryValidator,
  validateRequest,
  productsController.list,
);

/**
 * @openapi
 * /api/products/{id}:
 *   get:
 *     tags:
 *       - Products
 *     summary: Get a product owned by the authenticated commerce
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
 *         description: Product details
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
 *                 price:
 *                   type: number
 *                 image:
 *                   type: string
 *                 categoryId:
 *                   type: string
 *                 commerceId:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *             example:
 *               id: 64b000000000000000000030
 *               name: Chicken bowl
 *               description: Grilled chicken with rice
 *               price: 12.5
 *               image: /uploads/products/chicken.png
 *               categoryId: 64b000000000000000000020
 *               commerceId: 64b000000000000000000010
 *               isActive: true
 *       400:
 *         description: Invalid product identifier
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Product not found
 */
router.get(
  "/:id",
  productIdParamValidator,
  validateRequest,
  productsController.getById,
);

/**
 * @openapi
 * /api/products:
 *   post:
 *     tags:
 *       - Products
 *     summary: Create a product for the authenticated commerce
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - price
 *               - categoryId
 *               - image
 *             properties:
 *               name:
 *                 type: string
 *                 example: Chicken bowl
 *               description:
 *                 type: string
 *                 example: Grilled chicken with rice
 *               price:
 *                 type: number
 *                 minimum: 0.01
 *                 example: 12.5
 *               categoryId:
 *                 type: string
 *                 example: 64b000000000000000000020
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: JPEG, PNG, or WEBP image up to 5 MB
 *     responses:
 *       201:
 *         description: Product created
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
 *                 price:
 *                   type: number
 *                 image:
 *                   type: string
 *                 categoryId:
 *                   type: string
 *                 commerceId:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *             example:
 *               id: 64b000000000000000000030
 *               name: Chicken bowl
 *               description: Grilled chicken with rice
 *               price: 12.5
 *               image: /uploads/products/chicken.png
 *               categoryId: 64b000000000000000000020
 *               commerceId: 64b000000000000000000010
 *               isActive: true
 *       400:
 *         description: Validation failed, invalid price, or image missing
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Category or commerce profile not found
 */
router.post(
  "/",
  uploadProductImage,
  createProductValidator,
  validateRequest,
  productsController.create,
);

/**
 * @openapi
 * /api/products/{id}:
 *   put:
 *     tags:
 *       - Products
 *     summary: Update a product owned by the authenticated commerce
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
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - price
 *               - categoryId
 *             properties:
 *               name:
 *                 type: string
 *                 example: Chicken bowl
 *               description:
 *                 type: string
 *                 example: Grilled chicken with rice
 *               price:
 *                 type: number
 *                 minimum: 0.01
 *                 example: 12.5
 *               categoryId:
 *                 type: string
 *                 example: 64b000000000000000000020
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Optional JPEG, PNG, or WEBP image up to 5 MB
 *     responses:
 *       200:
 *         description: Product updated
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
 *                 price:
 *                   type: number
 *                 image:
 *                   type: string
 *                 categoryId:
 *                   type: string
 *                 commerceId:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *             example:
 *               id: 64b000000000000000000030
 *               name: Chicken bowl
 *               description: Grilled chicken with rice
 *               price: 12.5
 *               image: /uploads/products/chicken.png
 *               categoryId: 64b000000000000000000020
 *               commerceId: 64b000000000000000000010
 *               isActive: true
 *       400:
 *         description: Validation failed or invalid price
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Product, category, or commerce profile not found
 */
router.put(
  "/:id",
  uploadProductImage,
  updateProductValidator,
  validateRequest,
  productsController.update,
);

/**
 * @openapi
 * /api/products/{id}:
 *   delete:
 *     tags:
 *       - Products
 *     summary: Delete a product owned by the authenticated commerce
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
 *         description: Product deleted
 *       400:
 *         description: Invalid product identifier
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Product not found
 */
router.delete(
  "/:id",
  productIdParamValidator,
  validateRequest,
  productsController.remove,
);

export default router;
