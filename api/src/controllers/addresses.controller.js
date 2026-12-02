import BaseController from "./base.controller.js";
import * as addressesService from "../services/addresses.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class AddressesController extends BaseController {
  list = asyncHandler(async (req, res) => {
    const result = await addressesService.listMyAddresses(req.query, req.user);
    return this.sendOk(res, result);
  });

  getById = asyncHandler(async (req, res) => {
    const address = await addressesService.getMyAddressById(
      req.params.id,
      req.user,
    );
    return this.sendOk(res, address);
  });

  create = asyncHandler(async (req, res) => {
    const created = await addressesService.createAddress(req.body, req.user);
    return this.sendCreated(res, created);
  });

  update = asyncHandler(async (req, res) => {
    const updated = await addressesService.updateMyAddress(
      req.params.id,
      req.body,
      req.user,
    );
    return this.sendOk(res, updated);
  });

  remove = asyncHandler(async (req, res) => {
    await addressesService.deleteMyAddress(req.params.id, req.user);
    return this.sendNoContent(res);
  });
}

export default new AddressesController();
