import { Router } from "express";
import adminController from "../controllers/admin.controller.js";
import { requireRole } from "../middlewares/auth.js";
import { createSingleImageUpload } from "../middlewares/upload.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import {
  commerceTypeValidator,
  configurationItbisValidator,
  createAdminValidator,
  updateAdminValidator,
} from "../validators/admin.validator.js";

const router = Router();
const uploadCommerceTypeIcon = createSingleImageUpload("commerce-types", "icon");

router.use(requireRole(USER_ROLES.ADMIN));

router.get("/", adminController.dashboard);

router.get("/clients", adminController.clients);
router.post("/clients/:id/toggle-status", adminController.toggleClientStatus);

router.get("/deliveries", adminController.deliveries);
router.post(
  "/deliveries/:id/toggle-status",
  adminController.toggleDeliveryStatus,
);

router.get("/commerces", adminController.commerces);
router.post("/commerces/:id/toggle-status", adminController.toggleCommerceStatus);

router.get("/configuration", adminController.configuration);
router.get("/configuration/edit", adminController.editConfigurationForm);
router.post(
  "/configuration/edit",
  configurationItbisValidator,
  validateRequest,
  adminController.editConfiguration,
);

router.get("/admins", adminController.admins);
router.get("/admins/create", adminController.createAdminForm);
router.post(
  "/admins/create",
  createAdminValidator,
  validateRequest,
  adminController.createAdmin,
);
router.get("/admins/:id/edit", adminController.editAdminForm);
router.post(
  "/admins/:id/edit",
  updateAdminValidator,
  validateRequest,
  adminController.editAdmin,
);
router.get(
  "/admins/:id/toggle-status",
  adminController.confirmToggleAdminStatus,
);
router.post("/admins/:id/toggle-status", adminController.toggleAdminStatus);

router.get("/commerce-types", adminController.commerceTypes);
router.get("/commerce-types/create", adminController.createCommerceTypeForm);
router.post(
  "/commerce-types/create",
  uploadCommerceTypeIcon,
  commerceTypeValidator,
  validateRequest,
  adminController.createCommerceType,
);
router.get("/commerce-types/:id/edit", adminController.editCommerceTypeForm);
router.post(
  "/commerce-types/:id/edit",
  uploadCommerceTypeIcon,
  commerceTypeValidator,
  validateRequest,
  adminController.editCommerceType,
);
router.get(
  "/commerce-types/:id/delete",
  adminController.confirmDeleteCommerceType,
);
router.post("/commerce-types/:id/delete", adminController.deleteCommerceType);

export default router;
