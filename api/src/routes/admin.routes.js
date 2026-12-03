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
 *               lastName:
 *                 type: string
 *               cedula:
 *                 type: string
 *               userName:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               password:
 *                 type: string
 *               confirmPassword:
 *                 type: string
 *     responses:
 *       201:
 *         description: Administrator created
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
 *               lastName:
 *                 type: string
 *               cedula:
 *                 type: string
 *               userName:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               password:
 *                 type: string
 *               confirmPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Administrator updated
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
 *     responses:
 *       200:
 *         description: User status updated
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
 *               description:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *               icon:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Commerce type created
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
 *               description:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *               icon:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Commerce type updated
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
