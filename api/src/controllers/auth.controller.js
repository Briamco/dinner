import BaseController from "./base.controller.js";
import { cleanupRequestFiles } from "../middlewares/upload.js";
import * as authService from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

async function runWithFileCleanup(req, task) {
  try {
    return await task();
  } catch (error) {
    cleanupRequestFiles(req);
    throw error;
  }
}

class AuthController extends BaseController {
  login = asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    return this.sendOk(res, result);
  });

  registerClient = asyncHandler(async (req, res) => {
    const result = await runWithFileCleanup(req, () =>
      authService.registerClient(req.body, req.file),
    );
    return this.sendCreated(res, result);
  });

  registerDelivery = asyncHandler(async (req, res) => {
    const result = await runWithFileCleanup(req, () =>
      authService.registerDelivery(req.body, req.file),
    );
    return this.sendCreated(res, result);
  });

  registerCommerce = asyncHandler(async (req, res) => {
    const result = await runWithFileCleanup(req, () =>
      authService.registerCommerce(req.body, req.file),
    );
    return this.sendCreated(res, result);
  });

  confirmEmail = asyncHandler(async (req, res) => {
    const result = await authService.confirmEmail(req.body.token);
    return this.sendOk(res, result);
  });

  forgotPassword = asyncHandler(async (req, res) => {
    const result = await authService.forgotPassword(req.body.userNameOrEmail);
    return this.sendOk(res, result);
  });

  resetPassword = asyncHandler(async (req, res) => {
    const result = await authService.resetPassword(req.body);
    return this.sendOk(res, result);
  });
}

export default new AuthController();
