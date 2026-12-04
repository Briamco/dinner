import { Router } from "express";
import clientController from "../controllers/client.controller.js";
import { requireRole } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import { addressBodyValidator, addressParamValidator, addressIdValidator, commerceIdValidator, commerceTypeIdValidator, productIdValidator, profileBodyValidator, searchValidator } from "../validators/client.validator.js";
import { createSingleImageUpload } from "../middlewares/upload.js";

const router = Router();
router.use(requireRole(USER_ROLES.CLIENT));

router.get("/", clientController.home);
router.get("/profile", clientController.profile);
router.post("/profile", createSingleImageUpload("profiles", "profileImage"), profileBodyValidator, validateRequest, clientController.updateProfile);
router.get("/orders", clientController.orders);
router.get("/orders/:orderId", clientController.orderDetail);
router.get("/addresses", clientController.addresses);
router.get("/addresses/new", clientController.newAddress);
router.post("/addresses", addressBodyValidator, validateRequest, clientController.createAddress);
router.get("/addresses/:addressId/edit", addressParamValidator, validateRequest, clientController.editAddress);
router.post("/addresses/:addressId", addressParamValidator, addressBodyValidator, validateRequest, clientController.updateAddress);
router.get("/addresses/:addressId/delete", addressParamValidator, validateRequest, clientController.confirmDeleteAddress);
router.post("/addresses/:addressId/delete", addressParamValidator, validateRequest, clientController.deleteAddress);
router.get("/favorites", clientController.favorites);
router.post("/favorites/:commerceId/remove", commerceIdValidator, validateRequest, clientController.removeFavorite);
router.get("/checkout/:commerceId", commerceIdValidator, validateRequest, clientController.checkout);
router.post("/checkout/:commerceId", commerceIdValidator, addressIdValidator, validateRequest, clientController.createOrder);
router.get("/commerces/:commerceTypeId", commerceTypeIdValidator, searchValidator, validateRequest, clientController.commerces);
router.post(
  "/commerces/:commerceTypeId/favorite/:commerceId",
  commerceTypeIdValidator,
  commerceIdValidator,
  validateRequest,
  clientController.toggleFavorite,
);
router.get("/:commerceId/catalog", commerceIdValidator, validateRequest, clientController.catalog);
router.post("/:commerceId/cart/add", commerceIdValidator, productIdValidator, validateRequest, clientController.addToCart);
router.post(
  "/:commerceId/cart/remove",
  commerceIdValidator,
  productIdValidator,
  validateRequest,
  clientController.removeFromCart,
);

export default router;
