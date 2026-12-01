import BaseController from "./base.controller.js";
import * as adminService from "../services/admin.service.js";
import { cleanupRequestFiles } from "../middlewares/upload.js";
import AppError from "../utils/AppError.js";
import { USER_ROLES } from "../utils/constants.js";
import { assertUserCanBeModified } from "../services/businessRules.service.js";

class AdminController extends BaseController {
  dashboard = async (req, res, next) => {
    try {
      const metrics = await adminService.getDashboardMetrics();
      return res.render("admin/dashboard", {
        title: "Panel de Administración · AppCenar",
        metrics,
      });
    } catch (error) {
      return next(error);
    }
  };

  clients = async (req, res, next) => {
    try {
      const clients = await adminService.listClients();
      return res.render("admin/clients", {
        title: "Clientes · Administración",
        clients,
      });
    } catch (error) {
      return next(error);
    }
  };

  toggleClientStatus = async (req, res, next) => {
    return this.#handleToggleUserStatus(
      req,
      res,
      next,
      USER_ROLES.CLIENT,
      "/admin/clients",
      "Cliente",
    );
  };

  deliveries = async (req, res, next) => {
    try {
      const deliveries = await adminService.listDeliveries();
      return res.render("admin/deliveries", {
        title: "Deliveries · Administración",
        deliveries,
      });
    } catch (error) {
      return next(error);
    }
  };

  toggleDeliveryStatus = async (req, res, next) => {
    return this.#handleToggleUserStatus(
      req,
      res,
      next,
      USER_ROLES.DELIVERY,
      "/admin/deliveries",
      "Delivery",
    );
  };

  commerces = async (req, res, next) => {
    try {
      const commerces = await adminService.listCommerces();
      return res.render("admin/commerces", {
        title: "Comercios · Administración",
        commerces,
      });
    } catch (error) {
      return next(error);
    }
  };

  toggleCommerceStatus = async (req, res, next) => {
    return this.#handleToggleUserStatus(
      req,
      res,
      next,
      USER_ROLES.COMMERCE,
      "/admin/commerces",
      "Comercio",
    );
  };

  #handleToggleUserStatus = async (
    req,
    res,
    next,
    expectedRole,
    redirectPath,
    entityLabel,
  ) => {
    try {
      const updated = await adminService.toggleUserStatus(
        req.params.id,
        expectedRole,
        req.session?.user?.id,
      );
      const stateText = updated.isActive ? "activado" : "inactivado";
      this.setFlash(req, {
        message: `${entityLabel} ${stateText} correctamente.`,
      });
      return res.redirect(redirectPath);
    } catch (error) {
      if (error instanceof AppError) {
        this.setFlash(req, { error: error.message });
        return res.redirect(redirectPath);
      }
      return next(error);
    }
  };

  configuration = async (req, res, next) => {
    try {
      const configuration = await adminService.getItbisConfiguration();
      return res.render("admin/configuration", {
        title: "Configuración · Administración",
        configuration,
      });
    } catch (error) {
      return next(error);
    }
  };

  editConfigurationForm = async (req, res, next) => {
    try {
      const configuration = await adminService.getItbisConfiguration();
      return res.render("admin/configuration-edit", {
        title: "Editar ITBIS · Administración",
        configuration,
        old: { value: configuration.value },
      });
    } catch (error) {
      return next(error);
    }
  };

  editConfiguration = async (req, res, next) => {
    try {
      if (req.validationErrors?.length) {
        const configuration = await adminService.getItbisConfiguration();
        return res.status(400).render("admin/configuration-edit", {
          title: "Editar ITBIS · Administración",
          configuration,
          errors: req.validationErrors,
          old: req.body,
        });
      }

      await adminService.updateItbisConfiguration(req.body.value);
      this.setFlash(req, { message: "ITBIS actualizado correctamente." });
      return res.redirect("/admin/configuration");
    } catch (error) {
      const errors = this.extractValidationErrors(error);
      if (errors) {
        const configuration = await adminService.getItbisConfiguration();
        return res.status(400).render("admin/configuration-edit", {
          title: "Editar ITBIS · Administración",
          configuration,
          errors,
          old: req.body,
        });
      }
      return next(error);
    }
  };

  admins = async (req, res, next) => {
    try {
      const admins = await adminService.listAdmins(req.session?.user?.id);
      return res.render("admin/admins", {
        title: "Administradores · Administración",
        admins,
      });
    } catch (error) {
      return next(error);
    }
  };

  createAdminForm = (req, res) => {
    return res.render("admin/admin-form", {
      title: "Crear administrador · Administración",
      isEdit: false,
      actionUrl: "/admin/admins/create",
      old: {},
    });
  };

  createAdmin = async (req, res, next) => {
    try {
      if (req.validationErrors?.length) {
        return res.status(400).render("admin/admin-form", {
          title: "Crear administrador · Administración",
          isEdit: false,
          actionUrl: "/admin/admins/create",
          errors: req.validationErrors,
          old: req.body,
        });
      }

      await adminService.createAdmin(req.body);
      this.setFlash(req, { message: "Administrador creado correctamente." });
      return res.redirect("/admin/admins");
    } catch (error) {
      const errors = this.extractValidationErrors(error);
      if (errors) {
        return res.status(400).render("admin/admin-form", {
          title: "Crear administrador · Administración",
          isEdit: false,
          actionUrl: "/admin/admins/create",
          errors,
          old: req.body,
        });
      }
      return next(error);
    }
  };

  editAdminForm = async (req, res, next) => {
    try {
      const admin = await adminService.getAdminById(req.params.id);
      if (!admin) {
        return this.notFound(res, {
          message: "Administrador no encontrado.",
          backPath: "/admin/admins",
        });
      }

      try {
        assertUserCanBeModified(admin, req.session?.user?.id);
      } catch (error) {
        this.setFlash(req, { error: error.message });
        return res.redirect("/admin/admins");
      }

      return res.render("admin/admin-form", {
        title: "Editar administrador · Administración",
        isEdit: true,
        admin,
        actionUrl: `/admin/admins/${admin.id}/edit`,
        old: admin,
      });
    } catch (error) {
      return next(error);
    }
  };

  editAdmin = async (req, res, next) => {
    try {
      const existing = await adminService.getAdminById(req.params.id);
      if (!existing) {
        return this.notFound(res, {
          message: "Administrador no encontrado.",
          backPath: "/admin/admins",
        });
      }

      assertUserCanBeModified(existing, req.session?.user?.id);

      if (req.validationErrors?.length) {
        return res.status(400).render("admin/admin-form", {
          title: "Editar administrador · Administración",
          isEdit: true,
          admin: existing,
          actionUrl: `/admin/admins/${existing.id}/edit`,
          errors: req.validationErrors,
          old: req.body,
        });
      }

      await adminService.updateAdmin(
        req.params.id,
        req.body,
        req.session?.user?.id,
      );
      this.setFlash(req, { message: "Administrador actualizado correctamente." });
      return res.redirect("/admin/admins");
    } catch (error) {
      if (error instanceof AppError) {
        this.setFlash(req, { error: error.message });
        return res.redirect("/admin/admins");
      }
      const errors = this.extractValidationErrors(error);
      if (errors) {
        return res.status(400).render("admin/admin-form", {
          title: "Editar administrador · Administración",
          isEdit: true,
          admin: { id: req.params.id },
          actionUrl: `/admin/admins/${req.params.id}/edit`,
          errors,
          old: req.body,
        });
      }
      return next(error);
    }
  };

  confirmToggleAdminStatus = async (req, res, next) => {
    try {
      const admin = await adminService.getAdminById(req.params.id);
      if (!admin) {
        return this.notFound(res, {
          message: "Administrador no encontrado.",
          backPath: "/admin/admins",
        });
      }

      try {
        assertUserCanBeModified(admin, req.session?.user?.id);
      } catch (error) {
        this.setFlash(req, { error: error.message });
        return res.redirect("/admin/admins");
      }

      return res.render("admin/admin-status-confirm", {
        title: "Confirmar cambio de estado · Administración",
        admin,
        actionLabel: admin.isActive ? "inactivar" : "activar",
      });
    } catch (error) {
      return next(error);
    }
  };

  toggleAdminStatus = async (req, res, next) => {
    return this.#handleToggleUserStatus(
      req,
      res,
      next,
      USER_ROLES.ADMIN,
      "/admin/admins",
      "Administrador",
    );
  };

  commerceTypes = async (req, res, next) => {
    try {
      const commerceTypes = await adminService.listCommerceTypes();
      return res.render("admin/commerce-types", {
        title: "Tipos de comercio · Administración",
        commerceTypes,
      });
    } catch (error) {
      return next(error);
    }
  };

  createCommerceTypeForm = (req, res) => {
    return res.render("admin/commerce-type-form", {
      title: "Crear tipo de comercio · Administración",
      isEdit: false,
      actionUrl: "/admin/commerce-types/create",
      old: {},
    });
  };

  createCommerceType = async (req, res, next) => {
    try {
      const errors = [...(req.validationErrors || [])];
      if (!req.file && !req.uploadError) {
        errors.push("El ícono del tipo de comercio es requerido.");
      }

      if (errors.length > 0) {
        cleanupRequestFiles(req);
        return res.status(400).render("admin/commerce-type-form", {
          title: "Crear tipo de comercio · Administración",
          isEdit: false,
          actionUrl: "/admin/commerce-types/create",
          errors: [...new Set(errors)],
          old: req.body,
        });
      }

      await adminService.createCommerceType(req.body, req.file);
      this.setFlash(req, {
        message: "Tipo de comercio creado correctamente.",
      });
      return res.redirect("/admin/commerce-types");
    } catch (error) {
      cleanupRequestFiles(req);
      const errors = this.extractValidationErrors(error);
      if (errors) {
        return res.status(400).render("admin/commerce-type-form", {
          title: "Crear tipo de comercio · Administración",
          isEdit: false,
          actionUrl: "/admin/commerce-types/create",
          errors,
          old: req.body,
        });
      }
      return next(error);
    }
  };

  editCommerceTypeForm = async (req, res, next) => {
    try {
      const commerceType = await adminService.getCommerceTypeById(req.params.id);
      if (!commerceType) {
        return this.notFound(res, {
          message: "Tipo de comercio no encontrado.",
          backPath: "/admin/commerce-types",
        });
      }

      return res.render("admin/commerce-type-form", {
        title: "Editar tipo de comercio · Administración",
        isEdit: true,
        commerceType,
        actionUrl: `/admin/commerce-types/${commerceType.id}/edit`,
        old: commerceType,
      });
    } catch (error) {
      return next(error);
    }
  };

  editCommerceType = async (req, res, next) => {
    try {
      const existing = await adminService.getCommerceTypeById(req.params.id);
      if (!existing) {
        cleanupRequestFiles(req);
        return this.notFound(res, {
          message: "Tipo de comercio no encontrado.",
          backPath: "/admin/commerce-types",
        });
      }

      if (req.validationErrors?.length) {
        return res.status(400).render("admin/commerce-type-form", {
          title: "Editar tipo de comercio · Administración",
          isEdit: true,
          commerceType: existing,
          actionUrl: `/admin/commerce-types/${existing.id}/edit`,
          errors: req.validationErrors,
          old: req.body,
        });
      }

      await adminService.updateCommerceType(req.params.id, req.body, req.file);
      this.setFlash(req, {
        message: "Tipo de comercio actualizado correctamente.",
      });
      return res.redirect("/admin/commerce-types");
    } catch (error) {
      cleanupRequestFiles(req);
      const errors = this.extractValidationErrors(error);
      if (errors) {
        const existing = await adminService.getCommerceTypeById(req.params.id);
        return res.status(400).render("admin/commerce-type-form", {
          title: "Editar tipo de comercio · Administración",
          isEdit: true,
          commerceType: existing || { id: req.params.id },
          actionUrl: `/admin/commerce-types/${req.params.id}/edit`,
          errors,
          old: req.body,
        });
      }
      return next(error);
    }
  };

  confirmDeleteCommerceType = async (req, res, next) => {
    try {
      const commerceType = await adminService.getCommerceTypeById(req.params.id);
      if (!commerceType) {
        return this.notFound(res, {
          message: "Tipo de comercio no encontrado.",
          backPath: "/admin/commerce-types",
        });
      }

      return res.render("admin/commerce-type-delete", {
        title: "Eliminar tipo de comercio · Administración",
        commerceType,
      });
    } catch (error) {
      return next(error);
    }
  };

  deleteCommerceType = async (req, res, next) => {
    try {
      const result = await adminService.deleteCommerceType(req.params.id);
      const count = result.deletedCounts?.commerces || 0;
      this.setFlash(req, {
        message: `Tipo de comercio eliminado junto con ${count} comercio(s) asociado(s).`,
      });
      return res.redirect("/admin/commerce-types");
    } catch (error) {
      if (error instanceof AppError) {
        this.setFlash(req, { error: error.message });
        return res.redirect("/admin/commerce-types");
      }
      return next(error);
    }
  };
}

export default new AdminController();
