import BaseController from "./base.controller.js";
import { cleanupRequestFiles } from "../middlewares/upload.js";
import * as adminService from "../services/admin.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

class AdminController extends BaseController {
  getDashboard = asyncHandler(async (_req, res) => {
    const metrics = await adminService.getDashboardMetrics();
    return this.sendOk(res, metrics);
  });

  getClients = asyncHandler(async (req, res) => {
    const result = await adminService.listClients(req.query);
    return this.sendOk(res, result);
  });

  getDeliveries = asyncHandler(async (req, res) => {
    const result = await adminService.listDeliveries(req.query);
    return this.sendOk(res, result);
  });

  getCommerces = asyncHandler(async (req, res) => {
    const result = await adminService.listCommerces(req.query);
    return this.sendOk(res, result);
  });

  getAdmins = asyncHandler(async (req, res) => {
    const actingAdminId = adminService.getActingAdminId(req.user);
    const result = await adminService.listAdmins(req.query, actingAdminId);
    return this.sendOk(res, result);
  });

  createAdmin = asyncHandler(async (req, res) => {
    const created = await adminService.createAdmin(req.body);
    return this.sendCreated(res, created);
  });

  updateAdmin = asyncHandler(async (req, res) => {
    const actingAdminId = adminService.getActingAdminId(req.user);
    const updated = await adminService.updateAdmin(
      req.params.id,
      req.body,
      actingAdminId,
    );
    return this.sendOk(res, updated);
  });

  updateUserStatus = asyncHandler(async (req, res) => {
    const actingAdminId = adminService.getActingAdminId(req.user);
    const updated = await adminService.updateUserStatus(
      req.params.id,
      req.body.isActive,
      actingAdminId,
    );
    return this.sendOk(res, updated);
  });

  getCommerceTypes = asyncHandler(async (req, res) => {
    const result = await adminService.listCommerceTypes(req.query);
    return this.sendOk(res, result);
  });

  getCommerceTypeById = asyncHandler(async (req, res) => {
    const commerceType = await adminService.getCommerceTypeById(req.params.id);
    return this.sendOk(res, commerceType);
  });

  createCommerceType = asyncHandler(async (req, res) => {
    try {
      const created = await adminService.createCommerceType(req.body, req.file);
      return this.sendCreated(res, created);
    } catch (error) {
      cleanupRequestFiles(req);
      throw error;
    }
  });

  updateCommerceType = asyncHandler(async (req, res) => {
    try {
      const updated = await adminService.updateCommerceType(
        req.params.id,
        req.body,
        req.file,
      );
      return this.sendOk(res, updated);
    } catch (error) {
      cleanupRequestFiles(req);
      throw error;
    }
  });

  deleteCommerceType = asyncHandler(async (req, res) => {
    await adminService.deleteCommerceType(req.params.id);
    return this.sendNoContent(res);
  });
}

export default new AdminController();
