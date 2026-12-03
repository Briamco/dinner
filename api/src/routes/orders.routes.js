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
 *                 example: 64b000000000000000000040
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 example:
 *                   - productId: 64b000000000000000000030
 *                     quantity: 2
 *                 items:
 *                   type: object
 *                   required:
 *                     - productId
 *                     - quantity
 *                   properties:
 *                     productId:
 *                       type: string
 *                       example: 64b000000000000000000030
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *                       example: 2
 *     responses:
 *       201:
 *         description: Order created in Pending status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 status:
 *                   type: string
 *                   enum: [Pending, InProgress, Completed]
 *                 commerceId:
 *                   type: string
 *                 clientId:
 *                   type: string
 *                 addressId:
 *                   type: string
 *                 subtotal:
 *                   type: number
 *                 itbisPercentage:
 *                   type: number
 *                 itbisAmount:
 *                   type: number
 *                 total:
 *                   type: number
 *             example:
 *               id: 64b000000000000000000070
 *               status: Pending
 *               commerceId: 64b000000000000000000010
 *               clientId: 64b000000000000000000001
 *               addressId: 64b000000000000000000040
 *               subtotal: 25
 *               itbisPercentage: 18
 *               itbisAmount: 4.5
 *               total: 29.5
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
 *                 - id: 64b000000000000000000070
 *                   status: Pending
 *                   commerce:
 *                     id: 64b000000000000000000010
 *                     name: Sample Restaurant
 *                     logo: /uploads/commerces/sample.png
 *                   total: 29.5
 *                   itemsCount: 2
 *                   createdAt: "2026-12-03T14:00:00.000Z"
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
 *                 - id: 64b000000000000000000070
 *                   status: Pending
 *                   commerce:
 *                     id: 64b000000000000000000010
 *                     name: Sample Restaurant
 *                     logo: /uploads/commerces/sample.png
 *                   total: 29.5
 *                   itemsCount: 2
 *                   clientId: 64b000000000000000000001
 *                   createdAt: "2026-12-03T14:00:00.000Z"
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
 *                 - id: 64b000000000000000000070
 *                   status: InProgress
 *                   commerce:
 *                     id: 64b000000000000000000010
 *                     name: Sample Restaurant
 *                     logo: /uploads/commerces/sample.png
 *                   total: 29.5
 *                   itemsCount: 2
 *                   commerceId: 64b000000000000000000010
 *                   clientId: 64b000000000000000000001
 *                   addressSnapshot:
 *                     label: Home
 *                     street: 27th Street #10
 *                     city: Santo Domingo
 *                   createdAt: "2026-12-03T14:00:00.000Z"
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 clientId:
 *                   type: string
 *                 commerceId:
 *                   type: string
 *                 deliveryId:
 *                   type: string
 *                   nullable: true
 *                 addressId:
 *                   type: string
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                 subtotal:
 *                   type: number
 *                 itbisPercentage:
 *                   type: number
 *                 itbisAmount:
 *                   type: number
 *                 total:
 *                   type: number
 *                 status:
 *                   type: string
 *                   enum: [Pending, InProgress, Completed]
 *             example:
 *               id: 64b000000000000000000070
 *               clientId: 64b000000000000000000001
 *               commerceId: 64b000000000000000000010
 *               deliveryId: null
 *               addressId: 64b000000000000000000040
 *               addressSnapshot:
 *                 label: Home
 *                 street: 27th Street #10
 *                 sector: Mirador Norte
 *                 city: Santo Domingo
 *                 reference: Near the main park
 *               items:
 *                 - productId: 64b000000000000000000030
 *                   name: Chicken bowl
 *                   image: /uploads/products/chicken.png
 *                   unitPrice: 12.5
 *                   quantity: 2
 *                   lineTotal: 25
 *               subtotal: 25
 *               itbisPercentage: 18
 *               itbisAmount: 4.5
 *               total: 29.5
 *               status: Pending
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 canAssignDelivery:
 *                   type: boolean
 *                 status:
 *                   type: string
 *             example:
 *               id: 64b000000000000000000070
 *               status: Pending
 *               total: 29.5
 *               canAssignDelivery: true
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 status:
 *                   type: string
 *                 addressSnapshot:
 *                   type: object
 *             example:
 *               id: 64b000000000000000000070
 *               status: InProgress
 *               deliveryId: 64b000000000000000000002
 *               addressSnapshot:
 *                 label: Home
 *                 street: 27th Street #10
 *                 city: Santo Domingo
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 status:
 *                   type: string
 *                   enum: [Pending, InProgress, Completed]
 *                 deliveryId:
 *                   type: string
 *             example:
 *               id: 64b000000000000000000070
 *               status: InProgress
 *               deliveryId: 64b000000000000000000002
 *               canAssignDelivery: false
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 status:
 *                   type: string
 *                   enum: [Pending, InProgress, Completed]
 *                 completedAt:
 *                   type: string
 *                   format: date-time
 *             example:
 *               id: 64b000000000000000000070
 *               status: Completed
 *               completedAt: "2026-12-03T14:30:00.000Z"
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
