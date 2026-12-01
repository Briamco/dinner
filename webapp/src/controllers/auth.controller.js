import { sessionConfig } from "../config/env.js";
import { getRoleHomePath } from "../middlewares/auth.js";
import { cleanupRequestFiles, toWebUploadPath } from "../middlewares/upload.js";
import CommerceType from "../models/commerceType.model.js";
import * as authService from "../services/auth.service.js";
import { USER_ROLES } from "../utils/constants.js";
import { buildSelectOptions } from "../utils/validation.js";
import BaseController from "./base.controller.js";

const REGISTER_ROLES = [
  { value: USER_ROLES.CLIENT, label: "Cliente" },
  { value: USER_ROLES.DELIVERY, label: "Delivery" },
];

class AuthController extends BaseController {
  showLogin = (_req, res) => {
    return res.render("auth/login", {
      title: "Iniciar sesión · AppCenar",
    });
  };

  login = async (req, res, next) => {
    try {
      const { identifier = "", password = "" } = req.body || {};

      if (req.validationErrors?.length > 0) {
        return res.status(400).render("auth/login", {
          title: "Iniciar sesión · AppCenar",
          errors: req.validationErrors,
          old: { identifier },
        });
      }

      const result = await authService.authenticateUser({
        identifier,
        password,
      });

      if (!result.ok) {
        return res.status(401).render("auth/login", {
          title: "Iniciar sesión · AppCenar",
          errors: [result.error],
          old: { identifier },
        });
      }

      req.session.user = result.user;
      return req.session.save((err) => {
        if (err) return next(err);
        return res.redirect(getRoleHomePath(result.user.role));
      });
    } catch (error) {
      return next(error);
    }
  };

  showRegister = (_req, res) => {
    return res.render("auth/register", {
      title: "Registro Cliente / Delivery · AppCenar",
      roleOptions: buildSelectOptions(REGISTER_ROLES, ""),
    });
  };

  register = async (req, res, next) => {
    const old = {
      firstName: req.body?.firstName || "",
      lastName: req.body?.lastName || "",
      phone: req.body?.phone || "",
      email: req.body?.email || "",
      userName: req.body?.userName || "",
      role: req.body?.role || "",
    };

    const renderWithErrors = (errors, status = 400) =>
      res.status(status).render("auth/register", {
        title: "Registro Cliente / Delivery · AppCenar",
        errors,
        old,
        roleOptions: buildSelectOptions(REGISTER_ROLES, old.role),
      });

    try {
      if (req.validationErrors?.length > 0) {
        return renderWithErrors(req.validationErrors);
      }

      const profileImage = req.file
        ? toWebUploadPath("profiles", req.file.filename)
        : null;

      await authService.registerClientOrDelivery({
        firstName: old.firstName,
        lastName: old.lastName,
        phone: old.phone,
        email: old.email,
        userName: old.userName,
        role: old.role,
        password: req.body.password,
        profileImage,
      });

      this.setFlash(req, {
        message:
          "Cuenta creada exitosamente. Revise su correo para activar su cuenta.",
      });
      return res.redirect("/auth/login");
    } catch (error) {
      cleanupRequestFiles(req);
      const validationErrors = this.extractValidationErrors(error);
      if (validationErrors) {
        return renderWithErrors(validationErrors);
      }
      return next(error);
    }
  };

  showRegisterCommerce = async (_req, res, next) => {
    try {
      const commerceTypes = await CommerceType.find().sort({ name: 1 }).lean();
      const commerceTypeOptions = buildSelectOptions(
        commerceTypes.map((type) => ({
          value: String(type._id),
          label: type.name,
        })),
        "",
      );

      return res.render("auth/register-commerce", {
        title: "Registro de Comercio · AppCenar",
        commerceTypeOptions,
      });
    } catch (error) {
      return next(error);
    }
  };

  registerCommerce = async (req, res, next) => {
    const old = {
      name: req.body?.name || "",
      phone: req.body?.phone || "",
      email: req.body?.email || "",
      openingTime: req.body?.openingTime || "",
      closingTime: req.body?.closingTime || "",
      commerceTypeId: req.body?.commerceTypeId || "",
    };

    const renderWithErrors = async (errors, status = 400) => {
      const commerceTypes = await CommerceType.find().sort({ name: 1 }).lean();
      const commerceTypeOptions = buildSelectOptions(
        commerceTypes.map((type) => ({
          value: String(type._id),
          label: type.name,
        })),
        old.commerceTypeId,
      );

      return res.status(status).render("auth/register-commerce", {
        title: "Registro de Comercio · AppCenar",
        errors,
        old,
        commerceTypeOptions,
      });
    };

    try {
      const errors = [...(req.validationErrors || [])];
      if (!req.file && !req.uploadError) {
        errors.push("El logo del comercio es requerido.");
      }

      if (errors.length > 0) {
        cleanupRequestFiles(req);
        return await renderWithErrors([...new Set(errors)]);
      }

      const logo = toWebUploadPath("commerces", req.file.filename);
      await authService.registerCommerce({
        name: old.name,
        phone: old.phone,
        email: old.email,
        openingTime: old.openingTime,
        closingTime: old.closingTime,
        commerceTypeId: old.commerceTypeId,
        password: req.body.password,
        logo,
      });

      this.setFlash(req, {
        message:
          "Comercio registrado exitosamente. Revise su correo para activar su cuenta.",
      });
      return res.redirect("/auth/login");
    } catch (error) {
      cleanupRequestFiles(req);
      const validationErrors = this.extractValidationErrors(error);
      if (validationErrors) {
        return await renderWithErrors(validationErrors);
      }
      return next(error);
    }
  };

  activateAccount = async (req, res, next) => {
    try {
      const result = await authService.activateAccountByToken(req.params.token);
      return res.status(result.ok ? 200 : 400).render("auth/activate", {
        title: "Activación de cuenta · AppCenar",
        success: result.ok,
        statusMessage: result.ok
          ? "Tu cuenta ha sido activada correctamente. Ya puedes iniciar sesión."
          : result.error,
      });
    } catch (error) {
      return next(error);
    }
  };

  showForgotPassword = (_req, res) => {
    return res.render("auth/forgot-password", {
      title: "Restablecer contraseña · AppCenar",
    });
  };

  forgotPassword = async (req, res, next) => {
    try {
      const { identifier = "" } = req.body || {};

      if (req.validationErrors?.length > 0) {
        return res.status(400).render("auth/forgot-password", {
          title: "Restablecer contraseña · AppCenar",
          errors: req.validationErrors,
          old: { identifier },
        });
      }

      await authService.requestPasswordReset(identifier);

      this.setFlash(req, {
        message:
          "Si el correo o usuario existe en el sistema, recibirás un enlace para restablecer tu contraseña.",
      });
      return res.redirect("/auth/login");
    } catch (error) {
      return next(error);
    }
  };

  showResetPassword = async (req, res, next) => {
    try {
      const user = await authService.verifyResetPasswordToken(req.params.token);

      if (!user) {
        return res.status(400).render("auth/reset-password", {
          title: "Nueva contraseña · AppCenar",
          invalidToken: true,
          tokenError:
            "El enlace de restablecimiento es inválido o ha expirado.",
        });
      }

      return res.render("auth/reset-password", {
        title: "Nueva contraseña · AppCenar",
        token: req.params.token,
      });
    } catch (error) {
      return next(error);
    }
  };

  resetPassword = async (req, res, next) => {
    try {
      if (req.validationErrors?.length > 0) {
        return res.status(400).render("auth/reset-password", {
          title: "Nueva contraseña · AppCenar",
          token: req.params.token,
          errors: req.validationErrors,
        });
      }

      const result = await authService.resetPasswordWithToken(
        req.params.token,
        req.body.password,
      );

      if (!result.ok) {
        return res.status(400).render("auth/reset-password", {
          title: "Nueva contraseña · AppCenar",
          invalidToken: true,
          tokenError: result.error,
        });
      }

      this.setFlash(req, {
        message:
          "Contraseña restablecida correctamente. Ya puedes iniciar sesión.",
      });
      return res.redirect("/auth/login");
    } catch (error) {
      return next(error);
    }
  };

  logout = (req, res, next) => {
    if (!req.session) {
      res.clearCookie(sessionConfig.cookieName);
      return res.redirect("/auth/login");
    }

    return req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie(sessionConfig.cookieName);
      return res.redirect("/auth/login");
    });
  };
}

export default new AuthController();
