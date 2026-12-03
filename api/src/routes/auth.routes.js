import { Router } from "express";
import authController from "../controllers/auth.controller.js";
import { createSingleImageUpload } from "../middlewares/upload.js";
import { validateRequest } from "../middlewares/validate.js";
import {
  confirmEmailValidator,
  forgotPasswordValidator,
  loginValidator,
  registerClientOrDeliveryValidator,
  registerCommerceValidator,
  resetPasswordValidator,
} from "../validators/auth.validator.js";

const router = Router();
const uploadProfileImage = createSingleImageUpload("profiles", "profileImage");
const uploadCommerceLogo = createSingleImageUpload("commerces", "logo");

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Authenticate user and issue JWT token
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userNameOrEmail
 *               - password
 *             properties:
 *               userNameOrEmail:
 *                 type: string
 *                 example: admin@test.com
 *               password:
 *                 type: string
 *                 example: P@ssw0rd!
 *     responses:
 *       200:
 *         description: Authentication successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                 expiresAt:
 *                   type: string
 *                   format: date-time
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     userName:
 *                       type: string
 *                     email:
 *                       type: string
 *                     role:
 *                       type: string
 *                       enum: [Admin, Client, Delivery, Commerce]
 *             example:
 *               token: jwt-access-token
 *               expiresAt: "2026-12-04T14:00:00.000Z"
 *               user:
 *                 id: 64b000000000000000000001
 *                 userName: sample.admin
 *                 email: admin@example.com
 *                 role: Admin
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ValidationErrorResponse"
 *       401:
 *         description: Invalid credentials or inactive account
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.post(
  "/login",
  loginValidator,
  validateRequest,
  authController.login,
);

/**
 * @openapi
 * /api/auth/register-client:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Register a new client account
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - userName
 *               - email
 *               - password
 *               - confirmPassword
 *               - phone
 *               - profileImage
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Alex
 *               lastName:
 *                 type: string
 *                 example: Rivera
 *               userName:
 *                 type: string
 *                 example: alex.rivera
 *               email:
 *                 type: string
 *                 format: email
 *                 example: alex@example.com
 *               password:
 *                 type: string
 *                 example: P@ssw0rd!
 *               confirmPassword:
 *                 type: string
 *                 example: P@ssw0rd!
 *               phone:
 *                 type: string
 *                 example: "8095550101"
 *               profileImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Client registered and activation email dispatched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     userName:
 *                       type: string
 *                     email:
 *                       type: string
 *                     role:
 *                       type: string
 *                     isActive:
 *                       type: boolean
 *             example:
 *               message: "Account created successfully. Please check your email to activate your account."
 *               user:
 *                 id: 64b000000000000000000001
 *                 userName: alex.rivera
 *                 email: alex@example.com
 *                 role: Client
 *                 isActive: false
 *       400:
 *         description: Validation failed or profile image missing
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/BadRequestResponse"
 *       409:
 *         description: Username or email already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.post(
  "/register-client",
  uploadProfileImage,
  registerClientOrDeliveryValidator,
  validateRequest,
  authController.registerClient,
);

/**
 * @openapi
 * /api/auth/register-delivery:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Register a new delivery account
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - userName
 *               - email
 *               - password
 *               - confirmPassword
 *               - phone
 *               - profileImage
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Jordan
 *               lastName:
 *                 type: string
 *                 example: Lee
 *               userName:
 *                 type: string
 *                 example: jordan.lee
 *               email:
 *                 type: string
 *                 format: email
 *                 example: jordan@example.com
 *               password:
 *                 type: string
 *                 example: P@ssw0rd!
 *               confirmPassword:
 *                 type: string
 *                 example: P@ssw0rd!
 *               phone:
 *                 type: string
 *                 example: "8095550102"
 *               profileImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Delivery registered and activation email dispatched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     userName:
 *                       type: string
 *                     email:
 *                       type: string
 *                     role:
 *                       type: string
 *                     isActive:
 *                       type: boolean
 *                     isAvailable:
 *                       type: boolean
 *             example:
 *               message: "Account created successfully. Please check your email to activate your account."
 *               user:
 *                 id: 64b000000000000000000002
 *                 userName: jordan.lee
 *                 email: jordan@example.com
 *                 role: Delivery
 *                 isActive: false
 *                 isAvailable: true
 *       400:
 *         description: Validation failed or profile image missing
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/BadRequestResponse"
 *       409:
 *         description: Username or email already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.post(
  "/register-delivery",
  uploadProfileImage,
  registerClientOrDeliveryValidator,
  validateRequest,
  authController.registerDelivery,
);

/**
 * @openapi
 * /api/auth/register-commerce:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Register a new commerce user and commerce profile
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - userName
 *               - email
 *               - password
 *               - confirmPassword
 *               - name
 *               - phone
 *               - openingTime
 *               - closingTime
 *               - commerceTypeId
 *               - logo
 *             properties:
 *               userName:
 *                 type: string
 *                 example: sample.restaurant
 *               email:
 *                 type: string
 *                 format: email
 *                 example: restaurant@example.com
 *               password:
 *                 type: string
 *                 example: P@ssw0rd!
 *               confirmPassword:
 *                 type: string
 *                 example: P@ssw0rd!
 *               name:
 *                 type: string
 *                 example: Sample Restaurant
 *               description:
 *                 type: string
 *                 example: Fresh meals prepared daily
 *               phone:
 *                 type: string
 *                 example: "8095550103"
 *               openingTime:
 *                 type: string
 *                 example: "08:00"
 *               closingTime:
 *                 type: string
 *                 example: "22:00"
 *               commerceTypeId:
 *                 type: string
 *                 example: 64b000000000000000000003
 *               logo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Commerce registered and activation email dispatched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 user:
 *                   type: object
 *                 commerce:
 *                   type: object
 *             example:
 *               message: "Commerce account created successfully. Please check your email to activate your account."
 *               user:
 *                 id: 64b000000000000000000004
 *                 userName: sample.restaurant
 *                 email: restaurant@example.com
 *                 role: Commerce
 *                 isActive: false
 *               commerce:
 *                 id: 64b000000000000000000005
 *                 name: Sample Restaurant
 *                 commerceTypeId: 64b000000000000000000003
 *       400:
 *         description: Validation failed, invalid commerce type, or logo missing
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/BadRequestResponse"
 *       409:
 *         description: Username or email already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.post(
  "/register-commerce",
  uploadCommerceLogo,
  registerCommerceValidator,
  validateRequest,
  authController.registerCommerce,
);

/**
 * @openapi
 * /api/auth/confirm-email:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Confirm and activate a user account using an activation token
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 example: activation-token-from-email
 *     responses:
 *       200:
 *         description: Account confirmed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/SuccessMessageResponse"
 *             example:
 *               message: "Account confirmed successfully. You can now log in."
 *       400:
 *         description: Validation failed, token expired, or token already used
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 *       404:
 *         description: Activation token not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.post(
  "/confirm-email",
  confirmEmailValidator,
  validateRequest,
  authController.confirmEmail,
);

/**
 * @openapi
 * /api/auth/forgot-password:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Request a password reset email
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userNameOrEmail
 *             properties:
 *               userNameOrEmail:
 *                 type: string
 *                 example: alex@example.com
 *     responses:
 *       200:
 *         description: Password reset request processed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/SuccessMessageResponse"
 *             example:
 *               message: "If an account matches that username or email, a password reset email has been sent."
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ValidationErrorResponse"
 */
router.post(
  "/forgot-password",
  forgotPasswordValidator,
  validateRequest,
  authController.forgotPassword,
);

/**
 * @openapi
 * /api/auth/reset-password:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Reset password using a valid reset token
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *               - confirmPassword
 *             properties:
 *               token:
 *                 type: string
 *                 example: password-reset-token-from-email
 *               password:
 *                 type: string
 *                 example: N3wP@ssw0rd!
 *               confirmPassword:
 *                 type: string
 *                 example: N3wP@ssw0rd!
 *     responses:
 *       200:
 *         description: Password reset successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/SuccessMessageResponse"
 *             example:
 *               message: "Password has been reset successfully."
 *       400:
 *         description: Validation failed or reset token expired
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 *       404:
 *         description: Reset password token not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.post(
  "/reset-password",
  resetPasswordValidator,
  validateRequest,
  authController.resetPassword,
);

export default router;
