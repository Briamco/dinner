import { Router } from "express";
import clientController from "../controllers/client.controller.js";
import { requireRole } from "../middlewares/auth.js";
import { validateRequest } from "../middlewares/validate.js";
import { USER_ROLES } from "../utils/constants.js";
import { addressIdValidator, commerceIdValidator, commerceTypeIdValidator, productIdValidator, searchValidator } from "../validators/client.validator.js";

const router = Router();
router.use(requireRole(USER_ROLES.CLIENT));

router.get("/", clientController.home);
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
