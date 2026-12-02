import BaseController from "./base.controller.js";
import * as clientCatalogService from "../services/clientCatalog.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class ClientCatalogController extends BaseController {
  getCommerceTypes = asyncHandler(async (req, res) => {
    const result = await clientCatalogService.listActiveCommerceTypes(req.query);
    return this.sendOk(res, result);
  });

  getCommerces = asyncHandler(async (req, res) => {
    const result = await clientCatalogService.listActiveCommerces(
      req.query,
      req.user,
    );
    return this.sendOk(res, result);
  });

  getCommerceCatalog = asyncHandler(async (req, res) => {
    const catalog = await clientCatalogService.getActiveCommerceCatalog(
      req.params.commerceId,
      req.user,
    );
    return this.sendOk(res, catalog);
  });
}

export default new ClientCatalogController();
