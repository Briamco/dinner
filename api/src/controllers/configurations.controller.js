import BaseController from "./base.controller.js";
import * as configurationsService from "../services/configurations.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class ConfigurationsController extends BaseController {
  list = asyncHandler(async (req, res) => {
    const result = await configurationsService.listConfigurations(req.query);
    return this.sendOk(res, result);
  });

  getByKey = asyncHandler(async (req, res) => {
    const config = await configurationsService.getConfigurationByKey(
      req.params.key,
    );
    return this.sendOk(res, config);
  });

  updateByKey = asyncHandler(async (req, res) => {
    const updated = await configurationsService.updateConfigurationByKey(
      req.params.key,
      req.body,
    );
    return this.sendOk(res, updated);
  });
}

export default new ConfigurationsController();
