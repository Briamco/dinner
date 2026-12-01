import { Router } from "express";
import authController from "../controllers/auth.controller.js";
import { requireGuest } from "../middlewares/auth.js";
import { createSingleImageUpload } from "../middlewares/upload.js";
import { validateRequest } from "../middlewares/validate.js";
import {
  forgotPasswordValidator,
  loginValidator,
  registerCommerceValidator,
  registerUserValidator,
  resetPasswordValidator,
} from "../validators/auth.validator.js";

const router = Router();

router.get("/login", requireGuest, authController.showLogin);
router.post("/login",  requireGuest, loginValidator,validateRequest,  authController.login,
);

router.get("/register", requireGuest, authController.showRegister);
router.post("/register",requireGuest,
  createSingleImageUpload("profiles", "profileImage"),registerUserValidator,validateRequest,authController.register,
);

router.get("/register-commerce",requireGuest,authController.showRegisterCommerce,
);
router.post("/register-commerce",requireGuest,
  createSingleImageUpload("commerces", "logo"),registerCommerceValidator,validateRequest,authController.registerCommerce,
);

router.get("/activate/:token", authController.activateAccount);

router.get("/forgot-password", requireGuest, authController.showForgotPassword);
router.post("/forgot-password",requireGuest,forgotPasswordValidator,validateRequest,authController.forgotPassword,
);

router.get("/reset-password/:token",requireGuest, authController.showResetPassword,
);
router.post("/reset-password/:token",requireGuest,resetPasswordValidator,validateRequest,authController.resetPassword,
);

router.post("/logout", authController.logout);
router.get("/logout", authController.logout);

export default router;
