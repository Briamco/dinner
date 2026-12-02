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
      return res
        .status(400)
        .render("client/checkout", {
          title: "Confirmar pedido · AppCenar",
          ...data,
          cart,
          errors: validationErrors,
        });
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
