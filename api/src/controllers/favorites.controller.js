import BaseController from "./base.controller.js";
import * as favoritesService from "../services/favorites.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class FavoritesController extends BaseController {
  list = asyncHandler(async (req, res) => {
    const result = await favoritesService.listMyFavorites(req.query, req.user);
    return this.sendOk(res, result);
  });

  create = asyncHandler(async (req, res) => {
    const created = await favoritesService.createFavorite(req.body, req.user);
    return this.sendCreated(res, created);
  });

  remove = asyncHandler(async (req, res) => {
    await favoritesService.deleteMyFavorite(
      req.params.commerceId,
      req.user,
    );
    return this.sendNoContent(res);
  });
}

export default new FavoritesController();
