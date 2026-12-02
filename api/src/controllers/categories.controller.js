import BaseController from "./base.controller.js";
import * as categoriesService from "../services/categories.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class CategoriesController extends BaseController {
  list = asyncHandler(async (req, res) => {
    const result = await categoriesService.listMyCategories(req.query, req.user);
    return this.sendOk(res, result);
  });

  getById = asyncHandler(async (req, res) => {
    const category = await categoriesService.getMyCategoryById(
      req.params.id,
      req.user,
    );
    return this.sendOk(res, category);
  });

  create = asyncHandler(async (req, res) => {
    const created = await categoriesService.createCategory(req.body, req.user);
    return this.sendCreated(res, created);
  });

  update = asyncHandler(async (req, res) => {
    const updated = await categoriesService.updateMyCategory(
      req.params.id,
      req.body,
      req.user,
    );
    return this.sendOk(res, updated);
  });

  remove = asyncHandler(async (req, res) => {
    await categoriesService.deleteMyCategory(req.params.id, req.user);
    return this.sendNoContent(res);
  });
}

export default new CategoriesController();
