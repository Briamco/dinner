import { Router } from "express";
import adminController from "../controllers/admin.controller.js";
import { authenticateJwt, authorizeRoles } from "../middlewares/auth.js";
import { createSingleImageUpload } from "../middlewares/upload.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  createAdminValidator,
  createCommerceTypeValidator,
  listAdminsQueryValidator,
  listClientsQueryValidator,
  listCommerceTypesQueryValidator,
  listCommercesQueryValidator,
  listDeliveriesQueryValidator,
  objectIdParamValidator,
  updateAdminValidator,
  updateCommerceTypeValidator,
  updateUserStatusValidator,
} from "../validators/admin.validator.js";

const router = Router();
const uploadCommerceTypeIcon = createSingleImageUpload("commerce-types", "icon");

router.use(authenticateJwt, authorizeRoles(USER_ROLES.ADMIN));

/**
 * @openapi
 * /api/admin/dashboard:
 *   get:
 *     tags:
 *       - Admin Dashboard
 *     summary: Get admin dashboard metrics
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard indicators
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     today:
 *                       type: integer
 *                 commerces:
 *                   type: object
 *                   properties:
 *                     active:
 *                       type: integer
 *                     inactive:
 *                       type: integer
 *                 clients:
 *                   type: object
 *                   properties:
 *                     active:
 *                       type: integer
 *                     inactive:
 *                       type: integer
 *                 deliveries:
 *                   type: object
 *                   properties:
 *                     active:
 *                       type: integer
 *                     inactive:
 *                       type: integer
 *                 products:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *             example:
 *               orders:
 *                 total: 128
 *                 today: 12
 *               commerces:
 *                 active: 8
 *                 inactive: 2
 *               clients:
 *                 active: 42
 *                 inactive: 3
 *               deliveries:
 *                 active: 6
 *                 inactive: 1
 *               products:
 *                 total: 96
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
router.get("/dashboard", adminController.getDashboard);

/**
 * @openapi
 * /api/admin/users/clients:
 *   get:
 *     tags:
 *       - Admin Users
 *     summary: List clients with order counts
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
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, firstName, lastName, email, isActive]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Paginated list of clients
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
 *                 - id: 64b000000000000000000001
 *                   firstName: Alex
 *                   lastName: Rivera
 *                   userName: alex.rivera
 *                   email: alex@example.com
 *                   phone: "8095550101"
 *                   isActive: true
 *                   ordersCount: 4
 *                   createdAt: "2026-12-03T14:00:00.000Z"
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
  "/users/clients",
  listClientsQueryValidator,
  validateRequest,
  adminController.getClients,
);

/**
 * @openapi
 * /api/admin/users/deliveries:
 *   get:
 *     tags:
 *       - Admin Users
 *     summary: List deliveries with delivered order counts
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
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: isAvailable
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, firstName, lastName, email, isActive]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Paginated list of deliveries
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
 *                 - id: 64b000000000000000000002
 *                   firstName: Jordan
 *                   lastName: Lee
 *                   userName: jordan.lee
 *                   email: jordan@example.com
 *                   phone: "8095550102"
 *                   isActive: true
 *                   isAvailable: true
 *                   deliveredOrdersCount: 7
 *                   createdAt: "2026-12-03T14:00:00.000Z"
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
  "/users/deliveries",
  listDeliveriesQueryValidator,
  validateRequest,
  adminController.getDeliveries,
);

/**
 * @openapi
 * /api/admin/users/commerces:
 *   get:
 *     tags:
 *       - Admin Users
 *     summary: List commerces with order counts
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
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: commerceTypeId
 *         schema:
 *           type: string
 *           pattern: "^[a-fA-F0-9]{24}$"
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, name]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Paginated list of commerces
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
 *                 - id: 64b000000000000000000010
 *                   userId: 64b000000000000000000004
 *                   name: Sample Restaurant
 *                   email: restaurant@example.com
 *                   isActive: true
 *                   ordersCount: 18
 *                   commerceType:
 *                     id: 64b000000000000000000003
 *                     name: Restaurant
 *                     icon: /uploads/commerce-types/restaurant.png
 *                   createdAt: "2026-12-03T14:00:00.000Z"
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
  "/users/commerces",
  listCommercesQueryValidator,
  validateRequest,
  adminController.getCommerces,
);

/**
 * @openapi
 * /api/admin/users/admins:
 *   get:
 *     tags:
 *       - Admin Users
 *     summary: List administrators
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
 *         name: isActive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, firstName, lastName, userName, email]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Paginated list of administrators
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
 *                 - id: 64b000000000000000000005
 *                   firstName: Casey
 *                   lastName: Morgan
 *                   userName: casey.admin
 *                   email: casey@example.com
 *                   role: Admin
 *                   isActive: true
 *                   isDefaultAdmin: false
 *                   canEdit: true
 *                   createdAt: "2026-12-03T14:00:00.000Z"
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
  "/users/admins",
  listAdminsQueryValidator,
  validateRequest,
  adminController.getAdmins,
);

/**
 * @openapi
 * /api/admin/users/admins:
 *   post:
 *     tags:
 *       - Admin Users
 *     summary: Create a new administrator
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - userName
 *               - email
 *               - password
 *               - confirmPassword
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Casey
 *               lastName:
 *                 type: string
 *                 example: Morgan
 *               cedula:
 *                 type: string
 *                 example: "001-1234567-8"
 *               userName:
 *                 type: string
 *                 example: casey.admin
 *               email:
 *                 type: string
 *                 format: email
 *                 example: casey@example.com
 *               phone:
 *                 type: string
 *                 example: "8095550105"
 *               password:
 *                 type: string
 *                 example: P@ssw0rd!
 *               confirmPassword:
 *                 type: string
 *                 example: P@ssw0rd!
 *     responses:
 *       201:
 *         description: Administrator created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 firstName:
 *                   type: string
 *                 lastName:
 *                   type: string
 *                 userName:
 *                   type: string
 *                 email:
 *                   type: string
 *                 role:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *                 isDefaultAdmin:
 *                   type: boolean
 *             example:
 *               id: 64b000000000000000000005
 *               firstName: Casey
 *               lastName: Morgan
 *               userName: casey.admin
 *               email: casey@example.com
 *               role: Admin
 *               isActive: true
 *               isDefaultAdmin: false
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       409:
 *         description: Username or email already exists
 */
router.post(
  "/users/admins",
  createAdminValidator,
  validateRequest,
  adminController.createAdmin,
);

/**
 * @openapi
 * /api/admin/users/admins/{id}:
 *   put:
 *     tags:
 *       - Admin Users
 *     summary: Update an administrator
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
 *               - firstName
 *               - lastName
 *               - userName
 *               - email
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Casey
 *               lastName:
 *                 type: string
 *                 example: Morgan
 *               cedula:
 *                 type: string
 *                 example: "001-1234567-8"
 *               userName:
 *                 type: string
 *                 example: casey.admin
 *               email:
 *                 type: string
 *                 format: email
 *                 example: casey@example.com
 *               phone:
 *                 type: string
 *                 example: "8095550105"
 *               password:
 *                 type: string
 *                 example: P@ssw0rd!
 *               confirmPassword:
 *                 type: string
 *                 example: P@ssw0rd!
 *     responses:
 *       200:
 *         description: Administrator updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 userName:
 *                   type: string
 *                 email:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *                 canEdit:
 *                   type: boolean
 *             example:
 *               id: 64b000000000000000000005
 *               userName: casey.admin
 *               email: casey@example.com
 *               isActive: true
 *               canEdit: true
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Cannot modify default or own admin account
 *       404:
 *         description: Administrator not found
 *       409:
 *         description: Username or email already exists
 */
router.put(
  "/users/admins/:id",
  updateAdminValidator,
  validateRequest,
  adminController.updateAdmin,
);

/**
 * @openapi
 * /api/admin/users/{id}/status:
 *   patch:
 *     tags:
 *       - Admin Users
 *     summary: Activate or deactivate a user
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
 *               - isActive
 *             properties:
 *               isActive:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       200:
 *         description: User status updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 role:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *             example:
 *               id: 64b000000000000000000001
 *               role: Client
 *               isActive: false
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Cannot modify default or own admin account
 *       404:
 *         description: User not found
 */
router.patch(
  "/users/:id/status",
  updateUserStatusValidator,
  validateRequest,
  adminController.updateUserStatus,
);

/**
 * @openapi
 * /api/admin/commerce-types:
 *   get:
 *     tags:
 *       - Commerce Types
 *     summary: List commerce types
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
 *         name: isActive
 *         schema:
 *           type: boolean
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
 *         description: Paginated list of commerce types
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
 *                 - id: 64b000000000000000000003
 *                   name: Restaurant
 *                   description: Prepared meals
 *                   icon: /uploads/commerce-types/restaurant.png
 *                   isActive: true
 *                   commercesCount: 8
 *                   createdAt: "2026-12-03T14:00:00.000Z"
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
  "/commerce-types",
  listCommerceTypesQueryValidator,
  validateRequest,
  adminController.getCommerceTypes,
);

/**
 * @openapi
 * /api/admin/commerce-types/{id}:
 *   get:
 *     tags:
 *       - Commerce Types
 *     summary: Get commerce type by id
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
 *         description: Commerce type details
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
 *                 icon:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *                 commercesCount:
 *                   type: integer
 *             example:
 *               id: 64b000000000000000000003
 *               name: Restaurant
 *               description: Prepared meals
 *               icon: /uploads/commerce-types/restaurant.png
 *               isActive: true
 *               commercesCount: 8
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Commerce type not found
 */
router.get(
  "/commerce-types/:id",
  objectIdParamValidator,
  validateRequest,
  adminController.getCommerceTypeById,
);

/**
 * @openapi
 * /api/admin/commerce-types:
 *   post:
 *     tags:
 *       - Commerce Types
 *     summary: Create a commerce type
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
 *               - icon
 *             properties:
 *               name:
 *                 type: string
 *                 example: Restaurant
 *               description:
 *                 type: string
 *                 example: Prepared meals
 *               isActive:
 *                 type: boolean
 *                 example: true
 *               icon:
 *                 type: string
 *                 format: binary
 *                 description: JPEG, PNG, or WEBP image up to 5 MB
 *     responses:
 *       201:
 *         description: Commerce type created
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
 *                 icon:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *                 commercesCount:
 *                   type: integer
 *             example:
 *               id: 64b000000000000000000003
 *               name: Restaurant
 *               description: Prepared meals
 *               icon: /uploads/commerce-types/restaurant.png
 *               isActive: true
 *               commercesCount: 0
 *       400:
 *         description: Validation failed or icon missing
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       409:
 *         description: Commerce type name already exists
 */
router.post(
  "/commerce-types",
  uploadCommerceTypeIcon,
  createCommerceTypeValidator,
  validateRequest,
  adminController.createCommerceType,
);

/**
 * @openapi
 * /api/admin/commerce-types/{id}:
 *   put:
 *     tags:
 *       - Commerce Types
 *     summary: Update a commerce type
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
 *             properties:
 *               name:
 *                 type: string
 *                 example: Restaurant
 *               description:
 *                 type: string
 *                 example: Prepared meals
 *               isActive:
 *                 type: boolean
 *                 example: true
 *               icon:
 *                 type: string
 *                 format: binary
 *                 description: Optional JPEG, PNG, or WEBP image up to 5 MB
 *     responses:
 *       200:
 *         description: Commerce type updated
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
 *                 icon:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *                 commercesCount:
 *                   type: integer
 *             example:
 *               id: 64b000000000000000000003
 *               name: Restaurant
 *               description: Prepared meals
 *               icon: /uploads/commerce-types/restaurant.png
 *               isActive: true
 *               commercesCount: 8
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Commerce type not found
 *       409:
 *         description: Commerce type name already exists
 */
router.put(
  "/commerce-types/:id",
  uploadCommerceTypeIcon,
  updateCommerceTypeValidator,
  validateRequest,
  adminController.updateCommerceType,
);

/**
 * @openapi
 * /api/admin/commerce-types/{id}:
 *   delete:
 *     tags:
 *       - Commerce Types
 *     summary: Delete a commerce type and cascade delete all associated data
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
 *         description: Commerce type deleted in cascade
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Commerce type not found
 */
router.delete(
  "/commerce-types/:id",
  objectIdParamValidator,
  validateRequest,
  adminController.deleteCommerceType,
);

export default router;
