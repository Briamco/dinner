import { Router } from "express";
import deliveryController from "../controllers/delivery.controller.js";
import { requireRole } from "../middlewares/auth.js";
import { createSingleImageUpload } from "../middlewares/upload.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import { deliveryProfileValidator } from "../validators/commerce.validator.js";

const router = Router();
router.use(requireRole(USER_ROLES.DELIVERY));
router.get("/", deliveryController.home);
router.get("/orders/:orderId", deliveryController.orderDetail);
router.post("/orders/:orderId/complete", deliveryController.completeOrder);
router.get("/profile", deliveryController.profile);
router.post("/profile", createSingleImageUpload("profiles", "profileImage"), deliveryProfileValidator, validateRequest, deliveryController.updateProfile);
export default router;
