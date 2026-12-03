import { Router } from "express";
import ordersController from "../controllers/orders.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  createOrderValidator,
  listMyOrdersQueryValidator,
  myOrderIdParamValidator,
} from "../validators/orders.validator.js";

const router = Router();

router.use(authenticateJwt, authorizeRoles(USER_ROLES.CLIENT));

/**
 * @openapi
 * /api/orders:
 *   post:
 *     tags:
 *       - Orders
 *     summary: Create an order for the authenticated client
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - addressId
 *               - items
 *             properties:
 *               addressId:
 *                 type: string
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required:
 *                     - productId
 *                     - quantity
 *                   properties:
 *                     productId:
 *                       type: string
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *     responses:
 *       201:
 *         description: Order created in Pending status
 *       400:
 *         description: Invalid order data or unavailable products
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Address not found
 */
router.post("/", createOrderValidator, validateRequest, ordersController.create);

/**
 * @openapi
 * /api/orders/my-orders:
 *   get:
 *     tags:
 *       - Orders
 *     summary: List the authenticated client's orders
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
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Pending, InProgress, Completed]
 *     responses:
 *       200:
 *         description: Paginated list of the client's orders, newest first
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get(
  "/my-orders",
  listMyOrdersQueryValidator,
  validateRequest,
  ordersController.listMyOrders,
);

/**
 * @openapi
 * /api/orders/my-orders/{id}:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Get an order owned by the authenticated client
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
 *         description: Order details including address and item snapshots
 *       400:
 *         description: Invalid order identifier
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Order not found
 */
router.get(
  "/my-orders/:id",
  myOrderIdParamValidator,
  validateRequest,
  ordersController.getMyOrder,
);

export default router;
