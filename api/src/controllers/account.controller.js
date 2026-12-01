import BaseController from "./base.controller.js";
import { cleanupRequestFiles } from "../middlewares/upload.js";
import * as accountService from "../services/account.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class AccountController extends BaseController {
  getMe = asyncHandler(async (req, res) => {
    const profile = await accountService.getMyProfile(req.user);
    return this.sendOk(res, profile);
  });

  updateMe = asyncHandler(async (req, res) => {
    try {
      const updated = await accountService.updateMyProfile(
        req.user,
        req.body,
        req.file,
      );
      return this.sendOk(res, updated);
    } catch (error) {
      cleanupRequestFiles(req);
      throw error;
    }
  });
}

export default new AccountController();
