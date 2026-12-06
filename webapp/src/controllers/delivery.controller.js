import BaseController from "./base.controller.js";
import * as deliveryService from "../services/delivery.service.js";

class DeliveryController extends BaseController {
  home = async (req, res, next) => {
    try {
      return res.render("delivery/home", {
        title: "Mis entregas · AppCenar",
        orders: await deliveryService.listOrders(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  orderDetail = async (req, res, next) => {
    try {
      return res.render("delivery/order-detail", {
        title: "Detalle de entrega · AppCenar",
        order: await deliveryService.getOrder(
          req.session.user,
          req.params.orderId,
        ),
      });
    } catch (error) {
      return next(error);
    }
  };

  completeOrder = async (req, res, next) => {
    try {
      await deliveryService.completeOrder(req.session.user, req.params.orderId);
      this.setFlash(req, {
        message:
          "Pedido completado. Ya estás disponible para una nueva entrega.",
      });
      return res.redirect(`/delivery/orders/${req.params.orderId}`);
    } catch (error) {
      this.setFlash(req, { error: error.message });
      return res.redirect(`/delivery/orders/${req.params.orderId}`);
    }
  };

  profile = async (req, res, next) => {
    try {
      return res.render("delivery/profile", {
        title: "Mi perfil · AppCenar",
        profile: await deliveryService.getProfile(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  updateProfile = async (req, res, next) => {
    const renderProfileErrors = (errors) =>
      res.status(400).render("delivery/profile", {
        title: "Mi perfil · AppCenar",
        profile: { ...req.body },
        errors,
      });

    try {
      if (req.validationErrors?.length) {
        return renderProfileErrors(req.validationErrors);
      }
      await deliveryService.updateProfile(req.session.user, req.body, req.file);
      this.setFlash(req, { message: "Perfil actualizado correctamente." });
      return res.redirect("/delivery/profile");
    } catch (error) {
      return renderProfileErrors(
        this.extractValidationErrors(error) || [error.message],
      );
    }
  };
}

export default new DeliveryController();
