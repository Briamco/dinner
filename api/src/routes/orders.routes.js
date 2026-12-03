import { Router } from "express";
import ordersController from "../controllers/orders.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  assignDeliveryOrderIdParamValidator,
  completeOrderIdParamValidator,
  commerceOrderIdParamValidator,
  createOrderValidator,
  deliveryOrderIdParamValidator,
  listCommerceOrdersQueryValidator,
  listDeliveryOrdersQueryValidator,
  listMyOrdersQueryValidator,
  myOrderIdParamValidator,
} from "../validators/orders.validator.js";

const router = Router();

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
router.post(
  "/",
  authenticateJwt,
  authorizeRoles(USER_ROLES.CLIENT),
  createOrderValidator,
  validateRequest,
  ordersController.create,
);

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
  authenticateJwt,
  authorizeRoles(USER_ROLES.CLIENT),
  listMyOrdersQueryValidator,
  validateRequest,
  ordersController.listMyOrders,
);

/**
 * @openapi
 * /api/orders/commerce:
 *   get:
 *     tags:
 *       - Orders
 *     summary: List orders for the authenticated commerce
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
 *         description: Paginated commerce orders, newest first
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get(
  "/commerce",
  authenticateJwt,
  authorizeRoles(USER_ROLES.COMMERCE),
  listCommerceOrdersQueryValidator,
  validateRequest,
  ordersController.listCommerceOrders,
);

/**
 * @openapi
 * /api/orders/delivery:
 *   get:
 *     tags:
 *       - Orders
 *     summary: List orders assigned to the authenticated delivery user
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
 *         description: Paginated assigned orders, newest first
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get(
  "/delivery",
  authenticateJwt,
  authorizeRoles(USER_ROLES.DELIVERY),
  listDeliveryOrdersQueryValidator,
  validateRequest,
  ordersController.listDeliveryOrders,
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
  authenticateJwt,
  authorizeRoles(USER_ROLES.CLIENT),
  myOrderIdParamValidator,
  validateRequest,
  ordersController.getMyOrder,
);

/**
 * @openapi
 * /api/orders/commerce/{id}:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Get an order belonging to the authenticated commerce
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
 *         description: Order details and whether delivery assignment is available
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
  "/commerce/:id",
  authenticateJwt,
  authorizeRoles(USER_ROLES.COMMERCE),
  commerceOrderIdParamValidator,
  validateRequest,
  ordersController.getCommerceOrder,
);

/**
 * @openapi
 * /api/orders/delivery/{id}:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Get an order assigned to the authenticated delivery user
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
 *         description: Order details; address is included only while InProgress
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
  "/delivery/:id",
  authenticateJwt,
  authorizeRoles(USER_ROLES.DELIVERY),
  deliveryOrderIdParamValidator,
  validateRequest,
  ordersController.getDeliveryOrder,
);

/**
 * @openapi
 * /api/orders/{id}/assign-delivery:
 *   patch:
 *     tags:
 *       - Orders
 *     summary: Assign the first available delivery user to a Pending order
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
 *         description: Delivery assigned and order moved to InProgress
 *       400:
 *         description: Invalid identifier or order is not Pending
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Order not found
 *       409:
 *         description: No delivery user is available
 */
router.patch(
  "/:id/assign-delivery",
  authenticateJwt,
  authorizeRoles(USER_ROLES.COMMERCE),
  assignDeliveryOrderIdParamValidator,
  validateRequest,
  ordersController.assignDelivery,
);

/**
 * @openapi
 * /api/orders/{id}/complete:
 *   patch:
 *     tags:
 *       - Orders
 *     summary: Complete an InProgress order assigned to the delivery user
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
 *         description: Order completed and delivery user made available
 *       400:
 *         description: Invalid identifier or order is not InProgress
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Order not found
 */
router.patch(
  "/:id/complete",
  authenticateJwt,
  authorizeRoles(USER_ROLES.DELIVERY),
  completeOrderIdParamValidator,
  validateRequest,
  ordersController.complete,
);

export default router;
