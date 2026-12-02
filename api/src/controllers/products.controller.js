import BaseController from "./base.controller.js";
import { cleanupRequestFiles } from "../middlewares/upload.js";
import * as productsService from "../services/products.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class ProductsController extends BaseController {
  list = asyncHandler(async (req, res) => {
    const result = await productsService.listMyProducts(req.query, req.user);
    return this.sendOk(res, result);
  });

  getById = asyncHandler(async (req, res) => {
    const product = await productsService.getMyProductById(
      req.params.id,
      req.user,
    );
    return this.sendOk(res, product);
  });

  create = asyncHandler(async (req, res) => {
    try {
      const created = await productsService.createProduct(
        req.body,
        req.file,
        req.user,
      );
      return this.sendCreated(res, created);
    } catch (error) {
      cleanupRequestFiles(req);
      throw error;
    }
  });

  update = asyncHandler(async (req, res) => {
    try {
      const updated = await productsService.updateMyProduct(
        req.params.id,
        req.body,
        req.file,
        req.user,
      );
      return this.sendOk(res, updated);
    } catch (error) {
      cleanupRequestFiles(req);
      throw error;
    }
  });

  remove = asyncHandler(async (req, res) => {
    await productsService.deleteMyProduct(req.params.id, req.user);
    return this.sendNoContent(res);
  });
}

export default new ProductsController();
