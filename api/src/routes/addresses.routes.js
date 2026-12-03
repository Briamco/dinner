import { Router } from "express";
import addressesController from "../controllers/addresses.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  addressIdParamValidator,
  createAddressValidator,
  listAddressesQueryValidator,
  updateAddressValidator,
} from "../validators/addresses.validator.js";

const router = Router();

router.use(authenticateJwt, authorizeRoles(USER_ROLES.CLIENT));

/**
 * @openapi
 * /api/addresses:
 *   get:
 *     tags:
 *       - Addresses
 *     summary: List authenticated client delivery addresses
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
 *           enum: [createdAt, updatedAt, label, city, sector]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Paginated list of client addresses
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
 *                       clientId:
 *                         type: string
 *                       label:
 *                         type: string
 *                       description:
 *                         type: string
 *                       street:
 *                         type: string
 *                       sector:
 *                         type: string
 *                       city:
 *                         type: string
 *                       reference:
 *                         type: string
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
 *                 - id: 64b000000000000000000040
 *                   clientId: 64b000000000000000000001
 *                   label: Home
 *                   description: Building 4, apartment 3B
 *                   street: 27th Street #10
 *                   sector: Mirador Norte
 *                   city: Santo Domingo
 *                   reference: Near the main park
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
  listAddressesQueryValidator,
  validateRequest,
  addressesController.list,
);

/**
 * @openapi
 * /api/addresses/{id}:
 *   get:
 *     tags:
 *       - Addresses
 *     summary: Get a delivery address by id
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
 *         description: Address details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 clientId:
 *                   type: string
 *                 label:
 *                   type: string
 *                 description:
 *                   type: string
 *                 street:
 *                   type: string
 *                 sector:
 *                   type: string
 *                 city:
 *                   type: string
 *                 reference:
 *                   type: string
 *             example:
 *               id: 64b000000000000000000040
 *               clientId: 64b000000000000000000001
 *               label: Home
 *               description: Building 4, apartment 3B
 *               street: 27th Street #10
 *               sector: Mirador Norte
 *               city: Santo Domingo
 *               reference: Near the main park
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
 *         description: Address not found
 */
router.get(
  "/:id",
  addressIdParamValidator,
  validateRequest,
  addressesController.getById,
);

/**
 * @openapi
 * /api/addresses:
 *   post:
 *     tags:
 *       - Addresses
 *     summary: Create a new delivery address for the authenticated client
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - label
 *               - street
 *               - sector
 *               - city
 *               - reference
 *             properties:
 *               label:
 *                 type: string
 *                 example: Home
 *               street:
 *                 type: string
 *                 example: 27th Street #10
 *               sector:
 *                 type: string
 *                 example: Mirador Norte
 *               city:
 *                 type: string
 *                 example: Santo Domingo
 *               reference:
 *                 type: string
 *                 example: Apt 3B
 *               description:
 *                 type: string
 *                 example: Building 4, apartment 3B
 *     responses:
 *       201:
 *         description: Address created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 clientId:
 *                   type: string
 *                 label:
 *                   type: string
 *                 description:
 *                   type: string
 *                 street:
 *                   type: string
 *                 sector:
 *                   type: string
 *                 city:
 *                   type: string
 *                 reference:
 *                   type: string
 *             example:
 *               id: 64b000000000000000000040
 *               clientId: 64b000000000000000000001
 *               label: Home
 *               description: Building 4, apartment 3B
 *               street: 27th Street #10
 *               sector: Mirador Norte
 *               city: Santo Domingo
 *               reference: Near the main park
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
 */
router.post(
  "/",
  createAddressValidator,
  validateRequest,
  addressesController.create,
);

/**
 * @openapi
 * /api/addresses/{id}:
 *   put:
 *     tags:
 *       - Addresses
 *     summary: Update an existing delivery address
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
 *               - label
 *               - street
 *               - sector
 *               - city
 *               - reference
 *             properties:
 *               label:
 *                 type: string
 *                 example: Work
 *               street:
 *                 type: string
 *                 example: 2 New Street
 *               sector:
 *                 type: string
 *                 example: Naco
 *               city:
 *                 type: string
 *                 example: Santo Domingo
 *               reference:
 *                 type: string
 *                 example: Floor 4
 *               description:
 *                 type: string
 *                 example: Floor 4, suite 5
 *     responses:
 *       200:
 *         description: Address updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 clientId:
 *                   type: string
 *                 label:
 *                   type: string
 *                 description:
 *                   type: string
 *                 street:
 *                   type: string
 *                 sector:
 *                   type: string
 *                 city:
 *                   type: string
 *                 reference:
 *                   type: string
 *             example:
 *               id: 64b000000000000000000040
 *               clientId: 64b000000000000000000001
 *               label: Work
 *               description: Floor 4, suite 5
 *               street: 2 New Street
 *               sector: Naco
 *               city: Santo Domingo
 *               reference: Floor 4
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Address not found
 */
router.put(
  "/:id",
  updateAddressValidator,
  validateRequest,
  addressesController.update,
);

/**
 * @openapi
 * /api/addresses/{id}:
 *   delete:
 *     tags:
 *       - Addresses
 *     summary: Delete a delivery address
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
 *         description: Address deleted
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Address not found
 */
router.delete(
  "/:id",
  addressIdParamValidator,
  validateRequest,
  addressesController.remove,
);

export default router;
