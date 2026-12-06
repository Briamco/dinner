import BaseController from "./base.controller.js";
import * as commerceService from "../services/commerce.service.js";

class CommerceController extends BaseController {
  home = async (req, res, next) => {
    try {
      return res.render("commerce/home", {
        title: "Pedidos · AppCenar",
        commerce: await commerceService.getCommerce(req.session.user),
        orders: await commerceService.listOrders(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  orderDetail = async (req, res, next) => {
    try {
      return res.render("commerce/order-detail", {
        title: "Detalle del pedido · AppCenar",
        order: await commerceService.getOrder(
          req.session.user,
          req.params.orderId,
        ),
      });
    } catch (error) {
      return next(error);
    }
  };

  assignDelivery = async (req, res, next) => {
    try {
      await commerceService.assignDelivery(
        req.session.user,
        req.params.orderId,
      );
      this.setFlash(req, {
        message: "Delivery asignado. El pedido está en proceso.",
      });
      return res.redirect(`/commerce/orders/${req.params.orderId}`);
    } catch (error) {
      this.setFlash(req, { error: error.message });
      return res.redirect(`/commerce/orders/${req.params.orderId}`);
    }
  };

  profile = async (req, res, next) => {
    try {
      return res.render("commerce/profile", {
        title: "Perfil del comercio · AppCenar",
        profile: await commerceService.getProfile(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  updateProfile = async (req, res, next) => {
    const renderProfileErrors = (errors) =>
      res.status(400).render("commerce/profile", {
        title: "Perfil del comercio · AppCenar",
        profile: req.body,
        errors,
      });

    try {
      if (req.validationErrors?.length) {
        return renderProfileErrors(req.validationErrors);
      }
      await commerceService.updateProfile(req.session.user, req.body, req.file);
      this.setFlash(req, { message: "Perfil actualizado correctamente." });
      return res.redirect("/commerce/profile");
    } catch (error) {
      return renderProfileErrors(
        this.extractValidationErrors(error) || [error.message],
      );
    }
  };

  categories = async (req, res, next) => {
    try {
      return res.render("commerce/categories", {
        title: "Categorías · AppCenar",
        categories: await commerceService.listCategories(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  categoryForm = async (req, res, next) => {
    try {
      const category = req.params.categoryId
        ? await commerceService.getCategory(
            req.session.user,
            req.params.categoryId,
          )
        : {};
      return res.render("commerce/category-form", {
        title: "Categoría · AppCenar",
        category,
        isEdit: Boolean(req.params.categoryId),
        formAction: req.params.categoryId
          ? `/commerce/categories/${req.params.categoryId}`
          : "/commerce/categories",
      });
    } catch (error) {
      return next(error);
    }
  };

  saveCategory = async (req, res, next) => {
    const renderCategoryErrors = (errors) =>
      res.status(400).render("commerce/category-form", {
        title: "Categoría · AppCenar",
        category: { ...req.body },
        isEdit: Boolean(req.params.categoryId),
        formAction: req.params.categoryId
          ? `/commerce/categories/${req.params.categoryId}`
          : "/commerce/categories",
        errors,
      });

    try {
      if (req.validationErrors?.length) {
        return renderCategoryErrors(req.validationErrors);
      }
      await commerceService.saveCategory(
        req.session.user,
        req.params.categoryId,
        req.body,
      );
      this.setFlash(req, { message: "Categoría guardada correctamente." });
      return res.redirect("/commerce/categories");
    } catch (error) {
      return renderCategoryErrors(
        this.extractValidationErrors(error) || [error.message],
      );
    }
  };

  deleteCategory = async (req, res, next) => {
    try {
      await commerceService.deleteCategory(
        req.session.user,
        req.params.categoryId,
      );
      this.setFlash(req, { message: "Categoría eliminada." });
      return res.redirect("/commerce/categories");
    } catch (error) {
      this.setFlash(req, { error: error.message });
      return res.redirect("/commerce/categories");
    }
  };

  confirmDeleteCategory = async (req, res, next) => {
    try {
      return res.render("commerce/delete-confirm", {
        title: "Eliminar categoría · AppCenar",
        entity: "categoría",
        item: await commerceService.getCategory(
          req.session.user,
          req.params.categoryId,
        ),
        actionUrl: `/commerce/categories/${req.params.categoryId}/delete`,
        backUrl: "/commerce/categories",
      });
    } catch (error) {
      return next(error);
    }
  };

  products = async (req, res, next) => {
    try {
      return res.render("commerce/products", {
        title: "Productos · AppCenar",
        products: await commerceService.listProducts(req.session.user),
      });
    } catch (error) {
      return next(error);
    }
  };

  productForm = async (req, res, next) => {
    try {
      const product = req.params.productId
        ? await commerceService.getProduct(
            req.session.user,
            req.params.productId,
          )
        : {};
      if (product.categoryId) {
        product.categoryId = String(product.categoryId._id || product.categoryId);
      }
      return res.render("commerce/product-form", {
        title: "Producto · AppCenar",
        product,
        categories: await commerceService.listCategories(req.session.user),
        isEdit: Boolean(req.params.productId),
        formAction: req.params.productId
          ? `/commerce/products/${req.params.productId}`
          : "/commerce/products",
      });
    } catch (error) {
      return next(error);
    }
  };

  saveProduct = async (req, res, next) => {
    const renderProductErrors = async (errors) => {
      let existingImage = null;
      if (req.params.productId) {
        try {
          const existing = await commerceService.getProduct(
            req.session.user,
            req.params.productId,
          );
          existingImage = existing?.image || null;
        } catch {
          existingImage = null;
        }
      }
      return res.status(400).render("commerce/product-form", {
        title: "Producto · AppCenar",
        product: {
          ...req.body,
          categoryId: String(req.body.categoryId || ""),
          ...(existingImage ? { image: existingImage } : {}),
        },
        categories: await commerceService.listCategories(req.session.user),
        isEdit: Boolean(req.params.productId),
        formAction: req.params.productId
          ? `/commerce/products/${req.params.productId}`
          : "/commerce/products",
        errors,
      });
    };

    try {
      if (req.validationErrors?.length) {
        return await renderProductErrors(req.validationErrors);
      }
      await commerceService.saveProduct(
        req.session.user,
        req.params.productId,
        req.body,
        req.file,
      );
      this.setFlash(req, { message: "Producto guardado correctamente." });
      return res.redirect("/commerce/products");
    } catch (error) {
      return await renderProductErrors(
        this.extractValidationErrors(error) || [error.message],
      );
    }
  };

  deleteProduct = async (req, res, next) => {
    try {
      await commerceService.deleteProduct(
        req.session.user,
        req.params.productId,
      );
      this.setFlash(req, { message: "Producto eliminado." });
      return res.redirect("/commerce/products");
    } catch (error) {
      this.setFlash(req, { error: error.message });
      return res.redirect("/commerce/products");
    }
  };

  confirmDeleteProduct = async (req, res, next) => {
    try {
      return res.render("commerce/delete-confirm", {
        title: "Eliminar producto · AppCenar",
        entity: "producto",
        item: await commerceService.getProduct(
          req.session.user,
          req.params.productId,
        ),
        actionUrl: `/commerce/products/${req.params.productId}/delete`,
        backUrl: "/commerce/products",
      });
    } catch (error) {
      return next(error);
    }
  };
}

export default new CommerceController();
