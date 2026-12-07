import * as clientService from "../services/client.service.js";
import BaseController from "./base.controller.js";

class ClientController extends BaseController {
  home = async (_req, res, next) => {
    try {
      return res.render("client/home", {
        title: "Explora · AppCenar",
        commerceTypes: await clientService.listHomeData(),
      });
    } catch (error) {
      return next(error);
    }
  };

  commerces = async (req, res, next) => {
    try {
      const data = await clientService.listCommerces(
        req.params.commerceTypeId,
        req.query.search || "",
      );
      return res.render("client/commerces", {
        title: `${data.type.name} · AppCenar`,
        ...data,
        search: req.query.search || "",
      });
    } catch (error) {
      return next(error);
    }
  };

  catalog = async (req, res, next) => {
    try {
      const data = await clientService.getCatalog(
        req.params.commerceId,
        req.session.user,
      );
      const cart = clientService.normalizeCart(req.session.clientCart);
      const cartIds = new Set(
        cart.commerceId === req.params.commerceId
          ? cart.items.map((item) => String(item.productId))
          : [],
      );
      for (const category of data.categories)
        for (const product of category.products)
          product.inCart = cartIds.has(String(product._id));
      return res.render("client/catalog", {
        title: `${data.commerce.name} · AppCenar`,
        ...data,
        cart,
      });
    } catch (error) {
      return next(error);
    }
  };

  addToCart = async (req, res, next) => {
    try {
      const product = await clientService.getProductForCart(
        req.body.productId,
        req.params.commerceId,
      );
      const cart = clientService.normalizeCart(req.session.clientCart);
      if (cart.commerceId && cart.commerceId !== req.params.commerceId) {
        this.setFlash(req, {
          error: "Solo puedes pedir productos de un comercio a la vez.",
        });
      } else if (
        !cart.items.some(
          (item) => String(item.productId) === String(product._id),
        )
      ) {
        req.session.clientCart = {
          commerceId: req.params.commerceId,
          items: [
            ...cart.items,
            {
              productId: String(product._id),
              name: product.name,
              image: product.image,
              unitPrice: product.price,
            },
          ],
        };
      }
      return res.redirect(`/client/${req.params.commerceId}/catalog`);
    } catch (error) {
      return next(error);
    }
  };

  removeFromCart = (req, res) => {
    const cart = clientService.normalizeCart(req.session.clientCart);
    req.session.clientCart = {
      commerceId: cart.commerceId,
      items: cart.items.filter(
        (item) => String(item.productId) !== String(req.body.productId),
      ),
    };
    return res.redirect(`/client/${req.params.commerceId}/catalog`);
  };

  checkout = async (req, res, next) => {
    try {
      const cart = clientService.normalizeCart(req.session.clientCart);
      if (!cart.items.length || cart.commerceId !== req.params.commerceId)
        return res.redirect(`/client/${req.params.commerceId}/catalog`);
      const data = await clientService.getCheckoutData(
        req.params.commerceId,
        req.session.user,
        cart,
      );
      return res.render("client/checkout", {
        title: "Confirmar pedido · AppCenar",
        ...data,
        cart,
      });
    } catch (error) {
      return next(error);
    }
  };

  createOrder = async (req, res, next) => {
    try {
      const cart = clientService.normalizeCart(req.session.clientCart);
      await clientService.createOrder(
        req.session.user,
        cart,
        req.body.addressId,
      );
      delete req.session.clientCart;
      this.setFlash(req, {
        message:
          "Pedido creado correctamente. El comercio lo recibirá en estado pendiente.",
      });
      return res.redirect("/client");
    } catch (error) {
      const validationErrors = this.extractValidationErrors(error) || [
        error.message,
      ];
      const cart = clientService.normalizeCart(req.session.clientCart);
      const data = await clientService.getCheckoutData(
        req.params.commerceId,
        req.session.user,
        cart,
      );
      return res.status(400).render("client/checkout", {
        title: "Confirmar pedido · AppCenar",
        ...data,
        cart,
        errors: validationErrors,
      });
    }
  };

  profile = async (req, res, next) => {
    try {
      return res.render("client/profile", {
        title: "Mi perfil · AppCenar",
        profile: await clientService.getProfile(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  updateProfile = async (req, res, next) => {
    try {
      await clientService.updateProfile(req.session.user, req.body, req.file);
      this.setFlash(req, {
        message: "Tu perfil fue actualizado correctamente.",
      });
      return res.redirect("/client/profile");
    } catch (error) {
      return res
        .status(400)
        .render("client/profile", {
          title: "Mi perfil · AppCenar",
          profile: { ...req.body, profileImage: req.session.user.profileImage },
          errors: this.extractValidationErrors(error) || [error.message],
        });
    }
  };

  orders = async (req, res, next) => {
    try {
      return res.render("client/orders/index", {
        title: "Mis pedidos · AppCenar",
        orders: await clientService.listOrders(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  orderDetail = async (req, res, next) => {
    try {
      return res.render("client/orders/detail", {
        title: "Detalle del pedido · AppCenar",
        order: await clientService.getOrder(
          req.session.user,
          req.params.orderId,
        ),
      });
    } catch (error) {
      return next(error);
    }
  };

  addresses = async (req, res, next) => {
    try {
      return res.render("client/addresses/index", {
        title: "Mis direcciones · AppCenar",
        addresses: await clientService.listAddresses(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  newAddress = (_req, res) =>
    res.render("client/addresses/form", {
      title: "Nueva dirección · AppCenar",
      formTitle: "Nueva dirección",
      submitLabel: "Crear dirección",
      formAction: "/client/addresses",
    });

  createAddress = async (req, res, next) => {
    try {
      await clientService.createAddress(req.session.user, req.body);
      this.setFlash(req, { message: "Dirección creada correctamente." });
      return res.redirect("/client/addresses");
    } catch (error) {
      return res
        .status(400)
        .render("client/addresses/form", {
          title: "Nueva dirección · AppCenar",
          formTitle: "Nueva dirección",
          submitLabel: "Crear dirección",
          formAction: "/client/addresses",
          form: req.body,
          errors: this.extractValidationErrors(error) || [error.message],
        });
    }
  };

  editAddress = async (req, res, next) => {
    try {
      return res.render("client/addresses/form", {
        title: "Editar dirección · AppCenar",
        formTitle: "Editar dirección",
        submitLabel: "Guardar cambios",
        formAction: `/client/addresses/${req.params.addressId}`,
        form: await clientService.getAddress(
          req.session.user,
          req.params.addressId,
        ),
      });
    } catch (error) {
      return next(error);
    }
  };

  updateAddress = async (req, res, next) => {
    const renderEditErrors = (errors) =>
      res.status(400).render("client/addresses/form", {
        title: "Editar dirección · AppCenar",
        formTitle: "Editar dirección",
        submitLabel: "Guardar cambios",
        formAction: `/client/addresses/${req.params.addressId}`,
        form: req.body,
        errors,
      });

    try {
      if (req.validationErrors?.length) {
        return renderEditErrors(req.validationErrors);
      }
      await clientService.updateAddress(
        req.session.user,
        req.params.addressId,
        req.body,
      );
      this.setFlash(req, { message: "Dirección actualizada correctamente." });
      return res.redirect("/client/addresses");
    } catch (error) {
      const errors = this.extractValidationErrors(error);
      if (errors) {
        return renderEditErrors(errors);
      }
      return next(error);
    }
  };

  confirmDeleteAddress = async (req, res, next) => {
    try {
      return res.render("client/addresses/delete", {
        title: "Eliminar dirección · AppCenar",
        address: await clientService.getAddress(
          req.session.user,
          req.params.addressId,
        ),
      });
    } catch (error) {
      return next(error);
    }
  };

  deleteAddress = async (req, res, next) => {
    try {
      await clientService.deleteAddress(req.session.user, req.params.addressId);
      this.setFlash(req, { message: "Dirección eliminada." });
      return res.redirect("/client/addresses");
    } catch (error) {
      return next(error);
    }
  };

  favorites = async (req, res, next) => {
    try {
      return res.render("client/favorites/index", {
        title: "Mis favoritos · AppCenar",
        favorites: await clientService.listFavorites(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  removeFavorite = async (req, res, next) => {
    try {
      await clientService.removeFavorite(
        req.session.user,
        req.params.commerceId,
      );
      this.setFlash(req, { message: "Comercio removido de favoritos." });
      return res.redirect("/client/favorites");
    } catch (error) {
      return next(error);
    }
  };

  toggleFavorite = async (req, res, next) => {
    try {
      await clientService.toggleFavorite(
        req.params.commerceId,
        req.session.user,
      );
      return res.redirect(`/client/commerces/${req.params.commerceTypeId}`);
    } catch (error) {
      return next(error);
    }
  };
}

export default new ClientController();
