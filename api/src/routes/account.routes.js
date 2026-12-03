import { Router } from "express";
import accountController from "../controllers/account.controller.js";
import { authenticateJwt } from "../middlewares/auth.js";
import { createSingleImageUpload } from "../middlewares/upload.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import { updateAccountValidator } from "../validators/account.validator.js";

const router = Router();
const uploadProfileImage = createSingleImageUpload("profiles", "profileImage");
const uploadCommerceLogo = createSingleImageUpload("commerces", "logo");

function uploadAccountAsset(req, res, next) {
  const middleware =
    req.user?.role === USER_ROLES.COMMERCE
      ? uploadCommerceLogo
      : uploadProfileImage;
  return middleware(req, res, next);
}

router.use(authenticateJwt);

/**
 * @openapi
 * /api/account/me:
 *   get:
 *     tags:
 *       - Account
 *     summary: Get the authenticated user's profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Authenticated user profile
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
 *                   format: email
 *                 phone:
 *                   type: string
 *                 profileImage:
 *                   type: string
 *                   nullable: true
 *                 role:
 *                   type: string
 *                   enum: [Admin, Client, Delivery, Commerce]
 *                 isActive:
 *                   type: boolean
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *             example:
 *               id: 64b000000000000000000001
 *               firstName: Alex
 *               lastName: Rivera
 *               userName: alex.rivera
 *               email: alex@example.com
 *               phone: "8095550101"
 *               profileImage: /uploads/profiles/alex.png
 *               role: Client
 *               isActive: true
 *               createdAt: "2026-12-03T14:00:00.000Z"
 *               updatedAt: "2026-12-03T14:00:00.000Z"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.get("/me", accountController.getMe);

/**
 * @openapi
 * /api/account/me:
 *   patch:
 *     tags:
 *       - Account
 *     summary: Update the authenticated user's profile according to role
 *     description: >
 *       Client, Delivery, and Admin users update firstName, lastName, phone, and optional profileImage.
 *       Commerce users update email, phone, openingTime, closingTime, and optional logo.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: Alex
 *               lastName:
 *                 type: string
 *                 example: Rivera
 *               email:
 *                 type: string
 *                 format: email
 *                 example: alex@example.com
 *               phone:
 *                 type: string
 *                 example: "8095550101"
 *               openingTime:
 *                 type: string
 *                 example: "08:00"
 *               closingTime:
 *                 type: string
 *                 example: "22:00"
 *               profileImage:
 *                 type: string
 *                 format: binary
 *               logo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Updated profile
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
 *                 role:
 *                   type: string
 *                 isActive:
 *                   type: boolean
 *             example:
 *               id: 64b000000000000000000001
 *               userName: alex.rivera
 *               email: alex@example.com
 *               role: Client
 *               isActive: true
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
 *         description: Default administrator cannot be modified
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 *       409:
 *         description: Email is already registered
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/ErrorResponse"
 */
router.patch(
  "/me",
  uploadAccountAsset,
  updateAccountValidator,
  validateRequest,
  accountController.updateMe,
);

export default router;
